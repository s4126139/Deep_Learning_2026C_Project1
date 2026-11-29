---
title: Data Leakage
topic: data
step_link: step-2.html
step_label: Step 2
one_line: When information from validation or test images enters training or preprocessing, inflating local scores while failing on private grading data.
prereqs: train-val-test-generalisation
plain: Data leakage is when information from the images used for evaluation slips into training or model choice, so the score looks better than it will be on truly new data. It is like seeing the exam questions in advance: the mark no longer measures what you know.
---

## 1. Why it matters here

[Kapoor & Narayanan (2023)](../references.html#ref-kapoor2023) showed that subtle leakage — preprocessing fitted on all data, feature selection using test labels, or near-duplicates crossing splits ([Barz & Denzler, 2020](../references.html#ref-barz2020)) — invalidates machine-learning conclusions. In [Step 2](../step-2.html), we audited all three leakage modes below (plus evaluation-set parity, forming our four-row Step 2 checklist) before training a single model.

## 2. Prerequisites

[Train / Validation / Test & Generalisation](train-val-test-generalisation.html) · [Correlation & Nearest Neighbour (1-NN)](correlation-nearest-neighbour.html).

## 3. Concrete example

In [Step 1](../step-1.html), we noticed `line_ratio = 2.60` separated random-looking streaks from clean images by inspecting *all 30,000 labels*. Reusing `2.60` directly as our Step 2 training drop rule would commit **feature-selection leakage**: test labels helped pick the cutoff! Instead, Step 2 ignored `2.60` and re-derived $\tau = 2.7595$ strictly inside `train_idx` ($20{,}996$ images).

<figure>
<svg viewBox="0 0 600 236" role="img" aria-label="Two pipelines. Leaky: the cutoff 2.60 was picked by reading all 30,000 labels, including the Val and Test labels, so Val and Test helped set the training rule. Clean, as in Step 2: split first, fit tau = 2.7595 and the Normalization mean and standard deviation on the 20,996 Train images only, then apply them frozen to Val and Test.">
  <defs>
    <marker id="dl3-red" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#c8102e"/></marker>
    <marker id="dl3-blue" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#005ab5"/></marker>
    <marker id="dl3-grey" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#4a5263"/></marker>
  </defs>
  <rect x="8" y="8" width="584" height="104" rx="8" fill="#fdf1f3" stroke="#c8102e" stroke-width="1.4"/>
  <text x="22" y="28" font-size="12" font-weight="700" fill="#c8102e">Leaky: reuse Step 1's 2.60</text>
  <rect x="22" y="44" width="126" height="26" fill="#005ab5"/>
  <rect x="148" y="44" width="27" height="26" fill="#e69f00"/>
  <rect x="175" y="44" width="27" height="26" fill="#4a5568"/>
  <text x="22" y="93" font-size="11" fill="#1b202b">all 30,000 labels read</text>
  <text x="22" y="107" font-size="11" fill="#4a5263">(Val and 🔒 Test included)</text>
  <path d="M161,44 C161,36 215,36 246,50" fill="none" stroke="#c8102e" stroke-width="1.8" marker-end="url(#dl3-red)"/>
  <path d="M202,57 C222,57 228,63 246,63" fill="none" stroke="#c8102e" stroke-width="1.8" marker-end="url(#dl3-red)"/>
  <path d="M120,70 C120,82 205,84 246,76" fill="none" stroke="#005ab5" stroke-width="1.6" marker-end="url(#dl3-blue)"/>
  <rect x="250" y="40" width="150" height="46" rx="6" fill="#fff" stroke="#c8102e" stroke-width="1.4"/>
  <text x="325" y="59" text-anchor="middle" font-size="11" fill="#1b202b">cutoff read off all labels</text>
  <text x="325" y="76" text-anchor="middle" font-size="11" font-weight="700" fill="#c8102e"><tspan font-family="ui-monospace, SFMono-Regular, Menlo, monospace">line_ratio</tspan> = 2.60</text>
  <line x1="400" y1="63" x2="436" y2="63" stroke="#c8102e" stroke-width="1.6" marker-end="url(#dl3-red)"/>
  <text x="440" y="59" font-size="11" font-weight="700" fill="#c8102e">Val and Test labels</text>
  <text x="440" y="76" font-size="11" font-weight="700" fill="#c8102e">helped set the rule</text>
  <rect x="8" y="124" width="584" height="104" rx="8" fill="#eef7f1" stroke="#1e6b43" stroke-width="1.6"/>
  <text x="22" y="144" font-size="12" font-weight="700" fill="#1e6b43">Clean (Step 2): split first</text>
  <rect x="22" y="160" width="124" height="26" fill="#005ab5"/>
  <rect x="150" y="160" width="24" height="26" fill="#e69f00"/>
  <rect x="178" y="160" width="24" height="26" fill="#4a5568"/>
  <text x="84" y="202" text-anchor="middle" font-size="11" font-weight="700" fill="#005ab5">Train</text>
  <text x="162" y="202" text-anchor="middle" font-size="11" font-weight="700" fill="#a85400">Val</text>
  <text x="190" y="202" text-anchor="middle" font-size="11" font-weight="700" fill="#4a5568">🔒</text>
  <path d="M146,173 C200,173 210,176 248,176" fill="none" stroke="#005ab5" stroke-width="1.8" marker-end="url(#dl3-blue)"/>
  <rect x="250" y="154" width="150" height="46" rx="6" fill="#fff" stroke="#005ab5" stroke-width="1.4"/>
  <text x="325" y="173" text-anchor="middle" font-size="11" fill="#1b202b">fit on 20,996 Train only</text>
  <text x="325" y="190" text-anchor="middle" font-size="11" font-weight="700" fill="#005ab5">τ = 2.7595 · μ, σ</text>
  <line x1="400" y1="177" x2="436" y2="177" stroke="#4a5263" stroke-width="1.6" marker-end="url(#dl3-grey)"/>
  <text x="440" y="173" font-size="11" font-weight="700" fill="#1e6b43">frozen, then applied to</text>
  <text x="440" y="190" font-size="11" font-weight="700" fill="#1e6b43">Val and 🔒 Test as-is</text>
  <text x="440" y="214" font-size="11" fill="#4a5263">no re-fitting on either</text>
</svg>
<figcaption>The golden rule of leakage prevention: split first, fit everything strictly on Train. Red arrows are information flowing from Val and Test labels into a training rule.</figcaption>
</figure>

## 4. Schematic

Every fitted transform $T_{\phi}$ (scaler mean/std, threshold $\tau$, model weights $\theta$) must be a function strictly of $S_{\text{train}}$; only evaluation transforms apply $T_{\phi_{\text{train}}}$ to $S_{\text{val}}$ and $S_{\text{test}}$.

<figure>
<svg viewBox="0 0 600 192" role="img" aria-label="Schematic: S_train is fitted once to give phi_train, holding the Normalization mean and standard deviation, tau and the weights theta. phi_train is applied read-only to S_val and, in Step 6, to the locked S_test. Arrows from S_val or S_test back into the fit are forbidden.">
  <defs>
    <marker id="dl4-blue" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#005ab5"/></marker>
    <marker id="dl4-grey" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#4a5263"/></marker>
    <marker id="dl4-red" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#c8102e"/></marker>
  </defs>
  <rect x="12" y="66" width="136" height="60" rx="7" fill="#eef5fc" stroke="#005ab5" stroke-width="1.4"/>
  <text x="80" y="92" text-anchor="middle" font-size="13" font-weight="700" fill="#005ab5">S<tspan baseline-shift="sub" font-size="75%">train</tspan></text>
  <text x="80" y="112" text-anchor="middle" font-size="11" fill="#1b202b">20,996 images</text>
  <line x1="148" y1="96" x2="174" y2="96" stroke="#005ab5" stroke-width="1.8" marker-end="url(#dl4-blue)"/>
  <rect x="176" y="54" width="150" height="84" rx="42" fill="#fff" stroke="#005ab5" stroke-width="1.8"/>
  <text x="251" y="82" text-anchor="middle" font-size="12" font-weight="700" fill="#005ab5">φ<tspan baseline-shift="sub" font-size="75%">train</tspan> = Fit(S<tspan baseline-shift="sub" font-size="75%">train</tspan>)</text>
  <text x="251" y="101" text-anchor="middle" font-size="11" fill="#1b202b">μ, σ · τ · θ</text>
  <text x="251" y="119" text-anchor="middle" font-size="11" fill="#4a5263">fitted once, then frozen</text>
  <path d="M326,84 C340,84 344,48 358,48" fill="none" stroke="#4a5263" stroke-width="1.6" marker-end="url(#dl4-grey)"/>
  <path d="M326,108 C340,108 344,144 358,144" fill="none" stroke="#4a5263" stroke-width="1.6" marker-end="url(#dl4-grey)"/>
  <rect x="360" y="24" width="228" height="48" rx="7" fill="#fff6eb" stroke="#a85400" stroke-width="1.4"/>
  <text x="474" y="44" text-anchor="middle" font-size="11" font-weight="700" fill="#a85400">Transform(S<tspan baseline-shift="sub" font-size="75%">val</tspan>; φ<tspan baseline-shift="sub" font-size="75%">train</tspan>)</text>
  <text x="474" y="62" text-anchor="middle" font-size="11" fill="#1b202b">read-only, every epoch</text>
  <rect x="360" y="120" width="228" height="48" rx="7" fill="#f0f2f5" stroke="#4a5568" stroke-width="1.4"/>
  <text x="474" y="140" text-anchor="middle" font-size="11" font-weight="700" fill="#4a5568">🔒 Transform(S<tspan baseline-shift="sub" font-size="75%">test</tspan>; φ<tspan baseline-shift="sub" font-size="75%">train</tspan>)</text>
  <text x="474" y="158" text-anchor="middle" font-size="11" fill="#1b202b">read-only, once, in Step 6</text>
  <path d="M372,24 C350,4 290,8 268,52" fill="none" stroke="#c8102e" stroke-width="1.4" stroke-dasharray="4,3" marker-end="url(#dl4-red)"/>
  <path d="M372,168 C350,188 290,184 268,140" fill="none" stroke="#c8102e" stroke-width="1.4" stroke-dasharray="4,3" marker-end="url(#dl4-red)"/>
  <circle cx="318" cy="14" r="7" fill="#fff" stroke="#c8102e" stroke-width="1.4"/>
  <path d="M314.5,10.5 l7,7 M321.5,10.5 l-7,7" stroke="#c8102e" stroke-width="1.6"/>
  <circle cx="318" cy="178" r="7" fill="#fff" stroke="#c8102e" stroke-width="1.4"/>
  <path d="M314.5,174.5 l7,7 M321.5,174.5 l-7,7" stroke="#c8102e" stroke-width="1.6"/>
  <text x="186" y="20" text-anchor="end" font-size="11" font-weight="700" fill="#c8102e">never fit on Val</text>
  <text x="186" y="184" text-anchor="end" font-size="11" font-weight="700" fill="#c8102e">never fit on 🔒 Test</text>
</svg>
<figcaption>Fitted parameters flow one way only: out of $S_{\text{train}}$ into every split. The crossed red arrows are the two forbidden directions.</figcaption>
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

<p class="code-what"><strong>What this code shows:</strong> standardisation statistics fitted on the training rows only and then applied unchanged to the validation rows.</p>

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
