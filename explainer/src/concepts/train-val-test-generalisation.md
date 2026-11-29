---
title: Train / Validation / Test & Generalisation
topic: data
step_link: step-2.html
step_label: Step 2
one_line: Separating weight fitting (train), design selection (validation), and one-shot grading simulation (test) to measure true generalisation.
prereqs: standard-error-ci
plain: A model is trained on one set of images, tuned on a second, and judged once on a third that never influenced it, like practice questions, mock exams and the final exam. Generalisation is how well the model does on images it has never seen.
---

## 1. Why it matters here

We have $30{,}000$ labelled spectra and will be graded on a private `instructor_dataset.npz` we never see. In [Step 2](../step-2.html), we froze one 70/15/15 split (<span class="tag tag-train">Train 20,996</span> / <span class="tag tag-val">Val 4,502</span> / <span class="tag tag-test">🔒 Test 4,502</span>) following [Chollet & Watson (2025, ch. 5–6)](../references.html#ref-chollet2025) and [Raschka (2018)](../references.html#ref-raschka2018), keeping Test sealed until Step 6.

## 2. Prerequisites

[Standard Error & Confidence Interval](standard-error-ci.html).

## 3. Concrete example

Every decision you make based on validation scores — number of layers, dropout rate, learning rate, cleaning arm — leaks tiny bits of information about those $4{,}502$ validation images into your configuration. After 40 experiments, your chosen model fits validation slightly better than it will fit brand-new instructor images. Only a locked <span class="tag tag-test">🔒 Test</span> split that influenced *zero* decisions gives an unbiased estimate of out-of-sample risk.

<figure>
<svg viewBox="0 0 600 214" role="img" aria-label="The 30,000 images as one bar split in proportion into Train 20,996, Val 4,502 and locked Test 4,502. Train fits the weights, Normalization and tau; Val chooses when to stop, the hyperparameters and the model, and every such choice feeds back into the design; Test influences zero decisions and is opened once in Step 6, so its score is unbiased.">
  <defs><marker id="tvt3-arr" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#a85400"/></marker></defs>
  <text x="12" y="14" font-size="12" font-weight="700" fill="#1b202b">One frozen split of the 30,000 labelled images</text>
  <rect x="12" y="24" width="403.1" height="34" fill="#005ab5"/>
  <rect x="415.1" y="24" width="86.45" height="34" fill="#e69f00"/>
  <rect x="501.55" y="24" width="86.45" height="34" fill="#4a5568"/>
  <text x="213.5" y="45" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">Train · 20,996 (70%)</text>
  <text x="458.3" y="38" text-anchor="middle" font-size="11" font-weight="700" fill="#1b202b">Val</text>
  <text x="458.3" y="52" text-anchor="middle" font-size="11" font-weight="700" fill="#1b202b">4,502</text>
  <text x="544.8" y="38" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">🔒 Test</text>
  <text x="544.8" y="52" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">4,502</text>
  <line x1="213.5" y1="58" x2="130" y2="78" stroke="#005ab5" stroke-width="1.2"/>
  <line x1="458.3" y1="58" x2="340" y2="78" stroke="#a85400" stroke-width="1.2"/>
  <line x1="544.8" y1="58" x2="510" y2="78" stroke="#4a5568" stroke-width="1.2"/>
  <rect x="12" y="78" width="236" height="76" rx="7" fill="#eef5fc" stroke="#005ab5" stroke-width="1.4"/>
  <rect x="262" y="78" width="156" height="76" rx="7" fill="#fff6eb" stroke="#a85400" stroke-width="1.4"/>
  <rect x="432" y="78" width="156" height="76" rx="7" fill="#f0f2f5" stroke="#4a5568" stroke-width="1.4"/>
  <g font-size="11" fill="#1b202b">
    <text x="24" y="96" font-weight="700" font-size="12" fill="#005ab5">Train fits</text>
    <text x="24" y="113">the weights θ</text>
    <text x="24" y="129">Normalization (μ, σ)</text>
    <text x="24" y="145">the threshold τ = 2.7595</text>
    <text x="274" y="96" font-weight="700" font-size="12" fill="#a85400">Val chooses</text>
    <text x="274" y="113">when to stop</text>
    <text x="274" y="129">the hyperparameters</text>
    <text x="274" y="145">the model (Steps 3–5)</text>
    <text x="444" y="96" font-weight="700" font-size="12" fill="#4a5568">🔒 Test, once</text>
    <text x="444" y="113">zero decisions</text>
    <text x="444" y="129">opened in Step 6</text>
    <text x="444" y="145">stands in for the grader</text>
  </g>
  <path d="M340,154 C340,192 130,192 130,160" fill="none" stroke="#a85400" stroke-width="1.6" stroke-dasharray="5,3" marker-end="url(#tvt3-arr)"/>
  <text x="235" y="206" text-anchor="middle" font-size="11" font-weight="700" fill="#a85400">each choice made on Val tunes the design a little to Val</text>
  <text x="510" y="174" text-anchor="middle" font-size="11" font-weight="700" fill="#4a5568">influenced no decision</text>
  <text x="510" y="190" text-anchor="middle" font-size="11" font-weight="700" fill="#4a5568">⇒ unbiased estimate</text>
</svg>
<figcaption>Each split owns strictly separate responsibilities so generalisation error is measured honestly. Bar widths are to scale; the dashed arrow is the slow leak of Val information into the design that the locked Test split never sees.</figcaption>
</figure>

## 4. Schematic

Think of two nested optimisation loops: the **inner loop** tunes millions of weights $\theta$ on Train; the **outer loop** tunes discrete design choices $\lambda$ (architecture, regularisation) on Val; Test sits completely outside both loops.

<figure>
<svg viewBox="0 0 600 208" role="img" aria-label="Nested loops: the inner loop on Train finds theta star of lambda by minimising the training loss; the outer loop on Val scores each design lambda and keeps the best, lambda star; a firewall separates both loops from the locked Test split, which scores the final model f star once in Step 6">
  <defs><marker id="tvt4-arr" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#4a5263"/></marker></defs>
  <rect x="10" y="26" width="394" height="174" rx="12" fill="#fff6eb" stroke="#a85400" stroke-width="1.4"/>
  <text x="24" y="46" font-size="12" font-weight="700" fill="#a85400">Outer loop on Val: choose the design λ</text>
  <rect x="26" y="60" width="196" height="108" rx="10" fill="#eef5fc" stroke="#005ab5" stroke-width="1.4"/>
  <g font-size="11" fill="#1b202b">
    <text x="38" y="80" font-size="12" font-weight="700" fill="#005ab5">Inner loop on Train</text>
    <text x="38" y="101">θ<tspan baseline-shift="super" font-size="75%">*</tspan>(λ) = argmin<tspan baseline-shift="sub" font-size="75%">θ</tspan> L<tspan baseline-shift="sub" font-size="75%">train</tspan>(θ; λ)</text>
    <text x="38" y="121">gradient steps on</text>
    <text x="38" y="137">20,996 images</text>
  </g>
  <path d="M196,128 a14,14 0 1 1 -10,24" fill="none" stroke="#005ab5" stroke-width="1.6" marker-end="url(#tvt4-arr)"/>
  <rect x="250" y="60" width="142" height="108" rx="10" fill="#fff" stroke="#a85400" stroke-width="1.4"/>
  <g font-size="11" fill="#1b202b">
    <text x="260" y="80" font-size="12" font-weight="700" fill="#a85400">Score on Val</text>
    <text x="260" y="101">Acc<tspan baseline-shift="sub" font-size="75%">val</tspan>(λ), 4,502 images</text>
    <text x="260" y="125">keep the best:</text>
    <text x="260" y="143">λ<tspan baseline-shift="super" font-size="75%">*</tspan> = argmax<tspan baseline-shift="sub" font-size="75%">λ</tspan> Acc<tspan baseline-shift="sub" font-size="75%">val</tspan>(λ)</text>
  </g>
  <line x1="222" y1="96" x2="248" y2="96" stroke="#4a5263" stroke-width="1.4" marker-end="url(#tvt4-arr)"/>
  <path d="M321,168 V180 H124 V171" fill="none" stroke="#4a5263" stroke-width="1.4" marker-end="url(#tvt4-arr)"/>
  <text x="222" y="194" text-anchor="middle" font-size="11" fill="#4a5263">try the next λ</text>
  <line x1="420" y1="20" x2="420" y2="204" stroke="#c8102e" stroke-width="2.5" stroke-dasharray="5,3"/>
  <text x="420" y="13" text-anchor="middle" font-size="11" font-weight="700" fill="#c8102e">firewall</text>
  <line x1="404" y1="114" x2="434" y2="114" stroke="#4a5263" stroke-width="1.6" marker-end="url(#tvt4-arr)"/>
  <rect x="436" y="60" width="154" height="108" rx="10" fill="#f0f2f5" stroke="#4a5568" stroke-width="1.4"/>
  <g font-size="11" fill="#1b202b" text-anchor="middle">
    <text x="513" y="82" font-size="12" font-weight="700" fill="#4a5568">🔒 Test, Step 6</text>
    <text x="513" y="104">the final model f<tspan baseline-shift="super" font-size="75%">*</tspan></text>
    <text x="513" y="122">scored exactly once:</text>
    <text x="513" y="144" font-weight="700">Acc<tspan baseline-shift="sub" font-size="75%">test</tspan>(f<tspan baseline-shift="super" font-size="75%">*</tspan>)</text>
  </g>
</svg>
<figcaption>The inner loop fits the weights for one design; the outer loop compares designs on Val and keeps the best. Only the final model crosses the firewall, once, so the Test score has not been optimised against.</figcaption>
</figure>

## 5. Formal definition

Let $\mathcal{D}$ be the unknown data-generating distribution over image–label pairs $(X, Y)$ and $\ell(f(x), y) = \mathbb{1}[f(x) \ne y]$ be the $0\text{–}1$ classification error of model $f$:

- **True (generalisation) error:** $R(f) = \mathbb{E}_{(X, Y) \sim \mathcal{D}}[\ell(f(X), Y)]$.
- **Empirical error on a finite split $S$:** $\hat{R}_S(f) = \frac{1}{|S|}\sum_{(x, y) \in S} \ell(f(x), y)$.
- **Generalisation gap (logged in Tier 3):** $\Delta_{\text{gen}} = \text{Acc}_{\text{train}}(f) - \text{Acc}_{\text{val}}(f)$.
- **Unbiasedness on Test:** For a single frozen model $f^*$ chosen *independent* of $S_{\text{test}}$, $\mathbb{E}[\hat{R}_{\text{test}}(f^*)] = R(f^*)$.

## 6. Why maximising over $M$ models biases validation upward

1. Suppose you try $M$ candidate models $f_1, \dots, f_M$ that all have the *exact same* true accuracy $p$, and pick the validation winner $f^* = \arg\max_m \widehat{\text{Acc}}_{\text{val}}(f_m)$.
2. By Jensen's inequality (since $\max$ is convex), the expectation of the maximum is $\ge$ the maximum of the expectations — and strictly greater here because the validation accuracies are non-degenerate:
   $$\mathbb{E}\!\left[\max_{m=1..M} \widehat{\text{Acc}}_{\text{val}}(f_m)\right] \ge \max_{m=1..M} \mathbb{E}\!\left[\widehat{\text{Acc}}_{\text{val}}(f_m)\right] = p \quad (\text{strict here}).$$
3. Even if all $M$ candidates are equally good, picking the winner on validation creates **selection bias** — which grows with $M$ and is why Step 6 evaluates the frozen winner once on untouched Test.

## 7. Worked example (exact Project 1 split geometry)

Our $N = 30{,}000$ spectra are partitioned via per-stratum integer counts $n_{\text{test}} = n_{\text{val}} = \lfloor(15m + 50)/100\rfloor$ across 18 strata (`artifacts/split.json`):
- $|S_{\text{train}}| = 20{,}996$ ($69.99\%$), $|S_{\text{val}}| = 4{,}502$ ($15.01\%$), $|S_{\text{test}}| = 4{,}502$ ($15.01\%$).
- $S_{\text{train}} \cap S_{\text{val}} = S_{\text{train}} \cap S_{\text{test}} = S_{\text{val}} \cap S_{\text{test}} = \emptyset$, and $S_{\text{train}} \cup S_{\text{val}} \cup S_{\text{test}} = \{0, \dots, 29{,}999\}$.

## 8. Runnable Python code

<p class="code-what"><strong>What this code shows:</strong> picking the best of 20 equally good models on validation overstates their true accuracy.</p>

```python
import numpy as np

# Illustrative selection bias: best of M=20 equal models (true p=0.85, n=4500)
rng = np.random.default_rng(3007)
draws = rng.binomial(4500, 0.85, size=(1000, 20)) / 4500
best_val = draws.max(axis=1).mean()
print(f"True p=85.00%, mean best-of-20 val={best_val*100:.2f}% (bias=+{(best_val-0.85)*100:.2f} pp)")
# True p=85.00%, mean best-of-20 val=85.98% (bias=+0.98 pp)
```

## 9. Common misconceptions

- **"We only need train and test (two splits)."** Without a separate validation set, you either tune on test (destroying unbiasedness) or never tune hyperparameters at all.
- **"Hold-out is always worse than 5-fold cross-validation."** At $N = 30{,}000$ ("plenty of data"; [Chollet & Watson, 2025, ch. 5](../references.html#ref-chollet2025)), a 4,502-image validation split already achieves $\pm 1\text{ pp}$ precision while running $5\times$ faster than 5-fold CV; we reserve $K$-fold cross-validation on train + val ($K$ not fixed) only if two finalists tie and neither is both smaller and faster.

## 10. Exercises

<details>
<summary>Exercise 1: Why does Step 6 keep "whether to retrain on train + val" as an open decision rather than automatically doing it?</summary>

Retraining on `train + val` adds 21% more training data ($25{,}498$ vs $20{,}996$), which can boost accuracy—but removes the validation early-stopping monitor, forcing a fixed epoch budget. We decide in Step 6 once we see our final learning curves.

</details>

<details>
<summary>Exercise 2: In our `02_split.ipynb` band table, why did we print per-class band counts for Train and Val, but band totals *only* for Test?</summary>

Printing per-class counts on Test reads test labels before Step 6. Keeping Test labels unread preserves strict separation.

</details>

## 11. Sources

[Chollet & Watson (2025, ch. 5–6)](../references.html#ref-chollet2025) · [Raschka (2018)](../references.html#ref-raschka2018) · [Kapoor & Narayanan (2023)](../references.html#ref-kapoor2023).
