// Four billion years over one patch of ground.
import * as THREE from '../lib/three.module.js';
import { Build, V, rnd, geometry } from '../build.js';
import { NOISE } from '../ink.js';
export const info = { lights: 2 };
export const print = [0x17161f, 0x3c4a63, 0x8a9296, 0xe6cf9e, 0xfdf6e2];
export const band = { bpm: 66, lute: 1, organ: .5, sparse: .5, wet: .8, slow: 1 };
export const says = [["Hold on if you see something you like."], ["Same spot as before."]];

// ---- the ground is a grid that gets finer towards your feet, so it's equally crisp near and far
const MAP = `const float TH=2.1,R0=24.,LR=3.87;
vec2 W(vec2 q){float a=(q.x-.5)*TH,r=R0*exp(q.y*LR);return vec2(sin(a),-cos(a))*r;}
vec2 IW(vec2 w){return vec2(atan(w.x,-w.y)/TH+.5,log(max(length(w),1.)/R0)/LR);}
`;
const BELT = `uniform vec4 uBelt[3],uBelB[3];
float belt(int i,vec2 w){vec4 b=uBelt[i],e=uBelB[i];float s=dot(w,b.xy)-b.z,l=dot(w,vec2(-b.y,b.x));
  s+=70.*(vn(vec2(l*.010+e.z,e.z))-.5)+22.*(vn(vec2(l*.035,e.z+3.))-.5);float m=.25+1.25*vn(vec2(l*.016+e.z*3.,e.z));float x=s/b.w;return e.x*m*exp(-x*x*(x>0.?2.6:.8));}
`;
// one step of rock: it's pushed up, rivers find their way down it and carry it off
const SIM = `layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; in vec2 vUv;
uniform highp sampler2D tS,tV; uniform vec2 uN; uniform float uDt,uT; uniform vec4 uEnv,uEnw,uPlot,uPoke; uniform vec4 uFoot[2];
${NOISE}${MAP}${BELT}
const ivec2 D[8]=ivec2[8](ivec2(1,0),ivec2(0,1),ivec2(-1,0),ivec2(0,-1),ivec2(1,1),ivec2(-1,1),ivec2(-1,-1),ivec2(1,-1));
const float OP[8]=float[8](2.,3.,0.,1.,6.,7.,4.,5.);
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy),M=ivec2(uN)-1;vec4 s=texelFetch(tS,p,0),v=texelFetch(tV,p,0);
  vec2 w=W(vUv);float r=length(w),c=r*TH/uN.x,h=s.x,sea=uEnv.x;
  float A=c*c,hl=h,dl=c,dir=-1.,best=0.,av=0.,au=0.,mv=0.,mi=0.,me=0.;
  for(int i=0;i<8;i++){ivec2 q=clamp(p+D[i],ivec2(0),M);vec4 n=texelFetch(tS,q,0),nv=texelFetch(tV,q,0);float L=(i<4?1.:1.4142)*c;
    if(abs(n.w-OP[i])<.5)A+=n.y;float g=(h-n.x)/L;float gg=g*(.80+.4*h21(vec2(p)*1.7+float(i)*13.));if(gg>best){best=gg;dir=float(i);hl=n.x;dl=L;}
    float k=i<4?.2:.05;av+=n.x*k;au+=n.z*k;mv=max(mv,nv.r*(i<4?1.:.9));mi+=nv.g*k;me=max(me,nv.b);}
  A=min(A,60000.);
  // what the deep is doing: slow continents, and mountain belts coming in like surf
  float far=smoothstep(185.,350.,r),near=1.-smoothstep(84.,140.,r);
  vec2 dr=w*.0042+vec2(uT*.030,uT*.011);float base=(fbm(dr)-.47)*70.+uEnv.w;base-=uEnv.z*exp(-pow((r-225.)/75.,2.));base=mix(base,uPlot.y+1.2*(vn(w*.05)-.5)-smoothstep(60.,150.,r)*3.,near);
  float up=(base-h)*mix(.14,.9,near);for(int i=0;i<3;i++)up+=belt(i,w)*far;
  {vec2 d=w-uPoke.xy;up+=uPoke.w*exp(-dot(d,d)/(uPoke.z*uPoke.z));}
  float land=smoothstep(sea-1.5,sea+.5,h);float k=uDt*uEnv.y*sqrt(A)/dl*mix(.02,1.,land)*(1.-.75*smoothstep(.3,1.,v.g));
  float nh=h+uDt*up;if(dir>=0.)nh=(nh+k*hl)/(1.+k);else nh+=uDt*4.;
  nh+=(av-h)*min(.24,uDt*mix(1.2,.5,land)*(.4+c*.35)/(c));
  float tal=1.3;if(best>tal)nh-=(best-tal)*dl*.22;
  for(int i=0;i<2;i++){vec4 f=uFoot[i];if(f.w>0.){vec2 d=(w-f.xy)*vec2(1.25,.8);float q=dot(d,d)/(f.z*f.z);nh=mix(nh,min(nh,sea-2.),f.w*uDt*6.*smoothstep(1.2,.7,q));nh+=f.w*uDt*5.*exp(-pow((sqrt(q)-1.3)*4.,2.));}}
  // green: it creeps in from the wet places
  float ex=h-sea,dry=uEnw.z;float snow=uEnw.x;float suit=smoothstep(.2,1.5,ex)*smoothstep(snow-6.,snow-22.,h+16.*vn(w*.03))*smoothstep(1.25,.75,best)*(1.-dry);
  float wetp=smoothstep(6.,60.,A);float seed=step(.9992,h21(vec2(p)+floor(uT*7.)*3.1))*wetp*uEnw.y;
  float g=v.r;g+=uDt*(uEnw.y*(16.*mv*(1.-g)*suit+.0)-(1.-suit)*3.*g-(1.-step(.01,uEnw.y))*3.*g)+seed*.6;g=clamp(g,0.,1.);
  // ice: comes down the valleys and goes back
  float line_=snow+18.*(vn(w*.022+3.)-.5)+9.*(vn(w*.09)-.5)-6.*smoothstep(10.,400.,A);float iw=smoothstep(line_-3.,line_+7.,h);float ic=v.g+(iw-v.g)*min(1.,uDt*2.2)+(mi-v.g)*.12;
  // people: sparks along the water
  float em=v.b;float good=smoothstep(.3,1.,ex)*smoothstep(26.,8.,ex)*smoothstep(.6,.2,best);float sd=step(.9985,h21(vec2(p)*1.3+floor(uT*9.)*1.7))*wetp*uEnw.w;em+=uDt*(uEnw.w*3.4*me*(1.-em)*good*(.25+1.5*vn(w*.05+uT*.2))-(1.6-uEnw.w)*1.1*em)+sd*.7*good;
  o0=vec4(nh,A,(mix(s.z,au,.05)+uDt*up)*(1.-.10*uDt),dir);o1=vec4(g,clamp(ic,0.,1.),clamp(em,0.,1.),1.);
}`;
// what the pen needs to know: height, slope, ice, green, sparks, rivers
const LOOK = `layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; in vec2 vUv; uniform highp sampler2D tS,tV; uniform vec2 uN;
${MAP}
void main(){ivec2 p=ivec2(gl_FragCoord.xy),M=ivec2(uN)-1;vec4 s=texelFetch(tS,p,0),v=texelFetch(tV,p,0);float a=(vUv.x-.5)*TH,r=R0*exp(vUv.y*LR),c=r*TH/uN.x;
  float hu=texelFetch(tS,clamp(p+ivec2(1,0),ivec2(0),M),0).x-texelFetch(tS,clamp(p-ivec2(1,0),ivec2(0),M),0).x,hv=texelFetch(tS,clamp(p+ivec2(0,1),ivec2(0),M),0).x-texelFetch(tS,clamp(p-ivec2(0,1),ivec2(0),M),0).x;
  vec2 g=(vec2(sin(a),-cos(a))*hv+vec2(cos(a),sin(a))*hu)/(2.*c);o0=vec4(s.x,v.g,v.r,v.b);o1=vec4(g,log2(max(1.,s.y/(c*c))),s.z);}`;
const FIRST = `layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; in vec2 vUv; ${NOISE}${MAP}
void main(){vec2 w=W(vUv);o0=vec4(-6.+10.*vn(w*.02)+3.*vn(w*.1),0.,0.,-1.);o1=vec4(0.,0.,0.,1.);}`;

const SKYF = `
// the whole sky turns about a point just under the horizon
vec3 P_=normalize(vec3(.10,-.44,-.90)),E1=normalize(vec3(0,1,0)-P_*P_.y),E2=cross(P_,E1);`;
export const surf = {
  // land
  170: `vec4 a=texture(uPage,uv),b=texture(uRelief,uv);vec2 g=b.xy;float r=length(vP.xz),sl=length(g);
    float bm=smoothstep(620.,120.,r)*smoothstep(.05,.6,sl)*(1.-a.y*.75);vec2 bp=vP.xz*.5;g+=(vec2(vn(bp+.5)-vn(bp-vec2(.5,-.5)),vn(bp+vec2(.5,.7))-vn(bp-vec2(-.5,.7)))*.6+.6*(vec2(vn(vP.xz*.19),vn(vP.xz*.19+9.))-.5))*bm;
    n=normalize(vec3(-g.x,1.,-g.y));vn_=normalize(mat3(viewMatrix)*n);float st=smoothstep(.10,.36,1.-n.y),ex=vP.y-uSkin[0],ice=a.y,gr=smoothstep(.25,.6,a.z+.35*(vn(vP.xz*.35)-.5));
    hp=vP;hd=normalize(vec3(.62,.66,.42));sp=5.2;alb=.94-.10*fbm(vP.xz*.03)-.10*smoothstep(0.,30.,ex)*(1.-st);pig=mix(vec3(uSkin[1],uSkin[2],uSkin[3]),vec3(uSkin[4],uSkin[5],uSkin[6]),st);pa=.85;
    // beds of rock, folded by whatever folded them
    float ro=(vP.y-b.w)*.13+1.5*vn(vP.xz*.02),la=abs(fract(ro)-.5),far=smoothstep(800.,260.,vZ);ink=line(abs(la-.25),.03)*.6*st*far*(1.-gr);alb-=.20*step(.55,h11(floor(ro)*1.7+3.))*st;
    // rivers
    float rv=smoothstep(8.6,10.6,b.z)*smoothstep(-.3,.4,ex)*(1.-ice)*smoothstep(1.2,.5,sl);
    // wet sand
    {vec2 wv=vP.xz*.16;float dn=vn(vec2(wv.x*.35+wv.y*.9,wv.y*.5)+.8*vn(wv*.4));float rp=line(abs(fract(dn*7.)-.5),.045)*(1.-st)*smoothstep(240.,60.,r)*step(.42,vn(wv*.7+4.));ink=max(ink,rp*.42*(1.-gr));}
    float wet=smoothstep(2.6,.2,ex)*(1.-st);pig=mix(pig,vec3(.92,.80,.62),wet);alb-=.10*wet;
    // forest: little marks all leaning the same way
    if(gr>.01){float k=r<150.?1.5:r<300.?.8:.42;vec2 q=vP.xz*k;vec2 c=floor(q),f=fract(q)-.5-.5*(h22(c)-.5);float tr=length(f*vec2(1.,.8));float tk=line(abs(tr-.30),.07)*step(f.x*.6-f.y,.12);ink=max(ink*(1.-gr),tk*gr*.85*smoothstep(900.,200.,vZ));alb=mix(alb,.80-.16*h21(c+3.)-.14*st,gr);pig=mix(pig,vec3(uSkin[7],uSkin[8],uSkin[9]),gr);hs=mix(hs,.85,gr);}
    if(rv>.01){alb=mix(alb,.98,rv);pig=mix(pig,vec3(.62,.86,.95),rv);ink*=1.-rv;hs*=1.-rv*.7;}
    if(ice>.01){float i=smoothstep(.35,.6,ice+.25*(vn(vP.xz*.16)-.5)-.18*smoothstep(.45,.9,1.-n.y));alb=mix(alb,1.10,i);pig=mix(pig,vec3(.90,.96,1.),i);ink*=1.-i;ink=max(ink,i*line(abs(fract(vP.y*.22+2.*vn(vP.xz*.05))-.5),.03)*.35*smoothstep(500.,160.,vZ));hs=mix(hs,.72,i);wrapL=mix(wrapL,.30,i);}
    // people
    float em=a.w*smoothstep(-.2,.3,ex);if(em>.02){vec2 q=vP.xz*(r<220.?.9:.42);vec2 c=floor(q);float ne=abs(vn(q*.5+3.)-.5),rd=line(ne,.02),dt=smoothstep(.34,.10,length(fract(q)-.5-.4*(h22(c)-.5)))*step(.45,h21(c+1.));float tw=.55+.45*vn(vec2(h21(c)*40.,uTime*1.1));emis+=em*em*(dt*1.7*tw+rd*.9+.12);pig=mix(pig,vec3(1.,.70,.28),min(1.,em*1.4*(dt+rd+.2)));}
    // the low ground fills up with mist a long way off
    float mist=smoothstep(26.,-2.,ex+10.*(vn(vP.xz*.012+uTime*.03)-.5))*smoothstep(230.,620.,vZ)*uSkin[10];lift+=mist*.75;hs*=1.-mist;ink*=1.-mist;pa*=1.-mist*.6;`,
  // sea, the way a long exposure sees it
  171: `vec4 a=texture(uPage,uv);float d=uSkin[0]-a.x,q=sqrt(max(d,0.)),t=uSkin[1];float sh=smoothstep(5.2,.2,q);
    float cl=abs(fract(q*1.15+.25*vn(vP.xz*.06)-t*.22)-.5);ink=line(cl,.05)*sh*.75;alb=mix(.60,.94,smoothstep(3.2,.0,q));pig=mix(vec3(uSkin[2],uSkin[3],uSkin[4]),vec3(.80,.95,.92),smoothstep(2.6,.2,q));pa=.95;hs=0.;
    vec3 rd=normalize(vP-uCam);float gz=smoothstep(.0,.30,-rd.y);rd.y=-rd.y;vec3 rr=normalize(rd+vec3(0,.012,0));float hit=0.,hy=0.;
    #ifdef CROSS
    float s=5.;for(int i=0;i<15;i++){vec3 p=vP+rr*s;s*=1.34;if(length(p.xz)>1050.)break;float hh=texture(uPage,vec2(atan(p.x,-p.z)/2.1+.5,log(length(p.xz)/24.)/3.87)).x;if(hh>p.y+.5){hit=1.;hy=hh-p.y;break;}}
    #endif
    float sw=vn(vec2(vP.x*.02,vP.z*.16+t*.2))*3.;float stripe=strokes(vP.z*1.+sw,vP.x*.4,.42,5.,3.);
    alb*=mix(1.,.62,hit*(1.-.4*sh));ink=max(ink,stripe*(.30+.55*hit)*(1.-sh*.7)*smoothstep(1100.,300.,vZ));
    ${SKYF}
    vec3 rs=normalize(vec3(rr.x,max(rr.y,.015),rr.z));float ph=acos(dot(rs,P_)),bw=uSkin[6],bd=smoothstep(bw*1.6,bw*.6,abs(ph-uSkin[5]));float gl=bd*(1.-hit)*(.35+.9*step(.5,vn(vec2(vP.x*.02,vP.z*.35+t*.5))))*uSkin[7];emis+=gl*.75;pig=mix(pig,vec3(1.,.80,.42),min(1.,gl*1.2));
    float ic=smoothstep(.45,.6,a.y+uSkin[8]+.2*(vn(vP.xz*.05)-.5));if(ic>.01){alb=mix(alb,1.05,ic);pig=mix(pig,vec3(.9,.97,1.),ic);emis*=1.-ic;float ck=abs(vn(vP.xz*.045)-.5);ink=mix(ink,max(line(ck,.008),line(abs(vn(vP.xz*.11+7.)-.5),.012)*.6),ic);}
    float mist=smoothstep(330.,900.,vZ)*uSkin[10];lift+=mist*.6;pa*=1.-mist*.5;ink*=1.-mist;spec=0.;`,
  // sky. When time runs, stars are rings and the sun is an arch. Stop it and they draw themselves in to points
  172: `vec3 d=normalize(vP-uCam);${SKYF}
    float K_=uSkin[0],ph=acos(clamp(dot(d,P_),-1.,1.)),az=atan(dot(d,E2),dot(d,E1)),el=d.y;float dark=uSkin[2];
    alb=0.;hs=0.;lineS=0.;pa=.9;float up=smoothstep(-.02,.42,el);lift=mix(uSkin[3],uSkin[4],up);pig=mix(vec3(uSkin[5],uSkin[6],uSkin[7]),vec3(uSkin[8],uSkin[9],uSkin[10]),up);
    float line_=0.;for(int j=0;j<2;j++){float R=ph*(j==0?74.:43.)+float(j)*.5;float id=floor(R);float nc=2.+floor(3.*h11(id*3.1+float(j)));float x=az/6.28318*nc*2.+h11(id*1.7)*9.;float c=floor(x),h=h21(vec2(id,c+float(j)*7.));float hl=mix(.16+.30*h,.0,K_);float along=max(0.,abs(fract(x)-.5)-hl)*3.14159/nc*sin(ph)*(j==0?74.:43.);float acr=abs(fract(R)-.5);float sz=.05+.10*h*h+.05*K_;float bright=smoothstep(.18,.5,h);line_=max(line_,smoothstep(sz+.10*uPx,sz,length(vec2(acr,along)))*bright*(j==0?.75:1.));}
    ink=-line_*dark*smoothstep(-.01,.10,el);
    // the sun: a year of noons, or one afternoon
    float sp_=uSkin[1],bw=mix(uSkin[11],.036,K_),dd=abs(ph-uTile.x);float sa=max(0.,abs(az-sp_)-mix(3.2,0.,smoothstep(0.,1.,K_)))*sin(ph);float ds=length(vec2(max(0.,dd-mix(bw,0.,K_)),sa));float sun=smoothstep(.040,.034,ds)*step(0.,K_-.5)+smoothstep(bw*1.05,bw*.95,dd)*(1.-smoothstep(.0,.05,sa))*step(K_,.5);
    float glow=exp(-ds*mix(9.,14.,K_))*.55*uTile.y;lift+=glow*(1.-sun);pig=mix(pig,vec3(1.,.82,.46),glow);float ri=line(abs(fract(dd/max(bw,.001)*4.)-.5),.06)*(1.-K_);
    sun*=uTile.y;float rm=dd/max(bw,.001);emis+=sun*mix(1.35-.45*smoothstep(.55,1.,rm),1.6,K_);pig=mix(pig,mix(vec3(1.,.94,.70),vec3(1.,.80,.42),smoothstep(.2,.9,rm)*(1.-K_)),sun);ink=mix(ink,ri*.30,sun);
    // weather: silk when time runs, clouds when it doesn't
    vec2 cp=d.xz/(max(el,.0)+.10);float c0=fbm(cp*vec2(.16,.62)+vec2(uTime*.05,3.)),c1=fbm(cp*vec2(.55,.75)+vec2(7.+uSkin[1],1.));float cv=mix(c0,c1,K_),th=1.-uGlow;float cl=smoothstep(th,th+mix(.16,.03,K_),cv)*smoothstep(.0,.05,el);float ed=line(abs(cv-th-.012),.010)*K_;float und=smoothstep(th+.03,th+.16,cv);
    lift=mix(lift,mix(uSkin[3]*1.05+.16,uSkin[3]*1.15-.22*und,K_),cl*(1.-sun*.7));pig=mix(pig,vec3(1.,.96,.88),cl*.7);ink=mix(ink,ed*.7,cl);emis*=1.-.5*cl;`,
  // the slow one: the same rock as the hills
  173: `vec3 q=vO;float up=n.y,s0=smoothstep(.80,.30,up),face=smoothstep(4.,10.,q.z)*smoothstep(68.,72.,q.y)*smoothstep(95.,90.,q.y);float rr=q.y*.23+1.7*vn3(q*.05),la=abs(fract(rr)-.5);
    vec3 bn=vec3(vn3(q*.9),vn3(q*.9+7.),vn3(q*.9+13.))-.5+.6*(vec3(vn3(q*2.3),vn3(q*2.3+7.),vn3(q*2.3+13.))-.5);n=normalize(n+bn*(.34-.22*face));
    hp=q*1.5;hd=normalize(vec3(.50,.80,.30));sp=5.;alb=.93-.10*fbm(q.xz*.12+q.y*.09);alb-=.16*step(.55,h11(floor(rr+.08)*1.3))*(1.-face*.8);ink=max(line(abs(la-.42),.022)*.75,line(abs(fract(rr*4.)-.5),.045)*.30*step(.45,vn3(q*.16+3.)))*(.45+.55*s0)*(1.-.5*face);pa=.85;pig=mix(vec3(uSkin[1],uSkin[2],uSkin[3]),vec3(uSkin[4],uSkin[5],uSkin[6]),s0*.8);wrapL=.16;
    float gr=uSkin[10]*smoothstep(.35,.7,up+.5*(vn3(q*.35)-.5)+.12)*(1.-face*.85);gr=smoothstep(.3,.6,gr);if(gr>.01){vec2 k=q.xz*1.3;vec2 c=floor(k),f=fract(k)-.5-.5*(h22(c)-.5);float tr=length(f*vec2(1.,.8));float tk=line(abs(tr-.30),.07)*step(f.x*.6-f.y,.12);ink=max(ink*(1.-gr),tk*gr*.85);alb=mix(alb,.80-.16*h21(c+3.),gr);pig=mix(pig,vec3(uSkin[7],uSkin[8],uSkin[9]),gr);}
    float ice=smoothstep(.5,.62,uSkin[11]*(.55+.55*up)+.30*(vn3(q*.4)-.5)-.25*face+.20*smoothstep(40.,100.,q.y));if(ice>.01){alb=mix(alb,1.1,ice);pig=mix(pig,vec3(.9,.96,1.),ice);ink*=1.-ice;}`,
  // its hair
  174: `vec3 q=vO;float up=n.y;vec3 bn=vec3(vn3(q*1.1),vn3(q*1.1+7.),vn3(q*1.1+13.))-.5;n=normalize(n+bn*.6);hp=q*1.5;hd=normalize(vec3(.3,.85,.4));sp=4.6;float g=uSkin[10];vec2 k=vec2(atan(q.x,q.z)*13.,q.y*1.5);vec2 c=floor(k),f=fract(k)-.5-.4*(h22(c)-.5);float tr=length(f);float tk=line(abs(tr-.32),.07)*step(f.x*.6-f.y,.12);
    alb=mix(.62,.60-.16*h21(c+3.),g);ink=tk*.7*g+line(abs(fract(vn3(q*.5)*4.)-.5),.04)*.5*(1.-g);pig=mix(vec3(uSkin[4],uSkin[5],uSkin[6])*.9,vec3(uSkin[7],uSkin[8],uSkin[9])*vec3(.82,.92,.8),g);pa=.9;
    float ice=smoothstep(.45,.6,uSkin[11]*(.7+.5*up)+.30*(vn3(q*.4)-.5));if(ice>.01){alb=mix(alb,1.1,ice);pig=mix(pig,vec3(.9,.96,1.),ice);ink*=1.-ice;}`,
  // its eyes, which are lakes
  175: `vec3 e=vO-vec3(sign(vO.x)*7.4,81.5,13.6);float r=e.z>0.?length(e.xy)/2.75:1.;float ir=smoothstep(.90,.87,r),pu=smoothstep(.52,.48,r);alb=mix(.95,mix(.30,.0,pu),ir);pig=mix(vec3(1.,.97,.9),vec3(.45,.62,.66),ir);pa=.8;hs=.2*(1.-ir);ink=max(line(abs(r-.885),.025),ir*(1.-pu)*line(abs(fract(atan(e.y,e.x)*7.)-.5),.12)*.5);
    vec3 H=normalize(normalize(vec3(-.62,.60,.50))+normalize(uCam-vP));float g1=max(smoothstep(.962,.968,dot(n,H)),smoothstep(.9965,.9972,dot(n,normalize(vec3(.42,-.30,.85)))));lift+=g1*.98;ink*=1.-g1;pa*=1.-g1;lineS=.6;chk=0.;`,
};
export const cut = {};

const HV = `uniform highp sampler2D uH,uG;uniform float uSea;${MAP}`;
function polar(nu, nv, v0 = 0, v1 = 1) { // positions are places on the grid; the shader finds the ground
  const n = (nu + 1) * (nv + 1), P = new Float32Array(n * 3), N = new Int8Array(n * 4), T = new Float32Array(n * 2), K = new Float32Array(n * 4), I = new Uint32Array(nu * nv * 6); let o = 0;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, o++) { P[o * 3] = i / nu; P[o * 3 + 2] = v0 + (v1 - v0) * j / nv; N[o * 4 + 1] = 127; T[o * 2] = i / nu; T[o * 2 + 1] = P[o * 3 + 2]; K[o * 4 + 1] = 1; }
  o = 0; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; I[o++] = a; I[o++] = a + 1; I[o++] = b; I[o++] = a + 1; I[o++] = b + 1; I[o++] = b; }
  return { position: P, normal: N, uv: T, aK: K, index: I };
}
// ---- clay: soft shapes pressed together, then skinned
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
class Clay {
  constructor(lo, hi, c) { this.lo = lo; this.c = c; this.n = lo.map((l, i) => Math.ceil((hi[i] - l) / c) + 1); this.f = new Float32Array(this.n[0] * this.n[1] * this.n[2]).fill(9e3); }
  put(lo, hi, k, d, cut) { const { n, c, f } = this, L = this.lo, a = [0, 1, 2].map(i => Math.max(0, Math.floor((lo[i] - k - 2 * c - L[i]) / c))), b = [0, 1, 2].map(i => Math.min(n[i] - 1, Math.ceil((hi[i] + k + 2 * c - L[i]) / c)));
    for (let z = a[2]; z <= b[2]; z++) for (let y = a[1]; y <= b[1]; y++) { let i = (z * n[1] + y) * n[0] + a[0]; for (let x = a[0]; x <= b[0]; x++, i++) { const v = d(L[0] + x * c, L[1] + y * c, L[2] + z * c); f[i] = cut ? -smin(-f[i], v, k) : smin(f[i], v, k); } } return this; }
  ball(p, r, k = 1, cut) { const R = typeof r === 'number' ? [r, r, r] : r, [a, b, c] = R; return this.put(p.map((v, i) => v - R[i]), p.map((v, i) => v + R[i]), k, (x, y, z) => { x -= p[0]; y -= p[1]; z -= p[2]; const k0 = Math.sqrt(x * x / (a * a) + y * y / (b * b) + z * z / (c * c)), k1 = Math.sqrt(x * x / (a * a * a * a) + y * y / (b * b * b * b) + z * z / (c * c * c * c)); return k1 < 1e-9 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1; }, cut); }
  limb(a, b, ra, rb, k = 1, cut, sq) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1, m = Math.max(ra, rb); return this.put(a.map((v, i) => Math.min(v, b[i]) - m), a.map((v, i) => Math.max(v, b[i]) + m), k, (x, y, z) => { x -= a[0]; y -= a[1]; z -= a[2]; const t = Math.max(0, Math.min(1, (x * d[0] + y * d[1] + z * d[2]) / l2)); x -= d[0] * t; y -= d[1] * t; z -= d[2] * t; if (sq) { x *= sq[0]; y *= sq[1]; z *= sq[2]; } return Math.sqrt(x * x + y * y + z * z) - (ra + (rb - ra) * t); }, cut); }
  path(P, r, k = 1, cut) { for (let i = 0; i < P.length - 1; i++) { const q = j => typeof r === 'function' ? r(j / (P.length - 1)) : r; this.limb(P[i], P[i + 1], q(i), q(i + 1), k, cut); } return this; }
  rough(fn) { const { n, c, f } = this, L = this.lo; let i = 0; for (let z = 0; z < n[2]; z++) for (let y = 0; y < n[1]; y++) for (let x = 0; x < n[0]; x++, i++) if (f[i] < 2.5 && f[i] > -2.5) f[i] += fn(L[0] + x * c, L[1] + y * c, L[2] + z * c); return this; }
  // pour the shape into a build b; at(p) gives [bone, bone, weight]
  into(b, bone) { const { n, c, f } = this, [X, Y, Z] = n, L = this.lo, id = new Int32Array(f.length).fill(-1), o = [0, 1, X, X + 1, X * Y, X * Y + 1, X * Y + X, X * Y + X + 1], E = [0, 1, 2, 3, 4, 5, 6, 7, 0, 2, 1, 3, 4, 6, 5, 7, 0, 4, 1, 5, 2, 6, 3, 7], P = V(), N = V(), v = new Float64Array(8), b0 = b.b;
    for (let z = 0; z < Z - 1; z++) for (let y = 0; y < Y - 1; y++) for (let x = 0; x < X - 1; x++) { const i = (z * Y + y) * X + x; const s0 = f[i] < 0; let mix = false; for (let k = 1; k < 8; k++) if (f[i + o[k]] < 0 !== s0) { mix = true; break; } if (!mix) continue; for (let k = 0; k < 8; k++) v[k] = f[i + o[k]]; let px = 0, py = 0, pz = 0, m = 0; for (let e = 0; e < 24; e += 2) { const a = E[e], q = E[e + 1]; if (v[a] < 0 === v[q] < 0) continue; const t = v[a] / (v[a] - v[q]); px += (a & 1) + ((q & 1) - (a & 1)) * t; py += (a >> 1 & 1) + ((q >> 1 & 1) - (a >> 1 & 1)) * t; pz += (a >> 2) + ((q >> 2) - (a >> 2)) * t; m++; }
      N.set(v[1] + v[3] + v[5] + v[7] - v[0] - v[2] - v[4] - v[6], v[2] + v[3] + v[6] + v[7] - v[0] - v[1] - v[4] - v[5], v[4] + v[5] + v[6] + v[7] - v[0] - v[1] - v[2] - v[3]).normalize(); P.set(L[0] + (x + px / m) * c, L[1] + (y + py / m) * c, L[2] + (z + pz / m) * c); if (bone) b.b = bone(P); id[i] = b.v(P, N, P.x, P.y); }
    for (let z = 1; z < Z - 1; z++) for (let y = 1; y < Y - 1; y++) for (let x = 1; x < X - 1; x++) { const i = (z * Y + y) * X + x, s0 = f[i] < 0; for (let a = 0; a < 3; a++) { const d = a === 0 ? 1 : a === 1 ? X : X * Y; if (f[i + d] < 0 === s0) continue; const u = a === 0 ? X : a === 1 ? X * Y : 1, w = a === 0 ? X * Y : a === 1 ? 1 : X, q0 = id[i], q1 = id[i - u], q2 = id[i - u - w], q3 = id[i - w]; if (q0 < 0 || q1 < 0 || q2 < 0 || q3 < 0) continue; if (s0) b.i.push(q0, q1, q2, q0, q2, q3); else b.i.push(q0, q2, q1, q0, q3, q2); } }
    b.b = b0; return b; }
}
// a build whose every point knows which bones it hangs from
class Bones extends Build { constructor() { super(); this.c = []; this.b = [0, 0, 1]; } v(...a) { this.c.push(this.b[0], this.b[1], this.b[2], 0); return super.v(...a); } on(a, b = a, w = 1) { this.b = [a, b, w]; return this; } done() { const r = super.done(); r.aC = new Float32Array(this.c); r.cSize = 4; return r; } }
// joints: [name, parent, x, y, z] in the pose it was sculpted in
class Rig {
  constructor(J, extra = 0) { this.J = J; this.id = {}; J.forEach((j, i) => { this.id[j[0]] = i; }); this.par = J.map(j => j[1] ? this.id[j[1]] : -1); this.p = J.map(j => V(j[2], j[3], j[4])); this.q = J.map(() => new THREE.Quaternion()); this.W = J.map(() => new THREE.Matrix4()); this.Q = J.map(() => new THREE.Quaternion()); this.set = J.map(() => false); this.s = 1; this.root = new THREE.Matrix4(); this.rq = new THREE.Quaternion(); this.out = new Float32Array((J.length + extra) * 12); for (let i = 0; i < J.length + extra; i++) this.out[i * 12] = this.out[i * 12 + 5] = this.out[i * 12 + 10] = 1; }
  // work out joint i from its parent
  fk(i) { const j = this.par[i], a = RA; a.copy(this.p[i]); if (j >= 0) { a.sub(this.p[j]).applyMatrix4(this.W[j]); if (!this.set[i]) this.Q[i].copy(this.Q[j]).multiply(this.q[i]); } else { a.applyMatrix4(this.root); if (!this.set[i]) this.Q[i].copy(this.rq).multiply(this.q[i]); } this.W[i].compose(a, this.Q[i], RB.set(this.s, this.s, this.s)); }
  at(i, o) { return o.setFromMatrixPosition(this.W[i]); }
  // two bones reaching for a place, bending towards pole
  reach(i, j, k, to, pole, bindPole) { this.set[i] = this.set[j] = false; this.fk(i); const S = this.at(i, V()), l1 = this.p[i].distanceTo(this.p[j]) * this.s, l2 = this.p[j].distanceTo(this.p[k]) * this.s, d = V().subVectors(to, S), L = Math.max(Math.abs(l1 - l2) + 1e-3, Math.min((l1 + l2) * .9995, d.length())); d.normalize(); const p = pole.clone().addScaledVector(d, -pole.dot(d)); if (p.lengthSq() < 1e-6) p.set(0, 0, 1); p.normalize(); const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), E = S.clone().addScaledVector(d, x).addScaledVector(p, h), T = S.clone().addScaledVector(d, L);
    const b1 = V().subVectors(this.p[j], this.p[i]).normalize(), b2 = V().subVectors(this.p[k], this.p[j]).normalize(), f = (u, q) => { const z = V().crossVectors(u, q).normalize(), y = V().crossVectors(z, u); return new THREE.Matrix4().makeBasis(u, y, z); }, turn = (b, u, o) => { const m = f(u, p).multiply(f(b, bindPole).transpose()); o.setFromRotationMatrix(m); };
    turn(b1, V().subVectors(E, S).normalize(), this.Q[i]); turn(b2, V().subVectors(T, E).normalize(), this.Q[j]); this.set[i] = this.set[j] = true; this.fk(i); this.fk(j); }
  // point a joint: bind directions (a, up) onto (A, Up)
  aim(i, a, up, A, Up) { const f = (u, q) => { const z = V().crossVectors(u, q).normalize(), y = V().crossVectors(z, u); return new THREE.Matrix4().makeBasis(u, y, z); }; this.Q[i].setFromRotationMatrix(f(A.clone().normalize(), Up).multiply(f(a.clone().normalize(), up).transpose())); this.set[i] = true; this.fk(i); }
  bake() { const o = this.out; for (let i = 0; i < this.J.length; i++) { RM.makeTranslation(-this.p[i].x, -this.p[i].y, -this.p[i].z).premultiply(this.W[i]); const e = RM.elements; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) o[i * 12 + r * 4 + c] = e[c * 4 + r]; } return o; }
}
const RA = V(0, 0, 0), RB = V(0, 0, 0), RM = new THREE.Matrix4();
const SKIN_V = n => `in vec4 aC;uniform vec4 uB[${n * 3}];vec3 sk(int b,vec4 p){return vec3(dot(uB[b*3],p),dot(uB[b*3+1],p),dot(uB[b*3+2],p));}`, SKIN_O = `{int b0=int(aC.x+.5),b1=int(aC.y+.5);vec4 p4=vec4(p,1.),n4=vec4(n,0.);p=mix(sk(b1,p4),sk(b0,p4),aC.z);n=normalize(mix(sk(b1,n4),sk(b0,n4),aC.z));}`;

// ---- the other slow one. A hill of about four, going by how it sits. A hundred units tall
const EYE = [7.4, 81.5, 13.6, 2.75], HS = 1.5;
const KID = [['hip', null, 0, 26, 0], ['belly', 'hip', 0, 35, 0], ['chest', 'belly', 0, 48, 0], ['neck', 'chest', 0, 61, 0], ['head', 'neck', 0, 67, 1],
  ['aL', 'chest', 16, 56, 0], ['eL', 'aL', 27, 41, 0], ['hL', 'eL', 36, 27, .5], ['aR', 'chest', -16, 56, 0], ['eR', 'aR', -27, 41, 0], ['hR', 'eR', -36, 27, .5],
  ['tL', 'hip', 10, 24, 0], ['kL', 'tL', 11, 14, 1], ['fL', 'kL', 11.5, 4.5, 0], ['tR', 'hip', -10, 24, 0], ['kR', 'tR', -11, 14, 1], ['fR', 'kR', -11.5, 4.5, 0],
  ...['ey', 'lu', 'll'].flatMap(n => [[n + 'L', 'head', EYE[0], EYE[1], EYE[2]], [n + 'R', 'head', -EYE[0], EYE[1], EYE[2]]])];
const HD = V(8, -11, .5).normalize(); // which way the hands hang
const FING = [[-1.95, 3.9, .5, 3.4, 1.25], [-.1, 4.4, 0, 3.7, 1.3], [1.75, 3.9, -.5, 3.2, 1.2]].map(f => f.map(x => x * HS)), NF = FING.length; // across, along, tilt, length, girth
const kidAxes = s => { const al = V(HD.x * s, HD.y, HD.z), ac = V(0, 0, 1).addScaledVector(al, -al.z).normalize().multiplyScalar(-1), pn = V().crossVectors(al, ac).multiplyScalar(-s); return { al, ac, pn }; }; // along the fingers, towards the little finger, out of the back of the hand
for (const [s, n] of [[1, 'L'], [-1, 'R']]) { const h = KID.find(j => j[0] === 'h' + n), w = V(h[2], h[3], h[4]), { al, ac } = kidAxes(s), T = (x, y) => w.clone().addScaledVector(ac, x).addScaledVector(al, y), add = (i, a, b) => KID.push([`f${n}${i}`, 'h' + n, a.x, a.y, a.z], [`g${n}${i}`, `f${n}${i}`, b.x, b.y, b.z]); FING.forEach((f, i) => add(i, T(f[0], f[1]), T(f[0] + f[2] * .5, f[1] + f[3] * .52))); add(NF, T(-2.2 * HS, 1.5 * HS), T(-3.9 * HS, 3.0 * HS)); }
const n3 = (x, y, z) => { const h = (a, b, c) => rnd(a * 1.7 + b * 57.3 + c * 113.9 + 2), i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), S = t => t * t * (3 - 2 * t), u = S(x - i), v = S(y - j), w = S(z - k), L = (a, b, t) => a + (b - a) * t; return L(L(L(h(i, j, k), h(i + 1, j, k), u), L(h(i, j + 1, k), h(i + 1, j + 1, k), u), v), L(L(h(i, j, k + 1), h(i + 1, j, k + 1), u), L(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), u), v), w); };
// ledges, gullies and lumps, so it's made of the same stuff as everything else
const crag = (x, y, z, k = 1) => { const l = y * .23 + 1.7 * n3(x * .05, y * .04, z * .05), t = l - Math.floor(l), g = Math.abs(n3(x * .22 + 9, y * .05, z * .22) - .5); return k * (-1.05 * Math.min(1, t * 1.5) + .5 + (n3(x * .13, y * .13, z * .13) - .5) * 1.7 + (.16 - g) * 1.5 + (n3(x * .5, y * .5, z * .5) - .5) * .45); };
function sculptKid(q) {
  const id = {}, P = {}; KID.forEach((j, i) => { id[j[0]] = i; P[j[0]] = [j[2], j[3], j[4]]; }); const b = new Bones(), seg = (p, a, c) => { const d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], l = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1, t = Math.max(0, Math.min(1, ((p.x - a[0]) * d[0] + (p.y - a[1]) * d[1] + (p.z - a[2]) * d[2]) / l)); return Math.hypot(p.x - a[0] - d[0] * t, p.y - a[1] - d[1] * t, p.z - a[2] - d[2] * t); };
  // which bones pull on a point: the two nearest, by distance
  const pull = B => p => { let a = -1, c = -1, da = 1e9, dc = 1e9; for (const [i, u, v, r] of B) { const d = Math.max(.05, seg(p, u, v) - (r || 0)); if (d < da) { c = a; dc = da; a = i; da = d; } else if (d < dc) { c = i; dc = d; } } const w = 1 / (da * da * da), x = 1 / (dc * dc * dc); return [a, c, w / (w + x)]; };
  const TW = [['L', 1], ['R', -1]];
  { // body: a big soft hill with its arms down
    const c = new Clay([-41, -1, -25], [41, 80, 27], q ? 1.05 : .74);
    c.ball([0, 33, 1], [24, 19, 20], 6).ball([0, 45, 0], [21.5, 18, 17.5], 8).ball([0, 56, -.5], [18.5, 11, 14], 8).limb([0, 60, 0], [0, 74, .5], 13.5, 14, 5).ball([0, 27, -8], [17, 12, 12], 6);
    for (const [k, s] of TW) { const m = p => [p[0] * s, p[1], p[2]]; c.limb(m([13, 56, 0]), m([20.5, 50, 0]), 8.2, 7.2, 5).limb(m([20.5, 50, 0]), m([27, 41, 0]), 7.2, 6.2, 3).limb(m([27, 41, 0]), m([32, 33.4, .3]), 6.4, 6.0, 2.4).limb(m([32, 33.4, .3]), m([36.4, 26.6, .5]), 5.9, 4.1, 2);
      c.limb(m([10, 24, 1]), m([11, 13, 1]), 10.2, 8.6, 5).limb(m([11, 13, 1]), m([11.5, 5, 0]), 8.4, 7.2, 3).ball(m([12, 4, 5.5]), [7.4, 4.6, 9.5], 3.5); for (let i = 0; i < 4; i++) c.ball(m([7.2 + i * 3.2, 3.0 - .15 * i, 14.2 - .75 * i * i * .62]), i ? 2.05 - .14 * i : 2.7, .8); }
    c.rough((x, y, z) => crag(x, y, z, y > 60 ? .7 : 1)); b.as(0); c.into(b, pull([[0, [-6, 25, -2], [6, 25, -2], 11], [1, [-6, 35, 0], [6, 35, 0], 14], [2, [-6, 50, 0], [6, 50, 0], 13], [3, [0, 62, 0], [0, 68, 0], 9], ...TW.flatMap(([k]) => [[id['a' + k], P['a' + k], P['e' + k], 5], [id['e' + k], P['e' + k], P['h' + k], 4], [id['t' + k], P['t' + k], P['k' + k], 7], [id['k' + k], P['k' + k], P['f' + k], 6], [id['f' + k], P['f' + k], [P['f' + k][0], 3, 11], 5]])])); }
  { // head: another hill, on top of that one
    const c = new Clay([-22, 62, -20], [22, 101, 23], q ? .72 : .48), y = 81;
    c.ball([0, y + 1, 0], [18.4, 15.6, 16], 3).ball([0, y - 5.5, 2.2], [18.0, 11.5, 14.6], 6); for (const [, s] of TW) { c.ball([s * 10.6, y - 6.2, 9.2], [6.4, 5.2, 5.6], 4); c.ball([s * EYE[0], y + .4, 15.8], [3.5, 3.0, 2.4], 1.8, 1); c.limb([s * 4.2, y + 4.8, 14.6], [s * 11.2, y + 4.3, 11.4], 1.7, 1.2, 2.6); c.ball([s * 18.4, y - 1.5, -1], [2.0, 4.0, 3.2], 1.6).ball([s * 20.4, y - 1.4, 0], [1.4, 2.6, 1.9], 1, 1); }
    c.ball([0, y - 3.6, 16.6], [2.7, 2.1, 2.3], 1.6); const cur = (dy, dz, w, k) => Array.from({ length: 11 }, (_, i) => { const u = i / 5 - 1; return [u * w, y - 8.9 + dy + k * u * u, 16.9 + dz - 1.9 * u * u]; }); c.path(cur(0, .3, 4.6, 1.5), t => .32 + .28 * Math.sin(Math.PI * t), .5, 1).path(cur(-1.5, -.9, 2.8, .4), .9, 1.6);
    c.limb([0, y - 10, 0], [0, 62, 0], 13, 12.5, 4); c.rough((x, yy, z) => crag(x, yy, z, .75 - .5 * Math.max(0, Math.min(1, (z - 6) / 5)) * Math.min(1, Math.max(0, (92 - yy) / 4)))); b.as(0); b.part = 3; c.into(b, pull([[3, [0, 61, 0], [0, 64, 0], 9], [4, [0, 76, 0], [0, 86, 0], 13]])); }
  // hair: a wood
  { const c = new Clay([-23, 74, -21], [23, 105, 20], q ? .95 : .62), y = 81; for (let i = 0; i < 130; i++) { const g = (i + .5) / 130, ph = Math.acos(1 - 1.12 * g), th = i * 2.39996, d = [Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)]; if (d[2] > .50 && d[1] < .58 + .10 * Math.sin(th * 7)) continue; const r = 2.2 + 1.7 * rnd(i + 5); c.ball([d[0] * 18.8, y + 1.6 + d[1] * 16.2, d[2] * 16.6], [r * 1.15, r, r * 1.15], 1.1); } c.rough((x, yy, z) => (n3(x * .5, yy * .5, z * .5) - .5) * 1.5); b.as(1); b.part = 5; c.into(b, () => [4, 4, 1]); }
  // eyes: two small lakes under two ledges
  for (const [k, s] of TW) { const e = P['ey' + k], R = EYE[3]; b.on(id['ey' + k]).as(2); b.part = 7; b.geo(new THREE.SphereGeometry(R, 28, 20).rotateX(Math.PI / 2), new THREE.Matrix4().makeTranslation(...e), 2, 7); for (const [n, up] of [['lu', 1], ['ll', -1]]) { b.on(id[n + k]).as(0); b.part = 9; b.sheet((u, v) => { const a = Math.PI * u, t = Math.PI / 2 * v, r = R * 1.10 + .22 * Math.pow(1 - v, 6); return V(e[0] - Math.cos(a) * r * Math.cos(t), e[1] + up * Math.sin(t) * r, e[2] + Math.sin(a) * r * Math.cos(t)); }, 22, 8); } }
  // hands
  for (const [k, s] of TW) { const w = V(...P['h' + k]), { al, ac, pn } = kidAxes(s), T = (x, y, z) => { const p = w.clone().addScaledVector(ac, x * HS).addScaledVector(al, y * HS).addScaledVector(pn, z * HS); return [p.x, p.y, p.z]; }, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const x of [-6, 4.4]) for (const y of [-3, 10]) for (const z of [-3, 3]) T(x, y, z).forEach((v, i) => { lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v); });
    const c = new Clay(lo, hi, q ? .52 : .33), h = HS; c.limb(T(0, -1.8, 0), T(0, 1.2, 0), 2.6 * h, 2.5 * h, 1.4); for (let i = 0; i < NF; i++) c.limb(T(-1.3 + 1.25 * i, 1.4, 0), T(FING[i][0] / h, FING[i][1] / h - .2, 0), 1.75 * h, 1.4 * h, 1.8); c.ball(T(-1.9, 2.1, -.8), 1.7 * h, 1.8).ball(T(1.4, 1.9, -.7), 1.6 * h, 1.8).ball(T(0, 2.6, -2.3), [2.0, 2.0, 1.5], 2.4, 1);
    const B = [[id['h' + k], T(0, -1, 0), T(0, 3.2, 0), 1.8 * h]]; FING.forEach((f, i) => { const g = f.map(v => v / h), a = T(g[0], g[1], 0), m = T(g[0] + g[2] * .5, g[1] + g[3] * .52, 0), e = T(g[0] + g[2], g[1] + g[3], 0); c.limb(a, m, f[4], f[4] * .94, .6).limb(m, e, f[4] * .94, f[4] * .86, .5); B.push([id[`f${k}${i}`], a, m, .6], [id[`g${k}${i}`], m, e, .6]); }); { const a = T(-2.2, 1.5, -.2), m = T(-3.9, 3.0, -.5), e = T(-4.9, 4.7, -.6); c.limb(a, m, 1.6 * h, 1.3 * h, 1.4).limb(m, e, 1.3 * h, 1.1 * h, .6); B.push([id[`f${k}${NF}`], a, m, .8], [id[`g${k}${NF}`], m, e, .6]); }
    c.rough((x, y, z) => (n3(x * .5, y * .5, z * .5) - .5) * .5 + (n3(x * .16, y * .16, z * .16) - .5) * .6); b.as(0); b.part = 11; c.into(b, pull(B)); }
  return b.done();
}
const mixc = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k), hex = h => [(h >> 16) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
export function geo(art, Q) {
  const G = {}; G.land = Q.low ? polar(130, 240) : polar(230, 424); G.cast = polar(100, 180, .12); G.sea = polar(50, 90);
  { const b = new Build(); b.as(172).geo(new THREE.SphereGeometry(1700, 40, 14, 0, Math.PI * 2, 0, Math.PI * .56)); G.sky = b.done(); }
  G.kid = sculptKid(Q.low);
  return G;
}
export function make(C, R, G) {
  const { U, u, I } = C, rr = I.r, low = C.Q.low, D = V();
  const NU = low ? 224 : 336, NV = low ? 412 : 619, FT = rr.extensions.has('EXT_color_buffer_float') ? THREE.FloatType : THREE.HalfFloatType;
  const rt = (type, f) => new THREE.WebGLRenderTarget(NU, NV, { count: 2, type, minFilter: f, magFilter: f, depthBuffer: false });
  let S = rt(FT, THREE.NearestFilter), S2 = rt(FT, THREE.NearestFilter); const L = rt(THREE.HalfFloatType, THREE.LinearFilter);
  const v4 = (...a) => new THREE.Vector4(...a), v2 = (...a) => new THREE.Vector2(...a), belts = [0, 1, 2].map(() => v4(0, 1, 0, 40)), belb = [0, 1, 2].map(() => v4());
  const su = { uNz: U.uNz, tS: { value: null }, tV: { value: null }, uN: { value: v2(NU, NV) }, uDt: { value: 1 / 60 }, uT: { value: 0 }, uEnv: { value: v4(0, .8, 0, 0) }, uEnw: { value: v4(60, 0, 0, 0) }, uPlot: { value: v4(0, 1.6, -72, 1) }, uPoke: { value: v4(0, 0, 20, 0) }, uFoot: { value: [v4(), v4()] }, uBelt: { value: belts }, uBelB: { value: belb } };
  const sim = I.pass(SIM, su), look = I.pass(LOOK, su), first = I.pass(FIRST, su);
  const run = dt => { su.uDt.value = dt; su.tS.value = S.textures[0]; su.tV.value = S.textures[1]; I.fs(sim, S2); [S, S2] = [S2, S]; };
  const show = () => { su.tS.value = S.textures[0]; su.tV.value = S.textures[1]; I.fs(look, L); };
  const seaY = { value: 0 }, gk = new Array(12).fill(0), sk = new Array(12).fill(0), wk = new Array(12).fill(0), skT = v2(.8, 1);
  const ground = { uH: { value: L.textures[0] }, uG: { value: L.textures[1] }, uPage: { value: L.textures[0] }, uRelief: { value: L.textures[1] }, uSea: seaY, uSkin: { value: gk } };
  const rise = `vec2 q=p.xz;vUv=q;vec2 w0=W(q);vec4 t_=textureLod(uH,q,0.),g_=textureLod(uG,q,0.);p=vec3(w0.x,t_.x,w0.y);n=normalize(vec3(-g_.x,1.,-g_.y));vO=p;`;
  const land = R.add(G.land, { kinds: [170], kind: 170, id: 3, vhead: HV, vobj: rise, uniforms: ground }, 1); R.add(G.cast, { kinds: [0], id: 3, vhead: HV, vobj: rise, uniforms: ground }, 2);
  const water = R.add(G.sea, { kinds: [171], kind: 171, id: 4, noShadow: 1, vhead: HV, vobj: `vec2 q=p.xz;vUv=q;vec2 w0=W(q);p=vec3(w0.x,uSea,w0.y);vO=p;`, uniforms: { ...ground, uSkin: { value: wk } } }, 1);
  const sky = R.add(G.sky, { kinds: [172], id: 5, noShadow: 1, fog: 0, uniforms: { uSkin: { value: sk }, uTile: { value: skT }, uGlow: { value: .5 } } }, 1);
  // the slow one
  const rig = new Rig(KID), kk = new Array(12).fill(0), NB = KID.length; const kid = R.add(G.kid, { kinds: [173, 174, 175], id: 20, vhead: SKIN_V(NB), vobj: SKIN_O, uniforms: { uKind: { value: 173 }, uB: { value: rig.out }, uSkin: { value: kk } } }, 0);
  const ID = rig.id, X = n => V(n[0], n[1], n[2]), eu = new THREE.Euler(), setq = (n, a) => { rig.set[ID[n]] = false; rig.q[ID[n]].setFromEuler(eu.set(a[0], a[1], a[2])); rig.fk(ID[n]); }, BACK = V(0, 0, -1), FORE = V(0, 0, 1), HM = new THREE.Matrix4();
  const POSE = {
    stand: { hip: [0, 26, 0], rot: [0, 0, 0], belly: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], hL: [29, 23, 6], hR: [-29, 23, 6], eL: [.7, 0, -1], eR: [-.7, 0, -1], fL: [11.5, 4.5, 0], fR: [-11.5, 4.5, 0], kL: [.15, 0, 1], kR: [-.15, 0, 1], tL: [0, .15, 0], tR: [0, -.15, 0], gL: .3, gR: .3, wL: [0, 0, 0], wR: [0, 0, 0], lid: 1, eye: [0, 0] },
    sleep: { hip: [20, 17, 0], rot: [0, .12, 1.45], belly: [.12, 0, .05], chest: [.12, 0, .05], neck: [.1, 0, 0], head: [.15, 0, -.05], hL: [-26, 12, 26], hR: [-36, 5, 20], eL: [.3, 1, .5], eR: [0, .3, 1], fL: [33, 21, 13], fR: [32, 6, 13], kL: [-.3, .6, 1], kR: [-.3, .1, 1], tL: [.6, 0, .9], tR: [.6, 0, .9], gL: .5, gR: .5, wL: [0, 0, 0], wR: [0, 0, 0], lid: 0, eye: [0, 0] },
    sit: { hip: [0, 13, -6], rot: [-.06, 0, 0], belly: [.05, 0, 0], chest: [.08, 0, 0], neck: [.03, 0, 0], head: [0, 0, 0], hL: [17, 13, 24], hR: [-17, 13, 24], eL: [1, -.1, -.3], eR: [-1, -.1, -.3], fL: [18, 5, 15], fR: [-18, 5, 15], kL: [.5, 1, .4], kR: [-.5, 1, .4], tL: [-.75, .5, 0], tR: [-.75, -.5, 0], gL: .35, gR: .35, wL: [0, 0, 0], wR: [0, 0, 0], lid: 1, eye: [0, 0] },
    squat: { hip: [0, 17, -5], rot: [.22, 0, 0], belly: [.10, 0, 0], chest: [.08, 0, 0], neck: [-.1, 0, 0], head: [-.12, 0, 0], hL: [25, 9, 16], hR: [-6, 34, 45], eL: [1, .1, -.4], eR: [-1, -.4, -.3], fL: [13, 4.5, 0], fR: [-13, 4.5, 0], kL: [.6, .5, 1], kR: [-.6, .5, 1], tL: [0, .4, 0], tR: [0, -.4, 0], gL: .4, gR: .12, wL: [0, 0, 0], wR: [0, 0, 0], palmR: [0, .10, 1, 0, 1, -.1], lid: 1, eye: [0, 0] } };
  const mixp = (a, b, k) => { const o = {}; for (const n in b) { const x = a[n], y = b[n]; o[n] = x === undefined ? y : typeof y === 'number' ? x + (y - x) * k : y.map((v, i) => x[i] + (v - x[i]) * k); } return o; };
  const pose = p => {
    rig.set.fill(false); rig.root.identity(); rig.rq.identity(); rig.q[0].setFromEuler(eu.set(...p.rot)); rig.Q[0].copy(rig.q[0]); rig.W[0].compose(X(p.hip), rig.Q[0], V(1, 1, 1)); for (const n of ['belly', 'chest', 'neck', 'head']) setq(n, p[n]);
    for (const k of ['L', 'R']) { const s = k === 'L' ? 1 : -1; rig.reach(ID['a' + k], ID['e' + k], ID['h' + k], X(p['h' + k]), X(p['e' + k]), BACK); rig.reach(ID['t' + k], ID['k' + k], ID['f' + k], X(p['f' + k]), X(p['k' + k]), FORE);
      rig.Q[ID['f' + k]].setFromEuler(eu.set(...p['t' + k])); rig.set[ID['f' + k]] = true; rig.fk(ID['f' + k]); const { al, ac, pn } = kidAxes(s), P = p['palm' + k]; if (P) rig.aim(ID['h' + k], al, pn, V(P[0], P[1], P[2]), V(-P[3], -P[4], -P[5])); else setq('h' + k, p['w' + k]);
      const g = p['g' + k]; for (let i = 0; i <= NF; i++) for (const [n, m] of [['f', i < NF ? 1.25 : .5], ['g', i < NF ? 1.5 : .7]]) { const j = ID[n + k + i], ax = i < NF ? ac : V().copy(ac).lerp(al, .7).normalize(); rig.set[j] = false; rig.q[j].setFromAxisAngle(ax, -s * g * m * (i < NF ? 1 - .06 * i : 1)); rig.fk(j); }
      setq('ey' + k, [p.eye[1], p.eye[0], 0]); const o = p.lid; setq('lu' + k, [-1.25 * o + .10 * p.eye[1] + .1, 0, 0]); setq('ll' + k, [.55 * o - .1, 0, 0]); }
    rig.bake(); };
  pose(POSE.stand); kid.position.set(40, 0, -330); kid.scale.setScalar(1.5);
  // the look of each age: paper colours, land, cliffs, green, sea, sky low and high
  const AGES = [
    { t: 0, pal: [0x1a1420, 0x4a3b55, 0x9a8580, 0xe2bd90, 0xfdf0d8], land: [1, .84, .62], rock: [.86, .62, .54], green: [.6, .7, .35], sea: [.55, .66, .62], lo: [1, .78, .55], hi: [.52, .42, .60], l0: .56, l1: .10 },
    { t: 30, pal: [0x16182a, 0x35496b, 0x7f95a0, 0xdfd3ac, 0xfdf6e4], land: [1, .88, .68], rock: [.88, .72, .60], green: [.62, .74, .38], sea: [.40, .66, .72], lo: [1, .86, .66], hi: [.36, .46, .68], l0: .56, l1: .10 },
    { t: 99, pal: [0x16182a, 0x35496b, 0x7f95a0, 0xdfd3ac, 0xfdf6e4], land: [1, .88, .68], rock: [.88, .72, .60], green: [.62, .74, .38], sea: [.40, .66, .72], lo: [1, .86, .66], hi: [.36, .46, .68], l0: .56, l1: .10 },
  ];
  let T = 0, acc = 0, K = 0; const put = (a, i, v) => { for (let j = 0; j < v.length; j++) a[i + j] = v[j]; };
  const env = () => {
    for (let i = 0; i < 3; i++) { const P = 17, x = (T + i * P / 3) / P, f = x - Math.floor(x), id = Math.floor(x) * 3 + i, a = -1.2 + 2.4 * rnd(id * 7.3 + 1); belts[i].set(Math.sin(a) * .5, .87, -640 + 560 * f, 46 + 26 * rnd(id)); { const l = Math.hypot(belts[i].x, belts[i].y); belts[i].x /= l; belts[i].y /= l; } belb[i].set(34 * Math.sin(Math.PI * Math.min(1, f * 1.05)) ** 1.2, 0, id * 3.7, 0); }
    su.uT.value = T; seaY.value = 4.5 * Math.sin(T * .55) + 2 * Math.sin(T * .23 + 1); su.uEnv.value.set(seaY.value, .55, 16 + 8 * Math.sin(T * .3), 0); su.uEnw.value.set(58 + 16 * Math.sin(T * .4), T > 24 ? .5 : 0, 0, 0);
  };
  const paint = () => { let i = 0; while (i < AGES.length - 2 && AGES[i + 1].t < T) i++; const a = AGES[i], b = AGES[i + 1], k = Math.max(0, Math.min(1, (T - a.t) / (b.t - a.t))); for (let j = 0; j < 5; j++) { const c = mixc(hex(a.pal[j]), hex(b.pal[j]), k); u.uPal.value[j].set(...c); }
    const m = n => mixc(a[n], b[n], k), n = (x) => a[x] + (b[x] - a[x]) * k; gk[0] = seaY.value; put(gk, 1, m('land')); put(gk, 4, m('rock')); put(gk, 7, m('green')); gk[10] = 1; wk[0] = seaY.value; wk[1] = T; put(wk, 2, m('sea')); const dec = .72 + .05 * Math.sin(T * .8); wk[5] = dec; wk[6] = .07; wk[7] = 1; wk[8] = 0; wk[10] = 1;
    for (let j = 0; j < 10; j++) kk[j] = gk[j]; kk[10] = C.cur()?.veg ?? (T > 24 ? 1 : 0); kk[11] = C.cur()?.snow ?? .5; sk[0] = K; sk[1] = -.5; sk[2] = 1; sk[3] = n('l0'); sk[4] = n('l1'); put(sk, 5, m('lo')); put(sk, 8, m('hi')); sk[11] = .07; skT.set(dec, 1); u.uFogC.value.set(...mixc(hex(a.pal[3]), hex(b.pal[3]), k).map((x, i) => x * m('lo')[i] * .96)); };
  const R_ = {
    own: true, press: 'hold', show: 9999, T: () => T,
    enter() { T = 0; acc = 0; K = 0; I.fs(first, S); show(); U.uAmb.value = .13; U.uAmbC.value.set(.8, .88, 1); u.uFog.value = .0011; u.uSky.value.set(.5, 1, 0); u.uQuiet.value = 1; u.uPig.value = .9; },
    jump(t, s = 5) { T = t - s; const h = low ? 1 / 40 : 1 / 60; for (let i = 0; i < s / h; i++) { T += h; env(); run(h); } show(); },
    step(dt, h, t, st) { T += dt; acc += dt; env(); let n = 0; while (acc > 1 / 60 && n < 3) { run(1 / 60); acc -= 1 / 60; n++; } if (n) show(); paint(); R.light(0, D.set(-760, 380, -120), [1, .95, .84], 3.7, 1200, 0); R.light(1, D.set(kid.position.x - 60, 120, kid.position.z + 150), [1, .93, .86], 1.5, 95, 0); },
    pose: n => pose(POSE[n]), kid, POSE, eye: null,
    view(cam) { const e = this.eye; if (e) { cam.position.set(...e[0]); cam.up.set(0, 1, 0); cam.fov = e[2]; cam.lookAt(...e[1]); sky.position.copy(cam.position); return; } cam.position.set(0, 54, 0); cam.up.set(0, 1, 0); cam.fov = 45 * (cam.aspect < 1 ? 1.35 : 1); cam.lookAt(0, 40, -200); sky.position.copy(cam.position); },
    shadow: () => ({ at: V(0, 0, -330), fov: 58, near: 200, far: 1700 }),
  };
  return R_;
}
