"""Paired summary of the headroom runs against the rehearsal base (validation, CPU float32).

Base per seed: reh_student_s{seed} (the saved rehearsal students re-evaluated on CPU; seed 0 is reproduced
bit for bit by hr_base_s0). Paired difference = variant minus base on the same seed, in points; SE = SD of
the paired differences / sqrt(n).
"""

import csv
import json
import math
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(ROOT / "notebooks"))
import project1_utils as p1  # noqa: E402

CSV_PATH = ROOT / "artifacts" / "headroom_runs.csv"
RUNS = HERE / "runs"


def load_val():
    X, labels = p1.load_dataset()
    y = p1.label_indices(labels)
    tr, va, te, th = p1.load_split()
    yv = y[va]
    lr = p1.compute_line_ratio(X[va])
    return yv, p1.band_masks(lr, th)


def base_correct(yv: np.ndarray) -> dict[int, np.ndarray]:
    return {s: (np.load(RUNS / f"reh_student_s{s}.npz")["val_preds"] == yv) for s in range(5)}


def rows_by_variant() -> dict[str, list[dict]]:
    out: dict[str, list[dict]] = {}
    for r in csv.DictReader(open(CSV_PATH, encoding="utf-8")):
        # Candidate-package reproductions (stage cand_*) repeat existing runs; they are checked separately.
        if r["role"] != "student" or r["stage"].startswith("cand_"):
            continue
        out.setdefault(r["variant"], []).append(r)
    return out


def summarise(yv, bm, variants=None) -> list[dict]:
    base = base_correct(yv)
    base_mean = float(np.mean([100.0 * v.mean() for v in base.values()]))
    res = []
    for var, rows in rows_by_variant().items():
        if variants and var not in variants:
            continue
        rows = sorted(rows, key=lambda r: int(r["seed"]))
        seeds = [int(r["seed"]) for r in rows]
        acc = np.array([100.0 * int(r["val_correct"]) / len(yv) for r in rows])
        diffs = np.array([100.0 * (int(r["val_correct"]) - int(base[s].sum())) / len(yv) for r, s in zip(rows, seeds)])
        bands = {}
        for b in ("clean", "transition", "streak"):
            vals = []
            for r in rows:
                c = np.load(RUNS / f"{r['run_id']}.npz")["val_preds"] == yv
                vals.append(100.0 * c[bm[b]].mean())
            bands[b] = float(np.mean(vals))
        n = len(rows)
        res.append({
            "variant": var,
            "seeds": seeds,
            "n": n,
            "acc_mean": float(acc.mean()),
            "acc_sd": float(acc.std(ddof=1)) if n > 1 else float("nan"),
            "diff_mean": float(diffs.mean()),
            "diff_vs_base_mean": float(acc.mean() - base_mean),
            "diff_se": float(diffs.std(ddof=1) / math.sqrt(n)) if n > 1 else float("nan"),
            "diffs": [float(d) for d in diffs],
            "clean": bands["clean"],
            "transition": bands["transition"],
            "streak": bands["streak"],
            "params": int(rows[0]["trainable_params"]),
            "flops": int(rows[0]["flops_per_image"]),
            "train_min": float(np.mean([float(r["train_time_s"]) for r in rows]) / 60.0),
        })
    return res


if __name__ == "__main__":
    yv, bm = load_val()
    b = base_correct(yv)
    print("base CPU per seed:", [int(v.sum()) for v in b.values()], f"mean {100*np.mean([v.mean() for v in b.values()]):.2f}")
    for r in sorted(summarise(yv, bm), key=lambda r: -r["diff_mean"]):
        print(f"{r['variant']:14s} n={r['n']} acc {r['acc_mean']:.2f}±{r['acc_sd']:.2f} diff {r['diff_mean']:+.2f}±{r['diff_se']:.2f} "
              f"{['%+.2f' % d for d in r['diffs']]} | clean {r['clean']:.2f} trans {r['transition']:.2f} streak {r['streak']:.2f} "
              f"| p={r['params']:,} flops={r['flops']:,} | {r['train_min']:.2f} min")
