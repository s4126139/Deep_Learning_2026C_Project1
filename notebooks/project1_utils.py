"""Shared helpers for the COSC3007 Project 1 notebooks.

Only data loading, exact metrics/statistics, timing, FLOPs, and logging live
here; model architectures and training loops stay visible in the notebooks so
that the report (a PDF of a notebook) can quote them and the reduced notebook
remains self-contained.
"""

from __future__ import annotations

import csv
import datetime as dt
import hashlib
import json
import math
import os
import platform
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from typing import Any

import numpy as np
from scipy.stats import binomtest, chi2, t as student_t
from sklearn.metrics import f1_score

ROOT = Path(__file__).resolve().parent.parent
DATASET_PATH = ROOT / "student_dataset.npz"
ARTIFACTS = ROOT / "artifacts"
FIGURES = ARTIFACTS / "figures"
EXPERIMENTS_CSV = ARTIFACTS / "experiments.csv"
RUNS_DIR = ARTIFACTS / "runs"
MODELS_DIR = ROOT / "models"

# Fixed class order: model outputs map to these labels by index, in every notebook.
CLASS_NAMES = np.array(list("abcdefghk"))

EXPERIMENT_COLUMNS = [
    "timestamp",
    "run_id",
    "step",
    "notebook",
    "rung_or_screen",
    "config",
    "hypothesis",
    "seed",
    "val_acc",
    "val_correct",
    "val_total",
    "val_loss",
    "train_acc",
    "train_loss",
    "train_val_acc_gap",
    "val_macro_f1",
    "band_clean_correct",
    "band_clean_total",
    "band_clean_acc",
    "band_trans_correct",
    "band_trans_total",
    "band_trans_acc",
    "band_streak_correct",
    "band_streak_total",
    "band_streak_acc",
    "trainable_params",
    "non_trainable_params",
    "total_params",
    "flops_per_image",
    "keras_size_bytes",
    "keras_size_with_opt_bytes",
    "best_epoch",
    "epochs_run",
    "train_time_s",
    "infer_gpu_ms_per_img",
    "infer_gpu_b1_p50_ms",
    "infer_gpu_b1_p90_ms",
    "infer_cpu_ms_per_img",
    "infer_cpu_b1_p50_ms",
    "infer_cpu_b1_p90_ms",
    "predict_fn_mode",
    "infer_batch_size",
    "hardware",
    "tf_version",
    "keras_version",
    "dataset_sha256_prefix",
    "split_sha256_prefix",
    "test_acc",
    "test_correct",
    "test_total",
    "test_loss",
    "test_macro_f1",
    "notes",
]


def load_dataset(path: Path = DATASET_PATH) -> tuple[np.ndarray, np.ndarray]:
    """Return (images, labels): float32 (N, 32, 32) in [0, 1] and string labels (N,)."""
    with np.load(path) as data:
        images, labels = data["images"], data["labels"]
    unknown = set(np.unique(labels)) - set(CLASS_NAMES)
    if unknown:
        raise ValueError(f"unexpected labels: {sorted(unknown)}")
    return images, labels


def label_indices(labels: np.ndarray) -> np.ndarray:
    """Map string labels to integer class indices in CLASS_NAMES order."""
    return np.searchsorted(CLASS_NAMES, labels)


def dataset_sha256(path: Path = DATASET_PATH) -> str:
    """SHA-256 of the dataset file, recorded so results can be tied to the exact data."""
    digest = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            digest.update(chunk)
    return digest.hexdigest()


def save_figure(fig, name: str) -> Path:
    """Save a Matplotlib figure as artifacts/figures/<name>.png (used by report and explainer)."""
    FIGURES.mkdir(parents=True, exist_ok=True)
    path = FIGURES / f"{name}.png"
    fig.savefig(path, dpi=150, bbox_inches="tight")
    return path


def load_split(
    path: Path = ARTIFACTS / "split.json",
) -> tuple[np.ndarray, np.ndarray, np.ndarray, dict]:
    """Load (train_idx, val_idx, test_idx, thresholds) and verify split SHA-256 hashes."""
    with open(path, encoding="utf-8") as fh:
        data = json.load(fh)
    arrays = {}
    for name in ("train", "val", "test"):
        arr = np.asarray(data[name], dtype=np.int64)
        if not np.all(arr[:-1] < arr[1:]):
            raise ValueError(f"{name} indices in {path} are not strictly ascending")
        got = hashlib.sha256(arr.astype("<i8").tobytes()).hexdigest()
        expected = data["sha256"][name]
        if got != expected:
            raise ValueError(f"{name} SHA-256 mismatch: {got} != {expected}")
        arrays[name] = arr
    return arrays["train"], arrays["val"], arrays["test"], data["thresholds"]


def split_sha256_prefix(path: Path = ARTIFACTS / "split.json", n: int = 12) -> str:
    """Short combined SHA-256 prefix of train/val/test split digests."""
    with open(path, encoding="utf-8") as fh:
        data = json.load(fh)
    combined = ":".join(data["sha256"][k] for k in ("train", "val", "test"))
    return hashlib.sha256(combined.encode("utf-8")).hexdigest()[:n]


def compute_line_ratio(images: np.ndarray, boundary_tol: float = 1e-9) -> np.ndarray:
    """Exact float64 line_ratio (Step 2 definition) for (N, 32, 32) images."""
    if images.ndim == 4 and images.shape[-1] == 1:
        images = images[..., 0]
    yy, xx = np.mgrid[0:32, 0:32]
    dx = xx - 16
    dy = 16 - yy
    r2 = dx * dx + dy * dy
    ring = (r2 >= 4) & (r2 <= 196)

    angles = np.arange(0, 180, 2, dtype=np.float64)
    w_on = np.zeros((len(angles), 1024), dtype=np.float64)
    w_off = np.zeros((len(angles), 1024), dtype=np.float64)
    min_margin = math.inf

    for k, ang in enumerate(angles):
        rad = np.radians(ang)
        dist = np.abs(-np.sin(rad) * dx + np.cos(rad) * dy)
        for bnd in (1.0, 3.0):
            delta = np.abs(dist[ring] - bnd)
            non_bnd = delta > boundary_tol
            if non_bnd.any():
                min_margin = min(min_margin, float(delta[non_bnd].min()))
        on_mask = ring & (dist <= 1.0 + boundary_tol)
        off_mask = ring & (dist >= 3.0 - boundary_tol)
        w_on[k] = on_mask.ravel().astype(np.float64) / on_mask.sum()
        w_off[k] = off_mask.ravel().astype(np.float64) / off_mask.sum()

    assert min_margin >= 1e-6, f"line_ratio non-boundary margin too small: {min_margin}"

    flat64 = images.reshape(len(images), 1024).astype(np.float64)
    mean_on = flat64 @ w_on.T
    mean_off = flat64 @ w_off.T
    ratios = mean_on / (mean_off + 1e-8)
    return ratios.max(axis=1)


def compute_global_stats(images: np.ndarray) -> np.ndarray:
    """Exact five global statistics of report Table 7, computed in float64 -> (N, 5) float32."""
    if images.ndim == 4 and images.shape[-1] == 1:
        images = images[..., 0]
    x64 = images.astype(np.float64)
    flat = x64.reshape(len(x64), 1024)
    yy, xx = np.mgrid[0:32, 0:32]
    rho = np.hypot(xx - 16, 16 - yy)
    border = (np.minimum(xx, 31 - xx) < 2) | (np.minimum(yy, 31 - yy) < 2)
    outer = rho > 12.0

    feats = np.column_stack(
        [
            flat.mean(axis=1),
            flat.std(axis=1),
            x64[:, border].mean(axis=1),
            x64[:, 12:20, 12:20].mean(axis=(1, 2)),
            x64[:, outer].mean(axis=1),
        ]
    )
    return feats.astype(np.float32)


def band_masks(line_ratio: np.ndarray, thresholds: dict) -> dict[str, np.ndarray]:
    """Return boolean masks for the three line_ratio bands (clean / transition / streak)."""
    t_low = float(thresholds["transition_low"])
    tau = float(thresholds["tau"])
    return {
        "clean": line_ratio <= t_low,
        "transition": (line_ratio > t_low) & (line_ratio <= tau),
        "streak": line_ratio > tau,
    }


def per_band_accuracy(
    y_true: np.ndarray, y_pred: np.ndarray, masks: dict[str, np.ndarray]
) -> dict[str, dict[str, Any]]:
    """Compute exact integer counts and float64 accuracies in each line_ratio band."""
    correct = y_true == y_pred
    out: dict[str, dict[str, Any]] = {}
    for name, mask in masks.items():
        n = int(mask.sum())
        k = int(correct[mask].sum())
        out[name] = {"correct": k, "total": n, "acc": float(k / n) if n else float("nan")}
    return out


def wilson_ci(k: int, n: int, z: float = 1.959963984540054) -> tuple[float, float, float]:
    """Return (rate, low, high) 95% Wilson score interval in float64."""
    p = k / n
    denom = 1.0 + (z * z) / n
    center = (p + (z * z) / (2.0 * n)) / denom
    half = z * math.sqrt(p * (1.0 - p) / n + (z * z) / (4.0 * n * n)) / denom
    return float(p), float(center - half), float(center + half)


def exact_mcnemar(y_true: np.ndarray, pred_a: np.ndarray, pred_b: np.ndarray) -> dict[str, Any]:
    """Exact two-sided McNemar test on paired predictions over the same split (Rule 1)."""
    ca = y_true == pred_a
    cb = y_true == pred_b
    b = int(np.sum(ca & ~cb))  # A right, B wrong
    c = int(np.sum(~ca & cb))  # A wrong, B right
    p_val = float(binomtest(min(b, c), b + c, 0.5, alternative="two-sided").pvalue) if (b + c) > 0 else 1.0
    acc_a = float(ca.mean(dtype=np.float64))
    acc_b = float(cb.mean(dtype=np.float64))
    return {
        "b_a_only": b,
        "c_b_only": c,
        "discordant": b + c,
        "p_value": p_val,
        "acc_a": acc_a,
        "acc_b": acc_b,
        "diff_pp": float((acc_b - acc_a) * 100.0),
    }


def chi2_sd_ci(values: np.ndarray | list[float], alpha: float = 0.05) -> dict[str, float]:
    """Exact normal-theory mean, sample SD, SE, chi-square CI for SD, and t-CI for mean."""
    arr = np.asarray(values, dtype=np.float64)
    m = len(arr)
    df = m - 1
    mean = float(np.mean(arr))
    sd = float(np.std(arr, ddof=1))
    se = float(sd / math.sqrt(m))
    sd_lo = float(sd * math.sqrt(df / chi2.ppf(1.0 - alpha / 2.0, df)))
    sd_hi = float(sd * math.sqrt(df / chi2.ppf(alpha / 2.0, df)))
    t_crit = float(student_t.ppf(1.0 - alpha / 2.0, df))
    return {
        "n": m,
        "mean": mean,
        "sd": sd,
        "se": se,
        "sd_ci_low": sd_lo,
        "sd_ci_high": sd_hi,
        "mean_ci_low": mean - t_crit * se,
        "mean_ci_high": mean + t_crit * se,
    }


def count_model_params(model) -> dict[str, int]:
    """Exact integer trainable, non-trainable, and total parameter counts."""
    trainable = int(sum(int(np.prod(w.shape)) for w in model.trainable_weights))
    non_trainable = int(sum(int(np.prod(w.shape)) for w in model.non_trainable_weights))
    total = int(model.count_params())
    assert trainable + non_trainable == total, (
        f"param sum mismatch: {trainable} + {non_trainable} != {total}"
    )
    return {
        "trainable_params": trainable,
        "non_trainable_params": non_trainable,
        "total_params": total,
    }


def compute_flops(model, input_shape: tuple[int, ...] | None = None) -> int:
    """Count exact forward-pass FLOPs per image (batch 1) via the TF graph profiler."""
    import tensorflow as tf
    from tensorflow.python.profiler.model_analyzer import profile
    from tensorflow.python.profiler.option_builder import ProfileOptionBuilder

    if input_shape is None:
        input_shape = tuple(model.input_shape[1:])
    spec = tf.TensorSpec((1, *input_shape), tf.float32)
    fn = tf.function(lambda x: model(x, training=False))
    graph = fn.get_concrete_function(spec).graph
    opts = ProfileOptionBuilder(ProfileOptionBuilder.float_operation()).with_empty_output().build()
    res = profile(graph, options=opts)
    return int(res.total_float_ops)


def save_inference_model(
    model, infer_path: Path, with_opt_path: Path | None = None
) -> tuple[int, int]:
    """Save inference-only `.keras` (uncompiled clone, what Cell 2 loads) and optional compiled copy."""
    import keras

    infer_path.parent.mkdir(parents=True, exist_ok=True)
    # In Keras 3.15, saving a compiled model embeds Adam moment variables in model.weights.h5.
    # Wrapping the same inputs/outputs in an uncompiled keras.Model strips optimizer state cleanly.
    inp = model.inputs[0] if len(model.inputs) == 1 else model.inputs
    out = model.outputs[0] if len(model.outputs) == 1 else model.outputs
    infer_model = keras.Model(inputs=inp, outputs=out, name=model.name)
    infer_model.save(infer_path)
    infer_bytes = int(os.path.getsize(infer_path))

    if with_opt_path is not None:
        with_opt_path.parent.mkdir(parents=True, exist_ok=True)
        model.save(with_opt_path)
        with_opt_bytes = int(os.path.getsize(with_opt_path))
    else:
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "compiled.keras"
            model.save(p)
            with_opt_bytes = int(os.path.getsize(p))
    return infer_bytes, with_opt_bytes


def make_predict_fn(model, batch_size: int = 256, mode: str = "compiled"):
    """Return a predict_fn(x) -> (N, 9) float32 probabilities using compiled call or model.predict."""
    import tensorflow as tf

    if mode == "model.predict":
        def _predict(x: np.ndarray) -> np.ndarray:
            return np.asarray(model.predict(x, batch_size=batch_size, verbose=0), dtype=np.float32)
        return _predict

    if mode == "compiled":
        in_shape = tuple(model.input_shape[1:])
        sig = [tf.TensorSpec((None, *in_shape), tf.float32)]

        @tf.function(input_signature=sig)
        def _forward(batch):
            return model(batch, training=False)

        def _predict(x: np.ndarray) -> np.ndarray:
            x32 = np.asarray(x, dtype=np.float32)
            outs = [_forward(x32[i : i + batch_size]).numpy() for i in range(0, len(x32), batch_size)]
            return np.concatenate(outs, axis=0)

        return _predict

    raise ValueError(f"Unknown predict_fn mode: {mode}")


def benchmark_gpu_inference(
    model,
    x_val: np.ndarray,
    batch_size: int = 256,
    n_warmup: int = 5,
    n_repeats: int = 21,
    n_single_warmup: int = 100,
    n_single: int = 1024,
    mode: str = "compiled",
) -> dict[str, float]:
    """Benchmark GPU whole-split predict_fn (median ms/img) and batch-1 latency (p50/p90 ms)."""
    import tensorflow as tf

    x32 = np.asarray(x_val, dtype=np.float32)
    pred_fn = make_predict_fn(model, batch_size=batch_size, mode=mode)
    for _ in range(n_warmup):
        _ = pred_fn(x32)

    whole_ms = []
    for _ in range(n_repeats):
        t0 = time.perf_counter()
        _ = pred_fn(x32)
        whole_ms.append((time.perf_counter() - t0) * 1000.0 / len(x32))

    in_shape = tuple(model.input_shape[1:])
    sig = [tf.TensorSpec((1, *in_shape), tf.float32)]

    @tf.function(input_signature=sig)
    def _single(x1):
        return model(x1, training=False)

    x1_tf = tf.constant(x32[:1])
    for _ in range(n_single_warmup):
        _ = _single(x1_tf).numpy()

    b1_ms = np.empty(n_single, dtype=np.float64)
    for i in range(n_single):
        t0 = time.perf_counter()
        _ = _single(x1_tf).numpy()
        b1_ms[i] = (time.perf_counter() - t0) * 1000.0

    return {
        "infer_gpu_ms_per_img": float(np.median(whole_ms)),
        "infer_gpu_b1_p50_ms": float(np.percentile(b1_ms, 50)),
        "infer_gpu_b1_p90_ms": float(np.percentile(b1_ms, 90)),
    }


def benchmark_gpu_interleaved(
    models_spec: list[dict[str, str]],
    x_val: np.ndarray,
    batch_size: int = 256,
    n_warmup: int = 5,
    n_rounds: int = 21,
    n_single_warmup: int = 100,
    n_single: int = 1024,
) -> dict[str, dict[str, Any]]:
    """Time multiple `.keras` models back to back on GPU in alternating forward/reverse rounds."""
    import keras
    import tensorflow as tf

    x32 = np.asarray(x_val, dtype=np.float32)
    x1_tf = tf.constant(x32[:1])
    loaded = []
    for item in models_spec:
        mdl = keras.models.load_model(item["model_path"], compile=False, safe_mode=True)
        in_shape = tuple(mdl.input_shape[1:])
        pred_fn = make_predict_fn(mdl, batch_size=batch_size, mode="compiled")

        @tf.function(input_signature=[tf.TensorSpec((1, *in_shape), tf.float32)])
        def _single(x1, _m=mdl):
            return _m(x1, training=False)

        for _ in range(n_warmup):
            _ = pred_fn(x32)
        for _ in range(n_single_warmup):
            _ = _single(x1_tf).numpy()
        loaded.append({"name": item["name"], "pred_fn": pred_fn, "single_fn": _single})

    per_model: dict[str, dict[str, list[float]]] = {
        m["name"]: {"whole_ms": [], "b1_p50_ms": [], "b1_p90_ms": []} for m in loaded
    }
    n_imgs = len(x32)
    b1_buf = np.empty(n_single, dtype=np.float64)
    for r in range(n_rounds):
        order = loaded if (r % 2 == 0) else list(reversed(loaded))
        for m in order:
            t0 = time.perf_counter()
            _ = m["pred_fn"](x32)
            per_model[m["name"]]["whole_ms"].append((time.perf_counter() - t0) * 1000.0 / n_imgs)
            sf = m["single_fn"]
            for i in range(n_single):
                t1 = time.perf_counter()
                _ = sf(x1_tf).numpy()
                b1_buf[i] = (time.perf_counter() - t1) * 1000.0
            per_model[m["name"]]["b1_p50_ms"].append(float(np.percentile(b1_buf, 50)))
            per_model[m["name"]]["b1_p90_ms"].append(float(np.percentile(b1_buf, 90)))

    keras.backend.clear_session()
    out: dict[str, dict[str, Any]] = {}
    for name, vals in per_model.items():
        w = np.asarray(vals["whole_ms"], dtype=np.float64)
        p50 = np.asarray(vals["b1_p50_ms"], dtype=np.float64)
        p90 = np.asarray(vals["b1_p90_ms"], dtype=np.float64)
        out[name] = {
            "gpu_whole_median_ms": float(np.median(w)),
            "gpu_whole_iqr_ms": float(np.percentile(w, 75) - np.percentile(w, 25)),
            "gpu_b1_p50_median_ms": float(np.median(p50)),
            "gpu_b1_p50_iqr_ms": float(np.percentile(p50, 75) - np.percentile(p50, 25)),
            "gpu_b1_p90_median_ms": float(np.median(p90)),
            "gpu_b1_p90_iqr_ms": float(np.percentile(p90, 75) - np.percentile(p90, 25)),
            "gpu_whole_rounds": [float(v) for v in w],
            "gpu_b1_p50_rounds": [float(v) for v in p50],
            "gpu_b1_p90_rounds": [float(v) for v in p90],
        }
    return out


_CPU_WORKER_CODE = r'''
import json, os, sys, time
os.environ["CUDA_VISIBLE_DEVICES"] = ""
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "3"
import numpy as np
import tensorflow as tf
import keras

assert not tf.config.list_physical_devices("GPU"), "CPU worker saw a GPU!"

cache_x = {}
registered = set()

for raw in sys.stdin:
    raw = raw.strip()
    if not raw:
        continue
    req = json.loads(raw)
    if req.get("cmd") == "quit":
        break
    code = req.get("custom_code") or ""
    if code and code not in registered:
        exec(code, {"keras": keras, "tf": tf, "np": np})
        registered.add(code)

    x_path = req["x_path"]
    if x_path not in cache_x:
        cache_x[x_path] = np.load(x_path).astype(np.float32)
    x_val = cache_x[x_path]

    if req.get("cmd") == "interleaved":
        bs = int(req.get("batch_size", 256))
        n_warmup = int(req.get("n_warmup", 3))
        n_rounds = int(req.get("n_rounds", 21))
        n_single_warmup = int(req.get("n_single_warmup", 50))
        n_single = int(req.get("n_single", 1024))
        x1_tf = tf.constant(x_val[:1])
        loaded = []
        for item in req["models"]:
            mdl = keras.models.load_model(item["model_path"], compile=False, safe_mode=True)
            in_shape = tuple(mdl.input_shape[1:])
            @tf.function(input_signature=[tf.TensorSpec((None, *in_shape), tf.float32)])
            def _fwd(b, _m=mdl):
                return _m(b, training=False)
            def _pred(x, _f=_fwd, _bs=bs):
                outs = [_f(x[i : i + _bs]).numpy() for i in range(0, len(x), _bs)]
                return np.concatenate(outs, axis=0)
            @tf.function(input_signature=[tf.TensorSpec((1, *in_shape), tf.float32)])
            def _single(x1, _m=mdl):
                return _m(x1, training=False)
            for _ in range(n_warmup):
                _ = _pred(x_val)
            for _ in range(n_single_warmup):
                _ = _single(x1_tf).numpy()
            loaded.append({"name": item["name"], "pred_fn": _pred, "single_fn": _single})

        per_model = {m["name"]: {"whole_ms": [], "b1_p50_ms": [], "b1_p90_ms": []} for m in loaded}
        b1_buf = np.empty(n_single, dtype=np.float64)
        for r in range(n_rounds):
            order = loaded if (r % 2 == 0) else list(reversed(loaded))
            for m in order:
                t0 = time.perf_counter()
                _ = m["pred_fn"](x_val)
                per_model[m["name"]]["whole_ms"].append((time.perf_counter() - t0) * 1000.0 / len(x_val))
                sf = m["single_fn"]
                for i in range(n_single):
                    t1 = time.perf_counter()
                    _ = sf(x1_tf).numpy()
                    b1_buf[i] = (time.perf_counter() - t1) * 1000.0
                per_model[m["name"]]["b1_p50_ms"].append(float(np.percentile(b1_buf, 50)))
                per_model[m["name"]]["b1_p90_ms"].append(float(np.percentile(b1_buf, 90)))

        keras.backend.clear_session()
        resp = {}
        for name, vals in per_model.items():
            w = np.asarray(vals["whole_ms"], dtype=np.float64)
            p50 = np.asarray(vals["b1_p50_ms"], dtype=np.float64)
            p90 = np.asarray(vals["b1_p90_ms"], dtype=np.float64)
            resp[name] = {
                "cpu_whole_median_ms": float(np.median(w)),
                "cpu_whole_iqr_ms": float(np.percentile(w, 75) - np.percentile(w, 25)),
                "cpu_b1_p50_median_ms": float(np.median(p50)),
                "cpu_b1_p50_iqr_ms": float(np.percentile(p50, 75) - np.percentile(p50, 25)),
                "cpu_b1_p90_median_ms": float(np.median(p90)),
                "cpu_b1_p90_iqr_ms": float(np.percentile(p90, 75) - np.percentile(p90, 25)),
                "cpu_whole_rounds": [float(v) for v in w],
                "cpu_b1_p50_rounds": [float(v) for v in p50],
                "cpu_b1_p90_rounds": [float(v) for v in p90],
            }
        sys.stdout.write(json.dumps(resp) + "\n")
        sys.stdout.flush()
        continue

    model = keras.models.load_model(req["model_path"], compile=False, safe_mode=True)
    bs = int(req.get("batch_size", 256))
    mode = req.get("mode", "compiled")
    n_warmup = int(req.get("n_warmup", 3))
    n_repeats = int(req.get("n_repeats", 11))
    n_single_warmup = int(req.get("n_single_warmup", 50))
    n_single = int(req.get("n_single", 1024))

    in_shape = tuple(model.input_shape[1:])
    if mode == "model.predict":
        def pred_fn(x):
            return np.asarray(model.predict(x, batch_size=bs, verbose=0), dtype=np.float32)
    else:
        @tf.function(input_signature=[tf.TensorSpec((None, *in_shape), tf.float32)])
        def _fwd(b):
            return model(b, training=False)
        def pred_fn(x):
            outs = [_fwd(x[i : i + bs]).numpy() for i in range(0, len(x), bs)]
            return np.concatenate(outs, axis=0)

    for _ in range(n_warmup):
        _ = pred_fn(x_val)

    whole_ms = []
    for _ in range(n_repeats):
        t0 = time.perf_counter()
        _ = pred_fn(x_val)
        whole_ms.append((time.perf_counter() - t0) * 1000.0 / len(x_val))

    @tf.function(input_signature=[tf.TensorSpec((1, *in_shape), tf.float32)])
    def _single(x1):
        return model(x1, training=False)

    x1_tf = tf.constant(x_val[:1])
    for _ in range(n_single_warmup):
        _ = _single(x1_tf).numpy()

    b1_ms = np.empty(n_single, dtype=np.float64)
    for i in range(n_single):
        t0 = time.perf_counter()
        _ = _single(x1_tf).numpy()
        b1_ms[i] = (time.perf_counter() - t0) * 1000.0

    keras.backend.clear_session()
    resp = {
        "infer_cpu_ms_per_img": float(np.median(whole_ms)),
        "infer_cpu_b1_p50_ms": float(np.percentile(b1_ms, 50)),
        "infer_cpu_b1_p90_ms": float(np.percentile(b1_ms, 90)),
    }
    sys.stdout.write(json.dumps(resp) + "\n")
    sys.stdout.flush()
'''


class CpuBenchmarkWorker:
    """Persistent isolated CPU-only subprocess (CUDA_VISIBLE_DEVICES='', determinism off)."""

    def __init__(self, custom_code: str = "") -> None:
        self._tmpdir = tempfile.TemporaryDirectory(prefix="p1_cpu_bench_")
        self._x_paths: dict[str, str] = {}
        self._custom_code = custom_code
        env = {k: v for k, v in os.environ.items() if k != "LD_LIBRARY_PATH"}
        env["CUDA_VISIBLE_DEVICES"] = ""
        env["TF_CPP_MIN_LOG_LEVEL"] = "3"
        self._proc = subprocess.Popen(
            [sys.executable, "-u", "-c", _CPU_WORKER_CODE],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            env=env,
        )

    def register_array(self, key: str, arr: np.ndarray) -> str:
        if key not in self._x_paths:
            p = os.path.join(self._tmpdir.name, f"{key}.npy")
            np.save(p, np.asarray(arr, dtype=np.float32))
            self._x_paths[key] = p
        return self._x_paths[key]

    def benchmark(
        self,
        model_path: Path,
        x_key: str,
        x_arr: np.ndarray,
        batch_size: int = 256,
        mode: str = "compiled",
        n_warmup: int = 3,
        n_repeats: int = 11,
        n_single_warmup: int = 50,
        n_single: int = 1024,
    ) -> dict[str, float]:
        x_path = self.register_array(x_key, x_arr)
        req = {
            "model_path": str(model_path),
            "x_path": x_path,
            "batch_size": batch_size,
            "mode": mode,
            "n_warmup": n_warmup,
            "n_repeats": n_repeats,
            "n_single_warmup": n_single_warmup,
            "n_single": n_single,
            "custom_code": self._custom_code,
        }
        assert self._proc.stdin is not None and self._proc.stdout is not None
        self._proc.stdin.write(json.dumps(req) + "\n")
        self._proc.stdin.flush()
        line = self._proc.stdout.readline()
        if not line:
            err = self._proc.stderr.read() if self._proc.stderr else ""
            raise RuntimeError(f"CPU benchmark worker exited unexpectedly:\n{err}")
        return json.loads(line)

    def benchmark_interleaved(
        self,
        models_spec: list[dict[str, str]],
        x_key: str,
        x_arr: np.ndarray,
        batch_size: int = 256,
        n_warmup: int = 3,
        n_rounds: int = 21,
        n_single_warmup: int = 50,
        n_single: int = 1024,
    ) -> dict[str, dict[str, Any]]:
        """Run R alternating forward/reverse timing rounds across models inside one CPU process."""
        x_path = self.register_array(x_key, x_arr)
        req = {
            "cmd": "interleaved",
            "models": [{"name": m["name"], "model_path": str(m["model_path"])} for m in models_spec],
            "x_path": x_path,
            "batch_size": batch_size,
            "n_warmup": n_warmup,
            "n_rounds": n_rounds,
            "n_single_warmup": n_single_warmup,
            "n_single": n_single,
            "custom_code": self._custom_code,
        }
        assert self._proc.stdin is not None and self._proc.stdout is not None
        self._proc.stdin.write(json.dumps(req) + "\n")
        self._proc.stdin.flush()
        line = self._proc.stdout.readline()
        if not line:
            err = self._proc.stderr.read() if self._proc.stderr else ""
            raise RuntimeError(f"CPU benchmark worker exited unexpectedly during interleaved run:\n{err}")
        return json.loads(line)

    def close(self) -> None:
        if self._proc.poll() is None and self._proc.stdin is not None:
            try:
                self._proc.stdin.write(json.dumps({"cmd": "quit"}) + "\n")
                self._proc.stdin.flush()
            except BrokenPipeError:
                pass
            self._proc.wait(timeout=10)
        self._tmpdir.cleanup()


def hardware_summary() -> str:
    """Concise single-line hardware label (GPU + CPU)."""
    cpu = platform.processor() or platform.machine()
    try:
        out = subprocess.check_output(
            ["nvidia-smi", "--query-gpu=name", "--format=csv,noheader"],
            text=True,
            stderr=subprocess.DEVNULL,
        ).strip().splitlines()[0]
    except Exception:
        out = "no-gpu"
    try:
        with open("/proc/cpuinfo", encoding="utf-8") as fh:
            for line in fh:
                if line.startswith("model name"):
                    cpu = line.split(":", 1)[1].strip()
                    break
    except OSError:
        pass
    return f"{out} | {cpu}"


def clear_step_runs(step: int, csv_path: Path = EXPERIMENTS_CSV) -> None:
    """Remove existing rows for `step` so a fresh-kernel notebook run never duplicates rows."""
    if not csv_path.exists():
        return
    with open(csv_path, encoding="utf-8", newline="") as fh:
        rows = list(csv.DictReader(fh))
    kept = [r for r in rows if str(r.get("step")) != str(step)]
    with open(csv_path, "w", encoding="utf-8", newline="") as fh:
        writer = csv.DictWriter(fh, fieldnames=EXPERIMENT_COLUMNS)
        writer.writeheader()
        for r in kept:
            writer.writerow({k: r.get(k, "") for k in EXPERIMENT_COLUMNS})


def _fmt_csv_val(v: Any) -> str:
    if v is None:
        return ""
    if isinstance(v, (bool, np.bool_)):
        return str(bool(v))
    if isinstance(v, (int, np.integer)):
        return str(int(v))
    if isinstance(v, (float, np.floating)):
        fv = float(v)
        return "" if math.isnan(fv) else repr(fv)
    return str(v)


def log_run(
    *,
    run_id: str,
    step: int,
    notebook: str,
    rung_or_screen: str,
    config: str,
    hypothesis: str,
    seed: int,
    y_val: np.ndarray | None = None,
    val_preds: np.ndarray | None = None,
    val_loss: float | None = None,
    train_acc: float | None = None,
    train_loss: float | None = None,
    band_masks_val: dict[str, np.ndarray] | None = None,
    y_test: np.ndarray | None = None,
    test_preds: np.ndarray | None = None,
    test_loss: float | None = None,
    band_masks_test: dict[str, np.ndarray] | None = None,
    params: dict[str, int],
    flops_per_image: int,
    keras_size_bytes: int,
    keras_size_with_opt_bytes: int,
    best_epoch: int,
    epochs_run: int,
    train_time_s: float,
    gpu_bench: dict[str, float] | None = None,
    cpu_bench: dict[str, float] | None = None,
    predict_fn_mode: str,
    infer_batch_size: int,
    hardware: str,
    tf_version: str,
    keras_version: str,
    dataset_sha_prefix: str,
    split_sha_prefix: str,
    history: dict[str, list[float]] | None = None,
    notes: str = "",
    csv_path: Path = EXPERIMENTS_CSV,
    runs_dir: Path = RUNS_DIR,
) -> dict[str, Any]:
    """Append one full-precision row to experiments.csv and save artifacts/runs/<run_id>.npz."""
    val_correct = val_total = val_acc = val_macro_f1 = train_val_gap = None
    test_correct = test_total = test_acc = test_macro_f1 = None
    bands: dict[str, dict[str, Any]] | None = None
    vp_u8: np.ndarray | None = None
    tp_u8: np.ndarray | None = None

    if val_preds is not None:
        assert y_val is not None and band_masks_val is not None
        y_val_i = np.asarray(y_val, dtype=np.int64)
        vp_u8 = np.asarray(val_preds, dtype=np.uint8)
        assert len(y_val_i) == len(vp_u8) == 4502, f"Expected 4,502 val predictions, got {len(vp_u8)}"
        val_correct = int(np.sum(y_val_i == vp_u8))
        val_total = int(len(y_val_i))
        val_acc = float(val_correct / val_total)
        val_macro_f1 = float(f1_score(y_val_i, vp_u8, average="macro"))
        bands = per_band_accuracy(y_val_i, vp_u8, band_masks_val)
        if train_acc is not None:
            train_val_gap = float(train_acc - val_acc)

    if test_preds is not None:
        assert y_test is not None and band_masks_test is not None
        y_test_i = np.asarray(y_test, dtype=np.int64)
        tp_u8 = np.asarray(test_preds, dtype=np.uint8)
        assert len(y_test_i) == len(tp_u8) == 4502, f"Expected 4,502 test predictions, got {len(tp_u8)}"
        test_correct = int(np.sum(y_test_i == tp_u8))
        test_total = int(len(y_test_i))
        test_acc = float(test_correct / test_total)
        test_macro_f1 = float(f1_score(y_test_i, tp_u8, average="macro"))
        if bands is None:
            bands = per_band_accuracy(y_test_i, tp_u8, band_masks_test)

    gb = gpu_bench or {}
    cb = cpu_bench or {}
    row: dict[str, Any] = {
        "timestamp": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
        "run_id": run_id,
        "step": int(step),
        "notebook": notebook,
        "rung_or_screen": rung_or_screen,
        "config": config,
        "hypothesis": hypothesis,
        "seed": int(seed),
        "val_acc": val_acc,
        "val_correct": val_correct,
        "val_total": val_total,
        "val_loss": None if val_loss is None else float(val_loss),
        "train_acc": None if train_acc is None else float(train_acc),
        "train_loss": None if train_loss is None else float(train_loss),
        "train_val_acc_gap": train_val_gap,
        "val_macro_f1": val_macro_f1,
        "band_clean_correct": None if bands is None else bands["clean"]["correct"],
        "band_clean_total": None if bands is None else bands["clean"]["total"],
        "band_clean_acc": None if bands is None else bands["clean"]["acc"],
        "band_trans_correct": None if bands is None else bands["transition"]["correct"],
        "band_trans_total": None if bands is None else bands["transition"]["total"],
        "band_trans_acc": None if bands is None else bands["transition"]["acc"],
        "band_streak_correct": None if bands is None else bands["streak"]["correct"],
        "band_streak_total": None if bands is None else bands["streak"]["total"],
        "band_streak_acc": None if bands is None else bands["streak"]["acc"],
        "trainable_params": int(params["trainable_params"]),
        "non_trainable_params": int(params["non_trainable_params"]),
        "total_params": int(params["total_params"]),
        "flops_per_image": int(flops_per_image),
        "keras_size_bytes": int(keras_size_bytes),
        "keras_size_with_opt_bytes": int(keras_size_with_opt_bytes),
        "best_epoch": int(best_epoch),
        "epochs_run": int(epochs_run),
        "train_time_s": float(train_time_s),
        "infer_gpu_ms_per_img": gb.get("infer_gpu_ms_per_img"),
        "infer_gpu_b1_p50_ms": gb.get("infer_gpu_b1_p50_ms"),
        "infer_gpu_b1_p90_ms": gb.get("infer_gpu_b1_p90_ms"),
        "infer_cpu_ms_per_img": cb.get("infer_cpu_ms_per_img"),
        "infer_cpu_b1_p50_ms": cb.get("infer_cpu_b1_p50_ms"),
        "infer_cpu_b1_p90_ms": cb.get("infer_cpu_b1_p90_ms"),
        "predict_fn_mode": predict_fn_mode,
        "infer_batch_size": int(infer_batch_size),
        "hardware": hardware,
        "tf_version": tf_version,
        "keras_version": keras_version,
        "dataset_sha256_prefix": dataset_sha_prefix,
        "split_sha256_prefix": split_sha_prefix,
        "test_acc": test_acc,
        "test_correct": test_correct,
        "test_total": test_total,
        "test_loss": None if test_loss is None else float(test_loss),
        "test_macro_f1": test_macro_f1,
        "notes": notes,
    }

    csv_path.parent.mkdir(parents=True, exist_ok=True)
    # Upgrade CSV header in-place if new columns (e.g. Step 6 test_* fields) were added.
    if csv_path.exists() and csv_path.stat().st_size > 0:
        with open(csv_path, encoding="utf-8", newline="") as fh:
            reader = csv.DictReader(fh)
            existing_fields = list(reader.fieldnames or [])
            if existing_fields != EXPERIMENT_COLUMNS:
                existing_rows = list(reader)
                with open(csv_path, "w", encoding="utf-8", newline="") as wfh:
                    w = csv.DictWriter(wfh, fieldnames=EXPERIMENT_COLUMNS)
                    w.writeheader()
                    for er in existing_rows:
                        w.writerow({k: er.get(k, "") for k in EXPERIMENT_COLUMNS})
    write_header = not csv_path.exists() or csv_path.stat().st_size == 0
    with open(csv_path, "a", encoding="utf-8", newline="") as fh:
        writer = csv.DictWriter(fh, fieldnames=EXPERIMENT_COLUMNS)
        if write_header:
            writer.writeheader()
        writer.writerow({k: _fmt_csv_val(row[k]) for k in EXPERIMENT_COLUMNS})

    runs_dir.mkdir(parents=True, exist_ok=True)
    hist = history or {}
    npz_payload: dict[str, Any] = {
        "history_loss": np.asarray(hist.get("loss", []), dtype=np.float64),
        "history_accuracy": np.asarray(hist.get("accuracy", []), dtype=np.float64),
        "history_val_loss": np.asarray(hist.get("val_loss", []), dtype=np.float64),
        "history_val_accuracy": np.asarray(hist.get("val_accuracy", []), dtype=np.float64),
    }
    if vp_u8 is not None:
        npz_payload["val_preds"] = vp_u8
    if tp_u8 is not None:
        npz_payload["test_preds"] = tp_u8
    for k, v in hist.items():
        npz_payload[f"history_{k}"] = np.asarray(v, dtype=np.float64)
    np.savez_compressed(runs_dir / f"{run_id}.npz", **npz_payload)
    return row
