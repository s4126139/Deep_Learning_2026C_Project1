# Candidate B: half-plane input (width 24)

**What it is.** The submitted pipeline with one change in the student only: after the in-model
decompression and inverse FFT (`SpectralInverse2D`), the 32 x 32 autocorrelation map is cut to its
upper half, rows 0 to 16 (17 x 32), before the Normalization, the coordinate channels, and the three
convolution stages. The map is exactly point-symmetric (the input spectra are, to 2.4e-15), so rows 0
to 16 hold every lag: no information is removed. The ten width-34 teachers are unchanged.

**Rehearsal numbers** (training split only, fixed 100 epochs, final EMA weights, validation CPU float32,
seeds 0 to 4; runs `hr_half_s0..4`):

| | Submission rehearsal | Candidate B | Difference |
|---|---|---|---|
| Validation accuracy | 86.69 ± 0.18% | 86.78 ± 0.28% | +0.09 ± 0.17 points (paired SE) |
| Clean / transition / above tau | 95.33 / 53.72 / 13.28% | 95.29 / 54.88 / 13.36% | |
| Trainable parameters | 79,737 | 79,737 | 0% |
| FLOPs per image | 33,753,848 | 17,270,072 | −48.8% |
| CPU ms per image, batch 1,024 (one interleaved session, 21 rounds) | 0.0395 [IQR 0.0025] | 0.0210 [IQR 0.0015] | −45.7% (median ratio 0.543) |
| Student GPU minutes (rehearsal) | 2.28 | 1.61 | |

Per-seed paired differences: −0.09, +0.04, −0.27, +0.73, +0.02 points. The accuracy difference is
inside the seed noise; the time difference is not.

**Reproduce:** `env -u LD_LIBRARY_PATH uv run --env-file .env python artifacts/headroom/candidate/train_candidate.py artifacts/headroom/candidate/B_half 0`
(seed 0 checked against `hr_half_s0`; set `"teacher": {}` in `config.json` to retrain the ten teachers too).

**What would change if adopted (omp decides; nothing has been touched).**

- *Cell 1.* Add one serialisable layer, `HalfPlaneCrop` (`return inputs[:, :17, :, :]`, no weights), and
  make `AddCoords2D` use the input height (`h = int(inputs.shape[1])`; slice the 32 x 32 grid to its first
  `h` rows; broadcast to `[h, 32, 3]`; identical output for `h = 32`). Give `_build_coordconv` a
  `half_plane` flag, used for the student only: `inv_t = HalfPlaneCrop(name="half_plane")(inv_t)` right
  after `SpectralInverse2D`, and adapt the student's Normalization on `_ref_inv[:, :17]`. Pass the flag
  through `_strip_augmentations`. Teachers, targets, schedule, seeds unchanged.
- *Cell 2.* The same two layer definitions; `build_network` inserts `HalfPlaneCrop` after
  `SpectralInverse2D`. `predict_fn` and Cell 3 unchanged.
- *Retraining.* Cell 1 once on training plus validation as before: about 23 GPU minutes (the teachers
  dominate; the student is about 30% faster). The cross-version checks of step 7 (TensorFlow 2.16 to 2.22)
  would have to be repeated for the new file.
- *Report numbers that change.* Section 4.2 (input shape 17 x 32 after the crop, the architecture figure
  and its layer images, FLOPs 17.3 M instead of 33.8 M), Section 6 (a row for the half-plane screen and its
  five seeds; the rehearsal accuracy 86.78 ± 0.28%), Section 8 (CPU time per image about 0.021 ms instead of
  0.039 ms; GPU time; Cell 1 cost), and the timing numbers quoted in Section 1.
- *The test split.* Section 7's test accuracy (86.38%) was measured once, on the current model. The new
  model could not be evaluated on the test split without a second use of it, which the project's rules
  forbid; the report would have to say that the submitted model's test accuracy is not measured and give
  the validation rehearsal and the old model's test result as the estimate.
