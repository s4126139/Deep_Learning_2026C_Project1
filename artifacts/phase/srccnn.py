"""A classifier that reads the recovered source (the digit) instead of the spectrum (validation only).

The recovered source is known only up to a circular shift and a 180-degree turn, so training turns each
source by 180 degrees with probability 0.5 and shifts it by up to 2 pixels; prediction averages the
source and its 180-degree turn. Training also redraws eligible sources with the same random affine
transform as the spectrum augmentation (no spectrum is computed here). Recipe otherwise as the spectrum
models: AdamW, warm-up cosine, mixup 0.2, EMA 0.993, fixed epochs, final EMA weights.
"""

from __future__ import annotations

import json
import time

import keras
import numpy as np
import src_lib as S
import tensorflow as tf
from srccnn_norm import normalise  # noqa: F401  (shared with the test evaluation)

H = S.H
DEFAULT = {"width": 32, "epochs": 60, "lr": 3e-3, "wd": 1e-4, "bs": 128, "mixup": 0.2, "ema": 0.993,
           "rot_deg": 12.0, "shear": 0.2, "scale": 0.08, "aspect": 0.08, "shift": 2, "p_affine": 1.0}


def affine(images: np.ndarray, rng: np.random.Generator, cfg: dict) -> np.ndarray:
    rows = S._affine_inverse(rng, len(images), cfg, centre=15.5)
    out = tf.raw_ops.ImageProjectiveTransformV3(
        images=tf.constant(images), transforms=tf.constant(rows), output_shape=tf.constant([32, 32]),
        fill_value=tf.constant(0.0), interpolation="BILINEAR", fill_mode="CONSTANT")
    return out.numpy()


class SourceDataset(H.MixupBatchDataset):
    def __init__(self, x, y, cfg, seed, eligible):
        super().__init__(x, y, batch_size=cfg["bs"], mixup_alpha=cfg["mixup"], seed=seed)
        self.cfg = cfg
        self.eligible = eligible

    def __getitem__(self, batch_idx):
        sl = self._order[batch_idx * self.bs : (batch_idx + 1) * self.bs]
        xb = self.x[sl].copy()
        yb = self.y[sl].copy()
        m = len(sl)
        rng = np.random.default_rng([self.seed, self.epoch, batch_idx, 777])
        pick = self.eligible[sl] & (rng.random(m) < self.cfg["p_affine"])
        if pick.any():
            xb[pick] = affine(xb[pick], rng, self.cfg)
        turn = rng.random(m) < 0.5
        xb[turn] = xb[turn, ::-1, ::-1]
        s = int(self.cfg["shift"])
        if s > 0:
            dy = rng.integers(-s, s + 1, m)
            dx = rng.integers(-s, s + 1, m)
            for i in range(m):
                xb[i] = np.roll(xb[i], (dy[i], dx[i]), axis=(0, 1))
        if m > 1 and self.alpha > 0:
            rng2 = np.random.default_rng(self.seed * 100003 + self.epoch * 1009 + batch_idx)
            perm = rng2.permutation(m)
            lam = rng2.beta(self.alpha, self.alpha, size=(m, 1)).astype(np.float32)
            xb = lam[:, :, None, None] * xb + (1.0 - lam[:, :, None, None]) * xb[perm]
            yb = lam * yb + (1.0 - lam) * yb[perm]
        return xb, yb


def build(width: int) -> keras.Model:
    inp = keras.Input((32, 32, 1), name="source")
    x = inp
    for stage, (n_conv, mult) in enumerate([(2, 1), (2, 2), (1, 4)], 1):
        for c in range(1, n_conv + 1):
            x = keras.layers.Conv2D(width * mult, 3, padding="same", activation="relu", name=f"s{stage}_c{c}")(x)
        if stage < 3:
            x = keras.layers.MaxPooling2D(2, name=f"s{stage}_pool")(x)
    x = keras.layers.GlobalAveragePooling2D(name="gap")(x)
    out = keras.layers.Dense(9, activation="softmax", name="probs")(x)
    return keras.Model(inp, out, name=f"srccnn_w{width}")


def tta_probs(model: keras.Model, x: np.ndarray) -> np.ndarray:
    """Mean probabilities over the source and its 180-degree turn."""
    a = H.predict_probs(model, x, 1024)
    b = H.predict_probs(model, np.ascontiguousarray(x[:, ::-1, ::-1]), 1024)
    return 0.5 * (a + b)


def save_inference_copy(model: keras.Model, path) -> None:
    """Save the weights in a fresh, uncompiled copy (the custom learning-rate schedule is not serialisable)."""
    clean = build(int(model.get_layer("s1_c1").filters))
    clean.set_weights(model.get_weights())
    clean.save(path)


def run_and_log(run_id: str, seed: int, overrides: dict, hypothesis: str, src: dict) -> dict:
    cfg = {**DEFAULT, **overrides}
    x_tr = normalise(src["sources_train"])
    x_va = normalise(src["sources_val"])
    eligible = S.eligible_mask(src, S.DEFAULT_SRC)
    y_tr = keras.utils.to_categorical(H.y_train, 9).astype(np.float32)
    keras.backend.clear_session()
    keras.utils.set_random_seed(seed)
    model = build(int(cfg["width"]))
    ds = SourceDataset(x_tr, y_tr, cfg, seed, eligible)
    spe = len(ds)
    sched = H.WarmupCosineSchedule(cfg["lr"], max(5, cfg["epochs"] // 20) * spe, cfg["epochs"] * spe, alpha=0.005)
    opt = keras.optimizers.AdamW(learning_rate=sched, weight_decay=cfg["wd"])
    opt.exclude_from_weight_decay(var_names=["bias"])
    model.compile(optimizer=opt, loss=H.clipped_cross_entropy, metrics=[keras.metrics.CategoricalAccuracy(name="accuracy")])
    ema = H.EMACallback(cfg["ema"], x_eval=x_va, y_eval=H.y_val)
    t0 = time.perf_counter()
    hist = model.fit(ds, epochs=int(cfg["epochs"]), callbacks=[ema], verbose=0)
    train_s = time.perf_counter() - t0
    p_va = tta_probs(model, x_va)
    p_tr = tta_probs(model, x_tr)
    preds = p_va.argmax(1).astype(np.uint8)
    correct = int(np.sum(preds == H.y_val))
    save_inference_copy(model, S.PHASE_MODELS / f"{run_id}.keras")
    S.RUNS_DIR.mkdir(parents=True, exist_ok=True)
    np.savez_compressed(S.RUNS_DIR / f"{run_id}.npz", val_preds=preds, val_probs_cpu=p_va.astype(np.float32),
                        train_probs=p_tr.astype(np.float32), history_val_accuracy=np.asarray(ema.val_acc),
                        history_loss=np.asarray(hist.history["loss"]))
    bc = H.band_counts(preds)
    row = {
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%S"), "run_id": run_id, "variant": "srccnn", "role": "source",
        "seed": seed, "val_acc": correct / len(H.y_val), "val_correct": correct, "val_total": len(H.y_val),
        "band_clean_acc": bc["band_clean_acc"], "band_trans_acc": bc["band_trans_acc"],
        "band_streak_acc": bc["band_streak_acc"], "val_acc_gpu": correct / len(H.y_val),
        "val_loss": float(-np.mean(np.log(np.clip(p_va[np.arange(len(H.y_val)), H.y_val], 1e-7, 1)))),
        "train_acc_last": float(hist.history["accuracy"][-1]),
        "trainable_params": H.p1.count_model_params(model)["trainable_params"],
        "flops_per_image": H.p1.compute_flops(model), "train_time_s": train_s, "wall_s": train_s,
        "cfg_json": json.dumps(cfg, sort_keys=True), "src_json": "", "hypothesis": hypothesis,
        "hardware": H.hardware_string(), "tf_version": tf.__version__,
    }
    import csv  # noqa: PLC0415

    new = not S.CSV_PATH.exists()
    with open(S.CSV_PATH, "a", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=S.CSV_COLUMNS)
        if new:
            w.writeheader()
        w.writerow(row)
    print(f"[{run_id}] s{seed} val {100 * row['val_acc']:.2f}% clean {100 * bc['band_clean_acc']:.2f} "
          f"trans {100 * bc['band_trans_acc']:.2f} streak {100 * bc['band_streak_acc']:.2f} "
          f"| params {row['trainable_params']:,} | train {train_s / 60:.2f} min", flush=True)
    keras.backend.clear_session()
    return row
