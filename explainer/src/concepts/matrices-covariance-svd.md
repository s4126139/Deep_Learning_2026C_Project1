---
title: Matrices, Covariance, Eigen-Decomposition & SVD
topic: maths
step_link: step-1.html
step_label: Step 1
one_line: How covariance matrices capture paired pixel spread and how eigen-decomposition / SVD extract orthogonal principal directions.
prereqs: vectors-dot-product-cosine
plain: A matrix is a table of numbers that transforms vectors: it can turn, stretch or squash them. Covariance records how pixels vary together, and the singular value decomposition (SVD) breaks any matrix into a turn, a stretch along fixed axes, and another turn, which is the engine behind PCA.
---

## 1. Why it matters here

In [Step 1](../step-1.html), we ran [PCA](pca.html) on our $30{,}000 \times 1{,}024$ data matrix and found it takes **377 orthogonal components** to explain $95\%$ of pixel variance. PCA is simply the eigen-decomposition of the pixel covariance matrix — or equivalently the Singular Value Decomposition (SVD) of the centred data matrix. [Section 5](#svd-from-zero) and [Section 6](#svd-by-hand) build the SVD from zero, with every step worked by hand.

## 2. Prerequisites

[Vectors, Dot Product, Norms & Cosine](vectors-dot-product-cosine.html) · [Probability & Random Variables](probability-random-variables.html).

## 3. Concrete example

Stack $n$ centred data points (each with $d$ features) as rows of a matrix $X_c \in \mathbb{R}^{n \times d}$. In 2-D ($d = 2$), if bright pixel $x_1$ usually occurs together with bright pixel $x_2$, their off-diagonal covariance $S_{12} > 0$ tilts the point cloud diagonally. Finding the direction $\mathbf{v}_1$ of maximum stretch turns a tilted ellipse into an upright one.

<figure>
<svg viewBox="0 0 600 262" role="img" aria-label="The four centred points of Section 6 lie along a tilted line: covariance S has off-diagonal 2, so the cloud tilts 31.7 degrees along the axis ±v1. Rotating every point by V transpose puts the cloud on the eigenvector axes, where the covariance Λ is diagonal with variances 4.5694 and 0.0973.">
<defs><marker id="md1-b" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#005ab5"/></marker><marker id="md1-o" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#a85400"/></marker><marker id="md1-k" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#4a5263"/></marker></defs>
<text x="150" y="20" font-size="12" fill="#1b202b" font-weight="700" text-anchor="middle">Pixel axes: correlated</text>
<line x1="38" y1="128" x2="262" y2="128" stroke="#e6eaf0" stroke-width="1"/>
<line x1="150" y1="56" x2="150" y2="200" stroke="#e6eaf0" stroke-width="1"/>
<text x="260" y="121" font-size="11.5" fill="#4a5263" text-anchor="end"><tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">x</tspan><tspan baseline-shift="sub" font-size="75%">1</tspan></text>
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
<text x="580" y="160" font-size="11.5" fill="#005ab5" font-weight="700" text-anchor="end" paint-order="stroke" stroke="#fff" stroke-width="3" stroke-linejoin="round">PC1: var = <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">λ</tspan><tspan baseline-shift="sub" font-size="75%">1</tspan></text>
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
<figcaption>The four centred points worked by hand in [Section 6](#svd-by-hand): $S_{12} = 2 > 0$ tilts the cloud $31.7^\circ$ along $\pm\mathbf{v}_1$. Rotating onto the eigenvector axes makes the covariance diagonal; its entries $\lambda_1 = 4.5694$ and $\lambda_2 = 0.0973$ are the variances along each axis.</figcaption>
</figure>

## 4. Schematic

An $n \times d$ centred matrix $X_c$ factors directly by SVD into three pieces: sample coordinates $U$, stretch factors $\Sigma$, and feature directions $V^\top$ — avoiding the need to form a giant $d \times d$ matrix explicitly. [Section 5](#svd-from-zero) explains what the three pieces do, and [Section 6](#svd-by-hand) computes every number in this figure by hand.

<figure>
<svg viewBox="0 0 600 236" role="img" aria-label="SVD of the four centred points of Section 6: X_c (4 by 2) equals U (4 by 2) times Sigma (diagonal 3.7025 and 0.5402) times V transpose (rows 0.8507, 0.5257 and −0.5257, 0.8507). Each eigenvalue is sigma squared over n − 1: 3.7025 squared over 3 is 4.5694 and 0.5402 squared over 3 is 0.0973.">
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
<figcaption>SVD of the same four points, computed step by step in [Section 6](#svd-by-hand). Each colour links a column of $U$, a singular value in $\Sigma$, and a row of $V^\top$; squaring each $\sigma_k$ and dividing by $n - 1 = 3$ gives the covariance eigenvalues.</figcaption>
</figure>

## 5. SVD from zero: rotate, stretch, rotate {#svd-from-zero .level-basic toc="SVD from zero"}

This section and the next build the SVD from nothing but vectors, dot products, and matrix multiplication (see the [prerequisite page](vectors-dot-product-cosine.html)). This section shows what the three factors mean on one $2 \times 2$ matrix; [Section 6](#svd-by-hand) then computes every number of the two figures above by hand.

### What problem SVD solves

A matrix is a machine that moves vectors: given a vector $\mathbf{x}$, a $2 \times 2$ matrix $A$ returns the vector $A\mathbf{x}$. Applied to every point of the plane at once, $A$ moves the whole plane. Its four entries rarely show what that movement looks like, because one matrix can tilt, shear, flip, and stretch at the same time.

The **singular value decomposition (SVD)** says that every matrix, of any shape, does just three simple things in a row:

1. it **rotates** the input (sometimes with a mirror flip), so that two special perpendicular input directions line up with the coordinate axes;
2. it **stretches** along those axes, each by its own amount, which is never negative;
3. it **rotates** again (sometimes with a flip), carrying the stretched axes to their output directions.

In words before symbols: the **input directions** are two perpendicular vectors of length 1, $\mathbf{v}_1$ and $\mathbf{v}_2$, stored as the columns of a matrix $V$. The **stretch factors** are two numbers $\sigma_1 \ge \sigma_2 \ge 0$ (the Greek letter sigma), stored on the diagonal of a matrix $\Sigma$. The **output directions** are two perpendicular vectors of length 1, $\mathbf{u}_1$ and $\mathbf{u}_2$, where the stretched inputs land; they are the columns of a matrix $U$. In one line:
$$A = U \Sigma V^\top.$$

The words used from here on:

- A **unit vector** has length 1.
- An **orthogonal matrix** $Q$ has columns that are unit vectors and perpendicular to each other. In symbols, $Q^\top Q = I$, where $I$ is the identity matrix (1 on the diagonal, 0 elsewhere). Multiplying by $Q$ rotates or mirrors a vector without changing its length, and multiplying by $Q^\top$ undoes it. $U$ and $V$ are orthogonal.
- A **diagonal matrix** has zeros everywhere off its main diagonal. Multiplying by it stretches each coordinate separately: $\begin{pmatrix}\sigma_1 & 0 \\ 0 & \sigma_2\end{pmatrix}\begin{pmatrix}x_1 \\ x_2\end{pmatrix} = \begin{pmatrix}\sigma_1 x_1 \\ \sigma_2 x_2\end{pmatrix}$.
- The numbers $\sigma_k$ are the **singular values**. The $\mathbf{v}_k$ are the **right singular vectors**, because $V^\top$ sits on the right of the product, on the input side. The $\mathbf{u}_k$ are the **left singular vectors**, on the output side.

Applied to a vector, the product is read from right to left: $A\mathbf{x} = U\big(\Sigma\,(V^\top \mathbf{x})\big)$. First $V^\top$ turns the input, then $\Sigma$ stretches it, then $U$ turns it again.

The whole idea fits in one equation per direction. Multiplying $A = U \Sigma V^\top$ on the right by $V$ and using $V^\top V = I$ gives $AV = U\Sigma$. Column $k$ of both sides reads
$$A\mathbf{v}_k = \sigma_k \mathbf{u}_k:$$
the unit input $\mathbf{v}_k$ comes out pointing along $\mathbf{u}_k$, with length $\sigma_k$.

### How to find the three factors: the matrix $A^\top A$

Stretching shows in lengths. The squared length of an output is
$$\|A\mathbf{x}\|^2 = (A\mathbf{x})^\top (A\mathbf{x}) = \mathbf{x}^\top (A^\top A)\, \mathbf{x},$$
so the square, symmetric matrix $A^\top A$ records how much $A$ stretches every direction. Substituting the SVD shows what it holds:
$$\begin{aligned}
A^\top A &= (U \Sigma V^\top)^\top (U \Sigma V^\top) \\
&= V \Sigma U^\top U \Sigma V^\top \qquad \text{because } \Sigma^\top = \Sigma \text{ for a diagonal matrix} \\
&= V \Sigma^2 V^\top \qquad \text{because } U^\top U = I.
\end{aligned}$$
Multiplying on the right by $V$ gives $A^\top A\,V = V \Sigma^2$, and column $k$ reads
$$A^\top A\,\mathbf{v}_k = \sigma_k^2\,\mathbf{v}_k.$$

This is an eigenvector equation. An **eigenvector** of a square matrix $M$ is a non-zero vector that $M$ only rescales, $M\mathbf{v} = \mu\mathbf{v}$; the scale factor $\mu$ (the Greek letter mu) is its **eigenvalue**. So the right singular vectors are the eigenvectors of $A^\top A$, and the singular values are the square roots of its eigenvalues. That gives a five-step recipe:

1. Form $A^\top A$.
2. Find its eigenvalues from the **characteristic equation** $\det(A^\top A - \mu I) = 0$. The equation $(A^\top A - \mu I)\mathbf{v} = \mathbf{0}$ has a non-zero solution only when $A^\top A - \mu I$ squashes some direction to zero, which happens exactly when its determinant is 0. For a $2 \times 2$ matrix, $\det\begin{pmatrix}p & q \\ r & s\end{pmatrix} = ps - qr$.
3. Take square roots, largest first: $\sigma_k = \sqrt{\mu_k}$.
4. For each $\mu_k$, solve $(A^\top A - \mu_k I)\mathbf{v} = \mathbf{0}$ and scale the solution to length 1: that is $\mathbf{v}_k$.
5. Compute $\mathbf{u}_k = A\mathbf{v}_k / \sigma_k$ for every $\sigma_k > 0$.

### One $2 \times 2$ matrix by hand

Take $A = \begin{pmatrix}3 & 0 \\ 4 & 5\end{pmatrix}$ and follow the recipe.

1. Form $A^\top A$. Each entry is the dot product of two columns of $A$:
   $$A^\top A = \begin{pmatrix}3 & 4 \\ 0 & 5\end{pmatrix}\begin{pmatrix}3 & 0 \\ 4 & 5\end{pmatrix} = \begin{pmatrix}3 \cdot 3 + 4 \cdot 4 & 3 \cdot 0 + 4 \cdot 5 \\ 0 \cdot 3 + 5 \cdot 4 & 0 \cdot 0 + 5 \cdot 5\end{pmatrix} = \begin{pmatrix}25 & 20 \\ 20 & 25\end{pmatrix}.$$
2. Solve the characteristic equation:
   $$\begin{aligned}
   \det\begin{pmatrix}25 - \mu & 20 \\ 20 & 25 - \mu\end{pmatrix} &= (25 - \mu)^2 - 20^2 = 0 \\
   &\implies 25 - \mu = \pm 20 \\
   &\implies \mu_1 = 45, \qquad \mu_2 = 5.
   \end{aligned}$$
3. Take square roots: $\sigma_1 = \sqrt{45} = 6.7082$ and $\sigma_2 = \sqrt{5} = 2.2361$.
4. Find the right singular vectors. For $\mu_1 = 45$, write $\mathbf{v} = (a, b)$:
   $$\begin{aligned}
   \begin{pmatrix}25 - 45 & 20 \\ 20 & 25 - 45\end{pmatrix}\begin{pmatrix}a \\ b\end{pmatrix} &= \begin{pmatrix}-20a + 20b \\ 20a - 20b\end{pmatrix} = \mathbf{0} \\
   &\implies a = b \\
   &\implies \mathbf{v}_1 = \tfrac{1}{\sqrt{2}}(1, 1) = (0.7071,\ 0.7071).
   \end{aligned}$$
   The second direction is perpendicular to the first: $\mathbf{v}_2 = \tfrac{1}{\sqrt{2}}(-1, 1) = (-0.7071, 0.7071)$, which also solves $(A^\top A - 5I)\mathbf{v} = \mathbf{0}$.
5. Find the left singular vectors:
   $$\begin{aligned}
   A\mathbf{v}_1 &= (3 \cdot 0.7071 + 0 \cdot 0.7071,\ 4 \cdot 0.7071 + 5 \cdot 0.7071) = (2.1213,\ 6.3640) \\
   \mathbf{u}_1 &= (2.1213,\ 6.3640) / 6.7082 = (0.3162,\ 0.9487) \\
   A\mathbf{v}_2 &= (3 \cdot (-0.7071) + 0 \cdot 0.7071,\ 4 \cdot (-0.7071) + 5 \cdot 0.7071) = (-2.1213,\ 0.7071) \\
   \mathbf{u}_2 &= (-2.1213,\ 0.7071) / 2.2361 = (-0.9487,\ 0.3162).
   \end{aligned}$$

Put together, with what each factor does:
$$\underbrace{\begin{pmatrix}3 & 0 \\ 4 & 5\end{pmatrix}}_{A} = \underbrace{\begin{pmatrix}0.3162 & -0.9487 \\ 0.9487 & 0.3162\end{pmatrix}}_{U\text{: rotate by } 71.57^\circ} \underbrace{\begin{pmatrix}6.7082 & 0 \\ 0 & 2.2361\end{pmatrix}}_{\Sigma\text{: stretch}} \underbrace{\begin{pmatrix}0.7071 & 0.7071 \\ -0.7071 & 0.7071\end{pmatrix}}_{V^\top\text{: rotate by } -45^\circ}.$$
To check one entry, multiply out row 2 and column 1. Each singular value contributes one term: $\sigma_k$ times the second entry of $\mathbf{u}_k$ times the first entry of $\mathbf{v}_k$:
$$a_{21} = 6.7082 \cdot 0.9487 \cdot 0.7071 + 2.2361 \cdot 0.3162 \cdot (-0.7071) = 4.5000 - 0.5000 = 4.$$

The picture: the unit circle (every input of length 1) becomes an ellipse. Its long semi-axis has length $\sigma_1 = 6.7082$ and points along $\mathbf{u}_1$, $71.57^\circ$ above the horizontal; its short semi-axis has length $\sigma_2 = 2.2361$ along $\mathbf{u}_2$. Rotations keep areas, so only $\Sigma$ changes area, by the factor $\sigma_1 \sigma_2 = \sqrt{45} \cdot \sqrt{5} = \sqrt{225} = 15$. That is the size of the determinant, $|\det A| = |3 \cdot 5 - 0 \cdot 4| = 15$.

**Signs are a convention.** The vector $-\mathbf{v}_k$ spans the same axis as $\mathbf{v}_k$, and flipping $\mathbf{u}_k$ with it leaves the product unchanged, because $\sigma_k (-\mathbf{u}_k)(-\mathbf{v}_k)^\top = \sigma_k \mathbf{u}_k \mathbf{v}_k^\top$. This page picks $\mathbf{v}_1$ with a non-negative first entry and $\mathbf{v}_2$ as $\mathbf{v}_1$ turned by $+90^\circ$, so that $V^\top$ is a pure rotation and any mirror flip sits in $U$. NumPy chooses differently for this matrix: `np.linalg.svd(A)` returns $-\mathbf{v}_1$ and $-\mathbf{u}_1$, the same factorisation with one pair flipped.

<section class="widget-card" data-widget="svd-2x2">
  <div class="widget-head">
    <h3>Rotate, stretch, rotate: the SVD of a 2 × 2 matrix</h3>
    <button type="button" class="btn-reset">Reset</button>
  </div>
  <p class="w-what">Any 2 × 2 matrix A can be split into three simple moves, a rotation $V^\top$, a stretch $\Sigma$ along the two axes, and a second rotation $U$ (this split is the singular value decomposition, SVD). The picture applies them one at a time to the unit circle (every arrow of length 1), answering what any matrix does to space.</p>
  <div class="w-how">
    <p class="w-how-title">How to use</p>
    <ol>
      <li>Press <b>Next ▶</b>: the circle turns by the first move; press it twice more to stretch it into an ellipse and turn it again.</li>
      <li>Watch the right panel: it highlights the move in use and its matrix; the grey dots mark fixed points of the circle so you can see it turn.</li>
      <li>Open <i>More controls</i> to change the four entries of A or pick a preset matrix; a preset keeps the current stage, so press <b>◀ Prev</b> to replay its moves.</li>
    </ol>
    <details class="w-terms">
      <summary>Words used here (6)</summary>
      <dl>
        <dt>A, entries</dt><dd>A 2 × 2 table of numbers ($a_{11}$ to $a_{22}$) that sends each point (x, y) to a new point.</dd>
        <dt>⊤ (transpose)</dt><dd>Rows and columns swapped; $V^\top$ acts first and $U$ last ("applied right to left").</dd>
        <dt>v1, v2 (blue, orange)</dt><dd>The two input arrows that end up on the long and the short axis of the ellipse.</dd>
        <dt>σ1, σ2 (singular values)</dt><dd>How much each axis is stretched: the half-lengths (semi-axes) of the ellipse.</dd>
        <dt>u1, u2</dt><dd>The directions the ellipse's long and short axes point in.</dd>
        <dt>|det A|, Rank 1</dt><dd>|det A| is how much A scales areas, σ1σ2. A rank-1 matrix flattens the circle onto a line (σ2 = 0).</dd>
      </dl>
    </details>
  </div>
  <div class="widget-controls" role="group" aria-label="Step through the three factors">
    <button type="button" class="btn" data-svd-step="-1">◀ Prev</button>
    <button type="button" class="btn" data-svd-play aria-pressed="false">Play</button>
    <button type="button" class="btn" data-svd-step="1">Next ▶</button>
  </div>
  <details class="w-more">
    <summary>More controls</summary>
    <div class="widget-controls">
      <div class="control-group">
        <label for="svd-a11"><span>Entry $a_{11}$:</span> <span data-svd-out="0">3</span></label>
        <input id="svd-a11" type="range" min="-6" max="6" step="0.1" value="3" data-svd-a="0">
      </div>
      <div class="control-group">
        <label for="svd-a12"><span>Entry $a_{12}$:</span> <span data-svd-out="1">0</span></label>
        <input id="svd-a12" type="range" min="-6" max="6" step="0.1" value="0" data-svd-a="1">
      </div>
      <div class="control-group">
        <label for="svd-a21"><span>Entry $a_{21}$:</span> <span data-svd-out="2">4</span></label>
        <input id="svd-a21" type="range" min="-6" max="6" step="0.1" value="4" data-svd-a="2">
      </div>
      <div class="control-group">
        <label for="svd-a22"><span>Entry $a_{22}$:</span> <span data-svd-out="3">5</span></label>
        <input id="svd-a22" type="range" min="-6" max="6" step="0.1" value="5" data-svd-a="3">
      </div>
    </div>
    <div class="widget-controls" role="group" aria-label="Presets">
      <button type="button" class="btn" data-svd-preset="ex">Example (3, 0; 4, 5)</button>
      <button type="button" class="btn" data-svd-preset="rot">Pure rotation (36.87°)</button>
      <button type="button" class="btn" data-svd-preset="diag">Diagonal stretch</button>
      <button type="button" class="btn" data-svd-preset="rank1">Rank 1 (2, 1; 4, 2)</button>
    </div>
  </details>
  <div class="pca-panels">
    <svg class="w3-svg svd-plane" viewBox="0 0 340 300" tabindex="0" role="img" aria-label="The unit circle with the input directions v1 (blue) and v2 (orange), carried through V transpose (a rotation), Sigma (a stretch along the axes), and U (a second rotation) to the ellipse A applied to the circle. Use the left and right arrow keys to step."></svg>
    <svg class="w3-svg svd-factors" viewBox="0 0 340 300" role="img" aria-label="The matrix A and its three factors V transpose, Sigma, and U with their entries; the factor being applied is highlighted."></svg>
  </div>
  <p class="w-legend"><span><i class="sw line" style="--c:var(--ink)"></i>the circle as it is moved</span><span><i class="sw dash" style="--c:#8a94a6"></i>dashed circle: where it started</span><span><i class="sw dash" style="--c:var(--noise)"></i>red dashes: A applied in one step</span><span><i class="sw" style="--c:var(--train-bg);outline:1px solid var(--train-bd)"></i>highlighted row: the move in use</span></p>
  <p class="w-notice"><span class="w-notice-label">What to notice:</span> <span class="w-notice-text pca-check" aria-live="polite"></span></p>
  <details class="w-explain">
    <summary>Explain more</summary>
    <p class="predict-prompt"><b>Predict:</b> Press <i>Play</i> (or <i>Next</i>) and follow the unit circle through $V^\top$, $\Sigma$, and $U$. How long will the ellipse's long semi-axis be for the example? Then pick <i>Rank 1</i>: what happens to the circle at stage ②, and what does that say about $\sigma_2$?</p>
    <div class="widget-readout"></div>
  <p class="takeaway"><b>Takeaway:</b> Every $2 \times 2$ matrix maps the unit circle to an ellipse, or to a segment if it is flat. The ellipse's semi-axes are the singular values; the inputs that land on them are $\mathbf{v}_1$ and $\mathbf{v}_2$, and the directions they land in are $\mathbf{u}_1$ and $\mathbf{u}_2$. A rotation keeps the circle ($\sigma_1 = \sigma_2 = 1$), and a rank-1 matrix flattens it ($\sigma_2 = 0$).</p>
  <p class="w-why"><b>Why this matters for the project:</b> the principal component analysis (PCA) of Step 1 is this same split applied to the centred 30,000 × 1,024 data matrix; this picture is the split on a matrix small enough to draw.</p>
  </details>
</section>

## 6. SVD by hand on the four points {#svd-by-hand}

Now the data of Sections 3 and 4: four centred points with two features each, stacked as the rows of
$$X_c = \begin{pmatrix}-2 & -1 \\ -1 & -1 \\ 1 & 1 \\ 2 & 1\end{pmatrix} \qquad (n = 4 \text{ rows},\ d = 2 \text{ columns}).$$
Centred means every column has mean 0: $(-2 - 1 + 1 + 2)/4 = 0$ and $(-1 - 1 + 1 + 1)/4 = 0$. $X_c$ is not square, but the recipe of Section 5 works unchanged and gives $X_c = U \Sigma V^\top$. $V$ ($2 \times 2$) holds two perpendicular directions in the feature plane, $\Sigma$ ($2 \times 2$) holds the two singular values, and $U$ ($4 \times 2$) has one row per point: the point's coordinates along $\mathbf{v}_1$ and $\mathbf{v}_2$, each divided by its $\sigma_k$.

Two conventions hold throughout. Every number is computed at full precision and then rounded to 4 decimals, so redoing a step from the rounded numbers can change the last digit by 1. Signs follow Section 5: $\mathbf{v}_1$ has a positive first entry and $\mathbf{v}_2$ is $\mathbf{v}_1$ turned by $+90^\circ$. NumPy happens to return the same signs for this $X_c$ (see the code in Section 10), but another library or version may flip a pair $(\mathbf{u}_k, \mathbf{v}_k)$ together.

1. **Form $X_c^\top X_c$.** Entry $(j, k)$ is the dot product of column $j$ and column $k$ of $X_c$:
   $$\begin{aligned}
   (X_c^\top X_c)_{11} &= (-2)^2 + (-1)^2 + 1^2 + 2^2 = 4 + 1 + 1 + 4 = 10 \\
   (X_c^\top X_c)_{12} &= (-2)(-1) + (-1)(-1) + (1)(1) + (2)(1) = 2 + 1 + 1 + 2 = 6 \\
   (X_c^\top X_c)_{22} &= (-1)^2 + (-1)^2 + 1^2 + 1^2 = 1 + 1 + 1 + 1 = 4
   \end{aligned}$$
   so
   $$X_c^\top X_c = \begin{pmatrix}10 & 6 \\ 6 & 4\end{pmatrix}.$$
2. **Solve the characteristic equation.**
   $$\begin{aligned}
   \det\begin{pmatrix}10 - \mu & 6 \\ 6 & 4 - \mu\end{pmatrix} &= (10 - \mu)(4 - \mu) - 6 \cdot 6 \\
   &= \mu^2 - 14\mu + 40 - 36 \\
   &= \mu^2 - 14\mu + 4 = 0.
   \end{aligned}$$
   The quadratic formula gives
   $$\mu = \frac{14 \pm \sqrt{14^2 - 4 \cdot 4}}{2} = \frac{14 \pm \sqrt{180}}{2} = 7 \pm \sqrt{45},$$
   so $\mu_1 = 7 + 6.7082 = 13.7082$ and $\mu_2 = 7 - 6.7082 = 0.2918$.
   Two checks: $\mu_1 + \mu_2 = 14 = 10 + 4$, the sum of the diagonal (the **trace**), and $\mu_1 \mu_2 = 4 = 40 - 36$, the determinant.
3. **Take square roots.**
   $$\sigma_1 = \sqrt{13.7082} = 3.7025, \qquad \sigma_2 = \sqrt{0.2918} = 0.5402.$$
   Their squares add up to $14$, which is also the sum of the squares of all eight entries of $X_c$: $4 + 1 + 1 + 1 + 1 + 1 + 4 + 1 = 14$. Call this the **total squared size** of $X_c$.
4. **Find the right singular vectors.** For $\mu_1$, write $\mathbf{v} = (a, b)$; the first row of $(X_c^\top X_c - \mu_1 I)\mathbf{v} = \mathbf{0}$ reads
   $$(10 - 13.7082)\,a + 6\,b = 0 \implies b = \frac{3.7082}{6}\,a = 0.6180\,a.$$
   The slope $0.6180$ is exactly $(\sqrt{5} - 1)/2$: the direction rises at $\arctan 0.6180 = 31.72^\circ$ above the $x_1$ axis. Taking $a = 1$ and dividing by the length $\sqrt{1 + 0.6180^2} = \sqrt{1.3820} = 1.1756$ gives
   $$\mathbf{v}_1 = \frac{(1,\ 0.6180)}{1.1756} = (0.8507,\ 0.5257), \qquad \mathbf{v}_2 = (-0.5257,\ 0.8507).$$
   Checks: $\mathbf{v}_1$ has unit length, $0.8507^2 + 0.5257^2 = 0.7236 + 0.2764 = 1$, and the two are perpendicular, $\mathbf{v}_1 \cdot \mathbf{v}_2 = (0.8507)(-0.5257) + (0.5257)(0.8507) = 0$. The same first row with $\mu_2$ gives the slope $(\mu_2 - 10)/6 = -1.6180$, which is indeed the slope of $\mathbf{v}_2$: $0.8507 / (-0.5257) = -1.6180$.
5. **Find the left singular vectors**, $\mathbf{u}_k = X_c \mathbf{v}_k / \sigma_k$. Entry $i$ of $X_c \mathbf{v}_k$ is the dot product of point $i$ with $\mathbf{v}_k$:
   $$\begin{aligned}
   X_c \mathbf{v}_1 &= \big((-2)(0.8507) + (-1)(0.5257),\ \dots\big) = (-2.2270,\ -1.3764,\ 1.3764,\ 2.2270) \\
   \mathbf{u}_1 &= X_c \mathbf{v}_1 / 3.7025 = (-0.6015,\ -0.3717,\ 0.3717,\ 0.6015) \\
   X_c \mathbf{v}_2 &= \big((-2)(-0.5257) + (-1)(0.8507),\ \dots\big) = (0.2008,\ -0.3249,\ 0.3249,\ -0.2008) \\
   \mathbf{u}_2 &= X_c \mathbf{v}_2 / 0.5402 = (0.3717,\ -0.6015,\ 0.6015,\ -0.3717).
   \end{aligned}$$
   Check that $U^\top U = I$: each column has length 1, $0.6015^2 + 0.3717^2 + 0.3717^2 + 0.6015^2 = 2\,(0.3618 + 0.1382) = 1$, and the columns are perpendicular, $\mathbf{u}_1 \cdot \mathbf{u}_2 = -0.2236 + 0.2236 + 0.2236 - 0.2236 = 0$.
6. **Reassemble.** Multiplying out $U \Sigma V^\top$ gives one term per singular value, $X_c = \sigma_1 \mathbf{u}_1 \mathbf{v}_1^\top + \sigma_2 \mathbf{u}_2 \mathbf{v}_2^\top$, where $\mathbf{u}\mathbf{v}^\top$ (an **outer product**) is the matrix whose entry $(i, j)$ is $u_i v_j$. Entry $(1, 1)$ uses the first entry of each $\mathbf{u}_k$ and each $\mathbf{v}_k$:
   $$\begin{aligned}
   x_{11} &= 3.7025 \cdot (-0.6015) \cdot 0.8507 + 0.5402 \cdot 0.3717 \cdot (-0.5257) \\
   &= -1.8944 - 0.1056 = -2.0000,
   \end{aligned}$$
   the original entry $-2$. The other seven entries come back the same way: nothing is lost.
7. **Keep only the first term: the rank-1 approximation.** A matrix has **rank** $r$ when its rows span $r$ independent directions, and the rank equals the number of non-zero singular values. Keeping only the first term gives a rank-1 matrix, whose four rows all lie on the $\mathbf{v}_1$ axis:
   $$\sigma_1 \mathbf{u}_1 \mathbf{v}_1^\top = \begin{pmatrix}-1.8944 & -1.1708 \\ -1.1708 & -0.7236 \\ 1.1708 & 0.7236 \\ 1.8944 & 1.1708\end{pmatrix}.$$
   Row $i$ is the score $(X_c \mathbf{v}_1)_i$ times $\mathbf{v}_1$: for point 1, $-2.2270 \cdot (0.8507,\ 0.5257) = (-1.8944,\ -1.1708)$, the foot of the perpendicular from the point to the $\mathbf{v}_1$ axis. What is left over is exactly the second term, $\sigma_2 \mathbf{u}_2 \mathbf{v}_2^\top$. The size of that error is measured by the **Frobenius norm**, $\|M\|_F = \sqrt{\textstyle\sum_{i,j} m_{ij}^2}$, the square root of the sum of the squared entries:
   $$\begin{aligned}
   \|X_c - \sigma_1 \mathbf{u}_1 \mathbf{v}_1^\top\|_F^2 &= 0.0403 + 0.1056 + 0.1056 + 0.0403 = 0.2918 = \sigma_2^2 \\
   \|X_c - \sigma_1 \mathbf{u}_1 \mathbf{v}_1^\top\|_F &= \sigma_2 = 0.5402.
   \end{aligned}$$
   Each of the four terms is the squared distance from one point to the $\mathbf{v}_1$ axis. The approximation keeps
   $$\frac{\sigma_1^2}{\sigma_1^2 + \sigma_2^2} = \frac{13.7082}{14} = 97.92\%$$
   of the total squared size. No other rank-1 matrix has a smaller Frobenius error (the **Eckart–Young theorem**); in general, the first $k$ terms are the best approximation of rank $k$.
8. **Link to covariance and PCA.** The sample covariance matrix of Section 7 is $S = X_c^\top X_c / (n - 1)$, so it has the same eigenvectors $\mathbf{v}_k$ and the eigenvalues $\lambda_k = \sigma_k^2 / (n - 1)$ (Section 8 derives this):
   $$\lambda_1 = \frac{13.7082}{3} = 4.5694, \qquad \lambda_2 = \frac{0.2918}{3} = 0.0973,$$
   the numbers of Section 9. The PCA scores, the coordinates of each point along $\mathbf{v}_1$ and $\mathbf{v}_2$, are $X_c V = U \Sigma$:
   $$X_c V = U \Sigma = \begin{pmatrix}-2.2270 & 0.2008 \\ -1.3764 & -0.3249 \\ 1.3764 & 0.3249 \\ 2.2270 & -0.2008\end{pmatrix}.$$

The widget below replays these steps on the four points, one panel per step, with the matrices of each step beside the drawing.

<section class="widget-card" data-widget="svd-hand">
  <div class="widget-head">
    <h3>The four points through every step of the SVD</h3>
    <button type="button" class="btn-reset">Reset</button>
  </div>
  <p class="w-what">Four data points (centred: their average is at the origin) taken through the SVD by hand in 7 panels: find the cloud's two main axes, turn the points onto them, rescale, turn back, and finally keep only the main axis. It answers what each matrix of the decomposition does to the data; the matrices of each step are shown beside the drawing.</p>
  <div class="w-how">
    <p class="w-how-title">How to use</p>
    <ol>
      <li>Press <b>Next ▶</b>: the next panel shows the next step, and the drawing moves the points.</li>
      <li>Watch the points turn until their longest direction lies flat, get rescaled, turn back, and finally drop onto one line.</li>
      <li>Read <i>What to notice</i> under the drawing for what each step computes, or press <b>Play</b> to run all seven panels.</li>
    </ol>
    <details class="w-terms">
      <summary>Words used here (6)</summary>
      <dl>
        <dt>SVD</dt><dd>The singular value decomposition: writing the data matrix as $U\Sigma V^\top$, a set of axes, the spread along them, and each point's coordinates.</dd>
        <dt>$X_c$, x1, x2</dt><dd>The data matrix, one row per point; c = centred, each column has mean 0. x1 and x2 are each point's two coordinates (d = 2 features, n = 4 points).</dd>
        <dt>v1, v2 (blue, orange), V</dt><dd>v1 is the axis along which the points spread most, v2 the axis at right angles to it (± because either direction along an axis is the same axis); V holds them as columns.</dd>
        <dt>σ1, σ2, Σ</dt><dd>The singular values: how much of the data lies along each axis.</dd>
        <dt>Scores, U</dt><dd>Scores are the coordinates of each point along v1 and v2 (UΣ); dividing them by σ gives U.</dd>
        <dt>Eigenvalues, eigenvectors</dt><dd>Numbers and directions that a square matrix only stretches; here the eigenvectors of the 2 × 2 table are the cloud's main axes.</dd>
      </dl>
    </details>
  </div>
  <div class="widget-controls" role="group" aria-label="Step through the hand computation">
    <button type="button" class="btn" data-svd-step="-1">◀ Prev</button>
    <button type="button" class="btn" data-svd-play aria-pressed="false">Play</button>
    <button type="button" class="btn" data-svd-step="1">Next ▶</button>
  </div>
  <div class="pca-panels">
    <svg class="w3-svg svd-plane" viewBox="0 0 340 300" tabindex="0" role="img" aria-label="The four centred points in the feature plane, moved step by step: rotated onto the singular axes (scores), divided by the singular values (rows of U), returned to the original positions, and projected onto the v1 axis with red residuals. Use the left and right arrow keys to step."></svg>
    <svg class="w3-svg svd-factors" viewBox="0 0 340 300" role="img" aria-label="The matrices and the arithmetic of the current step, with the entry being computed highlighted."></svg>
  </div>
  <p class="w-notice"><span class="w-notice-label">What to notice:</span> <span class="w-notice-text pca-check" aria-live="polite"></span></p>
  <details class="w-explain">
    <summary>Explain more</summary>
    <p class="predict-prompt"><b>Predict:</b> At panel 4 the scores span 4.45 units horizontally and 0.65 units vertically. Step 5b divides the horizontal coordinates by $\sigma_1 = 3.7025$ and the vertical ones by $\sigma_2 = 0.5402$. Will the cloud then look wide, tall, or about equally spread?</p>
    <p class="takeaway"><b>Takeaway:</b> $V$ supplies the axes, $U\Sigma$ the coordinates of each point along them, and $\Sigma$ alone how much of the data lies along each axis. Dropping the smallest $\sigma_k$ projects the points onto the remaining axes, and the squared error is exactly the sum of the dropped $\sigma_k^2$.</p>
    <p class="w-why"><b>Why this matters for the project:</b> the PCA of Step 1 is this same computation on a data matrix with 30,000 rows (images) and 1,024 columns (spectrum pixels); there 377 components are needed to keep 95% of the variance, while these four points need only one for 97.92%.</p>
  </details>
</section>

### From four points to 30,000 spectra

In [Step 1](../step-1.html), $X_c$ has $n = 30{,}000$ rows (images) and $d = 1{,}024$ columns (spectrum pixels), and the same factorisation applies. Conjugate symmetry and the constant centre pixel leave at most $513$ non-zero singular values ([Exercise 2](#exercises)). The PCA finding that $377$ components explain $95\%$ of the variance is step 7 at full scale: $377$ is the smallest $k$ with $\sum_{j \le k} \sigma_j^2 \ge 0.95 \sum_j \sigma_j^2$, whereas the four points needed only one component for $97.92\%$.

Computing the SVD of $X_c$ directly is also more accurate than forming $X_c^\top X_c$ first, because forming it squares every singular value. In double precision (about 16 significant digits), a singular value below about $10^{-8}\,\sigma_1$ has a square below $10^{-16}\,\sigma_1^2$ and is lost in rounding, while an SVD of $X_c$ still resolves it.

## 7. Formal definition

Let $X_c \in \mathbb{R}^{n \times d}$ be a column-centred data matrix (every column has mean $0$, with $n$ samples and $d$ features).

- **Sample covariance matrix** $S \in \mathbb{R}^{d \times d}$:
  $$S = \frac{1}{n - 1} X_c^\top X_c, \qquad S_{jk} = \frac{1}{n - 1} \sum_{i=1}^{n} (X_c)_{ij} (X_c)_{ik}.$$
  $S$ is symmetric ($S^\top = S$) and positive semi-definite ($\mathbf{w}^\top S \mathbf{w} \ge 0$ for all $\mathbf{w} \in \mathbb{R}^d$).
- **Eigenvalue equation:** A non-zero vector $\mathbf{v} \in \mathbb{R}^d$ and scalar $\lambda \in \mathbb{R}$ satisfy
  $$S \mathbf{v} = \lambda \mathbf{v}.$$
  By the **spectral theorem**, a real symmetric matrix decomposes as $S = V \Lambda V^\top$, where $V$ has orthonormal columns ($V^\top V = I$) and $\Lambda = \operatorname{diag}(\lambda_1, \dots, \lambda_d)$ with $\lambda_1 \ge \dots \ge \lambda_d \ge 0$.
- **Singular Value Decomposition (SVD):** Any real matrix $X_c \in \mathbb{R}^{n \times d}$ factors as
  $$X_c = U \Sigma V^\top,$$
  where $U^\top U = I$, $V^\top V = I$, and $\Sigma = \operatorname{diag}(\sigma_1, \dots, \sigma_r)$ has singular values $\sigma_1 \ge \dots \ge \sigma_r \ge 0$. [Section 5](#svd-from-zero) builds this factorisation from zero.

## 8. Derivation: linking SVD to covariance eigen-decomposition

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

## 9. Worked example by hand (illustrative $2 \times 2$ covariance)

Suppose 4 centred 2-D points form $X_c = \begin{pmatrix} -2 & -1 \\ -1 & -1 \\ 1 & 1 \\ 2 & 1 \end{pmatrix}$ (illustrative).

1. Compute $X_c^\top X_c = \begin{pmatrix} 10 & 6 \\ 6 & 4 \end{pmatrix}$, so dividing by $n - 1 = 3$ gives
   $$S = \begin{pmatrix} 10/3 & 2 \\ 2 & 4/3 \end{pmatrix} \approx \begin{pmatrix} 3.3333 & 2.0000 \\ 2.0000 & 1.3333 \end{pmatrix}.$$
2. Trace $= \lambda_1 + \lambda_2 = 14/3 \approx 4.6667$; determinant $= \lambda_1 \lambda_2 = (40/9) - 4 = 4/9 \approx 0.4444$.
3. Solving $\lambda^2 - \frac{14}{3}\lambda + \frac{4}{9} = 0$ gives
   $$\lambda_{1,2} = \frac{7 \pm \sqrt{45}}{3} \implies \lambda_1 \approx 4.5694, \quad \lambda_2 \approx 0.0973.$$
4. Share of variance along PC1: $\lambda_1 / (\lambda_1 + \lambda_2) = 4.5694 / 4.6667 = \mathbf{97.92\%}$.
5. The SVD side gives the same numbers: with $\sigma_1 = 3.7025$ and $\sigma_2 = 0.5402$ from [Section 6](#svd-by-hand), $\sigma_k^2 / 3$ is $4.5694$ and $0.0973$.

## 10. Runnable Python code

<p class="code-what"><strong>What this code shows:</strong> the four points' covariance eigenvalues computed two ways (eigen-decomposition and SVD), the singular values and directions, and the error of the best rank-1 approximation.</p>

```python
import numpy as np

Xc = np.array([[-2, -1], [-1, -1], [1, 1], [2, 1]], dtype=float)
S = (Xc.T @ Xc) / (len(Xc) - 1)
eigvals = np.linalg.eigvalsh(S)[::-1]
U, sing, Vt = np.linalg.svd(Xc, full_matrices=False)
svd_eigs = (sing ** 2) / (len(Xc) - 1)
print("eig:", np.round(eigvals, 4), "from SVD:", np.round(svd_eigs, 4),
      f"PC1={eigvals[0]/eigvals.sum()*100:.2f}%")
print("sigma:", np.round(sing, 4), "V^T rows:", np.round(Vt, 4).tolist())
rank1 = sing[0] * np.outer(U[:, 0], Vt[0])          # best rank-1 approximation
print("rank-1 error:", round(float(np.linalg.norm(Xc - rank1)), 4))
# eig: [4.5694 0.0973] from SVD: [4.5694 0.0973] PC1=97.92%
# sigma: [3.7025 0.5402] V^T rows: [[0.8507, 0.5257], [-0.5257, 0.8507]]
# rank-1 error: 0.5402
```

## 11. Common misconceptions

- **"SVD only works on square matrices."** No — eigen-decomposition requires a square matrix ($S \in \mathbb{R}^{d \times d}$), whereas SVD works on *any* rectangular $n \times d$ matrix directly and is numerically more accurate than squaring $X_c$ into $X_c^\top X_c$.
- **"The sign of an eigenvector matters."** If $S\mathbf{v} = \lambda\mathbf{v}$, then $S(-\mathbf{v}) = \lambda(-\mathbf{v})$ too — flipping an eigenvector's sign points along the exact same line with the same variance.
- **"$\Sigma$ holds the eigenvalues of $X_c$."** A $4 \times 2$ matrix has no eigenvalues: $X_c \mathbf{v} = \mu \mathbf{v}$ cannot even be written, since $X_c \mathbf{v}$ has 4 entries and $\mathbf{v}$ has 2. $\Sigma$ holds singular values, the square roots of the eigenvalues of $X_c^\top X_c$: $\sigma_1 = \sqrt{13.7082} = 3.7025$. The covariance eigenvalues are different again, $\sigma_k^2 / (n - 1)$.
- **"$U$ and $V$ are the same matrix."** They describe different spaces: for $X_c$, $U$ is $4 \times 2$ (one row per point) and $V$ is $2 \times 2$ (one row per feature). Even for the square matrix of Section 5, $U$ rotates by $71.57^\circ$ and $V$ by $45^\circ$. They coincide only for symmetric matrices without negative eigenvalues, such as $S$ itself.
- **"A singular value can be negative."** Never: $\sigma_k = \sqrt{\mu_k} \ge 0$ is a length. A mirror flip goes into a sign in $U$ or $V$ ([Exercise 3](#exercises)).
- **"Flipping the sign of $\mathbf{u}_k$ alone is harmless, as for an eigenvector."** Singular vectors flip in pairs: $\sigma_k (-\mathbf{u}_k)(-\mathbf{v}_k)^\top = \sigma_k \mathbf{u}_k \mathbf{v}_k^\top$, but flipping only $\mathbf{u}_k$ negates that term and breaks $X_c = U \Sigma V^\top$. Two libraries that disagree on the sign of a pair still agree on the product; NumPy flips $\mathbf{u}_1$ and $\mathbf{v}_1$ of the Section 5 matrix.

## 12. Exercises

<details>
<summary>Exercise 1: Why does $\operatorname{tr}(S) = \sum_{k=1}^d \lambda_k$ equal the sum of all per-pixel variances?</summary>

Each diagonal entry $S_{jj}$ is the sample variance of pixel $j$, so $\operatorname{tr}(S) = \sum_j S_{jj}$. Since $S = V \Lambda V^\top$ and trace is invariant under cyclic permutation, $\operatorname{tr}(V \Lambda V^\top) = \operatorname{tr}(\Lambda V^\top V) = \operatorname{tr}(\Lambda) = \sum_k \lambda_k$.

</details>

<details>
<summary>Exercise 2: On a $30{,}000 \times 1{,}024$ spectrum matrix, conjugate symmetry creates 510 identical mirrored pairs ($1{,}020$ pixels) plus 4 self-paired fixed pixels ($514$ independent pixels in total), and the centre pixel $(16, 16)$ is constantly $1.0$. What is the maximum possible number of non-zero eigenvalues of $S$?</summary>

At most $514 - 1 = 513$! Each of the 510 mirrored pairs contributes only one linearly independent column, and the constant centre pixel $(16, 16) = 1.0$ becomes an all-zero column after mean-centring, leaving $513$ varying columns and $\operatorname{rank}(S) \le 513$ (which also respects $\operatorname{rank}(S) \le \min(n - 1, d)$).

</details>

<details>
<summary>Exercise 3: Find the SVD of $B = \begin{pmatrix}2 & 0 \\ 0 & -1\end{pmatrix}$ by hand. Where does the minus sign go?</summary>

$B^\top B = \begin{pmatrix}4 & 0 \\ 0 & 1\end{pmatrix}$ is already diagonal, so $\mu_1 = 4$, $\mu_2 = 1$, $\sigma_1 = 2$, $\sigma_2 = 1$, and $\mathbf{v}_1 = (1, 0)$, $\mathbf{v}_2 = (0, 1)$, so $V = I$. Then $\mathbf{u}_1 = B\mathbf{v}_1 / 2 = (1, 0)$ and $\mathbf{u}_2 = B\mathbf{v}_2 / 1 = (0, -1)$:
$$B = \underbrace{\begin{pmatrix}1 & 0 \\ 0 & -1\end{pmatrix}}_{U} \underbrace{\begin{pmatrix}2 & 0 \\ 0 & 1\end{pmatrix}}_{\Sigma} \underbrace{\begin{pmatrix}1 & 0 \\ 0 & 1\end{pmatrix}}_{V^\top}.$$
The minus sign is a mirror flip, and it goes into $U$: the singular values are $2$ and $1$, never $-1$.

</details>

<details>
<summary>Exercise 4: The matrix $C = \begin{pmatrix}1 & 1 \\ 1 & 1\end{pmatrix}$ has two equal rows. Find its singular values, and say what it does to the unit circle.</summary>

$C^\top C = \begin{pmatrix}2 & 2 \\ 2 & 2\end{pmatrix}$, so $(2 - \mu)^2 - 4 = 0$ and $\mu = 4$ or $0$: $\sigma_1 = 2$, $\sigma_2 = 0$. Then $\mathbf{v}_1 = (0.7071, 0.7071)$ and $\mathbf{u}_1 = C\mathbf{v}_1 / 2 = (1.4142, 1.4142) / 2 = (0.7071, 0.7071)$, so $C = 2\,\mathbf{u}_1 \mathbf{v}_1^\top$ exactly. One non-zero singular value means rank 1: the unit circle collapses onto a segment of half-length $2$ along $\mathbf{u}_1$, and every input along $\mathbf{v}_2 = (-0.7071, 0.7071)$ is sent to zero. Counting non-zero singular values is how Exercise 2 bounds the rank at 513.

</details>

## 13. Sources

Standard linear algebra derived above; applied to image compression and variance structure in [Step 1](../step-1.html) and [PCA](pca.html).
