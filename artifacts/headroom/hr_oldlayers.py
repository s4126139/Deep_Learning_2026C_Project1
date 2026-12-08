"""The two custom layers the step 5 rehearsal .keras files were saved with (package "project1"),
copied verbatim from CUSTOM_LAYERS_CODE in notebooks/05_tune.ipynb (Cell 2). Importing this module
registers them so those files load with keras.models.load_model."""

import numpy as np
import tensorflow as tf
import keras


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
