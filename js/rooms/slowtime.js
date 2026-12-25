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
    float s=5.;for(int i=0;i<15;i++){vec3 p=vP+rr*s;s*=1.34;if(length(p.xz)>1050.)break;float hh=texture(uPage,IW(p.xz)).x;if(hh>p.y+.5){hit=1.;hy=hh-p.y;break;}}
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
};
export const cut = {};

const HV = `uniform highp sampler2D uH,uG;uniform float uSea;${MAP}`;
function polar(nu, nv, v0 = 0, v1 = 1) { // positions are places on the grid; the shader finds the ground
  const n = (nu + 1) * (nv + 1), P = new Float32Array(n * 3), N = new Int8Array(n * 4), T = new Float32Array(n * 2), K = new Float32Array(n * 4), I = new Uint32Array(nu * nv * 6); let o = 0;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, o++) { P[o * 3] = i / nu; P[o * 3 + 2] = v0 + (v1 - v0) * j / nv; N[o * 4 + 1] = 127; T[o * 2] = i / nu; T[o * 2 + 1] = P[o * 3 + 2]; K[o * 4 + 1] = 1; }
  o = 0; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; I[o++] = a; I[o++] = a + 1; I[o++] = b; I[o++] = a + 1; I[o++] = b + 1; I[o++] = b; }
  return { position: P, normal: N, uv: T, aK: K, index: I };
}
const mixc = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k), hex = h => [(h >> 16) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
export function geo(art, Q) {
  const G = {}; G.land = Q.low ? polar(130, 240) : polar(230, 424); G.cast = polar(100, 180, .12); G.sea = polar(50, 90);
  { const b = new Build(); b.as(172).geo(new THREE.SphereGeometry(1700, 40, 14, 0, Math.PI * 2, 0, Math.PI * .56)); G.sky = b.done(); }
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
    sk[0] = K; sk[1] = -.5; sk[2] = 1; sk[3] = n('l0'); sk[4] = n('l1'); put(sk, 5, m('lo')); put(sk, 8, m('hi')); sk[11] = .07; skT.set(dec, 1); u.uFogC.value.set(...mixc(hex(a.pal[3]), hex(b.pal[3]), k).map((x, i) => x * m('lo')[i] * .96)); };
  const R_ = {
    own: true, press: 'hold', show: 9999, T: () => T,
    enter() { T = 0; acc = 0; K = 0; I.fs(first, S); show(); U.uAmb.value = .13; U.uAmbC.value.set(.8, .88, 1); u.uFog.value = .0011; u.uSky.value.set(.5, 1, 0); u.uQuiet.value = 1; u.uPig.value = .9; },
    jump(t, s = 5) { T = t - s; const h = low ? 1 / 40 : 1 / 60; for (let i = 0; i < s / h; i++) { T += h; env(); run(h); } show(); },
    step(dt, h, t, st) { T += dt; acc += dt; env(); let n = 0; while (acc > 1 / 60 && n < 3) { run(1 / 60); acc -= 1 / 60; n++; } if (n) show(); paint(); R.light(0, D.set(-760, 380, -120), [1, .95, .84], 3.7, 1200, 0); R.light(1, D.set(200, 300, 300), [.75, .85, 1], .35, 900, 0); },
    view(cam) { cam.position.set(0, 54, 0); cam.up.set(0, 1, 0); cam.fov = 45 * (cam.aspect < 1 ? 1.35 : 1); cam.lookAt(0, 40, -200); sky.position.copy(cam.position); },
    shadow: () => ({ at: V(0, 0, -330), fov: 58, near: 200, far: 1700 }),
  };
  return R_;
}
