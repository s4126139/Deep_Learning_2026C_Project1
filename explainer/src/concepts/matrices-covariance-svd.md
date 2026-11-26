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
<svg viewBox="0 0 600 262" role="img" aria-label="The four centred points of Section 7 lie along a tilted line: covariance S has off-diagonal 2, so the cloud tilts 31.7 degrees along the axis ±v1. Rotating every point by V transpose puts the cloud on the eigenvector axes, where the covariance Λ is diagonal with variances 4.5694 and 0.0973.">
<defs><marker id="md1-b" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#005ab5"/></marker><marker id="md1-o" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#a85400"/></marker><marker id="md1-k" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#4a5263"/></marker></defs>
<text x="150" y="20" font-size="12" fill="#1b202b" font-weight="700" text-anchor="middle">Pixel axes: correlated</text>
<line x1="38" y1="128" x2="262" y2="128" stroke="#e6eaf0" stroke-width="1"/>
<line x1="150" y1="56" x2="150" y2="200" stroke="#e6eaf0" stroke-width="1"/>
<text x="262" y="142" font-size="11.5" fill="#4a5263" text-anchor="end"><tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">x</tspan><tspan baseline-shift="sub" font-size="75%">1</tspan></text>
<text x="156" y="66" font-size="11.5" fill="#4a5263"><tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">x</tspan><tspan baseline-shift="sub" font-size="75%">2</tspan></text>
<ellipse cx="150" cy="128" rx="85.5" ry="12.5" transform="rotate(-31.72 150 128)" fill="#eef5fc" stroke="#005ab5" stroke-width="1.2"/>
<line x1="61.5" y1="182.7" x2="238.5" y2="73.3" stroke="#005ab5" stroke-width="2.2" marker-start="url(#md1-b)" marker-end="url(#md1-b)"/>
<line x1="167.9" y1="156.9" x2="132.1" y2="99.1" stroke="#a85400" stroke-width="2.2" marker-start="url(#md1-o)" marker-end="url(#md1-o)"/>
<circle cx="70" cy="168" r="4.5" fill="#1b202b" stroke="#fff" stroke-width="1.5"/>
<circle cx="110" cy="168" r="4.5" fill="#1b202b" stroke="#fff" stroke-width="1.5"/>
<circle cx="190" cy="88" r="4.5" fill="#1b202b" stroke="#fff" stroke-width="1.5"/>
<circle cx="230" cy="88" r="4.5" fill="#1b202b" stroke="#fff" stroke-width="1.5"/>
<text x="242.5" y="69.3" font-size="12" fill="#005ab5" font-weight="700" paint-order="stroke" stroke="#fff" stroke-width="3" stroke-linejoin="round">±v<tspan baseline-shift="sub" font-size="75%">1</tspan></text>
<text x="128.1" y="95.1" font-size="12" fill="#a85400" font-weight="700" text-anchor="end" paint-order="stroke" stroke="#fff" stroke-width="3" stroke-linejoin="round">±v<tspan baseline-shift="sub" font-size="75%">2</tspan></text>
<text x="54" y="108" font-size="11" fill="#005ab5" paint-order="stroke" stroke="#fff" stroke-width="3" stroke-linejoin="round">tilt 31.7°</text>
<text x="36" y="233" font-size="12.5" fill="#1b202b" font-family="STIX Two Math, Georgia, serif" font-style="italic">S =</text>
<path d="M75,214 L70,214 L70,244 L75,244" fill="none" stroke="#1b202b" stroke-width="1.1"/>
<path d="M169,214 L174,214 L174,244 L169,244" fill="none" stroke="#1b202b" stroke-width="1.1"/>
<text x="98" y="226" font-size="11" fill="#1b202b" text-anchor="middle">3.3333</text>
<text x="148" y="226" font-size="11" fill="#005ab5" font-weight="700" text-anchor="middle">2.0000</text>
<text x="98" y="240" font-size="11" fill="#005ab5" font-weight="700" text-anchor="middle">2.0000</text>
<text x="148" y="240" font-size="11" fill="#1b202b" text-anchor="middle">1.3333</text>
<text x="180" y="226" font-size="11" fill="#005ab5">off-diagonal 2 &gt; 0:</text>
<text x="180" y="240" font-size="11" fill="#005ab5">pixels rise together</text>
<line x1="268" y1="128" x2="336" y2="128" stroke="#4a5263" stroke-width="1.6" marker-end="url(#md1-k)"/>
<text x="302" y="116" font-size="11.5" fill="#1b202b" text-anchor="middle"><tspan font-weight="700">z</tspan> = <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">V</tspan><tspan baseline-shift="super" font-size="75%">⊤</tspan><tspan font-weight="700">x</tspan></text>
<text x="302" y="146" font-size="11" fill="#4a5263" text-anchor="middle">rotate −31.7°</text>
<text x="470" y="20" font-size="12" fill="#1b202b" font-weight="700" text-anchor="middle">Eigenvector axes: uncorrelated</text>
<ellipse cx="470" cy="128" rx="85.5" ry="12.5" fill="#eef7f1" stroke="#1e6b43" stroke-width="1.2"/>
<line x1="360" y1="128" x2="580" y2="128" stroke="#005ab5" stroke-width="2.2" marker-start="url(#md1-b)" marker-end="url(#md1-b)"/>
<line x1="470" y1="88" x2="470" y2="168" stroke="#a85400" stroke-width="2.2" marker-start="url(#md1-o)" marker-end="url(#md1-o)"/>
<circle cx="380.9" cy="120" r="4.5" fill="#1b202b" stroke="#fff" stroke-width="1.5"/>
<circle cx="414.9" cy="141" r="4.5" fill="#1b202b" stroke="#fff" stroke-width="1.5"/>
<circle cx="525.1" cy="115" r="4.5" fill="#1b202b" stroke="#fff" stroke-width="1.5"/>
<circle cx="559.1" cy="136" r="4.5" fill="#1b202b" stroke="#fff" stroke-width="1.5"/>
<text x="534" y="110" font-size="11.5" fill="#005ab5" font-weight="700" text-anchor="middle" paint-order="stroke" stroke="#fff" stroke-width="3" stroke-linejoin="round">PC1: var = <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">λ</tspan><tspan baseline-shift="sub" font-size="75%">1</tspan></text>
<text x="478" y="82" font-size="11.5" fill="#a85400" font-weight="700" paint-order="stroke" stroke="#fff" stroke-width="3" stroke-linejoin="round">PC2: var = <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">λ</tspan><tspan baseline-shift="sub" font-size="75%">2</tspan></text>
<text x="380" y="233" font-size="12.5" fill="#1b202b" font-family="STIX Two Math, Georgia, serif" font-style="italic">Λ =</text>
<path d="M419,214 L414,214 L414,244 L419,244" fill="none" stroke="#1b202b" stroke-width="1.1"/>
<path d="M513,214 L518,214 L518,244 L513,244" fill="none" stroke="#1b202b" stroke-width="1.1"/>
<text x="442" y="226" font-size="11" fill="#1b202b" text-anchor="middle">4.5694</text>
<text x="492" y="226" font-size="11" fill="#1e6b43" font-weight="700" text-anchor="middle">0</text>
<text x="442" y="240" font-size="11" fill="#1e6b43" font-weight="700" text-anchor="middle">0</text>
<text x="492" y="240" font-size="11" fill="#1b202b" text-anchor="middle">0.0973</text>
<text x="524" y="226" font-size="11" fill="#1e6b43">zero: no</text>
<text x="524" y="240" font-size="11" fill="#1e6b43">covariance</text>
<text x="300" y="256" font-size="11" fill="#4a5263" text-anchor="middle"><tspan font-weight="700">v</tspan> and −<tspan font-weight="700">v</tspan> span the same axis: an eigenvector’s sign is arbitrary</text>
</svg>
<figcaption>The four centred points of Section 7: $S_{12} = 2 > 0$ tilts the cloud $31.7^\circ$ along $\pm\mathbf{v}_1$. Rotating onto the eigenvector axes makes the covariance diagonal; its entries $\lambda_1 = 4.5694$ and $\lambda_2 = 0.0973$ are the variances along each axis.</figcaption>
</figure>

## 4. Schematic

An $n \times d$ centred matrix $X_c$ factors directly by SVD into three pieces: sample coordinates $U$, stretch factors $\Sigma$, and feature directions $V^\top$ — avoiding the need to form a giant $d \times d$ matrix explicitly.

<figure>
<svg viewBox="0 0 600 236" role="img" aria-label="SVD of the four centred points of Section 7: X_c (4 by 2) equals U (4 by 2) times Sigma (diagonal 3.7025 and 0.5402) times V transpose (rows 0.8507, 0.5257 and −0.5257, 0.8507). Each eigenvalue is sigma squared over n − 1: 3.7025 squared over 3 is 4.5694 and 0.5402 squared over 3 is 0.0973.">
<text x="59" y="59" font-size="11" fill="#1b202b" text-anchor="middle">−2</text>
<text x="109" y="59" font-size="11" fill="#1b202b" text-anchor="middle">−1</text>
<text x="59" y="81" font-size="11" fill="#1b202b" text-anchor="middle">−1</text>
<text x="109" y="81" font-size="11" fill="#1b202b" text-anchor="middle">−1</text>
<text x="59" y="103" font-size="11" fill="#1b202b" text-anchor="middle">1</text>
<text x="109" y="103" font-size="11" fill="#1b202b" text-anchor="middle">1</text>
<text x="59" y="125" font-size="11" fill="#1b202b" text-anchor="middle">2</text>
<text x="109" y="125" font-size="11" fill="#1b202b" text-anchor="middle">1</text>
<path d="M38,42 L32,42 L32,134 L38,134" fill="none" stroke="#1b202b" stroke-width="1.1"/>
<path d="M130,42 L136,42 L136,134 L130,134" fill="none" stroke="#1b202b" stroke-width="1.1"/>
<rect x="171" y="45" width="48" height="20" rx="3" fill="#eef5fc"/>
<text x="195" y="59" font-size="11" fill="#005ab5" text-anchor="middle">−0.6015</text>
<rect x="221" y="45" width="48" height="20" rx="3" fill="#fff6eb"/>
<text x="245" y="59" font-size="11" fill="#a85400" text-anchor="middle">0.3717</text>
<rect x="171" y="67" width="48" height="20" rx="3" fill="#eef5fc"/>
<text x="195" y="81" font-size="11" fill="#005ab5" text-anchor="middle">−0.3717</text>
<rect x="221" y="67" width="48" height="20" rx="3" fill="#fff6eb"/>
<text x="245" y="81" font-size="11" fill="#a85400" text-anchor="middle">−0.6015</text>
<rect x="171" y="89" width="48" height="20" rx="3" fill="#eef5fc"/>
<text x="195" y="103" font-size="11" fill="#005ab5" text-anchor="middle">0.3717</text>
<rect x="221" y="89" width="48" height="20" rx="3" fill="#fff6eb"/>
<text x="245" y="103" font-size="11" fill="#a85400" text-anchor="middle">0.6015</text>
<rect x="171" y="111" width="48" height="20" rx="3" fill="#eef5fc"/>
<text x="195" y="125" font-size="11" fill="#005ab5" text-anchor="middle">0.6015</text>
<rect x="221" y="111" width="48" height="20" rx="3" fill="#fff6eb"/>
<text x="245" y="125" font-size="11" fill="#a85400" text-anchor="middle">−0.3717</text>
<path d="M174,42 L168,42 L168,134 L174,134" fill="none" stroke="#1b202b" stroke-width="1.1"/>
<path d="M266,42 L272,42 L272,134 L266,134" fill="none" stroke="#1b202b" stroke-width="1.1"/>
<rect x="307" y="67" width="48" height="20" rx="3" fill="#eef5fc"/>
<text x="331" y="81" font-size="11" fill="#005ab5" font-weight="700" text-anchor="middle">3.7025</text>
<text x="381" y="81" font-size="11" fill="#8a94a6" text-anchor="middle">0</text>
<text x="331" y="103" font-size="11" fill="#8a94a6" text-anchor="middle">0</text>
<rect x="357" y="89" width="48" height="20" rx="3" fill="#fff6eb"/>
<text x="381" y="103" font-size="11" fill="#a85400" font-weight="700" text-anchor="middle">0.5402</text>
<path d="M310,64 L304,64 L304,112 L310,112" fill="none" stroke="#1b202b" stroke-width="1.1"/>
<path d="M402,64 L408,64 L408,112 L402,112" fill="none" stroke="#1b202b" stroke-width="1.1"/>
<rect x="437" y="67" width="48" height="20" rx="3" fill="#eef5fc"/>
<text x="461" y="81" font-size="11" fill="#005ab5" text-anchor="middle">0.8507</text>
<rect x="487" y="67" width="48" height="20" rx="3" fill="#eef5fc"/>
<text x="511" y="81" font-size="11" fill="#005ab5" text-anchor="middle">0.5257</text>
<rect x="437" y="89" width="48" height="20" rx="3" fill="#fff6eb"/>
<text x="461" y="103" font-size="11" fill="#a85400" text-anchor="middle">−0.5257</text>
<rect x="487" y="89" width="48" height="20" rx="3" fill="#fff6eb"/>
<text x="511" y="103" font-size="11" fill="#a85400" text-anchor="middle">0.8507</text>
<path d="M440,64 L434,64 L434,112 L440,112" fill="none" stroke="#1b202b" stroke-width="1.1"/>
<path d="M532,64 L538,64 L538,112 L532,112" fill="none" stroke="#1b202b" stroke-width="1.1"/>
<text x="84" y="34" font-size="13" fill="#1b202b" font-weight="700" text-anchor="middle"><tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">X</tspan><tspan baseline-shift="sub" font-size="75%">c</tspan></text>
<text x="220" y="34" font-size="13" fill="#1b202b" font-weight="700" text-anchor="middle"><tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">U</tspan></text>
<text x="356" y="56" font-size="13" fill="#1b202b" font-weight="700" text-anchor="middle">Σ</text>
<text x="486" y="56" font-size="13" fill="#1b202b" font-weight="700" text-anchor="middle"><tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">V</tspan><tspan baseline-shift="super" font-size="75%">⊤</tspan></text>
<text x="84" y="150" font-size="11" fill="#4a5263" text-anchor="middle">4 × 2 (<tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">n</tspan> × <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">d</tspan>)</text>
<text x="84" y="164" font-size="11" fill="#4a5263" text-anchor="middle">centred data</text>
<text x="220" y="150" font-size="11" fill="#4a5263" text-anchor="middle">4 × 2 (<tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">n</tspan> × <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">r</tspan>)</text>
<text x="220" y="164" font-size="11" fill="#4a5263" text-anchor="middle">sample coordinates</text>
<text x="356" y="150" font-size="11" fill="#4a5263" text-anchor="middle">2 × 2 (<tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">r</tspan> × <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">r</tspan>)</text>
<text x="356" y="164" font-size="11" fill="#4a5263" text-anchor="middle">stretch factors</text>
<text x="486" y="150" font-size="11" fill="#4a5263" text-anchor="middle">2 × 2 (<tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">r</tspan> × <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">d</tspan>)</text>
<text x="486" y="164" font-size="11" fill="#4a5263" text-anchor="middle">feature directions</text>
<text x="152" y="92" font-size="18" fill="#1b202b" font-weight="700" text-anchor="middle">=</text>
<text x="292" y="92" font-size="18" fill="#1b202b" font-weight="700" text-anchor="middle">·</text>
<text x="421" y="92" font-size="18" fill="#1b202b" font-weight="700" text-anchor="middle">·</text>
<text x="34" y="192" font-size="11.5" fill="#005ab5" font-weight="700"><tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">λ</tspan><tspan baseline-shift="sub" font-size="75%">1</tspan> = <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">σ</tspan><tspan baseline-shift="sub" font-size="75%">1</tspan>² / (<tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">n</tspan> − 1) = 3.7025² / 3 = 4.5694</text>
<text x="330" y="192" font-size="11.5" fill="#a85400" font-weight="700"><tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">λ</tspan><tspan baseline-shift="sub" font-size="75%">2</tspan> = 0.5402² / 3 = 0.0973</text>
<text x="34" y="212" font-size="11" fill="#4a5263">Negating a column of <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">U</tspan> and the matching row of <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">V</tspan><tspan baseline-shift="super" font-size="75%">⊤</tspan> leaves the product unchanged.</text>
<text x="34" y="228" font-size="11" fill="#4a5263">Project 1 scale: <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">n</tspan> = 30,000, <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">d</tspan> = 1,024, at most 513 non-zero <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">σ</tspan><tspan baseline-shift="sub" font-size="75%">k</tspan> (Exercise 2).</text>
</svg>
<figcaption>SVD of the same four points. Each colour links a column of $U$, a singular value in $\Sigma$, and a row of $V^\top$; squaring each $\sigma_k$ and dividing by $n - 1 = 3$ gives the covariance eigenvalues.</figcaption>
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
