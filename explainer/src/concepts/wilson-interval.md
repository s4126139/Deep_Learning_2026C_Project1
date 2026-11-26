---
title: Wilson Confidence Interval
topic: stats
step_link: step-2.html
step_label: Step 2
one_line: Solving the quadratic score equation for a binomial proportion so the 95% CI stays accurate and inside [0%, 100%] even near 0 or 1.
prereqs: standard-error-ci
---

## 1. Why it matters here

In [Step 2](../step-2.html), we binned our $20{,}996$ training images into 20 quantile bins ($n \approx 1{,}050$ each) and defined the noise threshold $\tau = 2.7595$ as the lowest bin edge above which every bin's 95% confidence interval contains the $11.12\%$ chance rate. Because rates near $11\%$ are close to $0$ (and small bins could sit near $0\%$ or $100\%$), we used the **Wilson score interval** rather than the crude Wald interval.

## 2. Prerequisites

[Standard Error & Confidence Interval](standard-error-ci.html) · [Probability & Random Variables](probability-random-variables.html).

## 3. Concrete example

Suppose you check $n = 20$ images and find only $k = 1$ match ($\hat{p} = 5\%$). The naive Wald interval computes $0.05 \pm 1.96\sqrt{0.05 \times 0.95 / 20} = [-4.55\%, +14.55\%]$ — predicting an impossible *negative* probability! Worse, if $k = 0$, Wald gives $[0\%, 0\%]$ (zero width!). The Wilson interval pulls the centre slightly inward toward $50\%$ and stays strictly inside $[0\%, 100\%]$: $[0.89\%, 23.61\%]$.

<figure>
<svg viewBox="0 0 600 135" role="img" aria-label="Comparison of Wald interval spilling below 0 percent versus Wilson interval staying strictly inside 0 to 100 percent for k=1 of n=20">
  <rect x="64" y="18" width="90" height="80" fill="rgba(200,16,46,0.10)"/>
  <line x1="154" y1="18" x2="154" y2="98" stroke="#c8102e" stroke-dasharray="4,3" stroke-width="1.5"/>
  <text x="108" y="14" text-anchor="middle" font-size="10.5" font-weight="700" fill="#c8102e">Impossible &lt; 0%</text>

  <!-- Wald: -4.55% to +14.55% -->
  <text x="10" y="50" font-size="11.5" font-weight="700" fill="#a85400">Wald</text>
  <line x1="115" y1="45" x2="290" y2="45" stroke="#e69f00" stroke-width="7" stroke-linecap="round"/>
  <circle cx="201" cy="45" r="4.5" fill="#1b202b"/>
  <text x="302" y="49" font-size="11.5" fill="#a85400">[−4.55%, 14.55%] — illegal!</text>

  <!-- Wilson: +0.89% to +23.61% -->
  <text x="10" y="84" font-size="11.5" font-weight="700" fill="#005ab5">Wilson</text>
  <line x1="163" y1="80" x2="375" y2="80" stroke="#005ab5" stroke-width="7" stroke-linecap="round"/>
  <circle cx="201" cy="80" r="4.5" fill="#1b202b"/>
  <text x="387" y="84" font-size="11.5" fill="#005ab5">[0.89%, 23.61%] — valid!</text>

  <line x1="64" y1="98" x2="560" y2="98" stroke="#8a94a6"/>
  <text x="154" y="116" text-anchor="middle" font-size="11" fill="#4a5263">0%</text>
  <text x="201" y="116" text-anchor="middle" font-size="11" fill="#1b202b">5% (p̂)</text>
  <text x="342" y="116" text-anchor="middle" font-size="11" fill="#4a5263">20%</text>
</svg>
<figcaption>For $k = 1$ out of $n = 20$, Wald shoots into negative percentages while Wilson stays strictly inside $[0\%, 100\%]$.</figcaption>
</figure>

## 4. Schematic

Wald plugs $\hat{p}$ into the denominator *before* inverting the normal bound; Wilson keeps the unknown true $p$ inside $\sqrt{p(1 - p)/n}$ and solves the resulting quadratic inequality exactly.

<figure>
<svg viewBox="0 0 600 104" role="img" aria-label="Schematic contrasting Wald approximation with Wilson exact quadratic inversion">
  <rect x="12" y="16" width="272" height="72" rx="8" fill="#fff6eb" stroke="#a85400" stroke-width="1.4"/>
  <text x="148" y="40" text-anchor="middle" font-weight="700" font-size="12" fill="#a85400">Wald shortcut (plug in p̂ first)</text>
  <text x="148" y="64" text-anchor="middle" font-size="11.5" fill="#1b202b">|p̂ − p| ≤ z √(p̂(1−p̂)/n) → breaks at 0/1</text>

  <rect x="316" y="16" width="272" height="72" rx="8" fill="#eef5fc" stroke="#005ab5" stroke-width="1.6"/>
  <text x="452" y="40" text-anchor="middle" font-weight="700" font-size="12" fill="#005ab5">Wilson score (keep true p, solve quadratic)</text>
  <text x="452" y="64" text-anchor="middle" font-size="11.5" fill="#1b202b">|p̂ − p| ≤ z √(p(1−p)/n) → always ∈ [0, 1]</text>
</svg>
</figure>

## 5. Formal definition

Given $k$ successes in $n$ independent Bernoulli trials ($\hat{p} = k / n$) and critical value $z = z_{1 - \alpha/2}$ (for 95% confidence, $z \approx 1.959964$), the **Wilson score interval** is
$$\left[\,\tilde{p} - h,\; \tilde{p} + h\,\right]$$
where the shrunk centre $\tilde{p}$ and half-width $h$ are
$$\tilde{p} = \frac{\hat{p} + \dfrac{z^2}{2n}}{1 + \dfrac{z^2}{n}}, \qquad h = \frac{z}{1 + \dfrac{z^2}{n}}\sqrt{\frac{\hat{p}(1 - \hat{p})}{n} + \frac{z^2}{4n^2}}.$$

## 6. Step-by-step derivation

1. Start from the exact normal score condition using the **unknown true $p$** inside the standard error:
   $$\frac{|\hat{p} - p|}{\sqrt{p(1 - p)/n}} \le z.$$
2. Square both sides and clear the positive denominator:
   $$(\hat{p} - p)^2 \le \frac{z^2}{n}\,p(1 - p).$$
3. Expand both sides and collect terms in $p^2$, $p$, and constants:
   $$\left(1 + \frac{z^2}{n}\right)p^2 - \left(2\hat{p} + \frac{z^2}{n}\right)p + \hat{p}^2 \le 0.$$
4. Apply the quadratic formula $p = \frac{-B \pm \sqrt{B^2 - 4AC}}{2A}$ with $A = 1 + \frac{z^2}{n}$, $B = -\left(2\hat{p} + \frac{z^2}{n}\right)$, $C = \hat{p}^2$:
   $$B^2 - 4AC = 4\hat{p}^2 + \frac{4\hat{p}z^2}{n} + \frac{z^4}{n^2} - 4\hat{p}^2 - \frac{4\hat{p}^2 z^2}{n} = \frac{4z^2}{n}\!\left(\hat{p}(1 - \hat{p}) + \frac{z^2}{4n}\right).$$
5. Dividing $-B \pm \sqrt{B^2 - 4AC}$ by $2A$ immediately gives $\tilde{p} \pm h$ above! Notice $\tilde{p}$ is a weighted average of $\hat{p}$ (weight $n$) and $0.5$ (weight $z^2 \approx 3.84$) — adding roughly "2 successes and 2 failures" of shrinkage.

<details>
<summary>Go deeper: why the Wilson bounds can never leave $[0, 1]$</summary>

Evaluate the convex quadratic $Q(p) = (1 + z^2/n)p^2 - (2\hat{p} + z^2/n)p + \hat{p}^2$ at the two endpoints:
- $Q(0) = \hat{p}^2 \ge 0$,
- $Q(1) = 1 + \frac{z^2}{n} - 2\hat{p} - \frac{z^2}{n} + \hat{p}^2 = (1 - \hat{p})^2 \ge 0$.
Because $Q(p) \le 0$ between its two roots and $Q(0) \ge 0, Q(1) \ge 0$, both roots MUST lie inside $[0, 1]$ for every $\hat{p} \in [0, 1]$ and every $n \ge 1$.

</details>

## 7. Worked example (Project 1, Step 2 Bin 19)

In `notebooks/02_split.ipynb` (`artifacts/split.json`, Bin 19, `line_ratio > 2.7595`), out of $n = 1{,}050$ training images, $k = 127$ shared their within-train 1-NN's label:

1. Sample rate: $\hat{p} = 127 / 1{,}050 = 0.120952$ ($12.10\%$).
2. Compute $z^2 = 1.959964^2 = 3.841459$ and $1 + z^2 / n = 1 + 3.841459 / 1{,}050 = 1.003659$.
3. Centre: $\tilde{p} = \dfrac{0.120952 + 3.841459 / 2{,}100}{1.003659} = \dfrac{0.122782}{1.003659} = 0.122334$.
4. Half-width:
   $$\begin{aligned} h &= \frac{1.959964}{1.003659}\sqrt{\frac{0.120952 \times 0.879048}{1{,}050} + \frac{3.841459}{4 \times 1{,}050^2}} \\ &= 1.95282 \times 0.010106 = 0.019735. \end{aligned}$$
5. **95% Wilson CI:** $[0.122334 - 0.019735,\; 0.122334 + 0.019735] = \mathbf{[10.26\%,\; 14.21\%]}$.

Because training chance $\sum p_c^2 = 11.12\%$ sits inside $[10.26\%, 14.21\%]$, Bin 19 defines our conservative threshold $\tau = 2.7595$.

## 8. Try it: Wald vs Wilson Interval Explorer

<section class="widget-card" data-widget="wald-wilson">
  <div class="widget-head">
    <h3>Interactive Wald vs Wilson Explorer</h3>
    <button type="button" class="btn-reset">Reset</button>
  </div>
  <p class="predict-prompt"><b>Predict:</b> Click the <i>Boundary (0 / 25)</i> preset. What happens to the Wald interval width versus the Wilson interval?</p>
  <div class="widget-controls">
    <div class="control-group">
      <label for="ww-n"><span>Trials <code>n</code>:</span> <span data-ww-out="n">1,050</span></label>
      <input id="ww-n" type="range" min="5" max="1500" step="5" value="1050" data-ww="n">
    </div>
    <div class="control-group">
      <label for="ww-k"><span>Successes <code>k</code>:</span> <span data-ww-out="k">127</span></label>
      <input id="ww-k" type="range" min="0" max="1050" step="1" value="127" data-ww="k">
    </div>
  </div>
  <div class="widget-controls">
    <button type="button" class="btn" data-ww-preset="127,1050">Project Bin 19 (127 / 1,050)</button>
    <button type="button" class="btn" data-ww-preset="1,20">Small sample (1 / 20)</button>
    <button type="button" class="btn" data-ww-preset="0,25">Boundary (0 / 25)</button>
    <button type="button" class="btn" data-ww-preset="25,25">All hits (25 / 25)</button>
  </div>
  <canvas class="widget-canvas" width="820" height="175" role="img" aria-label="Comparison bars of Wald and Wilson 95 percent confidence intervals across minus 15 to 115 percent"></canvas>
  <div class="widget-readout" aria-live="polite"></div>
  <p class="takeaway"><b>Takeaway:</b> At large $n$ and moderate $p$ both agree closely, but near $0\%$ or $100\%$ Wald spills into illegal negative probabilities or collapses to zero width—Wilson never breaks.</p>
</section>

## 9. Runnable Python code

```python
import numpy as np
from scipy.stats import norm

k, n, z = 127, 1050, norm.ppf(0.975)
p = k / n
denom = 1 + z**2 / n
center = (p + z**2 / (2 * n)) / denom
half = z * np.sqrt(p * (1 - p) / n + z**2 / (4 * n**2)) / denom
print(f"Bin 19 Wilson 95% CI: [{(center-half)*100:.2f}%, {(center+half)*100:.2f}%]")
# Bin 19 Wilson 95% CI: [10.26%, 14.21%]
```

## 10. Common misconceptions

- **"Wilson is symmetric around $\hat{p}$."** No — it is symmetric around the slightly shrunk centre $\tilde{p}$, which makes it asymmetric around $\hat{p}$ near 0 or 1 (so it can never cross below 0 or above 1).
- **"You only need Wilson when $n < 30$."** Even at $n = 1{,}050$, using Wilson costs zero extra code and handles extreme proportions cleanly without edge-case bugs.

## 11. Exercises

<details>
<summary>Exercise 1: Compute the 95% Wilson upper bound when $k = 0$ out of $n = 25$ (zero observed errors).</summary>

With $\hat{p} = 0$, $\tilde{p} = \frac{z^2 / 50}{1 + z^2/25}$ and $h = \tilde{p}$, so the interval is $[0,\; \frac{z^2}{n + z^2}] = [0,\; \frac{3.8415}{28.8415}] = [0\%, 13.32\%]$. Notice how cleanly this replaces Wald's absurd $[0\%, 0\%]$!

</details>

<details>
<summary>Exercise 2: Why is Bin 18 ($k = 199, n = 1{,}050$, rate $18.95\%$) NOT above $\tau$?</summary>

Its 95% Wilson CI is $[16.70\%, 21.43\%]$, whose lower bound $16.70\%$ stays well above the $11.12\%$ chance line — proving Bin 18 still contains informative non-random labels.

</details>

## 12. Sources

Standard quadratic score derivation shown directly above; applied to Step 2's train-only threshold derivation in `notebooks/02_split.ipynb` (see [Step 2](../step-2.html)).
