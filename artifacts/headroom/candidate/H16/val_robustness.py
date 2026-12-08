"""Validation robustness of the H16 pipeline, in the format of artifacts/step6_val_robustness.json.

    CUDA_VISIBLE_DEVICES=-1 uv run python artifacts/headroom/candidate/H16/val_robustness.py

The five H16 rehearsal students (models/headroom_hr_h16_s0..4.keras, trained on the training split only) are
evaluated on the 4,502 validation images, CPU float32, batch 1,024, under the step 6 perturbations: additive
Gaussian noise with SD 0.02 and 0.05 (one fixed draw per SD from default_rng(3007), shared by the five students),
brightness scaled by 0.95 and 1.05, and one-pixel circular shifts up, down, left, and right, each clipped to
[0, 1] where it can leave the range. Each row gives the mean accuracy over the students and the mean and SD of
the per-student change against the unperturbed images. Writes val_robustness.json beside this script.
"""

import json
import os
import sys
from pathlib import Path

os.environ["CUDA_VISIBLE_DEVICES"] = "-1"
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1]))

import numpy as np  # noqa: E402

import hr_lib as H  # noqa: E402

SEED_NOISE = 3007
X = H.X_val.astype(np.float32)
y = H.y_val
clean = H.BM_VAL["clean"]


def gauss(sd):
    noise = np.random.default_rng(SEED_NOISE).normal(0.0, sd, size=X.shape)
    return np.clip(X.astype(np.float64) + noise, 0.0, 1.0).astype(np.float32)


PERTURB = [
    ("baseline_clean", "Unperturbed validation split (reference)", X),
    ("gauss_0.02", "Additive Gaussian noise (sigma = 0.02, clipped [0, 1])", gauss(0.02)),
    ("gauss_0.05", "Additive Gaussian noise (sigma = 0.05, clipped [0, 1])", gauss(0.05)),
    ("shift_up_1px", "1-px circular shift up (roll -1 on y)", np.roll(X, -1, axis=1)),
    ("shift_down_1px", "1-px circular shift down (roll +1 on y)", np.roll(X, 1, axis=1)),
    ("shift_left_1px", "1-px circular shift left (roll -1 on x)", np.roll(X, -1, axis=2)),
    ("shift_right_1px", "1-px circular shift right (roll +1 on x)", np.roll(X, 1, axis=2)),
    ("bright_minus_5pct", "Brightness scale -5% (0.95 * X, clipped [0, 1])", np.clip(0.95 * X, 0.0, 1.0)),
    ("bright_plus_5pct", "Brightness scale +5% (1.05 * X, clipped [0, 1])", np.clip(1.05 * X, 0.0, 1.0)),
]
run_ids = [f"hr_h16_s{s}" for s in range(5)]
acc = {k: [] for k, _, _ in PERTURB}
acc_clean = {k: [] for k, _, _ in PERTURB}
for rid in run_ids:
    model = H.keras.models.load_model(H.MODELS_DIR / f"headroom_{rid}.keras", compile=False)
    saved = np.load(H.RUNS_DIR / f"{rid}.npz")["val_preds"]
    for key, _, xp in PERTURB:
        pred = H.predict_probs(model, xp, 1024, device="/CPU:0").argmax(1)
        if key == "baseline_clean":
            assert np.array_equal(pred, saved), f"{rid}: unperturbed predictions differ from the saved run"
        acc[key].append(100.0 * np.sum(pred == y) / len(y))
        acc_clean[key].append(100.0 * np.sum(pred[clean] == y[clean]) / int(clean.sum()))
base = np.asarray(acc["baseline_clean"], dtype=np.float64)
base_clean = np.asarray(acc_clean["baseline_clean"], dtype=np.float64)
rows = []
for key, desc, _ in PERTURB:
    a = np.asarray(acc[key], dtype=np.float64)
    c = np.asarray(acc_clean[key], dtype=np.float64)
    rows.append({
        "key": key,
        "description": desc,
        "overall_mean_pct": float(a.mean()),
        "overall_sd_pp": float(a.std(ddof=1)),
        "delta_overall_pp": float((a - base).mean()),
        "delta_overall_sd_pp": float((a - base).std(ddof=1)),
        "clean_mean_pct": float(c.mean()),
        "delta_clean_pp": float((c - base_clean).mean()),
        "per_seed_overall_pct": [float(v) for v in a],
    })
out = {
    "eval_split": "val",
    "n_val": int(len(y)),
    "n_clean": int(clean.sum()),
    "models": run_ids,
    "seed_noise": SEED_NOISE,
    "pipeline": "H16: rows 1 to 16 of the autocorrelation map after the coordinate channels (candidate/H16)",
    "device": "CPU float32, batch 1,024, TensorFlow " + H.tf.__version__,
    "noise_draw": "one draw per SD from numpy default_rng(3007) normal, float64, added and clipped, then float32; shared by the five students",
    "rows": rows,
}
(HERE / "val_robustness.json").write_text(json.dumps(out, indent=1))
for r in rows:
    print(f"{r['key']:18s} {r['overall_mean_pct']:6.2f}%  change {r['delta_overall_pp']:+7.2f} ± {r['delta_overall_sd_pp']:.2f} pp  clean change {r['delta_clean_pp']:+7.2f}")
