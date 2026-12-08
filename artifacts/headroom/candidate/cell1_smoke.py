"""Cell 1 smoke run: the notebook's Cell 1 with one teacher and one student, one epoch each, on the first
256 fitted images (string edits only; every other line runs as written). CPU. Run from the repository root.

    python cell1_smoke.py <notebook> <out.json>
"""

import io
import json
import os
import sys
import time
from contextlib import redirect_stdout
from pathlib import Path

os.environ["CUDA_VISIBLE_DEVICES"] = "-1"
nb_path, out_path = Path(sys.argv[1]), Path(sys.argv[2])
src = "".join([c for c in json.loads(nb_path.read_text())["cells"] if c["cell_type"] == "code"][0]["source"])


def edit(s, old, new):
    assert s.count(old) == 1, old
    return s.replace(old, new)


src = edit(src, "y_fit = _y_all[fit_idx]\n", "y_fit = _y_all[fit_idx]\nX_fit = X_fit[:256]\ny_fit = y_fit[:256]\n")
src = edit(src, "for _t_seed in range(10):", "for _t_seed in range(1):")
src = edit(src, "_teacher_probs_fit = (_teacher_prob_sum / 10.0)", "_teacher_probs_fit = (_teacher_prob_sum / 1.0)")
src = edit(src, "        stop_epoch=60,\n        schedule_epochs=100,", "        stop_epoch=1,\n        schedule_epochs=1,")
src = edit(src, "    stop_epoch=100,\n    schedule_epochs=100,", "    stop_epoch=1,\n    schedule_epochs=1,")
import linecache  # noqa: E402

CELL_FILE = f"<{nb_path.name}:Cell1-smoke>"
linecache.cache[CELL_FILE] = (len(src), None, src.splitlines(keepends=True), CELL_FILE)
buf = io.StringIO()
ns: dict = {"__name__": "__main__"}
t0 = time.perf_counter()
rc = 0
err = ""
try:
    with redirect_stdout(buf):
        exec(compile(src, CELL_FILE, "exec"), ns)
        letters = ns["predict_fn"](ns["X_fit"][:16, ..., 0])
        assert letters.shape == (16,)
except Exception as exc:  # recorded, not hidden
    rc = 1
    err = f"{type(exc).__name__}: {exc}"
rec = {"notebook": str(nb_path), "passed": rc == 0, "error": err, "wall_s": time.perf_counter() - t0, "stdout": buf.getvalue().strip()}
if rc == 0:
    m = ns["model"]
    rec["model_input_to_first_conv"] = [[l.name, list(l.output.shape)] for l in m.layers[:5]]
    rec["trainable_params"] = int(sum(int(__import__("numpy").prod(w.shape)) for w in m.trainable_weights))
out_path.write_text(json.dumps(rec, indent=1))
print(json.dumps({k: rec[k] for k in ("passed", "error", "wall_s")}), rec["stdout"].splitlines()[-1] if rec["stdout"] else "")
