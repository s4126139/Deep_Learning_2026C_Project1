---
title: Wilson Confidence Interval
topic: stats
step_link: step-2.html
step_label: Steps 1–2
one_line: Solving the quadratic score equation for a binomial proportion so the 95% CI stays accurate and inside [0%, 100%] even near 0 or 1.
prereqs: standard-error-ci
plain: When you estimate a rate from a count, such as how often an image's closest match shares its label, you want a range of plausible true rates. The Wilson interval gives that range and, unlike the simpler textbook formula, stays sensible for small counts and for rates close to 0 or 1.
---

## 1. Why it matters here

Both [Step 1](../step-1.html) and [Step 2](../step-2.html) rely on the **Wilson score interval** ([Wilson, 1927](../references.html#ref-wilson1927)) whenever we judge a nearest-neighbour same-label rate against the $11.12\%$ random-match chance level. In Step 1, a 95% Wilson interval sits beside every `line_ratio` band's 1-NN same-label rate, showing that pooled images above `2.6` ($12.10\%$, interval $[10.78\%, 13.56\%]$) contain chance while the `(2.6, 2.8]` band alone ($13.74\%$, interval $[11.51\%, 16.32\%]$) still sits slightly above chance. In Step 2, we bin the $20{,}996$ training images into 20 equal-count quantile bins ($n \approx 1{,}050$ each) and define the noise threshold $\tau = 2.7595$ as the lowest bin edge above which every bin's 95% Wilson interval contains training chance ($11.12\%$). Because the Wilson interval stays accurate at any $n$ (including small samples or rates near $0\%$ or $100\%$), it is safer than the crude Wald interval.

## 2. Prerequisites

[Standard Error & Confidence Interval](standard-error-ci.html) · [Probability & Random Variables](probability-random-variables.html).

## 3. Concrete example

Suppose you check $n = 20$ images and find only $k = 1$ match ($\hat{p} = 5\%$). The naive Wald interval computes $0.05 \pm 1.96\sqrt{0.05 \times 0.95 / 20} = [-4.55\%, +14.55\%]$ — predicting an impossible *negative* probability! Worse, if $k = 0$, Wald gives $[0\%, 0\%]$ (zero width!). The Wilson interval pulls the centre slightly inward toward $50\%$ and stays strictly inside $[0\%, 100\%]$: $[0.89\%, 23.61\%]$.

<figure class="ww-figure">
<svg viewBox="0 0 600 150" role="img" aria-label="For k = 1 of n = 20, the Wald 95% interval −4.55% to 14.55% crosses below 0 percent while the Wilson interval 0.89% to 23.61% stays inside 0 to 100 percent">
<defs><pattern id="ww3-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#b8c1ce" stroke-width="1.2"/></pattern></defs>
<rect x="64.0" y="22" width="94.5" height="90" fill="url(#ww3-hatch)"/>
<line x1="158.5" y1="22" x2="158.5" y2="112" stroke="#c8102e" stroke-dasharray="4,3" stroke-width="1.5"/>
<text x="111.3" y="16" text-anchor="middle" font-size="11" font-weight="700" fill="#c8102e">impossible, below 0%</text>
<line x1="205.8" y1="34" x2="205.8" y2="112" stroke="#1b202b" stroke-width="1" stroke-dasharray="2,3" opacity="0.6"/>
<text x="8" y="60" font-size="12" font-weight="700" fill="#a85400">Wald</text>
<line x1="115.5" y1="56" x2="296.1" y2="56" stroke="#e69f00" stroke-width="7"/>
<circle cx="205.8" cy="56" r="4.5" fill="#1b202b"/>
<text x="306.1" y="60" font-size="11.5" fill="#a85400">[−4.55%, 14.55%], goes below 0%</text>
<text x="8" y="96" font-size="12" font-weight="700" fill="#005ab5">Wilson</text>
<line x1="166.9" y1="92" x2="381.8" y2="92" stroke="#005ab5" stroke-width="7"/>
<circle cx="205.8" cy="92" r="4.5" fill="#1b202b"/>
<text x="391.8" y="96" font-size="11.5" fill="#005ab5">[0.89%, 23.61%], stays ≥ 0%</text>
<line x1="64.0" y1="112" x2="584.0" y2="112" stroke="#8a94a6"/>
<line x1="64.0" y1="112" x2="64.0" y2="116" stroke="#8a94a6"/>
<text x="64.0" y="129" text-anchor="middle" font-size="11" fill="#4a5263">−10%</text>
<line x1="158.5" y1="112" x2="158.5" y2="116" stroke="#8a94a6"/>
<text x="158.5" y="129" text-anchor="middle" font-size="11" fill="#4a5263">0%</text>
<line x1="253.1" y1="112" x2="253.1" y2="116" stroke="#8a94a6"/>
<text x="253.1" y="129" text-anchor="middle" font-size="11" fill="#4a5263">10%</text>
<line x1="347.6" y1="112" x2="347.6" y2="116" stroke="#8a94a6"/>
<text x="347.6" y="129" text-anchor="middle" font-size="11" fill="#4a5263">20%</text>
<line x1="442.2" y1="112" x2="442.2" y2="116" stroke="#8a94a6"/>
<text x="442.2" y="129" text-anchor="middle" font-size="11" fill="#4a5263">30%</text>
<line x1="536.7" y1="112" x2="536.7" y2="116" stroke="#8a94a6"/>
<text x="536.7" y="129" text-anchor="middle" font-size="11" fill="#4a5263">40%</text>
<text x="205.8" y="30" text-anchor="middle" font-size="11" fill="#1b202b">p</text><path d="M203.2,22.4 L205.8,19.9 L208.4,22.4" fill="none" stroke="#1b202b" stroke-width="1.1"/>
<text x="212.4" y="30" font-size="11" fill="#1b202b">= 1/20 = 5.00%</text>
<text x="584.0" y="145" text-anchor="end" font-size="11" fill="#4a5263">true rate p</text>
</svg>
<figcaption>For $k = 1$ out of $n = 20$, Wald shoots into negative percentages while Wilson stays strictly inside $[0\%, 100\%]$.</figcaption>
</figure>

## 4. Schematic

Wald plugs $\hat{p}$ into the denominator *before* inverting the normal bound; Wilson keeps the unknown true $p$ inside $\sqrt{p(1 - p)/n}$ and solves the resulting quadratic inequality exactly.

<figure class="ww-figure">
<svg viewBox="0 0 600 282" role="img" aria-label="Over true rates p from 0 to 1 with n = 20 and k = 1: the error V |5% − p| crosses the Wilson arch z times the square root of p(1 − p)/20 at 0.89% and 23.61%, the Wilson bounds; it crosses the flat Wald band at height 9.55 percentage points at −4.55% and 14.55%, the Wald bounds.">
<defs><pattern id="ww4-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#b8c1ce" stroke-width="1.2"/></pattern></defs>
<clipPath id="ww4-clip"><rect x="70.0" y="26.0" width="514.0" height="160.0"/></clipPath>
<rect x="70.0" y="26.0" width="46.7" height="246.0" fill="url(#ww4-hatch)"/>
<text x="93.4" y="18.0" text-anchor="middle" font-size="11" font-weight="700" fill="#c8102e">p &lt; 0</text>
<line x1="70.0" y1="186.0" x2="584.0" y2="186.0" stroke="#dce2eb"/>
<text x="64.0" y="190.0" text-anchor="end" font-size="11" fill="#4a5263">0</text>
<line x1="70.0" y1="132.7" x2="584.0" y2="132.7" stroke="#dce2eb"/>
<text x="64.0" y="136.7" text-anchor="end" font-size="11" fill="#4a5263">10</text>
<line x1="70.0" y1="79.3" x2="584.0" y2="79.3" stroke="#dce2eb"/>
<text x="64.0" y="83.3" text-anchor="end" font-size="11" fill="#4a5263">20</text>
<line x1="70.0" y1="26.0" x2="584.0" y2="26.0" stroke="#dce2eb"/>
<text x="64.0" y="30.0" text-anchor="end" font-size="11" fill="#4a5263">30</text>
<text x="14" y="106.0" text-anchor="middle" font-size="11" fill="#4a5263" transform="rotate(-90 14 106.0)">distance (pp)</text>
<g clip-path="url(#ww4-clip)">
<polygon points="120.9,164.1 125.3,154.6 129.7,147.6 134.2,141.7 138.6,136.7 143.0,132.2 147.4,128.1 151.8,124.4 156.3,120.9 160.7,117.8 165.1,114.8 169.5,112.0 174.0,109.4 178.4,106.9 182.8,104.5 187.2,102.3 191.7,100.2 196.1,98.2 200.5,96.3 204.9,94.5 209.4,92.8 213.8,91.2 218.2,89.6 222.6,88.1 227.1,86.7 227.1,86.7 140.1,186.0 120.9,164.1" fill="#005ab5" fill-opacity="0.16"/>
<polyline points="116.7,186.0 117.4,176.8 119.6,167.7 123.2,158.7 128.2,149.9 134.5,141.3 142.2,132.9 151.2,124.9 161.3,117.3 172.7,110.1 185.2,103.4 198.6,97.1 213.0,91.5 228.3,86.4 244.3,81.9 261.0,78.0 278.2,74.9 295.8,72.4 313.8,70.6 332.0,69.5 350.4,69.1 368.7,69.5 386.9,70.6 404.9,72.4 422.6,74.9 439.8,78.0 456.4,81.9 472.4,86.4 487.7,91.5 502.1,97.1 515.6,103.4 528.0,110.1 539.4,117.3 549.6,124.9 558.5,132.9 566.2,141.3 572.6,149.9 577.5,158.7 581.1,167.7 583.3,176.8 584.0,186.0" fill="none" stroke="#005ab5" stroke-width="2.2"/>
<line x1="70.0" y1="135.1" x2="584.0" y2="135.1" stroke="#e69f00" stroke-width="2" stroke-dasharray="6,4"/>
<polyline points="70.0,106.0 140.1,186.0 584.0,-320.7" fill="none" stroke="#1b202b" stroke-width="1.8"/>
</g>
<text x="350.4" y="61.1" text-anchor="middle" font-size="11.5" font-weight="700" fill="#005ab5">Wilson arch: z·√(p(1 − p)/20)</text>
<text x="266.3" y="151.1" font-size="11.5" font-weight="700" fill="#a85400">Wald band: z·√(5% × 95%/20) = 9.55 pp</text>
<text x="236.9" y="118" font-size="11.5" font-weight="700" fill="#1b202b">error V: |5% − p|</text>
<line x1="70.0" y1="186.0" x2="584.0" y2="186.0" stroke="#8a94a6"/>
<line x1="116.7" y1="186.0" x2="116.7" y2="190.0" stroke="#8a94a6"/>
<line x1="210.2" y1="186.0" x2="210.2" y2="190.0" stroke="#8a94a6"/>
<text x="210.2" y="203.0" text-anchor="middle" font-size="11" fill="#4a5263">20%</text>
<line x1="303.6" y1="186.0" x2="303.6" y2="190.0" stroke="#8a94a6"/>
<text x="303.6" y="203.0" text-anchor="middle" font-size="11" fill="#4a5263">40%</text>
<line x1="397.1" y1="186.0" x2="397.1" y2="190.0" stroke="#8a94a6"/>
<text x="397.1" y="203.0" text-anchor="middle" font-size="11" fill="#4a5263">60%</text>
<line x1="490.5" y1="186.0" x2="490.5" y2="190.0" stroke="#8a94a6"/>
<text x="490.5" y="203.0" text-anchor="middle" font-size="11" fill="#4a5263">80%</text>
<line x1="584.0" y1="186.0" x2="584.0" y2="190.0" stroke="#8a94a6"/>
<text x="584.0" y="203.0" text-anchor="middle" font-size="11" fill="#4a5263">100%</text>
<text x="584.0" y="219.0" text-anchor="end" font-size="11" fill="#4a5263">true rate p</text>
<line x1="120.9" y1="164.1" x2="120.9" y2="232" stroke="#005ab5" stroke-width="1" stroke-dasharray="2,3"/>
<line x1="227.1" y1="86.7" x2="227.1" y2="232" stroke="#005ab5" stroke-width="1" stroke-dasharray="2,3"/>
<line x1="95.5" y1="135.1" x2="95.5" y2="256" stroke="#e69f00" stroke-width="1" stroke-dasharray="2,3"/>
<line x1="184.7" y1="135.1" x2="184.7" y2="256" stroke="#e69f00" stroke-width="1" stroke-dasharray="2,3"/>
<circle cx="95.5" cy="135.1" r="4" fill="#e69f00" stroke="#fff" stroke-width="1.5"/>
<circle cx="184.7" cy="135.1" r="4" fill="#e69f00" stroke="#fff" stroke-width="1.5"/>
<circle cx="120.9" cy="164.1" r="4.5" fill="#005ab5" stroke="#fff" stroke-width="1.5"/>
<circle cx="227.1" cy="86.7" r="4.5" fill="#005ab5" stroke="#fff" stroke-width="1.5"/>
<text x="116.7" y="203.0" text-anchor="middle" font-size="11" fill="#4a5263" stroke="#fff" stroke-width="3" paint-order="stroke">0%</text>
<text x="8" y="242" font-size="12" font-weight="700" fill="#005ab5">Wilson</text>
<line x1="120.9" y1="238" x2="227.1" y2="238" stroke="#005ab5" stroke-width="7"/>
<text x="237.1" y="242" font-size="11.5" fill="#005ab5">[0.89%, 23.61%]: where the V meets the arch</text>
<text x="8" y="266" font-size="12" font-weight="700" fill="#a85400">Wald</text>
<line x1="95.5" y1="262" x2="184.7" y2="262" stroke="#e69f00" stroke-width="7"/>
<text x="237.1" y="266" font-size="11.5" fill="#a85400">[−4.55%, 14.55%]: where the V meets the flat band</text>
</svg>
<figcaption>For $k = 1$ of $n = 20$: a candidate $p$ is kept when the error $|\hat{p} - p|$ is at most $z$ standard errors. Wilson's standard error depends on $p$ (the arch), so its bounds are the two points where the V meets the arch; Wald fixes the standard error at $\hat{p}$ (the flat band), so its bounds sit symmetrically around $\hat{p}$ and can fall below $0\%$.</figcaption>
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

Evaluate the convex quadratic $Q(p) = (1 + z^2/n)p^2 - (2\hat{p} + z^2/n)p + \hat{p}^2$ at the two endpoints and at $\hat{p} \in [0, 1]$:
- $Q(0) = \hat{p}^2 \ge 0$,
- $Q(\hat{p}) = -\frac{z^2}{n}\,\hat{p}(1 - \hat{p}) \le 0$,
- $Q(1) = 1 + \frac{z^2}{n} - 2\hat{p} - \frac{z^2}{n} + \hat{p}^2 = (1 - \hat{p})^2 \ge 0$.
Because $Q$ is convex and $Q(\hat{p}) \le 0$, the point $\hat{p} \in [0, 1]$ lies between the two roots $r_1 \le r_2$; together with $Q(0) \ge 0$ and $Q(1) \ge 0$, this guarantees $0 \le r_1 \le \hat{p} \le r_2 \le 1$ for every $\hat{p} \in [0, 1]$ and every $n \ge 1$.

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
  <p class="w-what">You counted $k$ successes in $n$ trials. Two formulas, Wilson and Wald, each turn that count into a 95% range for the true rate (the two bars under the plot), answering which true rates fit the count. The plot shows how: the black V is the distance between a candidate true rate $p$ and your observed rate; $p$ is inside the Wilson range where the V is below the blue curve (the "arch"), and inside the Wald range where the V is below the flat dashed line.</p>
  <div class="w-how">
    <p class="w-how-title">How to use</p>
    <ol>
      <li>Press <b>Small sample (1 / 20)</b>: the plot is redrawn and the Wald bar runs past 0%, into impossible rates.</li>
      <li>Compare the blue Wilson bar with the orange Wald bar under the plot, then press <b>Boundary (0 / 25)</b> and <b>Project Bin 19 (127 / 1,050)</b>.</li>
      <li>Open <i>More controls</i> for more presets, to set $k$ and $n$ yourself ($k$ cannot exceed $n$), or to sweep a candidate true rate $p$ across the plot.</li>
    </ol>
    <details class="w-terms">
      <summary>Words used here (6)</summary>
      <dl>
        <dt>95% range (interval, CI)</dt><dd>A range built so that it contains the true value in about 95 of 100 repeats. The Wilson interval stays reliable for small counts and for rates near 0 or 1; Wald is the simple textbook formula.</dd>
        <dt>p̂ (p-hat)</dt><dd>Your observed rate, k / n.</dd>
        <dt>z</dt><dd>How many standard errors wide the interval is; 1.96 gives 95%.</dd>
        <dt>pp</dt><dd>Percentage points, the difference between two percentages (85% to 86% is +1 pp).</dd>
        <dt>Bin 19, 18, 17</dt><dd>Presets from the project: groups of about 1,050 training images, sorted by streak score; a success is an image whose most similar training image has the same label.</dd>
        <dt>Chance (11.12%)</dt><dd>How often two images picked at random share a label: the rate expected if labels were random.</dd>
      </dl>
    </details>
  </div>
  <div class="widget-controls" role="group" aria-label="Presets">
    <button type="button" class="btn" data-ww-preset="127,1050">Project Bin 19 (127 / 1,050)</button>
    <button type="button" class="btn" data-ww-preset="1,20">Small sample (1 / 20)</button>
    <button type="button" class="btn" data-ww-preset="0,25">Boundary (0 / 25)</button>
  </div>
  <details class="w-more">
    <summary>More controls</summary>
    <div class="widget-controls" role="group" aria-label="More presets">
      <button type="button" class="btn" data-ww-preset="199,1050">Bin 18 (199 / 1,050)</button>
      <button type="button" class="btn" data-ww-preset="667,1050">Bin 17 (667 / 1,050)</button>
      <button type="button" class="btn" data-ww-preset="25,25">All hits (25 / 25)</button>
    </div>
    <div class="widget-controls">
      <div class="control-group">
        <label for="ww-n"><span>Trials <code>n</code>:</span> <span data-ww-out="n">1,050</span></label>
        <input id="ww-n" type="range" min="1" max="1500" step="1" value="1050" data-ww="n">
      </div>
      <div class="control-group">
        <label for="ww-k"><span>Successes <code>k</code>:</span> <span data-ww-out="k">127</span></label>
        <input id="ww-k" type="range" min="0" max="1050" step="1" value="127" data-ww="k">
      </div>
    </div>
    <div class="widget-controls" role="group" aria-label="Candidate sweep">
      <button type="button" class="btn" data-ww-step="-1">◀ Prev</button>
      <button type="button" class="btn" data-ww-play aria-pressed="false">Play</button>
      <button type="button" class="btn" data-ww-step="1">Next ▶</button>
      <div class="control-group">
        <label for="ww-p"><span>Candidate true rate $p$:</span> <span data-ww-out="p"></span></label>
        <input id="ww-p" type="range" min="0" max="1000" step="1" value="500" data-ww="p">
      </div>
    </div>
    <p class="ww-check" aria-live="polite"></p>
  </details>
  <div class="ww-plot" tabindex="0" aria-label="Score geometry plot. Drag, or use the left and right arrow keys, to move the candidate true rate p.">
    <svg class="ww-svg" role="img" aria-label="Error V, Wilson arch and flat Wald band over candidate true rates p, with the resulting Wilson and Wald 95 percent intervals"></svg>
  </div>
  <div class="ww-legend">
    <span><i class="ww-sw ww-sw-err"></i>black V: distance from your rate, $|\hat{p} - p|$</span>
    <span><i class="ww-sw ww-sw-wi"></i>blue curve: Wilson limit, $z\sqrt{p(1-p)/n}$</span>
    <span><i class="ww-sw ww-sw-wa"></i>dashed: Wald limit, $z\sqrt{\hat{p}(1-\hat{p})/n}$</span>
    <span><i class="ww-sw ww-sw-ch"></i>chance <span data-ww-out="chance"></span></span>
    <span><i class="ww-sw ww-sw-imp"></i>impossible rates ($p < 0$ or $p > 1$)</span>
    <span>grey line: the candidate <i>p</i>; its green part is the room left under the blue curve</span>
  </div>
  <p class="w-notice" aria-live="polite"><span class="w-notice-label">What to notice:</span> <span class="w-notice-text"></span></p>
  <details class="w-explain">
    <summary>Explain more</summary>
    <p class="predict-prompt"><b>Predict:</b> Click the <i>Boundary (0 / 25)</i> preset. What happens to the Wald interval width versus the Wilson interval? Then press <i>Play</i> to sweep a candidate true rate $p$ across the plot and watch where the error V leaves the arch.</p>
    <div class="widget-readout"></div>
  <p class="ww-note">To see this range for all 20 groups of training images, with the chance line and the clean level, open the threshold explorer on the <a href="../step-2.html">Step 2</a> page.</p>
  <p class="takeaway"><b>Takeaway:</b> The Wilson bounds are the two values of $p$ where the error V meets the arch $z\sqrt{p(1-p)/n}$. The arch falls to zero at $0\%$ and $100\%$, so the bounds never leave $[0\%, 100\%]$. Wald uses a flat band fixed at $\hat{p}$: at large $n$ and moderate $p$ the two agree closely, but near $0\%$ or $100\%$ Wald spills into impossible rates or collapses to zero width.</p>
  <p class="w-why"><b>Why this matters for the project:</b> the project uses the Wilson range whenever it compares a nearest-neighbour match rate with the 11.12% chance level; for Bin 19 the range contains chance, so those images' labels cannot be told apart from random.</p>
  </details>
</section>

## 9. Runnable Python code

<p class="code-what"><strong>What this code shows:</strong> the Wilson 95% interval for the project's Bin 19, 127 same-label neighbours out of 1,050 images.</p>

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

[Wilson (1927)](../references.html#ref-wilson1927) · Applied to Step 1's `line_ratio` band diagnostics ([Step 1](../step-1.html)) and Step 2's train-only threshold derivation in `notebooks/02_split.ipynb` ([Step 2](../step-2.html)).
