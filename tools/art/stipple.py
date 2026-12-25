import numpy as np, cv2, sys
from scipy.spatial import cKDTree
N=8192; key=sys.argv[1]; rng=np.random.default_rng(7)
def rd(f): return cv2.imread(f'dl/{f}.jpg',0)
def cr(g,b): H,W=g.shape; return g[int(b[1]*H):int(b[3]*H),int(b[0]*W):int(b[2]*W)]
S={'mona':('monalisa',(.24,.08,.80,.56),'mona'),'adam':('adam',(.24,.22,.66,.62),None),'ermine':('ermine',(.05,.05,.98,.92),None),'self':('selfp',(.06,.10,.96,.95),None),'vitr':('vitruvian',(.05,.10,.95,.84),None)}
f,b,_=S[key]; g=cr(rd(f),b); W=520; g=cv2.resize(g,(W,int(W*g.shape[0]/g.shape[1])),interpolation=cv2.INTER_AREA)
if key in('self','vitr'):
    g=g.astype(np.float32); bg=cv2.GaussianBlur(g,(0,0),40); g=np.clip((g-bg)*4.2+232,0,255).astype(np.uint8)
if key=='mona':
    g=g.astype(np.float32); hp=g-cv2.GaussianBlur(g,(0,0),26); g=np.clip(g*.62+hp*1.9+52,0,255).astype(np.uint8)
g=cv2.createCLAHE(2.6,(5,5)).apply(g).astype(np.float32)/255; lo,hi=np.percentile(g,[2,97]); g=np.clip((g-lo)/(hi-lo),0,1)
d=(1-g)**1.5
if key=='mona':
    # let the landscape fall away so the face carries
    H=g.shape[0]; yy,xx=np.mgrid[0:H,0:W]; e=np.exp(-(((xx/W-.5)/.46)**4+((yy/H-.60)/.62)**8)); d*=.05+.95*e
if key=='ermine':
    d=np.where(g<.10,.30,d); 
if key=='self':
    I=cv2.imread('dl/selfp.jpg').astype(np.float32); I=cv2.medianBlur(I.astype(np.uint8),7).astype(np.float32); G=I[...,1]*.6+I[...,0]*.4; G=G[int(b[1]*G.shape[0]):int(b[3]*G.shape[0]),int(b[0]*G.shape[1]):int(b[2]*G.shape[1])]; H=d.shape[0]; G=cv2.resize(G,(W,H),interpolation=cv2.INTER_AREA)
    t=np.clip((cv2.GaussianBlur(G,(0,0),46)-cv2.GaussianBlur(G,(0,0),1.6))/34,0,1.2); br=np.clip((cv2.GaussianBlur(G,(0,0),90)-cv2.GaussianBlur(G,(0,0),9))/40,0,1); ln=np.clip((cv2.GaussianBlur(G,(0,0),7)-cv2.GaussianBlur(G,(0,0),1.1))/13,0,1); d=np.clip(t*.42+br*.30+ln*.34-.17,0,.8)
    yy,xx=np.mgrid[0:H,0:W]; X_=xx/W; Y_=yy/H; e=1/(1+np.exp((np.hypot((X_-.49)/.44,(Y_-.44)/.43)-.93)*22)); f=np.exp(-(((X_-.66)/.26)**4+((Y_-.28)/.20)**4)); d*=e*(1.35-.62*f); d=np.clip(d,0,.75)
if key=='vitr':
    H=d.shape[0]; yy,xx=np.mgrid[0:H,0:W]; d*=((yy/H>.03)&(yy/H<.865))
d=np.clip(d-.06,0,1); d=(d**1.35 if key=='self' else d*d)+(.00012 if key in('self','vitr') else .0006); H=g.shape[0]; w=d.ravel(); yy,xx=np.mgrid[0:H,0:W]; X=np.stack([xx.ravel(),yy.ravel()],1).astype(np.float32)
P=X[rng.choice(len(X),N,replace=False,p=w/w.sum())]+rng.random((N,2))
for it in range(22):
    _,i=cKDTree(P).query(X,workers=1); s=np.bincount(i,w,N)+1e-9; P=np.stack([np.bincount(i,w*X[:,0],N)/s,np.bincount(i,w*X[:,1],N)/s],1)
r=np.sqrt(np.bincount(i,minlength=N)); r=np.clip(.55+.45*(np.bincount(i,w,N)/np.maximum(1,np.bincount(i,minlength=N))),.4,1)
# order along a hilbert-ish path so pictures morph without crossing the whole sky
q=(P/[W,H]*63).astype(int); def_=np.array([sum((((a>>k)&1)<<(2*k+1))|(((c>>k)&1)<<(2*k)) for k in range(6)) for a,c in q]); o=np.argsort(def_); P=P[o]; r=r[o]
out=np.stack([P[:,0]/W,P[:,1]/H,r],1); np.save(f'dl/st_{key}.npy',np.concatenate([out,[[W/H,0,0]]]))
im=np.full((H*2,W*2),238,np.uint8)
for (x,y),k in zip(P,r): cv2.circle(im,(int(x*2),int(y*2)),int(1+2.1*k),25,-1,cv2.LINE_AA)
cv2.imwrite(f'prev/st_{key}.png',cv2.resize(im,(W*600//H,600),interpolation=cv2.INTER_AREA))
