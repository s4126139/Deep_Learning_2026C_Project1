---
title: Pseudo-Random Numbers & Reproducibility
topic: data
step_link: step-2.html
step_label: Step 2
one_line: How deterministic PRNGs generate apparent randomness from a seed, why NumPy NEP 19 allows streams to evolve, and why our split uses SHA-256 instead.
prereqs: seed-variance
---

## 1. Why it matters here

Cell 1 of our submission notebook (`s4126139_project1_reduced_notebook.ipynb`) must recreate our exact 70/15/15 split on the grader's computer, which may run a different NumPy version. Because NumPy's [NEP 19 (Kern, 2018)](../references.html#ref-kern2018) explicitly allows `np.random.default_rng()` streams to change across releases, [Step 2](../step-2.html) uses [SHA-256](sha256-hashing.html) for splitting and reserves `keras.utils.set_random_seed(seed)` for training runs.

## 2. Prerequisites

[Seed & Seed Variance](seed-variance.html).

## 3. Concrete example

A computer cannot flip a physical coin. Instead, a **Pseudo-Random Number Generator (PRNG)** keeps a hidden internal integer state $s_t$ and advances it deterministically with an arithmetic recurrence $s_{t+1} = F(s_t)$. Give it the same starting seed $s_0$ and the exact same library version, and it outputs the exact same sequence every time — change the algorithm (e.g., upgrading NumPy's `Generator` stream), and the entire sequence diverges!

<figure>
<svg viewBox="0 0 600 130" role="img" aria-label="State machine diagram of a PRNG advancing s0 to s1 to s2 deterministically, compared with stateless SHA-256 hashing of each index">
  <rect x="10" y="12" width="580" height="48" rx="7" fill="#fff6eb" stroke="#a85400"/>
  <text x="24" y="33" font-weight="700" font-size="12" fill="#a85400">Stateful PRNG (e.g. default_rng):  seed s₀ → s₁ → s₂ → s₃ → …</text>
  <text x="24" y="51" font-size="11" fill="#4a5263">Fast for training batches, but NEP 19 (Kern, 2018) allows stream changes across NumPy versions.</text>

  <rect x="10" y="72" width="580" height="48" rx="7" fill="#eef5fc" stroke="#005ab5"/>
  <text x="24" y="93" font-weight="700" font-size="12" fill="#005ab5">Stateless cryptographic hash (our split):  key(i) = SHA-256("3007:" + i)[:8]</text>
  <text x="24" y="111" font-size="11" fill="#1b202b">Each index hashes independently; bit-identical across every Python and NumPy version.</text>
</svg>
<figcaption>Stateful PRNGs fit training loops; stateless SHA-256 guarantees permanent cross-version splits.</figcaption>
</figure>

## 4. Schematic

Every PRNG has a finite state space of size $M$ (period $\le M$) and a transition map $F$:

<figure>
<svg viewBox="0 0 580 90" role="img" aria-label="Schematic: Seed initializes state s_0, transition F updates state s_t to s_{t+1}, output function G emits u_t in [0, 1)">
  <rect x="12" y="18" width="120" height="54" rx="7" fill="#f0f2f5" stroke="#4a5568"/>
  <text x="72" y="49" text-anchor="middle" font-weight="700" font-size="12">Seed s₀</text>
  <line x1="132" y1="45" x2="174" y2="45" stroke="#4a5263" stroke-width="1.8"/>
  <rect x="178" y="18" width="182" height="54" rx="7" fill="#eef5fc" stroke="#005ab5"/>
  <text x="269" y="41" text-anchor="middle" font-weight="700" font-size="12" fill="#005ab5">State transition</text>
  <text x="269" y="60" text-anchor="middle" font-size="11">sₜ₊₁ = F(sₜ)</text>
  <line x1="360" y1="45" x2="402" y2="45" stroke="#1e6b43" stroke-width="1.8"/>
  <rect x="406" y="18" width="162" height="54" rx="7" fill="#eef7f1" stroke="#1e6b43"/>
  <text x="487" y="41" text-anchor="middle" font-weight="700" font-size="12" fill="#1e6b43">Output uₜ ∈ [0, 1)</text>
  <text x="487" y="60" text-anchor="middle" font-size="11">uₜ = G(sₜ)</text>
</svg>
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
