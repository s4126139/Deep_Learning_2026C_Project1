/* COSC3007 Project 1 — Multi-Page Study Site Interactive Engine
   Pure vanilla JS; zero external libraries; works cleanly on file:// URLs.
*/
(function () {
  "use strict";

  /* =====================================================================
     1. EMBEDDED PROJECT DATA (sourced from repo files for file:// support)
     ===================================================================== */

  // Source: notebooks/01_eda.ipynb (Cell 19) and report/report.ipynb (Section 2.2)
  const CLASS_MEDIANS = [
    { cls: "e", median: 98.0,  group: "Near-vertical", inMirror: 7.0 },
    { cls: "c", median: 100.9, group: "Near-vertical", inMirror: 4.1 },
    { cls: "b", median: 112.6, group: "Intermediate",  inMirror: 4.7 },
    { cls: "g", median: 125.1, group: "Intermediate",  inMirror: 2.7 },
    { cls: "h", median: 130.6, group: "Diagonal",      inMirror: 4.6 },
    { cls: "k", median: 135.1, group: "Diagonal",      inMirror: 2.6 },
    { cls: "f", median: 135.8, group: "Diagonal",      inMirror: 1.4 },
    { cls: "a", median: 140.4, group: "Diagonal",      inMirror: 3.6 },
    { cls: "d", median: 141.8, group: "Diagonal",      inMirror: 4.2 }
  ];

  // Source: artifacts/split.json -> counts.strata (exact 18 class x flag strata)
  const SPLIT_STRATA = {
    a_flag0: { total: 3025, train: 2117, val: 454, test: 454 },
    a_flag1: { total: 309,  train: 217,  val: 46,  test: 46  },
    b_flag0: { total: 3052, train: 2136, val: 458, test: 458 },
    b_flag1: { total: 314,  train: 220,  val: 47,  test: 47  },
    c_flag0: { total: 3114, train: 2180, val: 467, test: 467 },
    c_flag1: { total: 332,  train: 232,  val: 50,  test: 50  },
    d_flag0: { total: 2939, train: 2057, val: 441, test: 441 },
    d_flag1: { total: 370,  train: 258,  val: 56,  test: 56  },
    e_flag0: { total: 2770, train: 1938, val: 416, test: 416 },
    e_flag1: { total: 296,  train: 208,  val: 44,  test: 44  },
    f_flag0: { total: 2990, train: 2092, val: 449, test: 449 },
    f_flag1: { total: 341,  train: 239,  val: 51,  test: 51  },
    g_flag0: { total: 3087, train: 2161, val: 463, test: 463 },
    g_flag1: { total: 405,  train: 283,  val: 61,  test: 61  },
    h_flag0: { total: 2977, train: 2083, val: 447, test: 447 },
    h_flag1: { total: 316,  train: 222,  val: 47,  test: 47  },
    k_flag0: { total: 3046, train: 2132, val: 457, test: 457 },
    k_flag1: { total: 317,  train: 221,  val: 48,  test: 48  }
  };

  // Source: artifacts/split.json -> thresholds (derived on train only, n = 20,996)
  const TAU_THRESHOLDS = {
    chance: 0.1112371747518447,
    anchor: 0.7148028195846828,
    transition_low: 2.1633110901703367,
    tau: 2.759491471890194,
    bins: [
      { bin: 0,  lower: 1.2769, upper: 1.5004, n: 1050, rate: 0.6952, ci_low: 0.6667, ci_high: 0.7223, chi2: 931.7,  chance_in: false },
      { bin: 1,  lower: 1.5004, upper: 1.5509, n: 1050, rate: 0.7019, ci_low: 0.6735, ci_high: 0.7288, chi2: 679.8,  chance_in: false },
      { bin: 2,  lower: 1.5509, upper: 1.5867, n: 1050, rate: 0.6981, ci_low: 0.6696, ci_high: 0.7251, chi2: 494.5,  chance_in: false },
      { bin: 3,  lower: 1.5867, upper: 1.6165, n: 1050, rate: 0.7152, ci_low: 0.6872, ci_high: 0.7417, chi2: 362.2,  chance_in: false },
      { bin: 4,  lower: 1.6165, upper: 1.6462, n: 1049, rate: 0.7369, ci_low: 0.7094, ci_high: 0.7626, chi2: 307.7,  chance_in: false },
      { bin: 5,  lower: 1.6462, upper: 1.6749, n: 1050, rate: 0.7162, ci_low: 0.6882, ci_high: 0.7426, chi2: 229.4,  chance_in: false },
      { bin: 6,  lower: 1.6749, upper: 1.7026, n: 1050, rate: 0.7152, ci_low: 0.6872, ci_high: 0.7417, chi2: 169.0,  chance_in: false },
      { bin: 7,  lower: 1.7026, upper: 1.7308, n: 1050, rate: 0.7362, ci_low: 0.7087, ci_high: 0.7620, chi2: 127.7,  chance_in: false },
      { bin: 8,  lower: 1.7308, upper: 1.7595, n: 1049, rate: 0.7235, ci_low: 0.6957, ci_high: 0.7498, chi2: 153.9,  chance_in: false },
      { bin: 9,  lower: 1.7595, upper: 1.7897, n: 1050, rate: 0.7095, ci_low: 0.6813, ci_high: 0.7362, chi2: 113.1,  chance_in: false },
      { bin: 10, lower: 1.7897, upper: 1.8209, n: 1050, rate: 0.7067, ci_low: 0.6784, ci_high: 0.7334, chi2: 121.2,  chance_in: false },
      { bin: 11, lower: 1.8209, upper: 1.8564, n: 1050, rate: 0.7352, ci_low: 0.7077, ci_high: 0.7610, chi2: 134.3,  chance_in: false },
      { bin: 12, lower: 1.8564, upper: 1.8936, n: 1049, rate: 0.6911, ci_low: 0.6625, ci_high: 0.7184, chi2: 166.7,  chance_in: false },
      { bin: 13, lower: 1.8936, upper: 1.9389, n: 1050, rate: 0.6943, ci_low: 0.6658, ci_high: 0.7214, chi2: 279.5,  chance_in: false },
      { bin: 14, lower: 1.9389, upper: 1.9941, n: 1050, rate: 0.7019, ci_low: 0.6735, ci_high: 0.7288, chi2: 434.4,  chance_in: false },
      { bin: 15, lower: 1.9941, upper: 2.0628, n: 1050, rate: 0.7390, ci_low: 0.7116, ci_high: 0.7647, chi2: 893.6,  chance_in: false },
      { bin: 16, lower: 2.0628, upper: 2.1633, n: 1049, rate: 0.7493, ci_low: 0.7222, ci_high: 0.7746, chi2: 1542.0, chance_in: false },
      { bin: 17, lower: 2.1633, upper: 2.3989, n: 1050, rate: 0.6352, ci_low: 0.6057, ci_high: 0.6638, chi2: 1528.4, chance_in: false },
      { bin: 18, lower: 2.3989, upper: 2.7595, n: 1050, rate: 0.1895, ci_low: 0.1670, ci_high: 0.2143, chi2: 43.1,   chance_in: false },
      { bin: 19, lower: 2.7595, upper: 4.4728, n: 1050, rate: 0.1210, ci_low: 0.1026, ci_high: 0.1421, chi2: 5.8,    chance_in: true  }
    ]
  };

  // One-line definitions for hover/focus/tap tooltips (all 23 Batch-1 concepts + Batch-2 keys)
  const GLOSSARY_SHORT = {
    "probability-random-variables": ["Probability & random variables", "Formal rules for Bernoulli trials, binomial counts, expectation E[X], and variance Var(X)."],
    "vectors-dot-product-cosine": ["Vectors, dot product, norms & cosine", "Treating images as vectors: dot product measures alignment, L2 norm measures length, cosine ignores scale."],
    "matrices-covariance-svd": ["Matrices, covariance, eigen & SVD", "How covariance captures paired spread and eigen-decomposition / SVD find orthogonal principal directions."],
    "hypothesis-tests-p-values": ["Hypothesis tests & p-values", "Testing a null hypothesis H0 by measuring how surprising the observed data would be if H0 were true."],
    "standard-error-ci": ["Standard error & 95% CI", "Sampling wobble of an accuracy score: SE = sqrt(p(1-p)/n), 95% CI half-width ≈ ±1.96 SE."],
    "wilson-interval": ["Wilson confidence interval", "An accurate error bar for proportions that stays inside [0%, 100%] even near 0 or 1."],
    "chi-squared-test": ["Chi-squared (χ²) test", "Measures whether observed category counts match expected shares; small χ² fits chance."],
    "mcnemar-test": ["McNemar's test", "Exact two-sided paired test comparing two models on the same images using only disagreements (b and c)."],
    "eta-squared": ["Eta-squared (η²)", "Share (0 to 1) of a summary statistic's total variance explained by the class label."],
    "correlation-nearest-neighbour": ["Correlation & 1-NN", "Pearson r measures pixel pattern similarity (-1 to +1); 1-NN finds the single closest other image."],
    "seed-variance": ["Seed & seed variance", "Random initialisation/batch order shifts CNN accuracy (Picard found a 1.82 pp range on CIFAR-10)."],
    "train-val-test-generalisation": ["Train / validation / test sets", "Three non-overlapping slices: train learns weights, validation guides choices, test gives one final unbiased score."],
    "data-leakage": ["Data leakage", "Information from validation or test images sneaking into training or preprocessing decisions."],
    "stratified-sampling": ["Stratified sampling", "Splitting within strata (18 class × flag groups) to remove random composition drift across splits."],
    "prng-reproducibility": ["Pseudo-random numbers & reproducibility", "Why PRNG streams can change across NumPy versions (NEP 19) and how we control training seeds."],
    "sha256-hashing": ["SHA-256 & cryptographic hashing", "A deterministic 64-hex fingerprint whose bits scramble uniformly and never drift across libraries."],
    "fourier-transform": ["Fourier transform (1-D & 2-D DFT)", "Decomposes a signal or 32×32 image into frequencies; real inputs enforce conjugate symmetry (514 independent pixels)."],
    "pca": ["Principal Component Analysis (PCA)", "Finds orthogonal axes capturing maximum variance; our 32×32 spectra need 377 components for 95%."],
    "tsne": ["t-SNE", "Non-linear 2-D embedding preserving local neighbourhoods; exposed our detached 10% streak island."],
    "label-noise": ["Label noise (closed vs open-set)", "Closed-set = wrong class from valid set; open-set = alien image belonging to no valid class."],
    "accuracy-macro-f1": ["Accuracy vs macro-F1", "Accuracy votes per image; macro-F1 averages each class's F1 score equally from the confusion matrix."],
    "params-flops-latency": ["Params, FLOPs, latency & throughput", "Four distinct compute metrics that can disagree (Dehghani et al., 2022), plus exact Conv2D FLOPs."],
    "pareto-front": ["Pareto front & dominance", "Models where no other model beats you on accuracy, parameter count, AND speed simultaneously."],
    // Backwards-compatible keys used on step-0..7 pages
    "concept-splits": ["Train / validation / test sets", "Three non-overlapping slices: train learns weights, validation guides choices, test gives one final unbiased score."],
    "concept-leakage": ["Data leakage", "Information from validation or test images sneaking into training or preprocessing decisions."],
    "concept-overfitting": ["Overfitting & underfitting", "Underfitting = too simple to learn; overfitting = memorising training quirks so validation gets worse."],
    "concept-early-stopping": ["Early stopping", "Stopping training once validation stops improving and restoring the best epoch's weights."],
    "concept-cnn": ["Convolutional neural network (CNN)", "Sliding local pattern filters (conv) and spatial shrinkers (pooling) that share weights across an image."],
    "concept-normalisation": ["Normalisation", "Rescaling pixels using training mean and std so inputs centre near 0 with spread ~1."],
    "concept-augmentation": ["Data augmentation", "Label-preserving tweaks to training copies (e.g., tiny rotations) to reduce overfitting."],
    "concept-fourier": ["Fourier spectrum", "A 2-D equaliser chart showing the strength of every stripe width (distance from centre) and direction."],
    "concept-corr-nn": ["Correlation & 1-NN", "Pearson r measures pixel pattern similarity (-1 to +1); 1-NN finds the single closest other image."],
    "concept-pca-tsne": ["PCA & t-SNE", "PCA finds main variance axes; t-SNE flattens high-D points into 2-D so neighbours stay near each other."],
    "concept-eta2": ["Eta-squared (η²)", "Share (0 to 1) of a summary statistic's variance explained by the class label."],
    "concept-chi2": ["Chi-squared (χ²) test", "Measures whether observed category counts match expected shares; small χ² fits chance."],
    "concept-wilson": ["Wilson confidence interval", "An accurate error bar for proportions that stays inside [0%, 100%] even near 0 or 1."],
    "concept-se-ci": ["Standard error & 95% CI", "Sampling wobble of an accuracy score: SE = sqrt(p(1-p)/n), 95% CI half-width ≈ ±1.96 SE."],
    "concept-mcnemar": ["McNemar's test", "Exact two-sided paired test comparing two models on the same images using only disagreements (b and c)."],
    "concept-seed": ["Seed & seed variance", "Random initialisation/batch order shifts CNN accuracy (Picard found a 1.82 pp range on CIFAR-10)."],
    "concept-sha256": ["SHA-256 hashing", "A deterministic 64-hex fingerprint whose outputs never drift across Python or NumPy versions."],
    "concept-label-noise": ["Label noise (closed vs open-set)", "Closed-set = wrong class from the valid set; open-set = alien image belonging to no valid class."],
    "concept-label-smoothing": ["Label smoothing", "Softening hard 1/0 targets (e.g., ε = 0.1) so noisy labels yank weights less violently."],
    "concept-acc-f1": ["Accuracy vs macro-F1", "Accuracy votes per image; macro-F1 averages each class's F1 score equally."],
    "concept-compute": ["Params, FLOPs, latency, throughput", "Params = model size; FLOPs = math ops; latency = batch-1 time; throughput = batch speed (ms/img)."],
    "concept-pareto": ["Pareto front", "Models where no other model beats you on accuracy, parameter count, AND speed at the same time."]
  };

  /* =====================================================================
     2. PURE-JS SHA-256 + CRYPTO.SUBTLE WRAPPER
     ===================================================================== */
  const SHA256_K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ]);

  function sha256FallbackHex(asciiStr) {
    const bytes = new TextEncoder().encode(asciiStr);
    const bitLen = bytes.length * 8;
    const totalLen = Math.ceil((bytes.length + 9) / 64) * 64;
    const msg = new Uint8Array(totalLen);
    msg.set(bytes);
    msg[bytes.length] = 0x80;
    const view = new DataView(msg.buffer);
    view.setUint32(totalLen - 8, Math.floor(bitLen / 0x100000000), false);
    view.setUint32(totalLen - 4, bitLen >>> 0, false);

    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    const w = new Uint32Array(64);
    const ror = (x, n) => (x >>> n) | (x << (32 - n));

    for (let off = 0; off < totalLen; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const s0 = ror(w[i - 15], 7) ^ ror(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = ror(w[i - 2], 17) ^ ror(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i++) {
        const S1 = ror(e, 6) ^ ror(e, 11) ^ ror(e, 25);
        const ch = (e & f) ^ ((~e) & g);
        const t1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
        const S0 = ror(a, 2) ^ ror(a, 13) ^ ror(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }
    return [h0, h1, h2, h3, h4, h5, h6, h7]
      .map(v => v.toString(16).padStart(8, "0"))
      .join("");
  }

  async function sha256Hex(str) {
    if (window.isSecureContext && window.crypto && window.crypto.subtle) {
      const buf = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
      return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, "0")).join("");
    }
    return sha256FallbackHex(str);
  }

  /* =====================================================================
     3. EXACT TWO-SIDED MCNEMAR BINOMIAL P-VALUE (LOG-FACTORIALS)
     ===================================================================== */
  const LOG_FACT_CACHE = [0];
  function logFact(n) {
    for (let i = LOG_FACT_CACHE.length; i <= n; i++) {
      LOG_FACT_CACHE[i] = LOG_FACT_CACHE[i - 1] + Math.log(i);
    }
    return LOG_FACT_CACHE[n];
  }
  function mcnemarExactP(b, c) {
    const n = b + c;
    if (n === 0) return 1.0;
    const k = Math.min(b, c);
    const nLn2 = n * Math.LN2;
    let tail = 0;
    for (let i = 0; i <= k; i++) {
      tail += Math.exp(logFact(n) - logFact(i) - logFact(n - i) - nLn2);
    }
    return Math.min(1.0, 2 * tail);
  }

  /* =====================================================================
     4. GLOSSARY TOOLTIPS (hover, focus, mobile tap)
     ===================================================================== */
  function initGlossaryTooltips() {
    const links = document.querySelectorAll("a.term[data-term]");
    if (!links.length) return;

    let pop = null;
    let activeLink = null;

    function closePop() {
      if (pop) { pop.remove(); pop = null; }
      if (activeLink) { activeLink.removeAttribute("aria-describedby"); activeLink = null; }
    }

    function openPop(link) {
      const key = link.dataset.term;
      const entry = GLOSSARY_SHORT[key];
      if (!entry) return;
      closePop();
      pop = document.createElement("div");
      pop.className = "term-popover";
      pop.id = "active-term-tooltip";
      pop.setAttribute("role", "tooltip");
      pop.innerHTML =
        "<b>" + entry[0] + "</b>" +
        "<div>" + entry[1] + "</div>" +
        '<a href="' + link.getAttribute("href") + '">Open concept page →</a>';
      document.body.appendChild(pop);
      activeLink = link;
      link.setAttribute("aria-describedby", pop.id);

      const rect = link.getBoundingClientRect();
      const pr = pop.getBoundingClientRect();
      let top = rect.bottom + 8;
      if (top + pr.height > window.innerHeight - 10) top = rect.top - pr.height - 8;
      top = Math.max(8, top);
      let left = rect.left;
      if (left + pr.width > window.innerWidth - 10) left = window.innerWidth - pr.width - 10;
      left = Math.max(8, left);
      pop.style.top = top + "px";
      pop.style.left = left + "px";
    }

    let hoverTimer = null;
    links.forEach(link => {
      link.addEventListener("mouseenter", () => {
        clearTimeout(hoverTimer);
        openPop(link);
      });
      link.addEventListener("mouseleave", () => {
        hoverTimer = setTimeout(() => {
          if (pop && !pop.matches(":hover")) closePop();
        }, 160);
      });
      link.addEventListener("focus", () => openPop(link));
      link.addEventListener("blur", () => {
        setTimeout(() => {
          if (pop && !pop.contains(document.activeElement)) closePop();
        }, 120);
      });
      link.addEventListener("click", (e) => {
        if (window.matchMedia("(hover: none)").matches && activeLink !== link) {
          e.preventDefault();
          openPop(link);
        }
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closePop();
    });
    document.addEventListener("click", (e) => {
      if (pop && !pop.contains(e.target) && e.target !== activeLink) closePop();
    });
    window.addEventListener("scroll", closePop, { passive: true });
  }

  /* =====================================================================
     5. INTERACTIVE QUIZZES (instant feedback + reset)
     ===================================================================== */
  function initQuizzes() {
    document.querySelectorAll(".quiz-group").forEach(group => {
      const items = group.querySelectorAll(".quiz-item");
      items.forEach(item => {
        const opts = item.querySelectorAll(".quiz-opt");
        const fb = item.querySelector(".quiz-feedback");
        const explain = item.dataset.explain || "";
        opts.forEach(btn => {
          btn.addEventListener("click", () => {
            opts.forEach(o => {
              o.classList.remove("is-correct", "is-wrong");
              o.setAttribute("aria-pressed", "false");
            });
            const isCorrect = btn.dataset.correct === "true";
            btn.classList.add(isCorrect ? "is-correct" : "is-wrong");
            btn.setAttribute("aria-pressed", "true");
            if (!isCorrect) {
              opts.forEach(o => { if (o.dataset.correct === "true") o.classList.add("is-correct"); });
            }
            fb.className = "quiz-feedback show " + (isCorrect ? "ok" : "bad");
            fb.innerHTML = (isCorrect ? "<b>Correct.</b> " : "<b>Not quite.</b> ") + explain;
          });
        });
      });
      const resetBtn = group.querySelector(".quiz-reset");
      if (resetBtn) {
        resetBtn.addEventListener("click", () => {
          items.forEach(item => {
            item.querySelectorAll(".quiz-opt").forEach(o => {
              o.classList.remove("is-correct", "is-wrong");
              o.setAttribute("aria-pressed", "false");
            });
            const fb = item.querySelector(".quiz-feedback");
            if (fb) { fb.className = "quiz-feedback"; fb.innerHTML = ""; }
          });
        });
      }
    });
  }

  /* =====================================================================
     6. CONCEPT MAP LIVE SEARCH (concepts.html)
     ===================================================================== */
  function initConceptSearch() {
    const input = document.getElementById("concept-search");
    if (!input) return;
    const cards = Array.from(document.querySelectorAll("a.concept-card"));
    const status = document.getElementById("concept-count");
    const resetBtn = document.getElementById("concept-clear");

    function applyFilter() {
      const q = input.value.trim().toLowerCase();
      let shown = 0;
      cards.forEach(c => {
        const hay = (c.dataset.search || c.textContent).toLowerCase();
        const match = !q || hay.includes(q);
        c.classList.toggle("hidden", !match);
        if (match) shown++;
      });
      if (status) status.textContent = "Showing " + shown + " of " + cards.length + " concepts";
    }
    input.addEventListener("input", applyFilter);
    if (resetBtn) {
      resetBtn.addEventListener("click", () => { input.value = ""; applyFilter(); input.focus(); });
    }
    applyFilter();
  }

  /* =====================================================================
     7. WIDGET 1 (STEP 0): CLICKABLE REPORT & AGENT PIPELINE
     ===================================================================== */
  function initPipelineWidget(root) {
    const STAGES = {
      "rep-nb": {
        title: "1. report/report.ipynb (Notebook source)",
        who: "Drafted by Neon (Antigravity); reviewed by omp",
        detail: "Holds Markdown explanations, APA citations (\\textcite / \\parencite), and compact runnable Python cells that recompute key numbers and figures from the dataset or saved artifacts.",
        check: "Must execute top-to-bottom on a fresh dl-project1 kernel with zero errors."
      },
      "rep-py": {
        title: "2. report/build_overleaf.py (nbconvert + pandoc 3.9)",
        who: "Automated build script in the repository",
        detail: "Converts report/report.ipynb into LaTeX via nbconvert + pandoc, strips noisy TensorFlow stderr logs, injects our RMIT cover, STIX Two fonts, and references.bib, and writes the build bundle.",
        check: "Matches report/build/COSC3007_Project1_Report/ cleanly with zero manual edits."
      },
      "rep-pdf": {
        title: "3. Local tectonic 0.17.0 + biber 2.17 (Build of record)",
        who: "Compiled locally inside .tools/ (git-ignored)",
        detail: "Compiles main.tex with XeLaTeX into report/build/COSC3007_Project1_Report.pdf. Already took 8.9 s locally at 11 pages (and 14 pages after Step 2), staying well under the 30-page limit.",
        check: "Require 0 errors, 0 Missing character warnings, and 0 Overfull boxes in main.log."
      },
      "rep-ovl": {
        title: "4. Overleaf mirror (COSC3007_Project1_Report)",
        who: "Read-only mirror uploaded for the student",
        detail: "Overleaf's free plan stops compiles after 10 s (since Sept 2025; paid plans allow 240 s), so our full report times out there. We upload changed sources plus the locally compiled PDF so the student can read it comfortably.",
        check: "Never edit files directly inside Overleaf — Git is the single source of truth."
      },
      "wf-plan": {
        title: "Phase 1 · Plan (omp + student)",
        who: "omp researches; student approves item by item",
        detail: "Before any code runs, omp surveys real practice (papers, docs, book chapters), proposes an overall step plan, and discusses every item with the student until approved.",
        check: "No build starts until the student signs off."
      },
      "wf-build": {
        title: "Phase 2 · Build (Neon)",
        who: "Neon (Antigravity build agent)",
        detail: "Receives a self-contained brief via Orca mail, writes notebooks/scripts/artifacts, verifies fresh-kernel reproducibility, commits, pushes, and replies with a summary.",
        check: "Raises any open decision to omp/student instead of silently deciding."
      },
      "wf-review": {
        title: "Phase 3 · Review (omp)",
        who: "omp independently reproduces & audits",
        detail: "Runs independent checks (like reproducing Step 2's SHA-256 splits with separate code), catches subtle issues (like float32 boundary pixels or leaked table rows), and fixes or returns notes.",
        check: "Artifacts and hashes must reproduce byte-for-byte."
      },
      "wf-report": {
        title: "Phase 4 · Report & Explainer (Neon → omp → student)",
        who: "Neon drafts; omp checks; student approves",
        detail: "Neon drafts the step's report section and updates the step's explainer page. omp checks numbers, citations, and PDF logs across review rounds until it passes; then the student closes the step.",
        check: "Report, explainer, and notebooks must agree on every single number."
      }
    };

    const buttons = root.querySelectorAll(".stage-btn");
    const panel = root.querySelector(".pipeline-panel");
    const resetBtn = root.querySelector(".btn-reset");

    function select(id) {
      const s = STAGES[id];
      if (!s) return;
      buttons.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.stage === id)));
      panel.innerHTML =
        "<h4>" + s.title + "</h4>" +
        "<p><b>Owner:</b> " + s.who + "</p>" +
        "<p>" + s.detail + "</p>" +
        "<p><b>Gate check:</b> " + s.check + "</p>";
    }

    buttons.forEach(b => b.addEventListener("click", () => select(b.dataset.stage)));
    if (resetBtn) resetBtn.addEventListener("click", () => select("rep-nb"));
    select("rep-nb");
  }

  /* =====================================================================
     8. SHARED SVG HELPERS (Step 1 widgets and the dft-1d and pca-2d concept widgets)
     ===================================================================== */
  const W3_NS = "http://www.w3.org/2000/svg";
  const W3_REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)");
  function w3El(tag, attrs, parent, text) {
    const node = document.createElementNS(W3_NS, tag);
    if (attrs) Object.keys(attrs).forEach(a => node.setAttribute(a, attrs[a]));
    if (text !== undefined) node.textContent = text;
    if (parent) parent.appendChild(node);
    return node;
  }
  // SVG text with real sub- and superscripts. Each part is a string or [text, kind] with kind
  // "it" (italic maths), "b" (bold vector), "sub", "sup", or "subit" (italic subscript).
  function w3Text(parent, x, y, parts, attrs) {
    const t = w3El("text", Object.assign({ x, y }, attrs || {}), parent);
    (Array.isArray(parts) ? parts : [parts]).forEach(p => {
      if (typeof p === "string") { t.appendChild(document.createTextNode(p)); return; }
      const kind = p[1];
      const a = {};
      if (kind === "sub" || kind === "subit") Object.assign(a, { "baseline-shift": "sub", "font-size": "75%" });
      if (kind === "sup") Object.assign(a, { "baseline-shift": "super", "font-size": "75%" });
      if (kind === "it" || kind === "subit") a.class = "w3-it";
      if (kind === "b") a["font-weight"] = "700";
      w3El("tspan", a, t, p[0]);
    });
    return t;
  }
  // Signed fixed-point number with a true minus sign; tiny rounding noise prints as 0.
  function w3Num(v, d) {
    const s = (Math.abs(v) < 0.5 * Math.pow(10, -d) ? 0 : v).toFixed(d);
    return s.replace("-", "−");
  }
  function w3Point(svg, ev) {
    const pt = svg.createSVGPoint();
    pt.x = ev.clientX; pt.y = ev.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }
  const w3Math = inner => "<math>" + inner + "</math>";

  /* =====================================================================
     8 (cont.). WIDGET 2 (STEP 1): FOURIER WAVE MIXER
     When the reader raises one wave's amplitude, only that wave's mirrored pair of spectrum
     dots brightens, at a distance from the centre equal to its frequency, because the DFT
     measures each frequency separately and a real signal has equal magnitudes at +f and −f.
     ===================================================================== */
  function initFourierMixer(root) {
    const sliders = [1, 2, 3].map(i => root.querySelector('[data-freq="' + i + '"]'));
    const outs = [1, 2, 3].map(i => root.querySelector('[data-val="' + i + '"]'));
    const waveSvg = root.querySelector(".fm-wave");
    const specSvg = root.querySelector(".fm-spec");
    const readout = root.querySelector(".widget-readout");
    const resetBtn = root.querySelector(".btn-reset");
    const presetBtns = Array.from(root.querySelectorAll("[data-preset]"));
    const N = 32;
    const WAVES = [{ f: 1, name: "slow" }, { f: 3, name: "medium" }, { f: 7, name: "fast" }];
    const BASE = ["0.80", "0.45", "0.25"];

    const amps = () => sliders.map(s => parseFloat(s.value));
    const wave = (a, t) => WAVES.reduce((acc, w, i) => acc + a[i] * Math.sin(2 * Math.PI * w.f * t), 0);

    function renderWave(a, samples) {
      waveSvg.textContent = "";
      const L = 62, R = 352, W = R - L;
      w3Text(waveSvg, 8, 17, "Three waves add into one signal", { class: "fm-title" });
      WAVES.forEach((w, i) => {
        const cy = 50 + i * 40;
        w3El("line", { x1: L, x2: R, y1: cy, y2: cy, class: "fm-axis" }, waveSvg);
        w3Text(waveSvg, 8, cy - 2, w.f + "× wave", { class: "fm-lab fm-t" + (i + 1) });
        w3Text(waveSvg, 8, cy + 13, [["a", "it"], " = " + a[i].toFixed(2)], { class: "fm-sub" });
        const pts = [];
        for (let px = 0; px <= W; px += 2) pts.push((L + px) + "," + (cy - a[i] * 15 * Math.sin(2 * Math.PI * w.f * px / W)).toFixed(1));
        w3El("polyline", { points: pts.join(" "), class: "fm-comp fm-s" + (i + 1) }, waveSvg);
        w3El("text", { x: L - 12, y: cy + 25, class: "fm-op" }, waveSvg, i < 2 ? "+" : "=");
      });
      const cy = 206, k = 17;
      w3El("line", { x1: L, x2: R, y1: cy, y2: cy, class: "fm-axis" }, waveSvg);
      w3Text(waveSvg, 8, cy - 2, "sum", { class: "fm-lab" });
      w3Text(waveSvg, 8, cy + 13, "32 samples", { class: "fm-sub" });
      const pts = [];
      for (let px = 0; px <= W; px += 2) pts.push((L + px) + "," + (cy - wave(a, px / W) * k).toFixed(1));
      w3El("polyline", { points: pts.join(" "), class: "fm-sum" }, waveSvg);
      samples.forEach((v, c) => w3El("circle", { cx: (L + c / N * W).toFixed(1), cy: (cy - v * k).toFixed(1), r: 2.2, class: "fm-sample" }, waveSvg));
    }

    function renderSpec(a, samples, mags) {
      specSvg.textContent = "";
      const cx = 180, step = 18, base = 104, H = 62;
      w3Text(specSvg, 8, 17, "Centred spectrum: distance from 0 = frequency", { class: "fm-title" });
      w3El("line", { x1: cx - 8.6 * step, x2: cx + 8.6 * step, y1: base, y2: base, class: "fm-axis-dark" }, specSvg);
      w3El("line", { x1: cx, x2: cx, y1: base - H - 12, y2: base + 4, class: "fm-zero" }, specSvg);
      w3Text(specSvg, cx + 4, base - H - 4, "0 (average)", { class: "fm-sub" });
      for (let f = -8; f <= 8; f++) {
        const x = cx + f * step;
        w3El("line", { x1: x, x2: x, y1: base, y2: base + 4, class: "fm-axis-dark" }, specSvg);
        if (f % 4 === 0) w3Text(specSvg, x, base + 16, w3Num(f, 0), { class: "fm-tick", "text-anchor": "middle" });
      }
      w3Text(specSvg, cx + 8.6 * step, base + 30, "frequency (cycles per 32 pixels)", { class: "fm-sub", "text-anchor": "end" });
      WAVES.forEach((w, i) => {
        const amp = mags[w.f] / (N / 2);
        if (amp < 1e-9) return;
        [-1, 1].forEach(sg => {
          const x = cx + sg * w.f * step, h = amp * H;
          w3El("rect", { x: x - 5, y: base - h, width: 10, height: h, class: "fm-bar fm-f" + (i + 1) }, specSvg);
          w3Text(specSvg, x, base - h - 4, amp.toFixed(2), { class: "fm-val fm-t" + (i + 1), "text-anchor": "middle" });
        });
      });
      // Below: the same signal as one row of a 32 x 32 image, and that image's centred spectrum.
      const ts = 4.5, T = N * ts, ty = 166, ax = 12, bx = 204;
      w3Text(specSvg, ax, ty - 8, "image: each row = the signal", { class: "fm-sub" });
      w3Text(specSvg, bx, ty - 8, "its spectrum (row 16)", { class: "fm-sub" });
      const lo = Math.min(...samples), hi = Math.max(...samples), span = hi - lo;
      samples.forEach((v, c) => {
        const g = span < 1e-9 ? 128 : Math.round(40 + 200 * (v - lo) / span);
        w3El("rect", { x: ax + c * ts, y: ty, width: ts + 0.2, height: T, fill: "rgb(" + g + "," + g + "," + g + ")" }, specSvg);
      });
      w3El("rect", { x: ax, y: ty, width: T, height: T, class: "fm-tile-frame" }, specSvg);
      w3El("rect", { x: bx, y: ty, width: T, height: T, class: "fm-tile-dark" }, specSvg);
      w3El("rect", { x: bx + 16 * ts, y: ty + 16 * ts, width: ts, height: ts, class: "fm-centre-cell" }, specSvg);
      const maxMag = Math.max(1e-12, ...mags);
      for (let k = 0; k < N; k++) {
        if (mags[k] < 1e-9) continue;
        const col = (k + N / 2) % N;                 // fftshift: frequency k sits at column (16 + k) mod 32
        const wi = WAVES.findIndex(w => w.f === Math.min(k, N - k));
        w3El("rect", { x: bx + col * ts, y: ty + 16 * ts, width: ts, height: ts, "fill-opacity": (0.45 + 0.55 * mags[k] / maxMag).toFixed(2), class: "fm-cell fm-f" + (wi + 1) }, specSvg);
      }
    }

    function render() {
      const a = amps();
      outs.forEach((o, i) => { o.textContent = a[i].toFixed(2); });
      const samples = [];
      for (let c = 0; c < N; c++) samples.push(wave(a, c / N));
      const mags = dft1dMag(samples);
      renderWave(a, samples);
      renderSpec(a, samples, mags);
      presetBtns.forEach(b => {
        const on = b.dataset.preset.split(",").every((v, i) => Math.abs(parseFloat(v) - a[i]) < 1e-9);
        b.classList.toggle("active", on);
        b.setAttribute("aria-pressed", String(on));
      });
      const active = WAVES.map((w, i) => ({ w, i, amp: mags[w.f] / (N / 2) })).filter(o => o.amp > 1e-9);
      if (!active.length) {
        readout.innerHTML = "<b>All three amplitudes are 0:</b> the signal is a flat line, so every frequency bar is empty and the 32 × 32 spectrum is dark.";
        return;
      }
      readout.innerHTML = "<b>The DFT of the 32 samples recovers each amplitude:</b> " +
        active.map(o => "<span class='fm-key fm-t" + (o.i + 1) + "'>" + o.w.f + "×</span> <code>" + o.amp.toFixed(2) + "</code> at ±" + o.w.f).join(" · ") +
        ". In the 32 × 32 spectrum each wave lights one mirrored pair on row 16, " + o2pairs(active) +
        ": its distance from the centre <code>(16, 16)</code> is its frequency. Each slider moves only its own pair.";
    }
    const o2pairs = active => active.map(o => "<code>(16, " + (16 - o.w.f) + ")</code> &amp; <code>(16, " + (16 + o.w.f) + ")</code>").join(", ");

    sliders.forEach(s => s.addEventListener("input", render));
    presetBtns.forEach(btn => btn.addEventListener("click", () => {
      btn.dataset.preset.split(",").forEach((v, i) => { sliders[i].value = v; });
      render();
    }));
    if (resetBtn) resetBtn.addEventListener("click", () => { BASE.forEach((v, i) => { sliders[i].value = v; }); render(); });
    render();
  }

  /* =====================================================================
     9. WIDGET 3 (STEP 1): 32 x 32 POINT-SYMMETRY PIXEL PICKER
     When the reader picks a pixel, its partner lands at ((32 − i) mod 32, (32 − j) mod 32)
     because the reflection pivots on the centre of pixel (16, 16) and indices wrap modulo 32;
     a plain 180° turn pivots on (15.5, 15.5) and misses. Sweeping the grid in reading order
     counts each pair once, which is why the count stops at 514.
     ===================================================================== */
  function initSymmetryPicker(root) {
    const svg = root.querySelector(".sp-svg");
    const host = root.querySelector(".sp-grid");
    const rowIn = root.querySelector('[data-coord="row"]');
    const colIn = root.querySelector('[data-coord="col"]');
    const toggleHalf = root.querySelector('[data-toggle="half"]');
    const readout = root.querySelector(".widget-readout");
    const countOut = root.querySelector(".sp-count");
    const playBtn = root.querySelector("[data-sp-play]");
    const resetBtn = root.querySelector(".btn-reset");
    const pickBtns = Array.from(root.querySelectorAll("[data-sp-pick]"));
    const N = 32, C = 10, GX = 30, GY = 24, TOTAL = N * N;
    const BASE = { r: 6, c: 10 };
    const S = { r: BASE.r, c: BASE.c, sweep: -1, playing: false };
    let raf = 0;

    const mirror = i => (N - i) % N;
    const isRep = (i, j) => (i >= 1 && i <= 15) || ((i === 0 || i === 16) && j <= 16);
    const px = j => GX + (j + 0.5) * C, py = i => GY + (i + 0.5) * C;

    // Static layer: 1,024 cells, frame, index labels.
    const cells = [];
    const gCells = w3El("g", null, svg);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      cells.push(w3El("rect", { x: GX + j * C, y: GY + i * C, width: C, height: C, class: "sp-cell" }, gCells));
    }
    w3El("rect", { x: GX, y: GY, width: N * C, height: N * C, class: "sp-frame" }, svg);
    [0, 8, 16, 24, 31].forEach(k => {
      w3Text(svg, px(k), GY - 7, String(k), { class: "sp-idx", "text-anchor": "middle" });
      w3Text(svg, GX - 5, py(k) + 4, String(k), { class: "sp-idx", "text-anchor": "end" });
    });
    const over = w3El("g", null, svg);

    function cellClass(i, j) {
      const idx = i * N + j;
      if (S.sweep >= 0) {
        if (idx >= S.sweep) return "sp-cell";
        return mirror(i) * N + mirror(j) >= idx ? "sp-cell sp-new" : "sp-cell sp-dup";
      }
      return toggleHalf.checked && isRep(i, j) ? "sp-cell sp-ind" : "sp-cell";
    }
    function sweepCount() {
      let n = 0;
      for (let idx = 0; idx < S.sweep; idx++) if (mirror(idx >> 5) * N + mirror(idx & 31) >= idx) n++;
      return n;
    }

    function renderOverlay() {
      over.textContent = "";
      const i = S.r, j = S.c;
      const ti = N - i, tj = N - j;              // reflection through the centre of pixel (16, 16)
      const pi = ti % N, pj = tj % N;            // wrapped back onto the grid
      const wi = 31 - i, wj = 31 - j;            // plain 180° turn about (15.5, 15.5)
      w3El("line", { x1: GX, x2: GX + N * C, y1: py(16), y2: py(16), class: "sp-guide" }, over);
      w3El("line", { x1: px(16), x2: px(16), y1: GY, y2: GY + N * C, class: "sp-guide" }, over);
      w3El("line", { x1: px(j), y1: py(i), x2: px(wj), y2: py(wi), class: "sp-wrong-line" }, over);
      w3El("rect", { x: GX + wj * C + 1, y: GY + wi * C + 1, width: C - 2, height: C - 2, class: "sp-wrong" }, over);
      w3El("line", { x1: px(j), y1: py(i), x2: px(tj), y2: py(ti), class: "sp-exact-line" }, over);
      if (ti !== pi || tj !== pj) {
        w3El("rect", { x: GX + tj * C + 1, y: GY + ti * C + 1, width: C - 2, height: C - 2, class: "sp-ghost" }, over);
        w3El("line", { x1: px(tj), y1: py(ti), x2: px(pj), y2: py(pi), class: "sp-wrap-line" }, over);
      }
      w3El("rect", { x: GX + pj * C, y: GY + pi * C, width: C, height: C, class: "sp-partner" }, over);
      w3El("rect", { x: GX + j * C, y: GY + i * C, width: C, height: C, class: "sp-sel" }, over);
      const qx = GX + 16 * C, qy = GY + 16 * C;
      w3El("path", { d: "M" + qx + "," + (qy - 4) + " L" + (qx + 4) + "," + qy + " L" + qx + "," + (qy + 4) + " L" + (qx - 4) + "," + qy + " Z", class: "sp-pivot-wrong" }, over);
      w3El("circle", { cx: px(16), cy: py(16), r: 3, class: "sp-pivot" }, over);
      if (S.sweep >= 0 && S.sweep < TOTAL) {
        const ci = S.sweep >> 5;
        w3El("rect", { x: GX - 1, y: GY + ci * C - 1, width: N * C + 2, height: C + 2, class: "sp-row-cursor" }, over);
      }
    }

    function renderText() {
      const i = S.r, j = S.c, pi = mirror(i), pj = mirror(j), wi = 31 - i, wj = 31 - j;
      const wraps = [N - i === N ? "row 32" : "", N - j === N ? "column 32" : ""].filter(Boolean);
      const self = pi === i && pj === j;
      readout.innerHTML =
        "<div><span class='tag sp-tag-sel'>Selected</span> <code>(" + i + ", " + j + ")</code>" +
        (isRep(i, j) ? " · holds its pair's slot in the shaded 514" : " · its partner holds the pair's slot in the shaded 514") + "</div>" +
        "<div class='sp-line'><span class='tag sp-tag-exact'>Exact partner</span> <code>((32 − " + i + ") mod 32, (32 − " + j + ") mod 32) = (" + pi + ", " + pj + ")</code>" +
        (wraps.length ? ": the reflection lands on " + wraps.join(" and ") + ", which wraps to 0" : "") +
        (self ? ". <b>Its own partner</b>, one of the 4 self-paired pixels." : ". Same value in every image (max difference <code>2.38e-15</code>).") + "</div>" +
        "<div class='sp-line'><span class='tag sp-tag-wrong'>Plain 180° turn</span> <code>(31 − " + i + ", 31 − " + j + ") = (" + wi + ", " + wj + ")</code>: lands on <code>(" + wi + ", " + wj + ")</code> instead of <code>(" + pi + ", " + pj + ")</code>, because it pivots on <code>(15.5, 15.5)</code>. Over all images it scores median <code>r = 0.7497</code>, not <code>1.0000</code>.</div>";
      if (S.sweep < 0) {
        countOut.innerHTML = "Press <b>Play</b> or <b>Next row</b> to visit the pixels in reading order: each pixel either starts a new value or finds its partner already counted.";
        return;
      }
      const n = sweepCount();
      const rowsDone = Math.floor(S.sweep / N);
      countOut.innerHTML = "Visited <code>" + S.sweep.toLocaleString("en-US") + "</code> of <code>1,024</code>" +
        (rowsDone > 0 ? " (rows 0–" + (rowsDone - 1) + ")" : "") + ": <b class='sp-new-t'>" + n + " new values</b>, <b class='sp-dup-t'>" +
        (S.sweep - n) + " already counted</b> by their partner." +
        (S.sweep === TOTAL ? " Total <b>514 = 4 self-paired + 510 pairs</b>; pixel <code>(16, 16)</code> is 1.0 in every image, so 513 vary." : "");
    }

    function syncControls() {
      rowIn.value = S.r;
      colIn.value = S.c;
      pickBtns.forEach(b => {
        const [r, c] = b.dataset.spPick.split(",").map(Number);
        const on = r === S.r && c === S.c;
        b.classList.toggle("active", on);
        b.setAttribute("aria-pressed", String(on));
      });
      playBtn.disabled = W3_REDUCED.matches;
      playBtn.textContent = S.playing ? "Pause" : "Play";
      playBtn.setAttribute("aria-pressed", String(S.playing));
    }
    function render() {
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const el = cells[i * N + j], cls = cellClass(i, j);
        if (el.getAttribute("class") !== cls) el.setAttribute("class", cls);
      }
      renderOverlay(); renderText(); syncControls();
    }

    function stopPlay() { if (raf) cancelAnimationFrame(raf); raf = 0; S.playing = false; }
    function select(r, c) { stopPlay(); S.r = Math.max(0, Math.min(31, r)); S.c = Math.max(0, Math.min(31, c)); render(); }
    function startPlay() {
      if (W3_REDUCED.matches) return;
      if (S.sweep < 0 || S.sweep >= TOTAL) S.sweep = 0;
      S.playing = true;
      let acc = S.sweep, last = performance.now();
      const tick = now => {
        if (!S.playing) return;
        acc = Math.min(TOTAL, acc + (now - last) * 0.128);   // 1,024 pixels in 8 s
        last = now;
        const v = Math.floor(acc);
        if (v !== S.sweep) { S.sweep = v; if (v > 0) { S.r = (v - 1) >> 5; S.c = (v - 1) & 31; } render(); }
        if (v < TOTAL) raf = requestAnimationFrame(tick);
        else { S.playing = false; raf = 0; syncControls(); }
      };
      raf = requestAnimationFrame(tick);
      syncControls();
    }
    function stepRow(dir) {
      stopPlay();
      const cur = Math.max(0, S.sweep);
      S.sweep = dir > 0 ? Math.min(TOTAL, (Math.floor(cur / N) + 1) * N) : Math.max(0, (Math.ceil(cur / N) - 1) * N);
      if (S.sweep > 0) { S.r = (S.sweep - 1) >> 5; S.c = (S.sweep - 1) & 31; }
      render();
    }

    svg.addEventListener("click", ev => {
      const p = w3Point(svg, ev);
      const c = Math.floor((p.x - GX) / C), r = Math.floor((p.y - GY) / C);
      if (r >= 0 && r < N && c >= 0 && c < N) select(r, c);
    });
    host.addEventListener("keydown", ev => {
      const moves = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
      const m = moves[ev.key];
      if (!m) return;
      ev.preventDefault();
      select((S.r + m[0] + N) % N, (S.c + m[1] + N) % N);
    });
    rowIn.addEventListener("input", () => select(parseInt(rowIn.value, 10) || 0, S.c));
    colIn.addEventListener("input", () => select(S.r, parseInt(colIn.value, 10) || 0));
    toggleHalf.addEventListener("change", render);
    pickBtns.forEach(b => b.addEventListener("click", () => { const [r, c] = b.dataset.spPick.split(",").map(Number); select(r, c); }));
    root.querySelectorAll("[data-sp-step]").forEach(b => b.addEventListener("click", () => stepRow(Number(b.dataset.spStep))));
    playBtn.addEventListener("click", () => { if (S.playing) { stopPlay(); syncControls(); } else startPlay(); });
    W3_REDUCED.addEventListener("change", () => { if (W3_REDUCED.matches) stopPlay(); syncControls(); });
    if (resetBtn) resetBtn.addEventListener("click", () => {
      stopPlay();
      S.r = BASE.r; S.c = BASE.c; S.sweep = -1;
      toggleHalf.checked = true;
      render();
    });
    root.spState = S;
    render();
  }

  /* =====================================================================
     10. WIDGET 4 (STEP 1): FLIP / ROTATE AUGMENTATION SAFETY
     When the reader applies a transform, the class's streak angle θ moves to 180° − θ (either
     flip) or θ + 90° (quarter turn), because a mirror reverses one coordinate of the streak's
     direction; most classes then land in the 15°–75° zone that holds only 1.4–7.0% of each
     class's real images. The point reflection about (16, 16) maps every streak onto itself.
     ===================================================================== */
  function initAngleDemo(root) {
    const dial = root.querySelector(".ad-dial");
    const tile = root.querySelector(".ad-tile");
    const clsSelect = root.querySelector("select");
    const readout = root.querySelector(".widget-readout");
    const resetBtn = root.querySelector(".btn-reset");
    const replayBtn = root.querySelector("[data-ad-replay]");
    const actionBtns = Array.from(root.querySelectorAll("[data-transform]"));
    const S = { tf: "none", t: 1 };
    let raf = 0;
    const RAD = Math.PI / 180;

    function dirAt(theta, tf, t) {
      let x = Math.cos(theta * RAD), y = Math.sin(theta * RAD);
      if (tf === "lr") x *= 1 - 2 * t;                       // mirror the column axis: x → −x
      else if (tf === "ud") y *= 1 - 2 * t;                  // mirror the row axis: y → −y
      else if (tf === "rot90" || tf === "rot180") {
        const a = theta * RAD + (tf === "rot90" ? 90 : 180) * RAD * t;
        x = Math.cos(a); y = Math.sin(a);
      }
      return [x, y];
    }
    const lineAngle = d => (((Math.atan2(d[1], d[0]) / RAD) % 180) + 180) % 180;
    function finalAngle(theta, tf) {
      if (tf === "lr" || tf === "ud") return (180 - theta) % 180;
      if (tf === "rot90") return (theta + 90) % 180;
      return theta;
    }

    function renderDial(cls, cur) {
      dial.textContent = "";
      const cx = 190, cy = 196, R = 146;
      const P = (deg, r) => [cx + r * Math.cos(deg * RAD), cy - r * Math.sin(deg * RAD)];
      const xy = p => p[0].toFixed(1) + "," + p[1].toFixed(1);
      w3El("path", { d: "M" + cx + "," + cy + " L" + xy(P(15, R)) + " A" + R + "," + R + " 0 0 0 " + xy(P(75, R)) + " Z", class: "ad-sparse" }, dial);
      const lp = P(55, R - 4);
      w3El("line", { x1: 318, y1: 44, x2: lp[0].toFixed(1), y2: lp[1].toFixed(1), class: "ad-leader" }, dial);
      w3Text(dial, 374, 20, "sparse zone 15°–75°", { class: "ad-sparse-lab", "text-anchor": "end" });
      w3Text(dial, 374, 36, "1.4–7.0% of each class", { class: "ad-sparse-sub", "text-anchor": "end" });
      w3El("path", { d: "M" + (cx - R) + "," + cy + " A" + R + "," + R + " 0 0 1 " + (cx + R) + "," + cy, class: "ad-rim" }, dial);
      w3El("line", { x1: cx - R - 8, x2: cx + R + 8, y1: cy, y2: cy, class: "ad-rim" }, dial);
      w3Text(dial, cx + R, cy + 16, "0°", { class: "ad-tick", "text-anchor": "middle" });
      w3Text(dial, cx - R, cy + 16, "180°", { class: "ad-tick", "text-anchor": "middle" });
      w3El("line", { x1: cx, y1: cy, x2: cx, y2: cy - R, class: "ad-mirror" + (S.tf === "lr" || S.tf === "ud" ? " on" : "") }, dial);
      w3Text(dial, cx, cy + 16, "90°", { class: "ad-tick", "text-anchor": "middle" });
      CLASS_MEDIANS.forEach((c, idx) => {
        const on = c.cls === cls.cls;
        const a = P(c.median, R - 6), b = P(c.median, R + 6), l = P(c.median, R + (idx % 2 === 0 ? 15 : 29));
        w3El("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: "ad-ctick" + (on ? " on" : "") }, dial);
        w3Text(dial, l[0], l[1] + 4, c.cls, { class: "ad-clab" + (on ? " on" : ""), "text-anchor": "middle" });
      });
      const theta = cls.median;
      if (S.tf === "lr" || S.tf === "ud") {
        const r = 54, a = P(theta, r), b = P(cur, r);
        if (Math.abs(cur - theta) > 1) w3El("path", { d: "M" + xy(a) + " A" + r + "," + r + " 0 0 " + (cur < theta ? 1 : 0) + " " + xy(b), class: "ad-move" }, dial);
      }
      const o = P(theta, R - 10);
      w3El("line", { x1: cx, y1: cy, x2: o[0], y2: o[1], class: "ad-ray-orig" }, dial);
      if (S.tf !== "none") {
        const n = P(cur, R - 22);
        w3El("line", { x1: cx, y1: cy, x2: n[0], y2: n[1], class: S.tf === "rot180" ? "ad-ray-same" : "ad-ray-new" }, dial);
      }
      w3El("circle", { cx, cy, r: 4, class: "ad-hub" }, dial);
    }

    function renderTile(cls, d) {
      tile.textContent = "";
      const x0 = 14, size = 196, c = x0 + size / 2, L = 90;
      w3Text(tile, x0, 12, "streak on the 32 × 32 spectrum", { class: "ad-tile-title" });
      w3El("rect", { x: x0, y: 20, width: size, height: size, rx: 4, class: "ad-tile-bg" }, tile);
      const cy = 20 + size / 2;
      if (S.tf === "lr") w3El("line", { x1: c, x2: c, y1: 24, y2: 20 + size - 4, class: "ad-axis-on" }, tile);
      if (S.tf === "ud") w3El("line", { x1: x0 + 4, x2: x0 + size - 4, y1: cy, y2: cy, class: "ad-axis-on" }, tile);
      const o = dirAt(cls.median, "none", 0);
      if (S.tf !== "none") w3El("line", { x1: c - L * o[0], y1: cy + L * o[1], x2: c + L * o[0], y2: cy - L * o[1], class: "ad-streak-orig" }, tile);
      w3El("line", { x1: c - L * d[0], y1: cy + L * d[1], x2: c + L * d[0], y2: cy - L * d[1], class: "ad-streak-glow" }, tile);
      w3El("line", { x1: c - L * d[0], y1: cy + L * d[1], x2: c + L * d[0], y2: cy - L * d[1], class: "ad-streak" }, tile);
      w3El("circle", { cx: c, cy, r: 5, class: "ad-dc" }, tile);
      const label = S.tf === "lr" ? "mirror: left ↔ right" : S.tf === "ud" ? "mirror: up ↔ down" : S.tf === "rot90" ? "turn 90° about (16, 16)" : S.tf === "rot180" ? "turn 180° about (16, 16)" : "class " + cls.cls + " median streak";
      w3Text(tile, x0, 20 + size + 16, label, { class: "ad-tile-sub" });
    }

    function render() {
      const cls = CLASS_MEDIANS.find(c => c.cls === clsSelect.value) || CLASS_MEDIANS[6];
      const theta = cls.median;
      const d = dirAt(theta, S.tf, S.t);
      const cur = S.tf === "none" ? theta : lineAngle(d);
      renderDial(cls, cur);
      renderTile(cls, d);
      actionBtns.forEach(b => {
        const on = b.dataset.transform === S.tf;
        b.classList.toggle("active", on);
        b.setAttribute("aria-pressed", String(on));
      });
      if (replayBtn) replayBtn.disabled = S.tf === "none" || W3_REDUCED.matches;
      const next = finalAngle(theta, S.tf);
      let msg = "<b>Class <code>" + cls.cls + "</code></b> (" + cls.group + "): median streak angle <b>" + theta.toFixed(1) + "°</b>; only <b>" + cls.inMirror.toFixed(1) + "%</b> of its images lie in <code>15°–75°</code>. Pick a transform to see where the streak goes.";
      if (S.tf === "lr" || S.tf === "ud") {
        const inSparse = next >= 15 && next <= 75;
        msg = "<b>" + (S.tf === "lr" ? "Left–right flip" : "Up–down flip") + " (θ → 180° − θ):</b> class <code>" + cls.cls + "</code> moves from <b>" + theta.toFixed(1) + "° to " + next.toFixed(1) + "°</b>. " +
          (inSparse
            ? "<span class='tag tag-noise'>UNSAFE</span> It lands inside the almost empty <code>15°–75°</code> zone, where only " + cls.inMirror.toFixed(1) + "% of real class <code>" + cls.cls + "</code> images lie."
            : "<span class='tag tag-noise'>UNSAFE</span> It moves near-vertical <code>" + cls.cls + "</code> to <code>" + next.toFixed(1) + "°</code>, across the 90° mirror line, away from the class's real angles.");
      } else if (S.tf === "rot90") {
        msg = "<b>90° rotation (θ → θ + 90°, mod 180°):</b> class <code>" + cls.cls + "</code> moves from <b>" + theta.toFixed(1) + "° to " + next.toFixed(1) + "°</b>. " +
          "<span class='tag tag-noise'>UNSAFE</span> The streak turns to a near-horizontal or sparse-zone angle far from every real class.";
      } else if (S.tf === "rot180") {
        msg = "<b>180° point reflection about (16, 16):</b> the angle stays <b>" + theta.toFixed(1) + "°</b>. " +
          "<span class='tag tag-test'>NO-OP (skip)</span> A line through the centre maps onto itself, and every spectrum is already point-symmetric, so the copy is identical pixel for pixel.";
      }
      readout.innerHTML = msg;
    }

    function animate() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (S.tf === "none" || W3_REDUCED.matches) { S.t = 1; render(); return; }
      const t0 = performance.now(), dur = 900;
      S.t = 0;
      const tick = now => {
        const u = Math.min(1, (now - t0) / dur);
        S.t = 0.5 - 0.5 * Math.cos(Math.PI * u);
        render();
        raf = u < 1 ? requestAnimationFrame(tick) : 0;
      };
      raf = requestAnimationFrame(tick);
    }

    clsSelect.addEventListener("change", () => { S.t = 1; animate(); });
    actionBtns.forEach(b => b.addEventListener("click", () => { S.tf = b.dataset.transform; animate(); }));
    if (replayBtn) replayBtn.addEventListener("click", animate);
    W3_REDUCED.addEventListener("change", () => { if (W3_REDUCED.matches) { if (raf) cancelAnimationFrame(raf); raf = 0; S.t = 1; } render(); });
    if (resetBtn) resetBtn.addEventListener("click", () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      clsSelect.value = "f"; S.tf = "none"; S.t = 1;
      render();
    });
    render();
  }

  /* =====================================================================
     11. WIDGET 5 (STEP 2): SPLIT SIMULATOR (100 RANDOM VS STRATIFIED)
     ===================================================================== */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function initSplitSimulator(root) {
    const canvas = root.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    const runBtn = root.querySelector('[data-action="run100"]');
    const resetBtn = root.querySelector(".btn-reset");
    const readout = root.querySelector(".widget-readout");

    // Compute exact totals from embedded SPLIT_STRATA (artifacts/split.json)
    let N_TOTAL = 0, K_NOISE = 0, N_TEST = 0, STRAT_NOISE = 0;
    Object.keys(SPLIT_STRATA).forEach(k => {
      const s = SPLIT_STRATA[k];
      N_TOTAL += s.total;
      N_TEST += s.test;
      if (k.endsWith("_flag1")) { K_NOISE += s.total; STRAT_NOISE += s.test; }
    });
    const STRAT_PCT = (STRAT_NOISE / N_TEST) * 100; // 450 / 4502 = 9.995557... -> 9.996%

    let runCount = 0;
    let samples = [];

    function simulate100(seed) {
      const rng = mulberry32(seed);
      const out = [];
      for (let r = 0; r < 100; r++) {
        // Exact hypergeometric draw of N_TEST without replacement from (K_NOISE, N_TOTAL - K_NOISE)
        let remNoise = K_NOISE;
        let remTotal = N_TOTAL;
        let drawnNoise = 0;
        for (let i = 0; i < N_TEST; i++) {
          if (rng() * remTotal < remNoise) {
            drawnNoise++;
            remNoise--;
          }
          remTotal--;
        }
        out.push((drawnNoise / N_TEST) * 100);
      }
      return out;
    }

    function draw() {
      const W = canvas.width, H = canvas.height;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, W, H);

      const padL = 56, padR = 24, padT = 36, padB = 46;
      const plotW = W - padL - padR, plotH = H - padT - padB;
      const minX = 8.4, maxX = 11.6;
      const nBins = 16; // 0.2 pp bin width
      const counts = new Array(nBins).fill(0);

      samples.forEach(v => {
        const idx = Math.floor(((v - minX) / (maxX - minX)) * nBins);
        if (idx >= 0 && idx < nBins) counts[idx]++;
      });
      const maxC = Math.max(25, ...counts);

      // Axes
      ctx.strokeStyle = "#8a94a6";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(padL, padT); ctx.lineTo(padL, padT + plotH);
      ctx.lineTo(padL + plotW, padT + plotH);
      ctx.stroke();

      // Bars for random splits (Orange)
      const bw = plotW / nBins;
      for (let i = 0; i < nBins; i++) {
        const h = (counts[i] / maxC) * (plotH - 12);
        ctx.fillStyle = "rgba(230, 159, 0, 0.72)";
        ctx.strokeStyle = "#a85400";
        ctx.lineWidth = 1;
        ctx.fillRect(padL + i * bw + 2, padT + plotH - h, bw - 4, h);
        if (counts[i] > 0) ctx.strokeRect(padL + i * bw + 2, padT + plotH - h, bw - 4, h);
      }

      // Stratified vertical spike at 9.996% (Blue)
      const sx = padL + ((STRAT_PCT - minX) / (maxX - minX)) * plotW;
      ctx.strokeStyle = "#005ab5";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(sx, padT + 6);
      ctx.lineTo(sx, padT + plotH);
      ctx.stroke();

      // Direct labels on chart (spatial contiguity)
      ctx.fillStyle = "#005ab5";
      ctx.font = "700 12.5px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("Stratified (18 strata): ALWAYS " + STRAT_PCT.toFixed(3) + "%", Math.min(sx + 8, W - 265), padT + 18);

      ctx.fillStyle = "#a85400";
      ctx.fillText("Unstratified random splits (orange bars): drifts across splits", padL + 8, 22);

      // X ticks
      ctx.fillStyle = "#4a5263";
      ctx.font = "600 11.5px system-ui, sans-serif";
      ctx.textAlign = "center";
      for (let v = 8.6; v <= 11.41; v += 0.4) {
        const x = padL + ((v - minX) / (maxX - minX)) * plotW;
        ctx.fillText(v.toFixed(1) + "%", x, padT + plotH + 18);
      }
      ctx.fillText("Noise share in test split (n = " + N_TEST.toLocaleString() + " images)", padL + plotW / 2, H - 8);

      // Y label
      ctx.save();
      ctx.translate(16, padT + plotH / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText("Count (out of " + samples.length + ")", 0, 0);
      ctx.restore();
      ctx.textAlign = "left";

      const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
      const sd = Math.sqrt(samples.reduce((a, b) => a + (b - mean) ** 2, 0) / samples.length);
      const lo = Math.min(...samples), hi = Math.max(...samples);
      readout.innerHTML =
        "<span class='tag tag-val'>Random splits (" + samples.length + " runs)</span> range <b>" + lo.toFixed(2) + "% – " + hi.toFixed(2) + "%</b> (SD = <b>" + sd.toFixed(2) + " pp</b>; theory = 0.41 pp). " +
        "<span class='tag tag-train'>18-stratum stratified</span> locked at <b>" + STRAT_PCT.toFixed(3) + "%</b> (<code>" + STRAT_NOISE + " / " + N_TEST + "</code>, SD = 0.00 pp).";
    }

    function runBatch(reset) {
      if (reset) { runCount = 0; samples = []; }
      runCount++;
      samples = simulate100(3007 + runCount * 97);
      draw();
    }

    runBtn.addEventListener("click", () => runBatch(false));
    if (resetBtn) resetBtn.addEventListener("click", () => runBatch(true));
    runBatch(true);
  }

  /* =====================================================================
     12. WIDGET 6 (STEP 2): CONFIDENCE INTERVAL CALCULATOR
     ===================================================================== */
  function initCICalc(root) {
    const canvas = root.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    const nSlider = root.querySelector('[data-ci="n"]');
    const pSlider = root.querySelector('[data-ci="p"]');
    const nOut = root.querySelector('[data-ci-out="n"]');
    const pOut = root.querySelector('[data-ci-out="p"]');
    const readout = root.querySelector(".widget-readout");
    const resetBtn = root.querySelector(".btn-reset");

    function draw() {
      const n = parseInt(nSlider.value, 10);
      const pPct = parseInt(pSlider.value, 10);
      const p = pPct / 100;
      nOut.textContent = n.toLocaleString();
      pOut.textContent = pPct + "%";

      const se = Math.sqrt((p * (1 - p)) / n) * 100;
      const hw = 1.96 * se;

      const W = canvas.width, H = canvas.height;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, W, H);

      const padL = 58, padR = 24, padT = 30, padB = 42;
      const plotW = W - padL - padR, plotH = H - padT - padB;
      const maxN = 10000, minN = 500, maxY = 4.0;
      const xOf = nv => padL + ((nv - minN) / (maxN - minN)) * plotW;
      const yOf = yv => padT + plotH - (Math.min(maxY, yv) / maxY) * plotH;

      // Grid lines
      ctx.strokeStyle = "#e6ebf2";
      ctx.lineWidth = 1;
      [0.5, 1.0, 1.5, 2.0, 3.0].forEach(yv => {
        const y = yOf(yv);
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + plotW, y); ctx.stroke();
        ctx.fillStyle = "#4a5263";
        ctx.font = "600 11px system-ui, sans-serif";
        ctx.textAlign = "right";
        ctx.fillText("±" + yv.toFixed(1) + " pp", padL - 7, y + 4);
      });

      // Axes
      ctx.strokeStyle = "#8a94a6";
      ctx.beginPath();
      ctx.moveTo(padL, padT); ctx.lineTo(padL, padT + plotH);
      ctx.lineTo(padL + plotW, padT + plotH);
      ctx.stroke();

      // Curve of 95% CI half-width vs n
      ctx.strokeStyle = "#005ab5";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let nv = minN; nv <= maxN; nv += 50) {
        const yv = 1.96 * Math.sqrt((p * (1 - p)) / nv) * 100;
        const x = xOf(nv), y = yOf(yv);
        if (nv === minN) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Mark the three candidate splits (3000, 4500, 6000) directly on curve
      const marks = [
        { nv: 3000, label: "10% (3,000)", col: "#4a5568", dy: -18 },
        { nv: 4500, label: "15% (4,500 · chosen)", col: "#005ab5", dy: -34 },
        { nv: 6000, label: "20% (6,000)", col: "#4a5568", dy: -18 }
      ];
      marks.forEach(m => {
        const yv = 1.96 * Math.sqrt((p * (1 - p)) / m.nv) * 100;
        const x = xOf(m.nv), y = yOf(yv);
        ctx.strokeStyle = m.col;
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, padT + plotH); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = m.col;
        ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 2 * Math.PI); ctx.fill();
        ctx.font = "600 11px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(m.label + " ±" + yv.toFixed(2) + "pp", x, Math.max(padT + 12, y + m.dy));
      });

      // Current slider dot (Red)
      const cx = xOf(n), cy = yOf(hw);
      ctx.fillStyle = "#c8102e";
      ctx.beginPath(); ctx.arc(cx, cy, 6.5, 0, 2 * Math.PI); ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;
      ctx.stroke();

      // X ticks
      ctx.fillStyle = "#4a5263";
      ctx.font = "600 11.5px system-ui, sans-serif";
      ctx.textAlign = "center";
      [1000, 3000, 4500, 6000, 8000, 10000].forEach(nv => {
        ctx.fillText(nv.toLocaleString(), xOf(nv), padT + plotH + 17);
      });
      ctx.fillText("Validation / Test split size (n images)", padL + plotW / 2, H - 7);
      ctx.textAlign = "left";

      const lo = Math.max(0, pPct - hw).toFixed(2);
      const hi = Math.min(100, pPct + hw).toFixed(2);
      readout.innerHTML =
        "At <b>n = " + n.toLocaleString() + "</b> and <b>p = " + pPct + "%</b>: " +
        "Standard error <b>SE = " + se.toFixed(2) + " pp</b> · " +
        "<b>95% CI half-width = ±" + hw.toFixed(2) + " pp</b> (range <code>[" + lo + "%, " + hi + "%]</code>).";
    }

    [nSlider, pSlider].forEach(el => el.addEventListener("input", draw));
    root.querySelectorAll("[data-ci-preset]").forEach(btn => {
      btn.addEventListener("click", () => {
        const [nv, pv] = btn.dataset.ciPreset.split(",");
        nSlider.value = nv; pSlider.value = pv; draw();
      });
    });
    if (resetBtn) resetBtn.addEventListener("click", () => { nSlider.value = "4500"; pSlider.value = "85"; draw(); });
    draw();
  }

  /* =====================================================================
     13. WIDGET 7 (STEP 2): SHA-256 ORDERING EXPLORER
     ===================================================================== */
  function initSha256Widget(root) {
    const idxInput = root.querySelector('input[type="number"]');
    const singleOut = root.querySelector(".sha-single");
    const tbody = root.querySelector("tbody");
    const resetBtn = root.querySelector(".btn-reset");

    async function render() {
      let idx = parseInt(idxInput.value, 10);
      if (isNaN(idx) || idx < 0) idx = 0;
      if (idx > 29999) idx = 29999;

      const text = "3007:" + idx;
      const fullHex = await sha256Hex(text);
      const first8Hex = fullHex.slice(0, 16);
      const sortKey = BigInt("0x" + first8Hex);

      singleOut.innerHTML =
        "<div><b>Input string:</b> <code>\"" + text + "\"</code></div>" +
        "<div><b>Full SHA-256:</b> <code>" + fullHex + "</code></div>" +
        "<div><b>First 8 bytes (sort key):</b> <code>0x" + first8Hex + "</code> = <code>" + sortKey.toString() + "</code></div>";

      // Build 8-index live sorted table (always include user's index!)
      const base = [0, 1, 2, 3, 4, 5, 6, 7];
      const list = base.includes(idx) ? base : [0, 1, 2, 3, 4, 5, 6, idx];
      const rows = await Promise.all(list.map(async i => {
        const hex = await sha256Hex("3007:" + i);
        const f8 = hex.slice(0, 16);
        return { i, f8, key: BigInt("0x" + f8) };
      }));
      rows.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : a.i - b.i));

      // For m = 8, n_test = n_val = (8 * 15 + 50) // 100 = 1 each, rest (6) train
      tbody.innerHTML = rows.map((r, pos) => {
        const badge = pos === 0
          ? "<span class='tag tag-test'>🔒 Test</span>"
          : pos === 1
            ? "<span class='tag tag-val'>Val</span>"
            : "<span class='tag tag-train'>Train</span>";
        const hl = r.i === idx ? " class='hl-row'" : "";
        return "<tr" + hl + "><td class='num'>" + (pos + 1) + "</td>" +
          "<td><code>\"3007:" + r.i + "\"</code></td>" +
          "<td><code>0x" + r.f8 + "</code></td>" +
          "<td class='num'><code>" + r.key.toString() + "</code></td>" +
          "<td>" + badge + "</td></tr>";
      }).join("");
    }

    idxInput.addEventListener("input", render);
    root.querySelectorAll("[data-sha-idx]").forEach(btn => {
      btn.addEventListener("click", () => { idxInput.value = btn.dataset.shaIdx; render(); });
    });
    if (resetBtn) resetBtn.addEventListener("click", () => { idxInput.value = "0"; render(); });
    render();
  }

  /* =====================================================================
     14. WIDGET 8A (STEP 2): TRAIN-ONLY TAU EXPLORER (20 BINS)
     ===================================================================== */
  function initTauExplorer(root) {
    const svg = root.querySelector("svg.tau-svg");
    const readout = root.querySelector(".widget-readout");
    const resetBtn = root.querySelector(".btn-reset");
    const bins = TAU_THRESHOLDS.bins;

    const W = 820, H = 265, padL = 54, padR = 20, padT = 30, padB = 46;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const xOfBin = b => padL + ((b + 0.5) / 20) * plotW;
    const yOfRate = r => padT + plotH - (r / 0.85) * plotH;

    let selectedBin = 19;

    function buildSvg() {
      const ns = "http://www.w3.org/2000/svg";
      const el = (tag, attrs, text) => {
        const node = document.createElementNS(ns, tag);
        Object.keys(attrs || {}).forEach(k => node.setAttribute(k, attrs[k]));
        if (text !== undefined) node.textContent = text;
        return node;
      };
      svg.innerHTML = "";

      // Shaded bands: Clean (0..16), Transition (17..18), Streak (19)
      const x17 = padL + (17 / 20) * plotW;
      const x19 = padL + (19 / 20) * plotW;
      svg.appendChild(el("rect", { x: padL, y: padT, width: x17 - padL, height: plotH, fill: "#eef5fc" }));
      svg.appendChild(el("rect", { x: x17, y: padT, width: x19 - x17, height: plotH, fill: "#fff6eb" }));
      svg.appendChild(el("rect", { x: x19, y: padT, width: padL + plotW - x19, height: plotH, fill: "#fdf1f3" }));

      // Direct band labels at top
      svg.appendChild(el("text", { x: (padL + x17) / 2, y: 20, "text-anchor": "middle", fill: "#005ab5", "font-size": 12, "font-weight": 700 }, "Clean bins 0–16 (≤ 2.16)"));
      svg.appendChild(el("text", { x: (x17 + x19) / 2, y: 20, "text-anchor": "middle", fill: "#a85400", "font-size": 11.5, "font-weight": 700 }, "Trans. 17–18"));
      svg.appendChild(el("text", { x: (x19 + padL + plotW) / 2, y: 20, "text-anchor": "middle", fill: "#c8102e", "font-size": 11.5, "font-weight": 700 }, "Bin 19"));

      // Y grid & ticks
      [0, 0.2, 0.4, 0.6, 0.8].forEach(r => {
        const y = yOfRate(r);
        svg.appendChild(el("line", { x1: padL, y1: y, x2: padL + plotW, y2: y, stroke: "#dce2eb", "stroke-width": 1 }));
        svg.appendChild(el("text", { x: padL - 7, y: y + 4, "text-anchor": "end", fill: "#4a5263", "font-size": 11 }, Math.round(r * 100) + "%"));
      });

      // Clean anchor line (71.48%) & chance line (11.12%)
      const yAnch = yOfRate(TAU_THRESHOLDS.anchor);
      svg.appendChild(el("line", { x1: padL, y1: yAnch, x2: padL + plotW, y2: yAnch, stroke: "#005ab5", "stroke-dasharray": "5,4", "stroke-width": 1.4 }));
      svg.appendChild(el("text", { x: padL + 6, y: yAnch - 5, fill: "#005ab5", "font-size": 11, "font-weight": 700 }, "Clean anchor 71.5%"));

      const yCh = yOfRate(TAU_THRESHOLDS.chance);
      svg.appendChild(el("line", { x1: padL, y1: yCh, x2: padL + plotW, y2: yCh, stroke: "#c8102e", "stroke-dasharray": "5,4", "stroke-width": 1.5 }));
      svg.appendChild(el("text", { x: padL + 6, y: yCh - 5, fill: "#c8102e", "font-size": 11, "font-weight": 700 }, "Chance 11.1%"));

      // Threshold lines: transition_low & tau
      svg.appendChild(el("line", { x1: x17, y1: padT, x2: x17, y2: padT + plotH, stroke: "#a85400", "stroke-width": 1.6 }));
      svg.appendChild(el("line", { x1: x19, y1: padT, x2: x19, y2: padT + plotH, stroke: "#c8102e", "stroke-width": 1.8 }));

      // Polyline connecting rates
      const pts = bins.map(b => xOfBin(b.bin) + "," + yOfRate(b.rate)).join(" ");
      svg.appendChild(el("polyline", { points: pts, fill: "none", stroke: "#1b202b", "stroke-width": 1.8 }));

      // Interactive bin columns + error bars + dots
      const colW = plotW / 20;
      bins.forEach(b => {
        const cx = xOfBin(b.bin);
        const y = yOfRate(b.rate), yLo = yOfRate(b.ci_low), yHi = yOfRate(b.ci_high);
        const col = b.bin === 19 ? "#c8102e" : (b.bin >= 17 ? "#a85400" : "#005ab5");

        const g = el("g", {
          class: "tau-bin-hit",
          tabindex: "0",
          role: "button",
          "data-bin": b.bin,
          "aria-label": "Bin " + b.bin + ": line_ratio " + b.lower.toFixed(2) + " to " + b.upper.toFixed(2) + ", 1-NN " + (b.rate * 100).toFixed(1) + "%"
        });
        g.appendChild(el("rect", {
          x: padL + b.bin * colW, y: padT, width: colW, height: plotH,
          fill: b.bin === selectedBin ? "rgba(0,90,181,0.14)" : "transparent",
          stroke: b.bin === selectedBin ? "#005ab5" : "none",
          "stroke-width": 1.5
        }));
        g.appendChild(el("line", { x1: cx, y1: yHi, x2: cx, y2: yLo, stroke: col, "stroke-width": 2 }));
        g.appendChild(el("circle", { cx, cy: y, r: b.bin === selectedBin ? 5.5 : 3.8, fill: col }));
        if (b.bin % 2 === 0 || b.bin === 17 || b.bin === 19) {
          g.appendChild(el("text", { x: cx, y: padT + plotH + 16, "text-anchor": "middle", fill: "#4a5263", "font-size": 10.5 }, String(b.bin)));
        }

        const selectThis = () => { selectedBin = b.bin; updateReadout(); updateHighlight(); };
        g.addEventListener("mouseenter", selectThis);
        g.addEventListener("focus", selectThis);
        g.addEventListener("click", selectThis);
        g.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selectThis(); }
        });
        svg.appendChild(g);
      });

      svg.appendChild(el("text", { x: padL + plotW / 2, y: H - 8, "text-anchor": "middle", fill: "#4a5263", "font-size": 11.5, "font-weight": 600 }, "20 equal-count training quantile bins (0 = lowest line_ratio, 19 = highest; hover, click, or Tab to inspect)"));
    }

    function updateHighlight() {
      svg.querySelectorAll(".tau-bin-hit").forEach(g => {
        const b = parseInt(g.getAttribute("data-bin"), 10);
        const rect = g.querySelector("rect");
        const circ = g.querySelector("circle");
        if (rect) {
          rect.setAttribute("fill", b === selectedBin ? "rgba(0,90,181,0.14)" : "transparent");
          rect.setAttribute("stroke", b === selectedBin ? "#005ab5" : "none");
        }
        if (circ) circ.setAttribute("r", b === selectedBin ? "5.5" : "3.8");
      });
    }

    function updateReadout() {
      const b = bins[selectedBin];
      const bandTag = b.bin === 19
        ? "<span class='tag tag-noise'>Streak tail (&gt; τ = 2.7595)</span>"
        : b.bin >= 17
          ? "<span class='tag tag-val'>Transition (2.1633–2.7595]</span>"
          : "<span class='tag tag-train'>Clean (≤ 2.1633)</span>";
      readout.innerHTML =
        bandTag + " <b>Bin " + b.bin + "</b> (<code>n = " + b.n.toLocaleString() + "</code> train images) · " +
        "<code>line_ratio ∈ [" + b.lower.toFixed(4) + ", " + b.upper.toFixed(4) + "]</code><br>" +
        "Within-train 1-NN same-label: <b>" + (b.rate * 100).toFixed(1) + "%</b> " +
        "(95% Wilson CI: <code>[" + (b.ci_low * 100).toFixed(1) + "%, " + (b.ci_high * 100).toFixed(1) + "%]</code>) · " +
        "χ² vs train shares: <b>" + b.chi2.toFixed(1) + "</b> (5% cutoff 15.51) · " +
        "<b>CI contains 11.12% chance?</b> " + (b.chance_in ? "<b style='color:#c8102e'>YES → defines τ</b>" : "<b>No</b>");
    }

    buildSvg();
    updateReadout();
    if (resetBtn) {
      resetBtn.addEventListener("click", () => { selectedBin = 19; updateReadout(); updateHighlight(); });
    }
  }

  /* =====================================================================
     15. WIDGET 8B (STEP 2): MCNEMAR TWO-SIDED COIN DEMO
     ===================================================================== */
  function initMcNemarDemo(root) {
    const canvas = root.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    const bSlider = root.querySelector('[data-mc="b"]');
    const cSlider = root.querySelector('[data-mc="c"]');
    const bOut = root.querySelector('[data-mc-out="b"]');
    const cOut = root.querySelector('[data-mc-out="c"]');
    const readout = root.querySelector(".widget-readout");
    const resetBtn = root.querySelector(".btn-reset");

    function draw() {
      const b = parseInt(bSlider.value, 10);
      const c = parseInt(cSlider.value, 10);
      bOut.textContent = b;
      cOut.textContent = c;

      const n = b + c;
      const p = mcnemarExactP(b, c);
      const loTail = Math.min(b, c);
      const hiTail = Math.max(b, c);

      const W = canvas.width, H = canvas.height;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, W, H);

      const padL = 44, padR = 20, padT = 30, padB = 40;
      const plotW = W - padL - padR, plotH = H - padT - padB;

      if (n === 0) {
        ctx.fillStyle = "#4a5263";
        ctx.font = "600 14px system-ui, sans-serif";
        ctx.fillText("Zero disagreements (b + c = 0): both models made identical predictions (p = 1.0000).", padL, H / 2);
      } else {
        // Show centered window around n/2 covering at least +-4 SD and both b, c
        const sd = Math.sqrt(n) / 2;
        const xMin = Math.max(0, Math.min(loTail - 3, Math.floor(n / 2 - 4 * sd)));
        const xMax = Math.min(n, Math.max(hiTail + 3, Math.ceil(n / 2 + 4 * sd)));
        const span = Math.max(1, xMax - xMin + 1);
        const bw = plotW / span;

        let maxProb = 0;
        const probs = [];
        for (let i = xMin; i <= xMax; i++) {
          const pr = Math.exp(logFact(n) - logFact(i) - logFact(n - i) - n * Math.LN2);
          probs.push({ i, pr });
          if (pr > maxProb) maxProb = pr;
        }

        // Draw bars: red for BOTH tails (<= loTail or >= hiTail), soft blue for middle
        probs.forEach((pt, idx) => {
          const h = (pt.pr / maxProb) * (plotH - 12);
          const inTail = pt.i <= loTail || pt.i >= hiTail;
          ctx.fillStyle = inTail ? "#c8102e" : "#9bc0e6";
          ctx.fillRect(padL + idx * bw + 0.5, padT + plotH - h, Math.max(1.5, bw - 1), h);
        });

        // Axis
        ctx.strokeStyle = "#8a94a6";
        ctx.beginPath();
        ctx.moveTo(padL, padT + plotH);
        ctx.lineTo(padL + plotW, padT + plotH);
        ctx.stroke();

        // Direct labels
        ctx.fillStyle = "#c8102e";
        ctx.font = "700 12px system-ui, sans-serif";
        ctx.fillText("Shaded red = BOTH tails (≤ " + loTail + " and ≥ " + hiTail + " out of " + n + " flips)", padL + 4, 20);

        ctx.fillStyle = "#4a5263";
        ctx.font = "600 11px system-ui, sans-serif";
        ctx.textAlign = "center";
        const step = Math.max(1, Math.ceil(span / 8));
        for (let i = xMin; i <= xMax; i += step) {
          const x = padL + (i - xMin + 0.5) * bw;
          ctx.fillText(String(i), x, padT + plotH + 16);
        }
        ctx.fillText("Heads out of n = b + c = " + n + " fair coin flips (two-sided test)", padL + plotW / 2, H - 6);
        ctx.textAlign = "left";
      }

      const diffPP = ((c - b) / 4502 * 100);
      const verdict = p < 0.05
        ? "<span class='tag tag-noise'>p &lt; 0.05 (unlikely by coin flip)</span>"
        : "<span class='tag tag-test'>p ≥ 0.05 (could be chance)</span>";
      readout.innerHTML =
        "<b>Disagreements:</b> Model 1 only right <code>b = " + b + "</code>, Model 2 only right <code>c = " + c + "</code> " +
        "(total <code>b + c = " + n + "</code>; net gap on 4,502 val images = <b>" + (diffPP >= 0 ? "+" : "") + diffPP.toFixed(2) + " pp</b>).<br>" +
        "<b>Exact two-sided McNemar p-value:</b> <code style='font-size:1.05em'><b>p = " + p.toFixed(4) + "</b></code> " + verdict +
        " <span style='color:#4a5263'>(Illustrative numbers; close calls &lt; 1 pp still get 5 seeds.)</span>";
    }

    [bSlider, cSlider].forEach(el => el.addEventListener("input", draw));
    if (resetBtn) resetBtn.addEventListener("click", () => { bSlider.value = "46"; cSlider.value = "68"; draw(); });
    draw();
  }

  /* =====================================================================
     16. CONCEPT LIBRARY WIDGETS (7 NEW INTERACTIVE EXPLORABLES)
     ===================================================================== */

  // Helper: Wilson & Wald 95% CI (z = 1.959963984540054)
  const Z95 = 1.959963984540054;
  function waldInterval(k, n, z = Z95) {
    const p = k / n;
    const se = Math.sqrt((p * (1 - p)) / n);
    return { p, lo: p - z * se, hi: p + z * se, se };
  }
  function wilsonInterval(k, n, z = Z95) {
    const p = k / n;
    const z2 = z * z;
    const denom = 1 + z2 / n;
    const center = (p + z2 / (2 * n)) / denom;
    const half = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / denom;
    return { p, lo: center - half, hi: center + half, center, half };
  }

  // Concept Widget 1: Sampling Simulator (SE shrinks as 1 / sqrt(n))
  function initSamplingSim(root) {
    const canvas = root.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    const nSlider = root.querySelector('[data-samp="n"]');
    const pSlider = root.querySelector('[data-samp="p"]');
    const nOut = root.querySelector('[data-samp-out="n"]');
    const pOut = root.querySelector('[data-samp-out="p"]');
    const resampleBtn = root.querySelector('[data-action="resample"]');
    const resetBtn = root.querySelector(".btn-reset");
    const readout = root.querySelector(".widget-readout");

    let runSeed = 3007;

    function draw() {
      const n = parseInt(nSlider.value, 10);
      const pPct = parseInt(pSlider.value, 10);
      const p = pPct / 100;
      nOut.textContent = n.toLocaleString();
      pOut.textContent = pPct + "%";

      const rng = mulberry32(runSeed + n * 13 + pPct * 7);
      const se = Math.sqrt((p * (1 - p)) / n);
      const draws = [];
      // 200 simulated sample proportions using exact binomial for n <= 400 else Box-Muller exact normal+continuity
      for (let m = 0; m < 200; m++) {
        let phat;
        if (n <= 400) {
          let hits = 0;
          for (let i = 0; i < n; i++) if (rng() < p) hits++;
          phat = hits / n;
        } else {
          const u1 = Math.max(1e-12, rng()), u2 = rng();
          const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
          const k = Math.max(0, Math.min(n, Math.round(n * p + z * Math.sqrt(n * p * (1 - p)))));
          phat = k / n;
        }
        draws.push(phat * 100);
      }

      const mean = draws.reduce((a, b) => a + b, 0) / draws.length;
      const empSD = Math.sqrt(draws.reduce((a, b) => a + (b - mean) ** 2, 0) / draws.length);

      const W = canvas.width, H = canvas.height;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, W, H);

      // Left panel: histogram of 200 sample accuracies on fixed window [pPct - 12, pPct + 12]
      const padL = 44, padT = 32, padB = 40, plotW = 470, plotH = H - padT - padB;
      const minX = Math.max(0, pPct - 10), maxX = Math.min(100, pPct + 10);
      const nBins = 24;
      const counts = new Array(nBins).fill(0);
      draws.forEach(v => {
        const idx = Math.floor(((v - minX) / (maxX - minX)) * nBins);
        if (idx >= 0 && idx < nBins) counts[idx]++;
      });
      const maxC = Math.max(20, ...counts);

      ctx.strokeStyle = "#8a94a6";
      ctx.beginPath();
      ctx.moveTo(padL, padT); ctx.lineTo(padL, padT + plotH);
      ctx.lineTo(padL + plotW, padT + plotH);
      ctx.stroke();

      const bw = plotW / nBins;
      for (let i = 0; i < nBins; i++) {
        const h = (counts[i] / maxC) * (plotH - 12);
        ctx.fillStyle = "rgba(0, 90, 181, 0.72)";
        ctx.fillRect(padL + i * bw + 1, padT + plotH - h, bw - 2, h);
      }
      // True p vertical line
      const px = padL + ((pPct - minX) / (maxX - minX)) * plotW;
      ctx.strokeStyle = "#c8102e";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(px, padT); ctx.lineTo(px, padT + plotH); ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "#1b202b";
      ctx.font = "700 12.5px system-ui, sans-serif";
      ctx.fillText("200 simulated sample accuracies (fixed ±10 pp scale)", padL, 20);
      ctx.fillStyle = "#4a5263";
      ctx.font = "600 11px system-ui, sans-serif";
      ctx.textAlign = "center";
      for (let d = -8; d <= 8; d += 4) {
        const v = pPct + d;
        if (v >= minX && v <= maxX) {
          ctx.fillText(v + "%", padL + ((v - minX) / (maxX - minX)) * plotW, padT + plotH + 16);
        }
      }
      ctx.fillText("Sample accuracy p̂ (red dashed = true p)", padL + plotW / 2, H - 7);
      ctx.textAlign = "left";

      // Right panel: 1/sqrt(n) decay curve
      const rL = 560, rW = W - rL - 22;
      ctx.strokeStyle = "#8a94a6";
      ctx.beginPath();
      ctx.moveTo(rL, padT); ctx.lineTo(rL, padT + plotH);
      ctx.lineTo(rL + rW, padT + plotH);
      ctx.stroke();
      ctx.fillStyle = "#1b202b";
      ctx.font = "700 12px system-ui, sans-serif";
      ctx.fillText("SE = √(p(1−p)/n) vs n", rL, 20);

      const maxSE = Math.sqrt((p * (1 - p)) / 100) * 100;
      const xR = nv => rL + ((nv - 100) / (10000 - 100)) * rW;
      const yR = sv => padT + plotH - (Math.min(maxSE, sv) / maxSE) * (plotH - 12);

      ctx.strokeStyle = "#005ab5";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let nv = 100; nv <= 10000; nv += 100) {
        const sv = Math.sqrt((p * (1 - p)) / nv) * 100;
        const x = xR(nv), y = yR(sv);
        if (nv === 100) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.fillStyle = "#c8102e";
      ctx.beginPath();
      ctx.arc(xR(n), yR(se * 100), 6, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = "#4a5263";
      ctx.font = "600 11px system-ui, sans-serif";
      ctx.fillText("n=100", rL, padT + plotH + 16);
      ctx.textAlign = "right";
      ctx.fillText("10,000", rL + rW, padT + plotH + 16);
      ctx.textAlign = "left";

      readout.innerHTML =
        "At <b>n = " + n.toLocaleString() + "</b>, true <b>p = " + pPct + "%</b>: " +
        "Theoretical <b>SE = " + (se * 100).toFixed(2) + " pp</b> · " +
        "Simulated SD across 200 draws = <b>" + empSD.toFixed(2) + " pp</b> · " +
        "95% CI half-width ≈ <b>±" + (1.96 * se * 100).toFixed(2) + " pp</b>.";
    }

    [nSlider, pSlider].forEach(el => el.addEventListener("input", draw));
    if (resampleBtn) resampleBtn.addEventListener("click", () => { runSeed += 101; draw(); });
    if (resetBtn) resetBtn.addEventListener("click", () => { runSeed = 3007; nSlider.value = "4500"; pSlider.value = "85"; draw(); });
    draw();
  }

  // Concept Widget 2: Wald vs Wilson Interval Explorer.
  // When n or k changes, the Wilson bounds move because they are the two values of p where the
  // error |p̂ − p| meets the arch z·√(p(1−p)/n); Wald fixes the standard error at p̂, so its bounds
  // come from a flat band, sit symmetrically around p̂, can leave [0, 1], and vanish at k = 0 or n.
  // One state object (S) drives the SVG, the sliders, the candidate check, and the readout.
  let wwUid = 0;
  function initWaldWilson(root) {
    const ns = "http://www.w3.org/2000/svg";
    const uid = "ww" + (++wwUid);
    const host = root.querySelector(".ww-plot");
    const svg = root.querySelector("svg.ww-svg");
    const nSlider = root.querySelector('[data-ww="n"]');
    const kSlider = root.querySelector('[data-ww="k"]');
    const pSlider = root.querySelector('[data-ww="p"]');
    const nOut = root.querySelector('[data-ww-out="n"]');
    const kOut = root.querySelector('[data-ww-out="k"]');
    const pOut = root.querySelector('[data-ww-out="p"]');
    const chanceOut = root.querySelector('[data-ww-out="chance"]');
    const playBtn = root.querySelector("[data-ww-play]");
    const checkOut = root.querySelector(".ww-check");
    const readout = root.querySelector(".widget-readout");
    const resetBtn = root.querySelector(".btn-reset");
    const presetBtns = Array.from(root.querySelectorAll("[data-ww-preset]"));
    const CHANCE = TAU_THRESHOLDS.chance;
    const BASE = { n: 1050, k: 127 };
    const N_MAX = parseInt(nSlider.max, 10);
    const reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");

    const S = { n: BASE.n, k: BASE.k, cand: CHANCE, sweepFrom: null, playing: false };
    let raf = 0, pending = false;

    const signed = s => (s === "-0.00" ? "0.00" : s).replace(/^-/, "−");
    const pct = v => signed((v * 100).toFixed(2)) + "%";
    const pp = v => signed((v * 100).toFixed(2)) + " pp";
    const PHAT = '<math><mover accent="true"><mi>p</mi><mo>^</mo></mover></math>';
    const MI = s => "<math><mi>" + s + "</mi></math>";
    const seAt = (p, n) => Math.sqrt(Math.max(0, p * (1 - p)) / n);

    function intervals() {
      const wi = wilsonInterval(S.k, S.n), wa = waldInterval(S.k, S.n);
      // Displayed Wilson bounds are clamped like wilson_ci in notebooks/02_split.ipynb (rounding only).
      return { ph: S.k / S.n, wi, wa, waHalf: Z95 * wa.se, lo: Math.max(0, wi.lo), hi: Math.min(1, wi.hi) };
    }
    function domain() {
      const I = intervals();
      const lo = Math.min(I.wi.lo, I.wa.lo), hi = Math.max(I.wi.hi, I.wa.hi);
      const span = Math.max(hi - lo, 1e-6);
      return [Math.max(lo - 0.45 * span, -0.2), Math.min(hi + 0.45 * span, 1.2)];
    }
    function candRange() {
      const [a, b] = domain();
      return [Math.max(0, a), Math.min(1, b)];
    }
    function landmarks() {
      const [c0, c1] = candRange();
      const I = intervals();
      const pts = [c0, c1, I.wi.lo, I.wi.hi, I.ph, I.wa.lo, I.wa.hi, CHANCE]
        .filter(v => v >= c0 - 1e-15 && v <= c1 + 1e-15);
      return Array.from(new Set(pts.map(v => +v.toPrecision(15)))).sort((a, b) => a - b);
    }
    function niceStep(span, target) {
      const raw = span / Math.max(1, target);
      const e = Math.pow(10, Math.floor(Math.log10(raw)));
      for (const m of [1, 2, 2.5, 5, 10]) if (m * e >= raw) return m * e;
      return 10 * e;
    }
    const decFor = step => Math.max(0, Math.ceil(-Math.log10(step * 100) - 1e-9));

    function el(tag, attrs, parent, text) {
      const node = document.createElementNS(ns, tag);
      Object.keys(attrs || {}).forEach(a => node.setAttribute(a, attrs[a]));
      if (text !== undefined) node.textContent = text;
      if (parent) parent.appendChild(node);
      return node;
    }
    function hatP(parent, x, y) {
      el("text", { x, y, class: "ww-it", "text-anchor": "middle" }, parent, "p");
      el("path", { d: "M" + (x - 3) + "," + (y - 10) + " L" + x + "," + (y - 13) + " L" + (x + 3) + "," + (y - 10), class: "ww-hat" }, parent);
    }

    function renderSvg() {
      const W = Math.max(280, Math.floor(host.clientWidth)), H = 300;
      const T = 26, B = 196, L = 44, R = W - 12;
      const rowWi = B + 58, rowWa = B + 84;
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      svg.setAttribute("width", W);
      svg.setAttribute("height", H);
      svg.textContent = "";

      const I = intervals(), n = S.n, ph = I.ph;
      const [x0, x1] = domain();
      const xs = v => L + (v - x0) / (x1 - x0) * (R - L);
      const yMax = 1.45 * Math.max(ph - I.wi.lo, I.wi.hi - ph, I.waHalf, 1e-9);
      const ys = d => B - d / yMax * (B - T);

      const defs = el("defs", null, svg);
      const clip = el("clipPath", { id: uid + "-clip" }, defs);
      el("rect", { x: L, y: T - 2, width: R - L, height: B - T + 2 }, clip);
      const pat = el("pattern", { id: uid + "-hatch", width: 6, height: 6, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, defs);
      el("line", { x1: 0, y1: 0, x2: 0, y2: 6, class: "ww-hatch" }, pat);

      // Impossible rates
      const imp = (a, b, label) => {
        const xa = xs(a), xb = xs(b);
        el("rect", { x: xa, y: T, width: xb - xa, height: rowWa + 12 - T, fill: "url(#" + uid + "-hatch)" }, svg);
        if (xb - xa >= 44) el("text", { x: (xa + xb) / 2, y: T + 14, "text-anchor": "middle", class: "ww-imp-lab" }, svg, label);
      };
      if (x0 < 0) imp(x0, 0, "p < 0");
      if (x1 > 1) imp(1, x1, "p > 1");

      // Axes
      const ystep = niceStep(yMax, 4), yd = decFor(ystep);
      for (let v = 0; v <= yMax + 1e-12; v += ystep) {
        el("line", { x1: L, x2: R, y1: ys(v), y2: ys(v), class: "ww-grid" }, svg);
        el("text", { x: L - 6, y: ys(v) + 4, "text-anchor": "end" }, svg, (v * 100).toFixed(yd));
      }
      el("text", { x: 11, y: (T + B) / 2, "text-anchor": "middle", transform: "rotate(-90 11 " + (T + B) / 2 + ")" }, svg, "distance (pp)");
      const xstep = niceStep(x1 - x0, Math.floor((R - L) / 62)), xd = decFor(xstep);
      for (let v = Math.ceil(x0 / xstep - 1e-9) * xstep; v <= x1 + 1e-12; v += xstep) {
        el("line", { x1: xs(v), x2: xs(v), y1: B, y2: B + 4, class: "ww-axis" }, svg);
        el("text", { x: xs(v), y: B + 16, "text-anchor": "middle" }, svg, signed((v * 100).toFixed(xd)) + "%");
      }
      el("line", { x1: L, x2: R, y1: B, y2: B, class: "ww-axis" }, svg);
      el("line", { x1: L, x2: L, y1: T, y2: B, class: "ww-axis" }, svg);
      el("text", { x: R, y: B + 32, "text-anchor": "end" }, svg, "candidate true rate p");

      // Curves, clipped to the plot
      const g = el("g", { "clip-path": "url(#" + uid + "-clip)" }, svg);
      const lens = [];
      for (let i = 0; i <= 90; i++) {
        const p = I.wi.lo + (I.wi.hi - I.wi.lo) * i / 90;
        lens.push(xs(p) + "," + ys(Z95 * seAt(p, n)));
      }
      lens.push(xs(I.wi.hi) + "," + ys(I.wi.hi - ph), xs(ph) + "," + ys(0), xs(I.wi.lo) + "," + ys(ph - I.wi.lo));
      el("polygon", { points: lens.join(" "), class: "ww-lens" }, g);
      const d0 = Math.max(0, x0), d1 = Math.min(1, x1), arch = [];
      for (let i = 0; i <= 200; i++) {
        const p = d0 + (d1 - d0) * i / 200;
        arch.push(xs(p).toFixed(2) + "," + ys(Z95 * seAt(p, n)).toFixed(2));
      }
      el("polyline", { points: arch.join(" "), class: "ww-arch" }, g);
      el("line", { x1: L, x2: R, y1: ys(I.waHalf), y2: ys(I.waHalf), class: "ww-band" }, g);
      el("polyline", { points: [[xs(x0), ys(Math.abs(ph - x0))], [xs(ph), ys(0)], [xs(x1), ys(Math.abs(x1 - ph))]].map(q => q.join(",")).join(" "), class: "ww-err" }, g);

      // Chance line; its label sits on the side away from p̂, where the V is high above the axis
      if (CHANCE >= x0 && CHANCE <= x1) {
        const xc = xs(CHANCE);
        el("line", { x1: xc, x2: xc, y1: T, y2: rowWa + 12, class: "ww-chance" }, svg);
        let right = CHANCE >= ph;
        if (right && R - xc < 48) right = false;
        if (!right && xc - L < 48) right = true;
        el("text", { x: xc + (right ? 4 : -4), y: B - 7, "text-anchor": right ? "start" : "end", class: "ww-chance-lab" }, svg, "chance");
      }
      const xph = xs(ph);
      el("line", { x1: xph, x2: xph, y1: T - 4, y2: B, class: "ww-phat" }, svg);
      hatP(svg, xph, T - 8);

      // Interval rows
      el("text", { x: 4, y: rowWi + 4, class: "ww-rowlab ww-rowlab-wi" }, svg, "Wilson");
      el("text", { x: 4, y: rowWa + 4, class: "ww-rowlab ww-rowlab-wa" }, svg, "Wald");
      const bar = (lo, hi, y, cls) => {
        el("line", { x1: xs(lo), x2: xs(hi), y1: y, y2: y, class: "ww-bar " + cls }, svg);
        el("line", { x1: xs(lo), x2: xs(lo), y1: y - 7, y2: y + 7, class: "ww-cap " + cls }, svg);
        el("line", { x1: xs(hi), x2: xs(hi), y1: y - 7, y2: y + 7, class: "ww-cap " + cls }, svg);
      };
      bar(I.wi.lo, I.wi.hi, rowWi, "ww-wi");
      if (I.waHalf > 0) bar(I.wa.lo, I.wa.hi, rowWa, "ww-wa");
      else {
        el("path", { d: "M" + (xph - 5) + "," + rowWa + " L" + xph + "," + (rowWa - 6) + " L" + (xph + 5) + "," + rowWa + " L" + xph + "," + (rowWa + 6) + " Z", class: "ww-zero" }, svg);
        const right = xph < (L + R) / 2;
        el("text", { x: xph + (right ? 10 : -10), y: rowWa + 4, "text-anchor": right ? "start" : "end", class: "ww-zero-lab" }, svg, "zero width");
      }
      if (S.sweepFrom !== null) {
        const a = Math.max(S.sweepFrom, I.wi.lo), b = Math.min(S.cand, I.wi.hi);
        if (b > a) el("line", { x1: xs(a), x2: xs(b), y1: rowWi - 10, y2: rowWi - 10, class: "ww-sweep" }, svg);
      }

      // Rays from the crossings down to the bars, then the crossing dots on top
      [I.wi.lo, I.wi.hi].forEach(v => el("line", { x1: xs(v), x2: xs(v), y1: ys(Math.abs(ph - v)), y2: rowWi - 7, class: "ww-ray ww-wi" }, svg));
      if (I.waHalf > 0) [I.wa.lo, I.wa.hi].forEach(v => el("line", { x1: xs(v), x2: xs(v), y1: ys(I.waHalf), y2: rowWa - 7, class: "ww-ray ww-wa" }, svg));
      [I.wa.lo, I.wa.hi].forEach(v => el("circle", { cx: xs(v), cy: ys(Math.abs(ph - v)), r: 4, class: "ww-dot ww-wa" }, svg));
      [I.wi.lo, I.wi.hi].forEach(v => el("circle", { cx: xs(v), cy: ys(Math.abs(ph - v)), r: 4.5, class: "ww-dot ww-wi" }, svg));

      // Candidate p: the gap between the V and the arch decides whether p is kept
      const c = S.cand, xc = xs(c), err = Math.abs(ph - c), archC = Z95 * seAt(c, n);
      el("line", { x1: xc, x2: xc, y1: T, y2: rowWa + 12, class: "ww-cursor" }, svg);
      el("line", { x1: xc, x2: xc, y1: Math.max(T, ys(err)), y2: Math.max(T, ys(archC)), class: err <= archC ? "ww-gap-in" : "ww-gap-out" }, svg);
      if (ys(err) >= T) el("circle", { cx: xc, cy: ys(err), r: 3.5, class: "ww-dot ww-ink" }, svg);
      if (ys(archC) >= T) el("circle", { cx: xc, cy: ys(archC), r: 3.5, class: "ww-dot ww-wi" }, svg);
    }

    function renderText() {
      const I = intervals(), c = S.cand;
      const err = Math.abs(I.ph - c), archC = Z95 * seAt(c, S.n);
      const inWi = err <= archC, inWa = err <= I.waHalf;
      pOut.textContent = pct(c);
      const [c0, c1] = candRange();
      pSlider.value = String(Math.round((c - c0) / (c1 - c0) * 1000));
      checkOut.innerHTML =
        MI("p") + " = " + pct(c) + ": error " + pp(err) + " vs " + MI("z") + "·SE(" + MI("p") + ") = " + pp(archC) + " → " +
        (inWi ? "<b class='ww-in'>inside Wilson</b>" : "<b class='ww-out'>outside Wilson</b>") +
        ". Wald compares the same error with " + MI("z") + "·SE(" + PHAT + ") = " + pp(I.waHalf) + " → " +
        (inWa ? "<b class='ww-in'>inside Wald</b>." : "<b class='ww-out'>outside Wald</b>.");
    }

    function renderReadout() {
      const I = intervals();
      const spill = I.wa.lo < 0 || I.wa.hi > 1;
      const collapsed = I.waHalf === 0;
      const has = (lo, hi) => (lo <= CHANCE && CHANCE <= hi ? "contains" : "excludes") + " chance " + pct(CHANCE);
      readout.innerHTML =
        "<b>Observed proportion:</b> <code>" + S.k.toLocaleString("en-US") + " / " + S.n.toLocaleString("en-US") + " = " + pct(I.ph) + "</code><br>" +
        "<span class='tag tag-train'>Wilson 95% CI</span> <code>[" + pct(I.lo) + ", " + pct(I.hi) + "]</code>, width " + pp(I.hi - I.lo) + ", " + has(I.lo, I.hi) + "<br>" +
        "<span class='tag tag-val'>Wald 95% CI</span> <code>[" + pct(I.wa.lo) + ", " + pct(I.wa.hi) + "]</code>, width " + pp(I.wa.hi - I.wa.lo) + ", " + has(I.wa.lo, I.wa.hi) +
        (collapsed ? " <span class='tag tag-noise'>Collapses to zero width</span>" : spill ? " <span class='tag tag-noise'>Spills outside [0%, 100%]</span>" : "");
    }

    function syncControls() {
      nSlider.value = String(S.n);
      kSlider.max = String(S.n);
      kSlider.value = String(S.k);
      nOut.textContent = S.n.toLocaleString("en-US");
      kOut.textContent = S.k.toLocaleString("en-US");
      presetBtns.forEach(btn => {
        const [k, n] = btn.dataset.wwPreset.split(",").map(Number);
        const on = k === S.k && n === S.n;
        btn.classList.toggle("active", on);
        btn.setAttribute("aria-pressed", String(on));
      });
      playBtn.disabled = reduceMQ.matches;
      playBtn.textContent = S.playing ? "Pause" : "Play";
      playBtn.setAttribute("aria-pressed", String(S.playing));
    }

    function renderAll() {
      renderSvg(); renderText(); renderReadout(); syncControls();
    }
    function schedule() {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => { pending = false; renderAll(); });
    }

    function stopSweep() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      S.playing = false;
    }
    function setNK(n, k, cand) {
      stopSweep();
      S.n = Math.min(N_MAX, Math.max(1, Math.round(n) || 1));
      S.k = Math.min(S.n, Math.max(0, Math.round(k) || 0));
      S.sweepFrom = null;
      const [c0, c1] = candRange();
      if (cand !== undefined) S.cand = cand;
      if (!(S.cand >= c0 && S.cand <= c1)) S.cand = S.k / S.n;
      schedule();
    }
    function startSweep() {
      if (reduceMQ.matches) return;
      const [c0, c1] = candRange();
      S.playing = true; S.sweepFrom = c0; S.cand = c0;
      const t0 = performance.now(), dur = 4000;
      const step = t => {
        if (!S.playing) return;
        const u = Math.min(1, Math.max(0, (t - t0) / dur));
        S.cand = c0 + (c1 - c0) * u;
        renderSvg(); renderText();
        if (u < 1) raf = requestAnimationFrame(step);
        else { S.playing = false; raf = 0; syncControls(); }
      };
      raf = requestAnimationFrame(step);
      syncControls();
    }
    function stepCand(dir) {
      stopSweep();
      const lm = landmarks();
      if (dir > 0) { const nx = lm.find(v => v > S.cand + 1e-12); if (nx !== undefined) S.cand = nx; }
      else { const pv = lm.slice().reverse().find(v => v < S.cand - 1e-12); if (pv !== undefined) S.cand = pv; }
      schedule();
    }
    function candFromPointer(ev) {
      const r = svg.getBoundingClientRect();
      const [x0, x1] = domain(), [c0, c1] = candRange();
      const L = 44, R = r.width - 12;
      const v = x0 + (ev.clientX - r.left - L) / (R - L) * (x1 - x0);
      S.cand = Math.min(c1, Math.max(c0, v));
      schedule();
    }

    nSlider.addEventListener("input", () => setNK(parseInt(nSlider.value, 10), S.k));
    kSlider.addEventListener("input", () => setNK(S.n, parseInt(kSlider.value, 10)));
    pSlider.addEventListener("input", () => {
      stopSweep();
      const [c0, c1] = candRange();
      S.cand = c0 + (c1 - c0) * parseInt(pSlider.value, 10) / 1000;
      schedule();
    });
    presetBtns.forEach(btn => btn.addEventListener("click", () => {
      const [k, n] = btn.dataset.wwPreset.split(",").map(Number);
      setNK(n, k, CHANCE);
    }));
    root.querySelectorAll("[data-ww-step]").forEach(btn => btn.addEventListener("click", () => stepCand(Number(btn.dataset.wwStep))));
    playBtn.addEventListener("click", () => { if (S.playing) { stopSweep(); syncControls(); } else startSweep(); });
    if (resetBtn) resetBtn.addEventListener("click", () => setNK(BASE.n, BASE.k, CHANCE));

    let dragging = false;
    host.addEventListener("pointerdown", ev => { stopSweep(); dragging = true; host.setPointerCapture(ev.pointerId); candFromPointer(ev); });
    host.addEventListener("pointermove", ev => { if (dragging) candFromPointer(ev); });
    host.addEventListener("pointerup", () => { dragging = false; });
    host.addEventListener("pointercancel", () => { dragging = false; });
    host.addEventListener("keydown", ev => {
      if (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return;
      ev.preventDefault();
      stopSweep();
      const [c0, c1] = candRange();
      S.cand = Math.min(c1, Math.max(c0, S.cand + (ev.key === "ArrowRight" ? 1 : -1) * (c1 - c0) / 100));
      schedule();
    });
    reduceMQ.addEventListener("change", () => { if (reduceMQ.matches) stopSweep(); syncControls(); });
    if (typeof ResizeObserver === "function") new ResizeObserver(() => schedule()).observe(host);

    if (chanceOut) chanceOut.textContent = pct(CHANCE);
    root.wwState = S;
    renderAll();
  }

  // Concept Widget 3: Small 1-D DFT Explorer (N = 8 real signal -> conjugate symmetric |X[k]|)
  function dft1dMag(samples) {
    const N = samples.length;
    const mags = [];
    for (let k = 0; k < N; k++) {
      let re = 0, im = 0;
      for (let n = 0; n < N; n++) {
        const ang = -2 * Math.PI * k * n / N;
        re += samples[n] * Math.cos(ang);
        im += samples[n] * Math.sin(ang);
      }
      mags.push(Math.hypot(re, im));
    }
    return mags;
  }

  // When the reader drags any sample, |X[k]| and |X[8 − k]| move together, because x[n] is real:
  // every term x[n]·e^(−i2π(8 − k)n/8) is the complex conjugate of the matching term for k, so the
  // two running sums are mirror images across the real axis. One state object (S) drives the three
  // SVG panels, the term check, and the readout.
  let dftUid = 0;
  function initDft1d(root) {
    const sigSvg = root.querySelector(".dft-sig");
    const magSvg = root.querySelector(".dft-mag");
    const planeSvg = root.querySelector(".dft-plane");
    const readout = root.querySelector(".widget-readout");
    const checkOut = root.querySelector(".dft-check");
    const playBtn = root.querySelector("[data-dft-play]");
    const resetBtn = root.querySelector(".btn-reset");
    const presetBtns = Array.from(root.querySelectorAll("[data-dft-preset]"));
    const kBtns = Array.from(root.querySelectorAll("[data-dft-k]"));
    const N = 8, H = Math.SQRT1_2;
    const PRESETS = {
      cos1: [1, H, 0, -H, -1, -H, 0, H],
      dc: [1, 1, 1, 1, 1, 1, 1, 1],
      cos2: [1, 0, -1, 0, 1, 0, -1, 0],
      spike: [1, 0, 0, 0, 0, 0, 0, 0],
      nyquist: [1, -1, 1, -1, 1, -1, 1, -1]
    };
    const S = { x: PRESETS.cos1.slice(), preset: "cos1", k: 1, step: N, frac: 0, playing: false };
    const uid = "dft" + (++dftUid);
    let raf = 0, seed = 3007;
    const pairOf = k => Math.min(k, N - k);
    const term = (n, k) => { const a = -2 * Math.PI * k * n / N; return [S.x[n] * Math.cos(a), S.x[n] * Math.sin(a)]; };
    function chain(k) {
      const pts = [[0, 0]];
      for (let n = 0; n < N; n++) { const t = term(n, k), p = pts[n]; pts.push([p[0] + t[0], p[1] + t[1]]); }
      return pts;
    }
    const cplx = p => w3Num(p[0], 2) + (p[1] < -0.005 ? " − " : " + ") + Math.abs(p[1]).toFixed(2) + "i";
    const mX = (k, abs) => w3Math((abs ? "<mo>|</mo>" : "") + "<mi>X</mi><mo>[</mo><mn>" + k + "</mn><mo>]</mo>" + (abs ? "<mo>|</mo>" : ""));

    // Signal panel: persistent stems and dots so a focused dot keeps focus while it moves.
    const SL = 40, SR = 332, STOP = 42, SMID = 112, SBOT = 182;
    const slot = (SR - SL) / N;
    const sx = n => SL + (n + 0.5) * slot;
    const sy = v => SMID - v * (SMID - STOP);
    w3Text(sigSvg, 8, 18, ["Real signal ", ["x", "it"], "[", ["n", "it"], "]: drag a dot"], { class: "dft-title" });
    [1, 0, -1].forEach(v => {
      w3El("line", { x1: SL, x2: SR, y1: sy(v), y2: sy(v), class: v === 0 ? "dft-axis" : "dft-guide" }, sigSvg);
      w3Text(sigSvg, SL - 8, sy(v) + 4, w3Num(v, 0), { class: "dft-tick", "text-anchor": "end" });
    });
    const stems = [], dots = [], vals = [];
    for (let n = 0; n < N; n++) {
      w3Text(sigSvg, sx(n), SBOT + 26, [["n", "it"], "=" + n], { class: "dft-tick", "text-anchor": "middle" });
      stems.push(w3El("line", { x1: sx(n), x2: sx(n), y1: sy(0), y2: sy(0), class: "dft-stem" }, sigSvg));
      vals.push(w3El("text", { x: sx(n), y: 0, class: "dft-val", "text-anchor": "middle" }, sigSvg));
      dots.push(w3El("circle", { cx: sx(n), cy: sy(0), r: 7, class: "dft-dot", tabindex: 0, role: "slider", "data-n": n, "aria-label": "Sample x[" + n + "]", "aria-valuemin": -1, "aria-valuemax": 1 }, sigSvg));
    }

    function renderSig() {
      S.x.forEach((v, n) => {
        const y = sy(v);
        stems[n].setAttribute("y2", y.toFixed(1));
        dots[n].setAttribute("cy", y.toFixed(1));
        dots[n].setAttribute("aria-valuenow", v.toFixed(2));
        vals[n].setAttribute("y", (v >= 0 ? y - 12 : y + 21).toFixed(1));
        vals[n].textContent = w3Num(v, 2);
      });
    }

    function renderMag(mags) {
      magSvg.textContent = "";
      w3Text(magSvg, 8, 18, ["|", ["X", "it"], "[", ["k", "it"], "]|: mirror pairs always match"], { class: "dft-title" });
      const L = 40, R = 332, base = 146, top = 46, sw = (R - L) / N, scale = (base - top) / 8;
      const bx = k => L + (k + 0.5) * sw;
      [4, 8].forEach(v => {
        w3El("line", { x1: L, x2: R, y1: base - v * scale, y2: base - v * scale, class: "dft-guide" }, magSvg);
        w3Text(magSvg, L - 8, base - v * scale + 4, String(v), { class: "dft-tick", "text-anchor": "end" });
      });
      w3El("line", { x1: L, x2: R, y1: base, y2: base, class: "dft-axis" }, magSvg);
      const sel = [S.k, (N - S.k) % N];
      mags.forEach((m, k) => {
        const h = m * scale, on = sel.includes(k);
        w3El("rect", { x: bx(k) - 11, y: base - h, width: 22, height: Math.max(h, 0.01), class: "dft-bar dft-p" + pairOf(k) + (on ? " on" : "") }, magSvg);
        w3Text(magSvg, bx(k), base - h - 5, m.toFixed(2), { class: "dft-val" + (on ? " on" : ""), "text-anchor": "middle" });
        w3Text(magSvg, bx(k), base + 16, [["k", "it"], "=" + k], { class: "dft-tick" + (on ? " on" : ""), "text-anchor": "middle" });
        w3El("rect", { x: L + k * sw, y: top - 10, width: sw, height: base - top + 30, class: "dft-hit", "data-k": k }, magSvg);
      });
      [1, 2, 3].forEach(p => {
        const y0 = base + 24, d = 8 + 7 * (4 - p);
        w3El("path", { d: "M" + bx(p) + "," + y0 + " C" + bx(p) + "," + (y0 + d) + " " + bx(N - p) + "," + (y0 + d) + " " + bx(N - p) + "," + y0, class: "dft-arc dft-s" + p }, magSvg);
      });
      [0, 4].forEach(k => w3Text(magSvg, bx(k), base + 64, "self", { class: "dft-self", "text-anchor": "middle" }));
    }

    function renderPlane() {
      planeSvg.textContent = "";
      const k = S.k, kk = (N - k) % N, self = k === kk, p = pairOf(k);
      const defs = w3El("defs", null, planeSvg);
      const mk = w3El("marker", { id: uid + "-arr", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 8, markerHeight: 8, markerUnits: "userSpaceOnUse", orient: "auto-start-reverse" }, defs);
      w3El("path", { d: "M0,0 L10,5 L0,10 z", class: "dft-head dft-p" + p }, mk);
      w3Text(planeSvg, 8, 18, ["Running sums: ", ["X", "it"], "[" + k + "] solid"].concat(self ? [] : [", ", ["X", "it"], "[" + kk + "] dashed"]), { class: "dft-title" });
      const A = chain(k), B = chain(kk);
      const Rm = Math.max(1, ...A.map(q => Math.hypot(q[0], q[1])));
      const cx = 170, cy = 136, R = 88, sc = R / Rm;
      const P = q => [cx + q[0] * sc, cy - q[1] * sc];
      w3El("line", { x1: cx - R - 22, x2: cx + R + 22, y1: cy, y2: cy, class: "dft-axis" }, planeSvg);
      w3El("line", { x1: cx, x2: cx, y1: cy - R - 12, y2: cy + R + 12, class: "dft-axis" }, planeSvg);
      w3Text(planeSvg, cx + R + 22, cy + 16, "Re", { class: "dft-tick", "text-anchor": "end" });
      w3Text(planeSvg, cx + 6, cy - R - 2, "Im", { class: "dft-tick" });
      w3Text(planeSvg, 8, 244, "axis scale: ±" + Rm.toFixed(2), { class: "dft-tick" });
      if (S.step === N) {
        const r = Math.hypot(A[N][0], A[N][1]) * sc;
        if (r > 0.5) w3El("circle", { cx, cy, r: r.toFixed(1), class: "dft-radius" }, planeSvg);
      }
      const draw = (pts, cls) => {
        for (let n = 0; n <= Math.min(S.step, N - 1); n++) {
          const f = n < S.step ? 1 : S.frac;
          const a = pts[n], b = pts[n + 1];
          if (f <= 0 || Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-9) continue;
          const e = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
          const pa = P(a), pe = P(e);
          w3El("line", { x1: pa[0].toFixed(1), y1: pa[1].toFixed(1), x2: pe[0].toFixed(1), y2: pe[1].toFixed(1), class: cls + (n === S.step - 1 ? " cur" : ""), "marker-end": "url(#" + uid + "-arr)" }, planeSvg);
        }
      };
      if (!self) draw(B, "dft-chain dft-chain-b dft-s" + p);
      draw(A, "dft-chain dft-chain-a dft-s" + p);
      const ea = P(A[S.step]), eb = P(B[S.step]);
      const flat = Math.abs(A[S.step][1]) < 1e-9;
      if (!self) w3El("circle", { cx: eb[0], cy: eb[1], r: 4, class: "dft-end-b dft-s" + p }, planeSvg);
      w3El("circle", { cx: ea[0], cy: ea[1], r: 4.5, class: "dft-end dft-p" + p }, planeSvg);
      const lab = (q, kq, below) => w3Text(planeSvg, q[0] + 7, q[1] + (below ? 16 : -7), [["X", "it"], "[" + kq + "]"], { class: "dft-endlab dft-t" + p });
      lab(ea, k, !flat && A[S.step][1] < 0);
      if (!self) lab(eb, kk, flat || B[S.step][1] < 0);
    }

    function renderCheck() {
      const k = S.k, kk = (N - k) % N;
      if (S.step === 0) { checkOut.innerHTML = "Press <b>Play</b> or <b>Next term</b> to add the 8 terms one at a time."; return; }
      const n = S.step - 1, a = term(n, k), b = term(n, kk), A = chain(k)[S.step], B = chain(kk)[S.step];
      const ex = kq => w3Math("<mi>x</mi><mo>[</mo><mn>" + n + "</mn><mo>]</mo><msup><mi>e</mi><mrow><mo>−</mo><mi>i</mi><mn>2</mn><mi>π</mi><mo>·</mo><mn>" + kq + "</mn><mo>·</mo><mn>" + n + "</mn><mo>/</mo><mn>8</mn></mrow></msup>");
      const head = "After term " + w3Math("<mi>n</mi><mo>=</mo><mn>" + n + "</mn>") + ": " + ex(k) + " = <code>" + cplx(a) + "</code>";
      checkOut.innerHTML = k === kk
        ? head + ". For " + w3Math("<mi>k</mi><mo>=</mo><mn>" + k + "</mn>") + " every term is real, so " + mX(k) + " is its own partner. Running sum: <code>" + cplx(A) + "</code>."
        : head + "; for " + w3Math("<mi>k</mi><mo>=</mo><mn>" + kk + "</mn>") + " the term is <code>" + cplx(b) + "</code>, its complex conjugate. Running sums: " + mX(k) + " = <code>" + cplx(A) + "</code>, " + mX(kk) + " = <code>" + cplx(B) + "</code>" + (S.step === N ? ", equal in length." : ".");
    }

    function renderReadout(mags) {
      const X0 = chain(0)[N][0], X4 = chain(4)[N][0];
      readout.innerHTML = "<b>Mirror pairs:</b> " +
        [1, 2, 3].map(q => mX(q, true) + " = <code>" + mags[q].toFixed(2) + "</code> and " + mX(N - q, true) + " = <code>" + mags[N - q].toFixed(2) + "</code>").join(" · ") +
        ". <b>Self-paired:</b> " + mX(0) + " = <code>" + w3Num(X0, 2) + "</code> (sum of the samples) and " + mX(4) + " = <code>" + w3Num(X4, 2) + "</code> (alternating sum), both real. " +
        "Only " + w3Math("<mi>k</mi><mo>=</mo><mn>0</mn><mo>,</mo><mo>…</mo><mo>,</mo><mn>4</mn>") + " (5 of 8 bins) are free; on a 32 × 32 spectrum the same rule leaves <b>514 of 1,024</b> pixels.";
    }

    function syncControls() {
      presetBtns.forEach(b => { const on = b.dataset.dftPreset === S.preset; b.classList.toggle("active", on); b.setAttribute("aria-pressed", String(on)); });
      kBtns.forEach(b => { const on = Number(b.dataset.dftK) === S.k; b.classList.toggle("active", on); b.setAttribute("aria-pressed", String(on)); });
      playBtn.disabled = W3_REDUCED.matches;
      playBtn.textContent = S.playing ? "Pause" : "Play";
      playBtn.setAttribute("aria-pressed", String(S.playing));
    }
    function render() {
      const mags = dft1dMag(S.x);
      renderSig(); renderMag(mags); renderPlane(); renderCheck(); renderReadout(mags); syncControls();
    }

    function stopPlay() { if (raf) cancelAnimationFrame(raf); raf = 0; S.playing = false; S.frac = 0; }
    function startPlay() {
      if (W3_REDUCED.matches) return;
      if (S.step >= N) S.step = 0;
      S.playing = true; S.frac = 0;
      let t0 = performance.now();
      const per = 650;
      const tick = now => {
        if (!S.playing) return;
        let u = (now - t0) / per;
        let advanced = false;
        while (u >= 1 && S.step < N) { S.step++; t0 += per; u -= 1; advanced = true; }
        if (S.step >= N) { stopPlay(); render(); return; }
        S.frac = u;
        renderPlane();
        if (advanced) renderCheck();
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      render();
    }
    function setSamples(x, preset) { stopPlay(); S.x = x; S.preset = preset; S.step = N; render(); }
    function setSample(n, v) {
      const x = S.x.slice();
      x[n] = Math.max(-1, Math.min(1, Math.round(v * 20) / 20));
      setSamples(x, null);
    }

    let drag = -1;
    sigSvg.addEventListener("pointerdown", ev => {
      const p = w3Point(sigSvg, ev);
      const n = Math.floor((p.x - SL) / slot);
      if (n < 0 || n >= N) return;
      drag = n;
      sigSvg.setPointerCapture(ev.pointerId);
      setSample(n, (SMID - p.y) / (SMID - STOP));
    });
    sigSvg.addEventListener("pointermove", ev => { if (drag >= 0) setSample(drag, (SMID - w3Point(sigSvg, ev).y) / (SMID - STOP)); });
    sigSvg.addEventListener("pointerup", () => { drag = -1; });
    sigSvg.addEventListener("pointercancel", () => { drag = -1; });
    sigSvg.addEventListener("keydown", ev => {
      const n = Number(ev.target.getAttribute && ev.target.getAttribute("data-n"));
      if (!(n >= 0)) return;
      const d = { ArrowUp: 0.05, ArrowDown: -0.05, PageUp: 0.25, PageDown: -0.25 }[ev.key];
      if (d !== undefined) { ev.preventDefault(); setSample(n, S.x[n] + d); return; }
      const m = { ArrowLeft: -1, ArrowRight: 1 }[ev.key];
      if (m !== undefined) { ev.preventDefault(); dots[(n + m + N) % N].focus(); }
    });
    magSvg.addEventListener("click", ev => {
      const k = ev.target.getAttribute && ev.target.getAttribute("data-k");
      if (k !== null && k !== undefined) { stopPlay(); S.k = Number(k); S.step = N; render(); }
    });
    kBtns.forEach(b => b.addEventListener("click", () => { stopPlay(); S.k = Number(b.dataset.dftK); S.step = N; render(); }));
    presetBtns.forEach(b => b.addEventListener("click", () => {
      const key = b.dataset.dftPreset;
      if (key === "random") {
        const rng = mulberry32(seed++);
        setSamples(Array.from({ length: N }, () => Math.round((rng() * 2 - 1) * 20) / 20), "random");
      } else setSamples(PRESETS[key].slice(), key);
    }));
    root.querySelectorAll("[data-dft-step]").forEach(b => b.addEventListener("click", () => {
      stopPlay();
      S.step = Math.max(0, Math.min(N, S.step + Number(b.dataset.dftStep)));
      render();
    }));
    playBtn.addEventListener("click", () => { if (S.playing) { stopPlay(); render(); } else startPlay(); });
    W3_REDUCED.addEventListener("change", () => { if (W3_REDUCED.matches) stopPlay(); render(); });
    if (resetBtn) resetBtn.addEventListener("click", () => { seed = 3007; S.k = 1; setSamples(PRESETS.cos1.slice(), "cos1"); });
    root.dftState = S;
    render();
  }

  // Concept Widget 4: 2-D PCA Demo (point cloud + exact covariance & eigenvectors)
  function pca2dStats(pts) {
    const n = pts.length;
    const mx = pts.reduce((a, p) => a + p[0], 0) / n;
    const my = pts.reduce((a, p) => a + p[1], 0) / n;
    let sxx = 0, syy = 0, sxy = 0;
    pts.forEach(p => {
      const dx = p[0] - mx, dy = p[1] - my;
      sxx += dx * dx; syy += dy * dy; sxy += dx * dy;
    });
    sxx /= (n - 1); syy /= (n - 1); sxy /= (n - 1);
    const tr = sxx + syy;
    const disc = Math.sqrt(Math.max(0, (sxx - syy) ** 2 + 4 * sxy * sxy));
    const l1 = (tr + disc) / 2;
    const l2 = Math.max(0, (tr - disc) / 2);
    let v1x = sxy, v1y = l1 - sxx;
    if (Math.hypot(v1x, v1y) < 1e-9) { v1x = sxx >= syy ? 1 : 0; v1y = sxx >= syy ? 0 : 1; }
    const norm = Math.hypot(v1x, v1y);
    v1x /= norm; v1y /= norm;
    const v2x = -v1y, v2y = v1x;
    return { mx, my, sxx, syy, sxy, l1, l2, v1: [v1x, v1y], v2: [v2x, v2y], share1: l1 / (l1 + l2) };
  }

  // When the reader turns the candidate line w, the spread of the projected points traces wᵀSw:
  // it peaks at λ1 exactly when w lies along PC1 and bottoms out at λ2 along PC2, because PC1 is
  // defined as the unit direction of largest projected variance. w and −w are the same line, so
  // the curve repeats every 180° and an eigenvector's sign cannot matter.
  let pcaUid = 0;
  function initPca2d(root) {
    const scat = root.querySelector(".pca-scatter");
    const curve = root.querySelector(".pca-curve");
    const angSlider = root.querySelector('[data-pca="angle"]');
    const spreadSlider = root.querySelector('[data-pca="spread"]');
    const candSlider = root.querySelector('[data-pca="cand"]');
    const angOut = root.querySelector('[data-pca-out="angle"]');
    const spreadOut = root.querySelector('[data-pca-out="spread"]');
    const candOut = root.querySelector('[data-pca-out="cand"]');
    const presetBtns = Array.from(root.querySelectorAll("[data-pca-preset]"));
    const playBtn = root.querySelector("[data-pca-play]");
    const checkOut = root.querySelector(".pca-check");
    const readout = root.querySelector(".widget-readout");
    const resetBtn = root.querySelector(".btn-reset");
    const RAD = Math.PI / 180;
    const uid = "pca" + (++pcaUid);
    const HAND = [[-2, -1], [-1, -1], [1, 1], [2, 1]];        // Section 7 of the Matrices & SVD page
    const PRE = { base: { tilt: 35, ratio: 3.5, mode: "cloud" }, round: { tilt: 35, ratio: 1, mode: "cloud" }, cigar: { tilt: 35, ratio: 6, mode: "cloud" }, hand: { tilt: 35, ratio: 3.5, mode: "hand" } };
    const S = { tilt: 35, ratio: 3.5, mode: "cloud", phi: 0, sweepFrom: null, playing: false };
    let raf = 0;

    // Fixed 60 standard normal 2-D base points (seeded once)
    const rng = mulberry32(3007);
    const basePts = [];
    for (let i = 0; i < 60; i++) {
      const g = () => Math.sqrt(-2 * Math.log(Math.max(1e-12, rng()))) * Math.cos(2 * Math.PI * rng());
      basePts.push([g(), g()]);
    }
    function points() {
      if (S.mode === "hand") return HAND;
      const c = Math.cos(S.tilt * RAD), s = Math.sin(S.tilt * RAD);
      return basePts.map(([u, v]) => { const su = u * 1.6, sv = v * (1.6 / S.ratio); return [c * su - s * sv, s * su + c * sv]; });
    }
    const varAt = (st, deg) => { const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD); return st.sxx * c * c + 2 * st.sxy * c * s + st.syy * s * s; };
    const angOf = v => (((Math.atan2(v[1], v[0]) / RAD) % 180) + 180) % 180;
    const signFix = v => (Math.abs(v[0]) > 1e-12 ? (v[0] < 0 ? [-v[0], -v[1]] : v) : [0, Math.abs(v[1])]);
    function niceUp(v) {
      const e = Math.pow(10, Math.floor(Math.log10(v)));
      for (const m of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * e >= v) return m * e;
      return 10 * e;
    }

    const SC = { cx: 170, cy: 158, s: 32 };
    function renderScatter(P, st) {
      scat.textContent = "";
      const defs = w3El("defs", null, scat);
      const clip = w3El("clipPath", { id: uid + "-clip" }, defs);
      w3El("rect", { x: 1, y: 28, width: 338, height: 270 }, clip);
      [["b", "pca-head1"], ["o", "pca-head2"]].forEach(([id, cls]) => {
        const m = w3El("marker", { id: uid + "-" + id, viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: "auto-start-reverse" }, defs);
        w3El("path", { d: "M0,0 L10,5 L0,10 z", class: cls }, m);
      });
      w3Text(scat, 8, 18, ["Project every point onto the line ", ["w", "b"]], { class: "pca-title" });
      const g = w3El("g", { "clip-path": "url(#" + uid + "-clip)" }, scat);
      const toS = q => [SC.cx + q[0] * SC.s, SC.cy - q[1] * SC.s];
      w3El("line", { x1: 0, x2: 340, y1: SC.cy, y2: SC.cy, class: "pca-grid" }, g);
      w3El("line", { x1: SC.cx, x2: SC.cx, y1: 28, y2: 300, class: "pca-grid" }, g);
      const m = [st.mx, st.my], ms = toS(m);
      [[st.v1, st.l1, "pca-pc1", "b", "1"], [st.v2, st.l2, "pca-pc2", "o", "2"]].forEach(([v, lam, cls, mid, sub]) => {
        const half = Math.min(128, 2 * Math.sqrt(lam) * SC.s + 10) / SC.s;
        const a = toS([m[0] - half * v[0], m[1] - half * v[1]]), b = toS([m[0] + half * v[0], m[1] + half * v[1]]);
        w3El("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: cls, "marker-start": "url(#" + uid + "-" + mid + ")", "marker-end": "url(#" + uid + "-" + mid + ")" }, g);
        w3Text(scat, b[0] + (v[0] >= 0 ? 6 : -6), b[1] + (v[1] >= 0 ? -6 : 14), ["±", ["v", "b"], [sub, "sub"]], { class: cls + "-lab", "text-anchor": v[0] >= 0 ? "start" : "end" });
      });
      const w = [Math.cos(S.phi * RAD), Math.sin(S.phi * RAD)];
      const c0 = toS([m[0] - 12 * w[0], m[1] - 12 * w[1]]), c1 = toS([m[0] + 12 * w[0], m[1] + 12 * w[1]]);
      w3El("line", { x1: c0[0], y1: c0[1], x2: c1[0], y2: c1[1], class: "pca-cand" }, g);
      P.forEach(q => {
        const t = (q[0] - m[0]) * w[0] + (q[1] - m[1]) * w[1];
        const f = toS([m[0] + t * w[0], m[1] + t * w[1]]), qs = toS(q);
        w3El("line", { x1: qs[0], y1: qs[1], x2: f[0], y2: f[1], class: "pca-res" }, g);
        w3El("circle", { cx: f[0], cy: f[1], r: 2.6, class: "pca-foot" }, g);
      });
      P.forEach(q => { const qs = toS(q); w3El("circle", { cx: qs[0], cy: qs[1], r: S.mode === "hand" ? 5 : 3.4, class: "pca-pt" }, g); });
      w3El("circle", { cx: ms[0], cy: ms[1], r: 3.5, class: "pca-mean" }, g);
      const hd = toS([m[0] + 116 / SC.s * w[0], m[1] + 116 / SC.s * w[1]]);
      w3El("circle", { cx: hd[0], cy: hd[1], r: 8, class: "pca-handle" }, g);
      w3Text(scat, hd[0] + (w[0] >= 0 ? -10 : 10), hd[1] - 12, [["w", "b"]], { class: "pca-cand-lab", "text-anchor": "middle" });
    }

    function renderCurve(st) {
      curve.textContent = "";
      w3Text(curve, 8, 18, ["Spread of the projections: ", ["w", "b"], ["⊤", "sup"], ["S", "it"], ["w", "b"]], { class: "pca-title" });
      const L = 50, R = 326, T = 46, B = 250, ymax = niceUp(st.l1 * 1.12);
      const X = d => L + d / 180 * (R - L), Y = v => B - v / ymax * (B - T);
      [0, ymax / 2, ymax].forEach(v => {
        w3El("line", { x1: L, x2: R, y1: Y(v), y2: Y(v), class: "pca-grid" }, curve);
        w3Text(curve, L - 6, Y(v) + 4, v.toFixed(ymax < 1 ? 2 : 1), { class: "pca-tick", "text-anchor": "end" });
      });
      [0, 45, 90, 135, 180].forEach(d => {
        w3El("line", { x1: X(d), x2: X(d), y1: B, y2: B + 4, class: "pca-axis" }, curve);
        w3Text(curve, X(d), B + 17, d + "°", { class: "pca-tick", "text-anchor": "middle" });
      });
      w3El("line", { x1: L, x2: R, y1: B, y2: B, class: "pca-axis" }, curve);
      w3Text(curve, R, B + 34, ["angle ", ["φ", "it"], " of the line ", ["w", "b"], " (0° and 180°: same line)"], { class: "pca-tick", "text-anchor": "end" });
      const phi1 = angOf(st.v1), phi2 = (phi1 + 90) % 180;
      w3El("line", { x1: L, x2: R, y1: Y(st.l1), y2: Y(st.l1), class: "pca-guide1" }, curve);
      w3El("line", { x1: L, x2: R, y1: Y(st.l2), y2: Y(st.l2), class: "pca-guide2" }, curve);
      const pts = [];
      for (let d = 0; d <= 180; d++) pts.push(X(d).toFixed(1) + "," + Y(varAt(st, d)).toFixed(1));
      w3El("polyline", { points: pts.join(" "), class: "pca-curve-line" }, curve);
      if (S.sweepFrom !== null && S.phi > S.sweepFrom) {
        const tr = [];
        for (let d = S.sweepFrom; d <= S.phi; d += 1) tr.push(X(d).toFixed(1) + "," + Y(varAt(st, d)).toFixed(1));
        tr.push(X(S.phi).toFixed(1) + "," + Y(varAt(st, S.phi)).toFixed(1));
        w3El("polyline", { points: tr.join(" "), class: "pca-trace" }, curve);
      }
      w3El("circle", { cx: X(phi1), cy: Y(st.l1), r: 5, class: "pca-max" }, curve);
      w3El("circle", { cx: X(phi2), cy: Y(st.l2), r: 5, class: "pca-min" }, curve);
      const lx = X(phi1) > (L + R) / 2 ? X(phi1) - 8 : X(phi1) + 8, la = X(phi1) > (L + R) / 2 ? "end" : "start";
      w3Text(curve, lx, Y(st.l1) - 8, ["PC1: ", ["λ", "it"], ["1", "sub"], " = " + st.l1.toFixed(4)], { class: "pca-pc1-lab", "text-anchor": la });
      const lx2 = X(phi2) > (L + R) / 2 ? X(phi2) - 8 : X(phi2) + 8, la2 = X(phi2) > (L + R) / 2 ? "end" : "start";
      w3Text(curve, lx2, Y(st.l2) - 8, ["PC2: ", ["λ", "it"], ["2", "sub"], " = " + st.l2.toFixed(4)], { class: "pca-pc2-lab", "text-anchor": la2 });
      const v = varAt(st, S.phi);
      w3El("line", { x1: X(S.phi), x2: X(S.phi), y1: T - 6, y2: B, class: "pca-cursor" }, curve);
      w3El("circle", { cx: X(S.phi), cy: Y(v), r: 4.5, class: "pca-now" }, curve);
    }

    function renderText(st) {
      const total = st.l1 + st.l2, v = varAt(st, S.phi), phi1 = angOf(st.v1);
      const w = [Math.cos(S.phi * RAD), Math.sin(S.phi * RAD)], v1 = signFix(st.v1);
      const mn = x => "<mn>" + w3Num(x, 4) + "</mn>";
      const wSw = w3Math("<msup><mi mathvariant='bold'>w</mi><mo>⊤</mo></msup><mi>S</mi><mi mathvariant='bold'>w</mi>");
      checkOut.innerHTML = "Line at " + w3Math("<mi>φ</mi>") + " = <code>" + S.phi.toFixed(Number.isInteger(S.phi) ? 0 : 1) + "°</code>: " + w3Math("<mi mathvariant='bold'>w</mi>") +
        " = <code>(" + w3Num(w[0], 3) + ", " + w3Num(w[1], 3) + ")</code>, spread " + wSw + " = <code>" + v.toFixed(4) + "</code>, which is <code>" + (100 * v / total).toFixed(2) +
        "%</code> of the total. The largest spread, " + w3Math("<msub><mi>λ</mi><mn>1</mn></msub>") + " = <code>" + st.l1.toFixed(4) + "</code>, is at <code>" + phi1.toFixed(1) + "°</code>.";
      const ratio = st.l2 > 0 ? st.l1 / st.l2 : Infinity;
      readout.innerHTML = "<b>Sample covariance</b> " + w3Math("<mi>S</mi><mo>=</mo><mrow><mo>[</mo><mtable><mtr><mtd>" + mn(st.sxx) + "</mtd><mtd>" + mn(st.sxy) + "</mtd></mtr><mtr><mtd>" + mn(st.sxy) + "</mtd><mtd>" + mn(st.syy) + "</mtd></mtr></mtable><mo>]</mo></mrow>") +
        " from " + (S.mode === "hand" ? "the 4 points of the Section 7 hand check" : "60 points") + ". " +
        w3Math("<msub><mi>λ</mi><mn>1</mn></msub>") + " = <code>" + st.l1.toFixed(4) + "</code>, " + w3Math("<msub><mi>λ</mi><mn>2</mn></msub>") + " = <code>" + st.l2.toFixed(4) + "</code>; PC1 keeps <b>" + (100 * st.share1).toFixed(2) + "%</b> of the variance. " +
        w3Math("<msub><mi mathvariant='bold'>v</mi><mn>1</mn></msub>") + " = <code>±(" + w3Num(v1[0], 4) + ", " + w3Num(v1[1], 4) + ")</code>: either sign spans the same axis, and " +
        w3Math("<msub><mi mathvariant='bold'>v</mi><mn>1</mn></msub><mo>·</mo><msub><mi mathvariant='bold'>v</mi><mn>2</mn></msub><mo>=</mo><mn>0</mn>") + "." +
        (ratio < 2 ? " <b>Nearly round:</b> the two eigenvalues are close, so the curve is almost flat and PC1's direction is set by which points happened to be sampled." : "");
    }

    function syncControls() {
      angSlider.value = String(S.tilt); spreadSlider.value = String(S.ratio); candSlider.value = String(Math.round(S.phi));
      angOut.textContent = S.tilt + "°";
      spreadOut.textContent = S.ratio.toFixed(1) + "×";
      candOut.textContent = S.phi.toFixed(Number.isInteger(S.phi) ? 0 : 1) + "°";
      presetBtns.forEach(b => {
        const p = PRE[b.dataset.pcaPreset];
        const on = p.mode === S.mode && (S.mode === "hand" || (p.tilt === S.tilt && p.ratio === S.ratio));
        b.classList.toggle("active", on);
        b.setAttribute("aria-pressed", String(on));
      });
      playBtn.disabled = W3_REDUCED.matches;
      playBtn.textContent = S.playing ? "Pause" : "Play";
      playBtn.setAttribute("aria-pressed", String(S.playing));
    }
    function render() {
      const P = points(), st = pca2dStats(P);
      renderScatter(P, st); renderCurve(st); renderText(st); syncControls();
    }
    function stopPlay() { if (raf) cancelAnimationFrame(raf); raf = 0; S.playing = false; }
    function setPhi(d) { stopPlay(); S.sweepFrom = null; S.phi = Math.max(0, Math.min(180, d)); render(); }
    function startPlay() {
      if (W3_REDUCED.matches) return;
      S.playing = true; S.sweepFrom = 0; S.phi = 0;
      const t0 = performance.now(), dur = 4500;
      const tick = now => {
        if (!S.playing) return;
        const u = Math.min(1, (now - t0) / dur);
        S.phi = 180 * u;
        render();
        if (u < 1) raf = requestAnimationFrame(tick); else { S.playing = false; raf = 0; syncControls(); }
      };
      raf = requestAnimationFrame(tick);
      syncControls();
    }
    function stepLandmark(dir) {
      const st = pca2dStats(points()), p1 = angOf(st.v1), p2 = (p1 + 90) % 180;
      const lm = Array.from(new Set([0, 45, 90, 135, 180, p1, p2].map(v => +v.toFixed(6)))).sort((a, b) => a - b);
      const nx = dir > 0 ? lm.find(v => v > S.phi + 1e-6) : lm.slice().reverse().find(v => v < S.phi - 1e-6);
      if (nx !== undefined) setPhi(nx);
    }
    function applyPreset(key) {
      stopPlay();
      const p = PRE[key];
      S.tilt = p.tilt; S.ratio = p.ratio; S.mode = p.mode; S.phi = 0; S.sweepFrom = null;
      render();
    }

    angSlider.addEventListener("input", () => { stopPlay(); S.mode = "cloud"; S.tilt = parseInt(angSlider.value, 10); S.sweepFrom = null; render(); });
    spreadSlider.addEventListener("input", () => { stopPlay(); S.mode = "cloud"; S.ratio = parseFloat(spreadSlider.value); S.sweepFrom = null; render(); });
    candSlider.addEventListener("input", () => setPhi(parseFloat(candSlider.value)));
    presetBtns.forEach(b => b.addEventListener("click", () => applyPreset(b.dataset.pcaPreset)));
    root.querySelectorAll("[data-pca-step]").forEach(b => b.addEventListener("click", () => stepLandmark(Number(b.dataset.pcaStep))));
    playBtn.addEventListener("click", () => { if (S.playing) { stopPlay(); syncControls(); } else startPlay(); });
    let dragging = false;
    const fromPointer = ev => {
      const p = w3Point(scat, ev), st = pca2dStats(points());
      const dx = p.x - (SC.cx + st.mx * SC.s), dy = (SC.cy - st.my * SC.s) - p.y;
      if (Math.hypot(dx, dy) < 6) return;
      setPhi(Math.round((((Math.atan2(dy, dx) / RAD) % 180) + 180) % 180));
    };
    scat.addEventListener("pointerdown", ev => { dragging = true; scat.setPointerCapture(ev.pointerId); fromPointer(ev); });
    scat.addEventListener("pointermove", ev => { if (dragging) fromPointer(ev); });
    scat.addEventListener("pointerup", () => { dragging = false; });
    scat.addEventListener("pointercancel", () => { dragging = false; });
    W3_REDUCED.addEventListener("change", () => { if (W3_REDUCED.matches) stopPlay(); syncControls(); });
    if (resetBtn) resetBtn.addEventListener("click", () => applyPreset("base"));
    root.pcaState = S;
    render();
  }

  // Concept Widget 5: Confusion Matrix -> Accuracy vs Macro-F1 Calculator
  function cmMetrics(mat) {
    const K = mat.length;
    let total = 0, correct = 0;
    const perClass = [];
    for (let i = 0; i < K; i++) {
      let rowSum = 0, colSum = 0;
      for (let j = 0; j < K; j++) {
        rowSum += mat[i][j];
        colSum += mat[j][i];
        total += mat[i][j];
      }
      const tp = mat[i][i];
      correct += tp;
      const prec = colSum > 0 ? tp / colSum : 0;
      const rec = rowSum > 0 ? tp / rowSum : 0;
      const f1 = (prec + rec) > 0 ? (2 * prec * rec) / (prec + rec) : 0;
      perClass.push({ tp, support: rowSum, pred: colSum, prec, rec, f1 });
    }
    const accuracy = total > 0 ? correct / total : 0;
    const macroF1 = perClass.reduce((a, c) => a + c.f1, 0) / K;
    return { total, correct, accuracy, macroF1, perClass };
  }

  function initCmCalc(root) {
    const inputs = Array.from(root.querySelectorAll("input[data-cm]"));
    const readout = root.querySelector(".widget-readout");
    const resetBtn = root.querySelector(".btn-reset");
    const names = ["Class a", "Class b", "Class c"];

    function draw() {
      const mat = [[0,0,0],[0,0,0],[0,0,0]];
      inputs.forEach(inp => {
        const [r, c] = inp.dataset.cm.split(",").map(Number);
        mat[r][c] = Math.max(0, parseInt(inp.value, 10) || 0);
      });
      const res = cmMetrics(mat);
      const rows = res.perClass.map((c, i) =>
        "<tr><td><b>" + names[i] + "</b></td><td class='num'>" + c.support + "</td>" +
        "<td class='num'>" + (c.prec * 100).toFixed(1) + "%</td>" +
        "<td class='num'>" + (c.rec * 100).toFixed(1) + "%</td>" +
        "<td class='num'><b>" + (c.f1 * 100).toFixed(1) + "%</b></td></tr>"
      ).join("");
      readout.innerHTML =
        "<div style='margin-bottom:8px'><span class='tag tag-train'>Overall Accuracy: " + (res.accuracy * 100).toFixed(2) + "%</span> " +
        "<span class='tag tag-val'>Macro-F1: " + (res.macroF1 * 100).toFixed(2) + "%</span> " +
        "(gap = <b>" + ((res.accuracy - res.macroF1) * 100).toFixed(2) + " pp</b>, total <code>n = " + res.total + "</code>)</div>" +
        "<div class='table-wrap'><table><tr><th>Class</th><th class='num'>Support</th><th class='num'>Precision</th><th class='num'>Recall</th><th class='num'>F1</th></tr>" + rows + "</table></div>";
    }

    inputs.forEach(i => i.addEventListener("input", draw));
    root.querySelectorAll("[data-cm-preset]").forEach(btn => {
      btn.addEventListener("click", () => {
        const vals = btn.dataset.cmPreset.split(",");
        inputs.forEach((inp, idx) => { inp.value = vals[idx]; });
        draw();
      });
    });
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        const def = [88, 7, 5, 6, 86, 8, 5, 6, 89];
        inputs.forEach((inp, idx) => { inp.value = String(def[idx]); });
        draw();
      });
    }
    draw();
  }

  // Concept Widget 6: Hash Avalanche Demo (256-bit flip grid)
  function initHashAvalanche(root) {
    const inA = root.querySelector('[data-av="a"]');
    const inB = root.querySelector('[data-av="b"]');
    const grid = root.querySelector(".avalanche-grid");
    const readout = root.querySelector(".widget-readout");
    const resetBtn = root.querySelector(".btn-reset");

    function hexToBits(hex) {
      let bits = "";
      for (let i = 0; i < hex.length; i++) bits += parseInt(hex[i], 16).toString(2).padStart(4, "0");
      return bits;
    }

    async function render() {
      const ha = await sha256Hex(inA.value);
      const hb = await sha256Hex(inB.value);
      const ba = hexToBits(ha), bb = hexToBits(hb);
      let flips = 0;
      let html = "";
      for (let i = 0; i < 256; i++) {
        const diff = ba[i] !== bb[i];
        if (diff) flips++;
        html += '<div class="av-bit ' + (diff ? "av-flip" : "av-same") + '" title="Bit ' + i + ': ' + ba[i] + ' vs ' + bb[i] + '">' + bb[i] + "</div>";
      }
      grid.innerHTML = html;
      readout.innerHTML =
        "<div><b>Input A:</b> <code>" + ha + "</code></div>" +
        "<div><b>Input B:</b> <code>" + hb + "</code></div>" +
        "<div style='margin-top:6px'><span class='tag tag-noise'>Bits flipped: " + flips + " / 256 (" + (flips / 256 * 100).toFixed(1) + "%)</span> " +
        "(ideal avalanche expectation = 128 / 256 = 50.0%, SD = 8 bits).</div>";
    }

    [inA, inB].forEach(el => el.addEventListener("input", render));
    if (resetBtn) resetBtn.addEventListener("click", () => { inA.value = "3007:0"; inB.value = "3007:1"; render(); });
    render();
  }

  // Concept Widget 7: Pareto Front Scatter (illustrative models)
  function paretoNonDominated(models) {
    return models.map((m, i) => {
      const domBy = [];
      models.forEach((o, j) => {
        if (i === j) return;
        const noWorse = o.acc >= m.acc && o.params <= m.params;
        const strictlyBetter = o.acc > m.acc || o.params < m.params;
        if (noWorse && strictlyBetter) domBy.push(o.name);
      });
      return { ...m, dominatedBy: domBy, onFront: domBy.length === 0 };
    });
  }

  function initParetoScatter(root) {
    const svg = root.querySelector("svg.pareto-svg");
    const readout = root.querySelector(".widget-readout");
    const resetBtn = root.querySelector(".btn-reset");

    // Clearly labelled illustrative candidate models
    const MODELS = paretoNonDominated([
      { name: "Tiny-12k",   params: 12,  acc: 84.5 },
      { name: "Small-28k",  params: 28,  acc: 88.2 },
      { name: "Slim-45k",   params: 45,  acc: 89.6 },
      { name: "Mid-85k",    params: 85,  acc: 90.2 },
      { name: "Heavy-220k", params: 220, acc: 90.4 },
      { name: "Bloated-A",  params: 95,  acc: 88.0 },
      { name: "Bloated-B",  params: 160, acc: 89.3 },
      { name: "Slow-C",     params: 60,  acc: 87.2 }
    ]);

    let selected = "Bloated-A";

    function draw() {
      const ns = "http://www.w3.org/2000/svg";
      const el = (tag, attrs, text) => {
        const node = document.createElementNS(ns, tag);
        Object.keys(attrs || {}).forEach(k => node.setAttribute(k, attrs[k]));
        if (text !== undefined) node.textContent = text;
        return node;
      };
      svg.innerHTML = "";
      const W = 760, H = 260, padL = 58, padR = 26, padT = 26, padB = 44;
      const plotW = W - padL - padR, plotH = H - padT - padB;
      const xOf = p => padL + (p / 240) * plotW;
      const yOf = a => padT + plotH - ((a - 83) / 8.5) * plotH;

      // Grid
      [84, 86, 88, 90].forEach(a => {
        const y = yOf(a);
        svg.appendChild(el("line", { x1: padL, y1: y, x2: padL + plotW, y2: y, stroke: "#e4eaf2" }));
        svg.appendChild(el("text", { x: padL - 8, y: y + 4, "text-anchor": "end", fill: "#4a5263", "font-size": 11 }, a + "%"));
      });
      [0, 50, 100, 150, 200].forEach(p => {
        const x = xOf(p);
        svg.appendChild(el("text", { x, y: padT + plotH + 16, "text-anchor": "middle", fill: "#4a5263", "font-size": 11 }, p + "k"));
      });
      svg.appendChild(el("line", { x1: padL, y1: padT, x2: padL, y2: padT + plotH, stroke: "#8a94a6" }));
      svg.appendChild(el("line", { x1: padL, y1: padT + plotH, x2: padL + plotW, y2: padT + plotH, stroke: "#8a94a6" }));

      // Highlight dominance region of selected model if dominated (up-left = higher acc & fewer params)
      const selObj = MODELS.find(m => m.name === selected) || MODELS[0];
      svg.appendChild(el("rect", {
        x: padL, y: padT,
        width: Math.max(0, xOf(selObj.params) - padL),
        height: Math.max(0, yOf(selObj.acc) - padT),
        fill: selObj.onFront ? "rgba(30, 107, 67, 0.08)" : "rgba(200, 16, 46, 0.09)",
        "pointer-events": "none"
      }));

      // Pareto front staircase line
      const front = MODELS.filter(m => m.onFront).sort((a, b) => a.params - b.params);
      const pts = front.map(m => xOf(m.params) + "," + yOf(m.acc)).join(" ");
      svg.appendChild(el("polyline", { points: pts, fill: "none", stroke: "#005ab5", "stroke-width": 2.2, "stroke-dasharray": "5,3" }));
      svg.appendChild(el("text", { x: padL + 6, y: 16, fill: "#005ab5", "font-size": 11.5, "font-weight": 700 }, "Illustrative models · Blue dashed = Pareto front (non-dominated)"));

      MODELS.forEach(m => {
        const cx = xOf(m.params), cy = yOf(m.acc);
        const isSel = m.name === selected;
        const isDomOfSel = selObj.dominatedBy.includes(m.name);
        const col = m.onFront ? "#005ab5" : "#c8102e";

        const g = el("g", {
          class: "tau-bin-hit",
          tabindex: "0",
          role: "button",
          "aria-label": m.name + ": " + m.params + "k params, " + m.acc + "% accuracy, " + (m.onFront ? "Pareto front" : "Dominated")
        });
        g.appendChild(el("circle", { cx, cy, r: 14, fill: "transparent" }));
        g.appendChild(el("circle", {
          cx, cy,
          r: isSel ? 8.5 : (isDomOfSel ? 7.5 : 6),
          fill: col,
          stroke: isSel ? "#1b202b" : (isDomOfSel ? "#1e6b43" : "#fff"),
          "stroke-width": isSel || isDomOfSel ? 2.5 : 1.5
        }));
        const labelOffset = {
          "Slim-45k":   { dx: -6, dy: 19 },
          "Mid-85k":    { dx: -16, dy: 19 },
          "Heavy-220k": { dx: -44, dy: -11 }
        }[m.name] || { dx: 10, dy: 4 };
        g.appendChild(el("text", { x: cx + labelOffset.dx, y: cy + labelOffset.dy, fill: "#1b202b", "font-size": 11, "font-weight": isSel ? 700 : 500 }, m.name));
        const pick = () => { selected = m.name; draw(); };
        g.addEventListener("click", pick);
        g.addEventListener("focus", pick);
        g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
        svg.appendChild(g);
      });

      svg.appendChild(el("text", { x: padL + plotW / 2, y: H - 6, "text-anchor": "middle", fill: "#4a5263", "font-size": 11.5, "font-weight": 600 }, "Trainable parameters (thousands — lower is better) · Vertical axis = Val accuracy (higher is better)"));

      readout.innerHTML =
        "<b>Selected (illustrative): <code>" + selObj.name + "</code></b> — " +
        "<code>" + selObj.params + "k</code> params, <code>" + selObj.acc.toFixed(1) + "%</code> val accuracy. " +
        (selObj.onFront
          ? "<span class='tag tag-train'>ON PARETO FRONT</span> No other model in the shaded up-left region beats it on both accuracy and size."
          : "<span class='tag tag-noise'>DOMINATED</span> Strictly beaten on both accuracy AND parameter count by: <b>" + selObj.dominatedBy.join(", ") + "</b> (inside the red up-left region).");
    }

    if (resetBtn) resetBtn.addEventListener("click", () => { selected = "Bloated-A"; draw(); });
    draw();
  }

  /* =====================================================================
     17. BOOTSTRAP + EXPOSE PURE HELPERS FOR AUTOMATED CHECKS
     ===================================================================== */
  window.Project1Explainer = {
    sha256Hex,
    sha256FallbackHex,
    mcnemarExactP,
    waldInterval,
    wilsonInterval,
    dft1dMag,
    pca2dStats,
    cmMetrics,
    paretoNonDominated,
    SPLIT_STRATA,
    TAU_THRESHOLDS,
    CLASS_MEDIANS
  };

  document.addEventListener("DOMContentLoaded", () => {
    initGlossaryTooltips();
    initQuizzes();
    initConceptSearch();

    document.querySelectorAll("[data-widget]").forEach(el => {
      const kind = el.dataset.widget;
      if (kind === "pipeline")        initPipelineWidget(el);
      if (kind === "fourier-mixer")   initFourierMixer(el);
      if (kind === "symmetry-picker") initSymmetryPicker(el);
      if (kind === "angle-demo")      initAngleDemo(el);
      if (kind === "split-sim")       initSplitSimulator(el);
      if (kind === "ci-calc")         initCICalc(el);
      if (kind === "sha256-order")    initSha256Widget(el);
      if (kind === "tau-explorer")    initTauExplorer(el);
      if (kind === "mcnemar-demo")    initMcNemarDemo(el);
      if (kind === "sampling-sim")    initSamplingSim(el);
      if (kind === "wald-wilson")     initWaldWilson(el);
      if (kind === "dft-1d")          initDft1d(el);
      if (kind === "pca-2d")          initPca2d(el);
      if (kind === "cm-calc")         initCmCalc(el);
      if (kind === "hash-avalanche")  initHashAvalanche(el);
      if (kind === "pareto-scatter")  initParetoScatter(el);
    });
  });
})();
