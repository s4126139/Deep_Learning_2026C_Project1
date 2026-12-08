"""Interleaved timing of two reduced notebooks' Cell 2 predict_fn in ONE process: the submitted notebook (root)
and a candidate. Each Cell 2 runs as written in its own namespace and loads its own model file. Images: the
25,498 fitted images and their first 4,502 (no labels read; the test split is not used).

    CUDA_VISIBLE_DEVICES=-1 uv run python timing_cand.py <candidate dir> <out.json>          # CPU session
    env -u LD_LIBRARY_PATH uv run --env-file .env python timing_cand.py <candidate dir> <out.json>   # GPU session

Measured per model: first call (the first predict_fn call after loading, on the 4,502 images, includes
tracing); whole-split ms per image over 21 passes for each image set, models alternating in rotated order
every pass (median, IQR, median of the per-pass ratio candidate / submitted); batch-1 latency over 1,000
calls after 50 warm-up calls, models alternating call by call (median and 90th percentile).
"""

import io
import json
import os
import sys
import time
from contextlib import redirect_stdout
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
cand_dir, out_path = Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve()
import hashlib  # noqa: E402

import numpy as np  # noqa: E402

split = json.loads((ROOT / "artifacts" / "split.json").read_text())
idx = []
for name in ("train", "val"):
    arr = np.asarray(split[name], dtype=np.int64)
    assert hashlib.sha256(arr.astype("<i8").tobytes()).hexdigest() == split["sha256"][name]
    idx.append(arr)
fit_idx = np.sort(np.concatenate(idx))
with np.load(ROOT / "student_dataset.npz") as z:
    X_fit = z["images"][fit_idx].astype(np.float32)
sets = {"fitted_25498": X_fit, "first_4502": X_fit[:4502]}

import keras  # noqa: E402
import tensorflow as tf  # noqa: E402

load_before = os.getloadavg()


def load(nb: Path, model_dir: Path) -> dict:
    src = "".join([c for c in json.loads(nb.read_text())["cells"] if c["cell_type"] == "code"][1]["source"])
    ns: dict = {"__name__": "__main__"}
    cwd = os.getcwd()
    os.chdir(model_dir)
    with redirect_stdout(io.StringIO()) as buf:
        exec(compile(src, f"<{nb.name}:Cell2:{model_dir.name}>", "exec"), ns)
    os.chdir(cwd)
    ns["_stdout"] = buf.getvalue().strip()
    return ns


models = {
    "submitted": load(ROOT / "s4126139_project1_reduced_notebook.ipynb", ROOT),
    "candidate": load(cand_dir / "s4126139_project1_reduced_notebook.ipynb", cand_dir),
}
names = list(models)
res = {n: {"cell2_stdout": models[n]["_stdout"]} for n in names}
# First call on the 4,502 images, alternating which model goes first is not possible for a first call, so
# the submitted model goes first here and the order is recorded.
for n in names:
    t0 = time.perf_counter()
    models[n]["predict_fn"](sets["first_4502"])
    res[n]["first_call_ms_4502"] = (time.perf_counter() - t0) * 1000.0
for n in names:
    for _ in range(3):
        for x in sets.values():
            models[n]["predict_fn"](x)
for sname, x in sets.items():
    t = {n: [] for n in names}
    for r in range(21):
        order = names if r % 2 == 0 else names[::-1]
        for n in order:
            t0 = time.perf_counter()
            models[n]["predict_fn"](x)
            t[n].append((time.perf_counter() - t0) * 1000.0 / len(x))
    for n in names:
        a = np.asarray(t[n])
        q1, med, q3 = np.percentile(a, [25, 50, 75])
        res[n][f"whole_{sname}"] = {"median_ms_per_img": float(med), "iqr_ms_per_img": float(q3 - q1), "passes_ms_per_img": [float(v) for v in a]}
    res["candidate"][f"whole_{sname}"]["ratio_to_submitted_median"] = float(np.median(np.asarray(t["candidate"]) / np.asarray(t["submitted"])))
one = X_fit[:1]
for _ in range(50):
    for n in names:
        models[n]["predict_fn"](one)
lat = {n: [] for n in names}
for i in range(1000):
    for n in (names if i % 2 == 0 else names[::-1]):
        xi = X_fit[i : i + 1]
        t0 = time.perf_counter()
        models[n]["predict_fn"](xi)
        lat[n].append((time.perf_counter() - t0) * 1000.0)
for n in names:
    a = np.asarray(lat[n])
    res[n]["batch1_p50_ms"] = float(np.percentile(a, 50))
    res[n]["batch1_p90_ms"] = float(np.percentile(a, 90))
out = {
    "device": "GPU" if tf.config.list_physical_devices("GPU") else "CPU",
    "devices": [d.name for d in tf.config.list_physical_devices()],
    "loadavg_before": list(load_before),
    "loadavg_after": list(os.getloadavg()),
    "versions": {"tensorflow": tf.__version__, "keras": keras.__version__, "numpy": np.__version__},
    "batch_size": 1024,
    "xla": False,
    "passes": 21,
    "models": res,
}
out_path.write_text(json.dumps(out, indent=1))
for n in names:
    r = res[n]
    print(f"{out['device']} {n:10s} first {r['first_call_ms_4502']:.1f} ms | 25,498: {r['whole_fitted_25498']['median_ms_per_img']:.4f} "
          f"[{r['whole_fitted_25498']['iqr_ms_per_img']:.4f}] | 4,502: {r['whole_first_4502']['median_ms_per_img']:.4f} "
          f"[{r['whole_first_4502']['iqr_ms_per_img']:.4f}] ms/img | b1 p50 {r['batch1_p50_ms']:.3f} p90 {r['batch1_p90_ms']:.3f} ms")
print("ratios", {s: res["candidate"][f"whole_{s}"]["ratio_to_submitted_median"] for s in sets}, "load", out["loadavg_before"], out["loadavg_after"])
