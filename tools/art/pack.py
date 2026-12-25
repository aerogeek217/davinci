import numpy as np, json, os, qrcode
A='art/'
names=[n for n in ['pilot','skull','transi','theodoric','rhino_l','hermanubis','hermes','penelope'] if os.path.exists(f'dl/scan/{n}.npz')]
import fast_simplification as fs
tgt={'pilot':17000,'skull':15000,'transi':21000,'theodoric':19000,'rhino_l':12000,'hermanubis':13000,'hermes':13000,'penelope':13000}
blob=b'';idx={}
for n in names:
    d=np.load(f'dl/scan/{n}.npz'); P=d['P'].astype(np.float32);F=d['F'].astype(np.uint32)
    for k in range(4):
        if len(F)<=tgt[n]*1.08: break
        P,F=fs.simplify(P,F,target_count=tgt[n],agg=7+k)
    P=np.asarray(P,float);F=np.asarray(F).astype(int)
    lo,hi=P.min(0),P.max(0); c=(lo+hi)/2; s=(hi-lo).max()/2
    A_,B_,C_=P[F[:,0]],P[F[:,1]],P[F[:,2]]; fn=np.cross(B_-A_,C_-A_); vn=np.zeros_like(P); [np.add.at(vn,F[:,i],fn) for i in range(3)]; vn/=np.linalg.norm(vn,axis=1)[:,None]+1e-12
    # reorder vertices by first use for the cache
    u,first=np.unique(F.ravel(),return_index=True); o=u[np.argsort(first)]; mp=np.full(len(P),-1); mp[o]=np.arange(len(o)); P,vn,F=P[o],vn[o],mp[F]
    q=np.round((P-c)/s*32767).astype('<i2'); m=np.round(vn*127).astype('i1'); wide=len(P)>65535
    m=np.concatenate([m,np.zeros((len(m),1),'i1')],1); q=np.concatenate([q,np.zeros((len(q),1),'<i2')],1)
    f=F.astype('<u4' if wide else '<u2').tobytes(); e=lambda b:b+b'\0'*(-len(b)%4)
    r={'o':len(blob),'v':len(P),'i':F.size,'c':[round(float(x),4) for x in c],'s':round(float(s),5),'lo':[round(float(x),3) for x in lo],'hi':[round(float(x),3) for x in hi]}
    blob+=e(q.tobytes())+e(m.tobytes())+e(f); idx[n]=r; print(n,len(P),len(F),wide)
open(A+'sculpture.bin','wb').write(blob)
st={}; b2=b''
for k in ['mona','self','vitr','adam']:
    a=np.load(f'dl/st_{k}.npy'); st[k]=[len(b2),round(float(a[-1,0]),4)]; p=a[:-1]; b2+=np.concatenate([np.round(p[:,:2]*65535),np.round(p[:,2:]*65535)],1).astype('<u2').tobytes()
open(A+'flock.bin','wb').write(b2)
q=qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M,border=0); q.add_data("You held still long enough to read a flock of birds. Leonardo used to buy caged birds just to let them go."); q.make(); M=np.array(q.get_matrix(),int); print('qr',M.shape,M.sum())
json.dump({'mesh':idx,'flock':st,'n':8192,'qr':[''.join(map(str,r)) for r in M]},open(A+'index.json','w'),separators=(',',':')); print(len(blob),len(b2))
