---
title: Hypothesis Tests & p-Values
topic: stats
step_link: step-2.html
step_label: Steps 1–2
one_line: Testing a baseline null claim H0 by computing how extreme the observed data would be if H0 were true.
prereqs: probability-random-variables
plain: A hypothesis test asks whether a pattern in the data is too strong to be a fluke. It assumes that nothing is going on (the null hypothesis) and measures how surprising the data would be in that case; that surprise is the p-value. A small p-value is evidence against the null, not the chance that the null is true.
---

## 1. Why it matters here

In [Step 1](../step-1.html), we asked whether streak-dominated images carry real labels or random labels using $\chi^2$ and $9 \times 2$ direction contingency tests (`p = 0.21` on `(2.6, 2.8]` and `p = 0.48` on `> 2.8`; `p = 0.42` pooled above `2.6`, versus $p < 10^{-300}$ in clean bands). In [Step 2](../step-2.html), we compare two classifiers on the same 4,502 validation images with [McNemar's test](mcnemar-test.html). Every one of these checks uses a null hypothesis and a $p$-value.

## 2. Prerequisites

[Probability & Random Variables](probability-random-variables.html).

## 3. Concrete example

Suppose two models disagree on $114$ validation images: Model 1 gets $46$ right where Model 2 is wrong, and Model 2 gets $68$ right where Model 1 is wrong (illustrative). Under the **null hypothesis $H_0$** ("both models are equally good"), each disagreement is like a fair coin flip ($p = 0.5$). How surprising is a $46\text{–}68$ split — or anything even more lopsided in *either* direction?

<figure class="stf">
<svg viewBox="0 0 600 262" font-size="11.5" fill="#4a5263" role="img" aria-label="Exact Binomial(114, 0.5) probabilities for b, the number of the 114 disagreements that Model 1 wins, peaking at 57. Outcomes at or below the observed 46 and at or above its mirror 68 are red; each tail holds 0.0244, so the two-sided p-value is 0.0487. A strip below shows the same split of total probability: 2.44%, 95.13%, 2.44%.">
<text x="300" y="20" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1b202b">If <tspan class="m">H</tspan><tspan baseline-shift="sub" font-size="11">0</tspan> holds, <tspan class="m">b</tspan> ~ Binomial(114, 0.5): exact probabilities</text>
<g id="hyp-mid" fill="#9bc0e6"><path d="M175,162v-19.5h10v19.5zM187,162v-27.2h10v27.2zM199,162v-36.7h10v36.7zM211,162v-47.7h10v47.7zM223,162v-59.8h10v59.8zM235,162v-72.5h10v72.5zM247,162v-84.8h10v84.8zM259,162v-95.8h10v95.8zM271,162v-104.5h10v104.5zM283,162v-110.1h10v110.1zM295,162v-112.0h10v112.0zM307,162v-110.1h10v110.1zM319,162v-104.5h10v104.5zM331,162v-95.8h10v95.8zM343,162v-84.8h10v84.8zM355,162v-72.5h10v72.5zM367,162v-59.8h10v59.8zM379,162v-47.7h10v47.7zM391,162v-36.7h10v36.7zM403,162v-27.2h10v27.2zM415,162v-19.5h10v19.5z"/></g>
<g id="hyp-tail" fill="#c8102e"><path d="M67,162v-0.2h10v0.2zM79,162v-0.4h10v0.4zM91,162v-0.7h10v0.7zM103,162v-1.2h10v1.2zM115,162v-2.1h10v2.1zM127,162v-3.6h10v3.6zM139,162v-5.8h10v5.8zM151,162v-9.0h10v9.0zM163,162v-13.5h10v13.5zM427,162v-13.5h10v13.5zM439,162v-9.0h10v9.0zM451,162v-5.8h10v5.8zM463,162v-3.6h10v3.6zM475,162v-2.1h10v2.1zM487,162v-1.2h10v1.2zM499,162v-0.7h10v0.7zM511,162v-0.4h10v0.4zM523,162v-0.2h10v0.2z"/></g>
<text x="112" y="132" text-anchor="middle" font-weight="700" fill="#c8102e"><tspan class="m">P</tspan>(<tspan class="m">b</tspan> ≤ 46) = 0.0244</text>
<text x="488" y="132" text-anchor="middle" font-weight="700" fill="#c8102e"><tspan class="m">P</tspan>(<tspan class="m">b</tspan> ≥ 68) = 0.0244</text>
<line x1="40" y1="162" x2="560" y2="162" stroke="#8a94a6"/>
<path d="M96,162 v4 M168,162 v4 M300,162 v4 M432,162 v4 M504,162 v4" stroke="#8a94a6"/>
<text x="96" y="178" text-anchor="middle">40</text>
<text x="168" y="178" text-anchor="middle" font-weight="700" fill="#c8102e">46</text>
<text x="300" y="178" text-anchor="middle" font-weight="700" fill="#1b202b">57</text>
<text x="432" y="178" text-anchor="middle" font-weight="700" fill="#c8102e">68</text>
<text x="504" y="178" text-anchor="middle">74</text>
<text x="168" y="193" text-anchor="middle" fill="#c8102e">observed</text>
<text x="300" y="193" text-anchor="middle" fill="#1b202b">expected 114 / 2</text>
<text x="432" y="193" text-anchor="middle" fill="#c8102e">mirror 114 − 46</text>
<text x="566" y="178" text-anchor="end"><tspan class="m">b</tspan></text>
<rect x="42" y="206" width="12.6" height="16" fill="#c8102e"/>
<rect x="54.6" y="206" width="490.8" height="16" fill="#9bc0e6"/>
<rect x="545.4" y="206" width="12.6" height="16" fill="#c8102e"/>
<text x="300" y="218" text-anchor="middle" fill="#1b202b">0.9513: less extreme than 46 or 68</text>
<text x="48" y="238" text-anchor="middle" font-weight="700" fill="#c8102e">2.44%</text>
<text x="552" y="238" text-anchor="middle" font-weight="700" fill="#c8102e">2.44%</text>
<text x="300" y="255" text-anchor="middle" font-size="12.5" font-weight="700" fill="#c8102e">two-sided <tspan class="m">p</tspan> = 0.0244 + 0.0244 = 0.0487</text>
</svg>
<figcaption>The exact null distribution of $b$ for $b + c = 114$ disagreements. The two-sided $p$-value adds every outcome at least as far from the expected $57$ as the observed $46$: the red bars in both tails, $0.0487$ of the total probability (strip below).</figcaption>
</figure>

## 4. Schematic

A hypothesis test is a four-stage logical filter: assume $H_0$, summarise the data into one test statistic $T$, locate $T$ on $H_0$'s null distribution, and decide whether the tail probability $p$ falls below a pre-chosen significance level $\alpha$ (commonly $0.05$).

<figure class="stf">
<svg viewBox="0 0 600 196" font-size="11.5" fill="#4a5263" role="img" aria-label="Four stages on the 46 versus 68 example. One: under H0 each disagreement is a fair coin, so b follows Binomial(114, 0.5). Two: the statistic is b = 46 of 114. Three: the tails at least as extreme hold p = 0.0487. Four: on a p axis from 0 to 0.10, p = 0.0487 sits just left of alpha = 0.05, so H0 is rejected, only just.">
<g fill="#f8fafc" stroke="#d6dce6"><rect x="6" y="28" width="135" height="160" rx="8"/><rect x="156" y="28" width="135" height="160" rx="8"/><rect x="306" y="28" width="135" height="160" rx="8"/><rect x="456" y="28" width="135" height="160" rx="8"/></g>
<g font-size="12.5" font-weight="700" fill="#1b202b" text-anchor="middle">
<text x="73.5" y="20">1. State <tspan class="m">H</tspan><tspan baseline-shift="sub" font-size="11">0</tspan></text>
<text x="223.5" y="20">2. Compute <tspan class="m">T</tspan></text>
<text x="373.5" y="20">3. Tail probability</text>
<text x="523.5" y="20">4. Decide</text>
</g>
<text x="73.5" y="50" text-anchor="middle">each disagreement:</text>
<text x="73.5" y="64" text-anchor="middle">a fair coin</text>
<rect x="26" y="86" width="24" height="40" fill="#005ab5"/>
<rect x="97" y="86" width="24" height="40" fill="#8a94a6"/>
<line x1="16" y1="126" x2="131" y2="126" stroke="#8a94a6"/>
<text x="38" y="81" text-anchor="middle" fill="#005ab5">0.5</text>
<text x="109" y="81" text-anchor="middle">0.5</text>
<text x="38" y="141" text-anchor="middle" fill="#005ab5">Model 1</text>
<text x="109" y="141" text-anchor="middle">Model 2</text>
<text x="73.5" y="172" text-anchor="middle" font-size="12.5" fill="#1b202b"><tspan class="m">b</tspan> ~ Bin(114, 0.5)</text>
<text x="223.5" y="56" text-anchor="middle">114 disagreements</text>
<rect x="163" y="72" width="48.8" height="20" fill="#005ab5"/>
<rect x="211.8" y="72" width="72.2" height="20" fill="#8a94a6"/>
<text x="187.4" y="86" text-anchor="middle" font-weight="700" fill="#fff">46</text>
<text x="247.9" y="86" text-anchor="middle" font-weight="700" fill="#fff">68</text>
<text x="187.4" y="108" text-anchor="middle" fill="#005ab5"><tspan class="m">b</tspan></text>
<text x="247.9" y="108" text-anchor="middle"><tspan class="m">c</tspan></text>
<text x="223.5" y="150" text-anchor="middle" font-size="12.5" fill="#1b202b"><tspan class="m">T</tspan> = <tspan class="m">b</tspan> = 46</text>
<text x="223.5" y="172" text-anchor="middle">expected 57 under <tspan class="m">H</tspan><tspan baseline-shift="sub" font-size="11">0</tspan></text>
<use href="#hyp-mid" transform="translate(301.9,52) scale(0.236,0.5)"/>
<use href="#hyp-tail" transform="translate(301.9,52) scale(0.236,0.5)"/>
<line x1="312" y1="133" x2="435" y2="133" stroke="#8a94a6"/>
<text x="341.5" y="148" text-anchor="middle" fill="#c8102e">≤ 46</text>
<text x="403.6" y="148" text-anchor="middle" fill="#c8102e">≥ 68</text>
<text x="373.5" y="172" text-anchor="middle" font-size="12.5" font-weight="700" fill="#c8102e"><tspan class="m">p</tspan> = 0.0487</text>
<rect x="466" y="94" width="57" height="12" fill="#fdf1f3" stroke="#ebb3bd"/>
<line x1="466" y1="106" x2="580" y2="106" stroke="#8a94a6"/>
<line x1="523" y1="80" x2="523" y2="112" stroke="#1b202b" stroke-width="1.4" stroke-dasharray="3,2"/>
<text x="523" y="74" text-anchor="middle" fill="#1b202b"><tspan class="m">α</tspan> = 0.05</text>
<text x="494.5" y="56" text-anchor="middle" fill="#c8102e">reject zone</text>
<circle cx="521.5" cy="100" r="4.5" fill="#c8102e" stroke="#fff" stroke-width="1.5"/>
<text x="466" y="122" text-anchor="middle">0</text>
<text x="580" y="122" text-anchor="end">0.10</text>
<text x="523.5" y="140" text-anchor="middle" fill="#c8102e"><tspan class="m">p</tspan> = 0.0487</text>
<text x="523.5" y="160" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1b202b"><tspan class="m">p</tspan> ≤ <tspan class="m">α</tspan>: reject <tspan class="m">H</tspan><tspan baseline-shift="sub" font-size="11">0</tspan></text>
<text x="523.5" y="182" text-anchor="middle">only just</text>
<g fill="#4a5263"><polygon points="142,104 154,108 142,112"/><polygon points="292,104 304,108 292,112"/><polygon points="442,104 454,108 442,112"/></g>
</svg>
<figcaption>The same four stages on the $46$ versus $68$ example: the null model, the statistic, the tail probability, and the decision. Here $p = 0.0487$ lands just inside the $\alpha = 0.05$ reject zone, a close call.</figcaption>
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
For $m = 20$ unchecked hyperparameter tweaks, $1 - 0.95^{20} = 64.2\%$! The same calculation applies to our five cleaning arms (B–F): at our one-sided $2\,\text{SE}$ gate ($p = 0.0581$ on 4 df), the chance that at least one arm passes by luck alone is about $1 - (1 - 0.0581)^5 \approx 26\%$ (treating the arms as independent), which is why our [Step 2](../step-2.html) protocol also requires clearing the $0.5\text{ pp}$ practical tie band alongside a locked test set.

</details>

## 7. Worked example (Step 1 streak-direction tests)

In [Step 1](../step-1.html), we tested $H_0$: "class label is independent of whether the brightest line lies within $22.5^\circ$ of horizontal" ($9 \times 2$ contingency table).

- Clean band `(0.0, 2.0]` (`n = 22,598`): $p < 10^{-300}$ — overwhelmingly rejects $H_0$ (orientation strongly signals class).
- High-ratio band `(2.6, 2.8]` (`n = 786`): $p = 0.21$; band `> 2.8` (`n = 1,338`): $p = 0.48$ (pooled above `2.6`: $p = 0.42$). Neither rejects $H_0$, consistent with random labels (not proof of zero signal, which is why Steps 3 and 5 still test with trained models).

## 8. Runnable Python code

<p class="code-what"><strong>What this code shows:</strong> an exact two-sided binomial test of 46 successes in 114 fair-coin trials, the illustrative pair used on the McNemar page.</p>

```python
from scipy.stats import binomtest

# Illustrative two-sided exact binomial test for (b=46, c=68)
res = binomtest(k=46, n=46 + 68, p=0.5, alternative="two-sided")
print(f"Observed k=46/114, two-sided p = {res.pvalue:.4f}")
# Observed k=46/114, two-sided p = 0.0487
```

## 9. Common misconceptions

- **"$p = 0.04$ means there is a 4% chance $H_0$ is true."** Wrong! $p = 0.04$ means *if $H_0$ were true*, data this extreme would occur $4\%$ of the time.
- **"$p > 0.05$ proves $H_0$ is true."** Wrong — "failing to reject" can simply mean low sample size (low power). That is why Step 1 paired non-significant $\chi^2$ tests with 1-NN checks and will still verify streak-dominated images using trained models.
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
