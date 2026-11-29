---
title: Fourier Transform (1-D & 2-D DFT, Symmetry & 514 Pixels)
topic: signals
step_link: step-1.html
step_label: Step 1
one_line: Decomposing signals and 32×32 images into spatial frequencies, proving conjugate symmetry, and counting exactly 514 independent pixels.
prereqs: vectors-dot-product-cosine
plain: The Fourier transform describes a signal or an image as a sum of waves of different frequencies, much as an equaliser splits music into bass and treble. The project's images are pictures of such frequency content, which is why each one is symmetric about its centre.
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
<svg viewBox="0 0 600 286" role="img" aria-label="The 32 by 32 fftshift grid. Pixel (i, j) pairs with ((32 − i) mod 32, (32 − j) mod 32) through the centre of pixel (16, 16): (6, 10) pairs with (26, 22), and (0, 5) reflects to row 32, which wraps to (0, 27). Four pixels are their own partners. Shaded: one pixel from every pair plus the four, 514 in all.">
<defs><pattern id="fd1-grid" x="44" y="34" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M7,0 L0,0 L0,7" fill="none" stroke="#d3dae4" stroke-width="0.6"/></pattern><marker id="fd1-b" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#005ab5"/></marker></defs>
<rect x="44" y="34" width="224" height="224" fill="#fafbfd"/>
<rect x="44" y="41" width="224" height="105" fill="#cfe2f6"/>
<rect x="44" y="34" width="119" height="7" fill="#cfe2f6"/>
<rect x="44" y="146" width="119" height="7" fill="#cfe2f6"/>
<rect x="44" y="34" width="224" height="224" fill="url(#fd1-grid)" stroke="#4a5568" stroke-width="1.2"/>
<rect x="233" y="259" width="7" height="7" fill="none" stroke="#005ab5" stroke-width="1" stroke-dasharray="2,1.5"/>
<line x1="117.5" y1="79.5" x2="201.5" y2="219.5" stroke="#1e6b43" stroke-width="1.4" stroke-dasharray="3,2"/>
<rect x="114" y="76" width="7" height="7" fill="#1e6b43"/>
<rect x="198" y="216" width="7" height="7" fill="#1e6b43"/>
<line x1="82.5" y1="37.5" x2="236.5" y2="261.5" stroke="#005ab5" stroke-width="1.2" stroke-dasharray="3,2"/>
<path d="M240.5,261.5 L282,261.5 L282,37.5 L242.5,37.5" fill="none" stroke="#005ab5" stroke-width="1.2" marker-end="url(#fd1-b)"/>
<rect x="79" y="34" width="7" height="7" fill="#005ab5"/>
<rect x="233" y="34" width="7" height="7" fill="#005ab5"/>
<rect x="44" y="34" width="7" height="7" fill="#1b202b"/>
<rect x="156" y="34" width="7" height="7" fill="#1b202b"/>
<rect x="44" y="146" width="7" height="7" fill="#1b202b"/>
<rect x="156" y="146" width="7" height="7" fill="#1b202b"/>
<circle cx="159.5" cy="149.5" r="7" fill="none" stroke="#1b202b" stroke-width="1.2"/>
<text x="47.5" y="28" font-size="11" fill="#4a5263" text-anchor="middle">0</text>
<text x="159.5" y="28" font-size="11" fill="#4a5263" text-anchor="middle">16</text>
<text x="264.5" y="28" font-size="11" fill="#4a5263" text-anchor="middle">31</text>
<text x="38" y="41.5" font-size="11" fill="#4a5263" text-anchor="end">0</text>
<text x="38" y="153.5" font-size="11" fill="#4a5263" text-anchor="end">16</text>
<text x="38" y="258.5" font-size="11" fill="#4a5263" text-anchor="end">31</text>
<text x="44" y="14" font-size="11" fill="#4a5263">column <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">j</tspan> →</text>
<text x="14" y="104" font-size="11" fill="#4a5263" transform="rotate(-90 14 104)">row <tspan font-style="italic" font-family="STIX Two Math, Georgia, serif">i</tspan> ↓</text>
<text x="230.5" y="278" font-size="11" fill="#005ab5" font-weight="700" text-anchor="end">row 32 ≡ row 0</text>
<text x="168.5" y="163.5" font-size="11" fill="#1b202b" font-weight="700" paint-order="stroke" stroke="#fff" stroke-width="3" stroke-linejoin="round">(16, 16)</text>
<text x="123.5" y="74.5" font-size="11" fill="#1e6b43" font-weight="700" paint-order="stroke" stroke="#fff" stroke-width="3" stroke-linejoin="round">(6, 10)</text>
<text x="195.5" y="233.5" font-size="11" fill="#1e6b43" font-weight="700" text-anchor="end" paint-order="stroke" stroke="#fff" stroke-width="3" stroke-linejoin="round">(26, 22)</text>
<text x="318" y="30" font-size="12.5" fill="#1b202b" font-weight="700">Why 514 of 1,024 pixels?</text>
<rect x="318" y="47" width="10" height="10" fill="#1b202b"/>
<text x="336" y="56" font-size="11" fill="#1b202b">4 pixels are their own partner:</text>
<text x="336" y="71" font-size="11" fill="#4a5263">(0, 0), (0, 16), (16, 0), (16, 16)</text>
<rect x="318" y="91" width="10" height="10" fill="#1e6b43"/>
<text x="336" y="100" font-size="11" fill="#1b202b">(<tspan font-style="italic">i</tspan>, <tspan font-style="italic">j</tspan>) ↔ ((32 − <tspan font-style="italic">i</tspan>) mod 32, (32 − <tspan font-style="italic">j</tspan>) mod 32):</text>
<text x="336" y="115" font-size="11" fill="#4a5263">the other 1,020 form 510 mirrored pairs</text>
<rect x="318" y="135" width="10" height="10" fill="#005ab5"/>
<text x="336" y="144" font-size="11" fill="#1b202b">row 0 wraps: (0, 5) → (32, 27) ≡ (0, 27)</text>
<rect x="318" y="164" width="10" height="10" fill="#cfe2f6" stroke="#005ab5"/>
<text x="336" y="173" font-size="11" fill="#1b202b">shaded: one per pair + the 4 = 514</text>
<text x="336" y="188" font-size="11" fill="#4a5263">rows 1–15: 480 · row 0: 17 · row 16: 17</text>
<text x="318" y="221" font-size="11" fill="#1b202b">(16, 16) is 1.0 in every image, so 513 vary.</text>
<text x="318" y="243" font-size="11" fill="#4a5263">Distance from (16, 16) is frequency:</text>
<text x="318" y="258" font-size="11" fill="#4a5263">farther out means thinner stripes.</text>
</svg>
<figcaption>Exact geometry of `fftshift` conjugate symmetry on a $32 \times 32$ spectrum: every pair's connecting line passes through the centre of pixel $(16, 16)$, and partners that land on row or column $32$ wrap back to $0$.</figcaption>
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
  <p class="w-what">Left: a signal of 8 ordinary (real) numbers. Middle: how strongly each of 8 frequencies $k$ is present in it, the bar heights of its discrete Fourier transform (DFT). Right: the sums that make two of those bars. It answers why the bars for $k$ and $8 - k$ always have the same height.</p>
  <div class="w-how">
    <p class="w-how-title">How to use</p>
    <ol>
      <li>Press <b>Random</b>, or drag any of the 8 dots in the left panel: the bars redraw at once.</li>
      <li>Compare the bars joined by an arc, such as $k = 1$ and $k = 7$: they always have the same height.</li>
      <li>Open <i>More controls</i>, choose a <b>Build k</b> button (or click a bar) and press <b>Play</b>: the right panel adds the 8 arrows of the two sums one by one.</li>
    </ol>
    <details class="w-terms">
      <summary>Words used here (6)</summary>
      <dl>
        <dt>x[n]</dt><dd>Sample number n of the signal, n = 0 to 7 (N = 8 samples).</dd>
        <dt>X[k], |X[k]|</dt><dd>X[k] is the amount of frequency k in the signal, a complex number (a point in a plane); |X[k]| is its size, the bar height.</dd>
        <dt>Arc, self</dt><dd>An arc joins bar k to its mirror bar 8 − k; "self" marks bars 0 and 4, which are their own mirror.</dd>
        <dt>Cosine k = 1, DC, alternating</dt><dd>A wave that fits once into the 8 samples; DC is the constant part, the k = 0 bar (sum of the samples); alternating is the k = 4 wave.</dd>
        <dt>Re, Im, running sums</dt><dd>The right panel's horizontal (real) and vertical (imaginary) axes. Each arrow is one sample's contribution to X[k]; added tip to tail they end at X[k]. Solid: X[k]; dashed: X[8 − k].</dd>
        <dt>Dashed circle, axis scale</dt><dd>The circle's radius is the final |X[k]|; both paths end on it. "Axis scale" is the value at the edge of the axes.</dd>
      </dl>
    </details>
  </div>
  <div class="widget-controls" role="group" aria-label="Signal presets">
    <button type="button" class="btn" data-dft-preset="cos1">Cosine k = 1</button>
    <button type="button" class="btn" data-dft-preset="dc">Constant (DC only)</button>
    <button type="button" class="btn" data-dft-preset="cos2">Cosine k = 2</button>
    <button type="button" class="btn" data-dft-preset="spike">Single spike</button>
    <button type="button" class="btn" data-dft-preset="nyquist">Alternating (k = 4)</button>
    <button type="button" class="btn" data-dft-preset="random">Random</button>
  </div>
  <details class="w-more">
    <summary>More controls</summary>
    <div class="widget-controls" role="group" aria-label="Build X[k] term by term">
      <span class="dft-klab">Build <i>k</i> =</span>
      <button type="button" class="btn" data-dft-k="0">0</button>
      <button type="button" class="btn" data-dft-k="1">1</button>
      <button type="button" class="btn" data-dft-k="2">2</button>
      <button type="button" class="btn" data-dft-k="3">3</button>
      <button type="button" class="btn" data-dft-k="4">4</button>
      <button type="button" class="btn" data-dft-k="5">5</button>
      <button type="button" class="btn" data-dft-k="6">6</button>
      <button type="button" class="btn" data-dft-k="7">7</button>
      <button type="button" class="btn" data-dft-step="-1">◀ Prev term</button>
      <button type="button" class="btn" data-dft-play aria-pressed="false">Play</button>
      <button type="button" class="btn" data-dft-step="1">Next term ▶</button>
    </div>
    <p class="dft-check" aria-live="polite"></p>
  </details>
  <div class="dft-panels">
    <svg class="w3-svg dft-sig" viewBox="0 0 340 216" role="img" aria-label="The 8 real samples x[0] to x[7] as stems between −1 and 1. Drag a dot, or focus it and use the arrow keys."></svg>
    <svg class="w3-svg dft-mag" viewBox="0 0 340 216" role="img" aria-label="The 8 DFT magnitudes |X[k]| as bars; arcs join the mirror pairs 1 and 7, 2 and 6, 3 and 5, while 0 and 4 are their own partners. Click a bar to choose k."></svg>
    <svg class="w3-svg dft-plane" viewBox="0 0 340 252" role="img" aria-label="Complex plane: the running sum for X[k] drawn term by term as solid arrows, and the sum for X[8 − k] as dashed arrows, its mirror image across the real axis."></svg>
  </div>
  <p class="w-notice" aria-live="polite"><span class="w-notice-label">What to notice:</span> <span class="w-notice-text"></span></p>
  <details class="w-explain">
    <summary>Explain more</summary>
    <p class="predict-prompt"><b>Predict:</b> Drag <em>any</em> of the 8 samples into an ugly random shape (or press <i>Random</i>). Can you EVER make bar $k = 1$ differ from bar $k = 7$? Then press <i>Play</i> and watch both sums being built term by term.</p>
    <div class="widget-readout"></div>
  <p class="takeaway"><b>Takeaway:</b> For every real signal, $|X[k]| = |X[N - k]|$ holds identically as a mathematical theorem — in 2-D on $32 \times 32$, that cuts 1,024 pixels to 514 independent values.</p>
  <p class="w-why"><b>Why this matters for the project:</b> every project image is a 32 × 32 Fourier magnitude spectrum, so the same rule means only 514 of its 1,024 pixels carry independent information.</p>
  </details>
</section>

## 9. Runnable Python code

<p class="code-what"><strong>What this code shows:</strong> on a random 32 × 32 image, the magnitude spectrum matches its mirror through the centre to rounding error, and counting mirror pairs gives 514 independent pixels.</p>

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
