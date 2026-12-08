"""Headroom exploration: the fixed-epoch rehearsal pipeline of the submitted model, driven by a config dict.

The training routine, layers, schedule, EMA, mixup dataset, and distillation targets are copied from
Cell 1 of s4126139_project1_reduced_notebook.ipynb (which reproduces the step 5 rehearsal bit for bit
when trained on the training split with the Normalization adapted on the first 4,096 clean-band
training images). Every option in DEFAULT_CFG left at its default reproduces that rehearsal.

Splits: training split for fitting, validation split for every measurement. The test split is never
indexed, read, or predicted here.
"""

from __future__ import annotations

import csv
import datetime as dt
import json
import math
import os
import platform
import subprocess
import sys
import time
from pathlib import Path

os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "3")
import numpy as np
import tensorflow as tf
import keras
from sklearn.metrics import f1_score

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "notebooks"))
import project1_utils as p1  # noqa: E402

HR_DIR = ROOT / "artifacts" / "headroom"
RUNS_DIR = HR_DIR / "runs"
CSV_PATH = ROOT / "artifacts" / "headroom_runs.csv"
MODELS_DIR = ROOT / "models"
CLASS_NAMES = p1.CLASS_NAMES

tf.config.experimental.enable_op_determinism()
for _gpu in tf.config.list_physical_devices("GPU"):
    tf.config.experimental.set_memory_growth(_gpu, True)

# ---------------------------------------------------------------- data (training and validation only)
_X_ALL, _LABELS = p1.load_dataset()
_Y_ALL = p1.label_indices(_LABELS)
TRAIN_IDX, VAL_IDX, _TEST_IDX, THRESHOLDS = p1.load_split()
X_train = _X_ALL[TRAIN_IDX][..., None].astype(np.float32)
y_train = _Y_ALL[TRAIN_IDX].astype(np.int64)
X_val = _X_ALL[VAL_IDX][..., None].astype(np.float32)
y_val = _Y_ALL[VAL_IDX].astype(np.int64)
# Drop every reference to the full arrays so no later code can reach the test images.
del _X_ALL, _LABELS, _Y_ALL, _TEST_IDX

LR_TRAIN = p1.compute_line_ratio(X_train)
LR_VAL = p1.compute_line_ratio(X_val)
BM_TRAIN = p1.band_masks(LR_TRAIN, THRESHOLDS)
BM_VAL = p1.band_masks(LR_VAL, THRESHOLDS)
# The rehearsal adapted the in-model Normalization on the first 4,096 clean-band training images.
X_TR_CLEAN_REF = X_train[BM_TRAIN["clean"]][:4096].astype(np.float32)
# Optional per-epoch band diagnostics (set by a caller to {"train_clean": (x, y), "train_tau": (x, y)}); None = off.
DIAG = None

DEFAULT_CFG: dict = {
    "role": "student",          # "student" (distilled) or "teacher" (one-hot targets)
    "width": 24,
    "act": "relu",
    "input": "base",            # "base" | "multik" | "signedlog"
    "exp_k": 6.0,
    "exp_ks": [4.0, 6.0, 8.0],  # used by input="multik"
    "crop": None,               # None | 24 | 20 | "half"
    "coords": "uvr",            # "uvr" | "sym" (point-symmetric r*cos2t, r*sin2t, r) | "none"
    "epochs": 100,
    "sched_epochs": None,       # None = epochs
    "ema": 0.993,
    "lr": 3e-3,
    "wd": 1e-4,
    "bs": 128,
    "mixup": 0.2,
    "shot": True,
    "outer": True,
    "teacher": "reh",           # teacher-probability source(s), "+"-joined; ignored for role="teacher"
    "T": 2.0,
    "alpha": 0.5,
    "alpha_band": None,         # [alpha_low, alpha_high]: alpha_high above transition_low, alpha_low otherwise
    "drop_streak": False,       # drop training images above tau from the fitted set
    "sam_rho": 0.0,             # sharpness-aware minimisation radius (0 = off)
    "rep": False,               # RepVGG-style 3x3 + 1x1 training branches folded at inference
    "blurpool": False,          # anti-aliased max pooling (max stride 1, then fixed binomial blur stride 2)
    "fm_teachers": None,        # "reh": online function matching against the ten rehearsal teachers
    "layout": None,             # None = [[2, 1], [2, 2], [1, 4]]: (convs, width multiplier) per stage
    "dml": 0.0,                 # deep mutual learning weight (0 = off): a peer student trained alongside
}


def full_cfg(overrides: dict) -> dict:
    cfg = dict(DEFAULT_CFG)
    unknown = set(overrides) - set(cfg)
    assert not unknown, f"unknown config keys: {sorted(unknown)}"
    cfg.update(overrides)
    return cfg


# ---------------------------------------------------------------- layers (inference)
@keras.saving.register_keras_serializable(package="headroom")
class SpectralInverse2D(keras.layers.Layer):
    """Zero the centre pixel, undo log compression, apply shifted 2D IFFT, and scale to unit RMS."""

    def __init__(self, exp_k: float = 6.0, **kwargs):
        super().__init__(**kwargs)
        self.exp_k = float(exp_k)

    def call(self, inputs):
        no_dc = np.ones((1, 32, 32), dtype=np.float32)
        no_dc[0, 16, 16] = 0.0
        scale = tf.cast(self.exp_k, inputs.dtype)
        power = tf.math.expm1(scale * inputs[..., 0]) * tf.constant(no_dc, dtype=inputs.dtype)
        shifted = tf.roll(power, shift=(-16, -16), axis=(1, 2))
        spatial = tf.math.real(tf.signal.fft2d(tf.complex(shifted, -tf.zeros_like(shifted)))) / tf.cast(1024.0, inputs.dtype)
        out = tf.roll(spatial, shift=(16, 16), axis=(1, 2))
        rms = tf.sqrt(tf.reduce_mean(tf.square(out), axis=(1, 2), keepdims=True) + tf.cast(1e-8, inputs.dtype))
        return (out / rms)[..., None]

    def get_config(self):
        return {**super().get_config(), "exp_k": self.exp_k}


@keras.saving.register_keras_serializable(package="headroom")
class MultiSpectralInverse2D(keras.layers.Layer):
    """SpectralInverse2D for several decompression constants, stacked as channels."""

    def __init__(self, exp_ks=(4.0, 6.0, 8.0), **kwargs):
        super().__init__(**kwargs)
        self.exp_ks = [float(k) for k in exp_ks]

    def call(self, inputs):
        outs = []
        for k in self.exp_ks:
            no_dc = np.ones((1, 32, 32), dtype=np.float32)
            no_dc[0, 16, 16] = 0.0
            power = tf.math.expm1(tf.cast(k, inputs.dtype) * inputs[..., 0]) * tf.constant(no_dc, dtype=inputs.dtype)
            shifted = tf.roll(power, shift=(-16, -16), axis=(1, 2))
            spatial = tf.math.real(tf.signal.fft2d(tf.complex(shifted, -tf.zeros_like(shifted)))) / tf.cast(1024.0, inputs.dtype)
            out = tf.roll(spatial, shift=(16, 16), axis=(1, 2))
            rms = tf.sqrt(tf.reduce_mean(tf.square(out), axis=(1, 2), keepdims=True) + tf.cast(1e-8, inputs.dtype))
            outs.append(out / rms)
        return tf.stack(outs, axis=-1)

    def get_config(self):
        return {**super().get_config(), "exp_ks": self.exp_ks}


@keras.saving.register_keras_serializable(package="headroom")
class SignedLogAppend(keras.layers.Layer):
    """Append sign(a) * log1p(|a|) of a single-channel map as a second channel."""

    def call(self, inputs):
        return tf.concat([inputs, tf.sign(inputs) * tf.math.log1p(tf.abs(inputs))], axis=-1)


@keras.saving.register_keras_serializable(package="headroom")
class CropMap(keras.layers.Layer):
    """Fixed crop of rows y0..y0+h-1 and columns x0..x0+w-1."""

    def __init__(self, y0: int = 0, x0: int = 0, h: int = 32, w: int = 32, **kwargs):
        super().__init__(**kwargs)
        self.y0, self.x0, self.h, self.w = int(y0), int(x0), int(h), int(w)

    def call(self, inputs):
        return inputs[:, self.y0 : self.y0 + self.h, self.x0 : self.x0 + self.w, :]

    def get_config(self):
        return {**super().get_config(), "y0": self.y0, "x0": self.x0, "h": self.h, "w": self.w}


def _coord_grid(kind: str) -> np.ndarray:
    xs = (np.arange(32, dtype=np.float32) - 16.0) / 16.0
    ys = (16.0 - np.arange(32, dtype=np.float32)) / 16.0
    uu, vv = np.meshgrid(xs, ys, indexing="xy")
    rr = np.sqrt(uu * uu + vv * vv).astype(np.float32)
    if kind == "uvr":
        return np.stack([uu, vv, rr], axis=-1)
    if kind == "sym":
        # r*cos(2t) = (u^2 - v^2) / r and r*sin(2t) = 2uv / r: invariant under (u, v) -> (-u, -v).
        safe = np.where(rr > 0, rr, 1.0).astype(np.float32)
        c2 = np.where(rr > 0, (uu * uu - vv * vv) / safe, 0.0).astype(np.float32)
        s2 = np.where(rr > 0, 2.0 * uu * vv / safe, 0.0).astype(np.float32)
        return np.stack([c2, s2, rr], axis=-1)
    raise ValueError(kind)


@keras.saving.register_keras_serializable(package="headroom")
class AddCoords2D(keras.layers.Layer):
    """Append fixed coordinate channels for the (possibly cropped) window of the 32x32 map."""

    def __init__(self, y0: int = 0, x0: int = 0, h: int = 32, w: int = 32, kind: str = "uvr", **kwargs):
        super().__init__(**kwargs)
        self.y0, self.x0, self.h, self.w, self.kind = int(y0), int(x0), int(h), int(w), str(kind)

    def call(self, inputs):
        grid = _coord_grid(self.kind)[self.y0 : self.y0 + self.h, self.x0 : self.x0 + self.w][None]
        coords = tf.broadcast_to(
            tf.constant(grid, dtype=inputs.dtype),
            tf.concat([tf.shape(inputs)[:1], [self.h, self.w, 3]], axis=0),
        )
        return tf.concat([inputs, coords], axis=-1)

    def get_config(self):
        return {**super().get_config(), "y0": self.y0, "x0": self.x0, "h": self.h, "w": self.w, "kind": self.kind}


@keras.saving.register_keras_serializable(package="headroom")
class BlurPool2D(keras.layers.Layer):
    """Fixed [1,2,1] x [1,2,1] / 16 depthwise blur with stride 2 (Zhang, 2019); no weights."""

    def call(self, inputs):
        c = int(inputs.shape[-1])
        k1 = np.array([1.0, 2.0, 1.0], dtype=np.float32)
        k2 = np.outer(k1, k1) / 16.0
        kern = np.tile(k2[:, :, None, None], (1, 1, c, 1)).astype(np.float32)
        return tf.nn.depthwise_conv2d(inputs, tf.constant(kern, dtype=inputs.dtype), strides=[1, 2, 2, 1], padding="SAME")


# ---------------------------------------------------------------- augmentation (training only)
_DFT_SYM_IDX = tf.constant([(32 - i) % 32 for i in range(32)], dtype=tf.int32)
_DC_MASK_NP = np.zeros((1, 32, 32, 1), dtype=bool)
_DC_MASK_NP[0, 16, 16, 0] = True
_DC_MASK = tf.constant(_DC_MASK_NP, dtype=tf.bool)
_YY_NP, _XX_NP = np.mgrid[0:32, 0:32]
_RADIUS_GRID = tf.constant(np.hypot(_XX_NP - 16.0, 16.0 - _YY_NP).astype(np.float32)[None, :, :])


def _dft_conjugate_flip(x):
    return tf.gather(tf.gather(x, _DFT_SYM_IDX, axis=1), _DFT_SYM_IDX, axis=2)


class SymmetricShotNoise(keras.layers.Layer):
    """DFT-symmetric shot noise on squared magnitude, preserving the centre pixel at 1."""

    def __init__(self, scale: float = 200.0, prob: float = 0.8, seed: int = 7113, **kwargs):
        super().__init__(**kwargs)
        self.scale = float(scale)
        self.prob = float(prob)
        self.seed = int(seed)
        self.seed_gen = keras.random.SeedGenerator(self.seed)

    def call(self, inputs, training=None):
        if not training:
            return inputs
        batch_n = tf.shape(inputs)[0]
        power = inputs * inputs
        noise = keras.random.normal(tf.shape(inputs), mean=0.0, stddev=1.0, seed=self.seed_gen)
        noise_sym = (0.5 * math.sqrt(2.0)) * (noise + _dft_conjugate_flip(noise))
        std_power = tf.sqrt(tf.maximum(power, 1e-8) / self.scale)
        power_noisy = tf.clip_by_value(power + noise_sym * std_power, 0.0, 1.0)
        x_noisy = tf.sqrt(tf.maximum(power_noisy, 0.0))
        apply = keras.random.uniform((batch_n, 1, 1, 1), 0.0, 1.0, seed=self.seed_gen) < self.prob
        out = tf.where(apply, x_noisy, inputs)
        out = tf.clip_by_value(0.5 * (out + _dft_conjugate_flip(out)), 0.0, 1.0)
        return tf.where(_DC_MASK, tf.ones_like(out), out)


class OuterRadialFreqMask(keras.layers.Layer):
    """Zero a random outer frequency annulus with inner radius at least 3 pixels."""

    def __init__(self, band_width: float = 2.5, prob: float = 0.5, r_min: float = 3.0, seed: int = 3007, **kwargs):
        super().__init__(**kwargs)
        self.band_width = float(band_width)
        self.prob = float(prob)
        self.r_min = float(r_min)
        self.seed = int(seed)
        self.seed_gen = keras.random.SeedGenerator(self.seed)

    def call(self, inputs, training=None):
        if not training:
            return inputs
        batch_n = tf.shape(inputs)[0]
        r0 = keras.random.uniform((batch_n, 1, 1), self.r_min, 14.0, seed=self.seed_gen)
        rw = keras.random.uniform((batch_n, 1, 1), 0.5 * self.band_width, self.band_width, seed=self.seed_gen)
        drop = (_RADIUS_GRID >= r0) & (_RADIUS_GRID < r0 + rw)
        apply = keras.random.uniform((batch_n, 1, 1), 0.0, 1.0, seed=self.seed_gen) < self.prob
        return inputs * tf.cast(~(drop & apply), inputs.dtype)[..., None]


class MixupBatchDataset(keras.utils.PyDataset):
    """Deterministic per-epoch shuffling with Beta(alpha, alpha) Mixup pairs."""

    def __init__(self, x, y_target, batch_size: int = 128, mixup_alpha: float = 0.2, seed: int = 0):
        super().__init__()
        self.x = np.asarray(x, dtype=np.float32)
        self.y = np.asarray(y_target, dtype=np.float32)
        self.bs = int(batch_size)
        self.alpha = float(mixup_alpha)
        self.seed = int(seed)
        self.epoch = 0
        self._shuffle()

    def _shuffle(self):
        rng = np.random.default_rng(self.seed * 10007 + self.epoch * 97 + 17)
        self._order = rng.permutation(len(self.x)).astype(np.int32)

    def __len__(self):
        return int(math.ceil(len(self.x) / self.bs))

    def __getitem__(self, batch_idx):
        sl = self._order[batch_idx * self.bs : (batch_idx + 1) * self.bs]
        xb = self.x[sl].copy()
        yb = self.y[sl].copy()
        m = len(sl)
        if m > 1 and self.alpha > 0:
            rng = np.random.default_rng(self.seed * 100003 + self.epoch * 1009 + batch_idx)
            perm = rng.permutation(m)
            lam = rng.beta(self.alpha, self.alpha, size=(m, 1)).astype(np.float32)
            xb = lam[:, :, None, None] * xb + (1.0 - lam[:, :, None, None]) * xb[perm]
            yb = lam * yb + (1.0 - lam) * yb[perm]
        return xb, yb

    def on_epoch_end(self):
        self.epoch += 1
        self._shuffle()


class WarmupCosineSchedule(keras.optimizers.schedules.LearningRateSchedule):
    def __init__(self, peak_lr: float, warmup_steps: int, total_steps: int, alpha: float = 0.005):
        super().__init__()
        self.peak_lr = float(peak_lr)
        self.warmup_steps = int(max(1, warmup_steps))
        self.total_steps = int(max(self.warmup_steps + 1, total_steps))
        self.alpha = float(alpha)

    def __call__(self, step):
        step_f = tf.cast(step, tf.float32)
        warm_f = tf.cast(self.warmup_steps, tf.float32)
        tot_f = tf.cast(self.total_steps, tf.float32)
        min_lr = self.peak_lr * self.alpha
        warm_lr = self.peak_lr * (0.05 + 0.95 * (step_f / warm_f))
        prog = tf.clip_by_value((step_f - warm_f) / (tot_f - warm_f), 0.0, 1.0)
        cos_lr = min_lr + 0.5 * (self.peak_lr - min_lr) * (1.0 + tf.cos(math.pi * prog))
        return tf.where(step_f < warm_f, warm_lr, cos_lr)


class EMACallback(keras.callbacks.Callback):
    """Per-step EMA of trainable weights; optional per-epoch validation of the debiased EMA weights."""

    def __init__(self, momentum: float = 0.993, x_eval=None, y_eval=None):
        super().__init__()
        self.momentum = float(momentum)
        self.x_eval = x_eval
        self.y_eval = y_eval
        self.val_acc: list[float] = []
        self.val_loss: list[float] = []
        self.diag: dict[str, list[float]] = {}

    def on_train_begin(self, logs=None):
        self._weights = list(self.model.trainable_weights)
        self._ema = [tf.Variable(tf.zeros_like(w.value), trainable=False) for w in self._weights]
        self._step = 0
        mom = tf.constant(self.momentum, dtype=tf.float32)
        one_minus = tf.constant(1.0 - self.momentum, dtype=tf.float32)

        @tf.function
        def _update():
            for ema_v, w_v in zip(self._ema, self._weights):
                ema_v.assign(mom * ema_v + one_minus * w_v.value)

        self._update = _update
        if self.x_eval is not None:
            mdl = self.model

            @tf.function(jit_compile=False)
            def _fwd(b):
                return mdl(b, training=False)

            self._fwd = _fwd

    def on_train_batch_end(self, batch, logs=None):
        self._step += 1
        self._update()

    def _debiased(self):
        scale = 1.0 / (1.0 - (self.momentum ** self._step))
        return [(e.numpy().astype(np.float64) * scale).astype(np.float32) for e in self._ema]

    def on_epoch_end(self, epoch, logs=None):
        if self.x_eval is None:
            return
        raw = [w.numpy() for w in self._weights]
        for w_v, e_v in zip(self._weights, self._debiased()):
            w_v.assign(e_v)
        probs = np.concatenate([self._fwd(self.x_eval[i : i + 1024]).numpy() for i in range(0, len(self.x_eval), 1024)])
        if DIAG is not None:
            # Step 5 diagnostics (05_tune OverfittingDiagnosticsCallback) on the same EMA weights: a fixed sample of
            # 3,000 clean-band training images, every above-tau training image, and the validation bands.
            for key, (x, yy) in (("train_clean_acc", DIAG["train_clean"]), ("train_tau_acc", DIAG["train_tau"])):
                p = np.concatenate([self._fwd(x[i : i + 1024]).numpy() for i in range(0, len(x), 1024)])
                self.diag.setdefault(key, []).append(float(np.mean(p.argmax(1) == yy, dtype=np.float64)))
            pv = probs.argmax(1)
            self.diag.setdefault("val_clean_acc", []).append(float(np.mean(pv[BM_VAL["clean"]] == self.y_eval[BM_VAL["clean"]], dtype=np.float64)))
            self.diag.setdefault("val_tau_acc", []).append(float(np.mean(pv[BM_VAL["streak"]] == self.y_eval[BM_VAL["streak"]], dtype=np.float64)))
        for w_v, r in zip(self._weights, raw):
            w_v.assign(r)
        p_true = np.clip(probs[np.arange(len(self.y_eval)), self.y_eval].astype(np.float64), 1e-7, 1.0)
        self.val_acc.append(float(np.mean(probs.argmax(1) == self.y_eval)))
        self.val_loss.append(float(-np.mean(np.log(p_true))))

    def on_train_end(self, logs=None):
        for w_v, e_v in zip(self._weights, self._debiased()):
            w_v.assign(e_v)


def clipped_cross_entropy(y_true, y_pred):
    probs = tf.clip_by_value(y_pred, 1e-7, 1.0 - 1e-7)
    return -tf.reduce_sum(y_true * tf.math.log(probs), axis=-1)


# ---------------------------------------------------------------- model
def _crop_window(crop) -> tuple[int, int, int, int]:
    if crop is None:
        return 0, 0, 32, 32
    if crop == "half":
        return 0, 0, 17, 32
    if crop == "h16":
        return 1, 0, 16, 32   # rows 1 to 16: drops row 0 (lag -16), which is its own mirror
    if crop == "h20":
        return 0, 0, 20, 32   # rows 0 to 19: the half-plane plus three mirrored rows
    s = int(crop)
    o = (32 - s) // 2
    return o, o, s, s


def pre_norm_layers(cfg: dict) -> list:
    """Fixed layers between the raw spectrum and the adapted Normalization (no weights)."""
    layers = []
    if cfg["input"] == "base":
        layers.append(SpectralInverse2D(exp_k=cfg["exp_k"], name="inv_spec"))
    elif cfg["input"] == "multik":
        layers.append(MultiSpectralInverse2D(exp_ks=cfg["exp_ks"], name="inv_spec"))
    elif cfg["input"] == "signedlog":
        layers.append(SpectralInverse2D(exp_k=cfg["exp_k"], name="inv_spec"))
        layers.append(SignedLogAppend(name="signed_log"))
    else:
        raise ValueError(cfg["input"])
    if cfg["crop"] is not None:
        y0, x0, h, w = _crop_window(cfg["crop"])
        layers.append(CropMap(y0, x0, h, w, name="crop"))
    return layers


def reference_maps(cfg: dict) -> np.ndarray:
    """Pre-normalisation maps of the 4,096 clean-band training images the rehearsal adapted on."""
    x = tf.constant(X_TR_CLEAN_REF)
    for lyr in pre_norm_layers(cfg):
        x = lyr(x)
    return x.numpy()


class RepConv2D(keras.layers.Layer):
    """Training-time 3x3 + 1x1 (+ identity when shapes match) branches, summed then activated (Ding et al., 2021)."""

    def __init__(self, filters: int, activation: str = "relu", **kwargs):
        super().__init__(**kwargs)
        self.filters = int(filters)
        self.act = keras.activations.get(activation)

    def build(self, input_shape):
        cin = int(input_shape[-1])
        self.k3 = self.add_weight(name="k3", shape=(3, 3, cin, self.filters), initializer="glorot_uniform")
        self.k1 = self.add_weight(name="k1", shape=(1, 1, cin, self.filters), initializer="glorot_uniform")
        self.b = self.add_weight(name="b", shape=(self.filters,), initializer="zeros")
        self.identity = cin == self.filters

    def call(self, x):
        y = tf.nn.conv2d(x, self.k3, 1, "SAME") + tf.nn.conv2d(x, self.k1, 1, "SAME") + self.b
        if self.identity:
            y = y + x
        return self.act(y)

    def folded_kernel(self) -> tuple[np.ndarray, np.ndarray]:
        k = self.k3.numpy().astype(np.float64)
        k[1, 1] += self.k1.numpy()[0, 0].astype(np.float64)
        if self.identity:
            k[1, 1] += np.eye(self.filters)
        return k.astype(np.float32), self.b.numpy()


def build_model(cfg: dict, ref: np.ndarray, seed: int, include_aug: bool, folded: bool = False) -> keras.Model:
    """Three-stage plain CoordConv (2-2-1 3x3 convs, 2x2 max pooling, GAP, softmax), as Cell 1, with options."""
    inp = keras.Input(shape=(32, 32, 1), name="spectrum")
    xs = inp
    if include_aug:
        if cfg["shot"]:
            xs = SymmetricShotNoise(scale=200.0, prob=0.8, seed=7113 + seed * 31, name="aug_shot")(xs)
        if cfg["outer"]:
            xs = OuterRadialFreqMask(band_width=2.5, prob=0.5, r_min=3.0, seed=3007 + seed * 31, name="aug_outer_radial")(xs)
    for lyr in pre_norm_layers(cfg):
        xs = lyr(xs)
    n_ch = int(ref.shape[-1])
    norm_layer = keras.layers.Normalization(axis=None if n_ch == 1 else -1, name="norm_inv")
    norm_layer.adapt(ref)
    x = norm_layer(xs)
    if cfg["coords"] != "none":
        y0, x0, h, w = _crop_window(cfg["crop"])
        x = AddCoords2D(y0, x0, h, w, kind=cfg["coords"], name="add_coords")(x)
    width = int(cfg["width"])
    layout = cfg["layout"] or [[2, 1], [2, 2], [1, 4]]
    n_stages = len(layout)
    for stage, (n_conv, mult) in enumerate(layout, 1):
        channels = int(mult * width)
        for conv_i in range(1, n_conv + 1):
            name = f"s{stage}_c{conv_i}"
            if cfg["rep"] and not folded:
                x = RepConv2D(channels, activation=cfg["act"], name=name)(x)
            else:
                x = keras.layers.Conv2D(channels, 3, padding="same", activation=cfg["act"], name=name)(x)
        if stage < n_stages:
            if cfg["blurpool"]:
                x = keras.layers.MaxPooling2D(2, strides=1, padding="same", name=f"s{stage}_pool")(x)
                x = BlurPool2D(name=f"s{stage}_blur")(x)
            else:
                x = keras.layers.MaxPooling2D(2, name=f"s{stage}_pool")(x)
    feat = keras.layers.GlobalAveragePooling2D(name="gap")(x)
    out = keras.layers.Dense(len(CLASS_NAMES), activation="softmax", name="probs")(feat)
    return keras.Model(inp, out, name=f"coordconv_w{width}")


def predict_probs(mdl, x: np.ndarray, batch_size: int = 1024, device: str | None = None) -> np.ndarray:
    in_shape = tuple(int(d) for d in mdl.input_shape[1:])

    @tf.function(input_signature=[tf.TensorSpec((None, *in_shape), tf.float32)], jit_compile=False)
    def _fwd(batch):
        return mdl(batch, training=False)

    def _run():
        return np.concatenate([_fwd(x[i : i + batch_size]).numpy() for i in range(0, len(x), batch_size)], axis=0)

    if device is None:
        return _run()
    with tf.device(device):
        return _run()


def strip_augmentations(cfg, trained, ref, check_batch) -> keras.Model:
    """Copy learned weights into an inference-only model (RepConv branches folded) and check parity."""
    clean = build_model(cfg, ref, seed=0, include_aug=False, folded=True)
    for lyr in clean.layers:
        if not lyr.weights:
            continue
        src = trained.get_layer(lyr.name)
        if isinstance(src, RepConv2D):
            k, b = src.folded_kernel()
            lyr.set_weights([k, b])
        else:
            lyr.set_weights(src.get_weights())
    # Folded RepConv kernels change the summation order; on the GPU TensorFloat-32 convolutions then differ by
    # about 1e-3, so the folding is checked on the CPU in full float32 precision.
    device = "/CPU:0" if cfg["rep"] else None
    p_train = predict_probs(trained, check_batch, batch_size=256, device=device)
    p_clean = predict_probs(clean, check_batch, batch_size=256, device=device)
    diff = float(np.max(np.abs(p_train - p_clean)))
    assert diff < 1e-4, f"stripped model parity mismatch: {diff}"
    return clean


# ---------------------------------------------------------------- targets
def teacher_probs(spec: str) -> np.ndarray:
    """Mean training-split probabilities of one or more saved teacher pools ("+"-joined names)."""
    acc = np.zeros((len(X_train), 9), dtype=np.float64)
    names = spec.split("+")
    for name in names:
        if name == "reh":
            path = MODELS_DIR / "step5_5g_reh_teacher_e60_probs.npz"
        else:
            path = MODELS_DIR / f"headroom_pool_{name}_probs.npz"
        acc += np.load(path)["probs_train"].astype(np.float64)
    out = acc / len(names)
    return out.astype(np.float32) if len(names) > 1 else np.load(path)["probs_train"]


def make_targets(cfg: dict) -> np.ndarray:
    hard = keras.utils.to_categorical(y_train, num_classes=9).astype(np.float64)
    if cfg["role"] == "teacher":
        return hard.astype(np.float32)
    tp = np.clip(teacher_probs(cfg["teacher"]).astype(np.float64), 1e-7, 1.0)
    logits = np.log(tp) / float(cfg["T"])
    logits -= logits.max(axis=1, keepdims=True)
    soft = np.exp(logits)
    soft /= soft.sum(axis=1, keepdims=True)
    if cfg["alpha_band"] is None:
        alpha = float(cfg["alpha"])
        return ((1.0 - alpha) * hard + alpha * soft).astype(np.float32)
    lo, hi = (float(a) for a in cfg["alpha_band"])
    alpha = np.where(LR_TRAIN > float(THRESHOLDS["transition_low"]), hi, lo)[:, None]
    return ((1.0 - alpha) * hard + alpha * soft).astype(np.float32)


# ---------------------------------------------------------------- training
class WrapTrainer(keras.Model):
    """Applies the training augmentations once per batch, then optionally:
    - online function matching: targets from the mean of frozen teachers on the same augmented, mixed
      batch the student sees ("consistent teaching", Beyer et al., 2022); the dataset supplies mixed hard labels;
    - sharpness-aware minimisation on that same batch (Foret et al., 2021).
    The student network itself (`core`) has no augmentation layers and is what gets saved."""

    def __init__(self, core, aug_layers, teachers=None, T=2.0, alpha=0.5, sam_rho=0.0, peer=None, dml=0.0, **kwargs):
        super().__init__(**kwargs)
        self.core = core
        self.aug_layers = list(aug_layers)
        self.teachers = list(teachers or [])
        for t in self.teachers:
            t.trainable = False
        self.T = float(T)
        self.alpha = float(alpha)
        self.sam_rho = float(sam_rho)
        self.peer = peer
        self.dml = float(dml)
        self.loss_t = keras.metrics.Mean(name="loss")
        self.acc_t = keras.metrics.CategoricalAccuracy(name="accuracy")

    @property
    def metrics(self):
        return [self.loss_t, self.acc_t]

    def call(self, x, training=False):
        if training:
            for a in self.aug_layers:
                x = a(x, training=True)
        return self.core(x, training=training)

    def train_step(self, data):
        x, y = data
        xa = x
        for a in self.aug_layers:
            xa = a(xa, training=True)
        if self.teachers:
            tp = tf.add_n([t(xa, training=False) for t in self.teachers]) / float(len(self.teachers))
            soft = tf.nn.softmax(tf.math.log(tf.clip_by_value(tp, 1e-7, 1.0)) / self.T, axis=-1)
            target = (1.0 - self.alpha) * y + self.alpha * soft
        else:
            target = y
        if self.peer is not None:
            # Deep mutual learning (Zhang et al., 2018): each student also matches the other's prediction.
            tv = self.core.trainable_variables + self.peer.trainable_variables
            with tf.GradientTape() as tape:
                y_pred = self.core(xa, training=True)
                p_peer = self.peer(xa, training=True)
                l1 = clipped_cross_entropy(target, y_pred) + self.dml * clipped_cross_entropy(tf.stop_gradient(p_peer), y_pred)
                l2 = clipped_cross_entropy(target, p_peer) + self.dml * clipped_cross_entropy(tf.stop_gradient(y_pred), p_peer)
                loss = tf.reduce_mean(l1)
                total = loss + tf.reduce_mean(l2)
            grads = tape.gradient(total, tv)
            self.optimizer.apply_gradients(zip(grads, tv))
            self.loss_t.update_state(loss)
            self.acc_t.update_state(target, y_pred)
            return {"loss": self.loss_t.result(), "accuracy": self.acc_t.result()}
        tv = self.core.trainable_variables
        with tf.GradientTape() as tape:
            y_pred = self.core(xa, training=True)
            loss = tf.reduce_mean(clipped_cross_entropy(target, y_pred))
        grads = tape.gradient(loss, tv)
        if self.sam_rho > 0:
            gnorm = tf.linalg.global_norm(grads) + 1e-12
            eps = [g * (self.sam_rho / gnorm) for g in grads]
            for v, e in zip(tv, eps):
                v.assign_add(e)
            with tf.GradientTape() as tape2:
                loss2 = tf.reduce_mean(clipped_cross_entropy(target, self.core(xa, training=True)))
            grads = tape2.gradient(loss2, tv)
            for v, e in zip(tv, eps):
                v.assign_sub(e)
        self.optimizer.apply_gradients(zip(grads, tv))
        self.loss_t.update_state(loss)
        self.acc_t.update_state(target, y_pred)
        return {"loss": self.loss_t.result(), "accuracy": self.acc_t.result()}


def load_reh_teachers() -> list:
    """The ten step 5 rehearsal teachers (width 34, trained on the training split only, fixed epoch 60)."""
    import hr_oldlayers  # noqa: F401  (registers the project1 layer classes these files use)

    return [keras.models.load_model(MODELS_DIR / f"step5_s5_5g_reh_teacher_e60_s{s}.keras", compile=False, safe_mode=True)
            for s in range(10)]


def train_one(cfg: dict, seed: int, val_eval: bool = True) -> dict:
    """Train one model with the rehearsal routine; return the inference model and diagnostics."""
    ref = reference_maps(cfg)
    y_target = make_targets(cfg)
    x_fit = X_train
    if cfg["drop_streak"]:
        keep = LR_TRAIN <= float(THRESHOLDS["tau"])
        x_fit = X_train[keep]
        y_target = y_target[keep]

    keras.backend.clear_session()
    keras.utils.set_random_seed(seed)
    wrapped = cfg["sam_rho"] > 0 or cfg["fm_teachers"] is not None or cfg["dml"] > 0
    if wrapped:
        core = build_model(cfg, ref, seed=seed, include_aug=False, folded=False)
        augs = []
        if cfg["shot"]:
            augs.append(SymmetricShotNoise(scale=200.0, prob=0.8, seed=7113 + seed * 31, name="aug_shot"))
        if cfg["outer"]:
            augs.append(OuterRadialFreqMask(band_width=2.5, prob=0.5, r_min=3.0, seed=3007 + seed * 31, name="aug_outer_radial"))
        teachers = None
        if cfg["fm_teachers"] is not None:
            assert cfg["fm_teachers"] == "reh"
            teachers = load_reh_teachers()
            # Function matching: the dataset carries mixed one-hot labels; soft targets come online.
            y_target = keras.utils.to_categorical(y_train, num_classes=9).astype(np.float32)
            if cfg["drop_streak"]:
                y_target = y_target[keep]
        peer = None
        if cfg["dml"] > 0:
            peer_cfg = dict(cfg)
            peer = build_model(peer_cfg, ref, seed=seed, include_aug=False, folded=False)
            peer.name = "peer"
        mdl = WrapTrainer(core, augs, teachers=teachers, T=cfg["T"], alpha=cfg["alpha"], sam_rho=cfg["sam_rho"],
                          peer=peer, dml=cfg["dml"], name="trainer")
    else:
        mdl = build_model(cfg, ref, seed=seed, include_aug=True)
    ds = MixupBatchDataset(x_fit, y_target, batch_size=cfg["bs"], mixup_alpha=cfg["mixup"], seed=seed)
    _ = mdl(tf.zeros((2, 32, 32, 1), dtype=tf.float32), training=True)
    _ = mdl(tf.zeros((2, 32, 32, 1), dtype=tf.float32), training=False)

    sched_ep = int(cfg["sched_epochs"] or cfg["epochs"])
    spe = len(ds)
    lr_sched = WarmupCosineSchedule(cfg["lr"], max(5, sched_ep // 20) * spe, sched_ep * spe, alpha=0.005)
    opt = keras.optimizers.AdamW(learning_rate=lr_sched, weight_decay=cfg["wd"])
    opt.exclude_from_weight_decay(var_names=["bias"])
    if wrapped:
        mdl.compile(optimizer=opt)
    else:
        mdl.compile(optimizer=opt, loss=clipped_cross_entropy, metrics=[keras.metrics.CategoricalAccuracy(name="accuracy")])

    ema_cb = EMACallback(cfg["ema"], x_eval=X_val if val_eval else None, y_eval=y_val if val_eval else None)
    t0 = time.perf_counter()
    hist = mdl.fit(ds, epochs=int(cfg["epochs"]), callbacks=[ema_cb], verbose=0)
    train_time_s = float(time.perf_counter() - t0)
    clean = strip_augmentations(cfg, mdl.core if wrapped else mdl, ref, check_batch=x_fit[:256])
    history = {k: np.asarray(v, dtype=np.float64) for k, v in hist.history.items()}
    if val_eval:
        history["val_accuracy"] = np.asarray(ema_cb.val_acc, dtype=np.float64)
        history["val_loss"] = np.asarray(ema_cb.val_loss, dtype=np.float64)
        for k, v in ema_cb.diag.items():
            history[k] = np.asarray(v, dtype=np.float64)
    return {"model": clean, "train_time_s": train_time_s, "history": history, "n_fit": int(len(x_fit))}


# ---------------------------------------------------------------- logging
EXTRA_COLUMNS = ["stage", "variant", "role", "cfg_json", "val_acc_gpu", "val_correct_gpu", "flips_cpu_vs_gpu", "wall_s"]
CSV_COLUMNS = list(p1.EXPERIMENT_COLUMNS) + EXTRA_COLUMNS
_HARDWARE = None


def hardware_string() -> str:
    global _HARDWARE
    if _HARDWARE is None:
        gpus = tf.config.list_physical_devices("GPU")
        gname = ""
        if gpus:
            try:
                gname = tf.config.experimental.get_device_details(gpus[0]).get("device_name", "GPU")
            except Exception:
                gname = "GPU"
        try:
            cpu = [l.split(":", 1)[1].strip() for l in open("/proc/cpuinfo") if l.startswith("model name")][0]
        except Exception:
            cpu = platform.processor()
        _HARDWARE = f"{gname} | {cpu}" if gname else cpu
    return _HARDWARE


def band_counts(preds: np.ndarray) -> dict:
    out = {}
    for key, name in (("clean", "clean"), ("trans", "transition"), ("streak", "streak")):
        m = BM_VAL[name]
        k = int(np.sum(preds[m] == y_val[m]))
        n = int(m.sum())
        out[f"band_{key}_correct"] = k
        out[f"band_{key}_total"] = n
        out[f"band_{key}_acc"] = k / n
    return out


def append_row(row: dict) -> None:
    CSV_PATH.parent.mkdir(parents=True, exist_ok=True)
    new = not CSV_PATH.exists()
    with open(CSV_PATH, "a", newline="", encoding="utf-8") as fh:
        wr = csv.DictWriter(fh, fieldnames=CSV_COLUMNS, extrasaction="raise")
        if new:
            wr.writeheader()
        wr.writerow({k: row.get(k, "") for k in CSV_COLUMNS})


def run_and_log(run_id: str, stage: str, variant: str, seed: int, overrides: dict, hypothesis: str = "", notes: str = "") -> dict:
    """Train, evaluate on validation (CPU float32 is the measure of record), save, and log one run."""
    npz_path = RUNS_DIR / f"{run_id}.npz"
    if npz_path.exists():
        print(f"[skip] {run_id} exists", flush=True)
        return {}
    cfg = full_cfg(overrides)
    wall0 = time.perf_counter()
    res = train_one(cfg, seed)
    model = res["model"]
    probs_gpu = predict_probs(model, X_val, 1024)
    probs_cpu = predict_probs(model, X_val, 1024, device="/CPU:0")
    preds_gpu = probs_gpu.argmax(1).astype(np.uint8)
    preds = probs_cpu.argmax(1).astype(np.uint8)
    p_true = np.clip(probs_cpu[np.arange(len(y_val)), y_val].astype(np.float64), 1e-7, 1.0)
    val_loss = float(-np.mean(np.log(p_true)))
    params = p1.count_model_params(model)
    flops = p1.compute_flops(model)
    model_path = MODELS_DIR / f"headroom_{run_id}.keras"
    model.save(model_path)
    extra = {}
    if cfg["role"] == "teacher":
        tr_probs = predict_probs(model, X_train, 1024)
        np.save(MODELS_DIR / f"headroom_{run_id}_train_probs.npy", tr_probs.astype(np.float32))
    RUNS_DIR.mkdir(parents=True, exist_ok=True)
    hist = res["history"]
    np.savez_compressed(
        npz_path,
        val_preds=preds,
        val_preds_gpu=preds_gpu,
        val_probs_cpu=probs_cpu.astype(np.float32),
        **{f"history_{k}": v for k, v in hist.items()},
    )
    correct = int(np.sum(preds == y_val))
    train_acc = float(hist["accuracy"][-1])
    row = {
        "timestamp": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
        "run_id": run_id,
        "step": "headroom",
        "notebook": "08_headroom.ipynb",
        "rung_or_screen": f"hr_{stage}_{variant}",
        "config": variant,
        "hypothesis": hypothesis,
        "seed": seed,
        "val_acc": correct / len(y_val),
        "val_correct": correct,
        "val_total": len(y_val),
        "val_loss": val_loss,
        "train_acc": train_acc,
        "train_loss": float(hist["loss"][-1]),
        "train_val_acc_gap": train_acc - correct / len(y_val),
        "val_macro_f1": float(f1_score(y_val, preds, average="macro")),
        **band_counts(preds),
        **params,
        "flops_per_image": flops,
        "keras_size_bytes": int(os.path.getsize(model_path)),
        "keras_size_with_opt_bytes": "",
        "best_epoch": int(cfg["epochs"]),
        "epochs_run": int(cfg["epochs"]),
        "train_time_s": res["train_time_s"],
        "predict_fn_mode": "compiled",
        "infer_batch_size": 1024,
        "hardware": hardware_string(),
        "tf_version": tf.__version__,
        "keras_version": keras.__version__,
        "dataset_sha256_prefix": DATA_SHA_PREFIX,
        "split_sha256_prefix": p1.split_sha256_prefix(),
        "notes": f"{notes};n_fit={res['n_fit']};val_acc=cpu_fp32_bs1024;timing=see headroom/timing.json",
        "stage": stage,
        "variant": variant,
        "role": cfg["role"],
        "cfg_json": json.dumps({k: v for k, v in cfg.items() if v != DEFAULT_CFG[k]}, sort_keys=True),
        "val_acc_gpu": float(np.mean(preds_gpu == y_val)),
        "val_correct_gpu": int(np.sum(preds_gpu == y_val)),
        "flips_cpu_vs_gpu": int(np.sum(preds != preds_gpu)),
        "wall_s": float(time.perf_counter() - wall0),
        **extra,
    }
    append_row(row)
    bc = band_counts(preds)
    print(
        f"[{run_id}] s{seed} val {100*correct/len(y_val):.2f}% (gpu {100*row['val_acc_gpu']:.2f}, flips {row['flips_cpu_vs_gpu']}) "
        f"clean {100*bc['band_clean_acc']:.2f} trans {100*bc['band_trans_acc']:.2f} streak {100*bc['band_streak_acc']:.2f} "
        f"| p={params['trainable_params']:,} flops={flops:,} | train {res['train_time_s']/60:.2f} min wall {row['wall_s']/60:.2f} min",
        flush=True,
    )
    keras.backend.clear_session()
    return row


DATA_SHA_PREFIX = p1.dataset_sha256()[:12]


def build_pool(name: str, run_ids: list[str]) -> Path:
    """Average saved teacher training probabilities into models/headroom_pool_<name>_probs.npz."""
    acc = np.zeros((len(X_train), 9), dtype=np.float64)
    vacc = np.zeros((len(X_val), 9), dtype=np.float64)
    for rid in run_ids:
        acc += np.load(MODELS_DIR / f"headroom_{rid}_train_probs.npy").astype(np.float64)
        vacc += np.load(RUNS_DIR / f"{rid}.npz")["val_probs_cpu"].astype(np.float64)
    path = MODELS_DIR / f"headroom_pool_{name}_probs.npz"
    np.savez_compressed(path, probs_train=(acc / len(run_ids)).astype(np.float32), probs_val_cpu=(vacc / len(run_ids)).astype(np.float32))
    return path
