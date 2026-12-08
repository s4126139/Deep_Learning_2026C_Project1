"""Build the interactive distillation page and the data behind it.

Run from the repository root (CPU only, no training, training split only):
    env -u LD_LIBRARY_PATH CUDA_VISIBLE_DEVICES=-1 .venv/bin/python report/distillation_figure/build.py

It loads the ten step 5 rehearsal teachers (models/step5_s5_5g_reh_teacher_e60_s{0..9}.keras, width 34,
trained on the 20,996 training images exactly as the final teachers) and the 16-row rehearsal student seed 0
(models/headroom_hr_h16_s0.keras, the width-24 student on rows 1 to 16 of the map, trained on the same
training images and the same teacher targets by artifacts/headroom/hr_lib.py), recomputes the ten teachers' probabilities on every
training image on CPU, checks their mean against the saved GPU mean (models/step5_5g_reh_teacher_e60_probs.npz),
picks three training images by fixed rules, builds their distillation targets with the exact formula of the
submission, and writes:
  - artifacts/distillation_figure.json (every number the page shows, full float precision);
  - report/distillation_figure/distillation.html (template.html with that JSON injected; self-contained).
"""
import hashlib
import json
import os
import sys
from pathlib import Path

os.environ.setdefault("CUDA_VISIBLE_DEVICES", "-1")
os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "3")
import numpy as np
import tensorflow as tf
import keras

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "notebooks"))
import project1_utils as p1  # noqa: E402

assert not tf.config.list_physical_devices("GPU"), "this build must run on CPU"
CLASS_NAMES = p1.CLASS_NAMES


# The two custom layers the step 5 teacher files were saved with, copied verbatim from CUSTOM_LAYERS_CODE
# in notebooks/05_tune.ipynb (Cell 2). The other layers defined there are not used by these models.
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
    # Fixed in-model physical spectral transforms (zero Lambda, safe_mode=True):
    # autocorr=ifft2(X^2), sq_only=no_dc(X^2), lin_exp=no_dc(expm1(k*X)), lin_exp_ifft=ifft2(no_dc(expm1(k*X))).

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


# Copied verbatim from Cell 1 of s4126139_project1_reduced_notebook.ipynb (the submission's target formula).
def _blend_kd_targets(teacher_probs: np.ndarray, y_int: np.ndarray, temp: float = 2.0, alpha: float = 0.5) -> np.ndarray:
    """Soften ensemble teacher probabilities (T = 2) and blend equally with one-hot labels."""
    tp = np.clip(teacher_probs.astype(np.float64), 1e-7, 1.0)
    logits = np.log(tp) / temp
    logits -= logits.max(axis=1, keepdims=True)
    soft = np.exp(logits)
    soft /= soft.sum(axis=1, keepdims=True)
    hard = keras.utils.to_categorical(y_int, num_classes=len(CLASS_NAMES)).astype(np.float64)
    return ((1.0 - alpha) * hard + alpha * soft).astype(np.float32)


# The three custom layers the 16-row student file was saved with (package "headroom"), copied from
# artifacts/headroom/hr_lib.py. The Python class names carry an Hr prefix only because the step 5 classes
# above already use the plain names in this module; the registered names are the ones stored in the file.
@keras.saving.register_keras_serializable(package="headroom", name="SpectralInverse2D")
class HrSpectralInverse2D(keras.layers.Layer):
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


@keras.saving.register_keras_serializable(package="headroom", name="CropMap")
class HrCropMap(keras.layers.Layer):
    """Fixed crop of rows y0..y0+h-1 and columns x0..x0+w-1."""

    def __init__(self, y0: int = 0, x0: int = 0, h: int = 32, w: int = 32, **kwargs):
        super().__init__(**kwargs)
        self.y0, self.x0, self.h, self.w = int(y0), int(x0), int(h), int(w)

    def call(self, inputs):
        return inputs[:, self.y0 : self.y0 + self.h, self.x0 : self.x0 + self.w, :]

    def get_config(self):
        return {**super().get_config(), "y0": self.y0, "x0": self.x0, "h": self.h, "w": self.w}


@keras.saving.register_keras_serializable(package="headroom", name="AddCoords2D")
class HrAddCoords2D(keras.layers.Layer):
    """Append the fixed (u, v, r) coordinate channels for the (possibly cropped) window of the 32x32 map."""

    def __init__(self, y0: int = 0, x0: int = 0, h: int = 32, w: int = 32, kind: str = "uvr", **kwargs):
        super().__init__(**kwargs)
        assert kind == "uvr", kind  # the only kind the 16-row student uses
        self.y0, self.x0, self.h, self.w, self.kind = int(y0), int(x0), int(h), int(w), str(kind)

    def call(self, inputs):
        xs = (np.arange(32, dtype=np.float32) - 16.0) / 16.0
        ys = (16.0 - np.arange(32, dtype=np.float32)) / 16.0
        uu, vv = np.meshgrid(xs, ys, indexing="xy")
        full = np.stack([uu, vv, np.sqrt(uu * uu + vv * vv).astype(np.float32)], axis=-1)
        grid = full[self.y0 : self.y0 + self.h, self.x0 : self.x0 + self.w][None]
        coords = tf.broadcast_to(
            tf.constant(grid, dtype=inputs.dtype),
            tf.concat([tf.shape(inputs)[:1], [self.h, self.w, 3]], axis=0),
        )
        return tf.concat([inputs, coords], axis=-1)

    def get_config(self):
        return {**super().get_config(), "y0": self.y0, "x0": self.x0, "h": self.h, "w": self.w, "kind": self.kind}


T, ALPHA = 2.0, 0.5
TOL = 2e-3  # GPU (TF32) saved mean vs CPU (FP32) recomputed mean, absolute, per probability
TEACHERS = [ROOT / f"models/step5_s5_5g_reh_teacher_e60_s{s}.keras" for s in range(10)]
STUDENT = ROOT / "models/headroom_hr_h16_s0.keras"
STUDENT_ROWS = (1, 16)  # rows of the 32x32 autocorrelation map the student receives (asserted against the file below)
SAVED = ROOT / "models/step5_5g_reh_teacher_e60_probs.npz"


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def predict(model, x: np.ndarray, bs: int = 1024) -> np.ndarray:
    fwd = tf.function(lambda b: model(b, training=False), input_signature=[tf.TensorSpec((None, 32, 32, 1), tf.float32)])
    return np.concatenate([fwd(x[i:i + bs]).numpy() for i in range(0, len(x), bs)], axis=0)


def width_and_params(model) -> tuple[int, int]:
    return int(model.get_layer("s1_c1").filters), int(sum(int(np.prod(w.shape)) for w in model.trainable_weights))


# ---------- data: training split only ----------
X, labels = p1.load_dataset()
yall = p1.label_indices(labels)
tr, _va, _te, th = p1.load_split()
X_train = X[tr][..., None].astype(np.float32)  # same order as X_train in notebooks/05_tune.ipynb (X[train_idx])
y_train = yall[tr].astype(np.int64)
lr_train = np.asarray(p1.compute_line_ratio(X[tr]), dtype=np.float64)
masks = p1.band_masks(lr_train, th)
band = np.where(masks["clean"], "clean", np.where(masks["transition"], "transition", "streak"))
C = [str(c) for c in CLASS_NAMES]
f, k = C.index("f"), C.index("k")

# ---------- ten teachers on CPU, every training row ----------
per_teacher = np.zeros((len(TEACHERS), len(X_train), len(C)), dtype=np.float32)
for i, path in enumerate(TEACHERS):
    m = keras.models.load_model(path, compile=False, safe_mode=True)
    if i == 0:
        t_width, t_params = width_and_params(m)
    per_teacher[i] = predict(m, X_train)
    keras.backend.clear_session()
    print("teacher", i, "done", flush=True)
mean_cpu = per_teacher.astype(np.float64).mean(axis=0)
saved = np.load(SAVED)["probs_train"]
assert saved.shape == (len(tr), len(C)), saved.shape
diff_all = np.abs(mean_cpu - saved.astype(np.float64))
# Row order check: every row of the saved array matches the recomputed mean of the same training image.
assert float(diff_all.max()) < TOL, float(diff_all.max())
argmax_rows_same = int(np.sum(np.argmax(mean_cpu, 1) == np.argmax(saved, 1)))

student = keras.models.load_model(STUDENT, compile=False, safe_mode=True)
s_width, s_params = width_and_params(student)
_crop = student.get_layer("crop")
assert (_crop.y0, _crop.y0 + _crop.h - 1, _crop.x0, _crop.w) == (*STUDENT_ROWS, 0, 32), _crop.get_config()
assert tuple(student.get_layer("s1_c1").input.shape[1:3]) == (16, 32)


# ---------- example selection: fixed rules, ascending dataset index (= ascending train row) ----------
def first_row(cond) -> int | None:
    hits = np.flatnonzero(cond)
    return int(hits[0]) if len(hits) else None


def pick(rule_fmt: str, base, prob, thr: float, step: float = 0.05):
    t = thr
    while t > 0:
        row = first_row(base & (prob >= t - 1e-12))
        if row is not None:
            return row, rule_fmt.format(thr=f"{t:.2f}") + ("" if t == thr else f" (relaxed from {thr:.2f}: none reached it)")
        t = round(t - step, 10)
    raise RuntimeError(rule_fmt)


rules = []
row, rule = pick("first clean-band training image of class f whose teacher-mean probability for f is at least {thr}",
                 masks["clean"] & (y_train == f), mean_cpu[:, f], 0.90)
rules.append(("agree", "The teachers agree", rule, row))
row, rule = pick("first clean-band training image of class f whose teacher-mean probability for k is at least {thr}",
                 masks["clean"] & (y_train == f), mean_cpu[:, k], 0.70)
rules.append(("disagree", "The teachers say k", rule, row))
row = first_row(masks["streak"] & (y_train == f))
rules.append(("random", "A streak image labelled f", "first above-tau training image (line_ratio above tau) whose given label is f", row))
# The same rules on the saved GPU mean pick the same images.
assert first_row(masks["clean"] & (y_train == f) & (saved[:, f] >= 0.90)) == rules[0][3] or "relaxed" in rules[0][2]
assert first_row(masks["clean"] & (y_train == f) & (saved[:, k] >= 0.70)) == rules[1][3] or "relaxed" in rules[1][2]

out = {
    "classes": C,
    "T": T,
    "alpha": ALPHA,
    "source": {
        "teachers": [{"file": p.name, "sha256": sha256(p)} for p in TEACHERS],
        "student": {"file": STUDENT.name, "sha256": sha256(STUDENT), "seed": 0},
        "saved_teacher_mean": {"file": SAVED.name, "sha256": sha256(SAVED), "key": "probs_train"},
        "split": {"file": "artifacts/split.json", "train_sha256": json.loads((ROOT / "artifacts/split.json").read_text())["sha256"]["train"],
                  "n_train": int(len(tr)), "transition_low": float(th["transition_low"]), "tau": float(th["tau"])},
        "teacher_width": t_width, "teacher_params": t_params,
        "student_width": s_width, "student_params": s_params, "student_rows": list(STUDENT_ROWS),
        "formula": "_blend_kd_targets, Cell 1 of s4126139_project1_reduced_notebook.ipynb",
        "reference": "Hinton, Vinyals and Dean (2015), Distilling the Knowledge in a Neural Network",
    },
    "check": {
        "max_abs_diff_mean_vs_saved": None,
        "tolerance": TOL,
        "max_abs_diff_all_train_rows": float(diff_all.max()),
        "argmax_same_all_train_rows": argmax_rows_same,
        "target_argmax_same_cpu_vs_saved": None,
    },
    "examples": [],
}
ex_diffs, same_argmax = [], []
for key, title, rule, row in rules:
    tp = per_teacher[:, row, :].astype(np.float64)
    mean = mean_cpu[row]
    tgt = _blend_kd_targets(mean[None], y_train[row:row + 1], temp=T, alpha=ALPHA)[0]
    tgt_saved = _blend_kd_targets(saved[row:row + 1], y_train[row:row + 1], temp=T, alpha=ALPHA)[0]
    soft = _blend_kd_targets(mean[None], y_train[row:row + 1], temp=T, alpha=1.0)[0]  # alpha = 1 keeps only the softened mean
    sp = predict(student, X_train[row:row + 1])[0]
    d = float(np.abs(mean - saved[row].astype(np.float64)).max())
    ex_diffs.append(d)
    same_argmax.append(int(np.argmax(tgt)) == int(np.argmax(tgt_saved)))
    out["examples"].append({
        "key": key, "title": title, "rule": rule,
        "dataset_index": int(tr[row]), "train_row": row,
        "label": C[int(y_train[row])], "line_ratio": float(lr_train[row]), "band": str(band[row]),
        "image": [[float(v) for v in r] for r in X_train[row, :, :, 0]],
        "teacher_probs": [[float(v) for v in t] for t in tp],
        "teacher_mean": [float(v) for v in mean],
        "soft": [float(v) for v in soft],
        "target": [float(v) for v in tgt],
        "student_probs": [float(v) for v in sp],
    })
    print(f"{key}: idx {int(tr[row])} row {row} label {C[int(y_train[row])]} band {band[row]} lr {lr_train[row]:.4f} | "
          f"mean f {mean[f]:.4f} k {mean[k]:.4f} | target f {tgt[f]:.4f} k {tgt[k]:.4f} | "
          f"student f {sp[f]:.4f} k {sp[k]:.4f} | diff {d:.2e}")
out["check"]["max_abs_diff_mean_vs_saved"] = max(ex_diffs)
out["check"]["target_argmax_same_cpu_vs_saved"] = all(same_argmax)
assert max(ex_diffs) < TOL and all(same_argmax)
print("check", json.dumps(out["check"]))

json_path = ROOT / "artifacts/distillation_figure.json"
json_tmp = json_path.with_name(json_path.name + ".tmp")
json_tmp.write_text(json.dumps(out, indent=1), encoding="utf-8")
os.replace(json_tmp, json_path)  # atomic: readers see either the old file or the complete new one
data = json.dumps(out, separators=(",", ":"))
assert "</" not in data
here = Path(__file__).resolve().parent
(here / "distillation.html").write_text((here / "template.html").read_text(encoding="utf-8").replace("__DATA__", data), encoding="utf-8")
print("wrote", ROOT / "artifacts/distillation_figure.json", here / "distillation.html")
