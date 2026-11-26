---
title: Matrices, Covariance, Eigen-Decomposition & SVD
topic: maths
step_link: step-1.html
step_label: Step 1
one_line: How covariance matrices capture paired pixel spread and how eigen-decomposition / SVD extract orthogonal principal directions.
prereqs: vectors-dot-product-cosine
---

## 1. Why it matters here

In [Step 1](../step-1.html), we ran [PCA](pca.html) on our $30{,}000 \times 1{,}024$ data matrix and found it takes **377 orthogonal components** to explain $95\%$ of pixel variance. PCA is simply the eigen-decomposition of the pixel covariance matrix — or equivalently the Singular Value Decomposition (SVD) of the centred data matrix.

## 2. Prerequisites

[Vectors, Dot Product, Norms & Cosine](vectors-dot-product-cosine.html) · [Probability & Random Variables](probability-random-variables.html).

## 3. Concrete example

Stack $n$ centred data points (each with $d$ features) as rows of a matrix $X_c \in \mathbb{R}^{n \times d}$. In 2-D ($d = 2$), if bright pixel $x_1$ usually occurs together with bright pixel $x_2$, their off-diagonal covariance $S_{12} > 0$ tilts the point cloud diagonally. Finding the direction $\mathbf{v}_1$ of maximum stretch turns a tilted ellipse into an upright one.

<figure>
<svg viewBox="0 0 600 175" role="img" aria-label="Diagonal data cloud transformed by eigenvectors v1 and v2 into orthogonal uncorrelated axes with variances lambda1 and lambda2">
  <rect x="12" y="14" width="245" height="148" rx="8" fill="#f8fafc" stroke="#d6dce6"/>
  <text x="134" y="34" text-anchor="middle" font-weight="700" font-size="12" fill="#1b202b">Original axes (correlated, S₁₂ &gt; 0)</text>
  <ellipse cx="134" cy="96" rx="70" ry="22" transform="rotate(-32 134 96)" fill="#eef5fc" stroke="#005ab5" stroke-width="1.6"/>
  <line x1="134" y1="96" x2="192" y2="60" stroke="#005ab5" stroke-width="2.6"/>
  <text x="195" y="58" font-size="11.5" font-weight="700" fill="#005ab5">v₁</text>
  <line x1="134" y1="96" x2="119" y2="73" stroke="#a85400" stroke-width="2.4"/>
  <text x="104" y="70" font-size="11.5" font-weight="700" fill="#a85400">v₂</text>

  <line x1="264" y1="88" x2="322" y2="88" stroke="#4a5263" stroke-width="2"/>
  <polygon points="322,83 332,88 322,93" fill="#4a5263"/>
  <text x="294" y="78" text-anchor="middle" font-size="11" fill="#4a5263">Rotate by V</text>

  <rect x="338" y="14" width="248" height="148" rx="8" fill="#eef7f1" stroke="#1e6b43"/>
  <text x="462" y="34" text-anchor="middle" font-weight="700" font-size="12" fill="#1e6b43">Eigenvector axes (diagonal Λ)</text>
  <ellipse cx="462" cy="96" rx="70" ry="22" fill="#ffffff" stroke="#1e6b43" stroke-width="1.6"/>
  <line x1="382" y1="96" x2="542" y2="96" stroke="#005ab5" stroke-width="2"/>
  <line x1="462" y1="64" x2="462" y2="128" stroke="#a85400" stroke-width="2"/>
  <text x="535" y="88" font-size="11" font-weight="700" fill="#005ab5">var = λ₁</text>
  <text x="470" y="69" font-size="11" font-weight="700" fill="#a85400">var = λ₂</text>
</svg>
<figcaption>Symmetric eigen-decomposition rotates correlated features onto perpendicular axes whose variances are the eigenvalues $\lambda_1, \lambda_2$.</figcaption>
</figure>

## 4. Schematic

An $n \times d$ centred matrix $X_c$ factors directly by SVD into three pieces: sample coordinates $U$, stretch factors $\Sigma$, and feature directions $V^\top$ — avoiding the need to form a giant $d \times d$ matrix explicitly.

<figure>
<svg viewBox="0 0 600 120" role="img" aria-label="Matrix SVD schematic X_c (n by d) equals U (n by r) times Sigma (r by r) times V transpose (r by d)">
  <rect x="16" y="20" width="90" height="78" rx="6" fill="#f0f2f5" stroke="#4a5568" stroke-width="1.5"/>
  <text x="61" y="56" text-anchor="middle" font-weight="700" font-size="13" fill="#1b202b">X_c</text>
  <text x="61" y="76" text-anchor="middle" font-size="11" fill="#4a5263">n × d</text>

  <text x="128" y="64" text-anchor="middle" font-weight="700" font-size="18" fill="#1b202b">=</text>

  <rect x="150" y="20" width="70" height="78" rx="6" fill="#eef5fc" stroke="#005ab5" stroke-width="1.5"/>
  <text x="185" y="56" text-anchor="middle" font-weight="700" font-size="13" fill="#005ab5">U</text>
  <text x="185" y="76" text-anchor="middle" font-size="11" fill="#4a5263">n × r (orth)</text>

  <text x="238" y="64" text-anchor="middle" font-weight="700" font-size="16" fill="#1b202b">·</text>

  <rect x="256" y="34" width="66" height="50" rx="6" fill="#fff6eb" stroke="#a85400" stroke-width="1.5"/>
  <text x="289" y="57" text-anchor="middle" font-weight="700" font-size="13" fill="#a85400">Σ</text>
  <text x="289" y="74" text-anchor="middle" font-size="10.5" fill="#4a5263">r × r diag</text>

  <text x="340" y="64" text-anchor="middle" font-weight="700" font-size="16" fill="#1b202b">·</text>

  <rect x="358" y="34" width="110" height="50" rx="6" fill="#eef7f1" stroke="#1e6b43" stroke-width="1.5"/>
  <text x="413" y="57" text-anchor="middle" font-weight="700" font-size="13" fill="#1e6b43">Vᵀ</text>
  <text x="413" y="74" text-anchor="middle" font-size="10.5" fill="#4a5263">r × d (PC axes)</text>

  <text x="530" y="52" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1b202b">Eigenvalues of S:</text>
  <text x="530" y="72" text-anchor="middle" font-size="12" fill="#005ab5">λᵢ = σᵢ² / (n − 1)</text>
</svg>
</figure>

## 5. Formal definition

Let $X_c \in \mathbb{R}^{n \times d}$ be a column-centred data matrix (every column has mean $0$, with $n$ samples and $d$ features).

- **Sample covariance matrix** $S \in \mathbb{R}^{d \times d}$:
  $$S = \frac{1}{n - 1} X_c^\top X_c, \qquad S_{jk} = \frac{1}{n - 1} \sum_{i=1}^{n} (X_c)_{ij} (X_c)_{ik}.$$
  $S$ is symmetric ($S^\top = S$) and positive semi-definite ($\mathbf{w}^\top S \mathbf{w} \ge 0$ for all $\mathbf{w} \in \mathbb{R}^d$).
- **Eigenvalue equation:** A non-zero vector $\mathbf{v} \in \mathbb{R}^d$ and scalar $\lambda \in \mathbb{R}$ satisfy
  $$S \mathbf{v} = \lambda \mathbf{v}.$$
  By the **spectral theorem**, a real symmetric matrix decomposes as $S = V \Lambda V^\top$, where $V$ has orthonormal columns ($V^\top V = I$) and $\Lambda = \operatorname{diag}(\lambda_1, \dots, \lambda_d)$ with $\lambda_1 \ge \dots \ge \lambda_d \ge 0$.
- **Singular Value Decomposition (SVD):** Any real matrix $X_c \in \mathbb{R}^{n \times d}$ factors as
  $$X_c = U \Sigma V^\top,$$
  where $U^\top U = I$, $V^\top V = I$, and $\Sigma = \operatorname{diag}(\sigma_1, \dots, \sigma_r)$ has singular values $\sigma_1 \ge \dots \ge \sigma_r \ge 0$.

## 6. Derivation: linking SVD to covariance eigen-decomposition

1. Substitute $X_c = U \Sigma V^\top$ into $S = \frac{1}{n - 1} X_c^\top X_c$:
   $$S = \frac{1}{n - 1} (U \Sigma V^\top)^\top (U \Sigma V^\top) = \frac{1}{n - 1} V \Sigma^\top U^\top U \Sigma V^\top.$$
2. Because $U$ has orthonormal columns, $U^\top U = I$ vanishes cleanly:
   $$S = V \left(\frac{\Sigma^2}{n - 1}\right) V^\top.$$
3. Comparing with $S = V \Lambda V^\top$ shows that the right singular vectors $V$ **are** the eigenvectors of $S$, and each eigenvalue satisfies $\lambda_k = \sigma_k^2 / (n - 1)$.

<details>
<summary>Go deeper: why $S$ is positive semi-definite (all $\lambda_k \ge 0$)</summary>

For any vector $\mathbf{w} \in \mathbb{R}^d$,
$$\mathbf{w}^\top S \mathbf{w} = \frac{1}{n - 1} \mathbf{w}^\top X_c^\top X_c \mathbf{w} = \frac{1}{n - 1} \|X_c \mathbf{w}\|_2^2 \ge 0.$$
Setting $\mathbf{w} = \mathbf{v}_k$ (a unit eigenvector) gives $\lambda_k = \mathbf{v}_k^\top S \mathbf{v}_k = \frac{1}{n - 1}\|X_c \mathbf{v}_k\|_2^2 \ge 0$ — which is literally the sample variance of the data projected onto direction $\mathbf{v}_k$.

</details>

## 7. Worked example by hand (illustrative $2 \times 2$ covariance)

Suppose 4 centred 2-D points form $X_c = \begin{pmatrix} -2 & -1 \\ -1 & -1 \\ 1 & 1 \\ 2 & 1 \end{pmatrix}$ (illustrative).

1. Compute $X_c^\top X_c = \begin{pmatrix} 10 & 6 \\ 6 & 4 \end{pmatrix}$, so dividing by $n - 1 = 3$ gives
   $$S = \begin{pmatrix} 10/3 & 2 \\ 2 & 4/3 \end{pmatrix} \approx \begin{pmatrix} 3.3333 & 2.0000 \\ 2.0000 & 1.3333 \end{pmatrix}.$$
2. Trace $= \lambda_1 + \lambda_2 = 14/3 \approx 4.6667$; determinant $= \lambda_1 \lambda_2 = (40/9) - 4 = 4/9 \approx 0.4444$.
3. Solving $\lambda^2 - \frac{14}{3}\lambda + \frac{4}{9} = 0$ gives
   $$\lambda_{1,2} = \frac{7 \pm \sqrt{45}}{3} \implies \lambda_1 \approx 4.5694, \quad \lambda_2 \approx 0.0973.$$
4. Share of variance along PC1: $\lambda_1 / (\lambda_1 + \lambda_2) = 4.5694 / 4.6667 = \mathbf{97.92\%}$.

## 8. Runnable Python code

```python
import numpy as np

Xc = np.array([[-2, -1], [-1, -1], [1, 1], [2, 1]], dtype=float)
S = (Xc.T @ Xc) / (len(Xc) - 1)
eigvals = np.linalg.eigvalsh(S)[::-1]
_, sing, _ = np.linalg.svd(Xc, full_matrices=False)
svd_eigs = (sing ** 2) / (len(Xc) - 1)
print("eig:", np.round(eigvals, 4), "from SVD:", np.round(svd_eigs, 4),
      f"PC1={eigvals[0]/eigvals.sum()*100:.2f}%")
# eig: [4.5694 0.0973] from SVD: [4.5694 0.0973] PC1=97.92%
```

## 9. Common misconceptions

- **"SVD only works on square matrices."** No — eigen-decomposition requires a square matrix ($S \in \mathbb{R}^{d \times d}$), whereas SVD works on *any* rectangular $n \times d$ matrix directly and is numerically more accurate than squaring $X_c$ into $X_c^\top X_c$.
- **"The sign of an eigenvector matters."** If $S\mathbf{v} = \lambda\mathbf{v}$, then $S(-\mathbf{v}) = \lambda(-\mathbf{v})$ too — flipping an eigenvector's sign points along the exact same line with the same variance.

## 10. Exercises

<details>
<summary>Exercise 1: Why does $\operatorname{tr}(S) = \sum_{k=1}^d \lambda_k$ equal the sum of all per-pixel variances?</summary>

Each diagonal entry $S_{jj}$ is the sample variance of pixel $j$, so $\operatorname{tr}(S) = \sum_j S_{jj}$. Since $S = V \Lambda V^\top$ and trace is invariant under cyclic permutation, $\operatorname{tr}(V \Lambda V^\top) = \operatorname{tr}(\Lambda V^\top V) = \operatorname{tr}(\Lambda) = \sum_k \lambda_k$.

</details>

<details>
<summary>Exercise 2: On a $30{,}000 \times 1{,}024$ spectrum matrix, conjugate symmetry creates 510 identical mirrored pairs ($1{,}020$ pixels) plus 4 self-paired fixed pixels ($514$ independent pixels in total), and the centre pixel $(16, 16)$ is constantly $1.0$. What is the maximum possible number of non-zero eigenvalues of $S$?</summary>

At most $514 - 1 = 513$! Each of the 510 mirrored pairs contributes only one linearly independent column, and the constant centre pixel $(16, 16) = 1.0$ becomes an all-zero column after mean-centring, leaving $513$ varying columns and $\operatorname{rank}(S) \le 513$ (which also respects $\operatorname{rank}(S) \le \min(n - 1, d)$).

</details>

## 11. Sources

Standard linear algebra derived above; applied to image compression and variance structure in [Step 1](../step-1.html) and [PCA](pca.html).
