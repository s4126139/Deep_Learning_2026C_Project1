"""Run Cell 2 of a reduced notebook exactly as written in this fresh process, then predict on the 25,498
training-plus-validation ("fitted") images with the notebook's own predict_fn path (batch 1,024, no XLA).

    python cell2_predict.py <notebook> <model dir> <out.npz> [--force-fallback]

Needs only NumPy, TensorFlow, and Keras (it runs in the temporary version environments too). The fitted
images are rebuilt from artifacts/split.json (train and validation indices, SHA-256 checked); the test
indices are never used. --force-fallback makes keras.models.load_model raise, so Cell 2 must rebuild the
network and read only the weights. Writes the probabilities and a JSON record next to <out.npz>.
"""

import hashlib
import io
import json
import os
import sys
import time
from contextlib import redirect_stdout
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
nb_path, model_dir, out_path = Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve(), Path(sys.argv[3]).resolve()
force_fallback = "--force-fallback" in sys.argv[4:]

import numpy as np  # noqa: E402

split = json.loads((ROOT / "artifacts" / "split.json").read_text())
parts = {}
for name in ("train", "val"):
    arr = np.asarray(split[name], dtype=np.int64)
    assert hashlib.sha256(arr.astype("<i8").tobytes()).hexdigest() == split["sha256"][name]
    parts[name] = arr
fit_idx = np.sort(np.concatenate([parts["train"], parts["val"]]))
with np.load(ROOT / "student_dataset.npz") as z:
    X_fit = z["images"][fit_idx].astype(np.float32)
del parts

cells = [c for c in json.loads(nb_path.read_text())["cells"] if c["cell_type"] == "code"]
src = "".join(cells[1]["source"])
import linecache  # noqa: E402

CELL_FILE = f"<{nb_path.name}:Cell2>"
linecache.cache[CELL_FILE] = (len(src), None, src.splitlines(keepends=True), CELL_FILE)

import keras  # noqa: E402
import tensorflow as tf  # noqa: E402

if force_fallback:
    def _refuse(*args, **kwargs):
        raise RuntimeError("load_model disabled to force the fallback path")
    keras.models.load_model = _refuse

ns: dict = {"__name__": "__main__"}
buf = io.StringIO()
cwd = os.getcwd()
os.chdir(model_dir)
t0 = time.perf_counter()
with redirect_stdout(buf):
    exec(compile(src, CELL_FILE, "exec"), ns)
load_s = time.perf_counter() - t0
os.chdir(cwd)

model = ns["model"]
fwd = ns["_forward_probs"]
t1 = time.perf_counter()
letters = ns["predict_fn"](X_fit)
predict_s = time.perf_counter() - t1
probs = np.concatenate([fwd(X_fit[i : i + 1024][..., None]).numpy() for i in range(0, len(X_fit), 1024)])
assert np.array_equal(letters, ns["CLASS_NAMES"][probs.argmax(1)])
layer_classes = sorted({type(l).__name__ for l in model.layers})
np.savez(out_path, probs=probs, fit_idx=fit_idx)
rec = {
    "notebook": str(nb_path.relative_to(ROOT)),
    "model_dir": str(model_dir.relative_to(ROOT)) if model_dir.is_relative_to(ROOT) else str(model_dir),
    "force_fallback": force_fallback,
    "cell2_stdout": buf.getvalue().strip(),
    "load_path": buf.getvalue().strip().split("loaded via: ")[-1],
    "versions": {"python": sys.version.split()[0], "tensorflow": tf.__version__, "keras": keras.__version__, "numpy": np.__version__},
    "devices": [d.name for d in tf.config.list_physical_devices()],
    "n_fit": int(len(X_fit)),
    "trainable_params": int(sum(int(np.prod(w.shape)) for w in model.trainable_weights)),
    "total_params": int(sum(int(np.prod(w.shape)) for w in model.weights)),
    "layer_classes": layer_classes,
    "input_shape": list(model.input_shape),
    "layer_output_shapes": [[l.name, type(l).__name__, list(l.output.shape)] for l in model.layers],
    "cell2_load_s": load_s,
    "predict_fn_first_call_all_fitted_s": predict_s,
}
out_path.with_suffix(".json").write_text(json.dumps(rec, indent=1))
print(json.dumps({k: rec[k] for k in ("load_path", "versions", "trainable_params", "total_params", "layer_classes")}))
