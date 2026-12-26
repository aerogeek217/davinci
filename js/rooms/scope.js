// What a Horse Sounds Like. One line of light, and it's a sound.
// Left speaker pushes the spot sideways, right speaker pushes it up and down. There's no other picture in here.
import * as THREE from '../lib/three.module.js';

const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, fr = x => x - Math.floor(x);
export const N = 2048; // points in one trip round a shape

// ---- a pen that never leaves the glass. Corners go in, smooth runs come out, and a hop is only a very fast stroke
export class Pen {
  constructor() { this.x = []; this.y = []; this.w = []; }
  clear() { this.x.length = this.y.length = this.w.length = 0; return this; }
  at(x, y, w = 1) { this.x.push(x); this.y.push(y); this.w.push(w); return this; }
  // through all of these, smoothly. a: how close to the corners (0 loose, 1 straight)
  run(p, w = 1, n = 7) { const m = p.length; if (m < 2) return this; for (let i = 0; i < m - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(m - 1, i + 2)]; const k = Math.max(2, Math.min(n, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / .012) + 1));
      const da = Math.pow(Math.hypot(b[0] - a[0], b[1] - a[1]) + 1e-6, .5), db = Math.pow(Math.hypot(c[0] - b[0], c[1] - b[1]) + 1e-6, .5), dc = Math.pow(Math.hypot(d[0] - c[0], d[1] - c[1]) + 1e-6, .5);
      for (let j = i ? 1 : 0; j <= k; j++) { const t = j / k, o = []; for (let e = 0; e < 2; e++) { let m1 = (c[e] - b[e]), m2 = m1; if (i) m1 = db * ((b[e] - a[e]) / da - (c[e] - a[e]) / (da + db) + (c[e] - b[e]) / db); if (i < m - 2) m2 = db * ((c[e] - b[e]) / db - (d[e] - b[e]) / (db + dc) + (d[e] - c[e]) / dc); const t2 = t * t, t3 = t2 * t; o.push((2 * t3 - 3 * t2 + 1) * b[e] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * c[e] + (t3 - t2) * m2); } this.at(o[0], o[1], p[i + 1][2] ?? w); } } return this; }
  // lay it out evenly in time, once round, back to where it started
  table(X, Y, hop = .1) { const { x, y, w } = this, n = x.length, L = new Float64Array(n + 1); for (let i = 1; i <= n; i++) { const a = i - 1, b = i % n; L[i] = L[a] + Math.hypot(x[b] - x[a], y[b] - y[a]) * (i === n ? hop : w[b]) + 1e-7; } const T = L[n]; for (let i = 0, k = 0; i < N; i++) { const t = i / N * T; while (L[k + 1] < t) k++; const f = (t - L[k]) / (L[k + 1] - L[k]), a = k % n, b = (k + 1) % n; X[i] = x[a] + (x[b] - x[a]) * f; Y[i] = y[a] + (y[b] - y[a]) * f; } return T; }
}

// ---- the horse. Every joint's off the photographs of a mare called Sallie Gardner, taken at Palo Alto on 19 June 1878 by a row of cameras with strings across the track
// nose lip poll back croup dock buttock flank belly girth chest neck throat jaw | tail | hind leg (hock fetlock toe) | the other hind | foreleg (knee fetlock toe) | the other fore
const SALLIE = [
  [0, '295,78 289,87 249,54 170,95 137,91 105,98 106,116 146,136 176,146 203,150 232,143 240,122 255,93 262,84|95,106 72,119 56,121 46,107|93,137 92,167 80,177|104,147 124,168 126,183|203,171 195,198 206,207|198,180 172,174 160,170'],
  [.042, '302,86 296,94 260,57 175,96 144,91 116,101 114,120 157,140 180,148 205,150 240,143 245,126 262,95 280,90|95,108 75,113 60,114 48,113|105,143 124,169 126,184|131,154 157,170 160,185|195,172 174,196 175,207|222,177 195,170 187,166'],
  [.104, '296,77 290,86 253,50 172,91 137,87 113,101 113,118 158,136 180,143 203,148 230,144 240,122 255,91 262,82|95,107 78,118 62,127 48,115|114,150 144,167 144,183|149,163 172,170 181,180|197,177 171,182 158,184|242,164 214,171 204,163'],
  [.208, '302,77 297,86 258,50 178,89 149,85 120,100 121,118 170,136 188,143 211,148 246,137 251,118 261,90 268,82|95,110 80,120 66,130 57,118|138,157 168,167 180,172|168,159 190,170 200,177|216,177 197,177 187,167|263,152 243,169 230,170'],
  [.3125, '306,86 298,93 264,56 178,91 148,88 119,102 121,120 170,143 195,149 222,150 249,134 255,113 264,90 272,87|95,110 75,121 60,135 49,127|157,169 187,197 199,207|168,160 204,170 214,174|252,160 231,171 219,160|273,138 275,166 274,178'],
  [.417, '298,91 291,98 260,59 167,96 140,93 111,104 110,120 160,146 190,150 228,149 243,133 246,113 256,93 270,93|90,110 70,115 55,130 42,144|117,174 130,203 147,207|163,164 197,181 210,183|259,149 247,167 233,173|264,140 287,166 297,176'],
  [.52, '305,100 297,106 267,63 168,101 138,98 110,106 106,125 148,145 185,153 235,150 249,136 248,122 262,97 280,97|90,112 65,117 50,130 42,146|90,166 80,198 93,208|143,173 160,201 176,208|273,140 271,165 268,180|272,164 297,179 312,180'],
  [.625, '314,98 308,106 281,65 180,103 147,98 116,101 112,125 145,141 185,150 237,149 255,136 258,113 272,96 290,97|95,111 72,118 55,124 38,128|83,158 60,179 43,185|103,167 102,199 116,207|285,146 307,163 320,172|265,171 284,199 295,207'],
  [.73, '312,100 305,106 277,64 172,101 138,97 108,100 107,125 147,138 180,149 230,151 256,136 254,122 270,96 285,97|90,111 70,118 52,119 35,117|84,146 54,165 38,169|92,160 70,187 60,197|281,156 304,169 323,169|236,177 242,203 257,208'],
  [.833, '312,97 305,103 270,62 172,100 138,94 103,97 105,122 143,137 178,150 210,152 249,142 250,124 268,98 285,97|90,108 73,117 53,115 36,106|83,138 62,162 47,168|87,153 58,170 41,172|269,168 290,188 305,196|203,172 189,198 200,208'],
  [.9375, '307,91 301,99 268,61 178,100 145,94 113,99 113,118 152,139 180,149 207,152 245,140 248,124 265,99 285,95|95,110 75,118 62,117 51,106|95,137 80,165 66,171|104,147 115,167 109,181|226,178 231,203 246,208|200,180 172,186 158,186'],
].map(([t, s]) => { const p = s.split(/[ |]/).map(q => q.split(',').map(Number)), c = (p[0][0] + p[5][0]) / 2; return { t, p: p.map(q => [(q[0] - c) / 135, (142 - q[1]) / 135]) }; });
// anywhere in the stride, smoothly, and round again
const catRom = (a, b, c, d, t0, t1, t2, t3, t) => { const m1 = (c - a) / (t2 - t0) * (t2 - t1), m2 = (d - b) / (t3 - t1) * (t2 - t1), u = (t - t1) / (t2 - t1), u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * b + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * c + (u3 - u2) * m2; };
const HP = Array.from({ length: 30 }, () => [0, 0]);
function stride(t) { t = fr(t); const n = SALLIE.length; let i = 0; while (i < n - 1 && SALLIE[i + 1].t <= t) i++; const f = k => { const j = (k + n) % n; return [SALLIE[j], SALLIE[j].t + (k < 0 ? -1 : k >= n ? 1 : 0)]; }, [a, ta] = f(i - 1), [b, tb] = f(i), [c, tc] = f(i + 1), [d, td] = f(i + 2); for (let k = 0; k < 30; k++) for (let e = 0; e < 2; e++) HP[k][e] = catRom(a.p[k][e], b.p[k][e], c.p[k][e], d.p[k][e], ta, tb, tc, td, t); return HP; }
// a limb: down one side of the bones and up the other
const sides = (c, w) => { const n = c.length, a = [], b = []; for (let i = 0; i < n; i++) { const p = c[Math.max(0, i - 1)], q = c[Math.min(n - 1, i + 1)]; let x = q[0] - p[0], y = q[1] - p[1]; const l = Math.hypot(x, y) || 1; x /= l; y /= l; a.push([c[i][0] - y * w[i], c[i][1] + x * w[i]]); b.unshift([c[i][0] + y * w[i], c[i][1] - x * w[i]]); } return [a, b]; };
const lerp2 = (a, b, k, dx = 0, dy = 0) => [a[0] + (b[0] - a[0]) * k + dx, a[1] + (b[1] - a[1]) * k + dy];
export function horse(P, t, o = {}) {
  const p = stride(t), [N_, Lp, Po, Ba, Cr, Do, Bu, Fl, Be, Gi, Ch, Ne, Th, Ja, t1, t2, t3, t4] = p, wind = o.wind ?? t * TAU, S = (a, b, k, x, y) => lerp2(a, b, k, x, y); P.clear();
  // face
  const fx = (Po[0] - N_[0]), fy = (Po[1] - N_[1]), F = (u, v) => [N_[0] + fx * u - fy * v, N_[1] + fy * u + fx * v];
  P.run([Lp, F(-.02, .10), F(-.035, .02), N_, F(.10, -.055), F(.30, -.050), F(.55, -.075), F(.78, -.085), F(.93, -.06)]);
  // ears, laid back
  P.run([F(.93, -.06), F(1.10, -.20), F(1.27, -.27)]); P.run([F(1.27, -.27), F(1.17, -.10), F(1.06, -.01)]); P.run([F(1.06, -.01), F(1.20, -.13), F(1.33, -.16)]); P.run([F(1.33, -.16), F(1.24, -.02), F(1.14, .06)]);
  // the mane, streaming
  const W = [mix(Ba[0], Ch[0], .56), mix(Ba[1], Po[1], .20)], crest = u => { const a = F(1.14, .06), k = [mix(a[0], W[0], .5) - .015, mix(a[1], W[1], .5) - .05], v = 1 - u; return [v * v * a[0] + 2 * v * u * k[0] + u * u * W[0], v * v * a[1] + 2 * v * u * k[1] + u * u * W[1]]; };
  const nm = 7; for (let i = 0; i < nm; i++) { const u0 = i / nm, u1 = (i + .8) / nm, c0 = crest(u0), c1 = crest(u1), l = .20 * Math.sin(Math.PI * (.22 + .66 * u0)) + .04, wv = Math.sin(wind * 2 - i * .8), tip = [c0[0] - l, c0[1] + l * (.18 + .28 * wv) + .02]; P.run([c0, [c0[0] - l * .45, c0[1] + .035 + l * .16 * wv], tip], .8); P.run([tip, [c0[0] - l * .5, c0[1] - .012 + l * .10 * wv], c1], .8); }
  // back, croup and tail
  P.run([crest(.97), W, S(W, Ba, .5, 0, .004), Ba, S(Ba, Cr, .5, 0, .012), Cr, S(Cr, Do, .55, 0, .018), Do]);
  const tl = [Do, t1, t2, t3, t4], [ta, tb] = sides(tl, [.006, .034, .055, .050, .0]); const fl = (i, k) => .02 * Math.sin(wind * 2 + i * 1.7 + k);
  P.run([Do, ta[1], ta[2], ta[3], [t4[0] - .03, t4[1] + fl(0, 0)]]); P.run([[t4[0] - .03, t4[1] + fl(0, 0)], S(t3, t4, .3, 0, -.01), S(t2, t3, .4)], .8); P.run([S(t2, t3, .4), S(t3, t4, .5, 0, -.035), [t4[0] + .045, t4[1] - .055 + fl(1, 1)]], .8); P.run([[t4[0] + .045, t4[1] - .055 + fl(1, 1)], tb[1], tb[2], tb[3], [Do[0] + .012, Do[1] - .05]]);
  // legs. in: where the back of the thigh starts, out: where the front of it ends
  const leg = (hip, j, w, from, to, hoofBack) => { const [k, f, e] = j, mid = S(hip, k, .55), can = S(k, f, .5); const [a, b] = sides([hip, mid, k, can, f], w); const dx = e[0] - f[0], dy = e[1] - f[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, sx = -uy, sy = ux; const q = (u, v) => [f[0] + ux * l * u + sx * v, f[1] + uy * l * u + sy * v];
    const lo = hoofBack ? 1 : -1, near = lo > 0 ? b : a, far = lo > 0 ? a : b; const dn = lo > 0 ? b.slice().reverse() : a, up = lo > 0 ? a.slice().reverse() : b;
    P.run([...from, ...dn.slice(1), q(.35, -lo * .020), q(.62, -lo * .030)]); P.run([q(.62, -lo * .030), q(1.04, -lo * .046)]); P.run([q(1.04, -lo * .046), q(1.10, lo * .034)]); P.run([q(1.10, lo * .034), q(.55, lo * .024), ...up.slice(0, 4), ...to]); };
  const hipD = S(S(Bu, Fl, .42), Cr, .10), hipC = S(S(Bu, Fl, .56), Cr, .06), el = S(Gi, Ch, .45, 0, .05), hw = [.13, .072, .040, .0225, .027], fw = [.085, .052, .034, .021, .025];
  P.run([[Do[0] + .012, Do[1] - .05], S(Do, Bu, .55, -.004, 0), Bu]);
  leg(hipD, p.slice(18, 21), hw, [Bu], [S(hipD, Fl, .55, 0, .06), S(hipD, Cr, .42, .05, 0)], 1);
  leg(hipC, p.slice(21, 24), hw, [S(hipD, Cr, .42, .05, 0), S(hipD, Cr, .25, -.08, .03), S(hipC, Bu, .45, .03, -.07)], [Fl], 1);
  P.run([Fl, S(Fl, Be, .5, 0, -.004), Be, S(Be, Gi, .55, 0, -.006), Gi]);
  leg(S(el, Gi, .35), p.slice(24, 27), fw, [Gi], [S(el, Ch, .4, 0, .06), S(el, W, .42, .03, 0)], 1);
  leg(S(el, Ch, .35), p.slice(27, 30), fw, [S(el, W, .42, .03, 0), S(el, W, .22, -.07, 0), S(el, Gi, .4, .03, -.02)], [Ch], 1);
  P.run([Ch, [S(Ch, Ne, .5)[0] + .015, S(Ch, Ne, .5)[1]], Ne, S(Ne, Th, .5, -.012, 0), Th, F(.72, .33), F(.52, .26), F(.33, .155), F(.17, .15), Lp]);
  // the eye, there and back
  if (o.eye !== 0) { const e = F(.63, .045), r = .017; P.at(Lp[0], Lp[1], 1); P.at(e[0] + r, e[1], .08); for (let i = 1; i <= 16; i++) P.at(e[0] + Math.cos(i / 16 * TAU * 2) * r * 1.35, e[1] + Math.sin(i / 16 * TAU * 2) * r * .8, 1.3); P.at(Lp[0], Lp[1], .08); }
  return P;
}

// ---- a sound taken to pieces and put back. Every drawing's a stack of circles turning at once: leave out the fast ones and a horse goes round and soft
const FR = new Float64Array(N), FI = new Float64Array(N), CO = Float64Array.from({ length: N / 2 }, (_, i) => Math.cos(i / N * TAU)), SI = Float64Array.from({ length: N / 2 }, (_, i) => Math.sin(i / N * TAU)), REV = Uint16Array.from({ length: N }, (_, i) => { let r = 0; for (let b = 1; b < N; b <<= 1) { r = r << 1 | (i & b ? 1 : 0); } return r; });
export function fft(a, b, inv) { for (let i = 0; i < N; i++) { const j = REV[i]; if (j > i) { let t = a[i]; a[i] = a[j]; a[j] = t; t = b[i]; b[i] = b[j]; b[j] = t; } } for (let s = 2; s <= N; s <<= 1) { const h = s >> 1, st = N / s; for (let i = 0; i < N; i += s) for (let j = 0, k = 0; j < h; j++, k += st) { const c = CO[k], d = inv ? SI[k] : -SI[k], p = i + j, q = p + h, x = a[q] * c - b[q] * d, y = a[q] * d + b[q] * c; a[q] = a[p] - x; b[q] = b[p] - y; a[p] += x; b[p] += y; } } }
// keep the first `cut` circles, and lean on the last few of them if `res` says so. The middle comes out at nought
export function soften(X, Y, cut, res = 0, keep = 0) { for (let i = 0; i < N; i++) { FR[i] = X[i]; FI[i] = Y[i]; } fft(FR, FI); if (!keep) FR[0] = FI[0] = 0; for (let k = 1; k < N; k++) { const f = k > N / 2 ? N - k : k, q = f / cut, h = (1 / (1 + Math.pow(q, 6)) + (res ? res * Math.exp(-Math.pow((f - cut) / (1 + cut * .16), 2)) : 0)) / N; FR[k] *= h; FI[k] *= h; } FR[0] /= N; FI[0] /= N; fft(FR, FI, 1); for (let i = 0; i < N; i++) { X[i] = FR[i]; Y[i] = FI[i]; } }

// ---- notes, tuned so that chords close up. A440, everything else a small fraction of it
const PURE = { C: .9, 'C#': 15 / 16, D: 1, Eb: 16 / 15, E: 9 / 8, F: 1.2, 'F#': 1.25, G: 4 / 3, A: 1.5, Bb: 1.6, B: 5 / 3 };
export const hz = n => { const m = /^([A-G][#b]?)(\d)$/.exec(n); return PURE[m[1]] * 880 / 3 * Math.pow(2, m[2] - 4); };
const line = s => s.trim().split(/\s*\|\s*/).map(b => { let t = 0; return b.split(/\s+/).map(q => { const [n, l] = q.split(':'), o = { t, l: +l, n, f: n === 'r' ? 0 : hz(n) }; t += +l; return o; }).filter(o => o.f); }); // twelve to the bar
const TUNE = line(`D4:3 A3:2 D4:1 F4:3 E4:2 D4:1 | E4:3 C4:2 A3:1 E4:5 r:1 | F4:3 D4:2 F4:1 G4:3 F4:2 D4:1 | A4:3 F4:2 C4:1 A4:5 r:1 | Bb4:2 A4:1 G4:2 A4:1 Bb4:3 D5:3 | A4:2 F4:1 D4:2 F4:1 A4:5 r:1 | G4:2 F4:1 Eb4:2 F4:1 G4:3 Bb4:3 | A4:3 E4:3 C#4:3 r:3`);
const LONG = line(`D4:6 F4:6 | E4:12 | F4:6 G4:6 | A4:12 | Bb4:6 D5:6 | A4:12 | G4:6 Bb4:6 | A4:6 C#4:6`); // the bones of it
const BASS = line(`D2:5 D2:1 D2:3 A1:2 C2:1 | A1:5 A1:1 E2:3 A1:3 | Bb1:5 Bb1:1 Bb1:3 F2:2 D2:1 | F2:5 F2:1 C2:3 F2:2 E2:1 | G1:5 G1:1 D2:3 G2:3 | D2:5 D2:1 A1:3 D2:3 | Eb2:5 Eb2:1 Bb1:3 Eb2:3 | A1:5 A1:1 E2:3 C#2:3`);
const CHORD = 'D3 F3 A3|A2 C3 E3|Bb2 D3 F3|F3 A3 C4|G2 Bb2 D3|D3 F3 A3|Eb3 G3 Bb3|A2 C#3 E3'.split('|').map(c => c.split(' ').map(hz));
const BPM = 132, EI = 20 / BPM, TICK = EI / 2; // an eighth (three to the beat), and half of one

// ---- the loop's a real string. It's pulled about by the pointer, waves run round it, and it takes a second or two to settle
const M = 256;
export class Str {
  constructor() { this.x = new Float32Array(M); this.y = new Float32Array(M); this.u = new Float32Array(M); this.v = new Float32Array(M); this.bx = new Float32Array(M); this.by = new Float32Array(M); this.grab = -1; this.rest = 0; this.w = 0; this.stir = 0; this.at = [9, 9]; this.on = 0; this.twang = 0; }
  // k: how much of it there is to pull. Returns how hard it's going
  step(dt, px, py, on) { const { x, y, u, v, bx, by } = this; this.on += ((on ? 1 : 0) - this.on) * (1 - Math.exp(-dt * 9)); this.rest -= dt; let bd = 1e9, bi = 0; for (let i = 0; i < M; i++) { const d = Math.hypot(px - bx[i] - x[i], py - by[i] - y[i]); if (d < bd) { bd = d; bi = i; } } this.near = bd; this.nearI = bi;
    if (on) { if (this.grab < 0 && bd < .075 && this.rest < 0) { this.grab = bi; this.gx = 0; } } else this.grab = -1; let let_go = 0;
    if (this.grab >= 0) { const g = this.grab, d = Math.hypot(px - bx[g], py - by[g]); if (d > .40) { this.grab = -1; this.rest = .22; let_go = d; } }
    const S = 8, h = dt / S, c2 = 150 * 150, k = 46, damp = 2.1; let pow = 0; const cx = px, cy = py, on_ = this.on;
    for (let s = 0; s < S; s++) { let lx = x[M - 1], ly = y[M - 1]; const x0 = x[0], y0 = y[0]; for (let i = 0; i < M; i++) { const nx = i === M - 1 ? x0 : x[i + 1], ny = i === M - 1 ? y0 : y[i + 1], X = x[i], Y = y[i]; let ax = c2 * (nx - 2 * X + lx) - k * X - damp * u[i], ay = c2 * (ny - 2 * Y + ly) - k * Y - damp * v[i];
          if (on_ > .01) { const dx = cx - bx[i] - X, dy = cy - by[i] - Y, r2 = dx * dx + dy * dy, q = on_ * 1.5 / (r2 + .035) * Math.exp(-r2 * 2.2); ax += dx * q * 6; ay += dy * q * 6; }
          if (this.grab >= 0) { let d = Math.abs(i - this.grab); d = Math.min(d, M - d); if (d < 14) { const w = Math.exp(-d * d / 30), tx = cx - bx[this.grab], ty = cy - by[this.grab]; ax += (tx * w - X) * 2600 * w; ay += (ty * w - Y) * 2600 * w; ax -= u[i] * 40 * w; ay -= v[i] * 40 * w; } }
          lx = X; ly = Y; u[i] += ax * h; v[i] += ay * h; x[i] = X + u[i] * h; y[i] = Y + v[i] * h; } }
    for (let i = 0; i < M; i++) { const l = Math.hypot(x[i], y[i]); if (l > .55) { x[i] *= .55 / l; y[i] *= .55 / l; } pow += u[i] * u[i] + v[i] * v[i]; } this.pow = Math.sqrt(pow / M); return this.twang = let_go; }
  // give it a knock at one place
  knock(i, x, y) { for (let d = -9; d <= 9; d++) { const j = (i + d + M) % M, w = Math.exp(-d * d / 22); this.u[j] += x * w; this.v[j] += y * w; } }
  add(X, Y, k) { for (let i = 0; i < N; i++) { const q = i * M / N, a = q | 0, f = q - a, b = (a + 1) % M; X[i] += (this.x[a] + (this.x[b] - this.x[a]) * f) * k; Y[i] += (this.y[a] + (this.y[b] - this.y[a]) * f) * k; } }
}

// ---- somebody's scribble, made into something that can be played
const tab = () => ({ X: new Float32Array(N), Y: new Float32Array(N) });
const LP = new Pen();
export class Mark {
  constructor(strokes) { this.s = strokes; this.t = tab(); this.fit(); }
  // all the strokes, out and back unless the ends meet, with a quick hop between one and the next
  fit() { const S = this.s; let x0 = 9, x1 = -9, y0 = 9, y1 = -9, len = 0; for (const s of S) for (let i = 0; i < s.length; i++) { const [x, y] = s[i]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); if (i) len += Math.hypot(x - s[i - 1][0], y - s[i - 1][1]); } this.x = (x0 + x1) / 2; this.y = (y0 + y1) / 2; this.r = Math.max(.02, Math.hypot(x1 - x0, y1 - y0) / 2); this.w = (x1 - x0) / 2 / this.r; this.h = (y1 - y0) / 2 / this.r; this.len = len; const k = 1 / this.r;
    LP.clear(); for (const s of S) { const p = s.map(q => [(q[0] - this.x) * k, (q[1] - this.y) * k]); const n = p.length; if (n < 2) { const [a, b] = p[0]; for (let i = 0; i <= 10; i++) LP.at(a + .05 * Math.cos(i / 10 * TAU), b + .05 * Math.sin(i / 10 * TAU), i ? 1 : .1); continue; } let l = 0; for (let i = 1; i < n; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); const gap = Math.hypot(p[0][0] - p[n - 1][0], p[0][1] - p[n - 1][1]), shut = n > 5 && gap < Math.min(.6, l * .16); p.forEach((q, i) => LP.at(q[0], q[1], i ? 1 : .1)); if (shut) LP.at(p[0][0], p[0][1], 1); else for (let i = n - 2; i >= 0; i--) LP.at(p[i][0], p[i][1], 1); }
    LP.table(this.t.X, this.t.Y); // how jagged it is, and how many corners it's got: that's what it'll play
    let c = 0, turn = 0; const { X, Y } = this.t, st = 16; for (let i = 0, last = -99; i < N; i += st) { const a = Math.atan2(Y[(i + st) % N] - Y[i], X[(i + st) % N] - X[i]), b = Math.atan2(Y[(i + 2 * st) % N] - Y[(i + st) % N], X[(i + 2 * st) % N] - X[(i + st) % N]); let d = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))); turn += d; if (d > .85 && i - last > st) { c++; last = i; } } this.corners = c; this.busy = turn / TAU; }
}
// k hits spread as evenly as they'll go over n steps. Five or seven in twelve are how half the world keeps time
export const spread = (k, n, r = 0) => Array.from({ length: n }, (_, i) => ((i + r) * k) % n < k);

// an owl on a branch. a: which way its head's facing. Owls can get to about three quarters of a turn. This one's a drawing
export function owl(P, a, o = {}) { const blink = o.blink ?? 1, br = o.puff ?? 0, H = .46, hy = .44, sw = o.sway || 0, J = .045; P.clear();
  // round the head, and flat against the edge of it when it's on the far side
  const at = e => { const c0 = Math.cos(e + a), s0 = Math.sin(e + a), hid = ss(.10, -.25, c0); return (f, y, r = H) => { const c = Math.cos(f + a), s = c < 0 ? Math.sign(s0) * (.985 + .015 * Math.abs(Math.sin(f + a))) : Math.sin(f + a), k = Math.sqrt(Math.max(.05, 1 - Math.pow((y - hy) / .50, 2))), Y = mix(y, hy, hid); return [mix(s * r * k, Math.sign(s0) * H * .985, hid) + sw * .5, Y]; }; };
  const tx = d => .30 * Math.sin(d * .95 + a) / Math.sin(.95), tz = d => Math.cos(d * .95 + a), dome = t => { const x = H * Math.cos(t), y = Math.sin(t); let q = 0; for (const d of [-1, 1]) { const w = Math.max(0, 1 - Math.abs(x - tx(d)) / .115); q += w * w * (.5 + .5 * w) * .22; } return [x * (1 + q * .5) + sw * .5, hy + .37 * y + q * (y > 0 ? 1 : 0)]; };
  const f = at(0), nose = f(0, .27, H + .06), top = f(0, .50, H + .02); P.run([nose, f(-.09, .36, H + .05), f(-.11, .44, H + .02), top]); const b1 = f(-.24, .62), b2 = f(-.50, .70), c1 = f(.24, .62), c2 = f(.50, .70); P.run([top, b1, b2]); P.run([b2, [mix(b1[0], b2[0], .5), mix(b1[1], b2[1], .5) - .035], [top[0], top[1] - .03], [mix(c1[0], c2[0], .5), mix(c1[1], c2[1], .5) - .035], c2]); P.run([c2, c1, top]); P.run([top, f(.11, .44, H + .02), f(.09, .36, H + .05), nose]);
  // the eyes are spirals: in to the middle and out again
  for (const d of [-1, 1]) { const e = d * .43, n = 150, g = at(e), hid = ss(.05, -.3, Math.cos(e + a)); for (let i = 0; i <= n; i++) { const u = i / n, k = u < .5 ? u * 2 : 2 - u * 2, r = mix(.205, .036, Math.pow(k, .85)) * (1 - hid), t = d * (u * TAU * 7) + (d > 0 ? Math.PI : 0), q = g(e + r * Math.cos(t) / H, hy + .03 + r * Math.sin(t) * (r > .15 ? 1 : mix(blink, 1, r / .15))); P.at(q[0], q[1], i ? (k > .86 ? 1.5 : .8) : J); } }
  // the back of its head, for when you see it
  { const g = at(Math.PI); let d = 1; [.70, .58, .46, .34, .22].forEach((y, j) => { const w = [.5, .8, .95, .85, .6][j], n = [2, 3, 4, 3, 2][j]; for (let i = 0; i < n * 6; i++) { const u = i / (n * 6), q = g(Math.PI + d * (u * 2 - 1) * w, y - .055 * Math.sqrt(1 - Math.pow(2 * fr(u * n) - 1, 2) + 1e-6)); P.at(q[0], q[1], i ? .6 : J); } d = -d; }); }
  // over the top, down one side, tail, up the other
  const c0 = dome(-.62); P.at(c0[0], c0[1], J); for (let i = 0; i <= 90; i++) { const q = dome(Math.PI + .62 - (Math.PI + 1.24) * i / 90); P.at(q[0], q[1], i ? 1 : J); }
  P.run([dome(-.62), [.40, .10], [.545 + br * .03, -.14], [.56 + br * .02, -.44], [.40, -.78], [.27, -1.02]]);
  P.run([[.27, -1.02], [.33, -.72], [.40, -.42], [.36, -.18]], .8); P.run([[.36, -.18], [.335, -.45], [.27, -.72], [.17, -.94]], .8); P.run([[.17, -.94], [.13, -1.22], [.045, -1.25], [.0, -1.0]]); P.run([[.0, -1.0], [-.045, -1.25], [-.13, -1.22], [-.17, -.94]]);
  P.run([[-.17, -.94], [-.27, -.72], [-.335, -.45], [-.36, -.18]], .8); P.run([[-.36, -.18], [-.40, -.42], [-.33, -.72], [-.27, -1.02]], .8); P.run([[-.27, -1.02], [-.40, -.78], [-.56 - br * .02, -.44], [-.545 - br * .03, -.14], [-.40, .10], dome(Math.PI + .62)]);
  // breast feathers, back and forth
  let dir = 1; [[.055, .25, 4], [-.11, .30, 5], [-.28, .31, 5], [-.45, .27, 4], [-.61, .19, 3]].forEach(([y, w, n]) => { for (let i = 0; i < n; i++) { const x0 = dir * (-w + 2 * w * i / n) * (1 + br * .1), x1 = dir * (-w + 2 * w * (i + 1) / n) * (1 + br * .1), d = .085; for (let j = 0; j <= 8; j++) { const u = j / 8; P.at(x0 + (x1 - x0) * u, y - d * Math.sqrt(Math.max(0, 1 - Math.pow(2 * u - 1, 2))), i || j ? .75 : .06); } } dir = -dir; });
  // feet, and the branch
  const by = x => -.90 - .05 * Math.sin(x * 1.7 + .5) + .012 * Math.sin(x * 9); P.at(.0, by(0) + .01, J); for (const d of [1, -1]) { P.run([[.04 * d, by(0)], [.09 * d, by(.1 * d) + .005]], 1); for (let i = 0; i < 3; i++) { const x = d * (.11 + i * .055); P.run([[x, by(x) + .005], [x + d * .005, by(x) + .055], [x + d * .030, by(x) + .05], [x + d * .034, by(x) - .055], [x + d * .045, by(x) + .005]], 1); } const E = 1.28 * d, tip = [E, by(E) + .05 * d]; P.run([[.29 * d, by(.29 * d)], [.6 * d, by(.6 * d)], [.95 * d, by(.95 * d)], tip], .8); if (d > 0) P.run([tip, [1.12, by(1.12) - .05], [.98, by(.98) - .055], [1.06, by(1.06) - .16], [1.17, by(1.17) - .24], [1.05, by(1.0) - .23], [.95, by(.95) - .06]], .8); else P.run([tip, [-1.02, by(-1.02) + .02], [-1.0, by(-1) + .12], [-.90, by(-.9) + .22], [-.88, by(-.88) + .10], [-.95, by(-.95) - .01]], .8); P.run([[(d > 0 ? .95 : -.95), by(.95 * d) - (d > 0 ? .06 : .01)], [.6 * d, by(.6 * d) - .065], [.3 * d, by(.3 * d) - .075], [0, by(0) - .07]], .8); }
  return P; }

// a small man out in the weather. w: how many steps he's taken. gust: 0 to 1, what the wind's done to his umbrella. up: how far off the ground it's got him
export function stroller(P, w, o = {}) { const gust = o.gust || 0, up = o.up || 0, W = o.wide || 1.55, J = .035; P.clear(); const go = w * .30, gy = x => -.62 + .085 * Math.sin((x + go) * 2.1) + .035 * Math.sin((x + go) * 4.7 + 1), lean = .05 + .10 * gust;
  const base = gy(0) + up, bob = .018 * Math.abs(Math.cos(w * Math.PI)) * (1 - ss(0, .1, up)), hip = [0, base + .368 + bob], nk = [lean, hip[1] + .30], dn = ss(0, .12, up);
  const foot = p => { p = fr(p); const st = p < .56, u = st ? p / .56 : (p - .56) / .44; const x = st ? mix(.16, -.16, u) : mix(-.16, .16, ss(0, 1, u)), y = st ? 0 : .085 * Math.sin(u * Math.PI); const sw = Math.sin(w * 9 + p * 6) * .05; return [mix(x, (p > .5 ? .06 : -.07) + sw - .05, dn), mix(gy(x) + up + y, base - .02 + .03 * Math.cos(w * 7 + p * 5), dn), st ? 0 : -.5 * Math.sin(u * TAU)]; };
  const leg = (p, x0) => { const f = foot(p), a = [x0, hip[1] - .03], dx = f[0] - a[0], dy = f[1] + .035 - a[1], d = Math.min(.348, Math.hypot(dx, dy)), h = Math.sqrt(Math.max(0, .175 * .175 - d * d / 4)), l = Math.hypot(dx, dy), k = [(a[0] + f[0]) / 2 - dy / l * h, (a[1] + f[1] + .035) / 2 + dx / l * h], an = [f[0], f[1] + .035], r = f[2]; const [A, B] = sides([a, k, an], [.040, .032, .022]); const c = Math.cos(r), s = Math.sin(r), q = (u, v) => [an[0] + u * c - v * s, an[1] - .035 + u * s + (v + .0) * c]; P.run([A[0], A[1], A[2], q(-.030, .0)]); P.run([q(-.030, 0), q(.02, -.004), q(.10, 0)]); P.run([q(.10, 0), q(.085, .034), B[0], B[1], B[2]]); };
  // umbrella
  const hand = [lean + .155, nk[1] - .085], tilt = -.10 - .28 * gust + .02 * Math.sin(w * 3), sh = .56, tx = Math.sin(-tilt), ty = Math.cos(tilt), T = [hand[0] - .06 + tx * sh * -1 * -1, hand[1] + ty * sh], U = (u, v) => [T[0] + u * ty + v * -tx * -1, T[1] - u * tx + v * ty], rad = mix(.50, .33, gust), rim = mix(-.215, .20, gust), arc = u => rim * Math.pow(Math.abs(u), mix(1.9, 1.3, gust)), can = u => U(u * rad, arc(u) + .012 * Math.sin(w * 11 + u * 5) * gust), dip = mix(.055, -.02, gust);
  const n = 5, jt = i => -1 + 2 * i / n; const tip = U(0, .06); P.at(tip[0], tip[1], 1); P.run([U(0, 0), can(.25), can(.5), can(.78), can(1)]); for (let i = n; i > 0; i--) { const a = can(jt(i)), b = can(jt(i - 1)), m = can((jt(i) + jt(i - 1)) / 2), e = can(1)[1], y = i => mix(U(0, rim)[1], 0, 0); const A_ = U(jt(i) * rad, rim), B_ = U(jt(i - 1) * rad, rim), M_ = U((jt(i) + jt(i - 1)) / 2 * rad, rim + dip); P.run([A_, M_, B_]); } P.run([can(-1), can(-.78), can(-.5), can(-.25), U(0, 0)]); for (const i of [2, 3]) { const A_ = U(jt(i) * rad, rim), m = U(jt(i) * rad * .62, arc(.55)); i === 2 ? P.run([U(0, 0), m, A_], .8) : P.run([U(jt(2) * rad, rim), U(0, rim + dip), A_], .8), i === 3 && P.run([A_, m, U(0, 0)], .8); }
  P.run([U(0, 0), hand, [hand[0] + .012 * tx, hand[1] - .10], [hand[0] + .03, hand[1] - .135], [hand[0] + .055, hand[1] - .10]]); P.run([[hand[0] + .055, hand[1] - .10], [hand[0] + .03, hand[1] - .125], hand], .6);
  // arm, head, hat
  P.run([[hand[0] + .015, hand[1] + .015], [hand[0] - .03, hand[1] + .02], [nk[0] + .07, nk[1] - .10], [nk[0] + .045, nk[1] - .02], [nk[0] + .02, nk[1] + .012]]); const h = [nk[0] + .025, nk[1] + .085], hd = (a, r) => [h[0] + Math.cos(a) * r, h[1] + Math.sin(a) * r]; P.run([[nk[0] + .02, nk[1] + .012], hd(-.9, .066), hd(-.35, .066), hd(-.12, .10), hd(.12, .070), hd(.55, .068)]); P.run([hd(.55, .068), hd(.40, .125), hd(.62, .10), hd(1.1, .105), hd(1.7, .112), hd(2.3, .10), hd(2.72, .078)]); P.run([hd(2.72, .078), hd(1.6, .055), hd(.55, .068)], .7); P.run([hd(2.72, .078), hd(3.4, .066), hd(4.1, .066), [nk[0] - .02, nk[1] + .012]]);
  // coat
  const fl = i => .022 * Math.sin(w * TAU + i) + .10 * gust; P.run([[nk[0] - .02, nk[1] + .012], [nk[0] - .06, nk[1] - .03], [nk[0] - .085, nk[1] - .16], [-.105 - fl(0) * .5, hip[1] + .02], [-.150 - fl(1), hip[1] - .10 + gust * .05]]); P.run([[-.150 - fl(1), hip[1] - .10 + gust * .05], [-.06, hip[1] - .075], [.0, hip[1] - .07]]);
  leg(w * .5 + .5, -.015); leg(w * .5, .015); P.run([[.02, hip[1] - .07], [.06, hip[1] - .075], [.115 + fl(2) * .3, hip[1] - .085]]); P.run([[.115 + fl(2) * .3, hip[1] - .085], [.10, hip[1] + .08], [nk[0] + .078, nk[1] - .12]]); P.run([[nk[0] + .078, nk[1] - .12], [hand[0] - .02, hand[1] - .012], hand]);
  // the ground, all the way out and back
  P.at(-W, gy(-W), J); for (let i = 0; i <= 70; i++) { const x = mix(-W, W, i / 70); P.at(x, gy(x), i ? .55 : J); } for (let i = 70; i >= 0; i--) { const x = mix(-W, W, i / 70); P.at(x, gy(x) - .028 - .03 * (.5 + .5 * Math.sin(x * 3.1 + go * 2.1)), .45); }
  P.at(tip[0], tip[1], J); return P; }

// a town that's all one line, and the river's the way home. each: width, height, what's on top
const TOWN = [[.16, .30, 0], [.10, .52, 1], [.13, .40, 0], [.20, .34, 2], [.09, .78, 3], [.15, .46, 4], [.12, .62, 0], [.24, .20, 5], [.11, .56, 1], [.14, .92, 6], [.10, .50, 0], [.17, .36, 4], [.13, .66, 3], [.22, .28, 2], [.10, .60, 1], [.62, .10, 7], [.12, .48, 0], [.15, .72, 4], [.10, .54, 3], [.18, .30, 5]], TOWNW = TOWN.reduce((a, b) => a + b[0] + .02, 0);
export function town(P, t, o = {}) { const W = o.wide || 1.6, y0 = -.22, off = t * .055, J = .05, up = [], wave = x => 1 + (o.wave ? o.wave(x) : 0); P.clear(); let x = -fr(off / TOWNW) * TOWNW, i = 0; while (x < -W - .7) { x += TOWN[i % TOWN.length][0] + .02; i++; } if (x > -W) { i = 0; x -= TOWNW; while (x < -W - .7) { x += TOWN[i % TOWN.length][0] + .02; i++; } }
  const at = (a, b) => up.push([a, b]); for (; x < W; i++) { const [w, h0, k] = TOWN[i % TOWN.length], h = h0 * wave(x + w / 2), c = x + w / 2, e = x + w; at(x, 0);
    if (k === 0) { at(x, h); at(e, h); } else if (k === 1) { at(x, h * .82); at(x + w * .2, h * .82); at(x + w * .2, h); at(e - w * .2, h); at(e - w * .2, h * .82); at(e, h * .82); } else if (k === 2) { at(x, h * .7); at(c, h); at(e, h * .7); } else if (k === 3) { at(x, h * .62); at(x + w * .3, h * .66); at(x + w * .3, h * .76); at(c, h * 1.05); at(e - w * .3, h * .76); at(e - w * .3, h * .66); at(e, h * .62); } else if (k === 4) { at(x, h * .8); at(x + w * .12, h * .8); for (let j = 0; j <= 8; j++) { const a = Math.PI * (1 - j / 8); at(c + Math.cos(a) * w * .38, h * .8 + Math.sin(a) * w * .5); if (j === 4) { at(c, h * .8 + w * .85); at(c, h * .8 + w * .5); } } at(e - w * .12, h * .8); at(e, h * .8); } else if (k === 5) { at(x, h); const n = 4; for (let j = 0; j < n; j++) { at(x + w * (j + .9) / n, h * 1.3); at(x + w * (j + 1) / n, h); } } else if (k === 6) { at(x, h * .55); at(x + w * .15, h * .55); at(x + w * .15, h * .74); at(x + w * .32, h * .74); at(x + w * .32, h * .84); at(c, h * .88); at(c, h * 1.08); at(c + .001, h * .88); at(e - w * .32, h * .84); at(e - w * .32, h * .74); at(e - w * .15, h * .74); at(e - w * .15, h * .55); at(e, h * .55); }
    else { const a = x + w * .24, b = e - w * .24, H = .42 * wave(c), d = .085, cab = (p, q, r, s, n = 8) => { for (let j = 1; j <= n; j++) { const u = j / n; at(mix(p, q, u), mix(r, s, u) - .5 * Math.abs(q - p) * u * (1 - u) * 1.9); } }; at(x, d); cab(x, a, d, H); at(a, 0); at(a + .012, 0); at(a + .012, H); const n = 10; for (let j = 1; j < n; j++) { const u = j / n, X = mix(a + .012, b, u), Y = H - (H - d - .03) * (1 - Math.pow(2 * u - 1, 2)); at(X, Y); at(X, d); at(X, Y); } at(b, H); at(b, 0); at(b + .012, 0); at(b + .012, H); cab(b + .012, e, H, d); at(e, d); }
    at(e, 0); x = e + .02; }
  for (const q of up) P.at(clamp(q[0], -W, W), y0 + q[1], q[0] < -W || q[0] > W ? .1 : 1); const n = up.length; for (let j = n - 1; j >= 0; j--) { const q = up[j], r = up[Math.max(0, j - 1)], m = Math.max(1, Math.ceil(Math.abs(q[1] - r[1]) / .035)); for (let e = 0; e < m; e++) { const u = e / m, h = mix(q[1], r[1], u), X = mix(q[0], r[0], u); P.at(clamp(X, -W, W) + (.006 + h * .035) * Math.sin(h * 46 - t * 5 + Math.sin(X * 3)), y0 - .035 - h * .62, X < -W || X > W ? .1 : .8); } } return P; }

// a jellyfish. p: how many times it's pushed. The rest of it finds out later
export function jelly(P, p, o = {}) { const J = .05, tl = o.tilt ?? .34, ct = Math.cos(tl), st = Math.sin(tl), sq = q => { const f = fr(q); return f < .30 ? ss(0, .30, f) : 1 - ss(.30, 1, f); }, push = sq(p), R = mix(.62, .47, push), H = mix(.40, .52, push), mx = mix(1.72, 1.98, push), turn = o.turn || 0; P.clear();
  const pt = (s, a) => { const y = s * mx, r = R * Math.pow(Math.sin(y), .86) * (1 + .03 * Math.cos(a * 8)), h = H * Math.cos(y); return [r * Math.sin(a + turn), .28 + h * ct - r * Math.cos(a + turn) * st]; };
  const n = 17; for (let i = 0; i < n; i++) { const a0 = i / n * TAU, a1 = (i + .5) / n * TAU, a2 = (i + 1) / n * TAU; for (let j = 0; j <= 9; j++) { const q = pt(1 - .93 * j / 9, a0 + (a1 - a0) * j / 9); P.at(q[0], q[1], .62); } for (let j = 1; j <= 9; j++) { const q = pt(.07 + .93 * j / 9, a1 + (a2 - a1) * j / 9); P.at(q[0], q[1], .62); } }
  for (let i = 0; i <= 150; i++) { const a = i / 150 * TAU, q = pt(1 - .035 * Math.sin(a * 17), a), b = .025 * Math.abs(Math.sin(a * 17)); P.at(q[0], q[1] - b, 1); }
  // frills in the middle, then the long ones. Each bit follows the bit above it
  const hang = (a, r, L, k, w, m) => { const q0 = pt(1, a), x0 = q0[0] * r, y0 = mix(.28 - .1, q0[1], r); for (let i = 0; i <= m; i++) { const u = i / m, late = p - u * .75, y = y0 - L * u * (1 + .10 * sq(late)), x = x0 * (1 - .30 * u) + u * .16 * Math.sin(late * TAU * .5 + a * 2 + u * 3) + Math.sin(u * k - p * TAU * .5 + a * 3) * w * (.3 + u) + .05 * (sq(late) - .4) * Math.sign(x0 || 1) * u; P.at(x, y, i ? .7 : J); } };
  for (const a of [-.9, .9, 0]) { const m = 60, L = .72, x0 = a * .10; for (let i = 0; i <= m; i++) { const u = i / m, late = p - u * .6, th = u * TAU * 7; P.at(x0 + .10 * Math.sin(late * TAU * .5 + a) * u + Math.sin(th) * .055 * (1 - u * .7), .12 - L * u + Math.cos(th) * .035 * (1 - u * .6), i ? .8 : J); } }
  for (let j = 0; j < 9; j++) { const a = (j / 9 + .05) * TAU, L = .95 + .22 * Math.sin(j * 2.4); hang(a, 1, L, 7, .035, 26); } return P; }

// Leonardo's screw for boring into the air: a mast, a turn and a bit of starched linen, and a floor to stand on
export function screw(P, a, o = {}) { const tl = o.tilt ?? .30, ct = Math.cos(tl), st = Math.sin(tl), J = .05, v = (r, th, y) => [r * Math.sin(th), y * ct - r * Math.cos(th) * st]; P.clear(); const put = (q, w = 1) => P.at(q[0], q[1], w);
  const T = 1.42, sail = (u, k) => { const th = a - u * T * TAU, R = mix(.80, .44, Math.pow(u, .8)), y = mix(-.10, .74, u); return v(k * R, th, y - .10 * k * k + .05 * Math.sin(k * Math.PI)); };
  put(v(0, 0, -.80)); put(v(0, 0, -.10)); const n = 38; for (let i = 0; i < n; i++) { const u = i / n, d = i % 2; for (let j = 0; j <= 4; j++) put(sail(u, d ? 1 - j / 4 : j / 4), .75); for (let j = 1; j < 3; j++) put(sail(u + j / 3 / n, d ? 0 : 1), .8); } put(sail(1, 1)); put(sail(1, .5)); put(sail(1, 0)); put(v(0, 0, .74)); put(v(0, 0, .96)); put(v(.018, 0, .96));
  // the rim again, all in one go, so it reads
  for (let i = 60; i >= 0; i--) put(sail(i / 60, 1), i === 60 ? J : 1); for (let i = 0; i <= 3; i++) { const th = a + i / 3 * TAU + .4; put(v(0, 0, -.14), i ? 1 : J); put(v(.44, th, -.76)); put(v(0, 0, -.14)); }
  for (let i = 0; i <= 72; i++) put(v(.50, i / 72 * TAU * 1 + a, -.80), i ? 1 : J); for (let i = 0; i <= 72; i++) put(v(.50, i / 72 * TAU + a, -.86), i ? 1 : J); for (let i = 0; i < 6; i++) { put(v(.50, a + i / 6 * Math.PI, -.80), J); put(v(-.50, a + i / 6 * Math.PI, -.80), .5); } return P; }

// a merry-go-round, with the same mare on it five times
const HT = { X: new Float32Array(N), Y: new Float32Array(N) }, HP_ = new Pen();
export function carousel(P, rot, gait, o = {}) { const n = o.n || 5, tl = .17, ct = Math.cos(tl), st = Math.sin(tl), J = .04, v = (r, th, y) => { const z = r * Math.cos(th), k = 1 / (1.12 - .16 * z); return [r * Math.sin(th) * k, (y * ct - z * st) * k]; }, put = (q, w = 1) => P.at(q[0], q[1], w); P.clear(); const top = 1.06, ry = .62, by = -.66, R = .98, m = 14;
  put(v(0, 0, top + .10)); put(v(0, 0, top)); for (let i = 0; i < m; i++) { const a = rot * .5 + i / m * TAU, b = rot * .5 + (i + 1) / m * TAU, c = rot * .5 + (i + .5) / m * TAU; if (i % 2) { put(v(0, 0, top), .8); put(v(R * .5, a, mix(top, ry, .5) - .05), .8); } else if (i) put(v(R * .5, a, mix(top, ry, .5) - .05), .8); put(v(R, a, ry)); put(v(R, a, ry), .8); for (let j = 1; j <= 6; j++) { const u = j / 6, t = mix(a, b, u); put(v(R * 1.01, t, ry - .085 * Math.sqrt(Math.max(0, 1 - Math.pow(2 * u - 1, 2)))), 1); } if (!(i % 2)) { put(v(R * .5, b, mix(top, ry, .5) - .05), .8); put(v(0, 0, top), .8); put(v(R * .5, b, mix(top, ry, .5) - .05), .8); put(v(R, b, ry), .8); } } for (let i = 0; i <= 60; i++) put(v(R, rot * .5 + i / 60 * TAU, ry), i ? 1 : J);
  horse(HP_, gait, { wind: gait * TAU }).table(HT.X, HT.Y, J); const st_ = 11;
  for (let h = 0; h < n; h++) { const th = rot + h / n * TAU, r = .80, c = Math.cos(th), s = .40 * (1 + .10 * c), yb = -.06 + .10 * Math.sin(gait * Math.PI + h * 2.5), q = v(r, th, 0), k = 1 / (1.12 - .16 * r * c), f = Math.abs(c) < .16 ? .16 * (Math.sign(c) || 1) : c; put(v(r, th, ry - .02), J); put([q[0], q[1] + (yb + .16) * k]); const x0 = -.06; for (let i = 0; i < N; i += st_) put([q[0] + (HT.X[i] - x0) * s * f * k, q[1] + (yb + HT.Y[i] * s) * k], i ? Math.min(1, .25 / (1e-3 + Math.hypot(HT.X[i] - HT.X[i - st_], HT.Y[i] - HT.Y[i - st_]) * 3)) : J); put([q[0], q[1] + (yb + .16) * k], J); put([q[0], q[1] + (yb - .10) * k], J); put(v(r, th, by)); }
  for (const d of [0, -.07]) for (let i = 0; i <= 64; i++) put(v(R, i / 64 * TAU, by + d), i ? 1 : J); return P; }

// a hand that counts. e: how far each finger's up, thumb first
export function hand(P, e, o = {}) { const J = .05; P.clear(); const F = [[-.235, .045, .56, -.15], [-.075, .085, .64, -.045], [.083, .072, .59, .055], [.228, .005, .46, .17]], w = [.068, .070, .067, .060];
  const fin = i => { const [x, y, L, r] = F[i], k = clamp(e[i + 1]), b = (1 - k) * 1.62, a = [.44, .31, .25], y1 = a[0] * L * Math.cos(b), y2 = y1 + a[1] * L * Math.cos(b * 2.1), y3 = y2 + a[2] * L * Math.cos(Math.min(3.0, b * 2.7)), top = Math.max(y1, y2, y3, .10), rr = r * (.4 + .6 * k), W = w[i], q = (u, v) => [x + u * Math.cos(rr) + v * Math.sin(rr), y + v * Math.cos(rr) - u * Math.sin(rr)]; const t = Math.max(.02, top - W * .2); P.run([q(-W * 1.02, 0), q(-W, t * .5), q(-W * .94, t * .82), q(-W * .70, t + W * .62), q(0, t + W * .98), q(W * .70, t + W * .62), q(W * .94, t * .82), q(W, t * .5), q(W * 1.02, 0)]); const curl = ss(.10, .34, top - y3); if (curl > 0) { const yt = y3 - W; P.run([q(W * .80, 0), q(W * .80, mix(top * .5, yt + W, curl)), q(W * .5, mix(top * .5, yt + W * .1, curl)), q(0, mix(top * .5, yt - W * .12, curl)), q(-W * .5, mix(top * .5, yt + W * .1, curl)), q(-W * .80, mix(top * .5, yt + W, curl)), q(-W * .80, 0)], .8); P.run([q(-W * .80, 0), q(0, .015), q(W * 1.02, 0)], .8); } else { P.run([q(W * 1.02, 0), q(W * .5, .02 + .46 * L), q(0, .465 * L), q(-W * .6, .445 * L)], 1); P.run([q(-W * .6, .445 * L), q(W * .2, .44 * L), q(W * 1.02, 0)], .6); } };
  const th = clamp(e[0]), A = (a, b) => mix(b, a, th); P.run([[-.20, -1.12], [-.205, -.98], [-.235, -.84], [-.315, -.66], [A(-.44, -.36), A(-.47, -.52)], [A(-.60, -.30), A(-.30, -.36)], [A(-.70, -.14), A(-.16, -.26)], [A(-.725, -.02), A(-.085, -.245)], [A(-.66, .015), A(-.05, -.18)], [A(-.60, -.09), A(-.12, -.165)], [A(-.49, -.22), A(-.25, -.21)], [-.345, -.33 + .05 * (1 - th)], [-.315, -.20], [-.305, .03]]);
  fin(0); fin(1); fin(2); fin(3); P.run([[.29, .0], [.335, -.22], [.325, -.48], [.27, -.72], [.215, -.92], [.20, -1.12]]); P.run([[.20, -1.12], [.07, -1.15], [-.07, -1.15], [-.20, -1.12]], .7);
  P.at(-.30, -.20, J); P.run([[-.30, -.20], [-.13, -.24], [-.06, -.40], [-.075, -.62], [-.11, -.76]], .9); P.run([[-.11, -.76], [-.06, -.58], [-.045, -.38], [-.12, -.215], [-.25, -.185]], .9); P.run([[-.25, -.185], [-.02, -.20], [.15, -.30], [.24, -.33]], .9); P.run([[.24, -.33], [.13, -.27], [-.0, -.175], [-.30, -.165]], .9); return P; }

// ---- the pictures. Each one's a function that draws itself with the pen, once per few milliseconds
export const FIG = {
  loop(P) { P.clear(); for (let i = 0; i < 128; i++) { const a = -i / 128 * TAU; P.at(Math.cos(a), Math.sin(a)); } },
  horse(P, c) { horse(P, c.gait, { wind: c.gait * TAU }); for (let i = 0; i < P.x.length; i++) P.y[i] += .04; },
  bird(P, c) { const f = Math.sin(c.t * 9), up = .55 * f, t = .25 * f; P.clear(); P.run([[-1.1, up * 1.1], [-.62, .28 + up * .55], [-.16, .10], [0, .24], [.16, .10], [.62, .28 + up * .55], [1.1, up * 1.1]]); P.run([[1.1, up * 1.1], [.6, .06 + up * .5], [.17, -.12], [.20, -.55 - t * .3]]); P.run([[.20, -.55 - t * .3], [0, -.36], [-.20, -.55 - t * .3]]); P.run([[-.20, -.55 - t * .3], [-.17, -.12], [-.6, .06 + up * .5], [-1.1, up * 1.1]]); },
};

// ---- the beam. It makes the sound, and the sound's all there is. x is the left speaker, y is the right
export const LOUD = .42; // how far a speaker moves for one unit of picture
const P0 = new Pen(), Tm = tab(), To = tab();
const nearest = (f, set) => { let b = set[0], d = 9; for (const s of set) for (let o = -3; o <= 3; o++) { const g = s * Math.pow(2, o), e = Math.abs(Math.log2(g / f)); if (e < d) { d = e; b = g; } } return b; };
export class Beam {
  constructor({ sr = 48000, rng = Math.random, first = null, calm = 0 } = {}) { Object.assign(this, { sr, rng, first, calm }); this.L = new Float32Array(16384); this.R = new Float32Array(16384); this.str = new Str(); this.nz = 1; this.reset(); }
  reset() { this.n = 0; this.song = 0; this.tk = 0; this.toTick = 0; this.bar = 0; this.A = tab(); this.B = tab(); this.ph = 0; this.f = hz('D3'); this.fT = this.f; this.am = 0; this.amT = 0; this.env = 1; this.ox = this.oy = 0; this.org = []; this.hits = []; this.th = []; this.fz = { a: 0, k: 0, x: 0, y: 0 }; this.marks = []; this.solo = null; this.sw = 0; this.sc = null; this.old = null; this.rate = 1; this.lev = 1; this.t = 0; this.kx = this.ky = 0; this.turn = 0; this.open = 0; this.px = this.py = 9; this.pon = false; this.log = []; this.i = -1; this.done = false; this.ready = false; this.go(0); }
  // ---- which picture
  go(i) { const s = this.plan ? this.plan[i] : PLAN[i]; if (!s) { this.done = true; return; } this.i = i; this.old = this.sc; this.c0 = this.c; this.sc = SCENE[s]; this.c = { b: 0, t: 0, bar: 0, act: 99, n: 0, gait: .84, st: {}, B: this }; this.left = this.sc.bars; this.mv = this.old ? 0 : 1; this.shift = -1; this.sc.start?.(this, this.c); this.log.push([this.t, s]); }
  figure(sc, c, T) { P0.clear(); sc.fig(P0, c, this); P0.table(T.X, T.Y); }
  // ---- everything that happens on a beat
  tick() { const k = this.tk % 24, sc = this.sc, c = this.c; if (k === 0) { if (this.tk) { this.bar++; this.newBar(); } } const s = this.sc, B = this.bar % 8; this.sc.tick?.(this, k, this.c);
    const tune = s.tune || TUNE, bass = s.bass || BASS;
    if (k % 2 === 0) { const e = k / 2; if (!s.mute) { for (const o of bass[B % bass.length]) if (o.t === e) this.pluck(o.f * (s.up || 1)); if (s.organ) for (const o of LONG[B % 8]) if (o.t === e) this.pipe(o); if (s.lead !== 0) { for (const o of tune[B % tune.length]) if (o.t === e) this.sing(o); } } this.others(e); }
    if (s.groove && !this.solo) s.groove(this, k, this.bar); else if (this.solo) { if (k % 6 === 4) this.hat(.5); }
    this.tk++; this.toTick += TICK * this.sr; }
  newBar() { if (this.solo && this.solo.state === 'wait' && this.solo.t > .8) this.adopt(); if (!this.solo && --this.left <= 0) { this.go(this.i + 1); } }
  pluck(f) { this.fT = f; this.env = 1.0; this.f += (f - this.f) * .5; }
  hat(v = 1) { if (this.fz.a < .02 * v) this.fz.a = .016 * v; this.fz.k = 1 / (.022 * this.sr); }
  brush(v = 1) { this.fz.a = .03 * v; this.fz.k = 1 / (.07 * this.sr); }
  thump(a, f0, f1, tau, o = {}) { this.th.push({ i: this.n, a, f0, f1, tau, ph: this.rng(), rx: 1, ry: 1, ...o }); if (this.th.length > 12) this.th.shift(); }
  hit(T, f, len, o) { this.hits.push({ i0: this.n + (o.late || 0) * this.sr | 0, len: len * this.sr | 0, T, f, ph: 0, x: 0, y: 0, s: .2, rot: 0, dec: 3, ...o }); if (this.hits.length > 16) this.hits.shift(); }
  // the tune. Whatever you drew last sings it. If you haven't drawn anything, a small bird does
  sing(o) { const c = this.c, s = this.sc; if (this.solo) { if (this.solo.state === 'wait') { this.solo.fT = this.reg(o.f, this.solo.m); this.solo.env = 1; } return; } const m = this.marks[this.marks.length - 1]; if (!m && s.shy) return; const h = Math.log2(o.f / hz('D4')); const go = (late, k, len) => { if (m) { const q = this.seat(m, 0); this.hit(m.t, this.reg(o.f, m), len, { x: q[0], y: q[1] + h * .10, s: q[2] * k, rot: q[3] || 0, late }); } else { const q = s.perch ? s.perch(c, this) : [.62, .62, .15]; P0.clear(); FIG.bird(P0, { t: this.t + late }); const T = tab(); P0.table(T.X, T.Y); this.hit(T, o.f, len, { x: q[0], y: q[1] + h * .32, s: q[2] * k, late }); } };
    go(0, 1, Math.min(.105, o.l * EI * .62)); if (o.l >= 3 && s.echo !== 0) go(EI * 2, .62, .07); if (o.l >= 5) go(EI * 4, .4, .06); }
  // big busy drawings sing low, small plain ones high
  reg(f, m) { const o = m.busy > 7 || m.len > 6 ? .5 : m.busy < 1.6 && m.len < 1.6 ? 2 : 1; return f * o; }
  // the ones you drew before that keep time instead, as many knocks to the bar as they've got corners
  others(e) { if (this.solo || this.sc.mute) return; const ch = CHORD[this.bar % 8]; for (let j = 0; j < this.marks.length - 1; j++) { const m = this.marks[j], k = clamp(m.corners, 3, 7), r = spread(k, 12, j * 5 + 2); if (!r[e]) continue; let n = 0; for (let i = 0; i < e; i++) n += r[i]; const q = this.seat(m, this.marks.length - 1 - j); this.hit(m.t, ch[n % 3] * (m.busy < 3 ? 2 : 1), .062, { x: q[0], y: q[1], s: q[2], rot: q[3] || 0, late: TICK * .98, dec: 6 }); } }
  seat(m, j) { const s = this.sc, c = this.c, q = s.seat ? s.seat(j, c, this) : null, d = this.wide, a = this.t * .13 + j * 2.1, base = q || (d > 1 ? [[1.12, .30, .26], [-1.14, -.02, .24], [1.10, -.52, .22]][j] : [[.36, 1.22, .26], [-.42, 1.02, .24], [.1, -1.30, .24]][j]); const k = ss(0, 1.5, this.t - m.born); return [mix(m.x, base[0] + (q ? 0 : .04 * Math.sin(a)), k), mix(m.y, base[1] + (q ? 0 : .05 * Math.cos(a * 1.3)), k), mix(m.r, base[2], k), (base[3] || 0) * k + (m.spin || 0)]; }
  // a pipe of the toy organ: one more circle, turning the other way
  pipe(o) { const V = this.org; for (const v of V) v.off = 1; V.push({ f: o.f * 1.0012, ph: this.ph * Math.round(o.f / this.f) % 1, a: 0, aT: this.sc.organ, dir: -1, off: 0, left: o.l * EI * this.sr }); if (V.length > 5) V.shift(); }
  // ---- your pen
  pen(p, first) { if (first || !this.solo) { const s = this.solo; if (s && s.state === 'wait') { s.st.push([p]); s.state = 'draw'; } else this.solo = { st: [[p]], state: 'draw', A: tab(), B: tab(), f: 660, fT: 660, ph: 0, env: 1, t: 0, m: null, hop: 0, fresh: 1 }; } else { const l = this.solo.st[this.solo.st.length - 1], q = l[l.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > .006 && l.length < 700) l.push(p); } }
  lift() { const s = this.solo; if (s && s.state === 'draw') { s.state = 'wait'; s.t = 0; s.snap = 1; this.thump(.10, 210, 90, .03); } }
  adopt() { const s = this.solo; this.solo = null; this.last = s; const m = new Mark(s.st); m.born = this.t; this.marks.push(m); if (this.marks.length > 3) this.marks.shift(); if (!this.first) this.first = m; this.kept?.(m); this.left = Math.max(this.left, 4); this.brush(1); }
  inkUp(dt) { const s = this.solo; if (!s) return; s.t += dt; s.m = new Mark(s.st); const l = Math.max(.05, s.m.len), T = s.A; s.A = s.B; s.B = T; const m = s.m; for (let i = 0; i < N; i++) { T.X[i] = m.t.X[i]; T.Y[i] = m.t.Y[i]; } const j = s.state === 'draw' ? 0 : .012 * Math.exp(-s.t * 3) * Math.sin(s.t * 60); const r = m.r * (1 + j) * (.94 + .06 * s.env); soften(T.X, T.Y, clamp(13000 / s.f, 12, 400), 0, 1); for (let i = 0; i < N; i++) { T.X[i] = m.x + T.X[i] * r; T.Y[i] = m.y + T.Y[i] * r; } if (s.fresh) { s.A.X.set(T.X); s.A.Y.set(T.Y); s.fresh = 0; }
    s.env *= Math.exp(-dt * 3); if (s.state === 'draw') { const want = clamp(300 * Math.pow(l, -.55), 98, 900); s.fT = nearest(want, CHORD[this.bar % 8]); } }
  // ---- so many samples more
  render(n) { if (this.L.length < n) { this.L = new Float32Array(n * 2); this.R = new Float32Array(n * 2); } let o = 0; while (o < n) { while (this.toTick <= .5) this.tick(); const m = Math.max(1, Math.min(n - o, this.q || 420, Math.ceil(this.toTick / Math.max(.02, this.rate)))); this.block(o, m); o += m; } return n; }
  block(o, m) { const { sr, L, R, c, sc } = this, dt = m / sr, rt = this.rate; this.t += dt; c.t += dt * rt; c.act += dt; c.b += dt * rt / (3 * EI); c.bar = c.b / 4; c.gait = .84 + fr(c.b); c.e = this.env; sc.step?.(this, c, dt); this.inkUp(dt);
    // the new outline
    const A = this.A, B = this.B; this.figure(sc, c, B); if (this.mv < 1) { const cc = this.c0; cc.t += dt; cc.act += dt; cc.b += dt / (3 * EI); cc.bar = cc.b / 4; cc.gait = .84 + fr(cc.b); this.figure(this.old, cc, To); if (this.shift < 0) { let bs = 1e9; for (let s = 0; s < N; s += N / 64) { let e = 0; for (let i = 0; i < N; i += N / 64) { const j = (i + s) % N; e += (B.X[i] - To.X[j]) ** 2 + (B.Y[i] - To.Y[j]) ** 2; } if (e < bs) { bs = e; this.shift = s; } } } this.mv = Math.min(1, this.mv + dt / (this.sc.slide || 1.1)); const w = .22, fr_ = this.mv * (1 + 2 * w) - w; for (let i = 0; i < N; i++) { const j = (i + this.shift) % N, k = ss(fr_ + w, fr_ - w, i / N); B.X[i] = mix(To.X[j], B.X[i], k); B.Y[i] = mix(To.Y[j], B.Y[i], k); } }
    let cut = sc.cut ? sc.cut(c, this) : 400; cut = Math.min(cut * Math.pow(2, -this.open * 3.4), 8500 / Math.max(40, this.f)); soften(B.X, B.Y, Math.max(1, cut), sc.res ? sc.res(c, this) : 0);
    const S = this.str; for (let i = 0; i < M; i++) { S.bx[i] = B.X[i * N / M] * this.am + this.ox; S.by[i] = B.Y[i * N / M] * this.am + this.oy; } this.acc = (this.acc || 0) + dt; if (this.acc > .012) { if (S.step(this.acc, this.px, this.py, this.pon && !this.solo) > 0) this.onTwang?.(); this.acc = 0; } S.add(B.X, B.Y, 1 / Math.max(.2, this.am));
    const f0 = this.f, g = 1 - Math.exp(-dt * 34); this.f += (this.fT - this.f) * g; const f1 = this.f; this.env += (.86 - this.env) * (1 - Math.exp(-dt * 5)); this.amT = (sc.size ?? .6) * (sc.amp ? sc.amp(c, this) : 1); const a0 = this.am_ ?? 0; this.am += (this.amT - this.am) * (1 - Math.exp(-dt * (sc.soft || 9))); const a1 = this.am_ = this.am * this.env, x0 = this.ox, y0 = this.oy, to = sc.at ? sc.at(c, this) : [0, 0]; this.ox += (to[0] - this.ox) * (1 - Math.exp(-dt * 6)); this.oy += (to[1] - this.oy) * (1 - Math.exp(-dt * 6)); const x1 = this.ox, y1 = this.oy;
    let ph = this.ph; const V = this.org, AX = A.X, AY = A.Y, BX = B.X, BY = B.Y, im = 1 / m, rk = rt / sr;
    for (let i = 0; i < m; i++) { const k = i * im; ph += (f0 + (f1 - f0) * k) * rk; if (ph >= 1) ph -= 1; const p = ph * N, a = p | 0, q = p - a, b = (a + 1) & (N - 1), z = a0 + (a1 - a0) * k; const xa = AX[a] + (AX[b] - AX[a]) * q, xb = BX[a] + (BX[b] - BX[a]) * q, ya = AY[a] + (AY[b] - AY[a]) * q, yb = BY[a] + (BY[b] - BY[a]) * q; L[o + i] = (xa + (xb - xa) * k) * z + x0 + (x1 - x0) * k; R[o + i] = (ya + (yb - ya) * k) * z + y0 + (y1 - y0) * k; }
    this.ph = ph; this.A = B; this.B = A;
    for (let j = V.length - 1; j >= 0; j--) { const v = V[j]; let ph = v.ph, a = v.a; const w = v.f * rk, up = 1 / (.02 * sr), dn = Math.exp(-1 / (.05 * sr)), fade = Math.exp(-1 / (2.2 * sr)); for (let i = 0; i < m; i++) { ph += w; if (v.off || v.left-- < 0) a *= dn; else if (a < v.aT && !v.up) { a += up * v.aT; if (a >= v.aT) v.up = 1; } else a *= fade; const t = ph * TAU, s = v.dir; L[o + i] += a * Math.cos(t); R[o + i] += a * s * Math.sin(t); } v.ph = ph % 1; v.a = a; if (a < 1e-4 && (v.off || v.left < 0)) V.splice(j, 1); }
    // somebody else has the beam for a moment
    for (let j = 0; j < this.hits.length; j++) { const h = this.hits[j], d = this.n - h.i0; if (d >= h.len) { this.hits.splice(j--, 1); continue; } if (d + m <= 0) continue; const X = h.T.X, Y = h.T.Y, ed = Math.min(.0055 * sr, h.len * .3), cs = Math.cos(h.rot), sn = Math.sin(h.rot), w = h.f * rk; let ph = h.ph; for (let i = Math.max(0, -d); i < m; i++) { const e = d + i; if (e >= h.len) break; ph += w; if (ph >= 1) ph -= 1; const p = ph * N, a = p | 0, q = p - a, b = (a + 1) & (N - 1); let k = Math.min(1, e / ed, (h.len - e) / ed); k = k * k * (3 - 2 * k); const u = e / h.len, s = h.s * (1 + .22 * Math.exp(-u * 9)) * Math.exp(-u * h.dec * .12), x = (X[a] + (X[b] - X[a]) * q) * s, y = (Y[a] + (Y[b] - Y[a]) * q) * s; L[o + i] += (h.x + x * cs - y * sn - L[o + i]) * k; R[o + i] += (h.y + x * sn + y * cs - R[o + i]) * k; } h.ph = ph; }
    // your pen has all of it
    const s = this.solo || this.last; const wT = this.solo ? 1 : 0; if (s && (this.sw > .001 || wT)) { const w0 = this.sw, w1 = this.sw = clamp(w0 + (wT ? dt / .035 : -dt / .03)); let ph = s.ph; const f0 = s.f; s.f += (s.fT - s.f) * (1 - Math.exp(-dt * 26)); for (let i = 0; i < m; i++) { const k = i * im; ph += (f0 + (s.f - f0) * k) * rk; if (ph >= 1) ph -= 1; const p = ph * N, a = p | 0, q = p - a, b = (a + 1) & (N - 1), xa = s.A.X[a] + (s.A.X[b] - s.A.X[a]) * q, xb = s.B.X[a] + (s.B.X[b] - s.B.X[a]) * q, ya = s.A.Y[a] + (s.A.Y[b] - s.A.Y[a]) * q, yb = s.B.Y[a] + (s.B.Y[b] - s.B.Y[a]) * q; let w = w0 + (w1 - w0) * k; w = w * w * (3 - 2 * w); L[o + i] += (xa + (xb - xa) * k - L[o + i]) * w; R[o + i] += (ya + (yb - ya) * k - R[o + i]) * w; } s.ph = ph; } else this.sw = 0;
    // feet, and the brush
    for (let j = 0; j < this.th.length; j++) { const h = this.th[j]; let ph = h.ph; const d0 = (this.n - h.i) / sr; if (d0 > h.tau * 7) { this.th.splice(j--, 1); continue; } for (let i = 0; i < m; i++) { const d = d0 + i / sr, f = h.f1 + (h.f0 - h.f1) * Math.exp(-d / (h.tau * .5)); ph += f * rk; const a = h.a * Math.min(1, d / .002) * Math.exp(-d / h.tau); L[o + i] += a * h.rx * Math.cos(ph * TAU); R[o + i] += a * h.ry * Math.sin(ph * TAU); } h.ph = ph; }
    const z = this.fz; if (z.a > 1e-5) { let r = this.nz; for (let i = 0; i < m; i++) { r = Math.imul(r, 48271) & 0x7fffffff; const u = r / 1073741824 - 1; r = Math.imul(r, 48271) & 0x7fffffff; const v = r / 1073741824 - 1; L[o + i] += (u - z.x) * z.a; R[o + i] += (v - z.y) * z.a; z.x += (u - z.x) * .5; z.y += (v - z.y) * .5; z.a *= 1 - z.k; } this.nz = r || 1; }
    const l0 = this.lev_ ?? 0, l1 = this.lev_ = this.lev; for (let i = 0; i < m; i++) { const k = l0 + (l1 - l0) * i * im; let x = L[o + i] * k, y = R[o + i] * k; const r = Math.hypot(x, y); if (r > 1.6) { const g = (1.6 + .5 * (1 - Math.exp(-(r - 1.6) / .5))) / r; x *= g; y *= g; } L[o + i] = x; R[o + i] = y; }
    this.n += m; this.toTick -= m * rt; }
}

const gallop = (B, k, v = 1) => { const q = k % 6; if (q === 0) B.thump(.13 * v, 150, 52, .075); if (q === 3) B.thump(.055 * v, 110, 74, .035); if (q === 4) B.thump(.06 * v, 120, 82, .035); if (q === 5) B.thump(.07 * v, 130, 88, .035); };
export const SCENE = {
  hum: { bars: 2, size: .62, mute: 1, soft: 2.2, fig: FIG.loop, start(B) { B.fT = B.f = hz('D3'); } },
  flower: { bars: 8, size: .42, organ: .34, shy: 1, fig: FIG.loop, groove(B, k, b) { if (b % 8 > 1 && k % 6 === 4) B.hat(.6); } },
  horse: { bars: 8, size: .98, fig: FIG.horse, perch: (c, B) => [.10 + .5 * Math.sin(c.t * .5), .62, .13], groove(B, k) { gallop(B, k); if (k % 6 === 4) B.hat(1); if (k % 12 === 6) B.brush(.6); }, seat: j => j ? null : [-.03, .52, .20] },
};
export const PLAN = ['hum', 'flower', 'horse', 'horse'];

// ---- light. The spot leaves the same amount of it every instant, so it's bright where it dawdles and thin where it runs
const BEAM_V = /* glsl */`in vec3 position; in vec2 p0,p1,p2,p3; uniform vec2 uHalf; uniform float uUnit,uSig,uRate,uAll,uFirst; out vec3 vQ; flat out vec4 vE;
vec2 cr(vec2 a,vec2 b,vec2 c,vec2 d,float t){return .5*((2.*b)+(c-a)*t+(2.*a-5.*b+4.*c-d)*t*t+(3.*b-a-3.*c+d)*t*t*t);}
void main(){vec2 a=cr(p0,p1,p2,p3,position.z)*uUnit,b=cr(p0,p1,p2,p3,position.z+.5)*uUnit;vec2 d=b-a;float l=length(d);d=l>1e-4?d/l:vec2(1.,0.);vec2 n=vec2(-d.y,d.x);float R=uSig*3.3;
  vec2 q=mix(a-d*R,b+d*R,position.x)+n*position.y*R;vQ=vec3(position.x>.5?l+R:-R,position.y*R,max(l,.03));float age=(uAll-float(gl_InstanceID)-position.z)/uRate;
  float v=l*2.*uRate/uUnit;float z=pow((v+6.)/300.,.42)*smoothstep(-1.,2.5,v);float h=d.x*d.x;vE=vec4(h,1.-h,exp(-age/TF),exp(-age/TS))*vec4(z,z,1.,1.);gl_Position=vec4(q/uHalf,0.,1.);}`;
const BEAM_F = /* glsl */`precision highp float; layout(location=0) out vec4 o; in vec3 vQ; flat in vec4 vE; uniform float uSig,uInk;
float erf(float x){float s=sign(x),a=abs(x);x=1.+(.278393+(.230389+.078108*(a*a))*a)*a;x*=x;return s-s/(x*x);}
void main(){float k=.70711/uSig;float e=(erf(vQ.x*k)-erf((vQ.x-vQ.z)*k))/vQ.z*exp(-vQ.y*vQ.y*k*k)*uInk;o=vec4(vE.xy*vE.z,vE.xy*vE.w)*e;}`;
const TF = .055, TS = .42;
const FADE_F = `layout(location=0) out vec4 o; uniform vec4 uK; void main(){o=uK;}`;
const DOWN_F = `layout(location=0) out vec4 o; in vec2 vUv; uniform sampler2D tA; uniform vec2 uE; uniform vec4 uM; void main(){vec4 s=texture(tA,vUv)*4.+texture(tA,vUv+uE*vec2(-1.,-1.))+texture(tA,vUv+uE*vec2(1.,-1.))+texture(tA,vUv+uE*vec2(-1.,1.))+texture(tA,vUv+uE);s*=.125;if(uM.x>0.)s=vec4(s.rg*uM.x+s.ba*uM.y,0.,0.);o=s;}`;
const UP_F = `layout(location=0) out vec4 o; in vec2 vUv; uniform sampler2D tA; uniform vec2 uE; uniform vec4 uM; void main(){vec2 e=uE;vec4 s=texture(tA,vUv+vec2(-2.,0.)*e)+texture(tA,vUv+vec2(2.,0.)*e)+texture(tA,vUv+vec2(0.,2.)*e)+texture(tA,vUv+vec2(0.,-2.)*e)+2.*(texture(tA,vUv+e*vec2(1.,1.))+texture(tA,vUv+e*vec2(-1.,1.))+texture(tA,vUv+e*vec2(1.,-1.))+texture(tA,vUv+e*vec2(-1.,-1.)));o=s/12.*uM.x;}`;
const GU = { tBeam: { value: null }, tGlow: { value: null }, tFar: { value: null }, uUn: { value: 1 }, uGl: { value: new THREE.Vector4(1, 0, 0, 0) } };
function tube(NL) { return `layout(location=0) out vec4 o; in vec2 vUv; uniform vec2 uRes; uniform float uAsp,uTime,uUn,uPx; uniform sampler2D tBeam,tGlow,tFar; uniform vec4 uGl;
${NL}
void main(){vec2 p=(vUv-.5)*uRes/uUn;vec4 b=texture(tBeam,vUv);vec2 g=texture(tGlow,vUv).rg,w=texture(tFar,vUv).rg;
  const vec3 LH=vec3(1.,.60,.34),RH=vec3(.30,.80,1.),LS=vec3(1.,.38,.20),RS=vec3(.10,.60,.72);
  vec3 c=(LH*b.r+RH*b.g)*1.25+(LS*b.b+RS*b.a)*1.;c+=(LS*g.r+RS*g.g)*.9;
  // the glass: a graticule you hardly see, and dust that only shows where there's light to catch it
  float lit=w.r+w.g;vec2 q=p*4.;vec2 f=abs(fract(q+.5)-.5)/fwidth(q);float gr=max(1.-smoothstep(.0,1.1,f.x),1.-smoothstep(0.,1.1,f.y));vec2 t2=p*20.;vec2 f2=abs(fract(t2+.5)-.5)/fwidth(t2);float tk=max((1.-smoothstep(0.,1.1,f2.x))*step(abs(p.y),.022),(1.-smoothstep(0.,1.1,f2.y))*step(abs(p.x),.022));gr=max(gr*.6,tk);
  vec2 dq=p*38.;vec2 id=floor(dq);float r=h21(id+7.);float mote=0.;if(r>.965){vec2 c0=vec2(h21(id+1.),h21(id+2.))*.7+.15;mote=smoothstep(.10+.16*h21(id+3.),0.,length(fract(dq)-c0));}
  c+=vec3(.55,.85,.9)*(gr*(.010+lit*.05)+mote*(.004+lit*.35));
  float R=length(p*vec2(.62,.8));vec3 bg=mix(vec3(.026,.036,.042),vec3(.008,.010,.013),smoothstep(.0,1.5,R));
  c=1.-exp(-c*uGl.x);c=bg*(1.-c)+c;c+=(h21(gl_FragCoord.xy+fract(uTime)*61.)-.5)*(.016+.03*c)*1.;
  o=vec4(clamp(c,0.,1.),1.);}`; }

export const print = [0x05080a, 0x17323a, 0x4f8d92, 0xe9b48c, 0xfdf3e4];
export const band = { bpm: 132, wet: 0, tune() { } };
export const says = [["Sound on, if you can. It's all sound."], ["It kept your drawing."]];
export const info = { lights: 1, draw: tube, hand: { id: 'scope', u: GU } };
export const surf = {};
export function geo() { return {}; }

export function make(C, R) {
  const gl = C.I.r, I = C.I, low = C.Q.low, half = gl.extensions.has('EXT_color_buffer_float') || gl.extensions.has('EXT_color_buffer_half_float'), HF = half ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const beam = R.beam = new Beam({ rng: () => C.rng(), calm: C.calm });
  // ---- the glass
  const RT = () => { const t = new THREE.WebGLRenderTarget(4, 4, { type: HF, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); t.texture.generateMipmaps = false; R.bin.push(t); return t; };
  const main = RT(), LV = low ? 5 : 6, down = Array.from({ length: LV }, RT), CAP = 66000, buf = new Float32Array((CAP + 4) * 2), ib = new THREE.InstancedInterleavedBuffer(buf, 2); ib.setUsage(THREE.DynamicDrawUsage);
  const g = new THREE.InstancedBufferGeometry(), pos = [], ix = []; for (const z of [0, .5]) { const o = pos.length / 3; pos.push(0, -1, z, 0, 1, z, 1, -1, z, 1, 1, z); ix.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); ['p0', 'p1', 'p2', 'p3'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(ib, 2, i * 2)));
  const add = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor };
  const bu = { uHalf: { value: new THREE.Vector2() }, uUnit: { value: 1 }, uSig: { value: 1 }, uRate: { value: 48000 }, uAll: { value: 0 }, uInk: { value: 1 } }, bm = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'precision highp float;\n#define TF ' + TF.toFixed(4) + '\n#define TS ' + TS.toFixed(4) + '\n' + BEAM_V, fragmentShader: BEAM_F, uniforms: bu, side: THREE.DoubleSide, ...add });
  const line_ = new THREE.Mesh(g, bm); line_.frustumCulled = false; const scene = new THREE.Scene(); scene.add(line_); const cam2 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const fu = { uK: { value: new THREE.Vector4() } }, fade = I.pass(FADE_F, fu); Object.assign(fade, { transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.SrcAlphaFactor });
  const du = { tA: { value: null }, uE: { value: new THREE.Vector2() }, uM: { value: new THREE.Vector4() } }, dm = I.pass(DOWN_F, du), um = I.pass(UP_F, du); Object.assign(um, add); R.bin.push(g, bm, fade, dm, um);
  // what the beam's done lately. ring: the last second and a bit of it
  const RL = 65536, ring = new Float32Array(RL * 2); let head = 0, fresh = 0, stale = true;
  const put = n => { const { L, R } = beam; for (let i = 0; i < n; i++) { const j = (head + i) % RL * 2; ring[j] = L[i]; ring[j + 1] = R[i]; } head = (head + n) % RL; fresh += n; };
  const full = () => { gl.autoClear = false; };
  function shine() { const w = C.u.uRes.value.x, h = C.u.uRes.value.y, was = gl.getRenderTarget(), ac = gl.autoClear; if (main.width !== w || main.height !== h) { main.setSize(w, h); down.forEach((t, i) => t.setSize(Math.max(2, w >> i + 1), Math.max(2, h >> i + 1))); stale = true; }
    const mn = Math.min(w, h), unit = mn / 2 * .9, sr = beam.sr; GU.uUn.value = unit; let n = fresh; if (n > sr * .2 || stale) { n = Math.min(CAP - 4, RL - 8, Math.floor(sr * 1.3), beam.n - 4); gl.setRenderTarget(main); gl.setClearColor(0, 0); gl.clear(); stale = false; } else if (n > 0) { const d = n / sr, a = Math.exp(-d / TF), b = Math.exp(-d / TS); fu.uK.value.set(a, a, b, b); gl.autoClear = false; I.fs(fade, main); }
    fresh = 0; gl.autoClear = false; if (n > 0) { for (let i = 0; i < n + 3; i++) { const j = ((head - n - 2 + i + (i > n + 1 ? -1 : 0)) % RL + RL) % RL * 2; buf[i * 2] = ring[j]; buf[i * 2 + 1] = ring[j + 1]; } ib.clearUpdateRanges(); ib.addUpdateRange(0, (n + 3) * 2); ib.needsUpdate = true; g.instanceCount = n; bu.uHalf.value.set(w / 2, h / 2); bu.uUnit.value = unit; bu.uRate.value = sr; bu.uAll.value = n; const sg = Math.max(.72, mn * .00125); bu.uSig.value = sg; bu.uInk.value = unit * unit / (sg * sr) * .020; gl.setRenderTarget(main); gl.render(scene, cam2); }
    // the glow: smaller and smaller copies, then back up through them
    let src = main; du.uM.value.set(1, .8, 0, 0); for (const t of down) { du.tA.value = src.texture; du.uE.value.set(1 / src.width, 1 / src.height); gl.autoClear = false; I.fs(dm, t); src = t; du.uM.value.set(0, 0, 0, 0); }
    for (let i = LV - 2; i >= 0; i--) { du.tA.value = down[i + 1].texture; du.uE.value.set(.5 / down[i + 1].width, .5 / down[i + 1].height); du.uM.value.set(1, 0, 0, 0); I.fs(um, down[i]); }
    du.tA.value = null; GU.tBeam.value = main.texture; GU.tGlow.value = down[0].texture; GU.tFar.value = down[LV - 3].texture; gl.autoClear = ac; gl.setRenderTarget(was); }
  const stub = R.add(new THREE.PlaneGeometry(.001, .001), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'void main(){gl_Position=vec4(2.,2.,2.,1.);}', fragmentShader: 'layout(location=0) out vec4 a;layout(location=1) out vec4 b;layout(location=2) out vec4 c;void main(){a=b=c=vec4(0.);discard;}' })); stub.onBeforeRender = shine;

  // ---- the speakers get exactly those numbers and nothing else
  let ac = null, gate = null, mute = null, wrote = 0, look = .07, lastT = -1, stuck = 0, shutS = null; const S = () => C.sound;
  const wire = c => { ac = c; gate = c.createGain(); mute = c.createGain(); mute.gain.value = S().on ? 1 : 0; gate.connect(mute).connect(c.destination); wrote = 0; lastT = -1; stuck = 0; try { S().wg.disconnect(); shutS = S().wg; } catch { } if (c.sampleRate !== beam.sr) beam.sr = c.sampleRate; };
  const unwire = () => { if (shutS) { try { shutS.connect(S().master); } catch { } shutS = null; } if (mute) { try { const t = ac.currentTime; mute.gain.cancelScheduledValues(t); mute.gain.setTargetAtTime(0, t, .05); const a = gate, b = mute; setTimeout(() => { a.disconnect(); b.disconnect(); }, 600); } catch { } } ac = gate = mute = null; }; R.bin.push(unwire);
  function pump(dt) { const s = S(); if (s.c && s.c !== ac) wire(s.c); let n; if (ac) { const t = ac.currentTime; if (t > lastT) stuck = 0; else stuck++; lastT = t; if (stuck < 4) { const at = Math.round(t * ac.sampleRate); if (wrote < at + 64) { if (wrote) look = Math.min(.25, look * 1.4); wrote = at + Math.round(.02 * ac.sampleRate); } n = Math.round((t + look) * ac.sampleRate) - wrote; n = clamp(n, 0, 15000); if (!n) return; beam.render(n); put(n); const b = ac.createBuffer(2, n, ac.sampleRate), l = b.getChannelData(0), r = b.getChannelData(1); for (let i = 0; i < n; i++) { l[i] = beam.L[i] * LOUD; r[i] = beam.R[i] * LOUD; } const q = ac.createBufferSource(); q.buffer = b; q.connect(gate); q.start(wrote / ac.sampleRate); wrote += n; const g = gate.gain; g.cancelScheduledValues(t); g.setValueAtTime(1, (wrote - 200) / ac.sampleRate); g.linearRampToValueAtTime(0, wrote / ac.sampleRate); const on = s.on && !leaving ? 1 : 0; if (mute.on !== on) { mute.on = on; mute.gain.setTargetAtTime(on, t, .06); } return; } }
    n = Math.round(dt * beam.sr); beam.render(n); put(n); }

  let leaving = false;
  return { own: true, show: 125,
    enter(first) { leaving = false; beam.reset(); head = fresh = 0; ring.fill(0); stale = true; C.u.uEdgeFade.value = 0; },
    step(dt, hero, t, s) { beam.wide = C.cam.aspect; const a = C.cam.aspect, ux = Math.max(1, a) / .9, uy = Math.max(1, 1 / a) / .9; beam.px = s.px * ux; beam.py = s.py * uy; beam.pon = s.auto < .5; pump(dt); if (beam.done && !leaving) { leaving = true; C.go(null, { x: .5, y: .5 }); } },
    view(cam) { cam.position.set(0, 0, 5); cam.up.set(0, 1, 0); cam.fov = 50; cam.lookAt(0, 0, 0); } };
}
