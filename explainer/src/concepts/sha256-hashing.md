---
title: SHA-256 & Cryptographic Hashing
topic: data
step_link: step-2.html
step_label: Steps 1–2
one_line: A deterministic 256-bit fingerprint with the avalanche property, used to verify dataset integrity and freeze our split across every library version.
prereqs: prng-reproducibility
plain: SHA-256 turns any text into a fixed-length fingerprint that looks random but is always the same for the same input, and changes completely when the input changes slightly. The project sorts images by the fingerprint of their index, a shuffle that every computer and library version reproduces exactly.
---

## 1. Why it matters here

SHA-256 serves two jobs in our repository:
1. **Integrity seal ([Step 1](../step-1.html) & [Step 2](../step-2.html)):** Hashing `student_dataset.npz` (`e4770a89…1df45ded`) and our three sorted split index arrays (`train`, `val`, `test`) proves every notebook and Cell 1 loaded the exact same bytes.
2. **Version-proof split ordering ([Step 2](../step-2.html)):** Inside each of our 18 strata, we sort image indices by the first 8 bytes of `SHA-256("3007:<index>")` so the split never changes across NumPy releases ([Kern, 2018, NEP 19](../references.html#ref-kern2018)).

## 2. Prerequisites

[Pseudo-Random Numbers & Reproducibility](prng-reproducibility.html).

## 3. Concrete example

Compare `"3007:0"` and `"3007:1"` — only the final digit changes by 1. Yet their SHA-256 outputs look completely unrelated:
- `"3007:0"` $\to$ `e82e0acd5e55d2c27c6334a50ea44beeb6e66dc64796ea5722a8695cb404ebc3`
- `"3007:1"` $\to$ `2cc51d2bb2cbf4cd2cc1e6da7c4a5b7056aab8f9404b692022e866759a96040b`

Because a 1-bit input change flips roughly half of all 256 output bits (**avalanche effect**), sorting indices by their hash produces a clean, reproducible permutation without any PRNG state.

## 4. Schematic

A cryptographic hash function $H : \{0, 1\}^* \to \{0, 1\}^{256}$ pads any input message into 512-bit blocks and mixes them through 64 rounds of bitwise rotations, XORs, and modular additions to emit a fixed 256-bit (64-hex-character) digest.

<figure class="stf">
<svg viewBox="0 0 600 300" font-size="11.5" fill="#4a5263" role="img" aria-label="Hashing 3007:0. Its 6 UTF-8 bytes 33 30 30 37 3a 30 are 48 bits, padded with a 1 bit, 399 zero bits and a 64-bit length field holding 48 to fill one 512-bit block. 64 rounds of rotations, XORs and additions turn the block into a 32-byte digest beginning e8 2e 0a cd 5e 55 d2 c2. Those first 8 bytes, read big-endian, are the sort key 16,730,321,542,895,227,586; on the range 0 to 2 to the 64, 3007:1 sorts first, 3007:29999 second and 3007:0 third.">
<text x="20" y="16" font-weight="700" fill="#1b202b">1. Input "3007:0": 6 bytes (UTF-8)</text>
<g fill="#f0f2f5" stroke="#4a5568" stroke-width="1.2"><rect x="20" y="24" width="40" height="36" rx="4"/><rect x="62" y="24" width="40" height="36" rx="4"/><rect x="104" y="24" width="40" height="36" rx="4"/><rect x="146" y="24" width="40" height="36" rx="4"/><rect x="188" y="24" width="40" height="36" rx="4"/><rect x="230" y="24" width="40" height="36" rx="4"/></g>
<g font-family="ui-monospace, SFMono-Regular, Menlo, monospace" text-anchor="middle">
<g font-size="13" font-weight="700" fill="#1b202b"><text x="40" y="40">3</text><text x="82" y="40">0</text><text x="124" y="40">0</text><text x="166" y="40">7</text><text x="208" y="40">:</text><text x="250" y="40">0</text></g>
<g font-size="11"><text x="40" y="55">33</text><text x="82" y="55">30</text><text x="124" y="55">30</text><text x="166" y="55">37</text><text x="208" y="55">3a</text><text x="250" y="55">30</text></g>
</g>
<text x="282" y="46">= 48 bits (hex shown under each character)</text>
<text x="20" y="84" font-weight="700" fill="#1b202b">2. Padded to one 512-bit block</text>
<rect x="20" y="92" width="52.5" height="16" fill="#005ab5"/>
<rect x="72.5" y="92" width="2" height="16" fill="#1b202b"/>
<rect x="74.5" y="92" width="435.5" height="16" fill="#e6eaf0"/>
<rect x="510" y="92" width="70" height="16" fill="#e69f00"/>
<text x="46" y="122" text-anchor="middle" fill="#005ab5">48 bits</text>
<text x="88" y="122">a 1 bit</text>
<text x="292" y="104" text-anchor="middle">399 zero bits</text>
<text x="545" y="122" text-anchor="middle" fill="#a85400">length = 48</text>
<line x1="300" y1="126" x2="300" y2="136" stroke="#005ab5" stroke-width="1.6"/>
<polygon points="296,136 300,143 304,136" fill="#005ab5"/>
<rect x="130" y="144" width="340" height="26" rx="6" fill="#eef5fc" stroke="#005ab5" stroke-width="1.4"/>
<text x="300" y="161" text-anchor="middle" font-weight="700" fill="#005ab5">3. 64 rounds of rotations, XORs and additions</text>
<line x1="300" y1="170" x2="300" y2="178" stroke="#005ab5" stroke-width="1.6"/>
<polygon points="296,178 300,185 304,178" fill="#005ab5"/>
<text x="20" y="194" font-weight="700" fill="#1b202b">4. Digest: 32 bytes = 256 bits</text>
<rect x="28" y="200" width="136" height="24" fill="#005ab5"/>
<rect x="164" y="200" width="408" height="24" fill="#f0f2f5"/>
<path d="M45,200 v24 M62,200 v24 M79,200 v24 M96,200 v24 M113,200 v24 M130,200 v24 M147,200 v24 M164,200 v24 M181,200 v24 M198,200 v24 M215,200 v24 M232,200 v24 M249,200 v24 M266,200 v24 M283,200 v24 M300,200 v24 M317,200 v24 M334,200 v24 M351,200 v24 M368,200 v24 M385,200 v24 M402,200 v24 M419,200 v24 M436,200 v24 M453,200 v24 M470,200 v24 M487,200 v24 M504,200 v24 M521,200 v24 M538,200 v24 M555,200 v24" stroke="#fff" stroke-width="1"/>
<rect x="28" y="200" width="544" height="24" fill="none" stroke="#8a94a6"/>
<g font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" text-anchor="middle">
<g fill="#fff" font-weight="700"><text x="36.5" y="216">e8</text><text x="53.5" y="216">2e</text><text x="70.5" y="216">0a</text><text x="87.5" y="216">cd</text><text x="104.5" y="216">5e</text><text x="121.5" y="216">55</text><text x="138.5" y="216">d2</text><text x="155.5" y="216">c2</text></g>
<g fill="#1b202b"><text x="172.5" y="216">7c</text><text x="189.5" y="216">63</text><text x="206.5" y="216">34</text><text x="223.5" y="216">a5</text><text x="240.5" y="216">0e</text><text x="257.5" y="216">a4</text><text x="274.5" y="216">4b</text><text x="291.5" y="216">ee</text><text x="308.5" y="216">b6</text><text x="325.5" y="216">e6</text><text x="342.5" y="216">6d</text><text x="359.5" y="216">c6</text><text x="376.5" y="216">47</text><text x="393.5" y="216">96</text><text x="410.5" y="216">ea</text><text x="427.5" y="216">57</text><text x="444.5" y="216">22</text><text x="461.5" y="216">a8</text><text x="478.5" y="216">69</text><text x="495.5" y="216">5c</text><text x="512.5" y="216">b4</text><text x="529.5" y="216">04</text><text x="546.5" y="216">eb</text><text x="563.5" y="216">c3</text></g>
</g>
<path d="M28,228 v5 H164 v-5 M96,233 v5" fill="none" stroke="#005ab5" stroke-width="1.4"/>
<text x="20" y="252" fill="#1b202b">5. First 8 bytes, read big-endian: sort key <tspan font-weight="700" fill="#005ab5">16,730,321,542,895,227,586</tspan></text>
<line x1="20" y1="282" x2="580" y2="282" stroke="#8a94a6"/>
<path d="M20,277 v10 M580,277 v10" stroke="#8a94a6"/>
<text x="20" y="297" text-anchor="middle">0</text>
<text x="576.8" y="297">2<tspan baseline-shift="super" font-size="75%">64</tspan></text>
<g fill="#005ab5"><circle cx="117.9" cy="282" r="4.5"/><circle cx="298.7" cy="282" r="4.5"/><circle cx="527.9" cy="282" r="4.5"/></g>
<g font-family="ui-monospace, SFMono-Regular, Menlo, monospace" text-anchor="middle" fill="#1b202b"><text x="117.9" y="273">3007:1 (1st)</text><text x="298.7" y="273">3007:29999 (2nd)</text><text x="527.9" y="273">3007:0 (3rd)</text></g>
</svg>
<figcaption>SHA-256 on the index string `"3007:0"`: the 6 input bytes are padded to one 512-bit block, mixed by 64 rounds, and the first 8 of the 32 digest bytes become a 64-bit sort key. Keys for neighbouring indices land far apart on $[0, 2^{64})$, which shuffles the split.</figcaption>
</figure>

## 5. Formal properties

A cryptographic hash $H : \{0, 1\}^* \to \{0, 1\}^{256}$ provides:

1. **Determinism:** Identical byte inputs always produce identical 256-bit outputs.
2. **Fixed output length:** Whether hashing 6 bytes (`"3007:0"`) or an $\approx 85\text{ MB}$ dataset (`student_dataset.npz`, `84,851,218` bytes), the output is always 256 bits ($2^{256} \approx 1.16 \times 10^{77}$ possible digests).
3. **Avalanche uniformity:** Changing any single input bit flips each output bit independently with probability $\approx 1/2$, so the Hamming distance $D = \sum_{b=0}^{255} \mathbb{1}[h_A[b] \ne h_B[b]]$ behaves like $\operatorname{Binomial}(256, 0.5)$ with mean $128$ bits ($50\%$) and $\operatorname{SD} = \sqrt{256 \times 0.25} = 8$ bits.
4. **Collision resistance:** Finding $x \ne y$ with $H(x) = H(y)$ is computationally infeasible.

## 6. Why 8 bytes (64 bits) is plenty as a sort key for 30,000 images

1. Each 8-byte prefix is an integer in $\{0, 1, \dots, 2^{64} - 1\}$ ($2^{64} \approx 1.84 \times 10^{19}$).
2. By the **birthday approximation**, the probability that *any two* of $N = 30{,}000$ uniformly hashed keys collide is
   $$P(\text{collision}) \approx 1 - \exp\!\left(-\frac{N(N - 1)}{2 \cdot 2^{64}}\right) \approx \frac{9 \times 10^8}{3.69 \times 10^{19}} \approx 2.4 \times 10^{-11}.$$
3. Even if a tie ever occurred, our Step 2 code breaks ties deterministically by the original integer index `i` (`sorted([(key, i) ...])`).

## 7. Worked example (verified Project 1 inputs)

From `notebooks/02_split.ipynb` Cell 17 (`int.from_bytes(hashlib.sha256(s.encode()).digest()[:8], "big")`):

| Input | First 8 bytes (hex) | Big-endian `uint64` sort key |
|---|---|---:|
| `"3007:0"` | `e82e0acd5e55d2c2` | `16,730,321,542,895,227,586` |
| `"3007:1"` | `2cc51d2bb2cbf4cd` | `3,226,016,781,601,338,573` |
| `"3007:29999"` | `7f69a0e581fe3949` | `9,181,046,222,960,343,369` |

Sorted ascending, `"3007:1"` comes first, then `"3007:29999"`, then `"3007:0"` — completely decorrelated from raw file order!

## 8. Try it: Hash Avalanche Demo (256-Bit Grid)

<section class="widget-card" data-widget="hash-avalanche">
  <div class="widget-head">
    <h3>Interactive 256-Bit Hash Avalanche Explorer</h3>
    <button type="button" class="btn-reset">Reset</button>
  </div>
  <p class="w-what">SHA-256 turns any text into a 256-bit fingerprint. The grid compares the fingerprints of Input A and Input B bit by bit (red = the bit differs), and the chart on the right counts the differing bits for up to 200 pairs of neighbouring inputs, such as 3007:0 and 3007:1. It answers how much the fingerprint changes when the input changes a little.</p>
  <div class="w-how">
    <p class="w-how-title">How to use</p>
    <ol>
      <li>Type in the <b>Input B</b> box, for example change <code>3007:1</code> to <code>3007:2</code>: the grid recolours at once, about half red.</li>
      <li>Press <b>Play</b>: the right-hand chart fills with 200 neighbouring pairs; Play writes each pair into the two input boxes in turn.</li>
      <li>Open <i>More controls</i> for presets such as <i>Identical inputs</i>.</li>
    </ol>
    <details class="w-terms">
      <summary>Words used here (6)</summary>
      <dl>
        <dt>Bit, flipped</dt><dd>A bit is a 0 or a 1; a flipped bit is one that differs between A and B.</dd>
        <dt>3007:&lt;number&gt;</dt><dd>The text the project hashes for image number &lt;number&gt; when it builds its split.</dd>
        <dt>Hex column</dt><dd>Each row of B's fingerprint written in hexadecimal (base 16): 4 characters = 16 bits, so each row is 2 bytes.</dd>
        <dt>Sort key</dt><dd>The first 8 bytes (64 bits) of the fingerprint, read as the number the project sorts images by.</dd>
        <dt>Binomial(256, 0.5)</dt><dd>What 256 fair coin flips would give: 128 differing bits on average, typically within 8 either way (128 ± 8: mean ± 1 SD, standard deviation).</dd>
        <dt>Avalanche (title)</dt><dd>A tiny change of input flips about half of the output bits.</dd>
      </dl>
    </details>
  </div>
  <div class="widget-controls">
    <label for="av-a"><b>Input A:</b> <input id="av-a" class="av-input" type="text" value="3007:0" data-av="a" spellcheck="false"></label>
    <label for="av-b"><b>Input B:</b> <input id="av-b" class="av-input" type="text" value="3007:1" data-av="b" spellcheck="false"></label>
    <button type="button" class="btn" data-av-step="-1">◀ Prev</button>
    <button type="button" class="btn" data-av-play aria-pressed="false">Play</button>
    <button type="button" class="btn" data-av-step="1">Next ▶</button>
  </div>
  <details class="w-more">
    <summary>More controls</summary>
  <div class="widget-controls" role="group" aria-label="Presets">
    <button type="button" class="btn" data-av-preset="3007:0|3007:1">Split indices 0 vs 1</button>
    <button type="button" class="btn" data-av-preset="3007:1|3007:2">1 vs 2</button>
    <button type="button" class="btn" data-av-preset="3007:0|3007:0">Identical inputs</button>
  </div>
  <p class="av-step" aria-live="polite"></p>
  </details>
  <div class="av-plot" tabindex="0" aria-label="Bit grid and flip distribution. Use the left and right arrow keys to step through neighbouring split-index pairs.">
    <svg class="av-svg" role="img" aria-label="Left: 16 by 16 grid of the 256 SHA-256 output bits, red where Input A and Input B differ, with B's digest in hex beside each row and the first 8 bytes marked as the sort key. Right: the exact Binomial(256, 0.5) distribution of flipped bits with a histogram of the swept pairs and a line at the current pair."></svg>
  </div>
  <div class="av-legend">
    <span><i class="av-sw av-sw-flip"></i>red: the bit differs</span>
    <span><i class="av-sw av-sw-same"></i>pale: the bit is the same</span>
    <span><i class="av-sw av-sw-band"></i>shaded: 128 ± 8, mean ± 1 SD</span>
    <span><i class="av-sw av-sw-bar"></i>bars: the pairs compared so far</span>
    <span><i class="av-sw av-sw-curve"></i>curve: Binomial(256, 0.5), what fair coin flips give</span>
    <span>red characters in the hex column: those that differ from A</span>
  </div>
  <p class="w-notice" aria-live="polite"><span class="w-notice-label">What to notice:</span> <span class="w-notice-text"></span></p>
  <details class="w-explain">
    <summary>Explain more</summary>
    <p class="predict-prompt"><b>Predict:</b> Change just one character in Input B (e.g., <code>3007:1</code> → <code>3007:2</code>). Roughly how many of the 256 bits flip red? Then press <i>Play</i> to compare 200 neighbouring split indices: where do their flip counts pile up?</p>
    <div class="widget-readout"></div>
  <p class="takeaway"><b>Takeaway:</b> Even a 1-bit input change scrambles roughly 128 of the 256 output bits (50%). Across 200 neighbouring indices the flip counts pile up around 128 with a spread of about 8 bits, as Binomial(256, 0.5) predicts, giving a clean deterministic shuffle and tamper-proof integrity check.</p>
  <p class="w-why"><b>Why this matters for the project:</b> inside each of its 18 groups the project orders the images by the first 8 bytes of SHA-256 of "3007:&lt;index&gt;"; because neighbouring indices get unrelated fingerprints, that order behaves like a fair shuffle, yet it is exactly the same on every machine and library version.</p>
  </details>
</section>

## 9. Runnable Python code

<p class="code-what"><strong>What this code shows:</strong> the SHA-256 sort key, the first 8 bytes read as one integer, for split indices 0, 1 and 29,999.</p>

```python
import hashlib

for idx in (0, 1, 29999):
    d = hashlib.sha256(f"3007:{idx}".encode()).digest()
    print(f"3007:{idx:5d} -> {d.hex()[:16]}  uint64={int.from_bytes(d[:8], 'big')}")
# 3007:    0 -> e82e0acd5e55d2c2  uint64=16730321542895227586
# 3007:    1 -> 2cc51d2bb2cbf4cd  uint64=3226016781601338573
# 3007:29999 -> 7f69a0e581fe3949  uint64=9181046222960343369
```

## 10. Common misconceptions

- **"Hashing is encryption — you can decrypt a SHA-256 hash back to the original file."** False! Hashing is a one-way compression: infinitely many inputs map to 256-bit outputs, so no inverse exists.
- **"Hashing a Python list of ints directly is portable."** Always specify exact byte encoding — in `project1_utils.py` we cast sorted indices to little-endian 64-bit integers (`arr.astype("<i8").tobytes()`) before hashing so every CPU architecture produces the exact same digest.

## 11. Exercises

<details>
<summary>Exercise 1: Why does `project1_utils.py` hash `train_idx` only *after* sorting it in ascending order?</summary>

Hashing the raw bytes of an array depends on element order. Sorting strictly ascending guarantees a canonical byte representation so `load_split()` verifies the exact set of indices.

</details>

<details>
<summary>Exercise 2: If Input A and Input B are identical, how many bits flip in the 256-bit grid?</summary>

Exactly $0 / 256$ ($0.0\%$) — determinism requires identical inputs to produce identical outputs.

</details>

## 12. Sources

See [Kern (2018, NEP 19)](../references.html#ref-kern2018) for why NumPy's PRNG streams are not frozen across versions, motivating our SHA-256 split in [Step 2](../step-2.html).
