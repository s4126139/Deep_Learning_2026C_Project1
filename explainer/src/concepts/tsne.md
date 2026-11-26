---
title: t-SNE
topic: signals
step_link: step-1.html
step_label: Step 1
one_line: A non-linear 2-D embedding that preserves local neighbour probabilities using a heavy-tailed Student-t kernel, revealing our 10% streak island.
prereqs: pca, correlation-nearest-neighbour
---

## 1. Why it matters here

Linear [PCA](pca.html) spreads variance across 377 axes, so a 2-D linear shadow blurs classes together. In [Step 1](../step-1.html), running **t-SNE** on 5,000 images (`01_eda.ipynb`, Section 7) immediately revealed a **detached crescent island of 500 images ($10.0\%$)** mixing all nine colours randomly (`1-NN = 12.6%` vs `73.1%` main cloud, $\chi^2 = 4.3$), cleanly separated from the main cloud by `line_ratio` (the brightest line through the centre: on-line over off-line mean intensity) with `ROC-AUC = 0.9927` (probability a random island image has a higher `line_ratio` than a random main-cloud image) — our first visual clue to the ~10% streak-dominated noise population!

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
<svg viewBox="0 0 600 104" role="img" aria-label="Schematic: High-D Gaussian affinities p_ij matched to low-D Student-t affinities q_ij by minimising KL divergence">
  <rect x="10" y="18" width="166" height="66" rx="7" fill="#eef5fc" stroke="#005ab5"/>
  <text x="93" y="44" text-anchor="middle" font-weight="700" font-size="12" fill="#005ab5">High-D Gaussian pᵢⱼ</text>
  <text x="93" y="65" text-anchor="middle" font-size="10.5" fill="#1b202b">Bandwidth σᵢ set by perplexity</text>

  <line x1="176" y1="51" x2="212" y2="51" stroke="#4a5263" stroke-width="1.8"/>
  <rect x="216" y="18" width="166" height="66" rx="7" fill="#fff6eb" stroke="#a85400"/>
  <text x="299" y="44" text-anchor="middle" font-weight="700" font-size="12" fill="#a85400">2-D Student-t qᵢⱼ</text>
  <text x="299" y="65" text-anchor="middle" font-size="10.5" fill="#1b202b">(1 + ‖yᵢ − yⱼ‖²)⁻¹</text>

  <line x1="382" y1="51" x2="416" y2="51" stroke="#c8102e" stroke-width="1.8"/>
  <rect x="420" y="18" width="170" height="66" rx="7" fill="#fdf1f3" stroke="#c8102e"/>
  <text x="505" y="44" text-anchor="middle" font-weight="700" font-size="12" fill="#c8102e">Minimise KL(P ‖ Q)</text>
  <text x="505" y="65" text-anchor="middle" font-size="10.5" fill="#1b202b">Move yᵢ to match neighbours</text>
</svg>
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

- **DBSCAN** (density-based clustering that groups nearby points without fixing the cluster count in advance) on the 2-D t-SNE layout isolated the detached crescent (2nd-largest cluster): **$500 / 5{,}000 = 10.0\%$**.
- Within-island raw-pixel 1-NN same-label rate = **$12.6\%$** (vs **$73.1\%$** in the main cloud).
- Class-share $\chi^2 = \mathbf{4.3}$ (far below the $15.5$ cutoff — consistent with random labels, to be confirmed by a CNN in Steps 3 and 5).
- Label-free `line_ratio` (brightest line through the centre: on-line over off-line mean intensity) separates the crescent from the main cloud with **`ROC-AUC = 0.9927`**!

## 8. Runnable Python code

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

Standard KL-divergence and heavy-tailed kernel formulation derived above; applied strictly as a descriptive Step 1 visual hypothesis verified by model-free statistics (`notebooks/01_eda.ipynb`, Sections 7 and 9).
