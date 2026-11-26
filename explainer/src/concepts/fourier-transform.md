---
title: Fourier Transform (1-D & 2-D DFT, Symmetry & 514 Pixels)
topic: signals
step_link: step-1.html
step_label: Step 1
one_line: Decomposing signals and 32×32 images into spatial frequencies, proving conjugate symmetry, and counting exactly 514 independent pixels.
prereqs: vectors-dot-product-cosine
---

## 1. Why it matters here

Our biggest discovery in [Step 1](../step-1.html) is that every single image in `student_dataset.npz` has exact point symmetry about pixel `(16, 16)` (correlation `1.0000`, max difference `2.38e-15`) and constant peak `1.0` at `(16, 16)` — matching centred **2-D Fourier magnitude spectra** ([Gonzalez & Woods, 2018, ch. 4](../references.html#ref-gonzalez2018)). That fact explains why $180^\circ$ point reflection about `(16, 16)` is a no-op, why shifts and flips are unsafe, and why only **514 of 1,024 pixels** carry independent information.

## 2. Prerequisites

[Vectors, Dot Product, Norms & Cosine](vectors-dot-product-cosine.html).

## 3. Concrete example

Every image in our dataset looks like a glowing centre surrounded by symmetric streaks and rings. Think of a 1-D sound wave split into pure musical notes by an equaliser; the 2-D Discrete Fourier Transform (DFT) splits an image into 2-D stripe waves of every spatial frequency (distance from centre: farther out means higher frequency, i.e., thinner stripes) and orientation (angle).

<figure>
<img src="../../artifacts/figures/eda_class_means.png" alt="Average 32 by 32 spectrum image for each of the nine classes showing bright centre pixel (16, 16) and symmetric streaks">
<figcaption>Mean spectrum of each of the nine classes (`a`–`h`, `k`): bright zero-frequency peak at `(16, 16)` and symmetric streak patterns.</figcaption>
</figure>

## 4. Schematic

On an even $N \times N$ grid ($N = 32$), `fftshift` moves the zero-frequency origin $(0, 0)$ to pixel $(N/2, N/2) = (16, 16)$. Every pixel $(i, j)$ mirrors through $(16, 16)$ modulo $32$ onto $((32 - i)\bmod 32,\; (32 - j)\bmod 32)$.

<figure>
<svg viewBox="0 0 600 180" role="img" aria-label="32 by 32 fftshift grid showing 4 self-paired fixed pixels at (0,0), (0,16), (16,0), (16,16) and 510 mirrored pairs totalling 514 independent pixels">
  <rect x="24" y="16" width="144" height="144" fill="#fafbfd" stroke="#4a5568" stroke-width="1.4"/>
  <!-- Shaded 514 independent region: rows 1..15 + half of row 0 and row 16 -->
  <rect x="24" y="21" width="144" height="67" fill="#e3effc"/>
  <rect x="24" y="16" width="76" height="5" fill="#9bc0e6"/>
  <rect x="24" y="88" width="76" height="5" fill="#9bc0e6"/>
  <!-- Crosshairs at (16,16) -->
  <line x1="24" y1="90" x2="168" y2="90" stroke="#8a94a6" stroke-dasharray="3,2"/>
  <line x1="96" y1="16" x2="96" y2="160" stroke="#8a94a6" stroke-dasharray="3,2"/>
  <!-- 4 fixed points -->
  <circle cx="26" cy="18" r="4" fill="#c8102e"/>
  <circle cx="96" cy="18" r="4" fill="#c8102e"/>
  <circle cx="26" cy="90" r="4" fill="#c8102e"/>
  <circle cx="96" cy="90" r="5" fill="#c8102e"/>
  <!-- Example pair -->
  <circle cx="62" cy="52" r="4" fill="#1e6b43"/>
  <circle cx="130" cy="128" r="4" fill="#1e6b43"/>
  <line x1="62" y1="52" x2="130" y2="128" stroke="#1e6b43" stroke-dasharray="3,2" stroke-width="1.4"/>

  <rect x="196" y="16" width="388" height="144" rx="8" fill="#f8fafc" stroke="#d6dce6"/>
  <text x="214" y="42" font-weight="700" font-size="13" fill="#005ab5">Exact 32 × 32 pixel count (why 514?)</text>
  <text x="214" y="68" font-size="12" fill="#c8102e">• 4 self-paired fixed points: (0,0), (0,16), (16,0), (16,16)</text>
  <text x="214" y="92" font-size="12" fill="#1e6b43">• Remaining 1,024 − 4 = 1,020 pixels form 510 identical pairs</text>
  <text x="214" y="116" font-size="12" font-weight="700" fill="#1b202b">• Independent pixels = 4 + 510 = 514 (shaded blue)</text>
  <text x="214" y="140" font-size="11.5" fill="#4a5263">Row breakdown: 15 full rows (480) + 17 in row 0 + 17 in row 16 = 514</text>
</svg>
<figcaption>Exact geometry of `fftshift` conjugate symmetry on a $32 \times 32$ spectrum.</figcaption>
</figure>

## 5. Formal definition

- **1-D DFT** of $N$ real samples $x[0], \dots, x[N-1]$ (at frequency index $k \in \{0, \dots, N-1\}$, with $i = \sqrt{-1}$):
  $$X[k] = \sum_{n=0}^{N-1} x[n]\,e^{-i 2\pi k n / N}, \qquad |X[k]| = \sqrt{\operatorname{Re}(X[k])^2 + \operatorname{Im}(X[k])^2}.$$
- **2-D DFT** of an $N \times N$ real image $I[r, c]$ (at spatial frequencies $u, v \in \{0, \dots, N-1\}$):
  $$F[u, v] = \sum_{r=0}^{N-1} \sum_{c=0}^{N-1} I[r, c]\,e^{-i 2\pi (u r + v c)/N}.$$
- **Magnitude spectrum & `fftshift`:** The displayed image is $|F[u, v]|$ (often log-compressed and scaled to $[0, 1]$), circularly shifted by $(N/2, N/2)$ so frequency $(0, 0)$ lands at index $(16, 16)$ on $N = 32$.

## 6. Proof of conjugate symmetry & the 514 independent pixels

1. **Take the complex conjugate $\overline{F[u, v]}$** of the 2-D DFT for a **real** image ($\overline{I[r, c]} = I[r, c]$):
   $$\overline{F[u, v]} = \sum_{r=0}^{N-1}\sum_{c=0}^{N-1} I[r, c]\,e^{+i 2\pi (ur + vc)/N}.$$
2. **Rewrite the sign using periodicity** $e^{+i 2\pi (ur+vc)/N} = e^{-i 2\pi ((N-u)r + (N-v)c)/N}$ (since $e^{-i 2\pi (r+c)} = 1$ for integers $r, c$):
   $$\overline{F[u, v]} = F\!\left[(-u)\bmod N,\; (-v)\bmod N\right].$$
3. **Take magnitudes** (a complex number and its conjugate have equal magnitude $|\overline{z}| = |z|$):
   $$|F[u, v]| = \left|F\!\left[(-u)\bmod N,\; (-v)\bmod N\right]\right|.$$
4. **Apply `fftshift`** ($i = (u + N/2)\bmod N$, $j = (v + N/2)\bmod N$): for even $N = 32$, the shifted partner of $(i, j)$ is
   $$\bigl((32 - i)\bmod 32,\; (32 - j)\bmod 32\bigr).$$
5. **Count fixed points** where $(i, j) = ((32 - i)\bmod 32, (32 - j)\bmod 32)$: we need $2i \equiv 0 \pmod{32}$ and $2j \equiv 0 \pmod{32}$, so $i \in \{0, 16\}$ and $j \in \{0, 16\}$ — exactly **$2 \times 2 = 4$ fixed points**!
6. **Count independent pixels:** The other $1{,}024 - 4 = 1{,}020$ pixels pair up into $1{,}020 / 2 = 510$ twin pairs, leaving $4 + 510 = \mathbf{514}$ independent pixels!

<details>
<summary>Go deeper: why a plain $180^\circ$ rotation fails the test on even $N = 32$</summary>

Plain array reversal `X[::-1, ::-1]` maps $(i, j) \mapsto (31 - i, 31 - j)$, pivoting around the half-integer midpoint $(15.5, 15.5)$. That maps zero frequency $(16, 16)$ to $(15, 15)$ — off by 1 pixel in both row and column! That is why in `01_eda.ipynb`, plain $180^\circ$ rotation scored median $r = 0.7497$ while exact $(16, 16)$ point reflection scored $r = 1.0000$ across all 30,000 images.

</details>

## 7. Worked example (Project 1 verification)

On all $30{,}000$ images in `notebooks/01_eda.ipynb` Cell 16:
- Point reflection `((32 - i) % 32, (32 - j) % 32)`: min/median/max correlation = **`1.0000`**, max absolute pixel difference = **`2.38 × 10⁻¹⁵`**.
- Plain $180^\circ$ rotation `(31 - i, 31 - j)`: median correlation = **`0.7497`** (`0.3939–0.9663`).
- Left–right / up–down mirror about row/col 16: median correlation = **`0.7364`** (`0.1529–1.0000`).
- Because pixel `(16, 16)` equals `1.0` in all 30,000 images, `514` pixels are symmetry-unique and `513` actually vary.

## 8. Try it: Small 1-D DFT Explorer ($N = 8$)

<section class="widget-card" data-widget="dft-1d">
  <div class="widget-head">
    <h3>Interactive 1-D DFT Symmetry Explorer (N = 8)</h3>
    <button type="button" class="btn-reset">Reset</button>
  </div>
  <p class="predict-prompt"><b>Predict:</b> Drag <em>any</em> of the 8 real signal sliders below into an ugly random shape. Can you EVER make bar <code>k = 1</code> differ from bar <code>k = 7</code>?</p>
  <div class="widget-controls">
    <button type="button" class="btn" data-dft-preset="1,1,1,1,1,1,1,1">Constant (DC only)</button>
    <button type="button" class="btn" data-dft-preset="1,0.7,0,-0.7,-1,-0.7,0,0.7">Cosine k=1</button>
    <button type="button" class="btn" data-dft-preset="1,0,-1,0,1,0,-1,0">Cosine k=2</button>
    <button type="button" class="btn" data-dft-preset="1,0,0,0,0,0,0,0">Single spike</button>
  </div>
  <div class="widget-controls">
    <label style="font-size:.8rem">n=0 <input type="range" min="-1" max="1" step="0.1" value="1" data-dft-i="0" style="width:74px"></label>
    <label style="font-size:.8rem">n=1 <input type="range" min="-1" max="1" step="0.1" value="0.7" data-dft-i="1" style="width:74px"></label>
    <label style="font-size:.8rem">n=2 <input type="range" min="-1" max="1" step="0.1" value="0" data-dft-i="2" style="width:74px"></label>
    <label style="font-size:.8rem">n=3 <input type="range" min="-1" max="1" step="0.1" value="-0.7" data-dft-i="3" style="width:74px"></label>
    <label style="font-size:.8rem">n=4 <input type="range" min="-1" max="1" step="0.1" value="-1" data-dft-i="4" style="width:74px"></label>
    <label style="font-size:.8rem">n=5 <input type="range" min="-1" max="1" step="0.1" value="-0.7" data-dft-i="5" style="width:74px"></label>
    <label style="font-size:.8rem">n=6 <input type="range" min="-1" max="1" step="0.1" value="0" data-dft-i="6" style="width:74px"></label>
    <label style="font-size:.8rem">n=7 <input type="range" min="-1" max="1" step="0.1" value="0.7" data-dft-i="7" style="width:74px"></label>
  </div>
  <canvas class="widget-canvas" width="820" height="225" role="img" aria-label="Left: 8 real signal samples. Right: 8 DFT magnitude bars with mirrored conjugate pairs coloured identically"></canvas>
  <div class="widget-readout" aria-live="polite"></div>
  <p class="takeaway"><b>Takeaway:</b> For every real signal, $|X[k]| = |X[N - k]|$ holds identically as a mathematical theorem — in 2-D on $32 \times 32$, that cuts 1,024 pixels to 514 independent values.</p>
</section>

## 9. Runnable Python code

```python
import numpy as np

rng = np.random.default_rng(3007)
img = rng.random((32, 32))
mag = np.abs(np.fft.fftshift(np.fft.fft2(img)))
idx = (32 - np.arange(32)) % 32
sym_diff = np.max(np.abs(mag - mag[np.ix_(idx, idx)]))
pairs = {min((i, j), ((32 - i) % 32, (32 - j) % 32)) for i in range(32) for j in range(32)}
print(f"Max symmetry diff={sym_diff:.2e}, independent pixels={len(pairs)}")
# Max symmetry diff ~1e-14 (platform-dependent, e.g. 7.11e-15), independent pixels=514
```

## 10. Common misconceptions

- **"We can reconstruct the original photo from our 32×32 magnitude spectra."** No — a Fourier transform has both *magnitude* $|F|$ and *phase* $\angle F$; without phase, the inverse FFT cannot recover the original spatial picture.
- **"Half of 1,024 is 512 independent pixels."** Careful! On an even grid ($N = 32$), the 4 Nyquist/DC fixed points are their own partners, giving $4 + (1{,}024 - 4)/2 = \mathbf{514}$, not 512!

## 11. Exercises

<details>
<summary>Exercise 1: How many independent pixels does a centred Fourier magnitude spectrum have on an $N \times N$ grid when $N = 8$ (even) vs $N = 9$ (odd)?</summary>

- Even $N = 8$: 4 fixed points ($i, j \in \{0, 4\}$) $\implies 4 + (64 - 4)/2 = 34$ (in general $N^2/2 + 2$).
- Odd $N = 9$: only 1 fixed point $(0, 0)$ $\implies 1 + (81 - 1)/2 = 41$ (in general $(N^2 + 1)/2$).

</details>

<details>
<summary>Exercise 2: Why is `keras.layers.RandomRotation` slightly misaligned on our 32×32 spectra?</summary>

Because it rotates around the geometric centre $(15.5, 15.5)$, whereas our zero-frequency peak sits at $(16, 16)$ — shifting the peak off-centre!

</details>

## 12. Sources

[Gonzalez & Woods (2018, ch. 4)](../references.html#ref-gonzalez2018) · [Shorten & Khoshgoftaar (2019)](../references.html#ref-shorten2019).
