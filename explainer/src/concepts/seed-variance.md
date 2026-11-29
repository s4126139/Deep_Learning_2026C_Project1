---
title: Seed & Seed Variance
topic: stats
step_link: step-2.html
step_label: Step 2
one_line: Why changing only the random seed shifts model validation accuracy, and how paired multi-seed repeats separate real gains from luck.
prereqs: standard-error-ci
plain: Training the same network twice with different random seeds (different starting weights and a different batch order) gives slightly different accuracies. Seed variance measures that spread, so that a small gain between two models can be told apart from luck.
---

## 1. Why it matters here

In [Step 2](../step-2.html), we set four paired comparison rules for all upcoming Steps 3–5 experiments:
1. Single-run screening ([McNemar's test](mcnemar-test.html)): $p < 0.05$ and gap $\ge 1\text{ pp}$ settles the comparison; every other outcome goes to rule 2.
2. Close calls (gap $< 1\text{ pp}$): both models run across **5 paired random seeds** (same data order and matching initial weights), and the mean paired difference decides.
3. Practical tie band ($< 0.5\text{ pp}$): any mean gap under $0.5\text{ pp}$ is a tie regardless of single-run McNemar $p$. Ties go to the smaller and faster model ([Pareto rule](pareto-front.html)), and for cleaning arms (identical model cost) to **Arm A**. $K$-fold cross-validation on train + val ($K$ not fixed) is used only if two finalists tie and neither is both smaller and faster.
4. Cleaning-arm gate ($2\,\text{SE}$): Arms B–F must also beat Arm A by **$> 2\,\text{SE}$** (one-sided $p = 0.0581$ on 4 df). Across five arms (treating them as independent), a one-sided $5.8\%$ gate gives about a **$26\%$** chance ($1 - (1 - 0.0581)^5$) of at least one false pass by luck alone, so a gain inside rule 3's $0.5\text{ pp}$ tie band is not adopted either.

## 2. Prerequisites

[Standard Error & Confidence Interval](standard-error-ci.html) · [Probability & Random Variables](probability-random-variables.html).

## 3. Concrete example

Train the exact same model architecture on the exact same $20{,}996$ training images twice — changing *only* the random seed (which sets initial weights and mini-batch shuffle order). [Picard (2021)](../references.html#ref-picard2021) trained a CIFAR-10 vision network across $10{,}000$ seeds and measured a mean of **$90.02 \pm 0.23\%$** with an overall range of **$1.82\text{ pp}$** from worst seed to best seed (a single-run SD placeholder on CIFAR-10, a different scale from a 5-seed mean; our own dataset's seed SD is measured directly in Step 3 to recalibrate the $0.5\text{ pp}$ tie band). Thus a single-seed jump of $0.5\text{ pp}$ can easily be pure seed luck.

<figure class="stf">
<svg viewBox="0 0 600 214" font-size="11.5" fill="#4a5263" role="img" aria-label="Picard (2021), 10,000 seeds of one CIFAR-10 network: mean 90.02% with SD 0.23 pp, shown as bands of plus or minus 1 and 2 SD on an axis from 89% to 91%. Below, three lengths on the same scale: 1 SD is 0.23 pp, a 0.5 pp single-run gap is 2.2 SD, and the best-minus-worst range of 1.82 pp is 7.9 SD.">
<text x="300" y="18" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1b202b">Picard (2021): one CIFAR-10 network, 10,000 seeds</text>
<rect x="194.4" y="40" width="220.8" height="30" fill="#dbe8f6"/>
<rect x="249.6" y="40" width="110.4" height="30" fill="#9bc0e6"/>
<line x1="304.8" y1="34" x2="304.8" y2="76" stroke="#1b202b" stroke-width="1.6"/>
<circle cx="304.8" cy="55" r="4.5" fill="#1b202b"/>
<text x="300" y="34" text-anchor="end" font-weight="700" fill="#1b202b">mean 90.02%</text>
<text x="277" y="59" text-anchor="middle" font-weight="700" fill="#1b202b">±1 SD</text>
<text x="222" y="59" text-anchor="middle" fill="#005ab5">±2 SD</text>
<line x1="40" y1="76" x2="560" y2="76" stroke="#8a94a6"/>
<path d="M60,76 v4 M180,76 v4 M300,76 v4 M420,76 v4 M540,76 v4" stroke="#8a94a6"/>
<g text-anchor="middle"><text x="60" y="92">89.0%</text><text x="180" y="92">89.5%</text><text x="300" y="92">90.0%</text><text x="420" y="92">90.5%</text><text x="540" y="92">91.0%</text></g>
<rect x="40" y="104" width="540" height="102" rx="8" fill="#f8fafc" stroke="#d6dce6"/>
<text x="52" y="120" font-weight="700" fill="#1b202b">Lengths on the same scale</text>
<path d="M60,136 H115.2 M60,131 v10 M115.2,131 v10" stroke="#005ab5" stroke-width="2.5" fill="none"/>
<text x="125" y="140" fill="#005ab5" font-weight="700">1 SD = 0.23 pp</text>
<path d="M60,162 H180 M60,157 v10 M180,157 v10" stroke="#a85400" stroke-width="2.5" fill="none"/>
<text x="190" y="166" fill="#a85400" font-weight="700">a 0.5 pp single-run gap = 2.2 SD</text>
<path d="M60,188 H496.8 M60,183 v10 M496.8,183 v10" stroke="#c8102e" stroke-width="2.5" fill="none"/>
<text x="278" y="182" text-anchor="middle" fill="#c8102e" font-weight="700">best seed − worst seed = 1.82 pp = 7.9 SD</text>
</svg>
<figcaption>Single-run validation scores include training-seed noise ([Picard, 2021](../references.html#ref-picard2021); [Bouthillier et al., 2021](../references.html#ref-bouthillier2021)). On Picard's scale, a $0.5\text{ pp}$ gap between two single runs is about two seed SDs, and the luckiest and unluckiest of $10{,}000$ seeds sit $1.82\text{ pp}$ apart.</figcaption>
</figure>

## 4. Schematic

Every observed validation score $A_s$ on seed $s$ is the true expected performance $\mu$ plus a seed perturbation $\varepsilon_s$. Running $M = 5$ **paired** seeds (same 5 seeds for Arm A and Arm B) helps to the extent the runs share initialisation and shrinks the mean difference's error by $\sqrt{M}$.

<figure class="stf">
<svg viewBox="0 0 600 214" font-size="11.5" fill="#4a5263" role="img" aria-label="Left: the variance of a paired difference is Var(A) plus Var(B) minus twice their covariance; the covariance part is drawn with a dashed outline because it is typically positive but not guaranteed and is checked empirically. Right: five illustrative paired gains 0.10, 0.25, 0.40, 0.45 and 0.55 pp have mean 0.35 pp and SD 0.177 pp; the standard error of the mean is 0.079 pp, so the gate 2 SE = 0.158 pp is cleared and the arm passes.">
<rect x="6" y="28" width="284" height="180" rx="8" fill="#f8fafc" stroke="#d6dce6"/>
<rect x="300" y="28" width="294" height="180" rx="8" fill="#f8fafc" stroke="#d6dce6"/>
<text x="148" y="20" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1b202b">Spread of one paired difference</text>
<text x="447" y="20" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1b202b">5 paired gains in pp (illustrative)</text>
<text x="18" y="50" fill="#1b202b">unpaired seeds:</text>
<rect x="18" y="58" width="110" height="20" fill="#005ab5"/>
<rect x="128" y="58" width="110" height="20" fill="#e69f00"/>
<text x="73" y="72" text-anchor="middle" font-weight="700" fill="#fff">Var(<tspan class="m">A</tspan>)</text>
<text x="183" y="72" text-anchor="middle" font-weight="700" fill="#1b202b">Var(<tspan class="m">B</tspan>)</text>
<text x="18" y="95" fill="#1b202b">paired seeds: subtract 2 Cov(<tspan class="m">A</tspan><tspan baseline-shift="sub" font-size="11" class="m">s</tspan><tspan dx="1.5">, </tspan><tspan class="m">B</tspan><tspan baseline-shift="sub" font-size="11" class="m">s</tspan><tspan dx="1">)</tspan></text>
<defs><pattern id="sv-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#b8c1ce" stroke-width="1.4"/></pattern></defs>
<rect x="18" y="106" width="110" height="20" fill="#005ab5"/>
<rect x="128" y="106" width="40" height="20" fill="#e69f00"/>
<rect x="168" y="106" width="70" height="20" fill="url(#sv-hatch)" stroke="#4a5568" stroke-dasharray="4,3"/>
<text x="203" y="141" text-anchor="middle" fill="#1b202b">size unknown</text>
<text x="18" y="164" fill="#1b202b">Cov &gt; 0 is typical, not guaranteed:</text>
<text x="18" y="180" fill="#1b202b">Arm B drops images, so its batches</text>
<text x="18" y="196" fill="#1b202b">differ; the gain is checked empirically.</text>
<line x1="316" y1="184" x2="580" y2="184" stroke="#8a94a6"/>
<path d="M316,184 v4 M360,184 v4 M404,184 v4 M448,184 v4 M492,184 v4 M536,184 v4 M580,184 v4" stroke="#8a94a6"/>
<g text-anchor="middle"><text x="316" y="200">0</text><text x="360" y="200">0.1</text><text x="404" y="200">0.2</text><text x="448" y="200">0.3</text><text x="492" y="200">0.4</text><text x="536" y="200">0.5</text><text x="580" y="200">0.6</text></g>
<line x1="316" y1="40" x2="316" y2="184" stroke="#1b202b" stroke-width="1.2"/>
<line x1="470" y1="40" x2="470" y2="184" stroke="#1b202b" stroke-width="1.2" stroke-dasharray="4,3"/>
<g fill="#1e6b43"><circle cx="360" cy="58" r="5"/><circle cx="426" cy="58" r="5"/><circle cx="492" cy="58" r="5"/><circle cx="514" cy="58" r="5"/><circle cx="558" cy="58" r="5"/></g>
<g text-anchor="middle" fill="#1e6b43"><text x="360" y="48">0.10</text><text x="426" y="48">0.25</text><text x="492" y="48">0.40</text><text x="514" y="76">0.45</text><text x="558" y="48">0.55</text></g>
<text x="324" y="62" fill="#1b202b"><tspan class="m">d</tspan><tspan baseline-shift="sub" font-size="11" class="m">s</tspan></text>
<path d="M392.2,100 H547.8 M392.2,95 v10 M547.8,95 v10" stroke="#1e6b43" stroke-width="2" fill="none"/>
<text x="400" y="92" fill="#1e6b43">± <tspan class="m">s</tspan><tspan baseline-shift="sub" font-size="11" class="m">d</tspan> = 0.177</text>
<path d="M435.2,126 H504.8 M435.2,121 v10 M504.8,121 v10" stroke="#1b202b" stroke-width="2.5" fill="none"/>
<text x="430" y="130" text-anchor="end" fill="#1b202b">SE = <tspan class="m">s</tspan><tspan baseline-shift="sub" font-size="11" class="m">d</tspan>/√5 = 0.079</text>
<text x="476" y="146" font-weight="700" fill="#1b202b"><tspan class="m">d̄</tspan> = 0.35</text>
<rect x="316" y="158" width="69.6" height="14" fill="#b8c1ce"/>
<text x="322" y="154" fill="#1b202b">gate 2 SE = 0.158</text>
<circle cx="470" cy="165" r="5" fill="#1b202b"/>
<text x="480" y="169" font-weight="700" fill="#1e6b43"><tspan class="m">d̄</tspan> &gt; 2 SE: pass</text>
</svg>
<figcaption>Left: pairing shrinks the spread of $d_s = A_s - B_s$ only by the covariance term, typically positive but checked empirically, not guaranteed. Right: the Section 7 example; averaging $M = 5$ pairs divides $s_d$ by $\sqrt{5}$, and the mean gain $\bar{d} = 0.35\text{ pp}$ clears the $2\,\text{SE}$ gate of $0.158\text{ pp}$.</figcaption>
</figure>

## 5. Formal definition

Let $A_1, \dots, A_M$ be validation accuracies of one configuration across $M$ independent seeds ($M = 5$ in our protocol), and for a paired comparison against baseline $B$, let $d_s = A_s - B_s$:

- **Sample mean and sample standard deviation (Bessel-corrected):**
  $$\bar{d} = \frac{1}{M}\sum_{s=1}^{M} d_s, \qquad s_d = \sqrt{\frac{1}{M - 1}\sum_{s=1}^{M} (d_s - \bar{d})^2}.$$
- **Standard error of the paired mean gain:**
  $$\operatorname{SE}(\bar{d}) = \frac{s_d}{\sqrt{M}}.$$
- **Our Step 2 cleaning adoption rule:** Adopt a cleaning arm B–F over Arm A only if $\bar{d} > 2\,\operatorname{SE}(\bar{d})$ (one-sided $p = 0.0581$ on 4 df; across five arms, treating them as independent, about a $26\%$ chance of one false pass) **and** $\bar{d}$ clears rule 3's $0.5\text{ pp}$ tie band (ties keep Arm A).

## 6. Why pairing seeds lowers variance

1. For two configurations trained on the same seed $s$, $\operatorname{Var}(A_s - B_s) = \operatorname{Var}(A_s) + \operatorname{Var}(B_s) - 2\operatorname{Cov}(A_s, B_s)$.
2. Pairing helps to the extent both runs share weight initialisation (when Arm B drops images, its training set, mini-batch order, and composition differ from Arm A's, so $\operatorname{Cov}(A_s, B_s) > 0$ is not guaranteed — the variance reduction is typically positive and checked empirically).
3. Averaging $M = 5$ paired differences shrinks $\operatorname{SE}(\bar{d})$ by another factor of $\sqrt{5} \approx 2.24$.

## 7. Worked example (illustrative 5-seed paired cleaning test)

Suppose Arm B (drop `line_ratio > τ`) vs Arm A (keep all) across 5 paired seeds yields validation gains $d = [+0.40, +0.25, +0.55, +0.10, +0.45]\text{ pp}$ (illustrative):
1. Mean gain: $\bar{d} = (0.40 + 0.25 + 0.55 + 0.10 + 0.45) / 5 = \mathbf{+0.35\text{ pp}}$.
2. Squared deviations from $0.35$: $0.0025 + 0.0100 + 0.0400 + 0.0625 + 0.0100 = 0.1250$.
3. Sample SD: $s_d = \sqrt{0.1250 / 4} = \sqrt{0.03125} = 0.1768\text{ pp}$.
4. Paired SE: $\operatorname{SE}(\bar{d}) = 0.1768 / \sqrt{5} = 0.0791\text{ pp}$, so $2\,\operatorname{SE} = 0.1581\text{ pp}$.
5. Because $\bar{d} = 0.35 > 0.1581$, Arm B clears the $2\,\text{SE}$ statistical gate—yet $+0.35\text{ pp}$ still sits inside rule 3's provisional $0.5\text{ pp}$ tie band, so under the combined Step 2 protocol we would still keep Arm A unless the gain reaches at least $0.5\text{ pp}$ (real numbers will be measured in Steps 3–5).

## 8. Runnable Python code

<p class="code-what"><strong>What this code shows:</strong> the mean, standard deviation and 2-SE gate for five illustrative paired seed gains.</p>

```python
import numpy as np

# Illustrative 5-seed paired validation gains (percentage points)
d = np.array([0.40, 0.25, 0.55, 0.10, 0.45])
mean_d = d.mean()
se_d = d.std(ddof=1) / np.sqrt(len(d))
print(f"mean={mean_d:.2f} pp, SD={d.std(ddof=1):.4f} pp, 2*SE={2*se_d:.4f} pp, pass={mean_d > 2*se_d}")
# mean=0.35 pp, SD=0.1768 pp, 2*SE=0.1581 pp, pass=True
```

## 9. Common misconceptions

- **"Setting one fixed seed eliminates seed variance."** Fixing one seed makes a single run *repeatable*, not immune to luck — a single seed can still favour Model A over Model B by accident ([Picard, 2021](../references.html#ref-picard2021)).
- **"Just call `.std()` in NumPy."** NumPy defaults to `ddof=0` (dividing by $M$ instead of $M - 1$), which for $M = 5$ runs underestimates $s_d$ by $\sqrt{4/5} \approx 10.6\%$. Always pass `ddof=1`.

## 10. Exercises

<details>
<summary>Exercise 1: If a cleaning arm gives paired gains $[+0.60, -0.30, +0.40, -0.10, +0.20]\text{ pp}$ (illustrative), does it pass our $2\,\text{SE}$ gate?</summary>

Mean $\bar{d} = +0.16\text{ pp}$; $s_d = 0.3647\text{ pp}$; $\operatorname{SE} = 0.1631\text{ pp}$; $2\,\operatorname{SE} = 0.3262\text{ pp}$. Since $0.16 < 0.3262$, it **fails** — keep Arm A.

</details>

<details>
<summary>Exercise 2: Why do we use $M = 5$ seeds only for close calls ($< \approx 1\text{ pp}$) rather than every single exploratory run?</summary>

Running 5 seeds multiplies GPU time by $5\times$. When a change improves validation by $+3\text{ pp}$ (far beyond seed spread), one seed already settles the direction; saving 5-seed budgets for close calls focuses compute where it matters ([Bouthillier et al., 2021](../references.html#ref-bouthillier2021)).

</details>

## 11. Sources

[Picard (2021)](../references.html#ref-picard2021) · [Bouthillier et al. (2021)](../references.html#ref-bouthillier2021).
