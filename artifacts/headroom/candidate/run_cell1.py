"""Execute Cell 1 of a reduced notebook in this fresh process, exactly as written, then save what the proofs need.

    env -u LD_LIBRARY_PATH uv run --env-file .env python artifacts/headroom/candidate/run_cell1.py \
        artifacts/headroom/candidate/B_half/s4126139_project1_reduced_notebook.ipynb <out_model.keras> <tag>

Run from the repository root (Cell 1 reads student_dataset.npz from the working directory). Cell 1 trains on
the training plus validation images (25,498) and never predicts on the test split. After it returns, this
script saves `model` (the uncompiled inference network Cell 1 defines) to <out_model.keras>, and writes to
models/headroom_cell1_<tag>.npz (git-ignored): every weight, the ten teachers' mean training probabilities,
and the model's probabilities on the 25,498 fitted images on the GPU and on the CPU.
"""

import hashlib
import io
import json
import os
import sys
import time
from contextlib import redirect_stdout
from pathlib import Path

nb_path, out_model, tag = sys.argv[1], Path(sys.argv[2]), sys.argv[3]
cells = [c for c in json.loads(Path(nb_path).read_text())["cells"] if c["cell_type"] == "code"]
src = "".join(cells[0]["source"])
# Register the cell's source the way IPython does, so tf.function/autograph can read it as in a notebook kernel.
import linecache  # noqa: E402

CELL_FILE = f"<{Path(nb_path).name}:Cell1>"
linecache.cache[CELL_FILE] = (len(src), None, src.splitlines(keepends=True), CELL_FILE)
ns: dict = {"__name__": "__main__"}
buf = io.StringIO()


class Tee(io.TextIOBase):
    def write(self, s):
        sys.__stdout__.write(s)
        sys.__stdout__.flush()
        buf.write(s)
        return len(s)


t0 = time.perf_counter()
with redirect_stdout(Tee()):
    exec(compile(src, CELL_FILE, "exec"), ns)
wall_s = time.perf_counter() - t0

import numpy as np  # noqa: E402
import tensorflow as tf  # noqa: E402

model = ns["model"]
out_model.parent.mkdir(parents=True, exist_ok=True)
model.save(out_model)
sha = hashlib.sha256(out_model.read_bytes()).hexdigest()
X_fit = ns["X_fit"]
fwd = ns["_forward_probs"]
probs_gpu = np.concatenate([fwd(X_fit[i : i + 1024]).numpy() for i in range(0, len(X_fit), 1024)])
with tf.device("/CPU:0"):
    probs_cpu = np.concatenate([fwd(X_fit[i : i + 1024]).numpy() for i in range(0, len(X_fit), 1024)])
weights = [w.numpy() for w in model.weights]
np.savez(
    Path("models") / f"headroom_cell1_{tag}.npz",
    teacher_probs_fit=ns["_teacher_probs_fit"],
    probs_gpu=probs_gpu,
    probs_cpu=probs_cpu,
    fit_idx=ns["fit_idx"],
    **{f"w{i:02d}": w for i, w in enumerate(weights)},
)
rec = {
    "notebook": nb_path,
    "tag": tag,
    "model_path": str(out_model),
    "model_sha256": sha,
    "model_bytes": out_model.stat().st_size,
    "trainable_params": int(sum(int(np.prod(w.shape)) for w in model.trainable_weights)),
    "total_params": int(sum(int(np.prod(w.shape)) for w in model.weights)),
    "weight_names": [w.path for w in model.weights],
    "cell1_wall_s": wall_s,
    "n_fit": int(len(X_fit)),
    "teacher_probs_sha256": hashlib.sha256(np.ascontiguousarray(ns["_teacher_probs_fit"]).tobytes()).hexdigest(),
    "gpu_vs_cpu_pred_flips": int(np.sum(probs_gpu.argmax(1) != probs_cpu.argmax(1))),
    "stdout": buf.getvalue(),
    "versions": {"tensorflow": tf.__version__, "keras": ns["keras"].__version__, "numpy": np.__version__, "python": sys.version.split()[0]},
    "gpu": [d.name for d in tf.config.list_physical_devices("GPU")],
}
Path("models").joinpath(f"headroom_cell1_{tag}.json").write_text(json.dumps(rec, indent=1))
print(f"[run_cell1] {tag}: wall {wall_s / 60:.2f} min, sha256 {sha}, {rec['model_bytes']:,} bytes, trainable {rec['trainable_params']:,}", flush=True)
