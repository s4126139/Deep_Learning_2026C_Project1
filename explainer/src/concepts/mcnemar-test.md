---
title: McNemar's Test
topic: stats
step_link: step-2.html
step_label: Step 2
one_line: Exact two-sided paired test comparing two classifiers on the exact same validation images using only their disagreements b and c.
prereqs: hypothesis-tests-p-values
plain: McNemar's test compares two models on the same images. It ignores the images both models get right or both get wrong, and asks whether the images that only one of them gets right are split too unevenly to be a coin toss.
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
<svg viewBox="0 0 600 198" role="img" aria-label="The 2 by 2 table for the illustrative example: ties a = 3,880 and d = 508 are discarded, the m = b + c = 114 disagreements become fair coin flips under H0 so b follows Binomial(114, one half), and the exact two-sided p-value is the mass of both tails, at most 46 and at least 68, which is 0.0487">
  <defs><marker id="mcs-arr" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#4a5263"/></marker></defs>
  <g font-size="11" fill="#4a5263">
    <text x="105" y="30" text-anchor="middle" font-weight="700" fill="#1b202b">M2 right</text>
    <text x="195" y="30" text-anchor="middle" font-weight="700" fill="#1b202b">M2 wrong</text>
    <text x="54" y="70" text-anchor="end" font-weight="700" fill="#1b202b">M1 right</text>
    <text x="54" y="128" text-anchor="end" font-weight="700" fill="#1b202b">M1 wrong</text>
  </g>
  <rect x="60" y="38" width="90" height="58" fill="#f0f2f5" stroke="#b8c1ce"/>
  <rect x="150" y="96" width="90" height="58" fill="#f0f2f5" stroke="#b8c1ce"/>
  <rect x="151" y="39" width="88" height="56" fill="#fdf1f3" stroke="#c8102e" stroke-width="2"/>
  <rect x="61" y="97" width="88" height="56" fill="#fdf1f3" stroke="#c8102e" stroke-width="2"/>
  <g font-size="11" text-anchor="middle">
    <text x="105" y="64" fill="#4a5568">a = 3,880</text><text x="105" y="80" fill="#4a5263">both right</text>
    <text x="195" y="64" font-weight="700" fill="#c8102e">b = 46</text><text x="195" y="80" fill="#1b202b">only M1 right</text>
    <text x="105" y="122" font-weight="700" fill="#c8102e">c = 68</text><text x="105" y="138" fill="#1b202b">only M2 right</text>
    <text x="195" y="122" fill="#4a5568">d = 508</text><text x="195" y="138" fill="#4a5263">both wrong</text>
  </g>
  <text x="150" y="190" text-anchor="middle" font-size="11" fill="#4a5263">ties a + d = 4,388 carry no information</text>
  <path d="M240,67 C256,67 258,84 272,86" fill="none" stroke="#4a5263" stroke-width="1.4" marker-end="url(#mcs-arr)"/>
  <path d="M105,153 C112,182 250,178 272,114" fill="none" stroke="#4a5263" stroke-width="1.4" marker-end="url(#mcs-arr)"/>
  <g font-size="11" fill="#1b202b">
    <text x="278" y="80" font-weight="700" font-size="12">m = b + c = 114</text>
    <text x="278" y="98">If H<tspan baseline-shift="sub" font-size="75%">0</tspan> holds, each one</text>
    <text x="278" y="113">is a fair coin flip:</text>
    <text x="278" y="131" font-weight="700" fill="#005ab5">b ~ Binomial(114, ½)</text>
  </g>
  <line x1="410" y1="104" x2="434" y2="104" stroke="#4a5263" stroke-width="1.4" marker-end="url(#mcs-arr)"/>
  <path d="M440.3 150v-0.0h2.89v0.0zM443.8 150v-0.1h2.89v0.1zM447.3 150v-0.1h2.89v0.1zM450.8 150v-0.2h2.89v0.2zM454.3 150v-0.4h2.89v0.4zM457.7 150v-0.8h2.89v0.8zM461.2 150v-1.3h2.89v1.3zM464.7 150v-2.2h2.89v2.2zM468.2 150v-3.6h2.89v3.6zM471.7 150v-5.6h2.89v5.6zM475.2 150v-8.4h2.89v8.4z" fill="#c8102e"/>
  <path d="M478.7 150v-12.2h2.89v12.2zM482.2 150v-17.0h2.89v17.0zM485.6 150v-22.9h2.89v22.9zM489.1 150v-29.8h2.89v29.8zM492.6 150v-37.4h2.89v37.4zM496.1 150v-45.3h2.89v45.3zM499.6 150v-53.0h2.89v53.0zM503.1 150v-59.9h2.89v59.9zM506.6 150v-65.3h2.89v65.3zM510.1 150v-68.8h2.89v68.8zM513.6 150v-70.0h2.89v70.0zM517.0 150v-68.8h2.89v68.8zM520.5 150v-65.3h2.89v65.3zM524.0 150v-59.9h2.89v59.9zM527.5 150v-53.0h2.89v53.0zM531.0 150v-45.3h2.89v45.3zM534.5 150v-37.4h2.89v37.4zM538.0 150v-29.8h2.89v29.8zM541.5 150v-22.9h2.89v22.9zM545.0 150v-17.0h2.89v17.0zM548.4 150v-12.2h2.89v12.2z" fill="#9bc0e6"/>
  <path d="M551.9 150v-8.4h2.89v8.4zM555.4 150v-5.6h2.89v5.6zM558.9 150v-3.6h2.89v3.6zM562.4 150v-2.2h2.89v2.2zM565.9 150v-1.3h2.89v1.3zM569.4 150v-0.8h2.89v0.8zM572.9 150v-0.4h2.89v0.4zM576.3 150v-0.2h2.89v0.2zM579.8 150v-0.1h2.89v0.1zM583.3 150v-0.1h2.89v0.1zM586.8 150v-0.0h2.89v0.0z" fill="#c8102e"/>
  <line x1="440" y1="150" x2="590" y2="150" stroke="#8a94a6"/>
  <g font-size="11" text-anchor="middle">
    <text x="476.6" y="164" font-weight="700" fill="#c8102e">≤ 46</text>
    <text x="515" y="164" fill="#4a5263">57</text>
    <text x="553.4" y="164" font-weight="700" fill="#c8102e">≥ 68</text>
    <text x="515" y="56" font-weight="700" font-size="12" fill="#c8102e">p = 2 · P(X ≤ 46)</text>
    <text x="515" y="72" font-weight="700" fill="#c8102e">= 0.0487</text>
    <text x="515" y="182" fill="#4a5263">both tails count</text>
  </g>
</svg>
<figcaption>The illustrative table from section 3: the ties $a$ and $d$ drop out, the $114$ disagreements become fair coin flips under $H_0$, and $p$ is the red mass in both tails of $\operatorname{Binomial}(114, \tfrac{1}{2})$.</figcaption>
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
   $$p = 2 \sum_{i=0}^{46} \binom{114}{i} 2^{-114} = 2 \times 0.024362 = \mathbf{0.0487} \approx 0.049.$$
   Just below $0.05$ — yet notice that shifting just 2 images to $b = 46, c = 66$ ($m = 112$) gives:
2. **$b = 46, c = 66$ ($m = 112, k = 46$):**
   $$p = 2 \sum_{i=0}^{46} \binom{112}{i} 2^{-112} = 2 \times 0.036063 = \mathbf{0.0721}.$$
   That fragility—together with a $+0.49\text{ pp}$ gap sitting inside rule 3's $0.5\text{ pp}$ tie band—is why our [Step 2](../step-2.html) protocol settles a single-run comparison only when $p < 0.05$ and the gap is at least $1\text{ pp}$; every other outcome runs **5 paired seeds** (rule 2), and any mean gap under $0.5\text{ pp}$ is a tie (rule 3).

## 8. Try it: Exact Two-Sided McNemar Coin Demo

<section class="widget-card" data-widget="mcnemar-demo">
  <div class="widget-head">
    <h3>Interactive McNemar Coin Demo</h3>
    <button type="button" class="btn-reset">Reset</button>
  </div>
  <p class="w-what">Two models are scored on the same validation images (illustrative numbers). $b$ counts the images only Model 1 gets right, $c$ those only Model 2 gets right. It answers whether one model is really better: if the models were equally good, each of these images would be a fair coin flip between them, and McNemar's test asks how likely a split as uneven as $b$ against $c$ would then be.</p>
  <div class="w-how">
    <p class="w-how-title">How to use</p>
    <ol>
      <li>Drag the <b>c</b> slider down from 68 to 66: the red tails at both ends of the chart grow.</li>
      <li>Watch the gauge: the red tails add up to the $p$-value (how often a split at least this uneven would happen by luck alone if the models were equally good), compared with the 0.05 cut-off.</li>
      <li>Open <i>More controls</i> for presets, or press <b>Next term ▶</b> to add the red bars one at a time.</li>
    </ol>
    <details class="w-terms">
      <summary>Words used here (5)</summary>
      <dl>
        <dt>H0 (null hypothesis)</dt><dd>The assumption that the two models are equally good; the bars show how likely each value of $b$ would then be, like heads in $b + c$ fair coin flips.</dd>
        <dt>Two-sided</dt><dd>Both tails are added, because either model could have been the one ahead.</dd>
        <dt>α = 0.05</dt><dd>The cut-off below which a p-value counts as too unlikely to be luck.</dd>
        <dt>pp, ties</dt><dd>pp = percentage points, the difference between two percentages. Ties are images both models get right or both get wrong; they carry no information.</dd>
        <dt>5 seeds</dt><dd>Five trainings of each model that differ only in their random start.</dd>
      </dl>
    </details>
  </div>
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
  <details class="w-more">
    <summary>More controls</summary>
    <div class="widget-controls" role="group" aria-label="Presets">
      <button type="button" class="btn" data-mc-preset="46,68">46 / 68 (p = 0.0487)</button>
      <button type="button" class="btn" data-mc-preset="46,66">46 / 66 (p = 0.0721)</button>
      <button type="button" class="btn" data-mc-preset="1,9">1 / 9 (p = 0.0215)</button>
      <button type="button" class="btn" data-mc-preset="57,57">57 / 57 (b = c)</button>
      <button type="button" class="btn" data-mc-preset="0,0">0 / 0 (no disagreements)</button>
    </div>
    <div class="widget-controls" role="group" aria-label="Tail sum">
      <button type="button" class="btn" data-mc-step="-1">◀ Prev term</button>
      <button type="button" class="btn" data-mc-play aria-pressed="false">Play</button>
      <button type="button" class="btn" data-mc-step="1">Next term ▶</button>
    </div>
  </details>
  <div class="s2-plot" tabindex="0" aria-label="Binomial distribution of b under a fair coin with both tails shaded. Left and right arrow keys remove or add one tail term.">
    <svg class="mc-svg" role="img" aria-label="Exact Binomial(b + c, one half) distribution with both tails at least as lopsided as the observed b and c shaded red, and a p-value gauge against alpha 0.05"></svg>
  </div>
  <p class="w-legend"><span><i class="sw" style="--c:var(--train-bd)"></i>blue: splits less uneven than yours</span><span><i class="sw" style="--c:var(--noise)"></i>red: splits at least as uneven (the tails)</span><span><i class="sw" style="--c:var(--noise-bg);outline:1px solid var(--noise)"></i>pale red: tail bars not yet added</span><span><i class="sw dash" style="--c:var(--ink)"></i>gauge: the 0.05 cut-off</span></p>
  <p class="w-notice" aria-live="polite"><span class="w-notice-label">What to notice:</span> <span class="w-notice-text"></span></p>
  <details class="w-explain">
    <summary>Explain more</summary>
    <p class="predict-prompt"><b>Predict:</b> Move <code>c</code> from <code>68</code> down to <code>66</code> (keeping <code>b = 46</code>). Does the exact two-sided $p$-value stay below $0.05$?</p>
    <div class="widget-readout"></div>
  <p class="takeaway"><b>Takeaway:</b> McNemar is <b>two-sided</b>: it adds both tails ($\le \min(b, c)$ and $\ge \max(b, c)$), because either model could have been ahead. It tests two specific trained models (checkpoints) on one set of images, not training randomness, so even when $p < 0.05$ on one seed the project still runs 5 seeds for gaps under about 1 pp.</p>
  <p class="w-why"><b>Why this matters for the project:</b> two models are always compared on the same validation images, and this test is the fixed rule for deciding whether the gap between them counts as real or could be luck.</p>
  </details>
</section>

## 9. Runnable Python code

<p class="code-what"><strong>What this code shows:</strong> the exact two-sided McNemar $p$-value for the two illustrative pairs, 46 against 68 and 46 against 66.</p>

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
