---
title: Vectors, Dot Product, Norms & Cosine
topic: maths
step_link: step-1.html
step_label: Step 1
one_line: Treating 32×32 images as 1,024-element vectors to measure length (norm), alignment (dot product), and brightness-free similarity (cosine).
prereqs: none
---

## 1. Why it matters here

Every $32 \times 32$ spectrum in `student_dataset.npz` can be flattened into a vector $\mathbf{x} \in \mathbb{R}^{1024}$. Our [Step 1](../step-1.html) near-duplicate audit, class-mean comparisons (`r = 0.958–0.996`), and 1-NN checks all rely on dot products, Euclidean norms, and cosine similarity (Pearson correlation is literally cosine similarity after subtracting the mean!).

## 2. Prerequisites

None — school algebra and basic trigonometry suffice.

## 3. Concrete example

Take two tiny 2-pixel "images": $\mathbf{u} = (3, 4)$ and $\mathbf{v} = (6, 8)$. Notice $\mathbf{v} = 2\mathbf{u}$ — it is the exact same pattern, just twice as bright. Their Euclidean distance is $\|\mathbf{v} - \mathbf{u}\|_2 = 5$, which makes them look far apart, yet their angle is $0^\circ$ so their cosine similarity is $+1.000$.

<figure>
<svg viewBox="0 0 600 185" role="img" aria-label="2-D vectors u=(3,4), v=(6,8) pointing in the same direction with cosine 1, and w=(-4,3) perpendicular with dot product 0">
  <line x1="60" y1="150" x2="310" y2="150" stroke="#8a94a6" stroke-width="1.3"/>
  <line x1="160" y1="168" x2="160" y2="18" stroke="#8a94a6" stroke-width="1.3"/>
  <!-- u=(3,4) scaled by 15 -> (+45, -60) -->
  <line x1="160" y1="150" x2="205" y2="90" stroke="#005ab5" stroke-width="3.2"/>
  <circle cx="205" cy="90" r="4" fill="#005ab5"/>
  <text x="212" y="96" font-size="12" font-weight="700" fill="#005ab5">u = (3, 4), ‖u‖ = 5</text>
  <!-- v=(6,8) -> (+90, -120) -->
  <line x1="160" y1="150" x2="250" y2="30" stroke="#005ab5" stroke-width="1.8" stroke-dasharray="5,3"/>
  <circle cx="250" cy="30" r="4" fill="#005ab5"/>
  <text x="258" y="34" font-size="12" font-weight="600" fill="#005ab5">v = (6, 8)</text>
  <text x="258" y="50" font-size="11" fill="#005ab5">cos(u, v) = 1</text>
  <!-- w=(-4,3) -> (-60, -45) -->
  <line x1="160" y1="150" x2="100" y2="105" stroke="#c8102e" stroke-width="2.8"/>
  <circle cx="100" cy="105" r="4" fill="#c8102e"/>
  <text x="20" y="95" font-size="12" font-weight="700" fill="#c8102e">w = (−4, 3)</text>
  <text x="20" y="112" font-size="11" fill="#4a5263">u · w = 0 (90°)</text>

  <rect x="355" y="24" width="232" height="134" rx="8" fill="#f8fafc" stroke="#d6dce6"/>
  <text x="370" y="48" font-weight="700" font-size="12.5" fill="#1b202b">Three measurements</text>
  <text x="370" y="74" font-size="11.5" fill="#005ab5">• Length: ‖u‖₂ = √(3² + 4²) = 5</text>
  <text x="370" y="98" font-size="11.5" fill="#1b202b">• Dot product: u · v = 3·6 + 4·8 = 50</text>
  <text x="370" y="122" font-size="11.5" fill="#1e6b43">• Cosine: 50 / (5 × 10) = 1.000</text>
  <text x="370" y="144" font-size="11.5" fill="#c8102e">• Orthogonal: u · w = −12 + 12 = 0</text>
</svg>
<figcaption>Same pattern at twice the brightness keeps cosine similarity at 1.0; perpendicular vectors have zero dot product.</figcaption>
</figure>

## 4. Schematic

Think of a dot product as a "projection meter": projecting $\mathbf{x}$ onto unit vector $\hat{\mathbf{y}} = \mathbf{y}/\|\mathbf{y}\|_2$ measures how much of $\mathbf{x}$ points along $\mathbf{y}$. Dividing by both lengths leaves only $\cos\theta \in [-1, 1]$.

<figure>
<svg viewBox="0 0 580 115" role="img" aria-label="Schematic showing raw vectors u and v normalized by their L2 norms to unit vectors whose dot product equals cosine theta">
  <rect x="12" y="18" width="150" height="74" rx="8" fill="#eef5fc" stroke="#005ab5" stroke-width="1.4"/>
  <text x="87" y="45" text-anchor="middle" font-weight="700" font-size="12" fill="#005ab5">Raw vectors x, y ∈ ℝᵈ</text>
  <text x="87" y="67" text-anchor="middle" font-size="11" fill="#4a5263">Brightness + direction</text>

  <line x1="162" y1="55" x2="206" y2="55" stroke="#4a5263" stroke-width="1.8"/>
  <polygon points="206,50 216,55 206,60" fill="#4a5263"/>
  <text x="188" y="45" text-anchor="middle" font-size="10.5" fill="#4a5263">÷ norms</text>

  <rect x="220" y="18" width="158" height="74" rx="8" fill="#fff6eb" stroke="#a85400" stroke-width="1.4"/>
  <text x="299" y="45" text-anchor="middle" font-weight="700" font-size="12" fill="#a85400">Unit vectors x̂, ŷ</text>
  <text x="299" y="67" text-anchor="middle" font-size="11" fill="#4a5263">‖x̂‖₂ = ‖ŷ‖₂ = 1</text>

  <line x1="378" y1="55" x2="416" y2="55" stroke="#1e6b43" stroke-width="1.8"/>
  <polygon points="416,50 426,55 416,60" fill="#1e6b43"/>

  <rect x="430" y="18" width="138" height="74" rx="8" fill="#eef7f1" stroke="#1e6b43" stroke-width="1.4"/>
  <text x="499" y="45" text-anchor="middle" font-weight="700" font-size="12" fill="#1e6b43">x̂ · ŷ = cos θ</text>
  <text x="499" y="67" text-anchor="middle" font-size="11" fill="#4a5263">Pure pattern alignment</text>
</svg>
</figure>

## 5. Formal definition

Let $\mathbf{x} = (x_1, \dots, x_d)^\top$ and $\mathbf{y} = (y_1, \dots, y_d)^\top$ be vectors in $\mathbb{R}^d$ (for our flattened images, $d = 1{,}024$).

- **Dot product (inner product):**
  $$\mathbf{x} \cdot \mathbf{y} = \mathbf{x}^\top \mathbf{y} = \sum_{j=1}^{d} x_j y_j.$$
- **$L_2$ (Euclidean) norm and $L_1$ norm:**
  $$\|\mathbf{x}\|_2 = \sqrt{\mathbf{x} \cdot \mathbf{x}} = \sqrt{\sum_{j=1}^{d} x_j^2}, \qquad \|\mathbf{x}\|_1 = \sum_{j=1}^{d} |x_j|.$$
- **Cosine similarity** (for non-zero $\mathbf{x}, \mathbf{y}$):
  $$\cos(\mathbf{x}, \mathbf{y}) = \frac{\mathbf{x} \cdot \mathbf{y}}{\|\mathbf{x}\|_2 \, \|\mathbf{y}\|_2} \in [-1, 1].$$
- **Orthogonality:** $\mathbf{x} \perp \mathbf{y}$ iff $\mathbf{x} \cdot \mathbf{y} = 0$.

## 6. Why $\mathbf{x} \cdot \mathbf{y} = \|\mathbf{x}\|_2 \|\mathbf{y}\|_2 \cos\theta$

1. Form the triangle with sides $\mathbf{x}$, $\mathbf{y}$, and $\mathbf{x} - \mathbf{y}$ inside the 2-D plane spanned by $\mathbf{x}$ and $\mathbf{y}$, with angle $\theta$ between $\mathbf{x}$ and $\mathbf{y}$.
2. By the school **law of cosines** in that 2-D plane:
   $$\|\mathbf{x} - \mathbf{y}\|_2^2 = \|\mathbf{x}\|_2^2 + \|\mathbf{y}\|_2^2 - 2\|\mathbf{x}\|_2 \|\mathbf{y}\|_2 \cos\theta.$$
3. Expand the left-hand side directly using dot-product distributivity:
   $$\|\mathbf{x} - \mathbf{y}\|_2^2 = (\mathbf{x} - \mathbf{y}) \cdot (\mathbf{x} - \mathbf{y}) = \|\mathbf{x}\|_2^2 + \|\mathbf{y}\|_2^2 - 2(\mathbf{x} \cdot \mathbf{y}).$$
4. Cancel $\|\mathbf{x}\|_2^2 + \|\mathbf{y}\|_2^2$ and divide by $-2$:
   $$\mathbf{x} \cdot \mathbf{y} = \|\mathbf{x}\|_2 \|\mathbf{y}\|_2 \cos\theta.$$
5. In that 2-D plane, $|\cos\theta| \le 1$ gives the geometric intuition behind the **Cauchy–Schwarz inequality** $|\mathbf{x} \cdot \mathbf{y}| \le \|\mathbf{x}\|_2 \|\mathbf{y}\|_2$ (for general $d > 3$, Cauchy–Schwarz is proved algebraically first — e.g. from $\|\mathbf{x} - t\mathbf{y}\|_2^2 \ge 0$ for all $t \in \mathbb{R}$ — and then used to define $\theta$).

<details>
<summary>Go deeper: why Pearson correlation equals centred cosine similarity</summary>

Let $\tilde{\mathbf{x}} = \mathbf{x} - \bar{x}\mathbf{1}$ and $\tilde{\mathbf{y}} = \mathbf{y} - \bar{y}\mathbf{1}$ be the mean-subtracted vectors (where $\bar{x} = \frac{1}{d}\sum_j x_j$). Then
$$r(\mathbf{x}, \mathbf{y}) = \frac{\sum_{j=1}^{d} (x_j - \bar{x})(y_j - \bar{y})}{\sqrt{\sum_{j=1}^{d}(x_j - \bar{x})^2}\sqrt{\sum_{j=1}^{d}(y_j - \bar{y})^2}} = \frac{\tilde{\mathbf{x}} \cdot \tilde{\mathbf{y}}}{\|\tilde{\mathbf{x}}\|_2 \, \|\tilde{\mathbf{y}}\|_2} = \cos(\tilde{\mathbf{x}}, \tilde{\mathbf{y}}).$$
In our [Step 1](../step-1.html) and [Step 2](../step-2.html) all-pairs 1-NN audit over $30{,}000$ images, normalising every mean-centred row to unit $L_2$ norm lets one matrix multiplication `Z @ Z.T` compute all $9 \times 10^8$ Pearson correlations in seconds.

</details>

## 7. Worked example (illustrative 4-pixel patches)

Consider two tiny 4-pixel spectra $\mathbf{x} = (1, 2, 3, 4)$ and $\mathbf{y} = (2, 4, 6, 8)$ (illustrative):

- $\mathbf{x} \cdot \mathbf{y} = 1(2) + 2(4) + 3(6) + 4(8) = 2 + 8 + 18 + 32 = 60$.
- $\|\mathbf{x}\|_2 = \sqrt{1 + 4 + 9 + 16} = \sqrt{30} \approx 5.4772$.
- $\|\mathbf{y}\|_2 = \sqrt{4 + 16 + 36 + 64} = \sqrt{120} = 2\sqrt{30} \approx 10.9545$.
- $\cos(\mathbf{x}, \mathbf{y}) = 60 / (\sqrt{30} \cdot 2\sqrt{30}) = 60 / 60 = 1.0000$.

Now shift $\mathbf{x}$ upward by $+10$ to $\mathbf{z} = (11, 12, 13, 14)$: since $\mathbf{x}\cdot\mathbf{z} = 130$ and $\|\mathbf{z}\|_2 = \sqrt{630}$, cosine drops slightly from $1.0000$ to $130 / (\sqrt{30}\cdot\sqrt{630}) = 0.9456$ because the constant offset rotates the vector, whereas **Pearson correlation** subtracts each mean first and stays at $1.0000$.

## 8. Runnable Python code

```python
import numpy as np

x = np.array([1.0, 2.0, 3.0, 4.0])
y = np.array([2.0, 4.0, 6.0, 8.0])
z = x + 10.0
cos = lambda a, b: float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b)))
pearson = lambda a, b: cos(a - a.mean(), b - b.mean())
print(f"cos(x,y)={cos(x,y):.4f}, cos(x,z)={cos(x,z):.4f}, r(x,z)={pearson(x,z):.4f}")
# cos(x,y)=1.0000, cos(x,z)=0.9456, r(x,z)=1.0000
```

## 9. Common misconceptions

- **"Cosine similarity ignores constant brightness shifts."** False! Cosine ignores *multiplicative* scaling ($\mathbf{y} = c\mathbf{x}$ for $c > 0$), not additive shifts ($\mathbf{z} = \mathbf{x} + b$). Subtracting the mean first (Pearson $r$) ignores both.
- **"Two vectors with cosine 0.96 are almost identical."** Not necessarily in high dimensions: our nine class-mean spectra have correlations $0.958\text{–}0.996$ simply because all spectra share a bright central peak!

## 10. Exercises

<details>
<summary>Exercise 1: Show that for unit vectors $\|\hat{\mathbf{x}}\|_2 = \|\hat{\mathbf{y}}\|_2 = 1$, squared Euclidean distance is an exact decreasing function of cosine similarity.</summary>

$$\|\hat{\mathbf{x}} - \hat{\mathbf{y}}\|_2^2 = \|\hat{\mathbf{x}}\|_2^2 + \|\hat{\mathbf{y}}\|_2^2 - 2(\hat{\mathbf{x}} \cdot \hat{\mathbf{y}}) = 2 - 2\cos(\hat{\mathbf{x}}, \hat{\mathbf{y}}).$$
Hence maximising Pearson $r$ across unit-centred rows is identical to minimising Euclidean distance.

</details>

<details>
<summary>Exercise 2: Find a non-zero vector orthogonal to $(2, -1, 3)$.</summary>

We need $2w_1 - w_2 + 3w_3 = 0$. Picking $w_1 = 1, w_3 = 0$ gives $w_2 = 2$, so $\mathbf{w} = (1, 2, 0)$ satisfies $(2, -1, 3) \cdot (1, 2, 0) = 2 - 2 + 0 = 0$.

</details>

## 11. Sources

Standard linear algebra derived directly above; see [Chollet & Watson (2025, ch. 2)](../references.html#ref-chollet2025) for tensor/vector representations in deep learning.
