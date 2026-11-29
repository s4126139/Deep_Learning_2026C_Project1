---
title: t-SNE
topic: signals
step_link: step-1.html
step_label: Step 1
one_line: A non-linear 2-D embedding that preserves local neighbour probabilities using a heavy-tailed Student-t kernel, revealing our 10% streak island.
prereqs: pca, correlation-nearest-neighbour
plain: t-SNE draws images with many pixels as points on a flat map, placing similar images close together. It is good for spotting groups, but the distances between far-apart groups and the sizes of the groups on the map carry little meaning.
---

## 1. Why it matters here

Linear [PCA](pca.html) spreads total pixel variance across 377 axes, so a 2-D linear shadow blurs classes together. In [Step 1](../step-1.html), running **t-SNE** ([van der Maaten & Hinton, 2008](../references.html#ref-vandermaaten2008)) on 5,000 random images (`01_eda.ipynb`, Section 7) and clustering with **DBSCAN** ([Ester et al., 1996](../references.html#ref-ester1996)) isolated a **detached island of 500 images ($10.0\%$)** that coincides with high `line_ratio` ($67.2\%$ above $2.6$, holding $336$ of the sample's $341$ images above $2.6$; `ROC-AUC = 0.9927`, the probability a random island image has a higher `line_ratio` than a non-island image) and carries chance-level labels (`1-NN = 12.6%` vs `73.1%` in the main body, $\chi^2 = 4.3$). Because this check reuses the same nearest-neighbour label tests, it confirms the pixel-space streak population rather than providing an independent label test.

## 2. Prerequisites

[Principal Component Analysis (PCA)](pca.html) · [Correlation & Nearest Neighbour (1-NN)](correlation-nearest-neighbour.html).

## 3. Concrete example

Think of flattening a tangled 3-D (or 1,024-D!) yarn ball onto a desk: you cannot keep *every* far-away distance accurate, so t-SNE focuses strictly on keeping **close neighbours close** while letting distant clusters push apart into clean islands.

<figure>
<img src="../../artifacts/figures/eda_tsne.png" alt="Two-dimensional t-SNE map of 5,000 spectra showing a main overlapping cloud and a detached 500-image crescent island mixing all nine classes">
<figcaption>Step 1 t-SNE projection of 5,000 spectra: the detached crescent on the right holds $500/5{,}000 = 10.0\%$ of images, mixing all nine labels.</figcaption>
</figure>

## 4. Schematic

t-SNE turns high-dimensional distances into Gaussian neighbour probabilities $p_{ij}$, turns 2-D map distances into heavy-tailed Student-$t$ probabilities $q_{ij}$, and moves the 2-D points by gradient descent to minimise the mismatch $D_{\text{KL}}(P \| Q)$.

<figure>
<svg viewBox="0 0 600 246" role="img" aria-label="Left: in high dimensions a Gaussian kernel turns distance into neighbour probability, with width sigma_i set by perplexity. Middle: in the 2-D map the Student-t kernel 1 / (1 + d squared) has a heavier tail: at distance 3 it is 0.100 against the Gaussian 0.011, 9 times larger. Right: the KL cost p ln(p / q) is large when close neighbours are placed far apart (p = 0.1, q = 0.001 gives 0.461) and near zero when distant points are placed close (p = 0.001, q = 0.1 gives −0.005).">
<defs><marker id="td1-k" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#4a5263"/></marker></defs>
<text x="10" y="22" font-size="12" fill="#1b202b" font-weight="700">High-D: Gaussian <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">p</tspan><tspan baseline-shift="sub" font-size="75%" font-style="italic" font-family="STIX Two Math, Georgia, serif">j|i</tspan></text>
<text x="10" y="41" font-size="11" fill="#4a5263">width <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">σ</tspan><tspan baseline-shift="sub" font-size="75%" font-style="italic" font-family="STIX Two Math, Georgia, serif">i</tspan> set by perplexity</text>
<line x1="24" y1="160" x2="177.8" y2="160" stroke="#8a94a6" stroke-width="1"/>
<line x1="24" y1="160" x2="24" y2="56.3" stroke="#8a94a6" stroke-width="1"/>
<text x="24" y="174" font-size="11" fill="#4a5263" text-anchor="middle">0</text>
<text x="61.5" y="174" font-size="11" fill="#4a5263" text-anchor="middle">1</text>
<text x="99" y="174" font-size="11" fill="#4a5263" text-anchor="middle">2</text>
<text x="136.5" y="174" font-size="11" fill="#4a5263" text-anchor="middle">3</text>
<text x="174" y="174" font-size="11" fill="#4a5263" text-anchor="middle">4</text>
<text x="174" y="188" font-size="11" fill="#4a5263" text-anchor="end">distance <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">d</tspan></text>
<text x="20" y="68" font-size="11" fill="#4a5263" text-anchor="end">1</text>
<polyline points="24,64 28.7,64.7 33.4,67 38.1,70.5 42.8,75.3 47.4,81 52.1,87.5 56.8,94.5 61.5,101.8 66.2,109 70.9,116 75.6,122.7 80.2,128.8 84.9,134.4 89.6,139.2 94.3,143.4 99,147 103.7,150 108.4,152.4 113.1,154.3 117.8,155.8 122.4,156.9 127.1,157.8 131.8,158.5 136.5,158.9 141.2,159.3 145.9,159.5 150.6,159.7 155.2,159.8 159.9,159.9 164.6,159.9 169.3,159.9 174,160" fill="none" stroke="#005ab5" stroke-width="2"/>
<circle cx="46.5" cy="79.8" r="3.5" fill="#005ab5" stroke="#fff" stroke-width="1.2"/>
<text x="52.5" y="75.8" font-size="11" fill="#005ab5" font-weight="700" paint-order="stroke" stroke="#fff" stroke-width="3" stroke-linejoin="round">near: high</text>
<circle cx="136.5" cy="158.9" r="3.5" fill="#005ab5" stroke="#fff" stroke-width="1.2"/>
<text x="142.5" y="150.9" font-size="11" fill="#005ab5" font-weight="700" paint-order="stroke" stroke="#fff" stroke-width="3" stroke-linejoin="round">far: ≈ 0</text>
<line x1="186" y1="110" x2="206" y2="110" stroke="#4a5263" stroke-width="1.6" marker-end="url(#td1-k)"/>
<text x="212" y="22" font-size="12" fill="#1b202b" font-weight="700">2-D map: Student-<tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">t</tspan> <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">q</tspan><tspan baseline-shift="sub" font-size="75%" font-style="italic" font-family="STIX Two Math, Georgia, serif">ij</tspan></text>
<text x="212" y="41" font-size="11" fill="#4a5263">(1 + <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">d</tspan><tspan dx="1.5" baseline-shift="super" font-size="75%">2</tspan>)<tspan baseline-shift="super" font-size="75%">−1</tspan> vs Gaussian (dashed)</text>
<line x1="226" y1="160" x2="379.8" y2="160" stroke="#8a94a6" stroke-width="1"/>
<line x1="226" y1="160" x2="226" y2="56.3" stroke="#8a94a6" stroke-width="1"/>
<text x="226" y="174" font-size="11" fill="#4a5263" text-anchor="middle">0</text>
<text x="263.5" y="174" font-size="11" fill="#4a5263" text-anchor="middle">1</text>
<text x="301" y="174" font-size="11" fill="#4a5263" text-anchor="middle">2</text>
<text x="338.5" y="174" font-size="11" fill="#4a5263" text-anchor="middle">3</text>
<text x="376" y="174" font-size="11" fill="#4a5263" text-anchor="middle">4</text>
<text x="376" y="188" font-size="11" fill="#4a5263" text-anchor="end">distance <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">d</tspan></text>
<text x="222" y="68" font-size="11" fill="#4a5263" text-anchor="end">1</text>
<polyline points="226,64 230.7,64.7 235.4,67 240.1,70.5 244.8,75.3 249.4,81 254.1,87.5 258.8,94.5 263.5,101.8 268.2,109 272.9,116 277.6,122.7 282.2,128.8 286.9,134.4 291.6,139.2 296.3,143.4 301,147 305.7,150 310.4,152.4 315.1,154.3 319.8,155.8 324.4,156.9 329.1,157.8 333.8,158.5 338.5,158.9 343.2,159.3 347.9,159.5 352.6,159.7 357.2,159.8 361.9,159.9 366.6,159.9 371.3,159.9 376,160" fill="none" stroke="#8a94a6" stroke-width="2" stroke-dasharray="5,3"/>
<polyline points="226,64 230.7,65.5 235.4,69.6 240.1,75.8 244.8,83.2 249.4,91 254.1,98.6 258.8,105.6 263.5,112 268.2,117.6 272.9,122.5 277.6,126.8 282.2,130.5 286.9,133.6 291.6,136.4 296.3,138.7 301,140.8 305.7,142.6 310.4,144.2 315.1,145.5 319.8,146.8 324.4,147.8 329.1,148.8 333.8,149.6 338.5,150.4 343.2,151.1 347.9,151.7 352.6,152.3 357.2,152.8 361.9,153.2 366.6,153.6 371.3,154 376,154.4" fill="none" stroke="#a85400" stroke-width="2"/>
<circle cx="338.5" cy="150.4" r="3.5" fill="#a85400" stroke="#fff" stroke-width="1.2"/>
<circle cx="338.5" cy="158.9" r="3.5" fill="#8a94a6" stroke="#fff" stroke-width="1.2"/>
<text x="301" y="208" font-size="11" fill="#a85400" font-weight="700" text-anchor="middle">at <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">d</tspan> = 3: 0.100 vs 0.011, 9× heavier</text>
<line x1="388" y1="110" x2="408" y2="110" stroke="#4a5263" stroke-width="1.6" marker-end="url(#td1-k)"/>
<text x="414" y="22" font-size="12" fill="#1b202b" font-weight="700">Minimise KL(<tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">P</tspan> ‖ <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">Q</tspan>)</text>
<text x="414" y="41" font-size="11" fill="#4a5263">each pair costs <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">p</tspan> ln(<tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">p</tspan> / <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">q</tspan>)</text>
<text x="414" y="66" font-size="11" fill="#1b202b" font-weight="700">close in high-D, far in 2-D</text>
<text x="414" y="81" font-size="11" fill="#4a5263"><tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">p</tspan> = 0.1, <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">q</tspan> = 0.001</text>
<rect x="414" y="89" width="156.6" height="10" fill="#c8102e"/>
<text x="414" y="114" font-size="11" fill="#c8102e" font-weight="700">cost +0.461: strong pull together</text>
<text x="414" y="144" font-size="11" fill="#1b202b" font-weight="700">far in high-D, close in 2-D</text>
<text x="414" y="159" font-size="11" fill="#4a5263"><tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">p</tspan> = 0.001, <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">q</tspan> = 0.1</text>
<rect x="414" y="167" width="1.6" height="10" fill="#4a5263"/>
<text x="414" y="192" font-size="11" fill="#4a5263" font-weight="700">cost −0.005: almost no push apart</text>
<text x="414" y="232" font-size="11" fill="#4a5263">so t-SNE keeps neighbours together</text>
</svg>
<figcaption>The three pieces of t-SNE with hand-checkable values: kernels drawn unnormalised ($e^{-d^2/2}$ and $1/(1 + d^2)$, both $1$ at $d = 0$), and two example pairs costed with the natural log.</figcaption>
</figure>

## 5. Formal definition

Given high-dimensional points $\mathbf{x}_1, \dots, \mathbf{x}_n \in \mathbb{R}^d$ and 2-D map coordinates $\mathbf{y}_1, \dots, \mathbf{y}_n \in \mathbb{R}^2$:

- **High-D conditional & symmetrised neighbour probabilities:**
  $$p_{j|i} = \frac{\exp(-\|\mathbf{x}_i - \mathbf{x}_j\|_2^2 / (2\sigma_i^2))}{\sum_{k \ne i} \exp(-\|\mathbf{x}_i - \mathbf{x}_k\|_2^2 / (2\sigma_i^2))}, \qquad p_{ij} = \frac{p_{j|i} + p_{i|j}}{2n},$$
  where $\sigma_i$ is tuned per point so the effective neighbour count (**perplexity** $= 2^{H(P_i)}$, with Shannon entropy in bits $H(P_i) = -\sum_{j \ne i} p_{j|i}\log_2 p_{j|i}$) equals a chosen target (e.g., $30$).
- **Low-D heavy-tailed (Student-$t$, 1 df) affinities:**
  $$q_{ij} = \frac{(1 + \|\mathbf{y}_i - \mathbf{y}_j\|_2^2)^{-1}}{\sum_{k \ne l} (1 + \|\mathbf{y}_k - \mathbf{y}_l\|_2^2)^{-1}}, \qquad q_{ii} = 0.$$
- **Objective (Kullback–Leibler divergence):**
  $$C(\mathbf{y}_1, \dots, \mathbf{y}_n) = D_{\text{KL}}(P \| Q) = \sum_{i \ne j} p_{ij} \log \frac{p_{ij}}{q_{ij}}.$$

## 6. Why Student-$t$ tails and KL asymmetry matter

1. **The crowding problem:** In 1,024-D, a point can have hundreds of moderately distant neighbours; in 2-D, there is far less area to fit them. Using a heavy-tailed $1 / (1 + d^2)$ kernel lets moderately distant points sit far apart in 2-D without paying a huge penalty, preventing the whole map from collapsing into one dense blob.
2. **Asymmetry of $D_{\text{KL}}(P \| Q)$:**
   - If two points are close in high-D ($p_{ij}$ large) but far in 2-D ($q_{ij}$ tiny), $p_{ij}\log(p_{ij}/q_{ij})$ is **huge** $\implies$ strong attraction keeps neighbours together.
   - If two points are far in high-D ($p_{ij} \approx 0$) but close in 2-D, $p_{ij}\log(p_{ij}/q_{ij}) \approx 0$ $\implies$ almost no penalty!
3. **Consequence:** Tight clusters in t-SNE are strong visual hypotheses, *never* proof on their own — every island must be verified with hard statistics (which is why Step 1 checked the crescent with 1-NN, $\chi^2$, and `line_ratio` ROC-AUC).

## 7. Worked example (Step 1 crescent verification)

In `notebooks/01_eda.ipynb` Cell 30 (5,000-image subsample, PCA-50 pre-reduction):

- **DBSCAN** ([Ester et al., 1996](../references.html#ref-ester1996), density-based clustering that groups nearby points without fixing the cluster count) on the 2-D t-SNE layout isolated the detached island (2nd-largest cluster): **$500 / 5{,}000 = 10.0\%$**, staying stable across $\varepsilon \in \{3.0, 3.5, 4.0\}$ ($506, 500, 505$ images).
- Label-free `line_ratio` separates the island from the main cloud with **`ROC-AUC = 0.9927`**: $336$ of the $500$ island images ($67.2\%$) exceed `2.6`, capturing $336$ of the sample's $341$ images above `2.6`.
- Reusing the Step 1 nearest-neighbour labels gives a within-island 1-NN same-label rate of **$12.6\%$** ($63/500$) against **$73.1\%$** ($3{,}290/4{,}500$) in the main cloud, and class-share $\chi^2 = \mathbf{4.3}$ (far below $15.51$). Because these label tests reuse the same 1-NN matches, the island confirms the pixel-space streak population rather than the label test independently.

## 8. Runnable Python code

<p class="code-what"><strong>What this code shows:</strong> t-SNE embedding two well-separated toy clusters from 10 dimensions into 2 and measuring the gap between their centres.</p>

```python
import numpy as np
from sklearn.manifold import TSNE

rng = np.random.default_rng(3007)
# Two tiny separated clusters in 10-D (illustrative)
X = np.vstack([rng.normal(0, 0.5, (25, 10)), rng.normal(4, 0.5, (25, 10))])
Y = TSNE(n_components=2, perplexity=10, random_state=3007, init="pca").fit_transform(X)
print("Embedded shape:", Y.shape, "cluster centre gap:",
      round(float(np.linalg.norm(Y[:25].mean(0) - Y[25:].mean(0))), 2))
```

## 9. Common misconceptions

- **"Cluster A is twice as wide as Cluster B on t-SNE, so A has twice the variance."** Wrong! Because $\sigma_i$ adapts per point to match perplexity, t-SNE automatically expands dense clusters and shrinks sparse ones.
- **"The distance between two separated islands measures how different they are."** Wrong — global distances between disconnected islands depend heavily on perplexity and random initialisation.
- **"We can feed t-SNE coordinates into our classifier."** Never! Standard t-SNE has no out-of-sample transform for new images in Cell 3 (`instructor_dataset.npz`).

## 10. Exercises

<details>
<summary>Exercise 1: Why does `01_eda.ipynb` check the t-SNE crescent using `line_ratio` ROC-AUC (`0.9927`) instead of simply dropping every point inside the t-SNE crescent?</summary>

First, t-SNE cannot embed new images in Cell 3; second, t-SNE was run on a 5,000-image subsample; third, `line_ratio` is a fast, exact, label-free formula we can compute cleanly on all 30,000 images without touching labels.

</details>

<details>
<summary>Exercise 2: In $D_{\text{KL}}(P \| Q)$, what happens to $p_{ij}\log(p_{ij}/q_{ij})$ as $p_{ij} \to 0^+$?</summary>

By L'Hôpital's rule, $\lim_{p \to 0^+} p \log p = 0$, so distant high-D pairs ($p_{ij} \approx 0$) contribute almost nothing to the objective — explaining why t-SNE focuses on local structure.

</details>

## 11. Sources

[van der Maaten & Hinton (2008)](../references.html#ref-vandermaaten2008) · [Ester et al. (1996)](../references.html#ref-ester1996) · Applied as a descriptive Step 1 pixel-space check verified by model-free statistics (`notebooks/01_eda.ipynb`, Sections 7 and 9).
