---
title: Normalisation Layers (Normalization & BatchNormalization)
topic: nn
step_link: step-3.html
step_label: Steps 2–5
one_line: Centring and scaling inputs with statistics adapted on the training split inside the saved model, why one pooled mean and variance keep the shape of a spectrum, and how BatchNormalization switches statistics between training and inference.
prereqs: train-val-test-generalisation, data-leakage, gradient-descent-backprop
plain: Normalisation rescales numbers to a standard range, centred on zero with a typical spread of one, so that nothing dominates just because of its scale. In this project the scaling statistics are learned from the training images only and saved inside the model.
---

## 1. Why it matters here

[Step 2](../step-2.html) fixed the preprocessing rule used from [Step 3](../step-3.html) on: a `keras.layers.Normalization(axis=None)` layer at the start of every model, adapted on the training split only, so the learned statistics travel inside the `.keras` file and the grader's Cell 2 needs no separate preprocessing. Inputs centred near zero with similar spread make gradient descent better conditioned ([LeCun et al., 2012](../references.html#ref-lecun2012)). The choice of **one** pooled mean and variance, rather than one per pixel, keeps the relative strength of the spatial frequencies in each spectrum intact; per-pixel and no normalisation are Step 5 ablations. `BatchNormalization`, a Step 5 architecture option, normalises inside the network instead and behaves differently in training and inference ([Chollet & Watson, 2025](../references.html#ref-chollet2025)).

## 2. Prerequisites

[Train / Validation / Test Sets](train-val-test-generalisation.html) · [Data Leakage](data-leakage.html) · [Gradient Descent & Backpropagation](gradient-descent-backprop.html).

## 3. Concrete example

Four pixels of one spectrum on a line from the centre outwards (example values): $x = (0.90, 0.40, 0.10, 0.02)$. A pooled normaliser uses one training mean and standard deviation for every pixel (example: $\mu = 0.2$, $\sigma = 0.25$). A per-pixel normaliser uses each pixel's own (example: means $0.85, 0.35, 0.07, 0.015$ and standard deviations $0.08, 0.10, 0.05, 0.01$).

<figure class="stf">
<svg viewBox="0 0 600 244" role="img" aria-label="Raw pixels 0.90, 0.40, 0.10, 0.02 from centre to edge. Pooled normalisation with mean 0.2 and standard deviation 0.25 gives 2.80, 0.80, −0.40, −0.72: the same shape, shifted and scaled. Per-pixel normalisation gives 0.63, 0.50, 0.60, 0.50: the profile is flattened and pixel 3 now exceeds pixel 2.">
<text x="110" y="28" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1b202b">raw x (example)</text>
<text x="310" y="28" text-anchor="middle" font-size="12.5" font-weight="700" fill="#005ab5">pooled: (x − 0.2) / 0.25</text>
<text x="500" y="28" text-anchor="middle" font-size="12.5" font-weight="700" fill="#a85400">per-pixel: (x − μ<tspan baseline-shift="sub" font-size="75%">j</tspan>) / σ<tspan baseline-shift="sub" font-size="75%">j</tspan></text>
<line x1="44" y1="180" x2="196" y2="180" stroke="#8a94a6"/>
<line x1="234" y1="147.5" x2="386" y2="147.5" stroke="#8a94a6"/>
<line x1="424" y1="147.5" x2="576" y2="147.5" stroke="#8a94a6"/>
<rect x="50" y="63" width="26" height="117" fill="#4a5568"/>
<rect x="88" y="128" width="26" height="52" fill="#4a5568"/>
<rect x="126" y="167" width="26" height="13" fill="#4a5568"/>
<rect x="164" y="177.4" width="26" height="2.6" fill="#4a5568"/>
<text x="63" y="58" text-anchor="middle" font-size="11.5" fill="#1b202b">0.90</text>
<text x="101" y="123" text-anchor="middle" font-size="11.5" fill="#1b202b">0.40</text>
<text x="139" y="162" text-anchor="middle" font-size="11.5" fill="#1b202b">0.10</text>
<text x="177" y="172" text-anchor="middle" font-size="11.5" fill="#1b202b">0.02</text>
<rect x="240" y="56.5" width="26" height="91" fill="#005ab5"/>
<rect x="278" y="121.5" width="26" height="26" fill="#005ab5"/>
<rect x="316" y="147.5" width="26" height="13" fill="#005ab5"/>
<rect x="354" y="147.5" width="26" height="23.4" fill="#005ab5"/>
<text x="253" y="51.5" text-anchor="middle" font-size="11.5" fill="#1b202b">2.80</text>
<text x="291" y="116.5" text-anchor="middle" font-size="11.5" fill="#1b202b">0.80</text>
<text x="329" y="174" text-anchor="middle" font-size="11.5" fill="#1b202b">−0.40</text>
<text x="367" y="184.5" text-anchor="middle" font-size="11.5" fill="#1b202b">−0.72</text>
<rect x="430" y="127.2" width="26" height="20.3" fill="#e69f00"/>
<rect x="468" y="131.3" width="26" height="16.2" fill="#e69f00"/>
<rect x="506" y="128" width="26" height="19.5" fill="#e69f00"/>
<rect x="544" y="131.3" width="26" height="16.2" fill="#e69f00"/>
<text x="443" y="121" text-anchor="middle" font-size="11.5" fill="#1b202b">0.63</text>
<text x="481" y="121" text-anchor="middle" font-size="11.5" fill="#1b202b">0.50</text>
<text x="519" y="121" text-anchor="middle" font-size="11.5" fill="#1b202b">0.60</text>
<text x="557" y="121" text-anchor="middle" font-size="11.5" fill="#1b202b">0.50</text>
<text x="63" y="200" text-anchor="middle" font-size="11" fill="#4a5263">centre</text>
<text x="177" y="200" text-anchor="middle" font-size="11" fill="#4a5263">edge</text>
<text x="253" y="200" text-anchor="middle" font-size="11" fill="#4a5263">centre</text>
<text x="367" y="200" text-anchor="middle" font-size="11" fill="#4a5263">edge</text>
<text x="443" y="200" text-anchor="middle" font-size="11" fill="#4a5263">centre</text>
<text x="557" y="200" text-anchor="middle" font-size="11" fill="#4a5263">edge</text>
<text x="310" y="228" text-anchor="middle" font-size="12" fill="#005ab5">same shape, shifted and scaled</text>
<text x="500" y="228" text-anchor="middle" font-size="12" fill="#a85400">flattened; pixel 3 now above pixel 2</text>
<text x="110" y="228" text-anchor="middle" font-size="12" fill="#4a5568">centre 45 times the edge</text>
</svg>
<figcaption>Pooled normalisation applies one shift and one scale to every pixel, so the profile keeps its shape (the pooled and per-pixel panels share one vertical scale). Per-pixel normalisation measures each pixel against its own history: the strong centre and the faint edge end up the same size, and the order of pixels 2 and 3 flips.</figcaption>
</figure>

## 4. Schematic

`Normalization` uses fixed statistics, the same in training and inference. `BatchNormalization` uses the current batch's statistics during `fit()` and switches to running averages for `predict()` and `evaluate()`.

<figure class="stf">
<svg viewBox="0 0 600 270" role="img" aria-label="Training lane: a mini-batch of 128 feeds per-channel batch mean and variance, then normalise and scale by gamma and shift by beta, then output; the batch statistics also update the moving mean and variance with momentum 0.99. Inference lane: any batch, even one image, is normalised with the moving mean and variance, so its output does not depend on its batch-mates.">
<text x="20" y="22" font-size="12.5" font-weight="700" fill="#005ab5">fit(): training=True</text>
<rect x="20" y="34" width="112" height="44" rx="6" fill="#eef5fc" stroke="#005ab5"/>
<text x="76" y="53" text-anchor="middle" font-size="12" fill="#1b202b">mini-batch</text>
<text x="76" y="69" text-anchor="middle" font-size="12" fill="#1b202b">of 128 images</text>
<rect x="166" y="34" width="150" height="44" rx="6" fill="#eef5fc" stroke="#005ab5"/>
<text x="241" y="53" text-anchor="middle" font-size="12" fill="#1b202b">batch mean and</text>
<text x="241" y="69" text-anchor="middle" font-size="12" fill="#1b202b">variance per channel</text>
<rect x="350" y="34" width="150" height="44" rx="6" fill="#eef5fc" stroke="#005ab5"/>
<text x="425" y="53" text-anchor="middle" font-size="12" fill="#1b202b">normalise, then</text>
<text x="425" y="69" text-anchor="middle" font-size="12" fill="#1b202b">γ · x + β (learned)</text>
<rect x="524" y="34" width="60" height="44" rx="6" fill="#f0f2f5" stroke="#4a5568"/>
<text x="554" y="61" text-anchor="middle" font-size="12" fill="#1b202b">output</text>
<line x1="132" y1="56" x2="158" y2="56" stroke="#005ab5" stroke-width="1.5"/>
<path d="M158,51 L166,56 L158,61 Z" fill="#005ab5"/>
<line x1="316" y1="56" x2="342" y2="56" stroke="#005ab5" stroke-width="1.5"/>
<path d="M342,51 L350,56 L342,61 Z" fill="#005ab5"/>
<line x1="500" y1="56" x2="516" y2="56" stroke="#005ab5" stroke-width="1.5"/>
<path d="M516,51 L524,56 L516,61 Z" fill="#005ab5"/>
<line x1="241" y1="78" x2="241" y2="112" stroke="#a85400" stroke-width="1.5" stroke-dasharray="5,3"/>
<path d="M236,112 L241,120 L246,112 Z" fill="#a85400"/>
<rect x="150" y="120" width="182" height="44" rx="6" fill="#fff6eb" stroke="#a85400"/>
<text x="241" y="139" text-anchor="middle" font-size="12" font-weight="700" fill="#a85400">moving mean and variance</text>
<text x="241" y="155" text-anchor="middle" font-size="12" fill="#a85400">0.99 × old + 0.01 × batch</text>
<text x="20" y="192" font-size="12.5" font-weight="700" fill="#4a5568">predict(), evaluate(): training=False</text>
<rect x="20" y="206" width="112" height="44" rx="6" fill="#f0f2f5" stroke="#4a5568"/>
<text x="76" y="225" text-anchor="middle" font-size="12" fill="#1b202b">any batch,</text>
<text x="76" y="241" text-anchor="middle" font-size="12" fill="#1b202b">even 1 image</text>
<rect x="350" y="206" width="150" height="44" rx="6" fill="#f0f2f5" stroke="#4a5568"/>
<text x="425" y="225" text-anchor="middle" font-size="12" fill="#1b202b">normalise with moving</text>
<text x="425" y="241" text-anchor="middle" font-size="12" fill="#1b202b">stats, then γ · x + β</text>
<rect x="524" y="206" width="60" height="44" rx="6" fill="#f0f2f5" stroke="#4a5568"/>
<text x="554" y="233" text-anchor="middle" font-size="12" fill="#1b202b">output</text>
<line x1="132" y1="228" x2="342" y2="228" stroke="#4a5568" stroke-width="1.5"/>
<path d="M342,223 L350,228 L342,233 Z" fill="#4a5568"/>
<line x1="500" y1="228" x2="516" y2="228" stroke="#4a5568" stroke-width="1.5"/>
<path d="M516,223 L524,228 L516,233 Z" fill="#4a5568"/>
<line x1="332" y1="150" x2="410" y2="198" stroke="#a85400" stroke-width="1.5" stroke-dasharray="5,3"/>
<path d="M403,200 L414,201 L408,192 Z" fill="#a85400"/>
</svg>
<figcaption>BatchNormalization in its two modes. During `fit()` each batch is normalised with its own statistics, which also feed slow running averages; at inference the running averages are used, so a prediction never depends on which other images share its batch. Here the input $x$ to $\gamma \cdot x + \beta$ is the normalised value.</figcaption>
</figure>

## 5. Formal definition

**`Normalization`.** Given training inputs, `adapt()` computes the mean $\mu$ and the population variance $\sigma^2$ over every axis that is *not* listed in `axis`. The layer then outputs
$$y = \frac{x - \mu}{\max\big(\sqrt{\sigma^2},\, \epsilon\big)}, \qquad \epsilon = 10^{-7},$$
with $\mu$ and $\sigma^2$ stored as non-trainable weights. With `axis=None` they are single numbers pooled over all images and all pixels; with `axis=(1, 2, 3)` on inputs of shape $(N, 32, 32, 1)$ there is one $\mu_j$ and $\sigma_j^2$ per pixel $j$. (The default `axis=-1` keeps the channel axis; with one channel it pools like `axis=None`.)

**`BatchNormalization`** on a feature map with $C$ channels. During training, for each channel and a batch $\mathcal{B}$ of values (all images and all positions in the batch),
$$\mu_{\mathcal{B}} = \operatorname{mean}(\mathcal{B}), \quad \sigma^2_{\mathcal{B}} = \operatorname{var}(\mathcal{B}), \quad \hat{x} = \frac{x - \mu_{\mathcal{B}}}{\sqrt{\sigma^2_{\mathcal{B}} + \epsilon}}, \quad y = \gamma\,\hat{x} + \beta,$$
and the running statistics update as $\mu_{\text{mov}} \leftarrow \rho\,\mu_{\text{mov}} + (1 - \rho)\,\mu_{\mathcal{B}}$ (likewise for the variance). At inference $\mu_{\text{mov}}$ and $\sigma^2_{\text{mov}}$ replace the batch statistics. Keras defaults: momentum $\rho = 0.99$, $\epsilon = 10^{-3}$. Per channel, $\gamma$ and $\beta$ are trainable and the two running statistics are not: $4C$ weights, $2C$ of them trainable.

## 6. Step-by-step derivation

**Why one shared affine map keeps the shape of a spectrum.**

1. Pooled normalisation is $y_j = a\,x_j + c$ for every pixel $j$, with the same $a = 1/\sigma > 0$ and $c = -\mu/\sigma$.
2. Differences scale uniformly: $y_j - y_k = a\,(x_j - x_k)$.
3. So every ratio of differences is unchanged, $\dfrac{y_j - y_k}{y_k - y_l} = \dfrac{x_j - x_k}{x_k - x_l}$, and the order of pixels is unchanged because $a > 0$. In Section 3: $\dfrac{0.90 - 0.40}{0.40 - 0.10} = 1.667 = \dfrac{2.80 - 0.80}{0.80 - (-0.40)}$.
4. Per-pixel normalisation uses $a_j = 1/\sigma_j$, different for each pixel, so step 2 fails: $y_j - y_k = x_j/\sigma_j - x_k/\sigma_k + \text{const}$. Pixels with a small training spread (quiet high frequencies near the edge) are magnified the most.

<details>
<summary>Go deeper: why centring and scaling help gradient descent</summary>

For a linear unit $z = w^\top x$ trained with squared error, the Hessian of the loss with respect to $w$ is the input second-moment matrix $\mathbb{E}[x x^\top] = \Sigma + \mu\mu^\top$. A large common mean $\mu$ adds one big eigenvalue along $\mu$, and very different input variances spread the eigenvalues apart; both raise the ratio $\lambda_{\max}/\lambda_{\min}$ that limits the step size and slows the descent ([Gradient Descent](gradient-descent-backprop.html), Go deeper). Subtracting the mean removes $\mu\mu^\top$, and scaling to unit variance brings the diagonal to 1 ([LeCun et al., 2012](../references.html#ref-lecun2012)). Pooled normalisation does the centring and fixes the overall scale; it deliberately keeps the differences between pixels, because in a spectrum those differences are the signal.

Running statistics in BatchNormalization forget old batches geometrically: after $n$ steps an old batch's weight is $0.99^{n}$, so the averages reflect roughly the last $1/(1 - 0.99) = 100$ steps, about $0.6$ of an epoch at batch 128.

</details>

## 7. Worked example (Project 1, what is stored and what is pooled)

1. **What `adapt()` sees.** The training split only: $20{,}996$ images of $32 \times 32 = 1{,}024$ pixels, $20{,}996 \times 1{,}024 = 21{,}499{,}904$ values in $[0, 1]$, pooled into one mean and one variance. Validation and test images never enter `adapt()` ([Data Leakage](data-leakage.html)).
2. **What is stored in the `.keras` file.** `Normalization(axis=None)` stores $3$ non-trainable values (mean, variance, and a count); `axis=(1, 2, 3)` stores $1{,}024 + 1{,}024 + 1 = 2{,}049$ (both checked in Keras 3.15.1, Section 9). Neither adds trainable parameters.
3. **Per-pixel statistics are thinner.** Each of the $1{,}024$ per-pixel means rests on $20{,}996$ values instead of $21{,}499{,}904$. That is still plenty for a mean, but the variance of the quietest edge pixels is small, and dividing by it magnifies their noise.
4. **BatchNormalization after a first convolution.** For a $3 \times 3$ `Conv2D` with 64 filters and `padding="valid"` on a $32 \times 32$ input, the feature map is $30 \times 30 \times 64$. A BatchNormalization layer there adds $4 \times 64 = 256$ weights, $128$ trainable; at batch 128 each channel's batch statistics come from $128 \times 30 \times 30 = 115{,}200$ values. The final batch of an epoch holds only $4$ images ([Gradient Descent](gradient-descent-backprop.html), Section 7), so its statistics rest on $3{,}600$ values per channel.

## 8. Try it: Normalisation Mode Explorer

<section class="widget-card" data-widget="nn-norm">
  <div class="widget-head">
    <h3>Normalisation Mode Explorer</h3>
    <button type="button" class="btn-reset">Reset</button>
  </div>
  <p class="w-what">Six pixel values, from the bright centre to the faint edge of one example spectrum (four to choose from). Grey bars are the raw values, coloured bars the values after the chosen normalisation: subtract a mean and divide by a standard deviation (SD, the spread), so values sit near 0. It answers which kind of normalisation keeps the spectrum's shape.</p>
  <div class="w-how">
    <p class="w-how-title">How to use</p>
    <ol>
      <li>Press a mode button, for example <b>Per-pixel</b>: the coloured bars show the same six pixels after that normalisation.</li>
      <li>Compare the coloured bars with the grey ones: does the falling centre-to-edge shape survive?</li>
      <li>Open <i>More controls</i> to choose the image or the batch-mate (moving that slider switches to BatchNorm, training), or <b>Play</b> the morph from raw to normalised.</li>
    </ol>
    <details class="w-terms">
      <summary>Words used here (4)</summary>
      <dl>
        <dt>Pooled</dt><dd>One mean and one SD for all pixels together; the Keras layer Normalization(axis=None) that Project 1 uses.</dd>
        <dt>Per-pixel</dt><dd>Each pixel position gets its own mean and SD over the 4 images.</dd>
        <dt>BatchNorm, training and inference</dt><dd>BatchNorm is a layer that rescales its inputs with their mean and variance: while training it uses the statistics of the current batch, when predicting (inference) stored statistics.</dd>
        <dt>Batch-mate</dt><dd>The other image in the same batch of two.</dd>
      </dl>
    </details>
  </div>
  <div class="widget-controls" role="group" aria-label="Normalisation mode">
    <button type="button" class="btn" data-nn-set="mode:raw">Raw</button>
    <button type="button" class="btn" data-nn-set="mode:pooled">Pooled (Normalization(axis=None))</button>
    <button type="button" class="btn" data-nn-set="mode:pixel">Per-pixel</button>
    <button type="button" class="btn" data-nn-set="mode:bntrain">BatchNorm, training</button>
    <button type="button" class="btn" data-nn-set="mode:bninfer">BatchNorm, inference</button>
  </div>
  <details class="w-more">
    <summary>More controls</summary>
  <div class="widget-controls" role="group" aria-label="Image shown">
    <button type="button" class="btn" data-nn-set="img:0">Image 1</button>
    <button type="button" class="btn" data-nn-set="img:1">Image 2</button>
    <button type="button" class="btn" data-nn-set="img:2">Image 3</button>
    <button type="button" class="btn" data-nn-set="img:3">Image 4</button>
  </div>
  <div class="widget-controls">
    <div class="control-group">
      <label for="nm-mate"><span>BatchNorm batch-mate (training mode):</span> <span data-nn-out="mate"></span></label>
      <input id="nm-mate" type="range" min="0" max="3" step="1" value="1" data-nn="mate">
    </div>
  </div>
  <div class="widget-controls" role="group" aria-label="Morph from raw to normalised">
    <button type="button" class="btn" data-nn-step="-1">◀ Prev</button>
    <button type="button" class="btn" data-nn-play aria-pressed="false">Play</button>
    <button type="button" class="btn" data-nn-step="1">Next ▶</button>
  </div>
  <p class="nn-step" aria-live="polite"></p>
  </details>
  <div class="nn-plot" tabindex="0" aria-label="Raw and normalised pixel values. Use the left and right arrow keys to morph from raw to normalised.">
    <svg class="nn-svg" role="img" aria-label="Bars of the six pixel values before and after normalisation"></svg>
  </div>
  <p class="w-notice" aria-live="polite"><span class="w-notice-label">What to notice:</span> <span class="w-notice-text"></span></p>
  <details class="w-explain">
    <summary>Explain more</summary>
  <div class="widget-readout"></div>
  <p class="predict-prompt"><b>Predict:</b> Six pixels run from the centre of a spectrum to its edge (four example training images). Which mode keeps the falling profile of image 1, and which makes the faint edge look as important as the bright centre? Then compare <i>BatchNorm, training</i> with two different batch-mates.</p>
  <p class="takeaway"><b>Takeaway:</b> Pooled normalisation is one shift and one scale, so the spectrum keeps its shape and every ratio of differences. Per-pixel normalisation rescales each frequency separately and erases the centre-to-edge contrast. BatchNorm in training mode makes an image's output depend on its batch-mates; inference mode removes that dependence.</p>
  <p class="w-why"><b>Why this matters for the project:</b> from Step 3 on, every model starts with a Normalization(axis=None) layer adapted on the training split only; one pooled mean and variance keeps the relative strength of the spatial frequencies in each spectrum intact, while per-pixel and no normalisation are Step 5 ablations.</p>
  </details>
</section>

## 9. Runnable Python code

<p class="code-what"><strong>What this code shows:</strong> how many values pooled and per-pixel normalisation store, that <code>adapt()</code> matches the NumPy mean and variance, and that one shared shift and scale keeps every ratio of pixel differences.</p>

```python
import os
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "3"
import numpy as np
import keras

# Stand-in training spectra in [0, 1]: bright centre (16, 16), fading with distance r
rng = np.random.default_rng(0)
i, j = np.indices((32, 32))
r = np.hypot(i - 16, j - 16)
x_train = (np.exp(-r / 5) * rng.uniform(0.6, 1.0, (500, 32, 32)))[..., None].astype("float32")

pooled = keras.layers.Normalization(axis=None)        # one mean, one variance
pooled.adapt(x_train)
per_pixel = keras.layers.Normalization(axis=(1, 2, 3))  # 1,024 means, 1,024 variances
per_pixel.adapt(x_train)
print("stored values:", pooled.count_params(), "vs", per_pixel.count_params(),
      "| trainable:", len(pooled.trainable_weights) + len(per_pixel.trainable_weights))

# adapt() uses the population mean and variance of every training value
mean, var = pooled.get_weights()[:2]
print("matches numpy:", np.isclose(mean, x_train.mean(), atol=1e-6),
      np.isclose(var, x_train.var(), atol=1e-6))

# One shared affine map keeps every ratio of pixel differences; per-pixel scaling does not
x = x_train[:1]
a, b, c = (0, 16, 16, 0), (0, 16, 20, 0), (0, 16, 24, 0)
ratio = lambda t: (t[a] - t[b]) / (t[b] - t[c])
print(f"ratio raw {ratio(x):.4f}  pooled {ratio(pooled(x).numpy()):.4f}  "
      f"per-pixel {ratio(per_pixel(x).numpy()):.4f}")
# stored values: 3 vs 2049 | trainable: 0
# matches numpy: True True
# ratio raw 1.7806  pooled 1.7806  per-pixel -0.3186
```

## 10. Common misconceptions

- **"Normalising with all 30,000 images is harmless because no labels are used."** The statistics would then carry information from the validation and test images into the model, which the Step 2 protocol forbids; `adapt()` sees the training split only.
- **"Per-pixel normalisation is always more careful."** For natural images it can help; for a centred spectrum it discards the very contrast between frequencies that distinguishes the classes, and it magnifies noise in quiet pixels.
- **"BatchNormalization behaves the same at test time."** It uses batch statistics in `fit()` and running averages in `predict()`; Keras switches automatically, but a model called directly with `training=True` would normalise each test batch by its own statistics.
- **"`Normalization` adds parameters to the efficiency count."** Its mean and variance are non-trainable; the ranking counts trainable parameters.

## 11. Exercises

<details>
<summary>Exercise 1: With pooled $\mu = 0.2$, $\sigma = 0.25$, which raw value maps to $0$ and which to $1$? What does a raw $0$ map to?</summary>

$0$ comes from $x = \mu = 0.2$; $1$ from $x = \mu + \sigma = 0.45$; a raw $0$ maps to $(0 - 0.2)/0.25 = -0.8$.

</details>

<details>
<summary>Exercise 2: How many weights, and how many trainable, does BatchNormalization add after a 128-filter convolution?</summary>

$4 \times 128 = 512$ weights: $\gamma$ and $\beta$ ($256$, trainable) and the moving mean and variance ($256$, not trainable).

</details>

<details>
<summary>Exercise 3: In Section 3, compute the per-pixel ratio $(y_1 - y_2)/(y_2 - y_3)$ and compare it with the raw ratio.</summary>

$y = (0.625, 0.5, 0.6, 0.5)$, so $(0.625 - 0.5)/(0.5 - 0.6) = 0.125 / (-0.1) = -1.25$, against $+1.667$ for the raw and pooled values: even the sign of the second difference flips.

</details>

## 12. Sources

[LeCun et al. (2012)](../references.html#ref-lecun2012) (centring and scaling inputs for efficient training) · [Chollet & Watson (2025)](../references.html#ref-chollet2025) (`Normalization` inside the model, BatchNormalization) · [Kapoor & Narayanan (2023)](../references.html#ref-kapoor2023) (preprocessing fitted on all data as a leakage path) · Step 2 rule ([Step 2](../step-2.html)) and Step 5 ablations ([Step 5](../step-5.html)).
