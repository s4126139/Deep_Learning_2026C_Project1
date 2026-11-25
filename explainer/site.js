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

  // Source: explainer/glossary.html (22 plain-English one-line definitions for tooltips)
  const GLOSSARY_SHORT = {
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
    "concept-seed": ["Seed & seed variance", "A starting integer for randomness; changing seeds shifts CNN accuracy (Picard found a 1.82 pp range on CIFAR-10)."],
    "concept-sha256": ["SHA-256 hashing", "A deterministic 64-hex fingerprint fixed by FIPS 180-4; identical on every machine forever."],
    "concept-label-noise": ["Label noise (closed vs open-set)", "Closed-set = wrong class from the valid set; open-set = alien image belonging to no valid class."],
    "concept-label-smoothing": ["Label smoothing", "Softening hard 1/0 targets (e.g., ε = 0.1) so noisy labels yank weights less violently."],
    "concept-acc-f1": ["Accuracy vs macro-F1", "Accuracy votes per image; macro-F1 averages each class's F1 score equally."],
    "concept-compute": ["Params, FLOPs, latency, throughput", "Params = model size; FLOPs = math ops; latency = batch-1 time; throughput = batch speed (ms/img)."],
    "concept-pareto": ["Pareto front", "Models where no other model beats you on accuracy, parameter count, AND speed at the same time."]
  };

  /* =====================================================================
     2. PURE-JS SHA-256 (FIPS 180-4) + CRYPTO.SUBTLE WRAPPER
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
        '<a href="' + link.getAttribute("href") + '">Open in glossary →</a>';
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
     6. GLOSSARY LIVE SEARCH
     ===================================================================== */
  function initGlossarySearch() {
    const input = document.getElementById("glossary-search");
    if (!input) return;
    const cards = Array.from(document.querySelectorAll("aside.concept"));
    const status = document.getElementById("glossary-count");
    const resetBtn = document.getElementById("glossary-clear");

    function applyFilter() {
      const q = input.value.trim().toLowerCase();
      let shown = 0;
      cards.forEach(c => {
        const match = !q || c.textContent.toLowerCase().includes(q);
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
     8. WIDGET 2 (STEP 1): FOURIER 1-D WAVE MIXER
     ===================================================================== */
  function initFourierMixer(root) {
    const canvas = root.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    const s1 = root.querySelector('[data-freq="1"]');
    const s2 = root.querySelector('[data-freq="2"]');
    const s3 = root.querySelector('[data-freq="3"]');
    const v1 = root.querySelector('[data-val="1"]');
    const v2 = root.querySelector('[data-val="2"]');
    const v3 = root.querySelector('[data-val="3"]');
    const readout = root.querySelector(".widget-readout");
    const resetBtn = root.querySelector(".btn-reset");

    function draw() {
      const a1 = parseFloat(s1.value), a2 = parseFloat(s2.value), a3 = parseFloat(s3.value);
      v1.textContent = a1.toFixed(2);
      v2.textContent = a2.toFixed(2);
      v3.textContent = a3.toFixed(2);

      const W = canvas.width, H = canvas.height;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, W, H);

      // Left panel: summed wave (x: 20..520)
      const wLeft = 24, wWidth = 490, wMidY = 122, wScale = 36;
      ctx.strokeStyle = "#d6dce6";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(wLeft, wMidY);
      ctx.lineTo(wLeft + wWidth, wMidY);
      ctx.stroke();

      ctx.fillStyle = "#1b202b";
      ctx.font = "600 14px system-ui, sans-serif";
      ctx.fillText("Combined 1-D wave (signal)", wLeft, 24);

      // Faint individual waves
      const comps = [
        { a: a1, f: 1, col: "rgba(0,90,181,0.28)" },
        { a: a2, f: 3, col: "rgba(230,159,0,0.40)" },
        { a: a3, f: 7, col: "rgba(200,16,46,0.32)" }
      ];
      comps.forEach(c => {
        if (c.a === 0) return;
        ctx.strokeStyle = c.col;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let px = 0; px <= wWidth; px += 2) {
          const t = px / wWidth;
          const y = wMidY - c.a * Math.sin(2 * Math.PI * c.f * t) * wScale;
          if (px === 0) ctx.moveTo(wLeft + px, y); else ctx.lineTo(wLeft + px, y);
        }
        ctx.stroke();
      });

      // Summed wave
      ctx.strokeStyle = "#1b202b";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let px = 0; px <= wWidth; px += 2) {
        const t = px / wWidth;
        const sum = a1 * Math.sin(2 * Math.PI * 1 * t) +
                    a2 * Math.sin(2 * Math.PI * 3 * t) +
                    a3 * Math.sin(2 * Math.PI * 7 * t);
        const y = wMidY - sum * wScale;
        if (px === 0) ctx.moveTo(wLeft + px, y); else ctx.lineTo(wLeft + px, y);
      }
      ctx.stroke();

      // Divider
      ctx.strokeStyle = "#d6dce6";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(540, 14);
      ctx.lineTo(540, H - 14);
      ctx.stroke();

      // Right panel: 3-bar magnitude spectrum
      ctx.fillStyle = "#1b202b";
      ctx.font = "600 14px system-ui, sans-serif";
      ctx.fillText("Magnitude spectrum (3 frequencies)", 562, 24);

      const baseY = 186, maxBarH = 128;
      ctx.strokeStyle = "#4a5263";
      ctx.beginPath();
      ctx.moveTo(564, baseY);
      ctx.lineTo(W - 22, baseY);
      ctx.stroke();

      const bars = [
        { label: "Slow (1×)",   val: a1, col: "#005ab5", x: 586 },
        { label: "Medium (3×)", val: a2, col: "#d97706", x: 676 },
        { label: "Fast (7×)",   val: a3, col: "#c8102e", x: 766 }
      ];
      bars.forEach(b => {
        const h = b.val * maxBarH;
        ctx.fillStyle = b.col;
        ctx.fillRect(b.x, baseY - h, 46, h);
        ctx.fillStyle = "#1b202b";
        ctx.font = "600 12px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(b.val.toFixed(2), b.x + 23, baseY - h - 7);
        ctx.fillStyle = "#4a5263";
        ctx.fillText(b.label, b.x + 23, baseY + 18);
      });
      ctx.textAlign = "left";

      const active = [a1 > 0 && "slow", a2 > 0 && "medium", a3 > 0 && "fast"].filter(Boolean);
      readout.innerHTML = "<b>Active frequencies:</b> " +
        (active.length ? active.join(" + ") : "none (flat line)") +
        ". Notice each slider changes <i>only its own bar</i> in the spectrum, even though the wave on the left mixes all three together.";
    }

    [s1, s2, s3].forEach(el => el.addEventListener("input", draw));
    root.querySelectorAll("[data-preset]").forEach(btn => {
      btn.addEventListener("click", () => {
        const vals = btn.dataset.preset.split(",");
        s1.value = vals[0]; s2.value = vals[1]; s3.value = vals[2];
        draw();
      });
    });
    if (resetBtn) {
      resetBtn.addEventListener("click", () => { s1.value = "0.80"; s2.value = "0.45"; s3.value = "0.25"; draw(); });
    }
    draw();
  }

  /* =====================================================================
     9. WIDGET 3 (STEP 1): 32x32 SYMMETRY PIXEL PICKER
     ===================================================================== */
  function initSymmetryPicker(root) {
    const canvas = root.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    const rowIn = root.querySelector('[data-coord="row"]');
    const colIn = root.querySelector('[data-coord="col"]');
    const toggleHalf = root.querySelector('[data-toggle="half"]');
    const readout = root.querySelector(".widget-readout");
    const resetBtn = root.querySelector(".btn-reset");

    let selR = 6, selC = 10;
    const N = 32;
    const pad = 20;
    const cell = (canvas.width - 2 * pad) / N; // (340 - 40)/32 = 9.375

    function isIndependent(i, j) {
      if (i >= 1 && i <= 15) return true;
      if ((i === 0 || i === 16) && j <= 16) return true;
      return false;
    }

    function draw() {
      rowIn.value = selR;
      colIn.value = selC;
      const pr = (32 - selR) % 32;
      const pc = (32 - selC) % 32;
      const wr = 31 - selR;
      const wc = 31 - selC;
      const showHalf = toggleHalf.checked;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) {
          const x = pad + j * cell;
          const y = pad + i * cell;
          ctx.fillStyle = (showHalf && isIndependent(i, j)) ? "#e3effc" : "#fafbfd";
          ctx.fillRect(x, y, cell, cell);
          ctx.strokeStyle = "#e3e8f0";
          ctx.lineWidth = 0.6;
          ctx.strokeRect(x, y, cell, cell);
        }
      }

      // Crosshairs through (16, 16)
      const cx = pad + 16 * cell + cell / 2;
      const cy = pad + 16 * cell + cell / 2;
      ctx.strokeStyle = "#8a94a6";
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad, cy); ctx.lineTo(pad + N * cell, cy);
      ctx.moveTo(cx, pad); ctx.lineTo(cx, pad + N * cell);
      ctx.stroke();
      ctx.setLineDash([]);

      // Line joining selected and exact partner
      const sx = pad + selC * cell + cell / 2, sy = pad + selR * cell + cell / 2;
      const px = pad + pc * cell + cell / 2,   py = pad + pr * cell + cell / 2;
      ctx.strokeStyle = "#1e6b43";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(sx, sy); ctx.lineTo(px, py);
      ctx.stroke();

      // Wrong 180-deg pixel (31-i, 31-j) in orange dashed box
      ctx.fillStyle = "rgba(230, 159, 0, 0.38)";
      ctx.fillRect(pad + wc * cell, pad + wr * cell, cell, cell);
      ctx.strokeStyle = "#a85400";
      ctx.lineWidth = 1.6;
      ctx.strokeRect(pad + wc * cell, pad + wr * cell, cell, cell);

      // Partner pixel in green
      ctx.fillStyle = "#1e6b43";
      ctx.fillRect(pad + pc * cell, pad + pr * cell, cell, cell);

      // Selected pixel in blue
      ctx.fillStyle = "#005ab5";
      ctx.fillRect(pad + selC * cell, pad + selR * cell, cell, cell);

      // Centre (16, 16) in red
      ctx.fillStyle = "#c8102e";
      ctx.fillRect(pad + 16 * cell, pad + 16 * cell, cell, cell);

      // Axis labels
      ctx.fillStyle = "#4a5263";
      ctx.font = "600 11px system-ui, sans-serif";
      ctx.fillText("col 0", pad, 13);
      ctx.fillText("col 16", pad + 16 * cell - 14, 13);
      ctx.fillText("31", pad + 31 * cell - 4, 13);
      ctx.fillText("r=16", 1, cy + 4);

      const isFixed = (selR === pr && selC === pc);
      readout.innerHTML =
        "<div><span class='tag tag-train'>Selected</span> <code>(" + selR + ", " + selC + ")</code></div>" +
        "<div style='margin-top:5px'><span class='tag' style='background:#e8f6ee;color:#1e6b43;border-color:#9bd1b2'>Exact Fourier partner</span> <code>(" + pr + ", " + pc + ")</code>" +
        (isFixed ? " — <b>self-paired fixed point!</b>" : " — guaranteed identical pixel value (max diff <code>2.38e-15</code>)") + "</div>" +
        "<div style='margin-top:5px'><span class='tag tag-val'>Plain 180° turn about (15.5, 15.5)</span> <code>(" + wr + ", " + wc + ")</code> — misses the true partner! (Median r = <code>0.7497</code>, not <code>1.0000</code>)</div>" +
        "<div style='margin-top:5px'><span class='tag tag-noise'>Centre (16, 16)</span> always equals <code>1.0</code>. Shaded blue zone = <b>514 independent pixels</b> (4 fixed points + 510 mirrored pairs).</div>";
    }

    canvas.addEventListener("click", (e) => {
      const r = canvas.getBoundingClientRect();
      const scaleX = canvas.width / r.width;
      const scaleY = canvas.height / r.height;
      const c = Math.floor(((e.clientX - r.left) * scaleX - pad) / cell);
      const row = Math.floor(((e.clientY - r.top) * scaleY - pad) / cell);
      if (row >= 0 && row < N && c >= 0 && c < N) {
        selR = row; selC = c; draw();
      }
    });
    canvas.addEventListener("keydown", (e) => {
      if (e.key === "ArrowUp")    { e.preventDefault(); selR = (selR + 31) % 32; draw(); }
      if (e.key === "ArrowDown")  { e.preventDefault(); selR = (selR + 1) % 32;  draw(); }
      if (e.key === "ArrowLeft")  { e.preventDefault(); selC = (selC + 31) % 32; draw(); }
      if (e.key === "ArrowRight") { e.preventDefault(); selC = (selC + 1) % 32;  draw(); }
    });
    rowIn.addEventListener("input", () => { selR = Math.max(0, Math.min(31, parseInt(rowIn.value, 10) || 0)); draw(); });
    colIn.addEventListener("input", () => { selC = Math.max(0, Math.min(31, parseInt(colIn.value, 10) || 0)); draw(); });
    toggleHalf.addEventListener("change", draw);
    if (resetBtn) {
      resetBtn.addEventListener("click", () => { selR = 6; selC = 10; toggleHalf.checked = true; draw(); });
    }
    draw();
  }

  /* =====================================================================
     10. WIDGET 4 (STEP 1): FLIP / ROTATE ANGLE DEMO
     ===================================================================== */
  function initAngleDemo(root) {
    const canvas = root.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    const clsSelect = root.querySelector("select");
    const readout = root.querySelector(".widget-readout");
    const resetBtn = root.querySelector(".btn-reset");
    const actionBtns = root.querySelectorAll("[data-transform]");

    let transform = "none";

    function computeAngle(orig, tf) {
      if (tf === "lr" || tf === "ud") return (180 - orig) % 180;
      if (tf === "rot90") return (orig + 90) % 180;
      if (tf === "rot180") return orig;
      return orig;
    }

    function draw() {
      const clsObj = CLASS_MEDIANS.find(c => c.cls === clsSelect.value) || CLASS_MEDIANS[6];
      const orig = clsObj.median;
      const next = computeAngle(orig, transform);
      const W = canvas.width, H = canvas.height;
      const cx = W / 2, cy = H - 34, R = 172;

      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, W, H);

      // Helper: angle in [0, 180] where 0 is right (east), 90 is up (north), 180 is left (west)
      const toRad = deg => -deg * Math.PI / 180;

      // Sparse quadrant 15..75 deg (shaded red)
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, R, toRad(75), toRad(15), false);
      ctx.closePath();
      ctx.fillStyle = "rgba(200, 16, 46, 0.13)";
      ctx.fill();
      ctx.strokeStyle = "rgba(200, 16, 46, 0.45)";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Label sparse quadrant directly inside arc
      ctx.fillStyle = "#c8102e";
      ctx.font = "700 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Sparse quadrant", cx + Math.cos(toRad(45)) * 102, cy + Math.sin(toRad(45)) * 102);
      ctx.font = "600 11px system-ui, sans-serif";
      ctx.fillText("15°–75° (only 1.4–7.0%)", cx + Math.cos(toRad(45)) * 102, cy + Math.sin(toRad(45)) * 102 + 15);

      // Outer semicircle
      ctx.beginPath();
      ctx.arc(cx, cy, R, Math.PI, 0, false);
      ctx.strokeStyle = "#8a94a6";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - R - 10, cy);
      ctx.lineTo(cx + R + 10, cy);
      ctx.stroke();

      // Subtle vertical dashed guide at 90 deg
      ctx.strokeStyle = "#d6dce6";
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx, cy - R - 28);
      ctx.stroke();
      ctx.setLineDash([]);

      // Cardinal ticks
      ctx.fillStyle = "#4a5263";
      ctx.font = "600 12px system-ui, sans-serif";
      ctx.fillText("0° (horizontal)", cx + R - 18, cy + 20);
      ctx.fillText("90° (vertical)", cx + 38, cy - R - 34);
      ctx.fillText("180°", cx - R, cy + 20);

      // Nine class median ticks labelled directly along rim
      CLASS_MEDIANS.forEach((c, idx) => {
        const rad = toRad(c.median);
        const x1 = cx + Math.cos(rad) * (R - 8);
        const y1 = cy + Math.sin(rad) * (R - 8);
        const x2 = cx + Math.cos(rad) * (R + 6);
        const y2 = cy + Math.sin(rad) * (R + 6);
        ctx.strokeStyle = c.cls === clsObj.cls ? "#005ab5" : "#647084";
        ctx.lineWidth = c.cls === clsObj.cls ? 2.5 : 1.3;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();

        // Stagger closely spaced diagonal labels slightly so none overlap
        const rLab = R + ((idx % 2 === 0) ? 18 : 30);
        ctx.fillStyle = c.cls === clsObj.cls ? "#005ab5" : "#4a5263";
        ctx.font = (c.cls === clsObj.cls ? "700 " : "600 ") + "12px system-ui, sans-serif";
        ctx.fillText(c.cls, cx + Math.cos(rad) * rLab, cy + Math.sin(rad) * rLab + 4);
      });

      // Original streak ray (Blue)
      const rOrig = toRad(orig);
      ctx.strokeStyle = "#005ab5";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(rOrig) * (R - 14), cy + Math.sin(rOrig) * (R - 14));
      ctx.stroke();

      // Transformed streak ray (Red)
      if (transform !== "none") {
        const rNew = toRad(next);
        ctx.strokeStyle = transform === "rot180" ? "#1e6b43" : "#c8102e";
        ctx.lineWidth = 3.5;
        ctx.setLineDash(transform === "rot180" ? [6, 4] : []);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(rNew) * (R - 22), cy + Math.sin(rNew) * (R - 22));
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Origin dot
      ctx.fillStyle = "#1b202b";
      ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, 2 * Math.PI); ctx.fill();
      ctx.textAlign = "left";

      actionBtns.forEach(b => b.classList.toggle("active", b.dataset.transform === transform));

      let msg = "<b>Original class <code>" + clsObj.cls + "</code></b> (" + clsObj.group + "): median streak angle <b>" + orig.toFixed(1) + "°</b>. Pick a transform above to see where it lands.";
      if (transform === "lr" || transform === "ud") {
        const inSparse = next >= 15 && next <= 75;
        msg = "<b>" + (transform === "lr" ? "Left–right flip" : "Up–down flip") + " (180° − θ):</b> class <code>" + clsObj.cls + "</code> moves from <b>" + orig.toFixed(1) + "° → " + next.toFixed(1) + "°</b>. " +
          (inSparse
            ? "<span class='tag tag-noise'>UNSAFE</span> Lands squarely inside the almost empty <code>15°–75°</code> quadrant (only 1.4%–7.0% of real images)!"
            : "<span class='tag tag-noise'>UNSAFE</span> Shifts near-vertical <code>" + clsObj.cls + "</code> to <code>" + next.toFixed(1) + "°</code>, across the 90° mirror line away from the class's true distribution.");
      } else if (transform === "rot90") {
        msg = "<b>90° rotation ((θ + 90°) mod 180°):</b> class <code>" + clsObj.cls + "</code> moves from <b>" + orig.toFixed(1) + "° → " + next.toFixed(1) + "°</b>. " +
          "<span class='tag tag-noise'>UNSAFE</span> Turns streaks into unseen horizontal or sparse-quadrant angles far from any real class.";
      } else if (transform === "rot180") {
        msg = "<b>180° point reflection about (16, 16):</b> angle stays <b>" + orig.toFixed(1) + "°</b>. " +
          "<span class='tag tag-test'>NO-OP (skip)</span> Every spectrum is already point-symmetric, so this creates an exact duplicate pixel for pixel.";
      }
      readout.innerHTML = msg;
    }

    clsSelect.addEventListener("change", draw);
    actionBtns.forEach(b => b.addEventListener("click", () => { transform = b.dataset.transform; draw(); }));
    if (resetBtn) {
      resetBtn.addEventListener("click", () => { clsSelect.value = "f"; transform = "none"; draw(); });
    }
    draw();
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
     16. BOOTSTRAP + EXPOSE PURE HELPERS FOR AUTOMATED CHECKS
     ===================================================================== */
  window.Project1Explainer = {
    sha256Hex,
    sha256FallbackHex,
    mcnemarExactP,
    SPLIT_STRATA,
    TAU_THRESHOLDS,
    CLASS_MEDIANS
  };

  document.addEventListener("DOMContentLoaded", () => {
    initGlossaryTooltips();
    initQuizzes();
    initGlossarySearch();

    document.querySelectorAll("[data-widget]").forEach(el => {
      const kind = el.dataset.widget;
      if (kind === "pipeline")       initPipelineWidget(el);
      if (kind === "fourier-mixer")  initFourierMixer(el);
      if (kind === "symmetry-picker") initSymmetryPicker(el);
      if (kind === "angle-demo")     initAngleDemo(el);
      if (kind === "split-sim")      initSplitSimulator(el);
      if (kind === "ci-calc")        initCICalc(el);
      if (kind === "sha256-order")   initSha256Widget(el);
      if (kind === "tau-explorer")   initTauExplorer(el);
      if (kind === "mcnemar-demo")   initMcNemarDemo(el);
    });
  });
})();
