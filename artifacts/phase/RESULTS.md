# Source recovery: results (14 December 2026, post-submission)

Plan and decision rules: `PLAN.md` (written before the first training run). The submission and the tag
`submission` are unchanged.

## Recovering the digit

Hybrid input-output phase retrieval (Fienup, 1982) with a 20 × 20 support box, a per-image search of the
log range, 8 shared starts, and 600 + 100 iterations recovers every image's source: median round-trip
RMS 0.0033 on training, validation, and test alike; 99.9% of images below 0.02; two independent sets of
starts agree (median aligned correlation 0.99997). The sources are handwritten digits: `a` 0, `b` 2,
`c` 3, `d` 4, `e` 5, `f` 6, `g` 7, `h` 8, `k` 9; the streak images are the digit 1. Retrieval costs about
35 ms per image on the RTX 4070 Laptop GPU (4,502 images in 2.6 min).

## Validation (training-only models, 4,502 images, CPU float32)

Base: the submitted 16-row student recipe, 86.74% ± 0.20 over seeds 0 to 4.

| Change | Seeds | Accuracy (%) | Paired difference (pp) | Seeds up | Rule | Verdict |
|---|---|---|---|---|---|---|
| A: student trained on spectra redrawn from rotated, sheared, scaled digits (p = 1.0) | 5 | 86.76 | +0.02 ± 0.07 | 4 | ≥ +0.25 | fails |
| A: the same with p = 0.5 (screen) | 2 | 86.72 | −0.20 ± 0.04 | 0 | | dropped at the screen |
| B: teachers and student both trained with the redraw | 5 | 86.62 | −0.12 ± 0.14 | 2 | ≥ +0.25 | fails |
| D: student distilled from spectrum teachers averaged with source classifiers | 5 | 86.65 | −0.09 ± 0.13 | 1 | ≥ +0.25 | fails |
| C: classifier on the recovered digit, 60 epochs (140,009 parameters) | 5 | 87.69 | +0.95 ± 0.14 | 5 | measure only | |
| C, 100 epochs (against C, 60 epochs) | 5 | 87.96 | +0.28 ± 0.03 | 5 | ≥ +0.15 | adopted for E |
| C, width 48 (screen, against C) | 2 | 87.69 | +0.14 ± 0.10 | 2 | | not confirmed |

Equal-weight ensembles (weights fixed in advance): ten spectrum teachers 87.23%; five 100-epoch source
classifiers 87.92%; **E = both, 88.16%** (clean band 97.00%). The redraw teachers of B were weaker as a
pool (87.07%), so E uses the teachers without redraw.

Reading: the recovered digit carries information the spectrum models do not use, worth about one point
of accuracy, all of it in the clean band. Redrawing spectra from transformed digits does not help a
spectrum model here, and distillation does not transfer the digit's information to the 79,737-parameter
student.

## The test split (read once for E, expectation recorded first)

E retrained on training + validation (25,498 images) with the submitted Cell 1 teacher recipe plus five
100-epoch source classifiers, then evaluated on the 4,502 test images (`test_result_E.json`):

| | Submitted model | Pipeline E |
|---|---|---|
| Test accuracy | 86.23% (3,882) | **87.92% (3,958)**, Wilson 86.93 to 88.84% |
| Clean / transition / streak band | 95.31 / – / – % | 97.10 / 48.80 / 14.49% |
| Expected before the read | 85.9 to 88.1% | 86.7 to 88.8% (inside) |
| Trainable parameters | 79,737 | 2,288,615 (28.7 times) |
| Inference, GPU | 0.0064 ms per image | about 35 ms per image for retrieval alone |

Paired with the submitted model: 106 test images only E gets right, 30 only the submitted model gets
right; exact McNemar p = 3.8e-11. Diagnostic only, not used for any choice: the ten spectrum teachers
alone score 87.05% on the test split and the five source classifiers alone 87.94%.

This was the third read of the test split (after 1/12 and 9/12), made after the submission at the
student's request. Any further choice made on it would be selection on the test split.
