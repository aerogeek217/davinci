// The stonemason's yard: mouldings, columns, capitals, niches, coffers,
// balustrades, tracery, houses, candles. All real geometry, all measured in the
// same rough units (a wing is about 15 across).
import * as THREE from './lib/three.module.js';
import { Build, V, rnd, curve } from './build.js';
const PI = Math.PI, TAU = PI * 2;
export const at = (x, y, z, ry = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), typeof s === 'number' ? V(s, s, s) : s);
export const mat = (p, e, s = 1) => new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(e || new THREE.Euler()), typeof s === 'number' ? V(s, s, s) : s);

// Draw a moulding profile [[out, up], ...] along a path. Corners in the profile stay sharp.
// side(p,i) gives the outward direction.
Build.prototype.sweep = function (path, prof, out, kind, { up = V(0, 1, 0), closed = false } = {}) {
  this.as(kind ?? this.kind); const O = path.map((p, i) => out(p, i).clone()), UP = path.map((p, i) => typeof up === 'function' ? up(p, i) : up); let len = 0;
  for (let j = 0; j < prof.length - 1; j++) {
    const a = prof[j], b = prof[j + 1], b0 = this.count, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; let u = 0; if (l < 1e-5) continue;
    for (let i = 0; i < path.length; i++) { if (i) u += path[i].distanceTo(path[i - 1]); const n = O[i].clone().multiplyScalar(dy / l).addScaledVector(UP[i], -dx / l).normalize(); for (const q of [a, b]) this.v(path[i].clone().addScaledVector(O[i], q[0]).addScaledVector(UP[i], q[1]), n, u, len + (q === b ? l : 0)); }
    for (let i = 0; i < path.length - 1; i++) { const k = b0 + i * 2; this.i.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } len += l;
  } return this;
};
const arc = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
// classical profiles, unit height, out in the same units
export const CORNICE = [[0, 0], [.10, 0], [.10, .08], ...arc(.10, .20, .12, -PI / 2, 0, 5), [.24, .20], [.24, .27], [.30, .27], [.30, .40], [.62, .44], [.62, .62], ...arc(.62, .78, .16, -PI / 2, 0, 5), [.82, .78], [.82, .90], [.86, .90], [.86, 1], [0, 1]];
export const BASE = [[0, 0], [.32, 0], [.32, .34], ...arc(.24, .46, .12, -PI / 2, PI / 2, 6), [.16, .60], ...arc(.20, .70, .08, PI * 1.5, PI, 4).map(p => [p[0] - .02, p[1]]), ...arc(.06, .88, .09, -PI / 2, PI / 2, 5), [0, 1]];
export const ARCHI = [[0, 0], [.10, 0], [.10, .28], [.16, .28], [.16, .58], [.22, .58], [.22, .84], ...arc(.22, .90, .07, -PI / 2, PI / 2, 4), [0, 1]];

Build.prototype.leaf = function (M, h, w, curl = .5, kind = 18, nu = 6, nv = 9) { // one acanthus leaf
  const f = (u, v) => { const s = (u - .5) * 2, lob = 1 - .16 * Math.abs(Math.sin(v * PI * 4)) * Math.abs(s), ww = w * (.35 + 1.25 * Math.sin(Math.min(1, v * 1.05) * PI * .62 + .35) - .72 * v * v) * lob, th = Math.max(0, v - .55) / .45, z = .10 * h * Math.sin(v * PI * .5) + curl * h * th * th * .55 - .22 * w * s * s, y = h * (v < .8 ? v : .8 + .2 * Math.sin((v - .8) / .2 * 2.4) * .55); return V(s * ww * .5, y, z + .05 * w * Math.cos(s * PI * 3)).applyMatrix4(M); };
  this.kind = kind; this.sheet(f, nu, nv); return this;
};
// A fluted Corinthian column, foot to abacus. r at the bottom, h in all.
Build.prototype.column = function (x, z, h, r, { y = 0, flutes = 20, kind = 18, q = 1, gilt = 0 } = {}) {
  const hb = r * 1.0, hc = r * 2.5, hs = h - hb - hc, M = at(x, y, z), s = Math.round(flutes * 4 * q) || 20;
  this.box(V(x, y + hb * .18, z), V(r * 2.75, hb * .36, r * 2.75), kind);
  this.lathe([[r * 1.30, hb * .36], ...arc(r * 1.18, hb * .50, r * .15, -PI / 2, PI / 2, 5), [r * 1.12, hb * .66], [r * 1.06, hb * .72], [r * 1.08, hb * .78], ...arc(r * 1.06, hb * .87, r * .09, -PI / 2, PI / 2, 4), [r, hb]], Math.max(16, s >> 1), M, kind);
  const pr = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pr.push([r * (1 - .15 * Math.pow(t, 1.9)) * (t < .02 || t > .985 ? 1.05 : 1), hb + t * hs]); }
  this.lathe(pr, s, M, kind, flutes && q > .4 ? (a, yy, rr) => { const t = (yy - hb) / hs; if (t < .035 || t > .965) return 0; const k = Math.abs(Math.sin(a * flutes / 2)); return -rr * .075 * Math.pow(k, .8) * Math.min(1, (t - .035) * 40, (.965 - t) * 40); } : null);
  const r1 = r * .85, y0 = hb + hs; const ck = gilt ? 31 : kind;
  this.lathe([[r1 * 1.10, y0 - r * .10], ...arc(r1 * 1.04, y0, r * .10, -PI / 2, PI / 2, 4), [r1 * .95, y0 + r * .12], [r1 * 1.0, y0 + hc * .55], [r1 * 1.42, y0 + hc * .86]], 24, M, kind);
  for (let k = 0; k < 2; k++) for (let i = 0; i < 8; i++) { const a = (i + k * .5) / 8 * TAU; this.leaf(new THREE.Matrix4().makeTranslation(x, y + y0 + hc * .02, z).multiply(new THREE.Matrix4().makeRotationY(a)).multiply(new THREE.Matrix4().makeTranslation(0, 0, r1 * (.98 + k * .04))), hc * (.42 + k * .30), r1 * .92, .62, ck, q > .7 ? 6 : 4, q > .7 ? 9 : 6); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + PI / 4; for (const sd of [-1, 1]) { const P = [], n = 26; for (let j = 0; j <= n; j++) { const t = j / n, sp = t < .45 ? 0 : (t - .45) / .55, an = sp * TAU * 1.35, rr = r * .30 * (1 - sp * .78); const u = t < .45 ? .55 + t * 1.55 : 1.25 + (Math.sin(an) * rr) / r, v = t < .45 ? hc * (.34 + t * 1.08) : hc * .826 - r * .30 + Math.cos(an) * rr; P.push(V(Math.sin(a + sd * (.34 - .28 * Math.min(1, t * 2))) * u * r, v, Math.cos(a + sd * (.34 - .28 * Math.min(1, t * 2))) * u * r).add(V(x, y + y0, z))); } this.as(ck).tube(P, t => r * .075 * (1 - .45 * t), { seg: 6 }); } }
  // abacus with its hollow sides
  { const n = 40, ring = k => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * TAU + PI / 4, c = Math.cos(a), sn = Math.sin(a), sq = 1 / Math.max(Math.abs(c), Math.abs(sn)); const m = Math.min(sq, 1.30) * (1 - .15 * (1.30 - Math.min(sq, 1.30)) / .30) * r * 1.16 * k; return V(x + c * m, 0, z + sn * m); }); const b0 = y + y0 + hc * .86; const o = (p) => V(p.x - x, 0, p.z - z).normalize(); this.sweep(ring(1).map(p => p.setY(b0)), [[-r * .3, 0], [0, 0], [r * .04, hc * .06], [r * .10, hc * .08], [r * .10, hc * .14], [-r * 1.5, hc * .14]], o, kind); for (let i = 0; i < 4; i++) { const a = i * PI / 2; this.geo(new THREE.SphereGeometry(r * .16, 8, 6), new THREE.Matrix4().makeTranslation(x + Math.sin(a) * r * 1.14, b0 + hc * .06, z + Math.cos(a) * r * 1.14), ck); } }
  return this;
};
Build.prototype.baluster = function (M, h, r, kind = 18, seg = 10) { return this.lathe([[r * 1.0, 0], [r * 1.0, .06], [r * .62, .09], [r * .55, .15], [r * .98, .30], [r * 1.0, .38], [r * .70, .52], [r * .46, .72], [r * .44, .82], [r * .66, .86], [r * .50, .90], [r * 1.0, .94], [r * 1.0, 1]].map(p => [p[0], p[1] * h]), seg, M, kind); };
// Niche with a scallop shell, facing +z before M
Build.prototype.niche = function (M, w, h, d, kind = 38, q = 1) {
  const R = w / 2, T = (x, y, z) => V(x, y, z).applyMatrix4(M); const nb = Math.round(22 * q);
  this.as(kind).sheet((u, v) => { const a = PI - u * PI; return T(Math.cos(a) * R, v * (h - R), -Math.sin(a) * d); }, nb, 8);
  this.as(18).sheet((u, v) => { const a = PI - u * PI, e = v * PI / 2, k = 11, fl = 1 - .13 * Math.pow(Math.abs(Math.cos(u * PI * k)), .7) * Math.pow(1 - v, .5) * Math.min(1, v * 9 + .1) * Math.min(1, Math.sin(a) * 5); return T(Math.cos(a) * R * Math.cos(e) * fl, h - R + Math.sin(e) * R * fl, -Math.sin(a) * d * Math.cos(e) * fl); }, Math.round(88 * q), 12);
  const P = [], O = [], X = T(1, 0, 0).sub(T(0, 0, 0)).normalize(), Y = T(0, 1, 0).sub(T(0, 0, 0)).normalize(), Z = T(0, 0, 1).sub(T(0, 0, 0)).normalize();
  for (let i = 0; i <= 4; i++) { P.push(T(-R, (h - R) * i / 4, 0)); O.push(X.clone().negate()); } for (let i = 1; i < 20; i++) { const a = PI - i / 20 * PI; P.push(T(Math.cos(a) * R, h - R + Math.sin(a) * R, 0)); O.push(X.clone().multiplyScalar(Math.cos(a)).addScaledVector(Y, Math.sin(a))); } for (let i = 4; i >= 0; i--) { P.push(T(R, (h - R) * i / 4, 0)); O.push(X.clone()); }
  this.sweep(P, ARCHI.map(p => [p[1] * w * .20, p[0] * w * .5]), (p, i) => O[i], 18, { up: Z });
  this.box(T(0, -w * .04, -d * .3), V(w * 1.5, w * .10, d * 1.6).applyMatrix4(new THREE.Matrix4().extractRotation(M)).set(...(Math.abs(Z.z) > .5 ? [w * 1.5, w * .10, d * 1.7] : [d * 1.7, w * .10, w * 1.5])), 18); return this;
};
// Coffered barrel vault: real recesses, each with a gilded rose. Axis along z.
Build.prototype.coffers = function (cx, cy, z0, R, L, nA, nZ, { q = 1, gilt = 1 } = {}) {
  const P = (a, z, r) => V(cx - Math.cos(a) * r, cy + Math.sin(a) * r, z), step = [[0, 0], [.13, 0], [.13, .16], [.20, .16], [.20, .34], [.27, .34], [.27, .52]];
  const da = PI / nA, dz = L / nZ;
  for (let i = 0; i < nA; i++) for (let j = 0; j < nZ; j++) {
    const a0 = i * da, zc = z0 - j * dz; const pt = (u, v, dep) => P(a0 + u * da, zc - v * dz, R + dep * R * .10); this.as(22);
    for (let s = 0; s < step.length - 1; s++) for (let e = 0; e < 4; e++) { const [i0, d0] = step[s], [i1, d1] = step[s + 1]; const nn = 5; const ed = (t, k, d) => { const u = k + (1 - 2 * k) * t; return e === 0 ? pt(u, k, d) : e === 1 ? pt(1 - k, u, d) : e === 2 ? pt(1 - u, 1 - k, d) : pt(k, 1 - u, d); }; const b = this.count; const dp = (d0 + d1) / 2; for (let k = 0; k <= nn; k++) { const p0 = ed(k / nn, i0, d0), p1 = ed(k / nn, i1, d1), t = ed(Math.min(1, k / nn + .1), i0, d0).sub(ed(Math.max(0, k / nn - .1), i0, d0)); const n = V().crossVectors(p1.clone().sub(p0), t).normalize(); this.v(p0, n, dp, 0); this.v(p1, n, dp, 0); } for (let k = 0; k < nn; k++) { const o = b + k * 2; this.i.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } }
    this.sheet((u, v) => pt(.27 + .46 * u, .27 + .46 * v, .52), 3, 3);
    { const c = pt(.5, .5, .5), n = P(a0 + da / 2, zc - dz / 2, R - 1).sub(P(a0 + da / 2, zc - dz / 2, R)).normalize(), M = new THREE.Matrix4().compose(c, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), n), V(1, 1, 1)), rr = Math.min(da * R, dz) * .19; const g = q > .6 ? 36 : 18; this.lathe([[0, rr * .5], [rr * .25, rr * .45], [rr * .32, rr * .22], [rr * .6, rr * .34], [rr * 1.0, rr * .10], [rr * 1.02, 0]], g, M, gilt ? 31 : 18, (a, y, r) => r > rr * .4 ? r * .16 * Math.cos(a * 6) : 0); }
  } return this;
};
// A Gothic window's stone lace, in the plane x = X
Build.prototype.tracery = function (X, zc, w, y0, top, r = .4, kind = 18, q = 1) {
  const T = (y, z) => V(X, y, zc + z), half = (hw, sp, R, zz, y1, rr) => { const A0 = Math.acos((R - hw) / R), P = [], n = 14; for (let s of [-1, 1]) { const Q = []; for (let j = 0; j <= 8; j++) Q.push(T(y1 + (sp - y1) * j / 8, zz + s * hw)); for (let j = 1; j <= n; j++) { const a = A0 * j / n; Q.push(T(sp + Math.sin(a) * R, zz + s * (Math.cos(a) * R - (R - hw)))); } this.as(kind).tube(Q, rr, { seg: q > .6 ? 8 : 6 }); } };
  const spr = top - w * 1.75, R = w * 2.05; half(w, spr, R, 0, y0, r * 1.5); half(w + r * 2.4, spr, R + r * 2.4, 0, y0 - 1, r * 1.1);
  const hw = w / 2, sp2 = spr - w * .55; for (const s of [-1, 1]) half(hw * .97, sp2, hw * 2.0, s * hw, y0, r * .62);
  const ring = (y, z, rr, th) => this.as(kind).tube(Array.from({ length: 37 }, (_, i) => T(y + Math.sin(i / 36 * TAU) * rr, z + Math.cos(i / 36 * TAU) * rr)), th, { seg: q > .6 ? 7 : 5, cap: false });
  const cy = spr + w * .62; ring(cy, 0, w * .50, r * .66); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + PI / 6; ring(cy + Math.sin(a) * w * .27, Math.cos(a) * w * .27, w * .165, r * .34); } ring(cy, 0, w * .11, r * .3);
  this.box(V(X, y0 - .8, zc), V(2.6, .7, w * 2.5), kind); this.box(V(X, y0 - 1.6, zc), V(2.0, 1.0, w * 2.35), kind); return this;
};
// House with eaves, tiles, chimney. About 1 wide; sheets carry window coordinates.
export function house(v = 0, q = 1) {
  const b = new Build(); const R = i => rnd(i * 3.7 + v * 19.1), w = .5 + .10 * R(1), d = .62 + .26 * R(2), st = 2 + Math.floor(R(3) * 3), h = st * .42, rise = .26 + .20 * R(4), hip = R(5) > .5, part = 1 + v;
  const nx = 2, nz = 3; const wl = (a, c, nu) => { b.kind = 32; const k = b.count, n = V(c.z - a.z, 0, a.x - c.x).normalize(), N = 6; for (let i = 0; i <= N; i++) for (let j = 0; j <= 6; j++) { const t = i / N, y = j / 6 * h, bat = .035 * Math.pow(1 - j / 6, 2); b.v(a.clone().lerp(c, t).addScaledVector(n, bat).setY(y), n, t * nu, y / .42, 0); } for (let i = 0; i < N; i++) for (let j = 0; j < 6; j++) { const o = k + i * 7 + j; b.i.push(o, o + 7, o + 1, o + 1, o + 7, o + 8); } };
  b.as(32); b.part = part; const c = [V(-w, 0, d), V(w, 0, d), V(w, 0, -d), V(-w, 0, -d)]; wl(c[0], c[1], nx); wl(c[1], c[2], nz); wl(c[2], c[3], nx); wl(c[3], c[0], nz);
  const ov = .085, hr = hip ? w * .9 : -.02, rw = w + ov, rd = d + ov, y0 = h - .02, y1 = h + rise * (w + ov) / .5; const rf = (A, B, C, D, len) => { b.as(23); b.sheet((u, t) => { const p = A.clone().lerp(B, u).lerp(D.clone().lerp(C, u), t); p.y -= .035 * Math.sin(t * PI) + .02 * Math.sin(u * PI); return p; }, 6, 6); const k = b.t; for (let i = k.length - 49 * 2; i < k.length; i += 2) { k[i] *= len * 2.2; k[i + 1] *= 3.6; } };
  const e = hip ? hr : -ov * .1; const r0 = V(0, y1, rd - e), r1 = V(0, y1, -rd + e); rf(V(rw, y0, rd), V(rw, y0, -rd), r1, r0, d * 2); rf(V(-rw, y0, -rd), V(-rw, y0, rd), r0, r1, d * 2);
  if (hip) { rf(V(-rw, y0, rd), V(rw, y0, rd), r0, r0, w * 2); rf(V(rw, y0, -rd), V(-rw, y0, -rd), r1, r1, w * 2); } else for (const s of [-1, 1]) { b.as(32); b.part = part; const k = b.count, n = V(0, 0, s); b.v(V(-w, h - .02, s * d), n, 0, st); b.v(V(w, h - .02, s * d), n, 2, st); b.v(V(0, y1 - .03, s * d), n, 1, st + .5); b.i.push(k, k + 1, k + 2); }
  // eaves board, ridge, chimney with its little roof
  b.sweep([V(-rw, y0, rd), V(rw, y0, rd), V(rw, y0, -rd), V(-rw, y0, -rd), V(-rw, y0, rd)], [[0, 0], [0, -.04], [-.09, -.07]], (p, i) => V(Math.sign(p.x), 0, Math.sign(p.z)).multiplyScalar(.8), 1); b.as(23).rod(r0, r1, .035, { seg: 6 });
  const cx = w * .45, cz = d * (.6 * R(6) - .3), ch = y1 + .16; b.box(V(cx, ch - .16, cz), V(.14, .42, .16), 32); b.box(V(cx, ch + .06, cz), V(.19, .035, .21), 23); for (const s of [-1, 1]) b.box(V(cx + s * .05, ch + .10, cz), V(.03, .06, .14), 32); b.geo(new THREE.CylinderGeometry(.012, .15, .10, 4).rotateY(PI / 4), new THREE.Matrix4().makeTranslation(cx, ch + .17, cz), 23);
  if (R(7) > .5) { const lw = w * .55, lh = h * .5, x0 = w + lw * .5; b.box(V(x0, lh / 2, 0), V(lw, lh, d * 1.1), 32); rf(V(w + lw + .05, lh - .03, d * .62), V(w + lw + .05, lh - .03, -d * .62), V(w - .01, lh + .20, -d * .62), V(w - .01, lh + .20, d * .62), d); }
  return b.done();
}
// wax with real drips
export const flameProfile = (() => { const p = []; for (let i = 0; i <= 26; i++) { const t = i / 26; p.push([Math.max(.001, Math.pow(Math.sin(Math.pow(t, .62) * PI), .9) * .5 * (1 - t * .35)), t * 2.9]); } return p; })();
export function candle(b, f, x, y0, z, h, r, { seg = 72, rows = 60, flame = 1.15 } = {}) {
  const seed = x * 3.1 + z, prof = []; for (let i = 0; i <= rows; i++) { const t = i / rows; prof.push([r * (1 + .05 * Math.sin(t * 9)) * (t > .985 ? .93 : 1), t * h]); } prof.push([r * .72, h - r * .22], [.01, h - r * .34]);
  b.lathe(prof, seg, at(x, y0, z), 5, (a, y, rr) => { if (rr < r * .8) return 0; const k = (a / TAU + 1) * 15, id = Math.floor(k) % 15, ff = Math.abs(k % 1 - .5) * 2, len = (.12 + .8 * rnd(id * 7 + seed)) * h, y1 = h - len; let d = 0; if (y > y1) d = r * .17 * Math.max(0, 1 - ff * ff * 1.5) * (.6 + .5 * rnd(id + seed)); const bl = Math.hypot((y - y1) / (r * .30), ff * 1.1); if (bl < 1) d = Math.max(d, r * .27 * Math.sqrt(1 - bl * bl)); if (y < r * .9) d += r * .42 * Math.pow(1 - y / (r * .9), 2) * (.6 + .6 * rnd(id * 3 + seed)); return d; });
  b.as(7).tube([V(x, y0 + h - r * .4, z), V(x + .02 * r, y0 + h + r * .2, z), V(x + .12 * r, y0 + h + r * .52, z)], r * .05); const s = r * flame; const p = V(x + .08 * r, y0 + h + r * .22, z); if (f) f.lathe(flameProfile, 28, mat(p, null, s), 12); return V(x, p.y + s * 1.25, z);
}
// a wicker cage with a bird in it: ring handle, hoops, bars, floor, open door on demand
export function cage() { const b = new Build(), H = 2.6, R = 1.05; const pr = y => y < 1.5 ? R : R * Math.cos(Math.asin(Math.min(1, (y - 1.5) / 1.12))); for (let i = 0; i < 18; i++) { if (i === 0) continue; const a = i / 18 * TAU, P = []; for (let j = 0; j <= 16; j++) { const y = j / 16 * 2.60; P.push(V(Math.cos(a) * pr(y), y, Math.sin(a) * pr(y))); } b.as(1).tube(P, .026, { seg: 5, lump: .15 }); } for (const [y, r] of [[.02, .05], [.75, .032], [1.5, .04], [2.15, .03]]) { b.as(1).tube(Array.from({ length: 41 }, (_, i) => V(Math.cos(i / 40 * TAU) * pr(y) * 1.01, y, Math.sin(i / 40 * TAU) * pr(y) * 1.01)), r, { seg: 6, cap: false }); } b.lathe([[0, 0], [R, 0], [R, -.07], [0, -.07]], 24, null, 1); b.as(4).tube(Array.from({ length: 21 }, (_, i) => V(Math.cos(i / 20 * TAU) * .16, 2.80 + Math.sin(i / 20 * TAU) * .16, 0)), .025, { seg: 6, cap: false }); b.as(3).tube(curve([V(0, 2.95, 0), V(.05, 6, .05), V(0, 11, 0)], 24), .022, { seg: 5 }); b.as(1).rod(V(-.6, .7, 0), V(.6, .7, 0), .025); return b.done(); }
// a small bird: body, two wings the shader flaps (kind 24)
export function bird(detail = 1) { const b = new Build(); b.as(24); if (detail > 1) { b.tube([[-.5, .04], [-.42, .02], [-.30, 0], [-.12, 0], [.08, 0], [.26, .02], [.40, .05]].map(p => V(0, p[1], p[0])), (t, i) => [.01, .055, .085, .12, .11, .06, .02][i], { seg: 9 }); b.tube([V(0, .02, -.5), V(0, 0, -.62)], t => .022 * (1 - t), { seg: 5 }); b.sheet((u, v) => V((u - .5) * (.06 + .22 * v), .04 + .02 * v, .32 + .36 * v - .05 * Math.abs(u - .5)), 4, 3); } else { b.sheet((u, v) => V((u - .5) * .20 * Math.sin(Math.min(1, v * 1.1) * PI * .8 + .25), .05 * Math.sin(v * PI), -.55 + v * 1.1), 2, 4); }
  for (const s of [-1, 1]) b.sheet((u, v) => { const x = u * 1.15, c = .34 * Math.sqrt(1 - u * u * .92) + .03; return V(s * (x + .05), .03, -.22 + .28 * u * u + .10 * Math.sin(u * PI) * -1 + v * c + (detail > 1 ? .03 * Math.sin(u * 40) * v : 0)); }, detail > 1 ? 18 : 4, detail > 1 ? 4 : 1); return b.done(); }
export const BIRD_FLAP = `float bw=abs(p.x);if(bw>.06){float an=sin(uTime*FLAPRATE+PHASE)*.75*(.6+bw)+.15;float r=bw-.06;p.x=sign(p.x)*(.06+r*cos(an));p.y+=r*sin(an);n=normalize(vec3(-sign(p.x)*sin(an),cos(an),0.));}`;
