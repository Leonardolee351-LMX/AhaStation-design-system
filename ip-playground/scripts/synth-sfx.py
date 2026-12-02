#!/usr/bin/env python3
"""Synthesize original playground SFX. Does not read or copy reference recordings."""

from __future__ import annotations

import wave
from pathlib import Path

import numpy as np

SR = 44100
OUT = Path(__file__).resolve().parents[1] / "public" / "sounds"
RNG = np.random.default_rng(20261202)


def write_wav(path: Path, x: np.ndarray) -> None:
    x = np.asarray(x, dtype=np.float64)
    x = np.clip(x, -1.0, 1.0)
    pcm = np.clip(np.round(x * 32767.0), -32768, 32767).astype(np.int16)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def t_axis(dur: float) -> np.ndarray:
    n = int(round(dur * SR))
    return np.arange(n, dtype=np.float64) / SR


def sine(t: np.ndarray, f: float, ph: float = 0.0) -> np.ndarray:
    return np.sin(2 * np.pi * f * t + ph)


def exp_decay(t: np.ndarray, tau: float, t0: float = 0.0) -> np.ndarray:
    return np.exp(-np.maximum(0.0, t - t0) / max(tau, 1e-5))


def smoothstep(t: np.ndarray, t0: float, t1: float) -> np.ndarray:
    x = np.clip((t - t0) / max(t1 - t0, 1e-9), 0.0, 1.0)
    return x * x * (3.0 - 2.0 * x)


def fft_band(x: np.ndarray, lo: float, hi: float) -> np.ndarray:
    n = len(x)
    spec = np.fft.rfft(x)
    freqs = np.fft.rfftfreq(n, 1.0 / SR)
    ramp = 40.0
    gain = np.zeros_like(freqs)
    gain[(freqs >= lo) & (freqs <= hi)] = 1.0
    # soft edges
    left = (freqs > lo - ramp) & (freqs < lo)
    right = (freqs > hi) & (freqs < hi + ramp)
    if np.any(left):
        gain[left] = smoothstep(freqs[left], lo - ramp, lo)
    if np.any(right):
        gain[right] = 1.0 - smoothstep(freqs[right], hi, hi + ramp)
    y = np.fft.irfft(spec * gain, n)
    peak = np.max(np.abs(y)) + 1e-12
    return y / peak


def one_pole(x: np.ndarray, cutoff: float) -> np.ndarray:
    a = np.exp(-2.0 * np.pi * cutoff / SR)
    y = np.empty_like(x)
    z = 0.0
    b = 1.0 - a
    for i, v in enumerate(x):
        z = b * v + a * z
        y[i] = z
    return y


def rms_window(x: np.ndarray, center: float, width: float = 0.05) -> float:
    i0 = max(0, int((center - width / 2) * SR))
    i1 = min(len(x), int((center + width / 2) * SR))
    sl = x[i0:i1]
    if sl.size == 0:
        return 0.0
    return float(np.sqrt(np.mean(sl * sl)))


def fade_ends(x: np.ndarray, inn: float = 0.004, out: float = 0.02) -> np.ndarray:
    t = np.arange(len(x)) / SR
    dur = (len(x) - 1) / SR
    env = smoothstep(t, 0.0, inn) * (1.0 - smoothstep(t, max(0.0, dur - out), dur))
    return x * env


def make_wait() -> np.ndarray:
    """Soft immersive D#3 pad/whoosh. One-shot, no pulse, no arpeggio."""
    t = t_axis(2.25)
    ds3, ds4 = 155.563, 311.127
    # slow chorus detune, not a second musical pitch phrase
    pad = 0.72 * sine(t, ds3) + 0.18 * sine(t, ds3 * 2.0, 0.4)
    pad += 0.10 * sine(t, ds3 * 0.5, 1.1)  # sub warmth, same tone family
    shimmer = 0.16 * sine(t, ds4, 0.7) * smoothstep(t, 0.35, 1.05)
    # slight movement
    trem = 1.0 + 0.04 * np.sin(2 * np.pi * 0.55 * t)
    pad = (pad + shimmer) * trem
    pad = one_pole(pad, 900.0)
    whoosh = fft_band(RNG.normal(0.0, 1.0, len(t)), 350.0, 1400.0)
    whoosh = one_pole(whoosh, 1100.0)
    # envelope: swell from ~0.3s, peak ~1.0s, fade by 2.0–2.25s
    env = (smoothstep(t, 0.18, 1.00) ** 1.15) * (1.0 - smoothstep(t, 1.05, 2.18))
    env *= 0.55 + 0.45 * smoothstep(t, 0.30, 1.00)
    mix = fade_ends(env * (0.78 * pad + 0.32 * whoosh), 0.02, 0.08)
    # scale so short-time RMS near t=1.0 is ~0.08
    r = rms_window(mix, 1.0, 0.08)
    mix *= 0.08 / max(r, 1e-9)
    mix = np.clip(mix, -0.22, 0.22)
    return mix


def make_celebrate() -> np.ndarray:
    """One compact hit: high sparkle + light A4/E5 body + soft C4 bed."""
    t = t_axis(0.58)
    a4, e5, c4, sparkle_f = 440.00, 659.25, 261.63, 2093.00
    # sparkle: very short high ping + tight air
    sparkle = sine(t, sparkle_f) * exp_decay(t, 0.035, 0.012)
    air = fft_band(RNG.normal(0.0, 1.0, len(t)), 1800.0, 5000.0)
    air *= exp_decay(t, 0.028, 0.008)
    sparkle = 0.70 * sparkle + 0.32 * air
    # body layer (A4 with a quieter E5 fifth) — keep it light and bright
    body_env = smoothstep(t, 0.012, 0.045) * exp_decay(t, 0.11, 0.04)
    body = body_env * (0.48 * sine(t, a4) + 0.52 * sine(t, e5, 0.3) + 0.16 * sine(t, e5 * 2, 0.9))
    # soft C4 bed that settles after the hit, quieter so centroid stays high
    bed_env = smoothstep(t, 0.05, 0.12) * exp_decay(t, 0.20, 0.12)
    bed = bed_env * (0.70 * sine(t, c4) + 0.30 * sine(t, c4 * 2.0, 0.6))
    mix = fade_ends(0.72 * sparkle + 0.50 * body + 0.18 * bed, 0.002, 0.06)
    # strong high shelf so the hit reads bright (~1200–1600 Hz)
    mix = mix + 0.65 * (mix - one_pole(mix, 700.0))
    peak = np.max(np.abs(mix)) + 1e-12
    mix *= 0.22 / peak
    return mix


def make_arrival() -> np.ndarray:
    """Soft notify: quiet C3/C4/C5 stack, bright sheen, gentle decay."""
    t = t_axis(0.80)
    c3, c4, c5 = 130.81, 261.63, 523.25
    # attack ~0.16s into the file, then decay
    env = smoothstep(t, 0.008, 0.16) * exp_decay(t, 0.22, 0.16)
    # C3 is only a quiet bed so the stack stays bright
    stack = 0.08 * sine(t, c3) + 0.24 * sine(t, c4, 0.15) + 0.70 * sine(t, c5, 0.4)
    sheen_tone = 0.34 * sine(t, 1046.5, 0.8) * exp_decay(t, 0.07, 0.16)  # C6 sheen
    sheen_air = fft_band(RNG.normal(0.0, 1.0, len(t)), 1100.0, 3200.0)
    sheen_air *= env * exp_decay(t, 0.08, 0.16)
    mix = env * stack + sheen_tone + 0.22 * sheen_air
    mix = mix + 0.55 * (mix - one_pole(mix, 650.0))
    mix = fade_ends(mix, 0.006, 0.08)
    peak = np.max(np.abs(mix)) + 1e-12
    mix *= 0.15 / peak
    return mix


def make_click() -> np.ndarray:
    """Short, snappy electronic tick. ~50ms, little body."""
    t = t_axis(0.052)
    tick = sine(t, 4200.0) * np.exp(-t / 0.0065)
    tick += 0.35 * sine(t, 7800.0, 0.6) * np.exp(-t / 0.0032)
    # tiny digital transient, no low body
    click = RNG.normal(0.0, 1.0, len(t))
    click = fft_band(click, 3000.0, 10000.0) * np.exp(-t / 0.0018)
    mix = fade_ends(0.85 * tick + 0.28 * click, 0.0003, 0.008)
    peak = np.max(np.abs(mix)) + 1e-12
    mix *= 0.24 / peak
    return mix


def report(name: str, x: np.ndarray) -> None:
    n = 1 << int(np.ceil(np.log2(len(x))))
    spec = np.abs(np.fft.rfft(x * np.hanning(len(x)), n=n))
    freqs = np.fft.rfftfreq(n, 1.0 / SR)
    c = float(np.sum(freqs * spec) / (np.sum(spec) + 1e-12))
    print(
        f"{name:12s} dur={len(x)/SR:.3f}s  peak={np.max(np.abs(x)):.3f}  "
        f"rms={np.sqrt(np.mean(x*x)):.4f}  centroid={c:.0f}Hz  "
        f"rms@1s={rms_window(x, min(1.0, (len(x)/SR)*0.5), 0.08):.4f}"
    )


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    jobs = {
        "wait.wav": make_wait,
        "celebrate.wav": make_celebrate,
        "arrival.wav": make_arrival,
        "click.wav": make_click,
    }
    for name, fn in jobs.items():
        x = fn()
        write_wav(OUT / name, x)
        report(name, x)
        # safety: never accidentally write reference bytes
        print(f"  wrote {OUT / name}")


if __name__ == "__main__":
    main()
