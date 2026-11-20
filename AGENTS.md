# COSC3007 Deep Learning — Project 1

Individual assessment (Design Development and Prototyping 1, 30%). Classify
30,000 single-channel 32×32 images (`float32`, values in `[0, 1]`) into nine
pattern classes `{a, b, c, d, e, f, g, h, k}` with Keras on the TensorFlow
backend. Due 11:59 PM, Wednesday 9 December 2026 (Vietnam time).

## Start here

Read `PROGRESS.md` before doing anything. It holds the plan, the current
step, the decisions, and the working rules: discuss before doing, confirm
every installation, and record a proposal as decided only once the student
approves it.

## What the grade rewards

`Design Development and Prototyping 1 (30%).pdf`:

- **Model Performance (50):** ranked on the "designated model performance
  metric (e.g., accuracy, F1-score)" over the private `instructor_dataset.npz`.
  Neither document names the metric outright; Cell 3 must report
  classification accuracy, so accuracy is the working assumption.
  HD and DI require ranking in the top 20% and 40% of valid submissions.
- **Model Efficiency and Design (30):** trainable parameters and inference
  time, also ranked, plus a justified, systematically refined architecture.
- **Scientific Reasoning and Communication (20):** baseline, ablations,
  alternative approaches, hyperparameter experiments, reproducibility.

Predictive performance and efficiency are both ranked. Every experiment should
record validation accuracy, trainable parameters, and measured inference time
together.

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
  at most 30 A4 pages).
- Reduced notebook has exactly three code cells. Cell 1 loads
  `student_dataset.npz`, preprocesses, trains `model`, and defines
  `predict_fn`. Cell 2 loads the `.keras` file into `model` and defines the
  same `predict_fn` without touching the dataset. Cell 3 runs unchanged after
  either path from a fresh kernel. Files sit beside the notebook, so the cells
  cannot import a local package.
- Academic honesty statement at the top of the report and the reduced
  notebook. Disclose AI tool use and cite external code.

## Where to look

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
