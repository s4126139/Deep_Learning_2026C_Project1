---
title: Chi-Squared (χ²) Test
topic: stats
step_link: step-1.html
step_label: Steps 1–2
one_line: Comparing observed class counts against expected shares to check whether a band looks structured or randomly labelled.
prereqs: hypothesis-tests-p-values
---

## 1. Why it matters here

Both [Step 1](../step-1.html) and [Step 2](../step-2.html) use Pearson's $\chi^2$ goodness-of-fit test (with $8$ degrees of freedom and $5\%$ critical cutoff $15.51$) to test whether the nine letter labels inside each `line_ratio` band match the overall dataset shares. Clean bands explode to $\chi^2 > 100\text{–}3{,}864$, while high-streak Bin 19 drops to $\chi^2 = 5.8 < 15.51$.

## 2. Prerequisites

[Hypothesis Tests & p-Values](hypothesis-tests-p-values.html) · [Probability & Random Variables](probability-random-variables.html).

## 3. Concrete example

Take the 1,050 training images in Bin 19 (`line_ratio > 2.7595`). If their labels were assigned independently of the image, each class $c$ should appear roughly $E_c = 1{,}050 \times p_{c,\text{train}}$ times (about $107\text{–}122$ per class). The actual counts in Bin 19 are `a: 106, b: 122, c: 117, d: 115, e: 112, f: 122, g: 106, h: 130, k: 120` — all right near expectation! Compare that with Bin 17 (`(2.16, 2.40]`), where classes `d` and `g` surge dramatically and push $\chi^2$ up to $1{,}528.4$.

<figure>
<svg viewBox="0 0 600 165" role="img" aria-label="Bar chart of Bin 19 observed class counts hovering close to the dashed expected line, giving a small chi-squared of 5.8">
  <rect x="44" y="20" width="536" height="108" fill="#f8fafc" stroke="#d6dce6"/>
  <line x1="44" y1="54" x2="580" y2="54" stroke="#c8102e" stroke-dasharray="5,3" stroke-width="1.6"/>
  <text x="54" y="45" font-size="11" font-weight="700" fill="#c8102e">Expected E_c ≈ 107–122 per class (random shares)</text>
  <!-- 9 bars for a..k: 106,122,117,115,112,122,106,130,120 scaled by 0.62 px/count from y=128 -->
  <rect x="62"  y="62" width="38" height="66" fill="#005ab5"/>
  <rect x="118" y="52" width="38" height="76" fill="#005ab5"/>
  <rect x="174" y="55" width="38" height="73" fill="#005ab5"/>
  <rect x="230" y="57" width="38" height="71" fill="#005ab5"/>
  <rect x="286" y="59" width="38" height="69" fill="#005ab5"/>
  <rect x="342" y="52" width="38" height="76" fill="#005ab5"/>
  <rect x="398" y="62" width="38" height="66" fill="#005ab5"/>
  <rect x="454" y="47" width="38" height="81" fill="#005ab5"/>
  <rect x="510" y="54" width="38" height="74" fill="#005ab5"/>
  <text x="81"  y="144" text-anchor="middle" font-size="11.5" font-weight="600">a</text>
  <text x="137" y="144" text-anchor="middle" font-size="11.5" font-weight="600">b</text>
  <text x="193" y="144" text-anchor="middle" font-size="11.5" font-weight="600">c</text>
  <text x="249" y="144" text-anchor="middle" font-size="11.5" font-weight="600">d</text>
  <text x="305" y="144" text-anchor="middle" font-size="11.5" font-weight="600">e</text>
  <text x="361" y="144" text-anchor="middle" font-size="11.5" font-weight="600">f</text>
  <text x="417" y="144" text-anchor="middle" font-size="11.5" font-weight="600">g</text>
  <text x="473" y="144" text-anchor="middle" font-size="11.5" font-weight="600">h</text>
  <text x="529" y="144" text-anchor="middle" font-size="11.5" font-weight="600">k</text>
  <text x="312" y="160" text-anchor="middle" font-size="11.5" fill="#4a5263">Train Bin 19 (n = 1,050): χ² = 5.8 (&lt; 15.51 cutoff, p = 0.67)</text>
</svg>
<figcaption>In Train Bin 19, observed counts hug the expected class shares, producing $\chi^2 = 5.8$.</figcaption>
</figure>

## 4. Schematic

Every cell contributes its squared surprise divided by its expected size; summing across all $K$ categories gives one non-negative score whose expected value under $H_0$ equals the degrees of freedom $K - 1$.

<figure>
<svg viewBox="0 0 580 96" role="img" aria-label="Schematic: Observed O_c minus Expected E_c, squared and divided by E_c, summed to chi-squared compared with df equals K minus 1">
  <rect x="10" y="18" width="166" height="60" rx="7" fill="#eef5fc" stroke="#005ab5"/>
  <text x="93" y="43" text-anchor="middle" font-weight="700" font-size="12" fill="#005ab5">Per-class surprise</text>
  <text x="93" y="63" text-anchor="middle" font-size="11.5" fill="#1b202b">(O_c − E_c)² / E_c</text>

  <line x1="176" y1="48" x2="212" y2="48" stroke="#4a5263" stroke-width="1.8"/>
  <rect x="216" y="18" width="150" height="60" rx="7" fill="#fff6eb" stroke="#a85400"/>
  <text x="291" y="43" text-anchor="middle" font-weight="700" font-size="12" fill="#a85400">Sum c = 1..K</text>
  <text x="291" y="63" text-anchor="middle" font-size="11.5" fill="#1b202b">χ² ~ χ²(df = K−1)</text>

  <line x1="366" y1="48" x2="402" y2="48" stroke="#4a5263" stroke-width="1.8"/>
  <rect x="406" y="18" width="164" height="60" rx="7" fill="#eef7f1" stroke="#1e6b43"/>
  <text x="488" y="43" text-anchor="middle" font-weight="700" font-size="12" fill="#1e6b43">Check against 15.51</text>
  <text x="488" y="63" text-anchor="middle" font-size="11.5" fill="#1b202b">df = 8, α = 0.05</text>
</svg>
</figure>

## 5. Formal definition

For $n$ independent observations falling into $K$ mutually exclusive categories with null probabilities $p_1, \dots, p_K$ ($\sum_c p_c = 1$), let $O_c$ be the observed count and $E_c = n p_c$ the expected count in category $c$:
$$\chi^2 = \sum_{c=1}^{K} \frac{(O_c - E_c)^2}{E_c}.$$
Under $H_0$ (for large $E_c \ge 5$), $\chi^2$ follows a chi-squared distribution with **degrees of freedom** $\text{df} = K - 1$.

For an $R \times C$ **contingency table** (used in Step 1 for 9 classes $\times$ 4 orientation sectors), $E_{rc} = (\text{row}_r \cdot \text{col}_c) / n$, $\text{df} = (R - 1)(C - 1) = 24$, and **Cramér's $V$** rescales $\chi^2$ into $[0, 1]$:
$$V = \sqrt{\frac{\chi^2}{n \cdot \min(R - 1, C - 1)}}.$$

## 6. Why divide by $E_c$, and why $\text{df} = K - 1$?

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

- **"Passing $\chi^2$ (small $\chi^2$) proves labels are random."** False — a clean subset with balanced classes also has small $\chi^2$! That is why we combined $\chi^2$ with 1-NN same-label rate and streak-sector contingency tests.
- **"$\chi^2$ works on raw percentages."** Never plug percentages into $\chi^2$: multiplying all counts by 10 multiplies $\chi^2$ by 10. Always use raw integer counts.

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
