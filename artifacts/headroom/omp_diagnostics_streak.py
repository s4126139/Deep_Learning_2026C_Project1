import os, sys, json, math
os.environ["CUDA_VISIBLE_DEVICES"]="-1"; os.environ["TF_CPP_MIN_LOG_LEVEL"]="3"
import numpy as np, tensorflow as tf, keras
from pathlib import Path
ROOT=Path('.').resolve(); sys.path.insert(0,str(ROOT/'notebooks')); import project1_utils as p1
src=open('report/distillation_figure/build.py').read(); a=src.index('@keras.saving.register_keras_serializable'); b=src.index('# Copied verbatim from Cell 1')
exec(src[a:b])
X,labels=p1.load_dataset(); y=p1.label_indices(labels); tr,va,te,th=p1.load_split()
lr=p1.compute_line_ratio(X)
# best angle per image
yy,xx=np.mgrid[0:32,0:32]; dx=xx-16; dy=16-yy; r2=dx*dx+dy*dy; ring=(r2>=4)&(r2<=196); rad_i=np.rint(np.sqrt(r2)).astype(int)
angles=np.arange(0,180,2.0); W_on=[];W_off=[];D=[]
for ang in angles:
    t=np.radians(ang); d=np.abs(-np.sin(t)*dx+np.cos(t)*dy); D.append(d)
    on=ring&(d<=1+1e-9); off=ring&(d>=3-1e-9); W_on.append(on.ravel()/on.sum()); W_off.append(off.ravel()/off.sum())
W_on=np.array(W_on);W_off=np.array(W_off);D=np.array(D)
F=X.reshape(len(X),-1).astype(np.float64); R=(F@W_on.T)/(F@W_off.T+1e-8); best=R.argmax(1); assert np.allclose(R.max(1),lr)
def remove_line(imgs, bidx, width=1.5):
    out=imgs.copy()
    for n in range(len(imgs)):
        d=D[bidx[n]]; im=out[n]
        for r in range(1,23):
            sel=(rad_i==r)
            on=sel&(d<=width); off=sel&(d>=3)
            if on.any() and off.any(): im[on]=np.median(im[off])
    return out
m=keras.models.load_model('models/step5_s5_5g_reh_kd1_w24_s0.keras')
def pred(x):
    f=tf.function(lambda b:m(b,training=False),input_signature=[tf.TensorSpec((None,32,32,1),tf.float32)])
    return np.concatenate([f(x[i:i+1024,...,None]).numpy() for i in range(0,len(x),1024)])
Xv=X[va]; yv=y[va]; bm=p1.band_masks(lr[va],th)
def rep(name,P):
    p=P.argmax(1); s=f"{name:34s} all {100*(p==yv).mean():6.2f}"
    for k in ('clean','transition','streak'): s+=f" | {k} {100*(p==yv)[bm[k]].mean():6.2f} (n={bm[k].sum()})"
    print(s); return p
P0=pred(Xv); p0=rep('baseline (reh student s0)',P0)
for w in (1.0,1.5,2.5):
    Xr=remove_line(Xv,best[va],w); Pr=pred(Xr); pr=rep(f'line removed, width {w}',Pr)
    mix=np.where((lr[va]>th['transition_low'])[:,None],Pr,P0); rep(f'  removed only if > t_low, w {w}',mix)
# oracle decomposition
err=(p0!=yv); print('errors', err.sum(), {k:int(err[bm[k]].sum()) for k in bm})
n=len(yv); print('if clean band perfect: %.2f | if clean+transition perfect: %.2f | if streak at 100: %.2f' % (100*(n-err[~bm['clean']].sum())/n, 100*(n-err[bm['streak']].sum())/n, 100*(n-err[~bm['streak']].sum())/n))
# structure test on above-tau images (train+val), 5-fold CV
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import cross_val_predict, StratifiedKFold
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
tv=np.concatenate([tr,va]); s=tv[lr[tv]>th['tau']]; print('above-tau images in train+val:', len(s))
Xs=X[s].astype(np.float64); ys=y[s]
E6=np.expm1(6*Xs)
Xrm=remove_line(X[s],best[s],1.5).astype(np.float64)
def radial(img):
    return np.array([[im[rad_i==r].mean() for r in range(1,16)] for im in img])
feats={
 'angle+ratio+means (5 feats)': np.c_[np.sin(2*np.radians(angles[best[s]])),np.cos(2*np.radians(angles[best[s]])),lr[s],Xs.mean((1,2)),Xs.std((1,2))],
 'raw pixels (1024)': Xs.reshape(len(s),-1),
 'decompressed pixels': (E6/np.linalg.norm(E6.reshape(len(s),-1),axis=1)[:,None,None]).reshape(len(s),-1),
 'line-removed pixels': Xrm.reshape(len(s),-1),
 'line-removed radial profile (15)': radial(Xrm),
}
cv=StratifiedKFold(5,shuffle=True,random_state=0)
for k,Fm in feats.items():
    for nm,clf in (('logreg',make_pipeline(StandardScaler(),LogisticRegression(max_iter=300,C=0.1))),('forest',RandomForestClassifier(300,random_state=0,n_jobs=-1))):
        pp=cross_val_predict(clf,Fm,ys,cv=cv); acc=(pp==ys).mean(); se=math.sqrt(acc*(1-acc)/len(ys))
        print(f'  CV above-tau | {k:34s} {nm:7s} {100*acc:5.2f}% ± {100*se:.2f} (chance {100*np.bincount(ys).max()/len(ys):.2f} majority, 11.11 uniform)')
# the submitted-pipeline model on line-removed streak images: is there a class pattern under the streak?
sv=bm['streak']; print('val above-tau: model on originals %.2f, on line-removed %.2f, n=%d' % (100*(p0==yv)[sv].mean(), 100*(pred(remove_line(Xv[sv],best[va][sv],1.5)).argmax(1)==yv[sv]).mean(), sv.sum()))
