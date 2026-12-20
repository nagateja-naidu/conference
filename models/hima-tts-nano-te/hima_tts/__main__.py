"""Command line.

    python -m hima_tts "text" --voice Meera -o out.wav        a built-in voice
    python -m hima_tts "text" --voice me.wav -o out.wav       copy a voice from a recording
    python -m hima_tts "text" --voice me.safetensors          a saved voice
    python -m hima_tts "text" -o out.wav                      a new random voice
    python -m hima_tts --save-voice me.safetensors --from me.wav     save a voice from a recording
    python -m hima_tts --save-voice r.safetensors --seed 7          save a random voice you liked
"""
import argparse

from .tts import TTS

ap = argparse.ArgumentParser(prog="python -m hima_tts", description="Text to speech.")
ap.add_argument("text", nargs="?")
ap.add_argument("--voice", help="a built-in voice name, a recording to copy, or a saved voice file (.safetensors); leave out for a random voice")
ap.add_argument("--model", default=".", help="model folder (default: current folder)")
ap.add_argument("-o", "--out", default="out.wav")
ap.add_argument("--seed", type=int)
ap.add_argument("--no-voices", action="store_true", help="do not load the built-in voices")
ap.add_argument("--save-voice", metavar="FILE", help="save a voice to FILE (.safetensors) instead of speaking")
ap.add_argument("--from", dest="src", metavar="RECORDING", help="with --save-voice: the recording to copy (leave out for a random voice)")
ap.add_argument("--list-voices", action="store_true")
a = ap.parse_args()
tts = TTS(a.model, use_voices=not a.no_voices)
if a.list_voices:
    print("\n".join(tts.voices))
elif a.save_voice:
    tts.make_voice(a.src, path=a.save_voice, seed=a.seed)
    print("saved", a.save_voice)
elif a.text:
    tts.save(tts.say(a.text, voice=a.voice, seed=a.seed), a.out)
    print("saved", a.out)
else:
    ap.error("give some text, or --save-voice / --list-voices")
