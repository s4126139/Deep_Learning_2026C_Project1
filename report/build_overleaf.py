"""Build the Overleaf upload bundle for the Project 1 report.

Outputs in report/build/ (git-ignored):

- COSC3007_Project1_Report.zip: the LaTeX sources (report/overleaf/) and
  report/report.ipynb exported to LaTeX (notebook-preamble.tex, notebook.tex,
  appendix_a.tex, notebook_files/). Overleaf names an uploaded project after its zip file.
- COSC3007_Project1_Report/: the same bundle unzipped.

The notebook is exported as saved: execute it first so its outputs are current.

Code cells go to Appendix A as numbered listings (set at 7 pt to save pages), and the body
cites each one where its outputs appear; a code cell tagged "inline" keeps its code in the
body. A cell tagged "hide-code" draws a figure or formats a table from values computed
elsewhere: the PDF shows its outputs only, with no listing. Set a listing's title with the
cell metadata "listing_title" (default: the section heading above the cell).
The build stops if a Markdown cell contains an em dash (the report's style avoids them), or if
any cell names a file that is not submitted (step notebooks, artifacts/, PROGRESS.md): the
report is the only submitted record of the work, so it must stand on its own.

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
INLINE_TAG = "inline"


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
        texts = [cell.source, str(cell.metadata.get("caption", ""))]
        for line in "\n".join(texts).splitlines():
            if _UNSUBMITTED.search(line):
                problems.append(f"cell {index}: {line.strip()[:100]}")
    if problems:
        raise RuntimeError("the report points to files that are not submitted:\n" + "\n".join(problems))


HIDE_TAG = "hide-code"


def move_code_to_appendix(notebook: nbformat.NotebookNode) -> nbformat.NotebookNode:
    """Number every code cell not tagged "inline" or "hide-code" as a listing and return a
    notebook holding those cells' code (without outputs), each under its "Listing A.n" heading.
    Cells tagged "hide-code" lose their code in the PDF and keep their outputs."""
    appendix = nbformat.v4.new_notebook(metadata=notebook.metadata)
    latex = {"raw_mimetype": "text/latex"}
    appendix.cells.append(nbformat.v4.new_raw_cell(
        "\\fvset{fontsize=\\scriptsize}\n"
        "\\subsection*{A\\quad Code Listings}\\addcontentsline{toc}{subsection}{A\\quad Code Listings}\n"
        "Each listing is the code of one report cell, in report order; the body cites it where "
        "its output appears. Cells that only draw a figure or lay out a table from values "
        "computed in these listings are not printed.",
        metadata=latex,
    ))
    section, count = "", 0
    for cell in notebook.cells:
        tags = cell.metadata.get("tags", [])
        if cell.cell_type == "markdown":
            headings = [line.lstrip("#").strip() for line in cell.source.splitlines() if line.startswith("#")]
            section = headings[-1] if headings else section
        elif cell.cell_type == "code" and HIDE_TAG in tags:
            cell.metadata["transient"] = {"remove_source": True}
        elif cell.cell_type == "code" and cell.source.strip() and INLINE_TAG not in tags:
            count += 1
            cell.metadata["listing_ref"] = count
            title = pypandoc.convert_text(cell.metadata.get("listing_title", section), "latex", format="markdown").strip()
            appendix.cells.append(nbformat.v4.new_raw_cell(f"\\srsListing{{{count}}}{{{title}}}", metadata=latex))
            appendix.cells.append(nbformat.v4.new_code_cell(cell.source))
    return appendix


def justify_tables(tex: str) -> str:
    """Justify the paragraph columns of pandoc's tables (pandoc sets them ragged right)."""
    return tex.replace(r">{\raggedright\arraybackslash}p{", r">{\justifying\arraybackslash}p{")


def export_notebook() -> tuple[str, str, str, dict[str, bytes]]:
    """Return the notebook's LaTeX preamble, body, Appendix A listings, and output figures."""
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
    # stderr holds library logs (e.g. TensorFlow start-up), not results.
    for cell in notebook.cells:
        if cell.cell_type == "code":
            cell.outputs = [
                out for out in cell.outputs
                if not (out.output_type == "stream" and out.name == "stderr")
            ]
    appendix = move_code_to_appendix(notebook)
    tex, resources = exporter.from_notebook_node(
        notebook, resources={"output_files_dir": FIGURES_DIR, "unique_key": "notebook"}
    )
    preamble = tex.partition(BEGIN)[0].strip() + "\n"
    appendix_tex = latex_body(exporter.from_notebook_node(appendix)[0]) if len(appendix.cells) > 1 else ""
    return preamble, justify_tables(latex_body(tex)), appendix_tex, resources.get("outputs", {})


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

    preamble, body, appendix_tex, figures = export_notebook()
    (folder / "notebook-preamble.tex").write_text(preamble, encoding="utf-8")
    (folder / "notebook.tex").write_text(body, encoding="utf-8")
    if appendix_tex:
        (folder / "appendix_a.tex").write_text(appendix_tex, encoding="utf-8")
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
