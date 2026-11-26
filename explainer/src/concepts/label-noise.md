---
title: Label Noise: Closed-Set vs Open-Set
topic: metrics
step_link: step-2.html
step_label: Steps 1–2
one_line: Distinguishing wrong labels among valid classes (closed-set) from alien images belonging to no valid class (open-set), and why open-set noise rules out relabelling.
prereqs: wilson-interval, correlation-nearest-neighbour
---

## 1. Why it matters here

The assignment warns that `student_dataset.npz` may contain irrelevant or mislabelled images (just as real test benchmarks frequently contain label errors; [Northcutt, Athalye, & Mueller, 2021](../references.html#ref-northcutt2021pervasive)). In [Step 1](../step-1.html), roughly **$\approx 10\%$** of our images turned out to be single-streak artefacts whose labels behave like random draws across all nine classes (`a`–`h`, `k`). Because they look like **open-set noise** (alien patterns belonging to *none* of `{a, b, c, d, e, f, g, h, k}`), [Step 2](../step-2.html) ruled out relabelling ([Wang et al., 2018](../references.html#ref-wang2018)), kept Val and Test unmodified by our own project rule to preserve parity with `instructor_dataset.npz`, and designed five planned cleaning arms (A–E) to test in Steps 3–5.

## 2. Prerequisites

[Wilson Confidence Interval](wilson-interval.html) · [Correlation & Nearest Neighbour (1-NN)](correlation-nearest-neighbour.html).

## 3. Concrete example

Compare two very different kinds of bad labels:
- **Closed-set noise:** A real spectrum of class `c` accidentally got typed as `e`. It *has* a true class inside `{a, b, c, d, e, f, g, h, k}`, so relabelling it back to `c` makes sense.
- **Open-set noise:** A thin lone line on a dark background (high `line_ratio`) does not belong to any of the nine classes (`a`–`h`, `k`) — yet it still received one of those nine letters at random. Relabelling it into another letter only creates a *different* wrong label!

<figure>
<img src="../../artifacts/figures/eda_line_images.png" alt="High line_ratio streak-dominated images with their assigned labels across all nine classes">
<figcaption>High-<code>line_ratio</code> spectra from Step 1: lone bright lines scattered across all nine letters — characteristic of open-set noise.</figcaption>
</figure>

## 4. Schematic

A dataset with noise rate $\eta \in [0, 1]$ mixes clean examples $(1 - \eta)$ with corrupted examples $\eta$, capping achievable accuracy on an equally noisy test set at $(1 - \eta) + \eta \cdot p_{\text{chance}}$.

<figure>
<svg viewBox="0 0 600 120" role="img" aria-label="Schematic contrasting closed-set noise transition matrix inside the 9 classes versus open-set alien images assigned random labels">
  <rect x="10" y="14" width="276" height="92" rx="8" fill="#fff6eb" stroke="#a85400" stroke-width="1.4"/>
  <text x="148" y="38" text-anchor="middle" font-weight="700" font-size="12.5" fill="#a85400">Closed-Set Noise</text>
  <text x="148" y="60" text-anchor="middle" font-size="11.5" fill="#1b202b">True class y* ∈ {a–h, k}, flipped to ỹ ≠ y*</text>
  <text x="148" y="82" text-anchor="middle" font-size="11" fill="#4a5263">Relabelling possible (e.g. confident learning)</text>

  <rect x="314" y="14" width="276" height="92" rx="8" fill="#fdf1f3" stroke="#c8102e" stroke-width="1.6"/>
  <text x="452" y="38" text-anchor="middle" font-weight="700" font-size="12.5" fill="#c8102e">Open-Set Noise (our ~10% streaks)</text>
  <text x="452" y="60" text-anchor="middle" font-size="11.5" fill="#1b202b">Image x ∉ any valid class; ỹ ~ P(Y)</text>
  <text x="452" y="82" text-anchor="middle" font-size="11" fill="#c8102e" font-weight="600">Relabelling impossible → early stop / drop / weight</text>
</svg>
</figure>

## 5. Formal model & the ~91% conditional ceiling

Let clean images occur with probability $1 - \eta$ and truly label-independent open-set noise occur with probability $\eta$, where a noisy image receives label $\tilde{Y}$ independently of $X$ with class shares $p_1, \dots, p_K$ ($\sum_c p_c = 1$). For any classifier $f$ that achieves accuracy $A_{\text{clean}}$ on clean images and predicts class $c$ with frequency $q_c$ on noisy images:
$$\operatorname{Acc}(f) = (1 - \eta)\,A_{\text{clean}} + \eta \sum_{c=1}^{K} q_c p_c.$$
Because $\min_c p_c \le \sum_c q_c p_c \le \max_c p_c$, the noisy component scores between $10.22\%$ (`e`) and $11.64\%$ (`g`) **inclusive** (the bounds are reached when $q$ puts all weight on `e` or on `g`) — roughly $1/9 = 11.11\%$!

## 6. Why our Step 2 strategy tests cleaning empirically (Arms A–E)

1. **Early-learning phenomenon:** Deep networks learn clean, shared patterns first and memorise random labels only in later epochs ([Arpit et al., 2017](../references.html#ref-arpit2017)); gradient descent with early stopping is provably robust to label noise ([Li et al., 2020](../references.html#ref-li2020)).
2. **Memorisation on equally noisy test sets:** [Chen et al. (2019)](../references.html#ref-chen2019) proved that memorising random training labels costs nothing on equally noisy test points — removing noisy training examples improves test accuracy *only* if it improves accuracy $A_{\text{clean}}$ on the clean images!
3. **Why test Arms A–E with a $2\,\text{SE}$ gate:** Dropping too aggressively risks discarding genuine `d` and `g` transition spectra in `(2.16, 2.76]`, whereas reweighting beat hard removal on open-set noise in [Wang et al. (2018)](../references.html#ref-wang2018). So Steps 3–5 compare Arm A (keep all + early stop), Arm B (drop $> \tau$), Arm C (B + 0.5 transition weight), Arm D (label smoothing 0.1), and Arm E (B + D) across 5 paired seeds.
4. **Never clean Val or Test:** Real test sets commonly contain label errors ([Northcutt, Athalye, & Mueller, 2021](../references.html#ref-northcutt2021pervasive)); keeping Val and Test unmodified is our own project rule so our evaluation matches `instructor_dataset.npz`. In Step 5, we also revisit closed-set label errors in training using out-of-fold confident learning ([Northcutt, Jiang, & Chuang, 2021](../references.html#ref-northcutt2021confident)).

## 7. Worked example (Project 1 conditional accuracy cap)

Using $\eta \approx 0.10$ (from Step 1's mixture estimate $9.9\%$ and t-SNE island $10.0\%$) and ideal $A_{\text{clean}} = 1.00$:
- Under uniform predictions on noisy images ($q_c = 1/9$):
  $$\operatorname{Acc}_{\text{unif}} = 0.90 \times 1.00 + 0.10 \times \frac{1}{9} = 0.9000 + 0.0111 = \mathbf{91.11\% \approx 91\%}.$$
- Across all possible prediction mixes $q$ on noisy images, the cap ranges from $0.90 + 0.10 \times 0.1022 = \mathbf{91.02\%}$ (all `e`) to $0.90 + 0.10 \times 0.1164 = \mathbf{91.16\%}$ (all `g`).
If a model scores $90\%$ on clean images ($A_{\text{clean}} = 0.90$), total validation accuracy is $0.90(0.90) + 0.10(1/9) = 82.11\%$. That is why Tier 3 logs **non-streak accuracy** separately alongside overall accuracy!

## 8. Runnable Python code

```python
import numpy as np

eta = 0.10                                      # ~10% open-set noise share
p_cls = np.array([3334, 3366, 3446, 3309, 3066, 3331, 3492, 3293, 3363]) / 30000
cap_unif = (1 - eta) * 1.0 + eta * (1 / 9)
cap_min = (1 - eta) * 1.0 + eta * p_cls.min()
cap_max = (1 - eta) * 1.0 + eta * p_cls.max()
print(f"Conditional cap: uniform={cap_unif*100:.2f}% (range {cap_min*100:.2f}%–{cap_max*100:.2f}%)")
# Conditional cap: uniform=91.11% (range 91.02%–91.16%)
```

## 9. Common misconceptions

- **"We already proved those 10% images have zero class signal."** Careful! Step 1 used only *model-free* checks (1-NN, $\chi^2$, 45° sectors). That is why our ceiling is *conditional* and Step 3 checks whether a trained CNN scores near $11.1\%$ on the 238 streak-band validation images.
- **"Dropping noisy training images always improves validation accuracy."** Not if the threshold also removes hard clean examples (`d`, `g` in the transition zone) — hence our 5-seed paired $2\,\text{SE}$ decision rule!

## 10. Exercises

<details>
<summary>Exercise 1: If a model reaches $89.5\%$ overall validation accuracy and $11.1\%$ on the $10\%$ truly noisy slice, what is its inferred accuracy on the $90\%$ clean images?</summary>

Solve $0.90\,A_{\text{clean}} + 0.10(0.1111) = 0.895$:
$$A_{\text{clean}} = \frac{0.895 - 0.01111}{0.90} = 98.21\%!$$

</details>

<details>
<summary>Exercise 2: Why can't we run `line_ratio > τ` at test time to refuse to answer on noisy images?</summary>

Cell 3 (`predict_fn`) must return a letter label in `{a, b, c, d, e, f, g, h, k}` for *every* image in `instructor_dataset.npz`, and accuracy scores every prediction against its label.

</details>

## 11. Sources

[Wang et al. (2018)](../references.html#ref-wang2018) · [Arpit et al. (2017)](../references.html#ref-arpit2017) · [Chen et al. (2019)](../references.html#ref-chen2019) · [Li et al. (2020)](../references.html#ref-li2020) · [Northcutt, Jiang, & Chuang (2021)](../references.html#ref-northcutt2021confident) · [Northcutt, Athalye, & Mueller (2021)](../references.html#ref-northcutt2021pervasive).
