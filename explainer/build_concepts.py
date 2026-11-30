"""Build the COSC3007 Project 1 Concepts Library from Markdown + LaTeX sources.

Reads explainer/src/concepts/*.md, converts each with pandoc (--mathml, via
pypandoc-binary already in .venv), wraps each in the site HTML layout, writes
explainer/concepts/<slug>.html, and generates the interactive concept map
explainer/concepts.html.

Run from the repository root:
    uv run python explainer/build_concepts.py
"""

from __future__ import annotations

import html
from pathlib import Path
import re
import xml.etree.ElementTree as ET
import pypandoc

ROOT = Path(__file__).resolve().parent
SRC_DIR = ROOT / "src" / "concepts"
OUT_DIR = ROOT / "concepts"

TOPICS = [
    ("maths", "Maths Foundations", "Core probability, vectors, and linear algebra behind every method."),
    ("stats", "Statistics", "Uncertainty, hypothesis tests, effect sizes, and seed variance."),
    ("data", "Data & Evaluation", "Splitting without leakage, stratification, RNGs, and SHA-256."),
    ("signals", "Signals & Images", "Fourier transforms, 2-D symmetry, PCA, and t-SNE."),
    ("metrics", "Data Quality, Metrics & Efficiency", "Label noise, accuracy vs macro-F1, FLOPs, and Pareto fronts."),
    ("nn", "Neural Networks & Training", "Layers, losses, optimisation, regularisation, and generalisation."),
]

# Canonical learning order (23 batch-1 pages, then 10 batch-2 neural-network pages)
CONCEPT_ORDER = [
    # Maths foundations (3)
    "probability-random-variables",
    "vectors-dot-product-cosine",
    "matrices-covariance-svd",
    # Statistics (8)
    "hypothesis-tests-p-values",
    "standard-error-ci",
    "wilson-interval",
    "chi-squared-test",
    "mcnemar-test",
    "eta-squared",
    "correlation-nearest-neighbour",
    "seed-variance",
    # Data and evaluation (5)
    "train-val-test-generalisation",
    "data-leakage",
    "stratified-sampling",
    "prng-reproducibility",
    "sha256-hashing",
    # Signals and images (3)
    "fourier-transform",
    "pca",
    "tsne",
    # Data quality, metrics and efficiency (4)
    "label-noise",
    "accuracy-macro-f1",
    "params-flops-latency",
    "pareto-front",
    # Neural networks and training (10, batch 2)
    "dense-layers-activations",
    "softmax-cross-entropy",
    "gradient-descent-backprop",
    "adam-optimisers",
    "normalisation-layers",
    "conv-pooling-coordconv",
    "overfitting-underfitting-capacity",
    "early-stopping",
    "data-augmentation",
    "label-smoothing",
]


def parse_frontmatter(text: str) -> tuple[dict[str, str], str]:
    """Parse simple key: value frontmatter delimited by --- lines."""
    lines = text.splitlines()
    if not lines or lines[0].strip() != "---":
        raise ValueError("Missing frontmatter starting with ---")
    meta: dict[str, str] = {}
    end_idx = None
    for i in range(1, len(lines)):
        if lines[i].strip() == "---":
            end_idx = i
            break
        if ":" in lines[i]:
            k, v = lines[i].split(":", 1)
            meta[k.strip()] = v.strip()
    if end_idx is None:
        raise ValueError("Unclosed frontmatter ---")
    body = "\n".join(lines[end_idx + 1 :]).lstrip("\n")
    return meta, body


def nav_html(prefix: str, active: str) -> str:
    items = [
        ("index.html", "Home", active == "home"),
        ("step-0.html", "0", False),
        ("step-1.html", "1", False),
        ("step-2.html", "2", False),
        ("step-3.html", "3", False),
        ("step-4.html", "4", False),
        ("step-5.html", "5", False),
        ("step-6.html", "6", False),
        ("step-7.html", "7", False),
        ("models.html", "Models", active == "models"),
        ("concepts.html", "Concepts", active == "concepts"),
        ("references.html", "References", active == "references"),
    ]
    lis = "\n".join(
        f'      <li><a href="{prefix}{href}"{" aria-current=\"page\"" if is_act else ""}>{label}</a></li>'
        for href, label, is_act in items
    )
    return f"""<nav class="site-nav" aria-label="Main navigation">
  <div class="site-nav-inner">
    <a class="brand" href="{prefix}index.html"><span class="brand-dot" aria-hidden="true"></span>COSC3007 Project 1</a>
    <ul class="nav-links">
{lis}
    </ul>
  </div>
</nav>"""


def render_concept_page(
    slug: str,
    meta: dict[str, str],
    body_html: str,
    topic_label: str,
    prev_item: tuple[str, str] | None,
    next_item: tuple[str, str] | None,
) -> str:
    title = html.escape(meta["title"])
    one_line = html.escape(meta["one_line"])
    step_link = html.escape(meta["step_link"])
    step_label = html.escape(meta["step_label"])
    plain = html.escape(meta["plain"])
    read_first, sections = structure_sections(body_html)

    prev_html = (
        f'<a href="{prev_item[0]}.html">← Previous in {html.escape(topic_label)}: {html.escape(prev_item[1])}</a>'
        if prev_item
        else '<a href="../concepts.html">← Back to Concept Map</a>'
    )
    next_html = (
        f'<a href="{next_item[0]}.html">Next in {html.escape(topic_label)}: {html.escape(next_item[1])} →</a>'
        if next_item
        else '<a href="../concepts.html">Back to Concept Map →</a>'
    )

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} — Concepts Library · COSC3007 Project 1</title>
<link rel="stylesheet" href="../site.css">
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>

{nav_html("../", "concepts")}

<main id="main" data-outline>
  <nav class="breadcrumb" aria-label="Breadcrumb">
    <a href="../index.html">Home</a> <span aria-hidden="true">/</span>
    <a href="../concepts.html">Concepts</a> <span aria-hidden="true">/</span>
    <a href="../concepts.html#topic-{html.escape(meta['topic'])}">{html.escape(topic_label)}</a> <span aria-hidden="true">/</span>
    <span aria-current="page">{title}</span>
  </nav>

  <section class="hero">
    <div class="hero-kicker">
      <span>{html.escape(topic_label)}</span>
      <a class="tag tag-train" href="../{step_link}">Used in {step_label}</a>
    </div>
    <h1>{title}</h1>
    <p class="hero-question">{one_line}</p>
    <div class="plain-words" id="plain" data-toc="In plain words" data-level="basic">
      <p class="tldr-title">In plain words</p>
      <p>{plain}</p>
    </div>
    {read_first}
    <div class="read-mode" role="group" aria-label="Reading mode" hidden>
      <span class="read-mode-label">Show:</span>
      <button type="button" class="btn" data-mode="basics" aria-pressed="false">Basics first</button>
      <button type="button" class="btn" data-mode="all" aria-pressed="true">Everything</button>
    </div>
  </section>

  <article class="concept-article">
{sections}
  </article>

  <nav class="pager" aria-label="Concept navigation">
    {prev_html}
    <a href="../concepts.html">Concept Map</a>
    {next_html}
  </nav>
</main>

<script src="../site.js"></script>
</body>
</html>
"""


def build_concept_map_svg(records: dict[str, dict[str, str]]) -> str:
    """Build an inline SVG prerequisite map grouped by topic with clickable nodes."""
    # Fixed coordinates in a clean 1020 x 560 grid (5 rows by topic)
    layout = {
        # Row 1: Maths foundations
        "probability-random-variables": (95, 58, "Probability & RVs"),
        "vectors-dot-product-cosine":   (420, 58, "Vectors & Cosine"),
        "matrices-covariance-svd":      (745, 58, "Matrices & SVD"),
        # Row 2: Statistics (part 1) — 6 evenly spaced boxes (width 142, gap 18)
        "hypothesis-tests-p-values":    (18, 162, "Hypothesis & p"),
        "standard-error-ci":            (178, 162, "SE & 95% CI"),
        "wilson-interval":              (338, 162, "Wilson CI"),
        "chi-squared-test":             (498, 162, "χ² Test"),
        "mcnemar-test":                 (658, 162, "McNemar Test"),
        "eta-squared":                  (818, 162, "Eta-Squared η²"),
        # Row 3: Statistics (part 2) + Signals — 5 evenly spaced boxes
        "correlation-nearest-neighbour": (28, 268, "Corr & 1-NN"),
        "seed-variance":                (218, 268, "Seed Variance"),
        "fourier-transform":            (408, 268, "Fourier (DFT)"),
        "pca":                          (598, 268, "PCA"),
        "tsne":                         (788, 268, "t-SNE"),
        # Row 4: Data & evaluation — 5 evenly spaced boxes
        "train-val-test-generalisation": (28, 376, "Train/Val/Test"),
        "data-leakage":                  (218, 376, "Data Leakage"),
        "stratified-sampling":           (408, 376, "Stratified Split"),
        "prng-reproducibility":          (598, 376, "PRNG & Repro"),
        "sha256-hashing":                (788, 376, "SHA-256 Hash"),
        # Row 5: Data quality, metrics & efficiency — 4 evenly spaced boxes
        "label-noise":                  (58, 482, "Label Noise"),
        "accuracy-macro-f1":            (294, 482, "Acc vs Macro-F1"),
        "params-flops-latency":         (530, 482, "Params & FLOPs"),
        "pareto-front":                 (766, 482, "Pareto Front"),
        # Rows 6-7: Neural networks & training — 5 evenly spaced boxes each
        "dense-layers-activations":      (28, 588, "Dense & ReLU"),
        "softmax-cross-entropy":         (218, 588, "Softmax & CE"),
        "gradient-descent-backprop":     (408, 588, "GD & Backprop"),
        "adam-optimisers":               (598, 588, "Adam & Optimisers"),
        "normalisation-layers":          (788, 588, "Normalisation"),
        "conv-pooling-coordconv":        (28, 694, "Conv, GAP & Coord"),
        "label-smoothing":               (218, 694, "Label Smoothing"),
        "early-stopping":                (408, 694, "Early Stopping"),
        "overfitting-underfitting-capacity": (598, 694, "Over/Underfitting"),
        "data-augmentation":             (788, 694, "Augmentation"),
    }
    topic_fill = {
        "maths":   ("#eef5fc", "#005ab5"),
        "stats":   ("#fff6eb", "#a85400"),
        "signals": ("#eef7f1", "#1e6b43"),
        "data":    ("#f0f2f5", "#4a5568"),
        "metrics": ("#fdf1f3", "#c8102e"),
        "nn":      ("#f4eef8", "#6f3c8f"),
    }
    box_w, box_h = 142, 42
    # Selected key prerequisite edges (clean, readable, non-spaghetti)
    edges = [
        ("probability-random-variables", "hypothesis-tests-p-values"),
        ("probability-random-variables", "standard-error-ci"),
        ("standard-error-ci", "wilson-interval"),
        ("hypothesis-tests-p-values", "chi-squared-test"),
        ("hypothesis-tests-p-values", "mcnemar-test"),
        ("vectors-dot-product-cosine", "correlation-nearest-neighbour"),
        ("vectors-dot-product-cosine", "fourier-transform"),
        ("matrices-covariance-svd", "pca"),
        ("pca", "tsne"),
        ("standard-error-ci", "stratified-sampling"),
        ("train-val-test-generalisation", "data-leakage"),
        ("prng-reproducibility", "sha256-hashing"),
        ("correlation-nearest-neighbour", "label-noise"),
        ("wilson-interval", "label-noise"),
        ("accuracy-macro-f1", "pareto-front"),
        ("params-flops-latency", "pareto-front"),
        # Neural networks & training
        ("dense-layers-activations", "softmax-cross-entropy"),
        ("softmax-cross-entropy", "gradient-descent-backprop"),
        ("gradient-descent-backprop", "adam-optimisers"),
        ("dense-layers-activations", "conv-pooling-coordconv"),
        ("softmax-cross-entropy", "label-smoothing"),
        ("gradient-descent-backprop", "overfitting-underfitting-capacity"),
        ("overfitting-underfitting-capacity", "early-stopping"),
        ("overfitting-underfitting-capacity", "data-augmentation"),
    ]

    edge_svg = []
    for src, dst in edges:
        x1, y1, _ = layout[src]
        x2, y2, _ = layout[dst]
        cx1, cy1 = x1 + box_w / 2, y1 + box_h
        cx2, cy2 = x2 + box_w / 2, y2
        if abs(y1 - y2) < 10:
            # Same row: join facing edges, whichever side the target is on
            cy1 = cy2 = y1 + box_h / 2
            cx1, cx2 = (x1 + box_w, x2) if x2 > x1 else (x1, x2 + box_w)
        edge_svg.append(
            f'<line x1="{cx1:.0f}" y1="{cy1:.0f}" x2="{cx2:.0f}" y2="{cy2:.0f}" '
            f'stroke="#9aa4b5" stroke-width="1.35" marker-end="url(#cmap-arr)"/>'
        )

    node_svg = []
    for slug, (x, y, short_label) in layout.items():
        meta = records[slug]
        fill, stroke = topic_fill[meta["topic"]]
        tip = html.escape(meta["one_line"])
        node_svg.append(
            f'<a href="concepts/{slug}.html" aria-label="{html.escape(meta["title"])}: {tip}">'
            f'<title>{html.escape(meta["title"])} — {tip}</title>'
            f'<rect x="{x}" y="{y}" width="{box_w}" height="{box_h}" rx="7" fill="{fill}" stroke="{stroke}" stroke-width="1.5"/>'
            f'<text x="{x + box_w/2:.0f}" y="{y + 25}" text-anchor="middle" font-size="12" font-weight="700" fill="#1b202b">{html.escape(short_label)}</text>'
            f'</a>'
        )

    row_labels = [
        (14, "Maths Foundations"),
        (124, "Statistics"),
        (236, "Statistics (cont.) & Signals / Images"),
        (344, "Data & Evaluation"),
        (450, "Data Quality, Metrics & Efficiency"),
        (556, "Neural Networks & Training"),
    ]
    row_svg = [
        f'<text x="20" y="{y}" font-size="11.5" font-weight="700" fill="#4a5263">{html.escape(lbl)}</text>'
        for y, lbl in row_labels
    ]

    return f"""<svg class="concept-map-svg" viewBox="0 0 980 750" role="img" aria-label="Interactive prerequisite concept map of all {len(layout)} concepts grouped by topic. Click or Tab to any node to open its full page.">
  <defs>
    <marker id="cmap-arr" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
      <path d="M0,0 L7,3.5 L0,7 z" fill="#7c8799"/>
    </marker>
  </defs>
  {"".join(row_svg)}
  {"".join(edge_svg)}
  {"".join(node_svg)}
</svg>"""


# Beginner learning path: six stages in reading order. Each concept belongs to exactly one stage;
# the stage number is shown on its card as its place in the path (foundations first).
LEARNING_PATH = [
    ("Foundations", "read the probability, vector and matrix notation that every other page uses.", [
        ("probability-random-variables", "Probability & RVs"), ("vectors-dot-product-cosine", "Vectors & Cosine"),
        ("matrices-covariance-svd", "Matrices & SVD")]),
    ("Step 1: EDA & spectra", "explain what the images are, why they are symmetric, and how the noisy tenth was found.", [
        ("fourier-transform", "Fourier Transform"), ("eta-squared", "Eta-Squared (η²)"),
        ("correlation-nearest-neighbour", "Correlation & 1-NN"), ("pca", "PCA"), ("tsne", "t-SNE"), ("label-noise", "Label Noise")]),
    ("Step 1: metrics & efficiency", "say how a model is scored and why its size and speed are reported beside its accuracy.", [
        ("accuracy-macro-f1", "Accuracy vs Macro-F1"), ("params-flops-latency", "Params, FLOPs & Latency"),
        ("pareto-front", "Pareto Front")]),
    ("Step 2: splitting & comparisons", "explain how the data was split without leakage and how two models are compared fairly.", [
        ("train-val-test-generalisation", "Train/Val/Test"), ("data-leakage", "Data Leakage"), ("standard-error-ci", "SE & 95% CI"),
        ("stratified-sampling", "Stratified Sampling"), ("prng-reproducibility", "PRNGs"), ("sha256-hashing", "SHA-256"),
        ("wilson-interval", "Wilson CI"), ("hypothesis-tests-p-values", "Hypothesis Tests"), ("chi-squared-test", "χ² Test"),
        ("mcnemar-test", "McNemar's Test"), ("seed-variance", "Seed Variance")]),
    ("Step 3: networks & training", "describe what each part of the baseline network does and how it learns.", [
        ("dense-layers-activations", "Dense Layers & ReLU"), ("softmax-cross-entropy", "Softmax & Cross-Entropy"),
        ("gradient-descent-backprop", "Gradient Descent & Backprop"), ("adam-optimisers", "Adam"),
        ("normalisation-layers", "Normalisation Layers"), ("conv-pooling-coordconv", "Convolution, GAP & CoordConv")]),
    ("Steps 4–5: capacity & regularisation", "explain overfitting and the tools used to keep it in check.", [
        ("overfitting-underfitting-capacity", "Overfitting & Capacity"), ("early-stopping", "Early Stopping"),
        ("data-augmentation", "Data Augmentation"), ("label-smoothing", "Label Smoothing")]),
]
PATH_STAGE = {slug: i + 1 for i, (_n, _a, items) in enumerate(LEARNING_PATH) for slug, _l in items}


def render_learning_path() -> str:
    stages = []
    for i, (name, after, items) in enumerate(LEARNING_PATH, start=1):
        links = "".join(f'<li><a href="concepts/{s}.html">{html.escape(label)}</a></li>' for s, label in items)
        stages.append(
            f'      <li class="path-stage"><span class="path-num" aria-hidden="true">{i}</span><div>'
            f'<h3>{html.escape(name)}</h3><ol class="path-links">{links}</ol>'
            f'<p class="path-after">After this you can {html.escape(after)}</p></div></li>'
        )
    return "\n".join(stages)


def render_concepts_index(records: dict[str, dict[str, str]]) -> str:
    topic_sections = []
    for t_key, t_title, t_desc in TOPICS:
        slugs = [s for s in CONCEPT_ORDER if records[s]["topic"] == t_key]
        cards = []
        for s in slugs:
            m = records[s]
            prereqs = [p.strip() for p in m.get("prereqs", "").split(",") if p.strip() and p.strip() != "none"]
            prereq_txt = (
                "Prereqs: " + ", ".join(html.escape(records[p]["title"]) for p in prereqs if p in records)
                if prereqs
                else "No prerequisites — start here"
            )
            stage = PATH_STAGE[s]
            cards.append(
                f"""    <a class="concept-card" href="concepts/{s}.html" data-search="{html.escape((m['title'] + ' ' + m['one_line'] + ' ' + t_title).lower())}">
      <div class="concept-card-top">
        <h3>{html.escape(m['title'])}</h3>
        <span class="tag tag-train">{html.escape(m['step_label'])}</span>
      </div>
      <p>{html.escape(m['one_line'])}</p>
      <span class="concept-card-meta"><span class="path-chip">Path stage {stage} of {len(LEARNING_PATH)}</span> {prereq_txt}</span>
    </a>"""
            )
        topic_sections.append(
            f"""  <section class="topic-block" id="topic-{t_key}">
    <h2 class="section-head">{html.escape(t_title)} ({len(slugs)})</h2>
    <p class="prose" style="color:var(--muted);margin-bottom:12px">{html.escape(t_desc)}</p>
    <div class="concept-grid">
{chr(10).join(cards)}
    </div>
  </section>"""
        )

    map_svg = build_concept_map_svg(records)

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Concepts Library &amp; Concept Map — COSC3007 Project 1</title>
<link rel="stylesheet" href="site.css">
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>

{nav_html("", "concepts")}

<main id="main">
  <section class="hero">
    <div class="hero-kicker"><span>Concepts Library · Batches 1–2 (Steps 0–5 · {len(CONCEPT_ORDER)} Maths-Complete Pages)</span></div>
    <h1>Concept Map &amp; Library</h1>
    <div class="plain-words">
      <p class="tldr-title">In plain words</p>
      <p>This library explains every idea used in Steps 0–5, one page per idea, from a plain example up to the formulas and the code. Every page follows the same order: a concrete example, a schematic, the formal maths, a step-by-step derivation, a worked example from the project, an interactive widget or runnable Python, common misconceptions, and exercises. All citations come strictly from the 36 report sources in <code>references.bib</code>.</p>
    </div>
    <div class="how-to-library">
      <p class="w-how-title">How to use it</p>
      <ol>
        <li>Pick a concept from the learning path below, or type a name in the filter.</li>
        <li>On its page, read "In plain words" and the Basics sections first; switch to <i>Everything</i> when you want the derivations and code.</li>
        <li>Try the widget, then check yourself with the exercises at the end.</li>
      </ol>
    </div>
    <div class="glossary-search-bar">
      <label for="concept-search" class="skip-link">Filter concepts</label>
      <input id="concept-search" class="search-input" type="search" placeholder="Filter all {len(CONCEPT_ORDER)} concepts (e.g., Fourier, Wilson, softmax, Adam, CoordConv, augmentation)…" autocomplete="off">
      <button type="button" id="concept-clear" class="btn-reset">Clear</button>
      <span id="concept-count" style="font-size:.88rem;color:var(--muted)" aria-live="polite"></span>
    </div>
  </section>

  <section class="card">
    <h2>Suggested Learning Path for a Beginner</h2>
    <p class="prose">If you have school maths and basic Python but no machine learning yet, read the six stages in order; each stage unlocks the next.</p>
    <ol class="path-list">
{render_learning_path()}
    </ol>
  </section>

  <section class="card">
    <h2>Prerequisite Concept Map</h2>
    <p style="font-size:.9rem;color:var(--muted);margin-bottom:8px">Arrows point from a prerequisite concept to a concept that uses it. Click or Tab to any node to open its full page.</p>
    <div class="table-wrap">
      {map_svg}
    </div>
  </section>

{chr(10).join(topic_sections)}

  <nav class="pager" aria-label="Page navigation">
    <a href="index.html">← Project Hub</a>
    <a href="references.html">References (36 report sources) →</a>
  </nav>
</main>

<script src="site.js"></script>
</body>
</html>
"""


def _inline_math_to_mathml(fragment: str) -> str:
    """Convert inline $...$ LaTeX math inside a raw HTML widget block to native MathML."""
    def _repl(match: re.Match[str]) -> str:
        tex = match.group(0)
        converted = pypandoc.convert_text(
            tex,
            "html5",
            format="markdown+tex_math_dollars",
            extra_args=["--mathml"],
        ).strip()
        if converted.startswith("<p>") and converted.endswith("</p>"):
            converted = converted[3:-4]
        return converted

    return re.sub(r"\$(?!\s)([^$\n]+?)(?<!\s)\$", _repl, fragment)


def convert_markdown_to_html(md_body: str) -> str:
    """Convert concept Markdown + LaTeX to HTML5 with native MathML.

    Protects <section class="widget-card">...</section> and <svg ...>...</svg>
    blocks from pandoc's markdown_in_html_blocks pass (which would otherwise
    turn 4-space-indented HTML controls into <pre><code> blocks or inject <p>
    tags inside <svg>), while still rendering any inline $...$ maths inside
    widget prose to MathML.
    """
    saved: dict[str, str] = {}

    def _stash_widget(match: re.Match[str]) -> str:
        key = f"RAWBLOCKPLACEHOLDERWIDGET{len(saved)}END"
        saved[key] = _inline_math_to_mathml(match.group(0))
        return f"\n\n<div>{key}</div>\n\n"

    def _stash_svg(match: re.Match[str]) -> str:
        key = f"RAWBLOCKPLACEHOLDERSVG{len(saved)}END"
        saved[key] = match.group(0)
        return f"<div>{key}</div>"

    def _render_summary(match: re.Match[str]) -> str:
        inner = match.group(1).strip()
        converted = pypandoc.convert_text(
            inner,
            "html5",
            format="markdown+tex_math_dollars",
            extra_args=["--mathml"],
        ).strip()
        if converted.startswith("<p>") and converted.endswith("</p>"):
            converted = converted[3:-4]
        key = f"RAWBLOCKPLACEHOLDERSUMMARY{len(saved)}END"
        saved[key] = f"<summary>{converted}</summary>"
        return f"\n{key}\n"

    protected = re.sub(
        r'<section\s+class="widget-card"[^>]*>.*?</section>',
        _stash_widget,
        md_body,
        flags=re.S,
    )
    protected = re.sub(
        r"<svg\b[^>]*>.*?</svg>",
        _stash_svg,
        protected,
        flags=re.S,
    )
    protected = re.sub(
        r"<summary>(.*?)</summary>",
        _render_summary,
        protected,
        flags=re.S,
    )

    html_body = pypandoc.convert_text(
        protected,
        "html5",
        format="markdown+tex_math_dollars+pipe_tables+fenced_code_blocks+raw_html+lists_without_preceding_blankline",
        extra_args=["--mathml"],
    )

    for key, original in saved.items():
        html_body = html_body.replace(f"<div>{key}</div>", original)
        html_body = html_body.replace(f"<p>{key}</p>", original)
        html_body = html_body.replace(key, original)

    # Wrap display MathML blocks in a scrollable container so mobile viewports never overflow
    html_body = re.sub(
        r'<span\s+class="math display">(<math\b[^>]*display="block"[^>]*>.*?</math>)</span>',
        r'<div class="math-scroll">\1</div>',
        html_body,
        flags=re.S,
    )
    html_body = re.sub(
        r'(?<!class="math-scroll">)(<math\b[^>]*display="block"[^>]*>.*?</math>)',
        r'<div class="math-scroll">\1</div>',
        html_body,
        flags=re.S,
    )

    # Wrap markdown-generated tables (outside widget-cards) in .table-wrap for mobile scrolling
    html_body = re.sub(
        r'(?<!class="table-wrap">)\s*(<table(?:\s[^>]*)?>.*?</table>)',
        lambda m: m.group(0) if 'class="cm-table"' in m.group(1) else f'\n<div class="table-wrap">{m.group(1)}</div>',
        html_body,
        flags=re.S,
    )

    return tidy_svg_text(tidy_mathml(html_body))


# Section types, in the order the pages use them. The level drives the outline dots and the
# reading modes: Deeper sections become collapsible blocks that "Basics first" closes.
SECTION_TYPES = [
    ("why", r"why it matters", "basic", "Why it matters"),
    ("prereq", r"prerequisites", "basic", "Read first"),
    ("concrete", r"concrete example", "basic", "Concrete example"),
    ("schematic", r"schematic", "basic", "Schematic"),
    ("formal", r"formal", "deeper", None),
    ("worked", r"worked example", "deeper", "Worked example"),
    ("widget", r"try it", "try", None),
    ("code", r"runnable python", "deeper", "Code"),
    ("misc", r"common misconceptions", "check", "Misconceptions"),
    ("exercises", r"exercises", "check", "Exercises"),
    ("sources", r"sources", "check", "Sources"),
]
LEVEL_NAMES = {"basic": "Basics", "deeper": "Deeper", "try": "Try it", "check": "Check"}
CODE_FOLD_LINES = 40


def _text(fragment: str) -> str:
    """Visible text of an HTML fragment (MathML collapses to its characters, TeX annotations dropped)."""
    fragment = re.sub(r"<annotation\b.*?</annotation>", "", fragment, flags=re.S)
    return " ".join(html.unescape(re.sub(r"<[^>]+>", "", fragment)).split())


def _split_heading(inner: str) -> tuple[str, str, str]:
    """Split '6. Title (qualifier)' into number, short title, and subtitle HTML."""
    inner = re.sub(r"\s+", " ", inner)
    m = re.match(r"\s*(\d+)\.\s*(.*)$", inner, flags=re.S)
    num, rest = (m.group(1), m.group(2).strip()) if m else ("", inner.strip())
    sub = ""
    lead = re.match(r"(Try it|Schematic):\s*(.+)$", rest, flags=re.S)
    if lead:
        return num, lead.group(1), lead.group(2)
    dash = re.match(r"(.+?)\s+—\s+(.+)$", rest, flags=re.S)
    paren = re.match(r"(.+?)\s+\((.+)\)$", rest, flags=re.S)
    if paren and _text(paren.group(2)).count("(") == _text(paren.group(2)).count(")"):
        rest, sub = paren.group(1), paren.group(2)
    elif dash:
        rest, sub = dash.group(1), dash.group(2)
    return num, rest, sub


def _classify(title_text: str, classes: str) -> tuple[str, str]:
    """Section type and level from the heading text; a {.level-x} class on the heading wins."""
    override = re.search(r"level-(basic|deeper|try|check)", classes)
    for kind, pattern, level, _label in SECTION_TYPES:
        if re.match(pattern, title_text, flags=re.I):
            return kind, override.group(1) if override else level
    return "derivation", override.group(1) if override else "deeper"


def _short_label(kind: str, title_text: str, sub_text: str) -> str:
    """Outline label: a fixed name for the standard sections, the short title otherwise."""
    fixed = {k: label for k, _p, _l, label in SECTION_TYPES}
    if kind == "widget":
        name = re.sub(r"\s*\(.*\)$", "", sub_text)
        return "Try it: " + name if name else "Try it"
    if fixed.get(kind):
        return fixed[kind]
    return title_text


def _fold_long_code(body: str) -> str:
    """Wrap code blocks longer than CODE_FOLD_LINES lines in a disclosure that 'Basics first' closes."""
    def _repl(m: re.Match[str]) -> str:
        n = m.group(0).count("\n") + 1
        if n <= CODE_FOLD_LINES:
            return m.group(0)
        return f'<details class="c-fold code-fold" data-level="deeper" open><summary>Show the code ({n} lines)</summary>{m.group(0)}</details>'
    return re.sub(r'<pre\b.*?</pre>', _repl, body, flags=re.S)


def structure_sections(body: str) -> tuple[str, str]:
    """Split the page body at its <h2> headings and wrap each section by level.

    Returns (read_first_html, sections_html). The Prerequisites section becomes the small
    "Read first" row under the lead (same anchor id); Deeper sections become <details open>
    blocks so no-JS readers and print see everything; every section carries data-toc and
    data-level for the page outline.
    """
    parts = re.split(r"(?=<h2\b)", body)
    head, sections = parts[0], parts[1:]
    read_first = ""
    out = [head] if head.strip() else []
    for sec in sections:
        m = re.match(r'<h2\b([^>]*)>(.*?)</h2>(.*)$', sec, flags=re.S)
        if not m:
            raise ValueError(f"Unparsed section: {sec[:120]}")
        attrs, inner, rest = m.groups()
        sec_id = re.search(r'id="([^"]+)"', attrs).group(1)
        classes = (re.search(r'class="([^"]*)"', attrs) or re.match(r"()", "")).group(1)
        num, title, sub = _split_heading(inner)
        title_text, sub_text = _text(title), _text(sub)
        kind, level = _classify(title_text, classes)
        toc_override = re.search(r'data-toc="([^"]*)"', attrs)
        label = toc_override.group(1) if toc_override else html.escape(_short_label(kind, title_text, sub_text), quote=True)

        if kind == "prereq":
            content = rest.strip()
            content = re.sub(r"^<p>(.*)</p>$", r"\1", content, flags=re.S)
            read_first = (
                f'<p class="read-first" id="{sec_id}"><span class="read-first-label">{num}. Read first</span> '
                f"{content}</p>"
            )
            continue

        tag = f' <span class="lvl lvl-{level}">{LEVEL_NAMES[level]}</span>' if level == "deeper" else ""
        sub_html = f'<span class="sec-sub">{sub}</span>' if sub else ""
        h2 = (
            f'<h2 class="sec-head"><span class="sec-main"><span class="sec-num">{num}.</span> '
            f'<span class="sec-title">{title}</span>{tag}</span>{sub_html}</h2>'
        )
        if kind == "code":
            rest = _fold_long_code(rest)
        common = f'id="{sec_id}" data-toc="{label}" data-level="{level}" data-kind="{kind}"'
        if level == "deeper":
            out.append(f'<details class="c-sec c-fold" {common} open><summary>{h2}</summary><div class="c-body">{rest}</div></details>')
        else:
            out.append(f'<section class="c-sec" {common}>{h2}<div class="c-body">{rest}</div></section>')
    return read_first, "\n".join(out)


# Diagram labels are plain SVG text. Underscore notation (E_c) reads like code, and Unicode
# sub/superscript letters (ᵢ ⱼ ₜ ⁻) are missing from the UI fonts, so the browser borrows
# glyphs from other fonts at odd sizes and heights. Typeset both as shifted, smaller tspans.
_SUB_CHARS = str.maketrans("₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎ₐₑₒₓₕₖₗₘₙₚₛₜᵢⱼᵣᵤᵥ", "0123456789+−=()aeoxhklmnpstijruv")
_SUP_CHARS = str.maketrans("⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁿⁱᵈᵏᵀ", "0123456789+−=()nidkT")
_SUB_RUN = re.compile("[₀-₉₊₋₌₍₎ₐₑₒₓₕₖₗₘₙₚₛₜᵢⱼᵣᵤᵥ]+")
_SUP_RUN = re.compile("[⁰¹²³⁴-⁹⁺⁻⁼⁽⁾ⁿⁱᵈᵏᵀ]+")
# base_sub or base_{sub}; a base of 4+ lowercase ASCII letters is a code identifier (default_rng).
_UNDERSCORE = re.compile(r"([^\s_(\[{|·,;:=+−×/&<>]+)_(?:\{([^}]*)\}|([A-Za-z0-9]+))")


def _tspan(text: str, shift: str) -> str:
    return f'<tspan baseline-shift="{shift}" font-size="75%">{text}</tspan>'


def _typeset_label(text: str) -> str:
    text = _UNDERSCORE.sub(
        lambda m: m.group(0)
        if re.fullmatch(r"[a-z]{4,}", m.group(1))
        else m.group(1) + _tspan(m.group(2) if m.group(2) is not None else m.group(3), "sub"),
        text,
    )
    text = _SUB_RUN.sub(lambda m: _tspan(m.group(0).translate(_SUB_CHARS), "sub"), text)
    # Latin-1 ¹ ² ³ have good glyphs in every UI font; convert only runs that need others.
    return _SUP_RUN.sub(
        lambda m: m.group(0)
        if set(m.group(0)) <= set("¹²³")
        else _tspan(m.group(0).translate(_SUP_CHARS), "super"),
        text,
    )


def tidy_svg_text(html: str) -> str:
    """Typeset sub- and superscripts in the text nodes of every inline SVG <text> element."""

    def fix_text(m: re.Match[str]) -> str:
        parts = re.split(r"(<[^>]+>)", m.group(2))
        return m.group(1) + "".join(p if p.startswith("<") else _typeset_label(p) for p in parts) + "</text>"

    return re.sub(
        r"<svg\b.*?</svg>",
        lambda svg: re.sub(r"(<text\b[^>]*>)(.*?)</text>", fix_text, svg.group(0), flags=re.S),
        html,
        flags=re.S,
    )


def tidy_mathml(html: str) -> str:
    """Fix the MathML patterns that pandoc emits but Chromium typesets badly."""
    html = merge_digit_groups(html)
    html = fix_accents(html)
    html = space_functions(html)
    html = promote_operators(html)
    html = tighten_delimiters(html)
    html = display_aligned(html)
    check_script_arity(html)
    return html


_ARITY = {"msub": 2, "msup": 2, "mfrac": 2, "mroot": 2, "munder": 2, "mover": 2, "msubsup": 3, "munderover": 3}


def check_script_arity(html: str) -> None:
    """Fail the build if a rewrite left a script or fraction with the wrong number of children."""
    for block in re.findall(r"<math\b.*?</math>", html, flags=re.S):
        for node in ET.fromstring(block).iter():
            tag = node.tag.rsplit("}", 1)[-1]
            if tag in _ARITY and len(node) != _ARITY[tag]:
                raise ValueError(f"<{tag}> has {len(node)} children, expected {_ARITY[tag]}: {block[:300]}")


def promote_operators(html: str) -> str:
    """Pandoc sometimes tags +, −, ± and × as identifiers (<mi>), which drops their spacing
    ("1+x"). After an operand they are binary, so make them <mo> to get operator spacing; a sign
    after an opening bracket or operator ("(−u)") stays a tight <mi>."""
    return re.sub(
        r'(</m(?:n|i|text|sub|sup|subsup|frac|sqrt|row|over|under|underover)>|form="postfix"[^>]*>[^<]*</mo>)'
        r"<mi>([+\u2212\u00b1\u00d7])</mi>",
        r"\1<mo>\2</mo>",
        html,
    )


def display_aligned(html: str) -> str:
    """Typeset `aligned` rows in display style, as LaTeX does: browsers default table cells to
    the compact inline style, which shrinks sums and fractions."""
    return html.replace(
        '<mtable><mtr><mtd columnalign="right" style="text-align: right; padding-right: 0">',
        '<mtable displaystyle="true"><mtr><mtd columnalign="right" style="text-align: right; padding-right: 0">',
    )


def merge_digit_groups(html: str) -> str:
    """Join numbers that pandoc splits at a thousands separator.

    LaTeX `20{,}996` becomes `<mn>20</mn><mo>,</mo><mn>996</mn>`, and browsers space the
    `<mo>,</mo>` like a list separator ("20, 996"). Merge such runs into one `<mn>20,996</mn>`;
    when the last group carries a script (`1{,}050^2`), move the whole number into the base.
    """
    pattern = re.compile(r"<mn>(\d{1,3}(?:,\d{3})*)</mn><mo>,</mo><mn>(\d{3}(?:\.\d+)?)</mn>")
    merged = pattern.sub(r"<mn>\1,\2</mn>", html)
    while merged != html:
        html, merged = merged, pattern.sub(r"<mn>\1,\2</mn>", merged)
    return re.sub(
        r"<mn>(\d{1,3}(?:,\d{3})*)</mn><mo>,</mo><(msup|msub|msubsup)><mn>(\d{3}(?:\.\d+)?)</mn>",
        r"<\2><mn>\1,\3</mn>",
        merged,
    )


# Pandoc writes \hat, \tilde and \bar as combining or overline characters marked as accents.
# Over a single symbol, Chromium stretches those into wide arches or misplaces them, so use the
# spacing forms (ˆ U+02C6, ˜ U+02DC, ¯ U+00AF) with stretchy="false". Over longer bases
# (\widehat{SE}, \overline{F[u,v]}) keep a stretchy mark that spans the whole base.
_ACCENTS = {"\u0302": "\u02c6", "\u0303": "\u02dc", "\u203e": "\u00af", "\u00af": "\u00af"}
_ACCENT_RE = re.compile(
    r'<mover><(mi|mn|mtext)((?: [^>]*)?)>([^<])</\1>'
    r'<mo accent="true">([\u0302\u0303\u203e\u00af])</mo></mover>'
)


def fix_accents(html: str) -> str:
    """Compact accents on single symbols; stretchy overlines on longer bases."""
    html = _ACCENT_RE.sub(
        lambda m: (
            f'<mover accent="true"><{m.group(1)}{m.group(2)}>{m.group(3)}</{m.group(1)}>'
            f'<mo stretchy="false">{_ACCENTS[m.group(4)]}</mo></mover>'
        ),
        html,
    )
    return re.sub(
        r'<mo accent="true">[\u203e\u00af]</mo>', '<mo accent="true" stretchy="true">\u203e</mo>', html
    )


_THIN = '<mspace width="0.1667em"></mspace>'
_FUNC = r'<mrow><mi mathvariant="normal">[A-Za-z]+</mi><mo>&#8289;</mo></mrow>'
_NOT_SCRIPT_BASE = r"(?<!<msub>)(?<!<msup>)(?<!<msubsup>)(?<!<munder>)(?<!<mover>)(?<!<munderover>)"
_OPERAND_NEXT = r"(?=<m(?:i|n|text|row|sub|sup|subsup|frac|sqrt|over|under)[ >])"


def space_functions(html: str) -> str:
    """Add LaTeX's thin spaces around function names: 2 cos θ, m ln 2, max_j r, Prec_c Rec_c.
    No space goes before an operator or bracket, and none inside a script (which must keep
    exactly its base and script children)."""
    html = re.sub(
        r'(<mi>[^</][^<]*</mi>|</mn>|</msub>|</msup>|</msubsup>|form="postfix"[^>]*>[^<]*</mo>)'
        r'(?=<mrow><mi mathvariant="normal">[A-Za-z]+</mi><mo>&#8289;</mo>)',
        rf"\1{_THIN}",
        html,
    )
    html = re.sub(rf"({_NOT_SCRIPT_BASE}{_FUNC}){_OPERAND_NEXT}", rf"\1{_THIN}", html)
    html = re.sub(rf"(<msub>{_FUNC}(?:(?!</?msub>).)*</msub>){_OPERAND_NEXT}", rf"\1{_THIN}", html)
    return re.sub(
        r'(<munder><mi mathvariant="normal">(?:max|min|sup|inf|lim)</mi>(?:(?!</?munder>).)*</munder>)'
        rf"{_OPERAND_NEXT}",
        rf"\1{_THIN}",
        html,
    )


def tighten_delimiters(html: str) -> str:
    """Typeset norms and absolute values tightly, like LaTeX's \\| x \\| and |x|."""
    return re.sub(
        r'<mo stretchy="(false|true)" form="(prefix|postfix)">([\u2225|])</mo>',
        r'<mo stretchy="\1" form="\2" lspace="0" rspace="0">\3</mo>',
        html,
    )


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    topic_titles = {k: title for k, title, _ in TOPICS}

    records: dict[str, dict[str, str]] = {}
    bodies: dict[str, str] = {}

    for slug in CONCEPT_ORDER:
        src_path = SRC_DIR / f"{slug}.md"
        if not src_path.exists():
            raise FileNotFoundError(f"Missing concept source: {src_path}")
        meta, md_body = parse_frontmatter(src_path.read_text(encoding="utf-8"))
        if not meta.get("plain"):
            raise ValueError(f"{slug}: missing 'plain:' front-matter line (the 'In plain words' lead)")
        html_body = convert_markdown_to_html(md_body)
        records[slug] = meta
        bodies[slug] = html_body

    # Group by topic for intra-topic prev/next links
    by_topic: dict[str, list[str]] = {k: [] for k, _, _ in TOPICS}
    for slug in CONCEPT_ORDER:
        by_topic[records[slug]["topic"]].append(slug)

    for slug in CONCEPT_ORDER:
        meta = records[slug]
        t_list = by_topic[meta["topic"]]
        idx = t_list.index(slug)
        prev_item = (t_list[idx - 1], records[t_list[idx - 1]]["title"]) if idx > 0 else None
        next_item = (t_list[idx + 1], records[t_list[idx + 1]]["title"]) if idx + 1 < len(t_list) else None

        page_html = render_concept_page(
            slug, meta, bodies[slug], topic_titles[meta["topic"]], prev_item, next_item
        )
        (OUT_DIR / f"{slug}.html").write_text(page_html, encoding="utf-8")

    (ROOT / "concepts.html").write_text(render_concepts_index(records), encoding="utf-8")
    print(f"Built {len(CONCEPT_ORDER)} concept pages in {OUT_DIR} and concept map {ROOT / 'concepts.html'}.")


if __name__ == "__main__":
    main()
