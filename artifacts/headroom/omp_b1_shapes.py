import os, sys, time
os.environ["CUDA_VISIBLE_DEVICES"]="-1"; os.environ["TF_CPP_MIN_LOG_LEVEL"]="3"
import numpy as np
sys.path.insert(0,"notebooks"); sys.path.insert(0,"artifacts/headroom")
import tensorflow as tf, keras, hr_lib
def build(H, crop_kind="cropping2d", w=24):
    inp=keras.Input((32,32,1)); x=hr_lib.SpectralInverse2D()(inp) if True else inp
    if H<32:
        if crop_kind=="cropping2d": x=keras.layers.Cropping2D(((0,32-H),(0,0)))(x)
    x=keras.layers.Normalization(axis=None, mean=0.0, variance=1.0)(x)
    # coordinates: constant 3 channels (zero-cost stand-in with the same shapes)
    x=keras.layers.Concatenate()([x, keras.layers.Cropping2D(((0,32-H),(0,0)))(keras.layers.Concatenate()([inp,inp,inp])) if H<32 else keras.layers.Concatenate()([inp,inp,inp])])
    for st,(n,ch) in enumerate([(2,w),(2,2*w),(1,4*w)],1):
        for _ in range(n): x=keras.layers.Conv2D(ch,3,padding="same",activation="relu")(x)
        if st<3: x=keras.layers.MaxPooling2D(2)(x)
    x=keras.layers.GlobalAveragePooling2D()(x); out=keras.layers.Dense(9,activation="softmax")(x)
    return keras.Model(inp,out)
rng=np.random.default_rng(0); xs=[rng.random((1,32,32,1),dtype=np.float32) for _ in range(8)]; xb=rng.random((1024,32,32,1),dtype=np.float32)
fns={}
for H in (32,20,18,17,16):
    m=build(H); fns[H]=tf.function(lambda b,m=m:m(b,training=False),input_signature=[tf.TensorSpec((None,32,32,1),tf.float32)],jit_compile=False)
    for _ in range(30): fns[H](xs[0]).numpy()
    fns[H](xb).numpy()
T={H:[] for H in fns}; TB={H:[] for H in fns}
for r in range(600):
    for H in (list(fns) if r%2==0 else list(fns)[::-1]):
        t=time.perf_counter(); fns[H](xs[r%8]).numpy(); T[H].append((time.perf_counter()-t)*1000)
for r in range(15):
    for H in (list(fns) if r%2==0 else list(fns)[::-1]):
        t=time.perf_counter(); fns[H](xb).numpy(); TB[H].append((time.perf_counter()-t)*1000/1024)
for H in fns: print(f"rows {H:2d}: batch-1 median {np.median(T[H]):.3f} ms (p90 {np.percentile(T[H],90):.3f}) | batch-1,024 {np.median(TB[H]):.4f} ms/img")
print("load", os.getloadavg())
