# Individual assignment report: Overleaf template

A4, APA 7 references (biblatex + biber), compact title block with an academic
honesty statement, footer with course, student ID, and "Page X of Y".

## Use on Overleaf

1. Either **New Project → Upload Project** with `individual-template-overleaf.zip`,
   or open an existing empty project, click **Upload**, and select all files
   of the unzipped template.
2. **Menu → Settings → Compiler: XeLaTeX.**
3. Keep this project as the master copy. For each assignment, open the project
   list and use **Copy** on it, then work in the copy.

## Files

| File | Edit it to |
|---|---|
| `metadata.tex` | Set course, assessment, title, name, student ID, date, and the honesty statement wording |
| `content.tex` | Write the report (sections, figures, tables, citations) |
| `references.bib` | Add BibTeX entries; cite with `\textcite{key}` or `\parencite{key}` |
| `preamble.tex` | Change fonts, margins, footer (rarely needed) |
| `titleblock.tex` | Change the title block layout (rarely needed) |
| `main.tex` | Nothing |

Fonts: Libertinus (text, math) and DejaVu Sans Mono (code), all in TeX Live.
With pdfLaTeX the template falls back to Latin Modern.

## Reports exported from a Jupyter notebook

`main.tex` loads `notebook-preamble.tex` first when it exists. A build script
can export a notebook with `nbconvert --to latex`, split it into
`notebook-preamble.tex` and `notebook.tex`, and set `content.tex` to
`\input{notebook}`. Packages the notebook preamble also loads are therefore
loaded in `preamble.tex` without options and configured afterwards.
