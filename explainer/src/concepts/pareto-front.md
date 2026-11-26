---
title: Pareto Front & Dominance
topic: metrics
step_link: step-1.html
step_label: Steps 1–2
one_line: Multi-objective dominance across validation accuracy, trainable parameters, and inference speed—identifying non-dominated models for our selection rule.
prereqs: accuracy-macro-f1, params-flops-latency
---

## 1. Why it matters here

Project 1 ranks us on **two competing axes at once**: **Model Performance (50%)** (accuracy) and **Model Efficiency & Design (30%)** (fewer trainable parameters and faster inference time). You cannot collapse three different units (`%`, `params`, `ms/image`) into one arbitrary number without hiding trade-offs ([Canziani et al., 2016](../references.html#ref-canziani2016); [Dehghani et al., 2022](../references.html#ref-dehghani2022)). Our proposed selection rule ([Step 1](../step-1.html)) and tie-breaker ([Step 2](../step-2.html)) therefore restrict choices strictly to the **Pareto front**.

## 2. Prerequisites

[Accuracy vs Macro-F1](accuracy-macro-f1.html) · [Parameters, FLOPs, Latency & Throughput](params-flops-latency.html).

## 3. Concrete example (illustrative)

Suppose two models achieve validation accuracy $88.2\%$ (Model S: $28\text{k}$ params) and $88.0\%$ (Model B: $95\text{k}$ params). Model S is **both** more accurate **and** $3.4\times$ smaller than Model B — so Model S **strictly dominates** Model B, and we should cross Model B off immediately. By contrast, between Slim-45k ($89.6\%$) and Mid-85k ($90.2\%$), neither beats the other on every metric: both sit on the **Pareto front**.

<figure>
<svg viewBox="0 0 600 148" role="img" aria-label="2-D schematic of Pareto dominance showing an up-left dominance box where better models sit higher in accuracy and lower in parameters">
  <rect x="48" y="14" width="240" height="106" fill="#f8fafc" stroke="#8a94a6"/>
  <!-- Shaded dominance box for Bloated-A -->
  <rect x="48" y="14" width="150" height="62" fill="rgba(200,16,46,0.10)" stroke="#c8102e" stroke-dasharray="4,3"/>
  <circle cx="198" cy="76" r="6" fill="#c8102e"/>
  <text x="206" y="80" font-size="11" font-weight="700" fill="#c8102e">Dominated</text>
  <circle cx="122" cy="44" r="6" fill="#005ab5"/>
  <text x="130" y="48" font-size="11" font-weight="700" fill="#005ab5">Dominates</text>
  <text x="168" y="138" text-anchor="middle" font-size="11" fill="#4a5263">Parameters (lower is better → left)</text>

  <rect x="312" y="14" width="274" height="106" rx="8" fill="#eef5fc" stroke="#005ab5"/>
  <text x="328" y="38" font-weight="700" font-size="12.5" fill="#005ab5">Reading the up-left box:</text>
  <text x="328" y="62" font-size="11.5" fill="#1b202b">• Any model inside the up-left box</text>
  <text x="328" y="80" font-size="11.5" fill="#1b202b">  has higher accuracy AND fewer params.</text>
  <text x="328" y="102" font-size="11.5" font-weight="700" fill="#1e6b43">• Empty up-left box ⇔ on Pareto front!</text>
</svg>
<figcaption>A candidate sits on the Pareto front if and only if no other candidate falls inside or on the boundary of its better-on-all-axes region (not identical).</figcaption>
</figure>

## 4. Schematic

In our project, every trained model maps to a 3-D objective vector $(\text{Val Acc}\uparrow,\; \text{Params}\downarrow,\; \text{Inference time (a)}\downarrow)$, filtered in two stages:

<figure>
<svg viewBox="0 0 600 96" role="img" aria-label="Two-stage selection rule: filter all models to the non-dominated Pareto front, then within X pp of best accuracy pick smallest and fastest">
  <rect x="10" y="18" width="166" height="60" rx="7" fill="#f0f2f5" stroke="#4a5568"/>
  <text x="93" y="43" text-anchor="middle" font-weight="700" font-size="12">All logged runs</text>
  <text x="93" y="63" text-anchor="middle" font-size="10.5" fill="#4a5263">artifacts/experiments.csv</text>

  <line x1="176" y1="48" x2="210" y2="48" stroke="#005ab5" stroke-width="1.8"/>
  <rect x="214" y="18" width="174" height="60" rx="7" fill="#eef5fc" stroke="#005ab5"/>
  <text x="301" y="43" text-anchor="middle" font-weight="700" font-size="12" fill="#005ab5">1. Pareto Front</text>
  <text x="301" y="63" text-anchor="middle" font-size="10.5" fill="#1b202b">Drop every dominated run</text>

  <line x1="388" y1="48" x2="420" y2="48" stroke="#1e6b43" stroke-width="1.8"/>
  <rect x="424" y="18" width="166" height="60" rx="7" fill="#eef7f1" stroke="#1e6b43"/>
  <text x="507" y="43" text-anchor="middle" font-weight="700" font-size="12" fill="#1e6b43">2. Within X pp (proposal)</text>
  <text x="507" y="63" text-anchor="middle" font-size="10.5" fill="#1b202b">Pick smallest &amp; fastest</text>
</svg>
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
2. **Step 2 tie rule (approved):** [Picard (2021)](../references.html#ref-picard2021) measured a seed SD of $0.23\text{ pp}$ (full range $1.82\text{ pp}$ over $10{,}000$ seeds on CIFAR-10). Supported by that scale ($0.5\text{ pp} \approx 2.2\,\text{SD}$), our project chooses a $0.5\text{ pp}$ practical tie threshold — any accuracy gap $< 0.5\text{ pp}$ is treated as a tie so the smaller, faster model wins immediately without chasing noise!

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
  <p class="predict-prompt"><b>Predict:</b> Click red point <code>Bloated-B (160k, 89.3%)</code>. Which blue models sit inside its up-left box and dominate it?</p>
  <svg class="pareto-svg" viewBox="0 0 760 260" role="img" aria-label="Interactive scatter plot of illustrative models by parameters and accuracy showing the blue dashed Pareto front and red dominated models"></svg>
  <div class="widget-readout" aria-live="polite"></div>
  <p class="takeaway"><b>Takeaway:</b> Never pick a dominated model — and among non-dominated Pareto models, check whether tiny accuracy gains (&lt; 0.5 pp) are worth doubling parameters or latency.</p>
</section>

## 9. Runnable Python code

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
