"""Courtyard at twilight. Felt keys and string harmonics."""

import numpy as np
from scipy import signal
from scipy.io.wavfile import write

rng = np.random.default_rng(44104)
sr = 48000
N = 34 * sr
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


# The cuts share a single harmonic progression, with space before the last wipe.
voicings = [
    (0, 3, 39, [51, 58, 62, 65], [74, 70, 65, 77]),
    (3, 4, 34, [53, 57, 62, 65], [72, 74, 69, 65, 77, 74, 72]),
    (7, 3, 36, [51, 55, 58, 62], [67, 70, 74, 77, 82, 79, 77]),
    (10, 3, 41, [53, 57, 60, 65], [69, 72, 77, 76, 74]),
    (13, 4, 32, [51, 55, 58, 60], [75, 72, 70, None, 67, 75, 77, 79]),
    (17, 3, 34, [53, 58, 60, 62], [77, 74, 72, 65, 70]),
    (20, 3, 36, [51, 55, 58, 62], [72, 77, 79, 74, 70]),
    (23, 5, 32, [51, 55, 60, 63], [75, 72, 70, None, 67, 75, 77, 79]),
    (28, 3, 34, [53, 58, 60, 62], [77, 74, 72, 65, 70]),
    (31, 3, 39, [51, 55, 58, 65], [70, 67, 65]),
]
for t, d, low, mid, high in voicings:
    for delta, pan in [(-0.041, 0.22), (0.033, 0.78)]:
        bow(max(0, t - 0.53), low + delta, d + 1.3, 0.264, pan)
        for j, k in enumerate(mid):
            bow(max(0, t - 0.51) + j * 0.051, k + delta, d + 1.27, 0.068, 1 - pan)
    note(t, low + 12, 0.36, 0.37)
    for j, k in enumerate(high):
        if k:
            note(t + j * 0.50 + 0.022, k, 0.39 if not j else 0.212, 0.63)
        if t < 31:
            note(t + j * 0.50 + 0.278, mid[j % 4], 0.123, 0.26 + j % 3 * 0.14)
for t, k in [
    (1.34, 82),
    (4.26, 84),
    (5.5, 82),
    (8.51, 86),
    (13.51, 82),
    (13.62, 89),
    (19.02, 79),
    (20.02, 86),
    (21.62, 82),
    (25.47, 89),
    (31.14, 79),
]:
    note(t, k, 0.167, 0.7)
for c in range(2):
    x = np.arange(int(sr * 4.8)) / sr
    ir = rng.normal(size=len(x)) * np.exp(-x * 1.67) * (1.0 - np.exp(-x * 14))
    ir = signal.sosfilt(signal.butter(2, 6100, fs=sr, output="sos"), ir)
    ir *= 0.54 / np.sqrt(np.dot(ir, ir))
    out[:, c] += signal.fftconvolve(out[:, c], ir)[:N]
out *= np.minimum(1, (N - 1 - np.arange(N))[:, None] / (1.79 * sr))
out = np.tanh(out * 0.57)
write("cache/score.wav", sr, (out * 29000).astype("int16"))
