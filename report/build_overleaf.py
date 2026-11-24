"""Build the Overleaf upload bundles.

Outputs in report/build/ (git-ignored); Overleaf names an uploaded project
after its zip file:

- Individual_Template.zip: the general template (report/overleaf-template/).
- COSC3007_Project1_Report.zip: the template without its example sections, the
  Project 1 overlay (report/overleaf/), and report/report.ipynb exported to
  LaTeX (notebook-preamble.tex, notebook.tex, notebook_files/).
- Individual_Template/ and COSC3007_Project1_Report/: the same bundles unzipped.

The notebook is exported as saved: execute it first so its outputs are current.

Run from the repository root:  uv run python report/build_overleaf.py
"""

import os
import shutil
import zipfile
from pathlib import Path

import nbformat
import pypandoc
from nbconvert import LatexExporter

REPORT = Path(__file__).resolve().parent
TEMPLATE_DIR = REPORT / "overleaf-template"
OVERLAY_DIR = REPORT / "overleaf"
NOTEBOOK = REPORT / "report.ipynb"
NOTEBOOK_TEMPLATE = REPORT / "notebook-latex.tex.j2"
BUILD = REPORT / "build"
FIGURES_DIR = "notebook_files"
BEGIN, END = r"\begin{document}", r"\end{document}"


def export_notebook() -> tuple[str, str, dict[str, bytes]]:
    """Return the notebook's LaTeX preamble, body, and output figures."""
    # nbconvert runs `pandoc` from PATH; pypandoc-binary ships it inside .venv.
    pandoc_dir = str(Path(pypandoc.get_pandoc_path()).parent)
    os.environ["PATH"] = pandoc_dir + os.pathsep + os.environ.get("PATH", "")

    exporter = LatexExporter(
        template_file=str(NOTEBOOK_TEMPLATE),
        exclude_input_prompt=True,
        exclude_output_prompt=True,
    )
    notebook = nbformat.read(NOTEBOOK, as_version=4)
    # stderr holds library logs (e.g. TensorFlow start-up), not results.
    for cell in notebook.cells:
        if cell.cell_type == "code":
            cell.outputs = [
                out for out in cell.outputs
                if not (out.output_type == "stream" and out.name == "stderr")
            ]
    tex, resources = exporter.from_notebook_node(
        notebook, resources={"output_files_dir": FIGURES_DIR, "unique_key": "notebook"}
    )
    if tex.count(BEGIN) != 1 or tex.count(END) != 1:
        raise RuntimeError(f"expected exactly one {BEGIN} and {END} in the export")
    preamble, _, rest = tex.partition(BEGIN)
    body = rest.partition(END)[0]
    return preamble.strip() + "\n", body.strip() + "\n", resources.get("outputs", {})


def copy_tree(src: Path, dest: Path, skip: set[str] = frozenset()) -> None:
    for path in sorted(src.rglob("*")):
        if path.is_file() and path.name not in skip:
            target = dest / path.relative_to(src)
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(path, target)


def write_zip(folder: Path, archive: Path) -> None:
    with zipfile.ZipFile(archive, "w", zipfile.ZIP_DEFLATED) as zf:
        for path in sorted(folder.rglob("*")):
            if path.is_file():
                zf.write(path, path.relative_to(folder))


def fresh_dir(path: Path) -> Path:
    shutil.rmtree(path, ignore_errors=True)
    path.mkdir(parents=True)
    return path


TEMPLATE_NAME = "Individual_Template"
PROJECT1_NAME = "COSC3007_Project1_Report"
# Template files the notebook-based report replaces or does not use.
PROJECT1_SKIP = {"README.md", "01_section.tex", "appendix_a.tex"}


def build_template() -> Path:
    folder = fresh_dir(BUILD / TEMPLATE_NAME)
    copy_tree(TEMPLATE_DIR, folder)
    archive = BUILD / f"{TEMPLATE_NAME}.zip"
    write_zip(folder, archive)
    return archive


def build_project1() -> Path:
    folder = fresh_dir(BUILD / PROJECT1_NAME)
    copy_tree(TEMPLATE_DIR, folder, skip=PROJECT1_SKIP)
    copy_tree(OVERLAY_DIR, folder)  # overrides metadata.tex, body.tex, references.bib

    preamble, body, figures = export_notebook()
    (folder / "notebook-preamble.tex").write_text(preamble, encoding="utf-8")
    (folder / "notebook.tex").write_text(body, encoding="utf-8")
    for name, data in figures.items():
        target = folder / name
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)

    archive = BUILD / f"{PROJECT1_NAME}.zip"
    write_zip(folder, archive)
    return archive


def main() -> None:
    BUILD.mkdir(exist_ok=True)
    for archive in (build_template(), build_project1()):
        with zipfile.ZipFile(archive) as zf:
            print(f"{archive.relative_to(REPORT.parent)}: {len(zf.namelist())} files")


if __name__ == "__main__":
    main()
