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
    { cls: "e", median: 99.9,  group: "Near-vertical", inMirror: 7.0, nearHoriz: 7.4  },
    { cls: "c", median: 102.3, group: "Near-vertical", inMirror: 4.1, nearHoriz: 8.0  },
    { cls: "b", median: 114.9, group: "Intermediate",  inMirror: 4.7, nearHoriz: 9.1  },
    { cls: "g", median: 128.2, group: "Intermediate",  inMirror: 2.7, nearHoriz: 10.9 },
    { cls: "h", median: 137.3, group: "Diagonal",      inMirror: 4.6, nearHoriz: 18.2 },
    { cls: "f", median: 139.0, group: "Diagonal",      inMirror: 1.4, nearHoriz: 14.5 },
    { cls: "k", median: 139.6, group: "Diagonal",      inMirror: 2.6, nearHoriz: 16.8 },
    { cls: "a", median: 146.4, group: "Diagonal",      inMirror: 3.6, nearHoriz: 23.0 },
    { cls: "d", median: 150.7, group: "Diagonal",      inMirror: 4.2, nearHoriz: 26.2 }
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

  // Source: artifacts/split.json -> thresholds (derived on train only, n = 20,996; full precision)
  const TAU_THRESHOLDS = {
    chance: 0.1112371747518447,
    anchor: 0.7148028195846828,
    train_median: 1.7897010610635538,
    transition_low: 2.1633110901703367,
    tau: 2.759491471890194,
    bins: [
      { bin: 0, lower: 1.2769050143633587, upper: 1.5003860849784085, n: 1050, k: 730, rate: 0.6952380952380952, ci_low: 0.6667260857922438, ci_high: 0.7223267423806127, chi2: 931.7230378238648, chance_in: false },
      { bin: 1, lower: 1.5003860849784085, upper: 1.5509467007363409, n: 1050, k: 737, rate: 0.7019047619047619, ci_low: 0.6735419384634992, ci_high: 0.7287956204274549, chi2: 679.801291666013, chance_in: false },
      { bin: 2, lower: 1.5509467007363409, upper: 1.5867061291120679, n: 1050, k: 733, rate: 0.6980952380952381, ci_low: 0.6696463197102459, ci_high: 0.7250999644846524, chi2: 494.5195707757889, chance_in: false },
      { bin: 3, lower: 1.5867061291120679, upper: 1.6164721505231066, n: 1050, k: 751, rate: 0.7152380952380952, ci_low: 0.6871947131905202, ci_high: 0.7417123071366291, chi2: 362.24537625868453, chance_in: false },
      { bin: 4, lower: 1.6164721505231066, upper: 1.6462093021889113, n: 1049, k: 773, rate: 0.7368922783603432, ci_low: 0.7094167303622572, ci_high: 0.7626391483611152, chi2: 307.70716103897433, chance_in: false },
      { bin: 5, lower: 1.6462093021889113, upper: 1.6748533902997693, n: 1050, k: 752, rate: 0.7161904761904762, ci_low: 0.6881710089979252, ci_high: 0.7426338300032378, chi2: 229.44918911035992, chance_in: false },
      { bin: 6, lower: 1.6748533902997693, upper: 1.7025902612722434, n: 1050, k: 751, rate: 0.7152380952380952, ci_low: 0.6871947131905202, ci_high: 0.7417123071366291, chi2: 169.01311219229157, chance_in: false },
      { bin: 7, lower: 1.7025902612722434, upper: 1.7307641895339028, n: 1050, k: 773, rate: 0.7361904761904762, ci_low: 0.7087082911178811, ci_high: 0.7619507400375746, chi2: 127.68710640083161, chance_in: false },
      { bin: 8, lower: 1.7307641895339028, upper: 1.7594776927362434, n: 1049, k: 759, rate: 0.7235462345090562, ci_low: 0.6957029055614283, ci_high: 0.7497582757690779, chi2: 153.86008182227388, chance_in: false },
      { bin: 9, lower: 1.7594776927362434, upper: 1.7897010610635538, n: 1050, k: 745, rate: 0.7095238095238096, ci_low: 0.6813400355289182, ci_high: 0.7361800727541473, chi2: 113.11248619778087, chance_in: false },
      { bin: 10, lower: 1.7897010610635538, upper: 1.8208770012329785, n: 1050, k: 742, rate: 0.7066666666666667, ci_low: 0.67841466834213, ci_high: 0.7334119839188936, chi2: 121.15041962538717, chance_in: false },
      { bin: 11, lower: 1.8208770012329785, upper: 1.8564066870046871, n: 1050, k: 772, rate: 0.7352380952380952, ci_low: 0.7077287724459937, ci_high: 0.761032440035448, chi2: 134.34134832814632, chance_in: false },
      { bin: 12, lower: 1.8564066870046871, upper: 1.8935537159065665, n: 1049, k: 725, rate: 0.6911344137273594, ci_low: 0.6625200665103113, ci_high: 0.7183539925803775, chi2: 166.71164133443654, chance_in: false },
      { bin: 13, lower: 1.8935537159065665, upper: 1.9388973022813236, n: 1050, k: 729, rate: 0.6942857142857143, ci_low: 0.6657529544242898, ci_high: 0.7214020550745527, chi2: 279.46015202360303, chance_in: false },
      { bin: 14, lower: 1.9388973022813236, upper: 1.994084609874882, n: 1050, k: 737, rate: 0.7019047619047619, ci_low: 0.6735419384634992, ci_high: 0.7287956204274549, chi2: 434.3782991692838, chance_in: false },
      { bin: 15, lower: 1.994084609874882, upper: 2.0627955795587973, n: 1050, k: 776, rate: 0.7390476190476191, ci_low: 0.7116478040922016, ci_high: 0.7647046830852959, chi2: 893.5726912492324, chance_in: false },
      { bin: 16, lower: 2.0627955795587973, upper: 2.1633110901703367, n: 1049, k: 786, rate: 0.7492850333651097, ci_low: 0.7221790423882435, ci_high: 0.7745719124856474, chi2: 1541.9930134414524, chance_in: false },
      { bin: 17, lower: 2.1633110901703367, upper: 2.3989439827618417, n: 1050, k: 667, rate: 0.6352380952380953, ci_low: 0.6056784126919595, ci_high: 0.6638118390180191, chi2: 1528.3792326106823, chance_in: false },
      { bin: 18, lower: 2.3989439827618417, upper: 2.759491471890194, n: 1050, k: 199, rate: 0.1895238095238095, ci_low: 0.16696590629847485, ci_high: 0.21434520597298246, chi2: 43.086673291298915, chance_in: false },
      { bin: 19, lower: 2.759491471890194, upper: 4.472788464432713, n: 1050, k: 127, rate: 0.12095238095238095, ci_low: 0.10259891381856989, ci_high: 0.1420692539238842, chi2: 5.78502000735495, chance_in: true }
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
    "seed-variance": ["Seed & seed variance", "Random initialisation/batch order shifts model accuracy (Picard found a 1.82 pp range on CIFAR-10)."],
    "train-val-test-generalisation": ["Train / validation / test sets", "Three non-overlapping slices: train learns weights, validation guides choices, test gives one final unbiased score."],
    "data-leakage": ["Data leakage", "Information from validation or test images sneaking into training or preprocessing decisions."],
    "stratified-sampling": ["Stratified sampling", "Splitting within strata (18 class × flag strata) so train, val, and test measure the same quantity."],
    "prng-reproducibility": ["Pseudo-random numbers & reproducibility", "Why PRNG streams can change across NumPy versions (NEP 19) and how we control training seeds."],
    "sha256-hashing": ["SHA-256 & cryptographic hashing", "A deterministic 64-hex fingerprint whose bits scramble uniformly and never drift across libraries."],
    "fourier-transform": ["Fourier transform (1-D & 2-D DFT)", "Decomposes a signal or 32×32 image into frequencies; real inputs enforce conjugate symmetry (514 independent pixels)."],
    "pca": ["Principal Component Analysis (PCA)", "Finds orthogonal axes capturing maximum variance; our 32×32 spectra need 377 of 513 components for 95%."],
    "tsne": ["t-SNE", "Non-linear 2-D embedding preserving local neighbourhoods; exposed our detached 10% streak-dominated island."],
    "label-noise": ["Label noise (closed vs open-set)", "Closed-set = wrong class from valid set; open-set = alien image belonging to no valid class."],
    "accuracy-macro-f1": ["Accuracy vs macro-F1", "Accuracy votes per image; macro-F1 averages each class's F1 score equally from the confusion matrix."],
    "params-flops-latency": ["Params, FLOPs, latency & throughput", "Four distinct compute metrics that can disagree (Dehghani et al., 2022), plus exact Conv2D FLOPs."],
    "pareto-front": ["Pareto front & dominance", "Models where no other model beats you on accuracy, parameter count, AND speed simultaneously."],
    "dense-layers-activations": ["Dense layers & activations", "z = Wx + b per layer; ReLU between layers keeps a deep stack from collapsing into one linear map."],
    "softmax-cross-entropy": ["Softmax & cross-entropy", "Logits to probabilities; loss −ln p(true class). Nine equal logits give ln 9 ≈ 2.197 before training."],
    "gradient-descent-backprop": ["Gradient descent & backpropagation", "Chain-rule gradients and mini-batch steps: 165 steps per epoch on 20,996 images at batch 128."],
    "adam-optimisers": ["Adam & adaptive optimisers", "Running means of g and g² with bias correction; step size about α whatever the gradient scale."],
    "normalisation-layers": ["Normalisation layers", "Normalization(axis=None) adapted on train inside the model; BatchNorm switches to moving statistics at inference."],
    "conv-pooling-coordconv": ["Convolution, pooling, GAP & CoordConv", "Sliding filters and pooling; GAP forgets position, which on a centred spectrum is frequency; CoordConv adds u, v, r."],
    "overfitting-underfitting-capacity": ["Overfitting, underfitting & capacity", "Training error always falls with capacity; validation error is U-shaped, and noisy labels lower its ceiling."],
    "early-stopping": ["Early stopping & checkpointing", "Stop after `patience` epochs without a strict improvement and restore the best epoch's weights."],
    "data-augmentation": ["Data augmentation", "Label-preserving training copies; on our spectra flips, 90° turns and shifts break labels, 180° about (16, 16) changes nothing."],
    "label-smoothing": ["Label smoothing", "Targets (1 − ε)y + ε/K: 0.9111 and 0.0111 for K = 9, ε = 0.1; the best logit gap becomes finite (ln 82)."],
    // Backwards-compatible keys used on step-0..7 pages
    "concept-splits": ["Train / validation / test sets", "Three non-overlapping slices: train learns weights, validation guides choices, test gives one final unbiased score."],
    "concept-leakage": ["Data leakage", "Information from validation or test images sneaking into training or preprocessing decisions."],
    "concept-overfitting": ["Overfitting & underfitting", "Underfitting = too simple to learn; overfitting = memorising training quirks so validation gets worse."],
    "concept-early-stopping": ["Early stopping", "Stopping training once validation stops improving and restoring the best epoch's weights."],
    "concept-cnn": ["Convolutional neural network (CNN)", "Sliding local pattern filters (conv) and spatial shrinkers (pooling) that share weights across an image."],
    "concept-normalisation": ["Normalisation", "Rescaling inputs with the training mean and SD inside the saved model; axis=None keeps the spectrum's shape."],
    "concept-augmentation": ["Data augmentation", "Label-preserving tweaks to training copies; on our spectra only tiny rotations or mild noise are candidates."],
    "concept-fourier": ["Fourier spectrum", "A 2-D equaliser chart showing the strength of every stripe width (distance from centre) and direction."],
    "concept-corr-nn": ["Correlation & 1-NN", "Pearson r measures pixel pattern similarity (-1 to +1); 1-NN finds the single closest other image."],
    "concept-pca-tsne": ["PCA & t-SNE", "PCA finds main variance axes; t-SNE flattens high-D points into 2-D so neighbours stay near each other."],
    "concept-eta2": ["Eta-squared (η²)", "Share (0 to 1) of a summary statistic's variance explained by the class label."],
    "concept-chi2": ["Chi-squared (χ²) test", "Measures whether observed category counts match expected shares; small χ² fits chance."],
    "concept-wilson": ["Wilson confidence interval", "An accurate error bar for proportions that stays inside [0%, 100%] even near 0 or 1."],
    "concept-se-ci": ["Standard error & 95% CI", "Sampling wobble of an accuracy score: SE = sqrt(p(1-p)/n), 95% CI half-width ≈ ±1.96 SE."],
    "concept-mcnemar": ["McNemar's test", "Exact two-sided paired test comparing two models on the same images using only disagreements (b and c)."],
    "concept-seed": ["Seed & seed variance", "Random initialisation/batch order shifts model accuracy (Picard found a 1.82 pp range on CIFAR-10)."],
    "concept-sha256": ["SHA-256 hashing", "A deterministic 64-hex fingerprint whose outputs never drift across Python or NumPy versions."],
    "concept-label-noise": ["Label noise (closed vs open-set)", "Closed-set = wrong class from the valid set; open-set = alien image belonging to no valid class."],
    "concept-label-smoothing": ["Label smoothing", "Softening hard 1/0 targets to 0.9111 / 0.0111 (ε = 0.1, 9 classes) so random labels pull the weights less hard."],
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
        check: "Must execute top-to-bottom on a fresh dl-project1 kernel with zero errors.",
        notice: "Report build, stage 1 of 4: the notebook <code>report/report.ipynb</code>, which Neon drafts and omp reviews. Its gate check: it runs from top to bottom in a fresh Python session (the <code>dl-project1</code> kernel) with zero errors."
      },
      "rep-py": {
        title: "2. report/build_overleaf.py (nbconvert + pandoc 3.9)",
        who: "Automated build script in the repository",
        detail: "Converts report/report.ipynb into LaTeX via nbconvert + pandoc, strips noisy TensorFlow stderr logs, injects our RMIT cover, STIX Two fonts, and references.bib, and writes the build bundle.",
        check: "Matches report/build/COSC3007_Project1_Report/ cleanly with zero manual edits.",
        notice: "Report build, stage 2 of 4: the script <code>build_overleaf.py</code> turns the notebook into the PDF's source files (LaTeX) by itself. Its gate check: the bundle it writes needs zero edits by hand."
      },
      "rep-pdf": {
        title: "3. Local tectonic 0.17.0 + biber 2.17 (Build of record)",
        who: "Compiled locally inside .tools/ (git-ignored)",
        detail: "Compiles main.tex with XeLaTeX into report/build/COSC3007_Project1_Report.pdf. Already took 8.9 s locally at 11 pages (and 17 pages after Step 2), staying well under the 30-page limit.",
        check: "Require 0 errors, 0 Missing character warnings, and 0 Overfull boxes in main.log.",
        notice: "Report build, stage 3 of 4: the PDF engine on the student's computer (tectonic) compiles the official PDF. Its gate check: the compile log shows 0 errors, 0 missing characters and 0 overfull boxes (lines running past the margin)."
      },
      "rep-ovl": {
        title: "4. Overleaf mirror (COSC3007_Project1_Report)",
        who: "Read-only mirror uploaded for the student",
        detail: "Overleaf's free plan stops compiles after 10 s (since Sept 2025; paid plans allow 240 s), so our full report times out there. We upload changed sources plus the locally compiled PDF so the student can read it comfortably.",
        check: "Never edit files directly inside Overleaf — Git is the single source of truth.",
        notice: "Report build, stage 4 of 4: the Overleaf mirror, a read-only copy for the student to read online. Its rule: nobody edits files inside Overleaf, because the Git repository holds the one true version."
      },
      "wf-plan": {
        title: "Phase 1 · Plan (omp + student)",
        who: "omp researches; student approves item by item",
        detail: "Before any code runs, omp surveys real practice (papers, docs, book chapters), proposes an overall step plan, and discusses every item with the student until approved.",
        check: "No build starts until the student signs off.",
        notice: "Workflow phase 1, Plan: omp researches and proposes the plan, and the student approves it item by item. Its gate check: nothing is built until the student signs off."
      },
      "wf-build": {
        title: "Phase 2 · Build (Neon)",
        who: "Neon (Antigravity build agent)",
        detail: "Receives a self-contained brief via Orca mail, writes notebooks/scripts/artifacts, verifies fresh-kernel reproducibility, commits, pushes, and replies with a summary.",
        check: "Raises any open decision to omp/student instead of silently deciding.",
        notice: "Workflow phase 2, Build: Neon carries out omp's written brief, commits the work and replies with a summary. Its gate check: Neon raises any open decision with omp or the student instead of deciding it alone."
      },
      "wf-review": {
        title: "Phase 3 · Review (omp)",
        who: "omp independently reproduces & audits",
        detail: "Runs independent checks (like reproducing Step 2's SHA-256 splits with separate code), catches subtle issues (like float32 boundary pixels or leaked table rows), and fixes or returns notes.",
        check: "Artifacts and hashes must reproduce byte-for-byte.",
        notice: "Workflow phase 3, Review: omp repeats Neon's work independently and audits it. Its gate check: the saved files and their fingerprints (hashes) come out byte-for-byte the same."
      },
      "wf-report": {
        title: "Phase 4 · Report & Explainer (Neon → omp → student)",
        who: "Neon drafts; omp checks; student approves",
        detail: "Neon drafts the step's report section and updates the step's explainer page. omp checks numbers, citations, and PDF logs across review rounds until it passes; then the student closes the step.",
        check: "Report, explainer, and notebooks must agree on every single number.",
        notice: "Workflow phase 4, Report: Neon drafts the step's report section and explainer page, omp checks them, and the student approves. Its gate check: the report, the explainer and the notebooks agree on every number."
      }
    };

    // Two tracks drawn as 2 x 2 loops (top-left → top-right → bottom-right → bottom-left);
    // the workflow track closes the loop with "next step" back to Plan.
    const TRACKS = [
      { title: "Report build pipeline", ids: ["rep-nb", "rep-py", "rep-pdf", "rep-ovl"], loop: false,
        carry: ["the notebook", "the LaTeX bundle", "sources + the compiled PDF"] },
      { title: "Two-agent four-phase workflow", ids: ["wf-plan", "wf-build", "wf-review", "wf-report"], loop: true,
        carry: ["the approved plan, as a brief by Orca mail", "a commit and a summary", "the reviewed, fixed work", "the closed step; the next step starts"] }
    ];
    const NODE = {
      "rep-nb": ["report.ipynb", "notebook source", "pl-n-src"], "rep-py": ["build_overleaf.py", "nbconvert → LaTeX", "pl-n-src"],
      "rep-pdf": ["local tectonic", "official PDF", "pl-n-pdf"], "rep-ovl": ["Overleaf mirror", "read-only copy", "pl-n-ovl"],
      "wf-plan": ["1. Plan", "omp + student", "pl-n-omp"], "wf-build": ["2. Build", "Neon", "pl-n-neon"],
      "wf-review": ["3. Review", "omp", "pl-n-omp"], "wf-report": ["4. Report", "Neon → omp", "pl-n-neon"]
    };
    const ORDER = TRACKS[0].ids.concat(TRACKS[1].ids);
    const ns = "http://www.w3.org/2000/svg";
    const host = root.querySelector(".pl-plot");
    const svg = root.querySelector("svg.pl-svg");
    const panel = root.querySelector(".pipeline-panel");
    const resetBtn = root.querySelector(".btn-reset");
    const playBtn = root.querySelector("[data-pl-play]");
    const reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
    const S = { sel: 0, moving: null, playing: false };
    let raf = 0, timer = 0, geo = {};

    function el(tag, attrs, parent, text) {
      const node = document.createElementNS(ns, tag);
      Object.keys(attrs || {}).forEach(a => node.setAttribute(a, attrs[a]));
      if (text !== undefined) node.textContent = text;
      if (parent) parent.appendChild(node);
      return node;
    }
    // Next stage within the same track (null at the end of the report pipeline)
    function nextInTrack(i) {
      const t = i < 4 ? TRACKS[0] : TRACKS[1], k = i % 4;
      if (k < 3) return { to: i + 1, label: t.carry[k] };
      return t.loop ? { to: i - 3, label: t.carry[3] } : null;
    }
    function arrowEnds(a, b) {
      const A = geo[a], B = geo[b];
      if (Math.abs(A.cy - B.cy) < 1) {
        const dir = B.cx > A.cx ? 1 : -1;
        return [A.cx + dir * A.w / 2, A.cy, B.cx - dir * B.w / 2 - dir * 2, B.cy];
      }
      const dir = B.cy > A.cy ? 1 : -1;
      return [A.cx, A.cy + dir * A.h / 2, B.cx, B.cy - dir * B.h / 2 - dir * 2];
    }

    function render() {
      const W = Math.max(280, Math.floor(host.clientWidth));
      const side = W >= 640;
      const tw = side ? (W - 16) / 2 : W, TH = 178;
      const H = side ? TH : 2 * TH;
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      svg.setAttribute("width", W);
      svg.setAttribute("height", H);
      svg.textContent = "";
      const defs = el("defs", null, svg);
      const mk = el("marker", { id: "pl-arrow", markerWidth: 8, markerHeight: 8, refX: 7, refY: 4, orient: "auto" }, defs);
      el("path", { d: "M0,0 L8,4 L0,8 z", class: "pl-head" }, mk);
      geo = {};
      TRACKS.forEach((t, ti) => {
        const ox = side ? ti * (tw + 16) : 0, oy = side ? 0 : ti * TH;
        const m = 8, gx = 60, nw = (tw - 2 * m - gx) / 2, nh = 50, y0 = oy + 30, y1 = y0 + nh + 44;
        el("text", { x: ox + m, y: oy + 18, class: "pl-track" }, svg, t.title);
        const pos = [[ox + m, y0], [ox + m + nw + gx, y0], [ox + m + nw + gx, y1], [ox + m, y1]];
        t.ids.forEach((id, k) => { geo[ti * 4 + k] = { cx: pos[k][0] + nw / 2, cy: pos[k][1] + nh / 2, w: nw, h: nh }; });
        for (let k = 0; k < (t.loop ? 4 : 3); k++) {
          const a = ti * 4 + k, b = ti * 4 + (k + 1) % 4, e = arrowEnds(a, b);
          const live = S.moving && S.moving.from === a;
          el("line", { x1: e[0], y1: e[1], x2: e[2], y2: e[3], class: "pl-arrow" + (live ? " pl-arrow-live" : "") + (t.loop && k === 3 ? " pl-arrow-back" : ""), "marker-end": "url(#pl-arrow)" }, svg);
        }
        if (t.loop) {
          const e = arrowEnds(ti * 4, ti * 4 + 1);
          el("text", { x: (e[0] + e[2]) / 2, y: e[1] - 7, "text-anchor": "middle", class: "pl-gate" }, svg, "approval");
          const r = arrowEnds(ti * 4 + 3, ti * 4);
          el("text", { x: r[0] + 6, y: (r[1] + r[3]) / 2 + 4, class: "pl-note" }, svg, "next step");
        }
        t.ids.forEach((id, k) => {
          const i = ti * 4 + k, gm = geo[i], N = NODE[id];
          const g = el("g", { class: "pl-node " + N[2] + (i === S.sel ? " pl-sel" : ""), tabindex: 0, role: "button", "data-i": i,
            "aria-label": N[0] + ", " + N[1] + (i === S.sel ? " (selected)" : "") }, svg);
          el("rect", { x: gm.cx - nw / 2, y: gm.cy - nh / 2, width: nw, height: nh, rx: 8, class: "pl-box" }, g);
          el("text", { x: gm.cx, y: gm.cy - 3, "text-anchor": "middle", class: "pl-title" }, g, N[0]);
          el("text", { x: gm.cx, y: gm.cy + 14, "text-anchor": "middle", class: "pl-sub" }, g, N[1]);
          g.addEventListener("click", () => { stop(); select(i); });
          g.addEventListener("keydown", ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); stop(); select(i); } });
        });
      });
      // Travelling token: the artefact handed from one stage to the next
      if (S.moving) {
        const e = arrowEnds(S.moving.from, S.moving.to), u = S.moving.u;
        const x = e[0] + (e[2] - e[0]) * u, y = e[1] + (e[3] - e[1]) * u;
        const tok = el("g", { class: "pl-token" }, svg);
        el("circle", { cx: x, cy: y, r: 6 }, tok);
      }
    }

    function renderPanel() {
      const id = ORDER[S.sel], s = STAGES[id], nx = nextInTrack(S.sel);
      panel.innerHTML =
        "<h4>" + s.title + "</h4>" +
        "<p><b>Owner:</b> " + s.who + "</p>" +
        "<p>" + s.detail + "</p>" +
        "<p><b>Gate check:</b> " + s.check + "</p>" +
        (nx ? "<p><b>Passes on:</b> " + nx.label + ", to " + NODE[ORDER[nx.to]][0] + "</p>" : "<p><b>Passes on:</b> nothing; the mirror is the end of the report pipeline.</p>");
      setNotice(root, s.notice);
    }
    function sync() {
      playBtn.disabled = reduceMQ.matches;
      playBtn.textContent = S.playing ? "Pause" : "Play";
      playBtn.setAttribute("aria-pressed", String(S.playing));
    }
    function select(i) {
      const hadFocus = svg.contains(document.activeElement);
      S.sel = (i + ORDER.length) % ORDER.length;
      render(); renderPanel(); sync();
      if (hadFocus) { const g = svg.querySelector('.pl-node[data-i="' + S.sel + '"]'); if (g) g.focus(); }
    }
    function stop() {
      cancelAnimationFrame(raf); clearTimeout(timer);
      raf = 0; timer = 0;
      S.playing = false; S.moving = null;
      render(); sync();
    }
    // Play walks all eight stages in order; inside a track the token travels along the arrow
    function advance() {
      if (!S.playing) return;
      if (S.sel >= ORDER.length - 1) { stop(); return; }
      const nx = nextInTrack(S.sel);
      if (!nx || nx.to !== S.sel + 1) { select(S.sel + 1); timer = setTimeout(advance, 1400); return; }
      const t0 = performance.now(), dur = 900;
      S.moving = { from: S.sel, to: nx.to, u: 0 };
      const tick = t => {
        if (!S.playing) return;
        S.moving.u = Math.min(1, (t - t0) / dur);
        render();
        if (S.moving.u < 1) { raf = requestAnimationFrame(tick); return; }
        S.moving = null;
        select(nx.to);
        timer = setTimeout(advance, 1400);
      };
      raf = requestAnimationFrame(tick);
    }
    function play() {
      if (reduceMQ.matches) return;
      if (S.sel >= ORDER.length - 1) select(0);
      S.playing = true; sync();
      timer = setTimeout(advance, 600);
    }

    root.querySelectorAll("[data-pl-step]").forEach(btn => btn.addEventListener("click", () => { stop(); select(S.sel + Number(btn.dataset.plStep)); }));
    playBtn.addEventListener("click", () => { if (S.playing) stop(); else play(); });
    if (resetBtn) resetBtn.addEventListener("click", () => { stop(); select(0); });
    host.addEventListener("keydown", ev => {
      if (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return;
      ev.preventDefault();
      stop();
      select(S.sel + (ev.key === "ArrowRight" ? 1 : -1));
    });
    reduceMQ.addEventListener("change", () => { if (reduceMQ.matches) stop(); sync(); });
    if (typeof ResizeObserver === "function") new ResizeObserver(() => render()).observe(host);
    select(0);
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
        readout.innerHTML = "<b>All three strengths are 0:</b> the signal is a flat line, so every frequency bar is empty and the 32 × 32 spectrum is dark.";
        setNotice(root, "All three strengths are 0, so the signal is flat and the spectrum is empty: no wave, no bars.");
        return;
      }
      readout.innerHTML = "<b>The Fourier transform (DFT) of the 32 samples recovers each strength:</b> " +
        active.map(o => "<span class='fm-key fm-t" + (o.i + 1) + "'>" + o.w.f + "×</span> <code>" + o.amp.toFixed(2) + "</code> at ±" + o.w.f).join(" · ") +
        ". In the 32 × 32 spectrum each wave lights one mirrored pair on row 16 (row, column): " + o2pairs(active) +
        ". Its distance from the centre <code>(16, 16)</code> is its frequency. Each slider moves only its own pair.";
      const pairTxt = o => "<span class='fm-key fm-t" + (o.i + 1) + "'>" + o.w.f + "×</span> at ±" + o.w.f + ", strength <code>" + o.amp.toFixed(2) + "</code>";
      setNotice(root, active.length === 1
        ? "Only the " + active[0].w.name + " wave (" + active[0].w.f + "×) is on, so the spectrum has a single pair of bars, at ±" + active[0].w.f +
          ", strength <code>" + active[0].amp.toFixed(2) + "</code>: " + (active[0].w.f === 1 ? "a slow wave sits right next to the centre." : active[0].w.f === 7 ? "a fast wave sits far from the centre." : "a medium wave sits between.")
        : "Each wave shows up as its own pair of bars, one on each side of the centre, as far out as its frequency (the faster the wave, the further out): " + active.map(pairTxt).join("; ") + ".");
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
        (isRep(i, j) ? " · the member of its pair counted among the shaded 514" : " · its partner is the member of the pair counted among the shaded 514") + "</div>" +
        "<div class='sp-line'><span class='tag sp-tag-exact'>Exact partner</span> <code>((32 − " + i + ") mod 32, (32 − " + j + ") mod 32) = (" + pi + ", " + pj + ")</code>" +
        (wraps.length ? ": the reflection lands on " + wraps.join(" and ") + ", which wraps to 0 (mod 32 keeps every index between 0 and 31)" : "") +
        (self ? ". <b>Its own partner</b>, one of the 4 self-paired pixels." : ". Same value in every image (largest difference <code>2.38e-15</code>, a rounding error).") + "</div>" +
        "<div class='sp-line'><span class='tag sp-tag-wrong'>Plain 180° turn</span> <code>(31 − " + i + ", 31 − " + j + ") = (" + wi + ", " + wj + ")</code>: lands on <code>(" + wi + ", " + wj + ")</code> instead of <code>(" + pi + ", " + pj + ")</code>, because it pivots on <code>(15.5, 15.5)</code>. Over all images an image and its turned copy match with median correlation <code>r = 0.7497</code>, not the <code>1.0000</code> of a perfect match.</div>";
      const at = "<code>(" + i + ", " + j + ")</code>", par = "<code>(" + pi + ", " + pj + ")</code>", turn = "<code>(" + wi + ", " + wj + ")</code>";
      if (S.counting) {
        const n = sweepCount();
        setNotice(root, S.sweep >= TOTAL
          ? "The count is complete: only <b>514</b> of the 1,024 pixels are independent (4 self-paired + 510 pairs); every other pixel is a copy of its partner."
          : "Counting row by row: so far <b>" + n + "</b> pixels start a new value and <b>" + (S.sweep - n) + "</b> are copies of a partner already counted.");
      } else if (self) {
        setNotice(root, i === 16 && j === 16
          ? "Pixel " + at + " is its own partner: it is the centre the mirror turns about."
          : "Pixel " + at + " is its own partner, one of the 4 self-paired pixels: the mirror wraps it back onto itself.");
      } else if (wraps.length) {
        setNotice(root, "The exact partner of " + at + " is " + par + ", which always holds the same value: the mirror lands on " + wraps.join(" and ") +
          ", just past the edge of the grid, which wraps round to 0. A plain 180° turn would pick " + turn + " instead.");
      } else {
        setNotice(root, "The exact partner of " + at + " is " + par + ", which always holds the same value. A plain 180° turn would pick " + turn + ", one pixel off.");
      }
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
    function select(r, c) { stopPlay(); S.counting = false; S.r = Math.max(0, Math.min(31, r)); S.c = Math.max(0, Math.min(31, c)); render(); }
    function startPlay() {
      if (W3_REDUCED.matches) return;
      if (S.sweep < 0 || S.sweep >= TOTAL) S.sweep = 0;
      S.playing = true; S.counting = true;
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
      stopPlay(); S.counting = true;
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
      S.r = BASE.r; S.c = BASE.c; S.sweep = -1; S.counting = false;
      toggleHalf.checked = true;
      render();
    });
    root.spState = S;
    render();
  }

  /* =====================================================================
     10. WIDGET 4 (STEP 1): FLIP / ROTATE AUGMENTATION SAFETY
     When the reader applies a transform, the class's median streak angle θ (unwrapped at 45°,
     modulo 180°) moves to 180° − θ (either flip) or θ + 90° (quarter turn), because a mirror
     reverses one coordinate of the streak's direction. Flips and quarter turns send b, g, h, f,
     k, a, d into the 15°–75° zone that holds only 1.4–7.0% of each class's directional images
     (elongation > 0.15); a quarter turn sends near-vertical e and c to about 10°, within 15° of
     horizontal, where a and d already hold 23.0% and 26.2% of theirs. The point reflection
     about (16, 16) maps every streak onto itself.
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
      // Labels fan out on an outer ring (at least LGAP degrees apart, order kept, total shift
      // minimised); each tick runs into its own leader line, so close medians (f/k 0.6°, h/f 1.7°,
      // e/c 2.4°, a/d 4.3°; g to d span 22.5° for six letters) stay distinct and every letter
      // sits at the end of its own line.
      const LGAP = 6, rLab = R + 37;
      const blocks = [];
      CLASS_MEDIANS.forEach(c => {
        let b = { items: [c], s: c.median };
        while (blocks.length) {
          const p = blocks[blocks.length - 1];
          if (p.s + p.items.length * LGAP <= b.s) break;
          blocks.pop();
          const items = p.items.concat(b.items);
          b = { items, s: items.reduce((acc, it, i) => acc + it.median - i * LGAP, 0) / items.length };
        }
        blocks.push(b);
      });
      const labAng = {};
      blocks.forEach(b => b.items.forEach((it, i) => { labAng[it.cls] = b.s + i * LGAP; }));
      CLASS_MEDIANS.slice().sort((p, q) => (p.cls === cls.cls) - (q.cls === cls.cls)).forEach(c => {
        const on = c.cls === cls.cls;
        const a = P(c.median, R - 6), b = P(c.median, R + 2), m = P(labAng[c.cls], rLab - 15), n = P(labAng[c.cls], rLab - 9), l = P(labAng[c.cls], rLab);
        w3El("polyline", { points: [a, b, m, n].map(xy).join(" "), class: "ad-ctick" + (on ? " on" : "") }, dial);
        w3Text(dial, l[0], l[1] + 4.5, c.cls, { class: "ad-clab" + (on ? " on" : ""), "text-anchor": "middle" });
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
      const cls = CLASS_MEDIANS.find(c => c.cls === clsSelect.value) || CLASS_MEDIANS.find(c => c.cls === "f");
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
      const pct = v => "<b>" + v.toFixed(1) + "%</b>";
      let msg = "<b>Class <code>" + cls.cls + "</code></b> (" + cls.group + "): median streak angle <b>" + theta.toFixed(1) + "°</b>. " +
        "Of its directional images (elongation above 0.15), " + pct(cls.inMirror) + " lie in the sparse <code>15°–75°</code> zone and " +
        pct(cls.nearHoriz) + " lie within 15° of horizontal. Pick a transform to see where the streak goes.";
      if (S.tf === "lr" || S.tf === "ud") {
        const inSparse = next >= 15 && next <= 75;
        msg = "<b>" + (S.tf === "lr" ? "Left–right flip" : "Up–down flip") + " (θ → 180° − θ):</b> class <code>" + cls.cls + "</code> moves from <b>" + theta.toFixed(1) + "° to " + next.toFixed(1) + "°</b>. " +
          (inSparse
            ? "<span class='tag tag-noise'>UNSAFE</span> It lands inside the sparse <code>15°–75°</code> zone, which holds only " + pct(cls.inMirror) + " of real class <code>" + cls.cls + "</code> directional images."
            : "<span class='tag tag-noise'>UNSAFE</span> It moves near-vertical <code>" + cls.cls + "</code> to <code>" + next.toFixed(1) + "°</code>, the mirror image of its median on the other side of the 90° line, away from the class's real angles.");
      } else if (S.tf === "rot90") {
        const inSparse = next >= 15 && next <= 75;
        const a = CLASS_MEDIANS.find(c => c.cls === "a"), dd = CLASS_MEDIANS.find(c => c.cls === "d");
        msg = "<b>90° rotation (θ → θ + 90°, mod 180°):</b> class <code>" + cls.cls + "</code> moves from <b>" + theta.toFixed(1) + "° to " + next.toFixed(1) + "°</b>. " +
          (inSparse
            ? "<span class='tag tag-noise'>UNSAFE</span> It lands inside the sparse <code>15°–75°</code> zone, which holds only " + pct(cls.inMirror) + " of real class <code>" + cls.cls + "</code> directional images."
            : "<span class='tag tag-noise'>UNSAFE</span> It lands within 15° of horizontal, where only " + pct(cls.nearHoriz) + " of real class <code>" + cls.cls + "</code> directional images lie, but classes <code>a</code> and <code>d</code> already have " +
              pct(a.nearHoriz) + " and " + pct(dd.nearHoriz) + " of theirs: the rotated copy imitates another class.");
      } else if (S.tf === "rot180") {
        msg = "<b>180° point reflection about (16, 16):</b> the angle stays <b>" + theta.toFixed(1) + "°</b>. " +
          "<span class='tag tag-test'>NO-OP (skip)</span> A line through the centre maps onto itself, and every spectrum is already point-symmetric, so the copy is identical pixel for pixel.";
      }
      readout.innerHTML = msg;
      const from = "class <code>" + cls.cls + "</code> from <b>" + theta.toFixed(1) + "°</b> to <b>" + next.toFixed(1) + "°</b>";
      const sparse = next >= 15 && next <= 75;
      const why = sparse ? "few real images of any class point that way (the sparse <code>15°–75°</code> zone)." : "real class <code>" + cls.cls + "</code> streaks do not point that way.";
      let notice = "Class <code>" + cls.cls + "</code> streaks typically point at <b>" + theta.toFixed(1) + "°</b> (blue line). Press a flip or turn button to see where they go.";
      if (S.tf === "lr") notice = "A left–right flip moves " + from + ": unsafe, because " + why;
      else if (S.tf === "ud") notice = "An up–down flip also moves " + from + ", the same as a left–right flip (a streak has no front or back): unsafe, because " + why;
      else if (S.tf === "rot90") {
        const a = CLASS_MEDIANS.find(c => c.cls === "a"), dd = CLASS_MEDIANS.find(c => c.cls === "d");
        notice = "A 90° turn moves " + from + ": unsafe, because " + (sparse ? "few real images of any class point that way (the sparse <code>15°–75°</code> zone)."
          : "it lands near horizontal, an angle where classes <code>a</code> and <code>d</code> already have " + a.nearHoriz.toFixed(1) + "% and " + dd.nearHoriz.toFixed(1) + "% of their images.");
      }
      else if (S.tf === "rot180") notice = "The 180° reflection keeps class <code>" + cls.cls + "</code> at <b>" + theta.toFixed(1) + "°</b>: the copy is identical to the original, so it adds nothing new.";
      setNotice(root, notice);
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
     11. WIDGET 5 (STEP 2 + STRATIFIED SAMPLING): SPLIT SIMULATOR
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

  // Helpers shared by the Step 2 widgets below (split, CI, SHA-256, τ, McNemar).
  // Each plot is drawn at 1 SVG unit = 1 CSS px of its host, so 11 px labels stay 11 px on phones.
  const S2_NS = "http://www.w3.org/2000/svg";
  function s2El(tag, attrs, parent, text) {
    const node = document.createElementNS(S2_NS, tag);
    if (attrs) Object.keys(attrs).forEach(k => node.setAttribute(k, attrs[k]));
    if (text !== undefined) node.textContent = text;
    if (parent) parent.appendChild(node);
    return node;
  }
  const s2Int = v => v.toLocaleString("en-US");
  const s2ReduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  function s2Frame(svg, host, minW, H) {
    const W = Math.max(minW, Math.floor(host.clientWidth));
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("width", W);
    svg.setAttribute("height", H);
    svg.textContent = "";
    return W;
  }
  function s2Observe(host, fn) {
    if (typeof ResizeObserver === "function") new ResizeObserver(() => fn()).observe(host);
  }
  function s2NiceStep(span, target) {
    const raw = span / Math.max(1, target);
    const e = Math.pow(10, Math.floor(Math.log10(raw)));
    for (const m of [1, 2, 2.5, 5, 10]) if (m * e >= raw) return m * e;
    return 10 * e;
  }
  function s2Press(btns, isOn) {
    btns.forEach(b => {
      const on = isOn(b);
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", String(on));
    });
  }
  // Text with one subscript or superscript run: s2Script(parent, attrs, "H", "0", "sub", " is true").
  function s2Script(parent, attrs, base, script, shift, rest) {
    const t = s2El("text", attrs, parent, base);
    s2El("tspan", { "baseline-shift": shift, "font-size": "75%" }, t, script);
    if (rest) s2El("tspan", null, t, rest);
    return t;
  }
  // Exact hypergeometric pmf: P(k flagged) when drawing n of N items of which K are flagged.
  function hypergeomPmf(N, K, n) {
    const lo = Math.max(0, n - (N - K)), hi = Math.min(n, K);
    const base = logFact(K) + logFact(N - K) + logFact(n) + logFact(N - n) - logFact(N);
    const pmf = new Float64Array(hi + 1);
    for (let k = lo; k <= hi; k++) {
      pmf[k] = Math.exp(base - logFact(k) - logFact(K - k) - logFact(n - k) - logFact(N - K - n + k));
    }
    return pmf;
  }
  // One draw without replacement, item by item: the flagged count is hypergeometric.
  function drawHypergeom(rng, N, K, n) {
    let remK = K, remN = N, got = 0;
    for (let i = 0; i < n; i++) {
      if (rng() * remN < remK) { got++; remK--; }
      remN--;
    }
    return got;
  }

  function initSplitSimulator(root) {
    const host = root.querySelector(".s2-plot");
    const svg = host.querySelector("svg");
    const readout = root.querySelector(".widget-readout");
    const playBtn = root.querySelector("[data-ss-play]");
    const modeBtns = Array.from(root.querySelectorAll("[data-ss-mode]"));
    const resetBtn = root.querySelector(".btn-reset");

    // Population from artifacts/split.json counts.strata; flag = top 3,000 by label-free line_ratio.
    const nOf = m => Math.floor((m * 15 + 50) / 100);
    const CLS = "abcdefghk".split("").map(c => {
      const m0 = SPLIT_STRATA[c + "_flag0"].total, m1 = SPLIT_STRATA[c + "_flag1"].total;
      return { m: m0 + m1, K: m1, n: nOf(m0 + m1), n0: nOf(m0), n1: nOf(m1) };
    });
    const sum = f => CLS.reduce((a, s) => a + f(s), 0);
    const N = sum(s => s.m), K = sum(s => s.K);
    const N_HOLD = sum(s => s.n0 + s.n1), FLAG_HOLD = sum(s => s.n1);   // 4,502 and 450
    const MODES = {
      random: { name: "Simple random", n: N_HOLD, seed: 3007, cls: "no", flag: "no" },
      "class": { name: "9 class strata", n: sum(s => s.n), seed: 3008, cls: "yes", flag: "no" },
      flag: { name: "18 class × flag strata", n: N_HOLD, seed: 3009, cls: "yes", flag: "yes" }
    };
    const BASE = { mode: "random", D: 100 }, MAX_D = 2000, DROP_MS = 260, TICK_MS = 140;
    const KMIN = 384, KMAX = 516, BW = 4, NB = (KMAX - KMIN) / BW;   // 33 bins of 4 images; 450 sits mid-bin [448, 452)
    const S = { mode: BASE.mode, D: BASE.D, playing: false, dropAt: 0 };
    const store = {};
    let timer = 0, raf = 0;

    function theory(mode) {
      const M = MODES[mode];
      if (M.pmf) return M;
      let pmf;
      if (mode === "random") pmf = hypergeomPmf(N, K, N_HOLD);
      else if (mode === "class") {
        // Sum of nine independent per-class hypergeometric counts: convolve their pmfs.
        pmf = new Float64Array([1]);
        CLS.forEach(s => {
          const q = hypergeomPmf(s.m, s.K, s.n), out = new Float64Array(pmf.length + q.length - 1);
          for (let i = 0; i < pmf.length; i++) {
            if (pmf[i] < 1e-300) continue;
            for (let j = 0; j < q.length; j++) out[i + j] += pmf[i] * q[j];
          }
          pmf = out;
        });
      } else {
        pmf = new Float64Array(FLAG_HOLD + 1);
        pmf[FLAG_HOLD] = 1;
      }
      let mu = 0, m2 = 0;
      for (let k = 0; k < pmf.length; k++) { mu += pmf[k] * k; m2 += pmf[k] * k * k; }
      M.pmf = pmf; M.mean = mu; M.sd = Math.sqrt(Math.max(0, m2 - mu * mu));
      return M;
    }

    function draws(mode, D) {
      const st = store[mode] || (store[mode] = { rng: mulberry32(MODES[mode].seed), list: [] });
      while (st.list.length < D) {
        // 18 strata: every stratum gives exactly ⌊(15m + 50)/100⌋ images, so the flagged count never moves.
        let k = FLAG_HOLD;
        if (mode === "random") k = drawHypergeom(st.rng, N, K, N_HOLD);
        else if (mode === "class") k = CLS.reduce((a, s) => a + drawHypergeom(st.rng, s.m, s.K, s.n), 0);
        st.list.push(k);
      }
      return st.list.slice(0, D);
    }

    function renderSvg(now) {
      const H = 262, W = s2Frame(svg, host, 300, H), L = 40, R = W - 12, T = 34, B = 190;
      const M = theory(S.mode), list = draws(S.mode, S.D);
      const binOf = k => Math.min(NB - 1, Math.max(0, Math.floor((k - KMIN) / BW)));
      const obs = new Array(NB).fill(0), exp = new Array(NB).fill(0);
      list.forEach(k => { obs[binOf(k)]++; });
      for (let k = 0; k < M.pmf.length; k++) if (M.pmf[k] > 0) exp[binOf(k)] += M.pmf[k] * S.D;
      const yMax = Math.max(1, ...obs, ...exp) * 1.12;
      const xs = k => L + (k - KMIN) / (KMAX - KMIN) * (R - L);
      const ys = c => B - c / yMax * (B - T);
      const bw = (R - L) / NB;

      if (M.sd > 0) {
        s2El("rect", { x: xs(M.mean - M.sd), y: T, width: xs(M.mean + M.sd) - xs(M.mean - M.sd), height: B - T, class: "ss-sd" }, svg);
        s2El("text", { x: xs(M.mean), y: T - 9, "text-anchor": "middle", class: "ss-sd-lab" }, svg, "±1 SD (theory) = " + (M.sd / M.n * 100).toFixed(3) + " pp");
      } else {
        s2El("text", { x: xs(FLAG_HOLD), y: T - 9, "text-anchor": "middle", class: "ss-sd-lab" }, svg, "SD = 0: every draw has exactly " + FLAG_HOLD);
      }
      const ystep = Math.max(1, s2NiceStep(yMax, 3));
      for (let v = 0; v <= yMax; v += ystep) {
        s2El("line", { x1: L, x2: R, y1: ys(v), y2: ys(v), class: "s2-grid" }, svg);
        s2El("text", { x: L - 6, y: ys(v) + 4, "text-anchor": "end" }, svg, s2Int(v));
      }
      s2El("text", { x: 4, y: 14 }, svg, "draws");
      obs.forEach((c, j) => {
        if (c) s2El("rect", { x: L + j * bw + 1, y: ys(c), width: Math.max(1, bw - 2), height: B - ys(c), class: "ss-bar" }, svg);
      });
      if (M.sd > 0) {
        s2El("polyline", { points: exp.map((e, j) => (L + (j + 0.5) * bw).toFixed(1) + "," + ys(e).toFixed(1)).join(" "), class: "ss-exp" }, svg);
      }
      const k10 = M.n / 10;
      s2El("line", { x1: xs(k10), x2: xs(k10), y1: T, y2: B, class: "ss-ten" }, svg);

      // Newest draw: a marker that drops onto its bin
      const last = list[list.length - 1], jb = binOf(last), xL = L + (jb + 0.5) * bw, yTop = ys(obs[jb]);
      const u = S.dropAt && now ? Math.min(1, Math.max(0, (now - S.dropAt) / DROP_MS)) : 1;
      const yM = T + (yTop - T) * (1 - (1 - u) * (1 - u));
      s2El("path", { d: "M" + (xL - 5) + "," + (yM - 10) + " L" + (xL + 5) + "," + (yM - 10) + " L" + xL + "," + (yM - 2) + " Z", class: "ss-last" }, svg);

      s2El("line", { x1: L, x2: R, y1: B, y2: B, class: "s2-axis" }, svg);
      const xstep = W < 440 ? 40 : 20;
      for (let k = 450 - xstep * Math.floor(66 / xstep); k <= KMAX; k += xstep) {
        s2El("line", { x1: xs(k), x2: xs(k), y1: B, y2: B + 4, class: "s2-axis" }, svg);
        s2El("text", { x: xs(k), y: B + 16, "text-anchor": "middle" }, svg, String(k));
        s2El("text", { x: xs(k), y: B + 30, "text-anchor": "middle", class: "ss-pct" }, svg, (k / M.n * 100).toFixed(1) + "%");
      }
      s2El("text", { x: (L + R) / 2, y: H - 10, "text-anchor": "middle", class: "s2-title" }, svg, "flagged images in a " + s2Int(M.n) + "-image hold-out");
    }

    function renderText() {
      const M = theory(S.mode), list = draws(S.mode, S.D), D = list.length;
      let lo = Infinity, hi = -Infinity, s1 = 0;
      list.forEach(k => { lo = Math.min(lo, k); hi = Math.max(hi, k); s1 += k; });
      const mean = s1 / D;
      let ss = 0;
      list.forEach(k => { ss += (k - mean) * (k - mean); });
      const sd = D > 1 ? Math.sqrt(ss / (D - 1)) : 0;
      const pct = k => (k / M.n * 100).toFixed(3) + "%";
      const pp = (v, d) => (v / M.n * 100).toFixed(d) + " pp";
      const last = list[D - 1];
      readout.innerHTML =
        "<b>" + M.name + "</b>: hold-out of <b>" + s2Int(M.n) + "</b> images, <b>" + s2Int(D) + "</b> draw" + (D === 1 ? "" : "s") + "." +
        (S.mode === "class" ? " (4,500 here, not 4,502: taking 15% of each whole class, rounded per class, adds up to 4,500, while rounding the 18 class × flag groups separately adds up to 4,502.)" : "") + "<br>" +
        "Flagged images in the newest cut: <b>" + last + "</b> (" + pct(last) + " of the hold-out). Across all cuts: <b>" + lo + "–" + hi + "</b> (" + pct(lo) + " to " + pct(hi) + ").<br>" +
        "Spread (SD) of the flagged share: <b>" + pp(sd, 2) + "</b> in these cuts, <b>" + pp(M.sd, 3) + "</b> predicted. " +
        "Same number of each class in every cut: <b>" + M.cls + "</b>. Same number of flagged images in every cut: <b>" + M.flag + "</b>.";
      setNotice(root, M.flag === "yes"
        ? "<b>" + M.name + "</b>: every hold-out gets exactly <b>" + last + "</b> flagged images, so the flagged share cannot drift (SD <b>" + pp(sd, 2) + "</b>) and every split measures the same mix of clean and noisy images."
        : S.mode === "class"
          ? "<b>" + M.name + "</b>: balancing the classes does not fix the noise. Across " + s2Int(D) + " cuts the flagged count still runs from <b>" + lo + "</b> to <b>" + hi + "</b> (typical swing, SD, <b>" + pp(sd, 2) + "</b>), about as wide as simple random."
          : "<b>" + M.name + "</b>: the number of flagged images in a hold-out depends on luck. Across " + s2Int(D) + " cuts it runs from <b>" + lo + "</b> to <b>" + hi + "</b> (typical swing, SD, <b>" + pp(sd, 2) + "</b> of the hold-out).");
    }

    function sync() {
      s2Press(modeBtns, b => b.dataset.ssMode === S.mode);
      playBtn.disabled = s2ReduceMQ.matches;
      playBtn.textContent = S.playing ? "Pause" : "Play";
      playBtn.setAttribute("aria-pressed", String(S.playing));
    }
    function renderAll() { renderSvg(); renderText(); sync(); }
    function animateDrop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (s2ReduceMQ.matches) { S.dropAt = 0; renderAll(); return; }
      S.dropAt = performance.now();
      const step = t => {
        renderSvg(t);
        if (t - S.dropAt < DROP_MS) raf = requestAnimationFrame(step);
        else { raf = 0; S.dropAt = 0; }
      };
      raf = requestAnimationFrame(step);
      renderText(); sync();
    }
    function stop() { S.playing = false; clearTimeout(timer); timer = 0; }
    function setD(D, drop) {
      S.D = Math.min(MAX_D, Math.max(1, D));
      if (drop) animateDrop();
      else { S.dropAt = 0; renderAll(); }
    }
    function tick() {
      if (!S.playing) return;
      if (S.D >= MAX_D) { stop(); sync(); return; }
      setD(S.D + 1, true);
      timer = setTimeout(tick, TICK_MS);
    }

    modeBtns.forEach(b => b.addEventListener("click", () => { stop(); S.mode = b.dataset.ssMode; S.dropAt = 0; renderAll(); }));
    root.querySelectorAll("[data-ss-step]").forEach(b => b.addEventListener("click", () => {
      stop();
      const d = Number(b.dataset.ssStep);
      setD(S.D + d, d === 1);
    }));
    playBtn.addEventListener("click", () => {
      if (S.playing) { stop(); sync(); }
      else if (!s2ReduceMQ.matches) { S.playing = true; sync(); tick(); }
    });
    if (resetBtn) resetBtn.addEventListener("click", () => { stop(); S.mode = BASE.mode; S.D = BASE.D; S.dropAt = 0; renderAll(); });
    host.addEventListener("keydown", ev => {
      if (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return;
      ev.preventDefault();
      stop();
      setD(S.D + (ev.key === "ArrowRight" ? 1 : -1), ev.key === "ArrowRight");
    });
    s2ReduceMQ.addEventListener("change", () => { if (s2ReduceMQ.matches) stop(); sync(); });
    s2Observe(host, () => renderSvg());
    root.ssState = S;
    renderAll();
  }

  /* =====================================================================
     12. WIDGET 6 (STEP 2): CONFIDENCE INTERVAL CALCULATOR
     ===================================================================== */
  function initCICalc(root) {
    const host = root.querySelector(".s2-plot");
    const svg = host.querySelector("svg");
    const nSlider = root.querySelector('[data-ci="n"]');
    const pSlider = root.querySelector('[data-ci="p"]');
    const nOut = root.querySelector('[data-ci-out="n"]');
    const pOut = root.querySelector('[data-ci-out="p"]');
    const readout = root.querySelector(".widget-readout");
    const resetBtn = root.querySelector(".btn-reset");
    const presetBtns = Array.from(root.querySelectorAll("[data-ci-preset]"));
    const TOTAL = 30000, CHOSEN = 4500, PINS = [3000, 4500, 6000];
    const N_MIN = Number(nSlider.min), N_MAX = Number(nSlider.max);
    const BASE = { n: 4500, p: 85 };
    // Half-width in pp with z = 1.96, as in the page's table (±1.04 pp at n = 4,500, p = 85%)
    const hwPP = (pPct, n) => 1.96 * Math.sqrt((pPct / 100) * (1 - pPct / 100) / n) * 100;
    const S = { n: BASE.n, p: BASE.p };
    const signed = (v, d) => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(d);

    function renderSvg() {
      const H = 332, W = s2Frame(svg, host, 300, H), L = 46, R = W - 16;
      const n = S.n, train = TOTAL - 2 * n, hw = hwPP(S.p, n);

      // 1 · One fixed budget: every image given to Val and Test is taken from Train
      s2El("text", { x: 12, y: 15, class: "s2-title" }, svg, "One budget of 30,000 images");
      const bx = v => 12 + v / TOTAL * (R - 12);
      const yb = 24, hb = 20;
      s2El("rect", { x: bx(0), y: yb, width: bx(train) - bx(0), height: hb, class: "ci-train" }, svg);
      s2El("rect", { x: bx(train), y: yb, width: bx(train + n) - bx(train), height: hb, class: "ci-val" }, svg);
      s2El("rect", { x: bx(train + n), y: yb, width: bx(TOTAL) - bx(train + n), height: hb, class: "ci-test" }, svg);
      s2El("text", { x: 12, y: yb + hb + 15, class: "ci-lab-train" }, svg, "Train " + s2Int(train));
      const lab = s2El("text", { x: R, y: yb + hb + 15, "text-anchor": "end" }, svg);
      s2El("tspan", { class: "ci-lab-val" }, lab, "Val " + s2Int(n));
      s2El("tspan", null, lab, " · ");
      s2El("tspan", { class: "ci-lab-test" }, lab, "🔒 Test " + s2Int(n));

      // 2 · Half-width falls only as 1/√n
      const T2 = 102, B2 = 226;
      s2El("text", { x: 12, y: T2 - 16, class: "s2-title" }, svg, "95% CI half-width (pp) at p = " + S.p + "%, against split size n");
      const yTop = Math.ceil(hwPP(S.p, N_MIN) * 2) / 2;
      const xs = v => L + (v - N_MIN) / (N_MAX - N_MIN) * (R - L);
      const ys = v => B2 - v / yTop * (B2 - T2);
      const ystep = yTop > 3 ? 1 : 0.5;
      const cy = ys(hw);
      for (let v = 0; v <= yTop + 1e-9; v += ystep) {
        s2El("line", { x1: L, x2: R, y1: ys(v), y2: ys(v), class: "s2-grid" }, svg);
        // The current value's label sits on this axis; drop a tick label it would cover
        if (Math.abs(ys(v) - cy) >= 13) s2El("text", { x: L - 6, y: ys(v) + 4, "text-anchor": "end" }, svg, "±" + v.toFixed(1));
      }
      const pts = [];
      for (let v = N_MIN; v <= N_MAX; v += 50) pts.push(xs(v).toFixed(1) + "," + ys(hwPP(S.p, v)).toFixed(1));
      s2El("polyline", { points: pts.join(" "), class: "ci-curve" }, svg);
      const cx = xs(n);
      s2El("line", { x1: cx, x2: cx, y1: cy, y2: B2, class: "ci-guide" }, svg);
      s2El("line", { x1: L, x2: cx, y1: cy, y2: cy, class: "ci-guide" }, svg);
      PINS.forEach(v => {
        const y = ys(hwPP(S.p, v));
        s2El("circle", { cx: xs(v), cy: y, r: 4, class: "ci-pin" + (v === CHOSEN ? " ci-chosen" : "") }, svg);
        s2El("text", { x: xs(v) + 5, y: y - 8, class: "ci-pin-lab" + (v === CHOSEN ? " ci-chosen" : "") }, svg, "±" + hwPP(S.p, v).toFixed(2));
      });
      s2El("circle", { cx, cy, r: 6, class: "ci-now" }, svg);
      s2El("text", { x: L - 6, y: cy + 4, "text-anchor": "end", class: "ci-now-lab" }, svg, "±" + hw.toFixed(2));
      s2El("line", { x1: L, x2: R, y1: B2, y2: B2, class: "s2-axis" }, svg);
      s2El("line", { x1: L, x2: L, y1: T2, y2: B2, class: "s2-axis" }, svg);
      const ticks = W < 440 ? [3000, 4500, 6000, 10000] : [1000, 3000, 4500, 6000, 8000, 10000];
      ticks.forEach(v => {
        s2El("line", { x1: xs(v), x2: xs(v), y1: B2, y2: B2 + 4, class: "s2-axis" }, svg);
        s2El("text", { x: xs(v), y: B2 + 16, "text-anchor": v === N_MAX ? "end" : "middle" }, svg, s2Int(v));
      });
      s2El("text", { x: R, y: B2 + 31, "text-anchor": "end" }, svg, "split size n (Val = Test)");

      // 3 · The interval itself on the accuracy axis
      const yA = H - 22, a0 = S.p - 5, a1 = S.p + 5;
      const xa = v => 12 + (v - a0) / (a1 - a0) * (R - 12);
      s2El("text", { x: 12, y: yA - 34, class: "s2-title" }, svg, "95% CI at n = " + s2Int(n) + ": " + S.p + "% ± " + hw.toFixed(2) + " pp");
      const lo = Math.max(0, S.p - hw), hi = Math.min(100, S.p + hw);
      s2El("line", { x1: xa(lo), x2: xa(hi), y1: yA - 12, y2: yA - 12, class: "ci-int" }, svg);
      [lo, hi].forEach(v => s2El("line", { x1: xa(v), x2: xa(v), y1: yA - 19, y2: yA - 5, class: "ci-cap" }, svg));
      s2El("circle", { cx: xa(S.p), cy: yA - 12, r: 3.5, class: "ci-mid" }, svg);
      s2El("line", { x1: 12, x2: R, y1: yA, y2: yA, class: "s2-axis" }, svg);
      const astep = W < 440 ? 2 : 1;
      for (let v = Math.ceil(a0); v <= Math.min(100, a1); v += astep) {
        s2El("line", { x1: xa(v), x2: xa(v), y1: yA, y2: yA + 4, class: "s2-axis" }, svg);
        s2El("text", { x: xa(v), y: yA + 16, "text-anchor": xa(v) < 26 ? "start" : xa(v) > R - 14 ? "end" : "middle" }, svg, v + "%");
      }
    }

    function renderText() {
      const n = S.n, p = S.p / 100, hw = hwPP(S.p, n), se = Math.sqrt(p * (1 - p) / n) * 100;
      const lo = Math.max(0, S.p - hw), hi = Math.min(100, S.p + hw);
      const train = TOTAL - 2 * n, dHw = hw - hwPP(S.p, CHOSEN), dTrain = train - (TOTAL - 2 * CHOSEN);
      readout.innerHTML =
        "With <b>" + s2Int(n) + "</b> images and <b>" + S.p + "%</b> accuracy: standard error <b>" + se.toFixed(2) + " pp</b>, " +
        "95% interval <b>±" + hw.toFixed(2) + " pp</b>, that is <code>" + lo.toFixed(2) + "%</code> to <code>" + hi.toFixed(2) + "%</code>.<br>" +
        (n === CHOSEN
          ? "This is the chosen 70/15/15 split: <span class='tag tag-train'>Train " + s2Int(train) + "</span> <span class='tag tag-val'>Val " + s2Int(n) + "</span> <span class='tag tag-test'>🔒 Test " + s2Int(n) + "</span>."
          : "Compared with our 4,500: the interval is <b>" + Math.abs(dHw).toFixed(2) + " pp " + (dHw < 0 ? "tighter" : "looser") + "</b>, with <b>" + s2Int(Math.abs(dTrain)) + "</b> " + (dTrain < 0 ? "fewer" : "more") + " training images.");
      const atP = S.p === BASE.p ? "" : " at the same accuracy";
      setNotice(root, n === CHOSEN
        ? "With <b>" + s2Int(n) + "</b> validation images at " + S.p + "% accuracy, the 95% interval around the score is <b>±" + hw.toFixed(2) + " pp</b>: this is our 70/15/15 split, which leaves " + s2Int(train) + " images for training."
        : "With <b>" + s2Int(n) + "</b> validation images at " + S.p + "% accuracy, the 95% interval around the score is <b>±" + hw.toFixed(2) + " pp</b>. That is <b>" + Math.abs(dHw).toFixed(2) + " pp " +
          (dHw < 0 ? "tighter" : "looser") + "</b> than our 4,500 images would give" + atP + ", " + (dTrain < 0 ? "and it costs <b>" + s2Int(-dTrain) + "</b> training images." : "in return for <b>" + s2Int(dTrain) + "</b> more training images."));
      nOut.textContent = s2Int(n) + " images";
      pOut.textContent = S.p + "%";
      nSlider.value = String(n);
      pSlider.value = String(S.p);
      s2Press(presetBtns, b => b.dataset.ciPreset === n + "," + S.p);
    }
    function renderAll() { renderSvg(); renderText(); }
    function set(n, p) { S.n = n; S.p = p; renderAll(); }

    nSlider.addEventListener("input", () => set(parseInt(nSlider.value, 10), S.p));
    pSlider.addEventListener("input", () => set(S.n, parseInt(pSlider.value, 10)));
    presetBtns.forEach(btn => btn.addEventListener("click", () => {
      const [nv, pv] = btn.dataset.ciPreset.split(",").map(Number);
      set(nv, pv);
    }));
    if (resetBtn) resetBtn.addEventListener("click", () => set(BASE.n, BASE.p));
    s2Observe(host, renderSvg);
    root.ciState = S;
    renderAll();
  }

  /* =====================================================================
     13. WIDGET 7 (STEP 2): SHA-256 ORDERING EXPLORER
     ===================================================================== */
  function initSha256Widget(root) {
    const idxInput = root.querySelector('input[type="number"]');
    const singleOut = root.querySelector(".sha-single");
    const tbody = root.querySelector("tbody");
    const host = root.querySelector(".s2-plot");
    const svg = host.querySelector("svg");
    const stageOut = root.querySelector(".sh-stage");
    const playBtn = root.querySelector("[data-sh-play]");
    const resetBtn = root.querySelector(".btn-reset");
    const presetBtns = Array.from(root.querySelectorAll("[data-sha-idx]"));
    const TWO64 = 18446744073709551616;   // 2^64: keys are 8-byte unsigned integers
    const LAST = 3, STEP_MS = 1200;
    const S = { idx: 0, stage: LAST, rows: [], focus: null, playing: false };
    let token = 0, timer = 0;
    const nSlice = m => Math.floor((m * 15 + 50) / 100);   // n_test = n_val = (m*15 + 50)//100
    const sliceOf = (rank, m) => (rank < nSlice(m) ? "test" : rank < 2 * nSlice(m) ? "val" : "train");

    function stageText() {
      const m = S.rows.length || 8, t = nSlice(m);
      return [
        "<b>Step 1 of 4.</b> Eight inputs in index order, each written as the string <code>\"3007:i\"</code>.",
        "<b>Step 2 of 4.</b> Hash each string with SHA-256 and read its first 8 bytes as one unsigned integer: a key between 0 and 2<sup>64</sup>. Neighbouring indices land far apart.",
        "<b>Step 3 of 4.</b> Sort the keys: rank 1 holds the smallest key. Every Python and NumPy version gives this same order.",
        "<b>Step 4 of 4.</b> Slice the sorted list: the first ⌊(15 × " + m + " + 50)/100⌋ = " + t + " (15% of " + m + ", rounded) go to 🔒 Test, the next " + t + " to Val, the other " + (m - 2 * t) + " to Train, as the real split does inside each of its 18 groups."
      ][S.stage];
    }

    function renderSvg() {
      const H = 242, W = s2Frame(svg, host, 520, H), G = 86, R = W - 12;
      const m = S.rows.length;
      const yA = 30, yK = 118, yC = 196, gap = (R - G) / Math.max(1, m), sw = Math.min(64, gap - 8);
      const cx = j => G + (j + 0.5) * gap;
      const kx = r => G + Number(r.key) / TWO64 * (R - G);
      const cls = (r, base) => base + (r.i === S.idx ? " sh-sel" : "") + (S.focus !== null && S.focus !== r.i ? " sh-dim" : "");

      s2El("text", { x: 12, y: yA + 4, class: "s2-title" }, svg, "index i");
      s2El("text", { x: 12, y: yK - 3, class: "s2-title" }, svg, "SHA-256 key");
      s2El("text", { x: 12, y: yK + 12 }, svg, "first 8 bytes");
      s2El("text", { x: 12, y: yC + 4, class: "s2-title" }, svg, "rank by key");
      s2El("line", { x1: G, x2: R, y1: yK, y2: yK, class: "s2-axis" }, svg);
      [0, 0.25, 0.5, 0.75, 1].forEach(f => s2El("line", { x1: G + f * (R - G), x2: G + f * (R - G), y1: yK - 4, y2: yK + 4, class: "s2-axis" }, svg));

      // Rays first, so slots and points sit on top of them
      S.rows.forEach(r => {
        if (S.stage >= 1) s2El("line", { x1: cx(r.pos), y1: yA + 12, x2: kx(r), y2: yK - 5, class: cls(r, "sh-ray"), "data-i": r.i }, svg);
        if (S.stage >= 2) s2El("line", { x1: kx(r), y1: yK + 5, x2: cx(r.rank), y2: yC - 12, class: cls(r, "sh-ray"), "data-i": r.i }, svg);
      });
      [["0", ""], ["2", "62"], ["2", "63"], ["3·2", "62"], ["2", "64"]].forEach(([b, sup], j) => {
        const attrs = { x: G + j / 4 * (R - G), y: yK + 18, "text-anchor": j === 0 ? "start" : j === 4 ? "end" : "middle", class: "sh-tick" };
        if (sup) s2Script(svg, attrs, b, sup, "super"); else s2El("text", attrs, svg, b);
      });
      S.rows.forEach(r => {
        s2El("rect", { x: cx(r.pos) - sw / 2, y: yA - 12, width: sw, height: 24, rx: 5, class: cls(r, "sh-slot"), "data-i": r.i }, svg);
        s2El("text", { x: cx(r.pos), y: yA + 4, "text-anchor": "middle", class: cls(r, "sh-slot-text"), "data-i": r.i }, svg, String(r.i));
        if (S.stage >= 1) s2El("circle", { cx: kx(r), cy: yK, r: 4.5, class: cls(r, "sh-pt"), "data-i": r.i }, svg);
      });
      const byRank = S.rows.slice().sort((a, b) => a.rank - b.rank);
      byRank.forEach((r, j) => {
        const slice = S.stage >= LAST ? " sh-" + sliceOf(j, m) : "";
        s2El("rect", { x: cx(j) - sw / 2, y: yC - 12, width: sw, height: 24, rx: 5, class: (S.stage >= 2 ? cls(r, "sh-slot") : "sh-slot sh-empty") + slice, "data-i": S.stage >= 2 ? r.i : "" }, svg);
        if (S.stage >= 2) s2El("text", { x: cx(j), y: yC + 4, "text-anchor": "middle", class: cls(r, "sh-slot-text"), "data-i": r.i }, svg, String(r.i));
      });
      if (S.stage >= LAST && m) {
        const t = nSlice(m);
        s2El("text", { x: cx(0), y: yC + 30, "text-anchor": "middle", class: "sh-lab-test" }, svg, "🔒 Test");
        s2El("text", { x: cx(t), y: yC + 30, "text-anchor": "middle", class: "sh-lab-val" }, svg, "Val");
        const x1 = cx(2 * t) - sw / 2, x2 = cx(m - 1) + sw / 2;
        s2El("path", { d: "M" + x1 + "," + (yC + 15) + " v5 H" + x2 + " v-5", class: "sh-bracket" }, svg);
        s2El("text", { x: (x1 + x2) / 2, y: yC + 34, "text-anchor": "middle", class: "sh-lab-train" }, svg, "Train (" + (m - 2 * t) + ")");
      }
    }

    function renderText() {
      stageOut.innerHTML = stageText();
      const me = S.rows.find(r => r.i === S.idx);
      if (me) {
        singleOut.innerHTML =
          "<div><b>Input string:</b> <code>\"3007:" + me.i + "\"</code></div>" +
          "<div><b>Full SHA-256:</b> <code>" + me.hex + "</code></div>" +
          "<div><b>First 8 bytes (sort key):</b> <code>0x" + me.f8 + "</code> = <code>" + me.key.toString() + "</code> (" + (Number(me.key) / TWO64 * 100).toFixed(1) + "% of the way to 2<sup>64</sup>)</div>";
      }
      const m = S.rows.length;
      tbody.innerHTML = S.rows.slice().sort((a, b) => a.rank - b.rank).map(r => {
        const slice = sliceOf(r.rank, m);
        const badge = slice === "test" ? "<span class='tag tag-test'>🔒 Test</span>"
          : slice === "val" ? "<span class='tag tag-val'>Val</span>" : "<span class='tag tag-train'>Train</span>";
        return "<tr" + (r.i === S.idx ? " class='hl-row'" : "") + "><td class='num'>" + (r.rank + 1) + "</td>" +
          "<td><code>\"3007:" + r.i + "\"</code></td>" +
          "<td><code>0x" + r.f8 + "</code></td>" +
          "<td class='num'><code>" + r.key.toString() + "</code></td>" +
          "<td>" + badge + "</td></tr>";
      }).join("");
      if (me) {
        const sl = sliceOf(me.rank, m), pctUp = (Number(me.key) / TWO64 * 100).toFixed(1);
        const where = sl === "test" ? "🔒 Test" : sl === "val" ? "Val" : "Train";
        setNotice(root, [
          "Step 1: the eight images of this 8-image example wait in index order; image <code>" + me.i + "</code> has no key yet.",
          "Step 2: image <code>" + me.i + "</code> gets its key, <b>" + pctUp + "%</b> of the way up the range from 0 to 2<sup>64</sup>; neighbouring indices land far apart.",
          "Step 3: sorted by key, image <code>" + me.i + "</code> is rank <b>" + (me.rank + 1) + " of " + m + "</b>.",
          "Image <code>" + me.i + "</code> gets a key <b>" + pctUp + "%</b> of the way up the range, so in this 8-image example it sorts to rank <b>" + (me.rank + 1) + " of " + m + "</b> and lands in <b>" + where +
            "</b>. Now try the next index: its key falls somewhere unrelated, although the two numbers are neighbours."
        ][S.stage]);
      }
    }

    function sync() {
      s2Press(presetBtns, b => Number(b.dataset.shaIdx) === S.idx);
      playBtn.disabled = s2ReduceMQ.matches;
      playBtn.textContent = S.playing ? "Pause" : "Play";
      playBtn.setAttribute("aria-pressed", String(S.playing));
    }
    function renderAll() { if (S.rows.length) { renderSvg(); renderText(); } sync(); }

    async function compute() {
      let idx = parseInt(idxInput.value, 10);
      if (isNaN(idx) || idx < 0) idx = 0;
      if (idx > 29999) idx = 29999;
      const clampOut = root.querySelector(".sha-clamp");
      if (clampOut) clampOut.textContent = parseInt(idxInput.value, 10) > 29999 ? "The largest index is 29,999, so 29,999 is shown." : "";
      S.idx = idx;
      const my = ++token;
      const list = idx <= 7 ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 1, 2, 3, 4, 5, 6, idx];
      const rows = await Promise.all(list.map(async (i, pos) => {
        const hex = await sha256Hex("3007:" + i);
        return { i, pos, hex, f8: hex.slice(0, 16), key: BigInt("0x" + hex.slice(0, 16)) };
      }));
      if (my !== token) return;
      // Python: sorted((int.from_bytes(digest[:8], "big"), i) for i in idx)
      rows.slice().sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : a.i - b.i)).forEach((r, rank) => { r.rank = rank; });
      S.rows = rows;
      renderAll();
    }

    function stop() { S.playing = false; clearTimeout(timer); timer = 0; }
    function setStage(s) { S.stage = Math.min(LAST, Math.max(0, s)); renderAll(); }
    function tick() {
      if (!S.playing) return;
      S.stage = Math.min(LAST, S.stage + 1);
      if (S.stage >= LAST) stop();
      renderAll();
      if (S.playing) timer = setTimeout(tick, STEP_MS);
    }
    function setIdx(v) { stop(); idxInput.value = String(v); S.stage = LAST; compute(); }

    idxInput.addEventListener("input", () => { stop(); S.stage = LAST; compute(); });
    presetBtns.forEach(btn => btn.addEventListener("click", () => setIdx(btn.dataset.shaIdx)));
    root.querySelectorAll("[data-sh-step]").forEach(b => b.addEventListener("click", () => { stop(); setStage(S.stage + Number(b.dataset.shStep)); }));
    playBtn.addEventListener("click", () => {
      if (S.playing) { stop(); sync(); return; }
      if (s2ReduceMQ.matches) return;
      S.playing = true;
      setStage(0);
      timer = setTimeout(tick, STEP_MS);
    });
    if (resetBtn) resetBtn.addEventListener("click", () => setIdx(0));
    host.addEventListener("keydown", ev => {
      if (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return;
      ev.preventDefault();
      stop();
      setStage(S.stage + (ev.key === "ArrowRight" ? 1 : -1));
    });
    // Hover or tap an input, key, or rank to follow that one index through the pipeline
    const focusOf = ev => { const g = ev.target.closest && ev.target.closest("[data-i]"); return g && g.dataset.i !== "" ? Number(g.dataset.i) : null; };
    host.addEventListener("pointerover", ev => { const f = focusOf(ev); if (f !== S.focus) { S.focus = f; renderSvg(); } });
    host.addEventListener("pointerleave", () => { if (S.focus !== null) { S.focus = null; renderSvg(); } });
    host.addEventListener("click", ev => { const f = focusOf(ev); if (f !== null) { idxInput.value = String(f); S.idx = f; renderAll(); } });
    s2ReduceMQ.addEventListener("change", () => { if (s2ReduceMQ.matches) stop(); sync(); });
    s2Observe(host, () => { if (S.rows.length) renderSvg(); });
    root.shState = S;
    compute();
  }

  /* =====================================================================
     14. WIDGET 8A (STEP 2): TRAIN-ONLY TAU EXPLORER (20 BINS)
     ===================================================================== */
  function initTauExplorer(root) {
    const host = root.querySelector(".s2-plot");
    const svg = host.querySelector("svg");
    const readout = root.querySelector(".widget-readout");
    const scanOut = root.querySelector(".tx-scan");
    const zSlider = root.querySelector('[data-tx="z"]');
    const zOut = root.querySelector('[data-tx-out="z"]');
    const ruleBtns = Array.from(root.querySelectorAll("[data-tx-rule]"));
    const quotes = Array.from(root.querySelectorAll("[data-tx-quote]"));
    const presetBtns = Array.from(root.querySelectorAll("[data-tx-z]"));
    const playBtn = root.querySelector("[data-tx-play]");
    const resetBtn = root.querySelector(".btn-reset");
    const D = TAU_THRESHOLDS, BINS = D.bins, NB = BINS.length, STEP_MS = 800;
    // Clean anchor (02_split.ipynb §4): pooled 1-NN rate over the bins whose upper edge is at or below the train median
    const ANCHOR = BINS.filter(b => b.upper <= D.train_median + 1e-12);
    const ANCHOR_K = ANCHOR.reduce((a, b) => a + b.k, 0), ANCHOR_N = ANCHOR.reduce((a, b) => a + b.n, 0);
    const BASE = { rule: "tau", z: Z95, sel: 19 };
    const S = { rule: BASE.rule, z: BASE.z, step: null, sel: BASE.sel, playing: false };
    const geo = { L: 0, colW: 1 };
    let timer = 0;
    const pct = (v, d) => (v * 100).toFixed(d === undefined ? 2 : d) + "%";
    // erf for z ≥ 0 (Abramowitz & Stegun 7.1.26, error < 1.5e-7): confidence = erf(z / √2)
    function erf(x) {
      const t = 1 / (1 + 0.3275911 * x);
      return 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    }
    const confTxt = z => { const c = erf(z / Math.SQRT2); return c > 0.99995 ? "> 99.99%" : (c * 100).toFixed(2) + "%"; };

    // Both rules from 02_split.ipynb §4: the lowest bin i such that every bin from i to 19 passes.
    function evaluate(z) {
      const ci = BINS.map(b => { const w = wilsonInterval(b.k, b.n, z); return { lo: Math.max(0, w.lo), hi: Math.min(1, w.hi) }; });
      const pass = {
        tau: ci.map(c => c.lo <= D.chance && D.chance <= c.hi),
        trans: ci.map(c => c.hi < D.anchor)
      };
      const lowest = ok => { let i = NB; while (i > 0 && ok[i - 1]) i--; return i < NB ? i : null; };
      return { ci, pass, bin: { tau: lowest(pass.tau), trans: lowest(pass.trans) } };
    }
    // Bins the scan checks, from bin 19 down to the first failure (or to bin 0)
    const scanLen = E => { const b = E.bin[S.rule]; return b === null ? 1 : NB - b + (b > 0 ? 1 : 0); };
    const shown = E => (S.step === null ? scanLen(E) : Math.min(S.step, scanLen(E)));

    function renderSvg() {
      const H = S.rule === "trans" ? 362 : 346, W = s2Frame(svg, host, 560, H), L = 50, R = W - 14, T = 58, B = 250;
      const E = evaluate(S.z), k = shown(E), done = k >= scanLen(E);
      const colW = (R - L) / NB, xb = i => L + i * colW, xc = i => L + (i + 0.5) * colW;
      geo.L = L; geo.colW = colW;
      const hiMax = Math.max(...E.ci.map(c => c.hi));
      const yTop = Math.min(1, Math.max(0.85, Math.ceil((hiMax + 0.02) * 20) / 20));
      const ys = r => B - r / yTop * (B - T);
      const tb = E.bin.tau, rb = E.bin.trans;
      // The τ scan shows only chance, the bins and τ; the clean anchor and transition_low appear with their own scan
      const trMode = S.rule === "trans";
      const streak0 = tb === null ? NB : tb, trans0 = trMode ? Math.min(rb === null ? NB : rb, streak0) : streak0;
      const bandOf = i => (i >= streak0 ? "streak" : i >= trans0 ? "trans" : "clean");

      // Bands from the current thresholds; labels laid out right to left so they never overlap
      const bands = [[0, trans0, "clean", (trMode ? "Clean" : "Below τ") + " · bins 0–" + (trans0 - 1)], [trans0, streak0, "trans", "Transition"], [streak0, NB, "streak", "Streak"]]
        .filter(b => b[1] > b[0]);
      let rightEdge = R;
      bands.slice().reverse().forEach(([a, b, c, label]) => {
        s2El("rect", { x: xb(a), y: T, width: xb(b) - xb(a), height: B - T, class: "tx-band-" + c }, svg);
        const w = label.length * 6.4;
        const x = Math.min(rightEdge, Math.max((xb(a) + xb(b)) / 2 + w / 2, L + w));
        s2El("text", { x, y: 14, "text-anchor": "end", class: "tx-lab-" + c }, svg, label);
        rightEdge = x - w - 8;
      });

      // Selected bin and (while scanning) the bin just checked
      s2El("rect", { x: xb(S.sel), y: T, width: colW, height: B - T, class: "tx-sel-col" }, svg);
      if (!done && k > 0) s2El("rect", { x: xb(NB - k) + 1, y: T + 1, width: colW - 2, height: B - T - 2, class: "tx-head" }, svg);

      for (let v = 0; v <= yTop + 1e-9; v += 0.2) {
        s2El("line", { x1: L, x2: R, y1: ys(v), y2: ys(v), class: "s2-grid" }, svg);
        s2El("text", { x: L - 6, y: ys(v) + 4, "text-anchor": "end" }, svg, pct(v, 0));
      }
      const yAn = ys(D.anchor), yCh = ys(D.chance);
      if (trMode) {
        s2El("line", { x1: L, x2: R, y1: yAn, y2: yAn, class: "tx-anchor" }, svg);
        s2El("text", { x: L - 6, y: yAn + 4, "text-anchor": "end", class: "tx-anchor-lab" }, svg, pct(D.anchor));
      }
      s2El("text", { x: 12, y: (T + B) / 2, "text-anchor": "middle", transform: "rotate(-90 12 " + (T + B) / 2 + ")", class: "s2-title" }, svg, "same-label neighbour rate");
      // Threshold lines run the full plot height: at the scan candidate while scanning, else at the rule's bin
      const passesSoFar = (() => { let p = 0; while (p < k && E.pass[S.rule][NB - 1 - p]) p++; return p; })();
      const scanningRule = r => r === S.rule && !done;
      const lineBin = r => (scanningRule(r) ? (passesSoFar > 0 ? NB - passesSoFar : null) : E.bin[r]);
      // "clean anchor" sits above its line over the run of bins whose CIs reach least high, never across a threshold line
      const anSpan = Math.max(1, Math.ceil(84 / colW)), cuts = ["trans", "tau"].map(lineBin).filter(v => v !== null);
      let anAt = 0, anTop = Infinity;
      for (let a = 0; a + anSpan <= NB; a++) {
        if (cuts.some(c => c > a && c < a + anSpan)) continue;
        const top = Math.max(...E.ci.slice(a, a + anSpan).map(c => c.hi));
        if (top < anTop) { anTop = top; anAt = a; }
      }
      if (trMode) s2El("text", { x: (xb(anAt) + xb(anAt + anSpan)) / 2, y: yAn - 10, "text-anchor": "middle", class: "tx-anchor-lab" }, svg, "clean anchor");
      s2El("line", { x1: L, x2: R, y1: yCh, y2: yCh, class: "tx-chance" }, svg);
      s2El("text", { x: L - 6, y: yCh + 4, "text-anchor": "end", class: "tx-chance-lab" }, svg, pct(D.chance));
      s2El("text", { x: L + 4, y: yCh + 15, class: "tx-chance-lab" }, svg, "chance");

      s2El("polyline", { points: BINS.map((b, i) => xc(i).toFixed(1) + "," + ys(b.k / b.n).toFixed(1)).join(" "), class: "tx-path" }, svg);
      BINS.forEach((b, i) => {
        const c = E.ci[i], cls = "tx-" + bandOf(i);
        s2El("line", { x1: xc(i), x2: xc(i), y1: ys(c.hi), y2: ys(c.lo), class: "tx-ci " + cls }, svg);
        [c.lo, c.hi].forEach(v => s2El("line", { x1: xc(i) - 3.5, x2: xc(i) + 3.5, y1: ys(v), y2: ys(v), class: "tx-ci " + cls }, svg));
        s2El("circle", { cx: xc(i), cy: ys(b.k / b.n), r: i === S.sel ? 5 : 3.6, class: "tx-dot " + cls }, svg);
      });

      // Threshold lines: transition_low on the upper label row, τ on the lower one
      [["trans", T - 27], ["tau", T - 10]].filter(([r]) => trMode || r === "tau").forEach(([r, yl]) => {
        const active = r === S.rule, scanning = scanningRule(r);
        const bin = lineBin(r);
        const cls = "tx-thr tx-thr-" + r + (active ? " tx-thr-on" : "") + (scanning ? " tx-thr-cand" : "");
        if (bin === null) {
          if (!scanning) {
            const t = s2El("text", { x: R, y: yl, "text-anchor": "end", class: "tx-thr-lab-" + r }, svg, r === "tau" ? "no " : "no transition_low");
            if (r === "tau") { s2El("tspan", { class: "s2-it" }, t, "τ"); s2El("tspan", null, t, ": bin 19's CI misses chance"); }
          }
          return;
        }
        const x = xb(bin), value = BINS[bin].lower.toFixed(4);
        s2El("line", { x1: x, x2: x, y1: yl + 4, y2: B, class: cls }, svg);
        const t = s2El("text", { x: x - 4, y: yl, "text-anchor": "end", class: "tx-thr-lab-" + r }, svg);
        if (r === "tau") { s2El("tspan", { class: "s2-it" }, t, "τ"); s2El("tspan", null, t, (scanning ? " candidate " : " = ") + value); }
        else { s2El("tspan", { class: "s2-code" }, t, "transition_low"); s2El("tspan", null, t, (scanning ? " candidate " : " = ") + value); }
      });
      s2El("line", { x1: L, x2: R, y1: B, y2: B, class: "s2-axis" }, svg);

      // Bin numbers double as the scan record: ✓ green, ✗ red for the active rule
      const rNum = colW >= 20 ? 9 : 7;
      BINS.forEach((b, i) => {
        const j = NB - 1 - i, checked = j < k;
        const state = checked ? (E.pass[S.rule][i] ? " tx-ok" : " tx-fail") : "";
        if (colW < 18 && i % 2 && !checked && i < 17) return;
        s2El("circle", { cx: xc(i), cy: B + 16, r: rNum, class: "tx-num" + state + (i === S.sel ? " tx-num-sel" : "") }, svg);
        s2El("text", { x: xc(i), y: B + 20, "text-anchor": "middle", class: "tx-num-text" + state }, svg, String(i));
      });
      const edges = (trMode ? [0, ANCHOR.length, rb, tb] : [0, tb]).filter((v, j, a) => v !== null && a.indexOf(v) === j);
      edges.forEach(i => {
        s2El("line", { x1: xb(i), x2: xb(i), y1: B + 29, y2: B + 33, class: "s2-axis" }, svg);
        s2El("text", { x: xb(i), y: B + 44, "text-anchor": i === 0 ? "start" : "middle", class: "s2-code" }, svg, BINS[i].lower.toFixed(2));
      });
      if (trMode) {
        const a1 = xb(ANCHOR.length);
        s2El("path", { d: "M" + (xb(0) + 2) + "," + (B + 50) + " v5 H" + (a1 - 2) + " v-5", class: "tx-bracket" }, svg);
        s2El("text", { x: xb(0), y: B + 68, class: "tx-anchor-lab" }, svg,
          "anchor bins 0–" + (ANCHOR.length - 1) + " (upper edge ≤ median " + D.train_median.toFixed(4) + "): " + s2Int(ANCHOR_K) + " / " + s2Int(ANCHOR_N) + " = " + pct(ANCHOR_K / ANCHOR_N));
      }
      s2El("text", { x: xb(0), y: B + (S.rule === "trans" ? 104 : 66), class: "s2-title" }, svg, "numbers under the axis: streak score at the bin edges");
      s2El("text", { x: R, y: B + 88, "text-anchor": "end", class: "s2-title" }, svg, "20 equal-count train bins (≈1,050 images each)");
    }

    function scanText(E) {
      const r = S.rule, k = shown(E), len = scanLen(E);
      const name = r === "tau" ? "τ" : "<code>transition_low</code>";
      const crit = r === "tau" ? "the interval contains chance " + pct(D.chance) : "the interval's upper end is below the clean anchor " + pct(D.anchor);
      const parts = [];
      for (let j = 0; j < k; j++) {
        const i = NB - 1 - j, c = E.ci[i], ok = E.pass[r][i];
        const why = r === "tau"
          ? (ok ? "[" + pct(c.lo) + ", " + pct(c.hi) + "]" : c.lo > D.chance ? "lower bound " + pct(c.lo) + " > chance" : "upper bound " + pct(c.hi) + " < chance")
          : (ok ? "upper " + pct(c.hi) : "upper " + pct(c.hi) + " ≥ anchor");
        parts.push("bin " + i + " " + (ok ? "✓" : "✗") + " (" + why + ")");
      }
      let end = "";
      if (k >= len) {
        end = E.bin[r] === null
          ? " ⇒ bin 19 already fails, so no bin qualifies and the rule gives no " + name + "."
          : " ⇒ " + name + " = lower edge of bin " + E.bin[r] + " = <b>" + BINS[E.bin[r]].lower.toFixed(4) + "</b>.";
      }
      return (k >= len ? "<b>Scan finished.</b> " : "") + "<b>Scan for " + name + "</b>, keeping bins while " + crit + ", from bin 19 down: " + (parts.length ? parts.join(" → ") : "press Next or Play.") + end;
    }

    function renderText() {
      const E = evaluate(S.z), b = BINS[S.sel], c = E.ci[S.sel];
      const yes = v => (v ? "<b class='tx-yes'>yes</b>" : "<b class='tx-no'>no</b>");
      const range = (S.sel === 0 ? "[" : "(") + b.lower.toFixed(4) + ", " + b.upper.toFixed(4) + "]";
      const tb = E.bin.tau, rb = E.bin.trans;
      readout.innerHTML =
        "<b>Bin " + b.bin + "</b>: images with streak score (<code>line_ratio</code>) from " + b.lower.toFixed(4) + " to " + b.upper.toFixed(4) + " (" + s2Int(b.n) + " training images).<br>" +
        "Most similar training image has the same label: <b>" + b.k + " of " + s2Int(b.n) + " = " + pct(b.k / b.n) + "</b>; " + confTxt(S.z) + " interval " + pct(c.lo) + " to " + pct(c.hi) +
        "; χ² = " + b.chi2.toFixed(1) + " (a test of whether the bin's class counts look like chance; below the 5% critical value 15.51 they cannot be told apart from it).<br>" +
        "Test for τ (interval contains chance, " + pct(D.chance) + "): " + yes(E.pass.tau[S.sel]) + ". Test for <code>transition_low</code> (interval entirely below the clean level, " + pct(D.anchor) + "): " + yes(E.pass.trans[S.sel]) + ".<br>" +
        "Result: " + (tb !== null ? "τ = lower edge of bin " + tb + " = <b>" + BINS[tb].lower.toFixed(4) + "</b>" : "<b>no τ</b> (bin 19's interval excludes chance)") +
        " · " + (rb !== null ? "<code>transition_low</code> = lower edge of bin " + rb + " = <b>" + BINS[rb].lower.toFixed(4) + "</b>" : "<b>no <code>transition_low</code></b>") +
        (Math.abs(S.z - Z95) < 1e-9 ? " (the values in <code>artifacts/split.json</code>, the saved split)." : ".");
      scanOut.innerHTML = scanText(E);
      const share = pct(b.k / b.n), lo = pct(c.lo), hi = pct(c.hi);
      let note;
      if (S.rule === "tau") {
        note = E.pass.tau[S.sel]
          ? "In bin " + b.bin + " only <b>" + share + "</b> of images have a most similar image with the same label. Its interval, " + lo + " to " + hi + ", contains chance (" + pct(D.chance) + "), so these labels are no better than random."
          : "In bin " + b.bin + " the share is <b>" + share + "</b>, and the whole interval, " + lo + " to " + hi + ", lies " + (c.lo > D.chance ? "above" : "below") + " chance (" + pct(D.chance) + "), so bin " + b.bin + "'s labels are " + (c.lo > D.chance ? "still better than random." : "worse than random.");
        note += tb !== null ? " τ = <b>" + BINS[tb].lower.toFixed(4) + "</b>, the start of bin " + tb + "." : " With intervals this narrow even bin 19 misses chance, so the rule finds no τ.";
      } else {
        note = E.pass.trans[S.sel]
          ? "Bin " + b.bin + "'s interval tops out at <b>" + hi + "</b>, below the clean anchor (" + pct(D.anchor) + "): this bin is already worse than clean data."
          : "Bin " + b.bin + "'s interval reaches up to <b>" + hi + "</b>, at or above the clean anchor (" + pct(D.anchor) + "), so bin " + b.bin + " still counts as clean.";
        note += rb !== null ? " <code>transition_low</code> = <b>" + BINS[rb].lower.toFixed(4) + "</b>, the start of bin " + rb + "." : " No bin range qualifies, so there is no <code>transition_low</code>.";
      }
      setNotice(root, note);
    }

    function sync() {
      s2Press(ruleBtns, b => b.dataset.txRule === S.rule);
      quotes.forEach(q => q.classList.toggle("active", q.dataset.txQuote === S.rule));
      s2Press(presetBtns, b => Math.abs(Number(b.dataset.txZ) - S.z) < 1e-9);
      zSlider.value = S.z.toFixed(2);
      zOut.textContent = "z = " + S.z.toFixed(2) + " (" + confTxt(S.z) + ")";
      playBtn.disabled = s2ReduceMQ.matches;
      playBtn.textContent = S.playing ? "Pause" : "Play";
      playBtn.setAttribute("aria-pressed", String(S.playing));
    }
    function renderAll() { renderSvg(); renderText(); sync(); }
    function stop() { S.playing = false; clearTimeout(timer); timer = 0; }
    function setStep(k) {
      const E = evaluate(S.z), len = scanLen(E);
      k = Math.min(len, Math.max(0, k));
      S.step = k >= len ? null : k;
      if (k > 0) S.sel = NB - k;
      renderAll();
    }
    function tick() {
      if (!S.playing) return;
      const E = evaluate(S.z);
      setStep(shown(E) + 1);
      if (S.step === null) { stop(); sync(); return; }
      timer = setTimeout(tick, STEP_MS);
    }
    function setZ(z) { stop(); S.z = z; S.step = null; renderAll(); }

    ruleBtns.forEach(b => b.addEventListener("click", () => { stop(); S.rule = b.dataset.txRule; S.step = null; renderAll(); }));
    root.querySelectorAll("[data-tx-step]").forEach(b => b.addEventListener("click", () => {
      stop();
      setStep(shown(evaluate(S.z)) + Number(b.dataset.txStep));
    }));
    playBtn.addEventListener("click", () => {
      if (S.playing) { stop(); sync(); return; }
      if (s2ReduceMQ.matches) return;
      S.playing = true;
      setStep(0);
      timer = setTimeout(tick, STEP_MS);
    });
    presetBtns.forEach(b => b.addEventListener("click", () => { if (b.dataset.txBin) S.sel = Number(b.dataset.txBin); setZ(Number(b.dataset.txZ)); }));
    zSlider.addEventListener("input", () => setZ(Number(zSlider.value)));
    if (resetBtn) resetBtn.addEventListener("click", () => { stop(); S.rule = BASE.rule; S.z = BASE.z; S.step = null; S.sel = BASE.sel; renderAll(); });
    const binAt = ev => {
      const r = svg.getBoundingClientRect(), i = Math.floor((ev.clientX - r.left - geo.L) / geo.colW);
      return i >= 0 && i < NB ? i : null;
    };
    host.addEventListener("pointermove", ev => { const i = binAt(ev); if (i !== null && i !== S.sel && !S.playing) { S.sel = i; renderAll(); } });
    host.addEventListener("click", ev => { const i = binAt(ev); if (i !== null) { stop(); S.sel = i; renderAll(); } });
    host.addEventListener("keydown", ev => {
      if (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return;
      ev.preventDefault();
      S.sel = Math.min(NB - 1, Math.max(0, S.sel + (ev.key === "ArrowRight" ? 1 : -1)));
      renderAll();
    });
    s2ReduceMQ.addEventListener("change", () => { if (s2ReduceMQ.matches) stop(); sync(); });
    s2Observe(host, renderSvg);
    root.txState = S;
    renderAll();
  }

  /* =====================================================================
     15. WIDGET 8B (STEP 2): MCNEMAR TWO-SIDED COIN DEMO
     ===================================================================== */
  function initMcNemarDemo(root) {
    const host = root.querySelector(".s2-plot");
    const svg = host.querySelector("svg");
    const bSlider = root.querySelector('[data-mc="b"]');
    const cSlider = root.querySelector('[data-mc="c"]');
    const bOut = root.querySelector('[data-mc-out="b"]');
    const cOut = root.querySelector('[data-mc-out="c"]');
    const readout = root.querySelector(".widget-readout");
    const resetBtn = root.querySelector(".btn-reset");
    const presetBtns = Array.from(root.querySelectorAll("[data-mc-preset]"));
    const playBtn = root.querySelector("[data-mc-play]");
    const N_VAL = 4502, ALPHA = 0.05, P_SCALE = 0.2, PLAY_MS = 2400;
    const BASE = { b: 46, c: 68 };
    // s = last tail term included in the running sum (null = the whole tail, i = 0 … k)
    const S = { b: BASE.b, c: BASE.c, s: null, playing: false };
    let raf = 0;
    const pmfAt = (m, i) => Math.exp(logFact(m) - logFact(i) - logFact(m - i) - m * Math.LN2);

    function stats() {
      const m = S.b + S.c, k = Math.min(S.b, S.c), s = S.s === null ? k : Math.min(S.s, k);
      let part = 0;
      for (let i = 0; i <= s; i++) part += pmfAt(m, i);
      return { m, k, s, part, pPart: Math.min(1, 2 * part), p: mcnemarExactP(S.b, S.c), done: s >= k };
    }

    function renderSvg() {
      const H = 268, W = s2Frame(svg, host, 300, H), L = 34, R = W - 12, T = 44, B = 168;
      const st = stats(), m = st.m;
      if (m === 0) {
        s2El("text", { x: W / 2, y: 90, "text-anchor": "middle", class: "s2-title" }, svg, "b + c = 0: the two models agree on every image.");
        s2El("text", { x: W / 2, y: 110, "text-anchor": "middle" }, svg, "No disagreement carries any evidence, so p = 1.");
        return;
      }
      s2Script(svg, { x: 12, y: 14, class: "s2-title" }, W < 470 ? "If equally good (H" : "If both models are equally good (H", "0", "sub", W < 470 ? "): chance of each b" : "): how likely each value of b is");
      const sd = Math.sqrt(m) / 2, lo = Math.min(S.b, S.c), hi = Math.max(S.b, S.c);
      const x0 = Math.max(0, Math.min(lo - 3, Math.floor(m / 2 - 4 * sd))), x1 = Math.min(m, Math.max(hi + 3, Math.ceil(m / 2 + 4 * sd)));
      const bw = (R - L) / (x1 - x0 + 1), xs = i => L + (i - x0 + 0.5) * bw;
      let pmax = 0;
      for (let i = x0; i <= x1; i++) pmax = Math.max(pmax, pmfAt(m, i));
      const ys = v => B - v / (pmax * 1.08) * (B - T);
      const gapPx = bw > 4 ? 0.5 : 0;
      for (let i = x0; i <= x1; i++) {
        const tail = i <= st.k || i >= m - st.k, counted = i <= st.s || i >= m - st.s;
        s2El("rect", { x: xs(i) - bw / 2 + gapPx, y: ys(pmfAt(m, i)), width: Math.max(1, bw - 2 * gapPx), height: B - ys(pmfAt(m, i)), class: !tail ? "mc-mid" : counted ? "mc-in" : "mc-tail" }, svg);
      }
      const xm = xs(m / 2);
      s2El("line", { x1: xm, x2: xm, y1: T - 4, y2: B, class: "mc-centre" }, svg);
      // Running tail masses: left tail P(X ≤ s) and its mirror P(X ≥ m − s)
      s2El("text", { x: L, y: 32, class: "mc-tail-lab" }, svg, st.s + " or fewer: " + st.part.toFixed(4));
      s2El("text", { x: R, y: 32, "text-anchor": "end", class: "mc-tail-lab" }, svg, (m - st.s) + " or more: " + st.part.toFixed(4));
      s2El("line", { x1: L, x2: R, y1: B, y2: B, class: "s2-axis" }, svg);
      const step = Math.max(1, Math.round(s2NiceStep(x1 - x0, Math.max(3, Math.floor((R - L) / 46)))));
      for (let i = Math.ceil(x0 / step) * step; i <= x1; i += step) {
        s2El("line", { x1: xs(i), x2: xs(i), y1: B, y2: B + 4, class: "s2-axis" }, svg);
        s2El("text", { x: xs(i), y: B + 15, "text-anchor": "middle" }, svg, String(i));
      }
      // Observed b and its mirror c = m − b
      const yMk = B + 32;
      if (Math.abs(xs(S.b) - xs(S.c)) < 76) {
        s2El("text", { x: (xs(S.b) + xs(S.c)) / 2, y: yMk, "text-anchor": "middle", class: "mc-mark-lab" }, svg, "b = " + S.b + ", c = " + S.c);
      } else {
        [[S.b, "b = " + S.b], [S.c, "c = " + S.c]].forEach(([v, t]) => {
          s2El("path", { d: "M" + xs(v) + "," + (B + 19) + " l-4,5 h8 z", class: "mc-mark" }, svg);
          s2El("text", { x: Math.min(R - 24, Math.max(L + 24, xs(v))), y: yMk, "text-anchor": "middle", class: "mc-mark-lab" }, svg, t);
        });
      }

      // p-value gauge: the running two-sided sum against α = 0.05
      const yG = H - 26, xp = v => L + Math.min(v, P_SCALE) / P_SCALE * (R - L);
      const gt = s2El("text", { x: 12, y: yG - 24, class: "s2-title" }, svg, (W < 470 ? "p-value, both tails: " : "p-value, both red tails: 2 × " + st.part.toFixed(4) + " = "));
      s2El("tspan", { class: "mc-p-lab" }, gt, st.pPart.toFixed(4) + (2 * st.part > 1 ? " (capped at 1)" : ""));
      s2El("rect", { x: L, y: yG - 13, width: Math.max(1, xp(st.pPart) - L), height: 9, class: st.pPart < ALPHA ? "mc-pbar mc-sig" : "mc-pbar" }, svg);
      if (st.pPart > P_SCALE) s2El("path", { d: "M" + R + "," + (yG - 8.5) + " l-7,-6 v12 z", class: "mc-pbar" }, svg);
      s2El("line", { x1: xp(ALPHA), x2: xp(ALPHA), y1: yG - 18, y2: yG + 4, class: "mc-alpha" }, svg);
      s2El("line", { x1: L, x2: R, y1: yG, y2: yG, class: "s2-axis" }, svg);
      [0, 0.05, 0.1, 0.15, 0.2].forEach(v => {
        s2El("text", { x: xp(v), y: yG + 15, "text-anchor": v === 0 ? "start" : v === P_SCALE ? "end" : "middle", class: v === ALPHA ? "mc-alpha-lab" : "" }, svg, v === ALPHA ? "0.05 cut-off" : v === 0 ? "0" : v.toFixed(2));
      });
    }

    function renderText() {
      const st = stats(), m = st.m, gap = (S.c - S.b) / N_VAL * 100;
      bOut.textContent = S.b; cOut.textContent = S.c;
      bSlider.value = String(S.b); cSlider.value = String(S.c);
      const verdict = st.p < ALPHA
        ? "<span class='tag tag-noise'>p &lt; 0.05 (unlikely under a fair coin)</span>"
        : "<span class='tag tag-test'>p ≥ 0.05 (could be chance)</span>";
      let sumLine;
      if (m === 0) sumLine = "<b>Exact two-sided McNemar p = 1</b> (no disagreements).";
      else if (2 * (st.k + 1) > m + 1 && st.done) sumLine = "b = c: the two tails overlap and cover every outcome, so <b>p = 1</b>.";
      else if (!st.done) sumLine = "Running sum, terms i = 0 … " + st.s + " of 0 … " + st.k + ": 2 × " + st.part.toFixed(6) + " = <b>" + st.pPart.toFixed(4) + "</b>. Press Next or Play to add the remaining terms.";
      else sumLine = "<b>Exact two-sided McNemar p</b> = 2 × P(X ≤ " + st.k + ") = 2 × " + st.part.toFixed(6) + " = <b>" + st.p.toFixed(4) + "</b> " + verdict;
      readout.innerHTML =
        "<b>Disagreements:</b> b = " + S.b + " (only Model 1 right), c = " + S.c + " (only Model 2 right), m = b + c = <b>" + m + "</b>; the " + s2Int(N_VAL - m) + " ties carry no information. " +
        "Net gap on " + s2Int(N_VAL) + " val images: <b>" + (gap >= 0 ? "+" : "−") + Math.abs(gap).toFixed(2) + " pp</b>.<br>" + sumLine +
        " <span class='mc-note'>(Illustrative numbers; close calls under about 1 pp still get 5 seeds.)</span>";
      const ahead = S.c > S.b ? "Model 2 is ahead by <b>" + Math.abs(gap).toFixed(2) + " pp</b>" : "Model 1 is ahead by <b>" + Math.abs(gap).toFixed(2) + " pp</b>";
      const pTxt = st.p < 0.0001 ? "p &lt; 0.0001" : "p = " + st.p.toFixed(4);
      setNotice(root, m === 0
        ? "With no disagreements there is no evidence either way: <b>p = 1</b>."
        : !st.done
          ? "Adding the red tail bars one at a time: the running total is <b>" + st.pPart.toFixed(4) + "</b> so far. " + (S.playing ? "Press Pause to stop." : "Press Next term to add one more bar.")
          : S.b === S.c
            ? "b = c: neither model is ahead on the <b>" + m + "</b> disagreements, so there is no evidence of a difference (<b>p = 1</b>)."
            : "Only the <b>" + m + "</b> disagreements count. " + ahead + "; a split this uneven has <b>" + pTxt + "</b>, " +
              (st.p < ALPHA ? "below 0.05, so it is unlikely if the two models were equally good." : "not below 0.05, so it could be luck."));
    }

    function sync() {
      s2Press(presetBtns, b => b.dataset.mcPreset === S.b + "," + S.c);
      playBtn.disabled = s2ReduceMQ.matches || S.b + S.c === 0;
      playBtn.textContent = S.playing ? "Pause" : "Play";
      playBtn.setAttribute("aria-pressed", String(S.playing));
    }
    function renderAll() { renderSvg(); renderText(); sync(); }
    function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; S.playing = false; }
    function setBC(b, c) { stop(); S.b = b; S.c = c; S.s = null; renderAll(); }
    // The first bar drawn: tail terms below it are too small to see, so the sum starts there
    function firstBar() {
      const m = S.b + S.c, sd = Math.sqrt(m) / 2;
      return Math.min(Math.min(S.b, S.c), Math.max(0, Math.min(Math.min(S.b, S.c) - 3, Math.floor(m / 2 - 4 * sd))));
    }
    function setS(s) {
      const k = Math.min(S.b, S.c);
      s = Math.max(firstBar(), Math.min(k, s));
      S.s = s >= k ? null : s;
      renderAll();
    }
    function play() {
      if (s2ReduceMQ.matches) return;
      const k = Math.min(S.b, S.c), s0 = firstBar(), t0 = performance.now();
      S.playing = true;
      S.s = s0;
      const step = t => {
        if (!S.playing) return;
        const u = Math.min(1, Math.max(0, (t - t0) / PLAY_MS));
        S.s = Math.min(k, s0 + Math.floor(u * (k - s0 + 1)));
        if (u >= 1) { S.s = null; S.playing = false; raf = 0; renderAll(); return; }
        renderSvg(); renderText();
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
      renderAll();
    }

    bSlider.addEventListener("input", () => setBC(parseInt(bSlider.value, 10), S.c));
    cSlider.addEventListener("input", () => setBC(S.b, parseInt(cSlider.value, 10)));
    presetBtns.forEach(btn => btn.addEventListener("click", () => {
      const [b, c] = btn.dataset.mcPreset.split(",").map(Number);
      setBC(b, c);
    }));
    root.querySelectorAll("[data-mc-step]").forEach(btn => btn.addEventListener("click", () => {
      stop();
      // From the finished sum, Next starts again at the first visible bar; Prev takes one bar off
      const d = Number(btn.dataset.mcStep), k = Math.min(S.b, S.c);
      setS(S.s === null ? (d > 0 ? firstBar() : k - 1) : S.s + d);
    }));
    playBtn.addEventListener("click", () => { if (S.playing) { stop(); sync(); } else play(); });
    if (resetBtn) resetBtn.addEventListener("click", () => setBC(BASE.b, BASE.c));
    host.addEventListener("keydown", ev => {
      if (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return;
      ev.preventDefault();
      stop();
      setS((S.s === null ? Math.min(S.b, S.c) : S.s) + (ev.key === "ArrowRight" ? 1 : -1));
    });
    s2ReduceMQ.addEventListener("change", () => { if (s2ReduceMQ.matches) stop(); sync(); });
    s2Observe(host, renderSvg);
    root.mcState = S;
    renderAll();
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

  // Concept Widget 1: Sampling Simulator (standard-error-ci.html).
  // When n grows, the pile of 200 simulated split accuracies narrows by √(n_old / n_new) because each
  // accuracy is a binomial count over n with SE = √(p(1 − p)/n); stepping through the splits shows that
  // about 95% of their own Wald intervals contain the true p. One state object (S) drives the SVG,
  // the controls, the step line, and the readout.
  function initSamplingSim(root) {
    const ns = "http://www.w3.org/2000/svg";
    const host = root.querySelector(".ss-plot");
    const svg = root.querySelector("svg.ss-svg");
    const nSlider = root.querySelector('[data-samp="n"]');
    const pSlider = root.querySelector('[data-samp="p"]');
    const nOut = root.querySelector('[data-samp-out="n"]');
    const pOut = root.querySelector('[data-samp-out="p"]');
    const playBtn = root.querySelector("[data-samp-play]");
    const countOut = root.querySelector(".ss-count");
    const readout = root.querySelector(".widget-readout");
    const resampleBtn = root.querySelector('[data-action="resample"]');
    const resetBtn = root.querySelector(".btn-reset");
    const presetBtns = Array.from(root.querySelectorAll("[data-samp-preset]"));
    const M = 200, SEED0 = 3007, BASE = { n: 4500, p: 85 }, CANDIDATES = [3000, 4500, 6000];
    const N_MIN = parseInt(nSlider.min, 10), N_MAX = parseInt(nSlider.max, 10);
    const reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
    const S = { n: BASE.n, p: BASE.p, seed: SEED0, shown: M, playing: false };
    let raf = 0, pending = false, cacheKey = "", cache = null;

    const fmt = v => v.toLocaleString("en-US");
    const pct = v => (v * 100).toFixed(2) + "%";
    const pp = v => (v * 100).toFixed(2) + " pp";
    const MI = s => "<math><mi>" + s + "</mi></math>";
    const PHAT = '<math><mover accent="true"><mi>p</mi><mo>^</mo></mover></math>';

    // 200 exact binomial counts for (seed, n, p): each simulated split adds n Bernoulli(p) outcomes.
    function draws() {
      const key = S.seed + ":" + S.n + ":" + S.p;
      if (key === cacheKey) return cache;
      const rng = mulberry32((Math.imul(S.seed, 2654435761) ^ Math.imul(S.n, 40503) ^ Math.imul(S.p, 9973)) >>> 0);
      const p = S.p / 100, ks = new Int32Array(M);
      for (let m = 0; m < M; m++) {
        let k = 0;
        for (let i = 0; i < S.n; i++) if (rng() < p) k++;
        ks[m] = k;
      }
      cacheKey = key;
      cache = ks;
      return ks;
    }
    function stats() {
      const ks = draws(), n = S.n, p = S.p / 100, shown = S.shown;
      const waldHalf = ph => Z95 * Math.sqrt(ph * (1 - ph) / n);
      let sum = 0, cover = 0;
      for (let i = 0; i < shown; i++) {
        const ph = ks[i] / n;
        sum += ph;
        if (Math.abs(ph - p) <= waldHalf(ph)) cover++;
      }
      const mean = sum / shown;
      let ss = 0;
      for (let i = 0; i < shown; i++) ss += (ks[i] / n - mean) ** 2;
      const last = ks[shown - 1] / n, lastHalf = waldHalf(last);
      return {
        ks, n, p, shown, cover, mean,
        se: Math.sqrt(p * (1 - p) / n),
        sd: shown > 1 ? Math.sqrt(ss / (shown - 1)) : NaN,
        last, lastLo: last - lastHalf, lastHi: last + lastHalf, lastIn: Math.abs(last - p) <= lastHalf
      };
    }

    function el(tag, attrs, parent, text) {
      const node = document.createElementNS(ns, tag);
      Object.keys(attrs || {}).forEach(a => node.setAttribute(a, attrs[a]));
      if (text !== undefined) node.textContent = text;
      if (parent) parent.appendChild(node);
      return node;
    }
    // Text with italic maths runs: plain strings, and one-element arrays for italic variables.
    function mtext(parent, attrs, parts) {
      const t = el("text", attrs, parent);
      parts.forEach(part => {
        if (Array.isArray(part)) el("tspan", { class: "ss-it" }, t, part[0]);
        else t.appendChild(document.createTextNode(part));
      });
      return t;
    }
    function niceStep(span, target) {
      const raw = span / Math.max(1, target);
      const e = Math.pow(10, Math.floor(Math.log10(raw)));
      for (const k of [1, 2, 2.5, 5, 10]) if (k * e >= raw) return k * e;
      return 10 * e;
    }

    function renderSvg(st) {
      const W = Math.max(300, Math.floor(host.clientWidth)), H = 404;
      const L = 48, R = W - 16;
      const T1 = 44, B1 = 178, ciY = B1 + 44;
      const T2 = 272, B2 = 362;
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      svg.setAttribute("width", W);
      svg.setAttribute("height", H);
      svg.textContent = "";
      const { n, p, se } = st;

      // Panel 1: histogram of the shown split accuracies on a fixed ±10 pp window around p
      const lo = Math.max(0, p - 0.10), hi = Math.min(1, p + 0.10);
      const xs = v => L + (v - lo) / (hi - lo) * (R - L);
      const m = Math.max(1, Math.ceil(0.0025 * n));            // counts per bin, so each bin holds whole values k/n
      const counts = new Map();
      let offLo = 0, offHi = 0;
      for (let i = 0; i < st.shown; i++) {
        const k = st.ks[i], ph = k / n;
        if (ph < lo) { offLo++; continue; }
        if (ph > hi) { offHi++; continue; }
        const j = Math.floor(k / m);
        counts.set(j, (counts.get(j) || 0) + 1);
      }
      const dens = x => st.shown * (m / n) / se * Math.exp(-0.5 * ((x - p) / se) ** 2) / Math.sqrt(2 * Math.PI);
      let cmax = 0;
      counts.forEach(c => { if (c > cmax) cmax = c; });
      const yMax = Math.max(6, cmax, dens(p)) * 1.12;
      const ys = c => B1 - c / yMax * (B1 - T1);

      mtext(svg, { x: 8, y: 16, class: "ss-title" }, W < 460 ? ["Split accuracies ", ["p̂"], " (±10 pp scale)"] : ["Accuracy ", ["p̂"], " of each simulated split (fixed ±10 pp scale)"]);
      const bLo = Math.max(lo, p - Z95 * se), bHi = Math.min(hi, p + Z95 * se);
      el("rect", { x: xs(bLo), y: T1 - 4, width: Math.max(1, xs(bHi) - xs(bLo)), height: B1 - T1 + 4, class: "ss-band" }, svg);
      // Band label: right of the band, else left of it, else inside its top-left corner
      const bandPos = R - xs(bHi) >= 84 ? [xs(bHi) + 5, "start"] : xs(bLo) - L >= 84 ? [xs(bLo) - 5, "end"] : [xs(bLo) + 5, "start"];
      mtext(svg, { x: bandPos[0], y: T1 + 8, "text-anchor": bandPos[1], class: "ss-band-lab" }, [["p"], " ± 1.96 SE"]);
      counts.forEach((c, j) => {
        const a = Math.max(lo, (j * m - 0.5) / n), b = Math.min(hi, (j * m + m - 0.5) / n);
        el("rect", { x: xs(a), y: ys(c), width: Math.max(1, xs(b) - xs(a)), height: B1 - ys(c), class: "ss-bar" }, svg);
      });
      const pts = [];
      for (let i = 0; i <= 200; i++) {
        const x = lo + (hi - lo) * i / 200;
        pts.push(xs(x).toFixed(1) + "," + ys(dens(x)).toFixed(1));
      }
      el("polyline", { points: pts.join(" "), class: "ss-curve" }, svg);
      el("line", { x1: xs(p), x2: xs(p), y1: T1 - 8, y2: ciY + 10, class: "ss-p" }, svg);
      mtext(svg, { x: xs(p), y: T1 - 12, "text-anchor": "middle", class: "ss-plab" }, ["true ", ["p"], " = " + S.p + "%"]);
      if (offLo) el("text", { x: L + 2, y: B1 - 6, class: "ss-off" }, svg, "◀ " + offLo + " off scale");
      if (offHi) el("text", { x: R - 2, y: B1 - 6, "text-anchor": "end", class: "ss-off" }, svg, offHi + " off scale ▶");

      el("line", { x1: L, x2: R, y1: B1, y2: B1, class: "ss-axis" }, svg);
      const step = (R - L) / ((hi - lo) * 100) * 2 >= 34 ? 2 : 5;
      for (let v = Math.ceil(lo * 100 / step - 1e-9) * step; v <= hi * 100 + 1e-9; v += step) {
        el("line", { x1: xs(v / 100), x2: xs(v / 100), y1: B1, y2: B1 + 4, class: "ss-axis" }, svg);
        el("text", { x: xs(v / 100), y: B1 + 16, "text-anchor": "middle" }, svg, v + "%");
      }

      // The latest split: its accuracy on the axis and its own Wald 95% interval below
      const inWin = v => Math.min(hi, Math.max(lo, v));
      const cls = st.lastIn ? "ss-ci-in" : "ss-ci-out";
      const xl = xs(inWin(st.last)), xa = xs(inWin(st.lastLo)), xb = xs(inWin(st.lastHi));
      el("line", { x1: xl, x2: xl, y1: B1 + 20, y2: ciY - 6, class: "ss-lead" }, svg);
      el("line", { x1: xa, x2: xb, y1: ciY, y2: ciY, class: "ss-ci " + cls }, svg);
      el("line", { x1: xa, x2: xa, y1: ciY - 6, y2: ciY + 6, class: "ss-cap " + cls }, svg);
      el("line", { x1: xb, x2: xb, y1: ciY - 6, y2: ciY + 6, class: "ss-cap " + cls }, svg);
      el("circle", { cx: xl, cy: B1, r: 4, class: "ss-last" }, svg);
      el("circle", { cx: xl, cy: ciY, r: 3.5, class: "ss-last" }, svg);
      // Interval label: right of the bar, else left of it, else centred below it
      const LAB_W = 130;
      const labPos = xb + 8 + LAB_W <= R ? [xb + 8, ciY + 4, "start"] : xa - 8 - LAB_W >= 0 ? [xa - 8, ciY + 4, "end"] : [(xa + xb) / 2, ciY + 22, "middle"];
      mtext(svg, { x: labPos[0], y: labPos[1], "text-anchor": labPos[2], class: "ss-ci-lab " + cls },
        ["split " + st.shown + ": " + (st.lastIn ? "contains " : "misses "), ["p"]]);

      // Panel 2: 95% half-width against n for the current p
      const N0 = N_MIN, N1 = N_MAX;
      const hw = nn => Z95 * Math.sqrt(p * (1 - p) / nn);
      const yTop = hw(N0) * 1.1;
      const x2 = nn => L + (nn - N0) / (N1 - N0) * (R - L);
      const y2 = v => B2 - v / yTop * (B2 - T2);
      mtext(svg, { x: 8, y: T2 - 18, class: "ss-title" }, ["95% half-width 1.96 SE against ", ["n"], " (", ["p"], " = " + S.p + "%)"]);
      const ystep = niceStep(yTop * 100, 2);
      for (let v = 0; v <= yTop * 100 + 1e-9; v += ystep) {
        el("line", { x1: L, x2: R, y1: y2(v / 100), y2: y2(v / 100), class: "ss-grid" }, svg);
        el("text", { x: L - 6, y: y2(v / 100) + 4, "text-anchor": "end" }, svg, (+v.toFixed(2)) + " pp");
      }
      el("line", { x1: L, x2: R, y1: B2, y2: B2, class: "ss-axis" }, svg);
      (R - L < 420 ? [N0, 5000, N1] : [N0, 2000, 4000, 6000, 8000, N1]).forEach(v => {
        el("line", { x1: x2(v), x2: x2(v), y1: B2, y2: B2 + 4, class: "ss-axis" }, svg);
        el("text", { x: x2(v), y: B2 + 16, "text-anchor": v === N0 ? "start" : v === N1 ? "end" : "middle" }, svg, fmt(v));
      });
      mtext(svg, { x: R, y: B2 + 33, "text-anchor": "end" }, ["validation size ", ["n"]]);
      const curve = [];
      for (let i = 0; i <= 160; i++) {
        const nn = N0 + (N1 - N0) * (i / 160) ** 2;
        curve.push(x2(nn).toFixed(1) + "," + y2(hw(nn)).toFixed(1));
      }
      el("polyline", { points: curve.join(" "), class: "ss-hw" }, svg);
      CANDIDATES.forEach(c => el("circle", { cx: x2(c), cy: y2(hw(c)), r: 3.5, class: "ss-cand" }, svg));
      const xn = x2(n), yn = y2(hw(n));
      if (4 * n <= N1) {
        const x4 = x2(4 * n), y4 = y2(hw(4 * n));
        el("path", { d: "M" + xn + "," + yn + " L" + x4 + "," + yn + " L" + x4 + "," + y4, class: "ss-quad" }, svg);
        el("circle", { cx: x4, cy: y4, r: 4, class: "ss-now4" }, svg);
        mtext(svg, { x: x4 + 6, y: (yn + y4) / 2 + 4, class: "ss-quad-lab" }, ["4", ["n"], ": ÷ 2"]);
      }
      el("circle", { cx: xn, cy: yn, r: 5, class: "ss-now" }, svg);
      // A Step 2 size under the current-n dot keeps its ring, drawn around the dot
      if (CANDIDATES.includes(n)) el("circle", { cx: xn, cy: yn, r: 8, class: "ss-cand ss-cand-ring" }, svg);
      const nowRight = xn + 10 + 64 <= R;
      el("text", { x: nowRight ? xn + 9 : xn - 9, y: yn - 8, "text-anchor": nowRight ? "start" : "end", class: "ss-now-lab" }, svg, "±" + pp(hw(n)));
    }

    function renderText(st) {
      nOut.textContent = fmt(S.n);
      pOut.textContent = S.p + "%";
      nSlider.value = String(S.n);
      pSlider.value = String(S.p);
      presetBtns.forEach(btn => {
        const [n, p] = btn.dataset.sampPreset.split(",").map(Number);
        const on = n === S.n && p === S.p;
        btn.classList.toggle("active", on);
        btn.setAttribute("aria-pressed", String(on));
      });
      playBtn.disabled = reduceMQ.matches;
      playBtn.textContent = S.playing ? "Pause" : "Play";
      playBtn.setAttribute("aria-pressed", String(S.playing));
      countOut.innerHTML =
        "Split <b>" + st.shown + "</b> of " + M + ": " + PHAT + " = " + pct(st.last) +
        ", its 95% CI [" + pct(st.lastLo) + ", " + pct(st.lastHi) + "] " +
        (st.lastIn ? "<b class='ss-in'>contains " + MI("p") + "</b>" : "<b class='ss-out'>misses " + MI("p") + "</b>") + ".";
      readout.innerHTML =
        "<b>" + MI("n") + " = " + fmt(S.n) + ", " + MI("p") + " = " + S.p + "%.</b> Formula: SE = √(" + MI("p") + "(1 − " + MI("p") + ")/" + MI("n") + ") = <b>" + pp(st.se) + "</b>" +
        (st.shown > 1 ? ". Simulation: the " + st.shown + " simulated accuracies have a spread (SD) of <b>" + pp(st.sd) + "</b>, close to the formula" : "") +
        ". 95% margin = 1.96 × SE = <b>±" + pp(Z95 * st.se) + "</b>.<br>" +
        "<span class='tag tag-train'>Coverage</span> <b>" + st.cover + " of " + st.shown + "</b> splits (" + (st.cover / st.shown * 100).toFixed(1) +
        "%) have a 95% interval (the simple " + PHAT + " ± 1.96 SE interval, called Wald) that contains " + MI("p") + ".";
      setNotice(root, S.playing
        ? "Split <b>" + st.shown + "</b> of " + M + ": so far <b>" + st.cover + "</b> of the " + st.shown + " splits have a 95% interval that contains the true " + MI("p") + ", and " + (st.shown - st.cover) + " miss it."
        : "With <b>" + MI("n") + " = " + fmt(S.n) + "</b> images, about 95 of 100 measured accuracies fall within <b>±" + pp(Z95 * st.se) + "</b> (the 95% margin) of the true " + S.p + "%, so a single split's score is only that precise. " +
          st.cover + " of the " + st.shown + " splits have a 95% interval that contains the true " + MI("p") + "; over many repeats about 95% do.");
    }

    function renderAll() {
      const st = stats();
      renderSvg(st);
      renderText(st);
    }
    function schedule() {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => { pending = false; renderAll(); });
    }
    function stopPlay() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      S.playing = false;
    }
    function setNP(n, p) {
      stopPlay();
      S.n = Math.min(N_MAX, Math.max(N_MIN, Math.round(n)));
      S.p = Math.round(p);
      S.shown = M;
      schedule();
    }
    function startPlay() {
      if (reduceMQ.matches) return;
      S.playing = true;
      S.shown = 1;
      const t0 = performance.now(), dur = 5000;
      const tick = t => {
        if (!S.playing) return;
        S.shown = Math.min(M, Math.max(1, 1 + Math.floor((t - t0) / dur * (M - 1))));
        if (S.shown >= M) { S.playing = false; raf = 0; }
        else raf = requestAnimationFrame(tick);
        renderAll();
      };
      raf = requestAnimationFrame(tick);
      renderAll();
    }
    function step(dir) {
      stopPlay();
      S.shown = Math.min(M, Math.max(1, S.shown + dir));
      schedule();
    }

    nSlider.addEventListener("input", () => setNP(parseInt(nSlider.value, 10), S.p));
    pSlider.addEventListener("input", () => setNP(S.n, parseInt(pSlider.value, 10)));
    presetBtns.forEach(btn => btn.addEventListener("click", () => {
      const [n, p] = btn.dataset.sampPreset.split(",").map(Number);
      setNP(n, p);
    }));
    root.querySelectorAll("[data-samp-step]").forEach(btn => btn.addEventListener("click", () => step(Number(btn.dataset.sampStep))));
    playBtn.addEventListener("click", () => { if (S.playing) { stopPlay(); schedule(); } else startPlay(); });
    if (resampleBtn) resampleBtn.addEventListener("click", () => { S.seed += 1; setNP(S.n, S.p); });
    if (resetBtn) resetBtn.addEventListener("click", () => { S.seed = SEED0; setNP(BASE.n, BASE.p); });
    host.addEventListener("keydown", ev => {
      if (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return;
      ev.preventDefault();
      step(ev.key === "ArrowRight" ? 1 : -1);
    });
    reduceMQ.addEventListener("change", () => { if (reduceMQ.matches) stopPlay(); schedule(); });
    if (typeof ResizeObserver === "function") new ResizeObserver(() => schedule()).observe(host);

    root.ssState = S;
    renderAll();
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
        "Candidate " + MI("p") + " = " + pct(c) + " is " + pp(err) + " from the observed rate. Wilson allows " + pp(archC) + " at this " + MI("p") + " (" + MI("z") + "·SE(" + MI("p") + ")), so it is " +
        (inWi ? "<b class='ww-in'>inside the Wilson range</b>" : "<b class='ww-out'>outside the Wilson range</b>") +
        ". Wald allows a fixed " + pp(I.waHalf) + " (" + MI("z") + "·SE(" + PHAT + ")), so it is " +
        (inWa ? "<b class='ww-in'>inside the Wald range</b>." : "<b class='ww-out'>outside the Wald range</b>.");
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
      const both = (I.lo <= CHANCE && CHANCE <= I.hi) === (I.wa.lo <= CHANCE && CHANCE <= I.wa.hi);
      const agree = Math.abs(I.lo - I.wa.lo) < 0.005 && Math.abs(I.hi - I.wa.hi) < 0.005;
      const count = "For <b>" + S.k.toLocaleString("en-US") + " / " + S.n.toLocaleString("en-US") + "</b> (" + pct(I.ph) + "), Wilson gives <b>[" + pct(I.lo) + ", " + pct(I.hi) + "]</b> and Wald [" + pct(I.wa.lo) + ", " + pct(I.wa.hi) + "]";
      let msg;
      if (S.candActive) {
        const c = S.cand, err = Math.abs(I.ph - c), archC = Z95 * seAt(c, S.n);
        msg = "Candidate true rate " + pct(c) + " is " + pp(err) + " from your rate " + pct(I.ph) + ": " +
          (err <= archC ? "inside" : "outside") + " the Wilson range (it allows " + pp(archC) + " here) and " + (err <= I.waHalf ? "inside" : "outside") + " the Wald range (it allows a fixed " + pp(I.waHalf) + ").";
      } else if (collapsed) {
        msg = count + ": the Wald interval collapses to zero width, claiming a certainty one count cannot give, while Wilson still gives a range.";
      } else if (spill) {
        msg = count + ": the Wald interval spills outside [0%, 100%] into impossible rates, while Wilson stays inside.";
      } else {
        msg = count + (agree ? ": with this many trials the two formulas nearly agree" : ": Wilson's range sits closer to 50% than Wald's") +
          (both ? ", and both " + (I.lo <= CHANCE && CHANCE <= I.hi ? "contain" : "exclude") + " chance (" + pct(CHANCE) + ")." : "; only " + (I.lo <= CHANCE && CHANCE <= I.hi ? "Wilson" : "Wald") + " contains chance (" + pct(CHANCE) + ").");
      }
      if (S.kLowered) msg = "k was lowered to " + S.k.toLocaleString("en-US") + ", because the successes cannot exceed the trials. " + msg;
      setNotice(root, msg);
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
      S.kLowered = Math.round(k) > S.n;
      S.k = Math.min(S.n, Math.max(0, Math.round(k) || 0));
      S.candActive = false;
      S.sweepFrom = null;
      const [c0, c1] = candRange();
      if (cand !== undefined) S.cand = cand;
      if (!(S.cand >= c0 && S.cand <= c1)) S.cand = S.k / S.n;
      schedule();
    }
    function startSweep() {
      if (reduceMQ.matches) return;
      const [c0, c1] = candRange();
      S.playing = true; S.sweepFrom = c0; S.cand = c0; S.candActive = true; S.kLowered = false;
      const t0 = performance.now(), dur = 4000;
      const step = t => {
        if (!S.playing) return;
        const u = Math.min(1, Math.max(0, (t - t0) / dur));
        S.cand = c0 + (c1 - c0) * u;
        renderSvg(); renderText(); renderReadout();
        if (u < 1) raf = requestAnimationFrame(step);
        else { S.playing = false; raf = 0; syncControls(); }
      };
      raf = requestAnimationFrame(step);
      syncControls();
    }
    function stepCand(dir) {
      stopSweep(); S.candActive = true; S.kLowered = false;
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
      S.cand = Math.min(c1, Math.max(c0, v)); S.candActive = true; S.kLowered = false;
      schedule();
    }

    nSlider.addEventListener("input", () => setNK(parseInt(nSlider.value, 10), S.k));
    kSlider.addEventListener("input", () => setNK(S.n, parseInt(kSlider.value, 10)));
    pSlider.addEventListener("input", () => {
      stopSweep(); S.candActive = true; S.kLowered = false;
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
    const SL = 40, SR = 332, STOP = 44, SMID = 104, SBOT = 164;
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
      w3Text(sigSvg, sx(n), SBOT + 42, [["n", "it"], "=" + n], { class: "dft-tick", "text-anchor": "middle" });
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
        vals[n].setAttribute("y", (v >= 0 ? y - 11 : y + 20).toFixed(1));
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
      w3El("line", { x1: cx - R - 22, x2: cx + R + 36, y1: cy, y2: cy, class: "dft-axis" }, planeSvg);
      w3El("line", { x1: cx, x2: cx, y1: cy - R - 12, y2: cy + R + 12, class: "dft-axis" }, planeSvg);
      w3Text(planeSvg, cx + R + 40, cy + 4, "Re", { class: "dft-tick" });
      w3Text(planeSvg, cx - 6, cy - R - 2, "Im", { class: "dft-tick", "text-anchor": "end" });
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
      // X[N − k]'s chain is drawn first as wide pale dashes and X[k]'s on top as a thin solid line,
      // so where the two coincide (segments on the real axis) both stay visible.
      if (!self) draw(B, "dft-chain dft-chain-b dft-s" + p);
      draw(A, "dft-chain dft-chain-a dft-s" + p);
      const ea = P(A[S.step]), eb = P(B[S.step]);
      if (!self) w3El("circle", { cx: eb[0], cy: eb[1], r: 7, class: "dft-end-b dft-s" + p }, planeSvg);
      w3El("circle", { cx: ea[0], cy: ea[1], r: 4.5, class: "dft-end dft-p" + p }, planeSvg);
      // End labels sit radially outside their end point (so outside the dashed circle): X[k] on its
      // own side of the real axis, X[N − k] on the mirror side, both clear of the axis line.
      const lab = (q, kq, up) => {
        const dx = q[0] - cx, dy = cy - q[1], r0 = Math.hypot(dx, dy);
        const ux = r0 > 0.5 ? dx / r0 : 1, uy = r0 > 0.5 ? dy / r0 : 0;
        const x = cx + ux * (r0 + 11) + (Math.abs(ux) <= 0.3 ? 4 : 0);
        const y0 = cy - uy * (r0 + 11) + 4;
        const y = up ? Math.min(y0, cy - 9) : Math.max(y0, cy + 17);
        w3Text(planeSvg, x, y, [["X", "it"], "[" + kq + "]"], { class: "dft-endlab dft-t" + p, "text-anchor": ux < -0.3 ? "end" : "start" });
      };
      const upA = A[S.step][1] >= -1e-9;
      lab(ea, k, upA);
      if (!self) lab(eb, kk, !upA);
    }

    function renderCheck() {
      const k = S.k, kk = (N - k) % N;
      if (S.step === 0) { checkOut.innerHTML = "Press <b>Play</b> or <b>Next term</b> to add the 8 terms one at a time."; return; }
      const n = S.step - 1, a = term(n, k), b = term(n, kk), A = chain(k)[S.step], B = chain(kk)[S.step];
      const ex = kq => w3Math("<mi>x</mi><mo>[</mo><mn>" + n + "</mn><mo>]</mo><msup><mi>e</mi><mrow><mo>−</mo><mi>i</mi><mn>2</mn><mi>π</mi><mo>·</mo><mn>" + kq + "</mn><mo>·</mo><mn>" + n + "</mn><mo>/</mo><mn>8</mn></mrow></msup>");
      const head = "After term " + w3Math("<mi>n</mi><mo>=</mo><mn>" + n + "</mn>") + ": " + ex(k) + " = <code>" + cplx(a) + "</code>";
      checkOut.innerHTML = k === kk
        ? head + ". For " + w3Math("<mi>k</mi><mo>=</mo><mn>" + k + "</mn>") + " every term is real, so " + mX(k) + " is its own partner. Running sum: <code>" + cplx(A) + "</code>."
        : head + "; for " + w3Math("<mi>k</mi><mo>=</mo><mn>" + kk + "</mn>") + " the term is <code>" + cplx(b) + "</code>, its complex conjugate (the same arrow flipped top to bottom). Running sums: " + mX(k) + " = <code>" + cplx(A) + "</code>, " + mX(kk) + " = <code>" + cplx(B) + "</code>" + (S.step === N ? ", equal in length. All 8 terms added; press Next term or Play to rebuild from the first." : ".");
    }

    function renderReadout(mags) {
      const X0 = chain(0)[N][0], X4 = chain(4)[N][0];
      readout.innerHTML = "<b>Mirror pairs:</b> " +
        [1, 2, 3].map(q => mX(q, true) + " = <code>" + mags[q].toFixed(2) + "</code> and " + mX(N - q, true) + " = <code>" + mags[N - q].toFixed(2) + "</code>").join(" · ") +
        ". <b>Bars that are their own mirror:</b> " + mX(0) + " = <code>" + w3Num(X0, 2) + "</code> (sum of the samples) and " + mX(4) + " = <code>" + w3Num(X4, 2) + "</code> (samples added with alternating sign), both real. " +
        "Only " + w3Math("<mi>k</mi><mo>=</mo><mn>0</mn><mo>,</mo><mo>…</mo><mo>,</mo><mn>4</mn>") + " (5 of 8 bins) are free; on a 32 × 32 spectrum the same rule leaves <b>514 of 1,024</b> pixels.";
      const k = S.k, kk = (N - k) % N;
      if (S.building && S.step > 0 && S.step < N) {
        setNotice(root, k === kk
          ? "Building " + mX(k) + " term by term (" + S.step + " of 8 added): every term is real, so " + mX(k) + " is its own mirror."
          : "Building " + mX(k) + " (solid) and " + mX(kk) + " (dashed) term by term (" + S.step + " of 8 added): every arrow of one is the other's arrow flipped top to bottom, so the two paths stay mirror images.");
      } else if (S.building && S.step === N && k !== kk) {
        setNotice(root, "Every arrow of " + mX(kk) + " (dashed) is the arrow of " + mX(k) + " (solid) flipped top to bottom, so the two paths are mirror images and end at the same distance from the centre: <code>" + mags[k].toFixed(2) + "</code> for both.");
      } else {
        setNotice(root, "Whatever the 8 samples are, bars joined by an arc have equal height: " +
          [1, 2, 3].map(q => "bars " + q + " and " + (N - q) + " = <code>" + mags[q].toFixed(2) + "</code>").join(", ") + ". So only bars 0 to 4 carry information; bars 5, 6 and 7 repeat bars 3, 2 and 1.");
      }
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
      S.playing = true; S.frac = 0; S.building = true;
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
        if (advanced) { renderCheck(); renderReadout(dft1dMag(S.x)); }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      render();
    }
    function setSamples(x, preset) { stopPlay(); S.x = x; S.preset = preset; S.step = N; S.building = false; render(); }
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
      stopPlay(); S.building = true;
      // From the finished sum, Next starts again at the first term
      const d = Number(b.dataset.dftStep);
      S.step = d > 0 && S.step >= N ? 1 : Math.max(0, Math.min(N, S.step + d));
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
      w3Text(curve, lx, Y(st.l1) - 8, ["PC1, largest: ", ["λ", "it"], ["1", "sub"], " = " + st.l1.toFixed(4)], { class: "pca-pc1-lab", "text-anchor": la });
      const lx2 = X(phi2) > (L + R) / 2 ? X(phi2) - 8 : X(phi2) + 8, la2 = X(phi2) > (L + R) / 2 ? "end" : "start";
      w3Text(curve, lx2, Y(st.l2) - 8, ["PC2, smallest: ", ["λ", "it"], ["2", "sub"], " = " + st.l2.toFixed(4)], { class: "pca-pc2-lab", "text-anchor": la2 });
      const v = varAt(st, S.phi);
      w3El("line", { x1: X(S.phi), x2: X(S.phi), y1: T - 6, y2: B, class: "pca-cursor" }, curve);
      w3El("circle", { cx: X(S.phi), cy: Y(v), r: 4.5, class: "pca-now" }, curve);
    }

    function renderText(st) {
      const total = st.l1 + st.l2, v = varAt(st, S.phi), phi1 = angOf(st.v1);
      const w = [Math.cos(S.phi * RAD), Math.sin(S.phi * RAD)], v1 = signFix(st.v1);
      const mn = x => "<mn>" + w3Num(x, 4) + "</mn>";
      const wSw = w3Math("<msup><mi mathvariant='bold'>w</mi><mo>⊤</mo></msup><mi>S</mi><mi mathvariant='bold'>w</mi>");
      const angGap = a => { const d = Math.abs(((S.phi - a) % 180 + 180) % 180); return Math.min(d, 180 - d); };
      const phiTxt = "<code>" + S.phi.toFixed(Number.isInteger(S.phi) ? 0 : 1) + "°</code>", share = "<code>" + (100 * v / total).toFixed(2) + "%</code>";
      const ratio = st.l2 > 0 ? st.l1 / st.l2 : Infinity;
      checkOut.innerHTML = (angGap(phi1) < 0.5
        ? "The line is at " + phiTxt + ", on PC1: its spread " + wSw + " = <code>" + v.toFixed(4) + "</code> is the largest any line can reach, " + share + " of the cloud's total variance."
        : angGap(phi1 + 90) < 0.5
          ? "The line is at " + phiTxt + ", on PC2, at right angles to PC1: its spread " + wSw + " = <code>" + v.toFixed(4) + "</code> is the smallest any line can have, " + share + " of the total variance."
          : "The line is at " + phiTxt + ". The dropped points have spread " + wSw + " = <code>" + v.toFixed(4) + "</code>, " + share + " of the cloud's total variance. The best line, PC1, is at <code>" + phi1.toFixed(1) + "°</code> with spread " + w3Math("<msub><mi>λ</mi><mn>1</mn></msub>") + " = <code>" + st.l1.toFixed(4) + "</code>: turn towards it.") +
        (ratio < 2 ? " Nearly round: the two eigenvalues (the spreads along PC1 and PC2) are close, so PC1's direction is set by which points happened to be sampled." : "");
      setNotice(root, checkOut.innerHTML);   // the line-angle check is the widget's "What to notice" line
      readout.innerHTML = "Line direction " + w3Math("<mi mathvariant='bold'>w</mi>") + " = <code>(" + w3Num(w[0], 3) + ", " + w3Num(w[1], 3) + ")</code>. <b>Sample covariance</b> (the table of the variances and the covariance of the two coordinates) " + w3Math("<mi>S</mi><mo>=</mo><mrow><mo>[</mo><mtable><mtr><mtd>" + mn(st.sxx) + "</mtd><mtd>" + mn(st.sxy) + "</mtd></mtr><mtr><mtd>" + mn(st.sxy) + "</mtd><mtd>" + mn(st.syy) + "</mtd></mtr></mtable><mo>]</mo></mrow>") +
        " from " + (S.mode === "hand" ? "the 4 points of the worked example" : "60 points") + ". " +
        w3Math("<msub><mi>λ</mi><mn>1</mn></msub>") + " = <code>" + st.l1.toFixed(4) + "</code>, " + w3Math("<msub><mi>λ</mi><mn>2</mn></msub>") + " = <code>" + st.l2.toFixed(4) + "</code>; PC1 keeps <b>" + (100 * st.share1).toFixed(2) + "%</b> of the variance. " +
        w3Math("<msub><mi mathvariant='bold'>v</mi><mn>1</mn></msub>") + " = <code>±(" + w3Num(v1[0], 4) + ", " + w3Num(v1[1], 4) + ")</code>: either sign spans the same axis, and " +
        w3Math("<msub><mi mathvariant='bold'>v</mi><mn>1</mn></msub><mo>·</mo><msub><mi mathvariant='bold'>v</mi><mn>2</mn></msub><mo>=</mo><mn>0</mn>") + ".";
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
      playBtn.textContent = S.playing ? "Pause" : "Play sweep";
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

  /* =====================================================================
     Concept Widget 6 (matrices-covariance-svd): SVD of a 2 × 2 matrix, rotate → stretch → rotate.
     When the reader changes an entry of A, the ellipse's semi-axes σ1, σ2 and the directions
     v1, u1 move, because σk² and vk are the eigenvalues and eigenvectors of AᵀA (exact 2 × 2
     closed forms, no iteration) and uk = A vk / σk.
     ===================================================================== */
  const SVD_RAD = Math.PI / 180;
  const svdEase = u => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
  const svdClamp01 = u => Math.max(0, Math.min(1, u));
  const svdRot = (p, deg) => {
    const c = Math.cos(deg * SVD_RAD), s = Math.sin(deg * SVD_RAD);
    return [c * p[0] - s * p[1], s * p[0] + c * p[1]];
  };
  // Eigen-decomposition of the symmetric 2 × 2 matrix [[p, q], [q, r]]: eigenvalues mu1 ≥ mu2 and
  // the angle th (degrees, in (−90, 90]) of the eigenvector of mu1. Equal eigenvalues ("tied")
  // make every direction an eigenvector; th = 0 is then chosen.
  function svdSymEig(p, q, r) {
    const half = Math.hypot((p - r) / 2, q);
    const tied = half < 1e-12 * Math.max(1, p + r);
    return {
      mu1: (p + r) / 2 + half,
      mu2: Math.max(0, (p + r) / 2 - half),
      th: tied ? 0 : 0.5 * Math.atan2(2 * q, p - r) / SVD_RAD,
      tied
    };
  }
  // Exact SVD of [[a11, a12], [a21, a22]]. Sign convention: v1 has a non-negative first entry
  // and v2 is v1 turned by +90°, so V is a rotation; a mirror flip (det A < 0) is carried by U.
  function svd2x2(a11, a12, a21, a22) {
    const p = a11 * a11 + a21 * a21, q = a11 * a12 + a21 * a22, r = a12 * a12 + a22 * a22;
    const eig = svdSymEig(p, q, r);
    const v1 = [Math.cos(eig.th * SVD_RAD), Math.sin(eig.th * SVD_RAD)], v2 = [-v1[1], v1[0]];
    const det = a11 * a22 - a12 * a21;
    const s1 = Math.sqrt(eig.mu1);
    const s2 = s1 > 1e-12 ? Math.abs(det) / s1 : 0;      // σ1 σ2 = |det A|, more accurate than √mu2
    const av1 = [a11 * v1[0] + a12 * v1[1], a21 * v1[0] + a22 * v1[1]];
    const av2 = [a11 * v2[0] + a12 * v2[1], a21 * v2[0] + a22 * v2[1]];
    const u1 = s1 > 1e-12 ? [av1[0] / s1, av1[1] / s1] : [1, 0];
    const flip = det < 0;
    const u2 = flip ? [u1[1], -u1[0]] : [-u1[1], u1[0]];
    return {
      ata: [p, q, r], mu1: eig.mu1, mu2: s2 * s2, s1, s2, v1, v2, u1, u2, av1, av2, det, flip, tied: eig.tied,
      thV: eig.th, thU: Math.atan2(u1[1], u1[0]) / SVD_RAD
    };
  }
  // MathML snippets shared by the two SVD widgets.
  // Bold vectors as the concept pages typeset them: bold-italic maths letters (𝒗, 𝒖, 𝒆).
  const SVD_BOLD = { v: "𝒗", u: "𝒖", e: "𝒆" };
  const svdBold = name => "<mi mathvariant='bold-italic'>" + SVD_BOLD[name] + "</mi>";
  const svdMv = (name, k) => w3Math("<msub>" + svdBold(name) + "<mn>" + k + "</mn></msub>");
  const svdMs = k => w3Math("<msub><mi>σ</mi><mn>" + k + "</mn></msub>");
  const svdMT = name => w3Math("<msup><mi>" + name + "</mi><mo>⊤</mo></msup>");
  const svdPair = (v, d) => "(" + w3Num(v[0], d) + ", " + w3Num(v[1], d) + ")";
  // A bracketed matrix of preformatted strings with its top-left corner at (x, y).
  function svdMatrix(svg, x, y, rows, opt) {
    const cw = opt.cw, rh = opt.rh || 20;
    const w = rows[0].length * cw + 8, h = rows.length * rh + 6;
    const ink = "stroke: var(--ink); fill: none";
    w3El("path", { d: "M" + (x + 5) + "," + y + " L" + x + "," + y + " L" + x + "," + (y + h) + " L" + (x + 5) + "," + (y + h), style: ink, "stroke-width": 1.1 }, svg);
    w3El("path", { d: "M" + (x + w - 5) + "," + y + " L" + (x + w) + "," + y + " L" + (x + w) + "," + (y + h) + " L" + (x + w - 5) + "," + (y + h), style: ink, "stroke-width": 1.1 }, svg);
    rows.forEach((row, i) => row.forEach((txt, j) => {
      const cx = x + 4 + cw * (j + 0.5), cy = y + 3 + rh * (i + 0.5) + 4.5;
      const hl = (opt.hl || []).some(c => c[0] === i && c[1] === j);
      if (hl) w3El("rect", { x: cx - cw / 2 + 2, y: cy - 14, width: cw - 4, height: rh - 1, rx: 3, style: "fill: var(--val-bg); stroke: var(--val-bd)" }, svg);
      const colour = opt.colour ? opt.colour(i, j) : "var(--ink)";
      w3Text(svg, cx, cy, txt, { "text-anchor": "middle", style: "fill: " + colour + (hl ? "; font-weight: 700" : "") });
    }));
    return { w, h };
  }
  const SVD_COL = ["var(--train)", "var(--val)"];
  function svdMarkers(svg, uid) {
    const defs = w3El("defs", null, svg);
    [["b", "pca-head1"], ["o", "pca-head2"]].forEach(([id, cls]) => {
      const m = w3El("marker", { id: uid + "-" + id, viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: "auto-start-reverse" }, defs);
      w3El("path", { d: "M0,0 L10,5 L0,10 z", class: cls }, m);
    });
  }
  // ←/→ step the widget unless the reader is typing in or dragging a form control.
  function svdKeys(root, step) {
    root.addEventListener("keydown", ev => {
      if (ev.target.closest("input, select, textarea")) return;
      if (ev.key === "ArrowRight") { ev.preventDefault(); step(1); }
      if (ev.key === "ArrowLeft") { ev.preventDefault(); step(-1); }
    });
  }

  let svdUid = 0;
  function initSvd2x2(root) {
    const plane = root.querySelector(".svd-plane");
    const facs = root.querySelector(".svd-factors");
    const sliders = Array.from(root.querySelectorAll("[data-svd-a]"));
    const outs = Array.from(root.querySelectorAll("[data-svd-out]"));
    const presetBtns = Array.from(root.querySelectorAll("[data-svd-preset]"));
    const playBtn = root.querySelector("[data-svd-play]");
    const stepBtns = Array.from(root.querySelectorAll("[data-svd-step]"));
    const caption = root.querySelector(".pca-check");
    const readout = root.querySelector(".widget-readout");
    const resetBtn = root.querySelector(".btn-reset");
    const uid = "svd" + (++svdUid);
    // Presets: the worked example, a pure rotation by 36.87° (a 3-4-5 triangle), a diagonal
    // stretch, and a rank-1 matrix whose second row is twice its first.
    const PRE = { ex: [3, 0, 4, 5], rot: [0.8, -0.6, 0.6, 0.8], diag: [3, 0, 0, 1.5], rank1: [2, 1, 4, 2] };
    // t runs 0 → 3: 0 = unit circle, 1 = after Vᵀ, 2 = after Σ, 3 = after U (= A applied).
    const S = { a: PRE.ex.slice(), t: 0, playing: false };
    const C = { x: 170, y: 164, R: 100 };
    let raf = 0, hold = 0;

    // Image of the input point x after the first t stages, each stage eased on its own.
    function mapAt(x, t, d) {
      const f1 = svdEase(svdClamp01(t)), f2 = svdEase(svdClamp01(t - 1)), f3 = svdEase(svdClamp01(t - 2));
      let p = svdRot(x, -d.thV * f1);
      p = [p[0] * (1 + (d.s1 - 1) * f2), p[1] * (1 + (d.s2 - 1) * f2)];
      if (d.flip) p = [p[0], p[1] * (1 - 2 * f3)];
      return svdRot(p, d.thU * f3);
    }
    const stageOf = t => (t <= 1e-6 ? 0 : Math.min(3, Math.ceil(t - 1e-6)));
    const fmtA = v => w3Num(v, Number.isInteger(v) ? 0 : (Number.isInteger(v * 10) ? 1 : 2));

    function renderPlane(d) {
      plane.textContent = "";
      svdMarkers(plane, uid);
      const t = S.t, st = stageOf(t);
      const f2 = svdEase(svdClamp01(t - 1));
      const zoom = Math.max(1, 1 + (d.s1 - 1) * f2, Math.abs(1 + (d.s2 - 1) * f2));
      const k = C.R / zoom;                       // pixels per unit: the view zooms out as Σ stretches
      const toS = p => [C.x + p[0] * k, C.y - p[1] * k];
      const TITLES = ["Start: the unit circle", ["① ", ["V", "it"], ["⊤", "sup"], " rotates the inputs"], "② Σ stretches each axis", ["③ ", ["U", "it"], " rotates into place"]];
      w3Text(plane, 8, 18, TITLES[st], { class: "pca-title" });
      w3El("line", { x1: 8, x2: 332, y1: C.y, y2: C.y, class: "pca-grid" }, plane);
      w3El("line", { x1: C.x, x2: C.x, y1: 30, y2: 292, class: "pca-grid" }, plane);
      w3El("circle", { cx: C.x, cy: C.y, r: k, style: "fill: none; stroke: #8a94a6; stroke-dasharray: 3 3" }, plane);
      const ring = [];
      for (let i = 0; i <= 120; i++) {
        const a = i * 3 * SVD_RAD;
        ring.push(toS(mapAt([Math.cos(a), Math.sin(a)], t, d)).map(v => v.toFixed(1)).join(","));
      }
      w3El("polygon", { points: ring.join(" "), style: "fill: rgba(0, 90, 181, .07); stroke: var(--ink); stroke-width: 1.6; stroke-linejoin: round" }, plane);
      if (t >= 3 - 1e-6) {
        const direct = [];
        for (let i = 0; i <= 120; i++) {
          const a = i * 3 * SVD_RAD, c = Math.cos(a), s = Math.sin(a);
          direct.push(toS([S.a[0] * c + S.a[1] * s, S.a[2] * c + S.a[3] * s]).map(v => v.toFixed(1)).join(","));
        }
        w3El("polygon", { points: direct.join(" "), style: "fill: none; stroke: var(--noise); stroke-width: 1.4; stroke-dasharray: 5 4" }, plane);
      }
      // 24 dots fixed to the circle make the rotations visible
      for (let i = 0; i < 24; i++) {
        const a = i * 15 * SVD_RAD, q = toS(mapAt([Math.cos(a), Math.sin(a)], t, d));
        w3El("circle", { cx: q[0], cy: q[1], r: 2.2, style: "fill: #8a94a6" }, plane);
      }
      const LABELS = [
        k2 => [["v", "b"], [k2, "sub"]],
        k2 => [["e", "b"], [k2, "sub"]],
        k2 => [["σ", "it"], [k2, "sub"], ["e", "b"], [k2, "sub"]],
        k2 => [["A", "it"], ["v", "b"], [k2, "sub"], " = ", ["σ", "it"], [k2, "sub"], ["u", "b"], [k2, "sub"]]
      ];
      [[d.v1, "b", "pca-pc1", "1"], [d.v2, "o", "pca-pc2", "2"]].forEach(([v, mid, cls, kk]) => {
        const e = mapAt(v, t, d), len = Math.hypot(e[0], e[1]) * k;
        const end = toS(e);
        // A collapsed vector (σ = 0) keeps its label on the side it would point to if unstretched.
        const dir = len > 4 ? [e[0] / Math.hypot(e[0], e[1]), e[1] / Math.hypot(e[0], e[1])] : mapAt(v, t, Object.assign({}, d, { s1: 1, s2: 1 }));
        if (len > 4) w3El("line", { x1: C.x, y1: C.y, x2: end[0], y2: end[1], class: cls, style: "opacity: 1; stroke-width: 2.6", "marker-end": "url(#" + uid + "-" + mid + ")" }, plane);
        else w3El("circle", { cx: C.x, cy: C.y, r: 4, class: kk === "1" ? "pca-max" : "pca-min" }, plane);
        const lx = end[0] + dir[0] * 14, ly = end[1] - dir[1] * 14 + 4;
        const anchor = dir[0] > 0.35 ? "start" : dir[0] < -0.35 ? "end" : "middle";
        const parts = LABELS[st](kk);
        if (len <= 4) parts.push(" = 0");
        w3Text(plane, lx, ly, parts, { class: cls + "-lab", "text-anchor": anchor });
      });
      w3El("line", { x1: 14, x2: 14 + k, y1: 286, y2: 286, style: "stroke: var(--ink); stroke-width: 1.4" }, plane);
      [14, 14 + k].forEach(x => w3El("line", { x1: x, x2: x, y1: 281, y2: 291, style: "stroke: var(--ink); stroke-width: 1.4" }, plane));
      w3Text(plane, 20 + k, 290, "1 unit", {});
      if (t >= 3 - 1e-6) w3Text(plane, 332, 290, "red dashes: A in one step", { "text-anchor": "end", style: "fill: var(--noise)" });
    }

    function renderFactors(d) {
      facs.textContent = "";
      const st = stageOf(S.t);
      w3Text(facs, 8, 18, [["A", "it"], " = ", ["U", "it"], "Σ", ["V", "it"], ["⊤", "sup"], ", applied right to left"], { class: "pca-title" });
      const blue = (i, j) => SVD_COL[j], rowCol = i => SVD_COL[i];
      const ROWS = [
        { l1: [["A", "it"], ": the whole map"], l2: ["|det ", ["A", "it"], "| = ", ["σ", "it"], ["1", "sub"], ["σ", "it"], ["2", "sub"]], l3: "= " + w3Num(Math.abs(d.det), 4),
          M: [[fmtA(S.a[0]), fmtA(S.a[1])], [fmtA(S.a[2]), fmtA(S.a[3])]], col: () => "var(--ink)" },
        { l1: ["① ", ["V", "it"], ["⊤", "sup"], ": rotate"], l2: "by " + w3Num(-d.thV, 2) + "°", l3: "",
          M: [[w3Num(d.v1[0], 4), w3Num(d.v1[1], 4)], [w3Num(d.v2[0], 4), w3Num(d.v2[1], 4)]], col: i => rowCol(i) },
        { l1: "② Σ: stretch", l2: [["σ", "it"], ["1", "sub"], " = " + w3Num(d.s1, 4)], l3: [["σ", "it"], ["2", "sub"], " = " + w3Num(d.s2, 4)],
          M: [[w3Num(d.s1, 4), "0"], ["0", w3Num(d.s2, 4)]], col: (i, j) => (i === j ? SVD_COL[i] : "#8a94a6") },
        { l1: ["③ ", ["U", "it"], d.flip ? ": flip, rotate" : ": rotate"], l2: "by " + w3Num(d.thU, 2) + "°", l3: "",
          M: [[w3Num(d.u1[0], 4), w3Num(d.u2[0], 4)], [w3Num(d.u1[1], 4), w3Num(d.u2[1], 4)]], col: blue }
      ];
      ROWS.forEach((row, i) => {
        const y0 = 30 + i * 66;
        if (i === st) w3El("rect", { x: 3, y: y0, width: 334, height: 62, rx: 6, style: "fill: var(--train-bg); stroke: var(--train-bd)" }, facs);
        w3Text(facs, 12, y0 + 20, row.l1, { style: "fill: var(--ink); font-weight: 700" });
        w3Text(facs, 12, y0 + 38, row.l2, {});
        if (row.l3) w3Text(facs, 12, y0 + 55, row.l3, {});
        svdMatrix(facs, 186, y0 + 8, row.M, { cw: 70, colour: row.col });
      });
    }

    function renderText(d) {
      const st = stageOf(S.t);
      const n4 = v => "<code>" + svdPair(v, 4) + "</code>";
      const CAP = [
        "Start: the unit circle is every input arrow of length 1. Two of them are marked: " + svdMv("v", 1) + " = " + n4(d.v1) + " (blue) and " + svdMv("v", 2) + " = " + n4(d.v2) + " (orange), the inputs that will end up on the long and the short axis of the ellipse. Press <i>Next ▶</i> to apply " + svdMT("V") + ".",
        "① " + svdMT("V") + " rotates the plane by <code>" + w3Num(-d.thV, 2) + "°</code>: " + svdMv("v", 1) + " lands on " + svdMv("e", 1) + " = <code>(1, 0)</code> and " + svdMv("v", 2) + " on " + svdMv("e", 2) + " = <code>(0, 1)</code>, the horizontal and vertical unit arrows. A rotated circle is the same circle; follow the grey dots.",
        Math.abs(d.s1 - d.s2) < 1e-9
          ? (Math.abs(d.s1 - 1) < 1e-9
            ? "② Σ stretches both axes by " + svdMs(1) + " = " + svdMs(2) + " = <code>" + w3Num(d.s1, 4) + "</code>, that is, not at all: the circle stays a circle."
            : "② Σ stretches both axes by the same amount, " + svdMs(1) + " = " + svdMs(2) + " = <code>" + w3Num(d.s1, 4) + "</code>: the circle stays a circle and only changes size. The view zooms to keep it in frame (see the 1-unit bar).")
          : "② Σ stretches the horizontal axis by " + svdMs(1) + " = <code>" + w3Num(d.s1, 4) + "</code> and the vertical axis by " + svdMs(2) + " = <code>" + w3Num(d.s2, 4) + "</code>. The circle becomes an upright ellipse" + (d.s2 < 1e-9 ? " that is flat: a segment." : " whose half-lengths are the singular values " + svdMs(1) + " and " + svdMs(2) + ".") + " The view zooms out to keep it in frame (see the 1-unit bar).",
        "③ " + w3Math("<mi>U</mi>") + (d.flip ? " flips the vertical axis and rotates by <code>" : " rotates by <code>") + w3Num(d.thU, 2) + "°</code>: " + svdMv("e", 1) + " goes to " + svdMv("u", 1) + " = " + n4(d.u1) + " and " + svdMv("e", 2) + " to " + svdMv("u", 2) + " = " + n4(d.u2) + ", the directions of the ellipse's long and short axes. The result coincides with " + w3Math("<mi>A</mi>") + " applied in one step (red dashes)."
      ];
      caption.innerHTML = "<b>Stage " + st + " of 3.</b> " + CAP[st];
      setNotice(root, caption.innerHTML);   // the caption is the widget's "What to notice" line
      const [p, q, r] = d.ata;
      const ataM = w3Math("<msup><mi>A</mi><mo>⊤</mo></msup><mi>A</mi><mo>=</mo><mrow><mo>[</mo><mtable><mtr><mtd><mn>" + w3Num(p, 2) + "</mn></mtd><mtd><mn>" + w3Num(q, 2) + "</mn></mtd></mtr><mtr><mtd><mn>" + w3Num(q, 2) + "</mn></mtd><mtd><mn>" + w3Num(r, 2) + "</mn></mtd></mtr></mtable><mo>]</mo></mrow>");
      let note = "";
      if (d.s1 < 1e-9) note = " <b>Zero matrix:</b> every input goes to the origin; both singular values are 0.";
      else if (d.s2 < 1e-9) note = " <b>Rank 1:</b> " + svdMs(2) + " = 0, so the ellipse collapses to a segment of half-length " + svdMs(1) + " along " + svdMv("u", 1) + ", and every input along " + svdMv("v", 2) + " is sent to 0.";
      else if (d.tied) note = " <b>Equal singular values:</b> the circle stays a circle, so every direction is a singular direction; the widget picks " + svdMv("v", 1) + " = <code>(1, 0)</code>.";
      if (d.flip) note += " <b>det A &lt; 0:</b> A mirrors the plane. Singular values are never negative, so the flip sits in " + w3Math("<mi>U</mi>") + ".";
      readout.innerHTML = "<b>Where the two stretches come from:</b> " + ataM + " has eigenvalues " + w3Math("<msub><mi>μ</mi><mn>1</mn></msub>") + " = <code>" + w3Num(d.mu1, 4) + "</code> and " + w3Math("<msub><mi>μ</mi><mn>2</mn></msub>") + " = <code>" + w3Num(d.mu2, 4) + "</code>, so " +
        svdMs(1) + " = <code>" + w3Num(d.s1, 4) + "</code> and " + svdMs(2) + " = <code>" + w3Num(d.s2, 4) + "</code>. Check: " + w3Math("<mi>A</mi>") + svdMv("v", 1) + " = " + n4(d.av1) + " = " + svdMs(1) + svdMv("u", 1) + ", and " +
        svdMs(1) + svdMs(2) + " = <code>" + w3Num(d.s1 * d.s2, 4) + "</code> = |det A|." + note;
    }

    function syncControls() {
      sliders.forEach((s, i) => { s.value = String(S.a[i]); });
      outs.forEach((o, i) => { o.textContent = fmtA(S.a[i]); });
      presetBtns.forEach(b => {
        const on = PRE[b.dataset.svdPreset].every((v, i) => v === S.a[i]);
        b.classList.toggle("active", on);
        b.setAttribute("aria-pressed", String(on));
      });
      playBtn.disabled = W3_REDUCED.matches;
      playBtn.textContent = S.playing ? "Pause" : "Play";
      playBtn.setAttribute("aria-pressed", String(S.playing));
      stepBtns.forEach(b => { b.disabled = Number(b.dataset.svdStep) > 0 ? S.t >= 3 - 1e-6 : S.t <= 1e-6; });
    }
    function render() {
      const d = svd2x2(S.a[0], S.a[1], S.a[2], S.a[3]);
      renderPlane(d); renderFactors(d); renderText(d); syncControls();
    }
    function stop() {
      if (raf) cancelAnimationFrame(raf);
      clearTimeout(hold);
      raf = 0; hold = 0; S.playing = false;
    }
    // Move t to target over dur ms (instantly under reduced motion), then call done.
    function tweenTo(target, dur, done) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (W3_REDUCED.matches || dur <= 0) { S.t = target; render(); if (done) done(); return; }
      const t0 = performance.now(), from = S.t;
      const tick = now => {
        const u = Math.min(1, (now - t0) / dur);
        S.t = from + (target - from) * u;
        render();
        if (u < 1) raf = requestAnimationFrame(tick);
        else { raf = 0; if (done) done(); }
      };
      raf = requestAnimationFrame(tick);
    }
    function step(dir) {
      stop();
      const target = dir > 0 ? Math.min(3, Math.floor(S.t + 1e-6) + 1) : Math.max(0, Math.ceil(S.t - 1e-6) - 1);
      tweenTo(target, 900 * Math.abs(target - S.t));
    }
    function play() {
      if (W3_REDUCED.matches) return;
      stop();
      S.playing = true;
      if (S.t >= 3 - 1e-6) S.t = 0;
      const next = () => {
        if (!S.playing) return;
        const target = Math.min(3, Math.floor(S.t + 1e-6) + 1);
        tweenTo(target, 1300 * (target - S.t), () => {
          if (!S.playing) return;
          if (S.t >= 3 - 1e-6) { S.playing = false; syncControls(); return; }
          hold = setTimeout(next, 700);
        });
      };
      render();
      hold = setTimeout(next, 400);
    }
    function applyPreset(key, t) {
      stop();
      S.a = PRE[key].slice();
      if (t !== undefined) S.t = t;
      render();
    }

    sliders.forEach((s, i) => s.addEventListener("input", () => { stop(); S.a[i] = parseFloat(s.value); render(); }));
    presetBtns.forEach(b => b.addEventListener("click", () => applyPreset(b.dataset.svdPreset)));
    stepBtns.forEach(b => b.addEventListener("click", () => step(Number(b.dataset.svdStep))));
    playBtn.addEventListener("click", () => { if (S.playing) { stop(); syncControls(); } else play(); });
    svdKeys(root, step);
    W3_REDUCED.addEventListener("change", () => { if (W3_REDUCED.matches) stop(); syncControls(); });
    if (resetBtn) resetBtn.addEventListener("click", () => applyPreset("ex", 0));
    root.svdState = S;
    render();
  }

  /* =====================================================================
     Concept Widget 7 (matrices-covariance-svd): the SVD of the four centred points by hand.
     Each step moves the same four points: rotating them by Vᵀ's angle turns their coordinates
     into the scores UΣ, dividing each axis by its σ gives the rows of U, and dropping the v2
     coordinate projects them onto the v1 axis, with residuals whose squares sum to σ2².
     ===================================================================== */
  function initSvdHand(root) {
    const plane = root.querySelector(".svd-plane");
    const facs = root.querySelector(".svd-factors");
    const playBtn = root.querySelector("[data-svd-play]");
    const stepBtns = Array.from(root.querySelectorAll("[data-svd-step]"));
    const caption = root.querySelector(".pca-check");
    const resetBtn = root.querySelector(".btn-reset");
    const uid = "svd" + (++svdUid);

    // Everything below is computed from the data, so the drawing, matrices, and captions agree.
    const X = [[-2, -1], [-1, -1], [1, 1], [2, 1]];
    const G = [0, 0, 0];                                       // XcᵀXc as [g11, g12, g22]
    X.forEach(([a, b]) => { G[0] += a * a; G[1] += a * b; G[2] += b * b; });
    const eig = svdSymEig(G[0], G[1], G[2]);
    const sig = [Math.sqrt(eig.mu1), Math.sqrt(eig.mu2)];
    const v1 = [Math.cos(eig.th * SVD_RAD), Math.sin(eig.th * SVD_RAD)], v2 = [-v1[1], v1[0]];
    const Z = X.map(x => [x[0] * v1[0] + x[1] * v1[1], x[0] * v2[0] + x[1] * v2[1]]);   // scores XcV = UΣ
    const U = Z.map(z => [z[0] / sig[0], z[1] / sig[1]]);
    const R1 = Z.map(z => [z[0] * v1[0], z[0] * v1[1]]);                                 // σ1 u1 v1ᵀ
    const res2 = X.map((x, i) => (x[0] - R1[i][0]) ** 2 + (x[1] - R1[i][1]) ** 2);
    const total = G[0] + G[2];
    const n4 = v => w3Num(v, 4);

    // Per step: rotation th (degrees) then axis scales sx, sy applied to the points, and the
    // weight of each overlay (product rectangles, singular axes, projection onto v1).
    const STEPS = [
      { th: 0, sx: 1, sy: 1, rect: 0, axes: 0, proj: 0 },
      { th: 0, sx: 1, sy: 1, rect: 1, axes: 0, proj: 0 },
      { th: 0, sx: 1, sy: 1, rect: 0, axes: 1, proj: 0 },
      { th: -eig.th, sx: 1, sy: 1, rect: 0, axes: 1, proj: 0 },
      { th: -eig.th, sx: 1 / sig[0], sy: 1 / sig[1], rect: 0, axes: 1, proj: 0 },
      { th: 0, sx: 1, sy: 1, rect: 0, axes: 1, proj: 0 },
      { th: 0, sx: 1, sy: 1, rect: 0, axes: 1, proj: 1 }
    ];
    const LAST = STEPS.length - 1;
    const S = { from: 0, to: 0, f: 1, playing: false };
    const C = { x: 170, y: 160, k: 52 };
    let raf = 0, hold = 0;

    function blend() {
      const a = STEPS[S.from], b = STEPS[S.to], e = svdEase(S.f), o = {};
      Object.keys(a).forEach(key => { o[key] = a[key] + (b[key] - a[key]) * e; });
      return o;
    }
    function renderPlane() {
      plane.textContent = "";
      svdMarkers(plane, uid);
      const P = blend();
      const tf = x => { const r = svdRot(x, P.th); return [r[0] * P.sx, r[1] * P.sy]; };
      const toS = p => [C.x + p[0] * C.k, C.y - p[1] * C.k];
      const TITLES = ["Four centred points", ["Products ", ["x", "it"], ["1", "sub"], " · ", ["x", "it"], ["2", "sub"], " as signed areas"], "The singular directions",
        ["Multiplied by ", ["V", "it"], ": coordinates = scores"], ["Each axis ÷ its ", ["σ", "it"], ": rows of ", ["U", "it"]],
        ["Back through Σ and ", ["V", "it"], ["⊤", "sup"], ": ", ["X", "it"], ["c", "sub"], " again"], ["Rank 1: keep only the ", ["v", "b"], ["1", "sub"], " part"]];
      w3Text(plane, 8, 18, TITLES[S.to], { class: "pca-title" });
      w3El("line", { x1: 8, x2: 332, y1: C.y, y2: C.y, class: "pca-grid" }, plane);
      w3El("line", { x1: C.x, x2: C.x, y1: 34, y2: 292, class: "pca-grid" }, plane);
      if (Math.abs(P.th) < 0.5) {
        w3Text(plane, 330, C.y - 6, [["x", "it"], ["1", "sub"]], { "text-anchor": "end" });
        w3Text(plane, C.x + 6, 46, [["x", "it"], ["2", "sub"]], {});
      }
      if (P.rect > 0.01) {
        X.forEach(x => {
          const a = toS([0, 0]), b = toS(x);
          w3El("rect", { x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), width: Math.abs(b[0] - a[0]), height: Math.abs(b[1] - a[1]),
            style: "fill: var(--train); fill-opacity: " + (0.12 * P.rect).toFixed(3) + "; stroke: var(--train); stroke-opacity: " + (0.6 * P.rect).toFixed(3) }, plane);
          const c = toS([x[0] * 0.5, x[1] * 0.5]);
          w3Text(plane, c[0], c[1] + 4, "+" + x[0] * x[1], { "text-anchor": "middle", style: "fill: var(--train); font-weight: 700; opacity: " + P.rect.toFixed(3) });
        });
      }
      if (P.axes > 0.01) {
        [[v1, "pca-pc1", "1", 128], [v2, "pca-pc2", "2", 108]].forEach(([v, cls, kk, half]) => {
          const t = tf(v), n = Math.hypot(t[0], t[1]), dir = [t[0] / n, t[1] / n];
          const a = [C.x - dir[0] * half, C.y + dir[1] * half], b = [C.x + dir[0] * half, C.y - dir[1] * half];
          w3El("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: cls, style: "opacity: " + (0.8 * P.axes).toFixed(3) }, plane);
          const anchor = dir[0] > 0.35 ? "start" : dir[0] < -0.35 ? "end" : "middle";
          const ly = b[1] - dir[1] * 10 + (dir[1] > 0.35 ? -2 : dir[1] < -0.35 ? 12 : 4);
          w3Text(plane, b[0] + dir[0] * 10, ly, ["±", ["v", "b"], [kk, "sub"]], { class: cls + "-lab", "text-anchor": anchor, style: "opacity: " + P.axes.toFixed(3) });
        });
        if (Math.abs(P.th) < 0.5 && S.to === 2) {
          const r = 44, e = toS([0, 0]);
          const end = [e[0] + r * Math.cos(eig.th * SVD_RAD), e[1] - r * Math.sin(eig.th * SVD_RAD)];
          w3El("path", { d: "M" + (e[0] + r) + "," + e[1] + " A" + r + "," + r + " 0 0 0 " + end[0].toFixed(1) + "," + end[1].toFixed(1), style: "fill: none; stroke: var(--train); stroke-width: 1.4" }, plane);
          w3Text(plane, e[0] + r + 6, e[1] - 6, w3Num(eig.th, 2) + "°", { style: "fill: var(--train); font-weight: 700" });
        }
      }
      const pts = X.map(tf);
      if (P.proj > 0.01) {
        pts.forEach((p, i) => {
          const foot = [p[0] + (R1[i][0] - p[0]) * P.proj, p[1] + (R1[i][1] - p[1]) * P.proj];
          const a = toS(p), b = toS(foot);
          w3El("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], style: "stroke: var(--noise); stroke-width: 2.4" }, plane);
          w3El("circle", { cx: b[0], cy: b[1], r: 4.2, style: "fill: #fff; stroke: var(--train); stroke-width: 2" }, plane);
        });
      }
      pts.forEach((p, i) => {
        const s = toS(p), n = Math.hypot(p[0], p[1]) || 1;
        w3El("circle", { cx: s[0], cy: s[1], r: 5, style: "fill: var(--ink); stroke: #fff; stroke-width: 1.5" }, plane);
        // Labels sit away from the origin, or, once projected, away from the v1 axis.
        const away = [p[0] - R1[i][0], p[1] - R1[i][1]], na = Math.hypot(away[0], away[1]) || 1;
        const off = P.proj > 0.5 ? [away[0] / na, away[1] / na] : [p[0] / n, p[1] / n];
        w3Text(plane, s[0] + off[0] * 15, s[1] - off[1] * 15 + 4, String(i + 1), { "text-anchor": "middle", style: "fill: var(--ink); font-weight: 700" });
      });
      w3El("line", { x1: 14, x2: 14 + C.k, y1: 286, y2: 286, style: "stroke: var(--ink); stroke-width: 1.4" }, plane);
      [14, 14 + C.k].forEach(x => w3El("line", { x1: x, x2: x, y1: 281, y2: 291, style: "stroke: var(--ink); stroke-width: 1.4" }, plane));
      w3Text(plane, 20 + C.k, 290, "1 unit", {});
    }

    function renderFactors() {
      facs.textContent = "";
      const k = S.to;
      const colBy = (i, j) => SVD_COL[j];
      const ink = () => "var(--ink)";
      const line = (y, parts, style) => w3Text(facs, 12, y, parts, style ? { style } : {});
      const sub = (b, s) => [[b, "it"], [s, "sub"]];
      const XcT = [["X", "it"], ["c", "sub"], ["⊤", "sup"], ["X", "it"], ["c", "sub"]];
      const ints = X.map(r => r.map(v => w3Num(v, 0)));
      if (k === 0) {
        w3Text(facs, 8, 18, ["The data ", ["X", "it"], ["c", "sub"], ": row ", ["i", "it"], " = point ", ["i", "it"]], { class: "pca-title" });
        svdMatrix(facs, 40, 32, ints, { cw: 44, rh: 22, colour: ink });
        X.forEach((_, i) => w3Text(facs, 26, 32 + 3 + 22 * (i + 0.5) + 4.5, String(i + 1), { "text-anchor": "middle", style: "fill: var(--ink); font-weight: 700" }));
        line(150, ["Each column has mean 0:"]);
        line(172, "(−2 − 1 + 1 + 2) / 4 = 0");
        line(194, "(−1 − 1 + 1 + 1) / 4 = 0");
        line(224, [["n", "it"], " = 4 points (rows), ", ["d", "it"], " = 2 features"]);
      } else if (k === 1) {
        w3Text(facs, 8, 18, ["Step 1: ", ...XcT], { class: "pca-title" });
        svdMatrix(facs, 12, 32, [["10", "6"], ["6", "4"]], { cw: 44, rh: 22, hl: [[0, 1], [1, 0]], colour: ink });
        line(112, "entry (1, 2) = column 1 · column 2");
        line(134, "= (−2)(−1) + (−1)(−1) + (1)(1) + (2)(1)");
        line(156, "= 2 + 1 + 1 + 2 = " + G[1], "fill: var(--ink); font-weight: 700");
        line(184, "entry (1, 1) = 4 + 1 + 1 + 4 = " + G[0]);
        line(206, "entry (2, 2) = 1 + 1 + 1 + 1 = " + G[2]);
        line(234, "shaded: one rectangle per point,");
        line(254, ["area ", ["x", "it"], ["1", "sub"], " × ", ["x", "it"], ["2", "sub"], " = its term in entry (1, 2)"]);
      } else if (k === 2) {
        w3Text(facs, 8, 18, "Steps 2 to 4: sizes and directions", { class: "pca-title" });
        line(44, [["μ", "it"], ["2", "sup"], " − 14", ["μ", "it"], " + 4 = 0, so ", ["μ", "it"], " = 7 ± √45"]);
        line(68, [...sub("μ", "1"), " = " + n4(eig.mu1) + ",  ", ...sub("σ", "1"), " = √", ...sub("μ", "1"), " = " + n4(sig[0])], "fill: var(--train); font-weight: 700");
        line(90, [...sub("μ", "2"), " = " + n4(eig.mu2) + ",  ", ...sub("σ", "2"), " = √", ...sub("μ", "2"), " = " + n4(sig[1])], "fill: var(--val); font-weight: 700");
        line(116, [["v", "b"], ["1", "sub"], ": slope " + n4(v1[1] / v1[0]) + ", angle " + w3Num(eig.th, 2) + "°"]);
        w3Text(facs, 12, 166, [["V", "it"], " = "], { style: "fill: var(--ink); font-weight: 700" });
        svdMatrix(facs, 40, 140, [[n4(v1[0]), n4(v2[0])], [n4(v1[1]), n4(v2[1])]], { cw: 70, rh: 22, colour: colBy });
        line(216, ["columns: ", ["v", "b"], ["1", "sub"], " (blue), ", ["v", "b"], ["2", "sub"], " (orange)"]);
        line(238, [["v", "b"], ["1", "sub"], " · ", ["v", "b"], ["2", "sub"], " = 0, each of length 1"]);
      } else if (k === 3) {
        w3Text(facs, 8, 18, ["Step 5a: scores ", ["X", "it"], ["c", "sub"], ["V", "it"], " = ", ["U", "it"], "Σ"], { class: "pca-title" });
        svdMatrix(facs, 12, 30, Z.map(r => r.map(n4)), { cw: 70, rh: 22, hl: [[0, 0]], colour: colBy });
        line(150, ["row 1: (−2, −1) · ", ["v", "b"], ["1", "sub"], " = " + n4(Z[0][0])]);
        line(172, ["row 1: (−2, −1) · ", ["v", "b"], ["2", "sub"], " = " + n4(Z[0][1])]);
        line(200, ["column 1 squared and summed = ", ["σ", "it"], ["1", "sub"], ["2", "sup"], " = " + n4(eig.mu1)]);
        line(222, ["÷ (", ["n", "it"], " − 1) = " + n4(eig.mu1 / 3) + " = ", ["λ", "it"], ["1", "sub"], ", the variance along ", ["v", "b"], ["1", "sub"]]);
      } else if (k === 4) {
        w3Text(facs, 8, 18, ["Step 5b: column ", ["k", "it"], " ÷ ", ["σ", "it"], ["k", "subit"], " gives ", ["U", "it"]], { class: "pca-title" });
        svdMatrix(facs, 12, 30, U.map(r => r.map(n4)), { cw: 70, rh: 22, colour: colBy });
        line(150, ["column 1 ÷ " + n4(sig[0]) + ",  column 2 ÷ " + n4(sig[1])]);
        line(176, ["each column has length 1:"]);
        line(198, n4(U[3][0]) + "² + " + n4(U[2][0]) + "² + " + n4(U[2][0]) + "² + " + n4(U[3][0]) + "² = 1");
        line(222, [["u", "b"], ["1", "sub"], " · ", ["u", "b"], ["2", "sub"], " = 0: the columns are perpendicular"]);
      } else if (k === 5) {
        w3Text(facs, 8, 18, ["Step 6: ", ["U", "it"], "Σ", ["V", "it"], ["⊤", "sup"], " = ", ["X", "it"], ["c", "sub"], " exactly"], { class: "pca-title" });
        svdMatrix(facs, 12, 30, ints, { cw: 44, rh: 22, hl: [[0, 0]], colour: ink });
        const t1 = sig[0] * U[0][0] * v1[0], t2 = sig[1] * U[0][1] * v2[0];
        line(150, "entry (1, 1) =");
        line(172, n4(sig[0]) + " × (" + n4(U[0][0]) + ") × " + n4(v1[0]), "fill: var(--train)");
        line(194, "+ " + n4(sig[1]) + " × " + n4(U[0][1]) + " × (" + n4(v2[0]) + ")", "fill: var(--val)");
        line(216, "= " + n4(t1) + " − " + n4(Math.abs(t2)) + " = " + n4(t1 + t2), "fill: var(--ink); font-weight: 700");
      } else {
        w3Text(facs, 8, 18, ["Step 7: rank 1 = ", ["σ", "it"], ["1", "sub"], ["u", "b"], ["1", "sub"], ["v", "b"], ["1", "sub"], ["⊤", "sup"]], { class: "pca-title" });
        svdMatrix(facs, 12, 30, R1.map(r => r.map(n4)), { cw: 70, rh: 22, colour: () => "var(--train)" });
        line(150, "squared red lengths:");
        line(172, res2.map(n4).join(" + "), "fill: var(--noise)");
        line(194, ["= " + n4(res2.reduce((a, b) => a + b, 0)) + " = ", ["σ", "it"], ["2", "sub"], ["2", "sup"], ", so the error is " + n4(sig[1])]);
        line(222, ["kept: ", ["σ", "it"], ["1", "sub"], ["2", "sup"], " / (", ["σ", "it"], ["1", "sub"], ["2", "sup"], " + ", ["σ", "it"], ["2", "sub"], ["2", "sup"], ")"]);
        line(244, "= " + n4(eig.mu1) + " / " + total + " = " + (100 * eig.mu1 / total).toFixed(2) + "%", "fill: var(--ink); font-weight: 700");
      }
    }

    function renderText() {
      const Xc = w3Math("<msub><mi>X</mi><mi>c</mi></msub>");
      const CAP = [
        "Row " + w3Math("<mi>i</mi>") + " of " + Xc + " is point " + w3Math("<mi>i</mi>") + ". Both columns have mean 0, so the four points are centred on the origin.",
        "Entry (j, k) of " + w3Math("<msubsup><mi>X</mi><mi>c</mi><mo>⊤</mo></msubsup><msub><mi>X</mi><mi>c</mi></msub>") + " (a 2 × 2 table of sums of products of the coordinates) is the dot product of columns j and k. Each shaded rectangle has signed area " + w3Math("<msub><mi>x</mi><mn>1</mn></msub><msub><mi>x</mi><mn>2</mn></msub>") + " for one point; all four lie in the first or third quadrant, so all four areas are positive and the off-diagonal entry is <code>" + G[1] + "</code>: positive, because " + w3Math("<msub><mi>x</mi><mn>1</mn></msub>") + " and " + w3Math("<msub><mi>x</mi><mn>2</mn></msub>") + " rise and fall together.",
        "The cloud has two main axes at right angles: " + svdMv("v", 1) + " (blue), <code>" + w3Num(eig.th, 2) + "°</code> above the " + w3Math("<msub><mi>x</mi><mn>1</mn></msub>") + " axis, and " + svdMv("v", 2) + " (orange). They are the eigenvectors of " + w3Math("<msubsup><mi>X</mi><mi>c</mi><mo>⊤</mo></msubsup><msub><mi>X</mi><mi>c</mi></msub>") + "; its eigenvalues give the singular values " + svdMs(1) + " = <code>" + n4(sig[0]) + "</code> and " + svdMs(2) + " = <code>" + n4(sig[1]) + "</code>, which say how much of the data lies along each axis.",
        "Multiplying by " + w3Math("<mi>V</mi>") + " turns every point by <code>" + w3Num(-eig.th, 2) + "°</code>, so " + svdMv("v", 1) + " now lies along the horizontal axis. The new coordinates are the scores " + Xc + w3Math("<mi>V</mi><mo>=</mo><mi>U</mi><mi>Σ</mi>") + " (each point's coordinates along " + svdMv("v", 1) + " and " + svdMv("v", 2) + "): wide horizontally (" + w3Math("<msubsup><mi>σ</mi><mn>1</mn><mn>2</mn></msubsup>") + " = <code>" + n4(eig.mu1) + "</code>), thin vertically (" + w3Math("<msubsup><mi>σ</mi><mn>2</mn><mn>2</mn></msubsup>") + " = <code>" + n4(eig.mu2) + "</code>).",
        "Dividing the horizontal coordinates by " + svdMs(1) + " and the vertical ones by " + svdMs(2) + " gives the rows of " + w3Math("<mi>U</mi>") + ". The horizontal spread shrinks and the vertical one grows until each column of " + w3Math("<mi>U</mi>") + " has length 1.",
        "Running the steps backwards, multiplying by Σ and then by " + w3Math("<msup><mi>V</mi><mo>⊤</mo></msup>") + ", returns every point to where it started: " + w3Math("<mi>U</mi><mi>Σ</mi><msup><mi>V</mi><mo>⊤</mo></msup><mo>=</mo>") + Xc + " with nothing lost.",
        "Keeping only " + w3Math("<msub><mi>σ</mi><mn>1</mn></msub><msub>" + svdBold("u") + "<mn>1</mn></msub><msubsup>" + svdBold("v") + "<mn>1</mn><mo>⊤</mo></msubsup>") + " (rank 1: one axis kept) moves each point to its nearest point on the " + svdMv("v", 1) + " axis (open circles). The red residuals are what is lost: their squared lengths add up to " + w3Math("<msubsup><mi>σ</mi><mn>2</mn><mn>2</mn></msubsup>") + " = <code>" + n4(eig.mu2) + "</code>, and <code>" + (100 * eig.mu1 / total).toFixed(2) + "%</code> of the total squared size <code>" + total + "</code> (the sum of all squared coordinates) is kept."
      ];
      const NAMES = ["the data", "step 1", "steps 2 to 4", "step 5a", "step 5b", "step 6", "step 7"];
      caption.innerHTML = "<b>Panel " + (S.to + 1) + " of " + STEPS.length + "</b> (" + NAMES[S.to] + " of the hand computation). " + CAP[S.to];
      setNotice(root, caption.innerHTML);   // the caption is the widget's "What to notice" line
    }

    function syncControls() {
      playBtn.disabled = W3_REDUCED.matches;
      playBtn.textContent = S.playing ? "Pause" : "Play";
      playBtn.setAttribute("aria-pressed", String(S.playing));
      stepBtns.forEach(b => { b.disabled = Number(b.dataset.svdStep) > 0 ? S.to >= LAST : S.to <= 0; });
    }
    function render() { renderPlane(); renderFactors(); renderText(); syncControls(); }
    function stop() {
      if (raf) cancelAnimationFrame(raf);
      clearTimeout(hold);
      raf = 0; hold = 0; S.playing = false;
      if (S.f < 1) { S.from = S.to; S.f = 1; }
    }
    // Animate from the current panel to panel k (instantly under reduced motion).
    function goTo(k, done) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      S.from = S.to;                               // stop() has already settled any half-done move
      S.to = k;
      if (W3_REDUCED.matches || S.from === S.to) { S.from = k; S.f = 1; render(); if (done) done(); return; }
      S.f = 0;
      const t0 = performance.now(), dur = 1100;
      const tick = now => {
        S.f = Math.min(1, (now - t0) / dur);
        render();
        if (S.f < 1) raf = requestAnimationFrame(tick);
        else { raf = 0; S.from = S.to; if (done) done(); }
      };
      raf = requestAnimationFrame(tick);
    }
    function step(dir) {
      stop();
      const k = Math.max(0, Math.min(LAST, S.to + dir));
      if (k !== S.to) goTo(k);
    }
    function play() {
      if (W3_REDUCED.matches) return;
      stop();
      S.playing = true;
      if (S.to >= LAST) { S.from = 0; S.to = 0; S.f = 1; }
      const next = () => {
        if (!S.playing) return;
        goTo(S.to + 1, () => {
          if (!S.playing) return;
          if (S.to >= LAST) { S.playing = false; syncControls(); return; }
          hold = setTimeout(next, 1900);
        });
      };
      render();
      hold = setTimeout(next, 600);
    }

    stepBtns.forEach(b => b.addEventListener("click", () => step(Number(b.dataset.svdStep))));
    playBtn.addEventListener("click", () => { if (S.playing) { stop(); render(); } else play(); });
    svdKeys(root, step);
    W3_REDUCED.addEventListener("change", () => { if (W3_REDUCED.matches) stop(); render(); });
    if (resetBtn) resetBtn.addEventListener("click", () => { stop(); S.from = 0; S.to = 0; S.f = 1; render(); });
    root.svdState = S;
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

  // Accuracy = sum over classes of (row total / N) x recall; macro-F1 = sum of (1/K) x F1.
  // Both scores are the filled area of a strip of class columns; only the column widths differ.
  function initCmCalc(root) {
    const ns = "http://www.w3.org/2000/svg";
    const inputs = Array.from(root.querySelectorAll("input[data-cm]"));
    const table = root.querySelector("table.cm-table");
    const host = root.querySelector(".cm-plot");
    const svg = root.querySelector("svg.cm-svg");
    const check = root.querySelector(".cm-check");
    const readout = root.querySelector(".widget-readout");
    const resetBtn = root.querySelector(".btn-reset");
    const playBtn = root.querySelector("[data-cm-play]");
    const presetBtns = Array.from(root.querySelectorAll("[data-cm-preset]"));
    const K = 3, NAMES = ["a", "b", "c"];
    const BASE = "88,7,5,6,86,8,5,6,89";
    const reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
    // built: classes 0..built-1 are summed into both strips; sel: the class whose row and column are traced
    const S = { mat: null, built: K, sel: 2, grow: 1, playing: false };
    let timer = 0, raf = 0;

    const pct = (v, d) => (v * 100).toFixed(d) + "%";
    const F1 = "<math><msub><mi>F</mi><mn>1</mn></msub></math>";
    function el(tag, attrs, parent, text) {
      const node = document.createElementNS(ns, tag);
      Object.keys(attrs || {}).forEach(a => node.setAttribute(a, attrs[a]));
      if (text !== undefined) node.textContent = text;
      if (parent) parent.appendChild(node);
      return node;
    }
    function readInputs() {
      const mat = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
      inputs.forEach(inp => {
        const [r, c] = inp.dataset.cm.split(",").map(Number);
        mat[r][c] = Math.max(0, parseInt(inp.value, 10) || 0);
      });
      S.mat = mat;
    }
    function writeInputs(csv) {
      const vals = csv.split(",");
      inputs.forEach((inp, idx) => { inp.value = vals[idx]; });
      readInputs();
    }

    function renderTable(res) {
      inputs.forEach(inp => {
        const [r, c] = inp.dataset.cm.split(",").map(Number);
        const td = inp.closest("td");
        td.classList.toggle("cm-diag", r === c);
        td.classList.toggle("cm-row", r === S.sel);
        td.classList.toggle("cm-col", c === S.sel);
      });
      table.querySelectorAll("[data-cm-row]").forEach(td => {
        const i = Number(td.dataset.cmRow);
        td.textContent = String(res.perClass[i].support);
        td.classList.toggle("cm-row", i === S.sel);
      });
      table.querySelectorAll("[data-cm-col]").forEach(td => {
        const j = Number(td.dataset.cmCol);
        td.textContent = String(res.perClass[j].pred);
        td.classList.toggle("cm-col", j === S.sel);
      });
      const tot = table.querySelector("[data-cm-total]");
      if (tot) tot.textContent = String(res.total);
    }

    function renderSvg(res) {
      const W = Math.max(280, Math.floor(host.clientWidth));
      const L = 38, R = W - 70, H = 262, SH = 66;
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      svg.setAttribute("width", W);
      svg.setAttribute("height", H);
      svg.textContent = "";
      const strips = [
        { key: "acc", top: 46, title: "Accuracy: every image is one vote", sub: "width = row total / N, height = recall",
          width: c => (res.total > 0 ? c.support / res.total : 0), height: c => c.rec, value: res.accuracy },
        { key: "f1", top: 176, title: "Macro-F1: every class is one vote", sub: "width = 1 / K = 1 / 3, height = F",
          width: () => 1 / K, height: c => c.f1, value: res.macroF1 }
      ];
      strips.forEach(st => {
        const top = st.top;
        el("text", { x: L, y: top - 24, class: "cm-title cm-" + st.key }, svg, st.title);
        const sub = el("text", { x: L, y: top - 9, class: "cm-sub" }, svg, st.sub);
        if (st.key === "f1") el("tspan", { "baseline-shift": "sub", "font-size": "75%" }, sub, "1");
        el("rect", { x: L, y: top, width: R - L, height: SH, class: "cm-frame" }, svg);
        el("text", { x: L - 5, y: top + 4, "text-anchor": "end", class: "cm-tick" }, svg, "100%");
        el("text", { x: L - 5, y: top + SH + 4, "text-anchor": "end", class: "cm-tick" }, svg, "0%");
        let x = L, area = 0;
        res.perClass.forEach((c, i) => {
          const w = st.width(c) * (R - L);
          if (w <= 0) { x += w; return; }
          const summed = i < S.built;
          const grow = i === S.built - 1 ? S.grow : 1;
          const h = st.height(c) * SH * (summed ? grow : 1);
          if (summed) area += st.width(c) * st.height(c) * grow;
          const g = el("g", { class: "cm-colhit" + (i === S.sel ? " cm-sel" : ""), tabindex: 0, role: "button", "data-strip": st.key,
            "aria-label": "Class " + NAMES[i] + ": width " + pct(st.width(c), 1) + ", height " + pct(st.height(c), 1) }, svg);
          el("rect", { x, y: top, width: w, height: SH, class: "cm-slot" }, g);
          el("rect", { x, y: top + SH - h, width: w, height: h, class: summed ? "cm-fill cm-" + st.key : "cm-ghost" }, g);
          if (i === S.sel) el("rect", { x: x + 1, y: top + 1, width: Math.max(0, w - 2), height: SH - 2, class: "cm-selbox" }, g);
          const lab = w >= 62 ? NAMES[i] + " · " + pct(st.height(c), 1) : NAMES[i];
          if (w >= 9) el("text", { x: x + w / 2, y: top + SH + 15, "text-anchor": "middle", class: "cm-lab" + (summed ? "" : " cm-lab-off") }, g, lab);
          g.addEventListener("click", () => select(i));
          g.addEventListener("keydown", ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); select(i); } });
          x += w;
        });
        if (res.total === 0) {
          el("text", { x: (L + R) / 2, y: top + SH / 2 + 4, "text-anchor": "middle", class: "cm-sub" }, svg, "no images");
          return;
        }
        const done = S.built === K && S.grow === 1;
        if (done) {
          const y = top + SH - st.value * SH;
          el("line", { x1: L, x2: R + 6, y1: y, y2: y, class: "cm-mean" }, svg);
          el("text", { x: R + 10, y: y + 5, class: "cm-val cm-" + st.key }, svg, pct(st.value, 2));
          el("text", { x: R + 10, y: y + 20, class: "cm-sub" }, svg, "area");
        } else {
          el("text", { x: R + 10, y: top + SH / 2, class: "cm-val cm-" + st.key }, svg, pct(area, 2));
          el("text", { x: R + 10, y: top + SH / 2 + 15, class: "cm-sub" }, svg, "so far");
        }
      });
    }

    function renderText(res) {
      const c = res.perClass[S.sel], n = NAMES[S.sel];
      const wAcc = res.total > 0 ? c.support / res.total : 0;
      const precTxt = c.pred > 0 ? c.tp + " / " + c.pred + " = " + pct(c.prec, 2) : "0 / 0, counted as 0% (nothing predicted " + n + ")";
      const recTxt = c.support > 0 ? c.tp + " / " + c.support + " = " + pct(c.rec, 2) : "0 / 0, counted as 0% (no true " + n + ")";
      const f1Den = c.support + c.pred;
      check.innerHTML =
        "<b>Class " + n + ":</b> recall = " + recTxt + " (row " + n + "); precision = " + precTxt + " (column " + n + "); " +
        F1 + " = 2 × " + c.tp + " / (" + c.support + " + " + c.pred + ") = " + (f1Den > 0 ? pct(c.f1, 2) : "0%") + ". " +
        "Its column is <b class='cm-acc'>" + pct(wAcc, 1) + "</b> wide in the accuracy strip and <b class='cm-f1'>" + pct(1 / K, 1) + "</b> wide in the macro-F1 strip.";
      const rows = res.perClass.map((p, i) =>
        "<tr" + (i === S.sel ? " class='cm-rowsel'" : "") + "><td><b>Class " + NAMES[i] + "</b></td><td class='num'>" + p.support + "</td>" +
        "<td class='num'>" + pct(p.prec, 1) + "</td><td class='num'>" + pct(p.rec, 1) + "</td>" +
        "<td class='num'><b>" + pct(p.f1, 1) + "</b></td></tr>"
      ).join("");
      readout.innerHTML =
        "<p class='cm-scores'>Per class, over all <code>N = " + res.total + "</code> images:</p>" +
        "<div class='table-wrap'><table><tr><th>Class</th><th class='num'>Images</th><th class='num'>Precision</th><th class='num'>Recall</th><th class='num'>" + F1 + "</th></tr>" + rows + "</table></div>";
      const gap = (res.accuracy - res.macroF1) * 100;
      const gapTxt = Math.abs(gap) < 0.005 ? (gap === 0 ? "0.00 pp" : "less than 0.01 pp") : Math.abs(gap).toFixed(2) + " pp";
      const scores = "Accuracy is <b>" + pct(res.accuracy, 2) + "</b> and macro-F1 <b>" + pct(res.macroF1, 2) + "</b>";
      let meaning;
      if (res.total === 0) meaning = "There are no images, so both scores are 0.";
      else if (S.built < K) meaning = "Summing class by class: " + S.built + " of 3 classes added so far. Accuracy gives each class a share equal to its number of images; macro-F1 gives each class one third.";
      else if (Math.abs(gap) < 1) meaning = "The two scores almost agree: " + scores + ", " + gapTxt + " apart. On this matrix, counting images or counting classes gives about the same picture.";
      else if (gap > 0) meaning = "Accuracy flatters this model: " + scores + ", " + gapTxt + " apart. A class that is small or handled badly drags macro-F1 down, because it keeps one third of the vote whatever its size.";
      else meaning = "Macro-F1 is above accuracy: " + scores + ", " + gapTxt + " apart. Counting every class equally helps here, because the classes the model handles best count for more than their share of images.";
      setNotice(root, meaning + (res.total > 0 ? " Class " + n + " has " + c.support + " of the " + res.total + " images, so its column is " + pct(wAcc, 1) + " wide for accuracy and always " + pct(1 / K, 1) + " for macro-F1." : ""));
    }

    function syncControls() {
      const csv = S.mat.flat().join(",");
      presetBtns.forEach(btn => {
        const on = btn.dataset.cmPreset === csv;
        btn.classList.toggle("active", on);
        btn.setAttribute("aria-pressed", String(on));
      });
      playBtn.disabled = reduceMQ.matches;
      playBtn.textContent = S.playing ? "Pause" : "Play";
      playBtn.setAttribute("aria-pressed", String(S.playing));
    }

    function render() {
      const res = cmMetrics(S.mat);
      renderTable(res); renderSvg(res); renderText(res); syncControls();
    }
    function renderPlot() { renderSvg(cmMetrics(S.mat)); }

    function stop() {
      clearTimeout(timer); cancelAnimationFrame(raf);
      timer = 0; raf = 0;
      S.playing = false; S.grow = 1;
    }
    // Redraws replace the SVG nodes, so focus moves to the newly selected column in the same strip
    function select(i) {
      const focused = svg.contains(document.activeElement) ? document.activeElement.getAttribute("data-strip") : null;
      S.sel = Math.min(K - 1, Math.max(0, i));
      render();
      if (focused) { const hit = svg.querySelector('.cm-colhit.cm-sel[data-strip="' + focused + '"]'); if (hit) hit.focus(); }
    }
    // Prev/Next add or remove one class column from both sums; the newest class is traced
    function stepBuild(dir) {
      stop();
      // From the full sum, Next starts again at class a
      S.built = dir > 0 && S.built >= K ? 1 : Math.min(K, Math.max(1, S.built + dir));
      S.sel = S.built - 1;
      render();
    }
    function grow(onDone) {
      const t0 = performance.now(), dur = 700;
      const tick = t => {
        if (!S.playing) return;
        S.grow = Math.max(0, Math.min(1, (t - t0) / dur));   // the first frame's timestamp can precede t0
        renderPlot();
        if (S.grow < 1) raf = requestAnimationFrame(tick);
        else { raf = 0; onDone(); }
      };
      raf = requestAnimationFrame(tick);
    }
    function play() {
      if (reduceMQ.matches) return;
      S.playing = true; S.built = 1; S.sel = 0; S.grow = 0;
      render();
      const next = () => {
        if (!S.playing) return;
        if (S.built >= K) { S.playing = false; S.grow = 1; render(); return; }
        timer = setTimeout(() => {
          if (!S.playing) return;
          S.built += 1; S.sel = S.built - 1; S.grow = 0;
          render();
          grow(next);
        }, 900);
      };
      grow(next);
    }
    function setMatrix(csv) { stop(); writeInputs(csv); S.built = K; render(); }

    inputs.forEach(inp => inp.addEventListener("input", () => { stop(); readInputs(); S.built = K; render(); }));
    presetBtns.forEach(btn => btn.addEventListener("click", () => setMatrix(btn.dataset.cmPreset)));
    root.querySelectorAll("[data-cm-step]").forEach(btn => btn.addEventListener("click", () => stepBuild(Number(btn.dataset.cmStep))));
    playBtn.addEventListener("click", () => { if (S.playing) { stop(); render(); } else play(); });
    if (resetBtn) resetBtn.addEventListener("click", () => { S.sel = 2; setMatrix(BASE); });
    host.addEventListener("keydown", ev => {
      if (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return;
      ev.preventDefault();
      stop();
      select(S.sel + (ev.key === "ArrowRight" ? 1 : -1));
    });
    reduceMQ.addEventListener("change", () => { if (reduceMQ.matches) { stop(); render(); } else syncControls(); });
    if (typeof ResizeObserver === "function") new ResizeObserver(() => renderPlot()).observe(host);

    readInputs();
    render();
  }

  // Concept Widget 6: Hash Avalanche Explorer (sha256-hashing.html).
  // When the reader changes one input character, about half of the 256 output bits flip because every
  // output bit of SHA-256 depends on every input bit through 64 mixing rounds; sweeping 200 neighbouring
  // split indices piles the flip counts up along Binomial(256, 0.5) (mean 128, SD 8). One state object (S)
  // drives the bit grid, the distribution plot, the step line, and the readout.
  function initHashAvalanche(root) {
    const ns = "http://www.w3.org/2000/svg";
    const inA = root.querySelector('[data-av="a"]');
    const inB = root.querySelector('[data-av="b"]');
    const host = root.querySelector(".av-plot");
    const svg = root.querySelector("svg.av-svg");
    const stepOut = root.querySelector(".av-step");
    const readout = root.querySelector(".widget-readout");
    const resetBtn = root.querySelector(".btn-reset");
    const playBtn = root.querySelector("[data-av-play]");
    const presetBtns = Array.from(root.querySelectorAll("[data-av-preset]"));
    const BASE = { a: "3007:0", b: "3007:1" }, PAIRS = 200, K_LO = 96, K_HI = 160;
    const reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
    const S = { a: BASE.a, b: BASE.b, n: 0, playing: false };
    let raf = 0, pending = false, sweep = null;

    const bitsOf = hex => {
      const out = new Uint8Array(256);
      for (let i = 0; i < 64; i++) {
        const v = parseInt(hex[i], 16);
        for (let j = 0; j < 4; j++) out[i * 4 + j] = (v >> (3 - j)) & 1;
      }
      return out;
    };
    const flipsOf = (ha, hb) => {
      const x = bitsOf(ha), y = bitsOf(hb);
      let k = 0;
      for (let i = 0; i < 256; i++) k += x[i] ^ y[i];
      return k;
    };
    // Exact Binomial(256, 0.5) probability of k flipped bits
    const pmf = k => Math.exp(logFact(256) - logFact(k) - logFact(256 - k) - 256 * Math.LN2);
    const pairOf = i => ["3007:" + i, "3007:" + (i + 1)];
    // Flip counts for the 200 neighbouring split-index pairs ("3007:i", "3007:i+1"), computed once
    function sweepFlips() {
      if (sweep) return sweep;
      const hexes = [];
      for (let i = 0; i <= PAIRS; i++) hexes.push(sha256FallbackHex("3007:" + i));
      sweep = [];
      for (let i = 0; i < PAIRS; i++) sweep.push(flipsOf(hexes[i], hexes[i + 1]));
      return sweep;
    }
    function current() {
      const ha = sha256FallbackHex(S.a), hb = sha256FallbackHex(S.b);
      return { ha, hb, bitsA: bitsOf(ha), bitsB: bitsOf(hb), k: flipsOf(ha, hb) };
    }
    function sweepStats() {
      if (!S.n) return null;
      const f = sweepFlips().slice(0, S.n);
      const mean = f.reduce((s, v) => s + v, 0) / f.length;
      const sd = f.length > 1 ? Math.sqrt(f.reduce((s, v) => s + (v - mean) ** 2, 0) / (f.length - 1)) : NaN;
      return { f, mean, sd };
    }

    function el(tag, attrs, parent, text) {
      const node = document.createElementNS(ns, tag);
      Object.keys(attrs || {}).forEach(a => node.setAttribute(a, attrs[a]));
      if (text !== undefined) node.textContent = text;
      if (parent) parent.appendChild(node);
      return node;
    }

    function renderSvg(c, sw) {
      const W = Math.max(300, Math.floor(host.clientWidth));
      const wide = W >= 640;
      // Phones: the sort-key label moves above the grid and the cells shrink so the hex column fits
      const narrow = W < 420;
      const gx = narrow ? 22 : 92, gy = narrow ? 50 : 40;
      const P = narrow ? Math.min(16, Math.floor((W - gx - 46) / 16)) : 16;
      const px0 = wide ? 440 : 40, px1 = W - 16;
      const py0 = wide ? 52 : gy + 16 * P + 66, py1 = wide ? 250 : py0 + 140;
      const H = wide ? 336 : py1 + 44;
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      svg.setAttribute("width", W);
      svg.setAttribute("height", H);
      svg.textContent = "";

      // Bit grid: 16 rows of 16 bits; each row is 2 bytes, written as 4 hex digits of B's digest
      el("text", { x: 8, y: 18, class: "av-title" }, svg, "256 output bits of A vs B (16 per row)");
      for (let i = 0; i < 256; i++) {
        const r = Math.floor(i / 16), q = i % 16;
        el("rect", { x: gx + q * P, y: gy + r * P, width: P - 2, height: P - 2, rx: 2, class: c.bitsA[i] !== c.bitsB[i] ? "av-flip" : "av-same" }, svg);
      }
      for (let r = 0; r < 16; r++) {
        const t = el("text", { x: gx + 16 * P + 6, y: gy + r * P + 11, class: "av-hex" }, svg);
        for (let j = 0; j < 4; j++) {
          const h = r * 4 + j;
          el("tspan", { class: c.ha[h] !== c.hb[h] ? "av-hex-diff" : "" }, t, c.hb[h]);
        }
      }
      el("path", { d: "M" + (gx - 6) + "," + gy + " h-5 v" + (4 * P - 2) + " h5", class: "av-key" }, svg);
      if (narrow) {
        el("text", { x: gx - 11, y: gy - 10, class: "av-key-lab" }, svg, "first 8 bytes (4 rows) = sort key");
      } else {
        el("text", { x: gx - 14, y: gy + 22, "text-anchor": "end", class: "av-key-lab" }, svg, "first 8");
        el("text", { x: gx - 14, y: gy + 36, "text-anchor": "end", class: "av-key-lab" }, svg, "bytes:");
        el("text", { x: gx - 14, y: gy + 50, "text-anchor": "end", class: "av-key-lab" }, svg, "sort key");
        el("text", { x: gx - 14, y: gy + 8 * P + 4, "text-anchor": "end" }, svg, "row = 2 bytes");
      }
      el("text", { x: gx + 8 * P, y: gy + 16 * P + 16, "text-anchor": "middle", class: "av-count" }, svg, c.k + " of 256 bits flipped");

      // Distribution of flipped bits: exact Binomial(256, 0.5) and the sweep histogram
      const xs = k => px0 + (k - K_LO + 0.5) / (K_HI - K_LO + 1) * (px1 - px0);
      const bw = (px1 - px0) / (K_HI - K_LO + 1);
      const pmax = pmf(128);
      let hmax = pmax;
      const counts = new Map();
      if (sw) {
        sw.f.forEach(k => counts.set(k, (counts.get(k) || 0) + 1));
        counts.forEach(v => { hmax = Math.max(hmax, v / sw.f.length); });
      }
      const ys = v => py1 - v / (hmax * 1.1) * (py1 - py0);
      el("text", { x: px0 - (wide ? 0 : 32), y: py0 - 30, class: "av-title" }, svg, "Flipped bits per pair: Binomial(256, 0.5)");
      el("rect", { x: xs(120) - bw / 2, y: py0 - 8, width: xs(136) - xs(120) + bw, height: py1 - py0 + 8, class: "av-band" }, svg);
      el("text", { x: xs(128), y: py0 - 12, "text-anchor": "middle", class: "av-band-lab" }, svg, "128 ± 8");
      counts.forEach((v, k) => {
        if (k < K_LO || k > K_HI) return;
        el("rect", { x: xs(k) - bw / 2 + 0.5, y: ys(v / sw.f.length), width: Math.max(1, bw - 1), height: py1 - ys(v / sw.f.length), class: "av-bar" }, svg);
      });
      const pts = [];
      for (let k = K_LO; k <= K_HI; k++) pts.push(xs(k).toFixed(1) + "," + ys(pmf(k)).toFixed(1));
      el("polyline", { points: pts.join(" "), class: "av-curve" }, svg);
      el("line", { x1: px0, x2: px1, y1: py1, y2: py1, class: "av-axis" }, svg);
      (px1 - px0 >= 300 ? [104, 112, 120, 128, 136, 144, 152] : [112, 128, 144]).forEach(k => {
        el("line", { x1: xs(k), x2: xs(k), y1: py1, y2: py1 + 4, class: "av-axis" }, svg);
        el("text", { x: xs(k), y: py1 + 16, "text-anchor": "middle" }, svg, String(k));
      });
      el("text", { x: px1, y: py1 + 32, "text-anchor": "end" }, svg, "bits flipped out of 256");
      // The current pair; counts outside the window are pinned to its edge with an arrow
      const kx = xs(Math.min(K_HI, Math.max(K_LO, c.k)));
      el("line", { x1: kx, x2: kx, y1: py0, y2: py1, class: "av-now" }, svg);
      const off = c.k < K_LO ? "◀ " : "", offR = c.k > K_HI ? " ▶" : "";
      const right = kx + 90 <= px1;
      el("text", { x: right ? kx + 5 : kx - 5, y: py0 + 12, "text-anchor": right ? "start" : "end", class: "av-now-lab" }, svg, off + "A vs B: " + c.k + offR);
      if (sw) el("text", { x: px1, y: py0 + 30, "text-anchor": "end", class: "av-sweep-lab" }, svg, sw.f.length + (sw.f.length === 1 ? " pair swept" : " pairs swept"));
    }

    function hexDiff(h, other) {
      let out = "";
      for (let i = 0; i < 64; i++) out += h[i] !== other[i] ? "<b class='av-d'>" + h[i] + "</b>" : h[i];
      return out;
    }
    function renderText(c, sw) {
      if (inA.value !== S.a) inA.value = S.a;
      if (inB.value !== S.b) inB.value = S.b;
      presetBtns.forEach(btn => {
        const [a, b] = btn.dataset.avPreset.split("|");
        const on = a === S.a && b === S.b;
        btn.classList.toggle("active", on);
        btn.setAttribute("aria-pressed", String(on));
      });
      playBtn.disabled = reduceMQ.matches;
      playBtn.textContent = S.playing ? "Pause" : "Play";
      playBtn.setAttribute("aria-pressed", String(S.playing));
      if (sw) {
        const [pa, pb] = pairOf(S.n - 1);
        stepOut.innerHTML = "Pair <b>" + S.n + "</b> of " + PAIRS + ": <code>" + pa + "</code> vs <code>" + pb + "</code> → <b>" + sw.f[S.n - 1] +
          "</b> bits flipped. So far: mean <b>" + sw.mean.toFixed(1) + "</b>" + (S.n > 1 ? ", SD <b>" + sw.sd.toFixed(1) + "</b>" : "") +
          " (Binomial(256, 0.5): mean 128, SD 8).";
      } else {
        stepOut.textContent = "Press Play or Next to compare neighbouring pairs such as 3007:5 and 3007:6; Play fills the two input boxes with each pair in turn.";
      }
      const keyA = c.ha.slice(0, 16), keyB = c.hb.slice(0, 16);
      const order = keyA === keyB ? "equal sort keys" : (keyA < keyB ? "A sorts before B, so A's image would come first in the project's order" : "B sorts before A, so B's image would come first in the project's order");
      readout.innerHTML =
        "<div><b>A</b> <code class='av-digest'>" + hexDiff(c.ha, c.hb) + "</code></div>" +
        "<div><b>B</b> <code class='av-digest'>" + hexDiff(c.hb, c.ha) + "</code></div>" +
        "<div style='margin-top:6px'><span class='tag tag-noise'>Bits flipped: " + c.k + " / 256 (" + (c.k / 256 * 100).toFixed(1) + "%)</span> " +
        "that is " + Math.abs((c.k - 128) / 8).toFixed(2) + " typical spreads (SD, 8 bits) " + ((c.k - 128) / 8 >= 0 ? "above" : "below") + " the expected 128. " +
        "Sort keys (first 8 bytes): <code>" + keyA + "</code> vs <code>" + keyB + "</code>, " + order + ".</div>";
      const esc = s => s.replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
      const inSweep = S.n > 0 && (() => { const [pa, pb] = pairOf(S.n - 1); return pa === S.a && pb === S.b; })();
      const half = Math.abs(c.k - 128) <= 24 ? ": about half, as if the two fingerprints had nothing to do with each other (128 expected)." : " (128 expected for unrelated outputs).";
      setNotice(root, inSweep && sw
        ? "Pair <b>" + S.n + "</b> of " + PAIRS + ": <b>" + c.k + " of 256</b> bits differ. After " + S.n + " neighbouring pairs the counts average <b>" + sw.mean.toFixed(1) + "</b>" + (S.n > 1 ? " with spread (SD) " + sw.sd.toFixed(1) : "") + ", as 256 fair coin flips would give (128, spread 8)."
        : S.a === S.b
          ? "The two inputs are identical, so <b>" + c.k + " of 256</b> bits differ: the same text always gives the same fingerprint."
          : S.b === ""
            ? "Input B is empty; the fingerprint of empty text differs from A's in <b>" + c.k + " of 256</b> bits" + half
            : "Inputs <code>" + esc(S.a) + "</code> and <code>" + esc(S.b) + "</code> differ in <b>" + c.k + " of 256</b> output bits (" + (c.k / 256 * 100).toFixed(1) + "%)" + half);
    }

    function renderAll() {
      const c = current(), sw = sweepStats();
      renderSvg(c, sw);
      renderText(c, sw);
    }
    function schedule() {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => { pending = false; renderAll(); });
    }
    function stopPlay() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      S.playing = false;
    }
    function goTo(n) {
      S.n = Math.min(PAIRS, Math.max(0, n));
      if (S.n > 0) [S.a, S.b] = pairOf(S.n - 1);
    }
    function startPlay() {
      if (reduceMQ.matches) return;
      if (S.n >= PAIRS) goTo(0);
      S.playing = true;
      const n0 = S.n, t0 = performance.now(), msPerPair = 30;
      const tick = t => {
        if (!S.playing) return;
        goTo(n0 + 1 + Math.floor((t - t0) / msPerPair));
        if (S.n >= PAIRS) { S.playing = false; raf = 0; }
        else raf = requestAnimationFrame(tick);
        renderAll();
      };
      raf = requestAnimationFrame(tick);
      renderAll();
    }
    function step(dir) {
      stopPlay();
      goTo(S.n + dir);
      schedule();
    }

    [inA, inB].forEach(input => input.addEventListener("input", () => {
      stopPlay();
      S.a = inA.value;
      S.b = inB.value;
      schedule();
    }));
    presetBtns.forEach(btn => btn.addEventListener("click", () => {
      stopPlay();
      [S.a, S.b] = btn.dataset.avPreset.split("|");
      schedule();
    }));
    root.querySelectorAll("[data-av-step]").forEach(btn => btn.addEventListener("click", () => step(Number(btn.dataset.avStep))));
    playBtn.addEventListener("click", () => { if (S.playing) { stopPlay(); schedule(); } else startPlay(); });
    if (resetBtn) resetBtn.addEventListener("click", () => { stopPlay(); S.a = BASE.a; S.b = BASE.b; S.n = 0; schedule(); });
    host.addEventListener("keydown", ev => {
      if (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return;
      ev.preventDefault();
      step(ev.key === "ArrowRight" ? 1 : -1);
    });
    reduceMQ.addEventListener("change", () => { if (reduceMQ.matches) stopPlay(); schedule(); });
    if (typeof ResizeObserver === "function") new ResizeObserver(() => schedule()).observe(host);

    root.avState = S;
    renderAll();
  }

  // Concept Widget 7: Pareto Front Scatter (illustrative models)
  // a dominates m when a is no worse on every axis and strictly better on at least one,
  // so a dominator may sit on the edge of m's better region (equal accuracy or equal size).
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
    const ns = "http://www.w3.org/2000/svg";
    const host = root.querySelector(".pf-plot");
    const svg = root.querySelector("svg.pareto-svg");
    const check = root.querySelector(".pf-check");
    const readout = root.querySelector(".widget-readout");
    const resetBtn = root.querySelector(".btn-reset");
    const pSlider = root.querySelector('[data-pf="params"]');
    const aSlider = root.querySelector('[data-pf="acc"]');
    const pOut = root.querySelector('[data-pf-out="params"]');
    const aOut = root.querySelector('[data-pf-out="acc"]');
    const selOut = root.querySelector('[data-pf-out="sel"]');
    const playBtn = root.querySelector("[data-pf-play]");
    const presetBtns = Array.from(root.querySelectorAll("[data-pf-preset]"));
    const reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");

    // Same 8 illustrative models as the worked example; accuracy kept in integer tenths of a pp
    const BASE = [
      { name: "Tiny-12k", params: 12, acc: 845 }, { name: "Small-28k", params: 28, acc: 882 },
      { name: "Slim-45k", params: 45, acc: 896 }, { name: "Mid-85k", params: 85, acc: 902 },
      { name: "Heavy-220k", params: 220, acc: 904 }, { name: "Bloated-A", params: 95, acc: 880 },
      { name: "Bloated-B", params: 160, acc: 893 }, { name: "Slow-C", params: 60, acc: 872 }
    ];
    const PRESETS = {
      base: { sel: "Bloated-A", moves: {} },
      edge: { sel: "Bloated-B", moves: { "Bloated-B": [160, 902] } },
      copy: { sel: "Bloated-A", moves: { "Bloated-A": [85, 902] } }
    };
    const TIE = 5; // 0.5 pp tie rule, in tenths
    const X_MAX = 250, A_LO = 830, A_HI = 920;
    const S = { models: [], sel: "Bloated-A", preset: "base", scan: BASE.length, playing: false };
    let timer = 0;

    const accTxt = t => (t / 10).toFixed(1) + "%";
    const ppTxt = t => (t < 0 ? "−" : "+") + (Math.abs(t) / 10).toFixed(1) + " pp";
    function el(tag, attrs, parent, text) {
      const node = document.createElementNS(ns, tag);
      Object.keys(attrs || {}).forEach(a => node.setAttribute(a, attrs[a]));
      if (text !== undefined) node.textContent = text;
      if (parent) parent.appendChild(node);
      return node;
    }
    function applyPreset(key) {
      const p = PRESETS[key];
      S.models = BASE.map(m => {
        const mv = p.moves[m.name];
        return { name: m.name, params: mv ? mv[0] : m.params, acc: mv ? mv[1] : m.acc };
      });
      S.sel = p.sel; S.preset = key;
    }
    const evaluated = () => paretoNonDominated(S.models);
    // Scan order: smallest first; at equal size the more accurate model comes first
    const order = () => S.models.slice().sort((a, b) => a.params - b.params || b.acc - a.acc).map(m => m.name);

    // Labels avoid the dots, rings, earlier labels, the front staircase and the region edges
    // (hard), and prefer to stay off the gridlines (soft); widths are measured, not estimated.
    function placeLabels(items, bounds, hardSegs, softSegs) {
      const segBox = (s, pad) => ({ x0: Math.min(s[0], s[2]) - pad, x1: Math.max(s[0], s[2]) + pad, y0: Math.min(s[1], s[3]) - pad, y1: Math.max(s[1], s[3]) + pad });
      const boxes = items.map(it => ({ x0: it.cx - it.r, x1: it.cx + it.r, y0: it.cy - it.r, y1: it.cy + it.r }));
      const hard = hardSegs.map(s => segBox(s, 2)), soft = softSegs.map(s => segBox(s, 1));
      const hits = (b, list) => list.filter(q => b.x0 < q.x1 && b.x1 > q.x0 && b.y0 < q.y1 && b.y1 > q.y0).length;
      const probe = el("text", { x: 0, y: 0, class: "pf-lab" }, svg);
      items.forEach(it => {
        probe.setAttribute("class", "pf-lab" + (it.bold ? " pf-lab-sel" : ""));
        probe.textContent = it.text;
        const w = probe.getComputedTextLength() + 2, d = it.r + 2;
        const opts = [[d, 4, "start"], [-d, 4, "end"], [0, -d - 3, "middle"], [0, d + 10, "middle"],
          [d, -d, "start"], [-d, -d, "end"], [d, d + 9, "start"], [-d, d + 9, "end"],
          [0, d + 24, "middle"], [0, -d - 16, "middle"], [d + 6, d + 20, "start"], [-d - 6, d + 20, "end"],
          [d + 6, -d - 12, "start"], [-d - 6, -d - 12, "end"]];
        let best = null;
        for (const o of opts) {
          const x0 = o[2] === "start" ? it.cx + o[0] : o[2] === "end" ? it.cx + o[0] - w : it.cx - w / 2;
          const b = { x0, x1: x0 + w, y0: it.cy + o[1] - 9, y1: it.cy + o[1] + 2 };
          const inside = b.x0 >= bounds.x0 && b.x1 <= bounds.x1 && b.y0 >= bounds.y0 && b.y1 <= bounds.y1;
          const cost = (inside ? 0 : 1000) + 100 * (hits(b, boxes) + hits(b, hard)) + hits(b, soft);
          if (!best || cost < best.cost) best = { o, b, cost };
          if (cost === 0) break;
        }
        boxes.push(best.b);
        it.lx = it.cx + best.o[0]; it.ly = it.cy + best.o[1]; it.anchor = best.o[2];
      });
      probe.remove();
    }

    function renderSvg(M) {
      // Below 560 px the labels of the close models collide, so the plot scrolls sideways instead
      // (the same 560 px floor as the concept figures).
      const W = Math.max(560, Math.floor(host.clientWidth)), H = 300;
      const L = 44, R = W - 14, T = 16, B = 256;
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      svg.setAttribute("width", W);
      svg.setAttribute("height", H);
      svg.textContent = "";
      const xs = p => L + p / X_MAX * (R - L);
      const ys = a => B - (a - A_LO) / (A_HI - A_LO) * (B - T);
      const sel = M.find(m => m.name === S.sel);
      const seq = order(), visited = new Set(seq.slice(0, S.scan));
      const scanning = S.scan < M.length;

      // Tie band: within 0.5 pp of the selected model (a project choice, not part of dominance)
      el("rect", { x: L, y: ys(Math.min(A_HI, sel.acc + TIE)), width: R - L, height: ys(Math.max(A_LO, sel.acc - TIE)) - ys(Math.min(A_HI, sel.acc + TIE)), class: "pf-tie" }, svg);
      // Better region of the selected model: no more parameters AND no lower accuracy, edges included
      const rx = xs(sel.params), ry = ys(sel.acc);
      el("rect", { x: L, y: T, width: rx - L, height: ry - T, class: sel.onFront ? "pf-region pf-region-empty" : "pf-region pf-region-hit" }, svg);

      const gridSegs = [];
      for (let a = 840; a <= A_HI; a += 20) {
        el("line", { x1: L, x2: R, y1: ys(a), y2: ys(a), class: "pf-grid" }, svg);
        gridSegs.push([L, ys(a), R, ys(a)]);
        el("text", { x: L - 6, y: ys(a) + 4, "text-anchor": "end" }, svg, a / 10 + "%");
      }
      for (let p = 0; p <= X_MAX; p += 50) {
        el("line", { x1: xs(p), x2: xs(p), y1: B, y2: B + 4, class: "pf-axis" }, svg);
        el("text", { x: xs(p), y: B + 16, "text-anchor": "middle" }, svg, p + "k");
      }
      el("line", { x1: L, x2: R, y1: B, y2: B, class: "pf-axis" }, svg);
      el("line", { x1: L, x2: L, y1: T, y2: B, class: "pf-axis" }, svg);
      el("text", { x: R, y: B + 34, "text-anchor": "end", class: "pf-axlab" }, svg, "trainable parameters → fewer is better (left)");
      // y-axis title with a drawn arrow above it (a rotated "↑" glyph renders as a sideways fragment)
      const yc = (T + B) / 2;
      const ylab = el("text", { x: 11, y: yc, "text-anchor": "middle", transform: "rotate(-90 11 " + yc + ")", class: "pf-axlab" }, svg, "val accuracy");
      const ay0 = yc - ylab.getComputedTextLength() / 2 - 5, ay1 = ay0 - 14;
      el("line", { x1: 7, x2: 7, y1: ay0, y2: ay1 + 4, class: "pf-axarrow" }, svg);
      el("path", { d: "M7," + ay1 + " L3.5," + (ay1 + 6) + " L10.5," + (ay1 + 6) + " Z", class: "pf-axhead" }, svg);
      // Region edges count as "no worse", so they are drawn solid
      el("polyline", { points: L + "," + ry + " " + rx + "," + ry + " " + rx + "," + T, class: "pf-edge" }, svg);
      const hardSegs = [[L, ry, rx, ry], [rx, ry, rx, T]];

      // Front staircase: the boundary of everything the front dominates
      const front = M.filter(m => m.onFront && (!scanning || visited.has(m.name))).sort((a, b) => a.params - b.params || b.acc - a.acc);
      if (front.length) {
        const pts = [];
        let best = -1;
        front.forEach(m => {
          if (m.acc <= best) return;
          if (pts.length) pts.push([xs(m.params), ys(best)]);
          pts.push([xs(m.params), ys(m.acc)]);
          best = m.acc;
        });
        pts.push([R, ys(best)]);
        for (let i = 1; i < pts.length; i++) hardSegs.push([pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]]);
        el("polyline", { points: pts.map(p => p.join(",")).join(" "), class: "pf-front" }, svg);
      }

      const items = M.map(m => ({ m, cx: xs(m.params), cy: ys(m.acc), text: m.name, bold: m.name === S.sel,
        r: sel.dominatedBy.includes(m.name) ? 11.5 : m.name === S.sel ? 8.5 : 7 }));
      const selItem = items.find(it => it.m.name === S.sel);
      placeLabels([selItem].concat(items.filter(it => it !== selItem)), { x0: L + 2, x1: R, y0: T - 4, y1: B - 2 }, hardSegs, gridSegs);
      items.forEach(it => {
        const m = it.m, isSel = m.name === S.sel, isDom = sel.dominatedBy.includes(m.name);
        const seen = !scanning || visited.has(m.name);
        const g = el("g", { class: "pf-pt", tabindex: 0, role: "button", "data-name": m.name,
          "aria-label": m.name + ": " + m.params + "k parameters, " + accTxt(m.acc) + ", " + (m.onFront ? "on the front" : "dominated") }, svg);
        el("circle", { cx: it.cx, cy: it.cy, r: 13, class: "pf-hit" }, g);
        if (isDom) el("circle", { cx: it.cx, cy: it.cy, r: 10, class: "pf-domring" }, g);
        el("circle", { cx: it.cx, cy: it.cy, r: isSel ? 7 : 5.5,
          class: "pf-dot " + (!seen ? "pf-unseen" : m.onFront ? "pf-on" : "pf-off") + (isSel ? " pf-sel" : "") }, g);
        el("text", { x: it.lx, y: it.ly, "text-anchor": it.anchor, class: "pf-lab" + (isSel ? " pf-lab-sel" : "") + (seen ? "" : " pf-lab-off") }, g, m.name);
        g.addEventListener("click", () => select(m.name));
        g.addEventListener("keydown", ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); select(m.name); } });
      });
    }

    function renderText(M) {
      const sel = M.find(m => m.name === S.sel);
      selOut.textContent = sel.name;
      pOut.textContent = sel.params + "k";
      aOut.textContent = accTxt(sel.acc);
      pSlider.value = String(sel.params);
      aSlider.value = String(sel.acc);
      const why = M.filter(o => sel.dominatedBy.includes(o.name)).map(o => {
        const dp = sel.params - o.params, da = o.acc - sel.acc;
        const how = dp > 0 && da > 0 ? "better on both axes" : "equal on one axis and better on the other, on the edge of the shaded region";
        return "<b>" + o.name + "</b> (" + (dp > 0 ? dp + "k fewer parameters" : "equal parameters") + ", " + (da > 0 ? ppTxt(da) : "equal accuracy") + ": " + how + ")";
      });
      const twins = M.filter(o => o.name !== sel.name && o.params === sel.params && o.acc === sel.acc).map(o => o.name);
      const ties = M.filter(o => o.name !== sel.name && o.onFront && sel.onFront && Math.abs(o.acc - sel.acc) < TIE && o.params < sel.params)
        .map(o => "<b>" + o.name + "</b> (" + ppTxt(o.acc - sel.acc) + ", " + o.params + "k)");
      readout.innerHTML =
        "<b>Selected (illustrative):</b> <code>" + sel.name + "</code>, <code>" + sel.params + "k</code> parameters, <code>" + accTxt(sel.acc) + "</code> validation accuracy. " +
        (sel.onFront ? "<span class='tag tag-train'>On the Pareto front</span>" : "<span class='tag tag-test'>Dominated</span>") +
        " A model is dominated when another one is no worse on both axes and strictly better on at least one.";
      const head = "<b>" + sel.name + "</b> (" + sel.params + "k, " + accTxt(sel.acc) + ") ";
      setNotice(root, sel.onFront
        ? head + "is <b>on the Pareto front</b>: no other model is at least as good on both axes and better on one, so it is a fair candidate." +
          (twins.length ? " " + twins.join(", ") + " is an identical copy: equal on both axes, so neither dominates the other and both stay on the front." : "") +
          (ties.length ? " But " + ties.join(", ") + (ties.length > 1 ? " are" : " is") + " less than 0.5 pp away in accuracy and smaller, so the project's tie rule would pick " + (ties.length > 1 ? "them" : "it") + " instead." : "")
        : head + "is <b>dominated</b>, so it is never worth choosing: " + why.join("; ") + ".");
    }

    function renderCheck(M) {
      const seq = order();
      if (!S.scanOn && !S.playing) {
        check.innerHTML = "Scan from the smallest model: press <i>Play</i> or <i>Next</i>. A model joins the front unless an earlier (no larger) model is at least as accurate.";
        return;
      }
      const cur = M.find(m => m.name === seq[S.scan - 1]);
      const earlier = seq.slice(0, S.scan - 1).map(n => M.find(m => m.name === n));
      const best = earlier.reduce((b, m) => (b === null || m.acc > b.acc ? m : b), null);
      check.innerHTML = "<b>Step " + S.scan + " of " + M.length + ":</b> " + cur.name + " (" + cur.params + "k, " + accTxt(cur.acc) + "). " +
        (best ? "Best accuracy among earlier, no larger models: " + best.name + " at " + accTxt(best.acc) + ". " : "No earlier model. ") +
        (cur.onFront ? "<b class='pf-in'>Joins the front.</b>" : "<b class='pf-out'>Dominated by " + cur.dominatedBy.join(", ") + ".</b>");
    }

    function syncControls() {
      presetBtns.forEach(btn => {
        const on = btn.dataset.pfPreset === S.preset;
        btn.classList.toggle("active", on);
        btn.setAttribute("aria-pressed", String(on));
      });
      playBtn.disabled = reduceMQ.matches;
      playBtn.textContent = S.playing ? "Pause" : "Play";
      playBtn.setAttribute("aria-pressed", String(S.playing));
    }

    function render() {
      const M = evaluated();
      const focused = svg.contains(document.activeElement) ? document.activeElement.getAttribute("data-name") : null;
      renderSvg(M); renderText(M); renderCheck(M); syncControls();
      if (focused) { const g = svg.querySelector('.pf-pt[data-name="' + focused + '"]'); if (g) g.focus(); }
    }
    function stop() { clearTimeout(timer); timer = 0; S.playing = false; }
    function select(name) { S.sel = name; render(); }
    function moveSel(params, acc) {
      stop();
      const m = S.models.find(x => x.name === S.sel);
      m.params = Math.min(240, Math.max(5, Math.round(params)));
      m.acc = Math.min(A_HI, Math.max(A_LO, Math.round(acc)));
      S.preset = null; S.scan = S.models.length; S.scanOn = false;
      render();
    }
    function stepScan(dir) {
      stop();
      const n = S.models.length;
      S.scan = Math.min(n, Math.max(1, (S.scan >= n && dir > 0 ? 0 : S.scan) + dir));
      S.scanOn = true;
      S.sel = order()[S.scan - 1];
      render();
    }
    function play() {
      if (reduceMQ.matches) return;
      S.playing = true; S.scanOn = true; S.scan = 1; S.sel = order()[0];
      render();
      const tick = () => {
        if (!S.playing) return;
        if (S.scan >= S.models.length) { S.playing = false; render(); return; }
        S.scan += 1; S.sel = order()[S.scan - 1];
        render();
        timer = setTimeout(tick, 1100);
      };
      timer = setTimeout(tick, 1100);
    }

    presetBtns.forEach(btn => btn.addEventListener("click", () => { stop(); applyPreset(btn.dataset.pfPreset); S.scan = S.models.length; S.scanOn = false; render(); }));
    pSlider.addEventListener("input", () => moveSel(parseInt(pSlider.value, 10), S.models.find(x => x.name === S.sel).acc));
    aSlider.addEventListener("input", () => moveSel(S.models.find(x => x.name === S.sel).params, parseInt(aSlider.value, 10)));
    root.querySelectorAll("[data-pf-step]").forEach(btn => btn.addEventListener("click", () => stepScan(Number(btn.dataset.pfStep))));
    playBtn.addEventListener("click", () => { if (S.playing) { stop(); render(); } else play(); });
    if (resetBtn) resetBtn.addEventListener("click", () => { stop(); applyPreset("base"); S.scan = S.models.length; S.scanOn = false; render(); });
    host.addEventListener("keydown", ev => {
      const k = ev.key, m = S.models.find(x => x.name === S.sel);
      const big = ev.shiftKey ? 10 : 1;
      if (k === "ArrowLeft" || k === "ArrowRight") { ev.preventDefault(); moveSel(m.params + (k === "ArrowRight" ? big : -big), m.acc); }
      else if (k === "ArrowUp" || k === "ArrowDown") { ev.preventDefault(); moveSel(m.params, m.acc + (k === "ArrowUp" ? 1 : -1)); }
    });
    reduceMQ.addEventListener("change", () => { if (reduceMQ.matches) { stop(); render(); } else syncControls(); });
    if (typeof ResizeObserver === "function") new ResizeObserver(() => renderSvg(evaluated())).observe(host);

    applyPreset("base");
    render();
  }

  /* =====================================================================
     16b. NEURAL-NETWORK CONCEPT WIDGETS (concepts batch 2)
     One shared shell (nnShell) wires the controls of every [data-widget="nn-*"] card:
     sliders and selects [data-nn="key"], toggles [data-nn-set="key:value"], presets
     [data-nn-preset], Prev / Play / Next [data-nn-step] [data-nn-play], Reset, and the
     arrow keys on the plot. Each widget supplies its state, presets, the number of
     animation frames, and one render(S) that draws the SVG and returns the readout.
     ===================================================================== */
  const NN_NS = "http://www.w3.org/2000/svg";
  const NN_CLASSES = ["a", "b", "c", "d", "e", "f", "g", "h", "k"];
  function nnEl(tag, attrs, parent, text) {
    const node = document.createElementNS(NN_NS, tag);
    Object.keys(attrs || {}).forEach(k => node.setAttribute(k, attrs[k]));
    if (text !== undefined) node.textContent = text;
    if (parent) parent.appendChild(node);
    return node;
  }
  // Fixed decimals with a true minus sign; "−0.0" is shown as "0.0"
  function nnNum(x, d) {
    const s = Math.abs(x).toFixed(d);
    return (x < 0 && Number(s) !== 0 ? "\u2212" : "") + s;
  }
  const nnInt = n => Math.round(n).toLocaleString("en-US");
  function nnTicks(lo, hi, n) {
    const raw = (hi - lo) / n, mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map(f => f * mag).find(s => s >= raw);
    const out = [];
    for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(Number(v.toFixed(10)));
    return out;
  }
  // mulberry32 PRNG and Box-Muller normals: the same streams as the Python figures and checks
  function nnRng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function nnGauss(r) {
    const u = Math.max(r(), 1e-12), v = r();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  function nnSoftmax(z) {
    const mx = Math.max(...z), e = z.map(v => Math.exp(v - mx)), s = e.reduce((a, b) => a + b, 0);
    return e.map(v => v / s);
  }
  // Least squares by Householder QR (stable enough for the degree-11 Legendre fit)
  function nnLstsq(A, y) {
    const m = A.length, n = A[0].length, Q = A.map(row => row.slice()), b = y.slice();
    for (let k = 0; k < n; k++) {
      let norm = 0;
      for (let i = k; i < m; i++) norm += Q[i][k] * Q[i][k];
      norm = Math.sqrt(norm);
      if (norm === 0) continue;
      const alpha = Q[k][k] > 0 ? -norm : norm, v = new Array(m).fill(0);
      for (let i = k; i < m; i++) v[i] = Q[i][k];
      v[k] -= alpha;
      let vv = 0;
      for (let i = k; i < m; i++) vv += v[i] * v[i];
      if (vv === 0) continue;
      for (let j = k; j < n; j++) {
        let s = 0;
        for (let i = k; i < m; i++) s += v[i] * Q[i][j];
        s = 2 * s / vv;
        for (let i = k; i < m; i++) Q[i][j] -= s * v[i];
      }
      let s = 0;
      for (let i = k; i < m; i++) s += v[i] * b[i];
      s = 2 * s / vv;
      for (let i = k; i < m; i++) b[i] -= s * v[i];
    }
    const c = new Array(n).fill(0);
    for (let k = n - 1; k >= 0; k--) {
      let s = b[k];
      for (let j = k + 1; j < n; j++) s -= Q[k][j] * c[j];
      c[k] = s / Q[k][k];
    }
    return c;
  }
  function nnLegendre(x, d) {
    const P = [1];
    if (d >= 1) P.push(x);
    for (let k = 2; k <= d; k++) P.push(((2 * k - 1) * x * P[k - 1] - (k - 1) * P[k - 2]) / k);
    return P;
  }
  // Keras 3 EarlyStopping rule: strict improvement resets wait; stop once wait >= patience (epoch > 0)
  function nnEarlyStopRun(vals, mode, patience) {
    let best = null, bestEp = 0, wait = 0, stopped = null;
    const waits = [];
    for (let ep = 0; ep < vals.length; ep++) {
      wait += 1;
      const v = vals[ep];
      if (best === null || (mode === "max" ? v > best : v < best)) {
        best = v; bestEp = ep; wait = 0; waits.push(0);
        continue;
      }
      waits.push(wait);
      if (wait >= patience && ep > 0) { stopped = ep; break; }
    }
    return { best: bestEp + 1, stop: stopped === null ? vals.length : stopped + 1, waits };
  }
  // Example curves of the early-stopping page (illustrative formulas, epochs 1..100)
  function nnEsCurves(e) {
    return {
      ta: 0.111 + 0.80 * (1 - Math.exp(-e / 5)) + 0.089 * (1 - Math.exp(-Math.max(0, e - 12) / 18)),
      va: 0.111 + 0.74 * (1 - Math.exp(-e / 5)) - 0.0007 * Math.max(0, e - 24) + 0.006 * Math.sin(1.3 * e) + 0.004 * Math.sin(0.47 * e + 1),
      vl: 2.197 * Math.exp(-e / 3.5) + 0.43 + 0.0004 * Math.pow(Math.max(0, e - 9), 2) + 0.006 * Math.sin(1.1 * e + 0.5)
    };
  }
  // Label smoothing for K classes: targets, best logit gap ln(1 + K(1 - eps)/eps), loss floor H(q)
  function nnSmoothing(eps, K) {
    const qt = 1 - eps + eps / K, qo = eps / K;
    const gap = eps > 0 ? Math.log(1 + K * (1 - eps) / eps) : Infinity;
    const floor = -(qt * Math.log(qt) + (qo > 0 ? (K - 1) * qo * Math.log(qo) : 0));
    return { qt, qo, gap, floor };
  }

  function nnShell(root, cfg) {
    const svg = root.querySelector("svg.nn-svg");
    const plot = root.querySelector(".nn-plot");
    const readout = root.querySelector(".widget-readout");
    const stepOut = root.querySelector(".nn-step");
    const playBtn = root.querySelector("[data-nn-play]");
    const reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
    const S = Object.assign({}, cfg.base, cfg.presets[cfg.basePreset] || {}, { frame: null, playing: false, preset: cfg.basePreset });
    let timer = 0;
    svg.setAttribute("viewBox", "0 0 " + cfg.W + " " + cfg.H);
    const frames = () => cfg.frames(S);
    function sync() {
      // While a frame is shown, a slider that the frames sweep (cfg.frameShow) shows the frame's value
      const shown = S.frame !== null && cfg.frameShow ? cfg.frameShow(S) : {};
      root.querySelectorAll("[data-nn]").forEach(inp => {
        const k = inp.dataset.nn, v = k in shown ? shown[k] : S[k];
        if (Number(inp.value) !== Number(v)) inp.value = v;
      });
      root.querySelectorAll("[data-nn-out]").forEach(o => {
        const k = o.dataset.nnOut, v = k in shown ? shown[k] : S[k];
        o.textContent = cfg.fmt[k] ? cfg.fmt[k](v, S) : String(v);
      });
      root.querySelectorAll("[data-nn-set]").forEach(b => {
        const kv = b.dataset.nnSet.split(":"), on = String(S[kv[0]]) === kv[1];
        b.classList.toggle("active", on);
        b.setAttribute("aria-pressed", String(on));
      });
      root.querySelectorAll("[data-nn-preset]").forEach(b => {
        const on = b.dataset.nnPreset === S.preset;
        b.classList.toggle("active", on);
        b.setAttribute("aria-pressed", String(on));
      });
      if (playBtn) {
        playBtn.disabled = reduceMQ.matches || frames() < 2;
        playBtn.textContent = S.playing ? "Pause" : "Play";
        playBtn.setAttribute("aria-pressed", String(S.playing));
      }
    }
    function render() {
      svg.textContent = "";
      const out = cfg.render(S, svg) || {};
      readout.innerHTML = out.readout || "";
      stepOut.innerHTML = out.step || "";
      // The first line of each nn readout is its one-sentence result: show it as "What to notice".
      setNotice(root, out.notice || (out.readout || "").split("<br>")[0]);
      sync();
    }
    function stop() { clearTimeout(timer); timer = 0; S.playing = false; }
    function setFrame(f) { S.frame = Math.max(0, Math.min(frames() - 1, f)); render(); }
    function stepBy(d) {
      stop();
      const n = frames();
      if (n < 1) return;
      // The resting picture is frame cfg.restFrame(S) (the last frame by default): Prev goes one back,
      // Next goes one on, and Next from the last frame starts again from the first
      if (S.frame === null) {
        const rest = cfg.restFrame ? cfg.restFrame(S) : n - 1;
        setFrame(d > 0 && rest >= n - 1 ? 0 : rest + d);
      } else setFrame(S.frame + d);
    }
    function play() {
      if (reduceMQ.matches || frames() < 2) return;
      S.playing = true;
      if (S.frame === null || S.frame >= frames() - 1) S.frame = 0;
      render();
      const tick = () => {
        if (!S.playing) return;
        if (S.frame >= frames() - 1) { S.playing = false; render(); return; }
        S.frame += 1;
        render();
        timer = setTimeout(tick, cfg.stepMs);
      };
      timer = setTimeout(tick, cfg.stepMs);
    }
    function change(patch) { stop(); Object.assign(S, patch); S.frame = null; render(); }
    // A slider may also switch a mode it only affects (cfg.onSlide), so every control has a visible effect
    root.querySelectorAll("[data-nn]").forEach(inp => inp.addEventListener("input", () => {
      const k = inp.dataset.nn;
      change(Object.assign({ [k]: Number(inp.value), preset: null }, cfg.onSlide && cfg.onSlide[k] ? cfg.onSlide[k] : {}));
    }));
    root.querySelectorAll("[data-nn-set]").forEach(b => b.addEventListener("click", () => {
      const kv = b.dataset.nnSet.split(":");
      change({ [kv[0]]: isNaN(Number(kv[1])) ? kv[1] : Number(kv[1]), preset: null });
    }));
    root.querySelectorAll("[data-nn-preset]").forEach(b => b.addEventListener("click", () => {
      const key = b.dataset.nnPreset;
      change(Object.assign({}, cfg.base, cfg.presets[key], { preset: key }));
    }));
    root.querySelectorAll("[data-nn-step]").forEach(b => b.addEventListener("click", () => stepBy(Number(b.dataset.nnStep))));
    if (playBtn) playBtn.addEventListener("click", () => { if (S.playing) { stop(); render(); } else play(); });
    const resetBtn = root.querySelector(".btn-reset");
    if (resetBtn) resetBtn.addEventListener("click", () => change(Object.assign({}, cfg.base, cfg.presets[cfg.basePreset] || {}, { preset: cfg.basePreset })));
    if (plot) plot.addEventListener("keydown", ev => {
      if (ev.key !== "ArrowRight" && ev.key !== "ArrowLeft") return;
      ev.preventDefault();
      stepBy(ev.key === "ArrowRight" ? 1 : -1);
    });
    reduceMQ.addEventListener("change", () => { if (reduceMQ.matches) stop(); render(); });
    render();
  }
  // Shared drawing helpers for the nn widgets
  function nnAxisY(svg, L, R, ticks, Y, fmt) {
    ticks.forEach(t => {
      nnEl("line", { x1: L, x2: R, y1: Y(t), y2: Y(t), class: "nn-grid" }, svg);
      nnEl("text", { x: L - 6, y: Y(t) + 4, "text-anchor": "end" }, svg, fmt(t));
    });
  }
  const nnPts = (xs, ys, X, Y) => xs.map((x, i) => X(x).toFixed(1) + "," + Y(ys[i]).toFixed(1)).join(" ");
  function nnClip(svg, id, x, y, w, h) {
    const cp = nnEl("clipPath", { id }, svg);
    nnEl("rect", { x, y, width: w, height: h }, cp);
    return nnEl("g", { "clip-path": "url(#" + id + ")" }, svg);
  }
  let nnUid = 0;

  // 1. ReLU kink builder (dense-layers-activations)
  function initNnRelu(root) {
    const U = [{ w: 1, b: 0.5, v: 1 }, { w: 1, b: -0.5, v: -2 }, { w: -1, b: -1.5, v: 1.5 },
      { w: 1, b: -1.5, v: 2 }, { w: -1, b: 0, v: -0.8 }, { w: 1, b: -2.5, v: -1.5 }];
    const L = 56, R = 584, T = 20, B = 258, X0 = -3, X1 = 3;
    const xs = Array.from({ length: 241 }, (_, i) => X0 + (X1 - X0) * i / 240);
    nnShell(root, {
      W: 600, H: 300, stepMs: 900,
      base: { act: "relu", units: 4, h: 128 }, basePreset: "zig",
      presets: { lin: { act: "linear" }, hinge: { units: 1 }, zig: {}, six: { units: 6 } },
      fmt: {},
      frameShow: S => ({ units: S.frame + 1 }),
      frames: S => S.units,
      render(S, svg) {
        const n = S.frame === null ? S.units : S.frame + 1;
        const act = S.act === "relu" ? z => Math.max(0, z) : z => z;
        const used = U.slice(0, n);
        const f = x => used.reduce((s, u) => s + u.v * act(u.w * x + u.b), 0);
        const parts = used.map(u => xs.map(x => u.v * act(u.w * x + u.b)));
        const sum = xs.map(f);
        let lo = Math.min(-1, ...sum), hi = Math.max(1, ...sum);
        parts.forEach(p => { lo = Math.min(lo, ...p); hi = Math.max(hi, ...p); });
        const pad = (hi - lo) * 0.08;
        lo -= pad; hi += pad;
        const X = x => L + (x - X0) / (X1 - X0) * (R - L), Y = y => B - (y - lo) / (hi - lo) * (B - T);
        nnAxisY(svg, L, R, nnTicks(lo, hi, 5), Y, t => nnNum(t, Number.isInteger(t) ? 0 : 1));
        for (let x = X0; x <= X1; x++) nnEl("text", { x: X(x), y: B + 16, "text-anchor": "middle" }, svg, nnNum(x, 0));
        nnEl("line", { x1: L, x2: R, y1: B, y2: B, class: "nn-axis" }, svg);
        nnEl("line", { x1: L, x2: L, y1: T, y2: B, class: "nn-axis" }, svg);
        nnEl("text", { x: R, y: B + 34, "text-anchor": "end" }, svg, "input x");
        nnEl("text", { x: L, y: B + 34 }, svg, "vertical axis: network output");
        parts.forEach((p, k) => nnEl("polyline", { points: nnPts(xs, p, X, Y), fill: "none", stroke: used[k].v > 0 ? "#e69f00" : "#6f9fd8",
          "stroke-width": S.frame !== null && k === n - 1 ? 2.6 : 1.4, "stroke-dasharray": "5,3" }, svg));
        nnEl("polyline", { points: nnPts(xs, sum, X, Y), fill: "none", stroke: "#005ab5", "stroke-width": 3.2 }, svg);
        const kinks = used.map(u => -u.b / u.w).sort((a, b) => a - b);
        if (S.act === "relu") kinks.forEach(k => nnEl("circle", { cx: X(k), cy: Y(f(k)), r: 4.5, fill: "#c8102e", stroke: "#fff", "stroke-width": 1.5 }, svg));
        const slope = used.reduce((s, u) => s + u.v * u.w, 0), icpt = used.reduce((s, u) => s + u.v * u.b, 0);
        const hidden = 1024 * S.h + S.h, outL = 9 * S.h + 9, total = hidden + outL;
        const shape = S.act === "relu"
          ? "<b>" + n + " ReLU unit" + (n > 1 ? "s" : "") + ":</b> " + n + " bend" + (n > 1 ? "s" : "") + " at x = " + kinks.map(k => nnNum(k, 1)).join(", ") + ", so " + (n + 1) + " straight pieces."
          : "<b>No activation:</b> " + (n > 1 ? "the " + n + " units add up to" : "the 1 unit gives") + " one straight line, y = " + nnNum(slope, 2) + "·x " + (icpt < 0 ? "− " : "+ ") + Math.abs(icpt).toFixed(2) + ". Zero bends, whatever the number of units.";
        const u = used[n - 1];
        return {
          notice: shape + (S.act === "relu" ? " Each ReLU unit adds one bend." : ""),
          readout: "<b>A hidden layer of " + S.h + " unit" + (S.h > 1 ? "s" : "") + " on the 1,024 pixels of a spectrum, then the 9-class output:</b> (1,024 × " + S.h + " + " + S.h + ") + (9 × " + S.h + " + 9) = <code>" + nnInt(total) +
            "</code> trainable parameters, " + (total / 20996).toFixed(2) + " for each of the 20,996 training images." + (S.act === "relu" ? "" : " Without an activation they compute only what a network with no hidden layer and 9,225 parameters (1,024 × 9 + 9) can compute."),
          step: S.frame === null ? "Press <i>Play</i> or <i>Next</i> to add the units one at a time."
            : "<b>Unit " + n + " of " + S.units + ":</b> " + nnNum(u.v, 1) + " × " + (S.act === "relu" ? "ReLU" : "") + "(" + nnNum(u.w, 0) + "·x " + (u.b < 0 ? "− " : "+ ") + Math.abs(u.b).toFixed(1) + ")" +
              (S.act === "relu" ? ", switching at x = " + nnNum(-u.b / u.w, 1) + "; the output slope changes there by " + nnNum(u.v * u.w, 1) + "." : ": still a straight line, so the sum stays straight.")
        };
      }
    });
  }

  // 2. Softmax and cross-entropy explorer
  function initNnSoftmax(root) {
    const LN9 = Math.log(9);
    const L1 = 40, PT = 36, PB = 206, L2 = 372, R2 = 584;
    nnShell(root, {
      W: 600, H: 280, stepMs: 450,
      base: { t: 0, boost: 0, m: 0, T: 1, s: 0 }, basePreset: "init",
      presets: { init: {}, right: { m: 6 }, wrong: { boost: 1, m: 6 }, hot: { m: 6, T: 4 } },
      fmt: { t: v => NN_CLASSES[v], boost: v => NN_CLASSES[v], m: v => nnNum(v, 1), T: v => v.toFixed(2), s: v => (v > 0 ? "+" : "") + nnNum(v, 0) },
      frames: () => 25,
      frameShow: S => ({ m: S.frame * 0.5 }),
      restFrame: S => Math.max(0, Math.min(24, Math.round(S.m / 0.5))),
      render(S, svg) {
        const m = S.frame === null ? S.m : S.frame * 0.5;
        const z = NN_CLASSES.map((_, k) => (k === S.boost ? m : 0) + S.s);
        const p = nnSoftmax(z.map(v => v / S.T));
        const loss = -Math.log(p[S.t]);
        const lossAt = g => Math.log(Math.exp(g / S.T) + 8) - (S.boost === S.t ? g / S.T : 0);
        nnEl("text", { x: L1, y: 18, class: "nn-ink nn-b" }, svg, "softmax probabilities");
        nnEl("text", { x: L2 - 26, y: 18, class: "nn-ink nn-b" }, svg, "loss −ln p(true) vs raised logit");
        const Yp = v => PB - v * (PB - PT);
        [0, 0.5, 1].forEach(t => {
          nnEl("line", { x1: L1, x2: L1 + 268, y1: Yp(t), y2: Yp(t), class: "nn-grid" }, svg);
          nnEl("text", { x: L1 - 6, y: Yp(t) + 4, "text-anchor": "end" }, svg, t.toFixed(1));
        });
        nnEl("line", { x1: L1, x2: L1 + 268, y1: PB, y2: PB, class: "nn-axis" }, svg);
        p.forEach((pk, k) => {
          const x = L1 + 6 + k * 29, isT = k === S.t, isB = k === S.boost && !isT;
          nnEl("rect", { x, y: Yp(pk), width: 21, height: Math.max(0.5, PB - Yp(pk)), fill: isT ? "#005ab5" : isB ? "#e69f00" : "#b8c1ce" }, svg);
          if (isT || isB) nnEl("text", { x: x + 10.5, y: Math.max(PT - 4, Yp(pk) - 5), "text-anchor": "middle", class: isT ? "nn-b nn-train" : "nn-b nn-val" }, svg, pk.toFixed(3));
          nnEl("text", { x: x + 10.5, y: PB + 15, "text-anchor": "middle", class: isT ? "nn-b nn-train" : "nn-ink" }, svg, NN_CLASSES[k]);
          nnEl("text", { x: x + 10.5, y: PB + 30, "text-anchor": "middle" }, svg, nnNum(z[k], Math.abs(z[k]) >= 10 ? 0 : 1));
        });
        nnEl("text", { x: L1 - 6, y: PB + 30, "text-anchor": "end" }, svg, "z");
        const G0 = -2, G1 = 12, Ymax = 14;
        const Xg = g => L2 + (g - G0) / (G1 - G0) * (R2 - L2), Yl = v => PB - Math.min(v, Ymax) / Ymax * (PB - PT);
        nnAxisY(svg, L2, R2, [0, 4, 8, 12], Yl, t => String(t));
        nnEl("line", { x1: L2, x2: R2, y1: PB, y2: PB, class: "nn-axis" }, svg);
        nnEl("line", { x1: L2, x2: L2, y1: PT, y2: PB, class: "nn-axis" }, svg);
        [-2, 0, 2, 4, 6, 8, 10, 12].forEach(g => nnEl("text", { x: Xg(g), y: PB + 15, "text-anchor": "middle" }, svg, nnNum(g, 0)));
        nnEl("text", { x: R2, y: PB + 32, "text-anchor": "end" }, svg, "logit gap of the raised class");
        nnEl("line", { x1: L2, x2: R2, y1: Yl(LN9), y2: Yl(LN9), stroke: "#a85400", "stroke-dasharray": "5,3" }, svg);
        nnEl("text", { x: R2 - 4, y: Yl(LN9) - 5, "text-anchor": "end", class: "nn-val nn-halo" }, svg, "ln 9 = 2.197");
        const gs = Array.from({ length: 141 }, (_, i) => G0 + i * 0.1);
        const g = nnClip(svg, "nnsm" + (++nnUid), L2, PT - 2, R2 - L2, PB - PT + 4);
        nnEl("polyline", { points: nnPts(gs, gs.map(lossAt), Xg, Yl), fill: "none", stroke: S.boost === S.t ? "#005ab5" : "#c8102e", "stroke-width": 2.4 }, g);
        nnEl("circle", { cx: Xg(m), cy: Yl(lossAt(m)), r: 5.5, fill: "#1b202b", stroke: "#fff", "stroke-width": 1.5 }, svg);
        // Probabilities below 0.0001 get enough decimals to stay true as printed
        const fp = v => (v >= 1e-4 ? v.toFixed(4) : v.toFixed(Math.min(20, Math.ceil(-Math.log10(v)) + 2)));
        const T0 = NN_CLASSES[S.t], B0 = NN_CLASSES[S.boost], pt = fp(p[S.t]), L4 = loss.toFixed(4);
        let notice;
        if (m === 0) notice = "All nine logits are equal, so every class gets probability 1/9 = " + pt + " and the loss is −ln " + pt + " = " + L4 + ", which is ln 9: the loss an untrained nine-class model should show.";
        else if (S.boost === S.t && m > 0) notice = "The true class " + T0 + " has a logit " + nnNum(m, 1) + " above the others, so it gets probability " + pt + " and the loss is small: −ln " + pt + " = " + L4 + " (untrained: 2.1972).";
        else if (m > 0) notice = "The wrong class " + B0 + " has a logit " + nnNum(m, 1) + " above the others, so the true class " + T0 + " gets only " + pt + " and the loss is −ln " + pt + " = " + L4 + ", far above the untrained 2.1972: a confident mistake is expensive.";
        else if (S.boost === S.t) notice = "The true class " + T0 + " has a logit " + nnNum(-m, 1) + " below the others, so it gets " + pt + ", less than 1/9, and the loss " + L4 + " is above the untrained 2.1972.";
        else notice = "The wrong class " + B0 + " has a logit " + nnNum(-m, 1) + " below the others, so the true class " + T0 + " gets " + pt + ", a little more than 1/9, and the loss is " + L4 + ".";
        if (S.s !== 0) notice += " Every logit is shifted by " + (S.s > 0 ? "+" : "") + nnNum(S.s, 0) + ": softmax first subtracts the largest logit, so the probabilities are exactly those of shift 0.";
        if (S.T !== 1) notice += m === 0 ? " Temperature " + S.T.toFixed(2) + " changes nothing while all logits are equal." : " Temperature " + S.T.toFixed(2) + " divides the logits, so the gap of " + nnNum(m, 1) + " acts like " + nnNum(m / S.T, 2) + ".";
        return {
          notice,
          readout: "Training signal on the true class's logit (p − 1; negative means training raises that logit): " + nnNum(p[S.t] - 1, 4) + "." +
            (S.boost !== S.t && m > 0 ? " The raised logit belongs to a wrong class: the loss grows by about one unit per unit of gap, with no ceiling." : ""),
          step: S.frame === null ? "Press <i>Play</i> to grow the raised logit from 0 to 12."
            : "<b>Gap " + nnNum(m, 1) + ":</b> p(true) = " + pt + ", loss " + loss.toFixed(3) + "."
        };
      }
    });
  }

  // 3. Mini-batch descent on the toy straight-line fit (same 200 points as the figure)
  function initNnMinibatch(root) {
    const N = 200, rd = nnRng(3007), X = [], Yd = [];
    for (let i = 0; i < N; i++) { const x = 2 * rd(); const n = nnGauss(rd); X.push(x); Yd.push(1.5 * x + 0.5 + 0.3 * n); }
    const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
    const Sxx = mean(X.map(x => x * x)), Sx = mean(X), Sxy = mean(X.map((x, i) => x * Yd[i])), Sy = mean(Yd), Syy = mean(Yd.map(y => y * y));
    const det = Sxx - Sx * Sx, wOpt = (Sxy - Sx * Sy) / det, bOpt = (Sy * Sxx - Sx * Sxy) / det;
    const loss = (w, b) => 0.5 * (Sxx * w * w + 2 * Sx * w * b + b * b - 2 * Sxy * w - 2 * Sy * b + Syy);
    const Lstar = loss(wOpt, bOpt), tr = Sxx + 1, disc = Math.sqrt(tr * tr / 4 - det);
    const lam = [tr / 2 + disc, tr / 2 - disc];
    const vec = lam.map(l => { const v = [Sx, l - Sxx], n = Math.hypot(v[0], v[1]); return [v[0] / n, v[1] / n]; });
    const START = [-0.5, 2.8], STEPS = 60;
    function path(B, lr) {
      const rs = nnRng(11), P = [START.slice()];
      let order = [], pos = N, w = START[0], b = START[1];
      for (let s = 0; s < STEPS; s++) {
        if (pos >= N) {
          order = Array.from({ length: N }, (_, i) => i);
          for (let i = N - 1; i > 0; i--) { const j = Math.floor(rs() * (i + 1)); const t = order[i]; order[i] = order[j]; order[j] = t; }
          pos = 0;
        }
        const idx = order.slice(pos, pos + B);
        pos += B;
        let gw = 0, gb = 0;
        idx.forEach(i => { const e = w * X[i] + b - Yd[i]; gw += e * X[i]; gb += e; });
        w -= lr * gw / idx.length;
        b -= lr * gb / idx.length;
        P.push([w, b]);
      }
      return P;
    }
    const W0 = -1, W1 = 2.5, B0 = -0.5, B1 = 3, PL = 50, PR = 330, PT = 24, PB = 244, QL = 384, QR = 584;
    const PX = w => PL + (w - W0) / (W1 - W0) * (PR - PL), PY = b => PB - (b - B0) / (B1 - B0) * (PB - PT);
    const LLO = Math.log10(0.04), LHI = Math.log10(10);
    const QX = s => QL + s / STEPS * (QR - QL), QY = v => PB - (Math.min(LHI, Math.max(LLO, Math.log10(v))) - LLO) / (LHI - LLO) * (PB - PT);
    nnShell(root, {
      W: 600, H: 290, stepMs: 160,
      base: { B: 200, lr: 0.5 }, basePreset: "full",
      presets: { full: {}, big: { lr: 1.0 } },
      fmt: { lr: v => v.toFixed(2) },
      frames: () => STEPS + 1,
      render(S, svg) {
        const P = path(S.B, S.lr), t = S.frame === null ? STEPS : S.frame, shown = P.slice(0, t + 1);
        const g = nnClip(svg, "nnmb" + (++nnUid), PL, PT, PR - PL, PB - PT);
        [0.05, 0.2, 0.5, 1, 2].forEach(c => {
          const pts = [];
          for (let k = 0; k < 48; k++) {
            const a = 2 * Math.PI * k / 48, r0 = Math.sqrt(2 * c / lam[0]) * Math.cos(a), r1 = Math.sqrt(2 * c / lam[1]) * Math.sin(a);
            pts.push(PX(wOpt + vec[0][0] * r0 + vec[1][0] * r1).toFixed(1) + "," + PY(bOpt + vec[0][1] * r0 + vec[1][1] * r1).toFixed(1));
          }
          nnEl("polygon", { points: pts.join(" "), fill: "none", stroke: "#c9d2de" }, g);
        });
        nnEl("polyline", { points: shown.map(q => PX(q[0]).toFixed(1) + "," + PY(q[1]).toFixed(1)).join(" "), fill: "none", stroke: S.B === 200 ? "#005ab5" : "#a85400", "stroke-width": 2 }, g);
        const cur = shown[shown.length - 1];
        nnEl("circle", { cx: PX(cur[0]), cy: PY(cur[1]), r: 5, fill: "#1b202b", stroke: "#fff", "stroke-width": 1.5 }, g);
        nnEl("circle", { cx: PX(wOpt), cy: PY(bOpt), r: 5, fill: "#1e6b43", stroke: "#fff", "stroke-width": 1.5 }, svg);
        nnEl("rect", { x: PL, y: PT, width: PR - PL, height: PB - PT, fill: "none", class: "nn-axis" }, svg);
        [-1, 0, 1, 2].forEach(w => nnEl("text", { x: PX(w), y: PB + 15, "text-anchor": "middle" }, svg, nnNum(w, 0)));
        [0, 1, 2, 3].forEach(b => nnEl("text", { x: PL - 6, y: PY(b) + 4, "text-anchor": "end" }, svg, String(b)));
        nnEl("text", { x: PR, y: PB + 32, "text-anchor": "end" }, svg, "slope w (green: minimum)");
        nnEl("text", { x: 14, y: (PT + PB) / 2, "text-anchor": "middle", transform: "rotate(-90 14 " + (PT + PB) / 2 + ")" }, svg, "intercept b");
        nnEl("text", { x: PL, y: 16, class: "nn-ink nn-b" }, svg, "path over the loss contours");
        nnEl("text", { x: QL, y: 16, class: "nn-ink nn-b" }, svg, "loss after each step (log)");
        nnAxisY(svg, QL, QR, [0.05, 0.1, 0.5, 1, 5], QY, v => String(v));
        nnEl("line", { x1: QL, x2: QR, y1: PB, y2: PB, class: "nn-axis" }, svg);
        nnEl("line", { x1: QL, x2: QL, y1: PT, y2: PB, class: "nn-axis" }, svg);
        [0, 20, 40, 60].forEach(s => nnEl("text", { x: QX(s), y: PB + 15, "text-anchor": "middle" }, svg, String(s)));
        nnEl("text", { x: QR, y: PB + 32, "text-anchor": "end" }, svg, "step");
        nnEl("line", { x1: QL, x2: QR, y1: QY(Lstar), y2: QY(Lstar), stroke: "#1e6b43", "stroke-dasharray": "4,3" }, svg);
        nnEl("polyline", { points: shown.map((q, i) => QX(i).toFixed(1) + "," + QY(loss(q[0], q[1])).toFixed(1)).join(" "), fill: "none", stroke: S.B === 200 ? "#005ab5" : "#a85400", "stroke-width": 2 }, svg);
        const perEpoch = Math.ceil(N / S.B), lastB = N - (perEpoch - 1) * S.B, Lc = loss(cur[0], cur[1]);
        const diverge = S.lr > 2 / lam[0];
        const fmtL = v => (!isFinite(v) ? "∞" : v >= 1000 ? nnInt(Math.round(v)) : v.toPrecision(3));
        const after = "after " + t + " step" + (t === 1 ? "" : "s");
        let notice;
        if (t === 0) notice = "Start: before the first step the loss is " + fmtL(Lc) + "; the lowest any line can reach on these points is " + Lstar.toFixed(4) + ".";
        else if (diverge) notice = "Learning rate α = " + S.lr.toFixed(2) + " is above the limit " + (2 / lam[0]).toFixed(3) + " for this problem: every step overshoots further, so the path leaves the picture and the loss runs off the top of its chart. " + after.charAt(0).toUpperCase() + after.slice(1) + " the loss is " + fmtL(Lc) + " instead of near the lowest possible " + Lstar.toFixed(4) + ".";
        else if (S.B === 200) notice = "Full batch (all 200 points in every step): every step uses the exact gradient, so the path heads to the minimum without noise. One step is one epoch; " + after + " the loss is " + fmtL(Lc) + ", against the lowest possible " + Lstar.toFixed(4) + ".";
        else notice = "Batch " + S.B + " (" + S.B + " of the 200 points in each step): every step uses a different random batch, so the path wobbles instead of running straight. " + perEpoch + " steps make one epoch" + (lastB !== S.B ? " (the last batch of an epoch has only the " + lastB + " points left over)" : "") + "; " + after + " (" + (t / perEpoch).toFixed(2) + " epochs) the loss is " + fmtL(Lc) + ", against the lowest possible " + Lstar.toFixed(4) + ".";
        return {
          notice,
          readout: "<b>Learning-rate limit:</b> the loss surface is a bowl whose steepest side has curvature " + lam[0].toFixed(3) + ", so the learning rate α must stay below 2 / " + lam[0].toFixed(3) + " = " + (2 / lam[0]).toFixed(3) +
            (diverge ? "; α = " + S.lr.toFixed(2) + " overshoots further at every step." : "; α = " + S.lr.toFixed(2) + " is below it.") +
            "<br><b>Project 1:</b> 20,996 training images / batch size 128, rounded up = 165 steps per epoch" + (S.B < 200 ? "; at batch " + S.B + " it would be " + nnInt(Math.ceil(20996 / S.B)) + "." : "."),
          step: S.frame === null ? "Press <i>Play</i> to take the 60 steps one at a time."
            : t === 0 ? "<b>Start</b> (before the first step): w = " + nnNum(cur[0], 3) + ", b = " + nnNum(cur[1], 3) + "."
            : "<b>Step " + t + "</b> (epoch " + (Math.floor((t - 1) / perEpoch) + 1) + "): w = " + nnNum(cur[0], 3) + ", b = " + nnNum(cur[1], 3) + "."
        };
      }
    });
  }

  // 4. Optimiser race on the valley 0.5 (x^2 + 25 y^2)
  function initNnOptim(root) {
    const KAP = 25, START = [-4.5, 1.0], STEPS = 60, LR = [0.07, 0.02, 0.15, 0.3];
    const NAMES = ["SGD", "Momentum", "RMSprop", "Adam"], COLS = ["#4a5568", "#a85400", "#1e6b43", "#005ab5"];
    function run(scale, k, bias) {
      const grad = p => [scale * p[0], scale * KAP * p[1]];
      const out = [[], [], [], []], adam = [];
      let p = START.slice();
      out[0].push(p.slice());
      for (let t = 0; t < STEPS; t++) { const g = grad(p); p = [p[0] - LR[0] * k * g[0], p[1] - LR[0] * k * g[1]]; out[0].push(p.slice()); }
      p = START.slice(); let u = [0, 0];
      out[1].push(p.slice());
      for (let t = 0; t < STEPS; t++) { const g = grad(p); u = [0.9 * u[0] + g[0], 0.9 * u[1] + g[1]]; p = [p[0] - LR[1] * k * u[0], p[1] - LR[1] * k * u[1]]; out[1].push(p.slice()); }
      p = START.slice(); let s = [0, 0];
      out[2].push(p.slice());
      for (let t = 0; t < STEPS; t++) { const g = grad(p); s = [0.9 * s[0] + 0.1 * g[0] * g[0], 0.9 * s[1] + 0.1 * g[1] * g[1]]; p = [p[0] - LR[2] * k * g[0] / (Math.sqrt(s[0]) + 1e-7), p[1] - LR[2] * k * g[1] / (Math.sqrt(s[1]) + 1e-7)]; out[2].push(p.slice()); }
      p = START.slice(); let m = [0, 0], v = [0, 0];
      out[3].push(p.slice());
      adam.push(null);
      for (let t = 1; t <= STEPS; t++) {
        const g = grad(p);
        m = [0.9 * m[0] + 0.1 * g[0], 0.9 * m[1] + 0.1 * g[1]];
        v = [0.999 * v[0] + 0.001 * g[0] * g[0], 0.999 * v[1] + 0.001 * g[1] * g[1]];
        const mh = bias ? m.map(x => x / (1 - Math.pow(0.9, t))) : m, vh = bias ? v.map(x => x / (1 - Math.pow(0.999, t))) : v;
        const step = [LR[3] * k * mh[0] / (Math.sqrt(vh[0]) + 1e-7), LR[3] * k * mh[1] / (Math.sqrt(vh[1]) + 1e-7)];
        p = [p[0] - step[0], p[1] - step[1]];
        out[3].push(p.slice());
        adam.push({ g: g[0], mh: mh[0], vh: vh[0], step: step[0] });
      }
      return { out, adam };
    }
    const f = p => 0.5 * (p[0] * p[0] + KAP * p[1] * p[1]);
    const sig = x => x.toPrecision(3).replace("-", "\u2212");
    const L = 40, R = 584, T = 22, B = 238, X0 = -5, X1 = 1.5, Y0 = -1.1, Y1 = 1.25;
    const X = x => L + (x - X0) / (X1 - X0) * (R - L), Y = y => B - (y - Y0) / (Y1 - Y0) * (B - T);
    nnShell(root, {
      W: 600, H: 276, stepMs: 140,
      base: { scale: 1, k: 1, bias: "on" }, basePreset: "base",
      presets: { base: {} },
      fmt: { k: v => "× " + v.toFixed(2) },
      frames: () => STEPS + 1,
      render(S, svg) {
        const res = run(S.scale, S.k, S.bias === "on"), t = S.frame === null ? STEPS : S.frame;
        const g = nnClip(svg, "nnop" + (++nnUid), L, T, R - L, B - T);
        [0.5, 2, 5, 10, 20].forEach(c => {
          const pts = [];
          for (let k = 0; k < 60; k++) { const a = 2 * Math.PI * k / 60; pts.push(X(Math.sqrt(2 * c) * Math.cos(a)).toFixed(1) + "," + Y(Math.sqrt(2 * c / KAP) * Math.sin(a)).toFixed(1)); }
          nnEl("polygon", { points: pts.join(" "), fill: "none", stroke: "#c9d2de" }, g);
        });
        res.out.forEach((P, i) => {
          const sh = P.slice(0, t + 1).map(q => [Math.max(-1e4, Math.min(1e4, q[0])), Math.max(-1e4, Math.min(1e4, q[1]))]);
          nnEl("polyline", { points: sh.map(q => X(q[0]).toFixed(1) + "," + Y(q[1]).toFixed(1)).join(" "), fill: "none", stroke: COLS[i], "stroke-width": i === 3 ? 2.4 : 1.8 }, g);
          const c = sh[sh.length - 1];
          nnEl("circle", { cx: X(c[0]), cy: Y(c[1]), r: 4, fill: COLS[i], stroke: "#fff", "stroke-width": 1.2 }, g);
        });
        nnEl("rect", { x: L, y: T, width: R - L, height: B - T, fill: "none", class: "nn-axis" }, svg);
        nnEl("circle", { cx: X(START[0]), cy: Y(START[1]), r: 4.5, fill: "#1b202b" }, svg);
        nnEl("text", { x: X(START[0]) + 9, y: Y(START[1]) - 6, class: "nn-ink nn-halo" }, svg, "start");
        nnEl("circle", { cx: X(0), cy: Y(0), r: 4.5, fill: "none", stroke: "#1e6b43", "stroke-width": 2 }, svg);
        [-4, -2, 0].forEach(x => nnEl("text", { x: X(x), y: B + 15, "text-anchor": "middle" }, svg, nnNum(x, 0)));
        [-1, 0, 1].forEach(y => nnEl("text", { x: L - 6, y: Y(y) + 4, "text-anchor": "end" }, svg, nnNum(y, 0)));
        nnEl("text", { x: R, y: B + 32, "text-anchor": "end" }, svg, "x (the shallow direction); y is 25 times steeper");
        nnEl("text", { x: L, y: 15, class: "nn-ink nn-b" }, svg, "loss " + (S.scale === 1 ? "" : S.scale + " × ") + "½(x² + 25y²), step " + t + " of " + STEPS);
        const lossOf = i => S.scale * f(res.out[i][t]);
        const gone = i => !(isFinite(lossOf(i)) && lossOf(i) < 1e9);
        // Small losses are written out in full (0.000000279), not in scientific notation
        const fmtLoss = v => (v >= 1e-4 ? v.toPrecision(3) : v.toFixed(Math.min(20, Math.ceil(-Math.log10(v)) + 2)));
        const rows = res.out.map((P, i) => "<span style='color:" + COLS[i] + "'><b>" + NAMES[i] + "</b></span> " + (gone(i) ? "diverged" : fmtLoss(lossOf(i))));
        const a = res.adam[Math.max(1, t)];
        let notice;
        if (t === 0) notice = "Step 0: all four optimisers start at (−4.5, 1.0); the minimum is the green ring at (0, 0).";
        else if (S.scale === 1) notice = "Reference run (gradients × 1). Loss after " + t + " step" + (t === 1 ? "" : "s") + ": " + rows.join(" · ") + ". Now press Gradients × 10 or × 0.01 to see which paths change.";
        else {
          const big = S.scale > 1, f0 = big ? S.scale : 1 / S.scale;
          const sgdFate = gone(0) || gone(1) ? " and diverge (the steps grow until the path leaves the valley)" : big ? "" : " and stall on the way";
          notice = "Gradients × " + S.scale + ": SGD and Momentum take steps " + f0 + " times " + (big ? "larger" : "smaller") + sgdFate + ". RMSprop and Adam divide the factor out and follow the same paths as at × 1; their loss values are " + f0 + " times " + (big ? "larger" : "smaller") + " only because the loss itself is multiplied by " + S.scale + ". Loss after " + t + " step" + (t === 1 ? "" : "s") + ": " + rows.join(" · ") + ".";
        }
        if (S.bias === "off" && t > 0) notice += " Adam's start-up (bias) correction is off: its first step is about 3.2 times larger (0.1 ÷ √0.001), so its path swings wider at the start.";
        return {
          notice,
          readout: "<b>Adam, x-coordinate, step " + Math.max(1, t) + ":</b> gradient " + sig(a.g) +
            ", " + (S.bias === "on" ? "corrected m " + sig(a.mh) + ", corrected v " + sig(a.vh) : "uncorrected m " + sig(a.mh) + ", uncorrected v " + sig(a.vh)) +
            " (m = running mean of the gradient, v = running mean of the squared gradient), step " + sig(a.step) + " (α = " + (LR[3] * S.k).toFixed(3) + ").",
          step: S.frame === null ? "Press <i>Play</i> to run the four optimisers side by side for 60 steps." : "<b>Step " + t + " of 60.</b> Every optimiser starts at (−4.5, 1.0); the minimum is the green ring at (0, 0)."
        };
      }
    });
  }

  // 5. Convolution and pooling explorer on an 8 x 8 toy spectrum
  function initNnConv(root) {
    const KER = {
      h: [[-0.5, -0.5, -0.5], [1, 1, 1], [-0.5, -0.5, -0.5]],
      v: [[-0.5, 1, -0.5], [-0.5, 1, -0.5], [-0.5, 1, -0.5]],
      d: [[-0.5, -0.5, 1], [-0.5, 1, -0.5], [1, -0.5, -0.5]],
      a: [[1, -0.5, -0.5], [-0.5, 1, -0.5], [-0.5, -0.5, 1]]
    };
    function image(ang, shift) {
      const th = ang * Math.PI / 180, cx = 4 + shift, cy = 4, img = [];
      for (let i = 0; i < 8; i++) {
        const row = [];
        for (let j = 0; j < 8; j++) {
          const d = Math.abs((j - cx) * Math.sin(th) + (i - cy) * Math.cos(th));
          row.push(i === cy && j === cx ? 1 : 0.8 * Math.max(0, 1 - d));
        }
        img.push(row);
      }
      return img;
    }
    function conv(img, ker, pad) {
      const off = pad === "same" ? 1 : 0, n = pad === "same" ? 8 : 6, out = [];
      for (let r = 0; r < n; r++) {
        const row = [];
        for (let c = 0; c < n; c++) {
          let s = 0;
          for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
            const i = r + a - off, j = c + b - off;
            if (i >= 0 && i < 8 && j >= 0 && j < 8) s += ker[a][b] * img[i][j];
          }
          row.push(s);
        }
        out.push(row);
      }
      return out;
    }
    const relu = M => M.map(r => r.map(v => Math.max(0, v)));
    const gap = M => M.flat().reduce((s, v) => s + v, 0) / M.flat().length;
    nnShell(root, {
      W: 600, H: 300, stepMs: 260,
      base: { ang: 45, ker: "d", pad: "valid", shift: 0 }, basePreset: "match",
      presets: { match: {}, mismatch: { ker: "h" } },
      fmt: { shift: v => (v > 0 ? "+" : "") + nnNum(v, 0) },
      frames: S => (S.pad === "same" ? 64 : 36),
      // At rest the window sits on the strongest response; Prev and Next step from there
      restFrame: S => {
        const out = relu(conv(image(S.ang, S.shift), KER[S.ker], S.pad)), flat = out.flat();
        return flat.indexOf(Math.max(...flat));
      },
      render(S, svg) {
        const img = image(S.ang, S.shift), ker = KER[S.ker], raw = conv(img, ker, S.pad), out = relu(raw), n = out.length;
        const out0 = relu(conv(image(S.ang, 0), ker, S.pad));
        const off = S.pad === "same" ? 1 : 0;
        let best = [0, 0];
        out.forEach((row, r) => row.forEach((v, c) => { if (v > out[best[0]][best[1]]) best = [r, c]; }));
        const cur = S.frame === null ? best : [Math.floor(S.frame / n), S.frame % n];
        const IC = 26, IX = 20, IY = 50, KX = 262, KY = 124, OC = n === 6 ? 34 : 26, OX = 384, OY = 50;
        nnEl("text", { x: IX, y: 38, class: "nn-ink nn-b" }, svg, "toy spectrum 8 × 8");
        nnEl("text", { x: KX, y: KY - 12, class: "nn-ink nn-b" }, svg, "kernel 3 × 3");
        nnEl("text", { x: OX, y: 38, class: "nn-ink nn-b" }, svg, "ReLU output " + n + " × " + n);
        img.forEach((row, i) => row.forEach((v, j) => nnEl("rect", { x: IX + j * IC, y: IY + i * IC, width: IC, height: IC, fill: "#1b202b", "fill-opacity": (0.04 + 0.86 * v).toFixed(3), stroke: "#d6dce6", "stroke-width": 0.6 }, svg)));
        nnEl("rect", { x: IX + 4 * IC + 9, y: IY + 4 * IC + 9, width: 8, height: 8, fill: "none", stroke: "#e69f00", "stroke-width": 1.4 }, svg);
        nnEl("rect", { x: IX + (cur[1] - off) * IC, y: IY + (cur[0] - off) * IC, width: 3 * IC, height: 3 * IC, fill: "none", stroke: "#a85400", "stroke-width": 2.6, "stroke-dasharray": S.pad === "same" ? "6,3" : "none" }, svg);
        ker.forEach((row, a) => row.forEach((v, b) => {
          nnEl("rect", { x: KX + b * IC, y: KY + a * IC, width: IC, height: IC, fill: v > 0 ? "#fff6eb" : "#fff", stroke: "#a85400" }, svg);
          nnEl("text", { x: KX + b * IC + IC / 2, y: KY + a * IC + 17, "text-anchor": "middle", class: "nn-ink" }, svg, v > 0 ? "1" : "−.5");
        }));
        const omax = Math.max(1e-9, ...out.flat());
        out.forEach((row, r) => row.forEach((v, c) => {
          const on = r === cur[0] && c === cur[1];
          nnEl("rect", { x: OX + c * OC, y: OY + r * OC, width: OC, height: OC, fill: "#1e6b43", "fill-opacity": (0.05 + 0.6 * v / omax).toFixed(3), stroke: on ? "#a85400" : "#d6dce6", "stroke-width": on ? 2.6 : 0.6 }, svg);
          nnEl("text", { x: OX + c * OC + OC / 2, y: OY + r * OC + OC / 2 + 4, "text-anchor": "middle", class: v / omax > 0.6 ? "nn-white" : "nn-ink" }, svg, v === 0 ? "0" : v.toFixed(1));
        }));
        const ci = cur[0] + 1 - off, cj = cur[1] + 1 - off, u = (cj - 4) / 4, vv = (ci - 4) / 4;
        const bi = best[0] + 1 - off, bj = best[1] + 1 - off, bu = (bj - 4) / 4, bv = (bi - 4) / 4;
        const G = gap(out), G0 = gap(out0);
        const flatDiff = Math.sqrt(out.flat().reduce((s, v, k) => s + Math.pow(v - out0.flat()[k], 2), 0));
        const terms = [];
        for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
          const i = cur[0] + a - off, j = cur[1] + b - off;
          const x = i >= 0 && i < 8 && j >= 0 && j < 8 ? img[i][j] : 0;
          if (x > 0) terms.push((ker[a][b] > 0 ? "" : "−0.5×") + x.toFixed(2));
        }
        // Why GAP moves under a shift: the streak's total brightness inside the 8 × 8 frame changes
        // (part of it leaves the frame, or more of it fits), or it moves next to the edge, where
        // fewer 3 × 3 windows overlap it. GAP itself has no notion of position.
        const MATCH = { 0: "h", 45: "d", 90: "v", 135: "a" }, matched = MATCH[S.ang] === S.ker;
        const mass = M => M.flat().reduce((s, v) => s + v, 0);
        const m1 = mass(img), m0 = mass(image(S.ang, 0));
        const Gm = gap(relu(conv(image(S.ang, 0), KER[MATCH[S.ang]], S.pad)));
        const pct = G0 > 0 ? (100 * (G - G0) / G0 >= 0 ? "+" : "") + (100 * (G - G0) / G0).toFixed(1).replace("-", "−") + "%" : "both zero";
        const kind = matched ? "The streak runs the same way as the kernel, so the filter responds along it (green cells)"
          : "The streak does not run the way the kernel does, so the filter responds less (" + G0.toFixed(3) + " against " + Gm.toFixed(3) + " with the matching kernel)";
        const padTxt = S.pad === "same" ? " With padding same, a border of zeros keeps the map 8 × 8, and the zero border also lowers the mean." : "";
        let notice;
        if (S.shift === 0) notice = kind + ". GAP, the mean of all " + (n * n) + " outputs, is " + G.toFixed(3) + "." + padTxt;
        else {
          const sh = "Pattern shifted " + (S.shift > 0 ? "+" : "−") + Math.abs(S.shift) + " pixel" + (Math.abs(S.shift) > 1 ? "s" : "") + ". ";
          const flatTxt = " The " + (n * n) + " separate values that Flatten keeps changed by " + flatDiff.toFixed(2) + " in total (L2 distance), because the response moved to other cells.";
          if (G0 === 0 || Math.abs(G - G0) <= 0.005 * G0) notice = sh + "GAP is unchanged (" + G.toFixed(3) + ", " + pct + "): the filter's total response is the same, only in other cells, and GAP ignores where it is." + flatTxt;
          else if (Math.abs(m1 - m0) > 0.01 * m0) notice = sh + "GAP is " + G.toFixed(3) + " (" + G0.toFixed(3) + " unshifted, " + pct + ") because " + (m1 < m0 ? "part of the streak left the 8 × 8 frame" : "more of the streak now fits inside the 8 × 8 frame") + " (total brightness " + m1.toFixed(2) + " against " + m0.toFixed(2) + "), not because GAP tracks position." + flatTxt;
          else notice = sh + "GAP is " + G.toFixed(3) + " (" + G0.toFixed(3) + " unshifted, " + pct + ") because the streak's bright centre now lies next to the frame's edge, where fewer 3 × 3 windows overlap it, not because GAP tracks position." + flatTxt;
        }
        return {
          notice,
          readout: "<b>Output</b> " + n + " × " + n + " (" + (S.pad === "same" ? "zero border keeps 8 × 8" : "valid: 8 − 3 + 1 = 6") + "). <b>Strongest response</b> at input row " + bi + ", column " + bj + ": coordinate channels u = " + nnNum(bu, 2) + ", v = " + nnNum(bv, 2) + ", r = " + Math.hypot(bu, bv).toFixed(2) +
            " (u and v: how far right and how far down the pixel is from the centre (4, 4), as a fraction of 4 pixels; r: its distance from the centre). GAP forgets this location; Flatten and coordinate channels keep it, and on a centred spectrum it is the frequency.",
          step: "<b>Window centred at row " + ci + ", column " + cj + "</b>, u = " + nnNum(u, 2) + ", v = " + nnNum(vv, 2) + ": each kernel number × the pixel under it, added up: " + (terms.length ? terms.join(" + ").replace(/\+ −/g, "− ") : "all zeros") + " = " + nnNum(raw[cur[0]][cur[1]], 2) +
            "; ReLU keeps " + out[cur[0]][cur[1]].toFixed(2) + " (it turns a negative sum into 0)." + (S.frame === null ? " The window starts on the strongest response; press <i>Play</i> or <i>Next</i> to slide it." : "")
        };
      }
    });
  }

  // 6. Normalisation mode explorer (four example images, six pixels from centre to edge)
  function initNnNorm(root) {
    const IMGS = [[0.95, 0.60, 0.30, 0.12, 0.05, 0.02], [0.90, 0.45, 0.35, 0.10, 0.04, 0.03], [0.85, 0.55, 0.20, 0.15, 0.06, 0.01], [0.92, 0.40, 0.25, 0.08, 0.03, 0.02]];
    const stats = vals => { const m = vals.reduce((s, v) => s + v, 0) / vals.length; return { m, v: vals.reduce((s, x) => s + (x - m) * (x - m), 0) / vals.length }; };
    const pooled = stats(IMGS.flat());
    const perPix = [0, 1, 2, 3, 4, 5].map(j => stats(IMGS.map(r => r[j])));
    const MODES = { raw: "Raw", pooled: "Pooled (Normalization(axis=None))", pixel: "Per-pixel", bntrain: "BatchNorm, training", bninfer: "BatchNorm, inference" };
    function transform(S) {
      const x = IMGS[S.img];
      if (S.mode === "pooled") return { y: x.map(v => (v - pooled.m) / Math.max(Math.sqrt(pooled.v), 1e-7)), note: "one mean " + pooled.m.toFixed(3) + " and SD " + Math.sqrt(pooled.v).toFixed(3) + " from all 24 training values" };
      if (S.mode === "pixel") return { y: x.map((v, j) => (v - perPix[j].m) / Math.max(Math.sqrt(perPix[j].v), 1e-7)), note: "each pixel uses its own mean and SD over the 4 images (edge SD " + Math.sqrt(perPix[5].v).toFixed(4) + ")" };
      if (S.mode === "bntrain") {
        const batch = S.mate === S.img ? x : x.concat(IMGS[S.mate]), st = stats(batch);
        return { y: x.map(v => (v - st.m) / Math.sqrt(st.v + 1e-3)), note: "batch statistics of image " + (S.img + 1) + (S.mate === S.img ? " alone" : " and image " + (S.mate + 1)) + ": mean " + st.m.toFixed(3) + ", SD " + Math.sqrt(st.v).toFixed(3) };
      }
      if (S.mode === "bninfer") return { y: x.map(v => (v - pooled.m) / Math.sqrt(pooled.v + 1e-3)), note: "moving averages (taken here as converged to the training mean and variance)" };
      return { y: x.slice(), note: "values in [0, 1]" };
    }
    const L = 50, R = 584, T = 44, B = 220;
    nnShell(root, {
      W: 600, H: 262, stepMs: 120,
      base: { mode: "pooled", img: 0, mate: 1 }, basePreset: "pooled",
      presets: { pooled: {} },
      fmt: { mate: (v, S) => (v === S.img ? "none (image " + (v + 1) + " alone)" : "image " + (v + 1)) },
      onSlide: { mate: { mode: "bntrain" } },
      frames: () => 11,
      render(S, svg) {
        // The coloured bars morph from the raw values (frame 0) to the normalised ones (frame 10)
        const x = IMGS[S.img], tr = transform(S), t = S.frame === null ? 1 : S.frame / 10;
        const y = tr.y.map((v, j) => x[j] + (v - x[j]) * t);
        const lo = Math.min(-1.5, ...tr.y, 0), hi = Math.max(1.5, ...tr.y, 1);
        const Y = v => B - (v - lo) / (hi - lo) * (B - T);
        nnAxisY(svg, L, R, nnTicks(lo, hi, 5), Y, v => nnNum(v, Number.isInteger(v) ? 0 : 1));
        nnEl("line", { x1: L, x2: R, y1: Y(0), y2: Y(0), class: "nn-axis" }, svg);
        const colName = S.mode === "pixel" ? "orange" : "blue";
        nnEl("text", { x: L, y: 18, class: "nn-ink nn-b" }, svg, "image " + (S.img + 1) + ": grey = raw, " + colName + " = " + MODES[S.mode]);
        nnEl("text", { x: R, y: 36, "text-anchor": "end" }, svg, "vertical axis: pixel value");
        x.forEach((v, j) => {
          const cx = L + 30 + j * 88;
          nnEl("rect", { x: cx, y: Math.min(Y(v), Y(0)), width: 26, height: Math.abs(Y(v) - Y(0)), fill: "#b8c1ce" }, svg);
          nnEl("rect", { x: cx + 30, y: Math.min(Y(y[j]), Y(0)), width: 26, height: Math.max(0.5, Math.abs(Y(y[j]) - Y(0))), fill: S.mode === "pixel" ? "#e69f00" : "#005ab5" }, svg);
          nnEl("text", { x: cx + 43, y: (y[j] >= 0 ? Y(y[j]) - 5 : Y(y[j]) + 14), "text-anchor": "middle", class: "nn-ink nn-halo" }, svg, nnNum(y[j], 2));
          nnEl("text", { x: cx + 28, y: B + 18, "text-anchor": "middle" }, svg, j === 0 ? "centre" : j === 5 ? "edge" : "pixel " + (j + 1));
        });
        const rr = v => (v[0] - v[1]) / (v[1] - v[2]);
        const keepsOrder = tr.y.every((v, j) => j === 0 || Math.sign(v - tr.y[j - 1]) === Math.sign(x[j] - x[j - 1]));
        let extra = "";
        if (S.mode === "bntrain") {
          const other = IMGS.map((_, k) => k).filter(k => k !== S.img && k !== S.mate)[0];
          const alt = stats(x.concat(IMGS[other])), v0 = (x[0] - alt.m) / Math.sqrt(alt.v + 1e-3);
          extra = "<br>With image " + (other + 1) + " as batch-mate instead, the centre pixel of the same image would become " + nnNum(v0, 2) + " instead of " + nnNum(tr.y[0], 2) + ": in training mode an output depends on its batch.";
        }
        const shapeKept = Math.abs(rr(x) - rr(tr.y)) < 1e-9;
        const sd = v => Math.sqrt(v);
        let notice;
        if (S.mode === "raw") notice = "Raw: the pixel values before any normalisation, between 0 and 1. Every other mode is compared with these grey bars.";
        else if (S.mode === "pooled") notice = "Pooled (Normalization(axis=None)): every pixel has the same mean " + pooled.m.toFixed(3) + " subtracted and is divided by the same SD " + sd(pooled.v).toFixed(3) + " (from all 24 values, 4 images × 6 pixels), so the bars keep their falling centre-to-edge shape.";
        else if (S.mode === "pixel") notice = "Per-pixel: each pixel is shifted and scaled by its own mean and SD over the 4 images (the edge's SD is only " + sd(perPix[5].v).toFixed(4) + "), so the faint edge is stretched to the same scale as the bright centre. The shape is not kept: " + (keepsOrder ? "the ratios between the bars change." : "the order of neighbouring pixels changes.");
        else if (S.mode === "bntrain") notice = "BatchNorm, training mode: the mean and SD come from the batch (" + tr.note + "). This image keeps its shape, one shift and one scale" + (extra ? ", but its values depend on the batch: " + extra.replace(/^<br>With/, "with").replace(/: in training mode an output depends on its batch\.$/, ".") : ".");
        else notice = "BatchNorm, inference mode: statistics stored during training are used (here taken equal to the training mean and variance), so the bars no longer depend on the batch-mate and keep their shape.";
        return {
          notice,
          readout: S.mode === "raw" ? "Raw mode: nothing is normalised, so the coloured bars equal the grey ones."
            : "<b>Shape check</b>, (centre − pixel 2) ÷ (pixel 2 − pixel 3): " + nnNum(rr(x), 3) + " before, " + nnNum(rr(tr.y), 3) + " after, so the shape is " + (shapeKept ? "kept exactly (every pixel got the same shift and the same scale)" : "<b>changed</b>") +
              ". Order of neighbouring pixels: " + (keepsOrder ? "kept" : "<b>changed</b>") + ". Centre minus edge: " + (x[0] - x[5]).toFixed(2) + " before, " + nnNum(tr.y[0] - tr.y[5], 2) + " after.",
          step: S.frame === null ? "Press <i>Play</i> to morph the coloured bars from the raw values to the normalised ones." : "Morph " + Math.round(t * 100) + "% of the way from the raw values to the normalised ones."
        };
      }
    });
  }

  // 7. Capacity explorer: Legendre polynomial fits to the toy data of the overfitting page
  function initNnCapacity(root) {
    function toy(noise) {
      const r = nnRng(7), NT = 12, NV = 40;
      const xt = [], yt = [], xv = [], yv = [];
      for (let i = 0; i < NT; i++) xt.push(-1 + 2 * (i + 0.5) / NT + 0.04 * (r() - 0.5));
      xt.forEach(x => yt.push(0.8 * Math.sin(Math.PI * x) + 0.15 * nnGauss(r)));
      for (let i = 0; i < NV; i++) xv.push(-1 + 2 * (i + 0.5) / NV + 0.04 * (r() - 0.5));
      xv.forEach(x => yv.push(0.8 * Math.sin(Math.PI * x) + 0.15 * nnGauss(r)));
      if (noise) {
        const rn = nnRng(99);
        [[yt, 1], [yv, 4]].forEach(([arr, n]) => {
          const chosen = [];
          while (chosen.length < n) { const c = Math.floor(rn() * arr.length); if (!chosen.includes(c)) chosen.push(c); }
          chosen.forEach(c => { arr[c] = -1 + 2 * rn(); });
        });
      }
      return { xt, yt, xv, yv };
    }
    const DATA = [toy(false), toy(true)];
    const fits = DATA.map(D => Array.from({ length: 12 }, (_, d) => {
      const c = nnLstsq(D.xt.map(x => nnLegendre(x, d)), D.yt);
      const fx = x => nnLegendre(x, d).reduce((s, p, k) => s + p * c[k], 0);
      const mse = (xs, ys) => xs.reduce((s, x, i) => s + Math.pow(fx(x) - ys[i], 2), 0) / xs.length;
      return { fx, tr: mse(D.xt, D.yt), va: mse(D.xv, D.yv) };
    }));
    const PL = 40, PR = 290, PT = 30, PB = 226, QL = 352, QR = 584;
    const PX = x => PL + (x + 1) / 2 * (PR - PL), PY = y => (PT + PB) / 2 - y / 1.5 * (PB - PT) / 2;
    const QX = d => QL + d / 11 * (QR - QL), QY = v => PB - (Math.max(-4, Math.min(1, Math.log10(Math.max(v, 1e-4)))) + 4) / 5 * (PB - PT);
    nnShell(root, {
      W: 600, H: 290, stepMs: 700,
      base: { d: 3, noise: 0 }, basePreset: "good",
      presets: { under: { d: 1 }, good: {}, over: { d: 11 }, noisy: { d: 8, noise: 1 } },
      fmt: { d: v => String(v) },
      frames: () => 12,
      frameShow: S => ({ d: S.frame }),
      restFrame: S => S.d,
      render(S, svg) {
        const d = S.frame === null ? S.d : S.frame, D = DATA[S.noise], F = fits[S.noise], fit = F[d];
        const bestD = F.reduce((b, q, k) => (q.va < F[b].va ? k : b), 0);
        const g = nnClip(svg, "nncp" + (++nnUid), PL, PT, PR - PL, PB - PT);
        nnEl("line", { x1: PL, x2: PR, y1: PY(0), y2: PY(0), class: "nn-grid" }, g);
        const xs = Array.from({ length: 161 }, (_, i) => -1 + i / 80);
        nnEl("polyline", { points: nnPts(xs, xs.map(x => Math.max(-3, Math.min(3, fit.fx(x)))), PX, PY), fill: "none", stroke: d < bestD ? "#4a5568" : d > bestD ? "#c8102e" : "#1e6b43", "stroke-width": 2.4 }, g);
        D.xv.forEach((x, i) => nnEl("circle", { cx: PX(x), cy: PY(D.yv[i]), r: 2.6, fill: "#fff", stroke: "#a85400", "stroke-width": 1.3 }, g));
        D.xt.forEach((x, i) => nnEl("circle", { cx: PX(x), cy: PY(D.yt[i]), r: 3.6, fill: "#005ab5" }, g));
        nnEl("rect", { x: PL, y: PT, width: PR - PL, height: PB - PT, fill: "none", class: "nn-axis" }, svg);
        nnEl("text", { x: PR, y: PB + 16, "text-anchor": "end" }, svg, "input x; vertical: target y");
        nnEl("text", { x: PL, y: 20, class: "nn-ink nn-b" }, svg, "degree " + d + " fit (blue: train, orange: val)");
        nnEl("text", { x: QL, y: 20, class: "nn-ink nn-b" }, svg, "error against degree (log)");
        nnAxisY(svg, QL, QR, [1e-3, 1e-2, 1e-1, 1, 10], QY, v => String(v));
        nnEl("line", { x1: QL, x2: QR, y1: PB, y2: PB, class: "nn-axis" }, svg);
        nnEl("line", { x1: QL, x2: QL, y1: PT, y2: PB, class: "nn-axis" }, svg);
        [0, 3, 6, 9, 11].forEach(k => nnEl("text", { x: QX(k), y: PB + 15, "text-anchor": "middle" }, svg, String(k)));
        nnEl("text", { x: QR, y: PB + 32, "text-anchor": "end" }, svg, "degree (capacity)");
        const degs = F.map((_, k) => k);
        nnEl("polyline", { points: nnPts(degs, F.map(q => q.tr), QX, QY), fill: "none", stroke: "#005ab5", "stroke-width": 2 }, svg);
        nnEl("polyline", { points: nnPts(degs, F.map(q => q.va), QX, QY), fill: "none", stroke: "#a85400", "stroke-width": 2 }, svg);
        nnEl("line", { x1: QX(d), x2: QX(d), y1: PT, y2: PB, stroke: "#1b202b", "stroke-dasharray": "3,3" }, svg);
        nnEl("circle", { cx: QX(d), cy: QY(fit.tr), r: 4.5, fill: "#005ab5", stroke: "#fff", "stroke-width": 1.3 }, svg);
        nnEl("circle", { cx: QX(d), cy: QY(fit.va), r: 4.5, fill: "#a85400", stroke: "#fff", "stroke-width": 1.3 }, svg);
        nnEl("text", { x: QL, y: PB + 48 }, svg, "blue: train   orange: validation");
        const coef = (d + 1) + " coefficient" + (d === 0 ? "" : "s");
        const errs = "training error " + fit.tr.toFixed(4) + ", validation error " + fit.va.toFixed(4);
        const notice = d < bestD
          ? "<b>Degree " + d + ": underfitting.</b> With " + coef + " the curve is too stiff: " + errs + ", both higher than at the best degree " + bestD + " (validation error " + F[bestD].va.toFixed(3) + ")."
          : d > bestD
            ? "<b>Degree " + d + ": overfitting.</b> With " + coef + " for 12 training points the curve " + (d === 11 ? "hits every training point" : "bends towards the training points") + ": " + errs + ". Training error is lower than at the best degree " + bestD + ", but validation error is higher (best " + F[bestD].va.toFixed(3) + ")."
            : "<b>Degree " + d + ": the best capacity for these data.</b> " + errs.charAt(0).toUpperCase() + errs.slice(1) + "; no other degree has a lower validation error.";
        const bestOf = k => fits[k].reduce((b, q, j) => (q.va < fits[k][b].va ? j : b), 0);
        return {
          notice: notice + (S.noise ? " Here 1 of 12 training and 4 of 40 validation targets were replaced by random values." : ""),
          readout: "Errors are mean squared distances between the curve and the points (lower is better). Best validation degree: clean labels <b>" + bestOf(0) + "</b> (error " + fits[0][bestOf(0)].va.toFixed(3) + "); 10% noisy labels <b>" + bestOf(1) + "</b> (error " + fits[1][bestOf(1)].va.toFixed(3) + ").",
          step: S.frame === null ? "Press <i>Play</i> to sweep the degree from 0 to 11." : "<b>Degree " + d + ":</b> train " + fit.tr.toFixed(4) + ", validation " + fit.va.toFixed(4) + "."
        };
      }
    });
  }

  // 8. Early-stopping simulator on the example curves of Section 4
  function initNnEarlyStop(root) {
    const E = 100, C = Array.from({ length: E }, (_, i) => nnEsCurves(i + 1));
    const VA = C.map(c => c.va), VL = C.map(c => c.vl), SHOW = 60;
    const L = 56, R = 584, AT = 30, AB = 130, LT = 160, LB = 250;
    const X = e => L + (e - 1) / (SHOW - 1) * (R - L), YA = a => AB - (a - 0.7) / 0.3 * (AB - AT), YL = v => LB - (v - 0.4) / 1.2 * (LB - LT);
    nnShell(root, {
      W: 600, H: 290, stepMs: 120,
      base: { mon: "acc", pat: 10, restore: 1 }, basePreset: "proj",
      presets: { proj: {}, impatient: { pat: 0 }, norestore: { restore: 0 } },
      fmt: { pat: v => String(v) },
      frames: S => nnEarlyStopRun(S.mon === "acc" ? VA : VL, S.mon === "acc" ? "max" : "min", S.pat).stop,
      render(S, svg) {
        const run = nnEarlyStopRun(S.mon === "acc" ? VA : VL, S.mon === "acc" ? "max" : "min", S.pat);
        const ep = S.frame === null ? run.stop : S.frame + 1;
        const partial = nnEarlyStopRun((S.mon === "acc" ? VA : VL).slice(0, ep), S.mon === "acc" ? "max" : "min", S.pat);
        const bestNow = partial.best, wait = run.waits[ep - 1];
        const ga = nnClip(svg, "nnesa" + (++nnUid), L, AT, R - L, AB - AT), gl = nnClip(svg, "nnesl" + nnUid, L, LT, R - L, LB - LT);
        nnEl("rect", { x: X(bestNow), y: AT, width: Math.max(0, X(ep) - X(bestNow)), height: LB - AT, fill: "#fff6eb" }, svg);
        nnAxisY(svg, L, R, [0.7, 0.8, 0.9, 1.0], YA, v => Math.round(v * 100) + "%");
        nnAxisY(svg, L, R, [0.5, 1.0, 1.5], YL, v => v.toFixed(1));
        nnEl("rect", { x: L, y: AT, width: R - L, height: AB - AT, fill: "none", class: "nn-axis" }, svg);
        nnEl("rect", { x: L, y: LT, width: R - L, height: LB - LT, fill: "none", class: "nn-axis" }, svg);
        const es = Array.from({ length: SHOW }, (_, i) => i + 1), upto = es.slice(0, Math.min(ep, SHOW));
        nnEl("polyline", { points: nnPts(es, C.slice(0, SHOW).map(c => c.ta), X, YA), fill: "none", stroke: "#9bc0e6", "stroke-width": 1.4 }, ga);
        nnEl("polyline", { points: nnPts(es, VA.slice(0, SHOW), X, YA), fill: "none", stroke: "#e7b778", "stroke-width": 1.4 }, ga);
        nnEl("polyline", { points: nnPts(es, VL.slice(0, SHOW), X, YL), fill: "none", stroke: "#e7b778", "stroke-width": 1.4, "stroke-dasharray": "5,3" }, gl);
        nnEl("polyline", { points: nnPts(upto, C.map(c => c.ta), X, YA), fill: "none", stroke: "#005ab5", "stroke-width": 2.2 }, ga);
        nnEl("polyline", { points: nnPts(upto, VA, X, YA), fill: "none", stroke: "#a85400", "stroke-width": 2.4 }, ga);
        nnEl("polyline", { points: nnPts(upto, VL, X, YL), fill: "none", stroke: "#a85400", "stroke-width": 2.4, "stroke-dasharray": "6,3" }, gl);
        const monY = S.mon === "acc" ? YA(VA[bestNow - 1]) : YL(VL[bestNow - 1]);
        nnEl("line", { x1: X(bestNow), x2: X(bestNow), y1: AT, y2: LB, stroke: "#1e6b43", "stroke-width": 1.6, "stroke-dasharray": "4,3" }, svg);
        nnEl("line", { x1: X(ep), x2: X(ep), y1: AT, y2: LB, stroke: "#c8102e", "stroke-width": 1.6 }, svg);
        nnEl("circle", { cx: X(bestNow), cy: monY, r: 5.5, fill: "#1e6b43", stroke: "#fff", "stroke-width": 1.5 }, svg);
        [1, 10, 20, 30, 40, 50, 60].forEach(e => nnEl("text", { x: X(e), y: LB + 15, "text-anchor": "middle" }, svg, String(e)));
        nnEl("text", { x: R, y: LB + 32, "text-anchor": "end" }, svg, "epoch (example curves, not Project 1 results)");
        nnEl("text", { x: L, y: 20, class: "nn-ink nn-b" }, svg, "accuracy: train (blue), validation (orange)");
        nnEl("text", { x: L, y: LT - 8, class: "nn-ink nn-b" }, svg, "validation loss");
        const kept = S.restore ? run.best : run.stop, acc = v => (100 * v).toFixed(1) + "%";
        const maxAcc = Math.max(...VA), maxEp = VA.indexOf(maxAcc) + 1;
        const watch = S.mon === "acc" ? "Watching validation accuracy (higher is better)" : "Watching validation loss (lower is better)";
        const bestTxt = S.mon === "acc" ? "accuracy is best at epoch " + run.best : "the loss is lowest at epoch " + run.best;
        const stopTxt = run.stop >= E ? "the rule never runs out of patience, so training runs all " + E + " epochs"
          : S.pat === 0 ? "with no patience, training stops at the first epoch that does not improve, epoch " + run.stop
          : "the rule waits " + S.pat + " more epoch" + (S.pat === 1 ? "" : "s") + " without improvement and stops after epoch " + run.stop;
        const keptTxt = S.restore
          ? "The kept model is the epoch-" + kept + " one (best weights restored): validation accuracy " + acc(VA[kept - 1])
          : "Restoring is off, so the kept model is the last one run, epoch " + kept + ": validation accuracy " + acc(VA[kept - 1]) + ", not the " + acc(VA[run.best - 1]) + " of epoch " + run.best;
        const vsMax = VA[kept - 1] < maxAcc ? ", below the " + acc(maxAcc) + " these curves reach at epoch " + maxEp + "." : ", the best these curves reach.";
        return {
          notice: S.frame !== null && ep < run.stop
            ? "Epoch " + ep + " of the run: the best so far is epoch " + bestNow + ", and " + wait + " of the " + S.pat + " patience epochs are used up. Keep stepping to see where the rule stops."
            : watch + ", patience " + S.pat + ": " + bestTxt + "; " + stopTxt + ". " + keptTxt + vsMax,
          readout: "<b>Training cost:</b> " + run.stop + " epochs × 165 steps (Project 1's steps per epoch at batch size 128) = " + nnInt(run.stop * 165) + " steps, " + nnInt((run.stop - run.best) * 165) + " of them after the best epoch.",
          step: S.frame === null ? "Press <i>Play</i> to run the epochs one at a time."
            : "<b>Epoch " + ep + ":</b> validation accuracy " + acc(VA[ep - 1]) + ", validation loss " + VL[ep - 1].toFixed(3) + "; best so far epoch " + bestNow + ", " + wait + " of the " + S.pat + " patience epochs used" + (ep === run.stop && run.stop < E ? ": <b>stop</b>." : ".")
        };
      }
    });
  }

  // 9. Augmentation safety dial on the Step 1 class median streak angles
  function initNnAugSafe(root) {
    const MED = CLASS_MEDIANS.map(c => ({ cls: c.cls, th: c.median }));
    const VERDICT = {
      none: ["No transformation", "the red ticks sit on the blue ones. These are the class medians measured in Step 1, all between 99.9° and 150.7°; none lies in the 15°–75° sector."],
      r180: ["Changes nothing, so skip it", "every spectrum is already identical to its own half-turn about the centre pixel (16, 16) (conjugate symmetry; correlation r = 1.0000), so no class median moves."],
      lr: ["Unsafe", "a left–right flip turns every streak angle θ into 180° − θ. The medians of b, g, h, f, k, a and d (115°–151°) land at 29°–65°, inside the 15°–75° sector that the real data barely uses."],
      ud: ["Unsafe", "a streak has no direction (θ and θ + 180° are the same streak), so an up–down flip also turns θ into 180° − θ and does the same damage as the left–right flip."],
      r90: ["Unsafe", "a 90° turn adds 90° to every streak angle. Classes e and c (about 100°) land at about 10°, an angle where 23%–26% of the real a and d images already are."]
    };
    function target(th, S) {
      if (S.tf === "lr" || S.tf === "ud") return 180 - th;
      if (S.tf === "r90") return th + 90;
      if (S.tf === "r180") return th + 180;
      if (S.tf === "small") return th + S.delta;
      return th;
    }
    const CX = 300, CY = 236, RAD = 168;
    const P = (th, r) => [CX + r * Math.cos(th * Math.PI / 180), CY - r * Math.sin(th * Math.PI / 180)];
    const mod = th => ((th % 180) + 180) % 180;
    // Group labels whose angles are within 4.5° so letters never collide
    function groups(list) {
      const s = list.slice().sort((a, b) => a.th - b.th), out = [];
      s.forEach(it => { const last = out[out.length - 1]; if (last && it.th - last.items[last.items.length - 1].th < 4.5) last.items.push(it); else out.push({ items: [it] }); });
      out.forEach((g, i) => { g.th = g.items.reduce((a, it) => a + it.th, 0) / g.items.length; g.text = g.items.map(it => it.cls).join(", "); g.ring = i > 0 && g.th - out[i - 1].th < 9 && !out[i - 1].ring ? 1 : 0; });
      return out;
    }
    function label(svg, g, r, cls, inner) {
      const rr = r + (inner ? -g.ring * 15 : g.ring * 15), p = P(g.th, rr), right = g.th < 90;
      const anchor = Math.abs(g.th - 90) < 6 ? "middle" : right !== Boolean(inner) ? "start" : "end";
      nnEl("text", { x: p[0], y: p[1] + 4, "text-anchor": anchor, class: cls }, svg, g.text);
    }
    nnShell(root, {
      W: 600, H: 262, stepMs: 90,
      base: { tf: "lr", delta: 5 }, basePreset: "flip",
      presets: { flip: {} },
      fmt: { delta: v => (v > 0 ? "+" : "") + nnNum(v, 0) + "°" },
      onSlide: { delta: { tf: "small" } },
      frames: () => 21,
      render(S, svg) {
        const t = S.frame === null ? 1 : S.frame / 20;
        const moved = MED.map(m => ({ cls: m.cls, th: mod(m.th + t * (target(m.th, S) - m.th)) }));
        const p15 = P(15, RAD), p75 = P(75, RAD);
        nnEl("path", { d: "M" + CX + "," + CY + " L" + p15[0] + "," + p15[1] + " A" + RAD + "," + RAD + " 0 0 0 " + p75[0] + "," + p75[1] + " Z", fill: "#fff6eb", stroke: "#e7b778" }, svg);
        nnEl("path", { d: "M" + (CX - RAD) + "," + CY + " A" + RAD + "," + RAD + " 0 0 1 " + (CX + RAD) + "," + CY, fill: "none", class: "nn-axis" }, svg);
        nnEl("line", { x1: CX - RAD - 8, x2: CX + RAD + 8, y1: CY, y2: CY, class: "nn-axis" }, svg);
        nnEl("text", { x: CX + RAD + 14, y: CY + 4 }, svg, "0°");
        nnEl("text", { x: CX - RAD - 14, y: CY + 4, "text-anchor": "end" }, svg, "180°");
        nnEl("text", { x: CX, y: CY - RAD - 50, "text-anchor": "middle" }, svg, "90°");
        const pm = P(45, 92);
        nnEl("text", { x: pm[0], y: pm[1] + 30, "text-anchor": "middle", class: "nn-val" }, svg, "15°–75°: barely used");
        MED.forEach(m => { const a = P(m.th, RAD + 2), b = P(m.th, RAD + 16); nnEl("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: "#005ab5", "stroke-width": 2.2 }, svg); });
        groups(MED).forEach(g => label(svg, g, RAD + 22, "nn-b nn-train"));
        moved.forEach(m => { const a = P(m.th, RAD - 2), b = P(m.th, RAD - 16); nnEl("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: "#c8102e", "stroke-width": 2.6 }, svg); });
        groups(moved).forEach(g => label(svg, g, RAD - 24, "nn-b nn-noise", true));
        nnEl("text", { x: 20, y: 254, class: "nn-train" }, svg, "outside: Step 1 class medians");
        nnEl("text", { x: 580, y: 254, "text-anchor": "end", class: "nn-noise" }, svg, "inside: after the transformation");
        const fin = MED.map(m => ({ cls: m.cls, th: mod(target(m.th, S)) }));
        const nearest = fin.map(m => { let best = null; MED.forEach(o => { const dd = Math.min(Math.abs(m.th - o.th), 180 - Math.abs(m.th - o.th)); if (!best || dd < best.d) best = { o: o.cls, d: dd }; }); return { cls: m.cls, th: m.th, o: best.o, d: best.d }; });
        const foreign = nearest.filter(n => n.o !== n.cls);
        const dTxt = (S.delta > 0 ? "+" : S.delta < 0 ? "−" : "") + Math.abs(S.delta) + "°";
        const v = S.tf === "small"
          ? (S.delta === 0 ? ["No change", "a turn of 0° leaves every median where it is."]
            : ["Test carefully", "a turn of " + dTxt + " moves every median by " + dTxt + ". Each class is spread over tens of degrees (the middle half of each class spans 24°–42°), so a turn of a few degrees keeps an image inside its own class's spread; whether it helps can only be measured. Keras turns about (15.5, 15.5), not the spectrum centre (16, 16)."])
          : VERDICT[S.tf];
        return {
          notice: "<b>" + v[0] + ":</b> " + v[1],
          readout: (S.tf === "none" ? "Class medians: " : "After the transformation: ") + fin.map(m => m.cls + " " + m.th.toFixed(1) + "°").join(", ") + "." +
            (S.tf === "none" || S.tf === "r180" ? "" : "<br>Classes now nearer to another class's original median than to their own: " + (foreign.length ? foreign.map(n => n.cls + " → " + n.o + " (" + n.d.toFixed(1) + "° away)").join(", ") : "none; every class stays nearest to its own median") + "."),
          step: S.frame === null ? "Press <i>Play</i> to animate the transformation." : "Transformation " + Math.round(t * 100) + "% applied."
        };
      }
    });
  }

  // 10. Label-smoothing explorer (K = 9)
  function initNnSmooth(root) {
    const K = 9, LN9 = Math.log(9);
    const L1 = 40, PT = 36, PB = 206, L2 = 366, R2 = 584, G1 = 12, YMAX = 2.4;
    nnShell(root, {
      W: 600, H: 262, stepMs: 300,
      base: { eps: 0.1, gap: 4.4 }, basePreset: "armd",
      presets: { hard: { eps: 0 }, armd: {}, heavy: { eps: 0.3 }, over: { gap: 10 } },
      fmt: { eps: v => v.toFixed(2), gap: v => v.toFixed(1) },
      frames: () => 25,
      frameShow: S => ({ gap: S.frame * 0.5 }),
      restFrame: S => Math.max(0, Math.min(24, Math.round(S.gap / 0.5))),
      render(S, svg) {
        const gapNow = S.frame === null ? S.gap : S.frame * 0.5;
        const sm = nnSmoothing(S.eps, K);
        const pt = Math.exp(gapNow) / (Math.exp(gapNow) + K - 1), po = 1 / (Math.exp(gapNow) + K - 1);
        const lossS = g => Math.log(Math.exp(g) + K - 1) - sm.qt * g, lossH = g => Math.log(Math.exp(g) + K - 1) - g;
        const Yp = v => PB - v * (PB - PT);
        nnEl("text", { x: L1, y: 18, class: "nn-ink nn-b" }, svg, "target (light) and prediction (dark)");
        nnEl("text", { x: L2 - 10, y: 18, class: "nn-ink nn-b" }, svg, "loss against the logit gap Δ");
        [0, 0.5, 1].forEach(t => { nnEl("line", { x1: L1, x2: L1 + 270, y1: Yp(t), y2: Yp(t), class: "nn-grid" }, svg); nnEl("text", { x: L1 - 6, y: Yp(t) + 4, "text-anchor": "end" }, svg, t.toFixed(1)); });
        NN_CLASSES.forEach((c, k) => {
          const x = L1 + 6 + k * 29, q = k === 6 ? sm.qt : sm.qo, p = k === 6 ? pt : po;
          nnEl("rect", { x, y: Yp(q), width: 20, height: Math.max(0.5, PB - Yp(q)), fill: k === 6 ? "#9bc0e6" : "#d6dce6" }, svg);
          nnEl("rect", { x: x + 6, y: Yp(p), width: 8, height: Math.max(0.5, PB - Yp(p)), fill: k === 6 ? "#005ab5" : "#4a5568" }, svg);
          nnEl("text", { x: x + 10, y: PB + 15, "text-anchor": "middle", class: k === 6 ? "nn-b nn-train" : "" }, svg, c);
        });
        nnEl("line", { x1: L1, x2: L1 + 270, y1: PB, y2: PB, class: "nn-axis" }, svg);
        nnEl("text", { x: L1, y: PB + 34 }, svg, "label g: target " + sm.qt.toFixed(4) + ", others " + sm.qo.toFixed(4));
        const X = g => L2 + g / G1 * (R2 - L2), Y = v => PB - Math.min(v, YMAX) / YMAX * (PB - PT);
        nnAxisY(svg, L2, R2, [0, 0.5, 1, 1.5, 2], Y, v => v.toFixed(1));
        nnEl("line", { x1: L2, x2: R2, y1: PB, y2: PB, class: "nn-axis" }, svg);
        nnEl("line", { x1: L2, x2: L2, y1: PT, y2: PB, class: "nn-axis" }, svg);
        [0, 3, 6, 9, 12].forEach(g => nnEl("text", { x: X(g), y: PB + 15, "text-anchor": "middle" }, svg, String(g)));
        nnEl("text", { x: R2, y: PB + 34, "text-anchor": "end" }, svg, "logit gap Δ");
        const gs = Array.from({ length: 121 }, (_, i) => i * 0.1), gc = nnClip(svg, "nnls" + (++nnUid), L2, PT - 2, R2 - L2, PB - PT + 4);
        nnEl("polyline", { points: nnPts(gs, gs.map(lossH), X, Y), fill: "none", stroke: "#4a5568", "stroke-width": 2 }, gc);
        nnEl("polyline", { points: nnPts(gs, gs.map(lossS), X, Y), fill: "none", stroke: "#005ab5", "stroke-width": 2.6 }, gc);
        if (isFinite(sm.gap) && sm.gap <= G1) {
          nnEl("line", { x1: X(sm.gap), x2: X(sm.gap), y1: Y(sm.floor), y2: PB, stroke: "#005ab5", "stroke-dasharray": "3,3" }, svg);
          nnEl("text", { x: X(sm.gap), y: Y(sm.floor) - 9, "text-anchor": "middle", class: "nn-train nn-b nn-halo" }, svg, "best Δ " + sm.gap.toFixed(2));
        }
        nnEl("circle", { cx: X(gapNow), cy: Y(lossS(gapNow)), r: 5, fill: "#005ab5", stroke: "#fff", "stroke-width": 1.5 }, svg);
        nnEl("circle", { cx: X(gapNow), cy: Y(lossH(gapNow)), r: 4.5, fill: "#4a5568", stroke: "#fff", "stroke-width": 1.5 }, svg);
        nnEl("text", { x: L2 + 6, y: PB + 50 }, svg, "grey: hard target · blue: smoothed");
        const e2 = S.eps.toFixed(2), d1 = gapNow.toFixed(1), Ls = lossS(gapNow), Lh = lossH(gapNow);
        let notice;
        if (!isFinite(sm.gap)) notice = "ε = 0 (hard target): 1 on the label, 0 on every other class. At gap Δ = " + d1 + " the network gives the label " + pt.toFixed(4) + " and the loss is " + Lh.toFixed(4) + ". There is no best gap: the loss keeps falling towards 0 as Δ grows, so training keeps asking for more confidence.";
        else if (gapNow === 0) notice = "With ε = " + e2 + " the target is " + sm.qt.toFixed(4) + " on the label. At gap Δ = 0 all nine classes get " + pt.toFixed(4) + ", so both losses are ln 9 = " + LN9.toFixed(4) + " and training pushes the gap up.";
        else {
          const side = Ls - sm.floor < 5e-5 ? "about what the target asks for: the smoothed loss " + Ls.toFixed(4) + " is at its lowest value (best Δ = " + sm.gap.toFixed(2) + ")."
            : pt > sm.qt ? "more than the target asks for: the smoothed loss is " + Ls.toFixed(4) + ", above its lowest value " + sm.floor.toFixed(4) + " (at Δ = " + sm.gap.toFixed(2) + "), so training pushes the gap back down."
            : "less than the target asks for: the smoothed loss is " + Ls.toFixed(4) + ", above its lowest value " + sm.floor.toFixed(4) + " (at Δ = " + sm.gap.toFixed(2) + "), so training pushes the gap up.";
          notice = "With ε = " + e2 + " the target is " + sm.qt.toFixed(4) + " on the label and " + sm.qo.toFixed(4) + " on each other class. At gap Δ = " + d1 + " the network gives the label " + pt.toFixed(4) + ", " + side + " The hard-target loss is " + Lh.toFixed(4) + " and would keep rewarding a larger gap.";
        }
        return {
          notice,
          readout: (isFinite(sm.gap) ? "Best logit gap " + sm.gap.toFixed(4) + " (= ln(1 + 9(1 − ε)/ε)); lowest possible smoothed loss " + sm.floor.toFixed(4) + " (H(q), the entropy of the smoothed target). " : "") +
            "Training signal on the labelled class's logit (prediction minus target, p − q) = " + nnNum(pt - sm.qt, 4) + (pt - sm.qt > 0 ? ": it pushes the gap back down." : ": it pushes the gap up."),
          step: S.frame === null ? "Press <i>Play</i> to grow Δ from 0 to 12." : "<b>Δ = " + gapNow.toFixed(1) + "</b>"
        };
      }
    });
  }

  /* =====================================================================
     16c. STEP 4 LABS (step-4.html): STALE EMA vs PRECISEBN SCRUBBER AND PARETO TOLERANCE EXPLORER
     Both plots reuse the Step 2 helpers: 1 SVG unit = 1 CSS px of .s2-plot, a 560 px floor, and
     sideways scrolling on phones, so 11 px labels stay 11 px.
     ===================================================================== */

  // Source: artifacts/runs/s4_2x2_bn_s0.npz (validation under Keras's moving statistics) and
  // artifacts/runs/s4_pbn_2x2_bn_s0.npz (validation under PreciseBN), seed 0, epochs 1-45.
  // Both runs hold the same weights at every epoch: history_accuracy and history_loss are identical.
  const STEP4_PBN = {
    // history_accuracy (%), training-mode BatchNorm on the training batches
    train: [72.59, 82.49, 84.10, 85.46, 86.43, 87.25, 87.96, 88.53, 88.65, 89.38, 89.68, 89.86, 90.39, 90.24, 90.63,
      91.19, 91.24, 91.56, 91.66, 92.34, 92.71, 93.14, 93.44, 94.24, 94.26, 94.77, 95.29, 95.52, 96.09, 96.51,
      97.02, 97.61, 97.28, 97.44, 98.31, 98.39, 98.66, 98.96, 98.79, 98.81, 99.08, 99.16, 99.15, 99.10, 99.30],
    // history_val_accuracy (%) of the stale-EMA run
    ema: [19.48, 61.93, 43.40, 48.18, 47.73, 60.24, 56.69, 57.40, 70.01, 70.64, 69.95, 58.15, 69.88, 56.55, 58.51,
      61.91, 68.41, 64.95, 65.62, 67.26, 67.53, 70.81, 71.21, 68.77, 68.75, 64.46, 61.62, 55.09, 57.24, 64.10,
      65.75, 74.94, 65.99, 68.77, 53.02, 54.75, 67.41, 68.08, 76.99, 71.95, 75.77, 70.06, 78.88, 75.54, 75.28],
    // history_val_accuracy (%) of the PreciseBN run
    pbn: [81.19, 82.67, 82.61, 83.14, 82.70, 83.74, 83.25, 83.50, 83.65, 83.52, 83.74, 83.67, 83.41, 83.59, 84.01,
      83.47, 82.96, 83.90, 83.87, 83.14, 83.85, 83.59, 83.61, 83.07, 83.76, 83.19, 82.45, 82.94, 82.41, 82.10,
      82.96, 83.07, 82.19, 82.21, 81.47, 82.12, 82.01, 82.39, 83.21, 82.56, 83.21, 83.10, 83.01, 82.25, 82.47],
    // history_train_tau_acc of the PreciseBN run as exact counts of the 1,050 training images above τ
    tauK: [112, 116, 122, 125, 136, 158, 161, 150, 143, 156, 161, 145, 165, 196, 198, 200, 223, 222, 253, 250,
      275, 339, 374, 362, 426, 429, 433, 479, 517, 582, 655, 747, 651, 761, 774, 744, 752, 794, 840, 895,
      889, 871, 921, 880, 902],
    tauN: 1050,
    // Logged stale-EMA run (experiments.csv, s4_2x2_bn_s0): best epoch 83 of 113, where train_tau_acc = 100%
    emaStop: { epoch: 83, of: 113, val: 83.45, tau: 100 }
  };

  function initStep4PbnProbe(root) {
    const host = root.querySelector(".s2-plot");
    const svg = host.querySelector("svg");
    const readout = root.querySelector(".widget-readout");
    const slider = root.querySelector('[data-s4p="epoch"]');
    const epochOut = root.querySelector('[data-s4p-out="epoch"]');
    const playBtn = root.querySelector("[data-s4p-play]");
    const jumpBtns = Array.from(root.querySelectorAll("[data-s4p-epoch]"));
    const showBtns = Array.from(root.querySelectorAll("[data-s4p-show]"));
    const resetBtn = root.querySelector(".btn-reset");
    const D = STEP4_PBN, N = D.train.length, STEP_MS = 240, CHANCE = 100 / 9;
    const tau = D.tauK.map(k => k / D.tauN * 100);
    // Early stopping keeps the first epoch with the highest score (Keras needs a strict improvement)
    const firstMax = (arr, n) => { let b = 0; for (let k = 1; k < n; k++) if (arr[k] > arr[b]) b = k; return b; };
    const PEAK = firstMax(D.pbn, N) + 1;
    const S = { epoch: PEAK, show: { ema: true, pbn: true, tau: true }, playing: false };
    const geo = { xe: null, L: 0, R1: 0 };
    let timer = 0;
    const f2 = v => v.toFixed(2) + "%";
    const ppTxt = v => (v < 0 ? "−" : "+") + Math.abs(v).toFixed(2) + " pp";

    function renderSvg() {
      const H = 296, W = s2Frame(svg, host, 560, H);
      const L = 54, T = 38, B = 246, R = W - 14, STUB = 64, R1 = R - STUB - 18;
      const xe = e => L + 10 + (e - 1) / (N - 1) * (R1 - L - 20);
      const ys = v => B - v / 100 * (B - T);
      const xStop = R - STUB / 2;
      const e = S.epoch, i = e - 1, sh = S.show;
      geo.xe = xe; geo.L = L; geo.R1 = R1;

      // Grid and y ticks every 20%; the chance level gets its own orange tick
      for (let v = 0; v <= 100; v += 20) {
        s2El("line", { x1: L, x2: R1, y1: ys(v), y2: ys(v), class: "s2-grid" }, svg);
        s2El("line", { x1: R1 + 18, x2: R, y1: ys(v), y2: ys(v), class: "s2-grid" }, svg);
        s2El("text", { x: L - 6, y: ys(v) + 4, "text-anchor": "end" }, svg, v + "%");
      }
      if (sh.tau) {
        s2El("line", { x1: L, x2: R1, y1: ys(CHANCE), y2: ys(CHANCE), class: "s4p-chance" }, svg);
        s2El("text", { x: L - 6, y: ys(CHANCE) + 4, "text-anchor": "end", class: "s4p-t-tau" }, svg, "11.1%");
      }
      [1, 5, 10, 15, 20, 25, 30, 35, 40, 45].forEach(t => {
        s2El("line", { x1: xe(t), x2: xe(t), y1: B, y2: B + 4, class: "s2-axis" }, svg);
        s2El("text", { x: xe(t), y: B + 16, "text-anchor": "middle" }, svg, String(t));
      });
      s2El("line", { x1: L, x2: R1, y1: B, y2: B, class: "s2-axis" }, svg);
      s2El("line", { x1: L, x2: L, y1: T, y2: B, class: "s2-axis" }, svg);
      // Broken axis: epochs 46-82 are skipped; the stub shows the stale-EMA run's early-stopping pick
      s2El("line", { x1: R1 + 18, x2: R, y1: B, y2: B, class: "s2-axis" }, svg);
      [R1 + 6, R1 + 12].forEach(x => s2El("line", { x1: x - 3, x2: x + 3, y1: B + 5, y2: B - 5, class: "s2-axis" }, svg));
      s2El("line", { x1: xStop, x2: xStop, y1: B, y2: B + 4, class: "s2-axis" }, svg);
      s2El("text", { x: xStop, y: B + 16, "text-anchor": "middle" }, svg, String(D.emaStop.epoch));
      s2El("text", { x: (L + R1) / 2, y: B + 38, "text-anchor": "middle", class: "s2-title" }, svg, "epoch");
      const yc = (T + B) / 2;
      s2El("text", { x: 14, y: yc, "text-anchor": "middle", transform: "rotate(-90 14 " + yc + ")", class: "s2-title" }, svg, "accuracy");
      s2El("text", { x: xStop, y: T - 14, "text-anchor": "middle", class: "s4p-t-ema" }, svg, "red's pick");

      // PreciseBN peak: the epoch early stopping keeps when validation measures the current weights
      if (sh.pbn) {
        s2El("line", { x1: xe(PEAK), x2: xe(PEAK), y1: T - 8, y2: B, class: "s4p-peak" }, svg);
        s2El("text", { x: xe(PEAK), y: T - 14, "text-anchor": "middle", class: "s4p-t-pbn" }, svg, "PreciseBN peak · epoch " + PEAK);
      }

      // Curves: solid up to the cursor, faded after it
      const pts = (arr, a, b) => arr.slice(a, b).map((v, k) => xe(a + k + 1).toFixed(1) + "," + ys(v).toFixed(1)).join(" ");
      const series = (arr, cls) => {
        s2El("polyline", { points: pts(arr, 0, e), class: "s4p-line s4p-" + cls }, svg);
        if (e < N) s2El("polyline", { points: pts(arr, i, N), class: "s4p-line s4p-future s4p-" + cls }, svg);
      };
      if (sh.tau) series(tau, "tau");
      if (sh.ema) series(D.ema, "ema");
      series(D.train, "train");
      if (sh.pbn) series(D.pbn, "pbn");

      // Stub: the stale-EMA run kept epoch 83, after every random label was memorised
      if (sh.tau) {
        s2El("circle", { cx: xStop, cy: ys(D.emaStop.tau), r: 4.5, class: "s4p-dot s4p-d-tau" }, svg);
        s2El("text", { x: xStop, y: ys(D.emaStop.tau) + 17, "text-anchor": "middle", class: "s4p-t-tau" }, svg, D.emaStop.tau + "%");
      }
      if (sh.ema) {
        s2El("circle", { cx: xStop, cy: ys(D.emaStop.val), r: 5, class: "s4p-dot s4p-d-ema" }, svg);
        s2El("text", { x: xStop, y: ys(D.emaStop.val) + 18, "text-anchor": "middle", class: "s4p-t-ema" }, svg, f2(D.emaStop.val));
      }

      // Best epoch so far under each scoring (what early stopping would restore if training ended now)
      const cx = xe(e);
      if (sh.ema) { const b = firstMax(D.ema, e); if (b !== i) s2El("circle", { cx: xe(b + 1), cy: ys(D.ema[b]), r: 7, class: "s4p-best s4p-best-ema" }, svg); }
      if (sh.pbn) { const b = firstMax(D.pbn, e); if (b !== i) s2El("circle", { cx: xe(b + 1), cy: ys(D.pbn[b]), r: 7, class: "s4p-best s4p-best-pbn" }, svg); }

      // Cursor, the EMA's measurement error as a red span, and the four values at the cursor
      s2El("line", { x1: cx, x2: cx, y1: T, y2: B, class: "s4p-cursor" }, svg);
      if (sh.ema && sh.pbn) s2El("line", { x1: cx, x2: cx, y1: ys(D.pbn[i]), y2: ys(D.ema[i]), class: "s4p-gap" }, svg);
      const items = [];
      if (sh.pbn) items.push({ v: D.pbn[i], cls: "pbn", text: "PreciseBN " + f2(D.pbn[i]) });
      items.push({ v: D.train[i], cls: "train", text: "train " + f2(D.train[i]) });
      if (sh.ema) items.push({ v: D.ema[i], cls: "ema", text: "stale EMA " + f2(D.ema[i]) + (sh.pbn ? " (" + ppTxt(D.ema[i] - D.pbn[i]) + ")" : "") });
      if (sh.tau) items.push({ v: tau[i], cls: "tau", text: "random labels " + tau[i].toFixed(1) + "%" });

      // Badges: measured widths, placed on whichever side of the cursor has room, stacked without overlap
      const BH = 18, GAP = BH + 4;
      const probe = s2El("text", { x: 0, y: 0, class: "s4p-btext" }, svg, "");
      items.forEach(it => { probe.textContent = it.text; it.w = probe.getComputedTextLength() + 12; it.y = ys(it.v); });
      probe.remove();
      const maxW = Math.max.apply(null, items.map(it => it.w));
      const right = cx + 14 + maxW <= R1 - 2;
      items.sort((a, b) => a.y - b.y);
      let lim = -Infinity;
      items.forEach(it => { it.by = Math.max(it.y, lim + GAP); lim = it.by; });
      lim = B - BH / 2;
      for (let k = items.length - 1; k >= 0; k--) { items[k].by = Math.min(items[k].by, lim); lim = items[k].by - GAP; }
      lim = T + BH / 2;
      items.forEach(it => { it.by = Math.max(it.by, lim); lim = it.by + GAP; });
      items.forEach(it => {
        const x0 = right ? cx + 14 : cx - 14 - it.w;
        s2El("line", { x1: cx, y1: it.y, x2: right ? x0 : x0 + it.w, y2: it.by, class: "s4p-leader s4p-k-" + it.cls }, svg);
      });
      items.forEach(it => s2El("circle", { cx, cy: it.y, r: 4.5, class: "s4p-dot s4p-d-" + it.cls }, svg));
      items.forEach(it => {
        const x0 = right ? cx + 14 : cx - 14 - it.w;
        const g = s2El("g", { class: "s4p-badge s4p-k-" + it.cls }, svg);
        s2El("rect", { x: x0, y: it.by - BH / 2, width: it.w, height: BH, rx: 4 }, g);
        s2El("text", { x: x0 + 6, y: it.by + 4, class: "s4p-btext s4p-t-" + it.cls }, g, it.text);
      });
    }

    function diagnose(i) {
      const gap = D.pbn[i] - D.ema[i], e = i + 1, t = tau[i].toFixed(1) + "%";
      let a;
      if (i === 0) {
        a = "The weights already score " + f2(D.pbn[0]) + " when BatchNorm normalises with statistics of the current weights, but Keras's moving averages (momentum 0.99) still carry activations of the random initial weights, so the same weights score " + f2(D.ema[0]) + ".";
      } else {
        const dE = D.ema[i] - D.ema[i - 1], dP = D.pbn[i] - D.pbn[i - 1];
        const size = gap >= 15 ? "lag far behind the weights Adam has moved" : gap >= 8 ? "still lag the weights" : "happen to land close to the current weights this epoch";
        a = "The moving averages " + size + ", so the stale score is off by " + gap.toFixed(2) + " pp. Since epoch " + (e - 1) + " it moved " + ppTxt(dE) + " while PreciseBN moved " + ppTxt(dP) + ": the swings come from the statistics, not the model.";
      }
      let m;
      if (e < PEAK) m = "This is before the PreciseBN peak at epoch " + PEAK + ", and only " + t + " of the random-label images are memorised (chance is 11.1%).";
      else if (e === PEAK) m = "This is the PreciseBN peak, the best validation accuracy of the run, with only " + t + " of the random labels memorised.";
      else m = "Past the peak, memorised random labels have risen to " + t + " (" + tau[PEAK - 1].toFixed(1) + "% at epoch " + PEAK + ") while PreciseBN validation sits " + (D.pbn[PEAK - 1] - D.pbn[i]).toFixed(2) + " pp below its peak: extra fitting now goes into labels that cannot transfer.";
      return a + " " + m;
    }

    function renderText() {
      const e = S.epoch, i = e - 1;
      const bE = firstMax(D.ema, e), bP = firstMax(D.pbn, e);
      const kpi = (cls, label, value, note) =>
        "<div class='s4-kpi s4-kpi-" + cls + "'><span class='s4-kpi-l'>" + label + "</span><b>" + value + "</b><span class='s4-kpi-n'>" + note + "</span></div>";
      readout.innerHTML =
        "<div class='s4-kpis'>" +
          kpi("train", "Training accuracy", f2(D.train[i]), "the same for both scores (same weights)") +
          kpi("ema", "Validation accuracy, stale EMA", f2(D.ema[i]), "scored with Keras's running averages") +
          kpi("pbn", "Validation accuracy, PreciseBN", f2(D.pbn[i]), "statistics recomputed on 80 training batches") +
          kpi("gap", "Measuring error of the stale score", (D.pbn[i] - D.ema[i]).toFixed(2) + " pp", "PreciseBN minus stale EMA, in percentage points") +
          kpi("tau", "Random labels memorised", D.tauK[i] + " / 1,050 = " + tau[i].toFixed(1) + "%", "of the 1,050 random-label training images, how many the model now gets right") +
        "</div>" +
        "<p><b>Epoch " + e + ":</b> " + diagnose(i) + "</p>" +
        "<p><b>If training stopped here,</b> early stopping would restore epoch " + (bP + 1) + " (" + f2(D.pbn[bP]) + ") under PreciseBN but epoch " + (bE + 1) + " (" + f2(D.ema[bE]) + ") under the stale EMA. " +
        "In the real runs (patience 30), PreciseBN stopped at epoch 45 and kept epoch " + PEAK + " (" + f2(D.pbn[PEAK - 1]) + ", " + tau[PEAK - 1].toFixed(1) + "% of random labels memorised). The stale-EMA run missed epoch " + PEAK + " completely (it scored " + f2(D.ema[PEAK - 1]) + " there), ran to epoch " + D.emaStop.of + ", and kept epoch " + D.emaStop.epoch + " (" + f2(D.emaStop.val) + ", " + D.emaStop.tau + "% memorised).</p>";
      const memo = e < PEAK ? "Only " + tau[i].toFixed(1) + "% of the random-label training images are memorised so far."
        : e === PEAK ? "Only " + tau[i].toFixed(1) + "% of the random labels are memorised: this is the best epoch of the run."
        : tau[i].toFixed(1) + "% of the random-label training images are now memorised (" + tau[PEAK - 1].toFixed(1) + "% at epoch " + PEAK + "), while the green score is " + (D.pbn[PEAK - 1] - D.pbn[i]).toFixed(2) + " pp below its peak.";
      setNotice(root, "<b>Epoch " + e + ":</b> the same weights score <b>" + f2(D.pbn[i]) + "</b> with PreciseBN but " + f2(D.ema[i]) + " with the stale moving averages, so the red score under-reports the model by <b>" +
        (D.pbn[i] - D.ema[i]).toFixed(2) + " pp</b>. " + memo);
    }

    function sync() {
      slider.value = String(S.epoch);
      epochOut.textContent = String(S.epoch);
      s2Press(jumpBtns, b => Number(b.dataset.s4pEpoch) === S.epoch);
      s2Press(showBtns, b => S.show[b.dataset.s4pShow]);
      playBtn.disabled = s2ReduceMQ.matches;
      playBtn.textContent = S.playing ? "Pause" : "Play";
      playBtn.setAttribute("aria-pressed", String(S.playing));
    }
    function renderAll() { renderSvg(); renderText(); sync(); }
    function stop() { S.playing = false; clearTimeout(timer); timer = 0; }
    function setEpoch(e) {
      e = Math.min(N, Math.max(1, Math.round(e)));
      if (e === S.epoch) return;
      S.epoch = e;
      renderAll();
    }
    function tick() {
      if (!S.playing) return;
      if (S.epoch >= N) { stop(); sync(); return; }
      setEpoch(S.epoch + 1);
      timer = setTimeout(tick, STEP_MS);
    }

    slider.addEventListener("input", () => { stop(); setEpoch(Number(slider.value)); sync(); });
    jumpBtns.forEach(b => b.addEventListener("click", () => { stop(); setEpoch(Number(b.dataset.s4pEpoch)); sync(); }));
    showBtns.forEach(b => b.addEventListener("click", () => { const k = b.dataset.s4pShow; S.show[k] = !S.show[k]; renderAll(); }));
    playBtn.addEventListener("click", () => {
      if (S.playing) { stop(); sync(); return; }
      if (s2ReduceMQ.matches) return;
      S.playing = true;
      if (S.epoch >= N) S.epoch = 0;
      tick();
    });
    if (resetBtn) resetBtn.addEventListener("click", () => { stop(); S.epoch = PEAK; S.show = { ema: true, pbn: true, tau: true }; renderAll(); });
    const epochAt = ev => {
      const r = svg.getBoundingClientRect(), x = ev.clientX - r.left;
      if (x < geo.L || x > geo.R1) return null;
      return 1 + (x - geo.xe(1)) / (geo.xe(N) - geo.xe(1)) * (N - 1);
    };
    host.addEventListener("pointermove", ev => {
      if (S.playing || (ev.pointerType !== "mouse" && !ev.buttons)) return;
      const e = epochAt(ev);
      if (e !== null) setEpoch(e);
    });
    host.addEventListener("pointerdown", ev => { const e = epochAt(ev); if (e !== null) { stop(); setEpoch(e); sync(); } });
    host.addEventListener("keydown", ev => {
      const step = { ArrowLeft: -1, ArrowRight: 1, PageDown: -5, PageUp: 5 }[ev.key];
      if (step === undefined && ev.key !== "Home" && ev.key !== "End") return;
      ev.preventDefault();
      stop();
      setEpoch(ev.key === "Home" ? 1 : ev.key === "End" ? N : S.epoch + step);
      sync();
    });
    s2ReduceMQ.addEventListener("change", () => { if (s2ReduceMQ.matches) stop(); sync(); });
    s2Observe(host, renderSvg);
    root.s4pState = S;
    renderAll();
  }

  // Source: artifacts/step4_timing.csv (five-seed means and SDs at full precision; 21 interleaved rounds,
  // whole validation split at batch 256, ms per image), artifacts/step4_timing_rounds.csv (CPU quartiles,
  // np.percentile 25/75), and artifacts/experiments.csv (paired gap vs grid_s3_w32_c2 over seeds 0-4,
  // mean ± SE of the five differences).
  const STEP4_MODELS = [
    { id: "grid_s3_w16_c1", family: "plain", role: "", arch: "plain CoordConv, 3 stages, width 16, 1 conv per stage", params: 24313, flops: 5958839, val: 82.25233229675698, sd: 0.5356355198483965, cpu: 0.011592398044965195, q1: 0.011144800090111224, q3: 0.012639090404722688, iqr: 0.0014942903146114642, gpu: 0.004870362283948682, gap: -2.2256774766770326, gapSe: 0.20948024438653523 },
    { id: "grid_s4_w16_c1", family: "plain", role: "", arch: "plain CoordConv, 4 stages, width 16, 1 conv per stage", params: 98745, flops: 8323383, val: 82.77210128831629, sd: 0.4708284730349616, cpu: 0.013819995999843277, q1: 0.013098248114003848, q3: 0.015542392715354963, iqr: 0.0024441446013511153, gpu: 0.005157161485024172, gap: -1.7059084851177264, gapSe: 0.23141388743916422 },
    { id: "anchor_r5", family: "plain", role: "", arch: "Step 3 anchor: plain CoordConv, 3 stages, width 32, 1 conv per stage", params: 94697, flops: 21352759, val: 83.35850733007553, sd: 0.40818781819715183, cpu: 0.023914003109091687, q1: 0.02314465371056107, q3: 0.02672586183735802, iqr: 0.0035812081267969503, gpu: 0.008289529097305593, gap: -1.1195024433585066, gapSe: 0.17470263973554626 },
    { id: "explore_res_s3_w16", family: "residual", role: "Compact", arch: "BatchNorm-free residual, 3 stages, width 16", params: 75545, flops: 20855991, val: 83.47401155042203, sd: 0.2053891826844387, cpu: 0.02510046490471912, q1: 0.024334765661153893, q3: 0.027455976676878113, iqr: 0.0031212110157242193, gpu: 0.010199811195177683, gap: -1.0039982230119948, gapSe: 0.11225480913810058 },
    { id: "pbn_2x2_bn", family: "bn", role: "", arch: "2 × 2 corner: plain + BatchNorm, PreciseBN validation", params: 288905, flops: 78150583, val: 83.69169258107507, sd: 0.28463027062889756, cpu: 0.08643275166611195, q1: 0.08244430253185271, q3: 0.09425456774979996, iqr: 0.011810265217947244, gpu: 0.017578845623305944, gap: -0.786317192358954, gapSe: 0.15700219499842183 },
    { id: "pbn_2x2_bn_res", family: "bn", role: "", arch: "2 × 2 corner: residual + BatchNorm, PreciseBN validation", params: 299721, flops: 80683255, val: 83.91825855175477, sd: 0.36464804885344304, cpu: 0.10648541581561592, q1: 0.1047161628154929, q3: 0.11722902110267865, iqr: 0.012512858287185749, gpu: 0.024486808974892877, gap: -0.5597512216792522, gapSe: 0.17733748250743933 },
    { id: "pbn_resnet20_w40", family: "bn", role: "", arch: "CIFAR-style ResNet-20, width 40, BatchNorm, PreciseBN validation", params: 1693209, flops: 508821863, val: 84.3269657929809, sd: 0.26450423183659116, cpu: 0.5403920706346896, q1: 0.5368989695707633, q3: 0.574710968235019, iqr: 0.037811998664255664, gpu: 0.12472857752141428, gap: -0.1510439804531316, gapSe: 0.10332921678909782 },
    { id: "2x2_res", family: "residual", role: "", arch: "2 × 2 corner: BatchNorm-free residual, 3 stages, width 32, 2 convs per stage", params: 299049, flops: 80507191, val: 84.39804531319413, sd: 0.46635356630868813, cpu: 0.08785499266863055, q1: 0.08574421990375058, q3: 0.09330312150228179, iqr: 0.007558901598531204, gpu: 0.021680821634118243, gap: -0.0799644602398919, gapSe: 0.22096543963475673 },
    { id: "grid_s3_w64_c2", family: "plain", role: "", arch: "plain CoordConv, 3 stages, width 64, 2 convs per stage", params: 1148297, flops: 307059255, val: 84.45135495335407, sd: 0.3408709296584354, cpu: 0.2645933282971097, q1: 0.25633941892343554, q3: 0.27283481785679287, iqr: 0.01649539893335733, gpu: 0.044823152374806975, gap: -0.026654820079963226, gapSe: 0.17705904383278231 },
    { id: "grid_s3_w32_c2", family: "plain", role: "Main", arch: "plain CoordConv, 3 stages, width 32, 2 convs per stage", params: 288457, flops: 78033207, val: 84.47800977343402, sd: 0.11150511237681644, cpu: 0.08136787316847761, q1: 0.07977782807429062, q3: 0.0857482132376124, iqr: 0.005970385163321781, gpu: 0.01740724722155991, gap: 0, gapSe: 0 },
    { id: "pbn_xcep_l", family: "xception", role: "Ceiling", arch: "mini-Xception (large): depthwise separable convolutions, BatchNorm, PreciseBN validation", params: 2147385, flops: 522571255, val: 84.78009773434029, sd: 0.23370516992559087, cpu: 0.8900693733911407, q1: 0.8556607629942365, q3: 0.9180808856064027, iqr: 0.06242012261216612, gpu: 0.1745515148843126, gap: 0.30208796090626544, gapSe: 0.09011756008485501 }
  ];
  const STEP4_FAMILY = { plain: "plain CoordConv", residual: "residual", bn: "BatchNorm (PreciseBN)", xception: "mini-Xception" };

  // The cheapest model inside the tolerance band on one cost axis. Parameters and FLOPs are exact
  // counts. CPU follows the project's timing rule (04_capacity.ipynb, item 17): the fastest median
  // wins unless another model's median lies within the larger of the two IQRs; such ties go to
  // fewer trainable parameters.
  function step4Winner(models, axis) {
    if (axis !== "cpu") return { model: models.reduce((b, m) => (m[axis] < b[axis] ? m : b)), fastest: null, tied: [] };
    const fastest = models.reduce((b, m) => (m.cpu < b.cpu ? m : b));
    const tied = models.filter(m => Math.abs(m.cpu - fastest.cpu) <= Math.max(fastest.iqr, m.iqr));
    const model = tied.reduce((b, m) => (m.params < b.params || (m.params === b.params && m.cpu < b.cpu) ? m : b));
    return { model, fastest, tied };
  }

  function initStep4Pareto(root) {
    const host = root.querySelector(".s2-plot");
    const svg = host.querySelector("svg");
    const readout = root.querySelector(".widget-readout");
    const note = root.querySelector(".s4x-note");
    const slider = root.querySelector('[data-s4x="tol"]');
    const tolOut = root.querySelector('[data-s4x-out="tol"]');
    const axisBtns = Array.from(root.querySelectorAll("[data-s4x-axis]"));
    const presetBtns = Array.from(root.querySelectorAll("[data-s4x-x]"));
    const resetBtn = root.querySelector(".btn-reset");
    const M = STEP4_MODELS;
    const CEIL = M.reduce((b, m) => (m.val > b.val ? m : b));
    const MAIN = M.find(m => m.role === "Main");
    const byId = id => M.find(m => m.id === id);
    const AX = {
      params: { name: "trainable parameters", btn: "Params", lo: 17000, hi: 3.3e6, ticks: [3e4, 1e5, 3e5, 1e6, 3e6],
        tick: v => (v >= 1e6 ? v / 1e6 + "M" : v / 1e3 + "k"), val: m => s2Int(m.params), unit: "" },
      flops: { name: "FLOPs per image", btn: "FLOPs", lo: 4.2e6, hi: 7.8e8, ticks: [1e7, 3e7, 1e8, 3e8],
        tick: v => v / 1e6 + "M", val: m => (m.flops / 1e6).toFixed(1) + " M", unit: "" },
      cpu: { name: "CPU latency (ms per image)", btn: "CPU", lo: 0.0092, hi: 1.12, ticks: [0.01, 0.03, 0.1, 0.3, 1],
        tick: v => String(v), val: m => m.cpu.toFixed(4) + " ms", unit: "ms" }
    };
    const A_LO = 81.8, A_HI = 85.0;
    const BASE = { axis: "params", tol: 0.5, sel: "grid_s3_w32_c2" };
    const S = { axis: BASE.axis, tol: BASE.tol, sel: BASE.sel };
    let tween = null;

    const inBand = m => m.val >= CEIL.val - S.tol - 1e-9;
    const band = () => M.filter(inBand);
    const label = m => m.id + (m.role ? " · " + m.role : "");
    const ratio = (a, b) => (a / b).toFixed(1) + "×";
    const pp2 = v => (v < 0 ? "−" : v > 0 ? "+" : "") + Math.abs(v).toFixed(2);
    // Cost relative to the main model, phrased so that ratios below 1 stay readable
    const vsMain = (m, k, less) => {
      if (m === MAIN) return "the main model";
      const r = m[k] / MAIN[k];
      return r >= 1 ? ratio(m[k], MAIN[k]) + " the main model" : (1 / r).toFixed(1) + "× " + less + " than the main model";
    };
    // Normalised log position on an axis, in [0, 1]
    const u = (m, axis) => { const a = AX[axis]; return (Math.log(m[axis]) - Math.log(a.lo)) / (Math.log(a.hi) - Math.log(a.lo)); };

    // Marker shape by family, drawn at (x, y) with half-size r
    function marker(parent, fam, x, y, r, cls) {
      if (fam === "residual") return s2El("rect", { x: x - r * 0.9, y: y - r * 0.9, width: r * 1.8, height: r * 1.8, class: cls }, parent);
      if (fam === "bn") return s2El("path", { d: "M" + x + "," + (y - r * 1.2) + " L" + (x + r * 1.2) + "," + y + " L" + x + "," + (y + r * 1.2) + " L" + (x - r * 1.2) + "," + y + " Z", class: cls }, parent);
      if (fam === "xception") return s2El("path", { d: "M" + x + "," + (y - r * 1.2) + " L" + (x + r * 1.15) + "," + (y + r * 0.85) + " L" + (x - r * 1.15) + "," + (y + r * 0.85) + " Z", class: cls }, parent);
      return s2El("circle", { cx: x, cy: y, r, class: cls }, parent);
    }

    // Greedy label placement: each label tries positions around its marker (nearest first, then with a
    // leader line) and keeps the one that overlaps the fewest labels, markers, and fixed obstacles;
    // lines in `soft` (band edges, quartile bars) cost less than a marker but more than distance.
    function placeLabels(items, bounds, fixed, soft) {
      const boxes = items.map(it => ({ x0: it.cx - it.r - 2, x1: it.cx + it.r + 2, y0: it.cy - it.r - 2, y1: it.cy + it.r + 2 }));
      const placed = [];
      const hits = (b, list) => list.reduce((n, q) => n + (b.x0 < q.x1 && b.x1 > q.x0 && b.y0 < q.y1 && b.y1 > q.y0 ? 1 : 0), 0);
      const probe = s2El("text", { x: 0, y: 0, class: "s4x-lab" }, svg, "");
      items.forEach(it => {
        probe.setAttribute("class", "s4x-lab" + (it.bold ? " s4x-lab-b" : ""));
        probe.textContent = it.text;
        const w = probe.getComputedTextLength() + 2, d = it.r + 4;
        const opts = [];
        // Same-row positions start beyond the marker's own quartile bar; rings 1-2 get a leader line
        [0, 1, 2].forEach(ring => {
          const far = ring * 16;
          opts.push([d + far + (it.padR || 0), 4, "start", ring], [-d - far - (it.padL || 0), 4, "end", ring], [0, -d - 4 - far, "middle", ring], [0, d + 11 + far, "middle", ring]);
          [-1, 1].forEach(s => {
            opts.push([d + far, 4 + s * (14 + far), "start", ring], [-d - far, 4 + s * (14 + far), "end", ring]);
            opts.push([s * (w / 2 + 4 + far), -d - 4 - far, "middle", ring], [s * (w / 2 + 4 + far), d + 11 + far, "middle", ring]);
          });
        });
        let best = null;
        opts.forEach((o, k) => {
          const x0 = o[2] === "start" ? it.cx + o[0] : o[2] === "end" ? it.cx + o[0] - w : it.cx + o[0] - w / 2;
          const b = { x0, x1: x0 + w, y0: it.cy + o[1] - 10, y1: it.cy + o[1] + 3 };
          const inside = b.x0 >= bounds.x0 && b.x1 <= bounds.x1 && b.y0 >= bounds.y0 && b.y1 <= bounds.y1;
          // A label must sit nearer its own marker than any other marker, so it cannot read as another model's
          const bx = (b.x0 + b.x1) / 2, by = (b.y0 + b.y1) / 2, own = Math.hypot(bx - it.cx, by - it.cy);
          const nearer = items.some(q => q !== it && Math.hypot(bx - q.cx, by - q.cy) < own) ? 1 : 0;
          const cost = (inside ? 0 : 1e5) + 1000 * hits(b, placed) + 300 * hits(b, boxes) + 200 * hits(b, fixed) + 80 * hits(b, soft) + 400 * nearer + k;
          if (!best || cost < best.cost) best = { o, b, cost };
        });
        placed.push(best.b);
        it.lx = it.cx + best.o[0]; it.ly = it.cy + best.o[1]; it.anchor = best.o[2]; it.box = best.b;
        it.lead = best.o[3] > 0;
      });
      probe.remove();
    }

    function renderSvg() {
      const H = 330, W = s2Frame(svg, host, 560, H);
      const L = 70, T = 50, B = 270, R = W - 16;
      const ys = v => B - (v - A_LO) / (A_HI - A_LO) * (B - T);
      const xu = t => L + 12 + t * (R - L - 24);
      const ax = AX[S.axis], moving = tween !== null;
      const xOf = m => xu(moving ? tween.from[m.id] + (u(m, S.axis) - tween.from[m.id]) * tween.k : u(m, S.axis));
      const xv = v => xu((Math.log(v) - Math.log(ax.lo)) / (Math.log(ax.hi) - Math.log(ax.lo)));
      const inside = band(), win = step4Winner(inside, S.axis).model;
      const yTop = ys(CEIL.val), yLow = ys(Math.max(A_LO, CEIL.val - S.tol));

      // Tolerance band: from the ceiling down to ceiling − X
      s2El("rect", { x: L, y: yTop, width: R - L, height: Math.max(0, yLow - yTop), class: "s4x-band" }, svg);
      // Accuracy grid; tick labels give way to the two band-edge labels
      const edgeY = [yTop].concat(S.tol >= 0.2 ? [yLow] : []);
      for (let a = 82; a <= A_HI + 1e-9; a += 0.5) {
        s2El("line", { x1: L, x2: R, y1: ys(a), y2: ys(a), class: "s2-grid" }, svg);
        if (edgeY.every(y => Math.abs(y - ys(a)) >= 13)) s2El("text", { x: L - 6, y: ys(a) + 4, "text-anchor": "end" }, svg, a.toFixed(1) + "%");
      }
      s2El("line", { x1: L, x2: R, y1: yTop, y2: yTop, class: "s4x-edge" }, svg);
      s2El("text", { x: L - 6, y: yTop + 4, "text-anchor": "end", class: "s4x-t-band" }, svg, CEIL.val.toFixed(2) + "%");
      if (S.tol > 0) s2El("line", { x1: L, x2: R, y1: yLow, y2: yLow, class: "s4x-edge s4x-edge-low" }, svg);
      if (S.tol >= 0.2) s2El("text", { x: L - 6, y: yLow + 4, "text-anchor": "end", class: "s4x-t-band" }, svg, (CEIL.val - S.tol).toFixed(2) + "%");
      // Band name: inside the band when it is tall enough, else just above the ceiling line
      const bandTxt = "X = " + S.tol.toFixed(2) + " pp band";
      const bandY = yLow - yTop >= 17 ? yTop + 13 : yTop - 4;
      const bandLab = s2El("text", { x: L + 6, y: bandY, class: "s4x-t-band" }, svg, bandTxt);
      const bw = bandLab.getComputedTextLength();
      const fixed = [{ x0: L + 4, x1: L + 8 + bw, y0: bandY - 11, y1: bandY + 3 }];
      const soft = [yTop].concat(S.tol > 0 ? [yLow] : []).map(y => ({ x0: L, x1: R, y0: y - 2, y1: y + 2 }));
      if (S.axis === "cpu") M.forEach(m => soft.push({ x0: xv(m.q1), x1: xv(m.q3), y0: ys(m.val) - 4, y1: ys(m.val) + 4 }));

      // Cost axis (log scale)
      if (!moving) ax.ticks.forEach(v => {
        s2El("line", { x1: xv(v), x2: xv(v), y1: T, y2: B, class: "s2-grid" }, svg);
        s2El("line", { x1: xv(v), x2: xv(v), y1: B, y2: B + 4, class: "s2-axis" }, svg);
        s2El("text", { x: xv(v), y: B + 16, "text-anchor": "middle" }, svg, ax.tick(v));
      });
      s2El("line", { x1: L, x2: R, y1: B, y2: B, class: "s2-axis" }, svg);
      s2El("line", { x1: L, x2: L, y1: T, y2: B, class: "s2-axis" }, svg);
      s2El("text", { x: R, y: B + 36, "text-anchor": "end", class: "s2-title" }, svg, ax.name + ", log scale: cheaper to the left");
      const yc = (T + B) / 2;
      s2El("text", { x: 13, y: yc, "text-anchor": "middle", transform: "rotate(-90 13 " + yc + ")", class: "s2-title" }, svg, "5-seed val accuracy");

      // CPU quartile bars: first to third quartile of the 21 interleaved rounds
      if (S.axis === "cpu" && !moving) M.forEach(m => {
        const y = ys(m.val), cls = "s4x-iqr" + (inBand(m) ? " s4x-iqr-in" : "");
        s2El("line", { x1: xv(m.q1), x2: xv(m.q3), y1: y, y2: y, class: cls }, svg);
        [m.q1, m.q3].forEach(q => s2El("line", { x1: xv(q), x2: xv(q), y1: y - 4, y2: y + 4, class: cls }, svg));
      });

      // Cost ratio of the ceiling over the winner, drawn as a dimension line above the plot
      if (!moving && win) {
        const xw = xOf(win), xc = xOf(CEIL), yd = T - 12;
        const txt = win === CEIL
          ? "Only " + CEIL.id + " is inside the band"
          : CEIL.id + ": " + ratio(CEIL[S.axis], win[S.axis]) + " the " + (S.axis === "cpu" ? "CPU time" : S.axis === "flops" ? "FLOPs" : "parameters") + " of " + win.id + " for " + pp2(CEIL.val - win.val) + " pp";
        if (win !== CEIL) {
          s2El("line", { x1: xw, x2: xc, y1: yd, y2: yd, class: "s4x-dim" }, svg);
          [xw, xc].forEach(x => s2El("line", { x1: x, x2: x, y1: yd - 5, y2: yd + 5, class: "s4x-dim" }, svg));
        }
        const t = s2El("text", { x: 0, y: yd - 9, "text-anchor": "start", class: "s4x-t-dim" }, svg, txt);
        const tw = t.getComputedTextLength(), mid = win === CEIL ? xc : (xw + xc) / 2;
        t.setAttribute("x", Math.min(R - tw, Math.max(L, mid - tw / 2)).toFixed(1));
      }

      // Markers and labels; the winner, the selection, and the three named roles are placed first
      const cpuBars = S.axis === "cpu" && !moving;
      const items = M.map(m => ({ m, cx: xOf(m), cy: ys(m.val), r: m === win ? 7 : 6, text: label(m), bold: m === win || m.id === S.sel,
        padL: cpuBars ? Math.max(0, xOf(m) - xv(m.q1)) : 0, padR: cpuBars ? Math.max(0, xv(m.q3) - xOf(m)) : 0 }));
      const prio = it => (it.m === win ? 0 : it.m.id === S.sel ? 1 : it.m.role ? 2 : 3);
      const order = items.slice().sort((a, b) => prio(a) - prio(b) || b.cy - a.cy);
      if (!moving) {
        placeLabels(order, { x0: L + 2, x1: R, y0: T + 1, y1: B - 2 }, fixed, soft);
        items.forEach(it => {
          if (!it.lead) return;
          const bx = Math.min(it.box.x1, Math.max(it.box.x0, it.cx)), by = Math.min(it.box.y1, Math.max(it.box.y0, it.cy));
          s2El("line", { x1: it.cx, y1: it.cy, x2: bx, y2: by, class: "s4x-lead" }, svg);
        });
      }
      const drawOrder = items.slice().sort((a, b) => (a.m.id === S.sel) - (b.m.id === S.sel) || (a.m === win) - (b.m === win));
      drawOrder.forEach(it => {
        const m = it.m, isIn = inBand(m), isSel = m.id === S.sel, isWin = m === win;
        const g = s2El("g", { class: "s4x-pt", tabindex: 0, role: "button", "data-id": m.id, "aria-pressed": String(isSel),
          "aria-label": label(m) + ": " + STEP4_FAMILY[m.family] + ", " + m.val.toFixed(2) + "% five-seed accuracy, " + s2Int(m.params) + " parameters, " + (m.flops / 1e6).toFixed(1) + " million FLOPs, " + m.cpu.toFixed(4) + " ms per image on CPU" + (isIn ? ", inside the band" : ", outside the band") + (isWin ? ", cheapest inside the band" : "") }, svg);
        s2El("circle", { cx: it.cx, cy: it.cy, r: 12, class: "s4x-hit" }, g);
        if (isSel) s2El("circle", { cx: it.cx, cy: it.cy, r: 11.5, class: "s4x-selring" }, g);
        if (isWin) s2El("circle", { cx: it.cx, cy: it.cy, r: 10.5, class: "s4x-winring" }, g);
        marker(g, m.family, it.cx, it.cy, it.r * (m.family === "plain" ? 0.9 : 0.85), "s4x-mk" + (isIn ? " s4x-mk-in" : ""));
        if (!moving) s2El("text", { x: it.lx.toFixed(1), y: it.ly.toFixed(1), "text-anchor": it.anchor, class: "s4x-lab" + (it.bold ? " s4x-lab-b" : "") + (isIn ? "" : " s4x-lab-out") }, g, it.text);
      });
    }

    function renderNote() {
      const s4 = byId("grid_s4_w16_c1"), an = byId("anchor_r5");
      const xr = (a, b, k) => ratio(a[k], b[k]);
      if (S.axis === "params") {
        note.innerHTML = "<b>Parameters:</b> <code>grid_s4_w16_c1</code> (" + s2Int(s4.params) + ") sits just right of <code>anchor_r5</code> (" + s2Int(an.params) + "), and <code>pbn_xcep_l</code> holds " + xr(CEIL, MAIN, "params") + " the parameters of <code>grid_s3_w32_c2</code>. Switch to CPU to see whether size predicts speed.";
      } else if (S.axis === "flops") {
        note.innerHTML = "<b>FLOPs:</b> <code>grid_s4_w16_c1</code> needs " + (s4.flops / 1e6).toFixed(1) + " M FLOPs per image against " + (an.flops / 1e6).toFixed(1) + " M for <code>anchor_r5</code>, because its first stage runs half as many channels at the full 32 × 32 resolution. <code>pbn_xcep_l</code> needs " + xr(CEIL, MAIN, "flops") + " the FLOPs of <code>grid_s3_w32_c2</code>.";
      } else {
        note.innerHTML = "<b>Measured CPU time:</b> <code>grid_s4_w16_c1</code> (" + s4.cpu.toFixed(4) + " ms) runs " + ratio(an.cpu, s4.cpu) + " faster than <code>anchor_r5</code> (" + an.cpu.toFixed(4) + " ms) with " + ((s4.params / an.params - 1) * 100).toFixed(0) + "% more parameters, so it now sits to its left. <code>pbn_xcep_l</code> takes " + xr(CEIL, MAIN, "cpu") + " the CPU time of <code>grid_s3_w32_c2</code>, more than its " + xr(CEIL, MAIN, "flops") + " FLOPs predict. Bars span the first to third quartile of 21 interleaved rounds.";
      }
    }

    function renderText() {
      const inside = band();
      const names = inside.slice().sort((a, b) => b.val - a.val).map(m => "<code>" + m.id + "</code>").join(", ");
      const axes = ["params", "flops", "cpu"].map(k => {
        const w = step4Winner(inside, k), m = w.model;
        let extra = "";
        if (k === "cpu" && w.tied.length > 1 && w.fastest !== m) extra = " (<code>" + w.fastest.id + "</code> is faster by " + (m.cpu - w.fastest.cpu).toFixed(4) + " ms, inside the timing IQR, so the tie goes to fewer parameters)";
        return "<span class='s4x-ax" + (k === S.axis ? " s4x-ax-on" : "") + "'>" + AX[k].btn + " → <code>" + m.id + "</code> (" + AX[k].val(m) + ")" + extra + "</span>";
      }).join(" · ");
      const sel = byId(S.sel), selIn = inBand(sel);
      const kpi = (label, value, noteTxt) => "<div class='s4-kpi'><span class='s4-kpi-l'>" + label + "</span><b>" + value + "</b>" + (noteTxt ? "<span class='s4-kpi-n'>" + noteTxt + "</span>" : "") + "</div>";
      const gapTxt = sel === MAIN ? "reference" : pp2(sel.gap) + " ± " + sel.gapSe.toFixed(2) + " pp";
      readout.innerHTML =
        "<p><b>X = " + S.tol.toFixed(2) + " pp:</b> the band runs from " + (CEIL.val - S.tol).toFixed(2) + "% up to the ceiling " + CEIL.val.toFixed(2) + "% (<code>" + CEIL.id + "</code>) and holds " + inside.length + " of " + M.length + " models: " + names + ".</p>" +
        "<p><b>Cheapest inside the band:</b> " + axes + "</p>" +
        "<p class='s4x-sel-head'><b>Inspecting <code>" + sel.id + "</code></b>" + (sel.role ? " (" + sel.role + ")" : "") + ": " + sel.arch + ". " +
          (selIn ? "<span class='tag tag-train'>inside the band</span>" : "<span class='tag tag-test'>" + (CEIL.val - S.tol - sel.val).toFixed(2) + " pp below the band</span>") + "</p>" +
        "<div class='s4-kpis'>" +
          kpi("Validation accuracy (5 seeds)", sel.val.toFixed(2) + "% ± " + sel.sd.toFixed(2), "mean ± SD (typical spread between seeds 0–4)") +
          kpi("Accuracy gap to the main model", gapTxt, sel === MAIN ? "the main model itself, so no gap" : "this model minus the main model, seed by seed: mean ± SE, in pp") +
          kpi("Trainable parameters", s2Int(sel.params), vsMain(sel, "params", "fewer")) +
          kpi("FLOPs per image (M = million)", (sel.flops / 1e6).toFixed(2) + " M", vsMain(sel, "flops", "fewer")) +
          kpi("CPU time per image (ms)", sel.cpu.toFixed(4) + " [IQR " + sel.iqr.toFixed(4) + "]", "middle half of the 21 timing rounds: " + sel.q1.toFixed(4) + " to " + sel.q3.toFixed(4) + "; " + (sel === MAIN ? "the main model" : sel.cpu < MAIN.cpu ? (MAIN.cpu / sel.cpu).toFixed(1) + "× faster than the main model" : ratio(sel.cpu, MAIN.cpu) + " the main model's time")) +
          kpi("GPU time per image (ms)", sel.gpu.toFixed(4), "median of 21 rounds") +
        "</div>";
      const plainName = m => (m.role === "Main" ? "the main model" : m.role === "Compact" ? "the compact model" : m.role === "Ceiling" ? "the most accurate model" : "a " + STEP4_FAMILY[m.family] + " model") + " (<code>" + m.id + "</code>)";
      const costTxt = (m, k) => k === "params" ? s2Int(m.params) + " trainable parameters" : k === "flops" ? (m.flops / 1e6).toFixed(1) + " M FLOPs per image" : m.cpu.toFixed(4) + " ms per image on the CPU";
      const win = step4Winner(inside, S.axis).model;
      let msg;
      if (S.clicked) {
        msg = "You picked " + plainName(sel) + ": " + sel.val.toFixed(2) + "% five-seed accuracy and " + costTxt(sel, S.axis) + ", " +
          (selIn ? (sel === win ? "inside the band and the cheapest there, so this rule picks it." : "inside the band, but " + plainName(win) + " is cheaper.") : (CEIL.val - S.tol - sel.val).toFixed(2) + " pp below the band, so it does not count as about as accurate as the best.");
      } else if (inside.length === 1) {
        msg = "At <b>X = " + S.tol.toFixed(2) + " pp</b> only the most accurate model (<code>" + CEIL.id + "</code>) qualifies, so it wins by default (" + costTxt(CEIL, S.axis) + ").";
      } else {
        const others = ["params", "flops", "cpu"].filter(k => k !== S.axis).map(k => [k, step4Winner(inside, k).model]).filter(([, m]) => m !== win);
        msg = "At <b>X = " + S.tol.toFixed(2) + " pp</b>, " + inside.length + " of " + M.length + " models are within " + S.tol.toFixed(2) + " pp of the best one; the cheapest of them is <b>" + plainName(win) + "</b>, with " + costTxt(win, S.axis) + "." +
          (others.length ? " By " + AX[others[0][0]].name + " it would be " + plainName(others[0][1]) + " instead: here the cost measures pick different models." : (win.role === "Main" ? " This is why it is the project's main model." : ""));
      }
      setNotice(root, msg);
    }

    function sync() {
      s2Press(axisBtns, b => b.dataset.s4xAxis === S.axis);
      s2Press(presetBtns, b => Math.abs(Number(b.dataset.s4xX) - S.tol) < 1e-9);
      slider.value = String(S.tol);
      tolOut.textContent = S.tol.toFixed(2) + " pp";
    }
    function render() {
      const focused = svg.contains(document.activeElement) ? document.activeElement.getAttribute("data-id") : null;
      renderSvg(); renderNote(); renderText(); sync();
      if (focused) { const g = svg.querySelector('.s4x-pt[data-id="' + focused + '"]'); if (g) g.focus(); }
    }
    function setAxis(axis) {
      if (axis === S.axis) return;
      const from = {};
      M.forEach(m => { from[m.id] = u(m, S.axis); });
      S.axis = axis;
      if (s2ReduceMQ.matches) { tween = null; render(); return; }
      const t0 = performance.now(), DUR = 650;
      tween = { from, k: 0 };
      renderNote(); renderText(); sync();
      const frame = now => {
        if (!tween || tween.from !== from) return;
        const p = Math.min(1, (now - t0) / DUR);
        tween.k = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        if (p >= 1) { tween = null; render(); return; }
        renderSvg();
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    }
    function setTol(x) { S.clicked = false; S.tol = Math.round(Math.min(2.5, Math.max(0, x)) * 100) / 100; render(); }
    function select(id) { S.clicked = true; S.sel = id; render(); }

    axisBtns.forEach(b => b.addEventListener("click", () => setAxis(b.dataset.s4xAxis)));
    presetBtns.forEach(b => b.addEventListener("click", () => {
      S.tol = Number(b.dataset.s4xX); S.clicked = false;
      S.sel = step4Winner(band(), S.axis).model.id;
      render();
    }));
    slider.addEventListener("input", () => setTol(Number(slider.value)));
    if (resetBtn) resetBtn.addEventListener("click", () => { tween = null; S.axis = BASE.axis; S.tol = BASE.tol; S.sel = BASE.sel; render(); });
    svg.addEventListener("click", ev => { const g = ev.target.closest(".s4x-pt"); if (g) select(g.getAttribute("data-id")); });
    svg.addEventListener("keydown", ev => {
      const g = ev.target.closest && ev.target.closest(".s4x-pt");
      if (g && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); select(g.getAttribute("data-id")); }
    });
    s2Observe(host, () => { if (!tween) renderSvg(); });
    root.s4xState = S;
    render();
  }

  /* =====================================================================
     16b. STEP-PAGE READABILITY: PAGE OUTLINE, LEVEL TAGS, FIGURE LIGHTBOX, LIVE "WHAT TO NOTICE"
     ===================================================================== */
  const LEVELS = { basic: "Basics", deeper: "Deeper", "try": "Try it", check: "Check" };
  const levelTag = lvl => '<span class="lvl lvl-' + lvl + '">' + LEVELS[lvl] + "</span>";

  // Each widget writes one live sentence into its "What to notice" line (no-op on concept pages).
  function setNotice(root, html) {
    const out = root.querySelector(".w-notice-text");
    if (out) out.innerHTML = html;
  }

  // Builds "On this page" from every [data-toc] element in reading order, wraps the page content
  // so the outline can sit in a sticky side column on wide screens, and tags cards and labs.
  function initOutline() {
    const main = document.querySelector("main[data-outline]");
    if (!main) return;
    const items = Array.from(main.querySelectorAll("[data-toc]"));
    items.forEach((el, i) => { if (!el.id) el.id = "sec-" + (i + 1); });
    main.querySelectorAll(".idea-card[data-level] h3, .widget-card[data-level] .widget-head h3").forEach(h => {
      const lvl = h.closest("[data-level]").dataset.level;
      h.insertAdjacentHTML("afterbegin", levelTag(lvl) + " ");
    });

    const body = document.createElement("div");
    body.className = "page-body";
    while (main.firstChild) body.appendChild(main.firstChild);
    const nav = document.createElement("nav");
    nav.className = "page-outline";
    nav.setAttribute("aria-label", "On this page");
    nav.innerHTML =
      "<details><summary>On this page</summary>" +
      '<p class="toc-key" aria-hidden="true">' + ["basic", "deeper", "try", "check"].map(l => '<span class="toc-' + l + '"><i class="toc-dot"></i>' + LEVELS[l] + "</span>").join("") + "</p><ol>" +
      items.map(el => {
        const lvl = el.dataset.level || "basic";
        return '<li class="toc-' + lvl + '"><a href="#' + el.id + '"><i class="toc-dot" aria-hidden="true"></i><span>' + el.dataset.toc +
          '<span class="sr-only"> (' + LEVELS[lvl] + ")</span></span></a></li>";
      }).join("") +
      "</ol></details>";
    main.append(nav, body);
    main.classList.add("has-outline");

    // Open as a side column on wide screens; folded at the top on narrow ones.
    const det = nav.querySelector("details");
    const wide = window.matchMedia("(min-width: 1200px)");
    const syncOpen = () => { det.open = wide.matches; };
    wide.addEventListener("change", syncOpen);
    syncOpen();
    nav.addEventListener("click", ev => { if (ev.target.closest("a") && !wide.matches) det.open = false; });

    // Mark the section being read: the last one whose top has passed 30% of the viewport.
    const links = Array.from(nav.querySelectorAll("a"));
    let ticking = false;
    const mark = () => {
      ticking = false;
      let cur = 0;
      items.forEach((el, i) => { if (el.getBoundingClientRect().top < window.innerHeight * 0.3) cur = i; });
      links.forEach((a, i) => { if (i === cur) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    };
    window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(mark); } }, { passive: true });
    mark();
  }

  // Every figure on a step or concept page (image or inline SVG) becomes a button that opens a
  // native <dialog>; the SVG itself is enlarged, never rasterised. Multi-panel SVG rows inside a
  // widget get an "Enlarge panels" button that moves the live panels, the widget's primary
  // control row and its "What to notice" line into the dialog (they stay interactive) and puts
  // them back on close; the dialog sits inside the widget while open, so the widget's own code
  // still finds them. Esc, a click on the backdrop, or the close button closes the dialog; focus
  // returns to the button that opened it.
  function initLightbox() {
    const inWidget = n => !!n.closest(".widget-card");
    const media = Array.from(document.querySelectorAll(".idea-card figure > img, .idea-card figure > svg, .idea-visual > svg, .concept-article figure"))
      .map(n => (n.tagName === "FIGURE" ? n.querySelector("img, svg") : n))
      .filter(n => n && !inWidget(n));
    const rows = Array.from(document.querySelectorAll(".widget-card *"))
      .filter(n => Array.from(n.children).filter(c => c.tagName.toLowerCase() === "svg").length >= 2);
    if ((!media.length && !rows.length) || typeof HTMLDialogElement === "undefined") return;
    const dlg = document.createElement("dialog");
    dlg.className = "lightbox";
    dlg.setAttribute("aria-label", "Enlarged figure");
    dlg.innerHTML = '<div class="lightbox-inner"><button type="button" class="btn lightbox-close">Close ✕</button><div class="lightbox-body"></div></div>';
    document.body.appendChild(dlg);
    const body = dlg.querySelector(".lightbox-body");
    let opener = null, restore = null;
    dlg.addEventListener("close", () => {
      if (restore) { restore(); restore = null; }
      body.innerHTML = "";
      if (opener) opener.focus();
    });
    dlg.addEventListener("click", ev => { if (ev.target === dlg) dlg.close(); });
    dlg.querySelector(".lightbox-close").addEventListener("click", () => dlg.close());
    const show = btn => { opener = btn; dlg.showModal(); dlg.querySelector(".lightbox-close").focus(); };

    media.forEach(m => {
      const fig = m.closest("figure");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "zoom-btn";
      btn.setAttribute("aria-haspopup", "dialog");
      const name = m.getAttribute("alt") || m.getAttribute("aria-label") || "figure";
      btn.setAttribute("aria-label", "Enlarge figure: " + name);
      m.parentNode.insertBefore(btn, m);
      btn.appendChild(m);
      const cap = fig && fig.querySelector("figcaption");
      if (cap) cap.insertAdjacentHTML("beforeend", ' <span class="zoom-cue" aria-hidden="true">⤢ Click to enlarge</span>');
      else btn.insertAdjacentHTML("afterend", '<p class="zoom-cue" aria-hidden="true">⤢ Click to enlarge</p>');
      btn.addEventListener("click", () => {
        const clone = m.cloneNode(true);
        clone.querySelectorAll("[id]").forEach(n => n.removeAttribute("id"));
        clone.removeAttribute("id");
        body.innerHTML = "";
        body.appendChild(clone);
        // Scale the image up to the largest size that fits the viewport (the CSS caps stay as a guard).
        if (clone.tagName === "IMG") {
          const fit = () => {
            const k = Math.min((window.innerWidth * 0.96 - 36) / clone.naturalWidth, (window.innerHeight * 0.94 - 140) / clone.naturalHeight);
            if (k > 0 && isFinite(k)) clone.style.width = Math.round(clone.naturalWidth * k) + "px";
          };
          if (clone.complete && clone.naturalWidth) fit(); else clone.addEventListener("load", fit, { once: true });
        }
        if (cap) {
          const c = cap.cloneNode(true);
          c.querySelectorAll(".zoom-cue").forEach(n => n.remove());
          body.appendChild(c);
        }
        show(btn);
      });
    });

    rows.forEach(row => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn panel-zoom";
      btn.setAttribute("aria-haspopup", "dialog");
      btn.textContent = "⤢ Enlarge panels";
      row.insertAdjacentElement("afterend", btn);
      btn.addEventListener("click", () => {
        const card = row.closest(".widget-card");
        const ctl = Array.from(card.children).find(n => n.classList.contains("widget-controls"));
        const note = Array.from(card.children).find(n => n.classList.contains("w-notice"));
        const moved = [ctl, row, note].filter(Boolean).map(n => {
          const mark = document.createComment("zoom");
          n.parentNode.insertBefore(mark, n);
          return [n, mark];
        });
        body.innerHTML = "";
        row.classList.add("zoom-live");
        moved.forEach(([n]) => body.appendChild(n));
        card.appendChild(dlg);
        restore = () => {
          row.classList.remove("zoom-live");
          moved.forEach(([n, mark]) => { mark.parentNode.insertBefore(n, mark); mark.remove(); });
          document.body.appendChild(dlg);
        };
        show(btn);
      });
    });
  }

  // Inside "Show the numbers", keep bold only for paragraph labels (a <b> that opens its
  // paragraph or list item); mid-sentence bold is set to normal weight so the eye is not pulled.
  // Concept prose keeps one bold run per paragraph (its label or its key result).
  function softenBold() {
    const opensBlock = b => {
      let prev = b.previousSibling;
      while (prev && prev.nodeType === 3 && !prev.textContent.trim()) prev = prev.previousSibling;
      return !prev;
    };
    document.querySelectorAll(".idea-numbers p > b, .idea-numbers li > b").forEach(b => {
      if (!opensBlock(b)) b.classList.add("b-soft");
    });
    document.querySelectorAll(".concept-article .c-body p, .concept-article .c-body li").forEach(block => {
      if (block.closest(".widget-card")) return;
      const bolds = Array.from(block.children).filter(c => c.tagName === "STRONG" || c.tagName === "B");
      const keep = bolds.find(opensBlock) || bolds[0];
      bolds.forEach(b => { if (b !== keep) b.classList.add("b-soft"); });
    });
    // Long text cells may wrap; short cells and headers stay on one line (the table scrolls).
    document.querySelectorAll(".concept-article .c-body .table-wrap td, .concept-article .c-body .table-wrap th").forEach(c => {
      if (c.textContent.trim().length > 48) c.style.whiteSpace = "normal";
    });
  }

  // Concept pages: "Basics first" closes every Deeper section, "Everything" opens them. The choice
  // persists in localStorage; without a stored choice, wide screens start with Everything. An
  // anchor jump into a closed section opens it, and printing shows everything.
  function initReadingMode() {
    const ctl = document.querySelector(".read-mode");
    const folds = Array.from(document.querySelectorAll("details.c-fold"));
    if (!ctl || !folds.length) return;
    const KEY = "p1-concept-reading-mode";
    const buttons = Array.from(ctl.querySelectorAll("[data-mode]"));
    let stored = null;
    try { stored = window.localStorage.getItem(KEY); } catch (e) { stored = null; }
    const apply = (mode, save) => {
      folds.forEach(d => { d.open = mode === "all"; });
      buttons.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.mode === mode)));
      if (save) { try { window.localStorage.setItem(KEY, mode); } catch (e) { /* storage blocked: keep the choice for this visit */ } }
    };
    ctl.hidden = false;
    buttons.forEach(b => b.addEventListener("click", () => apply(b.dataset.mode, true)));
    apply(stored === "basics" || stored === "all" ? stored : (window.matchMedia("(min-width: 900px)").matches ? "all" : "basics"), false);

    const openTarget = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      const el = id && document.getElementById(id);
      if (!el) return;
      for (let d = el.closest("details"); d; d = d.parentElement && d.parentElement.closest("details")) d.open = true;
      el.scrollIntoView();
    };
    window.addEventListener("hashchange", openTarget);
    document.addEventListener("click", ev => {
      const a = ev.target.closest('a[href^="#"]');
      if (a && a.getAttribute("href") === window.location.hash) setTimeout(openTarget, 0);
    });
    openTarget();

    let saved = null;
    window.addEventListener("beforeprint", () => { saved = folds.map(d => d.open); folds.forEach(d => { d.open = true; }); });
    window.addEventListener("afterprint", () => { if (saved) folds.forEach((d, i) => { d.open = saved[i]; }); saved = null; });
  }

  /* =====================================================================
     16c. MODELS PAGE VISUALISATIONS (DATA-FLOW PLAYER, MORPHS, STEP 4 GRID,
          TRAINING MECHANISMS, EXPERIMENT TIMELINE, AND SHARED-SCALE FINALISTS)
     ===================================================================== */
  const M_SVG_NS = "http://www.w3.org/2000/svg";
  const mReduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");

  function mSvgEl(tag, attrs, parent) {
    const el = document.createElementNS(M_SVG_NS, tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    }
    if (parent) parent.appendChild(el);
    return el;
  }

  function mEsc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function mFmtInt(n) {
    return Math.round(Number(n)).toLocaleString("en-US");
  }

  function mFmtAcc(stat) {
    if (!stat) return "n/a";
    if (stat.evalSplit === "test" && stat.testPct != null) {
      return stat.testPct.toFixed(2) + "% (test)";
    }
    if (stat.evalSplit === "train_only") {
      return `train+val only (${stat.nSeeds}s)`;
    }
    if (stat.meanPct == null) return "n/a";
    const m = stat.meanPct.toFixed(2) + "%";
    if (stat.nSeeds >= 2 && stat.sdPct != null) {
      return m + " ± " + stat.sdPct.toFixed(2) + " (" + stat.nSeeds + "s)";
    }
    return m + " (1s)";
  }

  function mFmtSignedPp(v) {
    const rounded = Number(v.toFixed(2));
    if (Object.is(rounded, -0) || rounded === 0) return "0.00 pp";
    return (rounded > 0 ? "+" : "−") + Math.abs(rounded).toFixed(2) + " pp";
  }

  // Exact paired accuracy difference (statB - statA) over the exact intersection of seeds.
  function mPairedDiff(statA, statB) {
    if (!statA || !statB) return null;
    const aMap = statA.bySeed || {};
    const bMap = statB.bySeed || {};
    const shared = Object.keys(aMap)
      .filter(k => Object.prototype.hasOwnProperty.call(bMap, k))
      .map(Number)
      .sort((x, y) => x - y);
    if (!shared.length) return null;
    const meanA = shared.reduce((s, k) => s + aMap[String(k)], 0) / shared.length;
    const meanB = shared.reduce((s, k) => s + bMap[String(k)], 0) / shared.length;
    return { n: shared.length, seeds: shared, meanA, meanB, diffPp: meanB - meanA };
  }

  // Format a paired accuracy comparison between two architectures for Lab 1 morph notes.
  // Never presents an unpaired difference between a 1-seed screen and a multi-seed mean.
  function mFmtMorphAccComparison(prevArch, nextArch) {
    const a = prevArch.primary;
    const b = nextArch.primary;
    if (!a || !b) return "";
    if (prevArch.step !== nextArch.step) {
      return `Step ${prevArch.step} ${mFmtAcc(a)} → Step ${nextArch.step} ${mFmtAcc(b)} (different training protocols)`;
    }
    const pd = mPairedDiff(a, b);
    if (!pd) {
      return `${mFmtAcc(a)} → ${mFmtAcc(b)}`;
    }
    const diffStr = mFmtSignedPp(pd.diffPp);
    if (pd.n === 1 && pd.seeds[0] === 0) {
      const notes = [];
      if (a.nSeeds >= 2) notes.push(`${prevArch.id} ${a.nSeeds}-seed mean ${a.meanPct.toFixed(2)}%`);
      if (b.nSeeds >= 2) notes.push(`${nextArch.id} ${b.nSeeds}-seed mean ${b.meanPct.toFixed(2)}%`);
      const extra = notes.length ? `; ${notes.join("; ")}` : "";
      return `paired seed 0: ${pd.meanA.toFixed(2)}% → ${pd.meanB.toFixed(2)}% (${diffStr}${extra})`;
    }
    const notes = [];
    if (a.nSeeds > pd.n) notes.push(`${prevArch.id} ${a.nSeeds}-seed mean ${a.meanPct.toFixed(2)}%`);
    if (b.nSeeds > pd.n) notes.push(`${nextArch.id} ${b.nSeeds}-seed mean ${b.meanPct.toFixed(2)}%`);
    const extra = notes.length ? `; ${notes.join("; ")}` : "";
    return `paired ${pd.n} seeds: ${pd.meanA.toFixed(2)}% → ${pd.meanB.toFixed(2)}% (${diffStr}${extra})`;
  }

  // Morph clauses for the Stage 5I to 5K parts that the ResNet-20 and mini-Xception backbones can carry.
  function mStage5iClauses(A, B) {
    const ch = [];
    if (A.inputTransform.label !== B.inputTransform.label) ch.push(`swaps ${A.inputTransform.label} for ${B.inputTransform.label}`);
    if (A.bnFolded !== B.bnFolded) ch.push(B.bnFolded ? "folds BatchNorm into the convolutions before saving" : "keeps BatchNorm layers in the saved model");
    if (A.hasDisk !== B.hasDisk) ch.push(B.hasDisk ? "adds a fixed inner-disk branch (InnerDiskExtract, frozen PCA projection, Dense 32)" : "removes the fixed inner-disk branch (InnerDiskExtract, frozen PCA projection, Dense 32)");
    return ch;
  }

  // Extract a structural specification directly from an architecture's parsed Keras layers.
  function mArchSpec(arch) {
    const layers = arch.layers || [];
    const dk = arch.diagramKind || "linear_cnn";
    let family = "conv";
    if (dk === "dense") family = "dense";
    else if (arch.id.includes("resnet20")) family = "resnet20";
    else if (dk === "xception") family = "xception";
    else if (dk === "convnext") family = "convnext";
    else if (dk === "pretrained") family = "pretrained";
    else if (dk === "dual_branch") family = "dual_branch";
    else if (dk === "ensemble") family = "ensemble";
    else if (dk === "polar") family = "polar";

    const inShape = layers[0] ? layers[0].outShape : [32, 32, 1];
    const normLayer = layers.find(l => l.cls === "Normalization");
    const normScope = normLayer ? ((normLayer.meta && normLayer.meta.scope) || "global") : "none";

    let coords = "none", coordsLayer = "";
    const ac = layers.find(l => l.cls === "AddCoords2D");
    const apc = layers.find(l => l.cls === "AddPolarCoords2D");
    const apgc = layers.find(l => l.cls === "AddPolarGridCoords2D");
    if (ac) {
      coords = "(" + ((ac.meta && ac.meta.channels) || ["u", "v", "r"]).join(", ") + ")";
      coordsLayer = "AddCoords2D";
    } else if (apc) {
      coords = "(r, cos 2θ, sin 2θ)";
      coordsLayer = "AddPolarCoords2D";
    } else if (apgc) {
      coords = "(r, cos 2θ, sin 2θ)";
      coordsLayer = "AddPolarGridCoords2D";
    }

    const firstConvIdx = layers.findIndex(l => l.cls === "Conv2D" || l.cls === "SeparableConv2D" || l.cls === "DepthwiseConv2D");
    const hasEarlyConcat = firstConvIdx > 0 && layers.slice(0, firstConvIdx).some(l => l.cls === "Concatenate");
    const sqrtL = layers.find(l => l.cls === "SqrtTransform");
    const logL = layers.find(l => l.cls === "Log1pTransform");
    const hpL = layers.find(l => l.cls === "HalfPlaneSlice");
    const cropL = layers.find(l => l.cls === "CenterCrop2D");
    const reszL = layers.find(l => l.cls === "Resizing");
    const invL = layers.find(l => l.cls === "InverseSpectrum2D");
    const polL = layers.find(l => l.cls === "PolarHalfPlane2D");
    const sinvL = layers.find(l => l.cls === "SpectralInverse2D");

    let inputTransform = { kind: "raw", label: "raw 32×32 spectrum" };
    if (polL) {
      const logR = !!(polL.meta && polL.meta.logRadius);
      inputTransform = { kind: "polar", logRadius: logR, label: logR ? "PolarHalfPlane2D (16×64 log-radius)" : "PolarHalfPlane2D (16×64 linear-radius)" };
    } else if (hasEarlyConcat && invL) {
      inputTransform = { kind: "inv_concat", label: "2-channel spectrum + sq-inv concatenation" };
    } else if (sinvL) {
      const mode = (sinvL.meta && sinvL.meta.mode) || "lin_exp_ifft";
      inputTransform = { kind: "sinv", mode, label: mode === "lin_exp_ifft" ? "SpectralInverse2D (expm1(6x) + inverse FFT)" : "SpectralInverse2D (sq-inv)" };
    } else if (invL) {
      const mode = (invL.meta && invL.meta.mode) || "autocorr";
      inputTransform = { kind: "inv", mode, label: mode === "autocorr" ? "InverseSpectrum2D (sq-inv)" : "InverseSpectrum2D (zero-phase)" };
    } else if (cropL && reszL) {
      const cs = cropL.meta.cropSize, rh = reszL.meta.height;
      inputTransform = { kind: "center_zoom", crop: cs, size: rh, label: `CenterCrop2D (${cs}×${cs}) → Resizing (${rh}×${rh})` };
    } else if (cropL) {
      const cs = cropL.meta.cropSize;
      inputTransform = { kind: "crop", crop: cs, label: `CenterCrop2D (${cs}×${cs})` };
    } else if (hpL) {
      inputTransform = { kind: "halfplane", label: "HalfPlaneSlice (17×32)" };
    } else if (sqrtL) {
      inputTransform = { kind: "sqrt", label: "SqrtTransform (√x)" };
    } else if (logL) {
      const sc = (logL.meta && logL.meta.scale) || 1;
      inputTransform = { kind: "log1p", scale: sc, label: sc === 10 ? "Log1pTransform (10x)" : "Log1pTransform (1x)" };
    }

    // Stage 5I to 5K parts that any backbone family can carry.
    const hasDisk = layers.some(l => l.cls === "InnerDiskExtract");
    const bnFolded = arch.id.startsWith("5ibn_");
    const actL = layers.find(l => (l.cls === "Conv2D" && l.meta && l.meta.activation) || l.cls === "Activation");
    const activation = actL && actL.meta && actL.meta.activation ? actL.meta.activation : "relu";
    const spec = { family, inShape, normScope, coords, coordsLayer, inputTransform, hasDisk, bnFolded, activation };

    if (family === "dense") {
      const denses = layers.filter(l => l.cls === "Dense");
      spec.hiddenUnits = denses.slice(0, -1).map(l => l.meta.units);
      return spec;
    }

    if (family === "conv") {
      const spatialConvs = layers.filter(l => l.cls === "Conv2D" && !(l.meta && l.meta.kernel && l.meta.kernel[0] === 1 && l.meta.kernel[1] === 1));
      const stageWidths = [];
      const stageCounts = [];
      spatialConvs.forEach(l => {
        const f = l.meta.filters;
        if (stageWidths.length && stageWidths[stageWidths.length - 1] === f) {
          stageCounts[stageCounts.length - 1]++;
        } else {
          stageWidths.push(f);
          stageCounts.push(1);
        }
      });
      spec.nStages = stageWidths.length;
      spec.stageWidths = stageWidths;
      spec.convsPerStage = stageCounts[0] || 1;
      spec.padding = (spatialConvs[0] && spatialConvs[0].meta && spatialConvs[0].meta.padding) || "same";
      spec.k5Stem = !!(spatialConvs[0] && spatialConvs[0].meta && spatialConvs[0].meta.kernel && spatialConvs[0].meta.kernel[0] === 5);
      spec.hasSkip = layers.some(l => l.cls === "Add");
      spec.blocksPerStage = (spec.hasSkip && spec.convsPerStage >= 4) ? Math.round(spec.convsPerStage / 2) : 1;
      if (layers.some(l => l.cls === "BatchNormalization")) spec.stageNorm = "BatchNorm";
      else if (layers.some(l => l.cls === "GroupNormalization")) spec.stageNorm = "8-group GroupNorm";
      else if (layers.some(l => l.cls === "LayerNormalization")) spec.stageNorm = "LayerNorm";
      else spec.stageNorm = "none";
      spec.hasSE = layers.some(l => l.cls === "Multiply");

      const hasStrided = spatialConvs.some(l => l.meta && l.meta.strides && l.meta.strides[0] === 2);
      const hasDilated = spatialConvs.some(l => l.meta && l.meta.dilation && l.meta.dilation[0] > 1);
      const nPools = layers.filter(l => l.cls === "MaxPooling2D").length;
      if (hasStrided) spec.downsampling = "stride-2 convolutions";
      else if (hasDilated) spec.downsampling = "dilated Stage 3 (no 2nd pool, d=2)";
      else if (spec.nStages >= 3 && nPools === 1 && spatialConvs.length >= 3 && spatialConvs[2].outShape[0] === 32) {
        spec.downsampling = "deferred pooling (no Stage 1 pool)";
      } else {
        spec.downsampling = "MaxPool2D";
      }

      if (layers.some(l => l.cls === "CompactSecondOrderPool")) spec.head = "GAP + 2nd-order bilinear pooling";
      else if (layers.some(l => l.cls === "GlobalMaxPooling2D") && layers.some(l => l.cls === "GlobalAveragePooling2D")) spec.head = "GAP + GMP";
      else if (layers.some(l => l.cls === "Flatten")) spec.head = "Flatten";
      else spec.head = "GAP";
      return spec;
    }

    if (family === "resnet20") {
      const c0 = layers.find(l => l.cls === "Conv2D");
      const w = (c0 && c0.meta && c0.meta.filters) || 16;
      spec.baseWidth = w;
      spec.stageWidths = [w, w * 2, w * 4];
      spec.preact = arch.id.includes("preact");
      return spec;
    }

    if (family === "xception") {
      const seps = layers.filter(l => l.cls === "SeparableConv2D");
      const widths = [];
      seps.forEach(l => {
        const f = l.meta.filters;
        if (!widths.includes(f)) widths.push(f);
      });
      spec.stageWidths = widths;
      return spec;
    }

    if (family === "pretrained") {
      const fn = layers.find(l => l.cls === "Functional");
      spec.subLayers = fn ? fn.subLayerCount : 175;
      spec.frozen = fn ? (fn.subTrainableCount === 0 || !fn.trainable) : true;
      const denses = layers.filter(l => l.cls === "Dense");
      spec.hiddenUnits = denses.slice(0, -1).map(l => l.meta.units);
      return spec;
    }

    if (family === "dual_branch") {
      const vsteps = arch.visualSteps || [];
      const topSteps = vsteps.filter(s => s.branch === "top" && s.kind === "conv");
      const botSteps = vsteps.filter(s => s.branch === "bottom" && s.kind === "conv");
      const topW = topSteps.length ? topSteps[0].outShape[2] : 20;
      const botW = botSteps.length ? botSteps[0].outShape[2] : 20;
      const hasSkip = vsteps.some(s => s.hasSkip);
      const isZoom = arch.id.includes("zoom");
      spec.topW = topW;
      spec.botW = botW;
      spec.hasSkip = hasSkip;
      spec.isZoom = isZoom;
      spec.desc = isZoom
        ? `dual-branch network (width-${topW} full spectrum + width-${botW} 2× centre-zoom fused at GAP)`
        : `dual-branch ${hasSkip ? "residual " : ""}network (two parallel width-${topW} stems for spectrum + sq-inv fused at GAP)`;
      return spec;
    }

    if (family === "ensemble") {
      const members = layers.filter(l => l.cls === "Functional");
      spec.nMembers = members.length;
      const memSteps = (arch.visualSteps || []).filter(s => s.cls === "Functional");
      const isRes = memSteps.some(s => s.label.includes("ResNet"));
      const wMatch = memSteps[0] ? memSteps[0].label.match(/(\d+-\d+-\d+)/) : null;
      spec.memberWidths = wMatch ? wMatch[1] : "";
      spec.isRes = isRes;
      spec.hasCrop = (arch.visualSteps || []).some(s => s.cls === "CenterCrop2D");
      spec.desc = `packaged ${spec.nMembers}-member ${isRes ? "compact residual " : ""}ensemble (${spec.memberWidths ? "width " + spec.memberWidths : "members"} averaged inside one .keras file)`;
      return spec;
    }

    return spec;
  }

  function mArchShortDesc(arch, spec) {
    if (spec.family === "dense") {
      if (spec.inShape[0] === 5) return "5-statistic linear softmax";
      if (!spec.hiddenUnits.length) return "1,024-pixel linear softmax";
      return `${spec.hiddenUnits.length}-layer dense MLP (${spec.hiddenUnits.join("-")})`;
    }
    if (spec.family === "conv") {
      const parts = [`${spec.nStages}-stage`];
      if (spec.convsPerStage >= 2 && !spec.hasSkip) parts.push(`${spec.convsPerStage}-conv`);
      if (spec.downsampling === "stride-2 convolutions") parts.push("stride-2");
      if (spec.hasSkip) parts.push(spec.blocksPerStage === 2 ? "2-block residual" : "residual");
      if (spec.stageNorm !== "none") parts.push(spec.stageNorm);
      if (spec.hasSE) parts.push("SE");
      parts.push(`CNN (${spec.stageWidths.join("-")})`);
      if (spec.inputTransform.kind !== "raw") parts.push(`with ${spec.inputTransform.label}`);
      if (spec.hasDisk) parts.push("and a fixed inner-disk branch");
      if (spec.head !== "GAP") parts.push(`+ ${spec.head} head`);
      return parts.join(" ");
    }
    const extra5i = (spec.inputTransform.kind === "sinv" ? ` on ${spec.inputTransform.label}` : "") + (spec.hasDisk ? " with a fixed inner-disk branch" : "");
    if (spec.family === "resnet20") {
      return `${spec.preact ? "pre-activation " : ""}CIFAR ResNet-20 (${spec.stageWidths.join("-")}, ${spec.bnFolded ? "9 residual blocks, BN folded" : "9 BN blocks"})${extra5i}`;
    }
    if (spec.family === "xception") {
      return `mini-Xception (${spec.stageWidths.join("-")} depthwise-separable blocks${spec.bnFolded ? ", BN folded" : ""})${extra5i}`;
    }
    if (spec.family === "convnext") {
      return "micro ConvNeXt (7×7 depthwise convolutions + LayerNorm)";
    }
    if (spec.family === "pretrained") {
      return `${spec.frozen ? "frozen" : "fine-tuned"} ${spec.subLayers}-layer ImageNet MobileNetV3Small`;
    }
    if (spec.family === "polar") {
      return `${spec.inputTransform.logRadius ? "log-radius" : "linear-radius"} 16×64 polar half-plane CNN with circular angle padding`;
    }
    if (spec.family === "dual_branch" || spec.family === "ensemble") {
      return spec.desc;
    }
    return arch.plainName;
  }

  function mJoinClauses(items) {
    if (!items.length) return "";
    const capped = items[0].charAt(0).toUpperCase() + items[0].slice(1);
    if (items.length === 1) return capped;
    if (items.length === 2) return capped + " and " + items[1];
    return capped + ", " + items.slice(1, -1).join(", ") + ", and " + items[items.length - 1];
  }

  // Generate an accurate morph description for ANY from -> to architecture pair,
  // adding the conceptual base as context whenever prevArch is not that base.
  function mDescribeMorph(prevArch, nextArch) {
    if (!prevArch || !nextArch || prevArch.id === nextArch.id) return "";
    const A = mArchSpec(prevArch);
    const B = mArchSpec(nextArch);
    let core = "";

    if (A.family === "dense" && B.family === "dense") {
      if (A.inShape[0] === 5 && B.inShape[0] !== 5) {
        core = "Replaces the 5 summary statistics with all 32×32 normalised pixels flattened to a 1,024-vector" +
          (B.hiddenUnits.length ? ` and inserts hidden layer(s) (${B.hiddenUnits.join(" → ")} units)` : "");
      } else if (B.inShape[0] === 5 && A.inShape[0] !== 5) {
        core = "Replaces the flattened 32×32 pixels with the 5 global summary statistics (linear softmax)";
      } else {
        const ha = A.hiddenUnits, hb = B.hiddenUnits;
        if (ha.length === 0 && hb.length === 1) {
          core = `Inserts a ${hb[0]}-unit ReLU hidden layer between the flattened 1,024 pixels and the 9-class head`;
        } else if (ha.length === 1 && hb.length === 0) {
          core = `Removes the ${ha[0]}-unit ReLU hidden layer, returning to linear softmax on the 1,024 pixels`;
        } else if (ha.length === 1 && hb.length === 1) {
          core = `${hb[0] > ha[0] ? "Widens" : "Narrows"} the dense hidden layer from ${ha[0]} to ${hb[0]} units`;
        } else if (ha.length === 1 && hb.length > 1) {
          core = `Replaces the single ${ha[0]}-unit hidden layer with ${hb.length} stacked hidden layers (${hb.join(" → ")} units)`;
        } else if (hb.length === 1 && ha.length > 1) {
          core = `Replaces the ${ha.length}-layer hidden stack (${ha.join(" → ")}) with a single ${hb[0]}-unit hidden layer`;
        } else if (hb.length === ha.length + 1 && ha.every((u, i) => hb[i] === u)) {
          core = `Appends a ${hb[hb.length - 1]}-unit ReLU layer to the dense stack (${ha.join(" → ")} to ${hb.join(" → ")} units)`;
        } else if (ha.length === hb.length + 1 && hb.every((u, i) => ha[i] === u)) {
          core = `Removes the last hidden layer from the dense stack (${ha.join(" → ")} to ${hb.join(" → ")} units)`;
        } else {
          core = `Changes the dense hidden stack from ${ha.join(" → ") || "linear"} to ${hb.join(" → ") || "linear"} units`;
        }
      }
    } else if (A.family === "conv" && B.family === "conv") {
      const ch = [];
      // 1. Input transform
      if (A.inputTransform.label !== B.inputTransform.label) {
        const tA = A.inputTransform, tB = B.inputTransform;
        if (tA.kind === "raw") {
          ch.push(tB.kind === "inv_concat" ? `switches to ${tB.label} before AddCoords2D` : `inserts ${tB.label} before Normalization`);
        } else if (tB.kind === "raw") {
          ch.push(`removes ${tA.label}`);
        } else if (tA.kind === "crop" && tB.kind === "crop") {
          ch.push(`${tB.crop < tA.crop ? "tightens" : "widens"} CenterCrop2D from ${tA.crop}×${tA.crop} to ${tB.crop}×${tB.crop}`);
        } else if (tA.kind === "log1p" && tB.kind === "log1p") {
          ch.push(`${tB.scale > tA.scale ? "strengthens" : "reduces"} Log1pTransform scaling from ${tA.scale}x to ${tB.scale}x`);
        } else if (tA.kind === "inv" && tB.kind === "inv") {
          ch.push(`switches InverseSpectrum2D from ${tA.mode === "autocorr" ? "sq-inv" : "zero-phase"} to ${tB.mode === "autocorr" ? "sq-inv" : "zero-phase"}`);
        } else {
          ch.push(`swaps ${tA.label} for ${tB.label}`);
        }
      }
      // 2. Input normalization
      if (A.normScope !== B.normScope) {
        if (A.normScope === "none") ch.push(`adds ${B.normScope} Normalization`);
        else if (B.normScope === "none") ch.push(`removes ${A.normScope} Normalization`);
        else ch.push(`switches Normalization from ${A.normScope} to ${B.normScope}`);
      }
      // 3. Coordinate channels
      if (A.coords !== B.coords || A.coordsLayer !== B.coordsLayer) {
        if (A.coords === "none") ch.push(`appends ${B.coordsLayer} ${B.coords}`);
        else if (B.coords === "none") ch.push(`removes ${A.coordsLayer} ${A.coords}`);
        else if (A.coordsLayer !== B.coordsLayer) ch.push(`swaps ${A.coordsLayer} ${A.coords} for ${B.coordsLayer} ${B.coords}`);
        else ch.push(`changes ${B.coordsLayer} channels from ${A.coords} to ${B.coords}`);
      }
      // 4. Stages & widths
      const wA = A.stageWidths.join("-"), wB = B.stageWidths.join("-");
      if (A.nStages !== B.nStages) {
        ch.push(`changes backbone from ${A.nStages} stages (${wA}) to ${B.nStages} stages (${wB})`);
      } else if (wA !== wB) {
        ch.push(`${B.stageWidths[0] > A.stageWidths[0] ? "widens" : "narrows"} stage channels from ${wA} to ${wB}`);
      }
      // 5. Convs / blocks per stage
      if (A.hasSkip && B.hasSkip && A.blocksPerStage !== B.blocksPerStage) {
        ch.push(`changes residual depth from ${A.blocksPerStage} to ${B.blocksPerStage} block(s) per stage`);
      } else if (A.convsPerStage !== B.convsPerStage) {
        ch.push(`changes convolutions per stage from ${A.convsPerStage} to ${B.convsPerStage}`);
      }
      // 6. Padding, stem kernel, downsampling
      if (A.padding !== B.padding) ch.push(`switches Conv2D padding from ${A.padding} to ${B.padding}`);
      if (A.k5Stem !== B.k5Stem) ch.push(B.k5Stem ? "widens the first Conv2D kernel from 3×3 to 5×5" : "returns the first Conv2D kernel from 5×5 to 3×3");
      if (A.downsampling !== B.downsampling) ch.push(`changes downsampling from ${A.downsampling} to ${B.downsampling}`);
      // 7. Residual skips, stage norm, SE
      if (A.hasSkip !== B.hasSkip) ch.push(B.hasSkip ? "adds 1×1 residual skip connections" : "removes residual skip connections");
      if (A.stageNorm !== B.stageNorm) {
        if (A.stageNorm === "none") ch.push(`inserts ${B.stageNorm} in every stage`);
        else if (B.stageNorm === "none") ch.push(`removes ${A.stageNorm}`);
        else ch.push(`replaces ${A.stageNorm} with ${B.stageNorm}`);
      }
      if (A.hasSE !== B.hasSE) ch.push(B.hasSE ? "adds Squeeze-and-Excitation channel gating" : "removes Squeeze-and-Excitation gating");
      if (A.activation !== B.activation) ch.push(`switches the convolution activations from ${A.activation} to ${B.activation}`);
      if (A.hasDisk !== B.hasDisk) ch.push(B.hasDisk ? "adds a fixed inner-disk branch (InnerDiskExtract, frozen PCA projection, Dense 32) beside the convolutions" : "removes the fixed inner-disk branch (InnerDiskExtract, frozen PCA projection, Dense 32)");
      // 8. Head
      if (A.head !== B.head) ch.push(`replaces the ${A.head} head with ${B.head}`);

      core = ch.length ? mJoinClauses(ch) : `Adjusts convolutional configuration from ${prevArch.id} to ${nextArch.id}`;
    } else if (A.family === "resnet20" && B.family === "resnet20") {
      const ch = [];
      if (A.preact !== B.preact) {
        ch.push(B.preact ? "switches CIFAR ResNet-20 to BN-ReLU-Conv pre-activation ordering" : "returns CIFAR ResNet-20 to post-activation Conv-BN-ReLU ordering");
      }
      if (A.baseWidth !== B.baseWidth) {
        ch.push(`${B.baseWidth > A.baseWidth ? "widens" : "narrows"} CIFAR ResNet-20 channels from ${A.stageWidths.join("-")} to ${B.stageWidths.join("-")} across all 9 residual blocks`);
      }
      mStage5iClauses(A, B).forEach(c => ch.push(c));
      core = ch.length ? mJoinClauses(ch) : `Keeps the CIFAR ResNet-20 layers of ${prevArch.id}`;
    } else if (A.family === "xception" && B.family === "xception") {
      const wA = A.stageWidths.join("-"), wB = B.stageWidths.join("-");
      const ch = [];
      if (wA !== wB) ch.push(`${B.stageWidths[0] >= A.stageWidths[0] ? "widens" : "narrows"} mini-Xception separable residual widths from ${wA} to ${wB}`);
      mStage5iClauses(A, B).forEach(c => ch.push(c));
      core = ch.length ? mJoinClauses(ch) : `Keeps the mini-Xception layers of ${prevArch.id}`;
    } else if (A.family === "pretrained" && B.family === "pretrained") {
      const ch = [];
      if (A.subLayers !== B.subLayers) {
        ch.push(B.subLayers < A.subLayers
          ? `truncates MobileNetV3Small from ${A.subLayers} to ${B.subLayers} internal layers`
          : `restores the full ${B.subLayers}-layer MobileNetV3Small backbone (from ${A.subLayers} layers)`);
      }
      if (A.frozen !== B.frozen) {
        ch.push(B.frozen ? "freezes the ImageNet backbone weights" : "unfreezes all 897,161 backbone parameters for end-to-end fine-tuning");
      }
      if (JSON.stringify(A.hiddenUnits) !== JSON.stringify(B.hiddenUnits)) {
        ch.push(B.hiddenUnits.length ? `adds a ${B.hiddenUnits.join("-")}-unit ReLU head` : "replaces the hidden ReLU head with direct GAP → Softmax 9");
      }
      core = mJoinClauses(ch);
    } else if (A.family === "polar" && B.family === "polar") {
      core = B.inputTransform.logRadius
        ? "Switches PolarHalfPlane2D from linear radius spacing to geometric log-radius spacing on the 16×64 polar grid"
        : "Switches PolarHalfPlane2D from log-radius spacing back to linear radius spacing on the 16×64 polar grid";
    } else if (A.family === "dual_branch" && B.family === "dual_branch") {
      core = `Switches from a ${A.desc} to a ${B.desc}`;
    } else if (A.family === "ensemble" && B.family === "ensemble") {
      if (A.nMembers !== B.nMembers) {
        const cropNote = B.hasCrop && !A.hasCrop ? " by adding a 24×24-crop member" : (A.hasCrop && !B.hasCrop ? " by dropping the 24×24-crop member" : "");
        core = `${B.nMembers > A.nMembers ? "Expands" : "Reduces"} the packaged ${B.isRes ? "compact residual " : ""}ensemble from ${A.nMembers} to ${B.nMembers} members${cropNote} (width ${B.memberWidths} averaged inside one .keras file)`;
      } else {
        core = `Changes the packaged 2-member ensemble from ${A.isRes ? "compact residual " : ""}width ${A.memberWidths} to ${B.isRes ? "compact residual " : ""}width ${B.memberWidths}`;
      }
    } else {
      core = `Switches from ${mArchShortDesc(prevArch, A)} to ${mArchShortDesc(nextArch, B)}`;
    }

    const baseCtx = nextArch.baseContext && nextArch.baseId && prevArch.id !== nextArch.baseId
      ? ` (compare ${nextArch.baseContext})`
      : "";
    const accCmp = mFmtMorphAccComparison(prevArch, nextArch);
    return `${core}${baseCtx}. Parameters: ${mFmtInt(prevArch.trainableParams)} → ${mFmtInt(nextArch.trainableParams)}; ${accCmp}.`;
  }

  function mFmtCpu(ms) {
    if (ms == null || !isFinite(ms)) return "n/a";
    return Number(ms).toPrecision(3) + " ms/img";
  }

  function mFmtFlops(f) {
    if (f >= 1e9) return (f / 1e9).toFixed(2) + "G";
    if (f >= 1e6) return (f / 1e6).toFixed(1) + "M";
    if (f >= 1e3) return (f / 1e3).toFixed(1) + "k";
    return String(f);
  }

  function mFmtShape(sh) {
    if (!Array.isArray(sh)) return "";
    if (sh.length === 1) return sh[0] === 9 ? "9 classes" : mFmtInt(sh[0]) + "-vec";
    return sh.join("×");
  }

  // Proportional oblique 3D tensor slab geometry from [H, W, C] or [D].
  function mSlabDims(shape, scale, opts) {
    const sc = scale || 1;
    const o = opts || {};
    if (!Array.isArray(shape) || shape.length === 1) {
      const d = Array.isArray(shape) ? shape[0] : 9;
      return {
        is1D: true,
        isSoftmax: d === 9,
        w: Math.round((d === 9 ? 42 : 16) * sc),
        h: Math.round(Math.min(58, Math.max(22, 16 + Math.log2(d + 1) * 4.5)) * sc),
        thick: 0
      };
    }
    const H = shape[0], W = shape[1], C = shape[2] || 1;
    const hMap = d => {
      if (d >= 96) return 60;
      if (d >= 48) return 54;
      if (d >= 32) return 48;
      if (d >= 24) return 40;
      if (d >= 20) return 35;
      if (d >= 16) return 31;
      if (d >= 12) return 26;
      if (d >= 8)  return 22;
      if (d >= 6)  return 18;
      return 15;
    };
    const faceH = Math.round(hMap(H) * sc);
    const ratio = W / Math.max(1, H);
    const faceW = Math.round(Math.min(46, Math.max(11, faceH * 0.62 * Math.min(1.65, Math.max(0.65, ratio)))) * sc);
    const skewY = -Math.round(faceW * 0.48);
    const thick = o.linearThick
      ? Math.round(Math.min(34, Math.max(4, (C * 0.21) * sc)))
      : Math.round(Math.min(36, Math.max(6, 4.5 + Math.log2(C + 1) * 3.4)) * sc);
    return { is1D: false, faceW, faceH, skewY, thick };
  }

  // Draw one oblique 3D tensor slab or 1D vector bar centered horizontally at cx, vertically at cy.
  function mDrawSlab3D(parent, cx, cy, shape, kind, opts) {
    const o = opts || {};
    const dims = mSlabDims(shape, o.scale || 1, o);
    const g = mSvgEl("g", { class: "ms-slab ms-k-" + (kind || "conv") + (o.frozen ? " is-frozen" : "") }, parent);
    if (dims.is1D) {
      if (dims.isSoftmax) {
        const bars = [0.22, 0.34, 0.18, 0.86, 0.25, 0.42, 0.16, 0.31, 0.19];
        const bw = Math.max(3, Math.round(4 * (o.scale || 1)));
        const gap = Math.max(1, Math.round(1.5 * (o.scale || 1)));
        const totW = bars.length * (bw + gap) - gap;
        const x0 = cx - totW / 2;
        const baseY = cy + dims.h / 2;
        bars.forEach((v, bi) => {
          const bh = Math.max(4, Math.round(v * dims.h));
          mSvgEl("rect", {
            x: (x0 + bi * (bw + gap)).toFixed(1),
            y: (baseY - bh).toFixed(1),
            width: bw,
            height: bh,
            rx: 1,
            class: bi === 3 ? "ms-bar-hi" : "ms-bar"
          }, g);
        });
        return { g, left: x0 - 2, right: x0 + totW + 2, top: cy - dims.h / 2, bot: baseY };
      }
      const x0 = cx - dims.w / 2;
      const y0 = cy - dims.h / 2;
      mSvgEl("rect", { x: x0.toFixed(1), y: y0.toFixed(1), width: dims.w, height: dims.h, rx: 3, class: "ms-front" }, g);
      return { g, left: x0, right: x0 + dims.w, top: y0, bot: y0 + dims.h };
    }
    const thickScale = o.thickScale != null ? o.thickScale : 1;
    const t = Math.max(5, Math.round(dims.thick * thickScale));
    const totalW = t + dims.faceW;
    const x = cx - totalW / 2;
    const y = cy - (dims.faceH + dims.skewY) / 2;
    const p0 = [x, y], p1 = [x + dims.faceW, y + dims.skewY], p2 = [x + dims.faceW, y + dims.skewY + dims.faceH], p3 = [x, y + dims.faceH];
    const q0 = [x + t, y], q1 = [p1[0] + t, p1[1]], q2 = [p2[0] + t, p2[1]], q3 = [p3[0] + t, p3[1]];
    const poly = (pts, cls) => mSvgEl("polygon", {
      points: pts.map(p => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" "),
      class: cls,
      "stroke-linejoin": "round"
    }, g);
    poly([p0, p1, q1, q0], "ms-top");
    poly([p0, q0, q3, p3], "ms-side");
    poly([q0, q1, q2, q3], "ms-front");
    return { g, left: x, right: x + totalW, top: p1[1], bot: p3[1] };
  }

  function mDrawArrow(parent, x1, y1, x2, y2, done) {
    const cls = done ? "m-arr-done" : "m-arr";
    const hcls = done ? "m-arr-h-done" : "m-arr-h";
    if (Math.abs(y1 - y2) < 1) {
      mSvgEl("line", { x1: x1.toFixed(1), y1: y1.toFixed(1), x2: (x2 - 6).toFixed(1), y2: y2.toFixed(1), class: cls }, parent);
    } else {
      const mx = (x1 + x2) / 2;
      mSvgEl("path", {
        d: `M${x1.toFixed(1)},${y1.toFixed(1)} C${mx.toFixed(1)},${y1.toFixed(1)} ${mx.toFixed(1)},${y2.toFixed(1)} ${(x2 - 6).toFixed(1)},${y2.toFixed(1)}`,
        class: cls
      }, parent);
    }
    mSvgEl("polygon", {
      points: `${(x2 - 7).toFixed(1)},${(y2 - 3.5).toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)} ${(x2 - 7).toFixed(1)},${(y2 + 3.5).toFixed(1)}`,
      class: hcls
    }, parent);
  }

  // Compute indices of visualSteps in archB that are new or changed relative to archA.
  function mComputeDiffIndices(archA, archB) {
    const set = new Set();
    if (!archA || !archB || archA.id === archB.id) return set;
    const sa = archA.visualSteps || [];
    const sb = archB.visualSteps || [];
    const aKeys = new Set(sa.map(s => s.cls + "|" + JSON.stringify(s.outShape) + "|" + (!!s.hasSkip) + "|" + (!!s.hasBN) + "|" + (!!s.hasSE) + "|" + (!!s.frozen)));
    sb.forEach((s, idx) => {
      const k = s.cls + "|" + JSON.stringify(s.outShape) + "|" + (!!s.hasSkip) + "|" + (!!s.hasBN) + "|" + (!!s.hasSE) + "|" + (!!s.frozen);
      if (!aKeys.has(k)) set.add(idx);
    });
    if (set.size === 0 && sb.length !== sa.length) {
      for (let i = Math.min(sa.length, sb.length); i < sb.length; i++) set.add(i);
    }
    return set;
  }

  // Compute layout coordinates for any architecture's visualSteps (single-track, dual-track, or triple-track).
  function mLayoutSteps(arch, compact) {
    const steps = arch.visualSteps || [];
    const DX = compact ? 98 : 114;
    const PAD_X = compact ? 54 : 64;
    const hasTop = steps.some(s => s.branch === "top");
    const hasMid = steps.some(s => s.branch === "mid");
    const hasBot = steps.some(s => s.branch === "bottom");
    const multi = hasTop && hasBot;

    const nodes = [];
    const edges = [];

    if (!multi) {
      const cy = compact ? 54 : 108;
      steps.forEach((s, i) => {
        const cx = PAD_X + i * DX;
        nodes.push({ step: s, idx: i, cx, cy });
        if (i > 0) edges.push([i - 1, i]);
      });
      const W = Math.max(compact ? 380 : 620, PAD_X * 2 + Math.max(0, steps.length - 1) * DX);
      const H = compact ? 128 : 254;
      return { nodes, edges, W, H, multi: false, trackYs: [cy] };
    }

    // Parallel branches: shared left -> top / (mid) / bottom tracks -> merge right
    const shared = [], top = [], mid = [], bot = [], merge = [];
    steps.forEach((s, i) => {
      const item = { step: s, idx: i };
      if (s.branch === "shared") shared.push(item);
      else if (s.branch === "top") top.push(item);
      else if (s.branch === "mid") mid.push(item);
      else if (s.branch === "bottom") bot.push(item);
      else merge.push(item);
    });
    const maxBranchLen = Math.max(top.length, mid.length, bot.length);
    const tracks = hasMid ? 3 : 2;
    const ys = hasMid
      ? (compact ? [58, 184, 310] : [92, 266, 440])
      : (compact ? [58, 184] : [92, 266]);
    const cyMid = (ys[0] + ys[ys.length - 1]) / 2;

    const byIdx = {};
    shared.forEach((it, j) => {
      const n = { ...it, cx: PAD_X + j * DX, cy: cyMid };
      nodes.push(n); byIdx[it.idx] = n;
      if (j > 0) edges.push([shared[j - 1].idx, it.idx]);
    });
    const branchStartCol = shared.length;
    const placeTrack = (arr, ty) => {
      arr.forEach((it, j) => {
        const n = { ...it, cx: PAD_X + (branchStartCol + j) * DX, cy: ty };
        nodes.push(n); byIdx[it.idx] = n;
        if (j === 0 && shared.length) edges.push([shared[shared.length - 1].idx, it.idx]);
        if (j > 0) edges.push([arr[j - 1].idx, it.idx]);
      });
    };
    placeTrack(top, ys[0]);
    if (hasMid) placeTrack(mid, ys[1]);
    placeTrack(bot, ys[ys.length - 1]);

    const mergeStartCol = branchStartCol + maxBranchLen;
    merge.forEach((it, j) => {
      const n = { ...it, cx: PAD_X + (mergeStartCol + j) * DX, cy: cyMid };
      nodes.push(n); byIdx[it.idx] = n;
      if (j === 0) {
        if (top.length) edges.push([top[top.length - 1].idx, it.idx]);
        if (mid.length) edges.push([mid[mid.length - 1].idx, it.idx]);
        if (bot.length) edges.push([bot[bot.length - 1].idx, it.idx]);
      } else {
        edges.push([merge[j - 1].idx, it.idx]);
      }
    });
    nodes.sort((a, b) => a.idx - b.idx);
    const totalCols = mergeStartCol + merge.length;
    const W = Math.max(compact ? 480 : 680, PAD_X * 2 + Math.max(0, totalCols - 1) * DX);
    const H = compact ? (ys[ys.length - 1] + 74) : (ys[ys.length - 1] + 144);
    return { nodes, edges, W, H, multi: true, trackYs: ys, tracks };
  }

  // Draw an architecture SVG (used in Lab 1 Data-Flow Player, Lab 2 Grid Explorer, and mini cards).
  function mRenderArchSvg(svg, arch, opts) {
    const o = opts || {};
    const compact = !!o.compact;
    const activeIdx = o.activeIdx != null ? o.activeIdx : -1;
    const diffSet = o.diffSet || new Set();
    const morphP = o.morphP != null ? o.morphP : 1;
    const flowEdge = o.flowEdge || null; // { fromIdx, toIdx, t }
    const odoParams = o.odoParams;

    const lay = mLayoutSteps(arch, compact);
    svg.setAttribute("viewBox", `0 0 ${lay.W} ${lay.H}`);
    svg.setAttribute("width", String(lay.W));
    svg.setAttribute("height", String(lay.H));
    svg.innerHTML = "";

    const titleEl = mSvgEl("title", {}, svg);
    titleEl.textContent = arch.plainName + " (" + arch.id + "): " + arch.visualSteps.length + " stages, " + mFmtInt(arch.totalParams) + " total parameters";

    const layerBg = mSvgEl("g", {}, svg);
    const layerSlabs = mSvgEl("g", {}, svg);
    const layerFore = mSvgEl("g", {}, svg);

    const boxes = {};
    lay.nodes.forEach(n => {
      const s = n.step;
      const isDiff = diffSet.has(n.idx);
      const isActive = n.idx === activeIdx;
      const isFuture = activeIdx >= 0 && n.idx > activeIdx && !compact;
      const gStep = mSvgEl("g", {
        class: "m-step" + (isFuture ? " m-dimmed" : ""),
        "data-step-idx": n.idx,
        tabindex: compact ? "-1" : "0",
        role: compact ? "presentation" : "button",
        "aria-label": `${s.label}, output ${mFmtShape(s.outShape)}, ${mFmtInt(s.params)} parameters`
      }, layerSlabs);

      // Highlight halo behind active or changed step
      const haloW = compact ? 76 : 92;
      const haloH = compact ? 64 : 84;
      if (isDiff) {
        mSvgEl("rect", {
          x: (n.cx - haloW / 2).toFixed(1),
          y: (n.cy - haloH / 2 - 4).toFixed(1),
          width: haloW,
          height: haloH,
          rx: 8,
          class: "m-diff-halo",
          opacity: (0.4 + 0.6 * morphP).toFixed(2)
        }, layerBg);
        const badgeY = compact ? (n.cy - haloH / 2 - 14) : (n.cy - haloH / 2 - 17);
        const bw = 66;
        mSvgEl("rect", { x: (n.cx - bw / 2).toFixed(1), y: badgeY.toFixed(1), width: bw, height: 15, rx: 7, class: "m-diff-badge" }, layerFore);
        mSvgEl("text", { x: n.cx.toFixed(1), y: (badgeY + 11.5).toFixed(1), "text-anchor": "middle", class: "m-diff-badge-txt" }, layerFore).textContent = "CHANGED";
      } else if (isActive) {
        mSvgEl("rect", {
          x: (n.cx - haloW / 2).toFixed(1),
          y: (n.cy - haloH / 2 - 4).toFixed(1),
          width: haloW,
          height: haloH,
          rx: 8,
          class: "m-active-halo"
        }, layerBg);
      }

      // Transparent focus/click hit rect
      if (!compact) {
        mSvgEl("rect", {
          x: (n.cx - 48).toFixed(1),
          y: (n.cy - 44).toFixed(1),
          width: 96,
          height: 112,
          rx: 6,
          fill: "transparent",
          class: "m-hit"
        }, gStep);
      }

      const tScale = isDiff ? (0.62 + 0.38 * morphP) : 1;
      const b = mDrawSlab3D(gStep, n.cx, n.cy, s.outShape, s.kind, {
        scale: compact ? 0.78 : 1,
        thickScale: tScale,
        frozen: !!s.frozen
      });
      boxes[n.idx] = { ...b, cx: n.cx, cy: n.cy };

      // Optional micro-tag (BN, SE, Frozen) when not covered by CHANGED pill
      if (!isDiff && (s.hasBN || s.hasSE || s.frozen)) {
        const tag = s.frozen ? "FROZEN" : (s.hasBN && s.hasSE ? "BN+SE" : (s.hasBN ? "BN" : "SE"));
        const tw = tag.length * 7 + 10;
        const ty = b.top - (s.hasSkip ? 34 : 20);
        if (ty >= 4) {
          mSvgEl("rect", { x: (n.cx - tw / 2).toFixed(1), y: ty.toFixed(1), width: tw, height: 15, rx: 7, class: "m-badge-bg" }, layerFore);
          mSvgEl("text", { x: n.cx.toFixed(1), y: (ty + 11.5).toFixed(1), "text-anchor": "middle", class: "m-badge-txt" }, layerFore).textContent = tag;
        }
      }

      // Residual skip arc drawn in foreground painter's order
      if (s.hasSkip) {
        const ax1 = b.left - 8;
        const ax2 = b.right + 8;
        const ay = n.cy - 4;
        const peakY = Math.max(18, b.top - 22);
        const pathD = `M${ax1.toFixed(1)},${ay.toFixed(1)} Q${n.cx.toFixed(1)},${peakY.toFixed(1)} ${ax2.toFixed(1)},${ay.toFixed(1)}`;
        const pEl = mSvgEl("path", { d: pathD, class: "m-skip" }, layerFore);
        if (isDiff && morphP < 1) {
          const approxLen = (ax2 - ax1) * 1.45;
          pEl.setAttribute("stroke-dasharray", String(approxLen));
          pEl.setAttribute("stroke-dashoffset", String((approxLen * (1 - morphP)).toFixed(1)));
        }
        mSvgEl("circle", { cx: ax2.toFixed(1), cy: ay.toFixed(1), r: 7.5, class: "m-plus-bg" }, layerFore);
        mSvgEl("text", { x: ax2.toFixed(1), y: (ay + 3.8).toFixed(1), "text-anchor": "middle", class: "m-plus-txt" }, layerFore).textContent = "+";
      }

      // Text labels cleanly below slab (fixed rows, never overlapping)
      const shortTxt = s.short.length > 15 ? s.short.slice(0, 14) + "…" : s.short;
      const lblY = compact ? (n.cy + 44) : (n.cy + 56);
      mSvgEl("text", { x: n.cx.toFixed(1), y: lblY.toFixed(1), "text-anchor": "middle", class: "m-lbl" }, gStep).textContent = shortTxt;
      mSvgEl("text", { x: n.cx.toFixed(1), y: (lblY + 15).toFixed(1), "text-anchor": "middle", class: "m-dim" }, gStep).textContent = mFmtShape(s.outShape);
      if (!compact) {
        const pTxt = s.params > 0 ? ("+" + mFmtInt(s.params) + " p") : "0 p";
        mSvgEl("text", { x: n.cx.toFixed(1), y: (lblY + 30).toFixed(1), "text-anchor": "middle", class: "m-par" }, gStep).textContent = pTxt;
      }
    });

    // Foreground connecting arrows (painter's order: after slabs)
    lay.edges.forEach(([u, v]) => {
      const bu = boxes[u], bv = boxes[v];
      if (!bu || !bv) return;
      const x1 = bu.right + 4;
      const x2 = bv.left - 4;
      if (x2 > x1 + 4) {
        const done = activeIdx >= 0 && v <= activeIdx;
        mDrawArrow(layerFore, x1, bu.cy, x2, bv.cy, done);
      }
    });

    // Animated traveling signal pulse during data-flow transition
    if (flowEdge && boxes[flowEdge.fromIdx] && boxes[flowEdge.toIdx]) {
      const bu = boxes[flowEdge.fromIdx], bv = boxes[flowEdge.toIdx];
      const t = flowEdge.t;
      const px = bu.right + (bv.left - bu.right) * t;
      const py = bu.cy + (bv.cy - bu.cy) * t;
      mSvgEl("circle", { cx: px.toFixed(1), cy: py.toFixed(1), r: 6.5, class: "m-pulse" }, layerFore);
    }

    // Live cumulative parameter odometer bar at bottom of Lab 1 SVG
    if (!compact && activeIdx >= 0) {
      const odoY = lay.H - 34;
      const barX = 16;
      const barW = lay.W - 32;
      const curP = odoParams != null ? odoParams : arch.visualSteps.slice(0, activeIdx + 1).reduce((a, s) => a + s.params, 0);
      const totP = Math.max(1, arch.totalParams);
      const frac = Math.min(1, curP / totP);
      mSvgEl("rect", { x: barX, y: odoY, width: barW, height: 22, rx: 6, class: "m-odo-bg" }, layerFore);
      if (frac > 0) {
        mSvgEl("rect", { x: barX + 1, y: odoY + 1, width: Math.max(4, (barW - 2) * frac).toFixed(1), height: 20, rx: 5, class: "m-odo-fill", opacity: "0.2" }, layerFore);
      }
      const pctStr = arch.totalParams > 0 ? ((curP / arch.totalParams) * 100).toFixed(1) + "%" : "100%";
      mSvgEl("text", { x: barX + 10, y: odoY + 15, class: "m-odo-txt" }, layerFore).textContent =
        `Cumulative parameters through step ${activeIdx + 1}: ${mFmtInt(curP)} / ${mFmtInt(arch.totalParams)} (${pctStr})`;
    }
  }

  /* ---------------------------------------------------------------------
     WIDGET 1: REUSABLE DATA-FLOW PLAYER & CONSECUTIVE MODEL MORPH
     --------------------------------------------------------------------- */
  function initModelsPlayer(root) {
    const D = window.MODELS_DATA;
    if (!D || !D.architectures) return;
    const archs = D.architectures;
    const byId = {};
    archs.forEach((a, i) => { byId[a.id] = { arch: a, idx: i }; });

    const sel = root.querySelector('[data-mp="select"]');
    const slider = root.querySelector('[data-mp="step"]');
    const svg = root.querySelector(".mp-svg");
    const metaStrip = root.querySelector("[data-mp-meta]");
    const explainBody = root.querySelector("[data-mp-explain]");
    const outOrder = root.querySelector('[data-mp-out="order"]');
    const outStage = root.querySelector('[data-mp-out="stage"]');
    const outStepLabel = root.querySelector('[data-mp-out="step-label"]');
    const outStepPos = root.querySelector('[data-mp-out="step-pos"]');
    const btnPlay = root.querySelector("[data-mp-play]");
    const btnPrev = root.querySelector("[data-mp-prev]");
    const btnNext = root.querySelector("[data-mp-next]");
    const btnMPrev = root.querySelector("[data-mp-model-prev]");
    const btnMNext = root.querySelector("[data-mp-model-next]");
    const resetBtn = root.querySelector(".btn-reset");
    const plotBox = root.querySelector(".s2-plot");

    // Populate grouped <select> in exact experiment order
    const stages = [];
    const stageMap = {};
    archs.forEach(a => {
      if (!stageMap[a.stageLabel]) {
        stageMap[a.stageLabel] = [];
        stages.push(a.stageLabel);
      }
      stageMap[a.stageLabel].push(a);
    });
    sel.innerHTML = "";
    stages.forEach(lbl => {
      const og = document.createElement("optgroup");
      og.label = lbl;
      stageMap[lbl].forEach(a => {
        const opt = document.createElement("option");
        opt.value = a.id;
        opt.textContent = `#${a.order} · ${a.plainName} (${a.id}, ${mFmtInt(a.trainableParams)}p)`;
        og.appendChild(opt);
      });
      sel.appendChild(og);
    });

    const MORPHS = {
      "r4-r5":    { from: "rung4", to: "rung5", story: "Adding AddCoords2D (u, v, r) thickens the 32×32 input slab from 1 to 4 channels for +864 weights and lifts accuracy by +0.98 pp over 5 paired seeds (81.65% to 82.63%; Rung 5 10-seed mean is 82.21%, and 83.17% at patience 30)." },
      "s3-s4":    { from: "grid_s3_w32_c2", to: "grid_s4_w32_c2", story: "Adding a fourth pooling and convolution stage (4×4×256) multiplies parameters 4.1× (288,457 to 1,174,857) yet drops paired seed-0 validation accuracy from 84.50% to 84.18% (−0.31 pp, paired seed 0; main 5-seed mean is 84.48% ± 0.11)." },
      "w16-w32":  { from: "grid_s3_w16_c2", to: "grid_s3_w32_c2", story: "Doubling base width from 16 to 32 thickens every convolutional slab and lifts paired seed-0 validation accuracy from 83.41% to 84.50% (+1.09 pp, paired seed 0; main 5-seed mean is 84.48% ± 0.11)." },
      "w32-w64":  { from: "grid_s3_w32_c2", to: "grid_s3_w64_c2", story: "Doubling width again from 32 to 64 thickens slabs 4× in parameters (288,457 to 1,148,297) yet changes accuracy by −0.03 pp over 5 paired seeds (84.48% to 84.45%), demonstrating capacity saturation." },
      "plain-res":{ from: "grid_s3_w32_c2", to: "2x2_res", story: "Adding green 1×1 residual skip connections across all three stages adds 10,592 weights and ties the plain main model over 5 paired seeds (84.48% to 84.40%, −0.08 pp)." },
      "spec-inv": { from: "grid_s3_w32_c2", to: "item18_inv_autocorr", story: "Inserting fixed InverseSpectrum2D (squared-input inverse FFT) before Normalization on the Step 5C tuned main model costs 0 extra weights and gains +0.26 pp over 5 paired seeds (86.23% to 86.49%), reaching 86.64% ± 0.16 over 10 seeds when distilled." }
    };

    const S = {
      archId: "rung5",
      prevArchId: "rung4",
      stepIdx: 0,
      diffSet: new Set(),
      morphNote: "",
      playing: false,
      playTimer: null,
      rafId: null
    };

    function stopAnim() {
      if (S.playTimer) { clearTimeout(S.playTimer); S.playTimer = null; }
      if (S.rafId) { cancelAnimationFrame(S.rafId); S.rafId = null; }
      S.playing = false;
      btnPlay.textContent = "Play";
      btnPlay.setAttribute("aria-pressed", "false");
    }

    function curArch() { return byId[S.archId].arch; }

    function renderExplain(arch) {
      let html = '<div class="table-wrap"><table><tr><th>#</th><th>Layer name</th><th>Class</th><th>Output shape</th><th class="num">Parameters</th></tr>';
      arch.layers.forEach((l, i) => {
        const subNote = l.subLayerCount ? ` (${l.subLayerCount} internal layers, ${l.subTrainableCount} trainable)` : "";
        html += `<tr><td class="num">${i + 1}</td><td><code>${mEsc(l.name)}</code></td><td>${mEsc(l.cls)}${mEsc(subNote)}</td><td><code>${mEsc(mFmtShape(l.outShape))}</code></td><td class="num">${mFmtInt(l.params)}</td></tr>`;
      });
      html += `</table></div>`;
      if (arch.variants && arch.variants.length > 1) {
        html += `<h4>Same network, different training (${arch.variants.length} configurations, ${arch.totalRuns} runs)</h4>`;
        html += '<div class="table-wrap"><table><tr><th>Stage</th><th>Run name</th><th class="num">Val accuracy</th><th class="num">Logged CPU</th><th>Hypothesis</th></tr>';
        arch.variants.forEach(v => {
          html += `<tr><td>${mEsc(v.stageTag)}</td><td><code>${mEsc(v.configKey)}</code></td><td class="num">${mEsc(mFmtAcc(v))}</td><td class="num">${mEsc(mFmtCpu(v.cpuMsMed))}</td><td>${mEsc(v.hypothesis)}</td></tr>`;
        });
        html += "</table></div>";
      }
      explainBody.innerHTML = html;
    }

    function renderMeta(arch) {
      const bestDifferent = arch.best && arch.best.configKey !== arch.primary.configKey;
      const items = [
        ["Model", `${arch.plainName} (<code>${mEsc(arch.id)}</code>)`],
        ["Trainable params", mFmtInt(arch.trainableParams) + (arch.nonTrainableParams ? ` (+${mFmtInt(arch.nonTrainableParams)} fixed)` : "")],
        ["FLOPs", mFmtFlops(arch.flopsPerImage)],
        ["Logged CPU", mFmtCpu(arch.primary.cpuMsMed)],
        ["Accuracy", mFmtAcc(arch.primary) + (bestDifferent ? ` · best confirmed: ${mFmtAcc(arch.best)} (<code>${mEsc(arch.best.configKey)}</code>)` : "")]
      ];
      metaStrip.innerHTML = items.map(([k, v], i) =>
        `<span class="mp-kpi"><span class="mp-kpi-label">${mEsc(k)}:</span> <span class="mp-kpi-val${i === 4 ? " is-good" : ""}">${v}</span></span>`
      ).join("");
    }

    function updateNotice(arch) {
      const st = arch.visualSteps[S.stepIdx];
      const cumP = arch.visualSteps.slice(0, S.stepIdx + 1).reduce((a, x) => a + x.params, 0);
      if (S.morphNote) {
        setNotice(root, `<b>Morph (${mEsc(S.prevArchId)} → ${mEsc(arch.id)}):</b> ${mEsc(S.morphNote)} Active step ${S.stepIdx + 1}/${arch.visualSteps.length}: <b>${mEsc(st.label)}</b> outputs <code>${mEsc(mFmtShape(st.outShape))}</code> (+${mFmtInt(st.params)} params, running total ${mFmtInt(cumP)}).`);
      } else {
        setNotice(root, `<b>Step ${S.stepIdx + 1} of ${arch.visualSteps.length} (${mEsc(st.label)}):</b> outputs shape <code>${mEsc(mFmtShape(st.outShape))}</code> and adds <b>${mFmtInt(st.params)}</b> parameters (running total <b>${mFmtInt(cumP)}</b> of ${mFmtInt(arch.totalParams)}). ${mEsc(st.detail)}`);
      }
    }

    function syncControls(arch) {
      const idx = byId[arch.id].idx;
      sel.value = arch.id;
      outOrder.textContent = `${arch.order} / ${archs.length}`;
      outStage.textContent = arch.stageLabel;
      slider.max = String(arch.visualSteps.length - 1);
      slider.value = String(S.stepIdx);
      outStepLabel.textContent = arch.visualSteps[S.stepIdx].label;
      outStepPos.textContent = `${S.stepIdx + 1} / ${arch.visualSteps.length}`;
      btnPrev.disabled = S.stepIdx <= 0;
      btnNext.disabled = S.stepIdx >= arch.visualSteps.length - 1;
      btnMPrev.disabled = idx <= 0;
      btnMNext.disabled = idx >= archs.length - 1;
    }

    function scrollActiveIntoView(arch) {
      if (!plotBox || !arch) return;
      const lay = mLayoutSteps(arch, false);
      const node = lay.nodes[S.stepIdx];
      if (!node) return;
      const targetLeft = Math.max(0, node.cx - plotBox.clientWidth / 2);
      if (plotBox.scrollWidth > plotBox.clientWidth) {
        plotBox.scrollTo({ left: targetLeft, behavior: mReduceMQ.matches ? "auto" : "smooth" });
      }
    }

    function renderStatic() {
      const arch = curArch();
      syncControls(arch);
      renderMeta(arch);
      mRenderArchSvg(svg, arch, { activeIdx: S.stepIdx, diffSet: S.diffSet, morphP: 1 });
      updateNotice(arch);
      scrollActiveIntoView(arch);
    }

    function animateStepTo(targetIdx, onDone) {
      const arch = curArch();
      const fromIdx = S.stepIdx;
      const nextIdx = Math.max(0, Math.min(arch.visualSteps.length - 1, targetIdx));
      S.morphNote = "";
      if (mReduceMQ.matches || fromIdx === nextIdx) {
        S.stepIdx = nextIdx;
        renderStatic();
        if (onDone) onDone();
        return;
      }
      const prevSum = arch.visualSteps.slice(0, fromIdx + 1).reduce((a, x) => a + x.params, 0);
      const nextSum = arch.visualSteps.slice(0, nextIdx + 1).reduce((a, x) => a + x.params, 0);
      S.stepIdx = nextIdx;
      syncControls(arch);
      updateNotice(arch);
      scrollActiveIntoView(arch);
      const t0 = performance.now();
      const DUR = 520;
      const tick = now => {
        const p = Math.min(1, (now - t0) / DUR);
        const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        const odo = Math.round(prevSum + (nextSum - prevSum) * ease);
        mRenderArchSvg(svg, arch, {
          activeIdx: nextIdx,
          diffSet: S.diffSet,
          morphP: 1,
          flowEdge: p < 1 ? { fromIdx, toIdx: nextIdx, t: ease } : null,
          odoParams: odo
        });
        if (p < 1) {
          S.rafId = requestAnimationFrame(tick);
        } else {
          S.rafId = null;
          if (onDone) onDone();
        }
      };
      if (S.rafId) cancelAnimationFrame(S.rafId);
      S.rafId = requestAnimationFrame(tick);
    }

    function loadArchitecture(id, opts) {
      const o = opts || {};
      if (!byId[id]) return;
      stopAnim();
      const prevArch = o.prevId && byId[o.prevId] ? byId[o.prevId].arch : curArch();
      const nextArch = byId[id].arch;
      S.prevArchId = prevArch ? prevArch.id : null;
      S.archId = id;
      S.diffSet = o.animateMorph ? mComputeDiffIndices(prevArch, nextArch) : new Set();
      S.morphNote = o.morphStory || (o.animateMorph && prevArch && prevArch.id !== nextArch.id
        ? mDescribeMorph(prevArch, nextArch)
        : "");
      // Jump to first changed layer when morphing, else start at step 0 (or requested step)
      const firstDiff = S.diffSet.size > 0 ? Math.min(...S.diffSet) : 0;
      S.stepIdx = o.stepIdx != null ? o.stepIdx : (o.animateMorph ? firstDiff : 0);

      renderExplain(nextArch);
      syncControls(nextArch);
      renderMeta(nextArch);
      updateNotice(nextArch);

      if (o.scroll) {
        root.scrollIntoView({ behavior: mReduceMQ.matches ? "auto" : "smooth", block: "start" });
      }
      if (!o.animateMorph || mReduceMQ.matches) {
        mRenderArchSvg(svg, nextArch, { activeIdx: S.stepIdx, diffSet: S.diffSet, morphP: 1 });
        return;
      }
      const t0 = performance.now();
      const DUR = 720;
      const tick = now => {
        const p = Math.min(1, (now - t0) / DUR);
        const ease = 1 - Math.pow(1 - p, 3);
        mRenderArchSvg(svg, nextArch, { activeIdx: S.stepIdx, diffSet: S.diffSet, morphP: ease });
        if (p < 1) S.rafId = requestAnimationFrame(tick);
        else S.rafId = null;
      };
      S.rafId = requestAnimationFrame(tick);
    }

    function startPlay() {
      const arch = curArch();
      if (S.stepIdx >= arch.visualSteps.length - 1) S.stepIdx = 0;
      S.playing = true;
      btnPlay.textContent = "Pause";
      btnPlay.setAttribute("aria-pressed", "true");
      const advance = () => {
        if (!S.playing) return;
        const a = curArch();
        if (S.stepIdx >= a.visualSteps.length - 1) {
          stopAnim();
          return;
        }
        animateStepTo(S.stepIdx + 1, () => {
          if (S.playing) S.playTimer = setTimeout(advance, mReduceMQ.matches ? 450 : 620);
        });
      };
      animateStepTo(S.stepIdx === 0 ? 1 : S.stepIdx + 1, () => {
        if (S.playing) S.playTimer = setTimeout(advance, mReduceMQ.matches ? 450 : 620);
      });
    }

    sel.addEventListener("change", () => loadArchitecture(sel.value, { animateMorph: true }));
    slider.addEventListener("input", () => { stopAnim(); animateStepTo(Number(slider.value)); });
    btnPrev.addEventListener("click", () => { stopAnim(); animateStepTo(S.stepIdx - 1); });
    btnNext.addEventListener("click", () => { stopAnim(); animateStepTo(S.stepIdx + 1); });
    btnPlay.addEventListener("click", () => { if (S.playing) stopAnim(); else startPlay(); });
    btnMPrev.addEventListener("click", () => {
      const i = byId[S.archId].idx;
      if (i > 0) loadArchitecture(archs[i - 1].id, { prevId: S.archId, animateMorph: true });
    });
    btnMNext.addEventListener("click", () => {
      const i = byId[S.archId].idx;
      if (i < archs.length - 1) loadArchitecture(archs[i + 1].id, { prevId: S.archId, animateMorph: true });
    });
    root.querySelectorAll("[data-mp-morph]").forEach(btn => {
      btn.addEventListener("click", () => {
        const m = MORPHS[btn.dataset.mpMorph];
        if (m) loadArchitecture(m.to, { prevId: m.from, animateMorph: true, morphStory: m.story });
      });
    });
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        loadArchitecture("rung5", { prevId: "rung4", animateMorph: false, stepIdx: 0 });
      });
    }
    svg.addEventListener("click", ev => {
      const g = ev.target.closest(".m-step");
      if (g) { stopAnim(); animateStepTo(Number(g.getAttribute("data-step-idx"))); }
    });
    svg.addEventListener("keydown", ev => {
      const g = ev.target.closest && ev.target.closest(".m-step");
      if (g && (ev.key === "Enter" || ev.key === " ")) {
        ev.preventDefault();
        stopAnim();
        animateStepTo(Number(g.getAttribute("data-step-idx")));
      }
    });
    plotBox.addEventListener("keydown", ev => {
      if (ev.key === "ArrowRight") { ev.preventDefault(); stopAnim(); animateStepTo(S.stepIdx + 1); }
      if (ev.key === "ArrowLeft")  { ev.preventDefault(); stopAnim(); animateStepTo(S.stepIdx - 1); }
    });

    // Expose API so timeline cards, Lab 2 Grid Explorer, and Lab 4 Finalists can drive Lab 1.
    window.ModelsPageAPI = { loadArchitecture, describeMorph: mDescribeMorph, pairedDiff: mPairedDiff, archSpec: mArchSpec };
    loadArchitecture("rung5", { prevId: "rung4", animateMorph: false, stepIdx: 2 });
  }

  /* ---------------------------------------------------------------------
     WIDGET 2: STEP 4 PLAIN COORDCONV 12-MODEL GRID EXPLORER
     --------------------------------------------------------------------- */
  function initModelsGrid4(root) {
    const D = window.MODELS_DATA;
    if (!D || !D.grid4) return;
    const archById = {};
    D.architectures.forEach(a => { archById[a.id] = a; });

    const svg = root.querySelector(".g4-svg");
    const kpiBox = root.querySelector("[data-g4-kpis]");
    const tableHost = root.querySelector("[data-g4-table]");
    const openBtn = root.querySelector("[data-g4-open-player]");
    const resetBtn = root.querySelector(".btn-reset");

    const S = { stages: 3, width: 32, convs: 2, lastChanged: null, rafId: null };
    const anchorCell = D.grid4.find(g => g.isAnchor);
    const mainCell = D.grid4.find(g => g.isMain);

    function findCell(st, w, c) {
      return D.grid4.find(g => g.stages === st && g.width === w && g.convs === c);
    }

    function renderTable(activeCell) {
      let html = '<div class="table-wrap"><table><tr><th>Grid cell</th><th>Run name</th><th class="num">Trainable params</th><th class="num">FLOPs</th><th class="num">Step 4 Val acc</th><th class="num">vs Anchor (paired)</th><th class="num">Logged CPU</th><th>Inspect</th></tr>';
      D.grid4.forEach(g => {
        const hl = g.step4Key === activeCell.step4Key ? ' class="hl-row"' : "";
        const acc = g.nSeeds >= 2 ? `${g.meanPct.toFixed(2)}% ± ${g.sdPct.toFixed(2)} (${g.nSeeds}s)` : `${g.meanPct.toFixed(2)}% (s0)`;
        const role = g.isMain ? " (Main)" : (g.isAnchor ? " (Anchor)" : "");
        let vsAnc = "0.00 pp";
        if (!g.isAnchor) {
          const pd = mPairedDiff(anchorCell, g);
          vsAnc = pd ? `${mFmtSignedPp(pd.diffPp)} (${pd.n === 1 ? "s0" : pd.n + "s"})` : "n/a";
        }
        html += `<tr${hl}><td>${g.stages}s · w${g.width} · c${g.convs}${role}</td><td><code>${mEsc(g.step4Key)}</code></td><td class="num">${mFmtInt(g.trainableParams)}</td><td class="num">${mFmtFlops(g.flopsPerImage)}</td><td class="num">${acc}</td><td class="num">${vsAnc}</td><td class="num">${mFmtCpu(g.cpuMsMed)}</td><td><button type="button" class="btn btn-xs" data-g4-pick="${g.stages}-${g.width}-${g.convs}">Show</button></td></tr>`;
      });
      html += "</table></div>";
      tableHost.innerHTML = html;
      tableHost.querySelectorAll("[data-g4-pick]").forEach(b => {
        b.addEventListener("click", () => {
          const [st, w, c] = b.dataset.g4Pick.split("-").map(Number);
          setGrid(st, w, c, "preset");
        });
      });
    }

    function computeGridDiff(arch, changeKind) {
      const diff = new Set();
      if (!changeKind) return diff;
      const steps = arch.visualSteps;
      if (changeKind === "stages" && S.stages === 4) {
        // Highlight the 4th stage (last MaxPool + last Conv(s))
        for (let i = steps.length - 2 - S.convs - 1; i < steps.length - 2; i++) {
          if (i >= 0) diff.add(i);
        }
      } else if (changeKind === "width") {
        steps.forEach((s, i) => { if (s.kind === "conv") diff.add(i); });
      } else if (changeKind === "convs") {
        // Highlight the 2nd conv in each stage (or every conv if switched to 1)
        let prevConv = false;
        steps.forEach((s, i) => {
          if (s.kind === "conv") {
            if (S.convs === 2 && prevConv) diff.add(i);
            else if (S.convs === 1) diff.add(i);
            prevConv = true;
          } else {
            prevConv = false;
          }
        });
      }
      return diff;
    }

    function syncBtns() {
      root.querySelectorAll("[data-g4-stages]").forEach(b => b.classList.toggle("active", Number(b.dataset.g4Stages) === S.stages));
      root.querySelectorAll("[data-g4-width]").forEach(b => b.classList.toggle("active", Number(b.dataset.g4Width) === S.width));
      root.querySelectorAll("[data-g4-convs]").forEach(b => b.classList.toggle("active", Number(b.dataset.g4Convs) === S.convs));
    }

    function renderGrid(animate) {
      const cell = findCell(S.stages, S.width, S.convs);
      if (!cell) return;
      const arch = archById[cell.archId];
      syncBtns();
      const accStr = cell.nSeeds >= 2
        ? `${cell.meanPct.toFixed(2)}% ± ${cell.sdPct.toFixed(2)} (${cell.nSeeds}s)` + (cell.mean5Pct != null && cell.nSeeds === 10 ? ` · 5s: ${cell.mean5Pct.toFixed(2)}% ± ${cell.sd5Pct.toFixed(2)}` : "")
        : `${cell.meanPct.toFixed(2)}% (seed 0)`;
      const finalMap = S.stages === 3 ? "8×8" : "4×4";
      const widths = Array.from({ length: S.stages }, (_, i) => S.width * Math.pow(2, i)).join("-");

      kpiBox.innerHTML = [
        ["Configuration", `<code>${mEsc(cell.step4Key)}</code>` + (cell.isMain ? " (Main model)" : cell.isAnchor ? " (Step 3 anchor)" : "")],
        ["Stage widths", `${widths} (final ${finalMap})`],
        ["Trainable params", mFmtInt(cell.trainableParams)],
        ["FLOPs", mFmtFlops(cell.flopsPerImage)],
        ["Step 4 val acc", accStr],
        ["Logged CPU", mFmtCpu(cell.cpuMsMed)]
      ].map(([k, v], i) => `<span class="mp-kpi"><span class="mp-kpi-label">${mEsc(k)}:</span> <span class="mp-kpi-val${i === 4 ? " is-good" : ""}">${v}</span></span>`).join("");

      const pdAnc = mPairedDiff(anchorCell, cell);
      const pdMain = mPairedDiff(mainCell, cell);
      const pairedAncStr = pdAnc
        ? (pdAnc.n === 1
          ? `${mFmtSignedPp(pdAnc.diffPp)} vs anchor on paired seed 0 (${pdAnc.meanB.toFixed(2)}% vs ${pdAnc.meanA.toFixed(2)}%; anchor 5-seed mean is ${anchorCell.meanPct.toFixed(2)}%)`
          : `${mFmtSignedPp(pdAnc.diffPp)} vs anchor over ${pdAnc.n} paired seeds (${pdAnc.meanB.toFixed(2)}% vs ${pdAnc.meanA.toFixed(2)}%)`)
        : "";
      const ratioMain = (cell.trainableParams / mainCell.trainableParams).toFixed(2);
      let insight = "";
      if (cell.isMain) {
        insight = `This is the chosen <b>main model</b> (288,457 parameters): doubling convolutions from 1 to 2 at width 32 adds ${mFmtSignedPp(pdAnc.diffPp)} over Step 3's anchor across ${pdAnc.n} paired seeds (${pdAnc.meanA.toFixed(2)}% to ${pdAnc.meanB.toFixed(2)}%), while widening further to 64 (1.15M parameters) adds nothing.`;
      } else if (cell.isAnchor) {
        insight = `This is <b>Step 3's anchor</b> re-run under Step 4's patience-30 protocol: ${accStr}, with seed 0 at ${anchorCell.seed0Pct.toFixed(2)}%. Switch Convs / stage to 2 to see the jump to the main model.`;
      } else if (S.stages === 4 && S.convs === 2 && S.width >= 32) {
        const twin3 = findCell(3, S.width, 2);
        const pdTwin = mPairedDiff(twin3, cell);
        const mainExtra = S.width === 32 ? `; main 5-seed mean is ${mainCell.mean5Pct.toFixed(2)}%` : `; ${mFmtSignedPp(pdMain.diffPp)} vs main at seed 0`;
        insight = `A fourth pooling stage shrinks the final map to 4×4 and multiplies parameters to ${mFmtInt(cell.trainableParams)} (${ratioMain}× the main model), yet scores ${cell.meanPct.toFixed(2)}% at seed 0: ${mFmtSignedPp(pdTwin.diffPp)} vs 3-stage width ${S.width} on paired seed 0 (${pdTwin.meanB.toFixed(2)}% vs ${pdTwin.meanA.toFixed(2)}%${mainExtra}).`;
      } else if (S.width === 64 && S.stages === 3 && S.convs === 2) {
        insight = `Quadrupling parameters to ${mFmtInt(cell.trainableParams)} (4.0× the main model) gives ${accStr}, virtually tied with the 288k main model (${mFmtSignedPp(pdMain.diffPp)} over ${pdMain.n} paired seeds; ${mFmtSignedPp(pdAnc.diffPp)} vs anchor over ${pdAnc.n} paired seeds): capacity has saturated.`;
      } else {
        insight = `At ${S.stages} stages, width ${S.width}, and ${S.convs} conv(s) per stage, this network has ${mFmtInt(cell.trainableParams)} trainable parameters (${ratioMain}× the main model) and scores ${accStr}: ${pairedAncStr}.`;
      }
      setNotice(root, insight);
      renderTable(cell);

      const diffSet = computeGridDiff(arch, S.lastChanged);
      if (!animate || mReduceMQ.matches) {
        mRenderArchSvg(svg, arch, { diffSet, morphP: 1 });
        return;
      }
      const t0 = performance.now(), DUR = 580;
      const tick = now => {
        const p = Math.min(1, (now - t0) / DUR);
        const ease = 1 - Math.pow(1 - p, 3);
        mRenderArchSvg(svg, arch, { diffSet, morphP: ease });
        if (p < 1) S.rafId = requestAnimationFrame(tick);
        else S.rafId = null;
      };
      if (S.rafId) cancelAnimationFrame(S.rafId);
      S.rafId = requestAnimationFrame(tick);
    }

    function setGrid(st, w, c, kind) {
      S.stages = st; S.width = w; S.convs = c; S.lastChanged = kind;
      renderGrid(true);
    }

    root.querySelectorAll("[data-g4-stages]").forEach(b => b.addEventListener("click", () => setGrid(Number(b.dataset.g4Stages), S.width, S.convs, "stages")));
    root.querySelectorAll("[data-g4-width]").forEach(b => b.addEventListener("click", () => setGrid(S.stages, Number(b.dataset.g4Width), S.convs, "width")));
    root.querySelectorAll("[data-g4-convs]").forEach(b => b.addEventListener("click", () => setGrid(S.stages, S.width, Number(b.dataset.g4Convs), "convs")));
    if (openBtn) {
      openBtn.addEventListener("click", () => {
        const cell = findCell(S.stages, S.width, S.convs);
        if (cell && window.ModelsPageAPI) {
          window.ModelsPageAPI.loadArchitecture(cell.archId, { animateMorph: false, scroll: true });
        }
      });
    }
    if (resetBtn) resetBtn.addEventListener("click", () => setGrid(3, 32, 2, null));
    renderGrid(false);
  }

  /* ---------------------------------------------------------------------
     WIDGET 3: TRAINING-ONLY DIAGRAMS (DISTILLATION, SOUPS, ENSEMBLES)
     --------------------------------------------------------------------- */
  function initModelsTraining(root) {
    const D = window.MODELS_DATA;
    if (!D || !D.trainingDiagrams) return;
    const TD = D.trainingDiagrams;

    const svg = root.querySelector(".mt-svg");
    const detailsBox = root.querySelector("[data-mt-details]");
    const btnPlay = root.querySelector("[data-mt-play]");
    const btnPrev = root.querySelector("[data-mt-prev]");
    const btnNext = root.querySelector("[data-mt-next]");
    const resetBtn = root.querySelector(".btn-reset");

    const S = { mode: "distillation", phase: 0, playing: false, timer: null, rafId: null };

    function stopPlay() {
      if (S.timer) { clearTimeout(S.timer); S.timer = null; }
      if (S.rafId) { cancelAnimationFrame(S.rafId); S.rafId = null; }
      S.playing = false;
      btnPlay.textContent = "Play";
      btnPlay.setAttribute("aria-pressed", "false");
    }

    function modeConfig(mode) {
      if (mode === "distillation") {
        const kd1 = TD.distillation.kdAutocorr10s;
        const kd1_5s = TD.distillation.kdAutocorr5s;
        const ba2 = TD.distillation.bornAgainGen2_10s;
        const ba2_5s = TD.distillation.bornAgainGen2_5s;
        const ba3 = TD.distillation.bornAgainGen3_s0;
        const base = TD.distillation.studentAutocorrBase;
        const pdKd5 = mPairedDiff(base, kd1_5s);
        const pdBa10 = mPairedDiff(kd1, ba2);
        const pdBa3 = mPairedDiff(ba2_5s, ba3);
        return {
          phases: [
            `Phase 1 (Teachers): 10 trained Stage 5C/Item 18 models (5 spectrum + 5 sq-inv, T4_s5_dual10) score every training image once to produce smooth 9-class soft probabilities.`,
            `Phase 2 (Distillation loss): Softened teacher probabilities (T = 2) blend equally (α = 0.5) with the true training labels while training the 288,457-param student; label smoothing stays off.`,
            `Phase 3 (Born-Again Gen 2): Generation 1 distilled students (10-seed mean ${kd1.meanPct.toFixed(2)}% ± ${kd1.sdPct.toFixed(2)}) act as teachers for Generation 2 (10-seed mean ${ba2.meanPct.toFixed(2)}% ± ${ba2.sdPct.toFixed(2)}, ${mFmtSignedPp(pdBa10.diffPp)} over 10 paired seeds; Gen 3 seed 0 = ${ba3.meanPct.toFixed(2)}% vs Gen 2 seed 0 ${pdBa3.meanA.toFixed(2)}%, ${mFmtSignedPp(pdBa3.diffPp)} paired seed 0).`,
            `Phase 4 (Saved .keras model): All teachers are discarded after training. Only the single 288,457-param student (10-seed mean ${kd1.meanPct.toFixed(2)}% ± ${kd1.sdPct.toFixed(2)}; over the 5 paired seeds 0–4, ${pdKd5.meanA.toFixed(2)}% before KD to ${pdKd5.meanB.toFixed(2)}%, ${mFmtSignedPp(pdKd5.diffPp)}) runs at inference, though Cell 1 must train 11 models.`
          ],
          nodes: [
            { id: "t4", x: 34, y: 58, w: 224, h: 78, cls: "mt-box-teacher", title: "Teacher ensemble (T4_s5_dual10)", sub1: "5 spectrum + 5 sq-inv models", sub2: "Soft probabilities (T = 2)", phase: 0 },
            { id: "y", x: 34, y: 176, w: 224, h: 64, cls: "mt-box", title: "True training labels (y)", sub1: "20,996 training images", sub2: "Hard 9-class targets", phase: 1 },
            { id: "loss", x: 318, y: 102, w: 214, h: 86, cls: "mt-box-loss", title: "Distillation loss (α = 0.5)", sub1: "0.5 × KL(teacher, student)", sub2: "+ 0.5 × CE(true label, student)", phase: 1 },
            { id: "stu", x: 604, y: 74, w: 244, h: 88, cls: "mt-box-student", title: "Student (kd_autocorr)", sub1: "288,457 params · 1 saved model", sub2: `10-seed: ${kd1.meanPct.toFixed(2)}% ± ${kd1.sdPct.toFixed(2)}`, phase: 3 },
            { id: "ba", x: 604, y: 194, w: 244, h: 74, cls: "mt-box-teacher", title: "Born-Again Gen 2 (optional)", sub1: "5 Gen 1 seeds teach Gen 2 (16 models)", sub2: `10-seed: ${ba2.meanPct.toFixed(2)}% ± ${ba2.sdPct.toFixed(2)} (tie)`, phase: 2 }
          ],
          edges: [
            { x1: 258, y1: 97, x2: 318, y2: 132, phase: 0 },
            { x1: 258, y1: 208, x2: 318, y2: 162, phase: 1 },
            { x1: 532, y1: 145, x2: 604, y2: 118, phase: 1 },
            { x1: 726, y1: 162, x2: 726, y2: 194, phase: 2 }
          ],
          zones: [
            { x: 18, y: 24, w: 536, h: 256, inf: false, label: "TRAINING ONLY (discarded before saving .keras)" },
            { x: 584, y: 24, w: 280, h: 256, inf: true, label: "SAVED .KERAS (inference)" }
          ],
          detailHtml: `<div class="table-wrap"><table><tr><th>Model / stage</th><th class="num">Val acc</th><th class="num">Params</th><th class="num">Cell 1 models</th></tr>
            <tr><td>Main sq-inv before KD (<code>item18_inv_autocorr</code>)</td><td class="num">${mFmtAcc(base)}</td><td class="num">${mFmtInt(base.trainableParams)}</td><td class="num">1</td></tr>
            <tr><td>Distilled spectrum (<code>kd_spec</code>)</td><td class="num">${mFmtAcc(TD.distillation.kdSpec10s)}</td><td class="num">${mFmtInt(TD.distillation.kdSpec10s.trainableParams)}</td><td class="num">11</td></tr>
            <tr class="hl-row"><td>Distilled sq-inv (<code>kd_autocorr</code>)</td><td class="num">${mFmtAcc(kd1)}</td><td class="num">${mFmtInt(kd1.trainableParams)}</td><td class="num">11</td></tr>
            <tr><td>Born-Again Gen 2 (<code>born_again_gen2</code>)</td><td class="num">${mFmtAcc(ba2)}</td><td class="num">${mFmtInt(ba2.trainableParams)}</td><td class="num">16</td></tr>
            <tr><td>Narrow KD screen w=20 (<code>5g_kd_w20_autocorr</code>)</td><td class="num">${mFmtAcc(TD.distillation.narrowKdW20)}</td><td class="num">${mFmtInt(TD.distillation.narrowKdW20.trainableParams)}</td><td class="num">11 (dropped)</td></tr>
            <tr><td>Narrow KD screen w=24 (<code>5g_kd_w24_autocorr</code>)</td><td class="num">${mFmtAcc(TD.distillation.narrowKdW24)}</td><td class="num">${mFmtInt(TD.distillation.narrowKdW24.trainableParams)}</td><td class="num">11 (dropped)</td></tr>
          </table></div>`
        };
      }
      if (mode === "soups") {
        const sp = TD.soups;
        const pdUni = mPairedDiff(sp.parent, sp.uniform);
        const pdGrd = mPairedDiff(sp.parent, sp.greedy);
        return {
          phases: [
            `Phase 1 (Shared parent): Start from one converged checkpoint (born_again_gen2 seed 0, ${sp.parent.meanPct.toFixed(2)}%) so all fine-tuned trajectories stay inside one linear-mode-connectivity basin.`,
            `Phase 2 (5 diverse trajectories): Fine-tune five 15-epoch runs (soup_m0 to soup_m4) with mild learning-rate and augmentation variations.`,
            `Phase 3 (Weight averaging): Average the weight tensors element-by-element (uniform across all 6 checkpoints, or greedy selection on validation).`,
            `Phase 4 (Saved .keras model): One single 288,457-param model at zero extra inference cost. Uniform soup (${sp.uniform.meanPct.toFixed(2)}% at seed 0, ${mFmtSignedPp(pdUni.diffPp)} paired seed 0 vs parent ${sp.parent.meanPct.toFixed(2)}%) did not beat the parent; greedy soup (${sp.greedy.meanPct.toFixed(2)}% at seed 0, ${mFmtSignedPp(pdGrd.diffPp)} paired seed 0) selects on validation and carries selection bias.`
          ],
          nodes: [
            { id: "par", x: 34, y: 112, w: 196, h: 78, cls: "mt-box-teacher", title: "Parent checkpoint", sub1: "born_again_gen2 (seed 0)", sub2: `Val acc: ${sp.parent.meanPct.toFixed(2)}%`, phase: 0 },
            { id: "m1", x: 282, y: 48, w: 162, h: 48, cls: "mt-box", title: "Fine-tune m0, m1", sub1: "15 ep in same basin", sub2: "", phase: 1 },
            { id: "m2", x: 282, y: 122, w: 162, h: 48, cls: "mt-box", title: "Fine-tune m2, m3", sub1: "15 ep in same basin", sub2: "", phase: 1 },
            { id: "m3", x: 282, y: 196, w: 162, h: 48, cls: "mt-box", title: "Fine-tune m4 + parent", sub1: "6 checkpoints total", sub2: "", phase: 1 },
            { id: "avg", x: 492, y: 112, w: 126, h: 78, cls: "mt-box-loss", title: "Weight avg", sub1: "θ = mean(θ_i)", sub2: "in weight space", phase: 2 },
            { id: "out", x: 654, y: 102, w: 200, h: 98, cls: "mt-box-student", title: "One 288,457-p model", sub1: `Uniform: ${sp.uniform.meanPct.toFixed(2)}% (s0)`, sub2: `Greedy: ${sp.greedy.meanPct.toFixed(2)}% (s0)`, phase: 3 }
          ],
          edges: [
            { x1: 230, y1: 138, x2: 282, y2: 72, phase: 0 },
            { x1: 230, y1: 151, x2: 282, y2: 146, phase: 0 },
            { x1: 230, y1: 164, x2: 282, y2: 220, phase: 0 },
            { x1: 444, y1: 72, x2: 492, y2: 134, phase: 2 },
            { x1: 444, y1: 146, x2: 492, y2: 151, phase: 2 },
            { x1: 444, y1: 220, x2: 492, y2: 168, phase: 2 },
            { x1: 618, y1: 151, x2: 654, y2: 151, phase: 3 }
          ],
          zones: [
            { x: 18, y: 22, w: 614, h: 256, inf: false, label: "TRAINING ONLY (6 checkpoints merged into 1)" },
            { x: 642, y: 22, w: 222, h: 256, inf: true, label: "SAVED .KERAS" }
          ],
          detailHtml: `<p>Model soups average parameters rather than predictions, so the saved <code>.keras</code> file has the exact same 288,457-parameter architecture as <code>item18_inv_autocorr</code>. Because uniform soup (${sp.uniform.meanPct.toFixed(2)}%) did not improve over its parent (${sp.parent.meanPct.toFixed(2)}%), soups were not promoted to Stage 5G.</p>`
        };
      }
      // Packaged ensembles
      const ens = TD.ensembles[0];
      const m0 = ens.members[0], m1 = ens.members[1], pk = ens.packaged;
      return {
        phases: [
          `Phase 1 (Shared input): One 32 × 32 × 1 Fourier magnitude image enters the single packaged .keras model (ens2_w20_dual).`,
          `Phase 2 (Parallel members): Two independently trained 113,329-param width-20 networks run side by side: Member 1 on the raw spectrum (10-seed mean ${m0.meanPct.toFixed(2)}%) and Member 2 on the squared-input inverse (10-seed mean ${m1.meanPct.toFixed(2)}%).`,
          `Phase 3 (Built-in Average): Keras's Average layer averages the two 9-class probability vectors inside the graph with zero extra weights.`,
          `Phase 4 (Result & Cell 1 cost): The packaged 226,658-param model reaches 10-seed mean ${pk.meanPct.toFixed(2)}% ± ${pk.sdPct.toFixed(2)} (−0.25 pp over 10 paired seeds from top), smaller than the 288k main model and training only 2 models in Cell 1.`
        ],
        nodes: [
          { id: "in", x: 38, y: 112, w: 144, h: 78, cls: "mt-box", title: "Input image", sub1: "32 × 32 × 1", sub2: "Shared tensor", phase: 0 },
          { id: "m0", x: 242, y: 56, w: 246, h: 78, cls: "mt-box-teacher", title: "Member 1: w20 spectrum", sub1: `${mFmtInt(m0.trainableParams)} params`, sub2: `Solo 10s: ${m0.meanPct.toFixed(2)}% ± ${m0.sdPct.toFixed(2)}`, phase: 1 },
          { id: "m1", x: 242, y: 170, w: 246, h: 78, cls: "mt-box-teacher", title: "Member 2: w20 sq-inv", sub1: `${mFmtInt(m1.trainableParams)} params (FFT)`, sub2: `Solo 10s: ${m1.meanPct.toFixed(2)}% ± ${m1.sdPct.toFixed(2)}`, phase: 1 },
          { id: "avg", x: 548, y: 112, w: 126, h: 78, cls: "mt-box-loss", title: "Average", sub1: "0.5×p1 + 0.5×p2", sub2: "0 extra params", phase: 2 },
          { id: "out", x: 710, y: 102, w: 146, h: 98, cls: "mt-box-student", title: "9 class probs", sub1: `${mFmtInt(pk.trainableParams)} total p`, sub2: `10s: ${pk.meanPct.toFixed(2)}%`, phase: 3 }
        ],
        edges: [
          { x1: 182, y1: 140, x2: 242, y2: 95, phase: 0 },
          { x1: 182, y1: 162, x2: 242, y2: 209, phase: 0 },
          { x1: 488, y1: 95, x2: 548, y2: 140, phase: 2 },
          { x1: 488, y1: 209, x2: 548, y2: 162, phase: 2 },
          { x1: 674, y1: 151, x2: 710, y2: 151, phase: 3 }
        ],
        zones: [
          { x: 18, y: 22, w: 846, h: 256, inf: true, label: "ALL INSIDE ONE SAVED .KERAS FILE (both members run at inference; Cell 1 trains 2 models)" }
        ],
        detailHtml: `<div class="table-wrap"><table><tr><th>Packaged ensemble</th><th class="num">Val acc</th><th class="num">Trainable params</th><th class="num">Logged CPU</th></tr>` +
          TD.ensembles.map(e => `<tr><td>${mEsc(e.plainName)} (<code>${mEsc(e.id)}</code>)</td><td class="num">${mFmtAcc(e.packaged)}</td><td class="num">${mFmtInt(e.packaged.trainableParams)}</td><td class="num">${mFmtCpu(e.packaged.cpuMsMed)}</td></tr>`).join("") +
          `</table></div>`
      };
    }

    function render(pulseT) {
      const cfg = modeConfig(S.mode);
      root.querySelectorAll("[data-mt-mode]").forEach(b => b.classList.toggle("active", b.dataset.mtMode === S.mode));
      btnPrev.disabled = S.phase <= 0;
      btnNext.disabled = S.phase >= cfg.phases.length - 1;
      setNotice(root, cfg.phases[S.phase]);
      detailsBox.innerHTML = cfg.detailHtml;

      const W = 880, H = 304;
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      svg.setAttribute("width", String(W));
      svg.setAttribute("height", String(H));
      svg.innerHTML = "";
      mSvgEl("title", {}, svg).textContent = "Training and inference flow diagram: " + S.mode;

      cfg.zones.forEach(z => {
        mSvgEl("rect", { x: z.x, y: z.y, width: z.w, height: z.h, rx: 10, class: z.inf ? "mt-zone-inf" : "mt-zone" }, svg);
        mSvgEl("text", { x: z.x + 12, y: z.y + 18, class: z.inf ? "mt-zone-lbl-inf" : "mt-zone-lbl" }, svg).textContent = z.label;
      });

      const edgeG = mSvgEl("g", {}, svg);
      const nodeG = mSvgEl("g", {}, svg);
      const pulseG = mSvgEl("g", {}, svg);

      cfg.edges.forEach(e => {
        const active = e.phase === S.phase;
        const mx = (e.x1 + e.x2) / 2;
        const d = Math.abs(e.y1 - e.y2) < 2
          ? `M${e.x1},${e.y1} L${e.x2 - 6},${e.y2}`
          : `M${e.x1},${e.y1} C${mx},${e.y1} ${mx},${e.y2} ${e.x2 - 6},${e.y2}`;
        const path = mSvgEl("path", { d, class: active ? "mt-edge mt-edge-active" : "mt-edge" }, edgeG);
        mSvgEl("polygon", {
          points: `${e.x2 - 7},${e.y2 - 4} ${e.x2},${e.y2} ${e.x2 - 7},${e.y2 + 4}`,
          fill: active ? "#d97706" : "#64748b"
        }, edgeG);
        if (active && pulseT != null && typeof path.getTotalLength === "function") {
          const len = path.getTotalLength();
          const pt = path.getPointAtLength(len * pulseT);
          mSvgEl("circle", { cx: pt.x.toFixed(1), cy: pt.y.toFixed(1), r: 6, class: "mt-pulse" }, pulseG);
        }
      });

      cfg.nodes.forEach(n => {
        const isAct = n.phase === S.phase;
        const g = mSvgEl("g", { class: "mt-node", "data-mt-phase": n.phase, tabindex: "0", role: "button", "aria-label": n.title }, nodeG);
        mSvgEl("rect", { x: n.x, y: n.y, width: n.w, height: n.h, rx: 8, class: n.cls + (isAct ? " mt-box-active" : "") }, g);
        mSvgEl("text", { x: n.x + n.w / 2, y: n.y + 24, "text-anchor": "middle", class: "mt-title" }, g).textContent = n.title;
        if (n.sub1) mSvgEl("text", { x: n.x + n.w / 2, y: n.y + 43, "text-anchor": "middle", class: "mt-sub" }, g).textContent = n.sub1;
        if (n.sub2) mSvgEl("text", { x: n.x + n.w / 2, y: n.y + 60, "text-anchor": "middle", class: "mt-sub" }, g).textContent = n.sub2;
      });
    }

    function animatePhase(nextPhase, onDone) {
      const cfg = modeConfig(S.mode);
      S.phase = Math.max(0, Math.min(cfg.phases.length - 1, nextPhase));
      if (mReduceMQ.matches) { render(null); if (onDone) onDone(); return; }
      const t0 = performance.now(), DUR = 850;
      const tick = now => {
        const p = Math.min(1, (now - t0) / DUR);
        render(p < 1 ? p : null);
        if (p < 1) S.rafId = requestAnimationFrame(tick);
        else { S.rafId = null; if (onDone) onDone(); }
      };
      if (S.rafId) cancelAnimationFrame(S.rafId);
      S.rafId = requestAnimationFrame(tick);
    }

    function startPlay() {
      const cfg = modeConfig(S.mode);
      if (S.phase >= cfg.phases.length - 1) S.phase = 0;
      S.playing = true;
      btnPlay.textContent = "Pause";
      btnPlay.setAttribute("aria-pressed", "true");
      const step = () => {
        if (!S.playing) return;
        animatePhase(S.phase, () => {
          if (!S.playing) return;
          if (S.phase >= cfg.phases.length - 1) { stopPlay(); return; }
          S.timer = setTimeout(() => { S.phase++; step(); }, mReduceMQ.matches ? 550 : 500);
        });
      };
      step();
    }

    root.querySelectorAll("[data-mt-mode]").forEach(b => b.addEventListener("click", () => {
      stopPlay(); S.mode = b.dataset.mtMode; S.phase = 0; animatePhase(0);
    }));
    btnPrev.addEventListener("click", () => { stopPlay(); animatePhase(S.phase - 1); });
    btnNext.addEventListener("click", () => { stopPlay(); animatePhase(S.phase + 1); });
    btnPlay.addEventListener("click", () => { if (S.playing) stopPlay(); else startPlay(); });
    if (resetBtn) resetBtn.addEventListener("click", () => { stopPlay(); S.mode = "distillation"; S.phase = 0; render(null); });
    svg.addEventListener("click", ev => {
      const g = ev.target.closest(".mt-node");
      if (g) { stopPlay(); animatePhase(Number(g.getAttribute("data-mt-phase"))); }
    });
    render(null);
  }

  /* ---------------------------------------------------------------------
     WIDGET 4: FINAL MODEL AND ITS CANDIDATES SIDE BY SIDE AT ONE SHARED GEOMETRIC SCALE
     --------------------------------------------------------------------- */
  function initModelsFinalists(root) {
    const D = window.MODELS_DATA;
    if (!D || !D.finalCandidates || !D.finalModel) return;
    const archById = {};
    D.architectures.forEach(a => { archById[a.id] = a; });

    const svg = root.querySelector(".mf-svg");
    const tableBox = root.querySelector("[data-mf-table]");
    const openBtn = root.querySelector("[data-mf-open-player]");
    const resetBtn = root.querySelector(".btn-reset");

    // Row 1 is the final model (fixed-epoch rehearsal); the rest is the Stage 5G part 2 comparison table.
    const FM = D.finalModel;
    const ROWS = [Object.assign({ isFinal: true, withinX: true, isTop: false }, FM)]
      .concat(D.finalCandidates.map(c => Object.assign({ isFinal: false }, c)));
    const S = { view: "all-acc", selKey: FM.key };

    function visibleList() {
      let list = ROWS.slice();
      if (S.view === "within-x") list = list.filter(f => f.withinX);
      if (S.view === "single-cell1") list = list.filter(f => f.cell1Models === 1);
      if (S.view === "all-params") list.sort((a, b) => a.trainableParams - b.trainableParams || b.meanPct - a.meanPct);
      else list.sort((a, b) => b.meanPct - a.meanPct || a.trainableParams - b.trainableParams);
      return list;
    }

    // Draw a model's 3D slab silhouette at one STRICTLY SHARED spatial and channel scale,
    // straight from its diagram steps (input transform, every convolution step, softmax).
    function drawSharedSilhouette(parent, f, x0, cy) {
      const arch = archById[f.archId];
      if (!arch) return;
      const steps = arch.visualSteps.filter(s => s.branch === "main" || s.branch === "top");
      const tf = steps.find(s => s.kind === "transform" && s.outShape.length === 3);
      const chain = [{ sh: tf ? tf.outShape : [32, 32, 1], kind: "transform" }]
        .concat(steps.filter(s => s.kind === "conv").map(s => ({ sh: s.outShape, kind: "conv", res: !!s.hasSkip })))
        .concat([{ sh: [9], kind: "dense" }]);
      const sc = 0.56;
      let left = x0 + 6;
      chain.forEach(st => {
        const dims = mSlabDims(st.sh, sc, { linearThick: true });
        const w = dims.is1D ? 52 * sc : dims.faceW + Math.max(5, dims.thick);
        const cx = left + w / 2;
        const b = mDrawSlab3D(parent, cx, cy, st.sh, st.kind, { scale: sc, linearThick: true });
        if (st.res) {
          mSvgEl("path", {
            d: `M${(b.left - 3).toFixed(1)},${(cy - 2).toFixed(1)} Q${cx.toFixed(1)},${(b.top - 7).toFixed(1)} ${(b.right + 3).toFixed(1)},${(cy - 2).toFixed(1)}`,
            fill: "none", stroke: "#1e6b43", "stroke-width": "1.5"
          }, parent);
        }
        left += w + 13;
      });
    }

    function render() {
      const list = visibleList();
      if (!list.some(f => f.key === S.selKey) && list.length) S.selKey = list[0].key;
      root.querySelectorAll("[data-mf-view]").forEach(b => b.classList.toggle("active", b.dataset.mfView === S.view));

      const W = 920;
      const rowH = 62;
      const topPad = 34;
      const H = topPad + list.length * rowH + 14;
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      svg.setAttribute("width", String(W));
      svg.setAttribute("height", String(H));
      svg.innerHTML = "";
      mSvgEl("title", {}, svg).textContent = "The final model and its candidates drawn to one shared 3D slab scale";

      // Column headers
      mSvgEl("text", { x: 14, y: 20, class: "mf-head" }, svg).textContent = "Model (short name & run key)";
      mSvgEl("text", { x: 268, y: 20, class: "mf-head" }, svg).textContent = "Architecture to one shared 3D scale (H×W & width)";
      mSvgEl("text", { x: 590, y: 20, class: "mf-head" }, svg).textContent = "Val accuracy (86–87.5%)";
      mSvgEl("text", { x: 786, y: 20, class: "mf-head" }, svg).textContent = "Params & Cell 1";

      list.forEach((f, i) => {
        const y = topPad + i * rowH;
        const cy = y + rowH / 2;
        const isSel = f.key === S.selKey;
        const g = mSvgEl("g", {
          class: "mf-row" + (isSel ? " is-sel" : ""),
          "data-mf-key": f.key,
          tabindex: "0",
          role: "button",
          "aria-label": `${f.plainName} (${f.key}), ${f.meanPct.toFixed(2)}% plus or minus ${f.sdPct.toFixed(2)}%, ${mFmtInt(f.trainableParams)} parameters`
        }, svg);

        mSvgEl("rect", { x: 8, y: y + 3, width: W - 16, height: rowH - 6, rx: 8, class: "mf-row-bg" }, g);
        mSvgEl("text", { x: 18, y: y + 25, class: "mf-name" }, g).textContent = f.shortName;
        mSvgEl("text", { x: 18, y: y + 44, class: "mf-key" }, g).textContent = f.key + " · " + f.nSeeds + " seeds";

        drawSharedSilhouette(g, f, 266, cy);

        // Accuracy bar (86.0% -> 87.5%)
        const bx = 590, bw = 112;
        const frac = Math.max(0.05, Math.min(1, (f.meanPct - 86.0) / 1.5));
        mSvgEl("rect", { x: bx, y: y + 15, width: bw, height: 11, rx: 3, class: "mf-acc-track" }, g);
        mSvgEl("rect", { x: bx, y: y + 15, width: (bw * frac).toFixed(1), height: 11, rx: 3, class: "mf-acc-bar" + (f.withinX ? " is-top" : "") }, g);
        mSvgEl("text", { x: bx, y: y + 43, class: "mf-val" }, g).textContent = `${f.meanPct.toFixed(2)} ± ${f.sdPct.toFixed(2)}%`;
        const diffStr = f.isFinal ? "fixed ep." : (f.isTop ? "top" : mFmtSignedPp(f.diffVsTopPp));
        mSvgEl("text", { x: bx + 118, y: y + 25, class: "mf-sub" }, g).textContent = diffStr;

        // Params & Cell 1 pill
        mSvgEl("text", { x: 786, y: y + 25, class: "mf-val" }, g).textContent = mFmtInt(f.trainableParams) + " p";
        const c1Txt = f.cell1Models === 1 ? "1 model" : `${f.cell1Models} models`;
        const pillCls = f.withinX ? "mf-xpill" : "mf-c1pill";
        const pillTxtCls = f.withinX ? "mf-xpill-txt" : "mf-c1pill-txt";
        mSvgEl("rect", { x: 786, y: y + 32, width: 112, height: 18, rx: 9, class: pillCls }, g);
        mSvgEl("text", { x: 842, y: y + 45, "text-anchor": "middle", class: pillTxtCls }, g).textContent =
          (f.isFinal ? "Final · " : (f.withinX ? "≤X · " : "")) + c1Txt;
      });

      const sel = ROWS.find(f => f.key === S.selKey) || list[0];
      if (sel) {
        const top = ROWS.find(f => f.isTop);
        const xNote = sel.isFinal
          ? `The final model: the submitted pipeline run with fixed epochs and no early stopping (${sel.nTeachers} teachers stopped at epoch ${sel.teacherStopEpoch}, then the student for ${sel.studentEpochs} epochs). Its accuracy is therefore not selected on validation, unlike the other rows; the same network distilled with early stopping is the row ${mEsc(sel.tenSeedSameNetworkKeys.join(" and "))}.`
          : (sel.isTop
            ? "Most accurate ten-seed model."
            : (sel.withinX
              ? `Inside X = 0.50 pp (${mFmtSignedPp(sel.diffVsTopPp)} from ${mEsc(top.shortName)}).`
              : `Context only: ${sel.nSeeds} seeds, so it is not a ten-seed candidate (${mFmtSignedPp(sel.diffVsTopPp)} from the top, unpaired).`));
        setNotice(root, `<b>${mEsc(sel.plainName)} (<code>${mEsc(sel.key)}</code>):</b> <b>${sel.meanPct.toFixed(2)}% ± ${sel.sdPct.toFixed(2)}</b> over ${sel.nSeeds} seeds, <b>${mFmtInt(sel.trainableParams)}</b> trainable parameters, ${mFmtFlops(sel.flopsPerImage)} FLOPs, interleaved CPU ${sel.cpuInterleavedMs.toFixed(3)} ms/img, Cell 1 trains <b>${sel.cell1Models}</b> model(s). ${mEsc(sel.description)}. ${xNote}`);
      }

      // Full comparison table inside Explain more
      let th = '<div class="table-wrap"><table><tr><th>Model</th><th>Run groups</th><th class="num">Seeds</th><th class="num">Val acc</th><th class="num">vs Top</th><th class="num">Trainable params</th><th class="num">FLOPs</th><th class="num">Interleaved CPU</th><th class="num">Cell 1 models</th></tr>';
      ROWS.forEach(f => {
        const hl = f.key === S.selKey ? ' class="hl-row"' : "";
        const groups = f.configKeys.map(k => `<code>${mEsc(k)}</code>`).join(", ");
        th += `<tr${hl}><td>${mEsc(f.plainName)}</td><td>${groups}</td><td class="num">${f.nSeeds}</td><td class="num">${f.meanPct.toFixed(2)}% ± ${f.sdPct.toFixed(2)}</td><td class="num">${f.isTop ? "0.00 pp" : mFmtSignedPp(f.diffVsTopPp)}</td><td class="num">${mFmtInt(f.trainableParams)}</td><td class="num">${mFmtFlops(f.flopsPerImage)}</td><td class="num">${f.cpuInterleavedMs.toFixed(3)} ms/img</td><td class="num">${f.cell1Models}</td></tr>`;
      });
      th += "</table></div>";
      tableBox.innerHTML = th;
    }

    root.querySelectorAll("[data-mf-view]").forEach(b => b.addEventListener("click", () => { S.view = b.dataset.mfView; render(); }));
    svg.addEventListener("click", ev => {
      const r = ev.target.closest(".mf-row");
      if (r) { S.selKey = r.getAttribute("data-mf-key"); render(); }
    });
    svg.addEventListener("keydown", ev => {
      const r = ev.target.closest && ev.target.closest(".mf-row");
      if (r && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); S.selKey = r.getAttribute("data-mf-key"); render(); }
    });
    if (openBtn) {
      openBtn.addEventListener("click", () => {
        const sel = ROWS.find(f => f.key === S.selKey);
        if (sel && window.ModelsPageAPI) {
          window.ModelsPageAPI.loadArchitecture(sel.archId, { animateMorph: false, scroll: true });
        }
      });
    }
    if (resetBtn) resetBtn.addEventListener("click", () => { S.view = "all-acc"; S.selKey = FM.key; render(); });
    render();
  }

  /* ---------------------------------------------------------------------
     EXPERIMENT TIMELINE HYDRATOR (EVERY ARCHITECTURE IN EXPERIMENT ORDER)
     --------------------------------------------------------------------- */
  function initModelsTimeline() {
    const D = window.MODELS_DATA;
    if (!D || !D.architectures) return;
    const byId = {};
    D.architectures.forEach(a => { byId[a.id] = a; });

    // Update hero kicker & 5H chip straight from models-data.js
    const kicker = document.getElementById("models-kicker");
    if (kicker) {
      const topStep = D.finalModel && D.finalModel.step6 ? 6 : 5;
      kicker.textContent = `Architectures · Steps 3 to ${topStep} · ${D.summary.totalArchitectures} distinct networks across ${D.summary.totalRuns} logged runs`;
    }

    function decBadge(dec) {
      const labels = { kept: "Kept", finalist: "Stage 5G finalist", carried: "Carried forward", ceiling: "Ceiling / teacher", reference: "Reference", dropped: "Dropped" };
      return `<span class="m-dec m-dec-${dec}">${labels[dec] || dec}</span>`;
    }

    function makeMiniSvg(arch, prevArch) {
      const wrap = document.createElement("div");
      wrap.className = "m-mini-svg-wrap";
      const svg = mSvgEl("svg", { class: "m-mini-svg", role: "img", "aria-label": `${arch.plainName} layer structure` }, wrap);
      const diff = prevArch ? mComputeDiffIndices(prevArch, arch) : new Set();
      mRenderArchSvg(svg, arch, { compact: true, diffSet: diff, morphP: 1 });
      return wrap;
    }

    function makeSingleCard(arch, prevArch, opts) {
      const o = opts || {};
      const card = document.createElement("article");
      card.className = "m-card is-" + arch.decision;
      const runList = arch.configKeys.slice(0, 4).map(k => `<code>${mEsc(k)}</code>`).join(", ") +
        (arch.configKeys.length > 4 ? ` + ${arch.configKeys.length - 4} training configs` : "");
      card.innerHTML =
        `<div class="m-card-head"><h3>${mEsc(arch.plainName)} <span class="m-card-run">(${runList})</span></h3>${decBadge(arch.decision)}</div>` +
        `<p class="m-purpose"><b>Purpose:</b> ${mEsc(arch.purpose)}</p>` +
        `<p class="m-change"><span class="m-change-lbl">What changed:</span> ${mEsc(arch.changed)}</p>`;
      if (o.withSvg !== false) card.appendChild(makeMiniSvg(arch, prevArch));

      const statsHtml =
        `<div class="m-stats-row">` +
        `<span class="m-stat"><span class="m-stat-k">Val accuracy:</span> <span class="m-stat-v">${mEsc(mFmtAcc(arch.primary))}</span></span>` +
        (arch.best && arch.best.configKey !== arch.primary.configKey
          ? `<span class="m-stat"><span class="m-stat-k">Best on same network:</span> <span class="m-stat-v">${mEsc(mFmtAcc(arch.best))} (<code>${mEsc(arch.best.configKey)}</code>)</span></span>`
          : "") +
        `<span class="m-stat"><span class="m-stat-k">Trainable params:</span> <span class="m-stat-v">${mFmtInt(arch.trainableParams)}</span></span>` +
        `<span class="m-stat"><span class="m-stat-k">FLOPs:</span> <span class="m-stat-v">${mFmtFlops(arch.flopsPerImage)}</span></span>` +
        `<span class="m-stat"><span class="m-stat-k">Logged CPU:</span> <span class="m-stat-v">${mFmtCpu(arch.primary.cpuMsMed)}</span></span>` +
        `</div>` +
        `<p class="m-decision-line"><b>Decision:</b> ${mEsc(arch.decisionReason)}</p>`;
      card.insertAdjacentHTML("beforeend", statsHtml);

      if (arch.variants.length > 1) {
        let vh = `<details><summary>Same network, different training (${arch.variants.length} configurations, ${arch.totalRuns} runs)</summary><div class="table-wrap"><table><tr><th>Stage</th><th>Run name</th><th class="num">Val acc</th><th class="num">Logged CPU</th></tr>`;
        arch.variants.forEach(v => {
          vh += `<tr><td>${mEsc(v.stageTag)}</td><td><code>${mEsc(v.configKey)}</code></td><td class="num">${mEsc(mFmtAcc(v))}</td><td class="num">${mEsc(mFmtCpu(v.cpuMsMed))}</td></tr>`;
        });
        vh += "</table></div></details>";
        card.insertAdjacentHTML("beforeend", vh);
      }

      const actions = document.createElement("div");
      actions.className = "m-card-actions";
      const b1 = document.createElement("button");
      b1.type = "button";
      b1.className = "btn btn-xs";
      b1.textContent = "Animate data flow in Lab 1 ↑";
      b1.addEventListener("click", () => window.ModelsPageAPI && window.ModelsPageAPI.loadArchitecture(arch.id, { animateMorph: false, scroll: true }));
      actions.appendChild(b1);
      if (prevArch) {
        const b2 = document.createElement("button");
        b2.type = "button";
        b2.className = "btn btn-xs";
        b2.textContent = `Morph from ${prevArch.id} ↑`;
        b2.addEventListener("click", () => window.ModelsPageAPI && window.ModelsPageAPI.loadArchitecture(arch.id, { prevId: prevArch.id, animateMorph: true, scroll: true }));
        actions.appendChild(b2);
      }
      card.appendChild(actions);
      return card;
    }

    function makeFamilyCard(cfg) {
      const card = document.createElement("article");
      card.className = "m-card is-" + (cfg.decision || "dropped");
      const members = (cfg.ids || []).map(id => byId[id]).filter(Boolean);
      const runsInline = members.map(a => `<code>${mEsc(a.id)}</code>`).join(", ");
      card.innerHTML =
        `<div class="m-card-head"><h3>${mEsc(cfg.title)} ${runsInline ? `<span class="m-card-run">(${members.length} architectures)</span>` : ""}</h3>${cfg.chipHtml || decBadge(cfg.decision || "dropped")}</div>` +
        `<p class="m-purpose"><b>Purpose:</b> ${mEsc(cfg.purpose)}</p>` +
        (cfg.changed ? `<p class="m-change"><span class="m-change-lbl">What changed:</span> ${mEsc(cfg.changed)}</p>` : "");

      if (cfg.spotlightId && byId[cfg.spotlightId]) {
        const prev = cfg.spotlightPrevId ? byId[cfg.spotlightPrevId] : null;
        card.appendChild(makeMiniSvg(byId[cfg.spotlightId], prev));
      }
      if (cfg.extraHtml) card.insertAdjacentHTML("beforeend", cfg.extraHtml);

      if (members.length) {
        let th = '<div class="table-wrap"><table><tr><th>Model (run name)</th><th class="num">Val acc</th><th class="num">Params</th><th class="num">Logged CPU</th><th>Decision / note</th><th>Animate</th></tr>';
        members.forEach(a => {
          // Show PreciseBN beside raw in Step 4; otherwise show the introducing run's own accuracy.
          const pbnVar = a.variants.find(v => v.configKey.startsWith("pbn_"));
          const accText = pbnVar
            ? `${mFmtAcc(pbnVar)} (PreciseBN) · raw: ${a.primary.meanPct.toFixed(2)}%`
            : mFmtAcc(a.primary);
          th += `<tr><td><b>${mEsc(a.plainName)}</b> (<code>${mEsc(a.id)}</code>)</td><td class="num">${accText}</td><td class="num">${mFmtInt(a.trainableParams)}</td><td class="num">${mFmtCpu(a.primary.cpuMsMed)}</td><td>${mEsc(a.decisionReason)}</td><td><button type="button" class="btn btn-xs" data-load-arch="${mEsc(a.id)}" data-prev-arch="${mEsc(cfg.spotlightPrevId || "")}">Player ↑</button></td></tr>`;
        });
        th += "</table></div>";
        card.insertAdjacentHTML("beforeend", th);
      }

      if (cfg.decisionText) {
        card.insertAdjacentHTML("beforeend", `<p class="m-decision-line"><b>Decision:</b> ${cfg.decisionText}</p>`);
      }

      card.querySelectorAll("[data-load-arch]").forEach(btn => {
        btn.addEventListener("click", () => {
          const aid = btn.dataset.loadArch;
          const pid = btn.dataset.prevArch || null;
          if (window.ModelsPageAPI) {
            window.ModelsPageAPI.loadArchitecture(aid, { prevId: pid, animateMorph: !!pid, scroll: true });
          }
        });
      });
      return card;
    }

    // 1. Step 3 Ladder (Rungs 1-5)
    const s3Lad = document.querySelector('[data-models-timeline="step3-ladder"]');
    if (s3Lad) {
      ["rung1", "rung2", "rung3", "rung4", "rung5"].forEach((id, i, arr) => {
        if (byId[id]) s3Lad.appendChild(makeSingleCard(byId[id], i > 0 ? byId[arr[i - 1]] : null));
      });
    }

    // 2. Step 3 Exploratory Screens (all 22 screen architectures grouped by purpose)
    const s3Scr = document.querySelector('[data-models-timeline="step3-screens"]');
    if (s3Scr) {
      [
        {
          title: "Dense width and depth screens",
          purpose: "Verify whether narrower, wider, or deeper multi-layer perceptrons can close the 12 pp gap to convolutional networks.",
          changed: "Varies Rung 3 hidden width (32, 64, 256) and depth (2 or 3 hidden Dense layers).",
          ids: ["screen_dense_w32", "screen_dense_w64", "screen_dense_w256", "screen_dense_d2", "screen_dense_d3"],
          decision: "dropped",
          decisionText: "Every dense screen stayed below 70%, confirming that pixel-wise MLPs cannot capture local 2-D spectral streaks."
        },
        {
          title: "Position-head and padding screens",
          purpose: "Compare CoordConv channels ((u, v, r), (u, v), or r alone) against a Flatten head and valid padding.",
          changed: "Swaps GAP for Flatten, ablates coordinate subsets, or removes zero-padding.",
          spotlightId: "screen_conv_flatten",
          spotlightPrevId: "rung4",
          ids: ["screen_conv_flatten", "screen_conv_coord_flatten", "screen_conv_valid_gap", "screen_conv_coord_uv", "screen_conv_coord_r"],
          decision: "dropped",
          decisionText: "Both CoordConv and Flatten recover about +1 pp of frequency position and do not stack; CoordConv won by costing 864 extra weights instead of 17,280."
        },
        {
          title: "Early convnet width and depth screens",
          purpose: "Preview smaller and larger CoordConv backbones before Step 4's systematic 12-model grid.",
          changed: "Halves or doubles stage widths, or removes/adds one convolutional stage relative to Rung 5.",
          ids: ["screen_conv_half_w", "screen_conv_double_w", "screen_conv_2blocks", "screen_conv_4blocks"],
          decision: "carried",
          decisionText: "Two stages underfit (76.79%), while half-width, double-width, and four-stage networks carried directly into Step 4's grid."
        },
        {
          title: "In-model intensity transforms, half-plane, and central crops",
          purpose: "Test compressing bright peaks (sqrt, log1p) and discarding redundant or outer spectral pixels inside the model.",
          changed: "Inserts SqrtTransform, Log1pTransform, HalfPlaneSlice (17×32), or CenterCrop2D (16×16, 20×20) before Normalization.",
          spotlightId: "screen_in_crop16",
          spotlightPrevId: "rung5",
          ids: ["screen_in_sqrt", "screen_in_log1p", "screen_in_log1p_10x", "screen_in_halfplane", "screen_in_crop16", "screen_in_crop20"],
          decision: "carried",
          decisionText: "Intensity compression hurt by 1.18 to 3.78 pp paired at seed 0 vs Rung 5 (83.85%), whereas central crops cut FLOPs 2.6× to 4× with small accuracy drops and were re-tested in Step 5E."
        },
        {
          title: "Normalisation screens",
          purpose: "Check whether removing train-adapted global normalisation hurts, or whether per-pixel standardisation improves on it.",
          changed: "Removes Normalization entirely or switches it from global (3 stats) to per-pixel (2,049 stats).",
          ids: ["screen_norm_none", "screen_norm_perpixel"],
          decision: "dropped",
          decisionText: "Removing normalisation cost 4.95 pp paired at seed 0 vs Rung 5 (p = 2.5e-28) and per-pixel normalisation tied global normalisation (−0.44 pp paired at seed 0, p = 0.24), confirming Normalization(axis=None) inside the model."
        }
      ].forEach(c => s3Scr.appendChild(makeFamilyCard(c)));
    }

    // 3. Step 4 Families
    const s4Fam = document.querySelector('[data-models-timeline="step4-families"]');
    if (s4Fam) {
      s4Fam.appendChild(makeFamilyCard({
        title: "The 2 × 2 of BatchNorm and residual shortcuts",
        purpose: "Isolate the individual and combined effect of BatchNorm and 1×1 residual shortcuts on the 0.3M main architecture.",
        changed: "Starts from grid_s3_w32_c2 and adds BatchNormalization, 1×1 residual skip additions, or both.",
        spotlightId: "2x2_bn_res",
        spotlightPrevId: "grid_s3_w32_c2",
        ids: ["grid_s3_w32_c2", "2x2_bn", "2x2_res", "2x2_bn_res"],
        decision: "kept",
        decisionText: "Plain grid_s3_w32_c2 won at 84.48% ± 0.11 over 5 seeds. Residual shortcuts tied (84.40%, −0.08 pp over 5 paired seeds); BatchNorm trailed by 0.56 to 0.79 pp over 5 paired seeds even after PreciseBN fixed Keras's stale moving statistics."
      }));
      s4Fam.appendChild(makeFamilyCard({
        title: "CIFAR-style ResNet-20 family",
        purpose: "Test whether a deep 20-layer residual architecture (9 BN blocks, stride-2 downsampling) beats shallow 6-conv stacks.",
        changed: "Replaces 3 shallow MaxPool stages with a 3×3 stem plus 3 stages of 3 BN residual blocks each across widths 8, 16, 32, and 40.",
        spotlightId: "resnet20_w16",
        spotlightPrevId: "2x2_bn_res",
        ids: ["resnet20_w8", "resnet20_w16", "resnet20_w32", "resnet20_w40"],
        decision: "dropped",
        decisionText: "Even at 1.69M parameters with PreciseBN (pbn_resnet20_w40, 84.33% ± 0.26, −0.15 pp over 5 paired seeds vs main), ResNet-20 did not beat the 5.9× smaller plain main model."
      }));
      s4Fam.appendChild(makeFamilyCard({
        title: "Mini-Xception family (depthwise-separable residual blocks)",
        purpose: "Test the course book's depthwise-separable Xception architecture across four capacities (49k to 2.15M parameters).",
        changed: "Replaces standard Conv2D layers with SeparableConv2D + BatchNorm + 3×3 MaxPool and 1×1 stride-2 skip projections.",
        spotlightId: "xcep_l",
        spotlightPrevId: "2x2_bn_res",
        ids: ["xcep_xs", "xcep_s", "xcep_m", "xcep_l"],
        decision: "ceiling",
        decisionText: "With PreciseBN, xcep_l (pbn_xcep_l) reached 84.78% ± 0.23 (+0.30 pp over 5 paired seeds vs main, under X = 0.50 pp) at 7.4× more parameters and 10.9× slower CPU; kept untuned as a ceiling and Step 5 teacher."
      }));
      // Full-length 200-epoch & PreciseBN re-runs (same networks, zero new diagram)
      const full200 = [
        byId["grid_s4_w64_c2"].variants.find(v => v.configKey === "full200_plain_4_64_2"),
        byId["resnet20_w40"].variants.find(v => v.configKey === "full200_resnet20_w40"),
        byId["xcep_l"].variants.find(v => v.configKey === "full200_xcep_l")
      ].filter(Boolean);
      const pbnVars = ["2x2_bn", "2x2_bn_res", "resnet20_w16", "resnet20_w40", "xcep_m", "xcep_l"]
        .map(id => byId[id].variants.find(v => v.configKey.startsWith("pbn_"))).filter(Boolean);
      let s4SameHtml = '<div class="table-wrap"><table><tr><th>Protocol re-run (same architecture)</th><th>Stage</th><th class="num">Val acc</th><th class="num">Logged CPU</th></tr>';
      full200.concat(pbnVars).forEach(v => {
        s4SameHtml += `<tr><td><code>${mEsc(v.configKey)}</code></td><td>${mEsc(v.stageTag)}</td><td class="num">${mEsc(mFmtAcc(v))}</td><td class="num">${mFmtCpu(v.cpuMsMed)}</td></tr>`;
      });
      s4SameHtml += "</table></div>";
      s4Fam.appendChild(makeFamilyCard({
        title: "Full-length 200-epoch runs and PreciseBN re-runs (same networks)",
        purpose: "Show the full overfitting trajectory without early stopping (3 largest family models) and fix BatchNorm's stale moving statistics (6 BN models) without changing any layers.",
        changed: "No architectural change: same layer graphs scored either for all 200 epochs or with PreciseBN population statistics recomputed on 80 training batches before validation.",
        extraHtml: s4SameHtml,
        decision: "reference",
        decisionText: "Full-length runs showed validation loss rising 2.1× to 3.4× while accuracy stayed flat; PreciseBN restored clean early-epoch peaks and raised xcep_l to the Step 4 ceiling."
      }));
      // Spotlight card for the Compact Model
      if (byId["explore_res_s3_w16"]) {
        s4Fam.appendChild(makeSingleCard(byId["explore_res_s3_w16"], byId["2x2_res"]));
      }
      // Other 12 Step 4 exploration architectures
      s4Fam.appendChild(makeFamilyCard({
        title: "Step 4 free exploration (12 further ideas)",
        purpose: "Explore wider or deeper residuals, batch-independent norms (GroupNorm, LayerNorm), channel attention (SE), polar coordinates, dual global pooling, 5×5 stems, stride-2 downsampling, ConvNeXt, and pre-activation ResNet-20.",
        changed: "Each model modifies one structural idea on the 3-stage residual baseline (2x2_res) or ResNet-20.",
        spotlightId: "explore_se_2x2_res",
        spotlightPrevId: "2x2_res",
        ids: [
          "explore_res_s3_w48", "explore_res_s3_w64", "explore_res_s3_w32_b2",
          "explore_2x2_gn_res", "explore_2x2_ln_res", "explore_se_2x2_res",
          "explore_polar_2x2_res", "explore_gap_gmp_2x2_res", "explore_k5stem_2x2_res",
          "explore_strided_2x2_res", "explore_convnext_micro", "explore_preact_resnet20"
        ],
        decision: "dropped",
        decisionText: "At seed 0, none beat their residual parent 2x2_res (85.14% at seed 0), and the best wider or SE screens landed within +0.02 to +0.24 pp of main at seed 0 (84.50%; main 5-seed mean is 84.48%). Stride-2 downsampling (−40% CPU time) and Squeeze-and-Excitation stayed as Step 5E shrinking leads."
      }));
    }

    // 4. Step 5 Early (5A-5C same networks, Item 18 inverse transform, 5D pretrained)
    const s5Early = document.querySelector('[data-models-timeline="step5-early"]');
    if (s5Early) {
      const abc = D.stage5abc;
      const abcHtml = `<div class="table-wrap"><table><tr><th>Stage &amp; network (unchanged layers)</th><th class="num">Configs</th><th class="num">Runs</th><th>Best configuration</th><th class="num">Best val acc</th></tr>` +
        [
          ["5A Cleaning + 5-fold OOF · Main (grid_s3_w32_c2)", abc.main5a],
          ["5A Cleaning arms B–F · Compact (explore_res_s3_w16)", abc.compact5a],
          ["5B Optimiser, cosine, EMA, SWA, SGD · Main", abc.main5b],
          ["5B Optimiser, cosine, EMA, SWA, SGD · Compact", abc.compact5b],
          ["5C Regularisation &amp; augmentation · Main", abc.main5c],
          ["5C Regularisation &amp; augmentation · Compact", abc.compact5c]
        ].map(([lbl, obj]) => `<tr><td>${lbl}</td><td class="num">${obj.nConfigs}</td><td class="num">${obj.nRuns}</td><td><code>${mEsc(obj.best.configKey)}</code></td><td class="num">${mEsc(mFmtAcc(obj.best))}</td></tr>`).join("") +
        `</table></div>`;
      s5Early.appendChild(makeFamilyCard({
        title: "Stages 5A to 5C · Same two networks, different training",
        purpose: "Push generalisation on the main (288,457 params) and compact (75,545 params) architectures using data cleaning, schedules, EMA weight averaging, noise-robust losses, and spectrum-safe augmentations before changing any inference layer.",
        changed: "Zero inference-layer changes: training-only layers (Dropout, SpatialDropout2D, RadialFreqMask, Cutout, GammaJitter, SmallRotation) drop away before saving .keras.",
        extraHtml: abcHtml,
        decision: "kept",
        decisionText: "Cosine decay + EMA weight averaging + Mixup (0.2) + radial frequency masking lifted the unchanged main network from 84.48% to 86.23% ± 0.17 (+1.75 pp over 5 paired seeds), while Mixup (0.1) lifted the compact network from 83.47% to 85.20% ± 0.16 (+1.73 pp over 5 paired seeds) at zero inference cost."
      }));

      s5Early.appendChild(makeFamilyCard({
        title: "Item 18 · In-model inverse Fourier transforms",
        purpose: "Test whether mapping the Fourier magnitude spectrum back toward spatial lag space inside the model helps 3×3 convolutions separate fine textures such as f and k.",
        changed: "Inserts fixed InverseSpectrum2D (zero-phase ifft2, squared-input ifft2 / autocorrelation, or 2-channel concatenation) before Normalization on the tuned main model.",
        spotlightId: "item18_inv_autocorr",
        spotlightPrevId: "grid_s3_w32_c2",
        ids: ["item18_inv_zerophase", "item18_inv_autocorr", "item18_inv_concat"],
        decision: "finalist",
        decisionText: "The squared-input inverse (item18_inv_autocorr, zero extra weights) gained +0.26 ± 0.05 pp over five paired seeds and became a core building block across Stages 5E to 5H."
      }));

      s5Early.appendChild(makeFamilyCard({
        title: "Stage 5D · Pretrained MobileNetV3Small (frozen vs fine-tuned)",
        purpose: "Compare an ImageNet-pretrained backbone against our small from-scratch CNNs on the exact same split.",
        changed: "Resizes 32×32×1 to 96×96×3, scales by 255, and feeds ImageNet-pretrained MobileNetV3Small either frozen (full 175 layers or early 88 layers) or 2-stage fine-tuned.",
        spotlightId: "5d_mnv3_fe_full",
        ids: ["5d_mnv3_fe_full", "5d_mnv3_fe_early", "5d_mnv3_ft_2stage"],
        decision: "dropped",
        decisionText: "At seed 0, frozen ImageNet features scored 62.26% to 63.35% and full 2-stage fine-tuning reached 80.32% (−6.18 pp paired at seed 0 vs 5C tuned main 86.49%) at 3.1× more parameters."
      }));
    }

    // 5. Step 5 Late (5E shrinking, 5F exploration + physics, 5G summary, 5H in progress)
    const s5Late = document.querySelector('[data-models-timeline="step5-late"]');
    if (s5Late) {
      s5Late.appendChild(makeFamilyCard({
        title: "Stage 5E · Shrinking and narrow architectures",
        purpose: "Find smaller and faster models along the Pareto frontier by narrowing channel width, cropping outer frequencies inside the model, using stride-2 downsampling, adding SE blocks, or pairing the compact model with the autocorrelation input.",
        changed: "Modifies width (w12, w20, w24), inserts CenterCrop2D (24, 20, 16), replaces MaxPool2D with stride-2 convs, or adds SE / InverseSpectrum2D.",
        spotlightId: "5e_shrink_main_w24",
        spotlightPrevId: "grid_s3_w32_c2",
        ids: [
          "5e_compact_kd_T4_s5_dual10_T4_autocorr",
          "5e_shrink_compact_w12", "5e_shrink_compact_w20", "5e_shrink_compact_w24",
          "5e_shrink_compact_crop24", "5e_shrink_compact_crop20", "5e_shrink_compact_crop16",
          "5e_shrink_compact_strided", "5e_shrink_compact_se4",
          "5e_shrink_main_w24", "5e_shrink_main_crop24", "5e_shrink_main_crop20",
          "5e_shrink_main_crop16", "5e_shrink_main_strided"
        ],
        decision: "finalist",
        decisionText: "Narrowing the main model to width 24 (5e_shrink_main_w24, 162,777 params) beat cropping and stride-2; compact_w20, compact_crop24, and compact autocorr also advanced to Stage 5G."
      }));

      s5Late.appendChild(makeFamilyCard({
        title: "Stage 5F · Texture and high-resolution designs for f vs k",
        purpose: "Test whether keeping higher spatial resolution (dilated Stage 3, deferred pooling) or adding second-order channel-Gram pooling separates the hard f/k texture pair.",
        changed: "Removes a MaxPool2D layer (with dilation_rate=2 or deferred pooling) or branches a 1×1 projection into CompactSecondOrderPool beside GAP.",
        spotlightId: "5f_bilin_pool",
        spotlightPrevId: "item18_inv_autocorr",
        ids: ["5f_dilated_s3", "5f_nopool1_w24", "5f_bilin_pool"],
        decision: "dropped",
        decisionText: "All three tied standard pooling at seed 0 while running slower or adding head weights; the f/k ceiling diagnosis showed 34 of 87 hard clean f/k images are confident label disagreements."
      }));

      s5Late.appendChild(makeFamilyCard({
        title: "Stage 5F · Dual-branch fused architectures",
        purpose: "Give raw spectrum and squared-input autocorrelation separate convolutional stems fused after GAP, avoiding the mixed-coordinate clash of item18_inv_concat.",
        changed: "Splits the 32×32×1 input into two parallel 3-stage stems whose GAP vectors concatenate before the 9-class softmax.",
        spotlightId: "5f_dual_branch_w20",
        ids: ["5f_dual_branch_w20", "5f_dual_branch_res16"],
        decision: "dropped",
        decisionText: "Dual-branch width-20 reached 86.23% ± 0.14 over five seeds (226,649 params), −0.14 pp below the same-sized packaged 2-member ensemble over the same five paired seeds (86.37%; 10-seed mean is 86.39%)."
      }));

      s5Late.appendChild(makeFamilyCard({
        title: "Stage 5F · Narrow standalone models and packaged dual-domain ensembles",
        purpose: "Train standalone width-20 and width-24 models on both domains and package 2-member or 3-member dual-domain ensembles inside one .keras file.",
        changed: "Narrows plain CoordConv to width 20 (113,329 params) and width 24 (162,777 params), and packages pairs or triples of trained members under one built-in Average layer.",
        spotlightId: "5f_ens2_w20_dual",
        ids: [
          "5f_mem_w20_spec", "5f_mem_w20_autocorr", "5f_mem_w24_autocorr",
          "5f_ens2_compact_dual", "5f_ens3_compact_dual",
          "5f_ens2_w20_dual", "5f_ens2_w24_dual", "5f_ens2_main_dual"
        ],
        decision: "finalist",
        decisionText: "mem_w20_autocorr (113,329 params), mem_w24_autocorr (162,777 params), and ens2_w20_dual (226,658 params) all landed inside X = 0.50 pp of the distilled top model over 10 paired seeds with 1 or 2 models in Cell 1."
      }));

      s5Late.appendChild(makeFamilyCard({
        title: "Stage 5F · Item 19 physics inputs (polar half-plane and centre-zoom)",
        purpose: "Test mapping rotations into horizontal shifts on a 16×64 polar grid (linear or log radius) and magnifying the central 16×16 frequencies where f and k differ most.",
        changed: "Inserts PolarHalfPlane2D + CircularAnglePad2D (16×64 grid) or CenterCrop2D(16) + Resizing(32×32) alone or as a second branch.",
        spotlightId: "5f_polar_lin",
        spotlightPrevId: "grid_s3_w32_c2",
        ids: ["5f_polar_lin", "5f_polar_log", "5f_center_zoom_only", "5f_center_zoom_dual"],
        decision: "dropped",
        decisionText: "Paired at seed 0 against the 5C tuned main model (86.49%), polar resampling lost 0.84 to 1.09 pp and centre-zoom lost 0.24 to 0.60 pp, confirming Cartesian 32×32 convolutions remain best."
      }));

      // 5G part 1 card (the eleven earlier finalists; Stages 5H to 5K came after it)
      const topFin = D.finalists5g[0];
      const xFin = D.finalists5g.find(f => f.isXPick);
      s5Late.appendChild(makeFamilyCard({
        title: "Stage 5G part 1 · Ten-seed confirmation of the Stage 5E and 5F finalists",
        purpose: "Confirm eleven diverse finalists across ten paired seeds (0 to 9), screen narrow-model distillation, and measure Cell 1 self-contained training cost.",
        changed: "No new layer graph: extends the top eleven Stage 5E/5F architectures to 10 seeds and screens distillation into mem_w20_autocorr (−0.27 pp paired at seed 0) and mem_w24_autocorr (−0.02 pp paired at seed 0), both failing the +0.25 pp gate.",
        decision: "carried",
        decisionText: `Top 10-seed accuracy at this point was ${mEsc(topFin.plainName)} (${mEsc(topFin.key)}, ${topFin.meanPct.toFixed(2)}% ± ${topFin.sdPct.toFixed(2)}, 11 Cell 1 models), and ${mEsc(xFin.plainName)} (${mEsc(xFin.key)}, ${xFin.meanPct.toFixed(2)}% ± ${xFin.sdPct.toFixed(2)}, ${mFmtInt(xFin.trainableParams)} params, 1 Cell 1 model) was the smallest model within X = 0.50 pp of it. Stages 5H to 5K below then moved to the decompressed input, and the final model was chosen from their candidates (Lab 4).`
      }));

      // Stages 5H to 5K and the 5G rehearsal: one card per stage, straight from models-data.js
      (D.stage5late || []).forEach(card => {
        let cfgHtml = `<details><summary>All ${card.nConfigs} run groups of this stage (${card.nRuns} runs)</summary><div class="table-wrap"><table><tr><th>Run group</th><th>Part</th><th>Network</th><th class="num">Val acc</th><th class="num">Params</th></tr>`;
        card.configs.forEach(c => {
          const a = byId[c.archId];
          cfgHtml += `<tr><td><code>${mEsc(c.configKey)}</code></td><td>${mEsc(c.stageTag)}</td><td>${mEsc(a ? a.plainName : c.archId)}</td><td class="num">${mEsc(mFmtAcc(c))}</td><td class="num">${mFmtInt(c.trainableParams)}</td></tr>`;
        });
        cfgHtml += "</table></div></details>";
        s5Late.appendChild(makeFamilyCard({
          title: card.title,
          purpose: card.purpose,
          changed: card.changed,
          spotlightId: card.spotlightId,
          spotlightPrevId: card.spotlightPrevId,
          ids: card.archIds,
          extraHtml: cfgHtml,
          decision: card.decision,
          decisionText: mEsc(card.decisionText)
        }));
      });

      // Final model card
      const fm = D.finalModel;
      const topCand = (D.finalCandidates || []).find(c => c.isTop);
      if (fm && topCand && byId[fm.archId] && byId[fm.teacher.archId]) {
        const fmRow = (lbl, key, st, hl) =>
          `<tr${hl ? ' class="hl-row"' : ""}><td>${lbl}</td><td><code>${mEsc(key)}</code></td><td class="num">${mEsc(mFmtAcc(st))}</td><td class="num">${mFmtInt(st.trainableParams)}</td><td class="num">${mFmtFlops(st.flopsPerImage)}</td></tr>`;
        let fmHtml = '<div class="table-wrap"><table><tr><th>Part of the pipeline</th><th>Run group</th><th class="num">Accuracy</th><th class="num">Trainable params</th><th class="num">FLOPs</th></tr>' +
          fmRow(`Step 5 rehearsal: ${fm.nTeachers} teachers (${mEsc(byId[fm.teacher.archId].plainName)}), epoch ${fm.teacherStopEpoch}`, fm.teacherKey, fm.teacher, false) +
          fmRow(`Step 5 rehearsal: width-24 student (${fm.studentEpochs} epochs, fixed)`, fm.key, fm, false);
        if (fm.step6 && fm.step6.teachers && fm.step6.student) {
          const s6t = fm.step6.teachers;
          const s6s = fm.step6.student;
          fmHtml += fmRow(`Step 6 final: ${s6t.nSeeds} training-only teachers (25,498 train+val images, epoch ${fm.teacherStopEpoch})`, s6t.configKey, s6t, false) +
            fmRow(`Step 6 final: submitted student (<code>${mEsc(fm.step6.modelFile)}</code>, single CPU FP32 test)`, s6s.configKey, s6s, true);
        }
        fmHtml += "</table></div>";
        const s6Tail = fm.step6 && fm.step6.student
          ? ` Trained on all 25,498 training and validation images in ${fm.step6.cell1GpuMin.toFixed(1)} GPU minutes (10 training-only teachers + 1 student), the submitted file scored ${fm.step6.student.testPct.toFixed(2)}% (${mFmtInt(fm.step6.student.testCorrect)} / ${mFmtInt(fm.step6.student.testTotal)}, 95% Wilson CI ${fm.step6.student.wilsonLowPct.toFixed(2)}–${fm.step6.student.wilsonHighPct.toFixed(2)}%) on the single held-out test pass.`
          : "";
        s5Late.appendChild(makeFamilyCard({
          title: fm.plainName,
          purpose: fm.description + ".",
          changed: "No new layer graph: the width-24 network of Stage 5K, trained by knowledge distillation (T = 2, α = 0.5) from the ten teachers, with every model trained for a fixed number of epochs instead of early stopping on validation.",
          spotlightId: fm.archId,
          spotlightPrevId: fm.teacher.archId,
          extraHtml: fmHtml,
          chipHtml: '<span class="m-dec m-dec-kept">Final model</span>',
          decision: "kept",
          decisionText: `Chosen among the ten-seed candidates within X = 0.50 pp of the most accurate one (${mEsc(topCand.plainName)}, ${topCand.meanPct.toFixed(2)}%): it has ${mFmtInt(fm.trainableParams)} trainable parameters against ${mFmtInt(topCand.trainableParams)} and an interleaved CPU time of ${fm.cpuInterleavedMs.toFixed(3)} ms per image against ${topCand.cpuInterleavedMs.toFixed(3)} ms. Cell 1 trains ${fm.cell1Models} models (${fm.nTeachers} teachers and the student).${s6Tail} Compare it with every candidate in Lab 4 below.`
        }));
      }
    }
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
    svd2x2,
    cmMetrics,
    paretoNonDominated,
    nnEarlyStopRun,
    nnEsCurves,
    nnSmoothing,
    nnLstsq,
    nnLegendre,
    nnRng,
    nnGauss,
    SPLIT_STRATA,
    TAU_THRESHOLDS,
    CLASS_MEDIANS
  };

  document.addEventListener("DOMContentLoaded", () => {
    initOutline();
    initLightbox();
    softenBold();
    initReadingMode();
    initGlossaryTooltips();
    initQuizzes();
    initConceptSearch();
    initModelsTimeline();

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
      if (kind === "svd-2x2")         initSvd2x2(el);
      if (kind === "svd-hand")        initSvdHand(el);
      if (kind === "cm-calc")         initCmCalc(el);
      if (kind === "hash-avalanche")  initHashAvalanche(el);
      if (kind === "pareto-scatter")  initParetoScatter(el);
      if (kind === "nn-relu")         initNnRelu(el);
      if (kind === "nn-softmax")      initNnSoftmax(el);
      if (kind === "nn-minibatch")    initNnMinibatch(el);
      if (kind === "nn-optim")        initNnOptim(el);
      if (kind === "nn-conv")         initNnConv(el);
      if (kind === "nn-norm")         initNnNorm(el);
      if (kind === "nn-capacity")     initNnCapacity(el);
      if (kind === "nn-earlystop")    initNnEarlyStop(el);
      if (kind === "nn-augsafe")      initNnAugSafe(el);
      if (kind === "nn-smooth")       initNnSmooth(el);
      if (kind === "step4-pbn-probe") initStep4PbnProbe(el);
      if (kind === "step4-pareto")    initStep4Pareto(el);
      if (kind === "models-player")   initModelsPlayer(el);
      if (kind === "models-grid4")    initModelsGrid4(el);
      if (kind === "models-training") initModelsTraining(el);
      if (kind === "models-finalists") initModelsFinalists(el);
    });
  });
})();
