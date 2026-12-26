// Lift Up the Sea. It's a cloth, and so is everything else in here. There's always something under it.
import * as THREE from '../lib/three.module.js';
import { V } from '../build.js';

const PI = Math.PI, TAU = PI * 2, { sin, cos, exp, sqrt, abs, min, max, floor, hypot, pow, atan2 } = Math;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const hash = i => { const s = sin(i * 127.1 + 11.7) * 43758.5453; return s - floor(s); };

// ---------------------------------------------------------------- where everything is
// The eye stands on a bit of sand. Every world's a cloth on the floor that comes up to the sand at ZH, and another hung behind it at ZF. The horizon's where they're sewn together.
export const EYE = { x: 0, y: 3.1, z: 7 }, ZH = -.9, ZF = -16, W0 = 5.6, W1 = 17.5, DC = EYE.z - ZF, SKY = 14;
const wide = z => W0 + (ZH - z) * (W1 - W0) / (ZH - ZF);

export const info = { lights: 1, draw: varnish, hand: { id: 'lift', u: { uShow: { value: null }, uVar: { value: new THREE.Vector4(0, 0, 0, 0) } } } }; // the engine keeps hold of these between visits, so change what's in them and never swap them
export const print = [0x0c2226, 0x2e5a56, 0xa8a878, 0xeadfae, 0xfbf6df];
export const band = { bpm: 60, wet: .6, cut: 6000, beats: 6, tune() { } };
export const says = [["Go on, have a look under it."], ["It's still not straight."]];

// ---------------------------------------------------------------- cloth
// A grid of points, each tied to its neighbours. Pull one and the rest have to come too.
const HS = 1 / 420;
export class Sheet {
  constructor(nu, nv, P0, o = {}) {
    const n = this.n = nu * nv; this.nu = nu; this.nv = nv; this.o = Object.assign({ g: 7, bend: .12, crush: .35, shear: .3, air: .5, drag: 1.2, fall: .7, cushion: 2.6, slip: .90 }, o);
    this.p0 = Float32Array.from(P0); this.p = Float32Array.from(P0); this.q = Float32Array.from(P0); this.v = new Float32Array(n * 3); this.w = new Float32Array(n).fill(1); this.nn = new Float32Array(n * 3); this.H = new Float32Array(n); this.td = new Float32Array(n);
    this.home = 0; this.free = 0; this.grip = null; this.hand = [0, 0, 0]; this.hv = [0, 0, 0]; this.awake = 0; this.ties(); this.face();
  }
  ties() { // neighbours, corners, and every other one so it doesn't fold flat. In four sweeps each, so no side of the cloth's favoured
    const { nu, nv, p0, o } = this, A = [], B = [], L = [], S = [], C = [];
    for (const [di, dj, s, c] of [[1, 0, 1, o.crush], [0, 1, 1, o.crush], [1, 1, o.shear, o.shear * .4], [-1, 1, o.shear, o.shear * .4], [2, 0, 0, o.bend], [0, 2, 0, o.bend]]) for (let k = 0; k < 2; k++) for (let j = 0; j + dj < nv; j++) for (let i = 0; i < nu; i++) { const e = dj && !di ? j : i; if (((di > 1 || dj > 1 ? e >> 1 : e) & 1) !== k || i + di < 0 || i + di >= nu) continue; const a = j * nu + i, b = (j + dj) * nu + i + di, x = a * 3, y = b * 3; A.push(a); B.push(b); L.push(hypot(p0[x] - p0[y], p0[x + 1] - p0[y + 1], p0[x + 2] - p0[y + 2])); S.push(s); C.push(c); }
    this.ca = Uint16Array.from(A); this.cb = Uint16Array.from(B); this.cl = Float32Array.from(L); this.cs = Float32Array.from(S); this.cc = Float32Array.from(C);
  }
  reset() { this.p.set(this.p0); this.q.set(this.p0); this.v.fill(0); this.w.fill(1); this.home = this.free = 0; this.grip = null; this.awake = 0; }
  face() { const { nu, nv, p, nn } = this; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = (j * nu + min(nu - 1, i + 1)) * 3, b = (j * nu + max(0, i - 1)) * 3, c = (min(nv - 1, j + 1) * nu + i) * 3, d = (max(0, j - 1) * nu + i) * 3, o = (j * nu + i) * 3, x1 = p[a] - p[b], y1 = p[a + 1] - p[b + 1], z1 = p[a + 2] - p[b + 2], x2 = p[c] - p[d], y2 = p[c + 1] - p[d + 1], z2 = p[c + 2] - p[d + 2], x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2, l = sqrt(x * x + y * y + z * z) || 1; nn[o] = x / l; nn[o + 1] = y / l; nn[o + 2] = z / l; } }
  // take hold of node k. The ones next to it get bunched up in your fist
  hold(k, R = .5, gather = .35) { const { nu, nv, p0, p } = this, g = [], K = k * 3, r2 = R * R; for (let i = 0; i < this.n; i++) { const o = i * 3, x = p0[o] - p0[K], y = p0[o + 1] - p0[K + 1], z = p0[o + 2] - p0[K + 2], d = x * x + y * y + z * z; this.td[i] = sqrt(d); if (d < r2 && this.w[i]) g.push({ i, x: x * gather, y: y * gather + .03 * sin(x * 21), z: z * gather + .05 * sin(x * 13 + 1), fx: p[o] - p[K], fy: p[o + 1] - p[K + 1], fz: p[o + 2] - p[K + 2] }); }
    this.grip = g; this.gk = 0; this.k = k; for (const e of g) this.w[e.i] = 0; this.hand[0] = p[K]; this.hand[1] = p[K + 1]; this.hand[2] = p[K + 2]; this.awake = 9; this.home = 0; }
  drop() { if (!this.grip) return; for (const e of this.grip) this.w[e.i] = 1; this.grip = null; this.awake = 9; }
  // to: where the hand's got to by the end of this step
  step(dt, to) {
    const n = max(1, min(this.o.max || 9, Math.round(dt / HS))), h = dt / n, { hand, grip } = this, sx = to ? (to[0] - hand[0]) / n : 0, sy = to ? (to[1] - hand[1]) / n : 0, sz = to ? (to[2] - hand[2]) / n : 0; this.face();
    for (let s = 0; s < n; s++) { if (grip && to) { hand[0] += sx; hand[1] += sy; hand[2] += sz; } this.sub(h); }
    this.awake -= dt;
  }
  sub(h) {
    const { n, p, q, v, w, nn, H, ca, cb, cl, cs, cc, o, hand, grip, td, p0, free } = this, G = o.g * h, D = exp(-o.air * h), N = o.drag * h, F = o.fall, U = o.cushion, C3 = n * 3;
    for (let i = 0, k = 0; i < n; i++, k += 3) { q[k] = p[k]; q[k + 1] = p[k + 1]; q[k + 2] = p[k + 2]; if (!w[i]) { v[k] = v[k + 1] = v[k + 2] = 0; continue; }
      let x = v[k] * D, y = v[k + 1] * D - G, z = v[k + 2] * D; const e = (x * nn[k] + y * nn[k + 1] + z * nn[k + 2]) * N; x -= e * nn[k]; y -= e * nn[k + 1]; z -= e * nn[k + 2]; if (!free) { const a = -(F + U * max(0, p[k + 1] - H[i])); if (y < a) y = a; }
      p[k] += x * h; p[k + 1] += y * h; p[k + 2] += z * h; }
    if (grip) { this.gk = min(1, this.gk + h * 5); const g = this.gk * this.gk * (3 - 2 * this.gk); for (const e of grip) { const k = e.i * 3; p[k] = hand[0] + mix(e.fx, e.x, g); p[k + 1] = max(H[e.i], hand[1] + mix(e.fy, e.y, g)); p[k + 2] = hand[2] + mix(e.fz, e.z, g); } }
    for (let i = 0, m = ca.length; i < m; i++) { const a = ca[i], b = cb[i], wa = w[a], wb = w[b], s = wa + wb; if (s === 0) continue; const A = a * 3, B = b * 3, x = p[B] - p[A], y = p[B + 1] - p[A + 1], z = p[B + 2] - p[A + 2], l = sqrt(x * x + y * y + z * z) || 1e-6; let e = l - cl[i]; const k = e > 0 ? cs[i] : cc[i]; if (k === 0) continue; e *= k / (l * s); const ea = e * wa, eb = e * wb; p[A] += x * ea; p[A + 1] += y * ea; p[A + 2] += z * ea; p[B] -= x * eb; p[B + 1] -= y * eb; p[B + 2] -= z * eb; }
    if (grip) { const X = hand[0], Y = hand[1], Z = hand[2]; for (let i = 0, k = 0; i < n; i++, k += 3) { if (!w[i]) continue; const x = X - p[k], y = Y - p[k + 1], z = Z - p[k + 2], d2 = x * x + y * y + z * z, t = td[i] * 1.02 + .05; if (d2 > t * t) { const e = 1 - t / sqrt(d2); p[k] += x * e; p[k + 1] += y * e; p[k + 2] += z * e; } } }
    const sl = free ? 1 : pow(o.slip, h * 420), hm = this.home * h, r = 1 / h;
    if (H) for (let i = 0, k = 0; i < n; i++, k += 3) { if (!w[i]) continue; if (p[k + 1] < H[i]) { p[k + 1] = H[i]; p[k] = q[k] + (p[k] - q[k]) * sl; p[k + 2] = q[k + 2] + (p[k + 2] - q[k + 2]) * sl; } }
    if (hm > 0) { const g = this.goal || p0; for (let k = 0; k < C3; k += 3) if (w[k / 3]) { p[k] += (g[k] - p[k]) * hm; p[k + 1] += (g[k + 1] - p[k + 1]) * hm; p[k + 2] += (g[k + 2] - p[k + 2]) * hm; } }
    for (let i = 0, k = 0; i < n; i++, k += 3) { v[k] = (p[k] - q[k]) * r; v[k + 1] = (p[k + 1] - q[k + 1]) * r; v[k + 2] = (p[k + 2] - q[k + 2]) * r; }
  }
}
// the two grids every world's cut from
export function floorGrid(nu, nv, bed, lift = 0) { const P = new Float32Array(nu * nv * 3), R = new Float32Array(nu * nv * 2); for (let j = 0; j < nv; j++) { const w = W0 * pow(W1 / W0, j / (nv - 1)), z = ZH - (w - W0) * (ZH - ZF) / (W1 - W0); for (let i = 0; i < nu; i++) { const u = i / (nu - 1) * 2 - 1, x = w * (.6 * u + .4 * u * u * u), k = j * nu + i; P[k * 3] = x; P[k * 3 + 1] = bed(x, z) + lift; P[k * 3 + 2] = z; R[k * 2] = x; R[k * 2 + 1] = z; } } return { P, R }; }
export function skyGrid(nu, nv, z, y0) { const P = new Float32Array(nu * nv * 3), R = new Float32Array(nu * nv * 2); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const u = i / (nu - 1) * 2 - 1, x = W1 * (.6 * u + .4 * u * u * u), y = y0 + SKY * j / (nv - 1), k = j * nu + i; P[k * 3] = x; P[k * 3 + 1] = y; P[k * 3 + 2] = z; R[k * 2] = x; R[k * 2 + 1] = y; } return { P, R }; }

// ---------------------------------------------------------------- paint
// Smooth, the way they did it in the thirties: thin coats, no brush marks, no line anywhere.
const f1 = x => x.toFixed(3), LIB = /* glsl */`precision highp float;precision highp int;
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;a*=.5;}return s;}
vec3 C(int h){vec3 c=vec3(float((h>>16)&255),float((h>>8)&255),float(h&255))/255.;return pow(c,vec3(2.2));}
`;
// a smooth skin through the points, so the cloth never shows a corner
const SHEET_V = /* glsl */`${LIB}
in vec2 aG,aR;uniform sampler2D uP;uniform ivec2 uN;uniform mat4 uVP;uniform float uT;
out vec3 vP,vN,vU;out vec2 vR,vG;out float vK;
vec3 P_(int i,int j){return texelFetch(uP,ivec2(i+1,j+1),0).xyz;}
void bs(float t,out vec4 b,out vec4 d,out vec4 c){float s=1.-t;b=vec4(s*s*s,3.*t*t*t-6.*t*t+4.,3.*s*s*s-6.*s*s+4.,t*t*t)/6.;d=vec4(-s*s,3.*t*t-4.*t,-3.*t*t+2.*t+1.,t*t)*.5;c=vec4(s,3.*t-2.,1.-3.*t,t);}
void skin(vec2 g,out vec3 p,out vec3 pu,out vec3 pv,out float K){ivec2 i=ivec2(clamp(floor(g),vec2(0.),vec2(uN)-2.));vec2 f=g-vec2(i);vec4 bu,du,cu,bv,dv,cv;bs(f.x,bu,du,cu);bs(f.y,bv,dv,cv);
  p=vec3(0.);pu=vec3(0.);pv=vec3(0.);vec3 puu=vec3(0.),pvv=vec3(0.);
  for(int b=0;b<4;b++){vec3 r=vec3(0.),ru=vec3(0.),rc=vec3(0.);for(int a=0;a<4;a++){vec3 q=P_(i.x+a-1,i.y+b-1);r+=q*bu[a];ru+=q*du[a];rc+=q*cu[a];}p+=r*bv[b];pu+=ru*bv[b];pv+=r*dv[b];puu+=rc*bv[b];pvv+=r*cv[b];}
  vec3 n=normalize(cross(pu,pv)+vec3(0.,1e-7,0.));K=dot(puu,n)/max(1e-5,dot(pu,pu))+dot(pvv,n)/max(1e-5,dot(pv,pv));}
void main(){vec3 p,pu,pv;skin(aG,p,pu,pv,vK);vR=aR;vG=aG;vP=p;vN=normalize(cross(pu,pv)+vec3(0.,1e-7,0.));vU=normalize(pu);gl_Position=uVP*vec4(p,1.);}`;
// light. Slot 0 is the world you're in and slot 1 is the one underneath, and they've each got a sun
const LIGHT = /* glsl */`
uniform vec3 uEye;uniform float uT;uniform vec3 uLd[2],uLc[2],uAs[2],uAg[2],uZen[2],uHor[2];uniform vec4 uCk[2],uSpot[8];uniform mat4 uSm[2];uniform highp sampler2DShadow uS0,uS1;uniform sampler2D uOver;
float tap(int s,vec3 q){return s==0?texture(uS0,q):texture(uS1,q);}
float cook(int s,vec3 p){if(uCk[s].w<.5)return 1.;vec3 X=normalize(cross(vec3(0.,1.,0.),uLd[s])),Y=cross(uLd[s],X);vec2 q=vec2(dot(p,X),dot(p,Y))-uCk[s].xy,h=vec2(1.75,1.12),e=vec2(.05),a=smoothstep(h+e,h-e,abs(q));return a.x*a.y*smoothstep(.02,.09,abs(q.x))*smoothstep(.02,.08,abs(abs(q.y)-.37));}
float shade(int s,vec3 p,vec3 n){vec3 l=uLd[s];float g=1.-abs(dot(n,l));vec4 c=uSm[s]*vec4(p+n*(.012+.05*g)+l*.02,1.);vec3 q=c.xyz*.5+.5;if(any(lessThan(q,vec3(.002)))||any(greaterThan(q,vec3(.998))))return cook(s,p);
  float a=0.,w=0.;for(int y=-SHN;y<=SHN;y++)for(int x=-SHN;x<=SHN;x++){vec2 o=vec2(x,y);float k=exp(-dot(o,o)*SHK);a+=k*tap(s,vec3(q.xy+o*SHT,q.z));w+=k;}return a/w*cook(s,p);}
vec3 heaven(int s,vec3 r){return mix(uHor[s],uZen[s],pow(clamp(r.y,0.,1.),.55));}
vec3 amb(int s,vec3 n){return mix(uAg[s],uAs[s],n.y*.5+.5);}
// the dark that gathers where one thing sits on another, and under the cloth
float touch_(int s,vec3 p){float a=1.;for(int i=0;i<8;i++){vec4 q=uSpot[i];if(q.w==0.||(q.w>0.)!=(s==0))continue;float d=length((p.xz-q.xy)/vec2(q.z,q.z*.45));a*=1.-min(1.,abs(q.w))*exp(-d*d*1.6);}return a;}
float lid(vec3 p){float h=max(0.,texture(uOver,vec2((p.x+9.)/18.,(p.z+17.)/17.)).r-p.y);return mix(.10,1.,smoothstep(.02,2.8,h));}
`;
const SHEET_F = o => /* glsl */`${LIB}
layout(location=0) out vec4 o_;in vec3 vP,vN,vU;in vec2 vR,vG;in float vK;uniform ivec2 uN;uniform sampler2D uLace;
${LIGHT}
// where a painter would put it: things get smaller all the way to a real horizon, though the cloth stops at the wall
vec3 far_(vec2 r){float d=${f1(EYE.z)}-r.y,v=1./max(1e-3,1./d-1./${f1(DC + .02)});return vec3(r.x*v/d,v,d);}
struct S{vec3 alb;vec3 n;float gl;float gp;float fr;float thru;vec3 em;float a;float cr;};
${o.head || ''}
void front(inout S s){${o.front}}
void back(inout S s){${o.back}}
void main(){bool f=gl_FrontFacing;vec3 N=normalize(vN);if(!f)N=-N;vec3 V=normalize(uEye-vP);float nv=dot(N,V);if(nv<.02)N=normalize(N+V*(.02-nv));
  S s=S(vec3(.5),N,0.,30.,0.,.1,vec3(0.),1.,1.);if(f)front(s);else back(s);if(s.a<.02)discard;int k=f?0:1;if(UNDER)k=1;
  float cur=(f?vK:-vK),cav=clamp(1.-.14*max(0.,cur)*s.cr+.06*max(0.,-cur)*s.cr,.3,1.3);
  N=s.n;vec3 L=uLd[k];float nl=dot(N,L),sh=shade(k,vP,normalize(f?vN:-vN)),lit=max(0.,(nl+.05)/1.05)*sh;
  float ao=cav*touch_(k,vP);if(UNDER)ao*=lid(vP);
  vec3 c=s.alb*(uLc[k]*lit*mix(1.,cav,.35)+amb(k,N)*ao);
  if(s.thru>0.&&!UNDER)c+=s.alb*s.thru*uLc[1-k]*max(0.,-dot(N,uLd[1-k]))*cav;
  vec3 H=normalize(L+V);c+=uLc[k]*s.gl*pow(max(0.,dot(N,H)),s.gp)*sh*step(0.,nl);
  if(s.fr>0.){float F=.03+.97*pow(1.-max(0.,dot(N,V)),5.);c=mix(c,heaven(k,reflect(-V,N))*mix(.5,1.,cav*cav),clamp(F*s.fr,0.,1.));}
  o_=vec4(c+s.em,s.a);}`;
const DEPTH_F = `precision mediump float;layout(location=0) out vec4 o_;void main(){o_=vec4(1.);}`;

// the sea, and the back of it
const LACE = `vec4 lace(float dep){return texture(uLace,vec2(vR.x/.92,clamp(dep/.44,.004,.996)));}`;
const SEA = {
  head: `${LACE}
  // ripples that belong to the cloth and go wherever it goes
  vec2 ripple(vec2 p,float fw){vec2 g=vec2(0.);float a=1.;for(int i=0;i<7;i++){float k=1.0*pow(1.63,float(i)),an=.35*sin(float(i)*2.4)+1.45;vec2 d=vec2(cos(an),sin(an));float ph=dot(p,d)*k+uT*sqrt(k)*1.1+float(i)*1.7+1.6*vn(p*k*.23+float(i)*7.);g+=d*cos(ph)*.062*smoothstep(1.6,.35,fw*k)*a;a*=.93;}return g;}`,
  front: `vec3 q=far_(vR);float fw=length(fwidth(q.xy)),dep=${f1(ZH)}-vR.y;vec2 g=ripple(vec2(q.x,-q.y),fw)*smoothstep(.3,1.6,dep);vec3 B=normalize(cross(s.n,vU));s.n=normalize(s.n-(vU*g.x-B*g.y)*mix(.9,.35,smoothstep(0.,12.,dep)));
    vec3 a=mix(C(0x9fd0b4),C(0x3f927e),smoothstep(.2,1.5,dep));a=mix(a,C(0x1c6b66),smoothstep(1.,4.2,dep));a=mix(a,C(0x0f4a52),smoothstep(3.5,9.,dep));a=mix(a,C(0x0b3644),smoothstep(8.,14.9,dep));a*=.88+.24*fbm(q.xy*vec2(.05,.22)+vec2(uT*.02,0.));
    // two threads of foam that never quite make up their minds, then the lace
    for(int i=0;i<2;i++){float fi=float(i),y=.74+fi*.62+.10*sin(vR.x*(1.1+.3*fi)+fi*2.+uT*.25)+.10*vn(vec2(vR.x*1.9,uT*.12+fi*9.)),w=.016+.030*vn(vec2(vR.x*2.7+fi*5.,uT*.1));a=mix(a,C(0xe9eddc),(.75-.3*fi)*smoothstep(w,w*.3,abs(dep-y))*smoothstep(.25,.6,vn(vec2(vR.x*1.3-uT*.05,fi*7.))));}
    s.alb=a;s.gl=.12;s.gp=60.;s.fr=mix(.62,.16,smoothstep(3.,14.,dep));s.thru=0.;
    if(dep<.44){vec4 l=lace(dep);float solid=smoothstep(.40,.445,dep);s.alb=mix(C(0xf1ecd9)*(.72+.28*l.r),a,solid);s.a=max(l.a,solid);s.fr*=solid;s.gl*=solid;}`,
  back: `float dep=${f1(ZH)}-vR.y;s.alb=C(0xe9dfc8);float w=vn(vG*vec2(9.,1.2))*.5+vn(vG*vec2(1.2,9.))*.5;s.alb*=.95+.09*w;s.thru=.22;if(dep<.44){vec4 l=lace(dep);s.a=max(l.a,smoothstep(.40,.445,dep));}float hem=smoothstep(.014,.004,abs(dep-.52));s.alb*=1.-.22*hem*step(.4,fract(vR.x*9.));`,
};
const CARPET = {
  front: `vec2 p=vR;float fw=fwidth(p.x)+fwidth(p.y);vec3 a=mix(C(0x6e2820),C(0x7f352a),vn(p*vec2(2.3,2.3)));vec2 g=p*.62,c=abs(fract(vec2(g.x+g.y,g.x-g.y))-.5);float e=min(c.x,c.y);a=mix(a,C(0xc09256),smoothstep(.020+fw*.3,.010,e)*.75);a=mix(a,C(0x2e4a45),smoothstep(.11+fw*.3,.09,length(c-.5)));a=mix(a,C(0xc09256),smoothstep(.05+fw*.3,.03,length(c-.5)));
    vec2 k=abs(c-.0);a=mix(a,C(0x4a1a18),smoothstep(.075+fw*.3,.06,length(k)));float dep=${f1(ZH)}-p.y;if(dep<.9){vec3 b=mix(C(0x2e4a45),C(0xc09256),smoothstep(.03,.015,abs(abs(dep-.55)-.24)));b=mix(b,C(0xb0603e),smoothstep(.13+fw*.3,.11,length(vec2(fract(p.x*1.6)-.5,(dep-.55)*1.6))));a=mix(b,a,smoothstep(.86,.875,dep));}a*=.90+.10*vn(p*vec2(70.,70.));s.alb=a;s.thru=0.;`,
  back: `s.alb=C(0x8a6c45)*(.8+.2*step(.5,fract(vG.x*4.))*step(.5,fract(vG.y*4.)));`,
};
const HUNG_F = o => /* glsl */`${LIB}
layout(location=0) out vec4 o_;in vec3 vP,vN,vU;in vec2 vR,vG;in float vK;uniform ivec2 uN;
${LIGHT}${o.head || ''}
void main(){bool f=gl_FrontFacing;vec3 N=normalize(vN);if(!f)N=-N;float v=vR.y/9.;vec3 c=vec3(0.);int k=UNDER?1:0;${o.front}
  float cur=(f?vK:-vK),cav=clamp(1.-.5*max(0.,cur)+.2*max(0.,-cur),.3,1.3);
  // flat, it's a sky. Crease it and it's silk
  vec3 L=normalize(vec3(uLd[k].x,.35,1.1));float d=dot(N,L)-L.z;c*=clamp(1.+d*1.6,.10,1.8)*cav;if(!f)c=C(0xe9dfc8)*.42*clamp(1.+d*1.6,.1,1.8)*cav;
  o_=vec4(c,1.);}`;
const EVENING = { head: `vec3 skyA(float v){vec3 c=mix(C(0xf6e9b4),C(0xe6dc9e),smoothstep(0.,.07,v));c=mix(c,C(0xa9c196),smoothstep(.03,.24,v));c=mix(c,C(0x559289),smoothstep(.16,.44,v));c=mix(c,C(0x24626a),smoothstep(.34,.70,v));return mix(c,C(0x123f4d),smoothstep(.6,1.05,v));}`, front: `c=skyA(v);` };
const WALL = { front: `vec3 p=vP;vec3 a=C(0x75806a);float st=smoothstep(.12,.10,abs(fract(vR.x*.55)-.5));a*=1.-.10*st;float y=vR.y;vec3 n=vec3(0.,0.,1.);
    if(y<1.05){a=C(0xcabd9f);n.y=.8*(smoothstep(.98,1.03,y)-smoothstep(1.0,1.05,y))+.6*(smoothstep(.80,.86,y)-smoothstep(.84,.90,y));}
    // a door, not quite shut
    vec2 q=vec2(vR.x-6.4,y);if(q.y<5.0&&abs(q.x)<1.55){a=C(0xcabd9f);if(q.y<4.75&&abs(q.x)<1.3){a=C(0xb9ab8c);vec2 r=abs(vec2(abs(q.x)-.62,q.y<2.3?q.y-1.25:q.y-3.45))-vec2(.42,q.y<2.3?.75:.95);float e=max(r.x,r.y);a*=1.-.25*smoothstep(.05,.0,abs(e));if(q.x<-1.12)a=C(0x120d0a);a=mix(a,C(0xc79a4a),smoothstep(.10,.08,length(q-vec2(-.92,2.35))));}}
    vec3 L=uLd[k];float sh=shade(k,p,vec3(0.,0.,1.));c=a*(uLc[k]*max(0.,dot(normalize(n),L))*sh+mix(uAg[k],uAs[k],.5)*mix(.75,1.05,smoothstep(0.,6.,y)));` };
// solid things
const OBJ_V = (move = '') => /* glsl */`${LIB}in vec3 color;in float ao,bone;uniform mat4 uVP,uM;uniform float uT,uA,uB;out vec3 vP,vN,vC;out float vA;
void main(){vec3 p=position,n=normal;${move}vec4 w=uM*vec4(p,1.);vP=w.xyz;vN=normalize(mat3(uM)*n);vC=color;vA=ao;gl_Position=uVP*w;}`;
const OBJ_F = (o = {}) => /* glsl */`${LIB}layout(location=0) out vec4 o_;in vec3 vP,vN,vC;in float vA;uniform float uW,uGl,uGp,uFd;${LIGHT}
vec3 lit(int s,vec3 N,vec3 V,vec3 a){vec3 L=uLd[s];float nl=dot(N,L),sh=shade(s,vP,N),ao=vA;if(s==1)ao*=lid(vP);vec3 c=a*(uLc[s]*max(0.,(nl+.08)/1.08)*sh*mix(1.,vA,.3)+amb(s,N)*ao);return c+uLc[s]*uGl*pow(max(0.,dot(N,normalize(L+V))),uGp)*sh*step(0.,nl);}
void main(){vec3 N=normalize(vN),V=normalize(uEye-vP),c=vec3(0.),a=vC;${o.paint || ''}if(uW<.999)c+=(1.-uW)*lit(0,N,V,a);if(uW>.001)c+=uW*lit(1,N,V,a);${o.after || ''}o_=vec4(c,1.);}`;
const STRIDE = `{float ph=uA,s=1.;if(bone>.5){s=(bone<1.5||bone>3.5)?1.:-1.;if(bone<2.5){float a=.46*sin(ph)*s,k=.75*max(0.,cos(ph)*s);if(p.y<.46){float c=cos(k),q=sin(k);p.yz-=vec2(.46,0.);p.yz=mat2(c,q,-q,c)*p.yz;n.yz=mat2(c,q,-q,c)*n.yz;p.yz+=vec2(.46,0.);}float c=cos(a),q=sin(a);p.yz-=vec2(.86,0.);p.yz=mat2(c,-q,q,c)*p.yz;n.yz=mat2(c,-q,q,c)*n.yz;p.yz+=vec2(.86,0.);}
  else{float a=.42*sin(ph)*s,c=cos(a),q=sin(a);p.yz-=vec2(1.34,0.);p.yz=mat2(c,-q,q,c)*p.yz;n.yz=mat2(c,-q,q,c)*n.yz;p.yz+=vec2(1.34,0.);}}else if(p.y<1.){p.z+=.07*sin(ph*2.+p.x*9.)*smoothstep(1.,.5,p.y);p.x+=.03*sin(ph)*smoothstep(1.,.5,p.y);}p.y+=.02*abs(cos(ph))-.02;}`;
const BREATH = `{vec3 q=p-vec3(-.05,.30,0.);float k=.013*sin(uT*1.5)*exp(-dot(q,q)*5.);p+=n*k;}`;
const NOD = `{float w=smoothstep(-.66,-.86,p.x)*uA;float a=-.62*w,c=cos(a),s=sin(a);vec2 o=vec2(-.66,.22);p.xy-=o;p.xy=mat2(c,s,-s,c)*p.xy;n.xy=mat2(c,s,-s,c)*n.xy;p.xy+=o;}`;
// the sand you're standing on. It never changes, only the sun does
const SAND_V = `${LIB}uniform mat4 uVP;out vec3 vP;void main(){vP=position;gl_Position=uVP*vec4(position,1.);}`;
const SAND_F = /* glsl */`${LIB}layout(location=0) out vec4 o_;in vec3 vP;uniform float uMix;uniform vec4 uFeet[10];${LIGHT}
float hgt(vec2 p){float h=.055*fbm(p*vec2(.7,1.7)+3.)+.006*vn(p*vec2(2.,17.)+vn(p*vec2(1.3,2.))*4.);for(int i=0;i<10;i++){vec4 f=uFeet[i];if(f.w==0.)continue;float c=cos(f.z),s=sin(f.z);vec2 q=mat2(c,s,-s,c)*(p-f.xy);q.x*=f.w;float y=q.y/.14,w=.042+.016*smoothstep(-.2,.7,y)-.016*exp(-pow((y+.15)/.3,2.));float d=length(vec2(q.x/w,max(0.,abs(y)-.55)*2.2));h-=.022*smoothstep(1.25,.6,d);h+=.007*exp(-pow((d-1.45)/.3,2.));}return h;}
void main(){vec2 p=vP.xz;float e=.012,h=hgt(p);vec3 N=normalize(vec3(h-hgt(p+vec2(e,0.)),e,h-hgt(p+vec2(0.,e)))),V=normalize(uEye-vP);
  float g=h21(floor(p*vec2(300.,140.))),fw=fwidth(p.x)*300.;vec3 alb=mix(C(0xdcc79e),C(0xcfb488),fbm(p*1.3))*(1.+.13*(g-.5)*smoothstep(3.,.8,fw));float wet=smoothstep(${f1(ZH + .75)},${f1(ZH + .15)},p.y+.35*(vn(p*vec2(.9,.4))-.5));alb*=mix(vec3(1.),vec3(.62,.62,.58),wet);
  vec3 c[2];for(int s=0;s<2;s++){float sh=shade(s,vP,vec3(0.,1.,0.));c[s]=alb*(uLc[s]*max(0.,dot(N,uLd[s]))*sh+amb(s,N)*touch_(s,vP)*(1.+4.*min(0.,h-.02)));if(s==0)c[s]+=wet*.16*heaven(0,reflect(-V,normalize(N+vec3(0.,2.,0.))));}
  float un=smoothstep(${f1(ZH + .05)},${f1(ZH - .5)},p.y);if(un>0.)c[1]*=mix(1.,lid(vP),un);o_=vec4(mix(c[0],c[1],max(uMix,un)),1.);}`;

function varnish() { return `${LIB}layout(location=0) out vec4 o;in vec2 vUv;uniform sampler2D uShow;uniform vec2 uRes;uniform float uAsp;uniform vec4 uVar;
void main(){vec3 c=texture(uShow,vUv).rgb;vec2 q=(vUv-.5)*vec2(min(uAsp,1.4),1.1);c*=1.-.30*smoothstep(.25,.95,length(q));
  // oil: the darks go warm and deep, and the lights never quite reach white
  vec3 t=mix(c,.62+.38*(1.-exp(-(c-.62)/.38)),step(.62,c));t=pow(max(t,0.),vec3(1./2.2));float l=dot(t,vec3(.3,.55,.15));t=mix(t,t*vec3(1.02,1.,.95),smoothstep(.5,1.,l));t=t*(1.-.030)+vec3(.030,.028,.030);
  t+=(h21(gl_FragCoord.xy)+h21(gl_FragCoord.xy+71.)-1.)*.008;o=vec4(clamp(t,0.,1.),1.);}`; }

// ---------------------------------------------------------------- shapes, made in the back room
// Everything solid's modelled in clay first: a function that says how far you are from the thing. Then a skin's pulled over it.
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; }, smax = (a, b, k) => -smin(-a, -b, k);
const ell = (x, y, z, a, b, c, p, q, r) => { x -= a; y -= b; z -= c; const k = sqrt(x * x / (p * p) + y * y / (q * q) + z * z / (r * r)), m = sqrt(x * x / (p * p * p * p) + y * y / (q * q * q * q) + z * z / (r * r * r * r)); return m < 1e-9 ? -min(p, q, r) : k * (k - 1) / m; };
const rod = (x, y, z, A, B, r, s) => { const a = B[0] - A[0], b = B[1] - A[1], c = B[2] - A[2], u = x - A[0], v = y - A[1], w = z - A[2], t = clamp((u * a + v * b + w * c) / (a * a + b * b + c * c)); return hypot(u - a * t, v - b * t, w - c * t) - (r + (s - r) * t); };
const string = (x, y, z, P, r, s) => { let d = 9; const n = P.length - 1; for (let i = 0; i < n; i++) d = min(d, rod(x, y, z, P[i], P[i + 1], mix(r, s, i / n), mix(r, s, (i + 1) / n))); return d; };
// turn about one axis, then ask
const turn = (x, y, a) => { const c = cos(a), s = sin(a); return [c * x + s * y, c * y - s * x]; };
export function clay(f, lo, hi, st, paint, { ground = null, reach = .25 } = {}) {
  const nx = Math.ceil((hi[0] - lo[0]) / st) + 1, ny = Math.ceil((hi[1] - lo[1]) / st) + 1, nz = Math.ceil((hi[2] - lo[2]) / st) + 1, D = new Float32Array(nx * ny * nz), at = (i, j, k) => (k * ny + j) * nx + i, B = 4;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) { const m = f(lo[0] + (i + 1.5) * st, lo[1] + (j + 1.5) * st, lo[2] + (k + 1.5) * st), skip = abs(m) > st * 5.2; for (let c = k; c < min(nz, k + B); c++) for (let b = j; b < min(ny, j + B); b++) for (let a = i; a < min(nx, i + B); a++) D[at(a, b, c)] = skip ? m : f(lo[0] + a * st, lo[1] + b * st, lo[2] + c * st); }
  const id = new Int32Array(nx * ny * nz).fill(-1), P = [], N = [], Cc = [], A = [], ix = [], e = st * .4, F = ground === null ? f : (x, y, z) => min(f(x, y, z), y - ground);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let x = 0, y = 0, z = 0, n = 0, s0 = D[at(i, j, k)] < 0, any = false; for (let c = 1; c < 8 && !any; c++) any = (D[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))] < 0) !== s0; if (!any) continue;
    for (let c = 0; c < 8; c++) for (const b of [1, 2, 4]) { if (c & b) continue; const o = c | b, u = D[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))], v = D[at(i + (o & 1), j + (o >> 1 & 1), k + (o >> 2))]; if (u < 0 === v < 0) continue; const t = u / (u - v); x += (c & 1) + (b === 1 ? t : 0); y += (c >> 1 & 1) + (b === 2 ? t : 0); z += (c >> 2) + (b === 4 ? t : 0); n++; }
    let q = [lo[0] + (i + x / n) * st, lo[1] + (j + y / n) * st, lo[2] + (k + z / n) * st], g; const slope = () => { const a = f(q[0] + e, q[1], q[2]) - f(q[0] - e, q[1], q[2]), b = f(q[0], q[1] + e, q[2]) - f(q[0], q[1] - e, q[2]), c = f(q[0], q[1], q[2] + e) - f(q[0], q[1], q[2] - e), l = hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };
    for (let t = 0; t < 2; t++) { g = slope(); const d = clamp(f(...q), -st * .6, st * .6); q = [q[0] - g[0] * d, q[1] - g[1] * d, q[2] - g[2] * d]; } g = slope();
    let o = 0; for (const [d, w] of [[.12, .5], [.35, .35], [1, .28]]) { const r = d * reach; o += w * clamp((r - F(q[0] + g[0] * r, q[1] + g[1] * r, q[2] + g[2] * r)) / r); }
    id[at(i, j, k)] = P.length / 3; P.push(...q); N.push(...g); A.push(clamp(1 - o, .08, 1)); Cc.push(...paint(q[0], q[1], q[2], g)); }
  const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; fl ? ix.push(a, b, c, a, c, d) : ix.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const s = D[at(i, j, k)] < 0; if (s !== D[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], s); if (s !== D[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], s); if (s !== D[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], s); }
  return { position: Float32Array.from(P), normal: Float32Array.from(N), color: Float32Array.from(Cc), ao: Float32Array.from(A), index: Uint32Array.from(ix) };
}
const hue = h => [pow((h >> 16) / 255, 2.2), pow((h >> 8 & 255) / 255, 2.2), pow((h & 255) / 255, 2.2)], blend = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

// a hound, asleep, flat out
const bow = (P, n) => new THREE.CatmullRomCurve3(P.map(p => V(...p)), false, 'centripetal').getPoints(n).map(p => [p.x, p.y, p.z]);
const TAIL = bow([[.84, .17, -.04], [1.0, .07, .06], [1.04, .045, .24], [.95, .04, .42], [.76, .035, .52], [.58, .03, .55]], 14);
const houndHead = (x, y, z) => { // kept apart so it can look up
  let d = ell(x, y, z, -.86, .185, .10, .155, .115, .112); d = smin(d, rod(x, y, z, [-.93, .15, .125], [-1.18, .085, .185], .078, .046), .07); d = smin(d, ell(x, y, z, -1.10, .062, .165, .12, .034, .045), .03); d = smin(d, ell(x, y, z, -.915, .225, .165, .035, .022, .03), .03); d = smin(d, ell(x, y, z, -.94, .215, .055, .035, .022, .03), .03);
  d = smin(d, ell(x, y, z, -1.222, .098, .196, .026, .021, .027), .012); return d; };
const ear = (x, y, z, m) => { let [a, b] = turn(x + .79, y - .235, m ? -.5 : .35); const c = z - (m ? .015 : .195) + (m ? 1 : -1) * .55 * (.10 - abs(b + .09)) * .5; [a] = turn(a, c, .0); return smax(ell(a, b, c, .03, -.09, 0, .064, .135, .030), -1, .01); };
export const hound = (x, y, z) => {
  let d = ell(x, y, z, -.12, .27, 0, .44, .262, .235); d = smin(d, ell(x, y, z, .32, .27, -.01, .36, .20, .185), .12); d = smin(d, ell(x, y, z, .67, .28, -.05, .26, .255, .20), .10);
  const [hx, hy] = turn(x - .60, y - .22, -.42); d = smin(d, ell(hx, hy, z, 0, 0, .13, .30, .205, .135), .05); d = smin(d, rod(x, y, z, [.38, .10, .25], [.80, .062, .31], .078, .045), .05); d = smin(d, rod(x, y, z, [.80, .05, .31], [.50, .036, .385], .042, .034), .03); d = smin(d, ell(x, y, z, .43, .036, .40, .085, .036, .045), .03);
  d = smin(d, ell(x, y, z, -.42, .25, .06, .19, .225, .185), .09); d = smin(d, rod(x, y, z, [-.40, .20, .17], [-.27, .075, .235], .085, .062), .05); d = smin(d, rod(x, y, z, [-.27, .06, .235], [-.80, .042, .335], .055, .036), .04); d = smin(d, ell(x, y, z, -.88, .036, .35, .088, .036, .048), .03);
  d = smin(d, rod(x, y, z, [-.40, .1, -.12], [-.92, .042, -.08], .06, .038), .05); d = smin(d, ell(x, y, z, -1.0, .038, -.08, .088, .036, .048), .03);
  d = smin(d, rod(x, y, z, [-.42, .34, .01], [-.80, .20, .085], .155, .098), .10); d = smin(d, string(x, y, z, TAIL, .046, .016), .04); return d; };
const COAT = (x, y, z) => { const n = sin(x * 3.1 + 1.3) * cos(y * 5 + z * 4) + .5 * sin(x * 7.3 + z * 9), sad = ss(-.012, .012, y - .36 + .05 * n + .5 * pow(max(0, abs(x - .10) - .22), 1.5)) * ss(-.80, -.72, x), rump = ss(-.012, .012, x - .66 + .07 * n) * ss(-.012, .012, y - .15 - .03 * n); return max(sad, rump); };
export function dogs() {
  const cream = hue(0xe6d8bd), tan_ = hue(0x9a5a30), pink = hue(0x7e5548), black = hue(0x1c1614), dark = hue(0x6e3a20), all = (x, y, z) => min(hound(x, y, z), houndHead(x, y, z));
  const body = clay(hound, [-1.12, -.02, -.32], [1.12, .60, .62], .020, (x, y, z, n) => { let c = blend(cream, tan_, COAT(x, y, z)); const toe = z > .3 ? ss(.03, .0, abs(((z * 34) % 1 + 1) % 1 - .5) - .44) * ss(-.86, -.93, x) : 0; return blend(c, pink, toe * .5); }, { ground: 0, reach: .3 });
  const head = clay((x, y, z) => min(smin(houndHead(x, y, z), rod(x, y, z, [-.74, .20, .08], [-.85, .18, .10], .10, .10), .06), min(ear(x, y, z, 0), ear(x, y, z, 1))), [-1.28, .0, -.14], [-.60, .40, .36], .0095, (x, y, z, n) => { const e = min(ear(x, y, z, 0), ear(x, y, z, 1)) < .008 ? 1 : 0, nose = ss(-1.198, -1.212, x), blaze = ss(.030, .055, abs(z - .115 - (x + .86) * -.25)), mask = ss(-1.02, -.99, x + .03 * sin(y * 60)) * blaze * ss(.125, .14, y); let c = blend(cream, tan_, max(mask, 0)); c = blend(c, dark, e); const mouth = ss(.006, .0, abs(y - (.078 + .02 * (x + 1.1)))) * ss(-1.02, -1.08, x) * .7; c = blend(c, pink, mouth); const lid = z > .10 ? ss(.0065, .003, abs(hypot(x + .925, (y - .243) * 1.1) - .040)) * ss(.236, .228, y) : 0; return blend(blend(c, black, lid * .85), black, nose); }, { ground: 0, reach: .16 });
  return { body, head };
}
// a bar shoe. x: across, y: up, z: heel to toe
const sole2 = (x, z) => { const c = x - .010 * sin(z * 14); let d = hypot(c, z) - .031; const seg = (a, b, r, s) => { const t = clamp((z - a) / (b - a)); return hypot(c, z - a - (b - a) * t) - mix(r, s, t); }; d = min(d, seg(0, .09, .031, .029)); d = smin(d, seg(.09, .155, .029, .043), .02); return smin(d, seg(.155, .200, .043, .030), .02); };
export const shoe = (x, y, z) => {
  const d2 = sole2(x, z), lift = .022 * (1 - ss(.02, .125, z)), Y = y - lift, sole = smax(d2 - .003, abs(Y - .005) - .0052, .003), heel = max(d2 + .002 + .06 * (.024 - y), z - .032, abs(y - .012) - .012);
  // the outside, the inside, and where your foot goes in
  const zz = z + 9 * x * x, vamp = mix(.060, .037, ss(.10, .215, z)), rim = mix(.078, .043, ss(-.03, .045, z)) + .012 * ss(.075, .115, zz), swell = .010 * ss(0, .025, Y) * ss(.075, .02, Y), lean = .30 * max(0, Y - .02) * ss(.10, .19, z) + .10 * max(0, Y - .02);
  const skin = d2 - swell + lean, out = smax(skin, Y - vamp - 30 * max(0, .118 - zz), .026); let up = max(out, -Y, Y - rim - 30 * max(0, zz - .118)); up = smax(up, -max((zz > .118 ? out : skin) + .0066, -(Y - .010)), .002);
  const arch = abs(hypot(x - .004, (Y - .026) * .82) - .0365), strap = max(arch - .003, abs(z - .066 - .1 * (Y - .05)) - .0078, -(Y - .028)), bt = hypot(x - .040, Y - .046, z - .067) - .0062; return min(sole, heel, up, smax(strap, -1, .002), bt); };
export const shoes = () => { const red = hue(0x8c1f1a), in_ = hue(0xc49a78), so = hue(0x3a2016), bt = hue(0xe0cfa8); return clay(shoe, [-.058, -.004, -.046], [.070, .108, .246], .0030, (x, y, z, n) => { const lift = .022 * (1 - ss(.02, .125, z)), Y = y - lift, zz = z + 9 * x * x; if (hypot(x - .040, Y - .046, z - .067) < .0074) return bt; if (Y < .0105 && (sole2(x, z) > -.0045 || n[1] < 0) || (z < .034 && Y < 0)) return so; const deep = sole2(x, z) + .10 * max(0, Y - .02); return deep < -.004 && zz < .117 && Y < .072 && (n[1] > .6 && Y < .02 || n[0] * x < 0 || z < 0 && n[2] > 0) && abs(hypot(x - .004, (Y - .026) * .82) - .0365) > .005 ? in_ : red; }, { ground: 0, reach: .05 }); };

// a rowing boat, four metres long, with its oars in. x: stern to bow
export const boat = (x, y, z) => {
  const t = clamp((x + 2) / 4), b = .78 * pow(max(0, sin(PI * pow(mix(.16, 1, t), 1.12))), .62) + .015, h = .50 + .30 * pow(t, 2.6) + .10 * pow(1 - t, 3), k = .30 * pow(t, 5) + .05 * pow(1 - t, 4), end = max(-x - 1.93, x - 1.99);
  const sec = (b, k) => { const q = abs(z) / b, yb = k + (h - k) * pow(q, 2.4), sl = 2.4 * (h - k) / b * pow(q, 1.4); return (yb - y) / sqrt(1 + sl * sl); }, out = max(sec(b, k), end), inn = max(sec(max(.02, b - .055), k + .06), max(-x - 1.87, x - 1.93)); let d = smax(max(out, y - h), -inn, .02);
  const rail = max(abs(hypot(abs(z) - b, 0) - 0) - .035, abs(y - h) - .028, end); d = min(d, rail); for (const [c, w] of [[-1.35, .20], [-.15, .13], [.95, .12]]) d = min(d, max(abs(x - c) - w, abs(y - .36) - .018, sec(max(.02, b - .03), k + .03)));
  for (const s of [-1, 1]) d = min(d, rod(x, y, z, [-1.55, .47, s * .22], [1.10, .56, s * .34], .026, .022), max(ell(x, y, z, 1.32, .565, s * .355, .32, .075, .02), -1)); return d; };
export const boats = () => { const out = hue(0xeee3c6), in_ = hue(0xa98352), trim = hue(0x2a4a50), wood = hue(0xd0a468); return clay(boat, [-2.1, -.1, -.95], [2.2, 1.05, .95], .046, (x, y, z, n) => { const t = clamp((x + 2) / 4), b = .78 * pow(max(0, sin(PI * pow(mix(.16, 1, t), 1.12))), .62) + .015, h = .50 + .30 * pow(t, 2.6) + .10 * pow(1 - t, 3), sd = n[2] * z; if (y > h - .045 && abs(abs(z) - b) < .06) return trim; if (abs(abs(z) - mix(.22, .34, clamp((x + 1.55) / 2.65))) < .09 && y > .44) return wood; if (abs(y - .36) < .03 && n[1] > .5) return wood; return sd > 0 && !(abs(z) < b - .04 && n[1] > .2) || x < -1.9 && n[0] < 0 || x > 1.95 ? (y > h - .16 ? trim : out) : in_; }, { ground: 0, reach: .4 }); };
// the one who's walking. Legs and arms come separately, so they can swing
export const walker = () => { const red = hue(0xa62a1c), skin = hue(0xd9a27c), hair = hue(0x241812), st = .019, parts = [], add = (bone, g) => { g.bone = new Float32Array(g.ao.length).fill(bone); parts.push(g); };
  add(0, clay((x, y, z) => { let d = ell(x, y, z, 0, 1.24, 0, .165, .20, .105); d = smin(d, rod(x, y, z, [0, 1.12, 0], [0, .98, .0], .115, .125), .08); const r = mix(.265, .13, ss(.50, .98, y)) + .012 * sin(atan2(z, x) * 7) * ss(.9, .52, y); d = smin(d, max(hypot(x, z * 1.25) - r, .50 - y, y - 1.0) * .85, .05); d = smin(d, rod(x, y, z, [0, 1.36, 0], [0, 1.49, .005], .055, .046), .04); let h = ell(x, y, z, 0, 1.585, .015, .082, .108, .095); h = min(h, max(ell(x, y, z, 0, 1.60, -.012, .108, .122, .112), z - .055 - .4 * max(0, y - 1.62), 1.50 - y)); return min(d, h); }, [-.32, .46, -.26], [.32, 1.76, .26], st, (x, y, z, n) => { if (y > 1.49) return max(ell(x, y, z, 0, 1.60, -.012, .108, .122, .112), z - .058 - .4 * max(0, y - 1.62), 1.495 - y) < .006 ? hair : skin; return y > 1.385 && hypot(x, z) < .10 ? skin : red; }, { reach: .12 }));
  for (const s of [-1, 1]) { add(s < 0 ? 1 : 2, clay((x, y, z) => { let d = rod(x, y, z, [s * .075, .80, 0], [s * .070, .46, .01], .075, .050); d = smin(d, rod(x, y, z, [s * .070, .46, .01], [s * .066, .08, -.015], .050, .032), .03); return smin(d, ell(x, y, z, s * .068, .032, .05, .036, .032, .105), .04); }, [s * .07 - .11, -.02, -.12], [s * .07 + .11, .90, .19], st, () => skin, { ground: 0, reach: .10 }));
    add(s < 0 ? 3 : 4, clay((x, y, z) => { let d = rod(x, y, z, [s * .175, 1.35, 0], [s * .205, 1.08, -.01], .050, .038); d = smin(d, rod(x, y, z, [s * .205, 1.08, -.01], [s * .200, .84, .03], .037, .025), .03); return smin(d, ell(x, y, z, s * .198, .775, .04, .020, .062, .034), .02); }, [s * .19 - .09, .69, -.09], [s * .19 + .09, 1.42, .12], st, (x, y) => y > 1.22 ? red : skin, { reach: .08 })); }
  const n = parts.reduce((a, g) => a + g.ao.length, 0), o = { position: new Float32Array(n * 3), normal: new Float32Array(n * 3), color: new Float32Array(n * 3), ao: new Float32Array(n), bone: new Float32Array(n), index: new Uint32Array(parts.reduce((a, g) => a + g.index.length, 0)) }; let v = 0, i = 0; for (const g of parts) { for (const k of ['position', 'normal', 'color']) o[k].set(g[k], v * 3); o.ao.set(g.ao, v); o.bone.set(g.bone, v); for (let e = 0; e < g.index.length; e++) o.index[i + e] = g.index[e] + v; v += g.ao.length; i += g.index.length; } return o; };
// a cloud, and the button it's held on with
const PUFF = [[-.95, .20, .34], [-.62, .34, .42], [-.18, .52, .50], [.28, .42, .46], [.66, .26, .40], [1.02, .16, .30], [.02, .20, .42], [-.36, .16, .36], [.40, .12, .34], [-1.25, .12, .22], [1.30, .10, .19], [-.40, .74, .26], [.10, .86, .26]];
export const cloud = (x, y, z) => { let d = 9; for (const [a, b, r] of PUFF) d = smin(d, hypot(x - a, (y - b) * 1.08, z * 1.5) - r, .10); d = smax(d, .02 - y + .03 * sin(x * 5) - .05 * cos(x * 2.1), .12); d += .012 * sin(x * 13 + y * 7) * sin(y * 15 + 2); const c = hypot(x - .05, y - .40); return d + .16 * exp(-c * c / .012) * (z > 0 ? 1 : 0) + .05 * exp(-c * c / .06); };
export const clouds = () => clay(cloud, [-1.6, -.16, -.55], [1.6, 1.25, .55], .040, () => hue(0xf4ecd6), { reach: .30 });
export const button = (x, y, z) => { const r = hypot(x, y); let d = smax(r - .115, abs(z) - .018, .012); d = smin(d, hypot(r - .098, z - .014) - .013, .008); for (const [a, b] of [[-.034, -.034], [.034, -.034], [-.034, .034], [.034, .034]]) d = smax(d, .014 - hypot(x - a, y - b), .006); return min(d, rod(x, y, z, [-.034, -.034, .020], [.034, .034, .024], .008, .008), rod(x, y, z, [.034, -.034, .020], [-.034, .034, .024], .008, .008)); };
export const buttons = () => clay(button, [-.13, -.13, -.03], [.13, .13, .045], .0062, (x, y, z) => min(rod(x, y, z, [-.034, -.034, .020], [.034, .034, .024], .008, .008), rod(x, y, z, [.034, -.034, .020], [-.034, .034, .024], .008, .008)) < .003 ? hue(0x8c1f1a) : hue(0x2a6a66), { reach: .06 });

// her head. One unit from chin to crown. The eyes and lids are put in afterwards, so they can move
const EYES = [.148, .030, .262, .094];
export const face = (x, y, z) => { const X = abs(x);
  let d = ell(x, y, z, 0, .13, -.05, .355, .415, .45); d = smin(d, ell(x, y, z, 0, -.115, .085, .270, .400, .300), .16); d = smin(d, hypot(x * .8, y + .425, z - .235) - .085, .14); d = smin(d, ell(X, y, z, .175, -.095, .230, .120, .125, .110), .12);
  d = smin(d, ell(X, y, z, .150, .128, .315, .13, .034, .055), .08); d = smax(d, .093 - hypot(X - .150, (y - .030) * 1.15, z - .400), .09);
  d = smin(d, rod(x, y, z, [0, .115, .335], [0, -.115, .462], .030, .046), .07); d = smin(d, hypot(x, y + .130, z - .462) - .047, .03); d = smin(d, hypot((X - .046) * 1.1, (y + .143) * 1.05, z - .420) - .034, .028); d = smax(d, .013 - hypot(X - .024, (y + .172) * 1.3, z - .455), .014);
  const cup = .012 * exp(-(pow(x / .020, 2) + pow((y + .285) / .022, 2))); d = smin(d, ell(x, y, z, 0, -.276 - cup, .352 - .22 * x * x, .092, .024, .046), .022); d = smin(d, ell(x, y, z, 0, -.322, .345 - .22 * x * x, .078, .029, .046), .022); d += .010 * exp(-pow((y + .299 - .06 * x * x * 4) / .007, 2)) * ss(.110, .085, X) * ss(.30, .34, z); d += .012 * exp(-(pow((X - .105) / .02, 2) + pow((y + .298) / .02, 2))) * (z > .2 ? 1 : 0); d = smax(d, .035 - hypot(x * .6, y + .378, z - .415), .05);
  { const ex = X - EYES[0], ey = y - EYES[1], ez = z - EYES[2], q = hypot(ex, ey, ez); d = min(smax(d, EYES[3] + .004 - q, .012), max(abs(q - EYES[3] - .008) - .0065, ey + .040 - .02 * ex / .09, .02 - ez) ); d = smin(d, max(abs(q - EYES[3] - .006) - .006, .052 - ey - .015 * ex / .09, .01 - ez), .016); }
  d = smin(d, rod(x, y, z, [0, -.25, -.08], [0, -.95, -.13], .130, .142), .10); return d; };
export const bob = (x, y, z) => { // hair, cut straight across
  const X = abs(x), a = atan2(x, z + .05), g = .0030 * sin(a * 46 + 3 * sin(y * 5)) + .0018 * sin(a * 97 + y * 6); let d = ell(x, y, z, 0, .15, -.065, .432, .470, .505); d = smin(d, max(hypot(x * 1.0, (z + .05) * .92) - .428 + .05 * ss(-.05, -.40, y), y - .15, -.375 - y - .10 * z), .12);
  const op = max(X - (.300 - .035 * ss(.05, -.36, y) - .05 * ss(.10, .22, y)) - .10 * (z - .2), y - .195 - .010 * cos(x * 9), .02 - z); d = smax(d, -op, .045); return d + g; };
export const heads = () => { const skin = hue(0xe2ae88), blush = hue(0xc9705a), lip = hue(0x9c3a30), hair = hue(0x1d1410), sheen = hue(0x4a2e20), brow = hue(0x2a1a12); const f = (x, y, z) => min(face(x, y, z), bob(x, y, z));
  return clay(f, [-.50, -.95, -.62], [.50, .68, .54], .0135, (x, y, z, n) => { if (bob(x, y, z) < face(x, y, z)) return blend(hair, sheen, .30 * pow(.5 + .5 * sin(atan2(x, z + .05) * 46 + 3 * sin(y * 5)), 2)); const X = abs(x); let c = blend(skin, blush, .55 * exp(-(pow((X - .20) / .10, 2) + pow((y + .125) / .085, 2))) + .35 * exp(-(pow(x / .05, 2) + pow((y + .14) / .05, 2)))); c = blend(c, blush, .35 * exp(-pow((y - .03) / .05, 2) - pow((X - .15) / .10, 2)));
    const e = y - (.150 + .026 * sin((X - .05) / .19 * PI)); c = blend(c, brow, ss(.016, .006, abs(e)) * ss(.035, .06, X) * ss(.262, .225, X) * .9); const lx = x / .098, up = y > -.299, edge = up ? (y + .299) / (.034 * sqrt(max(0, 1 - lx * lx)) - .010 * exp(-x * x / .0006) + 1e-4) : (-.299 - y) / (.046 * sqrt(max(0, 1 - lx * lx)) + 1e-4); if (abs(lx) < 1 && z > .28) c = blend(c, lip, ss(1.08, .85, edge) * .9); if (abs(y + .299 - .24 * x * x) < .005 && X < .10 && z > .28) c = blend(c, brow, .6); return c; }, { reach: .16 }); };

// a pillow that'll pass for a cloud
export const pillow = (x, y, z) => { const X = abs(x) / 3.7, Y = abs(y) / 1.30, e = max(0, (1 - pow(X, 3.4)) * (1 - pow(Y, 3.0))), cor = X * X * X * Y * Y * Y, w = .045 * sin(x * 2.2 + 4 * sin(y * 1.7)) * (1 - e) + .10 * sin(x * 1.15 + 1.2) * sin(y * 1.9 + x * .5) * e, dent = .34 * exp(-(pow((x - .3) / 1.25, 2) + pow((y - .15) / .85, 2))) * (z > 0 ? 1 : 0); return max((abs(z + .10 * sin(x * .9)) - (1.05 * pow(e, .50) + w - dent) - .012) * .55, X - 1.0 + .10 * (1 - Y), Y - 1.0 + .10 * (1 - X)) + 0 * cor; };
export const pillows = () => clay(pillow, [-3.85, -1.4, -1.35], [3.85, 1.4, 1.35], .085, () => hue(0xf6efe0), { reach: .8 });
// one house, with somebody in
const box = (x, y, z, a, b, c, p, q, r) => { x = abs(x - a) - p; y = abs(y - b) - q; z = abs(z - c) - r; return hypot(max(x, 0), max(y, 0), max(z, 0)) + min(0, max(x, y, z)); };
export const house = (x, y, z) => { let d = box(x, y, z, 0, .55, 0, .95, .55, .62); const g = max(abs(x) - .95, abs(z) * .62 + (y - 1.1) * .78 - .385, 1.0 - y); d = min(d, g); d = min(d, max(abs(abs(z) * .62 + (y - 1.1) * .78 - .40) - .035, abs(x) - 1.06, .92 - y)); d = min(d, box(x, y, z, .55, 1.62, 0, .13, .30, .13)); d = max(d, -box(x, y, z, -.42, .58, .66, .17, .21, .09), -box(x, y, z, .38, .38, .66, .17, .38, .07)); return min(d, box(x, y, z, -.42, .355, .65, .21, .018, .05)); };
export const houses = () => { const wall = hue(0xe9e2cf), roof = hue(0x35404e), door = hue(0x2c4a4a), pane = [9, 9, 9]; return clay(house, [-1.15, -.04, -.85], [1.15, 1.98, .85], .032, (x, y, z, n) => { if (abs(z) * .62 + (y - 1.1) * .78 > .335 && !(abs(x - .55) < .15 && abs(z) < .15) && y > .9) return roof; if (abs(x - .55) < .15 && y > 1.3) return hue(0xa86a4e); if (z > .5 && z < .60 && abs(x + .42) < .165 && abs(y - .58) < .20) return pane; if (z > .5 && z < .615 && abs(x - .38) < .165 && y < .75) return door; return wall; }, { ground: 0, reach: .35 }); };
// one tuft of wheat. Near to, it's a tuft on a bedspread
export const tufts = () => { const P = [], N = [], C_ = [], A = [], ix = [], n = 7, hs = [[0, .20], [.25, .34], [.55, .36], [.80, .22], [1, .03]]; const lo = hue(0x8a5a1e), hi = hue(0xe8b95a); hs.forEach(([h, r], j) => { for (let i = 0; i <= n; i++) { const a = i / n * TAU + j * .35, q = r * (1 + .18 * (i % 2 ? 1 : -1)); P.push(cos(a) * q, h, sin(a) * q); const l = hypot(1, .5); N.push(cos(a) / l, (.2 + h * .8) / l, sin(a) / l); C_.push(...blend(lo, hi, pow(h, .7))); A.push(mix(.25, 1, h)); if (i < n && j < hs.length - 1) { const o = j * (n + 1) + i; ix.push(o, o + n + 1, o + 1, o + 1, o + n + 1, o + n + 2); } } }); return { position: Float32Array.from(P), normal: Float32Array.from(N), color: Float32Array.from(C_), ao: Float32Array.from(A), index: Uint32Array.from(ix) }; };

export function geo(art, Q) { return { ...Object.fromEntries(Object.entries(dogs()).map(([k, g]) => ['dog_' + k, g])), shoe: shoes(), boat: boats(), walker: walker(), cloud: clouds(), button: buttons(), head: heads(), pillow: pillows(), house: houses(), tuft: tufts() }; }

// ---------------------------------------------------------------- the world
const none = () => 0, HOUND = { x: .25, z: -3.35, s: 1.0 }, dogBed = (x, z) => .60 * exp(-(pow((x - HOUND.x) / 1.28, 2) + pow((z - HOUND.z - .05) / .60, 2)));
export const gridOf = (x, z, nu, nv) => { const w = W0 + (ZH - z) * (W1 - W0) / (ZH - ZF), v = clamp(Math.log(max(W0, w) / W0) / Math.log(W1 / W0), 0, 1) * (nv - 1), t = clamp(x / w, -1, 1); let u = t; for (let i = 0; i < 5; i++) u -= (.6 * u + .4 * u * u * u - t) / (.6 + 1.2 * u * u); return [(u * .5 + .5) * (nu - 1), v]; };
// how big a thing that far off really is in here, and where to stand it
const afar = (x, dist) => { const d = 1 / (1 / dist + 1 / DC); return { x: x * d / dist, z: EYE.z - d, s: d / dist }; };

export function make(C, R, G) {
  const { I, cam } = C, low = C.Q.low, gl = I.r, rnd = C.rng, bin = x => (R.bin.push(x), x), num = x => ({ value: x }), rgb = h => V(...hue(h)), v4 = (x = 0, y = 0, z = 0, w = 0) => new THREE.Vector4(x, y, z, w);
  const NU = low ? 62 : 88, NV = low ? 42 : 60, NS = low ? 20 : 30, DIV = low ? 2 : 3;
  const show = bin(new THREE.WebGLRenderTarget(4, 4, { samples: low ? 2 : 4, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter })); info.hand.u.uShow.value = show.texture;
  const SHS = low ? 1024 : 2048, SH = [0, 1].map(() => { const d = new THREE.DepthTexture(SHS, SHS, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; return bin(new THREE.WebGLRenderTarget(SHS, SHS, { depthTexture: d })); });
  const u = { uEye: num(V(EYE.x, EYE.y, EYE.z)), uT: num(0), uVP: num(new THREE.Matrix4()), uLd: num([V(), V()]), uLc: num([V(), V()]), uAs: num([V(), V()]), uAg: num([V(), V()]), uZen: num([V(), V()]), uHor: num([V(), V()]), uCk: num([v4(), v4()]), uSpot: num(Array.from({ length: 8 }, () => v4())), uSm: num([new THREE.Matrix4(), new THREE.Matrix4()]), uS0: num(null), uS1: num(null), uOver: num(null), uMix: num(0), uLace: num(null), uFeet: num(Array.from({ length: 10 }, () => v4())) };
  const DEF = { SHT: (1.25 / SHS).toFixed(6), SHN: low ? 1 : 2, SHK: low ? '.4' : '.26' };
  const mat = (vs, fs, more = {}, def = {}, o = {}) => bin(new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: fs, uniforms: Object.assign({}, u, more), defines: { ...DEF, ...def }, side: THREE.DoubleSide, ...o }));
  const scene = new THREE.Scene(), casts = new THREE.Scene(); scene.matrixAutoUpdate = casts.matrixAutoUpdate = false;
  const mesh = (g, m, s = scene, order = 0) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.matrixAutoUpdate = false; o.renderOrder = order; s.add(o); return o; };

  // ---- lace, drawn once with a very fine pen
  { const c = document.createElement('canvas'), W = 512, H = 256; c.width = W; c.height = H; const x = c.getContext('2d'); x.clearRect(0, 0, W, H); x.strokeStyle = x.fillStyle = '#fff'; x.lineCap = 'round'; const arc = (a, b, r, s, e, w) => { x.lineWidth = w; x.beginPath(); x.arc(a, b, r, s, e); x.stroke(); };
    // top of the picture is the edge. Scallops, each with a fan in it, then a net, then the band it's sewn on by
    for (let k = -1; k < 5; k++) { const X = k * 128 + 64, Y = 92; arc(X, Y, 62, PI, TAU, 9); arc(X, Y, 44, PI, TAU, 5); for (let i = 0; i <= 8; i++) { const a = PI + i / 8 * PI; x.lineWidth = 4; x.beginPath(); x.moveTo(X + cos(a) * 14, Y + sin(a) * 14); x.lineTo(X + cos(a) * 60, Y + sin(a) * 60); x.stroke(); x.beginPath(); x.arc(X + cos(a) * 72, Y + sin(a) * 72, 7, 0, TAU); x.fill(); } x.beginPath(); x.arc(X, Y, 15, 0, TAU); x.fill(); }
    x.fillRect(0, 90, W, 12); x.lineWidth = 3.4; for (let k = -8; k < 40; k++) { x.beginPath(); x.moveTo(k * 21.333, 102); x.lineTo(k * 21.333 + 64, 214); x.stroke(); x.beginPath(); x.moveTo(k * 21.333, 102); x.lineTo(k * 21.333 - 64, 214); x.stroke(); }
    for (let k = -1; k < 9; k++) { const X = k * 64 + 32, Y = 158; x.beginPath(); x.ellipse(X, Y, 15, 24, 0, 0, TAU); x.fill(); for (const s of [-1, 1]) { x.beginPath(); x.ellipse(X + s * 20, Y + 6, 7, 17, s * .7, 0, TAU); x.fill(); } } x.fillRect(0, 208, W, 48);
    const t = bin(new THREE.CanvasTexture(c)); t.wrapS = THREE.RepeatWrapping; t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; u.uLace.value = t; }

  // ---- cloth you can draw
  const cellG = (nu, nv, div, R0) => { const g = bin(new THREE.BufferGeometry()), a = (nu - 1) * div + 1, b = (nv - 1) * div + 1, P = new Float32Array(a * b * 3), Gd = new Float32Array(a * b * 2), Rr = new Float32Array(a * b * 2), ix = new Uint32Array((a - 1) * (b - 1) * 6); let k = 0; for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const x = i / div, y = j / div, i0 = min(nu - 2, floor(x)), j0 = min(nv - 2, floor(y)), fx = x - i0, fy = y - j0, o = j * a + i, c = (j0 * nu + i0) * 2; Gd[o * 2] = x; Gd[o * 2 + 1] = y; for (let e = 0; e < 2; e++) Rr[o * 2 + e] = mix(mix(R0[c + e], R0[c + 2 + e], fx), mix(R0[c + nu * 2 + e], R0[c + nu * 2 + 2 + e], fx), fy); if (i < a - 1 && j < b - 1) { ix[k++] = o; ix[k++] = o + 1; ix[k++] = o + a; ix[k++] = o + 1; ix[k++] = o + a + 1; ix[k++] = o + a; } } g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aG', new THREE.BufferAttribute(Gd, 2)); g.setAttribute('aR', new THREE.BufferAttribute(Rr, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1)); return g; };
  // the points go up as a picture, with a spare row all round so the skin runs right to the edge
  const picture = (nu, nv) => { const d = new Float32Array((nu + 2) * (nv + 2) * 4), t = bin(new THREE.DataTexture(d, nu + 2, nv + 2, THREE.RGBAFormat, THREE.FloatType)); t.minFilter = t.magFilter = THREE.NearestFilter; const W = nu + 2, at = (i, j) => ((j + 1) * W + i + 1) * 4, ext = (k, a, b) => { for (let c = 0; c < 3; c++) d[k + c] = 2 * d[a + c] - d[b + c]; };
    return { t, put(p) { for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = at(i, j), b = (j * nu + i) * 3; d[a] = p[b]; d[a + 1] = p[b + 1]; d[a + 2] = p[b + 2]; } for (let j = 0; j < nv; j++) { ext(at(-1, j), at(0, j), at(1, j)); ext(at(nu, j), at(nu - 1, j), at(nu - 2, j)); } for (let i = -1; i <= nu; i++) { ext(at(i, -1), at(i, 0), at(i, 1)); ext(at(i, nv), at(i, nv - 1), at(i, nv - 2)); } t.needsUpdate = true; } }; };

  // ---- the worlds, top to bottom
  const DEFS = [
    { key: 'sea', bed: dogBed, sun: [-.86, .30, .30], sunC: [0xffdd98, 3.3], sky: [0x6f9c95, .80], ground: [0x35564f, .55], zen: 0x16505a, hor: 0xe9e0a6, cloth: SEA, hung: EVENING, o: { g: 7, bend: .06, crush: .12, shear: .15 } },
    { key: 'parlour', bed: none, sun: [.55, .42, .72], sunC: [0xffc274, 3.6], sky: [0x8f8a72, .36], ground: [0x7a4630, .34], zen: 0x6d7a5e, hor: 0x8a7a5c, cook: [HOUND.x + .1, .1, HOUND.z + .1], cloth: CARPET, hung: WALL, o: { g: 8, bend: .3, crush: .3, shear: .3 } },
  ];
  const fg = floorGrid(NU, NV, none), sg = skyGrid(NU, NS, ZF, 0), fG = cellG(NU, NV, DIV, fg.R), sG = cellG(NU, NS, DIV, sg.R), fGs = cellG(NU, NV, 1, fg.R), sGs = cellG(NU, NS, 1, sg.R), uN2 = (a, b) => num(new THREE.Vector2(a, b));
  const LAY = DEFS.map((d, k) => { const lift = .05 - .012 * k, a = floorGrid(NU, NV, d.bed, lift), b = skyGrid(NU, NS, ZF - .2 * k, lift); return { d, k, lift, floor: new Sheet(NU, NV, a.P, d.o), hung: new Sheet(NU, NS, b.P, { g: 5, bend: .04, crush: .08, shear: .12, drag: 2.5, air: .3, slip: 1, cushion: 9 }),
    m: [0, 1].map(un => mat(SHEET_V, SHEET_F(d.cloth), { uP: num(null), uN: uN2(NU, NV) }, { UNDER: un ? 'true' : 'false' }, { transparent: true })), h: [0, 1].map(un => mat(SHEET_V, HUNG_F(d.hung), { uP: num(null), uN: uN2(NU, NS) }, { UNDER: un ? 'true' : 'false' })) }; });
  const pics = [picture(NU, NV), picture(NU, NV)], hpics = [picture(NU, NS), picture(NU, NS)];
  const top = mesh(fG, LAY[0].m[0], scene, 9), next = mesh(fG, LAY[1].m[1], scene, 3), hang = mesh(sG, LAY[0].h[0], scene, 2), behind = mesh(sG, LAY[1].h[1], scene, 1);
  const dF = mat(SHEET_V, DEPTH_F, { uP: num(pics[0].t), uN: uN2(NU, NV) }), dS = mat(SHEET_V, DEPTH_F, { uP: num(hpics[0].t), uN: uN2(NU, NS) }), castF = mesh(fGs, dF, casts), castS = mesh(sGs, dS, casts);
  const sandG = bin(new THREE.PlaneGeometry(40, 10)); sandG.rotateX(-PI / 2); sandG.translate(0, 0, ZH - 1.4 + 5); mesh(sandG, mat(SAND_V, SAND_F), scene, 0);

  // ---- things
  const things = [], geoOf = {}, solid = g => { if (geoOf[g]) return geoOf[g]; const q = G[g], b = bin(new THREE.BufferGeometry()); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['ao', 1], ['bone', 1]]) if (q[k] || k === 'bone') b.setAttribute(k, new THREE.BufferAttribute(q[k] || new Float32Array(q.ao.length), n)); b.setIndex(new THREE.BufferAttribute(q.index, 1)); return geoOf[g] = b; };
  const put = (g, layer, o = {}) => { const w = { uM: num(new THREE.Matrix4()), uW: num(0), uGl: num(o.gl || 0), uGp: num(o.gp || 40), uA: num(0), uB: num(0), uFd: num(0) }, t = { layer, o, u: w, M: w.uM.value, on: true, cast: o.cast !== 0 }; t.m = mesh(solid(g), mat(OBJ_V(o.move), OBJ_F(o), w), scene, 4); t.c = mesh(solid(g), mat(OBJ_V(o.move), DEPTH_F, w), casts); things.push(t); return t; };
  const Mx = new THREE.Matrix4(), Qx = new THREE.Quaternion(), Sx = V(), Ex = new THREE.Euler(), set = (t, x, y, z, s = 1, ry = 0, rx = 0, rz = 0) => { t.M.compose(Sx.set(x, y, z), Qx.setFromEuler(Ex.set(rx, ry, rz, 'YXZ')), V(s, s, s)); };
  const dogB = put('dog_body', 1, { move: BREATH }), dogH = put('dog_head', 1, { move: NOD }), shoeL = put('shoe', -1, { gl: .35, gp: 50 }), shoeR = put('shoe', -1, { gl: .35, gp: 50 }), boat_ = put('boat', 0, { gl: .1 }), her = put('walker', -2, { move: STRIDE }), cloud_ = put('cloud', 0, { cast: 0 }), but = put('button', 0, { gl: .5, cast: 0 });

  // ---- stitches. The horizon's only sewn on
  const stitch = Array.from({ length: NU }, () => ({ on: true, t: 0, vx: 0, vy: 0, r: 0 })), stA = new Float32Array(NU * 4), stG = bin(new THREE.InstancedBufferGeometry()); { const q = new THREE.PlaneGeometry(1, 1); stG.index = q.index; stG.setAttribute('position', q.attributes.position); stG.setAttribute('aS', new THREE.InstancedBufferAttribute(stA, 4)); stG.instanceCount = NU; }
  mesh(stG, mat(`${LIB}in vec4 aS;uniform mat4 uVP;out vec2 q;void main(){q=position.xy*2.;float c=cos(aS.w),s=sin(aS.w);vec2 p=mat2(c,s,-s,c)*(position.xy*vec2(.05,.30));gl_Position=uVP*vec4(aS.xyz+vec3(p,0.),1.);}`, `${LIB}layout(location=0) out vec4 o_;in vec2 q;void main(){float a=smoothstep(1.,.7,abs(q.x))*smoothstep(1.,.85,abs(q.y));o_=vec4(C(0xf6ecd0)*(.8+.2*q.x),a*.85);}`, {}, {}, { transparent: true, depthWrite: false }), scene, 10);

  // ---- how far up the cloth is, for the dark underneath it
  const OW = 48, OH = 48, over = new Float32Array(OW * OH), over2 = new Float32Array(OW * OH), overH = new Uint16Array(OW * OH), overT = bin(new THREE.DataTexture(overH, OW, OH, THREE.RedFormat, THREE.HalfFloatType)); overT.minFilter = overT.magFilter = THREE.LinearFilter; u.uOver.value = overT;
  function canopy(S) { over.fill(9); const { p, n } = S; for (let i = 0; i < n; i++) { const x = (p[i * 3] + 9) / 18 * OW - .5, z = (p[i * 3 + 2] + 17) / 17 * OH - .5, y = p[i * 3 + 1], a = floor(x), b = floor(z); for (let e = 0; e < 2; e++) for (let f = 0; f < 2; f++) { const X = a + e, Z = b + f; if (X < 0 || Z < 0 || X >= OW || Z >= OH) continue; const o = Z * OW + X; if (y < over[o]) over[o] = y; } }
    for (let t = 0; t < 2; t++) { for (let z = 0; z < OH; z++) for (let x = 0; x < OW; x++) { const o = z * OW + x; over2[o] = (over[o] * 2 + over[x ? o - 1 : o] + over[x < OW - 1 ? o + 1 : o]) / 4; } for (let z = 0; z < OH; z++) for (let x = 0; x < OW; x++) { const o = z * OW + x; over[o] = (over2[o] * 2 + over2[z ? o - OW : o] + over2[z < OH - 1 ? o + OW : o]) / 4; } } for (let i = 0; i < over.length; i++) overH[i] = THREE.DataUtils.toHalfFloat(over[i]); overT.needsUpdate = true; }

  // ---- what's going on
  let k = 0, T = 0, at = 0, held = null, away = 0, dir = 1, let_go = false, L0 = LAY[0], L1 = LAY[1], popped = 0, highest = 0, hungOn = 0, narrow = false; const want = [0, 0, 0], ray = V(), org = V(), H = new Float32Array(3), Hv = new Float32Array(3), Hs = new Float32Array(3), lump = { x: 1.6, z: -2.4, a: 0, tx: 1.6, tz: -2.4, on: 0, w: 0 };
  const sail = { u: 0, v: 0, du: 0, dv: 0, yaw: .5, s: 1, loose: 0, p: V(), vel: V(), q: new THREE.Quaternion() }, walk = { d: 170, x: -9, ph: 0, y: 0 };
  function lights() { for (const [i, L] of [[0, L0], [1, L1]]) { const d = L.d; u.uLd.value[i].set(...d.sun).normalize(); u.uLc.value[i].copy(rgb(d.sunC[0])).multiplyScalar(d.sunC[1]); u.uAs.value[i].copy(rgb(d.sky[0])).multiplyScalar(d.sky[1]); u.uAg.value[i].copy(rgb(d.ground[0])).multiplyScalar(d.ground[1]); u.uZen.value[i].copy(rgb(d.zen)); u.uHor.value[i].copy(rgb(d.hor)); const c = u.uCk.value[i]; if (d.cook) { const l = u.uLd.value[i], X = V(0, 1, 0).cross(l).normalize(), Y = l.clone().cross(X), P = V(...d.cook); c.set(P.dot(X), P.dot(Y), 0, 1); } else c.w = 0; sunCam(i); } }
  function begin() { // set out layer k, with k+1 ready underneath
    L0 = LAY[k]; L1 = LAY[min(k + 1, LAY.length - 1)]; top.material = L0.m[0]; next.material = L1.m[1]; hang.material = L0.h[0]; behind.material = L1.h[1]; for (const [m, t] of [[top, pics[0]], [next, pics[1]], [hang, hpics[0]], [behind, hpics[1]]]) m.material.uniforms.uP.value = t.t;
    for (const L of [L0, L1]) { L.floor.reset(); L.hung.reset(); } const F = L0.floor, S = L0.hung; for (let i = 0; i < NU; i++) { F.w[(NV - 1) * NU + i] = 0; S.w[i] = 0; S.w[(NS - 1) * NU + i] = 0; Object.assign(stitch[i], { on: true, t: 0 }); } S.H.fill(-9); bed(F, L0); pics[0].put(F.p); pics[1].put(L1.floor.p); hpics[0].put(S.p); hpics[1].put(L1.hung.p); lights(); canopy(F); F.goal = null; away = 0; popped = 0; at = 0; highest = 0; hungOn = 0; u.uMix.value = 0; }
  // what's under it, and somebody walking about down there
  function bed(F, L) { const { p, n, H } = F, f = L.d.bed, l = L.lift; for (let i = 0; i < n; i++) { const x = p[i * 3], z = p[i * 3 + 2], a = x - lump.x, b = z - lump.z, r = a * a + b * b; H[i] = f(x, z) + l + (r < 1.6 && lump.a > .001 ? lump.a * exp(-r * 4.2) : 0); } }
  const toRay = (x, y) => { org.copy(cam.position); ray.set(x, y, .5).unproject(cam).sub(org).normalize(); return ray; }, onFloor = (x, y) => { const r = toRay(x, y); if (r.y > -.02) return null; const t = -org.y / r.y; return [org.x + r.x * t, org.z + r.z * t]; };
  function take(px, py) { const v = V(); if (py > 2 * .56 - 1 + .06) { // up in the sky
      const S = L0.hung; let b = -1, bd = 1e9; for (let i = 0; i < S.n; i++) { if (!S.w[i]) continue; v.set(S.p[i * 3], S.p[i * 3 + 1], S.p[i * 3 + 2]).project(cam); const d = hypot((v.x - px) * cam.aspect, v.y - py); if (d < bd) { bd = d; b = i; } } if (b < 0) return; S.hold(b, 1.5, .35); held = { S, b, sky: 1, from: [...S.hand], t: 0 }; hungOn = 1; }
    else { const F = L0.floor; let b = -1, bd = 1e9; for (let i = 4; i < NU - 4; i++) { v.set(F.p[i * 3], F.p[i * 3 + 1], F.p[i * 3 + 2]).project(cam); const d = abs(v.x - px); if (d < bd) { bd = d; b = i; } } F.hold(b, .95, .27); held = { S: F, b, from: [...F.hand], t: 0 }; }
    H.set(held.S.hand); Hv.fill(0); }
  // your hand's on a sheet of glass that leans away from you a bit, so lifting goes up and back
  const PN = V(0, .10, .995).normalize();
  function reach(px, py) { const r = toRay(px, py), f = held.from; if (held.sky) { const z = ZF + min(1, held.t * 2.5) * 2.0, t = (z - org.z) / r.z; want[0] = org.x + r.x * t; want[1] = org.y + r.y * t; want[2] = z; return; }
    const t = ((f[0] - org.x) * PN.x + (f[1] - org.y) * PN.y + (f[2] - org.z) * PN.z) / r.dot(PN); want[0] = org.x + r.x * t; want[1] = org.y + r.y * t; want[2] = org.z + r.z * t; const up = want[1]; want[2] += .55 * ss(0, 1.1, up) - .5 * ss(1.6, 3.2, up); if (up < .12) { const s = -org.y / r.y; if (r.y < 0) want[2] = clamp(org.z + r.z * s, f[2] - .3, f[2] + 1.3); want[1] = max(.10, up); } }
  function pop(i, kick = 1) { const s = stitch[i]; if (!s.on) return; s.on = false; s.t = 0; s.vx = (rnd() - .5) * 2; s.vy = 1.5 + rnd() * 1.5; s.r = (rnd() - .5) * 14; popped++; const F = L0.floor, S = L0.hung, a = (NV - 1) * NU + i; F.w[a] = 1; S.w[i] = 1; S.v[i * 3 + 1] = 1.6 * kick; S.v[i * 3 + 2] = 1.2 * kick; F.v[a * 3 + 1] = .7 * kick; F.v[a * 3 + 2] = 1.0 * kick; F.awake = 9; hungOn = 1; }
  // it's all come loose. Off it goes, and the sky after it
  function leave() { away = 1e-4; L0.floor.free = 1; L0.hung.free = 1; dir = (H[0] - held.from[0]) * 1.2 + (held.from[0]) * .3 >= 0 ? 1 : -1; Hs.set(Hv); let_go = true; for (let i = 0; i < NU; i++) if (stitch[i].on) pop(i, .3); }

  return { own: true, show: 110, LAY, u,
    enter() { k = 0; T = 0; held = null; let_go = false; begin(); const b = afar(5.2, 34), g = gridOf(b.x, b.z, NU, NV); Object.assign(sail, { u: g[0], v: g[1], du: 0, dv: 0, yaw: .42, s: b.s, loose: 0 }); Object.assign(walk, { d: 170, x: -13, ph: 0 }); lump.a = 0; look(0, null); },
    step(dt, hero, t, s) { T += dt; at += dt; u.uT.value = T; const F = L0.floor, S = L0.hung; narrow = cam.aspect < 1;
      if (!s.held) let_go = false; if (away) pull(dt); else { if (s.held && !held && !let_go) take(s.px, s.py); else if (!s.held && held) drop(); }
      if (held && !away) { held.t += dt; reach(s.px, s.py); const w = held.sky ? 5 : 7.5; for (let c = 0; c < 3; c++) { Hv[c] += ((want[c] - H[c]) * w * w - 2 * w * Hv[c]) * dt; H[c] += Hv[c] * dt; } strain(dt); }
      // somebody under there, following your finger about
      { const w = !held && !away && !s.held ? onFloor(s.px, s.py) : null; if (w && w[1] < ZH && w[1] > ZF + 2) { lump.tx = w[0]; lump.tz = w[1] - .15; lump.on = min(1, lump.on + dt * 2); } else lump.on = max(0, lump.on - dt * 3); const dx = lump.tx - lump.x, dz = lump.tz - lump.z, d = hypot(dx, dz), v = min(d * 3, 5); if (d > .001) { lump.x += dx / d * v * dt; lump.z += dz / d * v * dt; } lump.w += v * dt * 3.2; lump.a = .20 * lump.on * (.72 + .28 * abs(sin(lump.w))) * (1 + .4 * ss(5, 12, EYE.z - lump.z)); }
      bed(F, L0); if (!held && !away) settle(dt, F); if (away || F.awake > 0 || held || lump.a > .001 || F.home > 0) { F.step(dt, held && !held.sky ? H : null); pics[0].put(F.p); canopy(F); }
      if (hungOn) { S.step(dt, held && held.sky ? H : null); if (away) sew(); hpics[0].put(S.p); if (!away && !held && popped === 0) { S.home = 1.5; } else S.home = 0; }
      look(dt, s); },
    view(c, dt, t, snap) { const a = c.aspect, s = C.steer || { x: 0, y: 0, auto: 1 }, q = C.calm ? .4 : 1; c.position.set(EYE.x + q * (.16 * clamp(s.x || 0, -1, 1) * (1 - s.auto) + .12 * sin(T * .13)), EYE.y - q * .06 * clamp(s.y || 0, -1, 1) * (1 - s.auto), EYE.z); c.up.set(0, 1, 0); c.fov = a >= 1 ? 38 / max(1, a / 1.9) : mix(56, 38, clamp((a - .45) / .55)); c.lookAt(c.position.x * .6, EYE.y - 23 * Math.tan(9.8 * PI / 180), ZF); },
    shadow() { const s = I.u.uRes.value; if (show.width !== s.x || show.height !== s.y) show.setSize(s.x, s.y); draw_(); return null; } };

  function drop() { const S = held.S; if (!held.sky) { crease.push({ x: S.p0[held.b * 3], z: S.p0[held.b * 3 + 2], a: min(1, highest / 2), s: rnd() * 9 }); if (crease.length > 3) crease.shift(); skew += (rnd() - .5) * .05; slide += (H[0] - held.from[0]) * .06; aim(S); } S.drop(); held = null; highest = 0; }
  // pull hard enough and the horizon starts to give
  function strain(dt) { const e = hypot(H[0] - held.from[0], (H[1] - held.from[1]) * (held.sky ? .8 : 1), H[2] - held.from[2]) * (held.sky ? .8 : 1); highest = max(highest, e); const lim = 2.35; held.pop = (held.pop || 0) + max(0, e - lim) * dt * 26; const c = held.sky ? held.b % NU : held.b; while (held.pop > 1 && popped < NU) { held.pop -= 1; let b = -1, bd = 1e9; for (let i = 0; i < NU; i++) if (stitch[i].on && abs(i - c) + rnd() * 3 < bd) { bd = abs(i - c); b = i; } if (b < 0) break; pop(b); } if (popped > NU * .55) leave(); }
  function pull(dt) { away += dt; const v = 2 + 17 * ss(0, 1.5, away) + 9 * ss(1.4, 2.6, away); H[0] += dir * v * dt * ss(-.2, .7, away); H[1] += (2.7 - H[1]) * dt * 1.4; H[2] += ((held.sky ? -8 : -3.2) - H[2]) * dt * .9; u.uMix.value = ss(.3, 2.3, away); const S = L0.hung; for (let i = 0; i < NU; i++) { const o = (NS - 1) * NU + i, j = dir > 0 ? NU - 1 - i : i; if (!S.w[o] && away > .5 + j / NU * .7) S.w[o] = 1; }
    if (away > 4.4) advance(); }
  function sew() { const F = L0.floor, S = L0.hung, o = (NV - 1) * NU; for (let i = 3; i < NU; i += 7) { const a = (o + i) * 3, b = i * 3; for (let c = 0; c < 3; c++) { const m = (F.p[a + c] + S.p[b + c]) / 2, w = (F.v[a + c] + S.v[b + c]) / 2; F.p[a + c] = S.p[b + c] = m; F.v[a + c] = S.v[b + c] = w; } } }
  function advance() { if (held) { held.S.drop(); held = null; } k = k + 1 < LAY.length - 1 ? k + 1 : k; begin(); }
  // it goes back, but it isn't quite straight now
  const crease = []; let skew = 0, slide = 0, goal = null;
  function aim(F) { goal ||= new Float32Array(F.n * 3); const { p0, n } = F; for (let i = 0; i < n; i++) { const x = p0[i * 3], z = p0[i * 3 + 2], e = 1 - ss(0, 9, ZH - z), c = cos(skew * e), s = sin(skew * e); let X = x * c + (z - ZH) * s + slide * e, Z = z + x * s * e, y = p0[i * 3 + 1]; for (const q of crease) { const a = x - q.x, b = z - q.z, r = hypot(a, b), h = atan2(b, a); y += .075 * q.a * exp(-r / 1.7) * ss(.1, .5, r) * pow(max(0, sin(h * 7 + q.s + r * .4)), 2); } goal[i * 3] = X; goal[i * 3 + 1] = y; goal[i * 3 + 2] = Z; } F.goal = goal; }
  function settle(dt, F) { if (F.awake <= -99) return; let m = 0; for (let i = 0; i < F.n; i += 3) m = max(m, F.p[i * 3 + 1] - F.H[i]); F.home += ((m < .45 ? 3.2 : 0) - F.home) * min(1, dt * 2.5); }

  function sunCam(i) { const l = u.uLd.value[i], z = l.clone(), x = V(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x), lo = V(1e9, 1e9, 1e9), hi = V(-1e9, -1e9, -1e9); for (const X of [-8.5, 8.5]) for (const Y of [0, 4.2]) for (const Z of [-16.4, 1.8]) { const p = V(X, Y, Z), q = V(p.dot(x), p.dot(y), p.dot(z)); lo.min(q); hi.max(q); } const o = new THREE.OrthographicCamera(lo.x, hi.x, hi.y, lo.y, -hi.z - 6, -lo.z + 3); u.uSm.value[i].copy(o.projectionMatrix).multiply(new THREE.Matrix4().makeBasis(x, y, z).transpose()); }
  // where a point on the cloth is, and which way up
  const Pp = V(), Pn = V(), Pu = V(), Pv = V(); function on(S, a, b) { const { nu, nv, p, nn } = S; a = clamp(a, 0, nu - 1.001); b = clamp(b, 0, nv - 1.001); const i = floor(a), j = floor(b), f = a - i, g = b - j, o = (j * nu + i) * 3, x = o + 3, y = o + nu * 3, z = y + 3; for (const [V_, q] of [[Pp, p], [Pn, nn]]) V_.set(mix(mix(q[o], q[x], f), mix(q[y], q[z], f), g), mix(mix(q[o + 1], q[x + 1], f), mix(q[y + 1], q[z + 1], f), g), mix(mix(q[o + 2], q[x + 2], f), mix(q[y + 2], q[z + 2], f), g)); Pu.set(p[x] - p[o], p[x + 1] - p[o + 1], p[x + 2] - p[o + 2]); Pv.set(p[y] - p[o], p[y + 1] - p[o + 1], p[y + 2] - p[o + 2]); Pn.normalize(); return Pp; }
  const Ax = V(), Ay = V(), Az = V(), Mb = new THREE.Matrix4();
  function boating(dt) { const S = L0.floor; if (k === 0 && !sail.loose) { on(S, sail.u, sail.v); const lu = Pu.length() || 1, lv = Pv.length() || 1; let gx = -Pn.x * Pn.y, gz = -Pn.z * Pn.y, gy = 1 - Pn.y * Pn.y; const steep = hypot(gx, gy, gz); if (steep > .10 || abs(sail.du) + abs(sail.dv) > .02) { const g = 5 * max(0, steep - .06); sail.du += ((Pu.x * gx - Pu.y * gy + Pu.z * gz) / (lu * lu)) * g / max(.05, steep) * dt; sail.dv += ((Pv.x * gx - Pv.y * gy + Pv.z * gz) / (lv * lv)) * g / max(.05, steep) * dt; } const d = exp(-dt * 1.1); sail.du *= d; sail.dv *= d; sail.u = clamp(sail.u + sail.du * dt, 1, NU - 2); sail.v += sail.dv * dt; if (sail.v < .4) { sail.v = .4; sail.dv = 0; }
      on(S, sail.u, sail.v); Ay.copy(Pn); const c = cos(sail.yaw), sn = sin(sail.yaw); Ax.copy(Pu).normalize().multiplyScalar(c).addScaledVector(Pv.normalize(), -sn); Ax.addScaledVector(Ay, -Ax.dot(Ay)).normalize(); Az.crossVectors(Ax, Ay); Mb.makeBasis(Ax, Ay, Az); Qx.setFromRotationMatrix(Mb); sail.q.slerp(Qx, dt ? 1 - exp(-dt * 7) : 1); sail.p.copy(Pp).addScaledVector(Ay, -.10 * sail.s + .02 * sin(T * 1.1)); }
    boat_.M.compose(sail.p, sail.q, Sx.set(sail.s, sail.s, sail.s)); boat_.on = k === 0 || sail.loose; }
  function strolling(dt) { const lim = [92, 48, 28, 17, 12][k] ?? 12; const v = walk.d > lim ? 1.55 : 0; walk.d = max(lim, walk.d - v * dt); walk.go = (walk.go ?? 1) + ((v ? 1 : 0) - (walk.go ?? 1)) * min(1, dt * 3); walk.ph += dt * 5.4 * walk.go; const a = afar(walk.x * mix(.25, 1, clamp(walk.d / 170)), walk.d), g = gridOf(a.x, a.z, NU, NV); on(L0.floor, g[0], g[1]); const y = away ? L1.lift : Pp.y; walk.y += (y - walk.y) * (dt ? 1 - exp(-dt * 9) : 1); set(her, a.x, walk.y - .02 * a.s, a.z, a.s, Math.atan2(cam.position.x - a.x, cam.position.z - a.z)); her.u.uA.value = walk.ph; walk.at = a; }
  function look(dt, s) { boating(dt); strolling(dt); const sx = narrow ? -1.35 : -2.55; set(shoeL, sx, 0, .10, 1.45, .34 + PI); set(shoeR, sx + .20, 0, .04, 1.45, .16 + PI); shoeL.M.scale(V(-1, 1, 1));
    set(dogB, HOUND.x, L1.lift, HOUND.z, HOUND.s); dogH.M.copy(dogB.M); set(cloud_, narrow ? -2.4 : -6.6, 4.25, ZF + .75, 1.55); set(but, (narrow ? -2.4 : -6.6) + .08, 4.25 + .62, ZF + 1.06, 1.9, 0, 0, .2);
    { const F = u.uFeet.value; for (let i = 0; i < 6; i++) F[i].set(sx + .42 + i * .055 + (i & 1 ? .09 : -.05), -.02 - i * .21, -.18, i & 1 ? 1 : -1); }
    for (const t of things) { const w = t.layer === -1 ? u.uMix.value : t.layer === -2 ? u.uMix.value : t.layer - k; t.u.uW.value = clamp(w); t.w = w; t.m.visible = t.on && (t.layer < 0 || w === 0 || w === 1); if (t.layer >= 0 && w < 0) t.m.visible = t.on && !!t.stay; }
    if (away && k === 0) { cloud_.m.visible = but.m.visible = away < .5; } { const Q = u.uSpot.value; for (const q of Q) q.w = 0; Q[0].set(HOUND.x, HOUND.z + .1, 1.35, k === 0 ? -.75 : k === 1 ? .75 : 0); if (boat_.on) Q[1].set(sail.p.x, sail.p.z, sail.s * 2.1, k === 0 ? .55 : -.55); if (walk.at) Q[2].set(walk.at.x, walk.at.z, walk.at.s * .3, .6); Q[3].set(sx + .1, -.06, .34, .7); Q[4].set(sx + .1, -.06, .34, -.7); }
    const y = L0.lift; for (let i = 0; i < NU; i++) { const q = stitch[i], b = i * 3; if (q.on) { stA[i * 4] = L0.hung.p0[b]; stA[i * 4 + 1] = y + .02; stA[i * 4 + 2] = ZF + .06; stA[i * 4 + 3] = .22 + .2 * (hash(i) - .5); } else { q.t += dt; q.vy -= 7 * dt; stA[i * 4] += q.vx * dt; stA[i * 4 + 1] += q.vy * dt; stA[i * 4 + 2] += dt; stA[i * 4 + 3] += q.r * dt; if (q.t > 1.6) stA[i * 4 + 1] = -9; } } stG.attributes.aS.needsUpdate = true; }

  function draw_() { const was = gl.getRenderTarget(), VPm = Mb.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).clone(), lifted = away || held || L0.floor.awake > 0 || popped > 0; next.visible = behind.visible = true; behind.visible = hungOn > 0; castS.visible = false;
    u.uS0.value = u.uS1.value = null; gl.setClearColor(0, 1); for (const i of [0, 1]) { u.uVP.value.copy(u.uSm.value[i]); for (const t of things) t.c.visible = t.m.visible && t.cast && (t.layer < 0 || t.w === i); castS.visible = i === 1 && away > 0; gl.setRenderTarget(SH[i]); gl.clear(); gl.render(casts, cam); } u.uS0.value = SH[0].depthTexture; u.uS1.value = SH[1].depthTexture; lifted;
    u.uVP.value.copy(VPm); u.uEye.value.copy(cam.position); gl.setRenderTarget(show); gl.clear(); gl.render(scene, cam); gl.setRenderTarget(was); }
}
