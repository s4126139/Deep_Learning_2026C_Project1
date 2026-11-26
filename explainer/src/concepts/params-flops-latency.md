---
title: Parameters, FLOPs, Latency & Throughput
topic: metrics
step_link: step-1.html
step_label: Steps 1 & 3
one_line: Counting exact Conv2D parameters and FLOPs, distinguishing batch-1 latency from whole-split throughput, and why single cost metrics mislead.
prereqs: matrices-covariance-svd
---

## 1. Why it matters here

**Model Efficiency and Design** carries **30% of the grade**, ranked primarily on **trainable parameters** and **inference time**, while penalising unnecessarily expensive models. [Dehghani et al. (2022)](../references.html#ref-dehghani2022) demonstrated that parameters, FLOPs, and wall-clock speed frequently disagree, and [Canziani et al. (2016)](../references.html#ref-canziani2016) mapped their trade-offs against accuracy. That is why every run from Step 3 logs all four measures together (Tiers 1 & 2, plus MLPerf single-stream latency style from [Reddi et al., 2020](../references.html#ref-reddi2020)).

## 2. Prerequisites

[Matrices, Covariance, Eigen-Decomposition & SVD](matrices-covariance-svd.html).

## 3. Concrete example

Consider a single $3 \times 3$ `Conv2D` layer with `16` filters and `padding="same"` operating on one $32 \times 32 \times 1$ spectrum image. It has **only 160 trainable parameters**, yet because those 16 tiny $3 \times 3$ kernels slide across all $32 \times 32 = 1{,}024$ output positions, it performs **$147{,}456$ multiply-adds (MACs) $= 294{,}912$ FLOPs** (plus $16{,}384$ bias additions $= 311{,}296$ total FLOPs)! Tiny parameter count does *not* automatically mean tiny compute.

<figure>
<svg viewBox="0 0 600 148" role="img" aria-label="Conv2D sliding window diagram showing a 3x3xC_in kernel applied across H_out by W_out positions for C_out filters">
  <rect x="14" y="20" width="128" height="104" rx="7" fill="#eef5fc" stroke="#005ab5" stroke-width="1.5"/>
  <text x="78" y="54" text-anchor="middle" font-weight="700" font-size="12.5" fill="#005ab5">Input Feature Map</text>
  <text x="78" y="76" text-anchor="middle" font-size="12" fill="#1b202b">H × W × C_in</text>
  <text x="78" y="98" text-anchor="middle" font-size="11" fill="#4a5263">(32 × 32 × 1)</text>

  <line x1="142" y1="72" x2="184" y2="72" stroke="#4a5263" stroke-width="1.8"/>
  <rect x="188" y="20" width="186" height="104" rx="7" fill="#fff6eb" stroke="#a85400" stroke-width="1.5"/>
  <text x="281" y="46" text-anchor="middle" font-weight="700" font-size="12.5" fill="#a85400">C_out filters (k_h × k_w)</text>
  <text x="281" y="70" text-anchor="middle" font-size="11.5" fill="#1b202b">Params = (k_h·k_w·C_in + 1) C_out</text>
  <text x="281" y="92" text-anchor="middle" font-size="11.5" fill="#1b202b">16 filters × (9 + 1) = 160</text>
  <text x="281" y="112" text-anchor="middle" font-size="10.5" fill="#4a5263">Reused at all 1,024 positions!</text>

  <line x1="374" y1="72" x2="412" y2="72" stroke="#1e6b43" stroke-width="1.8"/>
  <rect x="416" y="20" width="172" height="104" rx="7" fill="#eef7f1" stroke="#1e6b43" stroke-width="1.5"/>
  <text x="502" y="46" text-anchor="middle" font-weight="700" font-size="12.5" fill="#1e6b43">Output Map</text>
  <text x="502" y="70" text-anchor="middle" font-size="12" fill="#1b202b">H_out × W_out × C_out</text>
  <text x="502" y="92" text-anchor="middle" font-size="11.5" fill="#1b202b">32 × 32 × 16 = 16,384</text>
  <text x="502" y="112" text-anchor="middle" font-size="10.5" fill="#1e6b43" font-weight="700">147,456 MACs = 294,912 FLOPs</text>
</svg>
<figcaption>Weight sharing keeps `Conv2D` parameters small while multiplying FLOPs by output area $H_{\text{out}} W_{\text{out}}$.</figcaption>
</figure>

## 4. Schematic: Four Distinct Efficiency Dimensions

<figure>
<svg viewBox="0 0 600 112" role="img" aria-label="Four efficiency cards: Parameters (memory), FLOPs (arithmetic), Latency (batch-1 time), Throughput (whole-split ms per image)">
  <rect x="8"   y="14" width="138" height="82" rx="7" fill="#eef5fc" stroke="#005ab5"/>
  <text x="77"  y="40" text-anchor="middle" font-weight="700" font-size="12" fill="#005ab5">Parameters</text>
  <text x="77"  y="60" text-anchor="middle" font-size="10.5" fill="#1b202b">Learned weights</text>
  <text x="77"  y="78" text-anchor="middle" font-size="10.5" fill="#4a5263">Tier 1 (ranked)</text>

  <rect x="156" y="14" width="138" height="82" rx="7" fill="#fff6eb" stroke="#a85400"/>
  <text x="225" y="40" text-anchor="middle" font-weight="700" font-size="12" fill="#a85400">FLOPs / image</text>
  <text x="225" y="60" text-anchor="middle" font-size="10.5" fill="#1b202b">2 × MACs (TF prof)</text>
  <text x="225" y="78" text-anchor="middle" font-size="10.5" fill="#4a5263">Tier 2 (cost)</text>

  <rect x="304" y="14" width="138" height="82" rx="7" fill="#f0f2f5" stroke="#4a5568"/>
  <text x="373" y="40" text-anchor="middle" font-weight="700" font-size="12" fill="#4a5568">Latency (b)</text>
  <text x="373" y="60" text-anchor="middle" font-size="10.5" fill="#1b202b">Batch-1 p50 &amp; p90</text>
  <text x="373" y="78" text-anchor="middle" font-size="10.5" fill="#4a5263">MLPerf single-stream</text>

  <rect x="452" y="14" width="140" height="82" rx="7" fill="#eef7f1" stroke="#1e6b43"/>
  <text x="522" y="40" text-anchor="middle" font-weight="700" font-size="12" fill="#1e6b43">Throughput (a)</text>
  <text x="522" y="60" text-anchor="middle" font-size="10.5" fill="#1b202b">Whole-split ms/img</text>
  <text x="522" y="78" text-anchor="middle" font-size="10.5" fill="#4a5263">Primary Cell 3 speed</text>
</svg>
</figure>

## 5. Formal exact formulas (Conv2D, SeparableConv2D, Dense)

For a standard 2-D convolution (`Conv2D`) with kernel size $k_h \times k_w$, input channels $C_{\text{in}}$, output channels $C_{\text{out}}$, output spatial size $H_{\text{out}} \times W_{\text{out}}$, and bias enabled:

- **Trainable parameters:**
  $$P_{\text{Conv2D}} = \left(k_h k_w C_{\text{in}} + 1\right) C_{\text{out}}.$$
- **Multiply–Accumulate operations (MACs) and FLOPs ($1\text{ MAC} = 2\text{ FLOPs}$, 1 multiply + 1 add):**
  $$\begin{aligned} \text{MACs}_{\text{Conv2D}} &= H_{\text{out}} W_{\text{out}} \cdot k_h k_w C_{\text{in}} C_{\text{out}}, \\ \text{FLOPs}_{\text{Conv2D}} &= 2\,\text{MACs}_{\text{Conv2D}} \; (+ H_{\text{out}} W_{\text{out}} C_{\text{out}} \text{ for bias}). \end{aligned}$$
- **Depthwise separable convolution (`SeparableConv2D`):** Splits the filter into a spatial $k_h \times k_w$ depthwise step plus a $1 \times 1$ pointwise step, cutting parameters and MACs to a fraction of roughly $1/C_{\text{out}} + 1/(k_h k_w)$:
  $$P_{\text{Sep}} = k_h k_w C_{\text{in}} + C_{\text{in}} C_{\text{out}} + C_{\text{out}}.$$
- **Dense layer** ($D_{\text{in}} \to D_{\text{out}}$): $P_{\text{Dense}} = (D_{\text{in}} + 1) D_{\text{out}}$, $\text{FLOPs}_{\text{Dense}} = 2 D_{\text{in}} D_{\text{out}}$ ($+ D_{\text{out}}$ bias).

## 6. Why parameters, FLOPs, and latency disagree ([Dehghani et al., 2022](../references.html#ref-dehghani2022))

1. **Memory bandwidth vs compute:** A GPU can perform trillions of FLOPs/s, so tiny fragmented ops (like depthwise convolutions or many small branches) often stall waiting for memory reads rather than arithmetic — lower FLOPs yet *higher* wall-clock latency!
2. **Batch-1 latency vs batch throughput:** At batch size 1, fixed Python/GPU kernel-launch overhead dominates; when `predict_fn` scores a whole split in batches (for example our 4,502-image validation/test splits, mirroring how Cell 3 scores the private instructor set), parallel throughput amortises that overhead and cuts per-image time sharply (exact CPU and GPU speedups are measured from Step 3 onward).
3. **Why we measure both (a) and (b):** Following [Reddi et al. (2020)](../references.html#ref-reddi2020) and `PROGRESS.md`, after a warm-up we log **(a)** whole-split `predict_fn` ms/image (CPU & GPU, primary) and **(b)** batch-1 median and p90 latency over $\ge 1{,}000$ calls.

## 7. Worked example by hand (2-layer toy ConvNet)

Consider an illustrative 2-layer `Conv2D` block (`padding="same"`, stride 1):
1. **Layer 1:** input $32 \times 32 \times 1$, `Conv2D(16, 3)` $\to$ output $32 \times 32 \times 16$:
   - Params: $(3 \times 3 \times 1 + 1) \times 16 = \mathbf{160}$.
   - MACs: $32 \times 32 \times 9 \times 1 \times 16 = 147{,}456 \implies 2\times\text{MACs} = \mathbf{294{,}912}$ FLOPs ($311{,}296$ incl. $16{,}384$ bias adds).
2. **Layer 2:** input $32 \times 32 \times 16$, `Conv2D(32, 3)` $\to$ output $32 \times 32 \times 32$:
   - Params: $(3 \times 3 \times 16 + 1) \times 32 = 145 \times 32 = \mathbf{4{,}640}$.
   - MACs: $32 \times 32 \times 9 \times 16 \times 32 = 4{,}718{,}592 \implies 2\times\text{MACs} = \mathbf{9{,}437{,}184}$ FLOPs ($9{,}469{,}952$ incl. $32{,}768$ bias adds).
3. Notice `SeparableConv2D(32, 3)` for Layer 2 needs only $9(16) + 16(32) + 32 = \mathbf{688}$ params ($6.7\times$ fewer!) — a prime Step 5 ablation candidate whose real CPU & GPU latency we must *time*, not guess.

## 8. Runnable Python code

```python
def conv2d_cost(h_out, w_out, c_in, c_out, kh=3, kw=3):
    params = (kh * kw * c_in + 1) * c_out
    macs = h_out * w_out * kh * kw * c_in * c_out
    return params, 2 * macs, 2 * macs + h_out * w_out * c_out

p1, f1, f1b = conv2d_cost(32, 32, 1, 16)
p2, f2, f2b = conv2d_cost(32, 32, 16, 32)
print(f"L1: {p1} params, {f1:,} FLOPs ({f1b:,} w/ bias)")
print(f"L2: {p2} params, {f2:,} FLOPs ({f2b:,} w/ bias)")
# L1: 160 params, 294,912 FLOPs (311,296 w/ bias)
# L2: 4640 params, 9,437,184 FLOPs (9,469,952 w/ bias)
```

## 9. Common misconceptions

- **"Fewer parameters always means faster inference."** False! A deep narrow network with 30k params can run slower on GPU than a wider shallow network with 80k params because of sequential layer launch overhead ([Dehghani et al., 2022](../references.html#ref-dehghani2022)).
- **"Timing the very first `model.predict()` call gives accurate inference speed."** False — TensorFlow traces and compiles the graph on the first call. Always run warm-up calls first and take the median of repeated timed runs.

## 10. Exercises

<details>
<summary>Exercise 1: If you insert `MaxPooling2D(2)` between Layer 1 and Layer 2 above (so Layer 2 outputs $16 \times 16 \times 32$), what happens to Layer 2's parameter count vs its FLOPs?</summary>

Parameter count is **unchanged** (`4,640`, because kernel weights do not depend on $H, W$), whereas FLOPs drop by **$4\times$** ($16 \times 16$ vs $32 \times 32$: `1,179,648` MACs $= \mathbf{2{,}359{,}296}$ FLOPs)!

</details>

<details>
<summary>Exercise 2: Why did our Step 1 probe check that TensorFlow's profiler FLOPs stayed within $2\%$ of $2 \times \text{MACs}$?</summary>

Different tools report MACs vs $2\times\text{MACs}$ vs MACs + bias + activations; checking TF's profiler against an analytical hand count ensures our Tier 2 FLOP numbers are verifiable and transparent.

</details>

## 11. Sources

[Dehghani et al. (2022)](../references.html#ref-dehghani2022) · [Canziani et al. (2016)](../references.html#ref-canziani2016) · [Reddi et al. (2020)](../references.html#ref-reddi2020).
