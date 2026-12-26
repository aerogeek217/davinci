// The Back of Your Head. There's one height above a black hole where light goes round in a circle,
// so if you look straight ahead you can see yourself from behind. Somebody's put a ballroom there.
// There's only ever one dancer. All the others are her, and how long ago depends on how many times the light's been round.
import * as THREE from '../lib/three.module.js';
import { V } from '../build.js';

const PI = Math.PI, TAU = PI * 2, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, hash = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(a[0], a[1], a[2]), norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, lerp = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
// a frame is three directions: across, up, and back (she faces the way of minus the third)
const turnY = (F, a) => { const c = Math.cos(a), s = Math.sin(a); return [add(mul(F[0], c), F[2], -s), F[1], add(mul(F[2], c), F[0], s)]; };
const turnX = (F, a) => { const c = Math.cos(a), s = Math.sin(a); return [F[0], add(mul(F[1], c), F[2], s), add(mul(F[2], c), F[1], -s)]; };
const turnZ = (F, a) => { const c = Math.cos(a), s = Math.sin(a); return [add(mul(F[0], c), F[1], s), add(mul(F[1], c), F[0], -s), F[2]]; };
const ID = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], out = (F, o, x, y, z) => [o[0] + F[0][0] * x + F[1][0] * y + F[2][0] * z, o[1] + F[0][1] * x + F[1][1] * y + F[2][1] * z, o[2] + F[0][2] * x + F[1][2] * y + F[2][2] * z];

export const info = { lights: 1, draw: penHand, hand: { id: 'ball', u: { uShow: { value: null }, uLid: { value: 0 } } } }; // the engine keeps hold of these two between visits, so change what's in them and never swap them
export const print = [0x0c0a0c, 0x7a1830, 0xc39a45, 0xe9dcc0, 0xfcfaf4];
// The band plays oom pah pah. The tune's whatever your hand's doing, and then everybody down the line has a go at it, a beat later each
const hum = { y: 0, v: 0, act: 'alone', log: [], k: 0, t: 0, s: .4167 };
const CH = [[38, 62, 65, 69], [38, 62, 65, 69], [43, 62, 67, 70], [43, 62, 67, 70], [45, 61, 64, 67], [45, 61, 64, 67], [38, 62, 65, 69], [41, 60, 65, 69], [46, 62, 65, 70], [46, 62, 65, 70], [41, 60, 65, 69], [41, 60, 65, 69], [43, 62, 67, 70], [40, 61, 67, 70], [45, 61, 64, 69], [45, 61, 64, 67]], STEPS = [0, 2, 4, 5, 7, 9, 10];
export const band = { bpm: 72, level: 2.0, wet: .75, cut: 7000, beats: 6, cast: { pluck: 'pizz', organ: 'strings', hand: 'vibes' }, players: ['vibes', 'strings', 'contra'], tune(S, t, e, bar, s) {
  const c = CH[bar % 16], k = bar * 6 + e, off = hum.act === 'off', two = hum.act === 'waltz', hz = m => 440 * Math.pow(2, (m - 69) / 12); hum.k = k; hum.t = t; hum.s = s;
  if (!off) { if (e === 0) { S.pluck(c[0], t, .42); S.play('contra', c[0] > 48 ? c[0] - 12 : c[0], t, s * 3, .14, { release: .5 }); } else if (e % 2 === 0) { S.pluck(c[1 + (bar + e / 2) % 2], t, .13); S.pluck(c[3], t + .012, .11); } if (two && e === 0) S.organ(c[1] - 12, t, s * 5.7, .022), S.organ(c[3] - 12, t, s * 5.7, .016); } else if (e === 0 && bar % 2 === 0) S.pluck(c[0], t, .22);
  const near = (y, strong) => { const x = 62 + (y * .5 + .5) * 27; let b = 74, d = 99; for (let m = 60; m < 92; m++) { const ok = strong ? c.slice(1).some(n => (m - n) % 12 === 0) : STEPS.includes((m - 60 + 10) % 12) || c.slice(1).some(n => (m - n) % 12 === 0); if (ok && Math.abs(m - x) < d) { d = Math.abs(m - x); b = m; } } return b; };
  const glass = (m, w, v, l, j) => { const f = hz(m); S.play('vibes', m > 90 ? m - 12 : m, w, l, v * 4.6, { pan: Math.sin(j * 1.9) * .7, bright: 7000 - j * 900, release: .5 }); if (!j) S.tone(f * .5, w, l * .8, v * .25, 'sine', S.band, .02, l * .7); };
  const play = e % 2 === 0 ? hum.v > .12 || e === 0 : hum.v > .75; hum.log.push(play ? [k, hum.y, .055 + .04 * Math.min(1, hum.v)] : [k, 0, 0]); if (hum.log.length > 14) hum.log.shift();
  let last = 0; for (let j = 0; j < 6; j++) { const n = hum.log.find(a => a[0] === k - 2 * j); if (!n || !n[2]) continue; const m = near(n[1], e % 2 === 0); if (m === last) continue; last = m; glass(m, t + j * .004, n[2] * Math.pow(.56, j), 1.5 - .12 * j, j); } } };
export const says = [["Go on. Nobody's looking."], ["Same chair as last time."]];
export const surf = { 420: `alb=1.;` };

// ---------------------------------------------------------------- shapes, all of them smooth
// Everything soft is a grid of points with a smooth skin over it. The points live in a picture, one row for each dancer.
const W = 2048, NC = 24;
class Sheet { // one figure's worth of patches
  constructor() { this.n = 0; this.patches = {}; this.G = []; this.B = []; this.M = []; this.O = []; this.N = []; this.T = []; this.ix = []; this.fine = []; }
  room(k) { const b = this.n; this.n += k; return b; }
  // a skin over nu by nv points. shut: it joins up round the back. du, dv: how finely it's drawn
  patch(name, nu, nv, shut, mat, du, dv, seed = 0, ix = this.ix) {
    const mu = shut ? nu : nu + 2, base = this.room(mu * (nv + 2)), P = this.patches[name] = { base, nu, nv, mu, shut }, cu = shut ? nu : nu - 1, cv = nv - 1, NU = cu * du, NV = cv * dv, b = this.G.length / 4;
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const ci = Math.min(cu - 1, Math.floor(i / du)), cj = Math.min(cv - 1, Math.floor(j / dv)); this.G.push(ci, cj, i / du - ci, j / dv - cj); this.B.push(base, mu, nv, shut ? 1 : 0); this.M.push(mat, seed, 0, 0); this.O.push(0, 0, 0); this.N.push(0, 1, 0); this.T.push(i / NU, j / NV); }
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = b + j * (NU + 1) + i, c = a + NU + 1; ix.push(a, c, a + 1, a + 1, c, c + 1); }
    return P;
  }
  // something stiff, that goes where a bone goes
  bone(name) { return this.patches[name] = { base: this.room(4), bone: 1 }; }
  solid(bone, mat, pos, nor, uv, ix, seed = 0) { const b = this.G.length / 4, base = this.patches[bone].base; for (let i = 0; i < pos.length / 3; i++) { this.G.push(0, 0, 0, 0); this.B.push(base, 0, 0, 0); this.M.push(mat, seed, 0, 0); this.O.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); this.N.push(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]); this.T.push(uv[i * 2], uv[i * 2 + 1]); } for (const i of ix) this.ix.push(b + i); }
  // a stiff shape from a function of two numbers
  form(bone, mat, f, nu, nv, seed = 0) { const p = [], n = [], t = [], ix = [], e = 1e-3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, a = f(u, v), b = sub(f(u + e, v), f(u - e, v)), c = sub(f(u, Math.min(1, v + e)), f(u, Math.max(0, v - e))); let q = cross(b, c); if (len(q) < 1e-12) q = cross(sub(f(u + e, clamp(v, .02, .98)), f(u - e, clamp(v, .02, .98))), sub(f(u, clamp(v, .02, .98) + e), f(u, clamp(v, .02, .98) - e))); q = norm(q); p.push(...a); n.push(...q); t.push(u, v); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, c = a + nu + 1; ix.push(a, c, a + 1, a + 1, c, c + 1); } this.solid(bone, mat, p, n, t, ix, seed); }
  done() { return { G: new Float32Array(this.G), B: new Float32Array(this.B), M: new Float32Array(this.M), O: new Float32Array(this.O), N: new Float32Array(this.N), T: new Float32Array(this.T), ix: new Uint32Array(this.ix), fine: new Uint32Array(this.fine), patches: this.patches, n: this.n }; }
}
function meshOf(S, rows, ix = S.ix, sides = [0, 1, -1]) { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(S.O, 3)); g.setAttribute('normal', new THREE.BufferAttribute(S.N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(S.T, 2)); g.setAttribute('aG', new THREE.BufferAttribute(S.G, 4)); g.setAttribute('aB', new THREE.BufferAttribute(S.B, 4)); g.setAttribute('aM', new THREE.BufferAttribute(S.M, 4)); { const a = []; for (const r of rows) for (const k of sides) a.push(r, k); g.setAttribute('aI', new THREE.InstancedBufferAttribute(new Float32Array(a), 2)); } g.setIndex(new THREE.BufferAttribute(ix, 1)); g.instanceCount = rows.length * sides.length; return g; }
// puts a grid into its place in a row, with a spare point past every open edge so the skin runs right to the end
function lay(P, get, row) { const { base, nu, nv, mu, shut } = P, o = shut ? 0 : 1, at = (i, j) => (base + (j + 1) * mu + i + o) * 4; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const p = get(i, j), k = at(i, j); row[k] = p[0]; row[k + 1] = p[1]; row[k + 2] = p[2]; }
  const ext = (k, a, b) => { for (let c = 0; c < 3; c++) row[k + c] = 2 * row[a + c] - row[b + c]; };
  if (!shut) for (let j = 0; j < nv; j++) { ext(at(-1, j), at(0, j), at(1, j)); ext(at(nu, j), at(nu - 1, j), at(nu - 2, j)); }
  for (let i = -o; i < nu + o; i++) { ext(at(i, -1), at(i, 0), at(i, 1)); ext(at(i, nv), at(i, nv - 1), at(i, nv - 2)); } }
function layBone(P, F, o, row, s = 1) { const k = P.base * 4; for (let c = 0; c < 3; c++) { row[k + c] = o[c]; for (let i = 0; i < 3; i++) row[k + 4 * (i + 1) + c] = F[i][c] * s; } }

// ---------------------------------------------------------------- cloth
const H_ = 1 / 480;
class Cloth {
  constructor(n) { this.n = n; this.p = new Float32Array(n * 3); this.q = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.w = new Float32Array(n).fill(1); this.nn = new Float32Array(n * 3); this.c = []; this.g = []; this.loose = 0; }
  tie(a, b, d, k, give = 0) { this.c.push(a, b, d, k); this.g.push(give); }
  ready() { const c = this.c, m = c.length / 4; this.ca = new Uint16Array(m); this.cb = new Uint16Array(m); this.cd = new Float32Array(m); this.ck = new Float32Array(m); for (let i = 0; i < m; i++) { this.ca[i] = c[i * 4]; this.cb[i] = c[i * 4 + 1]; this.cd[i] = c[i * 4 + 2]; this.ck[i] = c[i * 4 + 3]; } this.cg = new Float32Array(this.g); this.c = this.g = null; }
  // which way each bit faces, worked out from its neighbours
  face(nu, nv, shut) { const { p, nn } = this; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = (j * nu + (shut ? (i + 1) % nu : Math.min(nu - 1, i + 1))) * 3, b = (j * nu + (shut ? (i + nu - 1) % nu : Math.max(0, i - 1))) * 3, c = (Math.min(nv - 1, j + 1) * nu + i) * 3, d = (Math.max(0, j - 1) * nu + i) * 3, o = (j * nu + i) * 3, x1 = p[a] - p[b], y1 = p[a + 1] - p[b + 1], z1 = p[a + 2] - p[b + 2], x2 = p[c] - p[d], y2 = p[c + 1] - p[d + 1], z2 = p[c + 2] - p[d + 2]; const x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2, l = Math.sqrt(x * x + y * y + z * z) || 1; nn[o] = x / l; nn[o + 1] = y / l; nn[o + 2] = z / l; } }
  sub(h, g, kn, kt, wind, hit) { const { n, p, q, v, w, nn, ca, cb, cd, ck, cg, loose } = this, slack = (1 - loose) * (1 - loose);
    for (let i = 0; i < n; i++) { const o = i * 3; if (!w[i]) continue; const vx = v[o] - wind[0], vy = v[o + 1] - wind[1], vz = v[o + 2] - wind[2], d = (vx * nn[o] + vy * nn[o + 1] + vz * nn[o + 2]) * kn * h, t = kt * h; v[o] -= d * nn[o] + vx * t; v[o + 1] -= d * nn[o + 1] + vy * t + g * h; v[o + 2] -= d * nn[o + 2] + vz * t; }
    for (let o = 0; o < n * 3; o++) { q[o] = p[o]; p[o] += v[o] * h; }
    for (let i = 0; i < ca.length; i++) { const a = ca[i], b = cb[i], wa = w[a], wb = w[b], s = wa + wb; if (!s) continue; const A = a * 3, B = b * 3, x = p[B] - p[A], y = p[B + 1] - p[A + 1], z = p[B + 2] - p[A + 2], l = Math.sqrt(x * x + y * y + z * z) || 1e-6, k = ck[i]; let e = (l - cd[i] * (1 + loose * cg[i])) / l; if (k < 0) { if (e < 0) continue; e *= -k; } else e *= e < 0 ? k * slack : k; e /= s; const ea = e * wa, eb = e * wb; p[A] += x * ea; p[A + 1] += y * ea; p[A + 2] += z * ea; p[B] -= x * eb; p[B + 1] -= y * eb; p[B + 2] -= z * eb; }
    hit(this, h);
    const r = 1 / h; for (let i = 0; i < n; i++) { const o = i * 3; if (w[i]) { v[o] = (p[o] - q[o]) * r; v[o + 1] = (p[o + 1] - q[o + 1]) * r; v[o + 2] = (p[o + 2] - q[o + 2]) * r; const s = v[o] * v[o] + v[o + 1] * v[o + 1] + v[o + 2] * v[o + 2]; if (s > 400) { const f = 20 / Math.sqrt(s); v[o] *= f; v[o + 1] *= f; v[o + 2] *= f; } } } }
}

// ---------------------------------------------------------------- her
// how she's holding herself. Every number here is worked towards at its own speed, so a movement starts in the hips and gets to the fingers last
const KEYS = ['x', 'z', 'yaw', 'drop', 'hip', 'hipz', 'bend', 'arch', 'twist', 'hy', 'hp', 'hr', 'rx', 'ry', 'rz', 'lx', 'ly', 'lz', 'sr', 'sl'];
const SPEED = { x: 3.2, z: 3.2, yaw: 5, drop: 5, hip: 4.4, hipz: 4.4, bend: 5, arch: 5, twist: 6, hy: 5.5, hp: 5, hr: 4.5, rx: 8, ry: 8, rz: 8, lx: 7, ly: 7, lz: 7, sr: 6, sl: 6 };
const REST = () => ({ spin: 0, spot: 0, x: 0, z: 0, yaw: .25, drop: 0, hip: 0, hipz: 0, bend: 0, arch: .05, twist: .1, hy: .5, hp: .05, hr: 0, rx: .4, ry: -.35, rz: -.1, lx: -.4, ly: -.4, lz: -.1, sr: 0, sl: 0 });
const ARM = .66, UP = .30, FORE = .275;

// from the numbers to the bones
function bones(q, to) {
  const ya = q.yaw + q.spin, hips = [q.x + q.hip * Math.cos(ya) + q.hipz * Math.sin(ya), 1.03 - q.drop, q.z - q.hip * Math.sin(ya) + q.hipz * Math.cos(ya)], F0 = turnY(ID, q.yaw + q.spin), S = [], seg = [.16, .17, .125, .085], part = [0, .30, .72, 1, 1.08];
  let c = hips; const frame = k => turnZ(turnX(turnY(F0, q.twist * part[k]), q.arch * part[k]), -q.bend * part[k]);
  // the hips tip the other way, so she's always standing on something
  S.push({ o: c, F: turnZ(turnX(F0, -q.arch * .22), q.bend * .35 + q.hip * .8) });
  for (let k = 1; k < 5; k++) { const F = frame(k); c = add(c, lerp(S[k - 1].F[1], F[1], .5), seg[k - 1]); S.push({ o: c, F }); }
  const chest = S[3], neck = S[4], nf = turnX(neck.F, .16 - q.arch * .12), top = add(add(neck.o, nf[1], .115), nf[2], -.012);
  const face = turnZ(turnX(turnY(turnZ(turnX(turnY(F0, q.twist * .6), q.arch * .45), -q.bend * .4), q.hy * -1 + q.spot), q.hp), -q.hr);
  const arm = (sg, hx, hy, hz, lift) => {
    const sh = out(chest.F, chest.o, sg * (.158 - .03 * lift), .035 + .055 * lift, .012), up = clamp(hy / .5, -1, 1), g_ = to && to[sg > 0 ? 'R' : 'L'], t_ = out(chest.F, chest.o, sg * .1 + hx, .035 + hy, hz), tgt = g_ && g_.k > .001 ? lerp(t_, g_.p, g_.k) : t_; let d = sub(tgt, sh), l = len(d); const L = Math.min(l, (UP + FORE) * .972), a = mul(d, 1 / (l || 1)), w = add(sh, a, L), x = (UP * UP - FORE * FORE + L * L) / (2 * L), h = Math.sqrt(Math.max(0, UP * UP - x * x));
    // elbows go out and a little back, and never point at the floor if she can help it
    let po = add(add(mul(chest.F[0], sg * (.55 + .5 * Math.abs(up))), chest.F[2], .75 - .35 * Math.max(0, up)), chest.F[1], up < 0 ? .10 : -.35 * (1 - up)); po = norm(add(po, a, -dot(po, a))); const e = add(add(sh, a, x), po, h);
    return { sh, e, w, po, a: norm(sub(e, sh)), fore: norm(sub(w, e)), in: out(chest.F, chest.o, sg * .066, .012 + .03 * lift, .004) }; };
  const R = arm(1, q.rx, q.ry, q.rz, ss(-.1, .6, q.ry) + q.sr), L = arm(-1, q.lx, q.ly, q.lz, ss(-.1, .6, q.ly) + q.sl);
  return { hips, S, neck, nf, top, face, R, L, F0 };
}
const TORSO = [ // how far up from the hips, half across, front, back, and how far forward it sits
  [-.10, .150, .105, .125, .012], [-.04, .158, .108, .130, .010], [.02, .150, .104, .118, .004], [.08, .128, .094, .094, 0], [.14, .106, .083, .076, 0], [.18, .101, .080, .072, 0], [.23, .108, .088, .076, 0], [.29, .123, .104, .083, 0], [.345, .134, .121, .087, 0], [.395, .141, .118, .088, 0], [.44, .147, .096, .084, 0], [.478, .142, .073, .070, 0], [.508, .104, .054, .058, .006], [.530, .064, .043, .048, .010], [.556, .044, .037, .042, .010], [.60, .038, .035, .038, .004], [.645, .037, .036, .038, 0], [.69, .040, .040, .040, 0]];
const NT = 14;
function torsoAt(b, y) { // where the spine is, that far up, and which way it faces
  const L = [0, .16, .33, .455, .54, .655], P = [...b.S, { o: b.top, F: b.nf }]; if (y <= 0) return { o: add(b.S[0].o, b.S[0].F[1], y), F: b.S[0].F }; let k = 0; while (k < 4 && y > L[k + 1]) k++; const t = (y - L[k]) / (L[k + 1] - L[k]), A = P[k], B = P[k + 1], m = mul(sub(B.o, A.o), 1), l = len(m), h = (a, b_, c, d) => { const t2 = t * t, t3 = t2 * t; return [0, 1, 2].map(i => a[i] * (2 * t3 - 3 * t2 + 1) + c[i] * (t3 - 2 * t2 + t) * l + b_[i] * (-2 * t3 + 3 * t2) + d[i] * (t3 - t2) * l); };
  const s = t * t * (3 - 2 * t); return { o: h(A.o, B.o, A.F[1], B.F[1]), F: [norm(lerp(A.F[0], B.F[0], s)), norm(lerp(A.F[1], B.F[1], s)), norm(lerp(A.F[2], B.F[2], s))] }; }
const ARMR = [.046, .043, .038, .033, .030, .031, .029, .024, .0195, .022];
const FING = [ // how far across the hand it starts, how far down, how long, how thick, which way it leans, how bent, how lifted
  [.0195, .074, .090, .0068, .13, .50, -.16], [.0065, .080, .100, .0070, .03, .95, -.02], [-.0065, .077, .092, .0066, -.02, 1.0, .02], [-.0190, .068, .076, .0056, -.12, .45, -.20], [.0170, .020, .066, .0074, .55, .55, .40]];

// ---------------------------------------------------------------- how light goes round a black hole
// Distances are in units of half the hole's radius, so the hole's edge is at 2 and light goes round for ever at 3.
// swing: how far round the hole a ray has gone by the time it's away among the stars, if it leaves from r at angle a from straight up
export function swing(r, a) {
  const b = r * Math.sin(a) / Math.sqrt(1 - 2 / r), f = u => 1 - b * b * u * u * (1 - 2 * u), u0 = 1 / r;
  const leg = top => { let s = 0; const N = 160; for (let i = 0; i < N; i++) { const t = (i + .5) / N, c = Math.pow(t, 6), w = top * (1 - c); s += b / Math.sqrt(Math.max(1e-14, f(w))) * top * 6 * Math.pow(t, 5) / N; } return s; };
  if (a <= PI / 2) return leg(u0); if (b < 5.196152 || r < 3) return Infinity;
  let lo = u0, hi = 1 / 3; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; f(m) > 0 ? lo = m : hi = m; } const ut = lo;
  // down to the nearest point and out again. The square root's awkward at the bottom, so step up to it gently
  const N = 200; let s = 0; for (const [from, k] of [[0, 1], [u0, 1]]) for (let i = 0; i < N; i++) { const t = (i + .5) / N, w = ut - (ut - from) * t * t; s += k * b / Math.sqrt(Math.max(1e-14, f(w))) * 2 * (ut - from) * t / N; } return s; }
// the last angle you can look down at and still see out. At 3 it's dead level, which is why the dark's exactly half of everything
export const brim = r => { const s = 5.196152 * Math.sqrt(1 - 2 / r) / r, a = Math.asin(Math.min(1, s)); return r > 3 ? PI - a : a; };
// the other way round: for how far round (0 to five half turns), how far above the edge of the dark you'd have to look
const NL = 256, NR = 24, FAR = 5 * PI, rowR = j => 3 * Math.pow(15, j / (NR - 1));
function bending(r, o) { const e0 = brim(r), n = 220, X = [], Y = []; for (let i = 0; i < n; i++) { const e = e0 * Math.pow(10, -7 * i / (n - 1) * 1), a = e0 - e; if (a <= 0) { X.push(0); Y.push(e0); continue; } const s = swing(r, a); if (!Number.isFinite(s)) break; X.push(s); Y.push(e); } let k = 0; for (let i = 0; i < NL; i++) { const x = i / (NL - 1) * FAR; while (k < X.length - 2 && X[k + 1] < x) k++; const t = clamp((x - X[k]) / (X[k + 1] - X[k] || 1), 0, 3); o[i] = X[k] >= x && !k ? Y[0] : Math.exp(mix(Math.log(Y[k]), Math.log(Y[k + 1]), t)); } return e0; }

// ---------------------------------------------------------------- what everything is drawn with
const BS = `vec4 bs(float t){float s=1.-t,t2=t*t,t3=t2*t;return vec4(s*s*s,3.*t3-6.*t2+4.,-3.*t3+3.*t2+3.*t+1.,t3)/6.;}
vec4 db(float t){float s=1.-t;return vec4(-s*s,3.*t*t-4.*t,-3.*t*t+2.*t+1.,t*t)*.5;}`;
const PV = `precision highp float;precision highp sampler2D;in vec4 aG,aB,aM;in vec2 aI;uniform sampler2D uPts;uniform mat4 uVP;uniform vec3 uEye;uniform float uPx,uTan,uCurl;uniform vec2 uRes_;uniform vec4 uAt[${NC}];out vec3 vP,vN,vO;out vec2 vT;flat out vec4 vM;flat out vec2 vI;
${BS}
vec3 pt(int k){return texelFetch(uPts,ivec2(k&2047,int(aI.x)*2+(k>>11)),0).xyz;}
void main(){vec3 p,n;int b=int(aB.x);
  if(aB.z>0.){int nu=int(aB.y),ci=int(aG.x),cj=int(aG.y);bool shut=aB.w>.5;vec4 wu=bs(aG.z),wv=bs(aG.w),du=db(aG.z),dv=db(aG.w);p=vec3(0.);vec3 pu=vec3(0.),pv=vec3(0.);
    for(int j=0;j<4;j++){vec3 r=vec3(0.),q=vec3(0.);for(int i=0;i<4;i++){int ii=shut?(ci+i-1+nu)%nu:ci+i;vec3 c=pt(b+(cj+j)*nu+ii);r+=wu[i]*c;q+=du[i]*c;}p+=wv[j]*r;pu+=wv[j]*q;pv+=dv[j]*r;}n=cross(pv,pu);n/=max(length(n),1e-9);vO=vec3(0.);
  }else{vec3 X=pt(b+1),Y=pt(b+2),Z=pt(b+3);p=pt(b)+X*position.x+Y*position.y+Z*position.z;n=normalize(X*normal.x+Y*normal.y+Z*normal.z);vO=position;}
  vec4 a=uAt[int(aI.x)];float sg=a.w<0.?-1.:1.;if(uCurl>1e-6){float R_=1./uCurl,q=length(p.xz),al=q*uCurl,ca=cos(al),sa=sin(al);vec2 di=p.xz/max(q,1e-6);float y=p.y;p.xz=di*(R_+y)*sa;p.y=(R_+y)*ca-R_;float nr=dot(n.xz,di),nr2=nr*ca+n.y*sa;n.y=n.y*ca-nr*sa;n.xz+=di*(nr2-nr);}p.y=1.15+(p.y-1.15)*a.w;n.y*=sg;p+=a.xyz;vP=p;vN=n;vT=uv;vM=aM;vI=aI;gl_Position=uVP*vec4(p,1.);
  if(aI.y!=0.){vec3 e=normalize(p-uEye);vec4 q=uVP*vec4(p+n*.01,1.);vec2 d=(q.xy/q.w-gl_Position.xy/gl_Position.w)*uRes_;d*=aI.y/max(length(d),1e-5);d.y*=mix(.3,1.,abs(a.w));float far=distance(p,uEye);float w=uPx*mix(1.,.55,smoothstep(5.,24.,far))*(1.3+.75*dot(d,vec2(.6,-.8)));if(aM.x>7.5&&aM.x<8.5)w*=smoothstep(.12,.22,uv.y);if(aM.x>3.5&&aM.x<4.5)w*=smoothstep(.05,.12,uv.y);if(aM.x>2.5&&aM.x<3.5)w*=smoothstep(.33,.40,uv.y);float flat_=smoothstep(.55,.92,abs(n.y))*step(3.5,aM.x)*step(aM.x,5.5),gz=mix(1.,max(.03,abs(dot(n,e))),flat_);vec4 g=uVP*vec4(p+e*((aM.y>.5?.045:.007)+2.6*w*far*uTan/uRes_.y/gz),1.);gl_Position.z=g.z/g.w*gl_Position.w;gl_Position.xy+=d*w*2./uRes_*gl_Position.w;}}`;
const INKS = `const vec3 K=vec3(.047,.039,.047),W=vec3(.988,.980,.957),G=vec3(.765,.604,.270),R=vec3(.478,.094,.188);`;
const PF = `precision highp float;layout(location=0) out vec4 o;in vec3 vP,vN,vO;in vec2 vT;flat in vec4 vM;flat in vec2 vI;uniform vec3 uEye;uniform float uPx;uniform float uLook[${NC}],uBlink[${NC}];uniform vec2 uFinger,uGaze[${NC}];uniform float uSwap,uNight,uIn;
${INKS}
float h1(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
vec3 n,v;float far,pen;
// a line w pen-widths wide along wherever x is a whole number and a half
float ln(float x,float w){float g=fwidth(x),d=abs(fract(x)-.5)/max(g,1e-6);w*=.5*pen;float s=smoothstep(3.,7.,1./max(g,1e-6)/pen);return smoothstep(w+.6,w-.6,d)*s;}
float at(float x,float w){float d=abs(x)/max(fwidth(x),1e-6);w*=.5*pen;return smoothstep(w+.6,w-.6,d);}
float cg(float x,float g){return clamp(x/max(g,1e-6)+.5,0.,1.);}
float ag(float x,float w,float g){float d=abs(x)/max(g,1e-6);w*=.5*pen;return smoothstep(w+.6,w-.6,d);}
float cut(float x){return clamp(x/max(fwidth(x),1e-6)+.5,0.,1.);}
// the edge of a round thing, always the same width however round it is
float rim(float w){float f=abs(dot(n,v)),g=fwidth(f);w*=pen;return smoothstep(g*w+.5*g,g*w-.5*g,f)*step(1e-5,g);}
vec3 gold(){float s=dot(n,normalize(vec3(-.5,.7,.5)));return mix(G,mix(G,W,.55),smoothstep(.55,.75,s))*mix(1.,.62,smoothstep(.0,-.5,s));}
void main(){n=normalize(vN);v=normalize(uEye-vP);bool front=gl_FrontFacing;far=length(uEye-vP);pen=uPx*mix(1.,.6,smoothstep(5.,24.,far));int M=int(vM.x+.5);vec3 c=W;float side=dot(n,vec3(.6,-.5,.3));float wt=mix(1.1,2.2,smoothstep(-.2,.9,side));
  vec3 Kc=uSwap>.5?W:K,Wc=uSwap>.5?K:W;if(vI.y!=0.){bool sw=uSwap>.5;bool dark=M==2||M==17||(M==4&&!sw)||(M==16&&sw)||M==6||M==9||(M==5&&((front==(vI.y>0.))!=sw))||(M==8&&vT.y>.335)||(M==3&&!sw&&vT.y<mix(.31,.60,smoothstep(.0,.62,abs(vT.x-.5)*2.))-.02*smoothstep(.7,1.,abs(vT.x-.5)*2.));o=vec4(dark?W:K,1.);return;}
  if(uIn>.5&&vI.x<.5&&(M==14||M==17||M==1)){o=vec4(K,1.);return;}
  if(M==12){ // her face. It's a mask from the cheekbones up, and nobody's asked her to take it off
    c=W;vec2 f=vec2(vO.x,vO.y);float X=abs(f.x),sg=f.x<0.?-1.:1.;if(vO.z<.012){
      float top=.128+.10*X+.9*max(0.,X-.045),bot=.079+.10*X-.55*max(0.,.020-X)*.0+.012*smoothstep(.022,.0,X);float d=min(top-f.y,f.y-bot);float m=cut(d);c=mix(c,K,m);c=mix(c,G,cut(d)*cut(.0030-d));
      vec2 e=vec2(X-.0315,f.y-.1035-.16*(X-.0315));float bl=uBlink[int(vI.x)];if(bl<0.)bl=sg>0.?1.+bl:1.;float w=.0172,hh=.0082*bl*(1.-pow(abs(e.x)/w,2.));float up=hh*1.15-e.y,dn=e.y+hh*.62;float in_=step(abs(e.x),w);float ed=min(up,dn);c=mix(c,W,cut(ed)*in_);vec2 g=uGaze[int(vI.x)]*vec2(.0062*sg,.0035);float ir=length(e-g);c=mix(c,K,cut(.0061-ir)*cut(ed)*in_);c=mix(c,W,cut(.0015-length(e-g-vec2(-.0022*sg,.0022)))*cut(ed)*in_);
      c=mix(c,G,at(e.y-hh*1.15-.0022,1.1)*step(abs(e.x),w*1.12)*m*(1.-cut(ed)*in_));
      // mouth: two strokes and a shadow
      float my=.0475+.0016*cos(f.x*260.)-.10*f.x*f.x/.0166*.12;float mw=.0165;float ul=.0052*(1.-pow(X/mw,1.6))*(1.-.30*smoothstep(.004,.0,X)),ll=.0050*(1.-pow(X/(mw*.82),2.));float in2=min(my+ul-f.y,f.y-my+max(0.,ll));c=mix(c,K,cut(in2)*step(X,mw));c=mix(c,W,at(f.y-my,.8)*step(X,mw*.85));
      c=mix(c,K,at(length(vec2(X-.0065,(f.y-.0685)*1.3))-.0042,1.)*step(f.y,.0690)*step(.0045,X)*.9);
      c=mix(c,K,at(f.y-.0255+3.*f.x*f.x,.8)*step(X,.010)*.8);
    }}
  else if(M==14){ // his. Yours, I mean
    c=W;vec2 f=vO.xy;float X=abs(f.x);if(vO.z<.012){c=mix(c,K,at(f.y-.128-.010*cos((X-.034)*90.),1.5)*step(.016,X)*step(X,.052));float ey=f.y-.102+5.*(X-.032)*(X-.032);c=mix(c,K,at(ey,1.6)*step(abs(X-.032),.015));c=mix(c,K,cut(.0034-length(vec2(f.x-.036,(f.y-.082)*.62))));
      float my=.046,mw=.013;float in2=min(my+.0045*(1.-X/mw)-f.y,f.y-my+.0055*(1.-X*X/mw/mw));c=mix(c,K,cut(in2)*step(X,mw));c=mix(c,K,at(length(vec2(X-.0065,(f.y-.0685)*1.3))-.0042,1.)*step(f.y,.0690)*step(.0045,X)*.9);}}
  else if(M==17){c=K;}
  else if(M==13){c=W;float y=vT.y;c=mix(c,K,ln(vT.x*60.+vM.y*.5,.8)*smoothstep(.25,.6,y+.25*h1(floor(vT.x*60.))));c=mix(c,K,at(y-.93,.9));}
  else if(M==15){c=R;float t=atan(vO.x,vO.z),r=length(vO.xz)/.04;c=mix(c,W,ln(r*3.2+t/6.28318*2.+.3*sin(t*3.),.8)*step(.02,vO.y)*step(r,1.2));}
  else if(M==16){ // white cloth, a lot of it, and hardly any lines
    c=Wc;float x=vT.x,y=vT.y,n_=vM.y<.5?22.:vM.y<1.5?11.:15.,q=x*n_+(vM.y>1.5?.35*sin(y*5.):.25*sin(y*7.+x*6.)),id=floor(q),a=h1(id*7.+vM.y*13.),b=h1(id*3.1+5.),lo_=a*.62,hi=lo_+.22+.40*b;float w=1.15*smoothstep(lo_,lo_+.10,y)*smoothstep(hi,hi-.16,y);if(b>.28)c=mix(c,Kc,ln(q,w)*step(.05,w));
    if(vM.y<.5){float X=min(x,1.-x);for(int i=0;i<3;i++){float d=length(vec2(X*6.28318*.17,(y-.86+.20*float(i))*.80));c=mix(c,Kc,cut(.030-d));}c=mix(c,Kc,at(y-.035,1.2));}
    else if(vM.y>1.5){c=mix(c,Kc,at(y-.955,1.1));}else c=mix(c,Kc,at(y-.96,1.1));}
  else if(M==1){c=W;} // skin
  else if(M==2){c=K;} // black
  else if(M==3){ // her back, and what there is of the dress above the waist
    float a=abs(vT.x-.5)*2.; // 0 down the spine, 1 down the front
    float y=vT.y;float edge=mix(.31,.60,smoothstep(.0,.62,a))-.02*smoothstep(.7,1.,a);float d=y-edge;
    c=W;float dn=smoothstep(.035,.0,0.);
    // a line down the spine, and one for each shoulder blade
    float sp=at(vT.x-.5,1.1)*smoothstep(.34,.40,y)*smoothstep(.64,.52,y);c=mix(c,K,sp);float on=cut(-d);c=mix(c,Kc,on);c=mix(c,G,at(d+.006,2.2));}
  else if(M==4){ // the skirt
    float x=vT.x,y=vT.y,back=smoothstep(.10,.40,cos(x*6.28318));c=Kc;float q=x*60.+.5,id=floor(q);
    // every other line runs down through eyes, and the eyes are shut
    float Q=x*30.+.5,I_=floor(Q),od=mod(I_,2.),end=mix(1.,.955,back);c=mix(c,Wc,ln(q,1.)*smoothstep(.08,.20,y+.1*h1(id))*step(y,end)*mix(1.,step(.5,mod(id,2.))+step(y,.42),back));
    float tier=clamp(floor((y-.525-.0675*od)/.135),0.,2.),ye=.5925+.0675*od+.135*tier,op=uLook[int(vI.x)];if(back>.5&&y>.50&&y<.965){float X=(fract(Q)-.5)*2.*.60,Y=(y-ye)/.044;vec2 e=vec2(X,Y);float o_=clamp(op*3.-tier*.55-.7*h1(I_*3.+1.),0.,1.);o_=o_*o_*(3.-2.*o_);
      if(abs(X)<=.62&&abs(Y)<1.5){X*=1.75;float gx=fwidth(x)*63.,gy=fwidth(y)/.044,g=max(gx,gy),A=max(0.,1.-X*X),low=.72*A,top=mix(low,-.80*A,o_),d=min(low-Y,Y-top);c=mix(c,Kc,cg(d+.22,g)*step(.02,A));
        float la=X*4.,li=floor(la)+.5,lx=li/4.,lw=abs(la-li-(Y-low)*.45*lx*3.)/max(gx*4.+gy*.6*abs(lx),1e-5);float lash=smoothstep(.5*pen+.6,.5*pen-.6,lw)*step(low-.02,Y)*step(Y,low+.50-.22*abs(lx))*step(abs(lx),.80)*smoothstep(3.,6.,.25/max(gx,1e-5)/pen);
        c=mix(c,Wc,lash*(1.-o_*.6));c=mix(c,G,cg(min(low-Y,Y-low+.34*A),g)*step(.02,A)*(1.-smoothstep(.0,.3,o_)));
        vec2 dx=vec2(dFdx(x)*63.,dFdx(y)/.044),dy=vec2(dFdy(x)*63.,dFdy(y)/.044),to=uFinger-gl_FragCoord.xy,gz=dx*to.x+dy*to.y;gz*=.24/max(1.,length(gz));vec2 E=vec2(X,Y)-gz;float r=length(E*vec2(1.55,1.));
        vec3 ey=W;ey=mix(ey,K,cg(.70-r,g));ey=mix(ey,G,cg(.60-r,g));ey=mix(ey,K,cg(.32-r,g));ey=mix(ey,W,cg(.11-length((E-vec2(-.10,-.20))*vec2(1.55,1.)),g));c=mix(c,ey,cg(d,g)*step(.02,o_));
        float on=step(abs(X),.99),gl=gy+gx*1.44*abs(X);c=mix(c,G,ag(Y-low,1.9,gl)*on);c=mix(c,Wc,ag(Y-top,1.7,gl)*on*step(.02,o_));}}
    c=mix(c,Wc,at(y-.985,2.));}
  else if(M==5){bool a=front;c=a?Kc:Wc;vec3 k=a?Wc:Kc;float y=vT.y;float x=vT.x;c=mix(c,k,ln(x*13.,.8)*smoothstep(.0,.2,y)*step(.5,1.));float b_=min(min(x,1.-x)*.46,(1.-y)*1.3);c=mix(c,G,cut(.022-b_));c=mix(c,k,at(b_-.034,1.));}
  else if(M==6){ // hair
    c=K;if(vM.y<.5){vec3 q=vO-vec3(0.,.122,.020),ax=normalize(vec3(0.,.62,.78)),ey=cross(ax,vec3(1.,0.,0.));float po=acos(clamp(dot(normalize(q),ax),-1.,1.)),a=atan(q.x,dot(q,ey))/6.28318+.035*sin(po*2.);float g=min(fwidth(a),fwidth(fract(a)))*46.,x=a*46.,d=abs(fract(x)-.5)/max(g,1e-6),id=h1(floor(x)+3.);
      float w=.45*pen*smoothstep(3.,6.,1./max(g,1e-6)/pen);c=mix(c,W,smoothstep(w+.6,w-.6,d)*step(.02,w)*smoothstep(.50,.62,po)*smoothstep(1.25+1.3*id,1.1+1.2*id,po));
      c=mix(c,G,cut(.0046-abs(vO.y-.106+.10*max(0.,vO.z)-.02*smoothstep(.03,.09,vO.z))));}}
  else if(M==9){c=K;float x=vT.x*5.+vT.y*4.;c=mix(c,W,ln(x,.9)*smoothstep(.02,.08,vT.y)*step(.25,h1(floor(x)+floor(vT.y*7.)*3.)));}
  else if(M==11){float y=vO.y/.20;c=G;c=mix(c,W,cut(.40-length(vec2(vO.x/.034,(y-.34)*1.9))));}
  else if(M==10){ // a feather with an eye in it
    float x=(vT.x-.5)*2.,y=vT.y,X=abs(x);float a=at(x,mix(1.8,.9,y))*step(y,.93);float env=.9*smoothstep(.10,.55,y)*sqrt(max(0.,1.-pow(max(0.,y-.62)/.37,2.)));float ph=y*26.-X*mix(5.,2.6,y)-X*X*2.;float bl=ln(ph,1.)*cut(env*(.8+.2*h1(floor(ph)+.5))-X);a=max(a,bl*step(.12,y));
    c=mix(K,W,uNight);float e=length(vec2(x*.86,(y-.845)*7.6));float e2=length(vec2(x*1.0,(y-.825)*9.5+.10*0.));if(e<.95){a=max(a,cut(.80-e));c=mix(K,W,cut(.80-e));c=mix(c,G,cut(.70-e));c=mix(c,K,cut(.50-e2)*(1.-cut(.16-length(vec2(x*1.2,(y-.80)*9.)))*0.));c=mix(c,W,cut(.17-length(vec2(x+.12,(y-.845)*7.))));c=mix(c,K,bl*step(.80,e));if(e<.80)a=1.;}
    if(a<.01)discard;o=vec4(c,a);return;}
  else if(M==7){c=gold();}
  else if(M==8){c=mix(W,K,cut(vT.y-.335));}
  o=vec4(c,1.);}`;

// ---------------------------------------------------------------- the last thing the page goes through
function penHand(lib) { return `layout(location=0) out vec4 o;in vec2 vUv;uniform sampler2D tPaper,uShow;uniform vec2 uRes;uniform float uPx,uAsp,uTime;uniform vec3 uPal[5];uniform float uLid;
${lib}
void main(){vec3 c=texture(uShow,vUv).rgb;vec4 pp=texture(tPaper,vUv*vec2(uAsp/1.6,1.)*.98+.005);
  if(uLid>0.){vec2 q=vUv*2.-1.;float y=q.y-.12*(1.-uLid),lid=(1.-uLid)*1.35*(1.-.30*q.x*q.x),e=(abs(y)-lid)*uRes.y*.5;c=mix(c,vec3(.047,.039,.047),clamp(e+.5,0.,1.));}
  c*=.975+.05*pp.r;o=vec4(c,1.);}`; }
const BV = `out vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const BF = `precision highp float;layout(location=0) out vec4 o;in vec2 vUv;uniform mat4 uIVP;uniform vec3 uEye,uAxis;uniform float uDark,uPx,uLap,uNight;uniform vec4 uRip[3];${INKS}
void main(){vec4 a=uIVP*vec4(vUv*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-uEye);float h=dot(d,uAxis)-uDark,e=h/max(fwidth(h),1e-7);vec3 c=mix(K,mix(W,K,uNight),clamp(e+.5,0.,1.));
  if(e<-1.&&d.y<-.002)for(int i=0;i<3;i++){vec4 r=uRip[i];if(r.w<=0.)continue;vec2 p=uEye.xz+d.xz*(uEye.y/-d.y);for(int n=0;n<7;n++){float t=r.z-float(n)*uLap;if(t<0.||t>3.4)continue;vec2 q=p-r.xy-vec2(0.,-5.4*float(n));float l=length(q);for(int k=0;k<3;k++){float R0=1.15*t-.22*float(k)-.02*t*t;if(R0<0.)continue;float x=abs(l-R0)/max(fwidth(l),1e-6);float w=1.1*uPx*(1.-t/3.4);c=mix(c,G,smoothstep(w+.6,w-.6,x)*smoothstep(0.,.5,w));}}}
  o=vec4(c,1.);}`;

// stars: each one's seen straight, and again round the back of the hole, and again, squashed nearer and nearer the edge
const SVS = `precision highp float;precision highp sampler2D;in vec4 aS;in float aW;uniform sampler2D uBend;uniform mat4 uVP;uniform vec3 uEye;uniform vec2 uRes_;uniform float uPx,uBrim,uRoll,uRow;uniform mat3 uTip;out vec2 vQ;flat out vec2 vK;
void main(){vec3 d=aS.xyz;float c=cos(uRoll),s=sin(uRoll);d.yz=mat2(c,s,-s,c)*d.yz;float ps=acos(clamp(d.y,-1.,1.)),az=atan(d.x,d.z);if(aW>.5&&aW<1.5){ps=6.283185-ps;az+=3.141593;}else if(aW>1.5)ps+=6.283185;
  float x=ps/${FAR.toFixed(6)}*${NL - 1}.;int i=int(x);int j=int(uRow),j2=min(j+1,${NR - 1});float e=mix(mix(texelFetch(uBend,ivec2(min(i,${NL - 1}),j),0).r,texelFetch(uBend,ivec2(min(i+1,${NL - 1}),j),0).r,fract(x)),mix(texelFetch(uBend,ivec2(min(i,${NL - 1}),j2),0).r,texelFetch(uBend,ivec2(min(i+1,${NL - 1}),j2),0).r,fract(x)),fract(uRow));float a=uBrim-e;
  vec4 p=uVP*vec4(uEye+uTip*vec3(sin(a)*sin(az),cos(a),sin(a)*cos(az))*400.,1.);float m=aS.w,big=step(5.,m);float r=big>.5?4.2:1.35*m;r*=uPx*(aW>.5?.75:1.);vQ=position.xy*2.*(r+1.)/r;vK=vec2(big,r);gl_Position=p;gl_Position.xy+=position.xy*2.*(r+1.)*2./uRes_*p.w;gl_Position.z=p.w*.9999;if(m<=0.||ps>${(FAR - .1).toFixed(3)})gl_Position=vec4(9.,9.,9.,1.);}`;
const SFS = `precision highp float;layout(location=0) out vec4 o;in vec2 vQ;flat in vec2 vK;uniform float uNight;${INKS}
void main(){float r=length(vQ);float a;vec3 c=mix(K,W,uNight);if(vK.x>.5){float t=atan(vQ.y,vQ.x);float q=.36+.64*pow(abs(cos(t*3.)),7.);a=clamp((q-r)*vK.y+.5,0.,1.);c=G;}else a=clamp((1.-r)*vK.y+.5,0.,1.);if(a<.01)discard;o=vec4(c,a);}`;

// ---------------------------------------------------------------- made in the shed
const SU = 36, SV = 14, RU = 8, RV = 20;
// 0 for the one in front of you, 1 for the next couple, 2 for all the ones a long way off
export function geo(art, Q) { const o = {}; for (let l = 0; l < 3; l++) { const S = her(l); o['her' + l] = S.done(); o['you' + l] = you(l, S.n).done(); } return o; }
const by = (l, a, b, c) => [a, b, c][l];
// a face at the front, though mostly you see the other side
function face(S, bone, mat, L) {
  const prof = [[0, .030, .020, .020], [.012, .066, .030, .02], [.035, .074, .045, .04], [.055, .076, .053, .06], [.08, .078, .060, .075], [.105, .079, .065, .085], [.13, .081, .067, .088], [.155, .076, .065, .085], [.18, .060, .054, .070], [.20, .034, .032, .042], [.208, .0, .0, .0]];
  const pr = (y, k) => { let i = 0; while (i < prof.length - 2 && y > prof[i + 1][0]) i++; const a = prof[Math.max(0, i - 1)], b = prof[i], c = prof[i + 1], d = prof[Math.min(prof.length - 1, i + 2)], t = (y - b[0]) / (c[0] - b[0]); return .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); };
  const g = (x, m, s) => { const k = (x - m) / s; return Math.exp(-k * k); };
  S.form(bone, mat, (u, v) => { const y = .208 * v, a = u * TAU, sx = Math.sin(a), cz = Math.cos(a); const f = Math.max(0, pr(y, 1)), w = Math.max(0, pr(y, 2)), b = Math.max(0, pr(y, 3)); let z = cz > 0 ? b * cz : f * cz; const x = w * Math.sign(sx) * Math.pow(Math.abs(sx), .92); if (cz < 0) { const n = -x / .014; z -= .021 * g(y, .073, .013) * Math.exp(-n * n) + .012 * g(y, .092, .016) * Math.exp(-n * n); z -= .006 * (g(y, .055, .006) + g(y, .043, .006)) * Math.exp(-((x / .02) ** 2)); z += .003 * g(y, .049, .003) * Math.exp(-((x / .02) ** 2)); } return [x, y, z]; }, by(L, 48, 22, 12), by(L, 40, 20, 12));
}
function her(L) {
  const S = new Sheet(), lo = L > 0, far = L > 1;
  S.patch('skirt', SU, SV, 1, 4, by(L, 5, 2, 1), by(L, 4, 2, 1), 1);
  for (const s of ['R', 'L']) S.patch('silk' + s, RU, RV, 0, 5, by(L, 4, 2, 1), by(L, 4, 2, 1), 1);
  S.patch('body', NT, TORSO.length, 1, 3, by(L, 4, 2, 1), by(L, 3, 1, 1));
  for (const s of ['R', 'L']) { S.patch('arm' + s, 8, 14, 1, 8, by(L, 3, 2, 1), by(L, 3, 2, 1)); for (let f = 0; f < 5; f++) S.patch('f' + s + f, 6, 5, 1, 2, by(L, 2, 1, 1), by(L, 2, 1, 1)); }
  S.bone('head'); for (let k = 0; k < 3; k++) S.patch('plume' + k, 3, 9, 0, 10, by(L, 4, 3, 2), by(L, 4, 2, 2), k, S.fine);
  face(S, 'head', 12, L);
  // the chair with its back to you, and a candle taller than she is
  S.bone('room');
  const pipe = (mat, path, rad, nu, nv, seed = 0) => S.form('room', mat, (u, v) => { const p = path(v), T = norm(sub(path(Math.min(1, v + .004)), path(Math.max(0, v - .004)))), A = norm(cross(T, Math.abs(T[1]) > .95 ? [1, 0, 0] : [0, 1, 0])), B = cross(T, A), a = u * TAU, r = rad(v); return add(add(p, A, Math.cos(a) * r), B, Math.sin(a) * r); }, nu, nv, seed);
  pipe(7, v => [Math.sin(v * TAU) * .185, .735 + Math.cos(v * TAU) * .225, .24 + .05 * Math.cos(v * TAU)], () => .0125, by(L, 8, 6, 4), by(L, 60, 30, 20));
  if (!far) pipe(7, v => [Math.sin(v * TAU) * .150, .735 + Math.cos(v * TAU) * .188, .24 + .04 * Math.cos(v * TAU)], () => .004, by(L, 6, 4, 3), by(L, 48, 26, 18));
  for (const x of [-1, 1]) { pipe(7, v => [x * mix(.10, .205, Math.pow(v, 1.4)), mix(.555, .006, v), .215 + .07 * v * v], v => mix(.014, .007, v), by(L, 8, 6, 4), by(L, 14, 8, 4)); pipe(7, v => [x * mix(.19, .20, v), mix(.385, .006, v), -.21 - .03 * v], v => mix(.013, .006, v), by(L, 8, 6, 4), by(L, 8, 4, 2)); }
  S.form('room', 7, (u, v) => { const a = u * TAU, k = v * 4, i = Math.min(3, Math.floor(k)), R0 = [0, .225, .245, .235, 0], Y0 = [.410, .407, .390, .367, .367], t = k - i; return [Math.sin(a) * mix(R0[i], R0[i + 1], t), mix(Y0[i], Y0[i + 1], t), .0 + Math.cos(a) * mix(R0[i], R0[i + 1], t) * .95]; }, by(L, 28, 18, 12), by(L, 8, 4, 4));
  S.bone('candle');
  const post = (mat, prof, nu, nv) => S.form('candle', mat, (u, v) => { const k = v * (prof.length - 1), i = Math.min(prof.length - 2, Math.floor(k)), t = k - i, r = mix(prof[i][0], prof[i + 1][0], t), y = mix(prof[i][1], prof[i + 1][1], t), a = u * TAU; return [Math.sin(a) * r, y, Math.cos(a) * r]; }, nu, nv);
  post(7, [[.17, 0], [.165, .018], [.05, .05], [.018, .10], [.012, .30], [.010, .80], [.012, 1.20], [.022, 1.235], [.012, 1.27], [.010, 1.50], [.016, 1.60], [.075, 1.645], [.072, 1.655], [.02, 1.66]], by(L, 14, 8, 5), by(L, 39, 26, 13));
  post(1, [[.0165, 1.655], [.0165, 1.80], [.0160, 1.93], [.0150, 1.935], [0, 1.930]], by(L, 10, 6, 5), by(L, 12, 4, 4));
  S.bone('flame'); S.form('flame', 11, (u, v) => { const a = u * TAU, r = .032 * Math.pow(Math.sin(PI * Math.pow(v, .60)), 1.2); return [Math.sin(a) * r, .20 * v, Math.cos(a) * r]; }, by(L, 12, 8, 6), by(L, 16, 10, 6));
  // hair
  const blob = (mat, c, r, tilt, seed, nu, nv, bump = () => 0) => S.form('head', mat, (u, v) => { const a = u * TAU, p = v * PI, d = [Math.sin(p) * Math.sin(a), -Math.cos(p), Math.sin(p) * Math.cos(a)], k = 1 + bump(a, p, d), x = d[0] * r[0] * k, y = d[1] * r[1] * k, z = d[2] * r[2] * k, C = Math.cos(tilt), Sn = Math.sin(tilt); return [c[0] + x, c[1] + y * C - z * Sn, c[2] + y * Sn + z * C]; }, nu, nv, seed);
  const rope = (mat, path, rad, seed, nu, nv) => S.form('head', mat, (u, v) => { const p = path(v), T = norm(sub(path(Math.min(1, v + .01)), path(Math.max(0, v - .01)))), A = norm(cross(T, Math.abs(T[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), B = cross(T, A), a = u * TAU, r = rad(v); return add(add(p, A, Math.cos(a) * r), B, Math.sin(a) * r); }, nu, nv, seed);
  blob(6, [0, .122, .020], [.080, .088, .097], .75, 0, by(L, 40, 20, 12), by(L, 26, 14, 8), (a, p, d) => .05 * Math.max(0, -d[2]) + .02 * Math.max(0, d[2]) * (1 - Math.abs(d[0])));
  { // a coil, wound up on the back of her head
    const c = [0, .176, .084], ax = norm([0, .62, .78]), ex = [1, 0, 0], ey = cross(ax, ex), wind = v => { const a = v * TAU * 1.9 + 2.2, r = mix(.047, .006, Math.pow(v, .85)); return add(add(add(c, ex, Math.cos(a) * r), ey, Math.sin(a) * r), ax, mix(-.004, .026, v)); };
    rope(9, wind, v => .0245 * Math.pow(Math.min(1, v * 9 + .25), .5) * mix(1, .72, v) * Math.pow(Math.min(1, (1 - v) * 12 + .1), .4), 1, by(L, 16, 8, 5), by(L, 80, 36, 16));
    for (const x of [-1, 1]) { blob(1, [x * .073, .086, .004], [.009, .023, .015], .3, 0, by(L, 12, 8, 5), by(L, 10, 6, 4)); blob(7, [x * .078, .050, .010], [.0065, .011, .0065], 0, 0, by(L, 12, 8, 5), by(L, 10, 6, 4)); }
    // and the bits that never stay up
    if (!far) for (const [x, l, k] of [[-.020, .085, 1], [.026, .060, -1]]) rope(6, v => [x + k * .012 * Math.sin(v * 7.5) * v, .052 - l * v, .060 + .030 * v * (1 - v) - .028 * v], v => .0032 * (1 - v * v) + .0004, 9, 5, 18); }
  return S;
}
// and you. You've come as Pierrot
const BLOUSE = [[-.27, .225, .175, .185, 0], [-.17, .232, .185, .190, 0], [-.06, .226, .180, .180, 0], [.05, .212, .165, .162, 0], [.16, .200, .150, .146, 0], [.26, .200, .145, .140, 0], [.35, .203, .140, .136, 0], [.43, .186, .122, .120, 0], [.49, .140, .092, .094, 0], [.53, .080, .066, .070, .004], [.56, .050, .046, .052, .006]], BU = 16, LU = 10, LV = 11, VU = 12, VV = 12;
function you(L, n) {
  const S = new Sheet(); S.n = n; S.patch('neck', 8, 5, 1, 1, by(L, 3, 2, 1), by(L, 3, 1, 1)); S.patch('blouse', BU, BLOUSE.length, 1, 16, by(L, 4, 2, 1), by(L, 4, 2, 1), 0);
  for (const s of ['R', 'L']) { S.patch('leg' + s, LU, LV, 1, 16, by(L, 4, 2, 1), by(L, 4, 2, 1), 1); S.patch('sleeve' + s, VU, VV, 1, 16, by(L, 4, 2, 1), by(L, 4, 2, 1), 2); S.patch('yarm' + s, 8, 14, 1, 1, by(L, 2, 1, 1), by(L, 2, 1, 1)); for (let f = 0; f < 5; f++) S.patch('y' + s + f, 6, 5, 1, 1, by(L, 2, 1, 1), by(L, 2, 1, 1)); }
  S.bone('yhead'); face(S, 'yhead', 14, L);
  const ball = (bone, mat, c, r, tilt, nu, nv) => S.form(bone, mat, (u, v) => { const a = u * TAU, p = v * PI, x = Math.sin(p) * Math.sin(a) * r[0], y = -Math.cos(p) * r[1], z = Math.sin(p) * Math.cos(a) * r[2], C = Math.cos(tilt), Sn = Math.sin(tilt); return [c[0] + x, c[1] + y * C - z * Sn, c[2] + y * Sn + z * C]; }, nu, nv);
  ball('yhead', 17, [0, .121, .016], [.0835, .094, .098], .62, by(L, 48, 24, 14), by(L, 32, 16, 10)); for (const x of [-1, 1]) ball('yhead', 1, [x * .077, .088, .004], [.009, .023, .015], .3, by(L, 12, 8, 5), by(L, 10, 6, 4));
  S.bone('ruff'); const nf = by(L, 20, 20, 12); for (const [r1, y1, wv, ph] of [[.235, 0, .030, 0], [.205, .034, .026, .5]]) S.form('ruff', 13, (u, v) => { const a = u * TAU, r = mix(.040, r1, v), k = Math.sin(a * nf + ph * TAU + .5 * Math.sin(a * 3)); return [Math.sin(a) * r, y1 + .012 - .030 * v * v + wv * k * Math.pow(v, .8), Math.cos(a) * r]; }, nf * by(L, 8, 5, 4), by(L, 6, 3, 2), ph);
  for (const s of ['R', 'L']) { S.bone('shoe' + s); ball('shoe' + s, 2, [0, .036, -.055], [.046, .040, .135], -.06, by(L, 18, 10, 6), by(L, 14, 8, 5)); }
  S.bone('rose'); // the only thing here that isn't black, white or gold
  S.form('rose', 15, (u, v) => { const a = u * TAU, p = v * PI * .86, k = 1 + .10 * Math.sin(a * 5 + v * 9) * Math.sin(p) + .05 * Math.sin(a * 3 - v * 14); return [Math.sin(p) * Math.sin(a) * .040 * k, .004 + (.5 - .5 * Math.cos(p * 1.05)) * .062, Math.sin(p) * Math.cos(a) * .040 * k]; }, by(L, 30, 14, 8), by(L, 20, 10, 6)); S.form('rose', 2, (u, v) => { const a = u * TAU, r = .0032; return [Math.sin(a) * r + .012 * Math.sin(v * 3), .01 - .16 * v, Math.cos(a) * r]; }, 5, by(L, 10, 6, 3)); return S;
}

export function make(C, R, S_) {
  const { U, I } = C, S = S_.her0, P = { ...S.patches, ...S_.you0.patches }, SN = S_.you0.n, low = C.Q.low, N = low ? 14 : NC;
  const LAG = 60 / band.bpm; let T = 0;
  // ---- the dancers' points, a row (well, two) for each of them
  const pts = new Float32Array(W * 2 * NC * 4), tex = new THREE.DataTexture(pts, W, NC * 2, THREE.RGBAFormat, THREE.FloatType); tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.needsUpdate = true;
  const u = { uPts: { value: tex }, uVP: { value: new THREE.Matrix4() }, uIVP: { value: new THREE.Matrix4() }, uEye: { value: V() }, uAt: { value: Array.from({ length: NC }, () => new THREE.Vector4(0, 0, 0, 1)) }, uPx: U.uPx, uRes_: { value: new THREE.Vector2(4, 4) }, uTan: { value: .65 }, uFinger: { value: new THREE.Vector2() }, uLook: { value: new Float32Array(NC) }, uBlink: { value: new Float32Array(NC).fill(1) }, uGaze: { value: Array.from({ length: NC }, () => new THREE.Vector2()) }, uSwap: { value: 0 }, uNight: { value: 0 }, uIn: { value: 0 }, uCurl: { value: 0 }, uAxis: { value: V(0, 1, 0) }, uDark: { value: 0 }, uLap: { value: LAG }, uRip: { value: Array.from({ length: 3 }, () => new THREE.Vector4(0, 0, -99, 0)) } };
  const scene = new THREE.Scene(), mat = (uu, o = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: PV, fragmentShader: PF, uniforms: uu, side: THREE.DoubleSide, ...o }), crowd = (S, ix, sides, m) => { const o = new THREE.Mesh(meshOf(S, Array.from({ length: NC }, (_, i) => i), ix, sides), m); o.frustumCulled = false; scene.add(o); R.bin.push(o.geometry); return o; };
  const uY = { ...u, uAt: { value: Array.from({ length: NC }, () => new THREE.Vector4(0, 0, 0, 1)) } }, inkA = mat(u), inkB = mat(uY), inkC = mat(u, { transparent: true, depthWrite: false }), LODS = [0, 1, 2], hers = LODS.map(l => crowd(S_['her' + l], undefined, undefined, inkA)), yours = LODS.map(l => crowd(S_['you' + l], undefined, undefined, inkB)), fines = [2, 1, 0].map(l => crowd(S_['her' + l], S_['her' + l].fine, [0], inkC));
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: BV, fragmentShader: BF, uniforms: u, depthTest: false, depthWrite: false }));
  // ---- the stars
  const bend = new Float32Array(NL * NR), bendT = new THREE.DataTexture(bend, NL, NR, THREE.RedFormat, THREE.FloatType); u.uBend = { value: bendT }; u.uBrim = { value: PI / 2 }; for (let j = 0; j < NR; j++) bending(rowR(j), bend.subarray(j * NL, j * NL + NL)); u.uRow = { value: 0 }; u.uTip = { value: new THREE.Matrix3() }; u.uRoll = { value: 0 }; bendT.needsUpdate = true;
  // set out evenly, the way you'd do it by hand with a fine nib, and then some are bigger than others
  const NS = low ? 6000 : 12000, sg = new THREE.InstancedBufferGeometry(); { const q_ = new THREE.PlaneGeometry(1, 1); sg.index = q_.index; sg.setAttribute('position', q_.attributes.position); const a = new Float32Array(NS * 3 * 4), w = new Float32Array(NS * 3), pole = norm([.5, .35, .8]), far = 1.6 / Math.sqrt(NS); for (let i = 0; i < NS; i++) { const z = 1 - (2 * i + 1) / NS, t = i * 2.39996323, r = Math.sqrt(1 - z * z), d = norm(add([r * Math.cos(t), z, r * Math.sin(t)], [hash(i * 3.3) - .5, hash(i * 5.9) - .5, hash(i * 8.3) - .5], far * .9)), g = dot(d, pole) + .10 * Math.sin(d[0] * 7 + d[2] * 3) + .05 * Math.sin(d[1] * 13 - d[2] * 9), milky = Math.exp(-g * g / .035), h = hash(i * 9.1 + 1), one = hash(i * 4.7 + 9); let m = .30 + .62 * milky + .55 * Math.pow(h, 7); if (one > .9955) m = 9; else if (h > .62 + .38 * milky) m = 0; for (let e = 0; e < 3; e++) { a.set([...d, m], (i + e * NS) * 4); w[i + e * NS] = e; } } sg.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); sg.setAttribute('aW', new THREE.InstancedBufferAttribute(w, 1)); sg.instanceCount = NS * 3; }
  const stars = new THREE.Mesh(sg, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: SVS, fragmentShader: SFS, uniforms: u, blending: THREE.CustomBlending, depthTest: false, depthWrite: false })); stars.frustumCulled = false; stars.renderOrder = -8; scene.add(stars); R.bin.push(bendT, sg, stars.material);
  sky.renderOrder = -9; sky.frustumCulled = false; scene.add(sky);
  const show = new THREE.WebGLRenderTarget(4, 4, { samples: 4 }); info.hand.u.uShow.value = show.texture; const lid = info.hand.u.uLid; lid.value = 0;
  R.bin.push(tex, show, inkA, inkB, inkC, sky.geometry, sky.material);

  // ---- the skirt
  const skirt = new Cloth(SU * SV), SL = Array.from({ length: SU }, (_, i) => { const a = i / SU * TAU, b = .5 + .5 * Math.cos(a); return 1.165 + 1.62 * Math.pow(b, 1.9); }), sj = (i, j) => j < 3 ? j * .075 : .15 + (SL[i] - .15) * (j - 2) / (SV - 3), wide = (i, s) => { const b = .5 + .5 * Math.cos(i / SU * TAU); return .165 + .08 * Math.max(0, s - .15) + (.30 + .06 * b) * Math.pow(Math.max(0, s - .35), 1.45); }, SI = (i, j) => j * SU + (i + SU) % SU;
  { const at = (i, j) => { const a = i / SU * TAU, s = sj((i + SU) % SU, j), r = wide(i, s); return [Math.sin(a) * r, 1.18 - s, Math.cos(a) * r]; }, d = (a, b) => len(sub(at(...a), at(...b)));
    for (let j = 0; j < SV; j++) for (let i = 0; i < SU; i++) { const s = sj(i, j), k = SI(i, j); if (j < SV - 1) skirt.tie(k, SI(i, j + 1), sj(i, j + 1) - s, -1), skirt.tie(k, SI(i, j + 1), sj(i, j + 1) - s, .03); const c = TAU / SU * wide(i + .5, (s + sj((i + 1) % SU, j)) / 2); const gv = 3.2 * ss(3, 8, j); skirt.tie(k, SI(i + 1, j), c, -.9, gv); skirt.tie(k, SI(i + 1, j), c, .004, gv); if (j < SV - 1) { skirt.tie(k, SI(i + 1, j + 1), d([i, j], [i + 1, j + 1]), -.02, gv); skirt.tie(SI(i + 1, j), SI(i, j + 1), d([i + 1, j], [i, j + 1]), -.02, gv); } if (j < SV - 2) skirt.tie(k, SI(i, j + 2), sj(i, j + 2) - s, .003); skirt.tie(k, SI(i + 2, j), c * 1.97, .0015, gv); }
    skirt.ready(); for (let j = 0; j < 3; j++) for (let i = 0; i < SU; i++) skirt.w[SI(i, j)] = 0; }
  // ---- her sleeves. They hang from the whole length of her forearms, and they're far too long
  const RI = (i, j) => j * RU + i, sleeveL = i => mix(.62, 1.95, Math.pow(i / (RU - 1), 1.35)), silks = {};
  for (const s of ['R', 'L']) { const c = silks[s] = new Cloth(RU * RV), dw = .46 / (RU - 1); for (let j = 0; j < RV; j++) for (let i = 0; i < RU; i++) { const k = RI(i, j), l = sleeveL(i) / (RV - 1), l2 = sleeveL(Math.min(RU - 1, i + 1)) / (RV - 1), w = dw * (1 + .35 * j / RV), sh = (l2 - l) * j; if (j < RV - 1) c.tie(k, RI(i, j + 1), l, -1), c.tie(k, RI(i, j + 1), l, .03); if (i < RU - 1) c.tie(k, RI(i + 1, j), Math.hypot(w, sh), -.6), c.tie(k, RI(i + 1, j), Math.hypot(w, sh), .01); if (i < RU - 1 && j < RV - 1) { c.tie(k, RI(i + 1, j + 1), Math.hypot(w, sh + l2), -.02); c.tie(RI(i + 1, j), RI(i, j + 1), Math.hypot(w, sh - l), -.02); } if (j < RV - 2) c.tie(k, RI(i, j + 2), l * 2, .004); if (i < RU - 2) c.tie(k, RI(i + 2, j), Math.hypot(w, sh) * 1.98, .003); if (!j) c.w[k] = 0; } c.ready(); }

  // where you're looking from, and where the candle goes. It depends on how wide the page is
  const EYE = { x: -2.5, y: 1.15, z: 5.4, th: .3, c: -1.45 };
  function sit() { const h = Math.tan(18 * PI / 180) * C.cam.aspect, w = C.cam.aspect; EYE.x = -.89 * h * EYE.z; if (w < 1) EYE.x *= 1.05; EYE.th = Math.atan(.6 * h); EYE.c = -Math.min(1.45, .46 * h * 5.4); }

  // ---- standing her up
  const q = REST(), qv = {}, want = REST(); let B = null, Bo = null; const wag = { R: [0, 0, 0], L: [0, 0, 0], pr: null, pl: null };
  const hand = (A, sg, W_) => { // which way the fingers go: on from the arm, trailing behind whatever the hand's doing
    const drag = mul(W_, -.16), dl = len(drag), f = norm(add(add(A.fore, dl > .8 ? mul(drag, .8 / dl) : drag), A.po, -.10)); let pn = add(mul(A.po, .55), [0, -1, 0], .5); pn = norm(add(pn, f, -dot(pn, f))); const x = norm(cross(pn, f)); return { f, pn, x, o: A.w, sg }; };
  const limb = (P_, A, h, row) => { // a sleeve of points from the shoulder to the knuckles
    const c = [A.in, lerp(A.in, A.sh, .62), add(A.sh, A.a, .012)]; for (let k = 1; k < 5; k++) c.push(lerp(A.sh, A.e, k / 4.5)); for (let k = 0; k < 5; k++) c.push(lerp(A.e, A.w, (k + .35) / 4.35)); c.push(add(A.w, h.f, .035), add(A.w, h.f, .078)); const rr = [.030, .046, .0475, .041, .0365, .0335, .0315, .0315, .0305, .0265, .0220, .0165, .0235, .0250], rt = [.030, .046, .0475, .041, .0365, .0335, .0315, .0315, .0300, .0250, .0195, .0140, .0120, .0100];
    lay(P_, (i, j) => { const T = norm(sub(c[Math.min(13, j + 1)], c[Math.max(0, j - 1)])), w = ss(8, 11.5, j); let n_ = lerp(A.po, h.pn, w); n_ = norm(add(n_, T, -dot(n_, T))); const x = cross(n_, T), a = i / 8 * TAU, k = 1.11; return add(add(c[j], x, Math.cos(a) * rr[j] * k), n_, Math.sin(a) * rt[j] * k); }, row); };
  const digits = (s, h, open, row, pre = 'f') => { for (let f = 0; f < 5; f++) { const [ax, dn, L, r, lean, bend, lift] = FING[f], X = mul(h.x, -h.sg), d = norm(add(h.f, X, lean)); let p = add(add(add(h.o, h.f, dn - .014), X, ax), h.pn, f === 4 ? .006 : 0), ang = lift; const c = []; for (let k = 0; k < 5; k++) { c.push(p); p = add(p, add(mul(d, Math.cos(ang)), h.pn, Math.sin(ang)), L / 4); ang += bend * [.10, .42, .30, .18, 0][k]; } const nr = [1.12, 1.04, .94, .74, .34]; lay(P[pre + s + f], (i, j) => { const T = norm(sub(c[Math.min(4, j + 1)], c[Math.max(0, j - 1)])), n_ = norm(add(h.pn, T, -dot(h.pn, T))), x = cross(n_, T), a = i / 6 * TAU; return add(add(c[j], x, Math.cos(a) * r * nr[j] * 1.2), n_, Math.sin(a) * r * nr[j] * 1.2); }, row); } };
  const ringPt = (b, y, a, grow = 0) => { let k = 0; while (k < TORSO.length - 2 && y > TORSO[k + 1][0]) k++; const A = TORSO[k], D = TORSO[k + 1], t = clamp((y - A[0]) / (D[0] - A[0])), m = i => mix(A[i], D[i], t), f = torsoAt(b, y), s = Math.sin(a), c = Math.cos(a); return out(f.F, f.o, s * (m(1) + grow), 0, (c > 0 ? c * (m(3) + grow) : c * (m(2) + grow)) + m(4)); };
  function draw(b, row) { if (yo.B) drawYou(row);
    const sp = skirt.p, at = (i, j, c) => sp[SI(i, j) * 3 + c]; lay(P.skirt, (i, j) => { const o = SI(i, j) * 3; if (j < 3 || j > SV - 2) return [sp[o], sp[o + 1], sp[o + 2]]; const r = [0, 0, 0]; for (let c = 0; c < 3; c++) r[c] = sp[o + c] * .34 + (at(i - 1, j, c) + at(i + 1, j, c)) * .23 + (at(i, j - 1, c) + at(i, j + 1, c)) * .10; return r; }, row); for (const k of ['R', 'L']) { const p = silks[k].p; lay(P['silk' + k], (i, j) => { const o = RI(i, j) * 3; return [p[o], p[o + 1], p[o + 2]]; }, row); }
    const fr = TORSO.map(r => torsoAt(b, r[0])); lay(P.body, (i, j) => { const r = TORSO[j], a = (i / NT - .5) * TAU, s = Math.sin(a), c = Math.cos(a), k = 1.035; return out(fr[j].F, fr[j].o, s * r[1] * k, 0, (c > 0 ? c * r[3] : c * r[2]) * k + r[4]); }, row);
    for (const [s, sg] of [['R', 1], ['L', -1]]) { const h = b['h' + s]; limb(P['arm' + s], b[s], h, row); digits(s, h, 0, row); }
    layBone(P.room, ID, [EYE.x + chair[0], 0, EYE.z + chair[1]], row); const cd = [EYE.x + EYE.c, 0, 0]; layBone(P.candle, ID, cd, row); { const fl = .92 + .08 * Math.sin(T * 9.1) * Math.sin(T * 5.3), k = Math.max(.001, sig[1]) * fl; layBone(P.flame, turnZ(ID, -.42 - .07 * Math.sin(T * 3.1) - .04 * Math.sin(T * 7.7)), add(cd, [0, 1.93, 0]), row, k); }
    layBone(P.head, b.face, b.top, row); PL.forEach((f, k) => lay(P['plume' + k], (i, j) => add(f.x[j], b.face[0], (i - 1) * mix(.018, .052, Math.pow(j / 8, .8))), row));
  }

  const PL = [[-.26, -.10, .40], [.02, .05, .48], [.30, -.05, .41]].map(([side, r, L]) => { const l = [], p = [side * .06, .222, .062]; let a = side * .8, b = .22; for (let i = 0; i < 9; i++) { l.push([...p]); const d = [Math.sin(a), Math.cos(a) * Math.cos(b), Math.cos(a) * Math.sin(b)]; for (let c = 0; c < 3; c++) p[c] += d[c] * L / 8; a += side * .22; b += .035; } return { l, x: null, v: null }; });
  function feathers(b, dt) { for (const f of PL) { const t = f.l.map(p => out(b.face, b.top, ...p)); if (!f.x) { f.x = t.map(p => [...p]); f.v = t.map(() => [0, 0, 0]); } for (let n = 0; n < 3; n++) for (let i = 0; i < 9; i++) { const w = mix(42, 9.5, Math.pow(i / 8, .7)), h = dt / 3; if (i < 2) { f.x[i] = t[i]; continue; } for (let c = 0; c < 3; c++) { f.v[i][c] += (w * w * (t[i][c] - f.x[i][c]) - .55 * w * f.v[i][c]) * h; f.x[i][c] += f.v[i][c] * h; } } } }

  // ---- you. No need to work out your clothes thread by thread, they're only linen
  const yo = { q: REST(), v: {}, w: REST(), wag: { R: [0, 0, 0], L: [0, 0, 0] }, to: { R: { p: [0, 0, 0], k: 0 }, L: { p: [0, 0, 0], k: 0 } }, feet: { R: null, L: null }, last: 0, sit: 1, rose: 0, B: null }, chair = [0, 0];
  const tube = (P_, m, c, r, no, row, fix) => lay(P_, (i, j) => { const T = norm(sub(c[Math.min(c.length - 1, j + 1)], c[Math.max(0, j - 1)])); let n_ = no[j]; n_ = norm(add(n_, T, -dot(n_, T))); const x = cross(n_, T), a = i / m * TAU, p = add(add(c[j], x, Math.cos(a) * r[j]), n_, Math.sin(a) * r[j]); return fix ? fix(p, c[j], j) : p; }, row);
  const LR = [.10, .140, .150, .148, .142, .140, .145, .152, .160, .166, .166], SR_ = [.045, .070, .082, .088, .092, .097, .104, .113, .124, .137, .150, .158], SAG = [0, 0, 0, .02, .04, .07, .10, .14, .18, .22, .26, .29];
  function step2(dt) { // where the feet go. They stay where they're put until it's their turn
    const b = yo.B, F = b.F0, h = b.hips, vx = yo.v.x || 0, vz = yo.v.z || 0; const home = s => { const sg = s === 'R' ? 1 : -1, f = yo.sit > .5 ? -.36 : 0; return [h[0] + F[0][0] * sg * .105 + F[2][0] * f + vx * .20, 0, h[2] + F[0][2] * sg * .105 + F[2][2] * f + vz * .20]; };
    for (const s of ['R', 'L']) { const o = yo.feet[s] ||= { p: home(s), a: null, t: 1, yaw: yo.q.yaw }; if (o.t < 1) { o.t = Math.min(1, o.t + dt / .34); const e = o.t * o.t * (3 - 2 * o.t), H = home(s); o.p = lerp(o.a, H, e); o.p[1] = .055 * Math.sin(PI * o.t); o.yaw += (yo.q.yaw - o.yaw) * (1 - Math.exp(-dt * 12)); if (o.t >= 1) o.p[1] = 0; } }
    const k = Math.floor(T / LAG * (yo.walk ? 2 : 1)); if (k !== yo.last) { yo.last = k; const s = k % 2 ? 'R' : 'L', o = yo.feet[s], H = home(s); if (o.t >= 1 && len(sub(H, o.p)) > .05) { o.a = [...o.p]; o.t = 0; } } for (const s of ['R', 'L']) { const o = yo.feet[s], H = home(s); if (o.t >= 1 && len(sub(H, o.p)) > .55) { o.a = [...o.p]; o.t = 0; } } }
  function drawYou(row) { const b = yo.B, sit = yo.sit;
    lay(P.neck, (i, j) => { const f = torsoAt(b, .50 + j * .05), a = (i / 8 - .5) * TAU, r = [.050, .046, .043, .043, .046][j]; return out(f.F, f.o, Math.sin(a) * r, 0, Math.cos(a) * r * 1.04); }, row);
    lay(P.blouse, (i, j) => { const r = BLOUSE[j], a = (i / BU - .5) * TAU, s = Math.sin(a), c = Math.cos(a), f = torsoAt(b, r[0]), F = r[0] < 0 ? [f.F[0], [0, 1, 0], b.F0[2]] : f.F, o = r[0] < 0 ? add(b.hips, F[1], r[0]) : f.o; const p = out(F, o, s * r[1], 0, (c > 0 ? c * r[3] : c * r[2]) + r[4]); if (sit > .01) p[1] = Math.max(p[1], mix(0, .43 + .02 * (j % 2), sit)); return p; }, row);
    for (const [s, sg] of [['R', 1], ['L', -1]]) { const A = b[s], h = b['h' + s], w = yo.wag[s], hang = 1 - Math.abs(A.fore[1]), slip = ss(.05, .60, A.fore[1]), c = [A.in, lerp(A.in, A.sh, .62), add(A.sh, A.a, .012), lerp(A.sh, A.e, .33), lerp(A.sh, A.e, .66), lerp(A.sh, A.e, .92)]; for (let k = 0; k < 5; k++) c.push(lerp(A.e, A.w, .14 + k * mix(.20, .075, slip))); c.push(lerp(add(A.w, A.fore, .035), lerp(A.e, A.w, .50), slip));
      tube(P['sleeve' + s], VU, c, SR_.map((r, j) => r * (1 - .42 * slip * ss(4, 9, j))), c.map(() => A.po), row, (p, o, j) => { const R_ = SR_[j] * (1 - .42 * slip * ss(4, 9, j)), d = clamp((o[1] - p[1]) / R_), g = SAG[j] * mix(.25 + .75 * hang, 1.05, slip) * d + (R_ - .042) * mix(.35, .95, slip) * ss(3, 7, j) * Math.max(0, 1 - Math.abs(A.fore[1]) * .3); return [p[0] - w[0] * .035 * j / 11 * d, p[1] - g, p[2] - w[2] * .035 * j / 11 * d]; });
      { limb(P['yarm' + s], A, h, row); digits(s, h, 0, row, 'y'); }
      const hip = add(add(b.hips, b.F0[0], sg * .085), [0, 1, 0], -.02), ft = yo.feet[s], F = turnY(ID, ft.yaw), an = add(add(ft.p, [0, .10, 0]), F[2], .02), d = sub(an, hip), l = Math.min(len(d), .905), dn = norm(d), hh = Math.sqrt(Math.max(0, .454 * .454 - l * l / 4)); let po = add(mul(b.F0[2], -1), b.F0[0], sg * .18); po = norm(add(po, dn, -dot(po, dn))); const kn = add(add(hip, dn, l / 2), po, hh), foot = add(hip, dn, l), q_ = [add(hip, [0, 1, 0], .06), hip]; for (const t of [.35, .70]) q_.push(lerp(hip, kn, t)); q_.push(lerp(lerp(hip, foot, .5), kn, .93)); for (const t of [.25, .45, .62, .78, .92]) q_.push(lerp(kn, foot, t)); q_.push(add(foot, dn, .035)); tube(P['leg' + s], LU, q_, LR, q_.map(() => po), row, (p, o) => { p[1] = Math.max(p[1], .02); return p; }); layBone(P['shoe' + s], F, add(foot, [0, -.095, 0]), row); }
    layBone(P.yhead, b.face, b.top, row); layBone(P.ruff, b.nf, add(b.neck.o, b.nf[1], .062), row);
    { const k = yo.rose, A = b.R, h = b.hR; let F = ID, o = [0, -9, 0]; if (yo.gave) { const f = B.face; o = out(f, B.top, .068, .168, .050); F = turnX(turnZ(f, -.9), .5); } else { o = add(add(h.o, h.f, .085), h.pn, .02); const y = norm(add([0, 1, 0], h.pn, .5)); const x = norm(cross(y, h.f)); F = [x, y, cross(x, y)]; } layBone(P.rose, F, o, row, Math.max(.001, k * (yo.gave ? .95 : 1.15))); } }

  // ---- time going by for her
  const legs = { x: 0, z: 0 }, wind = [0, 0, 0]; let near = 0;
  const slide = (p, o, k, mu) => { const x = p[k] - o[k], z = p[k + 2] - o[k + 2], d = Math.sqrt(x * x + z * z), f = Math.min(1, mu * 9 * H_ * H_ / (d + 1e-9)); p[k] -= x * f; p[k + 2] -= z * f; };
  const hitSkirt = b => (c, h) => { const { p, q: o, w } = c, hx = b.hips[0], hz = b.hips[2], hy = b.hips[1]; for (let i = SU * 3; i < c.n; i++) { const k = i * 3, y = p[k + 1]; const t = clamp((hy - y) / hy), cx = mix(hx, legs.x, t), cz = mix(hz, legs.z, t), r = mix(.150, .085, t), dx = p[k] - cx, dz = p[k + 2] - cz, d = Math.sqrt(dx * dx + dz * dz); if (d < r && d > 1e-5) { p[k] = cx + dx / d * r; p[k + 2] = cz + dz / d * r; } if (near > 0) { const X = p[k] - yo.B.hips[0], Z = p[k + 2] - yo.B.hips[2], D = Math.sqrt(X * X + Z * Z), R_ = .19 * near; if (D < R_ && D > 1e-5) { p[k] += X / D * (R_ - D) * .5; p[k + 2] += Z / D * (R_ - D) * .5; } } if (y < .10) { const ex = p[k] - legs.x, ez = p[k + 2] - legs.z, l = Math.sqrt(ex * ex + ez * ez) + .05, a = 5.5 * h * h * ss(.12, .5, l) * (1 - ss(.02, .10, y)); p[k] += (ex / l * .55 + .52) * a; p[k + 2] += (ez / l * .55 + .60) * a; } if (y < .012) { p[k + 1] = .012; slide(p, o, k, .16); } } };
  const balls = b => { const L = []; const cap = (a, c, r1, r2) => L.push([a, sub(c, a), r1, r2]); cap(b.S[0].o, b.S[1].o, .155, .115); cap(b.S[1].o, b.S[3].o, .115, .14); cap(b.neck.o, b.top, .06, .055); cap(add(b.top, b.face[1], .1), add(b.top, b.face[1], .13), .11, .11); cap(b.S[0].o, [legs.x, .1, legs.z], .165, .34); return L; };
  // nothing's allowed on anybody's head. Whatever drifts in goes out sideways and behind, on the side its arm is
  const clear = (b, sg, R_) => { const o = b.top, F = b.face, G_ = b.F0; return { c: add(o, F[1], .09), R: R_, sx: G_[0][0] * sg * .07 + G_[2][0] * .06, sz: G_[0][2] * sg * .07 + G_[2][2] * .06, wx: G_[0][0] * sg * .55 + G_[2][0] * .85, wz: G_[0][2] * sg * .55 + G_[2][2] * .85 }; };
  // and nothing hangs between you and her face. How far off that line a point is, measured where her head is
  const sight = b => { const c = add(b.top, b.face[1], .09), v = sub(c, eye.p), l = len(v) || 1; return { c, d: mul(v, 1 / l), l }; };
  const hitSilk = (b, sg) => { const both = [sight(b)], L = balls(b), H = [clear(b, sg, .235)]; if (yo.B && out_()) { const o = yo.B, cap = (a, c, r1, r2) => L.push([a, sub(c, a), r1, r2]); H.push(clear(o, -sg, .20)); both.push(sight(o)); cap(o.S[0].o, o.S[1].o, .20, .175); cap(o.S[1].o, add(o.S[3].o, o.S[3].F[1], .04), .175, .175); cap(add(o.S[0].o, [0, 1, 0], -.05), [o.S[0].o[0], .3, o.S[0].o[2]], .20, .20); } return (c, h) => { const { p, q: o, w } = c; for (let i = 0; i < c.n; i++) { if (!w[i]) continue; const k = i * 3; for (const [a, d, r1, r2] of L) { const x = p[k] - a[0], y = p[k + 1] - a[1], z = p[k + 2] - a[2], t = clamp((x * d[0] + y * d[1] + z * d[2]) / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2])), ex = x - d[0] * t, ey = y - d[1] * t, ez = z - d[2] * t, l = Math.sqrt(ex * ex + ey * ey + ez * ez), r = r1 + (r2 - r1) * t; if (l < r && l > 1e-5) { const f = r / l; p[k] = a[0] + d[0] * t + ex * f; p[k + 1] = a[1] + d[1] * t + ey * f; p[k + 2] = a[2] + d[2] * t + ez * f; } }
      for (const e of H) { const y = p[k + 1] - e.c[1]; if (y < -.34 || y > .9) continue; const x = p[k] - e.c[0], z = p[k + 2] - e.c[2], D = Math.sqrt(x * x + z * z); if (D > .62) continue; const g = ss(-.34, -.16, y), pu = 26 * h * h * g * (1 - ss(e.R, .62, D)); p[k] += e.wx * pu; p[k + 2] += e.wz * pu; p[k + 1] -= 9 * h * h * g; const r = e.R * g; if (D < r) { const X = x + e.sx, Z = z + e.sz, l = Math.sqrt(X * X + Z * Z) + 1e-6, m = Math.min(r - D, .012); p[k] += X / l * m; p[k + 2] += Z / l * m; } }
      for (const E_ of both) { const e0 = E_.d, x = p[k] - eye.p[0], y = p[k + 1] - eye.p[1], z = p[k + 2] - eye.p[2], al = x * e0[0] + y * e0[1] + z * e0[2]; if (al > .3 && al < E_.l - .04) { const X = x - e0[0] * al, Y = y - e0[1] * al, Z = z - e0[2] * al, R_ = .27 * al / E_.l, D = Math.sqrt(X * X + Y * Y + Z * Z) + 1e-6; if (D < R_) { const m = (55 * h * h * (1 - D / R_) + Math.min(.006, Math.max(0, R_ * .62 - D))) / D; p[k] += X * m; p[k + 1] += Y * m - 9 * h * h; p[k + 2] += Z * m; } } }
      if (p[k + 1] < .02) { p[k + 1] = .02; slide(p, o, k, .18); } } }; };
  // how far up her arm each sleeve reaches. If the arm goes past her head the sleeve slides down it, the way they do
  const cuff = { R: 1.14, L: 1.14 }, shove = (b, dt) => { const { c, d, l } = sight(b); for (const k of ['R', 'L']) { const A = b[k], h = b['h' + k]; let m = k === 'L' ? mix(1.14, .16, ss(.1, .7, pair.close)) : 1.14; for (let i = 0; i <= 12; i++) { const t = i / 12 * 1.14, p = t < 1 ? lerp(A.e, A.w, t) : add(A.w, h.f, (t - 1) * .30), y = p[1] - c[1], D = Math.hypot(p[0] - c[0], p[2] - c[2]) + 1.2 * Math.max(0, -.12 - y); m = Math.min(m, t - .1 + 1.3 * ss(.24, .40, D)); const v = sub(p, eye.p), al = dot(v, d); if (al > .3 && al < l - .04) m = Math.min(m, t - .1 + 1.3 * ss(.15, .30, len(add(v, d, -al)) * l / al)); } cuff[k] += (Math.max(-.12, m) - cuff[k]) * (dt ? 1 - Math.exp(-dt * 11) : 1); } };
  const pinned = b => { const a = []; for (let j = 0; j < 3; j++) for (let i = 0; i < SU; i++) a.push(...ringPt(b, .15 - j * .075, i / SU * TAU, [.001, .010, .018][j])); const s = {}; for (const k of ['R', 'L']) { const A = b[k], h = b['h' + k], l = s[k] = [], e_ = cuff[k], t0 = mix(mix(-.22, -.70, clamp((1.14 - e_) / 1.1)), e_ - .34, k === 'L' ? ss(.1, .7, pair.close) : 0); for (let i = 0; i < RU; i++) { const t = mix(t0, e_, i / (RU - 1)), p = t < 0 ? lerp(A.e, A.sh, -t) : t < 1 ? lerp(A.e, A.w, t) : add(A.w, h.f, (t - 1) * .30); l.push(...add(p, [0, -1, 0], .012)); } } return { a, s }; };
  let pa = null, pb = null;
  const me = { q, v: qv, w: want, wag, to: { R: { p: [0, 0, 0], k: 0 }, L: { p: [0, 0, 0], k: 0 } } };
  function pose(dt, o = me) {
    for (const k of KEYS) { const w = SPEED[k], v = o.v[k] || 0, a = w * w * (o.w[k] - o.q[k]) - 1.7 * w * v; o.v[k] = v + a * dt; o.q[k] += o.v[k] * dt; }
    const b = bones(o.q, o.to); for (const [s, sg] of [['R', 1], ['L', -1]]) { const w0 = o.wag['p' + s], v = w0 && dt > 0 ? mul(sub(b[s].w, w0), 1 / dt) : [0, 0, 0]; o.wag['p' + s] = b[s].w; o.wag[s] = lerp(o.wag[s], v, 1 - Math.exp(-dt * 7)); b['h' + s] = hand(b[s], sg, o.wag[s]); } return b; }
  // the train goes up behind her, all of it
  const fan = { k: 0, up: 0 }, EDGE = Array.from({ length: SU }, (_, i) => -Math.cos(i / SU * TAU * 15)), FA = Array.from({ length: SU }, (_, i) => { const a = i / SU * TAU; return a > PI ? a - TAU : a; });
  function lift_(b, h) { const { p, v } = skirt, F = b.F0, el = mix(.12, 1.42, fan.up), ce = Math.cos(el), se = Math.sin(el), w = 7.5, hx = b.hips[0] + F[2][0] * .10, hy = b.hips[1] - .06, hz = b.hips[2] + F[2][2] * .10;
    skirt.loose = fan.k; const pull = (o, tx, ty, tz, k) => { v[o] += (w * w * (tx - p[o]) - 1.7 * w * v[o]) * h * k; v[o + 1] += (w * w * (ty - p[o + 1]) - 1.7 * w * v[o + 1] + 9) * h * k; v[o + 2] += (w * w * (tz - p[o + 2]) - 1.7 * w * v[o + 2]) * h * k; };
    const lean = .30 * (1 - fan.up);
    for (let i = 0; i < SU; i++) { const a = FA[i], n = Math.abs(a), sa = Math.sin(a), ca = Math.cos(a), m = ss(1.42, 2.0, n), th = Math.sign(a) * Math.min(n * 1.62, 2.55), st = Math.sin(th), ct = Math.cos(th), R_ = 1.70 - .95 * ss(.55, 1.9, n) + .20 * EDGE[i] * (1 - ss(1.2, 1.8, n)); for (let j = 4; j < SV; j++) { const s = (j - 2) / (SV - 3), o = SI(i, j) * 3, l = sj(i, j) - .12, rf = .15 + .07 * l * l, r = .10 + (R_ - .10) * Math.pow(s, 1.18), al = ct * r, up = al * se, bk = Math.max(0, al) * ce + (.10 + lean) * s + .34 * s * s * (1 - .8 * m) - .20 * s * s * s * s + (.05 * EDGE[i] + .022 * Math.sin(r * 7 - T * 6.5 + a)) * s, lt = st * r;
      pull(o, mix(hx + F[0][0] * lt + F[2][0] * bk, b.hips[0] + F[0][0] * sa * rf + F[2][0] * ca * rf, m), Math.max(.02, mix(hy + up, b.hips[1] - l, m)), mix(hz + F[0][2] * lt + F[2][2] * bk, b.hips[2] + F[0][2] * sa * rf + F[2][2] * ca * rf, m), fan.k * mix(ss(3, 7, j), .8, m)); } } }
  function live(dt) { // one step of everything soft
    const b = pose(dt); legs.x += (b.hips[0] - legs.x) * (1 - Math.exp(-dt * 9)); legs.z += (b.hips[2] - legs.z) * (1 - Math.exp(-dt * 9)); shove(b, dt); pa = pb; pb = pinned(b); pa ||= pb; const n = Math.max(1, Math.round(dt / H_)), h = dt / n; skirt.face(SU, SV, 1); silks.R.face(RU, RV, 0); silks.L.face(RU, RV, 0); const h1 = hitSkirt(b), h2 = hitSilk(b, 1), h3 = hitSilk(b, -1);
    for (let s = 1; s <= n; s++) { const t = s / n; for (let i = 0; i < pb.a.length; i++) skirt.p[i] = skirt.q[i] = mix(pa.a[i], pb.a[i], t); for (const k of ['R', 'L']) { const c = silks[k]; for (let i = 0; i < RU * 3; i++) c.p[i] = c.q[i] = mix(pa.s[k][i], pb.s[k][i], t); }
      if (fan.k > .002) lift_(b, h); else skirt.loose = 0; skirt.sub(h, 9, 5, .5, wind, h1); silks.R.sub(h, 5.5, 9, .45, wind, h2); silks.L.sub(h, 5.5, 9, .45, wind, h3); }
    feathers(b, dt); B = b; if (yo.B) { yo.B = pose(dt, yo); step2(dt); } }
  function settle() { Object.assign(q, REST()); Object.assign(want, REST()); for (const k of KEYS) qv[k] = 0; for (const f of PL) f.x = null; wag.pR = wag.pL = null; wag.R = [0, 0, 0]; wag.L = [0, 0, 0]; pa = pb = null; const b = pose(0); legs.x = b.hips[0]; legs.z = b.hips[2];
    for (let j = 0; j < SV; j++) for (let i = 0; i < SU; i++) { const a = i / SU * TAU + q.yaw, s = sj(i, j), y = 1.18 - s, r = .165 + Math.max(0, Math.min(s, 1.18) - .15) * .24, x_ = Math.max(0, s - 1.18), t_ = .5 + (a - q.yaw > PI ? a - q.yaw - TAU : a - q.yaw) * .55 + x_ * .5, o = SI(i, j) * 3; skirt.p[o] = b.hips[0] + Math.sin(a) * r + Math.sin(t_) * x_; skirt.p[o + 1] = Math.max(.015, y); skirt.p[o + 2] = b.hips[2] + Math.cos(a) * r + Math.cos(t_) * x_; } skirt.v.fill(0); skirt.q.set(skirt.p);
    const pin = pinned(b); for (const k of ['R', 'L']) { const c = silks[k]; for (let j = 0; j < RV; j++) for (let i = 0; i < RU; i++) { const o = RI(i, j) * 3, d = sleeveL(i) * j / (RV - 1), y = pin.s[k][i * 3 + 1]; c.p[o] = pin.s[k][i * 3] + (k === 'R' ? .1 : -.1) * d; c.p[o + 1] = Math.max(.02, y - d); c.p[o + 2] = pin.s[k][i * 3 + 2] + .15 * d + Math.max(0, d - y); } c.v.fill(0); c.q.set(c.p); }
    for (let i = 0; i < 90; i++) live(1 / 45); }

  // ---- where the pointer says her hand should be. px, py: from her shoulders, in arm's lengths
  function reach(px, py) {
    const l = Math.hypot(px, py), m = Math.min(1, l), x = l ? px / l * m : 0, y = l ? py / l * m : 0, c = 1 - ss(.12, .55, Math.abs(x)), wr = ss(-.35, .35, x), z = -.62 * Math.sqrt(Math.max(0, 1 - m * m)) + .06;
    const lead = [x * .66, y * .66, z], oy = clamp(-.72 * y + .04, -.66, .66), other = [-Math.sign(x || 1) * Math.sqrt(Math.max(.02, .43 - oy * oy)) * .95, oy, .10 + .06 * Math.abs(y)];
    const mid = sg => [sg * mix(.20, .13, Math.max(0, y)), y * .68, z - .02], A = lerp(mid(1), lerp(other, lead, wr), 1 - c), D = lerp(mid(-1), lerp(lead, other, wr), 1 - c);
    want.bend = -x * y * .55 + x * .10; want.arch = y > 0 ? .06 + .34 * y : .06 + .55 * y; want.twist = x * .24 + .05; want.yaw = .12 + x * .40; want.hy = x * 1.0; want.hp = y * .55 - .05; want.hr = want.bend * .5; want.drop = y < -.35 ? (-.35 - y) * .42 : 0; want.hip = -want.bend * .10 - x * .02; want.hipz = y < 0 ? -y * .07 : -y * .04;
    want.x = clamp(px * .22 + Math.sign(px) * Math.max(0, Math.abs(px) - 1) * .5, -.95, .95); want.z = 0;
    // that was as you see it from your chair. She's turned a bit, so turn it round for her
    const t = (want.yaw + .72 * want.twist) * .9, c_ = Math.cos(t), s_ = Math.sin(t); want.rx = A[0] * c_ - A[2] * s_; want.ry = A[1]; want.rz = A[0] * s_ + A[2] * c_; want.lx = D[0] * c_ - D[2] * s_; want.ly = D[1]; want.lz = D[0] * s_ + D[2] * c_; want.sr = want.sl = 0; }
  // moves she knows. t goes from 0 to 1, and w is how much of her it's got hold of
  const put = (w, o) => { for (const k in o) want[k] = mix(want[k], o[k], w); }, hump = (t, a, b) => ss(0, a, t) * (1 - ss(b, 1, t)), soft = t => t * t * t * (t * (6 * t - 15) + 10);
  const MOVES = {
    turn: { beats: 3.4, f(t, d) { q.spin = d * TAU * soft(clamp((t - .10) / .72)) - d * .22 * hump(clamp(t / .22), .5, .6); q.spot = -q.spin + d * TAU * soft(clamp((t - .34) / .30)); q.spot = clamp(q.spot, -1.25, 1.25); const w = hump(t, .22, .70); put(w, { rx: .15, ry: .63, rz: -.10, lx: -.15, ly: .63, lz: -.10, bend: d * .10, arch: .10, hp: .10, hy: 0, drop: -.02, twist: 0, sr: .3, sl: .3 }); if (t < .16) want.drop += .07; if (t >= 1) q.spin = q.spot = 0; } },
    bow: { beats: 5, f(t, d) { const w = hump(t, .34, .62); put(w, { rx: .55, ry: -.30, rz: .12, lx: -.55, ly: -.30, lz: .12, bend: .06 * d, arch: -.42, hp: -.55, hy: .1 * d, hr: .1, drop: .36, hipz: .10, twist: 0, yaw: .2 * d }); } },
    look: { beats: 5, f(t, d) { const w = hump(t, .16, .74); put(w, { yaw: 1.05 * d, twist: .55 * d, hy: -1.15 * d, hp: -.04, hr: .10 * d, bend: -.08 * d, arch: .10, rx: d > 0 ? .30 : .50, ry: d > 0 ? -.42 : .05, rz: .05, lx: d > 0 ? -.50 : -.30, ly: d > 0 ? .05 : -.42, lz: .05, x: q.x, drop: 0 }); } },
  };
  const doing = []; let side = 1;
  function move(k, d) { if (doing.length && k !== 'eyes') { const m = doing[doing.length - 1]; if (m.k === k && T - m.t < .8 * LAG) return false; if (m.k === 'turn') return false; } doing.push({ k, t: T, d: d || (side = -side) }); if (doing.length > 2) doing.shift(); return true; }
  function dance(dt) { // on top of where the hands are, she's always waltzing a little
    const bar = T / LAG / 3, up = .5 - .5 * Math.cos(bar * TAU); want.drop += .030 * (1 - up); want.hip += .028 * Math.sin(bar * PI); want.bend += .035 * Math.sin(bar * PI + .6); want.yaw += .10 * Math.sin(bar * PI * .5); want.x += .16 * Math.sin(bar * PI * .5 + .4); want.z += .16 * Math.cos(bar * PI * .5);
    for (let i = doing.length - 1; i >= 0; i--) { const m = doing[i], t = (T - m.t) / (MOVES[m.k].beats * LAG); if (t >= 1) { MOVES[m.k].f(1, m.d); doing.splice(i, 1); } else MOVES[m.k].f(t, m.d); } }
  // what she does if nobody's asking her for anything: where her hand is at the start of each bar, and now and then a move
  const TUNE = [[.55, -.80], [1.0, .15], [.45, .95], [-.55, .90], [-1.0, .10], [-.45, -.85], [.70, -.55, 'turn'], [.95, .55], [-.15, 1.0], [-.95, .45], [-.70, -.60, 'bow'], [.25, -.90], [.95, -.10], [.70, .80], [-.70, .75, 'turn'], [-1.0, -.15], [0, -.95], [.20, .98]];
  const cat = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  function alone(o) { const x = T / LAG / 3, i = Math.floor(x), t = x - i, n = TUNE.length, P_ = k => TUNE[((i + k) % n + n) % n], e = t * t * (3 - 2 * t) * .55 + t * .45; o[0] = cat(P_(-1)[0], P_(0)[0], P_(1)[0], P_(2)[0], e); o[1] = cat(P_(-1)[1], P_(0)[1], P_(1)[1], P_(2)[1], e); return P_(0)[2]; }
  const point = [0, 0], idle = [0, 0], shp = V(); let ptr = [0, 0], keys = false;
  const which = s => { if (Math.abs(s.px - ptr[0]) + Math.abs(s.py - ptr[1]) > .002) keys = false; else if (Math.hypot(s.x, s.y) > .1 && !C.touch?.input?.mouse && !s.held) keys = true; ptr = [s.px, s.py]; };
  function steer(dt, s) { // the pointer, a finger or the arrow keys
    let a, b; if (keys) { a = s.x * 1.2; b = -s.y * 1.2; } else { const c = C.cam; shp.set(...B.S[3].o); const d = shp.distanceTo(c.position); shp.project(c); const k = Math.tan(c.fov * PI / 360) * d / .66; a = (s.px - shp.x) * c.aspect * k; b = (s.py - shp.y) * k; }
    const mv = alone(idle), k = s.auto, e = 1 - Math.exp(-dt * 14); point[0] += (mix(clamp(a, -2.4, 2.4), idle[0], k) - point[0]) * e; point[1] += (mix(clamp(b, -2, 2), idle[1], k) - point[1]) * e; const bar = Math.floor(T / LAG / 3); if (k > .5 && mv && bar !== steer.b) { steer.b = bar; move(mv); } }

  // ---- how the evening goes
  let twirl = -99, stare = -99, swirl = 0, dark = 0, act = 'alone', t0 = 0, mine = 0, asked = 0, flick = -99, said = {}; const at = () => T - t0, on = a => { act = a; t0 = T; }, once = (k, f) => { if (!said[k]) { said[k] = 1; f(); } };
  const again = () => (C.cur?.()?.visits_ || 1) > 1, tell = (a, b) => C.say(again() ? b : a, '', 3.4);
  // to get to a place that's moving, set off ahead of it
  const aim = (o, k, x, dt) => { const p = o.pv ||= {}, v = k in p ? (x - p[k]) / dt : 0; p[k] = x; o.w[k] = x + 1.7 / SPEED[k] * clamp(v, -6, 6); };
  const pair = { x: 0, z: 0, a: 0, g: 1, w: 0, dip: 0, lift: 0, vx: 0, vz: 0, close: 0, cx: 0, cz: 0, to: 0 };
  function sitting(dt, s) { // you, in your chair. You lean when you lean
    const w = yo.w, up = ss(0, 1, sig[4]), k = s.auto, lx = mix(clamp(s.px, -1, 1), .55 * Math.sin(T * .5) + .25 * Math.sin(T * 1.13), k), ly = mix(clamp(s.py, -1, 1), .3 * Math.sin(T * .37), k), fl = hump(clamp((T - flick) / (3.2 * LAG)), .22, .62);
    lean[0] += (lx - lean[0]) * (1 - Math.exp(-dt * 5)); lean[1] += (ly - lean[1]) * (1 - Math.exp(-dt * 5)); const x = lean[0], y = lean[1];
    Object.assign(w, { x: EYE.x + chair[0], z: EYE.z - .01, yaw: -EYE.th * .55 - .75 * fl, drop: .575, hip: 0, hipz: .02, bend: x * .26, arch: mix(-.40, -.04, up) + y * .06, twist: -.05 + x * .10 - .55 * fl, hy: .16 + x * .75 + 1.35 * fl, hp: mix(-.10, .02, up) + y * .30, hr: x * .22, rx: 0, ry: -.4, rz: -.3, lx: 0, ly: -.4, lz: -.3, sr: 0, sl: 0 });
    const b = yo.B; if (b) for (const [h, sg] of [['R', 1], ['L', -1]]) { yo.to[h].k = 1; yo.to[h].p = add(add(add(b.hips, b.F0[2], -.33), b.F0[0], sg * .10), [0, 1, 0], .13); } }
  function asking(dt, k) { // she's come over, and she's holding out her hand
    const ph = EYE.th * 1.02 + .05, d = narrow() ? 3.3 : 2.9, X = EYE.x + d * Math.sin(ph), Z = EYE.z - d * Math.cos(ph), sway = Math.sin(T / LAG / 3 * PI); put(k, { x: X + .03 * sway, z: Z, yaw: PI - ph, drop: .02 + .10 * hump(clamp(at() / 5), .5, .7), hip: .03 * sway, hipz: 0, bend: .06, arch: .02, twist: -.12, hy: -.05, hp: -.24, hr: .16, rx: .50, ry: -.16 + .025 * sway, rz: -.30, lx: -.24, ly: -.50, lz: .10, sr: .1, sl: 0 }); }
  function together(dt, s, k) { // the hold. k: how much they've got hold of each other
    const c = Math.cos(pair.a), n = Math.sin(pair.a), ux = -n, uz = -c, rx = c, rz = -n, tw = clamp((T - twirl) / (4.2 * LAG)), O = tw < 1 ? hump(tw, .22, .74) * k : 0, g = pair.g / 2 + .07 * O, D = pair.dip, L = pair.lift, b = yo.B, bar = T / LAG / 3, up = .5 - .5 * Math.cos(bar * TAU), tilt = Math.sin(bar * PI);
    aim(yo, 'x', pair.x - ux * g, dt); aim(yo, 'z', pair.z - uz * g, dt); aim(yo, 'yaw', pair.a, dt); me.w.x = me.w.z = 0; aim(me, 'x', pair.x + ux * g + rx * .05 * k - rx * .10 * D, dt); aim(me, 'z', pair.z + uz * g + rz * .05 * k - rz * .10 * D, dt); aim(me, 'yaw', pair.a + PI, dt);
    const dl = ((pair.to - PI - (pair.a + PI)) % TAU + TAU * 1.5) % TAU - PI, eyes_ = -clamp(dl, -1.05, 1.05), her_ = Math.max(D * .9, ss(.2, .8, pair.close));
    Object.assign(want, { drop: .035 * (1 - up) - .60 * L + .13 * D, hip: .02 * tilt, hipz: -.05 * k - .10 * D, bend: .10 * k * tilt + .20 * D, arch: .22 * k + .88 * D + .20 * L, twist: .10, hy: mix(-1.05 * k, eyes_, her_), hp: .10 * k + .30 * D + .20 * L, hr: -.24 * k, rx: mix(.46, .62, L) - .10 * D, ry: mix(-.16, .44, L) + .74 * D, rz: mix(-.32, .06, L) + .34 * D, lx: -.30, ly: .10, lz: -.42, sr: .3 * Math.max(L, D), sl: .2 });
    Object.assign(yo.w, { drop: .05 * (1 - up) +   .02 + .16 * D, hip: 0, hipz: .03 * k + .06 * D, bend: -.07 * k * tilt - .10 * D, arch: .05 * k - .40 * D + .05 * L, twist: 0, hy: .45 * k * (1 - D) * (1 - L), hp: .02 - .42 * D + .42 * L, hr: .10 * k, rx: .3, ry: -.2, rz: -.3, lx: -.3, ly: -.1, lz: -.4, sr: 0, sl: O });
    if (!b) return; if (tw < 1) { q.spin = -2 * TAU * soft(clamp((tw - .12) / .70)); if (O > .01) put(O, { arch: .08, bend: 0, twist: 0, hy: 0, hp: .12, hr: 0, lx: -.46, ly: -.30, lz: -.06, drop: -.045, sr: 1 }); } else if (q.spin) q.spin = 0;
    let J = [pair.x - rx * mix(.40, .60, k) + ux * .03, mix(1.24, 1.50, k) - .30 * D, pair.z - rz * mix(.40, .60, k) + uz * .03], S1 = B.S[1], S3 = B.S[3], a = me.to, _ = J = lerp(J, [q.x - ux * .17, 2.08, q.z - uz * .17], O), y = yo.to, set = (o, p, k_) => { o.p = o.k > .001 ? lerp(o.p, p, 1 - Math.exp(-dt * 16)) : p; o.k += (k_ - o.k) * (1 - Math.exp(-dt * 7)); };
    set(a.R, J, (1 - ss(.25, .7, Math.max(L, D))) * ss(0, .3, pair.t)); set(a.L, add(add(b.R.sh, [0, 1, 0], .055), b.S[3].F[2], .03), k * (1 - ss(0, .3, O))); set(y.L, L > .3 ? out(S1.F, S1.o, .11, .05, -.02) : D > .35 ? out(S1.F, S1.o, .13, -.10, .02) : [J[0] - ux * .13 * O, J[1] - .09 * O, J[2] - uz * .13 * O], ss(0, .3, pair.t)); if (yo.tuck > 0) set(y.R, out(B.face, B.top, .10, .15, .06), yo.tuck); else set(y.R, L > .3 ? out(S1.F, S1.o, -.11, .05, .02) : out(S3.F, S3.o, -.03, -.03, .135), k * (1 - ss(0, .3, O))); }
  function direct(dt, s) { let A = at(); mine = s.auto > .5 ? 0 : mine + dt; const seat = again() ? 0 : 1;
    if (act === 'alone') { if (((s.auto > .9 && A > 14) || A > 23) && !said.fan && !again()) { said.fan = 1; stare = T; doing.length = 0; q.spin = q.spot = 0; } if (T - stare < 12) { mine = Math.max(mine, 0); if (doing.length) doing.length = 0, q.spin = q.spot = 0; } if (A > (again() ? .1 : mine > 6 ? 40 : 29) && T - stare > 12 || asked) { asked = 0; on('sat'); } }
    else if (act === 'sat') { sig[2] = Math.min(1, sig[2] + dt / .9); if (A > 4.2) once('sit', () => tell("Sit up straight.", "You've had your hair cut.")); sig[4] = ss(6.2, 7.0, A); if (again() && s.auto > .9 && A > 9 && !said.fan) { said.fan = 1; stare = T; } if (T - stare < 12 && doing.length) doing.length = 0, q.spin = q.spot = 0; if ((A > (mine > 6 ? 27 : 17) * (again() ? 1.35 : 1) && T - stare > 12) || (asked && A > 2)) { asked = 0; on('asks'); doing.length = 0; } }
    else if (act === 'asks') { sig[4] = 1; if (A > 4) once('ask', () => tell("She's asked twice now.", "She remembers your feet.")); if (asked || (s.tap && A > 1.6 && T - blink.w > .3) || A > (mine > 3 ? 15 : 8.6)) { asked = 0; on('up'); pair.t = 0; } }
    // where you both are
    A = at();
    if (act !== 'up' && act !== 'waltz' && act !== 'off') { yo.sit = 1; sitting(dt, s); near = 0; return; }
    const calm = C.calm;
    if (act === 'up') { const st = ss(.70, 1.85, A); yo.sit = 1 - st; yo.rose = ss(.9, 1.6, A); chair[0] = -.95 * ss(1.0, 2.2, A); chair[1] = .55 * ss(1.0, 2.2, A); lid.value = A < .30 ? ss(0, .24, A) : 0; if (A < .55) { sitting(dt, s); asking(dt, 1); return; }
      if (!pair.go) { pair.go = 1; yo.pv = {}; me.pv = {}; const hx = EYE.x + Math.sin(EYE.th) * .42, hz = EYE.z - Math.cos(EYE.th) * .42, dx = q.x - hx, dz = q.z - hz; pair.hx = hx; pair.hz = hz; pair.sx = q.x; pair.sz = q.z; pair.g0 = Math.hypot(dx, dz); pair.a = Math.atan2(-dx, -dz); }
      const m = soft(clamp((A - 1.5) / 1.9)), g = mix(pair.g0, .47, m), ux = -Math.sin(pair.a), uz = -Math.cos(pair.a); pair.t += dt; pair.g = g; pair.x = mix((pair.hx + pair.sx) / 2, pair.sx - ux * .15, m); pair.z = mix((pair.hz + pair.sz) / 2, pair.sz - uz * .15, m); yo.walk = 1; near = m; yo.tuck = hump(clamp((A - 2.6) / 1.9), .35, .72); if (A > 3.75) yo.gave = 1; together(dt, s, ss(3.0, 4.6, A)); { const st1 = yo.B; if (st < 1) { yo.w.drop = mix(.575, .03, st); yo.w.arch += -.45 * Math.sin(st * PI); } }
      if (A > 4.6) { on('waltz'); yo.walk = 0; yo.tuck = 0; pair.tx = pair.x; } return; }
    // round they go. Low, and he dips her. High, and he picks her up
    const off = act === 'off', k = s.auto, c = C.cam, h = Math.tan(c.fov * PI / 360), far = c.position.z, bars = A / LAG / 3, aut = [.55 * Math.sin(A * .33), 0]; let py = mix(keys ? -s.y * 1.2 : s.py, 0, k), px = mix(clamp(keys ? s.x * 1.2 : s.px, -1, 1), 0, k);
    const show = (a, b) => hump(clamp((bars - a) / b), .3, .6); if (k > .9 && !off && !said.tw && bars > 1.55) { said.tw = 1; twirl = T; } const lift = off ? 0 : Math.max(ss(.30, .80, py), k * show(4.0, 2.2)), dip = off ? 0 : Math.max(ss(-.30, -.85, py), k * show(7.1, 2.3)); pair.lift += (lift - pair.lift) * (1 - Math.exp(-dt * 3.2)); pair.dip += (dip - pair.dip) * (1 - Math.exp(-dt * 3.2));
    const w = (calm ? .5 : 1.2566) * (1 + .22 * Math.sin(T / LAG / 3 * TAU)) * (1 - .92 * pair.dip) * ss(0, 2.5, A + (off ? 9 : 0)); // for a few bars we go right up to them, and they turn so you can see her face
    const b_ = bars % 13, near_ = off ? 0 : ss(5.7, 6.7, b_) * (1 - ss(9.0, 9.9, b_)); pair.close += clamp(near_ - pair.close, -dt * .8, dt * .8); { const e = 1 - Math.exp(-dt * 1.8); pair.cx += (pair.x - pair.cx) * e; pair.cz += (pair.z - pair.cz) * e; pair.to = Math.atan2(c.position.x - pair.x, c.position.z - pair.z); }
    const see = ss(.05, .5, pair.close), hold_ = Math.max(dip, pair.dip * .9, see), want_ = mix(-1.50, -1.72, Math.max(dip, pair.dip)) + pair.to; let turn_ = (want_ - pair.a) % TAU; if (turn_ > PI) turn_ -= TAU; if (turn_ < -PI) turn_ += TAU; if (see > 0 && pair.close < .6 && turn_ < -1.2) turn_ += TAU; const face_ = turn_ * mix(3.2, 1.7, see); pair.w += (mix(w, clamp(face_, -2, 2), hold_) - pair.w) * (1 - Math.exp(-dt * 5)); pair.a += pair.w * dt;
    const wx = narrow() ? .22 : 1.15, X = off ? 0 : clamp(mix(px * wx + .1, aut[0], k), -wx, wx), Z = off ? 0 : mix(.25 + .45 * Math.sin(A * .5), .35 + .45 * Math.sin(A * .41 + .6), k); const go = (v, x, t) => { const f = clamp((t - x) * 1.5, -1.15, 1.15); return v + (f - v) * (1 - Math.exp(-dt * 2.2)); }; pair.vx = go(pair.vx, pair.x, X); pair.vz = go(pair.vz, pair.z, Z); pair.x += pair.vx * dt; pair.z += pair.vz * dt; pair.g = mix(.47, .38, pair.lift) - .04 * pair.dip; near = 1; together(dt, s, 1);
    if (act === 'waltz' && (A > (mine > 8 ? 60 : 27) || (asked && A > 4))) { asked = 0; on('off'); }
    if (off && A > 17.5) once('go', () => C.go(null)); }
  // blinking, looking about, eyes opening, the light going
  function small(dt, s) { blink.next -= dt; if (blink.next < 0) { blink.next = 2.2 + 4 * hash(T); blink.t = .20; } blink.t -= dt; const wk = clamp((T - blink.w) / .7); sig[3] = wk < 1 ? -Math.sin(PI * Math.sqrt(wk)) : blink.t > 0 ? 1 - .95 * Math.sin(PI * blink.t / .20) : 1; const e = 1 - Math.exp(-dt * 9); sig[5] += ((act === 'asks' ? mix(clamp(s.px * 1.2, -1, 1) * .8, -.2, s.auto) : .5 * Math.sin(T * .7)) - sig[5]) * e; sig[6] += ((act === 'asks' ? mix(clamp(s.py, -1, 1), -.4, s.auto) : 0) - sig[6]) * e;
    const o = T - stare; sig[0] = o < 12 ? ss(1.6, 3.6, o) * (1 - ss(8.6, 10, o)) : 0; const show = !out_() && act !== 'asks' ? 1 : 0; fan.k += ((o > .55 && o < 10.6 ? show : 0) - fan.k) * (1 - Math.exp(-dt * (o > 10 ? 2.2 : 3))); fan.up = ss(.9, 3.0, o) * (1 - .8 * ss(8.8, 10.6, o)); fan.turn = o < 12 ? show * ss(0, .5, o) * (1 - ss(10.4, 11.6, o)) : 0; if (dark && T - dark > 14) light(); sig[1] += ((dark ? 0 : 1) - sig[1]) * (1 - Math.exp(-dt * (dark ? 14 : 5))); u.uNight.value += ((dark ? 1 : 0) - u.uNight.value) * (1 - Math.exp(-dt * (dark ? 7 : 3)));
    swirl *= Math.exp(-dt * .55); u.uRoll.value += (.012 + swirl) * dt; for (const r of u.uRip.value) if (r.w > 0) { r.z += dt; if (r.z > 9) r.w = 0; } }
  let hx = null; function hear(dt, s) { // how high her hand is, and how much it's moving. And if the band's playing, keep time with it
    const w = lerp(B.R.w, B.L.w, B.L.w[1] > B.R.w[1] ? 1 : 0), v = hx ? Math.min(2, len(sub(w, hx)) / dt) : 0; hx = w; hum.y += (clamp((w[1] - 1.45) / .62, -1, 1) - hum.y) * (1 - Math.exp(-dt * 12)); hum.v += (v - hum.v) * (1 - Math.exp(-dt * 5)); hum.act = act; }
  function tempo(dt) { const S = C.sound; if (!S?.c || !S.on || S.c.state !== 'running' || !hum.t) return dt; const b = (hum.k + (S.c.currentTime - hum.t) / hum.s) / 2, d = ((b - T / LAG) % 3 + 4.5) % 3 - 1.5; return dt * (1 + clamp(d * .12, -.07, .07)); }
  function light() { if (T - lit < .9) return; lit = T; if (dark) { dark = 0; C.sound.strike(); } else { dark = T; C.sound.snuff(); } }
  let rip = 0, lit = -9; const at_ = V();
  const things = () => { const o = out_(), L = []; if (!B) return L; const hit = (p, r, f, last = 0) => L.push({ p: at_.clone().set(...p), r, f, last, quiet: 1 }), seat = act === 'alone';
    hit(out(B.face, B.top, 0, .12, 0), .17, () => { if (act === 'asks') blink.w = T; else if (o) twirl = T - twirl > 4.3 * LAG ? T : twirl; else move('look', 1); });
    hit(lerp(B.S[1].o, B.S[3].o, .4), .34, () => { if (o) twirl = T - twirl > 4.3 * LAG ? T : twirl; else if (act === 'asks') asked = 1; else move('turn'); }); hit(add(B.hips, [0, 1, 0], -.35), .30, () => { if (o) twirl = T - twirl > 4.3 * LAG ? T : twirl; else if (act === 'asks') asked = 1; else move('bow'); });
    for (const j of [SV - 4, SV - 2]) hit([skirt.p[SI(0, j) * 3], .03, skirt.p[SI(0, j) * 3 + 2]], .36, () => { if (T - stare > 12.5) stare = T; said.fan = 1; C.sound.spark(); if (act === 'alone' || act === 'sat') doing.length = 0, q.spin = q.spot = 0; });
    for (let n = 0; n < 3; n++) hit([EYE.x + EYE.c, 1.93, -n * GAP], .16, light), hit([EYE.x + EYE.c, 1.0, -n * GAP], .10, light, 1);
    for (let n = 1; n < 5; n++) { if (!o) hit([EYE.x, .75, EYE.z - n * GAP], .34, () => { if (seat) asked = 1; else if (T - flick > 3.2 * LAG) flick = T; }); hit([0, 1.2, -n * GAP], .45, () => { if (o) twirl = T - twirl > 4.3 * LAG ? T : twirl; else if (act === 'asks') blink.w = T; else move(n % 2 ? 'bow' : 'turn'); }, 1); } return L; };
  function poke(h) { if (act === 'off' && at() > 11) { C.go(null); return true; } const d = h.d, sky_ = d.x * u.uAxis.value.x + d.y * u.uAxis.value.y + d.z * u.uAxis.value.z > u.uDark.value; if (sky_) { swirl = (C.calm ? .25 : .75) * (h.x < 0 ? -1 : 1); C.sound.whoosh(.7); } else { const o = u.uEye.value, t = -o.y / d.y; u.uRip.value[rip = (rip + 1) % 3].set(o.x + d.x * t, o.z + d.z * t, 0, 1); } return true; }
  const lean = [0, 0], narrow = () => C.cam.aspect < 1;

  // ---- where you're looking from
  const eye = { p: [0, 0, 0], th: 0, tilt: 0, curl: 0 }, R_END = 5.4;
  function look() { const A = at(); let x = EYE.x + lean[0] * .10, y = EYE.y + .012 * lean[1], z = EYE.z, th = EYE.th, tilt = 0, curl = 0; const dx = Math.sin(th), dz = -Math.cos(th), home = narrow() ? [EYE.x * .62, 1.15, 7.4] : [EYE.x + .62, 1.15, 5.75];
    if (act === 'up' || act === 'waltz' || act === 'off') { const a = act === 'up' ? A : 99, back = 1.55 * soft(clamp((a - .22) / 2.1)); x += -dx * back; z += -dz * back; const h = act === 'up' ? 0 : act === 'waltz' ? soft(clamp(A / 7)) : 1; x = mix(x, home[0], h); y = mix(y, home[1], h); z = mix(z, home[2], h); }
    if (act === 'off') { const e = clamp(A / 11.5), k = e * e * (3 - 2 * e), D = home[2] * Math.pow((narrow() ? 46 : 30) / home[2], k); curl = Math.pow(k, 4) / R_END; z = D; x = mix(x, 0, ss(0, .8, k)); th = mix(th, 0, ss(0, .8, k)); y = mix(1.15, -1.0, ss(.6, 1, k)); tilt = -Math.atan(3.4 / D) * ss(.45, 1, k); }
    if (pair.close > .001 && out_()) { const c = soft(pair.close), D = narrow() ? 4.7 : 3.05, asp = C.cam.aspect; x = mix(x, pair.cx - D * Math.tan(th + Math.atan((narrow() ? -.14 - .28 * pair.dip : .10 - .06 * pair.dip) * asp * .325)), c); z = mix(z, pair.cz + D, c); y = mix(y, 1.2, c); }
    eye.p[0] = x; eye.p[1] = y; eye.p[2] = z; eye.th = th; eye.tilt = tilt; eye.curl = curl; }
  function bend_(cam) { // how much of the sky the hole takes up from here, and what that does to the stars
    const curl = eye.curl; u.uCurl.value = curl; let ax = V(0, 1, 0), th = PI / 2; if (curl > 1e-7) { const R_ = 1 / curl; ax.set(cam.x, cam.y + R_, cam.z); const D = ax.length(); ax.multiplyScalar(1 / D); th = Math.asin(Math.min(1, R_ / D)); } u.uAxis.value.copy(ax); u.uDark.value = -Math.cos(th); u.uBrim.value = PI - th; const sn = Math.sin(th); let lo = 3, hi = 60; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; 5.196152 * Math.sqrt(1 - 2 / m) / m > sn ? lo = m : hi = m; } u.uRow.value = clamp(Math.log(lo / 3) / Math.log(15) * (NR - 1), 0, NR - 1.001);
    const zz = V(0, 0, 1).addScaledVector(ax, -ax.z).normalize(), xx = V().crossVectors(ax, zz); u.uTip.value.set(xx.x, ax.x, zz.x, xx.y, ax.y, zz.y, xx.z, ax.z, zz.z); }

  // ---- what she's done lately. The light takes one beat to go round, so the next one along is her one beat ago
  const GAP = 5.4, SR = 30, HN = Math.ceil(N * LAG * SR) + 4, F4 = SN * 4, tape = new Float32Array(HN * F4), NSG = 8, blink = { t: 0, next: 3, w: -99 }, sig = new Float32Array(NSG), tsig = new Float32Array(HN * NSG), gone = Array.from({ length: NC }, () => new Float32Array(NSG)), when = new Float64Array(HN).fill(-1), now = new Float32Array(W * 2 * 4); let head = -1;
  function record() { draw(B, now); if (head < 0 || T - when[head] >= 1 / SR - 1e-4) { head = (head + 1) % HN; when[head] = T; tape.set(now.subarray(0, F4), head * F4); tsig.set(sig, head * NSG); } }
  function recall(n, row) { // her as she was n beats ago
    if (!n) { pts.set(now.subarray(0, F4), 0); gone[0].set(sig); return true; } const t = T - n * LAG; if (t < 0) return false; let k = head - Math.floor((T - t) * SR) - 1; k = ((k % HN) + HN) % HN; for (let g = 0; g < 6; g++) { const m = (k + 1) % HN; if (when[m] < 0 || k === head) break; if (when[m] < t) k = m; else break; } for (let g = 0; g < 6 && when[k] > t; g++) k = (k + HN - 1) % HN; const m = (k + 1) % HN, f = clamp((t - when[k]) / Math.max(1e-6, when[m] - when[k])), a = k * F4, b = m * F4, o = n * W * 2 * 4; for (let i = 0; i < F4; i++) pts[o + i] = tape[a + i] + (tape[b + i] - tape[a + i]) * f; for (let i = 0; i < NSG; i++) gone[n][i] = mix(tsig[k * NSG + i], tsig[m * NSG + i], f); return true; }
  const cam_ = new THREE.PerspectiveCamera();
  function line() { const off = act === 'off' ? at() : -1, A = [[], [], []], Y = [[], [], []]; // who's where, how finely to draw them, and how far they've unfolded
    for (let n = 0; n < N; n++) { if (!recall(n)) continue; let w = ss(0, .8, T - n * LAG), x = 0, y = 0; if (off >= 0 && n) w *= 1 - ss(0, .9, off - (N - n) * (3.2 / N)); if (off > 9.5 && n === 1) { w = -.42 * ss(9.5, 11.5, off); y = -2 / Math.max(1e-6, eye.curl) - 1.15 + 1.15 * w; } if (Math.abs(w) < .004) continue; const l = off > 4 ? (n ? 2 : 1) : low ? (n ? 2 : 1) : n === 0 ? 0 : n < 3 ? 1 : 2; A[l].push(n); u.uAt.value[n].set(x, y, w < 0 ? 0 : -n * GAP, w); u.uLook.value[n] = gone[n][0]; u.uBlink.value[n] = gone[n][3]; u.uGaze.value[n].set(gone[n][5], gone[n][6]); const p = w < 0 ? 1 : gone[n][2]; uY.uAt.value[n].set(x, y, w < 0 ? 0 : -n * GAP, w * p); if (p > .004 && !(n === 0 && !out_())) Y[l].push(n); }
    const fill = (m, L, sides) => { const a = m.geometry.attributes.aI; let c = 0; for (const n of L) for (const k of sides) { a.array[c * 2] = n; a.array[c * 2 + 1] = k; c++; } a.needsUpdate = true; m.geometry.instanceCount = c; m.visible = c > 0; }; for (let l = 0; l < 3; l++) { fill(hers[l], A[l], [0, 1, -1]); fill(yours[l], Y[l], [0, 1, -1]); fill(fines[2 - l], A[l].slice().reverse(), [0]); } }
  const out_ = () => (act === 'up' && at() > .28) || act === 'waltz' || act === 'off', eyes = new THREE.PerspectiveCamera();
  return { own: true, show: 130, skirt, silks, where: () => act,
    enter(first) { sit(); doing.length = 0; T = 0; act = 'alone'; t0 = 0; mine = 0; asked = 0; said = {}; flick = twirl = stare = -99; swirl = dark = 0; u.uNight.value = 0; lid.value = 0; blink.w = -99; for (const r of u.uRip.value) r.w = 0; sig.fill(0); sig[1] = sig[3] = 1; hum.log.length = 0; chair[0] = chair[1] = 0; near = 0; yo.q = REST(); yo.v = {}; yo.pv = {}; me.pv = {}; yo.wag = { R: [0, 0, 0], L: [0, 0, 0] }; yo.feet = { R: null, L: null }; yo.sit = 1; yo.rose = 0; yo.gave = 0; yo.tuck = 0; yo.walk = 0; yo.last = 0; me.to.R.k = me.to.L.k = 0; Object.assign(pair, { x: 0, z: 0, a: 0, g: 1, w: 0, dip: 0, lift: 0, vx: 0, vz: 0, go: 0, t: 0, close: 0, cx: 0, cz: 0, to: 0 }); yo.B = null; u.uSwap.value = again() ? 1 : 0; settle(); sitting(.1, { px: 0, py: 0, auto: 1 }); for (const k of KEYS) yo.q[k] = yo.w[k]; yo.B = pose(0, yo); sitting(.1, { px: 0, py: 0, auto: 1 }); yo.B = pose(0, yo); step2(0); head = -1; when.fill(-1); record(); },
    step(dt, hero, t, s) { dt = Math.max(tempo(dt), 1 / 240); T += dt; which(s); if (act !== 'up' && !out_()) { steer(dt, s); { const f = fan.turn || 0; reach(point[0] * (1 - 2 * ss(.3, .7, f)), point[1]); dance(dt); if (f > 0) put(f, { yaw: PI - .30 + .10 * want.rx, x: narrow() ? -.18 : .10, z: narrow() ? -3.1 : -.35, twist: .1 * want.rx, hy: want.hy * .5, drop: .02 }); } if (act === 'asks') asking(dt, ss(0, 1.6, at())); } small(dt, s); direct(dt, s); hear(dt, s); live(dt); record(); },
    touch: things, poke,
    view(cam) { sit(); look(); cam.position.set(...eye.p); cam.up.set(0, 1, 0); cam.fov = 36; cam.lookAt(eye.p[0] + Math.sin(eye.th), eye.p[1] + Math.tan(eye.tilt), eye.p[2] - Math.cos(eye.th)); },
    shadow() { const r = I.r, s = I.u.uRes.value, cam = C.cam; if (show.width !== s.x || show.height !== s.y) show.setSize(s.x, s.y); line(); bend_(cam.position); tex.needsUpdate = true; u.uRes_.value.copy(s); u.uTan.value = 2 * Math.tan(cam.fov * PI / 360); { const k = C.steer?.auto ?? 1, X = mix(C.steer?.px ?? 0, .8 * Math.sin(T * .9), k), Y = mix(C.steer?.py ?? 0, .5 * Math.sin(T * .63), k); u.uFinger.value.set((X * .5 + .5) * s.x, (Y * .5 + .5) * s.y); } { const close = act === 'up' && at() < 2.2; eyes.fov = cam.fov; eyes.aspect = cam.aspect; eyes.near = close ? .015 : .3; eyes.far = close ? 200 : 2000; eyes.updateProjectionMatrix(); const b = yo.B; u.uIn.value = b && out_() && len(sub(eye.p, add(b.top, b.face[1], .11))) < .115 ? 1 : 0; } u.uVP.value.multiplyMatrices(eyes.projectionMatrix, cam.matrixWorldInverse); u.uIVP.value.copy(u.uVP.value).invert(); u.uEye.value.copy(cam.position); r.setRenderTarget(show); r.setClearColor(0, 1); r.render(scene, cam_); return null; } };
}
