---
title: Vectors, Dot Product, Norms & Cosine
topic: maths
step_link: step-1.html
step_label: Step 1
one_line: Treating 32×32 images as 1,024-element vectors to measure length (norm), alignment (dot product), and brightness-free similarity (cosine).
prereqs: none
plain: A vector is a list of numbers, such as the pixels of an image, pictured as an arrow in space. The dot product and the cosine measure how much two arrows point the same way, which is how the project compares images and how every network layer combines its inputs.
---

## 1. Why it matters here

Every $32 \times 32$ spectrum in `student_dataset.npz` can be flattened into a vector $\mathbf{x} \in \mathbb{R}^{1024}$. Our [Step 1](../step-1.html) near-duplicate audit, class-mean comparisons (`r = 0.958–0.996`), and 1-NN checks all rely on dot products, Euclidean norms, and cosine similarity (Pearson correlation is literally cosine similarity after subtracting the mean!).

## 2. Prerequisites

None — school algebra and basic trigonometry suffice.

## 3. Concrete example

Take two tiny 2-pixel "images": $\mathbf{u} = (3, 4)$ and $\mathbf{v} = (6, 8)$. Notice $\mathbf{v} = 2\mathbf{u}$ — it is the exact same pattern, just twice as bright. Their Euclidean distance is $\|\mathbf{v} - \mathbf{u}\|_2 = 5$, which makes them look far apart, yet their angle is $0^\circ$ so their cosine similarity is $+1.000$.

<figure>
<svg viewBox="0 0 600 236" role="img" aria-label="On a unit grid, u = (3, 4) and v = (6, 8) point the same way: their tips are 5 units apart, yet the angle between them is 0 degrees and cos(u, v) = 1. w = (−4, 3) meets u at a right angle, so u · w = 0.">
<defs><pattern id="vd1-grid" x="40" y="34" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M18,0 L0,0 L0,18" fill="none" stroke="#e6eaf0"/></pattern><marker id="vd1-b" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#005ab5"/></marker><marker id="vd1-o" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#a85400"/></marker><marker id="vd1-k" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#1b202b"/></marker></defs>
<rect x="40" y="34" width="216" height="180" fill="url(#vd1-grid)" stroke="#e6eaf0"/>
<line x1="40" y1="196" x2="256" y2="196" stroke="#8a94a6" stroke-width="1.2"/>
<line x1="130" y1="214" x2="130" y2="34" stroke="#8a94a6" stroke-width="1.2"/>
<text x="58" y="209" font-size="11" fill="#4a5263" text-anchor="middle">−4</text>
<text x="94" y="209" font-size="11" fill="#4a5263" text-anchor="middle">−2</text>
<text x="166" y="209" font-size="11" fill="#4a5263" text-anchor="middle">2</text>
<text x="202" y="209" font-size="11" fill="#4a5263" text-anchor="middle">4</text>
<text x="238" y="209" font-size="11" fill="#4a5263" text-anchor="middle">6</text>
<text x="125" y="164" font-size="11" fill="#4a5263" text-anchor="end">2</text>
<text x="125" y="128" font-size="11" fill="#4a5263" text-anchor="end">4</text>
<text x="125" y="92" font-size="11" fill="#4a5263" text-anchor="end">6</text>
<text x="125" y="56" font-size="11" fill="#4a5263" text-anchor="end">8</text>
<line x1="130" y1="196" x2="238" y2="52" stroke="#005ab5" stroke-width="2" stroke-dasharray="6,4" marker-end="url(#vd1-b)"/>
<line x1="130" y1="196" x2="184" y2="124" stroke="#005ab5" stroke-width="3.4" marker-end="url(#vd1-b)"/>
<line x1="130" y1="196" x2="58" y2="142" stroke="#a85400" stroke-width="3" marker-end="url(#vd1-o)"/>
<path d="M135.4,188.8 L128.2,183.4 L122.8,190.6" fill="none" stroke="#1b202b" stroke-width="1.2"/>
<line x1="194.4" y1="131.8" x2="248.4" y2="59.8" stroke="#1b202b" stroke-width="1.3" marker-start="url(#vd1-k)" marker-end="url(#vd1-k)"/>
<line x1="187.2" y1="126.4" x2="197.6" y2="134.2" stroke="#1b202b" stroke-width="0.8"/>
<line x1="241.2" y1="54.4" x2="251.6" y2="62.2" stroke="#1b202b" stroke-width="0.8"/>
<text x="229.4" y="103.8" font-size="11.5" fill="#1b202b" paint-order="stroke" stroke="#fff" stroke-width="3" stroke-linejoin="round">‖<tspan font-weight="700">v</tspan> − <tspan font-weight="700">u</tspan>‖<tspan baseline-shift="sub" font-size="75%">2</tspan> = 5</text>
<text x="232" y="45" font-size="12" fill="#005ab5" text-anchor="end" paint-order="stroke" stroke="#fff" stroke-width="3" stroke-linejoin="round"><tspan font-weight="700">v</tspan> = (6, 8) = 2<tspan font-weight="700">u</tspan></text>
<text x="171" y="162" font-size="12" fill="#005ab5" paint-order="stroke" stroke="#fff" stroke-width="3" stroke-linejoin="round"><tspan font-weight="700">u</tspan> = (3, 4)</text>
<text x="171" y="177" font-size="11" fill="#005ab5" paint-order="stroke" stroke="#fff" stroke-width="3" stroke-linejoin="round">angle(<tspan font-weight="700">u</tspan>, <tspan font-weight="700">v</tspan>) = 0°</text>
<text x="40" y="120" font-size="12" fill="#a85400" paint-order="stroke" stroke="#fff" stroke-width="3" stroke-linejoin="round"><tspan font-weight="700">w</tspan> = (−4, 3)</text>
<text x="114" y="170" font-size="11" fill="#1b202b" text-anchor="end" paint-order="stroke" stroke="#fff" stroke-width="3" stroke-linejoin="round">90°</text>
<rect x="316" y="20" width="272" height="196" rx="8" fill="#f8fafc" stroke="#d6dce6"/>
<text x="330" y="44" font-size="12.5" fill="#1b202b" font-weight="700">Five measurements</text>
<text x="330" y="72" font-size="11" fill="#4a5263" font-weight="700">Length</text>
<text x="330" y="87" font-size="11.5" fill="#005ab5">‖<tspan font-weight="700">u</tspan>‖<tspan baseline-shift="sub" font-size="75%">2</tspan> = √(3² + 4²) = 5,  ‖<tspan font-weight="700">v</tspan>‖<tspan baseline-shift="sub" font-size="75%">2</tspan> = 10</text>
<text x="330" y="102" font-size="11" fill="#4a5263" font-weight="700">Distance</text>
<text x="330" y="117" font-size="11.5" fill="#1b202b">‖<tspan font-weight="700">v</tspan> − <tspan font-weight="700">u</tspan>‖<tspan baseline-shift="sub" font-size="75%">2</tspan> = ‖(3, 4)‖<tspan baseline-shift="sub" font-size="75%">2</tspan> = 5: far apart</text>
<text x="330" y="132" font-size="11" fill="#4a5263" font-weight="700">Dot product</text>
<text x="330" y="147" font-size="11.5" fill="#1b202b"><tspan font-weight="700">u</tspan> · <tspan font-weight="700">v</tspan> = 3·6 + 4·8 = 50</text>
<text x="330" y="162" font-size="11" fill="#4a5263" font-weight="700">Cosine</text>
<text x="330" y="177" font-size="11.5" fill="#1e6b43">50 / (5 × 10) = 1.000: same direction</text>
<text x="330" y="192" font-size="11" fill="#4a5263" font-weight="700">Orthogonal</text>
<text x="330" y="207" font-size="11.5" fill="#a85400"><tspan font-weight="700">u</tspan> · <tspan font-weight="700">w</tspan> = 3·(−4) + 4·3 = 0</text>
</svg>
<figcaption>Same pattern at twice the brightness: the tips are $5$ apart, yet the angle is $0^\circ$ and cosine similarity stays $1.000$. Perpendicular vectors have zero dot product.</figcaption>
</figure>

## 4. Schematic

Think of a dot product as a "projection meter": projecting $\mathbf{x}$ onto unit vector $\hat{\mathbf{y}} = \mathbf{y}/\|\mathbf{y}\|_2$ measures how much of $\mathbf{x}$ points along $\mathbf{y}$. Dividing by both lengths leaves only $\cos\theta \in [-1, 1]$.

<figure>
<svg viewBox="0 0 600 236" role="img" aria-label="Left: x = (1, 3) and y = (4, 2) at 45 degrees; dropping a perpendicular from x onto the line of y leaves a shadow of length x · ŷ = 10 / √20 ≈ 2.236. Right: after dividing each vector by its length, both tips sit on the unit circle and the shadow of x̂ on ŷ has length cos θ = 0.7071.">
<defs><marker id="vd2-b" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#005ab5"/></marker><marker id="vd2-o" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#a85400"/></marker><marker id="vd2-k" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#4a5263"/></marker></defs>
<text x="16" y="22" font-size="12" fill="#1b202b" font-weight="700">Raw vectors: length and direction</text>
<line x1="30" y1="192" x2="236" y2="192" stroke="#8a94a6" stroke-width="1"/>
<line x1="40" y1="202" x2="40" y2="40" stroke="#8a94a6" stroke-width="1"/>
<line x1="40" y1="192" x2="216.8" y2="103.6" stroke="#a85400" stroke-width="1" stroke-dasharray="3,3"/>
<line x1="40" y1="192" x2="108" y2="158" stroke="#1e6b43" stroke-width="6" stroke-opacity="0.55" stroke-linecap="round"/>
<line x1="40" y1="192" x2="176" y2="124" stroke="#a85400" stroke-width="2.8" marker-end="url(#vd2-o)"/>
<line x1="40" y1="192" x2="74" y2="90" stroke="#005ab5" stroke-width="2.8" marker-end="url(#vd2-b)"/>
<line x1="74" y1="90" x2="108" y2="158" stroke="#1b202b" stroke-width="1.1" stroke-dasharray="4,3"/>
<path d="M101.7,161.1 L98.6,154.9 L104.9,151.7" fill="none" stroke="#1b202b" stroke-width="1"/>
<path d="M63.3,180.4 A26,26 0 0 0 48.2,167.3" fill="none" stroke="#1b202b" stroke-width="1"/>
<text x="60.3" y="168.8" font-size="11.5" fill="#1b202b" paint-order="stroke" stroke="#fff" stroke-width="3" stroke-linejoin="round"><tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">θ</tspan></text>
<text x="82" y="86" font-size="12" fill="#005ab5" paint-order="stroke" stroke="#fff" stroke-width="3" stroke-linejoin="round"><tspan font-weight="700">x</tspan> = (1, 3)</text>
<text x="82" y="101" font-size="11" fill="#005ab5" paint-order="stroke" stroke="#fff" stroke-width="3" stroke-linejoin="round">‖<tspan font-weight="700">x</tspan>‖<tspan baseline-shift="sub" font-size="75%">2</tspan> = √10 ≈ 3.162</text>
<text x="166" y="150" font-size="12" fill="#a85400" paint-order="stroke" stroke="#fff" stroke-width="3" stroke-linejoin="round"><tspan font-weight="700">y</tspan> = (4, 2)</text>
<text x="166" y="165" font-size="11" fill="#a85400" paint-order="stroke" stroke="#fff" stroke-width="3" stroke-linejoin="round">‖<tspan font-weight="700">y</tspan>‖<tspan baseline-shift="sub" font-size="75%">2</tspan> = √20 ≈ 4.472</text>
<text x="16" y="214" font-size="11.5" fill="#1e6b43" font-weight="700">shadow of <tspan font-weight="700">x</tspan> on <tspan font-weight="700">y</tspan>: <tspan font-weight="700">x</tspan> · <tspan font-weight="700">ŷ</tspan> = 10 / √20 ≈ 2.236</text>
<text x="16" y="230" font-size="11" fill="#1e6b43">= ‖<tspan font-weight="700">x</tspan>‖<tspan baseline-shift="sub" font-size="75%">2</tspan> cos <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">θ</tspan> = 3.162 × 0.7071, with <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">θ</tspan> = 45°</text>
<line x1="262" y1="92" x2="312" y2="92" stroke="#4a5263" stroke-width="1.6" marker-end="url(#vd2-k)"/>
<text x="287" y="80" font-size="11" fill="#4a5263" text-anchor="middle">÷ ‖<tspan font-weight="700">x</tspan>‖<tspan baseline-shift="sub" font-size="75%">2</tspan></text>
<text x="287" y="110" font-size="11" fill="#4a5263" text-anchor="middle">÷ ‖<tspan font-weight="700">y</tspan>‖<tspan baseline-shift="sub" font-size="75%">2</tspan></text>
<text x="330" y="22" font-size="12" fill="#1b202b" font-weight="700">Unit vectors: direction only</text>
<line x1="336" y1="192" x2="480" y2="192" stroke="#8a94a6" stroke-width="1"/>
<line x1="344" y1="200" x2="344" y2="62" stroke="#8a94a6" stroke-width="1"/>
<path d="M460,192 A116,116 0 0 0 344,76" fill="none" stroke="#8a94a6" stroke-width="1.2" stroke-dasharray="4,3"/>
<text x="450.9" y="108" font-size="11" fill="#4a5263" paint-order="stroke" stroke="#fff" stroke-width="3" stroke-linejoin="round">unit circle</text>
<line x1="344" y1="192" x2="417.4" y2="155.3" stroke="#1e6b43" stroke-width="6" stroke-opacity="0.55" stroke-linecap="round"/>
<line x1="344" y1="192" x2="447.8" y2="140.1" stroke="#a85400" stroke-width="2.8" marker-end="url(#vd2-o)"/>
<line x1="344" y1="192" x2="380.7" y2="82" stroke="#005ab5" stroke-width="2.8" marker-end="url(#vd2-b)"/>
<line x1="380.7" y1="82" x2="417.4" y2="155.3" stroke="#1b202b" stroke-width="1.1" stroke-dasharray="4,3"/>
<path d="M411.1,158.4 L408,152.2 L414.2,149.1" fill="none" stroke="#1b202b" stroke-width="1"/>
<path d="M367.3,180.4 A26,26 0 0 0 352.2,167.3" fill="none" stroke="#1b202b" stroke-width="1"/>
<text x="374" y="167" font-size="11.5" fill="#1b202b" paint-order="stroke" stroke="#fff" stroke-width="3" stroke-linejoin="round"><tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">θ</tspan></text>
<text x="388.7" y="84" font-size="11.5" fill="#005ab5" paint-order="stroke" stroke="#fff" stroke-width="3" stroke-linejoin="round"><tspan font-weight="700">x̂</tspan> = (0.316, 0.949)</text>
<text x="457.8" y="142.1" font-size="11.5" fill="#a85400" paint-order="stroke" stroke="#fff" stroke-width="3" stroke-linejoin="round"><tspan font-weight="700">ŷ</tspan> = (0.894, 0.447)</text>
<text x="330" y="214" font-size="11.5" fill="#1e6b43" font-weight="700">shadow: <tspan font-weight="700">x̂</tspan> · <tspan font-weight="700">ŷ</tspan> = cos <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">θ</tspan> = 0.7071</text>
<text x="330" y="230" font-size="11" fill="#1e6b43">= (1·4 + 3·2) / (√10 · √20) = 10 / √200</text>
</svg>
<figcaption>Projecting $\mathbf{x}$ onto the line of $\mathbf{y}$ leaves a shadow $\mathbf{x} \cdot \hat{\mathbf{y}} = \|\mathbf{x}\|_2 \cos\theta$. Dividing both vectors by their lengths puts both tips on the unit circle, where the shadow is $\cos\theta$ itself.</figcaption>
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

## 6. Why $\mathbf{x} \cdot \mathbf{y} = \|\mathbf{x}\|_2 \|\mathbf{y}\|_2 \cos\theta$ {toc="Why the cosine formula holds"}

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

<p class="code-what"><strong>What this code shows:</strong> cosine similarity ignores scaling a vector but not adding a constant to it, while Pearson correlation ignores both.</p>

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
