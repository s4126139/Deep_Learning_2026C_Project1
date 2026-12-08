"""CPU float32 re-evaluation of the saved step 5 rehearsal models on the validation split (no training).

Writes artifacts/headroom/runs/reh_student_s{0..4}.npz and reh_teacher_s{0..9}.npz with the CPU
predictions and probabilities at batch 1,024, the GPU predictions saved in step 5, and the step 5
per-epoch history. Run on CPU only:
    CUDA_VISIBLE_DEVICES=-1 uv run python artifacts/headroom/hr_base_cpu.py
"""

import os
import sys
from pathlib import Path

os.environ["CUDA_VISIBLE_DEVICES"] = "-1"
os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "3")
import numpy as np
import tensorflow as tf
import keras

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "notebooks"))
import project1_utils as p1  # noqa: E402

assert not tf.config.list_physical_devices("GPU")


# The two custom layers the step 5 rehearsal files were saved with, copied verbatim from
# CUSTOM_LAYERS_CODE in notebooks/05_tune.ipynb (Cell 2).
@keras.saving.register_keras_serializable(package="project1")
class AddCoords2D(keras.layers.Layer):
    """Append fixed Fourier-centred (u, v, r) coordinates to (B, H, W, C)."""

    def build(self, input_shape):
        h, w = int(input_shape[1]), int(input_shape[2])
        xs = (np.arange(w, dtype=np.float32) - (w // 2)) / 16.0
        ys = ((h // 2) - np.arange(h, dtype=np.float32)) / 16.0
        uu, vv = np.meshgrid(xs, ys, indexing="xy")
        rr = np.sqrt(uu * uu + vv * vv).astype(np.float32)
        grid = np.stack([uu, vv, rr], axis=-1)[None, :, :, :]
        self._coords_const = keras.ops.convert_to_tensor(grid, dtype="float32")
        super().build(input_shape)

    def call(self, inputs):
        b = keras.ops.shape(inputs)[0]
        h, w = int(self._coords_const.shape[1]), int(self._coords_const.shape[2])
        coords = keras.ops.broadcast_to(keras.ops.cast(self._coords_const, inputs.dtype), (b, h, w, 3))
        return keras.ops.concatenate([inputs, coords], axis=-1)


@keras.saving.register_keras_serializable(package="project1")
class SpectralInverse2D(keras.layers.Layer):
    def __init__(self, mode: str = "lin_exp_ifft", exp_k: float = 6.0, per_img_l2: bool = True, **kwargs):
        super().__init__(**kwargs)
        assert mode in ("autocorr", "sq_only", "lin_exp", "lin_exp_ifft"), f"Unknown mode: {mode}"
        self.mode = str(mode)
        self.exp_k = float(exp_k)
        self.per_img_l2 = bool(per_img_l2)

    def build(self, input_shape):
        dc_mask = np.ones((1, 32, 32), dtype=np.float32)
        dc_mask[0, 16, 16] = 0.0
        self._no_dc_np = dc_mask
        super().build(input_shape)

    def call(self, inputs):
        mag = inputs[..., 0]
        no_dc = tf.constant(self._no_dc_np, dtype=inputs.dtype)
        do_ifft = True
        if self.mode == "autocorr":
            mag = mag * mag
        elif self.mode == "sq_only":
            mag = (mag * mag) * no_dc
            do_ifft = False
        elif self.mode == "lin_exp":
            mag = tf.math.expm1(tf.cast(self.exp_k, inputs.dtype) * mag) * no_dc
            do_ifft = False
        elif self.mode == "lin_exp_ifft":
            mag = tf.math.expm1(tf.cast(self.exp_k, inputs.dtype) * mag) * no_dc
        if do_ifft:
            shifted = keras.ops.roll(mag, shift=(-16, -16), axis=(1, 2))
            zeros = keras.ops.zeros_like(shifted)
            real_out, _ = keras.ops.ifft2((shifted, zeros))
            out = keras.ops.roll(real_out, shift=(16, 16), axis=(1, 2))
        else:
            out = mag
        if self.per_img_l2:
            rms = tf.sqrt(tf.reduce_mean(tf.square(out), axis=(1, 2), keepdims=True) + tf.cast(1e-8, inputs.dtype))
            out = out / rms
        return out[..., None]

    def get_config(self):
        cfg = super().get_config()
        cfg.update({"mode": self.mode, "exp_k": self.exp_k, "per_img_l2": self.per_img_l2})
        return cfg


X_all, labels = p1.load_dataset()
y_all = p1.label_indices(labels)
tr, va, _te, th = p1.load_split()
X_val = X_all[va][..., None].astype(np.float32)
y_val = y_all[va]
del X_all, labels, y_all, _te
out_dir = ROOT / "artifacts" / "headroom" / "runs"
out_dir.mkdir(parents=True, exist_ok=True)

jobs = [(f"reh_student_s{s}", f"s5_5g_reh_kd1_w24_s{s}") for s in range(5)]
jobs += [(f"reh_teacher_s{s}", f"s5_5g_reh_teacher_e60_s{s}") for s in range(10)]
for name, rid in jobs:
    m = keras.models.load_model(ROOT / "models" / f"step5_{rid}.keras", compile=False, safe_mode=True)

    @tf.function(input_signature=[tf.TensorSpec((None, 32, 32, 1), tf.float32)], jit_compile=False)
    def fwd(b, _m=m):
        return _m(b, training=False)

    probs = np.concatenate([fwd(X_val[i : i + 1024]).numpy() for i in range(0, len(X_val), 1024)])
    preds = probs.argmax(1).astype(np.uint8)
    z = np.load(ROOT / "artifacts" / "runs" / f"{rid}.npz")
    hist = {k: z[k] for k in z.files if k.startswith("history_")}
    np.savez_compressed(out_dir / f"{name}.npz", val_preds=preds, val_preds_gpu=z["val_preds"], val_probs_cpu=probs.astype(np.float32), **hist)
    print(f"{name}: CPU {100*np.mean(preds == y_val):.2f}% ({int(np.sum(preds == y_val))}) | GPU {100*np.mean(z['val_preds'] == y_val):.2f}% | flips {int(np.sum(preds != z['val_preds']))}", flush=True)
    keras.backend.clear_session()
