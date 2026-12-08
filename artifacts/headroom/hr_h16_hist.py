"""Retrain the five H16 rehearsal students with the step 5 band diagnostics and add the per-epoch histories.

    env -u LD_LIBRARY_PATH uv run --env-file .env python artifacts/headroom/hr_h16_hist.py

The diagnostics follow 05_tune's OverfittingDiagnosticsCallback and are taken on the same debiased EMA weights
that the per-epoch validation uses: 3,000 clean-band training images drawn with default_rng(3007), every
above-tau training image, and the clean and above-tau validation bands. Evaluation in inference mode does not
touch the training state, so each retrained run must reproduce its saved run exactly (validation probabilities
and history); only then are the new history keys written into artifacts/headroom/runs/hr_h16_s<seed>.npz.
"""

import json
import time

import numpy as np

import hr_lib as H

clean_idx = np.flatnonzero(H.BM_TRAIN["clean"])
clean_sel = np.sort(np.random.default_rng(3007).choice(clean_idx, size=3000, replace=False))
tau_idx = np.flatnonzero(H.BM_TRAIN["streak"])
H.DIAG = {
    "train_clean": (H.X_train[clean_sel].astype(np.float32), H.y_train[clean_sel]),
    "train_tau": (H.X_train[tau_idx].astype(np.float32), H.y_train[tau_idx]),
}
NEW = ("train_clean_acc", "train_tau_acc", "val_clean_acc", "val_tau_acc")
log = {"n_train_clean_sample": int(len(clean_sel)), "n_train_tau": int(len(tau_idx)), "runs": {}}
for seed in range(5):
    path = H.RUNS_DIR / f"hr_h16_s{seed}.npz"
    saved = dict(np.load(path))
    if all(f"history_{k}" in saved for k in NEW):
        print(f"[skip] {path.name} already has the diagnostics", flush=True)
        continue
    t0 = time.perf_counter()
    res = H.train_one(H.full_cfg({"crop": "h16"}), seed)
    probs_cpu = H.predict_probs(res["model"], H.X_val, 1024, device="/CPU:0")
    hist = res["history"]
    same_probs = bool(np.array_equal(probs_cpu.astype(np.float32), saved["val_probs_cpu"]))
    same_hist = all(np.array_equal(hist[k], saved[f"history_{k}"]) for k in ("accuracy", "loss", "val_accuracy", "val_loss"))
    log["runs"][f"s{seed}"] = {"same_val_probs": same_probs, "same_history": same_hist, "wall_s": time.perf_counter() - t0}
    print(f"[h16 s{seed}] reproduces saved run: probs {same_probs}, history {same_hist}; "
          f"val clean {hist['val_clean_acc'][-1]:.4f}, train tau {hist['train_tau_acc'][-1]:.4f}", flush=True)
    assert same_probs and same_hist, f"seed {seed}: retrained run differs from the saved run; not writing"
    saved.update({f"history_{k}": hist[k] for k in NEW})
    np.savez_compressed(path, **saved)
(H.RUNS_DIR.parent / "logs" / "hr_h16_hist.json").write_text(json.dumps(log, indent=1))
