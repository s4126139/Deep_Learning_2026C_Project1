---
title: Eta-Squared (η²)
topic: stats
step_link: step-1.html
step_label: Step 1
one_line: The fraction (0 to 1) of a numeric feature's total variance explained by class membership, used as our shortcut screen.
prereqs: probability-random-variables
plain: Eta-squared answers one question: how much of the spread in a simple number, such as an image's average brightness, is explained by the class the image belongs to? Zero means the class tells you nothing about that number; one means the class fixes it completely.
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

<figure class="stf">
<svg viewBox="0 0 600 262" font-size="11.5" fill="#4a5263" role="img" aria-label="Hand example: class A holds 1, 2, 3 with mean 2; class B holds 5, 6, 7 with mean 6; the grand mean is 4. Each value's path from the grand mean splits into a between-class step to its class mean, always 2 long, and a within-class step to the value, 0 or 1 long. Squaring and adding gives a between-class sum of squares of 24 and a within-class sum of 4, so eta-squared = 24/28 = 0.857. A second bar shows Step 1's largest screen, the 8 by 8 centre, at eta-squared 0.116.">
<text x="140" y="18" text-anchor="middle" font-weight="700" fill="#1b202b">class A</text>
<text x="340" y="18" text-anchor="middle" font-weight="700" fill="#1b202b">class B</text>
<line x1="40" y1="44" x2="440" y2="44" stroke="#8a94a6"/>
<g fill="#1b202b"><circle cx="90" cy="44" r="5"/><circle cx="140" cy="44" r="5"/><circle cx="190" cy="44" r="5"/></g>
<g fill="#fff" stroke="#1b202b" stroke-width="2"><circle cx="290" cy="44" r="4.5"/><circle cx="340" cy="44" r="4.5"/><circle cx="390" cy="44" r="4.5"/></g>
<g text-anchor="middle"><text x="40" y="34">0</text><text x="90" y="34">1</text><text x="140" y="34">2</text><text x="190" y="34">3</text><text x="240" y="34">4</text><text x="290" y="34">5</text><text x="340" y="34">6</text><text x="390" y="34">7</text><text x="440" y="34">8</text></g>
<path d="M140,52 V56 M140,76 V188 M340,52 V56 M340,76 V188" stroke="#8a94a6" stroke-dasharray="2,3"/>
<path d="M240,40 V56 M240,76 V188" stroke="#1b202b" stroke-width="1.2" stroke-dasharray="4,3"/>
<g font-size="13" fill="#1b202b" text-anchor="middle">
<text x="140" y="68"><tspan class="m">x̄</tspan><tspan baseline-shift="sub" font-size="75%" class="m">A</tspan> = 2</text>
<text x="240" y="68"><tspan class="m">x̄</tspan> = 4</text>
<text x="340" y="68"><tspan class="m">x̄</tspan><tspan baseline-shift="sub" font-size="75%" class="m">B</tspan> = 6</text>
</g>
<g stroke="#005ab5" stroke-width="4"><path d="M240,92 H140 M240,108 H140 M240,124 H140 M240,140 H340 M240,156 H340 M240,172 H340"/></g>
<g stroke="#e69f00" stroke-width="4"><path d="M140,97 H90 M140,129 H190 M340,145 H290 M340,177 H390"/></g>
<g fill="#1b202b"><circle cx="90" cy="94.5" r="3"/><circle cx="140" cy="110.5" r="3"/><circle cx="190" cy="126.5" r="3"/><circle cx="290" cy="142.5" r="3"/><circle cx="340" cy="158.5" r="3"/><circle cx="390" cy="174.5" r="3"/></g>
<g text-anchor="end" fill="#1b202b"><text x="30" y="99">1</text><text x="30" y="115">2</text><text x="30" y="131">3</text><text x="30" y="147">5</text><text x="30" y="163">6</text><text x="30" y="179">7</text></g>
<text x="30" y="82" text-anchor="end" font-size="13" fill="#1b202b"><tspan class="m">x</tspan><tspan baseline-shift="sub" font-size="75%" class="m">i</tspan></text>
<text x="490" y="82" text-anchor="middle" font-weight="700" fill="#005ab5">between²</text>
<text x="560" y="82" text-anchor="middle" font-weight="700" fill="#a85400">within²</text>
<g text-anchor="middle" fill="#005ab5"><text x="490" y="99">4</text><text x="490" y="115">4</text><text x="490" y="131">4</text><text x="490" y="147">4</text><text x="490" y="163">4</text><text x="490" y="179">4</text></g>
<g text-anchor="middle" fill="#a85400"><text x="560" y="99">1</text><text x="560" y="115">0</text><text x="560" y="131">1</text><text x="560" y="147">1</text><text x="560" y="163">0</text><text x="560" y="179">1</text></g>
<line x1="462" y1="186" x2="590" y2="186" stroke="#8a94a6"/>
<text x="490" y="202" text-anchor="middle" font-size="12.5" font-weight="700" fill="#005ab5"><tspan class="m">SS</tspan><tspan baseline-shift="sub" font-size="75%" class="m">B</tspan> = 24</text>
<text x="560" y="202" text-anchor="middle" font-size="12.5" font-weight="700" fill="#a85400"><tspan class="m">SS</tspan><tspan baseline-shift="sub" font-size="75%" class="m">W</tspan> = 4</text>
<rect x="40" y="210" width="342.9" height="18" fill="#005ab5"/>
<rect x="382.9" y="210" width="57.1" height="18" fill="#e69f00"/>
<text x="48" y="223" font-weight="700" fill="#fff">hand example: between 24 of total 28</text>
<text x="452" y="224" font-size="12.5" font-weight="700" fill="#1b202b"><tspan class="m">η</tspan>² = 24/28 = 0.857</text>
<rect x="40" y="236" width="46.4" height="18" fill="#005ab5"/>
<rect x="86.4" y="236" width="353.6" height="18" fill="#e69f00"/>
<text x="94" y="249" font-weight="700" fill="#1b202b">Step 1, 8 × 8 centre (largest of the five screens)</text>
<text x="452" y="250" font-size="12.5" font-weight="700" fill="#1b202b"><tspan class="m">η</tspan>² = 0.116</text>
</svg>
<figcaption>Each value's distance from the grand mean $\bar{x}$ splits into a between-class step (blue, to its class mean) and a within-class step (orange, to the value). Squared and summed, the steps give $SS_B = 24$ and $SS_W = 4$ in the hand example of Section 7, so $\eta^2 = 0.857$; Step 1's strongest summary statistic explains only $0.116$ of its variance.</figcaption>
</figure>

## 5. Formal definition

Suppose $n$ observations $x_i$ fall into $K$ classes $C_1, \dots, C_K$ of sizes $n_c$, with class means $\bar{x}_c = \frac{1}{n_c}\sum_{i \in C_c} x_i$ and overall grand mean $\bar{x} = \frac{1}{n}\sum_{i=1}^n x_i$.

- **Total, between-class, and within-class sums of squares:**
  $$\begin{aligned} SS_T &= \sum_{c=1}^{K} \sum_{i \in C_c} (x_i - \bar{x})^2, \\ SS_B &= \sum_{c=1}^{K} n_c (\bar{x}_c - \bar{x})^2, \\ SS_W &= \sum_{c=1}^{K} \sum_{i \in C_c} (x_i - \bar{x}_c)^2. \end{aligned}$$
- **Eta-squared ($\eta^2$):**
  $$\eta^2 = \frac{SS_B}{SS_T} = 1 - \frac{SS_W}{SS_T} \in [0, 1].$$

## 6. Step-by-step derivation of $SS_T = SS_B + SS_W$ {toc="Why the spread splits in two"}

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

<p class="code-what"><strong>What this code shows:</strong> the total, between-class and within-class sums of squares for six toy values in two classes, and the resulting eta-squared.</p>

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
