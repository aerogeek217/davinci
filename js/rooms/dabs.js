// Stand over here. A lot of loose paint hanging in the air. From one place it's a river, and from the next place along
// the very same paint is a hillside, and nothing has been swapped: every dab hangs where the line from your first
// standing place to its spot in one picture crosses the line from your second to its spot in the other.
import * as THREE from '../lib/three.module.js';
import { V } from '../build.js';
const PI = Math.PI, TAU = PI * 2, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

// ---------------------------------------------------------------- where to stand
// The pictures go round in a ring, in the order the day goes. The last one isn't in the ring.
const NAMES = ['river', 'station'], R = 100, STEP = TAU / 5, HIGH = 58 * PI / 180;
const stand = (th, ph) => { const e = [Math.sin(th) * Math.cos(ph) * R, Math.sin(ph) * R, Math.cos(th) * Math.cos(ph) * R], f = e.map(x => -x / R), r = [Math.cos(th), 0, -Math.sin(th)], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]]; return { e, f, r, u, th, ph }; };

// ---------------------------------------------------------------- hanging the paint
// This whole function gets sent off to a worker as text, so it can't use anything from outside itself.
export function hang() {
  const mix = (a, b, k) => a + (b - a) * k, clamp = (x, a, b) => x < a ? a : x > b ? b : x, hyp = Math.hypot;
  const dice = s => () => (s = (s + 0x6D2B79F5) | 0, s = Math.imul(s ^ (s >>> 15), 1 | s), s = (s + Math.imul(s ^ (s >>> 7), 61 | s)) ^ s, ((s ^ (s >>> 14)) >>> 0) / 4294967296);
  const HX = .54, HY = .36; // half the size of a picture, held one unit in front of you
  // A picture comes in as pixels. Turn it into dabs: where, which way, how long, how wide, what colour
  function dabs(im, mp, N0, N1, seed, fine = 1) {
    const { w, h, d } = im, mw = mp.w, mh = mp.h, md = mp.d, R = dice(seed), gauss = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(6.2831853 * R());
    const F = new Float32Array(w * h * 3); for (let i = 0; i < w * h; i++) for (let c = 0; c < 3; c++) F[i * 3 + c] = d[i * 4 + c] / 255;
    const at = (x, y) => clamp(Math.round((.5 - y / HY * .5) * h - .5), 0, h - 1) * w + clamp(Math.round((x / HX * .5 + .5) * w - .5), 0, w - 1), px = (x, y) => at(x, y) * 3;
    const mx = (x, y) => (clamp(Math.floor((.5 - y / HY * .5) * mh), 0, mh - 1) * mw + clamp(Math.floor((x / HX * .5 + .5) * mw), 0, mw - 1)) * 4;
    // where the small stuff is: how much the colour changes in a few pixels
    const D = new Float32Array(w * h), k = 3, W3 = w * 3; let top = 0; for (let y = k; y < h - k; y++) for (let x = k; x < w - k; x++) { const i = (y * w + x) * 3, a = i - 9, b = i + 9, c = i - k * W3, e = i + k * W3; let s = 0; for (let q = 0; q < 3; q++) { const m = 2 * F[i + q], A = F[a + q], B = F[b + q], C = F[c + q], E = F[e + q]; s += Math.abs(A - B) + Math.abs(C - E) + Math.abs(m - A - B) + Math.abs(m - C - E); } D[y * w + x] = s > 1.2 ? 1.2 : s; }
    { const T = new Float32Array(w * h), r = 4; for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x < w; x++) { s += (x + r < w ? D[y * w + x + r] : 0) - (x - r - 1 >= 0 ? D[y * w + x - r - 1] : 0); if (x >= 0) T[y * w + x] = s / (2 * r + 1); } } for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y < h; y++) { s += (y + r < h ? T[(y + r) * w + x] : 0) - (y - r - 1 >= 0 ? T[(y - r - 1) * w + x] : 0); if (y >= 0) D[y * w + x] = s / (2 * r + 1); } } for (const v of D) if (v > top) top = v; }
    const n = N0 + N1, P = { n, n0: N0, x: new Float32Array(n), y: new Float32Array(n), a: new Float32Array(n), l: new Float32Array(n), w: new Float32Array(n), c: new Float32Array(n * 3), t: new Uint8Array(n), D, px, mx, F, md };
    const far = (i, j) => Math.abs(F[i] - F[j]) + Math.abs(F[i + 1] - F[j + 1]) + Math.abs(F[i + 2] - F[j + 2]);
    // feel along a line, and stop where the colour stops
    const reach = (o, x, y, dx, dy, L, N) => { for (let q = 1; q <= N; q++) { const f = L * q / N; if (far(o, px(x + dx * f, y + dy * f)) > .30) return L * (q - 1) / N; } return L; };
    function lay(i, x, y, small) {
      const m = mx(x, y), z = md[m + 1] / 255, a = md[m] / 256 * Math.PI + gauss() * (small ? .07 : .06 + .10 * z), ca = Math.cos(a), sa = Math.sin(a), o = px(x, y);
      let hw = small ? mix(.0034, .0074, z) * (.8 + .5 * R()) * fine : mix(.0062, .0165, z) * (.75 + .55 * R()) * fine, hl = hw * (small ? mix(2.0, 3.6, R()) : mix(2.3, 4.6, R()));
      let p = reach(o, x, y, ca, sa, hl, 5), q = reach(o, x, y, -ca, -sa, hl, 5), s = (p - q) / 2; hl = Math.max(hw * 1.2, (p + q) / 2); x += ca * s; y += sa * s; p = reach(o, x, y, -sa, ca, hw * 1.15, 3); q = reach(o, x, y, sa, -ca, hw * 1.15, 3); s = (p - q) / 2; x -= sa * s; y += ca * s; hw = Math.max(hw * .5, Math.min(hw, (p + q) / 2));
      P.x[i] = x; P.y[i] = y; P.a[i] = a; P.l[i] = hl; P.w[i] = hw; P.t[i] = md[m + 2] & 15; let r = F[o], g = F[o + 1], b = F[o + 2], c = 1; for (const [ex, ey] of [[0, 0], [.5, 0], [-.5, 0], [0, .5], [0, -.5]]) { const e = px(x + ca * hl * ex - sa * hw * ey, y + sa * hl * ex + ca * hw * ey); if (far(e, o) > .22) continue; r += F[e]; g += F[e + 1]; b += F[e + 2]; c++; } r /= c; g /= c; b /= c;
      // broken colour. Something warm next to something cool and pink next to green, all as light as each other, so from back here it still adds up
      const v = R(), j = (small ? .45 : 1) * (.55 + .7 * z), n1 = gauss() * .022 * j; let dr = n1, dg = n1, db = n1; if (v < .20) { dr += .075 * j; dg += .004 * j; db -= .085 * j; } else if (v < .40) { dr -= .085 * j; dg += .012 * j; db += .070 * j; } else if (v < .50) { dr += .080 * j; dg -= .055 * j; db += .040 * j; } else if (v < .60) { dr -= .075 * j; dg += .050 * j; db -= .030 * j; }
      P.c[i * 3] = clamp(r + dr, .06, 1); P.c[i * 3 + 1] = clamp(g + dg, .05, 1); P.c[i * 3 + 2] = clamp(b + db, .10, 1);
    }
    // the broad work first, spread as evenly as can be and ragged round the edge, then the small work where it's wanted
    const ragged = (x, y) => Math.min(1 - Math.abs(x) / HX, (1 - Math.abs(y) / HY) * .67) > .07 * R();
    let s = 0; for (let i = 0; i < N0;) { s++; const x = ((s * .7548776662466927) % 1 * 2 - 1) * HX, y = ((s * .5698402909980532) % 1 * 2 - 1) * HY; if (ragged(x, y)) lay(i++, x, y, false); }
    for (let i = N0, g = 0; i < n;) { const x = ((s * .7548776662466927) % 1 * 2 - 1) * HX * .97, y = ((s * .5698402909980532) % 1 * 2 - 1) * HY * .97; s++; if (++g < n * 60 && R() * top * .75 > D[at(x, y)]) continue; lay(i++, x, y, true); }
    P.fit = (x, y, a, hl, hw) => { const o = px(x, y), ca = Math.cos(a), sa = Math.sin(a); return [Math.min(reach(o, x, y, ca, sa, hl, 4), reach(o, x, y, -ca, -sa, hl, 4)), Math.min(reach(o, x, y, -sa, ca, hw, 3), reach(o, x, y, sa, -ca, hw, 3))]; };
    return P;
  }
  // Two standing places, two lots of dabs. Work out who goes with whom, and hang each pair where its two lines cross.
  // gap: somewhere to stand and a way to look, where nothing's to be hung, because there's somebody there already
  function deal(A, B, P, Q, seed, gap) {
    const R = dice(seed), n0 = P.n0, max = P.n + Q.n, O = { n: 0, pos: new Float32Array(max * 4), q: new Int16Array(max * 4), s: new Float32Array(max * 4), ca: new Uint8Array(max * 4), cb: new Uint8Array(max * 4), ia: new Int32Array(max), ib: new Int32Array(max) };
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nm = a => { const l = hyp(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
    const bx = B.e[0] - A.e[0], by = B.e[1] - A.e[1], bz = B.e[2] - A.e[2], ax = nm([bx, by, bz]), ray = (E, x, y) => [E.f[0] + x * E.r[0] + y * E.u[0], E.f[1] + x * E.r[1] + y * E.u[1], E.f[2] + x * E.r[2] + y * E.u[2]];
    // every plane that goes through both eyes is a row. Sort each lot into rows
    const zero = nm([-(A.e[0] + B.e[0]), -(A.e[1] + B.e[1]), -(A.e[2] + B.e[2])]), side = cr(ax, zero);
    const rays = (E, p) => { const r = new Float32Array(p.n * 3), v = new Float32Array(n0); for (let i = 0; i < p.n; i++) { const d = ray(E, p.x[i], p.y[i]); r[i * 3] = d[0]; r[i * 3 + 1] = d[1]; r[i * 3 + 2] = d[2]; if (i < n0) v[i] = Math.atan2(dot(d, side), dot(d, zero)); } return [r, v]; }, [RA, VA] = rays(A, P), [RB, VB] = rays(B, Q), sort = v => { const ix = new Uint32Array(n0); for (let i = 0; i < n0; i++) ix[i] = i; return ix.sort((a, b) => v[a] - v[b]); }, SA = sort(VA), SB = sort(VB);
    const px = P.D, imp = (p, i) => Math.min(1, p.D[p.px(p.x[i], p.y[i]) / 3] * 3), iA = new Float32Array(n0), iB = new Float32Array(n0), want = new Float32Array(n0); for (let i = 0; i < n0; i++) { iA[i] = imp(P, i); iB[i] = imp(Q, i); want[i] = (R() + R() - 1) * 56; }
    const [Ax, Ay, Az] = A.e, [Bx, By, Bz] = B.e; let s = 0, t = 0, X = 0, Y = 0, Z = 0;
    // where two lines come nearest each other: how far along each, and the point half way between
    const cross = (i, j) => { i *= 3; j *= 3; const x1 = RA[i], y1 = RA[i + 1], z1 = RA[i + 2], x2 = RB[j], y2 = RB[j + 1], z2 = RB[j + 2], a = x1 * x1 + y1 * y1 + z1 * z1, b = x1 * x2 + y1 * y2 + z1 * z2, c = x2 * x2 + y2 * y2 + z2 * z2, d = -(x1 * bx + y1 * by + z1 * bz), e = -(x2 * bx + y2 * by + z2 * bz), D = a * c - b * b; s = (b * e - c * d) / D; t = (a * e - b * d) / D; X = (Ax + s * x1 + Bx + t * x2) / 2; Y = (Ay + s * y1 + By + t * y2) / 2; Z = (Az + s * z1 + Bz + t * z2) / 2; };
    const inGap = gap ? (x, y, z) => { x -= gap[0]; y -= gap[1]; z -= gap[2]; return (x * gap[3] + y * gap[4] + z * gap[5]) / Math.sqrt(x * x + y * y + z * z) > gap[6]; } : () => false;
    const lgA = P.w.map(Math.log), lgB = Q.w.map(Math.log), cost = (i, j) => { cross(i, j); if (s < 0 || t < 0) return 1e6; const r = Math.sqrt(X * X + Y * Y + Z * Z), off = X * ax[0] + Y * ax[1] + Z * ax[2] - want[i]; let c = (off < 0 ? -off : off) * .014; if (r > 62) c += (r - 62) * .4; if (s < 46) c += (46 - s) * .6; if (t < 46) c += (46 - t) * .6; if (s < 85) c += iA[i] * (85 - s) * .05; if (t < 85) c += iB[j] * (85 - t) * .05; if (gap && inGap(X, Y, Z)) c += 8;
      const p = i * 3, q = j * 3, e = P.c[p] - Q.c[q], f = P.c[p + 1] - Q.c[q + 1], g = P.c[p + 2] - Q.c[q + 2], z = lgA[i] - lgB[j] + Math.log(s / t), k = Math.abs(Math.sin(P.a[i])) - Math.abs(Math.sin(Q.a[j])); return c + (e * e + f * f + g * g) * 2.6 + z * z * .5 + k * k * .35; };
    // hang one up. The dab's a real thing with a length, a width and a face, turned so that it slants the right way from both sides
    const tuck = (p, x, y, a, f, g, o, i, j) => { const l = Math.min(.05, O.s[o + j] * f), w = Math.min(.015, O.s[o + j + 1] * g), m = p.fit(x, y, a, l, w); O.s[o + i] = Math.max(m[0], w * .8) / f; O.s[o + i + 1] = Math.max(m[1], w * .4) / g; };
    let nn = 0; const hash = i => ((Math.imul(i + 11, 2654435761) >>> 0) >>> 12) & 15, seen = (E, x, y, v) => { const f = dot(v, E.f); return [dot(v, E.r) - x * f, dot(v, E.u) - y * f]; };
    function put(xa, ya, aa, la, wa, ca, co, ta, xb, yb, ab, lb, wb, cb, cq, tb, i, j) {
      const rel = E => (X - E.e[0]) * E.f[0] + (Y - E.e[1]) * E.f[1] + (Z - E.e[2]) * E.f[2], za = rel(A), zb = rel(B), c1 = Math.cos(aa), s1 = Math.sin(aa), c2 = Math.cos(ab), s2 = Math.sin(ab), ia = [c1 * A.r[0] + s1 * A.u[0], c1 * A.r[1] + s1 * A.u[1], c1 * A.r[2] + s1 * A.u[2]], ib = [c2 * B.r[0] + s2 * B.u[0], c2 * B.r[1] + s2 * B.u[1], c2 * B.r[2] + s2 * B.u[2]];
      // how it slants, measured against the row it's in. Both pictures get the sideways part of their slant exactly, and share the up and down part
      const na = nm(ray(A, xa, ya)), nb = nm(ray(B, xb, yb)), up = nm(cr(na, nb)), ea = cr(up, na), eb = cr(up, nb), lean = (v, e) => { const x = dot(v, e), y = dot(v, up), l = hyp(x, y) || 1; return [x / l, y / l]; }, La = lean(ia, ea); let Lb = lean(ib, eb);
      if (La[1] * Lb[1] < 0 && !(La[0] * Lb[0] > 0 && Math.min(Math.abs(La[1]), Math.abs(Lb[1])) < .25)) Lb = [-Lb[0], -Lb[1]]; const kb = Math.sqrt(clamp(Math.abs(La[1]) / (Math.abs(Lb[1]) + 1e-3), .45, 2.2)), ka = 1 / kb, vv = (La[1] * ka + Lb[1] * kb) / 2, g = dot(ea, eb), dd = Math.max(.12, 1 - g * g), h1 = La[0] * ka, h2 = Lb[0] * kb, e1 = (h1 - g * h2) / dd, e2 = (h2 - g * h1) / dd;
      const T = nm([up[0] * vv + ea[0] * e1 + eb[0] * e2, up[1] * vv + ea[1] * e1 + eb[1] * e2, up[2] * vv + ea[2] * e1 + eb[2] * e2]), p = seen(A, xa, ya, T), q = seen(B, xb, yb, T), fa = Math.max(.42, hyp(p[0], p[1])), fb = Math.max(.42, hyp(q[0], q[1]));
      let N = [-(na[0] + nb[0]), -(na[1] + nb[1]), -(na[2] + nb[2])]; const k = dot(N, T); N = nm([N[0] - k * T[0], N[1] - k * T[1], N[2] - k * T[2]]); const W0 = cr(N, T), tw = (R() - .5) * .6, ct = Math.cos(tw), st = Math.sin(tw), W = [W0[0] * ct + N[0] * st, W0[1] * ct + N[1] * st, W0[2] * ct + N[2] * st]; N = cr(T, W); const u = seen(A, xa, ya, W), v = seen(B, xb, yb, W), ga = Math.max(.40, Math.abs(u[0] * s1 - u[1] * c1)), gb = Math.max(.40, Math.abs(v[0] * s2 - v[1] * c2));
      const c = nn++, o = c * 4; O.pos[o] = X; O.pos[o + 1] = Y; O.pos[o + 2] = Z; O.pos[o + 3] = (i < 0 ? 1 : j < 0 ? 2 : 0) + R() * .99; O.s[o] = la * za / fa; O.s[o + 1] = wa * za / ga; O.s[o + 2] = lb * zb / fb; O.s[o + 3] = wb * zb / gb; if (la < 0) tuck(P, xa, ya, aa, fa / za, ga / za, o, 0, 2); if (lb < 0) tuck(Q, xb, yb, ab, fb / zb, gb / zb, o, 2, 0);
      // three directions make a turn
      const m00 = T[0], m10 = T[1], m20 = T[2], m01 = W[0], m11 = W[1], m21 = W[2], m02 = N[0], m12 = N[1], m22 = N[2], tr = m00 + m11 + m22; let x, y, z, w; if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; w = s / 4; x = (m21 - m12) / s; y = (m02 - m20) / s; z = (m10 - m01) / s; } else if (m00 > m11 && m00 > m22) { const s = Math.sqrt(1 + m00 - m11 - m22) * 2; w = (m21 - m12) / s; x = s / 4; y = (m01 + m10) / s; z = (m02 + m20) / s; } else if (m11 > m22) { const s = Math.sqrt(1 + m11 - m00 - m22) * 2; w = (m02 - m20) / s; x = (m01 + m10) / s; y = s / 4; z = (m12 + m21) / s; } else { const s = Math.sqrt(1 + m22 - m00 - m11) * 2; w = (m10 - m01) / s; x = (m02 + m20) / s; y = (m12 + m21) / s; z = s / 4; }
      O.q[o] = x * 32767; O.q[o + 1] = y * 32767; O.q[o + 2] = z * 32767; O.q[o + 3] = w * 32767; for (let e = 0; e < 3; e++) { O.ca[o + e] = ca[co + e] * 255; O.cb[o + e] = cb[cq + e] * 255; } O.ca[o + 3] = ta * 16 + hash(i < 0 ? j + 7919 : i); O.cb[o + 3] = tb * 16 + hash(j < 0 ? i + 7919 : j); O.ia[c] = i; O.ib[c] = j;
    }
    // From one place it's just what that picture needs. From the other it hides among things its colour. Small work hangs well forward, so nothing gets in front of it
    const guest = (E, G, p, q, i, flip, z0, z1) => { const d = ray(E, p.x[i], p.y[i]), c0 = p.c[i * 3], c1 = p.c[i * 3 + 1], c2 = p.c[i * 3 + 2]; let best = 1e9, bz = 60, bu = 0, bv = 0, bi = 0; for (let g = 0; g < 12; g++) { const z = mix(z0, z1, (g + R()) / 12), x = E.e[0] + d[0] * z, y = E.e[1] + d[1] * z, w = E.e[2] + d[2] * z, rx = x - G.e[0], ry = y - G.e[1], rz = w - G.e[2], f = rx * G.f[0] + ry * G.f[1] + rz * G.f[2]; if (f < 20) continue; const u = (rx * G.r[0] + ry * G.r[1] + rz * G.r[2]) / f, v = (rx * G.u[0] + ry * G.u[1] + rz * G.u[2]) / f, k = q.px(u, v); let c = Math.max(0, Math.abs(u) / HX - .95) * 6 + Math.max(0, Math.abs(v) / HY - .95) * 6 + z * .004 + q.D[k / 3]; c += ((q.F[k] - c0) ** 2 + (q.F[k + 1] - c1) ** 2 + (q.F[k + 2] - c2) ** 2) * 2; if (gap && inGap(x, y, w)) c += 8; if (c < best) { best = c; bz = z; bu = u; bv = v; bi = k; } }
      X = E.e[0] + d[0] * bz; Y = E.e[1] + d[1] * bz; Z = E.e[2] + d[2] * bz; const m = q.mx(bu, bv), a = q.md[m] / 256 * Math.PI, t = q.md[m + 2] & 15; flip ? put(bu, bv, a, -1, -1, q.F, bi, t, p.x[i], p.y[i], p.a[i], p.l[i], p.w[i], p.c, i * 3, p.t[i], -1, i) : put(p.x[i], p.y[i], p.a[i], p.l[i], p.w[i], p.c, i * 3, p.t[i], bu, bv, a, -1, -1, q.F, bi, t, i, -1); };
    const M = 64, bands = Math.max(1, Math.round(n0 / M)); let jb = 0; for (let b = 0; b < bands; b++) {
      const i0 = Math.round(b * n0 / bands), i1 = Math.round((b + 1) * n0 / bands), hi = b === bands - 1 ? 1e9 : VA[SA[i1]]; let j1 = jb; while (j1 < n0 && VB[SB[j1]] < hi) j1++; const I = Array.from(SA.subarray(i0, i1)), J = Array.from(SB.subarray(jb, j1)); jb = j1;
      // one side's always got a few too many
      const spare = (L, m) => { const o = []; while (L.length > m) { const k = R() * L.length | 0; o.push(L[k]); L[k] = L[L.length - 1]; L.pop(); } return o; }, m = Math.min(I.length, J.length), sI = spare(I, m), sJ = spare(J, m); for (const i of sI) guest(A, B, P, Q, i, false, 50, 125); for (const j of sJ) guest(B, A, Q, P, j, true, 50, 125);
      I.sort((a, c) => P.x[a] - P.x[c]); J.sort((a, c) => Q.x[c] - Q.x[a]); const K = new Float32Array(m); for (let i = 0; i < m; i++) K[i] = cost(I[i], J[i]); for (let g = m * 34; g--;) { const i = R() * m | 0, j = R() * m | 0; if (i === j) continue; const x = cost(I[i], J[j]); if (x > K[i] + K[j]) continue; const y = cost(I[j], J[i]); if (x + y < K[i] + K[j]) { const q = J[i]; J[i] = J[j]; J[j] = q; K[i] = x; K[j] = y; } }
      for (let e = 0; e < m; e++) { const i = I[e], j = J[e]; cross(i, j); put(P.x[i], P.y[i], P.a[i], P.l[i], P.w[i], P.c, i * 3, P.t[i], Q.x[j], Q.y[j], Q.a[j], Q.l[j], Q.w[j], Q.c, j * 3, Q.t[j], i, j); }
    }
    for (let i = n0; i < P.n; i++) guest(A, B, P, Q, i, false, 40, 74); for (let i = n0; i < Q.n; i++) guest(B, A, Q, P, i, true, 40, 74);
    O.n = nn; return O;
  }
  return { dabs, deal };
}
export { stand };

// ---------------------------------------------------------------- brushes
// Sixteen different smears, each with its ridges. Red and green are which way the paint slopes, blue is how the colours streaked, alpha is where there's any paint
const BW = 384, BH = 96, BN = 16;
function brushes() {
  const d = new Uint8Array(BW * BH * 4 * BN), H = new Float32Array(BW * BH), A = new Float32Array(BW * BH), S = new Float32Array(BW * BH), h1 = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); }, n1 = (x, s) => { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return mix(h1(i, s), h1(i + 1, s), k); };
  for (let b = 0; b < BN; b++) {
    const s = b * 7 + 3, bend = (h1(1, s) - .5) * .5, dry = .55 + .45 * h1(2, s), fat = h1(3, s), blob = h1(4, s);
    for (let j = 0; j < BH; j++) for (let i = 0; i < BW; i++) {
      const u = (i + .5) / BW, v0 = (j + .5) / BH * 2 - 1, v = v0 * 1.12 - bend * (4 * (u - .5) * (u - .5) - .33) * .5, wan = (n1(u * 3, s + 1) - .5) * .09, V_ = v + wan;
      const r1 = n1(V_ * 9 + 40, s + 2), r2 = n1(V_ * 23 + 90 + u * .6, s + 3), r3 = n1(V_ * 47 + 200 + u * 1.1, s + 4), ridge = r1 * .42 + r2 * .36 + r3 * .22;
      const head = .055 + .035 * n1(v * 3 + 9, s + 5), start = Math.sqrt(clamp(1 - Math.pow(clamp((head + .05 - u) / (head + .02)), 2))), end = .985 - .20 * dry * n1(V_ * 7 + 60, s + 6) - .10 * v * v, half = (.80 + .12 * fat) * start * (1 - .16 * ss(.55, 1, u)) + .05 * (n1(u * 9, s + 7 + (v > 0 ? 3 : 0)) - .5);
      let a = Math.min((half - Math.abs(v)) * 16, (end - u) * 26, u * 60); a = Math.min(a, (ridge - (.12 + dry * .62 * ss(.55, 1.02, u))) * 9 + 1.2); A[j * BW + i] = clamp(a * .5 + .5);
      const lip = Math.exp(-Math.pow((half - Math.abs(v) - .07) / .07, 2)), load = Math.exp(-Math.pow((u - .10) / .07, 2)) * .5 + Math.exp(-Math.pow((end - u - .04) / .035, 2)) * .5 * blob;
      H[j * BW + i] = (.30 + ridge * (1 - .15 * u) * .9 + lip * .34 + load * .5 + .10 * n1(u * 14 + v * 3, s + 8)) * clamp(a * .8 + .2); S[j * BW + i] = clamp(.5 + 1.5 * (n1(V_ * 5 + 20, s + 9) * .65 + n1(V_ * 17 + 70, s + 10) * .35 - .5));
    }
    const o = b * BW * BH * 4; for (let j = 0; j < BH; j++) for (let i = 0; i < BW; i++) { const p = j * BW + i, hx = H[j * BW + Math.min(BW - 1, i + 1)] - H[j * BW + Math.max(0, i - 1)], hy = H[Math.min(BH - 1, j + 1) * BW + i] - H[Math.max(0, j - 1) * BW + i]; d[o + p * 4] = clamp(.5 - hx * 2.2) * 255; d[o + p * 4 + 1] = clamp(.5 - hy * 1.6) * 255; d[o + p * 4 + 2] = S[p] * 255; d[o + p * 4 + 3] = A[p] * 255; }
  }
  return d;
}
export function geo() { return { brush: { d: brushes() } }; }

// ---------------------------------------------------------------- the paint
const PAINT_V = /* glsl */`
in vec4 iP,iQ,iS,iA,iB; out vec3 vUb; out vec3 vN,vT,vX; flat out vec3 vCa,vCb; out float vK,vZ; flat out float vSeed;
uniform vec3 uEa,uEb,uEye; uniform float uT;
vec3 turn(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){
  vec4 q=normalize(iQ);vec3 X=iP.xyz;float sd=iP.w;vec3 ea=normalize(uEa-X),eb=normalize(uEb-X),e=normalize(uEye-X);
  float k=clamp(.5+.5*dot(e,eb-ea)/(1.-dot(ea,eb)),0.,1.);vK=k;k=smoothstep(.15,.85,k);vec2 s=mix(iS.xy,iS.zw,k);
  float u=position.x,v=position.y;vec3 l=vec3(u*s.x,v*s.y,s.y*(.30-.42*v*v)-s.x*.10*(u*u-.33)*(fract(sd*7.)-.35));
  vec3 n=normalize(vec3(.20*u*(fract(sd*7.)-.35),.62*v,1.));
  vec3 w=X+turn(q,l);vN=turn(q,n);vT=turn(q,vec3(1.,0.,0.));vX=w;vUb=vec3(u*.5+.5,v*.5+.5,floor(fract(sd*31.7)*${BN}.));vCa=iA.rgb;vCb=iB.rgb;vSeed=sd;
  vec4 m=viewMatrix*vec4(w,1.);vZ=-m.z;gl_Position=projectionMatrix*m;
}`;
const PAINT_F = /* glsl */`precision highp sampler2DArray;
layout(location=0) out vec4 oC; layout(location=1) out vec4 oD;
in vec3 vUb; in vec3 vN,vT,vX; flat in vec3 vCa,vCb; in float vK,vZ; flat in float vSeed; uniform sampler2DArray uBrush; uniform vec3 uEye,uSun; uniform vec4 uAir;
void main(){
  vec4 b=texture(uBrush,vUb);float a=(b.a-.5)/max(fwidth(b.a),.02)+.5;if(a<.02)discard;
  vec3 N=normalize(vN),T=normalize(vT),V=normalize(uEye-vX);float fc=dot(N,V)<0.?-1.:1.;N*=fc;vec3 B=cross(N,T)*fc;vec2 sl=(b.rg-.5);vec3 M=normalize(N+1.5*(sl.x*T+sl.y*B));
  float kk=smoothstep(b.b*.7-.05,b.b*.7+.35,smoothstep(.12,.88,vK));vec3 c=mix(vCa,vCb,kk);
  float d0=dot(N,uSun),d=dot(M,uSun);c*=1.+.10*d0+.55*(d-d0);c*=.93+.14*b.b;
  float sp=pow(max(0.,dot(M,normalize(uSun+V))),42.);c+=sp*.30*(.5+.5*c);
  c=mix(c,uAir.rgb,uAir.a*smoothstep(60.,190.,vZ));
  oC=vec4(c,a);oD=vec4(vZ,0.,0.,1.);
}`;
export const say_ = 0;
const hand_ = { id: 'dabs', u: { uPaint: { value: null }, uDeep: { value: null }, uCanvas: { value: new THREE.Vector3(.86, .81, .72) } } };
function paintHand(lib) { return /* glsl */`layout(location=0) out vec4 o; in vec2 vUv; uniform sampler2D uPaint,uDeep,tPaper; uniform vec3 uCanvas; uniform vec2 uRes; uniform float uPx,uAsp;
${lib}
void main(){vec2 px=vUv*uRes/uPx;vec4 pp=texture(tPaper,vUv*vec2(uAsp/1.6,1.)*.98+.005);vec3 c=texture(uPaint,vUv).rgb;float z=texture(uDeep,vUv).r;
  vec2 g=px*.42;float weave=.5+.25*(sin(g.x*6.2832)*(mod(floor(g.y),2.)*2.-1.)+sin(g.y*6.2832)*(mod(floor(g.x),2.)*2.-1.));float bare=z<=0.?1.:0.;
  c*=mix(1.,.93+.09*weave+.06*(pp.r-.5),bare);
  // where one dab lies over another it throws a little shadow
  if(z>0.||true){vec2 e=uPx/uRes;float zz=z<=0.?999.:z;float sh=0.;for(int i=1;i<4;i++){float q=texture(uDeep,vUv+vec2(-.9,1.1)*e*float(i)*.8).r;if(q>0.&&q<zz-.6)sh+=.33;}c*=1.-.20*sh*vec3(1.,.95,.75);}
  o=vec4(c,1.);}`; }
export const info = { lights: 1, draw: paintHand, hand: hand_ };
export const print = [0x2c2a5c, 0x5b5f9c, 0xa79bc0, 0xe6c9a8, 0xf3ead6];
export const band = { bpm: 60, lute: 1, sparse: .8, wet: .7 };
export const says = [["Stand over here."], ["Over here again."]];
export const surf = {};

export async function make(G, room, shapes) {
  const low = G.Q.low, r = G.I.r;
  const pixels = async u => { const im = (await G.tex(u)).image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); return { w: im.width, h: im.height, d: x.getImageData(0, 0, im.width, im.height).data }; };
  const raw = await Promise.all(NAMES.flatMap(n => [pixels(`art/dabs/${n}.jpg`), pixels(`art/dabs/${n}.png`)]));
  const H = hang(), t0 = performance.now(), N0 = low ? 7000 : 11000, N1 = low ? 3500 : 7000; const pics = NAMES.map((n, i) => H.dabs(n, raw[i * 2], raw[i * 2 + 1], N0, N1, i * 17 + 5)); const t1 = performance.now();
  const spots = NAMES.map((n, i) => stand(i * STEP, 0)), D = H.deal(spots[0], spots[1], pics[0], pics[1], 9); console.log('dabs', (t1 - t0) | 0, 'deal', (performance.now() - t1) | 0, D.n, 'awkward', D.bad);
  // ---- on to the graphics card
  const bt = new THREE.DataArrayTexture(shapes.brush.d, BW, BH, BN); bt.format = THREE.RGBAFormat; bt.type = THREE.UnsignedByteType; bt.minFilter = THREE.LinearMipmapLinearFilter; bt.magFilter = THREE.LinearFilter; bt.generateMipmaps = true; bt.anisotropy = 4; bt.needsUpdate = true; room.bin.push(bt);
  const smear = D => { const g = new THREE.InstancedBufferGeometry(), nu = low ? 3 : 4, nv = 2, p = [], ix = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) p.push(i / nu * 2 - 1, j / nv * 2 - 1, 0); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); const A = (k, a, n, z) => g.setAttribute(k, new THREE.InstancedBufferAttribute(a, n, z)); A('iP', D.pos, 4); A('iQ', D.q, 4, true); A('iS', D.s, 4); A('iA', D.ca, 4, true); A('iB', D.cb, 4, true); g.instanceCount = D.n; return g; };
  const u = { uBrush: { value: bt }, uEa: { value: V(0, 0, 0) }, uEb: { value: V(0, 0, 0) }, uEye: { value: V(0, 0, 0) }, uSun: { value: V(-.5, .7, .5).normalize() }, uAir: { value: new THREE.Vector4(.86, .81, .72, .5) }, uT: { value: 0 } };
  const mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: PAINT_V, fragmentShader: PAINT_F, uniforms: u, side: THREE.DoubleSide, alphaToCoverage: !low }), scene = new THREE.Scene(), mesh = new THREE.Mesh(smear(D), mat); mesh.frustumCulled = false; scene.add(mesh); room.bin.push(mat, mesh.geometry);
  const show = new THREE.WebGLRenderTarget(4, 4, { count: 2, samples: low ? 0 : 4, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); show.textures[1].minFilter = show.textures[1].magFilter = THREE.NearestFilter; room.bin.push(show); hand_.u.uPaint.value = show.textures[0]; hand_.u.uDeep.value = show.textures[1];
  const at = { th: 0, ph: 0, r: R }; u.uEa.value.set(...spots[0].e); u.uEb.value.set(...spots[1].e); room.at = at;
  return { own: true, show: 110, at,
    enter() { at.th = 0; at.ph = 0; at.r = R; },
    step(dt, hero, t, s) { at.th += dt * .5 * s.x; },
    view(cam) { const e = stand(at.th, at.ph).e, k = at.r / R; cam.position.set(e[0] * k, e[1] * k, e[2] * k); cam.up.set(0, 1, 0); const asp = cam.aspect; cam.fov = 2 * Math.atan(Math.max(.372, .37 / asp)) * 180 / PI; cam.lookAt(0, 0, 0); },
    shadow() { const s = G.u.uRes.value, cam = G.cam; if (show.width !== s.x || show.height !== s.y) show.setSize(s.x, s.y); u.uEye.value.copy(cam.position); cam.layers.enableAll(); r.setRenderTarget(show); r.setClearColor(new THREE.Color().setRGB(.86, .81, .72, THREE.LinearSRGBColorSpace), 0); r.render(scene, cam); r.setClearColor(0, 0); return null; } };
}
