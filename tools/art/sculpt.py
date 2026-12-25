import numpy as np, sys
from skimage.measure import marching_cubes
from scipy import ndimage as nd
def grid(lo,hi,h):
    ax=[np.arange(lo[i],hi[i]+h,h,dtype=np.float32) for i in range(3)]; return np.stack(np.meshgrid(*ax,indexing='ij'),-1)
L=lambda a:np.sqrt((a*a).sum(-1))
def ell(p,c,r): q=(p-np.float32(c)); r=np.float32(r); k0=L(q/r); k1=L(q/(r*r))+1e-6; return k0*(k0-1)/k1
def cap(p,a,b,r0,r1): a=np.float32(a);b=np.float32(b); ba=b-a; h=np.clip(((p-a)@ba)/(ba@ba),0,1); return L(p-a-h[...,None]*ba)-(r0+(r1-r0)*h)
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def U(k,*s):
    r=s[0]
    for x in s[1:]: r=smin(r,x,k)
    return r
def noise(p,f,seed=0):
    rng=np.random.default_rng(seed); s=0
    for i in range(5):
        d=rng.normal(size=3); d/=np.linalg.norm(d); s=s+np.sin((p@np.float32(d))*f*(.7+.6*rng.random())+rng.random()*6.28)
    return s/5
def pilot():
    p=grid((-.72,-.10,-1.80),(.72,.98,2.24),.0125); ax=p.copy(); ax[...,0]=np.abs(ax[...,0])
    # head, looking ahead: face towards -z, chin down
    hd=np.float32([0,.60,-1.10]); q=p-hd; a=.42; c,s=np.cos(a),np.sin(a); q=np.stack([q[...,0],c*q[...,1]-s*q[...,2],s*q[...,1]+c*q[...,2]],-1); qa=q.copy(); qa[...,0]=np.abs(qa[...,0])
    head=U(.03,ell(q,(0,.03,.02),(.118,.135,.148)),ell(q,(0,-.055,-.055),(.082,.085,.085)),ell(qa,(.05,-.02,-.095),(.04,.032,.035)))
    head=U(.018,head,cap(q,(0,.015,-.135),(0,-.035,-.172),.012,.021),ell(q,(0,.035,-.125),(.085,.017,.026)))
    head=smax(head,-ell(qa,(.042,.008,-.146),(.026,.017,.022)),.012); head=U(.008,head,ell(qa,(.042,.006,-.128),(.017,.015,.015)))
    head=U(.012,head,ell(qa,(.120,-.005,.02),(.012,.034,.022)))
    fr=.006*np.sin(q[...,0]*160+6*np.sin(q[...,1]*30)); beard=U(.04,ell(q,(0,-.115,-.10),(.072,.055,.06)),cap(q,(0,-.13,-.12),(0,-.235,-.105),.052,.016))+fr
    must=cap(qa,(.004,-.052,-.150),(.055,-.078,-.125),.014,.006)+fr*.5
    head=U(.012,head,beard,must)
    capv=U(.05,ell(q,(0,.115,.035),(.150,.062,.158)),ell(q,(.07,.13,.10),(.13,.052,.12)))+.007*np.sin(np.arctan2(q[...,0],q[...,2]-.03)*14)
    band=smax(ell(q,(0,.055,.02),(.138,.10,.166)),np.abs(q[...,1]-.072)-.026,.012); hair=ell(q,(0,-.02,.085),(.126,.13,.10))+fr
    head=U(.012,head,hair,band,capv)
    neck=cap(p,(0,.42,-.90),(0,.55,-1.04),.085,.078)
    # doublet with quilting and gathered folds
    torso=U(.09,cap(p,(0,.36,-.74),(0,.34,-.30),.205,.200),cap(p,(0,.33,-.30),(0,.27,.16),.185,.165),ell(ax,(.13,.38,-.72),(.13,.12,.17)))
    torso=torso+.010*np.sin(p[...,2]*46+2.2*np.sin(p[...,0]*9))*np.clip((p[...,2]+.2)*2.2,0,1)+.0035*np.abs(np.sin(p[...,0]*52))
    skirt=cap(p,(0,.27,.16),(0,.24,.50),.180,.232)+.016*np.sin(np.arctan2(p[...,0],p[...,1]-.25)*15); skirt=smax(skirt,p[...,2]-.47,.02)
    belt=smax(cap(p,(0,.30,.08),(0,.27,.17),.186,.184),np.abs(p[...,2]-.125)-.028,.01)
    col=smax(L((p-np.float32([0,.47,-.955]))*np.float32([1,1,1.9]))-.128,-(p[...,2]+1.02),.02)+.008*np.sin(np.arctan2(p[...,0],p[...,1]-.47)*18)
    body=U(.02,torso,skirt,belt,col)
    puff=U(.05,ell(ax,(.275,.40,-.86),(.115,.115,.155)),ell(ax,(.355,.36,-1.02),(.092,.092,.125))); puff=puff+.013*np.sin(np.arctan2(p[...,1]-.38,ax[...,0]-.31)*9+p[...,2]*7)
    fore=cap(ax,(.385,.33,-1.10),(.372,.335,-1.46),.068,.040)+.004*np.sin(p[...,2]*70); cuff=smax(cap(ax,(.374,.335,-1.40),(.372,.335,-1.47),.056,.058),np.abs(p[...,2]+1.44)-.03,.01)
    hand=U(.02,ell(ax,(.366,.345,-1.52),(.034,.048,.050)))
    for i in range(4):
        y=.375-.024*i; hand=U(.008,hand,cap(ax,(.385,y,-1.535),(.372,y,-1.588),.0135,.0125),cap(ax,(.372,y,-1.588),(.336,y-.002,-1.578),.0125,.0115))
    hand=U(.012,hand,cap(ax,(.345,.372,-1.50),(.332,.395,-1.555),.015,.012))
    arm=U(.03,puff,fore); arm=U(.008,arm,cuff,hand)
    leg=U(.05,cap(ax,(.105,.235,.36),(.150,.215,.95),.118,.082),cap(ax,(.150,.215,.95),(.160,.225,1.22),.080,.073),cap(ax,(.160,.225,1.22),(.165,.190,1.70),.071,.042)); leg=leg+.0035*np.sin(p[...,2]*60)*np.clip((p[...,2]-.8)*3,0,1)*np.clip((1.15-p[...,2])*4,0,1)
    boot=U(.03,ell(ax,(.166,.180,1.76),(.050,.055,.075)),cap(ax,(.166,.150,1.80),(.168,.010,1.90),.045,.026),cap(ax,(.168,.02,1.89),(.170,-.05,1.93),.024,.010)); cu=smax(cap(ax,(.163,.20,1.52),(.165,.19,1.62),.066,.060),np.abs(p[...,2]-1.57)-.05,.01)+.004*np.sin(np.arctan2(p[...,1]-.2,ax[...,0]-.164)*10)
    leg=U(.02,leg,boot); leg=U(.006,leg,cu)
    d=U(.03,body,neck); d=U(.014,d,arm,leg); d=U(.012,d,head); return p,d
def skull():
    p=grid((-1.05,-1.35,-1.35),(1.05,1.15,1.35),.0185); a=p.copy(); a[...,0]=np.abs(a[...,0]) # face looks along +z
    cr=U(.16,ell(p,(0,.28,-.18),(.74,.74,.98)),ell(p,(0,.30,.28),(.60,.56,.58)),ell(a,(.38,.18,-.48),(.36,.44,.46)))
    cr=smax(cr,-ell(a,(.92,-.02,.32),(.27,.44,.42)),.10) # temple
    face=U(.10,ell(p,(0,-.22,.52),(.40,.42,.36)),ell(p,(0,-.52,.62),(.31,.22,.28)))
    brow=U(.06,cap(a,(.10,.12,.86),(.46,.14,.68),.085,.075)); chk=U(.07,cap(a,(.30,-.22,.72),(.60,-.14,.48),.10,.085),cap(a,(.60,-.14,.48),(.72,-.08,.02),.062,.052)); orb_o=cap(a,(.54,.10,.60),(.58,-.12,.52),.065,.06)
    s=U(.07,cr,face); s=U(.05,s,brow,chk,orb_o)
    s=smax(s,-ell(a,(.295,-.035,.84),(.190,.165,.34)),.045)
    nose=U(.03,ell(a,(.062,-.30,.95),(.072,.13,.22)),ell(p,(0,-.20,.95),(.06,.12,.20))); s=smax(s,-nose,.025); s=U(.02,s,cap(p,(0,.03,.88),(0,-.13,.985),.048,.036),cap(p,(0,-.26,.86),(0,-.42,.90),.012,.02))
    s=smax(s,-ell(p,(0,.27,-.14),(.64,.64,.88)),.03); s=smax(s,-ell(p,(0,-.52,-.28),(.22,.30,.26)),.05)
    # jaw
    j=U(.05,cap(a,(0,-1.02,.70),(.34,-.94,.52),.115,.10),cap(a,(.34,-.94,.52),(.57,-.70,.06),.095,.085),ell(a,(.575,-.50,.06),(.055,.36,.17)),cap(a,(.60,-.30,-.05),(.62,-.17,-.06),.06,.06),cap(a,(.58,-.26,.17),(.57,-.13,.20),.05,.03),ell(p,(0,-1.08,.74),(.15,.09,.10)),cap(a,(0,-.90,.74),(.32,-.86,.52),.085,.075),ell(a,(.44,-.80,.34),(.10,.13,.24)))
    s=U(.012,s,j)
    for i in range(7):
        t=(i+.5)/7; ang=t*1.35; x=.335*np.sin(ang); z=.44+.40*np.cos(ang); r=.047+.012*t; h=.085-.02*t
        s=U(.004,s,smax(ell(a,(x,-.652,z),(r*.98,h*1.12,r*.8)),-(p[...,1]+.713),.008),smax(ell(a,(x*.97,-.785,z-.015),(r*.92,h*1.05,r*.78)),p[...,1]+.728,.008))
    s=s+.005*noise(p,14,3)
    return p,s
def mesh(p,d,h,iters=1):
    d=nd.gaussian_filter(d,.45); v,f,n,_=marching_cubes(d,0,spacing=(h,)*3); v+=p[0,0,0]; return v,f
import fast_simplification as fs
which=sys.argv[1]; p,d={'pilot':pilot,'skull':skull}[which](); h={'pilot':.0125,'skull':.0185}[which]; v,f=mesh(p,d,h)
P,F=fs.simplify(v.astype(np.float32),f[:,::-1].astype(np.uint32),target_count={'pilot':26000,'skull':20000}[which],agg=3); print(which,len(v),len(P),len(F)); np.savez(f'dl/scan/{which}.npz',P=P,F=F)
