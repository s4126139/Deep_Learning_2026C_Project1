"""Build the interactive page of the final model and the data behind report Figure "final-architecture".

Run from the repository root:
    env -u LD_LIBRARY_PATH .venv/bin/python report/final_model_figure/build.py

It loads s4126139_project1_model.keras on CPU, picks three test images by fixed rules from the
saved predictions of the submitted model in artifacts/runs/step8_test_preds.npz (no new evaluation),
reads every layer's output for them, and writes:
  - report/final_model_figure/final-model-architecture.html (self-contained, interactive);
  - artifacts/final_model_figure.json (the facts the report pins: image index, probabilities, parameters).
The report's PNG (artifacts/figures/final_model_architecture.png) is a screenshot of the page's
diagram opened with ?print=1&theme=light at a 2,300-pixel-wide viewport (element #net).

Dry run that never indexes the test split or reads saved predictions:
    env -u LD_LIBRARY_PATH CUDA_VISIBLE_DEVICES=-1 .venv/bin/python report/final_model_figure/build.py --dry-run-train
The examples are then the first clean-band training image of class f, the first of class k, and the
second of class f (ascending dataset index), and both outputs go to /tmp/fmviz_dry/.
"""
import argparse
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

_ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
_ap.add_argument("--dry-run-train", action="store_true",
                 help="use training-split examples, read no saved predictions, write to /tmp/fmviz_dry/")
DRY = _ap.parse_args().dry_run_train
DRY_DIR = Path("/tmp/fmviz_dry")
MODEL_PATH = ROOT / "s4126139_project1_model.keras"

# Custom serialisable inference layers (identical definitions to Cell 2; TensorFlow ops only).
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


@keras.saving.register_keras_serializable(package="project1")
class HalfPlaneCrop(keras.layers.Layer):
    """Keep rows 1 to 16 of the point-symmetric map and its coordinates (lags 15 to 0; drops row 0, lag -16; no weights)."""

    def call(self, inputs):
        return inputs[:, 1:17, :, :]


# ---------- examples: fixed rules; the dry run uses the training split only ----------
X, labels = p1.load_dataset(); yall = p1.label_indices(labels); tr, va, te, th = p1.load_split()
C = list(p1.CLASS_NAMES); f, k = C.index("f"), C.index("k")
if DRY:
    split, idx = "training", tr
    y_sp = yall[tr]
    lr = np.asarray(p1.compute_line_ratio(X[tr]), dtype=np.float64)
    clean = lr <= float(th["transition_low"])
    f_pos, k_pos = np.flatnonzero(clean & (y_sp == f)), np.flatnonzero(clean & (y_sp == k))
    # (key, rule, position in the split, expected prediction or None)
    picks = [
        ("f_first", "first clean-band training image of class f", int(f_pos[0]), None),
        ("k_first", "first clean-band training image of class k", int(k_pos[0]), None),
        ("f_second", "second clean-band training image of class f", int(f_pos[1]), None),
    ]
else:
    split, idx = "test", te
    saved = np.load(ROOT / "artifacts/runs/step8_test_preds.npz")
    assert np.array_equal(saved["test_idx"], te)
    pred_saved = saved["test_preds"].astype(int); y_sp = yall[te]
    lr = p1.compute_line_ratio(X[te]); lr = lr[0] if isinstance(lr, tuple) else lr
    clean = lr <= float(th["transition_low"])
    def first(cond):
        pos = int(np.flatnonzero(cond)[0]); return pos
    rules = [
        ("f_correct", "first clean-band test image of class f that the model classifies as f", clean & (y_sp == f) & (pred_saved == f)),
        ("k_correct", "first clean-band test image of class k that the model classifies as k", clean & (y_sp == k) & (pred_saved == k)),
        ("f_as_k", "first clean-band test image of class f that the model classifies as k", clean & (y_sp == f) & (pred_saved == k)),
    ]
    picks = [(key, rule, pos, int(pred_saved[pos])) for key, rule, pos in ((key, rule, first(cond)) for key, rule, cond in rules)]

# ---------- model, layer outputs, and the blocks the page draws ----------
model = keras.models.load_model(MODEL_PATH, compile=False)
names = ["inv_spec", "norm_inv", "add_coords", "half_plane", "s1_c1", "s1_c2", "s1_pool", "s2_c1", "s2_c2", "s2_pool", "s3_c1", "gap", "probs"]
assert [l.name for l in model.layers] == ["spectrum"] + names, [l.name for l in model.layers]
probe = keras.Model(model.input, [model.get_layer(n).output for n in names])
def q(a):
    a = np.asarray(a, np.float64); lo, hi = float(a.min()), float(a.max())
    u8 = np.zeros(a.shape, np.uint8) if hi == lo else np.round((a - lo) / (hi - lo) * 255).astype(np.uint8)
    return {"lo": lo, "hi": hi, "shape": list(a.shape), "b64": base64.b64encode(u8.tobytes()).decode()}
params = {l.name: int(sum(int(np.prod(w.shape)) for w in l.trainable_weights)) for l in model.layers}
nontrain = {l.name: int(sum(int(np.prod(w.shape)) for w in l.non_trainable_weights)) for l in model.layers}
def out_shape(n):
    return [int(d) for d in model.get_layer(n).output.shape[1:]]
def conv_name(n):
    l = model.get_layer(n); assert tuple(l.kernel_size) == (3, 3); return f"Conv 3×3 · {l.filters}"
# One entry per drawn block, in data-flow order: (id, name, model layers it covers). Shapes are read from the model.
block_defs = [
    ("input", "Stored spectrum", ["spectrum"]),
    ("inv_spec", "Fixed transform", ["inv_spec"]),
    ("norm_inv", "Norm + coords", ["norm_inv", "add_coords"]),
    ("half_plane", "Half-plane crop", ["half_plane"]),
    ("s1_c1", conv_name("s1_c1"), ["s1_c1"]), ("s1_c2", conv_name("s1_c2"), ["s1_c2"]), ("s1_pool", "Max pool 2×2", ["s1_pool"]),
    ("s2_c1", conv_name("s2_c1"), ["s2_c1"]), ("s2_c2", conv_name("s2_c2"), ["s2_c2"]), ("s2_pool", "Max pool 2×2", ["s2_pool"]),
    ("s3_c1", conv_name("s3_c1"), ["s3_c1"]),
    ("gap", "Global avg pool", ["gap"]),
    ("probs", "Dense + softmax", ["probs"]),
]
blocks = []
for bid, bname, layers in block_defs:
    p, nt = sum(params[n] for n in layers), sum(nontrain[n] for n in layers)
    blocks.append({"id": bid, "name": bname, "layers": layers, "shape": out_shape(layers[-1]),
                   "params": p, "nontrain": nt, "learned": p > 0})
assert sorted(n for b in blocks for n in b["layers"]) == sorted(params), "every model layer belongs to exactly one block"
assert sum(b["params"] for b in blocks) == sum(params.values()) == 79737, sum(params.values())
assert sum(b["nontrain"] for b in blocks) == sum(nontrain.values()) == 3, sum(nontrain.values())
by_id = {b["id"]: b for b in blocks}
assert by_id["half_plane"] == {"id": "half_plane", "name": "Half-plane crop", "layers": ["half_plane"], "shape": [16, 32, 4],
                               "params": 0, "nontrain": 0, "learned": False}
assert not model.get_layer("half_plane").weights
assert [by_id[n]["shape"] for n in ("norm_inv", "s1_c2", "s1_pool", "s2_c2", "s2_pool", "s3_c1")] == \
    [[32, 32, 4], [16, 32, 24], [8, 16, 24], [8, 16, 48], [4, 8, 48], [4, 8, 96]]

out = {"classes": C, "split": split, "params": params, "nontrain": nontrain, "blocks": blocks,
       "file_bytes": MODEL_PATH.stat().st_size, "examples": []}
for key, rule, pos, expected in picks:
    gidx = int(idx[pos]); x = X[gidx].astype(np.float32)
    acts = probe(x[None, ..., None], training=False)
    acts = {n: np.asarray(a)[0] for n, a in zip(names, acts)}
    pred = int(np.argmax(acts["probs"]))
    assert expected is None or pred == expected, \
        f"{key}: the model predicts {C[pred]} but the saved predictions say {C[expected]}; the saved file belongs to another model"
    ex = {"key": key, "rule": rule, "split": split, "dataset_index": gidx, f"{'train' if DRY else 'test'}_position": pos,
          "true": C[int(y_sp[pos])], "pred": C[pred], "probs": [float(v) for v in acts["probs"]], "line_ratio": float(lr[pos]),
          "maps": {}, "channels": {}, "gap": q(acts["gap"])}
    # transform sub-steps (numpy, float64) for chapter 2
    e = np.expm1(6.0 * x.astype(np.float64)); nd = e.copy(); nd[16, 16] = 0.0
    sp = np.real(np.fft.ifft2(np.roll(nd, (-16, -16), (0, 1)))); sp = np.roll(sp, (16, 16), (0, 1))
    rms = np.sqrt(np.mean(sp ** 2) + 1e-8)
    unit = sp / rms
    assert np.allclose(unit, acts["inv_spec"][..., 0], atol=1e-4), np.abs(unit - acts["inv_spec"][..., 0]).max()
    # The crop: the map is point-symmetric about (16, 16), so pixel (r, c) equals pixel ((32 - r) % 32, (32 - c) % 32).
    # Rows 17 to 31 therefore repeat rows 15 to 1, rows 0 and 16 map onto themselves, and rows 1 to 16 are kept.
    mirror = unit[(32 - np.arange(32)) % 32][:, (32 - np.arange(32)) % 32]
    sym_err = float(np.abs(unit - mirror).max())
    assert sym_err < 1e-9, sym_err
    assert np.array_equal(acts["half_plane"], acts["add_coords"][1:17]) and acts["half_plane"].shape == (16, 32, 4)
    assert np.array_equal(acts["add_coords"][..., 0], acts["norm_inv"][..., 0])
    ex["steps"] = {"stored": q(x), "expm1": q(e), "nodc": q(nd), "ifft": q(sp), "unit": q(unit), "crop": q(unit[1:17])}
    ex["step_stats"] = {"expm1_max": float(e.max()), "dc_value": float(e[16, 16]), "rms": float(rms),
                        "point_symmetry_max_abs_diff": sym_err, "crop_rows": [1, 16]}
    ex["maps"]["input"] = q(x)
    ex["maps"]["inv_spec"] = q(acts["inv_spec"][..., 0])
    ex["maps"]["norm_inv"] = q(acts["norm_inv"][..., 0])
    ex["maps"]["half_plane"] = q(acts["half_plane"][..., 0])
    ex["coords"] = [q(acts["add_coords"][..., c]) for c in (1, 2, 3)]
    ex["crop"] = [q(acts["half_plane"][..., c]) for c in (0, 1, 2, 3)]
    for n in ["s1_c1", "s1_c2", "s1_pool", "s2_c1", "s2_c2", "s2_pool", "s3_c1"]:
        a = acts[n]; ex["maps"][n] = q(a.mean(-1))
        assert list(a.shape) == by_id[n]["shape"], (n, a.shape)
        top = np.argsort(-a.mean((0, 1)))[:8]
        ex["channels"][n] = {"idx": [int(t) for t in top], "maps": [q(a[..., t]) for t in top],
                             "active_share": float((a > 0).mean()), "n_channels": int(a.shape[-1])}
    out["examples"].append(ex)
    print(key, split, gidx, pos, ex["true"], ex["pred"], round(max(ex["probs"]), 3), "lr %.3f" % ex["line_ratio"])
norm_w = model.get_layer("norm_inv").get_weights(); out["norm"] = {"mean": float(norm_w[0].ravel()[0]), "var": float(norm_w[1].ravel()[0])}
data = json.dumps(out, separators=(",", ":"))
assert "</" not in data
template = (Path(__file__).with_name("template.html")).read_text(encoding="utf-8")
if DRY:
    DRY_DIR.mkdir(parents=True, exist_ok=True)
    html_path, facts_path = DRY_DIR / "final-model-architecture.html", DRY_DIR / "final_model_figure.json"
else:
    html_path, facts_path = Path(__file__).with_name("final-model-architecture.html"), ROOT / "artifacts/final_model_figure.json"
html_path.write_text(template.replace("__DATA__", data), encoding="utf-8")
facts = {"rule": out["examples"][0]["rule"], "split": split, "dataset_index": out["examples"][0]["dataset_index"], "true": out["examples"][0]["true"], "pred": out["examples"][0]["pred"], "probs": out["examples"][0]["probs"], "classes": C, "params": params, "nontrain": nontrain, "blocks": blocks, "total_trainable": int(sum(params.values())), "total_nontrainable": int(sum(nontrain.values())), "file_bytes": out["file_bytes"], "colour_clip_percentile": 98}
facts_path.write_text(json.dumps(facts, indent=1), encoding="utf-8")
print("params", params); print("total trainable", facts["total_trainable"], "non-trainable", facts["total_nontrainable"])
print("wrote", html_path, facts_path)
