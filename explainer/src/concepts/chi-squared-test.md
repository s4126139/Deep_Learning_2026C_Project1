---
title: Chi-Squared (χ²) Test
topic: stats
step_link: step-1.html
step_label: Steps 1–2
one_line: Comparing observed class counts against expected shares to check whether a band looks structured or randomly labelled.
prereqs: hypothesis-tests-p-values
plain: The chi-squared test checks whether counts spread over categories, such as images per class, look like what chance alone would give. It adds up how far each observed count is from the count expected by chance, measured relative to that expected count.
---

## 1. Why it matters here

Both [Step 1](../step-1.html) and [Step 2](../step-2.html) use Pearson's $\chi^2$ goodness-of-fit test (with $8$ degrees of freedom and $5\%$ critical cutoff $15.51$) to test whether the nine letter labels inside each `line_ratio` band match the overall dataset shares. Clean bands explode to $\chi^2 > 100\text{–}3{,}864$, while high-streak Bin 19 drops to $\chi^2 = 5.8 < 15.51$.

## 2. Prerequisites

[Hypothesis Tests & p-Values](hypothesis-tests-p-values.html) · [Probability & Random Variables](probability-random-variables.html).

## 3. Concrete example

Take the 1,050 training images in Bin 19 (`line_ratio > 2.7595`). If their labels were assigned independently of the image, each class $c$ should appear roughly $E_c = 1{,}050 \times p_{c,\text{train}}$ times (about $107\text{–}122$ per class). The actual counts in Bin 19 are `a: 106, b: 122, c: 117, d: 115, e: 112, f: 122, g: 106, h: 130, k: 120` — all right near expectation! Compare that with Bin 17 (`(2.16, 2.40]`), where classes `d` and `g` surge dramatically and push $\chi^2$ up to $1{,}528.4$.

<figure class="stf">
<svg viewBox="0 0 600 282" font-size="11.5" fill="#4a5263" role="img" aria-label="Train Bin 19, 1,050 images. For each class a to k, a bar shows the observed count and a black marker the expected count, 1,050 times the class's training share: a 106 vs 116.7, b 122 vs 117.8, c 117 vs 120.6, d 115 vs 115.8, e 112 vs 107.3, f 122 vs 116.6, g 106 vs 122.2, h 130 vs 115.3, k 120 vs 117.7. Below, each class's contribution (O − E) squared over E; they add to chi-squared 5.79, below the 15.51 cutoff.">
<rect x="96" y="10" width="14" height="12" fill="#005ab5"/>
<text x="116" y="20">observed <tspan class="m">O</tspan><tspan baseline-shift="sub" font-size="11" class="m">c</tspan> (Train Bin 19, <tspan class="m">n</tspan> = 1,050)</text>
<line x1="356" y1="16" x2="378" y2="16" stroke="#1b202b" stroke-width="3"/>
<text x="384" y="20">expected <tspan class="m">E</tspan><tspan baseline-shift="sub" font-size="11" class="m">c</tspan> = 1,050 × training share</text>
<path d="M84,78 H576 M84,123 H576" stroke="#e6eaf0"/>
<text x="80" y="82" text-anchor="end">100</text>
<text x="80" y="127" text-anchor="end">50</text>
<text x="80" y="172" text-anchor="end">0</text>
<g fill="#005ab5">
<rect x="88" y="72.6" width="32" height="95.4"/><rect x="144" y="58.2" width="32" height="109.8"/><rect x="200" y="62.7" width="32" height="105.3"/>
<rect x="256" y="64.5" width="32" height="103.5"/><rect x="312" y="67.2" width="32" height="100.8"/><rect x="368" y="58.2" width="32" height="109.8"/>
<rect x="424" y="72.6" width="32" height="95.4"/><rect x="480" y="51" width="32" height="117"/><rect x="536" y="60" width="32" height="108"/>
</g>
<g font-size="11" font-weight="700" fill="#fff" text-anchor="middle">
<text x="104" y="160">106</text><text x="160" y="160">122</text><text x="216" y="160">117</text><text x="272" y="160">115</text><text x="328" y="160">112</text>
<text x="384" y="160">122</text><text x="440" y="160">106</text><text x="496" y="160">130</text><text x="552" y="160">120</text>
</g>
<g stroke="#1b202b" stroke-width="3">
<path d="M81,62.9 h46 M137,62 h46 M193,59.4 h46 M249,63.8 h46 M305,71.4 h46 M361,63.1 h46 M417,58 h46 M473,64.3 h46 M529,62.1 h46"/>
</g>
<line x1="84" y1="168" x2="576" y2="168" stroke="#8a94a6"/>
<g font-size="12.5" font-weight="700" fill="#1b202b" text-anchor="middle">
<text x="104" y="185">a</text><text x="160" y="185">b</text><text x="216" y="185">c</text><text x="272" y="185">d</text><text x="328" y="185">e</text>
<text x="384" y="185">f</text><text x="440" y="185">g</text><text x="496" y="185">h</text><text x="552" y="185">k</text>
</g>
<text x="80" y="185" text-anchor="end">class</text>
<text x="80" y="203" text-anchor="end" font-size="13" fill="#1b202b"><tspan class="m">E</tspan><tspan baseline-shift="sub" font-size="11" class="m">c</tspan></text>
<g text-anchor="middle" fill="#1b202b">
<text x="104" y="203">116.7</text><text x="160" y="203">117.8</text><text x="216" y="203">120.6</text><text x="272" y="203">115.8</text><text x="328" y="203">107.3</text>
<text x="384" y="203">116.6</text><text x="440" y="203">122.2</text><text x="496" y="203">115.3</text><text x="552" y="203">117.7</text>
</g>
<g fill="#4a5568">
<rect x="94" y="226.2" width="20" height="9.8"/><rect x="150" y="234.5" width="20" height="1.5"/><rect x="206" y="234.9" width="20" height="1.1"/>
<rect x="262" y="235.5" width="20" height="0.5"/><rect x="318" y="234" width="20" height="2"/><rect x="374" y="233.5" width="20" height="2.5"/>
<rect x="430" y="214.5" width="20" height="21.5"/><rect x="486" y="217.2" width="20" height="18.8"/><rect x="542" y="235.5" width="20" height="0.5"/>
</g>
<line x1="84" y1="236" x2="576" y2="236" stroke="#8a94a6"/>
<text x="80" y="232" text-anchor="end" font-size="12.5" fill="#1b202b">(<tspan class="m">O</tspan> − <tspan class="m">E</tspan>)²</text>
<text x="80" y="248" text-anchor="end" font-size="12.5" fill="#1b202b">÷ <tspan class="m">E</tspan></text>
<g text-anchor="middle" fill="#1b202b">
<text x="104" y="250">0.985</text><text x="160" y="250">0.148</text><text x="216" y="250">0.109</text><text x="272" y="250">0.005</text><text x="328" y="250">0.204</text>
<text x="384" y="250">0.253</text><text x="440" y="250" font-weight="700">2.153</text><text x="496" y="250" font-weight="700">1.882</text><text x="552" y="250">0.046</text>
</g>
<text x="330" y="274" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1b202b"><tspan class="m">χ</tspan>² = 0.985 + 0.148 + … + 0.046 = 5.79 &lt; 15.51 (df = 8), <tspan class="m">p</tspan> = 0.67</text>
</svg>
<figcaption>Train Bin 19: each class has its own expected count $E_c = 1{,}050 \times p_{c,\text{train}}$, from about $107$ (class `e`) to $122$ (class `g`). Bars stay close to their markers; only `g` (short by $16$) and `h` (over by $15$) contribute more than $1$ to $\chi^2 = 5.79$.</figcaption>
</figure>

## 4. Schematic

Every cell contributes its squared surprise divided by its expected size; summing across all $K$ categories gives one non-negative score whose expected value under $H_0$ equals the degrees of freedom $K - 1$.

<figure class="stf">
<svg viewBox="0 0 600 234" font-size="11.5" fill="#4a5263" role="img" aria-label="The chi-squared distribution with 8 degrees of freedom, mean 8. Bin 19's nine contributions laid end to end reach 5.79; the area to the right of 5.79 is p = 0.67. The 5% cutoff 15.51 leaves a red tail of 0.05. Step 1 bands sit at 3.2, 7.4 and 16.5; Bin 17's 1,528.4 is far off the scale.">
<text x="50" y="18" font-size="12.5" font-weight="700" fill="#1b202b">If labels ignore the image: <tspan class="m">χ</tspan>² follows <tspan class="m">χ</tspan>²(8)</text>
<path d="M200.4,150 L200.4,40.4 L213.6,40.6 L226.8,42.9 L240.0,46.9 L253.2,52.1 L266.4,58.3 L279.6,65.0 L292.8,72.0 L306.0,79.1 L319.2,86.0 L332.4,92.7 L345.6,99.0 L358.8,104.9 L372.0,110.3 L385.2,115.3 L398.4,119.8 L411.6,123.8 L424.8,127.3 L438.0,130.5 L451.2,133.3 L464.4,135.7 L477.6,137.8 L490.8,139.6 L504.0,141.2 L517.2,142.6 L530.4,143.7 L543.6,144.7 L556.8,145.6 L570.0,146.3 L570,150 Z" fill="#dbe8f6"/>
<path d="M453.2,150 L453.2,133.7 L467.8,136.3 L482.4,138.5 L497.0,140.4 L511.6,142.0 L526.2,143.4 L540.8,144.5 L555.4,145.5 L570.0,146.3 L570,150 Z" fill="#c8102e"/>
<path d="M50.0,150.0 L63.0,149.0 L76.0,143.8 L89.0,133.7 L102.0,120.0 L115.0,104.3 L128.0,88.5 L141.0,73.9 L154.0,61.6 L167.0,52.0 L180.0,45.3 L193.0,41.4 L206.0,40.2 L219.0,41.3 L232.0,44.3 L245.0,48.7 L258.0,54.3 L271.0,60.6 L284.0,67.3 L297.0,74.3 L310.0,81.2 L323.0,88.0 L336.0,94.5 L349.0,100.6 L362.0,106.3 L375.0,111.5 L388.0,116.3 L401.0,120.6 L414.0,124.5 L427.0,127.9 L440.0,130.9 L453.0,133.6 L466.0,136.0 L479.0,138.0 L492.0,139.8 L505.0,141.3 L518.0,142.7 L531.0,143.8 L544.0,144.8 L557.0,145.6 L570.0,146.3" fill="none" stroke="#005ab5" stroke-width="2"/>
<line x1="258" y1="50" x2="258" y2="150" stroke="#005ab5" stroke-dasharray="4,3"/>
<text x="263" y="46" fill="#005ab5">mean = df = 8</text>
<text x="330" y="126" font-weight="700" fill="#005ab5"><tspan class="m">p</tspan> = 0.67</text>
<text x="330" y="140" fill="#005ab5">(area right of 5.79)</text>
<line x1="200.4" y1="30" x2="200.4" y2="150" stroke="#1b202b" stroke-width="1.6"/>
<text x="194" y="34" text-anchor="end" font-weight="700" fill="#1b202b">Bin 19: 5.79</text>
<line x1="453.2" y1="96" x2="453.2" y2="150" stroke="#c8102e" stroke-width="1.4" stroke-dasharray="3,2"/>
<text x="453.2" y="90" text-anchor="middle" font-weight="700" fill="#c8102e">cutoff 15.51</text>
<text x="512" y="126" text-anchor="middle" fill="#c8102e"><tspan class="m">α</tspan> = 0.05</text>
<line x1="40" y1="150" x2="576" y2="150" stroke="#8a94a6"/>
<path d="M50,150 v4 M180,150 v4 M258,150 v4 M310,150 v4 M440,150 v4 M570,150 v4" stroke="#8a94a6"/>
<text x="50" y="166" text-anchor="middle">0</text>
<text x="180" y="166" text-anchor="middle">5</text>
<text x="258" y="166" text-anchor="middle" font-weight="700" fill="#005ab5">8</text>
<text x="310" y="166" text-anchor="middle">10</text>
<text x="440" y="166" text-anchor="middle">15</text>
<text x="570" y="166" text-anchor="middle">20</text>
<g fill="#fff" stroke="#4a5568" stroke-width="1.4"><polygon points="133.2,152 128.7,160 137.7,160"/><polygon points="242.4,152 237.9,160 246.9,160"/><polygon points="479,152 474.5,160 483.5,160"/></g>
<text x="128" y="182" text-anchor="middle">Step 1 (2.6, 2.8]: 3.2</text>
<text x="250" y="182" text-anchor="middle">Step 1 &gt; 2.8: 7.4</text>
<text x="479" y="182" text-anchor="middle">Step 1 (2.5, 2.6]: 16.5</text>
<g>
<rect x="50" y="194" width="25.6" height="14" fill="#005ab5"/><rect x="75.6" y="194" width="3.9" height="14" fill="#9bc0e6"/><rect x="79.5" y="194" width="2.8" height="14" fill="#005ab5"/>
<rect x="82.3" y="194" width="0.4" height="14" fill="#9bc0e6"/><rect x="82.4" y="194" width="5.3" height="14" fill="#005ab5"/><rect x="87.7" y="194" width="6.6" height="14" fill="#9bc0e6"/>
<rect x="94.3" y="194" width="56" height="14" fill="#005ab5"/><rect x="150.3" y="194" width="48.9" height="14" fill="#9bc0e6"/><rect x="199.2" y="194" width="1.2" height="14" fill="#005ab5"/>
</g>
<g font-weight="700" text-anchor="middle"><text x="62.8" y="205" fill="#fff">a</text><text x="122.3" y="205" fill="#fff">g</text><text x="174.8" y="205" fill="#1b202b">h</text></g>
<text x="208" y="205" fill="#1b202b">Bin 19's nine contributions, end to end, reach 5.79</text>
<text x="576" y="226" text-anchor="end" fill="#c8102e">Bin 17: <tspan class="m">χ</tspan>² = 1,528.4, far off this scale →</text>
</svg>
<figcaption>The nine per-class contributions from the Bin 19 table, laid end to end on the $\chi^2$ axis, land at $5.79$, close to the typical value $8$ when labels carry no signal. Only scores beyond the $15.51$ cutoff, the red tail holding $5\%$ of the distribution, reject $H_0$.</figcaption>
</figure>

## 5. Formal definition

For $n$ independent observations falling into $K$ mutually exclusive categories with null probabilities $p_1, \dots, p_K$ ($\sum_c p_c = 1$), let $O_c$ be the observed count and $E_c = n p_c$ the expected count in category $c$:
$$\chi^2 = \sum_{c=1}^{K} \frac{(O_c - E_c)^2}{E_c}.$$
Under $H_0$ (for large $E_c \ge 5$), $\chi^2$ follows a chi-squared distribution with **degrees of freedom** $\text{df} = K - 1$.

For an $R \times C$ **contingency table** (used in Step 1 for 9 classes $\times$ 2 line-direction groups: whether the brightest line lies within $22.5^\circ$ of horizontal or not), $E_{rc} = (\text{row}_r \cdot \text{col}_c) / n$, $\text{df} = (R - 1)(C - 1) = 8$, and **Cramér's $V$** rescales $\chi^2$ into $[0, 1]$:
$$V = \sqrt{\frac{\chi^2}{n \cdot \min(R - 1, C - 1)}}.$$

## 6. Why divide by $E_c$, and why $\text{df} = K - 1$? {toc="Why divide by the expected count"}

1. Each count $O_c \sim \operatorname{Binomial}(n, p_c)$ has mean $E_c = np_c$ and variance $np_c(1 - p_c) \approx E_c$ (when $p_c$ is modest).
2. Standardising $O_c$ gives $Z_c \approx (O_c - E_c)/\sqrt{E_c}$, so $(O_c - E_c)^2 / E_c \approx Z_c^2$.
3. Because the total count is fixed ($\sum_{c=1}^K O_c = n$), the $K$ standardised terms $Z_c$ are constrained rather than independent — once you know $K - 1$ counts, the last count is forced automatically — so the sum is equivalent in distribution to $K - 1$ independent squared standard normals!
4. A sum of $\text{df}$ independent standard normal squares defines the $\chi^2_{\text{df}}$ distribution with mean $\text{df}$ (here $8$) and 95th percentile $15.507 \approx 15.51$.

## 7. Worked example (Project 1 Train Bin 19 vs Step 1 bands)

Using the exact Train Bin 19 counts (`notebooks/02_split.ipynb` Cell 14) and overall training class shares $p_{c,\text{train}}$ (`n = 1,050`):
- `a`: $O = 106, E = 116.72 \implies (106 - 116.72)^2 / 116.72 = 0.985$
- `g`: $O = 106, E = 122.22 \implies (106 - 122.22)^2 / 122.22 = 2.153$
- `h`: $O = 130, E = 115.27 \implies (130 - 115.27)^2 / 115.27 = 1.882$
- Summing all 9 classes yields **$\chi^2 = 5.79 \approx 5.8$** (well below $15.51$, $p = 0.67$).

Across Step 1's float32 bands (`01_eda.ipynb`): `(2.5, 2.6]` gave $\chi^2 = 16.5 > 15.5$ (still rejected the overall class shares, with excess `d` and `g`), whereas `(2.6, 2.8]` dropped to $\chi^2 = 3.2$ and `> 2.8` gave $\chi^2 = 7.4$.

## 8. Runnable Python code

<p class="code-what"><strong>What this code shows:</strong> the chi-squared test of Bin 19's class counts against the training class shares.</p>

```python
import numpy as np
from scipy.stats import chisquare, chi2

obs = np.array([106, 122, 117, 115, 112, 122, 106, 130, 120])
# Train class shares from artifacts/split.json (20,996 images)
tr_n = np.array([2334, 2356, 2412, 2315, 2146, 2331, 2444, 2305, 2353])
exp = obs.sum() * (tr_n / tr_n.sum())
stat, pval = chisquare(obs, f_exp=exp)
print(f"chi2={stat:.2f}, p={pval:.3f}, 5% crit (df=8)={chi2.ppf(0.95, 8):.2f}")
# chi2=5.79, p=0.671, 5% crit (df=8)=15.51
```

## 9. Common misconceptions

- **"Passing $\chi^2$ (small $\chi^2$) proves labels are random."** False — a clean subset with balanced classes also has small $\chi^2$! That is why we combined $\chi^2$ with 1-NN same-label rate and line-direction contingency tests.
- **"$\chi^2$ works on raw percentages."** Never plug percentages into $\chi^2$: multiplying all counts by 10 multiplies $\chi^2$ by 10. Always use raw integer counts.
- **"You can always split a table into more columns for extra detail."** Only if expected cell counts stay large ($E_{rc} \ge 5$). An earlier $9 \times 4$ version of Step 1's direction test (four $45^\circ$ sectors, $\text{df} = 24$) had expected counts near zero above `line_ratio = 2.0`, because almost every bright streak is near-horizontal — breaking the $\chi^2$ approximation. Collapsing to $9 \times 2$ (within $22.5^\circ$ of horizontal vs other, $\text{df} = 8$) fixes those sparse cells cleanly.

## 10. Exercises

<details>
<summary>Exercise 1: If a band of $n = 900$ images had 100 images per class under uniform $p_c = 1/9$, what is $\chi^2$? What if class `g` had 140 and class `e` had 60?</summary>

Exact equality gives $\chi^2 = 0$. Shifting 40 from `e` to `g` gives $(140 - 100)^2/100 + (60 - 100)^2/100 = 16 + 16 = 32.0 > 15.51$ ($p < 0.0001$).

</details>

<details>
<summary>Exercise 2: Why did pooling all images above `line_ratio > 2.5` in Step 1 risk hiding signal?</summary>

Because `(2.5, 2.6]` alone rejected the overall class shares ($\chi^2 = 16.5 > 15.5$, 1-NN $17.6\%$), while the much larger tail `> 2.6` (2,124 images) diluted that signal if pooled together.

</details>

## 11. Sources

Standard multinomial goodness-of-fit test derived above; applied to Step 1 and Step 2 noise audits in `notebooks/01_eda.ipynb` and `notebooks/02_split.ipynb`.
