# Candidate C: half-plane input, width 20

**What it is.** Candidate B (the student sees only rows 0 to 16 of the point-symmetric autocorrelation
map) with the student's stage widths reduced from 24, 48, 96 to 20, 40, 80. The ten width-34 teachers are
unchanged.

**Rehearsal numbers** (training split only, fixed 100 epochs, final EMA weights, validation CPU float32,
seeds 0 to 4; runs `hr_half_w20_s0..4`):

| | Submission rehearsal | Candidate C | Difference |
|---|---|---|---|
| Validation accuracy | 86.69 ± 0.18% | 86.52 ± 0.11% | −0.17 ± 0.08 points (paired SE) |
| Clean / transition / above tau | 95.33 / 53.72 / 13.28% | 95.10 / 53.94 / 13.19% | |
| Trainable parameters | 79,737 | 55,649 | −30.2% |
| FLOPs per image | 33,753,848 | 12,135,192 | −64.0% |
| CPU ms per image, batch 1,024 (one interleaved session, 21 rounds) | 0.0395 [IQR 0.0025] | 0.0173 [IQR 0.0016] | −56.5% (median ratio 0.435) |
| Student GPU minutes (rehearsal) | 2.28 | 1.24 | |

Per-seed paired differences: −0.47, −0.16, −0.04, −0.07, −0.13 points. The loss is about two standard
errors, so probably real but small; it stays inside the 0.25-point band of the efficiency rule.

**Reproduce:** `env -u LD_LIBRARY_PATH uv run --env-file .env python artifacts/headroom/candidate/train_candidate.py artifacts/headroom/candidate/C_half_w20 0`
(seed 0 checked against `hr_half_w20_s0`).

**What would change if adopted (omp decides; nothing has been touched).**

- *Cell 1 and Cell 2.* As candidate B (the `HalfPlaneCrop` layer and the height-aware `AddCoords2D`),
  and the student is built with `width=20` (Cell 2's `build_network`: channels 20, 40, 80; name
  `coordconv_w20`).
- *Retraining.* As candidate B: about 22 GPU minutes for Cell 1, and the step 7 cross-version checks again.
- *Report numbers that change.* Everything listed for B, plus the parameter count everywhere it is quoted
  (79,737 becomes 55,649), the per-layer parameter table of Section 4.2, and the width discussion of
  Section 6 (width 20 was screened in step 5 and set aside there for accuracy).
- *The test split.* As for B: the new model could not be evaluated on the test split without a second use
  of it.
