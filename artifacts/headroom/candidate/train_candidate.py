"""Train a candidate pipeline exactly as Cell 1 would, on the TRAINING split only (rehearsal numbers).

    env -u LD_LIBRARY_PATH uv run --env-file .env python artifacts/headroom/candidate/train_candidate.py <option dir> [seeds]
<option dir>/config.json holds {"teacher": {...overrides} or null, "n_teachers": 10, "student": {...overrides}}.
With "teacher": null the ten saved rehearsal teachers' training-split probabilities are reused; that is
what retraining them gives (the code path reproduces the rehearsal bit for bit: hr_base_s0), and
"teacher": {} retrains them with the rehearsal recipe (width 34, 60 of 100 epochs, seeds 0-9, about 19 GPU
minutes) to show it. Otherwise ten teachers with the given overrides are trained first; their mean
training-split probabilities become the student's soft targets. No validation image is used for fitting;
the test split is never touched. Results are logged to artifacts/headroom_runs.csv under stage
"cand_<option>".
"""

import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
import hr_lib as H  # noqa: E402


def main(opt_dir: str, seeds: list[int]) -> None:
    od = Path(opt_dir)
    cfg = json.loads((od / "config.json").read_text())
    name = od.name
    student = dict(cfg["student"])
    if cfg.get("teacher") is not None:
        n_t = int(cfg.get("n_teachers", 10))
        ids = []
        for s in range(n_t):
            rid = f"cand_{name}_teacher_s{s}"
            ov = {"role": "teacher", "width": 34, "epochs": 60, "sched_epochs": 100, **cfg["teacher"]}
            H.run_and_log(rid, f"cand_{name}", f"cand_{name}_teacher", s, ov, hypothesis="candidate teacher", notes="candidate")
            ids.append(rid)
        H.build_pool(f"cand_{name}", ids)
        student["teacher"] = f"cand_{name}"
    for s in seeds:
        H.run_and_log(f"cand_{name}_student_s{s}", f"cand_{name}", f"cand_{name}", s, student,
                      hypothesis="candidate student (Cell 1 pipeline on the training split)", notes="candidate")


if __name__ == "__main__":
    main(sys.argv[1], [int(s) for s in (sys.argv[2] if len(sys.argv) > 2 else "0,1,2,3,4").split(",")])
