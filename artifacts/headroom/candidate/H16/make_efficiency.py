"""Efficiency record of the H16 candidate in the format of artifacts/step6_efficiency.json.

    uv run python artifacts/headroom/candidate/H16/make_efficiency.py

Built from the interleaved timing sessions in timing_cpu.json and timing_gpu.json (timing_cand.py: the candidate's
Cell 2 predict_fn and the submitted model's, alternating pass by pass, 21 passes, batch 1,024, no XLA; batch 1:
1,000 calls per model after 50 warm-up calls, alternating call by call) and the model record in proofs.json.
"""

import datetime as dt
import json
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
P = json.loads((HERE / "proofs.json").read_text())["model"]
HARDWARE = "NVIDIA GeForce RTX 4070 Laptop GPU | Intel(R) Core(TM) i9-14900HX"


def whole(rec: dict, n: int) -> dict:
    a = np.asarray(rec["passes_ms_per_img"], dtype=np.float64)
    q25, q50, q75 = np.percentile(a, [25, 50, 75])
    assert np.isclose(q50, rec["median_ms_per_img"], rtol=0, atol=1e-15)
    return {
        "n_images": n,
        "n_runs": int(len(a)),
        "median_ms_per_img": float(q50),
        "iqr_ms_per_img": float(q75 - q25),
        "q25_ms_per_img": float(q25),
        "q75_ms_per_img": float(q75),
        "median_total_ms": float(q50 * n),
        "raw_ms_per_img": [float(v) for v in a],
    }


def device_block(t: dict, model: str) -> dict:
    m = t["models"][model]
    return {
        "device": t["device"].lower(),
        "load_path": m["cell2_stdout"].rsplit("loaded via: ", 1)[1],
        "batch_size": t["batch_size"],
        "jit_compile": t["xla"],
        "first_call_n_images": 4502,
        "first_call_total_ms": m["first_call_ms_4502"],
        "first_call_ms_per_img": m["first_call_ms_4502"] / 4502,
        "whole_first_4502": whole(m["whole_first_4502"], 4502),
        "whole_fitted_25498": whole(m["whole_fitted_25498"], 25498),
        "b1_n_calls": 1000,
        "b1_warmup_calls": 50,
        "b1_p50_ms": m["batch1_p50_ms"],
        "b1_p90_ms": m["batch1_p90_ms"],
        "tf_version": t["versions"]["tensorflow"],
        "keras_version": t["versions"]["keras"],
        "numpy_version": t["versions"]["numpy"],
        "loadavg_1_5_15m_start": t["loadavg_before"],
        "loadavg_1_5_15m_end": t["loadavg_after"],
    }


T = {d: json.loads((HERE / f"timing_{d}.json").read_text()) for d in ("cpu", "gpu")}
out = {
    "provisional": False,
    "measured_date": dt.datetime.fromtimestamp((HERE / "timing_cpu.json").stat().st_mtime).date().isoformat(),
    "measured_harness": "Candidate reduced notebook Cell 2 predict_fn (TF-ops layers, load_model, batch 1,024, no XLA), "
    "interleaved pass by pass with the submitted model's Cell 2 (main) in one session per device, 21 passes; batch 1: "
    "1,000 calls per model after 50 warm-up calls, alternating call by call. CPU session with the GPU hidden "
    "(CUDA_VISIBLE_DEVICES=-1); the end-of-session load average includes the session's own threads.",
    "model_path": P["path"],
    "model_sha256": P["sha256"],
    "file_size_bytes": P["bytes"],
    "file_size_kb": P["bytes"] / 1024,
    "trainable_params": P["trainable_params"],
    "non_trainable_params": P["total_params"] - P["trainable_params"],
    "total_params": P["total_params"],
    "flops_per_image_cell2_tfops": P["flops_per_image"],
    "flops_method": "TF graph profiler (project1_utils.compute_flops) on the model as Cell 2 loads it, whose SpectralInverse2D "
    "is the notebook's TensorFlow-ops layer; batch 1; comparable with step 6's flops_per_image_cell2_tfops (33,753,848)",
    "hardware": HARDWARE,
    "tf_version": T["cpu"]["versions"]["tensorflow"],
    "keras_version": T["cpu"]["versions"]["keras"],
    "cpu": device_block(T["cpu"], "candidate"),
    "gpu": device_block(T["gpu"], "candidate"),
    "submitted_same_session": {"cpu": device_block(T["cpu"], "submitted"), "gpu": device_block(T["gpu"], "submitted")},
}
out["ratios_candidate_over_submitted"] = {
    d: {
        "whole_first_4502": out[d]["whole_first_4502"]["median_ms_per_img"] / out["submitted_same_session"][d]["whole_first_4502"]["median_ms_per_img"],
        "whole_fitted_25498": out[d]["whole_fitted_25498"]["median_ms_per_img"] / out["submitted_same_session"][d]["whole_fitted_25498"]["median_ms_per_img"],
        "b1_p50": out[d]["b1_p50_ms"] / out["submitted_same_session"][d]["b1_p50_ms"],
        "b1_p90": out[d]["b1_p90_ms"] / out["submitted_same_session"][d]["b1_p90_ms"],
        "first_call": out[d]["first_call_total_ms"] / out["submitted_same_session"][d]["first_call_total_ms"],
    }
    for d in ("cpu", "gpu")
}
(HERE / "efficiency.json").write_text(json.dumps(out, indent=1))
for d in ("cpu", "gpu"):
    b = out[d]
    print(f"{d}: 4,502 {b['whole_first_4502']['median_ms_per_img']:.4f} [{b['whole_first_4502']['iqr_ms_per_img']:.4f}] | 25,498 "
          f"{b['whole_fitted_25498']['median_ms_per_img']:.4f} [{b['whole_fitted_25498']['iqr_ms_per_img']:.4f}] ms/img | first {b['first_call_total_ms']:.0f} ms | "
          f"b1 {b['b1_p50_ms']:.3f}/{b['b1_p90_ms']:.3f} ms | ratios {json.dumps({k: round(v, 3) for k, v in out['ratios_candidate_over_submitted'][d].items()})}")
