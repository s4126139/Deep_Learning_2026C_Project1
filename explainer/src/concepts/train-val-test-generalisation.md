---
title: Train / Validation / Test & Generalisation
topic: data
step_link: step-2.html
step_label: Step 2
one_line: Separating weight fitting (train), design selection (validation), and one-shot grading simulation (test) to measure true generalisation.
prereqs: standard-error-ci
---

## 1. Why it matters here

We have $30{,}000$ labelled spectra and will be graded on a private `instructor_dataset.npz` we never see. In [Step 2](../step-2.html), we froze one 70/15/15 split (<span class="tag tag-train">Train 20,996</span> / <span class="tag tag-val">Val 4,502</span> / <span class="tag tag-test">🔒 Test 4,502</span>) following [Chollet & Watson (2025, ch. 5–6)](../references.html#ref-chollet2025) and [Raschka (2018)](../references.html#ref-raschka2018), keeping Test sealed until Step 6.

## 2. Prerequisites

[Standard Error & Confidence Interval](standard-error-ci.html).

## 3. Concrete example

Every decision you make based on validation scores — number of layers, dropout rate, learning rate, cleaning arm — leaks tiny bits of information about those $4{,}502$ validation images into your configuration. After 40 experiments, your chosen model fits validation slightly better than it will fit brand-new instructor images. Only a locked <span class="tag tag-test">🔒 Test</span> split that influenced *zero* decisions gives an unbiased estimate of out-of-sample risk.

<figure>
<svg viewBox="0 0 600 148" role="img" aria-label="Three-split firewall showing Train fitting weights, Validation choosing architecture and hyperparameters, and locked Test opened once in Step 6">
  <rect x="10" y="18" width="182" height="110" rx="8" fill="#eef5fc" stroke="#005ab5" stroke-width="1.6"/>
  <text x="101" y="42" text-anchor="middle" font-weight="700" font-size="13" fill="#005ab5">Train · 20,996 (70%)</text>
  <text x="101" y="66" text-anchor="middle" font-size="11.5" fill="#1b202b">Optimises weights θ</text>
  <text x="101" y="86" text-anchor="middle" font-size="11.5" fill="#1b202b">Adapts Normalization</text>
  <text x="101" y="106" text-anchor="middle" font-size="11.5" fill="#1b202b">Derives τ = 2.7595</text>

  <rect x="209" y="18" width="182" height="110" rx="8" fill="#fff6eb" stroke="#a85400" stroke-width="1.6"/>
  <text x="300" y="42" text-anchor="middle" font-weight="700" font-size="13" fill="#a85400">Val · 4,502 (15%)</text>
  <text x="300" y="66" text-anchor="middle" font-size="11.5" fill="#1b202b">Early stopping</text>
  <text x="300" y="86" text-anchor="middle" font-size="11.5" fill="#1b202b">Hyperparameter tuning</text>
  <text x="300" y="106" text-anchor="middle" font-size="11.5" fill="#1b202b">Model selection (Steps 3–5)</text>

  <rect x="408" y="18" width="182" height="110" rx="8" fill="#f0f2f5" stroke="#4a5568" stroke-width="1.6"/>
  <text x="499" y="42" text-anchor="middle" font-weight="700" font-size="13" fill="#4a5568">🔒 Test · 4,502 (15%)</text>
  <text x="499" y="66" text-anchor="middle" font-size="11.5" fill="#1b202b">ZERO tuning</text>
  <text x="499" y="86" text-anchor="middle" font-size="11.5" fill="#1b202b">Opened ONCE in Step 6</text>
  <text x="499" y="106" text-anchor="middle" font-size="11.5" fill="#1b202b">Stands in for grader</text>
</svg>
<figcaption>Each split owns strictly separate responsibilities so generalisation error is measured honestly.</figcaption>
</figure>

## 4. Schematic

Think of two nested optimisation loops: the **inner loop** tunes millions of weights $\theta$ on Train; the **outer loop** tunes discrete design choices $\lambda$ (architecture, regularisation) on Val; Test sits completely outside both loops.

<figure>
<svg viewBox="0 0 600 100" role="img" aria-label="Nested loop schematic: inner loop fits theta on train, outer loop selects lambda on val, firewall separates locked test">
  <rect x="10" y="16" width="166" height="68" rx="8" fill="#eef5fc" stroke="#005ab5"/>
  <text x="93" y="42" text-anchor="middle" font-weight="700" font-size="12" fill="#005ab5">Inner loop (Train)</text>
  <text x="93" y="64" text-anchor="middle" font-size="11" fill="#1b202b">θ* = argmin L_train(θ)</text>

  <line x1="176" y1="50" x2="210" y2="50" stroke="#4a5263" stroke-width="1.6"/>
  <rect x="214" y="16" width="176" height="68" rx="8" fill="#fff6eb" stroke="#a85400"/>
  <text x="302" y="42" text-anchor="middle" font-weight="700" font-size="12" fill="#a85400">Outer loop (Val)</text>
  <text x="302" y="64" text-anchor="middle" font-size="11" fill="#1b202b">λ* = argmax Acc_val(λ)</text>

  <line x1="406" y1="10" x2="406" y2="90" stroke="#c8102e" stroke-width="2.5" stroke-dasharray="5,3"/>
  <text x="406" y="10" text-anchor="middle" font-size="10.5" font-weight="700" fill="#c8102e">FIREWALL</text>

  <rect x="424" y="16" width="166" height="68" rx="8" fill="#f0f2f5" stroke="#4a5568"/>
  <text x="507" y="42" text-anchor="middle" font-weight="700" font-size="12" fill="#4a5568">One-shot (🔒 Test)</text>
  <text x="507" y="64" text-anchor="middle" font-size="11" fill="#1b202b">Unbiased risk estimate</text>
</svg>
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
- **"Hold-out is always worse than 5-fold cross-validation."** At $N = 30{,}000$ ("plenty of data"; [Chollet & Watson, 2025, ch. 5](../references.html#ref-chollet2025)), a 4,502-image validation split already achieves $\pm 1\text{ pp}$ precision while running $5\times$ faster than 5-fold CV; we reserve K-fold only for an unresolved final tie.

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
