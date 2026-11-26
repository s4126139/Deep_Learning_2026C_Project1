# Report insights, ranked per phase

Before a step's report sections are written, omp writes the step's insights here in full,
ranks them, and the student approves the ranking; Neon then writes the sections from it.

**What the ranking is for.** It makes sure no important insight is left out, and it shares
the 30-page limit: an insight's rank sets whether it must appear and how much space it
gets. Importance is judged twice: within the step's own experiment (did it settle the
step's question or decision?) and for the whole project (does it change the final model's
accuracy, its efficiency, or how far its results can be trusted?). The strength of the
evidence sets how firmly the report states an insight, not its rank.

**What the ranking is not.** It is not the reading order. The report presents each
section's insights in logical order, so that every insight is read after the ones it
builds on; each step below gives that order.

Report treatment by rank:

- **Lead:** must appear, with its own subsection or paragraph and its figure or table.
- **Supporting:** must appear, as a paragraph or a table.
- **Brief:** a sentence or a row in a summary table.

## Step 1: Define the task (Sections 1 and 2)

Approved by the student on 26/11 (insight 5 was added afterwards for completeness).

### Ranked insights

**1. About 10% of the images are streak-dominated, with labels close to random (Lead).**

- *Finding.* Images whose energy sits on one thin line through the centre (high
  `line_ratio`, the brightest line's on-line over off-line mean intensity) carry almost no
  label information. Above `line_ratio` 2.6 there are 2,124 images (7.1%), spread evenly
  over the classes (222 to 250 each), and only 12.1% of them share their nearest
  neighbour's label, against 73.2% for images at 2.2 or below and 11.12% by chance.
  Treating everything above 2.2 as a mixture of informative and chance images gives about
  2,981 such images (9.9%).
- *Evidence.* Independent views agree: the nearest-neighbour rates per band, χ² against
  the class shares per band, a separate island of 10.0% in a t-SNE map that `line_ratio`
  alone separates (ROC-AUC 0.9927), and the outlier audit in `notebooks/01_eda.ipynb`.
  All tests are model-free, so a CNN might still find some signal: steps 3 and 5 check.
- *Within step 1.* It answers the spec's warning about irrelevant or mislabelled images
  with a size, a label-free detector, and a test of whether the labels carry signal.
- *For the whole project.* It sets the ceiling: if the instructor set holds the same
  share, accuracy is capped near 91% (0.90 + 0.10 × 1/9). It drives step 2 (the noise flag
  for stratification, the train-only threshold τ, the cleaning arms) and how every later
  accuracy is read.

**2. The images are centred Fourier magnitude spectra with exact point symmetry (Lead).**

- *Finding.* Every image satisfies x(i, j) = x((32 − i) mod 32, (32 − j) mod 32), the
  symmetry |F(u, v)| = |F(−u, −v)| of a real image's spectrum after `fftshift`, with a
  constant peak of 1.0 at (16, 16). Only 514 of the 1,024 pixels are independent (513
  vary).
- *Evidence.* Exact on all 30,000 images: the largest difference is 2.38 × 10⁻¹⁵. A
  plain 180° rotation, by contrast, gives median r = 0.7497, so the symmetry is the
  spectral one, not a coincidence of the drawings.
- *Within step 1.* It explains what the images are, which the spec does not say, and
  frames every other inspection result.
- *For the whole project.* Half the input is redundant: a step 5 efficiency candidate
  (feeding a half-plane, or building the symmetry into the model). The point reflection is
  the only transform that leaves an image unchanged, which constrains augmentation.

**3. Classes are defined by streak angle, so geometric augmentation changes the label (Lead).**

- *Finding.* The dominant streak direction separates the classes into three angle groups:
  near-vertical (`e`, `c`), intermediate (`b`, `g`), and diagonal (`h`, `k`, `f`, `a`,
  `d`), whose medians lie only 0.7° to 4.6° apart; the 15° to 75° range is nearly empty.
  Left–right and up–down flips and 90° rotations map one class onto another or onto that
  empty range.
- *Evidence.* Per-class angle distributions on all images (`notebooks/01_eda.ipynb`).
- *Within step 1.* It produces the augmentation-safety table, one of the step's outputs.
- *For the whole project.* Standard image augmentation would add label noise; only small
  rotations, zoom, and noise remain as candidates, tested in step 5.

**4. Accuracy is the metric, with efficiency and reliability measured beside it (Supporting).**

- *Finding.* Classes are balanced (3,066 to 3,492, ratio 1.14). On the noisy slice,
  expected accuracy stays between 10.22% and 11.64% whatever the model predicts there, so
  overall accuracy moves by at most about 0.14 pp, while macro-F1 depends on the
  prediction mix far more. Efficiency is measured as trainable parameters and inference
  time (`predict_fn` on a whole split, in ms per image, primary; batch-1 latency second),
  with FLOPs, size, and training time as cost indicators and seed spread and the
  train–validation gap for reliability.
- *Within step 1.* It is the step's decision: the measure of success.
- *For the whole project.* Every model choice is made on these measures; the common-sense
  baselines are 11.64% (majority class `g`) and 11.11% (uniform random).

**5. Class information concentrates in the centre of the spectrum (Supporting).**

- *Finding.* The central 16 × 16 pixels hold 67% of the between-class variance (20 × 20:
  80%), while total variance needs 377 PCA components for 95%.
- *Within step 1.* It describes where the information sits.
- *For the whole project.* A central crop is a second step 5 efficiency candidate.

**6. No easy shortcut and no near-duplicate groups (Supporting).**

- *Finding.* Five global summary statistics explain at most η² = 0.116 of the class
  variance. The highest nearest-neighbour correlation is 0.972, no pair reaches 0.98, and
  of the 34 images with a neighbour at r ≥ 0.95, 32 have a different label.
- *Within step 1.* It rules out the two failure modes the inspection screens for.
- *For the whole project.* Nothing to remove or group before splitting; step 3's
  simple-statistics baseline re-checks the shortcut.

**7. The data are clean and shuffled (Brief).**

- `float32` in [0, 1], no NaN or Inf, labels shuffled in the file, the dataset's SHA-256
  recorded. Datasheet table only.

### Order in the report

- **Section 1:** the task, then insight 4 (metric and measures, baselines), then the
  experimental approach.
- **Section 2:** a short datasheet (7); what the images are (2); class structure and
  augmentation (3); where the information sits (5); shortcut and duplicate screens (6);
  the streak-dominated group (1), which needs the streak picture from 2 and 3 and comes
  after the screens that rule out simpler explanations; a summary table of consequences.

## Step 2: Data and evaluation protocol (Section 3)

Approved by the student on 26/11.

### Ranked insights

**1. The noise threshold τ is derived on the training split alone (Lead).**

- *Finding.* Training images are put into 20 equal-count bins by `line_ratio`. In each
  bin, the within-train nearest-neighbour same-label rate gets a 95% Wilson interval. τ is
  the lowest bin edge above which every bin's interval contains chance (11.12%):
  τ = 2.7595, the lower edge of bin 19 (127 of 1,050 = 12.10%, interval [10.26%, 14.21%]);
  bin 18's lower bound, 16.70%, is above chance. `transition_low` = 2.1633 is the lowest
  edge above which every bin's upper bound is below the clean anchor (71.48%).
- *Evidence.* Both thresholds stay the same for any z from 1.01 to 5.70, so they do not
  depend on the 95% choice. The step 1 cut of 2.6 used all 30,000 labels; this one reads
  no validation or test label.
- *Within step 2.* It fixes the inputs to the cleaning arms A to E without leakage.
- *For the whole project.* Whether cleaning helps accuracy is decided on these thresholds
  in step 3 onwards.

**2. Joint stratification fixes the noise share of validation and test (Lead).**

- *Finding.* Splitting within 18 strata (class × flag, the flag being the 3,000 highest
  `line_ratio` values) gives exactly 450 flagged images in each of validation and test
  (9.996%), and class shares within 0.0095 pp. A split without the flag would let the
  noise share vary with an SD of 0.41 pp.
- *Within step 2.* It is the split's design decision.
- *For the whole project.* Validation and test mirror the instructor set's expected noise,
  so model comparisons and the final test estimate are not distorted by split luck.

**3. Models are compared with a paired, noise-aware protocol (Supporting).**

- *Finding.* Exact McNemar on the same validation images (for example 46 against 68
  discordant images gives p = 0.0487); close calls get 5 paired seeds; a gap under 0.5 pp
  (about 2.2 seed SDs on CIFAR-10, Picard 2021) is a tie settled by efficiency; a cleaning
  arm is adopted only if its mean paired gain exceeds 2 SE.
- *Within step 2.* It is the evaluation protocol the step had to define.
- *For the whole project.* Every model selection in steps 3 to 5 follows it.

**4. The split is reproducible from the data alone (Supporting).**

- *Finding.* Each stratum is ordered by SHA-256 of `"3007:index"`, which does not depend
  on NumPy's random streams (which may change between versions, NEP 19). Cell 1 rebuilds
  the split in about 0.6 s and asserts the dataset and split hashes.
- *For the whole project.* The submitted Cell 1 trains on exactly the documented split.

**5. Leakage is prevented by construction and checked (Supporting).**

- *Finding.* Everything fitted (`Normalization`, τ, early stopping, tuning) uses training
  or validation data only; `Normalization` is adapted on train inside the saved model.
  Nine cross-split nearest-neighbour pairs reach r ≥ 0.95 (13 counting every pair), none
  with the same label, so no grouping is needed. The test split stays unopened until
  step 6.
- *For the whole project.* The spec requires this explanation, and the final estimate
  depends on it.

**6. Split sizes and numeric precision (Brief).**

- 70/15/15 gives a 95% interval of about ±1.04 pp at 85% accuracy on 4,500 images
  (80/10/10: ±1.28 pp; 60/20/20 gains only about 0.14 pp for 3,000 fewer training
  images). `line_ratio` is computed in float64: float32 rounding moves images across the
  ring boundary (2,128 images above 2.6 in float64 against 2,124 in float32).

### Order in the report

Split design and sizes (6), joint stratification (2), seeds and reproducibility (4),
preprocessing (the `Normalization` part of 5), the train-only thresholds (1), the leakage
audit (rest of 5), then the comparison protocol (3), which uses everything before it.

## Steps 3 to 7

Added when each step's report phase starts.
