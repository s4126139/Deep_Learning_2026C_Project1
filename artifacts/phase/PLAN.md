# Source recovery: plan and decision rules (written before the first training run, 14 December 2026)

Post-submission exploration on branch `post-submission/source-recovery`. The submission and the tag
`submission` are not affected. The student asked (14/12): improve the current model using the recovered
("reversed") image, and find the highest score the internal test split gives.

Idea source: a classmate's public Project 1 repository (`TrnLin/Deep_Learning_2026C_Project1`), read on
9/12, which recovers the handwritten digit behind each spectrum. Method: hybrid input-output phase
retrieval (Fienup, 1982). The code here is written from the paper, not from that repository.

## Retrieval (done before this plan; label-free)

Pilots on 512 training images (`pilot_settings.json`, `pilot_full.json`): the round-trip error drops
sharply at a 20 × 20 support box (median RMS 0.0032 with 8 starts and 700 iterations); two independent
sets of starts give the same source (median aligned correlation 0.99997, all 512 above 0.95). The
sources are MNIST-style digits: `a` 0, `b` 2, `c` 3, `d` 4, `e` 5, `f` 6, `g` 7, `h` 8, `k` 9, and the
streak images are the digit 1. Settings for all images: `retrieve_all.py`.

## Base

H16 student, the submitted recipe on the training split, teachers = the ten rehearsal teachers:
`hr_h16_s0` to `s4`, validation 87.07, 86.76, 86.58, 86.61, 86.67% (mean 86.74%, CPU float32).

## Hypotheses and rules (validation only)

| ID | Change | Inference cost | Screen | Confirm | Adopt if |
|---|---|---|---|---|---|
| A | The student's clean-band training images are redrawn from their sources (rotation ±12°, shear ±0.2, scale and aspect ±8%, exact spectrum) | none | p = 1.0 and p = 0.5, seeds 0 and 1 | the better of the two, seeds 0 to 4, paired with the base | paired mean ≥ +0.25 pp and at least 4 of 5 seeds up |
| B | The ten teachers are also trained with the redraw (seeds 0 to 9), and the student of A learns from them | none | none | seeds 0 to 4 | same rule against the base; also reported against A |
| C | A classifier on the recovered source (width 32), prediction averaged over the source and its 180° turn | phase retrieval at prediction (hundreds of FFTs per image) | none | seeds 0 to 4 | no rule: it measures what the recovered digit is worth |
| D | The student learns from a pool that averages the spectrum teachers and the source classifiers of C | none | none | seeds 0 to 4 | same rule as A |
| E | Equal-weight average of the best spectrum pool and the source-classifier pool | as C | none | one evaluation | no rule: the "highest score" candidate |

Seed pairing: the redraw uses its own random stream, so shuffling, mixup, shot noise, and the frequency
mask are the same as in the base run of the same seed. Ensemble weights are fixed at equal in advance; no
weight is tuned on validation.

Not tried in this plan (so a negative result is not a rejection): elastic deformation, stroke thickness,
other ranges, augmenting transition-band images, a source classifier wider than 32.

## Added during the runs (14/12, before the results they decide were seen)

- Source-classifier screens at two seeds (two screens): width 48, +0.14 pp; 100 epochs, +0.29 pp against
  the 60-epoch classifier of the same seed. The 100-epoch classifier is confirmed on seeds 2 to 4 and
  replaces the 60-epoch one in E if its five-seed paired mean is at least +0.15 pp with at least 4 of 5
  seeds up.
- The spectrum half of E is the ten-teacher pool with the higher validation accuracy as a pool: the
  rehearsal teachers (no redraw) or the redraw teachers of B.
- A, B, and D did not pass their rule (see summary.json), so no zero-cost pipeline is read on the test
  split. Only E is read.

## The test split

Read once per pipeline, after the choice on validation, with the expectation written in
`test_expectations.json` before the read:

1. the best zero-cost pipeline (A, B, or D), retrained on training + validation exactly as Cell 1 does,
   so it is comparable with the submitted model (86.23%, 3,882 of 4,502);
2. the highest-scoring pipeline overall (C or E), also retrained on training + validation.

Retrieval of the test images is label-free and is part of the predictor for pipelines C and E.
