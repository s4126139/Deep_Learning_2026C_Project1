---
title: Seed & Seed Variance
topic: stats
step_link: step-2.html
step_label: Step 2
one_line: Why changing only the random seed shifts CNN validation accuracy, and how paired multi-seed repeats separate real gains from luck.
prereqs: standard-error-ci
---

## 1. Why it matters here

In [Step 2](../step-2.html), we set two multi-seed rules for all upcoming Steps 3–5 experiments:
1. Close model comparisons (gap $< \approx 1\text{ pp}$) are repeated across **5 fixed seeds** (`mean ± SD`), and any mean gap under $0.5\text{ pp}$ is treated as a tie settled by the [Pareto rule](pareto-front.html).
2. Cleaning arms A–E run with **5 paired seeds** and adopt cleaning only if the mean paired gain exceeds **$2\,\text{SE}$**.

## 2. Prerequisites

[Standard Error & Confidence Interval](standard-error-ci.html) · [Probability & Random Variables](probability-random-variables.html).

## 3. Concrete example

Train the exact same CNN architecture on the exact same $20{,}996$ training images twice — changing *only* the random seed (which sets initial weights and mini-batch shuffle order). [Picard (2021)](../references.html#ref-picard2021) trained a CIFAR-10 vision network across $10{,}000$ seeds and measured a mean of **$90.02 \pm 0.23\%$** with an overall range of **$1.82\text{ pp}$** from worst seed to best seed (this CIFAR-10 SD gives the order of magnitude only; our own dataset's seed SD is measured directly in Steps 3–5). Thus a single-seed jump of $0.5\text{ pp}$ can easily be pure seed luck.

<figure>
<svg viewBox="0 0 600 135" role="img" aria-label="Number line showing Picard 2021 CIFAR-10 seed spread 90.02 plus/minus 0.23 percent and full 1.82 pp range across 10,000 seeds">
  <line x1="40" y1="74" x2="560" y2="74" stroke="#8a94a6" stroke-width="1.4"/>
  <!-- 1.82 pp full range -->
  <line x1="118" y1="74" x2="482" y2="74" stroke="#c8102e" stroke-width="6" stroke-linecap="round"/>
  <!-- +/- 1 SD (0.23 pp) -->
  <line x1="254" y1="74" x2="346" y2="74" stroke="#005ab5" stroke-width="12" stroke-linecap="round"/>
  <circle cx="300" cy="74" r="5.5" fill="#1b202b"/>
  <text x="300" y="34" text-anchor="middle" font-weight="700" font-size="12.5" fill="#1b202b">Mean = 90.02% (Picard, 2021 · 10,000 seeds on CIFAR-10)</text>
  <text x="300" y="54" text-anchor="middle" font-size="11.5" font-weight="700" fill="#005ab5">±1 SD = ±0.23 pp</text>
  <text x="300" y="106" text-anchor="middle" font-size="11.5" font-weight="700" fill="#c8102e">Full observed range = 1.82 pp → a 0.5 pp gap can be seed noise alone!</text>
</svg>
<figcaption>Single-run validation scores include irreducible training-seed noise ([Picard, 2021](../references.html#ref-picard2021); [Bouthillier et al., 2021](../references.html#ref-bouthillier2021)).</figcaption>
</figure>

## 4. Schematic

Every observed validation score $A_s$ on seed $s$ is the true expected performance $\mu$ plus a seed perturbation $\varepsilon_s$. Running $M = 5$ **paired** seeds (same 5 seeds for Arm A and Arm B) helps to the extent the runs share initialisation and shrinks the mean difference's error by $\sqrt{M}$.

<figure>
<svg viewBox="0 0 600 106" role="img" aria-label="Schematic showing paired differences d_s equals Acc_B(s) minus Acc_A(s) across 5 seeds averaged and checked against 2 SE">
  <rect x="10" y="18" width="166" height="68" rx="8" fill="#eef5fc" stroke="#005ab5"/>
  <text x="93" y="44" text-anchor="middle" font-weight="700" font-size="12" fill="#005ab5">5 paired seeds s = 1..5</text>
  <text x="93" y="66" text-anchor="middle" font-size="11" fill="#1b202b">dₛ = Acc_B(s) − Acc_A(s)</text>

  <line x1="176" y1="52" x2="212" y2="52" stroke="#4a5263" stroke-width="1.8"/>
  <rect x="216" y="18" width="176" height="68" rx="8" fill="#fff6eb" stroke="#a85400"/>
  <text x="304" y="44" text-anchor="middle" font-weight="700" font-size="12" fill="#a85400">Mean &amp; Paired SE</text>
  <text x="304" y="66" text-anchor="middle" font-size="11" fill="#1b202b">d̄,  SE = s_d / √5</text>

  <line x1="392" y1="52" x2="424" y2="52" stroke="#1e6b43" stroke-width="1.8"/>
  <rect x="428" y="18" width="162" height="68" rx="8" fill="#eef7f1" stroke="#1e6b43"/>
  <text x="509" y="44" text-anchor="middle" font-weight="700" font-size="12" fill="#1e6b43">2-SE Decision Gate</text>
  <text x="509" y="66" text-anchor="middle" font-size="11" fill="#1b202b">Adopt only if d̄ &gt; 2·SE</text>
</svg>
</figure>

## 5. Formal definition

Let $A_1, \dots, A_M$ be validation accuracies of one configuration across $M$ independent seeds ($M = 5$ in our protocol), and for a paired comparison against baseline $B$, let $d_s = A_s - B_s$:

- **Sample mean and sample standard deviation (Bessel-corrected):**
  $$\bar{d} = \frac{1}{M}\sum_{s=1}^{M} d_s, \qquad s_d = \sqrt{\frac{1}{M - 1}\sum_{s=1}^{M} (d_s - \bar{d})^2}.$$
- **Standard error of the paired mean gain:**
  $$\operatorname{SE}(\bar{d}) = \frac{s_d}{\sqrt{M}}.$$
- **Our Step 2 cleaning adoption rule:** Adopt a cleaning arm over Arm A only if $\bar{d} > 2\,\operatorname{SE}(\bar{d})$.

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
5. Because $\bar{d} = 0.35 > 0.1581$, Arm B would pass the $2\,\text{SE}$ gate (real numbers will be measured in Steps 3–5).

## 8. Runnable Python code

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
