---
title: Convolution, Pooling, GAP vs Flatten & CoordConv
topic: nn
step_link: step-3.html
step_label: Steps 3–5
one_line: Sliding 3 × 3 filters, padding and max pooling, receptive fields, what global average pooling throws away compared with Flatten, and why coordinate channels matter when position in a centred spectrum means frequency.
prereqs: dense-layers-activations, fourier-transform, params-flops-latency
plain: A convolution slides a small learned filter over the image and responds wherever the same local pattern appears, so one filter serves every position. Pooling then summarises the result, and CoordConv adds each pixel's coordinates as extra inputs so the network can still tell where a pattern sits.
---

## 1. Why it matters here

Rungs 4 and 5 of the [Step 3](../step-3.html) ladder are convnets: the book's small convnet adapted to $32 \times 32 \times 1$, which ends in **global average pooling** (GAP), and the same network with **coordinate channels** appended to the input (CoordConv, [Liu et al., 2018](../references.html#ref-liu2018); spectrogram analogue in [Koutini et al., 2021](../references.html#ref-koutini2021)). A Flatten head is screened against both ([Chollet & Watson, 2025](../references.html#ref-chollet2025)). The reason for three heads is specific to this data: every image is a centred Fourier magnitude spectrum ([Fourier Transform](fourier-transform.html)), where the distance of a pixel from the centre $(16, 16)$ is a spatial frequency and its angle is an orientation. A convolution applies the same filter everywhere and GAP averages over all positions, so together they can lose exactly the "where" that carries meaning in a spectrum.

## 2. Prerequisites

[Dense Layers & Activation Functions](dense-layers-activations.html) · [Fourier Transform (1-D & 2-D DFT)](fourier-transform.html) · [Parameters, FLOPs, Latency & Throughput](params-flops-latency.html).

## 3. Concrete example

A $3 \times 3$ filter that responds to a diagonal line (weight $1$ on the diagonal, $-0.5$ elsewhere) slides over a $5 \times 5$ input holding a diagonal streak. With `padding="valid"` it fits in $3 \times 3$ positions; at each one it multiplies the 9 overlapping values by the 9 weights and adds them up.

<figure class="stf">
<svg viewBox="0 0 600 262" role="img" aria-label="A 5 by 5 input with a bright diagonal streak, a 3 by 3 diagonal-detector kernel with 1 on the diagonal and −0.5 elsewhere, and the 3 by 3 valid output: 2.5, −0.65, −0.6; −0.65, 2.4, −0.65; −0.6, −0.65, 2.5. The top-left window gives 2.7 − 0.2 = 2.5. After ReLU the global average is 7.4 / 9 = 0.822.">
<text x="95" y="26" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1b202b">input 5 × 5</text>
<text x="270" y="56" text-anchor="middle" font-size="12.5" font-weight="700" fill="#a85400">kernel 3 × 3</text>
<text x="431" y="51" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1b202b">output 3 × 3 (valid)</text>
<g font-size="11.5" text-anchor="middle" fill="#1b202b">
<rect x="20" y="36" width="30" height="30" fill="#1b202b" fill-opacity="0.72"/><text x="35" y="55" fill="#fff">0.9</text>
<rect x="50" y="36" width="30" height="30" fill="#1b202b" fill-opacity="0.08"/><text x="65" y="55">0.1</text>
<rect x="80" y="36" width="30" height="30" fill="#fff"/><text x="95" y="55">0</text>
<rect x="110" y="36" width="30" height="30" fill="#fff"/><text x="125" y="55">0</text>
<rect x="140" y="36" width="30" height="30" fill="#fff"/><text x="155" y="55">0</text>
<rect x="20" y="66" width="30" height="30" fill="#1b202b" fill-opacity="0.08"/><text x="35" y="85">0.1</text>
<rect x="50" y="66" width="30" height="30" fill="#1b202b" fill-opacity="0.64"/><text x="65" y="85" fill="#fff">0.8</text>
<rect x="80" y="66" width="30" height="30" fill="#1b202b" fill-opacity="0.08"/><text x="95" y="85">0.1</text>
<rect x="110" y="66" width="30" height="30" fill="#fff"/><text x="125" y="85">0</text>
<rect x="140" y="66" width="30" height="30" fill="#fff"/><text x="155" y="85">0</text>
<rect x="20" y="96" width="30" height="30" fill="#fff"/><text x="35" y="115">0</text>
<rect x="50" y="96" width="30" height="30" fill="#1b202b" fill-opacity="0.08"/><text x="65" y="115">0.1</text>
<rect x="80" y="96" width="30" height="30" fill="#1b202b" fill-opacity="0.8"/><text x="95" y="115" fill="#fff">1.0</text>
<rect x="110" y="96" width="30" height="30" fill="#1b202b" fill-opacity="0.08"/><text x="125" y="115">0.1</text>
<rect x="140" y="96" width="30" height="30" fill="#fff"/><text x="155" y="115">0</text>
<rect x="20" y="126" width="30" height="30" fill="#fff"/><text x="35" y="145">0</text>
<rect x="50" y="126" width="30" height="30" fill="#fff"/><text x="65" y="145">0</text>
<rect x="80" y="126" width="30" height="30" fill="#1b202b" fill-opacity="0.08"/><text x="95" y="145">0.1</text>
<rect x="110" y="126" width="30" height="30" fill="#1b202b" fill-opacity="0.64"/><text x="125" y="145" fill="#fff">0.8</text>
<rect x="140" y="126" width="30" height="30" fill="#1b202b" fill-opacity="0.08"/><text x="155" y="145">0.1</text>
<rect x="20" y="156" width="30" height="30" fill="#fff"/><text x="35" y="175">0</text>
<rect x="50" y="156" width="30" height="30" fill="#fff"/><text x="65" y="175">0</text>
<rect x="80" y="156" width="30" height="30" fill="#fff"/><text x="95" y="175">0</text>
<rect x="110" y="156" width="30" height="30" fill="#1b202b" fill-opacity="0.08"/><text x="125" y="175">0.1</text>
<rect x="140" y="156" width="30" height="30" fill="#1b202b" fill-opacity="0.72"/><text x="155" y="175" fill="#fff">0.9</text>
</g>
<rect x="20" y="36" width="150" height="150" fill="none" stroke="#8a94a6"/>
<rect x="20" y="36" width="90" height="90" fill="none" stroke="#a85400" stroke-width="2.5"/>
<g font-size="11.5" text-anchor="middle">
<rect x="225" y="66" width="30" height="30" fill="#fff6eb" stroke="#a85400"/><text x="240" y="85" fill="#1b202b">1</text>
<rect x="255" y="66" width="30" height="30" fill="#fff" stroke="#a85400"/><text x="270" y="85" fill="#1b202b">−0.5</text>
<rect x="285" y="66" width="30" height="30" fill="#fff" stroke="#a85400"/><text x="300" y="85" fill="#1b202b">−0.5</text>
<rect x="225" y="96" width="30" height="30" fill="#fff" stroke="#a85400"/><text x="240" y="115" fill="#1b202b">−0.5</text>
<rect x="255" y="96" width="30" height="30" fill="#fff6eb" stroke="#a85400"/><text x="270" y="115" fill="#1b202b">1</text>
<rect x="285" y="96" width="30" height="30" fill="#fff" stroke="#a85400"/><text x="300" y="115" fill="#1b202b">−0.5</text>
<rect x="225" y="126" width="30" height="30" fill="#fff" stroke="#a85400"/><text x="240" y="145" fill="#1b202b">−0.5</text>
<rect x="255" y="126" width="30" height="30" fill="#fff" stroke="#a85400"/><text x="270" y="145" fill="#1b202b">−0.5</text>
<rect x="285" y="126" width="30" height="30" fill="#fff6eb" stroke="#a85400"/><text x="300" y="145" fill="#1b202b">1</text>
</g>
<line x1="176" y1="111" x2="214" y2="111" stroke="#a85400" stroke-width="1.5"/>
<path d="M214,106 L222,111 L214,116 Z" fill="#a85400"/>
<line x1="322" y1="111" x2="372" y2="111" stroke="#4a5263" stroke-width="1.5"/>
<path d="M372,106 L380,111 L372,116 Z" fill="#4a5263"/>
<text x="347" y="102" text-anchor="middle" font-size="11.5" fill="#4a5263">slide</text>
<g font-size="12" text-anchor="middle" font-weight="700">
<rect x="380" y="61" width="34" height="34" fill="#eef7f1" stroke="#1e6b43" stroke-width="2.5"/><text x="397" y="82" fill="#1e6b43">2.5</text>
<rect x="414" y="61" width="34" height="34" fill="#fdf1f3" stroke="#c8102e"/><text x="431" y="82" fill="#c8102e">−0.65</text>
<rect x="448" y="61" width="34" height="34" fill="#fdf1f3" stroke="#c8102e"/><text x="465" y="82" fill="#c8102e">−0.6</text>
<rect x="380" y="95" width="34" height="34" fill="#fdf1f3" stroke="#c8102e"/><text x="397" y="116" fill="#c8102e">−0.65</text>
<rect x="414" y="95" width="34" height="34" fill="#eef7f1" stroke="#1e6b43"/><text x="431" y="116" fill="#1e6b43">2.4</text>
<rect x="448" y="95" width="34" height="34" fill="#fdf1f3" stroke="#c8102e"/><text x="465" y="116" fill="#c8102e">−0.65</text>
<rect x="380" y="129" width="34" height="34" fill="#fdf1f3" stroke="#c8102e"/><text x="397" y="150" fill="#c8102e">−0.6</text>
<rect x="414" y="129" width="34" height="34" fill="#fdf1f3" stroke="#c8102e"/><text x="431" y="150" fill="#c8102e">−0.65</text>
<rect x="448" y="129" width="34" height="34" fill="#eef7f1" stroke="#1e6b43"/><text x="465" y="150" fill="#1e6b43">2.5</text>
</g>
<text x="498" y="98" font-size="12" fill="#1b202b">ReLU, then</text>
<text x="498" y="116" font-size="12" font-weight="700" fill="#1b202b">GAP = 7.4 / 9</text>
<text x="498" y="134" font-size="12" font-weight="700" fill="#1b202b">= 0.822</text>
<text x="20" y="214" font-size="12" fill="#a85400">top-left window (orange): (0.9 + 0.8 + 1.0) × 1 − (0.1 + 0.1 + 0.1 + 0.1) × 0.5 = 2.5</text>
<text x="20" y="236" font-size="12" fill="#4a5263">10 parameters (9 weights + 1 bias) reused at all 9 positions: 81 multiply-adds</text>
</svg>
<figcaption>One filter, nine positions. The output is large where the input looks like the kernel (the diagonal) and negative elsewhere; ReLU keeps only the matches. Global average pooling then reduces the map to one number per filter, which no longer says where the matches were.</figcaption>
</figure>

## 4. Schematic

The book's small convnet (listing 8.1) shrinks the spatial grid while widening the channels; on a $32 \times 32 \times 1$ spectrum its last feature map is $4 \times 4 \times 256$. The head then either averages each channel (GAP) or keeps every position (Flatten).

<figure class="stf">
<svg viewBox="0 0 600 292" role="img" aria-label="Input 32 by 32 by 1, Conv 64 to 30 by 30 by 64 with 640 parameters, max pool to 15 by 15 by 64, Conv 128 to 13 by 13 by 128 with 73,856 parameters, pool to 6 by 6 by 128, Conv 256 to 4 by 4 by 256 with 295,168 parameters. GAP head: average each 4 by 4 channel to 256 values, Dense 9 with 2,313 parameters. Flatten head: 4,096 values, Dense 9 with 36,873 parameters. Totals 371,977 and 406,537.">
<text x="50" y="80" text-anchor="middle" font-size="12" font-weight="700" fill="#4a5568">input</text>
<text x="148" y="76" text-anchor="middle" font-size="12" font-weight="700" fill="#005ab5">Conv 64</text>
<text x="238" y="92" text-anchor="middle" font-size="12" font-weight="700" fill="#005ab5">Pool 2</text>
<text x="308" y="92" text-anchor="middle" font-size="12" font-weight="700" fill="#005ab5">Conv 128</text>
<text x="368" y="99" text-anchor="middle" font-size="12" font-weight="700" fill="#005ab5">Pool 2</text>
<text x="420" y="99" text-anchor="middle" font-size="12" font-weight="700" fill="#005ab5">Conv 256</text>
<polygon points="16,98.0 18.8,96.0 82.8,96.0 80,98.0" fill="#f0f2f5" stroke="#4a5568" stroke-linejoin="round"/>
<polygon points="80,98.0 82.8,96.0 82.8,160.0 80,162.0" fill="#f0f2f5" stroke="#4a5568" stroke-linejoin="round"/>
<rect x="16" y="98.0" width="64" height="64" fill="#f0f2f5" stroke="#4a5568"/>
<polygon points="110,100.0 126.8,88.0 186.8,88.0 170,100.0" fill="#eef5fc" stroke="#005ab5" stroke-linejoin="round"/>
<polygon points="170,100.0 186.8,88.0 186.8,148.0 170,160.0" fill="#eef5fc" stroke="#005ab5" stroke-linejoin="round"/>
<rect x="110" y="100.0" width="60" height="60" fill="#eef5fc" stroke="#005ab5"/>
<polygon points="215,115.0 231.8,103.0 261.8,103.0 245,115.0" fill="#e3ecf7" stroke="#005ab5" stroke-linejoin="round"/>
<polygon points="245,115.0 261.8,103.0 261.8,133.0 245,145.0" fill="#e3ecf7" stroke="#005ab5" stroke-linejoin="round"/>
<rect x="215" y="115.0" width="30" height="30" fill="#e3ecf7" stroke="#005ab5"/>
<polygon points="285,117.0 304.6,103.0 330.6,103.0 311,117.0" fill="#eef5fc" stroke="#005ab5" stroke-linejoin="round"/>
<polygon points="311,117.0 330.6,103.0 330.6,129.0 311,143.0" fill="#eef5fc" stroke="#005ab5" stroke-linejoin="round"/>
<rect x="285" y="117.0" width="26" height="26" fill="#eef5fc" stroke="#005ab5"/>
<polygon points="352,124.0 371.6,110.0 383.6,110.0 364,124.0" fill="#e3ecf7" stroke="#005ab5" stroke-linejoin="round"/>
<polygon points="364,124.0 383.6,110.0 383.6,122.0 364,136.0" fill="#e3ecf7" stroke="#005ab5" stroke-linejoin="round"/>
<rect x="352" y="124.0" width="12" height="12" fill="#e3ecf7" stroke="#005ab5"/>
<polygon points="405,126.0 427.4,110.0 435.4,110.0 413,126.0" fill="#eef5fc" stroke="#005ab5" stroke-linejoin="round"/>
<polygon points="413,126.0 435.4,110.0 435.4,118.0 413,134.0" fill="#eef5fc" stroke="#005ab5" stroke-linejoin="round"/>
<rect x="405" y="126.0" width="8" height="8" fill="#eef5fc" stroke="#005ab5"/>
<g stroke="#4a5263" stroke-width="1.3">
<line x1="86" y1="130" x2="104" y2="130"/><line x1="190" y1="130" x2="209" y2="130"/><line x1="265" y1="130" x2="279" y2="130"/><line x1="334" y1="130" x2="346" y2="130"/><line x1="387" y1="130" x2="399" y2="130"/>
</g>
<g fill="#4a5263">
<path d="M102,126 L108,130 L102,134 Z"/><path d="M207,126 L213,130 L207,134 Z"/><path d="M277,126 L283,130 L277,134 Z"/><path d="M344,126 L350,130 L344,134 Z"/><path d="M397,126 L403,130 L397,134 Z"/>
</g>
<text x="50" y="186" text-anchor="middle" font-size="11.5" fill="#1b202b">32×32×1</text>
<text x="148" y="186" text-anchor="middle" font-size="11.5" fill="#1b202b">30×30×64</text>
<text x="308" y="186" text-anchor="middle" font-size="11.5" fill="#1b202b">13×13×128</text>
<text x="420" y="186" text-anchor="middle" font-size="11.5" fill="#1b202b">4×4×256</text>
<text x="148" y="203" text-anchor="middle" font-size="11.5" font-weight="700" fill="#005ab5">640</text>
<text x="308" y="203" text-anchor="middle" font-size="11.5" font-weight="700" fill="#005ab5">73,856</text>
<text x="420" y="203" text-anchor="middle" font-size="11.5" font-weight="700" fill="#005ab5">295,168</text>
<text x="238" y="166" text-anchor="middle" font-size="11.5" fill="#4a5263">15×15×64</text>
<text x="368" y="160" text-anchor="middle" font-size="11.5" fill="#4a5263">6×6×128</text>
<path d="M438,118 C448,118 448,80 460,80" fill="none" stroke="#1e6b43" stroke-width="1.5"/>
<path d="M438,124 C448,124 448,176 460,176" fill="none" stroke="#a85400" stroke-width="1.5"/>
<rect x="462" y="52" width="128" height="58" rx="6" fill="#eef7f1" stroke="#1e6b43"/>
<text x="526" y="70" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1e6b43">GAP: mean of 4×4</text>
<text x="526" y="86" text-anchor="middle" font-size="11.5" fill="#1b202b">256 → Dense 9</text>
<text x="526" y="102" text-anchor="middle" font-size="11.5" fill="#1b202b">2,313 params</text>
<rect x="462" y="148" width="128" height="58" rx="6" fill="#fff6eb" stroke="#a85400"/>
<text x="526" y="166" text-anchor="middle" font-size="11.5" font-weight="700" fill="#a85400">Flatten: keeps 4×4</text>
<text x="526" y="182" text-anchor="middle" font-size="11.5" fill="#1b202b">4,096 → Dense 9</text>
<text x="526" y="198" text-anchor="middle" font-size="11.5" fill="#1b202b">36,873 params</text>
<text x="20" y="240" font-size="12" fill="#1b202b">total: 371,977 parameters with the GAP head, 406,537 with the Flatten head</text>
<text x="20" y="260" font-size="12" fill="#1b202b">one 4×4×256 unit sees an 18×18 patch of the 32×32 input (its receptive field)</text>
<text x="20" y="280" font-size="12" fill="#4a5263">CoordConv input 32×32×4 (spectrum, u, v, r): first conv 2,368 parameters, +1,728</text>
</svg>
<figcaption>Shapes and parameter counts of the book's listing 8.1 layer stack on one $32 \times 32 \times 1$ spectrum with 9 classes (a hand count, verified in Section 9). Slab height is drawn to scale with the spatial size and depth grows with the number of channels. GAP keeps "how much" of each pattern; Flatten keeps "how much, and where", at 16 times the head's parameters.</figcaption>
</figure>

## 5. Formal definition

**Convolution.** A `Conv2D` layer with $F$ filters of size $k \times k$ on an input with $C$ channels has weights $w \in \mathbb{R}^{k \times k \times C \times F}$ and biases $b \in \mathbb{R}^F$, and computes, at output position $(i, j)$ and filter $f$,
$$y_{i,j,f} = b_f + \sum_{a=0}^{k-1}\sum_{b'=0}^{k-1}\sum_{c=1}^{C} w_{a,b',c,f}\; x_{i+a,\,j+b',\,c}.$$
It has $(k^2 C + 1)F$ parameters. With `padding="valid"` an $H \times W$ input gives $(H - k + 1) \times (W - k + 1)$ outputs; `padding="same"` adds a border of zeros so the output stays $H \times W$.

**Max pooling** with size 2 keeps the largest of each non-overlapping $2 \times 2$ block, giving $\lfloor H/2 \rfloor \times \lfloor W/2 \rfloor$; it has no parameters.

**Receptive field.** Through a stack of layers with kernel sizes $k_\ell$ and strides $s_\ell$, the patch of input that one output unit sees grows as $r_\ell = r_{\ell-1} + (k_\ell - 1)\,J_{\ell-1}$, with jump $J_\ell = J_{\ell-1}\,s_\ell$, $r_0 = J_0 = 1$.

**Heads.** For a final map $z \in \mathbb{R}^{H \times W \times F}$, **global average pooling** gives $g_f = \frac{1}{HW}\sum_{i,j} z_{i,j,f}$ ($F$ values); **Flatten** reshapes $z$ into $HWF$ values.

**CoordConv** concatenates fixed coordinate channels to the input before the first convolution. For a centred $32 \times 32$ spectrum a natural choice measures from the zero-frequency pixel: $u_{i,j} = (j - 16)/16$, $v_{i,j} = (i - 16)/16$, $r_{i,j} = \sqrt{u_{i,j}^2 + v_{i,j}^2}$. The channels have no trainable weights of their own; only the first convolution grows, from $C$ to $C + 3$ input channels.

## 6. Step-by-step derivation

**Equivariance, then invariance.**

1. Shift the input by $(\delta_i, \delta_j)$ (ignoring borders). The sum in Section 5 runs over the same weights at every position, so the output map shifts by the same amount: convolution is **translation-equivariant**. ReLU and max pooling act locally and keep this property (pooling up to its stride).
2. GAP sums over all positions, and a sum does not depend on the order of its terms. A shifted map therefore has the same average: the GAP head is (approximately) **translation-invariant**.
3. So a network of convolutions, pooling, and GAP produces nearly the same features for a pattern at radius 3 from the centre as for the same pattern at radius 12. Only the borders break the symmetry: near the edge a $3 \times 3$ window overlaps the zero padding or the image boundary, which leaks some position.

**Why that matters for spectra.** In a centred magnitude spectrum the pixel $(i, j)$ holds the frequency $(i - 16, j - 16)$; its distance from the centre is how fine the image's stripes are, and its angle is their orientation. A streak at radius 3 and a streak at radius 12 mean different images. CoordConv gives the first filters the values $(u, v, r)$ at each position, so a filter can respond differently near the centre and near the edge, and GAP can then keep that information in its averages.

<details>
<summary>Go deeper: receptive field of the book's stack, and what Flatten costs</summary>

Apply $r_\ell = r_{\ell-1} + (k_\ell - 1)J_{\ell-1}$ through conv 3 (stride 1), pool 2 (stride 2), conv 3, pool 2, conv 3: $r = 3, 4, 8, 10, 18$ with jumps $J = 1, 2, 2, 4, 4$. One unit of the $4 \times 4$ map sees an $18 \times 18$ input patch, and the four units in a row start $4$ pixels apart, so together they cover input rows and columns $0$ to $3 \times 4 + 17 = 29$. Rows and columns $30$ and $31$ reach no output at all: the second pooling floors $13$ to $6$ and drops the last row and column of the $13 \times 13$ map, which were the only units that saw them.

A Flatten head gives each of the $4 \times 4 = 16$ positions its own $256 \times 9$ weight block: $4{,}096 \times 9 + 9 = 36{,}873$ parameters, $15.9$ times GAP's $2{,}313$. It keeps position through position-specific weights, at the price of more parameters and the loss of translation invariance. CoordConv keeps position at the cost of $3 \times 9 \times 64 = 1{,}728$ extra first-layer weights in this stack.

</details>

## 7. Worked example (Project 1, hand counts on 32 × 32 × 1)

The book's listing 8.1 layer stack (three $3 \times 3$ convolutions with 64, 128, and 256 filters, two max pools, `padding="valid"`), rebuilt for one-channel $32 \times 32$ inputs and 9 classes. These are architectural counts, not training results; the Step 3 notebook builds and logs its own rungs.

| Layer | Output shape | Parameters | Multiply-adds per image |
|---|---|---:|---:|
| Conv2D 64, $3 \times 3$ | $30 \times 30 \times 64$ | 640 | 518,400 |
| MaxPooling2D 2 | $15 \times 15 \times 64$ | 0 | 0 |
| Conv2D 128, $3 \times 3$ | $13 \times 13 \times 128$ | 73,856 | 12,460,032 |
| MaxPooling2D 2 | $6 \times 6 \times 128$ | 0 | 0 |
| Conv2D 256, $3 \times 3$ | $4 \times 4 \times 256$ | 295,168 | 4,718,592 |
| GAP, then Dense 9 | $9$ | 2,313 | 2,304 |
| *or* Flatten, then Dense 9 | $9$ | 36,873 | 36,864 |

1. **Totals.** GAP head: $640 + 73{,}856 + 295{,}168 + 2{,}313 = 371{,}977$ parameters and $17{,}699{,}328$ multiply-adds per image. Flatten head: $406{,}537$ parameters. The second convolution holds only $20\%$ of the parameters but $70\%$ of the multiply-adds, because it runs on a $13 \times 13$ grid.
2. **Pooling floors.** $13 / 2 = 6.5$ rounds down to $6$: the last row and column of the $13 \times 13$ map are dropped.
3. **CoordConv.** Appending $(u, v, r)$ makes the input $32 \times 32 \times 4$; the first convolution grows to $(9 \times 4 + 1) \times 64 = 2{,}368$ parameters ($+1{,}728$) and $2{,}073{,}600$ multiply-adds ($+1{,}555{,}200$). The total becomes $373{,}705$, $0.46\%$ more than the GAP network.
4. **Position on these spectra.** The zero-frequency peak sits at $(16, 16)$, and the Step 1 augmentation table marks translations as unsafe because they move it ([Data Augmentation](data-augmentation.html)). A convnet with GAP is built to ignore exactly that kind of shift, which is the hypothesis rung 5 tests.
5. **Pixels the stack never sees.** Section 6's receptive-field count shows that input rows and columns $30$ and $31$ never reach the output: $32^2 - 30^2 = 124$ of the $1{,}024$ pixels (checked with gradients in Keras). Conjugate symmetry rescues most of them, because pixel $(i, j)$ equals pixel $((32 - i) \bmod 32, (32 - j) \bmod 32)$ in a magnitude spectrum, so row $30$ repeats row $2$. Only $8$ pixels, $4$ of the $514$ independent values, lose both copies: the highest frequencies $(\pm 14, \mp 14)$ to $(\pm 15, \mp 15)$ near two corners. With `padding="same"` every pixel is seen.

## 8. Try it: Convolution & Pooling Explorer

<section class="widget-card" data-widget="nn-conv">
  <div class="widget-head">
    <h3>Convolution &amp; Pooling Explorer</h3>
    <button type="button" class="btn-reset">Reset</button>
  </div>
  <p class="w-what">A small 8 × 8 stand-in for one of the project's spectra, with one bright streak (a bright straight line through the centre). A 3 × 3 filter (also called a kernel) slides over it and writes one number per position into the output map: large where the patch under it looks like the filter. Global average pooling (GAP) then replaces the whole map by its mean: it keeps how strongly the filter fired, not where.</p>
  <div class="w-how">
    <p class="w-how-title">How to use</p>
    <ol>
      <li>Press a streak angle, for example <b>0°</b>, then <b>45°</b>: the streak on the left turns and the output map on the right changes.</li>
      <li>Look at the output map: green cells appear where the streak runs the same way as the kernel (45° at the start).</li>
      <li>Open <i>More controls</i> to shift the pattern sideways, slide the filter one window at a time (<b>Play</b>), or change the kernel and the padding.</li>
    </ol>
    <details class="w-terms">
      <summary>Words used here (5)</summary>
      <dl>
        <dt>ReLU</dt><dd>Keeps positive values and sets negative ones to 0.</dd>
        <dt>GAP, Flatten</dt><dd>GAP (global average pooling) is the mean of each feature map; Flatten keeps every value with its position.</dd>
        <dt>Valid, same padding</dt><dd>Valid: the filter stays inside the picture, so the map shrinks to 6 × 6. Same: a border of zeros is added, so the map stays 8 × 8.</dd>
        <dt>L2 distance</dt><dd>One number for how much all the output values changed together.</dd>
        <dt>u, v, r (coordinate channels)</dt><dd>How far right and how far down a pixel is from the centre, and its distance from it; CoordConv feeds these to the network as extra input channels.</dd>
      </dl>
    </details>
  </div>
  <div class="widget-controls" role="group" aria-label="Streak angle">
    <span class="ctl-lab">Streak angle:</span>
    <button type="button" class="btn" data-nn-set="ang:0">0°</button>
    <button type="button" class="btn" data-nn-set="ang:45">45°</button>
    <button type="button" class="btn" data-nn-set="ang:90">90°</button>
    <button type="button" class="btn" data-nn-set="ang:135">135°</button>
  </div>
  <details class="w-more">
    <summary>More controls</summary>
  <div class="widget-controls" role="group" aria-label="Kernel">
    <span class="ctl-lab">Kernel:</span>
    <button type="button" class="btn" data-nn-set="ker:h">horizontal</button>
    <button type="button" class="btn" data-nn-set="ker:d">diagonal 45°</button>
    <button type="button" class="btn" data-nn-set="ker:v">vertical</button>
    <button type="button" class="btn" data-nn-set="ker:a">diagonal 135°</button>
  </div>
  <div class="widget-controls" role="group" aria-label="Padding">
    <span class="ctl-lab">Padding:</span>
    <button type="button" class="btn" data-nn-set="pad:valid">Valid, map 6 × 6 (padding="valid")</button>
    <button type="button" class="btn" data-nn-set="pad:same">Same, map 8 × 8 (padding="same")</button>
  </div>
  <div class="widget-controls">
    <div class="control-group">
      <label for="cv-shift"><span>Shift the pattern sideways (pixels):</span> <span data-nn-out="shift"></span></label>
      <input id="cv-shift" type="range" min="-2" max="2" step="1" value="0" data-nn="shift">
    </div>
  </div>
  <div class="widget-controls" role="group" aria-label="Presets">
    <button type="button" class="btn" data-nn-preset="match">Matched filter (streak and kernel at the same angle)</button>
    <button type="button" class="btn" data-nn-preset="mismatch">Wrong orientation (streak and kernel at different angles)</button>
  </div>
  <div class="widget-controls" role="group" aria-label="Slide the filter">
    <button type="button" class="btn" data-nn-step="-1">◀ Prev</button>
    <button type="button" class="btn" data-nn-play aria-pressed="false">Play</button>
    <button type="button" class="btn" data-nn-step="1">Next ▶</button>
  </div>
  <p class="nn-step" aria-live="polite"></p>
  </details>
  <div class="nn-plot" tabindex="0" aria-label="Input grid, kernel, and output map. Use the left and right arrow keys to move the filter window.">
    <svg class="nn-svg" role="img" aria-label="An 8 by 8 toy spectrum, a 3 by 3 kernel, and the ReLU output map with the current window highlighted"></svg>
  </div>
  <p class="w-legend"><span><i class="sw" style="--c:#3a3f4b"></i>darker grey: a brighter pixel</span><span><i class="sw box" style="--c:#a85400"></i>orange frame: the window under the filter</span><span><i class="sw box" style="--c:#e69f00"></i>small orange square: the centre of the spectrum</span><span><i class="sw" style="--c:#1e6b43"></i>green: the filter responded (darker is stronger)</span><span>kernel cells: 1 or −.5 (−0.5)</span></p>
  <p class="w-notice" aria-live="polite"><span class="w-notice-label">What to notice:</span> <span class="w-notice-text"></span></p>
  <details class="w-explain">
    <summary>Explain more</summary>
  <div class="widget-readout"></div>
  <p class="predict-prompt"><b>Predict:</b> The toy spectrum has its centre at $(4, 4)$ and a streak through it. Press <i>Play</i> to slide the filter. Then use <i>Shift the pattern</i>: will the GAP value change much? Will the location of the strongest response, and its coordinates $(u, v, r)$, change?</p>
  <p class="takeaway"><b>Takeaway:</b> A filter responds where the input looks like it, wherever that is. GAP keeps how strongly each filter fired but forgets where, so shifting the pattern leaves it unchanged as long as the same amount of streak stays inside the frame, away from its edge. Flatten and coordinate channels keep the location, which on a centred spectrum is the frequency.</p>
  <p class="w-why"><b>Why this matters for the project:</b> every project image is a centred Fourier magnitude spectrum, where a pixel's position is a frequency. Rungs 4 and 5 of the Step 3 ladder are convnets that end in GAP, one with coordinate channels added (CoordConv), and a Flatten head is screened against both, because GAP alone forgets that position.</p>
  </details>
</section>

## 9. Runnable Python code

<p class="code-what"><strong>What this code shows:</strong> a 3 × 3 filter by hand on a 5 × 5 input, then the parameter counts of a book-style network with a GAP head, a Flatten head, and GAP plus CoordConv.</p>

```python
import os
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "3"
import numpy as np
import keras
from keras import layers

# Section 3: a 3 x 3 diagonal detector slides over a 5 x 5 input ("valid": no padding)
x = np.array([[0.9, 0.1, 0, 0, 0], [0.1, 0.8, 0.1, 0, 0], [0, 0.1, 1.0, 0.1, 0],
              [0, 0, 0.1, 0.8, 0.1], [0, 0, 0, 0.1, 0.9]])
k = np.array([[1, -0.5, -0.5], [-0.5, 1, -0.5], [-0.5, -0.5, 1]])
out = np.array([[np.sum(x[i:i + 3, j:j + 3] * k) for j in range(3)] for i in range(3)])
relu = np.maximum(out, 0)
print("output row 0:", out[0].round(2).tolist(), " GAP after ReLU:", round(relu.mean(), 4))

# Book-style stack on one 32 x 32 x 1 spectrum, two heads
def stack(channels_in, head):
    inp = keras.Input((32, 32, channels_in))
    h = layers.Conv2D(64, 3, activation="relu")(inp)
    h = layers.MaxPooling2D(2)(h)
    h = layers.Conv2D(128, 3, activation="relu")(h)
    h = layers.MaxPooling2D(2)(h)
    h = layers.Conv2D(256, 3, activation="relu")(h)
    h = head()(h)
    return keras.Model(inp, layers.Dense(9, activation="softmax")(h))

gap = stack(1, layers.GlobalAveragePooling2D)
flat = stack(1, layers.Flatten)
coord = stack(4, layers.GlobalAveragePooling2D)   # u, v, r appended: 1 + 3 channels
print("last feature map:", gap.layers[-3].output.shape)
print(f"GAP head {gap.count_params():,} | Flatten head {flat.count_params():,} | "
      f"GAP + CoordConv {coord.count_params():,}")
# output row 0: [2.5, -0.65, -0.6]  GAP after ReLU: 0.8222
# last feature map: (None, 4, 4, 256)
# GAP head 371,977 | Flatten head 406,537 | GAP + CoordConv 373,705
```

## 10. Common misconceptions

- **"Convolutional networks are translation-invariant."** Convolutions are translation-equivariant; invariance comes from pooling, and GAP makes it nearly complete. Whether that is a virtue depends on the data: on photographs a cat is a cat anywhere, on a centred spectrum position is meaning.
- **"GAP is just a cheaper Flatten."** It throws away the spatial layout of the last feature map. The saving is real ($2{,}313$ against $36{,}873$ head parameters here), but so is the loss.
- **"CoordConv adds a learned position embedding."** The coordinate channels are fixed numbers; the only new trainable weights are the first convolution's extra input channels.
- **"`padding="same"` keeps everything the same."** It keeps the spatial size, but the border outputs now mix real pixels with padded zeros, which is one way absolute position leaks into a convnet.

## 11. Exercises

<details>
<summary>Exercise 1: Replace the first convolution by 32 filters (the rest unchanged). What are its parameters and the second convolution's?</summary>

First: $(9 \times 1 + 1) \times 32 = 320$. Second: $(9 \times 32 + 1) \times 128 = 36{,}992$, half of $73{,}856$, because its input now has 32 channels instead of 64.

</details>

<details>
<summary>Exercise 2: With `padding="same"` in all three convolutions, what is the last feature map, and how many parameters does a Flatten head then need?</summary>

$32 \to 32 \to 16 \to 16 \to 8 \to 8$: the last map is $8 \times 8 \times 256 = 16{,}384$ values, so the Flatten head needs $16{,}384 \times 9 + 9 = 147{,}465$ parameters. The convolutions keep their counts; GAP's head stays at $2{,}313$.

</details>

<details>
<summary>Exercise 3: Compute $(u, v, r)$ at the pixel $(i, j) = (16, 24)$ and at $(8, 8)$ with the convention of Section 5.</summary>

$(16, 24)$: $u = 8/16 = 0.5$, $v = 0$, $r = 0.5$ (a horizontal frequency of 8 cycles per 32 pixels). $(8, 8)$: $u = v = -0.5$, $r = \sqrt{0.5} = 0.707$ (a diagonal frequency, about $11.3$ cycles per 32 pixels).

</details>

## 12. Sources

[Chollet & Watson (2025)](../references.html#ref-chollet2025) (convolution, max pooling, the small convnet of listings 8.1 and 8.7 with global average pooling) · [Liu et al. (2018)](../references.html#ref-liu2018) (CoordConv: appending coordinate channels to convolutional layers) · [Koutini et al. (2021)](../references.html#ref-koutini2021) (frequency-aware CNNs on spectrograms) · [Islam et al. (2020)](../references.html#ref-islam2020) and [Kayhan & van Gemert (2020)](../references.html#ref-kayhan2020) (padding boundary leakage of absolute position) · [Gonzalez & Woods (2018)](../references.html#ref-gonzalez2018) (the centred 2-D Fourier spectrum, where position is frequency) · [Canziani et al. (2016)](../references.html#ref-canziani2016) (parameters and operations as separate costs) · Used in the Step 3 ladder, rungs 4 and 5, and the Flatten screen ([Step 3](../step-3.html)).
