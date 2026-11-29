---
title: Overfitting, Underfitting & Model Capacity
topic: nn
step_link: step-4.html
step_label: Steps 3–5
one_line: Reading training and validation curves, the U-shaped validation error as capacity grows, why random labels raise the error floor and make excess capacity cost more, and the book's scale-up-then-regularise workflow.
prereqs: train-val-test-generalisation, gradient-descent-backprop, label-noise
plain: A model that is too simple misses real patterns (underfitting); a model with too much capacity can memorise its training images, noise included, and do worse on new ones (overfitting). Capacity is how much a model is able to fit, roughly how large and flexible it is.
---

## 1. Why it matters here

Project 1 follows the universal workflow of [Chollet & Watson (2025)](../references.html#ref-chollet2025): beat a baseline ([Step 3](../step-3.html)), **scale up until the model overfits** ([Step 4](../step-4.html)), then **regularise and shrink** ([Step 5](../step-5.html)). Each step reads the same two signals: how well the model fits the training split, and how well it does on the validation split. Underfitting means both are poor; overfitting means training keeps improving while validation stops or gets worse. About 10% of our images carry labels close to random ([Label Noise](label-noise.html)), which changes what "good" training accuracy means and how early overfitting starts.

## 2. Prerequisites

[Train / Validation / Test Sets](train-val-test-generalisation.html) · [Gradient Descent & Backpropagation](gradient-descent-backprop.html) · [Label Noise](label-noise.html).

## 3. Concrete example

Twelve training points from a smooth curve plus noise, fitted by polynomials of three degrees (the degree is the model's capacity). A straight line misses the shape; degree 3 follows it; degree 11 passes exactly through all twelve points and swings wildly between them.

<figure class="stf">
<svg viewBox="0 0 600 236" role="img" aria-label="Three fits to the same 12 training points. Degree 1 is a straight line: training error 0.119, validation error 0.155. Degree 3 follows the curve: training 0.017, validation 0.035. Degree 11 passes through every point but oscillates: training 0.000, validation 1.36.">
<text x="107" y="28" text-anchor="middle" font-size="12.5" font-weight="700" fill="#4a5568">degree 1: underfits</text>
<text x="302" y="28" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1e6b43">degree 3: fits</text>
<text x="497" y="28" text-anchor="middle" font-size="12.5" font-weight="700" fill="#c8102e">degree 11: overfits</text>
<clipPath id="ov3-c1"><rect x="25" y="40" width="165" height="150"/></clipPath>
<rect x="25" y="40" width="165" height="150" fill="#fff" stroke="#8a94a6"/>
<line x1="25" y1="115" x2="190" y2="115" stroke="#e3e8ef"/>
<g clip-path="url(#ov3-c1)"><polyline points="25,160 27,159 30,157 32,156 35,154 38,153 40,151 42,150 45,149 48,147 50,146 52,144 55,143 58,141 60,140 62,138 65,137 68,136 70,134 72,133 75,131 78,130 80,128 82,127 85,126 88,124 90,123 92,121 95,120 98,118 100,117 102,115 105,114 108,113 110,111 112,110 115,108 118,107 120,105 122,104 125,102 128,101 130,100 132,98 135,97 138,95 140,94 142,92 145,91 148,89 150,88 152,87 155,85 158,84 160,82 162,81 165,79 168,78 170,77 172,75 175,74 178,72 180,71 182,69 185,68 188,66 190,65" fill="none" stroke="#4a5568" stroke-width="2.2"/></g>
<g fill="#005ab5"><circle cx="30" cy="129" r="3.2"/><circle cx="44" cy="153" r="3.2"/><circle cx="61" cy="169" r="3.2"/><circle cx="74" cy="144" r="3.2"/><circle cx="87" cy="136" r="3.2"/><circle cx="100" cy="118" r="3.2"/><circle cx="114" cy="108" r="3.2"/><circle cx="127" cy="85" r="3.2"/><circle cx="142" cy="58" r="3.2"/><circle cx="156" cy="80" r="3.2"/><circle cx="169" cy="77" r="3.2"/><circle cx="182" cy="95" r="3.2"/></g>
<clipPath id="ov3-c3"><rect x="220" y="40" width="165" height="150"/></clipPath>
<rect x="220" y="40" width="165" height="150" fill="#fff" stroke="#8a94a6"/>
<line x1="220" y1="115" x2="385" y2="115" stroke="#e3e8ef"/>
<g clip-path="url(#ov3-c3)"><polyline points="220,119 222,126 225,131 228,136 230,141 232,145 235,148 238,151 240,153 242,155 245,157 248,158 250,158 252,159 255,158 258,158 260,157 262,156 265,154 268,153 270,151 272,148 275,146 278,143 280,141 282,138 285,134 288,131 290,128 292,124 295,121 298,117 300,114 302,110 305,107 308,103 310,100 312,96 315,93 318,90 320,87 322,84 325,81 328,79 330,76 332,74 335,73 338,71 340,70 342,69 345,68 348,68 350,68 352,69 355,70 358,71 360,73 362,75 365,78 368,81 370,85 372,89 375,94 378,100 380,106 382,112 385,120" fill="none" stroke="#1e6b43" stroke-width="2.2"/></g>
<g fill="#005ab5"><circle cx="225" cy="129" r="3.2"/><circle cx="239" cy="153" r="3.2"/><circle cx="256" cy="169" r="3.2"/><circle cx="269" cy="144" r="3.2"/><circle cx="282" cy="136" r="3.2"/><circle cx="295" cy="118" r="3.2"/><circle cx="309" cy="108" r="3.2"/><circle cx="322" cy="85" r="3.2"/><circle cx="337" cy="58" r="3.2"/><circle cx="351" cy="80" r="3.2"/><circle cx="364" cy="77" r="3.2"/><circle cx="377" cy="95" r="3.2"/></g>
<clipPath id="ov3-c11"><rect x="415" y="40" width="165" height="150"/></clipPath>
<rect x="415" y="40" width="165" height="150" fill="#fff" stroke="#8a94a6"/>
<line x1="415" y1="115" x2="580" y2="115" stroke="#e3e8ef"/>
<g clip-path="url(#ov3-c11)"><polyline points="415,276 418,276 420,156 422,-5 425,-31 428,8 430,67 432,123 435,166 438,192 440,203 442,203 445,195 448,185 450,173 452,163 455,155 458,150 460,146 462,144 465,143 468,143 470,142 472,140 475,138 478,135 480,131 482,128 485,124 488,121 490,118 492,116 495,114 498,112 500,111 502,109 505,107 508,105 510,101 512,96 515,91 518,84 520,78 522,72 525,66 528,61 530,59 532,58 535,59 538,62 540,67 542,72 545,78 548,82 550,85 552,85 555,83 558,79 560,74 562,71 565,72 568,77 570,87 572,97 575,96 578,60 580,-46" fill="none" stroke="#c8102e" stroke-width="2.2"/></g>
<g fill="#005ab5"><circle cx="420" cy="129" r="3.2"/><circle cx="434" cy="153" r="3.2"/><circle cx="451" cy="169" r="3.2"/><circle cx="464" cy="144" r="3.2"/><circle cx="477" cy="136" r="3.2"/><circle cx="490" cy="118" r="3.2"/><circle cx="504" cy="108" r="3.2"/><circle cx="517" cy="85" r="3.2"/><circle cx="532" cy="58" r="3.2"/><circle cx="546" cy="80" r="3.2"/><circle cx="559" cy="77" r="3.2"/><circle cx="572" cy="95" r="3.2"/></g>
<text x="107" y="210" text-anchor="middle" font-size="12" fill="#1b202b">train 0.119, val 0.155</text>
<text x="302" y="210" text-anchor="middle" font-size="12" fill="#1b202b">train 0.017, val 0.035</text>
<text x="497" y="210" text-anchor="middle" font-size="12" fill="#1b202b">train 0.000, val 1.36</text>
<text x="300" y="230" text-anchor="middle" font-size="11.5" fill="#4a5263">mean squared error on the 12 training and 40 validation points (toy example)</text>
</svg>
<figcaption>Toy example: the same 12 training points (blue) and three model capacities. The training error falls every time the degree rises; the validation error, measured on 40 other points from the same curve, is lowest at degree 3 and explodes at degree 11, where the model has as many coefficients as training points.</figcaption>
</figure>

## 4. Schematic

Sweep the degree from 0 to 11 and plot both errors. Training error only falls; validation error falls, flattens, then rises. Replace one training point in twelve and four validation points in forty by random values (10% noisy labels, as in Project 1), and the validation curve sits higher everywhere and climbs faster once the degree passes its best value.

<figure class="stf">
<svg viewBox="0 0 600 272" role="img" aria-label="Error on a log scale against polynomial degree 0 to 11. Training error falls steadily from 0.38 to nearly 0. Clean validation error falls to 0.035 at degree 3, stays near 0.04 to degree 6, then rises to above 1 at degrees 10 and 11. With 10% noisy labels the validation error bottoms out at 0.164 at degree 4 and rises from degree 6.">
<text x="130" y="22" text-anchor="middle" font-size="12" font-weight="700" fill="#4a5568">underfitting</text>
<text x="292" y="22" text-anchor="middle" font-size="12" font-weight="700" fill="#1e6b43">good fit</text>
<text x="500" y="22" text-anchor="middle" font-size="12" font-weight="700" fill="#c8102e">overfitting</text>
<rect x="60" y="30" width="116" height="180" fill="#f0f2f5" opacity="0.6"/>
<rect x="408" y="30" width="162" height="180" fill="#fdf1f3" opacity="0.7"/>
<line x1="60" y1="174" x2="570" y2="174" stroke="#e3e8ef"/>
<line x1="60" y1="138" x2="570" y2="138" stroke="#e3e8ef"/>
<line x1="60" y1="102" x2="570" y2="102" stroke="#e3e8ef"/>
<line x1="60" y1="66" x2="570" y2="66" stroke="#e3e8ef"/>
<line x1="60" y1="210" x2="570" y2="210" stroke="#8a94a6"/>
<line x1="60" y1="30" x2="60" y2="210" stroke="#8a94a6"/>
<text x="54" y="214" text-anchor="end" font-size="11" fill="#4a5263">0.0001</text>
<text x="54" y="178" text-anchor="end" font-size="11" fill="#4a5263">0.001</text>
<text x="54" y="142" text-anchor="end" font-size="11" fill="#4a5263">0.01</text>
<text x="54" y="106" text-anchor="end" font-size="11" fill="#4a5263">0.1</text>
<text x="54" y="70" text-anchor="end" font-size="11" fill="#4a5263">1</text>
<text x="54" y="34" text-anchor="end" font-size="11" fill="#4a5263">10</text>
<clipPath id="ov4-clip"><rect x="60" y="30" width="512" height="182"/></clipPath>
<g clip-path="url(#ov4-clip)">
<polyline points="60,81 106,99 153,99 199,130 245,131 292,131 338,132 385,133 431,149 477,155 524,190 570,210" fill="none" stroke="#005ab5" stroke-width="2.2"/>
<polyline points="60,85 106,95 153,95 199,118 245,116 292,116 338,115 385,111 431,99 477,81 524,44 570,61" fill="none" stroke="#a85400" stroke-width="2.2"/>
<polyline points="60,82 106,89 153,89 199,94 245,94 292,94 338,90 385,90 431,74 477,72 524,16 570,3" fill="none" stroke="#c8102e" stroke-width="2" stroke-dasharray="6,4"/>
</g>
<circle cx="199" cy="118" r="5" fill="#a85400" stroke="#fff" stroke-width="1.5"/>
<circle cx="245" cy="94" r="5" fill="#c8102e" stroke="#fff" stroke-width="1.5"/>
<g font-size="11" fill="#4a5263" text-anchor="middle">
<text x="60" y="226">0</text><text x="106" y="226">1</text><text x="153" y="226">2</text><text x="199" y="226">3</text><text x="245" y="226">4</text><text x="292" y="226">5</text><text x="338" y="226">6</text><text x="385" y="226">7</text><text x="431" y="226">8</text><text x="477" y="226">9</text><text x="524" y="226">10</text><text x="570" y="226">11</text>
</g>
<text x="570" y="242" text-anchor="end" font-size="11.5" fill="#4a5263">polynomial degree (capacity)</text>
<line x1="60" y1="262" x2="84" y2="262" stroke="#005ab5" stroke-width="2.5"/>
<text x="90" y="266" font-size="12" fill="#005ab5">training error</text>
<line x1="200" y1="262" x2="224" y2="262" stroke="#a85400" stroke-width="2.5"/>
<text x="230" y="266" font-size="12" fill="#a85400">validation error</text>
<line x1="352" y1="262" x2="376" y2="262" stroke="#c8102e" stroke-width="2.5" stroke-dasharray="6,4"/>
<text x="382" y="266" font-size="12" fill="#c8102e">validation, 10% noisy labels</text>
</svg>
<figcaption>Toy example: error against capacity on a log scale (mean squared error). The dots mark the best validation degree: 3 for clean data, 4 with noisy labels, where the minimum is also more than four times higher ($0.164$ against $0.035$) because random targets cannot be predicted by any model.</figcaption>
</figure>

## 5. Formal definition

Let $\hat{R}_{\text{train}}$ and $\hat{R}_{\text{val}}$ be a model's average loss (or error rate) on the training and validation splits. The **generalisation gap** is $\hat{R}_{\text{val}} - \hat{R}_{\text{train}}$ (for accuracy, train accuracy minus validation accuracy). A model **underfits** when $\hat{R}_{\text{train}}$ is still high: it cannot represent the pattern. It **overfits** when the gap is large and growing: it fits details of the training sample, including its noise, that do not carry over. **Capacity** is how rich a family of functions the model can represent; for networks it grows with width, depth, and the number of trainable parameters, and in practice also with training time.

For squared error and a fixed input $x$ with target $y = f(x) + \varepsilon$, $\operatorname{Var}(\varepsilon) = \sigma^2$, and a model $\hat{f}$ trained on a random training sample,
$$\mathbb{E}\big[(y - \hat{f}(x))^2\big] = \underbrace{\big(f(x) - \mathbb{E}[\hat{f}(x)]\big)^2}_{\text{bias}^2} + \underbrace{\operatorname{Var}\big(\hat{f}(x)\big)}_{\text{variance}} + \underbrace{\sigma^2}_{\text{noise}}.$$

## 6. Step-by-step derivation

1. Add and subtract the average prediction $\bar{f}(x) = \mathbb{E}[\hat{f}(x)]$: $y - \hat{f} = (f - \bar{f}) + (\bar{f} - \hat{f}) + \varepsilon$.
2. Square and take expectations. The cross terms vanish: $\varepsilon$ has mean 0 and is independent of the training sample, and $\mathbb{E}[\bar{f} - \hat{f}] = 0$ by definition of $\bar{f}$.
3. What remains is bias$^2$ + variance + $\sigma^2$. Low capacity gives high bias (the straight line in Section 3 misses the curve on average); high capacity gives high variance (the degree-11 fit would change wildly with a different sample of twelve points).
4. The noise term $\sigma^2$ is a floor no model can go below. Random labels raise it: in Section 4 they raise the best validation error from $0.035$ to $0.164$.

<details>
<summary>Go deeper: what random labels do to the capacity curve</summary>

A model with enough capacity fits random labels too, but only by memorising each one, which costs capacity and buys nothing on new data. [Arpit et al. (2017)](../references.html#ref-arpit2017) show that networks learn the simple, shared patterns first and memorise noisy examples later; the shuffled-label control in Step 3 tests the other extreme, since a network trained on permuted labels should score about 11% on validation. In the polynomial toy the noisy points pull the higher-degree fits towards them, so past the best degree the validation error climbs much faster: at degree 8 it is $0.605$ with noisy labels against $0.118$ with clean ones. For classification the same effect appears in learning curves: training accuracy keeps climbing towards 100% while validation accuracy flattens, and validation loss rises as the model grows confident on the noisy validation images ([Softmax & Cross-Entropy](softmax-cross-entropy.html)). Restricting what the network memorises is the job of the Step 5 tools: early stopping ([Li et al., 2020](../references.html#ref-li2020)), cleaning, label smoothing, and augmentation.

</details>

## 7. Worked example (Project 1, capacity and the noise floor)

**Capacity per training image** (hand counts from [Dense Layers](dense-layers-activations.html) and [Convolution](conv-pooling-coordconv.html); $N = 20{,}996$ training images):

| Model (hand count) | Trainable parameters | Parameters per training image |
|---|---:|---:|
| Linear softmax on 1,024 pixels | 9,225 | 0.44 |
| One hidden layer, width 128 | 132,361 | 6.30 |
| Book's convnet stack, GAP head | 371,977 | 17.72 |

Above one parameter per image, a network can in principle store each training label. Capacity is not parameters alone, but this already says the convnet could memorise the training split, which is what Step 4 is meant to find.

**The noise floor in accuracy.** Step 2 puts $238$ of the $4{,}502$ validation images above $\tau = 2.7595$, where the 1-NN label agreement is at chance ($11.12\%$). Suppose a model classifies every other validation image correctly and scores chance on these $238$:

1. Expected misses on them: $238 \times (1 - 0.1112) = 211.5$.
2. Best expected validation accuracy: $1 - 211.5 / 4{,}502 = 95.30\%$.
3. If the same model memorised its $1{,}050$ training images above $\tau$, its training accuracy would be $100\%$, so a train–validation gap of $4.70$ percentage points comes from the noise alone, not from poor generalisation.
4. Step 1 estimates about 10% label-independent images overall; counted that way, the ceiling is about $90\% + 10\% \times 11.12\% = 91.1\%$ and the noise-only gap about $8.9$ percentage points. Both figures are arithmetic under stated assumptions, not results.

So a large train–validation accuracy gap is expected in Project 1 even for a model that generalises well on the clean images; the per-band validation accuracy (Step 3 item 7) separates the two.

## 8. Try it: Capacity Explorer

<section class="widget-card" data-widget="nn-capacity">
  <div class="widget-head">
    <h3>Capacity Explorer</h3>
    <button type="button" class="btn-reset">Reset</button>
  </div>
  <p class="w-what">Left: a curve (a polynomial) fitted to 12 training points; a higher degree lets the curve bend more. Right: its error on the training points and on 40 held-out validation points, for every degree. It answers how much capacity, or flexibility, is best.</p>
  <div class="w-how">
    <p class="w-how-title">How to use</p>
    <ol>
      <li>Drag <b>Polynomial degree (capacity)</b>: the fitted curve on the left bends more, and the dashed marker on the right moves along the two error curves.</li>
      <li>Watch the training error keep falling while the validation error falls and then rises.</li>
      <li>Open <i>More controls</i> to switch on <b>10% noisy labels</b> (some targets replaced by random values), pick a preset, or <b>Play</b> the degree from 0 to 11.</li>
    </ol>
    <details class="w-terms">
      <summary>Words used here (3)</summary>
      <dl>
        <dt>Degree, coefficients</dt><dd>Degree 1 is a straight line; each extra degree adds one adjustable number (coefficient) and one possible bend.</dd>
        <dt>Validation points</dt><dd>40 points the curve was not fitted to, used to judge it.</dd>
        <dt>Error (log)</dt><dd>Mean squared distance between the curve and the points (lower is better), on a log scale: each gridline is 10 times the one below.</dd>
      </dl>
    </details>
  </div>
  <div class="widget-controls">
    <div class="control-group">
      <label for="cp-d"><span>Polynomial degree (capacity):</span> <span data-nn-out="d"></span></label>
      <input id="cp-d" type="range" min="0" max="11" step="1" value="3" data-nn="d">
    </div>
  </div>
  <details class="w-more">
    <summary>More controls</summary>
  <div class="widget-controls" role="group" aria-label="Label noise">
    <button type="button" class="btn" data-nn-set="noise:0">Clean labels</button>
    <button type="button" class="btn" data-nn-set="noise:1">10% noisy labels</button>
  </div>
  <div class="widget-controls" role="group" aria-label="Presets">
    <button type="button" class="btn" data-nn-preset="under">Underfit (degree 1)</button>
    <button type="button" class="btn" data-nn-preset="good">Good fit (degree 3)</button>
    <button type="button" class="btn" data-nn-preset="over">Overfit (degree 11)</button>
    <button type="button" class="btn" data-nn-preset="noisy">Noisy, degree 8</button>
  </div>
  <div class="widget-controls" role="group" aria-label="Sweep the degree">
    <button type="button" class="btn" data-nn-step="-1">◀ Prev</button>
    <button type="button" class="btn" data-nn-play aria-pressed="false">Play</button>
    <button type="button" class="btn" data-nn-step="1">Next ▶</button>
  </div>
  <p class="nn-step" aria-live="polite"></p>
  </details>
  <div class="nn-plot" tabindex="0" aria-label="Fit to the training points and error curves against degree. Use the left and right arrow keys to change the degree.">
    <svg class="nn-svg" role="img" aria-label="Left: training and validation points with the fitted polynomial. Right: training and validation error against degree."></svg>
  </div>
  <p class="w-legend"><span><i class="sw dot" style="--c:#005ab5"></i>blue: training points and training error</span><span><i class="sw ring" style="--c:#a85400"></i>orange: validation points and validation error</span><span><i class="sw line" style="--c:#4a5568"></i>grey curve: below the best degree</span><span><i class="sw line" style="--c:#1e6b43"></i>green curve: the best degree</span><span><i class="sw line" style="--c:#c8102e"></i>red curve: above the best degree</span><span><i class="sw dash" style="--c:#1b202b"></i>dashed: the current degree</span></p>
  <p class="w-notice" aria-live="polite"><span class="w-notice-label">What to notice:</span> <span class="w-notice-text"></span></p>
  <details class="w-explain">
    <summary>Explain more</summary>
  <div class="widget-readout"></div>
  <p class="predict-prompt"><b>Predict:</b> Press <i>Play</i> to raise the degree from 0 to 11. At which degree is the validation error lowest? Switch on <i>10% noisy labels</i> and play again: does the best degree move, and does the lowest validation error stay the same?</p>
  <p class="takeaway"><b>Takeaway:</b> Training error always falls with capacity, so it cannot choose the capacity; the validation curve can. Random labels raise the floor that no capacity can beat (the lowest validation error any degree reaches), and every degree past the best one costs more than on clean data.</p>
  <p class="w-why"><b>Why this matters for the project:</b> Project 1 follows the same workflow, beating a baseline in Step 3 and scaling up until the model overfits in Step 4, and reads these same two signals at every step; about 10% of its images carry labels close to random, like the noisy-label setting here.</p>
  </details>
</section>

## 9. Runnable Python code

<p class="code-what"><strong>What this code shows:</strong> training and validation error of polynomial fits of growing degree on the toy data, and the validation ceiling the project's noisy images impose.</p>

```python
import numpy as np
from numpy.polynomial import legendre

# Toy regression: 12 training points, 40 validation points, true curve 0.8 sin(pi x)
rng = np.random.default_rng(7)
truth = lambda x: 0.8 * np.sin(np.pi * x)
x_tr = np.linspace(-0.92, 0.92, 12)
x_va = rng.uniform(-0.92, 0.92, 40)
y_tr = truth(x_tr) + rng.normal(0, 0.15, 12)
y_va = truth(x_va) + rng.normal(0, 0.15, 40)
for degree in (1, 3, 11):
    coef = legendre.legfit(x_tr, y_tr, degree)
    mse = lambda x, y: np.mean((legendre.legval(x, coef) - y) ** 2)
    print(f"degree {degree:2d}: train MSE {mse(x_tr, y_tr):.4f}, val MSE {mse(x_va, y_va):.4f}")

# Project 1 noise floor: 238 of 4,502 validation images above tau, labels near chance 11.12%
n_val, n_noisy, chance = 4502, 238, 0.1112
best_val = 1 - n_noisy / n_val * (1 - chance)
print(f"val accuracy if clean images were all right: {best_val:.2%}, "
      f"gap to 100% train accuracy: {(1 - best_val) * 100:.2f} pp")
# degree  1: train MSE 0.1342, val MSE 0.1364
# degree  3: train MSE 0.0180, val MSE 0.0160
# degree 11: train MSE 0.0000, val MSE 1.0392
# val accuracy if clean images were all right: 95.30%, gap to 100% train accuracy: 4.70 pp
```

## 10. Common misconceptions

- **"Overfitting means the training accuracy is too high."** Training accuracy near 100% is fine if validation accuracy is also as high as it can be; overfitting is validation getting worse while training gets better.
- **"A train–validation gap always means overfitting."** In Project 1 random labels alone create a gap of several percentage points (Section 7).
- **"More parameters always overfit more."** Capacity also depends on training time and regularisation; early stopping limits how far a large network moves from its starting point ([Early Stopping](early-stopping.html)).
- **"The best model is the one with the lowest validation loss."** Project 1 selects by validation accuracy; with noisy labels loss and accuracy can disagree about the best epoch ([Softmax & Cross-Entropy](softmax-cross-entropy.html)).

## 11. Exercises

<details>
<summary>Exercise 1: A run ends with 99.6% training and 85.0% validation accuracy. Using Section 7, how much of the 14.6 pp gap can the 238 noisy validation images explain at most?</summary>

At most $4.70$ pp if the model memorised its training noise (or about $8.9$ pp counting the broader 10% estimate). The rest, about $6$ to $10$ pp, is ordinary overfitting or errors on clean images, which the per-band validation accuracy would show.

</details>

<details>
<summary>Exercise 2: In Section 4, why does the training error at degree 11 reach (numerically) zero?</summary>

A degree-11 polynomial has 12 coefficients, as many as there are training points, so it can pass through all of them exactly (the points have distinct $x$ values, so the interpolation problem has a unique solution).

</details>

<details>
<summary>Exercise 3: Which of these suggest underfitting, which overfitting? (a) train 40%, val 39%; (b) train 98%, val 80% and falling; (c) train 70%, val 69%, both still rising when training stopped.</summary>

(a) Underfitting: both poor and equal. (b) Overfitting: a large gap with validation getting worse. (c) Under-training: neither has converged, so train longer before judging capacity.

</details>

## 12. Sources

[Chollet & Watson (2025)](../references.html#ref-chollet2025) (the universal workflow: baseline, scale up until overfitting, regularise) · [Arpit et al. (2017)](../references.html#ref-arpit2017) (simple patterns first, memorisation later) · [Li et al. (2020)](../references.html#ref-li2020) (early stopping and label noise) · [Northcutt et al. (2021)](../references.html#ref-northcutt2021pervasive) (label errors in benchmark test sets) · Steps 3–5 ([Step 4](../step-4.html)).
