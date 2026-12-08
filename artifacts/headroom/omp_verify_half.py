import os, sys, time, json
os.environ["CUDA_VISIBLE_DEVICES"]="-1"; os.environ["TF_CPP_MIN_LOG_LEVEL"]="3"
import numpy as np
sys.path.insert(0,"notebooks"); sys.path.insert(0,"artifacts/headroom")
import project1_utils as p1
X,labels=p1.load_dataset(); y=p1.label_indices(labels); tr,va,te,th=p1.load_split(); yv=y[va]
bm=p1.band_masks(p1.compute_line_ratio(X[va]),th)
# 1. accuracies recomputed from saved validation predictions
def acc(run): 
    d=np.load(f"artifacts/headroom/runs/{run}.npz"); k=[k for k in d.files if 'val_pred' in k][0]; p=d[k].astype(int); assert len(p)==len(yv); return (p==yv).mean()*100, p
base=[ (np.load(f"artifacts/runs/s5_5g_reh_kd1_w24_s{s}.npz")["val_preds"].astype(int)==yv).mean()*100 for s in range(5)]
for v in ("hr_half","hr_half_w20"):
    a=[acc(f"{v}_s{s}")[0] for s in range(5)]; d=np.array(a)-np.array(base)
    print(f"{v}: {np.mean(a):.2f} ± {np.std(a,ddof=1):.2f} | paired vs base {d.mean():+.2f} ± {d.std(ddof=1)/np.sqrt(5):.2f} | per seed {np.round(d,2)}")
print(f"base: {np.mean(base):.2f} ± {np.std(base,ddof=1):.2f}")
_,p0=acc("hr_base_s0"); print("worker's base s0 equals saved rehearsal s0:", int((p0==np.load('artifacts/runs/s5_5g_reh_kd1_w24_s0.npz')['val_preds']).sum()), "of", len(yv))
# 2. point symmetry of the autocorrelation map on all training+validation images
tv=np.concatenate([tr,va]); Z=X[tv].astype(np.float64); E=np.expm1(6*Z); E[:,16,16]=0
A=np.real(np.fft.ifft2(np.roll(E,(-16,-16),(1,2)))); A=np.roll(A,(16,16),(1,2))
idx=(32-np.arange(32))%32; M=A[:,idx][:,:,idx]
print("max |a[r,c] - a[32-r,32-c]| over %d images: %.2e (max |a| %.2e)" % (len(tv), np.abs(A-M).max(), np.abs(A).max()))
rows_needed=set(range(17)); covered=rows_needed|{(32-r)%32 for r in rows_needed}; print("rows 0..16 and their mirrors cover all 32 rows:", covered==set(range(32)))
# 3. independent timing, interleaved, CPU, batch 1024, validation inputs
import tensorflow as tf, keras, hr_lib
ms={}
names={"base":"models/headroom_hr_base_s0.keras","half":"models/headroom_hr_half_s0.keras","half_w20":"models/headroom_hr_half_w20_s0.keras","submitted":"s4126139_project1_model.keras"}
fns={}
for n,pth in names.items():
    try: m=keras.models.load_model(pth)
    except Exception as e: print("skip",n,type(e).__name__, str(e)[:80]); continue
    f=tf.function(lambda b,m=m:m(b,training=False),input_signature=[tf.TensorSpec((None,32,32,1),tf.float32)],jit_compile=False)
    def pf(x,f=f): return np.concatenate([f(x[i:i+1024]).numpy() for i in range(0,len(x),1024)]).argmax(1)
    fns[n]=(m,pf)
Xv=X[va].astype(np.float32)[...,None]
for n,(m,pf) in fns.items():
    for _ in range(3): pr=pf(Xv)
    print(n, "params", int(sum(np.prod(w.shape) for w in m.trainable_weights)), "val acc %.2f" % ((pr==yv).mean()*100), "output of first conv input:", [l.output.shape for l in m.layers if 'coord' in l.name.lower()][:1])
T={n:[] for n in fns}; order=list(fns)
for r in range(21):
    for n in (order if r%2==0 else order[::-1]):
        t=time.perf_counter(); fns[n][1](Xv); T[n].append((time.perf_counter()-t)*1000/len(Xv))
for n in order: 
    a=np.array(T[n]); print(f"{n:10s} median {np.median(a):.4f} ms/img IQR {np.percentile(a,75)-np.percentile(a,25):.4f}")
print("ratio half/base %.3f ; half_w20/base %.3f ; load %s" % (np.median(T['half'])/np.median(T['base']), np.median(T['half_w20'])/np.median(T['base']), os.getloadavg()))
