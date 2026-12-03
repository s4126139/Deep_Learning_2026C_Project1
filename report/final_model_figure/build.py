"""Build the interactive page of the final model and the data behind report Figure "final-architecture".

Run from the repository root:
    env -u LD_LIBRARY_PATH .venv/bin/python report/final_model_figure/build.py

It loads s4126139_project1_model.keras on CPU, picks three test images by fixed rules from the
step 6 predictions already saved in artifacts/runs/step6_test_preds.npz (no new evaluation),
reads every layer's output for them, and writes:
  - report/final_model_figure/final-model-architecture.html (self-contained, interactive);
  - artifacts/final_model_figure.json (the facts the report pins: image index, probabilities, parameters).
The report's PNG (artifacts/figures/final_model_architecture.png) is a screenshot of the page's
diagram opened with ?print=1&theme=light at a 2,300-pixel-wide viewport (element #net).
"""
import base64
import json
import os
import sys
from pathlib import Path

os.environ.setdefault("CUDA_VISIBLE_DEVICES", "")
os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "3")
import numpy as np
import tensorflow as tf
import keras

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "notebooks"))
import project1_utils as p1  # noqa: E402

# Custom serialisable inference layers (identical definitions to Cell 1; TensorFlow ops only).
@keras.saving.register_keras_serializable(package="project1")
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
        # Real-part IFFT2 via FFT2 / (32 * 32): identical to keras.ops.ifft2 on GPU and CPU across Keras 3.3-3.15.
        spatial = tf.math.real(tf.signal.fft2d(tf.complex(shifted, -tf.zeros_like(shifted)))) / tf.cast(1024.0, inputs.dtype)
        out = tf.roll(spatial, shift=(16, 16), axis=(1, 2))
        rms = tf.sqrt(tf.reduce_mean(tf.square(out), axis=(1, 2), keepdims=True) + tf.cast(1e-8, inputs.dtype))
        return (out / rms)[..., None]

    def get_config(self):
        return {**super().get_config(), "exp_k": self.exp_k}


@keras.saving.register_keras_serializable(package="project1")
class AddCoords2D(keras.layers.Layer):
    """Append fixed Fourier-centred (u, v, r) coordinate channels to (B, 32, 32, C)."""

    def call(self, inputs):
        xs = (np.arange(32, dtype=np.float32) - 16.0) / 16.0
        ys = (16.0 - np.arange(32, dtype=np.float32)) / 16.0
        uu, vv = np.meshgrid(xs, ys, indexing="xy")
        grid = np.stack([uu, vv, np.sqrt(uu * uu + vv * vv).astype(np.float32)], axis=-1)[None]
        coords = tf.broadcast_to(
            tf.constant(grid, dtype=inputs.dtype),
            tf.concat([tf.shape(inputs)[:1], [32, 32, 3]], axis=0),
        )
        return tf.concat([inputs, coords], axis=-1)


X, labels = p1.load_dataset(); yall = p1.label_indices(labels); tr, va, te, th = p1.load_split()
saved = np.load(ROOT / "artifacts/runs/step6_test_preds.npz")
assert np.array_equal(saved["test_idx"], te)
pred_saved = saved["test_preds"].astype(int); y_te = yall[te]
lr = p1.compute_line_ratio(X[te]); lr = lr[0] if isinstance(lr, tuple) else lr
clean = lr <= float(th["transition_low"])
C = list(p1.CLASS_NAMES); f, k = C.index("f"), C.index("k")
def first(cond):
    pos = int(np.flatnonzero(cond)[0]); return pos
rules = [
    ("f_correct", "first clean-band test image of class f that the model classifies as f", clean & (y_te == f) & (pred_saved == f)),
    ("k_correct", "first clean-band test image of class k that the model classifies as k", clean & (y_te == k) & (pred_saved == k)),
    ("f_as_k", "first clean-band test image of class f that the model classifies as k", clean & (y_te == f) & (pred_saved == k)),
]
model = keras.models.load_model(ROOT / "s4126139_project1_model.keras", compile=False)
names = ["inv_spec", "norm_inv", "add_coords", "s1_c1", "s1_c2", "s1_pool", "s2_c1", "s2_c2", "s2_pool", "s3_c1", "gap", "probs"]
probe = keras.Model(model.input, [model.get_layer(n).output for n in names])
def q(a):
    a = np.asarray(a, np.float64); lo, hi = float(a.min()), float(a.max())
    u8 = np.zeros(a.shape, np.uint8) if hi == lo else np.round((a - lo) / (hi - lo) * 255).astype(np.uint8)
    return {"lo": lo, "hi": hi, "shape": list(a.shape), "b64": base64.b64encode(u8.tobytes()).decode()}
params = {l.name: int(sum(int(np.prod(w.shape)) for w in l.trainable_weights)) for l in model.layers}
nontrain = {l.name: int(sum(int(np.prod(w.shape)) for w in l.non_trainable_weights)) for l in model.layers}
out = {"classes": C, "params": params, "nontrain": nontrain, "examples": []}
for key, rule, cond in rules:
    pos = first(cond); gidx = int(te[pos]); x = X[gidx].astype(np.float32)
    acts = probe(x[None, ..., None], training=False)
    acts = {n: np.asarray(a)[0] for n, a in zip(names, acts)}
    assert int(np.argmax(acts["probs"])) == int(pred_saved[pos])
    ex = {"key": key, "rule": rule, "dataset_index": gidx, "test_position": pos, "true": C[int(y_te[pos])],
          "pred": C[int(pred_saved[pos])], "probs": [float(v) for v in acts["probs"]], "line_ratio": float(lr[pos]),
          "maps": {}, "channels": {}, "gap": q(acts["gap"])}
    # transform sub-steps (numpy, float64) for chapter 2
    e = np.expm1(6.0 * x.astype(np.float64)); nd = e.copy(); nd[16, 16] = 0.0
    sp = np.real(np.fft.ifft2(np.roll(nd, (-16, -16), (0, 1)))); sp = np.roll(sp, (16, 16), (0, 1))
    rms = np.sqrt(np.mean(sp ** 2) + 1e-8)
    ex["steps"] = {"stored": q(x), "expm1": q(e), "nodc": q(nd), "ifft": q(sp), "unit": q(sp / rms)}
    ex["step_stats"] = {"expm1_max": float(e.max()), "dc_value": float(e[16, 16]), "rms": float(rms)}
    assert np.allclose(sp / rms, acts["inv_spec"][..., 0], atol=1e-4), np.abs(sp / rms - acts["inv_spec"][..., 0]).max()
    ex["maps"]["input"] = q(x)
    ex["maps"]["inv_spec"] = q(acts["inv_spec"][..., 0])
    ex["maps"]["norm_inv"] = q(acts["norm_inv"][..., 0])
    ex["coords"] = [q(acts["add_coords"][..., c]) for c in (1, 2, 3)]
    for n in ["s1_c1", "s1_c2", "s1_pool", "s2_c1", "s2_c2", "s2_pool", "s3_c1"]:
        a = acts[n]; ex["maps"][n] = q(a.mean(-1))
        top = np.argsort(-a.mean((0, 1)))[:8]
        ex["channels"][n] = {"idx": [int(t) for t in top], "maps": [q(a[..., t]) for t in top],
                             "active_share": float((a > 0).mean()), "n_channels": int(a.shape[-1])}
    out["examples"].append(ex)
    print(key, gidx, pos, ex["true"], ex["pred"], round(max(ex["probs"]), 3), "lr %.3f" % ex["line_ratio"])
norm_w = model.get_layer("norm_inv").get_weights(); out["norm"] = {"mean": float(norm_w[0].ravel()[0]), "var": float(norm_w[1].ravel()[0])}
data = json.dumps(out, separators=(",", ":"))
assert "</" not in data
template = (Path(__file__).with_name("template.html")).read_text(encoding="utf-8")
Path(__file__).with_name("final-model-architecture.html").write_text(template.replace("__DATA__", data), encoding="utf-8")
facts = {"rule": out["examples"][0]["rule"], "dataset_index": out["examples"][0]["dataset_index"], "true": out["examples"][0]["true"], "pred": out["examples"][0]["pred"], "probs": out["examples"][0]["probs"], "classes": C, "params": params, "nontrain": nontrain, "total_trainable": int(sum(params.values())), "colour_clip_percentile": 98}
(ROOT / "artifacts/final_model_figure.json").write_text(json.dumps(facts, indent=1), encoding="utf-8")
print("params", params); print("total trainable", facts["total_trainable"])
