"""Build notebooks/08_headroom.ipynb from the saved headroom runs (no training unless HR_RETRAIN=1).

    uv run python artifacts/headroom/make_nb.py && uv run jupyter nbconvert --to notebook --execute --inplace \
        --ExecutePreprocessor.kernel_name=dl-project1 --ExecutePreprocessor.timeout=-1 notebooks/08_headroom.ipynb
"""

import json
from pathlib import Path

import nbformat as nbf

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
NARR = json.loads((HERE / "narrative.json").read_text()) if (HERE / "narrative.json").exists() else {}


def md(key: str, default: str) -> nbf.NotebookNode:
    return nbf.v4.new_markdown_cell(NARR.get(key, default))


cells = []
cells.append(md("title", "# Step 8 (after submission): Headroom exploration\n\nPlaceholder."))
cells.append(nbf.v4.new_code_cell(r'''# Setup: analysis runs on CPU only; every number comes from the saved runs (validation split only).
import os, sys, json, math, csv
os.environ["CUDA_VISIBLE_DEVICES"] = "-1"
os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "3")
from pathlib import Path
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from IPython.display import display

ROOT = Path("..").resolve()
HR = ROOT / "artifacts" / "headroom"
sys.path.insert(0, str(ROOT / "notebooks"))
sys.path.insert(0, str(HR))
import project1_utils as p1
import hr_summary as S
import hr_plan as PLAN

pd.set_option("display.max_colwidth", 120)
pd.set_option("display.width", 250)
y_val, BM = S.load_val()
RUNS = pd.read_csv(ROOT / "artifacts" / "headroom_runs.csv")
assert RUNS["run_id"].is_unique
# Every logged run has its saved validation predictions, and the logged count matches them.
for _, r in RUNS.iterrows():
    z = np.load(HR / "runs" / f"{r['run_id']}.npz")
    assert int(np.sum(z["val_preds"] == y_val)) == int(r["val_correct"]), r["run_id"]
print(f"{len(RUNS)} logged runs ({(RUNS['role'] == 'student').sum()} students, {(RUNS['role'] == 'teacher').sum()} teachers); "
      f"validation images {len(y_val):,}: clean {BM['clean'].sum():,}, transition {BM['transition'].sum():,}, above tau {BM['streak'].sum():,}")
if os.environ.get("HR_RETRAIN") == "1":
    import subprocess
    subprocess.run(["env", "-u", "LD_LIBRARY_PATH", "uv", "run", "--env-file", ".env", "python", "artifacts/headroom/hr_run.py",
                    "artifacts/headroom/queue.json"], cwd=ROOT, check=True)
'''))
cells.append(md("repro", "## Stage 0: reproduction of the base"))
cells.append(nbf.v4.new_code_cell(r'''# The headroom code path (hr_lib.py) against the saved step 5 rehearsal student, seed 0.
mine = np.load(HR / "runs" / "hr_base_s0.npz")
saved_gpu = np.load(ROOT / "artifacts" / "runs" / "s5_5g_reh_kd1_w24_s0.npz")["val_preds"]
saved_cpu = np.load(HR / "runs" / "reh_student_s0.npz")
print(f"GPU predictions equal to the saved rehearsal run: {int(np.sum(mine['val_preds_gpu'] == saved_gpu)):,} of {len(y_val):,}")
print(f"CPU predictions equal to the saved model re-evaluated on CPU: {int(np.sum(mine['val_preds'] == saved_cpu['val_preds'])):,} of {len(y_val):,}; "
      f"largest probability difference {float(np.max(np.abs(mine['val_probs_cpu'] - saved_cpu['val_probs_cpu']))):.1e}")
base_rows = []
for s in range(5):
    z = np.load(HR / "runs" / f"reh_student_s{s}.npz")
    c = z["val_preds"] == y_val
    base_rows.append({"Seed": s, "Correct (CPU)": int(c.sum()), "Accuracy (%)": 100 * c.mean(),
                      "Clean (%)": 100 * c[BM["clean"]].mean(), "Transition (%)": 100 * c[BM["transition"]].mean(),
                      "Above tau (%)": 100 * c[BM["streak"]].mean(), "CPU vs GPU flips": int(np.sum(z["val_preds"] != z["val_preds_gpu"]))})
BASE = pd.DataFrame(base_rows)
display(BASE.round(2))
print(f"Base: {BASE['Accuracy (%)'].mean():.2f} ± {BASE['Accuracy (%)'].std(ddof=1):.2f}% over five seeds (CPU float32).")
'''))
cells.append(md("rule", "## Decision rule"))
cells.append(nbf.v4.new_code_cell(r'''# Paired summary against the base on the same seeds, and the report's decision rule.
HYP = {k: v[2] for k, v in PLAN.VARIANTS.items()}
KIND = {k: v[1] for k, v in PLAN.VARIANTS.items()}
ALL = {r["variant"]: r for r in S.summarise(y_val, BM)}
BASE_P = 79737


def verdict(r):
    if r["n"] < 5:
        if r["variant"] in ("base",):
            return "base"
        keep = r["diff_mean"] > 0 if KIND.get(r["variant"], "acc") == "acc" else r["diff_mean"] >= -0.25
        return "to 5 seeds" if keep else "stop (2 seeds)"
    free = r["params"] <= BASE_P and KIND.get(r["variant"], "acc") != "costly"
    need = 0.25 if r["params"] <= BASE_P else 0.5
    if r["diff_mean"] > need:
        return f"passes (> {need} pp)"
    if KIND.get(r["variant"]) == "eff" and r["diff_mean"] >= -0.25 and r["params"] <= BASE_P:
        return "passes as efficiency change (within 0.25 pp)"
    return f"fails (needs > {need} pp)"


def table(names, title):
    rows = []
    for n in names:
        if n not in ALL:
            continue
        r = ALL[n]
        rows.append({"Variant": n, "Seeds": ",".join(map(str, r["seeds"])), "Accuracy (%)": f"{r['acc_mean']:.2f} ± {r['acc_sd']:.2f}",
                     "Paired diff (pp)": f"{r['diff_mean']:+.2f} ± {r['diff_se']:.2f}", "Per seed (pp)": " ".join(f"{d:+.2f}" for d in r["diffs"]),
                     "Clean (%)": round(r["clean"], 2), "Transition (%)": round(r["transition"], 2), "Above tau (%)": round(r["streak"], 2),
                     "Params": f"{r['params']:,}", "FLOPs": f"{r['flops']:,}", "GPU min/run": round(r["train_min"], 2), "Verdict": verdict(r)})
    print(title)
    df = pd.DataFrame(rows)
    display(df)
    return df
'''))
cells.append(md("stage1", "## Stage 1: one change at a time, seeds 0 and 1"))
cells.append(nbf.v4.new_code_cell(r'''# Two-seed screens: every variant at its first two seeds (the five-seed table below extends some of them).
def screen_table(names):
    rows = []
    for n in names:
        if n not in ALL:
            continue
        sub = RUNS[(RUNS["variant"] == n) & (RUNS["seed"].isin([0, 1]))].sort_values("seed")
        d = [100 * (int(r["val_correct"]) - int(BASE.loc[int(r["seed"]), "Correct (CPU)"])) / len(y_val) for _, r in sub.iterrows()]
        rows.append({"Variant": n, "Kind": KIND.get(n, "acc"), "Hypothesis (source)": HYP.get(n, ""),
                     "Seed 0 / 1 (%)": " / ".join(f"{100 * v:.2f}" for v in sub["val_acc"]),
                     "Paired diff s0, s1 (pp)": " ".join(f"{x:+.2f}" for x in d), "Two-seed mean diff (pp)": round(float(np.mean(d)), 2),
                     "Two-seed mean minus base five-seed mean (pp)": round(float(sub["val_acc"].mean() * 100 - BASE["Accuracy (%)"].mean()), 2),
                     "Params": f"{int(sub['trainable_params'].iloc[0]):,}", "FLOPs": f"{int(sub['flops_per_image'].iloc[0]):,}",
                     "GPU min/run": round(float(sub["train_time_s"].mean()) / 60, 2),
                     "To five seeds": bool((np.mean(d) > 0) if KIND.get(n, "acc") == "acc" else (np.mean(d) >= -0.25))})
    df = pd.DataFrame(rows)
    display(df)
    return df

ST1 = ["a07", "a10", "T1", "T3", "bandalpha", "dropstreak", "k5", "ema997", "ep150", "silu", "pool20", "multik", "signedlog", "w28",
       "crop24", "crop20", "half", "w20"]
SCREEN1 = screen_table(ST1)
'''))
cells.append(md("stage5", "## Stage 5: own ideas, seeds 0 and 1"))
cells.append(nbf.v4.new_code_cell(r'''ST5 = ["symcoords", "sam05", "rep", "fm", "dml", "mix0", "mix04", "blurpool", "l1221", "s1half"]
SCREEN5 = screen_table(ST5)
'''))
cells.append(md("stage2", "## Stages 2 to 4: five seeds"))
cells.append(nbf.v4.new_code_cell(r'''FIVE = sorted([k for k, r in ALL.items() if r["n"] >= 5 and k != "base"], key=lambda k: -ALL[k]["diff_mean"])
T5 = table(FIVE, "Variants with five seeds (paired against the base on seeds 0 to 4):")
'''))
cells.append(md("stage4", "## Teachers"))
cells.append(nbf.v4.new_code_cell(r'''# Teacher pools: individual and ensemble validation accuracy (CPU float32).
def pool_stats(npz_names, label):
    P = [np.load(HR / "runs" / f"{n}.npz")["val_probs_cpu"].astype(np.float64) for n in npz_names]
    ind = [100 * np.mean(p.argmax(1) == y_val) for p in P]
    ens = np.mean(P, 0).argmax(1) == y_val
    return {"Pool": label, "Teachers": len(P), "Individual (%)": f"{np.mean(ind):.2f} ± {np.std(ind, ddof=1):.2f}",
            "Ensemble (%)": round(100 * ens.mean(), 2), "Ensemble clean (%)": round(100 * ens[BM["clean"]].mean(), 2)}
pools = [pool_stats([f"reh_teacher_s{s}" for s in range(10)], "rehearsal teachers (step 5, seeds 0-9)")]
for tag in sorted(set(RUNS.loc[RUNS["role"] == "teacher", "variant"])):
    ids = list(RUNS.loc[RUNS["variant"] == tag, "run_id"])
    pools.append(pool_stats(ids, f"{tag} ({len(ids)} seeds)"))
if any(RUNS["variant"] == "teacher_pool"):
    pools.append(pool_stats([f"reh_teacher_s{s}" for s in range(10)] + list(RUNS.loc[RUNS["variant"] == "teacher_pool", "run_id"]), "rehearsal + teacher_pool (20)"))
display(pd.DataFrame(pools))
'''))
cells.append(md("timing", "## CPU timing"))
cells.append(nbf.v4.new_code_cell(r'''TIMING = json.loads((HR / "timing.json").read_text()) if (HR / "timing.json").exists() else None
if TIMING:
    print(f"Interleaved session: {TIMING['rounds']} rounds, batch {TIMING['batch_size']}, XLA {TIMING['xla']}, {TIMING['n_images']:,} validation images; "
          f"one-minute load average at the first timed round {TIMING['loadavg_before'][0]:.2f} and after the last {TIMING['loadavg_after'][0]:.2f} "
          f"(the session's own threads; 1.24 before it started, with the GPU runner stopped: logs/timing.log); {TIMING['hardware']}; TensorFlow {TIMING['tf_version']}")
    display(pd.DataFrame([{"Model": k, "CPU ms/img (median)": round(v["median_ms_per_img"], 4), "IQR": round(v["iqr_ms_per_img"], 4),
                           "Ratio to base (median of rounds)": round(v["ratio_to_base_median"], 3)} for k, v in TIMING["models"].items()]))
'''))
cells.append(md("frontier", "## Frontier and options"))
cells.append(nbf.v4.new_code_cell(r'''FRONTIER = json.loads((HR / "frontier.json").read_text())
FT = pd.DataFrame(FRONTIER["rows"])
show = FT[["name", "acc_mean", "acc_sd", "diff_vs_base", "diff_se", "clean", "params", "flops", "cpu_ms", "cpu_iqr", "cpu_ratio_to_base",
           "cell1_networks", "cell1_gpu_min", "dominated", "dominated_by", "measured"]].copy()
display(show.round({"acc_mean": 2, "acc_sd": 2, "diff_vs_base": 2, "diff_se": 2, "clean": 2, "cpu_ms": 4, "cpu_iqr": 4, "cpu_ratio_to_base": 3, "cell1_gpu_min": 1}))

# Accuracy against CPU time; marker area grows with trainable parameters; blue = not dominated, grey = dominated,
# hollow = step 5 reference (accuracy not re-measured), star = the current submission's rehearsal.
LABEL = {"submission (w24, rehearsal)": "submission (w24)", "half": "B: half-plane, w24", "half_w20": "C: half-plane, w20",
         "ref: w34 distilled (step 5, early-stopped, 10 seeds)": "ref: w34 distilled, step 5\n(early-stopped)",
         "ref: ten-teacher ensemble": "ref: ten-teacher ensemble", "w34": "w34", "w28": "w28", "w20": "w20"}
fig, ax = plt.subplots(figsize=(7.4, 4.9), constrained_layout=True)
points = FT[FT["cpu_ms"].notna()].assign(is_sub=lambda d: d["name"].str.startswith("submission")).sort_values("is_sub", kind="stable")
for _, r in points.iterrows():
    size = 20 + 16 * np.sqrt(r["params"] / 1000.0)
    color = "#9E9E9E" if r["dominated"] else "#0072B2"
    is_ref = r["name"].startswith("ref:")
    is_sub = r["name"].startswith("submission")
    if r["acc_sd"] is not None and not np.isnan(r["acc_sd"]):
        ax.errorbar(r["cpu_ms"], r["acc_mean"], yerr=r["acc_sd"], fmt="none", ecolor="#777777", elinewidth=0.8, zorder=2)
    ax.scatter(r["cpu_ms"], r["acc_mean"], s=(size * 2.2 if is_sub else size), marker="*" if is_sub else "o",
               facecolor="none" if is_ref else ("#D55E00" if is_sub else color), edgecolor="#D55E00" if is_sub else (color if is_ref else "black"),
               linewidth=1.4 if is_ref else 0.5, zorder=5 if is_sub else 3)
    if (not r["dominated"]) or is_sub or is_ref or r["name"] in ("w34", "w28", "w20"):
        right = r["name"] == "ref: ten-teacher ensemble"
        ax.annotate(f"{LABEL.get(r['name'], r['name'])}\n{int(r['params']):,} p", (r["cpu_ms"], r["acc_mean"]), textcoords="offset points",
                    xytext=(-12, -22) if right else ((7, -10) if r["name"] in ("half_w20", "w20") else (7, 3)), fontsize=7.5,
                    ha="right" if right else "left")
ax.set_xscale("log")
ax.set_xticks([0.015, 0.02, 0.03, 0.05, 0.1, 0.2, 0.5])
ax.get_xaxis().set_major_formatter(plt.FuncFormatter(lambda v, _: f"{v:g}"))
ax.set_xlim(0.013, 1.0)
ax.set_xlabel("CPU time per image, ms (predict_fn, batch 1,024, one interleaved session; log scale)")
ax.set_ylabel("Validation accuracy, % (mean ± SD over 5 seeds)")
ax.set_title("Accuracy against CPU time (area: trainable parameters; grey: dominated)", fontsize=10)
ax.grid(alpha=0.3, which="both")
fig.savefig(HR / "frontier.png", dpi=150)
plt.show()
'''))
cells.append(md("options", "### Options"))
cells.append(nbf.v4.new_code_cell(r'''# Candidate packages: the package script (artifacts/headroom/candidate/train_candidate.py) retrained seed 0 of each
# candidate; its validation predictions must equal the five-seed runs above.
for cand, ref in (("B_half", "hr_half_s0"), ("C_half_w20", "hr_half_w20_s0")):
    p = HR / "runs" / f"cand_{cand}_student_s0.npz"
    if p.exists():
        a = np.load(p)["val_preds"]
        b = np.load(HR / "runs" / f"{ref}.npz")["val_preds"]
        print(f"candidate {cand}, seed 0: {int(np.sum(a == b)):,} of {len(a):,} validation predictions equal to {ref}; "
              f"accuracy {100 * np.mean(a == y_val):.2f}%")
'''))
cells.append(md("errors", "## Where the remaining errors are"))
cells.append(nbf.v4.new_code_cell(r'''ERR = json.loads((HR / "errors.json").read_text())
print("Errors by band (student seeds 0-4, then ensembles):")
display(pd.DataFrame(ERR["student_errors"] + [ERR["student5_ensemble_errors"], ERR["teacher10_ensemble_errors"]],
                     index=[f"student s{s}" for s in range(5)] + ["5-student ensemble", "10-teacher ensemble"]))
print("Clean-band images by how many of the 15 rehearsal models (5 students, 10 teachers) classify them correctly:",
      f"all 15: {ERR['clean_right_all_15']:,}; none: {ERR['clean_wrong_all_15']:,}; contested: {ERR['clean_contested_15']:,}")
print("Accuracy against line_ratio (validation):")
display(pd.DataFrame(ERR["acc_by_line_ratio"]).assign(student_mean=lambda d: (100 * d["student_mean"]).round(1),
                                                       teacher_ensemble=lambda d: (100 * d["teacher_ensemble"]).round(1)))
print("Clean-band recall by class (student mean over five seeds; ten-teacher ensemble):")
display((pd.DataFrame(ERR["clean_recall"]).T.assign(student_mean=lambda d: (100 * d["student_mean"]).round(1),
                                                     teacher_ensemble=lambda d: (100 * d["teacher_ensemble"]).round(1))))
if "teacher_ensemble_size_curve" in ERR:
    print("Teacher-ensemble accuracy against the number of averaged width-34 teachers (20 fixed-epoch teachers; mean ± SD over 30 random subsets):")
    display(pd.DataFrame(ERR["teacher_ensemble_size_curve"]).round(2))
FIT = json.loads((HR / "trainfit.json").read_text())
print("Fit of the base student (seed 0) on its own training images against validation, and the ten teachers' mean on the training images (%):")
display(pd.DataFrame({k: {"all": v["all"], "clean": v["clean"], "transition": v["transition"], "above tau": v["streak"],
                          **{f"clean recall {c}": r for c, r in v["clean_recall"].items()}} for k, v in FIT.items()}).T.mul(100).round(1))
'''))
cells.append(md("inventory", "## Inventory"))
cells.append(nbf.v4.new_code_cell(r'''# Everything tried, with its result (students paired against the base; teachers by pool).
inv = []
for k, r in sorted(ALL.items(), key=lambda kv: kv[0]):
    if k == "base":
        inv.append({"Item": "base (hr_base_s0)", "Change": "Reproduction of the rehearsal student seed 0 with this code path", "Seeds": 1,
                    "Paired diff (pp)": "+0.00 (4,502 of 4,502 predictions equal)", "Accuracy (%)": f"{r['acc_mean']:.2f}", "Verdict": "reproduced"})
        continue
    inv.append({"Item": k, "Change": HYP.get(k, ""), "Seeds": len(r["seeds"]), "Paired diff (pp)": f"{r['diff_mean']:+.2f} ± {r['diff_se']:.2f}" if r["n"] > 1 else f"{r['diff_mean']:+.2f}",
                "Accuracy (%)": f"{r['acc_mean']:.2f}", "Verdict": verdict(r)})
for label, change, result in [
    ("teacher_pool (seeds 10-19)", "Ten more rehearsal-recipe width-34 teachers, for the twenty-teacher pool", "individual 86.70 ± 0.19%, ensemble 87.23%; with the rehearsal ten 87.18%"),
    ("teacher_t150 (stage 4)", "Ten width-34 teachers, full 150-epoch schedule, EMA 0.997", "individual 86.39 ± 0.21%, ensemble 86.98% (rehearsal teachers 86.69%, 87.23%)"),
    ("timing session", "Interleaved CPU timing, 12 models, 21 rounds", "half-plane 0.543 and half-plane width 20 0.435 times the base's 0.0395 ms per image"),
    ("error analysis", "Errors by band, line_ratio bins, per-class clean recall, 15-model agreement", "only the clean band responds to ensembling; f/k near 90% recall in every model"),
    ("ensemble-size curve", "1 to 20 averaged teachers", "86.69% (1) to 87.18% (10 and 20): saturates"),
    ("training fit", "Base student on its own training images", "clean 98.3% (f 95.5%, k 95.1%), transition 55.3%, above tau 24.4%"),
    ("candidate checks", "Package script retrains seed 0 of candidates B and C", "predictions identical to the five-seed runs (see the Options cell)"),
]:
    inv.append({"Item": label, "Change": change, "Seeds": "", "Paired diff (pp)": "", "Accuracy (%)": result, "Verdict": "analysis"})
INV = pd.DataFrame(inv)
display(INV)
gpu = RUNS.groupby("stage")["wall_s"].sum() / 60.0
print("GPU wall minutes by stage:", {k: round(v, 1) for k, v in gpu.items()}, f"total {gpu.sum():.1f}")
'''))
cells.append(md("end", ""))

nb = nbf.v4.new_notebook()
nb["cells"] = [c for c in cells if not (c.cell_type == "markdown" and not c.source)]
nb["metadata"]["kernelspec"] = {"name": "dl-project1", "display_name": "Python 3.12 (dl-project1)", "language": "python"}
nbf.write(nb, ROOT / "notebooks" / "08_headroom.ipynb")
print("written notebooks/08_headroom.ipynb")
