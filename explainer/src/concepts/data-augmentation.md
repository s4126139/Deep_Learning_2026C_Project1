---
title: Data Augmentation (and Spectral Safety)
topic: nn
step_link: step-5.html
step_label: Steps 1 & 5
one_line: Training on label-preserving copies of the images, and why the usual flips, 90° turns, shifts and brightness changes break the labels of centred Fourier spectra while a 180° turn about (16, 16) changes nothing.
prereqs: overfitting-underfitting-capacity, fourier-transform
plain: Data augmentation makes extra training images by changing existing ones in ways that should not change their label, such as a small turn. On these frequency pictures most of the usual changes, like flips, do change what an image means, so each one must be checked before it is used.
---

## 1. Why it matters here

Augmentation is one of the regularisers on the [Step 5](../step-5.html) list: train on randomly transformed copies of each image so the network cannot memorise the exact pixels. It only works if every transformation **preserves the label** ([Shorten & Khoshgoftaar, 2019](../references.html#ref-shorten2019)); a transformation that turns a class-$d$ image into something that looks like class $a$ teaches the network wrong answers. The book's standard choice, random horizontal flips and rotations ([Chollet & Watson, 2025](../references.html#ref-chollet2025)), assumes photographs. Our images are centred Fourier magnitude spectra, so [Step 1](../step-1.html) checked each transformation against the spectrum's geometry and the class streak angles before any training.

## 2. Prerequisites

[Overfitting, Underfitting & Model Capacity](overfitting-underfitting-capacity.html) · [Fourier Transform (1-D & 2-D DFT)](fourier-transform.html).

## 3. Concrete example

Step 1 measured each class's median streak angle (an axial angle in $[0°, 180°)$). Mirror every image left to right and every angle $\theta$ becomes $180° - \theta$: the nine class medians, which all lie between $99.9°$ and $150.7°$, land between $29.3°$ and $80.1°$, inside a sector that the real data barely uses.

<figure class="stf">
<svg viewBox="0 0 600 262" role="img" aria-label="A half-circle of streak angles from 0 to 180 degrees. The nine class medians sit on the left between 99.9 and 150.7 degrees: e and c near 101, b at 114.9, g at 128.2, h, f and k near 138.6, a at 146.4, d at 150.7. After a left–right flip they move to the right between 29.3 and 80.1 degrees, mostly inside the sparse 15 to 75 degree sector.">
<path d="M300,215 L464.2,171.0 A170,170 0 0 0 344.0,50.8 Z" fill="#fff6eb" stroke="#e7b778"/>
<path d="M130,215 A170,170 0 0 1 470,215" fill="none" stroke="#8a94a6" stroke-width="1.5"/>
<line x1="122" y1="215" x2="478" y2="215" stroke="#8a94a6"/>
<text x="486" y="219" font-size="11" fill="#4a5263">0°</text>
<text x="114" y="219" text-anchor="end" font-size="11" fill="#4a5263">180°</text>
<text x="300" y="30" text-anchor="middle" font-size="11" fill="#4a5263">90°</text>
<line x1="300" y1="45" x2="300" y2="53" stroke="#8a94a6"/>
<text x="374" y="182" text-anchor="middle" font-size="11.5" fill="#a85400">sparse 15°–75° sector</text>
<g stroke="#005ab5" stroke-width="2.2">
<line x1="272.1" y1="55.4" x2="269.4" y2="39.7"/><line x1="265.5" y1="56.7" x2="262.1" y2="41.1"/><line x1="231.8" y1="68.1" x2="225.1" y2="53.5"/><line x1="199.8" y1="87.7" x2="189.9" y2="75.1"/><line x1="180.9" y1="105.1" x2="169.2" y2="94.3"/><line x1="177.7" y1="108.7" x2="165.7" y2="98.2"/><line x1="176.6" y1="110.0" x2="164.4" y2="99.6"/><line x1="165.1" y1="125.4" x2="151.7" y2="116.5"/><line x1="158.7" y1="135.7" x2="144.8" y2="127.9"/>
</g>
<g stroke="#c8102e" stroke-width="2.2">
<line x1="327.9" y1="55.4" x2="330.6" y2="39.7"/><line x1="334.5" y1="56.7" x2="337.9" y2="41.1"/><line x1="368.2" y1="68.1" x2="374.9" y2="53.5"/><line x1="400.2" y1="87.7" x2="410.1" y2="75.1"/><line x1="419.1" y1="105.1" x2="430.8" y2="94.3"/><line x1="422.3" y1="108.7" x2="434.3" y2="98.2"/><line x1="423.4" y1="110.0" x2="435.6" y2="99.6"/><line x1="434.9" y1="125.4" x2="448.3" y2="116.5"/><line x1="441.3" y1="135.7" x2="455.2" y2="127.9"/>
</g>
<g font-size="12" font-weight="700" fill="#005ab5" text-anchor="end">
<text x="264" y="36">e, c</text><text x="222" y="50">b</text><text x="185" y="73">g</text><text x="160" y="96">h, f, k</text><text x="145" y="116">a</text><text x="126" y="121">d</text>
</g>
<g font-size="12" font-weight="700" fill="#c8102e">
<text x="336" y="36">c, e</text><text x="378" y="50">b</text><text x="415" y="73">g</text><text x="440" y="96">h, f, k</text><text x="455" y="116">a</text><text x="474" y="121">d</text>
</g>
<line x1="166" y1="146" x2="428" y2="146" stroke="#4a5263" stroke-width="1.3" stroke-dasharray="5,3"/>
<path d="M428,141 L436,146 L428,151 Z" fill="#4a5263"/>
<text x="300" y="138" text-anchor="middle" font-size="12" fill="#1b202b">flip: θ → 180° − θ (d: 150.7° → 29.3°)</text>
<line x1="150" y1="242" x2="172" y2="242" stroke="#005ab5" stroke-width="2.5"/>
<text x="178" y="246" font-size="12" fill="#005ab5">class medians (Step 1)</text>
<line x1="350" y1="242" x2="372" y2="242" stroke="#c8102e" stroke-width="2.5"/>
<text x="378" y="246" font-size="12" fill="#c8102e">after a left–right flip</text>
</svg>
<figcaption>Step 1 class median streak angles before (blue) and after (red) a left–right flip. Every class moves into a range of angles that no class occupies; a network trained on flipped copies would learn to call $29°$ streaks "$d$", a pattern that real class-$d$ images do not show.</figcaption>
</figure>

## 4. Schematic

What six transformations do to one example spectrum with a streak at $140°$ through the zero-frequency centre $(16, 16)$ (the small cross marks the true centre).

<figure class="stf">
<svg viewBox="0 0 600 214" role="img" aria-label="Six panels of the same example spectrum, a streak at 140 degrees through the centre. Original: 140 degrees. 180 degree turn about (16, 16): identical, a no-op. Left–right flip: 40 degrees, unsafe. 90 degree turn: 50 degrees, unsafe. Shift by 3 pixels: the centre peak moves off (16, 16), unsafe. Turn by 5 degrees: 145 degrees, to be tested.">
<g font-size="12" font-weight="700" fill="#1b202b" text-anchor="middle">
<text x="52" y="30">original</text><text x="150" y="30">180° turn</text><text x="248" y="30">L–R flip</text><text x="346" y="30">90° turn</text><text x="444" y="30">shift 3 px</text><text x="542" y="30">turn +5°</text>
</g>
<g fill="#1b202b" stroke="#4a5568">
<rect x="12" y="40" width="80" height="80"/><rect x="110" y="40" width="80" height="80"/><rect x="208" y="40" width="80" height="80"/><rect x="306" y="40" width="80" height="80"/><rect x="404" y="40" width="80" height="80"/><rect x="502" y="40" width="80" height="80"/>
</g>
<g stroke="#f4f6f9" stroke-width="3" stroke-linecap="round" opacity="0.85">
<line x1="26.0" y1="58.1" x2="78.0" y2="101.9"/>
<line x1="124.0" y1="58.1" x2="176.0" y2="101.9"/>
<line x1="274.0" y1="58.1" x2="222.0" y2="101.9"/>
<line x1="367.9" y1="54.0" x2="324.1" y2="106.0"/>
<line x1="433.5" y1="58.1" x2="485.5" y2="101.9"/>
<line x1="514.1" y1="60.5" x2="569.9" y2="99.5"/>
</g>
<g fill="#fff"><circle cx="52" cy="80" r="4.5"/><circle cx="150" cy="80" r="4.5"/><circle cx="248" cy="80" r="4.5"/><circle cx="346" cy="80" r="4.5"/><circle cx="451.5" cy="80" r="4.5"/><circle cx="542" cy="80" r="4.5"/></g>
<g stroke="#e69f00" stroke-width="1.4">
<line x1="438" y1="80" x2="450" y2="80"/><line x1="444" y1="74" x2="444" y2="86"/>
</g>
<g font-size="11.5" fill="#4a5263" text-anchor="middle">
<text x="52" y="138">140°</text><text x="150" y="138">140°, identical</text><text x="248" y="138">40°</text><text x="346" y="138">50°</text><text x="444" y="138">centre moved</text><text x="542" y="138">145°</text>
</g>
<g font-size="12" font-weight="700" text-anchor="middle">
<text x="52" y="158" fill="#4a5568">reference</text><text x="150" y="158" fill="#1e6b43">no-op</text><text x="248" y="158" fill="#c8102e">unsafe</text><text x="346" y="158" fill="#c8102e">unsafe</text><text x="444" y="158" fill="#c8102e">unsafe</text><text x="542" y="158" fill="#a85400">test ±5°</text>
</g>
<text x="300" y="186" text-anchor="middle" font-size="12" fill="#1b202b">in a centred spectrum, position is frequency and angle is orientation</text>
<text x="300" y="204" text-anchor="middle" font-size="11.5" fill="#4a5263">(example spectrum; the orange cross marks (16, 16) where it differs from the peak)</text>
</svg>
<figcaption>One example spectrum under six transformations. Conjugate symmetry makes the 180° turn about $(16, 16)$ an exact no-op; flips and 90° turns change the streak angle that separates the classes; a shift moves the zero-frequency peak, which changes the meaning of every pixel; only small turns stay within the spread of each class.</figcaption>
</figure>

## 5. Formal definition

A **label-preserving transformation** is a map $T$ on images with $y(T(x)) = y(x)$ for (almost) every image $x$ of the task. **Data augmentation** replaces the training objective $\frac{1}{N}\sum_i \ell(f(x_i), y_i)$ by its average over random transformations,
$$\frac{1}{N}\sum_{i=1}^{N} \mathbb{E}_{T \sim \mathcal{T}}\big[\ell\big(f(T(x_i)),\, y_i\big)\big],$$
in practice by drawing a fresh $T$ for each image in each batch, only during training ([Shorten & Khoshgoftaar, 2019](../references.html#ref-shorten2019)). Keras augmentation layers (`RandomFlip`, `RandomRotation`, ...) do this inside the model and are inactive at inference.

For our images, $x$ is the centred magnitude spectrum $|F|$ of a real $32 \times 32$ image, with zero frequency at $(16, 16)$. Conjugate symmetry $F(-u, -v) = \overline{F(u, v)}$ gives
$$|F|_{i,j} = |F|_{(32 - i) \bmod 32,\; (32 - j) \bmod 32},$$
a point reflection through $(16, 16)$. A streak at axial angle $\theta$ becomes $180° - \theta$ under a left–right or an up–down flip, $\theta + 90°$ under a 90° turn, and $\theta + \delta$ under a turn by $\delta$ (all modulo $180°$).

## 6. Step-by-step derivation

1. **180° about $(16, 16)$.** It maps pixel $(i, j)$ to $(32 - i, 32 - j)$, which by the identity above holds the same value: the transformation changes no pixel at all. Step 1 measured the correlation between each image and its reflection as $r = 1.0000$. Augmenting with it adds nothing.
2. **The same turn in Keras.** An array turned by 180° maps $(i, j)$ to $(31 - i, 31 - j)$, a turn about $(15.5, 15.5)$. That moves the peak from $(16, 16)$ to $(15, 15)$: not a no-op but a one-pixel shift. Keras's `RandomRotation` pivots at the same $(15.5, 15.5)$.
3. **Flips.** For an axial angle, $(\cos\theta, \sin\theta) \mapsto (-\cos\theta, \sin\theta)$ is the angle $180° - \theta$; an up–down flip gives $-\theta \equiv 180° - \theta$ too. Class $d$'s median $150.7°$ becomes $29.3°$; $b$ ($114.9°$) becomes $65.1°$.
4. **Shifts.** In a centred spectrum pixel $(i, j)$ holds frequency $(i - 16, j - 16)$. Shifting the array by 3 pixels relabels every frequency: the zero-frequency peak, which is the brightest pixel of every image, ends up at a frequency of 3 cycles.
5. **Brightness and contrast.** Every image has minimum exactly $0$ and maximum exactly $1$ (asserted in the report notebook), with the maximum at the centre. Adding a constant or rescaling breaks that invariant, so the network would see inputs that never occur at test time.

<details>
<summary>Go deeper: when is a small rotation safe enough to test?</summary>

A turn by $\delta$ moves every streak angle by $\delta$. The Step 1 class medians are only $0.6°$ to $13.3°$ apart (consecutive gaps), so a $5°$ turn moves some class medians past their neighbours'. That does not by itself change labels, because the classes are not separated by their medians: within each class the streak angles spread over tens of degrees (interquartile ranges $24°$ to $42°$), so a $5°$ turn keeps an image well inside the spread of its own class. Whether that helps the network or blurs a fine angular cue can only be measured, which is why the table says "test carefully" and Step 5 compares it against no augmentation on the same seeds. A turn also has to pivot at $(16, 16)$ and resample the grid; interpolation blurs the sharp central peak slightly, and corners rotate in from outside the image. Mild noise has a similar caveat: random noise breaks the exact point symmetry unless it is symmetrised, $\tfrac{1}{2}(n + n_{\text{reflected}})$, and clipped back to $[0, 1]$.

</details>

## 7. Worked example (Project 1, the Step 1 augmentation-safety table)

The table produced in [Step 1](../step-1.html) from the class medians and the symmetry check, copied exactly:

| Transform | Evidence | Verdict |
|---|---|---|
| 180° reflect `(16, 16)` | Already exact (`r = 1.0000`) | **No-op; skip** |
| L–R / U–D flip | Sends `b, g`, and the five diagonal medians (`115°–151°`) to `29°–65°`, inside the sparse `15°–75°` sector | **Unsafe** |
| 90° rotation | Turns `e, c` (≈100°) to ≈10°, where `a` and `d` already have 23%–26% of their images | **Unsafe** |
| Translation / shift | Moves constant peak off `(16, 16)` | **Unsafe** |
| Brightness / contrast | Breaks exact `[0, 1]` scaling | **Unsafe as-is** |
| Small rotation `(16, 16)` | Within-class spread is tens of degrees (IQRs 24°–42°), so a few degrees stay inside each class; Keras pivots `(15.5, 15.5)` | **Test carefully (±5°)** |
| Zoom / mild noise | Rescales texture / breaks symmetry unless symmetrised | **Test in Step 5** |

Checking two rows by hand with the class medians:

1. **Flip.** $b$: $180° - 114.9° = 65.1°$; $g$: $51.8°$; $h, f, k$: $42.7°, 41.0°, 40.4°$; $a$: $33.6°$; $d$: $29.3°$. All seven land in $29°$–$65°$, inside the sparse $15°$–$75°$ sector. $e$ and $c$ land at $80.1°$ and $77.7°$, just outside it but where no class median lies.
2. **90° turn.** $e$: $99.9° + 90° = 189.9° \equiv 9.9°$; $c$: $192.3° \equiv 12.3°$. Near-horizontal streaks are where $a$ and $d$ already have $23.0\%$ and $26.2\%$ of their images, so turned $e$ and $c$ images would look like a known part of classes $a$ and $d$.

So only small turns about $(16, 16)$ and symmetrised mild noise remain as Step 5 candidates; the 180° turn is skipped because it is already built into the data.

## 8. Try it: Augmentation Safety Dial

<section class="widget-card" data-widget="nn-augsafe">
  <div class="widget-head">
    <h3>Augmentation Safety Dial</h3>
    <button type="button" class="btn-reset">Reset</button>
  </div>
  <p class="w-what">Each tick is the typical (median) streak angle of one of the nine classes: blue outside before, red inside after an image transformation. It answers whether a transformation keeps every class at its own angle, which augmentation needs.</p>
  <div class="w-how">
    <p class="w-how-title">How to use</p>
    <ol>
      <li>Press a transformation button, for example <b>90° turn</b>: the red ticks inside move to the angles the classes have after it. The widget opens on <b>Left–right flip</b>.</li>
      <li>Watch where each red tick lands: on its own blue tick, in the shaded sector the real data barely uses, or on another class's angle.</li>
      <li>Open <i>More controls</i> to set the small-turn angle (moving that slider switches to Small turn) or <b>Play</b> the transformation step by step.</li>
    </ol>
    <details class="w-terms">
      <summary>Words used here (4)</summary>
      <dl>
        <dt>Streak, streak angle θ</dt><dd>A streak is a bright straight line through the centre of the spectrum; its angle runs from 0° to 180°, and the nine classes differ by it.</dd>
        <dt>Class median</dt><dd>The middle angle of all images of one class, measured in Step 1; the letters a to k are the classes.</dd>
        <dt>180° about (16, 16)</dt><dd>A half-turn about the centre pixel (16, 16) of the 32 × 32 spectrum, where the zero frequency sits.</dd>
        <dt>δ</dt><dd>The small-turn angle in degrees.</dd>
      </dl>
    </details>
  </div>
  <div class="widget-controls" role="group" aria-label="Transformation">
    <button type="button" class="btn" data-nn-set="tf:none">None</button>
    <button type="button" class="btn" data-nn-set="tf:r180">180° about (16, 16)</button>
    <button type="button" class="btn" data-nn-set="tf:lr">Left–right flip</button>
    <button type="button" class="btn" data-nn-set="tf:ud">Up–down flip</button>
    <button type="button" class="btn" data-nn-set="tf:r90">90° turn</button>
    <button type="button" class="btn" data-nn-set="tf:small">Small turn</button>
  </div>
  <details class="w-more">
    <summary>More controls</summary>
  <div class="widget-controls">
    <div class="control-group">
      <label for="au-d"><span>Small turn angle δ (degrees):</span> <span data-nn-out="delta"></span></label>
      <input id="au-d" type="range" min="-15" max="15" step="1" value="5" data-nn="delta">
    </div>
  </div>
  <div class="widget-controls" role="group" aria-label="Animate the transformation">
    <button type="button" class="btn" data-nn-step="-1">◀ Prev</button>
    <button type="button" class="btn" data-nn-play aria-pressed="false">Play</button>
    <button type="button" class="btn" data-nn-step="1">Next ▶</button>
  </div>
  <p class="nn-step" aria-live="polite"></p>
  </details>
  <div class="nn-plot" tabindex="0" aria-label="Half-circle of streak angles with the nine class medians before and after the transformation. Use the left and right arrow keys to step the animation.">
    <svg class="nn-svg" role="img" aria-label="Class median streak angles on a half-circle from 0 to 180 degrees, original and transformed"></svg>
  </div>
  <p class="w-legend"><span><i class="sw line" style="--c:#005ab5"></i>blue ticks outside: class medians measured in Step 1</span><span><i class="sw line" style="--c:#c8102e"></i>red ticks inside: after the transformation</span><span><i class="sw band" style="--c:#e7b778"></i>shaded sector: 15°–75°, angles the real data barely uses</span></p>
  <p class="w-notice" aria-live="polite"><span class="w-notice-label">What to notice:</span> <span class="w-notice-text"></span></p>
  <details class="w-explain">
    <summary>Explain more</summary>
  <div class="widget-readout"></div>
  <p class="predict-prompt"><b>Predict:</b> Pick <i>180° about (16, 16)</i>: which class medians move? Then try <i>left–right flip</i> and <i>90° turn</i> and press <i>Play</i> to watch the medians travel. How far can the small-rotation slider go before a class median passes its neighbour's?</p>
  <p class="takeaway"><b>Takeaway:</b> A transformation is safe only if it keeps every class where that class lives. On these spectra the 180° turn about $(16, 16)$ is already in the data, flips and 90° turns move the classes into empty or foreign angles, and only turns of a few degrees stay inside each class's spread.</p>
  <p class="w-why"><b>Why this matters for the project:</b> augmentation trains the network on randomly transformed copies of each image, which only works if every transformation keeps the label; Step 5 compares small turns against no augmentation on the same seeds.</p>
  </details>
</section>

## 9. Runnable Python code

<p class="code-what"><strong>What this code shows:</strong> a 180° turn about pixel (16, 16) leaves a centred spectrum unchanged while a turn about (15.5, 15.5) does not, and where a flip or a 90° turn sends the class median angles.</p>

```python
import numpy as np

# A random 32 x 32 image and its centred magnitude spectrum (zero frequency at (16, 16))
rng = np.random.default_rng(3007)
spec = np.abs(np.fft.fftshift(np.fft.fft2(rng.random((32, 32)))))
idx = (32 - np.arange(32)) % 32
about_16 = spec[np.ix_(idx, idx)]        # point reflection through (16, 16)
about_15_5 = np.rot90(spec, 2)           # a plain 180-degree turn of the array
print("180 deg about (16, 16) changes nothing:", np.allclose(about_16, spec))
print("180 deg about (15.5, 15.5) changes nothing:", np.allclose(about_15_5, spec),
      "| peak moves to", tuple(int(v) for v in np.unravel_index(np.argmax(about_15_5), spec.shape)))

# Step 1 class median streak angles (axial, degrees in [0, 180))
medians = {"e": 99.9, "c": 102.3, "b": 114.9, "g": 128.2, "h": 137.3,
           "f": 139.0, "k": 139.6, "a": 146.4, "d": 150.7}
flip = {c: round((180 - t) % 180, 1) for c, t in medians.items()}
turn90 = {c: round((t + 90) % 180, 1) for c, t in medians.items()}
print("left-right flip:", flip["b"], "to", flip["d"], "| 90-degree turn of e, c:", turn90["e"], turn90["c"])
# 180 deg about (16, 16) changes nothing: True
# 180 deg about (15.5, 15.5) changes nothing: False | peak moves to (15, 15)
# left-right flip: 65.1 to 29.3 | 90-degree turn of e, c: 9.9 12.3
```

## 10. Common misconceptions

- **"Flips are always safe for images."** They are for most photographs; for spectra whose classes differ by streak angle, a flip maps an angle to its mirror image and so to the wrong class or to no class.
- **"A 180° turn is a strong augmentation."** On a centred magnitude spectrum it is the identity, provided it pivots at $(16, 16)$; pivoting at $(15.5, 15.5)$, as array turns and Keras do, makes it a one-pixel shift instead.
- **"Augmentation is applied to the validation and test images too."** It is a training-time regulariser; Keras augmentation layers are inactive at inference, and validation and test images are never transformed.
- **"More augmentation always means less overfitting."** Only label-preserving augmentation regularises; label-breaking augmentation adds label noise, which Project 1 already has about 10% of.

## 11. Exercises

<details>
<summary>Exercise 1: Which pixel holds the same value as pixel $(10, 20)$ in every spectrum, and why?</summary>

$((32 - 10) \bmod 32,\, (32 - 20) \bmod 32) = (22, 12)$, by conjugate symmetry of the DFT of a real image: the frequency $(-6, +4)$ is the conjugate of $(+6, -4)$, and both have the same magnitude.

</details>

<details>
<summary>Exercise 2: A turn by $+8°$ is applied. Which class median would land closest to $k$'s original median ($139.6°$)?</summary>

$g$: $128.2° + 8° = 136.2°$, $3.4°$ away; $h$ moves to $145.3°$, $5.7°$ away. Class medians are $0.6°$ to $13.3°$ apart, so even an $8°$ turn reorders them, which is why only a few degrees are proposed for testing.

</details>

<details>
<summary>Exercise 3: Why is "brightness ×0.9" unsafe as-is, but "brightness ×0.9 followed by re-normalising the maximum to 1" a no-op?</summary>

Scaling by $0.9$ makes the maximum $0.9$, a value no real image has. Re-normalising divides by the new maximum and undoes the scaling exactly, so the image is unchanged; brightness changes are either out of distribution or nothing at all.

</details>

## 12. Sources

[Shorten & Khoshgoftaar (2019)](../references.html#ref-shorten2019) (augmentation must preserve labels) · [Chollet & Watson (2025)](../references.html#ref-chollet2025) (Keras augmentation layers inside the model) · [Gonzalez & Woods (2018)](../references.html#ref-gonzalez2018) (centred spectrum, conjugate symmetry) · Step 1 augmentation-safety table ([Step 1](../step-1.html)); Step 5 candidates ([Step 5](../step-5.html)).
