"""Build the frontier (artifacts/headroom/frontier.json) for the options section.

Rows: every configuration measured at five seeds in this session, the current submission's rehearsal (the
saved step 5 rehearsal students, re-evaluated on CPU), and two step 5 references marked as not re-measured
(their CPU time is measured in this session's interleaved timing).
"""

import csv
import json
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(HERE))
import hr_frontier as F  # noqa: E402
import hr_summary as S  # noqa: E402

yv, bm = S.load_val()
base = S.base_correct(yv)
base_acc = np.array([100.0 * v.mean() for v in base.values()])
base_clean = np.array([100.0 * v[bm["clean"]].mean() for v in base.values()])
exp = {r["run_id"]: r for r in csv.DictReader(open(ROOT / "artifacts" / "experiments.csv", encoding="utf-8"))}
reh_student_min = float(np.mean([float(exp[f"s5_5g_reh_kd1_w24_s{s}"]["train_time_s"]) for s in range(5)]) / 60.0)
runs = list(csv.DictReader(open(ROOT / "artifacts" / "headroom_runs.csv", encoding="utf-8")))


def teacher_minutes(variant: str) -> float:
    return sum(float(r["train_time_s"]) for r in runs if r["variant"] == variant) / 60.0


pool_min = F.REH_TEACHERS_GPU_MIN + teacher_minutes("teacher_pool")
summ = {r["variant"]: r for r in S.summarise(yv, bm)}
spec = [
    {"name": "submission (w24, rehearsal)", "acc_mean": float(base_acc.mean()), "acc_sd": float(base_acc.std(ddof=1)), "clean": float(base_clean.mean()),
     "params": 79737, "flops": 33753848, "diff_vs_base": 0.0, "diff_se": 0.0, "student_gpu_min": reh_student_min,
     "measured": "step 5 rehearsal models, CPU re-evaluated", "timing": "base"},
]
five = {k: r for k, r in summ.items() if r["n"] >= 5 and k != "base"}
timing_of = {"ema997": "base", "pool20": "base", "st_t150": "base", "combo3": "w28"}
for k in sorted(five, key=lambda k: -five[k]["acc_mean"]):
    sp = {"name": k, "variant": k, "timing": timing_of.get(k, k)}
    if k == "pool20":
        sp.update({"n_networks": 21, "teacher_min": pool_min})
    if k == "combo3":
        sp.update({"n_networks": 21, "teacher_min": pool_min})
    if k == "st_t150":
        sp.update({"teacher_min": teacher_minutes("teacher_t150")})
    spec.append(sp)
spec += [
    {"name": "ref: w34 distilled (step 5, early-stopped, 10 seeds)", "acc_mean": 87.14, "acc_sd": 0.11, "clean": 95.65, "params": 158857,
     "flops": 66614728, "measured": "step 5 (not re-measured)", "timing": "w34", "student_gpu_min": None,
     "note": "selected by validation early stopping in step 5; this session's fixed-epoch w34 row is the comparable one"},
    {"name": "ref: ten-teacher ensemble", "acc_mean": 87.23, "acc_sd": None, "clean": 95.81, "params": 1588570, "flops": 10 * 66614728,
     "measured": "rehearsal teachers, CPU (one ensemble)", "timing": "ens10_w34", "student_gpu_min": 0.0, "n_networks": 10},
]
rows = F.build(spec)
for r in rows:
    cpu = f"{r['cpu_ms']:.4f}" if r["cpu_ms"] is not None else "n/a"
    print(f"{r['name']:52s} {r['acc_mean']:.2f} p={r['params']:>9,} cpu={cpu} dominated={r['dominated']} by {r['dominated_by']}")
