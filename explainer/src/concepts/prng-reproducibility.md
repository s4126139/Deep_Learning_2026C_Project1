---
title: Pseudo-Random Numbers & Reproducibility
topic: data
step_link: step-2.html
step_label: Step 2
one_line: How deterministic PRNGs generate apparent randomness from a seed, why NumPy NEP 19 allows streams to evolve, and why our split uses SHA-256 instead.
prereqs: seed-variance
plain: Computers make "random" numbers with a fixed recipe started from a seed, so the same seed always gives the same sequence. Fixing the seeds, and the library versions that implement the recipe, is what makes an experiment repeatable.
---

## 1. Why it matters here

Cell 1 of our submission notebook (`s4126139_project1_reduced_notebook.ipynb`) must recreate our exact 70/15/15 split on the grader's computer, which may run a different NumPy version. Because NumPy's [NEP 19 (Kern, 2018)](../references.html#ref-kern2018) explicitly allows `np.random.default_rng()` streams to change across releases, [Step 2](../step-2.html) uses [SHA-256](sha256-hashing.html) for splitting and reserves `keras.utils.set_random_seed(seed)` for training runs.

## 2. Prerequisites

[Seed & Seed Variance](seed-variance.html).

## 3. Concrete example

A computer cannot flip a physical coin. Instead, a **Pseudo-Random Number Generator (PRNG)** keeps a hidden internal integer state $s_t$ and advances it deterministically with an arithmetic recurrence $s_{t+1} = F(s_t)$. Give it the same starting seed $s_0$ and the exact same library version, and it outputs the exact same sequence every time — change the algorithm (e.g., upgrading NumPy's `Generator` stream), and the entire sequence diverges!

<figure class="stf">
<svg viewBox="0 0 600 262" font-size="11.5" fill="#4a5263" role="img" aria-label="Top: a stateful toy PRNG chains its states 3, 0, 1, 6, 15, each computed from the previous one with F(s) = (5s + 1) mod 16, and outputs 0, 0.0625, 0.375, 0.9375. Changing F to a = 9 with the same seed gives 12, 13, 6, 7 instead. Bottom: our split hashes each index on its own: 3007:0, 3007:1 and 3007:29999 go through SHA-256 separately to keys e82e0acd5e55d2c2, 2cc51d2bb2cbf4cd and 7f69a0e581fe3949, which sort third, first and second.">
<text x="20" y="16" font-size="12.5" font-weight="700" fill="#a85400">Stateful PRNG: each state is computed from the previous one</text>
<g fill="#fff6eb" stroke="#a85400" stroke-width="1.4"><rect x="20" y="26" width="64" height="32" rx="6"/><rect x="132" y="26" width="64" height="32" rx="6"/><rect x="244" y="26" width="64" height="32" rx="6"/><rect x="356" y="26" width="64" height="32" rx="6"/><rect x="468" y="26" width="64" height="32" rx="6"/></g>
<g font-size="13" fill="#1b202b" text-anchor="middle">
<text x="52" y="47"><tspan class="m">s</tspan><tspan baseline-shift="sub" font-size="11">0</tspan> = 3</text>
<text x="164" y="47"><tspan class="m">s</tspan><tspan baseline-shift="sub" font-size="11">1</tspan> = 0</text>
<text x="276" y="47"><tspan class="m">s</tspan><tspan baseline-shift="sub" font-size="11">2</tspan> = 1</text>
<text x="388" y="47"><tspan class="m">s</tspan><tspan baseline-shift="sub" font-size="11">3</tspan> = 6</text>
<text x="500" y="47"><tspan class="m">s</tspan><tspan baseline-shift="sub" font-size="11">4</tspan> = 15</text>
</g>
<g stroke="#a85400" stroke-width="1.6"><path d="M86,42 H124 M198,42 H236 M310,42 H348 M422,42 H460"/></g>
<g fill="#a85400"><polygon points="124,38 131,42 124,46"/><polygon points="236,38 243,42 236,46"/><polygon points="348,38 355,42 348,46"/><polygon points="460,38 467,42 460,46"/></g>
<g font-size="13" fill="#a85400" text-anchor="middle"><text x="108" y="35" class="m">F</text><text x="220" y="35" class="m">F</text><text x="332" y="35" class="m">F</text><text x="444" y="35" class="m">F</text></g>
<text x="552" y="47" font-size="13" fill="#a85400">…</text>
<g text-anchor="middle"><text x="52" y="74">seed</text><text x="164" y="74">output 0</text><text x="276" y="74">0.0625</text><text x="388" y="74">0.375</text><text x="500" y="74">0.9375</text></g>
<text x="132" y="94" fill="#1b202b"><tspan class="m">F</tspan>(<tspan class="m">s</tspan>) = (5<tspan class="m">s</tspan> + 1) mod 16, output <tspan class="m">s</tspan>/16: the toy LCG of Section 7</text>
<path d="M30,58 V122 H124" fill="none" stroke="#8a94a6" stroke-width="1.4" stroke-dasharray="4,3"/>
<polygon points="124,118 131,122 124,126" fill="#8a94a6"/>
<g fill="#fff" stroke="#8a94a6" stroke-width="1.4" stroke-dasharray="4,3"><rect x="132" y="108" width="64" height="28" rx="6"/><rect x="244" y="108" width="64" height="28" rx="6"/><rect x="356" y="108" width="64" height="28" rx="6"/><rect x="468" y="108" width="64" height="28" rx="6"/></g>
<g text-anchor="middle" font-size="12.5" fill="#4a5263"><text x="164" y="127">12</text><text x="276" y="127">13</text><text x="388" y="127">6</text><text x="500" y="127">7</text></g>
<g stroke="#8a94a6" stroke-width="1.4"><path d="M198,122 H236 M310,122 H348 M422,122 H460"/></g>
<g fill="#8a94a6"><polygon points="236,118 243,122 236,126"/><polygon points="348,118 355,122 348,126"/><polygon points="460,118 467,122 460,126"/></g>
<text x="132" y="152">changed <tspan class="m">F</tspan> (<tspan class="m">a</tspan> = 9), same seed: a different stream</text>
<line x1="10" y1="164" x2="590" y2="164" stroke="#d6dce6"/>
<text x="20" y="182" font-size="12.5" font-weight="700" fill="#005ab5">Stateless hash (our split): each key depends only on its own index</text>
<g fill="#eef5fc" stroke="#005ab5" stroke-width="1.3"><rect x="20" y="192" width="96" height="20" rx="4"/><rect x="20" y="216" width="96" height="20" rx="4"/><rect x="20" y="240" width="96" height="20" rx="4"/><rect x="150" y="192" width="70" height="20" rx="4"/><rect x="150" y="216" width="70" height="20" rx="4"/><rect x="150" y="240" width="70" height="20" rx="4"/></g>
<g font-family="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#1b202b" text-anchor="middle"><text x="68" y="206">3007:0</text><text x="68" y="230">3007:1</text><text x="68" y="254">3007:29999</text></g>
<g fill="#005ab5" font-weight="700" text-anchor="middle"><text x="185" y="206">SHA-256</text><text x="185" y="230">SHA-256</text><text x="185" y="254">SHA-256</text></g>
<g stroke="#005ab5" stroke-width="1.4"><path d="M117,202 H142 M117,226 H142 M117,250 H142 M221,202 H246 M221,226 H246 M221,250 H246"/></g>
<g fill="#005ab5"><polygon points="142,198 149,202 142,206"/><polygon points="142,222 149,226 142,230"/><polygon points="142,246 149,250 142,254"/><polygon points="246,198 253,202 246,206"/><polygon points="246,222 253,226 246,230"/><polygon points="246,246 253,250 246,254"/></g>
<g font-family="ui-monospace, SFMono-Regular, Menlo, monospace" fill="#1b202b"><text x="258" y="206">e82e0acd5e55d2c2</text><text x="258" y="230">2cc51d2bb2cbf4cd</text><text x="258" y="254">7f69a0e581fe3949</text></g>
<text x="400" y="206">first 8 bytes, sorts 3rd</text>
<text x="400" y="230">first 8 bytes, sorts 1st</text>
<text x="400" y="254">first 8 bytes, sorts 2nd</text>
</svg>
<figcaption>A stateful PRNG is a chain: every value depends on the seed and on $F$, so a library that changes $F$ changes every later value. Our split instead hashes each index on its own, so no library stream is involved ([Kern, 2018](../references.html#ref-kern2018)).</figcaption>
</figure>

## 4. Schematic

Every PRNG has a finite state space of size $M$ (period $\le M$) and a transition map $F$:

<figure class="stf">
<svg viewBox="0 0 600 252" font-size="11.5" fill="#4a5263" role="img" aria-label="The 16 states of the toy LCG F(s) = (5s + 1) mod 16 arranged on a circle. From seed 3 the orbit visits 0, 1, 6, 15, 12, 13, 2, 11, 8, 9, 14, 7, 4, 5, 10 and returns to 3 after 16 steps, so the period equals the 16 states. The first four steps are drawn dark and their outputs 0, 0.0625, 0.375 and 0.9375 are marked on a unit interval.">
<g stroke="#c6cfdb" stroke-width="1.1"><path d="M113.3,41.3 L54,130 L61.3,93.3 L217.9,62.1 L61.3,166.7 L150,226 L113.3,218.7 L82.1,62.1 L186.7,218.7 L246,130 L238.7,166.7 L82.1,197.9 L238.7,93.3" fill="none"/></g>
<g stroke="#a85400" stroke-width="2" fill="none"><path d="M225.5,90.6 Q182.1,81.9 162.0,51.9 M158.0,23.1 Q176.1,-1.6 181.6,20.4 M189.3,54.5 Q202.3,119.6 213.7,176.8 M210.4,186.7 Q165.6,119.6 125.2,59.2"/></g>
<g fill="#a85400"><path d="M157.5,45.2 L165.3,49.6 L158.6,54.1Z M183.5,28.2 L177.7,21.4 L185.4,19.5Z M215.3,184.7 L209.8,177.6 L217.6,176.0Z M120.8,52.5 L128.6,57.0 L121.9,61.4Z"/></g>
<g fill="#fff" stroke="#8a94a6" stroke-width="1.3"><circle cx="150" cy="34" r="12"/><circle cx="186.7" cy="41.3" r="12"/><circle cx="217.9" cy="62.1" r="12"/><circle cx="246" cy="130" r="12"/><circle cx="238.7" cy="166.7" r="12"/><circle cx="217.9" cy="197.9" r="12"/><circle cx="186.7" cy="218.7" r="12"/><circle cx="150" cy="226" r="12"/><circle cx="113.3" cy="218.7" r="12"/><circle cx="82.1" cy="197.9" r="12"/><circle cx="61.3" cy="166.7" r="12"/><circle cx="54" cy="130" r="12"/><circle cx="61.3" cy="93.3" r="12"/><circle cx="82.1" cy="62.1" r="12"/><circle cx="113.3" cy="41.3" r="12"/></g>
<circle cx="238.7" cy="93.3" r="12" fill="#a85400" stroke="#a85400"/>
<g stroke="#a85400" stroke-width="1.8" fill="none"><circle cx="150" cy="34" r="12"/><circle cx="186.7" cy="41.3" r="12"/><circle cx="217.9" cy="197.9" r="12"/><circle cx="113.3" cy="41.3" r="12"/></g>
<g text-anchor="middle" font-size="11.5" fill="#1b202b"><text x="150" y="38">0</text><text x="186.7" y="45.3">1</text><text x="217.9" y="66.1">2</text><text x="246" y="134">4</text><text x="238.7" y="170.7">5</text><text x="217.9" y="201.9">6</text><text x="186.7" y="222.7">7</text><text x="150" y="230">8</text><text x="113.3" y="222.7">9</text><text x="82.1" y="201.9">10</text><text x="61.3" y="170.7">11</text><text x="54" y="134">12</text><text x="61.3" y="97.3">13</text><text x="82.1" y="66.1">14</text><text x="113.3" y="45.3">15</text></g>
<text x="238.7" y="97.3" text-anchor="middle" font-weight="700" fill="#fff">3</text>
<text x="262" y="90" fill="#a85400" font-weight="700">seed</text>
<g font-size="11" font-weight="700" fill="#fff"><circle cx="209.1" cy="86.3" r="7.5" fill="#a85400"/><circle cx="173.0" cy="10.1" r="7.5" fill="#a85400"/><circle cx="199.5" cy="105.3" r="7.5" fill="#a85400"/><circle cx="183.1" cy="145.7" r="7.5" fill="#a85400"/></g>
<g font-size="11" font-weight="700" fill="#fff" text-anchor="middle"><text x="209.1" y="90.3">1</text><text x="173.0" y="14.1">2</text><text x="199.5" y="109.3">3</text><text x="183.1" y="149.7">4</text></g>
<text x="300" y="40" font-size="13" fill="#1b202b"><tspan class="m">F</tspan>(<tspan class="m">s</tspan>) = (5<tspan class="m">s</tspan> + 1) mod 16</text>
<text x="300" y="62" font-size="13" fill="#1b202b"><tspan class="m">G</tspan>(<tspan class="m">s</tspan>) = <tspan class="m">s</tspan> / 16, an output in [0, 1)</text>
<line x1="316" y1="128" x2="572" y2="128" stroke="#8a94a6"/>
<path d="M316,128 v5 M380,128 v5 M444,128 v5 M508,128 v5 M572,128 v5" stroke="#8a94a6"/>
<g text-anchor="middle"><text x="316" y="146">0</text><text x="380" y="146">0.25</text><text x="444" y="146">0.5</text><text x="508" y="146">0.75</text><text x="572" y="146">1</text></g>
<g fill="#a85400"><circle cx="316" cy="128" r="4.5"/><circle cx="332" cy="128" r="4.5"/><circle cx="412" cy="128" r="4.5"/><circle cx="556" cy="128" r="4.5"/></g>
<g font-size="11" font-weight="700" fill="#fff"><circle cx="316" cy="108" r="7.5" fill="#a85400"/><circle cx="334" cy="108" r="7.5" fill="#a85400"/><circle cx="412" cy="108" r="7.5" fill="#a85400"/><circle cx="556" cy="108" r="7.5" fill="#a85400"/></g>
<g font-size="11" font-weight="700" fill="#fff" text-anchor="middle"><text x="316" y="112">1</text><text x="334" y="112">2</text><text x="412" y="112">3</text><text x="556" y="112">4</text></g>
<text x="316" y="92" fill="#1b202b">outputs of steps 1–4</text>
<text x="300" y="186" fill="#1b202b">From seed 3 the orbit visits all 16 states once,</text>
<text x="300" y="203" fill="#1b202b">then returns to 3: period 16 = <tspan class="m">M</tspan>, the size of</text>
<text x="300" y="220" fill="#1b202b">the state space. After that the stream repeats.</text>
</svg>
<figcaption>The toy LCG from Section 7 as a map on its 16 states. Each arrow is one application of $F$; the dark arrows are the four hand-computed steps from seed $s_0 = 3$, and the grey chords finish the cycle back to $3$.</figcaption>
</figure>

## 5. Formal definition (classic LCG toy example)

The simplest PRNG is a **Linear Congruential Generator (LCG)**:
$$s_{t+1} = (a\,s_t + c) \bmod m, \qquad u_{t+1} = \frac{s_{t+1}}{m} \in [0, 1),$$
where $m > 0$ is the modulus, $a$ the multiplier, $c$ the increment, and $s_0 \in \{0, \dots, m - 1\}$ the **seed**. Modern generators (such as NumPy's PCG64) use bitwise permutation functions on 128-bit states to pass strict statistical randomness tests, while still remaining $100\%$ deterministic given $s_0$.

## 6. Why reproducibility in deep learning requires three separate controls

1. **Data split determinism (frozen across machines):** Solved by SHA-256 ordering + asserted split SHA-256 digests (`artifacts/split.json`).
2. **Python / NumPy / TensorFlow training RNGs:** `keras.utils.set_random_seed(seed)` seeds Python's `random`, NumPy's legacy RNG, and TensorFlow's RNG in one call.
3. **GPU reduction order:** Parallel GPU floating-point addition $(a + b) + c$ vs $a + (b + c)$ can differ in the last bit unless deterministic ops (`tf.config.experimental.enable_op_determinism()`) are enabled.

## 7. Worked example (toy LCG by hand)

Let $a = 5, c = 1, m = 16$, seed $s_0 = 3$ (illustrative):
- $s_1 = (5 \cdot 3 + 1) \bmod 16 = 16 \bmod 16 = 0 \implies u_1 = 0.0000$.
- $s_2 = (5 \cdot 0 + 1) \bmod 16 = 1 \implies u_2 = 0.0625$.
- $s_3 = (5 \cdot 1 + 1) \bmod 16 = 6 \implies u_3 = 0.3750$.
- $s_4 = (5 \cdot 6 + 1) \bmod 16 = 15 \implies u_4 = 0.9375$.

Notice how completely predictable the sequence is once $s_0 = 3$ is known — yet changing $a$ or $m$ (analogous to a NumPy stream upgrade under [NEP 19](../references.html#ref-kern2018)) changes the sequence (generally)!

## 8. Runnable Python code

<p class="code-what"><strong>What this code shows:</strong> the toy linear congruential generator from the worked example, producing the same four states every time from seed 3.</p>

```python
import numpy as np

# Toy LCG matching hand calculation above
s, seq = 3, []
for _ in range(4):
    s = (5 * s + 1) % 16
    seq.append(s)
print("LCG states:", seq, "uniform:", [v / 16 for v in seq])
# LCG states: [0, 1, 6, 15] uniform: [0.0, 0.0625, 0.375, 0.9375]
```

## 9. Common misconceptions

- **"Passing `random_state=42` to `sklearn.train_test_split` guarantees the same split forever."** An integer `random_state` uses NumPy's legacy `RandomState` (whose stream [NEP 19](../references.html#ref-kern2018) freezes), but the resulting split still depends on `sklearn`'s internal splitting implementation, which can change across `sklearn` releases. Our SHA-256 split removes library dependence completely.
- **"Deterministic runs guarantee identical accuracy on the grader's hardware."** Even with fixed seeds, different GPU architectures or CPU vs GPU execution can differ slightly in floating-point rounding — which is why the spec checks comparable performance and why we log hardware and package versions.

## 10. Exercises

<details>
<summary>Exercise 1: Compute $s_5$ in the toy LCG ($a = 5, c = 1, m = 16$) from $s_4 = 15$.</summary>

$s_5 = (5 \times 15 + 1) \bmod 16 = 76 \bmod 16 = 12$ ($u_5 = 0.75$).

</details>

<details>
<summary>Exercise 2: Why is `notebooks/02_split.ipynb`'s Cell 1 prototype timed at only $0.58\text{ s}$ even though it hashes $30{,}000$ strings?</summary>

SHA-256 in Python's C-backed `hashlib` processes short 10-byte strings (`"3007:29999"`) in microseconds, so hashing $30{,}000$ indices takes $\approx 0.05\text{ s}$ ($< 10\%$ of the $0.58\text{ s}$; almost all of the $0.58\text{ s}$ is computing `line_ratio` on $30{,}000$ images).

</details>

## 11. Sources

[Kern (2018, NEP 19)](../references.html#ref-kern2018) · [Bouthillier et al. (2021)](../references.html#ref-bouthillier2021) · [Picard (2021)](../references.html#ref-picard2021).
