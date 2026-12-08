"""Markdown tables for REPORT.md, generated from the saved runs, timing.json, and frontier.json.

    uv run python artifacts/headroom/hr_tables.py > /tmp/tables.md
"""

import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import hr_plan as PLAN  # noqa: E402
import hr_summary as S  # noqa: E402

yv, bm = S.load_val()
ALL = {r["variant"]: r for r in S.summarise(yv, bm)}
TIMING = json.loads((HERE / "timing.json").read_text())["models"] if (HERE / "timing.json").exists() else {}
ARCH_TIMING = {"ema997": "base", "pool20": "base", "a07": "base", "a10": "base", "T1": "base", "T3": "base", "bandalpha": "base",
               "dropstreak": "base", "k5": "base", "ep150": "base", "symcoords": "base", "sam05": "base", "rep": "base", "fm": "base",
               "mix0": "base", "mix04": "base", "st_t150": "base", "combo3": "w28"}


def cpu(name):
    t = TIMING.get(ARCH_TIMING.get(name, name))
    return f"{t['median_ms_per_img']:.4f}" if t else "n/a"


def verdict(r):
    kind = PLAN.VARIANTS.get(r["variant"], (None, "acc"))[1]
    if r["n"] < 5:
        return "stopped at two seeds"
    if kind == "eff":
        t = TIMING.get(ARCH_TIMING.get(r["variant"], r["variant"]))
        faster = t is not None and t["ratio_to_base_median"] < 0.97
        fewer = r["params"] < 79737
        if r["diff_mean"] >= -0.25 and (faster or fewer):
            return "passes (efficiency)"
        return "fails (efficiency)"
    need = 0.25 if r["params"] <= 79737 else 0.5
    return f"passes (> {need})" if r["diff_mean"] > need else f"fails (needs > {need})"


def row(r):
    se = f"{r['diff_se']:.2f}" if r["n"] > 1 else "n/a"
    return (f"| {r['variant']} | {r['n']} | {r['acc_mean']:.2f} ± {r['acc_sd']:.2f} | {r['diff_mean']:+.2f} ± {se} | "
            f"{r['clean']:.2f} / {r['transition']:.2f} / {r['streak']:.2f} | {r['params']:,} | {r['flops']:,} | {cpu(r['variant'])} | {verdict(r)} |")


HEAD = ("| Variant | Seeds | Accuracy (%) | Paired diff (pp) | Clean / transition / above tau (%) | Parameters | FLOPs | CPU ms/img | Verdict |\n"
        "|---|---|---|---|---|---|---|---|---|")
acc = sorted([r for k, r in ALL.items() if k != "base" and PLAN.VARIANTS.get(k, (None, "acc"))[1] == "acc"], key=lambda r: (-r["n"], -r["diff_mean"]))
eff = sorted([r for k, r in ALL.items() if k != "base" and PLAN.VARIANTS.get(k, (None, "acc"))[1] == "eff"], key=lambda r: (-r["n"], -r["diff_mean"]))
print("Accuracy table\n")
print(HEAD)
for r in acc:
    print(row(r))
print("\nEfficiency table\n")
print(HEAD)
for r in eff:
    print(row(r))
if (HERE / "frontier.json").exists():
    F = json.loads((HERE / "frontier.json").read_text())["rows"]
    print("\nFrontier\n")
    print("| Configuration | Accuracy (%) | Clean (%) | Parameters | FLOPs | CPU ms/img [IQR] | Cell 1: networks, GPU min | Dominated |\n|---|---|---|---|---|---|---|---|")
    for f in F:
        cpu_s = f"{f['cpu_ms']:.4f} [{f['cpu_iqr']:.4f}]" if f["cpu_ms"] is not None else "n/a"
        sd = f" ± {f['acc_sd']:.2f}" if f.get("acc_sd") is not None else ""
        dom = f"yes ({f['dominated_by']})" if f["dominated"] else "no"
        gpu_s = f"{f['cell1_gpu_min']:.1f}" if f["cell1_gpu_min"] is not None else "n/a"
        print(f"| {f['name']} | {f['acc_mean']:.2f}{sd} | {f['clean']:.2f} | {f['params']:,} | {f['flops']:,} | {cpu_s} | {f['cell1_networks']}, {gpu_s} | {dom} |")
