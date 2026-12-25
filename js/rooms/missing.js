// A kitchen with somebody's place still kept in it.
import * as THREE from '../lib/three.module.js';
import { NOISE, U } from '../ink.js';
import { Build, V, rnd, curve } from '../build.js';
import { at, mat, bird, BIRD_FLAP } from '../kit.js';
const PI = Math.PI, TAU = PI * 2, E = (x, y, z) => new THREE.Euler(x, y, z), v4 = (...a) => new THREE.Vector4(...a);
const { sin, cos, exp, sqrt, abs, min, max, atan2, hypot } = Math;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;

// ---- the shape. Nobody says what it's the shape of. x, y, z, how round
const GAP = (() => { const K = [[-2.05, 15.55, .7, 1.4], [-1.35, 13.95, .6, 1.25], [-.2, 12.35, .3, 2.2], [.85, 10.6, 0, 2.75], [.95, 8.6, -.2, 2.6], [.5, 6.7, -.1, 2.3], [-.15, 5, .1, 2.15], [-.45, 3.3, .2, 1.95], [-.2, 1.95, .1, 1.6], [.45, 1.05, 0, 1.15]], P = new THREE.CatmullRomCurve3(K.map(k => V(k[0], k[1], k[2]))), W = new THREE.CatmullRomCurve3(K.map((k, i) => V(k[3], i, 0))), n = 15; return Array.from({ length: n }, (_, i) => { const t = i / (n - 1), p = P.getPoint(t); return [p.x, p.y, p.z, W.getPoint(t).x]; }); })();
const NB = GAP.length;

// ---- the room, which won't stay put. One surface: floor, then up the walls.
// uRoomT: how far the walls have gone, how high, how much of it is country now, wet
const HX = 17, HZ = 14, HT = 19.5;
const WORLD = `
float hil(float a){float v=exp(-pow((a+1.45)*1.9,2.));return (.52+.24*sin(a*2.+.6)+.15*sin(a*5.+2.)+.08*sin(a*11.+.4)+.03*sin(a*23.))*(1.-.62*v);}
float dip(vec2 p){float r=length(p);return uRoomT.z*(-74.*smoothstep(44.,460.,r)+smoothstep(80.,420.,r)*(10.*sin(p.x*.0113+1.)*sin(p.y*.0131+2.)+5.*sin(p.x*.027+p.y*.019)));}
vec3 Wd(vec2 q,float f,float h){float m=uRoomT.z;vec2 d=normalize(q+1e-6);float R=mix(length(q),17.,m);vec2 b=d*R*f*uRoomT.x;float y=dip(b),a=atan(q.y,q.x);
  return vec3(b*(1.+.72*h*m),y+mix(h*${HT}*uRoomT.y,pow(h,1.3)*hil(a)*3.*uRoomT.x,m)).xzy;}
`;
const hil = a => { const v = exp(-Math.pow((a + 1.45) * 1.9, 2)); return (.52 + .24 * sin(a * 2 + .6) + .15 * sin(a * 5 + 2) + .08 * sin(a * 11 + .4) + .03 * sin(a * 23)) * (1 - .62 * v); };
const ss = (a, b, x) => smooth(a, b, x);
const dip = (T, x, z) => { const r = hypot(x, z); return T.z * (-74 * ss(44, 460, r) + ss(80, 420, r) * (10 * sin(x * .0113 + 1) * sin(z * .0131 + 2) + 5 * sin(x * .027 + z * .019))); };
const Wd = (T, qx, qz, f, h, o) => { const m = T.z, l = hypot(qx, qz) + 1e-6, R = mix(l, 17, m) * f * T.x / l, x = qx * R, z = qz * R, k = 1 + .72 * h * m; return o.set(x * k, dip(T, x, z) + mix(h * HT * T.y, Math.pow(h, 1.3) * hil(atan2(qz, qx)) * 3 * T.x, m), z * k); };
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
float Z(vec2 p){float z=texture(gA,S(p)).z;return z<=0.?1e5:z;}
void main(){vec2 th=(vUv-.5)*vec2(uAsp,1.);float z0=texture(gA,vUv).z;
  // nearer than it is: nothing happens to you
  if(z0>0.&&z0<uL.x-.6){oA=texture(gA,vUv);oB=texture(gB,vUv);oC=texture(gC,vUv);return;}
  // how far outside the shape this is, and which way is out
  float kk=uL.y,sw=0.;vec2 n=vec2(0.);for(int i=0;i<${NB};i++){vec2 d=th-uG[i].xy;float l=length(d)+1e-5,e=exp(-min(60.,max(-60.,(l-uG[i].z)/kk)));sw+=e;n+=d/l*e;}
  float sd=-kk*log(sw);n/=sw;n/=max(length(n),.35);float w=uL.z,op=uL.w,d=sd-op;
  // inside this line the light has been the long way round, and it's late
  if(d<0.){float disp=sd>0.?w*w/(w+sd):w*w/(max(w+sd,0.)+w*.28)*1.28;disp=min(disp,w*w/(w+max(sd,0.))+max(0.,-sd)*3.);vec2 p=(th-n*disp)/uM.w;p=clamp(p,vec2(-.5*uAsp,-.5)+.002,vec2(.5*uAsp,.5)-.002);
    vec4 A=texture(hA,S(p));oA=vec4(A.xyz,A.w+4.);oB=texture(hB,S(p));oC=texture(hC,S(p));float c=smoothstep(-.012,-.085,sd);float c2=smoothstep(-.040,-.078,sd);oB.r=mix(oB.r,.5,c2);oB.g=mix(oB.g,.53,c);oB.a=mix(oB.a,0.,c2);oB.b*=1.-c2;oC.rgb=mix(oC.rgb,vec3(1.),c2);if(c2>.95)oA=vec4(.5,.5,uL.x,4.5);return;}
  float W=w+op;vec2 al=n*W*W/(W+d);float kp=0.;vec2 best=th-al;const int N=22;
  for(int i=1;i<=N;i++){float k=float(i)/float(N);k=1.-(1.-k)*(1.-k);if(i==N)k=.9999;vec2 p=th-al*k;float zs=Z(p),zr=uL.x/(1.-k);if(zs<uL.x-.6)continue;
    if(zs<=zr*1.0005){if(zr-zs<zs*.35+2.){float lo=kp,hi=k;for(int j=0;j<5;j++){float c=(lo+hi)*.5;if(Z(th-al*c)<=uL.x/(1.-c))hi=c;else lo=c;}best=th-al*hi;break;}}else best=p;kp=k;}
  vec2 uv=S(best);oA=texture(gA,uv);oB=texture(gB,uv);oC=texture(gC,uv);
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
const boneM = Array.from({ length: NBONE }, () => new THREE.Matrix4());
function pose(P, out) { const e = new THREE.Euler(), R_ = new THREE.Matrix4(), A = new THREE.Matrix4(), B = new THREE.Matrix4(); const rot = b => { const l = (b - 9) % 3; switch (b) { case 0: return e.set(0, 0, P[2]); case 1: return e.set(0, 0, P[3]); case 2: return e.set(0, P[6] * .5, P[4], 'YZX'); case 3: return e.set(P[7], P[6] * .5, P[5], 'YZX'); case 4: return e.set(P[8] * .6, 0, P[8]); case 5: return e.set(-P[8] * .6, 0, P[8]); case 6: return e.set(0, P[12] * .6, -P[9], 'YZX'); case 7: return e.set(0, P[12] * .5, -P[10], 'YZX'); case 8: return e.set(0, P[12] * .4, -P[11], 'YZX'); default: return e.set(0, 0, P[13 + (b - 9)]); } };
  for (let b = 0; b < NBONE; b++) { const [, pa, x, y, z] = BONES[b]; R_.makeRotationFromEuler(rot(b)); e.order = 'XYZ'; A.makeTranslation(x + (b ? 0 : P[0]), y + (b ? 0 : P[1]), z).multiply(R_).multiply(B.makeTranslation(-x, -y, -z)); if (pa < 0) boneM[b].copy(A); else boneM[b].multiplyMatrices(boneM[pa], A); out[b].copy(boneM[b]); } }
const DOG = { vhead: `uniform mat4 uBone[${NBONE}];`, vobj: `{float a=floor(k.z+.5),b2=floor(a/32.),b1=a-b2*32.;mat4 B=uBone[int(b1)]*(1.-k.w)+uBone[int(b2)]*k.w;p=(B*vec4(p,1.)).xyz;n=normalize(mat3(B)*n);}` };

export const info = { lights: 3, lens: LENS };
export const print = [0x141722, 0x33405a, 0x74828e, 0xd8c79e, 0xfdf4d9];
export const band = { bpm: 52, lute: .8, sparse: .7, wet: .6 };
export const says = [["Mind the dog."], ["He won't move. Go round."]];

export const surf = {
  // floor, then fields
  150: `float m=uRoomT.z;vec2 q=uv/4.+.5;vec2 c=floor(q),f=fract(q)-.5;float ck=mod(c.x+c.y,2.);float h=h21(c+17.3);float ins=max(abs(f.x),abs(f.y));
    float al0=mix(.90,.40,ck)-.10*h+.06*(vn(uv*3.)-.5);float al1=.60+.38*h21(c+3.1);alb=mix(al0,al1,smoothstep(.25,.8,m));
    pig=mix(mix(vec3(1.,.93,.80),vec3(.80,.42,.26),ck),h<.3?vec3(.96,.80,.36):h<.6?vec3(.62,.76,.36):h<.85?vec3(.42,.62,.34):vec3(.80,.60,.38),smoothstep(.25,.8,m));pa=.8;
    ink=line(.5-ins,.022/(1.+m*3.))*mix(.9,.7,m);float an=h*6.;hp=vP;hd=normalize(mix(vec3(.62,.2,.75),vec3(cos(an),.15,sin(an)),m));sp=mix(5.4,6.4,m);
    if(m>.1){float near=smoothstep(90.,18.,vZ);ink=max(ink,m*strokes(dot(vP.xz,vec2(cos(an),sin(an))),dot(vP.xz,vec2(-sin(an),cos(an))),.34,9.,h*7.)*.55*(1.-near));float tf=vn(vec2(vP.x*1.7,vP.z*.8));ink=max(ink,m*near*smoothstep(.80,.84,tf)*.8);}`,
  // wall: tiles to the height of your hip, paper above. Then hills
  151: `if(dot(vN,uCam-vP)<0.)discard;float m=uRoomT.z;vec2 q=uv/vec2(4.,3.5);vec2 c=floor(q),f=fract(q)-.5;float h=h21(c+5.);float lo=step(uv.y,7.);float ins=max(abs(f.x),abs(f.y));
    float st=line(abs(fract(uv.x*.5)-.5)-.44,.02);alb=mix(.80-.05*st,.95-.08*h,lo);pig=mix(vec3(.62,.72,.66),vec3(1.,.95,.84),lo);pa=.55;ink=max(line(.5-ins,.03)*lo*.8,max(line(abs(uv.y-7.),.10),line(abs(uv.y-7.7),.06)));hp=vP;
    float w=smoothstep(.2,.8,m);float al1=mix(.62+.3*h,.66-.2*uv.y/19.5,smoothstep(8.,12.,uv.y));alb=mix(alb,al1,w);pig=mix(pig,h<.35?vec3(.92,.80,.40):h<.7?vec3(.55,.70,.36):vec3(.45,.60,.42),w);pa=mix(pa,.8,w);ink*=mix(1.,lo*.7,w);hd=normalize(mix(vec3(.6,.75,.2),vec3(cos(h*6.),.7,sin(h*6.)),w));`,
  // ceiling, then sky
  152: `float m=smoothstep(.12,.7,uRoomT.z);vec3 d=normalize(vP-uCam);float el=d.y;float cr=abs(fbm(uv*.22+3.)-.5);alb=.80*(1.-m);ink=line(cr,.006)*.7*(1.-m)*step(.4,vn(uv*.15));hp=vP;hs=1.-m;lineS=1.-m;pig=mix(vec3(1.,.95,.85),vec3(.78,.88,.96),m);pa=.4;
    float day=uRoomU.z,nt=uRoomU.x,cl=uRoomU.y,dawn=uRoomU.w;vec2 cp=d.xz/(abs(el)+.22);float n=fbm(cp*1.4+vec2(uTime*.02,0.))+.35*fbm(cp*4.);
    float tone=mix(.36,.97-.45*smoothstep(0.,.75,el),day);float edge=.98-.50*cl;float cm=smoothstep(edge,edge+.02,n);tone=mix(tone,mix(1.0,.30,cl*(1.-day)),cm*step(.02,cl));
    ink=max(ink,m*(line(abs(n-edge),.006)*.8*step(.02,cl)*smoothstep(.02,.12,el)));tone=mix(tone,.15+.30*exp(-max(0.,el)*7.),nt);tone=mix(tone,1.02-.5*smoothstep(0.,.8,el),dawn);
    if(nt>.01){float la=asin(clamp(d.y,-1.,1.)),lo=atan(d.z,d.x)+uTime*.012;vec2 s=vec2(lo*9.,la*11.);vec2 c=floor(s);vec2 o=.2+.6*h22(c);float mm=h21(c+5.);float dd=length((fract(s)-o)*vec2(cos(la)*1.2,1.));float R=.02+.10*mm*mm;float star=smoothstep(R,R*.5,dd)*nt*step(.35,mm)*smoothstep(-.02,.05,el);emis=star*2.2;pig=mix(pig,vec3(1.,.93,.72),star);}
    lift=tone*m;chk=0.;`,
  // enamel and glaze
  153: `alb=.92-.10*vn(vO.xy*2.);spec=.6;pig=vec3(1.,.95,.86);pa=.3;hs=.9;`,
  // a sheepdog: black, with the white where you'd want it
  155: `vec3 o=vO;float az=abs(o.z);float fz=.10*(vn(o.xy*7.+o.z*5.)-.5)+.05*(vn(o.xy*17.)-.5);float nk=dot(o.xy-vec2(1.6,4.75),vec2(.68,.73));
    float wh=step(4.02+fz,o.x)*step(5.2,o.y);wh=max(wh,step(3.0,o.x)*step(6.0,o.y)*step(az,.13+fz*.6+.10*smoothstep(3.7,4.1,o.x)));wh=max(wh,step(.25+fz,nk)*step(nk,1.05+fz)*step(1.1,o.x)*step(o.x,3.2));wh=max(wh,step(1.05,o.x)*step(o.y,4.3+fz*2.)*step(.2,1.2-az)*step(3.35,o.y+o.x));wh=max(wh,step(.3,o.x)*step(o.y,2.75+fz*2.));wh=max(wh,step(o.x,-1.)*step(o.y,1.15+fz*2.));wh=max(wh,step(o.x,-5.55+fz*3.));
    alb=mix(.17,.98,wh);pig=mix(vec3(.62,.70,.95),vec3(1.,.96,.88),wh);pa=.5;hs=mix(.35,.8,wh);sp=3.6;wrapL=.25;hd=normalize(vec3(.75,.55,.35));lineS=.9;
    float ey=length((o-vec3(3.78,6.78,sign(o.z)*.47))*vec3(1.,1.1,.6));if(ey<.13){alb=.02;hs=0.;emis=step(length(o.xy-vec2(3.81,6.83)),.042)*1.2;}if(o.x>4.93&&o.y>6.12){alb=.03;hs=0.;}
    float mo=line(abs(o.y-6.03+.06*(o.x-4.2)),.012)*step(3.9,o.x)*step(o.x,4.95);ink=max(mo*.9,.55*line(abs(fract(dot(o,vec3(2.6,1.9,1.2))+vn(o.xy*4.)*1.2)-.5),.05)*step(.45,vn(o.xy*6.+3.)));if(wh<.5)ink=-.5*line(abs(fract(dot(o,vec3(2.2,2.4,1.2))+vn(o.xy*3.)*1.4)-.5),.05)*step(.5,vn(o.xy*5.+9.));`,
  154: `alb=.62;pig=vec3(.70,.80,.72);pa=.7;emis=step(.5,vK.z)*2.6;if(vK.z>.5){pig=vec3(1.,.90,.62);hs=0.;lineS=.4;}spec=.5;`,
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
  G.dog = dogShape(Q.low ? .17 : .115);
  G.ball = one(b => b.geo(new THREE.SphereGeometry(.85, 28, 20), null, 154));
  return G;
}

// where everything is by the time you've been here a while
const key = (g, K) => { for (let i = 1; i < K.length; i++) if (g <= K[i][0]) return mix(K[i - 1][1], K[i][1], smooth(K[i - 1][0], K[i][0], g)); return K[K.length - 1][1]; };
const PAL = [[0, print], [.30, [0x17202c, 0x3a5064, 0x80939a, 0xcfd2c2, 0xfaf5e2]], [.55, [0x16222b, 0x3b5866, 0x83a0a6, 0xc8d3c8, 0xf5f4e6]], [.72, [0x1f2a1c, 0x4d7050, 0x98b26a, 0xecd98f, 0xfff8da]], [.80, [0x261f2c, 0x5d5470, 0xb88a78, 0xf0c98e, 0xfff2d2]], [.90, [0x0b1026, 0x1c2b5c, 0x40589c, 0x9fb0cc, 0xfdf5da]], [1, [0x0b1026, 0x1c2b5c, 0x40589c, 0x9fb0cc, 0xfdf5da]]].map(([g, p]) => [g, p.map(h => V((h >> 16) / 255, (h >> 8 & 255) / 255, (h & 255) / 255))]);

export function make(C, R, G) {
  const { U, u, I } = C, D = V(), X = V(), Y = V(), M = new THREE.Matrix4();
  const T = v4(1, 1, 0, 0), S = v4(0, 0, 0, 0), To = v4(1.25, 1.1, 0, 0), So = v4(0, 0, 0, 0), now = { uRoomT: { value: T }, uRoomU: { value: S } }, then = { uRoomT: { value: To }, uRoomU: { value: So } };
  const old = new THREE.Scene();
  const GROUND = { kinds: [150, 151], noShadow: 0, vhead: WORLD, vobj: `{vec2 q=position.xz;float wall=step(150.5,vK.x),f=min(position.y,1.),h=max(position.y-1.,0.);p=Wd(q,f,h);vec2 t=abs(abs(q.x)-${HX}.)<.01?vec2(0.,1.):vec2(1.,0.);vec3 a=Wd(q+t*.05,f,h)-p;float f0=max(f,.0004);if(wall<.5)a=Wd(q+t*.05,f0,0.)-Wd(q,f0,0.);vec3 b_=wall>.5?Wd(q,1.,h+.02)-p:Wd(q,f0*1.02,0.)-Wd(q,f0,0.);n=normalize(cross(a,b_));vec3 want=wall>.5&&uRoomT.z<.5?vec3(-q.x,0.,-q.y):vec3(0.,1.,0.);if(dot(n,want)<0.)n=-n;}` };
  const SKY = { kinds: [152], noShadow: 1, fog: 0, vhead: WORLD, vobj: `{vec2 q=position.xz;float f=position.y,m=uRoomT.z;vec2 b=q*f*uRoomT.x;vec3 box=vec3(b.x,${HT}*uRoomT.y,b.y);float e=(1.-f)*1.5708-.10;vec2 d=normalize(q+vec2(1e-5,0.));p=mix(box,vec3(d.x*cos(e),sin(e),d.y*cos(e))*3300.,m*m);n=vec3(0.,-1.,0.);}` };
  const both = (g, o, layer = 0) => [R.add(g, { ...o, uniforms: now }, layer), R.add(g, { ...o, uniforms: then }, layer, old)];
  both(G.ground, GROUND, 1); both(G.sky, SKY, 1);
  const NEAR = { vhead: LEAN, vobj: `p=lean(p);` };
  both(G.table, { kinds: [1], ...NEAR }); both(G.chair, { kinds: [1], ...NEAR });
  const lamp = both(G.lamp, { kinds: [154], noShadow: 1 }, 1), cord = both(G.cord, { kinds: [3], RIBBON: 1, ribbon: 1.6, noShadow: 1 }, 1), ball = both(G.ball, { kinds: [154] });

  const bones = { value: Array.from({ length: NBONE }, () => new THREE.Matrix4()) }, dog = R.add(G.dog, { kinds: [155], ...DOG, uniforms: { ...now, uBone: bones } }, 0), P = LIE.slice();
  const st = R.st = { LIE, UPRIGHT, STAND, CROUCH, gallop, g: 0, az: 0, open: 0, hold: 0, T, S };
  const oldG = Object.assign(I.g.clone(), {}); let frames = 0;
  // the kitchen as it was, seen from the same place. It only gets drawn every few frames, the way you remember things
  function remember(cam) {
    const r = I.r; if (oldG.width !== I.g.width || oldG.height !== I.g.height) { oldG.setSize(I.g.width, I.g.height); frames = 0; }
    if (frames++ % (C.Q.low ? 4 : 2)) return;
    const L = U.uLP.value.map(v => v.clone()), K = U.uLC.value.map(v => v.clone()), am = U.uAmb.value, ac = U.uAmbC.value.clone();
    U.uLP.value[0].set(4, 12, -4, 26); U.uLC.value[0].set(1, .86, .60, 2.2); U.uLP.value[1].set(-10, 22, 30, 60); U.uLC.value[1].set(1, .9, .7, .9); U.uLC.value[2].set(0, 0, 0, 0); U.uAmb.value = .30; U.uAmbC.value.set(1, .9, .75); U.uShOn.value = 0;
    cam2.position.copy(cam.position); cam2.quaternion.copy(cam.quaternion); cam2.aspect = cam.aspect; cam2.fov = 2 * Math.atan(Math.tan(cam.fov * PI / 360) * WIDE) * 180 / PI; cam2.updateProjectionMatrix(); cam2.updateMatrixWorld(); r.setClearColor(0, 0); cam2.layers.set(0); cam2.layers.enable(1); r.setRenderTarget(oldG); r.render(old, cam2);
    U.uLP.value.forEach((v, i) => v.copy(L[i])); U.uLC.value.forEach((v, i) => v.copy(K[i])); U.uAmb.value = am; U.uAmbC.value.copy(ac);
  }
  const cam2 = new THREE.PerspectiveCamera(60, 1, .3, 4000), WIDE = 1.5;
  function bend(cam) { const h = 2 * Math.tan(cam.fov * PI / 360), zz = -D.set(0, 8.5, 0).applyMatrix4(cam.matrixWorldInverse).z;
    GAP.forEach((b, i) => { X.set(b[0], b[1], b[2]).applyMatrix4(cam.matrixWorldInverse); const s = 1 / (-X.z * h); LU.uG.value[i].set(X.x * s, X.y * s, b[3] * s, 0); }); const s = 1 / (zz * h);
    LU.uL.value.set(zz, .9 * s, 3.5 * s, (.2 + 17 * st.open) * s); LU.uM.value.set(0, 0, 0, WIDE); LU.uAsp.value = cam.aspect; ['A', 'B', 'C'].forEach((k, i) => { LU['h' + k].value = oldG.textures[i]; }); }
  let cam_ = C.cam;
  return { own: true, press: 'look', show: 110,
    enter() { st.g = 0; st.az = 0; st.open = 0; frames = 0; u.uFog.value = 0; u.uWob.value = 1.4; },
    step(dt, hero, t, s) {
      if (!st.still) st.g = min(1, st.g + dt / 74); const g = st.g;
      T.x = exp(key(g, [[0, 0], [.10, .10], [.34, 2.0], [.55, 3.6], [.75, 4.5], [1, 4.55]])); T.y = exp(key(g, [[0, 0], [.10, .06], [.34, 1.0], [.55, 1.6], [1, 1.8]])); T.z = key(g, [[0, 0], [.32, 0], [.58, 1], [1, 1]]);
      S.set(key(g, [[0, 0], [.78, 0], [.90, 1]]), key(g, [[0, 0], [.34, 0], [.46, 1], [.60, 1], [.70, .35], [.85, 0]]), key(g, [[0, 0], [.58, .15], [.70, 1], [.80, .7], [.88, 0]]), 0);
      let i = 1; while (i < PAL.length - 1 && g > PAL[i][0]) i++; const k = smooth(PAL[i - 1][0], PAL[i][0], g); for (let j = 0; j < 5; j++) u.uPal.value[j].copy(PAL[i - 1][1][j]).lerp(PAL[i][1][j], k);
      st.hold += ((s.held ? 1 : 0) - st.hold) * (1 - exp(-dt * 1.6)); st.open = st.force ?? st.hold; st.az += dt * (s.auto ? .02 : -s.x * .7);
      // the lamp
      const far = T.x - 1, L = X.set(3.2 + far * 1.2, 14.0 + key(g, [[0, 0], [.34, 34], [.58, 330], [.74, 760], [.92, 200], [1, 120]]), -5 - far * 13.5), sc = 1 + far * .42; lamp[0].position.copy(L); lamp[0].scale.setScalar(sc); cord[0].position.copy(L).add(Y.set(0, 3 * sc, 0)); cord[0].scale.set(1, max(1, mix(HT * T.y, 2600, T.z) - L.y - 3 * sc), 1); lamp[1].position.set(3.2, 14, -5); cord[1].position.set(3.2, 17, -5); cord[1].scale.set(1, 9, 1);
      const pz = st.pose ? st.pose(P) : LIE; for (let j = 0; j < P.length; j++) P[j] = pz[j]; pose(P, bones.value); dog.position.set(-1.8, 0, 9); 
      ball[0].position.set(2.6, .85, 9); ball[1].position.set(2.6, .85, 9);
      const d = L.length(); R.light(0, L, [1, .86, .62], 2.4, 20 + d * 1.1, .35 * (1 - T.z)); R.light(1, D.set(-14 * cos(st.az) + 34 * sin(st.az), 24, 34 * cos(st.az)), [.72, .82, 1], .55, 50, 0); R.light(2, D.set(0, 900, 300), [1, .97, .9], 1.6 * S.z, 2000, 0); U.uAmb.value = mix(.10, .45, max(S.z, T.z * .5)); U.uAmbC.value.set(.82, .9, 1); u.uFogC.value.set(.62, .70, .74).lerp(D.set(.12, .17, .36), S.x); u.uFog.value = .00045 * T.z; u.uNight.value = max(S.x, 1 - smooth(.1, .4, g));
    },
    view(cam) { const g = st.g, port = max(1, 1.12 / cam.aspect), dd = 37, ey = key(g, [[0, 12.5], [.3, 12], [.7, 14.5], [1, 9]]), ty = key(g, [[0, 7.6], [.3, 8], [.7, 8.8], [1, 10]]); cam.position.set(sin(st.az) * dd, ey, cos(st.az) * dd); cam.up.set(0, 1, 0); cam.fov = min(74, 2 * Math.atan(Math.tan(47 * PI / 360) * min(port, 1.9)) * 180 / PI); cam.lookAt(0, ty, 0); if (st.cam) st.cam(cam); cam_ = cam; },
    shadow() { remember(cam_); bend(cam_); const d = max(8, R.L[0].p.length()); return { at: V(0, 4, 0), fov: min(120, 2 * Math.atan(30 / d) * 180 / PI), near: max(1, d - 40), far: d + 60 }; } };
}
