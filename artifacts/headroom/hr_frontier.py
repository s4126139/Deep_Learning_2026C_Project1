"""Frontier table for the options section: every five-seed configuration, the base, and the step 5 references.

Reads the paired summary (hr_summary), artifacts/headroom/timing.json (one interleaved CPU session), and the
per-run training times; writes artifacts/headroom/frontier.json.

Dominance: row Y dominates row X when Y is at least as good on all three of accuracy (Y >= X - 0.25 points),
trainable parameters (Y <= X), and CPU time (Y <= X * 1.03, the timing noise band), and strictly better on
at least one (Y > X + 0.25 points, Y < X parameters, or Y < X * 0.97 CPU time).
"""

import json
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import hr_summary as S  # noqa: E402

ACC_BAND = 0.25
TIME_BAND = 0.03
# Rehearsal teacher cost: the ten step 5 rehearsal teachers took 1,281.0 GPU seconds in total
# (artifacts/experiments.csv, s5_5g_reh_teacher_e60_s0..9), i.e. 21.35 minutes.
REH_TEACHERS_GPU_MIN = 21.35


def dominated(rows: list[dict]) -> None:
    for x in rows:
        x["dominated"] = False
        x["dominated_by"] = ""
        for y in rows:
            if y is x or y.get("cpu_ms") is None or x.get("cpu_ms") is None:
                continue
            ge = (y["acc_mean"] >= x["acc_mean"] - ACC_BAND) and (y["params"] <= x["params"]) and (y["cpu_ms"] <= x["cpu_ms"] * (1 + TIME_BAND))
            gt = (y["acc_mean"] > x["acc_mean"] + ACC_BAND) or (y["params"] < x["params"]) or (y["cpu_ms"] < x["cpu_ms"] * (1 - TIME_BAND))
            if ge and gt:
                x["dominated"] = True
                x["dominated_by"] = y["name"]
                break


def build(spec: list[dict], timing_path: Path = HERE / "timing.json", out_path: Path = HERE / "frontier.json") -> list[dict]:
    """spec items: {"name", "variant" (summary key) or explicit numbers, "timing" (name in timing.json),
    "teacher_min" (GPU minutes of its teachers), "n_networks", "note"}."""
    yv, bm = S.load_val()
    summ = {r["variant"]: r for r in S.summarise(yv, bm)}
    timing = json.loads(timing_path.read_text())["models"] if timing_path.exists() else {}
    rows = []
    for sp in spec:
        if "variant" in sp:
            r = summ[sp["variant"]]
            assert r["n"] >= 5, sp
            row = {"name": sp["name"], "acc_mean": r["acc_mean"], "acc_sd": r["acc_sd"], "diff_vs_base": r["diff_mean"],
                   "diff_se": r["diff_se"], "clean": r["clean"], "params": r["params"], "flops": r["flops"],
                   "student_gpu_min": r["train_min"], "measured": "this session (5 seeds)"}
        else:
            row = {k: sp[k] for k in ("name", "acc_mean", "acc_sd", "clean", "params", "flops")}
            row.update({"diff_vs_base": sp.get("diff_vs_base"), "diff_se": sp.get("diff_se"), "student_gpu_min": sp.get("student_gpu_min"),
                        "measured": sp.get("measured", "")})
        t = timing.get(sp.get("timing", ""))
        row["cpu_ms"] = t["median_ms_per_img"] if t else None
        row["cpu_iqr"] = t["iqr_ms_per_img"] if t else None
        row["cpu_ratio_to_base"] = t["ratio_to_base_median"] if t else None
        row["cell1_networks"] = sp.get("n_networks", 11)
        # Rehearsal (training-split) GPU minutes of Cell 1: the teachers plus one student; unknown when the
        # student's time is not recorded (step 5 reference).
        sgm = row.get("student_gpu_min")
        row["cell1_gpu_min"] = None if sgm is None else sp.get("teacher_min", REH_TEACHERS_GPU_MIN) + sgm
        row["note"] = sp.get("note", "")
        rows.append(row)
    dominated(rows)
    out_path.write_text(json.dumps({"acc_band_pp": ACC_BAND, "time_band": TIME_BAND, "rows": rows}, indent=1))
    return rows
