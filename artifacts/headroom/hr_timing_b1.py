"""One interleaved CPU session: whole-split predict_fn (batch 1,024, no XLA, 21 passes on the 4,502 validation
images) and batch-1 latency (1,000 calls after 50 warm-up calls, models alternating call by call).

    CUDA_VISIBLE_DEVICES=-1 uv run python artifacts/headroom/hr_timing_b1.py <out.json> <name>=<model.keras> ...

The first model is the base; ratios are medians of per-pass (or per-call-pair) ratios to it. Labels are not read.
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
import hr_lib as H  # noqa: E402

X = H.X_val


def make_predict_fn(model):
    @tf.function(input_signature=[tf.TensorSpec((None, 32, 32, 1), tf.float32)], jit_compile=False)
    def _fwd(batch):
        return model(batch, training=False)

    def predict_fn(arr):
        probs = np.concatenate([_fwd(arr[i : i + 1024]).numpy() for i in range(0, len(arr), 1024)], axis=0)
        return H.CLASS_NAMES[np.argmax(probs, axis=1)]

    return predict_fn


def main(out_path, specs):
    names, fns = [], []
    for spec in specs:
        name, path = spec.split("=", 1)
        fn = make_predict_fn(keras.models.load_model(path, compile=False, safe_mode=True))
        for _ in range(3):
            fn(X)
        names.append(name)
        fns.append(fn)
    load_before = os.getloadavg()
    whole = {n: [] for n in names}
    for r in range(21):
        order = list(range(len(names)))
        order = order[r % len(order):] + order[: r % len(order)]
        for i in order:
            t0 = time.perf_counter()
            fns[i](X)
            whole[names[i]].append((time.perf_counter() - t0) * 1000.0 / len(X))
    for _ in range(50):
        for f in fns:
            f(X[:1])
    b1 = {n: [] for n in names}
    for c in range(1000):
        order = list(range(len(names))) if c % 2 == 0 else list(range(len(names)))[::-1]
        for i in order:
            x1 = X[c % len(X) : c % len(X) + 1]
            t0 = time.perf_counter()
            fns[i](x1)
            b1[names[i]].append((time.perf_counter() - t0) * 1000.0)
    load_after = os.getloadavg()
    base = names[0]
    res = {}
    for n in names:
        w = np.asarray(whole[n])
        b = np.asarray(b1[n])
        q1, med, q3 = np.percentile(w, [25, 50, 75])
        res[n] = {
            "whole_median_ms_per_img": float(med), "whole_iqr_ms_per_img": float(q3 - q1),
            "whole_ratio_to_base": float(np.median(w / np.asarray(whole[base]))),
            "b1_p50_ms": float(np.percentile(b, 50)), "b1_p90_ms": float(np.percentile(b, 90)),
            "b1_ratio_to_base": float(np.median(b / np.asarray(b1[base]))),
        }
        print(f"{n:10s} whole {med:.4f} [{q3 - q1:.4f}] ms/img (ratio {res[n]['whole_ratio_to_base']:.3f}) | batch 1 p50 {res[n]['b1_p50_ms']:.3f} "
              f"p90 {res[n]['b1_p90_ms']:.3f} ms (ratio {res[n]['b1_ratio_to_base']:.3f})", flush=True)
    out = {"n_images": int(len(X)), "passes": 21, "b1_calls": 1000, "batch_size": 1024, "xla": False,
           "loadavg_before": list(load_before), "loadavg_after": list(load_after), "tf_version": tf.__version__,
           "hardware": H.hardware_string(), "models": res}
    Path(out_path).write_text(json.dumps(out, indent=1))
    print("load before", load_before, "after", load_after)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2:])
