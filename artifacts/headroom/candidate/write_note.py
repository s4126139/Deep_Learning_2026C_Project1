"""Write <candidate dir>/NOTE.md from proofs.json, the five-seed rehearsal numbers, and the notebook diff.

    uv run python artifacts/headroom/candidate/write_note.py B_half
"""

import difflib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
name = sys.argv[1]
CD = ROOT / "artifacts" / "headroom" / "candidate" / name
P = json.loads((CD / "proofs.json").read_text())
E = json.loads((CD / "test_expectation.json").read_text())
width = 20 if name == "C_half_w20" else 24
H16 = name == "H16"


def code_cells(nb):
    return ["".join(c["source"]) for c in json.loads(nb.read_text())["cells"] if c["cell_type"] == "code"]


sub, cand = code_cells(ROOT / "s4126139_project1_reduced_notebook.ipynb"), code_cells(CD / "s4126139_project1_reduced_notebook.ipynb")
diff_rows = []
for i in range(3):
    d = [l for l in difflib.unified_diff(sub[i].splitlines(), cand[i].splitlines(), lineterm="", n=0) if l[:1] in "+-" and l[:3] not in ("+++", "---")]
    diff_rows.append((i + 1, sum(l.startswith("+") for l in d), sum(l.startswith("-") for l in d)))
M = P["model"]
L = []
L.append(f"# Candidate {'H16: rows 1 to 16' if H16 else name[0] + ': half-plane input'}, width {width} (complete candidate submission)\n")
L.append("Nothing in the submission, `report/`, or `PROGRESS.md` was touched; the test split was never read, predicted, or "
         "evaluated. omp evaluates it once, and only if the student adopts this candidate.\n")
L.append("## What it is\n")
if H16:
    L.append("The submitted pipeline with one change in the student only: after the Normalization and the coordinate channels, a "
             "weight-free `HalfPlaneCrop` keeps rows 1 to 16 of the 32 x 32 autocorrelation map and of its coordinates (16 x 32). "
             "The ten width-34 teachers, the targets, the schedule, the seeds, and the split asserts are unchanged; `AddCoords2D` is "
             "unchanged from the submission.\n")
    L.append("**What it removes.** The map is point-symmetric for any real input (`../B_half/sym_check.json`): rows 17 to 31 repeat "
             "rows 15 to 1, so rows 0 to 16 are the 17 independent rows. Rows 1 to 16 drop row 0, the lag -16 row, which is its own "
             "mirror: one of the 17 independent rows is removed. Accuracy does not notice: the paired difference to the base over five "
             "seeds is +0.04 ± 0.06 points (per seed +0.13, +0.13, -0.11, +0.16, -0.09). It was chosen over B (rows 0 to 16) because "
             "17 to 19 rows take a slow convolution path at batch 1 on the CPU (B is 24% slower than the submission there), while 16 "
             "rows are not (ratio 0.996); see `../b1_stage_diag.json` and `../b1_height_sweep.json`.\n")
else:
    L.append(f"The submitted pipeline with one change in the student only: after `SpectralInverse2D` the 32 x 32 autocorrelation map "
             f"is cut to rows 0 to 16 (17 x 32) by a weight-free `HalfPlaneCrop`, and the coordinate channels are cut to the same rows. "
             + ("The student's stage widths are 20, 40, 80 instead of 24, 48, 96. " if width == 20 else "")
             + "The ten width-34 teachers, the targets, the schedule, the seeds, and the split asserts are unchanged.\n")
    L.append("**Why nothing is lost, for any input (omp's fact, checked).** The real part of the DFT of a real array is even, "
             "so the map a returned by `SpectralInverse2D` satisfies a[y, x] = a[(32 - y) % 32, (32 - x) % 32] for every real input, "
             "symmetric or not; rows 17 to 31 repeat rows 15 to 1. `" + ("sym_check.json" if width == 24 else "../B_half/sym_check.json") + "` applies the candidate's layer to 4,000 random "
             "inputs that are not point-symmetric (uniform, normal with negative values, sparse spikes, centre pixel 1): the output "
             "asymmetry is 0.0 in float32 and the full map rebuilt from rows 0 to 16 matches exactly (maximum error 0.0).\n")
sys.path.insert(0, str(ROOT / "artifacts" / "headroom"))
import hr_summary as S  # noqa: E402

yv, bm = S.load_val()
SUMM = {x["variant"]: x for x in S.summarise(yv, bm)}
base = S.base_correct(yv)
bacc = [100.0 * v.mean() for v in base.values()]
import numpy as np  # noqa: E402

key = {"B_half": "half", "C_half_w20": "half_w20", "H16": "h16"}[name]
r = SUMM[key]
TR = json.loads((ROOT / "artifacts" / "headroom" / "timing_rows.json").read_text())["models"]
L.append("## Rehearsal (training split, validation, five seeds; from the headroom exploration)\n")
L.append("| | Submission rehearsal | This candidate |\n|---|---|---|")
L.append(f"| Validation accuracy | {np.mean(bacc):.2f} ± {np.std(bacc, ddof=1):.2f}% | {r['acc_mean']:.2f} ± {r['acc_sd']:.2f}% (paired {r['diff_mean']:+.2f} ± {r['diff_se']:.2f} points) |")
L.append(f"| Clean / transition / above-tau accuracy | 95.33 / 53.72 / 13.28% | {r['clean']:.2f} / {r['transition']:.2f} / {r['streak']:.2f}% |")
L.append(f"| Trainable parameters | 79,737 | {r['params']:,} |")
L.append(f"| FLOPs per image | 33,753,848 | {r['flops']:,} |")
tkey = {"half": "B17", "h16": "H16"}.get(key)
if tkey:
    t = TR[tkey]
    L.append(f"| CPU, headroom session (4,502 validation images): whole split ms/img; batch 1 median | {TR['base']['whole_median_ms_per_img']:.4f}; {TR['base']['b1_p50_ms']:.3f} ms | "
             f"{t['whole_median_ms_per_img']:.4f} (ratio {t['whole_ratio_to_base']:.3f}); {t['b1_p50_ms']:.3f} ms (ratio {t['b1_ratio_to_base']:.3f}) |")
L.append("")
L.append("## Files\n")
L.append(f"- `s4126139_project1_reduced_notebook.ipynb`: the submitted reduced notebook with the change (three code cells, "
         f"Markdown cells and Cell 3 byte-identical, no outputs). Lines added / removed against the submitted notebook: "
         + "; ".join(f"Cell {c}: +{a} / -{r}" for c, a, r in diff_rows) + " (a changed line counts once on each side). "
         "Generated by `../make_candidate_nb.py` with exact, asserted string edits.")
L.append(f"- `s4126139_project1_model.keras` (untracked and NOT git-ignored: the root rule `!s4126139_project1_model.keras` un-ignores this name, so never `git add -A`): SHA-256 `{M['sha256']}`, {M['bytes']:,} bytes, "
         f"{M['trainable_params']:,} trainable and {M['total_params']:,} total parameters, {M['flops_per_image']:,} FLOPs per image; "
         f"Cell 1 on the GPU took {M['cell1_wall_min_gpu_run1']:.1f} minutes (ten teachers and the student on 25,498 images)."
         + (" The FLOPs are 1,024 above the rehearsal variant's because the Normalization and coordinates run on all 32 rows before the crop." if H16 else ""))
L.append(f"- `test_expectation.json` (committed before the model existed): {E['centre_pct']}% "
         f"[{E['interval_95_pct'][0]}%, {E['interval_95_pct'][1]}%] on the test split, from the five-seed rehearsal "
         f"{E['derivation']['rehearsal_cpu_fp32_mean_pct']:.2f}% plus 0.3 points for 21% more training images.")
_extra = [f for f in ("sym_check.json", "timing_cpu.json", "timing_gpu.json") if (CD / f).exists()]
L.append("- `proofs.json`: every proof below with its numbers" + (("; " + ", ".join(f"`{f}`" for f in _extra)) if _extra else
         " (for this candidate the brief asked for proofs b, c, and d; timing and the version matrix were done for B only)") + ".\n")
L.append("## Proofs\n")
for k, title in (("a_teachers_equal_submitted", "a. Teachers equal the submitted Cell 1's"), ("b_second_run_bit_for_bit", "b. Second fresh run, bit for bit"),
                 ("c_cell2_loading", "c. Cell 2 loading (fresh CPU process)"), ("d_fitted_images", "d. Fitted images and agreement"),
                 ("e_timing_cpu", "e. Timing, CPU"), ("e_timing_gpu", "e. Timing, GPU"), ("f_versions", "f. Versions")):
    if k in P:
        L.append(f"- **{title}:** {P[k]['verdict']}")
L.append("")
if "d_fitted_images" in P:
    d = P["d_fitted_images"]
    L.append("Accuracy on the 25,498 images the model was trained on (a fit check, not a test estimate):\n")
    L.append("| Band | Images | Candidate | Submitted |\n|---|---|---|---|")
    for b, lab in (("clean", "clean"), ("transition", "transition"), ("streak", "above tau")):
        L.append(f"| {lab} | {d[f'{b}_n']:,} | {100 * d[f'{b}_accuracy']:.2f}% | {100 * d[f'{b}_submitted_accuracy']:.2f}% |")
    L.append(f"| all | {d['n']:,} | {100 * d['accuracy']:.2f}% | {100 * d['submitted_accuracy']:.2f}% |\n")
if "e_timing_cpu" in P:
    L.append("## Timing (one interleaved session per device; Cell 2 `predict_fn`, batch 1,024, no XLA)\n")
    L.append("| Device | Model | First call, 4,502 images (ms) | Whole split, 25,498 (ms/img [IQR]) | Whole split, 4,502 (ms/img [IQR]) | Batch 1 median / p90 (ms) |\n|---|---|---|---|---|---|")
    for dev in ("cpu", "gpu"):
        t = P.get(f"e_timing_{dev}")
        if not t:
            continue
        for m in ("submitted", "candidate"):
            r = t[m]
            L.append(f"| {dev.upper()} | {m} | {r['first_call_ms_4502']:.0f} | {r['whole_fitted_25498']['median_ms_per_img']:.4f} [{r['whole_fitted_25498']['iqr_ms_per_img']:.4f}] | "
                     f"{r['whole_first_4502']['median_ms_per_img']:.4f} [{r['whole_first_4502']['iqr_ms_per_img']:.4f}] | {r['batch1_p50_ms']:.3f} / {r['batch1_p90_ms']:.3f} |")
    for dev in ("cpu", "gpu"):
        t = P.get(f"e_timing_{dev}")
        if t:
            L.append(f"\n{dev.upper()}: candidate / submitted median ratio {t['candidate']['whole_fitted_25498']['ratio_to_submitted_median']:.3f} on 25,498 images and "
                     f"{t['candidate']['whole_first_4502']['ratio_to_submitted_median']:.3f} on 4,502; one-minute load average {t['loadavg_before'][0]:.2f} before, "
                     f"{t['loadavg_after'][0]:.2f} after (the session's own threads); TensorFlow {t['versions']['tensorflow']}.")
    tc = P["e_timing_cpu"]
    b1c, b1s = tc["candidate"]["batch1_p50_ms"], tc["submitted"]["batch1_p50_ms"]
    b1_text = (f"At batch 1 on the CPU the candidate is slower (median {b1c:.3f} against {b1s:.3f} ms): the two stage-1 convolutions take a "
               "slow path at 17 to 19 rows (`../b1_stage_diag.json`, `../b1_height_sweep.json`)" if b1c > 1.03 * b1s else
               f"At batch 1 on the CPU the candidate is not slower (median {b1c:.3f} against {b1s:.3f} ms; 90th percentile "
               f"{tc['candidate']['batch1_p90_ms']:.3f} against {tc['submitted']['batch1_p90_ms']:.3f} ms)")
    L.append(f"\nThe CPU session started on a quiet machine (one-minute load {tc['loadavg_before'][0]:.2f}, GPU idle); the GPU session "
             "followed it directly. In each session the submitted model is called first, so its first call also pays the one-off "
             "start-up (on the GPU, CUDA and cuDNN initialisation); the first-call column is not a like-for-like comparison. "
             f"{b1_text}; the whole-split calls `predict_fn` makes are "
             f"{100 * (1 - tc['candidate']['whole_fitted_25498']['ratio_to_submitted_median']):.0f}% faster. "
             "TensorFlow warned that AutoGraph could not read the source of `_forward_probs` (the cell code runs from a string in "
             "this script); that function is a single model call, so conversion would not change it.\n")
if "f_versions" in P:
    L.append("## Versions (Cell 2 then `predict_fn` on the 25,498 fitted images, CPU; Cell 1 smoke: one teacher and one student, one epoch, 256 images)\n")
    L.append("| Environment | Python | TensorFlow | Keras | NumPy | Cell 2 load path | Predictions equal to project env | Max probability difference | Cell 1 smoke |\n|---|---|---|---|---|---|---|---|---|")
    for r in P["f_versions"]["rows"]:
        L.append(f"| {r['env']} | {r['python']} | {r['tensorflow']} | {r['keras']} | {r['numpy']} | {r['load_path']} | {r['pred_equal_vs_project']:,} / {r['n']:,} | "
                 f"{r['max_prob_diff_vs_project']:.1e} | {'passed' if r['cell1_smoke_passed'] else 'FAILED: ' + r['cell1_smoke_error']} |")
    L.append("\nThe temporary environments were created with uv under /tmp/compatB and deleted afterwards; the project environment was not changed.\n")
L.append("## For a marker-facing description\n")
if H16:
    L.append(f"Input 32 x 32 x 1 spectrum; `SpectralInverse2D` (fixed: undo the log compression with expm1(6x), zero the centre pixel, inverse FFT, "
             f"unit RMS) gives the 32 x 32 autocorrelation map; a Normalization adapted on rows 1 to 16 of the training maps and three coordinate "
             f"channels (u, v, r) give 32 x 32 x 4; `HalfPlaneCrop` keeps rows 1 to 16 (16 x 32 x 4): lags 15 to 0, i.e. the 17 independent rows "
             f"of the point-symmetric map without row 0 (lag -16). {M['trainable_params']:,} trainable parameters (unchanged from the submission), "
             f"{M['flops_per_image']:,} FLOPs per image (submission: 33,753,848). Every pooling window is full (16 to 8 to 4 rows).\n")
else:
    L.append(f"Input 32 x 32 x 1 spectrum; `SpectralInverse2D` (fixed: undo the log compression with expm1(6x), zero the centre pixel, inverse FFT, "
             f"unit RMS) gives the 32 x 32 autocorrelation map; `HalfPlaneCrop` keeps rows 0 to 16 (17 x 32), which hold every lag because the map is "
             f"point-symmetric; a Normalization adapted on the training images and three coordinate channels (u, v, r) give 17 x 32 x 4. "
             f"{M['trainable_params']:,} trainable parameters ({'unchanged from the submission' if width == 24 else 'against 79,737 in the submission'}), "
             f"{M['flops_per_image']:,} FLOPs per image (submission: 33,753,848). The first 2 x 2 pooling maps 17 rows to 8, so the last row "
             f"(lag 0) reaches the later stages through the 3 x 3 convolutions at row 15 rather than through its own pooling window.\n")
L.append("| Layer | Output shape | Trainable parameters |\n|---|---|---|")
pcount = {r[0]: r for r in P.get("layer_params", [])}
for lname, cls, shape in P["layer_output_shapes"]:
    L.append(f"| {lname} ({cls}) | {' x '.join(str(s) for s in shape[1:])} | {pcount[lname][1]:,} |" if lname in pcount else f"| {lname} ({cls}) | {' x '.join(str(s) for s in shape[1:])} | |")
L.append("")
L.append("## What adoption requires (omp decides)\n")
L.append("- Replace the three root submission files with this notebook, this model file, and a rebuilt report; Cell 3 is unchanged.")
L.append("- Report: Section 1 (efficiency summary), Section 4.2 (input after the crop, the architecture figure and its layer images, FLOPs), "
         "Section 6 (the half-plane screen and its five seeds), Section 8 (CPU and GPU times, Cell 1 cost, the version table)"
         + (", and the parameter count everywhere it is quoted" if width == 20 else "") + ".")
L.append("- The test split: Section 7's 86.38% was measured once on the current model. If this candidate is adopted, omp evaluates "
         "the test split once for it against `test_expectation.json`"
         + (" with `eval_test_once.py --adopted-by-student`" if (CD / "eval_test_once.py").exists() else "")
         + ", or the report states that the submitted model's test accuracy is not measured.\n")
if H16 and (CD / "val_robustness.json").exists():
    L.append("## Follow-up records for the report (omp's brief, 9/12)\n")
    R = json.loads((CD / "val_robustness.json").read_text())
    L.append("**Validation robustness** (`val_robustness.json`, `val_robustness.py`; the five H16 rehearsal students, 4,502 validation "
             "images, CPU float32, the step 6 perturbations; Gaussian noise drawn once per SD from default_rng(3007) and shared by the students):\n")
    L.append("| Perturbation | Mean accuracy (%) | Change (points, mean ± SD over students) | Clean-band change (points) |\n|---|---|---|---|")
    for r in R["rows"]:
        L.append(f"| {r['description']} | {r['overall_mean_pct']:.2f} | {r['delta_overall_pp']:+.2f} ± {r['delta_overall_sd_pp']:.2f} | {r['delta_clean_pp']:+.2f} |")
    L.append("")
    if (CD / "history_summary.json").exists():
        HS = json.loads((CD / "history_summary.json").read_text())
        h, s = HS["H16"], HS["submitted_pipeline"]
        L.append("**Per-epoch histories** (`history_summary.json`; keys history_val_accuracy, history_val_clean_acc, history_train_clean_acc, "
                 "history_train_tau_acc, history_val_tau_acc in `artifacts/headroom/runs/hr_h16_s0..4.npz`, added by `../../hr_h16_hist.py`, "
                 "which retrained the five students with the step 5 diagnostics and asserted that each reproduced its saved run exactly):\n")
        L.append("| Five students | Mean validation accuracy, epochs 91 to 100 (%) | Span (points) | Epoch 100: train above tau (%) | Epoch 100: validation clean (%) |\n|---|---|---|---|---|")
        for lab, r in (("H16", h), ("Submitted pipeline (Figure 9)", s)):
            L.append(f"| {lab} | {r['val_acc_mean_last10_min_pct']:.2f} to {r['val_acc_mean_last10_max_pct']:.2f} | {r['val_acc_mean_last10_span_pp']:.2f} | "
                     f"{r['train_tau_acc_mean_epoch100_pct']:.1f} ± {r['train_tau_acc_sd_epoch100_pp']:.1f} | {r['val_clean_acc_mean_epoch100_pct']:.2f} |")
        L.append("")
    if (CD / "efficiency.json").exists():
        L.append("**Efficiency record:** `efficiency.json` (format of `artifacts/step6_efficiency.json`, from the timing sessions above; "
                 "built by `make_efficiency.py`).\n")
    if (CD / "eval_test_once.py").exists():
        L.append("**Test evaluation, prepared and not run:** `eval_test_once.py` mirrors step 6's single CPU float32 evaluation through the root "
                 "notebook's Cell 2 and writes `artifacts/step8_test_eval.json` and `artifacts/runs/step8_test_preds.npz` in step 6's formats. It refuses "
                 "to run without `--adopted-by-student`, refuses to overwrite either output, refuses a root model that is not this candidate, and "
                 "prints the SHA-256. `--dry-run-train` runs the same code on the 20,996 training images and writes only under /tmp.\n")
    if (CD / "proof_cpu_cell1.json").exists():
        C = json.loads((CD / "proof_cpu_cell1.json").read_text())
        L.append(f"**Cell 1 on the CPU** (`proof_cpu_cell1.json`, `cpu_cell1_cell3.py`): the root notebook's Cell 1 in a fresh process with the GPU "
                 f"hidden took {C['cell1_wall_min']:.1f} minutes ({C['trainable_params']:,} trainable and {C['total_params']:,} total parameters); its model "
                 f"agrees with the GPU-trained candidate on {C['agreement_with_gpu_trained_candidate']:,} of the {C['n_fitted']:,} fitted images "
                 f"(largest probability difference {C['max_prob_diff_vs_gpu_trained_candidate']:.2g}). Cell 3 then ran on a temporary "
                 f"instructor_dataset.npz holding only those fitted images (deleted afterwards) and printed:\n")
        L.append("```\n" + C["cell3_stdout"] + "\n```\n")
        L.append("CPU and GPU kernels round differently, so the CPU-trained network is another network of the same recipe, not a bit copy "
                 f"(the ten-teacher probabilities differ by up to {C['teacher_probs_max_diff_vs_gpu_run']:.2f}); on the fitted images it scores "
                 "90.55% against the GPU-trained candidate's 90.61%. The first 18 minutes shared the processor with the five history retrains "
                 "on the GPU, so the wall time is an upper bound for an idle machine, and Cell 3's time is not a timing of record.\n")
(CD / "NOTE.md").write_text("\n".join(L) + "\n")
print("\n".join(L))
