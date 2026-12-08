"""Proof on the CPU for the H16 root notebook: Cell 1 then Cell 3 in one fresh process, as step 7's proof 5 did.

    CUDA_VISIBLE_DEVICES=-1 uv run python artifacts/headroom/candidate/H16/cpu_cell1_cell3.py

Runs in a temporary directory under /tmp that holds a link to student_dataset.npz and a temporary
instructor_dataset.npz with ONLY the 25,498 training-plus-validation ("fitted") images and labels (the test
images are never written), which is deleted at the end. Cell 1 and Cell 3 are executed exactly as written in
the root notebook. Writes artifacts/headroom/candidate/H16/proof_cpu_cell1.json and saves the CPU-trained
network to models/candH16/cpu_cell1_model.keras (git-ignored folder).
"""

import hashlib
import io
import json
import linecache
import os
import shutil
import sys
import tempfile
import time
from contextlib import redirect_stdout
from pathlib import Path

os.environ["CUDA_VISIBLE_DEVICES"] = "-1"
ROOT = Path(__file__).resolve().parents[4]
NB = ROOT / "s4126139_project1_reduced_notebook.ipynb"
cells = ["".join(c["source"]) for c in json.loads(NB.read_text())["cells"] if c["cell_type"] == "code"]
nb_sha = hashlib.sha256(NB.read_bytes()).hexdigest()

import numpy as np  # noqa: E402

split = json.loads((ROOT / "artifacts" / "split.json").read_text())
fit_idx = np.sort(np.concatenate([np.asarray(split["train"], dtype=np.int64), np.asarray(split["val"], dtype=np.int64)]))
tmp = Path(tempfile.mkdtemp(prefix="h16_cpu_cell1_"))
os.symlink(ROOT / "student_dataset.npz", tmp / "student_dataset.npz")
with np.load(ROOT / "student_dataset.npz") as z:
    np.savez(tmp / "instructor_dataset.npz", images=z["images"][fit_idx], labels=z["labels"][fit_idx])


class Tee(io.TextIOBase):
    def __init__(self, buf):
        self.buf = buf

    def write(self, s):
        sys.__stdout__.write(s)
        sys.__stdout__.flush()
        self.buf.write(s)
        return len(s)


ns: dict = {"__name__": "__main__"}
out = {}
cwd = os.getcwd()
os.chdir(tmp)
try:
    for k in (0, 2):
        name = f"<{NB.name}:Cell{k + 1}>"
        linecache.cache[name] = (len(cells[k]), None, cells[k].splitlines(keepends=True), name)
        buf = io.StringIO()
        t0 = time.perf_counter()
        with redirect_stdout(Tee(buf)):
            exec(compile(cells[k], name, "exec"), ns)
        out[f"cell{k + 1}_wall_s"] = time.perf_counter() - t0
        out[f"cell{k + 1}_stdout"] = buf.getvalue().strip()
finally:
    os.chdir(cwd)
    (tmp / "instructor_dataset.npz").unlink(missing_ok=True)
    shutil.rmtree(tmp, ignore_errors=True)
out["temporary_instructor_dataset_deleted"] = not tmp.exists()

import tensorflow as tf  # noqa: E402

model = ns["model"]
(ROOT / "models" / "candH16").mkdir(parents=True, exist_ok=True)
model.save(ROOT / "models" / "candH16" / "cpu_cell1_model.keras")
X_fit = ns["X_fit"]
assert np.array_equal(ns["fit_idx"], fit_idx)
probs = np.concatenate([ns["_forward_probs"](X_fit[i : i + 1024]).numpy() for i in range(0, len(X_fit), 1024)])
gpu = np.load(ROOT / "models" / "headroom_cell1_H16_run1.npz")
gpu_probs_cpu = gpu["probs_cpu"]
gpu_w = [gpu[k] for k in sorted(k for k in gpu.files if k.startswith("w"))]
cpu_w = [w.numpy() for w in model.weights]
out.update({
    "notebook": NB.name,
    "notebook_sha256": nb_sha,
    "python": sys.version.split()[0],
    "tensorflow": tf.__version__,
    "keras": ns["keras"].__version__,
    "numpy": np.__version__,
    "devices": [d.name for d in tf.config.list_physical_devices()],
    "cell1_wall_min": out["cell1_wall_s"] / 60.0,
    "trainable_params": int(sum(int(np.prod(w.shape)) for w in model.trainable_weights)),
    "total_params": int(sum(int(np.prod(w.shape)) for w in model.weights)),
    "n_fitted": int(len(X_fit)),
    "agreement_with_gpu_trained_candidate": int(np.sum(probs.argmax(1) == gpu_probs_cpu.argmax(1))),
    "max_prob_diff_vs_gpu_trained_candidate": float(np.max(np.abs(probs - gpu_probs_cpu))),
    "max_weight_abs_diff_vs_gpu_trained_candidate": float(max(np.max(np.abs(a - b)) for a, b in zip(cpu_w, gpu_w))),
    "teacher_probs_max_diff_vs_gpu_run": float(np.max(np.abs(ns["_teacher_probs_fit"] - gpu["teacher_probs_fit"]))),
    "gpu_trained_candidate_sha256": "af76ad8885c69e56a538df09d1fd101ddaa96d7dddd77f411392d6fad96644f7",
    "instructor_dataset_contents": "temporary copy of the 25,498 training-plus-validation images and labels only; deleted",
    "loadavg_end": list(os.getloadavg()),
})
(ROOT / "artifacts" / "headroom" / "candidate" / "H16" / "proof_cpu_cell1.json").write_text(json.dumps(out, indent=1))
print(f"[cpu proof] Cell 1 {out['cell1_wall_min']:.1f} min; agreement {out['agreement_with_gpu_trained_candidate']:,}/{out['n_fitted']:,}; "
      f"max weight diff {out['max_weight_abs_diff_vs_gpu_trained_candidate']:.3g}", flush=True)
