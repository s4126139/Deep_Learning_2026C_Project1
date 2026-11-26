"""Verify every worked example and widget formula in the Concepts Library.

Recomputes every numerical claim across the 23 batch-1 concept pages using
NumPy, SciPy, scikit-learn, hashlib, and artifacts/split.json. Exits non-zero
on any mismatch.

Run from the repository root:
    uv run python explainer/tools/check_concepts.py
"""

from __future__ import annotations

import hashlib
import json
import math
from pathlib import Path

import numpy as np
from scipy.stats import binomtest, chi2, chisquare, norm
from sklearn.metrics import accuracy_score, f1_score

ROOT = Path(__file__).resolve().parents[2]
SPLIT_JSON = ROOT / "artifacts" / "split.json"


def check(name: str, cond: bool, detail: str) -> None:
    if not cond:
        raise AssertionError(f"FAIL [{name}]: {detail}")
    print(f"PASS [{name}]: {detail}")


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

    print("\nALL 13 CONCEPT NUMERIC CHECKS PASSED.")


if __name__ == "__main__":
    main()
