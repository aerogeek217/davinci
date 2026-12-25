import numpy as np,json
A='art/'
st={}; b2=b''
for k in ['mona','self','vitr','adam']:
    a=np.load(f'dl/st_{k}.npy'); st[k]=[len(b2),round(float(a[-1,0]),4)]; p=a[:-1]; b2+=np.concatenate([np.round(p[:,:2]*65535),np.round(p[:,2:]*65535)],1).astype('<u2').tobytes()
open(A+'flock.bin','wb').write(b2)
x=json.load(open(A+'index.json')); x['flock']=st; json.dump(x,open(A+'index.json','w'),separators=(',',':')); print(len(b2),st)
