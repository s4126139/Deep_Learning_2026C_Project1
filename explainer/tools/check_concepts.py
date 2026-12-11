"""Verify every worked example and widget formula in the Concepts Library.

Recomputes every numerical claim across the 33 concept pages (23 batch-1, 10 batch-2
neural-network pages) using NumPy, SciPy, scikit-learn, hashlib, and artifacts/split.json,
mirrors the batch-2 widget formulas (same mulberry32 streams as explainer/site.js), and runs
the Section 9 Python block of every batch-2 page, comparing its stdout line by line with the
trailing comment lines. Exits non-zero on any mismatch.

Run from the repository root:
    uv run python explainer/tools/check_concepts.py
"""

from __future__ import annotations

import hashlib
import json
import math
import os
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
from numpy.polynomial import legendre
from scipy.stats import binomtest, chi2, chisquare, norm
from sklearn.metrics import accuracy_score, f1_score

ROOT = Path(__file__).resolve().parents[2]
SPLIT_JSON = ROOT / "artifacts" / "split.json"
CONCEPTS = ROOT / "explainer" / "src" / "concepts"
NN_SLUGS = [
    "dense-layers-activations", "softmax-cross-entropy", "gradient-descent-backprop", "adam-optimisers",
    "normalisation-layers", "conv-pooling-coordconv", "overfitting-underfitting-capacity",
    "early-stopping", "data-augmentation", "label-smoothing",
]

PASSED = 0


def check(name: str, cond: bool, detail: str) -> None:
    global PASSED
    if not cond:
        raise AssertionError(f"FAIL [{name}]: {detail}")
    PASSED += 1
    print(f"PASS [{name}]: {detail}")


# ---------------------------------------------------------------------------------------
# Batch 2 helpers: the same pseudo-random streams and formulas as the nn-* widgets in site.js
# ---------------------------------------------------------------------------------------
def mulberry32(seed: int):
    state = [seed & 0xFFFFFFFF]

    def imul(a: int, b: int) -> int:
        return (a * b) & 0xFFFFFFFF

    def draw() -> float:
        state[0] = (state[0] + 0x6D2B79F5) & 0xFFFFFFFF
        t = state[0]
        t = imul(t ^ (t >> 15), t | 1)
        t ^= (t + imul(t ^ (t >> 7), t | 61)) & 0xFFFFFFFF
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296

    return draw


def gauss(draw) -> float:
    u = max(draw(), 1e-12)
    v = draw()
    return math.sqrt(-2 * math.log(u)) * math.cos(2 * math.pi * v)


def es_curves(e: int) -> tuple[float, float]:
    """Example validation accuracy and loss of the early-stopping page (nnEsCurves in site.js)."""
    va = 0.111 + 0.74 * (1 - math.exp(-e / 5)) - 0.0007 * max(0, e - 24) + 0.006 * math.sin(1.3 * e) + 0.004 * math.sin(0.47 * e + 1)
    vl = 2.197 * math.exp(-e / 3.5) + 0.43 + 0.0004 * max(0, e - 9) ** 2 + 0.006 * math.sin(1.1 * e + 0.5)
    return va, vl


def keras_early_stop(vals: list[float], mode: str, patience: int) -> tuple[int, int]:
    """Keras 3 EarlyStopping: strict improvement resets wait; stop when wait >= patience (epoch > 0)."""
    best, best_ep, wait = None, 0, 0
    for ep, v in enumerate(vals):
        wait += 1
        if best is None or (v > best if mode == "max" else v < best):
            best, best_ep, wait = v, ep, 0
            continue
        if wait >= patience and ep > 0:
            return best_ep + 1, ep + 1
    return best_ep + 1, len(vals)


def capacity_toy(noise: bool):
    """The 12-point / 40-point polynomial toy of the overfitting page (toy() in site.js)."""
    r = mulberry32(7)
    xt = [-1 + 2 * (i + 0.5) / 12 + 0.04 * (r() - 0.5) for i in range(12)]
    yt = [0.8 * math.sin(math.pi * x) + 0.15 * gauss(r) for x in xt]
    xv = [-1 + 2 * (i + 0.5) / 40 + 0.04 * (r() - 0.5) for i in range(40)]
    yv = [0.8 * math.sin(math.pi * x) + 0.15 * gauss(r) for x in xv]
    if noise:
        rn = mulberry32(99)
        for arr, n in ((yt, 1), (yv, 4)):
            chosen: list[int] = []
            while len(chosen) < n:
                c = int(rn() * len(arr))
                if c not in chosen:
                    chosen.append(c)
            for c in chosen:
                arr[c] = -1 + 2 * rn()
    return np.array(xt), np.array(yt), np.array(xv), np.array(yv)


def capacity_errors(noise: bool) -> tuple[list[float], list[float]]:
    xt, yt, xv, yv = capacity_toy(noise)
    tr, va = [], []
    for d in range(12):
        coef, *_ = np.linalg.lstsq(legendre.legvander(xt, d), yt, rcond=None)
        tr.append(float(np.mean((legendre.legval(xt, coef) - yt) ** 2)))
        va.append(float(np.mean((legendre.legval(xv, coef) - yv) ** 2)))
    return tr, va


def optimiser_paths(scale: float, steps: int = 40, lrs=(0.07, 0.02, 0.15, 0.3)) -> dict[str, np.ndarray]:
    """SGD, momentum, RMSprop and Adam on 0.5 (x^2 + 25 y^2) from (-4.5, 1) (run() in site.js)."""
    grad = lambda p: scale * np.array([p[0], 25 * p[1]])  # noqa: E731
    out = {}
    p = np.array([-4.5, 1.0]); path = [p.copy()]
    for _ in range(steps):
        p = p - lrs[0] * grad(p); path.append(p.copy())
    out["sgd"] = np.array(path)
    p = np.array([-4.5, 1.0]); u = np.zeros(2); path = [p.copy()]
    for _ in range(steps):
        u = 0.9 * u + grad(p); p = p - lrs[1] * u; path.append(p.copy())
    out["momentum"] = np.array(path)
    p = np.array([-4.5, 1.0]); s = np.zeros(2); path = [p.copy()]
    for _ in range(steps):
        g = grad(p); s = 0.9 * s + 0.1 * g * g; p = p - lrs[2] * g / (np.sqrt(s) + 1e-7); path.append(p.copy())
    out["rmsprop"] = np.array(path)
    p = np.array([-4.5, 1.0]); m = np.zeros(2); v = np.zeros(2); path = [p.copy()]
    for t in range(1, steps + 1):
        g = grad(p); m = 0.9 * m + 0.1 * g; v = 0.999 * v + 0.001 * g * g
        p = p - lrs[3] * (m / (1 - 0.9**t)) / (np.sqrt(v / (1 - 0.999**t)) + 1e-7); path.append(p.copy())
    out["adam"] = np.array(path)
    return out


def nn_checks(sp: dict) -> None:
    """Batch 2: every number stated in the ten neural-network concept pages."""
    f2 = lambda x: f"{x:.2f}"  # noqa: E731
    f4 = lambda x: f"{x:.4f}"  # noqa: E731
    strata = sp["counts"]["strata"]
    train_cls = np.array([strata[f"{c}_flag0"]["train"] + strata[f"{c}_flag1"]["train"] for c in "abcdefghk"])
    val_cls = np.array([strata[f"{c}_flag0"]["val"] + strata[f"{c}_flag1"]["val"] for c in "abcdefghk"])
    n_tr, n_val = int(train_cls.sum()), int(val_cls.sum())
    above_tau_val = 238  # Step 2 band count (stated in the Step 2 page and report)

    # Dense layers: Section 3 forward pass, parameter table, exercise 1
    z = np.array([[1.0, -2.0, 0.5], [-1.0, 1.0, 1.0]]) @ np.array([0.2, 0.5, 0.9]) + np.array([0.1, 0.2])
    widths = {32: (33097, 33056, "1.58"), 64: (66185, 66112, "3.15"), 128: (132361, 132224, "6.30"), 256: (264713, 264448, "12.61")}
    check(
        "Dense: forward pass, parameter table, exercise",
        np.allclose(z, [-0.25, 1.4]) and n_tr == 20996 and 1024 * 9 + 9 == 9225 and f2(9225 / n_tr) == "0.44"
        and all((1034 * w + 9, 1033 * w, f2((1034 * w + 9) / n_tr)) == v for w, v in widths.items())
        and 1024 * 128 + 128 == 131200 and 128 * 9 + 9 == 1161 and f"{132361 / 9225:.1f}" == "14.3"
        and 65600 + 4160 + 585 == 70345 and f"{65600 / 70345:.0%}" == "93%"
        and math.isclose(-3 * (2 * (-0.5) + 1) + 4, 4) and math.isclose(1 / 6, -(-1) / 6),
        f"z={z.tolist()}, widths={widths}, 1,024->64->64->9 = 70,345",
    )

    # Softmax and cross-entropy
    e = np.exp([2.0, 1.0, 0.1]); p = e / e.sum()
    p_tr = train_cls / n_tr
    ent_tr = float(-(p_tr * np.log(p_tr)).sum()); ce_val = float(-(val_cls / n_val * np.log(p_tr)).sum())
    noisy_loss = -math.log(0.0125)
    pt_T2 = math.exp(math.log(72) / 2) / (math.exp(math.log(72) / 2) + 8)
    check(
        "Softmax & cross-entropy numbers",
        [f2(v) for v in e] == ["7.39", "2.72", "1.11"] and f2(e.sum()) == "11.21"
        and [f"{v:.3f}" for v in p] == ["0.659", "0.242", "0.099"] and f"{-math.log(p[0]):.3f}" == "0.417"
        and f"{np.exp([0, -1, -1.9]).sum():.4f}" == "1.5174" and f4(math.log(9)) == "2.1972"
        and train_cls.tolist() == [2334, 2356, 2412, 2315, 2146, 2331, 2444, 2305, 2353]
        and f4(ent_tr) == "2.1967" and f4(math.log(9) - ent_tr) == "0.0006" and f4(ce_val) == "2.1966"
        and f"{p_tr.max():.2%}" == "11.64%" and f"{math.log(72):.3f}" == "4.277" and f"{-math.log(0.9):.3f}" == "0.105"
        and f"{noisy_loss:.3f}" == "4.382" and f"{above_tau_val * noisy_loss / n_val:.3f}" == "0.232"
        and f"{above_tau_val / n_val:.1%}" == "5.3%" and f"{math.log(8):.3f}" == "2.079" and f"{pt_T2:.3f}" == "0.515",
        f"p={np.round(p, 3).tolist()}, H(train)={ent_tr:.4f}, val CE of priors={ce_val:.4f}, 238 noisy add {above_tau_val * noisy_loss / n_val:.3f}",
    )

    # Gradient descent: chain rule, toy bowl, steps per epoch, exercises
    r = mulberry32(3007)
    xs, ys = [], []
    for _ in range(200):
        x = 2 * r(); xs.append(x); ys.append(1.5 * x + 0.5 + 0.3 * gauss(r))
    xs, ys = np.array(xs), np.array(ys)
    hess = np.array([[np.mean(xs**2), xs.mean()], [xs.mean(), 1.0]])
    lam = np.linalg.eigvalsh(hess)[::-1]
    w_opt, b_opt = np.linalg.solve(hess, [np.mean(xs * ys), ys.mean()])
    toy_loss = lambda w, b: 0.5 * np.mean((w * xs + b - ys) ** 2)  # noqa: E731

    def toy_path(batch: int, lr: float, steps: int = 40) -> list[tuple[float, float]]:
        rs = mulberry32(11); w, b = -0.5, 2.8; order: list[int] = []; pos = 200; path = [(w, b)]
        for _ in range(steps):
            if pos >= 200:
                order = list(range(200))
                for i in range(199, 0, -1):
                    j = int(rs() * (i + 1)); order[i], order[j] = order[j], order[i]
                pos = 0
            idx = order[pos:pos + batch]; pos += batch
            err = w * xs[idx] + b - ys[idx]
            w, b = w - lr * float(np.mean(err * xs[idx])), b - lr * float(np.mean(err))
            path.append((w, b))
        return path

    full, mini = toy_path(200, 0.8), toy_path(8, 0.8)
    steps = {B: (math.ceil(20996 / B), 20996 - (math.ceil(20996 / B) - 1) * B) for B in (32, 64, 100, 128, 256, 512)}
    w1n, w2n = 0.5 + 0.5 * 1.5, 2.0 + 0.5 * 0.375
    check(
        "Gradient descent: chain rule, toy bowl, epochs",
        (0.5 * 1.5, 2.0 * 0.75, 0.5 * (1.5 - 2.0) ** 2, -0.5 * 0.75, -0.5 * 2.0, -1.0 * 1.5) == (0.75, 1.5, 0.125, -0.375, -1.0, -1.5)
        and f"{0.5 * (2.0375 * 0.65 * 1.5 - 2) ** 2:.2e}" == "9.03e-05"
        and [f"{v:.3f}" for v in lam] == ["2.138", "0.143"] and f"{2 / lam[0]:.3f}" == "0.935"
        and 1.0 > 2 / lam[0] > 0.8 and f4(toy_loss(w_opt, b_opt)) == "0.0473"
        and f2(toy_loss(*full[0])) == "0.70" and f"{toy_loss(*full[-1]):.3f}" == "0.047" and f"{toy_loss(*mini[-1]):.3f}" == "0.054"
        and steps == {32: (657, 4), 64: (329, 4), 100: (210, 96), 128: (165, 4), 256: (83, 4), 512: (42, 4)}
        and 20996 == 512 * 41 + 4 and f"{20996 / 128:.2f}" == "164.03" and 100 * 165 == 16500
        and f"{math.sqrt(128 / 4):.1f}" == "5.7" and f2(math.sqrt(2)) == "1.41" and f2(math.sqrt(128 / 256)) == "0.71"
        and f"{0.5 * (w2n * w1n * 1.5 - 2) ** 2:.3f}" == "2.208"
        and f4(0.8 / math.sqrt(128)) == "0.0707" and f4(0.8 / math.sqrt(32)) == "0.1414"
        and f4(math.sqrt((20996 - 128) / 20995)) == "0.9970" and f4(math.sqrt((20996 - 32) / 20995)) == "0.9993",
        f"lambda={np.round(lam, 3).tolist()}, L*={toy_loss(w_opt, b_opt):.4f}, full end {toy_loss(*full[-1]):.4f}, batch-8 end {toy_loss(*mini[-1]):.4f}",
    )

    # Adam: two steps by hand, bias correction, exercises, scale invariance of the toy race
    m = v = 0.0; steps_adam = []; unc = []
    for t, g in enumerate([0.5, 0.3, -0.2], start=1):
        m = 0.9 * m + 0.1 * g; v = 0.999 * v + 0.001 * g * g
        steps_adam.append(1e-3 * (m / (1 - 0.9**t)) / (math.sqrt(v / (1 - 0.999**t)) + 1e-7)); unc.append(1e-3 * m / math.sqrt(v))
    ra, rb, rc = optimiser_paths(1.0), optimiser_paths(0.01), optimiser_paths(10.0)
    f_toy = lambda q: 0.5 * (q[0] ** 2 + 25 * q[1] ** 2)  # noqa: E731
    check(
        "Adam: steps, bias correction, scale invariance",
        [f"{s:.6f}" for s in steps_adam[:2]] == ["0.001000", "0.000957"] and f"{steps_adam[2]:.6f}" == "0.000493"
        and [f"{s:.6f}" for s in unc[:2]] == ["0.003162", "0.004069"] and f2(0.1 / math.sqrt(0.001)) == "3.16"
        and [f4(1 - 0.999**t) for t in (165, 1650, 16500)] == ["0.1522", "0.8081", "1.0000"] and f4(1 - 0.9**165) == "1.0000"
        and 2 * 132361 == 264722 and 2 * 9225 == 18450 and 18450 * 4 == 73800 and 9225 * 4 == 36900
        and f"{1611620 / 546703:.1f}" == "2.9"
        # x0.01 gradients: paths agree to 1e-4 (the epsilon = 1e-7 term is the only difference)
        and np.allclose(ra["adam"], rb["adam"], rtol=0, atol=1e-4) and np.allclose(ra["rmsprop"], rb["rmsprop"], rtol=0, atol=1e-4)
        and np.allclose(ra["adam"], rc["adam"], atol=1e-6) and f_toy(rb["sgd"][-1]) > 0.5 * f_toy(rb["sgd"][0])
        and (not np.isfinite(f_toy(rc["sgd"][-1])) or f_toy(rc["sgd"][-1]) > 1e6),
        f"Adam steps {[f'{s:.6f}' for s in steps_adam]}, uncorrected {[f'{s:.6f}' for s in unc[:2]]}, x0.01 SGD keeps {f_toy(rb['sgd'][-1]) / f_toy(rb['sgd'][0]):.0%} of its loss",
    )

    # Normalisation: Section 3 example, ratios, stored values, BatchNorm counts
    x4 = np.array([0.90, 0.40, 0.10, 0.02])
    pooled = (x4 - 0.2) / 0.25
    per_px = (x4 - np.array([0.85, 0.35, 0.07, 0.015])) / np.array([0.08, 0.10, 0.05, 0.01])
    rr = lambda t: (t[0] - t[1]) / (t[1] - t[2])  # noqa: E731
    check(
        "Normalisation: example, ratios, stored values",
        [f2(v) for v in pooled] == ["2.80", "0.80", "-0.40", "-0.72"] and [f2(v) for v in per_px] == ["0.63", "0.50", "0.60", "0.50"]
        and math.isclose(per_px[0], 0.625) and f"{rr(x4):.3f}" == "1.667" and f"{rr(pooled):.3f}" == "1.667" and f2(rr(per_px)) == "-1.25"
        and math.isclose(0.90 / 0.02, 45) and 20996 * 1024 == 21499904 and 1024 + 1024 + 1 == 2049
        and (4 * 64, 2 * 64, 128 * 30 * 30, 4 * 30 * 30, 4 * 128) == (256, 128, 115200, 3600, 512)
        and math.isclose(0.2 + 0.25, 0.45) and math.isclose(-0.2 / 0.25, -0.8) and f"{100 / 165:.1f}" == "0.6",
        f"pooled={pooled.tolist()}, per-pixel={per_px.tolist()}, ratio {rr(x4):.3f} -> {rr(per_px):.2f}",
    )

    # Convolution: Section 3 output, layer table, receptive field, unseen pixels, CoordConv, exercises
    x5 = np.array([[0.9, 0.1, 0, 0, 0], [0.1, 0.8, 0.1, 0, 0], [0, 0.1, 1.0, 0.1, 0], [0, 0, 0.1, 0.8, 0.1], [0, 0, 0, 0.1, 0.9]])
    k3 = np.array([[1, -0.5, -0.5], [-0.5, 1, -0.5], [-0.5, -0.5, 1]])
    out = np.array([[np.sum(x5[i:i + 3, j:j + 3] * k3) for j in range(3)] for i in range(3)])
    conv_p = lambda cin, cout: (9 * cin + 1) * cout  # noqa: E731
    macs = [30 * 30 * 9 * 64, 13 * 13 * 9 * 64 * 128, 4 * 4 * 9 * 128 * 256]
    rf, jump = 1, 1
    for kk, ss in ((3, 1), (2, 2), (3, 1), (2, 2), (3, 1)):
        rf, jump = rf + (kk - 1) * jump, jump * ss
    seen = lambda i, j: i <= 29 and j <= 29  # noqa: E731
    lost = [(i, j) for i in range(32) for j in range(32) if not seen(i, j) and not seen((32 - i) % 32, (32 - j) % 32)]
    total_gap = 640 + 73856 + 295168 + 2313
    check(
        "Convolution: output, layer table, receptive field, CoordConv",
        np.allclose(out, [[2.5, -0.65, -0.6], [-0.65, 2.4, -0.65], [-0.6, -0.65, 2.5]]) and f4(np.maximum(out, 0).mean()) == "0.8222"
        and (conv_p(1, 64), conv_p(64, 128), conv_p(128, 256), 256 * 9 + 9, 4096 * 9 + 9) == (640, 73856, 295168, 2313, 36873)
        and macs == [518400, 12460032, 4718592] and sum(macs) + 2304 == 17699328 and total_gap == 371977
        and total_gap - 2313 + 36873 == 406537 and f"{73856 / total_gap:.0%}" == "20%" and f"{macs[1] / sum(macs):.0%}" == "70%"
        and (rf, jump) == (18, 4) and 3 * 4 + 17 == 29 and 32**2 - 30**2 == 124 and len(lost) == 8
        and len({min(q, ((32 - q[0]) % 32, (32 - q[1]) % 32)) for q in lost}) == 4
        and conv_p(4, 64) == 2368 and 30 * 30 * 9 * 4 * 64 == 2073600 and total_gap + 1728 == 373705
        and f"{1728 / total_gap:.2%}" == "0.46%" and f"{36873 / 2313:.1f}" == "15.9" and 3 * 9 * 64 == 1728
        and (conv_p(1, 32), conv_p(32, 128), 8 * 8 * 256 * 9 + 9) == (320, 36992, 147465)
        and f"{math.hypot(-0.5, -0.5):.3f}" == "0.707" and f"{math.hypot(8, 8):.1f}" == "11.3",
        f"GAP {np.maximum(out, 0).mean():.4f}, totals {total_gap:,}/{total_gap - 2313 + 36873:,}, receptive field {rf}, lost pixels {lost[:2]}...",
    )

    # Overfitting: polynomial toy (figure values), capacity table, noise floor
    tr_c, va_c = capacity_errors(False)
    tr_n, va_n = capacity_errors(True)
    best_val = 1 - above_tau_val / n_val * (1 - 0.1112)
    check(
        "Overfitting: toy curves, capacity table, noise floor",
        [f"{tr_c[d]:.3f}" for d in (1, 3, 11)] == ["0.119", "0.017", "0.000"] and [f"{va_c[d]:.3f}" for d in (1, 3)] == ["0.155", "0.035"]
        and f2(va_c[11]) == "1.36" and int(np.argmin(va_c)) == 3 and int(np.argmin(va_n)) == 4 and f"{min(va_n):.3f}" == "0.164"
        and min(va_n) / min(va_c) > 4 and f"{va_c[8]:.3f}" == "0.118" and f"{va_n[8]:.3f}" == "0.605"
        and f2(371977 / n_tr) == "17.72" and f"{above_tau_val * (1 - 0.1112):.1f}" == "211.5"
        and f"{best_val:.2%}" == "95.30%" and f2((1 - best_val) * 100) == "4.70"
        and f"{0.9 + 0.1 * 0.1112:.1%}" == "91.1%" and f"{0.1 * (1 - 0.1112) * 100:.1f}" == "8.9",
        f"clean val {[round(v, 3) for v in va_c]}, noisy best {min(va_n):.3f} at {int(np.argmin(va_n))}",
    )

    # Early stopping: example curves under the Keras rule, budget arithmetic
    curves = [es_curves(e) for e in range(1, 101)]
    va_es, vl_es = [c[0] for c in curves], [c[1] for c in curves]
    acc_run, loss_run, p0_run = keras_early_stop(va_es, "max", 10), keras_early_stop(vl_es, "min", 10), keras_early_stop(va_es, "max", 0)
    check(
        "Early stopping: example curves and budget",
        acc_run == (30, 40) and loss_run == (16, 26) and p0_run == (16, 17)
        and f"{va_es[29]:.1%}" == "85.3%" and f"{va_es[15]:.1%}" == "83.0%" and f"{(va_es[29] - va_es[15]) * 100:.1f}" == "2.3"
        and f"{(va_es[29] - va_es[p0_run[0] - 1]) * 100:.1f}" == "2.3" and max(va_es) == va_es[29]
        and keras_early_stop([0.70, 0.75, 0.78, 0.78, 0.77, 0.79, 0.76, 0.78, 0.79, 0.77, 0.80], "max", 3) == (6, 9)
        and (40 * 165, 10 * 165, 7 * 165) == (6600, 1650, 1155) and f4(100 / 4502) == "0.0222"
        and f2(100 * math.sqrt(0.85 * 0.15 / 4502)) == "0.53",
        f"val_accuracy best/stop {acc_run}, val_loss best/stop {loss_run}, patience 0 {p0_run}",
    )

    # Augmentation: class medians (must equal site.js CLASS_MEDIANS), flips, turns, symmetry
    med = {"e": 99.9, "c": 102.3, "b": 114.9, "g": 128.2, "h": 137.3, "f": 139.0, "k": 139.6, "a": 146.4, "d": 150.7}
    site_js = (ROOT / "explainer" / "site.js").read_text(encoding="utf-8")
    site_med = {c: float(t) for c, t in re.findall(r'cls: "(\w)", median: ([\d.]+)', site_js)}
    flip = {c: round(180 - t, 1) for c, t in med.items()}
    srt = sorted(med.values()); gaps = [round(b - a, 1) for a, b in zip(srt, srt[1:])]
    spec = np.abs(np.fft.fftshift(np.fft.fft2(np.random.default_rng(3007).random((32, 32)))))
    idx = (32 - np.arange(32)) % 32
    check(
        "Augmentation: medians, flips, turns, symmetry",
        site_med == med and flip == {"e": 80.1, "c": 77.7, "b": 65.1, "g": 51.8, "h": 42.7, "f": 41.0, "k": 40.4, "a": 33.6, "d": 29.3}
        and all(29 <= flip[c] <= 65.1 for c in "bghfkad") and round((99.9 + 90) % 180, 1) == 9.9 and round((102.3 + 90) % 180, 1) == 12.3
        and min(gaps) == 0.6 and max(gaps) == 13.3 and np.allclose(spec[np.ix_(idx, idx)], spec)
        and not np.allclose(np.rot90(spec, 2), spec) and np.unravel_index(np.argmax(np.rot90(spec, 2)), spec.shape) == (15, 15)
        and ((32 - 10) % 32, (32 - 20) % 32) == (22, 12) and f"{128.2 + 8:.1f}" == "136.2" and f"{139.6 - 136.2:.1f}" == "3.4"
        and f"{137.3 + 8 - 139.6:.1f}" == "5.7",
        f"flip {flip}, consecutive gaps {min(gaps)}-{max(gaps)} deg",
    )

    # Label smoothing: targets, optimal gap, entropy floor, exercises
    K, eps = 9, 0.1
    qt, qo = 1 - eps + eps / K, eps / K
    gap = math.log(1 + K * (1 - eps) / eps)
    h_q = -(qt * math.log(qt) + (K - 1) * qo * math.log(qo))
    loss_s = lambda d: math.log(math.exp(d) + 8) - qt * d  # noqa: E731
    grid = np.linspace(0, 12, 120001)
    p10 = math.exp(10) / (math.exp(10) + 8)
    check(
        "Label smoothing: targets, optimum, floor",
        f4(qt) == "0.9111" and f4(qo) == "0.0111" and math.isclose(qt + 8 * qo, 1) and math.isclose(math.exp(gap), 82)
        and f4(gap) == "4.4067" and f"{gap:.3f}" == "4.407" and f4(h_q) == "0.4848" and f"{h_q:.3f}" == "0.485"
        and f4(-qt * math.log(qt)) == "0.0848" and f4(-(K - 1) * qo * math.log(qo)) == "0.4000"
        and abs(grid[np.argmin([loss_s(d) for d in grid])] - gap) < 1e-3 and f"{loss_s(10):.3f}" == "0.889"
        and f4(0.8 + 0.2 / 9) == "0.8222" and f"{math.log(37):.3f}" == "3.611" and math.isclose(1 + 9 * 0.8 / 0.2, 37)
        and f"{p10:.5f}" == "0.99964" and f"{p10 - qt:.4f}" == "0.0885" and f"{p10 - 1:.5f}" == "-0.00036",
        f"q=({qt:.4f}, {qo:.4f}), gap ln 82={gap:.4f}, H(q)={h_q:.4f}",
    )


def section9_checks() -> None:
    """Run the Section 9 code of every batch-2 page; stdout must equal its trailing comment lines."""
    env = dict(os.environ, CUDA_VISIBLE_DEVICES="", TF_CPP_MIN_LOG_LEVEL="3")
    env.pop("LD_LIBRARY_PATH", None)
    for slug in NN_SLUGS:
        text = (CONCEPTS / f"{slug}.md").read_text(encoding="utf-8")
        section = text.split("## 9. Runnable Python code", 1)[1].split("\n## 10.", 1)[0]
        code = re.search(r"```python\n(.*?)```", section, flags=re.S).group(1)
        lines = code.rstrip("\n").split("\n")
        expected = []
        while lines and lines[-1].startswith("# "):
            expected.insert(0, lines.pop()[2:])
        run = subprocess.run([sys.executable, "-c", code], capture_output=True, text=True, env=env, timeout=300)
        got = run.stdout.rstrip("\n").split("\n")
        check(
            f"Section 9 code: {slug}",
            run.returncode == 0 and got == expected,
            f"{len(expected)} printed lines match" if got == expected else f"exit {run.returncode}; got {got}; expected {expected}; stderr {run.stderr[-400:]}",
        )


def main() -> None:
    with open(SPLIT_JSON, encoding="utf-8") as fh:
        sp = json.load(fh)

    z95 = float(norm.ppf(0.975))

    # 1. Wilson 95% CI for Bin 19 (127 / 1,050) + small & boundary cases
    k, n = 127, 1050
    p = k / n
    denom = 1.0 + z95**2 / n
    center = (p + z95**2 / (2 * n)) / denom
    half = z95 * math.sqrt(p * (1 - p) / n + z95**2 / (4 * n**2)) / denom
    lo, hi = center - half, center + half
    bin19 = sp["thresholds"]["bins"][19]
    check(
        "Wilson Bin 19 (127/1050)",
        abs(lo - bin19["ci_low"]) < 1e-9
        and abs(hi - bin19["ci_high"]) < 1e-9
        and f"{lo*100:.2f}%" == "10.26%"
        and f"{hi*100:.2f}%" == "14.21%",
        f"[{lo*100:.2f}%, {hi*100:.2f}%] matches split.json exactly",
    )
    # Small sample (1/20) Wald vs Wilson
    p_s = 1 / 20
    wald_lo = p_s - z95 * math.sqrt(p_s * (1 - p_s) / 20)
    d20 = 1 + z95**2 / 20
    c20 = (p_s + z95**2 / 40) / d20
    h20 = z95 * math.sqrt(p_s * (1 - p_s) / 20 + z95**2 / (4 * 400)) / d20
    check(
        "Wald vs Wilson (1/20)",
        wald_lo < 0 and f"{(c20-h20)*100:.2f}%" == "0.89%" and f"{(c20+h20)*100:.2f}%" == "23.61%",
        f"Wald lo={wald_lo*100:.2f}% (<0), Wilson=[{(c20-h20)*100:.2f}%, {(c20+h20)*100:.2f}%]",
    )
    # Boundary (0/25)
    hi0 = (z95**2) / (25 + z95**2)
    check("Wilson boundary (0/25)", f"{hi0*100:.2f}%" == "13.32%", f"[0.00%, {hi0*100:.2f}%]")

    # 2. Exact two-sided McNemar for (46, 68) and (46, 66)
    def mcnemar_logfact(b: int, c: int) -> float:
        m = b + c
        kk = min(b, c)
        tail = sum(
            math.exp(math.lgamma(m + 1) - math.lgamma(i + 1) - math.lgamma(m - i + 1) - m * math.log(2))
            for i in range(kk + 1)
        )
        return min(1.0, 2.0 * tail)

    p_46_68 = float(binomtest(46, 46 + 68, 0.5, alternative="two-sided").pvalue)
    p_46_66 = float(binomtest(46, 46 + 66, 0.5, alternative="two-sided").pvalue)
    check(
        "McNemar (46, 68)",
        abs(p_46_68 - mcnemar_logfact(46, 68)) < 1e-12 and f"{p_46_68:.4f}" == "0.0487",
        f"p = {p_46_68:.6f} (4dp: {p_46_68:.4f})",
    )
    check(
        "McNemar (46, 66)",
        abs(p_46_66 - mcnemar_logfact(46, 66)) < 1e-12 and f"{p_46_66:.4f}" == "0.0721",
        f"p = {p_46_66:.6f} (4dp: {p_46_66:.4f})",
    )

    # 3. SE and 95% CI table
    expected_ci = {
        3000: ("1.28", "1.07"),
        4500: ("1.04", "0.88"),
        6000: ("0.90", "0.76"),
    }
    for sz, (e85, e90) in expected_ci.items():
        c85 = z95 * math.sqrt(0.85 * 0.15 / sz) * 100
        c90 = z95 * math.sqrt(0.90 * 0.10 / sz) * 100
        check(
            f"SE/CI table n={sz}",
            f"{c85:.2f}" == e85 and f"{c90:.2f}" == e90,
            f"85%: ±{c85:.2f} pp, 90%: ±{c90:.2f} pp",
        )

    # 4. Eta-squared via SS_T = SS_B + SS_W on small example
    x_eta = np.array([1.0, 2.0, 3.0, 5.0, 6.0, 7.0])
    y_eta = np.array(["A", "A", "A", "B", "B", "B"])
    grand = x_eta.mean()
    ss_t = float(np.sum((x_eta - grand) ** 2))
    ss_b = float(sum((y_eta == c).sum() * (x_eta[y_eta == c].mean() - grand) ** 2 for c in ("A", "B")))
    ss_w = float(sum(np.sum((x_eta[y_eta == c] - x_eta[y_eta == c].mean()) ** 2) for c in ("A", "B")))
    eta2 = ss_b / ss_t
    check(
        "Eta-squared SS_T = SS_B + SS_W",
        abs(ss_t - (ss_b + ss_w)) < 1e-12 and abs(ss_t - 28.0) < 1e-12 and f"{eta2:.4f}" == "0.8571",
        f"SS_T={ss_t:.1f}, SS_B={ss_b:.1f}, SS_W={ss_w:.1f}, eta2={eta2:.4f}",
    )

    # 5. Chi-squared statistic (Train Bin 19 vs split.json) + chance agreement
    obs_b19 = np.array([106, 122, 117, 115, 112, 122, 106, 130, 120])
    strata = sp["counts"]["strata"]
    tr_cls = np.array(
        [strata[f"{c}_flag0"]["train"] + strata[f"{c}_flag1"]["train"] for c in "abcdefghk"],
        dtype=float,
    )
    p_tr = tr_cls / tr_cls.sum()
    chance = float(np.sum(p_tr**2))
    exp_b19 = obs_b19.sum() * p_tr
    chi_stat, chi_p = chisquare(obs_b19, f_exp=exp_b19)
    crit8 = float(chi2.ppf(0.95, 8))
    check(
        "Chi-squared Bin 19 & chance",
        abs(chi_stat - bin19["chi2"]) < 1e-6
        and abs(chance - sp["thresholds"]["chance"]) < 1e-12
        and f"{crit8:.2f}" == "15.51",
        f"chi2={chi_stat:.2f} (p={chi_p:.3f}), crit8={crit8:.2f}, chance={chance*100:.2f}%",
    )

    # 6. 2-D DFT conjugate symmetry & 514 independent pixels + 1-D N=8 symmetry
    rng = np.random.default_rng(3007)
    img = rng.random((32, 32))
    mag = np.abs(np.fft.fftshift(np.fft.fft2(img)))
    idx = (32 - np.arange(32)) % 32
    sym_diff = float(np.max(np.abs(mag - mag[np.ix_(idx, idx)])))
    pairs = {min((i, j), ((32 - i) % 32, (32 - j) % 32)) for i in range(32) for j in range(32)}
    x8 = rng.normal(size=8)
    m8 = np.abs(np.fft.fft(x8))
    sym8 = float(max(abs(m8[k] - m8[8 - k]) for k in (1, 2, 3)))
    check(
        "DFT symmetry & 514 pixels",
        sym_diff < 1e-12 and len(pairs) == 514 and sym8 < 1e-12,
        f"2D max diff={sym_diff:.2e}, independent={len(pairs)}, 1D N=8 max pair diff={sym8:.2e}",
    )

    # 7. PCA on small 2-D example (covariance eig vs SVD)
    Xc = np.array([[-2, -1], [-1, -1], [1, 1], [2, 1]], dtype=float)
    S = (Xc.T @ Xc) / (len(Xc) - 1)
    eigvals = np.linalg.eigvalsh(S)[::-1]
    _, sing, _ = np.linalg.svd(Xc, full_matrices=False)
    svd_eigs = (sing**2) / (len(Xc) - 1)
    evr1 = eigvals[0] / eigvals.sum()
    check(
        "PCA small 2-D example",
        np.allclose(eigvals, svd_eigs, atol=1e-12)
        and f"{eigvals[0]:.4f}" == "4.5694"
        and f"{eigvals[1]:.4f}" == "0.0973"
        and f"{evr1*100:.2f}%" == "97.92%",
        f"eigs={np.round(eigvals, 4).tolist()}, PC1={evr1*100:.2f}%",
    )

    # 8. Exact Conv2D params & FLOPs against hand count
    def conv2d_cost(h: int, w: int, cin: int, cout: int, kh: int = 3, kw: int = 3):
        params = (kh * kw * cin + 1) * cout
        macs = h * w * kh * kw * cin * cout
        return params, 2 * macs, 2 * macs + h * w * cout

    p1, f1, f1b = conv2d_cost(32, 32, 1, 16)
    p2, f2, f2b = conv2d_cost(32, 32, 16, 32)
    p_sep = 3 * 3 * 16 + 16 * 32 + 32
    check(
        "Conv2D params & FLOPs",
        (p1, f1, f1b) == (160, 294912, 311296)
        and (p2, f2, f2b) == (4640, 9437184, 9469952)
        and p_sep == 688,
        f"L1=({p1}, {f1:,}), L2=({p2}, {f2:,}), SepL2={p_sep} params",
    )

    # 9. Confusion matrix -> Accuracy & Macro-F1 verified against sklearn
    cm = np.array([[88, 7, 5], [6, 86, 8], [5, 6, 89]])
    y_true = np.repeat([0, 1, 2], cm.sum(axis=1))
    y_pred = np.concatenate([np.repeat([0, 1, 2], row) for row in cm])
    acc = float(accuracy_score(y_true, y_pred))
    mf1 = float(f1_score(y_true, y_pred, average="macro"))
    # Hand formula check
    f1s = [2 * cm[i, i] / (cm[i, :].sum() + cm[:, i].sum()) for i in range(3)]
    check(
        "Confusion matrix acc & macro-F1",
        abs(mf1 - np.mean(f1s)) < 1e-12 and f"{acc*100:.2f}%" == "87.67%" and f"{mf1*100:.2f}%" == "87.66%",
        f"acc={acc*100:.2f}%, macro_f1={mf1*100:.2f}% (matches sklearn)",
    )

    # 10. Stratified sampling hypergeometric SD & exact 9.996% share
    N_tot, K_flg, n_te = 30000, 3000, 4502
    fpc_sd = math.sqrt((K_flg / N_tot) * (1 - K_flg / N_tot) / n_te * (N_tot - n_te) / (N_tot - 1)) * 100
    strat_flg = sum(strata[f"{c}_flag1"]["test"] for c in "abcdefghk")
    strat_pct = strat_flg / n_te * 100
    check(
        "Stratified sampling SD & share",
        f"{fpc_sd:.2f}" == "0.41" and strat_flg == 450 and f"{strat_pct:.3f}%" == "9.996%",
        f"Unstratified SD={fpc_sd:.3f} pp (~0.41 pp); stratified={strat_flg}/{n_te}={strat_pct:.3f}%",
    )

    # 11. SHA-256 reference strings & paired 5-seed + Pareto checks
    sha_exp = {
        "3007:0": "e82e0acd5e55d2c27c6334a50ea44beeb6e66dc64796ea5722a8695cb404ebc3",
        "3007:1": "2cc51d2bb2cbf4cd2cc1e6da7c4a5b7056aab8f9404b692022e866759a96040b",
        "3007:29999": "7f69a0e581fe39493db1253ccc2b61bb8e60a6d9955306f4f4eb76d0dc94985f",
    }
    check(
        "SHA-256 reference strings",
        all(hashlib.sha256(s.encode()).hexdigest() == h for s, h in sha_exp.items()),
        "All 3 reference hashes verified",
    )
    d5 = np.array([0.40, 0.25, 0.55, 0.10, 0.45])
    se5 = float(d5.std(ddof=1) / np.sqrt(len(d5)))
    check(
        "Paired 5-seed 2-SE gate",
        f"{d5.mean():.2f}" == "0.35" and f"{2*se5:.4f}" == "0.1581",
        f"mean={d5.mean():.2f} pp, 2*SE={2*se5:.4f} pp",
    )
    pts = np.array([[12, 84.5], [28, 88.2], [45, 89.6], [85, 90.2], [220, 90.4], [95, 88.0], [160, 89.3], [60, 87.2]])
    costs = np.column_stack([100 - pts[:, 1], pts[:, 0]])
    front = [i for i, c in enumerate(costs) if not np.any(np.all(costs <= c, axis=1) & np.any(costs < c, axis=1))]
    check("Pareto front dominance", front == [0, 1, 2, 3, 4], f"non-dominated indices={front}")

    # 12. SVD from zero (matrices-covariance-svd, Sections 5 and 6, Exercises 3 and 4).
    # Sign convention of the page: v1 has a non-negative first entry, v2 is v1 turned by +90°.
    def svd_page_convention(m: np.ndarray):
        u, s, vt = np.linalg.svd(m, full_matrices=False)
        v = vt.T.copy()
        if v[0, 0] < 0:
            v[:, 0] = -v[:, 0]
        v[:, 1] = [-v[1, 0], v[0, 0]]
        u = np.column_stack([m @ v[:, k] / s[k] for k in range(2)])
        return u, s, v

    f4 = lambda x: f"{x:.4f}"  # noqa: E731
    A = np.array([[3.0, 0.0], [4.0, 5.0]])
    uA, sA, vA = svd_page_convention(A)
    mA = np.linalg.eigvalsh(A.T @ A)[::-1]
    _, _, vt_np = np.linalg.svd(A)
    check(
        "SVD 2x2 example A = [[3, 0], [4, 5]]",
        np.array_equal(A.T @ A, [[25, 20], [20, 25]])
        and np.allclose(mA, [45, 5])
        and [f4(x) for x in sA] == ["6.7082", "2.2361"]
        and [f4(x) for x in vA[:, 0]] == ["0.7071", "0.7071"]
        and [f4(x) for x in vA[:, 1]] == ["-0.7071", "0.7071"]
        and [f4(x) for x in A @ vA[:, 0]] == ["2.1213", "6.3640"]
        and [f4(x) for x in A @ vA[:, 1]] == ["-2.1213", "0.7071"]
        and [f4(x) for x in uA[:, 0]] == ["0.3162", "0.9487"]
        and [f4(x) for x in uA[:, 1]] == ["-0.9487", "0.3162"]
        and np.allclose(uA @ np.diag(sA) @ vA.T, A, atol=1e-12)
        and f"{np.degrees(np.arctan2(uA[1, 0], uA[0, 0])):.2f}" == "71.57"
        and f4(sA[0] * uA[1, 0] * vA[0, 0]) == "4.5000"
        and f4(sA[1] * uA[1, 1] * vA[0, 1]) == "-0.5000"
        and math.isclose(sA[0] * sA[1], abs(np.linalg.det(A)), rel_tol=1e-12)
        and math.isclose(abs(np.linalg.det(A)), 15.0, rel_tol=1e-12)
        and np.allclose(vt_np[0], -vA[:, 0]),
        f"sigma={[f4(x) for x in sA]}, u1={[f4(x) for x in uA[:, 0]]}, NumPy v1 = -page v1",
    )

    Xc4 = np.array([[-2, -1], [-1, -1], [1, 1], [2, 1]], dtype=float)
    G = Xc4.T @ Xc4
    mu = np.array([7 + math.sqrt(45), 7 - math.sqrt(45)])
    uX, sX, vX = svd_page_convention(Xc4)
    _, _, vt_np4 = np.linalg.svd(Xc4, full_matrices=False)
    slope = vX[1, 0] / vX[0, 0]
    scores = Xc4 @ vX
    rank1 = sX[0] * np.outer(uX[:, 0], vX[:, 0])
    res2 = np.sum((Xc4 - rank1) ** 2, axis=1)
    check(
        "SVD by hand on the four points",
        np.array_equal(G, [[10, 6], [6, 4]])
        and np.allclose(np.linalg.eigvalsh(G)[::-1], mu)
        and [f4(x) for x in mu] == ["13.7082", "0.2918"]
        and [f4(x) for x in sX] == ["3.7025", "0.5402"]
        and f4(math.sqrt(45)) == "6.7082"
        and f4(slope) == "0.6180" and math.isclose(slope, (math.sqrt(5) - 1) / 2, rel_tol=1e-12)
        and f"{np.degrees(np.arctan(slope)):.2f}" == "31.72"
        and f4(1 + slope**2) == "1.3820" and f4(math.sqrt(1 + slope**2)) == "1.1756"
        and [f4(x) for x in vX[:, 0]] == ["0.8507", "0.5257"]
        and [f4(x) for x in vX[:, 1]] == ["-0.5257", "0.8507"]
        and [f4(x**2) for x in vX[:, 0]] == ["0.7236", "0.2764"]
        and f4((mu[1] - 10) / 6) == "-1.6180" and f4(vX[1, 1] / vX[0, 1]) == "-1.6180"
        and [f4(x) for x in scores[:, 0]] == ["-2.2270", "-1.3764", "1.3764", "2.2270"]
        and [f4(x) for x in scores[:, 1]] == ["0.2008", "-0.3249", "0.3249", "-0.2008"]
        and [f4(x) for x in uX[:, 0]] == ["-0.6015", "-0.3717", "0.3717", "0.6015"]
        and [f4(x) for x in uX[:, 1]] == ["0.3717", "-0.6015", "0.6015", "-0.3717"]
        and np.allclose(uX.T @ uX, np.eye(2), atol=1e-12)
        and [f4(uX[0, 0] ** 2), f4(uX[1, 0] ** 2), f4(uX[0, 0] * uX[0, 1])] == ["0.3618", "0.1382", "-0.2236"]
        and f4(sX[0] * uX[0, 0] * vX[0, 0]) == "-1.8944"
        and f4(sX[1] * uX[0, 1] * vX[0, 1]) == "-0.1056"
        and np.allclose(uX @ np.diag(sX) @ vX.T, Xc4, atol=1e-12)
        and [f4(x) for x in rank1.ravel()] == ["-1.8944", "-1.1708", "-1.1708", "-0.7236", "1.1708", "0.7236", "1.8944", "1.1708"]
        and [f4(x) for x in res2] == ["0.0403", "0.1056", "0.1056", "0.0403"]
        and f4(res2.sum()) == "0.2918" and math.isclose(res2.sum(), sX[1] ** 2, rel_tol=1e-12)
        and math.isclose(np.linalg.norm(Xc4 - rank1), sX[1], rel_tol=1e-12)
        and np.sum(Xc4**2) == 14 and math.isclose(np.sum(sX**2), 14, rel_tol=1e-12)
        and f"{sX[0] ** 2 / 14 * 100:.2f}%" == "97.92%"
        and [f4(x**2 / 3) for x in sX] == ["4.5694", "0.0973"]
        and np.allclose(scores, uX * sX, atol=1e-12)
        and np.allclose(vt_np4, vX.T, atol=1e-12)
        and f4(mu[0] - 10) == "3.7082" and math.isclose(mu[0] * mu[1], 4, rel_tol=1e-12)
        and f"{np.ptp(scores[:, 0]):.2f}" == "4.45" and f"{np.ptp(scores[:, 1]):.2f}" == "0.65",
        f"sigma={[f4(x) for x in sX]}, v1={[f4(x) for x in vX[:, 0]]}, rank-1 error={f4(np.linalg.norm(Xc4 - rank1))}",
    )

    # Widget presets (pure rotation, diagonal stretch, rank 1) and Exercises 3 and 4
    sv = lambda m: np.linalg.svd(np.array(m, dtype=float), compute_uv=False)  # noqa: E731
    uB, sB, vB = svd_page_convention(np.array([[2.0, 0.0], [0.0, -1.0]]))
    uC, sC, vC = np.linalg.svd(np.ones((2, 2)))
    check(
        "SVD presets and Exercises 3-4",
        np.allclose(sv([[0.8, -0.6], [0.6, 0.8]]), [1, 1])
        and f"{np.degrees(np.arctan2(0.6, 0.8)):.2f}" == "36.87"
        and np.allclose(sv([[3, 0], [0, 1.5]]), [3, 1.5])
        and np.allclose(sv([[2, 1], [4, 2]]), [5, 0], atol=1e-12)
        and np.allclose(sB, [2, 1]) and np.allclose(vB, np.eye(2)) and np.allclose(uB, [[1, 0], [0, -1]])
        and np.allclose(sC, [2, 0], atol=1e-12)
        and [f4(abs(x)) for x in uC[:, 0]] == ["0.7071", "0.7071"]
        and f4(math.sqrt(2)) == "1.4142",
        f"rotation sigma=1,1; rank-1 preset sigma={sv([[2, 1], [4, 2]]).round(4).tolist()}; B sigma={sB.tolist()}; C sigma={sC.round(4).tolist()}",
    )

    nn_checks(sp)
    section9_checks()

    print(f"\nALL {PASSED} CONCEPT NUMERIC CHECKS PASSED.")


if __name__ == "__main__":
    main()
