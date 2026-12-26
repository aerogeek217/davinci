// Stand over here. A lot of loose paint hanging in the air. From one place it's a river, and from the next place along
// the very same paint is a hillside, and nothing has been swapped: every dab hangs where the line from your first
// standing place to its spot in one picture crosses the line from your second to its spot in the other.
import * as THREE from '../lib/three.module.js';
import { V } from '../build.js';
const PI = Math.PI, TAU = PI * 2, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

// ---------------------------------------------------------------- where to stand
// The pictures go round in a ring, in the order the day goes. The last one isn't in the ring.
const NAMES = ['river', 'poppies', 'station', 'snow', 'street', 'face'], EL = [-14, 18, -10, 26, 6].map(x => x * PI / 180), R = 100, STEP = TAU / 5, HIGH = 60 * PI / 180;
// the colour of the canvas behind each one, and how much the light spreads
const TINT = [[.90, .83, .74, .42], [.93, .89, .78, .30], [.84, .80, .78, .34], [.74, .73, .84, .36], [.70, .67, .78, .50], [.94, .87, .77, .34]];
const HATS = [[0, 0, 0, 0], [.12, .70, .36, 1], [1, .80, .14, 1], [1, .36, .66, 1]], HIS = [.95, .89, .78, .24];
// what's worth touching, most of all first. What the weather's doing: petals, nothing, snow, rain. Where to look on a narrow screen
const FIRST = [[14, 13, 2, 9, 7, 3], [14, 13, 7, 5, 4, 2, 1], [14, 13, 11, 9, 10, 12, 3, 2, 8, 6, 5, 4], [14, 13, 8, 15, 4, 7], [14, 13, 9, 4, 6, 10, 7, 2], [9, 8, 7, 14], [14, 1, 13, 15, 2, 3, 4, 5]], WX = [-1, 1, -1, 3, 4], FOC = [-.05, .07, .06, .05, .08, -.02];
// where her eyes and mouth are, and the one you go in by
const FACE = { l: [-.333, .039], r: [.182, -.006], m: [-.112, -.52], p: [-.333, .039] };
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
      P.x[i] = x; P.y[i] = y; P.a[i] = a; P.l[i] = hl; P.w[i] = hw; P.t[i] = md[mx(x, y) + 2] & 15; let r = F[o], g = F[o + 1], b = F[o + 2], c = 1; for (const [ex, ey] of [[0, 0], [.5, 0], [-.5, 0], [0, .5], [0, -.5]]) { const e = px(x + ca * hl * ex - sa * hw * ey, y + sa * hl * ex + ca * hw * ey); if (far(e, o) > .22) continue; r += F[e]; g += F[e + 1]; b += F[e + 2]; c++; } r /= c; g /= c; b /= c;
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
  // Just for one spot. Each dab's anywhere along its line, and from anywhere else he's a few specks of paint
  function spray(A, P, seed) {
    const R = dice(seed), keep = []; for (let i = 0; i < P.n; i++) if (P.t[i]) keep.push(i); const n = keep.length, O = { n, pos: new Float32Array(n * 4), q: new Int16Array(n * 4), s: new Float32Array(n * 4), ca: new Uint8Array(n * 4), cb: new Uint8Array(n * 4), ia: new Int32Array(n), ib: new Int32Array(n) };
    keep.forEach((i, c) => { const o = c * 4, x = P.x[i], y = P.y[i], z = i < P.n0 ? mix(62, 128, R()) : mix(38, 60, R()), k = z * (i < P.n0 ? 1 : 1), ca = Math.cos(P.a[i]), sa = Math.sin(P.a[i]), v = j => ca * A.r[j] + sa * A.u[j], w = j => -sa * A.r[j] + ca * A.u[j], T = [v(0), v(1), v(2)], W = [w(0), w(1), w(2)], N = [-A.f[0], -A.f[1], -A.f[2]]; for (let e = 0; e < 3; e++) { O.pos[o + e] = A.e[e] + (A.f[e] + x * A.r[e] + y * A.u[e]) * z; O.ca[o + e] = O.cb[o + e] = P.c[i * 3 + e] * 255; } O.pos[o + 3] = R() * .99; O.s[o] = O.s[o + 2] = P.l[i] * k; O.s[o + 1] = O.s[o + 3] = P.w[i] * k; O.ca[o + 3] = O.cb[o + 3] = P.t[i] * 16 + (i * 7 & 15);
      const tr = T[0] + W[1] + N[2]; let qx, qy, qz, qw; if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; qw = s / 4; qx = (W[2] - N[1]) / s; qy = (N[0] - T[2]) / s; qz = (T[1] - W[0]) / s; } else if (T[0] > W[1] && T[0] > N[2]) { const s = Math.sqrt(1 + T[0] - W[1] - N[2]) * 2; qw = (W[2] - N[1]) / s; qx = s / 4; qy = (W[0] + T[1]) / s; qz = (N[0] + T[2]) / s; } else if (W[1] > N[2]) { const s = Math.sqrt(1 + W[1] - T[0] - N[2]) * 2; qw = (N[0] - T[2]) / s; qx = (W[0] + T[1]) / s; qy = s / 4; qz = (N[1] + W[2]) / s; } else { const s = Math.sqrt(1 + N[2] - T[0] - W[1]) * 2; qw = (T[1] - W[0]) / s; qx = (N[0] + T[2]) / s; qy = (N[1] + W[2]) / s; qz = s / 4; } O.q[o] = qx * 32767; O.q[o + 1] = qy * 32767; O.q[o + 2] = qz * 32767; O.q[o + 3] = qw * 32767; }); return O;
  }
  return { dabs, deal, spray };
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
// What moves in each picture when you're standing in the right spot, and what happens when somebody touches it. Everything here is measured on the picture itself: q runs from -1.5 to 1.5 across and -1 to 1 up.
// uEv holds what's been set off: how long ago, where, and how hard. Six for the picture on one side and six for the one on the other
const v2_ = a => `vec2(${a.map(x => x.toFixed(4))})`, LIVE = /* glsl */`const vec2 uE0=${v2_(FACE.l)},uE1=${v2_(FACE.r)},uM=${v2_(FACE.m)};
uniform vec4 uEv[12]; uniform vec4 uMood,uEyes,uHat; uniform float uT;
float up_(float t,float a,float b,float c){return smoothstep(0.,a,t)*(1.-smoothstep(b,c,t));}
vec2 spin_(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
void about(vec2 q,vec2 c,float a,inout vec2 d){vec2 r=q+d-c;d+=spin_(r,a)-r;}
void pond(vec4 e,vec2 q,float fl,inout vec2 d,inout vec3 c){float t=e.x;if(t>5.)return;float r=length((q-e.yz)*vec2(1.,fl)),f=(r-t*.62)/.16,w=sin((r-t*.62)*26.)*exp(-f*f)*exp(-t*.55)*e.w;d.y+=.035*w;c+=.30*w*vec3(1.,.85,.6);}
void live(int pic,int o,int tag,vec2 q,float h,inout vec2 d,inout vec3 c,inout float s){
  float t;vec4 e;
  if(tag==14&&uHat.w>0.&&pic<6){float l=dot(c,vec3(.46,.38,.16));c=mix(uHat.rgb*l*2.1,vec3(1.,.97,.90),smoothstep(.50,.95,l)*.7);} // she's got more than one hat
  if(tag==14&&pic<6){e=uEv[o];t=e.x;if(t<4.){float u=clamp(t/(pic==1?3.6:1.7),0.,1.),k=sin(3.14159*u);if(pic==1){d+=vec2(.75*sin(6.2832*u)*u*1.2,.34*k+.22*sin(9.42*u)*k);about(q,e.yz+d*.9,-12.566*u,d);}else{d.y+=(pic==5?.16:.17)*k;about(q,e.yz+vec2(0.,.17*k),.45*sin(6.2832*u),d);}}}
  if(pic==0){
    if(tag==3||tag==7){d.x+=.010*sin(uT*1.05+q.y*46.+h*6.3);if(tag==7){c*=1.+.16*sin(uT*2.1+h*50.);s*=.86+.22*sin(uT*1.7+h*90.);}pond(uEv[o+2],q,2.8,d,c);}
    if(tag==9||tag>=13){float b=up_(uEv[o+1].x,1.4,2.6,5.2);about(q,vec2(-.2,-.45),.014*sin(uT*.8)+.03*sin(uT*3.)*b,d);d.y+=.007*sin(uT*.95);d.x-=.22*b;}
    if(tag==8)d.x+=.030*sin(uT*.75+q.y*1.5+h*1.5)*(1.1-q.y);
    e=uEv[o+3];if(e.x<4.){float r=length(q-e.yz),f=(r-e.x*.95)/.22,w=exp(-f*f)*exp(-e.x*.35);c=mix(c,c*vec3(1.28,1.08,.80)+vec3(.12,.07,0.),w);s*=1.+.35*w;d+=(q-e.yz)/max(r,.05)*.05*w;}
    if(tag==2){float w=up_(e.x,.3,.8,2.4);d+=(q-vec2(.5,.47))*.35*w;}
  }else if(pic==1){
    float g=sin(uT*1.7-q.x*4.2+q.y*2.4+h*1.4);if(tag==4||tag==5)d+=vec2(.013,-.004)*(g+.5)*(1.3-q.y);if(tag==2)d.x+=.014*sin(uT*.21+h*6.3);
    float ride=0.;e=uEv[o+2];if(e.x<6.)ride=sin(3.14159*smoothstep(0.,1.,e.x/5.6));if(tag==7||tag>=13){float low=smoothstep(.45,-.15,q.y);if(tag>=13){d.x+=(.014+.03*ride)*sin(uT*4.4-q.y*13.+q.x*5.)*(low+(q.x>.36?1.:0.));}if(tag==7)about(q,vec2(.03,.47),.030*sin(uT*1.3)+.05*sin(uT*2.9)*ride,d);d.y+=.40*ride;d.x+=.16*sin(6.2832*clamp(e.x/5.6,0.,1.));}
    if(tag==5){e=uEv[o+1];if(e.x<7.){float r=length(q-e.yz),u=clamp((e.x-r*.55-h*.35)/4.6,0.,1.),k=sin(3.14159*u);d+=vec2(.55*sin(6.2832*u+h*5.)*k+.25*k,(.35+1.15*fract(h*13.))*k);s*=1.+.5*k;c=mix(c,c*1.15+vec3(.06,.02,.02),k);}}
    if(tag<=2){e=uEv[o+3];float w=up_(e.x,1.2,1.6,4.6);d.x+=.20*w*(tag==2?1.:.35);}
  }else if(pic==2){
    e=uEv[o+1];float b=up_(e.x,.5,1.6,4.8);
    if(tag==12){d+=.022*vec2(sin(uT*.55+h*6.3+q.y*4.),cos(uT*.47+h*6.3+q.x*4.));s*=1.+.10*sin(uT*.6+h*20.)+.55*b;vec2 r=q-vec2(-.10,-.10);d+=r*(.55+.5*fract(h*7.))*b+vec2(.10*sin(uT*1.6+h*9.),.10)*b;c=mix(c,vec3(1.,.97,.93),.35*b);}
    if(tag==9||tag==11){float k=up_(e.x,1.1,2.4,4.6);d+=(q-vec2(-.06,-.10))*.34*k+vec2(.004*sin(uT*31.),.005*sin(uT*27.))*k;if(tag==11){c*=1.+.06*sin(uT*7.+h*9.);s*=1.+.6*k;}}
    e=uEv[o+2];if(tag==4||tag==8||tag==2){float r=abs(q.x-e.y),f=(r-e.x*.8)/.3,w=exp(-f*f)*exp(-e.x*.4);c=mix(c,c*vec3(1.2,1.1,.85)+.14,w);s*=1.+.3*w;}
    if(tag==10){float k=uEv[o+3].x;float u=clamp((k-abs(q.x)*.25)/.7,0.,1.);d.y+=.10*sin(3.14159*u);}
  }else if(pic==3){
    float n=uMood.x;if(tag==8)c=mix(c*(1.+.05*sin(uT*3.1)+.03*sin(uT*7.7+h*9.)),vec3(.17,.18,.44),n);if(tag==7)c=mix(c*(1.+.03*sin(uT*3.1)),vec3(.46,.50,.84),n);if(tag==5)c=mix(c,c*vec3(.55,.62,.95),n);
    if(tag==1){c=mix(c,c*vec3(.72,.76,.92),n);float st=step(.945,h)*n;c=mix(c,vec3(1.,.97,.82),st*(.75+.25*sin(uT*2.2+h*900.)));s*=1.-.45*st;}
    if(tag==9){d+=vec2(.09*(q.y-.6)*sin(uT*.5+q.y*5.),.012*sin(uT*.7+h*6.));}
    e=uEv[o+2];t=e.x;if(tag==4)d.x+=.018*sin(t*32.)*exp(-t*2.6)*smoothstep(-.2,.5,q.y);if(tag==15&&t<9.){float f=max(0.,t-h*.5);float y=.9*f*f;float gone=step(q.y+.15,y);d.y-=min(y,q.y+.15);d.x+=.05*sin(f*5.+h*9.)*min(1.,f);s*=(1.-gone)+smoothstep(5.,8.5,t)*gone;if(t>5.)d.y=0.;}
    if(tag==2)pond(uEv[o+3],q,2.2,d,c);
  }else if(pic==4){
    float n=uMood.y;if(tag==6||tag==4)c=mix(c*(1.+.05*sin(uT*5.+h*9.)),vec3(.30,.30,.58),n);if(tag==7){c=mix(c*(1.+.10*sin(uT*2.6+h*60.)),vec3(.36,.40,.70),n);d.x+=.010*sin(uT*2.+q.y*40.);}if(tag==2){d.x+=.006*sin(uT*1.7+q.y*50.);pond(uEv[o+3],q,2.4,d,c);}
    if(tag==9||tag==10||tag>=13){float k=tag>=13||q.x>.1?0.:1.;d.y+=.008*sin(uT*1.9+floor(q.x*3.)*2.)*(.4+k);}
    if(tag==9){e=uEv[o+2];float u=clamp((e.x-.25*abs(q.x-.5))/5.2,0.,1.),k=sin(3.14159*u);d.y+=k*(.42+.22*sin(floor(q.x*3.1)*7.));d.x+=.07*sin(12.566*u+floor(q.x*3.1));}
  }else if(pic==5){
    if(tag==2)d.x+=.007*sin(uT*.9+q.y*5.+h*2.);
    if(tag==8||tag==9){float L=q.x<.12?0.:1.;vec2 m=L<.5?vec2(uE0):vec2(uE1),r=q-m;if(tag==9)d+=uEyes.zw*vec2(.040,.024);float b=L<.5?uEyes.x:uEyes.y,edge=mix(.075,-.055,b)-.10*r.x*r.x*4.;float y=r.y+d.y;if(b>.02&&y>edge-.004){float ln=smoothstep(.022,.008,abs(y-edge));c=mix(vec3(.80,.60,.74),vec3(.22,.13,.36),ln*b);d*=0.;}}
    if(tag==7){float k=uMood.z;float x=(q.x-uM.x)/.20;d.y+=.040*k*x*x;d.x+=.045*k*x;}
    if(tag==10)d.y+=.030*uMood.z+.05*uMood.w;
  }else if(pic==6){
    if(tag==1){float k=sin(uT*2.3)*.5+.5;d+=vec2(-.020,.010)*k*k;}
    if(tag==14||tag==1){e=uEv[o];t=e.x;float u=clamp(t/2.6,0.,1.),k=sin(3.14159*u);if(tag==14){d+=vec2(.06,.22)*k;about(q,vec2(-.05,.50)+vec2(.06,.22)*k,-.5*k,d);}}
    if(tag==15)c=mix(c,vec3(.98,.86,.52),.0);
  }
}`;
const PAINT_V = /* glsl */`
in vec4 iP,iQ,iS,iA,iB,iU,iV; in float iW; out vec3 vUb; out vec3 vN,vT,vX; flat out vec3 vCa,vCb; out float vK,vZ; flat out float vFar;
uniform vec3 uEa,uEb,uFa,uFb,uRa,uRb,uUa,uUb,uEye,uAt[2]; uniform ivec2 uPic; uniform vec4 uSlide,uGust[3],uTake[2],uTook[2]; uniform vec2 uLoose; uniform vec4 uSeat,uSeatD;
${LIVE}
vec3 turn(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
vec4 wind(vec3 a,float t){return vec4(a*sin(t*.5),cos(t*.5));} vec4 mulq(vec4 a,vec4 b){return vec4(a.w*b.xyz+b.w*a.xyz+cross(a.xyz,b.xyz),a.w*b.w-dot(a.xyz,b.xyz));}
void main(){
  vec4 q=normalize(iQ);vec3 X=iP.xyz;float kind=floor(iP.w),h=fract(iP.w),ta=iA.a*255.+.5,tb=iB.a*255.+.5;int ga=int(ta/16.),gb=int(tb/16.);
  // from which side are you looking at it?
  vec3 ea=normalize(uEa-X),eb=normalize(uEb-X),e=normalize(uEye-X);float k=clamp(.5+.5*dot(e,eb-ea)/(1.-dot(ea,eb)),0.,1.);vK=k;float layer=k<.5?mod(ta,16.):mod(tb,16.);k=smoothstep(.15,.85,k);vec2 s=mix(iS.xy,iS.zw,k);
  // being hung up again for the next pair: it slides along the line you're looking down, so you can't tell
  if(uSlide.x>0.){X=mix(X,iU.xyz,uSlide.x);s=mix(s,vec2(iU.w,iW),uSlide.x);vec4 g=normalize(iV);q=normalize(mix(q,dot(g,q)<0.?-g:g,uSlide.x));}
  if(kind==uSlide.y)s*=uSlide.z;
  if(kind>.5)s*=smoothstep(.004,.05,kind<1.5?vK:1.-vK); // the odd ones out, who've only got a job in one of the two, keep out of the other
  if(uSeat.w>0.)s*=1.-uSeat.w*smoothstep(uSeatD.w-.004,uSeatD.w+.004,dot(normalize(X-uSeat.xyz),uSeatD.xyz)); // out of his way
  // where that is in each picture
  vec3 ra=X-uEa,rb=X-uEb;float za=dot(ra,uFa),zb=dot(rb,uFb);vec2 qa=vec2(dot(ra,uRa),dot(ra,uUa))/(za*.36),qb=vec2(dot(rb,uRb),dot(rb,uUb))/(zb*.36);
  vec2 da=vec2(0.),db=vec2(0.);vec3 ca=iA.rgb,cb=iB.rgb;float sa=1.,sb=1.;if(k<.97)live(uPic.x,0,ga,qa,h,da,ca,sa);if(k>.03)live(uPic.y,6,gb,qb,h,db,cb,sb);vCa=ca;vCb=cb;s*=mix(sa,sb,k);
  X+=(uRa*da.x+uUa*da.y)*za*.36*(1.-k)+(uRb*db.x+uUb*db.y)*zb*.36*k;
  // loose paint swings about. The middle of a picture stops swinging first
  float rr=length(mix(qa,qb,step(.5,k))*vec2(.6,.9));float lo=clamp(uLoose.x*1.75-(1.-min(1.,rr))*.75,0.,1.)*uLoose.y;
  if(lo>.001){float a=h*6.2832,t=uT*(.5+.4*fract(h*17.));X+=lo*vec3(2.2*sin(t+a)+1.2*sin(uT*.31+X.y*.06),2.*cos(t*.83+a*3.),2.2*sin(t*.71+a*5.)+1.2*cos(uT*.27+X.y*.05));q=mulq(wind(normalize(vec3(sin(a*9.),cos(a*7.),sin(a*5.)+.3)),lo*.42*sin(t*1.3+a*2.)),q);}
  for(int i=0;i<3;i++){vec4 g=uGust[i];if(g.w>6.)continue;vec3 r=X-g.xyz;float l=length(r)+.01,t=g.w-l/62.;if(t<0.)continue;float am=exp(-1.15*t)*exp(-l*.017)*(1.-smoothstep(4.,6.,g.w));vec3 dir=normalize(r/l+.55*vec3(sin(h*40.),.35+cos(h*31.),sin(h*23.)));X+=dir*sin(t*4.3)*am*13.*(.4+.9*fract(h*11.));q=mulq(wind(normalize(cross(dir,vec3(.2,1.,.1))),sin(t*5.1)*am*2.1),q);}
  // the ones you've got hold of
  for(int i=0;i<2;i++){vec4 g=uTake[i];if(g.w<=.0)continue;vec3 r=iP.xyz-uAt[i];if(uSlide.x>0.)r=X-uAt[i];float al=dot(r,g.xyz);if(al<4.)continue;float off=length(r/al-g.xyz);if(off>uTook[i].w+.85*s.x/al*(.8+.4*h))continue;float a=h*39.+uT*(.5+fract(h*5.)),b=fract(h*57.),w=smoothstep(0.,1.,clamp(g.w*1.35-.35*b,0.,1.));vec3 home=uTook[i].xyz+1.7*pow(b,.4)*vec3(sin(a)*cos(h*77.),sin(h*61.+uT*.6),cos(a));X=mix(X,home,w)+vec3(sin(a),1.,cos(a))*9.*sin(3.14159*w)*.6;s*=mix(1.,min(1.,.34/max(s.y,.2)),w);q=mulq(wind(vec3(0.,1.,0.),w*(uT*.7+h*9.)),q);}
  // right up against your nose is too near to see
  float zz=dot(X-uEye,normalize(uEye)*-1.);s*=smoothstep(1.5,7.,length(X-uEye));
  float u=position.x,v=position.y,cv=fract(layer*.377)-.40;vec3 l=vec3(u*s.x,v*s.y,s.y*(.30-.42*v*v)-s.x*.16*(u*u-.33)*cv),n=normalize(vec3(.32*u*cv,.62*v,1.));
  vec3 w=X+turn(q,l);vN=turn(q,n);vT=turn(q,vec3(1.,0.,0.));vX=w;vUb=vec3(u*.5+.5,v*.5+.5,floor(layer));vec4 m=viewMatrix*vec4(w,1.);vZ=-m.z;vFar=0.;gl_Position=projectionMatrix*m;
}`;
const PAINT_F = /* glsl */`precision highp sampler2DArray;
layout(location=0) out vec4 oC; layout(location=1) out vec4 oD;
in vec3 vUb; in vec3 vN,vT,vX; flat in vec3 vCa,vCb; in float vK,vZ; flat in float vFar; uniform sampler2DArray uBrush; uniform vec3 uEye,uSun; uniform vec4 uAir; uniform sampler2D uNz;
void main(){
  vec4 b=texture(uBrush,vUb);float a=(b.a-.5)/max(fwidth(b.a),.02)+.5;if(a<.02)discard;
  vec3 N=normalize(vN),T=normalize(vT),V=normalize(uEye-vX);float fc=dot(N,V)<0.?-1.:1.;N*=fc;vec3 B=cross(N,T)*fc;vec2 sl=b.rg-.5;
  // close to, there are hairs in it
  float near=smoothstep(.0045,.0008,fwidth(vUb.x));if(near>0.){vec2 g=vec2(vUb.x*5.+vUb.z*3.7,vUb.y*46.+vUb.z*9.);float n0=texture(uNz,g/64.).r,n1=texture(uNz,(g+vec2(0.,.35))/64.).r;sl.y+=(n0-n1)*.55*near;}
  vec3 M=normalize(N+1.55*(sl.x*T+sl.y*B));
  // two colours on the one brush. One picture sees this side of the ridges, and the other picture sees that side
  float kk=smoothstep(b.b*.7-.05,b.b*.7+.35,smoothstep(.12,.88,vK));vec3 c=mix(vCa,vCb,kk);
  float d0=dot(N,uSun),d=dot(M,uSun);c*=1.+.09*d0+.50*(d-d0);c*=.93+.14*b.b;c+=vec3(.05,.03,.07)*max(0.,-(d-d0));
  float sp=pow(max(0.,dot(M,normalize(uSun+V))),38.);c+=sp*.26*(.45+.55*c);
  c=mix(c,uAir.rgb,uAir.a*smoothstep(62.,185.,vZ));
  oC=vec4(c,a);oD=vec4(vZ,0.,0.,1.);
}`;
// weather. Snow in one picture and rain in another, and petals on the hill. Which, how much, and which way it's going
const FALL_V = /* glsl */`
in vec4 iR; out vec3 vUb; out vec3 vN,vT,vX; flat out vec3 vCa,vCb; out float vK,vZ; flat out float vFar; uniform vec4 uFall; uniform float uT,uFell; uniform vec3 uEye;
void main(){int m=int(uFall.x);vec3 X;vec3 c;vec2 s;vec3 D=vec3(0.,1.,0.);float h=iR.w;
  if(m==3){X=vec3(iR.x*130.-65.+5.*sin(uT*.6+h*20.),mod(iR.y*120.-uFell*7.*(.7+.6*h),120.)-60.,iR.z*130.-65.+5.*cos(uT*.5+h*31.));s=vec2(.62,.30)*(.5+.8*h);c=mix(vec3(.80,.80,.98),vec3(1.,.93,.95),h);D=normalize(vec3(sin(uT+h*30.),.6,cos(uT*.8+h*11.)));}
  else if(m==4){X=vec3(iR.x*130.-65.,mod(iR.y*130.-uFell*105.*(.85+.3*h),130.)-65.,iR.z*130.-65.);s=vec2(1.3+1.3*h,.055);c=mix(vec3(.80,.82,.98),vec3(1.,.92,.78),step(.7,h));D=normalize(vec3(.20,1.,.12));}
  else{vec3 r=iR.xyz;float t=uFell*(.5+.6*h);X=vec3(0.,0.,0.);float a=r.x*6.2832+t*.55;X=vec3(sin(a)*(30.+34.*r.z),(r.y-.5)*70.+5.*sin(t*1.7+h*20.),cos(a)*(30.+34.*r.z));s=vec2(.62,.30)*(.6+.8*h);c=mix(vec3(.80,.12,.20),vec3(1.,.42,.22),h);D=normalize(vec3(sin(t*3.+h*9.),cos(t*2.3+h*5.),sin(t*2.+h*3.)));}
  s*=step(fract(h*7.13),uFall.y)*smoothstep(12.,42.,length(X-uEye));vec3 V=normalize(uEye-X),B=normalize(cross(V,D)),N=cross(D,B);vec3 w=X+D*position.x*s.x+B*position.y*s.y;vN=normalize(N+B*position.y*.6);vT=D;vX=w;vCa=vCb=c;vK=0.;vFar=0.;vUb=vec3(position.xy*.5+.5,floor(h*15.9));vec4 v=viewMatrix*vec4(w,1.);vZ=-v.z;gl_Position=projectionMatrix*v;}`;

// ---------------------------------------------------------------- the last coat
// No line and no ink. Bare canvas where there's no paint, a bit of shadow where one dab hangs over another, and light that spreads
const hand_ = { id: 'dabs', u: { uPaint: { value: null }, uDeep: { value: null }, uCanvas: { value: new THREE.Vector3(.86, .81, .72) }, uGlare: { value: .3 } } };
function paintHand(lib) { return /* glsl */`layout(location=0) out vec4 o; in vec2 vUv; uniform sampler2D uPaint,uDeep,tPaper; uniform vec3 uCanvas; uniform vec2 uRes; uniform float uPx,uAsp,uGlare;
${lib}
void main(){vec2 px=vUv*uRes/uPx;vec4 pp=texture(tPaper,vUv*vec2(uAsp/1.6,1.)*.98+.005);vec3 c=texture(uPaint,vUv).rgb;float z=texture(uDeep,vUv).r;vec2 e=uPx/uRes;
  // the weave. Over, under
  vec2 g=px/3.1;vec2 i=floor(g),f=fract(g)-.5;float ov=mod(i.x+i.y,2.);float th=ov>.5?.5-abs(f.y)*(1.2+.4*vn(i*.7)):.5-abs(f.x)*(1.2+.4*vn(i.yx*.7));float weave=.90+.17*th+.10*(vn(px*.012)-.5)+.07*(pp.r-.5);
  float bare=z<=0.?1.:0.;c*=mix(1.,weave,bare);
  float zz=z<=0.?999.:z,sh=0.;for(int k=1;k<5;k++){float q=texture(uDeep,vUv+vec2(-.8,1.)*e*float(k)*.75).r;if(q>0.&&q<zz-.5)sh+=.25*(1.-.12*float(k));}c*=1.-sh*mix(.24,.34,bare)*vec3(1.,.94,.72);
  // what's bright spreads a little into the air round it
  vec3 b=vec3(0.);for(int k=0;k<8;k++){float a=float(k)*.7854+.4;vec2 q=vec2(cos(a),sin(a))*vec2(1./uAsp,1.);b+=textureLod(uPaint,vUv+q*.030,4.).rgb+textureLod(uPaint,vUv+q*.075,5.5).rgb;}b/=16.;b=max(vec3(0.),b-.56)*2.;c=1.-(1.-min(c,1.))*(1.-b*uGlare);
  o=vec4(clamp(c,0.,1.),1.);}`; }

export const info = { lights: 1, draw: paintHand, hand: hand_ };
export const print = [0x2c2a5c, 0x5b5f9c, 0xa79bc0, 0xe6c9a8, 0xf3ead6];
export const says = [["Stand over here."], ["Over here again."]];
export const surf = {};

// ---------------------------------------------------------------- the visit
export async function make(G, room, shapes) {
  const low = G.Q.low, calm = G.calm, r = G.I.r, W3 = (x, y, z) => new THREE.Vector3(x, y, z), W4 = (x = 0, y = 0, z = 0, w = 0) => new THREE.Vector4(x, y, z, w), num = value => ({ value });
  const pixels = async u => { const im = (await G.tex(u)).image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); return { w: im.width, h: im.height, d: x.getImageData(0, 0, im.width, im.height).data }; };
  const raw = await Promise.all([...NAMES, 'painter'].map(async n => ({ im: await pixels(`art/dabs/${n}.jpg`), mp: await pixels(`art/dabs/${n}.png`) }))), maps = raw.map(o => ({ w: o.mp.w, h: o.mp.h, d: o.mp.d.slice() }));
  // ---- somebody in the back does the hanging. The first pair has to be up before you come in, and the others get done while you're looking at it
  const N0 = low ? 6500 : 11000, N1 = low ? 4000 : 7000, visit = +(new URLSearchParams(location.search).get('visit') ?? (G.tally.been.filter(b => b[0] === 'dabs').length || (G.seen().includes('dabs') ? 1 + Math.floor(Math.random() * 3) : 0)));
  const work = (hang, raw, N0, N1) => { const H = hang(), P = [], pic = i => P[i] ||= H.dabs(raw[i].im, raw[i].mp, N0, N1, i * 17 + 5); return m => m.spray ? H.spray(m.A, H.dabs(raw[6].im, raw[6].mp, 2600, 420, 77, 1.15), 5) : H.deal(m.A, m.B, pic(m.a), pic(m.b), m.id * 13 + 9, m.gap); };
  let crew = null, here = null; const jobs = {}, ask = m => new Promise((ok, no) => { jobs[m.id] = ok; const self_ = () => { here ||= work(hang, raw, N0, N1); setTimeout(() => ok(here(m)), 0); }; if (crew) crew.postMessage(m); else self_(); });
  try { const url = URL.createObjectURL(new Blob([`const work=${work};const hang=${hang};let go;onmessage=e=>{const m=e.data;if(m.raw){go=work(hang,m.raw,m.N0,m.N1);return;}const D=go(m);postMessage({id:m.id,D},Object.values(D).filter(x=>x.buffer).map(x=>x.buffer));}`], { type: 'text/javascript' })); crew = new Worker(url); const mine = {}; crew.onmessage = e => { delete mine[e.data.id]; jobs[e.data.id](e.data.D); }; const post = crew.postMessage.bind(crew); crew.postMessage = m => { if (m.id !== undefined) mine[m.id] = m; post(m); }; crew.onerror = e => { e.preventDefault?.(); const left = Object.values(mine); crew = null; for (const m of left) ask(m).then(jobs[m.id]); }; crew.postMessage({ raw, N0, N1 }); room.bin.push(() => { crew?.terminate(); URL.revokeObjectURL(url); }); } catch { crew = null; }
  const E = EL.map((e, k) => stand(k * STEP, e)), T = EL.map((e, k) => stand(k * STEP, HIGH)), edges = []; for (let k = 0; k < 5; k++) edges.push({ id: k, a: k, b: (k + 1) % 5, A: E[k], B: E[(k + 1) % 5] }); for (let k = 0; k < 5; k++) edges.push({ id: 5 + k, a: k, b: 5, A: E[k], B: T[k] });
  // where the painter's got to today. He only makes sense from one spot
  const seat = [2, 0, 3, 1][visit % 4], him = { a: seat + .5, E: null, k: 0 }; { const p = mix(EL[seat], EL[(seat + 1) % 5], .5); him.E = stand(him.a * STEP, p); const f = him.E.f, r_ = him.E.r, u_ = him.E.u; const d = [0, 1, 2].map(i => f[i] + r_[i] * .045 + u_[i] * .022), l = Math.hypot(...d); him.gap = edges[seat].gap = [...him.E.e, d[0] / l, d[1] / l, d[2] / l, Math.cos(.275)]; }

  // ---- on to the graphics card
  const bt = new THREE.DataArrayTexture(shapes.brush.d, BW, BH, BN); Object.assign(bt, { format: THREE.RGBAFormat, type: THREE.UnsignedByteType, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true });
  const nz = (() => { const d = new Uint8Array(64 * 64); let s = 5; for (let i = 0; i < d.length; i++) d[i] = (s = s * 16807 % 2147483647) >> 8 & 255; const t = new THREE.DataTexture(d, 64, 64, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
  const flat = (nu, nv) => { const p = [], ix = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) p.push(i / nu * 2 - 1, j / nv * 2 - 1, 0); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); } return [new THREE.Float32BufferAttribute(p, 3), ix]; }, [sheet, tris] = flat(low ? 3 : 4, 2);
  const most = (N0 + N1) * 2, dyn = (a, n, z) => { const b = new THREE.InstancedBufferAttribute(a, n, z); b.setUsage(THREE.DynamicDrawUsage); return b; }, slideU = dyn(new Float32Array(most * 4), 4), slideV = dyn(new Int16Array(most * 4), 4, true), slideW = dyn(new Float32Array(most), 1);
  const smear = D => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', sheet); g.setIndex(tris); const A = (k, a, n, z) => g.setAttribute(k, new THREE.InstancedBufferAttribute(a, n, z)); A('iP', D.pos, 4); A('iQ', D.q, 4, true); A('iS', D.s, 4); A('iA', D.ca, 4, true); A('iB', D.cb, 4, true); g.setAttribute('iU', slideU); g.setAttribute('iV', slideV); g.setAttribute('iW', slideW); g.instanceCount = D.n; return g; };
  const many = (n, z) => ({ value: Array.from({ length: n }, () => W4(0, 0, 0, z)) }), ev = Array.from({ length: 7 }, () => Array.from({ length: 6 }, () => W4(99, 0, 0, 0)));
  const u = { uBrush: num(bt), uNz: num(nz), uEye: num(V()), uSun: num(V(-.5, .7, .5).normalize()), uAir: num(W4(.86, .81, .72, 0)), uT: num(0), uSlide: num(W4(0, 9, 1, 0)), uGust: many(3, 99), uTake: many(2, 0), uTook: many(2, 0), uAt: { value: [W3(0, 0, 0), W3(0, 0, 0)] }, uLoose: num(new THREE.Vector2(1, 1)), uSeat: num(W4()), uSeatD: num(W4()), uMood: num(W4()), uEyes: num(W4()), uHat: num(W4(...HATS[visit % 4])), uEv: many(12, 0), uPic: num(new THREE.Vector2()) }; for (const k of ['Ea', 'Eb', 'Fa', 'Fb', 'Ra', 'Rb', 'Ua', 'Ub']) u['u' + k] = num(V());
  const paint = (v, u) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: v, fragmentShader: low ? PAINT_F.replace('a<.02', 'a<.5') : PAINT_F, uniforms: u, side: THREE.DoubleSide, alphaToCoverage: !low }), mat = paint(PAINT_V, u), scene = new THREE.Scene(), put = (g, m) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.visible = false; scene.add(o); room.bin.push(g); return o; };
  const aim = (u, A, B, a, b) => { for (const [n, s] of [['a', A], ['b', B]]) { u['uE' + n].value.set(...s.e); u['uF' + n].value.set(...s.f); u['uR' + n].value.set(...s.r); u['uU' + n].value.set(...s.u); } u.uPic.value.set(a, b); };
  const hangUp = e => ask({ id: e.id, a: e.a, b: e.b, A: e.A, B: e.B, gap: e.gap }).then(D => { if (gone) return; e.D = D; e.m = put(smear(D), mat); });
  const u2 = { ...u, uSlide: num(W4(0, 0, 0, 0)), uPic: num(new THREE.Vector2()), uTake: many(2, 0), uSeat: num(W4()), uLoose: num(new THREE.Vector2(0, 0)), uEv: many(12, 0) }; for (const k of ['Ea', 'Eb', 'Fa', 'Fb', 'Ra', 'Rb', 'Ua', 'Ub']) u2['u' + k] = num(V()); aim(u2, him.E, stand(him.a * STEP + 1, 0), 6, 6); const m2 = paint(PAINT_V, u2);
  const NF = low ? 700 : 1500, u3 = { ...u, uFall: num(W4()), uFell: num(0) }, m3 = paint(FALL_V, u3), fg = new THREE.InstancedBufferGeometry(); { const [p, ix] = flat(1, 1), a = new Float32Array(NF * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); fg.setAttribute('position', p); fg.setIndex(ix); fg.setAttribute('iR', new THREE.InstancedBufferAttribute(a, 4)); fg.instanceCount = NF; } const fall = put(fg, m3);
  const show = new THREE.WebGLRenderTarget(4, 4, { count: 2, samples: low ? 0 : 4, type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); Object.assign(show.textures[0], { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); Object.assign(show.textures[1], { type: THREE.HalfFloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); room.bin.push(bt, nz, mat, m2, m3, show); hand_.u.uPaint.value = show.textures[0]; hand_.u.uDeep.value = show.textures[1];

  // ---- what's where in the pictures, for fingers
  const cen = maps.map(m => { const o = {}; for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { const t = m.d[(y * m.w + x) * 4 + 2] & 15, c = o[t] ||= [0, 0, 0]; c[0] += (x + .5) / m.w * 3 - 1.5; c[1] += 1 - (y + .5) / m.h * 2; c[2]++; } for (const t in o) { o[t][0] /= o[t][2]; o[t][1] /= o[t][2]; } return o; });
  const tag = (p, x, y) => { const m = maps[p], i = Math.floor((x / 3 + .5) * m.w), j = Math.floor((.5 - y / 2) * m.h); return i < 0 || j < 0 || i >= m.w || j >= m.h ? -1 : m.d[(j * m.w + i) * 4 + 2] & 15; };
  // a finger's fatter than a hat
  const feel = (p, x, y, fat) => { const like = FIRST[p]; let best = tag(p, x, y), b = like.indexOf(best); for (let i = 0; i < 16; i++) { const R = fat * (i < 8 ? .5 : 1), t = tag(p, x + R * Math.cos(i * .785), y + R * Math.sin(i * .785)), k = like.indexOf(t); if (k >= 0 && (b < 0 || k < b)) { b = k; best = t; } } return best; };

  // ---- where you are
  const RIGHT = 1, S = { a: 0, b: 0, k: 0, m: 'ring', v: 0, off: 0, r: R, park: null, left: null, wait: 0, dir: RIGHT, e: null, slide: null, loose: 1, wx: 0, wy: 0, lx: 0, ly: 0, held: 0, seen: new Set(), t: 0, open: 0, been: 0, sat: 0, act: 0, end: 0, zoom: 0, night: [0, 0, 0], lamp: 0, dark: 0, blink: 0, next: 2, took: -1, gust: 0, up: 0, fell: 0, tint: [...TINT[0]] };
  let gone = false; room.bin.push(() => { gone = true; });
  const first = [0, 2, 4, 1, 3][visit % 5], start = edges[first]; await hangUp(start);
  { const rest = [(first + 1) % 5, 5 + first, (first + 4) % 5, (first + 2) % 5, 5 + (first + 1) % 5, (first + 3) % 5, 5 + (first + 2) % 5, 5 + (first + 4) % 5, 5 + (first + 3) % 5]; for (const i of rest) hangUp(edges[i]); him.m = put(start.m.geometry, m2); ask({ id: 99, spray: 1, A: him.E }).then(D => { if (gone) return; room.bin.push(him.m.geometry = smear(D)); him.ok = 1; }); const q = new URLSearchParams(location.search); if (q.has('test')) for (const i of (q.get('hang') || '').split(',')) if (i) while (!(i === 'him' ? him.ok : edges[+i].m)) await new Promise(ok => setTimeout(ok, 50)); } // the last bit's only for taking test pictures
  const pics = () => S.m === 'up' ? (S.b < .5 ? S.k : 5) : ((Math.round(S.a) % 5) + 5) % 5;
  // hang everything up again for the next pair. From where you're standing each dab only slides along the line you're looking down, so you never see it go
  const change = to => { const from = S.e; if (from === to || S.slide || !to.m) return; const n = pics(), fa = from.a === n, ta = to.a === n, fi = fa ? from.D.ia : from.D.ib, F = from.D, D = to.D, inv = to['inv' + n] ||= (() => { const l = ta ? D.ia : D.ib, v = new Int32Array(N0 + N1).fill(-1); for (let c = 0; c < D.n; c++) if (l[c] >= 0) v[l[c]] = c; return v; })(), U = slideU.array, Q = slideV.array, W = slideW.array, s0 = ta ? 0 : 2, f0 = fa ? 0 : 2;
    for (let c = 0; c < F.n; c++) { const i = fi[c], j = i < 0 ? -1 : inv[i], o = c * 4; if (j < 0) { for (let e = 0; e < 3; e++) U[o + e] = F.pos[o + e]; U[o + 3] = F.s[o + f0]; W[c] = F.s[o + f0 + 1]; for (let e = 0; e < 4; e++) Q[o + e] = F.q[o + e]; } else { const p = j * 4; for (let e = 0; e < 3; e++) U[o + e] = D.pos[p + e]; U[o + 3] = D.s[p + s0]; W[c] = D.s[p + s0 + 1]; for (let e = 0; e < 4; e++) Q[o + e] = D.q[p + e]; } } slideU.needsUpdate = slideV.needsUpdate = slideW.needsUpdate = true; S.slide = { t: 0, to, out: fa ? 2 : 1, in: ta ? 2 : 1 }; };
  const wear = e => { if (S.e?.m) S.e.m.visible = false; S.e = e; e.m.visible = true; aim(u, e.A, e.B, e.a, e.b); if (S.took >= 0 && S.at !== e.a && S.at !== e.b) drop(); };
  const where = () => { if (S.m === 'up') { const k = S.k; return [k * STEP, mix(EL[k], HIGH, S.b)]; } const i = Math.floor(S.a), f = S.a - i, g = f * f * (3 - 2 * f), k = ((i % 5) + 5) % 5; return [S.a * STEP, mix(EL[k], EL[(k + 1) % 5], g)]; };
  const spot = () => S.m === 'up' ? (S.b > .5 ? T[S.k] : E[S.k]) : E[pics()];

  // ---- noises
  const snd = f => { const s = G.sound; if (!s.on || !s.c) return; try { f(s, s.c.currentTime + .01, F_); } catch (e) { console.warn(e); } };
  const gust = (p, k = 1) => { const g = u.uGust.value[S.gust = (S.gust + 1) % 3]; g.set(p.x, p.y, p.z, 0); snd(N.gust); };
  function drop() { if (S.took < 0) return; S.took = -1; snd(N.drop); }
  function take(h) { const i = S.hand_ = 1 - (S.hand_ || 0), c = G.cam.position; u.uAt.value[i].copy(c); u.uTake.value[i].set(h.d.x, h.d.y, h.d.z, .001); u.uTook.value[i].set(0, 0, 0, .032); S.took = i; S.at = pics(); snd(N.take); }
  const set = (p, i, x = 0, y = 0, w = 1) => ev[p][i].set(0, x, y, w), busy = (p, i, t) => ev[p][i].x < t;
  // touch something in a picture
  function touch(p, x, y, h) { const g = feel(p, x, y, G.touch.input.mouse ? .035 : .075), c = cen[p]; S.act = S.t;
    if (g === 14 || (g === 13 && (p === 2 || p === 3 || p === 4))) { if (!busy(p, 0, p === 1 ? 3.7 : 1.7)) { set(p, 0, ...c[14]); snd(N.hat); } return true; }
    if (p === 0) { if (g === 9 || g === 13) { set(0, 1); snd(N.boat); return true; } if (g === 2) { set(0, 3, ...c[2]); snd(N.sun); return true; } if (g === 3 || g === 7) { set(0, 2, x, y); snd(N.drip); return true; } }
    if (p === 1) { if (g === 7 || g === 13) { if (!busy(1, 2, 5.6)) { set(1, 2); snd(N.lift); } return true; } if (g === 4 || g === 5) { if (!busy(1, 1, 4)) { set(1, 1, x, y); snd(N.petals); } return true; } if (g === 2 || g === 1) { set(1, 3); snd(N.gust); return true; } }
    if (p === 2) { if (g === 9 || g === 11 || g === 12) { if (!busy(2, 1, 4)) { set(2, 1); snd(N.whistle); } return true; } if (g === 10) { set(2, 3); snd(N.hop); return true; } if (g !== 7 && g >= 0) { set(2, 2, x, y); snd(N.glass); return true; } }
    if (p === 3) { if (g === 8 || g === 7) { S.dark = 1 - S.dark; snd(S.dark ? N.out : N.lit); return true; } if (g === 4 || g === 15) { if (!busy(3, 2, 6)) { set(3, 2); snd(N.shake); } return true; } }
    if (p === 4) { if (g === 9 || g === 10) { if (!busy(4, 2, 5)) { set(4, 2); snd(N.brolly); } return true; } if (g === 4 || g === 6) { S.lamp = 1 - S.lamp; snd(S.lamp ? N.out : N.lit); return true; } if (g === 2 || g === 7) { set(4, 3, x, y); snd(N.drip); return true; } }
    if (p === 5) { if (g === 8 || g === 9) { S.wink = x < FACE.m[0] ? 1 : 2; S.blink = 0; snd(N.wink); return true; } if (g === 7) { S.grin = 4; snd(N.wink); return true; } }
    return false; }
  const show_ = p => ({ 0: () => { set(0, 1); snd(N.boat); }, 1: () => { set(1, 1, -.2, -.5); snd(N.petals); }, 2: () => { set(2, 1); snd(N.whistle); }, 3: () => { S.dark = 1 - S.dark; snd(S.dark ? N.out : N.lit); }, 4: () => { set(4, 2); snd(N.brolly); }, 5: () => { S.grin = 4; } })[p]?.();

  const jump = (a, b = -1, t = 5) => { Object.assign(S, { open: 0, r: R, off: 0, v: 0, slide: null, left: null, sat: 0 }); if (b >= 0) { S.m = 'up'; S.k = a; S.b = b; S.park = b === 1 ? 5 : b === 0 ? a : null; wear(edges[5 + a]); } else { S.m = 'ring'; S.a = a; const i = Math.floor(a); wear(edges[edges[i % 5].m ? i % 5 : (i + 4) % 5]); S.park = i === a ? a : null; } S.loose = S.park === null ? 1 : 0; S.tint = [...(b < 0 && a === him.a ? HIS : TINT[pics()])]; if (S.park !== null) S.seen.add(pics()); };
  const room_ = { own: true, jump, show_, arrive_: () => { score.hit = 1; snd(N.click); }, poke_: (p, i, x = 0, y = 0) => set(p, i, x, y), show: 135, press: 'walk in', S, edges, him,
    enter() { Object.assign(S, { a: first + .47, m: 'ring', v: 0, r: R * .36, park: null, left: null, open: 1, slide: null, t: 0, end: 0, zoom: 0, sat: 0, off: 6 * PI / 180, took: -1, seen: new Set(), dir: RIGHT, loose: 1, tint: [...TINT[first]] }); wear(start); score.pic = first; score.near = 0; },
    step(dt, hero, t, s) {
      const I = G.touch.input, late = t > 280, man = s.auto < .5 && !late; S.t = t; u.uT.value += dt * (calm ? .6 : 1); S.sat += dt;
      // ---- what they're asking for
      let X = 0, Y = 0, walk = false; const drag = !I.mouse && Math.hypot(s.x, s.y) > .22; if (man) { if (I.mouse && !Object.keys(I.k).length) { const ax = Math.abs(s.px), ay = Math.abs(s.py); const from = S.park === null ? .52 : .78; X = Math.sign(s.px) * ss(from, .97, ax); Y = Math.sign(s.py) * ss(from, .97, ay); if (ax > ay) Y *= S.park === null ? 1 : 0; else X *= S.park === null ? 1 : 0; } else { X = clamp(s.x * 1.18, -1, 1); Y = clamp(-s.y * 1.18, -1, 1); } S.held = s.held && !drag ? S.held + dt : 0; if (I.btn) S.held += S.held ? 0 : .33; walk = S.held > .32 || !!I.btn; if (walk && I.mouse) X = Y = 0; }
      if (S.open) { const o = S.t / 3.6; if (o >= 1) S.open = 0; else { X = -1; Y = 0; } }
      // ---- nobody there? Then it goes round by itself
      if (!man && !S.open && !S.end) { const top = S.m === 'up', done = S.been >= 5 || t > 88; if (S.park !== null) { const stay = top ? 99 : S.been < 2 ? 7.4 : 6.6; if (S.sat > 2.3 && S.did !== S.park + '' + S.been) { S.did = S.park + '' + S.been; show_(pics()); } if (S.sat > stay) { if (late || (done && S.seen.size > 2 && !S.seen.has(5))) Y = 1; else if (!top) X = S.dir; else Y = -1; } } else if (top) Y = S.up < 0 && !late ? -1 : 1; else X = S.dir; if (S.m === 'ring' && seat === ((Math.floor(S.a) % 5) + 5) % 5) { const d = Math.abs(S.a - Math.floor(S.a) - .5); if (d < .05 && (S.look = (S.look || 0) + dt) < 5.5) X *= .05; else if (d > .2) S.look = 0; } }
      if (S.end) X = Y = 0;
      // ---- the dabs being hung again
      if (S.slide) { const q = S.slide, z = u.uSlide.value; q.t += dt; if (q.t < .62) { z.set(ss(.02, .60, q.t), q.out, 1 - ss(0, .30, q.t), 0); } else if (q.to) { wear(q.to); q.to = null; z.set(0, q.in, 0, 0); } else { z.set(0, q.in, ss(.62, .95, q.t), 0); if (q.t > .95) { S.slide = null; z.set(0, 9, 1, 0); } } }
      // ---- off you go
      const near = S.park !== null, slow = 1 - ss(.14, 0, S.m === 'ring' ? Math.abs(S.a - him.a) : 1) * .55;
      if (near) { S.wait = Math.max(0, S.wait - dt); if (Math.hypot(X, Y) < .25) S.wait = 0; if (S.wait > 0) X = Y = 0; S.v = 0;
        if (S.m === 'ring') { S.a += (S.park - S.a) * (1 - Math.exp(-dt * 7)); const n = pics(), side = Math.abs(Y) > Math.abs(X) && Y > .3 ? 5 + n : Math.abs(X) > .15 ? (X > 0 ? n : (n + 4) % 5) : null; if (side !== null) { const e = edges[side]; if (S.e === e && !S.slide) { S.left = S.park; S.park = null; S.up = 1; if (side >= 5) { S.m = 'up'; S.k = n; S.b = 0; S.left = 0; } else S.dir = Math.sign(X); } else change(e); } else if (S.sat > 1.1 && !S.slide && man === false) { const e = edges[S.dir > 0 ? n : (n + 4) % 5]; if (e !== S.e && !(S.been >= 5)) change(e); } }
        else { const at = S.b > .5 ? 1 : 0; S.b += (at - S.b) * (1 - Math.exp(-dt * 7)); if (at ? Y < -.3 : Y > .3) { S.left = at; S.park = null; S.up = at ? -1 : 1; } else if (!at && Math.abs(X) > .15) { S.m = 'ring'; S.a = S.k; S.park = S.k; } } }
      else { const up = S.m === 'up', p = up ? S.b : S.a, n = Math.round(p), d = p - n, a = Math.abs(d), top = up ? .30 : .245, D = up ? Y : X; let want = D * top * slow * (S.open ? 1.05 : 1); if (up && Math.abs(D) < .2) want = 0; if (!up && man && !walk && Math.abs(D) < .2) want = S.dir * .035; // never quite still, or you can't tell how deep it goes
        // when it's nearly right it wants to be right
        if (n !== S.left || Math.abs(D) < .2) { const g = ss(.24, .06, a); want = mix(want, -d * 2.3, g); if (n !== S.left && Math.abs(D) < .2 && a < .3) want = mix(-Math.sign(d) * .09, want, g); } S.v += (want - S.v) * (1 - Math.exp(-dt * (a < .2 ? 5 : 2.4))); if (up) S.b = clamp(S.b + S.v * dt); else S.a += S.v * dt; if (S.left !== null && Math.abs(p - S.left) > .3) S.left = null; if (S.m === 'ring' && !S.open && Math.abs(S.v) > .03 && Math.abs(X) > .2) S.dir = Math.sign(S.v);
        if (a < .012 && Math.abs(S.v) < .06 && !(S.left === n && Math.abs(D) > .2)) arrive(n); }
      const far = S.m === 'up' ? Math.min(S.b, 1 - S.b) * (HIGH - EL[S.k]) * 57.3 : Math.abs(S.a - Math.round(S.a)) * 72; { const on = ss(4, 20, far) * (S.m === 'up' ? 0 : 1), to = (S.open ? 6 : man ? Y * 17 : 5 * Math.sin(t * .4)) * on * PI / 180; S.off += (to - S.off) * (1 - Math.exp(-dt * 2)); if (far < 6) S.off *= Math.exp(-dt * 5); }
      { const e = 1 - Math.exp(-dt * 3), px = man ? s.px : .5 * Math.sin(t * .37), py = man ? s.py : .4 * Math.sin(t * .29 + 1), q = S.slide ? .15 : 1; S.lx += (px * q - S.lx) * e; S.ly += (py * q - S.ly) * e; if (walk) { S.wx += (s.px - S.wx) * e; S.wy += (s.py - S.wy) * e; } }
      if (S.open) { const o = clamp(S.t / 3.5); S.r = mix(R * .36, R, o * o * (3 - 2 * o)); } else if (walk && S.m === 'up' && near && S.b > .5) finish(); else if (walk) S.r = Math.max(9, S.r - dt * 21 * ss(.3, 1.2, S.held)); else S.r += (R - S.r) * (1 - Math.exp(-dt * 1.35));
      const L = ss(1.0, 13, far + Math.abs(S.off) * 57.3 * .8); S.loose += (L - S.loose) * (1 - Math.exp(-dt * 5)); u.uLoose.value.set(S.loose, calm ? .35 : 1);
      // ---- how the pictures are getting on
      for (const p of ev) for (const e of p) e.x = Math.min(99, e.x + dt); for (let i = 0; i < 6; i++) { u.uEv.value[i].copy(ev[S.e.a][i]); u.uEv.value[i + 6].copy(ev[S.e.b][i]); u2.uEv.value[i].copy(ev[6][i]); u2.uEv.value[i + 6].copy(ev[6][i]); } for (const g of u.uGust.value) g.w = Math.min(99, g.w + dt); const M = u.uMood.value, soft = (k, a, r) => { M[k] += (a - M[k]) * (1 - Math.exp(-dt * r)); }; soft('x', S.dark, 5); soft('y', S.lamp, 5); S.grin = Math.max(0, (S.grin || 0) - dt); soft('z', S.grin > 0 ? 1 : S.m === 'up' && near ? .35 : 0, 3); soft('w', S.grin > 2.5 ? 1 : 0, 3);
      { const y = u.uEyes.value; S.blink += dt; const every = S.wink ? 0 : 3.4 + 1.6 * Math.sin(S.next * 9), b = S.blink - every; let lid = 0; if (S.end > .4 && S.end < 1.1) lid = up(S.end, .4, .55, .75, 1.0); else if (b > 0) { lid = b < .09 ? b / .09 : b < .15 ? 1 : 1 - (b - .15) / .14; if (b > .29) { lid = 0; S.blink = 0; S.wink = 0; S.next++; } } lid = clamp(lid); y.x = S.wink === 2 ? 0 : lid; y.y = S.wink === 1 ? 0 : lid; const e = 1 - Math.exp(-dt * 9), gx = S.end ? 0 : man ? clamp(s.px * 1.1, -1, 1) : .7 * Math.sin(Math.floor(t * .6) * 2.3), gy = S.end ? 0 : man ? clamp(s.py * 1.1, -1, 1) : .5 * Math.sin(Math.floor(t * .6) * 3.7); y.z += (gx - y.z) * e; y.w += (gy - y.w) * e; }
      { const k = S.m === 'ring' ? ss(.20, .07, Math.abs(S.a - him.a)) : 0; him.k = k; const g = him.gap; u.uSeat.value.set(g[0], g[1], g[2], k); u.uSeatD.value.set(g[3], g[4], g[5], g[6]); u2.uSlide.value.set(0, 0, k, 0); him.m.visible = !!him.ok && k > .01; if (k > .9 && !him.met && man) { him.met = 1; } }
      // ---- a brushful on the end of the pointer
      { const c = G.cam, w = A_.set(man ? s.px : 0, man ? s.py : 0, .5).unproject(c).sub(c.position).normalize(); for (let i = 0; i < 2; i++) { const k = u.uTake.value[i], g = u.uTook.value[i], on = S.took === i; k.w = clamp(k.w + (on ? dt / .9 : -dt / 1.0)); if (on) { B_.copy(c.position).addScaledVector(w, 30); if (k.w < .05) { g.x = B_.x; g.y = B_.y; g.z = B_.z; } const e = 1 - Math.exp(-dt * 9); g.x += (B_.x - g.x) * e; g.y += (B_.y - g.y) * e; g.z += (B_.z - g.z) * e; } } }
      { const p = pics(), q = S.m === 'up' ? -1 : WX[(p + visit * 2) % 5], n = ss(26, 6, far) * (S.r / R), f = u3.uFall.value; if (n > .01 && q >= 0 && S.m === 'ring') { f.x = q; f.y = n * (q === 1 ? .10 + .5 * up(ev[1][1].x, 0, 1, 4, 7) : q === 3 ? .8 : 1); fall.visible = true; } else fall.visible = false; u3.uFell.value += dt * (calm ? .5 : 1); }
      { const p = pics(), k = 1 - Math.exp(-dt * 1.6); for (let i = 0; i < 4; i++) S.tint[i] += ((him.k > .3 ? HIS : TINT[p])[i] - S.tint[i]) * k; hand_.u.uCanvas.value.set(S.tint[0], S.tint[1], S.tint[2]); hand_.u.uGlare.value = S.tint[3]; u.uAir.value.set(S.tint[0], S.tint[1], S.tint[2], .62 * S.loose); }
      score.pic = pics(); score.near += ((near ? 1 : ss(20, 3, far)) - score.near) * (1 - Math.exp(-dt * 3)); score.top = S.m === 'up' && S.b > .5 ? 1 : 0; score.in = 1 - S.r / R;
      if (near && S.m === 'up' && S.b > .5) { if (S.sat > 3.2) G.voice.once('dabs-all', "She's been in all of them."); if (S.sat > (man ? (t > 170 && S.seen.size > 4 ? 7 : 17) : late ? 6 : 11)) finish(); }
      if (!S.end && near && S.m === 'ring' && S.sat > 3 && !S.seen.has(5) && (S.seen.size >= 4 || t > 75)) G.voice.once('dabs-up', "There's one more, but not from down here.");
      if (visit && near && S.sat > 1.5 && S.been === 1) G.voice.once('dabs-hat' + visit, "She's changed her hat.");
      if (S.end) { S.end += dt; S.zoom = Math.pow(ss(1.3, 5.2, S.end), 1.3); if (S.end > 4.7 && !S.gone) { S.gone = 1; if (!G.go(null, { x: .5, y: .5, picture: true })) S.gone = 0; } }
    },
    view(cam) { const [th, ph] = where(), on = S.park !== null || S.loose < .5 ? 1 : 0, p = stand(th + S.lx * .0085, ph + S.off + S.ly * .0065), k = S.r / R, w = 1 - k, asp = cam.aspect, tan = Math.max(.372, .315 / asp), x = S.wx * tan * asp, y = S.wy * tan, away = (R - S.r) * .75; cam.position.set(...[0, 1, 2].map(i => p.e[i] * k + (p.r[i] * x + p.u[i] * y) * away)); cam.up.set(0, 1, 0);
      const look = w * .5; let lx = x * look, ly = y * look, tn = tan; if (asp < 1) lx += FOC[pics()] * ss(16, 2, S.loose * 16) * (1 - w) * .8; if (S.zoom) { const q = S.zoom; lx = mix(lx, FACE.p[0] * .36, Math.min(1, q * 1.6)); ly = mix(ly, FACE.p[1] * .36, Math.min(1, q * 1.6)); tn = Math.exp(mix(Math.log(tan), Math.log(.0042), q)); } cam.fov = 2 * Math.atan(tn) * 180 / PI; A_.copy(cam.position); for (const [i, c] of ['x', 'y', 'z'].entries()) A_[c] += p.f[i] + p.r[i] * lx + p.u[i] * ly; cam.lookAt(A_); },
    hand() { const I = G.touch.input; if (S.park === null || S.took >= 0) return S.took >= 0; const q = finger(I.px, I.py), p = pics(), g = feel(p, q[0], q[1], .035); return FIRST[p].includes(g); },
    touch: () => [],
    poke(h) { if (S.open || S.end) { gust(B_.copy(h.o).addScaledVector(h.d, 40)); return true; } if (S.took >= 0) { drop(); return true; } const c = B_.copy(h.o).addScaledVector(h.d, 62 * Math.max(.4, S.r / R)).clone(); if (S.park !== null && S.r > R * .82) { const q = finger(h.x, h.y); if (Math.abs(q[0]) < 1.52 && Math.abs(q[1]) < 1.02) { if (!touch(pics(), q[0], q[1], h)) take(h); return true; } } if (him.k > .8 && him.ok) { const f = him.E.f, d = h.d, z = d.x * f[0] + d.y * f[1] + d.z * f[2], x = (d.x * him.E.r[0] + d.y * him.E.r[1] + d.z * him.E.r[2]) / z / .36, y = (d.x * him.E.u[0] + d.y * him.E.u[1] + d.z * him.E.u[2]) / z / .36; if (feel(6, x, y, .06) > 0) { set(6, 0); snd(N.hat); return true; } } gust(c); return true; },
    shadow() { const s = G.I.u.uRes.value, cam = G.cam; if (show.width !== s.x || show.height !== s.y) show.setSize(s.x, s.y); u.uEye.value.copy(cam.position); const m = cam.matrixWorld.elements, w = u.uT.value; u.uSun.value.set(0, 0, 0).addScaledVector(A_.set(m[0], m[1], m[2]), -.55 + .22 * Math.sin(w * .23) + .18 * S.lx).addScaledVector(A_.set(m[4], m[5], m[6]), .62 + .10 * Math.sin(w * .17)).addScaledVector(A_.set(m[8], m[9], m[10]), .52).normalize(); cam.layers.enableAll(); r.setRenderTarget(show); const t = S.tint; r.setClearColor(C_.setRGB(t[0], t[1], t[2], THREE.LinearSRGBColorSpace), 1); r.render(scene, cam); r.setClearColor(0, 0); return null; } };
  if (r.compileAsync && !new URLSearchParams(location.search).has('test')) { const was = r.getRenderTarget(); r.setRenderTarget(show); try { await r.compileAsync(scene, G.cam); } catch { } r.setRenderTarget(was); }
  const finger = (x, y) => { const c = G.cam, e = spot(); A_.set(x, y, .5).unproject(c).sub(c.position); const z = A_.x * e.f[0] + A_.y * e.f[1] + A_.z * e.f[2]; return [(A_.x * e.r[0] + A_.y * e.r[1] + A_.z * e.r[2]) / z / .36, (A_.x * e.u[0] + A_.y * e.u[1] + A_.z * e.u[2]) / z / .36]; };
  function arrive(n) { S.park = S.m === 'up' ? (n ? 5 : S.k) : n; S.left = null; S.sat = 0; S.wait = 2.6; S.been++; const p = pics(); S.seen.add(p); if (S.m === 'up') { if (!n) { S.m = 'ring'; S.a = S.k; S.park = S.k; S.dir = 1; } } score.hit = 1; snd(N.click); if (S.m === 'ring') { S.a = S.park; } }
  function finish() { if (!S.end) { S.end = .01; S.took = -1; } }
  const up = (t, a, b, c, d) => ss(a, b, t) * (1 - ss(c, d, t));
  return room_;
}
const A_ = V(), B_ = V(), C_ = new THREE.Color(), F_ = m => 440 * Math.pow(2, (m - 69) / 12);

// ---------------------------------------------------------------- the band
// She's got a tune, and it's in all six pictures. It's the same eight bars every time, but the weather changes: which note it calls home, who's playing it and how. When the paint comes loose the tune does too, and
// there's nothing left but the notes that are all the same distance apart, so nobody can tell where home is until you're standing in the right spot again.
const score = { pic: 0, near: 0, top: 0, in: 0, hit: 0, from: 0, walk: 6 };
const WHITE = [0, 2, 4, 5, 7, 9, 10], up7 = d => WHITE[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7); // the notes everybody's using, counted up from C
const TUNE = [[4, , , 2, , 4], [7, , , 6, , 4], [5, , , 3, , 5], [4, , , , , ,], [4, , , 2, , 4], [8, , , 7, , 5], [4, , 3, 2, , 1], [0, , , , , ,]]; // how far above home
const UNDER = [[0, 2, 4, 6], [5, 0, 2, 4], [3, 5, 0, 2], [0, 4, 1, 2], [2, 4, 6, 1], [1, 3, 5, 0], [4, 0, 1, 3], [0, 2, 4, 1]]; // what goes under it
const HOME = [-1, 3, 0, 1, 4, 3]; // river, poppies, station, snow, street, and her
const bell = (S, m, t, v, l = 1.6) => { const f = F_(m); S.tone(f, t, l, v, 'sine', S.band, .004, l * .97); S.tone(f * 3.98, t, l * .3, v * .22, 'sine', S.band, .002, l * .28); };
const bow = (S, m, t, len, v, cut = 900, a = .5) => { const C = S.c, f = C.createBiquadFilter(), g = C.createGain(); f.type = 'lowpass'; f.Q.value = .4; f.frequency.setValueAtTime(cut * .6, t); f.frequency.linearRampToValueAtTime(cut, t + Math.min(a * 1.6, len * .6)); f.frequency.linearRampToValueAtTime(cut * .5, t + len); g.gain.setValueAtTime(0, t); v *= S.k_ || 1; g.gain.linearRampToValueAtTime(v, t + Math.min(a, len * .45)); g.gain.setValueAtTime(v, t + len * .7); g.gain.linearRampToValueAtTime(0, t + len); f.connect(g).connect(S.band); const w = C.createOscillator(), wg = C.createGain(); w.frequency.value = 4.7; wg.gain.setValueAtTime(0, t); wg.gain.linearRampToValueAtTime(F_(m) * .0045, t + len * .6); w.connect(wg); w.start(t); w.stop(t + len + .05); for (const d of [.9965, 1.0035]) { const o = C.createOscillator(); o.type = 'sawtooth'; o.frequency.value = F_(m) * d; wg.connect(o.frequency); o.connect(f); o.start(t); o.stop(t + len + .05); } };
const loud = (S, k) => ({ __proto__: S, k_: k, pluck: (m, t, v, r) => S.pluck(m, t, v * k, r), tone: (f, t, l, v, ...a) => S.tone(f, t, l, v * k, ...a), pipe: (m, t, l, v) => S.pipe(m, t, l, v * k), hiss: (t, l, v, ...a) => S.hiss(t, l, v * k, ...a), drum: (t, v, f) => S.drum(t, v * k, f) });
export const band = { bpm: 64, beats: 6, wet: .8, cut: 6500, tune(S, t, e, bar, s) {
  S = loud(S, 1.75);
  const c = score, R = Math.random, p = c.pic; if (c.hit) { c.hit = 0; c.from = e === 0 ? bar : bar + 1; c.key = p; }
  if (c.near < .5) { // loose
    if (e === 0) { c.whole = R() < .5 ? 0 : 2; bow(S, 46 + c.whole, t, s * 6.6, .030, 420, 1.2); bow(S, 58 + c.whole + (R() < .5 ? 4 : 8), t, s * 6.6, .016, 700, 1.4); }
    c.walk += R() < .5 ? 1 : R() < .6 ? -1 : -3; if (c.walk < 0) c.walk += 5; if (c.walk > 14) c.walk -= 6; if (R() < .74) S.pluck(58 + c.walk * 2, t + R() * .03, .13 + .09 * (e % 3 === 0)); if (R() < .16) bell(S, 82 + 2 * Math.floor(R() * 5), t + s * .5, .012, 2.2); if (c.in > .3 && e % 3 === 0) S.pluck(34 + c.whole, t, .30 * c.in); return; }
  const b = bar - c.from; if (b < 0) return; const n = b % 8, ch = UNDER[n], h = HOME[c.key ?? p], N_ = (d, o = 5) => 12 * o + up7(h + d), key = c.key ?? p, tn = TUNE[n][e], long = () => { let k = 1; for (let i = e + 1; i < 6 && TUNE[n][i] === undefined; i++) k++; return k; }, again = Math.floor(b / 8);
  const under = (v, cut) => { if (e === 0) { bow(S, N_(ch[0], 3), t, s * 6.5, v * 1.2, cut * .7); bow(S, N_(ch[1], 4), t, s * 6.5, v * .7, cut); bow(S, N_(ch[2], 4), t, s * 6.5, v * .7, cut); } };
  if (key === 0) { under(.026, 620); S.pluck(N_([ch[0], ch[2], ch[0] + 7, ch[1] + 7, ch[2] + 7, ch[3] + 7][e], 4), t, .15 + .05 * (e === 0)); if (tn !== undefined && b > 0) { const l = long(); S.tone(F_(N_(tn)), t, s * l * 1.05, .070, 'triangle', S.band, .07, .22); S.tone(F_(N_(tn)) * 2.003, t, s * l, .010, 'sine', S.band, .1, .2); } if (e === 4 && R() < .4) bell(S, N_(ch[2], 7), t, .014, 2.4); }
  else if (key === 1) { under(.018, 1100); const k = [ch[0], ch[1] + 7, ch[2] + 7, ch[0] + 14, ch[2] + 7, ch[1] + 7][e]; S.pluck(N_(k, 4), t, .20 + .06 * (e % 3 === 0)); if (tn !== undefined) S.pipe(N_(tn, 6), t, s * long() * .96, .066); if (e === 5 && n % 2 && R() < .7) for (let i = 0; i < 3; i++) S.pipe(N_(ch[2] + i, 6), t + i * s * .33, s * .3, .030); }
  else if (key === 2) { const a = e % 3 === 0; S.hiss(t, .15, a ? .045 : .022, a ? 420 : 760, 'bandpass', .9, .02); if (a) S.drum(t, .14, 62); S.pluck(N_(e % 2 ? ch[2] : ch[0], 3), t, .26); if (e % 3 === 1) { S.pluck(N_(ch[1], 4), t, .15); S.pluck(N_(ch[2], 4), t + .01, .13); } if (tn !== undefined && b > 0) { bow(S, N_(tn, 4), t, s * long() * 1.02, .038, 1500, .08); S.pluck(N_(tn, 5), t, .16); } if (e === 0) bow(S, N_(ch[1], 4), t, s * 6.4, .014, 700); }
  else if (key === 3) { if (e === 0) { bow(S, N_(ch[0], 3), t, s * 7, .022, 380, 1.6); if (n % 2 === 0) bow(S, N_(ch[2], 5), t, s * 11, .009, 900, 2.6); } if (tn !== undefined) { bell(S, N_(tn, 6), t, .060, 2.6); if (again) bell(S, N_(tn - 2, 6), t + .015, .022, 2); } if ((e === 2 || e === 5) && R() < .45) bell(S, N_(ch[e === 2 ? 1 : 3], 6), t + s * .5, .017, 2.2); }
  else if (key === 4) { if (e % 2 === 0) S.pluck(N_([ch[0], ch[2], ch[1]][e / 2] - (e === 2 ? 7 : 0), 3) + (e === 2 ? 0 : 0), t, .34 - .06 * (e > 0)); if (e === 3 || e === 5) for (const [i, d] of [ch[1], ch[3], ch[2]].entries()) S.pluck(N_(d, 4), t + i * .012, .085); if (e === 0) bow(S, N_(ch[1], 4), t, s * 6.4, .012, 800); if (tn !== undefined && b > 0) { const l = long(), late = e && R() < .5 ? .06 : 0; bow(S, N_(tn, 5), t + late, s * l * .98, .034, 1900, .06); } if (R() < .38) bell(S, N_(ch[Math.floor(R() * 4)], 7), t + R() * s * .6, .010, .7); }
  else { under(.030, 1000); S.pluck(N_([ch[0], ch[2], ch[0] + 7, ch[1] + 7, ch[0] + 7, ch[2]][e], 4), t, .15); if (tn !== undefined) { const l = long(); bow(S, N_(tn, 5), t, s * l * 1.03, .058, 1700, .10); S.pipe(N_(tn, 5), t, s * l * .98, .030); if (again) bow(S, N_(tn - 2, 5), t, s * l * 1.02, .020, 1200, .14); } if (e === 3 && n === 7) [0, 2, 4, 7, 9, 11].forEach((d, i) => S.pluck(N_(d, 5), t + i * .09, .13)); }
} };
// ---- what things sound like when you touch them
const N = {
  click(S, t) { const h = HOME[score.pic], n = d => 60 + up7(h + d); [-7, -3, 0, 2, 4, 7].forEach((d, i) => { S.pluck(n(d), t + i * .055, .27 - i * .018); }); bell(S, n(11), t + .36, .022, 2.6); for (let i = 0; i < 26; i++) { const k = i / 26; S.hiss(t + .02 + k * k * .55 + Math.random() * .02, .035, .030 * (1 - k * .7), 1100 + 1500 * Math.random(), 'bandpass', 2.5, .004); } },
  gust(S, t) { S.hiss(t, 1.9, .15, 260, 'bandpass', .8, .30, 640); for (let i = 0; i < 16; i++) S.hiss(t + .08 + i * .05 + Math.random() * .05, .07, .030 * (1 - i / 18), 700 + Math.random() * 900, 'bandpass', 1.4, .01); },
  take(S, t, F) { S.hiss(t, .20, .10, 420, 'lowpass', 2, .05, 1300); const o = S.tone(F(46), t, .24, .13, 'sine', S.master, .01, .14); o.frequency.exponentialRampToValueAtTime(F(65), t + .20); [0, 2, 4].forEach((d, i) => S.pluck(72 + d, t + .08 + i * .06, .13)); },
  drop(S, t, F) { const o = S.tone(F(62), t, .3, .11, 'sine', S.master, .01, .2); o.frequency.exponentialRampToValueAtTime(F(41), t + .26); for (let i = 0; i < 12; i++) S.hiss(t + .55 + i * .035 + Math.random() * .04, .06, .040, 500 + Math.random() * 700, 'lowpass', 2.5, .008); S.pluck(50, t + .8, .26); S.pluck(57, t + .84, .2); },
  hat(S, t, F) { const o = S.tone(F(65), t, .9, .055, 'sine', S.band, .03, .3); o.frequency.exponentialRampToValueAtTime(F(77), t + .42); o.frequency.exponentialRampToValueAtTime(F(65), t + .88); S.hiss(t, .16, .05, 1300, 'bandpass', 1, .02); S.pluck(53, t + 1.2, .24); S.pluck(60, t + 1.26, .2); },
  boat(S, t) { S.drum(t, .14, 120); S.drum(t + .16, .09, 150); for (let i = 0; i < 4; i++) S.hiss(t + .2 + i * .55, .5, .05, 520, 'lowpass', 1.6, .2, 900); for (let i = 0; i < 5; i++) N.drop_(S, t + .5 + i * .23 + Math.random() * .1, 640 + Math.random() * 500, .035); },
  drop_(S, t, f, v) { const o = S.tone(f, t, .10, v, 'sine', S.band, .004, .08); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.8, t + .09); },
  drip(S, t) { N.drop_(S, t, 420, .10); N.drop_(S, t + .13, 640, .05); [0, 1, 2, 3].forEach(i => S.pluck(74 + [0, 3, 7, 10][i], t + .10 + i * .11, .11 - i * .02)); },
  sun(S, t) { [58, 65, 69, 72, 76].forEach((m, i) => bow(S, m, t + i * .10, 3.4 - i * .2, .030, 1600, .9)); [82, 84, 88, 89].forEach((m, i) => bell(S, m, t + .7 + i * .13, .016, 2.4)); },
  petals(S, t) { for (let i = 0; i < 14; i++) S.pluck(48 + up7(3 + i), t + i * .052, .17 - i * .006); for (let i = 0; i < 24; i++) S.hiss(t + i * .055 + Math.random() * .04, .07, .022, 900 + Math.random() * 900, 'bandpass', 1.2, .01); },
  lift(S, t) { S.hiss(t, .22, .10, 340, 'lowpass', 1, .03, 1500); S.hiss(t + .1, 3.2, .045, 380, 'bandpass', 1.3, 1.2, 800); [0, 2, 4, 7, 9, 11, 14].forEach((d, i) => S.pipe(60 + up7(3 + d), t + .2 + i * .13, .22, .040)); [14, 11, 9, 7, 4, 2, 0].forEach((d, i) => S.pluck(48 + up7(3 + d), t + 3.4 + i * .22, .13)); },
  whistle(S, t, F) { for (const [m, v] of [[67, .040], [70, .034], [76, .026]]) for (const [a, l] of [[0, .30], [.42, 1.35]]) { const o = S.tone(F(m), t + a, l, v, 'triangle', S.band, .05, .16); o.frequency.setValueAtTime(F(m) * .955, t + a); o.frequency.linearRampToValueAtTime(F(m), t + a + .10); o.frequency.setValueAtTime(F(m), t + a + l * .7); o.frequency.linearRampToValueAtTime(F(m) * .97, t + a + l); } S.hiss(t, 1.9, .06, 1500, 'bandpass', .7, .06); [1.9, 2.5, 3.0, 3.4, 3.75, 4.05].forEach((d, i) => { S.hiss(t + d, .30, .11 - i * .008, 380, 'bandpass', .8, .03); S.drum(t + d, .16, 55); }); },
  hop(S, t) { [48, 55, 60, 64].forEach((m, i) => { S.pluck(m, t + i * .11, .26); S.drum(t + .40 + i * .11, .07, 90); }); },
  glass(S, t) { [72, 76, 79, 84, 86].forEach((m, i) => bell(S, m, t + i * .075, .030, 2.2)); },
  out(S, t) { S.hiss(t, .14, .10, 800, 'lowpass', .8, .02); S.hiss(t + .08, .5, .025, 2600, 'bandpass', 1.1, .02, 900); [69, 65, 62].forEach((m, i) => bell(S, m, t + .25 + i * .22, .030, 2.4)); },
  lit(S, t) { S.hiss(t, .20, .05, 2400, 'bandpass', 1.4, .03, 1500); [62, 65, 69, 74].forEach((m, i) => bell(S, m, t + .14 + i * .10, .032, 2.2)); },
  shake(S, t) { for (let i = 0; i < 3; i++) S.drum(t + i * .19, .10, 105); for (let i = 0; i < 9; i++) S.hiss(t + .5 + i * .14 + Math.random() * .1, .22, .040, 320 + Math.random() * 240, 'lowpass', 1, .03); [81, 77, 76, 74, 69, 65].forEach((m, i) => bell(S, m, t + .2 + i * .17, .014, 1.6)); },
  brolly(S, t) { for (let i = 0; i < 3; i++) S.hiss(t + i * .17, .13, .11, 300, 'lowpass', 1.4, .02, 1100); [55, 58, 62, 65, 67, 70, 74].forEach((m, i) => S.pluck(m, t + .1 + i * .10, .18)); [74, 70, 67, 62, 58, 55].forEach((m, i) => S.pluck(m, t + 3.4 + i * .14, .13)); },
  wink(S, t) { bell(S, 77, t, .05, 1.4); bell(S, 84, t + .10, .035, 1.6); },
};
