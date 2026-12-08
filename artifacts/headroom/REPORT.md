# Headroom exploration: report (8 to 9 December)

Validation split only; the test split was never read, predicted, or used. Every run is the fixed-epoch
rehearsal of the submitted pipeline on the training split; retrained base seed 0 reproduces the saved
rehearsal on 4,502 of 4,502 predictions.

## Answer

**No accuracy change passes the rule.** Of 30 student variants and two new teacher pools (113 runs), no
zero-cost change gains more than 0.25 points (best: EMA 0.997, −0.00 ± 0.01). The best five-seed mean,
width 34 (86.85 ± 0.09%, +0.16 ± 0.07), doubles the parameters and needed +0.5.

**Two efficiency changes pass.** Feeding the student only rows 0 to 16 of the point-symmetric
autocorrelation map loses no information: same 79,737 parameters, same accuracy (86.78 ± 0.28%,
+0.09 ± 0.17), 46% less CPU time (0.0210 against 0.0395 ms per image). It dominates the submission.
With width 20 as well: 30% fewer parameters, 56% less CPU time, −0.17 ± 0.08 points.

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
| half | 5 | 86.78 ± 0.28 | +0.09 ± 0.17 | 95.29 / 54.88 / 13.36 | 79,737 | 17,270,072 | 0.0210 | passes (efficiency) |
| half_w20 | 5 | 86.52 ± 0.11 | -0.17 ± 0.08 | 95.10 / 53.94 / 13.19 | 55,649 | 12,135,192 | 0.0173 | passes (efficiency) |
| w20 | 5 | 86.46 ± 0.22 | -0.24 ± 0.17 | 95.04 / 53.68 / 13.61 | 55,649 | 23,706,072 | 0.0327 | passes (efficiency) |
| l1221 | 2 | 86.44 ± 0.14 | -0.34 ± 0.06 | 95.05 / 54.09 / 12.18 | 74,529 | 23,112,440 | 0.0295 | stopped at two seeds |
| s1half | 2 | 86.36 ± 0.31 | -0.42 ± 0.07 | 95.00 / 54.09 / 11.55 | 70,209 | 22,215,416 | 0.0290 | stopped at two seeds |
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
| submission (w24, rehearsal) | 86.69 ± 0.18 | 95.33 | 79,737 | 33,753,848 | 0.0395 [0.0025] | 11, 23.6 | yes (half) |
| w34 | 86.85 ± 0.09 | 95.47 | 158,857 | 66,614,728 | 0.0735 [0.0060] | 11, 24.1 | yes (submission (w24, rehearsal)) |
| w28 | 86.80 ± 0.14 | 95.38 | 108,145 | 45,571,096 | 0.0527 [0.0036] | 11, 23.4 | yes (submission (w24, rehearsal)) |
| half | 86.78 ± 0.28 | 95.29 | 79,737 | 17,270,072 | 0.0210 [0.0015] | 11, 23.0 | no |
| ema997 | 86.69 ± 0.17 | 95.35 | 79,737 | 33,753,848 | 0.0395 [0.0025] | 11, 23.4 | yes (half) |
| pool20 | 86.69 ± 0.17 | 95.21 | 79,737 | 33,753,848 | 0.0395 [0.0025] | 21, 41.6 | yes (half) |
| combo3 | 86.68 ± 0.07 | 95.29 | 108,145 | 45,571,096 | 0.0527 [0.0036] | 21, 41.5 | yes (submission (w24, rehearsal)) |
| signedlog | 86.63 ± 0.20 | 95.27 | 79,953 | 34,199,289 | 0.0414 [0.0030] | 11, 23.5 | yes (submission (w24, rehearsal)) |
| half_w20 | 86.52 ± 0.11 | 95.10 | 55,649 | 12,135,192 | 0.0173 [0.0016] | 11, 22.6 | no |
| st_t150 | 86.47 ± 0.22 | 95.11 | 79,737 | 33,753,848 | 0.0395 [0.0025] | 11, 42.5 | yes (half) |
| w20 | 86.46 ± 0.22 | 95.04 | 55,649 | 23,706,072 | 0.0327 [0.0014] | 11, 23.3 | yes (half_w20) |
| ref: w34 distilled (step 5, early-stopped, 10 seeds) | 87.14 ± 0.11 | 95.65 | 158,857 | 66,614,728 | 0.0735 [0.0060] | 11, n/a | no |
| ref: ten-teacher ensemble | 87.23 | 95.81 | 1,588,570 | 666,147,280 | 0.5550 [0.0426] | 10, 21.4 | yes (ref: w34 distilled (step 5, early-stopped, 10 seeds)) |

Dominated: another row is at least as good on accuracy (within 0.25 points), parameters, and CPU time
(within 3%), and better on one. Figure: `frontier.png`.

- **A. Most accurate: half-plane, width 24, the same as B.** Width 34 has the highest mean (86.85%) but
  is dominated: +0.07 ± 0.11 over A for 2.0 times the parameters and 3.5 times A's CPU time. The step 5
  width-34 reference (87.14%) was early-stopped on validation.
- **B. Balanced: half-plane, width 24** (`candidate/B_half`): +0.09 ± 0.17 points (not established),
  parameters unchanged, CPU time −46% (certain: IQRs 0.0015 and 0.0025 ms).
- **C. Most efficient within 0.5 points of A: half-plane, width 20** (`candidate/C_half_w20`):
  −0.17 ± 0.08 points (about two SE), parameters −30% (55,649), CPU time −56%.

Adopting B or C: a weight-free crop layer and height-aware coordinates in Cells 1 and 2 (teachers
unchanged), about 23 GPU minutes of Cell 1, version checks, report Sections 1, 4.2, 6, 8. The test
evaluation (86.38%) would no longer describe the submitted model, and a second is forbidden. Details:
each candidate's `NOTE.md`.

**Recommendation.** If the submission changes, submit B: it gives up nothing measurable (+0.09 ± 0.17
points) for 46% less CPU time; the accuracy difference is inside the seed noise, the time difference is
not. C trades a further 0.26 ± 0.17 points against B for 30% fewer parameters and 18% less time; I rank
it second. Keeping the submission is also defensible: B beats it only on CPU time (0.019 ms per image),
and changing costs the test-split estimate and a report revision on the deadline day.

## GPU minutes and what is not finished

254 GPU minutes in 113 runs (cap 300): stage 0, 2.2; 1, 94.3; 2, 29.1; 3, 15.7; 4, 50.1; 5, 40.0;
frontier widths, 19.7; candidate checks, 2.6; plus about 5 for two RepVGG runs rerun after a GPU parity
check. Not run: deep mutual learning (implemented; stopped by the rule) and anti-aliased pooling.
Candidates were not trained on training plus validation or version-checked.
