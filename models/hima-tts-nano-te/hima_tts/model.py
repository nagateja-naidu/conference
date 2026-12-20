"""The speech model: text (and a voice) in, 32-number audio frames out at 12.5 frames per second, one frame at a time.

Row layout the model reads: [start][text pieces][voice][reference frames][start of audio][frame 0][frame 1] ...
Each frame is drawn by a small flow head from the model's state for that position; a stop head says when the sentence is done."""
from dataclasses import dataclass
from functools import partial

import torch
import torch.nn.functional as F
from torch import nn

from .flow_head import SimpleMLPAdaLN


@dataclass
class ModelConfig:
    vocab_size: int = 16000
    text_dim: int = 256
    d_model: int = 576
    n_heads: int = 9
    ff: int = 2304
    n_begin: int = 2
    n_middle: int = 8
    n_end: int = 2
    n_loops: int = 1
    latent_dim: int = 32
    flow_dim: int = 512
    flow_depth: int = 6
    rope_theta: float = 10000.0
    ref_frames: int = 62
    spk_dim: int = 192
    max_len: int = 1024


def _rope(n, hd, theta):
    inv = 1.0 / (theta ** (torch.arange(0, hd, 2).float() / hd))
    f = torch.outer(torch.arange(n).float(), inv)
    return torch.cos(f), torch.sin(f)


def _apply_rope(x, cos, sin):
    x1, x2 = x[..., 0::2], x[..., 1::2]
    c, s = cos[None, None].to(x.dtype), sin[None, None].to(x.dtype)
    return torch.stack((x1 * c - x2 * s, x1 * s + x2 * c), dim=-1).flatten(-2)


class RMSNorm(nn.Module):
    def __init__(self, d, eps=1e-6):
        super().__init__()
        self.w = nn.Parameter(torch.ones(d)); self.eps = eps

    def forward(self, x):
        return (x.float() * torch.rsqrt(x.float().pow(2).mean(-1, keepdim=True) + self.eps)).to(x.dtype) * self.w.to(x.dtype)


class Layer(nn.Module):
    def __init__(self, d, h, ff, scale):
        super().__init__()
        self.h, self.hd = h, d // h
        self.norm1, self.norm2 = nn.LayerNorm(d, eps=1e-5), nn.LayerNorm(d, eps=1e-5)
        self.q, self.k, self.v, self.o = (nn.Linear(d, d, bias=False) for _ in range(4))
        self.qn, self.kn = RMSNorm(self.hd), RMSNorm(self.hd)
        self.ff1, self.ff2 = nn.Linear(d, ff, bias=False), nn.Linear(ff, d, bias=False)
        self.ls1 = nn.Parameter(torch.full((d,), float(scale)))
        self.ls2 = nn.Parameter(torch.full((d,), float(scale)))

    def attn(self, x, cos, sin, cache, pos):
        B, T, _ = x.shape
        q = self.qn(self.q(x).view(B, T, self.h, self.hd)).transpose(1, 2)
        k = self.kn(self.k(x).view(B, T, self.h, self.hd)).transpose(1, 2)
        v = self.v(x).view(B, T, self.h, self.hd).transpose(1, 2)
        q, k = _apply_rope(q, cos[pos:pos + T], sin[pos:pos + T]), _apply_rope(k, cos[pos:pos + T], sin[pos:pos + T])
        kc, vc = cache
        kc[:, :, pos:pos + T] = k; vc[:, :, pos:pos + T] = v
        K, V = kc[:, :, :pos + T], vc[:, :, :pos + T]
        if T == 1:
            y = F.scaled_dot_product_attention(q, K, V)
        else:
            m = torch.ones(T, pos + T, dtype=torch.bool, device=x.device).tril(diagonal=pos)
            y = F.scaled_dot_product_attention(q, K, V, attn_mask=m)
        return self.o(y.transpose(1, 2).reshape(B, T, -1))

    def forward(self, x, cos, sin, cache, pos):
        x = x + self.ls1 * self.attn(self.norm1(x), cos, sin, cache, pos)
        return x + self.ls2 * self.ff2(F.gelu(self.ff1(self.norm2(x)), approximate="tanh"))


class Backbone(nn.Module):
    def __init__(self, c: ModelConfig):
        super().__init__()
        self.c = c
        d, h, ff = c.d_model, c.n_heads, c.ff
        self.begin = nn.ModuleList([Layer(d, h, ff, 1.0) for _ in range(c.n_begin)])
        self.middle = nn.ModuleList([Layer(d, h, ff, 1.0 / c.n_loops) for _ in range(c.n_middle)])
        self.end = nn.ModuleList([Layer(d, h, ff, 1.0) for _ in range(c.n_end)])
        self.out_norm = nn.LayerNorm(d, eps=1e-5)
        cos, sin = _rope(c.max_len, d // h, c.rope_theta)
        self.register_buffer("cos", cos, persistent=False)
        self.register_buffer("sin", sin, persistent=False)

    def forward(self, x, caches, pos):
        it = iter(caches)
        for L in self.begin:
            x = L(x, self.cos, self.sin, next(it), pos)
        for _ in range(self.c.n_loops):
            for L in self.middle:
                x = L(x, self.cos, self.sin, next(it), pos)
        for L in self.end:
            x = L(x, self.cos, self.sin, next(it), pos)
        return self.out_norm(x)

    def new_caches(self, n, device, dtype, batch=1):
        c = self.c; hd = c.d_model // c.n_heads; passes = c.n_begin + c.n_middle * c.n_loops + c.n_end
        return [(torch.zeros(batch, c.n_heads, n, hd, device=device, dtype=dtype),
                 torch.zeros(batch, c.n_heads, n, hd, device=device, dtype=dtype)) for _ in range(passes)]


def flow_decode(v_t, x_0, num_steps):
    """Turn noise x_0 into a frame in num_steps steps of the flow head."""
    current = x_0
    for i in range(num_steps):
        s, t = i / num_steps, (i + 1) / num_steps
        flow_dir = v_t(s * torch.ones_like(x_0[..., :1]), t * torch.ones_like(x_0[..., :1]), current)
        current = current + flow_dir * (t - s)
    return current


class SpeechModel(nn.Module):
    def __init__(self, c: ModelConfig):
        super().__init__()
        self.cfg = c
        d, ld = c.d_model, c.latent_dim
        self.text_embed = nn.Embedding(c.vocab_size + 1, c.text_dim)  # last row = empty text
        self.text_up = nn.Linear(c.text_dim, d, bias=False)
        self.spk_in = nn.Linear(c.spk_dim, d)
        self.no_voice = nn.Parameter(torch.zeros(d))
        self.head_voice = nn.Linear(c.spk_dim, d, bias=False)
        self.head_no_voice = nn.Parameter(torch.zeros(d))
        self.bos_text = nn.Parameter(torch.zeros(d))
        self.bos_frame = nn.Parameter(torch.zeros(ld))
        self.frame_in = nn.Linear(ld, d, bias=False)
        self.backbone = Backbone(c)
        self.out_eos = nn.Linear(d, 1)
        self.flow_net = SimpleMLPAdaLN(ld, c.flow_dim, ld, d, c.flow_depth, num_time_conds=2)
        self.ref_in = nn.Linear(ld, d, bias=False)
        self.ref_tag = nn.Parameter(torch.zeros(d))
        self.register_buffer("emb_mean", torch.zeros(ld))
        self.register_buffer("emb_std", torch.ones(ld))

    def _prefix(self, text_ids, spk, ref):
        dev = self.bos_text.device
        t = self.text_up(self.text_embed(text_ids.to(dev).long()[None]))
        has = torch.tensor([spk is not None], device=dev)
        s = (spk if spk is not None else torch.zeros(self.cfg.spk_dim)).to(dev).float()[None]
        row = torch.where(has[:, None], self.spk_in(s), self.no_voice)
        head = torch.where(has[:, None], self.head_voice(s), self.head_no_voice)
        parts = [self.bos_text.view(1, 1, -1), t, row[:, None]]
        if ref is not None and len(ref) > 0:
            r = (torch.as_tensor(ref, dtype=torch.float32, device=dev)[: self.cfg.ref_frames] - self.emb_mean) / self.emb_std
            parts.append((self.ref_in(r) + self.ref_tag)[None])
        return torch.cat(parts, dim=1), head

    @torch.no_grad()
    def generate(self, text_ids, spk=None, ref=None, guidance=1.25, max_frames=375, temperature=0.3, flow_steps=4, batched=True):
        """Frames [n, 32] for one sentence. spk: voice vector [192] or None; ref: reference frames [R, 32] or None.
        guidance > 1 runs a second pass with the text blanked out and pushes each frame away from it (clearer words)."""
        dev = self.bos_text.device
        pre_c, head = self._prefix(text_ids, spk, ref)
        pre_u, _ = self._prefix(torch.full_like(torch.as_tensor(text_ids), self.cfg.vocab_size), spk, ref)
        if batched:  # both passes in one batch of 2: half the calls, same numbers up to rounding
            return self._generate_pair(torch.cat([pre_c, pre_u], 0), head, guidance, max_frames, temperature, flow_steps)
        n = pre_c.shape[1] + max_frames + 2
        cc, cu = self.backbone.new_caches(n, dev, pre_c.dtype), self.backbone.new_caches(n, dev, pre_c.dtype)
        bos = self.frame_in(self.bos_frame.view(1, 1, -1))
        zc = self.backbone(torch.cat([pre_c, bos], 1), cc, 0)[:, -1]
        zu = self.backbone(torch.cat([pre_u, bos], 1), cu, 0)[:, -1]
        p, frames = pre_c.shape[1] + 1, []
        for t in range(max_frames):
            if bool((self.out_eos(zc) > -1.0).all()):
                break
            noise = temperature ** 0.5 * torch.randn(1, self.cfg.latent_dim, device=dev)
            xc = flow_decode(partial(self.flow_net, zc + head), noise, flow_steps)
            xu = flow_decode(partial(self.flow_net, zu + head), noise, flow_steps)
            x = xu + guidance * (xc - xu)
            frames.append(x)
            nxt = self.frame_in(x[:, None])
            zc = self.backbone(nxt, cc, p)[:, -1]; zu = self.backbone(nxt, cu, p)[:, -1]
            p += 1
        if not frames:
            return torch.zeros(0, self.cfg.latent_dim, device=dev)
        return torch.cat(frames, 0) * self.emb_std + self.emb_mean

    @torch.no_grad()
    def _generate_pair(self, pre, head, guidance, max_frames, temperature, flow_steps):
        """Row 0 = with the text, row 1 = text blanked. Same noise for both rows, as in the two-pass loop."""
        dev = pre.device
        caches = self.backbone.new_caches(pre.shape[1] + max_frames + 2, dev, pre.dtype, batch=2)
        bos = self.frame_in(self.bos_frame.view(1, 1, -1)).expand(2, 1, -1)
        z = self.backbone(torch.cat([pre, bos], 1), caches, 0)[:, -1]
        p, frames = pre.shape[1] + 1, []
        for t in range(max_frames):
            if bool((self.out_eos(z[:1]) > -1.0).all()):
                break
            noise = (temperature ** 0.5 * torch.randn(1, self.cfg.latent_dim, device=dev)).expand(2, -1)
            xs = flow_decode(partial(self.flow_net, z + head), noise, flow_steps)
            x = xs[1:] + guidance * (xs[:1] - xs[1:])
            frames.append(x)
            z = self.backbone(self.frame_in(x[:, None]).expand(2, 1, -1), caches, p)[:, -1]
            p += 1
        if not frames:
            return torch.zeros(0, self.cfg.latent_dim, device=dev)
        return torch.cat(frames, 0) * self.emb_std + self.emb_mean
