# COSC3007 Deep Learning — Project 1

Individual assessment (Design Development and Prototyping 1, 30%). Classify
30,000 single-channel 32×32 images (`float32`, values in `[0, 1]`) into nine
pattern classes `{a, b, c, d, e, f, g, h, k}` with Keras on the TensorFlow
backend. Due 11:59 PM, Wednesday 9 December 2026 (Vietnam time).

This file is the single source of rules for every agent (omp, Antigravity,
and their subagents; `CLAUDE.md` imports it).

## Start here

1. Read `PROGRESS.md`: the plan, the decisions, and the log.
2. Continue from its "Where we are" section.
3. If the next task starts a new major step, discuss the order of that step's
   tasks with the student before doing any of them.

## Roles and workflow

Two agents share this repository (decided by the student, 25/11):

- **omp** plans and reviews: it agrees each step's plan with the student,
  writes the briefs, reviews and fixes the work, and checks the report.
- **Neon**, the Antigravity agent, builds: it carries out omp's briefs
  (notebooks, experiments, logged runs, figures) and drafts the report.

Each major step runs in four phases:

1. **Plan.** In this order:
   - omp and Neon each research what real practice offers for the step
     (papers, documentation, established methods), independently and each
     with its own model; they compare findings by Orca mail and agree on one
     final source list. They settle disagreements about sources themselves:
     the primary source (the paper, official documentation) outweighs
     secondary ones, and if they still differ, omp decides and records why.
     The student is never asked to check or choose sources, only to state a
     preference between options, shown with a recommendation;
   - omp proposes an overall plan built on that research;
   - omp and the student discuss its items one at a time.
   No work starts until the student approves.
2. **Build.** omp sends Neon a self-contained brief by Orca mail; Neon does
   the work, commits, pushes, and replies with a summary.
3. **Review.** omp reproduces and checks Neon's work and fixes what is wrong.
4. **Report.** Once the step's work is final, omp writes the step's insights in
   full in `report/highlights.md` and ranks them by importance to the step and to
   the whole project, so that none is left out; the student approves the ranking.
   omp then briefs Neon to draft the step's report sections from it and update
   the step's explainer page. omp checks the draft and returns review notes until
   it passes.

Any other source search (for the report or the explainer) uses the same
two-model research as the plan phase.

Explainer visualisations (figures and "Try it" widgets): Neon starts an Orca
worker running Claude Opus 5.5 at high effort with the `explain-visually`
skill (installed in `~/.agents/skills/`), reviews its work, then commits it:
`orca orchestration worker-start --environment local --worktree current
--agent omp --model anthropic/claude-opus-5-5 --effort high --spec-file <spec>
--json`, then end the turn; Orca wakes Neon when the worker reports. The
worker uses the skill's craft inside the existing pages and site style: it
keeps the site's structure, page templates, prose, theme, and navigation, and
never adds standalone pages or the skill's own page shell.

Free exploration in the model steps (the student, 28/11): every step that builds
or tunes the model (steps 4 and 5, and any later tuning) gives Neon a
free-exploration part in its brief. Neon researches on its own and tries
whatever looks promising within the step's theme, beyond the planned runs. Each
idea is logged like any run: a one-line hypothesis, its source (a citation if
it comes from outside the book), seed 0 first, the common protocol, and paired
against its base. It must not change an approved rule, use the test split,
install packages, or take more GPU time than the brief allows. Results go into
the step notebook. A result that would change a decision goes to omp and the
student as a proposal.

Neon raises open decisions with omp or the student instead of deciding them.
While one agent works on a brief, the other does not edit the files it names.
Orca mail: `orca orchestration send --to orca_session_id:<chat id> --type
dispatch --subject "<task>" --body-file <brief> --json`; find the chat IDs
with `orca agent list --json` (Neon: agent `antigravity` in this repository).

## Working rules

- Discuss before doing. Record something as decided, or tick `[x]`, only once
  the student approves it; until then it is a **proposal**.
- From 1/12 until submission (the student's decision): omp approves in the
  student's place the insight rankings, step closures, report updates for the
  final model, and page re-balancing within the slack, and records each with
  its reason in `PROGRESS.md` Decisions. The final model follows the 1/12 rule
  there. The student reviews the final PDF and reduced notebook and submits.
- One chat per major step; long steps (3–5) may span several chats.
- Never let two sessions edit the same file or train on the GPU at once.
- At the end of a chat: update the Log, Decisions, and "Where we are" in
  `PROGRESS.md`, then commit and push.
- At the end of each major step: the report phase above drafts its sections
  in `report/report.ipynb` and updates the step's page in `explainer/`.
- Reply to the student in Vietnamese. Write every file in English.

## Autonomy

Inside a major step whose task order the student approved, work without
asking: run the whole batch of notebooks and experiments, then report once.

| Do without asking | Ask first |
|---|---|
| Read anything in the repo; read `course-notes/` | Install, upgrade, or remove packages, including `uv sync` |
| Create and run notebooks and experiments that are in the approved plan | Start a new major step (discuss its task order) |
| Edit `notebooks/`, `artifacts/`, `report/`, `explainer/` | Decide anything: metric, data handling, split, model choice, schedule |
| Log runs; tick tasks and update the Log and "Where we are" in `PROGRESS.md` | Evaluate on the test split (step 6 only) |
| Commit and push | Create or change the three submission files |
| | Delete files; touch anything outside this folder; change the plan |

## Commands

Run everything through `uv` from the repository root.

- **Python script:** `env -u LD_LIBRARY_PATH uv run --env-file .env python <script>`
- **Notebook, headless (agents):**
  `uv run jupyter nbconvert --to notebook --execute --inplace --ExecutePreprocessor.kernel_name=dl-project1 --ExecutePreprocessor.timeout=-1 <notebook>`
- **Notebook, interactive (student):** `uv run jupyter lab`, then pick the
  kernel "Python 3.12 (dl-project1)".
- **Long runs:** start in the background, write output to a log file, and
  check `nvidia-smi` first: one training job on the GPU at a time.
- **Report PDF (build of record):** execute `report/report.ipynb` headless,
  then `uv run python report/build_overleaf.py` (writes the bundle
  `report/build/COSC3007_Project1_Report/` and its zip), then compile a copy
  with tectonic (`.tools/` holds tectonic and biber, local-only and
  git-ignored) and keep the PDF in `report/build/`:
  `rm -rf /tmp/olv && cp -r report/build/COSC3007_Project1_Report /tmp/olv && (cd /tmp/olv && PATH="$OLDPWD/.tools/bin:$PATH" TECTONIC_CACHE_DIR="$OLDPWD/.tools/tectonic-cache" tectonic -X compile --keep-logs main.tex) && cp /tmp/olv/main.pdf report/build/COSC3007_Project1_Report.pdf`
  Require 0 errors, 0 "Missing character", and 0 "Overfull" in `main.log`.
- **Overleaf mirror:** upload the changed sources and the compiled PDF to
  project `COSC3007_Project1_Report` so the student can read it there. It does
  not compile on Overleaf: the free plan stops at 10 s, and the report needs
  about 9 s locally at 11 pages.

GPU caveat: the TensorFlow 2.21.0 wheel cannot find `libcusolver.so.11`, so
TensorFlow sees no GPU unless `LD_LIBRARY_PATH` points at
`.venv/lib/python3.12/site-packages/nvidia/cusolver/lib`. The kernel
`dl-project1` and `.env` set it; `uv run --env-file` does not override a
variable already set in the shell, hence `env -u LD_LIBRARY_PATH`. After
rebuilding `.venv`, re-register the kernel:

```
uv run python -m ipykernel install --sys-prefix --name dl-project1 \
  --display-name "Python 3.12 (dl-project1)" \
  --env LD_LIBRARY_PATH "$PWD/.venv/lib/python3.12/site-packages/nvidia/cusolver/lib"
```

Never put this workaround in notebook code: the grader's machine differs.

## Layout

```
AGENTS.md, CLAUDE.md, PROGRESS.md, README.md    project docs
project1_instructions.md, rubric PDF            the spec and rubric
pyproject.toml, uv.lock, .python-version, .env  environment
student_dataset.npz                             course data (ignored)
<sid>_project1_reduced_notebook.ipynb           submission files, at the root
<sid>_project1_model.keras                        beside the dataset, as the
<sid>_project1_report.pdf                         grader runs them
notebooks/   working notebooks (not submitted): project1_utils.py, 01_eda.ipynb,
             02_split.ipynb, 03_baseline.ipynb, …
report/      report.ipynb (the report source and the full experimental notebook)
             highlights.md (each step's insights, analysed and ranked)
             build_overleaf.py, notebook-latex.tex.j2 (notebook → LaTeX bundle)
             overleaf/ (LaTeX sources: cover, preamble, metadata, body, references.bib)
             build/ (generated bundles, ignored)
artifacts/   split.json, experiments.csv, figures/*.png (committed)
models/      experiment models (ignored)
explainer/   static multi-page study site for the student (English): index.html,
             step-N.html, models.html (every architecture in experiment order;
             data from tools/build_models_data.py), concepts.html, concepts/
             (built from src/concepts/ by build_concepts.py), references.html,
             fonts/, shared
             site.css/site.js (vanilla JS only; no libraries, CDNs, or remote
             fonts)
```

Create a folder when its first file is written; no placeholder files.

## Conventions

- Notebooks are numbered by step (`01_eda.ipynb`, `05a_ablations.ipynb`) and
  must run top to bottom on a fresh kernel.
- `notebooks/project1_utils.py` holds only shared helpers (data loading,
  timing, `log_run`). Model and training code stay visible in the notebooks:
  the report is a PDF of a notebook, and the reduced notebook cannot import
  local files.
- Seed every training run with `keras.utils.set_random_seed(seed)` and enable
  deterministic ops; record the seed.
- Every training run calls `log_run(...)`, which appends one row to
  `artifacts/experiments.csv`: time, step, notebook, config, seed, val acc,
  val loss, train–val accuracy gap, trainable and total params, FLOPs per
  image, `.keras` size, epochs, training time, inference time, hardware,
  notes. `PROGRESS.md` only summarises key results (the three tiers of
  measures are defined in its step 1 "Measure of success").
- Measure inference time the same way every time, after a warm-up, with the
  hardware, batch size, and TensorFlow version stated: (a) `predict_fn` on a
  whole split, as Cell 3 calls it, in ms per image, median of repeated runs,
  on CPU and GPU (the primary figure); (b) batch-1 latency, median and 90th
  percentile over at least 1,000 calls.
- Step notebooks save figures to `artifacts/figures/` as PNG for the explainer.
  The report draws its own figures from its own code.
- The report and the repository (the student's decision, 27/11):
  - **The report** is the PDF export of `report/report.ipynb`. It analyses and interprets:
    every claim's evidence (numbers, tables, figures) is in the PDF itself, because the
    grader may not follow a link. Its notebook still runs top to bottom from
    `student_dataset.npz` and computes what it shows.
  - **Code in the PDF** is only code that defines a method of this project (short and worth
    reading: for example `line_ratio`, the τ rule, the SHA-256 split ordering; later the
    model and the training step). All other code stays in the notebooks, hidden from the
    PDF, and the text links to it in the repository.
  - **Step notebooks** (`notebooks/`) are the complete experimental record: everything
    tried, including what was dropped, with its result. Every analysis the report states is
    also in its step notebook.
  - **Completeness:** the report gives every insight its full treatment and mentions
    everything else that was tried with its result (one line and a link is enough for
    minor items). Each step notebook ends with an inventory table (what was tried, the
    result, where the report treats it); omp checks it against the report.
  - **Links** use `\repolink{path}{text}`, built from one base URL and one tag defined in
    the report's metadata, and the build checks that every linked path exists. The
    repository becomes public at the submission deadline as it is, history included (the
    student, 1/12), with the links pinned to a tag set at step 7.
    Bare local paths without a link are still not allowed in the report text.
- Keep three things separate:
  - **the report** (text and `report/overleaf/references.bib`);
  - **the code behind the report** (`report/report.ipynb` for what the PDF shows; step
    notebooks for the full experiments);
  - **the explainer**.
  Cite every method from outside the course book in the report (APA style):
  add the BibTeX entry to `references.bib` and write `\textcite{key}` or
  `\parencite{key}` in the report notebook's markdown. Step notebooks may cite
  more sources than the report. The explainer cites only `references.bib`
  sources and may point to the step notebooks.
- Numeric precision:
  - Arrays go in binary files (`.npz`, `.npy`, `.keras`). Floats in JSON or
    CSV are written at full round-trip precision: never round before saving,
    only when displaying.
  - Statistics, means, thresholds, and CIs are computed in float64. Accuracy
    comes from integer counts; store both counts. Training and inference stay
    float32; float16 or mixed precision only as a measured step 5 experiment.
    Accumulate with `np.sum` or float64, never with a float32 running loop.
  - Every threshold decision asserts a margin between the threshold and the
    nearest value. Thresholds are stored at full float64.
  - Displayed digits match the uncertainty: accuracy to 0.1 pp, p-values to
    2 significant figures, parameters and FLOPs as exact integers, times to
    3 significant figures with the hardware.
  - Verification compares hashes, indices, and counts exactly, and floats
    with `np.isclose` at a stated tolerance.
- Report notebook: top-level sections are `#` headings without numbers (LaTeX
  numbers them). stderr output (library logs) is dropped from the export.
- Report writing:
  - Rank decides what goes in and how much space it gets (`report/highlights.md`);
    the text follows logical order, each insight after those it builds on.
  - Clarity outranks terseness (the student's rule, 27/11). The reader knows deep learning
    but has not seen this project or its code. Every number says what it measures and on
    what (write "the largest class is 1.14 times the smallest", never "ratio 1.14"); every
    term, symbol, and abbreviation is defined in plain words at first use; every check
    gives its question, method, result, and consequence. Full sentences, one idea each: no
    stacked brackets, slash-compressed lists, or noun stacks. Printed outputs, table
    headers, and captions follow the same rule. Fit the page budget by cutting low-rank
    content and moving implementation detail into code comments, never by compressing
    sentences into notes.
  - Conciseness (the student, 28/11, after the lecturer asked for quality and conciseness
    over length): each point is made once. Tables carry the numbers and the text interprets
    them; a number already in a table is not repeated in the text unless the argument needs
    it; a section does not restate an earlier one. Sentences stay full and terms are still
    defined at first use: concise means fewer points said once, not compressed sentences.
  - No em dashes (the build stops on one). No marks, points, or rubric levels in the
    text: state the goals (accuracy, efficiency, reliability) in the report's own words.
  - Text and table cells are justified (set in the preamble).
  - Every table has a number and a caption and is cited by number (`\tabref`); the build
    stops on a table without one. Figures must be legible at print size.
  - Claims match their evidence: say what a test supports, give an interval or a decision
    rule beside a rate, and name the assumptions of an estimate.
  - Printed code (method code only, see above) sits in the body next to its outputs, at
    8 pt; there is no code appendix. A cell tagged `hide-code` shows only its outputs; a
    cell tagged `hide-cell` shows nothing. A number stated in the text either appears in a
    visible output or table, or is pinned in the notebook with `pin(...)` (an assert that
    the computed value formats to the quoted text); the build lists numbers in the text
    that are neither. The final model's training code is Cell 1 of the reduced notebook
    (submitted), which the report cites instead of reprinting.
  - Code is readable wherever it lives (the grader may open the notebooks): one short
    comment per logical block (what it computes and why), one assignment per line,
    descriptive names, shared helpers instead of repeats.
  - Page budget (30 A4 pages in total, everything included; the student, 28/11, replacing
    the 27/11 "trim at step 7" rule). Every section is written to its budget from the
    start: cover and contents 2; 1 Objective and Approach 1.5; 2 Dataset Inspection 3.5;
    3 Validation and Preprocessing 2.5; 4 Model Architecture 2.5; 5 Training Methodology
    2.5; 6 Experiments and Results 7 (baseline 2.5, step 4 1.5, step 5 3); 7 Evaluation and
    Error Analysis 2.5; 8 Reflection and Reproducibility 1.5; 9 Sources and Acknowledgements
    0.5; references 2; slack 2 (space left by floats). The budget may be re-balanced after
    step 5 within the slack. Content is fitted by rank (`report/highlights.md`): Lead
    insights in full, Supporting shortened, Brief items one line with a link; never by
    compressing sentences. Trimmed material stays in the step notebooks and is linked.
    Sections written before 28/11 (2, 3, 5, 6.1) are cut to budget in the step 4 report
    phase.
- The report PDF is compiled locally with tectonic (XeLaTeX engine) from the
  bundle; Overleaf only mirrors the sources and the PDF. Edit the sources in
  this repository, never in Overleaf: re-uploading overwrites Overleaf edits.

## Definition of done

A task is done when its notebook runs top to bottom on a fresh kernel, its
runs are logged, its figures are saved, `PROGRESS.md` is updated, and the
work is committed and pushed.

## Off-limits

- The test split: no use for any decision before step 6, then once per frozen final model, with the expectation recorded beforehand. It was read on 1/12 (the 32-row model), by the student's decision of 9/12 once more for the adopted 16-row model after the choice was made, and on 14/12, after submission and at the student's request, once for the source-recovery ensemble E (`artifacts/phase/`). It is never trained on in any form; any further choice made on it is selection on the test split.
- `course-notes/`: read-only (it is another repository).
- Course data and experiment models: never commit them.
- Pretrained weights, external code, and outside methods: only with a citation.

## What the grade rewards

`Design Development and Prototyping 1 (30%).pdf`:

- **Model Performance (50):** ranked on the "designated model performance
  metric (e.g., accuracy, F1-score)" over the private `instructor_dataset.npz`.
  The lecturer lets each student choose the metric and ranks on it; the
  student chose **accuracy** (24/11, see `PROGRESS.md` Decisions), which is
  also what Cell 3 must report. Select models by validation accuracy.
  HD and DI require ranking in the top 20% and 40% of valid submissions.
- **Model Efficiency and Design (30):** ranked "primarily" on trainable
  parameters and inference time; "unnecessarily complex, computationally
  expensive" models score PA, unverifiable counts or times score NN. Also
  needs a justified, systematically refined architecture.
- **Scientific Reasoning and Communication (20):** baseline, ablations,
  alternative approaches, hyperparameter experiments, reproducibility.

Predictive performance and efficiency are both ranked. Every experiment
records the three tiers together: accuracy, trainable parameters, and
inference time; FLOPs, size, and training time; seed spread and the
train–validation gap.

## Hard constraints

From `project1_instructions.md`:

- Keras with the TensorFlow backend only; PyTorch and JAX are not allowed.
- No external datasets for training or validation. Pretrained weights are
  allowed only with citation, justification, and all required code.
- The data may contain irrelevant or mislabelled images. Investigate them and
  document the decision.
- Create and document your own split and seeds. Fit nothing on validation or
  instructor data.
- Learned preprocessing (for example an adapted `keras.layers.Normalization`)
  must live inside the saved `.keras` model.
- Submit exactly: `<student_id>_project1_model.keras`,
  `<student_id>_project1_reduced_notebook.ipynb`, and
  `<student_id>_project1_report.pdf` (PDF of the full experimental notebook,
  at most 30 A4 pages). The lecturer confirmed on Teams (28/11, answering
  another student): "30 pages in total, please, including everything" (title
  page, contents, appendix, references), and "focus on the quality and
  conciseness of your report rather than its length".
- Reduced notebook has exactly three code cells. Cell 1 loads
  `student_dataset.npz`, preprocesses, trains `model`, and defines
  `predict_fn`. Cell 2 loads the `.keras` file into `model` and defines the
  same `predict_fn` without touching the dataset. Cell 3 runs unchanged after
  either path from a fresh kernel. Files sit beside the notebook, so the cells
  cannot import a local package.
- Academic honesty statement at the top of the report and the reduced
  notebook. Disclose AI tool use and cite external code.

## Where to look

- `PROGRESS.md` — plan, decisions, log, experiment summary.
- `project1_instructions.md` — the spec: deliverables, notebook cells,
  report sections.
- `Design Development and Prototyping 1 (30%).pdf` — Project 1 rubric.
- `course-notes/` — link to
  `~/RMIT/ai-learning-lab/03 Deep Learning/Deep Learning at RMIT/`. Weekly
  notes (W3–W5 cover image classification and convnets) and *Deep Learning
  with Python*, third edition. A reference for what the course taught, not a
  limit: methods from outside the course are fine when cited. Read-only.

## Reusing MLA2 (`~/RMIT/MLA2`)

MLA2 is a group PyTorch project. Reuse its methods, not its code: this is
individual work and PyTorch is banned here.

- **Reuse the method:** one frozen stratified split with recorded seeds;
  statistics fitted on training data only; duplicate and leakage audit before
  splitting; a log row for every training run; written reasons for each
  decision, ready for the report.
- **Leave behind:** `src/fashion/data/images.py` (EXIF, letterbox, resize,
  streaming statistics: this data is already 32×32 in memory),
  `src/fashion/data/torch.py` loaders, the `src/` package layout, the
  protected-target pipeline, and MLA2's "train from scratch only" rule.
