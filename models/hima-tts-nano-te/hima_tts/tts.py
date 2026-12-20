"""Load the model folder and turn text into speech.

    from hima_tts import TTS
    tts = TTS("path/to/model/folder")
    audio = tts.say("Hello!", voice="Meera")      # one of tts.voices
    audio = tts.say("Hello!", clone="me.wav")     # your own voice from a short clip
    tts.save(audio, "out.wav")
"""
import json
import os
import re

import numpy as np
import torch
import yaml
from safetensors.torch import load_file, save_file

from .codec.mimi import MimiModel
from .codec.stateful_module import StatefulModule, init_states
from .model import ModelConfig, SpeechModel
from .text.normalize import normalize

SAMPLE_RATE = 24000
_CODEC = {"seanet": {"dimension": 512, "channels": 1, "n_filters": 64, "n_residual_layers": 1, "ratios": [6, 5, 4], "kernel_size": 7,
                     "residual_kernel_size": 3, "last_kernel_size": 3, "dilation_base": 2, "pad_mode": "constant", "compress": 2},
          "transformer": {"d_model": 512, "input_dimension": 512, "output_dimensions": [512], "num_heads": 8, "num_layers": 2,
                          "layer_scale": 0.01, "context": 250, "max_period": 10000.0, "dim_feedforward": 2048},
          "quantizer": {"dimension": 32, "output_dimension": 512}}


def _codec(path, device):
    from .codec.dummy_quantizer import DummyQuantizer
    from .codec.seanet import SEANetDecoder, SEANetEncoder
    from .codec.transformer import ProjectedTransformer
    enc, dec = SEANetEncoder(**_CODEC["seanet"]), SEANetDecoder(**_CODEC["seanet"])
    m = MimiModel(enc, dec, DummyQuantizer(**_CODEC["quantizer"]), channels=1, sample_rate=SAMPLE_RATE, frame_rate=12.5,
                  encoder_frame_rate=SAMPLE_RATE / enc.hop_length, inner_dim=32, outer_dim=512,
                  encoder_transformer=ProjectedTransformer(**_CODEC["transformer"]), decoder_transformer=ProjectedTransformer(**_CODEC["transformer"]))
    m.load_state_dict({k.removeprefix("mimi."): v for k, v in load_file(path).items()}, strict=True)
    for name, mod in m.named_modules():
        if isinstance(mod, StatefulModule):
            mod._module_absolute_name = name
    return m.to(device).eval()


def _frame_limit(norm_text):
    """Frames a take may use before it counts as running on: twice the time its letters need, plus 1 s (80 ms per frame)."""
    letters = sum(ch.isalnum() or 0x0900 <= ord(ch) <= 0x0D7F for ch in norm_text)
    return int(np.ceil((2.0 * 0.092 * letters + 1.0) * 12.5))


def _longest_silence(audio, sr=24000):
    """Seconds of the longest run below -55 dBFS (100 ms windows) after the first sound; the whole length if never loud."""
    audio = np.asarray(audio, np.float32).reshape(-1)
    w = sr // 10
    n = len(audio) // w
    if n == 0:
        return 0.0
    db = 20 * np.log10(np.sqrt((audio[: n * w].reshape(n, w) ** 2).mean(1)) + 1e-9)
    loud = np.where(db > -55)[0]
    if len(loud) == 0:
        return n / 10
    run = best = 0
    for v in db[loud[0]:]:
        run = run + 1 if v <= -55 else 0
        best = max(best, run)
    return best / 10


def _sentences(text, limit=220):
    """Split long text at sentence ends so each piece stays well inside what the model says in one go (30 s)."""
    parts = [p.strip() for p in re.split(r"(?<=[.!?।॥])\s+", text.strip()) if p.strip()]
    out = []
    for p in parts:
        if out and len(out[-1]) + len(p) + 1 <= limit:
            out[-1] += " " + p
        else:
            out.append(p)
    return out


class TTS:
    """folder: the downloaded model folder. use_voices=False skips the built-in voices (and their add-on) entirely."""

    def __init__(self, folder, device=None, use_voices=True):
        self.folder = folder
        self.device = torch.device(device or ("cuda" if torch.cuda.is_available() else "cpu"))
        cfg = yaml.safe_load(open(os.path.join(folder, "config.yaml")))
        self.language = cfg["language"]
        self.sampler = cfg.get("sampler", {})
        self._mcfg = ModelConfig(**{k: v for k, v in cfg["model"].items() if k in ModelConfig.__dataclass_fields__})
        import sentencepiece as spm
        self._sp = spm.SentencePieceProcessor(model_file=os.path.join(folder, "tokenizer.model"))
        self._codec = _codec(os.path.join(folder, "codec.safetensors"), self.device)
        vdir = os.path.join(folder, "voices")
        self._voices, self.voices = {}, []
        if use_voices and os.path.exists(os.path.join(vdir, "voices.safetensors")):
            self._voices = load_file(os.path.join(vdir, "voices.safetensors"))
            self.voices = [v["name"] for v in json.load(open(os.path.join(vdir, "voices.json")))["voices"]]
        self._models = {}
        self._ecapa = None

    def _model(self, with_adapter):
        """The base model, or the base model with the built-in voices' adapter added to its weights (W + B A)."""
        if with_adapter not in self._models:
            m = SpeechModel(self._mcfg)
            sd = load_file(os.path.join(self.folder, "model.safetensors"))
            if with_adapter:
                ad = load_file(os.path.join(self.folder, "voices", "adapter.safetensors"))
                names = {k[: -len(".A")] for k in ad if k.endswith(".A")}
                for n in names:
                    w = f"{n}.weight"
                    sd[w] = sd[w] + (ad[f"{n}.B"].float() @ ad[f"{n}.A"].float()).to(sd[w].dtype)
            m.load_state_dict(sd, strict=True)
            self._models[with_adapter] = m.to(self.device).eval()
        return self._models[with_adapter]

    def make_voice(self, clip=None, path=None, seed=None):
        """A voice you can reuse: from a recording (5-10 s of clear speech, needs: pip install speechbrain), or a new random voice when
        clip is None. Saved to `path` (.safetensors) when given. Returns {"vec": [192] or absent, "ref": [frames, 32]}."""
        if clip is None:
            if seed is not None:
                torch.manual_seed(seed)
            line = {"hi": "नमस्ते, आज मौसम बहुत अच्छा है और मैं थोड़ी देर बाहर घूमने जा रहा हूँ।",
                    "te": "నమస్కారం, ఈ రోజు వాతావరణం చాలా బాగుంది, నేను కాసేపు బయట నడవడానికి వెళ్తున్నాను."}.get(self.language, "Hello, the weather is lovely today.")
            ids = torch.tensor(self._sp.encode(normalize(line, language=self.language)), dtype=torch.long)
            frames = self._model(False).generate(ids, None, None, **self._kw())
            v = {"ref": frames[: self._mcfg.ref_frames].float().cpu().contiguous()}
        else:
            vec, ref = self._voice_from_clip(clip)
            v = {"vec": vec.cpu().contiguous(), "ref": ref.cpu().contiguous()}
        if path:
            save_file(v, path)
        return v

    def _kw(self):
        s = self.sampler
        return dict(guidance=s.get("guidance", 1.25), max_frames=s.get("max_frames", 375), temperature=s.get("temperature", 0.3),
                    flow_steps=s.get("flow_steps", 4))

    def _voice_from_clip(self, path):
        """Voice vector + reference frames from a recording. Needs: pip install speechbrain"""
        import soundfile as sf
        from scipy.signal import resample_poly
        x, sr = sf.read(path, dtype="float32", always_2d=True)
        x = x.mean(1)
        if sr != SAMPLE_RATE:
            x = resample_poly(x, SAMPLE_RATE, sr).astype(np.float32)
        x = x[: len(x) // 1920 * 1920]
        if len(x) < SAMPLE_RATE * 2:
            raise ValueError("the clip is shorter than 2 seconds")
        if self._ecapa is None:
            import torchaudio  # speechbrain 1.0.x calls list_audio_backends(), removed in torchaudio 2.9: we feed arrays, so a stub is enough
            if not hasattr(torchaudio, "list_audio_backends"):
                torchaudio.list_audio_backends = lambda: ["soundfile"]
            if not hasattr(torchaudio, "get_audio_backend"):
                torchaudio.get_audio_backend = lambda: "soundfile"
            from speechbrain.inference.speaker import EncoderClassifier
            self._ecapa = EncoderClassifier.from_hparams(source="speechbrain/spkrec-ecapa-voxceleb", run_opts={"device": "cpu"})
        with torch.no_grad():
            ref = self._codec.encode_to_latent(torch.from_numpy(x)[None, None].to(self.device)).float()[0]
            e = self._ecapa.encode_batch(torch.from_numpy(resample_poly(x, 2, 3).astype(np.float32))[None]).squeeze().float().to(self.device)
        return e / e.norm().clamp(min=1e-6), ref[: self._mcfg.ref_frames]

    def _resolve(self, voice):
        """-> (vector or None, reference frames or None, use the adapter?)"""
        if voice is None:
            return None, None, False
        if isinstance(voice, dict):
            return voice.get("vec"), voice.get("ref"), False
        if voice in self.voices:
            return self._voices[f"vec_{voice}"], self._voices[f"ref_{voice}"], True
        if isinstance(voice, str) and voice.endswith(".safetensors") and os.path.exists(voice):
            v = load_file(voice)
            return v.get("vec"), v.get("ref"), False
        if isinstance(voice, str) and os.path.exists(voice):
            vec, ref = self._voice_from_clip(voice)
            return vec, ref, False
        raise ValueError(f"unknown voice {voice!r}: give one of {self.voices}, a recording, a saved voice file, or nothing for a random voice")

    @torch.no_grad()
    def say(self, text, voice=None, seed=None, pause=0.15, clone=None, retries=2):
        """Speech for `text` as a float array at 24 kHz.
        voice: a built-in name, a recording to copy (.wav/.flac/...), a saved voice file (.safetensors), or None for a new random voice.
        A random voice stays the same across all sentences of one call.
        retries: a sentence whose take goes quiet for 3 s or runs past twice the length its text needs is generated again (0 = off)."""
        if clone is not None:
            voice = clone
        if seed is not None:
            torch.manual_seed(seed)
        vec, ref, adapter = self._resolve(voice)
        model = self._model(adapter)
        d = self.device
        gap = np.zeros(int(pause * SAMPLE_RATE), np.float32)
        out = []
        self.last_retries = 0
        for part in _sentences(text):
            norm = normalize(part, language=self.language)
            ids = torch.tensor(self._sp.encode(norm), dtype=torch.long)
            kw = self._kw()
            # the length check runs on the finished take: changing max_frames would change how the noise is drawn,
            # and a good take must come out exactly as without the guard
            limit = min(kw["max_frames"], _frame_limit(norm))
            best = None
            for attempt in range(retries + 1):
                frames = model.generate(ids, None if vec is None else vec.to(d), None if ref is None else ref.to(d), **kw)
                wav = (self._codec.decode_from_latent(frames.float()[None], init_states(self._codec, batch_size=1, sequence_length=10000))
                       .reshape(-1).cpu().numpy() if len(frames) else np.zeros(0, np.float32))
                sil = _longest_silence(wav)
                bad = bool(retries) and (len(frames) >= limit or sil >= 3.0)
                if best is None or not bad or (best[3] and sil < best[2]):
                    best = (frames, wav, sil, bad)
                if not bad:
                    break
                self.last_retries += 1
            frames, wav = best[0], best[1]
            if voice is None and ref is None and len(frames) >= 12:
                ref = frames[: self._mcfg.ref_frames].float()  # keep the random voice for the rest of the text
            if len(frames):
                out += [wav, gap]
        audio = np.concatenate(out[:-1]) if out else np.zeros(0, np.float32)
        peak = float(np.abs(audio).max()) if len(audio) else 0.0
        return audio * (0.97 / peak) if peak > 0.97 else audio

    @staticmethod
    def save(audio, path):
        import soundfile as sf
        sf.write(path, audio, SAMPLE_RATE)
