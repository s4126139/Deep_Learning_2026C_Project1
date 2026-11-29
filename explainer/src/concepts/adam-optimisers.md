---
title: Adam & Adaptive Optimisers
topic: nn
step_link: step-3.html
step_label: Steps 3–5
one_line: From plain SGD to momentum, RMSprop and Adam: two running averages per weight, bias correction, and why Adam's step size ignores the scale of the gradient.
prereqs: gradient-descent-backprop
plain: An optimiser decides how big a step each weight takes during training. Adam keeps a running average of each weight's recent slopes and of their size, so it scales each weight's step by how large that weight's slopes usually are.
---

## 1. Why it matters here

The [Step 3](../step-3.html) protocol trains every rung with **Adam at learning rate $10^{-3}$** ([Kingma & Ba, 2015](../references.html#ref-kingma2015)) and Keras's default settings, and one exploratory screen compares it with RMSprop, the book's choice ([Chollet & Watson, 2025](../references.html#ref-chollet2025)). Adam is the untuned default because its step size hardly depends on how large the gradients are: a linear softmax on 1,024 pixels and a convnet produce gradients of very different sizes, yet both start with steps of about $10^{-3}$ per weight. Adam also stores two extra numbers per weight, which matters for the saved `.keras` file.

## 2. Prerequisites

[Gradient Descent, Mini-Batches & Backpropagation](gradient-descent-backprop.html).

## 3. Concrete example

One weight receives the gradients $g_1 = 0.5$ and $g_2 = 0.3$. Adam keeps a running mean of $g$ (called $m$) and of $g^2$ (called $v$), corrects both for starting at zero, and steps by their ratio.

<figure class="stf">
<svg viewBox="0 0 600 258" role="img" aria-label="Adam's first two steps for gradients 0.5 and 0.3 with learning rate 0.001: m = 0.05 then 0.075, v = 0.00025 then 0.00033975, corrected m = 0.5 then 0.3947, corrected v = 0.25 then 0.16996, step 0.001000 then 0.000957. Without bias correction the steps would be 0.003162 and 0.004069; plain SGD would step 0.0005 and 0.0003.">
<rect x="20" y="22" width="560" height="28" fill="#f0f2f5"/>
<text x="30" y="41" font-size="12.5" font-weight="700" fill="#1b202b">quantity (α = 0.001, β₁ = 0.9, β₂ = 0.999)</text>
<text x="370" y="41" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1b202b">t = 1, g = 0.5</text>
<text x="510" y="41" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1b202b">t = 2, g = 0.3</text>
<text x="30" y="70" font-size="12" fill="#1b202b">m = 0.9 m + 0.1 g</text>
<text x="370" y="70" text-anchor="middle" font-size="12" fill="#1b202b">0.05</text>
<text x="510" y="70" text-anchor="middle" font-size="12" fill="#1b202b">0.075</text>
<text x="30" y="96" font-size="12" fill="#1b202b">v = 0.999 v + 0.001 g²</text>
<text x="370" y="96" text-anchor="middle" font-size="12" fill="#1b202b">0.00025</text>
<text x="510" y="96" text-anchor="middle" font-size="12" fill="#1b202b">0.00033975</text>
<text x="30" y="122" font-size="12" fill="#1b202b">corrected m = m / (1 − 0.9<tspan baseline-shift="super" font-size="75%">t</tspan>)</text>
<text x="370" y="122" text-anchor="middle" font-size="12" fill="#1b202b">0.5 / 0.1 = 0.5</text>
<text x="510" y="122" text-anchor="middle" font-size="12" fill="#1b202b">0.075 / 0.19 = 0.3947</text>
<text x="30" y="148" font-size="12" fill="#1b202b">corrected v = v / (1 − 0.999<tspan baseline-shift="super" font-size="75%">t</tspan>)</text>
<text x="370" y="148" text-anchor="middle" font-size="12" fill="#1b202b">0.25</text>
<text x="510" y="148" text-anchor="middle" font-size="12" fill="#1b202b">0.16996</text>
<rect x="20" y="158" width="560" height="28" fill="#eef5fc"/>
<text x="30" y="177" font-size="12.5" font-weight="700" fill="#005ab5">Adam step = α · corrected m / √(corrected v)</text>
<text x="370" y="177" text-anchor="middle" font-size="12.5" font-weight="700" fill="#005ab5">0.001000</text>
<text x="510" y="177" text-anchor="middle" font-size="12.5" font-weight="700" fill="#005ab5">0.000957</text>
<text x="30" y="210" font-size="12" fill="#c8102e">without bias correction: α · m / √v</text>
<text x="370" y="210" text-anchor="middle" font-size="12" fill="#c8102e">0.003162</text>
<text x="510" y="210" text-anchor="middle" font-size="12" fill="#c8102e">0.004069</text>
<text x="30" y="236" font-size="12" fill="#4a5568">plain SGD: α · g</text>
<text x="370" y="236" text-anchor="middle" font-size="12" fill="#4a5568">0.0005</text>
<text x="510" y="236" text-anchor="middle" font-size="12" fill="#4a5568">0.0003</text>
<line x1="20" y1="192" x2="580" y2="192" stroke="#d6dce6"/>
</svg>
<figcaption>Adam's first two updates of one weight. After correction the first step is exactly $\alpha = 0.001$, whatever the size of $g_1$. Without correction the zero start makes $\sqrt{v}$ too small, and the first step is $0.1 / \sqrt{0.001} = 3.16$ times too large.</figcaption>
</figure>

## 4. Schematic

Multiply the loss by $0.01$: every gradient shrinks a hundredfold. Plain SGD's steps shrink with it and the run stalls; Adam divides by the root mean square of the gradient, so the factor cancels and its path is unchanged.

<figure class="stf">
<svg viewBox="0 0 600 258" role="img" aria-label="Two panels with the same elliptical loss contours, 40 steps each from the start at x = −4.5, y = 1. Left, the loss as given: SGD (grey) zigzags across the narrow valley and reaches the minimum; Adam (blue) curves to the minimum. Right, the same loss multiplied by 0.01: SGD barely leaves the start, while Adam's path is identical to the left panel.">
<text x="165" y="22" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1b202b">loss as given</text>
<text x="455" y="22" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1b202b">same loss × 0.01</text>
<clipPath id="ad4-clip-a"><rect x="40" y="40" width="250" height="170"/></clipPath>
<clipPath id="ad4-clip-b"><rect x="330" y="40" width="250" height="170"/></clipPath>
<g clip-path="url(#ad4-clip-a)">
<polygon points="271,133 270,130 268,127 266,125 262,123 257,121 252,119 245,118 239,118 232,117 226,118 219,118 213,119 208,121 203,123 199,125 196,127 194,130 194,133 194,135 196,138 199,140 203,143 208,145 213,146 219,147 226,148 232,148 239,148 245,147 252,146 257,145 262,143 266,140 268,138 270,135" fill="none" stroke="#c9d2de"/>
<polygon points="309,133 308,127 305,122 299,117 291,113 282,109 271,106 259,104 246,102 232,102 219,102 206,104 194,106 183,109 173,113 166,117 160,122 157,127 155,133 157,138 160,143 166,148 173,153 183,156 194,159 206,162 219,163 232,164 246,163 259,162 271,159 282,156 291,153 299,148 305,143 308,138" fill="none" stroke="#c9d2de"/>
<polygon points="354,133 352,124 347,116 338,108 325,101 310,95 293,90 274,87 253,85 232,84 211,85 191,87 171,90 154,95 139,101 127,108 118,116 113,124 111,133 113,141 118,149 127,157 139,164 154,170 171,175 191,179 211,181 232,182 253,181 274,179 293,175 310,170 325,164 338,157 347,149 352,141" fill="none" stroke="#c9d2de"/>
<polygon points="404,133 402,121 394,109 381,98 364,88 343,80 318,73 291,68 262,65 232,64 202,65 173,68 146,73 122,80 101,88 83,98 71,109 63,121 60,133 63,145 71,156 83,167 101,177 122,186 146,193 173,198 202,201 232,202 262,201 291,198 318,193 343,186 364,177 381,167 394,156 402,145" fill="none" stroke="#c9d2de"/>
<polyline points="59,55 71,191 83,89 93,165 103,108 112,151 120,119 128,143 135,125 142,139 149,128 154,136 160,130 165,135 170,131 174,134 178,132 182,133 185,132 189,133 192,132 195,133 197,133 200,133 202,133 204,133 206,133 208,133 210,133 211,133 213,133 214,133 215,133 217,133 218,133 219,133 220,133 221,133 221,133 222,133 223,133" fill="none" stroke="#4a5568" stroke-width="1.8"/>
<polyline points="59,55 71,79 82,101 94,123 105,141 116,156 128,166 139,170 149,170 160,166 170,160 180,152 190,144 199,135 208,127 216,120 224,115 231,112 237,111 243,112 248,115 252,119 256,124 259,129 262,134 263,138 264,142 265,144 265,145 264,145 263,144 262,141 260,139 258,135 256,132 253,129 251,127 248,126 245,125 243,125 240,126" fill="none" stroke="#005ab5" stroke-width="2"/>
</g>
<g clip-path="url(#ad4-clip-b)">
<polygon points="561,133 560,130 558,127 556,125 552,123 547,121 542,119 535,118 529,118 522,117 516,118 509,118 503,119 498,121 493,123 489,125 486,127 484,130 484,133 484,135 486,138 489,140 493,143 498,145 503,146 509,147 516,148 522,148 529,148 535,147 542,146 547,145 552,143 556,140 558,138 560,135" fill="none" stroke="#c9d2de"/>
<polygon points="599,133 598,127 595,122 589,117 581,113 572,109 561,106 549,104 536,102 522,102 509,102 496,104 484,106 473,109 463,113 456,117 450,122 447,127 445,133 447,138 450,143 456,148 463,153 473,156 484,159 496,162 509,163 522,164 536,163 549,162 561,159 572,156 581,153 589,148 595,143 598,138" fill="none" stroke="#c9d2de"/>
<polygon points="644,133 642,124 637,116 628,108 615,101 600,95 583,90 564,87 543,85 522,84 501,85 481,87 461,90 444,95 429,101 417,108 408,116 403,124 401,133 403,141 408,149 417,157 429,164 444,170 461,175 481,179 501,181 522,182 543,181 564,179 583,175 600,170 615,164 628,157 637,149 642,141" fill="none" stroke="#c9d2de"/>
<polygon points="694,133 692,121 684,109 671,98 654,88 633,80 608,73 581,68 552,65 522,64 492,65 463,68 436,73 412,80 391,88 373,98 361,109 353,121 350,133 353,145 361,156 373,167 391,177 412,186 436,193 463,198 492,201 522,202 552,201 581,198 608,193 633,186 654,177 671,167 684,156 692,145" fill="none" stroke="#c9d2de"/>
<polyline points="349,55 349,57 349,58 350,59 350,61 350,62 350,63 350,64 350,66 350,67 350,68 351,69 351,70 351,71 351,72 351,73 351,74 351,75 351,76 352,77 352,78 352,79 352,80 352,81 352,82 352,83 352,84 352,85 353,86 353,86 353,87 353,88 353,89 353,90 353,90 353,91 354,92 354,93 354,93 354,94 354,95" fill="none" stroke="#4a5568" stroke-width="1.8"/>
<polyline points="349,55 361,79 372,101 384,123 395,141 406,156 418,166 429,170 439,170 450,166 460,160 470,152 480,144 489,135 498,127 506,120 514,115 521,112 527,111 533,112 538,115 542,119 546,124 549,129 552,134 553,138 554,142 555,144 555,145 554,145 553,144 552,141 550,139 548,135 546,132 543,129 541,127 538,126 535,125 533,125 530,126" fill="none" stroke="#005ab5" stroke-width="2"/>
</g>
<rect x="40" y="40" width="250" height="170" fill="none" stroke="#8a94a6"/>
<rect x="330" y="40" width="250" height="170" fill="none" stroke="#8a94a6"/>
<circle cx="59" cy="55" r="4.5" fill="#1b202b"/>
<circle cx="349" cy="55" r="4.5" fill="#1b202b"/>
<text x="68" y="52" font-size="11.5" fill="#1b202b" stroke="#fff" stroke-width="3" paint-order="stroke">start</text>
<text x="362" y="52" font-size="11.5" fill="#1b202b" stroke="#fff" stroke-width="3" paint-order="stroke">start</text>
<circle cx="232" cy="133" r="4.5" fill="#1e6b43" stroke="#fff" stroke-width="1.5"/>
<circle cx="522" cy="133" r="4.5" fill="#1e6b43" stroke="#fff" stroke-width="1.5"/>
<text x="232" y="200" text-anchor="middle" font-size="11.5" fill="#1e6b43" stroke="#fff" stroke-width="3" paint-order="stroke">minimum (0, 0)</text>
<text x="522" y="200" text-anchor="middle" font-size="11.5" fill="#1e6b43" stroke="#fff" stroke-width="3" paint-order="stroke">minimum (0, 0)</text>
<text x="338" y="202" font-size="11.5" font-weight="700" fill="#4a5568" stroke="#fff" stroke-width="3" paint-order="stroke">SGD barely moves</text>
<line x1="40" y1="236" x2="64" y2="236" stroke="#4a5568" stroke-width="2.5"/>
<text x="70" y="240" font-size="12" fill="#4a5568">SGD, α = 0.07</text>
<line x1="190" y1="236" x2="214" y2="236" stroke="#005ab5" stroke-width="2.5"/>
<text x="220" y="240" font-size="12" fill="#005ab5">Adam, α = 0.3</text>
<text x="580" y="240" text-anchor="end" font-size="11.5" fill="#4a5263">loss ½(x² + 25y²), 40 steps each</text>
</svg>
<figcaption>Toy example: a narrow valley $\tfrac{1}{2}(x^2 + 25y^2)$, 40 steps from the same start. On the left both optimisers reach the minimum. On the right the loss is multiplied by $0.01$: SGD needs a learning rate 100 times larger to recover, while Adam's path is unchanged step for step.</figcaption>
</figure>

## 5. Formal definition

Let $g_t$ be the mini-batch gradient at step $t$ for one weight $\theta$ (every weight runs its own copy of these formulas), $\alpha$ the learning rate, and $m_0 = v_0 = 0$.

- **SGD:** $\theta_{t+1} = \theta_t - \alpha g_t$.
- **Momentum** ($\beta \approx 0.9$): $u_t = \beta u_{t-1} + g_t$, $\theta_{t+1} = \theta_t - \alpha u_t$.
- **RMSprop** ($\rho \approx 0.9$): $s_t = \rho s_{t-1} + (1 - \rho) g_t^2$, $\theta_{t+1} = \theta_t - \alpha\, g_t / (\sqrt{s_t} + \epsilon)$.
- **Adam** combines both running means:
$$m_t = \beta_1 m_{t-1} + (1 - \beta_1) g_t, \qquad v_t = \beta_2 v_{t-1} + (1 - \beta_2) g_t^2,$$
$$\hat{m}_t = \frac{m_t}{1 - \beta_1^{\,t}}, \qquad \hat{v}_t = \frac{v_t}{1 - \beta_2^{\,t}}, \qquad \theta_{t+1} = \theta_t - \alpha\,\frac{\hat{m}_t}{\sqrt{\hat{v}_t} + \epsilon}.$$
Here $m_t$ is the **first moment** (a running mean of the gradient), $v_t$ the **second moment** (a running mean of its square), $\hat{m}_t$ and $\hat{v}_t$ their **bias-corrected** versions, and $\epsilon$ a small constant against division by zero. Keras 3.15.1 defaults: $\alpha = 0.001$, $\beta_1 = 0.9$, $\beta_2 = 0.999$, $\epsilon = 10^{-7}$.

## 6. Step-by-step derivation

**Why bias correction.** Unroll the recursion from $m_0 = 0$: $m_t = (1 - \beta_1)\sum_{i=1}^{t} \beta_1^{\,t-i} g_i$. If the gradients have a constant mean $\mu$, then $\mathbb{E}[m_t] = (1 - \beta_1)\mu \sum_{i=1}^{t}\beta_1^{\,t-i} = \mu(1 - \beta_1^{\,t})$: the zero start biases $m_t$ towards $0$ by exactly the factor $1 - \beta_1^{\,t}$. Dividing by it removes the bias; the same argument with $g^2$ gives $\hat{v}_t$.

**Why the first step is $\alpha$.** At $t = 1$: $\hat{m}_1 = \dfrac{(1 - \beta_1) g_1}{1 - \beta_1} = g_1$ and $\hat{v}_1 = g_1^2$, so the step is $\alpha\, g_1 / |g_1| = \alpha\,\operatorname{sign}(g_1)$ (up to $\epsilon$).

**Scale invariance.** Replace every gradient by $c\,g_t$ with $c > 0$. Then $\hat{m}_t \to c\,\hat{m}_t$ and $\sqrt{\hat{v}_t} \to c\sqrt{\hat{v}_t}$, so their ratio, and therefore every step, is unchanged (while $\epsilon$ stays negligible). SGD's step $\alpha c\,g_t$ scales with $c$.

<details>
<summary>Go deeper: Adam's steps are bounded, and what that means for the learning rate</summary>

Because $\hat{m}_t$ averages the same gradients that $\hat{v}_t$ averages the squares of, the Cauchy–Schwarz inequality bounds the ratio: with weights $w_i$ that sum to 1, $\big|\sum_i w_i g_i\big| \le \sqrt{\sum_i w_i g_i^2}$. With Adam's two different decay rates the bound holds only approximately, so a single step rarely exceeds a small multiple of $\alpha$. The learning rate therefore sets the size of each weight's step in parameter units, not in gradient units, which is why one value ($10^{-3}$) works across very different models. The cost is that Adam does not slow down much by itself near a minimum: when the gradient is mostly noise, $\hat{m}_t$ shrinks relative to $\sqrt{\hat{v}_t}$, but the steps stay a sizeable fraction of $\alpha$ and keep jittering. Learning-rate schedules (a Step 5 option) shrink $\alpha$ late in training for that reason.

Without bias correction the first step is $\alpha (1 - \beta_1)/\sqrt{1 - \beta_2} = \alpha \times 0.1/0.0316 = 3.16\,\alpha$, and because $v$ warms up much more slowly than $m$ ($\beta_2$ is closer to 1), the excess grows for the first few steps ($4.07\,\alpha$ at $t = 2$ in Section 3).

</details>

## 7. Worked example (Project 1, Adam at learning rate $10^{-3}$, batch 128)

1. **Steps.** One epoch at batch 128 is $165$ updates ([Gradient Descent](gradient-descent-backprop.html)), so Adam's step counter $t$ reaches $165$ after the first epoch and at most $16{,}500$ after 100 epochs.
2. **How long bias correction matters.** $1 - 0.9^{t}$ is $1.0000$ to four decimals after one epoch. $1 - 0.999^{t}$ is only $0.1522$ after one epoch, $0.8081$ after ten ($t = 1{,}650$), and $1.0000$ after 100: the second moment is still being corrected well into training.
3. **First step.** Every weight moves by $\alpha = 0.001$ in the first update, whether its gradient is large (first-layer weights fed by bright low-frequency pixels) or tiny.
4. **Memory and file size.** Adam stores $m$ and $v$ for each trainable weight. For the 132,361-parameter dense network of [Dense Layers](dense-layers-activations.html) that is $264{,}722$ extra float32 values. In Keras 3.15.1, saving a compiled model also writes these optimiser variables into the `.keras` file: on a throwaway copy of that network, the file was $546{,}703$ bytes untrained and uncompiled, and $1{,}611{,}620$ bytes after one Adam epoch, about $2.9$ times larger. The `.keras` size is a Step 1 cost indicator, so how the final file is saved matters.

## 8. Try it: Optimiser Race

<section class="widget-card" data-widget="nn-optim">
  <div class="widget-head">
    <h3>Optimiser Race on a Narrow Valley</h3>
    <button type="button" class="btn-reset">Reset</button>
  </div>
  <p class="w-what">Four optimisers, rules that turn a gradient into a step downhill (SGD, Momentum, RMSprop and Adam), start at the same point of the same loss surface, a narrow valley, and take 60 steps. It answers which rules are thrown off when every gradient is multiplied by a constant, and which are not.</p>
  <div class="w-how">
    <p class="w-how-title">How to use</p>
    <ol>
      <li>Press <b>Gradients × 10</b> (every gradient, and the loss, becomes 10 times larger): the grey SGD and orange Momentum paths change.</li>
      <li>Compare with <b>Gradients × 1</b>: the green RMSprop and blue Adam paths stay exactly the same.</li>
      <li>Open <i>More controls</i> to replay the race step by step (<b>Play</b>), change all four learning rates, or switch off Adam's start-up (bias) correction.</li>
    </ol>
    <details class="w-terms">
      <summary>Words used here (5)</summary>
      <dl>
        <dt>Loss, grey ellipses</dt><dd>The loss is the height of the surface; each grey ellipse joins points of equal loss, and the minimum is the green ring at (0, 0).</dd>
        <dt>Gradient</dt><dd>The direction uphill and how steep it is; each rule steps against it.</dd>
        <dt>SGD, Momentum</dt><dd>Step size proportional to the gradient (Momentum also keeps 0.9 of its previous step).</dd>
        <dt>RMSprop, Adam</dt><dd>Step divided by the typical recent size of the gradient (its running root mean square).</dd>
        <dt>Learning rate (α)</dt><dd>The step size of each update.</dd>
      </dl>
    </details>
  </div>
  <div class="widget-controls" role="group" aria-label="Gradient scale">
    <button type="button" class="btn" data-nn-set="scale:0.01">Gradients × 0.01</button>
    <button type="button" class="btn" data-nn-set="scale:1">Gradients × 1</button>
    <button type="button" class="btn" data-nn-set="scale:10">Gradients × 10</button>
  </div>
  <details class="w-more">
    <summary>More controls</summary>
  <div class="widget-controls" role="group" aria-label="Adam bias correction">
    <button type="button" class="btn" data-nn-set="bias:on">Adam start-up (bias) correction: on</button>
    <button type="button" class="btn" data-nn-set="bias:off">Adam start-up (bias) correction: off</button>
  </div>
  <div class="widget-controls">
    <div class="control-group">
      <label for="op-k"><span>Learning-rate multiplier (all four):</span> <span data-nn-out="k"></span></label>
      <input id="op-k" type="range" min="0.25" max="2" step="0.05" value="1" data-nn="k">
    </div>
  </div>
  <div class="widget-controls" role="group" aria-label="Optimisation steps">
    <button type="button" class="btn" data-nn-step="-1">◀ Prev</button>
    <button type="button" class="btn" data-nn-play aria-pressed="false">Play</button>
    <button type="button" class="btn" data-nn-step="1">Next ▶</button>
  </div>
  <p class="nn-step" aria-live="polite"></p>
  </details>
  <div class="nn-plot" tabindex="0" aria-label="Paths of four optimisers on the contours of the loss. Use the left and right arrow keys to step.">
    <svg class="nn-svg" role="img" aria-label="Contours of the loss one half of x squared plus 25 y squared, with the paths of SGD, momentum, RMSprop and Adam"></svg>
  </div>
  <div class="nn-legend"><span><i style="border-color:#4a5568"></i>SGD (learning rate α = 0.07)</span><span><i style="border-color:#a85400"></i>Momentum 0.9 (α = 0.02)</span><span><i style="border-color:#1e6b43"></i>RMSprop (α = 0.15)</span><span><i style="border-color:#005ab5"></i>Adam (α = 0.3)</span><span>dots: where each optimiser is now; black dot: the start</span></div>
  <p class="w-notice" aria-live="polite"><span class="w-notice-label">What to notice:</span> <span class="w-notice-text"></span></p>
  <details class="w-explain">
    <summary>Explain more</summary>
  <div class="widget-readout"></div>
  <p class="predict-prompt"><b>Predict:</b> Press <i>Play</i> on the default, then choose <i>Gradients × 0.01</i> and <i>Gradients × 10</i>. Which optimisers change behaviour, and which trace exactly the same path? Finally switch Adam's start-up (bias) correction off and watch its first steps.</p>
  <p class="takeaway"><b>Takeaway:</b> SGD and momentum step in gradient units, so rescaling the loss stalls or explodes them. RMSprop and Adam divide by the running root mean square of the gradient, so their paths do not change at all. That is why Adam at $10^{-3}$ is a safe untuned default; it is not a guarantee of the fastest descent.</p>
  <p class="w-why"><b>Why this matters for the project:</b> the Step 3 protocol trains every rung with Adam at learning rate 10⁻³ without tuning (this toy valley uses α = 0.3). That is safe because a linear softmax on 1,024 pixels and a convnet produce gradients of very different sizes, and Adam's step size hardly depends on them.</p>
  </details>
</section>

## 9. Runnable Python code

<p class="code-what"><strong>What this code shows:</strong> two Adam updates by hand checked against Keras, and how the bias-correction terms fade over the first steps.</p>

```python
import os
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "3"
import numpy as np
import keras

# Adam by hand for one weight, gradients 0.5 then 0.3 (Keras defaults)
lr, b1, b2, eps = 1e-3, 0.9, 0.999, 1e-7
theta, m, v = 0.0, 0.0, 0.0
for t, g in enumerate([0.5, 0.3], start=1):
    m = b1 * m + (1 - b1) * g
    v = b2 * v + (1 - b2) * g * g
    m_hat, v_hat = m / (1 - b1**t), v / (1 - b2**t)
    step = lr * m_hat / (np.sqrt(v_hat) + eps)
    theta -= step
    print(f"t={t}: m={m:.5f} v={v:.8f} m_hat={m_hat:.4f} v_hat={v_hat:.5f} step={step:.6f}")

# The same two updates with keras.optimizers.Adam
w = keras.Variable(np.zeros(1, dtype="float32"))
opt = keras.optimizers.Adam(learning_rate=1e-3)
for g in (0.5, 0.3):
    opt.apply_gradients([(np.array([g], dtype="float32"), w)])
print("by hand:", round(theta, 6), " keras:", round(float(w.numpy()[0]), 6))

# Bias-correction denominators at batch 128 (165 steps per epoch)
for t in (1, 165, 1650, 16500):
    print(f"step {t}: 1-b1^t = {1 - b1**t:.4f}, 1-b2^t = {1 - b2**t:.4f}")
# t=1: m=0.05000 v=0.00025000 m_hat=0.5000 v_hat=0.25000 step=0.001000
# t=2: m=0.07500 v=0.00033975 m_hat=0.3947 v_hat=0.16996 step=0.000957
# by hand: -0.001957  keras: -0.001957
# step 1: 1-b1^t = 0.1000, 1-b2^t = 0.0010
# step 165: 1-b1^t = 1.0000, 1-b2^t = 0.1522
# step 1650: 1-b1^t = 1.0000, 1-b2^t = 0.8081
# step 16500: 1-b1^t = 1.0000, 1-b2^t = 1.0000
```

## 10. Common misconceptions

- **"Adam adapts the learning rate automatically, so it needs no tuning."** It adapts the per-weight scale of the step; $\alpha$ still sets its size, and too large an $\alpha$ still oscillates or diverges.
- **"Bias correction is a minor detail."** Without it the first steps are about three to four times too large ($3.16\,\alpha$, then $4.07\,\alpha$ in Section 3).
- **"Momentum and Adam's $\beta_1$ are the same thing."** Both average past gradients, but momentum's sum is not normalised, so its effective step grows by up to $1/(1 - \beta) = 10$ times along a consistent direction; Adam's $\hat{m}_t$ is a true average.
- **"The optimiser does not affect the saved model."** The weights are what predict, but a compiled model saved with `model.save()` carries $m$ and $v$ as well, which roughly triples the `.keras` file (Section 7).

## 11. Exercises

<details>
<summary>Exercise 1: The gradient of one weight is $g_1 = 40$. What is Adam's first step, and what would SGD's be at $\alpha = 10^{-3}$?</summary>

Adam: $\hat{m}_1 = 40$, $\hat{v}_1 = 1{,}600$, step $= 10^{-3} \times 40 / 40 = 0.001$. SGD: $10^{-3} \times 40 = 0.04$, forty times larger. Adam's first step is $\alpha$ for every non-zero gradient.

</details>

<details>
<summary>Exercise 2: Continue Section 3 with $g_3 = -0.2$. Compute $m_3$, $v_3$, the corrected values, and the step.</summary>

$m_3 = 0.9 \times 0.075 - 0.02 = 0.0475$; $v_3 = 0.999 \times 0.00033975 + 0.001 \times 0.04 = 0.00037941$. Corrections: $1 - 0.9^3 = 0.271$, $1 - 0.999^3 = 0.002997$; $\hat{m}_3 = 0.17528$, $\hat{v}_3 = 0.12660$, $\sqrt{\hat{v}_3} = 0.35581$. Step $= 0.001 \times 0.17528 / 0.35581 = 0.000493$, still in the positive direction: the running mean remembers the two earlier positive gradients.

</details>

<details>
<summary>Exercise 3: How many float32 values does Adam keep for the 9,225-parameter linear softmax, and how many bytes is that?</summary>

Two per trainable parameter: $18{,}450$ values, $18{,}450 \times 4 = 73{,}800$ bytes, plus a step counter. Together with the weights themselves ($36{,}900$ bytes) the training state is three times the model.

</details>

## 12. Sources

[Kingma & Ba (2015)](../references.html#ref-kingma2015) (Adam: two exponential moving averages with bias correction) · [Chollet & Watson (2025)](../references.html#ref-chollet2025) (optimisers in Keras; RMSprop and Adam in the book's listings) · [LeCun et al. (2012)](../references.html#ref-lecun2012) (per-weight learning rates and conditioning) · Used in the Step 3 training protocol and the Adam-against-RMSprop screen ([Step 3](../step-3.html)).
