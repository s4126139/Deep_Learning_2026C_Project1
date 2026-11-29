---
title: Softmax & Cross-Entropy Loss
topic: nn
step_link: step-3.html
step_label: Steps 3–5
one_line: Turning nine logits into probabilities, scoring them with −ln p of the true class, why an untrained model starts at ln 9 ≈ 2.1972, and why confident mistakes cost without limit.
prereqs: probability-random-variables, dense-layers-activations
plain: Softmax turns a network's raw scores for the nine classes into probabilities that add up to one. Cross-entropy is the training penalty: it is small when the network gives the true class a high probability and grows without limit when it is confidently wrong.
---

## 1. Why it matters here

Every network in Project 1 ends in a 9-unit softmax and is trained with `sparse_categorical_crossentropy` ([Step 3](../step-3.html) protocol). The first Step 3 sanity check is that the loss before training is close to $\ln 9 \approx 2.1972$; a different value points to a bug in the labels, the output layer, or the loss. Cross-entropy also explains two later choices: why early stopping watches validation accuracy rather than validation loss when about 10% of the labels are random ([Early Stopping](early-stopping.html)), and why label smoothing caps the logits ([Label Smoothing](label-smoothing.html)) ([Chollet & Watson, 2025](../references.html#ref-chollet2025)).

## 2. Prerequisites

[Probability & Random Variables](probability-random-variables.html) · [Dense Layers & Activation Functions](dense-layers-activations.html).

## 3. Concrete example

Three classes, logits $z = (2.0, 1.0, 0.1)$ from the last dense layer, true class = class 1. Softmax exponentiates each logit, so every value becomes positive, and divides by the sum, so the values add up to 1. The loss is minus the log of the probability given to the true class.

<figure class="stf">
<svg viewBox="0 0 600 236" role="img" aria-label="Three logits 2.0, 1.0 and 0.1 are exponentiated to 7.39, 2.72 and 1.11, which sum to 11.21; dividing by the sum gives probabilities 0.659, 0.242 and 0.099. The loss for true class 1 is −ln 0.659 = 0.417.">
<text x="135" y="28" text-anchor="middle" font-size="13" font-weight="700" fill="#1b202b">logits z</text>
<text x="315" y="28" text-anchor="middle" font-size="13" font-weight="700" fill="#1b202b">exp(z)</text>
<text x="495" y="28" text-anchor="middle" font-size="13" font-weight="700" fill="#005ab5">p = exp(z) / 11.21</text>
<text x="62" y="66" text-anchor="end" font-size="12" font-weight="700" fill="#005ab5">class 1</text>
<text x="62" y="106" text-anchor="end" font-size="12" fill="#4a5263">class 2</text>
<text x="62" y="146" text-anchor="end" font-size="12" fill="#4a5263">class 3</text>
<line x1="70" y1="44" x2="70" y2="160" stroke="#8a94a6"/>
<line x1="250" y1="44" x2="250" y2="160" stroke="#8a94a6"/>
<line x1="430" y1="44" x2="430" y2="160" stroke="#8a94a6"/>
<rect x="70" y="50" width="118" height="22" fill="#4a5568"/>
<rect x="70" y="90" width="59" height="22" fill="#8a94a6"/>
<rect x="70" y="130" width="5.9" height="22" fill="#8a94a6"/>
<text x="193" y="66" font-size="12" fill="#1b202b">2.0</text>
<text x="134" y="106" font-size="12" fill="#1b202b">1.0</text>
<text x="81" y="146" font-size="12" fill="#1b202b">0.1</text>
<rect x="250" y="50" width="120" height="22" fill="#a85400"/>
<rect x="250" y="90" width="44.2" height="22" fill="#e69f00"/>
<rect x="250" y="130" width="18" height="22" fill="#e69f00"/>
<text x="375" y="66" font-size="12" fill="#1b202b">7.39</text>
<text x="299" y="106" font-size="12" fill="#1b202b">2.72</text>
<text x="273" y="146" font-size="12" fill="#1b202b">1.11</text>
<rect x="430" y="50" width="85.7" height="22" fill="#005ab5"/>
<rect x="430" y="90" width="31.5" height="22" fill="#9bc0e6"/>
<rect x="430" y="130" width="12.8" height="22" fill="#9bc0e6"/>
<text x="521" y="66" font-size="12" font-weight="700" fill="#005ab5">0.659</text>
<text x="467" y="106" font-size="12" fill="#1b202b">0.242</text>
<text x="448" y="146" font-size="12" fill="#1b202b">0.099</text>
<text x="315" y="180" text-anchor="middle" font-size="12" fill="#4a5263">sum = 7.39 + 2.72 + 1.11 = 11.21</text>
<text x="495" y="180" text-anchor="middle" font-size="12" fill="#4a5263">sum = 1</text>
<text x="300" y="214" text-anchor="middle" font-size="13" font-weight="700" fill="#1b202b">loss = −ln p(true class) = −ln 0.659 = 0.417</text>
</svg>
<figcaption>Softmax keeps the order of the logits and turns gaps into ratios: class 1 beats class 2 by one logit, so its probability is $e^{1} \approx 2.72$ times larger. Cross-entropy reads only the true class's probability.</figcaption>
</figure>

## 4. Schematic

The loss $-\ln p$ is a straight line on a logarithmic probability axis: every factor of 10 less probability on the true class adds $\ln 10 \approx 2.303$ to the loss, without limit.

<figure class="stf">
<svg viewBox="0 0 600 252" role="img" aria-label="Loss −ln p against the probability p given to the true class on a log axis from 0.001 to 1. The loss falls in a straight line from 6.91 at p = 0.001 to 0 at p = 1. Marked: an untrained model at p = 1/9 with loss 2.197; a confident model on a noisy label at p = 0.0125 with loss 4.38; a confident correct prediction at p = 0.9 with loss 0.105.">
<line x1="60" y1="200" x2="570" y2="200" stroke="#8a94a6"/>
<line x1="60" y1="30" x2="60" y2="200" stroke="#8a94a6"/>
<line x1="60" y1="151.4" x2="570" y2="151.4" stroke="#e3e8ef"/>
<line x1="60" y1="102.9" x2="570" y2="102.9" stroke="#e3e8ef"/>
<line x1="60" y1="54.3" x2="570" y2="54.3" stroke="#e3e8ef"/>
<text x="54" y="204" text-anchor="end" font-size="11" fill="#4a5263">0</text>
<text x="54" y="155.4" text-anchor="end" font-size="11" fill="#4a5263">2</text>
<text x="54" y="106.9" text-anchor="end" font-size="11" fill="#4a5263">4</text>
<text x="54" y="58.3" text-anchor="end" font-size="11" fill="#4a5263">6</text>
<text x="60" y="216" text-anchor="middle" font-size="11" fill="#4a5263">0.001</text>
<text x="230" y="216" text-anchor="middle" font-size="11" fill="#4a5263">0.01</text>
<text x="400" y="216" text-anchor="middle" font-size="11" fill="#4a5263">0.1</text>
<text x="570" y="216" text-anchor="middle" font-size="11" fill="#4a5263">1</text>
<text x="570" y="240" text-anchor="end" font-size="11" fill="#4a5263">probability given to the true class (log scale)</text>
<text x="14" y="115" text-anchor="middle" font-size="11" fill="#4a5263" transform="rotate(-90 14 115)">loss −ln p</text>
<line x1="60" y1="32.2" x2="570" y2="200" stroke="#1b202b" stroke-width="2.2"/>
<text x="74" y="30" font-size="12" font-weight="700" fill="#c8102e">→ ∞ as p → 0</text>
<line x1="246.5" y1="93.6" x2="246.5" y2="200" stroke="#c8102e" stroke-dasharray="3,3"/>
<circle cx="246.5" cy="93.6" r="5" fill="#c8102e" stroke="#fff" stroke-width="1.5"/>
<text x="70" y="124" font-size="11.5" fill="#c8102e">noisy label: p = 0.0125, loss 4.38</text>
<line x1="407.8" y1="146.6" x2="407.8" y2="200" stroke="#a85400" stroke-dasharray="3,3"/>
<circle cx="407.8" cy="146.6" r="5" fill="#a85400" stroke="#fff" stroke-width="1.5"/>
<text x="400" y="176" text-anchor="end" font-size="11.5" fill="#a85400">untrained: p = 1/9, loss ln 9 = 2.197</text>
<circle cx="562.2" cy="197.4" r="5" fill="#005ab5" stroke="#fff" stroke-width="1.5"/>
<text x="570" y="165" text-anchor="end" font-size="11.5" fill="#005ab5">p = 0.9: 0.105</text>
</svg>
<figcaption>Cross-entropy on a log-probability axis. An untrained 9-class model sits at $\ln 9$; a confident correct answer costs almost nothing; a confident model on an image whose label is random puts little probability on that label and pays a large loss that keeps growing as the model grows surer.</figcaption>
</figure>

## 5. Formal definition

For $K$ classes, the last dense layer outputs **logits** $z \in \mathbb{R}^K$. **Softmax** maps them to probabilities
$$p_k = \operatorname{softmax}(z)_k = \frac{e^{z_k}}{\sum_{j=1}^{K} e^{z_j}}, \qquad k = 1, \dots, K,$$
so $p_k > 0$ and $\sum_k p_k = 1$. For a target distribution $y$ over the $K$ classes, the **cross-entropy loss** is
$$L(y, p) = -\sum_{k=1}^{K} y_k \ln p_k.$$
With a hard label (true class $t$, one-hot $y$, so $y_t = 1$ and every other $y_k = 0$) this reduces to $L = -\ln p_t$. Keras offers the same value in two forms: `categorical_crossentropy` takes the one-hot vector $y$; `sparse_categorical_crossentropy` takes the integer $t$ (for the labels $a, b, c, d, e, f, g, h, k$ in that order, `g` is $t = 6$). The training loss is the mean of $L$ over the images in a batch.

## 6. Step-by-step derivation

**Shift invariance.** For any constant $c$, $\dfrac{e^{z_k - c}}{\sum_j e^{z_j - c}} = \dfrac{e^{-c}\,e^{z_k}}{e^{-c}\sum_j e^{z_j}} = p_k$. Libraries choose $c = \max_j z_j$, so the largest exponent is $e^0 = 1$ and nothing overflows. For $z = (2.0, 1.0, 0.1)$: $z - \max z = (0, -1, -1.9)$, $e^{z - \max z} = (1, 0.3679, 0.1496)$, sum $1.5174$, and $1 / 1.5174 = 0.659$ as in Section 3.

**Why the loss starts at $\ln 9$.**

1. Keras initialises dense weights with small random values and biases with zeros, so at the start every logit is close to $0$.
2. With all $9$ logits equal, $p_k = \dfrac{e^{0}}{9\,e^{0}} = \dfrac{1}{9}$ for every class.
3. The loss of every image is $-\ln \tfrac{1}{9} = \ln 9 = 2.1972$, whatever its label, so the batch mean is also $2.1972$.
4. A model that ignores the image and outputs the training class shares does almost no better: their entropy is $2.1967$, only $0.0006$ below $\ln 9$, because the nine classes are nearly balanced (largest share $11.64\%$).

**The gradient.** Write $L = -z_t + \ln \sum_j e^{z_j}$. Then $\dfrac{\partial L}{\partial z_k} = -[k = t] + \dfrac{e^{z_k}}{\sum_j e^{z_j}} = p_k - y_k$. The error signal is simply "predicted minus target": $p_t - 1$ on the true logit and $p_k$ on every other one.

<details>
<summary>Go deeper: why random initial logits push the loss slightly above $\ln 9$</summary>

The log-sum-exp function $f(z) = \ln \sum_j e^{z_j}$ is convex. If the initial logits are random with mean $0$, Jensen's inequality gives $\mathbb{E}[f(z)] \ge f(\mathbb{E}[z]) = f(0) = \ln 9$, while $\mathbb{E}[z_t] = 0$. Hence $\mathbb{E}[L] = \mathbb{E}[f(z)] - \mathbb{E}[z_t] \ge \ln 9$: the initial loss is at least $\ln 9$ on average and close to it when the logits are small. A loss far above $\ln 9$ at step 0 means the logits start large (for example unnormalised inputs in the hundreds); a loss far below means the labels leak into the input.

Cross-entropy is unbounded above: if the true class gets logit gap $-\Delta$ below the rest, $p_t \to 0$ and $L \approx \Delta$ grows linearly. A confident model on an image with a random label therefore contributes a large, growing loss, while the same image contributes at most one wrong answer to accuracy.

</details>

## 7. Worked example (Project 1, nine classes)

1. **Untrained network.** Nine classes, logits near $0$: initial loss $\ln 9 = 2.1972$. This is the Step 3 sanity value; the uniform-guess accuracy beside it is $1/9 = 11.11\%$.
2. **Class-prior guess.** The training split has $20{,}996$ images with class counts $2{,}334$, $2{,}356$, $2{,}412$, $2{,}315$, $2{,}146$, $2{,}331$, $2{,}444$, $2{,}305$ and $2{,}353$ ($a$ to $k$). Predicting these shares for every image gives cross-entropy $2.1966$ on the $4{,}502$ validation images and accuracy at most $11.64\%$ (always `g`). Any useful model must go clearly below $2.197$.
3. **What confidence costs.** Putting $p = 0.9$ on the true class needs a logit gap of $\ln 72 = 4.277$ over the other eight (from $e^{\Delta}/(e^{\Delta} + 8) = 0.9$) and costs $-\ln 0.9 = 0.105$.
4. **What noisy labels cost.** Step 2 places $238$ validation images above $\tau = 2.7595$, where labels behave like chance. Suppose the model puts $0.9$ on some class for each of them and spreads $0.1$ evenly over the other eight; when the given label is one of those eight, it gets $p = 0.0125$ and costs $-\ln 0.0125 = 4.382$. If all $238$ fell this way, they would add $238 \times 4.382 / 4{,}502 = 0.232$ to the mean validation loss, while costing at most $238 / 4{,}502 = 5.3$ percentage points of accuracy (an illustrative scenario, not a measured result).

## 8. Try it: Softmax & Cross-Entropy Explorer

<section class="widget-card" data-widget="nn-softmax">
  <div class="widget-head">
    <h3>Softmax &amp; Cross-Entropy Explorer</h3>
    <button type="button" class="btn-reset">Reset</button>
  </div>
  <p class="w-what">The network gives each of the nine classes a raw score (a logit, row z). Left: softmax turns the nine scores into probabilities that add up to 1. Right: the cross-entropy loss, −ln of the probability given to the true class. It answers how the scores set the probabilities and the loss.</p>
  <div class="w-how">
    <p class="w-how-title">How to use</p>
    <ol>
      <li>Press <b>Untrained (all logits 0)</b>, then <b>Confident and wrong</b>: the bars and the black dot on the loss curve move.</li>
      <li>The blue bar is the probability of the true class; the black dot on the right is the loss. Both numbers are repeated in "What to notice".</li>
      <li>Press <b>Shift every logit by +40</b> to add 40 to every logit and change nothing else; open <i>More controls</i> to choose the classes, set the logit gap or temperature, or <b>Play</b> the gap from 0 to 12.</li>
    </ol>
    <details class="w-terms">
      <summary>Words used here (5)</summary>
      <dl>
        <dt>True class</dt><dd>The correct label of the example image (a to k are the nine classes).</dd>
        <dt>Raised class, logit gap</dt><dd>The one class whose logit is set above (or below) the other eight, and by how much.</dd>
        <dt>ln</dt><dd>The natural logarithm; −ln p is 0 when p = 1 and grows without limit as p falls towards 0.</dd>
        <dt>Temperature</dt><dd>A number every logit is divided by before softmax; above 1 it flattens the probabilities.</dd>
        <dt>Shift</dt><dd>The same number added to all nine logits.</dd>
      </dl>
    </details>
  </div>
  <div class="widget-controls" role="group" aria-label="Presets">
    <button type="button" class="btn" data-nn-preset="init">Untrained (all logits 0)</button>
    <button type="button" class="btn" data-nn-preset="right">Confident and right</button>
    <button type="button" class="btn" data-nn-preset="wrong">Confident and wrong</button>
    <button type="button" class="btn" data-nn-set="s:40">Shift every logit by +40</button>
    <button type="button" class="btn" data-nn-preset="hot">Confident and right, temperature 4</button>
  </div>
  <details class="w-more">
    <summary>More controls</summary>
  <div class="widget-controls">
    <div class="control-group">
      <label for="sm-t"><span>True class:</span> <span data-nn-out="t"></span></label>
      <select id="sm-t" data-nn="t">
        <option value="0">a</option><option value="1">b</option><option value="2">c</option><option value="3">d</option><option value="4">e</option><option value="5">f</option><option value="6">g</option><option value="7">h</option><option value="8">k</option>
      </select>
    </div>
    <div class="control-group">
      <label for="sm-b"><span>Raised class:</span> <span data-nn-out="boost"></span></label>
      <select id="sm-b" data-nn="boost">
        <option value="0">a</option><option value="1">b</option><option value="2">c</option><option value="3">d</option><option value="4">e</option><option value="5">f</option><option value="6">g</option><option value="7">h</option><option value="8">k</option>
      </select>
    </div>
    <div class="control-group">
      <label for="sm-m"><span>Logit gap of the raised class:</span> <span data-nn-out="m"></span></label>
      <input id="sm-m" type="range" min="-2" max="12" step="0.1" value="0" data-nn="m">
    </div>
    <div class="control-group">
      <label for="sm-T"><span>Temperature (divides logits):</span> <span data-nn-out="T"></span></label>
      <input id="sm-T" type="range" min="0.25" max="4" step="0.05" value="1" data-nn="T">
    </div>
    <div class="control-group">
      <label for="sm-s"><span>Shift added to every logit:</span> <span data-nn-out="s"></span></label>
      <input id="sm-s" type="range" min="-50" max="50" step="1" value="0" data-nn="s">
    </div>
  </div>
  <div class="widget-controls" role="group" aria-label="Grow the raised logit">
    <button type="button" class="btn" data-nn-step="-1">◀ Prev</button>
    <button type="button" class="btn" data-nn-play aria-pressed="false">Play</button>
    <button type="button" class="btn" data-nn-step="1">Next ▶</button>
  </div>
  <p class="nn-step" aria-live="polite"></p>
  </details>
  <div class="nn-plot" tabindex="0" aria-label="Probabilities of the nine classes and the loss curve. Use the left and right arrow keys to step the logit gap.">
    <svg class="nn-svg" role="img" aria-label="Bar chart of softmax probabilities for classes a to k, and the cross-entropy loss as the raised logit grows"></svg>
  </div>
  <p class="w-legend"><span><i class="sw" style="--c:#005ab5"></i>blue bar: the true class</span><span><i class="sw" style="--c:#e69f00"></i>orange bar: a raised wrong class</span><span><i class="sw" style="--c:#b8c1ce"></i>grey bars: the other classes</span><span><i class="sw dash" style="--c:#a85400"></i>dashed: ln 9, the loss of an untrained model</span><span><i class="sw line" style="--c:#005ab5"></i>blue curve: loss when the true class is raised</span><span><i class="sw line" style="--c:#c8102e"></i>red curve: loss when a wrong class is raised</span><span><i class="sw dot" style="--c:#1b202b"></i>black dot: the current gap</span></p>
  <p class="w-notice" aria-live="polite"><span class="w-notice-label">What to notice:</span> <span class="w-notice-text"></span></p>
  <details class="w-explain">
    <summary>Explain more</summary>
  <div class="widget-readout"></div>
  <p class="predict-prompt"><b>Predict:</b> Start from <i>Untrained (all logits 0)</i>. What loss do you expect? Then pick <i>Confident and wrong</i> and press <i>Play</i>: does the loss level off as the wrong logit grows, or keep climbing? Finally try <i>Shift every logit by +40</i>.</p>
  <p class="takeaway"><b>Takeaway:</b> Equal logits give $p = 1/9$ and loss $\ln 9 = 2.197$ for any label. Adding the same number to every logit changes nothing. Raising the true logit drives the loss towards $0$; raising a wrong one makes the loss grow by about one unit per unit of logit gap, with no ceiling.</p>
  <p class="w-why"><b>Why this matters for the project:</b> every Project 1 network ends in a 9-unit softmax, and the first Step 3 sanity check is that the loss before training is close to ln 9 ≈ 2.1972; a different value points to a bug in the labels, the output layer, or the loss.</p>
  </details>
</section>

## 9. Runnable Python code

<p class="code-what"><strong>What this code shows:</strong> softmax and the loss by hand, the starting loss of ln 9 for nine equal logits, why the shifted softmax avoids overflow, and that sparse and one-hot labels give the same loss.</p>

```python
import numpy as np

def softmax(z):
    e = np.exp(z - z.max())          # subtracting the max changes nothing (shift invariance)
    return e / e.sum()

# Section 3: three logits, true class = the first
p = softmax(np.array([2.0, 1.0, 0.1]))
print("p =", np.round(p, 4).tolist(), " loss =", round(-np.log(p[0]), 4))

# Initial loss with 9 classes: equal logits give p = 1/9 for every class
p0 = softmax(np.zeros(9))
print("initial loss =", round(-np.log(p0[6]), 4), " ln 9 =", round(np.log(9), 4))

# Large logits overflow a naive softmax in float32; the shifted one is exact
z = np.array([100.0, 99.0], dtype=np.float32)
with np.errstate(over="ignore", invalid="ignore"):
    naive = np.exp(z) / np.exp(z).sum()
print("naive:", naive.tolist(), " shifted:", [round(float(v), 4) for v in softmax(z)])

# Sparse label 6 ('g') and its one-hot vector give the same cross-entropy
logits = np.array([0.3, -0.2, 0.1, 0.0, -0.4, 0.2, 1.1, -0.1, 0.0])
q = softmax(logits)
one_hot = np.eye(9)[6]
print("sparse:", round(-np.log(q[6]), 4), " one-hot:", round(-np.sum(one_hot * np.log(q)), 4))
# p = [0.659, 0.2424, 0.0986]  loss = 0.417
# initial loss = 2.1972  ln 9 = 2.1972
# naive: [nan, nan]  shifted: [0.7311, 0.2689]
# sparse: 1.3046  one-hot: 1.3046
```

## 10. Common misconceptions

- **"Softmax probabilities are calibrated confidences."** They are the model's scores after training to minimise cross-entropy; on images with random labels a network can still output $0.99$.
- **"Sparse and categorical cross-entropy are different losses."** Same formula, different label format. The difference matters only for options that need the full target vector, such as label smoothing in Keras 3 ([Label Smoothing](label-smoothing.html)).
- **"Lower validation loss always means higher validation accuracy."** Loss also measures confidence. A few confident mistakes can raise the mean loss while more images are classified correctly.
- **"An initial loss of exactly $\ln 9$ proves the pipeline is right."** It only rules out gross errors. A model that ignores its input gets the same value.

## 11. Exercises

<details>
<summary>Exercise 1: With 9 classes and the true logit $\Delta$ above eight equal others, what $\Delta$ gives $p_t = 0.5$, and what is the loss?</summary>

$e^{\Delta}/(e^{\Delta} + 8) = 0.5 \Rightarrow e^{\Delta} = 8 \Rightarrow \Delta = \ln 8 = 2.079$. The loss is $-\ln 0.5 = \ln 2 = 0.693$.

</details>

<details>
<summary>Exercise 2: Show that dividing all logits by a temperature $T > 1$ moves the probabilities towards $1/9$, and compute $p_t$ for $\Delta = 4.277$ at $T = 2$.</summary>

With gap $\Delta / T$, $p_t = e^{\Delta/T} / (e^{\Delta/T} + 8)$, which decreases towards $1/9$ as $T \to \infty$. At $T = 2$: $e^{2.1385} = 8.486$, so $p_t = 8.486 / 16.486 = 0.515$, down from $0.9$ at $T = 1$.

</details>

<details>
<summary>Exercise 3: Why does the gradient $p - y$ never vanish for an image with a random label?</summary>

Training pushes $p$ towards the one-hot target of whatever label the image carries. If similar images carry other labels, the model cannot reach $p_t = 1$ on all of them, so $p_t - 1$ stays negative for this image and keeps pulling. With enough capacity, the network finally memorises the image, which is the late-training phase that early stopping avoids ([Arpit et al., 2017](../references.html#ref-arpit2017)).

</details>

## 12. Sources

[Chollet & Watson (2025)](../references.html#ref-chollet2025) (softmax output, sparse and categorical cross-entropy) · [Arpit et al. (2017)](../references.html#ref-arpit2017) (memorisation of random labels) · Class counts from `artifacts/split.json`; used by the Step 3 initial-loss sanity check ([Step 3](../step-3.html)).
