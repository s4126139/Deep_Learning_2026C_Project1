---
title: SHA-256 & Cryptographic Hashing
topic: data
step_link: step-2.html
step_label: Steps 1–2
one_line: A deterministic 256-bit fingerprint with the avalanche property, used to verify dataset integrity and freeze our split across every library version.
prereqs: prng-reproducibility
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

<figure>
<svg viewBox="0 0 600 104" role="img" aria-label="Schematic of SHA-256 hashing string 3007:index into 256-bit digest, slicing first 8 bytes into a 64-bit unsigned integer sort key">
  <rect x="10" y="18" width="136" height="66" rx="7" fill="#f0f2f5" stroke="#4a5568"/>
  <text x="78" y="45" text-anchor="middle" font-weight="700" font-size="12" fill="#1b202b">"3007:&lt;i&gt;"</text>
  <text x="78" y="65" text-anchor="middle" font-size="10.5" fill="#4a5263">UTF-8 bytes</text>

  <line x1="146" y1="51" x2="178" y2="51" stroke="#005ab5" stroke-width="1.8"/>
  <rect x="182" y="18" width="176" height="66" rx="7" fill="#eef5fc" stroke="#005ab5"/>
  <text x="270" y="45" text-anchor="middle" font-weight="700" font-size="12" fill="#005ab5">SHA-256 (64 rounds)</text>
  <text x="270" y="65" text-anchor="middle" font-size="10.5" fill="#1b202b">256 bits = 32 bytes (64 hex)</text>

  <line x1="358" y1="51" x2="390" y2="51" stroke="#1e6b43" stroke-width="1.8"/>
  <rect x="394" y="18" width="196" height="66" rx="7" fill="#eef7f1" stroke="#1e6b43"/>
  <text x="492" y="45" text-anchor="middle" font-weight="700" font-size="12" fill="#1e6b43">First 8 bytes → uint64</text>
  <text x="492" y="65" text-anchor="middle" font-size="10.5" fill="#1b202b">Big-endian integer sort key</text>
</svg>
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
  <p class="predict-prompt"><b>Predict:</b> Change just one character in Input B (e.g., <code>3007:1</code> → <code>3007:2</code>). Roughly how many of the 256 bits flip red?</p>
  <div class="widget-controls">
    <label for="av-a"><b>Input A:</b> <input id="av-a" type="text" value="3007:0" data-av="a" style="width:140px;padding:6px 8px;border:1px solid var(--line);border-radius:6px"></label>
    <label for="av-b"><b>Input B:</b> <input id="av-b" type="text" value="3007:1" data-av="b" style="width:140px;padding:6px 8px;border:1px solid var(--line);border-radius:6px"></label>
  </div>
  <div class="avalanche-grid" role="img" aria-label="16 by 16 grid of all 256 SHA-256 bits comparing Input A and Input B; red cells indicate flipped bits"></div>
  <div class="widget-readout" aria-live="polite"></div>
  <p class="takeaway"><b>Takeaway:</b> Even a 1-bit input change scrambles roughly 128 of the 256 output bits (50%), giving a clean deterministic shuffle and tamper-proof integrity check.</p>
</section>

## 9. Runnable Python code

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
