// Odd socks. Why there's always one missing, and who's got it.
import * as THREE from '../lib/three.module.js';
import { NOISE } from '../ink.js';
const TAU = Math.PI * 2, hyp = Math.hypot, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const H1 = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
// ---- the inks. Five of them, and what you get where two go over each other
const N = 0, R = 1, Y = 2, G = 3, C = 4, D = 5, P = 6, T = 7, O = 8, K = 9, L = 10, B = 11, I = 12, H = 13, S = 14, W = 15;
// navy, raspberry, mustard, mint, cream | deep raspberry, pink, teal, rust, darkest, pale mint, brown, slate, straw, tan, white
const INKS = [0x1b2547, 0xc42d58, 0xe3a82f, 0x74c3a4, 0xf8eed8, 0x8c1d45, 0xeba79d, 0x2f7472, 0xcf6a35, 0x111833, 0xc3e3cf, 0x74383a, 0x3a4a78, 0xf3d182, 0xdba274, 0xfdf8ea];
// ---- cloth by the yard. Each one's a square that repeats: x and y from 0 to 1, and out comes an ink
const fr = x => x - Math.floor(x), ab = Math.abs, cell = (x, n) => Math.floor(x * n), ring = (x, y) => hyp(x - .5, y - .5);
const m2 = (a, b) => ((a % b) + b) % b;
const CLOTH = {
  check: (x, y) => (cell(x, 4) + cell(y, 4)) % 2 ? C : N,
  pin: (x, y) => ab(fr(x * 4) - .5) < .07 ? C : N,
  spots: (x, y) => { const j = cell(y, 4), q = hyp(fr(x * 4 + (j % 2) * .5) - .5, fr(y * 4) - .5); return q < .25 ? C : R; },
  night: (x, y) => { const j = cell(y, 4), q = hyp(fr(x * 4 + (j % 2) * .5) - .5, fr(y * 4) - .5); return q < .13 ? Y : N; },
  // three-sided flags
  flags: (x, y) => { const u = fr(x * 4), v = fr(y * 4), j = cell(y, 4), i = cell(x, 4); return v > 2 * ab(u - .5) ? ((i + j) % 3 ? C : Y) : R; },
  flagsN: (x, y) => { const u = fr(x * 4), v = fr(y * 4), j = cell(y, 4), i = cell(x, 4); return v > 2 * ab(u - .5) ? ((i + j) % 4 ? G : C) : N; },
  // fish scales
  scales: (x, y) => { for (let k = 0; k < 3; k++) { const yy = y * 6 - (2 - k) * 1, j = Math.floor(yy) + 0, u = fr(x * 4 + (j % 2 ? .5 : 0)) - .5; } let best = N; const n = 4, m = 8; for (let j = Math.floor(y * m) + 2; j >= Math.floor(y * m) - 1; j--) { const u = fr(x * n + (((j % 2) + 2) % 2) * .5) - .5, v = (y * m - j) / 2, q = hyp(u, v); if (q < .52) best = q > .43 ? G : q > .30 ? T : q > .17 ? G : T; } return best; },
  scalesR: (x, y) => { let best = D; const n = 4, m = 8; for (let j = Math.floor(y * m) + 2; j >= Math.floor(y * m) - 1; j--) { const u = fr(x * n + (((j % 2) + 2) % 2) * .5) - .5, v = (y * m - j) / 2, q = hyp(u, v); if (q < .52) best = q > .43 ? Y : q > .30 ? R : q > .15 ? D : Y; } return best; },
  // diamonds, for a clown or a king
  harl: (x, y) => { const u = x * 2, v = y * 2, a = Math.floor(u + v), b = Math.floor(u - v + 8); return (a + b) % 2 ? ((a % 2 + 2) % 2 ? R : Y) : C; },
  harlN: (x, y) => { const u = x * 2, v = y * 2, a = Math.floor(u + v), b = Math.floor(u - v + 8), e = Math.min(ab(fr(u + v) - .5), ab(fr(u - v) - .5)); return (a + b) % 2 ? G : (a % 2 ? C : R); },
  // rounds inside rounds, the way he painted her dress
  rounds: (x, y) => { let c = R; for (const [a, b, r, k] of [[.25, .25, .23, 0], [.75, .22, .15, 1], [.62, .68, .27, 2], [.14, .72, .15, 3], [.98, .98, .12, 4], [.44, .02, .08, 5], [.92, .52, .07, 3], [.38, .47, .06, 4]]) { let u = ab(x - a), v = ab(y - b); u = Math.min(u, 1 - u); v = Math.min(v, 1 - v); const q = hyp(u, v) / r; if (q < 1) { const s = [[Y, N, C], [N, Y, R], [C, R, Y], [Y, C, N], [N, C, Y], [C, N, C]][k]; c = q > .72 ? s[0] : q > .4 ? s[1] : s[2]; } } return c; },
  roundsN: (x, y) => { let c = N; for (const [a, b, r, k] of [[.25, .25, .23, 0], [.75, .22, .15, 1], [.62, .68, .27, 2], [.14, .72, .15, 3], [.98, .98, .12, 4], [.44, .02, .08, 5], [.92, .52, .07, 3], [.38, .47, .06, 4]]) { let u = ab(x - a), v = ab(y - b); u = Math.min(u, 1 - u); v = Math.min(v, 1 - v); const q = hyp(u, v) / r; if (q < 1) { const s = [[G, N, C], [C, T, G], [T, G, N], [Y, N, Y], [G, C, T], [C, N, C]][k]; c = q > .72 ? s[0] : q > .4 ? s[1] : s[2]; } } return c; },
  // the oblongs from the man's side of the same picture
  slabs: (x, y) => { const i = cell(x, 8), j = cell(y, 4), h = H1(i * 3 + j * 17 + 5), u = fr(x * 8), v = fr(y * 4); return u < .12 || v < .06 ? Y : h > .66 ? N : h > .33 ? C : h > .18 ? Y : H; },
  curls: (x, y) => { const i = cell(x, 2), j = cell(y, 2), u = fr(x * 2) - .5, v = fr(y * 2) - .5, s = (i + j) % 2 ? 1 : -1, r = hyp(u, v), a = Math.atan2(v * s, u); if (r > .46) return N; return fr(r * 6.2 - a / TAU) < .5 ? Y : N; },
  curlsG: (x, y) => { const i = cell(x, 2), j = cell(y, 2), u = fr(x * 2) - .5, v = fr(y * 2) - .5, s = (i + j) % 2 ? 1 : -1, r = hyp(u, v), a = Math.atan2(v * s, u); if (r > .47) return T; return fr(r * 6.2 - a / TAU) < .5 ? G : T; },
  curlsR: (x, y) => { const i = cell(x, 2), j = cell(y, 2), u = fr(x * 2) - .5, v = fr(y * 2) - .5, s = (i + j) % 2 ? 1 : -1, r = hyp(u, v), a = Math.atan2(v * s, u); if (r > .47) return D; return fr(r * 6.2 - a / TAU) < .5 ? R : D; },
  // meadow
  meadow: (x, y) => { let c = T; const fl = [[.2, .2, .11, R, Y], [.7, .3, .13, C, Y], [.45, .62, .10, Y, R], [.9, .75, .11, P, N], [.16, .8, .12, C, R], [.62, .92, .08, R, C], [.95, .08, .08, Y, N]]; const lf = fr(x * 6 + .5 * cell(y, 6)), lg = fr(y * 6); if (hyp((lf - .5) * 1.0 + (lg - .5) * .8, (lf - .5) * .8 - (lg - .5) * .9) < .34 && ab((lf - .5) * .8 - (lg - .5) * .9) < .10) c = G; for (const [a, b, r, p, m] of fl) { let u = x - a, v = y - b; u -= Math.round(u); v -= Math.round(v); const q = hyp(u, v), t = Math.atan2(v, u), k = r * (.72 + .28 * Math.cos(t * 5)); if (q < k * .34) c = m; else if (q < k) c = p; } return c; },
  meadowN: (x, y) => { let c = N; const fl = [[.2, .2, .11, Y, R], [.7, .3, .13, C, Y], [.45, .62, .10, G, Y], [.9, .75, .11, P, R], [.16, .8, .12, C, R], [.62, .92, .08, R, Y], [.95, .08, .08, Y, C]]; for (const [a, b, r, p, m] of fl) { let u = x - a, v = y - b; u -= Math.round(u); v -= Math.round(v); const q = hyp(u, v), t = Math.atan2(v, u), k = r * (.72 + .28 * Math.cos(t * 5)); if (q < k * .34) c = m; else if (q < k) c = p; } return c; },
  // water
  sea: (x, y) => { const j = cell(y, 6), v = fr(y * 6), w = .5 + .34 * Math.sin(x * TAU * 2 + j * 2.1); return ab(v - w) < .13 ? G : T; },
  seaN: (x, y) => { const j = cell(y, 6), v = fr(y * 6), w = .5 + .34 * Math.sin(x * TAU * 2 + (j % 3) * 2.1); return ab(v - w) < .11 ? I : K; },
  brick: (x, y) => { const j = cell(y, 8), u = fr(x * 4 + (j % 2) * .5), v = fr(y * 8); return u < .07 || v < .13 ? C : H1(Math.floor(x * 4 + (j % 2) * .5) * 5 % 20 + j * 11) > .72 ? O : R; },
  stripes: (x, y) => fr(x * 4) < .5 ? C : R,
  stripesN: (x, y) => fr(x * 4) < .5 ? C : N,
  stripesY: (x, y) => { const u = fr(x * 4); return u < .42 ? Y : u < .5 ? N : u < .92 ? C : N; },
  bands: (x, y) => fr(y * 4) < .5 ? G : C,
  bandsR: (x, y) => fr(y * 3) < .5 ? R : C,
  hound: (x, y) => { const u = cell(x, 32) % 8, v = cell(y, 32) % 8; const a = u < 4, b = v < 4; const k = a && b ? 1 : a !== b ? ((u + v) % 8 < 4 ? 1 : 0) : 0; return k ? N : C; },
  plaid: (x, y) => { const u = fr(x * 2), v = fr(y * 2), a = u < .28, b = v < .28; if (ab(u - .64) < .025 || ab(v - .64) < .025) return Y; return a && b ? N : a || b ? D : R; },
  plaidG: (x, y) => { const u = fr(x * 2), v = fr(y * 2), a = u < .28, b = v < .28; if (ab(u - .64) < .025 || ab(v - .64) < .025) return C; return a && b ? N : a || b ? T : G; },
  fur: (x, y) => { const j = cell(y, 5), u = fr(x * 5 + (j % 2) * .5) - .5, v = fr(y * 5); return v > .25 && v < .75 && ab(u) < .09 * (1 - ab(v - .5) * 1.6) + .03 ? N : W; },
  leaves: (x, y) => { const i = cell(x, 3), u = fr(x * 3) - .5, v = fr(y * 4 + (i % 2) * .5) - .5, s = ab(u); if (s < .035) return N; const k = hyp((s - .23) * 1.6 + (v - .0) * 1.1, ((s - .23) * 1.1 - v * 1.6) * 2.3); return k < .36 ? (u > 0 ? T : N) : G; },
  blocks: (x, y) => { const u = fr(x * 2), v = fr(y * 2), m = Math.max(ab(u - .5), ab(v - .5)); return m > .40 ? C : m > .30 ? N : m > .20 ? C : m > .1 ? N : Y; },
  blocksR: (x, y) => { const u = fr(x * 3), v = fr(y * 3), m = Math.max(ab(u - .5), ab(v - .5)); return m > .40 ? R : m > .26 ? C : m > .13 ? R : C; },
  tiles: (x, y) => { const u = fr(x * 2), v = fr(y * 2), i = cell(x, 2), j = cell(y, 2), m = Math.max(ab(u - .5), ab(v - .5)); return m > .47 ? T : ab(u - .5) + ab(v - .5) < .16 ? R : L; },
  moon: (x, y) => { let c = L; for (const [a, b, r] of [[.22, .24, .15], [.7, .2, .08], [.62, .62, .19], [.15, .7, .09], [.95, .9, .1], [.4, .93, .06], [.88, .42, .06], [.36, .5, .05]]) { let u = x - a, v = y - b; u -= Math.round(u); v -= Math.round(v); const q = hyp(u, v) / r; if (q < 1) c = hyp(u + r * .18, v - r * .2) / r < .82 ? I : C; } return c; },
  hide: (x, y) => { let a = 9, b = 9; for (let j = -1; j < 5; j++) for (let i = -1; i < 5; i++) { const w = m2(i, 4) + m2(j, 4) * 4, X = (i + .5 + .55 * (H1(w + 3) - .5) + (j % 2 ? .3 : 0)) / 4, Q = (j + .5 + .55 * (H1(w + 40) - .5)) / 4, d = hyp(x - X, y - Q); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a > .035 ? O : H; },
  plume: (x, y) => { const j = Math.floor(y * 5), u = fr(x * 5 + (j % 2 ? .5 : 0)) - .5, v = fr(y * 5); return ab(u) < .36 * Math.sqrt(v) && v < .92 ? (ab(u) < .04 ? N : C) : N; },
  petals: (x, y) => { const u = fr(x * 3) - .5, v = fr(y * 3) - .5, r = hyp(u, v), t = Math.atan2(v, u), k = .30 + .13 * ab(Math.cos(t * 2)); return r < .09 ? Y : r < k ? C : r < k + .045 ? R : P; },
  lace: (x, y) => { const j = Math.floor(y * 5), u = fr(x * 5 + (j % 2 ? .5 : 0)) - .5, v = fr(y * 5) - .5, r = hyp(u, v); return r < .10 || (r > .26 && r < .33) ? P : W; },
  ivy: (x, y) => { const v = y * 3, w = .5 + .22 * Math.sin(v * TAU / 3 * 3); const u = fr(x * 3); if (ab(u - w) < .05) return G; const k = fr(v * 2), s = Math.floor(v * 2) % 2 ? 1 : -1; const a = u - w - s * .2, b = k - .5; return hyp(a * 1.4 + b * .5, (b * .8 - a * .6) * 1.7) < .22 ? (s > 0 ? G : T) : N; },
  sand: (x, y) => { const j = Math.floor(y * 10), u = fr(x * 6 + H1(j) ) - .5, v = fr(y * 10) - .5; return hyp(u, v * .7) < .11 ? O : Y; },
  grass: (x, y) => { const j = Math.floor(y * 6), u = fr(x * 8 + (j % 2 ? .5 : 0)) - .5, v = fr(y * 6); return ab(ab(u) - v * .32) < .07 && v < .8 ? G : T; },
  snow: (x, y) => { const j = Math.floor(y * 4), i = Math.floor(x * 4 + (j % 2 ? .5 : 0)), u = fr(x * 4 + (j % 2 ? .5 : 0)) - .5, v = fr(y * 4) - .5, a = Math.atan2(v, u), r = hyp(u, v); return r < .32 && (ab(Math.sin(a * 3)) * r < .045 || (r > .17 && r < .23 && ab(Math.sin(a * 3)) < .5)) ? T : W; },
  stage: (x, y) => { const u = fr(x * 2) - .5; return ab(u) > .46 ? K : fr(y * 2 - ab(u) * 1.2) < .10 ? Y : u < 0 ? R : D; },
  lions: (x, y) => { const i = cell(x, 2), j = cell(y, 2), u = fr(x * 2) - .5, v = fr(y * 2) - .5, o = (i + j) % 2, d = ab(u) + ab(v); return ab(u) < .07 && ab(v) < .30 || ab(v) < .07 && ab(u) < .30 || (hyp(ab(u) - .28, ab(v) - 0) < .09 || hyp(ab(u), ab(v) - .28) < .09) ? (o ? Y : R) : o ? R : Y; },
  ice: (x, y) => { const f = (a, b, r, t) => { let u = x - a, v = y - b; u -= Math.round(u); v -= Math.round(v); const q = hyp(u, v * 2.2); return ab(q - r) < .012 && Math.atan2(v, u) > t; }; return f(.3, .3, .2, -1) || f(.3, .3, .12, -2) || f(.8, .7, .25, 0) || f(.7, .15, .1, -2.4) ? W : L; },
  cogs: (x, y) => { let c = D; for (const [a, b, r, k] of [[.27, .28, .22, Y], [.72, .62, .26, O], [.2, .78, .14, C], [.78, .1, .12, C]]) { let u = x - a, v = y - b; u -= Math.round(u); v -= Math.round(v); const q = hyp(u, v), t = Math.atan2(v, u), R_ = r * (fr(t / TAU * Math.round(r * 52)) < .5 ? 1 : .84); if (q < R_ && q > r * .34) c = q < r * .66 && q > r * .5 ? D : k; } return c; },
  wicker: (x, y) => { const i = cell(x, 6), j = cell(y, 8), v = fr(y * 8), u = fr(x * 6); return (i + j) % 2 ? (v < .14 ? B : O) : (u < .16 || u > .84 ? B : Y); },
  balloon: (x, y) => { const u = fr(x * 2); return u < .25 ? R : u < .5 ? C : u < .75 ? Y : C; },
  stripesNi: (x, y) => { const u = fr(x * 3); return u < .12 ? R : u > .5 && u < .54 ? R : L; },
  wash: (x, y) => { const u = fr(x * 2) - .5, v = fr(y * 2 + (Math.floor(x * 2) % 2 ? .5 : 0)) - .5, d = Math.max(ab(u), ab(v)); return d < .05 || d > .11 && d < .17 ? R : P; },
};
const CL = Object.keys(CLOTH), F = Object.fromEntries(CL.map((k, i) => [k, 32 + i])), CT = 128;
const rgb8 = i => [INKS[i] >> 16, INKS[i] >> 8 & 255, INKS[i] & 255], RGB = INKS.map((_, i) => rgb8(i));
// woven once, off to one side, before anybody arrives
function weave() { const o = new Uint8Array(CT * CT * 4 * CL.length), g = new Uint8Array(CT * CT), m = CT - 1; let q = 0; for (const k of CL) { const f = CLOTH[k]; for (let j = 0; j < CT; j++) for (let i = 0; i < CT; i++) g[j * CT + i] = f((i + .5) / CT, (j + .5) / CT); // only the edges want doing carefully
  for (let j = 0; j < CT; j++) for (let i = 0; i < CT; i++) { const c = g[j * CT + i], l = (i + m) & m, r = (i + 1) & m, u = ((j + m) & m) * CT, d = ((j + 1) & m) * CT; let R_ = RGB[c]; if (g[j * CT + l] !== c || g[j * CT + r] !== c || g[u + i] !== c || g[d + i] !== c || g[u + l] !== c || g[d + r] !== c) { const t = [0, 0, 0]; for (let s = 0; s < 4; s++) { const z = RGB[f((i + .25 + .5 * (s & 1)) / CT, (j + .25 + .5 * (s >> 1)) / CT)]; for (let n = 0; n < 3; n++) t[n] += z[n] / 4; } R_ = t; } o[q++] = R_[0]; o[q++] = R_[1]; o[q++] = R_[2]; o[q++] = 255; } } return o; }
// ---- forty socks. Each is a knitting chart, 24 stitches across and 136 rows from the cuff to the toe. x runs from the back of the leg to the front
// 0 the colour of the sock (raspberry or mint, nobody knows till you look), 1 cream, 2 navy, 3 mustard, 4 a darker one of the same, 5 a paler one
const SW = 24, SL = 136, m_ = (a, b) => ((a % b) + b) % b;
const pic = s => { const r = s.trim().split(/\s+/), h = r.length, w = r[0].length; return { w, h, at: (x, y) => { const c = r[m_(y, h)][m_(x, w)]; return c === '.' ? -1 : +c; } }; };
const PICS = {
  star: pic(`...1........1... ..11........11.. .111........111. 1111.11..11.1111 ....111..111.... ...1111..1111... ..111.1..1.111.. ........1....... ........1....... ..111.1..1.111.. ...1111..1111... ....111..111.... 1111.11..11.1111 .111........111. ..11........11.. ...1........1...`),
  heart: pic(`.11..11..... 11111111.... 11111111.... 11111111.... .111111..... ..1111...... ...11....... ............ ............`),
  fish: pic(`............ ....1111.... 1..111111... 11.1111211.. 1111111111.. 11.111111... 1...1111.... ............ ............ ............`),
  bird: pic(`............ .22......22. .222....222. ..222..222.. ...222222... ....2222.... .....22..... ....2..2.... ............ ............`),
  ant: pic(`............ .2..2..2.... ..2.2.2..22. .2222222222. .2222222222. ..2.2.2..22. .2..2..2.... ............`),
  moon: pic(`........................ ...1111......1111....... ..111111....11111....... .11111111..1111......... .11111111..1111......... .11111111..1111......... ..111111....11111....... ...1111......1111....... ........................ ........................`),
  eye: pic(`............ ....2222.... ..22111122.. .2111221112. 211122221112 .2111221112. ..22111122.. ....2222.... ............ ............`),
  tulip: pic(`...3.3.3.... ...33333.... ...33333.... ....333..... .....2...... .2...2...2.. .22..2..22.. ..22.2.22... ...22222.... .....2...... .....2...... ............`),
  cherry: pic(`.....22..... ....2.2..... ...2...2.... ..2.....2... .33....333.. 3333..33333. 3133..31333. 3333..33333. .33....333.. ............ ............`),
  brolly: pic(`.....2...... ...33333.... ..3323233... .332323233.. 33332323333. .....2...... .....2...... .....2...... ...2.2...... ...222...... ............ ............`),
  cup: pic(`............ .11111111... .11111111111 .11111111..1 .11111111..1 .11111111111 ..111111.... ...1111..... .1111111111. ............ ............ ............`),
  key: pic(`111111111111 1.........1. 1.1111111.1. 1.1.....1.1. 1.1.111.1.1. 1.1...1.1.1. 1.11111.1.1. 1.......1.1. 111111111.1. ..........1. 111111111111 ............`),
  duck: pic(`............ ......333... .....33233.. .....333322. .3...333.... .33.33333... .333333333.. .33333333... ..333333.... ....2.2..... ...22.22.... ............`),
  leaf: pic(`...........2 ..44.......2 .4444.....2. .44444...2.. ..4444..2... ...444.2.... ......22.... .....2..44.. ....2..4444. ...2..44444. ..2...4444.. .2....444... 2........... 2...........`),
  house: pic(`.....2...... ....222..... ...22222.... ..2222222... .222222222.. ..1111111... ..1331331... ..1331331... ..1111111... ..1122111... ..1122111... ............`),
  bolt: pic(`....333..... ...333...... ..333....... .3333333.... ....333..... ...333...... ..333....... ..33........ ..3......... ............`),
  mush: pic(`............ ...3333..... ..331333.... .33333133... .31333333... .33331333... ....11...... ....11...... ....11...... ...1111..... ............ ............`),
  ship: pic(`.....2...... .....21..... .....211.... ....1211.... ...11211.... ..111211.... .....2...... 222222222... .2222222.... ..22222..... 1.1.1.1.1.1. .1.1.1.1.1.1`),
  wee: pic(`............ ..1111...... ..3333...... ..1111...... ..1111...... ..1111...... ..11111..... ..1111133... ...111133... ............ ............ ............`),
  bee: pic(`............ ...11.11.... ....111..... ..2323232... .323232323.. ..2323232... ............ ............ ............ ............`),
  whale: pic(`....1....1.............. .....1..1............... ......11................ ......11.........22...22. ...22222222.......22.22. ..22222222222......222.. .2122222222222....222... .22222222222222222222... .2222222222222222222.... ..111122222222222....... ....1111222222.......... ........................ ........................ ........................`),
};
// most of them have a cuff, a heel and a toe in something else
const heel = (x, j, g = 1) => ab(j - 82) < 15 * g - x * 1.25, toe = (x, j) => j > 121 + 3 * ab(x - 11.5) / 11.5, rib = (x, a, b) => m_(x, 4) < 2 ? a : b;
const knitted = (f, { cuff = 2, cuff2 = cuff, heelC = 2, toeC = heelC, rows = 12, line = -1 } = {}) => (x, j) => j < rows ? (cuff2 === cuff ? cuff : rib(x, cuff, cuff2)) : heelC >= 0 && heel(x, j) ? heelC : toeC >= 0 && toe(x, j) ? toeC : line >= 0 && j < rows + 2 ? line : f(x, j - rows);
const over = (p, bg = 0, { gap = 0, half = 0, dx = 0, dy = 0 } = {}) => (x, j) => { const h = p.h + gap, r = Math.floor((j + dy) / h), y = m_(j + dy, h), v = y < p.h ? p.at(x + dx + (r % 2 ? half : 0), y) : -1; return v < 0 ? (typeof bg === 'function' ? bg(x, j) : bg) : v; };
const hoops = (list) => { let h = 0; for (const [n] of list) h += n; return (x, j) => { let y = m_(j, h); for (const [n, f] of list) { if (y < n) return typeof f === 'function' ? f(x, y) : f; y -= n; } return 0; }; };
const SOCKS = [
  // stripes, all sorts
  knitted((x, j) => m_(j, 14) < 7 ? 0 : 1),
  knitted(hoops([[9, 0], [2, 2], [3, 3], [2, 2], [9, 0], [3, 1]]), { cuff: 3, heelC: 3 }),
  knitted((x, j) => m_(x, 6) < 3 ? 0 : 1, { cuff: 2, heelC: 2 }),
  knitted((x, j) => m_(x + j, 12) < 7 ? 0 : m_(x + j, 12) < 9 ? 2 : 1, { cuff: 0, heelC: 2 }),
  knitted((x, j) => { let a = 0, s = 2, k = 0; while (a + s <= j) { a += s; s = [2, 3, 5, 8, 13, 8, 5, 3][++k % 8]; } return k % 2 ? 1 : 0; }, { cuff: 1, heelC: 3 }),
  // spots
  knitted((x, j) => { const r = Math.floor(j / 8); return hyp(m_(x + (r % 2) * 6, 12) - 5.5, m_(j, 8) - 3.5) < 3.3 ? 1 : 0; }),
  knitted((x, j) => { const r = Math.floor(j / 5); return m_(x + (r % 2) * 3, 6) < 2 && m_(j, 5) < 2 ? 3 : 0; }, { cuff: 3, heelC: 3 }),
  knitted((x, j) => { const r = Math.floor(j / 12), q = hyp(m_(x + (r % 2) * 6, 12) - 5.5, m_(j, 12) - 5.5), k = 1.2 + 4.6 * j / 122; return q < k ? 2 : 0; }, { cuff: 0, heelC: 0, toeC: 2 }),
  knitted((x, j) => { const q = hyp(m_(x, 12) - 5.5, m_(j, 12) - 5.5); return q < 1.8 ? 3 : q < 3.4 ? 0 : q < 5 ? 1 : 0; }, { cuff: 1, heelC: 1 }),
  // squares
  knitted((x, j) => (Math.floor(x / 4) + Math.floor(j / 4)) % 2 ? 1 : 0),
  knitted((x, j) => (Math.floor(x / 2) + Math.floor(j / 2)) % 2 ? 2 : 0, { cuff: 3, heelC: 3 }),
  knitted((x, j) => { const a = m_(x, 8) < 4, b = m_(j, 8) < 4; return a && b ? 0 : a || b ? 5 : 1; }, { cuff: 0, heelC: 0 }),
  knitted((x, j) => { const m = Math.max(ab(m_(x, 12) - 5.5), ab(m_(j, 12) - 5.5)); return m > 5 ? 0 : m > 4 ? 1 : m > 2 ? 0 : m > 1 ? 1 : 0; }, { cuff: 1, heelC: 2 }),
  knitted((x, j) => m_(j, 24) < 8 ? ((Math.floor(x / 2) + Math.floor(j / 2)) % 2 ? 2 : 1) : 0, { cuff: 2, heelC: 2 }),
  knitted((x, j) => { const r = Math.floor(j / 6); return m_(j, 6) === 0 || m_(x + (r % 2) * 4, 8) === 0 ? 1 : 0; }, { cuff: 4, heelC: 4 }),
  // points
  knitted((x, j) => { const u = m_(x, 12) - 5.5, d = ab(u) + ab(m_(j, 24) - 11.5) * .5, l = ab(m_(x + j * .5, 12) - 5.5) < .6 || ab(m_(x - j * .5, 12) - 5.5) < .6; return l ? 1 : d < 5.6 ? 4 : 0; }, { cuff: 4, heelC: 4 }),
  knitted((x, j) => { const y = m_(j + ab(m_(x, 12) - 5.5) * 1.0, 18); return y < 6 ? 0 : y < 9 ? 1 : y < 15 ? 0 : 2; }, { cuff: 0, heelC: 2 }),
  knitted((x, j) => { const v = m_(j, 12), u = m_(x, 12); return v > 2 * ab(u - 5.5) ? (Math.floor(j / 12) % 2 ? 3 : 1) : 0; }, { cuff: 2, heelC: 2 }),
  knitted((x, j) => { const c = Math.floor(x / 6), y = m_(j + (c % 2 ? x : -x), 6); return y < 3 ? 0 : 4; }, { cuff: 1, heelC: 1 }),
  knitted((x, j) => { const u = m_(x, 8), v = m_(j, 8), a = u < 4, b = v < 4; return (a && b) || (a !== b && m_(u + v, 8) < 4) ? 2 : 0; }, { cuff: 0, heelC: 0 }),
  knitted((x, j) => m_(x + j, 12) < 2 || m_(x - j, 12) < 2 ? 1 : ab(m_(x, 12) - 6.5) < 1 && ab(m_(j, 12) - 0) < 1 ? 3 : 0, { cuff: 1, heelC: 3 }),
  // out of the north
  knitted(over(PICS.star, 0, { gap: 4, dx: 4, dy: -2 }), { cuff: 1, heelC: 1 }),
  knitted(hoops([[2, 1], [3, (x, y) => m_(x, 4) < 2 ? 0 : 1], [2, 1], [4, 0], [5, (x, y) => ab(m_(x, 6) - 2.5) + ab(y - 2) < 2.6 ? 3 : 0], [4, 0], [2, 2], [3, (x, y) => m_(x + y, 3) === 0 ? 1 : 2], [2, 2], [5, 0]]), { cuff: 2, heelC: 0, toeC: 2 }),
  knitted(hoops([[7, (x, y) => { const u = ab(m_(x, 8) - 3.5), v = ab(y - 3); return u + v < 3.6 && u + v > 1.6 ? 1 : 0; }], [3, 0], [2, (x, y) => m_(x + y, 2) ? 1 : 0], [3, 0]]), { cuff: 1, cuff2: 0, heelC: 1 }),
  // things
  knitted(over(PICS.heart, 0, { half: 6 }), { cuff: 1, heelC: 1 }),
  knitted(over(PICS.fish, 0, { half: 6 }), { cuff: 2, heelC: 2 }),
  knitted(over(PICS.bird, 0, { half: 6, gap: 1 }), { cuff: 2, heelC: 2 }),
  knitted((x, j) => { const p = PICS.ant, r = Math.floor(j / 16), y = m_(j, 16), v = y < 8 ? p.at((r % 2 ? 23 - x : x) + 3, y) : -1; return v < 0 ? (y === 11 ? 5 : 0) : v; }, { cuff: 0, heelC: 0, toeC: 2 }),
  knitted((x, j) => { const y = j - 6; return y < 0 ? 0 : y < 40 && Math.floor(y / 10) < 4 ? Math.max(0, PICS.moon.at(x + Math.floor(y / 10) * 6, y)) : Math.max(0, PICS.moon.at(x + 12, y)); }, { cuff: 2, heelC: 2 }),
  knitted(over(PICS.eye, 0, { half: 6 }), { cuff: 1, heelC: 2 }),
  knitted(over(PICS.tulip, 0, { half: 6, gap: 1 }), { cuff: 3, heelC: 3 }),
  knitted(over(PICS.cherry, 0, { half: 6 }), { cuff: 2, heelC: 2 }),
  knitted(over(PICS.brolly, 0, { half: 6 }), { cuff: 3, heelC: 2 }),
  knitted(over(PICS.cup, 0, { half: 6 }), { cuff: 1, heelC: 2 }),
  knitted((x, j) => m_(j, 24) < 12 ? (PICS.key.at(x, m_(j, 24)) < 0 ? 0 : 1) : 0, { cuff: 2, heelC: 2 }),
  knitted(over(PICS.duck, 0, { half: 6 }), { cuff: 3, heelC: 3 }),
  knitted((x, j) => { const v = PICS.leaf.at(x, j); return v < 0 ? 0 : v; }, { cuff: 4, heelC: 4 }),
  knitted(over(PICS.house, 0, { half: 6 }), { cuff: 2, heelC: 2 }),
  knitted(over(PICS.wee, 0, { half: 6 }), { cuff: 1, heelC: 3 }),
  knitted((x, j) => { const y = m_(j, 28); return y < 14 ? Math.max(0, PICS.whale.at(x, y)) : m_(j, 28) > 20 && m_(j, 28) < 22 ? (m_(x, 4) < 2 ? 1 : 0) : m_(j, 28) === 22 ? (m_(x, 4) < 2 ? 0 : 1) : 0; }, { cuff: 1, heelC: 1 }),
];
const DYE = [[R, C, N, Y, D, P], [G, C, N, Y, T, L]];
// every chart twice, once each way it could turn out
function knitting() { const o = new Uint8Array(SW * SL * 4 * SOCKS.length * 2); let q = 0; for (const f of SOCKS) for (let c = 0; c < 2; c++) for (let j = 0; j < SL; j++) for (let i = 0; i < SW; i++) { const k = RGB[DYE[c][f(SW - 1 - i, j)]]; o[q++] = k[0]; o[q++] = k[1]; o[q++] = k[2]; o[q++] = 255; } return o; }
// ---- the pen. Flat shapes, no outlines. x across, y up, feet on nought
// a smooth line through some points. Put a 1 after a point to make a corner of it
function through(P, closed, cx, step = 2.2) {
  const n = P.length, out = [], at = i => P[(i + n) % n], cr = p => p[cx] === 1, last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const b = at(i), c = at(i + 1); let a = !closed && i === 0 || cr(b) ? null : at(i - 1), d = !closed && i === last - 1 || cr(c) ? null : at(i + 2);
    const L = hyp(c[0] - b[0], c[1] - b[1]) || 1e-3, ta = Math.sqrt(L), t0 = a ? Math.sqrt(hyp(b[0] - a[0], b[1] - a[1]) || 1e-3) : ta, t2 = d ? Math.sqrt(hyp(d[0] - c[0], d[1] - c[1]) || 1e-3) : ta, s = a || d ? Math.max(3, Math.ceil(L / step)) : 1;
    const T = [0, 1].map(k => { let m1 = a ? ((b[k] - a[k]) / t0 - (c[k] - a[k]) / (t0 + ta) + (c[k] - b[k]) / ta) * ta : null, m2 = d ? ((c[k] - b[k]) / ta - (d[k] - b[k]) / (ta + t2) + (d[k] - c[k]) / t2) * ta : null; const v = c[k] - b[k]; if (m1 === null) m1 = m2 === null ? v : 1.5 * v - .5 * m2; if (m2 === null) m2 = 1.5 * v - .5 * m1; return [m1, m2]; });
    for (let j = 0; j < s; j++) { const u = j / s, u2 = u * u, u3 = u2 * u, h = [2 * u3 - 3 * u2 + 1, u3 - 2 * u2 + u, -2 * u3 + 3 * u2, u3 - u2], q = [0, 1].map(k => h[0] * b[k] + h[1] * T[k][0] + h[2] * c[k] + h[3] * T[k][1]); if (cx === 3) { const e = u * u * (3 - 2 * u); q.push(b[2] + (c[2] - b[2]) * e); } out.push(q); }
  }
  if (!closed) out.push(P[n - 1].slice(0, 3)); return out;
}
// how a sock lies. s from 0 at the cuff to 1 at the toe; u from -1 at the front to 1 at the back. Hangs down from 0,0 with its toe to the right
const BEND = 1.62, HEEL = .605, SOCK = 128;
function spine(n, { bend = BEND, bow = 0, curl = 0 } = {}) { const o = []; let x = 0, y = 0; for (let i = 0; i <= n; i++) { const s = i / n, k = smooth(HEEL - .105, HEEL + .105, s), a = -Math.PI / 2 + bow * (Math.sin(Math.min(1, s / .55) * Math.PI) * .5) * (1 - k) + bend * k + curl * smooth(.75, 1, s); o.push([x, y, a]); x += Math.cos(a) / n; y += Math.sin(a) / n; } return o; }
// where to cut it up: evenly down the leg, and closer together round the toe
const stops = n => { const m = Math.round(n * .74), o = []; for (let i = 0; i <= m; i++) o.push(i / m * .885); for (let i = 1; i <= n - m; i++) o.push(.885 + .115 * Math.sin(i / (n - m) * Math.PI / 2)); return o; }, along = (S, s) => { const x = s * (S.length - 1), i = Math.min(S.length - 2, Math.floor(x)), k = x - i; return S[i].map((v, j) => mix(v, S[i + 1][j], k)); };
const girth = s => { const end = s > .89 ? Math.pow(Math.max(0, 1 - Math.pow((s - .89) / .11, 2.3)), .5) : 1, b = Math.exp(-Math.pow((s - HEEL) / .070, 2)), leg = .101 - .022 * smooth(.05, .46, s) + .010 * smooth(.62, .84, s); return [(leg + .036 * b) * end, (leg - .016 * b) * end]; }; // [back, front]
class Pen {
  constructor() { this.parts = [{ n: 'all', up: -1, x: 0, y: 0 }]; this.pos = []; this.st = []; this.ix = []; this.p = 0; this.M = null; this.step = 2.2; this.tile = 26; this.ang = 0; }
  // from here on, everything belongs to a piece that can move. x, y is where it turns
  //   r: [before, after] how far round. d: [[x, y], [x, y]] how far over. idle: [round, speed, start, x, y]. only: 0 before, 1 after
  //   wob: how much it wobbles afterwards. lag: seconds to catch up. The head and the eyes never have any
  part(n, up = 'all', x = 0, y = 0, o = {}) { this.parts.push({ n, up: this.id(up), x, y, ...o }); this.p = this.parts.length - 1; return this; }
  id(n) { const i = this.parts.findIndex(p => p.n === n); if (i < 0) throw new Error('no such part: ' + n); return i; }
  on(n) { this.p = this.id(n); return this; }
  at(x = 0, y = 0, r = 0, s = 1, sx = 1) { const c = Math.cos(r) * s, n = Math.sin(r) * s; this.M = [c * sx, n * sx, -n, c, x, y, s]; return this; }
  off() { this.M = null; return this; }
  t(p) { const M = this.M; return M ? [M[0] * p[0] + M[2] * p[1] + M[4], M[1] * p[0] + M[3] * p[1] + M[5]] : p; }
  v(p, c, u, w) { const q = this.t(p); this.pos.push(q[0], q[1]); let a = u, b = w; if (a === undefined) { a = p[0]; b = p[1]; if (this.ang) { const k = Math.cos(this.ang), n = Math.sin(this.ang), t = a * k + b * n; b = b * k - a * n; a = t; } a /= this.tile; b /= this.tile; } this.st.push(c, this.p, a, b); return this.pos.length / 2 - 1; }
  poly(c, P) { const V = P.map(p => new THREE.Vector2(p[0], p[1])), f = THREE.ShapeUtils.triangulateShape(V, []), b = this.pos.length / 2; for (const p of P) this.v(p, c); for (const t of f) this.ix.push(b + t[0], b + t[1], b + t[2]); return this; }
  // a smooth shape
  f(c, P) { return this.poly(c, through(P, true, 2, this.step)); }
  ell(c, x, y, rx, ry = rx, r = 0, a0 = 0, a1 = TAU) { const P = [], n = Math.max(12, Math.min(72, Math.ceil(10 + Math.max(rx, ry) * 3.2 * (this.M ? this.M[6] : 1)))), whole = a1 - a0 > TAU - .01; for (let i = 0; i < n + (whole ? 0 : 1); i++) { const a = a0 + (a1 - a0) * i / n, u = Math.cos(a) * rx, v = Math.sin(a) * ry; P.push([x + u * Math.cos(r) - v * Math.sin(r), y + u * Math.sin(r) + v * Math.cos(r)]); } return this.poly(c, P); }
  box(c, x, y, w, h, r = 0) { const k = Math.cos(r), n = Math.sin(r); return this.poly(c, [[0, 0], [w, 0], [w, h], [0, h]].map(([a, b]) => [x + a * k - b * n, y + a * n + b * k])); }
  // a stroke. Each point says how fat it is there. Round ends unless told not to
  b(c, P, o = {}) { const Q = through(P, false, 3, this.step), n = Q.length, b = this.pos.length / 2; let len = 0; for (let i = 0; i < n; i++) { const a = Q[Math.max(0, i - 1)], e = Q[Math.min(n - 1, i + 1)], dx = e[0] - a[0], dy = e[1] - a[1], l = hyp(dx, dy) || 1, h = Q[i][2] / 2; if (i) len += hyp(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]); this.v([Q[i][0] + dy / l * h, Q[i][1] - dx / l * h], c, ...(o.along ? [len / this.tile, .5 + h / this.tile] : [])); this.v([Q[i][0] - dy / l * h, Q[i][1] + dx / l * h], c, ...(o.along ? [len / this.tile, .5 - h / this.tile] : [])); if (i) { const k = b + i * 2; this.ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } }
    if (!o.flat) for (const [e, f] of [[Q[0], Q[1]], [Q[n - 1], Q[n - 2]]]) if (e[2] > .5) { const a = Math.atan2(e[1] - f[1], e[0] - f[0]); this.ell(c, e[0], e[1], e[2] / 2, e[2] / 2, a, -Math.PI / 2 - .05, Math.PI / 2 + .05); } return this; }
  // a line that's thin at both ends
  hair(c, P, w) { const n = P.length; return this.b(c, P.map((p, i) => [p[0], p[1], w * Math.min(1, .25 + 2.2 * Math.min(i, n - 1 - i) / (n - 1))]), { flat: 1 }); }
  // a sock, hanging from x, y. r turns it, len is how long, flip points the toe to the left
  sock(x, y, r = 0, len = 40, { flip = 1, bend, bow, curl, seg = 38 } = {}) { const Z = stops(seg), S0 = spine(160, { bend, bow, curl }), S = Z.map(s => along(S0, s)), c = Math.cos(r), n = Math.sin(r), b = this.pos.length / 2, U = [-1, -.5, 0, .5, 1]; this.toe = null;
    S.forEach(([px, py, a], i) => { const s = Z[i], g = girth(s); U.forEach(u => { const w = u > 0 ? g[0] * u : g[1] * u, X = (px + Math.sin(a) * w) * flip * len, Y_ = (py - Math.cos(a) * w) * len; this.v([x + X * c - Y_ * n, y + X * n + Y_ * c], SOCK, u, s); }); if (i) for (let j = 0; j < 4; j++) { const k = b + i * 5 + j; this.ix.push(k - 5, k, k - 4, k - 4, k, k + 1); } });
    this.foot = { x, y, r, len, flip, part: this.p }; return this; }
  // a sock laid along any line you like. Each point: x, y, how fat, how far along the sock
  tube(P, u0 = -1, u1 = 1) { const Q = through(P.map(q => [q[0], q[1], q[2]]), false, 3, 1.4), n = Q.length, b = this.pos.length / 2, U = [-1, -.5, 0, .5, 1]; let L = [0]; for (let i = 1; i < n; i++) L.push(L[i - 1] + hyp(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); const s0 = P[0][3] ?? 0, s1 = P.at(-1)[3] ?? 1;
    Q.forEach((q, i) => { const a = Q[Math.max(0, i - 1)], e = Q[Math.min(n - 1, i + 1)], dx = e[0] - a[0], dy = e[1] - a[1], l = hyp(dx, dy) || 1, h = q[2] / 2, s = s0 + (s1 - s0) * L[i] / L[n - 1]; for (const u of U) this.v([q[0] - dy / l * h * u, q[1] + dx / l * h * u], SOCK, mix(u0, u1, u * .5 + .5), s); if (i) for (let j = 0; j < 4; j++) { const k = b + i * 5 + j; this.ix.push(k - 5, k, k - 4, k - 4, k, k + 1); } }); return this; }
  // a small copy of something else, standing still
  paste(f, x, y, s, e = 0) { const q = new Pen(); f(q); const M = q.parts.map(() => [0, 0, 0, 0, 0, 0]), out = []; for (const m of M) out.push({ set(a, b, c) { m[0] = a; m[1] = b; m[2] = c; } }, { set(a, b, c) { m[3] = a; m[4] = b; m[5] = c; } }); pose(q.parts, e, 9, 1.3, out); const b = this.pos.length / 2; for (let i = 0; i < q.pos.length; i += 2) { const m = M[q.st[i * 2 + 1]], X = q.pos[i], Y_ = q.pos[i + 1], t = this.t([x + s * (m[0] * X + m[1] * Y_ + m[2]), y + s * (m[3] * X + m[4] * Y_ + m[5])]); this.pos.push(t[0], t[1]); this.st.push(q.st[i * 2], this.p, q.st[i * 2 + 2], q.st[i * 2 + 3]); } for (const i of q.ix) this.ix.push(b + i); return this; }
  // move and size the whole drawing
  fit(x, y, s = 1) { for (let i = 0; i < this.pos.length; i += 2) { this.pos[i] = this.pos[i] * s + x; this.pos[i + 1] = this.pos[i + 1] * s + y; } for (const q of this.parts) { q.x = q.x * s + x; q.y = q.y * s + y; if (q.d) q.d = q.d.map(v => [v[0] * s, v[1] * s]); if (q.idle) q.idle = q.idle.map((v, i) => i > 2 ? v * s : v); } if (this.foot) { this.foot.x = this.foot.x * s + x; this.foot.y = this.foot.y * s + y; this.foot.len *= s; } return this; }
  done() { return { pos: new Float32Array(this.pos), st: new Float32Array(this.st), ix: this.pos.length / 2 > 65535 ? new Uint32Array(this.ix) : new Uint16Array(this.ix), parts: this.parts, foot: this.foot }; }
}
// where every piece has got to. e: 0 before they look, 1 after. t: seconds since. T: the time, for breathing
const PM = [], step_ = (a, k, c) => { const j = clamp(Math.ceil(k) - 1, 0, a.length - 2), u = a[j], v = a[j + 1]; return c === undefined ? mix(u, v, k - j) : mix(u[c], v[c], k - j); };
function pose(parts, e, t, T, out, still = 1) {
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i]; let k = e; if (e > 0 && p.lag) { const w = 5.2 / p.lag, z = Math.exp(-t * w * .42); k = 1 - z * (Math.cos(w * t) + .42 * Math.sin(w * t)); }
    let r = 0, x = 0, y = 0; if (p.r) r = step_(p.r, k); if (p.d) { x = step_(p.d, k, 0); y = step_(p.d, k, 1); }
    if (p.wob && e > 0) r += p.wob * Math.exp(-t * 4.2) * Math.sin(t * 19);
    if (p.idle) { const q = p.idle, s = Math.sin(T * q[1] + (q[2] || 0)) * still * (p.calm !== undefined ? mix(1, p.calm, k) : 1); r += q[0] * s; x += (q[3] || 0) * s; y += (q[4] || 0) * s; }
    const now = Math.ceil(e), hide = p.only !== undefined && (p.only.length ? !p.only.includes(now) : p.only !== (now > 0 ? 1 : 0)), c = Math.cos(r), n = Math.sin(r), m = PM[i] ||= [1, 0, 0, 1, 0, 0]; const sx = hide ? 0 : 1;
    const l0 = c * sx, l1 = n * sx, l2 = -n * sx, l3 = c * sx, l4 = p.x + x - (l0 * p.x + l2 * p.y), l5 = p.y + y - (l1 * p.x + l3 * p.y);
    if (p.up < 0) { m[0] = l0; m[1] = l1; m[2] = l2; m[3] = l3; m[4] = l4; m[5] = l5; } else { const u = PM[p.up]; m[0] = u[0] * l0 + u[2] * l1; m[1] = u[1] * l0 + u[3] * l1; m[2] = u[0] * l2 + u[2] * l3; m[3] = u[1] * l2 + u[3] * l3; m[4] = u[0] * l4 + u[2] * l5 + u[4]; m[5] = u[1] * l4 + u[3] * l5 + u[5]; }
    out[i * 2].set(m[0], m[2], m[4], 0); out[i * 2 + 1].set(m[1], m[3], m[5], 0);
  }
}
// ---- bits of people. Everybody here is built out of these and then dressed
// a head seen from the side, looking right. It turns on the neck at x, y. down: how far they have to bend to see their foot
function side(p, n, up, x, y, o = {}) {
  const { s = 1, flip = 1, skin = C, down = -.85, r0 = 0, nose = 1, chin = 1, cheek = P, brow = N, hair = N, lip = R, wob = .12, eye = N, idle, rot = 0, move = [[0, 0], [0, 0]] } = o;
  p.part(n, up, x, y, { r: [r0 * flip, down * flip], wob: wob * flip, d: move, idle }); p.at(x, y, rot, s, flip);
  if (o.back) o.back(p);
  p.f(skin, [[-3.6, -4, 1], [-4.2, 2], [-6.8, 6.5], [-7.8, 12], [-5, 18.4], [1, 20.4], [5.6, 18.8], [7.6, 15.6], [7.7, 13.2], [8.7 + nose * .5, 11.2], [9.3 + nose * 1.6, 9.2, 1], [8.5 + nose * .4, 8.2], [8.6, 7.4], [9.0, 6.5], [8.1, 5.9], [8.5, 5.1], [7.7, 4.2], [7.5 + chin * .5, 2.6], [5.8 + chin * .4, 1.2 - chin * .4], [2.8, 1.8], [1.9, -1], [2.4, -4, 1]]);
  if (cheek >= 0) p.ell(cheek, 3.9, 7.2, 2.3, 2.1);
  if (lip >= 0) p.f(lip, [[8.3, 7.2, 1], [9.1, 6.5], [8.0, 5.9, 1], [8.6, 5.2], [7.0, 5.2], [6.4, 6.1, 1]]);
  if (o.ear !== 0) p.f(o.ear ?? skin, [[-2.6, 11.6], [-1.2, 12.4], [.2, 11], [-.6, 8.6], [-1.8, 7.6], [-2.6, 9]]).hair(brow < 0 ? eye : brow, [[-1.9, 11.2], [-.7, 10.8], [-1.3, 9.2]], .5);
  if (o.dress) o.dress(p);
  p.part(n + '_o', n, x, y, { only: 0 }); p.at(x, y, rot, s, flip); p.f(W, [[3.4, 12.2, 1], [5.2, 13.6], [7.0, 12.8, 1], [6.4, 11.2], [4.6, 11.2]]).ell(eye, 6.1, 12.3, 1.05, 1.35).hair(eye, [[2.8, 12.2], [5.0, 14.0], [7.4, 13.2]], .95); if (brow >= 0) p.hair(brow, [[2.8, 15.2], [5.0, 16.3], [7.3, 15.3]], 1.1);
  p.part(n + '_c', n, x, y, { only: 1 }); p.at(x, y, rot, s, flip); if (o.wide) p.f(W, [[2.6, 12.2, 1], [4.8, 14.6], [7.4, 13.0, 1], [7.0, 10.4], [4.4, 10.2]]).ell(eye, 6.2, 11.4, 1.35, 1.5).hair(eye, [[2.2, 12.4], [4.8, 15.2], [7.8, 13.4]], .9).hair(brow < 0 ? eye : brow, [[2.4, 17.0], [4.8, 18.4], [7.2, 17.4]], brow < 0 ? .7 : 1.1); else { p.f(skin === C ? P : skin, [[3.0, 12.4], [5.4, 13.6], [7.4, 12.2], [6.8, 10.6], [4.6, 10.4]]).hair(eye, [[2.6, 12.0], [4.6, 10.3], [7.5, 10.9]], 1.15).hair(eye, [[4.2, 10.6], [3.9, 9.4]], .7).hair(eye, [[5.7, 10.4], [5.9, 9.1]], .7).hair(eye, [[7.1, 10.8], [7.8, 9.7]], .7); if (brow >= 0) p.hair(brow, [[2.4, 15.6], [4.8, 17.2], [7.4, 16.4]], 1.1); }
  p.on(n); return p.at(x, y, rot, s, flip);
}
// a head seen from the front. Looking down is mostly eyelids and a bit of a drop
function front(p, n, up, x, y, o = {}) {
  const { s = 1, skin = C, down = 0, drop = -3.4, r0 = 0, cheek = P, brow = N, lip = R, wob = .05, eye = N, idle, look = 0, w = 1 } = o;
  p.part(n, up, x, y, { r: [r0, down], wob, d: [[0, 0], [look * .6, drop * .5]], idle }); p.at(x, y, 0, s);
  if (o.back) o.back(p);
  p.f(skin, [[-3, -4, 1], [-2.8, 1.4], [-5.8 * w, 4.2], [-7.6 * w, 9], [-7.6 * w, 14], [-5 * w, 19], [0, 20.6], [5 * w, 19], [7.6 * w, 14], [7.6 * w, 9], [5.8 * w, 4.2], [2.8, 1.4], [3, -4, 1]]);
  if (o.dress0) o.dress0(p);
  p.part(n + 'f', n, x, y, { d: [[0, 0], [look, drop]] }); p.at(x, y, 0, s);
  if (cheek >= 0) p.ell(cheek, -4.5 * w, 7.8, 1.9, 1.7).ell(cheek, 4.5 * w, 7.8, 1.9, 1.7);
  p.hair(brow >= 0 ? brow : eye, [[.4, 11.8], [1.1, 9.0], [-.3, 8.4]], .75); if (lip >= 0) p.f(lip, [[-2.2, 5.6, 1], [-.8, 6.4], [0, 6.0], [.8, 6.4], [2.2, 5.6, 1], [0, 4.4]]);
  p.part(n + '_o', n + 'f', x, y, { only: 0 }); p.at(x, y, 0, s); for (const q of [-1, 1]) { p.f(W, [[q * 1.6 * w, 11.4, 1], [q * 3.3 * w, 12.8], [q * 5.2 * w, 11.6, 1], [q * 3.4 * w, 10.6]]).ell(eye, q * 3.4 * w, 11.7, 1.05, 1.25).hair(eye, [[q * 1.2 * w, 11.5], [q * 3.3 * w, 13.1], [q * 5.6 * w, 11.8]], .9); if (brow >= 0) p.hair(brow, [[q * 1.5 * w, 14.8], [q * 3.6 * w, 15.8], [q * 5.8 * w, 14.6]], 1); }
  p.part(n + '_c', n + 'f', x, y, { only: 1 }); p.at(x, y, 0, s); for (const q of [-1, 1]) { p.f(skin === C ? P : skin, [[q * 1.4 * w, 11.6], [q * 3.3 * w, 13.2], [q * 5.4 * w, 11.8], [q * 3.4 * w, 10.2]]).hair(eye, [[q * 1.2 * w, 11.2], [q * 3.3 * w, 9.9], [q * 5.7 * w, 11.2]], 1.1); for (const [a, b, c, d] of [[2.3, 10.3, 2.1, 9.1], [3.5, 10.0, 3.6, 8.7], [4.7, 10.4, 5.2, 9.3]]) p.hair(eye, [[q * a * w, b], [q * c * w, d]], .65); if (brow >= 0) p.hair(brow, [[q * 1.5 * w, 15.6], [q * 3.6 * w, 16.8], [q * 5.8 * w, 15.4]], 1); }
  p.on(n); p.at(x, y, 0, s); if (o.dress) o.dress(p); return p;
}
// a hand. 0,0 is the wrist and it points along x. kind: open, fist, point, hold, flat
function hand(p, c, x, y, r = 0, kind = 'open', s = 1, sx = 1) {
  const M = p.M; p.at(x, y, r, s, 1); if (sx < 0) p.M[2] *= -1, p.M[3] *= -1;
  if (kind === 'open') p.f(c, [[-1, 1.7, 1], [2, 2.2], [4.4, 2.0], [7.6, 2.4], [8.0, 1.6], [6.4, 1.0], [8.8, .9], [9.0, 0], [6.6, -.2], [8.2, -.9], [7.9, -1.8], [5.8, -1.3], [6.6, -2.4], [5.8, -2.9], [3.8, -2.0], [2, -1.8], [-1, -1.6, 1]]).f(c, [[1.4, 1.4], [3.0, 3.2], [4.4, 5.0], [5.4, 4.6], [4.6, 2.8], [3.6, 1.2]]);
  else if (kind === 'fist') p.f(c, [[-1, 1.7, 1], [1.4, 2.2], [3.6, 2.8], [5.6, 2.0], [6.0, 0], [5.4, -2.0], [3.4, -2.8], [1.4, -2.0], [-1, -1.6, 1]]);
  else if (kind === 'point') p.f(c, [[-1, 1.7, 1], [2, 2.2], [4.4, 2.0], [9.6, 1.6], [9.8, .6], [5.6, .2], [5.4, -1.4], [3.8, -2.4], [2, -1.8], [-1, -1.6, 1]]).f(c, [[1.4, 1.4], [3.0, 3.0], [4.6, 3.4], [4.8, 2.4], [3.6, 1.2]]);
  else if (kind === 'flat') p.f(c, [[-1, 1.6, 1], [2, 1.9], [5, 1.6], [8.6, 1.0], [9.2, .2], [8.4, -.5], [5, -1.0], [2, -1.6], [-1, -1.5, 1]]).f(c, [[1.6, 1.2], [3.4, 2.8], [5.4, 3.2], [5.4, 2.2], [3.8, 1.0]]);
  else p.f(c, [[-1, 1.7, 1], [1.6, 2.2], [3.8, 3.4], [6.4, 3.2], [6.6, 2.0], [5.0, 1.4], [5.4, .2], [6.6, -1.0], [6.0, -2.2], [3.8, -2.4], [1.6, -2.0], [-1, -1.6, 1]]);
  p.M = M; return p;
}
// a plain shoe for the other foot. The ankle's at x, y
function shoe(p, c, x, y, r = 0, s = 1, flip = 1) { p.at(x, y, r, s, flip); p.f(c, [[-3.2, 3, 1], [-3.8, -1], [-4.2, -5.4, 1], [12.6, -5.4, 1], [12.4, -3.0], [8.6, -1.2], [4.4, .2], [3.0, 3, 1]]); p.box(c, -4.2, -6.6, 4, 1.4); return p.off(); }
const globe = (p, cloth, r = 46, x = 0) => { const t = p.tile; p.tile = 24; p.ell(cloth, x, -r, r, r); p.tile = t; return p; };
// some of them live on something flatter
const isle = (p, cloth, w = 62, h = 34, y = 0) => { p.tile = 24; const P = [[-w, y, 1]]; for (let i = 0; i <= 28; i++) { const a = Math.PI * (1 + i / 28); P.push([Math.cos(a) * w, y - 3 + Math.sin(a) * h]); } P.push([w, y, 1]); return p.poly(cloth, P); };
const SOLE = .722; // how high up the cuff is, for a sock standing on the floor
// ---- whoever's got the other one. Forty of them, and forty ways of looking down
const PEOPLE = {}, PROPS = {}, Q8 = Math.PI / 4;
PEOPLE.king = p => {
  p.f(R, [[-52, 0, 1], [-54, 60], [-58, 92], [-50, 104], [-38, 108], [-26, 104], [-20, 92], [-24, 60], [-24, 34, 1], [14, 34, 1], [14, 26, 1], [8, 0, 1], [2, 0, 1], [0, 22, 1], [-38, 22, 1], [-42, 0, 1]]);
  p.ell(Y, -38, 108, 5).ell(Y, -58, 94, 3.6).ell(Y, -19, 94, 3.6);
  p.sock(8, 41, Q8, 50, { bow: .15 });
  p.tile = 30; p.f(F.slabs, [[-20, 82, 1], [-34, 76], [-42, 58], [-43, 36], [-44, 10], [-48, 0, 1], [-6, 0, 1], [-8, 14], [-4, 26], [8, 31], [15, 38], [12, 48], [2, 52], [-6, 60], [-6, 74], [-12, 81, 1]]);
  p.tile = 15; p.f(F.fur, [[-13, 80, 1], [-7, 74], [-7, 60], [1, 52], [12, 49], [17, 40], [12, 33, 1], [18, 38], [17, 50], [6, 57], [-1, 64], [-1, 76], [-6, 82, 1]]);
  p.f(F.fur, [[-36, 77], [-30, 70], [-18, 67], [-4, 70], [2, 77], [-6, 84], [-20, 86], [-32, 83]]);
  p.tile = 30; p.b(F.slabs, [[-26, 70, 11], [-24, 56, 12], [-10, 50, 9]]); hand(p, C, -5, 49, -.1, 'hold');
  p.b(Y, [[-2, 28, 1.6], [0, 50, 1.8], [2, 70, 1.6]]); p.ell(Y, 2.6, 74, 4); p.ell(R, 2.6, 74, 2);
  // somebody's painting him. You only see the easel and the hand
  p.b(O, [[52, 0, 2.2], [58, 60, 2.2]], { flat: 1 }); p.b(O, [[76, 0, 2.2], [68, 60, 2.2]], { flat: 1 }); p.box(O, 46, 37, 36, 2.6); p.at(63, 40, .06); p.box(Y, -19, -1, 38, 46); p.box(C, -16.5, 1.5, 33, 41);
  p.f(R, [[-10, 2, 1], [-12, 26], [-2, 34], [6, 26], [4, 2, 1]]); p.f(Y, [[-6, 4, 1], [-7, 18], [2, 20], [12, 14], [10, 4, 1]]); p.ell(W, 1, 22, 4.4, 5.6); p.f(Y, [[-3, 26, 1], [-4, 32, 1], [0, 29, 1], [3, 32.6, 1], [5, 26, 1]]);
  p.part('streak', 'all', 63, 40, { only: 1 }); p.at(63, 40, .06); p.b(N, [[7, 24, 1.6], [10, 18, 2.4], [8, 8, 2.8], [11, -4, 2.2], [10, -18, .8]]);
  p.part('brush', 'all', 88, 74, { d: [[0, 0], [2, -30]], idle: [.05, 3, 0], calm: 0, lag: .25 }); p.off(); p.b(O, [[71, 65, 1.2], [86, 72, 1.6]]); p.ell(N, 70.6, 64.8, 1.8); p.b(T, [[93, 74, 9], [108, 80, 12]]); hand(p, C, 91, 74, 3.5, 'hold');
  side(p, 'head', 'all', -17, 80, { down: -.62, s: 1.1, nose: 1.4, brow: C, dress: p => {
    p.f(W, [[-1.6, 9, 1], [1.4, 8.6], [4.4, 8.4], [6.4, 6.6], [9.6, 6.6, 1], [9.4, 1], [9.8, -6], [6, -14], [3.8, -17, 1], [1, -10], [-2.6, -3], [-3.4, 4]]);
    p.f(W, [[-1.4, 14, 1], [-3, 8], [-4, 0], [-8, -3], [-10, 4], [-9, 12], [-6, 17, 1]]);
    p.hair(P, [[9, 6.2], [7, 5.0], [5, 5.6]], .9);
    p.f(Y, [[-9, 14, 1], [-11, 26, 1], [-6.5, 21, 1], [-3.5, 28.5, 1], [.6, 21.6, 1], [4.6, 28, 1], [5.4, 21, 1], [10, 25, 1], [8.4, 14.5, 1], [0, 16.4]]); p.ell(R, -3.2, 18.2, 1.3).ell(G, 1.8, 18.6, 1.3).ell(R, 6, 18, 1.1); } });
  p.off().fit(-10, 0, .82); p.p = 0; return isle(p, F.harl, 60, 40);
};
PEOPLE.diver = p => {
  p.part('weed', 'all', -36, -4, { idle: [.05, 1.1, 0] }); for (const [x, h, c] of [[-44, 46, G], [-38, 62, T], [-31, 36, G]]) p.b(c, [[x, -8, 2], [x - 4, h * .25, 5], [x + 4, h * .55, 5], [x - 1, h, 1]]);
  p.part('weed2', 'all', 44, -8, { idle: [.05, 1.0, 2] }); for (const [x, h, c] of [[40, 30, T], [47, 44, G]]) p.b(c, [[x, -12, 2], [x + 4, h * .3, 5], [x - 3, h * .6, 5], [x + 1, h, 1]]);
  p.on('all');
  p.b(C, [[-14, 86, 2.2], [-30, 104, 2.2], [-22, 122, 2.2], [-34, 150, 2.2]]);
  p.b(Y, [[-10, 44, 17], [-12, 24, 15], [-12, 9, 14]], { flat: 1 }); p.f(K, [[-21, 8, 1], [-22, -1, 1], [4, -1, 1], [4, 4], [-3, 9], [-5, 10, 1]]); p.box(O, -22, -3.4, 26, 3);
  for (const y of [14, 19, 24, 29, 34]) p.hair(O, [[-20, y + .6], [-12, y - 1], [-4.4, y + .6]], .9);
  p.part('leg', 'all', 6, 42, { r: [0, .06], idle: [.03, 1.3, 1] });
  p.sock(16, 38, Q8, 47); p.b(Y, [[2, 47, 17], [14, 43, 16], [17.6, 37, 13]], { flat: 1 }); p.box(O, 11.4, 31.4, 14, 2.6, Q8);
  p.hair(O, [[2, 55], [5, 47], [2, 39]], .9).hair(O, [[8, 53], [11, 45], [7, 37]], .9);
  p.part('body', 'all', -4, 44, { r: [0, -.10], wob: .05, idle: [.025, 1.3, 0] });
  p.b(Y, [[-14, 74, 12], [-27, 62, 11], [-30, 48, 9]]); hand(p, R, -30.5, 45, -1.7, 'open', 1.15); for (const [x, y] of [[-29.6, 51], [-28.4, 56], [-26, 61]]) p.hair(O, [[x - 5.6, y + 1.4], [x, y - .6], [x + 5.4, y - 2]], .9);
  p.f(Y, [[-17, 82, 1], [-20, 66], [-19, 48], [-18, 38, 1], [12, 38, 1], [12, 50], [13, 66], [9, 82, 1]]);
  p.box(B, -19, 46, 32, 4.6); p.box(C, -6, 45.4, 6, 5.8);
  p.f(C, [[-12, 74, 1], [-2, 74, 1], [-1, 62], [-7, 57], [-13, 62]]); p.b(N, [[-9.5, 70, 1], [-9.5, 62, 1]]); p.b(N, [[-5, 70, 1], [-5, 62, 1]]);
  p.b(Y, [[6, 75, 12], [18, 68, 11], [27, 60, 9]]); hand(p, R, 29, 58, -.5, 'open', 1.15, -1); for (const [x, y] of [[24, 62.6], [20, 66], [15.4, 69]]) p.hair(O, [[x + 3, y + 5.6], [x + .6, y], [x - 4, y - 5]], .9);
  p.part('head', 'body', -4, 83, { r: [0, -.62], wob: .10 });
  p.f(O, [[-20, 80, 1], [-17, 86], [-10, 88], [4, 88], [10, 86], [13, 80, 1], [6, 77], [-13, 77]]); for (const x of [-14, -8, -2, 4, 9]) p.ell(H, x, 82, 1.1);
  p.ell(Y, -3, 98, 14.6, 15); p.f(H, [[-14, 104], [-10, 110], [-3, 111.6], [-3, 109.4], [-9, 107.6], [-12.2, 103]]);
  p.ell(O, 3, 98, 10.6, 10.6); p.ell(L, 3.4, 98, 8.6, 8.6); p.ell(O, -13, 97, 3.2, 4.4);
  p.f(C, [[-2.4, 92.6], [-3.4, 98], [-1, 103], [4, 105], [8.6, 102.6], [9.6, 98.6], [11.2, 96.6, 1], [9.4, 95.2], [9, 92.4], [6, 90], [1, 90]]); p.f(B, [[-3.4, 97, 1], [-3.6, 103], [1, 106.4], [7, 105.4], [9, 102.6, 1], [4, 102.4], [1, 100], [.4, 96.6]]); p.ell(P, 4.6, 95.4, 1.7); p.hair(B, [[5, 93.4], [7.4, 94.2], [9.8, 93.2]], 1.5);
  p.part('o', 'head', 0, 0, { only: 0 }); p.ell(N, 7.2, 98.6, .9, 1.2); p.part('c', 'head', 0, 0, { only: 1 }); p.hair(N, [[5.4, 98.2], [7, 97], [8.8, 97.6]], .9);
  p.on('head'); p.b(O, [[-6, 98, 1.6], [12.6, 98, 1.6]]); p.b(O, [[3.2, 88, 1.6], [3.2, 108, 1.6]]);
  for (let i = 0; i < 4; i++) { p.part('bub' + i, 'all', 0, 0, { idle: [0, .9, i * 2, 2, 5], d: [[0, 0], [2, 8]], lag: 1.4 }); p.ell(L, -26 + i * 5 - (i % 2) * 7, 108 + i * 9, 3.4 - i * .5); p.ell(N, -26.4 + i * 5 - (i % 2) * 7, 107.4 + i * 9, 2.3 - i * .4); }
  p.p = 0; return globe(p.off(), F.sea);
};
PEOPLE.trapeze = p => {
  p.f(Y, [[-10, 126, 1], [-38, 122], [-56, 102], [-54, 76], [-36, 60, 1], [-46, 80], [-44, 100], [-30, 118]]); p.ell(R, -47, 92, 2.6);
  p.part('swing', 'all', 0, 150, { idle: [.09, 1.5, 0], wob: .05 });
  p.b(C, [[-24, 170, 1.1], [-24, 96, 1.1]], { flat: 1 }); p.b(C, [[26, 170, 1.1], [26, 96, 1.1]], { flat: 1 }); p.b(Y, [[-28, 96, 3], [30, 96, 3]]);
  // one knee's over the bar, and the other leg's up in the air
  p.b(C, [[6, 64, 11], [9, 84, 9.6], [9, 99, 8.4], [19, 101, 7.6], [21, 84, 6.4]]); p.f(R, [[17.6, 86, 1], [24.4, 85, 1], [25, 78], [29, 68], [26, 65], [20, 71], [17, 79]]); p.b(R, [[17.8, 85, 1.3], [24, 91, 1.3]]).b(R, [[24, 85, 1.3], [18, 91, 1.3]]);
  p.b(C, [[-3, 62, 11], [-7, 80, 10], [-9, 92, 8.4]], { flat: 1 }); p.sock(-9.4, 88, Math.PI, 46, { flip: -1, bend: 1.05 });
  p.tile = 22; p.f(F.harlN, [[-9, 68], [0, 72], [10, 68], [13, 60], [9, 48], [11, 34], [13, 22], [8, 17], [-6, 17], [-11, 23], [-8, 34], [-8, 48], [-12, 60]]);
  p.tile = 14; p.f(F.petals, [[-15, 70, 1], [-19, 60, 1], [-12, 57, 1], [-6, 53, 1], [0, 57, 1], [6, 53, 1], [12, 57, 1], [20, 60, 1], [16, 70, 1], [0, 73]]);
  p.b(C, [[-7, 22, 7], [-22, 10, 6], [-32, -4, 4.6]]); hand(p, C, -33, -6, -2.1, 'open', 1.1);
  p.b(C, [[9, 22, 7], [25, 12, 6], [36, 1, 4.6]]); hand(p, C, 37, 0, -.8, 'open', 1.1, -1);
  side(p, 'head', 'swing', 1, 18, { wide: 1, rot: Math.PI, flip: -1, down: 1.05, s: 1.08, ear: C, back: p => p.f(B, [[-1, 21, 1], [-8, 20], [-10.4, 13], [-8, 5], [-9, 1], [-14, 1], [-13, 6], [-16, 11], [-13, 18], [-7, 22.6], [2, 22.6], [8.6, 18, 1]]), dress: p => p.f(B, [[-6, 17, 1], [-1, 14.6], [3, 17.6], [8.4, 17.6, 1], [5, 21.4], [-2, 21.6]]).ell(Y, -1.6, 7, 1.3) });
  p.fit(6, 14, 1); return p.off();
};
PEOPLE.keeper = p => {
  p.part('beam', 'all', -8, 74, { r: [0, 2.35], idle: [.10, .8, 0], calm: .1 }); p.f(H, [[-8, 76, 1], [-150, 118, 1], [-150, 62, 1], [-8, 72, 1]]);
  p.on('all'); p.tile = 40; p.f(F.bandsR, [[-22, 0, 1], [-18, 46, 1], [6, 46, 1], [10, 0, 1]]); p.f(N, [[-10, 0, 1], [-10, 9], [-6, 13], [-2, 9], [-2, 0, 1]]); p.ell(N, -6, 30, 2.6); p.ell(Y, -6, 30, 1.6);
  p.box(N, -20, 56, 24, 28); p.box(Y, -17, 60, 18, 24); p.ell(W, -8, 73, 5.6, 7); p.b(N, [[-8, 59, 1.2], [-8, 85, 1.2]], { flat: 1 }); p.b(N, [[-18, 72, 1.2], [2, 72, 1.2]], { flat: 1 });
  p.f(R, [[-23, 84, 1], [-16, 94], [-8, 98], [0, 94], [7, 84, 1]]); p.ell(Y, -8, 99, 2.6); p.b(Y, [[-8, 99, 1.2], [-8, 110, .8]]);
  p.box(C, -30, 46, 62, 4.4); p.box(N, -28, 44, 58, 2);
  p.b(C, [[-29, 60, 1.6], [-3, 60, 1.6]]); for (const x of [-28, -20, -12]) p.b(C, [[x, 50, 1.4], [x, 60, 1.4]], { flat: 1 });
  p.part('leg', 'all', 28, 50, { idle: [.05, 1.7, 0] }); p.sock(33, 46, 0, 46); p.b(N, [[24, 53, 11], [33, 51, 10.6], [33.4, 44, 11]], { flat: 1 });
  p.on('all'); p.tile = 26; p.b(F.plaidG, [[12, 54, 13], [26, 54, 12], [33, 52, 11], [33.6, 45, 11]], { flat: 1 }); p.b(F.stripesN, [[8, 53, 12], [22, 52, 12]]);
  p.f(F.plaidG, [[4, 48, 1], [2, 66], [6, 80], [16, 82], [23, 74], [24, 60], [22, 48, 1]]); p.b(C, [[22, 80, 5], [12, 80, 5]]);
  p.b(F.plaidG, [[12, 76, 9], [13, 62, 9], [25, 58, 7.6]]); hand(p, S, 27, 58, .1, 'hold'); p.b(B, [[33, 58, 1.6], [33, 64, 1.6]]); p.f(B, [[30, 64, 1], [30.6, 70, 1], [36, 70, 1], [36, 64, 1]]);
  side(p, 'head', 'all', 15, 83, { skin: S, down: -1.0, nose: 1.9, cheek: O, brow: W, dress: p => { p.f(W, [[-2, 9, 1], [3, 8.6], [5.6, 7.6], [9.6, 7.2, 1], [8.8, 2], [5, -3], [0, -3], [-3, 1]]); p.hair(O, [[8.8, 6.4], [7.2, 5.6], [5.2, 6.4]], .8); p.f(Y, [[-13, 13, 1], [-6, 15.6], [2, 15.4], [10.6, 16.4, 1], [6.4, 20], [2, 24.6], [-5, 23.8], [-8.6, 18]]); p.hair(O, [[-9, 16], [0, 17.8], [8, 17.2]], .8); } });
  p.off(); p.p = 0; p.fit(-3, 0, .98); return globe(p, F.seaN);
};
PEOPLE.spaceman = p => {
  p.ell(T, 44, 112, 13); p.f(G, [[36, 116], [40, 122], [46, 122], [47, 117], [43, 113], [38, 112]]); p.f(G, [[46, 108], [52, 112], [55, 107], [50, 101], [46, 103]]); p.ell(C, 38, 107, 2.4, 1);
  p.b(C, [[-40, -8, 1.4], [-40, 70, 1.4]], { flat: 1 }); p.part('flag', 'all', -40, 60, { idle: [.03, .6, 0] }); p.tile = 13; p.f(F.check, [[-40, 70, 1], [-28, 72], [-16, 68, 1], [-16, 50, 1], [-28, 54], [-40, 52, 1]]);
  p.on('all'); p.tile = 20; p.f(F.stripesN, [[-24, 50, 1], [-25, 78], [-16, 82, 1], [-10, 82, 1], [-10, 48, 1]]);
  p.b(C, [[-8, 44, 17], [-10, 26, 16], [-10, 8, 15]], { flat: 1 }); p.f(R, [[-19, 9, 1], [-20, -1, 1], [6, -1, 1], [6, 4], [-1, 9], [-2.4, 10, 1]]); for (const y of [15, 21, 27, 33]) p.hair(P, [[-18, y], [-10, y - 1.8], [-2, y]], 1.1);
  p.part('leg', 'all', 4, 44, { idle: [.05, 1.1, 1] }); p.sock(17, 40, Q8, 47); p.b(C, [[1, 48, 17], [13, 45, 16], [19, 38, 14.5]], { flat: 1 }); p.box(R, 12.2, 31.6, 15.4, 3, Q8); p.hair(P, [[4, 56], [6, 48], [3, 40]], 1.1).hair(P, [[11, 54], [12.4, 46], [8, 38]], 1.1);
  p.part('body', 'all', -4, 46, { r: [0, -.10], wob: .06, idle: [.03, 1.0, 0] });
  p.b(C, [[-13, 74, 12.6], [-28, 70, 12], [-38, 78, 10]]); hand(p, R, -39.5, 79.6, 2.2, 'fist', 1.25); p.hair(P, [[-24, 78], [-25, 70], [-22, 64]], 1.1).hair(P, [[-31, 79], [-32, 73], [-30, 67]], 1.1);
  p.f(C, [[-18, 80, 1], [-20, 64], [-18, 48], [-17, 40, 1], [12, 40, 1], [12, 50], [13, 66], [9, 80, 1]]); p.box(Y, -19, 45, 32, 4); p.box(N, -10, 57, 14, 11); p.ell(R, -6, 62.4, 2).ell(Y, 0, 62.4, 2);
  p.b(C, [[7, 74, 12.6], [20, 66, 12], [32, 64, 10]]); hand(p, R, 34, 64, .1, 'open', 1.25, -1); p.hair(P, [[17, 75], [15, 67], [10, 61]], 1.1).hair(P, [[25, 71], [24, 65], [22, 59]], 1.1);
  p.box(Y, -14, 78, 20, 4);
  p.part('helm', 'body', -4, 82, { r: [0, -.42], wob: .1 });
  p.ell(C, -4, 97, 17.4, 17); p.ell(I, -2, 97, 14.2, 13.6);
  side(p, 'head', 'helm', -6, 86, { s: .98, down: -.5, ear: S, skin: S, cheek: O, back: p => p.f(N, [[2, 21.6, 1], [-6, 21], [-9.6, 14], [-8, 6], [-4, 4, 1], [-2, 10], [0, 16], [8, 17.4, 1], [7, 20.6]]), dress: p => p.f(N, [[-8, 13, 1], [-2, 14.6], [1, 17], [8.4, 16.6, 1], [5, 21.6], [-3, 21.6], [-8, 18]]) });
  p.on('helm').off(); p.f(L, [[-14.4, 101], [-11, 106.6], [-5, 109.2], [-5, 107], [-10, 104.6], [-12.6, 100]]); p.b(R, [[-4, 113, 1.4], [-4, 121, 1.4]]); p.ell(Y, -4, 122, 2.6);
  p.p = 0; p.fit(0, 0, .98); return globe(p, F.moon);
};
PEOPLE.stork = p => {
  p.tile = 24; p.f(F.brick, [[-22, -30, 1], [-22, 8, 1], [22, 8, 1], [22, -30, 1]]); p.box(O, -26, 6, 52, 5);
  p.f(B, [[-34, 20], [-30, 10], [30, 10], [36, 20], [26, 17], [0, 15], [-24, 17]]); for (let i = 0; i < 15; i++) p.b([Y, B, O][i % 3], [[-32 + i * 4.2, 11 + (i % 3) * 2, 1.4], [-22 + i * 4.2, 17 + (i * 7 % 5), 1.4], [-14 + i * 3.6, 12 + (i % 4), .6]]);
  // the leg that's put away, then the other
  p.b(R, [[6, 58, 3], [18, 48, 3], [4, 40, 2.6], [-2, 38, 2]]); p.b(R, [[-4, 58, 3.2], [-5, 40, 3.2]], { flat: 1 }); p.sock(-5, 17 + SOLE * 44, 0, 44);
  p.part('body', 'all', 0, 60, { r: [0, .06], wob: .04, idle: [.015, 1.2, 0] });
  p.f(W, [[22, 78, 1], [10, 86], [-8, 84], [-22, 76], [-34, 66], [-24, 60], [-8, 55], [10, 56], [22, 64], [26, 72]]);
  p.f(N, [[-44, 60, 1], [-26, 70], [-8, 74], [6, 72, 1], [-2, 66], [-14, 60], [-28, 58]]); p.f(I, [[-36, 62, 1], [-20, 69], [-6, 72, 1], [-14, 66], [-24, 62]]);
  p.part('up', 'body', 0, 0, { only: 0 }); p.b(W, [[18, 72, 16], [28, 86, 9], [24, 100, 7.4], [28, 111, 7]]); p.ell(W, 30, 113, 6.4, 5.4); p.f(R, [[34, 116, 1], [62, 111, 1], [34, 110, 1]]); p.b(D, [[35, 112.6, .5], [60, 111, .4]]); p.ell(N, 32, 114, 1.4); p.ell(W, 32.4, 114.4, .5);
  p.part('dn', 'body', 0, 0, { only: 1 }); p.b(W, [[18, 72, 16], [34, 80, 9], [38, 68, 7.4], [32, 57, 7]]); p.ell(W, 30, 54, 5.6, 6.2, -.5); p.f(R, [[33, 51, 1], [12, 31, 1], [27.6, 55, 1]]); p.b(D, [[30, 52.6, .5], [14, 33.4, .4]]); p.hair(N, [[27.6, 53], [29.4, 54.4], [31.4, 53.6]], 1.1);
  p.off(); p.p = 0; p.fit(-6, 0, 1); return p;
};
const roses = (p, L_) => { for (const [x, y, r, c = R] of L_) { p.ell(c, x, y, r); p.hair(c === R ? P : c === P ? R : O, [[x - r * .5, y], [x, y + r * .45], [x + r * .45, y], [x, y - r * .4]], r * .28); } };
PEOPLE.wedding = p => {
  p.b(T, [[-58, 0, 2], [-54, 60, 3], [-34, 106, 3], [0, 120, 3], [34, 106, 3], [54, 60, 3], [58, 0, 2]]);
  for (let i = 0; i < 26; i++) { const a = Math.PI * (1.04 - i / 25 * 1.08), x = Math.cos(a) * 55, y = 62 + Math.sin(a) * 57; p.f(i % 2 ? G : T, [[x, y, 1], [x + Math.cos(a + 1) * 5, y + Math.sin(a + 1) * 5], [x + Math.cos(a + .4) * 11, y + Math.sin(a + .4) * 11, 1], [x + Math.cos(a - .3) * 5, y + Math.sin(a - .3) * 5]]); }
  roses(p, [[-57, 34, 4], [-54, 64, 5, P], [-44, 92, 5], [-26, 111, 4.4, Y], [-4, 119, 5.4], [18, 115, 4.6, P], [38, 100, 5], [52, 74, 4.6, Y], [57, 42, 5, R]]);
  // him
  p.b(F.stripesN, [[-31, 46, 10], [-33, 24, 9], [-34, 5, 8]], { flat: 1 }); p.b(F.stripesN, [[-23, 46, 10], [-22, 24, 9], [-22, 5, 8]], { flat: 1 }); shoe(p, K, -34, 5.4, 0, .8); shoe(p, K, -22, 5.4, 0, .8);
  p.f(K, [[-36, 80, 1], [-41, 66], [-41, 44], [-46, 16, 1], [-34, 22], [-30, 42], [-15, 40, 1], [-14, 60], [-17, 78, 1]]); p.f(W, [[-27, 82, 1], [-28, 66], [-22, 44, 1], [-16, 44, 1], [-15, 64], [-18, 80, 1]]); p.f(C, [[-27.6, 62, 1], [-24, 52], [-22, 42, 1], [-15, 42, 1], [-14.6, 62, 1], [-20, 56]]); for (const y of [57, 52, 47]) p.ell(N, -18.6, y, .8);
  p.b(K, [[-32, 74, 9], [-30, 60, 8], [-18, 54, 7]]); p.box(W, -18, 51, 3, 6); hand(p, S, -15, 54, .1, 'hold'); p.ell(R, -31, 70, 2.4);
  side(p, 'him', 'all', -23, 82, { skin: S, cheek: O, down: -.75, s: 1.02, nose: 1.5, dress: p => { p.f(N, [[-8, 12, 1], [-3, 13], [-1, 9, 1], [1, 14], [7.6, 16, 1], [4, 20.6], [-4, 20.4], [-8.4, 16]]); p.f(B, [[5.4, 8.4, 1], [8, 8.8], [11.4, 7.6, 1], [8.6, 6.8]]); p.f(I, [[-10.6, 16.6, 1], [0, 18.4], [11.4, 17.2, 1], [11, 15.4, 1], [0, 16.6], [-10, 14.8, 1]]); p.f(I, [[-7.4, 16.6, 1], [-8.6, 33, 1], [0, 34], [8.6, 33.4, 1], [7, 17.4, 1]]); p.f(R, [[-7.4, 16.8, 1], [-7.7, 20.8, 1], [0, 21.6], [7.5, 21.2, 1], [7.1, 17.6, 1], [0, 18]]); } });
  p.off(); p.on('all'); p.f(W, [[-24, 80, 1], [-17, 77, 1], [-17, 82, 1], [-24, 76, 1]]);
  // her
  p.on('all');
  p.f(L, [[22, 104], [34, 92], [40, 62], [48, 26], [58, 0, 1], [34, 0, 1], [26, 40], [18, 80]]);
  p.sock(4, SOLE * 48, 0, 48, { flip: -1 });
  p.tile = 20; p.f(F.lace, [[8, 60, 1], [23, 60, 1], [30, 36], [48, 0, 1], [10, 0, 1], [9, 12], [2, 26], [-5, 32, 1], [2, 44]]); p.hair(P, [[0, 34], [10, 26], [16, 8]], 1).hair(P, [[12, 56], [18, 36], [26, 12]], 1).hair(P, [[19, 56], [28, 30], [38, 8]], 1);
  p.f(W, [[8, 60, 1], [6, 72], [10, 80, 1], [23, 80, 1], [25, 70], [23, 60, 1]]); p.box(R, 7, 58, 17, 3.4);
  p.part('bouquet', 'all', -4, 60, { d: [[0, 0], [-10, -53]], r: [0, 1.2], lag: .8 }); p.f(T, [[-4, 58, 1], [-14, 62], [-12, 68], [2, 70], [6, 62]]); roses(p, [[-9, 65, 4], [-2, 68, 4.4, P], [3, 64, 3.6, Y], [-4, 62, 3.6]]); p.b(G, [[-3, 57, 2], [-1, 50, 1]]);
  p.on('all'); p.b(W, [[13, 76, 7], [8, 64, 6], [-1, 58, 5]]); hand(p, C, 0, 58, 2.9, 'hold', .95); p.b(W, [[21, 76, 7], [20, 62, 6], [6, 44, 5]]); hand(p, C, 6, 43, -2.6, 'hold', .95);
  side(p, 'her', 'all', 16, 82, { flip: -1, down: -.78, s: 1.0, nose: .5, hair: O, back: p => p.f(O, [[2, 22, 1], [-6, 22], [-12, 18], [-12, 10], [-7, 6], [-3, 9], [0, 15], [7.6, 16.6, 1], [6.6, 20.6]]), dress: p => { p.f(O, [[-6, 16, 1], [-2, 12.6, 1], [1.6, 15.6], [8, 16.4, 1], [4.6, 21.2], [-3, 21.4]]); roses(p, [[-4, 20, 2.6, W], [0, 21.8, 2.6, P], [4, 20.6, 2.4, W]]); } });
  p.off(); p.p = 0; p.fit(0, 0, .95); return isle(p, F.meadow);
};
PEOPLE.giraffe = p => {
  p.tile = 40; const leg = (x, y, c = F.hide) => { p.b(c, [[x, y, 9], [x + 1, 26, 5.4], [x, 4, 4.6]], { flat: 1 }); p.f(B, [[x - 2.8, 5, 1], [x - 3.6, 0, 1], [x + 4.4, 0, 1], [x + 3, 5, 1]]); };
  leg(-30, 52, O); leg(-2, 52, O); leg(-36, 54); p.b(O, [[-43, 60, 2], [-50, 46, 1.6], [-47, 34, 1.4]]); p.f(B, [[-47, 36], [-51, 28], [-46, 22], [-43, 29]]);
  p.b(F.hide, [[7, 54, 9], [9, 38, 7]], { flat: 1 }); p.sock(9, SOLE * 50, 0, 50);
  p.part('body', 'all', 0, 50, { r: [0, .03], wob: .03 }); p.f(F.hide, [[-44, 60], [-34, 70], [-14, 72], [4, 78], [18, 70], [18, 56], [8, 46], [-12, 45], [-34, 46], [-44, 52]]);
  const head = (x, y, r, dn, f = 1) => { p.at(x, y, r, 1, f); p.b(O, [[-3, 8, 2], [-4, 15, 1.8]]).ell(B, -4, 15.6, 2); p.b(O, [[1, 8, 2], [2, 15, 1.8]]).ell(B, 2, 15.6, 2); p.f(O, [[-5, 6, 1], [-13, 10], [-14, 6], [-6, 2, 1]]); p.f(F.hide, [[-7, 0], [-6, 8], [1, 10], [8, 6], [18, 2], [23, -1], [22, -6], [15, -8], [4, -6], [-5, -6]]); p.f(H, [[14, 2.4, 1], [19, 1.6], [23.4, -1], [22, -6], [15, -8], [12.6, -4]]); p.ell(B, 20, -1.4, .9, .7).hair(B, [[22, -4.4], [18, -5.2], [14.4, -4.2]], .8); if (dn) p.hair(B, [[-.6, 4.4], [2, 2.4], [5.2, 3.4]], 1.3).hair(B, [[.4, 3.2], [-.4, 1.6]], .8).hair(B, [[2.4, 2.6], [2.6, .8]], .8).hair(B, [[4.2, 3], [5.2, 1.4]], .8); else p.ell(W, 2.4, 4.2, 2.4, 2).ell(N, 3.2, 4.2, 1.3, 1.6).hair(B, [[-.4, 5], [2.4, 6.8], [5.4, 5.2]], 1); p.off(); };
  p.part('up', 'body', 10, 66, { only: 0, idle: [.03, .9, 0] }); p.b(B, [[4, 74, 4], [12, 100, 3], [16, 128, 2]]); p.b(F.hide, [[8, 64, 22], [16, 92, 13], [22, 122, 9]]); head(24, 127, 0, 0);
  p.part('dn', 'body', 10, 66, { only: 1 }); p.b(B, [[6, 78, 4], [28, 94, 3], [48, 84, 3], [54, 60, 2]]); p.b(F.hide, [[8, 64, 22], [28, 86, 14], [47, 74, 11], [48, 46, 9.6], [44, 28, 9]]); head(43, 23, -.35, 1, -1);
  p.p = 0; p.off().fit(-3, 0, .86); return globe(p, F.grass);
};
PEOPLE.ostrich = p => {
  p.b(P, [[-2, 50, 7], [4, 30, 5], [-2, 3, 4]], { flat: 1 }); p.f(P, [[-5, 4, 1], [-4, 0, 1], [14, 0, 1], [12, 3], [2, 5, 1]]);
  p.b(P, [[-16, 50, 8], [-14, 36, 6.4]], { flat: 1 }); p.sock(-14, SOLE * 48, 0, 48);
  p.part('mound', 'all', 0, 0); p.f(O, [[30, 0, 1], [33, 6], [42, 8], [51, 6], [55, 0, 1]]);
  p.part('neck', 'all', 14, 60); p.b(P, [[14, 58, 12], [30, 66, 8], [42, 48, 6.4], [43, 24, 5.6], [43, 5, 5.6]], { flat: 1 });
  p.part('body', 'all', -8, 60, { idle: [.03, 1.3, 0], wob: .06 });
  p.tile = 30; p.f(C, [[-40, 62], [-54, 72], [-58, 84], [-50, 82], [-52, 92], [-42, 86], [-40, 94], [-32, 84], [-22, 76, 1], [-26, 58]]); for (const [a, b] of [[-50, 82], [-44, 84], [-38, 86]]) p.hair(N, [[-30, 70], [(a - 30) / 2, (b + 70) / 2 + 1], [a, b]], .9);
  p.f(F.plume, [[-40, 70], [-24, 84], [0, 84], [18, 74], [22, 60], [10, 48], [-10, 44], [-30, 50], [-40, 60]]); p.f(C, [[-26, 72, 1], [-8, 74], [8, 66], [12, 56], [2, 56], [-8, 54], [-14, 58], [-20, 56], [-22, 62], [-28, 62]]); for (const [a, b, c, d] of [[-20, 68, -14, 60], [-10, 69, -5, 58], [0, 66, 4, 58]]) p.hair(N, [[a, b], [(a + c) / 2 - 1, (b + d) / 2], [c, d]], 1);
  // that's not where it went in
  p.part('up', 'all', -36, 0, { only: 1, wob: .10 }); p.b(P, [[-40, 1, 5.6], [-42, 12, 5.6], [-39, 24, 6]], { flat: 1 }); p.f(P, [[-44, 24], [-45, 32], [-39, 36], [-33, 33], [-32, 27], [-38, 22]]); p.f(Y, [[-34, 32, 1], [-22, 24, 1], [-22.6, 21.6, 1], [-34, 25, 1]]); p.hair(O, [[-33, 28.4], [-28, 26], [-23, 23]], .8); p.f(P, [[-41, 28.6], [-38, 31.4], [-34.4, 28.8], [-37.4, 26.6]]); p.hair(N, [[-41, 29], [-38.4, 27], [-34.6, 28]], 1.2).hair(N, [[-39.6, 27.8], [-40.2, 26]], .8).hair(N, [[-37.6, 27.2], [-37.6, 25.4]], .8); for (const x of [-43, -40, -37]) p.hair(N, [[x, 34], [x - 1.4, 39]], .9);
  p.f(O, [[-50, 0, 1], [-46, 5], [-40, 7], [-33, 5], [-30, 0, 1]]);
  p.p = 0; p.fit(0, 0, 1); return isle(p, F.sand, 60, 40, .5);
};
PEOPLE.sleeper = p => {
  const v = c => c;
  p.b(Y, [[-60, 0, 3], [-60, 66, 3]], { flat: 1 }).b(Y, [[-52, 0, 0.1], [-52, 1, .1]]); p.b(Y, [[-60, 62, 3], [-58, 72, 3], [-50, 74, 3]]); for (const y of [30, 46, 60]) p.b(Y, [[-60, y, 2], [-50, y, 2]]); p.ell(Y, -60, 69, 3.4);
  p.b(Y, [[56, 0, 3], [56, 40, 3]], { flat: 1 }); p.ell(Y, 56, 43, 3.4); p.b(Y, [[-60, 16, 2.4], [56, 16, 2.4]]);
  p.tile = 12; p.f(F.stripes, [[-58, 18, 1], [-58, 30], [-50, 32], [44, 32], [53, 30], [54, 18, 1]]);
  p.f(W, [[-57, 31], [-60, 42], [-52, 50], [-38, 48], [-26, 42], [-22, 33], [-34, 30]]); p.hair(P, [[-54, 36], [-46, 40], [-36, 40]], 1);
  p.sock(16, 41, Math.PI / 2, 46);
  // asleep, till now
  const cap = p => { p.f(R, [[-9, 12, 1], [-9, 18], [-2, 23], [6, 21], [8.6, 16, 1], [0, 15]]); p.f(R, [[-7, 17, 1], [-14, 20], [-21, 13], [-23, 4, 1], [-15, 9], [-9, 13, 1]]); p.b(W, [[-9, 12.6, 3.4], [0, 15.4, 3.4], [8.6, 15.8, 3.4]]); p.ell(W, -23, 3, 3); };
  p.part('zz', 'all', 0, 0, { only: 0, idle: [0, .9, 0, 1.5, 3] }); p.b(L, [[-16, 66, 1.6], [-9, 66, 1.6, 1], [-16, 58, 1.6, 1], [-9, 58, 1.6]]); p.b(L, [[-4, 82, 1.9], [6, 82, 1.9], [-4, 71, 1.9], [6, 71, 1.9]]);
  p.part('head0', 'all', -40, 40, { only: 0, idle: [.02, .9, 0] });
  p.at(-37, 36, 1.12, 1.06); p.f(S, [[-3.6, -4, 1], [-4.2, 2], [-6.8, 6.5], [-7.8, 12], [-5, 18.4], [1, 20.4], [5.6, 18.8], [7.6, 15.6], [7.7, 13.2], [9.4, 11.2], [11.4, 9.2, 1], [9.2, 8.2], [8.6, 7.4], [7.7, 4.2], [8, 2.6], [6.2, .8], [2.8, 1.8], [1.9, -1], [2.4, -4, 1]]); p.ell(O, 3.9, 7.2, 2.3, 2.1); p.hair(N, [[3.4, 11.8], [5.4, 10.4], [7.4, 11.4]], 1.1); p.f(B, [[5, 8.6, 1], [8, 8.6], [11, 5.6, 1], [7, 6.4], [3.4, 5.2]]); cap(p); p.off();
  p.part('body', 'all', 0, 0); p.tile = 34; const heap = (a) => [[-34, 28, 1], [-34, 42 + a], [-22, 50 + a], [0, 52], [20, 50], [26, 46], [24, 28, 1]];
  p.part('b0', 'all', 0, 0, { only: 0, idle: [0, .9, 0, 0, .8] }); p.f(F.rounds, heap(0)); p.f(W, [[-34, 40], [-32, 48], [-22, 52, 1], [-18, 44], [-22, 34], [-34, 32]]);
  side(p, 'head1', 'all', -33, 52, { wide: 1, skin: S, cheek: O, down: -.36, r0: 0, s: 1.06, nose: 1.8, wob: .14, dress: p => { p.f(B, [[5, 8.6, 1], [8, 8.6], [11, 5.6, 1], [7, 6.4], [3.4, 5.2]]); cap(p); } }); for (const q of p.parts) if (q.n.startsWith('head1')) q.only = q.n === 'head1_o' ? 2 : 1;
  p.part('b1', 'all', 0, 0, { only: 1 }); p.off(); p.f(W, [[-46, 34], [-44, 48], [-34, 56], [-24, 52], [-16, 36], [-34, 30]]); p.f(F.rounds, heap(-4)); p.b(W, [[-38, 48, 8], [-28, 38, 7], [-16, 44, 6]]); hand(p, S, -15, 45, .6, 'hold');
  p.p = 0; p.fit(1, 0, .98); return isle(p, F.roundsN);
};
PEOPLE.pram = p => {
  p.part('leg', 'all', 14, 50, { idle: [.12, 2.2, 0], calm: .2 }); p.b(S, [[10, 48, 12], [16, 60, 11]], { flat: 1 }); p.sock(16, 58, Math.PI, 42, { flip: 1 });
  side(p, 'head', 'all', -14, 52, { flip: 1, s: 1.38, down: .16, r0: .75, wide: 1, skin: S, nose: -.6, chin: -.2, cheek: O, brow: -1, wob: .16, dress: p => { p.f(W, [[-8, 8, 1], [-9, 16], [-3, 22.6], [4, 21.8], [8.6, 16.6, 1], [3, 18], [-1, 14], [-2, 8], [-1, 2, 1], [-5, 2, 1]]); p.hair(R, [[-7.6, 9], [-7.4, 15], [-2.6, 20.6], [4, 19.8]], 1.2); p.f(R, [[-1, 1, 1], [5, 4], [5, -1], [-1, 1, 1], [-6, 4], [-6, -2]]); } });
  p.off(); p.b(S, [[-4, 56, 7], [8, 62, 6]]); p.part('arm', 'all', 4, 60, { r: [0, .35], idle: [.2, 2.7, 1], calm: .1 }); p.b(S, [[-2, 52, 7], [8, 66, 6]]); hand(p, S, 8, 67, 1.0, 'open', 1.0);
  p.on('all'); p.tile = 30; p.f(F.spots, [[-44, 48, 1], [-52, 70], [-42, 92], [-20, 98, 1], [-26, 78], [-22, 60], [-12, 48, 1]]); p.hair(P, [[-42, 50], [-44, 72], [-22, 96]], 1.4).hair(P, [[-30, 50], [-34, 72], [-21, 96]], 1.4);
  p.f(N, [[-46, 50, 1], [-44, 30], [-28, 18], [12, 18], [30, 30], [36, 50, 1]]); p.tile = 26; p.f(F.curls, [[-46, 50, 1], [-44, 30], [-28, 18], [12, 18], [30, 30], [36, 50, 1]]); p.b(Y, [[-48, 50, 3], [38, 50, 3]]); p.b(Y, [[34, 46, 2.2], [52, 58, 2.2], [56, 70, 2.2]]); p.b(R, [[54, 68, 4], [58, 74, 4]]);
  for (const [x, r] of [[-28, 17], [16, 17]]) { p.part('w' + x, 'all', x, r, { idle: [.05, 1, 0] }); const n = 44; p.b(C, Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(i / n * TAU) * r, r + Math.sin(i / n * TAU) * r, 2.2]), { flat: 1 }); for (let i = 0; i < 6; i++) p.b(C, [[x, r, 1], [x + Math.cos(i * TAU / 6 + .3) * r, r + Math.sin(i * TAU / 6 + .3) * r, 1]], { flat: 1 }); p.ell(Y, x, r, 2.6); }
  p.p = 0; return isle(p, F.leaves, 54, 44);
};
PEOPLE.tightrope = p => {
  p.b(C, [[-150, 26, 1.3], [0, 20, 1.3], [150, 26, 1.3]]);
  p.part('all2', 'all', 0, 20, { idle: [.035, 1.6, 0], wob: .22 });
  p.part('leg', 'all2', -4, 60, { idle: [.10, 1.6, .5], calm: .3 }); p.b(C, [[-4, 58, 10], [-14, 44, 8.6], [-28, 40, 7.4], [-36, 38, 6]]); p.f(R, [[-33, 42, 1], [-34, 34.6, 1], [-42, 33], [-50, 26], [-52, 29], [-46, 39]]);
  p.on('all2'); p.b(C, [[2, 58, 11], [4, 50, 9]], { flat: 1 }); p.sock(4, 21 + SOLE * 48, 0, 48);
  p.tile = 16; p.f(F.flags, [[-8, 72, 1], [-16, 58], [-30, 50, 1], [-20, 47, 1], [-12, 42, 1], [-4, 46, 1], [4, 42, 1], [12, 46, 1], [22, 44, 1], [30, 51, 1], [18, 58], [10, 72, 1]]);
  p.tile = 20; p.f(F.stripesY, [[-8, 72, 1], [-9, 84], [-6, 94, 1], [8, 94, 1], [11, 84], [10, 72, 1]]); p.box(R, -9, 70, 20, 3);
  p.b(C, [[-3, 90, 7], [-18, 84, 6], [-30, 90, 5]]); hand(p, C, -31, 91, 2.7, 'open');
  p.b(C, [[6, 90, 7], [20, 92, 6], [30, 104, 5]]); hand(p, C, 31, 105, 1.1, 'hold');
  p.part('brol0', 'all2', 33, 108, { only: 0, idle: [.06, 1.6, 1] }); p.b(B, [[32, 98, 1.3], [38, 128, 1.3]]); p.tile = 24; p.f(F.harl, [[14, 126, 1], [22, 138], [40, 142], [56, 132], [61, 118, 1], [53, 122, 1], [46, 121, 1], [38, 125, 1], [30, 124, 1], [22, 127, 1]]); p.ell(Y, 40, 143, 1.6);
  p.part('brol1', 'all2', 33, 108, { only: 1, wob: .2 }); p.b(B, [[32, 98, 1.3], [38, 118, 1.3]]); p.f(F.harl, [[36, 113, 1], [40, 113, 1], [54, 122], [62, 137, 1], [53, 131, 1], [46, 136, 1], [38, 131, 1], [30, 139, 1], [24, 134, 1], [13, 143, 1], [22, 124]]);
  side(p, 'head', 'all2', 1, 95, { down: -.95, s: 1.04, nose: .6, ear: 0, back: p => p.f(N, [[2, 21.6, 1], [-6, 21], [-9, 14], [-7, 6], [-3, 7], [0, 16], [8, 17, 1], [7, 20.6]]), dress: p => { p.f(I, [[-7, 15, 1], [-2, 11, 1], [2, 16], [8.2, 16.6, 1], [5, 21.8], [-3, 21.8]]); p.ell(I, -7, 21, 4.4); p.f(R, [[-3, 21, 1], [-8, 32], [-2, 35], [0, 27], [1, 21, 1]]); p.b(Y, [[-7, 17, 1.6], [0, 20.4, 1.6], [8, 18.6, 1.6]]); } });
  p.off().fit(-2, -6, .93); return p;
};
PEOPLE.statue = p => {
  p.f(I, [[-26, 0, 1], [-26, 6, 1], [-22, 8, 1], [-22, 26, 1], [-26, 28, 1], [-26, 34, 1], [28, 34, 1], [28, 28, 1], [24, 26, 1], [24, 8, 1], [28, 6, 1], [28, 0, 1]]); p.box(N, -14, 12, 30, 11); p.b(Y, [[-10, 19, 1.2], [12, 19, 1.2]]); p.b(Y, [[-6, 15.4, 1.2], [8, 15.4, 1.2]]);
  p.b(L, [[-10, 72, 13], [-14, 54, 10], [-12, 38, 8]], { flat: 1 }); p.f(L, [[-17, 40, 1], [-17, 34, 1], [2, 34, 1], [0, 37], [-7, 41, 1]]);
  p.b(L, [[3, 74, 14], [9, 66, 11]], { flat: 1 }); p.sock(9, 34 + SOLE * 46, 0, 46);
  p.f(L, [[-16, 112, 1], [-20, 100], [-15, 86], [-18, 72], [-10, 64], [8, 65], [13, 76], [11, 88], [16, 101], [11, 112, 1]]);
  p.hair(T, [[-10, 102], [-4, 99], [0, 102]], 1.1).hair(T, [[1, 102], [6, 99], [11, 102]], 1.1).hair(T, [[-2, 98], [-3, 88], [-2, 80]], 1.1).ell(T, -2, 79, .9);
  // arms gone since about the year 400
  p.f(L, [[-15, 112, 1], [-24, 106], [-26, 98, 1], [-21, 96, 1], [-16, 99, 1]]); p.f(T, [[-26, 98, 1], [-23.6, 98.6, 1], [-21, 96, 1], [-23, 95, 1]]); p.f(L, [[10, 112, 1], [19, 108], [23, 100, 1], [18, 97, 1], [13, 100, 1]]); p.f(T, [[23, 100, 1], [20.6, 99.6, 1], [18, 97, 1], [21, 96.4, 1]]);
  p.tile = 18; p.f(C, [[-20, 78], [-6, 74], [14, 78], [18, 72], [12, 62], [15, 50], [10, 42, 1], [6, 52], [0, 58], [-10, 60], [-20, 66]]); for (const [a, b] of [[-14, 70], [-4, 66], [6, 64]]) p.hair(T, [[a - 4, b + 6], [a + 4, b + 3], [a + 9, b - 6]], 1);
  side(p, 'head', 'all', -2, 112, { skin: L, cheek: -1, lip: T, brow: T, eye: T, down: -.8, s: 1.02, nose: 1, wob: .02, dress: p => { p.f(T, [[-8, 13, 1], [-3, 11.4, 1], [-1.6, 15], [2.4, 16], [7.8, 16.4, 1], [5, 20.8], [-3, 20.8]]); for (let i = 0; i < 6; i++) p.ell(L, -6 + i * 2.6, 18.6 - Math.abs(i - 2) * .5, 1.1, .8); for (let i = 0; i < 6; i++) p.f(Y, [[-7 + i * 2.8, 14.6 + i * .2, 1], [-7 + i * 2.8, 18 + i * .1], [-4 + i * 2.8, 19.4, 1], [-4.6 + i * 2.8, 16]]); } });
  p.off(); p.part('crack', 'all', 0, 0, { only: 1 }); p.b(N, [[-10, 110, .4], [-6, 106, 1.2, 1], [-7, 102, 1], [-3, 98, .9], [-4, 94, .3]]); p.b(N, [[6, 111, .4], [5, 107, 1], [8, 104, .4]]);
  const bird = (x, y) => { p.f(W, [[x - 9, y - 1, 1], [x - 4, y + 4], [x + 3, y + 5], [x + 7, y + 8.6], [x + 9, y + 6], [x + 7, y], [x, y - 3]]); p.f(O, [[x + 9, y + 7.4, 1], [x + 12, y + 6, 1], [x + 9, y + 5.4, 1]]); p.ell(N, x + 7.4, y + 6.8, .7); };
  p.part('sit', 'head', 0, 0, { only: 0 }); bird(-4, 137); p.b(O, [[-4, 135, .8], [-4, 132, .8]]).b(O, [[-2, 135, .8], [-2, 132, .8]]);
  p.part('fly', 'all', 0, 0, { only: 1, d: [[0, 0], [-22, 12]], lag: .9 }); bird(-8, 128); p.f(C, [[-10, 130, 1], [-18, 142], [-12, 144], [-4, 131, 1]]); p.f(C, [[-6, 130, 1], [-2, 144], [4, 142], [0, 131, 1]]);
  p.p = 0; p.fit(0, 0, .86); return globe(p, F.ivy);
};
PEOPLE.mermaid = p => {
  p.f(I, [[-34, 0, 1], [-36, 16], [-26, 30], [-10, 38], [6, 34], [18, 20], [30, 10], [34, 0, 1]]); p.hair(K, [[-24, 24], [-12, 20], [0, 4]], 1.6).hair(K, [[2, 30], [10, 16], [10, 4]], 1.6);
  p.part('tail', 'all', -2, 44, { idle: [.03, 1.2, 0] }); p.sock(26, 30, Q8, 48, { bend: 1.0 });
  p.tile = 26; p.f(F.scales, [[-20, 58, 1], [-22, 46], [-14, 36], [2, 36], [14, 32], [21, 23, 1], [31, 33, 1], [20, 46], [6, 54], [-2, 60, 1]]);
  p.on('all'); p.f(C, [[-19, 86, 1], [-22, 74], [-18, 64], [-20, 57, 1], [-2, 59, 1], [-4, 66], [0, 76], [-4, 86, 1]]); p.f(F.scalesR, [[-3, 80, 1], [-1.4, 76], [-2, 71], [-8, 70], [-13, 74], [-13, 80, 1], [-8, 82]]); p.b(Y, [[-21, 58, 2.2], [-11, 61, 2.2], [-1, 60, 2.2]]);
  p.b(C, [[-17, 83, 7], [-28, 70, 6], [-26, 54, 5]]); hand(p, C, -26, 52, -1.4, 'flat');
  // a comb, and the hair that goes with it
  p.b(C, [[-6, 82, 7], [8, 80, 6], [16, 94, 5]]); hand(p, C, 16.5, 95, 1.6, 'hold'); p.f(Y, [[8, 100, 1], [10, 106, 1], [24, 104, 1], [23, 98, 1]]); for (let i = 0; i < 6; i++) p.b(Y, [[11 + i * 2.2, 104, .9], [11.6 + i * 2.2, 110, .5]], { flat: 1 });
  side(p, 'head', 'all', -11, 88, { down: -.72, s: 1.08, nose: .6, ear: 0, dress: p => { p.f(R, [[7.8, 17.4, 1], [3, 23], [-5, 23], [-11, 17], [-12, 6], [-18, -4], [-16, -14], [-23, -26], [-15, -32], [-8, -22], [-9, -12], [-4, -4], [-4, 6], [-1, 14], [3, 17]]); p.hair(P, [[4, 20.4], [-5, 18], [-9, 6], [-13, -4]], 1).hair(P, [[-13, -8], [-11, -18], [-17, -27]], 1); p.f(Y, [[2, 21, 1], [4, 26.4, 1], [6.2, 22.6, 1], [10.6, 24, 1], [8, 20, 1], [10, 16, 1], [5.4, 17.6, 1]]); } });
  p.off(); p.p = 0; p.fit(0, 0, .98); return globe(p, F.sea);
};
PEOPLE.ghost = p => {
  p.p = 0; p.f(K, [[-52, 0, 1], [-52, 30], [-44, 40], [-34, 40], [-26, 30], [-26, 0, 1]]); p.b(I, [[-45, 28, 1.6], [-33, 28, 1.6]]).b(I, [[-43, 21, 1.6], [-35, 21, 1.6]]);
  p.f(K, [[34, 0, 1], [34, 20], [40, 26], [48, 26], [54, 20], [54, 0, 1]]); p.b(I, [[38, 18, 1.4], [50, 18, 1.4]]).b(I, [[40, 13, 1.4], [48, 13, 1.4]]);
  p.part('float', 'all', 0, 60, { idle: [.02, 1.1, 0, 0, 3] });
  p.b(H, [[6, 44, 7], [8, 36, 6]], { flat: 1 }); p.sock(8, 40, 0, 46);
  p.part('b', 'float', 0, 60, { only: 0 }); p.tile = 30; p.f(W, [[-24, 24, 1], [-22, 60], [-20, 94], [-10, 114], [8, 116], [20, 100], [22, 74], [28, 46], [30, 26, 1], [22, 32], [16, 25, 1], [8, 31], [0, 23, 1], [-8, 30], [-16, 22, 1]]);
  p.b(W, [[-14, 84, 12], [-32, 92, 11], [-42, 104, 8]]).b(W, [[14, 84, 12], [32, 94, 11], [44, 104, 8]]); p.ell(N, -5, 98, 3.4, 5).ell(N, 8, 98, 3.4, 5).ell(N, 2, 84, 3, 5); for (const [a, b] of [[-12, 40], [2, 38], [16, 42]]) p.hair(L, [[a, 72], [a + 2, b + 14], [a - 1, b - 8]], 1.6);
  p.part('c', 'float', 0, 60, { only: 1, wob: .06 }); p.f(W, [[-26, 24, 1], [-24, 60], [-20, 88], [-6, 104], [12, 102], [24, 88], [26, 70], [28, 56, 1], [16, 58], [4, 54, 1], [0, 40], [-8, 32], [-16, 22, 1]]);
  p.b(W, [[-12, 76, 12], [-4, 62, 10], [4, 54, 7]]).b(W, [[18, 76, 12], [26, 64, 10], [24, 56, 7]]); p.ell(N, 6, 82, 3.6, 4).ell(N, 18, 80, 3.4, 4).ell(N, 13, 69, 2, 2.4); p.hair(N, [[1, 90], [6, 91], [10, 88]], 1.3).hair(N, [[15, 87], [19, 88], [23, 85]], 1.3); p.hair(L, [[-14, 80], [-14, 54], [-18, 34]], 1.6).hair(L, [[-4, 90], [-6, 60], [-10, 40]], 1.6);
  p.p = 0; p.off(); return isle(p, F.meadowN, 58, 40);
};
PEOPLE.dancer = p => {
  p.b(P, [[-8, 58, 11], [-9, 34, 8], [-10, 12, 5]], { flat: 1 }); p.f(R, [[-13, 14, 1], [-7, 14, 1], [-8, 4], [-10, -.5, 1], [-12, 5]]); p.hair(R, [[-13, 16], [-7, 20]], 1.2).hair(R, [[-7, 16], [-13, 20]], 1.2);
  p.part('leg', 'all', -2, 60, { idle: [.03, 1.4, 0] }); p.b(P, [[-2, 60, 12], [16, 66, 10], [24, 69, 8.6]], { flat: 1 }); p.sock(20, 68, Math.PI / 2 + .0, 48, { bend: .55 });
  p.on('all'); p.tile = 16; p.f(F.petals, [[-10, 74, 1], [-24, 78], [-44, 70, 1], [-40, 64, 1], [-46, 60, 1], [-38, 57, 1], [-40, 52, 1], [-26, 52], [-8, 54], [10, 52], [22, 52, 1], [22, 57, 1], [28, 60, 1], [22, 64, 1], [26, 70, 1], [10, 78], [0, 74, 1]]);
  p.hair(R, [[-8, 72], [-22, 70], [-38, 62]], 1.1).hair(R, [[-7, 70], [-18, 62], [-30, 55]], 1.1).hair(R, [[0, 72], [12, 68], [22, 58]], 1.1);
  p.f(R, [[-12, 74, 1], [-13, 86], [-10, 94, 1], [3, 94, 1], [5, 84], [2, 74, 1]]); p.f(C, [[-10, 94, 1], [-12, 98], [4, 98], [3, 94, 1], [-3, 91]]);
  p.b(C, [[-8, 95, 6], [-22, 106, 5.4], [-14, 124, 4.6]]); hand(p, C, -14, 125, .9, 'flat', .9); p.b(C, [[1, 95, 6], [14, 104, 5.4], [8, 122, 4.6]]); hand(p, C, 8, 123, 2.2, 'flat', .9, -1);
  side(p, 'head', 'all', -4, 96, { down: -.95, s: .98, nose: .5, ear: C, hair: N, back: p => p.f(N, [[2, 22, 1], [-6, 21], [-9, 14], [-6, 8], [-3, 9], [0, 15], [7.6, 16.8, 1], [6.6, 20.6]]).ell(N, -8, 21, 4.6), dress: p => { p.f(N, [[-6, 15, 1], [-2, 12.6, 1], [1.6, 16], [8, 16.6, 1], [4.6, 21.2], [-3, 21.4]]); p.b(R, [[-8, 16, 1.6], [-4, 20.6, 1.6], [2, 22.4, 1.6]]); } });
  p.off(); p.p = 0; p.fit(-4, 0, .92); return globe(p, F.stage);
};
PEOPLE.snowman = p => {
  for (const [x, h] of [[-52, 60], [48, 74]]) { p.box(B, x - 2, -8, 4, 14); for (let i = 0; i < 3; i++) { const y = 2 + i * h * .25, w = 17 - i * 4.4; p.f(T, [[x - w, y, 1], [x, y + h * .48, 1], [x + w, y, 1], [x, y - 3]]); p.f(W, [[x - w * .42, y + h * .28, 1], [x, y + h * .48, 1], [x + w * .42, y + h * .28, 1], [x + w * .2, y + h * .24], [x, y + h * .29], [x - w * .2, y + h * .23]]); } }
  p.tile = 34; p.ell(F.snow, -6, 23, 27, 25); p.sock(4, SOLE * 48 - 1, 0, 48);
  p.b(B, [[16, 56, 2], [34, 66, 1.8], [46, 78, 1]]); p.b(B, [[36, 67, 1.4], [46, 66, .8]]); p.ell(F.snow, -6, 56, 20, 18);
  p.b(B, [[-22, 58, 2], [-38, 52, 1.8], [-48, 40, 1]]); p.b(B, [[-40, 50, 1.4], [-50, 50, .8]]); for (const y of [50, 58, 66]) p.ell(N, 1, y, 1.7);
  // it rolls right round to the front
  const hd = (x, y, a) => { p.at(x, y, a); p.ell(W, 0, 0, 14, 13.4); p.f(O, [[7, 1.6, 1], [23, -2, 1], [7, -3.2, 1]]); p.ell(N, 5, 5, 1.8).ell(N, 11, 4.4, 1.4); for (const [u, v] of [[2, -7], [5, -8.4], [8.4, -8], [11, -6.2]]) p.ell(N, u, v, .95); p.f(B, [[-15, 9, 1], [-12, 12.6], [2, 14.4], [13, 11, 1], [12, 8.6, 1], [0, 11.6]]); p.f(B, [[-10, 11, 1], [-10, 29, 1], [7, 31, 1], [8, 13, 1]]); p.f(R, [[-10, 13, 1], [-10, 18, 1], [7.6, 20, 1], [8, 14.6, 1], [-1, 15.6]]); p.off(); };
  p.part('up', 'all', -5, 84, { only: 0, idle: [.03, .8, 0] }); hd(-5, 83, 0); p.tile = 14; p.f(F.stripes, [[-20, 74], [-6, 69], [10, 73], [11, 78], [-6, 75], [-20, 79]]); p.f(F.stripes, [[-14, 76, 1], [-22, 56, 1], [-14, 54, 1], [-8, 74, 1]]);
  p.part('dn', 'all', 14, 60, { only: 1, wob: .16 }); p.tile = 14; p.f(F.stripes, [[-20, 71], [-6, 76], [10, 73], [11, 78], [-6, 80], [-20, 77]]); p.f(F.stripes, [[-14, 76, 1], [-22, 56, 1], [-14, 54, 1], [-8, 74, 1]]); hd(17, 64, -.95);
  p.p = 0; p.off().fit(0, 0, .98); return globe(p, F.snow, 70);
};
PEOPLE.bath = p => {
  p.tile = 20; p.f(F.tiles, [[-62, 0, 1], [-62, 104, 1], [62, 104, 1], [62, 0, 1]]);
  p.b(Y, [[57, 34, 4], [57, 58, 4], [50, 62, 4], [47, 57, 4]]); p.b(Y, [[52, 67, 3], [62, 67, 3]]); p.b(Y, [[57, 58, 4], [57, 67, 3]]);
  p.b(S, [[4, 48, 12], [10, 66, 11], [12, 69, 10]], { flat: 1 }); p.sock(8, 70, Math.PI / 2, 48);
  p.f(S, [[-42, 40, 1], [-46, 60], [-40, 72], [-24, 72], [-16, 62], [-16, 40, 1]]);
  p.part('arm', 'all', -22, 66, { r: [0, -.7], lag: .3, idle: [.10, 2.4, 0], calm: 0 }); p.b(S, [[-22, 66, 8], [-6, 72, 7], [2, 86, 6]]); hand(p, S, 2, 87, 1.4, 'hold'); p.b(Y, [[2, 84, 2], [5, 106, 2]]); p.f(F.spots, [[0, 104, 1], [0, 116], [6, 120], [11, 115], [10, 104, 1]]);
  side(p, 'head', 'all', -30, 72, { skin: S, cheek: O, down: -.42, s: 1.06, nose: 1.7, dress: p => { p.f(B, [[5, 8.8, 1], [8, 8.8], [11.4, 6.8, 1], [7, 6.6], [2.6, 6]]); p.tile = 12; p.f(F.stripesN, [[-9, 12, 1], [-9, 19], [0, 24], [8, 20], [9, 15.4, 1], [0, 14.6]]); } });
  p.off().on('all'); p.f(W, [[-52, 46, 1], [-50, 24], [-40, 12], [-20, 9], [28, 9], [42, 14], [47, 30], [50, 46, 1]]); p.b(W, [[-54, 46, 5], [52, 46, 5]]); p.hair(L, [[-46, 36], [-42, 20], [-24, 13], [16, 12]], 1.6); for (const x of [-34, 32]) p.f(Y, [[x - 5, 12, 1], [x + 5, 12, 1], [x + 4, 4], [x + 8, 0, 1], [x - 6, 0, 1], [x - 3, 5]]);
  for (const [x, y, r] of [[-46, 50, 5], [-38, 51, 6], [-28, 50, 5], [-19, 51, 6], [-9, 50, 5], [0, 51, 6], [9, 49, 4], [28, 50, 5], [37, 51, 6], [45, 49, 4]]) p.ell(W, x, y, r); for (const [x, y, r] of [[-38, 52, 3], [-19, 52, 3], [0, 52, 3], [37, 52, 3]]) p.b(L, [[x - r, y, .8], [x, y + r, .8], [x + r * .8, y + r * .2, .8]]);
  p.part('duck', 'all', 8, 54, { idle: [.12, 1.7, 0, 1, .6] }); p.at(-34, -3); p.f(Y, [[20, 57, 1], [24, 53], [34, 53], [38, 58], [34, 60], [35, 65], [30, 67], [27, 63], [28, 59]]); p.f(O, [[35, 64.4, 1], [39.6, 63, 1], [35, 61.6, 1]]); p.ell(N, 32.4, 64, .9); p.off();
  p.p = 0; p.fit(0, 0, .96); return isle(p, F.tiles, 60, 36);
};
PEOPLE.twohead = p => {
  p.b(F.stripesY, [[-8, 46, 13], [-9, 24, 11], [-9, 5, 10]], { flat: 1 }); shoe(p, R, -9, 5.4, 0, .95, -1);
  p.b(F.stripesY, [[6, 48, 13], [8, 38, 12], [9, 32, 12]], { flat: 1 }); p.sock(9, SOLE * 48, 0, 48);
  p.tile = 20; p.f(F.plaid, [[-24, 86, 1], [-28, 70], [-24, 52], [-26, 38, 1], [24, 38, 1], [22, 54], [26, 70], [22, 86, 1], [0, 90]]); p.f(W, [[-7, 88, 1], [0, 58, 1], [7, 88, 1]]); p.f(Y, [[0, 84, 1], [-6, 88, 1], [-6, 80, 1]]).f(Y, [[0, 84, 1], [6, 88, 1], [6, 80, 1]]); p.hair(N, [[0, 60], [0, 48], [0, 38]], 1); p.ell(Y, 4, 54, 1.3).ell(Y, 4, 46, 1.3);
  p.b(F.plaid, [[-22, 80, 11], [-34, 64, 10], [-26, 50, 8]]); hand(p, C, -24, 49, .3, 'fist'); p.b(F.plaid, [[20, 80, 11], [34, 66, 10], [40, 80, 8]]); hand(p, C, 40.4, 82, 1.5, 'hold'); p.tile = 9; p.b(B, [[42, 84, 1.8], [46, 98, 1.8]]);
  const hat = p => { p.f(N, [[-10, 15.6, 1], [0, 17.6], [11, 16.4, 1], [10.4, 14.4, 1], [0, 15.4], [-9.6, 13.6, 1]]); p.f(I, [[-7.6, 16, 1], [-7.4, 25], [0, 28], [7.4, 25.4], [7.6, 17, 1], [0, 17.6]]); p.f(R, [[-7.7, 16, 1], [-7.6, 19.6, 1], [0, 21], [7.6, 20.2, 1], [7.6, 17, 1], [0, 17.6]]); };
  side(p, 'l', 'all', -10, 87, { flip: -1, down: -.70, s: 1.02, nose: 1.6, dress: p => { p.f(B, [[5, 8.6, 1], [8.6, 8.6], [12, 9.6, 1], [9, 6.4], [6, 6.6]]); hat(p); } });
  side(p, 'r', 'all', 10, 87, { flip: 1, down: -.95, s: 1.02, nose: 1.6, wide: 1, dress: p => { p.f(W, [[-1.6, 9, 1], [3, 8.4], [9.6, 7, 1], [8, 0], [4, -4, 1], [-1, 0]]); hat(p); } });
  p.off(); p.p = 0; return globe(p, F.blocksR);
};
PEOPLE.knight = p => {
  const st = (x, y, w, c = L) => p.hair(c, [[x - w, y + 1], [x, y - 1], [x + w, y + 1]], 1);
  p.b(I, [[-9, 46, 14], [-10, 26, 11], [-10, 6, 10]], { flat: 1 }); p.f(I, [[-15, 6, 1], [-16, 0, 1], [12, 0, 1], [2, 5], [-4, 8, 1]]); p.ell(L, -10, 27, 5, 5.4); p.ell(I, -10, 27, 2.6, 3); st(-9.6, 40, 6); st(-10, 14, 5);
  p.b(I, [[6, 48, 14], [9, 39, 13], [9.6, 34, 12]], { flat: 1 }); p.sock(10, SOLE * 48, 0, 48); p.ell(L, 9, 38, 5.4, 5);
  p.f(I, [[-18, 82, 1], [-22, 66], [-17, 50, 1], [15, 50, 1], [19, 66], [16, 82, 1]]); p.tile = 13; p.f(F.lions, [[-17, 76, 1], [-19, 58], [-20, 36, 1], [18, 36, 1], [16, 58], [15, 76, 1]]); p.b(Y, [[-19, 54, 3], [17, 54, 3]]);
  p.ell(L, -20, 76, 8, 7).ell(I, -20, 74, 6, 5); p.b(I, [[-21, 72, 9], [-27, 58, 8], [-30, 48, 8]]); p.ell(L, -26, 60, 4.6, 4.6); hand(p, I, -31, 46, -1.7, 'fist', 1.2);
  p.b(H, [[34, -4, 2.4], [34, 140, 2.4]], { flat: 1 }); p.f(L, [[31, 138, 1], [34, 150, 1], [37, 138, 1]]); p.f(F.lions, [[34, 134, 1], [58, 130, 1], [50, 122, 1], [58, 112, 1], [34, 110, 1]]);
  p.ell(L, 18, 76, 8, 7).ell(I, 18, 74, 6, 5); p.b(I, [[19, 72, 9], [26, 62, 8], [32, 64, 7]]); hand(p, I, 32, 64, .6, 'fist', 1.2);
  side(p, 'head', 'all', -2, 84, { down: -.52, s: 1.02, skin: S, cheek: O, nose: 1.4, brow: B, wob: .16, dress: p => { p.f(I, [[-5, -5, 1], [-8, 4], [-10, 14], [-6, 22], [2, 24], [7, 21], [8.6, 17, 1], [2.4, 16, 1], [2, 6, 1], [6, 3, 1], [7.6, -4, 1]]); p.ell(L, -2, 13, 2.4); p.f(R, [[-1, 22, 1], [-4, 32], [-14, 36], [-22, 28], [-24, 14, 1], [-18, 22], [-12, 24], [-6, 21, 1]]); p.hair(P, [[-3, 25], [-10, 30], [-19, 24]], 1.1); } });
  // the lid
  p.part('visor', 'head', -4, 97, { r: [1.15, 0], wob: .05 }); p.at(-2, 84, 0, 1.02); p.f(L, [[-3, 16, 1], [4, 19.4], [9.6, 16.4, 1], [15.4, 8.6, 1], [8, 2.6, 1], [-1, 6]]); p.b(N, [[3.6, 13.6, 1.4], [12, 12, 1.2]]); p.b(N, [[4, 9, 1], [10, 8.6, 1]]).b(N, [[4, 6.4, 1], [9, 6.2, 1]]);
  p.off(); p.p = 0; p.fit(-4, 0, .95); return globe(p, F.flagsN);
};
PEOPLE.conductor = p => {
  p.f(B, [[-26, 0, 1], [-22, 12, 1], [24, 12, 1], [28, 0, 1]]); p.tile = 14; p.f(F.lions, [[-22, 12, 1], [24, 12, 1], [24, 9, 1], [-22, 9, 1]]);
  p.b(Y, [[46, 0, 1.6], [46, 52, 1.6]], { flat: 1 }); p.b(Y, [[38, 0, 1.6], [46, 8, 1.6], [54, 0, 1.6]]); p.f(Y, [[34, 50, 1], [58, 66, 1], [57, 69, 1], [33, 53, 1]]); p.f(W, [[35, 54, 1], [55, 67, 1], [50, 77, 1], [30, 64, 1]]); for (let i = 0; i < 3; i++) p.hair(N, [[36.4 - i * 1.6, 58 + i * 3], [46 - i * 1.6, 64.4 + i * 3], [51 - i * 1.6, 67.6 + i * 3]], .7);
  p.b(I, [[-8, 58, 11], [-9, 38, 9.6], [-9, 17, 8.6]], { flat: 1 }); shoe(p, K, -9, 17.4, 0, .85);
  p.b(I, [[3, 58, 11], [7, 50, 10.4], [8, 46, 10]], { flat: 1 }); p.sock(8, 12 + SOLE * 48, 0, 48);
  p.f(I, [[-15, 98, 1], [-19, 80], [-17, 62], [-28, 34, 1], [-16, 40], [-8, 56, 1], [10, 58, 1], [10, 76], [7, 96, 1]]); p.f(W, [[-3, 100, 1], [0, 84], [2, 60, 1], [10, 58, 1], [10, 76], [7, 98, 1]]); for (const y of [66, 73, 80]) p.ell(N, 6.4, y, .9); p.f(R, [[5, 98, 1], [0, 101, 1], [0, 95, 1]]).f(R, [[5, 98, 1], [10, 101, 1], [10, 95, 1]]);
  p.part('la', 'all', -10, 92, { r: [0, .5], lag: .5, idle: [.12, 3.1, 1], calm: 0 }); p.b(I, [[-10, 92, 9.4], [-26, 90, 8.6], [-34, 104, 7.4]]); p.b(W, [[-34.6, 105, 6.4], [-35.6, 107, 6]], { flat: 1 }); hand(p, C, -36, 108, 1.8, 'open');
  p.part('ra', 'all', 5, 92, { r: [0, -.85], lag: .35, idle: [.16, 3.1, 0], calm: 0 }); p.b(I, [[5, 92, 9.4], [20, 92, 8.6], [27, 106, 7.4]]); p.b(W, [[27.6, 107, 6.4], [28.6, 109, 6]], { flat: 1 }); hand(p, C, 29, 110, 1.1, 'hold'); p.b(W, [[31, 113, 1.4], [50, 130, .7]]);
  side(p, 'head', 'all', -3, 98, { down: -.85, s: 1.08, nose: 1.7, brow: W, ear: 0 });
  p.part('h0', 'head', -3, 98, { only: 0 }); p.at(-3, 98, 0, 1.08); p.f(W, [[8, 17.4, 1], [12, 24, 1], [5, 23], [4, 30, 1], [-1, 24], [-7, 30, 1], [-7, 22], [-16, 23, 1], [-11, 16], [-18, 12, 1], [-10, 9], [-14, 2, 1], [-6, 4], [-1, 8], [0, 14], [4, 17]]); p.hair(L, [[5, 20], [-3, 20], [-8, 14]], 1).hair(L, [[1, 17], [-5, 14], [-8, 8]], 1);
  p.part('h1', 'head', -3, 98, { only: 1, wob: .2 }); p.at(-3, 98, 0, 1.08); p.f(W, [[-8, 4, 1], [-10, 12], [-7, 20], [0, 24], [8, 23], [15, 18], [18, 9, 1], [13, 12], [13, 5, 1], [9.6, 13], [6, 17], [0, 15], [-2, 9], [-3, 4, 1]]); p.hair(L, [[-6, 16], [2, 20.6], [11, 17]], 1).hair(L, [[-6, 10], [-3, 16], [4, 19]], 1);
  for (const [i, x, y] of [[0, -50, 118], [1, -46, 134], [2, 54, 108]]) { p.part('n' + i, 'all', x, y, { idle: [.1, 1.9, i, 1, 3], d: [[0, 0], [i ? -4 : 5, -y + 4]], r: [0, i % 2 ? 1.4 : -1.5], lag: .9 + i * .2 }); p.ell(i === 1 ? R : Y, x, y, 4, 3, .4); p.b(i === 1 ? R : Y, [[x + 3.2, y + 1, 1.4], [x + 3.2, y + 15, 1.4]], { flat: 1 }); p.b(i === 1 ? R : Y, [[x + 3.2, y + 15, 2.6], [x + 9, y + 10, 1]]); }
  p.off(); p.p = 0; p.fit(-2, 0, .92); return isle(p, F.stage, 58, 40);
};
PEOPLE.skater = p => {
  p.p = 0; p.hair(L, [[-40, -10], [-10, -3], [30, -8]], 1).hair(L, [[-30, -16], [0, -11], [44, -18]], 1);
  p.part('all2', 'all', 6, 2, { idle: [.03, 1.2, 0], wob: .08 });
  p.b(N, [[4, 48, 10], [9, 27, 8.6], [7, 10, 8]], { flat: 1 }); p.tile = 16; p.b(F.stripesY, [[4, 48, 10], [9, 27, 8.6], [7, 12, 8]], { flat: 1 }); shoe(p, B, 7, 9.6, 0, .85); p.b(L, [[1, 3, 1.4], [1, .4, 1.4]]).b(L, [[14, 3, 1.4], [14, .4, 1.4]]); p.b(L, [[-1, .4, 1.6], [16, .4, 1.6], [20, 2.6, 1]]);
  p.part('leg', 'all2', -4, 52, { idle: [.04, 1.2, 0] }); p.b(F.stripesY, [[-2, 52, 12], [-16, 50, 10.6], [-22, 49, 10]], { flat: 1 }); p.sock(-20, 49.4, -Math.PI / 2, 46);
  p.on('all2'); p.tile = 22; p.f(F.flags, [[-14, 60], [-10, 46, 1], [10, 44, 1], [16, 56], [28, 76], [30, 86, 1], [18, 92, 1], [6, 82], [-6, 70]]); p.tile = 9; p.f(F.fur, [[-15, 60, 1], [-11, 44, 1], [11, 41, 1], [12, 46, 1], [-7, 49, 1], [-10, 62, 1]]);
  p.b(F.flags, [[17, 84, 9], [2, 92, 8], [-14, 96, 7]]); hand(p, Y, -15, 96.4, 2.9, 'open', 1.1);
  p.b(F.flags, [[24, 82, 9], [38, 76, 8], [50, 84, 7]]); hand(p, Y, 51, 85, .7, 'open', 1.1, -1);
  p.part('sc', 'all2', 20, 92, { idle: [.12, 2.2, 0], wob: .1 }); p.tile = 9; p.f(F.stripes, [[18, 88, 1], [6, 92], [-6, 104], [-20, 104, 1], [-19, 111, 1], [-2, 111], [10, 98], [22, 95, 1]]);
  side(p, 'head', 'all2', 24, 88, { r0: .1, down: -.4, s: 1.05, nose: .7, wide: 1, ear: 0, skin: S, cheek: O, back: p => p.f(N, [[-6, 16, 1], [-9, 9], [-6, 2], [-1, 5], [0, 12, 1]]), dress: p => { p.f(R, [[-9, 12, 1], [-8, 20], [0, 24.6], [7, 21.4], [9.2, 15.6, 1], [0, 15]]); p.tile = 7; p.b(F.fur, [[-9, 13, 4], [0, 15.6, 4], [9, 16, 4]]); p.ell(W, -1, 26, 3.4); } });
  // she has to look back over her shoulder, so it's a different head
  for (const q of p.parts) if (q.n === 'head' ) { q.only = 0; } p.part('head2', 'all2', 22, 90, { only: 1, wob: .1 }); p.off();
  p.at(20, 88, .62, 1.05, -1); p.f(N, [[-6, 16, 1], [-9, 9], [-6, 2], [-1, 5], [0, 12, 1]]); p.f(S, [[-3.6, -4, 1], [-4.2, 2], [-6.8, 6.5], [-7.8, 12], [-5, 18.4], [1, 20.4], [5.6, 18.8], [7.6, 15.6], [7.7, 13.2], [9.0, 11.2], [10.2, 9.2, 1], [8.7, 8.2], [8.6, 7.4], [9.0, 6.5], [8.1, 5.9], [8.5, 5.1], [7.7, 4.2], [8, 2.6], [6.2, .8], [2.8, 1.8], [1.9, -1], [2.4, -4, 1]]); p.ell(O, 3.9, 7.2, 2.3, 2.1); p.f(R, [[8.3, 7.2, 1], [9.1, 6.5], [8.0, 5.9, 1], [8.6, 5.2], [7.0, 5.2], [6.4, 6.1, 1]]); p.hair(N, [[2.6, 12.0], [4.6, 10.3], [7.5, 10.9]], 1.15).hair(N, [[4.2, 10.6], [3.9, 9.4]], .7).hair(N, [[5.7, 10.4], [5.9, 9.1]], .7).hair(N, [[7.1, 10.8], [7.8, 9.7]], .7).hair(N, [[2.4, 15], [4.8, 16], [7.4, 15]], 1);
  p.f(R, [[-9, 12, 1], [-8, 20], [0, 24.6], [7, 21.4], [9.2, 15.6, 1], [0, 15]]); p.tile = 7; p.b(F.fur, [[-9, 13, 4], [0, 15.6, 4], [9, 16, 4]]); p.ell(W, -1, 26, 3.4);
  p.off(); p.p = 0; p.fit(4, 0, .98); return globe(p, F.ice, 70);
};
PEOPLE.tall = p => {
  // most of him doesn't fit
  p.f(T, [[-58, 0, 1], [-58, 10], [-50, 16], [-42, 10], [-38, 0, 1]]); p.f(T, [[40, 0, 1], [42, 8], [50, 12], [58, 7], [60, 0, 1]]);
  p.b(F.pin, [[-10, 130, 17], [-12, 80, 15], [-13, 6, 12]], { flat: 1 }); shoe(p, O, -13, 6, 0, 1.05);
  p.tile = 20; p.b(F.hound, [[-10, 150, 17], [-12, 80, 15], [-13, 7, 12]], { flat: 1 }); p.b(F.hound, [[10, 150, 17], [12, 80, 15], [12, 36, 13]], { flat: 1 }); p.sock(12, SOLE * 54, 0, 54);
  p.part('b0', 'all', 0, 0, { only: 0, idle: [0, .8, 0, .6, 0] }); p.tile = 26; p.f(F.plaidG, [[-24, 160, 1], [-24, 104], [-28, 84, 1], [26, 84, 1], [24, 104], [24, 160, 1]]); p.hair(N, [[1, 160], [1, 120], [2, 84]], 1.2); for (const y of [96, 112]) p.ell(Y, 6, y, 1.8);
  p.b(F.plaidG, [[-28, 160, 12], [-34, 110, 11], [-32, 84, 10]]); hand(p, S, -32, 80, -1.6, 'open', 1.2); p.b(F.plaidG, [[28, 160, 12], [36, 112, 11], [35, 88, 10]]); p.f(B, [[24, 50, 1], [24, 76, 1], [50, 76, 1], [50, 50, 1]]); p.b(B, [[31, 76, 2.4], [32, 82, 2.4], [42, 82, 2.4], [43, 76, 2.4]]); p.box(Y, 34, 66, 6, 5); hand(p, S, 35.4, 86, -1.6, 'fist', 1.2);
  p.part('b1', 'all', 0, 0, { only: 1 }); p.tile = 26; p.b(F.plaidG, [[30, 92, 12], [22, 74, 11], [26, 60, 10]]); hand(p, S, 27, 56, -1.4, 'open', 1.2); p.b(F.plaidG, [[0, 160, 50], [1, 122, 50], [18, 100, 44], [40, 86, 30], [48, 78, 20]], { flat: 1 }); p.b(F.plaidG, [[1, 100, 48], [2, 92, 50]], { flat: 1 }); p.b(W, [[45, 80, 21], [48, 76, 19]], { flat: 1 }); p.f(B, [[-52, 0, 1], [-50, 24, 1], [-26, 22, 1], [-28, -2, 1]]); p.b(B, [[-45, 24, 2.4], [-43, 30, 2.4], [-34, 29, 2.4], [-33, 23, 2.4]]); p.box(Y, -42, 12, 6, 5);
  side(p, 'head', 'b1', 49, 76, { rot: Math.PI + .35, flip: 1, r0: 0, down: 0, wob: .16, skin: S, cheek: O, s: 1.2, nose: 2.0, wide: 1, dress: p => { p.f(B, [[-8, 10, 1], [-9, 16], [-4, 21], [2, 21.4], [6, 19.4, 1], [0, 17], [-2, 12, 1]]); p.f(B, [[5, 8.8, 1], [8, 8.8], [12, 7.4, 1], [7, 6.4], [3, 6]]); } });
  for (const q of p.parts) if (q.n === 'head' || q.n === 'head_c') q.only = 1; else if (q.n === 'head_o') q.only = 2;
  p.part('hat', 'all', 34, 8, { only: 1, idle: [0, 1, 0], wob: .3 }); p.off(); p.at(46, 3, .2); p.ell(I, 0, 0, 15, 2.6); p.f(I, [[-9, 0, 1], [-8.4, 11], [0, 14], [8.4, 11], [9, 0, 1]]); p.f(R, [[-9, 1, 1], [-9, 4, 1], [9, 4, 1], [9, 1, 1]]);
  p.off(); p.p = 0; return globe(p, F.bricks ?? F.blocks, 70);
};
PEOPLE.swing = p => {
  p.b(B, [[-56, -14, 14], [-52, 40, 11], [-50, 90, 9], [-40, 126, 8]]); p.b(B, [[-48, 108, 7], [-20, 126, 6], [30, 130, 4]]); p.tile = 26;
  for (const [x, y, r] of [[-46, 128, 20], [-20, 138, 18], [8, 136, 17], [32, 138, 14], [-62, 108, 15]]) p.ell(F.leaves, x, y, r);
  p.part('sw', 'all', -2, 130, { idle: [.16, 1.5, 0], calm: .5, r: [.12, .18] });
  p.b(C, [[-6, 130, 1.2], [-13, 46, 1.2]], { flat: 1 }); p.b(Y, [[-18, 44, 4], [6, 44, 4]]);
  p.b(C, [[-4, 50, 10], [12, 50, 9], [18, 38, 7]]); p.f(R, [[14, 40, 1], [21, 40, 1], [24, 32], [30, 27], [28, 24], [18, 26], [14, 32]]);
  p.b(C, [[-4, 51, 10], [12, 53, 9.4]], { flat: 1 }); p.sock(9, 53, Math.PI / 2 - .16, 44);
  p.tile = 14; p.f(F.petals, [[-13, 72, 1], [-16, 58], [-18, 48, 1], [10, 46, 1], [13, 54], [4, 60], [-1, 72, 1]]); p.f(F.petals, [[-13, 80, 1], [-14, 70, 1], [0, 70, 1], [0, 80, 1]]); p.b(R, [[-14, 70, 2.6], [0, 70, 2.6]]);
  
  side(p, 'head', 'sw', -7, 80, { down: -.52, r0: .12, s: 1.05, nose: .1, chin: 0, ear: 0, hair: Y, dress: p => { p.f(Y, [[8, 16, 1], [5, 21], [-3, 22.4], [-9, 18], [-9.6, 10], [-6, 6], [-3, 9], [-1, 14], [3, 16]]); p.b(Y, [[-8, 10, 5], [-16, 6, 4.4], [-22, -2, 3], [-26, -4, .8]]); p.f(R, [[-8, 10, 1], [-13, 15], [-15, 9, 1], [-11, 8, 1], [-14, 2], [-9, 4]]); } });
  p.off().on('sw'); p.b(C, [[-5, 77, 6], [6, 66, 5.4], [-5, 60, 4.6]]); hand(p, C, -5, 60, 2.6, 'fist', .85);
  p.p = 0; p.fit(6, 0, .93); return globe(p, F.meadow, 62, -4);
};
PEOPLE.moon = p => {
  p.part('all2', 'all', 0, 60, { idle: [.03, .7, 0], wob: .03 });
  p.part('leg', 'all2', 4, 20, { idle: [.10, 1.4, 0], calm: .2 }); p.b(H, [[0, 32, 10], [4, 18, 9]], { flat: 1 }); p.sock(4, 21, 0, 52);
  p.on('all2'); p.f(Y, [[34, 130, 1], [2, 134], [-32, 112], [-44, 74], [-30, 36], [2, 16], [32, 24, 1], [10, 32], [-4, 48], [-10, 62], [-9, 70], [2, 74, 1], [-8, 80], [-10, 86], [-6, 90, 1], [-10, 96], [-6, 112], [8, 124]]);
  p.f(H, [[20, 130], [0, 128], [-26, 106], [-37, 74], [-26, 42], [2, 21], [-16, 40], [-26, 74], [-16, 106], [2, 122]]);
  p.f(R, [[-7, 58, 1], [-12, 60, 1], [-19, 59], [-13, 56, 1], [-18, 52], [-8, 54, 1]]); p.ell(P, -23, 66, 5.4); p.hair(O, [[-3, 73], [-6, 70], [-10, 71]], 1.1);
  p.part('o', 'all2', 0, 0, { only: 0 }); p.f(W, [[-26, 85, 1], [-20, 90], [-13, 87, 1], [-18, 82]]); p.ell(N, -16.6, 86.4, 2.4, 2.8); p.hair(N, [[-27, 85], [-20, 91.6], [-12, 88]], 1.6); p.hair(O, [[-28, 97], [-19, 101], [-11, 97]], 2);
  p.part('c', 'all2', 0, 0, { only: 1 }); p.f(W, [[-27, 86, 1], [-20, 92], [-12, 88, 1], [-17, 81]]); p.ell(N, -15.6, 84, 2.6, 2.8); p.hair(N, [[-28, 87], [-20, 94], [-11, 89]], 1.6); p.hair(O, [[-29, 101], [-19, 106], [-10, 101]], 2);
  p.part('cap', 'all2', 0, 126, { idle: [.05, .9, 1], wob: .16 }); p.tile = 26; p.f(F.spots, [[-34, 112, 1], [-22, 130], [2, 140], [32, 134, 1], [26, 146], [2, 152], [-24, 144], [-46, 124], [-54, 100, 1], [-48, 98, 1], [-42, 108]]); p.f(W, [[-34, 112, 1], [-22, 130], [2, 140], [32, 134, 1], [33, 129, 1], [4, 134], [-18, 124], [-30, 108, 1]]); p.ell(W, -51, 97, 4.4);
  for (const [x, y, r, i] of [[38, 92, 5, 0], [48, 60, 3.4, 1], [30, 48, 2.6, 2]]) { p.part('s' + i, 'all', x, y, { idle: [.3, .7, i * 2] }); p.f(i ? C : R, Array.from({ length: 8 }, (_, k) => { const a = k / 8 * TAU, q = k % 2 ? r * .32 : r; return [x + Math.sin(a) * q, y + Math.cos(a) * q, 1]; })); }
  p.off(); p.p = 0; p.fit(4, 2, .84); return p;
};
PEOPLE.clockwork = p => {
  p.b(Y, [[-10, 44, 7], [-10, 6, 7]], { flat: 1 }); for (const y of [14, 22, 30, 38]) p.box(O, -14.6, y, 9.2, 2.4); p.f(R, [[-17, 7, 1], [-17, 0, 1], [3, 0, 1], [0, 6], [-6, 8, 1]]);
  p.b(Y, [[8, 46, 7], [9, 32, 7]], { flat: 1 }); p.box(O, 4.6, 40, 9.2, 2.4); p.sock(9, SOLE * 50, 0, 50);
  p.part('key', 'all', -26, 66, { idle: [.0, 1, 0], r: [0, 3.14], lag: 1.8 }); p.b(O, [[-26, 66, 3], [-42, 66, 3]]); p.ell(O, -48, 72, 7, 6).ell(N, -48, 72, 3.6, 3).ell(O, -48, 60, 7, 6).ell(N, -48, 60, 3.6, 3);
  p.on('all'); p.tile = 24; p.f(F.blocksR, [[-26, 40, 1], [-26, 92, 1], [24, 92, 1], [24, 40, 1]]); p.b(Y, [[-27, 41, 3], [25, 41, 3]]).b(Y, [[-27, 91, 3], [25, 91, 3]]); p.ell(Y, -1, 67, 16).ell(C, -1, 67, 13); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; p.ell(N, -1 + Math.sin(a) * 10.6, 67 + Math.cos(a) * 10.6, i % 3 ? .7 : 1.3); }
  p.part('hh', 'all', -1, 67, { idle: [.1, .5, 0], r: [0, 2.1] }); p.b(N, [[-1, 67, 2], [-1, 74, 1]]); p.part('mh', 'all', -1, 67, { idle: [.6, .5, 0], r: [0, 4.4] }); p.b(N, [[-1, 67, 1.6], [7, 71, .8]]); p.on('all'); p.ell(R, -1, 67, 1.8);
  p.part('la', 'all', -26, 84, { r: [0, .2], idle: [.05, 2.2, 0], lag: .3 }); p.b(Y, [[-28, 84, 6], [-36, 70, 6], [-34, 54, 6]]); p.ell(O, -28, 84, 5); p.f(O, [[-39, 54], [-40, 46], [-35, 48, 1], [-31, 45], [-29, 54]]);
  p.part('ra', 'all', 24, 84, { r: [0, .5], idle: [.05, 2.2, 2], lag: .3 }); p.b(Y, [[26, 84, 6], [38, 74, 6], [44, 88, 6]]); p.ell(O, 26, 84, 5); p.f(O, [[39, 88], [38, 96], [43, 94, 1], [48, 97], [49, 88]]);
  const hd = (x, y, r, w) => { p.at(x, y, r); p.tile = 9; p.f(Y, [[-13, 0, 1], [-14, 22, 1], [14, 22, 1], [13, 0, 1]]); p.box(O, -15, 21, 30, 4); p.f(R, [[-7, 25, 1], [0, 36, 1], [7, 25, 1]]); p.ell(C, -6, 13, 4.6).ell(C, 6, 13, 4.6).ell(N, -6 + (w ? 0 : 1), 13 + (w ? -2.2 : 0), 2).ell(N, 6 + (w ? 0 : 1), 13 + (w ? -2.2 : 0), 2); p.box(N, -7, 3, 14, 4); for (let i = 0; i < 4; i++) p.box(C, -6.4 + i * 3.4, 3.6, 2.4, 2.8); p.ell(R, -14, 12, 2.4).ell(R, 14, 12, 2.4); p.off(); };
  p.part('up', 'all', -1, 92, { only: 0, idle: [.04, 2.2, 0] }); p.b(O, [[-1, 91, 8], [-1, 97, 8]], { flat: 1 }); hd(-1, 96, 0);
  // the neck's a spring
  p.part('dn', 'all', -1, 92, { only: 1, wob: .20 }); const S0 = [], cen = u => { const a = u * 3.0; return [-1 + 23 * (1 - Math.cos(a)), 92 + 30 * Math.sin(a) - 14 * u * u]; }; for (let i = 0; i <= 110; i++) { const u = i / 110, q = cen(u), e = cen(u + .01), l = hyp(e[0] - q[0], e[1] - q[1]) || 1, w = Math.sin(u * TAU * 9) * 6, k = Math.cos(u * TAU * 9) * 1.6; S0.push([q[0] - (e[1] - q[1]) / l * w + (e[0] - q[0]) / l * k, q[1] + (e[0] - q[0]) / l * w + (e[1] - q[1]) / l * k, 2.1]); } p.step = 9; p.b(O, S0); p.step = 2.2; hd(45, 62, Math.PI + .45, 1);
  p.off(); p.p = 0; p.fit(-2, 0, .9); return globe(p, F.cogs);
};
PEOPLE.visitor = p => {
  p.b(G, [[-14, 40, 8], [-22, 20, 6.4], [-20, 3, 6]], { flat: 1 }); p.f(T, [[-25, 4, 1], [-28, 0, 1], [-8, 0, 1], [-12, 3], [-17, 6, 1]]); p.b(G, [[14, 40, 8], [24, 20, 6.4], [26, 3, 6]], { flat: 1 }); p.f(T, [[22, 5, 1], [21, 0, 1], [40, 0, 1], [37, 4], [29, 6, 1]]);
  p.b(G, [[0, 42, 9], [1, 32, 8]], { flat: 1 }); p.sock(1, SOLE * 50, 0, 50);
  p.part('body', 'all', 0, 40, { idle: [.02, 1.5, 0], wob: .05 }); p.tile = 26; p.f(F.rounds, [[-24, 40], [-28, 56], [-20, 74], [0, 80], [20, 74], [28, 56], [24, 40], [0, 34]]);
  p.b(G, [[-22, 64, 7], [-40, 58, 6], [-44, 76, 5]]); for (const a of [-.5, .1, .7]) p.b(G, [[-44, 76, 3.4], [-44 - Math.sin(a) * 9, 76 + Math.cos(a) * 9, 2.4]]); p.b(G, [[22, 64, 7], [40, 56, 6], [46, 72, 5]]); for (const a of [-.6, 0, .6]) p.b(G, [[46, 72, 3.4], [46 + Math.sin(a) * 9, 72 + Math.cos(a) * 9, 2.4]]);
  p.f(G, [[-15, 74], [-17, 86], [0, 94], [17, 86], [15, 74], [0, 70]]); p.b(N, [[-6, 80, 1.6], [0, 77, 1.8], [6, 80, 1.6]]);
  const eye = (x, y, u, v) => { p.ell(W, x, y, 8.6); p.ell(R, x + u, y + v, 5).ell(N, x + u * 1.2, y + v * 1.2, 2.8).ell(W, x + u - 1.6, y + v + 1.8, 1); };
  p.part('up', 'body', 0, 90, { only: 0, idle: [.05, 1.7, 1] }); p.b(G, [[-9, 88, 5], [-18, 104, 4], [-26, 116, 4]]); p.b(G, [[0, 90, 5], [0, 108, 4], [2, 126, 4]]); p.b(G, [[9, 88, 5], [20, 102, 4], [30, 112, 4]]); eye(-26, 118, 2, 2); eye(2, 130, 0, 3); eye(30, 114, 3, 1);
  p.part('dn', 'body', 0, 90, { only: 1, wob: .10 }); p.b(G, [[-9, 88, 5], [-26, 104, 4], [-42, 96, 4], [-40, 52, 4], [-28, 36, 4]]); p.b(G, [[4, 90, 5], [10, 112, 4], [36, 104, 4], [34, 70, 4], [32, 50, 4]]); p.b(G, [[-2, 90, 5], [-8, 116, 4], [-52, 116, 4], [-58, 60, 4], [-46, 20, 4]]); eye(-27, 34, 3, -2.6); eye(30, 46, -3, -2.4); eye(-43, 17, 3.6, -.6);
  p.off(); p.p = 0; p.fit(4, 0, .88); return globe(p, F.curlsR);
};
PEOPLE.waiter = p => {
  p.b(N, [[0, 0, .1], [0, 1, .1]]); p.tile = 16; p.b(F.stripesN, [[-9, 48, 12], [-10, 26, 10.4], [-10, 5, 9.4]], { flat: 1 }); shoe(p, K, -10, 5.4, 0, .95);
  p.b(F.stripesN, [[5, 50, 12], [8, 40, 11], [8.6, 33, 11]], { flat: 1 }); p.sock(9, SOLE * 48, 0, 48);
  p.f(W, [[-15, 54, 1], [-17, 38], [-16, 16, 1], [0, 14, 1], [8, 22], [10, 40], [10, 56, 1]]); p.hair(L, [[-8, 52], [-9, 34], [-8, 20]], 1.2);
  p.f(R, [[-16, 86, 1], [-20, 72], [-17, 52, 1], [11, 52, 1], [11, 70], [8, 86, 1]]); p.f(W, [[-2, 88, 1], [2, 66, 1], [9, 76, 1], [8, 88, 1]]); for (const y of [56, 61, 66]) p.ell(Y, 5.6, y, 1.1); p.f(N, [[4, 86, 1], [-1, 89, 1], [-1, 83, 1]]).f(N, [[4, 86, 1], [9, 89, 1], [9, 83, 1]]);
  p.b(W, [[-14, 80, 10], [-28, 66, 9], [-18, 56, 7]]); hand(p, S, -16.6, 55, -.5, 'fist'); p.f(C, [[-20, 58, 1], [-30, 56, 1], [-31, 34, 1], [-20, 32, 1], [-17, 52, 1]]); p.hair(R, [[-30.6, 38], [-24, 37], [-19.4, 37]], 1);
  p.b(W, [[4, 82, 10], [20, 86, 9], [31, 100, 7]]); hand(p, S, 32, 101, 1.1, 'open', 1);
  p.part('tray', 'all', 35, 110, { r: [0, -.42], idle: [.03, 1.3, 0], calm: 0, lag: .12, wob: .06 }); p.b(Y, [[14, 111, 2.6], [56, 111, 2.6]]);
  const it = [[20, 0], [29, 1], [38, 2], [49, 3]]; for (const [x, i] of it) { p.part('g' + i, 'tray', x, 112, { d: [[0, 0], [[5, 9, 11, 9][i], 0]], lag: .35, wob: .1 }); if (i === 0) { p.f(L, [[x - 3, 112, 1], [x - 4, 124, 1], [x + 4, 124, 1], [x + 3, 112, 1]]); p.f(R, [[x - 3, 112, 1], [x - 3.6, 119, 1], [x + 3.6, 119, 1], [x + 3, 112, 1]]); } else if (i === 1) { p.f(T, [[x - 3.4, 112, 1], [x - 3.4, 126], [x - 1.4, 131], [x - 1.4, 137, 1], [x + 1.4, 137, 1], [x + 1.4, 131], [x + 3.4, 126], [x + 3.4, 112, 1]]); p.box(C, x - 3.4, 116, 6.8, 6); } else if (i === 2) { p.f(P, [[x - 5, 112, 1], [x - 4, 114], [x - 1, 116], [x - 1, 119], [x - 6, 124, 1], [x + 6, 124, 1], [x + 1, 119], [x + 1, 116], [x + 4, 114], [x + 5, 112, 1]]); p.ell(R, x, 126, 2.2); } else { p.f(W, [[x - 5, 112, 1], [x - 6, 120, 1], [x + 6, 120, 1], [x + 5, 112, 1]]); p.b(L, [[x - 1, 123, 1], [x + 1, 127, 1], [x - 1, 131, .4]]); } }
  side(p, 'head', 'all', -4, 88, { skin: S, cheek: O, down: -.85, s: 1.05, nose: 1.3, dress: p => { p.f(B, [[8, 17, 1], [5, 21.4], [-4, 21.4], [-9, 16], [-8, 9], [-4, 8, 1], [-2, 14], [2, 17.6]]); p.f(B, [[5, 8.8, 1], [8, 9], [11.6, 10.4, 1], [9, 7], [6, 7]]); } });
  p.off(); p.p = 0; p.fit(-6, 0, .92); return globe(p, F.check);
};
PEOPLE.stargazer = p => {
  p.b(O, [[-4, 58, 3], [-24, 0, 3]], { flat: 1 }); p.b(O, [[-4, 58, 3], [18, 0, 3]], { flat: 1 }); p.b(B, [[-4, 58, 3], [-4, 2, 3]], { flat: 1 }); p.ell(Y, -4, 60, 4);
  p.tile = 28; p.b(F.night, [[-34, 42, 9], [-34, 24, 8]], { flat: 1 }); p.b(T, [[-36, 46, 11], [-38, 24, 10], [-38, 5, 9]], { flat: 1 }); shoe(p, R, -38, 5.4, 0, .9, -1); p.b(T, [[-28, 46, 11], [-20, 40, 11], [-18, 34, 11]], { flat: 1 }); p.sock(-18, SOLE * 48, 0, 48);
  p.part('tube', 'all', -4, 62, { r: [0, -1.62], wob: .05 }); p.at(-4, 62, .72); p.box(Y, -30, -4, 18, 8); p.box(O, -34, -3, 5, 6); p.box(Y, -13, -5.6, 34, 11.2); p.box(O, 20, -7.4, 30, 14.8); for (const x of [-13, 20, 46]) p.box(R, x - 1.5, -8, 3.6, 16); p.off();
  // his robe
  p.on('all'); p.tile = 30; p.f(F.night, [[-42, 84, 1], [-50, 66], [-50, 40, 1], [-22, 36, 1], [-22, 52], [-20, 68], [-22, 82, 1], [-32, 88]]); p.b(Y, [[-51, 41, 3], [-21, 37, 3]]); p.b(Y, [[-30, 86, 1.6], [-26, 62, 1.6], [-25, 38, 1.6]]);
  p.b(I, [[-38, 78, 11], [-34, 64, 10], [-22, 60, 9]]); p.tile = 14; p.b(F.night, [[-38, 78, 10], [-34, 64, 9], [-22, 60, 8]]); hand(p, S, -20, 60, .3, 'hold');
  side(p, 'head', 'all', -31, 85, { skin: S, cheek: O, r0: .42, down: -.9, s: 1.06, nose: 1.8, brow: W, dress: p => { p.f(W, [[-1.6, 9, 1], [2.4, 8.4], [5.6, 7.4], [9.6, 7.2, 1], [10, 0], [6, -12, 1], [2, -6], [-2, 0]]); p.tile = 14; p.f(F.night, [[-10, 13, 1], [9.4, 17.6, 1], [-8, 46, 1]]); p.b(Y, [[-10.6, 13, 3], [0, 14.4, 3], [9.6, 17.4, 3]]); p.f(Y, [[-6, 26, 1], [-3, 28, 1], [-2, 25, 1], [-1, 28.4, 1], [1, 29, 1], [-1, 31, 1], [-2, 34, 1], [-3.4, 31, 1], [-6.6, 31, 1], [-4.6, 28.8, 1]]); } });
  p.off(); p.p = 0; p.fit(14, 0, .92); return globe(p, F.curls, 60);
};
PEOPLE.octopus = p => {
  p.part('b', 'all', 0, 40, { idle: [.02, 1.1, 0], wob: .05 });
  const arm = (P, c = R) => { p.b(c, P); const Q = through(P.map(q => [q[0], q[1], q[2]]), false, 3, 5); for (let i = 3; i < Q.length - 1; i++) if (Q[i][2] > 3.2) p.ell(P_, Q[i][0], Q[i][1] - Q[i][2] * .28, Q[i][2] * .17); }, P_ = P;
  arm([[-16, 46, 13], [-38, 44, 10], [-54, 58, 7], [-48, 72, 4], [-42, 66, 2]], D); arm([[16, 46, 13], [40, 48, 10], [56, 64, 7], [48, 78, 4], [43, 70, 2]], D);
  arm([[-12, 42, 13], [-30, 26, 11], [-50, 22, 8], [-60, 34, 5], [-54, 40, 2]]); arm([[-4, 40, 13], [-14, 18, 11], [-32, 5, 8], [-46, 4, 5], [-52, 10, 2]]);
  p.b(R, [[4, 42, 12], [10, 34, 10]], { flat: 1 }); p.sock(10, SOLE * 50, 0, 50); arm([[14, 42, 13], [34, 28, 11], [50, 12, 8], [62, 14, 5], [60, 22, 2]]);
  p.tile = 28; p.f(R, [[-24, 44], [-22, 60], [-34, 82], [-28, 110], [0, 122], [28, 110], [34, 82], [22, 60], [24, 44], [0, 36]]); for (const [x, y, r] of [[-14, 106, 4], [2, 112, 3], [14, 104, 4.4], [-22, 94, 2.6], [22, 92, 2.4], [-2, 102, 2.2]]) p.ell(P, x, y, r);
  const e = (x, u, v) => { p.ell(W, x, 74, 9.4, 10); p.ell(Y, x + u, 74 + v, 5.6).b(N, [[x + u - 4, 74 + v, 2.4], [x + u + 4, 74 + v, 2.4]]); };
  p.part('o', 'b', 0, 0, { only: 0 }); e(-12, -1, 3); e(12, 1, 3); p.b(N, [[-5, 57, 1.4], [0, 55, 1.6], [5, 57, 1.4]]);
  p.part('c', 'b', 0, 0, { only: 1 }); e(-12, 3.4, -4.4); e(12, -1.6, -4.6); p.ell(N, 0, 55, 2.6, 3.4); p.hair(D, [[-22, 88], [-13, 92], [-4, 87]], 2).hair(D, [[22, 88], [13, 92], [4, 87]], 2);
  p.off(); p.p = 0; p.fit(0, 0, .94); return globe(p, F.sea, 70);
};
PEOPLE.singer = p => {
  p.tile = 30; p.f(F.scalesR, [[-60, 0, 1], [-60, 118, 1], [-46, 118, 1], [-38, 70], [-48, 0, 1]]); p.f(F.scalesR, [[60, 0, 1], [60, 118, 1], [46, 118, 1], [40, 70], [50, 0, 1]]); p.b(Y, [[-60, 50, 3], [-42, 46, 3]]).b(Y, [[60, 50, 3], [43, 46, 3]]);
  p.sock(18, SOLE * 48, 0, 48);
  p.part('b', 'all', -4, 30, { r: [0, -.10], wob: .05, idle: [.02, 2.4, 0] });
  p.tile = 26; p.f(F.curlsG, [[-20, 62], [-30, 40], [-36, 0, 1], [14, 0, 1], [12, 14], [17, 28], [26, 36, 1], [22, 48], [18, 62]]); p.b(Y, [[-35, 2, 3], [13, 2, 3]]);
  p.f(F.curlsG, [[-20, 90, 1], [-26, 76], [-20, 58], [16, 58], [28, 70], [26, 82], [14, 92, 1]]); p.f(C, [[-20, 90, 1], [-16, 96], [8, 97], [14, 92, 1], [22, 88], [8, 82], [-8, 86]]); for (const [x, y] of [[-10, 91], [-4, 89], [2, 88.6], [8, 89.6]]) p.ell(Y, x, y, 1.6); p.ell(R, 2, 85, 2.4);
  p.b(C, [[-18, 90, 9], [-34, 80, 8], [-24, 66, 6]]); hand(p, C, -22, 66, .3, 'open'); p.b(C, [[12, 92, 9], [32, 96, 8], [46, 108, 6]]); hand(p, C, 47, 109, .8, 'open');
  side(p, 'head', 'b', -4, 96, { r0: .22, down: -.88, s: 1.12, nose: .8, hair: O, lip: -1, ear: 0, back: p => p.f(O, [[4, 22, 1], [-4, 26], [-11, 21], [-10, 14], [-13, 8], [-7, 3], [-2, 8], [1, 14, 1]]), dress: p => { p.f(O, [[8, 16.8, 1], [6, 22], [-2, 24], [-9, 20], [-4, 14, 1], [1, 17.6]]); p.f(Y, [[-7, 20, 1], [-7, 28, 1], [-3, 25, 1], [0, 30, 1], [3, 25.4, 1], [7, 27, 1], [7, 20, 1], [0, 23]]); p.ell(Y, -1.4, 6.4, 1.6); } });
  p.part('m0', 'head', 0, 0, { only: 0 }); p.at(-4, 96, 0, 1.12); p.f(R, [[9.4, 8.2, 1], [5, 8.4], [4.6, 3], [7.6, .6, 1], [9.4, 1.6]]); p.f(K, [[8.6, 7.2, 1], [6, 7], [5.8, 3.4], [8.4, 2.4, 1]]); p.part('m1', 'head', 0, 0, { only: 1 }); p.at(-4, 96, 0, 1.12); p.ell(R, 8, 5.4, 2, 1.8); p.ell(K, 8.2, 5.4, 1, .9);
  for (const [i, x, y] of [[0, 34, 122], [1, 48, 132], [2, 22, 134]]) { p.part('n' + i, 'all', x, y, { idle: [.12, 1.7, i, 2, 3], d: [[0, 0], [[6, 0, -6][i], [-40, -60, -10][i]]], lag: 1 + i * .3 }); p.ell(Y, x, y - 4, 3.6, 2.8, .4).b(Y, [[x + 3, y - 3, 1.3], [x + 3, y + 10, 1.3]], { flat: 1 }); if (i) p.b(Y, [[x + 3, y + 10, 2.6], [x + 8, y + 5, 1]]); }
  p.off(); p.p = 0; p.fit(0, 0, .92); return isle(p, F.stage, 58, 40);
};
PEOPLE.reader = p => {
  // a park bench, and mostly newspaper
  p.b(T, [[-46, 0, 4], [-42, 34, 4], [-50, 80, 4]]); for (const y of [46, 58, 70]) p.b(G, [[-52, y, 6], [-44, y - 1, 6]], { flat: 1 }); p.b(G, [[-46, 38, 6], [2, 38, 6]]); p.b(T, [[-8, 36, 4], [-8, 0, 4]]);
  p.f(I, [[-42, 86, 1], [-46, 66], [-44, 42, 1], [-14, 42, 1], [-12, 62], [-14, 84, 1]]); p.tile = 20; p.f(F.pin, [[-42, 86, 1], [-46, 66], [-44, 42, 1], [-14, 42, 1], [-12, 62], [-14, 84, 1]]);
  p.b(F.stripesN, [[-28, 47, 14], [-2, 46, 13], [2, 24, 11], [0, 6, 10]], { flat: 1 }); shoe(p, O, 0, 5.8, 0, 1);
  p.b(F.stripesN, [[-26, 52, 14], [8, 51, 13], [16, 48, 12]], { flat: 1 }); p.sock(11, 49, Q8, 48);
  side(p, 'head', 'all', -28, 86, { down: -.6, move: [[0, -4], [0, 4]], s: 1.06, nose: 1.8, brow: W, wide: 1, dress: p => { p.f(I, [[-10, 15.6, 1], [0, 17.6], [11, 16.6, 1], [10.6, 14.6, 1], [0, 15.4], [-9.6, 13.6, 1]]); p.f(I, [[-7.8, 16, 1], [-8, 24], [-2, 28], [6, 27], [8, 17, 1], [0, 17.6]]); p.f(Y, [[-7.8, 16, 1], [-7.9, 19.6, 1], [0, 21], [7.8, 20.4, 1], [8, 17, 1], [0, 17.6]]); p.f(W, [[5, 8.8, 1], [8, 8.8], [12, 6.6, 1], [7, 6.4], [2.6, 5.6]]); p.b(Y, [[3, 12, .9], [6.4, 9.6, .9], [9.4, 12, .9]]).b(Y, [[3, 12, .9], [-2, 12.6, .9]]); } });
  const page = (x, y, r) => { p.at(x, y, r); p.f(W, [[-15, 26, 1], [15, 24, 1], [16, -24, 1], [-14, -26, 1]]); p.f(C, [[1, 25, 1], [15, 24, 1], [16, -24, 1], [2, -25, 1]]); p.box(N, -12, 18, 10.6, 4.6); for (let i = 0; i < 9; i++) { p.b(I, [[-12, 14 - i * 4, 1.2], [-2, 14 - i * 4, 1.2]], { flat: 1 }); if (i < 3 || i > 6) p.b(I, [[4, 20 - i * 4.6, 1.2], [13, 19.6 - i * 4.6, 1.2]], { flat: 1 }); } p.box(R, 4, -8, 9, 13); p.ell(Y, 8.5, -1, 3); p.off(); };
  p.part('a0', 'all', 0, 0, { only: 0, idle: [.012, 1.6, 0] }); p.b(I, [[-34, 78, 10], [-20, 66, 9], [0, 72, 7]]); page(8, 88, -.06); hand(p, C, -2, 72, .6, 'hold');
  p.part('a1', 'all', 0, 0, { only: 1, wob: .04 }); p.b(I, [[-34, 78, 10], [-20, 64, 9], [-4, 66, 7]]); page(26, 74, -1.15); hand(p, C, -4, 66, .1, 'hold');
  p.off(); p.p = 0; p.fit(6, 0, .94); return isle(p, F.leaves, 56, 40);
};
PEOPLE.angler = p => {
  p.b(B, [[-46, 48, 5], [-46, -34, 5]], { flat: 1 }); p.b(B, [[-18, 48, 5], [-18, -34, 5]], { flat: 1 }); p.b(O, [[-60, 48, 6], [4, 48, 6]]); for (const x of [-50, -36, -22, -8]) p.b(B, [[x, 51, 1], [x, 45, 1]], { flat: 1 });
  p.tile = 12; p.f(F.bands, [[-58, 51, 1], [-60, 66, 1], [-46, 66, 1], [-48, 51, 1]]); p.b(G, [[-56, 66, 3], [-58, 73, 4]]).b(T, [[-50, 66, 3], [-47, 74, 4]]);
  p.b(I, [[-14, 56, 13], [10, 55, 12], [12, 36, 10], [11, 24, 9]], { flat: 1 }); p.f(R, [[5, 25, 1], [5, 16, 1], [26, 16, 1], [24, 21], [16, 25, 1]]);
  p.part('leg', 'all', 14, 56, { idle: [.09, 1.5, 0], calm: .2 }); p.b(I, [[-14, 58, 13], [16, 57, 12], [20, 50, 11.4]], { flat: 1 }); p.tile = 18; p.b(F.plaid, [[-14, 58, 12.6], [16, 57, 11.6], [20.6, 47, 11.4]], { flat: 1 }); p.sock(20.6, 49, 0, 48);
  p.on('all'); p.tile = 24; p.f(F.stripesY, [[-28, 88, 1], [-32, 70], [-28, 50, 1], [-4, 50, 1], [-2, 66], [-6, 86, 1]]);
  p.part('rod', 'all', 4, 66, { r: [0, -.30], idle: [.03, 1.1, 0], lag: .2 }); p.b(O, [[2, 62, 2.4], [30, 92, 1.8], [62, 104, .9]]); p.b(C, [[62, 104, .6], [62, -20, .6]], { flat: 1 }); p.ell(R, 62, 6, 3, 3.6).ell(W, 62, 3.6, 2.6, 1.8);
  p.on('all'); p.b(F.stripesY, [[-20, 82, 10], [-12, 66, 9], [3, 64, 8]]); hand(p, S, 5, 64, .5, 'fist');
  side(p, 'head', 'all', -17, 88, { skin: S, cheek: O, down: -.98, s: 1.06, nose: 1.4, dress: p => { p.f(B, [[-1.6, 9, 1], [3, 8.6], [5.6, 7.6], [9.6, 7.2, 1], [8.6, 1], [5, -2], [0, -1], [-3, 3]]); p.f(Y, [[-15, 13, 1], [-4, 16], [4, 16], [14, 15, 1], [6, 19], [4, 25], [-5, 25], [-8, 19]]); p.f(R, [[-8, 17.6, 1], [-8.4, 20, 1], [5.6, 20.6, 1], [6.4, 18, 1], [0, 18.6]]); p.b(W, [[-3, 20, 1], [-6, 28, .6]]).b(G, [[-3, 20, 1], [-1, 27, .6]]); } });
  p.off(); p.part('fish', 'all', 44, -14, { idle: [.12, 1.3, 0, 2, 2], d: [[0, 0], [-20, 16]], r: [0, .7], lag: .4 }); p.tile = 12; p.f(F.scales, [[32, -14], [40, -8], [50, -9], [58, -14], [50, -19], [40, -20]]); p.f(G, [[33, -14, 1], [24, -8, 1], [25, -20, 1]]); p.ell(W, 52, -12.6, 2.2).ell(N, 52.6, -12.6, 1.1);
  p.off(); p.p = 0; p.fit(0, 6, .92); p.tile = 24; p.f(F.sea, [[-66, -6, 1], [-50, -4], [-33, -7], [-16, -4], [0, -7], [16, -4], [33, -7], [50, -4], [66, -6, 1], [50, -34], [0, -48], [-50, -34]]); return p;
};
PEOPLE.balloon = p => {
  p.part('b', 'all', 0, 90, { idle: [.03, .9, 0, 1.5, 2], wob: .04 });
  p.tile = 46; p.f(F.balloon, [[0, 148], [-28, 142], [-44, 120], [-40, 96], [-22, 76], [-9, 66, 1], [9, 66, 1], [22, 76], [40, 96], [44, 120], [28, 142]]); p.b(N, [[-41, 100, 1.4], [0, 92, 1.4], [41, 100, 1.4]]); for (let i = 0; i < 8; i++) { const x = -36 + i * 10.3; p.ell(Y, x, 95.5 + ab(i - 3.5) * .9, 2); }
  for (const [a, b] of [[-9, -18], [9, 18], [-4, -8], [4, 8]]) p.b(C, [[a, 67, .8], [b, 40, .8]], { flat: 1 });
  p.b(I, [[4, 26, 11], [22, 34, 10], [26, 26, 9]], { flat: 1 }); p.part('leg', 'b', 24, 32, { idle: [.10, 1.6, 0], calm: .3 }); p.sock(26, 31, 0, 46); p.on('b'); p.tile = 14; p.b(F.plaidG, [[2, 26, 12], [20, 35, 11], [26.4, 27, 10.4]], { flat: 1 });
  p.f(R, [[-12, 58, 1], [-15, 44], [-13, 26, 1], [7, 26, 1], [8, 44], [6, 57, 1]]); p.f(H, [[-13, 58, 1], [-11, 51], [0, 50], [8, 53], [7, 59, 1], [-2, 61]]);
  side(p, 'head', 'b', -3, 58, { down: -.95, s: .84, nose: 1.0, hair: B, ear: 0, dress: p => { p.f(B, [[-8, 4, 1], [-10, 12], [-7, 20], [0, 23], [7, 20], [8.8, 16, 1], [2, 16], [1, 6], [2.6, 2, 1], [-2, 2]]); p.b(Y, [[-9, 14, 2], [0, 15.4, 2]]); p.ell(Y, 4.4, 17.4, 3).ell(L, 4.4, 17.4, 2); } });
  p.off().on('b'); p.b(R, [[-10, 54, 8], [2, 42, 7], [14, 40, 6]]); hand(p, C, 15, 40, .2, 'fist', .9);
  p.tile = 14; p.f(F.wicker, [[-22, 36, 1], [-19, 6, 1], [15, 6, 1], [18, 36, 1]]); p.b(O, [[-23, 37, 4], [17, 37, 4]]); for (const x of [-20, 13]) { p.f(H, [[x - 4, 24, 1], [x + 4, 24, 1], [x + 5, 12], [x, 9], [x - 5, 12]]); p.b(O, [[x, 34, 1], [x, 24, 1]]); }
  p.part('g', 'all', 0, 0, { idle: [0, .7, 0, 3, 0] }); p.f(C, [[-58, -10], [-48, -4], [-38, -8], [-26, -5], [-18, -12], [-40, -14]]); p.f(C, [[22, -20], [32, -13], [44, -17], [54, -14], [60, -21], [40, -23]]);
  p.off(); return p.fit(0, 4, .93);
};
PEOPLE.elephant = p => {
  p.tile = 26; p.f(F.harl, [[-54, 0, 1], [-46, 22, 1], [46, 22, 1], [54, 0, 1]]); p.b(Y, [[-48, 22, 4], [48, 22, 4]]); p.b(Y, [[-54, 1, 3], [54, 1, 3]]);
  const lg = (x, c) => { p.b(c, [[x, 62, 22], [x, 40, 18], [x, 26, 18]], { flat: 1 }); p.box(c, x - 9.6, 23, 19.2, 5); for (const u of [-6, 0, 6]) p.ell(C, x + u, 25.4, 2, 2.2); };
  lg(-20, K); lg(-32, I); p.b(I, [[-52, 78, 3], [-60, 66, 2], [-57, 54, 1.6]]); p.f(K, [[-58, 56], [-62, 46], [-54, 48]]);
  p.b(I, [[12, 62, 20], [18, 56, 18]], { flat: 1 }); p.sock(20, 60, Q8 / 1, 48);
  p.f(I, [[-52, 78], [-40, 96], [-14, 100], [10, 98], [22, 84], [20, 62], [0, 54], [-28, 54], [-48, 60]]);
  p.tile = 22; p.f(F.rounds, [[-34, 97, 1], [-36, 72, 1], [-6, 68, 1], [-2, 100, 1], [-18, 102]]); p.b(Y, [[-36, 72, 3], [-6, 68, 3]]); for (let i = 0; i < 5; i++) p.b(Y, [[-34 + i * 6.4, 71 - i * .8, 1.6], [-34 + i * 6.4, 64 - i * .8, 2.6]]);
  const hd = () => { p.f(I, [[8, 92], [14, 112], [32, 114], [42, 100], [40, 84], [28, 76], [14, 78]]); p.f(R, [[12, 108, 1], [22, 118], [36, 112, 1], [30, 107], [20, 106]]); p.ell(Y, 24, 117, 3); p.f(C, [[30, 82, 1], [44, 76], [52, 80, 1], [44, 72], [30, 76, 1]]); p.f(T, [[14, 104], [2, 108], [-10, 98], [-10, 82], [2, 72], [12, 80]]); p.f(P, [[10, 100], [2, 103], [-5, 96], [-5, 84], [2, 78], [9, 84]]); };
  p.part('u', 'all', 16, 92, { only: 0, idle: [.03, 1.2, 0] }); p.b(I, [[34, 94, 15], [50, 96, 11], [58, 110, 8], [52, 124, 6], [44, 122, 5]]); for (const [x, y] of [[48, 91], [54, 97], [57.6, 105]]) p.hair(K, [[x - 2, y + 5], [x + 2, y - 1]], 1); hd(); p.ell(W, 31, 97, 3).ell(N, 32, 97.4, 1.7);
  p.part('d', 'all', 16, 92, { only: 1, wob: .08, r: [0, -.18] }); p.b(I, [[34, 94, 15], [52, 88, 11], [58, 66, 8], [50, 52, 6], [44, 50, 5]]); for (const [x, y] of [[50, 86], [55, 78], [57, 69]]) p.hair(K, [[x - 4, y - 2], [x + 3, y]], 1); hd(); p.hair(K, [[27, 99], [31, 96], [35, 98]], 1.6).hair(K, [[29, 96.6], [28, 93.6]], 1).hair(K, [[33, 96.4], [33.6, 93.4]], 1);
  p.off(); p.p = 0; p.fit(-1, 0, .92); return globe(p, F.stripes, 60);
};
PEOPLE.ringer = p => {
  p.tile = 20; p.f(F.brick, [[-60, 0, 1], [-60, 150, 1], [-44, 150, 1], [-44, 96], [-44, 0, 1]]); p.f(F.brick, [[60, 0, 1], [60, 150, 1], [44, 150, 1], [44, 0, 1]]); p.b(O, [[-60, 140, 6], [60, 140, 6]]);
  p.part('bell', 'all', 6, 140, { r: [0, 0], idle: [.32, 2.6, 0], calm: .5 }); p.f(Y, [[-2, 138, 1], [-6, 126], [-9, 112], [-18, 102, 1], [30, 102, 1], [21, 112], [18, 126], [14, 138, 1]]); p.b(O, [[-18, 103, 3], [30, 103, 3]]); p.b(O, [[-9, 113, 1.6], [21, 113, 1.6]]); p.ell(O, 6, 98, 4.4); p.f(H, [[1, 134], [-1, 124], [-3, 114], [1, 114], [3, 126]]);
  // up he goes
  p.part('m', 'all', 0, 60, { idle: [.02, 2.6, 1, 0, 6], d: [[0, 0], [0, 5]], wob: .1, lag: .4 }); p.b(C, [[-14, 170, 1.8], [-14, 8, 1.8]]); p.ell(R, -14, 50, 2.6, 7);
  p.b(S, [[-6, 34, 8], [-12, 22, 7]]); p.f(B, [[-16, 24, 1], [-9, 22, 1], [-10, 16], [-16, 8], [-19, 11], [-17, 17]]);
  p.b(S, [[4, 36, 9], [7, 28, 8]], { flat: 1 }); p.sock(7, 31, 0, 46);
  p.tile = 26; p.f(O, [[-10, 88, 1], [-14, 66], [-20, 32, 1], [-12, 27], [-4, 31], [4, 26], [14, 30, 1], [14, 60], [10, 88, 1]]); for (const [a, b] of [[-9, 44], [1, 42], [9, 46]]) p.hair(B, [[a + 1, b + 26], [a, b], [a - 1, b - 12]], 1.4); p.b(C, [[-14, 60, 2.4], [14, 58, 2.4]]); p.b(C, [[4, 59, 2], [6, 44, 2], [5, 40, 2.8]]);
  p.b(O, [[4, 84, 11], [-2, 100, 11], [-13, 104, 9]]); p.b(O, [[-6, 82, 11], [-20, 76, 11], [-15, 88, 9]]); hand(p, S, -14, 103, 1.8, 'fist', 1.05); hand(p, S, -14, 87, 1.8, 'fist', 1.05);
  p.f(O, [[-10, 90, 1], [-6, 84], [6, 84], [12, 90, 1], [4, 95], [-6, 95]]);
  side(p, 'head', 'm', 2, 88, { skin: S, cheek: O, r0: .3, down: -.95, s: 1.04, nose: 1.2, wide: 1, brow: B, dress: p => { p.f(B, [[-8.4, 9, 1], [-9.4, 14], [-6, 17.6], [1, 18.2], [7.8, 16.8, 1], [7.4, 14.2, 1], [0, 15], [-3, 12, 1], [-4, 8, 1]]); } });
  p.off(); p.p = 0; p.fit(0, 0, .88); return isle(p, F.tiles, 56, 40);
};
PEOPLE.cellist = p => {
  p.b(Y, [[-34, 0, 2.6], [-32, 38, 2.6]]).b(Y, [[-8, 0, 2.6], [-10, 38, 2.6]]); p.b(Y, [[-32, 38, 2.4], [-40, 92, 2.4]]); p.b(R, [[-36, 40, 6], [-6, 40, 6]]);
  p.tile = 26; p.f(F.roundsN, [[-20, 52], [-34, 44], [-32, 14], [-38, 0, 1], [-6, 0, 1], [0, 20], [10, 40], [6, 52]]);
  p.f(F.roundsN, [[-28, 88, 1], [-32, 70], [-30, 46, 1], [-8, 46, 1], [-6, 66], [-8, 88, 1]]); p.f(C, [[-27, 88, 1], [-24, 80], [-14, 80], [-9, 88, 1], [-16, 92]]);
  // the cello
  p.part('cello', 'all', 16, 30, { wob: .04, idle: [.015, 2.2, 0] }); p.at(18, 44, .16); p.b(N, [[0, -30, 1.6], [0, -44, 1.2]]); p.f(O, [[-10, 26], [-15, 16], [-10, 6], [-13, -4], [-20, -16], [-12, -30], [0, -33], [12, -30], [20, -16], [13, -4], [10, 6], [15, 16], [10, 26], [0, 28]]); p.f(Y, [[-7, 23], [-11, 16], [-7, 6], [-9, -5], [-15, -16], [-9, -26], [0, -28.6], [9, -26], [15, -16], [9, -5], [7, 6], [11, 16], [7, 23], [0, 25]]); p.b(B, [[0, 0, 5], [0, 60, 3.6]], { flat: 1 }); p.b(B, [[0, -12, 5], [0, -26, 3]]); p.hair(B, [[-8, 0], [-6, -6], [-8, -12]], 1.4).hair(B, [[8, 0], [6, -6], [8, -12]], 1.4); p.b(B, [[-5, -10, 1.6], [5, -10, 1.6]]); p.b(B, [[0, 60, 4], [3, 68, 4], [-2, 70, 3]]); for (const [a, b] of [[-5, 62], [5, 62], [-5, 66], [6, 66]]) p.ell(B, a, b, 1.5); for (const a of [-1, .4]) p.b(C, [[a, -24, .4], [a, 58, .4]], { flat: 1 }); p.off();
  p.on('all'); p.sock(22, 38, Q8, 48); p.b(C, [[4, 46, 13], [20, 42, 11], [24, 37, 9]], { flat: 1 }); p.f(F.roundsN, [[-12, 54, 1], [4, 55], [22, 49, 1], [16, 34, 1], [2, 38], [-10, 38, 1]]);
  p.b(C, [[-16, 82, 9], [-2, 74, 8], [10, 82, 6]]); hand(p, C, 11, 83, .9, 'hold');
  p.part('bow', 'all', 0, 0, { idle: [0, 2.2, 0, 7, -1], calm: 0, d: [[0, 0], [10, -4]], lag: .2 }); p.b(C, [[-14, 82, 9], [-2, 66, 8], [10, 52, 6]]); p.b(B, [[2, 55, 1.4], [58, 41, 1]]); p.b(W, [[2, 52.4, .8], [58, 39.6, .8]]); hand(p, C, 9, 53, -.6, 'hold');
  side(p, 'head', 'all', -18, 90, { r0: .15, down: -.85, s: 1.06, nose: .7, hair: R, ear: 0, dress: p => { p.f(R, [[8, 16.8, 1], [5, 22], [-3, 23], [-10, 18], [-11, 8], [-8, 1], [-3, 0], [-1, 6], [-2, 12], [3, 16.6]]); p.hair(P, [[5, 20], [-4, 19], [-8, 10]], 1); p.ell(Y, -1, 5, 1.5); } });
  p.off(); p.p = 0; p.fit(0, 0, .97); return isle(p, F.lions, 56, 38);
};
PEOPLE.caterpillar = p => {
  const seg = (x, y, r, i) => { p.ell(i % 2 ? G : T, x, y, r); p.ell(i % 2 ? T : G, x, y, r * .62); p.ell(Y, x, y, r * .26); }, boot = (x, y, f = 1) => { p.b(O, [[x, y, 3], [x, y - 7, 2.6]], { flat: 1 }); p.at(x, y - 9, 0, .5, f); p.f(R, [[-3.2, 3, 1], [-3.8, -1], [-4.2, -5.4, 1], [12.6, -5.4, 1], [12.4, -3.0], [8.6, -1.2], [4.4, .2], [3.0, 3, 1]]); p.off(); };
  const g0 = [[-58, 16], [-46, 22], [-34, 17], [-22, 21]]; g0.forEach(([x, y], i) => { boot(x - 3, y - 6); boot(x + 4, y - 6); }); g0.forEach(([x, y], i) => seg(x, y, 10 + i * .6, i));
  p.b(O, [[2, 32, 5], [4, 36, 5]]); p.sock(4, SOLE * 52, 0, 52);
  const head = (x, y, r, dn) => { p.at(x, y, r); p.hair(N, [[0, 0], [0, 0], [0, 0]], .1); p.b(O, [[-4, 12, 1.6], [-8, 22, 1.4], [-4, 27, 1.2]]).b(O, [[4, 12, 1.6], [6, 23, 1.4], [12, 26, 1.2]]); p.ell(R, -4, 28, 2.6).ell(R, 13, 27, 2.6); p.ell(H, 0, 0, 14, 13.6); p.ell(P, -5, -4, 2.6).ell(P, 9.6, -4, 2.4); p.b(R, [[0, -6.4, 1.2], [4, -8, 1.8], [8, -6.2, 1.2]]); if (dn) { p.hair(N, [[-5, 1.6], [-1, -.6], [2.6, 1]], 1.5).hair(N, [[-3, .2], [-3.8, -2]], .9).hair(N, [[-.6, -.2], [-.6, -2.4]], .9).hair(N, [[6, 1], [8.6, -.6], [11.6, 1.4]], 1.5).hair(N, [[8.2, -.2], [8.4, -2.4]], .9).hair(N, [[10.2, .4], [11, -1.6]], .9); } else { p.ell(W, -1, 2.6, 3.4, 3.8).ell(N, .4, 2.8, 1.7, 2.1).ell(W, 8.6, 2.8, 2.8, 3.6).ell(N, 9.4, 3, 1.5, 2); } p.off(); };
  const rear = L_ => L_.forEach(([x, y], i) => { seg(x, y, 12.4 - i * .3, i); });
  p.part('u', 'all', -8, 30, { only: 0, idle: [.04, 1.4, 0] }); rear([[-8, 26], [2, 37], [8, 52], [8, 68], [4, 84]]); for (const [x, y, d] of [[19, 54, 1], [19, 68, 1], [15, 84, 1]]) p.b(O, [[x, y, 2.6], [x + 8, y - 2, 2.4], [x + 12, y + 3, 2]]); head(6, 104, 0, 0);
  p.part('d', 'all', -8, 30, { only: 1, wob: .05 }); rear([[-8, 26], [-2, 40], [6, 54], [19, 64], [34, 62]]); for (const [x, y] of [[8, 70], [22, 77], [40, 73]]) p.b(O, [[x, y, 2.6], [x + 2, y + 8, 2.4], [x + 7, y + 10, 2]]); head(47, 45, -.55, 1);
  p.off(); p.p = 0; p.fit(2, 0, .92); return isle(p, F.leaves, 62, 38);
};
PEOPLE.penguin = p => {
  p.b(O, [[-16, 12, 6], [-17, 4, 6]], { flat: 1 }); p.f(O, [[-22, 5, 1], [-26, 0, 1], [-2, 0, 1], [-8, 4], [-14, 7, 1]]);
  p.part('b', 'all', -6, 8, { r: [0, -.20], wob: .10, idle: [.04, 1.6, 0] });
  p.part('wing', 'b', -28, 74, { r: [0, -.5], idle: [.12, 2.1, 0], calm: .2, lag: .3 }); p.f(K, [[-26, 78, 1], [-38, 62], [-46, 40], [-40, 38], [-30, 50], [-22, 64]]); p.f(I, [[-28, 74], [-37, 58], [-43, 42], [-36, 52], [-29, 64]]);
  p.on('b'); p.f(I, [[-8, 116], [-24, 104], [-30, 78], [-36, 46], [-28, 14], [-6, 6], [18, 14], [28, 40], [24, 74], [16, 98], [6, 114]]); p.f(W, [[2, 92], [-6, 84], [-14, 60], [-18, 34], [-10, 12], [10, 12], [25, 34], [22, 66], [14, 88]]);
  p.tile = 14; p.f(F.stripes, [[-26, 90, 1], [-24, 82, 1], [0, 78], [20, 84, 1], [19, 92, 1], [0, 87]]); p.f(F.stripes, [[8, 88, 1], [6, 62, 1], [15, 61, 1], [17, 88, 1]]);
  p.f(Y, [[-10, 98], [-14, 92, 1], [-2, 90, 1], [-4, 96]]);
  p.part('head', 'b', 0, 98, { r: [0, -.34], wob: .1 }); p.f(I, [[-14, 94], [-18, 108], [-8, 121], [8, 120], [16, 110], [14, 96], [2, 90]]); p.f(W, [[6, 98], [2, 106], [6, 114], [13, 112], [15, 104], [12, 98]]); p.f(O, [[13, 108, 1], [31, 103, 1], [13, 101, 1]]); p.hair(Y, [[2, 119], [12, 116], [18, 122]], 2.4);
  p.part('o', 'head', 0, 0, { only: 0 }); p.ell(N, 9.4, 107.6, 1.7, 2); p.part('c', 'head', 0, 0, { only: 1 }); p.hair(N, [[6.4, 107.4], [9, 105.4], [12, 106.8]], 1.4).hair(N, [[8.4, 105.8], [8.2, 103.6]], .8).hair(N, [[10.6, 106], [11.4, 104]], .8);
  // it can't see past its stomach, so the foot has to come to it
  p.part('leg', 'all', 14, 16, { r: [0, .22], d: [[0, 0], [6, 3]], wob: .08 }); p.b(O, [[14, 14, 7], [22, 34, 7]], { flat: 1 }); p.sock(20, SOLE * 50 + 2, .0, 50);
  p.off(); p.p = 0; p.fit(-2, 0, .96); return globe(p, F.ice, 70);
};
PEOPLE.horse = p => {
  const lg = (x, y, c, s) => { p.b(c, [[x, y, 11], [x + (s || 0), 28, 6.4], [x - 1, 6, 5.4]], { flat: 1 }); p.f(N, [[x - 4.4, 7, 1], [x - 5.4, 0, 1], [x + 5, 0, 1], [x + 3, 7, 1]]); p.f(K, [[x - 4.4, 7, 1], [x - 5.4, 0, 1], [x + 5, 0, 1], [x + 3, 7, 1]]); };
  p.part('tail', 'all', -46, 62, { idle: [.09, 1.7, 0] }); p.f(W, [[-42, 64], [-54, 62], [-62, 44], [-58, 22], [-52, 32], [-50, 48], [-40, 56]]); p.on('all');
  lg(-26, 48, B, -4); lg(2, 48, B, 2); lg(-36, 50, O, -4);
  p.b(O, [[10, 52, 12], [26, 52, 9.6]], { flat: 1 }); p.b(O, [[24, 54, 9.6], [27, 42, 7.6]]); p.sock(27, SOLE * 48 + 12, 0, 46, { bend: 1.3 });
  p.f(O, [[-44, 64], [-30, 72], [-8, 68], [8, 74], [18, 66], [20, 54], [8, 44], [-18, 44], [-38, 46], [-46, 54]]);
  // the general
  p.part('g', 'all', -10, 66, { idle: [.02, 1.7, 0], wob: .06, r: [0, -.08] }); p.tile = 18; p.f(F.lions, [[-32, 72, 1], [-30, 54, 1], [0, 54, 1], [4, 71, 1], [-14, 68]]); p.b(C, [[-12, 74, 12], [-2, 60, 10], [-6, 48, 8]], { flat: 1 }); p.b(K, [[-6, 50, 8], [-8, 32, 7]], { flat: 1 }); p.f(K, [[-12, 33, 1], [-12, 26, 1], [2, 26, 1], [0, 30], [-4, 33, 1]]);
  p.f(R, [[-22, 104, 1], [-24, 88], [-26, 70, 1], [-2, 70, 1], [-4, 88], [-6, 104, 1]]); for (const y of [80, 86, 92, 98]) { p.b(Y, [[-18, y, 1.4], [-7, y - 1, 1.4]], { flat: 1 }); p.ell(Y, -18, y, 1.3).ell(Y, -7, y - 1, 1.3); } p.b(W, [[-24, 74, 2.6], [-3, 74, 2.6]]); p.f(Y, [[-26, 104, 1], [-24, 107], [-15, 106], [-14, 102], [-25, 101, 1]]); for (let i = 0; i < 5; i++) p.b(Y, [[-25 + i * 2.4, 102, 1.2], [-25.6 + i * 2.4, 97, 1.2]]);
  p.b(R, [[-18, 100, 9], [-14, 84, 8], [2, 82, 7]]); p.b(W, [[2, 82, 7.4], [4, 82.4, 7.4]], { flat: 1 }); hand(p, W, 5, 82.4, .1, 'fist'); 
  side(p, 'head', 'g', -14, 105, { skin: C, down: -.75, s: 1.0, nose: 1.5, brow: W, dress: p => { p.f(W, [[4.6, 9, 1], [8, 9.2], [14, 10.6, 1], [10, 6.6], [4, 5.4], [-1, 7], [-3, 11, 1], [1, 9]]); p.f(N, [[-13, 14, 1], [-6, 17], [6, 18], [15, 16.4, 1], [8, 26], [-3, 27.6]]); p.f(I, [[-13, 14, 1], [-6, 17], [6, 18], [15, 16.4, 1], [8, 26], [-3, 27.6]]); p.b(Y, [[-13, 14.4, 1.6], [0, 17.8, 1.6], [15, 16.6, 1.6]]); p.ell(R, 2, 22, 2.4); p.f(W, [[0, 26, 1], [-4, 34], [-13, 34], [-18, 26], [-10, 28], [-4, 25, 1]]); } });
  p.off(); const hd = (x, y, r, dn, f = 1) => { p.at(x, y, r, 1, f); p.f(O, [[-6, 6, 1], [-7, 15, 1], [-1, 9, 1]]); p.f(O, [[-8, -2], [-6, 7], [2, 9], [9, 5], [20, -4], [26, -9], [25, -15], [18, -16], [10, -11], [0, -9]]); p.f(C, [[0, 8.6, 1], [9, 4.6], [20, -4.4], [25, -9, 1], [19, -7], [9, 1], [2, 5]]); p.f(B, [[19, -5, 1], [26, -9], [25, -15], [18, -16], [16, -12]]); p.ell(K, 23, -10, .9); p.f(W, [[-8, -4], [-13, 4], [-8, 12], [2, 13], [6, 6, 1], [-1, 8], [-5, 4]]); if (dn) p.hair(K, [[2.4, 1.6], [5, -.4], [8, .6]], 1.3).hair(K, [[4, .2], [3.6, -1.8]], .8).hair(K, [[6.4, -.2], [7, -2]], .8); else p.ell(W, 5, 1.6, 2.4, 2).ell(K, 5.8, 1.6, 1.4, 1.7); p.b(Y, [[15, 0, 1.4], [12, -11, 1.4]]).b(Y, [[14, -4, 1.2], [-6, -2, 1.2]]); p.off(); };
  p.part('u', 'all', 12, 64, { only: 0, idle: [.03, 1.7, 1] }); p.f(W, [[2, 74], [12, 94], [22, 112], [30, 108], [18, 84], [12, 70]]); p.b(O, [[8, 60, 24], [18, 80, 17], [28, 98, 12]]); hd(32, 104, 0, 0); p.b(Y, [[4, 82, 1], [24, 88, 1], [44, 97, 1]]);
  p.part('d', 'all', 12, 64, { only: 1, wob: .06 }); p.f(W, [[4, 74], [22, 90], [44, 84], [52, 68], [40, 70], [20, 72]]); p.b(O, [[8, 60, 24], [26, 74, 17], [44, 66, 12]]); hd(48, 58, -1.35, 1, 1); p.b(Y, [[4, 82, 1], [24, 62, 1], [38, 50, 1]]);
  p.off(); p.p = 0; p.fit(4, 0, .84); return isle(p, F.brick, 60, 38);
};
// ---- the wash-house
PROPS.copper = p => {
  // what comes off it
  p.part('st', 'all', 0, 40, { idle: [.012, .5, 0] });
  for (const [i, x, y, r] of [[0, -4, 52, 9], [1, 7, 54, 8], [2, -10, 62, 10], [3, 4, 64, 11], [4, -16, 74, 11], [5, -1, 76, 12], [6, -24, 86, 13], [7, -8, 90, 14], [8, 9, 86, 9], [9, -30, 98, 14], [10, 6, 101, 14], [11, -14, 104, 15]]) { p.part('p' + i, 'st', x, y, { idle: [0, .55 + H1(i) * .4, i * 1.7, 1.1, .8] }); p.ell(W, x, y, r, r * .94); }
  for (const [i, x, y, r, a] of [[3, 4, 64, 8, .4], [4, -16, 74, 8, 1.6], [5, 0, 76, 8.4, .2], [6, -24, 86, 9, 1.5], [7, -8, 90, 9.6, .7], [9, -30, 98, 10, 1.4], [1, 7, 54, 5.4, .1]]) { p.on('p' + i); const A = []; for (let k = 0; k <= 8; k++) { const u = a + k / 8 * 1.9; A.push([x + Math.cos(u) * r, y + Math.sin(u) * r * .94]); } p.hair(L, A, 1.1); }
  p.on('all'); p.tile = 12; p.f(F.brick, [[-18, -8, 1], [-18, 18, 1], [18, 18, 1], [18, -8, 1]]); p.f(K, [[-8, -8, 1], [-8, 6], [0, 12], [8, 6], [8, -8, 1]]);
  p.f(Y, [[-19, 42, 1], [-20, 30], [-15, 18], [-6, 13], [6, 13], [15, 18], [20, 30], [19, 42, 1]]); p.f(H, [[-16, 38, 1], [-16.6, 30], [-13, 21], [-9.6, 18, 1], [-12, 28], [-11.4, 38, 1]]); p.f(O, [[19, 42, 1], [20, 30], [15, 18], [6, 13], [2, 13, 1], [10, 18], [14.6, 30], [14, 42, 1]]);
  p.b(O, [[-20.4, 42.4, 3], [20.4, 42.4, 3]]); for (let i = 0; i < 9; i++) p.ell(H, -16 + i * 4, 42.4, .6); p.b(B, [[-20, 36, 1.6], [-24, 33, 1.6], [-21, 28, 1.6]]).b(B, [[20, 36, 1.6], [24, 33, 1.6], [21, 28, 1.6]]);
  p.part('lid', 'all', 14, 44, { idle: [.05, 5.2, 0] }); p.f(O, [[-17, 45, 1], [-14, 50], [0, 53.4], [14, 50], [17, 45, 1]]); p.b(B, [[-3, 53.4, 1.3], [-3, 56.4, 1.3], [3, 56.4, 1.3], [3, 53.4, 1.3]]); p.f(Y, [[-13, 46.6], [-10, 49.4], [-3, 51.4], [-3, 50.2], [-9, 48.2]]);
  p.off(); return p;
};
PROPS.flames = p => { for (const [i, x, h, c] of [[0, -4, 9, R], [1, 3, 11, R], [2, -.5, 7, Y], [3, 5, 6, Y]]) { p.part('f' + i, 'all', x, -6, { idle: [.16, 6 + i, i * 2] }); p.f(c, [[x - 3, -8, 1], [x - 3.4, -4], [x - 1, h * .3], [x, h, 1], [x + 1.6, h * .3], [x + 3.4, -4], [x + 3, -8, 1]]); } return p; };
// somebody's paid to count. He goes through five stages
PROPS.clerk = p => {
  p.tile = 16; p.f(F.wicker, [[-26, 0, 1], [-30, 27, 1], [10, 27, 1], [6, 0, 1]]); p.b(O, [[-31, 28, 4], [11, 28, 4]]);
  p.part('tail', 'all', -18, 40, { idle: [.02, 1.2, 0] }); p.f(N, [[-24, 40, 1], [-30, 18], [-22, 14, 1], [-10, 34, 1]]);
  p.on('all'); p.tile = 12; p.b(F.stripesN, [[-12, 33, 13], [8, 33, 12], [14, 20, 10], [13, 5, 9]], { flat: 1 }); shoe(p, K, 13, 5.2, 0, .95);
  p.part('knee', 'all', -10, 33, { r: [0, 0, .04, .10, .02], idle: [0, 1, 0] }); p.b(F.stripesN, [[-12, 35, 13], [16, 35, 12], [25, 24, 10], [24, 5, 9]], { flat: 1 }); shoe(p, K, 24, 5.2, 0, .95);
  // his abacus
  p.part('abs', 'all', 62, 6, { r: [0, 0, 0, .03, -.02], idle: [0, 1, 0] }); const x0 = 34, x1 = 98, y0 = 30, y1 = 66;
  p.b(B, [[x0 + 5, 0, 3.4], [x0 + 5, y0, 3.4]], { flat: 1 }).b(B, [[x1 - 5, 0, 3.4], [x1 - 5, y0, 3.4]], { flat: 1 }); p.b(B, [[x0 - 2, 1.6, 3.4], [x0 + 12, 1.6, 3.4]]).b(B, [[x1 - 12, 1.6, 3.4], [x1 + 2, 1.6, 3.4]]);
  p.f(C, [[x0, y0, 1], [x0, y1, 1], [x1, y1, 1], [x1, y0, 1]]); for (const y of [34.6, 43, 55]) p.b(N, [[x0, y, .9], [x1, y, .9]], { flat: 1 });
  for (let i = 0; i < 9; i++) p.ell(i % 3 ? T : G, x0 + 5 + i * 4.4, 34.6, 2, 3); for (let i = 0; i < 5; i++) p.ell(T, x1 - 4 - i * 4.4, 34.6, 2, 3); for (let i = 0; i < 6; i++) p.ell(i % 2 ? O : H, x0 + 5 + i * 4.4, 43, 2, 3); for (let i = 0; i < 8; i++) p.ell(O, x1 - 4 - i * 4.4, 43, 2, 3);
  for (let i = 0; i < 20; i++) { p.part('b' + i, 'abs', 0, 55); p.f(i < 15 ? Y : R, [[-.8, 50], [-1.15, 55], [-.8, 60], [.8, 60], [1.15, 55], [.8, 50]]); }
  p.on('abs'); p.b(B, [[x0 - 1, y0, 4], [x1 + 1, y0, 4]]).b(B, [[x0 - 1, y1, 4], [x1 + 1, y1, 4]]).b(B, [[x0, y0, 4], [x0, y1, 4]]).b(B, [[x1, y0, 4], [x1, y1, 4]]); p.f(B, [[x0 + 18, y1 + 1, 1], [x0 + 25, y1 + 7], [x0 + 32, y1 + 9], [x0 + 39, y1 + 7], [x0 + 46, y1 + 1, 1]]); for (const u of [27, 32, 37]) p.box(Y, x0 + u - 1.2, y1 + 3, 2.4, 2.4);
  // somebody tied a ribbon where it ought to stop
  p.part('rib', 'abs', 73.4, 70, { idle: [.10, 1.3, 0] }); p.on('abs'); p.b(R, [[73.4, 48, 1], [73.4, 68, 1]]); p.f(R, [[73.4, 68, 1], [66, 73], [65, 66], [73.4, 68, 1], [81, 73], [82, 66]]); p.on('rib'); p.b(R, [[73.4, 68, 1.6], [70, 60, 1.8], [71, 55, 1.2]]).b(R, [[73.4, 68, 1.6], [78, 61, 1.8], [77, 57, 1.2]]);
  // him
  p.part('b', 'all', -12, 34, { r: [-.05, -.10, .06, .02, -.02], idle: [.015, 1.6, 0], wob: .05 });
  p.f(W, [[-20, 72, 1], [-24, 54], [-22, 32, 1], [2, 32, 1], [4, 52], [0, 72, 1]]); p.tile = 9; p.f(F.harlN, [[-20, 72, 1], [-23, 54], [-21, 31, 1], [-1, 31, 1], [1, 52], [-2, 66, 1], [-8, 58, 1], [-12, 72, 1]]); p.f(R, [[-6, 71, 1], [-11, 74.6, 1], [-11, 67.6, 1]]).f(R, [[-6, 71, 1], [-1, 74.6, 1], [-1, 67.6, 1]]);
  p.b(N, [[-19, 36, 2], [-8, 34, 2], [2, 36, 2]]);
  // hair, what's left of it. It goes before he does
  side(p, 'head', 'b', -10, 72, { r0: -.42, s: 1.22, nose: 2.1, brow: -1, lip: -1, cheek: -1, ear: C, back: p => { p.hair(N, [[0, 0], [0, 0], [0, 0]], .1); } });
  for (const q of p.parts) { if (q.n === 'head') { q.r = [-.42, -.34, .06, .22, .10]; q.wob = .16; } if (q.n === 'head_o') q.only = [0, 1]; if (q.n === 'head_c') q.only = [9]; }
  const hd = () => p.at(-10, 72, 0, 1.22);
  p.part('cheek', 'head', 0, 0, { only: [0, 1, 2] }); hd(); p.ell(P, 3.9, 7.2, 2.3, 2.1); p.part('hot', 'head', 0, 0, { only: [3] }); hd(); p.f(P, [[-3.6, 1, 1], [-6.4, 6.5], [-7.2, 12], [-4.6, 17.6], [1, 19.6], [5.4, 18.2], [7.2, 15.4], [7.5, 13.2], [9.6, 11.2], [12.2, 9.4, 1], [9.0, 8.2], [8.2, 3], [3, 2]]); p.ell(R, 3.6, 7.6, 3.4, 3.2);
  p.part('wide', 'head', 0, 0, { only: [2, 3] }); hd(); p.ell(W, 5.6, 12.6, 3.1, 3.4).ell(N, 6.6, 12.2, 1.1, 1.3).hair(N, [[2.2, 14.6], [5.4, 16.8], [8.6, 14.8]], 1);
  p.part('eyesO', 'head', 0, 0, { only: [0, 1, 2, 3] }); hd(); for (const [r, w] of [[3.7, .7]]) { const P_ = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * TAU; P_.push([5.9 + Math.cos(a) * r, 12.2 + Math.sin(a) * r, w]); } p.b(Y, P_, { flat: 1 }); } p.b(Y, [[2.2, 12.4, .7], [-1.6, 11.6, .7]]);
  p.part('br', 'head', 0, 0, { d: [[0, 0], [0, 1.4], [0, 3.8], [0, 2.6], [0, 0]], only: [0, 1, 2, 3] }); hd(); p.hair(N, [[1.8, 16.4], [5, 17.6], [8.8, 15.8]], 2);
  p.part('m0', 'head', 0, 0, { only: [0, 1, 4] }); hd(); p.f(N, [[3.0, 6.6, 1], [6, 8.4], [10.4, 8.4, 1], [13.4, 6.4, 1], [10, 5.6], [6.4, 5.2]]);
  p.part('m1', 'head', 0, 0, { only: [2, 3] }); hd(); p.ell(D, 7.8, 3.8, 1.9, 2.4); p.f(N, [[2.6, 8.0, 1], [6, 8.8], [10.4, 8.4, 1], [14, 10.4, 1], [10.4, 6.6], [6.4, 6.0]]);
  p.part('t0', 'head', 0, 0, { only: [0, 1] }); hd(); p.f(N, [[-7.8, 13, 1], [-9.4, 9], [-7.4, 5], [-4, 5.4], [-4.4, 11], [-6, 15, 1]]).f(N, [[-7.6, 13, 1], [-12.2, 13.6, 1], [-7, 9, 1]]);
  p.part('t1', 'head', 0, 0, { only: [2, 3] }); hd(); p.f(N, [[-4, 5.4], [-4.4, 11], [-3, 17, 1], [-3.6, 26, 1], [-6.4, 18, 1], [-11, 24.6, 1], [-9.4, 16, 1], [-17, 18, 1], [-11, 12, 1], [-17, 8.6, 1], [-9.4, 8, 1], [-10, 2.6, 1], [-6, 4.6]]); p.hair(N, [[1, 19.6], [2, 26], [-.6, 30]], .9).hair(N, [[3.4, 19.4], [6, 25], [5, 29.6]], .9);
  // and in the end he'd rather not look
  p.part('bag', 'head', 0, 0, { only: [4] }); p.off(); p.tube([[-8, 73, 25], [-8, 86, 26], [-9, 98, 21], [-13, 108, 17], [-24, 110, 14], [-33, 102, 13], [-35, 92, 11], [-34.6, 86, 6], [-34.4, 84.4, .6]]);
  // his arms
  p.part('a0', 'b', -10, 66, { only: [0, 1], idle: [.02, 2.2, 0] }); p.b(W, [[-11, 66, 10], [2, 52, 9], [22, 55, 7]]); p.b(R, [[-3, 63, 1.6], [-9, 54, 1.6]], { flat: 1 }); hand(p, C, 23, 55, .05, 'point', 1.1);
  p.part('a2', 'b', -10, 66, { only: [2, 3], idle: [.05, 7, 0] }); p.b(W, [[-14, 66, 10], [-34, 72, 9], [-22, 88, 7]]); hand(p, C, -21, 89, .8, 'open', 1.15); p.b(W, [[-6, 66, 10], [18, 68, 9], [10, 90, 7]]); hand(p, C, 9.6, 91, 2.2, 'open', 1.15, -1);
  p.part('a4', 'b', -10, 62, { only: [4] }); p.b(W, [[-12, 66, 10], [4, 50, 9], [-14, 50, 7]]); p.b(W, [[-16, 64, 10], [-22, 48, 9], [0, 47, 7]]); hand(p, C, -14, 50, 2.9, 'flat'); hand(p, C, 1, 47, .1, 'flat');
  // and some paperwork
  for (let i = 0; i < 5; i++) { p.part('pp' + i, 'all', 10, 80, { only: [3], idle: [.8, 1.6 + i * .3, i * 2, 9 + i * 3, 13] }); const x = -26 + i * 22, y = 104 + (i * 37 % 20); p.at(x, y, i); p.f(W, [[-5, -6.4, 1], [-5, 6.4, 1], [5, 6.4, 1], [5, -6.4, 1]]); for (const v of [-3, 0, 3]) p.b(N, [[-3, v, .7], [3, v, .7]], { flat: 1 }); p.off(); }
  p.p = 0; return p;
};
PROPS.peg = p => { p.f(B, [[-1.2, -4.6, 1], [-1.3, 2.4], [0, 3.4], [1.3, 2.4], [1.2, -4.6, 1], [.4, -4.6, 1], [.3, -1.4], [-.3, -1.4], [-.4, -4.6, 1]]); p.f(O, [[-1.2, -4.6, 1], [-1.3, 2.4], [-.2, 3.2], [-.3, -1.4], [-.4, -4.6, 1]]); return p; };
PROPS.bow = p => { p.f(R, [[0, 0, 1], [-9, 6], [-11, -2], [0, 0, 1], [9, 6], [11, -2]]); p.f(D, [[-1, .4, 1], [-8, 3.6], [-8.6, .4], [-1, -.2, 1]]).f(D, [[1, .4, 1], [8, 3.6], [8.6, .4], [1, -.2, 1]]); p.b(R, [[0, 0, 2], [-4, -7, 2.6], [-3, -13, 2.2]]).b(R, [[0, 0, 2], [5, -6, 2.6], [6, -12, 2.2]]); p.ell(R, 0, 0, 2.4); return p; };
PROPS.stray = p => { p.sock(-5, 14, 0, 40); return p; };
PROPS.wheel = p => { p.ell(O, 0, 0, 7).ell(Y, 0, 0, 5.8).ell(B, 0, 0, 4.6); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; p.b(Y, [[0, 0, 1], [Math.cos(a) * 5, Math.sin(a) * 5, 1]], { flat: 1 }); } p.ell(R, 0, 0, 1.7); return p; };
// you, from behind. Not a great likeness
const MINI = p => {
  p.tile = 22; p.f(F.wash, [[-60, 0, 1], [-60, 116, 1], [60, 116, 1], [60, 0, 1]]); p.b(R, [[-61, 116, 3], [61, 116, 3]]).b(R, [[-60, 0, 2.4], [-60, 116, 2.4]]).b(R, [[60, 0, 2.4], [60, 116, 2.4]]);
  p.paste(q => { PROPS.copper(q); }, 40, 8, .62); p.b(N, [[-58, 107, .9], [0, 103, .9], [58, 107, .9]]); p.paste(PROPS.wheel, -54, 109, .8); p.paste(PROPS.wheel, 54, 109, .8);
  for (const [x, y, c] of [[-40, 105.4, 1], [-19, 104, 0], [19, 104, 1]]) { const k = c ? R : G; p.at(x, y, .03, 1.5); p.b(k, [[0, 0, 5.4], [0, -11, 4.6], [1.6, -15, 5.4], [8, -17, 4.6]], { flat: 1 }); p.ell(k, 8, -17, 2.4, 2.2); p.b(c ? N : C, [[0, 0, 5.4], [0, -3, 5.2]], { flat: 1 }); p.b(C, [[0, -7, 5], [0, -9, 4.8]], { flat: 1 }); p.off(); p.box(O, x - .8, y - 2, 1.7, 5.4); }
  // the pile
  { const T_ = x => 8 + 38 * Math.exp(-Math.pow((x - 3) / 30, 2)), Pp = [[-60, 0, 1]]; for (let x = -60; x <= 60; x += 5) Pp.push([x, T_(x) - 1.5]); Pp.push([60, 0, 1]); p.f(P, Pp); let i = 0; for (let y = 45; y > 1; y -= 3.7) for (let x = -57; x < 58; x += 6.4) { const u = x + H1(i * 3) * 5, w = y + H1(i * 3 + 1) * 3.4, r = Math.floor(H1(i * 3 + 2) * 8) * Q8, k = [L, W, C, L, H, C, W][i % 7]; i++; if (w > T_(u)) continue; for (const [c, m] of [[D, 5.6], [k, 4.6]]) { p.at(u, w, r); p.b(c, [[0, 5, m], [0, -1, m * .94], [1.6, -4, m], [6, -5, m * .8]], { flat: c === D }); } p.b(i % 2 ? P : G, [[-.4, 3.4, 1], [0, -1.4, 1.4], [1.6, -3.4, 1]]); p.off(); } }
  p.paste(PROPS.clerk, -45, -1, .36, 3);
  p.tile = 24; p.f(F.tiles, [[-62, 0, 1], [-62, -6, 1], [62, -6, 1], [62, 0, 1]]); return p; };
PEOPLE.you = p => {
  // more or less where you are now
  p.paste(MINI, 0, 0, 1.3);
  p.sock(8.2, SOLE * 44, 0, 44); p.b(S, [[-9, 30, 9], [-9.4, 14, 8], [-9.4, 5, 6]], { flat: 1 }); p.f(S, [[-13, 6, 1], [-13.6, 1], [-11, -.6], [-6, -.2], [-5.4, 3], [-6, 6, 1]]);
  // a nightshirt, and a bit of a crease
  p.tile = 17; p.f(F.stripesNi, [[-19, 86, 1], [-23, 66], [-25, 40], [-24, 20, 1], [24, 20, 1], [25, 40], [23, 66], [19, 86, 1], [8, 91], [-8, 91]]); p.hair(I, [[2, 70], [3, 48], [1, 22]], 1).hair(I, [[-9, 60], [-11, 40], [-10, 22]], .8);
  p.b(F.stripesNi, [[-18, 82, 12], [-28, 64, 11], [-27, 46, 10]]); hand(p, S, -27, 44, -1.5, 'open', 1.05, -1); p.part('arm', 'all', 18, 82, { r: [0, -.5], lag: .3 }); p.b(F.stripesNi, [[18, 82, 12], [32, 74, 11], [27, 92, 9]]); hand(p, S, 27, 94, 1.7, 'fist', 1.05);
  p.part('head', 'all', 0, 88, { d: [[0, 0], [0, -9]], wob: .1, idle: [.03, 1.1, 0] }); p.b(S, [[0, 84, 9], [0, 94, 8]], { flat: 1 }); p.f(B, [[-10, 98], [-12, 108], [-9, 118], [0, 122], [9, 118], [12, 108], [10, 98], [5, 93], [0, 92], [-5, 93]]); p.f(S, [[-11, 106], [-14.4, 107], [-13.4, 101], [-10.4, 101]]).f(S, [[11, 106], [14.4, 107], [13.4, 101], [10.4, 101]]); p.hair(O, [[0, 115], [-5, 110], [-6, 98]], 1).hair(O, [[1, 115], [6, 110], [6, 98]], 1).hair(O, [[0, 114], [1, 106], [0, 96]], 1); p.b(B, [[2, 120, 2.4], [8, 126, 1.8], [13, 124, .6]]);
  p.part('nape', 'head', 0, 0, { only: 1 }); p.b(S, [[0, 88, 9], [0, 97, 9]], { flat: 1 }); p.f(B, [[-5, 99, 1], [0, 95], [5, 99, 1]]);
  p.off(); p.p = 0; return isle(p, F.tiles, 80, 46, -5);
};
// what you see when it's you
PROPS.feet = p => {
  p.part('l', 'all', -15, -14, { idle: [.012, 1.1, 0] }); p.b(S, [[-16, -20, 17], [-15, 6, 14], [-14, 22, 13]], { flat: 1 }); p.f(S, [[-20.6, 16, 1], [-22, 26], [-23, 40], [-24, 52], [-20, 60], [-12, 62], [-6.6, 58], [-6.4, 46], [-8, 32], [-7.4, 16, 1]]);
  const T_ = [[-9, 64.4, 3.9, 5], [-14.6, 65.6, 2.7, 3.8], [-18.8, 63.6, 2.4, 3.4], [-22.2, 60.6, 2.1, 3], [-24.6, 57, 1.9, 2.6]]; T_.forEach(([x, y, a, b], i) => { p.part('t' + i, 'l', x, y - 4, { idle: [.05, 1.3, i * .5] }); p.ell(S, x, y, a, b, .10 + i * .1); p.ell(H, x - .2, y + b * .42, a * .56, b * .36, .10 + i * .1); }); p.on('l'); p.hair(O, [[-19, 24], [-14.4, 26.4], [-10, 24]], 1); p.hair(O, [[-17, 44], [-18, 36], [-17, 30]], .7).hair(O, [[-13, 45], [-13.4, 36], [-13, 30]], .7);
  p.part('r', 'all', 15, -14, { idle: [.012, 1.1, 1.4] }); p.tube([[17, -26, 18, 0], [16, 0, 15.6], [14.8, 16, 14.4], [14.8, 28, 16], [16.4, 42, 18.8], [17, 54, 19], [16, 62, 16.8], [14.6, 67, 12.4], [13.8, 69.4, 7], [13.6, 70.4, .6, 1]], -1.1, .25);
  p.part('hole', 'r', 11, 60, { only: 2 }); p.ell(K, 11.4, 62.6, 4.7, 5); p.part('big', 'r', 11, 58, { only: 2, wob: .2 }); p.ell(S, 11.2, 64.6, 3.9, 5.4, -.1); p.ell(H, 11.3, 67, 2.3, 1.9, -.1);
  // the end of a nightshirt
  p.part('hem', 'all', 0, -20, { idle: [.01, .8, 0] }); p.tile = 24; p.f(F.stripesNi, [[-125, -30, 1], [-120, 1], [-90, -2], [-60, 2.6], [-30, -2], [0, 3], [30, -2], [60, 2.6], [90, -2], [120, 1], [125, -30, 1]]);
  p.off(); p.p = 0; return p;
};
// ---- printing it
const UN = { tLe: { value: null }, tRi: { value: null }, uPL: { value: new THREE.Vector4() }, uPR: { value: new THREE.Vector4() }, uChk: { value: new THREE.Vector4(0, 0, 9, 1) }, uEye: { value: new THREE.Vector4(0, 0, 1, 0) }, uDp: { value: 1 } };
const press = lib => /* glsl */`layout(location=0) out vec4 o; in vec2 vUv; uniform sampler2D tLe,tRi,tPaper; uniform vec4 uPL,uPR,uChk,uEye; uniform vec2 uRes; uniform float uDp,uAsp;
${lib}
const vec3 CR=vec3(.973,.933,.847),NV=vec3(.106,.145,.278),RA=vec3(.769,.176,.345),MU=vec3(.890,.659,.184);
// a row of little squares round the outside. They all change places when somebody looks
vec4 squares(vec2 p,vec4 P,vec3 k){vec2 n=max(floor(P.zw/7.),1.),q=P.zw/n,a=(p-P.xy)/q;const float g=.62;vec2 lo=vec2(-1.-g),hi=n+1.+g;if(any(lessThan(a,lo))||any(greaterThan(a,hi))||all(greaterThan(a,vec2(-g)))&&all(lessThan(a,n+g)))return vec4(0.);
  vec2 c;float e;bool sx=a.x<-g||a.x>n.x+g;bool sy=a.y<-g||a.y>n.y+g;float id=0.,v=0.;if(sx&&sy)return vec4(k,0.);if(sx){id=floor(a.y)+(a.x<0.?0.:1.);v=a.y;}else{id=floor(a.x)+(a.y<0.?1.:0.);v=a.x;}
  float z=mod(id+uChk.x,2.);float w=fwidth(v)*.6;float f=fract(v);float m=smoothstep(0.,w,f)*smoothstep(0.,w,1.-f);return vec4(k,step(.5,z)*m);}
vec4 look_(sampler2D t,vec2 p,vec4 P,vec2 wob){vec2 q=p+wob;vec2 a=smoothstep(vec2(-.55),vec2(.55),q-P.xy)*smoothstep(vec2(-.55),vec2(.55),P.xy+P.zw-q);return vec4(texture(t,clamp((p-P.xy)/P.zw,0.,1.)).rgb,a.x*a.y);}
void main(){vec2 p=vUv*uRes/uDp;vec4 pp=texture(tPaper,vUv*vec2(uAsp/1.6,1.)*.98+.005);
  vec2 wob=(vec2(vn(p*.045),vn(p*.045+40.))-.5)*1.5+(vec2(vn(p*.35),vn(p*.35+9.))-.5)*.5;
  vec3 pap=CR*(.985+.035*(pp.r-.5)*2.)+.012;vec3 c=pap;float ink=0.;
  vec4 l=look_(tLe,p,uPL,wob),r=look_(tRi,p,uPR,wob);vec4 s=squares(p+wob*.5,uPL,RA),z=squares(p+wob*.5,uPR,NV);
  vec3 k=mix(mix(mix(l.rgb,r.rgb,step(l.a,r.a)),s.rgb,step(max(l.a,r.a),.0001)*step(.0001,s.a)),z.rgb,step(max(l.a,r.a),.0001)*step(.0001,z.a));ink=max(max(l.a,r.a),max(s.a,z.a));
  // ink never quite covers
  float big=fbm(p*.011+3.)-.5,fine=vn(p*1.9)*.6+vn(p*.8+7.)*.4,dark=1.-dot(k,vec3(.3,.55,.15));
  float thin=smoothstep(.74,.96,fine+big*.35)*(.05+.10*dark)+smoothstep(.55,1.,pp.r)*.03;
  k*=1.+big*.10*(.4+dark);k=mix(k,pap,clamp(thin,0.,.3));c=mix(pap,k,ink);
  // if there's no pointer to show where you're looking, this does
  if(uEye.w>.003){vec2 e=(p-uEye.xy)/(12.5*(.6+.4*uEye.w));float h=.52*uEye.z,yy=e.y,al=h*(1.-e.x*e.x);float w=fwidth(e.x)*1.2,d=abs(yy)-al;float ln=smoothstep(.17+w,.17,d)*smoothstep(1.16+w,1.16,abs(e.x)),wh=smoothstep(w,-w,d)*step(abs(e.x),1.);float ir=length(e);vec3 q=mix(vec3(.99,.975,.93),MU,smoothstep(.44+w,.44-w,ir));q=mix(q,NV,smoothstep(.22+w,.22-w,ir));c=mix(c,mix(NV,q,wh),ln*smoothstep(0.,.25,uEye.w));}
  o=vec4(c,1.);}`;
export const info = { lights: 1, draw: press, hand: { id: 'socks', u: UN } };
// the wool and the cotton
const WOOL = /* glsl */`
uniform highp sampler2DArray tKn,tCl; uniform vec3 uInk[16]; uniform float uT;
vec3 cotton(float s,vec2 uv){vec2 p=uv*${CT}.,w=max(fwidth(p),1e-4),f=floor(p+.5);return textureGrad(tCl,vec3((f+clamp((p-f)/w,-.5,.5))/${CT}.,s),dFdx(uv),dFdy(uv)).rgb;}
// us: across and along. k: which sock, what colour (under nought if nobody's looked), and somewhere to start
vec3 wool(vec2 us,vec3 k){vec2 S=vec2(${SW}.,${SL}.),P=vec2((us.x+1.)*.5,us.y)*S,gx=dFdx(P),gy=dFdy(P),w=max(abs(gx)+abs(gy),1e-4);
  float a=fract(P.x)*2.-1.,near=1.-smoothstep(.62,1.25,w.y),leg=1.-smoothstep(.22,.42,w.x),sm=smoothstep(2.4,1.2,w.y),fq=mix(.16,1.,sm),j=P.y+(abs(a)*.62-.31)*near;vec3 c;
  if(k.y<0.){float f=.5+.5*sin(us.y*13.*fq+us.x*2.2*fq+k.z-uT*1.25),g=.5+.5*sin(us.y*7.*fq-us.x*2.6*fq+k.z*1.7+uT*.7);f=mix(f,g,.35);float A=smoothstep(.40,.98,f),B=smoothstep(.60,.02,f);vec3 l=mix(uInk[4],uInk[1],.10+.66*A),m=mix(uInk[4],uInk[3],.12+.86*B);float t=clamp(a/(w.x*2.+.02),-.5,.5)+.5;c=mix(l,m,mix(.5+.46*(B-A),t,leg));
    float e=smoothstep(.085,.075,us.y)+smoothstep(.893,.903,us.y)+smoothstep(.0,.012,.105*(.5+.5*us.x)-abs(us.y-.605));e=clamp(e,0.,1.);c=mix(c,mix(uInk[4],uInk[3],.62),mix(.30,.92,sm)*e);}
  else{vec2 q=vec2(P.x,j),f=floor(q+.5);q=(f+clamp((q-f)/w,-.5,.5))/S;c=textureGrad(tKn,vec3(clamp(q,vec2(.5)/S,1.-vec2(.5)/S),k.x*2.+k.y),gx/S,gy/S).rgb;}
  float d=near*mix(leg,1.,.35)*(1.-.4*step(k.y,-.5));c*=1.-d*(.13*smoothstep(.26,.10,fract(j))+.12*smoothstep(.80,.98,abs(a)));return c;}`;
const FIG = np => ({ vertexShader: /* glsl */`in vec4 st; uniform vec4 uV,uO,uP[${np * 2}]; out vec2 vS; flat out float vC;
  void main(){int i=int(st.y+.5)*2;vec3 q=vec3(position.xy,1.);vec2 p=vec2(dot(uP[i].xyz,q),dot(uP[i+1].xyz,q));p=p*vec2(uO.z*sign(uO.w),uO.z*abs(uO.w))+uO.xy;vS=st.zw;vC=st.x;gl_Position=vec4((p-uV.xy)*uV.zw,0.,1.);}`,
  fragmentShader: /* glsl */`in vec2 vS; flat in float vC; uniform vec3 uK; uniform float uBare; layout(location=0) out vec4 o;${WOOL}
  void main(){vec3 c;if(vC>127.5){if(uBare>.5)discard;c=wool(vS,uK);}else if(vC>31.5)c=cotton(vC-32.,vS);else c=uInk[int(vC+.5)];o=vec4(c,1.);}` });
// a lot of socks at once. iA: x, y, which way round, how long. iB: which, what colour, when. iC: flip, seed, when it's swapped for a fresh one, when it was thrown
// from further off they're one colour at a time
const FARWOOL = WOOL.replace('sm=smoothstep(2.4,1.2,w.y)', 'sm=0.');
const HEAP = { vertexShader: /* glsl */`in vec4 st,iA,iB,iC,iD; uniform vec4 uV; uniform sampler2D tPo; out vec2 vS; flat out vec4 vK,vL;
  void main(){int j=int(st.y+.5);vec4 q=mix(texelFetch(tPo,ivec2(j,int(iD.x+.5)),0),texelFetch(tPo,ivec2(j,int(iD.y+.5)),0),iD.z);float n=sin(q.z),c=cos(q.z);vec2 p=q.xy+vec2(c,n)*position.y+vec2(n,-c)*position.x;
    p.x*=iC.x;p*=iA.w;float r=iA.z;p=mat2(cos(r),sin(r),-sin(r),cos(r))*p+iA.xy;if(st.x<.5)p+=vec2(-.45,-.85)*(.4+1.1*max(iC.z,0.))-vec2(.45,1.)*min(iC.w,2.2);vS=st.zw;vK=vec4(iB.xy,iC.y,st.x);vL=vec4(iB.w,iC.z,iC.w,0.);gl_Position=vec4((p-uV.xy)*uV.zw,0.,1.);}`,
  fragmentShader: /* glsl */`in vec2 vS; flat in vec4 vK,vL; layout(location=0) out vec4 o;${FARWOOL}
  // nobody's looked at it yet, and it isn't going to make a fuss
  vec3 soft(vec2 us,float k,float d){vec3 a=mix(uInk[4],uInk[6],.30),b=mix(uInk[4],uInk[10],.46);float w=fwidth(us.y)+1e-4,v=fwidth(us.x)+1e-4,n=.5+.5*sin(us.y*3.4+k*2.3-uT*.55);vec3 c=mix(a,b,smoothstep(.15,.85,n));
    float h=.115*(.5+.5*us.x)-abs(us.y-.60),e=max(max(.098-us.y,us.y-.885),h)/w;vec3 cap=mix(uInk[10],uInk[3],.10);c=mix(c,mix(cap,c,.12),clamp(e+.5,0.,1.));
    float rib=us.y<.098?smoothstep(.16,.30,abs(fract(us.x*2.5)-.5)):1.;c*=mix(1.,mix(.93,1.,rib),clamp(1.6-v*6.,0.,1.));return mix(mix(mix(uInk[6],uInk[4],.4),c,.62),c,smoothstep(0.,.6,d));}
  void main(){float d=vL.y,w=vL.x;vec3 bed=mix(uInk[6],uInk[1],.24);float un=step(d,-.5);d=max(d,0.);if(vK.w<.5){if(un>.5)discard;o=vec4(mix(uInk[5],uInk[1],.35),mix(.12,.40,d*d)/(1.+vL.z*.5));return;}
    if(vK.w<1.5){o=vec4(mix(mix(uInk[6],uInk[1],un>.5?.30:mix(.10,.25,d)),uInk[5],w*(1.-.6*un)),1.);return;}
    vec3 c=soft(vS,vK.z,d);if(w>0.)c=mix(c,wool(vS,vec3(vK.x,max(vK.y,0.),vK.z)),w);o=vec4(mix(c,bed,un*mix(.74,.42,w)),1.);}` };
// what they're lying on
const BED = { vertexShader: 'uniform vec4 uV; uniform vec2 uB; out vec2 vP; void main(){float x=mix(-uB.x,uB.x,position.x),z=(x/uB.y-5.)/24.,t=13.+29.*exp(-z*z);t+=-2.6+1.1*abs(sin(x*.36+1.))+.5*sin(x*.83);vP=vec2(x,t);gl_Position=vec4((vec2(x,mix(-3.,t,position.y))-uV.xy)*uV.zw,0.,1.);}', fragmentShader: 'uniform vec3 uInk[16]; layout(location=0) out vec4 o; void main(){o=vec4(mix(uInk[6],uInk[1],.24),1.);}' };
// the ones on the line, which swing. iC: flip, seed, bend, how much of a shadow
const HUNG = { vertexShader: /* glsl */`in vec4 st,iA,iB,iC; uniform vec4 uV,uSh; out vec2 vS; flat out vec4 vK;
  void main(){vec2 p=position.xy;p.x*=iC.x;float q=p.y+.37;p.x+=iC.z*p.y*p.y;p*=iA.w;float r=iA.z;p=mat2(cos(r),sin(r),-sin(r),cos(r))*p+iA.xy+uSh.xy;vS=st.zw;vK=vec4(iB.x,iB.y<0.?-1.:mod(iB.y,2.),iC.y,uSh.z);gl_Position=vec4((p-uV.xy)*uV.zw,0.,1.);}`,
  fragmentShader: /* glsl */`in vec2 vS; flat in vec4 vK; layout(location=0) out vec4 o;${WOOL}
  void main(){o=vK.w>.5?vec4(uInk[5],.20):vec4(wool(vS,vK.xyz),1.);}` };
// everybody, small. Two pictures of each, one looking down
const CELL = [156, 276, -78, -142], CROWD = { vertexShader: /* glsl */`in vec4 iW,iB,iC; uniform vec4 uV; uniform vec3 uGrid; uniform float uT; uniform int uHide[3]; uniform float uDim; out vec2 vU; flat out float vD;
  void main(){float d=uT-iB.z,on=step(0.,iB.y);vec2 p=position.xy*vec2(${CELL[0]}.,${CELL[1]}.)+vec2(${CELL[2]}.,${CELL[3]}.);p.y*=1.+on*.16*exp(-d*6.)*cos(min(d,2.)*17.);p.x*=1.-on*.10*exp(-d*6.)*cos(min(d,2.)*17.);float s=iW.w*smoothstep(0.,.2,abs(uT-iC.z));for(int i=0;i<3;i++)if(gl_InstanceID==uHide[i])s=0.;s*=1.-smoothstep(2200.,3200.,1./uV.w)*smoothstep(.66,.86,length(iW.xy/vec2(2750.,2210.))+.13*sin(iC.y*7.));float r=.05*sin(uT*.7+iC.y);p=mat2(cos(r),sin(r),-sin(r),cos(r))*p*s;
    vD=uDim*(1.-on);float n=iW.z*2.+on;vU=(vec2(mod(n,uGrid.x),floor(n/uGrid.x))+position.xy*.996+.002)/uGrid.xy;gl_Position=vec4((p+iW.xy-uV.xy)*uV.zw,0.,1.);}`,
  fragmentShader: `in vec2 vU; flat in float vD; uniform sampler2D tAt; uniform vec3 uInk[16]; layout(location=0) out vec4 o; void main(){o=texture(tAt,vU);if(o.a<.01)discard;o.rgb=mix(o.rgb,mix(uInk[0],uInk[12],.42)*o.a,vD);}` };
const FEET = nf => ({ vertexShader: /* glsl */`in vec4 st,iW,iB,iC; uniform vec4 uV,uFt[${nf}]; uniform float uT,uBig,uDim; uniform int uHide[3]; out vec2 vS; flat out float vD; flat out vec4 vK;
  void main(){float d=uT-iB.z,on=step(0.,iB.y);vec4 f=uFt[int(iW.z*2.+on+.5)];float s=iW.w*smoothstep(0.,.2,abs(uT-iC.z));for(int i=0;i<3;i++)if(gl_InstanceID==uHide[i])s=0.;vec2 p=position.xy;p.x*=sign(f.w);p.y+=.36;p*=abs(f.w)*uBig*(1.+on*.5*exp(-d*6.)*cos(min(d,2.)*15.));p.y-=.36*abs(f.w);float r=f.z;p=mat2(cos(r),sin(r),-sin(r),cos(r))*p+f.xy;s*=1.-smoothstep(2200.,3200.,1./uV.w)*smoothstep(.66,.86,length(iW.xy/vec2(2750.,2210.))+.13*sin(iC.y*7.));r=.05*sin(uT*.7+iC.y);p=mat2(cos(r),sin(r),-sin(r),cos(r))*p*s;
    vD=uDim*(1.-on);vS=st.zw;vK=vec4(iB.x,iB.y<0.?-1.:floor(iB.y*.5),iC.y,st.x);gl_Position=vec4((p+iW.xy-uV.xy)*uV.zw,0.,1.);}`,
  fragmentShader: /* glsl */`in vec2 vS; flat in vec4 vK; flat in float vD; layout(location=0) out vec4 o;${FARWOOL}
  void main(){if(vK.w<.5)discard;o=vec4(mix(wool(vS,vK.xyz),uInk[0],vD*.72),1.);}` });
const FLAT = f => ({ vertexShader: 'out vec2 vQ; uniform vec4 uV; void main(){vQ=position.xy;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `in vec2 vQ; uniform vec4 uV; uniform vec3 uInk[16]; uniform float uT; layout(location=0) out vec4 o; ${NOISE} ${f}` });
// wallpaper
const WALL = FLAT(/* glsl */`uniform float uFloor; void main(){vec2 p=vQ/uV.zw+uV.xy;float w=fwidth(p.x);
  if(uFloor>.5){vec2 q=p*mat2(.7071,.7071,-.7071,.7071)/17.,i=floor(q),f=abs(fract(q)-.5);float d=max(f.x,f.y),e=fwidth(q.x);vec3 mi=mix(uInk[10],uInk[3],.45);float sd=(mod(i.x+i.y,2.)<.5?1.:-1.)*(.5-d);vec3 a=mix(mi,uInk[4],clamp(.5+sd/(e*1.4),0.,1.));vec2 t=abs(fract(q+.5)-.5);float s=t.x+t.y;a=mix(a,uInk[1],smoothstep(.11+e,.11-e,s));o=vec4(a,1.);return;}
  float s=abs(fract(p.x/11.+.5)-.5)*11.;vec3 c=mix(uInk[6],mix(uInk[6],uInk[4],.30),smoothstep(2.75+w,2.75-w,s));
  vec2 g=vec2(p.x/11.,p.y/11.+.5*mod(floor(p.x/11.+.5),2.));vec2 f=abs(fract(g+.5)-.5)*11.;float sq=max(f.x,f.y);float a=smoothstep(1.35+w,1.35-w,sq)-smoothstep(.75+w,.75-w,sq)+smoothstep(.34+w,.34-w,sq);c=mix(c,mix(uInk[6],uInk[1],.55),a*.8);
  o=vec4(c,1.);}`);
// it goes on rather a long way
const SKY = FLAT(/* glsl */`uniform vec4 uZ; void main(){vec2 p=vQ*vec2(uZ.w,1.);vec3 c=uInk[0];for(int k=0;k<3;k++){float e=uZ.z*.62+float(k)/3.,f=fract(e),n=floor(e)*3.+float(k),s=exp2(f/.62)*1.15;vec2 g=p*s+uZ.xy*exp2(e/.62-uZ.z)*.0016+n*vec2(7.31,3.17);vec2 i=floor(g),q=fract(g)-.5;vec2 h=vec2(h21(i+n),h21(i+n+5.3));if(h21(i+n+9.1)>.62)continue;q-=(h-.5)*.62;float z=h21(i+n+2.7),fd=smoothstep(0.,.22,f)*smoothstep(1.,.78,f);
    float r=(z>.86?.17:z>.62?.095:.018+.014*z)*fd*(1.+.2*sin(uT*(1.+z)+h.x*40.));q=abs(q)+1e-5;float w=fwidth(p.x)*s,a=z>.62?clamp(.5-(sqrt(q.x)+sqrt(q.y)-sqrt(max(r,1e-5)))/(.5*sqrt(1./q.x+1./q.y))/w,0.,1.):clamp(.5-(length(q)-r)/w,0.,1.);
    vec3 u=z>.86?uInk[2]:z>.74?uInk[6]:uInk[4];c=mix(c,u,a*step(.001,fd));}o=vec4(c,1.);}`);
const PLATE = { vertexShader: 'uniform vec4 uR; uniform float uW; out vec2 vU; void main(){vU=position.xy*vec2(uW,1.);gl_Position=vec4(uR.xy+position.xy*uR.zw,0.,1.);}', fragmentShader: 'in vec2 vU; uniform sampler2D tTx; layout(location=0) out vec4 o; void main(){o=texture(tTx,vU);}' };
// ---- everything that takes a while to draw, done before you get there
const COLS = 28, X0 = 46, WX = 196, WY = 246;
const slope = x => 13 + 29 * Math.exp(-Math.pow((x - 5) / 24, 2)); // how high the heap is
const shape = (seg, U, pad) => { const Z = stops(seg), S0 = spine(200), S = Z.map(s => along(S0, s)), pos = [], st = [], ix = []; for (const k of pad ? [0, 1] : [1]) { const b = pos.length / 2; S.forEach(([x, y, a], i) => { const s = Z[i], g = girth(s), e = k ? 0 : pad; const X = x + Math.cos(a) * (i === 0 ? -e : i === seg ? e : 0), Y_ = y + Math.sin(a) * (i === 0 ? -e : i === seg ? e : 0); U.forEach(u => { const w = u > 0 ? g[0] * u + e * u : g[1] * u + e * u; pos.push(X + Math.sin(a) * w + (k ? 0 : -.003), Y_ - Math.cos(a) * w + .36 + (k ? 0 : -.007)); st.push(k, 0, u, s); }); if (i) for (let j = 0; j < U.length - 1; j++) { const q = b + i * U.length + j, n = U.length; ix.push(q - n, q, q - n + 1, q - n + 1, q, q + 1); } }); } return { pos: new Float32Array(pos), st: new Float32Array(st), ix: new Uint16Array(ix) }; };
export function geo(art, Q) {
  const G = { cloth: weave(), knit: knitting(), folk: [], names: Object.keys(PEOPLE) }; for (const k of G.names) { const p = new Pen(); PEOPLE[k](p); G.folk.push(p.done()); }
  for (const k in PROPS) { const p = new Pen(); PROPS[k](p); G[k] = p.done(); }
  G.pile = shape(Q.low ? 13 : 18, [-1, 0, 1], .019); G.hung = shape(56, [-1, -.5, 0, .5, 1], 0);
  // the heap, from the back to the front. Everybody's got the same position in the sky as their sock has in here
  const rows = Q.low ? 12 : 18, n = COLS * rows, A = new Float32Array(n * 4), W_ = new Float32Array(n * 4), ang = new Uint8Array(n), F_ = new Uint8Array(n), nf = G.names.length - 1; let last = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < COLS; c++) { const i = r * COLS + c, h = k => H1(i * 7 + k), v = r / (rows - 1), x = ((c + .5 + (r % 2) * .5 - .25) / COLS * 2 - 1) * X0 + (h(0) - .5) * 3, y = mix(slope(x) - 3, -3, Math.pow(v, .85)) + (h(1) - .5) * 2.4;
    ang[i] = Math.floor(h(2) * 8); A.set([x, y, ang[i] * Q8, mix(11.5, 15.5, v)], i * 4);
    let f = Math.floor(h(3) * nf), g = 0; while (g++ < 60 && [1, 2, 3, COLS - 2, COLS - 1, COLS, COLS + 1, COLS + 2, COLS * 2, COLS * 2 - 1, COLS * 2 + 1].some(d => i >= d && last[i - d] === f)) f = (f + 7) % nf; last[i] = F_[i] = f;
    W_.set([(c - (COLS - 1) / 2 + (r % 2) * .5) * WX + (h(4) - .5) * 26, -(r - (rows - 1) / 2) * WY + (h(5) - .5) * 40, f, 1], i * 4); }
  return Object.assign(G, { n, rows, A, W: W_, ang, who: F_, np: Math.max(...G.folk.map(f => f.parts.length), G.clerk.parts.length, G.copper.parts.length) });
}
// ---- the heap. Fat ones, laid down one at a time from the back, and nobody's allowed to lie on anybody else's heel, toe or cuff
const LIES = [[1.55, .08, .05], [1.25, .30, .35], [1.75, -.22, .1], [1.85, .26, -.35], [1.15, -.36, .70], [1.45, .42, -.35], [1.6, .34, .45], [1.35, -.30, -.25], [1.9, .05, -.2], [1.6, -.42, .4]]; // how much of a turn at the heel, how curly the leg is, how curly the foot
// more cuts round the heel and the toe
const cuts = n => { const o = [], a = Math.round(n * .14), b = Math.round(n * .46), c = Math.round(n * .10), d = n - a - b - c; for (let i = 0; i < a; i++) o.push(i / a * .43); for (let i = 0; i < b; i++) o.push(.43 + i / b * .33); for (let i = 0; i < c; i++) o.push(.76 + i / c * .11); for (let i = 0; i <= d; i++) o.push(.87 + .13 * Math.sin(i / d * Math.PI / 2)); return o; };
const lying = (Z, [bend, bow, curl]) => { const o = []; let x = 0, y = 0, mx = 0, my = 0; const m = 240, S = []; for (let i = 0; i <= m; i++) { const s = i / m, a = bow * (smooth(.06, .50, s) * 2 - 1) + bend * smooth(.465, .735, s) + curl * smooth(.70, 1, s); S.push([x, y, a]); mx += x; my += y; x += Math.cos(a) / m; y += Math.sin(a) / m; } for (const s of Z) { const q = along(S, s); o.push([q[0] - mx / m, q[1] - my / m, q[2], s]); } return o; };
const chub = s => { const e = s > .87 ? Math.sqrt(Math.max(0, 1 - ((s - .87) / .13) ** 2.2)) : 1, b = Math.exp(-(((s - .60) / .075) ** 2)), w = .118 - .010 * smooth(.08, .40, s) + .010 * smooth(.64, .84, s) + .008 * smooth(.105, .095, s); return [(w + .040 * b) * e, (w - .006 * b) * e]; }; // [back, front]
// one sock: its shadow, its edge and itself. x: how far out from the middle, y: how far past the end
function heapSock(seg, edge) { const Z = cuts(seg), U = [-1, 0, 1], pos = [], st = [], ix = []; for (const k of [0, 1, 2]) { const b = pos.length / 2, e = k === 1 ? edge : 0; Z.forEach((s, i) => { const g = chub(s); for (const u of U) { pos.push(u > 0 ? g[0] + e : u < 0 ? -g[1] - e : 0, i === 0 ? -e : i === seg ? e : 0); st.push(k, i, u, s); } if (i) for (let j = 0; j < 2; j++) { const q = b + i * 3 + j; ix.push(q - 3, q, q - 2, q - 2, q, q + 1); } }); } return { pos: new Float32Array(pos), st: new Float32Array(st), ix: new Uint16Array(ix) }; }
function heapUp(hw, sc, seed = 5, tries = 30, sunk = 0) {
  // full: there's a sock here. mind: there's a heel or a toe or a cuff here, so keep off
  const top = x => slope(x / sc) - sunk, out = [], Q_ = 1.2, gw = Math.ceil((hw * 2 + 40) / Q_), gh = 46, X_ = hw + 20, Y_ = 6, full = new Uint8Array(gw * gh), mind = new Uint8Array(gw * gh), mid = new Int16Array(gw * gh), been = new Int32Array(gw * gh); let go_ = 0; const h = () => H1(seed++ * 1.37), RIM = [[0, 0], [.72, 0], [-.72, 0], [0, .72], [0, -.72], [.5, .5], [-.5, .5], [.5, -.5], [-.5, -.5]];
  const ps = LIES.map(l => lying(stops(11), l).map(([x, y, a, s]) => { const g = chub(s), o = (g[0] - g[1]) / 2; return [x + Math.sin(a) * o, y - Math.cos(a) * o, (g[0] + g[1]) / 2, s]; })), at = (o, f) => { const c = Math.cos(o.r) * o.len, n = Math.sin(o.r) * o.len; for (const p of ps[o.l]) { const X = p[0] * o.flip; if (f(o.x + X * c - p[1] * n, o.y + X * n + p[1] * c, p[2] * o.len, p) === false) return false; } return true; };
  const cell = (x, y) => { const i = Math.floor((x + X_) / Q_), j = Math.floor((y + Y_) / Q_); return i < 0 || j < 0 || i >= gw || j >= gh ? -1 : j * gw + i; };
  // twice over. The second time's only for the holes
  for (const go of [0, 1]) for (let y = 43; y > -2; y -= go ? 3 : 2.2) for (let x = -hw - 5 + h() * 5; x < hw + 6;) { const t = clamp((top(x) - y) / 17), len = mix(11.5, 23, smooth(0, 1, t)) * (.93 + .14 * h()); if (y > top(x) - 1.5 || go && full[cell(x, y)]) { x += go ? 1.6 : 3; continue; }
    let best = null, bs = go ? .10 : .16; for (let k = 0; k < tries; k++) { const o = { l: Math.floor(h() * LIES.length), r: h() * TAU, flip: h() < .5 ? 1 : -1, x: x + (h() - .5) * len * .5, y: y + (h() - .5) * 3, len, t }; let over = 0, n = 0, m = 0; const hid = new Map(); go_++;
      if (!at(o, (a, b, w, p) => { if (b < .6 && (p[3] < .05 || p[3] > .95 || p[3] > .57 && p[3] < .65)) return false; const e = b + w - top(a); if (e > (t < .3 ? 1.6 : 0)) over += e; if (b < 0) over += .8; if (over > 7) return false; for (const [p, q] of RIM) { const i = cell(a + p * w, b + q * w); if (i < 0) continue; if (mind[i]) return false; if (mid[i] && been[i] !== go_) { been[i] = go_; const z = mid[i], c = (hid.get(z) || 0) + 1; hid.set(z, c); if (out[z - 1].hid + c > 3) return false; } n++; if (!full[i]) m++; } })) continue;
      const s = m / Math.max(n, 60) - over * .05 - (out.length && out[out.length - 1].l === o.l ? .1 : 0); if (s > bs) { bs = s; best = o; o.on = hid; } }
    if (best) { const o = best; o.P = []; o.hid = 0; o.on.forEach((c, z) => { out[z - 1].hid += c; }); at(o, (a, b, w, p) => { o.P.push([w, p[0], p[1]]); for (const [u, v_] of RIM) { const i = cell(a + u * w, b + v_ * w); if (i >= 0) { full[i] = 1; mid[i] = 0; } } if (p[3] < .05 || p[3] > .57 && p[3] < .65 || p[3] > .95) for (const [u, v_] of RIM) { const i = cell(a + u * w * .3, b + v_ * w * .3); if (i >= 0) mind[i] = 1; } }); o.b = Math.floor(h() * LIES.length); o.loose = h(); o.seed = h() * 9; out.push(o); at(o, (a, b) => { const i = cell(a, b); if (i >= 0) mid[i] = out.length; }); if (out.length >= 300) return out; }
    x += len * .34; }
  return out; }
// ---- lettering, for how far away they are. x, y across a box ten high
const LET = { A: [8.4, 'M0 10L4.2 0L8.4 10M1.5 7H6.9'], B: [6.4, 'M.8 0V10M.8 .8H3.4A2.3 2.1 0 0 1 3.4 5.4H.8M3.4 5.4H3.8A2.4 1.9 0 0 1 3.8 9.2H.8'], E: [5.6, 'M.8 0V10M.8 .8H5.6M.8 6.4H4.8M.8 9.2H5.6'], F: [5.4, 'M.8 0V10M.8 .8H5.4M.8 6.2H4.6'], G: [9, 'M8.4 2.4A4.2 4.2 0 1 0 8.6 6.4H5.4'], H: [7.4, 'M.8 0V10M6.6 0V10M.8 6.4H6.6'], I: [1.6, 'M.8 0V10'], L: [5.4, 'M.8 0V9.2H5.4'], M: [9.4, 'M.8 10V0L4.7 6.6L8.6 0V10'], N: [7.8, 'M.8 10V0L7 10V0'], O: [9.6, 'M4.8 .8A4.1 4.2 0 1 0 4.8 9.2A4.1 4.2 0 1 0 4.8 .8'], R: [6.8, 'M.8 10V.8H3.4A2.6 2.5 0 0 1 3.4 5.8H.8M3 5.8L6.4 10'], S: [5.8, 'M5.2 1.8A2.3 1.9 0 1 0 2.9 4.4A2.6 2.4 0 1 1 .6 8'], T: [7.2, 'M3.6 0V10M0 .8H7.2'], Y: [7.6, 'M0 0L3.8 5.6L7.6 0M3.8 5.6V10'],
  0: [7.4, 'M3.7 .8A2.9 4.2 0 1 0 3.7 9.2A2.9 4.2 0 1 0 3.7 .8'], 1: [3.2, 'M0 2.4L2.2 .6V10'], 2: [6.2, 'M.8 3A2.3 2.3 0 1 1 5 4.4L.9 9.2H6'], 3: [6, 'M.8 1.8A2.2 2.1 0 1 1 2.8 4.8A2.4 2.3 0 1 1 .6 8'], 4: [6.6, 'M4.8 10V.8L.8 7H6.4'], 5: [6, 'M5.4 .8H1.8L1.3 4.6A2.6 2.5 0 1 1 .6 8.1'], 6: [6.4, 'M4.8 .4L1.4 5.2A2.5 2.4 0 1 0 5.2 5.6A2.5 2.4 0 0 0 1.3 5.6'], 8: [6, 'M3 .8A2 1.9 0 1 0 3 4.7A2.4 2.3 0 1 0 3 9.2A2.4 2.3 0 1 0 3 4.7A2 1.9 0 1 0 3 .8'], 9: [6.4, 'M1.6 9.6L5 4.8A2.5 2.4 0 1 0 1.2 4.4A2.5 2.4 0 0 0 5.1 4.4'], ',': [1.8, 'M1.2 9L.4 11.6'], ' ': [3.4, ''] };
const FAR = [['diver', '11 MILES'], ['king', '640 MILES'], ['trapeze', '9,000 MILES'], ['moon', '238,900 MILES'], ['spaceman', '34 MILLION MILES'], ['visitor', '4 LIGHT YEARS'], ['giraffe', '640 LIGHT YEARS'], ['mermaid', '8,000 LIGHT YEARS'], ['caterpillar', '26,000 LIGHT YEARS'], ['knight', '2 MILLION LIGHT YEARS'], ['bath', '13 BILLION LIGHT YEARS']];
// ---- a pair of socks that hasn't been looked at. a and b: which way each of them's pointing. One's as likely to be raspberry as mint. The other one depends on the first
export const pair = (rng, a, b) => { const c = rng() < .5 ? 1 : 0; return [c, rng() < Math.pow(Math.cos((a - b) / 2), 2) ? 1 - c : c]; };
// what the clerk's counting. Only pairs that point an eighth or three eighths of a turn apart, and he says beforehand what they ought to do. If the socks had made up their minds in the wash they'd get three in four
export const counts = (a, b) => { const d = ((Math.round((a - b) / Q8) % 8) + 8) % 8; return d % 2 ? (d === 1 || d === 7 ? 1 : 2) : 0; };
export function make(C, R, G) {
  const gl = C.I.r, U = C.U, low = C.Q.low, rng = () => C.rng(), V4 = (x = 0, y = 0, z = 0, w = 0) => new THREE.Vector4(x, y, z, w), v = x => ({ value: x }), snd = () => C.sound?.on && C.sound.c ? C.sound : null;
  const cloth = (d, w, h, n, rep) => { const t = new THREE.DataArrayTexture(d, w, h, n); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.wrapS = t.wrapT = rep ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = low ? 1 : 4; t.needsUpdate = true; R.bin.push(t); return t; };
  const ink = INKS.map(h => new THREE.Vector3((h >> 16) / 255, (h >> 8 & 255) / 255, (h & 255) / 255)), SH = { tKn: v(cloth(G.knit, SW, SL, SOCKS.length * 2)), tCl: v(cloth(G.cloth, CT, CT, CL.length, 1)), uInk: v(ink), uT: v(0), uNz: U.uNz };
  const vL = v(V4()), vR = v(V4()), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), SL_ = new THREE.Scene(), SR_ = new THREE.Scene(), home = new THREE.Group(), floor_ = new THREE.Group(), room = new THREE.Group(); SL_.add(home, floor_);
  const RT = (w, h, s) => { const t = new THREE.WebGLRenderTarget(w, h, { samples: s, depthBuffer: false, type: THREE.UnsignedByteType }); R.bin.push(t); return t; }, tL = RT(8, 8, 4), tR = RT(8, 8, 4); UN.tLe.value = tL.texture; UN.tRi.value = tR.texture;
  const mat = (sh, u, o = {}) => { const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, depthTest: false, depthWrite: false, ...sh, uniforms: { ...SH, ...u }, ...o }); R.bin.push(m); return m; };
  const BG = g => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(g.pos, 2)); b.setAttribute('st', new THREE.BufferAttribute(g.st, 4)); b.setIndex(new THREE.BufferAttribute(g.ix, 1)); b.boundingSphere = new THREE.Sphere(); R.bin.push(b); return b; };
  const put = (to, g, m, z) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = z; o.matrixAutoUpdate = false; to.add(o); return o; };
  const sheet = () => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 3, -1, -1, 3]), 2)); b.boundingSphere = new THREE.Sphere(); R.bin.push(b); return b; }, unit = (n = 1) => { const p = [], ix = []; for (let i = 0; i <= n; i++) { p.push(i / n, 0, i / n, 1); if (i) ix.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1); } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 2)); b.setIndex(ix); b.boundingSphere = new THREE.Sphere(); R.bin.push(b); return b; };
  // something with moving pieces
  const fig = FIG(G.np), doll = (to, g, view, z) => { const u = { uV: view, uO: v(V4(0, 0, 1, 1)), uP: v(Array.from({ length: G.np * 2 }, () => V4(1, 0, 0, 0))), uK: v(new THREE.Vector3(0, -1, 0)), uBare: v(0) }, m = put(to, g ? BG(g) : undefined, mat(fig, u), z); m.u = u; m.parts = g?.parts; m.pose = (e, t, T, still) => pose(m.parts, e, t, T, u.uP.value, still); if (g) m.pose(0, 0, 0); return m; };
  const inst = (g, A) => { const b = new THREE.InstancedBufferGeometry(); b.index = g.index; for (const k in g.attributes) b.setAttribute(k, g.attributes[k]); for (const k in A) b.setAttribute(k, A[k]); b.boundingSphere = new THREE.Sphere(); R.bin.push(b); return b; };

  // ---- this side
  const N_ = G.n, nF = G.names.length, iB = new THREE.InstancedBufferAttribute(new Float32Array(N_ * 4), 4), iC = new THREE.InstancedBufferAttribute(new Float32Array(N_ * 4), 4); iB.setUsage(THREE.DynamicDrawUsage); iC.setUsage(THREE.DynamicDrawUsage);
  const uFloor = v(0); put(SL_, sheet(), mat(WALL, { uV: vL, uFloor }), 0);
  const copper = doll(home, G.copper, vL, 1), flames = doll(home, G.flames, vL, 2), far_ = BG(G.pile), uPile = v(V4(1, 30, 40)), uB = v(new THREE.Vector2(60, 1));
  // the heap: the ones you can see. Everybody else's are underneath
  const HS = low ? 20 : 30, HN = 300, tPo = new THREE.DataTexture(new Float32Array(LIES.flatMap(l => lying(cuts(HS), l).flat())), HS + 1, LIES.length, THREE.RGBAFormat, THREE.FloatType); tPo.needsUpdate = true; R.bin.push(tPo);
  const hq = () => { const a = new THREE.InstancedBufferAttribute(new Float32Array(HN * 4), 4); a.setUsage(THREE.DynamicDrawUsage); return a; }, [pa, pb, pc, pd] = [hq(), hq(), hq(), hq()], pile = put(home, inst(BG(heapSock(HS, .024)), { iA: pa, iB: pb, iC: pc, iD: pd }), mat(HEAP, { uV: vL, tPo: v(tPo) }, { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }), 4); pile.geometry.instanceCount = 0; put(home, unit(64), mat(BED, { uV: vL, uB }), 4 - .5);
  let heap = [], heapFor = 0; const laid = {};
  const stack = hw => { const k = Math.ceil(hw / 2) * 2; if (k === heapFor) return; heapFor = k; heap = laid[k] ||= [...heapUp(k, Math.max(1, (k + 3) / X0), 400, 12, 1.5).map(o => ({ ...o, t: -1 })), ...heapUp(k, Math.max(1, (k + 3) / X0))].slice(0, HN); const used = new Set(); for (const o of heap) { o.i = -1; whose(o, used, Math.max(1, (hw + 3) / X0)); Object.assign(o, { w: 0, dye: 0, col: 0, at: -99, dx: 0, dy: 0, dr: 0, vr: 0, f: 0, tx: 0, ty: 0, tr: 0, tf: 0, hop: -99, hh: 0, fly: -99, cool: 0 }); used.add(o.i); } pile.geometry.instanceCount = heap.length; };
  const whose = (o, used, sc) => { let b = 0, d = 1e9; for (let i = 0; i < N_; i++) if (!used.has(i) && !st[i].busy) { const q = (G.A[i * 4] * sc - o.x) ** 2 + (G.A[i * 4 + 1] - o.y) ** 2; if (q < d) { d = q; b = i; } } o.i = b; };
  const NL = 9, hA = new THREE.InstancedBufferAttribute(new Float32Array(NL * 4), 4), hB = new THREE.InstancedBufferAttribute(new Float32Array(NL * 4), 4), hC = new THREE.InstancedBufferAttribute(new Float32Array(NL * 4), 4), hg = inst(BG(G.hung), { iA: hA, iB: hB, iC: hC }); hg.instanceCount = 0;
  put(home, hg, mat(HUNG, { uV: vL, uSh: v(V4(-1.6, -1.5, 1)) }, { transparent: true }), 3); put(home, hg, mat(HUNG, { uV: vL, uSh: v(V4()) }), 6);
  // the washing line, and the pegs on it
  const LY = 91, sag = x => LY + .0017 * x * x, rope = put(home, unit(48), mat({ vertexShader: 'uniform vec4 uV,uRp; void main(){float x=mix(-130.,130.,position.x);float y=91.+.0017*x*x+uRp.x*exp(-x*x*.0006)*1.;gl_Position=vec4((vec2(x,y+(position.y-.5)*.62)-uV.xy)*uV.zw,0.,1.);}', fragmentShader: 'uniform vec3 uInk[16]; layout(location=0) out vec4 o; void main(){o=vec4(uInk[0],1.);}' }, { uV: vL, uRp: v(V4()) }), 5);
  const pA = new THREE.InstancedBufferAttribute(new Float32Array(NL * 8), 4), pegs = put(home, inst(BG(G.peg), { iA: pA }), mat({ vertexShader: 'in vec4 st,iA; uniform vec4 uV; flat out float vC; void main(){vC=st.x;vec2 p=position.xy*iA.w;float r=iA.z;p=mat2(cos(r),sin(r),-sin(r),cos(r))*p+iA.xy;gl_Position=vec4((p-uV.xy)*uV.zw,0.,1.);}', fragmentShader: 'flat in float vC; uniform vec3 uInk[16]; layout(location=0) out vec4 o; void main(){o=vec4(uInk[int(vC+.5)],1.);}' }, { uV: vL }), 7); pegs.geometry.instanceCount = 0;
  const bow = doll(home, G.bow, vL, 8), wheels = [0, 1].map(() => doll(home, G.wheel, vL, 8)), clerk = doll(home, G.clerk, vL, 9), feet = doll(floor_, G.feet, vL, 2); clerk.u.uK.value.set(12, 0, 0);
  const beads = G.clerk.parts.map((p, i) => /^b\d+$/.test(p.n) ? i : -1).filter(i => i >= 0), abs_ = G.clerk.parts.findIndex(p => p.n === 'abs');

  // ---- the other side
  const uGrid = v(new THREE.Vector3(low ? 14 : 14, 6, 0)), ft = Array.from({ length: nF * 2 }, () => V4()), atlas = RT(Math.round(CELL[0] * uGrid.value.x * (low ? .6 : 1)), Math.round(CELL[1] * uGrid.value.y * (low ? .6 : 1)), low ? 0 : 4); atlas.texture.generateMipmaps = true; atlas.texture.minFilter = THREE.LinearMipmapLinearFilter;
  const iW = new THREE.InstancedBufferAttribute(G.W, 4), hide = v(new Int32Array(3).fill(-1)), uDim = v(0), quad = unit(), uZ = v(V4(0, 0, 0, 1)); put(SR_, sheet(), mat(SKY, { uV: vR, uZ }), 0);
  const crowd = put(SR_, inst(quad, { iW, iB, iC }), mat(CROWD, { uV: vR, uGrid, tAt: v(atlas.texture), uHide: hide, uDim }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), 1), uBig = v(1), theirs = put(SR_, inst(far_, { iW, iB, iC }), mat(FEET(nF * 2), { uV: vR, uFt: v(ft), uHide: hide, uBig, uDim }), 2); crowd.geometry.instanceCount = theirs.geometry.instanceCount = N_;
  const geoms = G.folk.map(g => BG(g)), who = [0, 1].map(i => { const m = doll(SR_, null, vR, 3 + i); m.visible = false; m.i = -1; return m; });
  const stray = doll(SR_, G.stray, vR, 8); stray.visible = false; stray.t = -9; stray.u.uK.value.set(0, -1, 4);
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 72; const cx = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.generateMipmaps = true; tx.minFilter = THREE.LinearMipmapLinearFilter; R.bin.push(tx); const uR = v(V4()), uW = v(1), plate = put(SR_, quad, mat(PLATE, { uR, uW, tTx: v(tx) }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), 9); let plateW = 0, words_ = null;
  const letter = s => { if (s === words_) return; words_ = s; cx.clearRect(0, 0, 1024, 72); const k = 3.1; let w = 0; for (const c of s) w += LET[c][0] + 2.5; w = (w - 2.5) * k; plateW = w + 76; cx.fillStyle = '#f8eed8'; cx.fillRect(0, 4, plateW, 64); cx.fillStyle = '#c42d58'; for (let i = 0; i < 4; i++) for (const x of [6, plateW - 22]) { cx.fillRect(x + (i % 2 ? 8 : 0), 4 + 8 + i * 12, 8, 12); } cx.strokeStyle = '#1b2547'; cx.lineWidth = 1.75; cx.lineJoin = 'miter'; let x = 38; for (const c of s) { cx.save(); cx.translate(x, 20.5); cx.scale(k, k); cx.stroke(new Path2D(LET[c][1])); cx.restore(); x += (LET[c][0] + 2.5) * k; } tx.needsUpdate = true; };

  // ---- a sock's a sock wherever it is. col: -1, or yours + 2 * theirs
  const st = Array.from({ length: N_ }, () => ({ col: -1, at: -99, dye: 0, busy: 0, back: 0 })), B_ = iB.array, C_ = iC.array; let T = 0;
  const wash = i => { const o = st[i]; o.col = -1; o.at = -99; o.back = 0; o.dye = Math.floor(rng() * SOCKS.length); B_.set([o.dye, -1, -99, 0], i * 4); iB.needsUpdate = true; };
  const angOf = i => G.folk[G.who[i]].foot.r, tally = { n: 0, w: 0, show: 0, st: 0, cross: 0 };
  // the only thing that ever happens to a pair of socks, and it happens to both of them
  const see = (i, a) => { const o = st[i]; if (o.col >= 0) return; const b = angOf(i), [c, f] = pair(rng, a, b); o.col = c + 2 * f; o.at = T; B_[i * 4 + 1] = o.col; B_[i * 4 + 2] = T; iB.needsUpdate = true; const k = counts(a, b); if (k) { tally.n++; if ((c !== f) === (k === 1)) tally.w++; } return o; };

  // ---- the line. The socks on it move along
  const GAP = 37, HX = -6, SOCKL = 46; let line = [], run = 0, runV = 0, runTo = 0, H = 0, chk = 0, looks = 0, bounce = 0, seenAt = -9, punch = 0;
  const pick = f => { let best = -1, d = 1e9; for (let i = 0; i < N_; i++) if (st[i].col < 0 && !st[i].busy && (f === undefined || G.names[G.who[i]] === f)) { const x = G.A[i * 4] - 5, y = G.A[i * 4 + 1] - 38, q = x * x + 2 * y * y + rng() * 60; if (q < d) { d = q; best = i; } } return best < 0 && f !== undefined ? pick() : best; };
  const hang = (i, dye) => { const o = { i, dye: dye ?? st[i].dye, col: -1, r: 0, v: 0, b: 0, bv: 0, top: line.length > 1 && rng() < .28, seed: rng() * 9, pop: -99, free: null, y: 0, knot: 0 }; if (i >= 0) { st[i].busy = 1; st[i].dye = o.dye; B_[i * 4] = o.dye; iB.needsUpdate = true; } line.push(o); return o; };
  const X = k => HX + k * GAP - run, hero = () => line[H];

  // ---- where the right-hand picture is looking
  const eye = { x: 0, y: 0, h: 92, from: null, to: null, t: 1, d: 1, i: -1, busy: 0 }, WAT = i => i < 0 ? [0, -90000] : [G.W[i * 4], G.W[i * 4 + 1]]; let turnFig = 0;
  const near_ = a => Math.max(94, 74 / a), lens = i => [WAT(i)[0], WAT(i)[1] + (i < 0 ? 50 : 20)];
  const wear = (m, i) => { m.i = i; const k = i < 0 ? nF - 1 : G.who[i], [x, y] = WAT(i); m.geometry = geoms[k]; m.parts = G.folk[k].parts; m.k = k; m.visible = true; m.u.uO.value.set(x, y, 1, 1); m.jig = -9; };
  const visit = (i, d) => { if (eye.i === i) return; eye.i = i; turnFig ^= 1; wear(who[turnFig], i); const [x, y] = lens(i), D = hyp(x - eye.x, y - eye.y); eye.from = [eye.x, eye.y, Math.log(eye.h)]; eye.to = i; eye.t = 0; eye.d = d ?? clamp(.62 + .075 * Math.log2(1 + D / 200) + .1 * Math.abs(Math.log(eye.h / 94)), .7, 1.35); eye.hop = D; };
  const there = () => eye.t >= .9;

  // ---- noises
  const pan = (S, x) => { const p = S.c.createStereoPanner(); p.pan.value = x; p.connect(S.band); return p; };
  const strum = (S, m, x, v_ = .5, at = 0) => { S.play('pizz', m, S.c.currentTime + .004 + at, undefined, v_ * .8, { to: pan(S, x), pan: 0 }); };
  const NOTE = [57, 64], ear = { t: 0 }, side = () => (flipped ? -1 : 1) * (stacked ? .45 : .85);
  // both at once, one in each ear
  const ping = (c, f) => { const S = snd(); if (!S) return; for (const [k, x] of [[c, -side()], [f, side()]]) { strum(S, NOTE[k], x, .62); strum(S, NOTE[k] + 12, x, .34); } S.hiss(S.c.currentTime, .05, .05, 2400, 'bandpass', 1.2, .003); };
  const plink = (i, c, f) => { const S = snd(); if (!S || T - ear.t < .05) return; ear.t = T; const n = [57, 59, 61, 64, 66, 69, 71, 73, 76, 78], r = 1 - Math.floor(i / COLS) / G.rows; const k = Math.floor(r * 5); strum(S, n[k + (c ? 3 : 0)], -side() * (.6 + .4 * (i % COLS) / COLS), .16); strum(S, n[k + (f ? 3 : 0)], side() * (.4 + .6 * (i % COLS) / COLS), .16); };
  const clack = (n = 1, v_ = .05) => { const S = snd(); if (!S) return; for (let i = 0; i < n; i++) { const t = S.c.currentTime + i * .035 + .002; S.tone(1150 + 260 * H1(i + T), t, .035, v_, 'triangle', S.lp || S.band, .001, .03); S.hiss(t, .02, v_ * .5, 3000, 'bandpass', 2, .001); } };
  const creak = () => { const S = snd(); if (!S) return; for (let i = 0; i < 5; i++) { const t = S.c.currentTime + i * .12, o = S.tone(420 + i * 24, t, .09, .012, 'triangle', S.band, .02, .05); o.frequency.linearRampToValueAtTime(520 + i * 24, t + .08); } };

  // ---- looking
  const flash = big => { if (T - seenAt < .36) return; seenAt = T; chk++; if (big) punch = 1; };
  function look() { const o = hero(); if (!o || o.col >= 0 || o.free) return false; if (!there()) { want = true; return false; } want = false;
    if (o.i < 0) return mine(o); const q = see(o.i, o.top ? Math.PI : 0); if (!q) return false; o.col = q.col; o.pop = T; o.v += (rng() < .5 ? -1 : 1) * 1.6; looks++; hold = 0; flash(true); ping(q.col & 1, q.col >> 1); return true; }
  // the last one
  function mine(o) { const [c, f] = pair(rng, o.top ? Math.PI : 0, 0); o.col = c + 2 * f; o.pop = T; ph = 'feet'; pt = 0; flash(true); ping(c, f); home.visible = false; floor_.visible = true; uFloor.value = 1; feet.u.uK.value.set(o.dye, f, 0); return true; }
  function next(n = 1) { const last = H + n; while (line.length < last + 3) hang(pick(CAST[line.length % CAST.length])); H = last; runTo = H * GAP; hold = 0; want = false; creak(); if (!lone && ph === 'play' && (alone && looks >= 10 && waves >= 2 || looks >= 13 || clock > (alone ? 84 : 135))) return search(); visit(hero().i); }
  // nobody's got this one
  function search() { lone = true; ph = 'search'; pt = 0; const o = hero(); if (o.i >= 0) { st[o.i].busy = 0; wash(o.i); } o.i = -1; o.top = false; visit(-1, 6.2); C.soon(1.5, () => C.say("Nobody's got this one.", '', 3.4, true)); }
  let want = false, hold = 0, ph = 'play', pt = 0, lone = false, waves = 0, clock = 0, alone = true, gone = false, CAST = FAR.map(q => q[0]), tieing = null;
  // ---- tie two together, and the other two find out about each other
  function tie(a, b) { const S = snd(); tieing = { a, b, t: 0, i: line[a].i, j: line[b].i, col: null }; for (const k of [a, b]) { line[k].free = null; line[k].knot = 1; line[k].top = false; line[k].flip = k === a ? 1 : -1; line[k].pop = T; line[k].v = (k === a ? 1 : -1) * 1.5; } flash(true); wear(who[0], tieing.i); wear(who[1], tieing.j); eye.i = -2; hold = 0; if (S) { for (const [m, x, at] of [[57, -1, 0], [64, 1, 0], [61, -.5, .16], [61, .5, .16], [69, 0, .32]]) strum(S, m, x * .8, .4, at); } }
  function untie() { const t = tieing; tieing = null; for (const [k, i, c] of [[0, t.i, t.col?.[0]], [1, t.j, t.col?.[1]]]) { const o = st[i]; if (c !== undefined && o.col < 0) { o.col = 2 * c; o.at = T; B_[i * 4 + 1] = o.col; B_[i * 4 + 2] = T - 9; } } iB.needsUpdate = true; const [x, y] = lens(t.i); eye.x = x; eye.y = y; who[0].visible = who[1].visible = false; who[0].i = who[1].i = -9; next(Math.max(t.a, t.b) - H + 1); }

  // ---- the page. Two pictures, side by side if there's room and one on top of the other if there isn't
  let stacked = false, flipped = false; const PL = UN.uPL.value, PR = UN.uPR.value, page = { w: 960, h: 600 };
  function lay() { const el = gl.domElement, w = el.clientWidth || innerWidth, dp = UN.uDp.value = C.u.uRes.value.x / w, h = C.u.uRes.value.y / dp; page.w = w; page.h = h; stacked = w < h * .98; const m = stacked ? 22 : Math.max(24, Math.min(46, w * .026)), g = 32, bot = stacked ? Math.min(142, h * .19) : Math.max(62, Math.min(84, h * .1)), top = m; let a, b;
    if (stacked) { const pw = Math.min(w - m * 2, (h - top - bot - g) / 2 * 2.1), ph_ = (h - top - bot - g) / 2, x = (w - pw) / 2; a = [x, bot + ph_ + g, pw, ph_]; b = [x, bot, pw, ph_]; } else { const ph_ = h - top - bot, pw = Math.min((w - m * 2 - g) / 2, ph_ * 1.6), x = (w - pw * 2 - g) / 2, q = Math.min(ph_, pw * 1.42), y = bot + (ph_ - q) / 2; a = [x, y, pw, q]; b = [x + pw + g, y, pw, q]; } if (flipped) [a, b] = [b, a]; PL.set(...a.map(Math.round)); PR.set(...b.map(Math.round)); }
  const hwL = () => 1 / vL.value.z, onto = (x, y) => { const px = (x * .5 + .5) * page.w, py = (y * .5 + .5) * page.h; for (const [k, P, V] of [['L', PL, vL.value], ['R', PR, vR.value]]) { const u = (px - P.x) / P.z, v_ = (py - P.y) / P.w; if (u > -.04 && u < 1.04 && v_ > -.04 && v_ < 1.04) return { on: k, x: V.x + (u * 2 - 1) / V.z, y: V.y + (v_ * 2 - 1) / V.w }; } return { on: '', x: 0, y: 0 }; };
  const off = (x, y) => [((x - vL.value.x) * vL.value.z * .5 + .5) * PL.z + PL.x, ((y - vL.value.y) * vL.value.w * .5 + .5) * PL.w + PL.y].map((q, i) => q / (i ? page.h : page.w) * 2 - 1);
  // what's under a finger, over here
  const spot = p => { if (p.on !== 'L') return null; const c = clerkAt; if (p.x > c.x - 9 * c.s / .3 && p.x < c.x + 30 * c.s / .3 && p.y < 34 * c.s / .3) return 'clerk'; const o = near(p); if (o) return 'line'; if (p.y < slope(p.x / uPile.value.x) + 2.5) return 'heap'; if (Math.abs(p.x - copperAt[0]) < 15 && p.y < 48) return 'copper'; return 'wall'; };
  const near = p => { let best = null, d = 1; line.forEach((o, k) => { const x = X(k), q = Math.max(Math.abs(p.x - x - (o.top ? 7 : 4)) / 11, Math.abs(p.y - 73) / 20); if (q < d) { d = q; best = k; } }); return best === null ? null : { k: best }; };

  // ---- where you're looking
  const gaze = { x: 0, y: .2, on: '', p: { on: '', x: 0, y: 0 }, was: null, key: false, idle: 0, show: 0, blink: 9, live: false, touch: 0 }; let lastX = 0, lastY = 0, moves = 0, dwell = 0, grab = null, heapT = 0, sweep = 0, wave = 0, wanted = [0, 0], wv = { x: 0, y: 0 }, step_n = 0;
  // the arrow keys keep to this side
  let push = 0, moved = 0, gx0 = 0, gy0 = 0; const bounds = () => [(PL.x + PL.z * .04) / page.w * 2 - 1, (PL.x + PL.z * .96) / page.w * 2 - 1, (PL.y + PL.w * .04) / page.h * 2 - 1, off(0, 80)[1]], home_ = () => { if (onto(gaze.x, gaze.y).on !== 'L') [gaze.x, gaze.y] = off(HX + 3, 72); };
  function eyes(dt, s, t) {
    const kx = Math.abs(s.x) === .85 ? Math.sign(s.x) : 0, ky = Math.abs(s.y) === .8 ? -Math.sign(s.y) : 0, px = s.px ?? 0, py = s.py ?? 0; gaze.idle += dt; gaze.touch = Math.max(0, gaze.touch - dt);
    if (kx || ky) { if (!gaze.key) { gaze.key = true; home_(); } gaze.x = clamp(gaze.x + kx * dt * 1.05, -.97, .97); gaze.y = clamp(gaze.y + ky * dt * 1.35, -.9, .94); gaze.idle = 0; gaze.live = true; const q = bounds(), ex = kx > 0 && gaze.x > q[1]; gaze.x = clamp(gaze.x, q[0], q[1]); gaze.y = clamp(gaze.y, q[2], q[3]); push = ex ? push + dt : 0; if (push > .4 && ph === 'play' && !tieing && !grab && gaze.on !== 'heap') { push = -.7; next(); want = true; const [x] = off(X(H) + GAP * 0, 70); gaze.x = x; } }
    else if (px !== lastX || py !== lastY) { if (++moves > 1) { gaze.key = false; gaze.live = true; gaze.idle = 0; gaze.x = px; gaze.y = py; } } if (s.held) { gaze.idle = 0; gaze.live = true; gaze.key = false; gaze.x = px; gaze.y = py; } lastX = px; lastY = py;
    moved += hyp(gaze.x - gx0, gaze.y - gy0); gx0 = gaze.x; gy0 = gaze.y; alone = !gaze.live || gaze.idle > 7 && (s.auto ?? 0) > .6; if (alone) act(dt, t); else script = null; gaze.was = gaze.p; gaze.p = onto(gaze.x, gaze.y); gaze.on = spot(gaze.p);
    gaze.show += ((alone && ph === 'play' && t > 1.2 || gaze.key ? 1 : 0) - gaze.show) * (1 - Math.exp(-dt * 6)); gaze.blink -= dt; if (gaze.blink < -.16) gaze.blink = 2.4 + rng() * 3; UN.uEye.value.set((gaze.x * .5 + .5) * page.w, (gaze.y * .5 + .5) * page.h, gaze.blink < 0 ? .12 : 1, gaze.show); }
  // nobody about, so it gets on with it by itself
  let script = null; const go = (x, y, k) => { gaze.x += (x - gaze.x) * k; gaze.y += (y - gaze.y) * k; };
  function act(dt, t) { if (ph !== 'play') return; const A_ = script ||= { k: looks === 3 && waves === 0 || looks >= 3 && waves === 0 ? 'wave' : 'look', t: 0 }; A_.t += dt; const e = 1 - Math.exp(-dt * 4.2);
    if (A_.k === 'look') { const o = hero(); if (o && o.col < 0 && !o.free) { const [x, y] = off(X(H) + (o.top ? 11 : 1), 70 + 6 * Math.sin(T * .7)); go(x, y, e); } else { const [x, y] = off(X(H) + (o.top ? 9 : 5) + 3 * Math.sin(T), 60); go(x, y, e * .5); }
      if (A_.at !== looks) { A_.at = looks; A_.n = (A_.n || 0) + 1; } if (o && o.col >= 0 && hold > 1.5) { if (looks === 3 && waves === 0 || looks >= 7 && waves === 1) script = { k: 'wave', t: 0 }; else if (looks === 5 && !tied) script = { k: 'tie', t: 0 }; } }
    else if (A_.k === 'wave') { const L_ = waves ? 10.5 : 7.2, u = A_.t / L_, w = hwL() * .92, x = (waves ? Math.cos(A_.t * 1.15) : -Math.cos(A_.t * .95)) * w * .82 + 4, y = (slope(x / uPile.value.x) - 3) * (.62 + .34 * Math.sin(A_.t * 1.7)); const [gx, gy] = off(x, y); go(gx, gy, 1 - Math.exp(-dt * (A_.t < .7 ? 5 : 14))); if (u > 1) { waves++; script = { k: 'look', t: 0, at: looks }; if (hero().col >= 0) next(); } }
    else if (A_.k === 'tie') { const o = line[H + 1]; if (hero().col >= 0) { if (A_.t > .1) next(); return; } if (A_.t < 1.7) { const [x, y] = off(X(H + 1) + 1, 74); go(x, y, e); } else if (A_.t < 3.2) { const u = smooth(1.7, 3.0, A_.t); o.free ||= { x: X(H + 1), y: 0 }; o.free.x = mix(X(H + 1), X(H) + 11, u); o.free.y = -7 * Math.sin(u * Math.PI); const [x, y] = off(o.free.x + 2, 76 + o.free.y); go(x, y, .6); } else { tied++; tie(H, H + 1); script = { k: 'look', t: 0, at: looks }; } } }
  let tied = 0;

  // ---- what the pointer does
  const clerkAt = { x: -36, s: .3, hot: 0 }, copperAt = [30, 6, .74]; let lid = 9, squash = 0;
  function react(dt, t) { const p = gaze.p, o = hero(), S = snd(), on = gaze.on; if (ph === 'search') { if (o && there()) { hold += dt; if (hold > 1.5 || on === 'line' && hold > .7) look(); } return; } if (ph === 'feet') return;
    // a sock in your hand
    if (grab) { const g = grab; if (!heldNow) { grab = null; const q = line[g.k]; if (q.free && q.col < 0) { let hit = -1; line.forEach((z, k) => { if (k !== g.k && z.col < 0 && k >= H && Math.abs(X(k) - q.free.x) < 15 && Math.abs(q.free.y) < 34) hit = k; }); if (hit >= 0) { tied++; tie(Math.min(hit, g.k), Math.max(hit, g.k)); return; } } q.free = q.free ? { ...q.free, home: 1 } : null; } else { const q = line[g.k], dx = p.x - g.x, dy = p.y - g.y; if (!q.free && hyp(dx, dy) > 2.5 && !q.knot) { q.free = { x: X(g.k), y: 0 }; } if (q.free && p.on) { const nx = X(g.k) + dx, vx = nx - q.free.x; q.free.x = nx; q.free.y = dy; q.v -= vx * .10; } return; } }
    if (tieing) { return; }
    // looking at the heap
    const inHeap = on === 'heap' && (alone ? script?.k === 'wave' : true); if (inHeap) { heapT += dt; const a = gaze.was?.on === 'L' && heapT > dt * 1.5 ? gaze.was : p, L_ = hyp(p.x - a.x, p.y - a.y), sc = uPile.value.x; sweep = Math.min(120, sweep + L_); let n = 0, mx = 0, my = 0;
      if (heapT > .10 || L_ > 1) for (let i = 0; i < N_; i++) { const x = G.A[i * 4] * sc, y = G.A[i * 4 + 1], vx = p.x - a.x, vy = p.y - a.y, u = L_ > .01 ? clamp(((x - a.x) * vx + (y - a.y) * vy) / (L_ * L_)) : 0, d = hyp(x - a.x - vx * u, y - a.y - vy * u); if (d < 3.6) { n++; mx += G.W[i * 4]; my += G.W[i * 4 + 1]; if (st[i].col < 0 && !st[i].busy && T > C_[i * 4 + 2] + .2 && T > C_[i * 4 + 3] + .95) { const q = see(i, G.ang[i] * Q8); plink(i, q.col & 1, q.col >> 1); wave = Math.min(1, wave + .012); if (T - seenAt > .5) flash(false); } } }
      if (heapT > .10 || L_ > 1) for (const o of heap) { if (!under(o, a, p)) continue; const q = st[o.i]; if (q.col < 0 && !q.busy && T > o.fly + .95 && T > C_[o.i * 4 + 2] + .2) { const z = see(o.i, G.ang[o.i] * Q8); plink(o.i, z.col & 1, z.col >> 1); wave = Math.min(1, wave + .012); } if (L_ > .4) shove(o, (p.x - a.x) / L_, (p.y - a.y) / L_, Math.min(1, L_ / dt / 60)); }
      if (n) { wanted[0] = mx / n; wanted[1] = my / n; } } else { heapT = Math.max(0, Math.min(heapT, 1.1) - dt); }
    sweep = Math.max(0, sweep - dt * (inHeap ? 7 : 26)); crowding = inHeap && heapT > .12 || heapT > 0 && crowding; if (!crowding) wave = Math.max(0, wave - dt * .3);
    if (inHeap && !alone && sweep > 60 && !react.w) { react.w = 1; waves++; } if (!inHeap && heapT <= 0) react.w = 0;
    // looking at the one in the middle
    const over = on === 'line' && near(p)?.k; if (o.col < 0) { hold += dt; if (over === H && !crowding) { dwell += dt; if (dwell > .5) { if (look()) dwell = 0; } } else if (over !== false && over > H && !want && !crowding && !alone) { dwell += dt; if (dwell > .5) { dwell = 0; next(over - H); want = true; } } else dwell = Math.max(0, dwell - dt * 2); if (want && !crowding) look(); if (!crowding && hold > 7.5 && there()) look(); } // leave it long enough and whoever's got the other one looks first
    else { dwell = 0; if (!crowding) hold += dt; if (hold > (alone ? 2.5 : 3.2) && !crowding || over !== false && over > H && !alone && hold > (moved > .06 ? .5 : 1.4)) { const n = !alone && over !== false && over > H ? over - H : 0; next(n || 1); if (n) { want = true; moved = 0; } } } }
  let heldNow = false, crowding = false;
  // ---- press something
  function poke(h) { const kb = h.x === 0 && h.y === .42; if (!kb) { gaze.x = h.x; gaze.y = h.y; gaze.key = false; } else { gaze.key = true; home_(); } gaze.live = true; gaze.idle = 0; gaze.p = onto(gaze.x, gaze.y); const p = gaze.p, on = gaze.on = spot(p), S = snd(), o = hero(); script = null; alone = false;
    if (ph === 'feet') { if (pt > .8) toe(); return true; } if (ph === 'search') { want = true; if (there()) look(); return true; } if (tieing) { if (tieing.t > 1.2) tieing.t = Math.max(tieing.t, 1.6); return true; }
    if (on === 'line') { const k = near(p).k; if (k === H) { if (o.col < 0) look(); else sing(o); } else if (k > H) { next(k - H); want = true; } else sing(line[k]); return true; }
    if (on === 'clerk') { huff(); return true; } if (on === 'copper') { boil(); return true; } if (on === 'heap') { heapT = Math.max(heapT, .2); return true; } if (on === 'wall') { bounce = 1; for (const q of line) q.v += (rng() - .5) * 3; creak(); return true; }
    if (p.on === 'R') { if (eye.h > 260) { let b = -1, d = 160; for (let i = 0; i < N_; i++) { const q = hyp(G.W[i * 4] - p.x, G.W[i * 4 + 1] + 10 - p.y); if (q < d) { d = q; b = i; } } if (b >= 0) { const q = st[b].col < 0 && !st[b].busy ? see(b, G.ang[b] * Q8) : null; if (q) { plink(b, q.col & 1, q.col >> 1); flash(false); } } return true; }
      const m = who[turnFig], [x, y] = WAT(eye.i); if (Math.abs(p.x - x) < 46 && Math.abs(p.y - y - 22) < 66) { if (o.col < 0) look(); else { m.jig = T; if (S) { S.pop?.(); } } return true; } if (T - stray.t > 2.4) { stray.t = T; stray.at = [p.x, p.y, rng() < .5 ? 1 : -1]; stray.u.uK.value.z = rng() * 9; const S = snd(); if (S) [76, 73, 69, 66, 64].forEach((m, i) => strum(S, m, side() * (.4 + .1 * i), .2, i * .13)); } return true; } return true; }
  // a sock that's made its mind up can be played. The pattern's the tune
  function sing(o) { if (o.col < 0) return; o.pop = T; o.v += 2.2; const S = snd(); if (!S) return; const f = SOCKS[o.dye], sc = [57, 59, 61, 64, 66, 69, 71, 73]; let n = 0; for (let k = 0; k < 14; k++) { const j = 16 + k * 6; let m = 0, w = 0; for (let x = 4; x < 20; x++) if (f(x, j) !== 0) { m += x; w++; } if (w) strum(S, sc[Math.floor((m / w - 4) / 16 * 7.99)] + (o.col & 1 ? 7 : 0), -side() * .6, .34, n * .13); n++; } }
  function huff() { clerkAt.hot = 1; rumble(1); tally.n = tally.w = 0; tally.max = 0; clack(9, .05); }
  // ---- the heap's a heap. They slide about
  const under = (o, a, b) => { const c = Math.cos(o.r + o.dr), n = Math.sin(o.r + o.dr), vx = b.x - a.x, vy = b.y - a.y, L = vx * vx + vy * vy; for (const q of o.P) { const X = q[1] * o.flip * o.len, Y = q[2] * o.len, x = o.x + o.dx + X * c - Y * n, y = o.y + o.dy + X * n + Y * c, u = L > 1e-4 ? clamp(((x - a.x) * vx + (y - a.y) * vy) / L) : 0; if (hyp(x - a.x - vx * u, y - a.y - vy * u) < q[0] + 1.6) return true; } return false; };
  const shove = (o, x, y, k) => { if (T < o.cool || o.loose > .42 || o.t < 0) return; o.cool = T + 1.6; const d = Math.sign(o.x - 5) || 1, e = (o.loose * 7.3) % 1, far = (2 + 5 * e) * (.4 + .6 * k) * (C.calm ? .4 : 1); o.tx = clamp(o.tx + (x * .7 + d * .5) * far, -6, 6); o.ty = clamp(o.ty - (.25 + .4 * e) * far + y * far * .25, -4, 1.5); o.vr += (e - .5) * 9 * k; o.tr = clamp(o.tr - d * (.2 + .7 * e), -1.2, 1.2); if (e > .35) o.tf = o.tf ? 0 : 1; };
  const rumble = k => { if (T < rumble.t + 1.6) return; rumble.t = T; const c = C.calm ? .35 : 1; for (const o of heap) { const d = Math.abs(o.x - clerkAt.x), e = (o.loose * 13.7) % 1; if (d > 78 || e > .5 || o.t < 0) continue; o.hop = T + d / 110 + e * .08; o.hh = (e < .26 ? 11 + 34 * e : 2 + 2 * e) * k * c * (1 - d / 150); if (e < .3 || o.loose < .3) setTimeout_(d / 110 + .3, () => { o.cool = 0; const l = o.loose; o.loose = Math.min(l, .4); shove(o, o.x > clerkAt.x ? 1 : -1, .4, 1); o.loose = l; }); } };
  rumble.t = -9; let jobs_ = []; const setTimeout_ = (s, f) => jobs_.push([T + s, f]);
  function heave(dt, calm) { if (jobs_.length) { const q = jobs_.filter(j => j[0] <= T); jobs_ = jobs_.filter(j => j[0] > T); q.forEach(j => j[1]()); }
    const sc = uPile.value.x, on = gaze.on === 'heap' ? 1 : 0, gz = heave.g = mix(heave.g || 0, on, 1 - Math.exp(-dt * 8)), k = 1 - Math.exp(-dt * 7), a = pa.array, b = pb.array, c = pc.array, d = pd.array; let used = null;
    heap.forEach((o, n) => { let q = st[o.i]; if (q.busy && q.col < 0) { used ||= new Set(heap.map(z => z.i)); whose(o, used, sc); used.add(o.i); q = st[o.i]; }
      if (q.col >= 0) { if (o.at !== q.at) { o.dye = q.dye; o.col = q.col & 1; o.at = q.at; } o.w = 1 - .52 * smooth(2.2, 5.5, T - o.at); } else if (q.col < 0 && o.w > 0) { o.w = Math.max(0, o.w - dt / 1.1); if (!o.w) { o.tx *= .3; o.ty *= .3; o.tr *= .3; } }
      if (T > o.cool) { const z = Math.exp(-dt * .5); o.tx *= z; o.ty *= z; o.tr *= z; } o.dx += (o.tx - o.dx) * k; o.dy += (o.ty - o.dy) * k; o.f += (o.tf - o.f) * k; o.vr += ((o.tr - o.dr) * 60 - o.vr * 9) * dt; o.dr += o.vr * dt;
      const g = gz * Math.exp(-((o.x - gaze.p.x) ** 2 + (o.y - gaze.p.y) ** 2) / 70), e = T - o.at, hp = (T - o.hop) / (.34 + .02 * o.hh), up = hp > 0 && hp < 1 ? 4 * hp * (1 - hp) * o.hh : 0; let x = o.x + o.dx, y = o.y + o.dy + up + g * .9, r = o.r + o.dr + g * .07 * Math.sin(T * 6 + o.seed) + .012 * calm * Math.sin(T * .7 + o.seed * 3) + (up ? 1.5 * Math.sin(hp * 3.14) * (o.loose - .5) * Math.min(1, o.hh / 6) : 0), s = o.len * (1 + (e < 2 ? .17 * Math.exp(-e * 7) * Math.cos(e * 15) : 0)), z = up;
      const f = (T - o.fly) / .95; if (f < 1) { const t = clamp(f); x = mix(uPile.value.y, x, t); y = mix(uPile.value.z, y, t) + (46 + 20 * H1(o.seed)) * t * (1 - t) * 3.2; r += (1 - t) * (5 + o.seed); s *= smooth(-.02, .12, f); z = 3 * Math.sin(t * Math.PI); if (f < 0) s = 0; }
      const j = n * 4; a[j] = x; a[j + 1] = y; a[j + 2] = r; a[j + 3] = s; b[j] = o.dye; b[j + 1] = o.col; b[j + 2] = 0; b[j + 3] = o.w; c[j] = o.flip; c[j + 1] = o.seed; c[j + 2] = o.t; c[j + 3] = z; d[j] = o.l; d[j + 1] = o.b; d[j + 2] = o.f; }); pa.needsUpdate = pb.needsUpdate = pc.needsUpdate = pd.needsUpdate = true; }
  function boil() { lid = 0; const S = snd(); S?.bubble(9); let n = 0; for (let q = 0; q < 200 && n < 11; q++) { const o = heap[Math.floor(rng() * heap.length)], i = o.i; if (st[i].busy || T < o.fly + 1.2 || (o.t > .8 || o.t < 0) && q < 120 || st[i].col < 0 && q < 60) continue; if (st[i].col >= 0) { wash(i); C_[i * 4 + 2] = -99; } o.w = 0; o.dx = o.dy = o.dr = o.tx = o.ty = o.tr = 0; o.fly = T + .08 + n * .06; n++; } iC.needsUpdate = true; }
  function toe() { if (out_ > 0) { wig = 1; const S = snd(); S && strum(S, 73, 0, .3); return; } out_ = T; const S = snd(); S?.pop(); wig = 1; }
  let grab_ = false, out_ = 0, wig = 0, fx = 0, fy = 0;

  // ---- everything that moves
  function motion(dt, t, s) { SH.uT.value = T; const calm = C.calm ? .25 : 1, a = 1 / vL.value.z * vL.value.w || 1; if (tieing) { const q = tieing; q.t += dt; if (q.t > 2.1 && !q.col) { const [c, f] = pair(rng, G.folk[G.who[q.i]].foot.r, -G.folk[G.who[q.j]].foot.r); q.col = [c, f]; q.at = T; flash(true); ping(c, f); } if (q.t > 5) untie(); }
    // the line, with something hanging off it
    { const w = 9, d = runTo - run, acc = w * w * d - 2 * w * .92 * runV; runV += acc * dt; run += runV * dt; bounce *= Math.exp(-dt * 3); rope.material.uniforms.uRp.value.x = 2.2 * bounce * Math.sin(T * 17); let n = 0, m = 0; const hw = 1 / vL.value.z + 30;
      line.forEach((o, k) => { if (o.free?.home) { o.free.x += (X(k) - o.free.x) * Math.min(1, dt * 9); o.free.y *= Math.exp(-dt * 9); if (hyp(o.free.x - X(k), o.free.y) < .4) o.free = null; } const x0 = o.free ? o.free.x : X(k), y0 = (o.free ? o.free.y + LY + .0017 * X(k) ** 2 : LY + .0017 * x0 * x0 + rope.material.uniforms.uRp.value.x * Math.exp(-x0 * x0 * .0006)); o.v += (-acc * dt * .0032 * (o.free ? 0 : 1)) - (o.r * 30 + o.v * 2.1) * dt + (k === H && gaze.on === 'line' && o.col < 0 ? Math.sin(T * 9) * dt * 1.1 : 0); o.r += o.v * dt; const tr = o.r * 1.1 - o.v * .10; o.bv += ((tr - o.b) * 160 - o.bv * 13) * dt; o.b += o.bv * dt;
        if (Math.abs(x0) > hw || n >= NL) return; const dp = T - o.pop, z = 1 + (dp < 3 ? .16 * Math.exp(-dp * 6) * Math.cos(dp * 21) : 0), r = o.r  + .012 * calm * Math.sin(T * 1.3 + o.seed), L_ = SOCKL * z, F2 = o.top ? 1 : 0, len = F2 ? L_ : L_;
        // hung by the cuff, or by the toe
        const c = Math.cos(r), q = Math.sin(r); let ax, ay, rot; if (F2) { rot = r + Math.PI; const px = .372, py = -.352; ax = x0 - (Math.cos(rot) * px - Math.sin(rot) * py) * len; ay = y0 - (Math.sin(rot) * px + Math.cos(rot) * py) * len; } else { rot = r; ax = x0 - (-q * .36) * len; ay = y0 - (c * .36) * len; }
        hA.array.set([ax, ay, rot, len], n * 4); hB.array.set([o.dye, o.col, 0, 0], n * 4); hC.array.set([o.flip || 1, tieing && o.knot ? 0 : o.seed, F2 ? 0 : -o.b * 1.4, 0], n * 4); n++; pA.array.set([x0, y0 + .4, r * .5, 1.05], m * 4); m++; }); hg.instanceCount = n; pegs.geometry.instanceCount = m; hA.needsUpdate = hB.needsUpdate = hC.needsUpdate = pA.needsUpdate = true;
      while (H > 8 && line.length && line[0].gone !== 1 && X(0) < -hw - 40) { const o = line.shift(); if (o.i >= 0) { st[o.i].busy = 0; st[o.i].at = T - 20; } H--; run -= GAP; runTo -= GAP; }
      { const ks = line.findIndex(o => o.knot); bow.visible = ks >= 0; if (bow.visible) { const d = T - line[ks].pop, z = .62 * (1 + .5 * Math.exp(-d * 6) * Math.cos(d * 18)); bow.u.uO.value.set((X(ks) + X(ks + 1)) / 2 + 1.5, LY - 28.6 + .8 * Math.sin(T * 2.1) * Math.exp(-d * .6), z, 1); bow.pose(0, 0, T); } }
      const W_ = 1 / vL.value.z; wheels.forEach((g, i) => { const x = (i ? 1 : -1) * (W_ - 3); g.u.uO.value.set(x, 97.5, 1, 1); g.parts[0].r = [-run / 5.8, -run / 5.8]; g.pose(0, 0, T); }); }
    // the ones in the heap get swapped for fresh ones when you're not looking
    for (let i = 0; i < N_; i++) { const o = st[i]; if (o.col < 0 || o.busy) continue; if (!o.back) { if (T - o.at > 9 + (i * 7 % 13) * .6 && hyp(G.A[i * 4] - gaze.p.x, G.A[i * 4 + 1] - gaze.p.y) > 12) { o.back = T + .2; C_[i * 4 + 2] = o.back; iC.needsUpdate = true; } } else if (T >= o.back) wash(i); }
    heave(dt, calm);
    // the copper
    lid += dt; const lp = G.copper.parts.findIndex(p => p.n === 'lid'), L2 = copper.parts[lp]; const lk = lid < 1.6 ? Math.sin(clamp(lid / 1.6) * Math.PI) : 0; L2.d = [[0, -2 + 1.2 * Math.abs(Math.sin(T * 2.3)) * Math.max(0, Math.sin(T * .6)) + lk * 14], [0, 0]]; L2.r = [-.10 - lk * .7, 0]; copper.u.uO.value.set(...copperAt, 1); flames.u.uO.value.set(...copperAt, 1); copper.pose(0, 0, T, calm); flames.pose(0, 0, T, calm);
    // the clerk, and how he's taking it
    { const want_ = tally.n ? 20 * tally.w / (tally.n + 3.2) : 0, b0 = Math.floor(tally.show + .5); tally.show += clamp(want_ - tally.show, -dt * 26, dt * 9); const b1 = Math.floor(tally.show + .5); if (b1 !== b0) clack(1, .035); const g = tally.n < 3 ? 0 : tally.n < 14 || tally.show < 14 ? 1 : tally.n < 74 ? 2 : tally.n < 128 ? 3 : 4; tally.max = Math.max(tally.max || 0, g); clerkAt.hot = Math.max(0, clerkAt.hot - dt * .8); const tg = clerkAt.hot > 0 ? 3 : tally.max; const ps = tally.st; tally.st += clamp(tg - tally.st, -dt * 9, dt * 5); if (Math.ceil(ps) !== Math.ceil(tally.st)) { tally.at = T; if (tally.st > ps && Math.ceil(tally.st) >= 3 && ph === 'play') rumble(.8); }
      const c = clerkAt; clerk.u.uO.value.set(c.x, -.5, c.s, 1); clerk.pose(Math.max(0, tally.st), T - (tally.at || 0), T, calm); const P_ = clerk.u.uP.value, m = abs_; for (let i = 0; i < 20; i++) { const k = beads[i], on = clamp(tally.show - i, 0, 1), x = mix(98 - 3.2 - (19 - i) * 2.4, 34 + 3.0 + i * 2.4, on * on * (3 - 2 * on)), u = P_[m * 2], v_ = P_[m * 2 + 1]; P_[k * 2].set(u.x, u.y, u.z + u.x * x, 0); P_[k * 2 + 1].set(v_.x, v_.y, v_.z + v_.x * x, 0); } }
    // whoever's got the other one
    const o = hero(), h0 = near_(vR.value.w / vR.value.z || 1); if (tieing) { const [X_, Y_] = [0, 70000]; who.forEach((m, i) => { const d = tieing.t, bump = 76 + 10 * Math.exp(-d * 4) * Math.cos(d * 11), c = tieing.col; m.visible = true; m.u.uO.value.set(X_ + (i ? 1 : -1) * bump, Y_, 1, i ? -1 : 1); m.u.uK.value.set(st[i ? tieing.j : tieing.i].dye, c ? c[i] : -1, 0); m.pose(c ? 1 : 0, c ? T - tieing.at : 9, T, calm); }); eye.x = X_; eye.y = Y_ + 22; eye.h = Math.max(100, 150 * vR.value.z ** -1 * vR.value.w * 0 + 150 / (PR.z / PR.w)); eye.t = 1; }
    else { eye.t = Math.min(1, eye.t + dt / eye.d); if (crowding) { const n = clamp(sweep / 70), q = 1 - Math.exp(-dt * 3.4), big = G.rows * WY * .5 + 20, hT = Math.exp(mix(Math.log(430), Math.log(big), clamp(wave * .75 + n * .3))), aR = PR.z / PR.w, mx = Math.max(0, COLS * WX * .5 + 60 - eye.h * aR), my = Math.max(0, big - eye.h); eye.x += (clamp(wanted[0], -mx, mx) - eye.x) * q; eye.y += (clamp(wanted[1], -my, my) - eye.y) * q; eye.h = Math.exp(mix(Math.log(eye.h), Math.log(hT), 1 - Math.exp(-dt * 2.6))); eye.back = 1; }
      else { if (eye.back) { eye.back = 0; const i = eye.i; eye.i = -5; visit(i); } if (eye.from) { const u = eye.t, e = u * u * u * (u * (u * 6 - 15) + 10), [x, y] = lens(eye.i), lone_ = eye.i < 0; eye.x = mix(eye.from[0], x, lone_ ? smooth(.36, .5, u) : e); eye.y = mix(eye.from[1], y, lone_ ? smooth(.36, .5, u) : e); const up = lone_ ? 7.8 * Math.pow(Math.sin(Math.PI * Math.pow(u, .82)), 1.2) : clamp(Math.log(1 + eye.hop / 330), 0, 1.9) * clamp(1 - (eye.from[2] - 4.6) / 2.6) * Math.pow(Math.sin(Math.PI * u), 2); eye.h = Math.exp(mix(eye.from[2], Math.log(lone_ ? h0 * 1.18 : h0), e) + up); } }
      for (const m of who) { if (m.i < -1 || !m.visible) { m.visible = false; continue; } if (m !== who[turnFig] && eye.t >= 1 && !crowding) { m.visible = false; m.i = -9; continue; } const q = m.i < 0 ? { col: o && ph === 'feet' ? o.col : -1, at: o?.pop, dye: o?.dye } : st[m.i], on = q.col >= 0; m.u.uK.value.set(q.dye ?? 0, on ? q.col >> 1 : -1, m.i < 0 ? 0 : C_[m.i * 4 + 1]); const w = T - Math.max(q.at ?? -99, m.jig); m.pose(on ? 1 : 0, w, T, calm); if (T - m.jig < 1) m.u.uO.value.y = WAT(m.i)[1] + 14 * Math.abs(Math.sin((T - m.jig) * Math.PI * 2)) * (1 - (T - m.jig)); else m.u.uO.value.y = WAT(m.i)[1]; } }
    hide.value[0] = who[0].visible ? who[0].i : -1; hide.value[1] = who[1].visible ? who[1].i : -1; hide.value[2] = -1; uBig.value = 1 + 1.3 * smooth(420, 1600, eye.h); uDim.value = .74 * smooth(230, 620, eye.h); crowd.visible = theirs.visible = eye.y > -30000 && eye.y < 30000 && eye.h < 60000;
    // a sock that's come off somebody
    { const q = (T - stray.t) / 2.4; stray.visible = q < 1; if (q < 1) { const h = eye.h * 1.25, a = PR.z / PR.w, d = stray.at[2], u = q * 2 - 1; stray.u.uO.value.set(stray.at[0] + d * u * h * (a + .3), stray.at[1] - eye.h * .5 * u * Math.abs(u) + eye.h * .12 * (1 - u * u), eye.h / 94, 1); stray.parts[0].r = [-d * q * 9, 0]; stray.pose(0, 0, T); } }
    // your feet
    if (ph === 'feet') { const ps = feet.parts, id = n => ps[ps.findIndex(p => p.n === n)], px = gaze.p.on ? clamp(gaze.p.x / 40, -1, 1) : gaze.x, py = gaze.p.on === 'L' ? clamp((gaze.p.y - 50) / 50, -1, 1) : 0, k = 1 - Math.exp(-dt * 7), au = alone || gaze.idle > 3; fx += ((au ? .5 * Math.sin(T * 1.6) * smooth(.8, 2, pt) : px) - fx) * k; fy += ((au ? .4 * Math.sin(T * 2.3) : py) - fy) * k; id('r').r = [-.26 * fx, 0]; id('l').r = [-.12 * fx, 0]; id('r').d = [[0, 3 * fy], [0, 0]]; for (let i = 0; i < 5; i++) id('t' + i).r = [(.10 + .05 * i) * -fx + .10 * Math.sin(T * 9 - i) * wig, 0]; wig *= Math.exp(-dt * 1.6); const hole = out_ > 0; id('hole').only = hole ? 0 : 5; id('big').only = hole ? 0 : 5; id('big').r = [.12 * Math.sin(T * 8) * wig - .1 * fx, 0]; const pk = hole ? Math.min(1, (T - out_) * 9) : 0; id('big').d = [[0, -5 * (1 - pk) + 1.4 * wig * Math.sin(T * 11)], [0, 0]]; feet.u.uO.value.set(0, 22, 1.02, 1); feet.pose(0, 0, T, calm); }
    punch *= Math.exp(-dt * 7); UN.uChk.value.x = chk; }

  function stage(dt, t) { clock += dt; if (ph !== 'play') pt += dt; if (ph === 'feet') { if (!out_ && pt > 3.4) toe(); if (pt > 3.4 && gaze.idle > 1.6 && pt > 8.2 || pt > 15) leave(); } if (clock > 200) leave(); }
  const leave = () => { if (gone) return; gone = true; const [x, y] = ph === 'feet' ? off(11, 86) : [0, 0]; C.go(null, { x: x * .5 + .5, y: y * .5 + .5 }); };
  // ---- drawing it
  let drawn = false; const CC = new THREE.Color();
  function sheet_() { drawn = true; const s = new THREE.Scene(), vw = v(V4()), m = doll(s, null, vw, 0), n = uGrid.value.x, rows = uGrid.value.y, auto = gl.autoClear; m.u.uBare.value = 1; m.visible = true; gl.setRenderTarget(atlas); gl.setClearColor(0, 0); gl.clear(true, false, false); gl.autoClear = false; vw.value.set(0, 0, 1, 1);
    const sx = CELL[0], sy = CELL[1], kx = atlas.width / (n * sx); vw.value.set(n * sx / 2, rows * sy / 2, 2 / (n * sx), 2 / (rows * sy)); for (let k = 0; k < nF * 2; k++) { const f = k >> 1, g = G.folk[f]; m.geometry = geoms[f]; m.parts = g.parts; m.pose(k & 1, 9, 0, 0); m.u.uO.value.set((k % n) * sx - CELL[2], Math.floor(k / n) * sy - CELL[3], 1, 1); if (k === nF * 2 - 1) atlas.texture.generateMipmaps = true; else atlas.texture.generateMipmaps = false; atlas.scissorTest = true; atlas.scissor.set((k % n) * sx * kx, Math.floor(k / n) * sy * kx, sx * kx, sy * kx); gl.setRenderTarget(atlas); gl.render(s, cam); const P_ = m.u.uP.value, q = g.foot, A_ = P_[q.part * 2], B2 = P_[q.part * 2 + 1]; ft[k].set(A_.x * q.x + A_.y * q.y + A_.z, B2.x * q.x + B2.y * q.y + B2.z, q.r + Math.atan2(B2.x, A_.x), q.len * q.flip); if (!A_.x && !A_.y) ft[k].w = 0; }
    atlas.scissorTest = false; gl.autoClear = auto; }
  function shoot() { const was = gl.getRenderTarget(); if (!drawn) sheet_(); for (const [t, P] of [[tL, PL], [tR, PR]]) { const w = Math.max(4, Math.round(P.z * UN.uDp.value)), h = Math.max(4, Math.round(P.w * UN.uDp.value)); if (t.width !== w || t.height !== h) t.setSize(w, h); } gl.setClearColor(0, 1); gl.setRenderTarget(tL); gl.render(SL_, cam); gl.setRenderTarget(tR); gl.render(SR_, cam); gl.setClearColor(0, 0); gl.setRenderTarget(was); }
  const stub = R.add(new THREE.PlaneGeometry(.001, .001), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'void main(){gl_Position=vec4(2.,2.,2.,1.);}', fragmentShader: 'layout(location=0) out vec4 a;layout(location=1) out vec4 b;layout(location=2) out vec4 c;void main(){a=b=c=vec4(0.);discard;}' })); stub.frustumCulled = false; stub.onBeforeRender = shoot;
  function frame() { lay(); const aL = PL.z / PL.w, aR = PR.z / PR.w; let hh = Math.max(50, 41 / aL), hw = hh * aL, z = 1 + .035 * punch; vL.value.set(0, hh, z / hw, z / hh); const h = eye.h / (1 + .06 * punch); vR.value.set(eye.x, eye.y, 1 / (h * aR), 1 / h); uZ.value.set(eye.x, eye.y, Math.log2(eye.h / 92), aR);
    const sc = Math.max(1, (hw + 3) / X0); uB.value.set(hw + 6, sc); stack(hw); uPile.value.set(sc, copperAt[0], copperAt[1] + 42 * copperAt[2]); copperAt[0] = hw - 16.5 - (hw > 60 ? 6 : 0); const cs = clamp(.29 + (hw - 42) * .004, .27, .40); clerkAt.s = cs; clerkAt.x = -hw + 32 * cs;
    // how far away they are
    const close = ph === 'play' || ph === 'search' || ph === 'feet' ? (tieing || crowding ? 0 : smooth(.80, .97, eye.t) * smooth(200, 120, eye.h)) : 0; if (close > 0 && eye.i !== -2) letter(eye.i < 0 ? '5 FEET' : farOf(eye.i)); plate.visible = close > .01 && !!words_; const fit = Math.min(1, .86 * PR.z / (plateW / 72 * 25)), H_ = 25 * fit, W_ = plateW / 72 * H_; uW.value = plateW / 1024; uR.value.set(-W_ / PR.z, -1 + 2 * (13 + H_ * .5 * (1 - close)) / PR.w, 2 * W_ / PR.z, 2 * H_ * close / PR.w); }
  const far = {}; let farN = 0; const farOf = i => { if (far[i]) return far[i]; const nm = G.names[G.who[i]], f = FAR.find(q => q[0] === nm); farN++; return far[i] = f ? f[1] : FAR[Math.min(FAR.length - 1, 3 + Math.floor(rng() * 8))][1]; };

  lay(); stack(Math.max(50, 41 * PL.w / PL.z) * PL.z / PL.w);
  return { own: true, show: 9999, G, st, tag_: plate, heap_: () => heap, line: () => line, tally, eye, see, pair, gaze, UN, get ph() { return ph; }, state: () => ({ ph, pt, H, looks, waves, tied, clock, alone, crowding, h: eye.h, i: eye.i, t: eye.t, show: tally.show, n: tally.n, w: tally.w, st: tally.st, on: gaze.on, script: script?.k, want, hold }), look, next, search, tie: () => tie(H, H + 1), boil, huff, toe,
    enter() { const n = R.visits_ || 1; flipped = n > 1; for (let i = 0; i < N_; i++) { st[i].busy = 0; wash(i); C_.set([H1(i + 3) < .5 ? 1 : -1, H1(i) * 9, -99, -99], i * 4); } iC.needsUpdate = true; line = []; rumble.t = -9; jobs_ = []; heapFor = 0; run = runTo = runV = 0; H = 0; looks = waves = tied = 0; ph = 'play'; pt = clock = 0; lone = gone = false; want = false; hold = 0; tieing = null; out_ = 0; wig = 0; tally.n = tally.w = tally.show = tally.st = tally.max = 0; Object.assign(gaze, { x: C.steer?.px ?? 0, y: .1, live: false, key: false, idle: 9, show: 0 }); lastX = C.steer?.px ?? 0; lastY = C.steer?.py ?? 0; moves = 0; script = null; crowding = false; heapT = sweep = wave = 0; home.visible = true; floor_.visible = false; uFloor.value = 0; T = 0; seenAt = -9; for (const m of who) { m.visible = false; m.i = -9; }
      CAST = FAR.map(q => q[0]); if (n > 1) for (let i = CAST.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [CAST[i], CAST[j]] = [CAST[j], CAST[i]]; } for (let k = 0; k < 4; k++) { const o = hang(pick(CAST[k])); if (k < 2) o.top = false; } eye.i = -9; [eye.x, eye.y] = lens(line[0].i); eye.h = 900; visit(line[0].i, 1.5); frame(); },
    step(dt, hero_, t, s) { T += dt; heldNow = !!s.held; const p0 = heldNow && !grab_; if (p0) { gaze.p = onto(s.px, s.py); const k = near(gaze.p); if (k && spot(gaze.p) === 'line' && line[k.k].col < 0 && ph === 'play' && !tieing) grab = { k: k.k, x: gaze.p.x, y: gaze.p.y }; } grab_ = heldNow; eyes(dt, s, t); react(dt, t); motion(dt, t, s); stage(dt, t); },
    view(c, dt) { frame(); c.position.set(0, 0, 10); c.quaternion.identity(); c.fov = 40; }, touch: () => [], hand: () => gaze.on === 'line' || gaze.on === 'clerk' || gaze.on === 'copper' || gaze.on === 'heap' || gaze.p.on === 'R', poke };
}
// ---- a slow waltz on a zither, for a wash-house in Vienna
const CH = [[45, 57, 61, 64], [45, 57, 61, 64], [50, 57, 62, 66], [40, 56, 59, 64], [42, 57, 61, 66], [47, 59, 62, 66], [40, 56, 62, 64], [45, 57, 61, 64], [38, 57, 62, 66], [45, 57, 61, 64], [47, 57, 62, 66], [40, 56, 59, 64], [41, 57, 60, 65], [38, 57, 62, 66], [40, 56, 62, 64], [45, 57, 61, 64]];
const TUNE = [[73, 4], [71, 2], [69, 6], [66, 4], [69, 2], [68, 6], [69, 2], [71, 2], [73, 2], [74, 4], [71, 2], [68, 2], [71, 2], [76, 2], [73, 6], [78, 4], [76, 2], [73, 4], [69, 2], [71, 2], [73, 2], [74, 2], [71, 6], [72, 4], [69, 2], [66, 2], [69, 2], [74, 2], [73, 2], [71, 2], [68, 2], [69, 6]];
const BARS = (() => { const o = []; let t = 0; for (const [n, l] of TUNE) { o.push([t, n, l]); t += l; } return { o, len: t }; })();
// Two fiddles, one in each ear. When one goes up the other has to come down
export const band = { bpm: 96, level: 3, beats: 6, wet: .34, cast: { pluck: 'pizz', hand: 'pizz', organ: 'strings' }, players: ['violin', 'cello'], scale: [57, 59, 61, 62, 64, 66, 69, 71, 73, 74, 76, 78, 81], tune(S, t, e, bar, s) { const c = CH[bar % 16], k = (bar % 16) * 6 + e, hum = bar % 32 >= 16, h = () => (Math.random() - .5) * .012; if (e === 0) S.pluck(c[0], t, .34); else if (e === 2 || e === 4) { S.pluck(c[1], t + h(), .13); S.pluck(c[2], t + .012 + h(), .12); S.pluck(c[3], t + .024 + h(), .12); }
  if (bar < 2) return; for (const [a, n, l] of BARS.o) if (a === k) { const d = e === 0 ? 0 : h() + .01, o = { attack: .05, release: .16, vib: 13 }; S.play('violin', n, t + d, l * s * .97, .27, { ...o, pan: -.65, from: l > 3 && Math.random() < .3 ? -1 : 0, slide: .11 }); if (hum) { let q = 0, w = 142 - n; for (const x of c.slice(1)) for (const u of [0, 12]) if (Math.abs(x + u - w) < Math.abs(q - w) && x + u !== n) q = x + u; S.play('violin', q, t + d + .015, l * s * .97, .22, { ...o, pan: .65 }); } } if (hum && e === 0) S.play('cello', c[0] > 45 ? c[0] - 12 : c[0], t, s * 5.7, .14, { attack: .15, release: .3 }); } };
export const print = [0x1b2547, 0xc42d58, 0x74c3a4, 0xeba79d, 0xf8eed8];
export const says = [["Somebody's got the other one."], ["Try not to look."]];
