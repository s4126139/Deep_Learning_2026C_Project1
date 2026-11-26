---
title: McNemar's Test
topic: stats
step_link: step-2.html
step_label: Step 2
one_line: Exact two-sided paired test comparing two classifiers on the exact same validation images using only their disagreements b and c.
prereqs: hypothesis-tests-p-values
---

## 1. Why it matters here

In [Step 2](../step-2.html), we chose **exact two-sided McNemar's test** ([Dietterich, 1998](../references.html#ref-dietterich1998)) for pairwise comparisons on our $4{,}502$-image validation split. Because individual 95% CIs are $\approx \pm 1\text{ pp}$ wide, comparing two models as if they were independent misses genuine paired improvements of $\sim 0.5\text{–}1.0\text{ pp}$.

## 2. Prerequisites

[Hypothesis Tests & p-Values](hypothesis-tests-p-values.html) · [Probability & Random Variables](probability-random-variables.html).

## 3. Concrete example (illustrative)

Evaluate two models on the exact same $4{,}502$ validation images and sort every image into a $2 \times 2$ contingency table:

| Illustrative ($n = 4{,}502$) | Model 2 Right | Model 2 Wrong |
|---|---:|---:|
| **Model 1 Right** | $a = 3{,}880$ (both right) | **$b = 46$** (only M1 right) |
| **Model 1 Wrong** | **$c = 68$** (only M2 right) | $d = 508$ (both wrong) |

Both models agree on $3{,}880 + 508 = 4{,}388$ images (the easy clean spectra and the impossible noisy streaks). Only the $m = b + c = 114$ disagreements carry information about which model is better.

## 4. Schematic

Throw away the ties ($a$ and $d$). Under the null hypothesis of equal error rates, every remaining disagreement is an independent fair coin flip deciding whether Model 1 or Model 2 wins that image.

<figure>
<svg viewBox="0 0 600 106" role="img" aria-label="Schematic: 2x2 table keeps only discordant cells b and c, tested against Binomial(b+c, 0.5) two-sided">
  <rect x="10" y="18" width="160" height="68" rx="8" fill="#f0f2f5" stroke="#4a5568"/>
  <text x="90" y="44" text-anchor="middle" font-weight="700" font-size="12" fill="#1b202b">n = 4,502 images</text>
  <text x="90" y="66" text-anchor="middle" font-size="11" fill="#4a5263">a, d ties cancel out</text>

  <line x1="170" y1="52" x2="206" y2="52" stroke="#4a5263" stroke-width="1.8"/>
  <rect x="210" y="18" width="174" height="68" rx="8" fill="#eef5fc" stroke="#005ab5"/>
  <text x="297" y="44" text-anchor="middle" font-weight="700" font-size="12" fill="#005ab5">Discordant m = b + c</text>
  <text x="297" y="66" text-anchor="middle" font-size="11" fill="#1b202b">Under H₀: b ~ Bin(m, 0.5)</text>

  <line x1="384" y1="52" x2="418" y2="52" stroke="#c8102e" stroke-width="1.8"/>
  <rect x="422" y="18" width="168" height="68" rx="8" fill="#fdf1f3" stroke="#c8102e"/>
  <text x="506" y="44" text-anchor="middle" font-weight="700" font-size="12" fill="#c8102e">Exact two-sided p</text>
  <text x="506" y="66" text-anchor="middle" font-size="11" fill="#1b202b">2 · P(X ≤ min(b, c))</text>
</svg>
</figure>

## 5. Formal definition

Let $b$ be the count of validation images classified correctly by Model 1 and wrongly by Model 2, and $c$ the reverse, with $m = b + c$ and $k = \min(b, c)$.

- **Null hypothesis $H_0$:** $P(\text{M1 right, M2 wrong}) = P(\text{M1 wrong, M2 right})$, equivalently $b \mid m \sim \operatorname{Binomial}(m, \tfrac{1}{2})$.
- **Exact two-sided McNemar $p$-value:**
  $$p = \min\!\left(1,\; 2 \sum_{i=0}^{k} \binom{m}{i} \left(\frac{1}{2}\right)^m \right).$$
- *(Asymptotic $\chi^2$ approximation, valid only for large $m$: $\chi^2_{\text{McN}} = \dfrac{(|b - c| - 1)^2}{b + c} \sim \chi^2_1$. We use the **exact** binomial sum because it is exact for every $m$.)*

## 6. Step-by-step derivation (and log-factorial stability)

1. Condition on the total number of disagreements $m = b + c$. Under $H_0$, each discordant image has probability $p_{10} / (p_{10} + p_{01}) = \frac{1}{2}$ of favouring Model 1.
2. Because the $\operatorname{Binomial}(m, \frac{1}{2})$ distribution is symmetric around $m/2$, the probability of landing at least as far from $m/2$ as $b$ in **either** direction is
   $$P(X \le k) + P(X \ge m - k) = 2 \sum_{i=0}^{k} \binom{m}{i} 2^{-m}, \qquad k = \min(b, c).$$
3. When $m > 170$, raw $m!$ overflows 64-bit floats (and both $\binom{m}{i}$ and $2^m$ grow huge), so we compute every term safely in log space using $\ln(n!) = \sum_{j=1}^n \ln j$ (or `math.lgamma(n + 1)`):
   $$\ln P(X = i) = \ln(m!) - \ln(i!) - \ln((m - i)!) - m \ln 2.$$

## 7. Worked example (illustrative pairs)

1. **$b = 46, c = 68$ ($m = 114, k = 46$, net gap $+22/4{,}502 = +0.49\text{ pp}$):**
   $$p = 2 \sum_{i=0}^{46} \binom{114}{i} 2^{-114} = 2 \times 0.024363 = \mathbf{0.0487} \approx 0.049.$$
   Just below $0.05$ — yet notice that shifting just 2 images to $b = 46, c = 66$ ($m = 112$) gives:
2. **$b = 46, c = 66$ ($m = 112, k = 46$):**
   $$p = 2 \sum_{i=0}^{46} \binom{112}{i} 2^{-112} = 2 \times 0.036045 = \mathbf{0.0721}.$$
   That fragility is exactly why our [Step 2](../step-2.html) protocol also requires **5 fixed seeds** for any gap under $\approx 1\text{ pp}$.

## 8. Try it: Exact Two-Sided McNemar Coin Demo

<section class="widget-card" data-widget="mcnemar-demo">
  <div class="widget-head">
    <h3>Interactive McNemar Coin Demo</h3>
    <button type="button" class="btn-reset">Reset</button>
  </div>
  <p class="predict-prompt"><b>Predict:</b> Move <code>c</code> from <code>68</code> down to <code>66</code> (keeping <code>b = 46</code>). Does the exact two-sided $p$-value stay below $0.05$?</p>
  <div class="widget-controls">
    <div class="control-group">
      <label for="mc-b-c"><span><code>b</code> (only Model 1 right):</span> <span data-mc-out="b">46</span></label>
      <input id="mc-b-c" type="range" min="0" max="150" step="1" value="46" data-mc="b">
    </div>
    <div class="control-group">
      <label for="mc-c-c"><span><code>c</code> (only Model 2 right):</span> <span data-mc-out="c">68</span></label>
      <input id="mc-c-c" type="range" min="0" max="150" step="1" value="68" data-mc="c">
    </div>
  </div>
  <canvas class="widget-canvas" width="820" height="225" role="img" aria-label="Exact binomial distribution for b plus c fair coin flips with both tails shaded red"></canvas>
  <div class="widget-readout" aria-live="polite"></div>
  <p class="takeaway"><b>Takeaway:</b> McNemar sums BOTH tails ($\le \min(b, c)$ and $\ge \max(b, c)$). It tests two specific checkpoints, not training randomness—so pair it with 5 seeds on close calls.</p>
</section>

## 9. Runnable Python code

```python
from scipy.stats import binomtest

for b, c in [(46, 68), (46, 66)]:
    p = binomtest(min(b, c), b + c, 0.5, alternative="two-sided").pvalue
    print(f"b={b}, c={c} -> exact two-sided McNemar p = {p:.4f}")
# b=46, c=68 -> exact two-sided McNemar p = 0.0487
# b=46, c=66 -> exact two-sided McNemar p = 0.0721
```

## 10. Common misconceptions

- **"McNemar tests whether training Algorithm B beats Algorithm A on new training runs."** No ([Dietterich, 1998](../references.html#ref-dietterich1998)) — it compares two *already-trained* classifiers on a fixed validation set. It does not capture random seed variance across retrains.
- **"For $b = 46, c = 68$, $p = 0.0487$ is the probability of 68 or more heads."** False! That one-sided tail is $0.0244$; exact two-sided McNemar sums *both* tails ($\le 46$ or $\ge 68$), giving $0.0487$.

## 11. Exercises

<details>
<summary>Exercise 1: Compute the exact two-sided McNemar $p$-value by hand when $b = 1, c = 9$ ($m = 10$).</summary>

$$p = 2 \left[\binom{10}{0} + \binom{10}{1}\right] 2^{-10} = 2 \cdot \frac{1 + 10}{1024} = \frac{22}{1024} = 0.0215.$$

</details>

<details>
<summary>Exercise 2: Why can Model 2 beat Model 1 by only $+0.49\text{ pp}$ yet have $p = 0.0487$ when each model's individual 95% CI is $\pm 1.0\text{ pp}$?</summary>

Because the two models agree on $4{,}388 / 4{,}502 = 97.5\%$ of images! Paired comparison cancels out the shared image-to-image difficulty variance.

</details>

## 12. Sources

[Dietterich (1998)](../references.html#ref-dietterich1998) · [Raschka (2018)](../references.html#ref-raschka2018) · [Bouthillier et al. (2021)](../references.html#ref-bouthillier2021).
