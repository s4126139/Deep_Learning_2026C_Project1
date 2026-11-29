---
title: Probability & Random Variables
topic: maths
step_link: step-2.html
step_label: Steps 1–2
one_line: Formal rules for Bernoulli trials, binomial counts, expectation E[X], and variance Var(X).
prereqs: none
plain: Probability puts a number between 0 and 1 on how likely something is, and a random variable is a quantity whose value depends on chance, such as whether a model gets the next image right. This page gives the vocabulary (average, spread, counts of successes) that every statistics page in the library builds on.
---

## 1. Why it matters here

Every accuracy score, nearest-neighbour match rate, and split noise share in [Step 1](../step-1.html) and [Step 2](../step-2.html) is a random count divided by a sample size. Without Bernoulli and binomial random variables, you cannot compute how noisy a validation score is on our split (`n = 4,502`, i.e., $\approx 4{,}500$ from per-stratum integer rounding), why our 70/15/15 split has a $\pm 1.04\text{ pp}$ margin of error, or why share-matched random guessing scores $11.12\%$ in expectation.

## 2. Prerequisites

None — this is the starting point of the probability track.

## 3. Concrete example

Pick one image from our validation split (`n = 4,502`) and ask: did our classifier predict the right letter? There are only two outcomes: **correct** ($X = 1$, probability $p$) or **wrong** ($X = 0$, probability $1 - p$). Repeating this check across all $n$ independent images counts the total number of correct predictions $K = X_1 + X_2 + \dots + X_n$.

<figure class="stf">
<svg viewBox="0 0 600 236" font-size="11.5" fill="#4a5263" role="img" aria-label="One prediction X is 0 or 1 with P(X = 1) = p = 0.85. Adding n = 4,500 such outcomes gives a count K centred at 3,825 with SD 23.95. Dividing by n relabels the same bell as accuracy, centred at 85% with SD 0.53 percentage points.">
<defs><path id="prv-bell" d="M-70.4,-0.4 L-66.0,-0.8 L-61.6,-1.4 L-57.2,-2.4 L-52.8,-3.9 L-48.4,-6.2 L-44.0,-9.5 L-39.6,-13.9 L-35.2,-19.5 L-30.8,-26.3 L-26.4,-34.1 L-22.0,-42.5 L-17.6,-50.8 L-13.2,-58.5 L-8.8,-64.6 L-4.4,-68.6 L0.0,-70.0 L4.4,-68.6 L8.8,-64.6 L13.2,-58.5 L17.6,-50.8 L22.0,-42.5 L26.4,-34.1 L30.8,-26.3 L35.2,-19.5 L39.6,-13.9 L44.0,-9.5 L48.4,-6.2 L52.8,-3.9 L57.2,-2.4 L61.6,-1.4 L66.0,-0.8 L70.4,-0.4"/></defs>
<text x="90" y="18" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1b202b">One image</text>
<text x="306" y="18" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1b202b"><tspan class="m">n</tspan> = 4,500 images</text>
<text x="510" y="18" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1b202b">Divide by <tspan class="m">n</tspan></text>
<text x="90" y="40" text-anchor="middle" font-size="12.5" fill="#1b202b">Bernoulli(<tspan class="m">p</tspan>)</text>
<line x1="36" y1="150" x2="144" y2="150" stroke="#8a94a6"/>
<rect x="50" y="135" width="26" height="15" fill="#8a94a6"/>
<rect x="104" y="65" width="26" height="85" fill="#005ab5"/>
<text x="63" y="129" text-anchor="middle">0.15</text>
<text x="117" y="59" text-anchor="middle" font-weight="700" fill="#005ab5">0.85</text>
<text x="63" y="166" text-anchor="middle" font-size="12.5" fill="#1b202b"><tspan class="m">X</tspan> = 0</text>
<text x="117" y="166" text-anchor="middle" font-size="12.5" fill="#1b202b"><tspan class="m">X</tspan> = 1</text>
<text x="63" y="181" text-anchor="middle">wrong</text>
<text x="117" y="181" text-anchor="middle" fill="#005ab5">right</text>
<text x="90" y="206" text-anchor="middle" font-size="12.5" fill="#1b202b">E[<tspan class="m">X</tspan>] = <tspan class="m">p</tspan></text>
<text x="90" y="226" text-anchor="middle" font-size="12.5" fill="#1b202b">Var(<tspan class="m">X</tspan>) = <tspan class="m">p</tspan>(1 − <tspan class="m">p</tspan>)</text>
<line x1="150" y1="110" x2="206" y2="110" stroke="#4a5263" stroke-width="1.6"/>
<polygon points="206,105 215,110 206,115" fill="#4a5263"/>
<text x="178" y="102" text-anchor="middle">add up <tspan class="m">n</tspan></text>
<g font-size="11" font-weight="700" fill="#fff" text-anchor="middle">
<rect x="214" y="30" width="16" height="16" fill="#005ab5"/><text x="222" y="42">1</text>
<rect x="233" y="30" width="16" height="16" fill="#005ab5"/><text x="241" y="42">1</text>
<rect x="252" y="30" width="16" height="16" fill="#8a94a6"/><text x="260" y="42">0</text>
<rect x="271" y="30" width="16" height="16" fill="#005ab5"/><text x="279" y="42">1</text>
<rect x="290" y="30" width="16" height="16" fill="#005ab5"/><text x="298" y="42">1</text>
<rect x="309" y="30" width="16" height="16" fill="#005ab5"/><text x="317" y="42">1</text>
<rect x="328" y="30" width="16" height="16" fill="#005ab5"/><text x="336" y="42">1</text>
<rect x="382" y="30" width="16" height="16" fill="#005ab5"/><text x="390" y="42">1</text>
</g>
<text x="364" y="42" text-anchor="middle" font-size="12.5" fill="#1b202b">…</text>
<text x="222" y="61" text-anchor="middle" font-size="13" fill="#1b202b"><tspan class="m">X</tspan><tspan baseline-shift="sub" font-size="11">1</tspan></text>
<text x="390" y="61" text-anchor="middle" font-size="13" fill="#1b202b"><tspan class="m">X</tspan><tspan baseline-shift="sub" font-size="11" class="m">n</tspan></text>
<path d="M214,66 v4 H398 v-4 M306,70 v4" fill="none" stroke="#8a94a6" stroke-width="1.2"/>
<text x="306" y="87" text-anchor="middle" font-size="13" fill="#1b202b"><tspan class="m">K</tspan> = <tspan class="m">X</tspan><tspan baseline-shift="sub" font-size="11">1</tspan> + <tspan class="m">X</tspan><tspan baseline-shift="sub" font-size="11">2</tspan> + … + <tspan class="m">X</tspan><tspan baseline-shift="sub" font-size="11" class="m">n</tspan></text>
<use href="#prv-bell" transform="translate(300,170)" fill="#eef5fc" stroke="#005ab5" stroke-width="1.8"/>
<line x1="300" y1="100" x2="300" y2="170" stroke="#005ab5" stroke-dasharray="3,3"/>
<line x1="220" y1="170" x2="380" y2="170" stroke="#8a94a6"/>
<path d="M256,170 v4 M300,170 v4 M344,170 v4" stroke="#8a94a6"/>
<text x="256" y="186" text-anchor="middle">3,777</text>
<text x="300" y="186" text-anchor="middle" font-weight="700" fill="#005ab5">3,825</text>
<text x="344" y="186" text-anchor="middle">3,873</text>
<text x="300" y="206" text-anchor="middle" font-size="12.5" fill="#1b202b">E[<tspan class="m">K</tspan>] = <tspan class="m">np</tspan> = 3,825</text>
<text x="300" y="226" text-anchor="middle" font-size="12.5" fill="#1b202b">SD(<tspan class="m">K</tspan>) = √(<tspan class="m">np</tspan>(1 − <tspan class="m">p</tspan>)) = 23.95</text>
<line x1="380" y1="140" x2="426" y2="140" stroke="#4a5263" stroke-width="1.6"/>
<polygon points="426,135 435,140 426,145" fill="#4a5263"/>
<text x="405" y="132" text-anchor="middle" font-size="12.5" fill="#1b202b">÷ <tspan class="m">n</tspan></text>
<text x="510" y="87" text-anchor="middle" font-size="13" fill="#1b202b"><tspan class="m">p̂</tspan> = <tspan class="m">K</tspan> / <tspan class="m">n</tspan></text>
<use href="#prv-bell" transform="translate(510,170)" fill="#eef7f1" stroke="#1e6b43" stroke-width="1.8"/>
<line x1="510" y1="100" x2="510" y2="170" stroke="#1e6b43" stroke-dasharray="3,3"/>
<line x1="434" y1="170" x2="586" y2="170" stroke="#8a94a6"/>
<path d="M466,170 v4 M510,170 v4 M554,170 v4" stroke="#8a94a6"/>
<text x="464" y="186" text-anchor="middle">83.94%</text>
<text x="510" y="186" text-anchor="middle" font-weight="700" fill="#1e6b43">85.00%</text>
<text x="556" y="186" text-anchor="middle">86.06%</text>
<text x="510" y="206" text-anchor="middle" font-size="12.5" fill="#1b202b">E[<tspan class="m">p̂</tspan>] = <tspan class="m">p</tspan> = 85%</text>
<text x="510" y="226" text-anchor="middle" font-size="12.5" fill="#1b202b">SD(<tspan class="m">p̂</tspan>) = 0.53 pp</text>
</svg>
<figcaption>Illustrative $p = 0.85$ on $n = 4{,}500$ images. Adding $n$ Bernoulli outcomes gives a binomial count $K$ centred at $np = 3{,}825$; dividing by $n$ keeps the bell's shape and relabels its axis as accuracy $\hat{p}$, centred at $p$ with standard deviation $\sqrt{p(1 - p)/n} = 0.53\text{ pp}$. Ticks sit at the centre and $\pm 2$ SD.</figcaption>
</figure>

## 4. Schematic

Strip away images and labels: a discrete random variable $X$ maps each random outcome $\omega$ in a sample space $\Omega$ to a real number $x$, weighted by probabilities $P(X = x)$ summing to $1$. Expectation is the centre of mass; variance is the average squared distance from that centre.

<figure class="stf">
<svg viewBox="0 0 600 236" font-size="11.5" fill="#4a5263" role="img" aria-label="Twenty outcomes in a sample space, 17 right and 3 wrong, map through X to the numbers 1 and 0. The probabilities 0.85 and 0.15 sit on a number line like weights on a beam that balances at the mean 0.85; the variance 0.1275 averages the squared distances 0.85 and 0.15 from that balance point.">
<text x="89" y="20" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1b202b">Sample space <tspan class="m">Ω</tspan></text>
<rect x="14" y="32" width="150" height="118" rx="16" fill="#f8fafc" stroke="#4a5568" stroke-width="1.4"/>
<g fill="#005ab5">
<circle cx="39" cy="52" r="5"/><circle cx="64" cy="52" r="5"/><circle cx="89" cy="52" r="5"/><circle cx="139" cy="52" r="5"/>
<circle cx="39" cy="78" r="5"/><circle cx="64" cy="78" r="5"/><circle cx="89" cy="78" r="5"/><circle cx="114" cy="78" r="5"/><circle cx="139" cy="78" r="5"/>
<circle cx="39" cy="104" r="5"/><circle cx="89" cy="104" r="5"/><circle cx="114" cy="104" r="5"/><circle cx="139" cy="104" r="5"/>
<circle cx="39" cy="130" r="5"/><circle cx="64" cy="130" r="5"/><circle cx="89" cy="130" r="5"/><circle cx="114" cy="130" r="5"/>
</g>
<g fill="#fff" stroke="#8a94a6" stroke-width="2"><circle cx="114" cy="52" r="4.5"/><circle cx="64" cy="104" r="4.5"/><circle cx="139" cy="130" r="4.5"/></g>
<text x="89" y="168" text-anchor="middle">each <tspan class="m">ω</tspan>: one image</text>
<text x="89" y="184" text-anchor="middle"><tspan fill="#005ab5" font-weight="700">17 right</tspan> · 3 wrong</text>
<line x1="170" y1="100" x2="222" y2="100" stroke="#4a5263" stroke-width="1.6"/>
<polygon points="222,95 231,100 222,105" fill="#4a5263"/>
<text x="198" y="91" text-anchor="middle" font-size="13" fill="#1b202b"><tspan class="m">X</tspan>(<tspan class="m">ω</tspan>)</text>
<text x="198" y="120" text-anchor="middle">right → 1</text>
<text x="198" y="135" text-anchor="middle">wrong → 0</text>
<line x1="513.5" y1="108" x2="513.5" y2="170" stroke="#1b202b" stroke-dasharray="3,3"/>
<line x1="268" y1="124" x2="507" y2="124" stroke="#4a5263" stroke-width="1.3"/>
<polygon points="268,120 260,124 268,128" fill="#4a5263"/>
<line x1="519" y1="124" x2="541" y2="124" stroke="#4a5263" stroke-width="1.3"/>
<polygon points="541,120 549,124 541,128" fill="#4a5263"/>
<text x="387" y="117" text-anchor="middle">distance 0.85</text>
<text x="531" y="117" text-anchor="middle">0.15</text>
<rect x="239" y="152" width="22" height="18" fill="#8a94a6"/>
<rect x="549" y="68" width="22" height="102" fill="#005ab5"/>
<text x="268" y="165" font-size="12.5" fill="#1b202b"><tspan class="m">P</tspan>(<tspan class="m">X</tspan> = 0) = 0.15</text>
<text x="571" y="60" text-anchor="end" font-size="12.5" font-weight="700" fill="#005ab5"><tspan class="m">P</tspan>(<tspan class="m">X</tspan> = 1) = 0.85</text>
<line x1="236" y1="170" x2="574" y2="170" stroke="#1b202b" stroke-width="2"/>
<polygon points="513.5,170 504,186 523,186" fill="#1b202b"/>
<text x="250" y="187" text-anchor="middle" font-size="13" fill="#1b202b" class="mu">0</text>
<text x="560" y="187" text-anchor="middle" font-size="13" fill="#1b202b" class="mu">1</text>
<text x="590" y="205" text-anchor="end" font-size="12.5" fill="#1b202b">balance point: E[<tspan class="m">X</tspan>] = <tspan class="m">μ</tspan> = 0.85</text>
<text x="590" y="228" text-anchor="end" font-size="12.5" fill="#1b202b"><tspan class="m">σ</tspan>² = 0.15 × 0.85² + 0.85 × 0.15² = 0.1275 = <tspan class="m">p</tspan>(1 − <tspan class="m">p</tspan>)</text>
</svg>
<figcaption>A random variable is a map from outcomes to numbers. With $p = 0.85$ (17 of these 20 illustrative outcomes are right), the probabilities act as weights on a beam: the mean $\mu$ is the balance point, and the variance $\sigma^2$ weights each squared distance from $\mu$ by its probability.</figcaption>
</figure>

## 5. Formal definition

Let $X$ be a discrete random variable taking values $x$ with probability mass function $P(X = x) \ge 0$ and $\sum_x P(X = x) = 1$.

- **Expectation (mean):**
  $$\mathbb{E}[X] = \mu = \sum_{x} x \, P(X = x)$$
  where each outcome value $x$ is weighted by its probability $P(X = x)$.
- **Variance and standard deviation:**
  $$\operatorname{Var}(X) = \sigma^2 = \mathbb{E}\!\left[(X - \mu)^2\right] = \mathbb{E}[X^2] - (\mathbb{E}[X])^2, \qquad \sigma = \sqrt{\operatorname{Var}(X)}$$
  measuring the average squared deviation from the mean $\mu$.
- **Bernoulli($p$):** $X \in \{0, 1\}$ with $P(X = 1) = p$ and $P(X = 0) = 1 - p$, where $p \in [0, 1]$ is the success probability.
- **Binomial($n, p$):** $K = \sum_{i=1}^{n} X_i$ for $n$ independent $\operatorname{Bernoulli}(p)$ trials:
  $$P(K = k) = \binom{n}{k} p^k (1 - p)^{n - k}, \qquad \binom{n}{k} = \frac{n!}{k!\,(n - k)!}, \quad k \in \{0, 1, \dots, n\}.$$

## 6. Derivation: expectation and variance of $\hat{p} = K / n$ {toc="Mean and variance of a proportion"}

1. **Single Bernoulli mean:** $\mathbb{E}[X] = 1 \cdot p + 0 \cdot (1 - p) = p$.
2. **Single Bernoulli second moment:** Because $X \in \{0, 1\}$, $X^2 = X$, so $\mathbb{E}[X^2] = \mathbb{E}[X] = p$.
3. **Single Bernoulli variance:** Subtract the squared mean:
   $$\operatorname{Var}(X) = \mathbb{E}[X^2] - (\mathbb{E}[X])^2 = p - p^2 = p(1 - p).$$
4. **Sum of $n$ independent trials:** Expectation always adds, and for independent variables variance also adds:
   $$\mathbb{E}[K] = \sum_{i=1}^n \mathbb{E}[X_i] = np, \qquad \operatorname{Var}(K) = \sum_{i=1}^n \operatorname{Var}(X_i) = np(1 - p).$$
5. **Divide by $n$ to get sample proportion $\hat{p} = K/n$:** Scaling by a constant $c = 1/n$ multiplies the mean by $c$ and the variance by $c^2 = 1/n^2$:
   $$\mathbb{E}[\hat{p}] = \frac{np}{n} = p, \qquad \operatorname{Var}(\hat{p}) = \frac{np(1 - p)}{n^2} = \frac{p(1 - p)}{n}.$$

<details>
<summary>Go deeper: proof that $\operatorname{Var}(aX + b) = a^2 \operatorname{Var}(X)$ and variance adds under independence</summary>

Let $\mu_X = \mathbb{E}[X]$. Then $\mathbb{E}[aX + b] = a\mu_X + b$, so
$$\operatorname{Var}(aX + b) = \mathbb{E}\!\left[((aX + b) - (a\mu_X + b))^2\right] = \mathbb{E}\!\left[a^2(X - \mu_X)^2\right] = a^2 \operatorname{Var}(X).$$

For two independent random variables $X, Y$ with means $\mu_X, \mu_Y$, the cross-term factorises:
$$\mathbb{E}[(X - \mu_X)(Y - \mu_Y)] = \mathbb{E}[X - \mu_X]\,\mathbb{E}[Y - \mu_Y] = 0 \cdot 0 = 0,$$
leaving $\operatorname{Var}(X + Y) = \operatorname{Var}(X) + \operatorname{Var}(Y)$. Repeating by induction gives $\operatorname{Var}(K) = np(1 - p)$.

</details>

## 7. Worked example (Project 1 numbers)

**1. Chance agreement on our training split (`n = 20,996`):** Suppose we pick two independent training images at random (with class shares $p_a, p_b, \dots, p_k$ across the nine classes `a`–`h`, `k` from `artifacts/split.json`). The event "both have class $c$" has probability $p_c^2$. Because classes are mutually exclusive, the total chance-agreement probability is
$$P(\text{same class by chance}) = \sum_{c \in \{a,b,c,d,e,f,g,h,k\}} p_c^2 = 0.111237 \approx 11.12\%.$$
This exact number is the red dashed chance baseline in [Step 2](../step-2.html)'s $\tau$ analysis.

**2. Expected correct count in an $\approx 4{,}500$-image validation set (using the nominal $n = 4{,}500$; exact split has $4{,}502$ from stratum rounding) at $p = 0.85$ (illustrative accuracy):**
$$\mathbb{E}[K] = 4{,}500 \times 0.85 = 3{,}825, \qquad \operatorname{SD}(\hat{p}) = \sqrt{\frac{0.85 \times 0.15}{4{,}500}} = 0.005323 = 0.5323\text{ pp}.$$

## 8. Runnable Python code

<p class="code-what"><strong>What this code shows:</strong> the mean and spread of the number of correct answers on 4,500 images at 85% accuracy, and the standard error of the accuracy.</p>

```python
import numpy as np
from scipy.stats import binom

n, p = 4500, 0.85
mean_k, var_k = binom.stats(n, p, moments="mv")
se_pp = np.sqrt(p * (1 - p) / n) * 100
print(f"E[K]={mean_k:.0f}, SD(K)={np.sqrt(var_k):.2f}, SE(p_hat)={se_pp:.4f} pp")
# E[K]=3825, SD(K)=23.95, SE(p_hat)=0.5323 pp
```

## 9. Common misconceptions

- **"Standard deviation adds across independent variables."** Wrong — **variances** add, not standard deviations. For the sample proportion $\hat{p} = K / n$, $\operatorname{Var}(\hat{p}) = p(1 - p) / n$, so doubling $n$ halves $\operatorname{Var}(\hat{p})$ and shrinks $\operatorname{SD}(\hat{p}) = \sqrt{p(1 - p)/n}$ by $1/\sqrt{2}$ (in general, as $1/\sqrt{n}$).
- **"Every random baseline on 9 classes gives the same number."** No — name the guesser! A **uniform random guesser** (picking each of the 9 classes with probability $1/9$) scores exactly $1/9 = 11.11\%$ regardless of class shares; a **share-matched random guesser** (drawing from the dataset's class shares $p_c$) scores $\sum_c p_c^2 = 11.12\%$; and a **majority-class baseline** (always predicting `g`) scores $11.64\%$.

## 10. Exercises

<details>
<summary>Exercise 1: What value of $p \in [0, 1]$ maximises the Bernoulli variance $p(1 - p)$?</summary>

Write $f(p) = p - p^2$. Differentiating gives $f'(p) = 1 - 2p = 0 \implies p = 0.5$, where $f''(p) = -2 < 0$. The maximum variance is $0.25$ at $p = 0.5$ — a fair coin is the hardest binary outcome to predict.

</details>

<details>
<summary>Exercise 2: In a coin flip ($p = 0.5$) with $n = 4$ flips, compute $P(K = 0)$ and $P(K \in \{0, 4\})$ by hand.</summary>

$$P(K = 0) = \binom{4}{0}(0.5)^4 = \frac{1}{16} = 0.0625, \qquad P(K \in \{0, 4\}) = \frac{1 + 1}{16} = \frac{2}{16} = 0.125.$$
Notice this two-tail sum is the exact same idea behind [McNemar's test](mcnemar-test.html).

</details>

## 11. Sources

Standard probability derivations above need no external citation; for how binomial accuracy uncertainty enters machine learning evaluation, see [Raschka (2018)](../references.html#ref-raschka2018).
