"""Spectral. Original keys, resonant glass, low strings and hand-timed impacts."""

import numpy as np
from scipy import signal
from scipy.io.wavfile import write

rng = np.random.default_rng(31415)
sr = 48000
N = int(25.5 * sr)
out = np.zeros((N, 2))


def add(t, x, p):
    i = round(sr * t)
    L = min(len(x), N - i)
    if L > 0:
        out[i : i + L] += x[:L, None] * np.sqrt([1 - p, p])


def hz(k):
    return 440 * 2 ** ((k - 69) / 12)


def note(t, k, vel=1, pan=0.45):
    x = np.arange(sr * 6) / sr
    f = hz(k)
    a = np.zeros_like(x)
    for n, g in enumerate([1, 0.47, 0.19, 0.095, 0.057, 0.036, 0.017, 0.014], 1):
        phase = 2 * np.pi * n * f * (1 + 0.000055 * n * n) * x
        a += (
            g
            * (np.sin(phase) + 0.44 * np.sin(phase * 1.00091 + 0.16))
            * np.exp(-x * (0.64 + 0.44 * n + 0.001 * f))
        )
    a *= 1 - np.exp(-x * 260)
    a += (
        0.073
        * signal.sosfilt(
            signal.butter(2, 1910, fs=sr, output="sos"), rng.normal(size=len(x))
        )
        * np.exp(-x * 56)
    )
    add(t, a * vel, pan)


def bow(t, k, length, amp, pan):
    x = np.arange(int(length * sr)) / sr
    z = x / length
    f = hz(k)
    env = np.sin(np.pi * z) ** 1.14
    w = 2 * np.pi * f * x + 0.12 * np.sin(x * 31 + pan) + 0.18 * np.sin(7 * x + 0.6)
    y = np.zeros(len(x))
    for n in range(1, 9):
        y += np.sin(n * w + 0.5 * n) * n**-1.47
    add(t, amp * env * y, pan)


def tap(t, root=400, v=0.12, pan=0.5, length=0.28):
    s = np.arange(int(sr * length * 4)) / sr
    wave = np.zeros_like(s)
    for ratio, amp in [(1, 0.69), (2.77, 0.34), (4.97, 0.19), (7.13, 0.12)]:
        wave += amp * np.sin(2 * np.pi * s * root * ratio) * np.exp(-s * ratio / length)
    wave += (
        0.48
        * signal.sosfilt(
            signal.butter(2, 4200, fs=sr, output="sos"), rng.normal(size=len(s))
        )
        * np.exp(-s * 370)
    )
    add(t, v * wave * (1 - np.exp(-s * 2100)), pan)


def pulse(t, f, v):
    s = np.arange(sr * 2) / sr
    add(
        t,
        np.sin(2 * np.pi * (s * f + 1.46 * (1.0 - np.exp(-s * 26))))
        * np.exp(-s * 5.2)
        * (1.0 - np.exp(-s * 340))
        * v,
        0.5,
    )


bars = [
    (0, 1.5, 32, [51, 55, 60, 63], [79, 75, 70]),
    (1.5, 3, 36, [51, 55, 58, 62], [67, 74, None, None, 75, 70]),
    (4.5, 1.5, 34, [53, 58, 60, 62], [77, None, 74]),
    (6, 1.5, 41, [53, 57, 60, 65], [72, 69, 65]),
    (7.5, 1.5, 39, [51, 55, 58, 65], [74, 70, 67]),
    (9, 1.5, 34, [53, 58, 62, 65], [77, 74, 70]),
    (10.5, 4, 32, [51, 55, 60, 63], [75, 72, 70, None, 67, 70, 75, 79]),
    (14.5, 4, 36, [51, 55, 58, 62], [74, None, 70, 67, 74, 79, 82, None]),
    (18.5, 4, 34, [53, 58, 60, 62], [77, 74, 72, 65, 70, 74, 72, None]),
    (22.5, 3, 39, [51, 55, 58, 65], [70, 67, 65, None, None, None]),
]
for t, d, bass, chord, melody in bars:
    for det, pan in [(-0.036, 0.21), (0.039, 0.79)]:
        bow(max(0, t - 0.46), bass + det, d + 1.11, 0.178, pan)
        for j, k in enumerate(chord):
            bow(max(0, t - 0.48) + 0.021 * j, k + det, d + 1.12, 0.043, pan)
    note(t, bass + 12, 0.31, 0.42)
    pulse(t, hz(bass), 0.41)
    for j, k in enumerate(melody):
        if k:
            note(t + 0.5 * j + 0.015, k, 0.362 if not j else 0.17, 0.62)
        if 4.5 <= t < 22.5:
            note(t + 0.5 * j + 0.259, chord[j % 4], 0.112, 0.24 + j % 4 * 0.163)
for t, r, v, p, d in [
    (0, 784, 0.08, 0.58, 0.55),
    (2.5, 310, 0.21, 0.37, 0.055),
    (3.0, 854, 0.28, 0.34, 0.263),
    (3.5, 233, 0.33, 0.62, 0.127),
    (3.534, 1320, 0.077, 0.62, 0.43),
    (4.562, 577, 0.152, 0.63, 0.023),
    (6, 192, 0.17, 0.45, 0.075),
    (7.5, 846, 0.131, 0.68, 0.185),
    (9, 310, 0.113, 0.42, 0.08),
    (16.65, 720, 0.128, 0.33, 0.046),
    (22.5, 622, 0.21, 0.33, 0.56),
    (22.59, 932, 0.125, 0.67, 0.66),
]:
    tap(t, r, v, p, d)
for k in [0, 1]:
    s = np.arange(sr * 4) / sr
    ir = rng.normal(size=len(s)) * np.exp(-s * 1.70) * (1 - np.exp(-s * 17.0))
    ir = signal.sosfilt(signal.butter(2, 6600, fs=sr, output="sos"), ir)
    ir *= 0.485 / np.linalg.norm(ir)
    out[:, k] += signal.fftconvolve(out[:, k], ir)[:N]
out *= np.minimum(1, (N - 1 - np.arange(N))[:, None] / (1.4 * sr))
out = np.tanh(out * 0.63)
write("cache/release.wav", sr, (out * 29900).astype("int16"))
