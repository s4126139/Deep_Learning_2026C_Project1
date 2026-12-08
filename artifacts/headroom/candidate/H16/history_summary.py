"""Per-epoch history summary of the five H16 rehearsal students, next to the submitted pipeline's five (Figure 9).

    uv run python artifacts/headroom/candidate/H16/history_summary.py

Reads history_val_accuracy, history_val_clean_acc, history_train_clean_acc, history_train_tau_acc, and
history_val_tau_acc from artifacts/headroom/runs/hr_h16_s<seed>.npz (added by ../../hr_h16_hist.py) and from
artifacts/runs/s5_5g_reh_kd1_w24_s<seed>.npz (the report's Figure 9). Writes history_summary.json beside this script.
"""

import json
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
KEYS = ("history_val_accuracy", "history_val_clean_acc", "history_train_clean_acc", "history_train_tau_acc", "history_val_tau_acc")
SETS = {
    "H16": [ROOT / "artifacts" / "headroom" / "runs" / f"hr_h16_s{s}.npz" for s in range(5)],
    "submitted_pipeline": [ROOT / "artifacts" / "runs" / f"s5_5g_reh_kd1_w24_s{s}.npz" for s in range(5)],
}
out = {"keys": list(KEYS), "epochs": 100, "values_pct": True}
for name, paths in SETS.items():
    H = {k: np.stack([100.0 * np.load(p)[k].astype(np.float64) for p in paths]) for k in KEYS}
    assert all(v.shape == (5, 100) for v in H.values()), name
    va_mean = H["history_val_accuracy"].mean(axis=0)
    last10 = va_mean[90:]
    out[name] = {
        "files": [str(p.relative_to(ROOT)) for p in paths],
        "val_acc_mean_last10_min_pct": float(last10.min()),
        "val_acc_mean_last10_max_pct": float(last10.max()),
        "val_acc_mean_last10_span_pp": float(last10.max() - last10.min()),
        "val_acc_mean_epoch100_pct": float(va_mean[-1]),
        "val_acc_best_epoch_of_mean": int(np.argmax(va_mean) + 1),
        "train_tau_acc_mean_epoch100_pct": float(H["history_train_tau_acc"][:, -1].mean()),
        "train_tau_acc_sd_epoch100_pp": float(H["history_train_tau_acc"][:, -1].std(ddof=1)),
        "train_clean_acc_mean_epoch100_pct": float(H["history_train_clean_acc"][:, -1].mean()),
        "val_clean_acc_mean_epoch100_pct": float(H["history_val_clean_acc"][:, -1].mean()),
        "val_tau_acc_mean_epoch100_pct": float(H["history_val_tau_acc"][:, -1].mean()),
    }
(HERE / "history_summary.json").write_text(json.dumps(out, indent=1))
for name in SETS:
    r = out[name]
    print(f"{name:20s} last-10 mean val acc {r['val_acc_mean_last10_min_pct']:.2f} to {r['val_acc_mean_last10_max_pct']:.2f}% "
          f"(span {r['val_acc_mean_last10_span_pp']:.2f} pp); epoch 100: val {r['val_acc_mean_epoch100_pct']:.2f}%, "
          f"train above tau {r['train_tau_acc_mean_epoch100_pct']:.1f} ± {r['train_tau_acc_sd_epoch100_pp']:.1f}%, "
          f"train clean {r['train_clean_acc_mean_epoch100_pct']:.2f}%, val clean {r['val_clean_acc_mean_epoch100_pct']:.2f}%, "
          f"val above tau {r['val_tau_acc_mean_epoch100_pct']:.2f}%")
