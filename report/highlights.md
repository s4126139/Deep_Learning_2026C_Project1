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

## Step 3: Beat a baseline (Sections 5 and 6)

Written 28/11 from `notebooks/03_baseline.ipynb` (83 runs, one fresh execution on an idle
machine, reproduced exactly by omp). Ranking approved by the student on 28/11.
All accuracies are on the 4,502 validation images; "pp" is percentage points.

### Ranked insights

**1. Each added inductive bias earns its place, and convolution earns by far the most (Lead).**

- *Finding.* A ladder of trained baselines, one hypothesis per rung, under one protocol:
  logistic regression on the five global statistics of Table 7 reaches 26.14% (54
  parameters); a linear softmax on the 1,024 pixels 66.47 ± 0.54% (five seeds); one hidden
  dense layer 69.28 ± 0.79% (132,361 parameters); the book's small convnet with global
  average pooling 81.65 ± 1.11% (93,833 parameters); the same convnet with frequency
  coordinates (CoordConv) 82.21 ± 1.42% over ten seeds (94,697 parameters). Untrained
  references: majority class 11.64%, pixel nearest neighbour (validation against training)
  64.93%. Every rung beats the one below by the approved protocol; the convnet adds +12.37 ±
  0.78 pp over the dense network with 29% fewer parameters.
- *Interpretation.* The five statistics alone are far below the pixels, so no global
  brightness shortcut exists (a step 1 caveat closed with a trained model). A linear model
  already matches template matching (pixel nearest neighbour), so fixed frequency positions
  carry most of the linear signal; widening or deepening the dense network stays at 68–70%
  (five screens). The large jump comes from local 2-D structure: streak orientation and
  texture are local patterns that convolution shares across positions.
- *Within step 3.* It is the baseline the rest of the project must beat: rung 5, 82.2%
  (83.2% with the step 4 stopping rule, insight 2), 94,697 parameters, a median of 0.0275 ms per
  image on CPU and 0.0086 on GPU over its 20 runs for a whole-split `predict_fn`.
- *For the whole project.* It justifies a convolutional model (the spec asks for a deep
  learning classifier, the baseline did not have to be one) with evidence rather than
  convention, and sets the efficiency reference for steps 4 and 5.

**2. Early-stopping patience, not training randomness, drove the seed spread (Lead).**

- *Finding.* With patience 10, rung 5's ten seeds spread from 79.70% to 83.85% (SD 1.42 pp).
  The three lowest seeds were the three that stopped earliest (best epochs 19, 23, 28) while
  training accuracy was still 80–83%: they stopped on a plateau, still underfitting. With
  patience 30 the same ten seeds reach 83.17% (SD 0.51 pp, 95% interval 0.35–0.94; range
  82.32–83.94%), +0.96 ± 0.41 pp on average; the worst seeds gain 2.8 and 3.8 pp, three seeds
  are unchanged. Four seed-0 screens that had stopped early also recover 3–5 pp at patience
  30 and land within 0.6 pp of rung 5. Six of the ten patience-30 runs still hit the
  100-epoch cap with best epochs 73–94.
- *Interpretation.* A constant-learning-rate convnet without normalisation layers climbs
  through plateaus; a short patience turns that into a lottery. The single-run SD measured
  under patience 30 (0.51 pp) is the project's own training noise: two SDs (1.0 pp) is the
  threshold for one pair of runs (rule 1) and 2 × 0.51/√5 = 0.46 pp the tie band for
  five-seed means (rule 3), which confirms the provisional 0.5 pp.
- *Within step 3.* It changed what the step's own comparisons mean: differences measured at
  patience 10 between models that stop at different times mix architecture with stopping
  luck (the five-seed "wins" of the 4-block and crop screens rest mostly on rung 5's seed 1).
- *For the whole project.* Step 4 on uses patience 30 and up to 200 epochs; the tie band and
  X = 0.5 pp now rest on a measured SD (to be re-measured on the step 4 model).

**3. A trained model confirms that the labels above τ carry no signal (Lead).**

- *Finding.* On the 238 validation images above τ, every rung scores at chance (five-seed
  means 10.25–11.93%; seed-0 exact binomial tests against 1/9 give p = 0.47–1.00), while
  accuracy on the images at or below `transition_low` rises from 26.14% (rung 1) to 90.92%
  (rung 5); the transition zone sits between (about 51% for the convnets). Under patience 30
  the rung 5 mean above τ is 12.3%. A model trained on permuted labels scores 11.64%.
- *Interpretation.* The step 1 conclusion (open-set images with random labels) now holds for
  models that learn: better models gain on clean images and nothing above τ. Caveat: a
  larger model might still find weak signal; step 4 rechecks it.
- *For the whole project.* The expected ceiling of about 91% stands; validation accuracy is
  bounded by the clean share, so progress is read on the clean band as well as overall.

**4. Telling the convnet where it is in the spectrum helps by about 1 pp, by either route (Supporting).**

- *Finding.* Over five paired seeds: CoordConv coordinates (u, v, and the radius r) on the
  global-average-pooling convnet +0.98 ± 0.41 pp; a Flatten head (position-specific weights)
  instead of global average pooling +1.14 ± 0.39 pp; both together add nothing further (+0.31
  ± 0.62 pp against CoordConv alone). With patience 30 the (u, v)-only variant reaches 83.36%
  at seed 0, within 0.6 pp of (u, v, r).
- *Interpretation.* In a Fourier spectrum position is frequency; global average pooling
  throws absolute position away (only padding leaks some back, Islam et al. 2020), and
  either route gives it back. This is the project's evidence that the domain matters for
  architecture.
- *For the whole project.* Keep one position route in steps 4 and 5; choose by cost (CoordConv
  adds 864 parameters; Flatten adds about 17,000).

**5. Cheaper inputs that cost little accuracy: candidates for step 5 (Supporting).**

- *Finding.* The central 16 × 16 crop ties rung 5 over five seeds (82.82 ± 0.63%, +0.19 ±
  0.82 pp paired) with 4.0× fewer FLOPs and about 3× faster CPU inference (0.0090 against
  a median of 0.0275 ms per image, and faster than every one of the 20 rung 5 runs); the
  20 × 20 crop (patience 30, seed 0) reaches 83.85%, within
  0.1 pp of rung 5, at 0.0113 ms per image; `valid` padding halves FLOPs at −0.20 pp (seed 0,
  p = 0.61); the half-plane input (patience 30) is 0.60 pp behind at half the FLOPs. Removing
  normalisation costs 4.95 pp (p ≈ 10⁻²⁸); per-pixel normalisation ties.
- *Interpretation.* Step 1 predicted this: the central 16 × 16 holds 67% of the between-class
  variance. Most single-seed screens are within noise, so these are candidates, not results.
- *For the whole project.* Step 5's shrinking starts from these, re-tested on the final model
  with five seeds.

**6. The measurement harness is exact and reproducible (Supporting).**

- *Finding.* With deterministic operations, re-running the whole notebook reproduces every
  run exactly (omp's fresh re-execution: 65 of 65 identical prediction vectors); the
  overhead is 1.03× on an idle machine. FLOPs from the graph profiler agree with hand counts
  within 0.6–11% (the profiler also counts biases, normalisation, and softmax). A compiled
  batched `predict_fn` is 2.5× faster on GPU than `model.predict` with identical outputs. A
  `.keras` file without optimiser state is 2.84× smaller. CPU timings taken while another
  workload ran were up to 5× slow, so all timings come from one idle-machine execution. Even
  then timing is noisy: the 20 rung 5 runs time one architecture, yet their CPU time ranges
  from 0.0232 to 0.0334 ms per image (median 0.0275, a 1.4-fold range; GPU 0.0078 to 0.0093),
  so a smaller CPU gap between two models is not a real difference (rung 4 and rung 5 do not
  differ). The code printed in the report, run as printed, reproduces three logged runs
  exactly (omp's check, 28/11: rung 5 seeds 1 and 8, rung 4 seed 4; 4,502 of 4,502 predictions
  and the full validation-accuracy history).
- *Caveat on the single-seed screens.* Seed-0 results at patience 10 share the limitation of
  insight 2: a low score can be a slow learner stopped early or at the 100-epoch cap (the
  two-block convnet reached its best epoch at epoch 100). Only the four screens re-run at
  patience 30 are free of it.
- *For the whole project.* Every later number uses this harness; the timing rule (idle
  machine) and the inference-only `.keras` file carry into Cell 2 and step 6.

**7. Sanity checks passed before any number was trusted (Brief).**

- Initial loss equals ln 9 = 2.1972 with a zeroed output layer; 32 clean images are
  overfitted to 100%; all-zero inputs and permuted labels give the majority rate (11.64%);
  `Normalization` statistics equal the training set's; saved and reloaded models predict
  identically.

### Order in the report

- **Section 5 (Training Methodology):** the common protocol and the measurement harness (6),
  the sanity checks (7), then the stopping rule and the measured seed noise (2), which set the
  protocol for later steps.
- **Section 6 (Experiments and Results), baseline part:** the references and the ladder (1);
  the per-band check (3); position (4); the candidates for step 5 (5); then what step 4
  inherits.

### Tried in the notebook, mentioned briefly (step 3)

- **Dense widths and depths** (32, 64, 256 units; two and three hidden layers): 68.3–69.7% at
  seed 0; two layers +1.64 pp over rung 3 (p = 0.006) but still below 70%.
- **Convnet width and depth** (seed 0): half width 78.41% (24,313 parameters); two blocks
  76.79%; double width 78.70% at patience 10 and 83.78% at patience 30 (373,705 parameters, no
  gain); four blocks 83.53 ± 0.42% over five seeds (391,017 parameters; +0.89 ± 0.52 pp,
  driven by rung 5's early-stopped seed 1).
- **Input transforms:** √x 82.43%, log(1 + x) 82.67%, log(1 + 10x) 80.08% at seed 0, all below
  rung 5's seed 0 (−1.2 to −3.8 pp).
- **Optimiser, batch size, stopping monitor** (seed 0, paired with rung 5 seed 0): RMSprop
  −0.31 pp, batch 64 −0.49, batch 256 −1.18, stopping on validation loss −0.07: no gain.
- **Coordinate subsets:** r only 79.65% at seed 0 (patience 10).
- **Determinism off** (one run): 1.03× faster per epoch, different predictions.
- **The first screen comparison** against the ten-seed mean (unpaired) was replaced by paired
  comparisons; it had credited every seed-0 screen with rung 5's lucky seed 0.

## Step 4: Scale up until it overfits (Sections 4 and 6; budget 2.5 + 1.5 pages)

Written 29/11 from `notebooks/04_capacity.ipynb` (94 runs: the build `bf63fc8` and the fix round
`9b6cce4`; every accuracy recomputed and three runs retrained exactly by omp). Ranking approved by
the student on 29/11. Protocol: patience 30, at most 200 epochs, Adam 1e-3, no
regularisation, arm A. "Five-seed" means seeds 0–4, compared paired.

### Ranked insights

**1. Capacity saturates near 0.3 million parameters, and that model is the main model (Lead).**

- *Finding.*
  - A grid of plain CoordConv convnets (3 or 4 stages, base width 16, 32, or 64, one or two
    convolutions per stage; 24,313 to 4,690,569 parameters) rises from 82.25% to a plateau.
  - The 3-stage, width-32, two-convolution model (288,457 parameters) reaches 84.48 ± 0.11%
    over five seeds (84.44 ± 0.26% over ten), +1.12 ± 0.17 pp over the step 3 model under the
    same protocol.
  - Four times the width (1,148,297 parameters) adds nothing (−0.03 ± 0.18 pp).
  - A fourth stage (4 × 4 final map) is worse than three (8 × 8) only with two convolutions
    per stage, at widths 32 and 64 (seed 0: 84.50% against 84.18%, 84.90% against 84.23%);
    with one convolution per stage the pairs are within noise, and at width 16 four stages lead
    (five seeds: 82.77% against 82.25%). Corrected 29/11 at omp's review of the report draft.
  - The most accurate model of any family, a mini-Xception with 2,147,385 parameters, is
    +0.30 ± 0.09 pp better: a real gap but under X = 0.5 pp, at 7.4 times the parameters and
    10.9 times the CPU time.
- *Interpretation.* Beyond about 0.3 M parameters, extra capacity buys memorisation, not
  accuracy (insight 3), which points to label noise rather than capacity as the limit.
- *Decision (the student, 29/11).* The main model for step 5 is the 288,457-parameter convnet;
  the mini-Xception stays as the accuracy ceiling and a possible distillation teacher.

**2. BatchNorm's moving statistics made BN models look worse than they were (Lead).**

- *Finding.*
  - In the first build, every BN model's validation accuracy jumped between epochs (for
    example 43%, 71%, 64%) while its training-mode accuracy rose smoothly. Early stopping
    then picked epochs after the model had memorised all 1,050 random-label training images.
  - On the same weights over 12 epochs, accuracy was 19–71% with Keras's moving statistics but
    81–84% with statistics re-estimated on 10,240 training images at the current weights
    (PreciseBN; Wu & Johnson 2021). A shorter moving average (momentum 0.9) did not fix it.
  - Re-run with PreciseBN validation, the 0.3 M BN models peak at epochs 11–14 instead of 83–171.
    They still trail the plain model by 0.56–0.79 pp over five seeds; the large BN models
    become the most accurate (mini-Xception 84.78 ± 0.23%).
- *Interpretation.* The moving average is stale when the weights change fast under Adam at a
  constant learning rate. It was a measurement error, not a property of BN, and it reversed a
  conclusion.
- *For the whole project.* Any BN model is validated with PreciseBN. The main model has no BN,
  so Cell 2 and step 6 are unaffected.

**3. Where the models overfit, and what they memorise (Supporting).**

- *Finding.*
  - Validation loss reaches its minimum earlier as capacity grows: epoch 177 at 24 k
    parameters, 63 at 95 k, 18 at 288 k, and 8 above 1.1 M. Afterwards it rises up to 3.4-fold
    (to 1.71 at epoch 200 on the 4.7 M model).
  - Validation accuracy stays nearly flat while the loss rises, which is why early stopping
    monitors accuracy.
  - Training accuracy on the 1,050 random-label images starts near 11% and climbs after the
    best epoch: to 64% at the main model's last epoch (seed 0) and to 78–100% in models above
    1 M parameters. At the main model's best epoch it is 21% (median of ten seeds).
  - Validation accuracy above τ stays at chance in every run (2,546 of 22,372 pooled over 94
    runs, 11.4%; chance 11.1%), even for models that memorised all random training labels.
- *Interpretation.* Memorised random labels do not transfer. The overfitting the book asks
  for is real, and early stopping on accuracy keeps most of it out of the chosen weights.
- *For the whole project.* Step 5 regularisation and cleaning aim at the memorisation phase;
  their effect is read on the clean band and on the random-label training accuracy.

**4. The compact frontier: a 75 k-parameter model 1 pp behind (Supporting).**

- *Finding.*
  - A 3-stage residual model at width 16 without BN (75,545 parameters) reaches
    83.47 ± 0.21% over five seeds: −1.00 ± 0.11 pp from the main model, with 3.8 times fewer
    parameters and 3.2 times less CPU time (0.025 against 0.081 ms per image).
  - It ties the step 3 model (+0.12 ± 0.21 pp) with fewer parameters and half its seed spread.
  - The smallest grid model (24,313 parameters) is 2.23 ± 0.21 pp behind the main model and
    seven times faster.
- *Decision (the student, 29/11).* It is the compact model carried into step 5.
- *For the whole project.* Step 5 decides the trade between the two models with the
  regularised numbers. Accuracy is ranked, and so are parameters and time.

**5. Speed follows neither parameters nor FLOPs alone, and timing needs care (Supporting).**

- *Finding.*
  - Interleaved timing (21 alternating rounds, one process) gives each model's median CPU time
    with an interquartile range of about 6–18% of the median.
  - The four-stage width-16 model has more parameters than the step 3 model (98,745 against
    94,697) yet is 1.7 times faster, because its first stage has half the channels at full
    resolution.
  - The mini-Xception's separable convolutions and BN make it 10.9 times slower than the main
    model at 6.7 times the FLOPs.
- *For the whole project.* Speed claims rest on interleaved timing, and close calls use the
  interquartile range (decided 28/11).

**6. The main model's seed noise sets a finer tie band (Supporting).**

- *Finding.* Over ten seeds the main model's single-run SD is 0.261 pp (95% CI 0.180–0.477),
  so two standard errors of a five-seed mean are 0.23 pp, half of step 3's 0.46.
- *Decision (the student, 29/11).* Changes that add no parameters or time are a tie under
  0.25 pp; changes that make the model larger or slower are judged by X = 0.5 pp; the cleaning
  gate is unchanged. Section 3.3's rule 3 is updated.

**7. Free exploration found nothing better than the plain model (Brief).**

- Thirteen seed-0 ideas on the residual model, each within the theme and paired with its base:
  - squeeze-and-excitation 84.63%;
  - polar coordinates matching the spectrum's symmetry 84.56%;
  - GroupNorm 84.36% and LayerNorm 84.21% (batch-independent, so unaffected by insight 2);
  - width 48 and 64, and two blocks per stage, 84.34–84.74%;
  - a 5 × 5 stem 84.05%;
  - GAP and max pooling together 83.92%;
  - stride-2 convolutions 83.81% at 40% less CPU time;
  - a ConvNeXt-style block 82.90%;
  - pre-activation ResNet-20 82.21% (BN, stale statistics).
- None beat the five-seed main model. Stride-2 downsampling and squeeze-and-excitation are
  leads for step 5's shrinking.

### Order in the report

- **Section 4, Model Architecture (2.5 pages):**
  - the capacity curve and the choice of the main model (1), with one grid figure and the
    printed builder;
  - why it has no BN (2, short, with the PreciseBN table);
  - the compact model (4);
  - parameter counts per layer for the main model.
- **Section 5, Training Methodology:** the PreciseBN rule in one paragraph (2), and the
  ten-seed noise with the split tie band added to the seed-variance part (6).
- **Section 6, step 4 part (1.5 pages):** overfitting and memorisation, with one figure of
  learning curves and the random-label accuracy (3); speed against size, with one figure or
  table (5); the exploration in one table row each, or one paragraph (7).

### Tried in the notebook, mentioned briefly (step 4)

- **Plain grid points off the frontier** (seed 0): 4-stage models at widths 16, 32, 64 with one
  or two convolutions, 83.19–84.23%.
- **CIFAR ResNet-20 at widths 8, 16, 32, 40 and mini-Xception at four sizes**, first evaluated
  with stale moving statistics (superseded); with PreciseBN: ResNet-20 w16 83.56%, w40
  84.33 ± 0.26%; mini-Xception m 83.85%, l 84.78 ± 0.23%.
- **Full-length 200-epoch runs** of the largest model of each family: validation loss up 2.1–3.4
  times from its minimum while validation accuracy stays within 0.7 pp of its best.
- **Conditional learning-rate check:** its rule did not fire (large models were not worse, and
  no oscillation above 2 pp), so no extra runs.
- **Callback overheads:** overfitting diagnostics +11.7% per epoch (re-measured in the fix-round
  execution; +7.2% in the build); PreciseBN validation +4.0%.

## Step 5: Regularise, tune, and shrink (Sections 4, 5, and 6.3; budget 3 pages for 6.3)

Written by omp on 1/12 from `notebooks/05_tune.ipynb` and `artifacts/experiments.csv` (every
accuracy recomputed from the saved predictions at each stage review). The ranking is approved
by omp under the student's 1/12 delegation. "Paired" compares the same seeds; "ten-seed" means
seeds 0–9. All
accuracies are on the 4,502 validation images, read at each run's best validation epoch
unless "fixed-epoch" is stated.

### Ranked insights

**1. The training recipe, not the architecture, carries most of the step's gain (Lead).**

- *Finding.* On the step 4 main model (288,457 parameters, unchanged), five paired seeds each:
  - AdamW with decoupled weight decay 1e-4, learning rate 3e-3, and cosine decay over 60
    epochs after a 5-epoch warm-up: +0.60 ± 0.06 pp (5 of 5 seeds);
  - an exponential moving average of the weights (EMA, decay 0.99), evaluated at every epoch:
    +0.61 ± 0.07 pp more (5 of 5); 85.69 ± 0.13% in total, +1.21 ± 0.06 pp over step 4;
  - mixup (α = 0.2) with a random radial frequency mask: +0.54 ± 0.13 pp more (5 of 5),
    86.23 ± 0.21%. Alone, the mask gives +0.45 ± 0.13 pp and mixup +0.20 ± 0.09 pp.
- *What did not help, with the reason.*
  - SWA over the last 30 epochs: −0.28 ± 0.10 pp against the same schedule without it.
  - SGD with Nesterov momentum diverged at learning rates 0.05 and 0.1 (one seed at 0.05 fell to
    chance; the five-seed mean is 72.35 ± 26.71%).
  - Longer training (patience 60, up to 400 epochs) gave +0.00 pp at a constant rate and
    +0.20 pp with the schedule (seed 0), and cosine schedules of 150 and 300 epochs with
    augmentation gave nothing (5H H1). Longer training without augmentation only memorises
    the random labels (step 4 insight 3).
  - Label smoothing (−0.05 ± 0.15 pp), bootstrapping (+0.01 ± 0.08 pp), GCE and SCE (seed 0,
    −0.40 and −0.16 pp), dropout and spatial dropout (+0.15 ± 0.10 pp at best): ties or losses.
- *Interpretation.* The step 4 model was under-optimised, not under-sized: a schedule and
  weight averaging reduce the variance between runs that the step 4 five-seed vote exposed
  (+1.8 pp from voting), and the two augmentations act on the clean band (94.79% against 93.0%).
- *For the whole project.* Every later model trains with this recipe. Section 5 states it as
  the final training method; Section 6.3 shows the ladder.

**2. The stored spectra are log-compressed; undoing the compression is the largest lever found
by understanding the data (Lead).**

- *Finding.*
  - Pixel values follow a log curve: `expm1(6·X)`, with the DC pixel removed and each image
    scaled to unit L2 norm, restores a linear magnitude. Untrained 1-nearest-neighbour accuracy
    on the same split rises from 65.70% to 82.52% (clean band 71.41% to 90.81%); the squared
    input used until then reaches 80.43%, a partial decompression.
  - Inside the model: the autocorrelation of the squared input (inverse Fourier transform of
    the squared magnitude, computed by a fixed layer) gained +0.26 ± 0.05 pp over the spectrum
    (5 of 5 seeds; +0.23 to +0.29 pp at every model size, 33 of 40 paired seeds), while the
    zero-phase inverse lost 1.22 pp (seed 0).
  - The decompressed autocorrelation is better again: swapping it back to the squared input
    costs 0.36 pp at seed 0, and C-simple (decompressed, 158,857 parameters) beats the
    squared-input model of the same size (162,777) by +0.33 ± 0.07 pp (9 of 9 paired seeds;
    the two also differ in width layout and epochs).
- *Origin.* Found by an agent session the student ran outside the workflow (insight 7), then
  verified by omp without training and reproduced in the repository before adoption.
- *Interpretation.* A convolution compares local differences; on a log scale the strong
  low-frequency peaks are flattened and the texture that separates `f` from `k` is compressed.
  The autocorrelation turns the spectrum into a spatial pattern whose local structure is
  what the convolution can use.
- *Limits.* The compression curve is inferred from the data (the factor 6 fits the stored
  range), not documented; the gain is measured, the mechanism is an interpretation.
- *For the whole project.* Every finalist uses the decompressed autocorrelation input, as a
  fixed layer inside the saved model (no learned weights, no external code at inference).

**3. The final model: half the parameters and twice the speed for a third of a point (Lead).**

- *The model.* A plain CoordConv convnet of three stages at widths 24, 48, and 96 on the
  decompressed autocorrelation input: 79,737 trainable parameters, 33.8 M FLOPs per image. It
  is distilled in one generation from ten copies of the width-34 model (C-simple + shot
  noise), so Cell 1 trains 11 models of one architecture family with one recipe.
- *Candidates within X = 0.5 pp of the most accurate ten-seed mean* (CPU FP32 accuracy over
  ten seeds; interleaved CPU median over 21 rounds, whole validation split; Cell 1 cost):
  - A-simple + shot noise: 87.14 ± 0.11%; 158,857 parameters; 0.108 ms per image; 11 models,
    about 74 CPU minutes;
  - mini-Xception with BN, folded: 87.08 ± 0.18%; 97,241; 0.120 ms; 1 model, 22 minutes;
  - C-simple + shot noise: 86.89 ± 0.13%; 158,857; 0.108 ms; 1 model, 9 minutes;
  - width 24 distilled from the T4 teachers: 86.79 ± 0.16%; 79,737; 0.053 ms; 11 models, 68
    minutes. From the C-simple teachers: 86.83% at two seeds (−0.03 pp paired, a tie).
- *The choice (Decisions, 1/12).* The criteria were fixed before the timing existed: accuracy,
  parameters, CPU time, Cell 1 cost, seed spread, inference-side complexity. Against the most
  accurate candidate the final model has half the parameters and is 2.1 times faster on CPU,
  for −0.35 ± 0.06 pp (0 of 10 seeds): 15.9 ± 2.5 validation images per run, 14.9 of them in
  the clean band and spread over the classes. For one run of each on a new set of this size
  the gap is 0.35 ± 0.32 pp, so the smaller model ties or wins about 13% of the time.
- *Against earlier steps.* +2.35 pp over the step 4 main model (84.44% over ten seeds) with
  3.6 times fewer parameters, and fewer parameters than the step 3 baseline convnet (94,697).
- *Speed does not follow FLOPs.* The mini-Xception has 28% fewer FLOPs than the width-34
  model but is 11% slower on CPU, 57% slower on GPU, and 70% slower at batch 1; its separable
  convolutions cost more per operation. It is therefore dominated: slower than the most
  accurate model, and larger and slower than the final one. The per-run timings logged during
  GPU training were off by up to 3 times for one architecture, so only the interleaved
  figures are used.
- *The accuracy of record and its optimism.* Every figure above is read at the epoch with
  the best validation accuracy. At one fixed epoch for all seeds the means are about 0.2 pp
  lower (A-simple + shot noise 86.93%, mini-Xception 86.88%, C-simple + shot noise 86.69%,
  width 24 from T4 86.61%, or 86.66% at the end of the schedule over six seeds); order and
  gaps are unchanged. Step 6 trains on training plus validation and cannot stop on
  validation, so the final pipeline was rehearsed on the training split with fixed epochs and
  no early stopping: ten width-34 teachers stopped at epoch 60 (86.69 ± 0.24% each, 87.23% as
  an ensemble), then the width-24 student for its full 100-epoch schedule. Over five student
  seeds it scores **86.69 ± 0.18%** in CPU FP32 (clean band 95.33%); the mean curve varies by
  0.05 pp over the last ten epochs, so the stopping point is not a tuned quantity. This
  figure, not the best-epoch one, is the estimate of test accuracy before the gain from
  adding the validation images. Cell 1 for this pipeline takes 23.6 GPU minutes, or about 63
  CPU minutes by measured seconds per epoch.
- *Where the final model's errors are* (rehearsal, mean of five seeds): 599 of 4,502, of which
  206 are above τ (212 expected at chance), 215 in the transition band, and 177 in the clean
  band; 62 of the clean errors are `f`↔`k`. Clean recall is 95.5–98.5% for seven classes and
  90.5% and 89.8% for `f` and `k`.
- *Deployment.* CPU FP32 and the GPU's default TF32 give ten-seed means within 0.007 pp over
  193 models, with at most 3 of 4,502 predictions changed. `predict_fn` uses batch 1,024
  without XLA: predictions are identical in every setting, larger batches are faster (0.058,
  0.052, and 0.049 ms per image at batch 256, 1,024, and the whole split), and XLA is 35–52%
  slower on plain models. Batch-1 latency on CPU: median 0.78 ms, 90th percentile 0.97 ms.
- *BatchNorm, the alternative not chosen.* With PreciseBN validation and the step 5 recipe,
  the BN mini-Xception beats the plain width-34 model by +0.38 ± 0.07 pp (9 of 10) where step
  4 had BN models 0.56–0.79 pp behind. Folding BN into the convolutions is exact in FP32
  (at most 1.8e-6 in probability; 0 or 1 of 4,502 predictions changed). It loses on speed.

**4. Handling the label noise does not raise measured accuracy, and the reason sets the ceiling
(Lead).**

- *Finding.* Every family of noise handling was tried, and none passed its gate:
  - cleaning by the step 2 bands (5A): on the main model dropping above τ gives −0.08 ± 0.13 pp
    and the wider cut −0.04 ± 0.14 pp; the best arm (drop above τ plus label smoothing) gives
    +0.38 ± 0.21 pp, under the gate (> 2 SE and ≥ 0.5 pp). On the compact model label smoothing
    passed (+0.89 ± 0.20 pp) and was kept for it;
  - noise-robust losses (GCE, SCE, bootstrapping): ties or losses (insight 1);
  - Forward-T loss correction: it lowers memorisation of the random labels (training accuracy
    above τ at the selected epoch 14.6% against 23.1%) but costs 0.23 ± 0.06 pp (5 of 5);
  - routing images flagged above τ to the majority class at inference: −0.01 pp;
  - 5J, two seeds each against C-simple + shot noise (86.90%): a class-dependent Forward-T for
    `f`↔`k` −0.00 pp; co-teaching −0.06 and −0.27 pp; relabelling or dropping the 187
    confidently flagged `f`↔`k` training images −0.11 and −0.21 pp; APL −0.95 pp (its 1:1
    setting diverges); a reduced DivideMix −1.02 pp.
- *Independent check of the noise bands.* DivideMix's two-component mixture on per-sample
  loss, which never sees τ, marks as noisy 100% of the 1,050 training images above τ, 59% of
  the transition band, 7–8% of the clean band, and 58–64% of the 187 `f`↔`k` flags. Five-fold
  confident learning (5A) gives out-of-fold accuracy 92.2% clean, 47.1% transition, and 11.2%
  above τ (chance 11.1%).
- *Why it cannot help the measured score.* Validation and test carry the same noise as
  training: 238 validation images above τ are random labels, so about 212 errors are fixed;
  the transition band is partly random. Of the 87 clean `f`/`k` images that at least half of 25
  tuned models miss, 34 are confident disagreements with the label (opposite class ≥ 0.70)
  and 12 are coin flips, so most of that error is label disagreement that training cannot
  remove. A 25-model ensemble reaches 86.89% (clean 95.42%).
- *Ceiling.* Treating above-τ errors at chance and the ensemble's transition errors as fixed
  leaves 90.6% even with zero clean errors, and 89.3% after the 60 clean images all 25 models
  miss. The final model's 87.1% is about 2 pp under that bound, and the remaining clean-band
  errors are concentrated in `f`/`k`.
- *For the whole project.* Training uses all images with their given labels. The report
  states the expected test accuracy and its band from this argument; Section 7 tests it.

**5. Distillation gains about a quarter point, but Cell 1 must train its teachers (Supporting).**

- *Finding.*
  - Ten-model ensemble teachers (temperature 2) raise the 288,457-parameter model by
    +0.27 ± 0.09 pp (5 of 5); A-simple beats C-simple by +0.26 ± 0.04 pp (10 of 10).
  - A second born-again generation adds +0.09 ± 0.11 pp, and distilling into the narrow
    autocorrelation models does not help (seed 0: −0.27 and −0.02 pp). Out-of-fold soft
    labels as the teacher lose (seed 0: 85.41% against 86.63% for the ensemble teacher).
  - On the decompressed input at width 24, one generation of distillation from ten width-34
    models gives 86.83–86.86% against 86.52% standalone (seeds 0 and 1); a second generation
    (21 models in Cell 1) adds nothing (−0.01 ± 0.06 pp over ten seeds).
- *Cost.* Cell 1 may use only the dataset, so a distilled model must train its ten teachers
  too: 11 models instead of 1 (ten teachers of about 1.6 GPU minutes each and a 3.9-minute
  student for A-simple + shot noise, against 14 minutes for `minixcep_bn_simple`).
- *For the whole project.* Distillation is how the final model reaches the accuracy band
  with half the parameters (insight 3); its cost is Cell 1's training time, not inference.

**6. Augmentation: one survivor out of 29, after correcting for regression to the mean
(Supporting).**

- *Finding.*
  - Twenty-nine training-only augmentations, each keeping DC and the point symmetry, were
    screened at two seeds on C-simple, plus repeated augmentation (2, 4, 8 views) and
    oversampling of clean `f` and `k`.
  - Adding a random layer changes the random stream, so seed pairing does not hold. The base's
    seeds 0 and 1 sat 0.12 pp under its ten-seed mean, and the 29 screens gained +0.11 pp on
    average. Re-ranked against the ten-seed mean, four stood clear; stacking them never beat
    shot noise alone, and TrivialAugment and RandAugment added nothing.
  - Shot noise, confirmed at ten seeds: +0.20 pp on C-simple (about 3 SE, 7 of 10 wins) and
    +0.18 ± 0.05 pp on A-simple (9 of 10); 86.94% at two seeds on `minixcep_bn_simple`, so no
    gain there.
  - Negative controls confirm step 1's symmetry analysis: a left–right flip −0.98 pp, a 90°
    rotation −0.76 pp.
  - Test-time augmentation over five small rotations lowers accuracy on all four finalists
    (−0.12 to −0.26 pp) at five times the inference cost.
- *For the whole project.* A method point for Section 6.3 and the reproducibility section:
  screens are ranked against a ten-seed base mean when pairing is broken.

**7. Outside results are adopted only after reproduction, and ablation removed two of their
parts (Supporting).**

- *Finding.* Champions A and C from the outside agent session (insight 2) reproduced within
  −0.03 and +0.04 pp over seeds 0–4. Ablations then removed Forward-T (+0.23 ± 0.06 pp
  without it, five seeds) and the inner-disk branch (−0.00 ± 0.11 pp, 2,624 parameters
  saved); together +0.26 ± 0.06 pp at ten seeds, giving C-simple and A-simple.
- *For the whole project.* Section 8 and the AI-use statement describe the session and this
  rule.

**8. Shrinking and speed probes (Brief).**

- In-model centre crops of 24, 20, and 16 pixels and stride-2 downsampling on the main model:
  0.71–0.87 pp below the base at seed 0, at 1.4 to 3.5 times less CPU time.
- Width 24 of the main model (162,777 parameters): −0.14 ± 0.03 pp (0 of 5 seeds).
- Compact model: width 12, crops of 20 and 16, stride-2, and squeeze-and-excitation reach
  84.3–84.9% at seed 0, against 85.14 ± 0.14% for the distilled compact base; the 24-pixel crop
  ties it (+0.18 ± 0.14 pp) at 1.4 times less CPU time; width 20 (117,549 parameters) reaches
  85.68 ± 0.19% over ten seeds.
- Pretrained MobileNetV3Small (ImageNet; feature extraction and two-stage fine-tuning): at best
  80.32% at 897,161 trainable parameters, 6.18 pp below the tuned main model at seed 0.
- Out with measured reasons: int8 (Keras 3.15 does not quantise `Conv2D`), float16 (1.71
  times slower on this CPU), unstructured pruning (dense kernels give no speed-up).

**9. Re-tuning on the new input found nothing beyond screening noise (Brief; 5K).**

- Ten hyperparameter settings and two activations at two seeds each on C-simple + shot noise
  (86.90%): the best are EMA 0.997 and 0.99, 150 epochs, batch 64, and SiLU at 87.03–87.11%;
  batch 256 diverges on one seed. With about 20 screens and a standard error of 0.11 pp for a
  two-seed mean, the largest gain expected by chance is about +0.2 pp, so none is confirmed.
- Standalone widths: 16 (35,881 parameters) 86.04%; 20 (55,649) 86.56 ± 0.12% over eight
  seeds; 24 (79,737) 86.52%; 28 (108,145) 86.90% over three seeds; 34 (158,857) 86.90%;
  40 (219,289) 86.77%. Distilled width 20: 86.46%, below the X band.

**10. Exploration that did not pay (Brief).**

- Polar and log-polar inputs −1.09 and −0.84 pp; centre zoom −0.60 pp alone and −0.24 pp as a
  second branch; dilated last stage −0.16 pp; compact bilinear (second-order) pooling −0.02 pp
  (seed 0, against the base at the same seed).
- Model soups from the born-again model: greedy +0.18 pp and uniform −0.02 pp at seed 0.
- Small dual-input ensembles packaged as one model: 86.39 ± 0.16% over ten seeds at 226,658
  parameters, below the single decompressed models.

### Order in the report

- **Section 4, Model Architecture:** the final model (insight 3): the decompression and
  autocorrelation layer (2), the three-stage architecture with its parameter table, and the
  width curve that places it (9). The step 4 capacity material is cut to make room (its rank
  stays in step 4).
- **Section 5, Training Methodology:** the final recipe in one table with a one-line reason
  per item (1, 6), the one-generation distillation and its Cell 1 cost (5), the fixed epochs
  and the selection optimism (3), TF32 and the CPU FP32 rule.
- **Section 6.3, step 5 (3 pages):**
  - the ladder from 84.48% to the finalists in one table (1, 2, 3);
  - the decompression evidence (2);
  - noise handling and the ceiling (4), with the test-side half in Section 7;
  - the augmentation sweep and its correction (6) and distillation (5), one paragraph each;
  - the finalist table with timing and the rule (3);
  - insights 7–10 as rows of one table, linked to the notebook.

### Tried in the notebook, mentioned briefly (step 5)

The complete list is `artifacts/step5_inventory.csv` (all 242 logged configurations of step 5
and 8 analyses, each mapped to an insight above) and the lever ledger
`artifacts/step5_lever_ledger.csv` (169 rows with the reason for each lever that did not
help); the notebook prints both. omp checked that every logged configuration appears.

## Step 6: Final evaluation (Section 7; budget 2.5 pages)

Written by omp on 1/12 from `notebooks/06_final.ipynb` (`7d36336`) and its artifacts. omp
recomputed the test accuracy, the band counts, and the `f`/`k` confusions from the saved
predictions, and reloaded the submitted file on CPU: 4,502 of 4,502 predictions match the
saved ones. Ranking approved by omp under the student's 1/12 delegation. The timing figures
are provisional until they are repeated on a machine with no other load.

### Ranked insights

**1. Test accuracy is 86.38%, as expected before the test was opened (Lead).**

- *Protocol.* The frozen pipeline (ten width-34 teachers at 60 epochs, the width-24 student at
  100 epochs, seed 0) was trained on the 25,498 training and validation images. An
  expectation was committed before the test split was read (`02436e6`): centre 87.0%, 95%
  interval 85.9% to 88.1%. The test split was then scored once, on CPU in 32-bit precision,
  through `predict_fn`.
- *Result.* 3,889 of 4,502 correct: **86.38%**, 95% Wilson interval 85.35% to 87.35%, inside
  the recorded interval and 0.31 pp below the validation rehearsal (86.69 ± 0.18%).
- *Where the difference lies.* Clean band 95.41% on test against 95.33% on validation; above
  τ 14.01% against 13.28% (both at chance); transition band 48.01% against 53.72%. Weighting
  the validation band accuracies by the test band counts (3,793 clean, 502 transition, 207
  above τ, against 3,799, 465, and 238) predicts 86.92%, so the band mix favours the test by
  +0.22 pp and the accuracy within bands costs −0.54 pp, nearly all in the transition band.
  The test transition band also lies nearer τ (34.5% of it above a `line_ratio` of 2.50
  against 31.4%), where more labels are random.
- *Interpretation.* The clean-band agreement shows no sign that step 5's many comparisons
  overfitted the validation split. The gap is in the band whose labels are partly random.
- *Limits.* One run on one test set: the 0.2 to 0.4 pp expected from 21% more training
  images cannot be seen or ruled out (clean band +0.08 pp). The instructor set may have a
  different band mix; with the same noise the expected accuracy is 86% to 87%.

**2. What the errors are (Lead).**

- 613 errors: 178 above τ (of 207 images, where no model can beat chance), 261 in the
  transition band, and 174 in the clean band.
- Of the 174 clean errors, 71 are confusions between `f` and `k` (36 one way, 35 the other),
  40.8%; 19 of the 24 most confident clean errors are of this kind.
- Clean-band recall is 95.5% to 99.1% for seven classes, and 88.4% and 88.2% for `f` and `k`.
- This is the profile the validation rehearsal showed (177 clean errors, 62 `f`/`k`), and it
  matches step 5's diagnosis that many `f`/`k` errors are confident disagreements with the
  label.
- Figures: the confusion matrix, band accuracy against validation, and a gallery of the most
  confident clean errors.

**3. Efficiency of the submitted file (Lead for the efficiency goal).**

- 79,737 trainable parameters (79,740 in total), 33,755,898 FLOPs per image, 359.3 KB.
- `predict_fn` on the whole test split (batch 1,024, no XLA), median of 21 runs after a
  warm-up: 0.040 ms per image on CPU (180 ms for 4,502 images; first call 257 ms) and
  0.012 ms on GPU (55 ms; first call 1.4 s, which includes GPU start-up).
- Batch-1 latency over 1,000 calls: median 0.76 ms and 90th percentile 0.95 ms on CPU; 0.53
  and 0.72 ms on GPU.
- Hardware: Intel Core i9-14900HX, RTX 4070 Laptop GPU, TensorFlow 2.21.0, Keras 3.15.1.
- Cell 1 trained the 11 networks in 23.4 GPU minutes.

**4. Reproducibility of training: identical under identical conditions, comparable otherwise
(Supporting; Section 8).**

- The self-contained Cell 1 code, run on the training split, reproduced the step 5 rehearsal
  exactly: 4,502 of 4,502 validation predictions for a teacher and for the student.
- A change of 1.2e-10 in one normalisation constant (adapting it on all training images
  instead of the first 4,096 clean ones) changed 292 teacher and 252 student predictions by
  the end of training, with accuracy inside the seed spread (86.67% and 86.52% against 86.65%
  and 86.96%).
- Consequence: Cell 1 on another machine gives a comparable model, not the same weights. The
  `Normalization` layer is numerically the identity here, because the input transform
  already returns zero-mean, unit-RMS images; it is kept so that the saved architecture is
  the one that was validated.

**5. Robustness to small changes of the input (Supporting).**

- On validation, five rehearsal students: Gaussian noise of standard deviation 0.02 costs
  0.14 ± 0.12 pp and 0.05 costs 0.84 ± 0.19 pp; brightness scaled by −5% and +5% costs 0.16
  and 0.02 pp.
- A stress test: shifting the image by one pixel costs 20.4 pp (left or right) and 34.7 pp
  (up or down). The fixed transform assumes the zero-frequency pixel at (16, 16), which holds
  for all 30,000 images (Section 2.1). The model depends on that convention.

**6. Calibration: correct labels, under-confident probabilities (Brief).**

- Mean confidence 73.5% against 86.4% accuracy; expected calibration error 14.0% over 15
  bins. Mixup and the softened distillation targets train the network toward spread-out
  probabilities. The predicted label is unaffected; the probabilities would need rescaling
  before any other use.

**7. Fit on the training data (Brief).**

- 90.39% on the 25,498 training and validation images: 98.41% clean, 56.26% transition,
  23.52% above τ (chance 11.1%), so the final model memorised few random labels.

### Order in the report

- **Section 7.1, Final accuracy:** the protocol and the recorded expectation, the validation
  figure (86.69 ± 0.18%, fixed epochs) and the test figure with its interval, and one table
  of band accuracies on validation and test with the decomposition (1, 7).
- **Section 7.2, Error analysis:** the confusion matrix, the `f`/`k` share, per-class clean
  recall, and a small gallery of confident errors (2).
- **Section 7.3, Efficiency:** one table for the submitted file with hardware and procedure
  (3).
- **Section 7.4, Robustness and calibration:** one small table and two sentences (5, 6).
- **Section 8:** insight 4, with the limits of insight 1.

### Tried in the notebook, mentioned briefly (step 6)

- The equivalence check of Cell 1 against the rehearsal, and the two `Normalization` variants.
- The 16-image `predict_fn` contract check and the safe-mode reload in a fresh process.

## Step 7: Submission (Sections 1, 8, and 9; budget 1.5 + 1.5 + 0.5 pages)

Written by omp on 1/12; approved by omp under the student's 1/12 delegation. The AI-use
statement of Section 9 is the student's own declaration and is confirmed by the student at
the final review.

### Section 1, Objective and Approach (final form)

- The summary of the solution in one paragraph: a 79,737-parameter convolutional network on a
  decompressed, inverse-transformed input, distilled from ten larger copies; 86.69 ± 0.18% on
  validation at fixed epochs and 86.38% on the held-out test split; 0.040 ms per image on CPU.
- The selection rule as it was applied: candidates within X = 0.5 pp of the most accurate
  ten-seed mean, then a choice by criteria fixed before the timings (accuracy, parameters,
  CPU time, Cell 1 cost, seed spread, inference complexity). The text of Section 1.2 must
  describe steps 5 and 6 as they happened, without "(proposal)".

### Section 8, Reflection and Reproducibility, ranked

**1. Limits of the result (Lead).** Accuracy is bounded by the labels, not the model: about
10% of labels are random and the `f`/`k` pair carries confident disagreements, so 86% to 87%
sits about 2 to 3 pp under the ceiling of Section 6.3. One test evaluation has a ±1 pp
interval. The decompression constant is inferred, not documented. The model depends on the
centring of the spectrum (the one-pixel stress test). Timings hold for one machine.

**2. What reproduces, and how exactly (Lead).** Seeds 0 to 9 for teachers and seed 0 for the
student; deterministic operations; the split rebuilt from SHA-256 keys and asserted by
digest; versions listed. On the same machine Cell 1 reproduces the submitted model; a change
of 1.2e-10 in one constant changes about 6% of final predictions at unchanged accuracy, so
other hardware gives a comparable model (step 6 insight 4). GPU training used TF32; final
figures are CPU 32-bit. The versions on which Cell 2 and Cell 1 were run, and the fallback
that reads only the weights when a different Keras cannot parse the saved configuration.

**3. Key insights (Supporting).** Understanding the data paid more than capacity: the
decompressed input and the noise bands. The training method gave more than any architecture
change. Comparisons need a measured noise level: seed variance, broken seed pairing, and
best-epoch optimism each changed a conclusion. Size and speed came from distillation, not
from a cleverer block.

**4. Possible improvements (Supporting).** A labelled audit of `f`/`k` with knowledge of how
the data were generated; fewer or cheaper teachers to shorten Cell 1; temperature scaling if
probabilities are used; input centring estimated by the model if uncentred data were possible.

**5. Cost of Cell 1 (Brief).** Eleven networks; the measured CPU time from the fresh-kernel
run, and the GPU time.

### Section 9, Sources and Acknowledgements

- External code: none copied; every method from outside the course book is cited where used.
- Pretrained weights: MobileNetV3Small (ImageNet) was tried and is not in the final model.
- AI tools, stated plainly: which agents were used and for what (planning and review;
  running experiments and drafting; explainer figures outside the submission), that they
  wrote most of the code and drafted the text, which decisions the student made and which
  were delegated on 1 December under rules the student had set, the exploratory session of
  Section 6.3, and that every reported number is recomputed by the report notebook from
  logged runs.

## Step 8: Headroom check and the half-plane input (Sections 6.4, 4, 7; added 9 December)

The student asked on 8 December for every remaining way of raising the score to be tried until
the limit could be explained. The submitted model changed as a result (Decisions, 9/12 in
`PROGRESS.md`). Where earlier sections of this file say "the final model", they describe the
width-24 network on the full 32-row map that Section 6.3 chose; the submitted model is that
network on rows 1 to 16 of the map. Ranked by omp under the 1/12 delegation.

**1. Half of the map is enough: the same accuracy at about half the inference time (Lead).**
- *What.* The real part of an inverse DFT of a real array is point-symmetric, so rows 17 to 31
  of the autocorrelation map repeat rows 15 to 1. Feeding rows 1 to 16 keeps 79,737 parameters
  and validation accuracy (86.74% ± 0.20 against 86.69% ± 0.18; paired +0.04 ± 0.06, five
  seeds), halves the FLOPs (16.9 M against 33.8 M), and cuts whole-split CPU time by 42 to 47%
  and GPU time by 43%, with batch-1 latency unchanged.
- *Why 16 rows and not 17.* Rows 0 to 16 hold every independent lag, but a 17-row map is 24%
  slower than the full map at batch 1 on the CPU: the two full-resolution convolutions hit a slow
  path at 17 to 19 rows. Sixteen rows drop row 0 (lag −16); accuracy does not notice.
- *For the whole project.* It is the last efficiency step and the only one found that costs
  nothing measurable. Centre crops lose accuracy (−0.64 at 24 × 24), so the outer lags matter.

**2. Accuracy has no room left for this model family, and the reasons are measured (Lead).**
- Of 32 student variants and two teacher pools (123 runs, validation only), none passes the
  rule; the best zero-cost change is 0.00 ± 0.01. Averaging 1, 2, 5, 10, 20 teachers gives
  86.69, 86.95, 87.12, 87.18, 87.18%.
- Labels above tau cannot be predicted (five feature sets, two classifiers, 5-fold: 10.0 to
  13.3% against 11.1%); removing the streak before prediction lowers every band; the
  transition band behaves alike for one network and for ten.
- The four hyperparameter screens that step 5 left unconfirmed were tested on the width-24
  student: each ties or loses.

**3. The test split was read once more, after the choice (Lead; Section 7.1).**
- The 16-row model: 3,882 of 4,502, 86.23% (85.19 to 87.20%), inside the expectation recorded
  before it was trained. The previous model: 3,889, 86.38%. Paired: 59 against 52 discordant
  images, exact McNemar p = 0.57. The choice used validation and timing only.

**4. The smaller option that was not taken (Supporting).** The half-plane with width 20 has
55,649 parameters and is faster still, for −0.17 ± 0.08 points; it also sits on the slow
batch-1 path at 17 rows. Named in Section 6.4 and in the possible improvements.

### Tried in the notebook, mentioned briefly (step 8)

Distillation weight and temperature; band-aware targets; dropping above-tau images; the
decompression constant; weight-averaging decay; schedule length; SiLU; mixup strength; a
twenty-teacher pool; multi-scale and signed-log inputs; point-symmetric coordinates;
sharpness-aware minimisation; re-parameterised convolutions; widths 20, 28, 34; thinner first
stages; 17-row and 20-row maps (`notebooks/08_headroom.ipynb`, `artifacts/headroom_runs.csv`).
