---
title: Standard Error & Confidence Interval
topic: stats
step_link: step-2.html
step_label: Step 2
one_line: Quantifying how much a validation accuracy score wobbles on a finite split of size n, shrinking only as 1/√n.
prereqs: probability-random-variables
plain: An accuracy measured on a finite set of images wobbles: another set of the same size would give a slightly different number. The standard error measures that wobble, and a confidence interval turns it into a range of plausible true values. Bigger sets wobble less, but only slowly.
---

## 1. Why it matters here

In [Step 2](../step-2.html), we had to choose between 80/10/10 (`3,000` val), **70/15/15 (`4,500` val, chosen)**, and 60/20/20 (`6,000` val). Standard error and the 95% confidence interval showed us that 15% keeps uncertainty near $\pm 1\text{ pp}$ while saving $3{,}000$ training images compared with 20%.

## 2. Prerequisites

[Probability & Random Variables](probability-random-variables.html).

## 3. Concrete example

Imagine a classifier whose true accuracy on an infinite stream of spectra is $p = 85\%$. If you evaluate it on one finite validation split of $n = 4{,}500$ images, random sampling luck might give $84.4\%$ on one draw and $85.7\%$ on another. The **standard error (SE)** is the typical size of that wobble ($0.53\text{ pp}$), and roughly $95\%$ of draws land within $\pm 1.96 \times \text{SE} = \pm 1.04\text{ pp}$.

<figure class="stf">
<svg viewBox="0 0 600 222" font-size="11.5" fill="#4a5263" role="img" aria-label="Bell curve of the accuracy one 4,500-image split would show when the true accuracy is 85%. The central band of plus or minus one standard error, 0.53 percentage points, is darker; 95% of splits land between 83.96% and 86.04%. Two example splits at 84.4% and 85.7% are marked.">
<path d="M174.8,150 L174.8,135.3 L185.2,130.1 L195.7,123.7 L206.1,116.1 L216.5,107.4 L227.0,98.0 L237.4,88.1 L247.8,78.4 L258.3,69.2 L268.7,61.3 L279.1,55.2 L289.6,51.3 L300.0,50.0 L310.4,51.3 L320.9,55.2 L331.3,61.3 L341.7,69.2 L352.2,78.4 L362.6,88.1 L373.0,98.0 L383.5,107.4 L393.9,116.1 L404.3,123.7 L414.8,130.1 L425.2,135.3 L425.2,150 Z" fill="#dbe8f6"/>
<path d="M236.1,150 L236.1,89.3 L246.8,79.3 L257.4,69.9 L268.1,61.8 L278.7,55.4 L289.4,51.4 L300.0,50.0 L310.6,51.4 L321.3,55.4 L331.9,61.8 L342.6,69.9 L353.2,79.3 L363.9,89.3 L363.9,150 Z" fill="#9bc0e6"/>
<path d="M70.1,149.8 L82.8,149.7 L95.6,149.4 L108.4,148.9 L121.2,148.0 L133.9,146.6 L146.7,144.4 L159.5,141.1 L172.3,136.5 L185.0,130.2 L197.8,122.2 L210.6,112.5 L223.4,101.3 L236.1,89.3 L248.9,77.4 L261.7,66.5 L274.5,57.7 L287.2,52.0 L300.0,50.0 L312.8,52.0 L325.5,57.7 L338.3,66.5 L351.1,77.4 L363.9,89.3 L376.6,101.3 L389.4,112.5 L402.2,122.2 L415.0,130.2 L427.7,136.5 L440.5,141.1 L453.3,144.4 L466.1,146.6 L478.8,148.0 L491.6,148.9 L504.4,149.4 L517.2,149.7 L529.9,149.8" fill="none" stroke="#005ab5" stroke-width="2"/>
<line x1="300" y1="44" x2="300" y2="128" stroke="#1b202b" stroke-width="1.2" stroke-dasharray="4,3"/>
<text x="300" y="38" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1b202b">true <tspan class="m">p</tspan> = 85%</text>
<text x="300" y="143" text-anchor="middle" font-weight="700" fill="#1b202b">±1 SE = ±0.53 pp</text>
<line x1="228" y1="28" x2="228" y2="150" stroke="#a85400" stroke-dasharray="2,3"/>
<line x1="384" y1="28" x2="384" y2="150" stroke="#a85400" stroke-dasharray="2,3"/>
<circle cx="228" cy="150" r="4.5" fill="#e69f00" stroke="#fff" stroke-width="1.5"/>
<circle cx="384" cy="150" r="4.5" fill="#e69f00" stroke="#fff" stroke-width="1.5"/>
<text x="222" y="24" text-anchor="end" fill="#a85400">one split: <tspan class="m">p̂</tspan> = 84.4%</text>
<text x="390" y="24" fill="#a85400">another: <tspan class="m">p̂</tspan> = 85.7%</text>
<text x="440" y="118">accuracy of a</text>
<text x="440" y="132">4,500-image split</text>
<line x1="40" y1="150" x2="560" y2="150" stroke="#8a94a6"/>
<path d="M60,150 v4 M180,150 v4 M300,150 v4 M420,150 v4 M540,150 v4" stroke="#8a94a6"/>
<text x="60" y="167" text-anchor="middle">83%</text>
<text x="180" y="167" text-anchor="middle">84%</text>
<text x="300" y="167" text-anchor="middle">85%</text>
<text x="420" y="167" text-anchor="middle">86%</text>
<text x="540" y="167" text-anchor="middle">87%</text>
<path d="M174.8,178 v8 M174.8,182 H425.2 M425.2,178 v8" fill="none" stroke="#005ab5" stroke-width="2"/>
<text x="168" y="187" text-anchor="end" font-weight="700" fill="#005ab5">83.96%</text>
<text x="432" y="187" font-weight="700" fill="#005ab5">86.04%</text>
<text x="300" y="203" text-anchor="middle" font-weight="700" fill="#005ab5">95% of splits: ±1.96 SE = ±1.04 pp</text>
</svg>
<figcaption>Where one $4{,}500$-image split's accuracy $\hat{p}$ lands when the true accuracy is $p = 85\%$. The darker band is $\pm 1$ SE ($0.53\text{ pp}$); 95% of splits fall within $\pm 1.96$ SE ($\pm 1.04\text{ pp}$), so draws such as $84.4\%$ and $85.7\%$ are ordinary luck.</figcaption>
</figure>

## 4. Schematic

Every doubling of accuracy precision (cutting the error bar in half) requires **four times** as many images because uncertainty scales with $1/\sqrt{n}$.

<figure class="stf">
<svg viewBox="0 0 600 216" font-size="11.5" fill="#4a5263" role="img" aria-label="Validation sets of 1,000, 4,000 and 16,000 images drawn as squares of 1, 4 and 16 cells, so each square's side doubles as n grows four-fold. Below each, the 95% confidence interval at p = 85% halves: plus or minus 2.21, 1.11 and 0.55 percentage points.">
<rect x="14" y="14" width="25" height="25" fill="#fff6eb" stroke="#a85400" stroke-width="1.2"/>
<text x="46" y="31">= 1,000 images</text>
<g fill="#fff6eb" stroke="#a85400" stroke-width="1.2">
<rect x="87.5" y="101" width="25" height="25"/>
<rect x="275" y="76" width="50" height="50"/>
<rect x="450" y="26" width="100" height="100"/>
</g>
<path d="M300,76 V126 M275,101 H325 M475,26 V126 M500,26 V126 M525,26 V126 M450,51 H550 M450,76 H550 M450,101 H550" fill="none" stroke="#a85400" stroke-width="0.8"/>
<text x="100" y="92" text-anchor="middle" font-size="12.5" font-weight="700" fill="#a85400"><tspan class="m">n</tspan> = 1,000</text>
<text x="300" y="67" text-anchor="middle" font-size="12.5" font-weight="700" fill="#a85400"><tspan class="m">n</tspan> = 4,000</text>
<text x="500" y="19" text-anchor="middle" font-size="12.5" font-weight="700" fill="#a85400"><tspan class="m">n</tspan> = 16,000</text>
<text x="100" y="141" text-anchor="middle">side × 1</text>
<text x="300" y="141" text-anchor="middle">side × 2</text>
<text x="500" y="141" text-anchor="middle">side × 4</text>
<line x1="124" y1="113" x2="256" y2="113" stroke="#4a5263" stroke-width="1.6"/>
<polygon points="256,108 265,113 256,118" fill="#4a5263"/>
<text x="190" y="105" text-anchor="middle" font-size="12.5" fill="#1b202b"><tspan class="m">n</tspan> × 4</text>
<line x1="336" y1="113" x2="430" y2="113" stroke="#4a5263" stroke-width="1.6"/>
<polygon points="430,108 439,113 430,118" fill="#4a5263"/>
<text x="384" y="105" text-anchor="middle" font-size="12.5" fill="#1b202b"><tspan class="m">n</tspan> × 4</text>
<g stroke="#005ab5" fill="none">
<path d="M11.5,164 H188.5 M255.7,164 H344.3 M477.9,164 H522.1" stroke-width="6"/>
<path d="M11.5,157 v14 M188.5,157 v14 M255.7,157 v14 M344.3,157 v14 M477.9,157 v14 M522.1,157 v14" stroke-width="2"/>
</g>
<g fill="#1b202b"><circle cx="100" cy="164" r="3.5"/><circle cx="300" cy="164" r="3.5"/><circle cx="500" cy="164" r="3.5"/></g>
<text x="100" y="186" text-anchor="middle" font-weight="700" fill="#005ab5">±2.21 pp</text>
<text x="300" y="186" text-anchor="middle" font-weight="700" fill="#005ab5">±1.11 pp (÷ 2)</text>
<text x="500" y="186" text-anchor="middle" font-weight="700" fill="#005ab5">±0.55 pp (÷ 2)</text>
<text x="300" y="208" text-anchor="middle">95% CI half-width at <tspan class="m">p</tspan> = 0.85, one scale for all three bars: 1.96 √(<tspan class="m">p</tspan>(1 − <tspan class="m">p</tspan>)/<tspan class="m">n</tspan>)</text>
</svg>
<figcaption>Area counts images; the side of each square is the square root of $n$. Every $4\times$ more validation images doubles the side and halves the 95% interval, because the half-width (the formula under the bars) falls as one over the square root of $n$.</figcaption>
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
    <button type="button" class="btn-reset">Reset</button>
  </div>
  <p class="w-what">Imagine testing one model, whose true accuracy is $p$, on 200 different validation sets of $n$ images each. The top chart piles up the 200 measured accuracies, so you see how much a score wobbles by luck; the bottom chart shows how that wobble (the 95% margin) shrinks as the sets grow. It answers how big a validation set must be, and how often a 95% interval catches the true $p$.</p>
  <div class="w-how">
    <p class="w-how-title">How to use</p>
    <ol>
      <li>Drag <b>Sample size n</b>: 200 new sets are drawn each time, the pile at the top narrows or widens, and the dot moves along the curve at the bottom.</li>
      <li>Watch the margin fall as $n$ grows, more slowly the larger $n$ gets.</li>
      <li>Open <i>More controls</i> to change $p$, pick a preset, redraw the sets, or press <b>Play</b> to add the 200 sets one by one.</li>
    </ol>
    <details class="w-terms">
      <summary>Words used here (5)</summary>
      <dl>
        <dt>p̂ (p-hat)</dt><dd>The accuracy measured on one simulated set.</dd>
        <dt>SE</dt><dd>Standard error, the typical size of the chance wobble in a measured rate.</dd>
        <dt>95% margin (half-width), CI</dt><dd>1.96 × SE: about 95% of measured accuracies land within this distance of p. A set's 95% interval (CI) is its p̂ ± its own margin.</dd>
        <dt>pp</dt><dd>Percentage points, the difference between two percentages (85% to 86% is +1 pp).</dd>
        <dt>Fixed ±10 pp scale</dt><dd>The top axis always spans p ± 10 pp, so the pile visibly narrows.</dd>
      </dl>
    </details>
  </div>
  <div class="widget-controls">
    <div class="control-group">
      <label for="samp-n"><span>Sample size <code>n</code>:</span> <span data-samp-out="n">4,500</span></label>
      <input id="samp-n" type="range" min="100" max="10000" step="100" value="4500" data-samp="n">
    </div>
  </div>
  <details class="w-more">
    <summary>More controls</summary>
    <div class="widget-controls">
      <div class="control-group">
        <label for="samp-p"><span>True accuracy <code>p</code>:</span> <span data-samp-out="p">85%</span></label>
        <input id="samp-p" type="range" min="50" max="95" step="1" value="85" data-samp="p">
      </div>
      <button type="button" class="btn" data-action="resample">Draw 200 fresh samples</button>
    </div>
    <div class="widget-controls" role="group" aria-label="Presets">
      <button type="button" class="btn" data-samp-preset="4500,85">Chosen split (4,500)</button>
      <button type="button" class="btn" data-samp-preset="3000,85">80/10/10 (3,000)</button>
      <button type="button" class="btn" data-samp-preset="6000,85">60/20/20 (6,000)</button>
      <button type="button" class="btn" data-samp-preset="1000,85">n = 1,000</button>
      <button type="button" class="btn" data-samp-preset="4000,85">n = 4,000 (4×)</button>
      <button type="button" class="btn" data-samp-preset="100,50">Tiny split (100, p = 50%)</button>
    </div>
    <div class="widget-controls" role="group" aria-label="Step through the 200 splits">
      <button type="button" class="btn" data-samp-step="-1">◀ Prev</button>
      <button type="button" class="btn" data-samp-play aria-pressed="false">Play</button>
      <button type="button" class="btn" data-samp-step="1">Next ▶</button>
    </div>
    <p class="ss-count" aria-live="polite"></p>
  </details>
  <div class="ss-plot" tabindex="0" aria-label="Simulated split accuracies and the half-width curve. Use the left and right arrow keys to step through the 200 splits.">
    <svg class="ss-svg" role="img" aria-label="Top: histogram of simulated validation accuracies around the true p with the normal curve, the p plus or minus 1.96 SE band, and the latest split's own 95% interval. Bottom: the 95% half-width falling as 1 over the square root of n."></svg>
  </div>
  <div class="ss-legend">
    <span><i class="ss-sw ss-sw-bar"></i>bars: the simulated sets</span>
    <span><i class="ss-sw ss-sw-curve"></i>bell curve the formula predicts, SE $= \sqrt{p(1-p)/n}$</span>
    <span><i class="ss-sw ss-sw-band"></i>shaded: $p \pm 1.96$ SE</span>
    <span><i class="ss-sw ss-sw-in"></i>bar under the chart: the latest set's interval, blue if it contains $p$</span>
    <span><i class="ss-sw ss-sw-out"></i>red if it misses $p$</span>
    <span><i class="ss-sw ss-sw-cand"></i>the three validation sizes considered for the project's split: 3,000 / 4,500 (chosen) / 6,000</span>
    <span><i class="ss-sw ss-sw-now"></i>dot on the curve: your $n$; dot on the bar: the latest set's $\hat{p}$</span>
  </div>
  <p class="w-notice" aria-live="polite"><span class="w-notice-label">What to notice:</span> <span class="w-notice-text"></span></p>
  <details class="w-explain">
    <summary>Explain more</summary>
    <p class="predict-prompt"><b>Predict:</b> Click <i>n = 1,000</i>, then <i>n = 4,000</i> (4× larger). By roughly what factor does the pile of 200 simulated accuracies narrow? Then press <i>Play</i> and count how many splits' own 95% intervals miss the true $p$.</p>
    <div class="widget-readout"></div>
  <p class="takeaway"><b>Takeaway:</b> Uncertainty shrinks as $1/\sqrt{n}$: 4× more validation images halves the spread, so returns diminish beyond $n = 4{,}500$. About 95% of the splits' own intervals contain $p$; the 95% describes the procedure, not any one interval.</p>
  <p class="w-why"><b>Why this matters for the project:</b> the project had to choose a validation size of 3,000, 4,500 or 6,000 images; at 4,500 the margin is already near ±1 pp, and 6,000 would take 3,000 images away from training for a small gain, so it chose 4,500.</p>
  </details>
</section>

## 9. Runnable Python code

<p class="code-what"><strong>What this code shows:</strong> the 95% interval half-width at 85% and 90% accuracy for the three candidate validation sizes 3,000, 4,500 and 6,000.</p>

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
