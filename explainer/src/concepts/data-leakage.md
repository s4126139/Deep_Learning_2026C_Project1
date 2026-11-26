---
title: Data Leakage
topic: data
step_link: step-2.html
step_label: Step 2
one_line: When information from validation or test images enters training or preprocessing, inflating local scores while failing on private grading data.
prereqs: train-val-test-generalisation
---

## 1. Why it matters here

[Kapoor & Narayanan (2023)](../references.html#ref-kapoor2023) showed that subtle leakage — preprocessing fitted on all data, feature selection using test labels, or near-duplicates crossing splits ([Barz & Denzler, 2020](../references.html#ref-barz2020)) — invalidates machine-learning conclusions. In [Step 2](../step-2.html), we audited all three leakage modes below (plus evaluation-set parity, forming our four-row Step 2 checklist) before training a single model.

## 2. Prerequisites

[Train / Validation / Test & Generalisation](train-val-test-generalisation.html) · [Correlation & Nearest Neighbour (1-NN)](correlation-nearest-neighbour.html).

## 3. Concrete example

In [Step 1](../step-1.html), we noticed `line_ratio = 2.60` separated random-looking streaks from clean images by inspecting *all 30,000 labels*. Reusing `2.60` directly as our Step 2 training drop rule would commit **feature-selection leakage**: test labels helped pick the cutoff! Instead, Step 2 ignored `2.60` and re-derived $\tau = 2.7595$ strictly inside `train_idx` ($20{,}996$ images).

<figure>
<svg viewBox="0 0 600 155" role="img" aria-label="Comparison of leaky pipeline fitting Normalization and tau before splitting versus clean pipeline splitting first and fitting only on Train">
  <rect x="10" y="12" width="580" height="60" rx="8" fill="#fdf1f3" stroke="#c8102e" stroke-width="1.4"/>
  <text x="24" y="34" font-weight="700" font-size="12.5" fill="#c8102e">LEAKY (wrong order): Fit Normalization &amp; τ on all 30,000 → Split into Train / Val / Test</text>
  <text x="24" y="56" font-size="11.5" fill="#4a5263">Val &amp; Test pixel statistics and labels already altered training inputs and drop rules.</text>

  <rect x="10" y="84" width="580" height="60" rx="8" fill="#eef7f1" stroke="#1e6b43" stroke-width="1.6"/>
  <text x="24" y="106" font-weight="700" font-size="12.5" fill="#1e6b43">CLEAN (our Step 2 order): Split first (label-free flag) → Fit Normalization &amp; τ on Train ONLY</text>
  <text x="24" y="128" font-size="11.5" fill="#1b202b">Apply frozen Train parameters to Val and Test without ever re-fitting.</text>
</svg>
<figcaption>The golden rule of leakage prevention: split first, fit everything strictly on Train.</figcaption>
</figure>

## 4. Schematic

Every fitted transform $T_{\phi}$ (scaler mean/std, threshold $\tau$, model weights $\theta$) must be a function strictly of $S_{\text{train}}$; only evaluation transforms apply $T_{\phi_{\text{train}}}$ to $S_{\text{val}}$ and $S_{\text{test}}$.

<figure>
<svg viewBox="0 0 600 98" role="img" aria-label="Schematic: S_train fits parameters phi_train, which are applied read-only to S_val and S_test">
  <rect x="12" y="18" width="160" height="62" rx="7" fill="#eef5fc" stroke="#005ab5"/>
  <text x="92" y="44" text-anchor="middle" font-weight="700" font-size="12" fill="#005ab5">Fit on S_train</text>
  <text x="92" y="64" text-anchor="middle" font-size="11" fill="#1b202b">φ_train = Fit(S_train)</text>

  <line x1="172" y1="49" x2="212" y2="49" stroke="#005ab5" stroke-width="1.8"/>
  <rect x="216" y="18" width="174" height="62" rx="7" fill="#fff6eb" stroke="#a85400"/>
  <text x="303" y="44" text-anchor="middle" font-weight="700" font-size="12" fill="#a85400">Apply to S_val</text>
  <text x="303" y="64" text-anchor="middle" font-size="11" fill="#1b202b">Transform(S_val; φ_train)</text>

  <line x1="390" y1="49" x2="424" y2="49" stroke="#4a5568" stroke-width="1.8"/>
  <rect x="428" y="18" width="160" height="62" rx="7" fill="#f0f2f5" stroke="#4a5568"/>
  <text x="508" y="44" text-anchor="middle" font-weight="700" font-size="12" fill="#4a5568">Apply to 🔒 Test</text>
  <text x="508" y="64" text-anchor="middle" font-size="11" fill="#1b202b">Read-only in Step 6</text>
</svg>
</figure>

## 5. Formal taxonomy (adapted from [Kapoor & Narayanan, 2023](../references.html#ref-kapoor2023))

Let $\mathcal{A}$ be the entire training + preprocessing pipeline producing predictor $\hat{f}$. Data leakage occurs whenever $\hat{f}$ depends on $S_{\text{test}}$ (or $S_{\text{val}}$ during training), violating statistical independence $\hat{f} \perp\!\!\!\perp S_{\text{test}}$. Three main leakage modes (adapted from Kapoor & Narayanan's eight-type taxonomy):

1. **Lack of clean train/test separation:** Preprocessing (`Normalization.adapt`), threshold selection ($\tau$), or oversampling computed before splitting.
2. **Duplicate / non-independent samples across splits:** Near-identical images appearing in both Train and Test ([Barz & Denzler, 2020](../references.html#ref-barz2020)).
3. **Illegitimate target-leaking features:** Features unavailable at grading time (for example, file row indices).

*(Separately, cleaning Val or Test while `instructor_dataset.npz` keeps its noise is **evaluation-set mismatch**, not leakage — it biases validation estimates without leaking test information into training, and is the fourth check on our Step 2 list.)*

## 6. Why our Step 2 stratification flag does NOT leak

1. A valid question: "Wait — Step 2 computed `line_ratio` on all 30,000 images to flag the top 3,000 for stratification. Isn't that leakage?"
2. Check carefully: `line_ratio` is a **pure per-image pixel formula** — it reads no labels and enters no model or threshold; its only cross-image quantity is a label-free rank cutoff used to allocate indices.
3. Stratifying on `class × flag` uses only the same information as standard stratified splitting (where class labels are used *only* to allocate indices to splits, never to fit model weights or choose $\tau$).
4. Every *fitted* quantity ($\tau = 2.7595$, `transition_low = 2.1633`, `Normalization` mean/std, model weights) uses strictly `train_idx` only.

## 7. Worked example (Project 1 leakage audit)

From `notebooks/02_split.ipynb` and `report/report.ipynb` Section 3.2:
- **Near-duplicate cross-split audit:** $34$ images with 1-NN $r \ge 0.95$; $15$ have their 1-NN in another split $\implies$ **9 unique cross-split 1-NN pairs** (fewer than 15 because some pairs are mutual nearest neighbours); counting *every* cross-split pair with $r \ge 0.95$ (not only 1-NN pairs) gives **13** across all 28 unordered pairs $\ge 0.95$, with **0 same-label pairs**.
- **Noise parity:** All $4{,}502$ Val and $4{,}502$ Test images remain unmodified ($9.996\%$ flag share), matching the overall $10.000\%$ dataset share.

## 8. Runnable Python code

```python
import numpy as np

# Safe train-only standardisation (zero leakage)
rng = np.random.default_rng(3007)
X_tr, X_va = rng.normal(0.3, 0.15, (200, 4)), rng.normal(0.3, 0.15, (50, 4))
mu, sd = X_tr.mean(), X_tr.std()       # fit strictly on train!
X_tr_n, X_va_n = (X_tr - mu) / sd, (X_va - mu) / sd
print(f"Train mean={X_tr_n.mean():.3f}, Val transformed with train mu/sd={X_va_n.mean():.3f}")
```

## 9. Common misconceptions

- **"Fitting `Normalization` on all 30,000 pixels barely changes the mean, so it doesn't matter."** Even when the numeric shift is tiny, fitting on val/test violates the spec's hard rule ("Fit nothing on validation or instructor data") and creates bad habits that cause huge bias on smaller datasets or feature selection.
- **"Cleaning noisy images from Val makes the model better."** No — it only makes your *validation number* look artificially high while leaving your real score on `instructor_dataset.npz` unchanged (or worse, misleading model selection).

## 10. Exercises

<details>
<summary>Exercise 1: Why does the assignment spec require `keras.layers.Normalization` to live *inside* the saved `.keras` model?</summary>

So Cell 2 → Cell 3 can load `s4126139_project1_model.keras` and score `instructor_dataset.npz` using the frozen training mean and variance without touching `student_dataset.npz` or refitting on instructor data!

</details>

<details>
<summary>Exercise 2: Suppose you ran PCA on all 30,000 images, saved the top 200 components, and then split into Train and Test. Is that leakage?</summary>

Yes — PCA's covariance matrix and eigenvectors would be fitted using Test images. Any PCA transform entering a model must be fitted on `train_idx` only (in Step 1, PCA was descriptive only and never entered a model).

</details>

## 11. Sources

[Kapoor & Narayanan (2023)](../references.html#ref-kapoor2023) · [Barz & Denzler (2020)](../references.html#ref-barz2020) · [Chollet & Watson (2025, §6.3)](../references.html#ref-chollet2025).
