"""Pilot: which support box and log-range grid recover training sources best (label-free; training split only)."""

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

X_all, _ = p1.load_dataset()
train_idx, _, _, thr = p1.load_split()
x = X_all[train_idx[:512]].astype(np.float32)
del X_all
lr = p1.compute_line_ratio(x)
clean = lr <= thr["transition_low"]
streak = lr > thr["tau"]

results = []
starts = pr.shared_starts(4)
grid = np.arange(3.0, 7.01, 0.5)
for box in (16, 18, 20, 22, 24, 26):
    t0 = time.perf_counter()
    res = pr.retrieve(x, box=box, grid=grid, refine=(0.25,), starts=starts, n_hio=300, n_er=50)
    secs = time.perf_counter() - t0
    row = {
        "box": box,
        "median_rms": float(np.median(res["rms"])),
        "median_rms_clean": float(np.median(res["rms"][clean])),
        "median_rms_streak": float(np.median(res["rms"][streak])) if streak.any() else None,
        "share_below_0.02": float(np.mean(res["rms"] <= 0.02)),
        "log_range_quartiles": [float(q) for q in np.percentile(res["log_range"], [5, 25, 50, 75, 95])],
        "seconds": secs,
    }
    results.append(row)
    print(json.dumps(row), flush=True)
    np.savez_compressed(ROOT / "models" / "phase" / f"pilot_box{box}.npz", **res, idx=train_idx[:512])

(Path(__file__).resolve().parent / "pilot_settings.json").write_text(json.dumps(results, indent=1))
