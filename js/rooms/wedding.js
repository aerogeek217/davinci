// Between a teapot and a horse.
// A plain where everything has a place, and where you're standing is what you are. Nine things live on it. Between any of them is everything in between.
// All nine are one net of points, pulled into nine shapes (art/wedding/things.json), so halfway from a teapot to a horse is a real shape with a surface you could knock on.
// Shadows don't change. They remember what somebody set out as.
import * as THREE from '../lib/three.module.js';
import { V } from '../build.js';
import { ink } from '../ink.js';
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); }, ss = (a, b, x) => smooth((x - a) / (b - a)), lerp = (a, b, k) => a + (b - a) * k, bell = x => x <= 0 || x >= 1 ? 0 : Math.sin(x * Math.PI) ** 2;

// ---- the map
export const WHO = ['teapot', 'horse', 'swan', 'whale', 'chair', 'church', 'pear', 'boat', 'elephant'];
const [TEAPOT, HORSE, SWAN, WHALE, CHAIR, CHURCH, PEAR, BOAT, ELEPHANT] = WHO.map((_, i) => i), N = 9;
const HOME = [[-76, 0], [76, 0], [-4, -52], [-80, -60], [6, 58], [50, -60], [-46, 38], [-42, -70], [60, 56]];
const EX = 112, Z0 = -84, Z1 = 82; // where the map stops
// x, z, how high, how wide
const HILLS = [[-76, 0, 7, 21], [76, 0, 8, 22], [-4, -52, -7, 9.5], [-84, -64, -17, 25], [6, 58, 5, 17], [50, -60, 10, 19], [-46, 38, 5, 13], [-42, -74, -14, 19], [60, 56, 8, 21], [20, -30, 3.5, 13], [-86, 52, 5, 17], [96, -34, 6, 16], [26, 26, 2.4, 11]];
const LIVE = 8;
const f1 = x => { const s = String(x); return /[.e]/.test(s) ? s : s + '.'; };
const HGT = `uniform vec4 uHill[${LIVE}],uWalk,uFlat;uniform float uWalkR;
vec3 gs(vec2 p,vec4 h){vec2 d=p-h.xy;float s=h.w*h.w,g=h.z*exp(-dot(d,d)/(2.*s));return vec3(g,-d/s*g);}
float edge_(vec2 p){return max(abs(p.x)-${f1(EX)},max(p.y-${f1(Z1)},${f1(Z0)}-p.y));}
float seg_(vec2 p){vec2 a=uWalk.xy,b=uWalk.zw-a;float t=clamp(dot(p-a,b)/max(dot(b,b),1e-3),0.,1.);return length(p-a-b*t);}
float new_(vec2 p){return 1.-smoothstep(uWalkR*.55,uWalkR,seg_(p));}
vec3 wild_(vec2 p){float a=p.y*.105+1.2,b=p.x*.085+.4,c=p.y*.047-p.x*.12;return vec3(2.4*(sin(a)*cos(b)+1.)+1.3*sin(c),-2.4*sin(a)*sin(b)*.085-1.3*cos(c)*.12,2.4*cos(a)*cos(b)*.105+1.3*cos(c)*.047);}
vec3 hgt(vec2 p){vec3 h=vec3(2.6+.8*sin(p.x*.031+1.)*cos(p.y*.037)+.5*sin(p.x*.067+p.y*.051+2.),.0248*cos(p.x*.031+1.)*cos(p.y*.037)+.0335*cos(p.x*.067+p.y*.051+2.),-.0296*sin(p.x*.031+1.)*sin(p.y*.037)+.0255*cos(p.x*.067+p.y*.051+2.));
  ${HILLS.map(h => `h+=gs(p,vec4(${h.map(f1).join(',')}));`).join('')}
  float o=smoothstep(-3.,9.,edge_(p));h=mix(h,vec3(.3,0.,0.),o);if(o>0.&&uWalkR>0.)h+=wild_(p)*o*new_(p);
  for(int i=0;i<${LIVE};i++)if(uHill[i].z!=0.)h+=gs(p,uHill[i]);if(uFlat.w>0.){vec2 d=p-uFlat.xy;float r2=dot(d,d)/324.,f=uFlat.w*exp(-r2*r2);h=vec3(mix(h.x,uFlat.z,f),h.yz*(1.-f)-(uFlat.z-h.x)*f*4.*r2/324.*d);}return h;}
`;
// what the brush for the things needs to know: one row of numbers each
const VAR = `#ifndef WVAR\n#define WVAR\nvarying vec3 vQa,vQb,vQc,vQd;uniform highp sampler2D tI;\nvec4 IT(int r,int c){return texelFetch(tI,ivec2(c,r),0);}\n#endif\n`;
const NT = 48, COLS = 15;

// ---- how each of the nine is decorated, drawn where it would be on the finished thing, so something in between carries a bit of both
const DECO = `
float gFace=0.;
float ln_(float d,float w){float a=fwidth(d)*.8+1e-4;return smoothstep(w+a,max(0.,w-a),abs(d))*smoothstep(1.2,.25,a/max(w,.02)*.35);}
float in_(float d){float a=fwidth(d)*.8+1e-4;return smoothstep(a,-a,d);}
float rep_(float x){return fract(x+.5)-.5;}
float seg2_(vec2 p,vec2 a,vec2 b){vec2 e=b-a;p-=a;return length(p-e*clamp(dot(p,e)/dot(e,e),0.,1.));}
void deco(int k,vec3 q,vec3 n,vec2 lm,float w,inout vec3 c,inout float ik){
  float body=1.-smoothstep(.0,.25,abs(lm.x)),fr=step(.3,lm.x),tl=step(.3,-lm.x);float a=0.;
  if(k==0){float r=length(q.xz);a=max(a,ln_(r-1.95,.05)*step(7.3,q.y)*body);float th=atan(q.z,q.x);
    a=max(a,(ln_(q.y-6.75,.05)+ln_(q.y-6.5,.03)+ln_(q.y-2.9,.05)+ln_(q.y-2.65,.03))*body);
    vec2 u=vec2(rep_(th*1.1141+.25)*r/1.1141,q.y-4.7);float an=atan(u.y,u.x),rr=length(u);float pet=rr-(.62+.26*cos(an*5.));float f=in_(pet)*body;c=mix(c,vec3(.70,.50,.74),f*w*.85);a=max(a,ln_(pet,.035)*body);a=max(a,in_(rr-.2)*body);
    for(int s=-1;s<=1;s+=2){vec2 v=u*vec2(float(s),1.)-vec2(1.28,-.25-.35*sin(u.x*1.4));float lf=length(v*vec2(1.,2.6))-.52;c=mix(c,vec3(.60,.74,.64),in_(lf)*w*body);a=max(a,ln_(v.y+.12*v.x,.025)*step(abs(v.x),.62)*body);}
    a=max(a,(ln_(lm.y-.93,.012)+ln_(lm.y-.86,.008))*fr*(1.-smoothstep(.08,.55,gFace)));}
  else if(k==1){float d=min(seg2_(q.xy,vec2(1.0,9.7),vec2(3.1,12.6)),seg2_(q.xy,vec2(3.1,12.6),vec2(5.1,13.6)));float al=q.x*.7+q.y;float m=in_(d-1.15-.3*abs(rep_(al*1.6)))*fr*step(lm.y,.72);c=mix(c,vec3(.44,.30,.50),m*w);a=max(a,ln_(rep_(al*1.6+.35*d),.07)*m*.0);
    float t=tl*smoothstep(.2,.4,lm.y);c=mix(c,vec3(.44,.30,.50),t*w);
    float h=in_(q.y-.72)*(1.-fr)*(1.-tl);c=mix(c,vec3(.34,.21,.40),h*w);
    vec2 g=q.xy-vec2(8.20,9.88);g=vec2(g.x*.8+g.y*.6,g.y*.8-g.x*.6);a=max(a,1.2*in_(length(g*vec2(1.,1.7))-.13)*step(.1,abs(q.z)));a=max(a,1.1*ln_(q.y-9.24-.30*(q.x-8.05)*(q.x-8.05)*step(q.x,8.05)-.10*(q.x-8.05),.022)*step(7.52,q.x)*fr);}
  else if(k==2){vec2 u=vec2(q.x*.95+.35*q.y,q.y*1.05);float rw=floor(u.y);vec2 g=vec2(rep_(u.x+.5*mod(rw,2.)),fract(u.y));float d=length(g-vec2(0.,1.05))-.72;float z=body*smoothstep(1.4,2.4,q.y)*smoothstep(6.,5.2,q.y)*smoothstep(3.2,1.6,q.x)*step(.5,abs(q.z));a=max(a,ln_(d,.04)*z);
    float bk=fr*step(.80,lm.y);c=mix(c,vec3(.40,.25,.44),bk*step(.0,lm.y-.80)*w*smoothstep(.79,.81,lm.y));}
  else if(k==3){float an=atan(abs(q.z),4.6-q.y);float z=smoothstep(.0,1.,q.x+.5)*step(an,1.25)*(1.-tl);c=mix(c,vec3(.93,.93,.98),step(an,1.3)*smoothstep(-3.,-1.,q.x)*w*.8*(1.-tl));a=max(a,ln_(rep_(an*5.5),.10)*z);
    a=max(a,ln_(q.y-3.6-.10*(q.x-5.)*(q.x-5.),.05)*step(4.6,q.x)*fr);vec2 g=q.xz*.8+q.yy*.7;vec2 ce=floor(g);float r=h21(ce);a=max(a,in_(length(g-ce-.25-.5*h22(ce))-.07-.10*r)*step(.68,r)*step(4.6,q.y)*step(q.y,7.5));}
  else if(k==4){float top=smoothstep(.75,.9,n.y)*body;a=max(a,max(ln_(rep_(q.x*1.5),.10),ln_(rep_(q.z*1.5),.10))*top*step(abs(q.x),2.2)*step(abs(q.z),2.2));
    vec2 g=vec2(abs(q.z)-1.75,abs(rep_((q.y-6.9)/1.55))*1.55);float hole=max(g.x,.36-g.y);hole=max(hole,max(7.1-q.y,q.y-11.35));c=mix(c,vec3(.36,.22,.42),in_(hole)*w*fr);a=max(a,ln_(hole,.035)*fr);}
  else if(k==5){float side=step(2.0,abs(q.z))*body,tw=step(1.45,q.x);float u=rep_((q.x+.75)/1.75)*1.75;float dw=min(1.,step(-5.,q.x))*step(q.x,1.1);vec2 g=vec2(abs(u),q.y-2.9);float ar=max(g.x-.40,max(-g.y-1.3,g.y>0.?length(vec2(g.x+.45,g.y))-.85:-9.));c=mix(c,vec3(.36,.22,.44),in_(ar)*side*dw*w);a=max(a,ln_(ar-.14,.035)*side*dw);
    float rf=(1.-tw)*smoothstep(4.0,4.12,q.y)*(1.-fr);c=mix(c,vec3(.74,.62,.78),rf*w);a=max(a,ln_(q.y-4.05,.05)*(1.-tw)*(1.-fr)*(1.-tl));
    float sp=smoothstep(11.2,11.3,q.y);c=mix(c,vec3(.66,.52,.72),sp*w);
    vec2 s=q.x>3.98||q.x<1.75?vec2(q.z,q.y):vec2(q.x-2.9,q.y);float bl=max(abs(s.x)-.42,max(9.0-s.y,s.y>9.7?length(vec2(abs(s.x)+.4,s.y-9.7))-.85:-9.));bl=max(bl,1.4-q.x);c=mix(c,vec3(.34,.20,.42),in_(bl)*w);
    float ck=length(s-vec2(0.,7.4));float on=step(1.5,q.x);a=max(a,ln_(ck-.78,.05)*on);a=max(a,max(ln_(seg2_(s,vec2(0.,7.4),vec2(.0,7.95)),.04),ln_(seg2_(s,vec2(0.,7.4),vec2(.36,7.2)),.05))*on);c=mix(c,vec3(1.,.97,.90),in_(ck-.78)*on*w);
    vec2 dg=vec2(abs(q.z),q.y-1.7);float dr=max(dg.x-.6,dg.y>0.?length(vec2(dg.x+.5,dg.y))-1.1:-9.);c=mix(c,vec3(.40,.26,.46),in_(dr)*step(4.0,q.x)*w);}
  else if(k==6){vec3 g=q*1.35;vec3 ce=floor(g);float r=h31(ce);vec3 o=vec3(h31(ce+7.),h31(ce+13.),h31(ce+29.))*.6+.2;float st=step(.82,lm.y)*fr;a=max(a,in_(length(g-ce-o)-.05-.07*r)*step(.45,r)*(1.-st)*.8);c=mix(c,vec3(.95,.76,.74),smoothstep(-.2,1.,dot(normalize(q-vec3(0.,4.,0.)),vec3(.3,.1,.8)))*.55*w*(1.-st));c=mix(c,vec3(.42,.28,.44),st*w);}
  else if(k==7){float sl=step(4.6,q.y)*(1.-fr)*(1.-tl);float yb=q.y-.045*q.x*q.x;a=max(a,ln_(rep_(yb*1.35),.05)*(1.-sl)*step(abs(q.x),6.2));c=mix(c,vec3(.56,.40,.62),in_(abs(yb-2.55)-.22)*(1.-sl)*w*step(.8,abs(q.z)));
    float sg=q.y+.25*q.x;c=mix(c,mix(vec3(1.,.97,.92),vec3(.80,.66,.84),step(0.,rep_(sg*.42))),sl*w);a=max(a,ln_(rep_(sg*.84),.03)*sl);}
  else if(k==8){a=max(a,ln_(rep_(lm.y*24.),.07)*fr*step(.55,lm.y)*.8);a=max(a,ln_(rep_(q.y*1.7+.2*sin(q.x*3.)),.07)*step(q.y,3.4)*step(2.6,q.y));float t=in_(q.y-.62)*step(.0,sin(q.x*7.));c=mix(c,vec3(.98,.95,.93),t*w);}
  ik=max(ik,a*smoothstep(.0,.8,w));}
`;
const SHADE = 'vec3(.70,.59,.79)';
// lines at even heights, twice as far apart whenever they'd get too close to see
const RULE = `float rule_(float y,float g,float w,float gap){float l=max(0.,log2(g*gap)),f=floor(l),t=l-f,s=exp2(f);y/=s;g/=s;float i=floor(y+.5),d=abs(y-i)/g;w*=mod(i,2.)>.5?1.-smoothstep(.35,1.,t):1.;return smoothstep(w+.65,w-.55,d)*smoothstep(.05,.35,w);}\n`;
export const surf = {
  // everything that's alive, and some things that aren't
  380: `int R_=int(vK.z+.5);vec4 id_=IT(R_,0),w_=IT(R_,2),C_=IT(R_,7),ey=IT(R_,8),mx=IT(R_,13);vec3 c=C_.rgb;float ik=0.;vec2 lm=vUv;gFace=mx.w;
    ${['a', 'b', 'c', 'd'].map((q, i) => `if(w_[${i}]>.10)deco(int(id_[${i}]+.5),vQ${q},n,lm,smoothstep(.10,.55,w_[${i}]),c,ik);`).join('')}
    float nl=dot(n,uSun);nl=min(nl,mix(-.06,1.,smoothstep(.3,.7,shadow(vP+uSun*24.,n))));vec3 V_=normalize(uCam-vP);vec3 fl_=normalize(vec3(-V_.z*.8,1.1,V_.x*.8)+V_*.55);float fi=dot(n,fl_);nl=max(nl,.10*fi-.02-.30*smoothstep(.45,-.5,fi));float aa=fwidth(nl)*.7+.004;float bl=C_.w;c=mix(c,vec3(1.,.985,.95),bl);
    c*=mix(vec3(1.),mix(vec3(1.),${SHADE},.27),smoothstep(.13+aa,.13-aa,nl)*(1.-bl));c*=mix(vec3(1.),vec3(.855,.77,.89),smoothstep(-.07+aa,-.07-aa,nl)*(1.-bl));
    float y=vO.y/.42,g=fwidth(y)+1e-4,tn=clamp(.50-nl*.62,0.,1.);float ru=rule_(y,g,clamp((.02+.185*tn)/g,0.,(2.4*tn+.15)*uPx),4.4/uPx)*smoothstep(.16,.26,tn)*(1.-smoothstep(.90,.98,abs(n.y)));
    ru*=1.-.94*mx.w*step(.3,lm.x)*smoothstep(.42,.64,lm.y);
    if(ey.z>.02&&lm.x>.3&&abs(vO.z)>.05){vec2 e=(vO.xy-ey.xy)/ey.z;e=vec2(e.x*.93-e.y*.37,e.y*.93+e.x*.37);float b=ey.w,x2=e.x*e.x,yl=mix(1.-.46*x2,-.46+.44*x2,b),sl=mix(-.92,.88,b)*e.x,o=length(e*vec2(.93,1.04))-1.;float op=in_(max(o,e.y-yl))*(1.-smoothstep(.7,.98,b));
      float fa=smoothstep(.05,.16,fwidth(o));c=mix(c,vec3(1.,.965,.93),smoothstep(.75,.0,o)*.8*(1.-.75*b)*(1.-.75*fa));c*=mix(vec3(1.),vec3(.965,.90,.93),in_(o)*in_(yl-e.y)*b);ik*=smoothstep(.2,.7,o);ru*=smoothstep(.3,.9,o);
      float hl=max(in_(length(e-vec2(.30,.34+.0*b))-.29),.8*in_(length(e-vec2(-.36,-.38))-.11));float dk=op*(1.-hl*(1.-.6*fa))*(1.-.30*smoothstep(-.1,-1.,e.y));
      float ld=ln_((e.y-yl)/sqrt(1.+sl*sl),.105)*step(abs(e.x),1.06);for(int i=0;i<3;i++){float f=float(i),lx=-.98+mix(.40,.52,b)*f;vec2 r0=vec2(lx,mix(1.-.46*lx*lx,-.46+.44*lx*lx,b)),r1=r0+mix(vec2(-.46+.12*f,.40+.09*f),vec2(-.32+.17*f,-.46),b),v=r1-r0;float h=clamp(dot(e-r0,v)/dot(v,v),0.,1.);ld=max(ld,in_(length(e-r0-v*h-vec2(.10,.0)*h*(1.-h)*2.)-.095*(1.-.75*h)));}
      ik=max(ik,max(dk,ld));}
    ink=max(ru,ik*.96);float m_=max(c.r,max(c.g,c.b));pig=c/m_;pa=1.;alb=0.;lift=m_;hs=0.;chk=0.;lineS=1.;`,
  // the map itself
  381: `vec3 H=hgt(vP.xz);vec2 p=vP.xz;float ed=edge_(p),out_=smoothstep(-.1,.1,ed);float h=H.x;float sea=1.-out_;sea*=smoothstep(.02,-.02,h);vec3 N_=normalize(vec3(-H.y,1.,-H.z));float nl=dot(N_,uSun),fl=uSun.y;vec2 ax=vec2(length(vec2(dFdx(p.x),dFdy(p.x))),length(vec2(dFdx(p.y),dFdy(p.y))));float px_=max(ax.x,ax.y)+1e-4;
    float nw=uWalkR>0.?new_(p)*out_:0.;float st=.7;float y=h/st,g=max(length(vec2(H.y*ax.x,H.z*ax.y))/st,1e-4);if(ed>-3.2)g=max(g,min(.9*fwidth(y),g*5.+.02));
    float b=clamp(floor(h/2.1)/6.,0.,1.);vec3 c=mix(vec3(.745,.848,.772),vec3(.972,.948,.868),b);c=mix(c,vec3(.985,.93,.90),smoothstep(.75,1.,b)*.6);
    vec3 paper=vec3(.992,.962,.915);c=mix(c,mix(paper,mix(vec3(.985,.88,.80),vec3(1.,.95,.87),clamp(floor(h/1.4)/4.,0.,1.)),nw),out_);
    float lit=nl-fl;vec2 gd=H.yz/max(length(H.yz),1e-4);float al=dot(-gd,normalize(uSun.xz));float vis=mix(1.,smoothstep(.22,.6,nw),out_);
    float five=step(abs(rep_(floor(y+.5)/5.)),.05);float w=(.45+.75*abs(al)+.55*five)*uPx;float r=rule_(y,g,w,7./uPx)*vis*(1.-sea);float dk=smoothstep(.18,-.12,al);
    c=mix(c,vec3(1.,.985,.94),r*(1.-dk)*.95);ink=max(ink,r*dk*(.55+.35*five));
    if(sea>.01){float dp=-h;vec3 s=mix(vec3(.848,.848,.925),vec3(.735,.728,.872),clamp(floor(dp/2.6)/5.,0.,1.));c=mix(c,s,sea);float q=pow(dp,.62)*2.6-uTime*.10,gq=max(length(vec2(H.y*ax.x,H.z*ax.y))*.62*pow(max(dp,.02),-.38)*2.6,1e-4);float wr=rule_(q,gq,(1.15-.10*min(8.,dp))*uPx*.8,6./uPx);ink=mix(ink,wr*.55*smoothstep(12.,3.,dp),sea);
      vec2 sd=normalize(uSun.xz),v_=normalize(vP.xz-uCam.xz);float gl=smoothstep(.90,1.,dot(sd,v_));float zz=dot(p,sd);float gt=ln_(rep_(zz*.35+.4*vn(p*.12)),.16)*step(.55+.35*(1.-gl),vn(vec2(dot(p,vec2(-sd.y,sd.x))*.16,floor(zz*.35+.5)*7.+floor(uTime*.8))));c=mix(c,vec3(1.,.975,.93),gt*sea*gl);}
    // the road, two lines all the way
    vec4 rd=uRoad;vec2 re=rd.zw-rd.xy;float rl=length(re);re/=rl;vec2 rq=p-rd.xy;float rt=dot(rq,re),rs=abs(dot(rq,vec2(-re.y,re.x)));float on=step(0.,rt)*step(rt,rl)*(1.-out_);float rw=length(vec2(rs,max(0.,max(-rt,rt-rl))))-3.5;
    c=mix(c,vec3(.995,.965,.905),smoothstep(px_,-px_,rw)*(1.-sea)*.92);ink*=1.-smoothstep(px_,-px_,rw)*.8*(1.-sea);ink=max(ink,smoothstep(px_*1.1,0.,abs(rw)-.03)*.85);
    // little crosses where the surveyor stood
    vec2 cr=abs(vec2(rep_(p.x/28.)*28.,rep_((p.y+14.)/28.)*28.));float cx_=smoothstep(px_,0.,min(cr.x,cr.y)-.02)*step(max(cr.x,cr.y),1.1);ink=max(ink,cx_*.55*(1.-out_));
    // the margin
    float mg=smoothstep(px_*1.2,0.,abs(ed)-.04);mg=max(mg,smoothstep(px_*1.2,0.,abs(ed-1.3)-.04));mg=max(mg,smoothstep(px_*1.4,0.,abs(ed-2.4)-.12));float al_=abs(p.x)-${f1(EX)}>max(p.y-${f1(Z1)},${f1(Z0)}-p.y)?p.y:p.x;float ti=step(0.,rep_(al_/16.));mg=max(mg,step(.0,ed)*step(ed,1.3)*ti);ink=max(ink,mg*step(ed,5.)*.92*(1.-nw));
    ink*=smoothstep(5.,1.6,px_);float sh=shadow(vP,vec3(0.,1.,0.));sh=smoothstep(.25,.75,sh);c*=mix(${SHADE}*vec3(.96,.97,1.02),vec3(1.),sh);ink*=mix(1.15,1.,sh);
    float m_=max(c.r,max(c.g,c.b));pig=c/m_;pa=1.;alb=0.;lift=m_;hs=0.;chk=0.;lineS=0.;`,
  // names of places
  382: `float t_=texture(uWords,uv).r;if(t_<.12||edge_(vP.xz)>0.)discard;ink=t_*.9;vec3 c=vec3(.95);float sh=smoothstep(.25,.75,shadow(vP,vec3(0.,1.,0.)));c=vec3(.6,.55,.65);pig=c/.65;pa=1.;alb=0.;lift=.65;hs=0.;chk=0.;lineS=0.;`,
  // marigolds: the only ones there are
  383: `float nl=max(dot(n,uSun),.3*n.y-.1);vec3 c=vec3(.50,.66,.54);if(vK.z<.5){float r=length(vUv),th=atan(vUv.y,vUv.x),q=0.;c=mix(vec3(.96,.44,.08),vec3(1.,.70,.16),smoothstep(.15,1.,r));for(int k=0;k<3;k++){float f=float(k),m=13.-f*2.,e=(.80-.25*f)*(1.+.10*cos(th*m+f*1.9));float d=(r-e)/max(fwidth(r),1e-4);c=mix(c,c*vec3(1.,.80,.55),smoothstep(1.2,-1.2,d)*smoothstep(-9.,0.,d)*.8);q=max(q,smoothstep(1.1*uPx,0.,abs(d)));q=max(q,smoothstep(.16,.02,abs(sin((th*m+f*1.9)*.5)))*step(e,r)*step(r,e+.13)*.8);}ink=q*.62;}c*=mix(vec3(1.),vec3(.90,.70,.66),smoothstep(.08,-.02,nl)*.75);float m_=max(c.r,max(c.g,c.b));pig=c/m_;pa=1.;alb=0.;lift=m_;hs=0.;chk=0.;lineS=.75;`,
  // the two stems of the arch
  384: `if(vK.z>uRoomU.x)discard;float nl=dot(n,uSun);vec3 c=vec3(.50,.64,.54)*mix(1.,.72,smoothstep(.05,-.05,nl));float m_=max(c.r,max(c.g,c.b));pig=c/m_;pa=1.;alb=0.;lift=m_;hs=0.;chk=0.;`,
  // tea, steam, sea water, petals
  385: `int t_=int(vK.z+.5);vec3 c=t_==0?vec3(.50,.30,.42):t_==1?vec3(1.,.985,.95):t_==2?vec3(.80,.84,.95):t_==3?vec3(1.,.66,.14):vec3(.86,.80,.92);float nl=dot(n,uSun);c*=mix(vec3(1.),vec3(.80,.70,.86),smoothstep(.1,-.1,nl)*.7);float m_=max(c.r,max(c.g,c.b));pig=c/m_;pa=1.;alb=0.;lift=m_;hs=0.;chk=0.;lineS=t_==1?.6:.9;`,
};
export const cut = { 384: 'if(vK.z>uRoomU.x)discard;' };
const FHEAD = `${VAR}uniform vec4 uRoad;${HGT}${DECO}${RULE}`;

// ---- the printing: flat plates a hair out of register, one dark line block, and a sky that goes from one ink to another on the same roller
function weddingHand(lib) {
  return /* glsl */`layout(location=0) out vec4 o; in vec2 vUv; uniform highp sampler2D tA; uniform sampler2D tB,tC,tPaper; uniform vec2 uRes; uniform float uPx,uAsp,uTime,uSeed; uniform mat4 uIPV; uniform vec3 uFw,uSun; uniform vec4 uPoke[4],uPokeR,uPokeB,uMood; uniform float uPokeN,uPokeP,uWalkR; uniform vec4 uWalk; uniform vec3 uDisc;
${lib}
const vec3 INK=vec3(.255,.145,.310);
vec3 sky(vec3 rd){float e=asin(clamp(rd.y,-1.,1.))*57.2958;float x=clamp((e+10.)/40.,0.,1.);
  vec3 c=mix(vec3(.996,.952,.888),vec3(.972,.862,.862),smoothstep(0.,.20,x));c=mix(c,vec3(.862,.768,.884),smoothstep(.12,.50,x));c=mix(c,vec3(.655,.560,.770),smoothstep(.42,1.,x));
  float a=acos(clamp(dot(rd,uDisc),-1.,1.))*57.2958;float aw=fwidth(a)+1e-4;float R=uMood.x;
  float gl=exp(-a/16.);c=mix(c,vec3(1.,.955,.875),gl*.75);
  // the sun has contours too
  float q=sqrt(max(0.,a-R))*1.5,gq=max(aw*.75/max(sqrt(max(0.,a-R)),.12),1e-4);float i=floor(q+.5);float d=abs(q-i)/gq;float ln=smoothstep(1.15*uPx,.15*uPx,d)*step(.5,i)*smoothstep(7.,0.,q)*.9;c=mix(c,vec3(1.,.985,.94),ln*.8);
  // and so has the evening, higher up
  float y=e*.62+.7*sin(atan(rd.x,-rd.z)*2.3+1.)+.35*sin(atan(rd.x,-rd.z)*5.1),gy=fwidth(y)+1e-4;float t=smoothstep(8.,40.,e);float dl=abs(fract(y)-.5)/gy;c=mix(c,c*vec3(.91,.87,.945),smoothstep(.5,-.5,dl-(.05+.10*t)/gy)*smoothstep(8.,22.,e)*(1.-gl));
  c=mix(c,vec3(1.,.992,.955),smoothstep(R+aw*.7,R-aw*.7,a));return c;}
void main(){vec2 e=1./uRes;vec4 A=texture(tA,vUv);float z=A.z;vec4 pp=texture(tPaper,vUv*vec2(uAsp/1.6,1.)*.98+.005);
  vec4 h0=uIPV*vec4(vUv*2.-1.,-1.,1.),h1=uIPV*vec4(vUv*2.-1.,1.,1.);vec3 ro=h0.xyz/h0.w;vec3 rd=normalize(h1.xyz/h1.w-ro);float zf=dot(rd,uFw);vec2 px=vUv*uRes/uPx;
  vec2 of_=(floor((vUv+vec2(.9,-.7)*uPx*e)*uRes)+.5)*e;vec4 b=texture(tB,vUv),b2=texture(tB,of_),c2=texture(tC,of_);float z2=texture(tA,of_).z;vec3 sk=sky(rd);
  vec3 col=z2<=0.?sk:c2.rgb*b2.g*2.;float ik=z<=0.?0.:max(0.,(b.r-.5)*2.);
  // outlines: a thing is drawn round where there's something further off behind it
  float zz=z<=0.?9000.:z,ls=z<=0.?0.:b.b,acc=0.;float w=uPx*(.95+.75*vn(px*.017+3.))*mix(1.,.62,smoothstep(60.,260.,zz));
  for(int i=0;i<8;i++){float a=float(i)*.7854+.2;vec2 u=vUv+vec2(cos(a),sin(a))*w*e;vec4 n=texture(tA,u);float nz=n.z<=0.?9000.:n.z;float nl=n.z<=0.?0.:texture(tB,u).b;float nr=step(.32+nz*.006,zz-nz)*nl;float df=step(.004,abs(n.w-A.w));acc+=max(nr,df*max(step(nz,zz)*nl*step(ls,.05),step(nz+.05,zz)*nl));}
  float ln=smoothstep(.10,.42,acc/8.);
  // further off, fainter
  vec3 raw=col;float fz=z<=0.?0.:1.-exp(-max(0.,z-70.)*uMood.y);col=mix(col,vec3(.985,.930,.900),fz*.80*step(.001,z2));
  // past the edge of the map it's only paper, and the evening's printed straight on to it
  if(z2>0.&&b2.b<.05){vec2 w_=(ro+rd*z2/zf).xz;float ed=max(abs(w_.x)-112.,max(w_.y-82.,-84.-w_.y));if(ed>0.){vec2 a_=uWalk.xy,b_=uWalk.zw-a_;float t_=clamp(dot(w_-a_,b_)/max(dot(b_,b_),1e-3),0.,1.),nw=uWalkR>0.?1.-smoothstep(uWalkR*.4,uWalkR*.95,length(w_-a_-b_*t_)):0.;float k=smoothstep(3.,75.,ed)*(1.-nw);col=mix(col,sk*min(vec3(1.),raw/vec3(.978,.948,.902)),k);}}ik*=1.-fz*.8;ln*=1.-(1.-exp(-max(0.,min(zz,2000.)-90.)*.0016))*.55;
  if(uPokeN>.5){bool none=z<=0.;for(int i=0;i<4;i++){float R=abs(uPokeR[i]),a=uPoke[i].w;vec3 c0=uPoke[i].xyz;float far_=none?distance(c0,ro):z/zf;vec3 rel=ro+rd*far_-c0;float d=length(rel),foot=far_*uPokeP*uPx;float fd=clamp(fwidth(d),foot*.5,foot*4.);if(R<=0.||none!=(uPokeR[i]<0.)||d>R*1.25)continue;float q=1.-exp(-a*1.9);for(int k=0;k<4;k++){float f=float(k),r=R*(q*1.12-.13*f-.02);if(r<=0.)continue;ik=max(ik,smoothstep(1.3*uPx+.6,1.3*uPx-.5,abs(d-r)/fd)*(1.-smoothstep(.40,.98,r/R))*.9);}}}
  float g=(pp.r-.5)*.5+(pp.g-.5)*.3;col*=1.+g*.10;ik*=.96+.12*pp.r;
  col=mix(col,INK*(.9+.3*pp.r),clamp(max(ik,ln)*.94,0.,1.));
  col=mix(col,vec3(1.,.985,.95),uMood.z);
  o=vec4(clamp(col,0.,1.),1.);}`;
}
const mood = { value: new THREE.Vector4(3.4, .0035, 0, 0) }, disc = { value: new THREE.Vector3(1, 0, 0) }, WALK = { value: new THREE.Vector4(0, -200, 0, -200) }, WALKR = { value: 0 };
export const info = { lights: 1, draw: weddingHand, hand: { id: 'wedding', u: { uMood: mood, uDisc: disc, uWalk: WALK, uWalkR: WALKR } } };
export const print = [0x41254f, 0x7f6a96, 0xb9a6c8, 0xf1e6ea, 0xfffaf0];
export const says = [["You're the pear. You're late."], ["You've got your mother's spout."]];

// ---- the tune: a slow waltz for two who don't know each other yet. The nearer they get the more notes they share, and by the end it's one tune
const CH = [[55, 59, 62], [54, 57, 62], [52, 55, 59], [48, 55, 60], [55, 59, 62], [57, 60, 64], [50, 57, 62], [50, 54, 57], [55, 59, 62], [54, 57, 62], [52, 55, 59], [47, 54, 59], [48, 55, 60], [47, 55, 62], [50, 57, 60], [55, 59, 62]];
const BOTH = [[74, 0, 71, 0, 72, 0], [69, 0, 0, 0, 66, 0], [67, 0, 71, 0, 76, 0], [74, 0, 72, 0, 0, 0], [71, 0, 74, 0, 79, 0], [76, 0, 0, 0, 72, 0], [74, 0, 72, 0, 69, 0], [66, 0, 0, 0, 0, 0], [74, 0, 71, 0, 72, 0], [69, 0, 0, 0, 74, 0], [76, 0, 79, 0, 78, 0], [74, 0, 0, 0, 71, 0], [72, 0, 76, 0, 74, 0], [71, 0, 67, 0, 71, 0], [69, 0, 72, 0, 66, 0], [67, 0, 0, 0, 0, 0]];
const HERS = [[83, 0, 0, 86, 0, 0], [81, 0, 0, 0, 0, 78], [79, 0, 0, 83, 0, 0], [84, 0, 0, 0, 0, 79], [86, 0, 0, 83, 0, 0], [84, 0, 0, 0, 0, 81], [81, 0, 0, 78, 0, 0], [81, 0, 0, 0, 0, 0]], HIS = [[55, 0, 59, 59, 62, 0], [57, 0, 62, 0, 0, 0], [52, 0, 59, 59, 55, 0], [60, 0, 55, 0, 0, 0], [59, 0, 55, 55, 62, 0], [57, 0, 60, 0, 0, 0], [57, 0, 62, 62, 57, 0], [54, 0, 0, 0, 0, 0]];
const now_ = { near: 0, wed: 0 };
export const band = { bpm: 80, level: 2.7, wet: .6, beats: 6, cast: { pluck: 'harp', hand: 'harp', organ: 'church' }, players: ['flute', 'bassoon', 'church', 'tubular', 'strings'], scale: [55, 57, 59, 62, 64, 66, 67, 71, 74, 76, 78, 79, 83], tune(S, t, e, bar, s) {
  const b = bar % 16, c = CH[b], k = now_.near, F = m => 440 * 2 ** ((m - 69) / 12), us = BOTH[b][e], j = Math.random() < k * k * 1.05;
  if (e === 0) S.pluck(c[0] - 12, t, .30); else if ((e === 2 || e === 4) && (k > .15 || bar % 2)) { S.pluck(c[1], t, .10 + .06 * k); S.pluck(c[2], t + .012, .10 + .06 * k); }
  const a = j ? us : HERS[b % 8][e], h = j ? us : HIS[b % 8][e];
  const till = L => { let l = 1; while (e + l < 6 && !L[e + l]) l++; return l * s * .95; };
  if (a) S.play('flute', a, t, till(j ? BOTH[b] : HERS[b % 8]), .27, { attack: .05, release: .2, vib: 10 });
  if (h) S.play('bassoon', h - (j ? 12 : 0), t + .01, till(j ? BOTH[b] : HIS[b % 8]), .30 + .06 * k, { attack: .04, release: .16, vib: 5 });
  if (now_.wed && e === 0) { for (const m of c) S.organ(m, t, s * 6.1, .030); if (bar % 2 === 0) S.play('tubular', c[2] + 12, t, undefined, .22); }
} };

// ---- shapes that aren't in the net
export function geo() {
  // a marigold: a low dome with a frilled edge. The petals are drawn on
  const P = [], M = [], U = [], K = [], I = [], seg0 = 39; P.push(0, .42, 0); M.push(0, 1, 0); U.push(0, 0); K.push(0, 0, 0, 0); [[.36, .40], [.70, .24], [1, -.02]].forEach(([r, h], k) => { for (let i = 0; i < seg0; i++) { const a = i / seg0 * TAU, f = k === 2 ? 1 + .075 * Math.cos(a * 13) : 1, q = [Math.cos(a) * r * f, Math.sin(a) * r * f], n = .35 + .5 * k; P.push(q[0], h - (k === 2 ? .05 * Math.cos(a * 13) : 0), q[1]); M.push(Math.cos(a) * n, 1, Math.sin(a) * n); U.push(...q); K.push(0, 0, 0, 0); const o = 1 + k * seg0, j = (i + 1) % seg0; if (!k) I.push(0, 1 + j, 1 + i); else I.push(o - seg0 + i, o + j, o + i, o - seg0 + i, o - seg0 + j, o + j); } });
  { const o = P.length / 3; for (const s of [-1, 1]) { const q = P.length / 3; for (const [x, y, z] of [[s * .5, -.08, 0], [s * 1.0, .02, .28], [s * 1.6, -.12, 0], [s * 1.0, .02, -.28]]) { P.push(x, y, z); M.push(0, 127, 0); U.push(0, 0); K.push(0, 9, 1000, 0); } I.push(q, q + 1, q + 2, q, q + 2, q + 3); } }
  const flower = { P: new Float32Array(P), N: new Float32Array(M), U: new Float32Array(U), K: new Float32Array(K), I: new Uint16Array(I) };
  // a round drop
  const D = { P: [], N: [], I: [] }, a = 9, b = 6; for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) { const t = j / b * Math.PI, f = i / a * TAU, v = [Math.sin(t) * Math.cos(f), Math.cos(t), Math.sin(t) * Math.sin(f)]; D.P.push(...v); D.N.push(...v); if (j < b && i < a) { const o = j * (a + 1) + i; D.I.push(o, o + 1, o + a + 1, o + 1, o + a + 2, o + a + 1); } }
  const drop = { P: new Float32Array(D.P), N: new Float32Array(D.N), I: new Uint16Array(D.I) };
  // two stems, each a thin tube up to the top of the arch
  const S = { P: [], N: [], K: [], I: [] }, seg = 60, rd = 6; for (const sd of [-1, 1]) for (const tw of [0, 1]) { const o0 = S.P.length / 3; for (let j = 0; j <= seg; j++) { const u = j / seg, c = arch(u, sd, tw), d = arch(u + .01, sd, tw), T = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], l = Math.hypot(...T); const nx = -T[1] / l, ny = T[0] / l; for (let i = 0; i < rd; i++) { const f = i / rd * TAU, r = (tw ? .16 : .24) * (1 - .45 * u), v = [nx * Math.cos(f), ny * Math.cos(f), Math.sin(f)]; S.P.push(c[0] + v[0] * r, c[1] + v[1] * r, c[2] + v[2] * r); S.N.push(...v); S.K.push(0, 1, u * 1000, 0); if (j < seg) { const p = o0 + j * rd + i, q = o0 + j * rd + (i + 1) % rd; S.I.push(p, q, p + rd, q, q + rd, p + rd); } } } }
  return { flower, drop, stems: { P: new Float32Array(S.P), N: new Float32Array(S.N), K: new Float32Array(S.K), I: new Uint16Array(S.I) } };
}
const AW = 18.5, AH = 21.5;
function arch(u, side, tw = 0) { const f = u * Math.PI / 2, w = Math.sin(u * 19 + tw * 3.1 + side) * .42 * (1 - u * .4); return [side * (Math.cos(f) * AW + w), Math.sin(f) ** .92 * AH + w * .4 - .5, Math.cos(u * 19 + tw * 3.1 + side) * .42 * (1 - u * .4)]; }
const mesh_ = o => { const g = new THREE.BufferGeometry(), n = o.P.length / 3; g.setAttribute('position', new THREE.BufferAttribute(o.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(o.N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(o.U || new Float32Array(n * 2), 2)); g.setAttribute('aK', new THREE.BufferAttribute(o.K || new Float32Array(n * 4), 4)); g.setIndex(new THREE.BufferAttribute(o.I, 1)); return g; };

// ---- the net: nine shapes, one set of points
const bytes = t => { const b = atob(t), o = new Uint8Array(b.length); for (let i = 0; i < o.length; i++) o[i] = b.charCodeAt(i); return o; };
function weave(d) {
  const n = d.verts, Q = new Uint16Array(bytes(d.quads).buffer), raw = new Int16Array(bytes(d.pos).buffer), limb = bytes(d.limb), inn = bytes(d.in_), along = bytes(d.along), nq = Q.length / 4, E = new Map(), ed = [];
  // cut every face in four, the way Catmull and Clark do it
  const qe = new Uint32Array(nq * 4); for (let f = 0; f < nq; f++) for (let i = 0; i < 4; i++) { const a = Q[f * 4 + i], b = Q[f * 4 + (i + 1) % 4], k = Math.min(a, b) * 65536 + Math.max(a, b); let e = E.get(k); if (e === undefined) { E.set(k, e = ed.length); ed.push([a, b, -1, -1]); } ed[e][ed[e][2] < 0 ? 2 : 3] = f; qe[f * 4 + i] = e; }
  const ne = ed.length, nv = n + ne + nq, val = new Uint8Array(n); for (const e of ed) { val[e[0]]++; val[e[1]]++; }
  const cut_ = (P, w) => { const o = new Float32Array(nv * w); o.set(P.subarray(0, n * w)); const F = (n + ne) * w; for (let f = 0; f < nq; f++) for (let c = 0; c < w; c++) o[F + f * w + c] = (P[Q[f * 4] * w + c] + P[Q[f * 4 + 1] * w + c] + P[Q[f * 4 + 2] * w + c] + P[Q[f * 4 + 3] * w + c]) / 4;
    const acc = new Float32Array(n * w); ed.forEach((e, i) => { for (let c = 0; c < w; c++) { const s = P[e[0] * w + c] + P[e[1] * w + c]; o[(n + i) * w + c] = (s + o[F + e[2] * w + c] + o[F + e[3] * w + c]) / 4; acc[e[0] * w + c] += s; acc[e[1] * w + c] += s; } });
    for (let f = 0; f < nq; f++) for (let i = 0; i < 4; i++) for (let c = 0; c < w; c++) acc[Q[f * 4 + i] * w + c] += o[F + f * w + c]; for (let v = 0; v < n; v++) { const N_ = val[v]; for (let c = 0; c < w; c++) o[v * w + c] = acc[v * w + c] / (N_ * N_) + P[v * w + c] * (N_ - 3) / N_; } return o; };
  const Q2 = new Uint32Array(nq * 16); for (let f = 0; f < nq; f++) for (let i = 0; i < 4; i++) Q2.set([Q[f * 4 + i], n + qe[f * 4 + i], n + ne + f, n + qe[f * 4 + (i + 3) % 4]], (f * 4 + i) * 4);
  // who's round each point, in order
  const nx = Array.from({ length: nv }, () => new Map()); for (let f = 0; f < Q2.length; f += 4) for (let i = 0; i < 4; i++) nx[Q2[f + i]].set(Q2[f + (i + 1) % 4], Q2[f + (i + 3) % 4]); const ring = nx.map(m => { const a = [m.keys().next().value]; while (a.length < m.size) a.push(m.get(a[a.length - 1])); return a; });
  const W = 1024, tex = new Float32Array(W * Math.ceil(nv * 3 * (N + 1) / W) * 4), pos = [];
  for (let k = 0; k <= N; k++) { const P = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) P[i] = raw[(k * n) * 3 + i] / 32767 * d.scale; const p = cut_(P, 3); pos.push(p); for (let v = 0; v < nv; v++) { const o = (k * nv + v) * 12, r = ring[v], m = r.length; tex[o] = p[v * 3]; tex[o + 1] = p[v * 3 + 1]; tex[o + 2] = p[v * 3 + 2]; for (let j = 0; j < m; j++) { const c = Math.cos(j / m * TAU), s = Math.sin(j / m * TAU), q = r[j] * 3; for (let x = 0; x < 3; x++) { tex[o + 4 + x] += c * p[q + x]; tex[o + 8 + x] += s * p[q + x]; } } } }
  const A = new Float32Array(n * 2); for (let i = 0; i < n; i++) { A[i * 2] = inn[i] / 255; A[i * 2 + 1] = along[i] / 255; } const A2 = cut_(A, 2), at = new Float32Array(nv * 3), L2 = new Uint8Array(nv); L2.set(limb); ed.forEach((e, i) => { L2[n + i] = Math.max(limb[e[0]], limb[e[1]]); }); for (let f = 0; f < nq; f++) L2[n + ne + f] = Math.max(limb[Q[f * 4]], limb[Q[f * 4 + 1]], limb[Q[f * 4 + 2]], limb[Q[f * 4 + 3]]); for (let v = 0; v < nv; v++) { at[v * 3] = L2[v]; at[v * 3 + 1] = L2[v] ? clamp(A2[v * 2]) : 0; at[v * 3 + 2] = L2[v] ? clamp(A2[v * 2 + 1]) : 0; }
  const tris = (q, m) => { const o = new (m > 65535 ? Uint32Array : Uint16Array)(q.length / 4 * 6); for (let f = 0, k = 0; f < q.length; f += 4) for (const i of [0, 1, 2, 0, 2, 3]) o[k++] = q[f + i]; return o; };
  // where each limb is hung from, for each of the nine
  const root = pos.slice(0, N).map(p => Array.from({ length: 8 }, (_, l) => { const c = [0, 0]; let m = 0; for (let v = 0; v < nv; v++) if (at[v * 3] === l && at[v * 3 + 1] > .25 && at[v * 3 + 1] < .85 && at[v * 3 + 2] < .3) { c[0] += p[v * 3]; c[1] += p[v * 3 + 1]; m++; } return m ? [c[0] / m, c[1] / m] : [0, 4]; }));
  // where the flower goes, and the end of the nose: points that are the same point on everybody
  const H = pos[HORSE], near = (x, y, z) => { let b = 0, bd = 1e9; for (let v = 0; v < nv; v++) { const e = (H[v * 3] - x) ** 2 + (H[v * 3 + 1] - y) ** 2 + (H[v * 3 + 2] - z) ** 2; if (e < bd) { bd = e; b = v; } } return b; };
  let tip = 0; for (let v = 0; v < nv; v++) if (H[v * 3] > H[tip * 3]) tip = v;
  return { nv, W, tex, pos, at, root, fine: tris(Q2, nv), coarse: tris(Q, n), pin: near(3.7, 12.5, .7), tip, crown: near(-1, 9.6, 0) };
}

// ---- what each of the nine is like, in numbers. In between, so are these
const COL = [[1, .962, .885], [.930, .790, .792], [1, .985, .960], [.690, .725, .878], [.800, .885, .780], [.985, .925, .850], [.868, .902, .700], [.960, .860, .790], [.800, .775, .865]];
const EYE = [[6.0, 7.5, 0], [6.18, 11.32, .30], [5.75, 12.25, .22], [6.2, 3.95, .30], [3.3, 11.2, 0], [2.9, 11.6, 0], [1.5, 9.6, 0], [7.0, 6.2, 0], [6.75, 9.15, .25]];
const LEG = [1.5, 5.5, .4, .4, 4.4, .3, .3, .3, 4.3], SWING = [.40, .42, .1, .1, .34, .1, .1, .1, .30], WADDLE = [.085, 0, .06, .04, .03, .07, .13, .05, .015], HOP = [.25, .1, .1, .1, .5, .12, .5, .1, .05], DRAFT = [1.5, 5.8, 1.1, 2.4, 4.6, 2.6, 2.6, .8, 5.2], FLOOR = [0, 0, .1, .15, 0, -2.1, .15, .1, 0], TALL = [10, 14.7, 12.7, 9, 12.5, 15.4, 11.7, 13, 11.2];
// a spout and a muzzle add up to a pipe, so there's a face to put on whatever's near the middle of the road
const facing = w => w[TEAPOT] > 0 && w[HORSE] > 0 ? Math.min(1, 4 * w[TEAPOT] * w[HORSE]) ** 1.5 : 0;
const HIGH = 12.35, TOPS = [], MIDY = [5, 8.5, 5, 4, 7, 5, 4.4, 4, 7];

// ---- which of the nine you are, standing here
function survey() {
  const T = [[TEAPOT, HORSE, SWAN], [TEAPOT, SWAN, WHALE], [SWAN, WHALE, BOAT], [SWAN, BOAT, CHURCH], [HORSE, SWAN, CHURCH], [TEAPOT, HORSE, CHAIR], [TEAPOT, CHAIR, PEAR], [HORSE, CHAIR, ELEPHANT]].map(t => t.sort((a, b) => a - b)); // the road has to be an edge, so there's nothing on it but the two of them
  const cnt = new Map(); for (const t of T) for (const [a, b] of [[0, 1], [1, 2], [0, 2]]) { const k = t[a] * 16 + t[b]; cnt.set(k, (cnt.get(k) || 0) + 1); } const hull = [...cnt].filter(e => e[1] === 1).map(e => [e[0] >> 4, e[0] & 15]);
  const bary = (x, z, o) => { o.fill(0); let best = null, bv = -1e9; for (const t of T) { const [ax, ay] = HOME[t[0]], [bx, by] = HOME[t[1]], [cx, cy] = HOME[t[2]], d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy), u = ((by - cy) * (x - cx) + (cx - bx) * (z - cy)) / d, v = ((cy - ay) * (x - cx) + (ax - cx) * (z - cy)) / d, w = 1 - u - v, m = Math.min(u, v, w); if (m > bv) { bv = m; best = [t, u, v, w]; if (m >= 0) break; } } if (bv > -1e-3) { const [t, u, v, w] = best; o[t[0]] = Math.max(0, u); o[t[1]] = Math.max(0, v); o[t[2]] = Math.max(0, w); return true; } return false; };
  const A = new Float32Array(N), B = new Float32Array(N), ease = t => t < 0 ? -t * t / (.10 - t) : t > 1 ? 1 + (t - 1) * (t - 1) / (t - .90) : t - .82 * Math.sin(4 * Math.PI * t) / (4 * Math.PI);
  // off the edge of everything known, keep going the way you were going: more horse than a horse
  return (x, z, o) => { if (!bary(x, z, o)) { let bd = 1e9, qx = 0, qz = 0; for (const [a, b] of hull) { const [ax, ay] = HOME[a], [bx, by] = HOME[b], ex = bx - ax, ey = by - ay, t = clamp(((x - ax) * ex + (z - ay) * ey) / (ex * ex + ey * ey)), px = ax + ex * t, pz = ay + ey * t, d = Math.hypot(x - px, z - pz); if (d < bd) { bd = d; qx = px; qz = pz; } } const cx = qx * .999, cz = qz * .999, k = Math.min(1, 20 / (bd + 1e-6)), f = Math.min(1, bd / 20); bary(cx, cz, A); if (!bary(qx - (x - qx) * k * f, qz - (z - qz) * k * f, B)) B.set(A); for (let i = 0; i < N; i++) o[i] = clamp(A[i] + (A[i] - B[i]) * 3.2, -.52, 1.52); } let up = 0, dn = 0; for (let i = 0; i < N; i++) { const v = o[i] = ease(o[i]); if (v > 0) up += v; else dn -= v; } const m = dn / Math.cbrt(1 + (dn / .40) ** 3); for (let i = 0; i < N; i++) o[i] *= o[i] > 0 ? (1 + m) / up : dn > 1e-9 ? m / dn : 0; return o; };
}

const vhead_ = nv => `${VAR}uniform highp sampler2D tP;in float aRow;\nvec3 PT(int i){return texelFetch(tP,ivec2(i%1024,i/1024),0).xyz;}\nvoid turn_(inout vec2 p,vec2 o,float a){float c=cos(a),s=sin(a);p=o+mat2(c,s,-s,c)*(p-o);}\n#define NV_ ${nv}\n`;
// pull the net into shape: so much of this one, so much of that one. Then swing the legs, bend the neck, swish the tail
const VOBJ = `int R_=int(aRow+.5);vec4 i0=IT(R_,0),i1=IT(R_,1),w0=IT(R_,2),w1=IT(R_,3);vec3 P_=vec3(0.),T_=P_,B_=P_,Q_[4];
  for(int i=0;i<4;i++){Q_[i]=vec3(0.);float w=w0[i];if(abs(w)<.0005)continue;int o=(int(i0[i]+.5)*NV_+gl_VertexID)*3;Q_[i]=PT(o);P_+=w*Q_[i];T_+=w*PT(o+1);B_+=w*PT(o+2);}
  for(int i=0;i<2;i++){float w=w1[i];if(abs(w)<.0005)continue;int o=(int(i1[i]+.5)*NV_+gl_VertexID)*3;P_+=w*PT(o);T_+=w*PT(o+1);B_+=w*PT(o+2);}
  vQa=Q_[0];vQb=Q_[1];vQc=Q_[2];vQd=Q_[3];p=P_;vO=P_;vec3 c_=cross(T_,B_);n=c_/max(1e-7,length(c_));
  int lb=int(position.x+.5);float m_=position.y,s_=position.z;vec4 gt=IT(R_,9),hp=IT(R_,10),nk=IT(R_,11),tl=IT(R_,12),ms=IT(R_,13);
  if(lb>=3&&lb<=6){bool fr=lb<5;float ph=gt.x+((lb==3||lb==6)?0.:3.14159);vec2 h=fr?hp.xy:hp.zw;float w=m_*smoothstep(0.,.35,s_+.1),li=max(0.,cos(ph))*gt.z,a=gt.y*sin(ph)*w;float kn=smoothstep(.40,.75,s_)*li;p.y+=li*s_*s_*gt.w;turn_(p.xy,h,a);turn_(n.xy,vec2(0.),a);p.x-=kn*gt.w*(s_-.4)*1.6;}
  if(lb==1){float w=m_*smoothstep(0.,.62,s_);turn_(p.xy,nk.xy,nk.z*w);turn_(n.xy,vec2(0.),nk.z*w);turn_(p.xz,vec2(nk.x,0.),nk.w*w);turn_(n.xz,vec2(0.),nk.w*w);}
  if(lb==2){float w=m_*(.35*s_+.65*s_*s_);turn_(p.xz,vec2(tl.x,0.),tl.z*w);turn_(n.xz,vec2(0.),tl.z*w);turn_(p.xy,tl.xy,tl.w*w);turn_(n.xy,vec2(0.),tl.w*w);}
  p.y*=ms.x;p.xz*=ms.z;vUv=vec2(lb==1?m_:lb==2?-m_:0.,s_);vec4 r0=IT(R_,4),r1=IT(R_,5),r2=IT(R_,6);M=mat4(r0.x,r1.x,r2.x,0.,r0.y,r1.y,r2.y,0.,r0.z,r1.z,r2.z,0.,r0.w,r1.w,r2.w,1.);vK=vec4(380.,ms.y,float(R_),0.);`;

let data = null; const NB_ = 240, NF_ = 128;
export async function make(G, R, shapes) {
  data ||= fetch('art/wedding/things.json').then(r => r.json()).then(weave).catch(e => { data = null; throw e; }); const D = await data, low = G.Q.low, U = G.U, calm = G.calm;
  // ---- the ground's height, worked out here the same way the drawing does it
  const hills = Array.from({ length: LIVE }, () => new THREE.Vector4(0, 0, 0, 10)), walk = WALK.value, flat = new THREE.Vector4(), un = { uHill: { value: hills }, uWalk: WALK, uWalkR: WALKR, uFlat: { value: flat }, uRoad: { value: new THREE.Vector4(HOME[0][0], HOME[0][1], HOME[1][0], HOME[1][1]) } };
  const edge = (x, z) => Math.max(Math.abs(x) - EX, z - Z1, Z0 - z), fresh = (x, z) => { const ax = walk.x, az = walk.y, bx = walk.z - ax, bz = walk.w - az, t = clamp(((x - ax) * bx + (z - az) * bz) / Math.max(bx * bx + bz * bz, 1e-3)); return 1 - ss(un.uWalkR.value * .55, un.uWalkR.value, Math.hypot(x - ax - bx * t, z - az - bz * t)); };
  const hgt = (x, z) => { let h = 2.6 + .8 * Math.sin(x * .031 + 1) * Math.cos(z * .037) + .5 * Math.sin(x * .067 + z * .051 + 2); for (const [a, b, H, s] of HILLS) h += H * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / (2 * s * s)); const o = ss(-3, 9, edge(x, z)); h = lerp(h, .3, o); if (o > 0 && un.uWalkR.value > 0) h += (2.4 * (Math.sin(z * .105 + 1.2) * Math.cos(x * .085 + .4) + 1) + 1.3 * Math.sin(z * .047 - x * .12)) * o * fresh(x, z); for (const q of hills) if (q.z) h += q.z * Math.exp(-((x - q.x) ** 2 + (z - q.y) ** 2) / (2 * q.w * q.w)); if (flat.w > 0) { const r2 = ((x - flat.x) ** 2 + (z - flat.y) ** 2) / 324; h = lerp(h, flat.z, flat.w * Math.exp(-r2 * r2)); } return h; };
  const land = survey(), near = { x: 0, z: 0, k: 0 }, odd = []; // near: the new place in the middle, and how far it's spread. odd: the spots round it where the two families run together
  const what = (x, z, o) => { if (near.k > 0) { const d = Math.hypot(x - near.x, z - near.z), k = near.k * .97 * Math.exp(-((d / (12 + 14 * near.k)) ** 4)), X = x, Z = z; x = lerp(x, near.x, k); z = lerp(z, near.z, k); land(x, z, o); for (const e of odd) { const g = near.k * Math.exp(-((Math.hypot(X - e.x, Z - e.z) / 9) ** 4)); if (g > .002) for (let i = 0; i < N; i++) o[i] = lerp(o[i], i === e.a || i === e.b ? .5 : 0, g); } return o; } return land(x, z, o); };

  // ---- the ground, one sheet of it, finer in the middle, running out to where nobody's been
  { const st = low ? 5 : 3, ax = (a, b) => { const o = []; for (let v = a; v <= b + .1; v += st) o.push(v); let s = st * 1.4; for (let v = b + s; v < 2600; s *= 1.42, v += s) o.push(v); s = st * 1.4; const l = []; for (let v = a - s; v > -2600; s *= 1.42, v -= s) l.unshift(v); return [...l, ...o]; }, X = ax(-EX - 24, EX + 24), Y = ax(Z0 - 78, Z1 + 18), P = new Float32Array(X.length * Y.length * 3), I = []; X.forEach((x, i) => Y.forEach((z, j) => { const o = i * Y.length + j; P[o * 3] = x; P[o * 3 + 2] = z; if (i && j) I.push(o - Y.length - 1, o - 1, o - Y.length, o - 1, o, o - Y.length); }));
    const g = mesh_({ P, N: new Float32Array(P.length).fill(0).map((_, i) => i % 3 === 1 ? 1 : 0), I: new Uint32Array(I) }); R.add(g, { kind: 381, id: 1, vhead: HGT, fhead: FHEAD, uniforms: un, me: 0, vobj: 'float h_=hgt(p.xz).x;p.y=edge_(p.xz)<0.?max(h_,0.):h_;vK=vec4(381.,1.,0.,0.);' }, 1); }

  // ---- names on the map
  const names = [...WHO, 'both'], signs = { value: null }, both = { value: 0 }; let label;
  { const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 1024); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'center'; x.font = "italic 66px 'IM Fell English', Georgia, serif"; names.forEach((n, i) => { const t = n[0].toUpperCase() + n.slice(1), w = x.measureText(t).width + 9 * t.length; let p = 512 - w / 2; for (const ch of t) { const a = x.measureText(ch).width; x.fillText(ch, p + a / 2, 51 + i * 102); p += a + 9; } }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; signs.value = t;
    const P = [], Uv = [], K = [], I = [], AT = [[-76, 15], [77, 16], [-4, -40], [-76, -45], [8, 71], [52, -46], [-46, 50], [-30, -57], [62, 70], [0, 0]]; AT.forEach(([X, Z], i) => { const w = 15, h = 5.2, o = P.length / 3, m = 14; for (let j = 0; j <= m; j++) for (const s of [0, 1]) { P.push(X + (j / m - .5) * w * 2, 0, Z + (s - .5) * h); Uv.push(j / m, 1 - (i + s) * 102 / 1024); K.push(0, 0, i === 9 ? 1000 : 0, 0); } for (let j = 0; j < m; j++) { const a = o + j * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    label = R.add(mesh_({ P: new Float32Array(P), N: new Float32Array(P.length).map((_, i) => i % 3 === 1 ? 1 : 0), U: new Float32Array(Uv), K: new Float32Array(K), I: new Uint16Array(I) }), { kind: 382, id: 1, words: t, vhead: HGT + 'uniform vec4 uBoth;uniform float uBothK;', fhead: FHEAD, uniforms: { ...un, uBoth: { value: new THREE.Vector4() }, uBothK: both }, me: 0, noShadow: 0, vobj: 'if(k.z>.5){p.xz=uBoth.xy+uBoth.zw*p.x*uBothK+vec2(-uBoth.w,uBoth.z)*p.z*uBothK;}p.y=max(0.,hgt(p.xz).x)+.10;' }, 1); }
  const place = label.material.uniforms.uBoth.value;

  // ---- everybody
  const rows = new Float32Array(NT * 2 * COLS * 4), tI = new THREE.DataTexture(rows, COLS, NT * 2, THREE.RGBAFormat, THREE.FloatType); tI.needsUpdate = true; const tP = new THREE.DataTexture(D.tex, D.W, D.tex.length / 4 / D.W, THREE.RGBAFormat, THREE.FloatType); tP.needsUpdate = true;
  const NF = low ? 0 : 9, body = (n, ix) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(D.at, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1)); const a = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aRow', a); return g; };
  const opt = { kind: 380, vhead: vhead_(D.nv), fhead: FHEAD, vobj: VOBJ, me: 0, uniforms: { ...un, tI: { value: tI }, tP: { value: tP } } }, id4 = (i, m) => m.identity(); const fine = NF ? R.many(body(NF, D.fine), opt, NF, id4, 1) : null, coarse = R.many(body(NT, D.coarse), opt, NT, id4, 1), dark = R.many(body(NT, D.coarse), opt, NT, id4, 2);
  const things = []; let nextRow = 0; const t1 = new Float32Array(N), t2 = new Float32Array(N), dot = (w, a) => { let s = 0; for (let i = 0; i < N; i++) s += w[i] * a[i]; return s; };
  class Thing {
    constructor(kind, x, z, size, o = {}) { Object.assign(this, { kind, hx: x, hz: z, size, role: 'guest', seed: G.rng() * 99, ...o }); this.row = nextRow++; this.w = new Float32Array(N); this.was = new Float32Array(N); things.push(this); this.back(); }
    back() { Object.assign(this, { x: this.hx, z: this.hz, vx: 0, vz: 0, yaw: this.face ?? 0, y: hgt(this.hx, this.hz), ph: this.seed, act: 9, acts: 0, up: 0, lift: 0, look: 0, nod: 0, blink: 0, stop: 0, goal: null, held: false, blank: 0, free: false, sp: 0, gait: 0, on: true, nx: 0, nz: 0, wet: false }); if (this.kind >= 0) { this.was.fill(0); this.was[this.kind] = 1; } else land(this.x, this.z, this.was); this.w.set(this.was); }
    poke(late = 0) { this.act = -late; this.acts++; this.sung = false; }
    // the end of the nose, or the spout, out in the world
    at(v, out) { let x = 0, y = 0, z = 0; for (let i = 0; i < N; i++) { const w = this.w[i]; if (!w) continue; const p = D.pos[i]; x += w * p[v * 3]; y += w * p[v * 3 + 1]; z += w * p[v * 3 + 2]; } { const f = facing(this.w), p = D.pos[N]; x += f * p[v * 3]; y += f * p[v * 3 + 1]; z += f * p[v * 3 + 2]; } const g = this.neck, dx = x - g[0], dy = y - g[1], c = Math.cos(g[2]), s = Math.sin(g[2]); x = g[0] + c * dx - s * dy; y = g[1] + s * dx + c * dy; { const e = x - g[0], a = g[3]; x = g[0] + Math.cos(a) * e - Math.sin(a) * z; z = Math.sin(a) * e + Math.cos(a) * z; } return out.set(x, y, z).applyMatrix4(this.M); }
    put(r, w, live) { // one row: what it's made of, where it is, and what its legs are doing
      const o = r * COLS * 4, order = this.ord ||= Array.from({ length: N }, (_, i) => i); order.sort((a, b) => Math.abs(w[b]) - Math.abs(w[a])); let s = 0; for (let i = 0; i < 5; i++) s += w[order[i]]; for (let i = 0; i < 4; i++) { rows[o + i] = order[i]; rows[o + 8 + i] = w[order[i]] / s; } const fc = facing(w); rows[o + 4] = order[4]; rows[o + 12] = w[order[4]] / s; rows[o + 5] = N; rows[o + 13] = fc;
      const e = this.M.elements; rows.set([e[0], e[4], e[8], e[12], e[1], e[5], e[9], e[13], e[2], e[6], e[10], e[14]], o + 16);
      let cs = 0; for (let i = 0; i < N; i++) cs += Math.max(0, w[i]); const c = [0, 0, 0], ey = [0, 0, 0], R1 = [0, 0], R2 = [0, 0], R3 = [0, 0], R5 = [0, 0]; for (let i = 0; i < N; i++) { const k = w[i]; if (!k) continue; const q = D.root[i], C = COL[i], E = EYE[i]; for (let j = 0; j < 3; j++) { c[j] += Math.max(0, k) / cs * C[j]; ey[j] += k * E[j]; } for (let j = 0; j < 2; j++) { R1[j] += k * q[1][j]; R2[j] += k * q[2][j]; R3[j] += k * q[3][j]; R5[j] += k * q[5][j]; } }
      rows.set([clamp(c[0], .3), clamp(c[1], .3), clamp(c[2], .3), this.blank, ey[0] + .52 * fc, ey[1], ey[2] > .01 ? .41 * Math.sqrt(Math.min(ey[2] / .28, 1.3)) + .20 * fc : 0, this.blink, this.ph, this.gait * clamp(dot(w, SWING), 0, .6), this.gait, clamp(dot(w, LEG), 0, 7) * .22, R3[0], R3[1], R5[0], R5[1], R1[0], R1[1], this.neck ? this.neck[2] : 0, this.neck ? this.neck[3] : 0, R2[0], R2[1], this.tail || 0, this.tailUp || 0, this.sq || 1, this.row * 3 + 5, 1 / Math.sqrt(this.sq || 1), clamp(1.7 * Math.max(0, w[HORSE]) + 1.3 * Math.max(0, w[SWAN]) + .9 * Math.max(0, w[ELEPHANT]) + fc)], o + 28); if (live) this.neck = [R1[0], R1[1], this.neck?.[2] || 0, this.neck?.[3] || 0];
    }
  }

  // ---- bits that fly about: tea, steam, sea, petals
  const bits = Array.from({ length: NB_ }, () => ({ t: 9, L: 1, k: 0, s: 1, g: 1, p: V(), v: V(), a: 0 })); const Z_ = new THREE.Matrix4().makeScale(0, 0, 0), kinds_ = new Float32Array(NB_), dg = mesh_(shapes.drop), ka = new THREE.InstancedBufferAttribute(kinds_, 1); dg.setAttribute('aRow', ka); const spray = R.many(dg, { kind: 385, id: 40, vhead: 'in float aRow;', fhead: FHEAD, uniforms: un, me: 0, noShadow: 1, vobj: 'vK=vec4(385.,41.,aRow,0.);' }, NB_, (i, m) => m.copy(Z_), 1); let bi = 0;
  const throw_ = (k, p, vx, vy, vz, L, s, g = 1) => { const b = bits[bi = (bi + 1) % NB_]; b.t = 0; b.L = L; b.k = k; b.s = s; b.g = g; b.a = G.rng() * 9; b.p.copy(p); b.v.set(vx, vy, vz); kinds_[bi] = k; ka.needsUpdate = true; };

  // ---- the arch
  const fl = mesh_(shapes.flower), blooms = R.many(fl, { kind: 383, id: 50, vhead: '', fhead: FHEAD, uniforms: un, me: 0, noShadow: 1, vobj: 'vK=vec4(383.,50.+mod(float(gl_InstanceID)*7.,40.)+k.y*.0,k.z,k.w);' }, NF_ + 2, (i, m) => m.copy(Z_), 1), stems = R.add(mesh_(shapes.stems), { kind: 384, id: 60, fhead: FHEAD, uniforms: un, me: 0, noShadow: 1 }, 1); stems.visible = false; const gate = new THREE.Group();
  const buds = Array.from({ length: NF_ }, (_, i) => { const sd = i % 2 ? 1 : -1, u = .05 + .95 * ((i >> 1) + G.rng() * .7) / (NF_ / 2), c = arch(Math.min(1, u), sd, i >> 1 & 1), f = G.rng() * TAU, r = .3 + G.rng() * 1.25; return { u, p: V(c[0] + Math.cos(f) * r * .9, c[1] + Math.sin(f) * r * .8, c[2] + .55 + G.rng() * .5), s: .42 + G.rng() ** 1.6 * .80, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(1.15 + (G.rng() - .5) * .9, G.rng() * TAU, (G.rng() - .5) * 1.1)), k: 0, off: 0 }; });

  // ---- who's here
  const bride = new Thing(TEAPOT, HOME[0][0], HOME[0][1], 1, { role: 'pair', face: 0 }), groom = new Thing(HORSE, HOME[1][0], HOME[1][1], 1, { role: 'pair', face: Math.PI }), you = new Thing(PEAR, -45, 35.4, .66, { role: 'you', face: 2.2 });
  const FAR = [[SWAN, .3], [WHALE, 2.6], [CHAIR, 2.0], [CHURCH, 3.6], [BOAT, -.3], [ELEPHANT, 2.7]].map(([k, f]) => new Thing(k, HOME[k][0], HOME[k][1], k === CHURCH ? .95 : k === WHALE ? 1.05 : .8, { role: 'far', face: f }));
  for (const [t, z, s] of [[.16, -14, .64], [.25, -11.5, .52], [.35, -15.5, .58], [.66, -12, .55], [.76, -16, .64], [.86, -11.5, .56], [.30, -21, .52], [.71, -21.5, .54]]) new Thing(-1, lerp(-76, 76, t), z, s, { role: 'road', face: z < 0 ? -Math.PI / 2 : Math.PI / 2 });
  for (const [x, z, s, f] of [[49, -29, .52, 2.4], [36, 48, .52, 2.9], [88, -36, .5, 3.6], [-44, -34, .45, 1.2]]) new Thing(-1, x, z, s, { role: 'stray', face: f });

  // ---- how it's all going
  const S = { phase: 0, t: 0, q: 0, kiss: 0, off: 0, M: V(), ux: 1, uz: 0, vx: 0, vz: -1, gone: false, sun: 0, dip: 9, grab: null, gx: 0, gz: 0, press: 0, was: false, said: {}, steps: 0, tune: 0 }, a = V(), b = V(), c = V(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), Y = V(0, 1, 0), m0 = new THREE.Matrix4(), m1 = new THREE.Matrix4(), tipA = V(), tipB = V(), mouse = V(-43, 0, 33); let first = true, visit = 1, T0 = 0;
  const cm = { f: V(-60, 6, 7), d: 58, az: -1.30, el: .16, fov: 35 }, once = (k, ...l) => { if (S.said[k] || S.said.n > 1) return; S.said[k] = 1; S.said.n = (S.said.n || 0) + 1; G.say(...l); };

  // ---- noises. Something halfway makes half of each
  const F = m => 440 * 2 ** ((m - 69) / 12);
  const sing = (w, x) => { const s = G.sound; if (!s.c || !s.on) return; const t = s.c.currentTime + .01, v = k => clamp(w[k], 0, 1.3), out = s.band;
    if (v(HORSE) > .12) { const g = v(HORSE), o = s.tone(620, t, .95, .050 * g, 'sawtooth', out, .05, .35); o.frequency.setValueAtTime(520, t); o.frequency.linearRampToValueAtTime(930, t + .16); o.frequency.exponentialRampToValueAtTime(330, t + .9); const l = s.c.createOscillator(), e = s.c.createGain(); l.frequency.value = 13; e.gain.value = 70; l.connect(e).connect(o.frequency); l.start(t); l.stop(t + 1); s.hiss(t + .75, .25, .03 * g, 700, 'bandpass', 1); }
    if (v(TEAPOT) > .12) { const g = v(TEAPOT); for (let i = 0; i < 9; i++) { const o = s.tone(300 + i * 34, t + .35 + i * .10 + Math.random() * .04, .10, .045 * g, 'sine', s.lp, .01, .06); o.frequency.exponentialRampToValueAtTime(520 + i * 50, t + .45 + i * .10); } s.hiss(t + .3, 1.2, .020 * g, 2600, 'bandpass', 1.2, .3); }
    if (v(SWAN) > .12) for (const d of [0, .22]) { const o = s.tone(392, t + d, .17, .05 * v(SWAN), 'triangle', out, .02, .08); o.frequency.linearRampToValueAtTime(466, t + d + .15); }
    if (v(WHALE) > .12) { const o = s.tone(110, t, 2.6, .12 * v(WHALE), 'sine', out, .4, 1.2); o.frequency.linearRampToValueAtTime(196, t + 1.1); o.frequency.linearRampToValueAtTime(88, t + 2.5); s.hiss(t, .9, .07 * v(WHALE), 1500, 'highpass', .7, .05); }
    if (v(CHAIR) > .12) for (const [d, f] of [[0, 210], [.17, 180], [.40, 230], [.52, 175]]) s.drum(t + d, .22 * v(CHAIR), f);
    if (v(CHURCH) > .12) for (const d of [0, .75]) for (const [r, g, l] of [[.5, .07, 4], [1, .09, 3.4], [1.19, .04, 2.4], [2, .04, 2.2], [2.62, .02, 1.2]]) s.tone(F(55) * r, t + d, l, g * v(CHURCH), 'sine', out, .004, l * .95);
    if (v(PEAR) > .12) { s.drum(t, .26 * v(PEAR), 82); s.drum(t + .22, .14 * v(PEAR), 96); s.pluck(67, t + .02, .22 * v(PEAR)); }
    if (v(BOAT) > .12) { const o = s.tone(150, t, .7, .035 * v(BOAT), 'sawtooth', s.lp, .1, .3); o.frequency.linearRampToValueAtTime(118, t + .6); s.hiss(t + .1, 1.4, .06 * v(BOAT), 500, 'lowpass', .8, .5); }
    if (v(ELEPHANT) > .12) { const g = v(ELEPHANT), o = s.tone(330, t, .85, .045 * g, 'sawtooth', out, .05, .25), p = s.tone(334, t, .85, .035 * g, 'square', out, .05, .25); for (const y of [o, p]) { y.frequency.linearRampToValueAtTime(560, t + .18); y.frequency.linearRampToValueAtTime(495, t + .75); } } };

  // ---- one thing, one moment
  const live = (h, dt, t) => {
    let tx = null, tz = 0, v = 0; const g = h.goal;
    if (h.held) { tx = S.gx; tz = S.gz; v = 60; } else if (g) { tx = g[0]; tz = g[1]; v = g[2]; }
    if (tx !== null) { const dx = tx - h.x, dz = tz - h.z, d = Math.hypot(dx, dz), k = 1 - Math.exp(-dt * (h.held ? 14 : 3.2)), want = Math.min(v, d * (h.held ? 9 : 2.2)); h.vx += ((d > .05 ? dx / d * want : 0) - h.vx) * k; h.vz += ((d > .05 ? dz / d * want : 0) - h.vz) * k; if (g && d < .6 && !h.held) { if (g[3] !== undefined) h.turn = g[3]; h.goal = null; } } else { const k = Math.exp(-dt * 6); h.vx *= k; h.vz *= k; }
    h.x += h.vx * dt; h.z += h.vz * dt; const lim = h.role === 'pair' && S.phase > 2 ? 400 : 30; h.x = clamp(h.x, -EX - lim, EX + lim); h.z = clamp(h.z, Z0 - lim, Z1 + lim); const sp = Math.hypot(h.vx, h.vz); h.sp = sp;
    // what you are is where you are
    if (h.mine) h.w.set(h.mine); else what(h.x, h.z, h.w); const ed = edge(h.x, h.z), out = h.role === 'pair' && S.phase > 2 ? 0 : ss(-1, 7, ed); h.blank += (out - h.blank) * (1 - Math.exp(-dt * 5));
    const w = h.w, gd = hgt(h.x, h.z), sea = ed < 0 && gd < 0, dr = Math.max(.3, dot(w, DRAFT)) * h.size, fw = w[CHURCH], fl_ = -dot(w, FLOOR) * (1 - clamp(fw) ** 3) * h.size; const wetY = -dr + Math.sin(t * 1.3 + h.seed) * .22, gy = sea ? Math.max(gd, wetY) : gd; h.wet = sea && gd < wetY + .3; if (h.wet && !h.sunk) { h.sunk = true; if (t > 2 && (h.held || h.role === 'you' || h.role === 'pair')) { splash(h, 16); if (h.held && h.role !== 'you') once('swim', h === groom ? "He can't swim. Oh. He can." : h === bride ? "She can't swim. Oh. She can." : "It can't swim. Oh. It can."); } } if (!h.wet) h.sunk = false;
    h.lift += ((h.held ? 2.6 : 0) - h.lift) * (1 - Math.exp(-dt * 9)); h.y += (gy + fl_ - h.y) * (1 - Math.exp(-dt * 16));
    // facing the way it's going, or whoever it's looking at
    let want = h.turn ?? h.face ?? 0; if (sp > .7) { want = Math.atan2(-h.vz, h.vx); h.turn = undefined; h.keep = want; } else if (h.turn === undefined && h.keep !== undefined && h.role !== 'pair') want = h.keep; let dy = want - h.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); h.yaw += dy * (1 - Math.exp(-dt * (h.role === 'you' ? 7 : 3.4)));
    const leg = clamp(dot(w, LEG), .4, 7), rate = Math.min(15, sp / (leg * .42 + .75) / h.size * 1.05); h.ph += rate * dt; h.gait += ((sp > .25 ? Math.min(1, .45 + sp * .12) : 0) - h.gait) * (1 - Math.exp(-dt * 6)); if (h.held) h.gait = .5, h.ph += dt * 9; const ga = h.gait * (h.wet ? .25 : 1), wd = clamp(dot(w, WADDLE), 0, .16), hp = clamp(dot(w, HOP), .05, .6);
    // what it does when you touch it: a bit of everything it is
    h.act += dt; let pit = 0, rol = 0, nk = 0, ny = 0, hop = 0, sq = 1, piv = 0; const T = h.act; if (T >= 0 && T < 4) { if (!h.sung) { h.sung = true; sing(w, h); } const W = k => clamp(w[k], -.2, 1.25), dec = Math.exp(-T * 1.7) * Math.sin(T * 9.5);
      const pour = bell(T / 2.4), rear = ss(0, .35, T) * (1 - ss(.9, 1.5, T)); pit = -.62 * pour * W(TEAPOT) + .72 * rear * W(HORSE) + .20 * bell(T / 2.2) * W(WHALE) + .26 * dec * W(CHAIR) + .20 * dec * W(BOAT) - .10 * rear * W(ELEPHANT); piv = clamp((W(HORSE) * rear - W(TEAPOT) * pour) * 1.6 + W(CHAIR) * Math.sign(dec) * .8, -1, 1); rol = .16 * dec * W(CHURCH) + .55 * dec * W(PEAR) + .22 * Math.sin(T * 5) * Math.exp(-T * 1.3) * W(BOAT); nk = -1.15 * bell(T / 2) * W(SWAN) + .85 * bell(T / 1.9) * W(ELEPHANT) + .25 * rear * W(HORSE); hop = 1.6 * bell(T / .55) * W(CHAIR) + .9 * bell(T / .5) * W(SWAN) + 1.1 * bell(T / 1.1) * W(WHALE) + 1.3 * bell(T / .6) * W(PEAR); sq = 1 + .10 * dec * (W(PEAR) + W(TEAPOT) * .3);
      if (h.neck && T < 2) { const n = Math.round(dt * 60 * .8 + G.rng() * .6); if (W(TEAPOT) > .15 && T > .55 && T < 1.75) { h.at(D.tip, a); const cx = Math.cos(h.yaw), cz = -Math.sin(h.yaw); for (let i = 0; i < n; i++) throw_(0, b.copy(a).addScaledVector(Y, -.1), cx * (2.6 + G.rng()) * h.size + h.vx, -.5, cz * (2.6 + G.rng()) * h.size + h.vz, 1.6, (.20 + .10 * G.rng()) * h.size * Math.sqrt(W(TEAPOT)), 1); if (G.rng() < dt * 7) throw_(1, a, cx, 2.2, cz, 2.2, .55 * h.size, -.06); } if (W(WHALE) > .15 && T > .1 && T < 1.2) { h.at(D.crown, a); for (let i = 0; i < n; i++) throw_(2, a, (G.rng() - .5) * 5, (15 + 5 * G.rng()) * Math.sqrt(W(WHALE)) * h.size, (G.rng() - .5) * 5, 2.4, .24 * h.size, 1); } if (W(ELEPHANT) > .15 && T > .5 && T < 1.4) { h.at(D.tip, a); for (let i = 0; i < n; i++) throw_(2, a, -Math.cos(h.yaw) * 3 + (G.rng() - .5) * 4, (9 + 3 * G.rng()) * h.size, Math.sin(h.yaw) * 3 + (G.rng() - .5) * 4, 2, .2 * h.size, 1); } if (W(SWAN) > .2 && T > .5 && T < .75) throw_(2, h.at(D.tip, a), (G.rng() - .5) * 5, 5 * G.rng() + 2, (G.rng() - .5) * 5, 1.2, .16 * h.size, 1); if (W(HORSE) > .3 && T > .2 && T < .5 && G.rng() < .4) { a.set(h.x, h.y, h.z); throw_(4, a, (G.rng() - .5) * 6, 2 + 2 * G.rng(), (G.rng() - .5) * 6, .9, .45 * h.size, .2); } } }
    // heads turn
    if (h.watch) { let e = Math.atan2(-(h.watch.z - h.z), h.watch.x - h.x) - h.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); ny = -clamp(e, -1.05, 1.05) * .85; if (Math.abs(e) > 2.3) ny *= .3; } h.look += (ny - h.look) * (1 - Math.exp(-dt * 3)); h.nod += ((h.bow || 0) - h.nod) * (1 - Math.exp(-dt * 3.4)); nk += h.nod + .05 * Math.sin(h.ph * 2) * ga + .02 * Math.sin(t * .9 + h.seed);
    if (h.held) { nk += .12 * Math.sin(t * 9); rol += .10 * Math.sin(t * 7); } h.neck ||= [0, 0, 0, 0]; h.neck[2] = nk; h.neck[3] = h.look; h.tail = .30 * Math.sin(t * 1.7 + h.seed) * (.4 + ga) + (h.act < 3 ? .5 * Math.sin(h.act * 9) * Math.exp(-h.act) : 0); h.tailUp = (h.act < 2 ? -.35 * bell(h.act / 2) : 0); h.sq = sq;
    h.eyes = h.shut ?? ((t * .23 + h.seed) % 1 < .035 ? 1 : 0); h.blink += (h.eyes - h.blink) * (1 - Math.exp(-dt * (h.role === 'pair' && S.phase ? 3.6 : 18)));
    rol += wd * ga * Math.sin(h.ph); hop += hp * ga * Math.abs(Math.sin(h.ph)); if (h.wet) { rol += .05 * Math.sin(t * 1.1 + h.seed); pit += .04 * Math.sin(t * .9 + h.seed * 2); }
    const e = 1.2; let gx = 0, gz = 0; if (!h.wet) { gx = (hgt(h.x + e, h.z) - hgt(h.x - e, h.z)) / (2 * e); gz = (hgt(h.x, h.z + e) - hgt(h.x, h.z - e)) / (2 * e); } h.nx = (h.nx || 0) + (gx - (h.nx || 0)) * (1 - Math.exp(-dt * 6)); h.nz = (h.nz || 0) + (gz - (h.nz || 0)) * (1 - Math.exp(-dt * 6)); const tl = h.role === 'pair' && S.phase > 2 ? .35 : .8; q0.setFromUnitVectors(Y, a.set(-h.nx * tl, 1, -h.nz * tl).normalize());
    q0.multiply(q1.setFromAxisAngle(Y, h.yaw)); const s = h.size, px = piv > 0 ? -2.6 : 2.4; m0.makeRotationFromQuaternion(q0); m0.setPosition(h.x, h.y + (h.lift + hop * s), h.z); m0.multiply(m1.makeRotationX(rol)); const kp = Math.min(1, Math.abs(piv) + .0); m0.multiply(m1.makeTranslation(px * s * kp, 0, 0)).multiply(m1.makeRotationZ(pit)).multiply(m1.makeTranslation(-px * s * kp, 0, 0)).multiply(m1.makeScale(s, s, s)); (h.M ||= new THREE.Matrix4()).copy(m0);
    h.put(h.row, w, true); h.put(h.row + NT, h.was, false);
  };
  const splash = (h, n) => { a.set(h.x, .2, h.z); for (let i = 0; i < n; i++) { const f = G.rng() * TAU, r = 2 + 4 * G.rng(); throw_(2, a, Math.cos(f) * r, 5 + 5 * G.rng(), Math.sin(f) * r, 1.6, .26, 1); } G.touch.ring(a, 16); if (G.sound.on && G.sound.c) G.sound.hiss(G.sound.c.currentTime, .6, .09, 900, 'lowpass', .8, .03, 300); };
  const petals = (n, p, r) => { for (let i = 0; i < n; i++) { a.set(p.x + (G.rng() - .5) * r, p.y + (G.rng() - .5) * r * .5, p.z + (G.rng() - .5) * r); throw_(3, a, (G.rng() - .5) * 3, 1 + 2.5 * G.rng(), (G.rng() - .5) * 3, 5.5, .34, .07); } };

  // ---- the ground under the pointer
  const ground = (px, py, o) => { const C = G.cam; o.set(G.flip ? -px : px, py, .5).unproject(C).sub(C.position).normalize(); if (o.y > -.012) { o.y = -.012; o.normalize(); } let l = 0, h = 1.5; for (let i = 0; i < 4; i++) { l = (h - C.position.y) / o.y; h = Math.max(0, hgt(clamp(C.position.x + o.x * l, -200, 200), clamp(C.position.z + o.z * l, -200, 200))); } return o.multiplyScalar(Math.min(l, 330)).add(C.position); };
  const under = (px, py, slack = 1) => { const C = G.cam; a.set(G.flip ? -px : px, py, .5).unproject(C).sub(C.position).normalize(); let bst = null, bs = 1e9; for (const h of things) { if (h === you || !h.on) continue; b.set(h.x - C.position.x, h.y + dot(h.w, MIDY) * h.size - C.position.y, h.z - C.position.z); const l = b.dot(a); if (l < 2) continue; const e = b.addScaledVector(a, -l).length(), r = Math.max(5.6 * h.size, l * .03) * slack; if (e < r && l + e * 3 < bs) { bs = l + e * 3; bst = h; } } return bst; };

  let sunAz = .2, sunEl = .15;
  const step = (dt, hero, t, s) => {
    S.t += dt; const auto = s.auto > .5, I = G.touch.input; S.auto = auto;
    // hands
    const keys = !I.force && (I.k.ArrowLeft || I.k.ArrowRight || I.k.ArrowUp || I.k.ArrowDown || I.k.KeyA || I.k.KeyD || I.k.KeyW || I.k.KeyS), down = I.force ? !!I.force.held : I.held; if (I.force) { s.px = I.force.px ?? I.force.x ?? 0; s.py = I.force.py ?? -(I.force.y ?? 0); }
    if (down && !S.was) { S.press = 0; S.cand = under(s.px, s.py); if (S.cand) { ground(s.px, s.py, c); S.ox = S.cand.x - c.x; S.oz = S.cand.z - c.z; S.sx = s.px; S.sy = s.py; } } if (down) S.press += dt;
    if (down && S.cand && !S.grab && (S.press > .32 || Math.hypot(s.px - S.sx, s.py - S.sy) > .035) && !(S.phase > 1 && S.cand.role === 'pair')) { S.grab = S.cand; S.grab.held = true; S.grab.free = true; S.grab.goal = null; S.grab.from = [S.grab.x, S.grab.z]; if (G.sound.on && G.sound.c) G.sound.pluck(74, G.sound.c.currentTime, .25); } if (S.grab) { ground(s.px, s.py, c); const k = Math.exp(-dt * 2.5); S.ox *= k; S.oz *= k; S.gx = clamp(c.x + S.ox, -EX - 28, EX + 28); S.gz = clamp(c.z + S.oz, Z0 - 28, Z1 + 28); const late = S.phase < 2 && S.t > 175 && S.grab.role === 'pair'; if (!down || late || S.phase > 1 && S.grab.role === 'pair') { S.grab.held = false; S.grab.act = 9; if (G.sound.on && G.sound.c) G.sound.drum(G.sound.c.currentTime, .2, 90); a.set(S.grab.x, S.grab.y, S.grab.z); G.touch.ring(a, 12); if (late) S.cross = 1; S.grab = null; } else if (S.grab.role !== 'you' && edge(S.grab.x, S.grab.z) > 6) once('edge', "Nobody's been out there."); } if (!down) S.cand = null; S.was = down;
    // you
    if (!auto && !S.grab) { if (keys) { const r = 26 * dt, ca = Math.cos(cm.az), sa = Math.sin(cm.az), ix = s.x / .85, iy = s.y / .8; mouse.x = clamp(you.x + (ix * ca + iy * sa) * 14, -EX - 26, EX + 26); mouse.z = clamp(you.z + (-ix * sa + iy * ca) * 14, Z0 - 26, Z1 + 26); } else if (I.force || I.mouse || I.pt) { ground(s.px, s.py, mouse); mouse.x = clamp(mouse.x, -EX - 26, EX + 26); mouse.z = clamp(mouse.z, Z0 - 26, Z1 + 26); } if (Math.hypot(mouse.x - you.x, mouse.z - you.z) > 1.5) you.goal = [mouse.x, mouse.z, 40]; S.led = S.t; }
    else if (auto && S.phase < 3) { const T = S.t; if (T < 3.4) you.goal = null; else if (T < 8) you.goal = [-54, 13, 6, .3]; else if (S.beat < 2) you.goal = [bride.x - 15, bride.z - 10, 10]; else if (S.beat < 4) you.goal = [groom.x + (S.beat < 3 ? 12 : 16), groom.z - 9, 30]; else if (S.phase < 2) you.goal = [groom.x + 17, groom.z - 15, 11]; else if (S.phase < 3) you.goal = [S.M.x + S.ux * 40 - S.vx * (S.kiss < 4 ? -6 : 27), S.M.z + S.uz * 40 - S.vz * (S.kiss < 4 ? -6 : 27), 14, 2.6]; }
    // more horse than a horse
    { const w = you.w; if (w[HORSE] > 1.2) once('more', "That's more horse than a horse."); else if (w[TEAPOT] > 1.2 && t > 6) once('more2', "Too much teapot."); }

    // the two of them. They always know where the other one is
    const dx = groom.x - bride.x, dz = groom.z - bride.z, d = Math.hypot(dx, dz) || 1, reach = (bride.tx || 8) + (groom.tx || 8);
    if (S.phase < 2) { S.q += (clamp(1 - (d - 16) / 136) - S.q) * (1 - Math.exp(-dt * 1.2)); const wait = t < 4.2 ? 0 : 1, hurry = 1 + 2.2 * ss(60, 120, S.t), loose = bride.free || groom.free, B = S.beat, pb = (bride.x - HOME[0][0]) / 152, pg = (HOME[1][0] - groom.x) / 152;
      S.bt += dt; if (B < 4 && (loose || S.phase) || B === 0 && t > 9.5 || B === 1 && (pb > .34 || S.bt > 15) || B === 2 && S.bt > 4 || B === 3 && (pg > .34 || S.bt > 15)) { S.beat = loose || S.phase ? 4 : B + 1; S.bt = 0; } const pace = wait * hurry * (loose ? 2.6 : 1) * (S.phase ? .8 : 1);
      for (const [h, o] of [[bride, groom], [groom, bride]]) { h.watch = o; if (h.held) continue; const v = pace * (loose ? 1 : [[1.2, 1.2], [3.6, .5], [1.1, 1.1], [.5, 3.6], [1.6, 1.6]][S.beat][h === bride ? 0 : 1]), need = d - reach; if (need > .05 || o.held) { let v_ = v; if (S.beat > 3 && !loose) { const rb = Math.max(.5, -bride.x - 8.5), rg = Math.max(.5, groom.x - 8.5); v_ = pace * 3.3 * (h === bride ? rb : rg) / (rb + rg); } const k = Math.min(v_, Math.max(0, need) * 1.2 + .15); h.goal = d > reach - .2 ? [h.x + (o.x - h.x) / d * 6, h.z + (o.z - h.z) / d * 6, wait ? (o.held ? v * 2.4 : k) : 0] : null; } else h.goal = null; h.turn = Math.atan2(-(o.z - h.z), o.x - h.x); }
      if (!S.phase && d < reach + 26) { S.phase = 1; } S.need = d - reach; bride.shut = groom.shut = S.phase === 1 && d < reach + 1.1 ? 1 : undefined; if (d < reach + .5 && !bride.held && !groom.held) { S.phase = 2; S.kiss = 0; S.at = S.t; S.M.set((bride.x + groom.x) / 2, 0, (bride.z + groom.z) / 2); S.ux = dx / d; S.uz = dz / d; S.vx = S.uz; S.vz = -S.ux; if (S.vz > 0) { S.vx *= -1; S.vz *= -1; S.flip = true; } else S.flip = false; S.M.y = Math.max(1.2, hgt(S.M.x, S.M.z)); flat.set(S.M.x, S.M.z, S.M.y, 0); what(S.M.x, S.M.z, S.base ||= new Float32Array(N)); near.x = S.M.x; near.z = S.M.z; bride.goal = groom.goal = null; ring_(); crowd(); G.soon(5.2, () => G.say(visit > 1 ? "Somebody blinked." : "Everybody squeeze in.")); } }
    if (S.phase >= 2) { S.kiss += dt; const K = S.phase === 2 ? ss(1.2, 6.5, S.kiss) : 1 - ss(5, 11, S.off); near.k = K; now_.wed = S.phase === 2 && S.kiss > 1 || S.off < 14 ? 1 : 0; bride.shut = groom.shut = S.kiss < 9 ? 1 : undefined; hills[0].set(S.M.x, S.M.z, 4.2 * ss(1, 6, S.kiss), 19); flat.w = .97 * ss(0, 2.2, S.kiss); flat.z = S.M.y + 4 * ss(1, 6, S.kiss); both.value = ss(9, 12, S.kiss); place.set(S.M.x - S.vx * 17, S.M.z - S.vz * 17, -S.vz, S.vx);
      if (S.phase === 2 && S.kiss > 14.5) { S.phase = 3; S.off = 0; bride.free = groom.free = false; bride.watch = groom.watch = null; } }
    if (S.phase === 3) { S.off += dt; leave(dt, t); }
    now_.near = S.phase >= 2 ? 1 : S.q;
    for (const h of [bride, groom]) { const w = h.w; let x = 0; let y = 0; for (let i = 0; i < N; i++) { x += w[i] * D.pos[i][D.tip * 3]; y += w[i] * (TOPS[i] ||= D.pos[i].reduce((m, v, j) => j % 3 === 1 && v > m ? v : m, 0)); } h.tx = x * h.size; h.tall = y * h.size; h.bow = S.phase === 2 ? -.10 * ss(0, 1, S.kiss) : S.phase === 1 ? -.04 : 0; }

    // everybody else
    for (const h of things) { if (h.role === 'pair' || h === you) continue; const e = Math.hypot(bride.x - h.x, bride.z - h.z), f = Math.hypot(groom.x - h.x, groom.z - h.z), w = e < f ? bride : groom; h.watch = S.phase < 3 ? w : bride; h.bow = h.role === 'road' && Math.min(e, f) < 19 && S.phase < 2 ? -.55 : 0; if ((h.role === 'road' || h.role === 'stray') && !h.goal && !h.free && S.phase < 2) h.turn = Math.min(e, f) < 36 ? Math.atan2(-(w.z - h.z), w.x + Math.sign(w.vx) * 5 - h.x) : h.set ? h.turn : undefined; if (h.goal && S.phase < 2) h.watch = null; if (S.beat > (h.kind === CHURCH ? 3 : 2) && !h.set && !h.free && h.role === 'far' && S.phase < 2) { h.set = 1; const p = WAIT[FAR.indexOf(h)], X = (bride.x + groom.x) / 2 + p[0], Z = (bride.z + groom.z) / 2 + p[1]; h.goal = [X, Z, clamp(Math.hypot(X - h.x, Z - h.z) / 13, 2, 9)]; } if (h.role === 'road' && !h.set && !h.free && S.q > .62 && S.phase < 3) { h.set = 1; h.goal = [h.x + Math.sign(h.x) * 17, h.z * 1.7, 3.2, h.x > 0 ? Math.PI + .5 : -.5]; } }
    you.watch = !auto && !keys ? null : bride;
    // everybody steps back to let them past, and nobody stands in front of the picture
    const near_ = S.phase < 3; if (S.phase || S.beat && S.cl > .3) { const C = G.cam.position, mx = (near_ ? cm.f.x : (bride.x + groom.x) / 2) - C.x, mz = (near_ ? cm.f.z : (bride.z + groom.z) / 2) - C.z, L = Math.hypot(mx, mz) || 1, ux = mx / L, uz = mz / L; if (near_ || S.off > 2) for (const h of things) { if (h.role === 'pair' || h.held || h === you && !auto && (!near_ || S.kiss > 5)) continue; const x = h.x - C.x, z = h.z - C.z, l = x * ux + z * uz; let e = -x * uz + z * ux; const r = near_ ? 6 + 7 * h.size + Math.max(0, l) * .05 : 9 + 7 * h.size * (h.kind === CHURCH ? 1.5 : 1) + Math.max(0, l) * .06; if (l > -6 && l < L + (near_ ? -9 : 5) && Math.abs(e) < r) { const k = (e < 0 ? -1 : 1) * (near_ ? 24 : 15) * ss(0, .5, 1 - Math.abs(e) / r + .12) * dt; h.x -= uz * k; h.z += ux * k; if (h.goal && !near_) { const gx = h.goal[0] - C.x, gz = h.goal[1] - C.z; if (Math.abs(-gx * uz + gz * ux) < r) h.goal = null; } } } }
    for (const h of things) live(h, dt, t);
    // a nose each, and they touch
    if (S.phase === 2) { bride.at(D.tip, tipA); groom.at(D.tip, tipB); const g = (tipB.x - tipA.x) * S.ux + (tipB.z - tipA.z) * S.uz - .1, k = .5 * g * (1 - Math.exp(-dt * 4)); bride.x += S.ux * k; bride.z += S.uz * k; groom.x -= S.ux * k; groom.z -= S.uz * k; }
    draw(t); fly(dt); sky(dt, t);
    if (!S.gone) { const last = S.phase === 3 && (S.off > (auto ? 27 : 33)); if (last) { S.gone = true; a.set((bride.x + groom.x) / 2, bride.y + 5, (bride.z + groom.z) / 2).project(G.cam); G.go(null, { x: clamp(a.x * .5 + .5, .1, .9), y: clamp(a.y * .5 + .5, .1, .9), picture: true }); } }
  };
  // places in the line for the picture, before anyone knows where it'll be
  const WAIT = [[-58, -12], [-66, -4], [60, 34], [70, -8], [-74, -16], [64, 38]], SPOT = [[-36, 15], [-28, 7], [36, 15], [48, 23], [-49, 24], [25.5, 7]], KIN = [CHAIR, CHURCH, HORSE, PEAR, HORSE, TEAPOT];
  const SMALL = [[-20.5, 15], [-43, 5], [-31, -4], [20.5, 15.5], [44, 5], [31, -5], [-57, 12], [57, 11]], small = things.filter(h => h.role === 'road');
  const crowd = () => { small.forEach((h, i) => { if (h.held || h.free) return; const [x, z] = SMALL[i], X = S.M.x + S.ux * x - S.vx * z, Z = S.M.z + S.uz * x - S.vz * z; h.set = 1; h.goal = [X, Z, clamp(Math.hypot(X - h.x, Z - h.z) / 4.5, 4, 10), Math.atan2(-S.uz, S.ux) + (x > 0 ? Math.PI + .5 : -.5)]; }); FAR.forEach((h, i) => { if (h.held || h.free) return; const [x, z] = SPOT[i], X = S.M.x + S.ux * x - S.vx * z, Z = S.M.z + S.uz * x - S.vz * z; h.set = 1; h.goal = [X, Z, clamp(Math.hypot(X - h.x, Z - h.z) / 4, 5, 12), Math.atan2(-S.uz, S.ux) + (x > 0 ? Math.PI + .35 : -.35) * 1]; odd.push({ x: X, z: Z, a: FAR[i].kind, b: KIN[i] }); }); };
  const ring_ = () => { if (!G.sound.on || !G.sound.c) return; const s = G.sound, t = s.c.currentTime; [79, 74, 71, 67].forEach((m, i) => { for (let j = 0; j < 3; j++) for (const [r, v, l] of [[1, .05, 3], [2, .02, 2], [2.41, .018, 1.4]]) s.tone(F(m) * r, t + 1.4 + j * 1.6 + i * .30, l, v, 'sine', s.band, .004, l * .95); }); };

  // ---- off they go. Every few steps they're something else, and nobody's ever been it before
  const NEW = [[SWAN, CHAIR, .55], [ELEPHANT, PEAR, .50], [BOAT, CHURCH, .62], [WHALE, CHAIR, .55], [CHURCH, SWAN, .50], [SWAN, PEAR, .60], [ELEPHANT, CHURCH, .55]]; const mine = new Float32Array(N);
  const leave = (dt, t) => { const T = S.off, v = 7.2 * ss(1.4, 5, T), bend_ = 24 * ss(70, 125, S.run || 0); for (const [h, sd] of [[bride, S.flip ? 1 : -1], [groom, S.flip ? -1 : 1]]) { const l = lerp(8, 5.6, ss(1, 4, T)) * sd, f = T < 1.2 ? 0 : S.run || 0; h.goal = [S.M.x + S.ux * (l + bend_) + S.vx * (f + 6), S.M.z + S.uz * (l + bend_) + S.vz * (f + 6), Math.max(v, 2)]; if (T < 1.2) { h.goal = null; h.turn = Math.atan2(-S.vz, S.vx); } h.shut = undefined; } S.run = (S.run || 0) + v * dt;
    const cx = (bride.x + groom.x) / 2, cz = (bride.z + groom.z) / 2, ed = edge(cx, cz); mine.set(S.base); const k = ss(-8, 8, ed); if (k > 0) { const j = Math.max(0, (S.run - (S.r0 ??= S.run)) / 17), i = Math.floor(j), f = ss(.12, .88, j - i); t2.set(S.base); for (const [n, g] of [[i, 1 - f], [i + 1, f]]) { const [A, B, q] = NEW[n % NEW.length]; t2[A] += q * g; t2[B] -= q * g * .75; for (let n = 0; n < N; n++) t2[n] -= S.base[n] * q * g * .25; } for (let n = 0; n < N; n++) mine[n] = lerp(mine[n], t2[n], k); }
    (bride.mine ||= new Float32Array(N)).set(mine); (groom.mine ||= new Float32Array(N)).set(mine);
    if (ed > -30) { walk.x = cx - S.vx * Math.max(0, ed + 6); walk.y = cz - S.vz * Math.max(0, ed + 6); if (S.wx === undefined) { S.wx = cx; S.wz = cz; } walk.set(S.wx, S.wz, cx + S.vx * 12, cz + S.vz * 12); un.uWalkR.value = 46 * ss(-30, 30, ed); }
    for (const h of things) if (h.role !== 'pair' && h !== you && !h.goal && !h.held) h.turn = Math.atan2(-(cz - h.z), cx - h.x); }; // everybody stays and watches them go

  // ---- flowers
  const e0 = new THREE.Euler();
  const bloom = (dt, t) => { const on = S.phase >= 2, gr = on ? ss(.6, 5.4, S.kiss) * 1.02 : 0; stems.visible = gr > .01; U.uRoomU.value.x = gr; const yaw = Math.atan2(-S.uz, S.ux); gate.position.set(S.M.x + S.vx * 3.2, hgt(S.M.x + S.vx * 3.2, S.M.z + S.vz * 3.2) - .3, S.M.z + S.vz * 3.2); gate.rotation.set(0, yaw, 0); gate.updateMatrix(); if (stems.visible) { stems.matrixAutoUpdate = false; stems.matrix.copy(gate.matrix); } const ca = Math.cos(yaw);
    for (let i = 0; i < NF_; i++) { const f = buds[i]; f.k = on ? ss(f.u - .02, f.u + .10, gr) : 0; if (f.off > 0) f.off -= dt; const k = f.k * (f.off > 0 ? 1 - ss(0, .3, 6 - f.off) * ss(0, 3, f.off) : 1), s = f.s * k * (1 + .25 * bell((gr - f.u) * 5)); if (s < .01) { blooms.setMatrixAt(i, Z_); continue; } q1.copy(f.q); m0.compose(c.copy(f.p).setZ(f.p.z * (Math.sign(-S.vz * ca) || 1)), q1, a.setScalar(s)); if (i % 1 === 0) { m1.makeRotationX(0); } blooms.setMatrixAt(i, m0.premultiply(gate.matrix)); }
    // one each, from the start
    [bride, groom].forEach((h, i) => { h.at(D.pin, a); q1.setFromEuler(e0.set(.9 * (1), 0, .25)); q0.setFromAxisAngle(Y, cm.az + .25).multiply(q1); m0.compose(a, q0, b.setScalar(.78 * h.size)); blooms.setMatrixAt(NF_ + i, m0); }); blooms.instanceMatrix.needsUpdate = true; if (on && S.phase === 2 && S.kiss > 4 && G.rng() < dt * 5) { const f = buds[Math.floor(G.rng() * NF_)]; c.copy(f.p).applyMatrix4(gate.matrix); throw_(3, c, (G.rng() - .5) * 1.2, .2, (G.rng() - .5) * 1.2 - S.vz, 7, .30, .035); } };
  const fly = dt => { bloom(dt, S.t); bits.forEach((o, i) => { if (o.t > o.L) { if (!o.z) { spray.setMatrixAt(i, Z_); o.z = 1; } return; } o.z = 0; o.t += dt; o.v.y -= 26 * o.g * dt; if (o.g < .2) o.v.multiplyScalar(Math.exp(-dt * 1.4)); o.p.addScaledVector(o.v, dt); const gy = Math.max(0, hgt(o.p.x, o.p.z)) + .1; if (o.p.y < gy && o.g > .02) { o.p.y = gy; o.v.set(0, 0, 0); if (o.k !== 3 && o.g > .5) o.t = Math.max(o.t, o.L - .12); } const u = o.t / o.L, e = Math.min(1, o.t * 14) * (1 - ss(.75, 1, u)); if (o.k === 3) { q0.setFromEuler(e0.set(o.a + o.t * 2.1, o.a * 2, o.t * 1.6)); m0.compose(o.p, q0, a.set(o.s * e, o.s * .16 * e, o.s * .7 * e)); o.p.x += Math.sin(o.t * 2 + o.a) * dt * .8; } else if (o.k === 1 || o.k === 4) { m0.compose(o.p, q0.identity(), a.setScalar(o.s * (.4 + 1.6 * u) * (1 - ss(.45, 1, u)) * Math.min(1, o.t * 8))); } else { const l = Math.min(2.6, 1 + o.v.length() * .10); q0.setFromUnitVectors(Y, b.copy(o.v).normalize()); m0.compose(o.p, q0, a.set(o.s * e, o.s * e * l, o.s * e)); } spray.setMatrixAt(i, m0); }); spray.instanceMatrix.needsUpdate = true; };

  // ---- near things from the fine net, everything else from the coarse one
  const draw = t => { const C = G.cam.position; for (const h of things) h.dist = Math.hypot(h.x - C.x, h.y - C.y, h.z - C.z) / h.size * (h.role === 'pair' ? .5 : 1); const o = [...things].sort((x, y) => x.dist - y.dist); let nf = 0, nc = 0; const af = fine?.geometry.attributes.aRow, ac = coarse.geometry.attributes.aRow, ad = dark.geometry.attributes.aRow; o.forEach((h, i) => { if (nf < NF && h.dist < 190) af.array[nf++] = h.row; else ac.array[nc++] = h.row; ad.array[i] = h.row + NT; }); if (fine) { fine.count = nf; af.needsUpdate = true; } coarse.count = nc; dark.count = o.length; ac.needsUpdate = ad.needsUpdate = true; tI.needsUpdate = true; };

  // ---- the sun goes along rather than down, the way it does in the far north
  const sky = (dt, t) => { const wed = S.phase >= 2 ? 1 : 0, aim = wed ? Math.atan2(-S.vz, S.vx) + .012 + (S.phase === 3 ? .92 * ss(0, 9, S.orb) : 0) : lerp(.17, 1.42, ss(.02, .86, S.q)); sunAz += (aim - sunAz) * (1 - Math.exp(-dt * (t < .2 ? 99 : .8))); const el = lerp(.135, .235, ss(.05, .8, S.q)) + (S.phase === 2 ? .115 * ss(4, 9, S.kiss) : S.phase === 3 ? .115 * (1 - ss(1, 8, S.off)) : 0); S.dip += dt; const dip = ss(0, 1.3, S.dip) * (1 - ss(2.6, 5, S.dip)); sunEl += (el - sunEl) * (1 - Math.exp(-dt * (t < .2 ? 99 : 1))); const E = lerp(sunEl, .045, dip); U.uSun.value.set(Math.cos(sunAz) * Math.cos(E), Math.sin(E), -Math.sin(sunAz) * Math.cos(E)); { const D_ = lerp(lerp(.135, .055, ss(.3, .9, S.q)) - .105 * ss(3, 11, S.kiss), -.09, dip); disc.value.set(Math.cos(sunAz) * Math.cos(D_), Math.sin(D_), -Math.sin(sunAz) * Math.cos(D_)); } S.sh = c.set(cm.f.x, 0, cm.f.z).clone(); R.light(0, V().copy(U.uSun.value).multiplyScalar(620).add(S.sh), [1, 1, 1], 0, 1e5, 0);
    // the hills you've raised
    for (let i = 1; i < LIVE; i++) { const h = hills[i]; if (!h.a) continue; h.b += dt; const u = h.b; h.z = h.a * ss(0, .9, u) * (1 + .25 * Math.sin(u * 7) * Math.exp(-u * 2.2)) * (1 - ss(13, 18, u)); if (u > 18) { h.a = 0; h.z = 0; } } };

  // ---- where to look from
  const view = (cam, dt, t, snap) => { const asp = cam.aspect, wide = Math.min(asp, 1.9), fit = (w, h) => Math.max(w * lerp(1, .74, clamp((1.1 - asp) / .5)) / (2 * Math.tan(cm.fov * Math.PI / 360) * wide), h / (2 * Math.tan(cm.fov * Math.PI / 360))), q = S.q; let fx, fy, fz, d, az, el, rate = 1.1;
    const mx = (bride.x + groom.x) / 2, mz = (bride.z + groom.z) / 2, port = clamp(1.2 - asp, 0, .7), big = clamp(((bride.tall || HIGH) + (groom.tall || HIGH)) / 2 / HIGH, .8, 1.8);
    if (S.phase < 2) { const k = ss(.03, .36, q), k2 = ss(.46, .90, q), D = Math.hypot(groom.x - bride.x, groom.z - bride.z), B = S.beat; S.cl += ((S.auto ? 1 : S.grab ? 0 : .45) - S.cl) * (1 - Math.exp(-dt * (S.auto ? .7 : 2.2)));
      fx = lerp(bride.x + 16, mx, k); fz = lerp(bride.z + 7, mz - 6, k) + 4 * k2; fy = lerp(6.2, 0, k) + 6.5 * k2; az = lerp(lerp(-1.30, -.34, k), 0, k2); el = lerp(lerp(.135, .36, k), .17, k2); { const z = S.phase ? 1 - ss(0, 13, S.need ?? 9) : 0; d = lerp(lerp(fit(58, 38), fit(130, 88), k), lerp(fit(clamp(D + 20, 38, 90), 25), fit(29, 17), z), k2); d *= lerp(1, big > 1 ? 1 + 1.3 * (big - 1) : big, k2); fy += (1.6 * z + 9 * (big - 1) + Math.max(0, (bride.y + groom.y) / 2 - 2)) * k2; el = lerp(el, .075, z * k2); }
      // alongside her, then along the road to him, then alongside him
      if (B > 0) { const sb = ss(0, 4.5, B > 1 ? 9 : S.bt), x = B < 2 ? 0 : B > 2 ? 1 : ss(0, 4, S.bt), last = B > 3 ? 1 - ss(0, 5, S.bt) : 1, cl = sb * last * S.cl, pb = clamp((bride.x - HOME[0][0]) / 152 / .34), pg = clamp((HOME[1][0] - groom.x) / 152 / .34), h = 26 * Math.sin(Math.PI * x);
        if (cl > .001) { rate = 2.3; fx = lerp(fx, lerp(bride.x + 1.6, groom.x - 1.3 - 1.2 * clamp(1.1 - asp), x), cl); fz = lerp(fz, lerp(bride.z, groom.z, x), cl); fy = lerp(fy, lerp(bride.y + 5.9, groom.y + 7.2, x) - .12 * h, cl); az = lerp(az, lerp(lerp(-.72, .34, pb), lerp(.52, -.26, pg), x), cl); el = lerp(el, .085 + .006 * h, cl); d = lerp(d, lerp(fit(26, 17), fit(28, 20), x) + h, cl); } }
      const p = S.auto ? 0 : .26 * (1 - .5 * S.cl); fx = lerp(fx, you.x, p * (1 - k2 * .7)); fz = lerp(fz, you.z, p * .7 * (1 - k2 * .7)); }
    else if (S.phase === 2) { const T = S.kiss, k = ss(4.4, 11.2, T); const w = Math.atan2(-S.vx, -S.vz); fx = S.M.x - S.vx * lerp(0, 11, k); fz = S.M.z - S.vz * lerp(0, 11, k); fy = flat.z + lerp(8.5 * big, 3.4, k); az = w; el = lerp(.06, .265, k); d = lerp(fit(24, 14.5) * big, fit(84, 54), k); rate = lerp(1.1, .95, k); }
    // after them, under the arch, straight through the middle of it. It doesn't start to come round till it's out the other side
    else { const T = S.off, k = ss(0, 5.5, T), w = Math.atan2(-S.vx, -S.vz), C = cam.position, thru = (C.x - S.M.x) * S.vx + (C.z - S.M.z) * S.vz - 6; if (T > 2 && thru > 0) S.orb += dt; const o = ss(0, 9, S.orb), l = (mx - S.M.x) * S.vx + (mz - S.M.z) * S.vz, sx = (mx - S.M.x) * S.ux + (mz - S.M.z) * S.uz, al = lerp(-11, l - 1, k);
      fx = S.M.x + S.vx * al + S.ux * sx * o; fz = S.M.z + S.vz * al + S.uz * sx * o; fy = lerp(flat.z + 3.4, (bride.y + groom.y) / 2 + 6.2, k); az = w + 1.0 * o; el = lerp(.265, .125, k) + .05 * o; d = lerp(lerp(fit(84, 54), fit(27, 23), k), fit(66, 42), o); rate = 1.7; }
    if (calm) rate *= .7; const u = snap ? 1 : 1 - Math.exp(-dt * rate * lerp(.5, 1.6, clamp(t / 6))); cm.f.x += (fx - cm.f.x) * u; cm.f.y += (fy - cm.f.y) * u; cm.f.z += (fz - cm.f.z) * u; cm.d += (d - cm.d) * u; let da = az - cm.az; da = Math.atan2(Math.sin(da), Math.cos(da)); cm.az += da * u; cm.el += (el - cm.el) * u;
    const st = G.steer || {}, sway = S.auto || calm || !G.touch.input.mouse ? 0 : 1; cm.sx = lerp(cm.sx || 0, clamp(st.px || 0, -1, 1) * .10 * sway, 1 - Math.exp(-dt * 1.5)); const A = cm.az + (calm ? 0 : .012 * Math.sin(t * .21)) + cm.sx, E = cm.el, ce = Math.cos(E); cam.position.set(cm.f.x + Math.sin(A) * ce * cm.d, cm.f.y + Math.sin(E) * cm.d, cm.f.z + Math.cos(A) * ce * cm.d); const gy = Math.max(0, hgt(cam.position.x, cam.position.z)) + 3.2; if (cam.position.y < gy) cam.position.y = gy; cam.up.set(0, 1, 0); cam.fov = cm.fov; cam.lookAt(cm.f); mood.value.y = .0035 * clamp(80 / cm.d, .35, 1.2); };
  return { own: true, show: 400, puff: 'bird', things, S, near, hills, gate, buds,
    enter(f) { visit = R.visits_ || 1; first = f; Object.assign(S, { phase: 0, t: 0, q: 0, kiss: 0, off: 0, gone: false, dip: 9, grab: null, was: false, said: {}, run: 0, r0: undefined, wx: undefined, orb: 0, beat: 0, bt: 0, cl: 1, home: 0, cand: null, auto: true }); near.k = 0; odd.length = 0; flat.set(0, 0, 0, 0); now_.wed = 0; now_.near = 0; un.uWalkR.value = 0; walk.set(0, -200, 0, -200); both.value = 0; for (const h of hills) h.set(0, 0, 0, 10), h.a = 0; for (const h of things) { h.set = 0; h.mine = null; h.shut = undefined; h.turn = undefined; h.keep = undefined; h.watch = null; h.back(); h.neck = null; } if (visit > 1) { you.was.fill(0); you.was[TEAPOT] = you.was[HORSE] = .5; you.size = .5; } for (const b of bits) b.t = 9, b.L = 1, b.z = 0; for (const b of buds) b.k = b.off = 0; sunAz = .17; sunEl = .135; mouse.set(-45, 0, 35.4); if (visit > 1) { you.x = mouse.x = -55; you.z = mouse.z = 15; you.yaw = you.keep = .3; }
      const u = G.u; U.uAmb.value = 0; U.uExp.value = 1; U.uShB.value = .12; U.uSoft.value = .15; u.uFog.value = 0; mood.value.set(3.6, .0035, 0, 0); for (const h of things) live(h, .001, 0); },
    step, view,
    shadow: () => { const r = S.phase === 0 ? lerp(100, 72, ss(.2, .7, S.q)) : S.phase === 1 ? 66 : S.phase === 2 ? 66 : 72; return { at: S.sh || V(), fov: 2 * Math.atan(r / 620) * 180 / Math.PI, near: 300, far: 1100 }; },
    touch: () => things.filter(h => h.on && h !== S.grab).map(h => h.tt ||= { p: () => (h.tp ||= V()).set(h.x, h.y + dot(h.w, MIDY) * h.size, h.z), r: () => 5.6 * h.size, quiet: 1, f: () => { if (S.phase === 2 && h.role === 'pair') { petals(14, tipA.set(S.M.x, S.M.y + 16, S.M.z), 26); return; } h.poke(); a.set(h.x, h.y, h.z); G.touch.ring(a, 13 * h.size + 3); if (h.role === 'pair' && S.phase < 2) (h === bride ? groom : bride).poke(1.1); } }),
    hand: () => S.grab || under(G.touch.input.px, G.touch.input.py) ? true : false,
    poke(h) { const s = G.sound; if (h.sky) { const d = Math.acos(clamp(h.d.dot(disc.value), -1, 1)) * 57.3; if (d < 7) { S.dip = S.dip < 5 ? S.dip : 0; if (s.on && s.c) { const t = s.c.currentTime, o = s.tone(F(67), t, 3.2, .06, 'sine', s.band, .3, 1.4); o.frequency.linearRampToValueAtTime(F(55), t + 1.3); o.frequency.linearRampToValueAtTime(F(67), t + 3); } return true; } return false; }
      const x = h.p.x, z = h.p.z; if (S.phase >= 2 && stems.visible) { let n = 0; for (const f of buds) { c.copy(f.p).applyMatrix4(gate.matrix); const l = b.copy(c).sub(h.o).dot(h.d); if (b.addScaledVector(h.d, -l).length() < 3.4 && f.off <= 0) { f.off = 6; for (let i = 0; i < 3; i++) throw_(3, c, (G.rng() - .5) * 5, 1 + 3 * G.rng(), (G.rng() - .5) * 5, 6, .34, .06); n++; } } if (n) { if (s.on && s.c) for (let i = 0; i < 4; i++) s.pluck([79, 83, 86, 91][i], s.c.currentTime + i * .07, .2); return true; } }
      const g = hgt(x, z); if (edge(x, z) < 0 && g < 0) { splash({ x, z }, 14); for (const o of things) if (o.wet && Math.hypot(o.x - x, o.z - z) < 26) o.poke(.25); return true; }
      let i = 1; for (let j = 1; j < LIVE; j++) if (!hills[j].a) { i = j; break; } else if (hills[j].b > hills[i].b) i = j; Object.assign(hills[i], { x, y: z, w: 7.5, a: 5.2, b: 0, z: 0 }); G.touch.ring(h.p, 14); if (s.on && s.c) { const t = s.c.currentTime, o = s.tone(F(43), t, .9, .12, 'sine', s.band, .05, .5); o.frequency.linearRampToValueAtTime(F(55), t + .5); } return true; } };
}
