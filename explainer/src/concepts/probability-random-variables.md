---
title: Probability & Random Variables
topic: maths
step_link: step-2.html
step_label: Steps 1–2
one_line: Formal rules for Bernoulli trials, binomial counts, expectation E[X], and variance Var(X).
prereqs: none
---

## 1. Why it matters here

Every accuracy score, nearest-neighbour match rate, and split noise share in [Step 1](../step-1.html) and [Step 2](../step-2.html) is a random count divided by a sample size. Without Bernoulli and binomial random variables, you cannot compute how noisy a validation score is on our split (`n = 4,502`, i.e., $\approx 4{,}500$ from per-stratum integer rounding), why our 70/15/15 split has a $\pm 1.04\text{ pp}$ margin of error, or why share-matched random guessing scores $11.12\%$ in expectation.

## 2. Prerequisites

None — this is the starting point of the probability track.

## 3. Concrete example

Pick one image from our validation split (`n = 4,502`) and ask: did our classifier predict the right letter? There are only two outcomes: **correct** ($X = 1$, probability $p$) or **wrong** ($X = 0$, probability $1 - p$). Repeating this check across all $n$ independent images counts the total number of correct predictions $K = X_1 + X_2 + \dots + X_n$.

<figure>
<svg viewBox="0 0 640 160" role="img" aria-label="Concrete diagram of Bernoulli outcomes 0 and 1 summing over n images to form a binomial count K">
  <rect x="14" y="20" width="165" height="118" rx="8" fill="#eef5fc" stroke="#005ab5" stroke-width="1.5"/>
  <text x="96" y="45" text-anchor="middle" font-weight="700" font-size="13" fill="#005ab5">One image: Bernoulli(p)</text>
  <text x="96" y="74" text-anchor="middle" font-size="12" fill="#1b202b">X = 1 (right), prob p</text>
  <text x="96" y="98" text-anchor="middle" font-size="12" fill="#c8102e">X = 0 (wrong), prob 1 − p</text>
  <text x="96" y="122" text-anchor="middle" font-size="11" fill="#4a5263">E[X] = p,  Var(X) = p(1−p)</text>

  <line x1="184" y1="79" x2="226" y2="79" stroke="#4a5263" stroke-width="2"/>
  <polygon points="226,74 236,79 226,84" fill="#4a5263"/>
  <text x="208" y="68" text-anchor="middle" font-size="11" fill="#4a5263">sum n</text>

  <rect x="240" y="20" width="185" height="118" rx="8" fill="#fff6eb" stroke="#a85400" stroke-width="1.5"/>
  <text x="332" y="45" text-anchor="middle" font-weight="700" font-size="13" fill="#a85400">n images: Binomial(n, p)</text>
  <text x="332" y="74" text-anchor="middle" font-size="12" fill="#1b202b">K = X₁ + X₂ + … + Xₙ</text>
  <text x="332" y="98" text-anchor="middle" font-size="12" fill="#1b202b">E[K] = np</text>
  <text x="332" y="122" text-anchor="middle" font-size="11" fill="#4a5263">Var(K) = np(1−p)</text>

  <line x1="430" y1="79" x2="466" y2="79" stroke="#4a5263" stroke-width="2"/>
  <polygon points="466,74 476,79 466,84" fill="#4a5263"/>
  <text x="451" y="68" text-anchor="middle" font-size="11" fill="#4a5263">÷ n</text>

  <rect x="480" y="20" width="146" height="118" rx="8" fill="#eef7f1" stroke="#1e6b43" stroke-width="1.5"/>
  <text x="553" y="45" text-anchor="middle" font-weight="700" font-size="13" fill="#1e6b43">Accuracy p̂ = K / n</text>
  <text x="553" y="74" text-anchor="middle" font-size="12" fill="#1b202b">E[p̂] = p</text>
  <text x="553" y="98" text-anchor="middle" font-size="12" fill="#1b202b">Var(p̂) = p(1−p) / n</text>
  <text x="553" y="122" text-anchor="middle" font-size="11" fill="#4a5263">SD(p̂) = √(p(1−p)/n)</text>
</svg>
<figcaption>From a single binary prediction to validation accuracy and its sampling spread.</figcaption>
</figure>

## 4. Schematic

Strip away images and labels: a discrete random variable $X$ maps each random outcome $\omega$ in a sample space $\Omega$ to a real number $x$, weighted by probabilities $P(X = x)$ summing to $1$. Expectation is the centre of mass; variance is the average squared distance from that centre.

<figure>
<svg viewBox="0 0 600 120" role="img" aria-label="Schematic showing sample space mapping to numbers, then expectation as centre of mass and variance as spread">
  <rect x="12" y="20" width="150" height="78" rx="8" fill="#f8fafc" stroke="#4a5568" stroke-width="1.4"/>
  <text x="87" y="48" text-anchor="middle" font-weight="700" font-size="12.5" fill="#1b202b">Outcome ω ∈ Ω</text>
  <text x="87" y="72" text-anchor="middle" font-size="11" fill="#4a5263">Random event</text>

  <line x1="162" y1="59" x2="210" y2="59" stroke="#005ab5" stroke-width="1.8"/>
  <polygon points="210,54 220,59 210,64" fill="#005ab5"/>
  <text x="188" y="49" text-anchor="middle" font-size="11" fill="#005ab5">X(ω)</text>

  <rect x="224" y="20" width="160" height="78" rx="8" fill="#eef5fc" stroke="#005ab5" stroke-width="1.4"/>
  <text x="304" y="48" text-anchor="middle" font-weight="700" font-size="12.5" fill="#005ab5">Distribution P(X = x)</text>
  <text x="304" y="72" text-anchor="middle" font-size="11" fill="#4a5263">Non-negative, sums to 1</text>

  <line x1="384" y1="59" x2="424" y2="59" stroke="#1e6b43" stroke-width="1.8"/>
  <polygon points="424,54 434,59 424,64" fill="#1e6b43"/>

  <rect x="438" y="20" width="150" height="78" rx="8" fill="#eef7f1" stroke="#1e6b43" stroke-width="1.4"/>
  <text x="513" y="46" text-anchor="middle" font-weight="700" font-size="12.5" fill="#1e6b43">Summaries</text>
  <text x="513" y="66" text-anchor="middle" font-size="11.5" fill="#1b202b">Centre: E[X] = μ</text>
  <text x="513" y="84" text-anchor="middle" font-size="11.5" fill="#1b202b">Spread: Var(X) = σ²</text>
</svg>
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

## 6. Derivation: expectation and variance of $\hat{p} = K / n$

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
