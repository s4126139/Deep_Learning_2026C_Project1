---
title: Label Noise: Closed-Set vs Open-Set
topic: metrics
step_link: step-2.html
step_label: Steps 1–2
one_line: Distinguishing wrong labels among valid classes (closed-set) from alien images belonging to no valid class (open-set), and why open-set noise rules out relabelling.
prereqs: wilson-interval, correlation-nearest-neighbour
plain: Label noise means some training images carry a wrong or meaningless label. In this dataset roughly one image in ten is a lone streak whose label looks random; that limits the accuracy any model can reach and raises the question of whether to drop those images.
---

## 1. Why it matters here

The assignment warns that `student_dataset.npz` may contain irrelevant or mislabelled images (just as real test benchmarks frequently contain label errors; [Northcutt, Athalye, & Mueller, 2021](../references.html#ref-northcutt2021pervasive)). In [Step 1](../step-1.html), roughly **$\approx 10\%$** of our images turned out to be **streak-dominated images** whose labels behave like random draws across all nine classes (`a`–`h`, `k`). Because they look like **open-set noise** (alien patterns belonging to *none* of `{a, b, c, d, e, f, g, h, k}`), [Step 2](../step-2.html) ruled out relabelling ([Wang et al., 2018](../references.html#ref-wang2018)), kept Val and Test unmodified by our own project rule to preserve parity with `instructor_dataset.npz`, and designed six planned cleaning arms (A–F) to test in Steps 3–5.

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
<svg viewBox="0 0 600 356" role="img" aria-label="Left, closed-set noise: an image that truly belongs to class c carries the wrong label e; relabelling it to c fixes it. Right, open-set noise: a lone-streak image lies outside all nine class regions a to h and k, and its label is drawn at random by class share, so no relabelling is right. Bottom, under the 10% noise model with every clean image correct: the 90% clean part scores 90 points and the 10% noisy slice adds between 10.22% and 11.64% of 10 points, so overall accuracy runs from 91.02% (all noisy images predicted e) to 91.16% (all predicted g); uniform guessing gives 91.11%, which is not a maximum.">
<defs><marker id="ln-arr-o" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#a85400"/></marker><marker id="ln-arr-r" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#c8102e"/></marker><pattern id="ln-hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="4" fill="#fdf1f3"/><line x1="0" y1="0" x2="0" y2="4" stroke="#c8102e" stroke-width="1.6"/></pattern></defs>
<rect x="6" y="6" width="288" height="196" rx="8" fill="#fff" stroke="#e7b778"/>
<rect x="306" y="6" width="288" height="196" rx="8" fill="#fff" stroke="#ebb3bd"/>
<text x="20" y="28" font-size="12.5" font-weight="700" fill="#a85400">Closed-set noise</text>
<text x="320" y="28" font-size="12.5" font-weight="700" fill="#c8102e">Open-set noise (our ≈10% streaks)</text>
<circle cx="46" cy="64" r="15" fill="#eef2f7" stroke="#8a94a6" stroke-width="1.2"/>
<text x="46" y="68" text-anchor="middle" font-size="12" font-weight="700" fill="#1b202b">a</text>
<circle cx="86" cy="64" r="15" fill="#eef2f7" stroke="#8a94a6" stroke-width="1.2"/>
<text x="86" y="68" text-anchor="middle" font-size="12" font-weight="700" fill="#1b202b">b</text>
<circle cx="126" cy="64" r="15" fill="#eef7f1" stroke="#1e6b43" stroke-width="1.2"/>
<text x="126" y="68" text-anchor="middle" font-size="12" font-weight="700" fill="#1b202b">c</text>
<circle cx="46" cy="104" r="15" fill="#eef2f7" stroke="#8a94a6" stroke-width="1.2"/>
<text x="46" y="108" text-anchor="middle" font-size="12" font-weight="700" fill="#1b202b">d</text>
<circle cx="86" cy="104" r="15" fill="#fff6eb" stroke="#a85400" stroke-width="1.2"/>
<text x="86" y="108" text-anchor="middle" font-size="12" font-weight="700" fill="#1b202b">e</text>
<circle cx="126" cy="104" r="15" fill="#eef2f7" stroke="#8a94a6" stroke-width="1.2"/>
<text x="126" y="108" text-anchor="middle" font-size="12" font-weight="700" fill="#1b202b">f</text>
<circle cx="46" cy="144" r="15" fill="#eef2f7" stroke="#8a94a6" stroke-width="1.2"/>
<text x="46" y="148" text-anchor="middle" font-size="12" font-weight="700" fill="#1b202b">g</text>
<circle cx="86" cy="144" r="15" fill="#eef2f7" stroke="#8a94a6" stroke-width="1.2"/>
<text x="86" y="148" text-anchor="middle" font-size="12" font-weight="700" fill="#1b202b">h</text>
<circle cx="126" cy="144" r="15" fill="#eef2f7" stroke="#8a94a6" stroke-width="1.2"/>
<text x="126" y="148" text-anchor="middle" font-size="12" font-weight="700" fill="#1b202b">k</text>
<path d="M115.4,74.6 Q110.2,88.2 97.6,92.6" fill="none" stroke="#a85400" stroke-width="1.6" stroke-dasharray="4,3" marker-end="url(#ln-arr-o)"/>
<text x="172" y="64" font-size="11.5" font-weight="700" fill="#1e6b43">true class: c</text>
<text x="172" y="84" font-size="11.5" font-weight="700" fill="#a85400">given label: e</text>
<text x="172" y="114" font-size="11.5" fill="#1b202b">relabel e → c</text>
<text x="172" y="134" font-size="11.5" fill="#1b202b">restores the label</text>
<text x="20" y="190" font-size="11" fill="#4a5263">e.g. confident learning (Step 5)</text>
<circle cx="340" cy="64" r="15" fill="#f8fafc" stroke="#c3cad6" stroke-width="1.2"/>
<text x="340" y="68" text-anchor="middle" font-size="12" font-weight="700" fill="#4a5263">a</text>
<circle cx="380" cy="64" r="15" fill="#f8fafc" stroke="#c3cad6" stroke-width="1.2"/>
<text x="380" y="68" text-anchor="middle" font-size="12" font-weight="700" fill="#4a5263">b</text>
<circle cx="420" cy="64" r="15" fill="#f8fafc" stroke="#c3cad6" stroke-width="1.2"/>
<text x="420" y="68" text-anchor="middle" font-size="12" font-weight="700" fill="#4a5263">c</text>
<circle cx="340" cy="104" r="15" fill="#f8fafc" stroke="#c3cad6" stroke-width="1.2"/>
<text x="340" y="108" text-anchor="middle" font-size="12" font-weight="700" fill="#4a5263">d</text>
<circle cx="380" cy="104" r="15" fill="#f8fafc" stroke="#c3cad6" stroke-width="1.2"/>
<text x="380" y="108" text-anchor="middle" font-size="12" font-weight="700" fill="#4a5263">e</text>
<circle cx="420" cy="104" r="15" fill="#f8fafc" stroke="#c3cad6" stroke-width="1.2"/>
<text x="420" y="108" text-anchor="middle" font-size="12" font-weight="700" fill="#4a5263">f</text>
<circle cx="340" cy="144" r="15" fill="#f8fafc" stroke="#c3cad6" stroke-width="1.2"/>
<text x="340" y="148" text-anchor="middle" font-size="12" font-weight="700" fill="#4a5263">g</text>
<circle cx="380" cy="144" r="15" fill="#f8fafc" stroke="#c3cad6" stroke-width="1.2"/>
<text x="380" y="148" text-anchor="middle" font-size="12" font-weight="700" fill="#4a5263">h</text>
<circle cx="420" cy="144" r="15" fill="#f8fafc" stroke="#c3cad6" stroke-width="1.2"/>
<text x="420" y="148" text-anchor="middle" font-size="12" font-weight="700" fill="#4a5263">k</text>
<rect x="497.0" y="51.0" width="22" height="22" fill="#1b202b" stroke="#fff" stroke-width="1"/>
<line x1="500.0" y1="70.0" x2="516.0" y2="54.0" stroke="#fff" stroke-width="1.4"/>
<text x="508" y="90" text-anchor="middle" font-size="11" font-weight="700" fill="#c8102e">fits no class</text>
<line x1="508" y1="95" x2="508" y2="124" stroke="#c8102e" stroke-width="1.4" marker-end="url(#ln-arr-r)"/>
<rect x="446.0" y="128" width="15.3" height="18" fill="#fdf1f3" stroke="#c8102e" stroke-width="0.8"/>
<text x="453.7" y="141" text-anchor="middle" font-size="11" fill="#1b202b">a</text>
<rect x="461.3" y="128" width="15.5" height="18" fill="#fdf1f3" stroke="#c8102e" stroke-width="0.8"/>
<text x="469.1" y="141" text-anchor="middle" font-size="11" fill="#1b202b">b</text>
<rect x="476.8" y="128" width="15.9" height="18" fill="#fdf1f3" stroke="#c8102e" stroke-width="0.8"/>
<text x="484.7" y="141" text-anchor="middle" font-size="11" fill="#1b202b">c</text>
<rect x="492.7" y="128" width="15.2" height="18" fill="#fdf1f3" stroke="#c8102e" stroke-width="0.8"/>
<text x="500.3" y="141" text-anchor="middle" font-size="11" fill="#1b202b">d</text>
<rect x="507.9" y="128" width="14.1" height="18" fill="#fdf1f3" stroke="#c8102e" stroke-width="0.8"/>
<text x="514.9" y="141" text-anchor="middle" font-size="11" fill="#1b202b">e</text>
<rect x="522.0" y="128" width="15.3" height="18" fill="#fdf1f3" stroke="#c8102e" stroke-width="0.8"/>
<text x="529.7" y="141" text-anchor="middle" font-size="11" fill="#1b202b">f</text>
<rect x="537.3" y="128" width="16.1" height="18" fill="#fdf1f3" stroke="#c8102e" stroke-width="0.8"/>
<text x="545.4" y="141" text-anchor="middle" font-size="11" fill="#1b202b">g</text>
<rect x="553.4" y="128" width="15.1" height="18" fill="#fdf1f3" stroke="#c8102e" stroke-width="0.8"/>
<text x="561.0" y="141" text-anchor="middle" font-size="11" fill="#1b202b">h</text>
<rect x="568.5" y="128" width="15.5" height="18" fill="#fdf1f3" stroke="#c8102e" stroke-width="0.8"/>
<text x="576.3" y="141" text-anchor="middle" font-size="11" fill="#1b202b">k</text>
<text x="515.0" y="160" text-anchor="middle" font-size="11" fill="#4a5263">label drawn by class share</text>
<text x="320" y="174" font-size="11.5" font-weight="700" fill="#c8102e">no right letter to relabel to</text>
<text x="320" y="192" font-size="11" fill="#4a5263">remedies: early stop, drop, or reweight</text>
<text x="40" y="224" font-size="12" font-weight="700" fill="#1b202b">Accuracy under the 10% noise model, every clean image correct</text>
<rect x="40" y="236" width="468.0" height="18" fill="#cfe0f3" stroke="#005ab5" stroke-width="1"/>
<text x="274.0" y="249" text-anchor="middle" font-size="11.5" font-weight="700" fill="#005ab5">90% clean images: 90 points</text>
<rect x="508.0" y="236" width="52.0" height="18" fill="#fdf1f3" stroke="#c8102e" stroke-width="1"/>
<rect x="508.0" y="236" width="5.8" height="18" fill="url(#ln-hatch)" stroke="#c8102e" stroke-width="1"/>
<text x="534.0" y="230" text-anchor="middle" font-size="11" font-weight="700" fill="#c8102e">10% noisy</text>
<text x="40.0" y="268" text-anchor="middle" font-size="11" fill="#4a5263">0%</text>
<text x="300.0" y="268" text-anchor="middle" font-size="11" fill="#4a5263">50%</text>
<text x="560.0" y="268" text-anchor="middle" font-size="11" fill="#4a5263">100%</text>
<path d="M508.0,254 L110,312 M518.4,254 L530,312" fill="none" stroke="#c3cad6" stroke-dasharray="3,3"/>
<rect x="324.6" y="298" width="29.8" height="14" fill="#c8102e" fill-opacity="0.22" stroke="#c8102e" stroke-width="1.2"/>
<line x1="110" y1="312" x2="530" y2="312" stroke="#8a94a6"/>
<line x1="110.0" y1="312" x2="110.0" y2="316" stroke="#8a94a6"/>
<text x="110.0" y="328" text-anchor="middle" font-size="11" fill="#4a5263">90.0%</text>
<line x1="215.0" y1="312" x2="215.0" y2="316" stroke="#8a94a6"/>
<text x="215.0" y="328" text-anchor="middle" font-size="11" fill="#4a5263">90.5%</text>
<line x1="320.0" y1="312" x2="320.0" y2="316" stroke="#8a94a6"/>
<text x="320.0" y="328" text-anchor="middle" font-size="11" fill="#4a5263">91.0%</text>
<line x1="425.0" y1="312" x2="425.0" y2="316" stroke="#8a94a6"/>
<text x="425.0" y="328" text-anchor="middle" font-size="11" fill="#4a5263">91.5%</text>
<line x1="530.0" y1="312" x2="530.0" y2="316" stroke="#8a94a6"/>
<text x="530.0" y="328" text-anchor="middle" font-size="11" fill="#4a5263">92.0%</text>
<line x1="343.3" y1="288" x2="343.3" y2="312" stroke="#1b202b" stroke-width="1.6"/>
<text x="348.3" y="286" text-anchor="start" font-size="11" font-weight="700" fill="#1b202b">uniform 1/9: 91.11% (not a maximum)</text>
<text x="294" y="346" text-anchor="end" font-size="11" font-weight="700" fill="#c8102e">all predicted e: 91.02%</text>
<text x="376" y="346" text-anchor="start" font-size="11" font-weight="700" fill="#c8102e">all predicted g: 91.16%</text>
<polyline points="324.6,305 290,305 290,336" fill="none" stroke="#c8102e" stroke-width="1"/>
<polyline points="354.4,305 380,305 380,336" fill="none" stroke="#c8102e" stroke-width="1"/>
</svg>
<figcaption>Top: closed-set noise has a true class to restore; open-set noise does not. Bottom: the formal model below with $\eta = 0.10$ and every clean image correct. The noisy slice adds between $10.22\%$ and $11.64\%$ of its 10 points, depending on the prediction mix.</figcaption>
</figure>

## 5. Formal model & the ~91% conditional ceiling

Let clean images occur with probability $1 - \eta$ and truly label-independent open-set noise occur with probability $\eta$, where a noisy image receives label $\tilde{Y}$ independently of $X$ with class shares $p_1, \dots, p_K$ ($\sum_c p_c = 1$). For any classifier $f$ that achieves accuracy $A_{\text{clean}}$ on clean images and predicts class $c$ with frequency $q_c$ on noisy images:
$$\operatorname{Acc}(f) = (1 - \eta)\,A_{\text{clean}} + \eta \sum_{c=1}^{K} q_c p_c.$$
Because $\min_c p_c \le \sum_c q_c p_c \le \max_c p_c$, the noisy component scores between $10.22\%$ (`e`) and $11.64\%$ (`g`) **inclusive** (the bounds are reached when $q$ puts all weight on `e` or on `g`) — roughly $1/9 = 11.11\%$!

## 6. Why our Step 2 strategy tests cleaning empirically (Arms A–F)

1. **Early-learning phenomenon:** Deep networks learn clean, shared patterns first and memorise random labels only in later epochs ([Arpit et al., 2017](../references.html#ref-arpit2017)); gradient descent with early stopping is provably robust to label noise ([Li et al., 2020](../references.html#ref-li2020)).
2. **Memorisation on equally noisy test sets:** [Chen et al. (2019)](../references.html#ref-chen2019) proved that memorising random training labels costs nothing on equally noisy test points — removing noisy training examples improves test accuracy *only* if it improves accuracy $A_{\text{clean}}$ on the clean images!
3. **Why test Arms A–F with a $2\,\text{SE}$ gate and $0.5\text{ pp}$ tie band:** Classes `d` and `g` hold about **$290$** more images in `(2.3, 2.6]` than their dataset shares predict (`d`: $238$ vs $150$ expected; `g`: $361$ vs $158$)—genuine class signal inside the transition zone, which is why **Arm C** down-weights the transition zone instead of dropping it ([Wang et al., 2018](../references.html#ref-wang2018)) and what **Arm F** pays for removing more noise. Yet bin 18 is ~87% noisy by the mixture estimate, so cutting only above $\tau$ removes half the noise. Steps 3–5 therefore compare Arm A (keep all + early stop), Arm B (drop above $\tau = 2.7595$), Arm C (B + 0.5 transition weight), Arm D (label smoothing 0.1), Arm E (B + D), and Arm F (drop bins 18–19 above $\tau_{\text{wide}} = 2.3989$, $2{,}100$ images) across 5 paired seeds; because five arms at a one-sided $5.8\%$ gate ($2\,\text{SE}$, 4 df) give about a $26\%$ chance of one false pass (treating arms as independent), a gain inside the $0.5\text{ pp}$ tie band is not adopted and ties keep Arm A.
4. **Never clean Val or Test:** Real test sets commonly contain label errors ([Northcutt, Athalye, & Mueller, 2021](../references.html#ref-northcutt2021pervasive)); keeping Val and Test unmodified is our own project rule so our evaluation matches `instructor_dataset.npz`. In Step 5, we also revisit closed-set label errors in training using out-of-fold confident learning ([Northcutt, Jiang, & Chuang, 2021](../references.html#ref-northcutt2021confident)).

## 7. Worked example (Project 1 conditional accuracy cap)

Using $\eta \approx 0.10$ (from Step 1's mixture estimate $9.9\%$ and t-SNE island $10.0\%$) and ideal $A_{\text{clean}} = 1.00$:
- Under uniform predictions on noisy images ($q_c = 1/9$):
  $$\operatorname{Acc}_{\text{unif}} = 0.90 \times 1.00 + 0.10 \times \frac{1}{9} = 0.9000 + 0.0111 = \mathbf{91.11\% \approx 91\%}.$$
- Across all possible prediction mixes $q$ on noisy images, the cap ranges from $0.90 + 0.10 \times 0.1022 = \mathbf{91.02\%}$ (all `e`) to $0.90 + 0.10 \times 0.1164 = \mathbf{91.16\%}$ (all `g`).
If a model scores $90\%$ on clean images ($A_{\text{clean}} = 0.90$), total validation accuracy is $0.90(0.90) + 0.10(1/9) = 82.11\%$. That is why Tier 3 logs **accuracy on images at or below $\tau$** separately alongside overall accuracy!

## 8. Runnable Python code

<p class="code-what"><strong>What this code shows:</strong> the highest accuracy a perfect model could reach when about one image in ten carries a random label, for uniform and real class shares.</p>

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

- **"We already proved those 10% images have zero class signal."** Careful! Step 1 used only *model-free* checks (1-NN, class $\chi^2$, horizontal-direction independence). That is why our ceiling is *conditional* and Step 3 checks whether trained models score near $11.1\%$ on the 238 validation images above $\tau$.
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
