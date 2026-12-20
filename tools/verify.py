"""Check the baked Gaussian PLY attributes against the exported .splat."""

from pathlib import Path
import numpy as np

for name in ["Autumn", "Evening"]:
    root = Path("output") / ("Courtyard-" + name)
    with root.with_suffix(".ply").open("rb") as f:
        head = f.read(2048).split(b"end_header\n")[0]
        assert b"format binary_little_endian 1.0" in head
        assert head.count(b"property float") == 17
        n = int(head.split(b"element vertex ")[1].splitlines()[0])
        f.seek(len(head) + 11)
        a = np.fromfile(f, "<f4").reshape(-1, 17)
    assert n == len(a) == 885516 and np.isfinite(a).all()
    s = np.fromfile(
        root.with_suffix(".splat"),
        dtype=[("xyz", "<f4", 3), ("s", "<f4", 3), ("c", "u1", 4), ("q", "u1", 4)],
    )
    assert np.array_equal(a[:, :3], s["xyz"])
    np.testing.assert_allclose(np.exp(a[:, 10:13]), s["s"], rtol=2e-6, atol=1e-15)
    q = s["q"].astype(float) - 128
    q /= np.linalg.norm(q, axis=1)[:, None]
    np.testing.assert_allclose(a[:, 13:17], q, rtol=1e-6, atol=1e-7)
    color = np.c_[0.5 + 0.28209479177387814 * a[:, 6:9], 1 / (1 + np.exp(-a[:, 9]))]
    assert np.array_equal(np.rint(color * 255).astype("u1"), s["c"])
    print(name, n, "Gaussian positions, scales, orientations, RGB and opacity verified")
