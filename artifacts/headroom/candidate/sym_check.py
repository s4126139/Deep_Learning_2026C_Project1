"""Numerical check of the half-plane argument for any real input (no dataset images used).

The real part of the 2D DFT of a real array g is even: Re G(-k) = Re G(k). SpectralInverse2D returns
real(fft2d(power)) / 1024 after a roll, so its output a satisfies a[y, x] = a[(32 - y) % 32, (32 - x) % 32]
for ANY real-valued input, symmetric or not; rows 17 to 31 repeat rows 15 to 1, so rows 0 to 16 hold every
value. This script applies the candidate Cell 2's SpectralInverse2D (CPU, float32) to random inputs that are
not point-symmetric and writes the largest asymmetry to sym_check.json.

    CUDA_VISIBLE_DEVICES=-1 uv run python artifacts/headroom/candidate/sym_check.py
"""

import json
import os
from pathlib import Path

os.environ["CUDA_VISIBLE_DEVICES"] = "-1"
import numpy as np
import tensorflow as tf
import keras  # noqa: F401  (used by the exec'd layer code)

HERE = Path(__file__).resolve().parent
nb = json.loads((HERE / "B_half" / "s4126139_project1_reduced_notebook.ipynb").read_text())
cell2 = "".join([c for c in nb["cells"] if c["cell_type"] == "code"][1]["source"])
ns: dict = {}
exec(cell2[: cell2.index("# Inference-only")], ns)
layer = ns["SpectralInverse2D"](exp_k=6.0)
crop = ns["HalfPlaneCrop"]()

rng = np.random.default_rng(2026)
cases = {
    "uniform [0, 1], not symmetric": rng.uniform(0.0, 1.0, size=(1000, 32, 32, 1)),
    "uniform [0, 1] with the centre pixel set to 1": None,
    "normal (negative values allowed)": rng.normal(0.0, 1.0, size=(1000, 32, 32, 1)) * 0.3,
    "sparse spikes": (rng.uniform(size=(1000, 32, 32, 1)) > 0.97).astype(np.float64),
}
x = rng.uniform(0.0, 1.0, size=(1000, 32, 32, 1))
x[:, 16, 16, 0] = 1.0
cases["uniform [0, 1] with the centre pixel set to 1"] = x
ref_idx = np.array([(32 - i) % 32 for i in range(32)])
out = {}
for name, arr in cases.items():
    arr = arr.astype(np.float32)
    in_asym = float(np.max(np.abs(arr - arr[:, ref_idx][:, :, ref_idx])))
    a = layer(tf.constant(arr)).numpy()
    asym = float(np.max(np.abs(a - a[:, ref_idx][:, :, ref_idx])))
    scale = float(np.max(np.abs(a)))
    half = crop(tf.constant(a)).numpy()
    # Rebuild the full map from rows 0 to 16 by the reflection and compare.
    rebuilt = np.concatenate([half, half[:, 1:16][:, ::-1][:, :, ref_idx]], axis=1)
    rebuild_err = float(np.max(np.abs(rebuilt - a)))
    out[name] = {"n": int(len(arr)), "input_max_asymmetry": in_asym, "output_max_asymmetry": asym,
                 "output_max_abs": scale, "full_map_rebuilt_from_rows_0_16_max_error": rebuild_err}
    print(f"{name:48s} input asym {in_asym:.3g} | output asym {asym:.3g} (|a| max {scale:.3g}) | rebuilt from rows 0-16: max err {rebuild_err:.3g}")
(HERE / "B_half" / "sym_check.json").write_text(json.dumps(out, indent=1))
