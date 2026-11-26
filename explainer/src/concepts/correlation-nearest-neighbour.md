---
title: Correlation & Nearest Neighbour (1-NN)
topic: stats
step_link: step-1.html
step_label: Steps 1–2
one_line: Measuring pixel-pattern similarity with Pearson r and testing whether each image's closest visual match shares its label.
prereqs: vectors-dot-product-cosine
---

## 1. Why it matters here

Pearson correlation and 1-Nearest Neighbour (1-NN) power three core checks in our project:
1. **Near-duplicate leakage screen** ([Step 1](../step-1.html) & [Step 2](../step-2.html); [Barz & Denzler, 2020](../references.html#ref-barz2020)): found $r_{\max} = 0.972$, zero images $\ge 0.98$, and $0$ same-label cross-split pairs $\ge 0.95$.
2. **Fourier symmetry check** ([Step 1](../step-1.html)): $r = 1.0000$ under $(16, 16)$ point reflection vs median $r = 0.7497$ (range $0.3939\text{–}0.9663$) under plain $180^\circ$ rotation.
3. **Train-only threshold $\tau$** ([Step 2](../step-2.html)): within-train 1-NN same-label rate drops from $71.48\%$ (clean anchor) to $12.1\%$ in Bin 19 (matching $11.12\%$ chance).

## 2. Prerequisites

[Vectors, Dot Product, Norms & Cosine](vectors-dot-product-cosine.html).

## 3. Concrete example

Take one query image $\mathbf{x}_i \in \mathbb{R}^{1024}$ and compute its Pearson correlation $r(\mathbf{x}_i, \mathbf{x}_j)$ with every other training image $j \ne i$. Pick the single winner $j^* = \arg\max_{j \ne i} r(\mathbf{x}_i, \mathbf{x}_j)$. If labels are meaningful, $y_{j^*}$ matches $y_i$ about $71.5\%$ of the time; if labels are random, $y_{j^*}$ matches only $\sum_c p_c^2 = 11.12\%$ of the time!

<figure>
<img src="../../artifacts/figures/eda_nn_similarity.png" alt="Histogram of nearest-neighbour Pearson correlations peaking around 0.75 to 0.85 with a right shoulder near 0.90 to 0.94 and zero pairs at or above 0.98">
<figcaption>Step 1 all-pairs 1-NN Pearson correlation histogram: zero images reach $0.98$; the $0.89\text{–}0.94$ right shoulder consists mainly of thin-line streak images with conflicting labels.</figcaption>
</figure>

## 4. Schematic

Row-standardising every image to zero mean and unit $L_2$ norm turns an all-pairs correlation search across $N$ images into a single matrix product $R = Z Z^\top$.

<figure>
<svg viewBox="0 0 600 104" role="img" aria-label="Schematic: N by 1024 images centred and L2-normalised into Z, multiplied as Z Z transpose, diagonal masked, row argmax finds 1-NN">
  <rect x="10" y="18" width="136" height="66" rx="7" fill="#eef5fc" stroke="#005ab5"/>
  <text x="78" y="44" text-anchor="middle" font-weight="700" font-size="12" fill="#005ab5">X (N × 1,024)</text>
  <text x="78" y="64" text-anchor="middle" font-size="10.5" fill="#4a5263">Flattened pixels</text>

  <line x1="146" y1="51" x2="178" y2="51" stroke="#4a5263" stroke-width="1.6"/>
  <rect x="182" y="18" width="136" height="66" rx="7" fill="#fff6eb" stroke="#a85400"/>
  <text x="250" y="44" text-anchor="middle" font-weight="700" font-size="12" fill="#a85400">Row-norm Z</text>
  <text x="250" y="64" text-anchor="middle" font-size="10.5" fill="#4a5263">mean 0, ‖zᵢ‖₂ = 1</text>

  <line x1="318" y1="51" x2="350" y2="51" stroke="#4a5263" stroke-width="1.6"/>
  <rect x="354" y="18" width="108" height="66" rx="7" fill="#f0f2f5" stroke="#4a5568"/>
  <text x="408" y="44" text-anchor="middle" font-weight="700" font-size="12" fill="#1b202b">R = Z Zᵀ</text>
  <text x="408" y="64" text-anchor="middle" font-size="10.5" fill="#4a5263">Mask diag = −∞</text>

  <line x1="462" y1="51" x2="490" y2="51" stroke="#1e6b43" stroke-width="1.6"/>
  <rect x="494" y="18" width="96" height="66" rx="7" fill="#eef7f1" stroke="#1e6b43"/>
  <text x="542" y="44" text-anchor="middle" font-weight="700" font-size="12" fill="#1e6b43">1-NN j*</text>
  <text x="542" y="64" text-anchor="middle" font-size="10.5" fill="#4a5263">argmax Rᵢⱼ</text>
</svg>
</figure>

## 5. Formal definition

For two non-constant image vectors $\mathbf{x}, \mathbf{y} \in \mathbb{R}^d$ with pixel means $\bar{x}, \bar{y}$:
$$r(\mathbf{x}, \mathbf{y}) = \frac{\sum_{p=1}^{d} (x_p - \bar{x})(y_p - \bar{y})}{\sqrt{\sum_{p=1}^{d} (x_p - \bar{x})^2} \, \sqrt{\sum_{p=1}^{d} (y_p - \bar{y})^2}} \in [-1, 1].$$
Given a reference set $\mathcal{R}$ (strictly $\mathcal{R} = \text{train} \setminus \{i\}$ in Step 2 so validation/test never leak), the **1-NN index** and **same-label indicator** are
$$j^*(i) = \arg\max_{j \in \mathcal{R}} r(\mathbf{x}_i, \mathbf{x}_j), \qquad I_i = \mathbb{1}\!\left[y_i = y_{j^*(i)}\right].$$

## 6. Why Pearson $r$ is invariant to linear brightness/contrast changes

1. Replace $\mathbf{y}$ by $\mathbf{y}' = a\mathbf{y} + b$ with $a > 0$ and any shift $b \in \mathbb{R}$.
2. Its mean shifts identically: $\bar{y}' = a\bar{y} + b$, so every centred pixel satisfies $y'_p - \bar{y}' = a(y_p - \bar{y})$.
3. Factor $a$ out of the numerator and $\sqrt{a^2} = a$ out of the denominator:
   $$r(\mathbf{x}, a\mathbf{y} + b) = \frac{a \sum (x_p - \bar{x})(y_p - \bar{y})}{a \sqrt{\sum (x_p - \bar{x})^2}\sqrt{\sum (y_p - \bar{y})^2}} = r(\mathbf{x}, \mathbf{y}).$$
4. Thus Pearson $r$ catches duplicate spectra even if one had slightly rescaled contrast or brightness.

## 7. Worked example (Project 1 audit numbers)

- **Step 1 full-dataset 1-NN (`01_eda.ipynb`):** $r_{\max} = 0.972$; $0$ images $\ge 0.98$; $34$ images $\ge 0.95$ ($32$ conflicting labels, $2$ same); $1{,}711$ images $\ge 0.90$ ($1{,}466$ conflicting = $86\%$); overall 1-NN same-label rate $= 67.0\%$.
- **Step 2 cross-split leakage audit (`02_split.ipynb`):** Among those $34$ images with $r \ge 0.95$, $15$ had their 1-NN in a different split, forming **9 unique cross-split 1-NN pairs** (fewer than 15 because some pairs are mutual nearest neighbours); counting *every* cross-split pair with $r \ge 0.95$ (not only 1-NN pairs) gives **13** across all 28 unordered pairs $\ge 0.95$, with **0 same-label pairs**.
- **Step 2 within-train 1-NN anchor:** Across bins 0–9 ($n = 10{,}498$ training images at or below median `line_ratio` $1.7897$), $7{,}504 / 10{,}498 = \mathbf{71.48\%}$ match their training 1-NN's label.

## 8. Runnable Python code

```python
import numpy as np

# Illustrative 4-image mini-batch (each 4 pixels; every row has a unique 1-NN)
X = np.array([[1, 2, 3, 4], [2, 4, 6, 8], [4, 3, 2, 1], [4, 3, 2.2, 1.0]])
y = np.array(["a", "a", "b", "a"])
Z = X - X.mean(axis=1, keepdims=True)
Z /= np.linalg.norm(Z, axis=1, keepdims=True)
R = Z @ Z.T
np.fill_diagonal(R, -np.inf)
nn = R.argmax(axis=1)
print("1-NN idx:", nn, "max r:", np.round(R.max(axis=1), 4), "same:", (y == y[nn]).mean())
# 1-NN idx: [1 0 3 2] max r: [1.     1.     0.9971 0.9971] same: 0.5
```

## 9. Common misconceptions

- **"High correlation $r = 0.96$ means two images are duplicates."** Not necessarily! Our highest-correlation pairs ($r = 0.956\text{–}0.972$) are thin horizontal-line spectra that look alike on raw pixels yet carry completely different labels.
- **"A low raw-pixel 1-NN rate proves no model can classify those images."** False — raw-pixel 1-NN weights all 1,024 pixels equally and ignores local spatial filters. Steps 3 and 5 must check whether a CNN finds signal where 1-NN cannot.

## 10. Exercises

<details>
<summary>Exercise 1: Why must we set the diagonal of $R = Z Z^\top$ to $-\infty$ before taking `argmax`?</summary>

Every image correlates at $r = +1.0$ with *itself*! Without masking the diagonal, every image's nearest neighbour would trivially be itself, giving a fake $100\%$ same-label rate.

</details>

<details>
<summary>Exercise 2: What happens if you run 1-NN on all 30,000 images to choose a training cleaning threshold $\tau$?</summary>

Searching validation and test images as neighbours leaks their labels into the threshold choice ([Kapoor & Narayanan, 2023](../references.html#ref-kapoor2023)), which is why Step 2 searches strictly inside `train_idx`.

</details>

## 11. Sources

[Barz & Denzler (2020)](../references.html#ref-barz2020) · [Kapoor & Narayanan (2023)](../references.html#ref-kapoor2023).
