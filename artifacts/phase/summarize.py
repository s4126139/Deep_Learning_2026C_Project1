"""Validation summary of the source-recovery exploration: paired differences and fixed equal-weight ensembles.

Writes artifacts/phase/summary.json and prints a table. Validation only.
"""

import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(ROOT / "notebooks"))

import numpy as np  # noqa: E402
import project1_utils as p1  # noqa: E402

X_all, labels = p1.load_dataset()
_, val_idx, _, thr = p1.load_split()
y = p1.label_indices(labels[val_idx])
bands = p1.band_masks(p1.compute_line_ratio(X_all[val_idx]), thr)
del X_all
RUNS = HERE / "runs"
HR = ROOT / "artifacts" / "headroom" / "runs"


def acc(pred: np.ndarray) -> dict:
    out = {"acc": 100.0 * float(np.mean(pred == y))}
    for k, m in bands.items():
        out[k] = 100.0 * float(np.mean(pred[m] == y[m]))
    return out


def probs(path: Path) -> np.ndarray:
    with np.load(path) as d:
        return d["val_probs_cpu"].astype(np.float64)


base = {s: probs(HR / f"hr_h16_s{s}.npz") for s in range(5)}
summary = {"base_h16": {s: acc(p.argmax(1)) for s, p in base.items()}}
rows = []


def paired(prefix: str, seeds, against: str = "base_h16") -> None:
    """Per-seed accuracy and the paired difference against the base of the same seed ("base_h16" or a phase prefix)."""
    present = [s for s in seeds if (RUNS / f"{prefix}_s{s}.npz").exists()]
    if not present:
        return
    accs = {s: acc(probs(RUNS / f"{prefix}_s{s}.npz").argmax(1)) for s in present}
    if against == "base_h16":
        ref = {s: summary["base_h16"][s]["acc"] for s in base}
    else:
        ref = {s: acc(probs(RUNS / f"{against}_s{s}.npz").argmax(1))["acc"] for s in range(10)
               if (RUNS / f"{against}_s{s}.npz").exists()}
    diffs = np.array([accs[s]["acc"] - ref[s] for s in present if s in ref])
    rec = {
        "seeds": present,
        "acc_mean": float(np.mean([a["acc"] for a in accs.values()])),
        "acc_sd": float(np.std([a["acc"] for a in accs.values()], ddof=1)) if len(present) > 1 else None,
        "clean_mean": float(np.mean([a["clean"] for a in accs.values()])),
        "transition_mean": float(np.mean([a["transition"] for a in accs.values()])),
        "streak_mean": float(np.mean([a["streak"] for a in accs.values()])),
    }
    if len(diffs):
        rec["paired_diff_mean_pp"] = float(diffs.mean())
        rec["paired_diff_se_pp"] = float(diffs.std(ddof=1) / np.sqrt(len(diffs))) if len(diffs) > 1 else None
        rec["seeds_up"] = int(np.sum(diffs > 0))
    rec["paired_against"] = against
    summary[prefix] = rec
    rows.append((prefix if against == "base_h16" else f"{prefix} vs C", rec))


for prefix in ("ph_A_p10", "ph_A_p05", "ph_B", "ph_D", "ph_C"):
    paired(prefix, range(5))
for prefix in ("ph_Cw48", "ph_Ce100"):
    paired(prefix, range(5), against="ph_C")


def pool_probs(prefix: str, seeds) -> np.ndarray | None:
    files = [RUNS / f"{prefix}_s{s}.npz" for s in seeds]
    if not all(f.exists() for f in files):
        return None
    return np.mean([probs(f) for f in files], axis=0)


with np.load(ROOT / "models" / "step5_5g_reh_teacher_e60_probs.npz") as d:
    reh = d["probs_val"].astype(np.float64)
ens = {"reh_teachers_10": reh}
c5 = pool_probs("ph_C", range(5))
c100 = pool_probs("ph_Ce100", range(5))
bt = pool_probs("ph_Bt", range(10))
base5 = np.mean(list(base.values()), axis=0)
if c5 is not None:
    ens["source_classifiers_5"] = c5
    ens["E_reh_teachers+source_classifiers"] = 0.5 * reh + 0.5 * c5
    ens["h16_base_5+source_classifiers"] = 0.5 * base5 + 0.5 * c5
if bt is not None:
    ens["Bt_teachers_10"] = bt
if bt is not None and c5 is not None:
    ens["E_Bt_teachers+source_classifiers"] = 0.5 * bt + 0.5 * c5
if c100 is not None:
    ens["source_classifiers_e100_5"] = c100
    ens["E_reh_teachers+source_e100"] = 0.5 * reh + 0.5 * c100
    if bt is not None:
        ens["E_Bt_teachers+source_e100"] = 0.5 * bt + 0.5 * c100
summary["ensembles"] = {k: acc(v.argmax(1)) for k, v in ens.items()}
(HERE / "summary.json").write_text(json.dumps(summary, indent=1))

print(f"{'run':<12}{'seeds':>6}{'mean %':>9}{'sd':>6}{'paired pp':>11}{'se':>6}{'up':>4}{'clean':>8}{'trans':>8}{'streak':>8}")
b = summary["base_h16"]
print(f"{'base h16':<12}{5:>6}{np.mean([v['acc'] for v in b.values()]):>9.2f}{np.std([v['acc'] for v in b.values()], ddof=1):>6.2f}"
      f"{'':>21}{np.mean([v['clean'] for v in b.values()]):>8.2f}{np.mean([v['transition'] for v in b.values()]):>8.2f}{np.mean([v['streak'] for v in b.values()]):>8.2f}")
for name, r in rows:
    sd = f"{r['acc_sd']:.2f}" if r["acc_sd"] is not None else "-"
    pd = f"{r.get('paired_diff_mean_pp', float('nan')):+.2f}"
    se = f"{r['paired_diff_se_pp']:.2f}" if r.get("paired_diff_se_pp") is not None else "-"
    print(f"{name:<12}{len(r['seeds']):>6}{r['acc_mean']:>9.2f}{sd:>6}{pd:>11}{se:>6}{r.get('seeds_up', '-'):>4}"
          f"{r['clean_mean']:>8.2f}{r['transition_mean']:>8.2f}{r['streak_mean']:>8.2f}")
print("ensembles (equal weights, fixed in advance):")
for k, v in summary["ensembles"].items():
    print(f"  {k:<40}{v['acc']:>7.2f}  clean {v['clean']:.2f}  trans {v['transition']:.2f}  streak {v['streak']:.2f}")
