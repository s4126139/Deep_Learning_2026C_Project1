"""Across every saved step 5 validation prediction: which validation images does model choice affect?
Validation only; reads artifacts/runs/*.npz (no model is run). Run from the repository root."""
import glob, sys, json
import numpy as np
sys.path.insert(0, "notebooks"); import project1_utils as p1
X, labels = p1.load_dataset(); y = p1.label_indices(labels); tr, va, te, th = p1.load_split()
yv = y[va]; bm = p1.band_masks(p1.compute_line_ratio(X[va]), th)
P = []; names = []
for f in sorted(glob.glob("artifacts/runs/s5_*.npz")):
    d = np.load(f)
    if "val_preds" in d.files and len(d["val_preds"]) == len(yv):
        p = d["val_preds"].astype(int); acc = (p == yv).mean()
        if acc >= 0.86: P.append(p); names.append(f.split("/")[-1][:-4])
P = np.array(P); C = (P == yv); n_m = len(P)
print(f"models with validation accuracy >= 86%: {n_m}; their accuracies {100*C.mean(1).min():.2f} to {100*C.mean(1).max():.2f}, mean {100*C.mean():.2f}")
frac = C.mean(0)
vote = np.array([np.bincount(P[:, i], minlength=9).argmax() for i in range(len(yv))])
def line(name, m):
    n = m.sum(); never = (frac[m] == 0).sum(); rarely = (frac[m] < 0.05).sum(); always = (frac[m] == 1).sum(); mostly = (frac[m] > 0.95).sum()
    contested = n - rarely - mostly
    print(f"{name:11s} n={n:5d} | wrong for >95% of models {rarely:4d} (never right {never:4d}) | right for >95% {mostly:5d} (always {always:5d}) | contested {contested:4d} "
          f"| mean acc {100*C[:, m].mean():5.2f} | vote of all {100*(vote[m]==yv[m]).mean():5.2f} | any model right {100*(frac[m]>0).mean():5.2f}")
    return rarely, mostly, contested
line("all", np.ones(len(yv), bool))
for k in ("clean", "transition", "streak"): line(k, bm[k])
N = len(yv); rar = (frac < 0.05).sum(); mos = (frac > 0.95).sum(); con = N - rar - mos
print(f"ceiling if every contested image were right: {100*(mos+con)/N:.2f}% ; floor if every contested image were wrong: {100*mos/N:.2f}%")
best = C.mean(1).argmax(); print("best single run:", names[best], f"{100*C.mean(1)[best]:.2f}%")
# what the systematically wrong clean images are
m = bm["clean"] & (frac < 0.05); cls = p1.CLASS_NAMES
pairs = {}
for i in np.where(m)[0]: pairs[(cls[yv[i]], cls[vote[i]])] = pairs.get((cls[yv[i]], cls[vote[i]]), 0) + 1
top = sorted(pairs.items(), key=lambda kv: -kv[1])[:8]
print("clean images wrong for >95% of models, (label -> what the models say):", [(f"{a}->{b}", c) for (a, b), c in top], "total", int(m.sum()))
json.dump({"n_models": n_m, "wrong95": int(rar), "right95": int(mos), "contested": int(con)}, open("artifacts/headroom/omp_all_models_agreement.json", "w"))
