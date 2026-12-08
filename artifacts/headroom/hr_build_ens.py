"""Package the ten headroom pool teachers (width 34, seeds 10-19) into one averaging .keras model, for CPU timing
of the "ten-teacher ensemble" reference row. CPU only; no data is used.

    CUDA_VISIBLE_DEVICES=-1 uv run python artifacts/headroom/hr_build_ens.py
"""

import os
import sys
from pathlib import Path

os.environ["CUDA_VISIBLE_DEVICES"] = "-1"
import keras

sys.path.insert(0, str(Path(__file__).resolve().parent))
import hr_lib as H  # noqa: E402  (registers the headroom layers)

members = [keras.models.load_model(H.MODELS_DIR / f"headroom_hr_teacher_pool_s{s}.keras", compile=False) for s in range(10, 20)]
for i, m in enumerate(members):
    m.name = f"teacher_{i}"
inp = keras.Input(shape=(32, 32, 1), name="spectrum")
out = keras.layers.Average(name="mean_probs")([m(inp) for m in members])
ens = keras.Model(inp, out, name="ensemble10_w34")
path = H.MODELS_DIR / "headroom_ens10_w34.keras"
ens.save(path)
print(path, ens.count_params())
