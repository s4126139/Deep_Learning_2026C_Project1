---
title: Label Smoothing
topic: nn
step_link: step-5.html
step_label: Step 5
one_line: Replacing the one-hot target by (1 − ε)y + ε/K, which gives the true class 0.9111 and every other class 0.0111 for K = 9 and ε = 0.1, keeps the optimal logits finite, and softens the pull of random labels.
prereqs: softmax-cross-entropy, label-noise
plain: Label smoothing trains the network to give the true class slightly less than full certainty and to spread a little probability over the other classes. It discourages over-confident predictions, which matters when some labels are wrong.
---

## 1. Why it matters here

Label smoothing with $\varepsilon = 0.1$ is **cleaning arm D** of the [Step 5](../step-5.html) comparison, and arm E combines it with dropping the images above $\tau$ (arm B). It changes no image and drops no label; it only changes the target the network is trained towards. With about 10% of the images carrying labels close to random ([Label Noise](label-noise.html)), a hard one-hot target asks the network to become arbitrarily confident in each of those random labels, which it can only do by memorising them ([Arpit et al., 2017](../references.html#ref-arpit2017)). A smoothed target asks for at most $91.1\%$ confidence, so the optimal logits stay finite. The method is a standard Keras loss option and needs no bibliography entry of its own; it is applied with the Keras loss described by [Chollet & Watson (2025)](../references.html#ref-chollet2025).

## 2. Prerequisites

[Softmax & Cross-Entropy Loss](softmax-cross-entropy.html) · [Label Noise](label-noise.html).

## 3. Concrete example

An image labelled `g` (class index 6 of 9). The hard target puts $1$ on `g` and $0$ elsewhere. With $\varepsilon = 0.1$, a tenth of the probability mass is taken from the target and spread evenly over all nine classes, `g` included.

<figure class="stf">
<svg viewBox="0 0 600 232" role="img" aria-label="Left: the hard one-hot target for label g, 1 on g and 0 on the other eight classes. Right: the smoothed target with epsilon 0.1 and nine classes, 0.9111 on g and 0.0111 on each of the other eight classes; the values still sum to 1.">
<text x="154" y="22" text-anchor="middle" font-size="12.5" font-weight="700" fill="#4a5568">hard target (one-hot)</text>
<text x="434" y="22" text-anchor="middle" font-size="12.5" font-weight="700" fill="#005ab5">smoothed target, ε = 0.1</text>
<line x1="36" y1="190" x2="272" y2="190" stroke="#8a94a6"/>
<line x1="316" y1="190" x2="552" y2="190" stroke="#8a94a6"/>
<rect x="196" y="40" width="20" height="150" fill="#4a5568"/>
<text x="206" y="35" text-anchor="middle" font-size="12" font-weight="700" fill="#1b202b">1</text>
<text x="118" y="180" text-anchor="middle" font-size="11.5" fill="#4a5263">0 for the other eight</text>
<rect x="476" y="53.3" width="20" height="136.7" fill="#005ab5"/>
<g fill="#9bc0e6"><rect x="320" y="188.3" width="20" height="1.7"/><rect x="346" y="188.3" width="20" height="1.7"/><rect x="372" y="188.3" width="20" height="1.7"/><rect x="398" y="188.3" width="20" height="1.7"/><rect x="424" y="188.3" width="20" height="1.7"/><rect x="450" y="188.3" width="20" height="1.7"/><rect x="502" y="188.3" width="20" height="1.7"/><rect x="528" y="188.3" width="20" height="1.7"/></g>
<text x="486" y="47" text-anchor="middle" font-size="12" font-weight="700" fill="#005ab5">0.9111</text>
<text x="395" y="180" text-anchor="middle" font-size="11.5" fill="#005ab5">0.0111 for each of the other eight</text>
<g font-size="11.5" fill="#4a5263" text-anchor="middle">
<text x="50" y="206">a</text><text x="76" y="206">b</text><text x="102" y="206">c</text><text x="128" y="206">d</text><text x="154" y="206">e</text><text x="180" y="206">f</text><text x="206" y="206" font-weight="700" fill="#1b202b">g</text><text x="232" y="206">h</text><text x="258" y="206">k</text>
<text x="330" y="206">a</text><text x="356" y="206">b</text><text x="382" y="206">c</text><text x="408" y="206">d</text><text x="434" y="206">e</text><text x="460" y="206">f</text><text x="486" y="206" font-weight="700" fill="#1b202b">g</text><text x="512" y="206">h</text><text x="538" y="206">k</text>
</g>
<text x="434" y="226" text-anchor="middle" font-size="11.5" fill="#4a5263">0.9 × 1 + 0.1 / 9 = 0.9111;  0.9 × 0 + 0.1 / 9 = 0.0111;  sum = 1</text>
</svg>
<figcaption>Hard and smoothed targets for one image labelled <code>g</code>. Smoothing keeps the order (the labelled class is still by far the largest target) but no longer asks for probability exactly 1.</figcaption>
</figure>

## 4. Schematic

Let the network give the labelled class a logit $\Delta$ above eight equal others. With the hard target the loss keeps falling as $\Delta$ grows, so training pushes the logit gap towards infinity. With the smoothed target the loss has a minimum at $\Delta^\ast = \ln 82 = 4.407$ and rises beyond it: overconfidence is now penalised.

<figure class="stf">
<svg viewBox="0 0 600 262" role="img" aria-label="Loss against the logit gap Delta from 0 to 10. Both curves start at ln 9 = 2.197. The hard-target loss falls towards 0 without a minimum. The smoothed loss falls to its minimum 0.485 at Delta = 4.407, where the predicted probability equals the target 0.9111, and then rises again, to 0.889 at Delta = 10.">
<line x1="60" y1="210" x2="570" y2="210" stroke="#8a94a6"/>
<line x1="60" y1="30" x2="60" y2="210" stroke="#8a94a6"/>
<line x1="60" y1="172.5" x2="570" y2="172.5" stroke="#e3e8ef"/>
<line x1="60" y1="135" x2="570" y2="135" stroke="#e3e8ef"/>
<line x1="60" y1="97.5" x2="570" y2="97.5" stroke="#e3e8ef"/>
<line x1="60" y1="60" x2="570" y2="60" stroke="#e3e8ef"/>
<text x="54" y="214" text-anchor="end" font-size="11" fill="#4a5263">0</text>
<text x="54" y="176.5" text-anchor="end" font-size="11" fill="#4a5263">0.5</text>
<text x="54" y="139" text-anchor="end" font-size="11" fill="#4a5263">1.0</text>
<text x="54" y="101.5" text-anchor="end" font-size="11" fill="#4a5263">1.5</text>
<text x="54" y="64" text-anchor="end" font-size="11" fill="#4a5263">2.0</text>
<g font-size="11" fill="#4a5263" text-anchor="middle"><text x="60" y="226">0</text><text x="162" y="226">2</text><text x="264" y="226">4</text><text x="366" y="226">6</text><text x="468" y="226">8</text><text x="570" y="226">10</text></g>
<text x="570" y="242" text-anchor="end" font-size="11.5" fill="#4a5263">logit gap Δ of the labelled class over the other eight</text>
<text x="16" y="120" text-anchor="middle" font-size="11.5" fill="#4a5263" transform="rotate(-90 16 120)">loss</text>
<polyline points="60,45 73,62 86,77 98,93 111,107 124,121 136,133 149,145 162,155 175,164 188,172 200,179 213,185 226,190 238,194 251,197 264,200 277,202 290,204 302,205 315,206 328,207 340,208 353,208 366,209 379,209 392,209 404,209 417,209 430,210 442,210 455,210 468,210 481,210 494,210 506,210 519,210 532,210 544,210 557,210 570,210" fill="none" stroke="#4a5568" stroke-width="2.2"/>
<polyline points="60,45 73,60 86,74 98,88 111,100 124,112 136,123 149,133 162,142 175,149 188,155 200,161 213,165 226,168 238,170 251,172 264,173 277,174 290,174 302,173 315,173 328,172 340,171 353,170 366,169 379,167 392,166 404,164 417,163 430,161 442,160 455,158 468,156 481,155 494,153 506,152 519,150 532,148 544,147 557,145 570,143" fill="none" stroke="#005ab5" stroke-width="2.4"/>
<line x1="284.7" y1="173.6" x2="284.7" y2="210" stroke="#005ab5" stroke-dasharray="3,3"/>
<circle cx="284.7" cy="173.6" r="5" fill="#005ab5" stroke="#fff" stroke-width="1.5"/>
<circle cx="60" cy="45" r="4.5" fill="#a85400" stroke="#fff" stroke-width="1.5"/>
<text x="70" y="40" font-size="11.5" fill="#a85400">start: ln 9 = 2.197</text>
<text x="290" y="160" text-anchor="middle" font-size="11.5" font-weight="700" fill="#005ab5">minimum 0.485 at Δ = 4.407</text>
<text x="565" y="134" text-anchor="end" font-size="12" font-weight="700" fill="#005ab5">smoothed, ε = 0.1: rises again</text>
<text x="565" y="200" text-anchor="end" font-size="12" font-weight="700" fill="#4a5568">hard target: keeps falling</text>
<line x1="60" y1="254" x2="82" y2="254" stroke="#4a5568" stroke-width="2.5"/>
<text x="88" y="258" font-size="12" fill="#4a5568">hard target</text>
<line x1="190" y1="254" x2="212" y2="254" stroke="#005ab5" stroke-width="2.5"/>
<text x="218" y="258" font-size="12" fill="#005ab5">smoothed target</text>
</svg>
<figcaption>Cross-entropy against the logit gap for an image whose label the network has learned. The hard target rewards ever larger logits; the smoothed target's loss is lowest where the predicted probability of the labelled class equals its target, $0.9111$, and its minimum, $0.485$, is the entropy of the smoothed target.</figcaption>
</figure>

## 5. Formal definition

For $K$ classes, a one-hot target $y$ and a smoothing strength $\varepsilon \in [0, 1)$, the **smoothed target** is
$$q = (1 - \varepsilon)\,y + \frac{\varepsilon}{K}\,\mathbf{1}, \qquad q_t = 1 - \varepsilon + \frac{\varepsilon}{K}, \qquad q_k = \frac{\varepsilon}{K}\ (k \ne t),$$
where $t$ is the labelled class and $\mathbf{1}$ the all-ones vector. The model is trained with the cross-entropy against $q$,
$$L_{\varepsilon}(q, p) = -\sum_{k=1}^{K} q_k \ln p_k = (1 - \varepsilon)\,L(y, p) + \varepsilon\,L\!\left(\tfrac{1}{K}\mathbf{1},\, p\right),$$
a mixture of the usual loss and the loss against the uniform distribution. In Keras 3 (checked in 3.15.1) the option exists on `CategoricalCrossentropy(label_smoothing=0.1)`, which needs one-hot labels; `SparseCategoricalCrossentropy` has no `label_smoothing` argument, so arm D converts the integer labels with `keras.utils.to_categorical`.

## 6. Step-by-step derivation

**The optimal logits are finite.**

1. Give the labelled class logit $\Delta$ and the other $K - 1$ classes logit $0$, so $p_t = e^{\Delta} / (e^{\Delta} + K - 1)$ and $p_k = 1 / (e^{\Delta} + K - 1)$.
2. Then $L_\varepsilon = -q_t \ln p_t - (K - 1) q_k \ln p_k = \ln(e^{\Delta} + K - 1) - q_t\,\Delta$, using $q_t + (K - 1) q_k = 1$.
3. Differentiate: $\dfrac{dL_\varepsilon}{d\Delta} = p_t - q_t$. The loss falls while $p_t < q_t$ and rises once $p_t > q_t$, so the minimum is at $p_t = q_t$.
4. Solve $e^{\Delta}/(e^{\Delta} + K - 1) = q_t$: $e^{\Delta^\ast} = \dfrac{(K - 1)\,q_t}{1 - q_t} = \dfrac{q_t}{q_k} = 1 + \dfrac{K(1 - \varepsilon)}{\varepsilon}$.
5. For $K = 9$, $\varepsilon = 0.1$: $e^{\Delta^\ast} = 1 + 81 = 82$, so $\Delta^\ast = \ln 82 = 4.407$. With the hard target ($\varepsilon = 0$) step 4 has no finite solution: the loss keeps falling as $\Delta \to \infty$.

**The loss floor.** At the optimum $p = q$, so the minimum loss is the entropy $H(q) = -q_t \ln q_t - (K - 1) q_k \ln q_k = 0.0848 + 0.4000 = 0.485$. A smoothed model's training loss can never go below $0.485$; it is not comparable with the hard-target loss of the other arms.

<details>
<summary>Go deeper: what smoothing does to an image whose label is random</summary>

Take an image whose given label $t$ is wrong and whose real pattern belongs to class $s$. A network that has learned the clean classes gives $s$ a large logit and $t$ a small one. The gradient on the labelled logit is $p_t - q_t$: with the hard target it is $p_t - 1 \approx -1$, a full-strength pull towards the wrong label that persists until the image is memorised. With smoothing the pull is $p_t - 0.911$, barely weaker, but the push away from the real class $s$ changes more: its gradient is $p_s - q_s$ with $q_s = 0.0111$ instead of $0$, and the target no longer asks for $p_s \to 0$. Smoothing therefore mainly limits how far the network must deform itself to fit the random label, rather than ignoring it, which is why the project tests it against simply dropping the images above $\tau$ (arms B and E) under the same five seeds. Smoothing also limits logit magnitudes on the clean images, which acts as a regulariser in its own right and tends to make the softmax outputs less extreme.

</details>

## 7. Worked example (Project 1, arm D with K = 9 and ε = 0.1)

1. **Targets.** $q_t = 0.9 + 0.1/9 = 0.9111$; $q_k = 0.1/9 = 0.0111$ for each of the other eight classes; $0.9111 + 8 \times 0.0111 = 1$.
2. **Optimal confidence.** $p_t = 0.9111$ at logit gap $\Delta^\ast = \ln 82 = 4.407$; the hard target would reach $p_t = 0.9$ already at $\ln 72 = 4.277$ and keep going.
3. **Loss floor.** $H(q) = 0.485$ per image, whatever the model; the hard-target loss can approach $0$. Arm D's loss curves must be read against $0.485$, not $0$.
4. **What the images above $\tau$ see.** The $1{,}050$ training images above $\tau = 2.7595$ keep their labels under arm D, but each asks for at most $91.1\%$ on its label, against $100\%$ under arm A; arm B instead removes them from training, and arm E does both.
5. **Selection is unchanged.** Validation accuracy is still computed from the argmax of the softmax, so smoothing never changes which metric selects the model.

## 8. Try it: Label-Smoothing Explorer

<section class="widget-card" data-widget="nn-smooth">
  <div class="widget-head">
    <h3>Label-Smoothing Explorer</h3>
    <button type="button" class="btn-reset">Reset</button>
  </div>
  <p class="w-what">Left: the target the network is trained towards (light bars) and what it predicts (dark bars) for an image labelled g. Right: the loss as the network becomes more confident in that label. It answers what label smoothing changes.</p>
  <div class="w-how">
    <p class="w-how-title">How to use</p>
    <ol>
      <li>Drag <b>Logit gap Δ of the labelled class</b> to the right: the two dots move along the loss curves. The grey loss (hard target) keeps falling; the blue loss (smoothed) turns back up after "best $\Delta$".</li>
      <li>Drag <b>Smoothing ε</b> ($\varepsilon$): the light target bars change and the lowest point of the blue curve moves.</li>
      <li>Open <i>More controls</i> for presets, or <b>Play</b> to grow $\Delta$ from 0 to 12.</li>
    </ol>
    <details class="w-terms">
      <summary>Words used here (5)</summary>
      <dl>
        <dt>Logit</dt><dd>A class's raw score before softmax.</dd>
        <dt>Logit gap Δ</dt><dd>How far the labelled class's score is above the other eight; a larger gap means a more confident prediction.</dd>
        <dt>Hard target</dt><dd>1 on the labelled class, 0 on the others.</dd>
        <dt>Smoothing ε</dt><dd>The share of the target spread evenly over all nine classes (0 = hard target).</dd>
        <dt>Loss, best Δ</dt><dd>The cross-entropy loss, the penalty −ln of the probability given to each class weighted by the target; "best Δ" marks the lowest point of the smoothed loss.</dd>
      </dl>
    </details>
  </div>
  <div class="widget-controls">
    <div class="control-group">
      <label for="ls-e"><span>Smoothing ε:</span> <span data-nn-out="eps"></span></label>
      <input id="ls-e" type="range" min="0" max="0.5" step="0.01" value="0.1" data-nn="eps">
    </div>
    <div class="control-group">
      <label for="ls-d"><span>Logit gap Δ of the labelled class:</span> <span data-nn-out="gap"></span></label>
      <input id="ls-d" type="range" min="0" max="12" step="0.1" value="4.4" data-nn="gap">
    </div>
  </div>
  <details class="w-more">
    <summary>More controls</summary>
  <div class="widget-controls" role="group" aria-label="Presets">
    <button type="button" class="btn" data-nn-preset="hard">ε = 0 (hard target)</button>
    <button type="button" class="btn" data-nn-preset="armd">ε = 0.1 (Project 1's setting, arm D of Step 5)</button>
    <button type="button" class="btn" data-nn-preset="heavy">ε = 0.3</button>
    <button type="button" class="btn" data-nn-preset="over">Overconfident (Δ = 10)</button>
  </div>
  <div class="widget-controls" role="group" aria-label="Grow the logit gap">
    <button type="button" class="btn" data-nn-step="-1">◀ Prev</button>
    <button type="button" class="btn" data-nn-play aria-pressed="false">Play</button>
    <button type="button" class="btn" data-nn-step="1">Next ▶</button>
  </div>
  <p class="nn-step" aria-live="polite"></p>
  </details>
  <div class="nn-plot" tabindex="0" aria-label="Targets and predictions for nine classes, and the loss against the logit gap. Use the left and right arrow keys to step the logit gap.">
    <svg class="nn-svg" role="img" aria-label="Bars of the smoothed target and the predicted probabilities, and loss curves for the hard and smoothed targets"></svg>
  </div>
  <p class="w-legend"><span><i class="sw" style="--c:#9bc0e6"></i>light bars: the target</span><span><i class="sw" style="--c:#005ab5"></i>dark bars: the prediction (blue for the label g)</span><span><i class="sw line" style="--c:#4a5568"></i>grey curve: loss with the hard target</span><span><i class="sw line" style="--c:#005ab5"></i>blue curve: loss with the smoothed target</span><span><i class="sw dot" style="--c:#005ab5"></i>dots: the current gap Δ</span><span><i class="sw dash" style="--c:#005ab5"></i>dotted line: best Δ</span></p>
  <p class="w-notice" aria-live="polite"><span class="w-notice-label">What to notice:</span> <span class="w-notice-text"></span></p>
  <details class="w-explain">
    <summary>Explain more</summary>
  <div class="widget-readout"></div>
  <p class="predict-prompt"><b>Predict:</b> With $\varepsilon = 0.1$, press <i>Play</i> to grow the logit gap $\Delta$ from 0 to 12. Where does the smoothed loss stop falling? Move $\varepsilon$ to $0$: what happens to that minimum? Then try $\varepsilon = 0.3$.</p>
  <p class="takeaway"><b>Takeaway:</b> Smoothing moves the target from 1 to $1 - \varepsilon + \varepsilon/K$ (K = 9 classes), so the loss has a finite best logit gap, $\ln\!\big(1 + K(1 - \varepsilon)/\varepsilon\big)$, and a floor equal to the target's entropy. Larger $\varepsilon$ means a smaller best gap and a higher floor.</p>
  <p class="w-why"><b>Why this matters for the project:</b> about 10% of the project's images carry labels close to random. A hard target asks the network to become arbitrarily confident in each of those labels; the smoothed target of arm D (ε = 0.1) asks for at most 91.1%.</p>
  </details>
</section>

## 9. Runnable Python code

<p class="code-what"><strong>What this code shows:</strong> the smoothed targets for nine classes, the loss at the best logit gap matching the target's entropy, and that the sparse loss has no smoothing option in Keras 3.</p>

```python
import os
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "3"
import numpy as np
import keras

K, eps = 9, 0.1
y = keras.utils.to_categorical([6], K)          # label 'g' as a one-hot row
q = (1 - eps) * y + eps / K
print("targets:", round(float(q[0, 6]), 4), round(float(q[0, 0]), 4), " sum:", round(float(q.sum()), 6))

# Logits at the optimum: gap ln(1 + K(1 - eps)/eps) = ln 82 on the labelled class
gap = np.log(1 + K * (1 - eps) / eps)
logits = np.zeros((1, K), dtype="float32")
logits[0, 6] = gap
loss = keras.losses.CategoricalCrossentropy(from_logits=True, label_smoothing=eps)
entropy = -np.sum(q * np.log(q))
print(f"gap {gap:.4f}: keras loss {float(loss(y, logits)):.4f}, entropy of q {entropy:.4f}")

# The sparse loss has no label_smoothing option in Keras 3
try:
    keras.losses.SparseCategoricalCrossentropy(label_smoothing=eps)
except TypeError:
    print("SparseCategoricalCrossentropy: no label_smoothing argument")
# targets: 0.9111 0.0111  sum: 1.0
# gap 4.4067: keras loss 0.4848, entropy of q 0.4848
# SparseCategoricalCrossentropy: no label_smoothing argument
```

## 10. Common misconceptions

- **"Label smoothing removes the noisy labels."** It keeps every label and only softens every target; removing images is arms B and E.
- **"With smoothing the true class gets 0.9."** It gets $0.9 + 0.1/9 = 0.9111$, because the spread mass $\varepsilon/K$ goes to every class, the labelled one included.
- **"A higher training loss means the smoothed model is worse."** Its loss cannot go below $0.485$; compare models by validation accuracy.
- **"`SparseCategoricalCrossentropy` can smooth too."** Not in Keras 3; arm D needs one-hot labels and `CategoricalCrossentropy(label_smoothing=0.1)`.

## 11. Exercises

<details>
<summary>Exercise 1: Compute the targets and the optimal logit gap for $\varepsilon = 0.2$.</summary>

$q_t = 0.8 + 0.2/9 = 0.8222$, $q_k = 0.0222$; $e^{\Delta^\ast} = 1 + 9 \times 0.8 / 0.2 = 37$, so $\Delta^\ast = \ln 37 = 3.611$.

</details>

<details>
<summary>Exercise 2: Show that the smoothed loss at the start of training (all logits equal) is still $\ln 9$.</summary>

All logits equal gives $p_k = 1/9$ for every class, so $L_\varepsilon = -\sum_k q_k \ln(1/9) = \ln 9 \sum_k q_k = \ln 9 = 2.197$: smoothing does not change the Step 3 initial-loss check.

</details>

<details>
<summary>Exercise 3: At $\Delta = 10$ with $\varepsilon = 0.1$, is the gradient on the labelled logit positive or negative, and what does that mean?</summary>

$p_t = e^{10}/(e^{10} + 8) = 0.99964$, so $p_t - q_t = 0.99964 - 0.9111 = +0.0885 > 0$: gradient descent lowers the logit, pulling the model back from overconfidence. With the hard target the gradient would be $p_t - 1 = -0.00036$, still pushing the gap up.

</details>

## 12. Sources

[Chollet & Watson (2025)](../references.html#ref-chollet2025) (Keras losses and one-hot targets) · [Arpit et al. (2017)](../references.html#ref-arpit2017) (memorisation of random labels) · [Li et al. (2020)](../references.html#ref-li2020) (robustness to label noise) · Step 2 cleaning arms D and E ([Step 2](../step-2.html)), run in [Step 5](../step-5.html).
