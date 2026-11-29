---
title: Principal Component Analysis (PCA)
topic: signals
step_link: step-1.html
step_label: Step 1
one_line: Finding orthogonal linear directions that capture maximum data variance—showing our 32×32 spectra need 377 components for 95% variance.
prereqs: matrices-covariance-svd
plain: Principal component analysis (PCA) finds the directions along which a set of images varies the most, so the data can be summarised with fewer numbers. It turns the axes to line up with the spread of the data and keeps only the most important ones.
---

## 1. Why it matters here

In [Step 1](../step-1.html), we ran PCA across all $30{,}000 \times 1{,}024$ spectrum pixels (`01_eda.ipynb`, Section 7) to check whether the dataset sits on a tiny low-dimensional linear subspace. It does **not**: because Fourier point symmetry limits variance to at most $513$ components, capturing $95\%$ of pixel variance requires **$377$ of those $513$ components ($73\%$)** (`208` for 80%, `306` for 90%, `468` for 99%), giving no reason to try linear PCA compression.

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
<svg viewBox="0 0 600 272" role="img" aria-label="PCA with Project 1 shapes, widths drawn to scale: centred data X_c (30,000 by 1,024) times V_k (1,024 by 377) gives scores Z (30,000 by 377); Z times V_k transpose plus the mean gives the reconstruction (30,000 by 1,024). Below, a number line of components k up to the rank limit 513 marks 208, 306, 377 and 468 components for 80, 90, 95 and 99 percent of variance.">
<defs><marker id="pd1-k" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#4a5263"/></marker></defs>
<rect x="26" y="40" width="110" height="120" fill="#f0f2f5" stroke="#4a5568" stroke-width="1.4"/>
<polyline points="23,130 37.5,138 52,130 66.5,138 81,130 95.5,138 110,130 124.5,138 139,130" fill="none" stroke="#fff" stroke-width="5"/>
<polyline points="23,130 37.5,138 52,130 66.5,138 81,130 95.5,138 110,130 124.5,138 139,130" fill="none" stroke="#4a5568" stroke-width="1"/>
<text x="81" y="30" font-size="12" fill="#1b202b" font-weight="700" text-anchor="middle"><tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">X</tspan><tspan baseline-shift="sub" font-size="75%">c</tspan> (centred)</text>
<text x="81" y="176" font-size="11" fill="#4a5263" text-anchor="middle">30,000 × 1,024</text>
<text x="81" y="190" font-size="11" fill="#4a5263" text-anchor="middle"><tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">n</tspan> × <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">d</tspan></text>
<text x="145" y="106" font-size="18" fill="#1b202b" font-weight="700" text-anchor="middle">·</text>
<rect x="154" y="45" width="40.5" height="110" fill="#eef5fc" stroke="#005ab5" stroke-width="1.4"/>
<text x="174.2" y="30" font-size="12" fill="#005ab5" font-weight="700" text-anchor="middle"><tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">V</tspan><tspan baseline-shift="sub" font-size="75%" font-style="italic" font-family="STIX Two Math, Georgia, serif">k</tspan></text>
<text x="174.2" y="176" font-size="11" fill="#4a5263" text-anchor="middle">1,024 × 377</text>
<text x="174.2" y="190" font-size="11" fill="#4a5263" text-anchor="middle"><tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">d</tspan> × <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">k</tspan></text>
<text x="217.5" y="106" font-size="18" fill="#1b202b" font-weight="700" text-anchor="middle">=</text>
<rect x="240.5" y="40" width="40.5" height="120" fill="#eef7f1" stroke="#1e6b43" stroke-width="1.4"/>
<polyline points="237.5,130 243.3,138 249.1,130 254.9,138 260.7,130 266.6,138 272.4,130 278.2,138 284,130" fill="none" stroke="#fff" stroke-width="5"/>
<polyline points="237.5,130 243.3,138 249.1,130 254.9,138 260.7,130 266.6,138 272.4,130 278.2,138 284,130" fill="none" stroke="#1e6b43" stroke-width="1"/>
<text x="260.7" y="30" font-size="12" fill="#1e6b43" font-weight="700" text-anchor="middle"><tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">Z</tspan> (scores)</text>
<text x="260.7" y="176" font-size="11" fill="#4a5263" text-anchor="middle">30,000 × 377</text>
<text x="260.7" y="190" font-size="11" fill="#4a5263" text-anchor="middle"><tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">n</tspan> × <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">k</tspan></text>
<line x1="291" y1="100" x2="359" y2="100" stroke="#4a5263" stroke-width="1.6" marker-end="url(#pd1-k)"/>
<text x="325" y="92" font-size="11" fill="#1b202b" text-anchor="middle">· <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">V</tspan><tspan baseline-shift="sub" font-size="75%" font-style="italic" font-family="STIX Two Math, Georgia, serif">k</tspan><tspan baseline-shift="super" font-size="75%">⊤</tspan> + mean</text>
<rect x="369" y="40" width="110" height="120" fill="#fff" stroke="#4a5568" stroke-width="1.4" stroke-dasharray="5,3"/>
<polyline points="366,130 380.5,138 395,130 409.5,138 424,130 438.5,138 453,130 467.5,138 482,130" fill="none" stroke="#fff" stroke-width="5"/>
<polyline points="366,130 380.5,138 395,130 409.5,138 424,130 438.5,138 453,130 467.5,138 482,130" fill="none" stroke="#4a5568" stroke-width="1"/>
<text x="424" y="30" font-size="12" fill="#1b202b" font-weight="700" text-anchor="middle">reconstruction</text>
<text x="424" y="176" font-size="11" fill="#4a5263" text-anchor="middle">30,000 × 1,024</text>
<text x="424" y="190" font-size="11" fill="#4a5263" text-anchor="middle"><tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">n</tspan> × <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">d</tspan></text>
<text x="493" y="54" font-size="11" fill="#4a5263">widths to scale:</text>
<text x="493" y="69" font-size="11" fill="#4a5263">377 of 1,024</text>
<text x="493" y="84" font-size="11" fill="#4a5263">columns kept</text>
<text x="493" y="114" font-size="11" fill="#4a5263">heights: 30,000</text>
<text x="493" y="129" font-size="11" fill="#4a5263">rows, cut (≈)</text>
<text x="30" y="210" font-size="11.5" fill="#1b202b" font-weight="700">Components <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">k</tspan> needed to keep a share of the variance (Step 1)</text>
<rect x="30" y="231" width="389.5" height="10" fill="#1e6b43" fill-opacity="0.25"/>
<line x1="30" y1="236" x2="560" y2="236" stroke="#8a94a6" stroke-width="1.2"/>
<line x1="30" y1="229" x2="30" y2="243" stroke="#8a94a6" stroke-width="1.2"/>
<text x="30" y="257" font-size="11" fill="#4a5263" text-anchor="middle">0</text>
<line x1="244.9" y1="229" x2="244.9" y2="243" stroke="#8a94a6" stroke-width="1.2"/>
<text x="244.9" y="225" font-size="11" fill="#4a5263" text-anchor="middle">80%</text>
<text x="244.9" y="257" font-size="11" fill="#4a5263" text-anchor="middle">208</text>
<line x1="346.1" y1="229" x2="346.1" y2="243" stroke="#8a94a6" stroke-width="1.2"/>
<text x="346.1" y="225" font-size="11" fill="#4a5263" text-anchor="middle">90%</text>
<text x="346.1" y="257" font-size="11" fill="#4a5263" text-anchor="middle">306</text>
<line x1="419.5" y1="229" x2="419.5" y2="243" stroke="#1e6b43" stroke-width="2"/>
<text x="419.5" y="225" font-size="11" fill="#1e6b43" font-weight="700" text-anchor="middle">95%</text>
<text x="419.5" y="257" font-size="11" fill="#1e6b43" font-weight="700" text-anchor="middle">377</text>
<line x1="513.5" y1="229" x2="513.5" y2="243" stroke="#8a94a6" stroke-width="1.2"/>
<text x="513.5" y="225" font-size="11" fill="#4a5263" text-anchor="middle">99%</text>
<text x="513.5" y="257" font-size="11" fill="#4a5263" text-anchor="middle">468</text>
<line x1="560" y1="229" x2="560" y2="243" stroke="#8a94a6" stroke-width="1.2"/>
<text x="560" y="257" font-size="11" fill="#4a5263" text-anchor="middle">513</text>
<text x="560" y="225" font-size="11" fill="#4a5263" text-anchor="middle">rank limit</text>
</svg>
<figcaption>PCA on the Step 1 spectra, block widths to scale: keeping $k = 377$ of $1{,}024$ columns keeps $95\%$ of the variance. The number line places the four Step 1 thresholds against the rank limit of $513$.</figcaption>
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
  <p class="w-what">A cloud of points and a line $\mathbf{w}$ through its middle. Each point is dropped straight onto the line (projected), and the right panel plots how spread out (the variance) the dropped points are for every angle of the line. It answers which direction keeps the most of the cloud's spread: principal component analysis (PCA) calls that line PC1, the first principal component.</p>
  <div class="w-how">
    <p class="w-how-title">How to use</p>
    <ol>
      <li>Drag the slider <b>Angle of the line $\mathbf{w}$</b> (0° to 180°), or drag inside the left panel: the dashed line turns and the black dot moves along the curve on the right.</li>
      <li>Stop where the curve peaks: the line now lies along the cloud's long axis, PC1; at the dip, 90° away, is PC2.</li>
      <li>Open <i>More controls</i> to reshape the cloud, pick a preset, jump between landmarks (the PC1 and PC2 angles and 0°, 45°, 90°, 135°, 180°), or <b>Play sweep</b> from 0° to 180°.</li>
    </ol>
    <details class="w-terms">
      <summary>Words used here (6)</summary>
      <dl>
        <dt>Projected points</dt><dd>Each point moved straight onto the line; the pink segments show the move and the black dots on the line where they land.</dd>
        <dt>Spread wᵀSw, φ</dt><dd>The variance of the projected points, computed from S, the covariance matrix of the cloud; φ is the angle of the line.</dd>
        <dt>PC2</dt><dd>The line at right angles to PC1; its spread is the smallest.</dd>
        <dt>λ1, λ2</dt><dd>The largest spread (at PC1) and the smallest (at PC2); together they make the cloud's total variance.</dd>
        <dt>±v1, ±v2 (blue, orange)</dt><dd>Arrows along PC1 and PC2 (eigenvectors of S); ± because both ends of an arrow give the same line.</dd>
        <dt>Tilt, stretch ratio</dt><dd>The direction the cloud is generated along, and how many times longer than wide it is.</dd>
      </dl>
    </details>
  </div>
  <div class="widget-controls">
    <div class="control-group">
      <label for="pca-w"><span>Angle of the line $\mathbf{w}$:</span> <span data-pca-out="cand">0°</span></label>
      <input id="pca-w" type="range" min="0" max="180" step="1" value="0" data-pca="cand">
    </div>
  </div>
  <details class="w-more">
    <summary>More controls</summary>
    <div class="widget-controls">
      <div class="control-group">
        <label for="pca-ang"><span>Cloud tilt angle:</span> <span data-pca-out="angle">35°</span></label>
        <input id="pca-ang" type="range" min="0" max="180" step="5" value="35" data-pca="angle">
      </div>
      <div class="control-group">
        <label for="pca-sp"><span>Stretch ratio (axis 1 / axis 2):</span> <span data-pca-out="spread">3.5×</span></label>
        <input id="pca-sp" type="range" min="1" max="6" step="0.5" value="3.5" data-pca="spread">
      </div>
    </div>
  <div class="widget-controls" role="group" aria-label="Presets">
    <button type="button" class="btn" data-pca-preset="base">Baseline (35°, 3.5×)</button>
    <button type="button" class="btn" data-pca-preset="round">Round cloud (1.0×)</button>
    <button type="button" class="btn" data-pca-preset="cigar">Thin cigar (6.0×)</button>
    <button type="button" class="btn" data-pca-preset="hand">Worked-example points</button>
  </div>
    <div class="widget-controls" role="group" aria-label="Turn the line w">
      <button type="button" class="btn" data-pca-step="-1">◀ Prev landmark</button>
      <button type="button" class="btn" data-pca-play aria-pressed="false">Play sweep</button>
      <button type="button" class="btn" data-pca-step="1">Next landmark ▶</button>
    </div>
  </details>
  <div class="pca-panels">
    <svg class="w3-svg pca-scatter" viewBox="0 0 340 300" role="img" aria-label="Point cloud with the candidate line w through its mean, each point's projection onto w, and the eigenvector axes ±v1 and ±v2. Drag anywhere to turn w."></svg>
    <svg class="w3-svg pca-curve" viewBox="0 0 340 300" role="img" aria-label="Spread of the projected points as the line w turns from 0 to 180 degrees: the curve peaks at lambda 1 along PC1 and dips to lambda 2 along PC2."></svg>
  </div>
  <p class="w-notice"><span class="w-notice-label">What to notice:</span> <span class="w-notice-text pca-check" aria-live="polite"></span></p>
  <details class="w-explain">
    <summary>Explain more</summary>
    <p class="predict-prompt"><b>Predict:</b> Drag the line $\mathbf{w}$ around the cloud (or press <i>Play</i>) and watch the spread curve on the right. At which angle is the spread largest, and what happens to the curve on the <i>Round cloud</i> preset?</p>
    <div class="widget-readout"></div>
  <p class="takeaway"><b>Takeaway:</b> PC1 is the line along which the projections spread the most, so it always aligns with the longest direction of spread, and PC2 sits strictly perpendicular ($\mathbf{v}_1 \cdot \mathbf{v}_2 = 0$). $\mathbf{w}$ and $-\mathbf{w}$ are the same line, so an eigenvector's sign never matters. When spread is roughly equal in many directions (like our 32×32 spectra), many components are needed.</p>
  <p class="w-why"><b>Why this matters for the project:</b> in Step 1 the same method on the 1,024 pixels of the spectra needed 377 components to keep 95% of the variance, so the dataset does not sit on a tiny low-dimensional linear subspace: no single line or few lines carry most of its spread, unlike the cigar-shaped cloud here.</p>
  </details>
</section>

## 9. Runnable Python code

<p class="code-what"><strong>What this code shows:</strong> the first principal direction of the four hand-check points and the share of variance each component explains.</p>

```python
import numpy as np

Xc = np.array([[-2, -1], [-1, -1], [1, 1], [2, 1]], dtype=float)
_, s, Vt = np.linalg.svd(Xc, full_matrices=False)
evr = (s ** 2) / np.sum(s ** 2)
print("PC1 direction:", np.round(Vt[0], 4), "EVR:", np.round(evr * 100, 2))
# PC1 direction: [0.8507 0.5257] EVR: [97.92  2.08]  (sign of PC1 is arbitrary)
```

## 10. Common misconceptions

- **"High-variance PCA directions always separate the classes best."** False! PCA is completely **unsupervised** (ignores labels). A streak-dominated image or brightness variation can dominate PC1 even if class identity sits in subtler textures.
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
