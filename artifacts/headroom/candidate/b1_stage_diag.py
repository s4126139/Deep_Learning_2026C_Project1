"""Where does batch-1 CPU latency grow for 17- and 18-row maps? Random weights, the candidate's layer shapes,
models truncated after each block; 400 interleaved batch-1 calls per model. CPU only, no data.

    CUDA_VISIBLE_DEVICES=-1 uv run python artifacts/headroom/candidate/b1_stage_diag.py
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

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
import hr_lib as H  # noqa: E402

STOPS = ["pre", "s1_c1", "s1_c2", "s1_pool", "s2_c1", "s2_c2", "s2_pool", "s3_c1", "head"]


def build(rows: int, stop: str) -> keras.Model:
    inp = keras.Input((32, 32, 1))
    x = H.SpectralInverse2D()(inp)
    if rows < 32:
        x = H.CropMap(0, 0, rows, 32)(x)
    x = keras.layers.Normalization(axis=None, mean=0.0, variance=1.0)(x)
    x = H.AddCoords2D(0, 0, rows, 32)(x)
    names = ["pre"]
    if stop != "pre":
        for st, (n, ch) in enumerate([(2, 24), (2, 48), (1, 96)], 1):
            for c in range(1, n + 1):
                x = keras.layers.Conv2D(ch, 3, padding="same", activation="relu")(x)
                names.append(f"s{st}_c{c}")
                if names[-1] == stop:
                    return keras.Model(inp, x)
            if st < 3:
                x = keras.layers.MaxPooling2D(2)(x)
                names.append(f"s{st}_pool")
                if names[-1] == stop:
                    return keras.Model(inp, x)
        x = keras.layers.GlobalAveragePooling2D()(x)
        x = keras.layers.Dense(9, activation="softmax")(x)
    return keras.Model(inp, x)


rng = np.random.default_rng(0)
xs = [rng.random((1, 32, 32, 1), dtype=np.float32) for _ in range(8)]
res = {}
for stop in STOPS:
    fns = {}
    for rows in (32, 20, 18, 17, 16):
        keras.utils.set_random_seed(0)
        m = build(rows, stop)
        fns[rows] = tf.function(lambda b, m=m: m(b, training=False), input_signature=[tf.TensorSpec((None, 32, 32, 1), tf.float32)], jit_compile=False)
        for _ in range(30):
            fns[rows](xs[0]).numpy()
    t = {r: [] for r in fns}
    for i in range(400):
        for r in (list(fns) if i % 2 == 0 else list(fns)[::-1]):
            t0 = time.perf_counter()
            fns[r](xs[i % 8]).numpy()
            t[r].append((time.perf_counter() - t0) * 1000.0)
    res[stop] = {r: float(np.median(v)) for r, v in t.items()}
    print(f"{stop:8s} " + "  ".join(f"{r}r {res[stop][r]:.3f}" for r in fns), flush=True)
out = {"medians_ms": res, "loadavg": list(os.getloadavg()), "tf": tf.__version__}
(HERE / "b1_stage_diag.json").write_text(json.dumps(out, indent=1))
print("load", out["loadavg"])
