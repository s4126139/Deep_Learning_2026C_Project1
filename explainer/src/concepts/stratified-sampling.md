---
title: Stratified Sampling
topic: data
step_link: step-2.html
step_label: Step 2
one_line: Splitting inside homogeneous strata (18 class × flag strata) so Train, Val, and Test measure the same quantity without composition drift.
prereqs: standard-error-ci
plain: Stratified sampling splits the data group by group, for example class by class, so that every split gets the same mix as the whole dataset. It removes the luck of a random split putting too many of one kind of image into one set.
---

## 1. Why it matters here

Our dataset has nine classes *and* an $\approx 10\%$ population of streak-dominated images. In [Step 2](../step-2.html), joint stratification is **not** needed to compare two models on the same validation images (where any drift cancels), but so that validation, test, and (if its noise rate is similar) the private instructor set measure the same quantity. Without flag stratification, the share of top-3,000 **flagged images** in a $4{,}502$-image split would drift with finite-population SD **$0.41\text{ pp}$** (shifting an absolute accuracy estimate by about **$0.30\text{ pp}$**, assuming $85\%$ accuracy on clean images and $11.12\%$ on streak-dominated images). Stratifying jointly across **18 `class × flag` strata** locks every split within **$0.0095\text{ pp}$** on class share and **$0.0044\text{ pp}$** on flagged share ($450$ of $4{,}502$, or $9.996\%$, against $10.000\%$ overall). Across all $30{,}000$ images, $1{,}495$ lie above $\tau$ ($1{,}050$ train, $238$ validation, $207$ test): like for like on a $4{,}502$-image split, the count above $\tau$ has SD **$13.5$ images ($0.30\text{ pp}$)** without the flag versus **$9.8$ images ($0.22\text{ pp}$)** with it, so the variance is **$0.53$ times as large**. Applying the training bins' mixture shares ($0.13, 0.87, 0.98$ in bins $17\text{–}19$; $0$ below) estimates **$9.93\%$** noisy images in train ($2{,}085$), **$10.06\%$** in validation ($453$), and **$9.98\%$** in test ($449$): the $238$ against $207$ above $\tau$ is offset just below $\tau$ in $(\tau_{\text{wide}}, \tau]$ ($213$ validation against $243$ test), leaving validation and test within $0.1\text{ pp}$.

## 2. Prerequisites

[Standard Error & Confidence Interval](standard-error-ci.html) · [Probability & Random Variables](probability-random-variables.html).

## 3. Concrete example

Imagine a jar of $30{,}000$ marbles where $3{,}000$ ($10\%$) are red (flagged) and $27{,}000$ are blue (unflagged). If you scoop out $4{,}502$ marbles blindly (simple random sampling without replacement), you expect $450$ red marbles, but by luck you might get $420$ ($9.33\%$) or $485$ ($10.77\%$). If instead you first sort marbles into 18 separate jars (`a_flag0`, `a_flag1`, …, `k_flag1`) and take exactly $15\%$ from each jar, you get **exactly $450$ red marbles ($9.996\%$) every single time**.

<figure>
<svg viewBox="0 0 600 234" role="img" aria-label="Probability of each red-marble count in one blind scoop of 4,502 from a jar of 30,000 with 3,000 red: a hypergeometric hump centred at 450.2 with SD 18.6 marbles (0.412 pp), where 420 (9.33%) and 485 (10.77%) are both plausible; the 18-jar stratified scoop is a single spike at exactly 450">
  <text x="12" y="14" font-size="12" font-weight="700" fill="#1b202b">Red marbles in one scoop of 4,502 from a jar of 30,000 (3,000 red)</text>
  <g transform="translate(0 12)">
  <rect x="233.9" y="30" width="163.9" height="130" fill="#f0f2f5"/>
  <text x="238" y="40" font-size="11" fill="#4a5263">±1 SD</text>
  <path d="M50,160 L50.0,159.5 58.8,159.2 67.7,158.9 76.5,158.5 85.3,157.9 94.2,157.1 103.0,156.2 111.8,154.9 120.7,153.3 129.5,151.3 138.3,148.9 147.2,146.0 156.0,142.5 164.8,138.5 173.7,133.8 182.5,128.5 191.3,122.6 200.2,116.1 209.0,109.1 217.8,101.7 226.7,94.1 235.5,86.3 244.3,78.6 253.2,71.1 262.0,64.1 270.8,57.8 279.7,52.3 288.5,47.9 297.3,44.6 306.2,42.6 315.0,42.0 323.8,42.7 332.7,44.8 341.5,48.1 350.3,52.6 359.2,58.1 368.0,64.4 376.8,71.3 385.7,78.7 394.5,86.2 403.3,93.9 412.2,101.4 421.0,108.6 429.8,115.4 438.7,121.8 447.5,127.6 456.3,132.8 465.2,137.5 474.0,141.5 482.8,145.0 491.7,148.0 500.5,150.4 509.3,152.5 518.2,154.2 527.0,155.5 535.8,156.6 544.7,157.4 553.5,158.1 562.3,158.6 571.2,159.0 580.0,159.3 L580,160 Z" fill="#ebb3bd" stroke="#c8102e" stroke-width="1.2"/>
  <line x1="315" y1="160" x2="315" y2="22" stroke="#1b202b" stroke-width="3"/>
  <text x="321" y="28" font-size="11" font-weight="700" fill="#1b202b">18 jars, 15% of each: exactly 450</text>
  <path d="M182.5,126 l-4,-6 h8 z" fill="#1b202b"/>
  <text x="176" y="122" text-anchor="end" font-size="11" fill="#1b202b">420 (9.33%)</text>
  <path d="M469.6,137 l-4,-6 h8 z" fill="#1b202b"/>
  <text x="476" y="133" font-size="11" fill="#1b202b">485 (10.77%)</text>
  <line x1="50" y1="160" x2="580" y2="160" stroke="#8a94a6"/>
  <g font-size="11" fill="#4a5263" text-anchor="middle">
    <text x="50" y="174" text-anchor="start">390</text><text x="138.3" y="174">410</text><text x="226.7" y="174">430</text><text x="315" y="174" font-weight="700" fill="#1b202b">450</text><text x="403.3" y="174">470</text><text x="491.7" y="174">490</text><text x="580" y="174" text-anchor="end">510</text>
    <text x="50" y="188" text-anchor="start">8.66%</text><text x="138.3" y="188">9.11%</text><text x="226.7" y="188">9.55%</text><text x="315" y="188">10.00%</text><text x="403.3" y="188">10.44%</text><text x="491.7" y="188">10.88%</text><text x="580" y="188" text-anchor="end">11.33%</text>
  </g>
  <rect x="12" y="200" width="12" height="10" fill="#ebb3bd" stroke="#c8102e"/>
  <text x="30" y="209" font-size="11" fill="#c8102e">blind scoop: hypergeometric, mean 450.2, SD 18.6 marbles = 0.412 pp</text>
  <line x1="470" y1="196" x2="470" y2="212" stroke="#1b202b" stroke-width="3"/>
  <text x="478" y="209" font-size="11" fill="#1b202b">stratified scoop</text>
  </g>
</svg>
<figcaption>A blind scoop lands anywhere in the red hump: $420$ ($9.33\%$) and $485$ ($10.77\%$) both happen by luck. Sorting into the 18 jars and taking $15\%$ of each collapses the hump to one spike at $450$ ($450 / 4{,}502 = 9.996\%$).</figcaption>
</figure>

## 4. Schematic

Partition the index set $\{0, \dots, N-1\}$ into $H$ disjoint strata $G_1, \dots, G_H$ of sizes $m_1, \dots, m_H$, order each stratum deterministically, and slice identical proportions from every stratum.

<figure>
<svg viewBox="0 0 600 296" role="img" aria-label="All 18 class by flag strata drawn as rows of equal length, each sorted by SHA-256 key and cut at the same place: the first 15 percent to Test, the next 15 percent to Val, the remaining 70 percent to Train; stratum sizes m_h from 296 to 3,114">
  <text x="12" y="16" font-size="12" font-weight="700" fill="#1b202b">From every stratum h: n<tspan baseline-shift="sub" font-size="75%">h</tspan> = ⌊(15m<tspan baseline-shift="sub" font-size="75%">h</tspan> + 50)/100⌋ to Test, n<tspan baseline-shift="sub" font-size="75%">h</tspan> to Val, the rest to Train</text>
  <g font-size="11" font-weight="700" text-anchor="middle">
    <text x="141.5" y="42" fill="#4a5568">🔒 Test</text>
    <text x="192.5" y="42" fill="#a85400">Val</text>
    <text x="337" y="42" fill="#005ab5">Train</text>
    <text x="508" y="42" text-anchor="end" fill="#1b202b">m<tspan baseline-shift="sub" font-size="75%">h</tspan></text>
  </g>
  <text x="108" y="59.5" text-anchor="end" font-size="11" fill="#4a5263">a · flag 0</text><rect x="116" y="52.0" width="51.03" height="8" fill="#4a5568"/><rect x="167.03" y="52.0" width="51.03" height="8" fill="#e69f00"/><rect x="218.06" y="52.0" width="237.94" height="8" fill="#005ab5"/><text x="508" y="59.5" text-anchor="end" font-size="11" fill="#1b202b">3,025</text>
  <text x="108" y="71.0" text-anchor="end" font-size="11" fill="#c8102e">a · flag 1</text><rect x="116" y="63.5" width="50.61" height="8" fill="#4a5568"/><rect x="166.61" y="63.5" width="50.61" height="8" fill="#e69f00"/><rect x="217.23" y="63.5" width="238.77" height="8" fill="#005ab5"/><text x="508" y="71.0" text-anchor="end" font-size="11" fill="#1b202b">309</text>
  <text x="108" y="82.5" text-anchor="end" font-size="11" fill="#4a5263">b · flag 0</text><rect x="116" y="75.0" width="51.02" height="8" fill="#4a5568"/><rect x="167.02" y="75.0" width="51.02" height="8" fill="#e69f00"/><rect x="218.04" y="75.0" width="237.96" height="8" fill="#005ab5"/><text x="508" y="82.5" text-anchor="end" font-size="11" fill="#1b202b">3,052</text>
  <text x="108" y="94.0" text-anchor="end" font-size="11" fill="#c8102e">b · flag 1</text><rect x="116" y="86.5" width="50.89" height="8" fill="#4a5568"/><rect x="166.89" y="86.5" width="50.89" height="8" fill="#e69f00"/><rect x="217.78" y="86.5" width="238.22" height="8" fill="#005ab5"/><text x="508" y="94.0" text-anchor="end" font-size="11" fill="#1b202b">314</text>
  <text x="108" y="105.5" text-anchor="end" font-size="11" fill="#4a5263">c · flag 0</text><rect x="116" y="98.0" width="50.99" height="8" fill="#4a5568"/><rect x="166.99" y="98.0" width="50.99" height="8" fill="#e69f00"/><rect x="217.98" y="98.0" width="238.02" height="8" fill="#005ab5"/><text x="508" y="105.5" text-anchor="end" font-size="11" fill="#1b202b">3,114</text>
  <text x="108" y="117.0" text-anchor="end" font-size="11" fill="#c8102e">c · flag 1</text><rect x="116" y="109.5" width="51.20" height="8" fill="#4a5568"/><rect x="167.20" y="109.5" width="51.20" height="8" fill="#e69f00"/><rect x="218.41" y="109.5" width="237.59" height="8" fill="#005ab5"/><text x="508" y="117.0" text-anchor="end" font-size="11" fill="#1b202b">332</text>
  <text x="108" y="128.5" text-anchor="end" font-size="11" fill="#4a5263">d · flag 0</text><rect x="116" y="121.0" width="51.02" height="8" fill="#4a5568"/><rect x="167.02" y="121.0" width="51.02" height="8" fill="#e69f00"/><rect x="218.03" y="121.0" width="237.97" height="8" fill="#005ab5"/><text x="508" y="128.5" text-anchor="end" font-size="11" fill="#1b202b">2,939</text>
  <text x="108" y="140.0" text-anchor="end" font-size="11" fill="#c8102e">d · flag 1</text><rect x="116" y="132.5" width="51.46" height="8" fill="#4a5568"/><rect x="167.46" y="132.5" width="51.46" height="8" fill="#e69f00"/><rect x="218.92" y="132.5" width="237.08" height="8" fill="#005ab5"/><text x="508" y="140.0" text-anchor="end" font-size="11" fill="#1b202b">370</text>
  <text x="108" y="151.5" text-anchor="end" font-size="11" fill="#4a5263">e · flag 0</text><rect x="116" y="144.0" width="51.06" height="8" fill="#4a5568"/><rect x="167.06" y="144.0" width="51.06" height="8" fill="#e69f00"/><rect x="218.12" y="144.0" width="237.88" height="8" fill="#005ab5"/><text x="508" y="151.5" text-anchor="end" font-size="11" fill="#1b202b">2,770</text>
  <text x="108" y="163.0" text-anchor="end" font-size="11" fill="#c8102e">e · flag 1</text><rect x="116" y="155.5" width="50.54" height="8" fill="#4a5568"/><rect x="166.54" y="155.5" width="50.54" height="8" fill="#e69f00"/><rect x="217.08" y="155.5" width="238.92" height="8" fill="#005ab5"/><text x="508" y="163.0" text-anchor="end" font-size="11" fill="#1b202b">296</text>
  <text x="108" y="174.5" text-anchor="end" font-size="11" fill="#4a5263">f · flag 0</text><rect x="116" y="167.0" width="51.06" height="8" fill="#4a5568"/><rect x="167.06" y="167.0" width="51.06" height="8" fill="#e69f00"/><rect x="218.11" y="167.0" width="237.89" height="8" fill="#005ab5"/><text x="508" y="174.5" text-anchor="end" font-size="11" fill="#1b202b">2,990</text>
  <text x="108" y="186.0" text-anchor="end" font-size="11" fill="#c8102e">f · flag 1</text><rect x="116" y="178.5" width="50.85" height="8" fill="#4a5568"/><rect x="166.85" y="178.5" width="50.85" height="8" fill="#e69f00"/><rect x="217.70" y="178.5" width="238.30" height="8" fill="#005ab5"/><text x="508" y="186.0" text-anchor="end" font-size="11" fill="#1b202b">341</text>
  <text x="108" y="197.5" text-anchor="end" font-size="11" fill="#4a5263">g · flag 0</text><rect x="116" y="190.0" width="50.99" height="8" fill="#4a5568"/><rect x="166.99" y="190.0" width="50.99" height="8" fill="#e69f00"/><rect x="217.99" y="190.0" width="238.01" height="8" fill="#005ab5"/><text x="508" y="197.5" text-anchor="end" font-size="11" fill="#1b202b">3,087</text>
  <text x="108" y="209.0" text-anchor="end" font-size="11" fill="#c8102e">g · flag 1</text><rect x="116" y="201.5" width="51.21" height="8" fill="#4a5568"/><rect x="167.21" y="201.5" width="51.21" height="8" fill="#e69f00"/><rect x="218.42" y="201.5" width="237.58" height="8" fill="#005ab5"/><text x="508" y="209.0" text-anchor="end" font-size="11" fill="#1b202b">405</text>
  <text x="108" y="220.5" text-anchor="end" font-size="11" fill="#4a5263">h · flag 0</text><rect x="116" y="213.0" width="51.05" height="8" fill="#4a5568"/><rect x="167.05" y="213.0" width="51.05" height="8" fill="#e69f00"/><rect x="218.10" y="213.0" width="237.90" height="8" fill="#005ab5"/><text x="508" y="220.5" text-anchor="end" font-size="11" fill="#1b202b">2,977</text>
  <text x="108" y="232.0" text-anchor="end" font-size="11" fill="#c8102e">h · flag 1</text><rect x="116" y="224.5" width="50.57" height="8" fill="#4a5568"/><rect x="166.57" y="224.5" width="50.57" height="8" fill="#e69f00"/><rect x="217.14" y="224.5" width="238.86" height="8" fill="#005ab5"/><text x="508" y="232.0" text-anchor="end" font-size="11" fill="#1b202b">316</text>
  <text x="108" y="243.5" text-anchor="end" font-size="11" fill="#4a5263">k · flag 0</text><rect x="116" y="236.0" width="51.01" height="8" fill="#4a5568"/><rect x="167.01" y="236.0" width="51.01" height="8" fill="#e69f00"/><rect x="218.02" y="236.0" width="237.98" height="8" fill="#005ab5"/><text x="508" y="243.5" text-anchor="end" font-size="11" fill="#1b202b">3,046</text>
  <text x="108" y="255.0" text-anchor="end" font-size="11" fill="#c8102e">k · flag 1</text><rect x="116" y="247.5" width="51.48" height="8" fill="#4a5568"/><rect x="167.48" y="247.5" width="51.48" height="8" fill="#e69f00"/><rect x="218.97" y="247.5" width="237.03" height="8" fill="#005ab5"/><text x="508" y="255.0" text-anchor="end" font-size="11" fill="#1b202b">317</text>
  <line x1="116" y1="270" x2="450" y2="270" stroke="#4a5263" stroke-width="1.2"/>
  <path d="M456,270 l-8,-4 v8 z" fill="#4a5263"/>
  <text x="286" y="288" text-anchor="middle" font-size="11" fill="#4a5263">each row sorted by SHA-256("3007:index")[:8], smallest key first</text>
</svg>
<figcaption>Every one of the 18 strata, each row stretched to the same length. The cuts line up because each stratum gives the same share to Test and Val (within $0.15\text{ pp}$ of $15\%$ after integer rounding), so the 9 flagged strata (red labels) put the same share of flagged images into every split.</figcaption>
</figure>

## 5. Formal definition

Let a finite population of size $N$ contain $K$ flagged items ($p = K/N$).

- **Simple random sample without replacement of size $n$:** The flagged count $X \sim \operatorname{Hypergeometric}(N, K, n)$ has variance with the **finite-population correction (FPC)** factor $\frac{N - n}{N - 1}$:
  $$\operatorname{SD}\!\left(\frac{X}{n}\right) = \sqrt{\frac{p(1 - p)}{n} \cdot \frac{N - n}{N - 1}}.$$
- **Proportional stratified sampling across $H$ strata** ($N = \sum_{h=1}^H m_h$, $n_h = \lfloor(15 m_h + 50)/100\rfloor$): Each stratum contributes an exact rounded 15% to Val and 15% to Test, reducing between-stratum variance to **zero** (up to integer rounding of at most $\pm 0.5$ images per stratum).

## 6. Derivation of the $0.41\text{ pp}$ finite-population SD

1. Without flag stratification, our Test split draws $n = 4{,}502$ images without replacement from $N = 30{,}000$ images containing $K = 3{,}000$ flagged images ($p = 0.10$).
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
    <button type="button" class="btn-reset">Reset</button>
  </div>
  <p class="w-what">We cut a validation-sized set (a hold-out of about 4,500 images) out of our real 30,000 images again and again, in one of three ways. Left to right is how many flagged (probably noisy) images a cut received; the height of a bar is how many cuts received that number. It answers whether the share of noisy images in a hold-out depends on luck.</p>
  <div class="w-how">
    <p class="w-how-title">How to use</p>
    <ol>
      <li>Press <b>9 class strata</b>, then <b>18 class × flag strata (ours)</b>: the pile of bars is redrawn for that way of cutting.</li>
      <li>Watch how wide the pile is: a wide pile means the noisy share changes from one cut to the next.</li>
      <li>The chart starts with 100 cuts. Open <i>More controls</i> to add or remove one cut, add 100, or play them in.</li>
    </ol>
    <details class="w-terms">
      <summary>Words used here (6)</summary>
      <dl>
        <dt>Flagged</dt><dd>The 3,000 images with the highest streak score (10% of the data): how much brighter the brightest line through the centre is than the rest of the image.</dd>
        <dt>Hold-out</dt><dd>Images set aside for validation or for the test and not used for training.</dd>
        <dt>Stratum (strata)</dt><dd>A group that is split separately, so that every split gets the same share of it. "9 class strata" splits each class separately; the project uses 18: nine classes, each flagged or not.</dd>
        <dt>Draw</dt><dd>One simulated cut.</dd>
        <dt>SD</dt><dd>Standard deviation, the typical distance from the average; "(theory)" is the value the maths predicts.</dd>
        <dt>pp</dt><dd>Percentage points, the difference between two percentages (85% to 86% is +1 pp).</dd>
      </dl>
    </details>
  </div>
  <div class="widget-controls" role="group" aria-label="Splitting method">
    <span class="s2-row-label">Method:</span>
    <button type="button" class="btn" data-ss-mode="random">Simple random</button>
    <button type="button" class="btn" data-ss-mode="class">9 class strata</button>
    <button type="button" class="btn" data-ss-mode="flag">18 class × flag strata (ours)</button>
  </div>
  <details class="w-more">
    <summary>More controls</summary>
    <div class="widget-controls" role="group" aria-label="Draws">
      <button type="button" class="btn" data-ss-step="-1">◀ Remove a draw</button>
      <button type="button" class="btn" data-ss-play aria-pressed="false">Play</button>
      <button type="button" class="btn" data-ss-step="1">Add a draw ▶</button>
      <button type="button" class="btn" data-ss-step="100">+100 draws</button>
    </div>
  </details>
  <div class="s2-plot" tabindex="0" aria-label="Histogram of flagged images per simulated hold-out. Left and right arrow keys remove or add one draw.">
    <svg class="ss-svg" role="img" aria-label="Histogram of the number of flagged images in each simulated 4,502-image hold-out, with the exact distribution and its one-SD band"></svg>
  </div>
  <div class="ss-legend">
    <span><i class="ss-sw ss-sw-bar"></i>bars: how many cuts got that number</span>
    <span><i class="ss-sw ss-sw-exp"></i>dashed curve: what very many cuts would give</span>
    <span><i class="ss-sw ss-sw-sd"></i>shaded band: ±1 SD around the average</span>
    <span><i class="ss-sw ss-sw-last"></i>the newest cut</span>
    <span><i class="ss-sw" style="width:0;height:12px;border-left:1px solid var(--ink);opacity:.5"></i>thin line: exactly 10% flagged</span>
    <span>Lower axis row: the flagged share of the hold-out</span>
  </div>
  <p class="w-notice" aria-live="polite"><span class="w-notice-label">What to notice:</span> <span class="w-notice-text"></span></p>
  <details class="w-explain">
    <summary>Explain more</summary>
    <p class="predict-prompt"><b>Predict:</b> Press <i>+100 draws</i>. Does the random-split SD stay near the $0.41\text{ pp}$ that the formula predicts? Then switch to <i>9 class strata</i> and to <i>18 class × flag strata</i>: which one pins the flagged count at exactly $450$ ($9.996\%$)?</p>
    <div class="widget-readout"></div>
  <p class="takeaway"><b>Takeaway:</b> Stratified sampling eliminates composition luck (luck in how many noisy images a split receives) completely, without touching a single pixel value or label inside training. The flag has to be one of the strata: stratifying on class alone leaves the same $0.41\text{ pp}$ drift, because the flagged images are spread across all nine classes.</p>
  <p class="w-why"><b>Why this matters for the project:</b> a hold-out that happens to get more or fewer noisy images shifts its accuracy for no real reason (about 0.30 pp for a 0.41 pp drift), so splitting inside the 18 class × flag groups gives validation and test the same mix and makes their accuracies measure the same thing.</p>
  </details>
</section>

## 9. Runnable Python code

<p class="code-what"><strong>What this code shows:</strong> the spread of the flagged share in an unstratified 4,502-image split, against the fixed share a stratified split gives.</p>

```python
import numpy as np

N, K, n = 30000, 3000, 4502
p = K / N
fpc = (N - n) / (N - 1)
sd_pp = np.sqrt(p * (1 - p) / n * fpc) * 100
print(f"Unstratified flagged-share SD = {sd_pp:.3f} pp; stratified flagged share = {450/4502*100:.3f}%")
# Unstratified flagged-share SD = 0.412 pp; stratified flagged share = 9.996%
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
