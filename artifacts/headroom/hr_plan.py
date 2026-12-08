"""Experiment definitions of the headroom ladder; `python hr_plan.py <stage>` appends that stage's items to queue.json.

Each variant is one change against the base (the rehearsal student: width 24, distilled from the ten
rehearsal teachers at T = 2, alpha = 0.5, 100 epochs, EMA 0.993). Every variant has a one-line hypothesis
and its source.
"""

import json
import sys
from pathlib import Path

QUEUE = Path(__file__).resolve().parent / "queue.json"

# name: (overrides, kind, hypothesis with source)
VARIANTS = {
    # ---- Stage 1, accuracy, student-only
    "a07": ({"alpha": 0.7}, "acc", "More weight on the teacher's soft targets transfers more of the ensemble's dark knowledge (Hinton et al., 2015)."),
    "a10": ({"alpha": 1.0}, "acc", "Pure distillation: the teacher ensemble already absorbs label noise, so hard labels only add noise (Hinton et al., 2015)."),
    "T1": ({"T": 1.0}, "acc", "Unsoftened teacher probabilities keep the ensemble's confidence ranking (Hinton et al., 2015)."),
    "T3": ({"T": 3.0}, "acc", "Softer targets expose more inter-class similarity (Hinton et al., 2015)."),
    "bandalpha": ({"alpha_band": [0.5, 1.0]}, "acc", "Above transition_low the label is close to random, so trust only the teacher there (alpha 1.0) and keep alpha 0.5 elsewhere (step 2 bands; Hinton et al., 2015)."),
    "dropstreak": ({"drop_streak": True}, "acc", "Above-tau images carry chance-level labels; dropping them from the student's set frees capacity (step 1 insight 1; Northcutt et al., 2021, confident learning)."),
    "k5": ({"exp_k": 5.0}, "acc", "1-nearest-neighbour accuracy is highest at k = 5 (83.21% against 82.52% at k = 6), so the decompressed map at k = 5 may separate classes better (omp's measurement)."),
    "ema997": ({"ema": 0.997}, "acc", "A slower weight average reduces the variance of the final weights (Polyak and Juditsky, 1992; step 5 5K hp_ema_0997 on the teacher)."),
    "ep150": ({"epochs": 150}, "acc", "Distillation students keep improving with longer schedules (Beyer et al., 2022, patient teacher)."),
    "silu": ({"act": "silu"}, "acc", "SiLU was the best activation on the width-34 teacher in step 5 (87.11 against 86.85, two seeds; Elfwing et al., 2018)."),
    "multik": ({"input": "multik"}, "acc", "Three decompression constants (k = 4, 6, 8) give the network maps of different dynamic range at once (omp's 1-NN sweep: k = 4 to 7 all within 1.1 points)."),
    "signedlog": ({"input": "signedlog"}, "acc", "A signed-log copy of the autocorrelation compresses its large central lags so weak long-range structure is visible (omp's suggestion)."),
    "w28": ({"width": 28}, "acc", "A wider student narrows the student-teacher gap (step 5 width curve; costs 36% more parameters)."),
    "pool20": ({"teacher": "reh+t10_19"}, "acc", "Averaging twenty fixed-epoch teachers instead of ten gives cleaner soft targets (Hinton et al., 2015; Lakshminarayanan et al., 2017)."),
    # ---- Stage 1, efficiency (same or fewer parameters)
    "crop24": ({"crop": 24}, "eff", "Class information sits in the centre (step 1 insight 5), so a 24 x 24 crop of the autocorrelation map loses little and saves FLOPs."),
    "crop20": ({"crop": 20}, "eff", "As crop24, with a 20 x 20 crop."),
    "half": ({"crop": "half"}, "eff", "The autocorrelation map is point-symmetric, so rows 0 to 16 hold all its information (step 1 insight 2)."),
    "w20": ({"width": 20}, "eff", "A narrower distilled student (55,649 parameters) may stay within 0.25 points (step 5 width curve)."),
    # ---- Stage 5, own ideas (zero inference cost unless stated)
    "symcoords": ({"coords": "sym"}, "acc", "The autocorrelation map is point-symmetric and the class cue is an axial angle (period 180 degrees), so coordinates (r cos 2t, r sin 2t, r) that are themselves point-symmetric match the map; (u, v) are odd under the reflection (step 1 insights 2 and 3; Liu et al., 2018, CoordConv)."),
    "sam05": ({"sam_rho": 0.05}, "acc", "Sharpness-aware minimisation finds flatter minima that generalise better, especially under label noise (Foret et al., 2021)."),
    "rep": ({"rep": True}, "acc", "Training-time linear over-parameterisation (3x3 + 1x1 + identity branches folded into one 3x3 kernel at inference) eases optimisation of compact plain networks (Ding et al., 2021, RepVGG; Guo et al., 2020, ExpandNets)."),
    "fm": ({"fm_teachers": "reh"}, "acc", "Consistent teaching: the ten teachers score the same augmented, mixed batch the student sees, so the student matches the ensemble function rather than fixed targets on clean images (Beyer et al., 2022)."),
    "blurpool": ({"blurpool": True}, "acc", "Anti-aliased pooling (max with stride 1, then a fixed binomial blur with stride 2) makes features stable to small shifts (Zhang, 2019); adds FLOPs, no parameters."),
    "l1221": ({"layout": [[1, 1], [2, 2], [1, 4]]}, "eff", "Stage 1 runs at full 32 x 32 resolution and costs 37% of the FLOPs; one convolution there instead of two may be enough before pooling (step 4 layout grid)."),
    "s1half": ({"layout": [[2, 0.5], [2, 2], [1, 4]]}, "eff", "A half-width first stage (12 channels) cuts the full-resolution cost; the later stages keep their width (step 4 width grid)."),
    "mix0": ({"mixup": 0.0}, "acc", "Offline soft targets are mixed linearly under mixup although the teacher would not output that mixture on the mixed image (Beyer et al., 2022), so the distilled student may do better without mixup."),
    "mix04": ({"mixup": 0.4}, "acc", "Stronger mixup gives the student more interpolated inputs to match, the regime in which distillation keeps improving (Beyer et al., 2022)."),
    "w34": ({"width": 34}, "acc", "A student as wide as its teachers (158,857 parameters) measures what distillation gives at the teachers' own size, for the accuracy end of the frontier (step 5 width curve)."),
    "half_w20": ({"crop": "half", "width": 20}, "eff", "Stage 3 efficiency combination: the half-plane input and width 20 each stayed near the base; together they cut parameters by 30% and FLOPs by about 60%."),
    "st_t150": ({"teacher": "t150"}, "acc", "Stage 4: students distilled from ten width-34 teachers trained for a full 150-epoch schedule with EMA 0.997 (instead of 60 of 100 epochs with EMA 0.993): better-converged, smoother teachers may give better targets (step 5 5K hp_ep_150 and hp_ema_0997 on the teacher)."),
    "combo3": ({"ema": 0.997, "teacher": "reh+t10_19", "width": 28}, "acc", "Stage 3: no change passed, so the three largest mean gains are combined (EMA 0.997, the twenty-teacher pool, width 28) to test whether small gains add up."),
    "h16": ({"crop": "h16"}, "eff", "Rows 1 to 16 (16 x 32): batch-1 CPU latency depends on the row count and 17 or 18 rows take a slow path (omp, 9/12); dropping row 0 (lag -16, its own mirror) removes a little information."),
    "h20": ({"crop": "h20"}, "eff", "Rows 0 to 19 (20 x 32): a superset of the half-plane, so no information is removed, with 62.5% of the convolution work and a fast batch-1 path (omp, 9/12)."),
}

TEACHER_POOL_SEEDS = list(range(10, 20))

def item(name: str, seed: int, stage: str) -> dict:
    ov, kind, hyp = VARIANTS[name]
    return {"run_id": f"hr_{name}_s{seed}", "stage": stage, "variant": name, "seed": seed, "cfg": ov,
            "hypothesis": hyp, "notes": f"kind={kind}"}


def teacher_item(seed: int, tag: str, overrides: dict, hyp: str, stage: str) -> dict:
    cfg = {"role": "teacher", "width": 34, "epochs": 60, "sched_epochs": 100, **overrides}
    return {"run_id": f"hr_teacher_{tag}_s{seed}", "stage": stage, "variant": f"teacher_{tag}", "seed": seed,
            "cfg": cfg, "hypothesis": hyp, "notes": "kind=teacher"}


def append(items: list[dict], front: bool = False) -> None:
    q = json.loads(QUEUE.read_text()) if QUEUE.exists() else []
    have = {it.get("run_id") or it.get("name") for it in q}
    new = [it for it in items if (it.get("run_id") or it.get("name")) not in have]
    q = new + q if front else q + new
    QUEUE.write_text(json.dumps(q, indent=1))
    print(f"queue: {len(q)} items (+{len(new)}{' at front' if front else ''})")


if __name__ == "__main__":
    stage = sys.argv[1]
    if stage == "1":
        order = ["a10", "bandalpha", "dropstreak", "ep150", "ema997", "T1", "T3", "a07", "k5", "silu", "multik",
                 "signedlog", "w28", "crop24", "crop20", "half", "w20"]
        items = [item(n, s, "1") for n in order for s in (0, 1)]
        items += [teacher_item(s, "pool", {}, "Rehearsal-recipe teacher (width 34, 60 of 100 epochs) for a twenty-teacher pool.", "1") for s in TEACHER_POOL_SEEDS]
        items.append({"kind": "pool", "name": "t10_19", "run_ids": [f"hr_teacher_pool_s{s}" for s in TEACHER_POOL_SEEDS]})
        items += [item("pool20", s, "1") for s in (0, 1)]
        append(items)
    elif stage == "2":
        names = sys.argv[2].split(",")
        append([item(n, s, "2") for n in names for s in (2, 3, 4)], front="front" in sys.argv[3:])
    elif stage == "screen":
        # hr_plan.py screen <stage label> name1,name2 seeds(e.g. 0,1) [front]
        names = sys.argv[3].split(",")
        seeds = [int(s) for s in sys.argv[4].split(",")]
        append([item(n, s, sys.argv[2]) for n in names for s in seeds], front="front" in sys.argv[5:])
    elif stage == "teachers":
        # hr_plan.py teachers <tag> '<json teacher overrides>' <student variant name in VARIANTS> <hypothesis> [front]
        tag = sys.argv[2]
        t_ov = json.loads(sys.argv[3])
        st = sys.argv[4]
        hyp = sys.argv[5]
        items = [teacher_item(s, tag, t_ov, hyp, "4") for s in range(10)]
        items.append({"kind": "pool", "name": tag, "run_ids": [f"hr_teacher_{tag}_s{s}" for s in range(10)]})
        items += [item(st, s, "4") for s in range(5)]
        append(items, front="front" in sys.argv[6:])
