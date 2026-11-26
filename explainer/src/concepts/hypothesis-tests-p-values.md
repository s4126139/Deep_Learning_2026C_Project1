---
title: Hypothesis Tests & p-Values
topic: stats
step_link: step-2.html
step_label: Steps 1–2
one_line: Testing a baseline null claim H0 by computing how extreme the observed data would be if H0 were true.
prereqs: probability-random-variables
---

## 1. Why it matters here

In [Step 1](../step-1.html), we asked whether streak-dominated images carry real labels or random labels using $\chi^2$ and contingency tests (`p = 0.33` and `0.51` above `2.6`, versus $p < 10^{-300}$ in clean bands). In [Step 2](../step-2.html), we compare two classifiers on the same 4,502 validation images with [McNemar's test](mcnemar-test.html). Every one of these checks uses a null hypothesis and a $p$-value.

## 2. Prerequisites

[Probability & Random Variables](probability-random-variables.html).

## 3. Concrete example

Suppose two models disagree on $114$ validation images: Model 1 gets $46$ right where Model 2 is wrong, and Model 2 gets $68$ right where Model 1 is wrong (illustrative). Under the **null hypothesis $H_0$** ("both models are equally good"), each disagreement is like a fair coin flip ($p = 0.5$). How surprising is a $46\text{–}68$ split — or anything even more lopsided in *either* direction?

<figure>
<svg viewBox="0 0 600 165" role="img" aria-label="Bell-shaped null distribution centred at 57 with both extreme tails shaded red representing the two-sided p-value">
  <rect x="20" y="14" width="560" height="114" fill="#f8fafc" stroke="#d6dce6"/>
  <!-- Bell outline -->
  <path d="M 45 122 Q 160 120, 215 80 Q 260 28, 300 26 Q 340 28, 385 80 Q 440 120, 555 122" fill="#eef5fc" stroke="#005ab5" stroke-width="2"/>
  <!-- Left tail -->
  <path d="M 45 122 Q 125 120, 175 104 L 175 122 Z" fill="rgba(200,16,46,0.68)"/>
  <!-- Right tail -->
  <path d="M 425 104 Q 475 120, 555 122 L 425 122 Z" fill="rgba(200,16,46,0.68)"/>
  <line x1="300" y1="26" x2="300" y2="122" stroke="#4a5568" stroke-dasharray="4,3"/>
  <text x="300" y="144" text-anchor="middle" font-size="11.5" font-weight="600" fill="#4a5263">Expected under H₀ (57 / 114)</text>
  <text x="112" y="95" text-anchor="middle" font-size="11.5" font-weight="700" fill="#c8102e">Left tail (≤ 46)</text>
  <text x="488" y="95" text-anchor="middle" font-size="11.5" font-weight="700" fill="#c8102e">Right tail (≥ 68)</text>
  <text x="300" y="18" text-anchor="middle" font-size="12" font-weight="700" fill="#c8102e">Two-sided p-value = sum of BOTH red tails = 0.0487</text>
</svg>
<figcaption>A two-sided $p$-value measures the total tail probability at least as extreme as the observed statistic assuming $H_0$ holds.</figcaption>
</figure>

## 4. Schematic

A hypothesis test is a four-stage logical filter: assume $H_0$, summarise the data into one test statistic $T$, locate $T$ on $H_0$'s null distribution, and decide whether the tail probability $p$ falls below a pre-chosen significance level $\alpha$ (commonly $0.05$).

<figure>
<svg viewBox="0 0 600 104" role="img" aria-label="Four-stage schematic: State H0, compute statistic T, calculate p-value under H0, compare p against alpha">
  <rect x="8" y="20" width="128" height="64" rx="7" fill="#eef5fc" stroke="#005ab5" stroke-width="1.4"/>
  <text x="72" y="47" text-anchor="middle" font-weight="700" font-size="12" fill="#005ab5">1. State H₀</text>
  <text x="72" y="67" text-anchor="middle" font-size="10.5" fill="#4a5263">No effect / chance</text>

  <rect x="160" y="20" width="128" height="64" rx="7" fill="#fff6eb" stroke="#a85400" stroke-width="1.4"/>
  <text x="224" y="47" text-anchor="middle" font-weight="700" font-size="12" fill="#a85400">2. Compute T</text>
  <text x="224" y="67" text-anchor="middle" font-size="10.5" fill="#4a5263">e.g. χ² or min(b, c)</text>

  <rect x="312" y="20" width="132" height="64" rx="7" fill="#fdf1f3" stroke="#c8102e" stroke-width="1.4"/>
  <text x="378" y="47" text-anchor="middle" font-weight="700" font-size="12" fill="#c8102e">3. Tail prob p</text>
  <text x="378" y="67" text-anchor="middle" font-size="10.5" fill="#4a5263">P(|T| ≥ |t_obs| | H₀)</text>

  <rect x="468" y="20" width="124" height="64" rx="7" fill="#eef7f1" stroke="#1e6b43" stroke-width="1.4"/>
  <text x="530" y="47" text-anchor="middle" font-weight="700" font-size="12" fill="#1e6b43">4. Decision</text>
  <text x="530" y="67" text-anchor="middle" font-size="10.5" fill="#4a5263">p &lt; α → reject H₀</text>

  <line x1="136" y1="52" x2="156" y2="52" stroke="#4a5263" stroke-width="1.6"/>
  <line x1="288" y1="52" x2="308" y2="52" stroke="#4a5263" stroke-width="1.6"/>
  <line x1="444" y1="52" x2="464" y2="52" stroke="#4a5263" stroke-width="1.6"/>
</svg>
</figure>

## 5. Formal definition

- **Null hypothesis $H_0$:** The baseline model of "no difference" or "randomness".
- **Alternative hypothesis $H_1$:** The negation of $H_0$ (two-sided unless direction is fixed before seeing data).
- **Test statistic $T$:** A real-valued function of the sample whose probability distribution is known when $H_0$ is true, with observed value $t_{\text{obs}}$.
- **$p$-value:**
  $$p = P\!\left(T \text{ is at least as extreme as } t_{\text{obs}} \;\middle|\; H_0\right).$$
- **Type I error ($\alpha$):** Rejecting $H_0$ when $H_0$ is actually true ($\alpha = P(\text{reject } H_0 \mid H_0)$, typically $0.05$).
- **Type II error ($\beta$) and power ($1 - \beta$):** Failing to reject $H_0$ when $H_1$ is true.

## 6. Why it works — and why $p$ is not $P(H_0 \mid \text{data})$

1. Before collecting data, fix $\alpha$ (say $\alpha = 0.05$).
2. Under $H_0$, a continuous $p$-value is uniformly distributed on $[0, 1]$, so $P(p \le \alpha \mid H_0) = \alpha$.
3. Rejecting $H_0$ whenever $p \le \alpha$ therefore caps the false-alarm rate at $\alpha = 5\%$ across repeated experiments.
4. Notice the direction of conditioning: $p$ conditions **on $H_0$** ($P(\text{data} \mid H_0)$), *not* on the data ($P(H_0 \mid \text{data})$). Swapping them requires Bayes' theorem and a prior probability on $H_0$.

<details>
<summary>Go deeper: multiple-testing inflation</summary>

If you run $m$ independent tests at $\alpha = 0.05$ when every $H_0$ is actually true, the probability of at least one false positive is
$$1 - (1 - \alpha)^m.$$
For $m = 20$ unchecked hyperparameter tweaks, $1 - 0.95^{20} = 64.2\%$! That is why our [Step 2](../step-2.html) protocol combines statistical tests with 5-seed repeats, a $0.5\text{ pp}$ practical tie threshold, and a locked test set.

</details>

## 7. Worked example (Step 1 streak-direction tests)

In [Step 1](../step-1.html), we tested $H_0$: "class label is independent of which $45^\circ$ sector the main streak points in."

- Clean band `(0.0, 2.0]` (`n = 22,598`): $p < 10^{-300}$ — overwhelmingly rejects $H_0$ (orientation strongly signals class).
- High-streak band `(2.6, 2.8]` (`n = 786`): $p = 0.33$; band `> 2.8` (`n = 1,338`): $p = 0.51$. Neither rejects $H_0$, consistent with random labels (not proof of zero signal, which is why Steps 3 and 5 still test with a CNN).

## 8. Runnable Python code

```python
from scipy.stats import binomtest

# Illustrative two-sided exact binomial test for (b=46, c=68)
res = binomtest(k=46, n=46 + 68, p=0.5, alternative="two-sided")
print(f"Observed k=46/114, two-sided p = {res.pvalue:.4f}")
# Observed k=46/114, two-sided p = 0.0487
```

## 9. Common misconceptions

- **"$p = 0.04$ means there is a 4% chance $H_0$ is true."** Wrong! $p = 0.04$ means *if $H_0$ were true*, data this extreme would occur $4\%$ of the time.
- **"$p > 0.05$ proves $H_0$ is true."** Wrong — "failing to reject" can simply mean low sample size (low power). That is why Step 1 paired non-significant $\chi^2$ tests with 1-NN checks and will still verify streak images using trained CNNs.
- **"Statistical significance equals practical importance."** With $n = 100{,}000$ independent examples near $90\%$ accuracy, a modest $0.5\text{ pp}$ gain already yields $p \approx 2 \times 10^{-4}$ (and a paired test with few discordant images can flag even a $0.1\text{ pp}$ gain at $p < 0.01$), yet the gain may still be worthless compared with a faster, smaller model.

## 10. Exercises

<details>
<summary>Exercise 1: If you test 10 unrelated changes at $\alpha = 0.05$ when none actually help, what is the chance of at least one false positive?</summary>

$$1 - (1 - 0.05)^{10} = 1 - 0.5987 = 40.13\%.$$

</details>

<details>
<summary>Exercise 2: Why did our Step 2 comparison protocol use a two-sided McNemar test instead of one-sided?</summary>

Because before running an experiment (for example testing a new layer or cleaning arm), the change could either help *or* hurt validation accuracy. A two-sided test honestly budgets $\alpha/2$ in each tail.

</details>

## 11. Sources

See [Dietterich (1998)](../references.html#ref-dietterich1998) for statistical hypothesis tests comparing classifiers and [Raschka (2018)](../references.html#ref-raschka2018) for evaluation pitfalls.
