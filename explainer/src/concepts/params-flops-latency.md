---
title: Parameters, FLOPs, Latency & Throughput
topic: metrics
step_link: step-1.html
step_label: Steps 1 & 3
one_line: Counting exact Conv2D parameters and FLOPs, distinguishing batch-1 latency from whole-split throughput, and why single cost metrics mislead.
prereqs: matrices-covariance-svd
plain: A model's cost can be counted in three ways: how many numbers it stores (parameters), how much arithmetic it does per image (FLOPs), and how long it actually takes to run (latency). The three often disagree, so the project measures each one instead of guessing one from another.
---

## 1. Why it matters here

**Model Efficiency and Design** carries **30% of the grade**, ranked primarily on **trainable parameters** and **inference time**, while penalising unnecessarily expensive models. [Dehghani et al. (2022)](../references.html#ref-dehghani2022) demonstrated that parameters, FLOPs, and wall-clock speed frequently disagree, and [Canziani et al. (2016)](../references.html#ref-canziani2016) mapped their trade-offs against accuracy. That is why every run from Step 3 logs all four measures together (Tiers 1 & 2, plus MLPerf single-stream latency style from [Reddi et al., 2020](../references.html#ref-reddi2020)).

## 2. Prerequisites

[Matrices, Covariance, Eigen-Decomposition & SVD](matrices-covariance-svd.html).

## 3. Concrete example

Consider a single $3 \times 3$ `Conv2D` layer with `16` filters and `padding="same"` operating on one $32 \times 32 \times 1$ spectrum image. It has **only 160 trainable parameters**, yet because those 16 tiny $3 \times 3$ kernels slide across all $32 \times 32 = 1{,}024$ output positions, it performs **$147{,}456$ multiply-adds (MACs) $= 294{,}912$ FLOPs** (plus $16{,}384$ bias additions $= 311{,}296$ total FLOPs)! Tiny parameter count does *not* automatically mean tiny compute.

<figure>
<svg viewBox="0 0 600 300" role="img" aria-label="A 32 by 32 by 1 input slab, a stack of 16 filters of 3 by 3 by 1 weights, and a 32 by 32 by 16 output slab. One 3 by 3 input patch projects through the filters to one 16-value output column. Parameters: (3 times 3 times 1 plus 1) times 16 = 160. Multiply-adds: 1,024 positions times 9 times 16 = 147,456 MACs = 294,912 FLOPs, or 311,296 FLOPs with the 16,384 bias additions.">
<g transform="translate(0 -40)">
<polygon points="36.0,92.0 148.0,92.0 151.0,90.0 39.0,90.0" fill="#dfe3ea" stroke="#4a5568" stroke-width="1" stroke-linejoin="round"/>
<polygon points="148.0,92.0 151.0,90.0 151.0,202.0 148.0,204.0" fill="#e6e9ee" stroke="#4a5568" stroke-width="1" stroke-linejoin="round"/>
<polygon points="36.0,92.0 148.0,92.0 148.0,204.0 36.0,204.0" fill="#f0f2f5" stroke="#4a5568" stroke-width="1" stroke-linejoin="round"/>
<line x1="50.0" y1="92" x2="50.0" y2="204" stroke="#d6dce6" stroke-width="0.6"/>
<line x1="36" y1="106.0" x2="148" y2="106.0" stroke="#d6dce6" stroke-width="0.6"/>
<line x1="64.0" y1="92" x2="64.0" y2="204" stroke="#d6dce6" stroke-width="0.6"/>
<line x1="36" y1="120.0" x2="148" y2="120.0" stroke="#d6dce6" stroke-width="0.6"/>
<line x1="78.0" y1="92" x2="78.0" y2="204" stroke="#d6dce6" stroke-width="0.6"/>
<line x1="36" y1="134.0" x2="148" y2="134.0" stroke="#d6dce6" stroke-width="0.6"/>
<line x1="92.0" y1="92" x2="92.0" y2="204" stroke="#d6dce6" stroke-width="0.6"/>
<line x1="36" y1="148.0" x2="148" y2="148.0" stroke="#d6dce6" stroke-width="0.6"/>
<line x1="106.0" y1="92" x2="106.0" y2="204" stroke="#d6dce6" stroke-width="0.6"/>
<line x1="36" y1="162.0" x2="148" y2="162.0" stroke="#d6dce6" stroke-width="0.6"/>
<line x1="120.0" y1="92" x2="120.0" y2="204" stroke="#d6dce6" stroke-width="0.6"/>
<line x1="36" y1="176.0" x2="148" y2="176.0" stroke="#d6dce6" stroke-width="0.6"/>
<line x1="134.0" y1="92" x2="134.0" y2="204" stroke="#d6dce6" stroke-width="0.6"/>
<line x1="36" y1="190.0" x2="148" y2="190.0" stroke="#d6dce6" stroke-width="0.6"/>
<rect x="36" y="92" width="112" height="112" fill="none" stroke="#4a5568" stroke-width="1"/>
<rect x="102.5" y="127.0" width="10.5" height="10.5" fill="#a85400" fill-opacity="0.35" stroke="#a85400" stroke-width="1.4"/>
<text x="92.0" y="226" text-anchor="middle" font-size="12" font-weight="700" fill="#1b202b">input 32 × 32 × 1</text>
<text x="92.0" y="242" text-anchor="middle" font-size="11" fill="#4a5263">one spectrum image</text>
<rect x="281" y="88" width="42" height="42" fill="#fff6eb" stroke="#a85400" stroke-width="0.9"/>
<rect x="278" y="90" width="42" height="42" fill="#fff6eb" stroke="#a85400" stroke-width="0.9"/>
<rect x="275" y="92" width="42" height="42" fill="#fff6eb" stroke="#a85400" stroke-width="0.9"/>
<rect x="272" y="94" width="42" height="42" fill="#fff6eb" stroke="#a85400" stroke-width="0.9"/>
<rect x="269" y="96" width="42" height="42" fill="#fff6eb" stroke="#a85400" stroke-width="0.9"/>
<rect x="266" y="98" width="42" height="42" fill="#fff6eb" stroke="#a85400" stroke-width="0.9"/>
<rect x="263" y="100" width="42" height="42" fill="#fff6eb" stroke="#a85400" stroke-width="0.9"/>
<rect x="260" y="102" width="42" height="42" fill="#fff6eb" stroke="#a85400" stroke-width="0.9"/>
<rect x="257" y="104" width="42" height="42" fill="#fff6eb" stroke="#a85400" stroke-width="0.9"/>
<rect x="254" y="106" width="42" height="42" fill="#fff6eb" stroke="#a85400" stroke-width="0.9"/>
<rect x="251" y="108" width="42" height="42" fill="#fff6eb" stroke="#a85400" stroke-width="0.9"/>
<rect x="248" y="110" width="42" height="42" fill="#fff6eb" stroke="#a85400" stroke-width="0.9"/>
<rect x="245" y="112" width="42" height="42" fill="#fff6eb" stroke="#a85400" stroke-width="0.9"/>
<rect x="242" y="114" width="42" height="42" fill="#fff6eb" stroke="#a85400" stroke-width="0.9"/>
<rect x="239" y="116" width="42" height="42" fill="#fff6eb" stroke="#a85400" stroke-width="0.9"/>
<rect x="236" y="118" width="42" height="42" fill="#fff6eb" stroke="#a85400" stroke-width="0.9"/>
<line x1="250" y1="118" x2="250" y2="160" stroke="#a85400" stroke-width="0.8"/>
<line x1="236" y1="132" x2="278" y2="132" stroke="#a85400" stroke-width="0.8"/>
<line x1="264" y1="118" x2="264" y2="160" stroke="#a85400" stroke-width="0.8"/>
<line x1="236" y1="146" x2="278" y2="146" stroke="#a85400" stroke-width="0.8"/>
<text x="279.0" y="76" text-anchor="middle" font-size="12" font-weight="700" fill="#a85400">16 filters, each 3 × 3 × 1</text>
<text x="279.0" y="182" text-anchor="middle" font-size="12" font-weight="700" fill="#1b202b">(9 + 1) × 16 = 160 params</text>
<text x="279.0" y="198" text-anchor="middle" font-size="11" fill="#4a5263">9 weights + 1 bias per filter</text>
<text x="279.0" y="214" text-anchor="middle" font-size="11" fill="#4a5263">reused at every position</text>
<polygon points="414.0,92.0 526.0,92.0 574.0,60.0 462.0,60.0" fill="#d9ecdf" stroke="#1e6b43" stroke-width="1" stroke-linejoin="round"/>
<polygon points="526.0,92.0 574.0,60.0 574.0,172.0 526.0,204.0" fill="#e3f1e7" stroke="#1e6b43" stroke-width="1" stroke-linejoin="round"/>
<polygon points="414.0,92.0 526.0,92.0 526.0,204.0 414.0,204.0" fill="#eef7f1" stroke="#1e6b43" stroke-width="1" stroke-linejoin="round"/>
<line x1="428.0" y1="92" x2="428.0" y2="204" stroke="#c6dfcf" stroke-width="0.6"/>
<line x1="414" y1="106.0" x2="526" y2="106.0" stroke="#c6dfcf" stroke-width="0.6"/>
<line x1="442.0" y1="92" x2="442.0" y2="204" stroke="#c6dfcf" stroke-width="0.6"/>
<line x1="414" y1="120.0" x2="526" y2="120.0" stroke="#c6dfcf" stroke-width="0.6"/>
<line x1="456.0" y1="92" x2="456.0" y2="204" stroke="#c6dfcf" stroke-width="0.6"/>
<line x1="414" y1="134.0" x2="526" y2="134.0" stroke="#c6dfcf" stroke-width="0.6"/>
<line x1="470.0" y1="92" x2="470.0" y2="204" stroke="#c6dfcf" stroke-width="0.6"/>
<line x1="414" y1="148.0" x2="526" y2="148.0" stroke="#c6dfcf" stroke-width="0.6"/>
<line x1="484.0" y1="92" x2="484.0" y2="204" stroke="#c6dfcf" stroke-width="0.6"/>
<line x1="414" y1="162.0" x2="526" y2="162.0" stroke="#c6dfcf" stroke-width="0.6"/>
<line x1="498.0" y1="92" x2="498.0" y2="204" stroke="#c6dfcf" stroke-width="0.6"/>
<line x1="414" y1="176.0" x2="526" y2="176.0" stroke="#c6dfcf" stroke-width="0.6"/>
<line x1="512.0" y1="92" x2="512.0" y2="204" stroke="#c6dfcf" stroke-width="0.6"/>
<line x1="414" y1="190.0" x2="526" y2="190.0" stroke="#c6dfcf" stroke-width="0.6"/>
<rect x="414" y="92" width="112" height="112" fill="none" stroke="#1e6b43" stroke-width="1"/>
<text x="480.0" y="226" text-anchor="middle" font-size="12" font-weight="700" fill="#1b202b">output 32 × 32 × 16</text>
<text x="480.0" y="242" text-anchor="middle" font-size="11" fill="#4a5263">1,024 positions × 16 values</text>
<line x1="113.0" y1="127.0" x2="236" y2="118" stroke="#a85400" stroke-width="1" stroke-dasharray="4,3"/>
<line x1="113.0" y1="137.5" x2="236" y2="160" stroke="#a85400" stroke-width="1" stroke-dasharray="4,3"/>
<line x1="278" y1="118" x2="484.0" y2="130.5" stroke="#1e6b43" stroke-width="1" stroke-dasharray="4,3"/>
<line x1="278" y1="160" x2="484.0" y2="134.0" stroke="#1e6b43" stroke-width="1" stroke-dasharray="4,3"/>
<polygon points="484.0,130.5 487.5,130.5 535.5,98.5 532.0,98.5" fill="#1e6b43" stroke="#1e6b43" stroke-width="0.8" stroke-linejoin="round" fill-opacity="0.55"/>
<rect x="484.0" y="130.5" width="3.5" height="3.5" fill="#1e6b43"/>
</g>
<line x1="532.0" y1="60.2" x2="532.0" y2="16" stroke="#1e6b43" stroke-width="1"/>
<text x="526.0" y="12" text-anchor="end" font-size="11" font-weight="700" fill="#1e6b43">one column = 16 outputs</text>
<line x1="20" y1="226" x2="580" y2="226" stroke="#d6dce6"/>
<text x="24" y="248" font-size="12" fill="#1b202b"><tspan font-weight="700">MACs</tspan> = <tspan fill="#1e6b43" font-weight="700">1,024</tspan> positions × <tspan fill="#a85400" font-weight="700">9</tspan> weights × <tspan fill="#a85400" font-weight="700">16</tspan> filters = 147,456 multiply-adds</text>
<text x="24" y="268" font-size="12" fill="#1b202b"><tspan font-weight="700">FLOPs</tspan> = 2 × 147,456 = 294,912 (1 multiply + 1 add per MAC)</text>
<text x="24" y="288" font-size="12" fill="#1b202b">+ <tspan fill="#1e6b43" font-weight="700">1,024</tspan> × <tspan fill="#a85400" font-weight="700">16</tspan> = 16,384 bias additions → 311,296 FLOPs</text>
</svg>
<figcaption>Weight sharing keeps `Conv2D` parameters small while multiplying FLOPs by output area $H_{\text{out}} W_{\text{out}}$.</figcaption>
</figure>

## 4. Schematic: Four Distinct Efficiency Dimensions

<figure>
<svg viewBox="0 0 600 340" role="img" aria-label="Four efficiency measures in two groups. Counted from the model, exact on any machine: parameters, 160 weights and biases for Conv2D(16, 3), drawn as a 16 by 10 grid whose bottom row holds the 16 biases; FLOPs per image, 1,024 positions times 288 FLOPs = 294,912. Timed on hardware after a warm-up: (b) batch-1 latency, one image per call, each call paying a fixed overhead, summarised by the median p50 and the 90th percentile p90 over at least 1,000 calls; (a) predict_fn on a whole split, where batches share the overhead and the total time is divided by the 4,502 images, on CPU and GPU.">
<defs><pattern id="pfl-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="#eef0f4"/><line x1="0" y1="0" x2="0" y2="5" stroke="#8a94a6" stroke-width="1.4"/></pattern></defs>
<text x="20" y="20" font-size="12" font-weight="700" fill="#1b202b">Counted from the model</text>
<text x="20" y="36" font-size="11" fill="#4a5263">exact; the same on every machine</text>
<text x="318" y="20" font-size="12" font-weight="700" fill="#1b202b">Timed on hardware</text>
<text x="318" y="36" font-size="11" fill="#4a5263">after a warm-up; state CPU or GPU, batch, TF version</text>
<line x1="304" y1="10" x2="304" y2="330" stroke="#d6dce6"/>
<line x1="20" y1="184" x2="290" y2="184" stroke="#e6eaf0"/>
<line x1="318" y1="184" x2="588" y2="184" stroke="#e6eaf0"/>
<rect x="22.0" y="58.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="22.0" y="64.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="22.0" y="71.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="22.0" y="77.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="22.0" y="84.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="22.0" y="90.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="22.0" y="97.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="22.0" y="103.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="22.0" y="110.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="22.0" y="116.5" width="5.5" height="5.5" fill="#9bc0e6"/>
<rect x="28.5" y="58.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="28.5" y="64.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="28.5" y="71.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="28.5" y="77.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="28.5" y="84.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="28.5" y="90.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="28.5" y="97.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="28.5" y="103.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="28.5" y="110.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="28.5" y="116.5" width="5.5" height="5.5" fill="#9bc0e6"/>
<rect x="35.0" y="58.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="35.0" y="64.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="35.0" y="71.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="35.0" y="77.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="35.0" y="84.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="35.0" y="90.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="35.0" y="97.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="35.0" y="103.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="35.0" y="110.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="35.0" y="116.5" width="5.5" height="5.5" fill="#9bc0e6"/>
<rect x="41.5" y="58.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="41.5" y="64.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="41.5" y="71.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="41.5" y="77.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="41.5" y="84.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="41.5" y="90.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="41.5" y="97.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="41.5" y="103.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="41.5" y="110.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="41.5" y="116.5" width="5.5" height="5.5" fill="#9bc0e6"/>
<rect x="48.0" y="58.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="48.0" y="64.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="48.0" y="71.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="48.0" y="77.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="48.0" y="84.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="48.0" y="90.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="48.0" y="97.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="48.0" y="103.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="48.0" y="110.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="48.0" y="116.5" width="5.5" height="5.5" fill="#9bc0e6"/>
<rect x="54.5" y="58.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="54.5" y="64.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="54.5" y="71.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="54.5" y="77.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="54.5" y="84.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="54.5" y="90.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="54.5" y="97.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="54.5" y="103.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="54.5" y="110.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="54.5" y="116.5" width="5.5" height="5.5" fill="#9bc0e6"/>
<rect x="61.0" y="58.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="61.0" y="64.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="61.0" y="71.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="61.0" y="77.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="61.0" y="84.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="61.0" y="90.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="61.0" y="97.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="61.0" y="103.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="61.0" y="110.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="61.0" y="116.5" width="5.5" height="5.5" fill="#9bc0e6"/>
<rect x="67.5" y="58.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="67.5" y="64.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="67.5" y="71.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="67.5" y="77.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="67.5" y="84.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="67.5" y="90.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="67.5" y="97.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="67.5" y="103.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="67.5" y="110.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="67.5" y="116.5" width="5.5" height="5.5" fill="#9bc0e6"/>
<rect x="74.0" y="58.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="74.0" y="64.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="74.0" y="71.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="74.0" y="77.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="74.0" y="84.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="74.0" y="90.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="74.0" y="97.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="74.0" y="103.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="74.0" y="110.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="74.0" y="116.5" width="5.5" height="5.5" fill="#9bc0e6"/>
<rect x="80.5" y="58.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="80.5" y="64.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="80.5" y="71.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="80.5" y="77.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="80.5" y="84.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="80.5" y="90.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="80.5" y="97.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="80.5" y="103.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="80.5" y="110.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="80.5" y="116.5" width="5.5" height="5.5" fill="#9bc0e6"/>
<rect x="87.0" y="58.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="87.0" y="64.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="87.0" y="71.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="87.0" y="77.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="87.0" y="84.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="87.0" y="90.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="87.0" y="97.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="87.0" y="103.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="87.0" y="110.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="87.0" y="116.5" width="5.5" height="5.5" fill="#9bc0e6"/>
<rect x="93.5" y="58.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="93.5" y="64.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="93.5" y="71.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="93.5" y="77.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="93.5" y="84.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="93.5" y="90.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="93.5" y="97.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="93.5" y="103.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="93.5" y="110.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="93.5" y="116.5" width="5.5" height="5.5" fill="#9bc0e6"/>
<rect x="100.0" y="58.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="100.0" y="64.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="100.0" y="71.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="100.0" y="77.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="100.0" y="84.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="100.0" y="90.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="100.0" y="97.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="100.0" y="103.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="100.0" y="110.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="100.0" y="116.5" width="5.5" height="5.5" fill="#9bc0e6"/>
<rect x="106.5" y="58.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="106.5" y="64.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="106.5" y="71.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="106.5" y="77.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="106.5" y="84.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="106.5" y="90.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="106.5" y="97.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="106.5" y="103.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="106.5" y="110.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="106.5" y="116.5" width="5.5" height="5.5" fill="#9bc0e6"/>
<rect x="113.0" y="58.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="113.0" y="64.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="113.0" y="71.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="113.0" y="77.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="113.0" y="84.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="113.0" y="90.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="113.0" y="97.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="113.0" y="103.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="113.0" y="110.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="113.0" y="116.5" width="5.5" height="5.5" fill="#9bc0e6"/>
<rect x="119.5" y="58.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="119.5" y="64.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="119.5" y="71.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="119.5" y="77.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="119.5" y="84.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="119.5" y="90.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="119.5" y="97.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="119.5" y="103.5" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="119.5" y="110.0" width="5.5" height="5.5" fill="#cfe0f3"/>
<rect x="119.5" y="116.5" width="5.5" height="5.5" fill="#9bc0e6"/>
<text x="22" y="136" font-size="11" fill="#2f6aa8">bottom row: 16 biases</text>
<text x="22" y="152" font-size="11" fill="#4a5263">16 filters × (9 + 1)</text>
<text x="140" y="66" font-size="12" font-weight="700" fill="#005ab5">Parameters</text>
<text x="140" y="82" font-size="11" fill="#4a5263">Tier 1, ranked</text>
<text x="140" y="104" font-size="11.5" fill="#1b202b">learned weights + biases</text>
<text x="140" y="120" font-size="11.5" fill="#1b202b">Conv2D(16, 3): 160</text>
<text x="140" y="136" font-size="11.5" fill="#1b202b">stored once, used at</text>
<text x="140" y="152" font-size="11.5" fill="#1b202b">every position</text>
<rect x="22" y="200" width="83.2" height="83.2" fill="#fff6eb" stroke="#a85400" stroke-width="0.8"/>
<line x1="24.6" y1="200" x2="24.6" y2="283.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="27.2" y1="200" x2="27.2" y2="283.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="29.8" y1="200" x2="29.8" y2="283.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="32.4" y1="200" x2="32.4" y2="283.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="35.0" y1="200" x2="35.0" y2="283.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="37.6" y1="200" x2="37.6" y2="283.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="40.2" y1="200" x2="40.2" y2="283.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="42.8" y1="200" x2="42.8" y2="283.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="45.4" y1="200" x2="45.4" y2="283.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="48.0" y1="200" x2="48.0" y2="283.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="50.6" y1="200" x2="50.6" y2="283.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="53.2" y1="200" x2="53.2" y2="283.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="55.8" y1="200" x2="55.8" y2="283.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="58.4" y1="200" x2="58.4" y2="283.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="61.0" y1="200" x2="61.0" y2="283.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="63.6" y1="200" x2="63.6" y2="283.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="66.2" y1="200" x2="66.2" y2="283.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="68.8" y1="200" x2="68.8" y2="283.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="71.4" y1="200" x2="71.4" y2="283.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="74.0" y1="200" x2="74.0" y2="283.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="76.6" y1="200" x2="76.6" y2="283.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="79.2" y1="200" x2="79.2" y2="283.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="81.8" y1="200" x2="81.8" y2="283.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="84.4" y1="200" x2="84.4" y2="283.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="87.0" y1="200" x2="87.0" y2="283.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="89.6" y1="200" x2="89.6" y2="283.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="92.2" y1="200" x2="92.2" y2="283.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="94.8" y1="200" x2="94.8" y2="283.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="97.4" y1="200" x2="97.4" y2="283.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="100.0" y1="200" x2="100.0" y2="283.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="102.6" y1="200" x2="102.6" y2="283.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="22" y1="202.6" x2="105.2" y2="202.6" stroke="#efc994" stroke-width="0.4"/>
<line x1="22" y1="205.2" x2="105.2" y2="205.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="22" y1="207.8" x2="105.2" y2="207.8" stroke="#efc994" stroke-width="0.4"/>
<line x1="22" y1="210.4" x2="105.2" y2="210.4" stroke="#efc994" stroke-width="0.4"/>
<line x1="22" y1="213.0" x2="105.2" y2="213.0" stroke="#efc994" stroke-width="0.4"/>
<line x1="22" y1="215.6" x2="105.2" y2="215.6" stroke="#efc994" stroke-width="0.4"/>
<line x1="22" y1="218.2" x2="105.2" y2="218.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="22" y1="220.8" x2="105.2" y2="220.8" stroke="#efc994" stroke-width="0.4"/>
<line x1="22" y1="223.4" x2="105.2" y2="223.4" stroke="#efc994" stroke-width="0.4"/>
<line x1="22" y1="226.0" x2="105.2" y2="226.0" stroke="#efc994" stroke-width="0.4"/>
<line x1="22" y1="228.6" x2="105.2" y2="228.6" stroke="#efc994" stroke-width="0.4"/>
<line x1="22" y1="231.2" x2="105.2" y2="231.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="22" y1="233.8" x2="105.2" y2="233.8" stroke="#efc994" stroke-width="0.4"/>
<line x1="22" y1="236.4" x2="105.2" y2="236.4" stroke="#efc994" stroke-width="0.4"/>
<line x1="22" y1="239.0" x2="105.2" y2="239.0" stroke="#efc994" stroke-width="0.4"/>
<line x1="22" y1="241.6" x2="105.2" y2="241.6" stroke="#efc994" stroke-width="0.4"/>
<line x1="22" y1="244.2" x2="105.2" y2="244.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="22" y1="246.8" x2="105.2" y2="246.8" stroke="#efc994" stroke-width="0.4"/>
<line x1="22" y1="249.4" x2="105.2" y2="249.4" stroke="#efc994" stroke-width="0.4"/>
<line x1="22" y1="252.0" x2="105.2" y2="252.0" stroke="#efc994" stroke-width="0.4"/>
<line x1="22" y1="254.6" x2="105.2" y2="254.6" stroke="#efc994" stroke-width="0.4"/>
<line x1="22" y1="257.2" x2="105.2" y2="257.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="22" y1="259.8" x2="105.2" y2="259.8" stroke="#efc994" stroke-width="0.4"/>
<line x1="22" y1="262.4" x2="105.2" y2="262.4" stroke="#efc994" stroke-width="0.4"/>
<line x1="22" y1="265.0" x2="105.2" y2="265.0" stroke="#efc994" stroke-width="0.4"/>
<line x1="22" y1="267.6" x2="105.2" y2="267.6" stroke="#efc994" stroke-width="0.4"/>
<line x1="22" y1="270.2" x2="105.2" y2="270.2" stroke="#efc994" stroke-width="0.4"/>
<line x1="22" y1="272.8" x2="105.2" y2="272.8" stroke="#efc994" stroke-width="0.4"/>
<line x1="22" y1="275.4" x2="105.2" y2="275.4" stroke="#efc994" stroke-width="0.4"/>
<line x1="22" y1="278.0" x2="105.2" y2="278.0" stroke="#efc994" stroke-width="0.4"/>
<line x1="22" y1="280.6" x2="105.2" y2="280.6" stroke="#efc994" stroke-width="0.4"/>
<text x="22" y="299.2" font-size="11" fill="#4a5263">1,024 positions</text>
<text x="140" y="208" font-size="12" font-weight="700" fill="#a85400">FLOPs per image</text>
<text x="140" y="224" font-size="11" fill="#4a5263">Tier 2, cost</text>
<text x="140" y="246" font-size="11.5" fill="#1b202b">2 × MACs for one image</text>
<text x="140" y="262" font-size="11.5" fill="#1b202b">1,024 × 288 = 294,912</text>
<text x="140" y="278" font-size="11.5" fill="#1b202b">TF profiler, checked</text>
<text x="140" y="294" font-size="11.5" fill="#1b202b">against a hand count</text>
<text x="320" y="62" font-size="12" font-weight="700" fill="#1b202b">(b) Batch-1 latency</text>
<text x="320" y="78" font-size="11" fill="#4a5263">Tier 1; MLPerf single-stream style</text>
<rect x="320" y="92" width="15" height="16" fill="url(#pfl-hatch)" stroke="#8a94a6" stroke-width="0.8"/>
<rect x="335" y="92" width="5" height="16" fill="#f6dfc0" stroke="#a85400" stroke-width="0.8"/>
<rect x="346" y="92" width="15" height="16" fill="url(#pfl-hatch)" stroke="#8a94a6" stroke-width="0.8"/>
<rect x="361" y="92" width="5" height="16" fill="#f6dfc0" stroke="#a85400" stroke-width="0.8"/>
<rect x="372" y="92" width="15" height="16" fill="url(#pfl-hatch)" stroke="#8a94a6" stroke-width="0.8"/>
<rect x="387" y="92" width="5" height="16" fill="#f6dfc0" stroke="#a85400" stroke-width="0.8"/>
<rect x="398" y="92" width="15" height="16" fill="url(#pfl-hatch)" stroke="#8a94a6" stroke-width="0.8"/>
<rect x="413" y="92" width="5" height="16" fill="#f6dfc0" stroke="#a85400" stroke-width="0.8"/>
<rect x="424" y="92" width="15" height="16" fill="url(#pfl-hatch)" stroke="#8a94a6" stroke-width="0.8"/>
<rect x="439" y="92" width="8" height="16" fill="#f6dfc0" stroke="#a85400" stroke-width="0.8"/>
<rect x="453" y="92" width="15" height="16" fill="url(#pfl-hatch)" stroke="#8a94a6" stroke-width="0.8"/>
<rect x="468" y="92" width="5" height="16" fill="#f6dfc0" stroke="#a85400" stroke-width="0.8"/>
<rect x="479" y="92" width="15" height="16" fill="url(#pfl-hatch)" stroke="#8a94a6" stroke-width="0.8"/>
<rect x="494" y="92" width="13" height="16" fill="#f6dfc0" stroke="#a85400" stroke-width="0.8"/>
<text x="320" y="124" font-size="11.5" fill="#1b202b">one image per call, each paying the overhead</text>
<line x1="324" y1="158" x2="570" y2="158" stroke="#8a94a6"/>
<circle cx="330.0" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="332.5" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="356.7" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="361.1" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="362.6" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="366.9" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="375.6" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="377.2" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="380.3" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="381.7" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="388.7" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="390.4" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="392.8" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="393.0" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="403.7" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="406.3" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="417.0" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="426.2" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="427.8" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="429.9" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="431.2" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="431.7" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="434.3" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="435.3" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="437.5" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="437.7" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="440.4" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="448.9" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="456.2" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="460.1" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="499.5" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="500.5" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="501.2" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="509.0" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="522.4" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="530.2" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="539.2" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="541.6" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="549.4" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<circle cx="564.0" cy="153" r="2.2" fill="#4a5568" fill-opacity="0.55"/>
<line x1="431.2" y1="158" x2="431.2" y2="165" stroke="#1b202b" stroke-width="1.6"/>
<text x="431.2" y="175" text-anchor="middle" font-size="11" font-weight="700" fill="#1b202b">p50</text>
<line x1="539.2" y1="158" x2="539.2" y2="165" stroke="#1b202b" stroke-width="1.6"/>
<text x="539.2" y="175" text-anchor="middle" font-size="11" font-weight="700" fill="#1b202b">p90</text>
<text x="570" y="139" text-anchor="end" font-size="11" fill="#4a5263">one dot per call; ≥ 1,000 calls</text>
<text x="320" y="208" font-size="12" font-weight="700" fill="#1b202b">(a) Whole-split time (throughput)</text>
<text x="320" y="224" font-size="11" fill="#4a5263">Tier 1, primary: predict_fn, CPU and GPU</text>
<rect x="320" y="238" width="15" height="16" fill="url(#pfl-hatch)" stroke="#8a94a6" stroke-width="0.8"/>
<rect x="335" y="238" width="44" height="16" fill="#f6dfc0" stroke="#a85400" stroke-width="0.8"/>
<rect x="382" y="238" width="15" height="16" fill="url(#pfl-hatch)" stroke="#8a94a6" stroke-width="0.8"/>
<rect x="397" y="238" width="44" height="16" fill="#f6dfc0" stroke="#a85400" stroke-width="0.8"/>
<rect x="444" y="238" width="15" height="16" fill="url(#pfl-hatch)" stroke="#8a94a6" stroke-width="0.8"/>
<rect x="459" y="238" width="44" height="16" fill="#f6dfc0" stroke="#a85400" stroke-width="0.8"/>
<text x="509" y="250" font-size="12" fill="#4a5263">…</text>
<rect x="524" y="238" width="15" height="16" fill="url(#pfl-hatch)" stroke="#8a94a6" stroke-width="0.8"/>
<rect x="539" y="238" width="26" height="16" fill="#f6dfc0" stroke="#a85400" stroke-width="0.8"/>
<path d="M320,260 L320,265 L565,265 L565,260" fill="none" stroke="#1b202b" stroke-width="1.1"/>
<text x="320" y="282" font-size="11.5" fill="#1b202b">batches share the overhead; total time</text>
<text x="320" y="298" font-size="11.5" fill="#1b202b">÷ 4,502 images = ms per image (median)</text>
<rect x="320" y="321" width="12" height="10" fill="url(#pfl-hatch)" stroke="#8a94a6" stroke-width="0.8"/>
<text x="336" y="330" font-size="11" fill="#4a5263">call overhead</text>
<rect x="420" y="321" width="12" height="10" fill="#f6dfc0" stroke="#a85400" stroke-width="0.8"/>
<text x="436" y="330" font-size="11" fill="#4a5263">arithmetic</text>
</svg>
<figcaption>Parameters and FLOPs are counted from the architecture, so they are exact. Latency (b) and whole-split time (a) are measured on a machine: a batch-1 call pays the fixed call overhead for one image, while a whole-split run shares it across each batch.</figcaption>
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

<p class="code-what"><strong>What this code shows:</strong> exact parameter and FLOP counts for the two convolution layers of the hand-worked toy network.</p>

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
