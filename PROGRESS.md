# Project 1 — Plan and log

Due: **11:59 PM, 9 December 2026 (Vietnam time)**. Submit exactly 3 files:
`<student_id>_project1_model.keras`, `<student_id>_project1_reduced_notebook.ipynb`,
`<student_id>_project1_report.pdf` (≤ 30 A4 pages).

Student: Kai Nguyen, **s4126139** (confirmed 24/11). Submission files: `s4126139_project1_model.keras`, `s4126139_project1_reduced_notebook.ipynb`, `s4126139_project1_report.pdf`. Lecturer: Dr Thao Nguyen. Campus: Saigon South (SGS).

## Where we are

- **Current step:** 2 — Prepare the data and evaluation protocol (step 0 done 24/11; step 1 done 25/11).
- **Next:**
  - The student reads report sections 1–3 (self-contained, code printed beside its outputs; PDF of record `report/build/COSC3007_Project1_Report.pdf`, 16 pages), part by part. They are not yet approved in detail, so step 2 stays open.
  - Step 3's plan designs the single experiment harness (model builder and run function) inside the report notebook, so experiments add configurations rather than code, and settles how long training runs are executed for the report.
  - The student looks over the rebuilt explainer (overhaul done 26/11; see the Log).
  - Queued for Neon: regenerate `artifacts/suspects.csv` at full precision (rerun `01_eda.ipynb` with the per-column rounding removed). Its SHA-256 will change; its conclusions will not.
  - Before step 3's build: concepts batch 2 (10 neural-network pages), with visuals by the same Opus worker process.
- **Blocked by:** nothing. The lecturer's reply to the 24/11 email is pending and does not block step 2.

Working rules, agent autonomy, commands, layout, and conventions live in `AGENTS.md`.

## Principles

- Follow the workflow of chapter 6 of *Deep Learning with Python*, third edition (the universal workflow).
- `course-notes/` (weekly notes + the book) is a **reference** for what the course taught, not a limit. Methods from outside the course are allowed; cite them (papers, documentation) for the report's Sources section.
- The spec's constraints still hold: Keras with the TensorFlow backend only; no external datasets; cite external code and disclose AI use.
- **Explainer:** a static multi-page study site in English (`explainer/`), to help the student understand and defend the work.
  - Pages: a home page, one page per step, a glossary, and references.
  - Each step page follows the template agreed on 25/11: Mayer's multimedia principles (segmenting, pre-training, spatial contiguity, signaling, coherence, worked examples), progressive disclosure at most two levels deep (Nielsen Norman Group), and single-idea interactive widgets.
  - Shared `site.css`/`site.js`, vanilla JS only, no libraries, CDNs, or remote fonts; figures are PNGs from `artifacts/figures/`.
  - Not a submission file, so it must not take time from the main work. Committed to the private repo. It contains sample images from the course data, so remove them if the repo ever goes public.

## Open questions

- Asked the lecturer by email on 24/11, reply pending: which Python/TensorFlow/Keras versions and CPU or GPU the grader uses; whether `instructor_dataset.npz` has the same distribution as ours, noisy images included.
- Language: the report must be in English.

## Plan

Each step has an output and a completion criterion. Dates agreed on 20/11, revised on 24/11 (steps 0–5 compressed after a 3-day slip; steps 6–7 and the buffer unchanged).

### Step 0 — Setup (24–25/11)

- [x] Git, private GitHub repo `s4126139/Deep_Learning_2026C_Project1`
- [x] `uv init`, pin Python 3.12, cache inside the folder
- [x] Install packages into `.venv`, generate `uv.lock`
- [x] Check that TensorFlow sees the NVIDIA GPU (needs the `LD_LIBRARY_PATH` fix: see Environment)
- [x] Register a Jupyter kernel pointing at `.venv`
- [x] Project file structure and experiment-log format (see `AGENTS.md`: Layout, Conventions)
- [x] Agent setup: `AGENTS.md` (start here, working rules, autonomy, commands, layout, conventions, definition of done, off-limits), `README.md`, `models/` ignored
- [x] Report pipeline (replaces the PDF export test): `report/report.ipynb` → `nbconvert --to latex` (pandoc from `pypandoc-binary` in `.venv`) → `report/build_overleaf.py` → Overleaf zip; compiled locally with tectonic + biber
- [x] Report LaTeX sources in `report/overleaf/` (cover, preamble, metadata, body, references), in the style of the student's `Group_Template`
- [x] Uploaded to Overleaf through Orca's built-in browser (the student's logged-in session): `Individual_Template` and `COSC3007_Project1_Report`, both set to XeLaTeX (TeX Live 2026); both compile with 0 errors; project files match the local build byte for byte
- [x] Student: check both Overleaf projects
- [x] Explainer page skeleton: `explainer/index.html` (task and marks, roadmap with status, a section per step, concept boxes)

**Done when:** a notebook runs `import keras` on the TensorFlow backend and sees the GPU, the file structure is agreed, and both Overleaf projects compile.

### Step 1 — Define the task (25–26/11) · book 6.1, 6.3, 6.4

Task order approved 24/11 after a source-backed review (see Log). Tasks 2–6 run as one batch; task 7 needs the student.

1. [x] Email the lecturer (sent by the student 24/11; reply pending, see Open questions): the grader's environment (TF/Keras versions, CPU or GPU), and whether the instructor set has the same distribution as ours, noisy images included. The metric question is settled: the student chooses it (see Decisions).
2. [x] `notebooks/project1_utils.py`: data loading, the fixed label list `a…k`, SHA-256 of `student_dataset.npz`
3. [x] `notebooks/01_eda.ipynb`, overview: integrity (NaN, Inf, constant images, number of distinct pixel values), label strings, label order in the file (sorted by class? then shuffle before splitting), class counts, sample grid per class, mean image per class, per-class distributions of brightness, contrast, and border statistics (shortcut / target-leak screen; plots only, no fitting)
4. [x] Structure: PCA explained variance (components for 95%), one 2-D projection coloured by class, mean energy map (where the information sits; hints for a small model)
5. [x] Spectrum and orientation: point symmetry about the `fftshift` centre (16, 16), i.e. (i, j) ↔ ((32−i) mod 32, (32−j) mod 32), not a plain 180° rotation; mirror symmetry; dominant streak orientation per class → a table of which augmentations are likely label-preserving
6. [x] Quality, model-free: nearest-neighbour similarity histogram → threshold → visual check around it; near-duplicate groups split into same-label (leakage risk) and conflicting-label (likely mislabel or irrelevant); outliers (statistic z-scores, distance to class mean); visual review; `artifacts/suspects.csv` with a reason column; estimated suspect rate, and whether irrelevant images' labels spread across classes (input to step 2; the instructor set likely holds similar noise)
7. [x] The student chose **accuracy** (24/11), from tasks 3–6 and the common-sense baselines (majority class, random guessing)
8. [x] Draft report sections (Objective; Dataset Inspection in datasheet style); update the explainer page; update this file; commit. Neon drafted them; omp reviewed four rounds; the student approved them on 25/11 (`32040b7`, 6.77 pages)

Not in step 1: model-based label-error detection (step 5); fitting any classifier, including the simple-statistics one (step 3); deciding what to drop (step 2). EDA uses all 30,000 images for description only; nothing computed here enters a model.

**Measure of success (decided 24/11; efficiency and reliability tiers added 25/11 after a rubric review):**

- **Primary metric: accuracy.** Model selection uses validation accuracy; the lecturer ranks on accuracy over the instructor set; Cell 3 reports accuracy (spec 3B).
- **Why:** classes are near-balanced (ratio 1.14) and the streak-dominated group spreads evenly across classes (222–250 per class above `line_ratio` 2.6), so balance survives cleaning; book 6.4 names accuracy for balanced classification. If the instructor set holds ≈10% label-independent images, accuracy scores them about 1/9 in expectation (10.2%–11.6%, the smallest and largest class shares, depending on the prediction mix), while macro-F1 depends on that mix far more (inference from the definitions, not measured).
- **Diagnostic metrics** (reported, not used for model selection): macro-F1, per-class recall, confusion matrix, and accuracy on the images outside the streak-dominated group (as defined by the step 2 rule), which separates model quality from the noise ceiling.
- **Tier 1, ranked by the rubric** ("primarily measured by the number of trainable parameters and inference time"):
  - trainable parameters;
  - inference time, measured two ways, each after a warm-up and with hardware, batch size, and TensorFlow version stated:
    - (a) `predict_fn` on a whole split, as Cell 3 calls it, in ms per image, median of repeated runs, on CPU and on GPU; this is the primary time figure;
    - (b) batch-1 latency, median and 90th percentile over at least 1,000 calls, in the style of MLPerf single-stream (Reddi et al., 2020).
  - How the grader times inference is unknown. The student chose not to ask; we assume the wall clock of `predict_fn` on the whole instructor set (Cell 3), hence (a).
- **Tier 2, cost indicators** (the rubric's "unnecessarily complex, computationally expensive"; Dehghani et al., 2022, show that parameters, FLOPs, and speed can disagree):
  - FLOPs per image, from the TF profiler on the inference graph (checked 25/11 on a toy model: within 2% of 2 × MACs);
  - total parameters including non-trainable ones, and the `.keras` file size;
  - training wall time and epochs (GPU; on CPU as well for the final model).
- **Tier 3, reliability** (the rubric's "reliable and reproducible", "generalization", "consistent"):
  - mean ± std over several seeds for close comparisons;
  - the train–validation accuracy gap;
  - the diagnostic metrics above.
- **Common-sense baselines:** majority class 11.64% (`g`), random guessing 11.11%; step 3 adds the simple-statistics logistic regression.
- **Model selection rule (proposal):** among models on the Pareto front of (validation accuracy, trainable parameters, inference time (a)) whose validation accuracy is within **X** percentage points of the best, pick the smallest and fastest; tier 2 and tier 3 break ties and justify the choice. Set X after the baseline.

**Done when:** an EDA notebook, `artifacts/suspects.csv`, the augmentation-safety table, and the chosen metric exist.

### Step 2 — Prepare the data and evaluation protocol (26–27/11) · book 5.2, 6.5.1, 6.5.2

Plan approved 25/11, item by item, after research.
- **Practice and evaluation:** Chollet & Watson ch. 5–6; Raschka 2018; Dietterich 1998; Bouthillier et al. 2021; Picard 2021; Recht et al. 2019; Kapoor & Narayanan 2023.
- **Reproducibility and preprocessing:** NumPy NEP 19 and its compatibility policy; Keras `Normalization` docs; LeCun et al. 2012.
- **Noisy labels:** Wang et al. 2018; Arpit et al. 2017; Zhang et al. 2017; Li et al. 2020; Chen et al. 2019; Wei et al. 2021; Northcutt et al. 2021; Lukasik et al. 2020; Song et al. 2023.

Decisions are in the Decisions table, row "Step 2 protocol". Neon builds `notebooks/02_split.ipynb`:

1. [x] `line_ratio` for every image, in float64; it is label-free. Flag = the 3,000 highest; assert a clear gap between the 3,000th and 3,001st values.
2. [x] 70/15/15 split (21,000 / 4,500 / 4,500), stratified by class × flag (18 strata). Within each stratum, order by SHA-256 of `f"{3007}:{index}"`; per-stratum counts use integer arithmetic.
3. [x] Checks: sizes; class and flag shares per split; disjoint; the union is all 30,000.
4. [x] `artifacts/split.json`: seed, method, flag rule, index arrays, SHA-256 of each index array and of the dataset file. Add `load_split()` to `notebooks/project1_utils.py`.
5. [x] Leakage audit: count the near-duplicate pairs (r ≥ 0.95) that cross splits; no grouping. Add a Kapoor & Narayanan checklist table.
6. [x] Train-only cleaning threshold:
   - put train `line_ratio` into ≈20 quantile bins;
   - per bin, the within-train 1-NN same-label rate with a Wilson 95% CI, and χ² against the train class shares;
   - τ = the lowest bin edge above which every bin's CI contains chance (Σp² ≈ 11.1%), plus the lower edge of the transition zone;
   - compare with the all-data 2.6; save the figure and record the thresholds in `split.json`.
7. [x] Band counts (clean / transition / streak) in val and test, for later per-band accuracy.
8. [x] Self-contained Cell 1 prototype that recreates the split from `student_dataset.npz` with the SHA-256 asserts, tested against `split.json`.
9. [x] Update this file, commit, push. omp reviews.
10. [ ] Report phase: Neon drafts "Validation and Preprocessing" and updates the explainer; omp reviews until it passes.

Used from step 3 on:
- **Normalisation:** `Normalization(axis=None)` inside the model, adapted on train only; per-pixel and no normalisation are step 5 ablations.
- **Cleaning arms A–E,** run with 5 paired seeds:
  - A: keep all, with early stopping on validation accuracy;
  - B: drop `line_ratio > τ`;
  - C: B plus weight 0.5 on the transition zone;
  - D: label smoothing 0.1;
  - E: B + D.
  Adopt cleaning only if its mean paired gain exceeds 2 SE. Sanity check: streak-band validation accuracy ≈ 11.1%. Never clean val or test. Relabelling is ruled out (open-set noise).
- **Comparison protocol:** exact McNemar on the same validation set. Close calls (< ≈1 pp) get 5 fixed seeds and mean ± SD. A gap under 0.5 pp is a tie, settled by the Pareto rule. K-fold only for an unresolved final choice. Test used once, in step 6.

**Done when:** the split is saved, reproducible from code and seed alone (SHA-256 verified), passes the leakage audit, and τ is derived on train only.

### Step 3 — Beat a baseline (28/11) · book 6.5.3

- [ ] Build the measurement harness: one log row per run with the tier 1–3 measures (val acc, trainable and total params, `predict_fn` time per image on CPU and GPU, batch-1 latency p50/p90, FLOPs, `.keras` size, training time, epochs, train–val gap); fixed seeds (`keras.utils.set_random_seed`) and deterministic ops
- [ ] Small convnet from the book that clearly beats the common-sense baseline
- [ ] Extra common-sense baseline: logistic regression on a few per-image statistics (brightness, contrast, centre vs border), trained on train, scored on val; shows whether a trivial cue predicts the class (shortcut check, moved from step 1)
- [ ] Draft report: baseline part of Experiments and Results
- [ ] Update explainer page

**Student note (25/11), for the step 3 plan:** the baseline the report compares against must be a deep learning model, i.e. the small Keras convnet, as in the course's "baseline convnet" (W3 notes, book listings 8.7–8.8) and the spec's "design … a deep learning classifier". The spec says only "including a baseline". The common-sense floors (majority, random) and the statistics model are reference points and a shortcut check, not the baseline. Research and discuss this in step 3's plan phase.

**Loss (proposal):** `sparse_categorical_crossentropy` for the baseline (integer labels, simple). It is what training optimises, distinct from the evaluation metric. If step 5 tries label smoothing, switch to `CategoricalCrossentropy` with one-hot labels: in Keras 3.15.1 (latest release, checked in source) only that loss has `label_smoothing`.

**Done when:** the first row of the experiment log, with all three numbers.

### Step 4 — Scale up until it overfits (29/11) · book 6.6

- [ ] Add layers, width, epochs until val loss starts getting worse
- [ ] Plot train/val learning curves
- [ ] Draft report: capacity findings for Model Architecture
- [ ] Update explainer page

**Done when:** we know how much capacity the model needs.

### Step 5 — Regularise, tune and shrink (30/11–3/12) · book 6.7, plus methods from outside the book

Goal: maximise generalisation, then find the smallest, fastest model that keeps it (efficiency is ranked).

- [ ] Architecture ablations: BatchNorm, residual connections, `SeparableConv2D`, `GlobalAveragePooling2D`
- [ ] Regularisation: dropout, weight decay, data augmentation (measure each type, assume nothing)
- [ ] Hyperparameters: learning rate, schedule, optimiser, batch size
- [ ] Training methodology: activation functions, optimiser, epoch selection (early stopping, `ModelCheckpoint`; book chapter 7); justify each with theory
- [ ] Repeat close comparisons over several seeds; report mean ± std, so small gaps are not mistaken for real gains
- [ ] Prefer built-in Keras layers: Keras 3 refuses to load `Lambda` layers by default (`safe_mode`), and any custom layer must be redefined in Cell 2
- [ ] Model-size sweep, plot val acc against parameter count
- [ ] Candidate methods from outside the book (each needs a citation): label smoothing, cosine LR schedule, AdamW, knowledge distillation (large teacher → small student, helps the efficiency ranking)
- [ ] Revisit data quality with a model (e.g., out-of-fold loss to flag likely mislabels); revise the step 2 decision if the evidence supports it
- [ ] Alternative approach (book 8.6): CNN from scratch vs ImageNet-pretrained backbone, both as feature extraction (possibly only the first few layers, since our images differ a lot from ImageNet) and as fine-tuning. Compare accuracy, params, and inference time on the same split; choose by the rule from step 1. If pretrained is used: cite the weights, justify the fit, keep `preprocess_input` inside the model, and have Cell 1 download the weights automatically.
- [ ] Optional, only if step 1 confirms the images are spectra: Fourier-based input features, computed inside the model (Keras 3 has `keras.ops.fft2`)
- [ ] Draft report sections: Model Architecture, Training Methodology, Experiments and Results
- [ ] Update explainer page

**Done when:** a comparison table exists and one configuration is chosen by the rule from step 1.

### Step 6 — Final evaluation (3–5/12) · end of book 6.7

- [ ] Freeze the configuration (decide here whether to retrain on train+val)
- [ ] Evaluate on test **exactly once**
- [ ] Error analysis: confusion matrix, misclassified images
- [ ] Measure params and inference time on CPU and GPU; tune and time `predict_fn` itself (e.g., its batch size), since the grader likely times inference through it
- [ ] Measure Cell 1 training time from scratch on CPU (the grader may have no GPU)
- [ ] Optional: robustness check on our test split (mild noise, small shifts, brightness changes), in case the instructor set differs slightly; no external data
- [ ] Save `<student_id>_project1_model.keras` and back it up: add a `.gitignore` exception so the final model is committed (other `*.keras` stay ignored)
- [ ] Draft report section: Evaluation and Error Analysis
- [ ] Update explainer page

**Done when:** the final model file and the numbers for the report exist.

### Step 7 — Submission (5–7/12) · book 6.8

- [ ] Reduced 3-cell notebook; both Cell 2 → 3 and Cell 1 → 3 run from a fresh kernel
- [ ] Run the reduced notebook in a completely clean environment (new env built from `uv.lock`), in case the grader's setup differs
- [ ] Check `predict_fn` against the spec: NumPy string array of shape `(N,)`, same label mapping in both paths, no weight updates. Cell 3 reports accuracy and, if different, the chosen metric
- [ ] Assemble the report from the drafted sections and trim to ≤ 30 pages; finalise Objective and Approach; write Reflection and Reproducibility, Sources and Acknowledgements
- [x] Fill the student name and ID in `report/overleaf/metadata.tex` (done 24/11)
- [ ] Build the bundle, upload to Overleaf, compile (XeLaTeX), download the PDF, check legibility. The 30-page limit counts every page, cover and contents included (`pdfinfo` page count ≤ 30); the cover's "Pages" row counts only the numbered content pages
- [ ] Academic honesty statement (title block), AI disclosure, cited sources in APA style (the rubric links RMIT's APA referencing guide)
- [ ] Consistency check (spec section 8): model, reduced notebook, and report describe the same final approach
- [ ] Update explainer page
- [ ] Upload exactly the three files to Canvas and verify the upload, well before the deadline (late penalty 15% per day; more than 3 days late is not accepted)

**Buffer:** 7–9/12.

## Decisions

| Date | Decision | Reason |
|---|---|---|
| 20/11 | Python 3.12, constrained to `<3.13` | TF 2.21 has no wheel for 3.14; 3.12 is already on the machine. |
| 20/11 | Everything installed inside the folder (`.venv`, `.uv-cache`); exception: the Python 3.12.13 interpreter lives in `~/.local/share/uv/python` (already on the machine, not installed by us) | Easy to remove afterwards. |
| 20/11 | Follow chapter 6 of the book; `course-notes/` is a reference, methods from outside the course allowed with citation | The notes and book are what the course taught, not a limit on methods. |
| 20/11 | No external data, not even as a test set; our own test split stands in for the instructor set | No outside data shares the source or the meaning of classes `a`–`k`; the spec bans external data for training or validation. |
| 20/11 | Explainer page: one static HTML page in English, for the student's own understanding, updated each step; not submitted | Helps understand the concepts and results; static keeps it cheap and dependency-free. |
| 20/11 | Schedule: steps 0–6 as planned, step 7 on 5–7/12, buffer 7–9/12 | Late penalty is 15% per day; report drafting per step makes step 7 lighter. |
| 24/11 | Agents: Antigravity and omp (Claude and other models). `AGENTS.md` is the single rule source; `CLAUDE.md` keeps `@AGENTS.md`; no `GEMINI.md`, no per-tool permission files | Both tools read `AGENTS.md`; omp subagents skip files named `AGENTS.md` but receive the `CLAUDE.md` import. |
| 24/11 | Autonomy: inside an approved step, agents run the whole batch and report once; a fixed list of actions needs approval first (`AGENTS.md`: Autonomy) | The student wants agents to run on their own without losing control of decisions. |
| 24/11 | Folder layout: `notebooks/` (with one `project1_utils.py`), `report/`, `artifacts/`, `models/`, `explainer/`; submission files at the root; folders created on first use | One notebook per step; shared helpers in one small file; artifacts feed both report and explainer. |
| 24/11 | Experiment log written by code: `log_run()` appends to `artifacts/experiments.csv`; this file keeps only a summary | Dozens of runs; hand logging drifts, especially with autonomous agents. |
| 24/11 | Editors: JupyterLab to run notebooks, VSCodium (no extensions) to read files | JupyterLab with the `dl-project1` kernel is verified on the GPU; VSCodium's Jupyter extension on Open VSX is a year old and the GPU fix is unverified there. |
| 24/11 | Schedule revised: step 0 24–25/11, step 1 25–26/11, step 2 27/11, step 3 28/11, step 4 29/11, step 5 30/11–3/12; steps 6–7 and buffer unchanged | 3-day slip; keep the buffer because of the late penalty; steps 2–4 are short. |
| 24/11 | Report: option A. `report/report.ipynb` stays the source; it is exported to LaTeX and typeset on Overleaf with our template. Not a hand-written Overleaf report | The spec requires "a PDF export of your full experimental notebook" and the rubric grades the notebook's code and explanations; Overleaf gives the LaTeX layout. |
| 24/11 | ~~General Overleaf template: compact title block, Libertinus, "Page X of Y" footer~~ (superseded the same day by the next row) | |
| 24/11 | The individual template follows the student's `Group_Template` (Overleaf project `6b056c52…`, left untouched): RMIT cover page with one student and a declaration, contents page, "TABLE I" / "Fig. 1" captions in the contents, course header, Latin Modern, 2 cm margins. Changed: APA 7 via biblatex + biber instead of hand-typed [n] references; DejaVu Sans Mono for code; ≤ ≥ ≈ from the math font; notebook preamble hook. Project 1 cover uses the spec's honesty statement | The student asked for an individual version of the group template; the DL rubric links the APA guide. |
| 24/11 | Overleaf projects (uploaded by the agent via Orca's browser, the student's session): template https://www.overleaf.com/project/6b0575edb259bb6fd0e7a3cb (`Individual_Template`), report https://www.overleaf.com/project/6b057674b2c2f4f8981e2359 (`COSC3007_Project1_Report`). `Group_Template` (`6b056c52…`) is not modified | Uploading into `Group_Template` would have overwritten its `main.tex`; no Overleaf Git on the free plan, so uploads go through the browser. |
| 24/11 | The general `Individual_Template` lives only on Overleaf (for other courses); this repo keeps only the Project 1 report sources (`report/overleaf/`) | The student wants this repo focused on this course. |
| 24/11 | Tools: `pypandoc-binary` (dev group, pandoc 3.9) for the LaTeX export; tectonic 0.17.0 + biber 2.17 in `.tools/` for local test compiles (git-ignored) | nbconvert's LaTeX export needs pandoc; local compiles catch LaTeX errors before upload. |
| 24/11 | Metric: the lecturer lets the student choose it and ranks on the chosen metric (student-reported). It is decided after EDA (step 1, task 7); the "ask the lecturer about the metric" task is dropped | Book 6.3 before 6.4; Cell 3 still reports accuracy (spec 3B). |
| 24/11 | Step 1 scope extended after a source-backed review: target-leak/shortcut screen, conflicting-label near-duplicates, correct spectrum centre, orientation-based augmentation safety, suspect-rate estimate, PCA/energy structure, dataset SHA-256, integrity checks. The simple-statistics classifier moves to step 3 as a baseline | Book 6.3 lists target leaking; sources in the Log entry; fitting a classifier before the split would use test data. |
| 24/11 | Primary metric: accuracy; diagnostics: macro-F1, per-class recall, confusion matrix, accuracy outside the streak-dominated group | Balanced classes (1.14) that stay balanced after cleaning; with ≈10% label-independent images, accuracy's expected score on them does not depend on how the model spreads its predictions, macro-F1's does; Cell 3 must report accuracy anyway; book 6.4. |
| 24/11 | Report format A: `report/report.ipynb` holds compact runnable code per section; code set at `\small` (`\footnotesize` if pages run short) | The spec asks for "a PDF export of your full experimental notebook" with relevant code; the LaTeX layout fits ≈100 code lines in 1.4–1.7 pages. |
| 25/11 | Fonts: STIX Two Text + STIX Two Math (body, maths), TeX Gyre Heros (headings, cover), Source Code Pro scaled 0.88 (code, ≈88 characters per line at `\small`) | STIX Two is built for scientific publishing, 5% more compact than Latin Modern with a larger x-height; Heros stands in for RMIT's Helvetica Neue (RMIT's Museo and Helvetica Neue are commercial and not on Overleaf); Latin Modern lacks Greek letters, so η, χ, θ in text would vanish. |
| 25/11 | Cover: full-bleed blue gradient, a wallpaper of the dataset's spectra fading in from the top right, the RMIT logo with a white wordmark, the title with "with Keras" in a light tint, one typical image per class, details, the honesty statement in a translucent box with an RMIT-red bar | The student chose a full-colour theme from a reference image, asked for a more artistic version, the class strip, and no white box behind the logo. White text keeps ≥ 5.7:1 contrast on the lightest background. |
| 25/11 | Workflow: omp plans with the student and writes briefs; Neon (Antigravity) builds from the briefs; omp reviews and fixes; Neon then drafts the step's report sections and explainer update; omp checks and returns notes until they pass (see `AGENTS.md`, Roles and workflow) | The student's choice: one agent plans and checks, the other executes, so every result and every report section is reviewed by a second agent. |
| 25/11 | Plan phase of every step: research real practice for the step first, propose an overall plan, then discuss its items one at a time; no work before the student approves (`AGENTS.md`, Roles and workflow) | The student's rule, so each step's plan rests on established methods rather than on the first idea. |
| 25/11 | The report PDF is compiled locally with tectonic (build of record, `report/build/COSC3007_Project1_Report.pdf`); Overleaf only mirrors the sources and the PDF | The Overleaf free plan stops a compile at 10 s (since 9/2025; paid plans 240 s), and the report already takes 8.9 s locally at 11 pages. RMIT has no Overleaf institutional licence (according to web search). The student chose local compilation over paying or squeezing the build. |
| 25/11 | Measures of success extended into three tiers: (1) ranked: accuracy, trainable parameters, inference time as `predict_fn` ms/image on a whole split (CPU and GPU, primary) and batch-1 latency p50/p90; (2) cost: FLOPs, total parameters, `.keras` size, training time; (3) reliability: seed mean ± std, train–val gap, diagnostics. Selection rule (still a proposal) moves to a Pareto front | The student asked for complexity and compute measures and for the real grading to be researched. The rubric ranks efficiency "primarily" by parameters and inference time and penalises "unnecessarily complex, computationally expensive" models; the spec asks to discuss computational efficiency with hardware and procedure stated; Dehghani et al. (2022) show single cost indicators mislead. The grader's timing procedure is unknown; the student chose to infer it rather than ask. |
| 25/11 | Step 2 protocol (agreed item by item):<br>1. Hold-out 70/15/15 (21,000 / 4,500 / 4,500); K-fold only for an unresolved final choice.<br>2. Stratified by class × flag, where the flag marks the top 10% by `line_ratio` (a label-free rule).<br>3. Within each stratum, order by SHA-256 of `"3007:index"`; Cell 1 asserts the SHA-256 of the data and of each index array.<br>4. Leakage audit reports the near-duplicate pairs that cross splits; no grouping.<br>5. `Normalization(axis=None)` inside the model, adapted on train only; per-pixel and none as ablations.<br>6. First version keeps all images with early stopping; τ is derived on train only; arms A–E with 5 paired seeds decide cleaning (adopt only if the gain exceeds 2 SE); val and test are never cleaned; no relabelling.<br>7. Exact McNemar on the same validation set, 5 seeds for close calls, a gap under 0.5 pp is a tie settled by the Pareto rule; test used once in step 6 | Hold-out suits 30,000 samples (book ch. 5–6). 4,500 images give a 95% CI of about ±1 pp and paired detection near 1 pp. Joint stratification removes about ±0.4 pp of noise-share variance between splits. NumPy allows Generator streams to change between versions (NEP 19), while SHA-256 is fixed by FIPS 180-4. Relabelling fails on open-set noise, and reweighting beat removal (Wang et al., 2018). Memorising random labels costs nothing on equally noisy test images (Chen et al., 2019), so any benefit of cleaning must be measured. A 0.5 pp gap can come from the seed alone (Picard, 2021: a 1.82 pp range over 10,000 seeds on CIFAR-10). |
| 25/11 | Explainer rebuilt as a static multi-page site, agreed item by item:<br>1. Pages: home, one page per step, glossary, references.<br>2. An 8-part step template: question with a 30-second summary, key terms, idea cards, "Try it", "Why not…?", common mistakes, quiz, where in the repo.<br>3. Eight single-idea vanilla-JS widgets: build/workflow pipeline, Fourier wave mixer, symmetry pixel picker, flip/rotate angle demo, split simulator, CI calculator, SHA-256 ordering, τ chart with a McNemar coin demo.<br>4. A fixed colour language (train blue, val orange, test grey with a lock, noise red; colour-blind safe, with text labels), glossary tooltips, mobile and keyboard support, reduced motion.<br>5. Content fixes: the Wei et al. (2021) reference, the seed-variance wording, McNemar p ≈ 0.049 two-sided.<br>6. `AGENTS.md` layout rule updated | The student found the single page too linear and asked for a design researched for beginners. Mayer's multimedia principles: segmenting, pre-training, spatial contiguity, signaling, coherence, worked examples. Nielsen Norman Group: pages work when each is a coherent chapter, with progressive disclosure at most two levels deep. Distill and explorable explanations: one idea per interaction, observe → predict → manipulate → explain. |
| 25/11 | The glossary becomes a concepts library, agreed item by item:<br>1. A concept-map index plus one page per concept, keeping the one-line tooltips.<br>2. A 12-part concrete-to-abstract template: why it matters here; prerequisites; concrete example; schematic; definition; derivation; worked example with project numbers; widget; code; misconceptions; exercises with solutions; sources. Long proofs go under "Go deeper".<br>3. Sources written in Markdown + LaTeX in `explainer/src/concepts/`; `explainer/build_concepts.py` (pandoc from `.venv`) generates HTML with native MathML in `explainer/concepts/`; no JS maths library.<br>4. Batch 1: 23 pages for steps 0–2 (maths foundations, statistics, data and evaluation, signals, data quality, metrics and efficiency). Batch 2: 10 neural-network pages, finished before step 3's build.<br>5. Full maths with every symbol defined. The whole explainer (concept pages, step pages, references page) cites only sources in the report's `references.bib`. A claim that needs any other source is dropped or sent to omp, who may propose adding the source to the report.<br>6. `explainer/tools/check_concepts.py` recomputes every worked example; Chromium checks; omp review | The student asked for detailed, visual, maths-complete explanations that beginners can read, with references limited to the report's sources. Concreteness fading (Fyfe et al., 2014) and Mayer's worked-example principle. MathML Core renders natively in all major browsers (Chrome 109+, 2023; MDN Baseline). Pandoc is already installed, so the build adds no dependency. |
| 25/11 | Numeric-precision policy (`AGENTS.md`, Conventions), agreed item by item:<br>1. Binary arrays; floats in JSON/CSV at full round-trip precision, rounded only for display. `suspects.csv`, which `01_eda.ipynb` rounded on write, is regenerated.<br>2. float64 for statistics and thresholds; accuracy from integer counts; float32 for training and inference (float16 or mixed precision only as a measured step 5 experiment); `np.sum` or float64 accumulation.<br>3. Margin asserts at every threshold decision.<br>4. Displayed digits match the uncertainty.<br>5. Exact comparison for hashes, indices, and counts; `np.isclose` with a stated tolerance for floats | Raised by the student. The audit found `split.json` exact (all 150 floats round-trip), while `suspects.csv` was rounded to 4 decimals on write. float32 holds about 7 significant digits: a naive float32 running sum of 10⁷ × 0.1 gives 1,087,937 (8.8% off), against 1,000,000.1 with `np.sum`'s pairwise summation. |
| 25/11 | Three separate things: the report (text plus `references.bib`), the code behind the report (step notebooks and `report.ipynb` code), and the explainer. Step notebooks may cite more sources than the report: `02_split.ipynb` keeps Recht 2019, Zhang 2017, Lukasik 2020, Wei 2021, and Song 2023, which the report does not cite. The explainer cites only `references.bib` and points only to the code behind the report | The student's choice: notebooks record the full working; the report is trimmed to the essentials; the explainer must match what the report can defend. |
| 26/11 | Research uses two models: omp and Neon each research independently with their own model, compare findings by Orca mail, and agree on one final source list. They settle source disagreements themselves (the primary source outweighs secondary ones; if they still differ, omp decides and records why); the student is only asked to state a preference between options, with a recommendation. Applies to the plan phase of every step and to any other source search (`AGENTS.md`, Roles and workflow) | The student's choice: two independent searches by different models catch sources and errors that one model misses. The student cannot check many sources, so source questions are not escalated. |
| 26/11 | Explainer visualisations (figures and "Try it" widgets) are made by an Orca worker that Neon starts (Claude Opus 5.5, high effort, through omp) using the `explain-visually` skill, installed for all agents in `~/.agents/skills/explain-visually` (linked into `~/.claude`, `~/.gemini/config`, `~/.codex`). The worker works inside the existing pages and site style: the site's structure, page templates, prose, theme, and navigation stay as they are; no standalone pages. Pilot: the Wilson interval concept page (section 3 and 4 figures, section 8 widget) | The student's choice, after the concept pages' static diagrams still showed hard-to-read maths; the student asked to keep the current structure, which works well. The omp harness is used because it has a built-in browser for the screenshot checks (the skill's own `html_preview`/`html_render` tools are not available here). |
| 26/11 | Report insights, agreed with the student: before a step's report sections are written, omp writes each insight in full in `report/highlights.md` and ranks it by importance to the step and to the whole project; the student approves the ranking. Rank decides what must appear and how much space it gets (lead, supporting, brief); the text follows logical order. No marks, points, or rubric levels in the report text; no em dashes; text and table cells justified. Code goes to Appendix A as numbered listings cited from the body; short method snippets stay inline (tag `inline`). Rankings for steps 1 and 2 approved | The student's choice: ranking makes sure no important insight is missed under the 30-page limit, while logical order keeps the report easy to read; the explicit rubric column read as crude. The code moved to the appendix took 4 of the report's 15 pages inline (measured by building without code: 11 pages). |
| 26/11 | The report is self-contained: it is the full experimental notebook (spec §3C) and the grader receives nothing else but the model and the reduced notebook, so it never points to step notebooks, `artifacts/`, or `PROGRESS.md` (the build stops on one), and every number it states comes from its own code and outputs. Step notebooks are working notebooks; the report ports what it uses. Sections 1–3 also gain a t-SNE figure of the streak-dominated island | Raised by the student: references to files that are not submitted leave the report's logic incomplete. The t-SNE map was the student's suggestion, as the clearest picture of the ≈10% island. |
| 26/11 | Fitting code into the 30-page limit (appendix included), option A of three, chosen by the student: Appendix A listings at 7 pt (measured: 21 → 19 pages, legible); cells that only draw figures or lay out tables are hidden from the PDF (tag `hide-code`; about a third of the appendix lines), while every computation of a stated number stays printed; one experiment harness for steps 3–5; the final model's code is cited as Cell 1 of the reduced notebook instead of reprinted. Page budget: cover 2, sections 1–3 about 8, sections 4–9 about 8–9, references 2, appendix about 6 | The spec counts 30 A4 pages in total, asks for "relevant code" and for removing "repetitive content". Rejected: B (print all code at 7 pt: safest wording-wise but leaves little room) and C (inline snippets only: the report would no longer stand on its own). |
| 26/11 | Code prints in the body next to its outputs at 8 pt, replacing the Appendix A listings of the row above; `hide-code` for drawing-only cells, the single experiment harness, and citing Cell 1 for the final model stay | The student's point: the appendix counts toward the 30 pages too, so it saves nothing by itself. Measured on sections 1–3: all code inline at 10 pt gives 17 pages (the same as the 7 pt appendix), at 8 pt 16 pages; code beside its output also reads as the experimental notebook the spec asks for. |

## Environment

- Linux, 32 CPU threads, 2 GPUs: NVIDIA RTX 4070 Laptop 8 GB (driver 615.78), Intel UHD (iGPU). Only the NVIDIA GPU is usable by TensorFlow.
- Python 3.12.13 (uv). Exact versions of every package are pinned in `uv.lock`. Main ones: TensorFlow 2.21.0 (built with CUDA 12.5.1, cuDNN 9), Keras 3.15.1 (backend `tensorflow`), NumPy 2.5.5, scikit-learn 1.9.1, pandas 3.1.1, Matplotlib 3.11.2, seaborn 0.13.2, JupyterLab 4.6.6, Notebook 7.6.5, ipykernel 7.4.0, nbconvert 7.17.2.
- Disk: `du` reports `.venv` 6.5 GB and `.uv-cache` 6.6 GB, but the folder is on btrfs and uv cloned the files (shared extents), so the real usage is roughly one copy.
- **GPU fix (this machine only):** the TF 2.21.0 wheel cannot find `libcusolver.so.11`, so `LD_LIBRARY_PATH` must point at `.venv/lib/python3.12/site-packages/nvidia/cusolver/lib`. No notebook code changes.
  - Notebooks: open with `uv run jupyter lab` and pick the kernel **"Python 3.12 (dl-project1)"**; its `kernel.json` sets the variable. Agents run notebooks headless with `nbconvert --execute` on the same kernel. The kernel lives in `.venv/share/jupyter/kernels/` (git-ignored); after rebuilding `.venv`, re-register it with `uv run python -m ipykernel install --sys-prefix --name dl-project1 --display-name "Python 3.12 (dl-project1)" --env LD_LIBRARY_PATH "$PWD/.venv/lib/python3.12/site-packages/nvidia/cusolver/lib"`.
  - Command line: `env -u LD_LIBRARY_PATH uv run --env-file .env python …` (uv does not override a variable already set in the shell).
- Editors: JupyterLab runs notebooks; VSCodium 1.143 is used to read files, with no extensions installed.
- Report tooling: pandoc 3.9 from `pypandoc-binary` 1.17 (`uv` dev group). `.tools/` (git-ignored, local-only): tectonic 0.17.0 (XeTeX, TeX Live 2022 bundle cached in `.tools/tectonic-cache/`), biber 2.17 (matches the bundle's biblatex 3.17) with `libcrypt.so.1` copied from Arch's `libxcrypt-compat` into `.tools/lib/` because the biber binary needs it. Overleaf uses a newer TeX Live, so local compiles approximate it.

## Data (preliminary check, not EDA)

- 30,000 images `(32, 32)`, `float32`, values in [0, 1], no NaN.
- No exact duplicates.
- Class counts: a 3334, b 3366, c 3446, d 3309, e 3066, f 3331, g 3492, h 3293, k 3363.
- Per-image mean brightness: 0.20–0.37; per-image standard deviation: 0.13–0.21.
- Not yet checked: irrelevant images, mislabels, near-duplicates.

## Experiment summary

Every training run is logged automatically to `artifacts/experiments.csv`. This table keeps only the key results.

| Date | Model / change | Seed | Params | Val acc | Inference (ms/image, hardware) | Notes |
|---|---|---|---|---|---|---|

## Log

### 2026-11-20

- Read the spec and rubric; summarised the project.
- Deleted `Design Development and Prototyping 2 (30%).pdf` (Project 2 rubric, not needed for Project 1).
- Re-authenticated `gh` (old `kainguyen25` token had expired) as `s4126139`.
- Created private GitHub repo `s4126139/Deep_Learning_2026C_Project1`, pushed `main`.
- Checked the data: shape, dtype, value range, class distribution, exact duplicates (see Data).
- Viewed sample images: they look like frequency spectra (bright centre, symmetric streaks and patterns).
- Checked hardware: 2 GPUs (RTX 4070 Laptop 8 GB, Intel UHD iGPU), 32 CPU threads.
- Checked skills: none specific to Keras/TF/Jupyter. The machine lacks `jupyter`, `nbconvert`, `pandoc`, `xelatex`.
- Checked PyPI: TensorFlow 2.21.0 ships wheels only for Python 3.10–3.13.
- `uv init --bare`, pinned Python 3.12, set `cache-dir = ".uv-cache"`, added `.uv-cache/` to `.gitignore`.
- Agreed the 8-step plan following chapter 6. The metric is still a proposal, to be decided after EDA.
- The class count above was only a quick look during consultation, not EDA.
- Rechecked the spec and rubric: neither states outright that the grading metric is accuracy (see step 1).
- Created this file.
- Updated `AGENTS.md`: the grading metric is quoted from the rubric (accuracy is an assumption), `course-notes/` is described as a reference rather than a limit, and the deleted Project 2 rubric is gone from "Where to look".
- Set a repo-local git credential helper (`gh auth git-credential` in `.git/config`) so pushes work; `~/.gitconfig` untouched.
- Kept `course-notes/Project1.md` (untracked in `ai-learning-lab`): together with the `course-notes` symlink it links the two repos both ways.
- Commits so far: `1e4d13b` (plan, uv config, metric wording), `91654d3` (working rules, English), `7062b52` (pretrained as an experiment).
- Added the Working rules section; translated this file to English.
- Removed "train from scratch, no pretrained" from Decisions: it was never approved and rested on a pre-EDA look at the images. Pretrained vs from scratch is now an experiment in step 5.
- Moved the loss from step 1 (measure of success) to step 3 as a proposal: it is a training choice, not a metric.
- Added a working rule: discuss the task order at the start of each major step.
- Added "project file structure and experiment-log format" to step 0: no step covered it, and it must be settled before step 1 creates the first notebook.
- Revised the major steps:
  - Data quality became a loop: model-free checks in step 1, a first handling decision in step 2, model-based checks in step 5 that may revise it.
  - Every step now ends by drafting its report section; step 7 assembles and trims instead of writing everything at the end.
  - Step 0 gained a PDF export smoke test, so export problems surface early.
  - Step 5 renamed "Regularise, tune and shrink": efficiency is ranked, so the goal includes the smallest, fastest model that keeps accuracy.
  - Step 6 gained a CPU timing of Cell 1 training, since the grader may have no GPU.
- Decided against external data as a test set: no outside data shares the instructor set's source or the meaning of classes `a`–`k`, so its accuracy says nothing about the grade, and the spec bans external data for training or validation. The step 2 test split now explicitly plays the instructor-set role; step 6 gained an optional robustness check.
- Added a spectrum check to step 1 EDA (point symmetry) to guide augmentation, and an optional Fourier-feature experiment to step 5 that runs only if the check confirms spectra. The "looks like a frequency spectrum" observation is still only a visual impression.
- Reviewed the plan against the spec (sections 3, 4, 5, 8), the rubric, and `AGENTS.md`; added: leakage audit across splits and Cell 1–reproducible split/cleaning (step 2); fixed seeds and deterministic ops (step 3); activation/optimiser/epoch-selection justification, multi-seed comparisons, built-in layers only (step 5); `predict_fn` timing and a committed backup of the final model (step 6); clean-environment run, `predict_fn` spec check, APA citations, consistency check, and Canvas upload (step 7). The metric question to the lecturer moved into step 1.
- Added an explainer page (static HTML, English, for the student's own understanding): skeleton in step 0, updated at the end of every step.
- Noted that the Python interpreter lives outside the folder; agreed the schedule (step 7 on 5–7/12, buffer 7–9/12); reordered this file (quick-use sections first, Log last); `AGENTS.md` now tells every chat to read this file first.
- Installed the approved packages with `uv add` (Python 3.12.13, nothing downloaded outside the folder); `uv.lock` created.
- GPU check failed at first: TensorFlow loads every CUDA library except `libcusolver.so.11` ("Cannot dlopen some GPU libraries"). The file is present in `.venv/.../nvidia/cusolver/lib/`, but the TF 2.21.0 wheel's RPATH lists the other `nvidia/*` folders and not `nvidia/cusolver`. Setting `LD_LIBRARY_PATH` to that folder makes TensorFlow see `GPU:0`.
- Chose fix (a): `LD_LIBRARY_PATH` set in the project kernel's `kernel.json` (kernel `dl-project1`, registered inside `.venv`) and in `.env` for `uv run --env-file`. Rejected: preloading via `ctypes` in notebook code (machine-specific hack in the report), symlinks (lost on reinstall), another TF version (unknown fix), CPU only (slow). Verified: a notebook executed on the `dl-project1` kernel sees `GPU:0` and runs a matmul on it; `uv run --env-file .env` sees `GPU:0` when `LD_LIBRARY_PATH` is unset.
- Agreed order for the rest of step 0: GPU fix + kernel → file structure and log format → PDF export test → explainer skeleton.

### 2026-11-24

- Agreed, one question at a time: agents (Antigravity + omp), autonomy within approved steps, folder layout, automatic experiment log, editors (JupyterLab to run, VSCodium to read), revised schedule (see Decisions).
- Rewrote `AGENTS.md` as the single rule source for every agent: start here, working rules (moved from this file), autonomy table, commands, GPU caveat, layout, conventions, definition of done, off-limits; kept the grading, constraints, sources, and MLA2 sections.
- Wrote `README.md` (purpose, setup, usage, layout, submission, data).
- Added `models/` to `.gitignore`.
- Report on Overleaf, option A (the student chose it after the spec conflict was flagged): installed `pypandoc-binary`; wrote `report/notebook-latex.tex.j2` (drops nbconvert's class, title, and margins), `report/build_overleaf.py` (exports the notebook, drops stderr logs, splits preamble/body, builds the two zips), the general template `report/overleaf-template/` (main, preamble, metadata, titleblock, content, references, README), the Project 1 overlay `report/overleaf/`, and the `report/report.ipynb` skeleton (spec section headings plus an environment cell, executed).
- Verified: both bundles compile with tectonic + biber (template 1 page, Project 1 2 pages, A4, no LaTeX errors); rendered pages checked; APA reference renders; `\textcite`/`\parencite` in notebook markdown survive the export. Fixed a footer collision (long assessment name over the page number) and the APA title case of "Python".
- Overleaf Git is unavailable (free plan) and a fresh Chromium window was not logged in; the student pointed to Orca's built-in browser, which has their Overleaf session.
- Found that project `6b056c52…` is the student's `Group_Template`; read it (download only, no edits) and, with the student's approval, rebuilt the individual template in its style (see Decisions). Bundles renamed `Individual_Template.zip` and `COSC3007_Project1_Report.zip` (Overleaf names a project after its zip). Local tectonic compiles: template 5 pages, Project 1 3 pages, no errors, no missing characters after mapping ≤ ≥ ≈.
- Created both Overleaf projects through Orca's browser (Upload Project), set XeLaTeX, recompiled: template 0 errors, 0 warnings (3 overfull-box infos from the example table, 0.4 pt); report 0 errors, 4 warnings (empty bibliography and unused caption settings, expected while nothing is cited). Downloaded both projects back and compared with the local build: identical.
- Removed the general template from the repo (it stays on Overleaf as `Individual_Template`): moved the files the report uses (`main.tex`, `preamble.tex`, `00_cover.tex`, `rmit-logo.png`) into `report/overleaf/`, deleted `report/overleaf-template/`, and cut the template bundle from `report/build_overleaf.py`. The rebuilt report bundle is identical to the Overleaf project, so no re-upload was needed.
- The student checked both Overleaf projects and supplied the cover details (from a previous assessment's cover): School of Science, Engineering & Technology; Bachelor of Information Technology; Saigon South (SGS); Kai Nguyen, s4126139; lecturer Dr Thao Nguyen. Filled `report/overleaf/metadata.tex`; added cover rows Assignment Due Date (9 December 2026), Date of Submission (compile date, day-month-year), and Pages (incl. cover), computed from the shipout counter for the 30-page check. Uploaded the three changed files to Overleaf, recompiled (0 errors; cover shows 3 pages), and verified the Overleaf project matches the local build.
- Per the student: lecturer written "Dr. Thao Nguyen"; the cover's page row now counts only the arabic-numbered pages ("Pages (excl. cover and contents)", via `lastpage`), replacing the total-page count. Uploaded the three changed files, recompiled on Overleaf (0 errors; cover shows Dr. Thao Nguyen and 1 page), files match the local build.
- Wrote the explainer page skeleton `explainer/index.html` (English, static, no libraries): the task and marking, a roadmap with step status, step 0 explained (environment, GPU fix, report pipeline diagram), one card per later step, and concept boxes (train/validation/test, leakage, overfitting, CNN, Fourier spectrum, parameters and inference time). Checked in a browser: renders, no console errors. Step 0 is done.
- Step 1 review against the spec (section 4), rubric, book 6.2.2/6.3, week 3 notes, and verified sources (Barz & Denzler 2020; Gebru et al. 2021; Geirhos et al. 2020; Gonzalez & Woods 2018; Kapoor & Narayanan 2023; Northcutt et al. 2021a, 2021b; Pope et al. 2021; Shorten & Khoshgoftaar 2019): the plan covered the basics but lacked a target-leak/shortcut screen, conflicting-label near-duplicates, the correct spectrum centre, augmentation safety, a suspect-rate estimate for step 2, and data-structure hints for efficiency. The student approved all additions and the new task order.
- The student reported that the lecturer lets each student choose the metric and ranks on it. Dropped the metric question to the lecturer; the metric is now the student's decision in step 1 task 7.
- Completed step 1 tasks 2–6: wrote `notebooks/project1_utils.py` and executed `notebooks/01_eda.ipynb` top to bottom on the `dl-project1` kernel; saved 11 figures (`artifacts/figures/eda_*.png`) and `artifacts/suspects.csv` (3,601 flagged images, 12.0%). Key findings:
  - Dataset SHA-256 `e4770a89a3208a697ba6ac392b998d409b586e688a1dda833ee8d56f1df45ded`; 30,000 × 32×32 `float32`, no NaN/Inf/constant images, continuous values (11,755,392 distinct, not 8-bit), every image scaled to exact `[0, 1]` with pixel `(16, 16)` always `1.0`.
  - Nine near-balanced classes (3,066–3,492, ratio 1.14), file already shuffled (26,577 consecutive label changes vs 26,662 expected). Common-sense baselines: majority class 11.64% (`g`), random guessing 11.11%.
  - Shortcut screen: global/border/centre/high-frequency statistics explain at most `η² = 0.116`; no trivial shortcut.
  - Confirmed Fourier magnitude spectra: exact point symmetry about `(16, 16)` (`r = 1.0000`, max pixel diff `2.38e-15`), 514 independent pixels; 180° reflection is a no-op; flips, 90° rotations, shifts, and un-renormalised brightness shifts are unsafe augmentations because classes occupy three broad angle groups (`e`, `c` ≈ 98°–101°; `b`, `g` ≈ 113°–125°; `h`, `k`, `f`, `a`, `d` ≈ 131°–142°; adjacent medians 0.7°–12.5° apart) with only `1.4%–7.0%` in the mirror quadrant `15°–75°`. Within the diagonal group, texture must decide the class and small rotations can cross class medians (test carefully in step 5).
  - Structure: 377 PCA components for 95% variance; central 16×16 holds 67% and 20×20 holds 80% of between-class variance (step 5 cropping candidate).
  - No near-duplicates (`r_max = 0.972`, 0 images ≥ 0.98, 34 ≥ 0.95 of which 32 have conflicting labels).
  - Major quality finding: roughly ≈10% of the dataset consists of streak-dominated images (a thin bright line on a dark background at the highest ratios, a dominant diagonal streak over a textured background near 2.6) whose labels are consistent with random assignment under three model-free tests (class shares, 45° direction sectors, and raw-pixel 1-NN); whether a CNN can extract texture signal from them must be confirmed in steps 3 and 5. Specifically, an angle-scanning pixel-only `line_ratio = max_φ (mean_on / mean_off)` flags 2,124 images above 2.6 (7.1%; per-band `χ² = 3.2` in `(2.6, 2.8]` and `7.4` in `> 2.8`, 1-NN same-label `13.7%` and `11.1%`, direction `p = 0.33` and `0.51`) plus 1,357 borderline images in `(2.3, 2.6]` (4.5%; all three sub-bands reject uniformity, including `(2.5, 2.6]` at `χ² = 16.5 > 15.5`, 1-NN `17.6%`, with excess `d` and `g`). Two independent cross-checks converge on ≈10%: a per-band 1-NN mixture estimate above 2.2 gives ≈2,980 images (9.9%), matching the supporting t-SNE check on this layout (2nd-largest DBSCAN cluster: 500/5,000 = 10.0%, 1-NN `12.6%` vs `73.1%` main cloud, `χ² = 4.3`, `line_ratio` ROC-AUC `0.9927`). Conditionally, if `instructor_dataset.npz` holds the same ≈10% population and a model confirms their labels carry no signal, reachable accuracy would be capped near ~91% (`0.90 + 0.10 × 1/9`). Because the 2.6 and 2.3 descriptive thresholds were inspected using all 30,000 labels (feature-selection leakage), step 2 must re-derive any drop threshold on the training split only.
  - Addressed peer review of `971933a` (fixes 1–5 + t-SNE cluster selection); re-executed `01_eda.ipynb` twice from a fresh kernel with identical `artifacts/suspects.csv` SHA-256 (`627d7157…ec402`). Awaiting the student's metric decision (task 7) before drafting the step 1 report sections (task 8).
- Reviewed Neon's fixes (`5a39510`) against the five review points: all addressed. Fresh-kernel re-run in a copy reproduced `artifacts/suspects.csv` (SHA-256 `627d7157…`) and all 11 figures byte for byte; every markdown claim matches its output. Remaining nit, no change needed: the mixture estimate anchors on the t-SNE main-cloud 1-NN rate (73.1%); anchoring on `line_ratio` ≤ 2.2 gives 73.2% and the same ≈9.9%.
- The student sent the email to the lecturer (task 1) and chose accuracy as the primary metric (task 7; see Decisions).
- Measured the page cost of code in the LaTeX report: EDA sections 5, 6 and 9 (122 code lines, ≈1,190 words, 2 figures, 3 tables) take 6 content pages with code at normal size and 5 at `\footnotesize`; about 100 code lines ≈ 1.4–1.7 pages. The test exposed a bug: markdown tables (pandoc longtables with `\def\LTcaptype{none}`) stopped the compile with "No counter 'none' defined". Fixed in `report/overleaf/preamble.tex` by defining the counter; the test and the real bundle now compile with 0 errors. Uploaded to Overleaf 25/11 with the cover.
- The student chose report format A (24/11): `report/report.ipynb` holds compact, runnable code per section that recomputes its key numbers and figures (training sections load logged results instead of retraining); the step notebooks stay the full working record. Code in the PDF is set at `\small` (10 pt); `\footnotesize` is the fallback if the report nears 30 pages. Next: the student asked for a cover design and a report font, researched and previewed before choosing.
- Cover and fonts (24–25/11). Research: RMIT's brand typefaces are Museo (headlines) and Helvetica Neue LT Pro (body), both commercial; RMIT Red is #E60028, RMIT Blue #000054. Compared four font sets in the real report pipeline (STIX Two, Source Serif Pro, Libertinus, the current Latin Modern) on text width at 11 pt (941, 996, 912, 986 pt for the same paragraph), x-height, and glyph coverage; found that Latin Modern lacks Greek letters and STIX Two Text lacks arrows and relation symbols (now mapped to the maths font). The student chose STIX Two + Heros + Source Code Pro. Cover: previewed three layouts, then three report-style colour variants; the student chose the full-colour one, made more artistic (gradient, spectra wallpaper with a screen blend, larger white-wordmark logo after "the RMIT text looks blurry" in an 80 dpi preview; at 150–400 dpi it is sharp). Assets come from the new `report/make_cover_art.py` (class tiles = the image most correlated with each class mean; wallpaper; recoloured logo) into `report/overleaf/cover/`. Also fixed nbconvert's wrap marker glyph (U+2423, missing in Source Code Pro). Local compile: 0 errors, 0 missing characters.
- Uploaded the new cover, fonts, and the `cover/` folder to the Overleaf project (`COSC3007_Project1_Report`), recompiled with XeLaTeX on TeX Live 2026: 0 errors (4 expected warnings while nothing is cited); the Overleaf project files match the local build; the Overleaf PDF embeds STIX Two Text/Math, TeX Gyre Heros, and Source Code Pro, and its cover matches the local preview. This also uploads the markdown-table fix.
- Task 8 handover (25/11): omp had drafted Objective and Dataset Inspection (compact recomputing code, datasheet table, augmentation table, summary; every number matched `01_eda.ipynb`; ≈6.7 PDF pages, 0 compile errors). The student then assigned the report writing to Neon, with omp as reviewer. The draft is parked on branch `omp/step1-report-draft` (`75b5ee0`) for reference; `report/report.ipynb` on `main` stays the skeleton. Committed the reusable report infrastructure to `main`: `\notebookfigure{label}{caption}` in `preamble.tex` (captions for figures drawn by notebook cells; cite with `\figref`), centred pandas LaTeX tables in `notebook-latex.tex.j2` (use `pd.set_option("styler.render.repr", "latex")` and `pd.set_option("styler.format.escape", "latex")`, otherwise `%` in a cell breaks the compile), and APA BibTeX entries for the nine step 1 sources in `references.bib`.
- The student set the workflow for the rest of the project (plan with omp → Neon builds → omp reviews and fixes → Neon drafts the report → omp checks until it passes); recorded in `AGENTS.md` (new section "Roles and workflow") and Decisions. Neon is the Antigravity chat in this repository (found with `orca agent list --json`). Sent Neon the step 1 report brief by Orca mail.
- Neon drafted `# Objective and Approach` and `# Dataset Inspection` in `report/report.ipynb` (recomputing all step 1 numbers and three figures; all code lines ≤ 88 chars) and aligned step 1 in `explainer/index.html` (group names, `0.7°–4.6°` diagonal gaps, plain-words augmentation safety, train-only threshold note; chip kept `in progress`). Local build and tectonic compile pass with 0 errors, 0 missing characters, and 0 overfull boxes (10 pages total; sections 1–2 span PDF pages 3–9, ≈6.35 pages); flagged `format=nocaption` override in `report/overleaf/preamble.tex` for omp to fix.
- omp reviewed Neon's draft in three rounds:
  - Round 1 (`39c5c6a`): 5 must-fix items (illegible figures, undefined tests, overclaims, class counts, code readability) and 4 should-fix items. omp itself fixed the invisible captions (`57a293d`).
  - Round 2 (`c575ec4`): 4 small edits.
  - Round 3 (`15b8f06`): passed. A fresh-kernel re-run reproduced every output; 0 compile errors; 6.47 pages.
- The student then asked for measures of model complexity and compute, and for research into how grading really works. The research covered:
  - the full rubric: efficiency is ranked "primarily" on trainable parameters and inference time; PA describes "unnecessarily complex, computationally expensive" models; NN describes unverifiable counts or times;
  - spec section 4: discuss computational efficiency, stating the hardware and the procedure;
  - Dehghani et al. (2022, ICLR), "The Efficiency Misnomer"; Canziani et al. (2016); Reddi et al. (2020, MLPerf Inference); the W4 note that separable convolutions cut parameters but not necessarily latency;
  - a probe: the TF profiler counts FLOPs of a Keras 3 model within 2% of 2 × MACs; batch and batch-1 timing both work.
- The student approved all three tiers and chose to infer the grader's timing procedure rather than ask. Updated the step 1 measures, the step 3 harness task, `AGENTS.md` (log columns, timing convention, grading summary), and Decisions.
- Neon rewrote `report/report.ipynb` Section 1.1 (three-tier rubric-to-measures table, dual inference timing, unpublished-grader assumption, baselines) and the proposed Pareto selection rule in Section 1.2, added `canziani2016`, `dehghani2022`, and `reddi2020` to `report/overleaf/references.bib`, and updated the renamed metrics card in `explainer/index.html`. Fresh-kernel execution and Tectonic compile pass with 0 errors, 0 missing characters, and 0 overfull boxes (11 PDF pages total; Sections 1–2 span 6.62 pages, ending ~62% down PDF p. 9).
- Round 4 (`bda55bc`, three-tier Measures of Success) passed apart from wording. The review found Fig. 3's caption alone on the next page. omp added caption-from-metadata [H] figures to `notebook-latex.tex.j2` (`b3699b1`). Neon moved the three captions into cell metadata and fixed the wording (`32040b7`). omp then removed the obsolete `\notebookfigure` macro (`7756477`). Fresh-kernel re-run identical; 0 compile errors; 6.77 pages.
- The student approved the step 1 report sections. Step 1 is done: task 8 ticked, explainer step 1 marked done, step 2 marked in progress. Next: the step 2 plan with the student.
- Overleaf: uploaded the step 1 sources (notebook, figures in `notebook_files/`, preamble, references); the mirror matches the local bundle byte for byte. Two problems:
  - `main.tex` on Overleaf had a stray "software design" typed into line 7, not by omp; restored from the repo.
  - The compile hit the free plan's 10 s limit.
  The student chose local tectonic builds of record. Updated `AGENTS.md` and `README.md`; uploaded the compiled PDF (11 pages, 0 errors) to Overleaf for reading.
- The student set the plan-phase rule: research real practice first, propose an overall plan, then discuss the items one at a time before any work. Recorded in `AGENTS.md` and Decisions. Step 2's first proposal (sent before this rule) was withdrawn; the research comes first.
- Step 2 plan phase:
  - Two research subagents surveyed the evaluation protocol and the label-noise literature (sources listed in step 2), and omp read the book's ch. 5.2 and 6.5.
  - omp proposed an 8-item plan; the student approved each item in turn (Decisions, "Step 2 protocol").
  - The student noted that the report's baseline must be a deep learning model; recorded for the step 3 plan.
- Step 2 build (25/11): Neon built and executed `notebooks/02_split.ipynb` (tasks 1–9), added `load_split()` to `notebooks/project1_utils.py`, saved `artifacts/split.json` and `artifacts/figures/split_tau.png`, and verified byte-identical outputs across two fresh-kernel runs. Exact float64 `line_ratio` (integer ring `4 <= dx² + dy² <= 196`, `1e-9` boundary tolerance, min non-boundary margin `7.66e-4 > 1e-6`, `2,128` > 2.6 vs `2,124` in float32 `01_eda`) gives `v[2999] = 2.399350` (gap `2.78e-4 > 1e-6`), 18-stratum SHA-256 split `20,996 / 4,502 / 4,502` (max class dev `0.0095 pp`, flag dev `0.0044 pp`), `9` cross-split 1-NN pairs (`r >= 0.95`, 0 same-label; `13` all-pairs, 0 same-label), train-only `transition_low = 2.1633` and `τ = 2.7595` (anchor `71.48%`, chance `11.12%`, conservative +0.16 above all-data `2.60` due to 5% bin width), and a pure `numpy`+`hashlib` Cell 1 prototype running in `0.59 s` with verified SHA-256 asserts. Ready for omp review.
- omp reviewed the step 2 build (`3d3ce5b`):
  - **Independent check.** omp's own implementation (a different boundary handling: rounding to 9 decimals) reproduced the flag gap, all three split SHA-256 values, and the train-only bin rates and τ.
  - **Reproducibility.** A fresh-kernel rerun gives byte-identical `split.json` and `split_tau.png`. The Cell 1 prototype runs standalone in an isolated Python with numpy and hashlib only (0.58 s).
  - **Exact line_ratio.** During the build Neon found that float32 masks drop pixels lying exactly on a boundary. omp chose the exact float64 definition: integer ring, 1e-9 tolerance, and an asserted non-boundary margin ≥ 1e-6 (actual 7.7e-4). This gives 2,128 images above 2.6 instead of 2,124, and 2 flag swaps.
  - **Results.** τ = 2.7595 and transition_low = 2.1633 (train only); 0 same-label near-duplicate pairs cross splits.
  - **Fixes omp made.** The band × class table printed test labels (omp's brief had asked for it per class); it now shows test band totals only. The checklist and leakage wording were corrected. Artifacts are unchanged.
- Step 2 report phase (25/11): Neon drafted Section 3 (`# Validation and Preprocessing`) in `report/report.ipynb` (loading `artifacts/split.json`, verifying split SHA-256 hashes, showing split shares, val per-band counts, test band totals only, and regenerating Fig. 4 from stored bins), added 10 APA BibTeX entries to `report/overleaf/references.bib`, and wrote the Step 2 section in `explainer/index.html` (chip kept `in progress`). Fresh-kernel run + Tectonic build pass with 0 errors, 0 missing characters, and 0 overfull boxes (14 PDF pages total; Section 3 spans 2.46 pages, PDF p. 9 [83.6%] to p. 12 [29.3%], within the 2.5-page budget). Ready for omp review.
- Explainer rewrite (25/11): Neon rewrote `explainer/index.html` as a beginner-friendly step-by-step guide (full parts a–h for Steps 0–2 with 4 inline SVG diagrams, 9 verified figures, and `<details>` check-yourself quizzes; planned previews for Steps 3–7 including the deep learning baseline note; 22-entry Concepts Glossary linked from first appearance; 30-entry reference list); verified in headless Chromium with 0 console errors, 0 broken links/images, and 0 desktop/mobile overflow.
- Explainer:
  - Neon's single-page rewrite (`55583e9`) was reviewed. Two errors found: the reference list cited the wrong Wei et al. paper, and the explainer said seeds move accuracy "up to 0.5 pp" (Picard reports a 1.82 pp range).
  - The student then asked for a multi-page, visual, beginner-friendly design.
  - omp researched Mayer's multimedia principles, NN/g on pagination and progressive disclosure, and Distill / explorable explanations. The student approved the design item by item (Decisions). Updated `AGENTS.md` (layout, report-phase wording) and the explainer principle above. Neon is briefed.
  - Multi-page rebuild (25/11): Neon rebuilt `explainer/` into an 11-page static visual study site (`index.html`, `step-0.html`–`step-7.html`, `glossary.html`, `references.html`) with shared `site.css` and vanilla-JS `site.js` (9 interactive widgets, live glossary search & hover/focus/tap tooltips, worked-example quizzes, fixed colour-blind-safe palette, and the three review fixes for Wei et al. 2021, Picard 2021 seed range, and two-sided McNemar p = 0.0487); verified across all 11 pages in headless Chromium at 1280×900 and 375×812 with 0 errors, 0 overflow, visible keyboard focus, and exact Python-verified widget numbers.
- omp reviewed the multi-page explainer (`288974d`) in headless Chromium:
  - **Pages and errors.** All 11 pages load with 0 console or page errors; the step 2 figure loads; no horizontal overflow at 375 px.
  - **Widgets.** McNemar gives p = 0.0487 at (46, 68) and 0.0721 at (46, 66), both matching scipy. The split simulator gives a random-split SD of 0.41 pp and a stratified share of 9.996%. The symmetry picker maps (6, 10) to (26, 22), against (25, 21) for a plain 180° turn.
  - **Fix.** In the monospace font, η² rendered like "n²", so omp moved the 5 η² occurrences out of `<code>`.
  - Concepts Library Batch 1 (25/11): Neon replaced `explainer/glossary.html` with `explainer/concepts.html` (interactive SVG prerequisite map + beginner learning path + live search) and 23 maths-complete concept pages (`explainer/src/concepts/*.md` → `explainer/build_concepts.py` via `.venv` pandoc `--mathml` → `explainer/concepts/*.html`, 1,385 native `<math>` elements with local math font stack only, 7 new vanilla-JS interactive widgets); trimmed `explainer/references.html` and all step pages strictly to the 22 `report/overleaf/references.bib` sources; verified all 13 worked-example/widget numeric check groups via `explainer/tools/check_concepts.py` and audited all 34 pages in headless Chromium at 1280×900 and 375×812 (0 errors, 0 broken links/images/SVGs, 0 desktop/mobile overflow).
- omp fixed hard-to-read maths on the concept pages (student's request, 25/11):
  - **Font.** The machine's only maths font (Noto Sans Math) drew radicals and fractions badly, so STIX Two Math (SIL OFL) is bundled in `explainer/fonts/` and loaded by `site.css`.
  - **Markup clean-up in `build_concepts.py` (`tidy_mathml`).** Thousands separators no longer split numbers ("20, 996"); hats, tildes and bars over single letters are compact, while overlines over longer bases (conjugate F[u,v]) span the base; thin spaces around function names (2 cos θ, m ln 2, arg max r); tight norms ‖x‖; binary +/− spaced, signs after brackets tight; `aligned` rows in display style. The build fails if a rewrite breaks a script's child count.
  - **Line breaks.** Six display formulas wider than the desktop column now break across aligned lines (Wilson half-width, eta-squared sums and decomposition, stratified SD, precision/recall/F1, MACs/FLOPs).
  - **Checked** in Chromium: every one of the 91 display formulas and a sample of inline maths captured and inspected; 0 desktop overflow at 1280 px; no page overflow at 390 px, where 42 wide formulas scroll sideways inside their box; 0 console errors; `check_concepts.py` passes all 13 groups; the build is reproducible.
- omp fixed the maths inside the concept pages' 39 SVG diagrams (26/11):
  - **Notation.** `build_concepts.py` (`tidy_svg_text`) typesets underscore notation (`E_c`, `SS_T`, `k_h`) and Unicode sub/superscript letters (ᵢ ⱼ ₜ ⁻¹, which the UI fonts lack) as real sub- and superscripts; code identifiers such as `default_rng` stay as written.
  - **Layout.** Fixed clipped or overlapping labels in five diagrams (vectors, confusion matrix, eigenvector axes, Pareto box, standard-error chain).
  - **Phones.** Diagrams scroll sideways below 600 px instead of shrinking labels to about 6 px. The first version of this rule (`figure > svg`) matched no diagram, because the build wraps each SVG in a `<div>`, and omp's check measured that empty set; the worker found it, and omp fixed the selector (`figure svg`).
  - **Checked** in Chromium: all 39 diagrams captured and inspected at 1280 px; at 390 px all 38 figure diagrams measured, smallest label 9.6 px, no page overflow; 0 console errors; `check_concepts.py` passes.
- explain-visually pilot (26/11). Neon started the Orca worker (Opus 5.5, high effort, omp harness). It first built a standalone `explainer/visuals/wilson-interval.html`; after the student asked to keep the current structure, Neon forwarded the revised scope (Orca lets only the coordinator message a worker, and only on its latest dispatch). The worker then rebuilt, inside the Wilson concept page, the section 3 figure, a section 4 figure showing the Wilson bounds as the points where the error V |p̂ − p| meets the arch z·√(p(1−p)/n), and the section 8 widget (candidate-p sweep with Play/Prev/Next and drag, six presets including bins 17–19 and the 0/25 boundary), and deleted the standalone page. Neon reviewed it (prose unchanged; 20 bins match `split.json` exactly; 34 pages with 0 console errors) and committed `4897a39`. omp reviewed the figures and widget at 1280 and 390 px.
- omp sent Neon the explainer overhaul brief (26/11): part A applies the three reviewers' batch 1 findings (errors such as cos 0.9456, the Wilson root-location proof, ≈85 MB, Jensen's ≥, the PC1 sign; plus misleading and clarity items); part B starts four Opus 5.5 visual workers on disjoint slices in child worktrees, using the Wilson page as the model (`/tmp/vis-common.md`, `/tmp/vis-spec-W1..W4.md`).
  - Part A done by Neon (`2e8e005`): every finding applied across the 23 concept sources, numbers recomputed. omp reviewed the full source diff against the findings and re-checked the changed numbers (Wilson Q(p̂) step, cos 0.9456, the new tie-free correlation example, 91.02–91.16%, 147,456 and 1,179,648 MACs, p ≈ 2 × 10⁻⁴ for 0.5 pp at n = 100,000, 0.5 pp ≈ 2.2 SD); every page's Python block runs and prints what its comments state. Accepted.
  - Part B merged by Neon (`afb2f5b` W4, `cc3a2ee` W1, `9c66129` W2, `355deb6` W3): every SVG figure and widget on the 23 concept pages and steps 0–4 rebuilt in place (prose unchanged; Neon audited each branch's diff, fixed a `.ss-*` CSS collision between two workers and a `dft-1d` label overlap). omp's review of `main`: 34 pages with 0 console errors and no page overflow at 1280 and 390 px, every widget initialises, smallest label 10.5 px (1280) and 10.08 px (390); omp fixed the McNemar one-sided tail digits (`0f81553`: 0.024362, 0.036063).
  - Visual QA: three reviewer agents inspected all 67 figures and widgets, and omp ran a text-overlap audit (`/tmp/svg_text_audit.js`). omp rejected the reviewers' label-size claims (measured 11 px at 1280) and their step 2 ring-count claim (74/476 and 50/446 are right: off-line pixels are at d ≥ 3), and sent the remaining defects (text crossing lines or other text, legends not matching marks, a blank active τ chip, an invisible PRNG orbit arrow, the hidden X[7] phasor trace, an angle dial with ambiguous ticks, 16.7/16.7/66.7% cells labelled 15/15/70%) to a fix round: four Opus workers on the same slices (`/tmp/vis-fix-W1..W4.md`), merged by Neon.
  - Fix round merged by Neon (`b75ab5b` W4, `14a4545` W1, `aafdcea` W2, `07a2a5d` W3): the 28 defects fixed; one (the stratum strip) was already right at 20 cells. A worker repaired 17 empty git objects after an Orca restart; omp's `git fsck --full` on `main` is clean apart from harmless dangling objects. omp's review of `07a2a5d`: `check_concepts.py` passes; the text audit over all 34 pages and 72 SVGs finds 0 console errors, 0 page overflow, 0 clipped labels, every widget rendered, smallest label 11.00 px at 1280 and 10.08 px at 390, and one overlap flag (hypothesis-tests figure 2, a subscript's box touching the next line, a false positive omp had already inspected); omp inspected 12 of the fixed figures and widgets and re-derived the τ explorer's claim that τ and `transition_low` hold for z from 1.00 to 5.71 (computed: 1.002–5.710). The audit now lives in `explainer/tools/svg_text_audit.js`. Explainer overhaul done.
- Report insights and layout (26/11), after the student's request:
  - `report/highlights.md`: steps 1 and 2 insights, each with finding, evidence, importance within the step and for the whole project, and report treatment; plus each section's logical order. One insight was added for completeness (the central 16 × 16 holds 67% of the between-class variance).
  - `report/build_overleaf.py`: code cells become numbered listings in Appendix A (`appendix_a.tex`), and the body prints "Code: Listing A.n" where their outputs appear; cells tagged `inline` keep their code; the build stops on an em dash in Markdown. Table cells are justified (preamble `\justifying`). omp removed the report's five em dashes.
  - Checked: the report compiles with 0 errors, 0 missing characters, and 0 overfull boxes (16 pages, 7 listings); justified table cells and the appendix inspected in the rendered PDF.
  - Neon rewrote sections 1–3 from the ranked insights (`7db7955`): every Lead and Supporting insight placed in the logical order of `highlights.md`; each section opens with its Lead insights; the "Rubric / spec basis" column replaced by plain goals; 4 inline method cells (point-reflection check, `line_ratio`, SHA-256 stratum ordering, Wilson τ scan, each asserting its result) and 8 appendix listings. omp's review: read the full text against `highlights.md`, re-checked the band table (88.4% below 2.3; 1,357 images in (2.3, 2.6]), bin 18 (χ² = 43.1), the near-duplicate description, and the Cell 1 time; fixed four points (an unmeasured "well-calibrated" claim; "rejects uniform class shares" to "the overall class shares"; "pass all three tests" to "consistent with random labels"; 0.59 s to the notebook's 0.582 s). The PDF of record compiles with 0 errors, 0 missing characters, 0 overfull boxes: 17 pages (sections 1–3 about 8.5 pages; Appendix A 4 pages); no em dashes and no rubric terms in the text.
  - Neon made sections 1–3 self-contained (`38c7c80`): PCA (377), the near-duplicates' `line_ratio` and angles (all 34 above 2.6, 31 within 10° of horizontal), the t-SNE island with a two-panel figure (500 of 5,000, 12.6% against 73.1%, χ² 4.3, ROC-AUC 0.9927, reproduced exactly), the split rebuilt from the data and asserted against the three literal hashes and timed, the within-train 1-NN bins and the Wilson scan, and the cross-split counts (9 and 13, none same-label), each computed and asserted in the report; the build's file check passes. omp's review (`99fce21`): τ and `transition_low` reproduce the stored float64 values exactly, so the assertion now uses the full values at 1e-12 (it used the 4-decimal values at 5e-5); stated the CI and finite-population SD formulas behind ±1.04 pp and 0.41 pp; computed the two float32/float64 flag swaps in the report (they were quoted); narrowed the z range to the asserted 1.01–5.70 with the monotonicity argument (the computed range is 1.002–5.710, so "1.00" was wrong); corrected "leaves test labels unread" to "test band totals only"; reordered the seeds sentence. Executed headless in 24 s; 0 errors, 0 missing characters, 0 overfull boxes; 21 pages; no pointer to an unsubmitted file in the PDF.
  - Neon fitted sections 1–3 to the page budget (`a59d879`): computation and drawing split into separate cells, 8 drawing or table-layout cells tagged `hide-code`, text trimmed by tier with every insight kept. omp's review: none of the 8 hidden cells computes a stated number or asserts anything (each only plots or formats values computed in a printed listing); the trimmed text keeps every Lead and Supporting insight, number, citation, and assertion; a fresh build matches the PDF of record. 17 pages: cover and contents 2, sections 1–3 about 8, the empty sections 4–9 1, references 2, Appendix A 4; 0 errors, 0 missing characters, 0 overfull boxes.
- Code moved inline (26/11, the student's point that the appendix counts toward the 30 pages too): omp measured all-inline code at 10 pt (17 pages, as with the 7 pt appendix) and at 8 pt (16 pages), then removed Appendix A from the build, the template, and the preamble and set code at 8 pt (`065ace4`). Neon removed the obsolete `listing_title` keys and `inline` tags and added lead-in sentences where two printed code cells now meet (`a311891`); omp checked the metadata (8 `hide-code` tags left, no stale keys), the new sentences, and that a fresh build matches the PDF of record (16 pages, 0 errors, 0 missing characters, 0 overfull boxes).
