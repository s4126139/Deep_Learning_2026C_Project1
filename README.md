# COSC3007 Deep Learning — Project 1

Image classification with Keras (TensorFlow backend): 30,000 single-channel
32×32 images, nine pattern classes `{a, b, c, d, e, f, g, h, k}`.
Individual assessment, due 9 December 2026.

The model is ranked on both predictive performance and efficiency (trainable
parameters and inference time), so every experiment records validation
accuracy, parameter count, and inference time together.

## Status

See [`PROGRESS.md`](PROGRESS.md) for the plan, the current step, the decisions
and their reasons, and the log. Rules for AI agents are in
[`AGENTS.md`](AGENTS.md).

## Setup

Requires Linux, [uv](https://docs.astral.sh/uv/), and Python 3.12 (uv picks
it up; TensorFlow 2.21 has no wheel for Python 3.14). For GPU training, an
NVIDIA GPU and driver; CUDA libraries come from pip.

```
uv sync
uv run python -m ipykernel install --sys-prefix --name dl-project1 \
  --display-name "Python 3.12 (dl-project1)" \
  --env LD_LIBRARY_PATH "$PWD/.venv/lib/python3.12/site-packages/nvidia/cusolver/lib"
```

Everything installs inside the project folder (`.venv/`, `.uv-cache/`).

**GPU note.** The TensorFlow 2.21.0 wheel cannot find `libcusolver.so.11`
on its own, so TensorFlow reports no GPU. The kernel above and the `.env`
file set `LD_LIBRARY_PATH` to fix this. `.env` holds an absolute path for
this machine; edit it if the project lives elsewhere.

## Usage

- Interactive: `uv run jupyter lab`, then pick the kernel
  "Python 3.12 (dl-project1)".
- Headless:
  `uv run jupyter nbconvert --to notebook --execute --inplace --ExecutePreprocessor.kernel_name=dl-project1 --ExecutePreprocessor.timeout=-1 notebooks/<notebook>.ipynb`
- Scripts: `env -u LD_LIBRARY_PATH uv run --env-file .env python <script>`

### Report

The report is the experimental notebook `report/report.ipynb`, typeset on
Overleaf:

1. Execute the notebook (headless command above), then
   `uv run python report/build_overleaf.py`.
2. On Overleaf (project `COSC3007_Project1_Report`): the first time, **New
   Project → Upload Project** with `report/build/COSC3007_Project1_Report.zip`,
   then **Menu → Settings → Compiler: XeLaTeX**. Later updates: upload
   `notebook.tex` and the files in `notebook_files/` again, replacing the old
   ones.
3. Download the PDF from Overleaf as `<student_id>_project1_report.pdf`.

Edit the sources here, not on Overleaf. `report/build/Individual_Template.zip`
is the general report template for individual assignments in any course,
modelled on the group report template (see `report/overleaf-template/README.md`).

## Layout

| Path | Contents |
|---|---|
| `notebooks/` | One experimental notebook per step, plus `project1_utils.py` (shared helpers) |
| `report/report.ipynb` | Full experimental notebook; the report source |
| `report/overleaf-template/` | General individual-assignment LaTeX template (any course) |
| `report/overleaf/` | Project 1 overlay for the template: metadata, references |
| `report/build_overleaf.py` | Exports the notebook to LaTeX and builds the Overleaf zips in `report/build/` |
| `artifacts/` | Split indices, `experiments.csv` (one row per training run), figures |
| `models/` | Experiment models (not committed) |
| `explainer/index.html` | Static page explaining the work, with figures |
| `project1_instructions.md` | Assignment specification |

## Submission

Three files at the repository root, beside the dataset:

- `<student_id>_project1_model.keras`
- `<student_id>_project1_reduced_notebook.ipynb` (exactly three code cells:
  train, load, evaluate)
- `<student_id>_project1_report.pdf` (at most 30 A4 pages)

## Data

`student_dataset.npz` is course data and is not in this repository. Place it
at the repository root. The private `instructor_dataset.npz` is used only by
the grader.
