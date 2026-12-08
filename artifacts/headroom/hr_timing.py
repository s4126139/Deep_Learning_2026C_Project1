"""Interleaved CPU timing of predict_fn-style whole-split calls (batch 1,024, no XLA) on the 4,502 validation images.

Usage (CPU only, quiet machine):
    CUDA_VISIBLE_DEVICES=-1 uv run python artifacts/headroom/hr_timing.py <out.json> <name>=<model.keras> ...
The first model is the base. Each of 21 rounds times every model once, in an order rotated every round;
the per-image time is the call's wall time divided by 4,502. Reported: median and IQR per model, and the
median of the per-round ratio to the base. Labels are not loaded.
"""

import json
import os
import sys
import time
from pathlib import Path

os.environ["CUDA_VISIBLE_DEVICES"] = "-1"
os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "3")
import numpy as np
import tensorflow as tf
import keras

sys.path.insert(0, str(Path(__file__).resolve().parent))
import hr_lib as H  # noqa: E402  (registers the custom layers; loads the training and validation images)

assert not tf.config.list_physical_devices("GPU")
ROUNDS = 21
X = H.X_val


def make_predict_fn(model):
    in_shape = tuple(int(d) for d in model.input_shape[1:])

    @tf.function(input_signature=[tf.TensorSpec((None, *in_shape), tf.float32)], jit_compile=False)
    def _fwd(batch):
        return model(batch, training=False)

    def predict_fn(arr):
        probs = np.concatenate([_fwd(arr[i : i + 1024]).numpy() for i in range(0, len(arr), 1024)], axis=0)
        return H.CLASS_NAMES[np.argmax(probs, axis=1)]

    return predict_fn


def main(out_path: str, specs: list[str]) -> None:
    names, fns = [], []
    for spec in specs:
        name, path = spec.split("=", 1)
        m = keras.models.load_model(path, compile=False, safe_mode=True)
        fn = make_predict_fn(m)
        for _ in range(3):
            fn(X)
        names.append(name)
        fns.append(fn)
    load_before = os.getloadavg()
    times = {n: [] for n in names}
    for r in range(ROUNDS):
        order = list(range(len(names)))
        order = order[r % len(order):] + order[: r % len(order)]
        for i in order:
            t0 = time.perf_counter()
            fns[i](X)
            times[names[i]].append((time.perf_counter() - t0) * 1000.0 / len(X))
    load_after = os.getloadavg()
    base = np.asarray(times[names[0]])
    res = {}
    for n in names:
        a = np.asarray(times[n])
        q1, med, q3 = np.percentile(a, [25, 50, 75])
        res[n] = {
            "median_ms_per_img": float(med),
            "iqr_ms_per_img": float(q3 - q1),
            "ratio_to_base_median": float(np.median(a / base)),
            "rounds_ms_per_img": [float(v) for v in a],
        }
        print(f"{n:28s} {med:.4f} ms/img [IQR {q3 - q1:.4f}] ratio {np.median(a / base):.3f}", flush=True)
    out = {
        "rounds": ROUNDS,
        "batch_size": 1024,
        "xla": False,
        "n_images": int(len(X)),
        "split": "validation (images only)",
        "loadavg_before": list(load_before),
        "loadavg_after": list(load_after),
        "tf_version": tf.__version__,
        "keras_version": keras.__version__,
        "hardware": H.hardware_string(),
        "threads": {"intra": tf.config.threading.get_intra_op_parallelism_threads(), "inter": tf.config.threading.get_inter_op_parallelism_threads()},
        "models": res,
    }
    Path(out_path).write_text(json.dumps(out, indent=1))
    print(f"load average before {load_before}, after {load_after}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2:])
