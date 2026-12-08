import os, sys, time
os.environ["CUDA_VISIBLE_DEVICES"]="-1"; os.environ["TF_CPP_MIN_LOG_LEVEL"]="3"
import numpy as np
sys.path.insert(0,"notebooks"); sys.path.insert(0,"artifacts/headroom")
import project1_utils as p1, tensorflow as tf, keras, hr_lib
X,labels=p1.load_dataset(); tr,va,te,th=p1.load_split(); Xt=X[tr][:4096].astype(np.float32)[...,None]
fns={}
for n,pth in {"base":"models/headroom_hr_base_s0.keras","half":"models/headroom_hr_half_s0.keras","half_w20":"models/headroom_hr_half_w20_s0.keras"}.items():
    m=keras.models.load_model(pth)
    fns[n]=tf.function(lambda b,m=m:m(b,training=False),input_signature=[tf.TensorSpec((None,32,32,1),tf.float32)],jit_compile=False)
print("batch | ms per CALL base / half / half_w20 | ratio half/base")
for bs in (1,2,4,8,16,32,64,256,1024):
    reps=400 if bs<=16 else (100 if bs<=64 else 30)
    xb=[Xt[i*bs%3000:(i*bs%3000)+bs] for i in range(8)]
    T={n:[] for n in fns}
    for n,f in fns.items():
        for _ in range(20): f(xb[0]).numpy()
    for r in range(reps):
        for n in (list(fns) if r%2==0 else list(fns)[::-1]):
            t=time.perf_counter(); fns[n](xb[r%8]).numpy(); T[n].append((time.perf_counter()-t)*1000)
    med={n:np.median(v) for n,v in T.items()}
    print(f"{bs:5d} | {med['base']:.3f} / {med['half']:.3f} / {med['half_w20']:.3f} | {med['half']/med['base']:.2f} | per image base {med['base']/bs:.4f} half {med['half']/bs:.4f}")
print("load", os.getloadavg())
