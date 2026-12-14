"""Source-domain augmentation on top of the headroom harness (validation only; the test split is not loaded).

A training image whose recovered source fits well is, with probability p per epoch, replaced by the
spectrum of a randomly transformed copy of its source (rotation, shear, scale, aspect), computed with the
dataset's forward model (pr_lib.spectrum). The spectrum stays exact, which rotating the spectrum itself
cannot do. Everything else is the submitted recipe: the same shuffling and mixup streams (the source
augmentation draws from its own seeded stream, so seed pairing with the base runs holds), the same shot
noise and frequency mask, AdamW, warm-up cosine, EMA, and fixed epochs.

Runs log to artifacts/phase/phase_runs.csv and artifacts/phase/runs/<run_id>.npz; models go to
models/phase/<run_id>.keras.
"""

from __future__ import annotations

import csv
import datetime as dt
import json
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "headroom"))
sys.path.insert(0, str(HERE))

import hr_lib as H  # noqa: E402  (loads train and validation only)
import keras  # noqa: E402
import numpy as np  # noqa: E402
import pr_lib as pr  # noqa: E402
import tensorflow as tf  # noqa: E402

ROOT = H.ROOT
RUNS_DIR = HERE / "runs"
CSV_PATH = HERE / "phase_runs.csv"
PHASE_MODELS = ROOT / "models" / "phase"
SOURCES_PATH = PHASE_MODELS / "sources_trainval.npz"

DEFAULT_SRC = {
    "p": 1.0,            # probability that an eligible image is redrawn in an epoch
    "rot_deg": 12.0,     # rotation range, degrees
    "shear": 0.2,        # shear range
    "scale": 0.08,       # isotropic scale range (fraction)
    "aspect": 0.08,      # aspect-ratio range (fraction)
    "upsample": 4,       # redraw on a 4x finer grid
    "resample": "fourier",  # band-limited up- and down-sampling ("area": bicubic up, area-average down)
    "max_rms": 0.02,     # only sources whose round trip fits within this RMS are eligible
    "bands": "clean",    # "clean": clean band only; "below_tau": clean and transition bands
}


def load_sources() -> dict[str, np.ndarray]:
    """Recovered, centred sources aligned with the training and validation index arrays."""
    with np.load(SOURCES_PATH) as d:
        out = {k: d[k] for k in d.files}
    train_idx, val_idx, _, _ = H.p1.load_split()
    assert np.array_equal(out["train_idx"], train_idx) and np.array_equal(out["val_idx"], val_idx)
    return out


def _affine_inverse(rng: np.random.Generator, n: int, cfg: dict, centre: float) -> np.ndarray:
    """Per-image (n, 8) projective-transform rows that map output pixels to input pixels."""
    theta = np.deg2rad(rng.uniform(-cfg["rot_deg"], cfg["rot_deg"], n))
    shear = rng.uniform(-cfg["shear"], cfg["shear"], n)
    scale = 1.0 + rng.uniform(-cfg["scale"], cfg["scale"], n)
    aspect = 1.0 + rng.uniform(-cfg["aspect"], cfg["aspect"], n)
    rows = np.zeros((n, 8), np.float32)
    for i in range(n):
        rot = np.array([[np.cos(theta[i]), -np.sin(theta[i])], [np.sin(theta[i]), np.cos(theta[i])]])
        shr = np.array([[1.0, shear[i]], [0.0, 1.0]])
        scl = np.diag([scale[i] * aspect[i], scale[i] / aspect[i]])
        fwd = rot @ shr @ scl                      # source (x, y) -> output (x, y), about the centre
        inv = np.linalg.inv(fwd)
        c = np.array([centre, centre])
        off = c - inv @ c
        rows[i] = [inv[0, 0], inv[0, 1], off[0], inv[1, 0], inv[1, 1], off[1], 0.0, 0.0]
    return rows


def _fourier_up(img: np.ndarray, size: int) -> np.ndarray:
    """Band-limited upsampling of (n, h, h) real images to (n, size, size); the Nyquist bins are split in half
    between +h/2 and -h/2 so the result stays real and _fourier_down inverts it exactly."""
    n, h, _ = img.shape
    half = h // 2
    k = (np.fft.fftfreq(h, 1.0 / h).astype(int)) % size
    spec = np.fft.fft2(img.astype(np.float64))
    fine = np.zeros((n, size, size), np.complex128)
    fine[:, k[:, None], k[None, :]] = spec
    neg = size - half
    fine[:, half, :] = 0.5 * fine[:, neg, :]
    fine[:, neg, :] *= 0.5
    fine[:, :, half] = 0.5 * fine[:, :, neg]
    fine[:, :, neg] *= 0.5
    return (np.real(np.fft.ifft2(fine)) * (size * size) / (h * h)).astype(np.float32)


def _fourier_down(img: np.ndarray, h: int) -> np.ndarray:
    """Ideal low-pass resampling of (n, size, size) images to (n, h, h); the +h/2 bins fold into -h/2."""
    n, size, _ = img.shape
    half = h // 2
    k = (np.fft.fftfreq(h, 1.0 / h).astype(int)) % size
    spec = np.fft.fft2(img.astype(np.float64))
    coarse = spec[:, k[:, None], k[None, :]].copy()
    nyq = half  # position of frequency -h/2 in the coarse array
    coarse[:, nyq, :] += spec[:, half, k]
    coarse[:, :, nyq] += spec[:, k, half]
    coarse[:, nyq, nyq] += spec[:, half, half]
    return (np.real(np.fft.ifft2(coarse)) * (h * h) / (size * size)).astype(np.float32)

def _tf_fourier_up(img: tf.Tensor, size: int) -> tf.Tensor:
    """TensorFlow version of _fourier_up (complex64 on the GPU)."""
    h = int(img.shape[1])
    pad = (size - h) // 2
    c = tf.signal.fftshift(tf.signal.fft2d(tf.cast(img, tf.complex64)), axes=(1, 2))
    c = tf.pad(c, [[0, 0], [pad, pad], [pad, pad]])
    # Split the -h/2 row and column (index pad) between -h/2 and +h/2 (index pad + h).
    r = 0.5 * c[:, pad : pad + 1, :]
    c = tf.concat([c[:, :pad], r, c[:, pad + 1 : pad + h], r, c[:, pad + h + 1 :]], axis=1)
    q = 0.5 * c[:, :, pad : pad + 1]
    c = tf.concat([c[:, :, :pad], q, c[:, :, pad + 1 : pad + h], q, c[:, :, pad + h + 1 :]], axis=2)
    out = tf.math.real(tf.signal.ifft2d(tf.signal.ifftshift(c, axes=(1, 2))))
    return out * float(size * size) / float(h * h)


def _tf_fourier_down(img: tf.Tensor, h: int) -> tf.Tensor:
    """TensorFlow version of _fourier_down (complex64 on the GPU)."""
    size = int(img.shape[1])
    off = (size - h) // 2
    c = tf.signal.fftshift(tf.signal.fft2d(tf.cast(img, tf.complex64)), axes=(1, 2))
    # Fold the +h/2 row and column (index off + h) into -h/2 (index off), then crop.
    c = tf.concat([c[:, :off], c[:, off : off + 1] + c[:, off + h : off + h + 1], c[:, off + 1 :]], axis=1)
    c = tf.concat([c[:, :, :off], c[:, :, off : off + 1] + c[:, :, off + h : off + h + 1], c[:, :, off + 1 :]], axis=2)
    c = c[:, off : off + h, off : off + h]
    out = tf.math.real(tf.signal.ifft2d(tf.signal.ifftshift(c, axes=(1, 2))))
    return out * float(h * h) / float(size * size)



@tf.function(input_signature=[tf.TensorSpec((None, 32, 32), tf.float32), tf.TensorSpec((None, 8), tf.float32)])
def _redraw_fourier4(sources, rows):
    """The default redraw (4x band-limited grid, bilinear transform, no clip) as one compiled graph."""
    img = _tf_fourier_up(sources, 128)
    img = tf.raw_ops.ImageProjectiveTransformV3(
        images=img[..., None], transforms=rows, output_shape=tf.constant([128, 128]),
        fill_value=tf.constant(0.0), interpolation="BILINEAR", fill_mode="CONSTANT")[..., 0]
    return pr.spectrum(_tf_fourier_down(img, 32))


def redraw_spectra(sources: np.ndarray, rng: np.random.Generator, cfg: dict) -> np.ndarray:
    """Spectra (n, 32, 32) of randomly transformed copies of centred sources (n, 32, 32).

    upsample > 1 with resample "fourier": band-limited upsampling, the bilinear transform at the fine
    grid, then an ideal low-pass back to 32 x 32 (keeps the outer frequencies, which bilinear resampling
    at 32 x 32 dims). resample "area": bicubic upsampling and area averaging.
    """
    up = int(cfg["upsample"])
    size = 32 * up
    fourier = cfg.get("resample", "fourier") == "fourier"
    rows = _affine_inverse(rng, len(sources), cfg, centre=(size - 1) / 2.0)
    if up == 4 and fourier and not cfg.get("clip", False):
        return _redraw_fourier4(tf.constant(sources, tf.float32), tf.constant(rows)).numpy()
    if up > 1 and fourier:
        img = _tf_fourier_up(tf.constant(sources, tf.float32), size)
    elif up > 1:
        img = tf.image.resize(tf.constant(sources[..., None], tf.float32), (size, size), method="bicubic")[..., 0]
    else:
        img = tf.constant(sources, tf.float32)
    img = tf.raw_ops.ImageProjectiveTransformV3(
        images=img[..., None], transforms=tf.constant(rows), output_shape=tf.constant([size, size]),
        fill_value=tf.constant(0.0), interpolation="BILINEAR", fill_mode="CONSTANT")[..., 0]
    if up > 1 and fourier:
        img = _tf_fourier_down(img, 32)
    elif up > 1:
        img = tf.nn.avg_pool2d(img[..., None], ksize=up, strides=up, padding="VALID")[..., 0]
    if cfg.get("clip", False):
        # Off by default: band-limited resampling rings slightly below zero (about 3% of the mass), and
        # clipping it dims the outer frequencies (radial ratio 0.91 at radius 15 instead of 0.97).
        img = tf.maximum(img, 0.0)
    return pr.spectrum(img).numpy().astype(np.float32)


class SourceAugDataset(H.MixupBatchDataset):
    """The rehearsal's shuffling and mixup, with eligible images redrawn from their sources first."""

    def __init__(self, x, y_target, batch_size, mixup_alpha, seed, sources, eligible, src_cfg):
        super().__init__(x, y_target, batch_size=batch_size, mixup_alpha=mixup_alpha, seed=seed)
        self.sources = sources.astype(np.float32)
        self.eligible = eligible.astype(bool)
        self.src_cfg = src_cfg

    def __getitem__(self, batch_idx):
        sl = self._order[batch_idx * self.bs : (batch_idx + 1) * self.bs]
        xb = self.x[sl].copy()
        yb = self.y[sl].copy()
        m = len(sl)
        # Own stream for the source augmentation, so the mixup and shuffling streams match the base runs.
        rng_src = np.random.default_rng([self.seed, self.epoch, batch_idx, 424242])
        pick = self.eligible[sl] & (rng_src.random(m) < float(self.src_cfg["p"]))
        if pick.any():
            xb[pick, :, :, 0] = redraw_spectra(self.sources[sl[pick]], rng_src, self.src_cfg)
        if m > 1 and self.alpha > 0:
            rng = np.random.default_rng(self.seed * 100003 + self.epoch * 1009 + batch_idx)
            perm = rng.permutation(m)
            lam = rng.beta(self.alpha, self.alpha, size=(m, 1)).astype(np.float32)
            xb = lam[:, :, None, None] * xb + (1.0 - lam[:, :, None, None]) * xb[perm]
            yb = lam * yb + (1.0 - lam) * yb[perm]
        return xb, yb


def eligible_mask(src: dict, src_cfg: dict) -> np.ndarray:
    """Training images whose sources may be redrawn."""
    ok = src["rms_train"] <= float(src_cfg["max_rms"])
    if src_cfg["bands"] == "clean":
        return ok & H.BM_TRAIN["clean"]
    if src_cfg["bands"] == "below_tau":
        return ok & (H.LR_TRAIN <= float(H.THRESHOLDS["tau"]))
    raise ValueError(src_cfg["bands"])


def train_one(cfg: dict, seed: int, src_cfg: dict | None, src: dict | None) -> dict:
    """The headroom harness's unwrapped training routine with an optional source-augmenting dataset."""
    ref = H.reference_maps(cfg)
    y_target = H.make_targets(cfg)
    keras.backend.clear_session()
    keras.utils.set_random_seed(seed)
    mdl = H.build_model(cfg, ref, seed=seed, include_aug=True)
    if src_cfg is None:
        ds = H.MixupBatchDataset(H.X_train, y_target, batch_size=cfg["bs"], mixup_alpha=cfg["mixup"], seed=seed)
    else:
        ds = SourceAugDataset(H.X_train, y_target, cfg["bs"], cfg["mixup"], seed,
                              src["sources_train"], eligible_mask(src, src_cfg), src_cfg)
    _ = mdl(tf.zeros((2, 32, 32, 1), dtype=tf.float32), training=True)
    _ = mdl(tf.zeros((2, 32, 32, 1), dtype=tf.float32), training=False)
    sched_ep = int(cfg["sched_epochs"] or cfg["epochs"])
    spe = len(ds)
    lr_sched = H.WarmupCosineSchedule(cfg["lr"], max(5, sched_ep // 20) * spe, sched_ep * spe, alpha=0.005)
    opt = keras.optimizers.AdamW(learning_rate=lr_sched, weight_decay=cfg["wd"])
    opt.exclude_from_weight_decay(var_names=["bias"])
    mdl.compile(optimizer=opt, loss=H.clipped_cross_entropy, metrics=[keras.metrics.CategoricalAccuracy(name="accuracy")])
    ema_cb = H.EMACallback(cfg["ema"], x_eval=H.X_val, y_eval=H.y_val)
    t0 = time.perf_counter()
    hist = mdl.fit(ds, epochs=int(cfg["epochs"]), callbacks=[ema_cb], verbose=0)
    train_time_s = float(time.perf_counter() - t0)
    clean = H.strip_augmentations(cfg, mdl, ref, check_batch=H.X_train[:256])
    history = {k: np.asarray(v, dtype=np.float64) for k, v in hist.history.items()}
    history["val_accuracy"] = np.asarray(ema_cb.val_acc, dtype=np.float64)
    history["val_loss"] = np.asarray(ema_cb.val_loss, dtype=np.float64)
    return {"model": clean, "train_time_s": train_time_s, "history": history}


CSV_COLUMNS = ["timestamp", "run_id", "variant", "role", "seed", "val_acc", "val_correct", "val_total",
               "band_clean_acc", "band_trans_acc", "band_streak_acc", "val_acc_gpu", "val_loss",
               "train_acc_last", "trainable_params", "flops_per_image", "train_time_s", "wall_s",
               "cfg_json", "src_json", "hypothesis", "hardware", "tf_version"]


def run_and_log(run_id: str, variant: str, seed: int, overrides: dict, src_overrides: dict | None,
                hypothesis: str, src: dict | None) -> dict:
    """Train, score on validation (CPU float32 is the measure of record, as in the headroom runs), log."""
    npz_path = RUNS_DIR / f"{run_id}.npz"
    if npz_path.exists():
        print(f"[skip] {run_id}", flush=True)
        return {}
    cfg = H.full_cfg(overrides)
    src_cfg = None if src_overrides is None else {**DEFAULT_SRC, **src_overrides}
    wall0 = time.perf_counter()
    res = train_one(cfg, seed, src_cfg, src)
    model = res["model"]
    probs_cpu = H.predict_probs(model, H.X_val, 1024, device="/CPU:0")
    probs_gpu = H.predict_probs(model, H.X_val, 1024)
    preds = probs_cpu.argmax(1).astype(np.uint8)
    correct = int(np.sum(preds == H.y_val))
    p_true = np.clip(probs_cpu[np.arange(len(H.y_val)), H.y_val].astype(np.float64), 1e-7, 1.0)
    PHASE_MODELS.mkdir(parents=True, exist_ok=True)
    model.save(PHASE_MODELS / f"{run_id}.keras")
    extra = {}
    if cfg["role"] == "teacher":
        extra["train_probs"] = H.predict_probs(model, H.X_train, 1024).astype(np.float32)
    RUNS_DIR.mkdir(parents=True, exist_ok=True)
    np.savez_compressed(npz_path, val_preds=preds, val_probs_cpu=probs_cpu.astype(np.float32),
                        **{f"history_{k}": v for k, v in res["history"].items()}, **extra)
    bc = H.band_counts(preds)
    row = {
        "timestamp": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
        "run_id": run_id, "variant": variant, "role": cfg["role"], "seed": seed,
        "val_acc": correct / len(H.y_val), "val_correct": correct, "val_total": len(H.y_val),
        "band_clean_acc": bc["band_clean_acc"], "band_trans_acc": bc["band_trans_acc"],
        "band_streak_acc": bc["band_streak_acc"],
        "val_acc_gpu": float(np.mean(probs_gpu.argmax(1) == H.y_val)),
        "val_loss": float(-np.mean(np.log(p_true))),
        "train_acc_last": float(res["history"]["accuracy"][-1]),
        "trainable_params": H.p1.count_model_params(model)["trainable_params"],
        "flops_per_image": H.p1.compute_flops(model),
        "train_time_s": res["train_time_s"], "wall_s": float(time.perf_counter() - wall0),
        "cfg_json": json.dumps({k: v for k, v in cfg.items() if v != H.DEFAULT_CFG[k]}, sort_keys=True),
        "src_json": json.dumps(src_cfg, sort_keys=True) if src_cfg else "",
        "hypothesis": hypothesis, "hardware": H.hardware_string(), "tf_version": tf.__version__,
    }
    new = not CSV_PATH.exists()
    with open(CSV_PATH, "a", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=CSV_COLUMNS)
        if new:
            w.writeheader()
        w.writerow(row)
    print(f"[{run_id}] s{seed} val {100 * row['val_acc']:.2f}% clean {100 * bc['band_clean_acc']:.2f} "
          f"trans {100 * bc['band_trans_acc']:.2f} streak {100 * bc['band_streak_acc']:.2f} "
          f"| train {res['train_time_s'] / 60:.2f} min", flush=True)
    keras.backend.clear_session()
    return row


def build_pool(name: str, run_ids: list[str]) -> Path:
    """Average the saved teachers' training and validation probabilities into a pool file."""
    acc = np.zeros((len(H.X_train), 9), np.float64)
    vacc = np.zeros((len(H.X_val), 9), np.float64)
    for rid in run_ids:
        with np.load(RUNS_DIR / f"{rid}.npz") as d:
            acc += d["train_probs"].astype(np.float64)
            vacc += d["val_probs_cpu"].astype(np.float64)
    path = PHASE_MODELS / f"pool_{name}_probs.npz"
    np.savez_compressed(path, probs_train=(acc / len(run_ids)).astype(np.float32),
                        probs_val_cpu=(vacc / len(run_ids)).astype(np.float32))
    return path


def install_pool_lookup() -> None:
    """Let cfg["teacher"] name phase pools as "phase:<name>"; "+" joins pools with equal weight."""
    original = H.teacher_probs

    def one(name: str) -> np.ndarray:
        if name.startswith("phase:"):
            with np.load(PHASE_MODELS / f"pool_{name[6:]}_probs.npz") as d:
                return d["probs_train"].astype(np.float64)
        return original(name).astype(np.float64)

    def teacher_probs(spec: str) -> np.ndarray:
        parts = spec.split("+")
        return (sum(one(p) for p in parts) / len(parts)).astype(np.float32)

    H.teacher_probs = teacher_probs


install_pool_lookup()
