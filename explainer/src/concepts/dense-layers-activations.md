---
title: Dense Layers & Activation Functions
topic: nn
step_link: step-3.html
step_label: Step 3
one_line: A dense layer is one matrix product plus a bias; ReLU between layers is what stops a deep stack collapsing into a single linear map.
prereqs: vectors-dot-product-cosine, matrices-covariance-svd
plain: A dense layer multiplies its inputs by learned weights and adds them up, one sum per output unit. An activation function such as ReLU then bends the result; without that bend, stacking layers would add nothing, because a chain of straight-line maps is still a straight-line map.
---

## 1. Why it matters here

The [Step 3](../step-3.html) baseline ladder climbs from a **linear softmax on the 1,024 pixels** (rung 2) to a **one-hidden-layer dense network** (rung 3) before any convolution is tried. Each rung must earn its extra parameters, because trainable parameters are one of the two efficiency measures the project ranks. This page shows exactly what a `Dense` layer computes, how many parameters it costs on a $32 \times 32$ spectrum, and why the hidden layer only adds expressive power when an activation such as ReLU sits between the two matrix products ([Chollet & Watson, 2025](../references.html#ref-chollet2025)).

## 2. Prerequisites

[Vectors, Dot Product & Cosine](vectors-dot-product-cosine.html) · [Matrices, Covariance, Eigen & SVD](matrices-covariance-svd.html).

## 3. Concrete example

Take an input with three values $x = (0.2, 0.5, 0.9)$ and a dense layer with two units. Each unit takes one dot product of its weight row with $x$, adds its bias, and passes the result through ReLU, which keeps positive numbers and replaces negative ones by $0$.

<figure class="stf">
<svg viewBox="0 0 600 236" role="img" aria-label="A 2 by 3 weight matrix W with rows 1.0, −2.0, 0.5 and −1.0, 1.0, 1.0 multiplies the input column x = 0.2, 0.5, 0.9; adding the bias 0.1, 0.2 gives z = −0.25, 1.4; ReLU clips −0.25 to 0 and keeps 1.4.">
<text x="93" y="34" text-anchor="middle" font-size="13" font-weight="700" fill="#005ab5">W (2 × 3)</text>
<text x="213" y="34" text-anchor="middle" font-size="13" font-weight="700" fill="#4a5568">x (3 × 1)</text>
<text x="291" y="34" text-anchor="middle" font-size="13" font-weight="700" fill="#4a5568">b</text>
<text x="376" y="34" text-anchor="middle" font-size="13" font-weight="700" fill="#1b202b">z = Wx + b</text>
<text x="516" y="34" text-anchor="middle" font-size="13" font-weight="700" fill="#1b202b">h = ReLU(z)</text>
<rect x="24" y="80" width="46" height="30" fill="#eef5fc" stroke="#005ab5"/>
<rect x="70" y="80" width="46" height="30" fill="#eef5fc" stroke="#005ab5"/>
<rect x="116" y="80" width="46" height="30" fill="#eef5fc" stroke="#005ab5"/>
<rect x="24" y="110" width="46" height="30" fill="#e3ecf7" stroke="#005ab5"/>
<rect x="70" y="110" width="46" height="30" fill="#e3ecf7" stroke="#005ab5"/>
<rect x="116" y="110" width="46" height="30" fill="#e3ecf7" stroke="#005ab5"/>
<text x="47" y="100" text-anchor="middle" font-size="12.5" fill="#1b202b">1.0</text>
<text x="93" y="100" text-anchor="middle" font-size="12.5" fill="#1b202b">−2.0</text>
<text x="139" y="100" text-anchor="middle" font-size="12.5" fill="#1b202b">0.5</text>
<text x="47" y="130" text-anchor="middle" font-size="12.5" fill="#1b202b">−1.0</text>
<text x="93" y="130" text-anchor="middle" font-size="12.5" fill="#1b202b">1.0</text>
<text x="139" y="130" text-anchor="middle" font-size="12.5" fill="#1b202b">1.0</text>
<text x="176" y="115" text-anchor="middle" font-size="15" fill="#4a5263">·</text>
<rect x="190" y="65" width="46" height="30" fill="#f0f2f5" stroke="#4a5568"/>
<rect x="190" y="95" width="46" height="30" fill="#f0f2f5" stroke="#4a5568"/>
<rect x="190" y="125" width="46" height="30" fill="#f0f2f5" stroke="#4a5568"/>
<text x="213" y="85" text-anchor="middle" font-size="12.5" fill="#1b202b">0.2</text>
<text x="213" y="115" text-anchor="middle" font-size="12.5" fill="#1b202b">0.5</text>
<text x="213" y="145" text-anchor="middle" font-size="12.5" fill="#1b202b">0.9</text>
<text x="252" y="116" text-anchor="middle" font-size="15" fill="#4a5263">+</text>
<rect x="268" y="80" width="46" height="30" fill="#f0f2f5" stroke="#4a5568"/>
<rect x="268" y="110" width="46" height="30" fill="#f0f2f5" stroke="#4a5568"/>
<text x="291" y="100" text-anchor="middle" font-size="12.5" fill="#1b202b">0.1</text>
<text x="291" y="130" text-anchor="middle" font-size="12.5" fill="#1b202b">0.2</text>
<text x="330" y="116" text-anchor="middle" font-size="15" fill="#4a5263">=</text>
<rect x="346" y="80" width="60" height="30" fill="#fdf1f3" stroke="#c8102e"/>
<rect x="346" y="110" width="60" height="30" fill="#eef7f1" stroke="#1e6b43"/>
<text x="376" y="100" text-anchor="middle" font-size="12.5" font-weight="700" fill="#c8102e">−0.25</text>
<text x="376" y="130" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1e6b43">1.4</text>
<line x1="416" y1="110" x2="476" y2="110" stroke="#4a5263" stroke-width="1.5"/>
<path d="M476,105 L484,110 L476,115 Z" fill="#4a5263"/>
<text x="446" y="102" text-anchor="middle" font-size="12" font-weight="700" fill="#4a5263">ReLU</text>
<rect x="486" y="80" width="60" height="30" fill="#f0f2f5" stroke="#4a5568"/>
<rect x="486" y="110" width="60" height="30" fill="#eef7f1" stroke="#1e6b43"/>
<text x="516" y="100" text-anchor="middle" font-size="12.5" font-weight="700" fill="#4a5568">0</text>
<text x="516" y="130" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1e6b43">1.4</text>
<text x="556" y="100" font-size="11" fill="#c8102e">clipped</text>
<text x="556" y="130" font-size="11" fill="#1e6b43">kept</text>
<text x="24" y="186" font-size="12" fill="#1b202b">unit 1: 1.0 × 0.2 − 2.0 × 0.5 + 0.5 × 0.9 + 0.1 = −0.25 → ReLU gives 0</text>
<text x="24" y="208" font-size="12" fill="#1b202b">unit 2: −1.0 × 0.2 + 1.0 × 0.5 + 1.0 × 0.9 + 0.2 = 1.4 → ReLU gives 1.4</text>
<text x="24" y="230" font-size="11" fill="#4a5263">2 × 3 weights + 2 biases = 8 trainable parameters</text>
</svg>
<figcaption>One dense layer: each row of $W$ is one unit. The matrix product gives the pre-activations $z$; ReLU zeroes the negative one and passes the positive one unchanged.</figcaption>
</figure>

## 4. Schematic

Without an activation, two layers in a row are still one straight-line map. Composing $f_1(x) = 2x + 1$ and $f_2(u) = -3u + 4$ gives $f_2(f_1(x)) = -6x + 1$: depth bought nothing. Put ReLU between them and the line bends where $2x + 1$ crosses zero.

<figure class="stf">
<svg viewBox="0 0 600 250" role="img" aria-label="Left panel: linear then linear gives the single straight line −6x + 1 over x from −2 to 1. Right panel: linear, ReLU, linear gives a flat line at 4 for x below −0.5, then a line of slope −6, with a kink at x = −0.5.">
<text x="160" y="22" text-anchor="middle" font-size="13" font-weight="700" fill="#4a5568">linear → linear</text>
<text x="450" y="22" text-anchor="middle" font-size="13" font-weight="700" fill="#005ab5">linear → ReLU → linear</text>
<line x1="40" y1="155" x2="280" y2="155" stroke="#dce2eb"/>
<line x1="330" y1="155" x2="570" y2="155" stroke="#dce2eb"/>
<line x1="40" y1="200" x2="280" y2="200" stroke="#8a94a6"/>
<line x1="40" y1="45" x2="40" y2="200" stroke="#8a94a6"/>
<line x1="330" y1="200" x2="570" y2="200" stroke="#8a94a6"/>
<line x1="330" y1="45" x2="330" y2="200" stroke="#8a94a6"/>
<text x="34" y="159" text-anchor="end" font-size="11" fill="#4a5263">0</text>
<text x="34" y="121.5" text-anchor="end" font-size="11" fill="#4a5263">5</text>
<text x="34" y="84" text-anchor="end" font-size="11" fill="#4a5263">10</text>
<text x="324" y="159" text-anchor="end" font-size="11" fill="#4a5263">0</text>
<text x="324" y="121.5" text-anchor="end" font-size="11" fill="#4a5263">5</text>
<text x="324" y="84" text-anchor="end" font-size="11" fill="#4a5263">10</text>
<text x="40" y="215" text-anchor="middle" font-size="11" fill="#4a5263">−2</text>
<text x="120" y="215" text-anchor="middle" font-size="11" fill="#4a5263">−1</text>
<text x="200" y="215" text-anchor="middle" font-size="11" fill="#4a5263">0</text>
<text x="280" y="215" text-anchor="middle" font-size="11" fill="#4a5263">1</text>
<text x="330" y="215" text-anchor="middle" font-size="11" fill="#4a5263">−2</text>
<text x="410" y="215" text-anchor="middle" font-size="11" fill="#4a5263">−1</text>
<text x="490" y="215" text-anchor="middle" font-size="11" fill="#4a5263">0</text>
<text x="570" y="215" text-anchor="middle" font-size="11" fill="#4a5263">1</text>
<line x1="40" y1="57.5" x2="280" y2="192.5" stroke="#4a5568" stroke-width="2.4"/>
<polyline points="330,125 450,125 570,192.5" fill="none" stroke="#005ab5" stroke-width="2.4"/>
<circle cx="450" cy="125" r="5" fill="#c8102e" stroke="#fff" stroke-width="1.5"/>
<text x="450" y="112" text-anchor="middle" font-size="12" font-weight="700" fill="#c8102e">kink at x = −0.5</text>
<text x="150" y="80" font-size="12.5" font-weight="700" fill="#4a5568">−6x + 1</text>
<text x="352" y="146" font-size="12" fill="#005ab5">flat: ReLU outputs 0</text>
<text x="522" y="140" font-size="12" fill="#005ab5">slope −6</text>
<text x="160" y="240" text-anchor="middle" font-size="12" fill="#1b202b">one straight line, at any depth</text>
<text x="450" y="240" text-anchor="middle" font-size="12" fill="#1b202b">each ReLU adds at most one bend</text>
</svg>
<figcaption>The same two affine maps with and without ReLU between them. The input runs along the horizontal axis and the output up the vertical one. Without ReLU the composition is the line $-6x + 1$; with ReLU it is flat until $2x + 1 = 0$, then follows the slope $-6$.</figcaption>
</figure>

## 5. Formal definition

A **dense** (fully connected) layer with $n$ inputs and $m$ units maps $x \in \mathbb{R}^n$ to
$$h = \phi(z), \qquad z = Wx + b, \qquad W \in \mathbb{R}^{m \times n},\; b \in \mathbb{R}^m,$$
where $W$ holds one row of $n$ weights per unit, $b$ holds one bias per unit, $z$ is the vector of **pre-activations**, and $\phi$ is an **activation function** applied to each entry separately. The **rectified linear unit** is
$$\operatorname{ReLU}(z) = \max(0, z), \qquad \frac{d}{dz}\operatorname{ReLU}(z) = \begin{cases} 1 & z > 0 \\ 0 & z < 0. \end{cases}$$
The layer has $m(n + 1)$ trainable parameters ($mn$ weights and $m$ biases) and costs $mn$ multiply-adds per input. A network stacks such layers: $h^{(\ell)} = \phi\big(W^{(\ell)} h^{(\ell-1)} + b^{(\ell)}\big)$, with $h^{(0)} = x$; the last layer of a classifier uses softmax instead of ReLU ([Softmax & Cross-Entropy](softmax-cross-entropy.html)).

## 6. Step-by-step derivation

1. Two dense layers without an activation compute $W_2(W_1 x + b_1) + b_2$.
2. Distribute the outer product over the sum: $W_2 W_1 x + W_2 b_1 + b_2$.
3. Name the products: $W = W_2 W_1$ and $b = W_2 b_1 + b_2$. The stack is the single affine map $Wx + b$.
4. By induction, any depth of activation-free layers collapses to one affine map, and the rank of $W$ is at most the smallest layer width. For a $1{,}024 \to 128 \to 9$ stack, $W$ is a $9 \times 1{,}024$ matrix of rank at most $9$, exactly what the linear softmax rung already learns.
5. With ReLU in between, step 2 fails: $\max(0, \cdot)$ does not distribute over sums, so the composition is no longer affine.

<details>
<summary>Go deeper: ReLU networks are piecewise linear, one bend per unit in one dimension</summary>

For a scalar input $x$ and $m$ hidden ReLU units, the output is $y(x) = c + \sum_{i=1}^{m} v_i \max(0, w_i x + b_i)$. Unit $i$ is either $0$ or the line $v_i(w_i x + b_i)$, and it switches at $x = -b_i / w_i$. Between consecutive switch points every unit is fixed in its state, so $y$ is linear there; at the switch point of unit $i$ the slope of $y$ jumps by $v_i w_i$. Hence $m$ units give at most $m$ bends and $m + 1$ straight pieces, and adding units adds pieces. With enough pieces a ReLU network can follow any continuous curve on a closed interval as closely as wanted; in many input dimensions the pieces become polytopes cut out by hyperplanes $w_i^\top x + b_i = 0$.

The derivative of ReLU is $0$ for $z < 0$, so a unit whose pre-activation is negative for every training image passes no gradient back and stops learning (a "dead" unit). At exactly $z = 0$ the derivative is undefined; frameworks use $0$ there, which never matters in practice because exact zeros have probability zero for float inputs.

</details>

## 7. Worked example (Project 1, parameter counts on 32 × 32 spectra)

A `Flatten` layer turns one $32 \times 32 \times 1$ spectrum into a vector of $32 \times 32 = 1{,}024$ values. These are architectural hand counts, not training results:

1. **Linear softmax (rung 2):** one dense layer $1{,}024 \to 9$ has $1{,}024 \times 9 + 9 = 9{,}225$ trainable parameters, $0.44$ per training image ($9{,}225 / 20{,}996$).
2. **One hidden layer of width 128** (an example width; Step 3 screens several): the hidden layer has $1{,}024 \times 128 + 128 = 131{,}200$ parameters and the output layer $128 \times 9 + 9 = 1{,}161$, so the network has $132{,}361$, which is $14.3$ times the linear rung and $6.30$ parameters per training image.
3. **General width $w$:** $(1{,}024 w + w) + (9w + 9) = 1{,}034\,w + 9$ parameters and $1{,}033\,w$ multiply-adds per image.

| Hidden width $w$ | Trainable parameters | Multiply-adds per image | Parameters per training image |
|---:|---:|---:|---:|
| none (linear) | 9,225 | 9,216 | 0.44 |
| 32 | 33,097 | 33,056 | 1.58 |
| 64 | 66,185 | 66,112 | 3.15 |
| 128 | 132,361 | 132,224 | 6.30 |
| 256 | 264,713 | 264,448 | 12.61 |

The `Normalization(axis=None)` layer in front adds three non-trainable values (its mean, variance, and count; checked in Keras 3.15.1), so it changes none of these trainable counts. Without ReLU the width-128 network would spend $132{,}361$ parameters on a map that $9{,}225$ parameters express exactly (Section 6).

## 8. Try it: ReLU Kink Builder

<section class="widget-card" data-widget="nn-relu">
  <div class="widget-head">
    <h3>ReLU Kink Builder</h3>
    <button type="button" class="btn-reset">Reset</button>
  </div>
  <p class="w-what">A tiny network with one input $x$. Each dashed line is one hidden unit: a straight line, bent or not by an activation function. The thick line is their sum, the network's output. It answers what an activation adds.</p>
  <div class="w-how">
    <p class="w-how-title">How to use</p>
    <ol>
      <li>Press <b>No activation (linear)</b>, then <b>ReLU</b>: the thick output line changes from one straight line to a line with bends.</li>
      <li>Count the bends (red dots) in the thick line: one for each ReLU unit.</li>
      <li>Open <i>More controls</i> to change the number of units, pick a preset, or <b>Play</b> to add the units one at a time.</li>
    </ol>
    <details class="w-terms">
      <summary>Words used here (4)</summary>
      <dl>
        <dt>Hidden unit</dt><dd>One small calculator between input and output: it multiplies x by a weight and adds a bias, which gives a straight line.</dd>
        <dt>Activation</dt><dd>A function applied to each unit's straight line before the units are added.</dd>
        <dt>ReLU</dt><dd>Keeps positive values and sets negative ones to 0, so each unit's line bends once.</dd>
        <dt>Trainable parameters</dt><dd>The weights and biases a network learns.</dd>
      </dl>
    </details>
  </div>
  <div class="widget-controls" role="group" aria-label="Activation between the layers">
    <button type="button" class="btn" data-nn-set="act:linear">No activation (linear)</button>
    <button type="button" class="btn" data-nn-set="act:relu">ReLU</button>
  </div>
  <details class="w-more">
    <summary>More controls</summary>
  <div class="widget-controls">
    <div class="control-group">
      <label for="nr-units"><span>Hidden units in the sum:</span> <span data-nn-out="units"></span></label>
      <input id="nr-units" type="range" min="1" max="6" step="1" value="4" data-nn="units">
    </div>
  </div>
  <div class="widget-controls" role="group" aria-label="Presets">
    <button type="button" class="btn" data-nn-preset="lin">No activation (4 units)</button>
    <button type="button" class="btn" data-nn-preset="hinge">1 ReLU unit</button>
    <button type="button" class="btn" data-nn-preset="zig">4 ReLU units</button>
    <button type="button" class="btn" data-nn-preset="six">6 ReLU units</button>
  </div>
  <div class="widget-controls" role="group" aria-label="Build the sum one unit at a time">
    <button type="button" class="btn" data-nn-step="-1">◀ Prev</button>
    <button type="button" class="btn" data-nn-play aria-pressed="false">Play</button>
    <button type="button" class="btn" data-nn-step="1">Next ▶</button>
  </div>
  <p class="nn-step" aria-live="polite"></p>
  </details>
  <div class="nn-plot" tabindex="0" aria-label="Output of the network over inputs x from −3 to 3. Use the left and right arrow keys to add or remove units.">
    <svg class="nn-svg" role="img" aria-label="Each hidden unit's contribution as a thin line and their sum as a thick line"></svg>
  </div>
  <p class="w-legend"><span><i class="sw line" style="--c:#005ab5"></i>thick blue: the network's output (the sum)</span><span><i class="sw dash" style="--c:#e69f00"></i>orange dashed: a unit that is added</span><span><i class="sw dash" style="--c:#6f9fd8"></i>light blue dashed: a unit that is subtracted</span><span><i class="sw dot" style="--c:#c8102e"></i>red dot: a bend</span></p>
  <p class="w-notice" aria-live="polite"><span class="w-notice-label">What to notice:</span> <span class="w-notice-text"></span></p>
  <details class="w-explain">
    <summary>Explain more</summary>
  <div class="widget-controls">
    <div class="control-group">
      <label for="nr-h"><span>Width of a hidden layer on a real 32 × 32 spectrum (1,024 pixels; a separate count, the picture does not change):</span> <span data-nn-out="h"></span></label>
      <input id="nr-h" type="range" min="1" max="512" step="1" value="128" data-nn="h">
    </div>
  </div>
  <div class="widget-readout"></div>
  <p class="predict-prompt"><b>Predict:</b> Choose <i>No activation (4 units)</i>: four hidden units feed one output. How many bends will the output curve have? Then switch to ReLU and press <i>Play</i> to add the units one at a time.</p>
  <p class="takeaway"><b>Takeaway:</b> Without an activation, any number of units adds up to one straight line, so extra width and depth buy nothing. Each ReLU unit switches on at its own point and adds one bend, which is where a hidden layer's extra parameters become extra expressive power.</p>
  <p class="w-why"><b>Why this matters for the project:</b> the Step 3 baseline ladder climbs from a linear softmax on the 1,024 pixels (9,225 parameters) to a one-hidden-layer dense network; a hidden layer of width 128 costs 132,361 parameters, and only its activation lets it compute more than the linear model.</p>
  </details>
</section>

## 9. Runnable Python code

<p class="code-what"><strong>What this code shows:</strong> one dense layer by hand, two linear layers collapsing into a single layer, and the parameter count of a hidden layer on 1,024 inputs.</p>

```python
import numpy as np

# One dense layer: 3 inputs -> 2 ReLU units (Section 3)
x = np.array([0.2, 0.5, 0.9])
W = np.array([[1.0, -2.0, 0.5], [-1.0, 1.0, 1.0]])
b = np.array([0.1, 0.2])
z = W @ x + b
h = np.maximum(0.0, z)
print("z =", [round(float(v), 4) for v in z], " h =", [round(float(v), 4) for v in h])

# Two linear layers 1,024 -> 128 -> 9 collapse into one 9 x 1,024 layer
rng = np.random.default_rng(0)
W1, b1 = rng.normal(size=(128, 1024)), rng.normal(size=128)
W2, b2 = rng.normal(size=(9, 128)), rng.normal(size=9)
X = rng.random((5, 1024))
stacked = (X @ W1.T + b1) @ W2.T + b2
W_eq, b_eq = W2 @ W1, W2 @ b1 + b2
print("same outputs:", np.allclose(stacked, X @ W_eq.T + b_eq), " rank:", np.linalg.matrix_rank(W_eq))

# Parameter counts on Project 1's 32 x 32 = 1,024 inputs and 9 classes
for width in (0, 128):
    n = 1024 * 9 + 9 if width == 0 else (1024 * width + width) + (width * 9 + 9)
    print(f"hidden width {width}: {n:,} trainable parameters")
# z = [-0.25, 1.4]  h = [0.0, 1.4]
# same outputs: True  rank: 9
# hidden width 0: 9,225 trainable parameters
# hidden width 128: 132,361 trainable parameters
```

## 10. Common misconceptions

- **"A deeper dense network is always more expressive."** Only with a non-linearity between the layers. Activation-free layers collapse to one affine map (Section 6).
- **"ReLU is linear because each piece is a line."** It is piecewise linear: the bend at $0$ is exactly what breaks the collapse.
- **"Parameters measure computation."** For a dense layer they nearly coincide ($mn$ multiply-adds for $m(n + 1)$ parameters), but a convolution reuses each weight at every position, so its multiply-adds can exceed its parameters a thousandfold ([Parameters, FLOPs, Latency & Throughput](params-flops-latency.html)).
- **"The `Normalization` layer adds trainable parameters."** Its mean and variance are fixed by `adapt()` on the training split and stored as non-trainable weights.

## 11. Exercises

<details>
<summary>Exercise 1: How many trainable parameters has a $1{,}024 \to 64 \to 64 \to 9$ ReLU network?</summary>

Layer by layer: $1{,}024 \times 64 + 64 = 65{,}600$; $64 \times 64 + 64 = 4{,}160$; $64 \times 9 + 9 = 585$. Total $65{,}600 + 4{,}160 + 585 = 70{,}345$. The first layer holds $93\%$ of them, because it is the only one that touches all $1{,}024$ pixels.

</details>

<details>
<summary>Exercise 2: In Section 4, replace ReLU by the identity. Why does $f_2(f_1(x))$ equal $-6x + 1$, and where would a ReLU after $f_2$ bend the curve instead?</summary>

$f_2(f_1(x)) = -3(2x + 1) + 4 = -6x + 1$. A ReLU after $f_2$ gives $\max(0, -6x + 1)$, which bends where $-6x + 1 = 0$, at $x = 1/6 \approx 0.167$: positive to the left, flat at $0$ to the right.

</details>

<details>
<summary>Exercise 3: A unit has $w = 2$, $b = -1$ and output weight $v = -1.5$. Where is its bend, and by how much does it change the slope of the network output?</summary>

It switches on at $x = -b/w = 0.5$. For $x > 0.5$ it adds $-1.5(2x - 1)$, so the slope of the output changes by $v w = -3$ at $x = 0.5$.

</details>

## 12. Sources

[Chollet & Watson (2025)](../references.html#ref-chollet2025) (dense layers, ReLU, the universal workflow's baseline first) · [Canziani et al. (2016)](../references.html#ref-canziani2016) (parameter counts against accuracy) · Used in the Step 3 baseline ladder ([Step 3](../step-3.html)).
