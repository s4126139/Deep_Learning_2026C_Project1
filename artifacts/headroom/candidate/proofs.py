"""Assemble the candidate's proofs into <candidate dir>/proofs.json (project environment, CPU).

    CUDA_VISIBLE_DEVICES=-1 uv run python artifacts/headroom/candidate/proofs.py B_half

Inputs (produced beforehand): models/headroom_cell1_<X>_run1/run2.{npz,json} from run_cell1.py,
models/cand<X>/*.npz/json from cell2_predict.py (project and temporary environments), smoke_*.json from
cell1_smoke.py, timing_cpu.json and timing_gpu.json from timing_cand.py, and sym_check.json. The fitted
images' labels are read only for proof d (accuracy on the 25,498 images the model was trained on).
"""

import difflib
import hashlib
import io
import json
import os
import subprocess
import sys
import zipfile
from contextlib import redirect_stdout
from pathlib import Path

os.environ["CUDA_VISIBLE_DEVICES"] = "-1"
import numpy as np
import tensorflow as tf
import keras

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "notebooks"))
import project1_utils as p1  # noqa: E402

name = sys.argv[1]
tag = {"B_half": "B", "C_half_w20": "C", "H16": "H16"}[name]
CD = ROOT / "artifacts" / "headroom" / "candidate" / name
MD = ROOT / "models" / f"cand{tag}"
model_path = CD / "s4126139_project1_model.keras"
nb_cand = CD / "s4126139_project1_reduced_notebook.ipynb"
nb_sub = ROOT / "s4126139_project1_reduced_notebook.ipynb"
proofs: dict = {}


def code_cells(nb):
    return ["".join(c["source"]) for c in json.loads(nb.read_text())["cells"] if c["cell_type"] == "code"]


# ---------------------------------------------------------------- model record
r1 = json.loads((ROOT / "models" / f"headroom_cell1_{tag}_run1.json").read_text())
sha = hashlib.sha256(model_path.read_bytes()).hexdigest()
assert sha == r1["model_sha256"]
ns: dict = {"__name__": "__main__"}
cwd = os.getcwd()
os.chdir(CD)
with redirect_stdout(io.StringIO()):
    exec(code_cells(nb_cand)[1], ns)
os.chdir(cwd)
cand_model = ns["model"]
flops = p1.compute_flops(cand_model)
proofs["model"] = {
    "path": str(model_path.relative_to(ROOT)),
    "sha256": sha,
    "bytes": model_path.stat().st_size,
    "trainable_params": r1["trainable_params"],
    "total_params": r1["total_params"],
    "flops_per_image": flops,
    "cell1_wall_min_gpu_run1": r1["cell1_wall_s"] / 60.0,
    "cell1_stdout_run1": r1["stdout"],
    "versions": r1["versions"],
}

# ---------------------------------------------------------------- a. teachers
c1_sub, c1_cand = code_cells(nb_sub)[0], code_cells(nb_cand)[0]
diff = [l for l in difflib.unified_diff(c1_sub.splitlines(), c1_cand.splitlines(), lineterm="", n=0) if l[:1] in "+-" and l[:3] not in ("+++", "---")]
# The edited AddCoords2D must give exactly the submitted layer's output on full 32-row maps (the teachers' input).
old_ns: dict = {}
new_ns: dict = {}
exec(code_cells(nb_sub)[1][: code_cells(nb_sub)[1].index("# Inference-only")], old_ns)
exec(code_cells(nb_cand)[1][: code_cells(nb_cand)[1].index("# Inference-only")], new_ns)
x = tf.constant(np.random.default_rng(0).normal(size=(64, 32, 32, 1)).astype(np.float32))
coords_equal = bool(np.array_equal(old_ns["AddCoords2D"]()(x).numpy(), new_ns["AddCoords2D"]()(x).numpy()))
step6 = json.loads((ROOT / "artifacts" / "step6_train_summary.json").read_text())["teacher_logs"]
import re  # noqa: E402

losses = {}
for run in ("run1", "run2"):
    p = ROOT / "models" / f"headroom_cell1_{tag}_{run}.json"
    if p.exists():
        losses[run] = [float(v) for v in re.findall(r"Teacher seed \d+: .*?\(train loss ([0-9.]+)\)", json.loads(p.read_text())["stdout"])]
step6_losses = [float(t["final_train_loss"]) for t in step6]
z1 = np.load(ROOT / "models" / f"headroom_cell1_{tag}_run1.npz")
teacher_same_runs = None
if (ROOT / "models" / f"headroom_cell1_{tag}_run2.npz").exists():
    z2 = np.load(ROOT / "models" / f"headroom_cell1_{tag}_run2.npz")
    teacher_same_runs = bool(np.array_equal(z1["teacher_probs_fit"], z2["teacher_probs_fit"]))
a_ok = coords_equal and all(losses.get("run1", [None]) [i] == step6_losses[i] for i in range(10))
proofs["a_teachers_equal_submitted"] = {
    "verdict": ("PASS: with half_plane=False (the teachers) Cell 1 runs the submitted teacher code (the changed lines are the new flag, "
                "the new crop layer" + (", and AddCoords2D, whose output is bit-identical on 32-row maps" if any("AddCoords2D" in l or "rows = int" in l for l in diff) else "") + "); "
                "all ten teacher training losses equal the submitted Cell 1's (step 6) to the printed 4 decimals")
               if a_ok else "FAIL",
    "cell1_changed_lines_vs_submitted": diff,
    "addcoords_new_equals_old_on_32_rows": coords_equal,
    "teacher_losses_candidate_run1": losses.get("run1"),
    "teacher_losses_candidate_run2": losses.get("run2"),
    "teacher_losses_submitted_step6": step6_losses,
    "teacher_probs_equal_run1_run2": teacher_same_runs,
    "teacher_probs_sha256_run1": r1["teacher_probs_sha256"],
    "what_was_compared": "Code (diff above) and the ten teachers' final training losses. Teacher weights of the submitted run are not saved, so a weight-level comparison would need a 21-minute retraining of the submitted teachers; not done.",
}

# ---------------------------------------------------------------- b. reproduction
if (ROOT / "models" / f"headroom_cell1_{tag}_run2.npz").exists():
    keys = sorted(k for k in z1.files if k.startswith("w"))
    diffs = [float(np.max(np.abs(z1[k] - z2[k]))) if z1[k].size else 0.0 for k in keys]
    equal = all(np.array_equal(z1[k], z2[k]) for k in keys)
    r2 = json.loads((ROOT / "models" / f"headroom_cell1_{tag}_run2.json").read_text())
    proofs["b_second_run_bit_for_bit"] = {
        "verdict": "PASS: every weight equal bit for bit" if equal else "FAIL",
        "n_weight_tensors": len(keys),
        "max_abs_diff": max(diffs),
        "run2_model_sha256": r2["model_sha256"],
        "same_file_sha256": r2["model_sha256"] == sha,
        "teacher_probs_equal": teacher_same_runs,
        "gpu_probs_equal": bool(np.array_equal(z1["probs_gpu"], z2["probs_gpu"])),
        "cell1_wall_min_gpu_run2": r2["cell1_wall_s"] / 60.0,
        "weights_h5_in_archive_byte_identical": zipfile.ZipFile(model_path).read("model.weights.h5") == zipfile.ZipFile(r2["model_path"]).read("model.weights.h5"),
        "archive_sha_note": "The .keras archives differ only in metadata.json (date_saved) and in config.json's shared_object_id (a Python memory address); model.weights.h5 is byte-identical.",
    }

# ---------------------------------------------------------------- c. Cell 2 loading
cpu_ref = z1["probs_cpu"]
c = {}
for mode in ("load_model", "fallback"):
    j = json.loads((MD / f"cand_cell2_project_{mode}.json").read_text())
    pr = np.load(MD / f"cand_cell2_project_{mode}.npz")["probs"]
    c[mode] = {"load_path": j["load_path"], "max_prob_diff_vs_cell1_cpu": float(np.max(np.abs(pr - cpu_ref))),
               "pred_equal_vs_cell1_cpu": int(np.sum(pr.argmax(1) == cpu_ref.argmax(1))), "n": int(len(pr)),
               "layer_classes": j["layer_classes"], "trainable_params": j["trainable_params"], "total_params": j["total_params"]}
safe = keras.models.load_model(model_path, compile=False, safe_mode=True)
safe_ok = len(safe.layers) == len(cand_model.layers)
with zipfile.ZipFile(model_path) as zf:
    config_text = zf.read("config.json").decode()
training_only = [n for n in ("SymmetricShotNoise", "OuterRadialFreqMask", "aug_shot", "aug_outer_radial", "MixupBatchDataset") if n in config_text]
c_ok = all(v["max_prob_diff_vs_cell1_cpu"] == 0.0 and v["pred_equal_vs_cell1_cpu"] == v["n"] for v in c.values()) and safe_ok and not training_only \
    and c["load_model"]["load_path"] == "load_model" and c["fallback"]["load_path"].startswith("rebuilt")
proofs["c_cell2_loading"] = {
    "verdict": ("PASS: load_model and the forced fallback both load the file; probabilities equal Cell 1's model on all fitted images (max diff 0.0); "
                "safe_mode load passes; no training-only layer in the file") if c_ok else "FAIL (see fields)",
    "paths": c,
    "safe_mode_load_ok": safe_ok,
    "training_only_names_in_config": training_only,
    "cell1_gpu_vs_cpu_pred_flips": r1["gpu_vs_cpu_pred_flips"],
}

# ---------------------------------------------------------------- d. fitted-image accuracy and agreement
X, labels = p1.load_dataset()
y = p1.label_indices(labels)
tr, va, _te, th = p1.load_split()
fit_idx = np.sort(np.concatenate([tr, va]))
assert np.array_equal(fit_idx, z1["fit_idx"])
yf = y[fit_idx]
bm = p1.band_masks(p1.compute_line_ratio(X[fit_idx]), th)
del X, labels, y, _te
pc = cpu_ref.argmax(1)
sub = np.load(MD / "submitted_cell2_project.npz")["probs"].argmax(1)
d = {"n": int(len(yf)), "accuracy": float(np.mean(pc == yf)), "correct": int(np.sum(pc == yf)),
     "submitted_accuracy": float(np.mean(sub == yf)), "submitted_correct": int(np.sum(sub == yf)),
     "agreement_with_submitted": int(np.sum(pc == sub))}
for b, m in bm.items():
    d[f"{b}_n"] = int(m.sum())
    d[f"{b}_correct"] = int(np.sum(pc[m] == yf[m]))
    d[f"{b}_accuracy"] = float(np.mean(pc[m] == yf[m]))
    d[f"{b}_submitted_accuracy"] = float(np.mean(sub[m] == yf[m]))
proofs["d_fitted_images"] = {
    "verdict": f"INFO: {100 * d['accuracy']:.2f}% on the 25,498 images it was trained on (submitted model {100 * d['submitted_accuracy']:.2f}%); "
               f"agrees with the submitted model on {d['agreement_with_submitted']:,} of {d['n']:,}",
    **d,
    "note": "Training-set (fitted) accuracy is a fit check, not an estimate of test accuracy.",
}

# ---------------------------------------------------------------- e. timing
for dev in ("cpu", "gpu"):
    p = CD / f"timing_{dev}.json"
    if p.exists():
        t = json.loads(p.read_text())
        proofs[f"e_timing_{dev}"] = {
            "verdict": "INFO: candidate/submitted median ratio "
                       f"{t['models']['candidate']['whole_fitted_25498']['ratio_to_submitted_median']:.3f} (25,498 images), "
                       f"{t['models']['candidate']['whole_first_4502']['ratio_to_submitted_median']:.3f} (4,502 images)",
            "loadavg_before": t["loadavg_before"], "loadavg_after": t["loadavg_after"], "versions": t["versions"],
            **{n: {k: v for k, v in m.items() if k != "cell2_stdout"} for n, m in t["models"].items()},
        }

# ---------------------------------------------------------------- f. versions
rows = []
ref = np.load(MD / "cand_cell2_project_load_model.npz")["probs"]
for env in ("old", "mid", "latest", "project"):
    p = MD / f"cand_cell2_{env}.json"
    if not p.exists():
        continue
    j = json.loads(p.read_text())
    pr = np.load(MD / f"cand_cell2_{env}.npz")["probs"]
    smoke = json.loads((MD / f"smoke_{env}.json").read_text())
    rows.append({"env": env, **j["versions"], "load_path": j["load_path"],
                 "pred_equal_vs_project": int(np.sum(pr.argmax(1) == ref.argmax(1))), "n": int(len(pr)),
                 "max_prob_diff_vs_project": float(np.max(np.abs(pr - ref))), "cell1_smoke_passed": smoke["passed"],
                 "cell1_smoke_error": smoke["error"]})
if rows:
    f_ok = all(r["pred_equal_vs_project"] == r["n"] and r["cell1_smoke_passed"] for r in rows)
    proofs["f_versions"] = {"verdict": ("PASS: " if f_ok else "FAIL: ") + "; ".join(
        f"TF {r['tensorflow']} / Keras {r['keras']}: {r['load_path']}, {r['pred_equal_vs_project']:,}/{r['n']:,} equal, max diff {r['max_prob_diff_vs_project']:.1e}, smoke {'ok' if r['cell1_smoke_passed'] else 'FAILED'}"
        for r in rows), "rows": rows}

proofs["sym_check"] = json.loads((CD / "sym_check.json").read_text()) if (CD / "sym_check.json").exists() else None
proofs["layer_output_shapes"] = json.loads((MD / "cand_cell2_project_load_model.json").read_text())["layer_output_shapes"]
proofs["layer_params"] = [[l.name, int(sum(int(np.prod(w.shape)) for w in l.trainable_weights))] for l in cand_model.layers]
(CD / "proofs.json").write_text(json.dumps(proofs, indent=1))
for k, v in proofs.items():
    if isinstance(v, dict) and "verdict" in v:
        print(f"{k}: {v['verdict']}")
print(json.dumps(proofs["model"], indent=0)[:600])
