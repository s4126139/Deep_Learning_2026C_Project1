---
title: Stratified Sampling
topic: data
step_link: step-2.html
step_label: Step 2
one_line: Splitting inside homogeneous strata (18 class × flag groups) to eliminate random composition drift across Train, Val, and Test.
prereqs: standard-error-ci
---

## 1. Why it matters here

Our dataset has nine classes *and* an $\approx 10\%$ streak-dominated noise tail. In [Step 2](../step-2.html), a split without flag stratification would let the noise share in our $4{,}502$-image validation and test splits drift by $\approx \pm 0.4\text{ pp}$ (finite-population SD **$0.41\text{ pp}$**). Stratifying jointly across **18 `class × flag` strata** locks every split within **$0.0095\text{ pp}$** on class and **$0.0044\text{ pp}$** on flag ($9.996\%$ vs $10.000\%$).

## 2. Prerequisites

[Standard Error & Confidence Interval](standard-error-ci.html) · [Probability & Random Variables](probability-random-variables.html).

## 3. Concrete example

Imagine a jar of $30{,}000$ marbles where $3{,}000$ ($10\%$) are red (streak-flagged) and $27{,}000$ are blue (clean). If you scoop out $4{,}502$ marbles blindly (simple random sampling without replacement), you expect $450$ red marbles, but by luck you might get $420$ ($9.33\%$) or $485$ ($10.77\%$). If instead you first sort marbles into 18 separate jars (`a_flag0`, `a_flag1`, …, `k_flag1`) and take exactly $15\%$ from each jar, you get **exactly $450$ red marbles ($9.996\%$) every single time**.

<figure>
<svg viewBox="0 0 600 135" role="img" aria-label="Comparison of unstratified scoop drifting 9.2 to 10.8 percent versus 18-stratum split giving exact 9.996 percent noise share">
  <rect x="10" y="16" width="276" height="102" rx="8" fill="#fff6eb" stroke="#a85400" stroke-width="1.4"/>
  <text x="148" y="40" text-anchor="middle" font-weight="700" font-size="12.5" fill="#a85400">Unstratified draw (n = 4,502)</text>
  <text x="148" y="66" text-anchor="middle" font-size="11.5" fill="#1b202b">Hypergeometric SD = 0.412 pp</text>
  <text x="148" y="88" text-anchor="middle" font-size="11" fill="#4a5263">Noise share drifts ~9.2% to 10.8%</text>
  <text x="148" y="106" text-anchor="middle" font-size="11" fill="#4a5263">Val &amp; Test differ by luck alone</text>

  <rect x="314" y="16" width="276" height="102" rx="8" fill="#eef5fc" stroke="#005ab5" stroke-width="1.6"/>
  <text x="452" y="40" text-anchor="middle" font-weight="700" font-size="12.5" fill="#005ab5">18-stratum (class × flag)</text>
  <text x="452" y="66" text-anchor="middle" font-size="11.5" fill="#1b202b">Take ⌊(15m + 50)/100⌋ per stratum</text>
  <text x="452" y="88" text-anchor="middle" font-size="11" fill="#1e6b43" font-weight="700">Exact 450 / 4,502 = 9.996%</text>
  <text x="452" y="106" text-anchor="middle" font-size="11" fill="#4a5263">Max class dev 0.0095 pp; flag 0.0044 pp</text>
</svg>
<figcaption>Joint stratification removes noise-share drift completely before any model trains.</figcaption>
</figure>

## 4. Schematic

Partition the index set $\{0, \dots, N-1\}$ into $H$ disjoint strata $G_1, \dots, G_H$ of sizes $m_1, \dots, m_H$, order each stratum deterministically, and slice identical proportions from every stratum.

<figure>
<svg viewBox="0 0 600 96" role="img" aria-label="Schematic of stratum h of size m_h split into first n_tv for Test, next n_tv for Val, and remaining for Train">
  <text x="14" y="24" font-size="11.5" font-weight="700" fill="#1b202b">Inside each stratum h (size mₕ), sorted by SHA-256("3007:index")[:8]:</text>
  <rect x="14" y="34" width="88" height="44" rx="5" fill="#f0f2f5" stroke="#4a5568" stroke-width="1.5"/>
  <text x="58" y="60" text-anchor="middle" font-size="11" font-weight="700" fill="#4a5568">🔒 Test (15%)</text>

  <rect x="106" y="34" width="88" height="44" rx="5" fill="#fff6eb" stroke="#a85400" stroke-width="1.5"/>
  <text x="150" y="60" text-anchor="middle" font-size="11" font-weight="700" fill="#a85400">Val (15%)</text>

  <rect x="198" y="34" width="388" height="44" rx="5" fill="#eef5fc" stroke="#005ab5" stroke-width="1.5"/>
  <text x="392" y="60" text-anchor="middle" font-size="11.5" font-weight="700" fill="#005ab5">Train (remaining ≈ 70%)</text>
</svg>
</figure>

## 5. Formal definition

Let a finite population of size $N$ contain $K$ flagged items ($p = K/N$).

- **Simple random sample without replacement of size $n$:** The flagged count $X \sim \operatorname{Hypergeometric}(N, K, n)$ has variance with the **finite-population correction (FPC)** factor $\frac{N - n}{N - 1}$:
  $$\operatorname{SD}\!\left(\frac{X}{n}\right) = \sqrt{\frac{p(1 - p)}{n} \cdot \frac{N - n}{N - 1}}.$$
- **Proportional stratified sampling across $H$ strata** ($N = \sum_{h=1}^H m_h$, $n_h = \lfloor(15 m_h + 50)/100\rfloor$): Each stratum contributes an exact rounded 15% to Val and 15% to Test, reducing between-stratum variance to **zero** (up to integer rounding of at most $\pm 0.5$ images per stratum).

## 6. Derivation of the $0.41\text{ pp}$ finite-population SD

1. Without noise stratification, our Test split draws $n = 4{,}502$ images without replacement from $N = 30{,}000$ images containing $K = 3{,}000$ flagged images ($p = 0.10$).
2. Plug into the hypergeometric standard deviation formula:
   $$\begin{aligned} \operatorname{SD}\!\left(\frac{X}{n}\right) &= \sqrt{\frac{0.10 \times 0.90}{4{,}502} \cdot \frac{30{,}000 - 4{,}502}{30{,}000 - 1}} \\ &= \sqrt{1.9991 \times 10^{-5} \times 0.84996} = \sqrt{1.6992 \times 10^{-5}} = 0.004122. \end{aligned}$$
3. In percentage points, that is **$0.412\text{ pp} \approx 0.41\text{ pp}$** — matching the exact number reported in `report/report.ipynb` Section 3.1!

## 7. Worked example (exact Project 1 stratum arithmetic)

For class `g` (`3,492` images = `3,087` `flag0` + `405` `flag1` in `artifacts/split.json`):
- `g_flag0` ($m = 3{,}087$): $n_{\text{val}} = n_{\text{test}} = \lfloor(3{,}087 \times 15 + 50)/100\rfloor = \lfloor 463.55 \rfloor = \mathbf{463}$; train $= 3{,}087 - 926 = \mathbf{2{,}161}$.
- `g_flag1` ($m = 405$): $n_{\text{val}} = n_{\text{test}} = \lfloor(405 \times 15 + 50)/100\rfloor = \lfloor 61.25 \rfloor = \mathbf{61}$; train $= 405 - 122 = \mathbf{283}$.
- Summing all 9 `*_flag1` strata gives `46+47+50+56+44+51+61+47+48 = 450` flagged images out of `4,502` in both Val and Test ($450/4{,}502 = \mathbf{9.996\%}$).

## 8. Try it: Split Simulator (100 Random vs Stratified)

<section class="widget-card" data-widget="split-sim">
  <div class="widget-head">
    <h3>Interactive Split Simulator (Real Project Counts)</h3>
    <div>
      <button type="button" class="btn" data-action="run100">Split 100 more times</button>
      <button type="button" class="btn-reset">Reset</button>
    </div>
  </div>
  <p class="predict-prompt"><b>Predict:</b> Click <i>Split 100 more times</i>. Does the orange random-split SD stay right near our derived $0.41\text{ pp}$, while the blue stratified spike never moves from $9.996\%$?</p>
  <canvas class="widget-canvas" width="820" height="245" role="img" aria-label="Histogram of 100 random split noise shares in orange versus exact 9.996 percent stratified spike in blue"></canvas>
  <div class="widget-readout" aria-live="polite"></div>
  <p class="takeaway"><b>Takeaway:</b> Stratified sampling eliminates composition luck completely without touching a single pixel value or label inside training.</p>
</section>

## 9. Runnable Python code

```python
import numpy as np

N, K, n = 30000, 3000, 4502
p = K / N
fpc = (N - n) / (N - 1)
sd_pp = np.sqrt(p * (1 - p) / n * fpc) * 100
print(f"Unstratified test noise SD = {sd_pp:.3f} pp; stratified = {450/4502*100:.3f}%")
# Unstratified test noise SD = 0.412 pp; stratified = 9.996%
```

## 10. Common misconceptions

- **"Stratifying fixes class imbalance."** No — it *preserves* the dataset's exact shares across Train, Val, and Test so all splits mirror the true distribution.
- **"Stratifying on a noise flag leaks labels."** Not when the flag (`top 3,000 by line_ratio`) is purely a label-free pixel function and is used solely to partition indices.

## 11. Exercises

<details>
<summary>Exercise 1: Why does `n_test = (m * 15 + 50) // 100` sum to $4{,}502$ instead of $4{,}500$ across our 18 strata?</summary>

Each stratum rounds $0.15 m_h$ to the nearest integer independently (using integer half-up rounding `+ 50 // 100`). Across 18 strata, rounding up occurred slightly more often than rounding down, adding $+2$ images to **each** of Val and Test ($4{,}502$ vs $4{,}500$), so Train loses $4$ images ($20{,}996$ vs $21{,}000$).

</details>

<details>
<summary>Exercise 2: What happens to the finite-population correction $\frac{N - n}{N - 1}$ if you sample $n = N$ (the entire population)?</summary>

$\frac{N - N}{N - 1} = 0$, so sampling SD becomes $0$ — there is zero uncertainty once you observe every single item!

</details>

## 12. Sources

[Raschka (2018)](../references.html#ref-raschka2018) · [Chollet & Watson (2025, ch. 5)](../references.html#ref-chollet2025).
