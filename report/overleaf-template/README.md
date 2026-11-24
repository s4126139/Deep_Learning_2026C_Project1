# Individual assignment report: Overleaf template

The individual version of the group report template: RMIT cover page (one
student, declaration), contents page, "TABLE I" / "Fig. 1" captions listed in
the contents, course header, A4 with 2 cm margins. References are APA 7 via
biblatex + biber.

## Use on Overleaf

1. **New Project → Upload Project** with `Individual_Template.zip`.
2. **Menu → Settings → Compiler: XeLaTeX.**
3. Keep this project as the master copy. For each assignment, use **Copy** on
   it in the project list, then work in the copy.

## Files

| File | Edit it to |
|---|---|
| `metadata.tex` | Set school, program, title, course, assessment, lecturer, campus, name, student number, date, and the declaration wording |
| `body.tex` | List the section files in order |
| `01_section.tex` | Write a section; it shows citations, cross-references, a table, and a figure |
| `appendix_a.tex` | Write the appendix; delete the file to drop the Appendix |
| `references.bib` | Add BibTeX entries; cite with `\textcite{key}` or `\parencite{key}` |
| `00_cover.tex`, `preamble.tex`, `main.tex` | Change the layout (rarely needed) |

Macros: `\tabref{key}`, `\figref{key}`, `\secref{key}`;
`\srsTableCaption{key}{Title}` (after `\stepcounter{srssummarytable}`) and
`\srsFigureCaption{key}{Title}` add tables and figures to the contents.

Fonts: Latin Modern, with DejaVu Sans Mono for code. `≤ ≥ ≈` in text come
from the math font.

## Reports exported from a Jupyter notebook

`main.tex` loads `notebook-preamble.tex` first when it exists. A build script
exports a notebook with `nbconvert --to latex`, splits it into
`notebook-preamble.tex` and `notebook.tex`, and sets `body.tex` to
`\input{notebook}`. Packages the notebook preamble also loads are therefore
loaded in `preamble.tex` without options and configured afterwards.
