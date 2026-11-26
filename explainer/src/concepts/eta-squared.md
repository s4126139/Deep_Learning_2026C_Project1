---
title: Eta-Squared (η²)
topic: stats
step_link: step-1.html
step_label: Step 1
one_line: The fraction (0 to 1) of a numeric feature's total variance explained by class membership, used as our shortcut screen.
prereqs: probability-random-variables
---

## 1. Why it matters here

In [Step 1](../step-1.html), we screened five simple image summaries (overall mean, std, 2-px border, $8 \times 8$ centre, outer ring $r > 12$) to check whether a model could cheat via a trivial brightness or border cue ([Geirhos et al., 2020](../references.html#ref-geirhos2020); [Chollet & Watson, 2025, §6.3](../references.html#ref-chollet2025)). Every summary gave $\eta^2 \le 0.116$, ruling out any obvious single-feature shortcut.

## 2. Prerequisites

[Probability & Random Variables](probability-random-variables.html).

## 3. Concrete example

Look at the boxplot of five per-image statistics across our nine classes in `01_eda.ipynb`. If class `a` were always bright ($0.8$) and class `e` always dark ($0.1$), almost all variation in brightness would sit *between* class means ($\eta^2 \approx 0.95$). Instead, the nine class boxes sit nearly on top of one another — most variation lies *within* each class ($\eta^2 \le 0.116$).

<figure>
<img src="../../artifacts/figures/eda_class_statistics.png" alt="Box plots of five summary statistics across all nine classes showing heavy overlap and eta-squared at most 0.116">
<figcaption>Step 1 shortcut screen: all five summary statistics overlap heavily across classes, giving $\eta^2 \in [0.013, 0.116]$.</figcaption>
</figure>

## 4. Schematic

Every image's deviation from the grand mean splits cleanly into two perpendicular pieces: its class mean's shift from the grand mean (**between-class** $SS_B$) plus its own wobble around its class mean (**within-class** $SS_W$).

<figure>
<svg viewBox="0 0 600 112" role="img" aria-label="Variance decomposition bar showing Total SS_T equals Between-class SS_B plus Within-class SS_W, with eta-squared equal to SS_B over SS_T">
  <rect x="20" y="18" width="560" height="32" rx="6" fill="#f0f2f5" stroke="#4a5568" stroke-width="1.4"/>
  <text x="300" y="39" text-anchor="middle" font-weight="700" font-size="12.5" fill="#1b202b">Total sum of squares SS_T = Σ (xᵢ − x̄)²</text>

  <rect x="20" y="64" width="90" height="32" rx="6" fill="#eef5fc" stroke="#005ab5" stroke-width="1.6"/>
  <text x="65" y="85" text-anchor="middle" font-weight="700" font-size="11.5" fill="#005ab5">SS_B (≤11.6%)</text>

  <rect x="116" y="64" width="464" height="32" rx="6" fill="#fff6eb" stroke="#a85400" stroke-width="1.4"/>
  <text x="348" y="85" text-anchor="middle" font-weight="700" font-size="11.5" fill="#a85400">SS_W: within-class spread (≥88.4%)</text>
</svg>
</figure>

## 5. Formal definition

Suppose $n$ observations $x_i$ fall into $K$ classes $C_1, \dots, C_K$ of sizes $n_c$, with class means $\bar{x}_c = \frac{1}{n_c}\sum_{i \in C_c} x_i$ and overall grand mean $\bar{x} = \frac{1}{n}\sum_{i=1}^n x_i$.

- **Total, between-class, and within-class sums of squares:**
  $$\begin{aligned} SS_T &= \sum_{c=1}^{K} \sum_{i \in C_c} (x_i - \bar{x})^2, \\ SS_B &= \sum_{c=1}^{K} n_c (\bar{x}_c - \bar{x})^2, \\ SS_W &= \sum_{c=1}^{K} \sum_{i \in C_c} (x_i - \bar{x}_c)^2. \end{aligned}$$
- **Eta-squared ($\eta^2$):**
  $$\eta^2 = \frac{SS_B}{SS_T} = 1 - \frac{SS_W}{SS_T} \in [0, 1].$$

## 6. Step-by-step derivation of $SS_T = SS_B + SS_W$

1. Rewrite each deviation by adding and subtracting its class mean $\bar{x}_c$:
   $$x_i - \bar{x} = (x_i - \bar{x}_c) + (\bar{x}_c - \bar{x}).$$
2. Square both sides and sum over every observation $i \in C_c$ and every class $c = 1, \dots, K$:
   $$\begin{aligned} SS_T &= \sum_{c=1}^{K}\sum_{i \in C_c}(x_i - \bar{x}_c)^2 + \sum_{c=1}^{K}\sum_{i \in C_c}(\bar{x}_c - \bar{x})^2 \\ &\quad + 2\sum_{c=1}^{K}(\bar{x}_c - \bar{x})\underbrace{\sum_{i \in C_c}(x_i - \bar{x}_c)}_{=\,0}. \end{aligned}$$
3. Inside every class $c$, deviations from the class mean sum to zero ($\sum_{i \in C_c}(x_i - \bar{x}_c) = 0$), so the entire cross-term vanishes identically!
4. The first sum is $SS_W$ and the second sum repeats $(\bar{x}_c - \bar{x})^2$ exactly $n_c$ times, giving $SS_B$. Thus $SS_T = SS_B + SS_W$, which guarantees $0 \le \eta^2 = SS_B / SS_T \le 1$.

## 7. Worked example (hand calculation + Project 1 numbers)

**Illustrative hand check (2 classes, 3 values each):** Class A = $\{1, 2, 3\}$ ($\bar{x}_A = 2$), Class B = $\{5, 6, 7\}$ ($\bar{x}_B = 6$), grand mean $\bar{x} = 4$.
- $SS_B = 3(2 - 4)^2 + 3(6 - 4)^2 = 12 + 12 = 24$.
- $SS_W = [(-1)^2 + 0^2 + 1^2] + [(-1)^2 + 0^2 + 1^2] = 2 + 2 = 4$.
- $SS_T = 24 + 4 = 28 \implies \eta^2 = 24 / 28 = \mathbf{0.8571}$ ($85.71\%$ explained — strong shortcut!).

**Our real Step 1 dataset (`report/report.ipynb`, Section 2.3):**

| Statistic | Mean | Std | 2-px border | $8 \times 8$ centre | Outer ring ($r > 12$) |
|---|---:|---:|---:|---:|---:|
| **$\eta^2$** | `0.037` | `0.083` | `0.013` | `0.116` | `0.022` |

Because every $\eta^2 \le 0.116$, no single global summary explains even 12% of the variance.

## 8. Runnable Python code

```python
import numpy as np

x = np.array([1.0, 2.0, 3.0, 5.0, 6.0, 7.0])
y = np.array(["A", "A", "A", "B", "B", "B"])
grand = x.mean()
ss_t = np.sum((x - grand) ** 2)
ss_b = sum((y == c).sum() * (x[y == c].mean() - grand) ** 2 for c in np.unique(y))
ss_w = sum(np.sum((x[y == c] - x[y == c].mean()) ** 2) for c in np.unique(y))
print(f"SS_T={ss_t:.1f}, SS_B={ss_b:.1f}, SS_W={ss_w:.1f}, eta2={ss_b/ss_t:.4f}")
# SS_T=28.0, SS_B=24.0, SS_W=4.0, eta2=0.8571
```

## 9. Common misconceptions

- **"Low $\eta^2$ proves no shortcut exists at all."** False — $\eta^2$ checks one feature at a time. A subtle combination of statistics could still correlate with class, which is why Step 3 runs a multi-feature logistic regression shortcut check.
- **"$\eta^2$ assumes linear relationship with numeric class IDs."** No — classes are unordered categories (`a`–`h`, `k`), so permuting the letter labels leaves $\eta^2$ completely unchanged.

## 10. Exercises

<details>
<summary>Exercise 1: What is $\eta^2$ if every class has the exact same mean $\bar{x}_c = \bar{x}$?</summary>

Every term $n_c(\bar{x}_c - \bar{x})^2 = 0$, so $SS_B = 0$ and $\eta^2 = 0$.

</details>

<details>
<summary>Exercise 2: In Step 1, we reported that the central $16 \times 16$ box holds $67\%$ of between-class pixel variance. How does that relate to $SS_B$?</summary>

Note that this spatial concentration check is a different quantity from the five-statistic $\eta^2$ table above (which screens global image summaries one by one). Here, for each pixel $j \in \{1, \dots, 1{,}024\}$ we compute its own between-class sum of squares $SS_{B,j} = \sum_{c=1}^{K} n_c(\bar{x}_{c,j} - \bar{x}_j)^2$; summing $SS_{B,j}$ over the central $16 \times 16$ pixels gives $67\%$ of $\sum_{j=1}^{1{,}024} SS_{B,j}$.

</details>

## 11. Sources

[Geirhos et al. (2020)](../references.html#ref-geirhos2020) · [Chollet & Watson (2025, §6.3)](../references.html#ref-chollet2025).
