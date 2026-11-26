---
title: Principal Component Analysis (PCA)
topic: signals
step_link: step-1.html
step_label: Step 1
one_line: Finding orthogonal linear directions that capture maximum data variance—showing our 32×32 spectra need 377 components for 95% variance.
prereqs: matrices-covariance-svd
---

## 1. Why it matters here

In [Step 1](../step-1.html), we ran PCA across all $30{,}000 \times 1{,}024$ spectrum pixels (`01_eda.ipynb`, Section 7) to check whether the dataset sits on a tiny low-dimensional linear subspace. It does **not**: capturing $95\%$ of pixel variance requires **$377$ components** (`208` for 80%, `306` for 90%, `468` for 99%), showing a high effective linear dimension and arguing against a tiny linear projection (without by itself proving a CNN is needed).

## 2. Prerequisites

[Matrices, Covariance, Eigen-Decomposition & SVD](matrices-covariance-svd.html) · [Vectors, Dot Product, Norms & Cosine](vectors-dot-product-cosine.html).

## 3. Concrete example

Imagine a 2-D scatter cloud tilted at $35^\circ$. If you must summarise each 2-D point $(x_1, x_2)$ by a single number (1-D projection), projecting onto the tilted axis **PC1** preserves almost all of the cloud's spread while projecting onto the perpendicular axis **PC2** captures only the thin leftover noise.

<figure>
<img src="../../artifacts/figures/eda_structure.png" alt="PCA cumulative explained variance curve reaching 95 percent at 377 components alongside spatial maps of total and between-class pixel variance">
<figcaption>Step 1 PCA curve (377 components for 95% variance) and spatial variance maps (central $16 \times 16$ holds 67% of between-class variance, $20 \times 20$ holds 80%).</figcaption>
</figure>

## 4. Schematic

PCA centres the data ($X_c = X - \bar{\mathbf{x}}$), finds the top-$k$ perpendicular variance axes $V_k \in \mathbb{R}^{d \times k}$ (the eigenvectors of the covariance matrix $S$, with captured variances $\lambda_1, \dots, \lambda_k$ — all defined formally in Section 5 below), projects to scores $Z = X_c V_k$, and reconstructs $\hat{X} = \bar{\mathbf{x}} + Z V_k^\top$.

<figure>
<svg viewBox="0 0 600 100" role="img" aria-label="Schematic of PCA: centre data X_c, project by V_k to k-dimensional scores Z, optionally reconstruct X_hat">
  <rect x="10" y="18" width="132" height="64" rx="7" fill="#f0f2f5" stroke="#4a5568"/>
  <text x="76" y="44" text-anchor="middle" font-weight="700" font-size="12">X_c (n × d)</text>
  <text x="76" y="64" text-anchor="middle" font-size="10.5" fill="#4a5263">Zero-mean columns</text>

  <line x1="142" y1="50" x2="178" y2="50" stroke="#005ab5" stroke-width="1.8"/>
  <rect x="182" y="18" width="166" height="64" rx="7" fill="#eef5fc" stroke="#005ab5"/>
  <text x="265" y="44" text-anchor="middle" font-weight="700" font-size="12" fill="#005ab5">Project: Z = X_c V_k</text>
  <text x="265" y="64" text-anchor="middle" font-size="10.5" fill="#1b202b">Top-k eigenvectors of S</text>

  <line x1="348" y1="50" x2="384" y2="50" stroke="#1e6b43" stroke-width="1.8"/>
  <rect x="388" y="18" width="202" height="64" rx="7" fill="#eef7f1" stroke="#1e6b43"/>
  <text x="489" y="44" text-anchor="middle" font-weight="700" font-size="12" fill="#1e6b43">Explained variance share</text>
  <text x="489" y="64" text-anchor="middle" font-size="10.5" fill="#1b202b">(λ₁ + … + λ_k) / Σ λⱼ</text>
</svg>
</figure>

## 5. Formal definition

Given centred data $X_c \in \mathbb{R}^{n \times d}$ with covariance matrix $S = \frac{1}{n - 1} X_c^\top X_c$, the **$k$-th principal component direction** $\mathbf{v}_k \in \mathbb{R}^d$ solves
$$\mathbf{v}_k = \arg\max_{\|\mathbf{v}\|_2 = 1,\; \mathbf{v} \perp \mathbf{v}_1, \dots, \mathbf{v}_{k-1}} \mathbf{v}^\top S \mathbf{v}.$$
The **cumulative explained variance ratio** of the first $k$ components is
$$\operatorname{EVR}(k) = \frac{\sum_{j=1}^{k} \lambda_j}{\sum_{j=1}^{d} \lambda_j},$$
where $\lambda_1 \ge \lambda_2 \ge \dots \ge \lambda_d \ge 0$ are the eigenvalues of $S$.

## 6. Derivation via Lagrange multipliers

1. For PC1, maximise $f(\mathbf{v}) = \mathbf{v}^\top S \mathbf{v}$ subject to the unit-length constraint $\mathbf{v}^\top \mathbf{v} = 1$.
2. Form the Lagrangian $\mathcal{L}(\mathbf{v}, \lambda) = \mathbf{v}^\top S \mathbf{v} - \lambda(\mathbf{v}^\top \mathbf{v} - 1)$.
3. Set the gradient with respect to $\mathbf{v}$ to zero (using symmetry $S^\top = S$):
   $$\nabla_{\mathbf{v}} \mathcal{L} = 2S\mathbf{v} - 2\lambda\mathbf{v} = \mathbf{0} \implies S\mathbf{v} = \lambda\mathbf{v}.$$
4. Left-multiply by $\mathbf{v}^\top$: $\mathbf{v}^\top S \mathbf{v} = \lambda (\mathbf{v}^\top \mathbf{v}) = \lambda$.
5. Therefore the maximum variance is achieved by choosing $\mathbf{v}_1$ to be the eigenvector with the **largest eigenvalue $\lambda_1$**! Repeating in the orthogonal complement yields $\mathbf{v}_2, \dots, \mathbf{v}_d$.

<details>
<summary>Go deeper: equivalence to minimising squared reconstruction error</summary>

Projecting $\mathbf{x}_i$ onto an orthonormal basis $V_k$ leaves residual $\mathbf{e}_i = \mathbf{x}_i - V_k V_k^\top \mathbf{x}_i$ with squared length $\|\mathbf{x}_i\|_2^2 - \|V_k^\top \mathbf{x}_i\|_2^2$. Summing over $i$:
$$\frac{1}{n-1}\sum_{i=1}^n \|\mathbf{e}_i\|_2^2 = \operatorname{tr}(S) - \sum_{j=1}^k \mathbf{v}_j^\top S \mathbf{v}_j = \sum_{j=k+1}^d \lambda_j.$$
Maximising captured variance is mathematically identical to minimising mean squared reconstruction error! In Step 1 Section 10, we used 377-component reconstruction error to check for PCA outliers (finding `0` above $Q_3 + 3\cdot\text{IQR}$).

</details>

## 7. Worked example (Project 1 PCA thresholds + small $2 \times 2$ hand check)

- **Project 1 (`01_eda.ipynb`, Cell 22):** On $30{,}000 \times 1{,}024$ spectra (maximum possible non-zero rank $= 513$ due to conjugate symmetry + constant centre), PCA needs **`208`** components for $80\%$, **`306`** for $90\%$, **`377`** for $95\%$, and **`468`** for $99\%$ of variance.
- **Small hand check (from [Matrices & SVD](matrices-covariance-svd.html), illustrative):** For $X_c = [(-2,-1), (-1,-1), (1,1), (2,1)]$, eigenvalues are $\lambda_1 = 4.5694$ and $\lambda_2 = 0.0973$, so PC1 alone captures $4.5694 / 4.6667 = \mathbf{97.92\%}$ of variance.

## 8. Try it: 2-D PCA Demo

<section class="widget-card" data-widget="pca-2d">
  <div class="widget-head">
    <h3>Interactive 2-D PCA &amp; Projection Explorer</h3>
    <button type="button" class="btn-reset">Reset</button>
  </div>
  <p class="predict-prompt"><b>Predict:</b> Set Stretch ratio to <code>1.0×</code> (circular cloud) vs <code>5.0×</code> (thin cigar). How does PC1's share of total variance change?</p>
  <div class="widget-controls">
    <div class="control-group">
      <label for="pca-ang"><span>Cloud tilt angle:</span> <span data-pca-out="angle">35°</span></label>
      <input id="pca-ang" type="range" min="0" max="180" step="5" value="35" data-pca="angle">
    </div>
    <div class="control-group">
      <label for="pca-sp"><span>Stretch ratio (axis 1 / axis 2):</span> <span data-pca-out="spread">3.5×</span></label>
      <input id="pca-sp" type="range" min="1" max="6" step="0.5" value="3.5" data-pca="spread">
    </div>
    <label style="display:inline-flex;align-items:center;gap:6px;font-weight:600;font-size:.88rem">
      <input type="checkbox" data-pca="project"> Project points onto PC1 (show red errors)
    </label>
  </div>
  <canvas class="widget-canvas" width="760" height="270" role="img" aria-label="2-D point cloud with blue PC1 and orange PC2 orthogonal eigenvectors computed from the exact sample covariance matrix"></canvas>
  <div class="widget-readout" aria-live="polite"></div>
  <p class="takeaway"><b>Takeaway:</b> PC1 always aligns with the longest direction of spread and PC2 sits strictly perpendicular ($v_1 \cdot v_2 = 0$). When spread is roughly equal in many directions (like our 32×32 spectra), many components are needed.</p>
</section>

## 9. Runnable Python code

```python
import numpy as np

Xc = np.array([[-2, -1], [-1, -1], [1, 1], [2, 1]], dtype=float)
_, s, Vt = np.linalg.svd(Xc, full_matrices=False)
evr = (s ** 2) / np.sum(s ** 2)
print("PC1 direction:", np.round(Vt[0], 4), "EVR:", np.round(evr * 100, 2))
# PC1 direction: [0.8507 0.5257] EVR: [97.92  2.08]  (sign of PC1 is arbitrary)
```

## 10. Common misconceptions

- **"High-variance PCA directions always separate the classes best."** False! PCA is completely **unsupervised** (ignores labels). A noisy streak artefact or brightness variation can dominate PC1 even if class identity sits in subtler textures.
- **"PCA can be fitted on all 30,000 images before splitting if you feed PC scores to a classifier."** No — that leaks validation/test covariance into training ([Kapoor & Narayanan, 2023](../references.html#ref-kapoor2023)). Our Step 1 PCA was strictly descriptive and never entered a model.

## 11. Exercises

<details>
<summary>Exercise 1: Why does `01_eda.ipynb` find 377 components for 95% variance out of 1,024 pixels, even though conjugate symmetry already limits rank to 513?</summary>

$377 / 513 = 73.5\%$ of all independent pixel directions are needed to explain 95% of variance — showing that the variance is spread widely across the 513-dimensional symmetric space rather than collapsing onto a few linear templates.

</details>

<details>
<summary>Exercise 2: What happens to PCA if you multiply one feature column by 1,000 before computing $S$?</summary>

Its variance grows by $10^6$, pulling PC1 almost entirely onto that single column! That is why features on different units must be standardised first (our spectrum pixels already share the same $[0, 1]$ unit).

</details>

## 12. Sources

Standard linear-algebraic derivation shown above; see [Kapoor & Narayanan (2023)](../references.html#ref-kapoor2023) on why unsupervised transforms entering a model must be fitted on training data only.
