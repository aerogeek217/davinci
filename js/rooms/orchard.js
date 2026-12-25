// A head made of whatever is in season. You start on its cheek, thinking it's an orchard.
// How old it is depends on where you stand: walk round and it ripens, rots and goes bare. Walk back and it's young.
import * as THREE from '../lib/three.module.js';
import { Build, V, rnd, curve } from '../build.js';
const PI = Math.PI, TAU = PI * 2, { sin, cos, abs, exp, pow, sqrt, hypot, min, max, atan2, floor } = Math;
const clamp = (x, a = 0, b = 1) => max(a, min(b, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, bump = (x, w) => exp(-x * x / (w * w));
export const info = { lights: 3 };
export const print = [0x14201c, 0x2f5a55, 0x7fae9a, 0xd9e3b4, 0xfff6d8];
export const band = { bpm: 72, lute: 1, pipe: 1, sparse: .5, wet: .4 };
export const says = [null, ["You again."]];
// the woodblocks change with the year: spring, summer, autumn, winter
const YEAR = [[0x24202c, 0x4d6a63, 0x9cbfa2, 0xf0dccb, 0xfffaf0], [0x14201c, 0x2c5c58, 0x74aa9c, 0xd6e0b6, 0xfff6d8], [0x23110f, 0x6b3423, 0xb8763a, 0xe8c27a, 0xfff0cc], [0x12161f, 0x3b4a5c, 0x8496a2, 0xcdd2cc, 0xfbfaf2]];

// ---------------------------------------------------------------- the skull under it all
const sm = (a, b, k) => { const h = clamp(.5 + .5 * (b - a) / k); return b + (a - b) * h - k * h * (1 - h); }, cut = (a, b, k) => -sm(-a, b, k);
const ell = (x, y, z, cx, cy, cz, rx, ry, rz) => { const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, k0 = sqrt(a * a + b * b + c * c), k1 = sqrt(a * a / (rx * rx) + b * b / (ry * ry) + c * c / (rz * rz)); return k0 * (k0 - 1) / (k1 || 1e-6); };
const cap = (x, y, z, ax, ay, az, bx, by, bz, r0, r1) => { const ux = bx - ax, uy = by - ay, uz = bz - az, h = clamp(((x - ax) * ux + (y - ay) * uy + (z - az) * uz) / (ux * ux + uy * uy + uz * uz)); return hypot(x - ax - ux * h, y - ay - uy * h, z - az - uz * h) - mix(r0, r1, h); };
const EYE = [14.5, 4, 23.5], ER = 10;
function skull(x, y, z, fat = 0) {
  const ax = abs(x); let d = ell(x, y, z, 0, 15, -8, 32, 35, 36); d = sm(d, ell(x, y, z, 0, -10, 6, 25, 34, 26), 8); d = sm(d, ell(x, y, z, 0, -37, 18, 11, 9, 10), 7);
  d = sm(d, ell(ax, y, z, 19, -5, 20, 9, 7, 9), 6); d = sm(d, cap(ax, y, z, 3, 12, 33, 23, 17, 23, 5.5, 5), 5);
  if (fat > 0) { d = sm(d, ell(ax, y, z, 18, -14, 21, 13 * fat, 12 * fat, 12 * fat), 5); d = sm(d, ell(ax, y, z, 17, -29, 11, 12 * fat, 11 * fat, 12 * fat), 6); }
  d = sm(d, cap(x, y, z, 0, 8, 32, 0, -9, 38, 4, 6), 4); d = cut(d, ell(ax, y, z, 14.5, 4, 36, 11, 8.5, 12), 3); d = cut(d, ell(x, y, z, 0, -24, 38, 11, 3.4, 14), 2);
  return sm(d, cap(x, y, z, 0, -30, -8, 0, -96, -12, 18, 24), 8);
}
const nrm = (p, fat, o = V()) => { const e = .4, f = (x, y, z) => skull(p.x + x, p.y + y, p.z + z, fat); return o.set(f(e, 0, 0) - f(-e, 0, 0), f(0, e, 0) - f(0, -e, 0), f(0, 0, e) - f(0, 0, -e)).normalize(); };
// walk in along a line until you touch it
function hit(o, d, fat, L = 130) { let t = 0; for (let i = 0; i < 70 && t < L; i++) { const s = skull(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t, fat); if (s < .03) break; t += max(.04, s * .85); } return o.clone().addScaledVector(d, t); }
const front = (x, y, fat = 1) => { const p = hit(V(x, y, 90), V(0, 0, -1), fat); return { p, n: nrm(p, fat) }; };
const outward = (az, el, fat = 1) => { const d = V(sin(az) * cos(el), sin(el), cos(az) * cos(el)), p = hit(d.clone().multiplyScalar(95).add(V(0, -2, -2)), d.clone().negate(), fat); return { p, n: nrm(p, fat) }; };
const nz3 = (x, y, z) => { const h = (a, b, c) => rnd(a * 1.31 + b * 57.7 + c * 113.3), i = floor(x), j = floor(y), k = floor(z), f = t => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k); return mix(mix(mix(h(i, j, k), h(i + 1, j, k), u), mix(h(i, j + 1, k), h(i + 1, j + 1, k), u), v), mix(mix(h(i, j, k + 1), h(i + 1, j, k + 1), u), mix(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), u), v), w); };

// ---------------------------------------------------------------- things that grow. Stalk end up, about one unit across.
const ball = (b, kind, nu, nv, f, w = 0) => { b.w = w; b.as(kind).sheet((u, v) => f(-u * TAU, (.012 + .976 * v) * PI), nu, nv); b.w = 0; };
const round = (b, w, nu, nv, prof) => ball(b, 120, nu, nv, (a, p) => { const [r, y] = prof(a, p, sin(p), cos(p)); return V(cos(a) * r, y, sin(a) * r); }, w);
const wrapA = a => atan2(sin(a), cos(a));
const stalk = (b, pts, r = .05, seg = 6) => { b.w = 0; b.as(123).tube(curve(pts.map(p => V(...p)), 8), t => r * (1 + .5 * bump(t - 1, .15) + .4 * bump(t, .12)), { seg, lump: .15 }); };
const SHAPE = {
  peach: (a, p, s, c) => { const d = wrapA(a), cr = bump(d, .16) * (.05 + .13 * max(0, c + .5)); return [s * 1.02 * (1 - cr), c * .93 - .26 * exp(-p * p / .10) - .05 * exp(-pow(PI - p, 2) / .02)]; },
  apple: (a, p, s, c) => [s * (1.03 + .07 * c) * (1 + .035 * cos(a * 5) * (1 - c) * .5), c * .88 - .44 * exp(-p * p / .13) + .24 * exp(-pow(PI - p, 2) / .10)],
  plum: (a, p, s, c) => [s * .86 * (1 - .07 * bump(wrapA(a), .12)), c * 1.12 - .06 * exp(-p * p / .05)],
  cherry: (a, p, s, c) => [s, c * .93 - .26 * exp(-p * p / .06)],
  pumpkin: (a, p, s, c) => { const rb = pow(abs(cos(a * 5.5)), .55); return [s * 1.22 * (.86 + .14 * rb), c * (.72 + .05 * rb) - .30 * exp(-p * p / .16) + .10 * exp(-pow(PI - p, 2) / .16)]; },
  pear: (a, p, s, c) => { const t = p / PI, r = s * mix(.42, 1.06, ss(.15, .72, t)); return [r * (1 + .03 * cos(a * 3 + 1)), mix(1.75, -1, pow(t, .92)) - .10 * exp(-p * p / .05) + .12 * exp(-pow(PI - p, 2) / .06)]; },
  onion: (a, p, s, c) => { const t = p / PI; return [pow(s, 1.0) * mix(.55, 1.05, ss(.05, .5, t)) * (1 - .35 * ss(.75, 1, t)), c * .92 + .35 * exp(-p * p / .05) - .22 * exp(-pow(PI - p, 2) / .02)]; },
};
const SPEC = q => {
  const n = k => max(6, Math.round(k * (q < .8 ? .62 : 1))), one = f => { const b = new Build(); f(b); return b.done(); }, S = {};
  const leaf = (b, w, nu, nv, f) => { b.w = w; b.as(121).sheet(f, nu, nv); b.w = 0; };
  S.peach = one(b => { round(b, 0, n(44), n(30), SHAPE.peach); stalk(b, [[0, .64, 0], [.02, .78, .01], [.07, .92, .02]], .055); });
  S.peachlet = one(b => round(b, 0, n(20), n(14), SHAPE.peach));
  S.apple = one(b => { round(b, 1, n(24), n(18), SHAPE.apple); stalk(b, [[0, .4, 0], [.03, .75, 0], [.12, 1.08, .04]], .035, 5); });
  S.plum = one(b => { round(b, 2, n(18), n(14), SHAPE.plum); stalk(b, [[0, 1, 0], [.02, 1.2, 0], [.08, 1.42, .04]], .03, 4); });
  S.cherry = one(b => { round(b, 4, n(18), n(13), SHAPE.cherry); stalk(b, [[0, .62, 0], [.05, 1.4, 0], [.35, 2.5, .1]], .035, 4); });
  S.pumpkin = one(b => { round(b, 5, n(66), n(22), SHAPE.pumpkin); stalk(b, [[0, .3, 0], [.03, .62, 0], [.18, .95, .05]], .13, 7); });
  S.pear = one(b => { round(b, 3, n(26), n(24), SHAPE.pear); stalk(b, [[0, 1.6, 0], [.02, 1.85, 0], [.14, 2.15, .04]], .045, 5); });
  S.onion = one(b => { round(b, 6, n(24), n(18), SHAPE.onion); for (let i = 0; i < 9; i++) { const a = i * 2.4; b.as(123).tube([V(cos(a) * .05, -1, sin(a) * .05), V(cos(a) * .2, -1.2, sin(a) * .2), V(cos(a) * .42, -1.32 - .1 * rnd(i), sin(a) * .42)], .014, { seg: 3, cap: false }); } });
  // a nose for every quarter
  S.nose = one(b => { round(b, 3, n(72), n(56), (a, p, s, c) => { const t = p / PI, r = s * mix(.50, 1.18, ss(.20, .74, t)) * (1 + .05 * sin(a * 2 + t * 5) + .05 * cos(a * 3 - 1) * t), kn = .045 * nz3(cos(a) * 3 + 7, t * 7, sin(a) * 3 + 3); return [r * (1 + kn), mix(2.05, -1, pow(t, .95))]; }); stalk(b, [[0, 1.95, 0], [.02, 2.3, .02], [.16, 2.75, .10]], .09, 8); });
  // spears
  S.asparagus = one(b => { b.w = 0; b.as(123).sheet((u, v) => { const a = -u * TAU, r = .30 * (1 - .25 * v) * (v > .93 ? 1 - .5 * ((v - .93) / .07) : 1); return V(cos(a) * r, v * 3.3, sin(a) * r); }, n(12), 8); const sc = (y, a, h, w, o) => { b.w = 1; b.as(123).sheet((u, v) => { const x = (u - .5) * 2, ww = w * pow(1 - v, .6) * (1 - .1 * v) + .004, r = o * (1 - .55 * v * v) + .05 * v * (1 - v), aa = a + x * ww; return V(cos(aa) * r, y + v * h, sin(aa) * r); }, 4, 4); b.w = 0; }; for (let i = 0; i < 6; i++) sc(.35 + i * .42, i * 2.4, .34, .55, .315 - .012 * i); for (let i = 0; i < 16; i++) { const t = i / 16; sc(2.75 + t * 1.05, i * 2.4, .55 - .22 * t, .95, .30 * pow(1 - t, .55) + .03); } });
  S.wheat = one(b => { b.w = 2; b.as(127).tube(curve([V(0, -2.6, 0), V(.05, -1, .04), V(0, 0, 0), V(.05, 2.2, .05)], 8), .045, { seg: 4 }); for (let i = 0; i < 16; i++) { const y = i * .14, sd = i % 2 ? 1 : -1, k = 1 - .35 * i / 16; ball(b, 127, 6, 5, (a, p) => { const s = sin(p) * .15 * k, c = cos(p) * .24 * k; return V(sd * (.13 * k + c * .35) + cos(a) * s, y + c, sin(a) * s * .9); }, 0); b.w = 1; b.as(127).tube([V(sd * .2 * k, y + .15, 0), V(sd * .42 * k, y + .9, .06 * sin(i * 7)), V(sd * .5 * k, y + 1.7, .16 * sin(i * 7))], t => .018 * (1 - .8 * t), { seg: 3, cap: false }); } b.w = 0; });
  // spring onions: white bulb, long green tail. A moustache.
  S.scallion = one(b => { b.w = 2; b.as(123).sheet((u, v) => { const a = -u * TAU, r = .30 * bump(v - .045, .06) + .20 * (1 - ss(.55, 1, v)) * ss(0, .04, v) + .02, y = v * 4.2; return V(cos(a) * r, y, sin(a) * r); }, n(14), 26); b.w = 0; for (let i = 0; i < 5; i++) { const a = i * 1.35 + .4, L = 3.6 + 2 * rnd(i + 3); b.w = 7; b.as(121).sheet((u, v) => { const x = (u - .5) * .42 * (1 - .75 * v), t = v * L; return V(cos(a) * (.08 + t * .16 + .02 * t * t) - sin(a) * x, 3.6 + t - .06 * t * t * (1 + rnd(i)), sin(a) * (.08 + t * .16) + cos(a) * x - abs(x) * .4); }, 2, 9); b.w = 0; } for (let i = 0; i < 14; i++) { const a = i * 2.4, r = .12 + .3 * rnd(i); b.as(123).tube([V(cos(a) * .1, .06, sin(a) * .1), V(cos(a) * r * .8, -.22, sin(a) * r * .8), V(cos(a) * r * 1.4, -.55 - .3 * rnd(i + 5), sin(a) * r * 1.4)], .018, { seg: 3, cap: false }); } });
  // hot peppers: lips
  S.pepper = one(b => { ball(b, 120, n(20), n(30), (a, p) => { const t = p / PI, r = pow(sin(p), .6) * .42 * (1 - .55 * t) * (1 + .06 * cos(a * 3)), y = mix(1.9, -1.9, t); return V(cos(a) * r, y, sin(a) * r + .24 * (y * y / 3.6) - .3); }, 4); b.w = 0; b.as(123).tube(curve([V(0, 1.8, .55), V(0, 2.1, .66), V(.1, 2.6, 1.0)], 8), t => .16 * (1 - .6 * t), { seg: 7 }); });
  S.clove = one(b => ball(b, 120, n(12), n(12), (a, p) => { const t = p / PI, r = pow(sin(p), .8) * mix(.25, .62, ss(.1, .7, t)); return V(cos(a) * r * (1 - .25 * max(0, sin(a))), mix(1.3, -.8, t), sin(a) * r * .8); }, 6));
  S.pod = one(b => { ball(b, 120, n(12), n(24), (a, p) => { const t = p / PI, r = pow(sin(p), .5) * .34 * (1 + .10 * abs(sin(t * PI * 7))); return V(cos(a) * r * .75, mix(2.1, -2.1, t), sin(a) * r + .16 * (pow(t * 2 - 1, 2)) * 2); }, 7); stalk(b, [[0, 2.0, .3], [0, 2.3, .36], [.1, 2.6, .5]], .06, 5); });
  // leaves
  S.leaf = one(b => leaf(b, 0, 6, 12, (u, v) => { const x = (u - .5) * 2, w = .46 * pow(sin(PI * pow(v * .97 + .015, .8)), .85) * (1 + .05 * sin(v * 50)); return V(x * w, v * 2, .20 * sin(v * 2.4) - .16 * abs(x) * sin(v * PI) - .35 * v * v); }));
  S.vine = one(b => { leaf(b, 1, 48, 4, (u, v) => { const a = (u - .5) * 5.9, lo = pow(abs(cos(a * 1.22)), .8), r = (.62 + .52 * lo * (1 - .10 * abs(a)) + .05 * abs(sin(a * 13))) * v; return V(sin(a) * r, .1 + cos(a) * r, .14 * sin(a * 2.44) * v - .22 * v * v); }); const k = b.t; for (let i = 0, j = 0; i < k.length; i += 2, j += 3) { k[i] = b.p[j] * .5 + .5; k[i + 1] = (b.p[j + 1] + 1) * .4; } b.w = 0; b.as(123).tube(curve([V(0, .1, 0), V(0, -.4, -.1), V(.1, -.9, -.4)], 5), .03, { seg: 4 }); });
  S.cabbage = one(b => leaf(b, 2, n(26), n(12), (u, v) => { const x = (u - .5) * 2, w = 1.02 * pow(sin(PI * min(.96, .10 + v * .80)), .7), e = pow(max(abs(x), v * v), 3), rf = .13 * e * sin(x * 17 + v * 9) + .09 * e * sin(x * 31 - v * 13); return V(x * w, v * 2 + rf * .4, .55 * x * x * w * .8 + .10 * sin(v * 3) - .55 * v * v + rf); }));
  S.petal = one(b => leaf(b, 3, 5, 6, (u, v) => { const x = (u - .5) * 2, w = .62 * pow(sin(PI * min(.93, .06 + v * .84)), .8); return V(x * w, v * 1.6 - .12 * bump(x, .3) * v, .25 * x * x + .3 * v * v); }));
  // flowers face up the stalk
  const flower = (np, rings, f, eye) => one(b => { for (let r = 0; r < rings; r++) for (let i = 0; i < np; i++) { const A = (i + r * .5) / np * TAU + .1 * rnd(i + r * 9); b.w = 3; b.as(121).sheet((u, v) => { const [x, y, z] = f((u - .5) * 2, v, r, i); return V(cos(A) * y - sin(A) * x, z, sin(A) * y + cos(A) * x); }, 4, 4); } b.w = 0; eye(b); });
  const stam = (b, n, r, h) => { for (let i = 0; i < n; i++) { const a = i * 2.4, q = r * sqrt((i + .5) / n); b.w = 4; b.as(127).tube([V(cos(a) * q * .4, .02, sin(a) * q * .4), V(cos(a) * q, h, sin(a) * q)], t => .022 + .04 * ss(.7, 1, t), { seg: 4 }); } b.w = 0; };
  S.blossom = flower(5, 1, (x, v, r, i) => [x * .44 * pow(sin(PI * min(.92, .08 + v * .82)), .7), .08 + v * .95 - .10 * bump(x, .25) * v, .10 + .22 * v * v + .10 * x * x], b => stam(b, 14, .34, .34));
  S.daisy = flower(17, 1, (x, v, r, i) => [x * .13 * pow(sin(PI * min(.95, .15 + v * .75)), .5), .24 + v * .82, .12 + .06 * sin(i * 5) - .10 * v * v], b => ball(b, 127, 12, 6, (a, p) => V(cos(a) * sin(p) * .32, cos(p) * .20 + .1, sin(a) * sin(p) * .32), 3));
  S.rose = one(b => { for (let i = 0; i < 26; i++) { const t = i / 26, A = i * 2.4, R = .10 + .85 * pow(t, .9), H = .74 - .55 * t; b.w = 5; b.as(121).sheet((u, v) => { const x = (u - .5) * 2, sp = mix(1.25, .62, t), a = A + x * sp, r = R * (.62 + .38 * v) + .16 * t * v * v * (1 - .3 * x * x), y = H * v * (1 - .16 * x * x) - .12 + .07 * t * sin(x * 5 + i) * v; return V(cos(a) * r, y, sin(a) * r); }, 5, 4); } b.w = 0; });
  S.tulip = one(b => { for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) { const A = (i + r * .5) / 3 * TAU; b.w = 6; b.as(121).sheet((u, v) => { const x = (u - .5) * 2, w = 1.05 * pow(sin(PI * min(.97, .12 + v * .85)), .6), R = (.42 + .10 * r) * pow(sin(PI * (.12 + v * .55)), .7) + .03 * v, a = A + x * w; return V(cos(a) * R, v * 1.5 - .15 * x * x, sin(a) * R); }, 7, 8); } b.w = 0; b.as(123).tube(curve([V(0, .03, 0), V(.06, -.8, 0), V(0, -1.8, .1)], 6), .06, { seg: 5 }); });
  // berries in a bunch, hanging down from the stalk
  S.grapes = one(b => { stalk(b, [[0, .3, 0], [.02, .8, 0], [.2, 1.2, .05]], .06, 5); const N = 40; for (let i = 0; i < N; i++) { const t = (i + .5) / N, y = .25 - 2.3 * t, R = .62 * pow(1 - t, .55) * ss(-.03, .16, t) + .05, a = i * 2.4 + rnd(i) * .5, c = V(cos(a) * R, y + .1 * rnd(i + 9), sin(a) * R), r = .27 + .05 * rnd(i + 3); b.w = 0; ball(b, 122, n(11), n(8), (e, p) => V(c.x + cos(e) * sin(p) * r, c.y + cos(p) * r * 1.08, c.z + sin(e) * sin(p) * r), 0); } });
  S.mushroom = one(b => { b.w = 0; ball(b, 128, n(26), n(10), (a, p) => { const t = p / PI; const q = t < .62 ? t / .62 : 1 - (t - .62) / .38; const r = sin(min(1, q) * PI / 2) * (1 + .04 * sin(a * 3)), y = t < .62 ? .55 * cos(q * PI / 2) + .05 * sin(a * 4) * q : -.02 + .20 * (1 - q); return V(cos(a) * r, y + .55, sin(a) * r); }, 0); b.w = 1; b.as(128).tube(curve([V(.05, -1.1, 0), V(0, -.4, .03), V(0, .7, 0)], 7), t => .26 - .06 * t + .10 * bump(t, .25), { seg: n(10) }); b.w = 0; });
  S.shelf = one(b => { b.w = 2; b.as(128).sheet((u, v) => { const a = (u - .5) * PI * 1.02, r = v * (1 + .07 * sin(a * 5) + .04 * sin(a * 11)); return V(sin(a) * r, .20 * (1 - v * v) + .04 * sin(a * 7) * v, cos(a) * r); }, n(26), 7); b.as(128).sheet((u, v) => { const a = (.5 - u) * PI * 1.02, r = v * (1 + .07 * sin(a * 5) + .04 * sin(a * 11)); return V(sin(a) * r, -.16 * (1 - v) + .04 * sin(a * 7) * v - .03, cos(a) * r); }, n(26), 5); b.w = 0; });
  S.burr = one(b => { ball(b, 123, 12, 8, (a, p) => V(cos(a) * sin(p) * .8, cos(p) * .8, sin(a) * sin(p) * .8), 3); for (let i = 0; i < n(110); i++) { const y = 1 - 2 * (i + .5) / n(110), r = sqrt(1 - y * y), a = i * 2.39996 + rnd(i) * .4, d = V(cos(a) * r, y, sin(a) * r), t = V(rnd(i + 4) - .5, rnd(i + 8) - .5, rnd(i + 12) - .5).multiplyScalar(.7); b.w = 3; b.as(123).tube([d.clone().multiplyScalar(.74), d.clone().multiplyScalar(1.22).add(t.multiplyScalar(.5))], q => .055 * (1 - .9 * q), { seg: 3, cap: false }); } b.w = 0; });
  // what's left in the winter
  S.root = one(b => { const P = [], N = 14; for (let i = 0; i <= N; i++) { const t = i / N; P.push(V(.16 * sin(t * 5) * t, t * 4, .13 * sin(t * 7 + 1) * t)); } b.as(124).tube(P, t => .30 * pow(1 - t, .8) * (1 + .15 * sin(t * 40)) + .012, { seg: 7, lump: .25 }); for (let k = 0; k < 5; k++) { const t0 = .25 + k * .14, o = P[Math.round(t0 * N)], a = k * 2.4; b.as(124).tube(curve([o, o.clone().add(V(cos(a) * .35, .5, sin(a) * .35)), o.clone().add(V(cos(a) * .5, 1.3, sin(a) * .55))], 6), t => .08 * (1 - t0 * .5) * (1 - t) + .008, { seg: 4, lump: .2 }); } });
  S.branch = one(b => { const grow = (p, d, L, r, k, sd) => { const P = [p.clone()], q = p.clone(), e = d.clone(), N = 5; for (let i = 0; i < N; i++) { e.add(V(rnd(sd + i * 3) - .5, rnd(sd + i * 5 + 1) - .3, rnd(sd + i * 7 + 2) - .5).multiplyScalar(.55)).normalize(); q.addScaledVector(e, L / N); P.push(q.clone()); } b.as(124).tube(P, t => r * (1 - .45 * t) * (1 + .2 * bump(t, .1)), { seg: k > 1 ? 7 : 4, lump: .2, cap: false }); if (k > 0) for (let i = 0; i < 3; i++) { const o = P[2 + i], c = V(rnd(sd + i * 11) - .5, .3, rnd(sd + i * 13) - .5).normalize().multiplyScalar(.95).add(e).normalize(); grow(o, c, L * (.62 + .2 * rnd(sd + i)), r * .52, k - 1, sd * 1.7 + i * 17 + 3); } }; grow(V(), V(0, 1, 0), 1.7, .16, 2, 5); });
  // two eyes, their lids, and what floats in them
  S.eye = one(b => ball(b, 125, n(56), n(40), (a, p) => V(cos(a) * sin(p), sin(a) * sin(p) * -1, cos(p))));
  S.iris = one(b => { const on = (r, a, l) => { const z = sqrt(max(0, 1 - r * r)); return V(cos(a) * r, sin(a) * r, z).multiplyScalar(1 + l); }; for (let k = 0; k < 3; k++) { const N = [26, 21, 15][k], r0 = [.20, .18, .16][k], r1 = [.53, .43, .32][k]; for (let i = 0; i < N; i++) { const A = (i + k * .37) / N * TAU + .08 * rnd(i + k * 31); b.w = k; b.as(126).sheet((u, v) => { const x = (u - .5) * 2, w = PI / N * 1.35 * pow(sin(PI * min(.86, .28 + v * .6)), .6), r = mix(r0, r1 * (1 + .06 * rnd(i * 3 + k)), v) - .05 * v * abs(sin(x * PI * 1.5)); return on(r, A + x * w, .012 + k * .014 + .05 * v * (1 - v) + .02 * x * x); }, 4, 5); } } b.w = 3; b.as(126).sheet((u, v) => { const r = .205 * v + .002, a = u * TAU; return on(r, a, .05 + .055 * sqrt(1 - v * v * .98)); }, n(34), 10); b.w = 0; });
  const lid = up => one(b => { b.w = up > 0 ? 10 : 11; const f = (u, v) => { const az = (u - .5) * 2.7, el = v * 1.45 * up, k = 1.10 + .035 * bump(v, .10) - .05 * v + .012 * sin(u * 30 + v * 5) * v, squ = cos(az * .58); return V(sin(az) * cos(el * squ) * k, sin(el * squ + up * .10 * (1 - squ)) * k, cos(az) * cos(el * squ) * k); }; b.as(121).sheet(up > 0 ? f : (u, v) => f(1 - u, v), n(36), n(14)); b.as(121); b.w = 12; b.tube(Array.from({ length: 33 }, (_, i) => f(i / 32, 0)), t => .075 * pow(sin(PI * (t * .94 + .03)), .5), { seg: 8 }); b.w = 0; });
  S.lidUp = lid(1); S.lidLow = lid(-1);
  // an ear that is only a leaf, folded the right way
  S.ear = one(b => leaf(b, 2, n(40), n(20), (u, v) => { const a = (u - .5) * 5.2, r = v * (1 + .22 * cos(a) - .10 * sin(a)) * (.78 + .05 * sin(a * 9) * v); const rim = bump(v - .90, .10) * .20, dish = -.35 * (1 - v * v) + .30 * v * v, anti = .16 * bump(v - .58, .11) * ss(-2.4, -.4, a) * (1 - ss(1.0, 2.2, a)); return V(sin(a) * r * .72, cos(a) * r * 1.12, dish + rim + anti); }));
  S.ladder = one(b => { for (const s of [-1, 1]) b.as(1).rod(V(s * .34, 0, 0), V(s * .20, 5, 0), .05, { seg: 5, lump: .15, n: 4 }); for (let i = 0; i < 11; i++) { const y = .35 + i * .43, w = mix(.34, .20, y / 5); b.as(1).rod(V(-w - .03, y, 0), V(w + .03, y, 0), .03, { seg: 4, lump: .2, n: 1 }); } });
  S.basket = one(b => { b.lathe([[.01, 0], [.42, 0], [.56, .5], [.60, .52], [.56, .56], [.50, .50], [.38, .06], [.01, .06]], n(18), null, 1); b.as(1).tube(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * PI; return V(cos(a) * .55, .5 + sin(a) * .5, 0); }), .03, { seg: 4 }); for (let i = 0; i < 7; i++) { const a = i * 2.4, r = i ? .28 : 0; b.w = 0; const c = V(cos(a) * r, .55 + (i ? 0 : .14), sin(a) * r); ball(b, 120, 9, 7, (e, p) => { const [q, y] = SHAPE.peach(e, p, sin(p), cos(p)); return V(c.x + cos(e) * q * .19, c.y + y * .19, c.z + sin(e) * q * .19); }, 0); } });
  return S;
};

// ---------------------------------------------------------------- where everything goes, four times over
const SPR = 0, SUM = 1, AUT = 2, WIN = 3;
export function layout(q) {
  const L = {}, M = new THREE.Matrix4(), X = V(), Y = V(), Z = V(); let id = 1;
  const R = k => rnd(id * 7.13 + k * 3.7);
  // born earlier on the side you are walking towards, so the year crosses his face
  const put = (sp, p, y, z, s, o = {}) => { id++; const l = L[sp] ||= { m: [], i: [], j: [] }; Y.copy(y).normalize(); Z.copy(z).addScaledVector(Y, -Y.dot(z)); if (Z.lengthSq() < 1e-6) Z.set(.3, .2, 1).addScaledVector(Y, -(.3 * Y.x + .2 * Y.y + Y.z)); Z.normalize(); X.crossVectors(Y, Z); const a = typeof s === 'number' ? [s, s, s] : s;
    M.makeBasis(X, Y, Z).scale(V(...a)).setPosition(p); l.m.push(...M.elements); const k = o.k ?? SUM; l.i.push(((k - .60 - .24 * p.x / 36 + .10 * (R(1) - .5) + (o.b || 0)) + 8) % 4, (o.l ?? 1.2) + .08 * (R(2) - .5), o.seed ?? R(3), o.bone || 0); l.j.push(o.fall ?? .6, o.tone ?? 1, o.sway ?? 0, o.big ? 1 : 0); };
  const tilt = (n, a) => { const t = V(R(11) - .5, R(12) - .5, R(13) - .5); return n.clone().addScaledVector(t, a * 2).normalize(); };
  // strew a patch of him with things that don't overlap much
  const strew = (N, sd, ok, pick, fat = 1) => { const got = []; for (let i = 0; i < N; i++) { const el = Math.asin(1 - 2 * ((i * .618034 + rnd(sd)) % 1)), az = (i * .7548777 + rnd(sd + 1)) % 1 * TAU - PI; const c = V(sin(az) * cos(el), sin(el), cos(az) * cos(el)); if (!ok(c.x * 40, c.y * 48, c.z, az, el)) continue; const { p, n } = outward(az, el, fat); id++; const t = pick(p, n, i); if (!t) continue; const [r, f] = t; let bad = false; for (const g of got) if (g.p.distanceToSquared(p) < (g.r + r) * (g.r + r)) { bad = true; break; } if (bad) continue; got.push({ p, r }); f(p, n); } return got; };
  const inEye = (p, k = 1) => hypot((abs(p.x) - 14.5) / (13.2 * k), (p.y - 4) / (10 * k)) < 1 && p.z > 8, inNose = p => abs(p.x) < 8 && p.y > -14 && p.y < 17 && p.z > 24, inMouth = p => abs(p.x) < 14 && p.y > -30 && p.y < -14 && p.z > 15, inBrow = p => abs(p.x) < 28 && p.y > 10 && p.y < 21 && p.z > 12, inChin = p => abs(p.x) < 10 && p.y < -31 && p.z > 14;
  const face = p => p.z > -2 && p.y < 34 + p.z * .1 && p.y > -46, free = p => !inEye(p) && !inNose(p) && !inMouth(p) && !inBrow(p) && !inChin(p);
  const sides = [-1, 1], up = V(0, 1, 0), fwd = V(0, 0, 1);

  // the eyes stay with him all his life
  for (const s of sides) { const e = V(s * EYE[0], EYE[1], EYE[2]), i = s < 0 ? 0 : 1; put('eye', e, up, fwd, ER, { b: .1, l: 9, bone: 6 + i, big: 1 }); put('iris', e, up, fwd, ER, { b: .1, l: 9, bone: 6 + i }); put('lidUp', e, up, fwd, ER, { b: .1, l: 9, bone: 4 + i, big: 1, seed: .3 }); put('lidLow', e, up, fwd, ER, { b: .1, l: 9, bone: 8 + i, big: 1, seed: .6 }); }

  // ---- SUMMER: ripe, and well aware of it
  { const k = SUM;
    strew(5200, 3, (x, y, z) => z > -.25, (p, n, i) => { if (!face(p) || !free(p)) return null; const chk = abs(p.x) > 7 && p.y < 2, r = chk ? 2.15 + 1.0 * R(5) : 1.7 + .9 * R(5); return [r * .92, (p, n) => put(chk && p.x < -6 ? 'peach' : 'peachlet', p.clone().addScaledVector(n, r * .25), tilt(n, .55), up, r, { k, fall: 1, big: 1 })]; });
    // a furrowed brow: long marrows laid one over the other
    for (let j = 0; j < 3; j++) for (const s of sides) { const { p, n } = front(s * (7.5 + j * .6), 24 + j * 5.2); put('pod', p.addScaledVector(n, 1.6), V(s, .30 - .05 * j, -.25), n, [4.6, 4.2 - .3 * j, 4.6], { k, fall: 1, big: 1, seed: .2 + .1 * j }); }
    for (const s of sides) for (let i = 0; i < 30; i++) { const t = (i + .5) / 30, x = s * mix(4.5, 25, t), y0 = 12.5 + 5.5 * t - 3 * t * t + 2.6 * (R(4) - .5); const { p, n } = front(x, y0); const d = V(s * (.30 + .75 * t), .55 + .25 * R(5), .55 - .35 * t); put('asparagus', p.addScaledVector(n, -1.5), d, n, [2.3, 2.5 + .8 * R(6) + (t > .7 ? .5 : 0), 2.3], { k, bone: s < 0 ? 2 : 3, big: i % 2 === 0, sway: .02, fall: 1 }); }
    put('nose', V(.3, -3.4, 36.5), V(.02, 1, -.30), fwd, [8.0, 8.2, 8.0], { k, bone: 10, big: 1, fall: 1, seed: .37 });
    for (const s of sides) put('plum', V(s * 7.2, -8.6, 36.5), V(s * .5, .5, .3), fwd, 3.7, { k, bone: 10, big: 1, fall: 1 });
    for (const s of sides) for (let i = 0; i < 8; i++) { const t = i / 7, d = V(s * (1 - .15 * t), .12 - .75 * t, .10); put('scallion', V(s * (1.2 + .8 * t), -13.4 - 1.5 * t, 39.5 - 1.6 * t + (i % 2) * .8), d, fwd, [3.0, 3.6, 3.0], { k, big: i % 2 === 0, sway: .02 }); }
    put('pepper', V(-4.6, -21.5, 35.5), V(-1, -.35, -.35), V(0, .5, 1), [4, 3.6, 4], { k, big: 1, fall: 1 }); put('pepper', V(4.6, -21.5, 35.5), V(1, -.35, -.35), V(0, .5, 1), [4, 3.6, 4], { k, big: 1, fall: 1, seed: .6 });
    put('pepper', V(0, -27.6, 35), V(1, .02, 0), V(0, -.6, 1), [5.2, 5.0, 5.0], { k, bone: 1, big: 1, fall: 1 });
    for (let i = 0; i < 9; i++) { const x = (i - 4) * 2.1; put('clove', V(x, -23 - .03 * x * x, 33.6 - .05 * x * x), V(.06 * (R(3) - .5), 1, 0), fwd, [2.2, 1.9, 2.0], { k, l: 1.25 }); if (i % 2) put('clove', V(x * .9, -26 - .02 * x * x, 33.2 - .05 * x * x), V(.1 * (R(4) - .5), -1, 0), fwd, [2.1, 1.6, 2], { k, bone: 1, l: 1.25 }); }
    put('peach', V(0, -37.5, 25.5), V(0, .35, .9), up, [9.2, 8.6, 8.4], { k, bone: 1, big: 1, fall: 1, seed: .52 });
    for (let i = 0; i < 9; i++) { const x = (i - 4) * 1.7; put('scallion', V(x * .5, -43, 25 - abs(x) * .3), V(x * .10, -1, .22), fwd, [2.4, 2.3, 2.4], { k, bone: 1, sway: .03 }); }
    for (const s of sides) { put('ear', V(s * 33, 0, -1), up, V(s * .75, 0, .66), 11.5, { k, big: 1, sway: .01 }); for (let j = 0; j < 2; j++) put('cherry', V(s * (33.5 + j * 1.6), -17 - j * 2, 1 + j), V(-s * .1 * j, 1, 0), fwd, 2.5, { k, big: 1, sway: .05, fall: 1 }); }
    // hair
    strew(3000, 11, () => true, (p, n, i) => { if (face(p) || p.y < -20) return null; const h = R(6), r = 2.4 + 1.6 * R(5); return [r * .95, (p, n) => { const o = { k, fall: 1, big: 1 }; const sp = h < .30 ? 'plum' : h < .55 ? 'cherry' : h < .72 ? 'apple' : h < .86 ? 'grapes' : 'pear'; put(sp, p.clone().addScaledVector(n, r * .4), sp === 'grapes' ? V(n.x * .4, 1, n.z * .4 - .2) : tilt(n, .5), up, sp === 'grapes' ? r * 1.2 : r, o); }]; });
    strew(2200, 17, () => true, (p, n, i) => { if (face(p) || p.y < -24) return null; return [2.5, (p, n) => put(R(4) < .5 ? 'vine' : 'leaf', p.clone().addScaledVector(n, 3.2), tilt(n, .5).add(V(0, .4, 0)), n, 5 + 3.5 * R(5), { k, sway: .04, big: 1 })]; });
    for (let i = 0; i < 34; i++) { const a = (i / 33 - .5) * 2.6, { p, n } = outward(a * .9, 1.02 + .20 * R(5)); put('wheat', p.addScaledVector(n, 7), V(sin(a) * .9, 1, -.1 + .3 * (R(6) - .5)), n, 5.2, { k, sway: .05, big: i % 2 === 0 }); }
    for (let r = 0; r < 2; r++) for (let i = 0; i < 17; i++) { const a = (i + r * .5) / 17 * TAU; put('cabbage', V(sin(a) * (17 + r * 3), -50 - r * 5, cos(a) * (17 + r * 3) - 7), V(sin(a), .28 - .35 * r, cos(a)), V(0, 1, 0), 13.5 + 2 * R(5) + r * 3, { k, big: 1, sway: .01 }); }
  }
  // ---- AUTUMN: heavy, purple, going at the edges
  { const k = AUT;
    strew(4200, 23, (x, y, z) => z > -.25, (p, n, i) => { if (!face(p) || !free(p)) return null; const r = 2.6 + 1.5 * R(5), h = R(7); return [r * .9, (p, n) => put(h < .62 ? 'apple' : h < .82 ? 'pear' : h < .93 ? 'burr' : 'plum', p.clone().addScaledVector(n, r * .2), tilt(n, .6), up, h >= .62 && h < .82 ? r * .8 : r, { k, fall: 1, big: 1 })]; });
    strew(1500, 29, (x, y, z) => z > -.1, (p, n, i) => { if (!face(p) || !free(p)) return null; return [3.4, (p, n) => { const c = 1 + floor(R(8) * 3); for (let j = 0; j < c; j++) put('mushroom', p.clone().addScaledVector(n, 3.6).add(V(j * 1.5, -j, 0)), tilt(n, .25).add(V(0, .3, 0)), up, 1.3 + 1.0 * R(9 + j), { k, b: .35, l: 1.1, big: 1 }); }]; });
    for (const s of sides) for (let i = 0; i < 26; i++) { const t = (i + .5) / 26, x = s * mix(4, 26, t), { p, n } = front(x, 12.5 + 5 * t - 3.5 * t * t + 2.4 * (R(4) - .5)); put('wheat', p.addScaledVector(n, 1.5), V(s * (.5 + .5 * t), .45 - .5 * t + .2 * R(5), .45), n, 3.4 + R(6), { k, bone: s < 0 ? 2 : 3, sway: .03, big: i % 2 === 0 }); }
    put('pear', V(.2, -5.0, 38), V(.03, 1, -.30), fwd, [8.6, 8.4, 8.6], { k, bone: 10, big: 1, fall: 1, seed: .91 });
    for (const s of sides) put('burr', V(s * 7.4, -9.6, 36), V(s, .3, .3), fwd, 3.6, { k, bone: 10, big: 1, fall: 1 });
    for (const s of sides) for (let i = 0; i < 12; i++) { const t = i / 11; put('wheat', V(s * (2.5 + 2 * t), -14.5 - 2 * t, 39.5 - t), V(s * (1 - .3 * t), -.25 - .95 * t, .06), fwd, 4.6, { k, sway: .03, big: i % 2 === 0 }); }
    for (const s of sides) put('pod', V(s * 4.8, -22.3, 35.2), V(-s, .42, .3), V(0, .4, 1), [4, 3, 4], { k, big: 1, seed: .8 }); put('pod', V(0, -28, 34.8), V(1, 0, 0), V(0, -.4, 1), [5, 4.4, 5], { k, bone: 1, big: 1, seed: .9 });
    for (let i = 0; i < 7; i += 2) { const x = (i - 3) * 2.5; put('clove', V(x, -23.6 - .03 * x * x, 33.4 - .05 * x * x), V(.2 * (R(3) - .5), 1, 0), fwd, [2.3, 2.1, 2], { k, l: 1.25, seed: .95 }); }
    put('apple', V(0, -38, 25), V(.1, .6, .75), up, 8.6, { k, bone: 1, big: 1, fall: 1, seed: .2 });
    for (let i = 0; i < 15; i++) { const x = (i % 5 - 2) * 5, r = floor(i / 5); put('grapes', V(x + r, -41 - r * 5.5 + abs(x) * .55, 27 - abs(x) * .55 - r * 1.5), V(-x * .02, 1, -.15), fwd, 4.6, { k, bone: 1, big: 1, sway: .015, fall: 1 }); }
    for (const s of sides) put('shelf', V(s * 29, 0, -2), V(s * .2, .5, .8), V(s, 0, .1), [11, 9, 8], { k, big: 1 });
    // a judge's wig of grapes
    for (const s of sides) for (let i = 0; i < 26; i++) { const t = (i % 13) / 12, r = floor(i / 13); put('grapes', V(s * (30 + 3 * sin(t * 3) + r * 3 + R(5)), 30 - 66 * t, 7 - r * 10 + 3 * R(4) - 4 * t), V(-s * .1, 1, 0), fwd, 6 + 1.4 * R(6), { k, big: 1, sway: .012, fall: 1 }); }
    strew(2600, 37, () => true, (p, n, i) => { if (p.y < 28 || (face(p) && p.y < 30)) return null; const r = 3.6 + 1.6 * R(5), h = R(6); return [r * .9, (p, n) => put(h < .5 ? 'grapes' : h < .72 ? 'apple' : h < .85 ? 'pumpkin' : 'pear', p.clone().addScaledVector(n, r * .5), h < .5 ? V(n.x * .5, 1, n.z * .5) : tilt(n, .4), up, r, { k, big: 1, fall: 1 })]; });
    strew(2200, 41, () => true, (p, n, i) => { if (face(p) || p.y < -30) return null; return [3.0, (p, n) => put('vine', p.clone().addScaledVector(n, 4.5), tilt(n, .5).add(V(0, .3, 0)), n, 6 + 4 * R(5), { k, sway: .05, big: 1, fall: .4 })]; });
    put('pumpkin', V(1.5, 52, -6), V(.12, 1, .10), fwd, [17, 14, 17], { k, big: 1, fall: 1, seed: .5 });
    for (let r = 0; r < 2; r++) for (let i = 0; i < 17; i++) { const a = (i + r * .5) / 17 * TAU; put(r ? 'cabbage' : 'vine', V(sin(a) * (17 + r * 3), -51 - r * 5, cos(a) * (17 + r * 3) - 7), V(sin(a), .15 - .35 * r, cos(a)), V(0, 1, 0), 14 + 2 * R(5) + r * 3, { k, big: 1, sway: .01, fall: .4 }); }
  }
  // ---- WINTER: bark, root, and one apple nobody picked
  { const k = WIN;
    for (let i = 0; i < 74; i++) { const a = (i * .618034 % 1 - .5) * 5.2, e = .45 + .9 * R(5); const { p, n } = outward(a, e, 0); put('branch', p.addScaledVector(n, -1.5), n.clone().add(V(0, .55, -.1)).add(V(R(6) - .5, R(7) - .5, R(8) - .5)), fwd, 6.5 + 5 * R(9), { k, big: 1, sway: .015 }); }
    for (const s of sides) for (let i = 0; i < 16; i++) { const t = (i + .5) / 16, x = s * mix(4, 25, t), { p, n } = front(x, 13 + 5 * t - 3 * t * t + 2 * (R(4) - .5), 0); put('root', p.addScaledVector(n, -.5), V(s * (.35 + .8 * t), .5 - .7 * t, .5), n, [2.6, 2 + R(6), 2.6], { k, bone: s < 0 ? 2 : 3 }); }
    for (const s of sides) for (let i = 0; i < 13; i++) { const t = i / 12; put('root', V(s * (1.5 + 3 * t), -13.5 - 1.5 * t, 38 - 2.5 * t), V(s * (1 - .55 * t), -.45 - .8 * t, .12), fwd, [2.6, 3.6 + R(5), 2.6], { k, sway: .01, big: i % 2 === 0 }); }
    for (let i = 0; i < 54; i++) { const x = (R(4) - .5) * 38, { p, n } = front(x, -33 - 8 * R(5) + abs(x) * .32, 0); put('root', p.addScaledVector(n, -1), V(x * .012, -1, .30 * R(6)), n, [3.2, 5.5 + 4.5 * R(7) * (1 - abs(x) / 26), 3.2], { k, bone: 1, sway: .012, big: i % 2 === 0 }); }
    put('branch', V(.5, 1, 35), V(.12, -.18, 1), up, [15, 6.5, 15], { k, bone: 10, big: 1 }); put('burr', V(0, -9, 38.5), V(.1, .3, 1), up, 4.6, { k, bone: 10, big: 1 });
    for (const s of sides) for (let j = 0; j < 3; j++) put('shelf', V(s * (26 - j), 6 - j * 6.5, 1 - j), V(s * .12, 1, .15), V(s, 0, .35), 8.5 - j * 1.4, { k, big: 1 });
    strew(900, 53, (x, y, z) => z > -.3, (p, n, i) => { if (!face(p) || !free(p) || p.y > 14) return null; return [6.5, (p, n) => { for (let j = 0; j < 3; j++) put('mushroom', p.clone().addScaledVector(n, 1.2).add(V(j * 1.6, j * -.7, 0)), n.clone().add(V(0, .9, 0)), up, 1.0 + .8 * R(5 + j), { k, big: 1 }); }]; }, 0);
    put('apple', V(26, 40, 14), V(.1, 1, 0), fwd, 4.4, { k, big: 1, sway: .03, seed: .8, b: -.3, l: 1.5 });
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; put('vine', V(sin(a) * 18, -52, cos(a) * 18 - 7), V(sin(a), -.35 - .3 * R(5), cos(a)), up, 11 + 4 * R(6), { k, big: 1, sway: .01 }); }
  }
  // ---- SPRING: all petals and no sense
  { const k = SPR;
    strew(5200, 61, (x, y, z) => z > -.25, (p, n, i) => { if (!face(p) || !free(p)) return null; const chk = hypot((abs(p.x) - 18) / 10, (p.y + 9) / 9) < 1, r = chk ? 3.4 + .8 * R(5) : 2.3 + .9 * R(5); return [r * .80, (p, n) => put(chk ? 'rose' : R(6) < .7 ? 'blossom' : 'daisy', p.clone().addScaledVector(n, 1.0), tilt(n, .22), up, r * 1.15, { k, tone: chk ? .4 : 1, big: chk, fall: .3 })]; });
    for (const s of sides) for (let i = 0; i < 22; i++) { const t = (i + .5) / 22, x = s * mix(6, 24, t), { p, n } = front(x, 14.5 + 4.5 * t - 4.5 * t * t + 1.2 * (R(4) - .5)); put('leaf', p.addScaledVector(n, .5), V(s * (.75 + .3 * t), .5 - .6 * t, .35), n, 4.2 + R(6), { k, bone: s < 0 ? 2 : 3, sway: .03 }); }
    put('tulip', V(0, 3.5, 33.5), V(0, -1, .42), fwd, [6.0, 7.2, 6.0], { k, bone: 10, big: 1, seed: .1 }); for (const s of sides) put('rose', V(s * 5.2, -7.0, 36), V(s * .7, -.2, .7), up, 3.0, { k, bone: 10, tone: .7 });
    for (const s of sides) put('petal', V(s * .4, -19.2, 36.5), V(s, -.12, -.25), V(0, .7, .7), [6, 6, 6], { k, seed: .9, tone: .2, big: 1 }); for (const s of sides) put('petal', V(s * -.4, -26.8, 35.4), V(s, .16, -.25), V(0, -.6, .8), [6.5, 5.6, 6], { k, bone: 1, seed: .95, tone: .2, big: 1 });
    for (let i = 0; i < 5; i++) { const x = (i - 2) * 2.4; put('petal', V(x, -21.0, 34.6 - .06 * x * x), V(0, -1, .1), fwd, 2.1, { k, seed: .05, tone: 1.6, l: 1.25 }); }
    put('rose', V(0, -36.5, 27), V(0, -.1, 1), up, 7.4, { k, bone: 1, big: 1, tone: .8 });
    for (const s of sides) { put('ear', V(s * 32, 1, -1), up, V(s * .75, 0, .66), 9.6, { k, big: 1, tone: .4 }); put('blossom', V(s * 31, 13, 4), V(s * .5, .4, .8), up, 5.4, { k }); }
    strew(3400, 71, () => true, (p, n, i) => { if (face(p) || p.y < -22) return null; const h = R(6), r = 3.0 + 1.4 * R(5); return [r * .86, (p, n) => put(h < .30 ? 'rose' : h < .52 ? 'daisy' : h < .74 ? 'tulip' : 'blossom', p.clone().addScaledVector(n, h > .52 && h < .74 ? 6 : 3.4), tilt(n, .3).add(V(0, h > .52 && h < .74 ? .5 : .1, 0)), up, r * 1.25, { k, big: 1, sway: .02, tone: .2 + R(8), fall: .3 })]; });
    strew(2600, 73, () => true, (p, n, i) => { if (face(p) || p.y < -26) return null; return [2.4, (p, n) => put('leaf', p.clone().addScaledVector(n, 1.5), n.clone().add(V(R(4) - .5, .5, R(5) - .5)), n, 6.5 + 4 * R(6), { k, sway: .04, big: 1 })]; });
    for (let r = 0; r < 2; r++) for (let i = 0; i < 30; i++) { const a = (i + r * .5) / 30 * TAU; put('petal', V(sin(a) * (15 + r * 2), -49 - r * 4, cos(a) * (15 + r * 2) - 7), V(sin(a), .22 - .35 * r, cos(a)), up, [15, 15 + r * 3, 15], { k, big: 1, tone: 1.8, sway: .012 }); }
  }
  // shoulders: a heap, every season
  for (let k = 0; k < 4; k++) for (let i = 0; i < 70; i++) { const a = (i * .618034 % 1) * TAU, t = R(4), rr = mix(24, 66, t), y = -64 - 24 * t * t - 3 * R(5); const sp = [['leaf', 'daisy', 'tulip'], ['cabbage', 'pumpkin', 'onion'], ['vine', 'pumpkin', 'apple'], ['root', 'vine', 'onion']][k][floor(R(6) * 2.99)]; const n = V(sin(a) * .5, 1, cos(a) * .5); put(sp, V(sin(a) * rr, y, cos(a) * rr * .8 - 10), sp === 'cabbage' || sp === 'vine' || sp === 'leaf' ? V(sin(a), .5, cos(a)) : tilt(n, .4), sp === 'root' ? n : up, sp === 'root' ? [7, 6, 7] : 8 + 4 * R(7), { k, big: 1, fall: 0 }); }
  // somebody was picking him
  { const { p, n } = front(-23.5, -6); put('ladder', p.addScaledVector(n, 2.4), V(.25, .9, .35), n, 2.1, { b: .1, l: 9, k: SUM }); const e = front(-19, -14); put('basket', e.p.addScaledVector(e.n, 3.4), e.n, up, 2.0, { k: SUM, l: 1.2 }); }
  for (const k in L) { L[k].n = L[k].i.length / 4; for (const a of ['m', 'i', 'j']) L[k][a] = new Float32Array(L[k][a]); }
  return L;
}

// ---------------------------------------------------------------- what the pen does with each of them
// vK.w: which sort, plus luck. vK.z: how old (0 to 1), plus ten times its tint
const HEAD_ = `float V_=floor(vK.w+.001),sd=fract(vK.w),ag=fract(vK.z),tn=floor(vK.z)*.1,yr=uRoomT.x,near=smoothstep(110.,24.,vZ);`;
const ROT = `float rot=smoothstep(.62,1.,ag);if(rot>0.){vec3 rc=normalize(vec3(sin(sd*61.),cos(sd*47.)*.6,cos(sd*61.)));float rd=length(normalize(vO+1e-3)-rc)+.16*vn(vO.xy*4.+vO.z*3.);float bad=smoothstep(rot*1.35,rot*1.35-.08,rd);pig=mix(pig,vec3(.62,.34,.16),bad);alb=mix(alb,.34,bad);ink=max(ink,bad*line(abs(fract(rd*9.)-.5),.10)*.8);ink=max(ink,line(abs(rd-rot*1.35+.04),.012)*step(.02,rot));alb-=.16*rot;}`;
export const surf = {
  120: HEAD_ + `vec3 o=vO;vec3 on_=normalize(o+1e-3);hs=.8;sp=4.6;hp=o;hd=normalize(vec3(.50,.35,.79));wrapL=.24;pa=1.;
    float sun_=smoothstep(.20,.80,dot(on_,normalize(vec3(sin(sd*40.),.5,cos(sd*40.))))*.5+.5+.35*(vn(o.xy*2.2+o.z*1.7+sd*50.)-.5));float raw=smoothstep(.34,.10,ag);
    if(V_<.5){pig=mix(vec3(1.,.66,.28),vec3(.93,.24,.14),sun_);alb=mix(.98,.66,sun_);float dt=vn(vec2(uv.x*90.,uv.y*60.)+sd*30.);ink=smoothstep(.80,.90,dt)*.55*smoothstep(.35,.8,sun_)*near;ink=max(ink,line(abs(fract(uv.x+.5)-.5),.004)*smoothstep(.75,.1,uv.y)*.8);}
    else if(V_<1.5){pig=mix(vec3(.98,.80,.34),vec3(.88,.16,.10),sun_);alb=mix(.96,.56,sun_);float st=vn(vec2(uv.x*60.+sd*9.,uv.y*2.5));ink=smoothstep(.66,.74,st)*.6*sun_*near;float dt=smoothstep(.86,.93,vn(vec2(uv.x*52.,uv.y*34.)));ink=mix(ink,-.7,dt*near);spec=.25;}
    else if(V_<2.5){pig=vec3(.42,.20,.52);alb=mix(.52,.34,sun_);float bm=smoothstep(.45,.65,vn(o.xy*2.6+o.z*2.+sd*20.));alb+=.26*bm;pig=mix(pig,vec3(.50,.46,.72),bm);spec=.5;}
    else if(V_<3.5){pig=mix(vec3(.90,.84,.36),vec3(.90,.46,.18),sun_*.8*smoothstep(.25,.9,uv.y));alb=mix(.99,.80,sun_);float dt=smoothstep(.80,.88,vn(vec2(uv.x*64.,uv.y*52.)+sd*7.));ink=dt*.65*near;}
    else if(V_<4.5){pig=vec3(.90,.09,.06);alb=.50-.10*sun_;spec=1.1;hs=.6;}
    else if(V_<5.5){float rb=pow(abs(cos(uv.x*34.5575)),.55);pig=mix(vec3(.93,.40,.10),vec3(1.,.70,.28),rb);alb=mix(.42,.95,rb);ink=smoothstep(.62,.72,vn(vec2(uv.x*80.,uv.y*7.)))*.35*rb;ink=max(ink,line(rb,.10)*.8);}
    else if(V_<6.5){float tp=smoothstep(.46,.30,uv.y+.06*sin(uv.x*50.));pig=mix(vec3(1.,.95,.82),vec3(.78,.22,.42),tp*step(.35,sd));alb=mix(1.,.58,tp*step(.35,sd));ink=line(abs(fract(uv.x*16.+.2*vn(vec2(uv.y*4.,uv.x*30.)))-.5),.025)*.5*smoothstep(.02,.3,uv.y);spec=.3;}
    else {pig=mix(vec3(.50,.66,.22),vec3(.80,.62,.30),smoothstep(.4,.9,sd));alb=.84;ink=line(abs(fract(uv.x*2.)-.5),.012)*.8;spec=.4;}
    if(V_!=6.&&V_!=7.){pig=mix(pig,vec3(.58,.74,.24),raw*.85);alb=mix(alb,.82,raw*.6);}` + ROT,
  // leaves and petals
  121: HEAD_ + `hs=.7;sp=4.4;hp=vO;trans=.45;wrapL=.2;pa=1.;float x=uv.x-.5;float old=smoothstep(.45,1.,ag);
    vec3 gr=mix(vec3(.46,.66,.20),vec3(.20,.44,.16),smoothstep(.1,1.,yr<3.4?yr:0.));vec3 fall_=mix(vec3(.92,.58,.12),vec3(.80,.16,.07),fract(sd*7.));
    if(V_<.5||(V_>6.5&&V_<7.5)){pig=mix(gr,fall_,old*step(1.3,yr)*step(yr,3.));alb=mix(.62,.80,fract(sd*3.7));ink=max(line(abs(x),.012),line(abs(fract((uv.y-abs(x)*.55)*(V_>6.?0.:9.))-.5),.05)*step(V_,6.)*.65);}
    else if(V_<1.5){vec2 q=vec2((uv.x-.5)*2.,uv.y*2.5-1.1);float an=atan(q.x,q.y),r=length(q);float k=an/1.05;float ve=abs(k-floor(k+.5))*1.05*r;float w=step(1.35,yr)*step(yr,2.75);float dry=smoothstep(2.5,2.8,yr)*step(yr,3.7);pig=mix(gr,fall_,w*smoothstep(-.3,.6,r-.5+old+.6*(sd-.5)));pig=mix(pig,vec3(.52,.36,.20),dry);alb=mix(.66,.84,fract(sd*3.7))-.2*dry;ink=max(line(ve,.016),line(abs(fract(r*7.-abs(k-floor(k+.5))*6.)-.5),.05)*.55*step(.12,r));}
    else if(V_<2.5){float r=length(vec2(x*2.,uv.y));float vv=vn(vec2(x*9.+sd*7.,uv.y*6.));float fan=abs(fract(atan(x*2.,uv.y+.12)*4.2+.18*vv)-.5);float rb=line(fan,.05*(1.1-uv.y));vec3 lt=mix(vec3(.72,.82,.38),vec3(.34,.58,.24),smoothstep(.35,.95,uv.y+.25*(vv-.5)));float w=smoothstep(1.4,1.9,yr)*step(yr,3.7);pig=mix(lt,vec3(.66,.44,.24),w);pig=mix(pig,mix(vec3(1.,.82,.84),vec3(.93,.44,.50),uv.y),step(tn,.5)*step(.3,tn));alb=mix(.99,.66,smoothstep(.3,1.,uv.y));ink=max(rb*.55,line(abs(fract(vv*5.)-.5),.03)*.35*near);}
    else if(V_<6.5){float t=tn;vec3 c=t<.35?vec3(.90,.10,.12):t<.62?vec3(.98,.46,.54):t<.85?vec3(.86,.20,.40):t<1.05?vec3(1.,.90,.90):t<1.25?vec3(.42,.34,.84):vec3(1.,.985,.95);pig=mix(c,vec3(1.,.94,.86),smoothstep(.45,0.,uv.y)*(t<1.3?.55:0.));alb=t<.35?.56:t<.62?.90:t<.85?.62:t<1.05?1.:t<1.25?.5:1.;pig=mix(pig,vec3(1.,.55,.70),(t>.85&&t<1.05?1.:0.)*smoothstep(.62,1.,uv.y)*.8);ink=line(abs(fract(x*7.)-.5),.03)*.40*smoothstep(.05,.4,uv.y)*near;pig=mix(pig,vec3(.70,.50,.30),old*.7);alb-=.22*old;}
    else {vec3 l0=vec3(.98,.62,.62),l1=vec3(.48,.66,.24),l2=vec3(.86,.44,.16),l3=vec3(.62,.50,.40);float u_=mod(yr,4.);pig=u_<1.?mix(l0,l1,smoothstep(.35,.75,u_)):u_<2.?mix(l1,l2,smoothstep(1.35,1.75,u_)):u_<3.?mix(l2,l3,smoothstep(2.35,2.75,u_)):mix(l3,l0,smoothstep(3.35,3.75,u_));alb=.80-.18*smoothstep(1.4,3.,u_)*step(u_,3.6);ink=line(abs(fract(uv.x*13.+.3*sin(uv.y*9.))-.5),.05)*.55*(1.-uv.y*.5);if(V_>11.5){alb*=1.08;ink=line(abs(fract(uv.x*2.)-.5),.06)*.5;}trans=0.;}`,
  122: HEAD_ + `vec3 o=vN;hp=vO;sp=4.2;hs=.55;pa=1.;float bm=smoothstep(.35,.75,vn(vO.xy*3.+vO.z*2.+sd*30.));vec3 g0=sd<.62?vec3(.26,.12,.40):sd<.85?vec3(.62,.14,.26):vec3(.70,.74,.30);pig=mix(g0,vec3(.50,.46,.74),bm*.45*step(sd,.85));alb=(sd<.62?.30:sd<.85?.42:.80)+.20*bm;spec=.9;pig=mix(pig,vec3(.50,.68,.26),smoothstep(.30,.10,ag));alb-=.12*smoothstep(.7,1.,ag);`,
  // stalks, spears, husks
  123: HEAD_ + `hp=vO;sp=4.2;hs=.7;pa=1.;wrapL=.2;if(V_<.5){pig=vec3(.62,.70,.32);alb=.82;ink=line(abs(fract(uv.x*3.)-.5),.05)*.35;}else if(V_<1.5){pig=mix(vec3(.60,.74,.34),vec3(.52,.30,.56),smoothstep(.15,.95,uv.y)*smoothstep(1.6,3.2,vO.y)+.35*step(vO.y,2.4));alb=mix(.80,.50,uv.y);ink=line(abs(uv.x-.5),.02)*.5;}else if(V_<2.5){pig=mix(vec3(1.,.98,.90),vec3(.44,.68,.26),smoothstep(.18,.5,uv.y));alb=mix(1.,.72,smoothstep(.2,.6,uv.y));ink=line(abs(fract(uv.x*9.)-.5),.03)*.5*smoothstep(.02,.1,uv.y);}else{pig=vec3(.62,.56,.24);alb=.72;pig=mix(pig,vec3(.56,.34,.16),smoothstep(.5,1.,ag));}pig=mix(pig,vec3(.60,.42,.22),smoothstep(.7,1.,ag)*.8);`,
  // bark. On the head itself it hides under dark leaves till the winter
  124: `float yr=uRoomT.x;hp=vP;sp=4.8;pa=1.;pig=vec3(.74,.60,.44);if(vK.w>.5){vec3 p=vO;float ax=abs(p.x);float e=length(vec2((ax-14.5)/1.3,p.y-4.));float wE=exp(-pow(max(0.,e-7.)/8.,2.))*step(0.,p.z);float g1=atan(p.x,p.z+16.)*26.+3.*vn(p.xy*.10+p.z*.07)+1.6*vn(vec2(p.y*.22,p.x*.3));float q=mix(g1,e*1.5+1.2*vn(p.xy*.3),wE);float g=vn(vec2(q*1.1,p.y*.09+p.z*.05));float cr=abs(fract(q*.62)-.5);float ba=.5+.5*smoothstep(.05,.30,cr);alb=.80*ba-.18*g;ink=max(line(cr,.045)*smoothstep(.25,.5,vn(vec2(q*.6,p.y*.14+9.))),line(abs(fract(q*1.9+.5)-.5),.05)*.45*step(.42,vn(vec2(q,p.y*.2))));
      float bare=smoothstep(2.30,2.75,yr+.24*p.x/36.)*(1.-smoothstep(3.42,3.85,yr+.24*p.x/36.));float sn=smoothstep(.55,.85,n.y+.25*(vn(p.xz*.4)-.5))*smoothstep(2.75,3.05,yr)*(1.-smoothstep(3.3,3.6,yr));alb=mix(alb,1.15,sn);ink*=1.-sn;pig=mix(pig,vec3(.93,.97,1.),sn);vec3 lf=vec3(.24,.34,.18);float lv=vn(p.xy*.55+p.z*.4);alb=mix(.10+.16*lv,alb,bare);pig=mix(lf,pig,bare);ink=mix(line(abs(fract(lv*4.)-.5),.05)*.5,ink,bare);hs=mix(.4,.8,bare);sp=5.;}
    else{float g=vn(vec2(uv.y*7.+vK.y,uv.x*1.4));alb=.72-.3*g;ink=line(abs(fract(g*3.)-.5),.08)*.6;float sn=smoothstep(.45,.8,vN.y)*smoothstep(2.75,3.05,yr)*(1.-smoothstep(3.3,3.6,yr));alb=mix(alb,1.15,sn);ink*=1.-sn;pig=mix(pig,vec3(.93,.97,1.),sn);}`,
  // a lake
  125: `vec3 d=normalize(vO);float r=acos(clamp(d.z,-1.,1.));float an=atan(d.y,d.x);float wv=.05*vn(vec2(an*3.,r*6.-uTime*.25));float ri=abs(fract((r+wv)*9.-uTime*.12)-.5);float near=smoothstep(90.,18.,vZ);alb=1.12;pa=.7;pig=mix(vec3(.80,.90,.92),vec3(1.,.97,.90),smoothstep(60.,160.,vZ));ink=line(ri,.035)*step(.50,vn(vec2(an*5.+floor(r*9.)*3.,uTime*.1)))*mix(.15,.75,near);spec=.9;hs=.35;hp=vO;sp=6.;
    float vv=line(abs(vn(vec2(an*7.,r*3.))-.5),.012)*smoothstep(.75,1.1,r)*.6;ink=max(ink,vv);pig=mix(pig,vec3(.93,.50,.42),smoothstep(.75,1.25,r)*.6);float ic=smoothstep(2.6,2.95,uRoomT.x)*(1.-smoothstep(3.3,3.6,uRoomT.x));ink=max(ink*(1.-ic),ic*line(abs(vn(d.xy*4.)-.5),.012)*.6);pig=mix(pig,vec3(.74,.88,.98),ic);`,
  // the flower in the lake, and the dark thing in the flower
  126: `float V_=floor(vK.w+.001);float yr=uRoomT.x;hp=vO;sp=4.;hs=.5;pa=1.;if(V_>2.5){alb=.05;pig=vec3(.30,.18,.40);spec=2.4;hs=0.;}else{vec3 c0=vec3(.24,.42,.95),c1=vec3(.96,.66,.10),c2=vec3(.72,.22,.10),c3=vec3(.42,.66,.86);pig=yr<1.?mix(c0,c1,smoothstep(.3,.7,yr)):yr<2.?mix(c1,c2,smoothstep(1.3,1.7,yr)):yr<3.?mix(c2,c3,smoothstep(2.3,2.7,yr)):mix(c3,c0,smoothstep(3.3,3.7,yr));alb=.92-.22*V_;alb*=mix(.55,1.,smoothstep(0.,.5,uv.y));ink=line(abs(fract(uv.x*3.)-.5),.05)*.5;}`,
  // corn, awns, pollen
  127: HEAD_ + `hp=vO;sp=4.;hs=.6;pa=1.;pig=vec3(.94,.72,.28);alb=.90;if(V_<.5){ink=line(abs(fract(uv.x*2.)-.5),.05)*.6;pig=mix(pig,vec3(.62,.72,.28),smoothstep(.35,.12,ag));}else if(V_>2.5&&V_<3.5){alb=.75;pig=vec3(.98,.72,.12);ink=step(.6,vn(vO.xz*22.))*.6;}else if(V_>3.5){pig=mix(vec3(.80,.86,.40),vec3(.98,.70,.12),step(.75,uv.y));alb=.8;}`,
  128: HEAD_ + `hp=vO;sp=4.2;hs=.7;pa=1.;wrapL=.2;if(V_<.5){float top=step(uv.y,.62);vec3 c=sd<.40?vec3(.72,.40,.20):sd<.70?vec3(.90,.76,.52):vec3(.86,.16,.08);pig=mix(vec3(.98,.88,.70),c,top);alb=mix(.80,sd<.4?.60:sd<.7?.94:.52,top);float sp_=vn(vO.xz*5.+sd*40.);if(top>.5&&sd>.70){float w=smoothstep(.66,.72,sp_);alb=mix(alb,1.1,w);pig=mix(pig,vec3(1.),w);}ink=(1.-top)*line(abs(fract(uv.x*36.)-.5),.12)*.8;ink=max(ink,line(abs(uv.y-.62),.012));}else if(V_<1.5){pig=vec3(1.,.93,.80);alb=.96;ink=line(abs(fract(uv.y*7.)-.5),.05)*.35;}else{float r=uv.y;pig=mix(vec3(.96,.86,.66),vec3(.62,.34,.18),smoothstep(.1,.9,fract(r*2.6+.1*vn(uv*6.))));alb=.86-.2*r;ink=line(abs(fract(r*7.8+.3*vn(uv*7.))-.5),.06)*.7;}`,
  // the ground, and the paper behind
  129: `float r=length(vP.xz);hp=vP;hs=.45;sp=7.;hd=normalize(vec3(.55,.62,.35));float st=fbm(vP.xz*.012+vP.y*.004);alb=.96-.10*st;float flo=smoothstep(-70.,-92.,vP.y);float sh_=smoothstep(66.,30.,r)*flo;alb*=1.-.6*sh_;pa=0.;`,
};
for (const k in surf) surf[k] = surf[k].replace(/\n\s*/g, '\n');

export function geo(art, Q) {
  const G = {}, q = Q.tri, one = f => { const b = new Build(); f(b); return b.done(); }; const S = SPEC(q), L = layout(q);
  for (const k in S) if (L[k]) { G[k] = S[k]; G['at_' + k] = L[k]; }
  // the old tree stump he turns out to be
  G.core = one(b => { const nu = Math.round(230 * (q < .8 ? .6 : 1)), nv = Math.round(170 * (q < .8 ? .6 : 1)), P = [], c = V(0, -2, -2); const gr = p => { const e = hypot((abs(p.x) - 14.5) / 1.3, p.y - 4), wE = p.z > 0 ? exp(-pow(max(0, e - 7) / 8, 2)) : 0, g = mix(atan2(p.x, p.z + 16) * 26 + 3 * nz3(p.x * .1 + 9, p.y * .1 + 9, p.z * .07 + 9), e * 1.5, wE); return .75 * abs(sin(g * .62 * PI)) + 1.6 * (nz3(p.x * .12 + 50, p.y * .07 + 50, p.z * .12 + 50) - .5); };
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu * 2 - 1, az = PI * (u * .62 + .38 * u * u * u), v = j / nv * 2 - 1, el = -PI * .497 * (v * .8 + .2 * v * v * v); const d = V(sin(az) * cos(el), sin(el), cos(az) * cos(el)); const p = hit(d.clone().multiplyScalar(95).add(c), d.clone().negate(), 0); const lump = gr(p) * (p.z > 10 && abs(p.y + 24) < 5 && abs(p.x) < 12 ? .3 : 1); P.push(p.addScaledVector(d, lump)); }
    b.as(124); const W = nv + 1, a = V(), e = V(); for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const at = (x, y) => P[((x + nu) % nu) * W + clamp(y, 0, nv)]; const p = P[i * W + j]; a.copy(at(i + 1, j)).sub(at(i - 1 + (i === 0 ? 0 : 0), j)); e.copy(at(i, j - 1)).sub(at(i, j + 1)); const n = V().crossVectors(a, e).normalize(); b.w = 1; b.v(p, n, i / nu, j / nv, 0); } b.w = 0; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const o = i * W + j; b.i.push(o, o + 1, o + W, o + W, o + 1, o + W + 1); } });
  G.gullet = one(b => b.as(16).geo(new THREE.SphereGeometry(1, 24, 16), new THREE.Matrix4().makeTranslation(0, -24, 26).multiply(new THREE.Matrix4().makeScale(11, 6, 6)), 16));
  // ground that rises into a wall of plain paper
  G.ground = one(b => { const pr = [[.1, -92], [60, -92], [140, -92], [230, -92]]; for (let i = 1; i <= 14; i++) { const a = i / 14 * PI / 2; pr.push([230 + 80 * sin(a), -12 - 80 * cos(a)]); } pr.push([312, 100], [314, 250], [316, 460]); b.lathe(pr, 96, null, 129); });
  // Never seen. Aisle four.
  G.shop = one(b => { const box = (x, y, z, w, h, d) => b.box(V(x, y, z), V(w, h, d), 0); const Z = z => -z, H = 2.75, X = 2.2;
    for (const s of [-1, 1]) { for (const y of [-1.7, -.95, -.2, .55, 1.3]) box(s * (X + .5), y, Z(27), 1.0, .07, 48); for (let z = 4; z < 50; z += 3.4) box(s * (X + .95), 0, Z(z), .10, 3.6, .10);
      for (let r = 0; r < 4; r++) { const y0 = -1.665 + r * .75; let z = 3.6; let k = 0; while (z < 44) { const g = floor(z / 3.4), t = floor(rnd(g * 7 + r * 31 + (s > 0 ? 90 : 0)) * 5); const w = [.30, .22, .42, .26, .34][t], h = [.42, .56, .50, .34, .48][t] * (rnd(k * 3 + r + g) < .06 ? 0 : 1); if (h > 0) { const m = new THREE.Matrix4().makeTranslation(s * (X + .22), y0, Z(z)); if (t === 0) b.lathe([[.001, 0], [w / 2, 0], [w / 2, h], [.001, h]], 10, m, 0); else if (t === 1) b.lathe([[.001, 0], [w / 2, 0], [w / 2, h * .62], [w * .16, h * .8], [w * .16, h], [.001, h]], 9, m, 0); else if (t === 2) box(s * (X + .22), y0 + h / 2, Z(z), .22, h, w * .92); else if (t === 3) { for (let q2 = 0; q2 < 2; q2++) b.lathe([[.001, 0], [w / 2, 0], [w / 2, .27], [.001, .27]], 10, new THREE.Matrix4().makeTranslation(s * (X + .22), y0 + q2 * .28, Z(z)), 0); } else b.lathe([[.001, 0], [w * .42, 0], [w / 2, h * .2], [w / 2, h * .7], [w * .3, h * .86], [w * .34, h], [.001, h]], 10, m, 0); } z += w * 1.16; k++; } } }
    // the ceiling, with the lights left out of it
    for (let z = 2.4; z < 50; z += 3.2) { for (const [x0, x1] of [[-6, -1.45], [-.65, .65], [1.45, 6]]) box((x0 + x1) / 2, H, Z(z), x1 - x0, .05, 3.2); box(0, H, Z(z), 3.2, .05, .7); }
    for (const [x, z] of [[-1.05, 9], [1.05, 17]]) { box(x, H - .75, Z(z), .9, .42, .04); for (const e of [-.35, .35]) box(x + e, H - .3, Z(z), .02, .6, .02); }
    // trolleys, and the people behind them
    const cart = (n) => { b.w = n; const at0 = b.count; const r = (a, c, t) => b.rod(a, c, t, { seg: 4, n: 1 }); b.as(0); const y0 = -1.05, y1 = -.45; for (let i = 0; i <= 7; i++) { const u = i / 7; r(V(mix(-.36, .36, u), y1, .55), V(mix(-.30, .30, u), y0, .42), .012); r(V(mix(-.30, .30, u), y1, -.55), V(mix(-.24, .24, u), y0, -.45), .012); } for (let i = 0; i <= 9; i++) { const u = i / 9; for (const s of [-1, 1]) r(V(s * mix(.36, .30, u), y1, mix(.55, -.55, u)), V(s * mix(.30, .24, u), y0, mix(.42, -.45, u)), .012); } for (const y of [y0, mix(y0, y1, .5), y1]) { const k = (y - y0) / (y1 - y0), w0 = mix(.30, .36, k), w1 = mix(.24, .30, k), z0 = mix(.42, .55, k), z1 = mix(-.45, -.55, k); r(V(-w0, y, z0), V(w0, y, z0), .02); r(V(-w1, y, z1), V(w1, y, z1), .02); for (const s of [-1, 1]) r(V(s * w0, y, z0), V(s * w1, y, z1), .02); } for (const s of [-1, 1]) { r(V(s * .30, y0, .42), V(s * .32, -1.62, .46), .022); r(V(s * .32, -1.55, .46), V(s * .24, -1.55, -.5), .022); r(V(s * .36, y1, .55), V(s * .36, y1 + .16, .72), .022); for (const z of [.44, -.46]) b.geo(new THREE.TorusGeometry(.065, .025, 6, 12).rotateY(PI / 2), new THREE.Matrix4().makeTranslation(s * .28, -1.70, z), 0); } r(V(-.36, y1 + .16, .72), V(.36, y1 + .16, .72), .03);
      for (let i = 0; i < 7; i++) box((rnd(i + n * 9) - .5) * .42, y1 + .02 + .12 * rnd(i + 3 + n), (rnd(i + 20 + n) - .5) * .7, .16 + .1 * rnd(i), .3 + .25 * rnd(i + 7 + n), .16);
      // whoever is pushing
      const px = 0, pz = 1.12; b.as(0).tube([V(px, -.62, pz), V(px, -.3, pz), V(px, 0, pz - .03), V(px, .1, pz - .05)], (t, i) => [.17, .19, .21, .08][i], { seg: 10 }); b.geo(new THREE.SphereGeometry(.13, 12, 9), new THREE.Matrix4().makeTranslation(px, .26, pz - .08), 0); for (const s of [-1, 1]) { b.as(0).tube([V(px + s * .20, .02, pz - .03), V(px + s * .28, -.22, pz - .08), V(px + s * .24, -.29, pz - .38)], .055, { seg: 6 }); b.tube([V(px + s * .09, -.62, pz), V(px + s * .10, -1.2, pz - .1 * s), V(px + s * .10, -1.72, pz + .12 * s)], .075, { seg: 6 }); } b.w = 0; return at0; };
    cart(1); cart(2); });
  return G;
}

// ---------------------------------------------------------------- waking him up
const RIG = `in vec4 aI;in vec4 aJ;uniform mat4 uBone[12];uniform vec4 uPoke;`;
const GROW = `float s_=uRoomT.x;float keep=step(8.,aI.y);float tt=mod(s_-aI.x+8.,4.);float lf=aI.y;float a_=mix(clamp(tt/lf,0.,.99),.45,keep);float e_=(1.-keep)*clamp((tt-(lf-.24))/.24,0.,1.);
  float g_=smoothstep(0.,.22,tt);g_=mix(g_*(1.+.5*g_*(1.-g_)),1.,keep);g_*=mix(1.,.84,smoothstep(.6,1.,a_)*(1.-keep));g_*=aJ.x>.01?1.-smoothstep(.86,1.,e_):1.-smoothstep(.1,1.,e_);g_*=max(keep,step(tt,lf));
  vK.z=a_+floor(aJ.y*10.);vK.w=k.w+aI.z*.98;p*=g_;if(aJ.z>0.){float wd=aJ.z*(1.+3.*uRoomT.w);float ph_=aI.z*6.28;p.x+=p.y*wd*sin(uTime*1.7+ph_);p.z+=p.y*wd*.7*sin(uTime*2.1+ph_*2.);}
  if(e_>0.&&aJ.x>0.){float an=e_*e_*(3.+5.*aI.z);float c_=cos(an),d_=sin(an);p.xy=mat2(c_,d_,-d_,c_)*p.xy;n.xy=mat2(c_,d_,-d_,c_)*n.xy;}
  M=modelMatrix*uBone[int(aI.w+.5)]*instanceMatrix;`;
const FALL = `if(aJ.x>0.&&e_>0.){float f_=e_*e_;w.y-=aJ.x*f_*130.;w.x+=(1.-min(1.,aJ.x))*26.*sin(e_*7.+aI.z*9.)*e_;w.z+=(1.-min(1.,aJ.x))*20.*cos(e_*6.+aI.z*13.)*e_;w.y=max(w.y,min(-90.,w.y+200.));}
  {vec3 pd=w.xyz-uPoke.xyz;w.xyz-=normalize(w.xyz)*uPoke.w*exp(-dot(pd,pd)/110.);}`;
const TURN = PI / 2, YR = a => ((a / TURN + 1) % 4 + 4) % 4; // stand at nought and it's summer
export function make(C, R, G) {
  const { U, u, hero } = C, bones = Array.from({ length: 12 }, () => new THREE.Matrix4()), poke = { value: new THREE.Vector4(0, 0, 0, 0) }, uni = { uBone: { value: bones }, uPoke: poke };
  const head = new THREE.Group(); R.scene.add(head); const kinds = [1, 120, 121, 122, 123, 124, 125, 126, 127, 128], shared = {}; const HI = new Set(['eye', 'iris', 'lidUp', 'lidLow', 'ladder', 'basket']);
  const crowd = []; const TMP = new THREE.BufferAttribute(new Float32Array(3), 3);
  for (const k in G) { if (!G['at_' + k]) continue; const A = G['at_' + k], n = A.n, big = A.j[3] > 0; const m = R.many(G[k], { kinds, id: 3 + crowd.length * 2, vhead: RIG, vobj: GROW, vworld: FALL, uniforms: uni }, n, (i, M) => M.fromArray(A.m, i * 16), 0, head);
    const aI = new THREE.InstancedBufferAttribute(new Float32Array(A.i), 4), aJ = new THREE.InstancedBufferAttribute(new Float32Array(A.j), 4); m.geometry.setAttribute('aI', aI); m.geometry.setAttribute('aJ', aJ); crowd.push({ k, m, A, aI, aJ, n }); }
  const core = R.add(G.core, { kinds: [124], id: 60, vhead: `uniform mat4 uBone[12];uniform vec4 uPoke;`, vobj: `{float jw=smoothstep(-22.5,-26.,p.y)*smoothstep(-6.,14.,p.z)*smoothstep(-52.,-44.,p.y);vec3 q_=(uBone[1]*vec4(p,1.)).xyz;p=mix(p,q_,jw);}`, uniforms: uni }, 0, head);
  const gullet = R.add(G.gullet, { kinds: [16], noShadow: 1 }, 1, head);
  R.add(G.ground, { kinds: [129], noShadow: 1, me: 1, id: 90 }, 1);
  const shop = R.add(G.shop, { kinds: [0], vobj: `if(k.w>.5){float s1=k.w<1.5?1.:-1.;p.x+=s1*.85;float d_=mod(uTime*(k.w<1.5?.55:-.42)+k.w*9.,30.);p.z-=5.+d_;p.y+=.02*abs(sin(uTime*5.+k.w));}` }, 3); shop.visible = true;

  // ---- which pieces are out at the moment
  let last = -9; const m0 = new Float32Array(16);
  function sow(s) { if (abs(s - last) < .004) return; last = s; for (const c of crowd) { let j = 0; const { A } = c, I = c.m.instanceMatrix.array, a = c.aI.array, b = c.aJ.array; for (let i = 0; i < c.n; i++) { const l = A.i[i * 4 + 1]; if (l < 8) { const t = ((s - A.i[i * 4] + 8) % 4); if (t > l) continue; } for (let k = 0; k < 16; k++) I[j * 16 + k] = A.m[i * 16 + k]; for (let k = 0; k < 4; k++) { a[j * 4 + k] = A.i[i * 4 + k]; b[j * 4 + k] = A.j[i * 4 + k]; } j++; } c.m.count = j; c.m.visible = j > 0; c.m.instanceMatrix.needsUpdate = c.aI.needsUpdate = c.aJ.needsUpdate = true; } }

  // ---- his face, and what he does with it
  const Mx = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), E1 = new THREE.Euler(), hinge = (i, x, y, z, rx, ry = 0, rz = 0) => { E1.set(rx, ry, rz); bones[i].makeRotationFromEuler(E1); Mx.makeTranslation(-x, -y, -z); bones[i].multiply(Mx); Mx.makeTranslation(x, y, z); bones[i].premultiply(Mx); };
  const F = { jaw: 0, lid: .5, low: .3, cross: .5, gx: 0, gy: 0, puff: 0, nose: 0 }, W = { ...F }, wink = [0, 0]; let nextBlink = 3, saccade = 0, sx_ = 0, sy_ = 0, talk = 0;
  const ease = (a, b, k, dt) => a + (b - a) * (1 - exp(-dt * k));
  function pose(dt, t) {
    for (const k in W) F[k] = ease(F[k], W[k], k === 'gx' || k === 'gy' ? 9 : 7, dt); nextBlink -= dt; if (nextBlink < 0) { nextBlink = 2.5 + 4 * rnd(t * 7); wink[0] = wink[1] = 1; } for (const i of [0, 1]) wink[i] = max(0, wink[i] - dt * 4.5);
    saccade -= dt; if (saccade < 0) { saccade = .8 + 2 * rnd(t * 3); sx_ = (rnd(t) - .5) * .10; sy_ = (rnd(t + 5) - .5) * .06; }
    talk = max(0, talk - dt); const jw = F.jaw + (talk > 0 ? .10 * abs(sin(t * 11)) * (.5 + .5 * sin(t * 4.3)) : 0);
    hinge(1, 0, -14, -6, jw * .42 + .004 * sin(t * 1.4));
    for (const [i, s] of [[0, -1], [1, 1]]) { const x = s * EYE[0], [, y, z] = EYE, b = sin(min(1, wink[i]) * PI); hinge(6 + i, x, y, z, -F.gy + sy_, F.gx + sx_ - s * .03, 0); const lift = mix(-.66 * F.lid - .02, .10, b); hinge(4 + i, x, y, z, lift + (i ? .05 : 0), 0, s * (.10 + .22 * F.cross)); hinge(8 + i, x, y, z, mix(.62 - .3 * F.low, .10, b * .8), 0, -s * .06); hinge(2 + i, s * 16, 14, 26, -.10 * F.cross + .2 * b * .3, 0, s * (.16 * F.cross - .02 + (i ? .05 : 0))); }
    hinge(10, 0, 8, 28, .03 * sin(t * 1.3) * F.nose + .05 * F.puff, 0, .05 * F.nose * sin(t * 23)); hinge(11, 0, 20, 0, 0); }

  // ---- the way across his cheek, worked out on the skull
  const trail = []; { const K = [[-30.5, -24, -2], [-28, -19, 8], [-25, -14, 18], [-21, -11, 27], [-17.5, -8.5, 31], [-15.6, -5.4, 34]]; const cv = curve(K.map(p => V(...p)), 40); for (const p of cv) { const d = p.clone().sub(V(0, -2, -2)).normalize(), h = hit(d.clone().multiplyScalar(95).add(V(0, -2, -2)), d.clone().negate(), 1); trail.push({ p: h, n: nrm(h, 1) }); } }
  const P = V(), N = V(), D = V(), A3 = V(), B3 = V(), cp = V(), cl = V(), cu = V(0, 1, 0), key = V(), at0 = V(0, -8, 0); let act = 0, w = 0, T = 0, az = 0, laz = 0, haz = 0, el = -.05, dist = 215, va = 0, near = 0, said = {}, st = { x: 0, y: 0 }, side = 0, blow = 0, seen_ = 0, start = 0, bob = 0, shade = 0, last_ = 0, from = { p: V(), l: V(), u: V() };
  const mouth = V(0, -24, 37), S_ = { x: 0, y: 0 };
  const along = (w, o) => { const f = clamp(w, 0, 1) * (trail.length - 1), i = min(trail.length - 2, floor(f)), k = f - i; o.p.copy(trail[i].p).lerp(trail[i + 1].p, k); o.n.copy(trail[i].n).lerp(trail[i + 1].n, k).normalize(); return o; }, o1 = { p: V(), n: V() }, o2 = { p: V(), n: V() };
  const grumble = () => { const s = C.sound; talk = 1.5; if (!s?.c || !s.on) return; const t = s.c.currentTime; for (let i = 0; i < 6; i++) { const o = s.tone(72 + 26 * Math.random(), t + i * .17, .15, .16, 'sawtooth', s.lp, .03, .06); o.frequency.exponentialRampToValueAtTime(58 + 20 * Math.random(), t + i * .17 + .15); } };
  const mutter = (k, text) => { if (said[k]) return; said[k] = 1; C.say(text, '', 0, true); grumble(); };
  const pal = [new THREE.Color(), new THREE.Color()]; const inks = s => { const i = floor(s) % 4, j = (i + 1) % 4, f = ss(.25, .75, s - floor(s)); for (let k = 0; k < 5; k++) { const a = YEAR[i][k], b = YEAR[j][k], v = u.uPal.value[k]; v.set(mix(a >> 16, b >> 16, f) / 255, mix(a >> 8 & 255, b >> 8 & 255, f) / 255, mix(a & 255, b & 255, f) / 255); } };
  const self = {
    own: true, press: 'nearer', show: 400,
    enter(first) {
      act = 0; w = T = va = near = side = blow = bob = shade = 0; said = {}; start = [0, 1, 3, 2][(R.visits_ - 1) % 4] * TURN; az = laz = haz = start; dist = 215; el = -.05; last = -9; Object.assign(F, { jaw: 0, lid: .55, low: .3, cross: .4, gx: .5, gy: .1, puff: 0, nose: 0 }); Object.assign(W, F); wink[0] = wink[1] = 0; nextBlink = 99; talk = 0; poke.value.w = 0;
      U.uAmb.value = .10; U.uAmbC.value.set(1, 1, 1); U.uSoft.value = .5; u.uFog.value = 0; u.uSky.value.set(.80, 1, .02); u.uQuiet.value = 1; u.uPig.value = .8; u.uBold.value = 2.0; U.uExp.value = 1.35; hero.speed = 4; R.shade = shop;
    },
    jump(s, d = 0) { act = 3; T = 20; az = laz = haz = (s - 1) * TURN; va = 0; side = 0; near = d; shade = 1; nextBlink = 99; said = { a: 1, b: 1, c: 1 }; Object.assign(W, { lid: .62, low: .4, cross: .7, gx: 0, gy: 0, jaw: 0, puff: 0 }); Object.assign(F, W); },
    step(dt, h, t, s) {
      T += dt; S_.x = ease(S_.x, s.x * (1 - s.auto), 5, dt); S_.y = ease(S_.y, s.y * (1 - s.auto), 5, dt); const calm = C.calm ? .6 : 1;
      if (act === 0) { // an orchard, as far as anyone knows
        w += dt / 13.5 * (s.held ? 1.8 : 1) * (.35 + .65 * ss(0, 2.5, t)) * (1 - .55 * ss(.8, 1, w)); if (w >= 1) { act = 1; T = 0; } }
      else if (act === 1) { // the lake looks up
        if (T > .5) { W.gx = 0; W.gy = -.2; W.lid = .8; } if (T > 2.2 && !said.k) { said.k = 1; wink[0] = wink[1] = 1; } if (T > 3.1) { W.cross = 1; W.lid = .42; if (R.visits_ < 2) mutter('a', "You are standing in my eye."); } if (T > 5.4) W.puff = 1; if (T > 6.0) { act = 2; T = 0; from.p.copy(cp); from.l.copy(cl); from.u.copy(cu); C.sound?.gust?.(2.6); W.jaw = .55; blow = 1; } }
      else if (act === 2) { if (T > .9) { W.jaw = 0; W.puff = 0; } if (T > 4.6 / calm) { act = 3; T = 0; W.lid = .62; W.low = .5; W.cross = .75; nextBlink = 1.2; } }
      else if (act === 3) { const v = s.auto * .098 * calm + S_.x * .62; va = ease(va, v, 2.2, dt); az += va * dt; el = clamp(ease(el, -.05 - S_.y * .42, 2, dt), -.20, .55); near = clamp(near + (s.held ? dt / 3.4 : -dt / 2.4)); if (T > 100 || abs(az - start) > TAU + .3 && s.auto > .9) near = clamp(near + dt / 2.0); if (near > .02) { W.jaw = ss(.35, .95, near); W.lid = mix(.62, 1, near); } else W.jaw = 0;
        const y = YR(az); if (y > 2.75 && y < 3.4 && T > 6) mutter('b', "I was better looking over there."); if (near > .55) mutter('c', "Hold still."); if (near > .93) { act = 4; T = 0; }
        if (s.tap) { A3.set(s.px, s.py, .5).unproject(C.cam).sub(C.cam.position).normalize(); B3.copy(C.cam.position); let d = 0, ok = 0; for (let i = 0; i < 50; i++) { P.copy(B3).addScaledVector(A3, d); head.worldToLocal(P); const q = skull(P.x, P.y, P.z, 1); if (q < 1.5) { ok = 1; break; } d += max(.5, q * .8); if (d > 500) break; } if (ok) { poke.value.set(...head.localToWorld(P.clone()).toArray(), 5); if (P.z > 0) { wink[P.x < 0 ? 0 : 1] = 1; } C.sound?.pop?.(); mutter('d', "Leave that. It isn't ripe."); } } }
      else if (act === 4) { near = 1; W.jaw = 1; if (!said.z) { said.z = 1; P.copy(mouth).applyMatrix4(head.matrixWorld).project(C.cam); C.go(null, { x: P.x * .5 + .5, y: P.y * .5 + .5 }); } }
      poke.value.w = abs(poke.value.w) < .02 ? 0 : poke.value.w * exp(-dt * 2.4); if (poke.value.w) poke.value.w *= 1; blow = max(0, blow - dt * .35);
      haz = ease(haz, az, 2.4, dt); laz = ease(laz, az, 1.1, dt); head.rotation.y = haz; head.rotation.x = act > 1 ? -.02 - el * .25 : 0; head.updateMatrixWorld(); if (act === 3) { W.gx = clamp((az - haz) * 1.0 + S_.x * .1, -.4, .4); W.gy = clamp(el * .55 - .02, -.2, .3); }
      const yr = YR(act > 1 ? az : start); U.uRoomT.value.set(yr, 0, 0, blow); sow(yr); inks(yr); pose(dt, t);
      shade = ease(shade, act >= 2 ? 1 : 0, 1.2, dt); R.shadeK = .50 * shade * (rnd(floor(t * 14)) < .02 ? .8 : 1);
      // the key light is somewhere over your shoulder; on his cheek it's the late sun
      const lo = act === 0 ? 0 : act === 1 ? 0 : ss(0, 3, act === 2 ? T : 9), la = laz + mix(-1.75, -.72, lo); key.set(sin(la) * 250, mix(120, 150, lo), cos(la) * 250); R.light(0, key, [1, .95, .86], 3.1, 260, 0); R.light(1, D.set(sin(laz + 1.5) * 150, 10, cos(laz + 1.5) * 150), [.72, .84, 1], .55, 120, 0); R.light(2, D.set(sin(laz) * 160, 60, cos(laz) * 160), [1, .96, .9], .5, 200, 0);
      // the other lamp, the one that draws the shop, stands just behind his neck
      shop.position.set(-sin(laz) * 44, 0, -cos(laz) * 44); shop.rotation.y = laz; shop.updateMatrixWorld(); hero.p.set(-sin(laz) * 55, 2, -cos(laz) * 55);
    },
    shadeFrom: (h, o) => o.copy(shop.position),
    view(cam, dt, t, snap) {
      const asp = cam.aspect, tall = asp < 1; let fov = tall ? 60 : 40, D0 = tall ? 205 / max(.42, min(1, asp * 1.9)) * .92 : 218;
      // round him
      const e = el, d = mix(D0, 44, ss(0, 1, near)); P.set(sin(az) * cos(e) * d, sin(e) * d - 14 * (1 - near) - 22 * near, cos(az) * cos(e) * d); N.set(0, mix(-3, -23, near), 0).addScaledVector(A3.set(sin(haz), 0, cos(haz)), 30 * near);
      if (act < 2) { along(w, o1); along(w + .06, o2); const hgt = 6.2 - 1.2 * ss(.6, 1, w) + .25 * sin(t * 1.9) * (C.calm ? 0 : 1); cp.copy(o1.p).addScaledVector(o1.n, hgt - S_.y * 1.4); D.set(-EYE[0], EYE[1] + 3, EYE[2] + ER * .9); const q = ss(.35, .9, w); cl.copy(o2.p).addScaledVector(o2.n, hgt - 1.2).sub(cp).normalize().multiplyScalar(12).add(cp).lerp(D, q); A3.copy(cl).sub(cp); B3.crossVectors(A3, o1.n).normalize(); cl.addScaledVector(B3, S_.x * A3.length() * .5); cp.addScaledVector(B3, S_.x * 1.2); cu.copy(o1.n); fov = tall ? 72 : 58; head.updateMatrixWorld(); cp.applyMatrix4(head.matrixWorld); cl.applyMatrix4(head.matrixWorld); cu.transformDirection(head.matrixWorld); }
      else if (act === 2) { const L = 4.6 / (C.calm ? .6 : 1), k = 1 - pow(1 - clamp(T / L), 3.2), k2 = ss(0, .8, k); A3.copy(P).sub(from.p); cp.copy(from.p).addScaledVector(A3, k); cl.copy(from.l).lerp(N, k2); cu.copy(from.u).lerp(B3.set(0, 1, 0), k2).normalize(); fov = mix(tall ? 72 : 58, fov, k2) + (C.calm ? 0 : 14 * sin(k * PI) * (1 - k)); }
      else { cp.copy(P); cl.copy(N); cu.set(0, 1, 0); }
      cam.position.copy(cp); cam.up.copy(cu); cam.fov = fov; cam.near = act < 2 ? .3 : 2; cam.lookAt(cl);
    },
    shadow: () => ({ at: at0, fov: act < 2 ? 24 : 30, near: 60, far: 480 }),
  };
  return self;
}
