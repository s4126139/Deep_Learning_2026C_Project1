"""Recover the sources of the training and validation images (label-free) with the settings of pilot 2.

Settings: support box 20 (the tightest box whose recoveries agree across independent starts: median
aligned correlation 0.99997 on 512 training images, see pilot_full.json), 8 shared starts, 600 HIO + 100
error-reduction steps, log range searched on 3.5 to 6.0 in steps of 0.25 and refined by +-0.1 and +-0.05.

Usage: retrieve_all.py trainval     -> models/phase/sources_trainval.npz
       retrieve_all.py test         -> models/phase/sources_test.npz   (only when the test split is read)
"""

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

SETTINGS = {"box": 20, "grid": np.arange(3.5, 6.01, 0.25), "refine": (0.1, 0.05), "n_starts": 8,
            "start_seed": 1, "n_hio": 600, "n_er": 100}


def recover(x: np.ndarray) -> dict[str, np.ndarray]:
    res = pr.retrieve(x, box=SETTINGS["box"], grid=SETTINGS["grid"], refine=SETTINGS["refine"],
                      starts=pr.shared_starts(SETTINGS["n_starts"], seed=SETTINGS["start_seed"]),
                      n_hio=SETTINGS["n_hio"], n_er=SETTINGS["n_er"], chunk=2048, verbose=True)
    res["sources"] = pr.centre_of_mass_roll(res["sources"])
    return res


which = sys.argv[1]
X_all, _ = p1.load_dataset()
train_idx, val_idx, test_idx, _ = p1.load_split()
out = PATH = None
t0 = time.perf_counter()
if which == "trainval":
    tr = recover(X_all[train_idx].astype(np.float32))
    va = recover(X_all[val_idx].astype(np.float32))
    out = {"train_idx": train_idx, "val_idx": val_idx,
           "sources_train": tr["sources"], "rms_train": tr["rms"], "log_range_train": tr["log_range"],
           "sources_val": va["sources"], "rms_val": va["rms"], "log_range_val": va["log_range"]}
    PATH = ROOT / "models" / "phase" / "sources_trainval.npz"
elif which == "test":
    te = recover(X_all[test_idx].astype(np.float32))
    out = {"test_idx": test_idx, "sources_test": te["sources"], "rms_test": te["rms"], "log_range_test": te["log_range"]}
    PATH = ROOT / "models" / "phase" / "sources_test.npz"
else:
    raise SystemExit("argument must be trainval or test")
del X_all
np.savez_compressed(PATH, **out)
print(f"wrote {PATH.name} in {(time.perf_counter() - t0) / 60:.1f} min", flush=True)
for k in [k for k in out if k.startswith("rms_")]:
    r = out[k]
    print(f"{k}: median {np.median(r):.4f}, p95 {np.percentile(r, 95):.4f}, share <= 0.02 {np.mean(r <= 0.02):.4f}", flush=True)
