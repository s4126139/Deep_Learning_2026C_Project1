---
title: Pareto Front & Dominance
topic: metrics
step_link: step-1.html
step_label: Steps 1–2
one_line: Multi-objective dominance across validation accuracy, trainable parameters, and inference speed—identifying non-dominated models for our selection rule.
prereqs: accuracy-macro-f1, params-flops-latency
plain: When you want a model that is both accurate and cheap, no single model may be best at both. The Pareto front is the set of models that cannot get better on one goal without getting worse on the other; the final choice is made from that set.
---

## 1. Why it matters here

Project 1 ranks us on **two competing axes at once**: **Model Performance (50%)** (accuracy) and **Model Efficiency & Design (30%)** (fewer trainable parameters and faster inference time). You cannot collapse three different units (`%`, `params`, `ms/image`) into one arbitrary number without hiding trade-offs ([Canziani et al., 2016](../references.html#ref-canziani2016); [Dehghani et al., 2022](../references.html#ref-dehghani2022)). Our proposed selection rule ([Step 1](../step-1.html)) and tie-breaker ([Step 2](../step-2.html)) therefore restrict choices strictly to the **Pareto front**.

## 2. Prerequisites

[Accuracy vs Macro-F1](accuracy-macro-f1.html) · [Parameters, FLOPs, Latency & Throughput](params-flops-latency.html).

## 3. Concrete example (illustrative)

Suppose two models achieve validation accuracy $88.2\%$ (Model S: $28\text{k}$ params) and $88.0\%$ (Model B: $95\text{k}$ params). Model S is **both** more accurate **and** $3.4\times$ smaller than Model B — so Model S **strictly dominates** Model B, and we should cross Model B off immediately. By contrast, between Slim-45k ($89.6\%$) and Mid-85k ($90.2\%$), neither beats the other on every metric: both sit on the **Pareto front**.

<figure>
<svg viewBox="0 0 600 236" role="img" aria-label="Validation accuracy against trainable parameters for four illustrative models. Model B at 95k and 88.0% has a better region: every point with no more parameters and no lower accuracy, edges included. Model S at 28k and 88.2% lies inside it, so S dominates B. A model on the region's edge, with equal accuracy and fewer parameters, would also dominate B. Slim-45k at 89.6% and Mid-85k at 90.2% each win on one axis, so neither dominates the other.">
<rect x="56" y="22" width="221.1" height="136.5" fill="#fff6eb"/>
<line x1="56" y1="158.5" x2="312" y2="158.5" stroke="#e6eaf0"/>
<text x="50" y="162.5" text-anchor="end" font-size="11" fill="#4a5263">88%</text>
<line x1="56" y1="106.0" x2="312" y2="106.0" stroke="#e6eaf0"/>
<text x="50" y="110.0" text-anchor="end" font-size="11" fill="#4a5263">89%</text>
<line x1="56" y1="53.5" x2="312" y2="53.5" stroke="#e6eaf0"/>
<text x="50" y="57.5" text-anchor="end" font-size="11" fill="#4a5263">90%</text>
<line x1="56.0" y1="190" x2="56.0" y2="194" stroke="#8a94a6"/>
<text x="56.0" y="207" text-anchor="middle" font-size="11" fill="#4a5263">0k</text>
<line x1="114.2" y1="190" x2="114.2" y2="194" stroke="#8a94a6"/>
<text x="114.2" y="207" text-anchor="middle" font-size="11" fill="#4a5263">25k</text>
<line x1="172.4" y1="190" x2="172.4" y2="194" stroke="#8a94a6"/>
<text x="172.4" y="207" text-anchor="middle" font-size="11" fill="#4a5263">50k</text>
<line x1="230.5" y1="190" x2="230.5" y2="194" stroke="#8a94a6"/>
<text x="230.5" y="207" text-anchor="middle" font-size="11" fill="#4a5263">75k</text>
<line x1="288.7" y1="190" x2="288.7" y2="194" stroke="#8a94a6"/>
<text x="288.7" y="207" text-anchor="middle" font-size="11" fill="#4a5263">100k</text>
<line x1="56" y1="190" x2="312" y2="190" stroke="#8a94a6"/>
<line x1="56" y1="22" x2="56" y2="190" stroke="#8a94a6"/>
<text x="312" y="224" text-anchor="end" font-size="11" fill="#4a5263">trainable parameters (fewer is better ←)</text>
<text x="14" y="106.0" text-anchor="middle" font-size="11" fill="#4a5263" transform="rotate(-90 14 106.0)">val accuracy ↑</text>
<polyline points="56,158.5 277.1,158.5 277.1,22" fill="none" stroke="#a85400" stroke-width="2"/>
<text x="64" y="38" font-size="11.5" font-weight="700" fill="#a85400">B's better region</text>
<text x="64" y="53" font-size="11" fill="#a85400">edges included</text>
<circle cx="191.0" cy="158.5" r="5.5" fill="#fff" stroke="#a85400" stroke-width="2" stroke-dasharray="2,2"/>
<text x="191.0" y="176.5" text-anchor="middle" font-size="11" fill="#a85400">on the edge: also dominates</text>
<circle cx="121.2" cy="148.0" r="6" fill="#005ab5" stroke="#fff" stroke-width="1.5"/>
<text x="112.2" y="152.0" text-anchor="end" font-size="12" font-weight="700" fill="#1b202b">S</text>
<circle cx="277.1" cy="158.5" r="6" fill="#fff" stroke="#4a5568" stroke-width="2"/>
<text x="286.1" y="162.5" text-anchor="start" font-size="12" font-weight="700" fill="#1b202b">B</text>
<circle cx="160.7" cy="74.5" r="6" fill="#005ab5" stroke="#fff" stroke-width="1.5"/>
<text x="151.7" y="78.5" text-anchor="end" font-size="12" font-weight="700" fill="#1b202b">Slim-45k</text>
<circle cx="253.8" cy="43.0" r="6" fill="#005ab5" stroke="#fff" stroke-width="1.5"/>
<text x="244.8" y="47.0" text-anchor="end" font-size="12" font-weight="700" fill="#1b202b">Mid-85k</text>
<line x1="322" y1="22" x2="322" y2="214" stroke="#d6dce6"/>
<text x="334" y="40" font-size="12" font-weight="700" fill="#005ab5">S (28k, 88.2%) vs B (95k, 88.0%)</text>
<text x="334" y="57" font-size="11.5" fill="#1b202b">fewer parameters and higher accuracy:</text>
<text x="334" y="74" font-size="11.5" fill="#1b202b">S dominates B, so B leaves the front</text>
<text x="334" y="100" font-size="12" font-weight="700" fill="#a85400">Equal accuracy, fewer parameters</text>
<text x="334" y="117" font-size="11.5" fill="#1b202b">also dominates: no worse on every axis,</text>
<text x="334" y="134" font-size="11.5" fill="#1b202b">strictly better on one</text>
<text x="334" y="160" font-size="12" font-weight="700" fill="#005ab5">Slim-45k vs Mid-85k</text>
<text x="334" y="177" font-size="11.5" fill="#1b202b">each wins on one axis: neither</text>
<text x="334" y="194" font-size="11.5" fill="#1b202b">dominates, so both stay on the front</text>
</svg>
<figcaption>A candidate sits on the Pareto front if and only if no other candidate falls inside or on the boundary of its better-on-all-axes region (not identical).</figcaption>
</figure>

## 4. Schematic

In our project, every trained model maps to a 3-D objective vector $(\text{Val Acc}\uparrow,\; \text{Params}\downarrow,\; \text{Inference time (a)}\downarrow)$, filtered in two stages:

<figure>
<svg viewBox="0 0 600 222" role="img" aria-label="Two-stage selection on the 8 illustrative models. Panel 1: all logged runs from artifacts/experiments.csv. Panel 2: the dominated runs Bloated-A, Bloated-B and Slow-C drop out, leaving the 5-model Pareto front as a staircase. Panel 3: a band reaching X percentage points below the best accuracy, with X still a proposal set after Step 3; the front run below the band is greyed out, and the rule picks the smallest and fastest front model inside the band.">
<defs><linearGradient id="pf2-band" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e6b43" stop-opacity="0.28"/><stop offset="1" stop-color="#1e6b43" stop-opacity="0"/></linearGradient>
<marker id="pf2-arr" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#4a5263"/></marker></defs>
<text x="95.0" y="20" text-anchor="middle" font-size="12" font-weight="700" fill="#1b202b">All logged runs</text>
<text x="95.0" y="37" text-anchor="middle" font-size="11" fill="#4a5263">artifacts/experiments.csv</text>
<rect x="14" y="52" width="162" height="118" rx="6" fill="#f8fafc" stroke="#d6dce6"/>
<line x1="182" y1="111.0" x2="212" y2="111.0" stroke="#4a5263" stroke-width="1.6" marker-end="url(#pf2-arr)"/>
<text x="301.0" y="20" text-anchor="middle" font-size="12" font-weight="700" fill="#005ab5">1. Pareto front</text>
<text x="301.0" y="37" text-anchor="middle" font-size="11" fill="#4a5263">drop every dominated run</text>
<rect x="220" y="52" width="162" height="118" rx="6" fill="#f8fafc" stroke="#d6dce6"/>
<line x1="388" y1="111.0" x2="418" y2="111.0" stroke="#4a5263" stroke-width="1.6" marker-end="url(#pf2-arr)"/>
<text x="507.0" y="20" text-anchor="middle" font-size="12" font-weight="700" fill="#1e6b43">2. Within X pp (proposal)</text>
<text x="507.0" y="37" text-anchor="middle" font-size="11" fill="#4a5263">pick smallest & fastest</text>
<rect x="426" y="52" width="162" height="118" rx="6" fill="#f8fafc" stroke="#d6dce6"/>
<rect x="427" y="68.7" width="160" height="44" fill="url(#pf2-band)"/>
<line x1="427" y1="68.7" x2="587" y2="68.7" stroke="#1e6b43" stroke-width="1.4"/>
<line x1="427" y1="112.7" x2="587" y2="112.7" stroke="#1e6b43" stroke-width="1" stroke-dasharray="2,2"/>
<text x="582" y="92.7" text-anchor="end" font-size="11" font-weight="700" fill="#1e6b43">X pp below best</text>
<polyline points="235.3,154.7 245.0,154.7 245.0,100.8 255.4,100.8 255.4,80.4 279.7,80.4 279.7,71.7 361.8,71.7 361.8,68.7 378.0,68.7" fill="none" stroke="#005ab5" stroke-width="1.6" stroke-dasharray="4,3"/>
<polyline points="441.3,154.7 451.0,154.7 451.0,112.7" fill="none" stroke="#c3cad6" stroke-width="1.6" stroke-dasharray="4,3"/>
<polyline points="451.0,112.7 451.0,100.8 461.4,100.8 461.4,80.4 485.7,80.4 485.7,71.7 567.8,71.7 567.8,68.7 584.0,68.7" fill="none" stroke="#005ab5" stroke-width="1.6" stroke-dasharray="4,3"/>
<circle cx="29.3" cy="154.7" r="4" fill="#4a5568"/>
<circle cx="39.0" cy="100.8" r="4" fill="#4a5568"/>
<circle cx="49.4" cy="80.4" r="4" fill="#4a5568"/>
<circle cx="73.7" cy="71.7" r="4" fill="#4a5568"/>
<circle cx="155.8" cy="68.7" r="4" fill="#4a5568"/>
<circle cx="79.8" cy="103.7" r="4" fill="#4a5568"/>
<circle cx="119.3" cy="84.8" r="4" fill="#4a5568"/>
<circle cx="58.5" cy="115.4" r="4" fill="#4a5568"/>
<circle cx="235.3" cy="154.7" r="4.5" fill="#005ab5" stroke="#fff" stroke-width="1.2"/>
<circle cx="245.0" cy="100.8" r="4.5" fill="#005ab5" stroke="#fff" stroke-width="1.2"/>
<circle cx="255.4" cy="80.4" r="4.5" fill="#005ab5" stroke="#fff" stroke-width="1.2"/>
<circle cx="279.7" cy="71.7" r="4.5" fill="#005ab5" stroke="#fff" stroke-width="1.2"/>
<circle cx="361.8" cy="68.7" r="4.5" fill="#005ab5" stroke="#fff" stroke-width="1.2"/>
<circle cx="285.8" cy="103.7" r="4" fill="#fff" stroke="#8a94a6" stroke-width="1.4"/>
<circle cx="325.3" cy="84.8" r="4" fill="#fff" stroke="#8a94a6" stroke-width="1.4"/>
<circle cx="264.5" cy="115.4" r="4" fill="#fff" stroke="#8a94a6" stroke-width="1.4"/>
<circle cx="441.3" cy="154.7" r="4.5" fill="#c3cad6" stroke="#fff" stroke-width="1.2"/>
<text x="458" y="159" font-size="11" fill="#4a5263">outside the band</text>
<circle cx="451.0" cy="100.8" r="4.5" fill="#005ab5" stroke="#fff" stroke-width="1.2"/>
<circle cx="461.4" cy="80.4" r="4.5" fill="#005ab5" stroke="#fff" stroke-width="1.2"/>
<circle cx="485.7" cy="71.7" r="4.5" fill="#005ab5" stroke="#fff" stroke-width="1.2"/>
<circle cx="567.8" cy="68.7" r="4.5" fill="#005ab5" stroke="#fff" stroke-width="1.2"/>
<text x="95.0" y="188" text-anchor="middle" font-size="11" fill="#4a5263">8 illustrative runs</text>
<text x="301.0" y="188" text-anchor="middle" font-size="11" fill="#4a5263">5 on the front, 3 dropped</text>
<text x="507.0" y="188" text-anchor="middle" font-size="11" fill="#4a5263">X is set after Step 3</text>
<text x="300" y="214" text-anchor="middle" font-size="11" fill="#4a5263">each panel: parameters across (fewer to the left), validation accuracy up</text>
</svg>
<figcaption>The same 8 illustrative models as the worked example below: stage 1 keeps the 5 non-dominated runs; stage 2 keeps the front runs within $X$ pp of the best accuracy, with $X$ still to be set after the Step 3 baseline. Inference time (a), the third axis, is not drawn.</figcaption>
</figure>

## 5. Formal definition

Represent each candidate model $m \in \mathcal{M}$ by a vector of costs to **minimise**:
$$\mathbf{c}(m) = \bigl(\,1 - \operatorname{Acc}_{\text{val}}(m),\;\; P(m),\;\; T(m)\,\bigr) \in \mathbb{R}^3,$$
where $1 - \operatorname{Acc}_{\text{val}}$ is validation error, $P(m)$ is trainable parameter count, and $T(m)$ is whole-split inference time (a).

- **Pareto dominance ($\mathbf{c}(a) \prec \mathbf{c}(b)$):** Model $a$ **dominates** model $b$ if and only if
  $$\forall j \in \{1, 2, 3\},\; c_j(a) \le c_j(b) \qquad \text{and} \qquad \exists k \in \{1, 2, 3\},\; c_k(a) < c_k(b).$$
- **Pareto front $\mathcal{P}(\mathcal{M})$:** The set of all non-dominated models:
  $$\mathcal{P}(\mathcal{M}) = \bigl\{\, m \in \mathcal{M} \;\big|\; \nexists\, a \in \mathcal{M} \text{ such that } \mathbf{c}(a) \prec \mathbf{c}(m) \,\bigr\}.$$

## 6. How this connects to our proposed selection rule & 0.5 pp tie rule

1. **Step 1 proposal (still open — margin $X$ set after Step 3 baseline):** Among models on $\mathcal{P}(\mathcal{M})$ whose validation accuracy lies within $X$ percentage points of $\max_{m \in \mathcal{M}} \operatorname{Acc}_{\text{val}}(m)$, pick the smallest and fastest (breaking ties with Tiers 2 & 3).
2. **Step 2 tie rule (approved):** [Picard (2021)](../references.html#ref-picard2021) measured a single-run seed SD of $0.23\text{ pp}$ (full range $1.82\text{ pp}$ over $10{,}000$ seeds on CIFAR-10). Supported by that scale as a provisional placeholder (recalibrated once Step 3 measures our own seed spread), our project sets a $0.5\text{ pp}$ practical tie band: any mean gap $< 0.5\text{ pp}$ is treated as a tie so the smaller, faster model wins immediately (and for cleaning arms, which have identical model cost, Arm A wins). $K$-fold cross-validation on train + val ($K$ not fixed) is used only if two finalists still tie and neither is both smaller and faster.

## 7. Worked example (illustrative 8-model sweep)

Suppose Step 5 produces 8 illustrative models (same points as the widget below):

- `Tiny-12k (84.5%)`, `Small-28k (88.2%)`, `Slim-45k (89.6%)`, `Mid-85k (90.2%)`, `Heavy-220k (90.4%)` are **all non-dominated** (each extra accuracy step costs more parameters).
- `Bloated-A (95k, 88.0%)` is dominated by `Small-28k`, `Slim-45k`, and `Mid-85k`!
- Notice `Heavy-220k` beats `Mid-85k` by only $+0.2\text{ pp}$ (inside our $0.5\text{ pp}$ tie rule) at $2.6\times$ the parameters, so `Mid-85k` wins that comparison on efficiency (`Mid-85k` sits $0.6\text{ pp}$ above `Slim-45k`, beyond the $0.5\text{ pp}$ tie, so choosing between those two depends on our margin $X$).

## 8. Try it: Pareto Front Scatter

<section class="widget-card" data-widget="pareto-scatter">
  <div class="widget-head">
    <h3>Interactive Pareto Front Explorer (Illustrative Models)</h3>
    <button type="button" class="btn-reset">Reset</button>
  </div>
  <p class="w-what">Eight made-up models placed by size (trainable parameters, left is smaller) and validation accuracy (up is better). It answers which models are worth choosing at all: the Pareto front, the models that no other model beats on both axes at once.</p>
  <div class="w-how">
    <p class="w-how-title">How to use</p>
    <ol>
      <li>Click a model in the plot, for example <b>Bloated-A</b>: it gets a black outline and its better region is shaded.</li>
      <li>Look inside the shaded region: any model inside it or on its edge dominates the selected one, and the region turns orange.</li>
      <li>Press <b>Special case: equal accuracy</b> or <b>Special case: identical copy</b>; open <i>More controls</i> to move the selected model or <b>Play</b> a scan from the smallest model to the largest.</li>
    </ol>
    <details class="w-terms">
      <summary>Words used here (5)</summary>
      <dl>
        <dt>Dominated</dt><dd>Another model is no worse on both axes and strictly better on at least one; a dominated model is never worth choosing.</dd>
        <dt>Better region</dt><dd>Everything up and to the left of the selected model: smaller or equal size with higher or equal accuracy.</dd>
        <dt>Front staircase</dt><dd>The dashed line joining the models on the front from small to large; each step up costs more parameters.</dd>
        <dt>k, pp</dt><dd>k is thousands of parameters; pp (percentage points) is a difference between two percentages.</dd>
        <dt>Tie band</dt><dd>The grey strip 0.5 pp above and below the selected model's accuracy: the project counts an accuracy gap smaller than 0.5 pp as a tie and then prefers the smaller model.</dd>
      </dl>
    </details>
  </div>
  <div class="widget-controls" role="group" aria-label="Presets">
    <button type="button" class="btn" data-pf-preset="base">Baseline (8 models)</button>
    <button type="button" class="btn" data-pf-preset="edge">Special case: equal accuracy</button>
    <button type="button" class="btn" data-pf-preset="copy">Special case: identical copy</button>
  </div>
  <details class="w-more">
    <summary>More controls</summary>
    <div class="widget-controls" role="group" aria-label="Move the selected model">
      <div class="control-group">
        <label for="pf-params"><span>Parameters of <b data-pf-out="sel">Bloated-A</b>:</span> <span data-pf-out="params">95k</span></label>
        <input id="pf-params" type="range" min="5" max="240" step="1" value="95" data-pf="params">
      </div>
      <div class="control-group">
        <label for="pf-acc"><span>Validation accuracy:</span> <span data-pf-out="acc">88.0%</span></label>
        <input id="pf-acc" type="range" min="830" max="920" step="1" value="880" data-pf="acc">
      </div>
    </div>
    <div class="widget-controls" role="group" aria-label="Scan from the smallest model">
      <button type="button" class="btn" data-pf-step="-1">◀ Prev</button>
      <button type="button" class="btn" data-pf-play aria-pressed="false">Play</button>
      <button type="button" class="btn" data-pf-step="1">Next ▶</button>
    </div>
    <p class="pf-check" aria-live="polite"></p>
  </details>
  <div class="pf-plot" tabindex="0" aria-label="Pareto scatter. Click a model to select it; with the plot focused, the arrow keys move the selected model (left and right change parameters, Shift for 10k steps; up and down change accuracy by 0.1 pp).">
    <svg class="pareto-svg" role="img" aria-label="Illustrative models by trainable parameters and validation accuracy, with the dashed front staircase, the selected model's better region, and its 0.5 pp tie band"></svg>
  </div>
  <div class="pf-legend">
    <span><i class="pf-sw pf-sw-on"></i>blue dot: on the front</span>
    <span><i class="pf-sw pf-sw-off"></i>hollow grey dot: dominated</span>
    <span><i class="pf-sw pf-sw-ring"></i>orange ring: dominates the selected model</span>
    <span><i class="pf-sw pf-sw-front"></i>blue dashed line: front staircase</span>
    <span><i class="pf-sw pf-sw-region"></i>shaded corner: better region, orange when a model is inside or on its edge</span>
    <span><i class="pf-sw pf-sw-tie"></i>grey strip: ±0.5 pp tie band</span>
    <span><i class="pf-sw pf-sw-off" style="border: 2px dashed #c3cad6"></i>dashed pale dot: not yet reached by the scan</span>
  </div>
  <p class="w-notice" aria-live="polite"><span class="w-notice-label">What to notice:</span> <span class="w-notice-text"></span></p>
  <details class="w-explain">
    <summary>Explain more</summary>
    <p class="predict-prompt"><b>Predict:</b> Click <code>Bloated-B (160k, 89.3%)</code>. Which models sit inside or on the edge of its shaded better region? Then click <i>Special case: equal accuracy</i>, which lifts Bloated-B to 90.2%, level with Mid-85k: is it still dominated? Press <i>Play</i> to scan the models from smallest to largest.</p>
    <div class="widget-readout"></div>
  <p class="takeaway"><b>Takeaway:</b> Never pick a dominated model — and among non-dominated Pareto models, check whether tiny accuracy gains (&lt; 0.5 pp) are worth doubling parameters or latency.</p>
  <p class="w-why"><b>Why this matters for the project:</b> the project is ranked on accuracy and on size and speed together, so its proposed rule picks the final model from the front, and the approved tie rule counts any mean accuracy gap under 0.5 pp as a tie.</p>
  </details>
</section>

## 9. Runnable Python code

<p class="code-what"><strong>What this code shows:</strong> finding the non-dominated models among the eight illustrative ones by checking every pair on error and size.</p>

```python
import numpy as np

# Illustrative (params_k, val_acc_pct) pairs
pts = np.array([[12,84.5],[28,88.2],[45,89.6],[85,90.2],[220,90.4],[95,88.0],[160,89.3],[60,87.2]])
costs = np.column_stack([100 - pts[:, 1], pts[:, 0]])   # minimise both (error, params)
front = [i for i, c in enumerate(costs)
         if not np.any(np.all(costs <= c, axis=1) & np.any(costs < c, axis=1))]
print("Pareto front indices:", front, "count:", len(front))
# Pareto front indices: [0, 1, 2, 3, 4] count: 5
```

## 10. Common misconceptions

- **"There is only one optimal model on the Pareto front."** No — the Pareto front is a *set* of optimal trade-offs. Choosing *one* final model from that front requires a preference rule (our margin $X$ + 0.5 pp tie rule).
- **"Pareto dominance requires knowing the grader's exact weighting formula."** The beauty of Pareto dominance is that it is **weight-free**: if Model A beats Model B on accuracy, parameters, *and* speed, Model A wins under *every* monotonic grading scheme!

## 11. Exercises

<details>
<summary>Exercise 1: Can adding a brand-new candidate model ever turn a previously *dominated* model into a non-dominated model?</summary>

No — dominance is permanent: if $a \prec b$, adding model $c$ never removes $a$, so $b$ remains dominated. Adding $c$ can only remove old front members (if $c \prec m$) or join the front itself.

</details>

<details>
<summary>Exercise 2: If Model A has $90.0\%$ accuracy, $40\text{k}$ params, and $0.20\text{ ms/img}$, while Model B has $90.0\%$ accuracy, $60\text{k}$ params, and $0.12\text{ ms/img}$, does either dominate the other in 3-D?</summary>

No! Model A wins on parameters ($40\text{k} < 60\text{k}$) while Model B wins on inference time ($0.12 < 0.20\text{ ms/img}$). Neither dominates the other — both stay on the 3-D Pareto front!

</details>

## 12. Sources

[Canziani et al. (2016)](../references.html#ref-canziani2016) · [Dehghani et al. (2022)](../references.html#ref-dehghani2022) · [Picard (2021)](../references.html#ref-picard2021).
