"""Pilot 2: full retrieval settings per box, and agreement between two independent sets of starts.

Agreement: the two recoveries of the same image are compared after the best circular shift and the best
of the two orientations (a source and its 180-degree turn have the same spectrum); Pearson correlation.
Label-free; the first 512 training images only.
"""

import json
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "notebooks"))
sys.path.insert(0, str(Path(__file__).resolve().parent))

import numpy as np  # noqa: E402
import project1_utils as p1  # noqa: E402
import tensorflow as tf  # noqa: E402

for gpu in tf.config.list_physical_devices("GPU"):
    tf.config.experimental.set_memory_growth(gpu, True)
import pr_lib as pr  # noqa: E402


def aligned_corr(a: np.ndarray, b: np.ndarray) -> float:
    """Max correlation of a with every circular shift of b and of b turned by 180 degrees."""
    best = -1.0
    za = (a - a.mean()) / (a.std() + 1e-12)
    for cand in (b, b[::-1, ::-1]):
        zb = (cand - cand.mean()) / (cand.std() + 1e-12)
        # Circular cross-correlation by FFT gives the correlation at every shift at once.
        cc = np.real(np.fft.ifft2(np.fft.fft2(za) * np.conj(np.fft.fft2(zb)))) / za.size
        best = max(best, float(cc.max()))
    return best


X_all, _ = p1.load_dataset()
train_idx, _, _, thr = p1.load_split()
x = X_all[train_idx[:512]].astype(np.float32)
del X_all
grid = np.arange(3.5, 6.01, 0.25)
out = []
for box in (20, 21, 22):
    runs = []
    for seed in (1, 2):
        t0 = time.perf_counter()
        res = pr.retrieve(x, box=box, grid=grid, refine=(0.1, 0.05), starts=pr.shared_starts(8, seed=seed),
                          n_hio=600, n_er=100)
        res["seconds"] = time.perf_counter() - t0
        runs.append(res)
    corr = np.array([aligned_corr(runs[0]["sources"][i], runs[1]["sources"][i]) for i in range(len(x))])
    row = {
        "box": box,
        "median_rms": [float(np.median(r["rms"])) for r in runs],
        "p95_rms": [float(np.percentile(r["rms"], 95)) for r in runs],
        "share_below_0.01": [float(np.mean(r["rms"] <= 0.01)) for r in runs],
        "agreement_median": float(np.median(corr)),
        "agreement_share_above_0.95": float(np.mean(corr > 0.95)),
        "seconds_per_512": [round(r["seconds"], 1) for r in runs],
    }
    out.append(row)
    print(json.dumps(row), flush=True)
(Path(__file__).resolve().parent / "pilot_full.json").write_text(json.dumps(out, indent=1))
