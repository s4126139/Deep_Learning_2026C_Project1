# Project 1 — Plan and log

Due: **11:59 PM, 9 December 2026 (Vietnam time)**. Submit exactly 3 files:
`<student_id>_project1_model.keras`, `<student_id>_project1_reduced_notebook.ipynb`,
`<student_id>_project1_report.pdf` (≤ 30 A4 pages).

Student ID: _not confirmed_ (GitHub account is `s4126139`).

## Where we are

- **Current step:** 0 — Setup.
- **Next:** install `.venv` (TensorFlow + CUDA, Jupyter) once the package list is approved.
- **Blocked by:** nothing.

## Working rules

- One chat per major step. Long steps (3–5) may span several chats.
- At the start of a chat: read this file and continue from "Where we are".
- Discuss before doing. Mark something "decided" or tick `[x]` only once it is approved; until then, record it as a **proposal**.
- Confirm every installation first, and install only inside the project folder.
- At the end of a chat: update the Log, Decisions, and "Where we are", then commit and push.
- Never let two chats edit the same file or train on the GPU at the same time.

## Principles

- Follow the workflow of chapter 6 of *Deep Learning with Python*, third edition (the universal workflow).
- `course-notes/` (weekly notes + the book) is a **reference** for what the course taught, not a limit. Methods from outside the course are allowed; cite them (papers, documentation) for the report's Sources section.
- The spec's constraints still hold: Keras with the TensorFlow backend only; no external datasets; cite external code and disclose AI use.

## Plan

Each step has an output and a completion criterion. Dates are tentative.

### Step 0 — Setup (20–21/11)

- [x] Git, private GitHub repo `s4126139/Deep_Learning_2026C_Project1`
- [x] `uv init`, pin Python 3.12, cache inside the folder
- [ ] Install packages into `.venv`, generate `uv.lock`
- [ ] Check that TensorFlow sees the NVIDIA GPU
- [ ] Register a Jupyter kernel pointing at `.venv`

**Done when:** a notebook runs `import keras` on the TensorFlow backend and sees the GPU.

### Step 1 — Define the task (21–23/11) · book 6.1, 6.3, 6.4

- [ ] State the problem: 9-class classification of 32×32 greyscale images
- [ ] EDA: sample images, value distribution, class distribution
- [ ] Quality checks: irrelevant images, suspected mislabels, near-duplicates
- [ ] Choose the measure of success, **after** EDA (book: 6.3 Understand your data comes before 6.4 Choose a measure of success)

**Measure of success (proposal, decide after EDA):**

- **Primary metric: accuracy, inferred from the spec, not stated outright.** Cell 3 must "report classification accuracy" on the instructor set. The rubric only says "designated model performance metric (e.g., accuracy, F1-score)".
- **Diagnostic metrics** (not used for model selection): confusion matrix, per-class recall, macro-F1. Their weight depends on what EDA shows about class balance.
- **Efficiency metrics:** trainable parameters; inference time measured with a fixed batch size, warm-up, median over repeated runs, hardware stated.
- **Common-sense baselines:** majority class and random guessing; compute after EDA.
- **Loss:** `sparse_categorical_crossentropy` (what training optimises, distinct from the evaluation metric).
- **Model selection rule:** among models whose val acc is within **X** percentage points of the best, pick the one with the fewest parameters and fastest inference. Set X after the baseline.
- **No ROC AUC**, because Cell 3 computes only accuracy.

**Done when:** an EDA notebook and a list of suspect images with a handling decision exist.

### Step 2 — Prepare the data and evaluation protocol (23–24/11) · book 6.5.1, 6.5.2

- [ ] Decide how to handle bad images / mislabels (keep, drop, or relabel), with reasons
- [ ] Fixed stratified split with recorded seed: train / val / test
- [ ] Learned preprocessing (`Normalization.adapt`) fitted on train only, inside the model
- [ ] Choose hold-out or K-fold for comparing models

**Done when:** the split indices are saved and anyone rerunning gets the same split.

### Step 3 — Beat a baseline (24–26/11) · book 6.5.3

- [ ] Build the measurement harness: val acc, params, inference time, one log row per run
- [ ] Small convnet from the book that clearly beats the common-sense baseline

**Done when:** the first row of the experiment log, with all three numbers.

### Step 4 — Scale up until it overfits (26–28/11) · book 6.6

- [ ] Add layers, width, epochs until val loss starts getting worse
- [ ] Plot train/val learning curves

**Done when:** we know how much capacity the model needs.

### Step 5 — Regularise and tune (28/11–3/12) · book 6.7, plus methods from outside the book

- [ ] Architecture ablations: BatchNorm, residual connections, `SeparableConv2D`, `GlobalAveragePooling2D`
- [ ] Regularisation: dropout, weight decay, data augmentation (measure each type, assume nothing)
- [ ] Hyperparameters: learning rate, schedule, optimiser, batch size
- [ ] Model-size sweep, plot val acc against parameter count
- [ ] Candidate methods from outside the book (each needs a citation): label smoothing, cosine LR schedule, AdamW, knowledge distillation (large teacher → small student, helps the efficiency ranking), label-noise detection via out-of-fold loss
- [ ] Alternative approach (book 8.6): CNN from scratch vs ImageNet-pretrained backbone, both as feature extraction (possibly only the first few layers, since our images differ a lot from ImageNet) and as fine-tuning. Compare accuracy, params, and inference time on the same split; choose by the rule from step 1. If pretrained is used: cite the weights, justify the fit, keep `preprocess_input` inside the model, and have Cell 1 download the weights automatically.

**Done when:** a comparison table exists and one configuration is chosen by the rule from step 1.

### Step 6 — Final evaluation (3–5/12) · end of book 6.7

- [ ] Freeze the configuration (decide here whether to retrain on train+val)
- [ ] Evaluate on test **exactly once**
- [ ] Error analysis: confusion matrix, misclassified images
- [ ] Measure params and inference time on CPU and GPU
- [ ] Save `<student_id>_project1_model.keras`

**Done when:** the final model file and the numbers for the report exist.

### Step 7 — Submission (5–8/12) · book 6.8

- [ ] Reduced 3-cell notebook; both Cell 2 → 3 and Cell 1 → 3 run from a fresh kernel
- [ ] Full experimental notebook following the spec's report sections
- [ ] Export PDF ≤ 30 pages, check legibility
- [ ] Academic honesty statement, AI disclosure, cited sources

**Buffer:** 8–9/12.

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
- Added the Working rules section; translated this file to English.
- Removed "train from scratch, no pretrained" from Decisions: it was never approved and rested on a pre-EDA look at the images. Pretrained vs from scratch is now an experiment in step 5.

## Decisions

| Date | Decision | Reason |
|---|---|---|
| 20/11 | Python 3.12, constrained to `<3.13` | TF 2.21 has no wheel for 3.14; 3.12 is already on the machine. |
| 20/11 | Everything installed inside the folder (`.venv`, `.uv-cache`) | Easy to remove afterwards. |
| 20/11 | Follow chapter 6 of the book; `course-notes/` is a reference, methods from outside the course allowed with citation | The notes and book are what the course taught, not a limit on methods. |

## Experiment log

One row per training run. Record val acc, params, and inference time together.

| # | Date | Model / change | Seed | Params | Val acc | Inference (ms/batch, hardware) | Notes |
|---|---|---|---|---|---|---|---|

## Environment

- Linux, 32 CPU threads, 2 GPUs: NVIDIA RTX 4070 Laptop 8 GB (driver 615.78), Intel UHD (iGPU). Only the NVIDIA GPU is usable by TensorFlow.
- Python 3.12.13 (uv). Package versions: record after installation, from `uv.lock`.

## Data (preliminary check, not EDA)

- 30,000 images `(32, 32)`, `float32`, values in [0, 1], no NaN.
- No exact duplicates.
- Class counts: a 3334, b 3366, c 3446, d 3309, e 3066, f 3331, g 3492, h 3293, k 3363.
- Per-image mean brightness: 0.20–0.37; per-image standard deviation: 0.13–0.21.
- Not yet checked: irrelevant images, mislabels, near-duplicates.

## Open questions

- Confirm the student ID.
- Ask the lecturer / Canvas: is Project 1's "designated performance metric" accuracy?
- Experiment log: kept by hand here, or written automatically by code to `experiments.csv`?
- PDF export: `nbconvert --to webpdf` (Chromium) or LaTeX.
- Language: the report must be in English.
