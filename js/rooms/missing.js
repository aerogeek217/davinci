// A kitchen with somebody's place still kept in it.
import * as THREE from '../lib/three.module.js';
import { NOISE, U } from '../ink.js';
import { Build, V, rnd, curve } from '../build.js';
import { at, mat } from '../kit.js';
import { line, chords, sing } from '../score.js';
const PI = Math.PI, TAU = PI * 2, E = (x, y, z) => new THREE.Euler(x, y, z), v4 = (...a) => new THREE.Vector4(...a);
const { sin, cos, exp, sqrt, abs, min, max, atan2, hypot } = Math;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;

// ---- the shape. Nobody says what it's the shape of. x, y, z, how round
const GAP = [[-2.6, 13.6, .7, 1.8], [-.6, 13.4, .5, 2.3], [2.0, 11.8, 0, 3.0], [1.4, 9.0, -.1, 2.9], [-1.8, 8.4, .1, 2.4], [-3.9, 6.8, .3, 1.6], [-.6, 6.0, 0, 2.7], [1.2, 3.8, 0, 2.8], [.4, 2.0, .1, 2.0], [3.4, 1.4, .1, 1.3]];
const NB = GAP.length;
// the same outline, for everything that has to leave room for it. at: a vec2 in units, feet at 0. gives gs, how far outside
const OUTLINE = at_ => `float gs;{const vec3 GB[${NB}]=vec3[${NB}](${GAP.map(b => `vec3(${b[0].toFixed(3)},${b[1].toFixed(3)},${b[3].toFixed(3)})`)});vec2 gp=${at_};float sm=0.;for(int i=0;i<${NB};i++)sm+=exp(-clamp((length(gp-GB[i].xy)-GB[i].z)/.8,-40.,40.));gs=-.8*log(sm);}`;

// who it was, near enough, the way a lamp would have it. across, up, how round, to across, up, how round
const HAND = [4.55, 9.0], WHO = [[0, 13.8, 1.1, 0, 14.3, 1.15], [0, 12.2, .55, 0, 13.0, .5], [-1.6, 11.5, .7, 1.6, 11.5, .7], [0, 11, 1.55, 0, 7.8, 1.35], [0, 7.8, 1.45, -.1, 5.0, 2.0], [-.9, 5.0, .75, -1.0, .7, .5], [.85, 5.0, .75, 1.0, .7, .5], [-1.0, .35, .42, -1.8, .3, .34], [1.0, .35, .42, 1.9, .3, .34], [1.9, 11.4, .58, 3.1, 9.9, .47], [3.1, 9.9, .47, HAND[0], HAND[1], .40], [HAND[0], HAND[1], .44, HAND[0] + .6, HAND[1] - .35, .30], [-1.9, 11.4, .58, -2.75, 9.2, .46], [-2.75, 9.2, .46, -1.7, 7.4, .42]];
const SOMEBODY = at_ => `float gs;{const vec4 WA[${WHO.length}]=vec4[${WHO.length}](${WHO.map(b => `vec4(${b[0].toFixed(3)},${b[1].toFixed(3)},${(b[3] - b[0]).toFixed(3)},${(b[4] - b[1]).toFixed(3)})`)});const vec2 WR[${WHO.length}]=vec2[${WHO.length}](${WHO.map(b => `vec2(${b[2].toFixed(3)},${(b[5] - b[2]).toFixed(3)})`)});vec2 gp=${at_};float sm=0.;for(int i=0;i<${WHO.length};i++){vec2 q_=gp-WA[i].xy;float h_=clamp(dot(q_,WA[i].zw)/dot(WA[i].zw,WA[i].zw),0.,1.);sm+=exp(-clamp((length(q_-WA[i].zw*h_)-WR[i].x-WR[i].y*h_)/.16,-40.,40.));}gs=-.16*log(sm);}`;

// ---- the room, which won't stay put. One surface: floor, then up the walls.
// uRoomT: how far the walls have gone, how high, how much of it is country now, wet
const HX = 17, HZ = 14, HT = 19.5;
const WORLD = `
float hil(float a){float v=exp(-pow((a+1.45)*1.9,2.));return (.52+.24*sin(a*2.+.6)+.15*sin(a*5.+2.)+.08*sin(a*11.+.4)+.03*sin(a*23.))*(1.-.62*v);}
float dip(vec2 p){float r=length(p);return uRoomT.z*(-74.*smoothstep(44.,460.,r)+smoothstep(80.,420.,r)*(10.*sin(p.x*.0113+1.)*sin(p.y*.0131+2.)+5.*sin(p.x*.027+p.y*.019)));}
vec3 Wd(vec2 q,float f,float h){float m=uRoomT.z;vec2 d=normalize(q+1e-6);float R=mix(length(q),17.,m);vec2 b=d*R*f*uRoomT.x;float y=dip(b),a=atan(q.y,q.x);
  return vec3(b*(1.+.72*h*m),y+mix(h*${HT}*uRoomT.y,pow(h,1.3)*hil(a)*3.*uRoomT.x,m)).xzy;}
// any spot on the kitchen floor
vec3 Wp(vec2 p){float t=max(max(abs(p.x)/17.,abs(p.y)/14.),1e-4);return Wd(p/t,t,0.);}
`;
const hil = a => { const v = exp(-Math.pow((a + 1.45) * 1.9, 2)); return (.52 + .24 * sin(a * 2 + .6) + .15 * sin(a * 5 + 2) + .08 * sin(a * 11 + .4) + .03 * sin(a * 23)) * (1 - .62 * v); };
const ss = (a, b, x) => smooth(a, b, x);
const dip = (T, x, z) => { const r = hypot(x, z); return T.z * (-74 * ss(44, 460, r) + ss(80, 420, r) * (10 * sin(x * .0113 + 1) * sin(z * .0131 + 2) + 5 * sin(x * .027 + z * .019))); };
const Wd = (T, qx, qz, f, h, o) => { const m = T.z, l = hypot(qx, qz) + 1e-6, R = mix(l, 17, m) * f * T.x / l, x = qx * R, z = qz * R, k = 1 + .72 * h * m; return o.set(x * k, dip(T, x, z) + mix(h * HT * T.y, Math.pow(h, 1.3) * hil(atan2(qz, qx)) * 3 * T.x, m), z * k); };
const Wp = (T, x, z, o) => { const t = max(abs(x) / 17, abs(z) / 14, 1e-4); return Wd(T, x / t, z / t, t, 0, o); };
// things near it lean out of the way
const LEAN = `
vec3 lean(vec3 p){vec2 c=p.xz-vec2(.1,0.);float r=length(c);return vec3(p.xz+c/max(r,.01)*1.5*exp(-max(0.,r-4.5)*.42)*smoothstep(17.,12.,p.y),p.y).xzy;}
`;

// ---- the lens. Real sums: every lump of the gap pulls on the light, and the light goes where it's told.
const LU = { gA: { value: null }, gB: { value: null }, gC: { value: null }, hA: { value: null }, hB: { value: null }, hC: { value: null }, uG: { value: Array.from({ length: NB }, () => v4()) }, uL: { value: v4(37, 1, 0, 0) }, uM: { value: v4(1, 60, .3, 0) }, uAsp: { value: 1 }, uOld: { value: [0x2b1408, 0x8f4a1a, 0xdc9038, 0xf9cd74, 0xfff4cf].map(h => V((h >> 16) / 255, (h >> 8 & 255) / 255, (h & 255) / 255)) }, uNz: U.uNz };
const LENS = {
  id: 'missing', u: LU,
  // the old light gets its own five colours
  ink: s => s.replace(/uPal\[(\d)\]/g, 'pal($1)').replace('vec4 A(vec2 uv)', 'uniform vec3 uOld[5];float old_=0.;vec3 pal(int i){return mix(uPal[i],uOld[i],old_);}\nvec4 A(vec2 uv)').replace('vec2 uv0=vUv;', 'vec2 uv0=vUv;old_=step(3.5,texture(tA,vUv).w);').replace('uniform vec3 pal(5)', 'uniform vec3 uPal[5]'),
  f: /* glsl */`layout(location=0) out vec4 oA;layout(location=1) out vec4 oB;layout(location=2) out vec4 oC;in vec2 vUv;
uniform highp sampler2D gA,hA;uniform sampler2D gB,gC,hB,hC;uniform vec4 uG[${NB}],uL,uM;uniform float uAsp;
${NOISE}
vec2 S(vec2 p){return p/vec2(uAsp,1.)+.5;}
float Z(vec2 p){vec4 a=texture(gA,S(p));return a.w>.958&&a.w<.985?-1.:a.z<=0.?1e5:a.z;}
bool stays(float w){return w>.958&&w<.985;}
void main(){vec2 th=(vUv-.5)*vec2(uAsp,1.);float z0=texture(gA,vUv).z;
  // nearer than it is: nothing happens to you
  oA=texture(gA,vUv);oB=texture(gB,vUv);oC=texture(gC,vUv);if((z0>0.&&z0<uL.x-.6)||(z0<=0.&&th.y<uM.y))return;
  // how far outside the shape this is, and which way is out
  float kk=uL.y,sw=0.,lw=0.;vec2 n=vec2(0.);for(int i=0;i<${NB};i++){vec2 d=th-uG[i].xy;float l=length(d)+1e-5,e=exp(-min(60.,max(-60.,(l-uG[i].z)/kk)));sw+=e;n+=d/l*e;lw+=uG[i].z*e;}
  float sd=-kk*log(sw);n/=sw;n/=max(length(n),.35);float lo_=lw/sw,w=lo_*1.12,op=uL.w,d=sd-op;
  // inside this line the light has been the long way round, and it's late
  if(d<0.){float x=-d,W=w*.5;vec2 p=th-n*W*exp(-x/W)*uM.x;p=clamp(p/uM.w,vec2(-.5*uAsp,-.5)+.002,vec2(.5*uAsp,.5)-.002);
    vec4 A=texture(hA,S(p));oB=texture(hB,S(p));oC=texture(hC,S(p));
    // and in the middle, where you'd look, it's too bright
    float g=0.;for(int i=1;i<7;i++){if(i==5)continue;vec2 q=(th-uG[i].xy)/uG[i].z;g+=exp(-dot(q,q)*1.7);}float c=smoothstep(.35,1.05,g),c2=smoothstep(.75,1.15,g);
    oA=vec4(mix(A.xyz,vec3(.5,.5,uL.x),c2),A.w+4.);oB=vec4(mix(oB.r,.5,c),mix(oB.g,.56,c),oB.b*(1.-c),oB.a*(1.-c));oC.rgb=mix(oC.rgb,vec3(1.),c);return;}
  if(z0>0.&&(z0<uL.x+.5||stays(oA.w)))return;float ff=z0<=0.?1.:smoothstep(uL.x+.5,uL.x+10.,z0),zm=z0<=0.?uL.x+9.5:min(uL.x+9.5,z0-1.);
  float W=w*uM.z+op;vec2 al=n*W*W/(W+d)*ff;float kp=0.;vec2 best=th-al;const int N=22;
  for(int i=1;i<=N;i++){float k=float(i)/float(N);k=1.-(1.-k)*(1.-k);if(i==N)k=.9999;vec2 p=th-al*k;float zs=Z(p),zr=uL.x*pow(1.-k,-.45);if(zs<zm)continue;
    if(zs<=zr*1.0005){if(zr-zs<zs*.35+2.){float lo=kp,hi=k;for(int j=0;j<5;j++){float c=(lo+hi)*.5,zc=Z(th-al*c);if(zc>0.&&zc<=uL.x*pow(1.-c,-.45))hi=c;else lo=c;}best=th-al*hi;if(Z(best)<0.)best=p;break;}}else best=p;kp=k;}
  vec2 uv=S(best);oA=texture(gA,uv);oB=texture(gB,uv);oC=texture(gC,uv);
  // light piles up along the edge
  float gl=exp(-d/(uL.y*.42));oB.g+=.30*gl;oB.r=mix(oB.r,.5,gl);oC.rgb=mix(oC.rgb,vec3(1.,.95,.80),gl);
}`,
};
// ---- the dog. Modelled in clay (blobs melted together), then given bones.
// name: parent, joint
const BONES = [['hips', -1, -2.4, 4.5, 0], ['chest', 0, -.6, 4.6, 0], ['neck', 1, 1.7, 4.8, 0], ['head', 2, 3.0, 6.35, 0], ['earL', 3, 3.0, 7.05, .45], ['earR', 3, 3.0, 7.05, -.45], ['tail1', 0, -3.3, 4.7, 0], ['tail2', 6, -4.4, 3.95, 0], ['tail3', 7, -5.3, 3.2, 0],
  ['fuL', 1, 1.45, 3.9, .6], ['flL', 9, 1.05, 2.65, .62], ['fpL', 10, 1.25, 1.0, .62], ['fuR', 1, 1.45, 3.9, -.6], ['flR', 12, 1.05, 2.65, -.62], ['fpR', 13, 1.25, 1.0, -.62],
  ['huL', 0, -2.6, 4.2, .62], ['hlL', 15, -1.85, 2.7, .7], ['hpL', 16, -3.1, 1.6, .68], ['huR', 0, -2.6, 4.2, -.62], ['hlR', 18, -1.85, 2.7, -.7], ['hpR', 19, -3.1, 1.6, -.68]];
const NBONE = BONES.length;

function dogShape(cell) {
  const P = []; const c = (b, x0, y0, z0, r0, x1, y1, z1, r1, sq = 1) => P.push([b, x0, y0, z0, r0, x1 - x0, y1 - y0, z1 - z0, r1 - r0, 1 / max(1e-6, (x1 - x0) ** 2 + (y1 - y0) ** 2 + (z1 - z0) ** 2), sq]);
  c(0, -2.75, 4.45, 0, 1.02, -1.2, 4.45, 0, .96, 1.12); c(1, -1.0, 4.42, 0, .98, 1.2, 4.2, 0, 1.28, 1.16); c(1, 1.5, 4.1, 0, 1.05, 2.0, 3.6, 0, .55, 1.1); c(2, 1.6, 4.75, 0, 1.0, 2.95, 6.2, 0, .72, 1.08);
  c(3, 3.1, 6.62, 0, .72, 3.45, 6.62, 0, .66); c(3, 3.7, 6.42, 0, .47, 4.75, 6.12, 0, .27); c(3, 3.5, 6.2, 0, .40, 4.5, 5.92, 0, .20); c(3, 4.86, 6.24, 0, .17, 4.93, 6.22, 0, .15);
  for (const [i, s] of [[0, 1], [1, -1]]) { c(4 + i, 2.95, 7.05, .42 * s, .26, 2.78, 7.72, .66 * s, .17, .8); c(4 + i, 2.78, 7.72, .66 * s, .17, 3.15, 7.82, .86 * s, .08, .8);
    const f = 9 + i * 3, h = 15 + i * 3; c(f, 1.45, 3.9, .5 * s, .62, 1.05, 2.65, .62 * s, .36); c(f + 1, 1.05, 2.65, .62 * s, .34, 1.25, 1.0, .62 * s, .23); c(f + 1, .9, 2.4, .62 * s, .2, 1.0, 1.4, .62 * s, .08); c(f + 2, 1.25, 1.0, .62 * s, .23, 1.35, .3, .62 * s, .26); c(f + 2, 1.35, .28, .62 * s, .26, 1.75, .22, .62 * s, .22);
    c(h, -2.6, 4.2, .5 * s, .86, -1.95, 2.8, .7 * s, .52); c(h, -2.9, 3.9, .5 * s, .6, -2.9, 2.6, .6 * s, .3); c(h + 1, -1.85, 2.7, .7 * s, .46, -3.0, 1.7, .68 * s, .24); c(h + 2, -3.1, 1.6, .68 * s, .23, -3.0, .4, .68 * s, .22); c(h + 2, -3.0, .28, .68 * s, .26, -2.5, .22, .68 * s, .22); }
  c(6, -3.3, 4.75, 0, .42, -4.4, 3.95, 0, .44); c(7, -4.4, 3.95, 0, .44, -5.3, 3.2, 0, .52); c(8, -5.3, 3.2, 0, .50, -6.6, 2.95, 0, .10);
  const n3 = (x, y, z) => sin(x * 5.1 + sin(y * 3.3) * 1.7) * sin(y * 4.7 + sin(z * 4.1) * 1.3) * sin(z * 5.9 + x * 1.3), D = new Float64Array(P.length);
  const field = (x, y, z) => { let s = 0; for (let i = 0; i < P.length; i++) { const p = P[i], zz = p[10], ax = x - p[1], ay = y - p[2], az = (z - p[3]) * zz, t = clamp((ax * p[5] + ay * p[6] + (z - p[3]) * p[7]) * p[9]), dx = ax - p[5] * t, dy = ay - p[6] * t, dz = az - p[7] * t * zz, d = sqrt(dx * dx + dy * dy + dz * dz) - p[4] - p[8] * t; D[i] = d; if (d < 1.4) s += exp(-d / .15); }
    const fur = .045 + .07 * smooth(-3.6, -5, x) + .06 * smooth(1.2, 2.4, x) * smooth(6.2, 5.4, y) * smooth(2.9, 3.6, y); return (s > 1e-9 ? -.15 * Math.log(s) : 1.2) + fur * n3(x, y, z) * 1.3; };
  // surface nets
  const lo = [-7.2, -.2, -1.8], hi = [5.5, 8.4, 1.8], N = lo.map((l, i) => Math.ceil((hi[i] - l) / cell) + 1), F = new Float32Array(N[0] * N[1] * N[2]), id = (i, j, k) => i + N[0] * (j + N[1] * k), b = new Build(); b.as(155); b.part = 1;
  for (let k = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) F[id(i, j, k)] = field(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  const vi = new Int32Array(F.length).fill(-1), n = V(), p = V(), e = .04, W = new Float64Array(NBONE);
  for (let k = 0; k < N[2] - 1; k++) for (let j = 0; j < N[1] - 1; j++) for (let i = 0; i < N[0] - 1; i++) { let m = 0, cx = 0, cy = 0, cz = 0, cn = 0; const v = []; for (let q = 0; q < 8; q++) { const f = F[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; v.push(f); if (f < 0) m |= 1 << q; } if (m === 0 || m === 255) continue;
    for (const [a, c_] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) if ((v[a] < 0) !== (v[c_] < 0)) { const t = v[a] / (v[a] - v[c_]); cx += mix(a & 1, c_ & 1, t); cy += mix(a >> 1 & 1, c_ >> 1 & 1, t); cz += mix(a >> 2, c_ >> 2, t); cn++; }
    p.set(lo[0] + (i + cx / cn) * cell, lo[1] + (j + cy / cn) * cell, lo[2] + (k + cz / cn) * cell); n.set(field(p.x + e, p.y, p.z) - field(p.x - e, p.y, p.z), field(p.x, p.y + e, p.z) - field(p.x, p.y - e, p.z), field(p.x, p.y, p.z + e) - field(p.x, p.y, p.z - e)).normalize(); field(p.x, p.y, p.z);
    W.fill(0); for (let q = 0; q < P.length; q++) W[P[q][0]] += exp(-max(0, D[q] + .1) / .2); let b1 = 0, b2 = 0; for (let q = 1; q < NBONE; q++) if (W[q] > W[b1]) b1 = q; b2 = b1 ? 0 : 1; for (let q = 0; q < NBONE; q++) if (q !== b1 && W[q] > W[b2]) b2 = q;
    b.w = W[b2] / (W[b1] + W[b2] + 1e-12); vi[id(i, j, k)] = b.v(p, n, p.x, p.y, b1 + b2 * 32); }
  for (let k = 1; k < N[2] - 1; k++) for (let j = 1; j < N[1] - 1; j++) for (let i = 1; i < N[0] - 1; i++) { const a = F[id(i, j, k)] < 0; for (const [ax, q] of [[id(i + 1, j, k), [id(i, j, k), id(i, j - 1, k), id(i, j - 1, k - 1), id(i, j, k - 1)]], [id(i, j + 1, k), [id(i, j, k), id(i, j, k - 1), id(i - 1, j, k - 1), id(i - 1, j, k)]], [id(i, j, k + 1), [id(i, j, k), id(i - 1, j, k), id(i - 1, j - 1, k), id(i, j - 1, k)]]]) if ((F[ax] < 0) !== a) { const [w, x, y, z] = q.map(t => vi[t]); if (min(w, x, y, z) >= 0) a ? b.i.push(w, y, x, w, z, y) : b.i.push(w, x, y, w, y, z); } }
  return b.done();
}
// how it holds itself: root x y, root tilt, chest, neck, head, head turn, head cock, ears, tail lift x3, tail wag, then legs: front upper lower paw, back upper lower paw (left, right)
const LIE = [0, -3.32, 0, 0, -1.02, .92, 0, 0, 0, -.42, .35, .35, 0, -.45, 1.95, -.35, -.45, 1.95, -.35, 1.02, -1.62, 1.95, 1.02, -1.62, 1.95], UPRIGHT = [0, -3.3, 0, .02, -.30, .34, 0, 0, .12, -.35, .35, .4, 0, -.45, 1.95, -.35, -.45, 1.95, -.35, 1.02, -1.62, 1.95, 1.02, -1.62, 1.95];
const STAND = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], CROUCH = [-.2, -.95, -.12, -.1, -.55, .5, 0, 0, .1, .2, .3, .3, 0, -.35, .75, -.3, -.15, .4, -.2, .35, -.75, .55, .3, -.65, .5];
function gallop(ph, o) { const s = sin(ph), c = cos(ph), leg = (p, k) => { const a = sin(p), f = max(0, cos(p)); return [a * .85 * k, -f * 1.05 + .1, -f * .5]; }; o[0] = 0; o[1] = .35 + .38 * sin(ph + .6); o[2] = .13 * sin(ph - .4); o[3] = -.20 * s; o[4] = -.50 + .12 * s; o[5] = .42; o[6] = o[7] = 0; o[8] = .5; o[9] = .85 + .2 * c; o[10] = .1; o[11] = -.1; o[12] = 0;
  [leg(ph, 1.1), leg(ph - .55, 1.1)].forEach((l, i) => { o[13 + i * 3] = l[0]; o[14 + i * 3] = l[1] ; o[15 + i * 3] = l[2]; }); [leg(ph + 2.6, 1), leg(ph + 2.1, 1)].forEach((l, i) => { o[19 + i * 3] = l[0]; o[20 + i * 3] = -l[1] * -.55; o[21 + i * 3] = -l[1] * .5; }); return o; }
const X_ = V(), boneM = Array.from({ length: NBONE }, () => new THREE.Matrix4());
function pose(P, out, head = 1) { const e = new THREE.Euler(), R_ = new THREE.Matrix4(), A = new THREE.Matrix4(), B = new THREE.Matrix4(); const rot = b => { const l = (b - 9) % 3; switch (b) { case 0: return e.set(0, 0, P[2]); case 1: return e.set(0, 0, P[3]); case 2: return e.set(0, P[6] * .5, P[4], 'YZX'); case 3: return e.set(P[7], P[6] * .5, P[5], 'YZX'); case 4: return e.set(P[8] * .6, 0, P[8]); case 5: return e.set(-P[8] * .6, 0, P[8]); case 6: return e.set(0, P[12] * .6, -P[9], 'YZX'); case 7: return e.set(0, P[12] * .5, -P[10], 'YZX'); case 8: return e.set(0, P[12] * .4, -P[11], 'YZX'); default: return e.set(0, 0, P[13 + (b - 9)]); } };
  for (let b = 0; b < NBONE; b++) { const [, pa, x, y, z] = BONES[b]; R_.makeRotationFromEuler(rot(b)); e.order = 'XYZ'; A.makeTranslation(x + (b ? 0 : P[0]), y + (b ? 0 : P[1]), z).multiply(R_); if (b === 3 && head !== 1) A.scale(X_.setScalar(head)); A.multiply(B.makeTranslation(-x, -y, -z)); if (pa < 0) boneM[b].copy(A); else boneM[b].multiplyMatrices(boneM[pa], A); out[b].copy(boneM[b]); } }
const DOG = { vhead: `uniform mat4 uBone[${NBONE}];`, vobj: `{float a=floor(k.z+.5),b2=floor(a/32.),b1=a-b2*32.;mat4 B=uBone[int(b1)]*(1.-k.w)+uBone[int(b2)]*k.w;p=(B*vec4(p,1.)).xyz;n=normalize(mat3(B)*n);}` };

export const info = { lights: 4, lens: LENS };
export const print = [0x111726, 0x2b3f5a, 0x617f90, 0xbcc6b6, 0xf4f1de];
// a waltz with a hole in it. Every other line stops short of the note it's been heading for, and the piano knows to step round it. Second time through, something low has a go
const NEARLY = line(`a4 . . d5 . f5 | e5 . d5 - - - | bb4 . . d5 . g5 | f5 . d5 - - - | c5 . . f5 . a5 | g5 . e5 - - - | e5 . c#5 a4 . g4 | - - - - - -
  | d5 . . bb4 . d5 | c5 . a4 - - - | bb4 . . g4 . bb4 | a4 . f#4 - - - | g4 . bb4 d5 . g5 | f5 . . a4 . . | g4 . e4 c#4 . . | - - - - - -`, 6);
const STEP = chords('d3 a3 f4 | d3 a3 f4 | g2 bb3 d4 | g2 bb3 d4 | f2 a3 c4 | c3 g3 bb3 | a2 g3 c#4 | d3 | bb2 f3 d4 | a2 f3 c4 | g2 d3 bb3 | d3 a3 c4 | g2 bb3 d4 | a2 f3 d4 | a2 g3 c#4 | d3');
const GONE = { 1: 53, 3: 50, 5: 53, 7: 50, 9: 53, 11: 55, 15: 50 };
export const band = { bpm: 84, level: 2.4, beats: 6, wet: .5, cast: { pluck: 'piano', hand: 'piano', organ: 'bassoon' }, players: ['oboe', 'bassoon'], scale: [57, 58, 62, 64, 65, 67, 69, 70, 74, 76, 77],
  tune(S, t, e, bar, s) { const n = bar % 36, b = n % 16, c = STEP[b], again = n > 15; if (n > 31) { if (n === 33 && e === 0) S.play('piano', 50, t, undefined, .2); return; } // and now and then nobody plays
    if (c.length > 1) { if (e === 0) S.play('piano', c[0], t, undefined, .30); else if (e % 2 === 0 && !(GONE[b] && e === 4)) S.play('piano', c[e / 2], t + Math.random() * .01, .5, .17); }
    sing(S, again ? 'oboe' : 'piano', NEARLY, b, e, t, s, again ? .28 : .36, again ? { attack: .05, release: .16, vib: 9 } : { ring: 1 }); if (again && GONE[b] && e === 3 && b % 4 === 3) S.play('bassoon', GONE[b], t + .08, s * 2.4, .28, { attack: .06, from: -.6, slide: .2, release: .3 }); } };
export const says = [["Mind the dog."], ["He won't move. Go round."]];

export const surf = {
  // floor, then fields
  150: `float m=uRoomT.z;vec2 q=uv/4.+.5;vec2 c=floor(q),f=fract(q)-.5;float ck=mod(c.x+c.y,2.);float h=c==vec2(0.)?.5:h21(c+17.3);float ins=max(abs(f.x),abs(f.y));
    float al0=mix(.90,.40,ck)-.10*h+.06*(vn(uv*3.)-.5);float al1=.60+.38*h21(c+3.1);alb=mix(al0,al1,smoothstep(.25,.8,m));
    pig=mix(mix(vec3(1.,.93,.80),vec3(.80,.42,.26),ck),h<.3?vec3(.96,.80,.36):h<.6?vec3(.62,.76,.36):h<.85?vec3(.42,.62,.34):vec3(.80,.60,.38),smoothstep(.25,.8,m));pa=.8;
    ink=line(.5-ins,.022/(1.+m*3.))*mix(.9,.7,m);float an=h*6.;hp=vP;hd=normalize(mix(vec3(.62,.2,.75),vec3(cos(an),.15,sin(an)),m));sp=mix(5.4,6.4,m);
    if(m>.1){float near=smoothstep(90.,18.,vZ);ink=max(ink,m*strokes(dot(vP.xz,vec2(cos(an),sin(an))),dot(vP.xz,vec2(-sin(an),cos(an))),.34,9.,h*7.)*.55*(1.-near));}
    // it's dry where the rain couldn't get to
    float wt=uRoomT.w;if(wt>.01&&vZ<160.){${OUTLINE('vec2(vP.x*.9-.4,(vP.z+1.)*.92)')}float dry=smoothstep(.2,-.2,gs);alb*=mix(1.,.55,wt*(1.-dry));alb=mix(alb,1.05,wt*dry*.8);vec2 rq=vP.xz/4.5;vec2 rc=floor(rq);float ph=fract(uTime*1.1+h21(rc+1.)),rr=length(fract(rq)-.25-.5*h22(rc+floor(uTime*1.1+h21(rc+1.))));ink=max(ink*(1.-dry*wt*.7),wt*(1.-dry)*line(abs(rr-ph*.24),.012)*(1.-ph)*smoothstep(110.,40.,vZ));}
    // somebody's stood in the way of the lamp
    if(uMorph.w>.004&&vZ<260.){vec2 dn=uMorph.xy;float al_=dot(vP.xz,dn),la_=dot(vP.xz,vec2(-dn.y,dn.x)),tt=al_/uMorph.z;if(tt>-.05&&tt<1.15){${SOMEBODY('vec2(la_/(uTile.x*(1.+.35*tt)),tt*15.4)')}float da_=smoothstep(.09,-.09,gs)*uMorph.w;alb*=1.-.82*da_;pig=mix(pig,vec3(.42,.44,.66),da_*.7);pa=mix(pa,.9,da_);}}`,
  // wall: tiles to the height of your hip, paper above. Then hills
  151: `if(dot(vN,uCam-vP)<0.)discard;float m=uRoomT.z;vec2 q=uv/vec2(4.,3.5);vec2 c=floor(q),f=fract(q)-.5;float h=h21(c+5.);float lo=step(uv.y,7.);float ins=max(abs(f.x),abs(f.y));
    float st=line(abs(fract(uv.x*.5)-.5)-.44,.02);alb=mix(.80-.05*st,.95-.08*h,lo);pig=mix(vec3(.62,.72,.66),vec3(1.,.95,.84),lo);pa=.55;ink=max(line(.5-ins,.03)*lo*.8,max(line(abs(uv.y-7.),.10),line(abs(uv.y-7.7),.06)));hp=vP;
    float w=smoothstep(.2,.8,m);float al1=mix(.62+.3*h,.66-.2*uv.y/19.5,smoothstep(8.,12.,uv.y));alb=mix(alb,al1,w);pig=mix(pig,h<.35?vec3(.92,.80,.40):h<.7?vec3(.55,.70,.36):vec3(.45,.60,.42),w);pa=mix(pa,.8,w);ink*=mix(1.,lo*.7,w);hd=normalize(mix(vec3(.6,.75,.2),vec3(cos(h*6.),.7,sin(h*6.)),w));`,
  // ceiling, then sky
  152: `float m=smoothstep(.12,.7,uRoomT.z);vec3 d=normalize(vP-uCam);float el=d.y;float cr=abs(fbm(uv*.22+3.)-.5);alb=.80*(1.-m);ink=line(cr,.006)*.7*(1.-m)*step(.4,vn(uv*.15));hp=vP;hs=1.-m;lineS=1.-m;pig=mix(vec3(1.,.95,.85),vec3(.66,.84,.96),m);pa=.4+.5*m*uRoomU.z*(1.-uRoomU.w);
    float day=uRoomU.z,nt=uRoomU.x,cl=uRoomU.y,dawn=uRoomU.w;vec2 cp=d.xz/(max(0.,el)+.16);float n=fbm(cp*.9+vec2(uTime*.02,0.))+.30*fbm(cp*3.1+9.);
    // flat blocks, cut clean: cloud, clear, and the glow along the bottom
    float ed=mix(2.2,.55,smoothstep(0.,.6,cl));float cm=smoothstep(ed,ed+.012,n);float rim=line(abs(n-ed),.005)*smoothstep(.0,.08,el);float gw=.10+.05*vn(vec2(atan(d.z,d.x)*5.,1.));float glow=smoothstep(gw+.01,gw,el);
    float tone=mix(mix(.36,.17,cm),mix(.70,1.10,max(cm,glow*.0)),day);tone=mix(tone,mix(.15,.36,glow),nt);ink=max(ink,m*rim*(1.-nt)*.8*step(.02,cl+day));
    float d1=smoothstep(.25+.06*n,.24+.06*n,el),d2=smoothstep(.10+.05*n,.09+.05*n,el);tone=mix(tone,.36+.34*d1+.40*d2,dawn);pig=mix(pig,mix(vec3(.80,.72,.95),mix(vec3(1.,.74,.62),vec3(1.,.90,.66),d2),d1),dawn);
    if(nt>.01){float la=asin(clamp(d.y,-1.,1.)),lo=atan(d.z,d.x)+uTime*.006;vec2 s=vec2(lo*9.,la*11.);vec2 c=floor(s);vec2 o=.2+.6*h22(c);float mm=h21(c+5.);float dd=length((fract(s)-o)*vec2(cos(la)*1.2,1.));float R=.02+.09*mm*mm;float star=smoothstep(R,R*.5,dd)*smoothstep(.6,1.,nt)*step(.12,mm)*smoothstep(-.02,.05,el);emis=star*2.2;pig=mix(pig,vec3(1.,.93,.72),star);}
    float la_=asin(clamp(d.y,-1.,1.)),az_=atan(d.z,d.x);if(m>.5){vec2 a_=vec2(az_+1.5708,la_);a_.x-=6.28318*floor(a_.x/6.28318+.5);
      if(day>.05&&nt<.5){${OUTLINE('vec2((.215-a_.y)*52.+.5*vn(a_*30.),(a_.x+.33)*44.+8.)')}gs=min(gs,12.+a_.x);float cv=smoothstep(.25,.0,gs)*smoothstep(.2,.6,day);tone=mix(tone,1.10,cv);ink=max(ink,line(abs(gs),.10)*day*.9);pig=mix(pig,vec3(1.),cv);}
      if(nt>.7){${OUTLINE('vec2((a_.x+.52)*74.,(a_.y-.10)*74.)')}gs=min(gs,12.+a_.x);float k_=fract(atan(a_.y-.21,a_.x+.52)*1.9099);ink=max(ink,0.);float ch=line(abs(gs),.07)*smoothstep(.7,1.,nt)*step(.16,k_)*step(k_,.84);ink=mix(ink,-.55,ch);float st_=smoothstep(.30,.12,length(vec2(gs,min(k_,1.-k_)*4.)))*smoothstep(.7,1.,nt);emis=max(emis,st_*2.4);pig=mix(pig,vec3(1.,.93,.72),st_);}}
    lift=tone*m;chk=0.;`,
  // crockery. At night somebody's in
  153: `float gone_=vK.z;float gl=vn(vec2(uv.x*9.,uv.y*3.)+vK.y);alb=.95-.10*gl;spec=.5;float t=h11(vK.y*3.1);float bd=line(abs(uv.y-.62),.018)+line(abs(uv.y-.70),.008);pig=t<.35?vec3(.42,.58,.80):t<.65?vec3(1.,.95,.84):t<.85?vec3(.86,.52,.32):vec3(.55,.70,.52);pa=t<.35||t>.65?.75:.35;ink=min(1.,bd)*.7;hs=.9;hp=vP;hd=normalize(vec3(.4,.85,.3));sp=5.;
    float nt=uRoomU.x*(1.-gone_);if(uRoomT.z>.3){vec2 q=vec2(uv.x*16.,uv.y*9.);vec2 c=floor(q),f=fract(q)-.5;float w=step(abs(f.x),.20)*step(abs(f.y),.28)*step(.62,h21(c+vK.y))*step(.08,uv.y)*step(uv.y,.8);ink=max(ink*.3,w*.8*(1.-nt));emis=w*nt*1.4;pig=mix(pig,vec3(1.,.74,.30),w*nt);pa=mix(pa,1.,w*nt);}`,
  // slice of bread, and what's gone from it
  156: `vec2 q=vO.xy;${OUTLINE('(q-vec2(.05,.42))/.128')}if(gs<0.)discard;float cr=smoothstep(.12,.05,uv.y);float ho=vn(q*9.)*.6+vn(q*21.)*.4;alb=mix(.97-.16*smoothstep(.62,.75,ho),.50,cr);pig=mix(vec3(1.,.93,.74),vec3(.76,.42,.16),cr);pa=.8;ink=max(line(abs(uv.y-.10),.012)*.6,smoothstep(.72,.77,ho)*.6*(1.-cr));hs=.6;sp=4.2;`,
  // window: curtains drawn, not quite all the way
  157: `vec2 q=uv;float nt=uRoomU.x,m=uRoomT.z;if(vK.z<.5){${OUTLINE('vec2(q.x*1.0,q.y*1.0+.4)')}float fo=sin(q.x*5.+sin(q.y*.5)*.6)*.5+.5;float bar=max(line(abs(q.x+.4),.18),line(abs(q.y-9.),.18));if(gs<0.){alb=.1;float wm=mix(.42,.9,uTile.x);emis=mix(wm,1.5,nt);pig=mix(mix(vec3(.46,.62,.92),vec3(1.,.93,.70),uTile.x),vec3(1.,.72,.28),nt);pa=.9;ink=bar;hs=0.;}else{alb=.95-.32*fo;emis=nt*.28;pig=mix(vec3(.86,.34,.26),vec3(1.,.93,.82),step(.5,fract(q.y*.55+.03*fo)));pa=.75;ink=line(abs(fract(q.x*.8+.1*sin(q.y*.5))-.5),.03)*.4;hs=.7;hp=vO;}}else{alb=.92;pig=vec3(1.,.95,.86);pa=.3;hp=vO;}`,
  // little trees off the wallpaper, and the birds that were sat in them
  158: `if(vK.y<-3.){alb=mix(.05,.55,uRoomU.x);pig=vec3(.6,.6,.7);pa=.4;hs=0.;lineS=.35;}else{float m=uRoomT.z;float c=vK.z;alb=mix(mix(.66,.74,c),mix(.36,.62-.20*vn(vO.xz*5.+vO.y*4.),c),m);pig=mix(vec3(.42,.58,.52),mix(vec3(.50,.36,.24),vec3(.42,.62,.30),c),m);pa=.8;hs=m;lineS=mix(.28,.8,m);hp=vO*30.;sp=4.6;ink=max(0.,m*c*smoothstep(.70,.75,vn(vO.xy*9.+vO.z*7.+vK.y))*.7);wrapL=.3;}`,
  // hedges, and grass, and rain
  159: `if(vK.y<-7.){alb=mix(.12,.42,uv.y);pig=vec3(.46,.62,.26);pa=.5;hs=0.;lineS=.0;ink=.6*(1.-uv.y);}else if(vK.y<-3.){if(h11(floor(vK.w*997.+.5))>uRoomT.w*.42)discard;alb=.1;hs=0.;lineS=0.;chk=0.;if(vK.w>.30){ink=-1.;alb=.9;lift=.4;}else ink=.8;}else{alb=.50-.22*vn(uv*vec2(40.,3.));pig=vec3(.36,.54,.28);pa=.85;hp=vP;sp=5.;hd=normalize(vec3(.3,.9,.3));ink=smoothstep(.70,.76,vn(uv*vec2(90.,5.)))*.7*smoothstep(900.,200.,vZ);wrapL=.3;lineS=.8;}`,
  // a sheepdog: black, with the white where you'd want it
  155: `float hand_=0.;if(uMorph.w>.004){vec2 dn=uMorph.xy;float al_=dot(vP.xz,dn)+vP.y*uMorph.z/15.4,la_=dot(vP.xz,vec2(-dn.y,dn.x)),tt=al_/uMorph.z;${SOMEBODY('vec2(la_/(uTile.x*(1.+.35*tt)),tt*15.4)')}hand_=smoothstep(.09,-.09,gs)*uMorph.w;}vec3 o=vO;float az=abs(o.z);float fz=.10*(vn(o.xy*7.+o.z*5.)-.5)+.05*(vn(o.xy*17.)-.5);float nk=dot(o.xy-vec2(1.6,4.75),vec2(.68,.73));
    float wh=step(4.02+fz,o.x)*step(5.2,o.y);wh=max(wh,step(3.0,o.x)*step(6.0,o.y)*step(az,.13+fz*.6+.10*smoothstep(3.7,4.1,o.x)));wh=max(wh,step(.25+fz,nk)*step(nk,1.05+fz)*step(1.1,o.x)*step(o.x,3.2));wh=max(wh,step(1.05,o.x)*step(o.y,4.3+fz*2.)*step(.2,1.2-az)*step(3.35,o.y+o.x));wh=max(wh,step(.3,o.x)*step(o.y,2.75+fz*2.));wh=max(wh,step(o.x,-1.)*step(o.y,1.15+fz*2.));wh=max(wh,step(o.x,-5.55+fz*3.));
    alb=mix(.20,1.,wh)*(1.-.72*hand_);lift=(.05+.22*wh)*(1.-hand_);pig=mix(vec3(.62,.70,.95),vec3(1.,.96,.88),wh);pa=.5;hs=mix(.35,.8,wh);sp=3.6;wrapL=.25;hd=normalize(vec3(.75,.55,.35));lineS=.9;
    float ey=length((o-vec3(3.78,6.78,sign(o.z)*.47))*vec3(1.,1.1,.6));if(ey<.13){alb=.02;hs=0.;emis=step(length(o.xy-vec2(3.81,6.83)),.042)*1.2;}if(o.x>4.93&&o.y>6.12){alb=.03;hs=0.;}
    float mo=line(abs(o.y-6.03+.06*(o.x-4.2)),.012)*step(3.9,o.x)*step(o.x,4.95);ink=max(mo*.9,.55*line(abs(fract(dot(o,vec3(2.6,1.9,1.2))+vn(o.xy*4.)*1.2)-.5),.05)*step(.45,vn(o.xy*6.+3.)));if(wh<.5)ink=-.5*line(abs(fract(dot(o,vec3(2.2,2.4,1.2))+vn(o.xy*3.)*1.4)-.5),.05)*step(.5,vn(o.xy*5.+9.));`,
  // the lamp. And a ball, the only red thing here
  154: `if(vK.z>1.5){float st=smoothstep(.16,.13,abs(vO.y+.1*vO.x));alb=mix(.80,.97,st);pig=mix(vec3(.95,.10,.05),vec3(1.,.96,.86),st);pa=1.;hs=.7;sp=3.4;wrapL=.4;emis=mix(.12,.0,st);ink=line(abs(abs(vO.y+.1*vO.x)-.15),.012)*.7;}else{alb=mix(.20,.80,step(vO.y,.17));pig=vec3(.55,.80,.66);pa=.8;emis=step(.5,vK.z)*2.6;if(vK.z>.5){pig=vec3(1.,.90,.62);hs=0.;lineS=.4;}spec=.5;}`,
};
export const cut = { 151: `discard;`, 152: `discard;` };

export function geo(art, Q) {
  const G = {}, q = Q.tri, one = f => { const b = new Build(); f(b); return b.done(); };
  // floor and walls in one piece. position holds where on the plan it is, not where in the world
  G.ground = one(b => {
    const n = Q.low ? 20 : 40, S = [[-HX, -HZ, HX, -HZ], [HX, -HZ, HX, HZ], [HX, HZ, -HX, HZ], [-HX, HZ, -HX, -HZ]], N = V(0, 1, 0); let per = 0;
    for (const [x0, z0, x1, z1] of S) { const L = hypot(x1 - x0, z1 - z0);
      b.as(150); b.part = 1; const rings = [0]; const nr = Q.low ? 34 : 60; for (let i = 0; i <= nr; i++) rings.push(Math.pow(.0006, 1 - i / nr)); let o = b.count;
      for (const f of rings) for (let i = 0; i <= n; i++) { const x = mix(x0, x1, i / n), z = mix(z0, z1, i / n); b.v(V(x, f, z), N, x * f, z * f); }
      for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) { const k = o + r * (n + 1) + i; b.i.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1); }
      b.as(151); b.part = 2; o = b.count; const nh = Q.low ? 12 : 24; for (let r = 0; r <= nh; r++) for (let i = 0; i <= n; i++) b.v(V(mix(x0, x1, i / n), 1 + r / nh, mix(z0, z1, i / n)), N, per + L * i / n, r / nh * HT);
      for (let r = 0; r < nh; r++) for (let i = 0; i < n; i++) { const k = o + r * (n + 1) + i; b.i.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1); } per += L; } });
  G.sky = one(b => { const n = 24, S = [[-HX, -HZ, HX, -HZ], [HX, -HZ, HX, HZ], [HX, HZ, -HX, HZ], [-HX, HZ, -HX, -HZ]], N = V(0, -1, 0); b.as(152); for (const [x0, z0, x1, z1] of S) { const o = b.count, nr = 18; for (let r = 0; r <= nr; r++) for (let i = 0; i <= n; i++) { const f = r / nr, x = mix(x0, x1, i / n), z = mix(z0, z1, i / n); b.v(V(x, f, z), N, x * f, z * f); } for (let r = 0; r < nr; r++) for (let i = 0; i < n; i++) { const k = o + r * (n + 1) + i; b.i.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); } } b.part = 1; });
  // table: scrubbed pine, turned legs
  G.table = one(b => {
    const x0 = 6.4, x1 = 16.2, z0 = -5.2, z1 = 4.4, y = 7.5; const top = (yy, up) => b.as(1).sheet((u, v) => V(mix(x0, x1, up ? u : 1 - u), yy, mix(z0, z1, v)), 40, 30);
    top(y, 1); top(y - .42, 0); const rim = [V(x0, y, z0), V(x1, y, z0), V(x1, y, z1), V(x0, y, z1), V(x0, y, z0)]; for (let i = 0; i < 4; i++) b.as(1).sheet((u, v) => rim[i].clone().lerp(rim[i + 1], u).add(V(0, -.42 * v, 0)), 30, 1);
    for (const x of [x0 + .9, x1 - .9]) for (const z of [z0 + .9, z1 - .9]) { b.box(V(x, y - 1.05, z), V(.85, 1.3, .85), 1); b.lathe([[.30, 0], [.34, .3], [.22, .7], [.30, 1.2], [.42, 2.6], [.40, 4.2], [.26, 4.9], [.38, 5.2], [.26, 5.5], [.40, 5.8]], 14, at(x, 0, z), 1); }
    b.box(V((x0 + x1) / 2, y - 1, z0 + .9), V(x1 - x0 - 1.8, 1, .22), 1); b.box(V((x0 + x1) / 2, y - 1, z1 - .9), V(x1 - x0 - 1.8, 1, .22), 1); b.box(V(x0 + .9, y - 1, (z0 + z1) / 2), V(.22, 1, z1 - z0 - 1.8), 1); b.box(V(x1 - .9, y - 1, (z0 + z1) / 2), V(.22, 1, z1 - z0 - 1.8), 1); });
  G.chair = one(b => { const M = mat(V(-10.6, 0, -.6), E(0, PI / 2 + .22, 0)), T = (x, y, z) => V(x, y, z).applyMatrix4(M); // the seat faces +z before it's turned
    b.as(1).sheet((u, v) => { const s = (u - .5) * 2, t = v * 2 - 1, w = 2.25 - .25 * v; return T(s * w, 4.6 - .16 * (1 - s * s) * (1 - t * t) * 1.4 + .05 * t, -t * 2.1); }, 16, 14); b.sheet((u, v) => { const s = (.5 - u) * 2, t = v * 2 - 1, w = 2.2 - .25 * v; return T(s * w, 4.3, -t * 2.05); }, 10, 8); const rim = curve([T(-2.25, 4.45, 2.1), T(2.25, 4.45, 2.1), T(2.0, 4.45, -2.1), T(-2.0, 4.45, -2.1), T(-2.25, 4.45, 2.1)], 48); b.tube(rim, .2, { seg: 6, cap: false });
    for (const s of [-1, 1]) { b.as(1).tube(curve([T(s * 1.8, 4.4, 1.7), T(s * 1.95, 2.4, 1.85), T(s * 2.05, 0, 2.0)], 12), t => .24 + .08 * sin(t * PI) - .06 * t, { seg: 8 }); b.tube(curve([T(s * 2.05, 0, -2.5), T(s * 1.85, 2.4, -2.1), T(s * 1.8, 4.6, -1.95), T(s * 1.85, 7.6, -2.3), T(s * 1.75, 10.2, -2.9)], 24), t => .27 - .07 * t, { seg: 8 }); }
    for (const [y, z] of [[6.3, -2.12], [8.0, -2.38], [9.6, -2.74]]) b.as(1).sheet((u, v) => { const s = (u - .5) * 2; return T(s * 1.8, y + .5 * v + .16 * (1 - s * s) * v, z - .35 * (1 - s * s)); }, 14, 2); for (const [y, z] of [[1.5, 1.88], [2.1, -2.12]]) b.rod(T(-1.95, y, z), T(1.95, y, z), .13); for (const s of [-1, 1]) b.rod(T(s * 1.95, 1.8, 1.85), T(s * 1.88, 1.8, -2.1), .13); });
  // the lamp: an enamel shade on a flex
  G.lamp = one(b => { b.lathe([[2.6, 0], [2.68, .06], [2.6, .16], [2.0, .8], [.95, 1.55], [.62, 1.8], [.55, 2.3], [.30, 2.5], [.22, 3.0], [.05, 3.05]], 40, null, 154); b.z = 1; b.geo(new THREE.SphereGeometry(.78, 24, 16), at(0, .35, 0), 154); });
  G.cord = one(b => { b.as(3); b.z = .05; const n = 24; for (let i = 0; i <= n; i++) for (const s of [-1, 1]) b.v(V(0, i / n, 0), V(0, 1, 0), i / n, s); for (let i = 0; i < n; i++) { const k = i * 2; b.i.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } });
  // what was on the shelf
  const pot = (prof, o = {}) => one(b => { b.lathe(prof, Q.low ? 22 : 36, null, 153); if (o.spout) b.as(153).tube(curve(o.spout.map(p => V(...p)), 14), t => o.sr * (1 - .45 * t), { seg: 9, cap: false }); if (o.handle) b.as(153).tube(curve(o.handle.map(p => V(...p)), 16), .09, { seg: 7 }); if (o.knob) b.geo(new THREE.SphereGeometry(o.knob[1], 14, 10), at(0, o.knob[0], 0), 153); });
  G.jug = pot([[0, 0], [.7, 0], [.74, .1], [.95, .7], [1.0, 1.2], [.86, 1.8], [.62, 2.3], [.60, 2.7], [.74, 3.0], [.68, 3.0], [.5, 2.6]], { handle: [[-.62, 2.7, 0], [-1.3, 2.7, 0], [-1.5, 1.9, 0], [-1.25, 1.1, 0], [-.9, .9, 0]] });
  G.teapot = pot([[0, 0], [.7, 0], [.75, .12], [1.2, .5], [1.42, 1.1], [1.25, 1.7], [.75, 2.05], [.72, 2.15], [.6, 2.3], [.25, 2.5], [0, 2.52]], { spout: [[1.1, .8, 0], [1.75, 1.0, 0], [2.0, 1.6, 0], [2.35, 2.15, 0]], sr: .34, handle: [[-1.15, 1.75, 0], [-2.0, 1.9, 0], [-2.15, 1.1, 0], [-1.3, .7, 0]], knob: [2.62, .2] });
  G.mill = pot([[0, 0], [.72, 0], [.74, .2], [.5, .5], [.62, .9], [.40, 1.6], [.36, 2.4], [.5, 2.9], [.62, 3.1], [.5, 3.3], [.56, 3.7], [.42, 4.15], [.12, 4.3], [0, 4.32]], { knob: [4.5, .2] });
  G.cup = pot([[0, 1.3], [.45, 1.3], [.5, 1.22], [.62, 1.1], [.95, .5], [1.02, 0], [.96, 0], [.8, .5]], { handle: [[.72, 1.0, 0], [1.4, .95, 0], [1.4, .35, 0], [.98, .25, 0]] });
  G.jar = pot([[0, 0], [.85, 0], [.9, .1], [.9, 1.7], [.78, 1.95], [.78, 2.1], [.92, 2.12], [.92, 2.35], [.3, 2.5], [0, 2.5]], { knob: [2.62, .16] });
  G.pan = pot([[0, 0], [1.2, 0], [1.25, .1], [1.25, 1.0], [1.32, 1.05], [1.2, 1.2], [.4, 1.5], [0, 1.52]], { knob: [1.65, .17], handle: [[1.25, .8, 0], [2.0, .9, 0], [3.0, 1.0, 0]] });
  G.shelf = one(b => { b.box(V(0, -.14, 0), V(1, .28, 1), 1); });
  G.window = one(b => { b.as(157); b.sheet((u, v) => V(mix(-3.9, 3.9, u), v * 9.4, .12 * sin(u * 40) * (.3 + .7 * smooth(0, .3, abs(u - .5)))), 60, 8); for (let i = 0; i < b.t.length; i += 2) { b.t[i] = mix(-3.9, 3.9, b.t[i]); b.t[i + 1] *= 18; } b.z = 1; for (const [c, w] of [[V(0, -.25, .3), V(9, .4, 1)], [V(0, 9.6, .3), V(9, .45, .6)], [V(-4.2, 4.7, .1), V(.55, 9.6, .4)], [V(4.2, 4.7, .1), V(.55, 9.6, .4)]]) b.box(c, w, 157); });
  G.tree = one(b => { b.as(158); b.z = 0; b.tube([V(0, -.05, 0), V(.02, .25, 0), V(0, .5, 0)], t => .05 - .02 * t, { seg: 5 }); b.z = 1; for (const [x, y, z, r] of [[0, .62, 0, .26], [-.17, .48, .08, .19], [.18, .50, -.05, .20], [.04, .82, .03, .18], [.02, .46, .16, .16]]) { const g = new THREE.IcosahedronGeometry(r, 1), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const X = V().fromBufferAttribute(a, i), k = 1 + .14 * sin(X.x * 31 + y * 9) * sin(X.y * 27) * sin(X.z * 29 + 1); a.setXYZ(i, X.x * k, X.y * k * .92, X.z * k); } g.computeVertexNormals(); b.geo(g, at(x, y, z), 158); } });
  // hedges, lying in wait along the grout
  G.hedge = one(b => { b.as(159); const n = Q.low ? 12 : 22, S = [], L = [-14, -10, -6, -2, 2, 6, 10, 14]; for (const l of L) for (let k = -5; k < 5; k++) { const a = k * 4 + 2, c = a + 4; if (abs(l) < 13.9 && a > -17.1 && a < 17) S.push([max(a, -17), l, min(c, 17), l]); if (abs(l) < 16.9 && a > -14.1 && a < 14) S.push([l, max(a, -14), l, min(c, 14)]); }
    S.forEach((e, si) => { if (rnd(si * 1.7 + 3) < .16) return; b.part = si + 1; const o = b.count, gate = .2 + .6 * rnd(si + 40); for (let i = 0; i <= n; i++) { const u = i / n, x = mix(e[0], e[2], u), z = mix(e[1], e[3], u), dx = e[2] - e[0], dz = e[3] - e[1], l = hypot(dx, dz), big = (.55 + .6 * rnd(si * 7 + i)) * (abs(u - gate) < .035 ? 0 : 1) * (rnd(si * 3 + i * 5) > .93 ? 2.2 : 1); for (let j = 0; j < 5; j++) { const a = j / 4 * PI, c = cos(a), s_ = sin(a); b.z = c * .62 * (.7 + .4 * rnd(si + i * 9 + j)); b.w = s_ * big; b.v(V(x, 0, z), V(-dz / l * c, s_ + .1, dx / l * c).normalize(), u * 4, j / 4 + si); } } for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const k = o + i * 5 + j; b.i.push(k, k + 5, k + 1, k + 1, k + 5, k + 6); } }); });
  G.bird = one(b => { b.as(158); b.tube([[-.46, .0], [-.38, .01], [-.24, .0], [0, -.02], [.24, 0], [.46, .02]].map(p => V(0, p[1], p[0])), (t, i) => [.01, .075, .085, .12, .07, .02][i], { seg: 6 });
    for (const s of [-1, 1]) { b.sheet((u, v) => { const c = .46 * Math.pow(1 - u, .7) * (1 - .25 * u) + .015; return V(s * (.05 + 1.3 * u), .05 - v * c * .5, -.20 + .52 * u * u - .12 * sin(u * PI) + v * c); }, 7, 1); b.sheet((u, v) => V(s * (u * .10 + .20 * v * u), .02 - .10 * v, .36 + v * (.18 + .30 * u)), 1, 1); } });
  G.tuft = one(b => { b.as(159); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + rnd(i) * 2, l = .5 + 1.1 * rnd(i + 5), o = b.count, w = .035, sd = V(-sin(a), 0, cos(a)); for (let j = 0; j <= 4; j++) { const t = j / 4, r = .15 + .5 * t * t * l, y = l * 1.5 * sin(t * 1.35); for (const s of [-1, 1]) b.v(V(cos(a) * r, y, sin(a) * r).addScaledVector(sd, s * w * (1 - t)), V(cos(a) * .5, .8, sin(a) * .5), (s + 1) / 2, t); } for (let j = 0; j < 4; j++) { const k = o + j * 2; b.i.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } });
  G.rain = one(b => { b.as(159); const n = Q.low ? 380 : 700, N = V(0, 1, 0); for (let i = 0; i < n; i++) { const a = rnd(i + .3) * TAU, r = sqrt(rnd(i + 900.7)), o = b.count; b.z = .012; b.w = rnd(i * 3.1 + 5); for (let j = 0; j <= 7; j++) for (const s of [-1, 1]) b.v(V(cos(a) * r, rnd(i * 1.7 + 77), sin(a) * r), N, j / 7, s); for (let j = 0; j < 7; j++) { const k = o + j * 2; b.i.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } });
  G.loaf = one(b => b.lathe(Array.from({ length: 17 }, (_, i) => { const a = i / 16 * PI; return [sin(a) + .001, -cos(a) * .62]; }), 40, new THREE.Matrix4().makeScale(1.5, 1.05, .95), 43, (a, y) => .05 * sin(a * 3) * sin(y * 4) + (y > .3 ? -.10 * max(0, 1 - abs(sin(a * 2)) * 7) : 0)));
  G.slice = one(b => { const f = a => { const c = cos(a), s_ = sin(a); return [c * 1.32 * (s_ > .2 ? 1.12 : 1) / Math.pow(Math.pow(abs(c), 3.5) + Math.pow(abs(s_), 3.5), 1 / 3.5) * (s_ > .75 ? .97 : 1), 1.42 + s_ * 1.42 / Math.pow(Math.pow(abs(c), 3.5) + Math.pow(abs(s_), 3.5), 1 / 3.5)]; }; b.as(156); for (const z of [.13, -.13]) b.sheet((u, v) => { const [x, y] = f(u * TAU); return V(x * (1 - v), mix(y, 1.42, v), z); }, 64, 10); });
  G.dog = dogShape(Q.low ? .17 : .115);
  G.ball = one(b => { b.as(154); b.z = 2; b.geo(new THREE.SphereGeometry(.85, 28, 20), null, 154); });
  return G;
}

// where everything is by the time you've been here a while
const key = (g, K) => { for (let i = 1; i < K.length; i++) if (g <= K[i][0]) return mix(K[i - 1][1], K[i][1], smooth(K[i - 1][0], K[i][0], g)); return K[K.length - 1][1]; };
const PAL = [[0, print], [.30, [0x17202c, 0x3a5064, 0x80939a, 0xcfd2c2, 0xfaf5e2]], [.55, [0x16222b, 0x3b5866, 0x83a0a6, 0xc8d3c8, 0xf5f4e6]], [.70, [0x16282c, 0x3d6660, 0x84ab8a, 0xd6dfb4, 0xfbfae8]], [.80, [0x261f2c, 0x5d5470, 0xb88a78, 0xf0c98e, 0xfff2d2]], [.90, [0x0b1026, 0x1c2b5c, 0x40589c, 0x9fb0cc, 0xfdf5da]], [1, [0x0b1026, 0x1c2b5c, 0x40589c, 0x9fb0cc, 0xfdf5da]]].map(([g, p]) => [g, p.map(h => V((h >> 16) / 255, (h >> 8 & 255) / 255, (h & 255) / 255))]);

export function make(C, R, G) {
  let cam_ = C.cam;
  const { U, u, I } = C, D = V(), X = V(), Y = V(), M = new THREE.Matrix4();
  const T = v4(1, 1, 0, 0), S = v4(0, 0, 0, 0), To = v4(1.25, 1.1, 0, 0), So = v4(0, 0, 0, 0), now = { uRoomT: { value: T }, uRoomU: { value: S } }, then = { uRoomT: { value: To }, uRoomU: { value: So } };
  const old = new THREE.Scene();
  const GROUND = { kinds: [150, 151], noShadow: 0, vhead: WORLD, vobj: `{vec2 q=position.xz;float wall=step(150.5,vK.x),f=min(position.y,1.),h=max(position.y-1.,0.);p=Wd(q,f,h);vec2 t=abs(abs(q.x)-${HX}.)<.01?vec2(0.,1.):vec2(1.,0.);vec3 a=Wd(q+t*.05,f,h)-p;float f0=max(f,.0004);if(wall<.5)a=Wd(q+t*.05,f0,0.)-Wd(q,f0,0.);vec3 b_=wall>.5?Wd(q,1.,h+.02)-p:Wd(q,f0*1.02,0.)-Wd(q,f0,0.);n=normalize(cross(a,b_));vec3 want=wall>.5&&uRoomT.z<.5?vec3(-q.x,0.,-q.y):vec3(0.,1.,0.);if(dot(n,want)<0.)n=-n;}` };
  const SKY = { kinds: [152], noShadow: 1, fog: 0, vhead: WORLD, vobj: `{vec2 q=position.xz;float f=position.y,m=uRoomT.z;vec2 b=q*f*uRoomT.x;vec3 box=vec3(b.x,${HT}*uRoomT.y,b.y);float e=(1.-f)*1.5708-.10;vec2 d=normalize(q+vec2(1e-5,0.));p=mix(box,vec3(d.x*cos(e),sin(e),d.y*cos(e))*3300.,m*m);n=vec3(0.,-1.,0.);}` };
  const both = (g, o, layer = 0) => [R.add(g, { ...o, uniforms: now }, layer), R.add(g, { ...o, uniforms: then }, layer, old)];
  const sil = { value: v4(0, 1, 14.5, 0) }, silK = { value: new THREE.Vector2(.70, 1) }; R.add(G.ground, { ...GROUND, uniforms: { ...now, uMorph: sil, uTile: silK } }, 1); R.add(G.ground, { ...GROUND, uniforms: then }, 1, old); both(G.sky, SKY, 1);
  // the furniture carries a mark, so the lens knows to leave it be
  const stay = K => `vK.y=${(((.972 - K * .137) % 1 + 1) % 1 / .6180339).toFixed(5)}+.028*fract(k.y*.37);`, NEAR = { vhead: LEAN, vobj: stay(1) + `p=lean(p);` };
  both(G.table, { kinds: [1], ...NEAR }); const chair = both(G.chair, { kinds: [1], ...NEAR })[0];
  const lamp = both(G.lamp, { kinds: [154], noShadow: 1 }, 1), cord = both(G.cord, { kinds: [3], RIBBON: 1, ribbon: 1.6, noShadow: 1 }, 1), ball = both(G.ball, { kinds: [154] });
  for (const m of both(G.loaf, { kinds: [43], vobj: stay(43) })) { m.position.set(11.6, 8.1, -1.6); m.rotation.y = .5; } for (const m of both(G.slice, { kinds: [156], vobj: stay(156) })) { m.position.set(9.2, 7.52, .9); m.rotation.set(-.22, .12, 0); }
  // the shelf. piece, along the wall, how high, and where in the valley it's bound for
  const POTS = [['jug', -14.4, 0, -10.6, -9.4], ['cup', -11.9, 0, -8.6, -7.8], ['teapot', -8.9, 0, -7.1, -9.6], ['jar', -5.4, 0, -4.2, -9.2], ['mill', -14.5, 1, -6.0, -8.2], ['pan', -11.8, 1, -9.0, -10.4], ['cup', -8.2, 1, -5.1, -7.2], ['jug', -5.6, 1, -4.9, -10.4], ['jar', -10.2, 1, -7.4, -7.0],
    ['teapot', 9.4, 0, 9.4, 9.1, 1], ['cup', 12.4, 0, 7.6, 8.0, 1], ['jar', 6.4, 0, 6.1, 9.7, 1], ['jug', 3.9, 0, 5.2, 7.6, 1], ['pan', 7.2, 1, 8.4, 10.6, 1], ['mill', 10.6, 1, 7.2, 9.0, 1], ['cup', 13.3, 1, 10.6, 8.2, 1]].map(([k, x, up, px, pz, front], i) => ({ k, x, z: front ? HZ : -HZ, h: (11.4 + up * 4.3) / HT, px, pz, ry: rnd(i + 2) * 1.4 - .7 }));
  const pots = {}; for (const k of ['jug', 'teapot', 'mill', 'cup', 'jar', 'pan']) { const L = POTS.filter(p => p.k === k); const uM = { value: v4(-9, 0, 0, 0) }; L.forEach((p, i) => { p.i = i; p.uM = uM; p.c = V(); p.r = 0; p.t = 9; p.amp = 0; }); pots[k] = { L, m: [now, then].map((un, w) => R.many(G[k], { kinds: [153], uniforms: w ? un : { ...un, uMorph: uM }, noShadow: 1, vobj: `vK.y=uId+float(gl_InstanceID)*3.;vK.z=${w ? '0.' : 'abs(float(gl_InstanceID)-uMorph.x)<.5?uMorph.y:0.'};` }, L.length, (i, m) => m.identity(), w ? 1 : 1, w ? old : undefined)) }; }
  const boards = [now, then].map((un, w) => R.many(G.shelf, { kinds: [1], uniforms: un, noShadow: 1 }, 4, (i, m) => m.identity(), 1, w ? old : undefined));
  const winT = { value: new THREE.Vector2(0, 1) }, win = [now, then].map((un, w) => R.add(G.window, { kinds: [157], tile: [w, 1], uniforms: w ? un : { ...un, uTile: winT }, noShadow: 1 }, 1, w ? old : undefined));
  const e_ = E(0, 0, 0), q_ = new THREE.Quaternion(), p_ = new THREE.Quaternion(), s_ = V(), uN = () => S.x;
  function dress(T, w) { const S = Math.pow(T.x, .76), m = smooth(.08, .7, T.z); for (const k in pots) { const { L, m: ms } = pots[k]; L.forEach((p, i) => { Wd(T, p.x, p.z, 1, p.h, D); const sh = Math.sign(p.z) * (cam_.position.z - D.z) < 0 || m > 0 ? 1 : 0; D.z -= Math.sign(p.z) * 1.15 * S; Wp(T, p.px, p.pz, Y); D.lerp(Y, m); let tip = 0; if (!w) { const h = max(0, p.t), n = 1 - .75 * uN(); D.y += S * n * p.amp * (h < .36 ? 5.2 * h * (.36 - h) * 4.4 : h < .52 ? 5.2 * (h - .36) * (.52 - h) * 5 : 0); tip = n * p.amp * .20 * sin(h * 27) * exp(-h * 5.5) * (h < 9 ? 1 : 0); p.c.copy(D); p.c.y += 1.2 * S; p.r = sh * 1.95 * S; } M.compose(D, q_.setFromEuler(e_.set(0, p.ry * (1 + m) + (p.z > 0 ? PI : 0), tip)), s_.setScalar(S * sh)); ms[w].setMatrixAt(i, M); }); ms[w].instanceMatrix.needsUpdate = true; }
    [[-9.9, -HZ, 0], [-9.9, -HZ, 1], [8.6, HZ, 0], [8.6, HZ, 1]].forEach(([x, z, up], i) => { Wd(T, x, z, 1, (11.4 + up * 4.3) / HT, D); const k = (1 - smooth(.05, .4, T.z)) * (Math.sign(z) * (cam_.position.z - D.z) < 0 ? 1 : 0); D.z -= Math.sign(z) * 1.1 * S; M.compose(D, q_.identity(), s_.set(11.6 * T.x * (k ? 1 : 0) + 1e-4, S * k + .001, 2.2 * S * k + .001)); boards[w].setMatrixAt(i, M); }); boards[w].instanceMatrix.needsUpdate = true;
    Wd(T, 11.5, -HZ, 1, mix(8.9 / HT, .34, m), D); win[w].visible = cam_.position.z > D.z || m > 0; D.z += .3; win[w].position.copy(D); win[w].scale.setScalar(Math.pow(T.x, .46)); win[w].rotation.y = m * atan2(-D.x, -D.z); }
  // trees off the wallpaper, three to a sprig
  const SP = []; for (const [x0, z0, x1, z1] of [[-HX, -HZ, HX, -HZ], [HX, -HZ, HX, HZ], [HX, HZ, -HX, HZ], [-HX, HZ, -HX, -HZ]]) { const n = Math.round(hypot(x1 - x0, z1 - z0) / 3.4); for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) for (let j = 0; j < (C.Q.low ? 2 : 3); j++) if (abs(mix(x0, x1, (i + (r % 2 ? .25 : .75)) / n)) > 5.6 || x0 === x1) SP.push([mix(x0, x1, (i + (r % 2 ? .25 : .75)) / n), (8.9 + r * 3.5) / HT, mix(z0, z1, (i + (r % 2 ? .25 : .75)) / n), j]); }
  const TREES = { kinds: [158], noShadow: 1, vhead: WORLD, vobj: `{vec3 t=instanceMatrix[3].xyz;float j=instanceMatrix[0].x-2.,m=uRoomT.z,g=smoothstep(.12,.6,m);vec2 q=t.xz;vec2 inn=abs(abs(q.x)-${HX}.)<.01?vec2(-sign(q.x),0.):vec2(0.,-sign(q.y));vec2 tn=vec2(-inn.y,inn.x);float r1=h21(q+j*3.1),r2=h21(q+j*5.7+9.);float hh=t.y+g*(.10*r1-.05-.28*step(.5,r2)*t.y);
    vec3 w=Wd(q+tn*g*(r2-.5)*3.2,1.,hh);float s=mix(2.7,1.1+1.1*r1,g)*pow(uRoomT.x,.66);float a=g*r1*6.;p=vec3(cos(a)*p.x-sin(a)*p.z,p.y,sin(a)*p.x+cos(a)*p.z);p.z*=mix(.02,1.,g);p=w+vec3(tn.x*p.x+inn.x*(p.z+.02),p.y-.04*g,tn.y*p.x+inn.y*(p.z+.02))*s;n=normalize(vec3(tn.x*n.x+inn.x*n.z,n.y,tn.y*n.x+inn.y*n.z));if((j>.5&&g<.01)||dot(inn,uCam.xz-w.xz)<0.)p=vec3(0.,-9e3,0.);M=mat4(1.);}` };
  for (const [un, par] of [[now], [then, old]]) R.many(G.tree, { ...TREES, uniforms: un }, SP.length, (i, m) => { const p = SP[i]; m.makeTranslation(p[0], p[1], p[2]); m.elements[0] = 2 + p[3]; }, 1, par);
  R.add(G.hedge, { kinds: [159], noShadow: 1, uniforms: now, vhead: WORLD, vobj: `{float g=smoothstep(.12,.65,uRoomT.z);vec3 b=Wp(position.xz);vec2 cd=abs(n.x)>abs(n.z)?vec2(sign(n.x),0.):vec2(0.,sign(n.z));p=b+vec3(cd.x*abs(k.z),k.w-.05,cd.y*abs(k.z))*g*13.;if(g<.01)p=vec3(0.,-9e3,0.);}` }, 1);
  const rain = R.add(G.rain, { kinds: [159], RIBBON: 1, ribbon: 1.05, noShadow: 1, fog: 0, uniforms: now, vhead: `vec3 drop(vec3 s,float y){vec2 o=vec2(.1,0.),v=o-uCam.xz;float D=length(v);v/=D;vec2 r=vec2(-v.y,v.x);vec2 c=s.xz*54.+vec2(y*.17,0.)-uCam.xz;float t=dot(c,v),l=dot(c,r);float a=7.4*smoothstep(50.,13.,y)*max(0.,t/D);l=(dot(s.xz*54.+vec2(2.,0.)-uCam.xz,r)<0.?-1.:1.)*sqrt(l*l+a*a);return vec3(uCam.xz+v*t+r*l,y).xzy;}`, vobj: `{vK.y=-5.;float y=mod(position.y*78.-uTime*(88.+20.*k.w),78.)-7.+uv.x*mix(9.,20.,k.w);p=drop(position,y);{vec2 v=normalize(-uCam.xz),c=p.xz-uCam.xz;if(uBeat>.03&&abs(dot(c,vec2(-v.y,v.x)))<(6.5+22.*uBeat)*max(0.,dot(c,v)/length(uCam.xz)))p.y=-9e3;if(length(p.xz-uCam.xz)<29.)p.y=-9e3;}n=normalize(drop(position,y+.3)-p);k.z=.05;}` }, 1);
  R.many(G.tuft, { kinds: [159], noShadow: 1, uniforms: now, vhead: WORLD + LEAN, vobj: `{vK.y=-9.;vec3 t=instanceMatrix[3].xyz;float s=instanceMatrix[0].x*smoothstep(.35,.8,uRoomT.z);p.xz+=p.y*p.y*.12*vec2(sin(uTime*1.3+t.x*.2+t.z*.1),.3);p=p*s+vec3(t.x,dip(t.xz)-.05,t.z);p=lean(p);M=mat4(1.);if(s<.02)p.y=-9e3;}` }, C.Q.low ? 260 : 700, (i, m) => { const a = rnd(i + 11) * TAU, r = 9 + 95 * Math.pow(rnd(i + 511), .8); m.makeTranslation(cos(a) * r, 0, sin(a) * r); m.elements[0] = .5 + .8 * rnd(i + 71); }, 1);
  // birds
  const flapK = { value: 1 }, loose = { value: v4(-9, -9, -9, 0) };
  const NBIRD = C.Q.low ? 70 : 130, birds = R.many(G.bird, { kinds: [158], noShadow: 1, uniforms: { ...now, uFlapK: (flapK), uMorph: loose }, vobj: `{float i_=float(gl_InstanceID);vK.y=-5.;float fl=any(lessThan(abs(uMorph.xyz-i_),vec3(.5)))?max(uFlapK,uMorph.w):uFlapK;float bw=abs(p.x);if(bw>.06){float an=(sin(uTime*(8.+fract(i_*.37)*3.)+i_*2.4)*.42+.30-.42*bw)*fl;float r=bw-.06;p.x=sign(p.x)*(.06+r*cos(an));p.y+=r*sin(an);}}`, vhead: 'uniform float uFlapK;' }, NBIRD, (i, m) => m.makeTranslation(0, -9e3, 0), 1);
  const arc = { a: { value: V() }, b: { value: V() }, k: { value: new THREE.Vector2() } }, trail = R.add(G.cord, { kinds: [3], RIBBON: 1, ribbon: 2.6, noShadow: 1, fog: 0, uniforms: { ...now, uA_: arc.a, uB_: arc.b, uK_: arc.k }, vhead: `uniform vec3 uA_,uB_;uniform vec2 uK_;vec3 arc(float u){return mix(uA_,uB_,u)+vec3(0.,248.*u*(1.-u),0.);}`, vobj: `{float q=floor(uv.x*24.+.5),u=mix(uK_.x,uK_.y,q/24.);p=arc(u);n=normalize(arc(u+.01)-p);k.z=mod(q,2.)<.5?0.:.05;}` }, 1);
  const rig = (par, un) => { const B = { value: Array.from({ length: NBONE }, () => new THREE.Matrix4()) }; return { P: UPRIGHT.slice(), B, m: R.add(G.dog, { kinds: [155], ...DOG, uniforms: { ...un, uBone: B, uMorph: par ? { value: v4(0, 1, 9, 0) } : sil, uTile: silK } }, 0, par) }; };
  const dog = rig(undefined, now), pup = rig(old, then), W1 = UPRIGHT.slice(), W2 = UPRIGHT.slice();
  const lerpP = (o, a, b, k) => { for (let i = 0; i < o.length; i++) o[i] = mix(a[i], b[i], k); return o; };
  const mouth = (d, o) => o.set(4.9, 5.85, 0).applyMatrix4(d.B.value[3]).applyMatrix4(d.m.matrixWorld);
  const st = R.st = { LIE, UPRIGHT, STAND, CROUCH, gallop };
  const oldG = Object.assign(I.g.clone(), {}); R.bin.push(oldG); let frames = 0;
  // the kitchen as it was, seen from the same place. It only gets drawn every few frames, the way you remember things
  function remember(cam) {
    const r = I.r; if (oldG.width !== I.g.width || oldG.height !== I.g.height) { oldG.setSize(I.g.width, I.g.height); frames = 0; }
    if (frames++ % (C.Q.low ? 4 : 2)) return;
    const L = U.uLP.value.map(v => v.clone()), K = U.uLC.value.map(v => v.clone()), am = U.uAmb.value, ac = U.uAmbC.value.clone();
    U.uLP.value[0].set(4, 12, -4, 26); U.uLC.value[0].set(1, .86, .60, 2.2); U.uLP.value[1].set(-10, 22, 30, 60); U.uLC.value[1].set(1, .9, .7, .9); U.uLC.value[2].set(0, 0, 0, 0); U.uLC.value[3].set(0, 0, 0, 0); U.uAmb.value = .30; U.uAmbC.value.set(1, .9, .75); U.uShOn.value = 0;
    dress(To, 1); cam2.position.copy(cam.position); cam2.quaternion.copy(cam.quaternion); cam2.aspect = cam.aspect; cam2.fov = 2 * Math.atan(Math.tan(cam.fov * PI / 360) * WIDE) * 180 / PI; cam2.updateProjectionMatrix(); cam2.updateMatrixWorld(); r.setClearColor(0, 0); cam2.layers.set(0); cam2.layers.enable(1); r.setRenderTarget(oldG); r.render(old, cam2);
    U.uLP.value.forEach((v, i) => v.copy(L[i])); U.uLC.value.forEach((v, i) => v.copy(K[i])); U.uAmb.value = am; U.uAmbC.value.copy(ac);
  }
  const cam2 = new THREE.PerspectiveCamera(60, 1, .3, 4000), WIDE = 1.2;
  function bend(cam) { const h = 2 * Math.tan(cam.fov * PI / 360), zz = -D.set(0, 8.5, 0).applyMatrix4(cam.matrixWorldInverse).z;
    Y.setFromMatrixColumn(cam.matrixWorld, 0); // the same outline whichever side you stand
    GAP.forEach((b, i) => { X.set(b[0] * Y.x - b[2] * Y.z, b[1], b[0] * Y.z + b[2] * Y.x).applyMatrix4(cam.matrixWorldInverse); const s = 1 / (-X.z * h); LU.uG.value[i].set(X.x * s, X.y * s, b[3] * s, 0); }); const s = 1 / (zz * h);
    LU.uL.value.set(zz, .8 * s, 3.4 * s, (.25 + 17 * st.open) * s); X.set(0, 0, 0).project(cam); LU.uM.value.set(1, X.y * .5, mix(1.25, 1.75, T.z), WIDE); LU.uAsp.value = cam.aspect; ['A', 'B', 'C'].forEach((k, i) => { LU['h' + k].value = oldG.textures[i]; }); }
  // ---- birds. They were on the wallpaper
  const BIRDS = Array.from({ length: NBIRD }, (_, i) => { const per = rnd(i + 3.3) * 62, side = per < 17 ? 0 : per < 31 ? 1 : per < 48 ? 2 : 3, k = (Math.floor(rnd(i + 8) * 5) + .25 + .5 * (i % 2)) / 5; const [x, z] = side === 0 ? [mix(-HX, HX, k), -HZ] : side === 1 ? [HX, mix(-HZ, HZ, k)] : side === 2 ? [mix(-HX, HX, k), HZ] : [-HX, mix(-HZ, HZ, k)];
    return { x, z, h: (8.9 + 1.9 + 3.5 * (i % 3)) / HT, side, off: .205 + .13 * rnd(i + 21), a: rnd(i + 5) * TAU, r: 26 + 30 * rnd(i + 6), y: 17 + 17 * rnd(i + 7), w: .8 + .4 * rnd(i + 9), X: (rnd(i + 31) + rnd(i + 32) - 1) * 26, Y: 2 + 28 * rnd(i + 33), s: -75 - 110 * rnd(i + 34), p: V(), v: V(0, 0, -1), up: 0, k: 0, vis: 0 }; });
  const Q0 = V(), Q1 = V(), Q2 = V(), Zc = V();
  function fly(dt, g, t) { if (g < .6) st.str = 0; else if (!st.str) { st.str = 1; st.sT = 0; st.fw = V(-sin(st.az), 0, -cos(st.az)); st.rt = V(cos(st.az), 0, -sin(st.az)); } if (st.str) st.sT += dt;
    for (let i = 0; i < NBIRD; i++) { const b = BIRDS[i], e0 = smooth(b.off, b.off + .035, g), e1 = max(e0, b.k ? st.bk : 0); let sc = 1.7;
      Wd(T, b.x, b.z, 1, b.h, Q0); const nx = b.side === 1 ? -1 : b.side === 3 ? 1 : 0, nz = b.side === 0 ? 1 : b.side === 2 ? -1 : 0; Q0.x += nx * .08; Q0.z += nz * .08;
      if (e1 < .001) { const sm = .62 * Math.pow(T.x, .8), vis = nx * (cam_.position.x - Q0.x) + nz * (cam_.position.z - Q0.z) > 0 ? 1 : 0; M.makeBasis(D.set(-nz, 0, nx), X.set(nx, 0, nz), Y.set(0, -1, 0)); M.scale(s_.setScalar(sm * vis + 1e-4)); M.setPosition(Q0); birds.setMatrixAt(i, M); b.p.copy(Q0); b.up = 0; b.vis = vis; continue; }
      const R1 = min(b.r, .72 * 16 * T.x), a = b.a + t * b.w * 24 / b.r; Q1.set(cos(a) * R1, min(b.y, HT * T.y * .8) + 3 * sin(t * .9 + b.a * 3), sin(a) * R1);
      const e2 = st.str ? smooth(0, 3.2, st.sT - 1.2 * b.w) : 0; if (e2 > 0) { const s = b.s + st.sT * 34 + max(0, st.sT - 4) * 22 * max(0, st.sT - 4) * .5; let Xp = b.X, Yp = b.Y + 3; // round it, whatever it is, and close up again after
        const rho = 4.6 * exp(-(s * s) / 900); let bd = 1e9, cx = 0, cy = 0, cr = 0; for (const k of GAP) { const gx = k[0], q = hypot(Xp - gx, Yp - k[1]) - k[3]; if (q < bd) { bd = q; cx = gx; cy = k[1]; cr = k[3]; } } const l = max(.05, hypot(Xp - cx, Yp - cy)), nl = sqrt(l * l + (rho + cr * exp(-(s * s) / 900)) ** 2); Xp = cx + (Xp - cx) / l * nl; Yp = max(1.2, cy + (Yp - cy) / l * nl); { const cx_ = Xp, cy_ = Yp - cam_.position.y, rr = max(.1, hypot(cx_, cy_)), nr = 11 * smooth(-70, -45, s) * (1 - smooth(-30, -5, s)); if (rr < nr) { Xp = cx_ / rr * nr; Yp = max(1.5, cam_.position.y + cy_ / rr * nr); } } const far = smooth(40, 700, s); Xp *= 1 - .4 * far; Yp += far * 150;
        Q2.copy(st.fw).multiplyScalar(s).addScaledVector(st.rt, Xp); Q2.y += Yp; Q1.lerp(Q2, e2); if (s > 1200) sc = 0; else sc *= 1 + far * 2.5; }
      Q0.lerp(Q1, e1); D.copy(Q0).sub(b.p); if (dt > 0 && D.lengthSq() > 1e-6) b.v.lerp(D.normalize(), 1 - exp(-dt * 6)); b.p.copy(Q0); Zc.copy(b.v).normalize().negate(); D.set(0, 1, 0).cross(Zc).normalize(); X.crossVectors(Zc, D); M.makeBasis(D, X, Zc); if (b.k && e1 < .5) { q_.setFromRotationMatrix(M); M.makeBasis(D.set(nz, 0, -nx), X.set(nx, 0, nz), Y.set(0, -1, 0)); M.makeRotationFromQuaternion(q_.slerp(p_.setFromRotationMatrix(M), 1 - smooth(.03, .5, e1))); } M.scale(s_.setScalar(mix(.62 * Math.pow(T.x, .8), sc, e1) + 1e-4)); M.setPosition(Q0); birds.setMatrixAt(i, M); }
    birds.instanceMatrix.needsUpdate = true; flapK.value = smooth(.2, .26, g); }

  // ---- the dog and the ball
  const HOME = V(-9.4, 0, 5.4), REST = V(-3.0, .85, 7.0); let yaw0 = 0, tall = 0; const BP = V(), BV = V(), LAND = V(), roll = new THREE.Quaternion(), RQ = new THREE.Quaternion(), wasB = V();
  const face = (d, x, y, z, k = 1) => { // look at something
    mouthless.set(3.2, 6.4, 0).applyMatrix4(d.B.value[2]).applyMatrix4(d.m.matrixWorld); const dx = x - mouthless.x, dy = y - mouthless.y, dz = z - mouthless.z, ya = atan2(-dz, dx) - d.m.rotation.y, yy = atan2(sin(ya), cos(ya)); return [clamp(yy, -1.5, 1.5) * k, clamp(atan2(dy, hypot(dx, dz)), -.7, .9) * k]; }, mouthless = V();
  const tune = f => { const S_ = C.sound; if (S_?.on && S_.c) f(S_, S_.c.currentTime); };
  const thud = (v, f = 150) => tune((S_, c) => { S_.tone(f, c, .12, .10 * v, 'sine', S_.master, .004, .1); S_.hiss(c, .05, .05 * v, 900, 'lowpass', 1, .004); });
  function hound(dt, t, s) { const d = dog, P = d.P; st.bt += dt; let tgt = W1, rate = 5, wag = .10 * max(0, sin(t * .7)) * sin(t * 7), lookK = 1; const br = .012 * sin(t * 1.9);
    lerpP(W1, UPRIGHT, LIE, st.chin); d.m.position.copy(HOME); d.m.rotation.y = yaw0; d.m.scale.setScalar(1); BP.copy(REST); let lx = 0, ly = 13, lz = 0;
    if (!st.fin) { if (st.lt > 0 && !st.nud) { st.lt -= dt; st.chinT = 0; lx = LOOK.x; ly = LOOK.y; lz = LOOK.z; W1[8] = .36; } 
      if (st.sh > .1) wag = .42 * st.sh * sin(t * 13);
      st.chinT = max(0, st.chinT - dt); st.chin += ((st.chinT > 0 ? 1 : 0) - st.chin) * (1 - exp(-dt * 1.6));
      if (st.nud) { const k = st.nT += dt; st.chinT = 0; // push it over, and round it comes
        const pu = smooth(0, .4, k) * (1 - smooth(.62, 1.1, k)); W1[4] -= .62 * pu; W1[5] += .15 * pu; W1[3] -= .10 * pu; W1[8] = .3; wag = .5 * sin(t * 13) * smooth(.8, 1.6, k);
        if (k > .5) { const u_ = min(1, (k - .5) / 3.6), e = 1 - Math.pow(1 - u_, 1.8), a0 = atan2(REST.z, REST.x), r0 = hypot(REST.x, REST.z), th = a0 - TAU * (e < .06 ? e * e * 8.3 : e), r = r0 - 1.9 * smooth(0, .12, e) + 1.9 * smooth(.80, 1, e); BP.set(cos(th) * r, .85, sin(th) * r); lx = BP.x; ly = .8; lz = BP.z; if (u_ >= 1) { st.nud = 0; st.chinT = 5.5; } } else { lx = REST.x; ly = .8; lz = REST.z; } }
      if (st.you > 0) { const k = 6.4 - (st.you -= dt), on = smooth(1.2, 1.8, k) * (1 - smooth(5.0, 5.8, k)); st.chinT = 0; if (k < 1.15) { lx = cam_.position.x; ly = cam_.position.y; lz = cam_.position.z; W1[8] = .3; } else { lx = 0; ly = 12; lz = 0; } W1[7] = .36 * smooth(.25, .6, k) * (1 - smooth(1.0, 1.4, k)) + on * .13 * sin((k - 1.6) * 3.1 + .9); W1[4] -= .10 * on; W1[8] -= .34 * on; if (st.you < .1) st.chinT = 4; } }
    else { const f = st.fin += dt, right = st.rt2, fwd = st.fw2; wag = 0; st.chin = 0;
      const pu = smooth(0, .4, f) * (1 - smooth(.62, 1.1, f)); W1[4] -= .62 * pu; W1[5] += .15 * pu; W1[8] = .3;
      // this time it doesn't come back
      const k1 = smooth(.5, 1.5, f); BP.set(mix(REST.x, .1, k1), .85, mix(REST.z, -1.2, k1)); ball[0].visible = f < 1.7 || f > T0;
      if (f > 1.6 && f < T0) W1[7] = .42 * smooth(2.0, 2.4, f) * (1 - smooth(3.4, 3.8, f)); const up = smooth(3.3, 4.2, f); lerpP(W2, W1, STAND, up); W2[8] = .3; W2[9] = .35 * up; tgt = W2; rate = 14;
      if (f > T0) { const h = f - T0; trail.visible = h < 5.2; arc.k.value.set(clamp((h - 3.1) / 2) , min(1, h / 3.5)); if (h < .1) { arc.a.value.set(.6 * right.x, 11.5, .6 * right.z); arc.b.value.copy(LAND); } }
      if (f > T0) { const h = f - T0, u_ = min(1, h / 3.5), o = V(.6 * right.x, 11.5, .6 * right.z); BP.copy(o).lerp(LAND, u_); BP.y = mix(o.y, LAND.y, u_) + 4 * 62 * u_ * (1 - u_); if (u_ >= 1) { const q = h - 3.5; for (const [a, b, H_] of [[0, .8, 9], [.8, 1.35, 4], [1.35, 1.7, 1.2]]) if (q >= a && q < b) { const w = (q - a) / (b - a); BP.y += 4 * H_ * w * (1 - w); } BP.addScaledVector(BV, 22 * (1 - exp(-q * 1.1))); BP.y = max(BP.y, dip(T, BP.x, BP.z) + 1); } lx = BP.x; ly = BP.y; lz = BP.z; }
      // out a little way, and then he looks back
      const st1 = clamp((f - T0 - 1.5) / 1.1), a0 = atan2(HOME.z, HOME.x), aL = atan2(LAND.z, LAND.x); let da = atan2(sin(aL - a0), cos(aL - a0)); const run = max(0, f - T0 - 5.0), R0 = 19.5, L0 = 13 + abs(da) * R0; const go_ = st1 * mix(7, 2.5, tall) + (run < .5 ? run * run * 56 : run * 56 - 14); const at_ = (l, o) => { const l1 = 13; if (l < l1) { const k = l / l1, r = mix(hypot(HOME.x, HOME.z), R0, smooth(0, 1, k)), a = a0 + da * .25 * k; return o.set(cos(a) * r, 0, sin(a) * r); } const l2 = L0 * 1 - l1 - 13 * 0; if (l < l1 + abs(da) * .75 * R0) { const a = a0 + da * .25 + Math.sign(da) * (l - l1) / R0; return o.set(cos(a) * R0, 0, sin(a) * R0); } const l3 = l - l1 - abs(da) * .75 * R0; o.set(cos(aL) * (R0 + l3), 0, sin(aL) * (R0 + l3)); return o; };
      const end = 13 + abs(da) * .75 * R0 + hypot(LAND.x, LAND.z) + 16 - R0; let l = go_, back = 0; if (l > end) { back = l - end; l = end - max(0, back - 26) * .8; } at_(l, D); at_(l + 1.5, X); D.y = dip(T, D.x, D.z); d.m.position.copy(D); let yaw = atan2(-(X.z - D.z), X.x - D.x); { const w = atan2(sin(yaw - yaw0), cos(yaw - yaw0)); yaw = yaw0 + (st1 > 0 ? w * smooth(0, .5, st1) : 0); } if (back > 0) yaw += PI * smooth(4, 26, back); st.yaw = yaw; d.m.rotation.y = yaw; const dc = d.m.position.distanceTo(cam_.position); d.m.scale.setScalar(1 + smooth(60, 260, dc) * .7);
      const mv = (st1 > 0 && st1 < 1 ? .55 : 0) + smooth(0, .5, run); if (mv > 0) { gallop(st.ph += dt * (run > 0 ? 13.5 : 9), W1); lerpP(W2, W2, W1, min(1, mv)); rate = 40; }
      if (st1 >= 1 && run <= 0) { lx = 0; ly = 12; lz = 0; W2[8] = .2; } if (run > 0 && back < 22) lookK = .25; if (back > 22) { st.has = 1; lookK = 0; }
      wag = run > 0 ? 0 : .28 * sin(t * 12) * smooth(4.2, 5, f);
      if (f > T0 && !st.t1) { st.t1 = 1; tune((S_, c) => { S_.hiss(c, .7, .16, 420, 'bandpass', .8, .12, 1500); }); } if (f > T0 + 3.5 && !st.t2) { st.t2 = 1; thud(.7, 120); }
      if (f > T0 + 3.0 && !st.t3) { st.t3 = 1; C.say("Go on, then.", '', 3.2, true); } if (back > 60 && !st.t4) { st.t4 = 1; D.copy(d.m.position).project(cam_); C.go(null, { x: clamp(D.x * .5 + .5), y: clamp(D.y * .5 + .5) }); } }
    d.m.updateMatrixWorld(); const [yw, pt] = face(d, lx, ly, lz, lookK * (1 - st.chin)); for (let q = 0; q < P.length; q++) { let v = tgt[q]; if (q === 6) v += yw; if (q === 5) v += pt * .55; if (q === 3) v += br; if (q === 4) v += pt * .25; if (q === 12) { P[q] = wag; continue; } P[q] += (v - P[q]) * (1 - exp(-dt * rate)); } pose(P, d.B.value);
    if (st.has) mouth(d, BP); const bs = st.fin ? max(1, BP.distanceTo(cam_.position) / 58) : 1; ball[0].scale.setScalar(st.has ? d.m.scale.x : bs); D.copy(BP).sub(wasB); const rl = D.length(); if (rl > 1e-4 && rl < 30) { X.set(D.z, 0, -D.x).normalize(); RQ.setFromAxisAngle(X, rl / .85); roll.premultiply(RQ); } wasB.copy(BP); ball[0].quaternion.copy(roll); ball[0].position.copy(BP); if (rl > 3) wasB.copy(BP); }
  const T0 = 4.5;
  // the same dog, a good while ago. There was somebody to throw it
  function whelp(dt) { const d = pup, k = (st.pt = (st.pt + dt) % 6.4), P = d.P, B = ball[1].position; let x, z, ry = .35, g_ = 0, look = [0, 13, 0]; const away = smooth(2.1, 3.3, k), home = smooth(3.9, 5.5, k), a = away * (1 - home); x = mix(.2, -12.6, a); z = mix(3.8, -6.5, a); if (k > 2.1 && k < 3.4) { ry = PI + .85; g_ = 1; } else if (k >= 3.4 && k < 3.9) { ry = PI + .85 - 2.9 * smooth(3.4, 3.9, k); g_ = .3; } else if (k >= 3.9 && k < 5.5) { ry = .85 - 1.75; g_ = 1; }
    d.m.position.set(x, 0, z); d.m.rotation.y = ry; d.m.scale.setScalar(.56); if (g_) gallop(st.pt * 17, W1); lerpP(W2, STAND, W1, g_); W2[8] = .3; W2[9] = .7; W2[12] = .9 * sin(st.pt * 19); if (!g_) { W2[1] = .25 * abs(sin(st.pt * 8)) * step_(k < 2.1); W2[2] = .10; W2[19] = W2[22] = .1; }
    ball[1].visible = k > 1.78 && k < 5.8; if (k < 1.7 || k >= 5.8) B.set(0, 9, -1); else if (k < 3.5) { const q = (k - 1.7) / 1.8, seg = [[0, .42, 5], [.42, .75, 2.6], [.75, 1, 1]]; B.set(mix(-.5, -14.2, q), .85, mix(-1, -8.2, q)); for (const [a_, b_, h] of seg) if (q >= a_ && q < b_) { const w = (q - a_) / (b_ - a_); B.y += 4 * h * w * (1 - w); } B.y += mix(8, 0, min(1, q / .3)); look = [B.x, B.y, B.z]; }
    d.m.updateMatrixWorld(); const [yw, pt] = g_ ? [0, 0] : face(d, ...look); W2[6] = yw; W2[5] += pt * .7; W2[4] += pt * .4; for (let q = 0; q < P.length; q++) P[q] += (W2[q] - P[q]) * (1 - exp(-dt * 18)); pose(P, d.B.value, 1.22); d.m.updateMatrixWorld(); if (k >= 3.5 && k < 5.8) mouth(d, B); }
  const step_ = b => b ? 1 : 0;
  const dawnPal = [0x2a1c33, 0x6a4a68, 0xc58a80, 0xf6cfa2, 0xfff6de].map(h => V((h >> 16) / 255, (h >> 8 & 255) / 255, (h & 255) / 255));
  function finale() { if (st.fin) return; st.fin = 1e-4; st.nud = 0; st.has = 0; st.fw2 = V(-sin(st.az), 0, -cos(st.az)); st.rt2 = V(cos(st.az), 0, -sin(st.az)); const hh = Math.tan(cam_.fov * PI / 360) * cam_.aspect; LAND.copy(st.rt2).multiplyScalar(min(74, 177 * hh * .56)).addScaledVector(st.fw2, 140); LAND.y = dip(T, LAND.x, LAND.z) + 1; BV.copy(LAND).setY(0).normalize(); st.t1 = st.t2 = st.t3 = st.t4 = 0; st.ph = 0; }
  const nudge = () => { if (st.nud || st.fin) return; if (st.g > .965) return finale(); st.nud = 1; st.nT = 0; thud(.5); };

  // ---- things that answer. None of them has got used to it yet
  const LOOK = V(), HIT = V(), CH = V(-13.04, 0, -.06), CHX = V(-.218, 0, -.976).normalize(), NOTES = [523.3, 587.3, 659.3, 784, 880, 1046.5, 1174.7, 1318.5], heed = (p, s = 2.4) => { LOOK.copy(p); st.lt = s; };
  const swing = h => { st.eat = 1; const a = h?.c ? (h.p.x - h.c.x) * cos(st.az) - (h.p.z - h.c.z) * sin(st.az) : 0, w = a > .3 ? -1 : a < -.3 ? 1 : st.sx > 0 ? -1 : 1; st.sv = clamp(st.sv + w * 2.3, -2.6, 2.6); st.shT = 6.5; st.am = 0; if (!st.nud) st.chinT = 0; tune((S_, c) => { for (let i = 0; i < 4; i++) { S_.hiss(c + i * 1.5 + .02, .22, .035 / (1 + i * .5), 1350 - 180 * (i % 2), 'bandpass', 14, .08, 1050); } S_.tone(233, c, .7, .05, 'triangle', S_.master, .004, .65); }); };
  const glimpse = () => { st.eat = 1; st.peek = 1.7; heed(D.set(0, 11, 0), 3); tune((S_, c) => { for (const [f, a] of [[293.7, 0], [370, .16], [440, .34], [587.3, .55]]) S_.tone(f, c + a, 2.2, .028, 'sine', S_.lp || S_.master, .25, 1.6); }); };
  const leanBack = () => { st.eat = 1; if (st.ch) return; st.ch = 1e-3; heed(D.set(-9.5, 9.5, -.6), 3.6); tune((S_, c) => { for (let i = 0; i < 9; i++) S_.hiss(c + .05 + i * (.055 + .008 * i), .035, .05, 620 + 55 * i, 'bandpass', 9, .006); }); C.later(1.0, () => { if (C.cur() === R && st.ch && !st.fin) C.voice.once('legs', "All four legs on the floor."); }); };
  const chink = p => { st.eat = 1; const i = POTS.indexOf(p); p.t = 0; p.amp = 1; for (const o of POTS) if (o !== p && T.z < .3 && o.h === p.h && abs(o.x - p.x) < 3.8 && o.z === p.z && o.t > .5) { o.t = -.10; o.amp = .22; } for (const o of POTS) if (o.uM === p.uM) o.gone = 0; p.uM.value.set(p.i, 0, 0, 0); p.gone = 3.4; heed(p.c, 1.8); const f = NOTES[(i * 3) % 8] * (p.k === 'pan' || p.k === 'jug' ? .5 : 1); tune((S_, c) => { S_.tone(f, c, .9, .055, 'sine', S_.lp || S_.master, .002, .85); S_.tone(f * 2.76, c, .35, .022, 'sine', S_.lp || S_.master, .002, .33); S_.hiss(c, .03, .05, 3200, 'bandpass', 2, .002); S_.hiss(c + .36, .04, .05, 1500, 'bandpass', 2, .002); }); };
  const morning = () => { st.eat = 1; if (st.wn > 1) return; st.wn = 4.2; heed(win[0].position, 3.4); C.later(.5, () => { if (C.cur() === R) C.sound?.bird?.(4); }); };
  const pat = () => { st.eat = 1; if (st.you > 1) return; st.you = 6.4; st.lt = 0; st.shT = min(st.shT, 0); for (const a of [.45, .8, 1.9, 2.3, 2.7, 3.2, 3.8]) C.later(a, () => { if (C.cur() === R && st.you > 0) thud(.35, 105); }); };
  const push = () => { st.eat = 1; nudge(); };
  const scare = h => { if (st.bt_ > 0) return true; let n = 0; const U_ = loose.value; U_.set(-9, -9, -9, 0); for (const b of BIRDS) b.k = 0; for (; n < 3; n++) { let best = -1, bd = 13; BIRDS.forEach((b, i) => { const d = b.p.distanceTo(h.p); if (b.vis && !b.k && st.g < b.off - .005 && d < bd) { bd = d; best = i; } }); if (best < 0) break; BIRDS[best].k = 1; U_.setComponent(n, best); } if (!n) return false; st.eat = 1; st.bt_ = 6.4; st.scP.copy(h.p); heed(h.p, 1.2); C.sound?.flutter?.(); return true; };
  const ON = () => true, SPOTS = [{ p: V(0, 8.5, 0), r: 4.6, f: glimpse, last: 1 }, { p: V(), r: 3, f: swing }, { p: V(-10.9, 6.0, -.6), r: 4.3, f: leanBack }, { p: V(), r: 3.0, f: pat }, { p: V(), r: 1.4, f: push }, { p: V(), r: 4, f: morning }, { p: V(), r: 2.5, f: pat }, ...POTS.map(p => ({ p: p.c, r: () => p.r, f: () => chink(p) }))], NONE = [], some = [];
  const things = () => { if (st.fin || st.g > .965) return NONE; SPOTS[1].p.copy(lamp[0].position).y += .8; SPOTS[1].r = 2.9 * lamp[0].scale.x; SPOTS[3].p.set(HOME.x + 2.2 * cos(yaw0), 3.2, HOME.z - 2.2 * sin(yaw0)); SPOTS[6].p.set(HOME.x - 3.2 * cos(yaw0), 1.6, HOME.z + 3.2 * sin(yaw0)); SPOTS[4].p.copy(ball[0].position); SPOTS[5].p.copy(win[0].position).y += 4.7 * win[0].scale.y; SPOTS[5].r = win[0].visible ? 4.4 * win[0].scale.x : 0; some.length = 0; for (const o of SPOTS) if ((typeof o.r === 'function' ? o.r() : o.r) > 0) some.push(o); return some; };
  const poke = h => { if (st.fin || st.g > .965) return true; if (!h.sky && st.g < .24 && h.p.y > 7.8 && h.p.y < HT * T.y - .4 && scare(h)) C.touch.ring(h.p, 9); else if (!h.sky && !st.nud && h.z < 200) heed(h.p, 1.6); return true; };
  function fiddle(dt) { const k = C.calm ? .45 : 1; st.eat = 0;
    st.sv += (-4.4 * st.sx - .42 * st.sv) * dt; st.sx += st.sv * dt; st.shT -= dt; const pk = st.you > 0 && st.you < 5.4 && st.you > .9; st.sh += ((st.shT > 0 || pk ? 1 : 0) - st.sh) * (1 - exp(-dt * (st.shT > 0 ? 5 : pk ? 2.6 : 1.3))); if (st.shT < -5 && abs(st.sx) + abs(st.sv) < .02) st.sx = st.sv = 0; st.sw_ = st.sx * k;
    if (st.peek > 0) st.peek -= dt; for (const p of POTS) { if (p.t < 9) p.t += dt * (C.calm ? .7 : 1); if (p.gone > 0) { p.gone -= dt; p.uM.value.y = p.gone > 0 && p.gone < 3.25 ? 1 : 0; } }
    if (st.ch) { const c = st.ch += dt, up = .33 * smooth(0, .9, c) + .012 * sin(c * 5.5) * smooth(.7, 1.1, c), f = max(0, c - 3.0), a = c < 3 ? up : f < .30 ? max(0, .33 * (1 - (f / .30) ** 2)) : .035 * max(0, sin((f - .30) * 26)) * exp(-(f - .30) * 7); if (f >= .30 && !st.chK) { st.chK = 1; thud(1, 165); tune((S_, t) => { S_.hiss(t, .05, .12, 1300, 'bandpass', 1.5, .002); S_.hiss(t + .12, .04, .05, 1300, 'bandpass', 1.5, .002); }); } chair.quaternion.setFromAxisAngle(CHX, -a); chair.position.copy(CH).sub(D.copy(CH).applyQuaternion(chair.quaternion)); if (c > 4.4) { st.ch = 0; st.chK = 0; chair.position.set(0, 0, 0); chair.quaternion.identity(); } }
    if (st.wn > 0) st.wn = max(0, st.wn - dt); st.wk = smooth(0, .7, 4.2 - st.wn) * smooth(0, 1.6, st.wn); winT.value.x = st.wk;
    if (st.bt_ > 0) { st.bt_ -= dt; const b = 6.4 - st.bt_; st.bk = smooth(0, 1.0, b) * (1 - smooth(4.6, 6.3, b)); loose.value.w = smooth(.02, .3, st.bk); if (st.bt_ <= 0) { st.bk = 0; for (const o of BIRDS) o.k = 0; loose.value.set(-9, -9, -9, 0); } } }

  // on a phone he lies nearer in, nose to it
  const frame = () => { tall = smooth(1.1, .7, cam_.aspect); HOME.set(mix(-9.4, -5.6, tall), 0, mix(5.4, 9.4, tall)); REST.set(mix(-3.0, 1.6, tall), .85, mix(7.0, 7.6, tall)); yaw0 = .62 * tall; To.x = mix(1.25, 1.6, tall); };
  return { own: true, press: 'look', show: 130, touch: things, poke,
    enter() { frame(); for (const p of POTS) { p.t = 9; p.gone = 0; p.uM.value.set(-9, 0, 0, 0); } for (const b of BIRDS) b.k = 0; loose.value.set(-9, -9, -9, 0); chair.position.set(0, 0, 0); chair.quaternion.identity(); sil.value.w = 0; winT.value.x = 0; dress(To, 1); Object.assign(st, { eat: 0, sx: 0, sv: 0, sw_: 0, shT: 0, sh: 0, peek: 0, lt: 0, you: 0, am: 0, aa: 0, an: 14, ch: 0, chK: 0, wn: 0, wk: 0, bt_: 0, bk: 0, scP: st.scP || V(), g: 0, az: 0, open: 0, hold: 0, bt: 0, nud: 0, nT: 0, fin: 0, chin: 0, chinT: 0, has: 0, ph: 0, pt: 0, yaw: 0, still: 0, push: 0, sw: 0, rise: 0, str: 0, sT: 0, wait: 0, n1: 0, n2: 0, daw: 0 }); frames = 0; u.uFog.value = 0; u.uWob.value = 1.4; u.uPig.value = .85; wasB.copy(REST); ball[0].visible = true; trail.visible = false; st.rt_ = st.fk = st.held = 0; dog.P.splice(0, 25, ...UPRIGHT); },
    step(dt, hero, t, s) {
      const au = s.auto > .5, calm = C.calm ? .5 : 1, bs_ = mix(.08, .42, tall); if (!st.fin && !st.nud) frame();
      // ---- what you do
      if (!st.fin) {
        if (s.tap && !st.eat) nudge();
        // walk at it and you go round it
        if (!st.sw && !au && s.y < -.22) st.push += -s.y * dt * 1.4; else if (!st.sw) st.push = max(0, st.push - dt); if (st.push > 1) { st.push = 0; st.sw = 1e-3; st.sd = s.x > .05 ? -1 : 1; st.a0 = st.az; }
        if (st.sw) { const p0 = smooth(0, 1, st.sw); st.sw += dt / 3.1 * calm; const p1 = smooth(0, 1, min(1, st.sw)); st.az += st.sd * PI * (p1 - p0); st.g = min(1, st.g + dt * .016); if (st.sw >= 1) st.sw = 0; }
        if (au) { const home = Math.round(st.az / TAU) * TAU; if (!st.sw) st.az += (home + .26 * calm * sin(t * .13) - st.az) * (1 - exp(-dt * .5)); } else st.az -= Math.sign(s.x) * max(0, abs(s.x) - .12) * dt * .7 * calm;
        st.rise += ((au ? 0 : max(0, s.y)) - st.rise) * (1 - exp(-dt * 1.5));
        const quiet = !au && !s.held && abs(s.x) < .06 && abs(s.y) < .06; st.still = quiet ? st.still + dt : max(0, st.still - dt * 2); const g0 = st.g, w = (a, b) => smooth(a, a + .03, g0) * (1 - smooth(b - .03, b, g0));
        const tg = max(s.held ? 1 : 0, st.peek > 0 ? .85 : 0, au ? .36 * w(.15, .25) + .40 * w(.49, .585) + .14 * w(.88, .96) : .30 * smooth(1.5, 4, st.still) * (1 - smooth(9, 11, st.still)), st.sw ? .20 * sin(PI * min(1, st.sw)) : 0); st.hold += (tg - st.hold) * (1 - exp(-dt * (tg > st.hold ? st.peek > 0 ? 2.4 : 1.1 : 2)));
        if (s.held) st.held += dt; st.g = min(1, st.g + dt / 66 * (au || st.held > 18 ? 1 : 1 - .75 * st.hold));
        if (!st.n1 && t > 8.5 && st.g < .14) { st.n1 = 1; nudge(); } if (!st.n2 && st.g > .40) { st.n2 = 1; nudge(); }
        if (st.g >= .999) { st.wait += dt; if (st.wait > 3) finale(); }
      } else { const f = st.fin; st.hold += ((f > T0 - 1.1 && f < T0 + .2 ? .16 : 0) - st.hold) * (1 - exp(-dt * 3)); st.daw = smooth(1.6, 7.5, f); if (st.rise > 0) st.rise = max(0, st.rise - dt); }
      fiddle(dt); st.open = st.force ?? st.hold; U.uBeat.value = st.open;
      // ---- how big it's got
      const g = st.g, dw = st.daw;
      T.x = exp(key(g, [[0, bs_], [.10, bs_ + .10], [.34, 2.0], [.55, 3.6], [.75, 4.5], [1, 4.55]])); T.y = exp(key(g, [[0, 0], [.10, .06], [.34, 1.0], [.55, 1.6], [1, 1.8]])); T.z = key(g, [[0, 0], [.32, 0], [.58, 1], [1, 1]]); T.w = st.wet ?? key(g, [[0, 0], [.42, 0], [.50, 1], [.60, 1], [.655, 0]]); rain.visible = T.w > .01;
      S.set(key(g, [[0, 0], [.78, 0], [.90, 1]]) * (1 - dw), key(g, [[0, 0], [.34, 0], [.46, 1], [.60, 1], [.70, .22], [.85, 0]]), key(g, [[0, 0], [.58, .15], [.70, 1], [.80, .7], [.88, 0]]) * (1 - dw), dw);
      let i = 1; while (i < PAL.length - 1 && g > PAL[i][0]) i++; const k = smooth(PAL[i - 1][0], PAL[i][0], g); for (let j = 0; j < 5; j++) u.uPal.value[j].copy(PAL[i - 1][1][j]).lerp(PAL[i][1][j], k).lerp(dawnPal[j], dw);
      dress(T, 0); fly(dt, g, t); hound(dt, t, s);
      if (T.w > .1 && (st.rt_ -= dt) < 0) { st.rt_ = .45; tune((S_, c) => S_.hiss(c, 1.1, .035 * T.w, 2600, 'bandpass', .5, .4)); } if (st.str && !st.fk) { st.fk = 1; C.sound?.flock?.(); } whelp(dt);
      // the lamp's still up there on its flex
      const far = T.x - 1, L = X.set(2.9 + far * key(g, [[0, 4.4], [.80, 4.4], [.97, .9], [1, .9]]), 14.0 + key(g, [[0, 0], [.34, 30], [.58, 250], [.74, 235], [.92, 215], [1, 190]]), -5 - far * 13.5), sc = 1 + far * .40, up_ = max(1, mix(HT * T.y, 2600, T.z) - L.y), dx = 2.3 * sc * st.sw_, tl = atan2(dx, up_); L.x += dx * cos(st.az); L.z -= dx * sin(st.az); L.y += up_ * (1 - cos(tl)); Y.set(sin(st.az), 0, cos(st.az)); lamp[0].quaternion.setFromAxisAngle(Y, tl); cord[0].quaternion.copy(lamp[0].quaternion); lamp[0].position.copy(L); lamp[0].scale.setScalar(sc); cord[0].position.copy(L).add(Y.set(0, 3 * sc, 0).applyQuaternion(cord[0].quaternion)); cord[0].scale.set(1, max(1, up_ - 3 * sc), 1); { // from the lamp, if it's the lamp that's doing it. If it's him you touched, then wherever puts the hand on his head
        const h = HAND[1] / 15.4, w = HAND[0] * silK.value.x * (1 + .35 * h); let a = atan2(-L.x, -L.z), n = 14.5; if (st.you > 0) { D.set(3.0, 7.0, 0).applyMatrix4(dog.B.value[3]).applyMatrix4(dog.m.matrixWorld); const r = max(5, hypot(D.x, D.z)); st.aa = atan2(D.x, D.z) + Math.asin(min(.95, w / r)) + .10 * calm * sin((6.4 - st.you - 1.6) * 3.1); st.an = clamp(sqrt(max(1, r * r - w * w)) / max(.1, h - D.y / 15.4), 9, 16.8); st.am = 1; } else if (st.sh < .02) st.am = 0; if (st.am) { a = st.aa; n = st.an; }
        sil.value.set(sin(a), cos(a), n, st.sh * (st.fin ? max(0, 1 - st.fin * 2) : 1)); if (st.sh > .3 && st.shT > .5 && !st.fin && !st.you) { LOOK.set(sin(a) * n * .8, 0, cos(a) * n * .8); st.lt = max(st.lt, .3); } } lamp[1].position.set(2.9, 14, -5); cord[1].position.set(2.9, 17, -5); cord[1].scale.set(1, 9, 1);
      const d = L.length(), dy = max(S.z, dw); R.light(0, L, [1, .86, .62], 2.4, 20 + d * 1.1, .35 * (1 - T.z)); R.light(1, D.set(-14 * cos(st.az) + 34 * sin(st.az), 24, 34 * cos(st.az) + 14 * sin(st.az)), [.72, .82, 1], .9, 50, 0); R.light(3, D.set(sin(st.az) * 3.5, 6.5, cos(st.az) * 3.5), [1, .60, .20], 2.2 * (1 - .7 * dy), 8, 0); { const wk = st.wk * (1 - dy); R.light(2, D.set(420 * wk, 900 - 520 * wk, 300 - 900 * wk), [1, .97 - .10 * wk, .9 - .28 * wk], 1.6 * dy + 1.15 * wk, 2000, 0); } U.uAmb.value = mix(.18, .45, max(dy, T.z * .5)); U.uAmbC.value.set(.82, .9, 1); u.uFogC.value.set(.62, .70, .74).lerp(D.set(.12, .17, .36), S.x).lerp(D.set(.92, .74, .66), dw); u.uFog.value = .00045 * T.z; u.uNight.value = max(S.x, 1 - smooth(.1, .4, g));
    },
    view(cam, dt) { const g = st.g, f = st.fin, port = max(1, 1.12 / cam.aspect), pf = smooth(T0, T0 + 5, f), dd = 37 - 4 * min(1, st.push) - 3 * sin(PI * min(1, st.sw)), ey = key(g, [[0, 12.5], [.3, 12], [.7, 14.5], [1, 9]]) + 12 * st.rise + 9 * pf, ty = key(g, [[0, 6.6], [.3, 7.4], [.7, 9], [1, 9.6]]) + .5 * pf;
      cam.position.set(sin(st.az) * dd, ey, cos(st.az) * dd); cam.up.set(0, 1, 0); cam.fov = min(74, 2 * Math.atan(Math.tan(47 * PI / 360) * min(port, 1.9)) * 180 / PI); cam.lookAt(cos(st.az) * 5 * pf, ty, -sin(st.az) * 5 * pf); if (st.cam) st.cam(cam); cam_ = cam; },
    shadow() { remember(cam_); bend(cam_); const d = max(8, R.L[0].p.length()); return { at: V(0, 4, 0), fov: min(120, 2 * Math.atan(30 / d) * 180 / PI), near: max(1, d - 40), far: d + 60 }; } };
}
