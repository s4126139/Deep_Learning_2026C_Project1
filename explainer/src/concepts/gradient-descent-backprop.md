---
title: Gradient Descent, Mini-Batches & Backpropagation
topic: nn
step_link: step-3.html
step_label: Steps 3–5
one_line: How the chain rule turns one loss into a gradient for every weight, why a mini-batch gradient is a noisy but cheap estimate, and the 165 steps of one epoch at batch 128.
prereqs: softmax-cross-entropy, dense-layers-activations
plain: Training nudges every weight a little in the direction that lowers the error, like walking downhill in fog by feeling the slope under your feet. Backpropagation is the bookkeeping that finds that slope for every weight at once, and a mini-batch estimates it from a handful of images at a time.
---

## 1. Why it matters here

Every Step 3 run trains with **mini-batches of 128** for at most 100 epochs ([Step 3](../step-3.html) protocol), and Step 3 also screens batch 64 against 256. To read a learning curve you need to know what one "step" and one "epoch" are, why the training loss wobbles from batch to batch, and why a smaller batch gives more updates per epoch with noisier directions. Backpropagation is how Keras gets the gradient of the loss for all of a model's weights in one backward pass ([Chollet & Watson, 2025](../references.html#ref-chollet2025)).

## 2. Prerequisites

[Softmax & Cross-Entropy](softmax-cross-entropy.html) · [Dense Layers & Activation Functions](dense-layers-activations.html).

## 3. Concrete example

A two-weight chain: input $x = 1.5$, hidden value $h = w_1 x$, output $\hat{y} = w_2 h$, target $y = 2.0$, squared-error loss $L = \tfrac{1}{2}(\hat{y} - y)^2$, with $w_1 = 0.5$ and $w_2 = 2.0$. The forward pass computes values left to right; the backward pass multiplies local derivatives right to left.

<figure class="stf">
<svg viewBox="0 0 600 252" role="img" aria-label="Forward pass: x = 1.5, h = w1 x = 0.75, y-hat = w2 h = 1.5, loss 0.125 for target 2.0. Backward pass: dL/dy-hat = −0.5, dL/dh = −1.0, dL/dw2 = −0.375, dL/dw1 = −1.5. One step with learning rate 0.1 gives w1 = 0.65, w2 = 2.0375 and loss 0.00009.">
<text x="20" y="26" font-size="12.5" font-weight="700" fill="#005ab5">forward: values, left to right</text>
<text x="580" y="26" text-anchor="end" font-size="12.5" font-weight="700" fill="#a85400">backward: gradients, right to left</text>
<rect x="25" y="83" width="70" height="34" rx="6" fill="#eef5fc" stroke="#005ab5"/>
<rect x="205" y="83" width="70" height="34" rx="6" fill="#eef5fc" stroke="#005ab5"/>
<rect x="385" y="83" width="70" height="34" rx="6" fill="#eef5fc" stroke="#005ab5"/>
<rect x="515" y="83" width="70" height="34" rx="6" fill="#eef5fc" stroke="#005ab5"/>
<text x="60" y="105" text-anchor="middle" font-size="12.5" fill="#1b202b">x = 1.5</text>
<text x="240" y="105" text-anchor="middle" font-size="12.5" fill="#1b202b">h = 0.75</text>
<text x="420" y="105" text-anchor="middle" font-size="12.5" fill="#1b202b">ŷ = 1.5</text>
<text x="550" y="105" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1b202b">L = 0.125</text>
<line x1="95" y1="100" x2="197" y2="100" stroke="#005ab5" stroke-width="1.5"/>
<path d="M197,95 L205,100 L197,105 Z" fill="#005ab5"/>
<line x1="275" y1="100" x2="377" y2="100" stroke="#005ab5" stroke-width="1.5"/>
<path d="M377,95 L385,100 L377,105 Z" fill="#005ab5"/>
<line x1="455" y1="100" x2="507" y2="100" stroke="#005ab5" stroke-width="1.5"/>
<path d="M507,95 L515,100 L507,105 Z" fill="#005ab5"/>
<text x="150" y="80" text-anchor="middle" font-size="12" fill="#005ab5">× w₁</text>
<text x="330" y="80" text-anchor="middle" font-size="12" fill="#005ab5">× w₂</text>
<text x="485" y="66" text-anchor="middle" font-size="12" fill="#005ab5">½(ŷ − y)²</text>
<line x1="150" y1="100" x2="150" y2="150" stroke="#8a94a6" stroke-dasharray="3,3"/>
<line x1="330" y1="100" x2="330" y2="150" stroke="#8a94a6" stroke-dasharray="3,3"/>
<rect x="110" y="150" width="80" height="28" rx="5" fill="#f0f2f5" stroke="#4a5568"/>
<rect x="290" y="150" width="80" height="28" rx="5" fill="#f0f2f5" stroke="#4a5568"/>
<text x="150" y="169" text-anchor="middle" font-size="12" fill="#1b202b">w₁ = 0.5</text>
<text x="330" y="169" text-anchor="middle" font-size="12" fill="#1b202b">w₂ = 2.0</text>
<text x="550" y="140" text-anchor="middle" font-size="12" fill="#4a5263">target y = 2.0</text>
<text x="420" y="140" text-anchor="middle" font-size="12" font-weight="700" fill="#a85400">∂L/∂ŷ = −0.5</text>
<text x="240" y="140" text-anchor="middle" font-size="12" font-weight="700" fill="#a85400">∂L/∂h = −1.0</text>
<text x="150" y="198" text-anchor="middle" font-size="12" font-weight="700" fill="#a85400">∂L/∂w₁ = −1.0 × 1.5 = −1.5</text>
<text x="330" y="198" text-anchor="middle" font-size="12" font-weight="700" fill="#a85400">∂L/∂w₂ = −0.5 × 0.75 = −0.375</text>
<text x="20" y="236" font-size="12" fill="#1b202b">step with learning rate 0.1: w₁ → 0.5 + 0.15 = 0.65, w₂ → 2.0 + 0.0375 = 2.0375, new loss 0.00009</text>
</svg>
<figcaption>Backpropagation on a two-weight chain. Each backward quantity is the one to its right times one local derivative: $\partial L / \partial h = \partial L / \partial \hat{y} \cdot w_2$ and $\partial L / \partial w_1 = \partial L / \partial h \cdot x$.</figcaption>
</figure>

## 4. Schematic

The same descent on a real loss surface. A toy straight-line fit $\hat{y} = wx + b$ to 200 points has a bowl-shaped loss over the two weights $(w, b)$. Full-batch gradient descent follows the exact downhill direction; a mini-batch of 8 points uses an estimate of it, so its path wanders around the full-batch path.

<figure class="stf">
<svg viewBox="0 0 600 290" role="img" aria-label="Left: elliptical loss contours over the weights w and b with the minimum near w = 1.50, b = 0.51. From the start at w = −0.5, b = 2.8 the full-batch path (blue) curves smoothly to the minimum; the batch-8 path (orange) zigzags around it. Right: loss against step on a log scale; the full-batch loss falls smoothly from 0.70 to 0.047 in 40 steps, the batch-8 loss falls with jumps and ends at 0.054.">
<text x="195" y="20" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1b202b">loss surface over the two weights</text>
<text x="480" y="20" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1b202b">loss after each step</text>
<clipPath id="gd4-clip"><rect x="60" y="30" width="270" height="200"/></clipPath>
<g clip-path="url(#gd4-clip)">
<polygon points="295,208 292,209 289,209 285,208 279,206 274,203 267,200 261,196 254,191 247,186 240,180 234,174 228,169 222,163 218,157 214,152 211,148 209,144 209,140 209,138 210,136 213,135 216,135 221,136 226,138 232,141 238,144 245,148 252,153 258,158 265,164 272,170 278,176 283,181 288,187 291,192 294,197 296,201 297,204 296,206" fill="none" stroke="#c9d2de"/>
<polygon points="337,244 332,246 325,246 317,244 306,240 295,235 282,228 269,219 255,210 241,199 227,188 215,177 203,165 192,154 183,143 175,132 169,123 166,115 164,108 165,103 168,100 173,98 180,98 189,100 199,104 211,110 223,116 237,125 250,134 264,145 278,156 291,167 303,179 314,190 323,201 330,212 336,221 340,229 341,236 340,241" fill="none" stroke="#c9d2de"/>
<polygon points="387,286 379,289 368,289 354,285 338,280 319,271 299,260 278,247 256,232 234,215 213,198 192,179 173,161 156,143 142,126 130,109 121,95 115,82 113,71 114,63 119,58 127,55 138,55 151,59 168,65 186,73 206,84 227,97 249,112 271,129 292,146 313,165 332,183 349,201 364,218 375,235 384,249 390,262 392,273 391,281" fill="none" stroke="#c9d2de"/>
<polygon points="442,334 431,337 415,337 396,332 373,324 347,312 318,296 288,278 258,256 227,233 196,208 167,183 141,157 117,131 96,106 79,83 66,63 58,45 55,30 57,18 63,10 74,7 90,7 110,12 133,20 159,32 187,48 217,66 248,88 279,111 309,136 338,162 365,188 389,213 410,238 426,261 439,281 447,300 450,315 448,326" fill="none" stroke="#c9d2de"/>
<polyline points="99,41 148,53 120,89 161,72 161,92 149,123 209,95 156,127 218,100 176,137 203,133 226,126 196,151 207,148 239,136 211,158 234,144 224,156 221,162 248,148 224,160 237,152 239,157 239,158 257,150 231,172 254,157 232,172 247,162 243,164 244,167 245,168 256,163 259,163 251,166 237,185 269,160 235,177 245,168 241,174 245,172" fill="none" stroke="#a85400" stroke-width="1.6"/>
<polyline points="99,41 117,56 132,69 146,81 158,91 169,101 178,109 187,116 194,122 201,128 207,133 212,138 217,141 221,145 225,148 228,151 231,153 233,155 235,157 237,159 239,160 241,162 242,163 243,164 244,165 245,166 246,166 247,167 247,168 248,168 249,169 249,169 249,169 250,170 250,170 250,170 251,170 251,171 251,171 251,171 251,171" fill="none" stroke="#005ab5" stroke-width="2"/>
</g>
<rect x="60" y="30" width="270" height="200" fill="none" stroke="#8a94a6"/>
<circle cx="99" cy="41" r="4.5" fill="#1b202b"/>
<text x="108" y="45" font-size="11.5" fill="#1b202b" stroke="#fff" stroke-width="3" paint-order="stroke">start</text>
<circle cx="253" cy="172" r="5" fill="#1e6b43" stroke="#fff" stroke-width="1.5"/>
<text x="262" y="200" font-size="11.5" font-weight="700" fill="#1e6b43" stroke="#fff" stroke-width="3" paint-order="stroke">minimum</text>
<text x="60" y="246" text-anchor="middle" font-size="11" fill="#4a5263">−1</text>
<text x="137" y="246" text-anchor="middle" font-size="11" fill="#4a5263">0</text>
<text x="214" y="246" text-anchor="middle" font-size="11" fill="#4a5263">1</text>
<text x="291" y="246" text-anchor="middle" font-size="11" fill="#4a5263">2</text>
<text x="54" y="205" text-anchor="end" font-size="11" fill="#4a5263">0</text>
<text x="54" y="148" text-anchor="end" font-size="11" fill="#4a5263">1</text>
<text x="54" y="91" text-anchor="end" font-size="11" fill="#4a5263">2</text>
<text x="54" y="34" text-anchor="end" font-size="11" fill="#4a5263">3</text>
<text x="330" y="262" text-anchor="end" font-size="11.5" fill="#4a5263">slope w</text>
<text x="18" y="130" text-anchor="middle" font-size="11.5" fill="#4a5263" transform="rotate(-90 18 130)">intercept b</text>
<line x1="380" y1="230" x2="580" y2="230" stroke="#8a94a6"/>
<line x1="380" y1="30" x2="380" y2="230" stroke="#8a94a6"/>
<line x1="380" y1="173" x2="580" y2="173" stroke="#e3e8ef"/>
<line x1="380" y1="130" x2="580" y2="130" stroke="#e3e8ef"/>
<line x1="380" y1="73" x2="580" y2="73" stroke="#e3e8ef"/>
<polyline points="380,52 385,62 390,70 395,82 400,107 405,82 410,85 415,89 420,84 425,112 430,166 435,139 440,134 445,165 450,146 455,155 460,182 465,192 470,174 475,166 480,187 485,199 490,209 495,210 500,151 505,173 510,182 515,178 520,212 525,216 530,217 535,217 540,199 545,188 550,216 555,149 560,152 565,171 570,217 575,198 580,211" fill="none" stroke="#a85400" stroke-width="1.6"/>
<polyline points="380,52 385,66 390,79 395,93 400,106 405,118 410,130 415,141 420,151 425,161 430,170 435,178 440,185 445,191 450,196 455,200 460,204 465,207 470,209 475,212 480,213 485,215 490,216 495,216 500,217 505,218 510,218 515,218 520,219 525,219 530,219 535,219 540,219 545,219 550,219 555,219 560,219 565,220 570,220 575,220 580,220" fill="none" stroke="#005ab5" stroke-width="2"/>
<text x="374" y="177" text-anchor="end" font-size="11" fill="#4a5263">0.1</text>
<text x="374" y="134" text-anchor="end" font-size="11" fill="#4a5263">0.2</text>
<text x="374" y="77" text-anchor="end" font-size="11" fill="#4a5263">0.5</text>
<text x="374" y="34" text-anchor="end" font-size="11" fill="#4a5263">1</text>
<text x="380" y="246" text-anchor="middle" font-size="11" fill="#4a5263">0</text>
<text x="480" y="246" text-anchor="middle" font-size="11" fill="#4a5263">20</text>
<text x="580" y="246" text-anchor="middle" font-size="11" fill="#4a5263">40</text>
<text x="580" y="262" text-anchor="end" font-size="11.5" fill="#4a5263">step</text>
<line x1="60" y1="280" x2="84" y2="280" stroke="#005ab5" stroke-width="2.5"/>
<text x="90" y="284" font-size="12" fill="#005ab5">full batch (all 200 points)</text>
<line x1="280" y1="280" x2="304" y2="280" stroke="#a85400" stroke-width="2.5"/>
<text x="310" y="284" font-size="12" fill="#a85400">mini-batch of 8 points</text>
</svg>
<figcaption>Toy example (200 synthetic points, learning rate 0.8, the same data as the widget below). Both runs start at the same weights and take 40 steps. The narrow valley of the bowl is slow to descend along; the mini-batch path reaches the valley as fast but keeps jittering, so its loss wobbles from step to step.</figcaption>
</figure>

## 5. Formal definition

Training minimises the mean loss over the $N$ training images, $\mathcal{L}(\theta) = \frac{1}{N}\sum_{i=1}^{N} \ell(x_i, y_i; \theta)$, where $\theta$ collects all trainable weights. **Gradient descent** repeats
$$\theta_{t+1} = \theta_t - \alpha\, g_t,$$
with learning rate $\alpha > 0$. Full-batch descent uses the exact gradient $g_t = \nabla \mathcal{L}(\theta_t)$. **Mini-batch stochastic gradient descent** draws a batch $\mathcal{B}_t$ of $B$ images and uses
$$g_t = \frac{1}{B}\sum_{i \in \mathcal{B}_t} \nabla \ell(x_i, y_i; \theta_t),$$
an unbiased estimate of $\nabla \mathcal{L}$; $B = 1$ is plain stochastic gradient descent. An **epoch** is one pass over the shuffled training set, $\lceil N / B \rceil$ steps. **Backpropagation** computes every component of $\nabla \ell$ by the chain rule, $\frac{\partial \ell}{\partial w} = \frac{\partial \ell}{\partial u}\,\frac{\partial u}{\partial w}$ for each intermediate value $u$ that $w$ feeds, summing over all such paths, in one backward sweep from the loss to the inputs.

## 6. Step-by-step derivation

**Chain rule on Section 3.**

1. $\partial L / \partial \hat{y} = \hat{y} - y = 1.5 - 2.0 = -0.5$.
2. $\hat{y} = w_2 h$, so $\partial L / \partial w_2 = -0.5 \times h = -0.5 \times 0.75 = -0.375$ and $\partial L / \partial h = -0.5 \times w_2 = -1.0$.
3. $h = w_1 x$, so $\partial L / \partial w_1 = -1.0 \times x = -1.5$.
4. With $\alpha = 0.1$: $w_1 \leftarrow 0.5 + 0.15 = 0.65$ and $w_2 \leftarrow 2.0 + 0.0375 = 2.0375$; the new output $2.0375 \times 0.65 \times 1.5 = 1.98656$ gives $L = 9.03 \times 10^{-5}$.

**Why mini-batches are noisy.** If images are drawn independently, each per-image gradient has mean $\nabla\mathcal{L}$ and some covariance $\Sigma$, so the batch average has covariance $\Sigma / B$: its standard deviation falls like $1/\sqrt{B}$. Halving the batch from 128 to 64 makes each step about $\sqrt{2} = 1.41$ times noisier and doubles the number of steps per epoch.

<details>
<summary>Go deeper: the step-size limit on a quadratic bowl</summary>

Near a minimum $\theta^\ast$ the loss is close to $\mathcal{L}(\theta) \approx \mathcal{L}(\theta^\ast) + \tfrac{1}{2}(\theta - \theta^\ast)^\top H (\theta - \theta^\ast)$ with Hessian $H$. Full-batch descent then gives $\theta_{t+1} - \theta^\ast = (I - \alpha H)(\theta_t - \theta^\ast)$. Along an eigenvector of $H$ with eigenvalue $\lambda$ the error is multiplied by $1 - \alpha\lambda$ each step, so descent converges only when $|1 - \alpha\lambda| < 1$ for every $\lambda$, that is $\alpha < 2 / \lambda_{\max}$. The slowest direction shrinks by $1 - \alpha\lambda_{\min}$, so a large ratio $\lambda_{\max} / \lambda_{\min}$ (a narrow valley) forces slow progress. For the toy bowl above, $\lambda = 2.138$ and $0.143$, so $\alpha$ must stay below $2 / 2.138 = 0.935$; the widget's "too large" preset uses $\alpha = 1.0$ and diverges. Input normalisation exists largely to make $H$ better conditioned ([LeCun et al., 2012](../references.html#ref-lecun2012)).

Backpropagation costs about the same as one forward pass, because every local derivative is reused: the gradient with respect to each layer's input becomes the incoming signal for the layer below.

</details>

## 7. Worked example (Project 1, epochs and steps)

Step 2 fixes $N = 20{,}996$ training images. Keras shuffles them every epoch and cuts them into batches of $B$; the last batch keeps the remainder. Because $20{,}996 = 512 \times 41 + 4$, every power-of-two batch size up to 512 leaves a final batch of exactly 4 images.

| Batch size $B$ | Steps per epoch $\lceil 20{,}996 / B \rceil$ | Full batches | Last batch | Noise SD relative to $B = 128$ | Steps in 100 epochs |
|---:|---:|---:|---:|---:|---:|
| 32 | 657 | 656 | 4 | 2.00 | 65,700 |
| 64 | 329 | 328 | 4 | 1.41 | 32,900 |
| 128 | 165 | 164 | 4 | 1.00 | 16,500 |
| 256 | 83 | 82 | 4 | 0.71 | 8,300 |

1. **Batch 128 (the Step 3 protocol):** $20{,}996 / 128 = 164.03$, so one epoch is $\lceil 164.03 \rceil = 165$ steps: 164 batches of 128 ($20{,}992$ images) and one of 4.
2. **Upper bound per run:** at most 100 epochs, so at most $16{,}500$ weight updates; early stopping usually ends sooner ([Early Stopping](early-stopping.html)).
3. **The batch of 4:** its gradient averages 4 images instead of 128, so its noise is about $\sqrt{128/4} = 5.7$ times larger; it is 1 step in 165, so it barely moves the weights.

## 8. Try it: Mini-Batch Descent Explorer

<section class="widget-card" data-widget="nn-minibatch">
  <div class="widget-head">
    <h3>Mini-Batch Descent Explorer</h3>
    <button type="button" class="btn-reset">Reset</button>
  </div>
  <p class="w-what">A toy problem: fit a straight line (slope $w$, intercept $b$) to 200 points. Left: how gradient descent moves $w$ and $b$, step by step, towards the best values (green dot). Right: the loss after each step. It answers how the batch size changes the path.</p>
  <div class="w-how">
    <p class="w-how-title">How to use</p>
    <ol>
      <li>Press a batch-size button, for example <b>B = 1</b>, then <b>Full batch (200)</b>: the path on the left and the loss curve on the right are redrawn.</li>
      <li>Compare how straight or how noisy the path to the green dot is.</li>
      <li>Open <i>More controls</i> to change the learning rate, try <b>Step too large (α = 1.0)</b>, or <b>Play</b> the 60 steps one at a time.</li>
    </ol>
    <details class="w-terms">
      <summary>Words used here (6)</summary>
      <dl>
        <dt>Loss</dt><dd>How badly the line fits the points (lower is better); the grey rings join w and b values with equal loss, like height lines on a map.</dd>
        <dt>Gradient descent</dt><dd>Repeat small steps of w and b in the direction that lowers the loss.</dd>
        <dt>B (batch size)</dt><dd>How many of the 200 points are used for one step.</dd>
        <dt>Step, epoch</dt><dd>A step is one weight update from one batch; an epoch is one pass over all 200 points.</dd>
        <dt>Learning rate (α)</dt><dd>The step size of each update.</dd>
        <dt>(log)</dt><dd>Log scale: equal distances on the loss axis mean equal ratios.</dd>
      </dl>
    </details>
  </div>
  <div class="widget-controls" role="group" aria-label="Batch size">
    <button type="button" class="btn" data-nn-set="B:200">Full batch (200)</button>
    <button type="button" class="btn" data-nn-set="B:32">B = 32</button>
    <button type="button" class="btn" data-nn-set="B:8">B = 8</button>
    <button type="button" class="btn" data-nn-set="B:1">B = 1</button>
  </div>
  <details class="w-more">
    <summary>More controls</summary>
  <div class="widget-controls">
    <div class="control-group">
      <label for="mb-lr"><span>Learning rate α:</span> <span data-nn-out="lr"></span></label>
      <input id="mb-lr" type="range" min="0.05" max="1.05" step="0.05" value="0.5" data-nn="lr">
    </div>
  </div>
  <div class="widget-controls" role="group" aria-label="Presets">
    <button type="button" class="btn" data-nn-preset="big">Step too large (α = 1.0)</button>
  </div>
  <div class="widget-controls" role="group" aria-label="Descent steps">
    <button type="button" class="btn" data-nn-step="-1">◀ Prev</button>
    <button type="button" class="btn" data-nn-play aria-pressed="false">Play</button>
    <button type="button" class="btn" data-nn-step="1">Next ▶</button>
  </div>
  <p class="nn-step" aria-live="polite"></p>
  </details>
  <div class="nn-plot" tabindex="0" aria-label="Loss contours over slope w and intercept b with the descent path. Use the left and right arrow keys to step.">
    <svg class="nn-svg" role="img" aria-label="Descent path over the loss contours and the loss after each step"></svg>
  </div>
  <p class="w-legend"><span><i class="sw line" style="--c:#005ab5"></i>blue path: full batch</span><span><i class="sw line" style="--c:#a85400"></i>orange path: a smaller batch</span><span><i class="sw dot" style="--c:#1b202b"></i>black dot: the current w and b</span><span><i class="sw dot" style="--c:#1e6b43"></i>green dot: the best w and b (the minimum)</span><span><i class="sw dash" style="--c:#1e6b43"></i>green dashed: the lowest possible loss</span></p>
  <p class="w-notice" aria-live="polite"><span class="w-notice-label">What to notice:</span> <span class="w-notice-text"></span></p>
  <details class="w-explain">
    <summary>Explain more</summary>
  <div class="widget-readout"></div>
  <p class="predict-prompt"><b>Predict:</b> Switch from <i>Full batch (200)</i> to <i>B = 1</i> and press <i>Play</i>. Will the path still reach the minimum, and how many steps does one epoch take now? Then try <i>Step too large</i>.</p>
  <p class="takeaway"><b>Takeaway:</b> Smaller batches take more, cheaper, noisier steps per epoch: the path still heads downhill on average but never settles exactly. The learning rate is bounded by the steepest direction of the bowl; past $2/\lambda_{\max}$ (2 divided by that steepest curvature) every step overshoots further.</p>
  <p class="w-why"><b>Why this matters for the project:</b> every Step 3 run trains with mini-batches of 128, so one epoch on the 20,996 training images is 165 steps, each on a different random batch, which is why the training loss wobbles from batch to batch.</p>
  </details>
</section>

## 9. Runnable Python code

<p class="code-what"><strong>What this code shows:</strong> the chain rule on a two-weight example, checked against a finite difference, one descent step, and the number of steps per epoch on the training set.</p>

```python
import math
import numpy as np

# Two-layer chain from Section 3: x -> h = w1*x -> y_hat = w2*h -> L = 0.5*(y_hat - y)^2
x, y, w1, w2 = 1.5, 2.0, 0.5, 2.0
h = w1 * x
y_hat = w2 * h
L = 0.5 * (y_hat - y) ** 2
dL_dyhat = y_hat - y                    # backward pass: chain rule, output to input
dL_dw2 = dL_dyhat * h
dL_dh = dL_dyhat * w2
dL_dw1 = dL_dh * x
print(f"L = {L}, dL/dw1 = {dL_dw1}, dL/dw2 = {dL_dw2}")

# Check dL/dw1 by a central finite difference
f = lambda a: 0.5 * (w2 * a * x - y) ** 2
eps = 1e-6
print(f"finite difference dL/dw1 = {(f(w1 + eps) - f(w1 - eps)) / (2 * eps):.6f}")

# One gradient-descent step with learning rate 0.1
w1, w2 = w1 - 0.1 * dL_dw1, w2 - 0.1 * dL_dw2
print(f"after one step: w1 = {w1:.4f}, w2 = {w2:.4f}, L = {0.5 * (w2 * w1 * x - y) ** 2:.2e}")

# Steps per epoch on Project 1's 20,996 training images
for batch in (32, 64, 128, 256):
    steps = math.ceil(20996 / batch)
    print(f"batch {batch}: {steps} steps per epoch, last batch holds {20996 - (steps - 1) * batch}")
# L = 0.125, dL/dw1 = -1.5, dL/dw2 = -0.375
# finite difference dL/dw1 = -1.500000
# after one step: w1 = 0.6500, w2 = 2.0375, L = 9.03e-05
# batch 32: 657 steps per epoch, last batch holds 4
# batch 64: 329 steps per epoch, last batch holds 4
# batch 128: 165 steps per epoch, last batch holds 4
# batch 256: 83 steps per epoch, last batch holds 4
```

## 10. Common misconceptions

- **"An epoch is one weight update."** An epoch is one pass over the data; at batch 128 it is 165 updates.
- **"Mini-batch gradients are biased."** With random batches they are unbiased estimates of the full gradient; they are only noisy, with standard deviation falling like $1/\sqrt{B}$.
- **"Backpropagation is a different learning rule."** It is only the bookkeeping that computes the gradient; the rule that changes the weights is the optimiser ([Adam & Adaptive Optimisers](adam-optimisers.html)).
- **"The training loss of one batch says how the model is doing."** One batch's loss wobbles with its images; Keras reports the running mean over the epoch, and validation metrics are computed once per epoch on all $4{,}502$ validation images.

## 11. Exercises

<details>
<summary>Exercise 1: How many steps per epoch at batch 100, and how many images are in the last batch?</summary>

$\lceil 20{,}996 / 100 \rceil = \lceil 209.96 \rceil = 210$ steps; 209 full batches hold $20{,}900$ images, so the last batch holds $96$.

</details>

<details>
<summary>Exercise 2: In Section 3, use learning rate $0.5$ instead of $0.1$ for one step. What are the new weights and the new loss?</summary>

$w_1 = 0.5 + 0.5 \times 1.5 = 1.25$ and $w_2 = 2.0 + 0.5 \times 0.375 = 2.1875$. Then $\hat{y} = 2.1875 \times 1.25 \times 1.5 = 4.1016$ and $L = \tfrac{1}{2}(2.1016)^2 = 2.208$: the step overshot, and the loss rose from $0.125$.

</details>

<details>
<summary>Exercise 3: A per-image gradient component has standard deviation $0.8$. What is the standard deviation of its batch-128 average, and of its batch-32 average?</summary>

$0.8 / \sqrt{128} = 0.0707$ and $0.8 / \sqrt{32} = 0.1414$ (twice as large, because the batch is four times smaller). Sampling without replacement from $20{,}996$ images shrinks them by a further factor $\sqrt{(N - B)/(N - 1)}$: $0.9970$ at batch 128 and $0.9993$ at batch 32, which is negligible here.

</details>

## 12. Sources

[Chollet & Watson (2025)](../references.html#ref-chollet2025) (gradient descent, mini-batches, backpropagation in Keras) · [LeCun et al. (2012)](../references.html#ref-lecun2012) (efficient backpropagation, conditioning of the loss surface) · Used in the Step 3 training protocol ([Step 3](../step-3.html)).
