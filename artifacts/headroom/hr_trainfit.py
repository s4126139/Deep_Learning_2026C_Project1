"""How well the base student (hr_base_s0, identical to the rehearsal student seed 0) fits its own training images,
by band and by class, against the validation split; and the ten rehearsal teachers' mean on the training split.
CPU only. Writes artifacts/headroom/trainfit.json.

    CUDA_VISIBLE_DEVICES=-1 uv run python artifacts/headroom/hr_trainfit.py
"""

import json
import os
import sys
from pathlib import Path

os.environ["CUDA_VISIBLE_DEVICES"] = "-1"
import numpy as np
import keras

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import hr_lib as H  # noqa: E402

model = keras.models.load_model(H.MODELS_DIR / "headroom_hr_base_s0.keras", compile=False)
out = {}
teacher_train = np.load(H.MODELS_DIR / "step5_5g_reh_teacher_e60_probs.npz")["probs_train"]
for name, probs, y, bm in (
    ("student_train", H.predict_probs(model, H.X_train), H.y_train, H.BM_TRAIN),
    ("student_val", H.predict_probs(model, H.X_val), H.y_val, H.BM_VAL),
    ("teacher10_train", teacher_train, H.y_train, H.BM_TRAIN),
):
    c = probs.argmax(1) == y
    out[name] = {
        "all": float(c.mean()),
        **{b: float(c[m].mean()) for b, m in bm.items()},
        "clean_recall": {str(H.CLASS_NAMES[k]): float(c[bm["clean"] & (y == k)].mean()) for k in range(9)},
    }
(HERE / "trainfit.json").write_text(json.dumps(out, indent=1))
for k, v in out.items():
    print(k, {kk: (round(100 * vv, 2) if isinstance(vv, float) else {a: round(100 * b, 1) for a, b in vv.items()}) for kk, vv in v.items()})
