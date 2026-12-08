"""The single test-split evaluation of the H16 candidate (PREPARED, NOT RUN). omp runs it once, after the student
adopts H16, from the repository root on branch candidate-half:

    uv run python artifacts/headroom/candidate/H16/eval_test_once.py --adopted-by-student

It mirrors the step 6 evaluation (notebooks/06_final.ipynb, Item 6): the root model file is loaded in a CPU-only
float32 process (CUDA_VISIBLE_DEVICES='') by the root reduced notebook's own Cell 2, called once on the 4,502 test
images through Cell 2's forward function at batch 1,024 without XLA (its labels are checked against Cell 2's
predict_fn), and the probabilities and labels are saved together in artifacts/runs/step8_test_preds.npz. Every
metric is then computed from that saved archive only and written to artifacts/step8_test_eval.json, in the formats
of artifacts/runs/step6_test_preds.npz and artifacts/step6_test_eval.json: counts, accuracy with a Wilson interval,
macro-F1, loss, the three line-ratio bands, per-class recall (clean band and overall), confusion matrices, the f/k
confusions, 15-bin calibration (Guo et al., 2017), the 24 most confident clean-band errors, the error profile
against the five H16 rehearsal students on validation, and whether the accuracy lies inside the interval recorded
before training in test_expectation.json.

Safety: it refuses to run without --adopted-by-student, refuses to overwrite either output, refuses a root model
whose SHA-256 is not the H16 candidate's, and prints the SHA-256. --dry-run-train exercises the identical code on
the 20,996 training images instead of the test images and writes only to a new folder under /tmp (nothing under
artifacts/); in that mode the test indices are never used.
"""

import argparse
import hashlib
import io
import linecache
import json
import math
import os
import sys
import tempfile
from contextlib import redirect_stdout
from datetime import datetime, timezone
from pathlib import Path

ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
mode = ap.add_mutually_exclusive_group()
mode.add_argument("--adopted-by-student", action="store_true", help="the student adopted H16: evaluate the test split once")
mode.add_argument("--dry-run-train", action="store_true", help="run the same code on the training images, writing only under /tmp")
args = ap.parse_args()
if not (args.adopted_by_student or args.dry_run_train):
    sys.exit("Refusing to run: the test split is evaluated once, only after the student adopts H16 "
             "(pass --adopted-by-student), or pass --dry-run-train to test this script on training images.")

ROOT = Path(__file__).resolve().parents[4]
HERE = Path(__file__).resolve().parent
if args.adopted_by_student:
    OUT_JSON = ROOT / "artifacts" / "step8_test_eval.json"
    OUT_NPZ = ROOT / "artifacts" / "runs" / "step8_test_preds.npz"
else:
    _tmp = Path(tempfile.mkdtemp(prefix="h16_eval_dryrun_"))
    OUT_JSON = _tmp / "step8_test_eval.json"
    OUT_NPZ = _tmp / "step8_test_preds.npz"
for _p in (OUT_JSON, OUT_NPZ):
    if _p.exists():
        sys.exit(f"Refusing to run: {_p} already exists; the test split is evaluated only once and nothing is overwritten.")

# CPU float32 only, set before TensorFlow is imported (as step 6 did).
os.environ["CUDA_VISIBLE_DEVICES"] = ""
import numpy as np  # noqa: E402

sys.path.insert(0, str(ROOT / "notebooks"))
import project1_utils as p1  # noqa: E402

MODEL = ROOT / "s4126139_project1_model.keras"
NOTEBOOK = ROOT / "s4126139_project1_reduced_notebook.ipynb"
EXPECTED_SHA = json.loads((HERE / "proofs.json").read_text())["model"]["sha256"]
model_sha = hashlib.sha256(MODEL.read_bytes()).hexdigest()
print(f"Model {MODEL.name} SHA-256: {model_sha}", flush=True)
if model_sha != EXPECTED_SHA:
    sys.exit(f"Refusing to run: the root model is not the H16 candidate (expected SHA-256 {EXPECTED_SHA}).")

# Cell 2 of the root reduced notebook, executed as written from the repository root (it does not read the dataset).
cell2 = [("".join(c["source"])) for c in json.loads(NOTEBOOK.read_text())["cells"] if c["cell_type"] == "code"][1]
cell2_name = f"<{NOTEBOOK.name}:Cell2>"
linecache.cache[cell2_name] = (len(cell2), None, cell2.splitlines(keepends=True), cell2_name)  # lets AutoGraph read the source
ns: dict = {"__name__": "__main__"}
_cwd = os.getcwd()
os.chdir(ROOT)
_buf = io.StringIO()
with redirect_stdout(_buf):
    exec(compile(cell2, cell2_name, "exec"), ns)
os.chdir(_cwd)
cell2_stdout = _buf.getvalue().strip()
print(cell2_stdout, flush=True)
import tensorflow as tf  # noqa: E402

assert not tf.config.list_physical_devices("GPU"), "a GPU is visible; this evaluation must run on the CPU"

# The evaluation images: the test split (adopted) or the training split (dry run); never both.
images, labels = p1.load_dataset()
train_idx, val_idx, test_idx, thresholds = p1.load_split()
eval_name = "test" if args.adopted_by_student else "train (dry run of the evaluation code; not a test result)"
eval_idx = test_idx if args.adopted_by_student else train_idx
X = images[eval_idx].astype(np.float32)
y = p1.label_indices(labels[eval_idx]).astype(np.int64)
X_val = images[val_idx].astype(np.float32)
y_val = p1.label_indices(labels[val_idx]).astype(np.int64)
del images, labels
if args.dry_run_train:
    del test_idx  # the dry run never touches the test indices again

# One forward pass through Cell 2's compiled function (batch 1,024, no XLA); labels must equal predict_fn's.
X4 = X[..., None]
probs = np.concatenate([ns["_forward_probs"](X4[i : i + 1024]).numpy() for i in range(0, len(X4), 1024)], axis=0)
pred_str = ns["predict_fn"](X)
assert np.array_equal(pred_str, p1.CLASS_NAMES[probs.argmax(1)]), "predict_fn disagrees with Cell 2's forward pass"
OUT_NPZ.parent.mkdir(parents=True, exist_ok=True)
np.savez_compressed(
    OUT_NPZ,
    test_probs=probs.astype(np.float32),
    test_preds=probs.argmax(1).astype(np.uint8),
    test_pred_str=pred_str.astype("<U1"),
    test_idx=np.asarray(eval_idx, dtype=np.int64),
    model_sha256=np.asarray(model_sha),
)

# ---------------------------------------------------------------- metrics, from the saved archive only
z = np.load(OUT_NPZ)
assert np.array_equal(z["test_idx"], eval_idx) and str(z["model_sha256"]) == model_sha
P = z["test_probs"].astype(np.float64)
pred = z["test_preds"].astype(np.int64)
n = int(len(y))
K = len(p1.CLASS_NAMES)
correct = pred == y


def wilson_pct(k: int, m: int) -> tuple[float, float]:
    _, lo, hi = p1.wilson_ci(k, m)
    return 100.0 * lo, 100.0 * hi


def confusion(t: np.ndarray, p: np.ndarray) -> np.ndarray:
    cm = np.zeros((K, K), dtype=np.int64)
    np.add.at(cm, (t, p), 1)
    return cm


def calibration(probs_: np.ndarray, t: np.ndarray, n_bins: int = 15) -> dict:
    # Equal-width bins on the top-class probability; ECE weights each bin's |accuracy - confidence| by its share.
    conf = probs_.max(1)
    hit = (probs_.argmax(1) == t).astype(np.float64)
    edges = np.linspace(0.0, 1.0, n_bins + 1)
    which = np.minimum(np.searchsorted(edges, conf, side="right") - 1, n_bins - 1)
    bins = []
    ece = 0.0
    mce = 0.0
    for b in range(n_bins):
        m = which == b
        c = int(m.sum())
        if c == 0:
            bins.append({"bin": b, "low": float(edges[b]), "high": float(edges[b + 1]), "count": 0, "acc": None, "conf": None, "gap": None})
            continue
        a_b = float(np.mean(hit[m]))
        c_b = float(np.mean(conf[m]))
        gap = abs(a_b - c_b)
        ece += c / len(t) * gap
        mce = max(mce, gap)
        bins.append({"bin": b, "low": float(edges[b]), "high": float(edges[b + 1]), "count": c, "acc": a_b, "conf": c_b, "gap": gap})
    onehot = np.eye(K)[t]
    return {
        "n": int(len(t)),
        "n_bins": n_bins,
        "ece": ece,
        "ece_pct": 100.0 * ece,
        "mce": mce,
        "mce_pct": 100.0 * mce,
        "mean_conf_pct": 100.0 * float(np.mean(conf)),
        "accuracy_pct": 100.0 * float(np.mean(hit)),
        "brier_score": float(np.mean(np.sum((probs_ - onehot) ** 2, axis=1))),
        "bins": bins,
    }


lr = p1.compute_line_ratio(X)
bands = p1.band_masks(lr, thresholds)
clean = bands["clean"]
cm_all = confusion(y, pred)
cm_clean = confusion(y[clean], pred[clean])
tp = np.diag(cm_all).astype(np.float64)
prec = np.divide(tp, cm_all.sum(0), out=np.zeros(K), where=cm_all.sum(0) > 0)
rec = tp / cm_all.sum(1)
f1 = np.divide(2 * prec * rec, prec + rec, out=np.zeros(K), where=(prec + rec) > 0)
p_true = np.clip(P[np.arange(n), y], 1e-7, 1.0)
k_correct = int(correct.sum())
lo, hi = wilson_pct(k_correct, n)
E = json.loads((HERE / "test_expectation.json").read_text())
acc_pct = 100.0 * k_correct / n
fi = int(np.flatnonzero(p1.CLASS_NAMES == "f")[0])
ki = int(np.flatnonzero(p1.CLASS_NAMES == "k")[0])
clean_errors = int((~correct[clean]).sum())

out = {
    "candidate": "H16 (rows 1 to 16 of the autocorrelation map)",
    "eval_split": eval_name,
    "timestamp_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    "model_path": MODEL.name,
    "model_sha256": model_sha,
    "eval_device": "CPU FP32 (CUDA_VISIBLE_DEVICES='')",
    "cell2_stdout": cell2_stdout,
    "tf_version": tf.__version__,
    "keras_version": ns["keras"].__version__,
    "n_test": n,
    "test_correct": k_correct,
    "test_errors": n - k_correct,
    "test_acc": k_correct / n,
    "test_acc_pct": acc_pct,
    "wilson_95_low_pct": lo,
    "wilson_95_high_pct": hi,
    "test_macro_f1": float(np.mean(f1)),
    "test_loss": float(-np.mean(np.log(p_true))),
    "pre_registered_expectation": {
        "source": "artifacts/headroom/candidate/H16/test_expectation.json",
        "centre_pct": E["centre_pct"],
        "interval_95_pct": E["interval_95_pct"],
        "inside_interval": bool(E["interval_95_pct"][0] <= acc_pct <= E["interval_95_pct"][1]),
        "inside_exact_interval": bool(E["interval_95_exact_pct"][0] <= acc_pct <= E["interval_95_exact_pct"][1]),
        "diff_from_centre_pp": acc_pct - E["centre_pct"],
    },
    "bands": {},
    "per_class": [],
    "confusion_matrix_overall": cm_all.tolist(),
    "confusion_matrix_clean": cm_clean.tolist(),
    "fk_clean": {
        "f_as_k": int(cm_clean[fi, ki]),
        "k_as_f": int(cm_clean[ki, fi]),
        "total_fk_swaps": int(cm_clean[fi, ki] + cm_clean[ki, fi]),
        "share_of_clean_errors_pct": 100.0 * int(cm_clean[fi, ki] + cm_clean[ki, fi]) / clean_errors if clean_errors else None,
    },
    "fk_overall": {"f_as_k": int(cm_all[fi, ki]), "k_as_f": int(cm_all[ki, fi]), "total_fk_swaps": int(cm_all[fi, ki] + cm_all[ki, fi])},
    "calibration_overall": calibration(P, y),
    "calibration_clean": calibration(P[clean], y[clean]),
}
for name, m in bands.items():
    kb = int(correct[m].sum())
    nb = int(m.sum())
    blo, bhi = wilson_pct(kb, nb)
    out["bands"][name] = {"correct": kb, "errors": nb - kb, "total": nb, "acc": kb / nb, "acc_pct": 100.0 * kb / nb,
                          "wilson_95_low_pct": blo, "wilson_95_high_pct": bhi}
for c, name in enumerate(p1.CLASS_NAMES):
    mc = clean & (y == c)
    mo = y == c
    kc, nc = int(correct[mc].sum()), int(mc.sum())
    ko, no = int(correct[mo].sum()), int(mo.sum())
    out["per_class"].append({
        "class": str(name),
        "clean_correct": kc, "clean_total": nc, "clean_recall_pct": 100.0 * kc / nc, "clean_wilson_95_pct": list(wilson_pct(kc, nc)),
        "overall_correct": ko, "overall_total": no, "overall_recall_pct": 100.0 * ko / no, "overall_wilson_95_pct": list(wilson_pct(ko, no)),
    })

# The 24 most confident clean-band errors.
err_pos = np.flatnonzero(clean & ~correct)
order = err_pos[np.argsort(-P[err_pos, pred[err_pos]], kind="stable")][:24]
out["top24_clean_errors"] = [
    {"rank": r + 1, "test_pos": int(i), "dataset_idx": int(eval_idx[i]), "true_label": str(p1.CLASS_NAMES[y[i]]),
     "pred_label": str(p1.CLASS_NAMES[pred[i]]), "pred_prob": float(P[i, pred[i]]), "true_prob": float(P[i, y[i]]), "line_ratio": float(lr[i])}
    for r, i in enumerate(order)
]

# Error profile against the five H16 rehearsal students (trained on the training split) on validation.
val_bands = p1.band_masks(p1.compute_line_ratio(X_val), thresholds)
reh = [np.load(ROOT / "artifacts" / "headroom" / "runs" / f"hr_h16_s{s}.npz")["val_preds"].astype(np.int64) for s in range(5)]
def _mean_err(mask):
    return float(np.mean([int(np.sum((p != y_val) & mask)) for p in reh]))
out["error_profile_vs_rehearsal"] = {
    "rehearsal": "the five H16 rehearsal students (hr_h16_s0..4) on the 4,502 validation images",
    "test_total_errors": n - k_correct,
    "val_rehearsal_total_errors_mean": _mean_err(np.ones(len(y_val), dtype=bool)),
    "test_streak_errors": out["bands"]["streak"]["errors"],
    "val_rehearsal_streak_errors_mean": _mean_err(val_bands["streak"]),
    "test_transition_errors": out["bands"]["transition"]["errors"],
    "val_rehearsal_transition_errors_mean": _mean_err(val_bands["transition"]),
    "test_clean_errors": clean_errors,
    "val_rehearsal_clean_errors_mean": _mean_err(val_bands["clean"]),
    "test_clean_fk_swaps": out["fk_clean"]["total_fk_swaps"],
    "val_rehearsal_clean_fk_swaps_mean": float(np.mean([
        int(np.sum(val_bands["clean"] & (((y_val == fi) & (p == ki)) | ((y_val == ki) & (p == fi))))) for p in reh])),
    "test_band_totals": {b: out["bands"][b]["total"] for b in ("clean", "transition", "streak")},
    "val_band_totals": {b: int(val_bands[b].sum()) for b in ("clean", "transition", "streak")},
}
OUT_JSON.write_text(json.dumps(out, indent=1))
print(f"Evaluated {eval_name}: {k_correct:,} / {n:,} = {acc_pct:.2f}% [{lo:.2f}%, {hi:.2f}%]; macro-F1 {out['test_macro_f1']:.4f}; "
      f"loss {out['test_loss']:.4f}; clean {out['bands']['clean']['acc_pct']:.2f}% ({out['fk_clean']['total_fk_swaps']} f/k swaps); "
      f"ECE {out['calibration_overall']['ece_pct']:.2f}%", flush=True)
print(f"Expectation {E['centre_pct']}% {E['interval_95_pct']}: inside = {out['pre_registered_expectation']['inside_interval']}", flush=True)
print(f"Wrote {OUT_NPZ} and {OUT_JSON}", flush=True)
assert math.isfinite(out["test_loss"])
