---
title: Correlation & Nearest Neighbour (1-NN)
topic: stats
step_link: step-1.html
step_label: Steps 1–2
one_line: Measuring pixel-pattern similarity with Pearson r and testing whether each image's closest visual match shares its label.
prereqs: vectors-dot-product-cosine
plain: Correlation measures how closely two images rise and fall together pixel by pixel, ignoring their overall brightness and contrast. An image's nearest neighbour is the most correlated other image; checking whether it shares the label shows how strongly the labels follow the pictures.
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
<svg viewBox="0 0 600 262" role="img" aria-label="Section 8 batch of four 4-pixel images: each row is centred and scaled to unit length, so images 0 and 1 (the same pattern at twice the brightness) become identical rows. R = Z Z transpose holds every Pearson r; the diagonal is masked, each row's largest entry is its 1-NN, and 2 of 4 nearest neighbours share the query's label.">
<defs><pattern id="cd1-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#b8c1ce" stroke-width="1.2"/></pattern><marker id="cd1-k" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#4a5263"/></marker></defs>
<text x="10" y="26" font-size="11.5" fill="#1b202b" font-weight="700"><tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">i</tspan> · <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">y</tspan><tspan baseline-shift="sub" font-size="75%" font-style="italic" font-family="STIX Two Math, Georgia, serif">i</tspan></text>
<text x="80" y="26" font-size="11.5" fill="#1b202b" font-weight="700" text-anchor="middle"><tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">X</tspan>: raw pixels</text>
<text x="190" y="26" font-size="11.5" fill="#1b202b" font-weight="700" text-anchor="middle"><tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">Z</tspan>: centred, unit</text>
<text x="190" y="40" font-size="11.5" fill="#1b202b" font-weight="700" text-anchor="middle">length rows</text>
<line x1="116" y1="52" x2="150" y2="52" stroke="#4a5263" stroke-width="1.3" marker-end="url(#cd1-k)"/>
<text x="350" y="26" font-size="11.5" fill="#1b202b" font-weight="700" text-anchor="middle"><tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">R</tspan> = <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">Z</tspan> <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">Z</tspan><tspan baseline-shift="super" font-size="75%">⊤</tspan> (Pearson <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">r</tspan>)</text>
<text x="284" y="46" font-size="11" fill="#4a5263" text-anchor="middle">0</text>
<text x="328" y="46" font-size="11" fill="#4a5263" text-anchor="middle">1</text>
<text x="372" y="46" font-size="11" fill="#4a5263" text-anchor="middle">2</text>
<text x="416" y="46" font-size="11" fill="#4a5263" text-anchor="middle">3</text>
<text x="254" y="46" font-size="11" fill="#4a5263" text-anchor="end"><tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">j</tspan> →</text>
<text x="10" y="78" font-size="12" fill="#1b202b" font-weight="700">0 · a</text>
<rect x="52" y="84.5" width="11" height="3.5" fill="#4a5568"/>
<rect x="67" y="81" width="11" height="7" fill="#4a5568"/>
<rect x="82" y="77.5" width="11" height="10.5" fill="#4a5568"/>
<rect x="97" y="74" width="11" height="14" fill="#4a5568"/>
<line x1="50" y1="88" x2="112" y2="88" stroke="#8a94a6" stroke-width="1"/>
<line x1="160" y1="74" x2="222" y2="74" stroke="#8a94a6" stroke-width="1"/>
<rect x="162" y="74" width="11" height="14.8" fill="#e69f00"/>
<rect x="177" y="74" width="11" height="4.9" fill="#e69f00"/>
<rect x="192" y="69.1" width="11" height="4.9" fill="#005ab5"/>
<rect x="207" y="59.2" width="11" height="14.8" fill="#005ab5"/>
<rect x="262" y="56" width="44" height="36" fill="url(#cd1-hatch)" stroke="#fff"/>
<text x="284" y="78" font-size="11" fill="#4a5568" font-weight="700" text-anchor="middle">−∞</text>
<rect x="306" y="56" width="44" height="36" fill="#005ab5" fill-opacity="0.85" stroke="#fff"/>
<text x="328" y="78" font-size="11" fill="#fff" font-weight="700" text-anchor="middle">1.000</text>
<rect x="350" y="56" width="44" height="36" fill="#a85400" fill-opacity="0.85" stroke="#fff"/>
<text x="372" y="78" font-size="11" fill="#fff" font-weight="700" text-anchor="middle">−1.000</text>
<rect x="394" y="56" width="44" height="36" fill="#a85400" fill-opacity="0.85" stroke="#fff"/>
<text x="416" y="78" font-size="11" fill="#fff" font-weight="700" text-anchor="middle">−0.997</text>
<rect x="307.5" y="57.5" width="41" height="33" fill="none" stroke="#1e6b43" stroke-width="3"/>
<text x="452" y="78" font-size="12" fill="#1b202b" font-weight="700" text-anchor="middle">1</text>
<text x="500" y="78" font-size="12" fill="#1b202b" text-anchor="middle">a vs a</text>
<text x="552" y="78" font-size="12" fill="#1e6b43" font-weight="700" text-anchor="middle">✓ same</text>
<text x="10" y="118" font-size="12" fill="#1b202b" font-weight="700">1 · a</text>
<rect x="52" y="121" width="11" height="7" fill="#4a5568"/>
<rect x="67" y="114" width="11" height="14" fill="#4a5568"/>
<rect x="82" y="107" width="11" height="21" fill="#4a5568"/>
<rect x="97" y="100" width="11" height="28" fill="#4a5568"/>
<line x1="50" y1="128" x2="112" y2="128" stroke="#8a94a6" stroke-width="1"/>
<line x1="160" y1="114" x2="222" y2="114" stroke="#8a94a6" stroke-width="1"/>
<rect x="162" y="114" width="11" height="14.8" fill="#e69f00"/>
<rect x="177" y="114" width="11" height="4.9" fill="#e69f00"/>
<rect x="192" y="109.1" width="11" height="4.9" fill="#005ab5"/>
<rect x="207" y="99.2" width="11" height="14.8" fill="#005ab5"/>
<rect x="262" y="96" width="44" height="36" fill="#005ab5" fill-opacity="0.85" stroke="#fff"/>
<text x="284" y="118" font-size="11" fill="#fff" font-weight="700" text-anchor="middle">1.000</text>
<rect x="306" y="96" width="44" height="36" fill="url(#cd1-hatch)" stroke="#fff"/>
<text x="328" y="118" font-size="11" fill="#4a5568" font-weight="700" text-anchor="middle">−∞</text>
<rect x="350" y="96" width="44" height="36" fill="#a85400" fill-opacity="0.85" stroke="#fff"/>
<text x="372" y="118" font-size="11" fill="#fff" font-weight="700" text-anchor="middle">−1.000</text>
<rect x="394" y="96" width="44" height="36" fill="#a85400" fill-opacity="0.85" stroke="#fff"/>
<text x="416" y="118" font-size="11" fill="#fff" font-weight="700" text-anchor="middle">−0.997</text>
<rect x="263.5" y="97.5" width="41" height="33" fill="none" stroke="#1e6b43" stroke-width="3"/>
<text x="452" y="118" font-size="12" fill="#1b202b" font-weight="700" text-anchor="middle">0</text>
<text x="500" y="118" font-size="12" fill="#1b202b" text-anchor="middle">a vs a</text>
<text x="552" y="118" font-size="12" fill="#1e6b43" font-weight="700" text-anchor="middle">✓ same</text>
<text x="10" y="158" font-size="12" fill="#1b202b" font-weight="700">2 · b</text>
<rect x="52" y="154" width="11" height="14" fill="#4a5568"/>
<rect x="67" y="157.5" width="11" height="10.5" fill="#4a5568"/>
<rect x="82" y="161" width="11" height="7" fill="#4a5568"/>
<rect x="97" y="164.5" width="11" height="3.5" fill="#4a5568"/>
<line x1="50" y1="168" x2="112" y2="168" stroke="#8a94a6" stroke-width="1"/>
<line x1="160" y1="154" x2="222" y2="154" stroke="#8a94a6" stroke-width="1"/>
<rect x="162" y="139.2" width="11" height="14.8" fill="#005ab5"/>
<rect x="177" y="149.1" width="11" height="4.9" fill="#005ab5"/>
<rect x="192" y="154" width="11" height="4.9" fill="#e69f00"/>
<rect x="207" y="154" width="11" height="14.8" fill="#e69f00"/>
<rect x="262" y="136" width="44" height="36" fill="#a85400" fill-opacity="0.85" stroke="#fff"/>
<text x="284" y="158" font-size="11" fill="#fff" font-weight="700" text-anchor="middle">−1.000</text>
<rect x="306" y="136" width="44" height="36" fill="#a85400" fill-opacity="0.85" stroke="#fff"/>
<text x="328" y="158" font-size="11" fill="#fff" font-weight="700" text-anchor="middle">−1.000</text>
<rect x="350" y="136" width="44" height="36" fill="url(#cd1-hatch)" stroke="#fff"/>
<text x="372" y="158" font-size="11" fill="#4a5568" font-weight="700" text-anchor="middle">−∞</text>
<rect x="394" y="136" width="44" height="36" fill="#005ab5" fill-opacity="0.85" stroke="#fff"/>
<text x="416" y="158" font-size="11" fill="#fff" font-weight="700" text-anchor="middle">0.997</text>
<rect x="395.5" y="137.5" width="41" height="33" fill="none" stroke="#1e6b43" stroke-width="3"/>
<text x="452" y="158" font-size="12" fill="#1b202b" font-weight="700" text-anchor="middle">3</text>
<text x="500" y="158" font-size="12" fill="#1b202b" text-anchor="middle">b vs a</text>
<text x="552" y="158" font-size="12" fill="#c8102e" font-weight="700" text-anchor="middle">✗ differ</text>
<text x="10" y="198" font-size="12" fill="#1b202b" font-weight="700">3 · a</text>
<rect x="52" y="194" width="11" height="14" fill="#4a5568"/>
<rect x="67" y="197.5" width="11" height="10.5" fill="#4a5568"/>
<rect x="82" y="200.3" width="11" height="7.7" fill="#4a5568"/>
<rect x="97" y="204.5" width="11" height="3.5" fill="#4a5568"/>
<line x1="50" y1="208" x2="112" y2="208" stroke="#8a94a6" stroke-width="1"/>
<line x1="160" y1="194" x2="222" y2="194" stroke="#8a94a6" stroke-width="1"/>
<rect x="162" y="179.5" width="11" height="14.5" fill="#005ab5"/>
<rect x="177" y="189.5" width="11" height="4.5" fill="#005ab5"/>
<rect x="192" y="194" width="11" height="3.5" fill="#e69f00"/>
<rect x="207" y="194" width="11" height="15.5" fill="#e69f00"/>
<rect x="262" y="176" width="44" height="36" fill="#a85400" fill-opacity="0.85" stroke="#fff"/>
<text x="284" y="198" font-size="11" fill="#fff" font-weight="700" text-anchor="middle">−0.997</text>
<rect x="306" y="176" width="44" height="36" fill="#a85400" fill-opacity="0.85" stroke="#fff"/>
<text x="328" y="198" font-size="11" fill="#fff" font-weight="700" text-anchor="middle">−0.997</text>
<rect x="350" y="176" width="44" height="36" fill="#005ab5" fill-opacity="0.85" stroke="#fff"/>
<text x="372" y="198" font-size="11" fill="#fff" font-weight="700" text-anchor="middle">0.997</text>
<rect x="394" y="176" width="44" height="36" fill="url(#cd1-hatch)" stroke="#fff"/>
<text x="416" y="198" font-size="11" fill="#4a5568" font-weight="700" text-anchor="middle">−∞</text>
<rect x="351.5" y="177.5" width="41" height="33" fill="none" stroke="#1e6b43" stroke-width="3"/>
<text x="452" y="198" font-size="12" fill="#1b202b" font-weight="700" text-anchor="middle">2</text>
<text x="500" y="198" font-size="12" fill="#1b202b" text-anchor="middle">a vs b</text>
<text x="552" y="198" font-size="12" fill="#c8102e" font-weight="700" text-anchor="middle">✗ differ</text>
<text x="452" y="26" font-size="11.5" fill="#1b202b" font-weight="700" text-anchor="middle"><tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">j</tspan>*</text>
<text x="452" y="40" font-size="11" fill="#4a5263" text-anchor="middle">argmax</text>
<text x="526" y="26" font-size="11.5" fill="#1b202b" font-weight="700" text-anchor="middle">labels match?</text>
<text x="10" y="238" font-size="11" fill="#4a5263">Rows 0 and 1 are one pattern at 2× brightness: identical <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">Z</tspan> rows, so <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">r</tspan> = 1.000.</text>
<text x="10" y="254" font-size="11" fill="#4a5263">Diagonal masked (else every image finds itself). Same-label rate = 2 / 4 = 0.5, as the Section 8 code prints.</text>
</svg>
<figcaption>The four-image batch of Section 8 run through the pipeline: centre and unit-normalise each row, form $R = Z Z^\top$, mask the diagonal, and take each row's argmax (green box) as its 1-NN. The project runs the same steps on $N = 30{,}000$ rows of $1{,}024$ pixels.</figcaption>
</figure>

## 5. Formal definition

For two non-constant image vectors $\mathbf{x}, \mathbf{y} \in \mathbb{R}^d$ with pixel means $\bar{x}, \bar{y}$:
$$r(\mathbf{x}, \mathbf{y}) = \frac{\sum_{p=1}^{d} (x_p - \bar{x})(y_p - \bar{y})}{\sqrt{\sum_{p=1}^{d} (x_p - \bar{x})^2} \, \sqrt{\sum_{p=1}^{d} (y_p - \bar{y})^2}} \in [-1, 1].$$
Given a reference set $\mathcal{R}$ (strictly $\mathcal{R} = \text{train} \setminus \{i\}$ in Step 2 so validation/test never leak), the **1-NN index** and **same-label indicator** are
$$j^*(i) = \arg\max_{j \in \mathcal{R}} r(\mathbf{x}_i, \mathbf{x}_j), \qquad I_i = \mathbb{1}\!\left[y_i = y_{j^*(i)}\right].$$

## 6. Why Pearson $r$ is invariant to linear brightness/contrast changes {toc="Why brightness and contrast do not matter"}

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

<p class="code-what"><strong>What this code shows:</strong> the Pearson nearest neighbour of each of four toy 4-pixel images and the share whose neighbour has the same label.</p>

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
- **"A low raw-pixel 1-NN rate proves no model can classify those images."** False — raw-pixel 1-NN weights all 1,024 pixels equally and ignores local spatial patterns. Steps 3 and 5 must check whether trained models find signal where 1-NN cannot.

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
