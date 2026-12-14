"""Retrain a chosen pipeline on training + validation exactly as Cell 1 does, plus the source-recovery change.

Cell 1 of the submitted reduced notebook is executed up to its training section, so data loading, the
split check, the layers, the recipe, and the distillation targets are the submitted ones. Only the
dataset object (source redraw) and, optionally, the teacher pool (source classifiers added) change.
Nothing here reads test labels or predicts test images; eval_test_once.py does that, once.

Usage: final_fit.py <tag> --student-p P [--teacher-aug] [--src-pool N]
    --student-p P    redraw probability for the student (0 = off)
    --teacher-aug    the ten teachers are trained with the redraw (p = --teacher-p, default 1.0)
    --src-pool N     N source classifiers (seeds 0..N-1) join the teacher pool with equal weight
Outputs in models/phase/final_<tag>_*: the student, the teachers, the source classifiers, and
final_<tag>_fit.json with timings.
"""

import argparse
import json
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(HERE))

parser = argparse.ArgumentParser()
parser.add_argument("tag")
parser.add_argument("--student-p", type=float, required=True)
parser.add_argument("--teacher-aug", action="store_true")
parser.add_argument("--teacher-p", type=float, default=1.0)
parser.add_argument("--src-pool", type=int, default=0)
parser.add_argument("--no-student", action="store_true", help="train only the teachers and source classifiers")
parser.add_argument("--src-epochs", type=int, default=60, help="epochs of each source classifier")
args = parser.parse_args()

import os  # noqa: E402

import keras  # noqa: E402
import numpy as np  # noqa: E402
import src_lib as S  # noqa: E402  (its harness loads the train and validation arrays only)
import srccnn as C  # noqa: E402
import tensorflow as tf  # noqa: E402

# The harness already set GPU memory growth; a second call after GPU start-up would raise, so Cell 1's is skipped.
tf.config.experimental.set_memory_growth = lambda *a, **k: None

# Cell 1 definitions (everything before its training section), run from the repository root.
cell1 = json.loads((ROOT / "s4126139_project1_reduced_notebook.ipynb").read_text())
code = "".join([c for c in cell1["cells"] if c["cell_type"] == "code"][0]["source"])
cut = code.index("# Adapt in-model Normalization strictly")
ns: dict = {"__name__": "cell1"}
os.chdir(ROOT)
exec(compile(code[:cut], "cell1", "exec"), ns)

X_fit, y_fit, fit_idx = ns["X_fit"], ns["y_fit"], ns["fit_idx"]
src = S.load_sources()
order_tr = np.searchsorted(fit_idx, src["train_idx"])
order_va = np.searchsorted(fit_idx, src["val_idx"])
sources_fit = np.zeros((len(fit_idx), 32, 32), np.float32)
rms_fit = np.zeros(len(fit_idx))
sources_fit[order_tr], rms_fit[order_tr] = src["sources_train"], src["rms_train"]
sources_fit[order_va], rms_fit[order_va] = src["sources_val"], src["rms_val"]
lr_fit = S.H.p1.compute_line_ratio(X_fit[..., 0])
eligible = (rms_fit <= S.DEFAULT_SRC["max_rms"]) & (lr_fit <= float(S.H.THRESHOLDS["transition_low"]))


def train_single(ref_inv, y_target, width, seed, stop_epoch, half_plane, p):
    """Cell 1's _train_single with the dataset swapped for the source-redrawing one when p > 0."""
    keras.backend.clear_session()
    keras.utils.set_random_seed(seed)
    mdl = ns["_build_coordconv"](ref_inv=ref_inv, width=width, seed=seed, include_aug=True, half_plane=half_plane)
    if p > 0:
        ds = S.SourceAugDataset(X_fit, y_target, 128, 0.2, seed, sources_fit, eligible, {**S.DEFAULT_SRC, "p": p})
    else:
        ds = ns["MixupBatchDataset"](X_fit, y_target, batch_size=128, mixup_alpha=0.2, seed=seed)
    _ = mdl(tf.zeros((2, 32, 32, 1)), training=True)
    _ = mdl(tf.zeros((2, 32, 32, 1)), training=False)
    spe = len(ds)
    sched = ns["WarmupCosineSchedule"](3e-3, max(5, 100 // 20) * spe, 100 * spe, alpha=0.005)
    opt = keras.optimizers.AdamW(learning_rate=sched, weight_decay=1e-4)
    opt.exclude_from_weight_decay(var_names=["bias"])
    mdl.compile(optimizer=opt, loss=ns["_clipped_cross_entropy"], metrics=[keras.metrics.CategoricalAccuracy(name="accuracy")])
    t0 = time.perf_counter()
    mdl.fit(ds, epochs=stop_epoch, callbacks=[ns["EMACallback"](0.993)], verbose=0)
    secs = time.perf_counter() - t0
    clean = ns["_strip_augmentations"](mdl, ref_inv=ref_inv, width=width, check_batch=X_fit[:256], half_plane=half_plane)
    return clean, secs


def train_source_classifier(seed):
    """The validation-stage source classifier (srccnn), trained on the training + validation sources."""
    cfg = {**C.DEFAULT, "epochs": int(args.src_epochs)}
    x = C.normalise(sources_fit)
    y = keras.utils.to_categorical(y_fit, 9).astype(np.float32)
    keras.backend.clear_session()
    keras.utils.set_random_seed(seed)
    model = C.build(int(cfg["width"]))
    ds = C.SourceDataset(x, y, cfg, seed, eligible)
    spe = len(ds)
    sched = S.H.WarmupCosineSchedule(cfg["lr"], max(5, cfg["epochs"] // 20) * spe, cfg["epochs"] * spe, alpha=0.005)
    opt = keras.optimizers.AdamW(learning_rate=sched, weight_decay=cfg["wd"])
    opt.exclude_from_weight_decay(var_names=["bias"])
    model.compile(optimizer=opt, loss=S.H.clipped_cross_entropy)
    t0 = time.perf_counter()
    model.fit(ds, epochs=int(cfg["epochs"]), callbacks=[S.H.EMACallback(cfg["ema"])], verbose=0)
    return model, time.perf_counter() - t0, C.tta_probs(model, x)


out_dir = S.PHASE_MODELS
log = {"tag": args.tag, "args": vars(args), "n_fit": int(len(fit_idx)), "eligible": int(eligible.sum())}
t_all = time.perf_counter()
inv = ns["SpectralInverse2D"](exp_k=6.0)
ref_inv = np.concatenate([inv(tf.constant(X_fit[i : i + 2048])).numpy() for i in range(0, len(X_fit), 2048)], axis=0)
onehot = keras.utils.to_categorical(y_fit, 9).astype(np.float32)

prob_sum = np.zeros((len(X_fit), 9), np.float64)
log["teacher_minutes"] = []
for seed in range(10):
    t_path = out_dir / f"final_{args.tag}_teacher_s{seed}.keras"
    if t_path.exists():
        # Resume: a teacher saved by an interrupted run is reloaded instead of retrained.
        t_mdl = keras.models.load_model(t_path, compile=False)
        secs = float("nan")
    else:
        t_mdl, secs = train_single(ref_inv, onehot, 34, seed, 60, False, args.teacher_p if args.teacher_aug else 0.0)
        t_mdl.save(t_path)
    prob_sum += ns["_predict_probs"](t_mdl, X_fit, batch_size=1024).astype(np.float64)
    log["teacher_minutes"].append(secs / 60)
    print(f"teacher {seed}: {secs / 60:.2f} min", flush=True)
pool = prob_sum / 10.0

if args.src_pool > 0:
    src_sum = np.zeros_like(pool)
    log["source_minutes"] = []
    for seed in range(args.src_pool):
        s_path = out_dir / f"final_{args.tag}_source_s{seed}.keras"
        if s_path.exists():
            s_mdl = keras.models.load_model(s_path, compile=False)
            secs = float("nan")
            p_fit = C.tta_probs(s_mdl, C.normalise(sources_fit))
        else:
            s_mdl, secs, p_fit = train_source_classifier(seed)
            C.save_inference_copy(s_mdl, s_path)
        src_sum += p_fit.astype(np.float64)
        log["source_minutes"].append(secs / 60)
        print(f"source classifier {seed}: {secs / 60:.2f} min", flush=True)
    pool = 0.5 * pool + 0.5 * (src_sum / args.src_pool)

if not args.no_student:
    targets = ns["_blend_kd_targets"](pool.astype(np.float32), y_fit, temp=2.0, alpha=0.5)
    student, secs = train_single(ref_inv, targets, 24, 0, 100, True, args.student_p)
    student.save(out_dir / f"final_{args.tag}_student.keras")
    log["student_minutes"] = secs / 60
    log["student_trainable_params"] = int(sum(int(np.prod(w.shape)) for w in student.trainable_weights))
log["total_minutes"] = (time.perf_counter() - t_all) / 60
(out_dir / f"final_{args.tag}_fit.json").write_text(json.dumps(log, indent=1))
print(json.dumps(log), flush=True)
