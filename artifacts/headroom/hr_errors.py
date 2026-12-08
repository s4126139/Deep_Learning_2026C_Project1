"""Where the base student's validation errors are, and which of them any model family can reach.

Validation only, CPU probabilities saved by hr_base_cpu.py (five rehearsal students, ten rehearsal teachers)
and by the headroom runs. Writes artifacts/headroom/errors.json.
"""

import glob
import json
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(ROOT / "notebooks"))
import project1_utils as p1  # noqa: E402

X, labels = p1.load_dataset()
y = p1.label_indices(labels)
tr, va, te, th = p1.load_split()
yv = y[va]
lr = p1.compute_line_ratio(X[va])
bm = p1.band_masks(lr, th)
del X, labels, y, te
R = HERE / "runs"
CL = p1.CLASS_NAMES

S = np.array([np.load(R / f"reh_student_s{s}.npz")["val_probs_cpu"] for s in range(5)], dtype=np.float64)
T = np.array([np.load(R / f"reh_teacher_s{s}.npz")["val_probs_cpu"] for s in range(10)], dtype=np.float64)
out: dict = {}

# 1. Errors by band, per student seed and for the ensembles.
def band_errs(pred):
    c = pred == yv
    return {b: int((~c[m]).sum()) for b, m in bm.items()} | {"all": int((~c).sum())}

out["band_sizes"] = {b: int(m.sum()) for b, m in bm.items()}
out["student_errors"] = [band_errs(p.argmax(1)) for p in S]
out["student5_ensemble_errors"] = band_errs(S.mean(0).argmax(1))
out["teacher10_ensemble_errors"] = band_errs(T.mean(0).argmax(1))
out["teacher_single_errors"] = [band_errs(p.argmax(1)) for p in T]

# 2. Clean-band errors of student seed 0: confusion pairs and how stable they are across models.
s_correct = np.array([p.argmax(1) == yv for p in S])
t_correct = np.array([p.argmax(1) == yv for p in T])
m = bm["clean"]
err0 = m & ~s_correct[0]
pairs: dict[str, int] = {}
for i in np.flatnonzero(err0):
    k = f"{CL[yv[i]]}->{CL[S[0, i].argmax()]}"
    pairs[k] = pairs.get(k, 0) + 1
out["clean_err_pairs_s0"] = dict(sorted(pairs.items(), key=lambda kv: -kv[1]))
fk = sum(v for k, v in pairs.items() if k in ("f->k", "k->f"))
out["clean_err_fk_share_s0"] = {"fk": fk, "total": int(err0.sum())}
n_all15 = (np.concatenate([s_correct, t_correct])[:, m]).sum(0)
out["clean_right_count_of_15_models_hist"] = {int(k): int((n_all15 == k).sum()) for k in range(16)}
out["clean_wrong_all_15"] = int((n_all15 == 0).sum())
out["clean_right_all_15"] = int((n_all15 == 15).sum())
out["clean_contested_15"] = int(((n_all15 > 0) & (n_all15 < 15)).sum())

# 3. Per-class recall on the clean band (student mean over seeds, teacher ensemble).
rec = {}
tens = T.mean(0).argmax(1)
for c in range(9):
    mc = m & (yv == c)
    rec[CL[c]] = {
        "n": int(mc.sum()),
        "student_mean": float(np.mean([s_correct[s][mc].mean() for s in range(5)])),
        "teacher_ensemble": float((tens[mc] == c).mean()),
    }
out["clean_recall"] = rec

# 4. Accuracy against line_ratio (student seed 0 and teacher ensemble): where label information ends.
edges = [0, 1.6, 1.8, 2.0, 2.2, 2.3, 2.4, 2.5, 2.6, 2.8, 3.0, 100]
binrows = []
for a, b in zip(edges[:-1], edges[1:]):
    mm = (lr > a) & (lr <= b)
    binrows.append({"lo": a, "hi": b, "n": int(mm.sum()),
                    "student_mean": float(s_correct[:, mm].mean()), "teacher_ensemble": float((tens[mm] == yv[mm]).mean())})
out["acc_by_line_ratio"] = binrows

# 5. Oracle arithmetic: overall accuracy if a band were perfect, from the student mean.
n = len(yv)
mean_err = {b: float(np.mean([e[b] for e in out["student_errors"]])) for b in ("clean", "transition", "streak")}
out["oracle"] = {
    "student_mean_acc": 100.0 * (1 - sum(mean_err.values()) / n),
    "clean_perfect": 100.0 * (1 - (mean_err["transition"] + mean_err["streak"]) / n),
    "clean_at_teacher_ensemble": 100.0 * (1 - (out["teacher10_ensemble_errors"]["clean"] + mean_err["transition"] + mean_err["streak"]) / n),
}

# 6. Ensemble accuracy against the number of averaged teachers (20 fixed-epoch width-34 teachers: the ten
#    rehearsal teachers and ten more trained with the same recipe, seeds 10-19), mean over 30 random subsets.
pool_files = [R / f"hr_teacher_pool_s{s}.npz" for s in range(10, 20)]
if all(p.exists() for p in pool_files):
    P20 = list(T) + [np.load(p)["val_probs_cpu"].astype(np.float64) for p in pool_files]
    rng = np.random.default_rng(0)
    curve = []
    for k in (1, 2, 3, 5, 10, 15, 20):
        accs = []
        clean_accs = []
        for _ in range(30):
            sel = rng.choice(20, k, replace=False)
            c = np.mean([P20[i] for i in sel], 0).argmax(1) == yv
            accs.append(100.0 * c.mean())
            clean_accs.append(100.0 * c[bm["clean"]].mean())
        curve.append({"k": k, "acc_mean": float(np.mean(accs)), "acc_sd": float(np.std(accs, ddof=1)), "clean_mean": float(np.mean(clean_accs))})
    out["teacher_ensemble_size_curve"] = curve
    out["teacher20_ensemble_errors"] = band_errs(np.mean(P20, 0).argmax(1))


(HERE / "errors.json").write_text(json.dumps(out, indent=1))
print(json.dumps({k: out[k] for k in ("student_errors", "student5_ensemble_errors", "teacher10_ensemble_errors", "clean_err_pairs_s0",
                                     "clean_wrong_all_15", "clean_right_all_15", "clean_contested_15", "oracle")}, indent=0))
for c, v in rec.items():
    print(c, v)
for r in binrows:
    print(r)
