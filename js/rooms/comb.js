// Comb It. 1967. A woman with her eyes shut, listening to something. It's her hair.
// Every strand's a string: it's got a note, it bends when a tooth catches it, and it shivers for exactly as long as you can hear it.
import * as THREE from '../lib/three.module.js';
import { V } from '../build.js';

const PI = Math.PI, TAU = PI * 2, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, angle = a => Math.atan2(Math.sin(a), Math.cos(a));
const v2 = (x = 0, y = 0) => new THREE.Vector2(x, y), v4 = (x = 0, y = 0, z = 0, w = 0) => new THREE.Vector4(x, y, z, w), hex = h => [(h >> 16) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];

const UN = { uCbPic: { value: null }, uCbMode: { value: v4() } };
export const info = { lights: 1, draw: poster, hand: { id: 'comb', u: UN } };
export const print = [0x2b0f4d, 0x8a2f8f, 0xff5a3c, 0xffc24d, 0xfff0c4];
// the room keeps time by itself, so the tune goes on with the sound off. There's nothing left for the band to do
export const band = { bpm: 96, beats: 7, wet: .5, cut: 15000, tune() { } };
export const says = [["Go on, comb it."], ["It's got in a state again."]];
export const surf = {};

// ---- colour. All the colours in a set are equally light, and next door to something they fight with, so the edges hum
const lch = (L, c, h) => { h *= PI / 180; const go = c => { const a = c * Math.cos(h), b = c * Math.sin(h), l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3; return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s]; }; let v = go(c); for (let i = 0; i < 24 && v.some(x => x < -.001 || x > 1.001); i++) v = go(c *= .95); return v.map(x => { x = clamp(x); return x < .0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - .055; }); };
const SETS = [ // what it's like before you've done anything, and then after each tangle, and then the lot
  { ground: lch(.24, .12, 296), hues: [[.47, .13, 300], [.50, .13, 322], [.47, .13, 282], [.50, .12, 262], [.53, .11, 238], [.50, .13, 342]] },
  { ground: lch(.25, .12, 298), hues: [[.62, .19, 12], [.60, .21, 350], [.57, .20, 325], [.53, .19, 300], [.55, .15, 270], [.60, .11, 235]] },
  { ground: lch(.25, .12, 300), hues: [[.70, .19, 45], [.67, .21, 20], [.63, .23, 358], [.58, .21, 322], [.55, .20, 292], [.62, .13, 245]] },
  { ground: lch(.25, .12, 300), hues: [[.72, .19, 48], [.69, .20, 18], [.65, .25, 355], [.62, .20, 305], [.65, .15, 250], [.70, .13, 185]] },
];
const LITE = hex(0xfff3cc), SKIN = hex(0xffe9c0), SHADE = hex(0xff9f8a), PLUM = hex(0x4a1262), LID = hex(0x37a9c6), LIP = hex(0xe02f63), LIP2 = hex(0xff5468), AMBER = hex(0xffb52e);

// ---- the flow. The parting's a spring, every curl's a whirlpool with a plughole in it, and her face is a pebble in the stream.
// Hair goes where the water would. x, y, how much goes down it, how hard it spins
const CURLS = {
  wide: [[.86, -.34, .16, -.92], [.56, -1.02, .08, .52], [1.42, .55, .11, .55], [1.0, 1.25, .08, .3]],
  tall: [[.50, -.70, .15, -.80], [.62, .92, .13, .62], [.30, -1.30, .08, .45], [1.3, .1, .08, -.3]],
};
const RA = .40, SX = .80;
export class Flow {
  constructor(N, M) { this.N = N; this.M = M; this.rest = new Float32Array(N * M * 4); this.arc = new Float32Array(N * M); this.P = new Float64Array(96 * 4); this.o = [0, 0, 0]; this.n = 0; }
  plan(list) { this.curls = list.flatMap(([x, y, q, g]) => [{ x0: x / SX, y0: y, q, g }, { x0: -x / SX, y0: y, q, g: -g }]).map((c, i) => ({ ...c, x: c.x0, y: c.y0, k: 1, i })); this.poles(); this.part(); }
  // everything that pushes the water about, and its reflection in the pebble
  poles() { const P = this.P; let n = 0, cr = 0, ci = 0; const put = (x, y, r, i) => { P[n * 4] = x; P[n * 4 + 1] = y; P[n * 4 + 2] = r; P[n * 4 + 3] = i; n++; }, add = (x, y, r, i) => { put(x, y, r, i); const d = RA * RA / (x * x + y * y); put(x * d, y * d, r, -i); cr -= r; ci += i; };
    add(0, RA + .004, 1, 0); for (const c of this.curls) add(c.x, c.y, -c.q, -c.g * c.k); put(0, 0, cr, ci); this.n = n; }
  vel(x, y, o) { const P = this.P, n = this.n * 4; let a = 0, b = 0; for (let k = 0; k < n; k += 4) { const dx = x - P[k], dy = y - P[k + 1], q = 1 / (dx * dx + dy * dy + 1e-9), r = P[k + 2], i = P[k + 3]; a += (r * dx + i * dy) * q; b -= (i * dx - r * dy) * q; } const l = Math.sqrt(a * a + b * b) + 1e-9; o[0] = a / l; o[1] = b / l; o[2] = l; }
  // follow the water from the parting until it goes down a plughole, or off the page. put: write it down
  run(th, put, at, dq) { const M = this.M, C = this.curls, o = this.o, R = this.rest, A = this.arc; let x = Math.cos(th) * .02, y = RA + .004 + Math.sin(th) * .02, s = 0, gone = -1;
    for (let j = 0; j < M; j++) {
      let r = 9, w = 0; for (const c of C) { const dx = x - c.x, dy = y - c.y, d = dx * dx + dy * dy; if (d < r) { r = d; w = c.i; } } r = Math.sqrt(r); if (gone < 0 && r < .011) { gone = w; if (!put) return gone; }
      this.vel(x, y, o); const ux = o[0], uy = o[1];
      if (put) { const k = (at + j) * 4; R[k] = x * SX; R[k + 1] = y; R[k + 2] = .5 * dq / o[2] * SX / Math.hypot(ux * SX, uy); A[at + j] = s; }
      if (gone >= 0) { x += ux * 2e-5; y += uy * 2e-5; continue; }
      const h = Math.min(.016 + r * .17, .085, .012 + s * .3); // short steps where it's tight
      this.vel(x + ux * h * .5, y + uy * h * .5, o); const bx = o[0], by = o[1]; this.vel(x + bx * h * .5, y + by * h * .5, o); const cx = o[0], cy = o[1]; this.vel(x + cx * h, y + cy * h, o);
      const gx = (ux + 2 * bx + 2 * cx + o[0]) / 6 * h, gy = (uy + 2 * by + 2 * cy + o[1]) / 6 * h; x += gx; y += gy; s += Math.hypot(gx * SX, gy);
    }
    return gone < 0 ? 100 + (x < 0 ? 0 : 1) + (y < 0 ? 2 : 0) : gone; }
  // the angles at the scalp where one curl's share stops and the next one's starts. Everybody gets the same number of strands for ever after
  part() { const n = 300; let was = -1; this.cuts = [0]; const kind = []; for (let i = 0; i <= n; i++) { const th = clamp(i / n, .0005, .9995) * PI, k = this.run(th, 0); if (i && k !== was) { let a = clamp((i - 1) / n, .0005, 1) * PI, b = th; for (let j = 0; j < 12; j++) { const m = (a + b) / 2; if (this.run(m, 0) === was) a = m; else b = m; } this.cuts.push((a + b) / 2); kind.push(was); } was = k; } kind.push(was); this.cuts.push(PI); this.kind = kind; this.step_ = this.cuts.map(() => .001); this.way = this.cuts.map(() => 0);
    const m = kind.length, w = kind.map((_, i) => (this.cuts[i + 1] - this.cuts[i]) / PI * this.N), c = w.map(v => Math.max(1, Math.floor(v))); let left = this.N - c.reduce((a, b) => a + b, 0); while (left > 0) { let b = 0; for (let i = 1; i < m; i++) if (w[i] - c[i] > w[b] - c[b]) b = i; c[b]++; left--; } while (left < 0) { let b = 0; for (let i = 1; i < m; i++) if (c[i] > c[b]) b = i; c[b]--; left++; } this.share = c; this.goes = []; kind.forEach((k, i) => { for (let j = 0; j < c[i]; j++) this.goes.push(k); }); }
  // those angles drift as the curls breathe. Keep a finger on each of them, so no strand ever has to jump from one curl to another
  mind() { for (let i = 1; i < this.cuts.length - 1; i++) { const side = this.run(this.cuts[i], 0) === this.kind[i - 1] ? 1 : -1; this.step_[i] = clamp(side === this.way[i] ? this.step_[i] * 1.4 : this.step_[i] * .5, .00012, .02); this.way[i] = side; this.cuts[i] = clamp(this.cuts[i] + side * this.step_[i], this.cuts[i - 1] + .002, this.cuts[i + 1] - .002); } }
  lay(from, by) { const { cuts, share, M } = this; let i = 0; for (let b = 0; b < share.length; b++) for (let j = 0; j < share[b]; j++, i++) if (i % by === from) { const d = (cuts[b + 1] - cuts[b]) / share[b]; this.run(cuts[b] + (j + .5) * d, 1, i * M, 2 * d); } }
}
// a smooth line through some points
export const curve = (P, n) => { const N = P.length, o = [], at = i => P[clamp(i, 0, N - 1)]; for (let s = 0; s <= n; s++) { const f = s / n * (N - 1), i = Math.min(N - 2, Math.floor(f)), t = f - i, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), g = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); o.push([g(0), g(1)]); } return o; };
// the front of it, parted in the middle: the inside edge and the outside edge. Some of it's longer on one side
const FRONT = [[[0, .396], [.060, .352], [.150, .272], [.228, .165], [.272, .050], [.288, -.060], [.284, -.180], [.262, -.310], [.250, -.430], [.272, -.550], [.335, -.625], [.400, -.600], [.405, -.535], [.365, -.520]], [[0, .413], [.150, .402], [.262, .322], [.320, .200], [.338, .060], [.342, -.070], [.336, -.200], [.322, -.330], [.322, -.450], [.350, -.550], [.392, -.590], [.412, -.560], [.395, -.530], [.375, -.530]]];

// ---- strings. Two waves running opposite ways along a wire, turned over at each end, losing a bit off the top every time round.
// Near the bridge the wire comes down on a curved bit of bone, just enough to graze it. That's where the sheen comes from: the overtones slide out one after another
export function wire(f, sr, secs, { at = .21, soft = .35, t60 = 4, bright = .86, graze = .03, dip = .02, stiff = 0, one = 0 } = {}) {
  const n = Math.floor(sr * secs), out = new Float32Array(n), per = sr / f, NS = stiff ? 4 : 0, b = .5 * (1 - bright), late = b + NS * (1 + stiff) / (1 - stiff), L = Math.max(4, Math.floor((per - late - .5) / 2)), fr = per - late - 2 * L, ap = (1 - fr) / (1 + fr), g = Math.pow(.001, per / sr / t60), A = new Float64Array(L), B = new Float64Array(L), sx = new Float64Array(8), sy = new Float64Array(8), pk = Math.max(1, at * L), gz = Math.max(2, Math.round(graze * L));
  for (let i = 0; i < L; i++) A[i] = B[i] = (i < pk ? i / pk : (L - i) / (L - pk)) * .5; for (let k = 0; k < Math.round(soft * L * .25); k++) for (const Z of [A, B]) { let a = 0; for (let i = 0; i < L; i++) { const c = Z[i], d = i < L - 1 ? Z[i + 1] : 0; Z[i] = .25 * a + .5 * c + .25 * d; a = c; } }
  let z = 0, ax = 0, ay = 0, p = 0, q = 0, x1 = 0, y1 = 0, m = 0;
  for (let t = 0; t < n; t++) { const r = A[p], e = B[(q + L - 1) % L]; let x = (1 - b) * e + b * z; z = e; for (let k = 0; k < NS; k++) { const y = -stiff * x + sx[k] + stiff * sy[k]; sx[k] = x; sy[k] = y; x = y; } const y = ap * x + ax - ap * ay; ax = x; ay = y; p = (p + 1) % L; A[(p + L - 1) % L] = -y * g; q = (q + L - 1) % L; B[q] = -r;
    for (let i = one ? gz : 1; i <= gz; i++) { const lo = -dip * i * i / (gz * gz), a = (p + i) % L, c = (q + i) % L, u = A[a] + B[c]; if (u < lo) { const d = (lo - u) * .5; A[a] += d; B[c] += d; } }
    const w = r - x1 + .995 * y1; x1 = r; y1 = w; out[t] = w; m = Math.max(m, Math.abs(w)); }
  for (let t = 0; t < n; t++) out[t] *= Math.min(1, (n - t) / (sr * .05)) * Math.min(1, t / 20) / m; return out;
}
// a hand drum. The black patch in the middle of the skin is there to put its overtones in tune, and it does
function skin(sr, secs, f, parts, slide = 0, slap = .2, tone = 2600) { const n = Math.floor(sr * secs), o = new Float32Array(n), ph = parts.map(() => 0); let s = 5, lp = 0, m = 0; for (let t = 0; t < n; t++) { const T = t / sr, k = f * (1 + slide * Math.exp(-T * 14) + (slide ? .22 * ss(.03, .22, T) : 0)); let v = 0; parts.forEach(([r, a, d], i) => { ph[i] += TAU * k * r / sr; v += a * Math.sin(ph[i]) * Math.exp(-T / d); }); s = (s * 16807) % 2147483647; lp += ((s / 1073741823.5 - 1) - lp) * Math.min(1, tone * 6.28 / sr); v += lp * slap * Math.exp(-T * 160); o[t] = v * Math.min(1, t / 24) * Math.min(1, (n - t) / 400); m = Math.max(m, Math.abs(o[t])); } for (let t = 0; t < n; t++) o[t] /= m; return o; }
export const SR = 32000, SA = 110, PITCHES = 23, STEP = [1, 9 / 8, 5 / 4, 3 / 2, 7 / 4], base = p => SA / 2 * STEP[p % 5] * 2 ** Math.floor(p / 5);
export function geo() { const G = { wires: {}, drone: {}, skins: {} };
  for (let p = 0; p < PITCHES; p++) { const f = base(p); G.wires['p' + p] = wire(f, SR, Math.max(1.5, 3.2 - f / 560), { t60: Math.max(2.1, 6.5 - f / 250), stiff: f < 300 ? .3 : 0, bright: f > 700 ? .8 : .86 }); }
  G.drone.pa = wire(165, SR, 5, { t60: 9, graze: .05, bright: .96, dip: .004, one: 1, at: .4, soft: .8, stiff: .5 }); G.drone.sa = wire(220, SR, 5, { t60: 9, graze: .05, bright: .96, dip: .004, one: 1, at: .4, soft: .8, stiff: .5 }); G.drone.low = wire(110, SR, 5, { t60: 9, graze: .045, bright: .95, dip: .004, one: 1, at: .4, soft: .8, stiff: .6 });
  G.skins.na = skin(SR, .5, 330, [[1, .35, .10], [2, 1, .11], [3, .7, .09], [4, .4, .06], [5, .25, .04]], 0, .5, 5200); G.skins.tin = skin(SR, .9, 330, [[1, 1, .30], [2, .5, .22], [3, .16, .10], [4, .06, .06]], 0, .22, 3200); G.skins.ge = skin(SR, .8, 73, [[1, 1, .26], [2.02, .25, .10], [3.1, .1, .05]], .35, .3, 1200); G.skins.te = skin(SR, .16, 420, [[1, .4, .02], [2.3, .3, .015]], 0, 1, 3000);
  return G; }

// ---- the tune. Which eighth, how long for, how far above A. Seven to the bar: three, two, two
const TUNE_A = [[[0, 3, 5 / 4], [3, 2, 3 / 2], [5, 2, 4 / 3]], [[0, 3, 5 / 4], [3, 4, 9 / 8]], [[0, 3, 1], [3, 2, 9 / 8], [5, 2, 5 / 4]], [[0, 6, 3 / 4]], [[0, 3, 5 / 4], [3, 2, 3 / 2], [5, 2, 5 / 3]], [[0, 3, 7 / 4], [3, 4, 3 / 2]], [[0, 3, 4 / 3], [3, 2, 5 / 4], [5, 2, 9 / 8]], [[0, 6, 1]]];
const TUNE_B = [[[0, 3, 3 / 2], [3, 2, 2], [5, 2, 7 / 4]], [[0, 3, 4 / 3], [3, 2, 10 / 9], [5, 2, 4 / 3]], [[0, 3, 5 / 3], [3, 2, 3 / 2], [5, 2, 4 / 3]], [[0, 6, 3 / 2]], [[0, 3, 3 / 2], [3, 2, 2], [5, 2, 9 / 4]], [[0, 3, 16 / 9], [3, 4, 4 / 3]], [[0, 3, 5 / 3], [3, 2, 3 / 2], [5, 2, 4 / 3]], [[0, 3, 5 / 4], [3, 1, 9 / 8], [4, 3, 1]]];
// what the strands are tuned to over each chord, what the organ holds, and where the bass goes
const CHORD = { A: { hair: [1, 9 / 8, 5 / 4, 3 / 2, 7 / 4], organ: [1, 5 / 4, 3 / 2, 7 / 4], bass: [1 / 2, 3 / 4, 7 / 8] }, G: { hair: [1, 10 / 9, 4 / 3, 3 / 2, 16 / 9], organ: [8 / 9, 10 / 9, 4 / 3, 16 / 9], bass: [4 / 9, 2 / 3, 5 / 9] }, D: { hair: [1, 9 / 8, 4 / 3, 5 / 3, 2], organ: [1, 4 / 3, 5 / 3, 2], bass: [2 / 3, 1 / 2, 5 / 9] } };
const TURNS = { A: 'AAAAAAAA', B: 'AGDAAGDA' };

// ---- drawing the hair
const HV = /* glsl */`in float u; in float side; in vec4 aS; in vec2 aR; uniform sampler2D tH,tR; uniform vec4 uEye; uniform vec2 uScr; uniform float uM;
out vec4 vV; out vec4 vR; flat out vec4 vS; out vec2 vP; out vec2 vQ;
vec4 T(sampler2D t,int j){return texelFetch(t,ivec2(clamp(j,0,int(uM)-1),int(aS.w)),0);}
void main(){float f=mix(aR.x,aR.y,u);int j=int(min(floor(f),uM-2.));float t=f-float(j);vec4 a=T(tH,j-1),b=T(tH,j),c=T(tH,j+1),d=T(tH,j+2);
  vec4 p=.5*(2.*b+(c-a)*t+(2.*a-5.*b+4.*c-d)*t*t+(3.*b-a-3.*c+d)*t*t*t);vec2 v=.5*((c-a)+2.*(2.*a-5.*b+4.*c-d)*t+3.*(3.*b-a-3.*c+d)*t*t).xy;vec2 n=normalize(vec2(-v.y,v.x)+1e-9);
  vec4 r=mix(T(tR,j),T(tR,j+1),t);float px=uEye.z*uScr.y*.5,hw=max(0.,mix(b.z,c.z,t))*px,w=hw+1.;mat2 R=mat2(cos(uEye.w),sin(uEye.w),-sin(uEye.w),cos(uEye.w));
  vec2 q=R*(p.xy-uEye.xy)*uEye.z+R*n*side*w/(uScr.y*.5);vV=vec4(side*w,hw,r.z,r.w);vR=vec4(b.w,r.xy,f/(uM-1.));vS=aS;vP=p.xy+n*side*w/px;vQ=v;gl_Position=vec4(q.x*uScr.y/uScr.x,q.y,0.,1.);}`;
const INK = /* glsl */`uniform vec3 uHue[24],uGround,uLite; uniform vec4 uWave[3];
float h1(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float n1(float x){float i=floor(x),f=x-i;f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
// how many tangles have been combed out, as far as this bit of hair knows
int reach(vec2 p,float j){int l=0;for(int i=0;i<3;i++)if(distance(p,uWave[i].xy)+j<uWave[i].z)l++;return l;}`;
const HF = /* glsl */`precision highp float; in vec4 vV; in vec4 vR; flat in vec4 vS; in vec2 vP; in vec2 vQ; uniform float uGap,uT; layout(location=0) out vec4 o;
${INK}
void main(){float w=vV.y,d=abs(vV.x),cov=clamp(w+.5-d,0.,1.);if(w<.5)cov*=w*2.;if(cov<=0.)discard;
  float v=vV.x/max(w,.001),g=clamp(w*.10,.35,2.2)*uGap+max(0.,w-26.)*.05;int l=reach(vP,.05*vS.y);int k=int(mod(vS.x,6.));vec3 c=uHue[l*6+k],c2=uHue[l*6+(k+1)%6];
  // finer hairs, where there's room for them, and finer ones between those
  float lv=log2(max(w,1.)/6.5);if(lv>0.){float f=floor(lv),t=lv-f,n=exp2(f);float x=(v*.5+.5)*n*2.;x+=(n1(vV.z*5.+vS.y*90.+floor(x)*3.)-.5)*.35*step(1.5,n);float a=abs(fract(x*.5)-.5)*2.,b=abs(fract(x)-.5)*2.;float pw=w/n;float la=clamp((1.-a)*pw+.35-.6,0.,1.);la=1.-smoothstep(.2,1.3,(1.-a)*pw*.9);float lb=(1.-smoothstep(.2,1.1,(1.-b)*pw*.45))*smoothstep(.15,1.,t);
    c=mix(c,mix(c,uGround,.55),max(la,lb*.8)*step(.5,lv+.5));
    // when it's as wide as a river it runs like one
    float rv=smoothstep(3.2,4.4,lv);if(rv>0.){float q=floor(x),s=vV.z*9.+h1(q+vS.y*50.)*40.-uT*(.5+.5*h1(q*7.+3.));float z=fract(s),le=smoothstep(0.,.25,z)*smoothstep(1.,.45,z)*step(.55,h1(floor(s)+q*13.));float y=abs(fract(x)-.5)*2.;c=mix(c,c2,rv*smoothstep(-.06,.06,le*.72-y));}}
  // it's lit from inside for as long as you can hear it
  float ring=vR.x,core=sqrt(clamp(ring,0.,1.))*.95*w;c=mix(c,uLite,clamp(core-d+.5,0.,1.)*step(.003,ring));
  c=mix(c,uGround,clamp(d-(w-g)+.5,0.,1.)*smoothstep(1.1,2.8,w));o=vec4(c,1.)*cov;}`;

// ---- drawing everything else: flat shapes, and lines that swell in the middle the way a brush does
const AV = /* glsl */`in vec4 aV,aQ,aC; uniform vec4 uEye; uniform vec2 uScr; out vec3 vV; flat out float vK; out vec4 vC; out vec2 vP;
void main(){float px=uEye.z*uScr.y*.5,hw=aQ.y*px,w=aQ.w<.5?hw+1.:0.;mat2 R=mat2(cos(uEye.w),sin(uEye.w),-sin(uEye.w),cos(uEye.w));vec2 q=R*(aV.xy-uEye.xy)*uEye.z+R*aV.zw*aQ.x*w/(uScr.y*.5);vV=vec3(aQ.x*w,hw,aQ.z);vK=aQ.w;vC=aC;vP=aV.xy;gl_Position=vec4(q.x*uScr.y/uScr.x,q.y,0.,1.);}`;
const DISC = /* glsl */`uniform vec4 uIris; uniform vec3 uDisc; // where the two of them are, how big, how far round they've got
float rings(float r,float px){float n=log2(max(px*.16,1.)),f=floor(n),t=n-f,m=exp2(f);float a=abs(fract(r*m)-.5)*2.,b=abs(fract(r*m*2.)-.5)*2.;float wa=px/m,wb=wa*.5;return max(1.-smoothstep(.2,1.4,(1.-a)*wa*.5),(1.-smoothstep(.2,1.4,(1.-b)*wb*.5))*t);}
vec3 disc(vec2 q,float px){float r=length(q),a=atan(q.y,q.x);vec3 v=vec3(.27,.09,.45);
  // the light on it stays where it is while it goes round
  float s=abs(sin(a*1.+.5+.05*sin(r*40.)));vec3 h=s>.965?uHue[19]:s>.90?uHue[18]:s>.80?uHue[20]:s>.66?uHue[21]:v;v=mix(v,h,step(.40,r)*.92);
  float gap=0.;for(int i=0;i<4;i++)gap=max(gap,1.-smoothstep(.006,.006+1.5/px,abs(r-.40-.12*float(i)-.03*h1(float(i)))));v=mix(v,vec3(.20,.06,.36),max(gap*.9,rings(r*24.,px/24.)*.42*step(.36,r)));
  float e=1.2/px;v=mix(v,vec3(.20,.06,.36),smoothstep(.96-e,.96+e,r));v=mix(v,vec3(1.,.42,.17),smoothstep(.36+e,.36-e,r));v=mix(v,uLite,smoothstep(.31+e,.31-e,r)-smoothstep(.29+e,.29-e,r));
  float a2=a-uDisc.y;vec2 z=r*vec2(cos(a2),sin(a2));v=mix(v,uHue[20],smoothstep(e,-e,max(abs(z.y-.12)-.028,abs(z.x)-.18)));v=mix(v,uLite,smoothstep(e,-e,max(abs(z.y+.13)-.010,abs(z.x)-.15)));v=mix(v,vec3(.20,.06,.36),smoothstep(.085+e,.085-e,r));return v;}`;
const AF = /* glsl */`precision highp float; in vec3 vV; flat in float vK; in vec4 vC; in vec2 vP; uniform vec4 uEye; uniform vec2 uScr; layout(location=0) out vec4 o;
${INK}${DISC}
void main(){if(vK>1.5){bool l=vP.x<0.;vec2 q=(vP-(l?uIris.xy:uIris.zw))/uDisc.x;float px=uDisc.x*uEye.z*uScr.y*.5,r=length(q);vec3 c=mix(disc(q,px),vC.rgb,smoothstep(-.75,.75,(r-1.)*px));o=vec4(c,1.)*vC.a;return;}
  if(vK>.5){o=vec4(vC.rgb,1.)*vC.a;return;}float w=vV.y,d=abs(vV.x),cov=clamp(w+.5-d,0.,1.);if(w<.5)cov*=w*2.;if(vV.z<0.)cov=clamp(1.-d,0.,1.);vec3 c=vC.rgb;if(vV.z>0.){float g=clamp(w*vV.z,.4,w*.5);c=mix(c,uGround,clamp(d-(w-g)+.5,0.,1.));}o=vec4(c,1.)*cov*vC.a;}`;
function poster(lib) { return /* glsl */`layout(location=0) out vec4 o; in vec2 vUv; uniform sampler2D tPaper,uCbPic; uniform vec2 uRes; uniform float uAsp,uPx; uniform vec4 uCbMode;
${lib}
void main(){vec4 pp=texture(tPaper,vUv*vec2(uAsp/1.6,1.)*.98+.005);vec3 c=texture(uCbPic,vUv).rgb;c*=.965+.07*pp.r;o=vec4(c,1.);}`; }

class Art { // a heap of shapes, thrown away and drawn again whenever they've moved
  constructor(nv) { this.nv = nv; this.V = new Float32Array(nv * 4); this.Q = new Float32Array(nv * 4); this.K = new Float32Array(nv * 4); this.I = new Uint32Array(nv * 3); this.n = this.m = 0; this.a = 1; this.x = this.y = 0; this.r = 0; this.s = this.sy = 1; this.co = 1; this.si = 0; }
  clear() { this.n = this.m = 0; this.at(); return this; }
  // draw as if the paper had been moved, turned and shrunk
  at(x = 0, y = 0, r = 0, s = 1, sy = s) { this.x = x; this.y = y; this.s = s; this.sy = sy; this.co = Math.cos(r); this.si = Math.sin(r); return this; }
  v(x, y, nx, ny, side, hw, edge, kind, c) { const k = this.n * 4; if (this.n >= this.nv - 2) return 0; x *= this.s; y *= this.sy; const f = this.sy * this.s < 0 ? -1 : 1; this.V[k] = this.x + x * this.co - y * this.si; this.V[k + 1] = this.y + x * this.si + y * this.co; nx *= Math.sign(this.s); ny *= Math.sign(this.sy); this.V[k + 2] = nx * this.co - ny * this.si; this.V[k + 3] = nx * this.si + ny * this.co; this.Q[k] = side; this.Q[k + 1] = hw * Math.abs(this.sy) * (f ? 1 : 1); this.Q[k + 2] = edge; this.Q[k + 3] = kind; this.K[k] = c[0]; this.K[k + 1] = c[1]; this.K[k + 2] = c[2]; this.K[k + 3] = this.a; return this.n++; }
  tri(a, b, c) { if (this.n >= this.nv - 2) return; const m = this.m; this.I[m] = a; this.I[m + 1] = b; this.I[m + 2] = c; this.m = m + 3; }
  // w: how wide at its fattest, which is pk of the way along. It thins to a and b of that at the ends. edge: outlined, so it can cross itself
  line(P, w, c, { a = .12, b = .12, pk = .5, edge = 0, round = 0 } = {}) { const n = P.length; let p = -1, q = -1; for (let i = 0; i < n; i++) { const A = P[Math.max(0, i - 1)], B = P[Math.min(n - 1, i + 1)], dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, t = i / (n - 1), f = t < pk ? a + (1 - a) * Math.sin(PI / 2 * t / pk) : b + (1 - b) * Math.sin(PI / 2 * (1 - t) / (1 - pk)), hw = w * f / 2, i0 = this.v(P[i][0], P[i][1], -dy / l, dx / l, -1, hw, edge, 0, c), i1 = this.v(P[i][0], P[i][1], -dy / l, dx / l, 1, hw, edge, 0, c); if (i) { this.tri(p, q, i0); this.tri(q, i1, i0); } p = i0; q = i1; } if (round) { this.dot(P[0][0], P[0][1], w * a / 2, c); this.dot(P[n - 1][0], P[n - 1][1], w * b / 2, c); } return this; }
  rim(P, c) { return this.line(P, 0, c, { edge: -1 }); } // takes the jaggedness off an edge
  fan(P, c, kind = 1, rim = 1) { let x = 0, y = 0; for (const p of P) { x += p[0]; y += p[1]; } const o = this.v(x / P.length, y / P.length, 0, 0, 0, 0, 0, kind, c); let l = -1, f = -1; for (const p of P) { const i = this.v(p[0], p[1], 0, 0, 0, 0, 0, kind, c); if (l >= 0) this.tri(o, l, i); else f = i; l = i; } this.tri(o, l, f); if (rim) this.rim(P.concat([P[0]]), c); return this; }
  // everything between two lines
  band(A, B, c, kind = 1, rim = 1) { let p = -1, q = -1; for (let i = 0; i < A.length; i++) { const a = this.v(A[i][0], A[i][1], 0, 0, 0, 0, 0, kind, c), b = this.v(B[i][0], B[i][1], 0, 0, 0, 0, 0, kind, c); if (i) { this.tri(p, q, a); this.tri(q, b, a); } p = a; q = b; } if (rim) { this.rim(A, c); this.rim(B, c); } return this; }
  dot(x, y, r, c, ry = r, n = 20) { const P = []; for (let i = 0; i < n; i++) P.push([x + Math.cos(i / n * TAU) * r, y + Math.sin(i / n * TAU) * ry]); return this.fan(P, c); }
  loop(x, y, r, w, c, ry = r) { const P = []; for (let i = 0; i <= 28; i++) P.push([x + Math.cos(i / 28 * TAU) * r, y + Math.sin(i / 28 * TAU) * ry]); return this.line(P, w, c, { a: 1, b: 1 }); }
  mesh(mat, bin) { const g = this.g = new THREE.BufferGeometry(), D = THREE.DynamicDrawUsage; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3)); for (const [k, a] of [['aV', this.V], ['aQ', this.Q], ['aC', this.K]]) g.setAttribute(k, new THREE.BufferAttribute(a, 4).setUsage(D)); g.setIndex(new THREE.BufferAttribute(this.I, 1).setUsage(D)); g.setDrawRange(0, 0); bin.push(g); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; return m; }
  send() { const g = this.g; for (const k of ['aV', 'aQ', 'aC']) { const a = g.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true; } g.index.clearUpdateRanges(); g.index.addUpdateRange(0, this.m); g.index.needsUpdate = true; g.setDrawRange(0, this.m); }
}

// ---- her. Nine lines, not counting the lashes
const flip = P => P.map(([x, y]) => [-x, y]), JAW = [[0, .402], [.12, .385], [.225, .31], [.288, .185], [.297, .06], [.284, -.06], [.246, -.175], [.182, -.280], [.105, -.352], [.045, -.385], [0, -.392]];
const LIDT = curve([[.050, .022], [.072, .060], [.110, .088], [.155, .092], [.200, .072], [.238, .030]], 26), LIDB = curve([[.050, .022], [.075, -.002], [.110, -.020], [.155, -.022], [.200, -.004], [.238, .030]], 26), CREASE = curve([[.040, .034], [.068, .078], [.108, .108], [.157, .113], [.206, .092], [.250, .048]], 26);
const NECK = curve([[.128, -.20], [.110, -.36], [.104, -.44], [.118, -.52], [.28, -.60], [.5, -.66], [.62, -.9]], 40), NOSE = [[.268, .118], [.215, .168], [.145, .182], [.080, .160], [.046, .108], [.030, .035], [.026, -.040], [.036, -.085], [.040, -.106], [.028, -.118], [.018, -.113]];
const FACE = curve(JAW.concat(flip(JAW.slice(0, -1)).reverse()), 90), SIDES = curve(JAW.slice(4).concat(flip(JAW.slice(4, -1)).reverse()), 60);
function neck(A) { A.band(flip(NECK), NECK, SKIN); A.band(curve([[-.125, -.22], [-.110, -.36], [-.104, -.43]], 20), curve([[.128, -.20], [.107, -.40], [.104, -.56]], 20), SHADE); for (const s of [1, -1]) A.line(NECK.slice(12).map(([x, y]) => [x * s, y]), .006, PLUM, { a: .1, b: .05 }); }
// o: how open her eyes are. smile, brow, blow: what her mouth and eyebrows are up to
function face(A, m) { const { o, smile, brow, blow } = m; A.fan(FACE, SKIN);
  for (const s of [1, -1]) { const f = P => s > 0 ? P : flip(P), e = s > 0 ? o[1] : o[0], M = LIDB.map((p, i) => [p[0], mix(p[1], LIDT[i][1] + .004, e)]), q = u => { const k = u * 26, i = Math.min(25, Math.floor(k)); return [mix(M[i][0], M[i + 1][0], k - i), mix(M[i][1], M[i + 1][1], k - i)]; };
    if (e > .01) A.band(f(M), f(LIDB), LITE, 2); A.band(f(LIDT.map((p, i) => [p[0], mix(p[1], CREASE[i][1] - .004, e)])), f(M), LID);
    if (e > .01) A.line(f(LIDB), .004, PLUM, { a: .1, b: .5, pk: .8 }); A.line(f(M.concat([[.254, mix(.043, .050, e)], [.268, mix(.056, .068, e)]])), .0135 + .004 * e, PLUM, { a: .15, b: .04, pk: .66 }); A.line(f(CREASE.map(([x, y]) => [x, y + .008 * e])), .0042, PLUM, { a: .1, b: .1 });
    for (const [u, dx, dy] of [[.55, .012, -.028], [.68, .021, -.028], [.81, .030, -.024], [.93, .038, -.015]]) { const [x, y] = q(u), D = mix(dy, .030 - u * .012, e); A.line(f(curve([[x, y], [x + dx * .55, y + D * .8], [x + dx, y + D * .95]], 6)), .0062, PLUM, { a: 1, b: .03, pk: .05 }); } }
  const up = ([x, y]) => [x, y + .022 * brow * ss(.05, .16, y)]; A.line(curve([[-.268, .118], [-.215, .168], [-.145, .182], [-.080, .160], [-.050, .125]].map(up), 30), .0125, PLUM, { a: .04, b: .15 }); A.line(curve(NOSE.map(up), 60), .0125, PLUM, { a: .04, b: .2, pk: .22 }); A.line(curve([[-.040, -.094], [-.039, -.110], [-.026, -.115], [-.012, -.122], [.004, -.124]], 14), .0058, PLUM, { a: .25, b: .15 });
  const L = ([x, y]) => { const e = Math.abs(x) / .09; return [x * (1 + .10 * smile - .42 * blow), y + .012 + .014 * smile * e * e * e + .010 * blow * (y < -.211 ? -1 : 1) * (1 - e)]; }, mid = [[-.082, -.212], [-.045, -.211], [-.018, -.208], [0, -.216], [.018, -.208], [.045, -.211], [.082, -.212]].map(L), N = 24, m1 = curve(mid, N), gap = m1.map(([x, y], i) => [x, y - .022 * blow * Math.sin(i / N * PI)]);
  A.band(curve([[-.082, -.212], [-.05, -.194], [-.019, -.178], [0, -.186], [.019, -.178], [.05, -.194], [.082, -.212]].map(L), N), m1, LIP); A.band(gap, curve([[-.078, -.214], [-.054, -.246], [-.02, -.264], [.02, -.264], [.054, -.246], [.078, -.214]].map(L), N), LIP2); if (blow > .02) A.band(m1, gap, PLUM);
  A.line(curve([L([-.097, -.203]), ...mid, L([.097, -.203])], 30), .007, PLUM, { a: .08, b: .08 }); A.line(curve([[-.03, -.278], [0, -.283], [.03, -.278]], 8), .0048, PLUM, { a: .05, b: .05 }); A.line(SIDES, .0085, PLUM, { a: .1, b: .1 }); }

// ---- the players
class Players {
  constructor(C, G) { this.S = C.sound; this.G = G; this.c = null; this.live = []; this.open = 0; this.gone = false; }
  get on() { return !!(this.S && this.S.c && this.S.on); }
  // everything's built the first time there's somebody to hear it
  wire() { const S = this.S; if (this.c || this.gone || !S?.c) return !!this.c; const c = this.c = S.c, gain = (v, to) => { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, filt = (type, f, q, to) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (to) b.connect(to); return b; };
    this.out = gain(1, S.band); this.lp = filt('lowpass', 4600, .4, this.out); this.hp = filt('highpass', 70, .5, this.lp); this.bus = gain(1, this.hp); this.g = {}; for (const k of ['drone', 'hair', 'hum', 'drum', 'organ', 'bass', 'odd']) this.g[k] = gain({ drone: 0, hair: 1, odd: 1 }[k] ?? 0, this.bus);
    // a tape machine going round and round
    const d = c.createDelay(1.5), fb = gain(.36), dl = filt('lowpass', 2300, .3), dh = filt('highpass', 260, .3); d.delayTime.value = 60 / band.bpm * .75; this.echo = gain(1, d); d.connect(dl); dl.connect(dh); dh.connect(fb); fb.connect(d); dh.connect(gain(.5, this.bus)); this.g.hair.connect(gain(.30, this.echo)); this.g.odd.connect(gain(.35, this.echo)); this.g.hum.connect(gain(.22, this.echo));
    const lfo = (f, v, to) => { const o = c.createOscillator(), g = gain(v, to); o.frequency.value = f; o.connect(g); o.start(); this.live.push(o); return g; };
    // a horn going round inside a wooden box, for the organ
    const spin = gain(.8, this.g.organ), dop = c.createDelay(.05); dop.delayTime.value = .004; dop.connect(spin); this.organ = filt('lowpass', 2600, .3, dop); this.spin = lfo(5.6, .16, spin.gain); lfo(5.6, .00022, dop.delayTime);
    this.wOrg = c.createPeriodicWave(new Float32Array(10), new Float32Array([0, .45, 1, .34, .42, 0, .22, 0, .14, .06])); this.wHum = c.createPeriodicWave(new Float32Array(9), new Float32Array([0, 1, .34, .10, .085, .03, .022, .012, .006]));
    // her. Mouth shut, two of her, not quite together
    this.hums = [0, 1].map(i => { const o = c.createOscillator(), g = gain(0), v = gain(0, o.detune); o.setPeriodicWave(this.wHum); o.detune.value = i ? -6 : 4; o.frequency.value = 220; o.connect(g); let to = this.g.hum; if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = i ? .16 : -.16; p.connect(to); to = p; } g.connect(to); o.start(); const l = c.createOscillator(); l.frequency.value = i ? 4.9 : 5.3; l.connect(v); l.start(); this.live.push(o, l); return { o, g, v }; });
    this.b = {}; for (const set of [this.G.wires, this.G.drone, this.G.skins]) for (const k in set) { const b = c.createBuffer(1, set[k].length, SR); b.copyToChannel(set[k], 0); this.b[k] = b; }
    this.back = c.createBuffer(1, this.G.wires.p15.length, SR); const r = this.G.wires.p15.slice().reverse(); for (let i = 0; i < r.length; i++) r[i] *= (i / r.length) ** 1.5; this.back.copyToChannel(r, 0); this.v = []; return true; }
  play(b, t, v, rate, to, pan = 0, cut = 0) { const c = this.c, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = v; let z = g; if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(pan, -1, 1) * mix(.35, .9, this.open); g.connect(p); z = p; } if (cut) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; s.connect(f); f.connect(g); } else s.connect(g); z.connect(to); s.start(t); return { s, g, end: t + b.duration / rate }; }
  // one strand. p: which wire, f: the note it's to be, v: how hard
  strand(p, f, v, t, pan) { const n = this.v = this.v.filter(o => o.end > this.c.currentTime); if (n.length > 25) { const o = n.shift(); o.g.gain.setTargetAtTime(0, t, .03); o.s.stop(t + .15); } n.push(this.play(this.b['p' + p], t, v * v * .30 + v * .10, f / base(p), this.g.hair, pan, 1400 + 7500 * v)); }
  sing(f, t, len, v, tie) { for (const [i, h] of this.hums.entries()) { const d = i * .022; h.o.frequency.setTargetAtTime(f, t + d, tie ? .045 : .012); h.g.gain.setTargetAtTime(v * (i ? .7 : 1), t + d, .07); h.g.gain.setTargetAtTime(tie === 2 ? v * .62 : 0, t + d + len * .82, tie === 2 ? .09 : .16); h.v.gain.setTargetAtTime(3, t, .02); h.v.gain.setTargetAtTime(20, t + Math.min(.35, len * .5), .25); } this.S.hiss(t, len * .8, v * .05, f * 3, 'bandpass', 1.6, .08, 0, this.g.hum); }
  key(f, t, len, v) { const c = this.c, o = c.createOscillator(), g = c.createGain(); o.setPeriodicWave(this.wOrg); o.frequency.value = f / 2; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .035); g.gain.setTargetAtTime(v * .72, t + .05, .5); g.gain.setTargetAtTime(0, t + len - .05, .05); o.connect(g).connect(this.organ); o.start(t); o.stop(t + len + .35); }
  low(f, t, len, v) { const c = this.c, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(900, t); l.frequency.exponentialRampToValueAtTime(260, t + .35); o.type = 'triangle'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2; const g2 = c.createGain(); g2.gain.value = .3; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.setTargetAtTime(v * .45, t + .03, .3); g.gain.setTargetAtTime(0, t + len * .9, .06); o.connect(l); o2.connect(g2).connect(l); l.connect(g).connect(this.g.bass); for (const x of [o, o2]) { x.start(t); x.stop(t + len + .4); } }
  level(k, v, s = .6) { if (this.c) this.g[k].gain.setTargetAtTime(v, this.c.currentTime, s); }
  // how much of it gets through: 0 is next door's wireless, 1 is all of it
  tone(k, s = .3) { this.open = k; if (!this.c) return; const t = this.c.currentTime; this.lp.frequency.setTargetAtTime(1500 * (15000 / 1500) ** k, t, s); this.hp.frequency.setTargetAtTime(mix(260, 24, Math.sqrt(k)), t, s); }
  stop() { this.gone = true; if (!this.c) return; const t = this.c.currentTime, o = this.out, L = this.live; o.gain.setTargetAtTime(0, t, .5); setTimeout(() => { for (const x of L) try { x.stop(); } catch { } try { o.disconnect(); } catch { } }, 3500); }
}

export function make(C, R, G) {
  const { U, I } = C, gl = I.r, low = C.Q.low, el = gl.domElement, inp = C.touch?.input, NH = low ? 104 : 132, NF = 14, N = NH + NF, M = low ? 72 : 88, NS = low ? 120 : 190, quiet = C.calm;
  const flow = new Flow(NH, M), rest = new Float32Array(N * M * 4), arc = new Float32Array(N * M), hair = new Float32Array(N * M * 4), more = new Float32Array(N * M * 4), vec = n => ({ value: Array.from({ length: n }, () => new THREE.Vector3()) });
  const FT = d => { const t = new THREE.DataTexture(d, M, N, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; R.bin.push(t); return t; }, tH = FT(hair), tR = FT(more), pic = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }); R.bin.push(pic); UN.uCbPic.value = pic.texture;
  const u = { tH: { value: tH }, tR: { value: tR }, uEye: { value: v4(0, 0, 1, 0) }, uScr: { value: v2(4, 4) }, uM: { value: M }, uGap: { value: 1 }, uHue: vec(24), uGround: { value: new THREE.Vector3(...SETS[3].ground) }, uLite: { value: new THREE.Vector3(...LITE) }, uWave: { value: [v4(), v4(), v4()] }, uT: { value: 0 }, uIris: { value: v4() }, uDisc: { value: new THREE.Vector3(.05, 0, 0) } };
  SETS.forEach((s, l) => s.hues.forEach((h, i) => u.uHue.value[l * 6 + i].set(...lch(...h))));
  const scene = new THREE.Scene(), flat = new THREE.Camera(), over = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, glslVersion: THREE.GLSL3 }, hm = new THREE.ShaderMaterial({ ...over, vertexShader: HV, fragmentShader: HF, uniforms: u }), am = new THREE.ShaderMaterial({ ...over, vertexShader: AV, fragmentShader: AF, uniforms: u }); R.bin.push(hm, am);
  // ---- the strands: rows of a table, drawn as ribbons
  const strip = (() => { const a = [], b = [], ix = []; for (let i = 0; i <= NS; i++) { a.push(i / NS, i / NS); b.push(-1, 1); if (i < NS) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } return { a: new THREE.Float32BufferAttribute(a, 1), b: new THREE.Float32BufferAttribute(b, 1), p: new THREE.Float32BufferAttribute(new Float32Array(a.length * 3), 3), ix }; })();
  const mane = (from, n) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('u', strip.a); g.setAttribute('side', strip.b); g.setAttribute('position', strip.p); g.setIndex(strip.ix); const s = new Float32Array(n * 4), r = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const e = from ? i % 7 : Math.min(i, n - 1 - i); s.set([from ? (i % 7) + 1 : Math.floor(e / 2) % 6, hash(from + i * 1.7), from ? 1 : 0, from + i], i * 4); } g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4)); const q = new THREE.InstancedBufferAttribute(r, 2).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aR', q); g.instanceCount = n; const m = new THREE.Mesh(g, hm); m.frustumCulled = false; R.bin.push(g); return { m, q, from, n }; };
  const back = mane(0, NH), front = mane(NH, NF), under = new Art(900), mid = new Art(4200), top = new Art(9000), meshes = [under.mesh(am, R.bin), back.m, mid.mesh(am, R.bin), front.m, top.mesh(am, R.bin)]; meshes.forEach((m, i) => { m.renderOrder = i; scene.add(m); });
  const FR = [1, -1].flatMap(s => Array.from({ length: 7 }, (_, i) => { const t = (6 - i) / 6, long = s < 0 ? 1.16 : 1; return { s, P: curve(FRONT[0].map((a, k) => { const b = FRONT[1][k], y = mix(a[1], b[1], t); return [s * mix(a[0], b[0], t), y < -.2 ? -.2 + (y + .2) * long : y]; }), M - 1), t }; }));

  // ---- which strand's which note. Low by her neck, high at the crown, and the wisps in front are the highest
  const pitch = Array.from({ length: N }, (_, i) => i < NH ? Math.min(PITCHES - 1, Math.floor(Math.min(i, NH - 1 - i) / (NH / 2) * PITCHES)) : PITCHES - 1 - (i - NH) % 7), byPitch = Array.from({ length: PITCHES }, (_, p) => pitch.map((q, i) => q === p ? i : -1).filter(i => i >= 0)), twin = i => i < NH ? NH - 1 - i : NH + (i - NH + 7) % 14;
  const pluckAt = new Array(PITCHES).fill(0), sharp = i => (i < NH ? i >= NH / 2 : i >= NH + 7) ? .9 : 0; // the left side's a touch sharp of the right, so when both of them ring they beat
  const W = new Float32Array(N * M), Wv = new Float32Array(N * M), env = new Float32Array(N), env2 = new Float32Array(N), born = new Float32Array(N), glow = new Float32Array(N), awake = new Uint8Array(N), cc = pitch.map(p => mix(150, 360, p / PITCHES)), tau = pitch.map(p => mix(1.5, .75, p / PITCHES)), held = Array.from({ length: N }, () => ({ k: -1, j: 0, d: 0, s: 0, t: 0 }));
  const comb = { x: -9, y: -9, vx: 0, vy: 0, a: -.5, on: 0, show: 0, far: true, bite: 0, path: 0, teeth: Array.from({ length: 7 }, () => ({ x: 0, y: 0, ox: 0, oy: 0 })) }, GAP = .038;
  const eye = { x: 0, y: 0, z: 1, r: 0 }, size = { hx: 1.6, hy: 1 }, her = { o: [0, 0], smile: .15, brow: 0, blow: 0 }, play = new Players(C, G); R.bin.push(() => play.stop());
  let T = 0, frame = 0, tall = null, chord = 'A', touched = 0, visit = 1, fright = 0, frightV = 0, fear = -9, wrong = 0, kick = 0, swell = 0, hummed = 0;

  // ---- tangles. Each of them's sitting on part of the tune
  const KNOTS = { wide: [[.64, .30], [-.80, .06], [-.30, .70]], tall: [[.40, .52], [-.44, .02], [-.12, .92]] }, knots = [0, 1, 2].map(i => ({ i, x: 0, y: 0, k: 1, on: true, r: .085, w: 0, jig: 0, wave: 0, seed: i * 7.3 + 1 }));
  function plan() { const a = C.cam.aspect, t = a < .8; size.hy = Math.max(1, .64 / a); size.hx = size.hy * a; if (t === tall) return; tall = t; const k = t ? 'tall' : 'wide'; flow.plan(CURLS[k]); flow.lay(0, 1); knots.forEach((n, i) => { [n.x, n.y] = KNOTS[k][i]; }); }

  // ---- letting go of one. d: how far it had been pulled
  const notes = [];
  const pan = i => { const q = (i * M + (M >> 2)) * 4; return clamp((hair[q] - eye.x) * eye.z / size.hx, -1, 1); }, note = i => base(pitch[i]) / STEP[pitch[i] % 5] * CHORD[chord].hair[pitch[i] % 5] + sharp(i);
  function ring(i, v) { env[i] = Math.min(1, Math.max(env[i], v)); born[i] = T; awake[i] = 1; const j = twin(i); env2[i] = Math.max(env2[i], env[j] * .8); env[j] = Math.max(env[j], v * .16); env2[j] = Math.max(env2[j], v * .16); born[j] = T; awake[j] = 1; }
  function pluck(i, d) { const v = clamp(Math.abs(d) * 11, .12, 1); ring(i, v); notes.push([i, v]); }
  // the tune, played on her hair: find a strand with that note that you can see, and pull it
  function strum(f, v, t) { let p = 0, b = 9; for (let q = 0; q < PITCHES; q++) { const e = Math.abs(Math.log2(base(q) / f)); if (e < b) { b = e; p = q; } } const L = byPitch[p], i = L[pluckAt[p]++ % L.length]; return { i, p, f, v }; }
  function twang(i, v) { let j = 0, b = 9; for (let k = 6; k < M - 12; k += 2) { const q = (i * M + k) * 4, x = (hair[q] - eye.x) * eye.z / size.hx, y = (hair[q + 1] - eye.y) * eye.z / size.hy, d = Math.hypot(x - .5 * Math.sin(i * 2.1), y - .4 * Math.cos(i * 1.7)); if (d < b) { b = d; j = k; } } const s = i & 1 ? 1 : -1; for (let k = -5; k <= 5; k++) W[i * M + clamp(j + k, 1, M - 2)] += s * .034 * v / Math.sqrt(eye.z) * Math.cos(k / 5.5 * PI / 2) ** 2; ring(i, v); }

  // ---- the tune's clock. It runs on the sound's time if there is any, and its own if there isn't
  const song = { m: 0, next: 0, was: 0, part: 'A', pb: 0, want: { hum: 0, drum: 0, organ: 0, bass: 0, lift: 0 }, due: [], hits: 0 }, E8 = 30 / band.bpm;
  const at = (m, f) => song.due.push([m, f]);
  function eighth(n, t) { const e = n % 7, w = song.want, bar = Math.floor(n / 7), P = play, on = t !== null; if (e === 0) { if (song.pb >= 8) { song.pb = 0; song.part = w.lift ? (song.part === 'B' && !w.stay ? 'A' : 'B') : 'A'; } song.bar = song.pb++; }
    const b = song.bar, ch = CHORD[TURNS[song.part][b]], tune = (song.part === 'A' ? TUNE_A : TUNE_B)[b], k = n % 14; if (e === 0) at(n, () => { chord = TURNS[song.part][b]; });
    if (on) { if (k === 0) P.play(P.b.pa, t, .5, 1, P.g.drone, -.3); if (k === 3) P.play(P.b.sa, t + E8 * .5, .42, 1, P.g.drone, .2); if (k === 7) P.play(P.b.sa, t, .42, 1.0032, P.g.drone, .35); if (k === 10) P.play(P.b.low, t + E8 * .5, .55, 1, P.g.drone, 0); }
    for (const [s, len, r] of tune) if (s === e) { const l = len * E8, last = tune[tune.length - 1][0] === s && len > 4, soft = !w.hum;
      if (w.hum) { at(n, () => { hummed = Math.min(1.6, l); swell = 1; }); if (on) P.sing(SA * 2 * r, t, l, .20 + .05 * (s === 0), last ? 1 : 2); }
      if (!soft || s === 0) { const o = strum(SA * 4 * r, soft ? .34 : .5, t); at(n, () => twang(o.i, o.v)); if (on) P.strand(o.p, o.f, o.v * .85, t + (soft ? 0 : .012), pan(o.i)); } }
    if (w.lift) { const p = 10 + [0, 3, 6, 4, 7, 5, 8][e] + (b & 1), o = { p, f: base(p) / STEP[p % 5] * ch.hair[p % 5] }, i = byPitch[p][(n * 3) % byPitch[p].length]; at(n, () => twang(i, .3)); if (on) P.strand(o.p, o.f, .30, t, pan(i)); }
    if (w.drum) { const D = [['tin', .55, .5], ['tin', .34, 0], ['na', .5, 0], ['tin', .42, .62], ['na', .36, 0], ['tin', .40, .5], ['na', .5, 0]][e], g = (b + 1) % 4 === 0; at(n, () => { kick = Math.max(kick, D[2] || .25); song.hits++; }); if (on) { const h = () => (C.rng() - .5) * .006; P.play(P.b[D[0]], t + h() + .006, D[1] * .5, 1, P.g.drum, .15); if (D[2]) P.play(P.b.ge, t + h() + .006, D[2] * .85, e === 5 ? 1.12 : 1, P.g.drum, -.1); if (e % 2 && C.rng() < .5) P.play(P.b.te, t + E8 / 2, .12, 1, P.g.drum, .2); if (g && e > 4) P.play(P.b.na, t + E8 / 2, .26, 1, P.g.drum, .15); } }
    if (w.organ && on) { const V = ch.organ; if (e === 0) for (const r of V) P.key(SA * 2 * r, t, E8 * (w.lift ? 2.7 : 6.9), .10); else if (w.lift && (e === 3 || e === 5)) for (const r of V.slice(1)) P.key(SA * 2 * r, t, E8 * 1.7, .085); }
    if (w.bass && on) { const B = ch.bass; if (e === 0) P.low(SA * B[0], t, E8 * 2.8, .55); if (e === 3) P.low(SA * B[1], t, E8 * 1.8, .42); if (e === 5) P.low(SA * B[(b & 1) + 1], t, E8 * 1.8, .42); }
    if (on && (w.lift || w.organ) && e === 0 && b % 4 === 3) { const d = P.back.duration; P.play(P.back, t + 7 * E8 - d * .8, .22, 1.25, P.g.odd, b === 3 ? -.6 : .6); }
  }
  function keepTime(dt) { const on = play.on && play.wire(), c = play.c; let d = dt; if (on) { const n = c.currentTime; if (song.sync) d = clamp(n - song.sync, 0, .3); song.sync = n; } else song.sync = 0; song.was = song.m; song.m += d / E8; const look = on ? .14 / E8 : .01; while (song.next <= song.m + look) { const n = song.next++; if (n < song.m - 2) continue; eighth(n, on ? c.currentTime + Math.max(.01, (n - song.m) * E8) : null); }
    for (let i = song.due.length - 1; i >= 0; i--) if (song.due[i][0] <= song.m) song.due.splice(i, 1)[0][1]();
    if (on) { const L = play.g, w = song.want, lv = { drone: ss(0, 3, T) * .55, hum: w.hum ? 1 : 0, drum: w.drum ? .8 : 0, organ: w.organ ? (w.lift ? .62 : .42) : 0, bass: w.bass ? .8 : 0 }; for (const k in lv) L[k].gain.setTargetAtTime(lv[k], c.currentTime, k === 'organ' ? 1.2 : .4); const now = c.currentTime + .005; notes.sort((a, b) => b[1] - a[1]); notes.slice(0, 5).forEach(([i, v], n) => play.strand(pitch[i], note(i), v, now + n * .011, pan(i))); } notes.length = 0; }

  // ---- the comb going through it
  function catches(dt) { const z = eye.z, sp = Math.hypot(comb.vx, comb.vy) * z, slow = sp < .62, lim = (slow ? .105 : .078) / z, beat = Math.floor(song.m * 2) !== Math.floor(song.was * 2);
    if (comb.on) for (let k = 0; k < comb.teeth.length; k++) { const t = comb.teeth[k], ax = t.ox, ay = t.oy, mx = t.x - ax, my = t.y - ay, L = Math.hypot(mx, my); if (L < 1e-6 || L > 1.5) continue; const x0 = Math.min(ax, t.x) - .1, x1 = Math.max(ax, t.x) + .1, y0 = Math.min(ay, t.y) - .1, y1 = Math.max(ay, t.y) + .1;
      for (let i = 0; i < N; i++) { if (held[i].k >= 0) continue; const o = i * M;
        for (let j = 2; j < M - 2; j++) { const q = (o + j) * 4, px = hair[q], py = hair[q + 1]; if (px < x0 || px > x1 || py < y0 || py > y1) continue; const ex = hair[q + 4] - px, ey = hair[q + 5] - py, den = mx * ey - my * ex; if (Math.abs(den) < 1e-12) continue; const s = ((px - ax) * ey - (py - ay) * ex) / den, r = ((px - ax) * my - (py - ay) * mx) / den; if (s < 0 || s > 1 || r < 0 || r > 1) continue;
          if (Math.abs(den) / (L * Math.hypot(ex, ey) + 1e-12) < .22) continue; // going the same way as the hair, so it slides through
          Object.assign(held[i], { k, j: j + r, t: 0, d: 0, s: 0 }); break; } } }
    for (let i = 0; i < N; i++) { const h = held[i]; if (h.k < 0) continue; const t = comb.teeth[h.k]; h.t += dt; for (let n = 0; n < 3; n++) { const j = clamp(Math.floor(h.j), 1, M - 3), f = h.j - j, q = (i * M + j) * 4, ex = rest[q + 4] - rest[q], ey = rest[q + 5] - rest[q + 1], X = t.x - rest[q] - ex * f, Y = t.y - rest[q + 1] - ey * f, l = Math.hypot(ex, ey) + 1e-9; h.d = (Y * ex - X * ey) / l; h.j = clamp(h.j + clamp((X * ex + Y * ey) / (l * l), -2, 2), 1, M - 3); }
      const g = Math.sign(h.d), a = Math.abs(h.d); if (!h.s && a > .003 / z) h.s = g; const off = h.s && g !== h.s, end = h.j <= 2 || h.j >= M - 4; awake[i] = 1; comb.bite = Math.max(comb.bite, a / lim);
      if (a > lim * (.8 + .4 * hash(i * 3.1)) || off || end || !comb.on || (slow && beat && a > lim * .3)) { if (!off && a > .012 / z) pluck(i, Math.min(a, lim) * z); h.k = -1; } } }
  // the strings themselves: the wave equation, with some drag, a bit of stiffness, and the rest of the hair to lean on
  function strings(dt) { dt = Math.min(dt, .05); for (let i = 0; i < N; i++) { if (!awake[i]) { glow[i] = 0; continue; } const n = Math.ceil(dt * cc[i] / .7), h = dt / n, o = i * M, c2 = cc[i] * cc[i], H = held[i], on = H.k >= 0, jh = Math.round(H.j), lim = .125 / eye.z, d = clamp(H.d, -lim, lim), dr = Math.exp(-h * (on ? 14 : 1.6 / tau[i])), nu = 26; let m = 0;
      for (let s = 0; s < n; s++) { if (on) { W[o + jh] = d; Wv[o + jh] = 0; } let a = Wv[o]; for (let j = 1; j < M - 1; j++) { const k = o + j, v = Wv[k], q = a; a = v; Wv[k] = (v + ((W[k - 1] + W[k + 1] - 2 * W[k]) * c2 - 70 * W[k] + (q + Wv[k + 1] - 2 * v) * nu) * h) * dr; } for (let j = 1; j < M - 1; j++) { const k = o + j, w = W[k] += Wv[k] * h; if (w > m) m = w; else if (-w > m) m = -w; } if (on) { W[o + jh] = d; Wv[o + jh] = 0; } }
      const f = Math.exp(-dt / tau[i]); env[i] *= f; env2[i] *= f; const e = env[i], b = env2[i]; glow[i] = Math.sqrt(Math.max(0, e * e + b * b + 2 * e * b * Math.cos(TAU * .9 * (T - born[i])))) * (b > 0 ? .8 : 1); // two of them nearly in tune: they come and go together
      if (m < 3e-5 && !on && e < .003) { awake[i] = 0; env[i] = env2[i] = glow[i] = 0; W.fill(0, o, o + M); Wv.fill(0, o, o + M); } } }
  // where every strand would be if it was left alone
  function settle() { const F = flow.rest; rest.set(F); arc.set(flow.arc); const sway = quiet ? .3 : 1;
    for (let i = 0; i < NF; i++) { const { P, s, t } = FR[i], o = (NH + i) * M; let a = 0; for (let j = 0; j < M; j++) { const q = (o + j) * 4, y = P[j][1], k = ss(.1, -.6, y), x = P[j][0] + s * .012 * k * Math.sin(T * .7 + y * 5 + s + t) * sway + .010 * k * Math.sin(T * .43) * sway; rest[q] = x; rest[q + 1] = y + .004 * k * Math.sin(T * .9 + t * 2); if (j) a += Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]); arc[o + j] = a; const A = FR[s > 0 ? i % 7 ? i - 1 : i + 1 : i % 7 ? i - 1 : i + 1].P[j]; rest[q + 2] = clamp(Math.hypot(A[0] - P[j][0], A[1] - P[j][1]) * .52, .0018, .0075) * (1 - .75 * ss(M - 26, M - 1, j)); } }
    // hair that's been combed the wrong way stands straight up
    if (Math.abs(fright) > .002) for (let i = 0; i < NH; i++) { const a = mix(-.42, PI + .42, (i + .5) / NH), ca = Math.cos(a), sa = Math.sin(a), f = clamp(fright * (1 + .25 * hash(i)) - .2 * hash(i * 2.3), -.15, 1.12); for (let j = 0; j < M; j++) { const q = (i * M + j) * 4, r = arc[i * M + j] * .9 + .03, w = .012 * Math.sin(r * 9 - T * 26 + i) * f * (1 - f) * 4; rest[q] += (ca * (.30 + r) - sa * w - rest[q]) * f; rest[q + 1] += (sa * (.38 + r) + ca * w - rest[q + 1]) * f; rest[q + 2] = mix(rest[q + 2], Math.min(.05, (r + .3) * .011), clamp(f)); } }
    // and round a tangle it's all dragged in
    for (const n of knots) if (n.k > .01) { const R2 = .17 * .17; for (let k = 0; k < NH * M; k++) { const q = k * 4, dx = rest[q] - n.x, dy = rest[q + 1] - n.y, d = dx * dx + dy * dy; if (d < R2 * 2.5) { const g = Math.exp(-d / R2 * 1.6) * .72 * n.k; rest[q] -= dx * g; rest[q + 1] -= dy * g; rest[q + 2] *= 1 - g * .6; } } } }
  function knit() { for (let i = 0; i < N; i++) { const o = i * M, g = glow[i]; for (let j = 0; j < M; j++) { const k = o + j, q = k * 4, a = j ? q - 4 : q, b = j < M - 1 ? q + 4 : q, ex = rest[b] - rest[a], ey = rest[b + 1] - rest[a + 1], l = Math.hypot(ex, ey) + 1e-12, w = W[k]; hair[q] = rest[q] - ey / l * w; hair[q + 1] = rest[q + 1] + ex / l * w; hair[q + 2] = Math.min(rest[q + 2], .07); hair[q + 3] = g; more[q] = rest[q]; more[q + 1] = rest[q + 1]; more[q + 2] = arc[k]; } } tH.needsUpdate = true; tR.needsUpdate = true;
    // only bother with the bit you can see. Close to, that leaves enough corners to go round the bends properly
    const hx = size.hx / eye.z * 1.15 + .1, hy = size.hy / eye.z * 1.15 + .1; for (const { q, from, n } of [back, front]) { for (let i = 0; i < n; i++) { let a = M, b = -1; for (let j = 0; j < M; j++) { const k = ((from + i) * M + j) * 4; if (Math.abs(hair[k] - eye.x) < hx && Math.abs(hair[k + 1] - eye.y) < hy) { if (j < a) a = j; b = j; } } q.array[i * 2] = b < 0 ? 0 : Math.max(0, a - 1); q.array[i * 2 + 1] = b < 0 ? 0 : Math.min(M - 1, b + 1); } q.needsUpdate = true; } }

  // ---- things on top
  function snarl(A, n) { if (n.k < .01) return; const r = n.r * (.35 + .65 * Math.sqrt(n.k)), hue = u.uHue.value, l = knots.filter(o => !o.on).length * 6; for (let s = 0; s < 3; s++) { const P = [], q = n.seed + s * 2.1; for (let i = 0; i <= 110; i++) { const t = i / 110 * TAU * 2, j = n.jig * .012 * Math.sin(i * .7 + T * 31); P.push([n.x + r * (.52 * Math.cos(t * 1.5 + q) + .36 * Math.cos(t * 3.5 + q * 2.3 + .25 * Math.sin(T * .6 + s)) + .16 * Math.cos(t * 6.5 - q)) + j, n.y + r * (.52 * Math.sin(t * 1.5 + q * 1.4) + .36 * Math.sin(t * 2.5 - q * 1.9 + .2 * Math.cos(T * .5)) + .16 * Math.sin(t * 7.5 + q)) - j]); } const c = hue[l + (s * 2 + n.i) % 6]; A.line(P, .0125, [c.x, c.y, c.z], { a: .3, b: .3, edge: .34 }); } }
  function drawComb(A) { const k = comb.show; if (k < .02) return; const z = 1 / eye.z * Math.min(1, .6 + .4 * k), s = Math.sin(comb.a) > 0 ? 1 : -1; A.a = k; A.at(comb.x, comb.y, comb.a, z); const w = GAP * 7.4, up = .092; for (let i = 0; i < 7; i++) { const x = (i - 3) * GAP; A.line([[x, up], [x, up * .5], [x, -.004]], .0195, AMBER, { a: 1, b: .25, pk: .1, edge: .22 }); } const S = curve([[-w / 2, up], [-w / 4, up + .016], [0, up + .021], [w / 4, up + .016], [w / 2, up]], 20); A.line(S, .052, AMBER, { a: .78, b: .78, pk: .5, edge: .085, round: 1 }); A.line(S.map(([x, y]) => [x * .8, y + .004]), .006, LITE, { a: .1, b: .1 }); A.at(); A.a = 1; }

  function free(n) { if (!n.on) return; n.on = false; n.wave = .001; const k = knots.filter(o => !o.on).length, w = song.want; if (k === 1) w.hum = 1; if (k === 2) w.drum = 1; if (k === 3) { w.organ = w.bass = 1; w.lift = 1; } for (let i = 0; i < NH; i++) { let b = 9; for (let j = 4; j < M; j += 2) { const q = (i * M + j) * 4; b = Math.min(b, Math.hypot(hair[q] - n.x, hair[q + 1] - n.y)); } if (b < .13) { twang(i, .8 - b * 3); if (i % 3 === 0) notes.push([i, .8]); } } n.lvl = k; }

  const me = { own: true, show: 200, print: 'comb',
    enter() { visit = R.visits_ || 1; T = 0; C.u.uEdgeFade.value = 0; tall = null; plan(); Object.assign(song, { m: 0, next: 0, part: 'A', pb: 0, want: {}, due: [], sync: 0 }); knots.forEach(n => Object.assign(n, { k: 1, on: true, wave: 0, jig: 0 })); fright = frightV = wrong = kick = swell = hummed = 0; W.fill(0); Wv.fill(0); env.fill(0); awake.fill(0); held.forEach(h => { h.k = -1; }); comb.far = true; comb.show = 0; Object.assign(eye, { x: 0, y: 0, z: 1, r: 0 }); settle(); knit(); },
    step(dt, hero, t, s) { T += dt; frame++; plan(); const idle = s.auto > .5, k = inp?.k || {}, keys = k.ArrowLeft || k.ArrowRight || k.ArrowUp || k.ArrowDown || k.KeyA || k.KeyD || k.KeyW || k.KeyS;
      // the curls breathe, and wind themselves up a bit on the low notes
      kick *= Math.exp(-dt * 5); swell *= Math.exp(-dt * 1.3); const br = quiet ? .4 : 1; for (const c of flow.curls) { const a = c.i * 1.7; c.k = 1 + br * (.085 * Math.sin(T * .31 + a) + .03 * kick * (c.i < 4 ? 1 : .4) + .03 * swell); c.x = c.x0 + br * .028 * Math.sin(T * .23 + a * 2.1); c.y = c.y0 + br * .028 * Math.cos(T * .19 + a * 1.3); } flow.poles(); flow.mind(); const by = low ? 4 : 2; flow.lay(frame % by, by);
      // where the comb is
      let X = comb.x, Y = comb.y, on = 1; if (idle) { const a = T * .62; X = Math.cos(a) * size.hx * .62; Y = .12 + Math.sin(a * 1.31) * size.hy * .62; } else if (keys) { X = clamp((comb.far ? 0 : X) + s.x * dt * 1.5 / eye.z, eye.x - size.hx / eye.z, eye.x + size.hx / eye.z); Y = clamp((comb.far ? .6 : Y) - s.y * dt * 1.5 / eye.z, eye.y - size.hy / eye.z, eye.y + size.hy / eye.z); comb.keyed = 1; } else if (!comb.keyed || s.px !== comb.lx || s.py !== comb.ly) { X = eye.x + s.px * size.hx / eye.z; Y = eye.y + s.py * size.hy / eye.z; comb.keyed = 0; } comb.lx = s.px; comb.ly = s.py;
      if (comb.far) { comb.x = X; comb.y = Y; } if (idle || comb.ease > .01) { comb.ease = idle ? 1 : comb.ease * Math.exp(-dt * 7); const e = 1 - Math.exp(-dt * mix(40, 3, comb.ease)); X = mix(comb.x, X, e); Y = mix(comb.y, Y, e); }
      const vx = (X - comb.x) / dt, vy = (Y - comb.y) / dt; comb.vx = mix(comb.vx, vx, .4); comb.vy = mix(comb.vy, vy, .4); const sp = Math.hypot(comb.vx, comb.vy) * eye.z; if (sp > .1) { const d = angle(Math.atan2(comb.vy, comb.vx) - PI / 2 - comb.a); const e = Math.abs(d) > PI / 2 ? d - Math.sign(d) * PI : d; comb.a += e * (1 - Math.exp(-dt * 8)); } comb.on = on; comb.show = mix(comb.show, on, 1 - Math.exp(-dt * 6)); comb.bite = 0;
      comb.teeth.forEach((q, i) => { const r = (i - 3) * GAP / eye.z, x = X + Math.cos(comb.a) * r, y = Y + Math.sin(comb.a) * r; q.ox = comb.far ? x : q.x; q.oy = comb.far ? y : q.y; q.x = x; q.y = y; }); comb.x = X; comb.y = Y; comb.far = false;
      const dl = Math.hypot(vx, vy) * dt; for (const n of knots) { if (n.on && Math.hypot(X - n.x, Y - n.y) < n.r + .06) { n.k -= dl * .55; n.jig = Math.min(1, n.jig + dl * 6); if (n.k < .12) free(n); } n.jig *= Math.exp(-dt * 4); if (!n.on) { n.k = Math.max(0, n.k - dt * .8); if (n.wave) n.wave += dt * (.35 + n.wave * .8); } }
      catches(dt); strings(dt); settle(); knit(); keepTime(dt); },
    view(cam) { cam.position.set(0, 0, 5); cam.up.set(0, 1, 0); cam.fov = 40; cam.lookAt(0, 0, 0); const w = C.u.uRes.value.x, h = C.u.uRes.value.y; if (pic.width !== w || pic.height !== h) pic.setSize(w, h); u.uScr.value.set(w, h); u.uEye.value.set(eye.x, eye.y, eye.z / size.hy, eye.r); u.uT.value = T; const O = knots.filter(n => !n.on).sort((a, b) => a.lvl - b.lvl); for (let i = 0; i < 3; i++) { const n = O[i]; u.uWave.value[i].set(n?.x || 0, n?.y || 0, n ? n.wave : -1, 0); } const g = SETS[Math.min(3, O.length)].ground; u.uGround.value.set(...g);
      u.uIris.value.set(-.145, .034, .145, .034); neck(under.clear()); face(mid.clear(), her); top.clear(); knots.forEach(n => snarl(top, n)); drawComb(top); under.send(); mid.send(); top.send();
      const was = gl.getRenderTarget(), ac = gl.autoClear; gl.setRenderTarget(pic); gl.setClearColor(new THREE.Color(...g), 1); gl.clear(); gl.autoClear = false; gl.render(scene, flat); gl.autoClear = ac; gl.setClearColor(0, 0); gl.setRenderTarget(was); me.stat = [gl.info.render.triangles, gl.info.render.calls]; },
  };
  me.dbg = { flow, W, env, held, comb, eye, hair, rest, size, knots, song, her, free, twang, play, scare: () => { fright = 1; } };
  return me;
}
