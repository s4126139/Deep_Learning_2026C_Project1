"""Build the Overleaf upload bundle for the Project 1 report.

Outputs in report/build/ (git-ignored):

- COSC3007_Project1_Report.zip: the LaTeX sources (report/overleaf/) and
  report/report.ipynb exported to LaTeX (notebook-preamble.tex, notebook.tex,
  notebook_files/). Overleaf names an uploaded project after its zip file.
- COSC3007_Project1_Report/: the same bundle unzipped.
- unpinned_numbers.txt: numeric tokens in the Markdown of every section that
  are neither pinned via pin(...) nor present in a visible output or table.

The notebook is exported as saved: execute it first so its outputs are current.

Cell display tags:
- no hide tag: code and outputs both print in the PDF (method code only).
- "hide-code": code is omitted; outputs (tables/figures) stay in the PDF.
- "hide-cell": cell is omitted completely from the PDF (runs during execution).

Build checks that stop the build:
- em dashes in Markdown prose;
- \\repolink{path}{text} whose path is not tracked by git (`git ls-files`);
- bare local repo paths outside \\repolink{...}{...};
- tables (Markdown pipe tables or pandas LaTeX tabular outputs) without captions;
- stale pin(text, ...) calls whose quoted text does not appear in Markdown or captions.

Run from the repository root:  uv run python report/build_overleaf.py
"""

import ast
import os
import re
import shutil
import subprocess
import zipfile
from pathlib import Path

import nbformat
import pypandoc
from nbconvert import LatexExporter

REPORT = Path(__file__).resolve().parent
REPO_ROOT = REPORT.parent
SOURCES_DIR = REPORT / "overleaf"
NOTEBOOK = REPORT / "report.ipynb"
NOTEBOOK_TEMPLATE = REPORT / "notebook-latex.tex.j2"
BUILD = REPORT / "build"
FIGURES_DIR = "notebook_files"
BEGIN, END = r"\begin{document}", r"\end{document}"
HIDE_CODE_TAG = "hide-code"
HIDE_CELL_TAG = "hide-cell"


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


_REPOLINK_RE = re.compile(r"\\repolink\{([^}]+)\}\{([^}]*)\}")
_BARE_LOCAL_PATH = re.compile(
    r"notebooks/|artifacts/|report/|explainer/|PROGRESS\.md|split\.json|suspects\.csv"
    r"|experiments\.csv|\b\d\d[a-z]?_[a-z_]+\.ipynb"
)


def tracked_repo_files() -> set[str]:
    out = subprocess.check_output(["git", "ls-files"], cwd=REPO_ROOT, text=True)
    return {line.strip() for line in out.splitlines() if line.strip()}


def check_repolinks_and_paths(notebook: nbformat.NotebookNode) -> None:
    """Verify every \\repolink path is tracked in git and no bare repo paths appear outside \\repolink."""
    tracked = tracked_repo_files()
    bad_links = []
    bare_paths = []
    for index, cell in enumerate(notebook.cells):
        tags = set(cell.metadata.get("tags", []))
        if cell.cell_type == "code" and (HIDE_CODE_TAG in tags or HIDE_CELL_TAG in tags):
            texts = [
                str(cell.metadata.get("caption", "")),
                str(cell.metadata.get("table_caption", "")),
            ]
        else:
            texts = [
                cell.source,
                str(cell.metadata.get("caption", "")),
                str(cell.metadata.get("table_caption", "")),
            ]
        joined = "\n".join(texts)
        for match in _REPOLINK_RE.finditer(joined):
            rel_path = match.group(1).strip()
            if rel_path not in tracked:
                bad_links.append(f"cell {index}: \\repolink{{{rel_path}}} is not tracked in git")
        stripped = _REPOLINK_RE.sub("", joined)
        for line in stripped.splitlines():
            if _BARE_LOCAL_PATH.search(line):
                bare_paths.append(f"cell {index}: {line.strip()[:100]}")
    if bad_links:
        raise RuntimeError("invalid \\repolink targets:\n" + "\n".join(bad_links))
    if bare_paths:
        raise RuntimeError("bare local repository paths outside \\repolink:\n" + "\n".join(bare_paths))


_MD_TABLE_SEP = re.compile(r"^\s*\|?(?:\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?\s*$")


def check_table_captions(notebook: nbformat.NotebookNode) -> None:
    """Fail when a Markdown table lacks a following 'Table:' caption or a visible tabular output lacks table_caption."""
    problems = []
    for index, cell in enumerate(notebook.cells):
        tags = set(cell.metadata.get("tags", []))
        if cell.cell_type == "code":
            if HIDE_CELL_TAG in tags:
                continue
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


def extract_pin_calls(notebook: nbformat.NotebookNode) -> list[tuple[int, str]]:
    """Return (cell_index, quoted_text) for every pin(text, value, fmt) call in code cells."""
    pins = []
    for index, cell in enumerate(notebook.cells):
        if cell.cell_type != "code":
            continue
        try:
            tree = ast.parse(cell.source)
        except SyntaxError:
            continue
        for node in ast.walk(tree):
            if (
                isinstance(node, ast.Call)
                and isinstance(node.func, ast.Name)
                and node.func.id == "pin"
                and node.args
                and isinstance(node.args[0], ast.Constant)
                and isinstance(node.args[0].value, str)
            ):
                pins.append((index, node.args[0].value))
    return pins


def _normalize_tex_text(text: str) -> str:
    """Normalize LaTeX thousand-separators ({,}) and escaped percent (\\%) for literal matching."""
    return text.replace("{,}", ",").replace(r"\%", "%").replace(r"\times", "×")


def check_pins_and_report_unpinned(notebook: nbformat.NotebookNode) -> None:
    """Stop on stale pin(...) calls; write report/build/unpinned_numbers.txt for every section."""
    all_prose_parts = []
    for cell in notebook.cells:
        tags = set(cell.metadata.get("tags", []))
        if cell.cell_type == "markdown":
            all_prose_parts.append(cell.source)
        elif cell.cell_type == "code" and HIDE_CELL_TAG not in tags:
            all_prose_parts.append(str(cell.metadata.get("caption", "")))
            all_prose_parts.append(str(cell.metadata.get("table_caption", "")))
    all_prose_norm = _normalize_tex_text("\n".join(all_prose_parts))

    pins = extract_pin_calls(notebook)
    stale = []
    pinned_texts = set()
    for cell_idx, text in pins:
        norm_text = _normalize_tex_text(text)
        pinned_texts.add(norm_text)
        pinned_texts.add(norm_text.rstrip("%"))
        if norm_text not in all_prose_norm:
            stale.append(f"cell {cell_idx}: pin({text!r}, ...) not found in Markdown or captions")
    if stale:
        raise RuntimeError("stale pin(...) calls:\n" + "\n".join(stale))

    # Collect visible output and table text from non-hidden code cells.
    visible_chunks = []
    for cell in notebook.cells:
        tags = set(cell.metadata.get("tags", []))
        if cell.cell_type != "code" or HIDE_CELL_TAG in tags:
            continue
        for out in cell.get("outputs", []):
            if out.get("output_type") == "stream" and out.get("name") == "stdout":
                visible_chunks.append(str(out.get("text", "")))
            elif out.get("output_type") in ("display_data", "execute_result"):
                data = out.get("data", {})
                if "text/latex" in data:
                    visible_chunks.append(str(data["text/latex"]))
                elif "text/plain" in data:
                    visible_chunks.append(str(data["text/plain"]))
    visible_norm = _normalize_tex_text("\n".join(visible_chunks))

    # Scan the Markdown of every section for numeric tokens.
    skip_patterns = [
        re.compile(r"\\parencites?(?:\[[^\]]*\])*\{[^}]*\}"),
        re.compile(r"\\textcite(?:\[[^\]]*\])*\{[^}]*\}"),
        re.compile(r"\\repolink\{[^}]*\}"),
        re.compile(r"\\(?:tabref|figref|secref|label)\{[^}]*\}"),
        re.compile(r"`[0-9a-f]{16,}`"),  # hex SHA-256 digests
        re.compile(r"\b(?:Sections?|Steps?|steps?|Tables?|Figures?|Fig\.|Figs\.|Cells?|Tiers?|Bins?|bins?|NEP|ch\.|§)\s*[~]?\d+(?:\.\d+)?(?:\s*(?:--|–|-|to|and)\s*\d+(?:\.\d+)?)?"),
        re.compile(r"\b(?:float32|float64|SHA-256|2D|1-NN|batch-1|p90|L1|L2)\b"),
    ]
    num_re = re.compile(r"\b\d{1,3}(?:,\d{3})*(?:\.\d+)?%?(?:\s*[×x]\s*10\^\{?-?\d+\}?)?|\b\d+(?:\.\d+)?%?")
    unpinned = []
    for index, cell in enumerate(notebook.cells):
        if cell.cell_type != "markdown":
            continue
        for line_no, raw_line in enumerate(cell.source.splitlines(), 1):
            if re.fullmatch(r"[\s|:-]*", raw_line):
                continue
            cleaned = _normalize_tex_text(raw_line)
            for pat in skip_patterns:
                cleaned = pat.sub(" ", cleaned)
            for match in num_re.finditer(cleaned):
                tok = match.group(0).strip()
                bare = tok.rstrip("%")
                # Skip 4-digit years (1900-2099).
                if re.fullmatch(r"(?:19|20)\d\d", bare):
                    continue
                if tok in pinned_texts or bare in pinned_texts:
                    continue
                if tok in visible_norm or (len(bare) >= 2 and bare in visible_norm):
                    continue
                # Also allow matching comma-less tokens or pinned mantissa of scientific notation.
                bare_no_comma = bare.replace(",", "")
                if bare_no_comma in pinned_texts or (len(bare_no_comma) >= 3 and bare_no_comma in visible_norm):
                    continue
                if "×" in tok:
                    mant = tok.split("×", 1)[0].strip()
                    if mant in pinned_texts:
                        continue
                unpinned.append(f"cell {index:02d} L{line_no:02d}: {tok:12s} | {raw_line.strip()[:95]}")

    BUILD.mkdir(exist_ok=True)
    out_path = BUILD / "unpinned_numbers.txt"
    out_path.write_text("\n".join(unpinned) + ("\n" if unpinned else ""), encoding="utf-8")
    print(f"pins checked: {len(pins)}; unpinned_numbers.txt: {len(unpinned)} tokens")


def _split_colspec(spec: str) -> list[str]:
    """Split a LaTeX tabular/longtable column specification into per-column tokens."""
    s = spec.strip()
    if s.startswith("@{}"):
        s = s[3:].strip()
    if s.endswith("@{}"):
        s = s[:-3].strip()
    cols: list[str] = []
    i, n = 0, len(s)

    def read_braced(pos: int) -> tuple[str, int]:
        assert pos < n and s[pos] == "{", f"Expected '{{' at {pos} in {s!r}"
        depth = 0
        start = pos
        while pos < n:
            if s[pos] == "{":
                depth += 1
            elif s[pos] == "}":
                depth -= 1
                if depth == 0:
                    return s[start : pos + 1], pos + 1
            pos += 1
        raise ValueError(f"Unbalanced braces in column spec: {s!r}")

    while i < n:
        if s[i].isspace() or s[i] == "|":
            i += 1
            continue
        tok = ""
        # Optional leading >{...} modifier(s)
        while i < n and s[i] in (">", "<"):
            op = s[i]
            i += 1
            grp, i = read_braced(i)
            tok += op + grp
            while i < n and s[i].isspace():
                i += 1
        if i >= n:
            break
        ch = s[i]
        if ch in ("p", "m", "b"):
            i += 1
            grp, i = read_braced(i)
            tok += ch + grp
        elif ch in ("l", "c", "r"):
            tok += ch
            i += 1
        else:
            raise ValueError(f"Unexpected token {ch!r} at {i} in column spec: {s!r}")
        cols.append(tok)
    return cols


def add_table_column_rules(tex: str) -> str:
    """Add outer and internal vertical column rules (|) to every tabular and longtable."""
    out: list[str] = []
    pos = 0
    env_re = re.compile(r"\\begin\{(tabular|longtable)\}(?:\[[^\]]*\])?\{")
    while True:
        m = env_re.search(tex, pos)
        if not m:
            out.append(tex[pos:])
            break
        env_name = m.group(1)
        out.append(tex[pos : m.end()])
        # Find matching closing brace for the column spec
        depth = 1
        i = m.end()
        while i < len(tex) and depth > 0:
            if tex[i] == "{":
                depth += 1
            elif tex[i] == "}":
                depth -= 1
            i += 1
        spec = tex[m.end() : i - 1]
        cols = _split_colspec(spec)
        k = len(cols)
        if env_name == "longtable":
            # Pandoc strips outer \tabcolsep via @{}; restoring outer padding + (k+1) rules
            # requires subtracting 2*k*\tabcolsep + (k+1)*\arrayrulewidth from \linewidth.
            old_sub = f"{2 * (k - 1)}\\tabcolsep"
            new_sub = f"{2 * k}\\tabcolsep - {k + 1}\\arrayrulewidth"
            cols = [c.replace(old_sub, new_sub) for c in cols]
            new_spec = "\n  |" + "\n  |".join(cols) + "|"
        else:
            new_spec = "|" + "|".join(cols) + "|"
        out.append(new_spec + "}")
        pos = i
    return "".join(out)


def make_short_longtables_unbreakable(tex: str, max_single_page_rows: int = 20) -> str:
    """Prevent single-page pandoc longtables from splitting across pages.

    Short markdown tables (<= max_single_page_rows body rows) are converted to
    standard [htbp] table/tabular floats so caption, header, rows, and closing
    rule always stay on one page without leaving large bottom-of-page gaps.
    Any genuinely multi-page longtable (> max_single_page_rows) keeps its
    repeated header and gets an explicit \\bottomrule\\endfoot closing rule.
    """
    out: list[str] = []
    pos = 0
    start_re = re.compile(r"\\begin\{longtable\}(?:\[[^\]]*\])?\{")
    end_marker = r"\end{longtable}"
    while True:
        m = start_re.search(tex, pos)
        if not m:
            out.append(tex[pos:])
            break
        out.append(tex[pos : m.start()])
        # Read balanced column spec
        depth = 1
        i = m.end()
        while i < len(tex) and depth > 0:
            if tex[i] == "{":
                depth += 1
            elif tex[i] == "}":
                depth -= 1
            i += 1
        colspec = tex[m.end() : i - 1]
        end_idx = tex.find(end_marker, i)
        if end_idx == -1:
            out.append(tex[m.start() :])
            break
        inner = tex[i:end_idx]
        after_end = end_idx + len(end_marker)

        # Parse pandoc longtable sections: caption, firsthead, endlastfoot + body
        fh_idx = inner.find(r"\endfirsthead")
        lf_idx = inner.find(r"\endlastfoot")
        if fh_idx == -1 or lf_idx == -1:
            out.append(tex[m.start() : after_end])
            pos = after_end
            continue

        pre_fh = inner[:fh_idx]
        body = inner[lf_idx + len(r"\endlastfoot") :].strip()
        body_rows = len(re.findall(r"\\\\(?:\s|$)", body))

        if body_rows <= max_single_page_rows:
            tr_idx = pre_fh.find(r"\toprule")
            cap_part = pre_fh[:tr_idx].strip() if tr_idx != -1 else ""
            cap_part = re.sub(r"\\tabularnewline\s*$", "", cap_part).strip()
            head_part = pre_fh[tr_idx:].strip() if tr_idx != -1 else ""
            converted = (
                "\\begin{table}[htbp]\n"
                "\\centering\n"
                + (cap_part + "\n" if cap_part else "")
                + f"\\begin{{tabular}}{{{colspec}}}\n"
                + head_part + "\n"
                + body + "\n"
                + "\\bottomrule\\noalign{}\n"
                + "\\end{tabular}\n"
                + "\\end{table}"
            )
            out.append(converted)
        else:
            block = tex[m.start() : after_end]
            if r"\endfoot" not in block:
                block = block.replace(
                    "\\bottomrule\\noalign{}\n\\endlastfoot",
                    "\\bottomrule\\noalign{}\n\\endfoot\n\\bottomrule\\noalign{}\n\\endlastfoot",
                    1,
                )
            out.append(block)
        pos = after_end
    return "".join(out)


def justify_tables(tex: str) -> str:
    """Justify the paragraph columns of pandoc's tables (pandoc sets them ragged right)."""
    return tex.replace(r">{\raggedright\arraybackslash}p{", r">{\justifying\arraybackslash}p{")


def apply_hide_tags(notebook: nbformat.NotebookNode) -> None:
    """Drop hide-cell cells completely and strip source from hide-code cells."""
    kept = []
    for cell in notebook.cells:
        tags = set(cell.metadata.get("tags", []))
        if HIDE_CELL_TAG in tags:
            continue
        if cell.cell_type == "code" and HIDE_CODE_TAG in tags:
            cell.metadata["transient"] = {"remove_source": True}
        kept.append(cell)
    notebook.cells = kept


def report_printed_code_lines(notebook: nbformat.NotebookNode) -> None:
    """Print the count of visible (printed) code lines grouped by top-level section."""
    sec_num = 0
    sec_title = "Preamble"
    counts: list[tuple[str, int]] = []
    current_lines = 0
    for cell in notebook.cells:
        if cell.cell_type == "markdown":
            for line in cell.source.splitlines():
                if line.startswith("# "):
                    if current_lines:
                        counts.append((f"Sec {sec_num} ({sec_title})", current_lines))
                        current_lines = 0
                    sec_num += 1
                    sec_title = line[2:].strip()
                    break
        elif cell.cell_type == "code":
            tags = set(cell.metadata.get("tags", []))
            if HIDE_CODE_TAG in tags or HIDE_CELL_TAG in tags:
                continue
            current_lines += len(cell.source.splitlines())
    if current_lines:
        counts.append((f"Sec {sec_num} ({sec_title})", current_lines))
    total = sum(n for _, n in counts)
    parts = ", ".join(f"{lbl}: {n}" for lbl, n in counts)
    print(f"printed code lines by section: {parts} (total: {total})")


def export_notebook() -> tuple[str, str, dict[str, bytes]]:
    """Return the notebook's LaTeX preamble, body, and output figures."""
    # nbconvert runs `pandoc` from PATH; pypandoc-binary ships it inside .venv.
    pandoc_dir = str(Path(pypandoc.get_pandoc_path()).parent)
    os.environ["PATH"] = pandoc_dir + os.pathsep + os.environ.get("PATH", "")

    exporter = LatexExporter(
        template_file=str(NOTEBOOK_TEMPLATE),
        exclude_input_prompt=False,
        exclude_output_prompt=True,
    )
    notebook = nbformat.read(NOTEBOOK, as_version=4)
    check_no_em_dash(notebook)
    check_repolinks_and_paths(notebook)
    check_table_captions(notebook)
    check_pins_and_report_unpinned(notebook)
    report_printed_code_lines(notebook)
    # stderr holds library logs (e.g. TensorFlow start-up), not results.
    for cell in notebook.cells:
        if cell.cell_type == "code":
            cell.outputs = [
                out for out in cell.outputs
                if not (out.output_type == "stream" and out.name == "stderr")
            ]
    apply_hide_tags(notebook)
    tex, resources = exporter.from_notebook_node(
        notebook, resources={"output_files_dir": FIGURES_DIR, "unique_key": "notebook"}
    )
    preamble = tex.partition(BEGIN)[0].strip() + "\n"
    body_tex = make_short_longtables_unbreakable(add_table_column_rules(justify_tables(latex_body(tex))))
    return preamble, body_tex, resources.get("outputs", {})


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
