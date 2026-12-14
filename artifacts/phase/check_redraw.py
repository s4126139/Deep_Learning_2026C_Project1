"""Does the redraw keep spectra realistic? (training split only, label-free)

1. Identity redraw: a zero transform through the redraw path should reproduce the stored spectrum.
2. Radial brightness: mean spectrum value per radius for real images, for redrawn images, and for the
   submitted pipeline's own alternative (rotating the stored spectrum by the same angles).
Ratios near 1 mean the augmentation does not dim or sharpen the outer frequencies.
"""

import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import src_lib as S  # noqa: E402
import numpy as np  # noqa: E402
import tensorflow as tf  # noqa: E402

src = S.load_sources()
elig = S.eligible_mask(src, S.DEFAULT_SRC)
idx = np.flatnonzero(elig)[:2048]
sources = src["sources_train"][idx]
x_real = S.H.X_train[idx, :, :, 0]
yy, xx = np.mgrid[0:32, 0:32]
radius = np.rint(np.hypot(yy - 16, xx - 16)).astype(int)


def radial(spec: np.ndarray) -> np.ndarray:
    return np.array([spec[:, radius == r].mean() for r in range(1, 16)])


out = {"n_images": int(len(idx)), "eligible_share_train": float(elig.mean())}
for name, up, resample in (("bilinear32", 1, "fourier"), ("area3", 3, "area"), ("fourier4", 4, "fourier")):
    ident = dict(S.DEFAULT_SRC, upsample=up, resample=resample, rot_deg=0.0, shear=0.0, scale=0.0, aspect=0.0)
    x_id = S.redraw_spectra(sources, np.random.default_rng(0), ident)
    rms_id = np.sqrt(np.mean((x_id - x_real) ** 2, axis=(1, 2)))
    rot_only = dict(S.DEFAULT_SRC, upsample=up, resample=resample, shear=0.0, scale=0.0, aspect=0.0)
    x_rot_src = S.redraw_spectra(sources, np.random.default_rng(1), rot_only)
    aug = dict(S.DEFAULT_SRC, upsample=up, resample=resample)
    x_aug = S.redraw_spectra(sources, np.random.default_rng(1), aug)
    out[name] = {
        "identity_rms_median": float(np.median(rms_id)),
        "radial_ratio_identity_vs_real": [round(float(v), 3) for v in radial(x_id) / radial(x_real)],
        "radial_ratio_rotation_only_vs_real": [round(float(v), 3) for v in radial(x_rot_src) / radial(x_real)],
        "radial_ratio_augmented_vs_real": [round(float(v), 3) for v in radial(x_aug) / radial(x_real)],
    }
# The alternative the classmate measured: rotating the stored spectrum itself (bilinear).
theta = np.deg2rad(np.random.default_rng(1).uniform(-12, 12, len(idx)))
rows = np.zeros((len(idx), 8), np.float32)
c = 16.0  # the DC pixel
for i, t in enumerate(theta):
    inv = np.array([[np.cos(t), np.sin(t)], [-np.sin(t), np.cos(t)]])
    off = np.array([c, c]) - inv @ np.array([c, c])
    rows[i] = [inv[0, 0], inv[0, 1], off[0], inv[1, 0], inv[1, 1], off[1], 0, 0]
x_rot = tf.raw_ops.ImageProjectiveTransformV3(
    images=tf.constant(x_real[..., None]), transforms=tf.constant(rows), output_shape=tf.constant([32, 32]),
    fill_value=tf.constant(0.0), interpolation="BILINEAR", fill_mode="CONSTANT").numpy()[..., 0]
out["spectrum_rotation_radial_ratio_vs_real"] = [round(float(v), 4) for v in radial(x_rot) / radial(x_real)]
(HERE / "check_redraw.json").write_text(json.dumps(out, indent=1))
print(json.dumps(out, indent=1))
