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

- **Lead:** must appear, with its own subsection or paragraph and its figure or table, and
  a full analysis: the question, the method in words (with its formula), the result with
  its uncertainty, what would have looked different if the conclusion were false, the
  limits, and what it changes later.
- **Supporting:** must appear, as a paragraph or a table: question, result, consequence.
- **Brief:** a sentence or a row in a summary table.
- **Tried in the notebook:** everything else the step notebook tried is mentioned with its
  result, in one line with a link to the notebook (the student's rule, 27/11: the notebooks
  are the complete record; the report says what was tried and how it came out).

Since 27/11 the report prints only method code; other code stays in the notebooks and is
linked. The space this frees goes to the lead insights' analysis, not to more topics.

## Step 1: Define the task (Sections 1 and 2)

Approved by the student on 26/11 (insight 5 was added afterwards for completeness). Revised
on 27/11 after the final check (omp plus three independent reviews): evidence and wording
corrected in insights 1, 3, and 6; ranks unchanged.

### Ranked insights

**1. About 10% of the images are streak-dominated, with labels close to random (Lead).**

- *Finding.* Images whose energy sits on one thin line through the centre (high
  `line_ratio`, the brightest line's on-line over off-line mean intensity) carry almost no
  label information. Above `line_ratio` 2.6 there are 2,124 images (7.1%), spread evenly
  over the classes (222 to 250 each); 12.10% of them share their nearest neighbour's label
  (95% Wilson interval [10.78%, 13.56%], which contains chance, 11.12%), against 73.2% for
  images at 2.2 or below. Taken alone, the (2.6, 2.8] band is still slightly above chance
  (13.74%, interval [11.51%, 16.32%]); above 2.8 the rate is 11.14%. Treating everything
  above 2.2 as a mixture of informative and chance images gives about 3,000 such images
  (≈10%). These are irrelevant images carrying random labels (open-set noise), not
  mislabelled pattern images.
- *Evidence.* Three band tests: class counts against the class shares (χ²), label against
  line direction (near-horizontal or not), and the nearest-neighbour rate with a Wilson
  interval against chance. A cluster found in a t-SNE map without `line_ratio` (500 of
  5,000 images; size stable for DBSCAN eps 3.0 to 4.0) coincides with high `line_ratio`
  (ROC-AUC 0.9927; it holds 336 of the sample's 341 images above 2.6) and has chance-level
  labels; it reuses the same label tests, so it confirms the population, not the label
  result. All tests are model-free, so a CNN might still find some signal: steps 3 and 5
  check.
- *Within step 1.* It answers the spec's warning about irrelevant or mislabelled images
  with a size, a label-free detector, and a test of whether the labels carry signal.
- *For the whole project.* It sets an expected ceiling: if the instructor set holds the same
  share and those labels cannot be predicted, accuracy is about 91% at best (0.90 + 0.10 ×
  1/9, with all other images correct). It
  drives step 2 (the noise flag for stratification, the train-only threshold τ, the
  cleaning arms) and how every later accuracy is read. The slight excess in (2.6, 2.8] is
  why the train-only rule of step 2 lands above 2.6.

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

**3. Streak angle orders the classes, and flips or quarter turns move images to angles the data does not contain (Lead).**

- *Finding.* The dominant streak direction θ is measured on the 78.5% of images with a
  clear direction. θ is an axial angle (period 180°), so it is unwrapped at 45°, inside the
  nearly empty sector, before taking medians: `e` 99.9°, `c` 102.3°, `b` 114.9°, `g`
  128.2°, `h` 137.3°, `f` 139.0°, `k` 139.6°, `a` 146.4°, `d` 150.7° (consecutive medians
  0.6° to 13.3° apart). The ordering runs from `e` and `c` near vertical, through `b` and
  `g`, to five classes between 137° and 151°; it is an ordering, not a clustering (the
  widest gap, 13.3°, lies between `b` and `g`). It is robust to the elongation threshold:
  at 0.10 and 0.25 (90.0% and 48.2% of images kept) `e`, `c`, `b`, `g` and the cluster of
  five keep their places, while the order inside the cluster changes, so that order
  carries no meaning. The share of images without a clear direction differs by class
  (11.7% for `d` to 32.9% for `h`). Within a class the spread is wide (interquartile
  ranges of about 24° to 42°), so angle alone does not identify the class: neighbouring
  classes differ by texture. The 15° to 75° sector holds 3.8% of the directional images.
- *Evidence.* Per-class angle distributions on all images. A left–right or up–down flip
  sends θ to 180° − θ, which moves the intermediate and diagonal classes into the nearly
  empty sector (out of distribution); a 90° rotation sends `e` and `c` (≈100°) to ≈10°,
  the near-horizontal range, where `a`, `d`, `h`, and `k` have 17% to 26% of their
  directional images. (An earlier version used linear
  medians, which are biased for classes that wrap around 0°/180°, and called horizontal
  angles unseen; both were wrong.)
- *Within step 1.* It produces the augmentation-safety table, one of the step's outputs.
- *For the whole project.* Flips and quarter turns cannot be assumed label-preserving; small
  rotations (well inside each class's spread), zoom, and noise remain as candidates, tested
  in step 5.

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

**6. No single-statistic shortcut and no near-duplicate groups (Supporting).**

- *Finding.* Class explains at most 11.6% of the variance of any of five global summary
  statistics (η² ≤ 0.116); η² is a one-statistic measure, so whether
  the statistics predict the class jointly is tested by step 3's simple-statistics
  baseline. The highest nearest-neighbour correlation is 0.972, no pair reaches 0.98, and
  of the 34 images with a neighbour at r ≥ 0.95, 32 have a different label.
- *Within step 1.* It screens for the two failure modes the inspection looks for.
- *For the whole project.* Nothing to remove or group before splitting.

**7. The data are clean and shuffled (Brief).**

- `float32` in [0, 1] (every image has minimum 0 and maximum 1), no NaN or Inf, nine
  labels, shuffled order, the dataset's SHA-256 asserted. Datasheet table, each field
  checked in code.

### Order in the report

- **Section 1:** the task, then insight 4 (metric and measures, baselines), then the
  experimental approach.
- **Section 2:** a short datasheet (7); what the images are (2); class structure and
  augmentation (3); where the information sits (5); shortcut and duplicate screens (6);
  the streak-dominated group (1), which needs the streak picture from 2 and 3 and comes
  after the screens that rule out simpler explanations; a summary table of consequences.

### Tried in the notebook, mentioned briefly (step 1)

- **Other outliers.** 122 images (0.4%) lie beyond |z| = 4 on a summary statistic: rich
  ring, spiral, or cross textures that look like valid spectra; kept. No image is a PCA
  reconstruction outlier (above Q3 + 3 IQR at the 95% components). Of the 300 images least
  like their own class mean (lowest 1%), 87% have `line_ratio` above 2.6: the same streak
  population, found a third way.
- **Suspect list.** 3,601 images (12.0%) are flagged for at least one reason (streak above
  2.6: 2,124; borderline (2.3, 2.6]: 1,357; statistic outlier: 122; low fit to own class:
  300; similar pair with different labels: 32). The list is descriptive; no image is
  removed on it.
- **Similarity shoulder.** 1,711 images have a nearest neighbour at r ≥ 0.90, and 86% of
  those neighbours carry a different label: the streak images again, not duplicates.
- **Direction test, first version.** A 9 × 4 label-by-sector table was tried first and
  replaced by the 9 × 2 near-horizontal table, because its expected counts in the high
  bands were close to zero.
- **Linear angle medians.** Tried first and replaced by unwrapped medians (the angle has
  period 180°).
- **`line_ratio` in float32.** The first pass; the split recomputes it in float64.

## Step 2: Data and evaluation protocol (Section 3)

Approved by the student on 26/11. Revised on 27/11 after the final check: evidence and
wording corrected in insights 1 to 5; ranks unchanged.

### Ranked insights

**1. The noise threshold τ is derived on the training split alone (Lead).**

- *Finding.* Training images are put into 20 equal-count bins by `line_ratio` (about 1,050
  images each). In each bin, the within-train nearest-neighbour same-label rate gets a 95%
  Wilson interval. τ is the lowest bin edge above which every bin's interval contains
  chance (11.12%): τ = 2.7595, the lower edge of bin 19 (127 of 1,050 = 12.10%, interval
  [10.26%, 14.21%]); bin 18's lower bound, 16.70%, is above chance. `transition_low` =
  2.1633 is the lowest edge above which every bin's upper bound is below the clean anchor
  (71.48%). By the mixture formula of step 1, the noisy share is about 13% in bin 17, 87%
  in bin 18, and 98% in bin 19, so τ isolates the purest half of the noise and the
  transition zone holds the rest.
- *Evidence.* Both thresholds stay the same for every z from 1.01 to 5.70 (Wilson intervals
  are nested in z, so the two endpoint checks cover the range). The larger free choice is
  the number of bins: the same rule gives τ from 2.64 (15 bins) to 3.00 (40 bins) and
  `transition_low` from 2.16 to 2.28, and has no solution with 12 bins or fewer. τ is
  therefore the cut-off at 5% resolution, a non-rejection rule, not a sharp boundary. The
  step 1 cut of 2.6 used all 30,000 labels; this one reads no validation or test label.
- *Within step 2.* It fixes the inputs to the cleaning arms A to F without leakage. Arm B
  drops bin 19 (above τ); arm F (added 27/11) drops bins 18 and 19 (above 2.3989, the lower
  edge of bin 18), because τ alone removes only about half of the noise.
- *For the whole project.* Whether cleaning helps accuracy is decided by experiment on
  these thresholds in step 3 onwards, not by the thresholds themselves.

**2. Joint stratification fixes the flagged share of validation and test (Lead).**

- *Finding.* Splitting within 18 strata (class × flag, the flag being the 3,000 highest
  `line_ratio` values) gives exactly 450 flagged images in each of validation and test
  (9.996%), and class shares within 0.0095 pp. A split without the flag would let that
  share vary with an SD of 0.41 pp, which moves an absolute accuracy by about 0.30 pp
  (0.41 × (0.85 − 0.11), with 85% assumed on clean images). The flag is a proxy for the
  noise: the count above τ still differs between validation and test (238 against 207;
  like for like its SD is 13.5 images without the flag and 9.8 with it, a variance 0.53
  times as large). The noise is not only above τ, though: estimating each split's noisy
  images with the training bins' noisy shares gives 10.06% in validation and 9.98% in
  test (453 and 449 images), because validation has fewer images just below τ. The
  estimated noisy share differs by less than 0.1 pp.
- *Within step 2.* It is the split's design decision.
- *For the whole project.* Validation, test, and (if its noise rate is similar) the
  instructor set measure the same quantity, so a validation accuracy predicts the test
  accuracy. It does not matter for comparing two models on the same validation images,
  where any drift cancels.

**3. Models are compared with a paired, noise-aware protocol (Supporting).**

- *Finding.* Exact McNemar on the same validation images screens one pair of runs
  (validation-sampling variation); pairs closer than 1 pp (the ±1.04 pp interval of one
  validation accuracy) go to five paired seeds, whose mean difference decides (training
  variation). A mean gap under 0.5 pp is a tie whatever a single-run p-value says (46
  against 68 discordant images is a 0.49 pp gap with p = 0.0487): ties go to the smaller
  and faster model, and for cleaning arms, which cost the same, to arm A. 0.5 pp is about
  2.2 single-run seed SDs on CIFAR-10 (0.23 pp, Picard 2021), a placeholder until step 3
  measures this project's seed SD. A cleaning arm must also clear 2 SE over five seeds
  (about a one-sided 6% level on 4 degrees of freedom); with five arms screened, at least
  one clears it by luck about 26% of the time, which is why a gain inside the tie band is
  not adopted. K-fold is kept only for two finalists that still tie when neither is both
  smaller and faster.
- *Within step 2.* It is the evaluation protocol the step had to define.
- *For the whole project.* Every model selection in steps 3 to 5 follows it.

**4. The split is reproducible from the data alone (Supporting).**

- *Finding.* Each stratum is ordered by SHA-256 of `"3007:index"`, which does not depend
  on NumPy's random streams (which may change between versions, NEP 19). The report
  rebuilds the split from the loaded arrays and asserts the three split hashes; Cell 1 of
  the reduced notebook must assert the same hashes (a step 7 check).
- *For the whole project.* The submitted Cell 1 trains on exactly the documented split.

**5. Leakage is prevented by construction and checked (Supporting).**

- *Finding.* Everything fitted (`Normalization`, τ, early stopping, tuning) uses training
  or validation data only; `Normalization` is adapted on train inside the saved model.
  Nine cross-split nearest-neighbour pairs reach r ≥ 0.95 (13 counting every pair), none
  with the same label, so no grouping is needed. Step 1's model-free inspection read all
  30,000 labels before the split existed; its only downstream uses are coarse choices (the
  augmentation verdicts, the candidate lists, the 10% flag size), every threshold used in
  training is re-derived on train, and the test split is first scored in step 6.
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

### Tried in the notebook, mentioned briefly (step 2)

- **Sensitivity of τ.** To z (unchanged from 1.01 to 5.70) and to the number of bins (2.64
  to 3.00 for 15 to 40 bins); both in the lead analysis of insight 1.
- **A wider cut (arm F).** The lower edge of bin 18 (2.3989), added on 27/11.
- **Cell 1 prototype.** A self-contained copy of the split code reproduces the stored split
  exactly (the three digests), which is what the reduced notebook will run.
- **Per-band counts** of validation and test (totals only, never per class).

## Steps 3 to 7

Added when each step's report phase starts.
