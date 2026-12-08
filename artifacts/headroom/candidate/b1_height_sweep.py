"""Batch-1 CPU latency of the two stage-1 convolutions alone (24 channels, 3 x 3, same padding) against the map height (random weights, 400 interleaved calls). Writes b1_height_sweep.json."""
import os, sys, time
os.environ["CUDA_VISIBLE_DEVICES"]="-1"; os.environ["TF_CPP_MIN_LOG_LEVEL"]="3"
import numpy as np, tensorflow as tf, keras
def build(rows):
    inp=keras.Input((rows,32,4)); x=inp
    for _ in range(2): x=keras.layers.Conv2D(24,3,padding="same",activation="relu")(x)
    return keras.Model(inp,x)
rng=np.random.default_rng(0); fns={}; xs={}
hs=list(range(15,25))+[28,32]
for h in hs:
    keras.utils.set_random_seed(0); m=build(h)
    fns[h]=tf.function(lambda b,m=m:m(b,training=False),input_signature=[tf.TensorSpec((None,h,32,4),tf.float32)],jit_compile=False)
    xs[h]=rng.random((1,h,32,4),dtype=np.float32)
    for _ in range(30): fns[h](xs[h]).numpy()
t={h:[] for h in hs}
for i in range(400):
    for h in (hs if i%2==0 else hs[::-1]):
        t0=time.perf_counter(); fns[h](xs[h]).numpy(); t[h].append((time.perf_counter()-t0)*1000)
import json; json.dump({"two_stage1_convs_batch1_median_ms": {h: float(np.median(t[h])) for h in hs}, "loadavg": list(os.getloadavg()), "tf": tf.__version__}, open("artifacts/headroom/candidate/b1_height_sweep.json", "w"), indent=1); print("two stage-1 convs only, batch 1, median ms:", "  ".join(f"{h}:{np.median(t[h]):.3f}" for h in hs))
print("load", os.getloadavg())
