"""One read of the test split for one retrained pipeline (post-submission exploration).

Usage: eval_test_once.py <tag> --kind student|ensemble

Refuses to run unless artifacts/phase/test_expectations.json holds an expectation for <tag> (written before
the read), and refuses to overwrite artifacts/phase/test_result_<tag>.json. CPU float32, batch 1,024, as the
submitted model's test evaluation. Compared with the submitted model's saved test predictions
(artifacts/runs/step8_test_preds.npz) by an exact McNemar test.

--kind student:  models/phase/final_<tag>_student.keras on the spectra (the submitted model's interface).
--kind ensemble: equal-weight mean of the ten spectrum teachers and the source classifiers of <tag>; the
                 source classifiers read the recovered test sources (models/phase/sources_test.npz, made by
                 retrieve_all.py test, label-free).
"""

import argparse
import json
import os
import sys
from datetime import datetime, timezone
from pathlib import Path

os.environ["CUDA_VISIBLE_DEVICES"] = ""
HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(ROOT / "notebooks"))
sys.path.insert(0, str(ROOT / "artifacts" / "headroom"))

ap = argparse.ArgumentParser()
ap.add_argument("tag")
ap.add_argument("--kind", choices=["student", "ensemble"], required=True)
args = ap.parse_args()

out_path = HERE / f"test_result_{args.tag}.json"
if out_path.exists():
    sys.exit(f"Refusing: {out_path.name} exists; each pipeline reads the test split once.")
expect = json.loads((HERE / "test_expectations.json").read_text())
if args.tag not in expect:
    sys.exit(f"Refusing: no expectation recorded for {args.tag} in test_expectations.json.")

import hr_oldlayers  # noqa: E402,F401  (registers the Cell 1 layer classes)
import keras  # noqa: E402
import numpy as np  # noqa: E402
import project1_utils as p1  # noqa: E402
import tensorflow as tf  # noqa: E402

sys.path.insert(0, str(HERE))
X_all, labels = p1.load_dataset()
_, _, test_idx, thr = p1.load_split()
x_test = X_all[test_idx][..., None].astype(np.float32)
y_test = p1.label_indices(labels[test_idx])
del X_all, labels


def probs_of(model, x):
    @tf.function(input_signature=[tf.TensorSpec((None, *model.input_shape[1:]), tf.float32)], jit_compile=False)
    def fwd(b):
        return model(b, training=False)

    return np.concatenate([fwd(x[i : i + 1024]).numpy() for i in range(0, len(x), 1024)])


models_dir = ROOT / "models" / "phase"
if args.kind == "student":
    files = [models_dir / f"final_{args.tag}_student.keras"]
    probs = probs_of(keras.models.load_model(files[0], compile=False), x_test)
else:
    teacher_files = sorted(models_dir.glob(f"final_{args.tag}_teacher_s*.keras"))
    source_files = sorted(models_dir.glob(f"final_{args.tag}_source_s*.keras"))
    assert len(teacher_files) == 10 and source_files, (len(teacher_files), len(source_files))
    files = teacher_files + source_files
    p_spec = np.mean([probs_of(keras.models.load_model(f, compile=False), x_test) for f in teacher_files], axis=0)
    with np.load(models_dir / "sources_test.npz") as d:
        assert np.array_equal(d["test_idx"], test_idx)
        s_test = d["sources_test"]
    import srccnn_norm  # noqa: E402  (normalise and the 180-degree average, without the training harness)

    xs = srccnn_norm.normalise(s_test)
    p_src = []
    for f in source_files:
        m = keras.models.load_model(f, compile=False)
        p_src.append(0.5 * (probs_of(m, xs) + probs_of(m, np.ascontiguousarray(xs[:, ::-1, ::-1]))))
    probs = 0.5 * p_spec + 0.5 * np.mean(p_src, axis=0)
    # Diagnostics only (no choice is made on them): the two halves of the ensemble on their own.
    components = {"spectrum_teachers_10": p_spec, "source_classifiers": np.mean(p_src, axis=0)}

if args.kind == "student":
    components = {}
preds = probs.argmax(1)
correct = int(np.sum(preds == y_test))
lo, hi = p1.wilson_ci(correct, len(y_test))[1:]
with np.load(ROOT / "artifacts" / "runs" / "step8_test_preds.npz") as d:
    assert np.array_equal(d["test_idx"], test_idx)
    sub_preds = d["test_preds"].astype(int)
mc = p1.exact_mcnemar(y_test, sub_preds, preds)
bands = p1.band_masks(p1.compute_line_ratio(x_test[..., 0]), thr)
result = {
    "tag": args.tag, "kind": args.kind, "timestamp_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    "device": "CPU float32, batch 1,024", "model_files": [f.name for f in files],
    "n_test": int(len(y_test)), "test_correct": correct, "test_acc_pct": 100.0 * correct / len(y_test),
    "wilson_95_pct": [100.0 * lo, 100.0 * hi],
    "band_acc_pct": {k: 100.0 * float(np.mean(preds[m] == y_test[m])) for k, m in bands.items()},
    "submitted_test_correct": int(np.sum(sub_preds == y_test)),
    "mcnemar_vs_submitted": mc,
    "expectation": expect[args.tag],
    "component_acc_pct_diagnostic": {k: 100.0 * float(np.mean(v.argmax(1) == y_test)) for k, v in components.items()},
}
e = expect[args.tag]
result["inside_expected_interval"] = bool(e["low_pct"] <= result["test_acc_pct"] <= e["high_pct"])
out_path.write_text(json.dumps(result, indent=1, default=float))
print(json.dumps(result, indent=1, default=float))
