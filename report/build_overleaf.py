"""Build the Overleaf upload bundle for the Project 1 report.

Outputs in report/build/ (git-ignored):

- COSC3007_Project1_Report.zip: the LaTeX sources (report/overleaf/) and
  report/report.ipynb exported to LaTeX (notebook-preamble.tex, notebook.tex,
  notebook_files/). Overleaf names an uploaded project after its zip file.
- COSC3007_Project1_Report/: the same bundle unzipped.

The notebook is exported as saved: execute it first so its outputs are current.

Code prints in the body next to its outputs (8 pt, set in the preamble). A cell tagged
"hide-code" draws a figure or lays out a table from values computed in printed cells: the
PDF shows its outputs only, and the build stops if such a cell contains ``assert`` or
``print(``.
The build also stops if a Markdown cell contains an em dash (the report's style avoids them),
if any cell names a file that is not submitted (step notebooks, artifacts/, PROGRESS.md), or
if any table (a Markdown pipe table or a code cell emitting a LaTeX tabular) lacks a caption:
the report is the only submitted record of the work, so it must stand on its own.

Run from the repository root:  uv run python report/build_overleaf.py
"""

import os
import re
import shutil
import zipfile
from pathlib import Path

import nbformat
import pypandoc
from nbconvert import LatexExporter

REPORT = Path(__file__).resolve().parent
SOURCES_DIR = REPORT / "overleaf"
NOTEBOOK = REPORT / "report.ipynb"
NOTEBOOK_TEMPLATE = REPORT / "notebook-latex.tex.j2"
BUILD = REPORT / "build"
FIGURES_DIR = "notebook_files"
BEGIN, END = r"\begin{document}", r"\end{document}"
HIDE_TAG = "hide-code"


def latex_body(tex: str) -> str:
    if tex.count(BEGIN) != 1 or tex.count(END) != 1:
        raise RuntimeError(f"expected exactly one {BEGIN} and {END} in the export")
    return tex.partition(BEGIN)[2].partition(END)[0].strip() + "\n"


def check_no_em_dash(notebook: nbformat.NotebookNode) -> None:
    """Fail on em dashes in prose: "—", or pandoc's "---" outside table rules and code."""
    problems = []
    for index, cell in enumerate(notebook.cells):
        if cell.cell_type != "markdown":
            continue
        for line in cell.source.splitlines():
            if re.fullmatch(r"[\s|:-]*", line):  # table separator or horizontal rule
                continue
            prose = re.sub(r"`[^`]*`", "", line)
            if "\u2014" in prose or "---" in prose:
                problems.append(f"cell {index}: {line.strip()[:100]}")
    if problems:
        raise RuntimeError("em dashes in the report text:\n" + "\n".join(problems))


# Files the grader never receives. The dataset and the three submission files are fine.
_UNSUBMITTED = re.compile(
    r"notebooks/|artifacts/|PROGRESS\.md|split\.json|suspects\.csv|experiments\.csv"
    r"|\b\d\d[a-z]?_[a-z_]+\.ipynb"
)


def check_self_contained(notebook: nbformat.NotebookNode) -> None:
    """Fail when the report's text, code, or captions point to a file that is not submitted."""
    problems = []
    for index, cell in enumerate(notebook.cells):
        texts = [
            cell.source,
            str(cell.metadata.get("caption", "")),
            str(cell.metadata.get("table_caption", "")),
        ]
        for line in "\n".join(texts).splitlines():
            if _UNSUBMITTED.search(line):
                problems.append(f"cell {index}: {line.strip()[:100]}")
    if problems:
        raise RuntimeError("the report points to files that are not submitted:\n" + "\n".join(problems))


_HIDDEN_FORBIDDEN = re.compile(r"\bassert\b|\bprint\s*\(")


def check_hidden_cells(notebook: nbformat.NotebookNode) -> None:
    """Fail when a hide-code cell contains assert or print( (only plotting/layout belongs there)."""
    problems = []
    for index, cell in enumerate(notebook.cells):
        if cell.cell_type != "code" or HIDE_TAG not in cell.metadata.get("tags", []):
            continue
        for line in cell.source.splitlines():
            if _HIDDEN_FORBIDDEN.search(line):
                problems.append(f"cell {index}: {line.strip()[:100]}")
    if problems:
        raise RuntimeError(
            f"cells tagged {HIDE_TAG!r} must not contain assert or print(:\n"
            + "\n".join(problems)
        )


_MD_TABLE_SEP = re.compile(r"^\s*\|?(?:\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?\s*$")


def check_table_captions(notebook: nbformat.NotebookNode) -> None:
    """Fail when a Markdown table lacks a following 'Table:' caption or a tabular output lacks table_caption."""
    problems = []
    for index, cell in enumerate(notebook.cells):
        if cell.cell_type == "code":
            has_tabular = any(
                r"\begin{tabular}" in str(out.get("data", {}).get("text/latex", ""))
                for out in cell.get("outputs", [])
                if out.get("output_type") in ("display_data", "execute_result")
            )
            if has_tabular and not str(cell.metadata.get("table_caption", "")).strip():
                problems.append(f"cell {index}: LaTeX tabular output missing table_caption metadata")
        elif cell.cell_type == "markdown":
            lines = cell.source.splitlines()
            i = 0
            while i < len(lines) - 1:
                if "|" in lines[i] and _MD_TABLE_SEP.match(lines[i + 1]):
                    start = i
                    j = i + 2
                    while j < len(lines) and lines[j].strip() and "|" in lines[j]:
                        j += 1
                    k = j
                    while k < len(lines) and not lines[k].strip():
                        k += 1
                    if k >= len(lines) or not lines[k].lstrip().startswith("Table:"):
                        problems.append(f"cell {index}: Markdown table at line {start + 1} missing 'Table:' caption")
                    i = j
                else:
                    i += 1
    if problems:
        raise RuntimeError("tables without captions in the report:\n" + "\n".join(problems))


def justify_tables(tex: str) -> str:
    """Justify the paragraph columns of pandoc's tables (pandoc sets them ragged right)."""
    return tex.replace(r">{\raggedright\arraybackslash}p{", r">{\justifying\arraybackslash}p{")


def hide_drawing_code(notebook: nbformat.NotebookNode) -> None:
    """Drop the code of cells tagged "hide-code" from the export; their outputs stay."""
    for cell in notebook.cells:
        if cell.cell_type == "code" and HIDE_TAG in cell.metadata.get("tags", []):
            cell.metadata["transient"] = {"remove_source": True}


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
    check_no_em_dash(notebook)
    check_self_contained(notebook)
    check_hidden_cells(notebook)
    check_table_captions(notebook)
    # stderr holds library logs (e.g. TensorFlow start-up), not results.
    for cell in notebook.cells:
        if cell.cell_type == "code":
            cell.outputs = [
                out for out in cell.outputs
                if not (out.output_type == "stream" and out.name == "stderr")
            ]
    hide_drawing_code(notebook)
    tex, resources = exporter.from_notebook_node(
        notebook, resources={"output_files_dir": FIGURES_DIR, "unique_key": "notebook"}
    )
    preamble = tex.partition(BEGIN)[0].strip() + "\n"
    return preamble, justify_tables(latex_body(tex)), resources.get("outputs", {})


def copy_tree(src: Path, dest: Path) -> None:
    for path in sorted(src.rglob("*")):
        if path.is_file():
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


PROJECT1_NAME = "COSC3007_Project1_Report"


def build_project1() -> Path:
    folder = fresh_dir(BUILD / PROJECT1_NAME)
    copy_tree(SOURCES_DIR, folder)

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
    archive = build_project1()
    with zipfile.ZipFile(archive) as zf:
        print(f"{archive.relative_to(REPORT.parent)}: {len(zf.namelist())} files")


if __name__ == "__main__":
    main()
