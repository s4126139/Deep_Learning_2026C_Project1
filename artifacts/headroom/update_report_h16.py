"""Update REPORT.md for the batch-1 follow-up (H16 and H20): efficiency and frontier tables regenerated from the
second timing session, the Answer's efficiency paragraph, the Options text (B's row kept, H16 marked as the
pick), and the GPU-minutes line. Run after hr_options.py has rebuilt frontier.json.

    uv run python artifacts/headroom/update_report_h16.py
"""

import json
import re
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
rep = (HERE / "REPORT.md").read_text()
out = subprocess.run([sys.executable, str(HERE / "hr_tables.py")], capture_output=True, text=True, check=True).stdout
parts = re.split(r"^(Accuracy table|Efficiency table|Frontier)\s*$", out, flags=re.M)
tables = {parts[i]: parts[i + 1].strip() for i in range(1, len(parts), 2)}
F = {r["name"]: r for r in json.loads((HERE / "frontier.json").read_text())["rows"]}
TR = json.loads((HERE / "timing_rows.json").read_text())
T = TR["models"]
HC = json.loads((HERE / "candidate" / "H16" / "proofs.json").read_text())
sub, b, h16, h20, c = F["submission (w24, rehearsal)"], F["half"], F["h16"], F["h20"], F["half_w20"]


def pct(x):
    return f"{100 * (1 - x):.0f}%"


# Efficiency table and frontier table: replace the table bodies.
rep = re.sub(r"(## Efficiency table\n\n)\|.*?\n\n", lambda m: m.group(1) + tables["Efficiency table"] + "\n\n", rep, flags=re.S)
rep = re.sub(r"(## Options\n\n)\|.*?\n\n", lambda m: m.group(1) + tables["Frontier"] + "\n\n", rep, flags=re.S)

answer_eff = (
    "**Efficiency changes pass.** The autocorrelation map is point-symmetric, so rows 0 to 16 hold all of it. "
    f"Rows 1 to 16 (H16, the pick) drop only row 0, the lag -16 row, which is its own mirror: one of the 17 independent rows is "
    f"removed, and accuracy does not notice (86.74 ± 0.20%, paired +0.04 ± 0.06). H16 keeps the 79,737 parameters, cuts CPU time "
    f"per image by {pct(h16['cpu_ratio_to_base'])} in whole-split calls, and is not slower at batch 1 (ratio {T['H16']['b1_ratio_to_base']:.3f}). "
    f"Rows 0 to 16 (B) cut {pct(b['cpu_ratio_to_base'])} but are {100 * (T['B17']['b1_ratio_to_base'] - 1):.0f}% slower at batch 1: "
    "17 to 19 rows hit a slow convolution path on the CPU. Width 20 on rows 0 to 16 (C): 30% fewer parameters, −0.17 ± 0.08 points."
)
rep = re.sub(r"\*\*Two efficiency changes pass\.\*\*.*?\n\n", answer_eff + "\n\n", rep, flags=re.S)

opts = f"""Batch-1 check (one interleaved CPU session, 4,502 validation images, load {TR['loadavg_before'][0]:.2f} at start, GPU idle;
`timing_rows.json`): whole split at batch 1,024 and batch-1 median over 1,000 calls, as ratios to the base.

| Rows | Accuracy (5 seeds) | Paired diff | Whole split ms/img (ratio) | Batch 1 median / p90 ms (ratio) |
|---|---|---|---|---|
| 0 to 31 (submission) | {sub['acc_mean']:.2f} ± {sub['acc_sd']:.2f} | | {T['base']['whole_median_ms_per_img']:.4f} (1.000) | {T['base']['b1_p50_ms']:.3f} / {T['base']['b1_p90_ms']:.3f} (1.000) |
| 0 to 16 (B) | {b['acc_mean']:.2f} ± {b['acc_sd']:.2f} | {b['diff_vs_base']:+.2f} ± {b['diff_se']:.2f} | {T['B17']['whole_median_ms_per_img']:.4f} ({T['B17']['whole_ratio_to_base']:.3f}) | {T['B17']['b1_p50_ms']:.3f} / {T['B17']['b1_p90_ms']:.3f} ({T['B17']['b1_ratio_to_base']:.3f}) |
| 1 to 16 (H16, pick) | {h16['acc_mean']:.2f} ± {h16['acc_sd']:.2f} | {h16['diff_vs_base']:+.2f} ± {h16['diff_se']:.2f} | {T['H16']['whole_median_ms_per_img']:.4f} ({T['H16']['whole_ratio_to_base']:.3f}) | {T['H16']['b1_p50_ms']:.3f} / {T['H16']['b1_p90_ms']:.3f} ({T['H16']['b1_ratio_to_base']:.3f}) |
| 0 to 19 (H20) | {h20['acc_mean']:.2f} ± {h20['acc_sd']:.2f} | {h20['diff_vs_base']:+.2f} ± {h20['diff_se']:.2f} | {T['H20']['whole_median_ms_per_img']:.4f} ({T['H20']['whole_ratio_to_base']:.3f}) | {T['H20']['b1_p50_ms']:.3f} / {T['H20']['b1_p90_ms']:.3f} ({T['H20']['b1_ratio_to_base']:.3f}) |

The batch-1 excess sits in the two full-resolution stage-1 convolutions, which cost about twice as much at 17, 18, or 19
rows as at 15, 16, or 20 to 32 rows (`candidate/b1_stage_diag.json`, `candidate/b1_height_sweep.json`).

- **A. Most accurate: rows 1 to 16 (H16), tied with rows 0 to 16 (B).** B scores {b['acc_mean']:.2f}% and H16 {h16['acc_mean']:.2f}%, inside the band.
  Their whole-split times are equal within session noise (H16 / B {h16['cpu_ms'] / b['cpu_ms']:.2f} in the frontier session, which marks B
  dominated by a 3% margin; {T['H16']['whole_ratio_to_base'] / T['B17']['whole_ratio_to_base']:.2f} in the batch-1 session), and B is {100 * (T['B17']['b1_ratio_to_base'] - 1):.0f}% slower at batch 1, so H16 is preferred.
  Width 34 has the highest mean ({F['w34']['acc_mean']:.2f}%) but is dominated: inside the band of H16 for 2.0 times the parameters.
  The step 5 width-34 reference (87.14%) was early-stopped on validation.
- **B. Balanced: rows 1 to 16, H16 (the pick; `candidate/H16`).** {h16['diff_vs_base']:+.2f} ± {h16['diff_se']:.2f} points, parameters unchanged, CPU time
  {pct(h16['cpu_ratio_to_base'])} lower in whole-split calls and not slower at batch 1. It removes row 0 (lag -16, its own mirror), one of
  the 17 independent rows. Rows 0 to 16 (`candidate/B_half`) stay as the alternative that removes nothing; they lose at batch 1.
- **C. Most efficient within 0.5 points of A: rows 0 to 16, width 20** (`candidate/C_half_w20`): −0.17 ± 0.08 points,
  parameters −30% (55,649), CPU time {pct(c['cpu_ratio_to_base'])} lower. By the 0.25-point band it dominates H16 in the frontier
  table, but its 17-row maps take the batch-1 slow path that B shows (not timed at batch 1), which the dominance rule does not see.

Adopting H16: a weight-free crop of rows 1 to 16 after the coordinate channels in Cells 1 and 2 (`AddCoords2D` and the
teachers unchanged), about 21 GPU minutes of Cell 1, and report Sections 1, 4.2, 6, 8. The test evaluation (86.38%) would no
longer describe the submitted model, and a second is forbidden unless omp runs it once for the adopted candidate against
its `test_expectation.json`. Details and proofs: `candidate/H16/NOTE.md`.

**Recommendation.** If the submission changes, submit H16: it gives up nothing measurable ({h16['diff_vs_base']:+.2f} ± {h16['diff_se']:.2f} points)
for {pct(h16['cpu_ratio_to_base'])} less CPU time in whole-split calls and the same batch-1 latency; the accuracy difference is inside the seed noise,
the time difference is not. Keeping the submission remains defensible: H16 beats it only on time, and changing costs the
test-split estimate and a report revision on the deadline day."""
rep = re.sub(r"(\(within 3%\), and better on one\. Figure: `frontier.png`\.\n\n).*?(\n## GPU minutes)", lambda m: m.group(1) + opts + "\n" + m.group(2), rep, flags=re.S)
if "H16 and H20 screens" not in rep:
    rep = rep.replace("frontier widths, 19.7; candidate checks, 2.6;",
                      "frontier widths, 19.7; candidate checks, 2.6; H16 and H20 screens, 13.5;")
    rep = rep.replace("254 GPU minutes in 113 runs", "268 GPU minutes in 123 runs")
if "Candidate builds" not in rep:
    rep = rep.replace("Not run: deep mutual learning", "Candidate builds (Cell 1 twice each on training plus validation): B 41.5, C 40.2, H16 41.4 GPU minutes. Not run: deep mutual learning")
    rep = rep.replace("Candidates were not trained on training plus validation or version-checked.\n", "")
    rep = rep.replace("\nCandidates were not trained on training plus validation or version-checked.", "")
(HERE / "REPORT.md").write_text(rep)
print(rep[:200])
