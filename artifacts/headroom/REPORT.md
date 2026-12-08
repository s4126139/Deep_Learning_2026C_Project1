# Headroom exploration: report (8 to 9 December)

Validation split only; the test split was never read, predicted, or used. Every run is the fixed-epoch
rehearsal of the submitted pipeline on the training split; retrained base seed 0 reproduces the saved
rehearsal on 4,502 of 4,502 predictions.

## Answer

**No accuracy change passes the rule.** Of 30 student variants and two new teacher pools (113 runs), no
zero-cost change gains more than 0.25 points (best: EMA 0.997, −0.00 ± 0.01). The best five-seed mean,
width 34 (86.85 ± 0.09%, +0.16 ± 0.07), doubles the parameters and needed +0.5.

**Efficiency changes pass.** The autocorrelation map is point-symmetric, so rows 0 to 16 hold all of it. Rows 1 to 16 (H16, the pick) drop only row 0, the lag -16 row, which is its own mirror: one of the 17 independent rows is removed, and accuracy does not notice (86.74 ± 0.20%, paired +0.04 ± 0.06). H16 keeps the 79,737 parameters, cuts CPU time per image by 47% in whole-split calls, and is not slower at batch 1 (ratio 0.996). Rows 0 to 16 (B) cut 45% but are 24% slower at batch 1: 17 to 19 rows hit a slow convolution path on the CPU. Width 20 on rows 0 to 16 (C): 30% fewer parameters, −0.17 ± 0.08 points.

**Why accuracy cannot rise:** averaging 10 or 20 teachers saturates at 87.2%, 0.5 points above the
base, and that gain sits entirely in the clean band; 88 to 89% is out of reach on this split.

## Accuracy table

Paired difference: variant minus base on the same seed, ± SE. Base: 86.69 ± 0.18%; bands 95.33 / 53.72 /
13.28%.

| Variant | Seeds | Accuracy (%) | Paired diff (pp) | Clean / transition / above tau (%) | Parameters | FLOPs | CPU ms/img | Verdict |
|---|---|---|---|---|---|---|---|---|
| w34 | 5 | 86.85 ± 0.09 | +0.16 ± 0.07 | 95.47 / 53.94 / 13.53 | 158,857 | 66,614,728 | 0.0735 | fails (needs > 0.5) |
| w28 | 5 | 86.80 ± 0.14 | +0.11 ± 0.11 | 95.38 / 54.37 / 13.19 | 108,145 | 45,571,096 | 0.0527 | fails (needs > 0.5) |
| ema997 | 5 | 86.69 ± 0.17 | -0.00 ± 0.01 | 95.35 / 53.63 / 13.11 | 79,737 | 33,753,848 | 0.0395 | fails (needs > 0.25) |
| pool20 | 5 | 86.69 ± 0.17 | -0.01 ± 0.08 | 95.21 / 54.24 / 13.95 | 79,737 | 33,753,848 | 0.0395 | fails (needs > 0.25) |
| combo3 | 5 | 86.68 ± 0.07 | -0.02 ± 0.09 | 95.29 / 54.19 / 12.61 | 108,145 | 45,571,096 | 0.0527 | fails (needs > 0.5) |
| signedlog | 5 | 86.63 ± 0.20 | -0.07 ± 0.12 | 95.27 / 53.85 / 12.77 | 79,953 | 34,199,289 | 0.0414 | fails (needs > 0.5) |
| st_t150 | 5 | 86.47 ± 0.22 | -0.22 ± 0.13 | 95.11 / 54.06 / 11.93 | 79,737 | 33,753,848 | 0.0395 | fails (needs > 0.25) |
| multik | 2 | 86.77 ± 0.11 | -0.01 ± 0.23 | 95.34 / 54.19 / 13.66 | 80,169 | 34,657,020 | 0.0415 | stopped at two seeds |
| a07 | 2 | 86.75 ± 0.17 | -0.03 ± 0.28 | 95.26 / 54.84 / 13.24 | 79,737 | 33,753,848 | 0.0395 | stopped at two seeds |
| fm | 2 | 86.69 ± 0.03 | -0.09 ± 0.18 | 95.46 / 54.52 / 9.66 | 79,737 | 33,753,848 | 0.0395 | stopped at two seeds |
| T1 | 2 | 86.64 ± 0.05 | -0.14 ± 0.12 | 95.21 / 53.98 / 13.66 | 79,737 | 33,753,848 | 0.0395 | stopped at two seeds |
| ep150 | 2 | 86.63 ± 0.06 | -0.16 ± 0.11 | 95.20 / 54.62 / 12.39 | 79,737 | 33,753,848 | 0.0395 | stopped at two seeds |
| rep | 2 | 86.63 ± 0.03 | -0.16 ± 0.18 | 95.25 / 53.76 / 13.24 | 79,737 | 33,753,848 | 0.0395 | stopped at two seeds |
| mix0 | 2 | 86.62 ± 0.11 | -0.17 ± 0.23 | 95.30 / 53.98 / 11.76 | 79,737 | 33,753,848 | 0.0395 | stopped at two seeds |
| T3 | 2 | 86.56 ± 0.00 | -0.22 ± 0.16 | 95.09 / 53.98 / 14.08 | 79,737 | 33,753,848 | 0.0395 | stopped at two seeds |
| mix04 | 2 | 86.55 ± 0.17 | -0.23 ± 0.28 | 95.21 / 54.09 / 11.76 | 79,737 | 33,753,848 | 0.0395 | stopped at two seeds |
| silu | 2 | 86.52 ± 0.28 | -0.27 ± 0.04 | 95.03 / 54.30 / 13.66 | 79,737 | 33,913,592 | 0.0524 | stopped at two seeds |
| bandalpha | 2 | 86.51 ± 0.08 | -0.28 ± 0.10 | 95.14 / 53.12 / 13.87 | 79,737 | 33,753,848 | 0.0395 | stopped at two seeds |
| sam05 | 2 | 86.48 ± 0.02 | -0.30 ± 0.17 | 94.99 / 53.12 / 15.97 | 79,737 | 33,753,848 | 0.0395 | stopped at two seeds |
| a10 | 2 | 86.44 ± 0.24 | -0.34 ± 0.32 | 94.91 / 54.95 / 12.82 | 79,737 | 33,753,848 | 0.0395 | stopped at two seeds |
| k5 | 2 | 86.43 ± 0.03 | -0.36 ± 0.13 | 95.05 / 53.76 / 12.61 | 79,737 | 33,753,848 | 0.0395 | stopped at two seeds |
| symcoords | 2 | 86.42 ± 0.08 | -0.37 ± 0.21 | 95.25 / 53.66 / 9.45 | 79,737 | 33,753,848 | 0.0395 | stopped at two seeds |
| dropstreak | 2 | 86.33 ± 0.20 | -0.46 ± 0.01 | 95.10 / 53.23 / 10.92 | 79,737 | 33,753,848 | 0.0395 | stopped at two seeds |

## Efficiency table

| Variant | Seeds | Accuracy (%) | Paired diff (pp) | Clean / transition / above tau (%) | Parameters | FLOPs | CPU ms/img | Verdict |
|---|---|---|---|---|---|---|---|---|
| half | 5 | 86.78 ± 0.28 | +0.09 ± 0.17 | 95.29 / 54.88 / 13.36 | 79,737 | 17,270,072 | 0.0211 | passes (efficiency) |
| h20 | 5 | 86.74 ± 0.15 | +0.04 ± 0.10 | 95.19 / 54.80 / 14.20 | 79,737 | 21,099,512 | 0.0254 | passes (efficiency) |
| h16 | 5 | 86.74 ± 0.20 | +0.04 ± 0.06 | 95.23 / 54.92 / 13.36 | 79,737 | 16,881,400 | 0.0204 | passes (efficiency) |
| half_w20 | 5 | 86.52 ± 0.11 | -0.17 ± 0.08 | 95.10 / 53.94 / 13.19 | 55,649 | 12,135,192 | 0.0176 | passes (efficiency) |
| w20 | 5 | 86.46 ± 0.22 | -0.24 ± 0.17 | 95.04 / 53.68 / 13.61 | 55,649 | 23,706,072 | 0.0319 | passes (efficiency) |
| l1221 | 2 | 86.44 ± 0.14 | -0.34 ± 0.06 | 95.05 / 54.09 / 12.18 | 74,529 | 23,112,440 | 0.0288 | stopped at two seeds |
| s1half | 2 | 86.36 ± 0.31 | -0.42 ± 0.07 | 95.00 / 54.09 / 11.55 | 70,209 | 22,215,416 | 0.0283 | stopped at two seeds |
| crop24 | 2 | 86.14 ± 0.00 | -0.64 ± 0.16 | 94.72 / 53.98 / 11.97 | 79,737 | 18,990,456 | n/a | stopped at two seeds |
| crop20 | 2 | 85.03 ± 0.06 | -1.75 ± 0.20 | 93.43 / 53.23 / 13.03 | 79,737 | 13,190,552 | n/a | stopped at two seeds |

## Where the remaining errors are

The base averages 599 errors: 177 clean (of 3,799), 215 transition (of 465), 206 above tau (of 238).

- **Above tau** labels are at chance (omp: 10.0 to 13.3% against 11.1%); every model here scores 8.8 to
  16.4%.
- **Transition** accuracy falls with `line_ratio` from 83% (2.2 to 2.3) to 24% (2.5 to 2.6), equally for
  student and ten-teacher ensemble; averaging removes 2 of 215 errors.
- **Clean** is the only band where models differ: ten teachers remove 18 of 177 errors, twenty 21; 84
  clean images are wrong for all 15 rehearsal models. f and k stay near 90% recall even in the ensemble,
  and the student fits them on its own training images to only 95% (other classes 99%): the f/k overlap
  is in the data.
- **Averaging** 1, 2, 5, 10, 20 teachers gives 86.69, 86.95, 87.12, 87.18, 87.18%: the family's ceiling.

## Why each family of levers leaves them

- **Distillation targets** (alpha, T, 20 teachers, function matching): −0.34 to −0.01. The student
  already equals one teacher (86.69%), and better targets add nothing: twenty teachers' ensemble equals
  ten's. Stage 4's teachers (150 epochs, EMA 0.997) are worse (86.39% on average, ensemble 86.98%); their
  students lose 0.22 ± 0.13.
- **Label noise** (dropping above-tau images; alpha 1.0 above `transition_low`): −0.46, −0.28; the 2.6 to
  2.8 range holds a little signal.
- **Optimisation** (EMA 0.997, 150 epochs, SAM, RepVGG branches, mixup 0 or 0.4): −0.30 to 0.00. The
  schedule has converged (0.05 points over its last ten epochs).
- **Input** (k = 5, three k channels, signed log, point-symmetric coordinates): −0.37 to −0.01.
- **Capacity** (width 28, 34; SiLU): at most +0.16, inside the 0.25 band.
- **Efficiency:** crops lose (24 x 24: −0.64; 20 x 20: −1.75) because outer lags carry class
  information; the half-plane keeps every lag. A thinner first stage costs 0.34 to 0.42.

Two-seed screens read about 0.1 points low: base seed 0 is its best seed (86.94%), and a changed
variant's trajectory no longer tracks the base's.

## Options

| Configuration | Accuracy (%) | Clean (%) | Parameters | FLOPs | CPU ms/img [IQR] | Cell 1: networks, GPU min | Dominated |
|---|---|---|---|---|---|---|---|
| submission (w24, rehearsal) | 86.69 ± 0.18 | 95.33 | 79,737 | 33,753,848 | 0.0382 [0.0011] | 11, 23.6 | yes (half) |
| w34 | 86.85 ± 0.09 | 95.47 | 158,857 | 66,614,728 | 0.0708 [0.0033] | 11, 24.1 | yes (submission (w24, rehearsal)) |
| w28 | 86.80 ± 0.14 | 95.38 | 108,145 | 45,571,096 | 0.0523 [0.0019] | 11, 23.4 | yes (submission (w24, rehearsal)) |
| half | 86.78 ± 0.28 | 95.29 | 79,737 | 17,270,072 | 0.0211 [0.0010] | 11, 23.0 | yes (h16) |
| h20 | 86.74 ± 0.15 | 95.19 | 79,737 | 21,099,512 | 0.0254 [0.0006] | 11, 22.8 | yes (half) |
| h16 | 86.74 ± 0.20 | 95.23 | 79,737 | 16,881,400 | 0.0204 [0.0008] | 11, 22.6 | yes (half_w20) |
| ema997 | 86.69 ± 0.17 | 95.35 | 79,737 | 33,753,848 | 0.0382 [0.0011] | 11, 23.4 | yes (half) |
| pool20 | 86.69 ± 0.17 | 95.21 | 79,737 | 33,753,848 | 0.0382 [0.0011] | 21, 41.6 | yes (half) |
| combo3 | 86.68 ± 0.07 | 95.29 | 108,145 | 45,571,096 | 0.0523 [0.0019] | 21, 41.5 | yes (submission (w24, rehearsal)) |
| signedlog | 86.63 ± 0.20 | 95.27 | 79,953 | 34,199,289 | 0.0401 [0.0017] | 11, 23.5 | yes (submission (w24, rehearsal)) |
| half_w20 | 86.52 ± 0.11 | 95.10 | 55,649 | 12,135,192 | 0.0176 [0.0008] | 11, 22.6 | no |
| st_t150 | 86.47 ± 0.22 | 95.11 | 79,737 | 33,753,848 | 0.0382 [0.0011] | 11, 42.5 | yes (half) |
| w20 | 86.46 ± 0.22 | 95.04 | 55,649 | 23,706,072 | 0.0319 [0.0011] | 11, 23.3 | yes (half_w20) |
| ref: w34 distilled (step 5, early-stopped, 10 seeds) | 87.14 ± 0.11 | 95.65 | 158,857 | 66,614,728 | 0.0708 [0.0033] | 11, n/a | no |
| ref: ten-teacher ensemble | 87.23 | 95.81 | 1,588,570 | 666,147,280 | 0.5499 [0.0532] | 10, 21.4 | yes (ref: w34 distilled (step 5, early-stopped, 10 seeds)) |

Dominated: another row is at least as good on accuracy (within 0.25 points), parameters, and CPU time
(within 3%), and better on one. Figure: `frontier.png`.

Batch-1 check (one interleaved CPU session, 4,502 validation images, load 0.92 at start, GPU idle;
`timing_rows.json`): whole split at batch 1,024 and batch-1 median over 1,000 calls, as ratios to the base.

| Rows | Accuracy (5 seeds) | Paired diff | Whole split ms/img (ratio) | Batch 1 median / p90 ms (ratio) |
|---|---|---|---|---|
| 0 to 31 (submission) | 86.69 ± 0.18 | | 0.0374 (1.000) | 0.674 / 0.753 (1.000) |
| 0 to 16 (B) | 86.78 ± 0.28 | +0.09 ± 0.17 | 0.0211 (0.571) | 0.834 / 0.907 (1.237) |
| 1 to 16 (H16, pick) | 86.74 ± 0.20 | +0.04 ± 0.06 | 0.0215 (0.580) | 0.671 / 0.745 (0.996) |
| 0 to 19 (H20) | 86.74 ± 0.15 | +0.04 ± 0.10 | 0.0254 (0.678) | 0.718 / 0.794 (1.059) |

The batch-1 excess sits in the two full-resolution stage-1 convolutions, which cost about twice as much at 17, 18, or 19
rows as at 15, 16, or 20 to 32 rows (`candidate/b1_stage_diag.json`, `candidate/b1_height_sweep.json`).

- **A. Most accurate: rows 1 to 16 (H16), tied with rows 0 to 16 (B).** B scores 86.78% and H16 86.74%, inside the band.
  Their whole-split times are equal within session noise (H16 / B 0.96 in the frontier session, which marks B
  dominated by a 3% margin; 1.02 in the batch-1 session), and B is 24% slower at batch 1, so H16 is preferred.
  Width 34 has the highest mean (86.85%) but is dominated: inside the band of H16 for 2.0 times the parameters.
  The step 5 width-34 reference (87.14%) was early-stopped on validation.
- **B. Balanced: rows 1 to 16, H16 (the pick; `candidate/H16`).** +0.04 ± 0.06 points, parameters unchanged, CPU time
  47% lower in whole-split calls and not slower at batch 1. It removes row 0 (lag -16, its own mirror), one of
  the 17 independent rows. Rows 0 to 16 (`candidate/B_half`) stay as the alternative that removes nothing; they lose at batch 1.
- **C. Most efficient within 0.5 points of A: rows 0 to 16, width 20** (`candidate/C_half_w20`): −0.17 ± 0.08 points,
  parameters −30% (55,649), CPU time 54% lower. By the 0.25-point band it dominates H16 in the frontier
  table, but its 17-row maps take the batch-1 slow path that B shows (not timed at batch 1), which the dominance rule does not see.

Adopting H16: a weight-free crop of rows 1 to 16 after the coordinate channels in Cells 1 and 2 (`AddCoords2D` and the
teachers unchanged), about 21 GPU minutes of Cell 1, and report Sections 1, 4.2, 6, 8. The test evaluation (86.38%) would no
longer describe the submitted model, and a second is forbidden unless omp runs it once for the adopted candidate against
its `test_expectation.json`. Details and proofs: `candidate/H16/NOTE.md`.

**Recommendation.** If the submission changes, submit H16: it gives up nothing measurable (+0.04 ± 0.06 points)
for 47% less CPU time in whole-split calls and the same batch-1 latency; the accuracy difference is inside the seed noise,
the time difference is not. Keeping the submission remains defensible: H16 beats it only on time, and changing costs the
test-split estimate and a report revision on the deadline day.

## GPU minutes and what is not finished

268 GPU minutes in 123 runs (cap 300): stage 0, 2.2; 1, 94.3; 2, 29.1; 3, 15.7; 4, 50.1; 5, 40.0;
frontier widths, 19.7; candidate checks, 2.6; H16 and H20 screens, 13.5; plus about 5 for two RepVGG runs rerun after a GPU parity
check. Candidate builds (Cell 1 twice each on training plus validation): B 41.5, C 40.2, H16 41.4 GPU minutes. Not run: deep mutual learning (implemented; stopped by the rule) and anti-aliased pooling.
