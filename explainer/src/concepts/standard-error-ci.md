---
title: Standard Error & Confidence Interval
topic: stats
step_link: step-2.html
step_label: Step 2
one_line: Quantifying how much a validation accuracy score wobbles on a finite split of size n, shrinking only as 1/√n.
prereqs: probability-random-variables
---

## 1. Why it matters here

In [Step 2](../step-2.html), we had to choose between 80/10/10 (`3,000` val), **70/15/15 (`4,500` val, chosen)**, and 60/20/20 (`6,000` val). Standard error and the 95% confidence interval showed us that 15% keeps uncertainty near $\pm 1\text{ pp}$ while saving $3{,}000$ training images compared with 20%.

## 2. Prerequisites

[Probability & Random Variables](probability-random-variables.html).

## 3. Concrete example

Imagine a classifier whose true accuracy on an infinite stream of spectra is $p = 85\%$. If you evaluate it on one finite validation split of $n = 4{,}500$ images, random sampling luck might give $84.4\%$ on one draw and $85.7\%$ on another. The **standard error (SE)** is the typical size of that wobble ($0.53\text{ pp}$), and roughly $95\%$ of draws land within $\pm 1.96 \times \text{SE} = \pm 1.04\text{ pp}$.

<figure>
<svg viewBox="0 0 600 135" role="img" aria-label="Number line showing 85 percent accuracy with 1 SE error bar plus/minus 0.53 pp and 95 percent CI plus/minus 1.04 pp">
  <line x1="40" y1="74" x2="560" y2="74" stroke="#8a94a6" stroke-width="1.5"/>
  <!-- 95% CI span -->
  <line x1="150" y1="74" x2="450" y2="74" stroke="#005ab5" stroke-width="7" stroke-linecap="round"/>
  <!-- 1 SE span -->
  <line x1="224" y1="74" x2="376" y2="74" stroke="#a85400" stroke-width="11" stroke-linecap="round"/>
  <circle cx="300" cy="74" r="6" fill="#1b202b"/>
  <text x="300" y="34" text-anchor="middle" font-weight="700" font-size="12.5" fill="#1b202b">p̂ = 85.00% (n = 4,500)</text>
  <text x="300" y="54" text-anchor="middle" font-size="11.5" font-weight="700" fill="#a85400">±1 SE = ±0.53 pp</text>
  <text x="150" y="106" text-anchor="middle" font-size="11.5" font-weight="700" fill="#005ab5">83.96%</text>
  <text x="300" y="106" text-anchor="middle" font-size="11.5" fill="#4a5263">95% CI = ±1.04 pp</text>
  <text x="450" y="106" text-anchor="middle" font-size="11.5" font-weight="700" fill="#005ab5">86.04%</text>
</svg>
<figcaption>At $n = 4{,}500$ and $p = 0.85$, one standard error is $0.53\text{ pp}$ and the 95% confidence interval spans $\pm 1.04\text{ pp}$.</figcaption>
</figure>

## 4. Schematic

Every doubling of accuracy precision (cutting the error bar in half) requires **four times** as many images because uncertainty scales with $1/\sqrt{n}$.

<figure>
<svg viewBox="0 0 580 100" role="img" aria-label="Schematic showing sample size n multiplying by 4 to cut standard error by 2">
  <rect x="16" y="18" width="146" height="64" rx="8" fill="#eef5fc" stroke="#005ab5" stroke-width="1.4"/>
  <text x="89" y="45" text-anchor="middle" font-weight="700" font-size="12" fill="#005ab5">n = 1,000</text>
  <text x="89" y="66" text-anchor="middle" font-size="11" fill="#4a5263">95% CI ≈ ±2.21 pp</text>

  <line x1="162" y1="50" x2="208" y2="50" stroke="#4a5263" stroke-width="1.8"/>
  <text x="185" y="40" text-anchor="middle" font-size="10.5" fill="#4a5263">n × 4</text>

  <rect x="212" y="18" width="152" height="64" rx="8" fill="#fff6eb" stroke="#a85400" stroke-width="1.4"/>
  <text x="288" y="45" text-anchor="middle" font-weight="700" font-size="12" fill="#a85400">n = 4,000</text>
  <text x="288" y="66" text-anchor="middle" font-size="11" fill="#4a5263">95% CI ≈ ±1.11 pp (÷2)</text>

  <line x1="364" y1="50" x2="410" y2="50" stroke="#4a5263" stroke-width="1.8"/>
  <text x="387" y="40" text-anchor="middle" font-size="10.5" fill="#4a5263">n × 4</text>

  <rect x="414" y="18" width="152" height="64" rx="8" fill="#eef7f1" stroke="#1e6b43" stroke-width="1.4"/>
  <text x="490" y="45" text-anchor="middle" font-weight="700" font-size="12" fill="#1e6b43">n = 16,000</text>
  <text x="490" y="66" text-anchor="middle" font-size="11" fill="#4a5263">95% CI ≈ ±0.55 pp (÷2)</text>
</svg>
</figure>

## 5. Formal definition

Let $\hat{p} = K / n$ be the sample accuracy over $n$ independent test/validation examples with true accuracy $p \in (0, 1)$.

- **Standard error of $\hat{p}$:**
  $$\operatorname{SE}(\hat{p}) = \sqrt{\frac{p(1 - p)}{n}}, \qquad \widehat{\operatorname{SE}} = \sqrt{\frac{\hat{p}(1 - \hat{p})}{n}}.$$
- **Normal (Wald) $(1 - \alpha)$ confidence interval:**
  $$\hat{p} \pm z_{1 - \alpha/2}\,\widehat{\operatorname{SE}} = \hat{p} \pm z_{1 - \alpha/2}\sqrt{\frac{\hat{p}(1 - \hat{p})}{n}},$$
  where $z_{0.975} \approx 1.9600$ is the 97.5th percentile of the standard normal distribution $\mathcal{N}(0, 1)$ for a 95% confidence level ($\alpha = 0.05$).

## 6. Step-by-step derivation

1. From [Probability & Random Variables](probability-random-variables.html), $\mathbb{E}[\hat{p}] = p$ and $\operatorname{Var}(\hat{p}) = p(1 - p)/n$.
2. Taking the square root gives the standard deviation of the estimator $\hat{p}$ — called its **standard error**: $\operatorname{SE}(\hat{p}) = \sqrt{p(1 - p)/n}$.
3. By the **Central Limit Theorem**, for large $n$ and $p$ away from $0$ or $1$, the standardised score $Z = (\hat{p} - p)/\operatorname{SE}(\hat{p})$ approaches $\mathcal{N}(0, 1)$.
4. Since $P(-1.96 \le Z \le 1.96) \approx 0.95$, rearrange the inequality to isolate $p$:
   $$-1.96\,\operatorname{SE} \le \hat{p} - p \le 1.96\,\operatorname{SE} \iff \hat{p} - 1.96\,\operatorname{SE} \le p \le \hat{p} + 1.96\,\operatorname{SE}.$$
5. Plugging $\hat{p}$ into $\operatorname{SE}$ yields the Wald 95% CI (for small $n$ or extreme $p$, use the [Wilson interval](wilson-interval.html) instead).

## 7. Worked example (Step 2 split-size decision table)

Using $z = 1.95996$ across our three candidate split sizes from [Step 2](../step-2.html) (`report/report.ipynb`, Section 3.1):

| Split | Train $n$ | Val / Test $n$ | $\text{SE}$ ($p=0.85$) | 95% CI ($p=0.85$) | 95% CI ($p=0.90$) |
|---|---:|---:|---:|---:|---:|
| 80 / 10 / 10 | 24,000 | 3,000 | $0.65\text{ pp}$ | $\pm 1.28\text{ pp}$ | $\pm 1.07\text{ pp}$ |
| **70 / 15 / 15 (chosen)** | **21,000** | **4,500** | **$0.53\text{ pp}$** | **$\pm 1.04\text{ pp}$** | **$\pm 0.88\text{ pp}$** |
| 60 / 20 / 20 | 18,000 | 6,000 | $0.46\text{ pp}$ | $\pm 0.90\text{ pp}$ | $\pm 0.76\text{ pp}$ |

Check the chosen row by hand at $n = 4{,}500, p = 0.85$:
$$\operatorname{SE} = \sqrt{\frac{0.85 \times 0.15}{4{,}500}} = \sqrt{2.8333 \times 10^{-5}} = 0.005323, \quad 1.96 \times 0.5323\text{ pp} = \mathbf{1.04\text{ pp}}.$$
Moving from 15% to 20% buys only $1.04 - 0.90 = 0.14\text{ pp}$ at a cost of $3{,}000$ training images!

## 8. Try it: Sampling Simulator ($1/\sqrt{n}$ law)

<section class="widget-card" data-widget="sampling-sim">
  <div class="widget-head">
    <h3>Interactive Sampling Simulator</h3>
    <div>
      <button type="button" class="btn" data-action="resample">Draw 200 fresh samples</button>
      <button type="button" class="btn-reset">Reset</button>
    </div>
  </div>
  <p class="predict-prompt"><b>Predict:</b> Drag <code>n</code> from <code>1,000</code> up to <code>4,000</code> (4× larger). By roughly what factor does the histogram width shrink?</p>
  <div class="widget-controls">
    <div class="control-group">
      <label for="samp-n"><span>Sample size <code>n</code>:</span> <span data-samp-out="n">4,500</span></label>
      <input id="samp-n" type="range" min="100" max="10000" step="100" value="4500" data-samp="n">
    </div>
    <div class="control-group">
      <label for="samp-p"><span>True accuracy <code>p</code>:</span> <span data-samp-out="p">85%</span></label>
      <input id="samp-p" type="range" min="50" max="95" step="1" value="85" data-samp="p">
    </div>
  </div>
  <canvas class="widget-canvas" width="820" height="235" role="img" aria-label="Left: histogram of 200 simulated sample accuracies around true p. Right: theoretical SE curve decaying as 1 over square root of n"></canvas>
  <div class="widget-readout" aria-live="polite"></div>
  <p class="takeaway"><b>Takeaway:</b> Uncertainty shrinks as $1/\sqrt{n}$: 4× more validation images cuts the spread in half, which creates diminishing returns beyond $n = 4{,}500$.</p>
</section>

## 9. Runnable Python code

```python
import numpy as np
from scipy.stats import norm

z = norm.ppf(0.975)
for n in (3000, 4500, 6000):
    ci85 = z * np.sqrt(0.85 * 0.15 / n) * 100
    ci90 = z * np.sqrt(0.90 * 0.10 / n) * 100
    print(f"n={n:4d}: 95% CI @ 85% = ±{ci85:.2f} pp, @ 90% = ±{ci90:.2f} pp")
# n=3000: ±1.28 pp / ±1.07 pp; n=4500: ±1.04 pp / ±0.88 pp; n=6000: ±0.90 pp / ±0.76 pp
```

## 10. Common misconceptions

- **"A 95% CI $[83.96\%, 86.04\%]$ means there is a 95% probability the true accuracy $p$ lies inside this specific interval."** Wrong! The true $p$ is a fixed number (either inside or outside). The 95% refers to the *procedure*: if you drew many fresh 4,500-image validation sets, 95% of the resulting intervals would trap $p$.
- **"If two models' 95% CIs overlap, their accuracies cannot differ significantly."** False when both models are scored on the *same* 4,502 images — use paired [McNemar's test](mcnemar-test.html).

## 11. Exercises

<details>
<summary>Exercise 1: How many validation images are needed for a 95% CI half-width of $\pm 0.50\text{ pp}$ at $p = 0.90$?</summary>

Solve $1.96 \sqrt{0.90 \times 0.10 / n} = 0.005$:
$$n = \frac{1.96^2 \times 0.09}{0.005^2} = \frac{3.8416 \times 0.09}{0.000025} \approx 13{,}830\text{ images.}$$
Nearly half our entire 30,000-image dataset — illustrating the cost of pushing precision to $\pm 0.5\text{ pp}$ compared with $\pm 1\text{ pp}$ at $n = 4{,}500$.

</details>

<details>
<summary>Exercise 2: Why is the CI at $p = 0.90$ narrower than at $p = 0.85$ for the exact same $n$?</summary>

Because $p(1 - p)$ decreases as $p$ moves away from $0.5$: $0.90 \times 0.10 = 0.09 < 0.85 \times 0.15 = 0.1275$.

</details>

## 12. Sources

See [Raschka (2018)](../references.html#ref-raschka2018) for normal-approximation confidence intervals around hold-out classifier accuracy.
