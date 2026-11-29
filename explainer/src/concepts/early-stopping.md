---
title: Early Stopping & Checkpointing
topic: nn
step_link: step-3.html
step_label: Steps 3–5
one_line: Stopping when the monitored validation metric has not improved for a set number of epochs, restoring the best weights, and why Project 1 monitors validation accuracy rather than validation loss when about 10% of labels are random.
prereqs: overfitting-underfitting-capacity, softmax-cross-entropy, label-noise
plain: Early stopping watches the validation score during training, keeps the best version seen so far, and stops once there has been no improvement for a set number of epochs (the patience). It saves time and stops the model before it spends long memorising noise.
---

## 1. Why it matters here

Every Step 3 run uses `EarlyStopping(monitor="val_accuracy", mode="max", patience=10, restore_best_weights=True)` with at most 100 epochs ([Step 3](../step-3.html) protocol), and cleaning arm A in Step 5 is "keep all images, with early stopping". Early stopping decides how long each model trains, which weights are kept, and part of the training time the project reports. It is also a defence against noisy labels: networks fit the clean, shared patterns first and memorise random labels later ([Arpit et al., 2017](../references.html#ref-arpit2017)), and stopping in between is provably robust to label noise for over-parameterised networks ([Li et al., 2020](../references.html#ref-li2020)).

## 2. Prerequisites

[Overfitting, Underfitting & Model Capacity](overfitting-underfitting-capacity.html) · [Softmax & Cross-Entropy](softmax-cross-entropy.html) · [Label Noise](label-noise.html).

## 3. Concrete example

An example run with `patience=3` (an example sequence, not a Project 1 result). After each epoch Keras checks whether validation accuracy beat the best so far; if not, a counter `wait` goes up, and training stops when `wait` reaches the patience.

<figure class="stf">
<svg viewBox="0 0 600 252" role="img" aria-label="Validation accuracy by epoch: 0.70, 0.75, 0.78, 0.78, 0.77, 0.79, 0.76, 0.78, 0.79. The wait counter reads 0, 0, 0, 1, 2, 0, 1, 2, 3. Epoch 4 ties epoch 3 and does not reset the counter; epoch 9 ties the best, 0.79, and the counter reaches 3, so training stops after epoch 9 and restores the weights of epoch 6. Epochs 10 and 11, with 0.77 and 0.80, are never run.">
<line x1="50" y1="152.9" x2="575" y2="152.9" stroke="#e3e8ef"/>
<line x1="50" y1="110" x2="575" y2="110" stroke="#e3e8ef"/>
<line x1="50" y1="67.1" x2="575" y2="67.1" stroke="#e3e8ef"/>
<line x1="50" y1="170" x2="575" y2="170" stroke="#8a94a6"/>
<line x1="50" y1="40" x2="50" y2="170" stroke="#8a94a6"/>
<text x="44" y="156.9" text-anchor="end" font-size="11" fill="#4a5263">0.70</text>
<text x="44" y="114" text-anchor="end" font-size="11" fill="#4a5263">0.75</text>
<text x="44" y="71.1" text-anchor="end" font-size="11" fill="#4a5263">0.80</text>
<rect x="478" y="40" width="97" height="130" fill="#f0f2f5" opacity="0.8"/>
<text x="526" y="54" text-anchor="middle" font-size="11.5" fill="#4a5568">never run</text>
<polyline points="70,152.9 118,110 166,84.3 214,84.3 262,92.9 310,75.7 358,101.4 406,84.3 454,75.7" fill="none" stroke="#a85400" stroke-width="2"/>
<polyline points="454,75.7 502,92.9 550,67.1" fill="none" stroke="#8a94a6" stroke-width="1.5" stroke-dasharray="4,4"/>
<g fill="#a85400"><circle cx="70" cy="152.9" r="4.5"/><circle cx="118" cy="110" r="4.5"/><circle cx="166" cy="84.3" r="4.5"/><circle cx="214" cy="84.3" r="4.5"/><circle cx="262" cy="92.9" r="4.5"/><circle cx="358" cy="101.4" r="4.5"/><circle cx="406" cy="84.3" r="4.5"/><circle cx="454" cy="75.7" r="4.5"/></g>
<circle cx="310" cy="75.7" r="6" fill="#1e6b43" stroke="#fff" stroke-width="1.5"/>
<circle cx="310" cy="75.7" r="10" fill="none" stroke="#1e6b43" stroke-width="2"/>
<g fill="#fff" stroke="#8a94a6" stroke-width="1.5"><circle cx="502" cy="92.9" r="4.5"/><circle cx="550" cy="67.1" r="4.5"/></g>
<line x1="454" y1="40" x2="454" y2="170" stroke="#c8102e" stroke-width="1.8" stroke-dasharray="5,3"/>
<path d="M444,36 C410,24 350,24 316,58" fill="none" stroke="#1e6b43" stroke-width="1.6"/>
<path d="M312,52 L315,62 L322,55 Z" fill="#1e6b43"/>
<text x="380" y="16" text-anchor="middle" font-size="12" font-weight="700" fill="#1e6b43">restore epoch 6 weights</text>
<text x="214" y="70" text-anchor="middle" font-size="11.5" fill="#4a5263">tie: no reset</text>
<text x="310" y="104" text-anchor="middle" font-size="11.5" font-weight="700" fill="#1e6b43">best</text>
<text x="462" y="120" font-size="11.5" font-weight="700" fill="#c8102e">stop</text>
<g font-size="11.5" text-anchor="middle" fill="#4a5263">
<text x="70" y="188">1</text><text x="118" y="188">2</text><text x="166" y="188">3</text><text x="214" y="188">4</text><text x="262" y="188">5</text><text x="310" y="188">6</text><text x="358" y="188">7</text><text x="406" y="188">8</text><text x="454" y="188">9</text><text x="502" y="188">10</text><text x="550" y="188">11</text>
</g>
<g font-size="12" font-weight="700" text-anchor="middle" fill="#1b202b">
<text x="70" y="214">0</text><text x="118" y="214">0</text><text x="166" y="214">0</text><text x="214" y="214">1</text><text x="262" y="214">2</text><text x="310" y="214">0</text><text x="358" y="214">1</text><text x="406" y="214">2</text><text x="454" y="214" fill="#c8102e">3</text>
</g>
<text x="44" y="188" text-anchor="end" font-size="11.5" fill="#4a5263">epoch</text>
<text x="44" y="214" text-anchor="end" font-size="11.5" font-weight="700" fill="#1b202b">wait</text>
<text x="20" y="242" font-size="12" fill="#1b202b">improvement = strictly greater than the best so far; epoch 9 only ties 0.79</text>
</svg>
<figcaption>Early stopping with patience 3 on an example sequence. Ties do not count as improvement, so the counter keeps running through epoch 4 and epoch 9. Training stops after epoch 9 and the weights of epoch 6 are restored; the higher value an epoch 11 would have reached is never seen.</figcaption>
</figure>

## 4. Schematic

On data with noisy labels, validation loss and validation accuracy can disagree about the best epoch. As the network grows confident, the few validation images with random labels cost more and more cross-entropy ([Softmax & Cross-Entropy](softmax-cross-entropy.html)), so the loss turns up while accuracy is still improving.

<figure class="stf">
<svg viewBox="0 0 600 334" role="img" aria-label="Example curves over 60 epochs. Top: training accuracy rises towards 100%; validation accuracy rises to 85.3% at epoch 30 and drifts down slowly. Bottom: validation loss falls to its minimum at epoch 16 and then rises. Monitoring validation loss with patience 10 stops after epoch 26 and keeps epoch 16 (validation accuracy 83.0%); monitoring validation accuracy stops after epoch 40 and keeps epoch 30 (85.3%).">
<line x1="40" y1="14" x2="62" y2="14" stroke="#005ab5" stroke-width="2.5"/>
<text x="68" y="18" font-size="12" fill="#005ab5">training accuracy</text>
<line x1="200" y1="14" x2="222" y2="14" stroke="#a85400" stroke-width="2.5"/>
<text x="228" y="18" font-size="12" fill="#a85400">validation accuracy</text>
<line x1="380" y1="14" x2="402" y2="14" stroke="#a85400" stroke-width="2.5" stroke-dasharray="6,4"/>
<text x="408" y="18" font-size="12" fill="#a85400">validation loss</text>
<clipPath id="es4-a"><rect x="60" y="30" width="512" height="100"/></clipPath>
<clipPath id="es4-l"><rect x="60" y="160" width="512" height="90"/></clipPath>
<rect x="60" y="30" width="510" height="100" fill="none" stroke="#8a94a6"/>
<rect x="60" y="160" width="510" height="90" fill="none" stroke="#8a94a6"/>
<line x1="60" y1="96.7" x2="570" y2="96.7" stroke="#e3e8ef"/>
<line x1="60" y1="63.3" x2="570" y2="63.3" stroke="#e3e8ef"/>
<line x1="60" y1="220" x2="570" y2="220" stroke="#e3e8ef"/>
<line x1="60" y1="182.5" x2="570" y2="182.5" stroke="#e3e8ef"/>
<text x="54" y="134" text-anchor="end" font-size="11" fill="#4a5263">70%</text>
<text x="54" y="100.7" text-anchor="end" font-size="11" fill="#4a5263">80%</text>
<text x="54" y="67.3" text-anchor="end" font-size="11" fill="#4a5263">90%</text>
<text x="54" y="34" text-anchor="end" font-size="11" fill="#4a5263">100%</text>
<text x="54" y="224" text-anchor="end" font-size="11" fill="#4a5263">0.8</text>
<text x="54" y="186.5" text-anchor="end" font-size="11" fill="#4a5263">1.3</text>
<text x="54" y="164" text-anchor="end" font-size="11" fill="#4a5263">1.6</text>
<g clip-path="url(#es4-a)">
<polyline points="60,278 69,238 77,206 86,179 95,158 103,140 112,125 121,114 129,104 138,96 146,89 155,84 164,78 172,73 181,68 190,65 198,61 207,59 216,56 224,54 233,52 242,50 250,49 259,47 267,46 276,45 285,44 293,43 302,42 311,42 319,41 328,40 337,40 345,39 354,39 363,38 371,38 380,37 388,37 397,36 406,36 414,36 423,35 432,35 440,35 449,35 458,34 466,34 475,34 484,34 492,33 501,33 509,33 518,33 527,33 535,33 544,32 553,32 561,32 570,32" fill="none" stroke="#005ab5" stroke-width="2"/>
<polyline points="60,278 69,243 77,216 86,192 95,170 103,153 112,141 121,132 129,123 138,113 146,105 155,101 164,99 172,95 181,89 190,87 198,88 207,88 216,87 224,84 233,83 242,85 250,85 259,83 267,80 276,79 285,81 293,82 302,80 311,79 319,81 328,84 337,85 345,83 354,82 363,83 371,85 380,85 388,82 397,80 406,82 414,85 423,84 432,83 440,83 449,86 458,88 466,87 475,85 484,85 492,87 501,88 509,86 518,84 527,84 535,87 544,89 553,88 561,86 570,88" fill="none" stroke="#a85400" stroke-width="2.2"/>
</g>
<g clip-path="url(#es4-l)">
<polyline points="60,123 69,155 77,178 86,196 95,208 103,218 112,225 121,231 129,236 138,239 146,241 155,242 164,243 172,244 181,245 190,245 198,244 207,244 216,244 224,244 233,243 242,243 250,241 259,240 267,240 276,239 285,238 293,237 302,235 311,234 319,233 328,232 337,231 345,229 354,227 363,226 371,224 380,223 388,221 397,219 406,217 414,215 423,213 432,211 440,209 449,206 458,204 466,202 475,200 484,198 492,195 501,192 509,189 518,187 527,185 535,182 544,178 553,175 561,173 570,170" fill="none" stroke="#a85400" stroke-width="2.2" stroke-dasharray="6,4"/>
</g>
<g stroke-width="1.6" stroke-dasharray="4,3">
<line x1="190" y1="30" x2="190" y2="250" stroke="#c8102e"/>
<line x1="276" y1="30" x2="276" y2="250" stroke="#c8102e"/>
<line x1="311" y1="30" x2="311" y2="250" stroke="#1e6b43"/>
<line x1="397" y1="30" x2="397" y2="250" stroke="#1e6b43"/>
</g>
<circle cx="190" cy="86.8" r="5" fill="#c8102e" stroke="#fff" stroke-width="1.5"/>
<circle cx="311" cy="79" r="5" fill="#1e6b43" stroke="#fff" stroke-width="1.5"/>
<circle cx="190" cy="244.9" r="5" fill="#c8102e" stroke="#fff" stroke-width="1.5"/>
<g font-size="11" fill="#4a5263" text-anchor="middle">
<text x="60" y="266">1</text><text x="138" y="266">10</text><text x="190" y="266">16</text><text x="276" y="266">26</text><text x="311" y="266">30</text><text x="397" y="266">40</text><text x="484" y="266">50</text><text x="570" y="266">60</text>
</g>
<text x="570" y="282" text-anchor="end" font-size="11.5" fill="#4a5263">epoch</text>
<line x1="40" y1="298" x2="62" y2="298" stroke="#c8102e" stroke-width="2" stroke-dasharray="4,3"/>
<text x="68" y="302" font-size="12" fill="#c8102e">monitor validation loss: best epoch 16, stops after 26, keeps 83.0%</text>
<line x1="40" y1="320" x2="62" y2="320" stroke="#1e6b43" stroke-width="2" stroke-dasharray="4,3"/>
<text x="68" y="324" font-size="12" fill="#1e6b43">monitor validation accuracy: best epoch 30, stops after 40, keeps 85.3%</text>
</svg>
<figcaption>Example curves (illustrative formulas, not Project 1 results), patience 10. The validation loss bottoms out at epoch 16 and rises, while validation accuracy keeps improving until epoch 30. Watching the loss would stop after epoch 26 and keep a model 2.3 percentage points less accurate.</figcaption>
</figure>

## 5. Formal definition

Let $s_e$ be the monitored validation score after epoch $e = 1, 2, \dots$ (higher is better for `mode="max"`), $p$ the patience, and $\delta \ge 0$ the minimum improvement (`min_delta`, default $0$). Keras 3.15.1 keeps the best score $s^\ast$, its epoch $e^\ast$, and a counter $w$:

1. $w \leftarrow w + 1$.
2. If $s_e - \delta > s^\ast$ (a **strict** improvement), set $s^\ast \leftarrow s_e$, $e^\ast \leftarrow e$, save a copy of the weights, and $w \leftarrow 0$.
3. Otherwise, if $w \ge p$, stop training after epoch $e$.

With `restore_best_weights=True` the weights of epoch $e^\ast$ are loaded when training ends, whether it ended by stopping early or by reaching the epoch limit. With `mode="min"` the comparison is $s_e + \delta < s^\ast$. `ModelCheckpoint(filepath, monitor="val_accuracy", mode="max", save_best_only=True)` applies the same strict comparison and writes the model to disk at each improvement, so the file on disk always holds the best epoch so far, even if training crashes.

## 6. Step-by-step derivation

**When does a run stop?** If the best epoch is $e^\ast$ and nothing after it beats $s^\ast$, the counter reaches $p$ after epoch $e^\ast + p$. So the run lasts $\min(e^\ast + p,\, E_{\max})$ epochs, of which $\min(p,\, E_{\max} - e^\ast)$ come after the best; those are the price of patience.

**Why ties matter for accuracy.** Validation accuracy on $4{,}502$ images can only take the values $k / 4{,}502$, steps of $0.0222$ percentage points, so exact ties are common. A tie is not an improvement: the counter keeps running and the *earliest* epoch with the best accuracy is kept.

<details>
<summary>Go deeper: why early stopping resists label noise, and why the validation score at the best epoch is optimistic</summary>

[Arpit et al. (2017)](../references.html#ref-arpit2017) found that networks trained on partly random labels first fit the examples that share patterns, and only later fit the randomly labelled ones one by one. [Li et al. (2020)](../references.html#ref-li2020) prove that for sufficiently wide networks trained by gradient descent, the early iterations move the weights towards a fit of the clean labels, and fitting the corrupted ones requires moving much farther from the initialisation; stopping early therefore returns a model that predicts the true labels even where the training labels are wrong. Patience trades the risk of stopping on a temporary plateau against the cost of extra epochs spent memorising.

Choosing the epoch with the best validation accuracy is itself a selection on the validation split, so that best value is slightly optimistic, like the maximum of several noisy measurements. At around 85% on $4{,}502$ images one measurement has a standard error of $\sqrt{0.85 \times 0.15 / 4{,}502} = 0.53$ percentage points ([Standard Error & CI](standard-error-ci.html)); the maximum over many correlated epochs sits a fraction of that above the true value. This is one reason Project 1 compares models with several seeds and keeps the test split for one final measurement.

</details>

## 7. Worked example (Project 1, patience 10 at 165 steps per epoch)

1. **Training length.** At batch 128 one epoch is $165$ steps. If the best epoch is 30, the run stops after epoch $40$: $40 \times 165 = 6{,}600$ steps, of which $10 \times 165 = 1{,}650$ come after the best. If the best epoch is 95, the 100-epoch limit ends the run first: $16{,}500$ steps, $825$ after the best, and Keras still restores epoch 95.
2. **Resolution of the monitored value.** $1 / 4{,}502 = 0.0222$ percentage points per image. A new best needs at least one more correctly classified validation image than the previous best.
3. **Why not monitor the loss.** Step 2 places $238$ validation images above $\tau = 2.7595$, with labels at chance. If the model puts $p = 0.0125$ on each of their labels, they add $238 \times 4.382 / 4{,}502 = 0.232$ to the mean validation loss ([Softmax & Cross-Entropy](softmax-cross-entropy.html), Section 7), and that contribution keeps growing as the network becomes more confident, even while accuracy on the clean images improves. The project's selection metric is accuracy (decided at Step 1), so it is also the monitored value.
4. **What is logged.** The epoch count in `artifacts/experiments.csv` is the number of epochs actually run; the reported validation accuracy is that of the restored best epoch.

## 8. Try it: Early-Stopping Simulator

<section class="widget-card" data-widget="nn-earlystop">
  <div class="widget-head">
    <h3>Early-Stopping Simulator</h3>
    <button type="button" class="btn-reset">Reset</button>
  </div>
  <p class="w-what">Example training and validation curves (made up, not Project 1 results) with an early-stopping rule applied. It answers which epoch gives the best model, after which epoch training stops, and which model is kept.</p>
  <div class="w-how">
    <p class="w-how-title">How to use</p>
    <ol>
      <li>Press <b>Watch validation loss</b>, then <b>Watch validation accuracy</b>: the green and red lines move.</li>
      <li>The green dashed line is the best epoch, the red line is where training stops, and the shaded band between them is the patience.</li>
      <li>Open <i>More controls</i> to switch restoring the best weights, change the patience, pick a preset, or <b>Play</b> the epochs one at a time.</li>
    </ol>
    <details class="w-terms">
      <summary>Words used here (3)</summary>
      <dl>
        <dt>Epoch</dt><dd>One pass over the training images.</dd>
        <dt>Early stopping, patience</dt><dd>Training stops when the validation score has not improved for that many epochs (the patience), and the best weights are kept.</dd>
        <dt>Restore best weights</dt><dd>On: the model from the best epoch is kept. Off: the model from the last epoch run is kept.</dd>
      </dl>
    </details>
  </div>
  <div class="widget-controls" role="group" aria-label="Monitored metric">
    <button type="button" class="btn" data-nn-set="mon:acc">Watch validation accuracy (monitor="val_accuracy")</button>
    <button type="button" class="btn" data-nn-set="mon:loss">Watch validation loss (monitor="val_loss")</button>
  </div>
  <details class="w-more">
    <summary>More controls</summary>
  <div class="widget-controls" role="group" aria-label="restore_best_weights">
    <button type="button" class="btn" data-nn-set="restore:1">Restore best weights: on (restore_best_weights=True)</button>
    <button type="button" class="btn" data-nn-set="restore:0">Restore best weights: off (False)</button>
  </div>
  <div class="widget-controls">
    <div class="control-group">
      <label for="es-p"><span>Patience (epochs):</span> <span data-nn-out="pat"></span></label>
      <input id="es-p" type="range" min="0" max="20" step="1" value="10" data-nn="pat">
    </div>
  </div>
  <div class="widget-controls" role="group" aria-label="Presets">
    <button type="button" class="btn" data-nn-preset="proj">Project 1 rule (watch accuracy, patience 10, restore on)</button>
    <button type="button" class="btn" data-nn-preset="impatient">Patience 0 (watch accuracy, restore on)</button>
    <button type="button" class="btn" data-nn-preset="norestore">No restore (watch accuracy, patience 10)</button>
  </div>
  <div class="widget-controls" role="group" aria-label="Epochs">
    <button type="button" class="btn" data-nn-step="-1">◀ Prev</button>
    <button type="button" class="btn" data-nn-play aria-pressed="false">Play</button>
    <button type="button" class="btn" data-nn-step="1">Next ▶</button>
  </div>
  <p class="nn-step" aria-live="polite"></p>
  </details>
  <div class="nn-plot" tabindex="0" aria-label="Accuracy and loss curves with the best and stopping epochs. Use the left and right arrow keys to step through epochs.">
    <svg class="nn-svg" role="img" aria-label="Training and validation accuracy, validation loss, the patience window, and the best and stopping epochs"></svg>
  </div>
  <p class="w-legend"><span><i class="sw line" style="--c:#005ab5"></i>blue: training accuracy</span><span><i class="sw line" style="--c:#a85400"></i>orange: validation accuracy (top) and validation loss (dashed, bottom)</span><span><i class="sw dash" style="--c:#1e6b43"></i>green dashed line and dot: the best epoch</span><span><i class="sw line" style="--c:#c8102e"></i>red line: training stops</span><span><i class="sw band" style="--c:#e7b778"></i>shaded band: the patience window</span><span><i class="sw line" style="--c:#e7b778"></i>faded curves: epochs that are never run</span></p>
  <p class="w-notice" aria-live="polite"><span class="w-notice-label">What to notice:</span> <span class="w-notice-text"></span></p>
  <details class="w-explain">
    <summary>Explain more</summary>
  <div class="widget-readout"></div>
  <p class="predict-prompt"><b>Predict:</b> With these example curves, press <i>Play</i> for <code>val_accuracy</code> with patience 10. Then switch the monitor to <code>val_loss</code>: at which epoch does training stop, and how much validation accuracy do the restored weights lose? Try patience 0 and 20 as well.</p>
  <p class="takeaway"><b>Takeaway:</b> The run stops $p$ epochs (the patience) after the last strict improvement of the monitored value (a tie does not count), and restoring returns the weights of that best epoch. When noisy labels make validation loss rise early, monitoring the loss stops too soon; monitoring the selection metric, accuracy, keeps the better model.</p>
  <p class="w-why"><b>Why this matters for the project:</b> every Step 3 run uses EarlyStopping(monitor="val_accuracy", mode="max", patience=10, restore_best_weights=True) with at most 100 epochs, so this rule decides how long each model trains and which weights are kept.</p>
  </details>
</section>

## 9. Runnable Python code

<p class="code-what"><strong>What this code shows:</strong> the Keras early-stopping rule on an example sequence of validation accuracies, and how many extra steps patience 10 costs in the project.</p>

```python
import os
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "3"
import keras

# Example validation-accuracy sequence (not a Project 1 result); epoch 4 ties epoch 3
val_acc = [0.70, 0.75, 0.78, 0.78, 0.77, 0.79, 0.76, 0.78, 0.79, 0.77, 0.80]
model = keras.Sequential([keras.Input((1,)), keras.layers.Dense(1)])
model.stop_training = False                 # fit() sets this flag; here we drive the callback by hand
stop = keras.callbacks.EarlyStopping(monitor="val_accuracy", mode="max",
                                     patience=3, restore_best_weights=True)
stop.set_model(model)
stop.on_train_begin()
for epoch, acc in enumerate(val_acc):
    stop.on_epoch_end(epoch, {"val_accuracy": acc})
    print(f"epoch {epoch + 1}: val_acc {acc:.2f}, wait {stop.wait}")
    if model.stop_training:
        break
print(f"best epoch {stop.best_epoch + 1} (val_acc {stop.best:.2f}), stopped after epoch {stop.stopped_epoch + 1}")

# Project 1 budget: patience 10 at 165 steps per epoch, at most 100 epochs
for best in (30, 95):
    ran = min(best + 10, 100)
    print(f"best epoch {best}: trains {ran} epochs = {ran * 165:,} steps, {(ran - best) * 165:,} after the best")
# epoch 1: val_acc 0.70, wait 0
# epoch 2: val_acc 0.75, wait 0
# epoch 3: val_acc 0.78, wait 0
# epoch 4: val_acc 0.78, wait 1
# epoch 5: val_acc 0.77, wait 2
# epoch 6: val_acc 0.79, wait 0
# epoch 7: val_acc 0.76, wait 1
# epoch 8: val_acc 0.78, wait 2
# epoch 9: val_acc 0.79, wait 3
# best epoch 6 (val_acc 0.79), stopped after epoch 9
# best epoch 30: trains 40 epochs = 6,600 steps, 1,650 after the best
# best epoch 95: trains 100 epochs = 16,500 steps, 825 after the best
```

## 10. Common misconceptions

- **"Early stopping keeps the last epoch's weights."** Only with `restore_best_weights=False`; Project 1 restores the best epoch.
- **"Validation loss is the safer thing to monitor."** It is the default, but with noisy validation labels it rises early from confident mistakes on the noisy images; the selection metric is accuracy.
- **"Patience 0 stops at the first bad epoch, which is the most efficient."** It also stops on ordinary epoch-to-epoch noise; in Section 4 patience 0 stops after epoch 17 with a model 2.3 points worse than patience 10.
- **"Using validation data for stopping is leakage."** Validation exists to guide such choices; the leak would be stopping on the test split, which Project 1 touches once, at Step 6.

## 11. Exercises

<details>
<summary>Exercise 1: With patience 10 and at most 100 epochs, a run's best epoch is 93. How many epochs run, and which weights are kept?</summary>

The counter would reach 10 after epoch 103, but the limit ends training after epoch 100. Keras 3 still restores the best weights at the end, so epoch 93 is kept; $100 - 93 = 7$ epochs ($1{,}155$ steps) were run after the best.

</details>

<details>
<summary>Exercise 2: Validation accuracy reads 3,820, 3,841, 3,841, 3,839 correct images of 4,502 at epochs 20 to 23, with 3,841 the best so far. What is `wait` after epoch 23?</summary>

Epoch 21 sets the best (3,841, wait 0). Epoch 22 ties it, which is not an improvement (wait 1); epoch 23 is lower (wait 2). The kept epoch stays 21.

</details>

<details>
<summary>Exercise 3: Why does `ModelCheckpoint(save_best_only=True)` add safety even with `restore_best_weights=True`?</summary>

`restore_best_weights` keeps the best weights in memory and applies them at the end of `fit()`; if the process dies, they are lost. The checkpoint writes them to disk at every improvement, so the best model survives a crash and can be reloaded and checked separately.

</details>

## 12. Sources

[Arpit et al. (2017)](../references.html#ref-arpit2017) (clean patterns first, memorisation later) · [Li et al. (2020)](../references.html#ref-li2020) (early stopping is provably robust to label noise) · [Chollet & Watson (2025)](../references.html#ref-chollet2025) (`EarlyStopping` and `ModelCheckpoint` callbacks) · Step 3 training protocol ([Step 3](../step-3.html)); Step 5 cleaning arm A ([Step 5](../step-5.html)).
