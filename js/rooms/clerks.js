// A very large office. They're only interested in you.
import * as THREE from '../lib/three.module.js';
import { Build, V, rnd, curve, geometry } from '../build.js';
import { U } from '../ink.js';
import { GUIDE } from '../guide.js';

const PI = Math.PI, TAU = PI * 2, UP = V(0, 1, 0), { sin, cos, abs, min, max, hypot, floor, round, sqrt, exp, atan2 } = Math;
const clamp = (x, a = 0, b = 1) => max(a, min(b, x)), mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), RX = a => new THREE.Matrix4().makeRotationX(a), RY = a => new THREE.Matrix4().makeRotationY(a), RZ = a => new THREE.Matrix4().makeRotationZ(a), mul = (...m) => m.reduce((a, b) => a.multiply(b), new THREE.Matrix4());

// ---- how big it is. A person's about five and a half
const LH = 26, BW = 28, WL = -46, WR = 58, FAR = -236, BAYS = 8; // floor to floor, bay to bay, the two walls, the end

// ---- building things
class Mason extends Build {
  of(kind, c = 0, w = 0) { this.as(kind); this.z = c; this.w = w; return this; }
  // four corners, anticlockwise from the side you see
  quad(a, b, c, d, u = [0, 0, 1, 0, 1, 1, 0, 1]) { const n = b.clone().sub(a).cross(d.clone().sub(a)).normalize(), i = this.v(a, n, u[0], u[1]); this.v(b, n, u[2], u[3]); this.v(c, n, u[4], u[5]); this.v(d, n, u[6], u[7]); this.i.push(i, i + 1, i + 2, i, i + 2, i + 3); return this; }
  // a block from corner to corner. off: faces to leave out, any of 'lrbtdu' (left, right, back, toward you, down, up)
  block(x0, x1, y0, y1, z0, z1, off = '', M) {
    const p = (x, y, z) => { const v = V(x, y, z); return M ? v.applyMatrix4(M) : v; }, w = x1 - x0, h = y1 - y0, d = z1 - z0, q = (k, a, b, c, e, s, t) => { if (!off.includes(k)) this.quad(a, b, c, e, [0, 0, s, 0, s, t, 0, t]); };
    q('t', p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1), w, h); q('b', p(x1, y0, z0), p(x0, y0, z0), p(x0, y1, z0), p(x1, y1, z0), w, h);
    q('r', p(x1, y0, z1), p(x1, y0, z0), p(x1, y1, z0), p(x1, y1, z1), d, h); q('l', p(x0, y0, z0), p(x0, y0, z1), p(x0, y1, z1), p(x0, y1, z0), d, h);
    q('u', p(x0, y1, z1), p(x1, y1, z1), p(x1, y1, z0), p(x0, y1, z0), w, d); q('d', p(x0, y0, z0), p(x1, y0, z0), p(x1, y0, z1), p(x0, y0, z1), w, d); return this; }
  // a ring of stone standing in the xy plane, from angle a to angle b, z from -d/2 to d/2
  ring(M, r, th, d, a = 0, b = PI, n = 24, ends = false) {
    const P = (t, q, z) => V(cos(t) * q, sin(t) * q, z).applyMatrix4(M), R = r + th, N = V(), C = V(0, 0, 0).applyMatrix4(M);
    for (let i = 0; i < n; i++) { const s = mix(a, b, i / n), e = mix(a, b, (i + 1) / n), l0 = s * R, l1 = e * R, h = d / 2;
      this.quad(P(s, r, h), P(s, R, h), P(e, R, h), P(e, r, h), [l0, 0, l0, th, l1, th, l1, 0]); this.quad(P(e, r, -h), P(e, R, -h), P(s, R, -h), P(s, r, -h), [l1, 0, l1, th, l0, th, l0, 0]);
      this.quad(P(e, r, h), P(e, r, -h), P(s, r, -h), P(s, r, h), [l1, 0, l1, d, l0, d, l0, 0]); this.quad(P(s, R, h), P(s, R, -h), P(e, R, -h), P(e, R, h), [l0, 0, l0, d, l1, d, l1, 0]); }
    if (ends) for (const [t, k] of [[a, 1], [b, -1]]) { const q = [P(t, r, -d / 2), P(t, R, -d / 2), P(t, R, d / 2), P(t, r, d / 2)]; if (k < 0) q.reverse(); this.quad(...q, [0, 0, th, 0, th, d, 0, d]); } return this; }
  // something turned, with hard edges between the steps
  turn(M, prof, seg, u = 1) { const f = (t, p) => V(sin(t * TAU) * p[0], p[1], cos(t * TAU) * p[0]).applyMatrix4(M); for (let k = 0; k < prof.length - 1; k++) { const a = prof[k], b = prof[k + 1], o = this.count, sl = V(b[1] - a[1], a[0] - b[0], 0).normalize(), nm = new THREE.Matrix3().getNormalMatrix(M); if (hypot(b[0] - a[0], b[1] - a[1]) < 1e-5) continue; for (let i = 0; i <= seg; i++) { const t = i / seg, n = V(sin(t * TAU) * sl.x, sl.y, cos(t * TAU) * sl.x).applyMatrix3(nm).normalize(); this.v(f(t, a), n, t * u, a[1]); this.v(f(t, b), n, t * u, b[1]); } for (let i = 0; i < seg; i++) { const j = o + i * 2; this.i.push(j, j + 2, j + 1, j + 1, j + 2, j + 3); } } return this; }
}

// ---- one bay of the long galleries. The drop's on the +x side
const OPEN = 9, SPRING = 11; // half as wide as the arch, and where it starts to curve
function cell(q) {
  const b = new Mason(), H = LH, W = BW / 2, n = q ? 8 : 14, d = -13;
  // the wall, with an arch cut out of it
  const e = i => { const t = PI - PI * i / n; return [cos(t) * OPEN, SPRING + sin(t) * OPEN]; }; b.of(323, 0);
  b.quad(V(0, 0, W), V(0, 0, OPEN), V(0, H, OPEN), V(0, H, W)); b.quad(V(0, 0, -OPEN), V(0, 0, -W), V(0, H, -W), V(0, H, -OPEN));
  for (let i = 0; i < n; i++) { const [z0, y0] = e(i), [z1, y1] = e(i + 1); b.quad(V(0, y1, -z1).setZ(z1), V(0, y0, z0), V(0, H, z0), V(0, H, z1)); }
  // how thick it is, and the room behind
  b.of(323, .1); for (const s of [-1, 1]) { const a = [V(0, 0, s * OPEN), V(d, 0, s * OPEN), V(d, SPRING, s * OPEN), V(0, SPRING, s * OPEN)]; if (s > 0) a.reverse(); b.quad(...a); }
  for (let i = 0; i < n; i++) { const [z0, y0] = e(i), [z1, y1] = e(i + 1); b.quad(V(0, y0, z0), V(d, y0, z0), V(d, y1, z1), V(0, y1, z1)); }
  b.of(323, .2).quad(V(d, 0, OPEN), V(d, 0, -OPEN), V(d, SPRING + OPEN, -OPEN), V(d, SPRING + OPEN, OPEN)); b.of(323, .3).quad(V(d, 0, OPEN), V(0, 0, OPEN), V(0, 0, -OPEN), V(d, 0, -OPEN));
  // the arch has a rim, and the piers have a face
  b.of(323, .4, 1).ring(mul(T(.5, SPRING, 0), RY(PI / 2)), OPEN, 1.7, 1.2, 0, PI, n);
  for (const s of [-1, 1]) { b.of(323, .5).block(-.1, 1.5, 0, H - 3.2, s * W - 2.9, s * W + 2.9, 'ld'); b.of(323, 0).block(-.1, 2.1, SPRING - 1.4, SPRING, s * W - 3.4, s * W + 3.4, 'l'); }
  // the ledge they sit on, what holds it up, and a rope to stop them
  b.of(323, .6).block(-.1, 7.2, -1.5, 0, -W, W, 'lbt'); b.block(-.1, 6.2, -2.6, -1.5, -W, W, 'lbtu'); for (const z of [-W, -W / 3, W / 3]) b.block(-.1, 4.6, -5.6, -2.6, z - .9, z + .9, 'lu');
  for (const z of [-W, -W / 2, 0, W / 2]) b.of(322, .3).block(6.6, 6.85, 0, 2.7, z - .13, z + .13, 'd'); b.of(322, .3).block(6.62, 6.82, 2.3, 2.5, -W, W, 'bt').block(6.62, 6.82, 1.2, 1.35, -W, W, 'bt');
  return b.done();
}
const SEATS = [-6.2, 0, 6.2];

// a clerk, a long way off. Facing +x
function crowd(q) {
  const b = new Mason(), sg = q ? 5 : 7, P = a => a.map(p => V(p[0], p[1], p[2]));
  b.of(324, .1).tube(P([[-.55, 2.9, 0], [-.6, 3.6, 0], [-.3, 4.5, 0], [.05, 4.95, 0]]), (t, i) => [.62, .66, .62, .2][i], { seg: sg + 1, flat: 1 }); // coat
  b.tube(P([[-.5, 3.0, .3], [.55, 2.9, .4], [.75, 1.3, .4]]), .26, { seg: 4 }).tube(P([[-.5, 3.0, -.3], [.55, 2.9, -.4], [.75, 1.3, -.4]]), .26, { seg: 4 });
  b.tube(P([[-.15, 4.6, .55], [.45, 3.9, .78], [1.3, 4.05, .3]]), (t, i) => [.2, .2, .13][i], { seg: 4 }).tube(P([[-.15, 4.6, -.55], [.45, 3.9, -.78], [1.35, 4.05, -.15]]), (t, i) => [.2, .2, .13][i], { seg: 4 });
  b.of(324, .2, 1); { const m = mul(T(.32, 5.32, 0), RZ(-.45)); b.geo(new THREE.SphereGeometry(.40, q ? 6 : 9, q ? 5 : 7), mul(m, new THREE.Matrix4().makeScale(1.12, 1.0, .82)), 324); b.geo(new THREE.ConeGeometry(.10, .3, 4), mul(m, T(.5, -.05, 0), RZ(-PI / 2 - .5)), 324); }
  b.of(324, .3, 1); for (const s of [-1, 1]) b.geo(new THREE.CylinderGeometry(.13, .13, .05, 7), mul(T(.32, 5.32, 0), RZ(-.45), T(.42, .06, s * .17), RZ(PI / 2)), 324);
  // stool, desk, paper, lamp
  b.of(324, .4).block(-.95, -.2, 2.5, 2.75, -.4, .4).block(-.7, -.45, 0, 2.5, -.12, .12);
  const D = mul(T(1.55, 3.5, 0), RZ(.34)); b.of(324, .5).block(-.95, .95, -.2, 0, -1.5, 1.5, '', D).block(.9, 2.3, 0, 3.4, -1.3, 1.3, 'd'); b.of(324, .6).block(-.7, .7, .0, .05, -.7, .9, 'd', D);
  b.of(324, .7).block(2.1, 2.5, 3.85, 4.25, -1.2, -.8, 'd'); b.of(324, .8).geo(new THREE.SphereGeometry(.32, q ? 5 : 7, q ? 4 : 5), mul(T(2.3, 4.62, -1.0), new THREE.Matrix4().makeScale(1, 1.5, 1)), 324);
  b.of(324, .9, 1).turn(T(.2, 0, 0), [[1.9, 6.25], [1.62, 6.75], [1.0, 7.2], [.04, 7.4]], 8).tube(P([[.2, 4.0, .3], [.2, 7.4, 0]]), .05, { seg: 3 });
  return b.done();
}

// ---- where you are: the top of a round tower, and a bridge that goes a long way
const RT = 11;
function perch(q) {
  const b = new Mason(), I = new THREE.Matrix4(), sg = q ? 32 : 56;
  b.of(320, 0, 1).turn(I, [[0, 0], [RT, 0]], sg, TAU * RT); b.of(320, 0, 1).turn(I, [[RT, 0], [RT + .9, -.0], [RT + .9, -1.0], [RT + .3, -1.7], [RT - .3, -2.6], [RT - .3, -3.6]], sg, TAU * RT); b.of(321, 0, 1).turn(I, [[RT - .3, -3.6], [RT - .3, -60], [RT + .5, -130]], sg, TAU * RT);
  // the bridge
  const w = 3.4, z1 = -RT + 1; b.of(320, 0).block(-w, w, -2.2, 0, FAR, z1, 'bt'); for (const s of [-1, 1]) b.of(320, 0).block(s * w - .35, s * w + .35, 0, 1.0, FAR, z1 - 1.5, 'd');
  for (let i = 0; i < 5; i++) { const zc = -34 - i * 44, r = 17; b.of(320, 0, 1).ring(mul(T(0, -21, zc), RY(PI / 2)), r, 3, w * 1.7, 0, PI, q ? 12 : 20); b.of(320, 0).block(-w * .85, w * .85, -160, -21, zc - 22 - 5, zc - 22 + 5, 'du'); // filling above each arch
    for (const s of [-1, 1]) { const n = q ? 10 : 16; for (let k = 0; k < n; k++) { const f = j => { const t = PI * j / n; return [cos(t) * (r + 3), -21 + sin(t) * (r + 3)]; }, [x0, y0] = f(k), [x1, y1] = f(k + 1), X = s * w * .8; const a = [V(X, y0, zc - x0), V(X, y1, zc - x1), V(X, -2, zc - x1), V(X, -2, zc - x0)]; if (s < 0) a.reverse(); b.quad(...a); } } }
  return b.done();
}
// arches big enough to lose a street in, thrown across from one wall to the other
function giants(q) {
  const b = new Mason(), n = q ? 26 : 44;
  const span = (z, cx, y, r, th, d, a = 0, e = PI) => { const M = T(cx, y, z); b.of(320, 0, 1).ring(M, r, th, d, a, e, n, true); b.of(320, 0, 1).ring(M, r + .8, 1.2, d + 1.6, a, e, n); };
  span(-96, 6, -24, 50, 9, 15); span(-168, 6, 2, 52, 10, 18); span(-60, 26, -78, 48, 8, 12, .2, PI - .6);
  return b.done();
}
function endwall(q) {
  const b = new Mason(), z = FAR, w = 2.1, h = 6.4;
  b.of(320, 0).quad(V(WL, -170, z), V(-w, -170, z), V(-w, 190, z), V(WL, 190, z)); b.quad(V(w, -170, z), V(WR, -170, z), V(WR, 190, z), V(w, 190, z)); b.quad(V(-w, h, z), V(w, h, z), V(w, 190, z), V(-w, 190, z)); b.quad(V(-w, -170, z), V(w, -170, z), V(w, 0, z), V(-w, 0, z));
  b.of(320, 0).block(-w - 1.1, -w, 0, h + 1.1, z, z + .8, 'b').block(w, w + 1.1, 0, h + 1.1, z, z + .8, 'b').block(-w - 1.6, w + 1.6, h + .6, h + 1.8, z, z + 1.3, 'b');
  // a frame
  b.of(322, .5); const X = 17, y0 = 15, y1 = 57; b.block(-X - 2, X + 2, y0 - 2, y0, z, z + 2, 'b').block(-X - 2, X + 2, y1, y1 + 2, z, z + 2, 'b').block(-X - 2, -X, y0, y1, z, z + 2, 'b').block(X, X + 2, y0, y1, z, z + 2, 'b');
  return b.done();
}

// ---- the one who's got you. Clay first: lumps melted together, each lump hung on a bone
// lump: [bone, x, y, z, how round, to x, y, z, how round, squash x, y, z]
function clay(b, L, cell, k, { noise, tag = 0 } = {}) {
  const P = L.map(l => { const [bn, x0, y0, z0, r0, x1 = x0, y1 = y0, z1 = z0 + 1e-3, r1 = r0, sx = 1, sy = 1, sz = 1] = l, dx = (x1 - x0) * sx, dy = (y1 - y0) * sy, dz = (z1 - z0) * sz; return [bn, x0, y0, z0, r0, dx, dy, dz, r1 - r0, 1 / max(1e-9, dx * dx + dy * dy + dz * dz), sx, sy, sz]; }), D = new Float64Array(P.length);
  const field = (x, y, z) => { let s = 0, near = 9; for (let i = 0; i < P.length; i++) { const p = P[i], ax = (x - p[1]) * p[10], ay = (y - p[2]) * p[11], az = (z - p[3]) * p[12], t = clamp((ax * p[5] + ay * p[6] + az * p[7]) * p[9]), dx = ax - p[5] * t, dy = ay - p[6] * t, dz = az - p[7] * t, d = (sqrt(dx * dx + dy * dy + dz * dz) - p[4] - p[8] * t) / max(p[10], p[11], p[12]); D[i] = d; near = min(near, d); if (d < k * 12) s += exp(-d / k); } return (s > 1e-9 ? -k * Math.log(s) : near) + (noise ? noise(x, y, z) : 0); };
  const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const l of L) for (const o of [1, 5]) if (l[o] !== undefined) for (let a = 0; a < 3; a++) { const r = l[o + 3] / (l[9 + a] || 1) + k + cell * 2; lo[a] = min(lo[a], l[o + a] - r); hi[a] = max(hi[a], l[o + a] + r); }
  const N = lo.map((l, i) => Math.ceil((hi[i] - l) / cell) + 1), F = new Float32Array(N[0] * N[1] * N[2]), id = (i, j, k) => i + N[0] * (j + N[1] * k), vi = new Int32Array(F.length).fill(-1), p = V(), n = V(), e = cell * .5;
  for (let k = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) F[id(i, j, k)] = field(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  const EDGE = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v = new Float64Array(8), W = new Float64Array(16);
  for (let k = 0; k < N[2] - 1; k++) for (let j = 0; j < N[1] - 1; j++) for (let i = 0; i < N[0] - 1; i++) { let m = 0, cx = 0, cy = 0, cz = 0, cn = 0; for (let q = 0; q < 8; q++) { v[q] = F[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (v[q] < 0) m |= 1 << q; } if (m === 0 || m === 255) continue;
    for (const [a, c] of EDGE) if ((v[a] < 0) !== (v[c] < 0)) { const t = v[a] / (v[a] - v[c]); cx += mix(a & 1, c & 1, t); cy += mix(a >> 1 & 1, c >> 1 & 1, t); cz += mix(a >> 2, c >> 2, t); cn++; }
    p.set(lo[0] + (i + cx / cn) * cell, lo[1] + (j + cy / cn) * cell, lo[2] + (k + cz / cn) * cell); n.set(field(p.x + e, p.y, p.z) - field(p.x - e, p.y, p.z), field(p.x, p.y + e, p.z) - field(p.x, p.y - e, p.z), field(p.x, p.y, p.z + e) - field(p.x, p.y, p.z - e)).normalize(); field(p.x, p.y, p.z);
    W.fill(0); for (let q = 0; q < P.length; q++) W[P[q][0]] += exp(-max(0, D[q] + .08) / .10); let b1 = 0, b2 = -1; for (let q = 1; q < 16; q++) if (W[q] > W[b1]) b1 = q; for (let q = 0; q < 16; q++) if (q !== b1 && (b2 < 0 || W[q] > W[b2])) b2 = q; b.w = W[b2] / (W[b1] + W[b2] + 1e-12); vi[id(i, j, k)] = b.v(p, n, p.x, p.y, b1 + b2 * 16 + tag * 256); }
  for (let k = 1; k < N[2] - 1; k++) for (let j = 1; j < N[1] - 1; j++) for (let i = 1; i < N[0] - 1; i++) { const a = F[id(i, j, k)] < 0; for (const [ax, q] of [[id(i + 1, j, k), [id(i, j, k), id(i, j - 1, k), id(i, j - 1, k - 1), id(i, j, k - 1)]], [id(i, j + 1, k), [id(i, j, k), id(i, j, k - 1), id(i - 1, j, k - 1), id(i - 1, j, k)]], [id(i, j, k + 1), [id(i, j, k), id(i - 1, j, k), id(i - 1, j - 1, k), id(i, j - 1, k)]]]) if ((F[ax] < 0) !== a) { const [w, x, y, z] = q.map(t => vi[t]); if (min(w, x, y, z) >= 0) a ? b.i.push(w, x, y, w, y, z) : b.i.push(w, y, x, w, z, y); } }
  b.w = 0; return b;
}
// bones: 0 legs, 1 back, 2 head, 3 4 5 right arm, 6 7 8 left arm, 9 the pen, 10 his eyebrows, 11 the stool. He's facing -z. The arms are made lying straight out in front, and the head and hands round nothing, then hung where they go
const BN = 12, L1 = 1.22, L2 = 1.12, HIP = V(0, 3.45, .05), NECK = V(0, 5.22, -.34), SHO = [V(.66, 4.86, -.22), V(-.66, 4.86, -.22)], NIB = V(.162, -.46, -1.529), HOLD = V(-.22, .50, .84).normalize(); // where the nib is from his wrist, and which way the holder goes from there
function clerk(q) {
  const b = new Mason(), c = q ? 1.5 : 1, bone = (i, f) => { const o = b.count, w = b.w; b.z = i + 256 * 0; f(); for (let j = o; j < b.count; j++) { b.k[j * 4 + 2] = i * 1000; b.k[j * 4 + 3] = 0; } b.w = w; }, P = a => a.map(p => V(p[0], p[1], p[2]));
  const n3 = (x, y, z) => sin(x * 5.1 + sin(y * 3.3) * 1.7) * sin(y * 4.7 + sin(z * 4.1) * 1.3) * sin(z * 5.9 + x * 1.3);
  // coat
  b.as(325); clay(b, [[0, 0, 3.3, .05, .62, 0, 3.6, .02, .60, .92, 1, 1.05], [1, 0, 4.0, .02, .60, 0, 4.45, -.02, .62, .86, 1, 1.05], [1, -.55, 4.82, -.16, .34, .55, 4.82, -.16, .34], [1, 0, 4.75, .10, .46, 0, 5.0, -.08, .34, .9, 1, 1], [0, -.30, 3.15, .25, .34, -.34, 2.2, .55, .16, 1, 1, 1.5], [0, .30, 3.15, .25, .34, .34, 2.2, .55, .16, 1, 1, 1.5], [0, -.3, 3.2, -.1, .33, -.42, 3.12, -1.3, .27], [0, .3, 3.2, -.1, .33, .42, 3.12, -1.3, .27], [0, -.42, 3.0, -1.32, .24, -.42, 1.5, -1.15, .17], [0, .42, 3.0, -1.32, .24, .42, 1.5, -1.15, .17]], .075 * c, .09, { noise: (x, y, z) => .035 * n3(x * .8, y * .55, z * .9) });
  // sleeves
  for (const s of [3, 6]) { b.as(325); clay(b, [[s, 0, 0, .05, .30, 0, 0, -L1 * .8, .235], [s + 1, 0, 0, -L1, .235, 0, 0, -L1 - L2 * .86, .165]], .058 * c, .05, { noise: (x, y, z) => .030 * sin(z * 17 + 2 * sin(y * 7) + s) * exp(-((z + L1) * (z + L1)) / .10) + .012 * sin(z * 9 + x * 8) }); }
  for (const s of [5, 8]) bone(s, () => b.of(326, 0).turn(mul(T(0, 0, .16), RX(PI / 2)), [[.135, -.14], [.150, -.12], [.150, .10], [.10, .10]], 16));
  // skull, face, ears
  b.as(327); clay(b, [[1, 0, -.30, .10, .25, 0, .06, .02, .22], [2, 0, .50, .06, .47, 0, .52, .02, .47, 1.14, 1, 1], [2, 0, .50, -.16, .38, 0, .46, -.18, .37, 1.12, 1, 1], [2, 0, .20, -.20, .27, 0, .12, -.24, .24, 1.05, 1, 1], [2, 0, .02, -.36, .115, 0, .0, -.34, .115, .8, 1, 1], [2, 0, .40, -.50, .055, 0, .20, -.68, .092], [2, -.06, .175, -.60, .05, .06, .175, -.60, .05], [2, -.17, .50, -.47, .075, .17, .50, -.47, .075], [2, -.22, .22, -.42, .09], [2, .22, .22, -.42, .09], [2, -.09, .115, -.475, .045, .09, .115, -.475, .045], [2, -.06, .055, -.455, .05, .06, .055, -.455, .05], [2, 0, -.045, -.42, .085]], .042 * c, .038);
  for (const s of [-1, 1]) { b.as(327); clay(b, [[2, s * .44, .30, .06, .055, s * .49, .52, .10, .085, 1.6, 1, 1], [2, s * .47, .42, .02, .07, s * .49, .50, .04, .05]], .026 * c, .03); bone(2, () => b.of(327).tube(curve(P([[s * .43, .26, .04], [s * .50, .34, .13], [s * .55, .50, .17], [s * .55, .60, .10], [s * .50, .61, .00], [s * .46, .52, -.02]]), 10), .026, { seg: 5 })); }
  // what's left of his hair
  b.as(328); { const H = []; for (let i = 0; i <= 12; i++) { const a = mix(-.12, PI + .12, i / 12), x = cos(a) * .425, z = .06 + sin(a) * .47; H.push([2, x, .30 + .05 * sin(i * 2.1), z, .085, x * 1.02, .52 + .05 * sin(i * 1.7), z * 1.0, .07]); } for (const s of [-1, 1]) H.push([2, s * .425, .42, -.03, .05, s * .42, .20, -.10, .035]); clay(b, H, .038 * c, .03, { noise: (x, y, z) => .016 * sin(atan2(z, x) * 34 + y * 5) }); }
  bone(10, () => { for (const s of [-1, 1]) b.of(328).tube(curve(P([[s * .06, .565, -.60], [s * .17, .635, -.595], [s * .30, .585, -.50]]), 8), t => .040 * (1 - .7 * abs(t - .35)), { seg: 6 }); }); // eyebrows
  // and a few strands, combed over, fooling nobody
  bone(2, () => { for (let i = 0; i < 7; i++) { const z0 = -.20 + i * .085, L = Array.from({ length: 13 }, (_, j) => { const a = mix(2.72, .50 + .13 * sin(i * 2.7), j / 12), w = .03 * sin(j * .8 + i * 2), R = 1.012 * sqrt(max(.05, 1 - ((z0 + w - .05) / .54) ** 2)); return [cos(a) * .435 * R, .505 + sin(a) * .475 * R, z0 + w + .05 * sin(a)]; }); b.of(328, 0, 0).tube(curve(P(L), 22), t => .015 * (1 - .75 * t), { seg: 4 }); } });
  // glasses
  bone(2, () => { for (const s of [-1, 1]) { const m = mul(T(s * .185, .415, -.60), RY(s * -.16), RX(PI / 2)); b.of(329, 0).tube(Array.from({ length: 25 }, (_, i) => V(cos(i / 24 * TAU) * .155, 0, sin(i / 24 * TAU) * .155).applyMatrix4(m)), .017, { seg: 5, cap: false }); b.of(330, 0).turn(m, [[.001, -.02], [.15, -.004]], 20); b.of(329, 0).tube(curve(P([[s * .335, .43, -.575], [s * .42, .45, -.42], [s * .475, .46, .02], [s * .49, .40, .12]]), 10), .014, { seg: 4 }); } b.of(329, 0).tube(curve(P([[-.035, .43, -.62], [0, .455, -.63], [.035, .43, -.62]]), 6), .015, { seg: 4 }); });
  // collar, and the back of a tie
  bone(1, () => { b.of(326, 0); const m = mul(T(0, 5.10, -.25), RX(-.20)); b.turn(m, [[.40, 0], [.345, .30]], 26).turn(m, [[.345, .30], [.28, .30]], 26); });
  // hands. Bones first, wrist to fingertip, then flesh. The right one's got a pen in it, thumb and two fingers. The left one's flat on the paper, which is .17 below the wrist
  const hand = (B, F, more) => { b.as(327); clay(b, [...more, ...F.flatMap(f => f.slice(1).map((p, i) => [B, ...f[i], ...p]))].map(l => l[0] === B ? l : [B, ...l]), .0185 * c, .014); };
  hand(5, [[[-.05, .02, -.10, .085], [-.06, .10, -.42, .072], [-.02, .17, -.66, .058], [.02, .075, -.81, .050], [.045, -.015, -.905, .044]], [[0, .02, -.10, .085], [.035, .10, -.44, .070], [.105, .10, -.70, .056], [.095, -.06, -.80, .049], [.055, -.135, -.84, .044]], [[.05, .01, -.10, .08], [.125, .06, -.42, .066], [.18, .02, -.64, .053], [.15, -.17, -.68, .047], [.10, -.29, -.62, .042]], [[.08, -.01, -.10, .08], [.205, .0, -.37, .060], [.255, -.08, -.55, .047], [.22, -.25, -.58, .042], [.17, -.36, -.52, .038]], [[-.08, -.03, -.06, .085], [-.215, -.06, -.32, .068], [-.185, -.065, -.56, .057], [-.105, -.075, -.765, .047]]], [[0, 0, .14, .115, 0, .0, -.06, .125, 1, 1.15, 1], [.14, -.20, -.10, .11, .16, -.22, -.30, .09], [.04, -.03, -.22, .10, .06, -.02, -.34, .09]]);
  hand(8, [[[.05, -.01, -.05, .080], [.135, .0, -.40, .068], [.205, .005, -.66, .054], [.232, -.05, -.82, .047], [.246, -.120, -.94, .042]], [[.01, .0, -.05, .080], [.045, .015, -.43, .068], [.055, .020, -.72, .054], [.060, -.045, -.90, .047], [.062, -.120, -1.03, .042]], [[-.03, .0, -.05, .080], [-.048, .005, -.41, .065], [-.085, .005, -.68, .052], [-.105, -.055, -.85, .045], [-.115, -.122, -.97, .041]], [[-.06, -.02, -.04, .078], [-.135, -.02, -.36, .060], [-.215, -.035, -.56, .046], [-.250, -.082, -.69, .041], [-.268, -.128, -.79, .037]], [[.07, -.03, -.03, .085], [.235, -.055, -.22, .068], [.335, -.085, -.37, .054], [.385, -.122, -.50, .044]]], [[0, 0, .14, .115, 0, -.01, -.06, .120, 1, 1.2, 1], [-.08, -.08, -.10, .08, -.10, -.08, -.28, .075], [.03, -.06, -.20, .08, .02, -.06, -.34, .075]]);
  // the pen: a long pale holder and a bright steel nib, dipped
  bone(9, () => { const at = t => NIB.clone().addScaledVector(HOLD, t); b.of(337, 0).tube([at(0), at(.05), at(.12)], (t, i) => [.004, .013, .028][i], { seg: 8 }); b.of(329, 0).tube([at(.12), at(.26), at(.37), at(.44), at(.455), at(.50)], (t, i) => [.022, .036, .058, .066, .066, .036][i], { seg: 10 }); { const u = V(.62, .75, -.2), sd = u.addScaledVector(HOLD, -u.dot(HOLD)).normalize(), on = (t, r) => at(t).addScaledVector(sd, r); b.of(325, 0).tube([on(.10, .018), on(.27, .036)], .007, { seg: 4 }).tube([on(.27, .028), on(.325, .040)], .018, { seg: 6 }); } b.of(325, 0).tube([at(.49), at(.62)], .043, { seg: 9 }); b.of(326, 0).tube([at(.60), at(.70), at(1.0), at(1.4), at(1.85), at(2.24), at(2.32)], (t, i) => [.050, .054, .062, .057, .042, .026, .010][i], { seg: 9 }); });
  // shoes on the rung, and a tall stool
  for (const s of [-1, 1]) { b.as(325); clay(b, [[0, s * .42, 1.32, -1.10, .13, s * .44, 1.27, -1.55, .12, 1, 1.2, 1]], .06 * c, .04); }
  bone(11, () => { b.of(322, 0).turn(T(0, 2.72, .1), [[0, .12], [.72, .12], [.76, .06], [.72, 0], [0, 0]], 24); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.tube(P([[x * .42, 2.72, .1 + z * .42], [x * .66, 0, .1 + z * .66]]), .065, { seg: 6 }); for (const y of [1.0]) b.tube(P([[-.58, y, .1 - .58], [.58, y, .1 - .58], [.58, y, .1 + .58], [-.58, y, .1 + .58], [-.58, y, .1 - .58]]), .045, { seg: 5 }); });
  return b.done();
}

// ---- the desk, and what's on it. The paper lies on a slope
const SLOPE = .56, SW = 5.4, SH = 3.7, DESK = V(1.6, 3.42, 1.0); // the middle of the near edge of the sheet, and how big a sheet is
const DM = mul(T(DESK.x, DESK.y, DESK.z), RX(SLOPE)); // x across, -z up the slope, y off it
const SLIP = { w: SW - .34, h: 1.28, z: -(SH - .80), y: .034 }, TOP = V(0, 0, -SH - .55).applyMatrix4(DM), YT = TOP.y + .02; // the slip they write on, and how high the shelf is
const CAB = { x: 6.55, z: -1.9, w: 2.7, d: 2.6, h: 5.5 }, TUBE = V(5.12, 0, -3.35), AT = { lamp: V(-1.25, YT, -3.3), ink: V(.45, YT, -3.15), bell: V(1.95, YT, -3.2), stamp: V(3.45, YT, -3.15), hat: V(CAB.x, CAB.h, CAB.z), door: V(0, 0, FAR) };
const PN = 16, BO = { bell: 1, stamp: 2, ink: 3, hat: 4, pod: 5, flame: 6, drawer: 7, plunger: 13, door: 14 }; // things that move
function desk(q) {
  const b = new Mason(), D = DM.clone(), w = SW / 2 + .45, l = SH + .55, I = new THREE.Matrix4(), S = q ? 14 : 26, on = (i, f) => { const o = b.count; f(); for (let j = o; j < b.count; j++) b.k[j * 4 + 2] = i * 1000; }, P = a => a.map(p => V(p[0], p[1], p[2]));
  on(0, () => {
    b.of(322).block(-w, w, -.22, -.03, -l, .32, '', D).block(-w, w, -.22, .09, .32, .44, '', D); // the slope, and a lip to stop things sliding off
    const zT = TOP.z; b.block(DESK.x - w, DESK.x + w, YT - .2, YT, zT - 1.5, zT + .12); // a shelf along the back
    for (const s of [-1, 1]) for (const z of [DESK.z + .1, zT - 1.2]) b.block(DESK.x + s * (w - .28) - .16, DESK.x + s * (w - .28) + .16, 0, z > 0 ? DESK.y - .1 : YT - .2, z - .16, z + .16, 'd');
    b.block(DESK.x - w + .15, DESK.x + w - .15, YT - 1.5, YT - .2, zT - 1.35, zT - 1.2);
    // an oil lamp
    b.of(329, 0, 0).turn(T(AT.lamp.x, YT, AT.lamp.z), [[.46, 0], [.46, .07], [.30, .14], [.12, .22], [.09, .34], [.14, .42], [.34, .54], [.38, .70], [.30, .86], [.16, .94], [.16, 1.06], [.24, 1.08], [.24, 1.14], [.02, 1.14]], S);
    // the post goes up a pipe
    b.of(333).turn(T(TUBE.x, 0, TUBE.z), [[.34, 1.5], [.34, 90]], q ? 10 : 18); b.of(329).turn(T(TUBE.x, 0, TUBE.z), [[.50, 0], [.50, 5.2], [.42, 5.3], [.42, 6.5], [.50, 6.55], [.50, 6.75], [.36, 6.8]], S); for (const y of [12, 24, 40]) b.of(329).turn(T(TUBE.x, y, TUBE.z), [[.36, 0], [.44, .05], [.44, .5], [.36, .55]], S);
    // everywhere you've been, in drawers
    const { x, z, w: cw, d, h } = CAB; b.of(322, 0, .4).block(x - cw / 2, x + cw / 2, .2, h, z - d / 2, z + d / 2, 'd').block(x - cw / 2 - .1, x + cw / 2 + .1, h - .14, h, z - d / 2 - .1, z + d / 2 + .1).block(x - cw / 2 + .1, x + cw / 2 - .1, 0, .2, z - d / 2 + .1, z + d / 2 - .1, 'du');
  });
  on(BO.flame, () => { const m = T(AT.lamp.x, YT + 1.14, AT.lamp.z); b.of(334).turn(m, [[.012, 0], [.075, .08], [.085, .17], [.05, .30], [.006, .46]], 10); });
  on(0, () => { b.of(335).turn(T(AT.lamp.x, YT + 1.12, AT.lamp.z), [[.20, 0], [.29, .20], [.27, .36], [.15, .62], [.13, 1.20]], S); });
  on(BO.bell, () => { b.of(329, 0, 1).turn(I, [[.47, .10], [.46, .20], [.38, .36], [.22, .47], [.06, .50]], S); }); on(0, () => b.of(322, 0, .6).turn(T(AT.bell.x, YT, AT.bell.z), [[.54, 0], [.54, .08], [.42, .10], [0, .10]], S)); on(BO.plunger, () => b.of(329).turn(I, [[.045, .44], [.045, .60], [.10, .62], [.10, .67], [.0, .69]], 10));
  on(BO.stamp, () => { b.of(336).block(-.52, .52, 0, .07, -.34, .34); b.of(322, 0, .5).block(-.55, .55, .07, .26, -.37, .37, 'd').turn(T(0, .26, 0), [[.18, 0], [.09, .10], [.08, .42], [.17, .56], [.20, .72], [.13, .86], [0, .90]], S); });
  on(BO.ink, () => { b.of(337).turn(I, [[0, 0], [.40, 0], [.43, .05], [.43, .46], [.36, .56], [.17, .60], [.17, .74], [.22, .76], [.22, .84], [.14, .84], [.13, .60]], S); });
  on(BO.hat, () => { b.of(338).turn(I, [[.62, .06], [.60, .02], [.40, .0], [.385, .03], [.385, .30], [.34, .48], [.20, .59], [.0, .62]], S).turn(I, [[.38, .0], [.60, .05], [.62, .06]], S); b.of(338, 0, 1).turn(I, [[.394, .04], [.394, .16]], S); });
  on(BO.pod, () => { b.of(329, 0, 0).turn(I, [[0, 0], [.27, 0], [.27, .14], [.22, .16]], 14); b.of(322, 0, .3).turn(I, [[.24, .14], [.24, .92]], 14); b.of(329).turn(I, [[.22, .90], [.27, .92], [.27, 1.06], [0, 1.06]], 14); });
  for (let i = 0; i < 6; i++) on(BO.drawer + i, () => { const c = i % 2, r = floor(i / 2), w2 = CAB.w / 2 - .10, h2 = 1.62, x0 = CAB.x - CAB.w / 2 + .10 + c * w2 + .04, x1 = x0 + w2 - .08, y1 = CAB.h - .26 - r * (h2 + .06), y0 = y1 - h2, z = CAB.z + CAB.d / 2; b.of(339, 0, i); b.quad(V(x0, y0, z + .07), V(x1, y0, z + .07), V(x1, y1, z + .07), V(x0, y1, z + .07)); b.of(322, 0, .45).block(x0, x1, y0, y1, z - .02, z + .07, 'bt').block(x0 + .06, x0 + .12, y0 + .1, y1 - .2, z - 2.2, z, 'b').block(x1 - .12, x1 - .06, y0 + .1, y1 - .2, z - 2.2, z, 'b').block(x0 + .06, x1 - .06, y0 + .06, y0 + .1, z - 2.2, z, 'b'); b.of(329).tube(curve(P([[(x0 + x1) / 2 - .2, y0 + .38, z + .07], [(x0 + x1) / 2 - .17, y0 + .30, z + .2], [(x0 + x1) / 2 + .17, y0 + .30, z + .2], [(x0 + x1) / 2 + .2, y0 + .38, z + .07]]), 10), .03, { seg: 6 }); });
  on(15, () => { b.of(339, 0, 9).quad(V(-.55, 0, 0), V(.55, 0, 0), V(.55, 1.1, -.28), V(-.55, 1.1, -.28)); });
  on(BO.door, () => { b.of(322, 0, .5).block(0, 4.2, 0, 6.4, -.12, .12, ''); });
  return b.done();
}
const PROPS = { vhead: `uniform mat4 uBone[${PN}];`, vobj: `{mat4 B=uBone[int(k.z+.5)];p=(B*vec4(p,1.)).xyz;n=normalize(mat3(B)*n);}` };
function sheet() { const b = new Build(); b.as(331).sheet((u, v) => V((u - .5) * SW, .012 - .02 * v * v * 0, -v * SH), 6, 4); return b.done(); }
// a slip of paper that can be flat, or on its way somewhere: uFly is how far along it is
function slip() { const b = new Build(); b.as(332).sheet((u, v) => V((u - .5) * SLIP.w, 0, (.5 - v) * SLIP.h), 20, 8); return b.done(); }
function ream() { const b = new Mason(); b.of(326, 0, 2).block(-.62, .62, 0, 1, -.86, .86, 'd'); return b.done(); }

// ---- somebody with his hat on, going home. 0 the coat, 1 2 legs, 3 4 arms, 5 the hat, 6 his head
function walker(q, b = new Mason()) {
  const c = q ? .16 : .12, on = (i, f) => { const o = b.count; f(); for (let j = o; j < b.count; j++) { b.k[j * 4 + 2] = i * 1000; b.k[j * 4 + 3] = 0; } };
  on(0, () => { b.as(325); clay(b, [[0, 0, 4.55, .02, .42, 0, 3.6, 0, .46, 1, 1, 1.25], [0, -.46, 4.5, 0, .24, .46, 4.5, 0, .24], [0, 0, 3.5, 0, .46, 0, 2.0, .06, .66, 1, 1, 1.2]], c, .09); });
  for (const s of [-1, 1]) { on(s < 0 ? 1 : 2, () => { b.as(325); clay(b, [[0, s * .24, 2.8, 0, .27, s * .24, .35, .04, .16], [0, s * .24, .14, .06, .13, s * .26, .11, -.42, .12]], c * .8, .05); }); on(s < 0 ? 3 : 4, () => { b.as(325); clay(b, [[0, s * .66, 4.45, 0, .21, s * .72, 3.4, .02, .17], [0, s * .72, 3.4, .02, .17, s * .70, 2.55, -.12, .14]], c * .8, .05); b.as(327); clay(b, [[0, s * .70, 2.42, -.15, .12, s * .68, 2.15, -.2, .09]], .07, .03); }); }
  on(6, () => { b.as(327); clay(b, [[0, 0, 4.9, -.02, .2, 0, 5.1, -.04, .2], [0, 0, 5.42, 0, .37, 0, 5.36, -.12, .30], [0, 0, 5.32, -.40, .07, 0, 5.24, -.44, .08]], c * .55, .04); b.of(326).turn(T(0, 4.82, 0), [[.28, 0], [.26, .22]], 14); b.of(328).turn(T(0, 5.3, .05), [[.36, -.12], [.40, .02], [.39, .16]], 14); });
  on(6, () => { for (const s of [-1, 1]) { const m = mul(T(s * .15, 5.42, -.40), RX(PI / 2)); b.of(329).tube(Array.from({ length: 13 }, (_, i) => V(cos(i / 12 * TAU) * .125, 0, sin(i / 12 * TAU) * .125).applyMatrix4(m)), .02, { seg: 4, cap: false }); b.of(326).turn(m, [[.001, -.02], [.12, -.01]], 12); } });
  on(5, () => { b.of(338).turn(T(0, 5.56, 0), [[.60, .06], [.58, .02], [.40, .0], [.385, .03], [.385, .30], [.34, .48], [.20, .59], [0, .62]], q ? 14 : 22).turn(T(0, 5.56, 0), [[.38, 0], [.58, .05], [.60, .06]], q ? 14 : 22); });
  return b.done();
}
// uStep x: him putting his hat on, y: everybody raising theirs, z: whether he's walking, w: him reaching for the lamp
const STRIDE = `uniform vec4 uStep;`, WALK = `{float c=floor(k.z+.5),ph=M[3].z*1.28+float(gl_InstanceID)*1.9,g_=1.,ht_=uStep.y,rc_=0.;if(gl_InstanceID==0){g_=uStep.z;ht_=max(ht_,uStep.x);rc_=uStep.w;}if(c==1.||c==2.){float a=.52*g_*sin(ph+(c==1.?0.:3.1416)),y=p.y-2.8;p.yz=vec2(2.8+y*cos(a),p.z+y*sin(a));}
  if(c==3.||c==4.){float s_=c==3.?1.:-1.,a=.5*g_*sin(ph+(c==3.?3.1416:0.)),y=p.y-4.45;float up=c==4.?ht_:0.;a=mix(a,-2.75,up);if(c==4.)a=mix(a,2.12,rc_);float zz=p.z;p.y=4.45+y*cos(a)-zz*sin(a);p.z=zz*cos(a)+y*sin(a);p.x-=up*.42*smoothstep(-.5,-2.,y);}
  if(c==5.){p.y+=ht_*.95;p.z-=ht_*.2;}p.y+=.07*g_*abs(sin(ph));}`;
// what he drew when he should've been writing about you. x along, y up, nose at 100
const BIRD = ['100 61 90 68 82 74 72 71 62 62 44 52 22 45 2 40', '2 40 2 40 0 31 16 33 34 24 54 19 72 26 84 40 88 54 100 61 100 61 88 60', '64 55 56 42 38 34 18 32 18 32 34 46 52 55 64 55', '50 38 38 36 28 35', '56 46 44 42 36 41', '82 65 84 66 84 64 82 65', '52 19 50 6 50 6 60 3', '62 21 62 6 62 6 72 4'];
const birdlines = () => BIRD.map(s => { const n = s.split(' ').map(Number), P = []; for (let i = 0; i < n.length; i += 2) P.push([n[i], n[i + 1]]); return smoothed(P, 4); });
function linebird() {
  const b = new Mason(), k = .021, at = ([x, y], z = 0) => V((x - 50) * k, (y - 45) * k, z), r = .034; b.of(337, 0);
  for (const i of [0, 1, 5]) b.tube(birdlines()[i].map(p => at(p)), r, { seg: 5 });
  for (const s of [-1, 1]) for (const L of [[[66, 56, 0], [70, 60, 34], [58, 60, 78], [30, 58, 104], [30, 58, 104], [34, 56, 74], [36, 54, 40], [40, 54, 0]], [[58, 57, 10], [48, 58, 50], [32, 58, 88]], [[50, 56, 8], [42, 57, 40], [33, 57, 66]]]) { b.of(337, s, 1); b.tube(curve(L.map(([x, y, z]) => at([x, y], z * k * s)), 14), r * .9, { seg: 5 }); }
  return b.done();
}
const streak = () => { const b = new Mason(); b.of(337, 0, 1).quad(V(-.07, -2.6, 0), V(.07, -2.6, 0), V(.03, 2.6, 0), V(-.03, 2.6, 0)); return b.done(); };
const leaf = () => { const b = new Mason(); b.of(326, 0, 1).sheet((u, v) => V((u - .5) * 1.5, .22 * sin(v * 3.1) * (u - .3), (v - .5) * 2.1), 3, 4); return b.done(); };
const quad = (kind, w, h, v) => { const b = new Mason(); b.of(kind, 0, v).quad(V(-w / 2, -h / 2, 0), V(w / 2, -h / 2, 0), V(w / 2, h / 2, 0), V(-w / 2, h / 2, 0)); return b.done(); };
// up a ladder, with a watering can, seeing to something that's come through from upstairs
function garden(q) {
  const b = new Mason(), P = a => a.map(p => V(p[0], p[1], p[2])), H = 3.7; walker(q, b); for (let i = 0; i < b.count; i++) { const j = i * 3, part = b.k[i * 4 + 2] / 1000; b.k[i * 4 + 2] = 0; let [x, y, z] = [b.p[j], b.p[j + 1], b.p[j + 2]]; if (part === 4 || part === 3) { const s = part === 4 ? 1 : -1, a = 2.02, Y = y - 4.45, Z = z; y = 4.45 + Y * cos(a) - Z * sin(a); z = Z * cos(a) + Y * sin(a); x -= s * .30 * min(1, max(0, -Y)); } b.p[j] = x; b.p[j + 1] = y + 2.62; b.p[j + 2] = z; }
  b.of(322, 0, .3); for (const s of [-1, 1]) b.tube(P([[s * .62, 0, 1.1], [s * .46, H, -.35]]), .08, { seg: 5 }).tube(P([[s * .62, 0, -1.8], [s * .46, H, -.35]]), .08, { seg: 5 }); for (let i = 1; i < 4; i++) { const y = i * .92, k = 1 - y / H; b.tube(P([[-.46 - .16 * k, y, -.35 + 1.45 * k], [.46 + .16 * k, y, -.35 + 1.45 * k]]), .06, { seg: 4 }); } b.of(322, 0, .6).block(-.55, .55, 2.52, 2.62, -.5, .6);
  b.of(329).turn(mul(T(0, 7.75, -2.35), RX(-.45)), [[.34, 0], [.36, .05], [.33, .70], [.29, .74]], 14); b.tube(P([[0, 7.95, -2.7], [0, 8.25, -3.2], [0, 8.75, -3.55]]), .06, { seg: 5 }).turn(mul(T(0, 8.72, -3.52), RX(-.6)), [[.05, 0], [.19, .16], [0, .2]], 10);
  // it hangs down, because the other world's the other way up, and so does the water
  b.of(326, 0, 1); for (const [x, z] of [[-.10, 0], [0, .05], [.11, -.02], [.04, -.08]]) b.tube(curve(P([[x * .8, 8.86, -3.68 + z], [x * 1.6, 9.28, -3.86 + z], [x * 2.6, 9.30, -4.16 + z]]), 8), .016, { seg: 4 });
  const F = V(0, 9.35, -4.3); b.of(336, 0, .2).tube(curve(P([[F.x, 40, F.z], [F.x + .4, 22, F.z + .4], [F.x - .4, 14.5, F.z - .4], [F.x, F.y + .3, F.z]]), 40), .10, { seg: 6 }); for (const [y, a] of [[12.2, .4], [13.4, 2.6], [16, 4.4]]) b.of(336, 0, .3).sheet((u, v) => { const w = sin(v * PI) * .42 * (u - .5) * 2, l = v * 1.9; return V(F.x + cos(a) * l + sin(a) * w, y - l * .3 - .1 * l * l, F.z + sin(a) * l - cos(a) * w); }, 3, 8);
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; b.of(336, 0, 1).sheet((u, v) => { const w = sin(min(1, v * 1.05) * 2.7) * .46 * (u - .5) * 2, l = .12 + v * 1.3, d = -.55 * sin(v * 2.0) + .35 * v * v; return V(F.x + cos(a) * l - sin(a) * w, F.y + d - .08 * (i % 2), F.z + sin(a) * l + cos(a) * w); }, 4, 8); }
  b.of(336, 0, .6).geo(new THREE.SphereGeometry(.24, 10, 7), T(F.x, F.y - .15, F.z), 336); return b.done();
}

// ---- his handwriting: every letter as the pen makes it, baseline at 0, small letters 50 high
const PEN = {
  a:[50,'36 41 23 49 9 38 5 18 14 1 27 8 36 30 39 47 39 47 35 16 41 2 52 12'],
  b:[43,'4 10 13 48 20 82 17 91 11 80 8 40 9 12 18 1 32 9 36 28 27 42 14 34'],
  c:[42,'33 40 25 49 11 41 5 21 12 2 26 2 42 15'],
  d:[52,'36 40 23 49 9 38 5 18 14 1 27 9 36 34 43 90 43 90 37 22 41 2 53 12'],
  e:[41,'3 13 16 21 29 33 27 46 17 48 7 34 5 16 14 1 27 3 41 15'],
  f:[34,'0 10 14 42 27 80 23 91 16 78 12 30 7 -22 2 -38;3 45 27 48'],
  g:[49,'35 41 23 49 9 38 5 19 14 3 27 10 36 32 39 47 39 47 34 0 26 -31 12 -37 5 -26 22 -10 50 11'],
  h:[50,'3 8 15 48 23 82 20 91 14 80 8 2 8 2 14 30 26 47 34 42 33 18 38 2 50 12'],
  i:[28,'2 12 13 47 13 47 9 16 15 2 27 12;18 66 19 68 20 65 18 66'],
  j:[27,'3 14 15 47 15 47 9 -12 1 -35 -9 -34;20 66 21 68 22 65 20 66'],
  k:[46,'3 8 15 48 23 82 20 91 14 80 8 2 8 2 15 28 28 46 34 38 26 26 14 23 14 23 26 20 32 4 46 11'],
  l:[27,'2 10 14 50 22 82 18 91 12 78 8 22 13 2 26 12'],
  m:[73,'1 34 9 48 11 40 7 1 7 1 14 32 25 48 31 40 28 1 28 1 35 32 47 48 53 40 51 16 57 2 71 12'],
  n:[51,'1 34 9 48 11 40 7 1 7 1 15 32 28 48 34 40 32 16 38 2 51 12'],
  o:[43,'24 49 10 42 5 20 13 1 27 4 35 24 31 44 20 49 22 39 41 44'],
  p:[46,'2 14 14 50 14 50 4 -40 4 -40 12 30 25 48 36 38 35 14 24 1 11 9'],
  q:[48,'36 41 23 49 9 38 5 18 14 1 27 9 36 32 39 47 39 47 30 -38 36 -30 48 -8'],
  r:[37,'1 32 9 49 13 38 24 42 32 40 25 22 24 5 37 12'],
  s:[36,'1 10 14 30 21 50 21 50 27 22 19 2 6 3 10 11 22 4 35 12'],
  t:[31,'1 10 12 42 21 74 21 74 11 18 16 2 29 12;4 48 29 51'],
  u:[51,'2 34 9 48 9 48 5 16 13 1 25 9 35 34 38 48 38 48 34 16 40 2 52 12'],
  v:[42,'1 34 8 48 12 40 13 2 13 2 28 24 34 46 30 49 42 43'],
  w:[62,'1 34 8 48 9 40 7 10 15 1 26 16 33 46 33 46 31 12 38 1 49 18 54 45 50 49 62 43'],
  x:[45,'2 42 11 48 18 32 25 6 32 0 44 12;36 47 24 32 12 12 4 2'],
  y:[48,'2 34 9 48 9 48 6 18 14 4 26 12 35 34 38 48 38 48 32 2 23 -30 11 -37 4 -26 20 -10 48 11'],
  z:[42,'4 42 18 47 34 47 34 47 5 2 5 2 20 5 40 8'],
  A:[70,'2 2 10 1 24 28 42 90 42 90 46 40 52 3 66 10;18 32 53 36'],
  B:[62,'16 84 14 40 10 1;4 72 20 90 44 88 48 68 34 50 20 47 44 46 54 26 42 4 20 0 6 6'],
  C:[60,'52 74 46 90 26 82 9 50 9 18 24 1 42 6 56 22'],
  D:[70,'20 86 16 40 11 2;4 70 20 90 46 86 62 58 54 22 32 2 8 2 4 10'],
  E:[56,'48 78 38 90 20 84 16 66 30 50 36 48 14 44 5 20 18 1 38 4 52 18'],
  F:[56,'5 72 14 88 32 84 58 90;34 84 28 40 20 8 8 0 2 8;14 46 44 50'],
  G:[64,'52 74 46 90 26 82 9 50 9 18 24 1 40 12 50 40 50 40 46 6 34 -24 18 -28;34 38 60 42'],
  H:[72,'4 74 14 88 18 80 14 36 8 1;58 90 52 40 50 6 58 2 68 12;12 44 54 50'],
  I:[36,'6 76 18 88 38 86;25 86 20 40 14 6 4 0 0 8'],
  J:[42,'8 76 20 88 42 86;30 86 26 30 18 -18 6 -30 -2 -20'],
  K:[66,'4 74 14 88 18 80 14 36 8 1;58 88 40 64 14 44 14 44 30 42 44 10 54 1 66 10'],
  L:[54,'34 84 26 90 21 76 18 36 10 8 2 6 8 14 24 4 40 0 52 12'],
  M:[88,'2 2 10 4 20 40 28 90 28 90 34 40 38 4 38 4 54 50 66 90 66 90 66 40 70 4 84 10'],
  N:[74,'2 2 10 4 18 46 22 90 22 90 36 40 48 1 48 1 58 50 64 84 74 90'],
  O:[66,'36 90 16 78 6 44 12 10 30 0 50 14 58 50 50 82 34 90 28 78 46 72'],
  P:[58,'18 84 14 40 9 1;4 70 20 90 44 88 52 66 40 46 18 42'],
  Q:[66,'36 90 16 78 6 44 12 10 30 0 50 14 58 50 50 82 34 90;30 18 46 4 64 -6'],
  R:[64,'18 84 14 40 9 1;4 70 20 90 44 88 50 68 38 50 18 46 18 46 32 40 44 10 54 1 66 10'],
  S:[52,'46 76 38 90 22 84 18 66 34 46 40 22 26 2 8 4 3 18'],
  T:[56,'4 74 12 90 34 84 60 90;36 85 30 40 22 6 10 0 4 8'],
  U:[70,'4 74 13 88 16 76 10 28 20 2 38 8 50 46 56 89 56 89 50 24 56 2 68 12'],
  V:[60,'3 74 12 89 18 78 20 2 20 2 40 50 50 84 62 90'],
  W:[88,'3 74 12 89 17 78 20 2 20 2 36 50 42 82 42 82 46 2 46 2 66 50 74 84 86 90'],
  X:[64,'6 76 16 88 26 70 38 16 48 2 62 12;58 88 34 48 6 1'],
  Y:[62,'4 76 13 88 18 76 20 54 30 46 44 60 54 89 54 89 46 30 34 -16 18 -28 10 -16'],
  Z:[58,'8 78 18 88 52 88 52 88 6 2 6 2 28 6 54 4'],
  0:[46,'26 84 10 70 6 34 16 2 32 10 40 46 32 78 22 84'],
  1:[30,'6 64 22 84 22 84 14 2'],
  2:[46,'8 66 20 84 36 74 30 46 4 2 4 2 22 6 42 4'],
  3:[44,'8 72 22 84 36 72 26 48 16 46 34 40 34 14 18 0 3 12'],
  4:[46,'28 84 4 28 4 28 42 32;34 54 24 -4'],
  5:[46,'16 80 11 46 11 46 28 50 37 30 26 4 10 0 2 12;16 80 42 84'],
  6:[45,'38 80 18 60 6 24 16 1 32 10 35 32 22 42 9 28'],
  7:[42,'6 80 42 82 42 82 20 36 12 0'],
  8:[45,'34 72 22 84 10 72 20 50 32 32 24 2 8 8 10 30 28 52 36 68 32 76'],
  9:[45,'36 68 22 82 8 66 14 44 30 48 38 74 38 74 32 34 18 -6'],
  '.':[20,'8 2 10 4 11 1 8 2'], ',':[20,'11 4 11 -4 5 -14'], "'":[17,'13 90 13 82 8 72'], '’':[17,'13 90 13 82 8 72'],
  '?':[42,'8 70 20 88 36 78 32 56 18 42 17 22;14 2 16 4 17 1 14 2'], '!':[22,'20 90 13 24;9 2 11 4 12 1 9 2'], ':':[20,'11 40 13 42 14 39 11 40;8 2 10 4 11 1 8 2'],
  '(':[28,'28 96 12 60 10 14 18 -12'], ')':[28,'14 96 26 66 20 14 4 -12'], '%':[64,'20 82 8 72 12 54 24 56 28 74 20 82;60 88 8 0;46 32 34 22 38 4 50 6 54 24 46 32'],
  '&':[62,'56 40 36 6 14 0 5 16 24 44 34 70 24 84 14 70 24 40 44 6 60 4'], '/':[34,'34 92 2 -8'], '"':[28,'12 90 9 74;24 90 21 74'], '+':[44,'24 60 20 16;4 38 40 40'], '=':[44,'6 48 40 50;4 28 38 30'], ' ':[30,''],
}, TAIL = 'acdehiklmntuxz', HEAD = 'bfhijklmnprtuvwy';

// smooth curves through the points, with a corner wherever a point's given twice
function smoothed(P, step = 3) {
  const o = [], runs = []; let c = [P[0]]; for (let i = 1; i < P.length; i++) if (P[i][0] === P[i - 1][0] && P[i][1] === P[i - 1][1]) { runs.push(c); c = [P[i]]; } else c.push(P[i]); runs.push(c);
  for (const s of runs) { if (s.length === 1) { o.push(s[0]); continue; } for (let i = 0; i < s.length - 1; i++) { const b = s[i], c = s[i + 1], a = s[i - 1] || [2 * b[0] - c[0], 2 * b[1] - c[1]], d = s[i + 2] || [2 * c[0] - b[0], 2 * c[1] - b[1]], L = hypot(c[0] - b[0], c[1] - b[1]), k = max(2, round(L / step)), t1 = sqrt(hypot(b[0] - a[0], b[1] - a[1])) || 1, t2 = t1 + (sqrt(L) || 1), t3 = t2 + (sqrt(hypot(d[0] - c[0], d[1] - c[1])) || 1);
    const E = (p, q, u, v, t) => [p[0] * (v - t) / (v - u) + q[0] * (t - u) / (v - u), p[1] * (v - t) / (v - u) + q[1] * (t - u) / (v - u)]; for (let j = i || o.length ? 1 : 0; j <= k; j++) { const t = t1 + (t2 - t1) * j / k, A = E(a, b, 0, t1, t), B = E(b, c, t1, t2, t), D = E(c, d, t2, t3, t); o.push(E(E(A, B, 0, t2, t), E(B, D, t1, t3, t), t1, t2, t)); } } }
  return o; }
const wide = s => [...s].reduce((a, c) => a + (PEN[c]?.[0] ?? 30), 0);
// a line of writing, as strokes: small letters are 50 high and lines are `gap` apart. y goes up
function write(text, room = 1e9, gap = 122) {
  const lines = [[]]; for (const w of text.split(' ')) { const l = lines.at(-1); if (l.length && wide([...l, w].join(' ')) > room) lines.push([w]); else l.push(w); }
  if (lines.length === 2) { const all = lines.flat(), i = all.findIndex((w, j) => /[.?]$/.test(w) && j < all.length - 1) + 1; // break where he'd breathe, and leave no word on its lonesome
    if (i && wide(all.slice(i).join(' ')) <= room) { lines[0] = all.slice(0, i); lines[1] = all.slice(i); } else if (lines[1].length === 1 && lines[0].length > 3) lines[1].unshift(lines[0].pop()); }
  const out = []; let main = null; lines.forEach((l, li) => { let x = 0, prev = ''; for (const ch of l.join(' ')) { const g = PEN[ch]; if (!g) continue; const st = g[1] ? g[1].split(';').map(s => { const n = s.split(' ').map(Number), P = []; for (let i = 0; i < n.length; i += 2) P.push([n[i] + x + li * gap * .28, n[i + 1] - li * gap]); return P; }) : [];
    if (st.length && prev && main && TAIL.includes(prev) && HEAD.includes(ch)) { main.push(...st[0].slice(1)); out.push(...st.slice(1)); } else { out.push(...st); main = st[0] || null; } x += g[0]; prev = ch; } });
  return { s: out.map(p => smoothed(p).map(([x, y]) => [x + y * .28, y])), n: lines.length, w: max(...lines.map(l => wide(l.join(' ')))) }; }

// ---- what they write. Under eight words, and only what they really saw. n stands for a number
const LINES = {
  arrive: ["Arrived. Didn't knock.", "Somebody's here.", "New one. Fell in."],
  again: ["Them again.", "Back again. We'd just tidied up.", "Came back. Must've forgotten something."],
  away: ["N minutes without you. Nobody wrote anything."],
  straight: ["Came straight here. Nobody does that."],
  first: ["Moved. Here we go.", "It's started moving."],
  left: ["Moved left. No reason given.", "Left again.", "Went left. Seemed sure about it.", "Left. We'd all guessed right.", "Tried the left. Didn't stay.", "Left again. It's becoming a habit."],
  right: ["Moved right. Nobody asked.", "Went right, as if expected there.", "Right a bit. Bit more.", "Went right. Changed nothing.", "Right. That's the wrong way for left.", "Right this time."],
  up: ["Went up. It's only more office.", "Had a look up. Everyone does.", "Up. Can't blame them.", "Up a bit. Didn't say why."],
  down: ["Went down for something. Forgot what.", "Had a look over the edge.", "Down. There's nothing down there.", "Down, slowly at first."],
  fast: ["Couldn't keep up. Made some up.", "Rushing. Not late for anything.", "Slow down. I've only one pen.", "Too quick. Put \"somewhere on the right\".", "That's not writing speed.", "My wrist hurts."],
  slow: ["Moving slowly. Thinks we can't see.", "Very slowly now. We've noticed.", "Careful. Suspiciously careful.", "So slow I did it twice.", "Creeping about."],
  circle: ["Went in a circle. Came back.", "Drew a circle. Nearly joined up.", "A circle. Quite a good one.", "Round again. I'm getting seasick."],
  circles: ["Round and round. Nothing came out.", "More circles. We've got plenty now.", "Still going round. Fetch them a chair."],
  wave: ["Waving. Nobody waved back.", "Waved. Henderson waved back. He's been moved.", "Back and forth. Can't decide.", "Shaking it. It isn't stuck.", "Shaking their head. Nobody asked anything.", "Scrubbing at something. It's not dirt."],
  nod: ["Nodding. We'll put that as yes.", "Nodded again. We hadn't said anything."],
  scribble: ["Scribbled. I'm not copying that out.", "This isn't a drawing of anything.", "Might be a signature.", "Could be a map. Could be temper.", "Looks like Henderson."],
  line: ["A straight line. Show off.", "Very straight. They've done this before."],
  corner: ["Went to the corner. It's empty.", "Standing in the corner. Nobody said to.", "Checked the corner. Still a corner."],
  corners: ["That's all four corners. Well done."],
  stop: ["Stopped.", "Stopped. The whole floor's waiting.", "Stopped, as if listening.", "Paused. Gave nothing away."],
  read: ["Stopped to read this.", "Checking what I've put.", "Yes, this is about you.", "Still reading. It's not long."],
  nothing: ["Clicked on nothing. It didn't work.", "Clicked. There's nothing there to click.", "Clicked. I've drawn a cross.", "Pressed that. It isn't anything."],
  twice: ["Clicked twice. Once was enough.", "Clicked again, in case we'd missed it."],
  mash: ["Clicking a lot. It's not a lift.", "N clicks. One would've done.", "Still clicking. Somebody have a word."],
  look: ["First click. We all heard it."],
  hold: ["Pressed and held. Held what, though?", "Won't let go."],
  drag: ["Tried to drag that. It's bolted down.", "Dragged it. It's still there."],
  me: ["Clicked on clerk. Clerk didn't look up.", "I'm not allowed to talk to you.", "Clicked my head. It's not a button.", "Did it again. I'm counting.", "That tickles. I haven't put that."],
  lampoff: ["Turned the lamp off. Writing this blind.", "Off again. Very funny.", "It's dark. I expect they're pleased."],
  lampon: ["Turned it on again. Thank you.", "On. We'll say no more about it."],
  bell: ["Everyone stood up. Everyone sat down.", "Rang it again. It's only for fires.", "Rang the bell. My knees aren't young.", "Bell. We're not doing this all day."],
  ink: ["Knocked the ink over. Accident, allegedly.", "It's rained ink on the third floor.", "Ink again. That was the good paper."],
  stamp: ["That stamp's for Thursdays.", "Used the stamp. Isn't authorised.", "Stamped. It's official now, whatever it is.", "Stamped it again. It was already stamped."],
  stack: ["Pushed it over. Eleven years, that.", "Knocked it down. Twelve years now.", "I'll just start again, then."],
  thud: ["Somebody down there's shouting."],
  tube: ["Interfered with the post.", "Nothing in the post for you.", "Rattled the pipe. It's gone to accounts."],
  file: ["Going through the files. Didn't ask.", "Put that back where you found it."],
  hat: ["Touched my hat. I've seen people sacked.", "Tried my hat on. Wrong size."],
  folk: ["Put Henderson's lamp out. Poor Henderson.", "Bothered somebody. He's new.", "Clicked on Mr Pym. He's gone quiet.", "That was Doris. She doesn't click back.", "Picked on the small one."],
  portrait: ["Admired the portrait. It's a good likeness.", "Clicked on themselves. Bit vain."],
  door: ["Tried the door. It isn't time.", "The door's for people who've finished."],
  flower: ["That's not ours. It just came up.", "Found the flower. Don't tell anyone."],
  bird: ["That isn't a bird."],
  near_bell: ["Nearly rang the bell. Didn't."], near_stamp: ["Thought about the stamp. Moved on."], near_ink: ["Hovered over the ink. We saw that."], near_lamp: ["Looked at the lamp a while."], near_me: ["Leaning over me. I can feel it."], near_stack: ["Eyeing up the paper. Don't."], near_hat: ["Looking at my hat."], near_door: ["Had their eye on the door."], near_file: ["Loitering by the files."],
  back_bell: ["Went back to the bell."], back_stamp: ["Can't leave that stamp alone."], back_ink: ["Went back to the ink. Worrying."], back_lamp: ["Went back to the lamp."], back_me: ["They've come back to look at me."], back_stack: ["Went back to the paper. Seriously, don't."], back_hat: ["Back at the hat."], back_door: ["Back to the door. It's still shut."], back_file: ["Back at the files."],
  gone: ["Left. Took the pointer with them.", "Gone. Didn't say goodbye.", "Wandered off again."],
  back: ["Back. Wouldn't say where they'd been.", "Gone N seconds. We counted.", "Came back. We hadn't started without them."],
  tab: ["Went to another page. We're not hurt.", "Looked at something else for N seconds."],
  smaller: ["Made it smaller. We've budged up."], bigger: ["Made it bigger. Draughty now."],
  wheel: ["Tried to scroll. There's no more underneath.", "Scrolling. We don't do that here."],
  menu: ["Right click. We only do left."],
  keys: ["Using the arrow keys. How formal."], space: ["Pressed the space bar. Got space."], escape: ["Pressed escape. It isn't that easy."], key: ["Pressed K. Wouldn't say why.", "Pressed K. It's not that sort."],
  what: ["Asked what this is. Nobody knows."], worlds: ["Looked at the other worlds. Stayed."], hush: ["Turned the music off. We'd just started."], unhush: ["Turned the music on. About time."],
  finger: ["Used a finger. There's a smudge."], fingers: ["Two fingers now. Ambitious."],
  metres: ["M metres so far. Hasn't got anywhere.", "M metres now. That's further than me."],
  clicks: ["N clicks today. We've kept them all."],
  sheets: ["Sheet N. I asked for fewer."],
  been: ["N worlds so far. Bought nothing."],
  minutes: ["Been here N minutes. Hasn't sat down."],
  hint: ["If they'd keep still we'd go home.", "We can't leave till they stop.", "Never stops. My tea's gone cold."],
  willleft: ["Will go left next."], willright: ["Will go right next."], willclick: ["About to click something."],
  told: ["There we are. I put that earlier."], spite: ["Didn't. That's just spite."], unclick: ["Didn't click. I was so sure."],
  // one for each stage of nothing happening, and what he puts the next time it doesn't happen
  still: [["Nothing.", "Gone quiet again.", "Having a think.", "Nothing. I've put nothing."], ["Still nothing.", "Not falling for it.", "Still still.", "Holding their breath, I think."], ["Possibly asleep.", "Definitely asleep.", "I'll give it another minute."], ["Same as above.", "See above.", "As before."], ["Nothing. I can hear my watch.", "Somebody cough.", "Nothing. It's rather nice."]],
  home: ["Right. Home, then."], home2: ["This time I mean it. Home."],
  moved: ["Moved. Everybody sit down.", "Moved. Henderson's missed his train.", "I'd got one arm in my coat.", "There it is. Lamps, please.", "Moved again. Nobody's cross."],
  tea: ["Tea. Back in ten minutes."],
};
// where they've just come from, if we know
const FROM = { asleep: "Came here straight from bed.", teacup: "Was a teaspoon until just now.", body: "Arrived by vein.", deluge: "Came by boat. Didn't tie it up.", everyone: "Has been looking in people's windows.", forest: "Came up through the roots.", firstlight: "Saw the start of everything. Didn't stay.", orchard: "Came from the orchard. Check their pockets.", laststar: "Came from the end of time. Late.", missing: "Met the dog. Didn't bring him back.", slowtime: "Took four billion years to get here.", colour: "Has been staring at a flower.", utopia: "Arrived by puddle.", city: "Came from the city. Smells of candles.", sea: "Came from the sea. Hasn't dripped yet.", nave: "Came from church. Heart still going.", hall: "Came down a long hall. Took ages.", stair: "Took the stairs. Both of them.", heavens: "Came by way of the stars. Waxy.", flock: "Arrived as birds. Now it's just one.", word: "Came from a word. Can't read it.",
  breakfast: "Had breakfast. All of them.", cat: "Covered in cat hair. Two colours.", fast: "Came by bicycle. Looks no older.", ball: "Came from a ball. Still going round.", wedding: "Been to a wedding. Slightly teapot.", harbour: "Came in by both doors at once.", socks: "Came in odd socks.", edge: "Fell in a hole. Fell out here.", dimmer: "Was all over the room. Settled here.", percent: "Got here in the end. 99%.", moth: "Flew in at the window. Dusty.", orbit: "Was thrown here, by the look of it.", further: "Came a very long way. Still waving.", teaspoon: "Climbed down off the scales." };

export const info = { lights: 3 };
export const print = [0x0c0d12, 0x343c49, 0x7d8890, 0xc9cbc4, 0xf1efe6];
export const band = { bpm: 92, level: 4.5, beats: 6, wet: .3, cast: { pluck: 'pizz', hand: null, organ: 'bassoon' }, players: ['oboe', 'clarinet', 'bassoon', 'glock', 'kit'],
  finger(S, y, t) { S.hit('wood', t, .3, { rate: 1.1 + y * .3 }); S.hit('wood2', t + .07, .16, { rate: 1.3 + y * .3 }); } };
export const says = [["Don't mind us."], ["We've kept your file open."]];

// ---- etched, not drawn. All the shading is lines, and the lines stay on the things
const NC = 11, NWET = 28; // how many bits of him throw a shadow on the paper, and how long a line stays wet
const HU = { uEye: { value: new THREE.Matrix3() }, uMist: { value: new THREE.Vector4(.0042, .62, 0, 0) }, uB0: { value: Array.from({ length: 2 }, () => new THREE.Vector4()) }, uB1: { value: Array.from({ length: 2 }, () => new THREE.Vector4()) }, uB2: { value: Array.from({ length: 2 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uCa: { value: Array.from({ length: NC }, () => new THREE.Vector4(0, -9, 0, 0)) }, uCb: { value: Array.from({ length: NC }, () => new THREE.Vector4(0, -9, 1, 0)) }, uLm: { value: new THREE.Vector4(-2.7, 4.0, -5.0, 1) }, uWet: { value: Array.from({ length: NWET }, () => new THREE.Vector4(0, 0, 0, 0)) }, uWb: { value: new THREE.Vector4(0, 0, -1, 0) }, uEve: { value: new THREE.Vector4(300, 0, 0, 0) }, uLw: { value: V(-1.25, 7.0, -3.3) }, uBig: { value: null }, uSlip: { value: null }, uPg: { value: new THREE.Matrix4() }, uPull: { value: 0 } };
const idOf = (id, K) => ((((id + 2) * .6180339 + K * .137) % 1) * .98 + .01).toFixed(5);
info.hand = { id: 'prison', u: HU,
  head: /* glsl */`uniform mat3 uEye;uniform vec4 uMist,uB0[2],uB1[2],uB2[2];uniform sampler2D uBig,uSlip;uniform mat4 uPg;uniform float uPull;uniform vec4 uCa[${NC}],uCb[${NC}],uLm,uWet[${NWET}],uWb,uEve;uniform vec3 uLw;float wm_=0.,sat_=0.,far_f=0.,pap_=0.;
float cast_(vec3 p){float s=0.;vec3 d=normalize(uLm.xyz-p);for(int i=0;i<${NC};i++){vec3 a=uCa[i].xyz,u=uCb[i].xyz-a,w=p-a;float b=dot(d,u),e=dot(d,w),f=dot(u,w);float v=clamp((f-b*e)/max(1e-4,dot(u,u)-b*b),0.,1.),t=max(0.,v*b-e),r=mix(uCa[i].w,uCb[i].w,v),q=.02+.12*t;s=max(s,smoothstep(r+q,r-q*.7,length(w+t*d-v*u))*(1.-.45*min(1.,t*.6)));}return s*uLm.w;}
float etch(float s,float al,float tone,float sp,float seed){float g=length(vec2(dFdx(s),dFdy(s)))+1e-6;sp*=uPx;float l=log2(1./(g*sp));float f=floor(l),t=l-f,fr=exp2(f);float x=s*fr;float k=al*fr;x+=(vn(vec2(k*.10+seed,s*fr*.11))-.5)*.9+(vn(vec2(k*.45+seed,s*fr*.4))-.5)*.22;float r=0.;
  for(int i=0;i<2;i++){float o=float(i)*.5;float id=floor(x-o+.5);float d=abs(x-o-id)/(fr*g);float pr=h11(id*1.7+seed+o*9.);float brk=smoothstep(.04,.22,tone*1.4-.12+.50*(vn(vec2(k*.07+pr*61.,id*3.7+seed))-.34));float w=sp*(.05+.36*tone)*(.55+.9*vn(vec2(k*.17+pr*17.,id*1.3)));r=max(r,brk*smoothstep(w+.75,w-.55,d)*step(.02,w)*(i==0?1.:t));}return r;}
float beam(int i,vec3 ro,vec3 rd,float tm,out float q){vec3 ax=uB1[i].xyz,u=uB2[i].xyz,v=cross(ax,u),o=ro-uB0[i].xyz;float a=uB0[i].w,b=uB1[i].w;float du=dot(rd,u),dv=dot(rd,v),ou=dot(o,u),ov=dot(o,v);vec2 A_=(vec2(-a,a)-ou)/(abs(du)<1e-5?1e-5:du),B_=(vec2(-b,b)-ov)/(abs(dv)<1e-5?1e-5:dv);float t0=max(max(min(A_.x,A_.y),min(B_.x,B_.y)),0.),t1=min(min(max(A_.x,A_.y),max(B_.x,B_.y)),tm);q=0.;if(t1<=t0)return 0.;float m=(t0+t1)*.5;q=ou+du*m+(ov+dv*m)*.6;return t1-t0;}`,
  tone: /* glsl */`
  bw=texture(tB,uv0+(vec2(pp.r,pp.g)-.5)*1.2*uPx/uRes);c=texture(tC,uv0);L=sky?0.:bw.g*2.;sat_=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
  vec4 h0=uIPV*vec4(uv0*2.-1.,-1.,1.),h1=uIPV*vec4(uv0*2.-1.,1.,1.);vec3 ro=h0.xyz/h0.w;vec3 rd=normalize(h1.xyz/h1.w-ro);float zf=dot(rd,uFw),tm=sky?900.:z/zf;vec3 wp=ro+rd*tm;
  vec2 nq=A(uv0).xy*2.-1.;vec3 wn=uEye*vec3(nq,sqrt(max(0.,1.-dot(nq,nq))));vec3 an=abs(wn);
  far_f=1.-exp(-max(0.,tm-14.)*uMist.x);float em=bw.a*2.5;L=mix(L,uMist.y*(.12+.88*smoothstep(-.75,-.12,rd.y)),far_f*(1.-.6*min(1.,em)));
  for(int i=0;i<2;i++){float q;float ch=beam(i,ro,rd,tm,q);if(uB2[i].w>0.){float st=.62+.55*smoothstep(.3,.7,vn(vec2(q*.55,float(i)*7.)))+.25*(vn(vec2(q*2.6,3.))-.5);L+=(1.-exp(-ch*uB2[i].w))*st*(1.-L*.55);}}
  // evening. x: how far off the lamps are still lit, y: how late it is, z: his lamp
  if(uEve.y>0.){float dw=length(wp-vec3(0.,4.,0.));L*=1.-uEve.y*smoothstep(uEve.x*.75,uEve.x*1.35,dw)*mix(.80,.62,smoothstep(20.,200.,dw));vec3 lo=uLw-ro;float tc=dot(lo,rd),hd=length(lo-rd*tc);float hal=(.95*exp(-hd*hd*.9)+.42*exp(-hd*.62)+mix(.30*exp(-hd*.21),.50*exp(-hd*.21),uEve.w))*uEve.z*smoothstep(mix(-1.2,-.25,uEve.w),mix(.6,.25,uEve.w),tm-tc);L+=hal*(1.-L*.6);float dl=length(wp-uLw);wm_=uEve.z*min(1.,hal*1.5+smoothstep(15.,3.,dl)*smoothstep(.12,.45,L));}
  {vec3 g_=texture(tL,uv0).rgb;float m_=max(g_.r,max(g_.g,g_.b));L+=m_*m_*.8*(1.-L*.6);if(uEve.w>0.&&abs(b.b-.96)<.012)L*=1.-.72*uEve.w;}
  Lw=L*(1.+(pp.r-.5)*.16)+(pp.g-.5)*.05+(vn(px*.03+sd)-.5)*.05;
  float aw_=A(uv0).w;pap_=z>0.&&z<60.?max(step(abs(aw_-${idOf(31, 331)}),.003),step(abs(aw_-${idOf(47, 332)}),.003)):0.;float sh_=0.;bool skin_=!sky&&abs(b.b-.90)<.012&&z<60.;
  if(pap_>.5&&uLm.w>.01){vec3 lo_=(uPg*vec4(ro,1.)).xyz,ld_=mat3(uPg)*rd;vec2 q_=lo_.xz+ld_.xz*(.02-lo_.y)/ld_.y;sh_=cast_(vec3(q_.x,0.,q_.y));Lw*=1.-.36*sh_;}
  float T_=clamp(1.-Lw*(1.-.62*sh_),0.,1.);bool near_=!sky&&z<16.;vec2 q=an.x>max(an.y,an.z)?wp.zy:an.y>an.z?wp.xz:wp.xy;bool fl=an.y>max(an.x,an.z);
  float s1=near_?dot(wp,vec3(.58,.60,.55)):fl?q.y+q.x*.22:q.x*.95+q.y*.30,a1=near_?dot(wp,vec3(.6,-.7,.1)):fl?q.x:q.y;
  float s2=near_?dot(wp,vec3(-.62,.66,.42)):fl?q.x*.8-q.y*.5:q.x*.55-q.y*.83,a2=near_?dot(wp,vec3(.5,.6,-.6)):q.x+q.y;float s3=near_?dot(wp,vec3(.1,.98,.12)):fl?q.x:q.y+q.x*.06;
  if(skin_){s1=dot(wp,vec3(.80,.38,-.46));s2=dot(wp,vec3(-.30,.86,-.42));a1=dot(wp,vec3(-.35,.9,.2));a2=dot(wp,vec3(.9,.2,.3));}
  hatch=0.;chalk=0.;if(sat_<.3){float w_=1.-far_f*.45;hatch=etch(s1,a1,smoothstep(.30,.92,T_)*w_,5.4,1.);float t2=smoothstep(.52,.98,T_)*w_;if(t2>.02)hatch=max(hatch,etch(s2,a2,t2,6.2,7.));float t3=smoothstep(.74,1.,T_)*w_;if(t3>.02)hatch=max(hatch,etch(s3,a1+a2,t3,5.,13.));}
  if(uEve.y>0.)ln*=1.-.85*uEve.y*smoothstep(uEve.x*.75,uEve.x*1.35,length(wp-vec3(0.,4.,0.)))*step(Lw,.3);hatch*=1.-pap_*smoothstep(.34,.52,Lw)*(1.-smoothstep(.12,.40,sh_));float in_=max(0.,(b.r-.5)*2.);hatch=max(hatch,in_);ln*=1.-far_f*.55;if(pap_>.5){vec3 lo_=(uPg*vec4(ro,1.)).xyz,ld_=mat3(uPg)*rd;vec2 q_=lo_.xz+ld_.xz*(.02-lo_.y)/ld_.y;vec2 e_=abs(q_-vec2(0.,${SLIP.z.toFixed(3)}))-vec2(${(SLIP.w / 2).toFixed(2)},${(SLIP.h / 2).toFixed(2)});ln*=smoothstep(.03,.09,abs(max(e_.x,e_.y)));}`,
  block: /* glsl */`
  {float g_=(pp.r-.5)*.10+(vn(px*.9)-.5)*.10,x=Lw+g_*.6;vec3 p_=mix(uPal[2],uPal[3],smoothstep(.20,.40,x));p_=mix(p_,uPal[4],smoothstep(.52,.80,x));p_=mix(uPal[1],p_,smoothstep(.07,.19,x));p_=mix(uPal[0],p_,smoothstep(.0,.07,x));col=p_;
  if(sat_>.02){float mx_=max(c.r,max(c.g,c.b));vec3 k_=c.rgb/mx_;float cv=smoothstep(.03,.62,sat_);vec3 full=k_;float e_=bw.a*2.5;col=mix(col,e_>.2?mix(full*full,vec3(1.),.12)*min(1.15,e_):full*(.52+.2*pp.r)*(.6+.4*smoothstep(.1,.5,Lw)),cv);}}`,
  // what's on the paper gets read straight off the paper, so it's always sharp
  last: /* glsl */`col*=mix(vec3(1.),vec3(1.045,.95,.76),wm_);{vec4 a_=A(uv0);if(z>0.&&z<60.){vec3 lo_=(uPg*vec4(ro,1.)).xyz,ld_=mat3(uPg)*rd;float tp=(.012-lo_.y)/ld_.y;vec2 q_=lo_.xz+ld_.xz*tp;vec2 s_=vec2(q_.x/${SW.toFixed(2)}+.5,1.+q_.y/${SH.toFixed(2)}+uPull*1.02);float t2=(${SLIP.y.toFixed(3)}-lo_.y)/ld_.y;vec2 r_=lo_.xz+ld_.xz*t2;vec2 w_=vec2(r_.x/${SLIP.w.toFixed(2)}+.5,.5+(r_.y-(${SLIP.z.toFixed(3)}))/${SLIP.h.toFixed(2)});
    vec3 t_=vec3(1.),tb_=texture(uBig,vec2(s_.x,1.-s_.y)).rgb,ts_=texture(uSlip,vec2(w_.x,1.-w_.y)).rgb;if(abs(a_.w-${idOf(31, 331)})<.003&&s_.x>0.&&s_.x<1.&&s_.y>0.&&s_.y<1.)t_=tb_;else if(pap_>.5&&uPull>0.&&abs(a_.w-${idOf(31, 331)})<.003&&s_.y>1.&&s_.y<1.012)t_=vec3(.25);vec2 e_=abs(w_-.5)*vec2(${SLIP.w.toFixed(2)},${SLIP.h.toFixed(2)})-vec2(${(SLIP.w / 2).toFixed(2)},${(SLIP.h / 2).toFixed(2)});bool on_=abs(a_.w-${idOf(47, 332)})<.003;if(on_)t_=ts_;col*=mix(vec3(1.),t_,.95);if(pap_>.5){vec2 k_=on_?r_:q_;if(length(k_-uWb.xy)<uWb.z){float wd=0.,gl=0.,rd_=0.;for(int i=0;i<${NWET}-1;i++){vec4 a=uWet[i],c_=uWet[i+1];if(a.w<.5||c_.z<=0.)continue;vec2 u=c_.xy-a.xy,o=k_-a.xy;float h=clamp(dot(o,u)/max(1e-5,dot(u,u)),0.,1.),k=mix(a.z,c_.z,h),aa=length(vec2(dFdx(k_.x),dFdy(k_.x)))+.004;float w_1=smoothstep(.012+.020*k+aa,.012+.020*k-aa,length(o-u*h))*smoothstep(0.,.35,k);if(w_1>wd){wd=w_1;rd_=step(1.5,a.w);}vec2 o2=o+vec2(.008,.012);gl=max(gl,smoothstep(.006+aa,.0,length(o2-u*clamp(dot(o2,u)/max(1e-5,dot(u,u)),0.,1.)))*smoothstep(.45,1.,k));}col=mix(col,rd_>.5?vec3(.45,.03,.02):vec3(.13,.05,.34),wd*.9);col=mix(col,vec3(.93,.92,1.),gl*wd*.75);}}if(pap_>.5){float d_=max(e_.x,e_.y);col=mix(col,inkc,smoothstep(.030,.008,abs(d_+.012))*.75);if(!on_){vec2 h_=vec2((w_.x-.5)*${SLIP.w.toFixed(2)}-${(SLIP.w / 2 + .03).toFixed(2)},(.5-w_.y)*${SLIP.h.toFixed(2)}-${(SLIP.h / 2 + .04).toFixed(2)});float g_=max(h_.x,h_.y);if(w_.x>.01&&w_.y<.98&&d_>0.)col*=1.-.42*smoothstep(.055,-.02,g_);}}}}`,
  // the edge of the copper plate, and the paper round it
  edge: /* glsl */`if(uEdgeFade>0.){float m_=min(uAsp,1.);vec2 h_=vec2(uAsp,1.)*.5,q_=abs(vUv-.5)*vec2(uAsp,1.)-h_+.030*m_+.004;float d_=length(max(q_,0.))+min(max(q_.x,q_.y),0.)-.004+(vn(px*.05)-.5)*.0010;float a_=fwidth(d_);vec3 bare=uPal[4]*(.95+.06*pp.r);float bev=smoothstep(.010,.0,d_)*step(0.,d_);bare*=1.-.20*bev;bare*=1.-.10*smoothstep(.0016,.0,abs(d_-.010));col=mix(col,bare,smoothstep(-a_,a_,d_));}` };

// what the lamp does to him (kl_), and what the paper throws back up under his chin (kp_)
const GLOW = `vec3 a_=vec3(-1.25,7.3,-3.3)-vP,b_=vec3(1.0,4.4,-.2)-vP;float da_=dot(a_,a_),db_=dot(b_,b_),kl_=max(0.,dot(n,a_)/sqrt(da_)*.85+.18)*15./(6.+da_)*(1.-.75*smoothstep(24.,12.,da_))*uRoomU.x,kp_=max(0.,dot(n,b_)/sqrt(db_)*.72+.34)*7./(3.+db_)*uRoomU.x;`;
export const surf = {
  // stone, in courses
  320: `vec2 q=vK.w>.5?uv:abs(n.x)>.6?vP.zy:abs(n.y)>.6?vP.xz:vP.xy;float r=floor(q.y/2.7);vec2 g=vec2(q.x/5.4+mod(r,2.)*.5+.3*h11(r+3.),q.y/2.7),f=abs(fract(g)-.5);float nr=smoothstep(230.,60.,vZ);ink=max(line(.5-f.x,.010),line(.5-f.y,.020))*nr*smoothstep(.2,.45,vn(q*.7));alb=.86-.26*h21(floor(g)+vK.y)*nr-.16*fbm(q*.12+vK.y);ink=max(ink,smoothstep(.80,.86,vn(q*vec2(1.3,2.9)+7.))*.45*smoothstep(90.,30.,vZ));hs=0.;chk=0.;`,
  // drawers. All of it's drawers
  321: `vec2 q=vK.w>.5?uv:abs(n.x)>.6?vP.zy:vP.xy;vec2 g=q/vec2(3.0,2.0),c=floor(g),f=abs(fract(g)-.5);float nr=smoothstep(190.,50.,vZ);float ed=min((.5-f.x)*3.,(.5-f.y)*2.);ink=max(line(ed,.05),line(abs(ed-.22),.02)*.7)*nr;vec2 l=(fract(g)-vec2(.5,.60))*vec2(3.,2.);float lb=max(abs(l.x)-.52,abs(l.y)-.22);ink=max(ink,line(abs(lb),.03)*nr);vec2 kn=(fract(g)-vec2(.5,.30))*vec2(3.,2.);ink=max(ink,smoothstep(.17,.13,length(kn))*nr);alb=.62-.28*h21(c+vK.y);alb=mix(alb,.98,step(lb,0.));hs=0.;chk=0.;`,
  322: `alb=.42+.2*vn(vec2(uv.x*.7,uv.y*9.)+vK.y);ink=line(abs(fract(vn(vec2(uv.x*.4,uv.y*5.+vK.y))*4.)-.5),.06)*.5*smoothstep(80.,20.,vZ);hs=0.;chk=0.;`,
  // the galleries, lit by whoever's in
  323: `float c=floor(vK.z*10.+.5),s_=vP.x<6.?1.:-1.;vec3 nl=vec3(n.x*s_,n.y,n.z*s_),p=vO;float nr=smoothstep(200.,50.,vZ);vec2 q=abs(nl.x)>.6?p.zy:abs(nl.y)>.6?p.xz:p.xy;
    if(c==2.||c==5.){vec2 g=q/vec2(2.9,2.0),f=abs(fract(g)-.5);float ed=min((.5-f.x)*2.9,(.5-f.y)*2.);ink=max(line(ed,.05),line(abs(ed-.25),.02)*.6)*nr;vec2 l=(fract(g)-vec2(.5,.56))*vec2(2.9,2.);float lb=max(abs(l.x)-.5,abs(l.y)-.22);ink=max(ink,line(abs(lb),.03)*nr);alb=mix(.60-.25*h21(floor(g)+vK.y),.95,step(lb,0.)*nr);}
    else{if(vK.w>.5)q=uv;float r=floor(q.y/2.6);vec2 g=vec2(q.x/5.+mod(r,2.)*.5,q.y/2.6),f=abs(fract(g)-.5);ink=max(line(.5-f.x,.010),line(.5-f.y,.020))*nr*smoothstep(.2,.45,vn(q*.7+vK.y));alb=.84-.24*h21(floor(g)+vK.y)*nr;}
    float gl=0.,cd=floor(fract(vK.w)*1024.+.5);if(vK.w>.6&&0.>1.)cd=0.;for(int i=0;i<3;i++){float on_=mod(cd,8.)/7.;cd=floor(cd/8.);vec3 l=vec3(4.9,4.7,float(i-1)*6.2-1.)-p;float d2=dot(l,l);gl+=max(0.,dot(nl,l)/sqrt(d2)*.8+.2)*exp(-d2*.006)/(1.+d2*.03)*on_;}lift=min(.95,gl*3.1)*alb;hs=0.;chk=0.;`,
  // his coat, his linen, him, his hair
  325: `float sm=line(abs(vO.x),.012)*step(3.4,vO.y)*step(0.,vO.z)*step(vK.z,30.);alb=.26+.06*vn(vO.xy*3.);ink=sm*.8;hs=0.;chk=0.;wrapL=.05;lineS=.96;{${GLOW}float ev_=(1.-uRoomT.x)*smoothstep(70.,30.,da_);alb*=1.-.80*ev_;ink*=1.-ev_;lift=(.34*kl_+.20*kp_)*(1.-.75*ev_);}`,
  326: `if(vK.w<.5){alb=.97;hs=0.;chk=0.;wrapL=.2;{${GLOW}lift=.9*kl_+.9*kp_+.16*uRoomU.x*step(db_,30.);}if(vK.z>8.5&&vK.z<9.5){float e_=-vn_.y*.8-vn_.x*.35;alb=.4;lift=mix(.10,.92,smoothstep(-.80,-.42,e_))*(.2+.8*uRoomU.x);}}else if(vK.w<1.5){alb=.95;lift=.18;hs=0.;chk=0.;lineS=.8;}else{alb=.93;ink=max(line(abs(fract(vP.y*9.+.25*vn(vP.xz*3.))-.5),.13)*step(abs(n.y),.5)*.55,0.);hs=0.;chk=0.;}`,
  327: `alb=.88;hs=0.;chk=0.;wrapL=.15;lineS=.90;{${GLOW}lift=alb*(1.10*kl_+(1.0+.75*step(abs(mod(floor(vK.z+.5),16.)-2.),.1))*kp_+.17*uRoomU.x*step(db_,30.));}if(abs(vK.z-2.)<.5||vK.z>15.){float x_=abs(vO.x),my=abs(vO.y-.098+.30*vO.x*vO.x*4.*(1.-.5*x_));ink=smoothstep(.017,.006,my)*step(x_,.15)*step(vO.z,-.3)*step(vO.y,.3);ink=max(ink,smoothstep(.012,.004,abs(length(vec2(x_-.02,vO.y-.20)*vec2(.9,1.))-.205))*step(.13,x_)*step(vO.y,.20)*step(vO.z,-.3)*.8);}`,
  328: `alb=.30;hs=0.;chk=0.;float h_=abs(fract(atan(vO.z,vO.x)*9.+vO.y*1.5)-.5);ink=line(h_,.10)*.6;lineS=.7;{${GLOW}lift=.42*kl_+.32*kp_;}`,
  329: `alb=.5;spec=1.;hs=0.;chk=0.;lineS=.7;if(vK.z>8.5&&vK.z<9.5){float e_=vn_.y*.8+vn_.x*.35;alb=.25;spec=0.;lift=(.10+.88*smoothstep(.34,.18,abs(e_-.12))+.45*smoothstep(-.70,-.85,e_))*(.25+.75*uRoomU.x);}`,
  330: `{float s_=vO.x<0.?-1.:1.;vec2 e_=vec2(vO.x-s_*.185,vO.y-.415);float gy=floor(vK.w)/64.-.5,ld=fract(vK.w),bl=smoothstep(.25,.7,uRoomT.z),ly=mix(-.085,.135,ld)-.9*e_.x*e_.x-.12*s_*e_.x;alb=.9;hs=0.;chk=0.;lineS=.8;emis=.9*uRoomU.x*bl;lift=mix(.10+.62*uRoomU.x,.25,bl);
    if(bl<.5){if(e_.y>ly){lift*=.55;ink=line(e_.y-ly,.020);}else{vec2 g_=e_-vec2(vK.z,gy);float d_=length(g_);ink=smoothstep(.046,.036,d_);ink*=1.-smoothstep(.018,.010,length(g_-vec2(.016,.020)));}}}`,
  331: `alb=.97;lift=.30+.32*uRoomU.x;hs=0.;chk=0.;`,
  // a slip on its way out
  332: `vec4 t=vK.y<50.?vec4(1.):texture(uWords,uv);float d_=1.-min(t.r,min(t.g,t.b));alb=.97;ink=0.;lift=(.30+.32*uRoomU.x)*(1.-d_);alb*=1.-d_*.75;pig=mix(vec3(1.),t.rgb/max(.05,max(t.r,max(t.g,t.b))),step(.2,d_));pa=step(.2,d_);hs=0.;chk=0.;`,
  333: `float e_=1.-abs(vn_.z);if(e_<.55&&h21(floor(gl_FragCoord.xy))<2.)discard;alb=.7;hs=0.;chk=0.;lineS=.7;`,
  // a flame, the daylight, and the picture over the door
  334: `if(vK.w<.5){emis=2.4;pig=vec3(1.);hs=0.;lineS=.3;}else if(vK.w<1.5){vec3 t=texture(uWords,vec2(.5+(uv.x-.5)*.62,.10+uv.y*.86)).rgb;float m_=max(t.r,max(t.g,t.b));t=mix(t/max(m_,.02),vec3(1.),.10);emis=mix(2.4,.42+.75*m_,step(2.,float(textureSize(uWords,0).x)))*uRoomU.y;pig=t;pa=step(2.,float(textureSize(uWords,0).x));alb=.05;hs=0.;chk=0.;lineS=.3;}else{vec4 t=texture(uWords,uv);alb=t.g;ink=0.;lift=.12*t.g;emis=.5*t.g*t.g*(1.-.8*uRoomT.z);hs=0.;chk=0.;}`,
  335: `float e_=1.-abs(vn_.z);if(e_<.62)discard;alb=.95;lift=.3*uRoomU.x;hs=0.;chk=0.;lineS=.6;`,
  // red, and the only flower
  336: `if(vK.w<.1){alb=.6;pig=vec3(.80,.09,.07);pa=1.;hs=0.;chk=0.;}else{pig=vK.w>.5?vec3(1.,.36,.26):vec3(.20,.52,.30);pa=1.;alb=.8;lift=.35;if(vK.w>.9)ink=line(abs(uv.x-.5),.03)*.5;hs=0.;chk=0.;}`,
  // everything that's violet: the bottle, then ink that's got out
  337: `if(vK.w<.5){alb=.5+.4*smoothstep(.5,1.,abs(vn_.x));pig=vec3(.36,.16,.72);pa=.9;spec=1.;hs=0.;chk=0.;}else{alb=.5;pig=vec3(.40,.18,.86);pa=1.;emis=.42;hs=0.;chk=0.;lineS=.2;}`,
  338: `alb=vK.w>.5?.10:.40;hs=0.;chk=0.;spec=.4;wrapL=.05;lineS=.96;`,
  // the front of a drawer, and the card on the shelf
  339: `if(vK.w>8.){vec4 t=texture(uWords,vec2(uv.x,uv.y*.25));float d_=1.-min(t.r,min(t.g,t.b));alb=.95*(1.-.7*d_);lift=.3*(1.-d_);pig=mix(vec3(1.),vec3(.36,.16,.72),step(.15,d_));pa=step(.15,d_);hs=0.;chk=0.;}else{vec2 q=(uv-.5)*vec2(1.15,1.62);float ed=min(.575-abs(q.x),.81-abs(q.y));alb=.42+.2*vn(vec2(uv.x*2.,uv.y*22.)+vK.w*7.);ink=line(abs(ed-.07),.012)*.8;vec2 l=abs(q-vec2(0.,.22))-vec2(.44,.27);float lb=max(l.x,l.y);ink=max(ink,line(abs(lb-.03),.014));if(lb<0.){vec2 t_=vec2((q.x+.44)/.88,(q.y-.22+.27)/.54);t_.y=.25+.75*(t_.y+5.-vK.w)/6.;vec4 t=texture(uWords,t_);float d_=1.-min(t.r,min(t.g,t.b));alb=.95*(1.-.7*d_);ink=0.;pig=mix(vec3(1.),vec3(.36,.16,.72),step(.15,d_));pa=step(.15,d_);lift=.45*(1.-d_)*(.2+.8*uRoomU.x);}hs=0.;chk=0.;}`,
  324: `float c=floor(vK.z*10.+.5);alb=c==1.?.10:c==2.?.95:c==3.?1.:c==4.?.35:c==5.?.45:c==6.?1.:c==7.?.4:1.;vec3 l=vec3(2.3,4.7,-1.)-vO,nl=n*vec3(vP.x<6.?1.:-1.,1.,vP.x<6.?1.:-1.);float d2=dot(l,l),vLamp=floor(fract(vK.w)*1024.+.5)/7.;lift=(.25+.75*max(0.,dot(nl,l)/sqrt(d2)))*min(1.,2.4/(1.+d2*.35))*alb*vLamp;if(c==8.){emis=1.2*vLamp;lineS=.4;}if(c==3.)emis=1.5*smoothstep(.55,.9,uRoomT.z);if(c==9.){alb=.95;lift=.42;ink=line(abs(fract(uv.x*1.2732)-.5),.05)*.6;}hs=0.;chk=0.;lineS*=.8;`,
};

// who's still in. One number runs the whole building: 1 is everybody, 0 is nobody. The far ones go first
const SHIFT = `uniform vec4 uOut[8];float seatOrder(vec3 s){vec3 r=floor(s+.5);float h=fract(sin(dot(r,vec3(12.98,78.23,37.71)))*4375.54);return 1.-(.09*h+.91*min(1.,log(max(1.,length(s-vec3(0.,4.,0.))/44.))*.60));}
float inAt(vec3 s){return smoothstep(-.012,.012,seatOrder(s)-(1.03-uRoomT.x*1.06));}
float lampAt(vec3 s){float l=inAt(s);for(int i=0;i<8;i++)l*=1.-uOut[i].w*step(distance(s,uOut[i].xyz),1.);return l;}`;
const CELL = { vhead: SHIFT, vobj: `{float cd=0.;for(int i=2;i>=0;i--)cd=cd*8.+floor(lampAt((M*vec4(2.6,0.,float(i-1)*6.2,1.)).xyz)*7.*uRoomU.z+.5);vK.w+=cd/1024.;}` };
// look: everybody turns round. stand: everybody gets up. uRoomU.w: umbrellas
const FOLK = { vhead: SHIFT + `uniform vec3 uEyeAt;`, vobj: `{vec3 s_=M[3].xyz;float in_=inAt(s_),on_=lampAt(s_),id_=fract(sin(dot(floor(s_+.5),vec3(3.1,7.7,1.3)))*917.3);float c=floor(k.z*10.+.5);
  if(c<=3.||c==9.){float lk=smoothstep(0.,1.,uRoomT.z*1.6-id_*.6);if(c==2.||c==3.){vec3 pv=vec3(.15,4.95,0.);if(c==3.){vec3 c3=vec3(.70,5.19,sign(p.z)*.17);p=c3+vec3(0.,0.,sign(p.z)*.05*lk)+(p-c3)*(1.+lk*(.35+length(uEyeAt-s_)*.011));}vec3 q=p-pv;vec3 l=transpose(mat3(M))*(uEyeAt-s_-pv);float yw=atan(-l.z,l.x)*lk+(1.-lk)*(.16*sin(uTime*.7+id_*40.)-.1)*uRoomT.y,pt=(atan(l.y,length(l.xz))+.45)*lk*.8+.06*sin(uTime*3.+id_*9.)*uRoomT.y*(1.-lk);
      mat2 a=mat2(cos(pt),sin(pt),-sin(pt),cos(pt)),b=mat2(cos(yw),-sin(yw),sin(yw),cos(yw));q.xy=a*q.xy;q.xz=b*q.xz;n.xy=a*n.xy;n.xz=b*n.xz;p=q+pv;if(c==3.)p+=n*.05*lk;}
    if(c==1.&&p.x>.8&&p.y>3.7&&p.z>0.){p.xz+=vec2(.10*sin(uTime*11.+id_*50.),.16*sin(uTime*5.+id_*30.))*uRoomT.y*(1.-lk);}
    if(c==9.){float o=smoothstep(id_*.5,id_*.5+.35,uRoomU.w);p=mix(vec3(.2,6.6,0.),p,vec3(o,min(1.,o*1.3),o))*step(.01,o);p.x-=.3*(1.-o);}
    float up=smoothstep(0.,1.,uRoomT.w*1.5-id_*.5);p.y+=up*1.7;p*=step(.02,in_);}
  vK.w+=floor(on_*7.*uRoomU.z+.5)/1024.;}` };
const RIG = { vhead: `uniform mat4 uBone[${BN}];uniform vec4 uFace;`, vobj: `{float a=mod(floor(k.z+.5),256.),b2=floor(a/16.),b1=a-b2*16.;mat4 B=uBone[int(b1)]*(1.-k.w)+uBone[int(b2)]*k.w;p=(B*vec4(p,1.)).xyz;n=normalize(mat3(B)*n);if(abs(vK.x-330.)<.5){vK.z=uFace.x;vK.w=floor((uFace.y+.5)*64.)+clamp(uFace.z,.01,.99);}}` };

export function geo(art, Q) { const q = Q.low, G = {}; G.cell = cell(q); G.crowd = crowd(q); G.clerk = clerk(q); G.desk = desk(q); G.sheet = sheet(); G.slip = slip(); G.ream = ream(); G.walk = walker(q); G.bird = linebird(); G.streak = streak(); G.leaf = leaf(); G.face = quad(334, 37, 45, 2); G.day = quad(334, 5.4, 7.6, 1); G.garden = garden(q); G.perch = perch(q); G.giants = giants(q); G.end = endwall(q); return G; }

const VIOLET = '#4b1fb0', RED = '#c4170f';
const PW = 1280, PH = round(PW * SH / SW), SLW = 1280, SLH = round(SLW * SLIP.h / SLIP.w), NW = 12;
// how a tune knows whether anybody's working. work: 0 to 1
const SHOP = { work: 1 };
// a small waltz for people with a lot to do. Two bars of nothing much, then the tune again with one note wrong
const BASS = [38, 38, 33, 33, 33, 33, 38, 38, 38, 43, 43, 38, 40, 33, 38, 38], UPPER = [[62, 65], [62, 65], [61, 67], [61, 67], [61, 64], [61, 67], [62, 65], [62, 65], [60, 66], [62, 67], [62, 70], [62, 65], [62, 68], [61, 67], [62, 65], [62, 65]];
const AIR = [[74, 0, 77, 0, 76, 74], [81, 0, 0, 0, 77, 0], [79, 0, 76, 0, 73, 0], [76, 0, 0, 0, 0, 0], [73, 0, 76, 0, 79, 78], [82, 0, 0, 0, 79, 0], [77, 0, 81, 0, 77, 0], [74, 0, 0, 0, 0, 0], [78, 0, 81, 0, 84, 0], [82, 0, 79, 0, 74, 0], [82, 81, 79, 0, 77, 0], [77, 0, 0, 0, 74, 0], [76, 0, 80, 0, 83, 0], [81, 0, 79, 0, 76, 0], [74, 0, 73, 0, 74, 0], [62, 0, 0, 0, 0, 0]];
band.tune = (S, t, e, bar) => { const w = SHOP.work, n0 = max(0, bar - 2), b = bar < 2 ? 0 : n0 % 16, again = floor(n0 / 16) % 2; if (w < .04) return;
  for (let i = 0; i < 2; i++) if ((!i && e % 2 === 0) || Math.random() < w * .42) S.hit(i ? 'wood2' : 'wood', t + i * .163, (.05 + .06 * w) * (e || i ? .6 : 1), { rate: 1.5 + .25 * Math.random(), pan: Math.random() * 1.4 - .7 }); if (w < .22) return; // the typing pool
  if (e === 0) S.play('pizz', BASS[b], t, undefined, .44 * w); else if (e % 2 === 0) UPPER[b].forEach((n, i) => S.play('clarinet', n, t + rnd(e + bar) * .008, .11, (i ? .15 : .18) * w, { pan: .3 - i * .2, release: .05 })); if (w < .45 || bar < 2) return;
  if (b % 4 === 3 && e === 3) { S.play('glock', 98, t, undefined, .10 * w); S.hiss(t + .16, .24, .03 * w, 1500, 'bandpass', 1.4, .05, 700); } // ting, and back to the margin
  const n = AIR[b][e]; if (n) { const v = .30 * w * (e ? .82 : 1), wrong = again && e === 4 && b % 4 === 3 ? 1 : 0, long = AIR[b].slice(e + 1).every(x => !x) ? 2.2 : .62; S.play(again ? 'oboe' : 'bassoon', n - (again ? 0 : 12) + wrong, t, (30 / 92) * long, v, { attack: .02, release: .08 }); } };

export function make(C, R, G) {
  const { U, u } = C, A = V(), B = V(), M = new THREE.Matrix4(), M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), rng = C.rng || Math.random, low = C.Q?.low, calm = C.calm, snd = () => C.sound.c && C.sound.on ? C.sound : null, soon = (s, f) => jobs.push([s, f]); let jobs = [];
  const uOut = { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uEyeAt = { value: V() }, uStep = { value: new THREE.Vector4() }, uRain = { value: 0 }, uFall = { value: .3 }, uFace = { value: new THREE.Vector4(0, 0, .5, 0) };
  R.add(G.perch, { kinds: [320, 321] }, 0); R.add(G.giants, { kinds: [320] }, 0); R.add(G.end, { kinds: [320, 322] }, 0);

  // ---- paper. Two canvases for slips, so one can fly off while the next's being written on, one for the sheet and one for labels
  const paper = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; R.bin.push(t); g.lineCap = g.lineJoin = 'round'; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); return { c, g, t, w, h, dirty: true }; };
  const slips = [paper(SLW, SLH), paper(SLW, SLH)], big = paper(PW, PH), labels = paper(512, 2048), face = paper(512, 624); let cur = 0;
  const box = { x: 0, y: 0, w: 1, h: 1, tx: 0 }; let tally = 0, stamps = 0, inkUsed = 0, sheetAge = 0;
  const wipe = P => { P.g.fillStyle = '#fff'; P.g.fillRect(0, 0, P.w, P.h); P.dirty = true; };
  function fresh() { wipe(big); const { g, w, h } = big, asp = clamp(innerWidth / innerHeight, .45, 2.1), top = round(h * .405), H = h - top - 34; let bh = H, bw = bh * asp; if (bw > w - 90) { bw = w - 90; bh = bw / asp; } const tall = asp < .9; Object.assign(box, { x: tall ? w - 70 - bw : 44, y: top + (H - bh) / 2, w: bw, h: bh, tx: tall ? w - 70 - bw - 350 : 44 + bw + 46, end: tall ? w - 70 - bw - 30 : w - 40 });
    g.strokeStyle = '#5d6272'; g.lineWidth = 4; g.strokeRect(box.x, box.y, bw, bh); g.lineWidth = 1.8; g.strokeRect(box.x - 9, box.y - 9, bw + 18, bh + 18); tally = 0; inkUsed = 0; sheetAge = 0; }
  const nibline = (g, x0, y0, x1, y1, k) => { const d = y1 - y0, l = hypot(x1 - x0, d) || 1; g.lineWidth = k * (4.2 + 6.8 * max(0, d / l)); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  const scribe = (P, text, x, y, k, col, room) => { const { g } = P, W = write(text, room); g.strokeStyle = col; for (const s of W.s) for (let i = 1; i < s.length; i++) nibline(g, x + s[i - 1][0] * k, y - s[i - 1][1] * k, x + s[i][0] * k, y - s[i][1] * k, k); P.dirty = true; return W; };
  { // your portrait. It's a good likeness
    const { g, w, h } = face; g.fillStyle = '#d9d6cc'; g.fillRect(0, 0, w, h); g.strokeStyle = '#222'; g.lineWidth = 1.6; for (let i = 0; i < 150; i++) { const x = i * 7 - 260, d = abs(i * 7 - 520) / 520; g.globalAlpha = .35 + .4 * d; g.beginPath(); g.moveTo(x + 260, 0); g.lineTo(x, h); g.stroke(); } g.globalAlpha = 1;
    g.save(); g.translate(262, 262); g.rotate(PI + .10); g.scale(1.32, 1.32); g.lineWidth = 6; g.fillStyle = '#f7f5ee'; g.beginPath(); g.moveTo(-64, 20); g.bezierCurveTo(-66, -30, -66, -120, -62, -170); g.bezierCurveTo(-58, -196, -26, -196, -22, -170); g.lineTo(-18, -44); g.bezierCurveTo(-6, -62, 24, -58, 26, -32); g.bezierCurveTo(38, -48, 64, -40, 66, -14); g.bezierCurveTo(78, -26, 100, -14, 98, 12); g.bezierCurveTo(100, 60, 90, 96, 78, 128); g.lineTo(-44, 128); g.bezierCurveTo(-52, 96, -66, 60, -64, 20); g.closePath(); g.fill(); g.stroke();
    g.lineWidth = 4; g.beginPath(); g.moveTo(26, -32); g.lineTo(26, 30); g.moveTo(66, -14); g.lineTo(63, 38); g.moveTo(-18, -44); g.lineTo(-16, 26); g.moveTo(-52, -166); g.bezierCurveTo(-48, -182, -34, -182, -32, -166); g.moveTo(-58, 62); g.bezierCurveTo(-30, 40, 6, 44, 44, 58); g.bezierCurveTo(56, 66, 48, 82, 30, 80); g.bezierCurveTo(4, 78, -20, 84, -36, 100); g.stroke(); g.lineWidth = 2; for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(95 - i * 1.2, 14 + i * 7); g.lineTo(68 - i * 1.2, 24 + i * 7); g.stroke(); } for (let i = 0; i < 15; i++) { g.beginPath(); g.moveTo(-24, -150 + i * 8); g.lineTo(-37, -143 + i * 8); g.stroke(); }
    g.lineWidth = 5; g.fillStyle = '#fff'; g.fillRect(-60, 128, 156, 30); g.strokeRect(-60, 128, 156, 30); g.fillStyle = '#17171c'; g.fillRect(-78, 158, 192, 240); for (const y of [186, 216]) { g.fillStyle = '#ddd'; g.beginPath(); g.arc(-54, y, 7, 0, TAU); g.fill(); } g.restore(); }
  Object.assign(HU.uBig, { value: big.t }); HU.uPg.value.copy(DM).invert();

  // ---- him, his desk and his things
  const bones = Array.from({ length: BN }, () => new THREE.Matrix4()), him = R.add(G.clerk, { kinds: [322, 325, 326, 327, 328, 329, 330], ...RIG, uniforms: { uBone: { value: bones }, uFace }, id: 5 }, 0), SEAT = new THREE.Matrix4();
  const pb = Array.from({ length: PN }, () => new THREE.Matrix4()); R.add(G.desk, { kinds: [322, 329, 333, 334, 335, 336, 337, 338, 339], ...PROPS, uniforms: { uBone: { value: pb } }, words: labels.t, id: 21 }, 0);
  R.add(G.sheet, { kinds: [331], id: 31 }, 0).applyMatrix4(DM); const pad = R.add(G.slip, { kinds: [332], id: 47, words: slips[0].t }, 0), PADM = mul(DM, T(0, SLIP.y, SLIP.z)); pad.matrixAutoUpdate = false; pad.matrix.copy(PADM);
  const fly = R.add(G.slip, { kinds: [332], id: 53, words: slips[1].t, vhead: 'uniform float uCurl;', uniforms: { uCurl: { value: 0 } }, vobj: `{float c_=uCurl*7.;if(c_>.01){float r=${SLIP.h.toFixed(2)}/c_,a=(p.z+${(SLIP.h / 2).toFixed(2)})/r;p.z=r*sin(a)-${(SLIP.h / 2).toFixed(2)};p.y=r*(1.-cos(a));n=vec3(0.,cos(a),-sin(a));}}` }, 0); fly.matrixAutoUpdate = false; fly.visible = false;
  const me = { nib: V(-1, .3, -1.4), soft: V(-1, .3, -1.4), gl: 0, wantGl: 0, tired: 0, scoot: 0, dodge: 0, left: null, look: 0, wantLook: 0, yaw: 0, lean: 0, nod: 0, stretch: 0, hidden: false, slump: 0 }, B1 = V(), B2 = V(), B3 = V(), E = new THREE.Euler();
  // point a bone from a to b. It was made pointing at -z
  const aim = (m, a, b, up, z0) => { const z = B1.copy(a).sub(b).normalize(), x = B2.crossVectors(up, z).normalize(), y = B3.crossVectors(z, x); m.makeBasis(x, y, z).setPosition(a); return m.multiply(M2.makeTranslation(0, 0, z0)); };
  const SC1 = V(1, 1, 1), w0 = V(), w1 = V(), el = V(), hd = V(), fw = V(), hx = V(), pole = V();
  // an arm that ends up with its hand (a frame) in the right spot
  function arm(i, sh, H) { w0.copy(sh); w1.setFromMatrixPosition(H); hd.copy(w1).sub(w0); const d = hd.length(), g_ = clamp(d / ((L1 + L2) * .97), 1, 1.24), l1 = L1 * g_, l2 = L2 * g_, mx = (l1 + l2) * .995, a = min(d, mx); /* a bit of give in the sleeves */ hd.multiplyScalar(1 / d); if (d > mx) { w1.copy(w0).addScaledVector(hd, mx); H.setPosition(w1); } const c = (l1 * l1 + a * a - l2 * l2) / (2 * a), h = sqrt(max(0, l1 * l1 - c * c)); pole.set(i === 3 ? .75 : -.75, -1, .55); pole.addScaledVector(hd, -pole.dot(hd)).normalize(); el.copy(w0).addScaledVector(hd, c).addScaledVector(pole, h); aim(bones[i], w0, el, UP, 0).scale(SC1.set(1, 1, g_)); aim(bones[i + 1], el, w1, UP, 0).scale(SC1).multiply(M2.makeTranslation(0, 0, L1)); bones[i + 2].copy(H); }
  const HR = new THREE.Matrix4(), HL = new THREE.Matrix4(), S0 = V(), nW = V(0, 1, 0).transformDirection(DM), tip = V(), off = V(), rot = (x, y, z) => M1.makeRotationFromEuler(E.set(x, y, z, 'YXZ'));
  // where a head has to turn to see something, given the body it's on
  const see = (m, p, o) => { const d = B1.copy(p).sub(B2.setFromMatrixPosition(m)).applyMatrix4(M2.copy(m).setPosition(0, 0, 0).transpose()); o.y = atan2(-d.x, -d.z); o.x = atan2(d.y, hypot(d.x, d.z)); return o; };
  const GRIP = NIB.clone().addScaledVector(HOLD, .78), HB = new THREE.Matrix4(), HM = new THREE.Matrix4(), aimE = new THREE.Euler(), aimC = new THREE.Euler(), QP = new THREE.Quaternion(), QH = new THREE.Quaternion(), g0 = V(), g1 = V(), face_ = { b: 0, bv: 4, lid: .5, x: 0, y: 0 };
  const flat = (o, x, y, z, fx, fz) => { fw.set(fx, 0, fz).transformDirection(DM); hx.crossVectors(fw, nW).normalize(); return o.makeBasis(hx, nW, B1.copy(fw).negate()).setPosition(A.set(x, y, z).applyMatrix4(DM)); };
  const between = (a, b, k) => { QP.setFromRotationMatrix(a); QH.setFromRotationMatrix(b); g0.setFromMatrixPosition(a).lerp(g1.setFromMatrixPosition(b), k); g0.y += sin(k * PI) * .35; a.makeRotationFromQuaternion(QP.slerp(QH, k)).setPosition(g0); };
  // t: how long it takes, a: getting there, b: getting back
  const LEFT = { slip: { a: .16, b: .34, d: .62, f: (m, t, e) => flat(m, -2.05, .42 + .35 * e, -2.75 - .5 * e, .5, -1) },
    head: { a: .5, b: .5, d: 2.5, f: (m, t) => { const w = sin(t * 19) * ss(.5, .7, t) * (1 - ss(1.8, 2, t)); fw.set(1, -.02 + .05 * w, -.10 + .10 * w).normalize().transformDirection(bones[2]); hx.set(-.05, 1, .12).transformDirection(bones[2]); B2.crossVectors(fw, hx).normalize(); hx.crossVectors(B2, fw).normalize(); m.makeBasis(B2, hx, B1.copy(fw).negate()).setPosition(A.set(-.78 + .05 * w, 1.13, .16).applyMatrix4(bones[2])); } },
    sheet: { a: .22, b: .45, d: 1.25, f: (m, t) => { const u = ss(.22, .8, t); flat(m, -2.3 + .3 * u, .2 + .5 * ss(.7, .9, t), -1.6 - 1.1 * u, .4, -1); } } };
  // arms right up, for a yawn
  const up_ = (o, s, back) => { fw.set(s * .30, 1, -.12).normalize().transformDirection(back); hx.set(s * .25, .1, 1).transformDirection(back); B2.crossVectors(fw, hx).normalize(); hx.crossVectors(B2, fw).normalize(); return o.makeBasis(B2, hx, B1.copy(fw).negate()).setPosition(A.set(s * 1.22, 6.72, -.10).applyMatrix4(back)); };
  function reach(k) { if (me.left && k !== 'sheet' || me.hidden || st.home >= 0) return; me.left = { t: 0, ...LEFT[k] }; }
  function sit(dt, t) {
    const port = eye.port, ex = x => 1 - exp(-dt * x), k = ex(9), L = me.look += (me.wantLook - me.look) * ex(7), G_ = me.gl += (me.wantGl * (1 - me.wantLook) - me.gl) * ex(me.wantGl ? 6 : 8), sx = me.stretch;
    const sc = st.home >= 0 ? 0 : 1.75 * ss(.1, 2.5, me.soft.x) * (1 - .35 * ss(-2.7, -3.05, me.soft.z)) * (1 - L); me.scoot += (sc - me.scoot) * ex(8); // he shuffles his stool along when it's a long way over, but not in front of the words
    SEAT.makeTranslation(mix(-1.75, -1.42, port) + me.scoot, 0, 2.05 + .50 * port - .15 * me.scoot).multiply(rot(0, -.36 + .10 * me.scoot, 0)); bones[11].copy(SEAT); const up = me.up; if (up > 0) SEAT.premultiply(M2.makeTranslation(-1.0 * up, .25 * sin(up * PI) - .35 * up * up, -.2 * up));
    // the hand goes along behind the nib, and the fingers do the rest
    me.soft.lerp(me.nib, ex(13)); A.copy(me.soft).sub(me.nib); const ln = A.length(); if (ln > .20) me.soft.copy(me.nib).addScaledVector(A, .20 / ln);
    tip.set(mix(me.soft.x, -1.5, L * .9), .012 + me.soft.y + .25 * L, mix(me.soft.z, -.9, L * .9)).applyMatrix4(DM); S0.copy(SHO[0]).applyMatrix4(SEAT); const far = max(0, tip.distanceTo(S0) - 3.0); me.lean += (far - me.lean) * k;
    const br = .012 * sin(t * 1.7); bones[0].copy(SEAT); const back = bones[1].copy(SEAT).multiply(M2.makeTranslation(HIP.x, HIP.y, HIP.z)).multiply(rot(-clamp(.15 + me.lean * .21, 0, .70) * (1 - L * .7) + br + sx * .30, -clamp(.12 + me.lean * .16, -.2, .5) - L * .34, -clamp(me.lean * .10, 0, .3) * (1 - L))).multiply(M2.makeTranslation(-HIP.x, -HIP.y, -HIP.z));
    // his head follows the nib, turned out a bit so you can see what he makes of it. Now and then he looks at you over his glasses
    HB.copy(back).multiply(M2.makeTranslation(NECK.x + .05 * G_, NECK.y + .06 + .16 * G_, NECK.z)); A.copy(me.soft).applyMatrix4(DM); see(HB, A, aimE); see(HB, C.cam.position, aimC); const wy = clamp(aimE.y - .30, -1.25, .1), wx = clamp(aimE.x * .62, -.5, .1), cy = clamp(aimC.y, -1.72, .4);
    bones[2].copy(HB).multiply(rot(mix(mix(wx + me.nod, -.10, G_), .10, L) + sx * .55, mix(mix(wy, cy, G_), -1.83, L) + me.yaw, mix(mix(-.06, .10, G_), .16, L)));
    see(bones[2], C.cam.position, aimC); see(bones[2], A.copy(me.nib).applyMatrix4(DM), aimE); const F_ = face_; F_.bv -= dt; if (F_.bv < 0) F_.bv = 2.2 + 3.5 * rng(); const blink = F_.bv < .14 ? 1 : 0, wake_ = max(G_, L); F_.x += (clamp(mix(-aimE.y, -aimC.y, wake_) * .10, -.065, .065) - F_.x) * ex(16); F_.y += (clamp(mix(aimE.x * .10, aimC.x * .14 + .012, wake_), -.055, .055) - F_.y) * ex(16);
    F_.lid += ((blink ? 0 : sx > .2 ? .05 : mix(.40, .93, wake_) - .30 * me.tired * (1 - wake_)) - F_.lid) * ex(26); uFace.value.set(F_.x, F_.y, F_.lid, 0); F_.b += (mix(-.02, .085, G_) + .10 * sx - F_.b) * ex(9); bones[10].copy(bones[2]).multiply(M2.makeTranslation(0, F_.b, -.01));
    if (me.pack > 0) { tip.lerp(g0.set(1.0, 3.9, -1.0).applyMatrix4(SEAT), ss(.45, 1, me.pack)); }
    S0.copy(SHO[0]).applyMatrix4(back); fw.copy(tip).sub(S0); fw.addScaledVector(nW, -fw.dot(nW)).normalize(); hx.set(0, 0, -1).transformDirection(DM); fw.lerp(hx, .46).normalize(); hx.crossVectors(fw, nW).normalize(); HR.makeBasis(hx, nW, B1.copy(fw).negate()); off.copy(NIB).transformDirection(HR).multiplyScalar(NIB.length()); HR.setPosition(tip.sub(off)); if (sx > .01) between(HR, up_(HM, 1, back), sx); arm(3, S0, HR);
    // the pen: the nib's where the ink is, and the rest of it goes through his fingers
    g0.copy(me.nib).setY(me.nib.y + .012).applyMatrix4(DM); g1.copy(GRIP).applyMatrix4(bones[5]); A.copy(NIB).applyMatrix4(bones[5]); if (L > .02 || sx > .01) g0.lerp(A, max(ss(0, .3, L), ss(0, .1, sx))); QP.setFromUnitVectors(B1.copy(HOLD).transformDirection(bones[5]), B2.copy(g1).sub(g0).normalize()); bones[9].makeTranslation(g0.x, g0.y, g0.z).multiply(M2.makeRotationFromQuaternion(QP)).multiply(M1.extractRotation(bones[5])).multiply(M2.makeTranslation(-NIB.x, -NIB.y, -NIB.z));
    if (me.pack > 0) { // he puts the pen down on the paper
      B1.set(1, 0, .16).normalize().transformDirection(DM); HM.makeRotationFromQuaternion(QP.setFromUnitVectors(HOLD, B1)); HM.setPosition(g0.set(-1.9, .07, -.42).applyMatrix4(DM)); HM.multiply(M2.makeTranslation(-NIB.x, -NIB.y, -NIB.z)); if (me.pack < .55) { me.pen0 ||= bones[9].clone(); bones[9].copy(me.pen0); between(bones[9], HM, ss(0, .55, me.pack)); } else bones[9].copy(HM); } else me.pen0 = null;
    // the other hand holds the paper still, unless it's wanted
    me.dodge += (ss(-1.15, -1.75, me.soft.x) - me.dodge) * ex(7); flat(HL, -2.50 + .30 * port - .08 * me.dodge, .172, -1.42 + .62 * me.dodge, .62, -1); // out of its own way
     const j = me.left; if (j) { j.t += dt; const e = ss(0, j.a, j.t) * (1 - ss(j.d - j.b, j.d, j.t)); j.f(HM, j.t, e); between(HL, HM, e); if (j.t > j.d) me.left = null; } if (me.pack > 0) { g0.setFromMatrixPosition(HL).lerp(tip.set(-1.0, 3.8, -.9).applyMatrix4(SEAT), ss(.3, 1, me.pack)); HL.setPosition(g0); } if (sx > .01) between(HL, up_(HM, -1, back), sx); S0.copy(SHO[1]).applyMatrix4(back); arm(6, S0, HL);
    shade();
  }
  // what throws a shadow on the paper: his forearms, his hands and the pen
  const PARTS = [[4, 0, 0, -L1, .22, 0, 0, -L1 - L2, .17], [5, .02, 0, 0, .15, .05, .03, -.42, .16], [5, .04, .08, -.45, .12, .01, -.05, -.88, .07], [5, .15, 0, -.40, .10, .14, -.30, -.58, .06], [9, NIB.x, NIB.y, NIB.z, .010, NIB.x + HOLD.x * 2.3, NIB.y + HOLD.y * 2.3, NIB.z + HOLD.z * 2.3, .055],
    [7, 0, 0, -L1, .22, 0, 0, -L1 - L2, .17], [8, 0, -.02, 0, .15, 0, -.03, -.40, .16], [8, .135, -.03, -.40, .07, .246, -.13, -.94, .045], [8, .0, -.02, -.42, .11, -.03, -.13, -1.0, .07], [8, -.135, -.05, -.36, .06, -.268, -.13, -.79, .04], [8, .07, -.05, -.05, .08, .385, -.13, -.50, .045]];
  function shade() { PARTS.forEach((p, i) => { for (const [o, k] of [[HU.uCa.value[i], 1], [HU.uCb.value[i], 5]]) { A.set(p[k], p[k + 1], p[k + 2]).applyMatrix4(bones[p[0]]).applyMatrix4(HU.uPg.value); o.set(A.x, A.y, A.z, p[k + 3]); } }); HU.uLm.value.w = me.hidden ? 0 : st.lamp; }
  // ink that's still wet. x, z, how wet, and whether it's joined to the next bit
  const wets = []; function wet(p, c = 1) { const l = wets.at(-1); if (l && l.on && hypot(l.x - p.x, l.z - p.z) < .022) return; wets.push({ x: p.x, z: p.z, k: 1, on: c }); if (wets.length > NWET) wets.shift(); }
  function dry(dt) { const W = HU.uWet.value; let x0 = 9, x1 = -9, z0 = 9, z1 = -9; for (const w of wets) w.k -= dt * 1.25; while (wets.length && wets[0].k <= 0) wets.shift(); W.forEach((o, i) => { const w = wets[i]; if (!w) return o.set(0, 0, 0, 0); o.set(w.x, w.z, w.k, w.on); x0 = min(x0, w.x); x1 = max(x1, w.x); z0 = min(z0, w.z); z1 = max(z1, w.z); }); HU.uWb.value.set((x0 + x1) / 2, (z0 + z1) / 2, wets.length > 1 ? hypot(x1 - x0, z1 - z0) / 2 + .08 : -1, 0); }
  const lift = () => { const w = wets.at(-1); if (w) w.on = 0; };

  // ---- everybody else
  const cells = [], seats = [], LV = low ? 4 : 5; for (const s of [-1, 1]) for (let i = 0; i < BAYS; i++) for (let l = -LV; l <= LV; l++) cells.push([s, 18 - i * BW, l]);
  const put = ([s, z, l], m) => m.makeRotationY(s < 0 ? 0 : PI).setPosition(s < 0 ? WL : WR, l * LH, z);
  R.many(G.cell, { kinds: [322, 323], ...CELL, uniforms: { uOut } }, cells.length, (i, m) => put(cells[i], m), 0);
  R.many(G.crowd, { kinds: [324], ...FOLK, uniforms: { uOut, uEyeAt } }, cells.length * 3, (i, m) => { put(cells[floor(i / 3)], m).multiply(M.makeTranslation(2.6, 0, SEATS[i % 3])); seats[i] = V().setFromMatrixPosition(m); }, 1);
  // paper on the cabinet, paper in the air, ink in the air
  const NR = low ? 26 : 40, reams = Array.from({ length: NR }, (_, i) => ({ h: .10 + .16 * rng(), a: (rng() - .5) * .5, x: (rng() - .5) * .22, z: (rng() - .5) * .22, p: V(), v: V(), w: V(), q: new THREE.Quaternion(), out: 0 })), stack = R.many(G.ream, { kinds: [326], id: 61 }, NR, (i, m) => m.makeScale(0, 0, 0), 0); let pile = 5, pileK = 5, topY = CAB.h;
  const tumble = `float h_=fract(sin(float(gl_InstanceID)*12.98)*4375.5),g_=fract(h_*71.3),w_=fract(h_*917.7);`;
  R.many(G.leaf, { kinds: [326], vhead: 'uniform float uFall;', uniforms: { uFall }, vobj: `{${tumble}float y=mod(h_*170.-uTime*(3.+3.*g_),170.)-70.,a=uTime*(.6+g_)+h_*40.;p*=step(w_,uFall);p=vec3(p.x*cos(a)-p.y*sin(a),p.x*sin(a)+p.y*cos(a),p.z);p.yz=mat2(cos(a*.7),sin(a*.7),-sin(a*.7),cos(a*.7))*p.yz;p+=vec3(-34.+80.*g_+5.*sin(a),y,-14.-170.*w_*w_*(1./max(.2,uFall))*uFall+3.*cos(a*.8));}` }, low ? 40 : 80, (i, m) => m.identity(), 1);
  const rain = R.many(G.streak, { kinds: [337], noShadow: 1, vhead: 'uniform float uRain;', uniforms: { uRain }, vobj: `{${tumble}float y=mod(h_*150.-uTime*(62.+20.*g_),150.)-60.;p*=step(w_,uRain);float z_=-16.-200.*fract(w_*53.1)*fract(w_*53.1);p.xy*=vec2(1.+.022*abs(z_),1.+.008*abs(z_));p+=vec3(-40.+92.*g_,y,z_);}` }, low ? 260 : 620, (i, m) => m.identity(), 1); rain.visible = false;
  // the ones with their hats on. The first one's him
  const walkers = Array.from({ length: NW }, (_, i) => ({ z: 0, x: 0, y: 0, on: 0, ry: 0, v: 8.6 + rng() * 1.6, t: 0, side: i % 2 ? 1 : -1 })), folk = R.many(G.walk, { kinds: [325, 326, 327, 328, 329, 338], vhead: STRIDE, vobj: WALK, uniforms: { uStep }, id: 67 }, NW, (i, m) => m.makeScale(0, 0, 0), 0); folk.visible = false;
  const blank = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); blank.needsUpdate = true; R.bin.push(blank); const day = R.add(G.day, { kinds: [334], words: blank, id: 71 }, 1); day.position.set(0, 3.2, FAR - .4);
  const port = R.add(G.face, { kinds: [334], words: face.t, id: 73 }, 1); port.position.set(0, 36, FAR + .3);
  const bird = R.add(G.bird, { kinds: [337], noShadow: 1, vhead: 'uniform float uFlit;', uniforms: { uFlit: { value: 0 } }, vobj: `if(k.w>.5){float a=k.z*uFlit*sin(uTime*21.),r=p.z;p.z=r*cos(a);p.y+=k.z*r*sin(a)*0.+abs(r)*sin(uTime*21.)*uFlit*.8;}vK.w=1.;`, id: 79 }, 1); bird.visible = false;
  let garden_ = null;

  // ---- what's going on
  const eye = { port: 0, wide: 0, p: V(), x: 0, y: 0, f: 0, kick: 0 }, P = { lamp: 2.2, fill: 1.0, key: .8, amb: .03, exp: 1.2, mist: .0036, haze: .42, beam: .02 };
  let st, used, visit = 1;
  const reset = () => ({ t: 0, crew: .8, busy: 0, look: 0, stand: 0, umb: 0, lamp: 1, lampOn: true, dim: 1, looked: 0, lookT: -1, bell: -1, ink: -1, inkK: 0, stamp: -1, tube: -1, pod: -1, thud: 0, home: -1, tea: false, seen: false, doodle: 0, yawn: -1, open: 0, drawer: Array(6).fill(-1), press: 0, act: 0, gone: 0, n: 0, clerkN: 0, hatY: 0, hatV: 0, hush: [0, 0, 0, 0, 0] });

  // ---- the pen. Jobs come first: words, crosses, birds. Otherwise it follows you about, and catches up if it has to
  const pen = { job: null, jobs: [], q: [], x: 200, y: 600, last: null, rest: 0 }, onSlip = (x, y, up, o) => o.set((x / SLW - .5) * SLIP.w, SLIP.y + up, SLIP.z + (y / SLH - .5) * SLIP.h), onBig = (x, y, up, o) => o.set((x / PW - .5) * SW, up, -(1 - y / PH) * SH);
  // strokes: lists of points already in the paper's pixels
  const job = (P, strokes, o = {}) => { let n = 0; for (const s of strokes) for (let i = 1; i < s.length; i++) n += hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); const j = { P, s: strokes, k: o.k || 1, col: o.col || VIOLET, v: o.v || max(900, n / (o.secs || 1)), i: 0, j: 0, f: 0, done: o.done, air: 0, slip: P !== big, wob: o.wob || 0 }; o.now ? pen.jobs.unshift(j) : pen.jobs.push(j); return j; };
  function scratch(dt) {
    let left; if (!pen.job && pen.jobs.length) { pen.job = pen.jobs.shift(); pen.job.air = .07; lift(); }
    if (pen.job || pen.q.length) pen.rest = 0;
    const j = pen.job; if (j) {
      const map = j.slip ? onSlip : onBig, g = j.P.g; if (j.air > 0) { j.air -= dt; const p = j.s[j.i]?.[0]; if (p) { map(p[0], p[1], .16, A); me.nib.lerp(A, 1 - exp(-dt * 34)); } return; }
      left = j.v * dt; g.strokeStyle = j.col; while (left > 0 && j.i < j.s.length) { const s = j.s[j.i], a = s[j.j], b = s[j.j + 1]; if (!b) { j.i++; j.j = 0; j.f = 0; left -= 20; lift(); continue; } const L = hypot(b[0] - a[0], b[1] - a[1]) || 1e-3, r = L * (1 - j.f), d = min(left, r), f = j.f + d / L; const w = j.wob ? (sin(j.i * 3 + j.j * .7) + sin(j.j * .31)) * j.wob : 0; nibline(g, mix(a[0], b[0], j.f), mix(a[1], b[1], j.f) + w, mix(a[0], b[0], f), mix(a[1], b[1], f) + w, j.k); left -= d; if (f > .999) { j.j++; j.f = 0; } else j.f = f; pen.x = mix(a[0], b[0], f); pen.y = mix(a[1], b[1], f) + w; map(pen.x, pen.y, 0, A); wet(A, j.col === RED ? 2 : 1); }
      j.P.dirty = true; map(pen.x, pen.y, 0, me.nib); st.ink = 1; if (j.i >= j.s.length) { pen.job = null; pen.last = null; j.done?.(); } return; }
    const Q = pen.q; if (Q.length) { const g = big.g; g.strokeStyle = VIOLET; let len = 0, p = pen.last; for (const q of Q) { if (p && !q[2]) len += hypot(q[0] - p[0], q[1] - p[1]); p = q; } left = max(500, len * 9) * dt; if (!pen.last) { lift(); pen.last = [...Q[0]]; onBig(Q[0][0], Q[0][1], .02, me.nib); }
      while (left > 0 && Q.length) { const a = pen.last, b = Q[0]; if (b[2]) { pen.last = [b[0], b[1]]; Q.shift(); lift(); continue; } const L = hypot(b[0] - a[0], b[1] - a[1]); if (L < .01) { Q.shift(); continue; } const d = min(left, L), x = a[0] + (b[0] - a[0]) * d / L, y = a[1] + (b[1] - a[1]) * d / L; g.lineWidth = 4.6 + 2.6 * max(0, (y - a[1]) / d); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(x, y); g.stroke(); inkUsed += d; a[0] = x; a[1] = y; left -= d; onBig(x, y, 0, A); wet(A); if (d >= L) Q.shift(); }
      big.dirty = true; onBig(pen.last[0], pen.last[1], 0, me.nib); st.ink = 1; return; }
    // nothing to write. It hangs about over the paper
    // once he's finished a line he sits back, so he's not in front of it
    pen.rest += dt; const off = !pen.last && pen.rest > .5; if (pen.last) onBig(pen.last[0], pen.last[1], .06 + .03 * sin(st.t * 2), A); else if (off) A.set(min(me.nib.x, -.55), .07 + .02 * sin(st.t * 2), -1.62); else A.copy(me.nib).setY(.12); me.nib.lerp(A, 1 - exp(-dt * (off ? 4.5 : 8)));
  }

  // ---- the slips
  const slip = { state: 'blank', t: 0, key: '', want: null, fly: -1, hold: 2.4 };
  const pickLine = (key, d = {}) => { const L = LINES[key]; if (!L) return null; const n = used.get(key) || 0; if (n >= L.length) return null; used.set(key, n + 1); const steady = /^(still|back|gone|circle|mash|look|told|spite|been)/.test(key); let s = L[steady ? n : (n + visit - 1) % L.length]; s = s.replace(/\bN\b/, d.n ?? '').replace(/\bM\b/, d.m ?? '').replace(/\bK\b/, d.k ?? ''); if (ob.finger) s = s.replace(/([Cc])lick(ed|ing)?/g, (m, c, e) => (c === 'C' ? 'T' : 't') + 'ap' + (e ? 'p' + e : '')); return s; };
  // ask for something to be written down. Higher pri gets in first
  function note(key, pri = 3, d = {}) { if (st.home >= 0 && !d.home) return false; if (slip.want && slip.want.pri > pri) return false; if (!d.text && (used.get(key) || 0) >= (LINES[key]?.length ?? 0)) return false; slip.want = { key, pri, d, t: st.t }; return true; }
  function send() { // the finished one goes up the pipe
    wets.length = 0; reach('slip');
    const s = slips[cur]; cur = 1 - cur; HU.uSlip.value = slips[cur].t; pad.material.uniforms.uWords.value = slips[cur].t; wipe(slips[cur]); fly.material.uniforms.uWords.value = s.t; fly.visible = true; slip.fly = 0; }
  function jot(text, o = {}) {
    let k = 1.16; let W = write(text, (SLW - 90) / k, 124); while (W.n > 2 || W.w * k > SLW - 70) { k *= .94; W = write(text, (SLW - 90) / k, 124); } const top = W.n > 1 ? 122 * k / 1.16 : SLH / 2 + 34, x0 = 44; const blind = !st.lampOn; let y0 = blind ? top + 8 : top;
    job(slips[cur], W.s.map((s, i) => s.map(([x, y]) => [x0 + x * k, y0 - y * k + (blind ? x * .02 * sin(i) : 0)])), { k, secs: clamp(text.length * .05, .5, 1.9) / (o.fast ? 1.5 : 1), wob: blind ? 7 : 0, now: 1, done: () => { slip.state = 'read'; slip.t = 0; o.done?.(); } }); slip.state = 'writing'; st.n++; }
  function slips_(dt) {
    slip.t += dt; const w = slip.want; if (w && st.t - w.t > (w.pri > 7 ? 9 : 3.2)) slip.want = null;
    if (slip.fly >= 0) { slip.fly += dt / .62; const f = slip.fly, e = ss(.0, 1, f); fly.material.uniforms.uCurl.value = ss(.05, .75, f); A.setFromMatrixPosition(PADM); B.set(TUBE.x, 6.95, TUBE.z); const y = sin(e * PI) * 2.6; fly.matrix.copy(PADM).setPosition(A.lerp(B, e * e)); fly.matrix.elements[13] += y; fly.matrix.multiply(rot(e * 1.2, -e * 1.2, e * .5)).multiply(M2.makeScale(1 - e * .82, 1 - e * .4, 1 - e * .4)); if (f >= 1) { slip.fly = -1; fly.visible = false; st.pod = 0; pileK += .16; const s = snd(); if (s) { const t = s.c.currentTime; s.hiss(t, .32, .09, 420, 'bandpass', 1.2, .03, 1500); s.tone(110, t, .1, .09, 'sine', s.master, .005, .08); } } }
    if (!slip.want || pen.job?.slip || pen.jobs.some(j => j.slip) || slip.fly >= 0 || st.lookT >= 0 && st.lookT < 2.5) return;
    const ripe = slip.state === 'blank' || slip.t > (w.pri > 7 ? .35 : slip.hold); if (!ripe) return; const text = w.d.text || pickLine(w.key, w.d); slip.want = null; if (!text) return; if (slip.state !== 'blank') send(); slip.key = w.key; slip.hold = clamp(1.4 + text.length * .045, 1.6, 3); jot(text, { fast: w.pri > 7, done: w.d.done });
  }

  // ---- what they're up to. Everything he writes comes from here, and it's all true
  const ob = { x: 0, y: 0, vx: 0, vy: 0, q: 0, sp: 0, first: true, s: null, rx: [], ry: [], dx: 0, dy: 0, ex: 0, ey: 0, sx: 0, sy: 0, gx: 0, gy: 0, turn: 0, ang: null, rounds: 0, fast: 0, slow: 0, len: 0, idle: 0, clicks: [], held: 0, was: null, seen: new Map(), corners: new Set(), last: '', dirs: { left: 0, right: 0 }, guess: null, fill: 6, act: 0, kx: 0, ky: 0, ax: 0, ay: 0, moves: 0, mashed: 0 };
  const keys = new Set(), here = () => C.cur() === R && !C.busy?.(), out_ = { t: 0, k: '' };
  const L_ = [[window, 'keydown', e => { if (!here() || e.target.closest?.('dialog,button,a')) return; if (/^Arrow/.test(e.code)) { keys.add(e.code); note('keys', 5); } else if (e.repeat) return; else if (e.code === 'Space') { note('space', 6); wake(); } else if (e.code === 'Escape') note('escape', 6); else if (/^Key[A-Z]$/.test(e.code) && !e.ctrlKey && !e.metaKey && !e.altKey && e.code !== 'KeyM') { note('key', 5, { k: e.code[3] }); wake(); } }], [window, 'keyup', e => keys.delete(e.code)], [window, 'blur', () => keys.clear()],
    [window, 'wheel', () => { if (here()) { note('wheel', 6); wake(); } }], [window, 'contextmenu', () => { if (here()) note('menu', 6); }], [document.documentElement, 'pointerleave', e => { if (here() && e.pointerType === 'mouse') { out_.t = Date.now(); out_.k = 'gone'; note('gone', 6); } }], [document.documentElement, 'pointerenter', e => { if (here() && out_.k === 'gone') { const n = round((Date.now() - out_.t) / 1000); out_.k = ''; if (n > 2) { if (!used.get('back')) used.set('back', 0); note('back', 7, { n }); } } }],
    [document, 'visibilitychange', () => { if (!here()) return; if (document.hidden) { out_.v = Date.now(); } else if (out_.v) { const n = round((Date.now() - out_.v) / 1000); out_.v = 0; if (n > 1) soon(.4, () => note('tab', 9, { n })); } }], [window, 'resize', () => { if (!here()) return; const a = innerWidth * innerHeight; if (ob.area && abs(a / ob.area - 1) > .08) { note(a < ob.area ? 'smaller' : 'bigger', 7); fresh(); pen.q.length = 0; pen.last = null; } ob.area = a; plant(); }],
    [document, 'click', e => { if (C.cur() !== R) return; const b = e.target.closest?.('button'); if (!b) return; if (b.id === 'info') soon(.6, () => note('what', 8)); else if (b.id === 'worlds') soon(.6, () => note('worlds', 8)); else if (b.id === 'hush' || b.id === 'sound' || b.id === 'mute') soon(.1, () => note(C.sound.on ? 'unhush' : 'hush', 8)); }], [window, 'pointerdown', e => { if (!here()) return; if (e.pointerType === 'touch') { ob.touches = (ob.touches || 0) + 1; ob.finger = true; if (ob.touches > 1) note('fingers', 7); } }], [window, 'pointerup', () => { ob.touches = 0; }]];
  for (const [o, k, f] of L_) o.addEventListener(k, f, { passive: true }); R.bin.push({ dispose() { for (const [o, k, f] of L_) o.removeEventListener(k, f); } });
  const wake = () => { ob.q = 0; ob.idle = 0; };

  // things that answer. k: what he calls it
  const things = [
    { k: 'me', p: () => A.setFromMatrixPosition(bones[2]).clone().add(B.set(0, .45, 0)), r: .75, quiet: 1, f: () => { if (st.home >= 0) return; st.clerkN++; click('me'); if (st.clerkN % 2 === 0) { me.wantLook = 1; soon(1.5, () => { me.wantLook = 0; }); } } },
    { k: 'lamp', p: V(AT.lamp.x, YT + 1.1, AT.lamp.z), r: .85, f: () => { if (st.home >= 0) return; st.lampOn = !st.lampOn; const s = C.sound; st.lampOn ? s.strike() : s.snuff(); click(st.lampOn ? 'lampon' : 'lampoff', 'lamp'); } },
    { k: 'ink', p: V(AT.ink.x, YT + .4, AT.ink.z), r: .55, f: () => { click('ink'); if (st.ink >= 0 && st.inkT >= 0 && st.inkT < 7) return; st.inkT = 0; const s = snd(); if (s) { const t = s.c.currentTime; s.tone(900, t, .06, .08, 'triangle', s.master, .002, .05); s.tone(620, t + .12, .08, .07, 'triangle', s.master, .002, .06); s.hiss(t + .7, 5.5, .05, 1500, 'lowpass', .6, 1.2, 900); s.hiss(t + 1.1, .5, .05, 500, 'bandpass', 1, .05, 1400); } } },
    { k: 'bell', p: V(AT.bell.x, YT + .35, AT.bell.z), r: .6, f: () => { click('bell'); st.bell = 0; const s = snd(); if (s) { const t = s.c.currentTime; for (const [f, v, l] of [[2093, .10, 1.6], [4310, .04, .9], [5870, .02, .5]]) s.tone(f * .75, t, l, v, 'sine', s.band, .002, l * .95); s.hiss(t + .28, .5, .07, 260, 'lowpass', .8, .1, 420); s.hiss(t + 1.9, .5, .08, 300, 'lowpass', .8, .1, 160); } } },
    { k: 'stamp', p: V(AT.stamp.x, YT + .45, AT.stamp.z), r: .6, f: () => { click('stamp'); if (st.stamp < 0) st.stamp = 0; } },
    { k: 'stack', p: () => A.set(CAB.x, (CAB.h + topY) / 2, CAB.z).clone(), r: () => max(.7, (topY - CAB.h) * .6), f: () => { if (pile < 3) return click('file'); click('stack'); avalanche(); } },
    { k: 'hat', p: () => A.set(CAB.x, topY + .3 + st.hatY, CAB.z).clone(), r: .6, f: () => { if (st.home >= 0) return; click('hat'); st.hatV = 7; C.sound.whoosh(.7); } },
    { k: 'tube', p: V(TUBE.x, 7.4, TUBE.z), r: .7, f: () => { click('tube'); st.pod = 0; const s = snd(); if (s) { const t = s.c.currentTime; s.hiss(t, .5, .12, 300, 'bandpass', 1.2, .05, 1700); for (let i = 0; i < 5; i++) s.tone(300 + i * 40, t + i * .06, .04, .04, 'triangle', s.master, .002, .03); } } },
    { k: 'portrait', p: V(0, 36, FAR), r: 23, f: () => { click('portrait'); st.press = 1; } }, { k: 'door', p: V(0, 3.4, FAR), r: 7, f: () => { if (st.home >= 0) return; click('door'); st.rattle = 1; const s = snd(); if (s) for (let i = 0; i < 4; i++) s.drum(s.c.currentTime + i * .13, .10, 120); } },
    ...Array.from({ length: 6 }, (_, i) => { const c = i % 2, r = floor(i / 2), w2 = CAB.w / 2 - .10; return { k: 'file', p: V(CAB.x - CAB.w / 2 + .10 + (c + .5) * w2, CAB.h - .26 - r * 1.68 - .8, CAB.z + CAB.d / 2), r: .66, f: () => { st.drawer[i] = 0; const d = drawers[i], s = snd(); if (s) { s.hiss(s.c.currentTime, .3, .08, 500, 'bandpass', 1, .1, 900); s.drum(s.c.currentTime + .26, .12, 120); } if (d) { click('file', 'file', { text: d.t }); } else click('file'); } }; }),
  ];
  const drawers = []; for (const o of things) if (o.k !== 'portrait' && o.k !== 'door') o.quiet = 1;
  // a press on something. The first one of all gets everybody's attention
  function click(key, k = key, d = {}) { press(); if (st.home >= 0) return tip_(); if (!st.looked) return stare(); if (ob.mashed > 0 && ob.clicks.length > 4) return; const back = ob.lastK === k && !d.text && key !== 'nothing'; ob.lastK = k; if (!note(key, 9, d) && !back) note('nothing', 8); }
  function press() { const t = st.t, c = ob.clicks; c.push(t); while (c.length && t - c[0] > 2.6) c.shift(); st.act = 1; wake(); if (ob.guess?.k === 'click') { ob.guess = null; soon(.05, () => note('told', 10)); } if (c.length >= 5 && st.looked && t - ob.mashed > 9) { ob.mashed = t; soon(.05, () => note('mash', 10, { n: c.length })); }
    // a cross on the drawing, and one more on the tally
    if (st.home < 0) { const X = box.x + (ob.x * .5 + .5) * box.w, Y = box.y + (.5 - ob.y * .5) * box.h, r = 15; job(big, [[[X - r, Y - r], [X + r, Y + r]], [[X + r, Y - r], [X - r, Y + r]]], { col: RED, k: .8, v: 900 }); if (tally < 60) { const n = tally++, room = max(1, floor((box.end - box.tx) / 104)), g = floor(n / 5), i = n % 5, x = box.tx + (g % room) * 104, y = box.y + 14 + floor(g / room) * 92; job(big, [i < 4 ? [[x + i * 18 + 6, y], [x + i * 18, y + 62]] : [[x - 12, y + 48], [x + 76, y + 12]]], { k: .85, v: 1100 }); } } st.press = 1; }
  function stare() { st.looked = 1; st.lookT = 0; me.wantLook = 0; slip.want = null; }
  function tip_() { st.hats = 1; if (!st.seen) { st.seen = true; C.say("I didn't see that."); } }
  function avalanche() { let y = CAB.h; reams.forEach((r, i) => { if (i >= pile) return; r.p.set(CAB.x + r.x + .12 * sin(i * .35), y, CAB.z + r.z); y += r.h * 1.6; r.q.setFromAxisAngle(UP, r.a); const e = i / pile; r.v.set(5 + 7 * e + rng() * 3, 1 + 2.5 * e, -3 - 3 * rng()); r.w.set(rng() - .5, rng() - .5, -1 - rng()).multiplyScalar(2.5); r.out = .001 + (1 - e) * .28; }); st.hatV = 3; pile = 0; pileK = 0; topY = CAB.h; const s = snd(); if (s) { const t = s.c.currentTime; s.hiss(t, 1.1, .14, 900, 'bandpass', .7, .15, 420); s.hiss(t + .3, 1.4, .08, 2200, 'bandpass', .8, .4, 700); }
    soon(4.6, () => { const s = snd(); if (s) { const t = s.c.currentTime; s.tone(48, t, .9, .4, 'sine', s.master, .008, .8); s.hiss(t, .9, .14, 170, 'lowpass', .8, .01, 60); } eye.kick = 1; }); soon(6.6, () => note('thud', 8)); }

  // the clerk nearest to where they pressed, however far off
  function poke(h) { if (st.home >= 0) { press(); tip_(); return true; }
    const l = A.copy(h.p).applyMatrix4(HU.uPg.value); if (h.z && h.z < 14 && abs(l.x) < SW / 2 && l.z < 0 && l.z > -SH && abs(l.y) < .5) { click('nothing'); return true; }
    let b = -1, bs = 1; if (h.z > 20) seats.forEach((s, i) => { A.copy(s).setY(s.y + 4.4).sub(h.o); const d = A.dot(h.d); if (d < 10) return; const e = A.addScaledVector(h.d, -d).length() / (2.6 + d * .022); if (e < bs && d < h.z + 12) { bs = e; b = i; } });
    if (b >= 0) { const s = seats[b], o = uOut.value; let i = o.findIndex(q => q.w > 0 && hypot(q.x - s.x, q.y - s.y, q.z - s.z) < 1.5); if (i >= 0) { o[i].w = 0; C.sound.strike(); } else { i = st.outN = ((st.outN ?? -1) + 1) % 8; o[i].set(s.x, s.y, s.z, 1); C.sound.snuff(); } click('folk'); C.touch.ring(A.copy(s).setY(s.y + 5), 7); return true; }
    click('nothing'); C.touch.ring(h.p, max(3, h.p.distanceTo(h.o) * .16), 0, h.sky); return true; }

  const S2 = V(); function over() { let best = null, bs = 1; for (const o of things) { A.copy(typeof o.p === 'function' ? o.p() : o.p); const d = A.distanceTo(C.cam.position), r = (typeof o.r === 'function' ? o.r() : o.r); S2.copy(A).project(C.cam); if (S2.z > 1) continue; const f = 1 / Math.tan(C.cam.fov * PI / 360), e = hypot((S2.x - ob.px) * C.cam.aspect, S2.y - ob.py) / max(.05, r / d * f); if (e < bs) { bs = e; best = o.k; } } if (!best) { const v = A.set(ob.px, ob.py, .5).unproject(C.cam).sub(C.cam.position), o = B.copy(C.cam.position).applyMatrix4(HU.uPg.value); v.transformDirection(HU.uPg.value); const k = -o.y / v.y, x = o.x + v.x * k, z = o.z + v.z * k; if (k > 0 && abs(x) < SW / 2 && z < -SH * .55 && z > -SH) best = 'read'; } return best; }

  function watch(dt, s) {
    const asp = innerWidth / innerHeight, kx = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0), ky = (keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0); if (ob.px !== undefined && (abs(s.px - ob.rx0) > .002 || abs(s.py - ob.ry0) > .002)) { ob.kx = ob.ky = 0; } ob.rx0 = s.px; ob.ry0 = s.py; ob.kx += kx * dt * .9; ob.ky += ky * dt * .9;
    const x = clamp(s.px + ob.kx, -1, 1), y = clamp(s.py + ob.ky, -1, 1); ob.px = x; ob.py = y; const X = x * asp, Y = y; if (ob.first) { ob.first = false; ob.x = x; ob.y = y; ob.ax = X; ob.ay = Y; ob.lx = X; ob.ly = Y; }
    let dx = X - ob.lx, dy = Y - ob.ly, d = hypot(dx, dy); const moved = hypot(X - ob.ax, Y - ob.ay) > .035; ob.lx = X; ob.ly = Y; ob.x = x; ob.y = y; if (st.t < 1) return;
    ob.sp += (d / dt - ob.sp) * (1 - exp(-dt * 12)); if (d > 0) { const q = [box.x + (x * .5 + .5) * box.w, box.y + (.5 - y * .5) * box.h]; if (st.home < 0) pen.q.push(q); if (pen.q.length > 900) pen.q.splice(0, 300); }
    if (moved) { ob.ax = X; ob.ay = Y; }
    if (st.home >= 0) { if (moved && st.home > 2 && !st.seen) { st.seen = true; C.say("I didn't see that."); } return; }
    if (moved || s.held) { const q = ob.q; ob.q = 0; ob.idle = 0; st.act = min(1, st.act + dt * 3); if (ob.moves++ === 0 && moved) note('first', 6); else if (q > 15.5 || st.crew < .45) { const n = note('moved', 10); if (n) back(); } } else { ob.q += dt; st.act = max(0, st.act - dt * .5); }
    // held down
    if (s.held) { ob.held += dt; if (!ob.hx) ob.hx = [X, Y]; if (ob.held > 1.3 && !ob.heldN) { ob.heldN = 1; note(hypot(X - ob.hx[0], Y - ob.hx[1]) > .25 ? 'drag' : 'hold', 7); } } else { ob.held = 0; ob.hx = null; ob.heldN = 0; }
    // one movement, from setting off to stopping
    if (d > .0004) { ob.gap = 0; if (!ob.s) ob.s = { x: X, y: Y, t: st.t, len: 0, turn: 0, a: null, lx: X, ly: Y }; const o = ob.s; o.len += d; ob.len += d; ob.total = (ob.total || 0) + d;
      const ex = X - o.lx, ey = Y - o.ly, l = hypot(ex, ey); if (l > .035) { const a = atan2(ey, ex); if (o.a !== null) { let k = a - o.a; k = atan2(sin(k), cos(k)); if (abs(k) < 2.2) { o.turn += k; ob.turn += k; } else ob.turn *= .3; } o.a = a; o.lx = X; o.ly = Y; }
      for (const [c, v, L] of [['x', X, ob.rx], ['y', Y, ob.ry]]) { const e = ob['e' + c] ?? v, g = ob['g' + c] || 0; if (g >= 0 && v > e || g <= 0 && v < e) { ob['e' + c] = v; if (abs(v - (ob['f' + c] ?? v)) > .12) ob['g' + c] = v > (ob['f' + c] ?? v) ? 1 : -1; if (ob['f' + c] === undefined) ob['f' + c] = v; } else if (abs(v - e) > .12) { L.push(st.t); ob['f' + c] = e; ob['e' + c] = v; ob['g' + c] = v > e ? 1 : -1; } }
      ob.turn *= exp(-dt * .22); for (const L of [ob.rx, ob.ry]) while (L.length && st.t - L[0] > 2.4) L.shift();
      ob.fast = ob.sp > 4.2 ? ob.fast + dt : max(0, ob.fast - dt); ob.slow = ob.sp < .42 && ob.sp > .02 ? ob.slow + dt : 0;
      if (ob.rx.length >= 5 && ob.ry.length < 4) { note('wave', 6); ob.rx.length = 0; ob.fast = 0; } else if (ob.ry.length >= 5 && ob.rx.length < 4) { note('nod', 6); ob.ry.length = 0; ob.fast = 0; } else if (ob.rx.length >= 4 && ob.ry.length >= 4) { note('scribble', 5); ob.rx.length = ob.ry.length = 0; }
      if (abs(ob.turn) > TAU * 1.08) { ob.rounds++; ob.turn = 0; ob.rx.length = ob.ry.length = 0; note(ob.rounds > 3 && ob.rounds % 2 === 0 ? 'circles' : 'circle', 6.5); ob.fast = 0; }
      if (ob.fast > .8) { ob.fast = -3; note('fast', 5); } if (ob.slow > 2.2) { ob.slow = -6; note('slow', 5); }
    } else if (ob.s) { ob.gap += dt; if (ob.gap > .34) ended(X, Y, asp); }
    if (!ob.s) ob.idle += dt;
    // the ones he guesses
    const g = ob.guess; if (g) { g.t += dt; if (g.k === 'click' && g.t > 7) { ob.guess = null; note('unclick', 8); } else if (g.t > 14) ob.guess = null; }
    // he fills in with facts if it's been quiet
    ob.fill -= dt; if (ob.fill < 0 && slip.state === 'read' && slip.t > 3.2 && ob.q < 3.2 && !ob.guess && st.looked + st.t > 12) { ob.fill = 5.5; fact(); }
  }
  const FACTS = ['willleft', 'metres', 'scribble', 'hint', 'willclick', 'clicks', 'minutes', 'been', 'metres', 'willright', 'hint', 'sheets', 'clicks', 'hint', 'metres']; let factI = 0;
  function fact() { const T = C.tally || { from: Date.now(), presses: 0, path: 0, been: [] }; for (let n = 0; n < FACTS.length; n++) { const k = FACTS[factI++ % FACTS.length], m = round(T.path / 96 * .0254), min_ = floor((Date.now() - T.from) / 60000), w = new Set(T.been.map(b => b[0])).size; const d = k === 'metres' ? m >= 2 && { m } : k === 'clicks' ? T.presses >= 3 && { n: T.presses } : k === 'minutes' ? min_ >= 2 && { n: min_ } : k === 'been' ? w >= 3 && { n: w } : k === 'sheets' ? st.n >= 9 && { n: st.n } : k === 'hint' ? st.t > 40 && {} : k === 'scribble' ? inkUsed > 5200 && {} : {}; if (!d) continue;
      if (/^will/.test(k)) { const g = k.slice(4); if (note(k, 3, { ...d, done: () => { ob.guess = { k: g, t: 0 }; } })) return; } else if (note(k, 3, d)) return; } }
  // they've stopped. What was all that about?
  function ended(X, Y, asp) {
    const s = ob.s; ob.s = null; const nx = X - s.x, ny = Y - s.y, net = hypot(nx, ny), T_ = st.t - s.t; if (s.len < .05) return; const dir = abs(nx) > abs(ny) * .9 ? nx < 0 ? 'left' : 'right' : ny > 0 ? 'up' : 'down';
    if (s.len > .4 && box.stops !== undefined && rng() < .5) { /* he puts the time next to where you stopped */ const d = new Date(), p = n => String(n).padStart(2, '0'), x = clamp(box.x + (ob.x * .5 + .5) * box.w, box.x + 10, box.x + box.w - 190), y = clamp(box.y + (.5 - ob.y * .5) * box.h - 14, box.y + 40, box.y + box.h - 10); job(big, write(`${d.getHours()}.${p(d.getMinutes())}.${p(d.getSeconds())}`).s.map(s => s.map(([a, b]) => [x + 12 + a * .42, y - b * .42])), { k: .46, secs: .35 }); }
    if (ob.guess && net > .25) { const g = ob.guess; if (g.k === 'left' || g.k === 'right') { if (dir === g.k) { ob.guess = null; return note('told', 9); } if (dir === (g.k === 'left' ? 'right' : 'left')) { ob.guess = null; return note('spite', 9); } } }
    const k = over(); if (k === 'read') return note('read', 4); if (k && net > .12) { const n = ob.seen.get(k) || 0; ob.seen.set(k, n + 1); if (note(n ? 'back_' + k : 'near_' + k, 4.5)) return; }
    if (abs(ob.x) > .86 && abs(ob.y) > .80) { ob.corners.add((ob.x > 0 ? 1 : 0) + (ob.y > 0 ? 2 : 0)); if (ob.corners.size === 4 && !used.get('corners')) return note('corners', 6); if (note('corner', 4.5)) return; }
    if (net > 1.1 && net / s.len > .992 && T_ > .25 && note('line', 4.6)) return; if (net > .45 && net / s.len > .75) { ob.dirs[dir]++; if (note(dir, 3.5)) return; } if (net > .2) note('stop', 2.5);
  }
  // somebody moved. Everybody back to their desks, and every lamp on again
  function back() { st.rush = 1; st.moved_ = 1; st.yawn = -1; if (st.doodle > 0) st.bird = 1; const s = snd(); if (s) { const t = s.c.currentTime; for (let i = 0; i < 9; i++) s.hiss(t + i * .07, .05, .06 * (1 - i / 12), 700 - i * 40, 'bandpass', 2, .004); } if (st.birdDone) soon(1.2, () => note('bird', 9)); }

  // ---- nothing's happening. This is the way out
  const HUSH = [[5, 0], [9.4, 1], [14, 2], [18.6, 3], [23.4, 4]];
  function still(dt) {
    const q = ob.q; for (const [at, i] of HUSH) if (q >= at && q - dt < at) { const L = LINES.still[i], n = st.hush[i]++ + (visit > 1 ? 1 : 0); if (L[n]) note('still', 8, { text: L[n] }); }
    if (q > 16.6 && q - dt <= 16.6) { st.yawn = 0; const s = snd(); if (s) { const t = s.c.currentTime + .3, o = s.tone(210, t, 1.7, .05, 'triangle', s.lp || s.band, .5, .8); o.frequency.linearRampToValueAtTime(300, t + .6); o.frequency.exponentialRampToValueAtTime(120, t + 1.7); s.hiss(t, 1.7, .03, 700, 'bandpass', 1.2, .6, 400); } }
    if (q > 27 && q - dt <= 27) doodle(); if (q > 31.5 && q - dt <= 31.5) note(st.moved_ ? 'home2' : 'home', 10, { text: LINES[st.moved_ ? 'home2' : 'home'][0], done: () => { if (ob.q > 20) goHome(); } }); if (q > 38 && st.home < 0) goHome();
    // lamps go off as it gets later
    const w = q > 13 ? mix(1, 1 - (q - 14) / 20, ss(14, 16, q)) : 1, want = min(w, .82 + .18 * st.act + (st.t > 30 ? .1 : 0)); if (want < st.crew) { const b = st.crew; st.crew += clamp(want - st.crew, -dt * .12, 0); st.clunk = (st.clunk || 0) + (b - st.crew) * 60; if (st.clunk > 1 && q > 12) { st.clunk = 0; const s = snd(); if (s) { const t = s.c.currentTime; s.hiss(t, .04, .022 + .02 * rng(), 500 + rng() * 500, 'bandpass', 3, .003); } } } else st.crew += clamp(want - st.crew, 0, dt * (st.rush ? 1.1 : .25)); if (st.rush && st.crew > .95) st.rush = 0;
  }
  function doodle() { if (st.doodle) return; st.doodle = 1; const x0 = box.tx + 10, k = min(2.5, (box.end + 10 - x0) / 104), y0 = box.y + box.h * .80; st.birdAt = [x0 + 50 * k, y0 - 45 * k, k]; job(big, birdlines().map(s => s.map(([x, y]) => [x0 + x * k, y0 - y * k])), { k: .8, secs: 3.4, done: () => { st.birdDone = 1; } }); }
  const PACK = 7.6; // how long he takes to pack up
  function goHome() { if (st.home >= 0) return; st.home = 0; me.left = null; if (!st.lampOn) { st.lampOn = true; C.sound.strike(); } slip.want = null; if (!st.doodle) doodle(); }
  const fin = new Set(), once_ = (k, f) => { if (!fin.has(k)) { fin.add(k); f(); } };
  function home(dt) {
    const h = st.home += dt; st.crew = max(0, st.crew - dt * .16); st.act = 0;
    me.pack = ss(.1, 1.0, h); me.up = ss(.75, 1.6, h);
    if (h > .75) once_('hop', () => { const s = snd(); if (s) { s.hiss(s.c.currentTime, .6, .06, 280, 'lowpass', .8, .1, 420); s.drum(s.c.currentTime + .75, .07, 150); } }); if (h > 5.1) once_('lamp', () => { st.lampOn = false; const s = snd(); if (s) for (let i = 0; i < 4; i++) s.tone(1500 - i * 90, s.c.currentTime + i * .14, .03, .018, 'triangle', s.master, .002, .02); }); if (h > 6.6) once_('dark', () => C.sound.snuff());
    if (h > 1.6) once_('up', () => { me.hidden = true; folk.visible = true; Object.assign(walkers[0], { on: 1, x: -2.75, y: 0, z: 1.9, v: 9.8, ry: .1, t: 0 }); });
    if (h > PACK + .1) once_('door', () => { st.opening = 1; const k = C.next?.(); if (k) Promise.resolve(C.tex(`art/glimpse/${k}.jpg`)).then(t => { if (t?.isTexture) { day.material.uniforms.uWords.value = t; st.pic = [k, t]; } }).catch(() => { }); const s = snd(); if (s) { const t = s.c.currentTime; s.hiss(t, 1.8, .05, 240, 'bandpass', 4, .5, 420); s.tone(55, t + .2, 2.4, .10, 'sine', s.master, .8, 1.2); } });
    if (h > 3.0) once_('bird', () => { bird.visible = true; st.fl = 0; C.sound.flutter(); }); if (st.opening) st.open = min(1, st.open + dt / 3.2);
    const w = walkers[0]; if (w.on && w.z < FAR + 60) once_('sing', () => { C.sound.bird(6); soon(1.6, () => C.sound.bird(4)); soon(3.4, () => C.sound.bird(5)); });
    if (w.on && w.z <= FAR + 7) { st.wait = (st.wait || 0) + dt; if (st.wait > (calm ? 3 : 4.2)) once_('out', () => { const v = A.set(0, 3.4, FAR).project(C.cam); const same = st.pic && st.pic[0] === C.next?.(); if (same) u.uGlimpse.value = st.pic[1]; C.go(null, { x: v.x * .5 + .5, y: v.y * .5 + .5, picture: !!same }); }); }
  }
  function walk(dt) {
    if (st.home < 0 && ob.q > 24) for (let i = 1; i < NW; i++) { const w = walkers[i]; if (!w.on && ob.q > 24 + i * .8) { folk.visible = true; Object.assign(w, { on: 1, t: 0, z: -40 - ((i * 47) % 150), x: w.side * 1.35, y: -6 }); } }
    if (st.home >= 0) for (let i = 1; i < NW; i++) { const w = walkers[i]; if (!w.on && st.home > 1 + i * .5) Object.assign(w, { on: 1, t: 0, z: -46 - ((i * 47) % 140), x: w.side * 1.35, y: -6 }); }
    if (!folk.visible) return; if (ob.q < 1 && st.home < 0) { for (const w of walkers) w.on = 0; folk.visible = false; return; }
    walkers.forEach((w, i) => { if (!w.on) return folk.setMatrixAt(i, M.makeScale(0, 0, 0)); w.t += dt; if (i) { w.y = min(0, w.y + dt * 5); if (w.y > -1) w.z -= w.v * dt; w.x += (w.side * .9 - w.x) * dt * .3; if (w.z < FAR + 1) w.on = 2; if (st.open < .3 && w.z < FAR + 9 + i * 2.4) { w.z = FAR + 9 + i * 2.4; } } else if (st.home < PACK) { // round the side of his desk, hat on, lamp down
        const h = st.home, a = ss(2.5, 4.0, h), b = ss(6.8, 7.6, h); w.x = mix(-2.75, -2.85, a); w.z = mix(1.9, -2.9, a) - .5 * b; w.ry = mix(mix(.1, -.95, ss(3.7, 4.3, h)), 0, b); w.t = 0; st.legs = ss(2.45, 2.8, h) * (1 - ss(3.8, 4.1, h)) + ss(7.2, 7.6, h); st.put = 1 - ss(1.9, 2.4, h); st.arm = ss(4.1, 4.6, h) * (1 - ss(6.5, 7.0, h));
      } else { const end = w.z < FAR + 7.2; if (!end) { w.z -= w.v * dt * ss(0, 1.2, w.t); w.x += ((w.z < FAR + 26 ? 3.0 : .5) - w.x) * dt * 1.5; } else { w.z = FAR + 7; w.ry += (2.72 - w.ry) * (1 - exp(-dt * 4)); st.legs = max(0, (st.legs ?? 1) - dt * 4); if (st.wait > 1.4) st.hats = max(st.hats || 0, 1.01); } }
      M.makeRotationY(w.ry).setPosition(w.x, w.y, w.z); if (w.on === 2) M.makeScale(0, 0, 0); folk.setMatrixAt(i, M); }); folk.instanceMatrix.needsUpdate = true; uStep.value.set(st.put || 0, 0, st.legs ?? 1, st.arm || 0); const hk = st.hats || 0; if (hk > 0) { st.hatsK = min(1, (st.hatsK || 0) + dt * 4); if (hk <= 1) { st.hats = hk - dt * .7; } } else st.hatsK = max(0, (st.hatsK || 0) - dt * 3); uStep.value.y = ss(0, 1, st.hatsK || 0);
  }
  const FB = [V(), V(), V(), V()]; function flit(dt) { if (!bird.visible) return; st.fl += dt; const f = st.fl, a = st.birdAt; onBig(a[0], a[1], .02, A).applyMatrix4(DM); const lift = ss(0, 1.3, f); bird.material.uniforms.uFlit.value = lift; const w = walkers[0], tx = 1.6 + 2.2 * sin(f * 1.3), ty = 8.6 + 1.5 * sin(f * 2.1), tz = min(-4 - f * 5, w.z + 9 - 5 * ss(8, 20, f)), e = ss(.4, 3.4, f); B.set(tx, ty, max(FAR - 6, st.wait > .8 ? w.z - (st.wait - .8) * 16 : tz)); if (st.wait > .8) B.y = mix(B.y, 4, ss(.8, 1.6, st.wait)), B.x *= 1 - ss(.8, 1.6, st.wait); FB[0].copy(bird.position); bird.position.copy(A).lerp(B, e); bird.position.y += sin(e * PI) * 1.5; FB[1].copy(bird.position).sub(FB[0]); const yw = lift < .3 ? 0 : atan2(-FB[1].z, FB[1].x); bird.rotation.set(-(PI / 2 - SLOPE) * (1 - lift) * 1, mix(0, abs(yw) > .01 ? yw : PI / 2, lift), .1 * lift, 'YXZ'); bird.scale.setScalar(st.birdAt[2] / 1280 * SW / .021 * mix(1, .52, e)); if (bird.position.z < FAR - 3) bird.visible = false; }

  // ---- every moment
  function step(dt, hero, t, s) {
    st.t += dt; st.ink = 0; for (let i = jobs.length - 1; i >= 0; i--) if ((jobs[i][0] -= dt) <= 0) jobs.splice(i, 1)[0][1](); eye.port = clamp((1.15 - innerWidth / innerHeight) / .45);
    const T0 = calm ? 2.2 : 4.6; watch(dt, s); if (st.t < T0 + 1.2) ob.q = 0;
    if (st.t > T0 - .6) once_('arrive', () => { const from = C.tally?.been?.at(-2)?.[0]; if (visit > 1) note('again', 9); else if (ob.moves > 0 && !FROM[from] && st.n === 0) note('arrive', 9); else note('arrive', 9); }); if (st.t > T0 + 3.6) once_('from', () => { const from = C.tally?.been?.at(-2)?.[0], n = new Set((C.tally?.been || []).map(b => b[0])).size; const B_ = C.tally?.been || [], j = B_.findLastIndex((b, i) => b[0] === 'clerks' && i < B_.length - 1), away = j >= 0 ? round((B_.at(-1)[1] - B_[j + 1][1]) / 60) : 0; if (FROM[from]) note('from', 9, { text: FROM[from] }); else if (visit > 1 && away >= 2) note('away', 9, { n: away }); else if (n <= 1) note('straight', 7); if (ob.finger) soon(4, () => note('finger', 5)); });
    if (st.home < 0) { still(dt); if (st.act > .1) st.busyT = (st.busyT || 0) + dt; if (st.busyT > 130 && !st.tea) { st.tea = true; note('tea', 11, { done: () => soon(1.6, goHome) }); } } else home(dt);
    // everybody looks round
    if (st.lookT >= 0) { const l = st.lookT += dt; st.look = ss(.45, .95, l) * (1 - ss(2.7, 3.1, l)); me.wantLook = l > .7 && l < 2.75 ? 1 : 0; st.dim = 1 - .72 * st.look; if (l > .05) once_('hush', () => { const g = C.sound.master?.gain, c = C.sound.c; if (snd()) { g.setTargetAtTime(.05, c.currentTime, .05); g.setTargetAtTime(.8, c.currentTime + 2.7, .12); } }); if (l > 2.5) once_('look', () => note('look', 11)); if (l > 3.2) { st.lookT = -1; st.look = 0; st.frenzy = 1; } } else st.dim = 1;
    const hushed = st.lookT >= 0; if (!hushed) scratch(dt); slips_(dt); st.frenzy = max(0, (st.frenzy || 0) - dt * .3);
    const mv = min(1, ob.sp / 2.2), bw = st.home >= 0 || hushed ? 0 : clamp(max(mv, st.ink * .35, st.frenzy) * (ob.q > 12 ? .2 : 1)); st.busy += (bw - st.busy) * (1 - exp(-dt * 6)); SHOP.work += ((st.home >= 0 ? 0 : hushed ? 0 : 1 - ss(6, 20, ob.q)) - SHOP.work) * (1 - exp(-dt * 1.5));
    // hundreds of pens. More when you're quick
    st.pens = (st.pens || 0) - dt; if (st.pens <= 0 && st.busy > .03) { st.pens = .045 + .05 * rng(); const S = snd(); if (S) { const c = S.c.currentTime; S.hiss(c, .05 + .07 * rng(), .010 + .034 * st.busy, 2300 + 2400 * rng(), 'bandpass', 1.6, .012, 1800 + 3000 * rng()); } }

    // ---- put everything where it goes
    me.stretch = st.yawn >= 0 ? ss(0, .7, st.yawn) * (1 - ss(1.8, 2.6, st.yawn)) : 0; if (st.yawn >= 0 && (st.yawn += dt) > 2.8) st.yawn = -1; me.yaw += (((ob.q > 20 && ob.q < 26 || ob.q > 30.5) && st.home < 0 ? .9 * sin(st.t * .9) : 0) - me.yaw) * (1 - exp(-dt * 3)); me.nod = .03 * sin(st.t * 3.1) * st.ink; dry(dt);
    // a look at you when he's put something down, and longer ones when there's nothing to put
    const rd = slip.state === 'read' && !pen.job && !pen.jobs.length && !pen.q.length, Q_ = ob.q; me.wantGl = st.home >= 0 || hushed ? 0 : rd && slip.t > .12 && slip.t < 1.25 ? 1 : Q_ > 6.2 && Q_ < 7.5 || Q_ > 11 && Q_ < 13 ? 1 : 0; me.tired += (ss(12, 26, Q_) - me.tired) * (1 - exp(-dt * 2));
    if (Q_ > 7.6 && Q_ - dt <= 7.6 || Q_ > 20.6 && Q_ - dt <= 20.6) reach('head'); if (!me.hidden) sit(dt, t); else for (let i = 0; i < BN; i++) if (i !== 9 && i !== 11) bones[i].makeScale(0, 0, 0);
    if (st.home >= 0 && !st.lampOn) st.lamp = max(0, st.lamp - dt * .62); else st.lamp += ((st.lampOn ? 1 : 0) - st.lamp) * (1 - exp(-dt * (st.lampOn ? 7 : 18))); const fk = 1 + .05 * sin(t * 13) * sin(t * 7.3);
    let b = 0; if (st.bell >= 0) { st.bell += dt; b = st.bell; st.stand = ss(.25, .7, b) * (1 - ss(1.9, 2.6, b)); if (b > 3.2) { st.bell = -1; st.stand = 0; } } const pl = st.bell >= 0 && b < .16 ? .06 : 0, jig = st.bell >= 0 ? sin(b * 60) * .03 * exp(-b * 4) : 0; pb[BO.bell].makeRotationZ(jig).setPosition(AT.bell); pb[BO.plunger].makeTranslation(AT.bell.x, AT.bell.y - pl, AT.bell.z);
    // the stamp gets up, comes down hard, and goes back
    const sp = st.stamp; if (sp >= 0) { st.stamp += dt; const s1 = st.stamp; onBig(box.tx + 170, box.y + box.h * .30, 0, B).applyMatrix4(DM); const up = ss(0, .32, s1), dn = ss(.34, .44, s1), bk = ss(.75, 1.2, s1); A.copy(AT.stamp).lerp(B, up * (1 - bk)); A.y += (sin(up * PI) * .7 + up * 1.5 * (1 - dn)) * (1 - bk) + sin(bk * PI) * 1.0; M1.makeRotationX(SLOPE * up * (1 - bk)); pb[BO.stamp].makeRotationY(.2 * (1 - up + bk)).premultiply(M1).setPosition(A); if (sp < .44 && s1 >= .44) { stampIt(); eye.kick = .6; const S = snd(); if (S) { const c = S.c.currentTime; S.drum(c, .5, 62); S.hiss(c, .09, .14, 900, 'lowpass', .8, .003); } } if (s1 > 1.25) st.stamp = -1; } else pb[BO.stamp].makeRotationY(.2).setPosition(AT.stamp);
    // the ink goes over, and it rains violet all the way down
    if (st.inkT >= 0) { const i = st.inkT += dt, tip = ss(0, .22, i) * (1 - ss(5.6, 6.2, i)); pb[BO.ink].makeRotationZ(1.5 * tip + .12 * sin(i * 20) * exp(-i * 5)).setPosition(AT.ink.x - .3 * tip, AT.ink.y + .36 * tip, AT.ink.z); uRain.value = ss(.7, 1.5, i) * (1 - ss(4.6, 5.8, i)); st.umb = ss(1.0, 2.2, i) * (1 - ss(5.6, 6.8, i)); if (i > 7) { st.inkT = -1; uRain.value = 0; st.umb = 0; } } else pb[BO.ink].makeTranslation(AT.ink.x, AT.ink.y, AT.ink.z); rain.visible = uRain.value > .001;
    if (st.pod >= 0) { st.pod += dt; pb[BO.pod].makeTranslation(TUBE.x, 5.4 + 46 * st.pod * st.pod * 2.2, TUBE.z); if (st.pod > 1.2) st.pod = -1; } else pb[BO.pod].makeTranslation(TUBE.x, 5.2, TUBE.z);
    st.drawer.forEach((d, i) => { let k = 0; if (d >= 0) { st.drawer[i] += dt; k = ss(0, .3, d) * (1 - ss(2.2, 2.7, d)); if (d > 2.8) st.drawer[i] = -1; } pb[BO.drawer + i].makeTranslation(0, 0, 1.05 * k); });
    pb[BO.flame].makeScale(1, max(.001, st.lamp) * fk, 1).setPosition(0, (YT + 1.14) * (1 - max(.001, st.lamp) * fk), 0); st.rattle = max(0, (st.rattle || 0) - dt * 1.6); pb[BO.door].makeRotationY(-1.95 * ss(0, 1, st.open) - .10 * st.rattle * abs(sin(st.t * 26))).setPosition(-2.1, 0, FAR + .3); pb[15].makeTranslation(-.42, visit > 1 ? YT : -90, -2.95);
    // the pile
    if (pileK > pile + 1 && pile < NR) { pile++; } let y = CAB.h, mv_ = false; reams.forEach((r, i) => { if (r.out > 0) { r.out += dt; if (r.out > .3) { r.v.y -= 26 * dt; r.p.addScaledVector(r.v, dt); QU.setFromAxisAngle(B.copy(r.w).normalize(), r.w.length() * dt); r.q.premultiply(QU); } if (r.p.y < -150) r.out = 0; stack.setMatrixAt(i, M.compose(r.p, r.q, SC.set(1, r.h * 1.6, 1))); return; } if (i >= pile) return stack.setMatrixAt(i, M.makeScale(0, 0, 0)); M.compose(A.set(CAB.x + r.x + .10 * sin(i * .35), y, CAB.z + r.z), QU.setFromAxisAngle(UP, r.a), SC.set(1, r.h * 1.6, 1)); stack.setMatrixAt(i, M); y += r.h * 1.6; }); topY += (y - topY) * (1 - exp(-dt * 8)); stack.instanceMatrix.needsUpdate = true;
    if (st.hatV || st.hatY > 0) { st.hatV -= 22 * dt; st.hatY += st.hatV * dt; if (st.hatY <= 0) { st.hatY = 0; st.hatV = st.hatV < -3 ? -st.hatV * .3 : 0; } } pb[BO.hat].makeRotationFromEuler(E.set(.25 * sin(st.hatY * 2), .4 + st.hatY * 2, .2 * sin(st.hatY * 3))).setPosition(CAB.x, me.hidden ? -90 : topY + st.hatY, CAB.z);
    st.press = max(0, st.press - dt * 3); port.position.set(ob.x * 1.6, 36 + ob.y * 1.4 - 3 * ss(0, 1, st.press), FAR + .3 + .8 * 0);
    walk(dt); flit(dt); for (const p of [big, ...slips, labels, face]) if (p.dirty) { p.t.needsUpdate = true; p.dirty = false; } sheetAge += dt; if ((inkUsed > 15000 || sheetAge > 55 && inkUsed > 3000) && ob.q > .5 && ob.q < 4 && !pen.job && !pen.jobs.length && st.home < 0 && !st.doodle) { st.turn = 0; me.left = null; reach('sheet'); } if (st.turn >= 0) { st.turn += dt / .7; HU.uPull.value = ss(0, 1, st.turn); wets.length = 0; if (st.turn >= 1) { st.turn = -1; HU.uPull.value = 0; fresh(); pen.last = null; } }

    // ---- light
    uFall.value += ((.14 + .5 * (st.home >= 0 ? .1 : min(1, st.t / 60)) + .3 * st.busy) - uFall.value) * dt * .2; const end = st.open, dark = st.home >= 0 ? 1 - ss(PACK - 1.6, PACK, st.home) : 1, eve = st.home >= 0 ? 1 : ss(0, .5, 1 - st.crew - .19);
    HU.uEve.value.set(44 * exp(max(-.8, 1.12 * st.crew - .06) * 1.66), eve * (1 - ss(.05, .5, end)), eve * st.lamp * fk, st.arm || 0);
    U.uAmb.value = P.amb; U.uExp.value = P.exp; HU.uMist.value.x = P.mist; HU.uMist.value.y = P.haze * mix(.8, 1, max(.3, st.crew)); U.uRoomT.value.set(st.crew, st.busy, st.look, st.stand); U.uRoomU.value.set(st.lamp, end, st.dim, st.umb);
    R.light(0, A.set(150, 170, 40), [1, 1, 1], P.key * mix(.30, 1, st.crew) * (1 - .45 * st.look), 400, 0); R.light(1, A.set(AT.lamp.x, YT + 1.6, AT.lamp.z), [1, 1, 1], P.lamp * (1 + .5 * eve) * st.lamp * fk, 5 + 2 * eve, .12 * st.lamp * (1 + eve));
    if (end > 0) R.light(2, A.set(0, 5, FAR + 7), [1, 1, 1], mix(3.4, 1.15, ss(FAR + 90, FAR + 20, walkers[0].z)) * end, 30, .5 * end); else R.light(2, A.set(9, 13, 9), [1, 1, 1], P.fill * mix(.3, 1, st.lamp) * mix(.35, 1, dark) * (1 - .72 * eve), 9, 0);
    HU.uB0.value[0].set(6, 0, -120, 16); A.set(-.62, -.74, -.2).normalize(); HU.uB1.value[0].set(A.x, A.y, A.z, 20); B.set(0, 0, 1).cross(A).normalize(); HU.uB2.value[0].set(B.x, B.y, B.z, P.beam * mix(.06, 1, st.crew * st.crew) * (1 - .6 * st.look));
    HU.uB0.value[1].set(0, 2.6, FAR, 2.0); HU.uB1.value[1].set(0, 0, 1, 3.0); HU.uB2.value[1].set(1, 0, 0, .010 * end);
  }
  const QU = new THREE.Quaternion(), SC = V(1, 1, 1);
  function stampIt() { const g = big.g, x = box.tx + 170, y = box.y + box.h * .30 + stamps % 3 * 26, a = (stamps++ % 2 ? -.14 : .10); g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = g.fillStyle = RED; g.lineWidth = 8; g.strokeRect(-150, -58, 300, 116); g.lineWidth = 3; g.strokeRect(-138, -46, 276, 92); g.font = '700 78px "IM Fell English", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = '10px'; g.fillText('SEEN', 5, 6); g.globalCompositeOperation = 'lighter'; g.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { g.globalAlpha = .5 * rng(); g.beginPath(); g.arc((rng() - .5) * 310, (rng() - .5) * 124, 1 + 3 * rng(), 0, TAU); g.fill(); } g.restore(); g.strokeStyle = VIOLET; big.dirty = true; }

  function view(cam, dt, t) {
    const p = eye.port, asp = innerWidth / innerHeight, T0 = calm ? 2.2 : 4.6, still_ = st.home < 0 ? ss(10, 21, ob.q) : 1, k0 = 1 - exp(-dt * (still_ * .62 > eye.wide + .01 ? 1.5 : st.look > 0 ? 5 : st.stand > 0 ? 3.4 : 2.6)); eye.wide += (max(still_ * .62, (calm ? .5 : 1) * max(.42 * st.look, .36 * st.stand, .34 * st.umb)) - eye.wide) * k0; const w = eye.wide, sx = C.steer.px, sy = C.steer.py; eye.x += (sx - eye.x) * (1 - exp(-dt * 2.5)); eye.y += (sy - eye.y) * (1 - exp(-dt * 2.5));
    cam.near = .3; cam.far = 4000; cam.up.set(0, 1, 0); const sway = calm ? 0 : .06; A.set(mix(1.6, .75, p) + eye.x * .45 + sin(t * .23) * sway, mix(7.35, 9.6, p) + eye.y * .35 + w * 15 + sin(t * .31) * sway, mix(6.9, 9.8, p) + w * 24); let pitch = -.03 * w, shift = mix(.24, .19, p);
    // down, past everybody
    const f = clamp(st.t / T0), g = 1 - f; if (f < 1) { A.y += (calm ? 26 : 128) * Math.pow(g, 2.1); A.z += 5 * ss(0, 1, g); A.x += 2 * sin(g * 3) * g; pitch = mix(pitch, calm ? -.35 : -1.32, ss(.10, .92, g)); shift *= 1 - ss(.10, .92, g); }
    // in close, to see him turn the lamp down
    if (st.home > 0) A.lerp(B.set(mix(mix(1.6, .6, p), mix(-1.9, -1.9, p), ss(1.6, 4.3, st.home)), 8.2, mix(10.6, 13.5, p)), ss(0, 4.0, st.home)), pitch = mix(pitch, -.10, ss(0, 4.4, st.home)), shift = mix(shift, mix(.20, .16, p), ss(0, 4.4, st.home));
    // and out, along the bridge
    if (st.home > 0) { const c = walkers[0], h_ = st.home - PACK + .6, e = ss(0, 7.5, h_), z = min(-11, c.on ? c.z : -11); B.set(1.1 * (1 - ss(FAR + 60, FAR + 20, z)), mix(9.5, 5.2, ss(-60, FAR + 30, z)), max(z + mix(26, 15, ss(-40, FAR + 40, z)), FAR + 15 - 7 * ss(1.5, 4, st.wait || 0))); A.lerp(B, e); pitch = mix(pitch, -.03 * w, e); shift = mix(shift, mix(.12, .06, ss(-60, FAR + 20, z)), e); }
    eye.kick = max(0, eye.kick - dt * 3); if (!calm) A.y -= .10 * eye.kick * abs(sin(eye.kick * 16)); cam.position.copy(A); cam.fov = mix(53, 72, p); B.set(A.x, A.y + sin(pitch) * 100, A.z - cos(pitch) * 100); cam.lookAt(B); cam.setViewOffset(asp * 1000, 1000, 0, shift * 1000, asp * 1000, 1000); queueMicrotask(() => { if (cam.view) cam.view.enabled = false; }); cam.updateMatrixWorld(); HU.uEye.value.setFromMatrix4(cam.matrixWorld); uEyeAt.value.copy(cam.position);
  }
  const plant = () => { const k = eye.port = clamp((1.15 - innerWidth / innerHeight) / .45); if (garden_) { garden_.position.set(mix(-5.7, -4.0, k), 0, mix(-6.6, -8.6, k)); garden_.rotation.y = mix(-1.25, -2.35, k); } }; // on a phone he turns round so he's not off the edge
  function file() { // what's in the drawers: everywhere you've been, and how long you stopped
    wipe(labels); drawers.length = 0; const B_ = C.tally?.been || [], tot = new Map(); B_.forEach(([k, s], i) => { if (k === 'clerks') return; const e = B_[i + 1]?.[1] ?? s; tot.delete(k); tot.set(k, (tot.get(k) || 0) + e - s); }); [...tot].reverse().slice(0, 6).forEach(([k, s], i) => { const nm = (GUIDE[k]?.name || k).replace(/^The (?=.{9})/, ''), long = nm.length > 14 ? nm.split(' ').slice(-1)[0] : nm, when = s < 90 ? `${max(1, round(s))} seconds` : `${round(s / 60)} minutes`; drawers[i] = { t: `${when} in ${GUIDE[k]?.name && nm.length < 18 ? GUIDE[k].name.replace(/^The /, 'the ') : long}.` }; const { g } = labels; g.save(); g.translate(0, i * 256); g.scale(1, .82); let kk = 1.0, W = write(nm, 440 / kk, 122); while (W.n > 2 || W.w * kk > 460) { kk *= .92; W = write(nm, 440 / kk, 122); } g.strokeStyle = VIOLET; const y0 = W.n > 1 ? 120 : 190; for (const s of W.s) for (let j = 1; j < s.length; j++) nibline(g, 34 + s[j - 1][0] * kk, y0 - s[j - 1][1] * kk, 34 + s[j][0] * kk, y0 - s[j][1] * kk, kk * 1.2); g.restore(); });
    const { g } = labels; g.strokeStyle = VIOLET; for (const s of birdlines()) for (let i = 1; i < s.length; i++) nibline(g, 56 + s[i - 1][0] * 4, 1536 + 430 - s[i - 1][1] * 4, 56 + s[i][0] * 4, 1536 + 430 - s[i][1] * 4, 1.6); }

  return { own: true, show: 400, P,
    enter() {
      visit = R.visits_ || 1; st = reset(); used = new Map(); jobs = []; fin.clear(); pen.job = null; pen.jobs.length = pen.q.length = 0; pen.last = null; Object.assign(slip, { state: 'blank', t: 0, want: null, fly: -1, n: 0 }); Object.assign(ob, { first: true, s: null, q: 0, rounds: 0, fast: 0, slow: 0, turn: 0, moves: 0, corners: new Set(), seen: new Map(), guess: null, clicks: [], mashed: 0, area: innerWidth * innerHeight, fill: 6, kx: 0, ky: 0, lastK: '' }); factI = 0; me.hidden = false; me.look = me.wantLook = me.gl = me.wantGl = me.tired = me.pack = me.up = 0; me.left = null; wets.length = 0; for (const w of walkers) Object.assign(w, { on: 0, ry: 0 }); folk.visible = bird.visible = fly.visible = false; for (const o of uOut.value) o.w = 0; pileK = pile = 5 + min(10, (visit - 1) * 5); for (const r of reams) r.out = 0; stamps = 0; SHOP.work = 1; HU.uPull.value = 0; box.stops = 1;
      cur = 0; for (const s of slips) wipe(s); HU.uSlip.value = slips[0].t; HU.uBig.value = big.t; pad.material.uniforms.uWords.value = slips[0].t; fresh(); file();
      if (C.tally?.been?.at(-2)?.[0] === 'utopia' && !garden_) { garden_ = R.add(G.garden, { kinds: [322, 325, 326, 327, 328, 329, 336, 338], id: 83 }, 0);  things.push({ k: 'flower', p: () => garden_.visible ? A.set(0, 9.2, -4.3).applyMatrix4(garden_.matrixWorld).clone() : V(0, -900, 0), r: 1.6, f: () => { click('flower'); C.sound.bubble(4); } }); } if (garden_) { garden_.visible = C.tally?.been?.at(-2)?.[0] === 'utopia'; plant(); }
      U.uAmb.value = .05; U.uAmbC.value.set(1, 1, 1); u.uFog.value = 0; u.uQuiet.value = 1; u.uAge.value = .25; u.uWob.value = 2.4; u.uBold.value = 1.7; u.uSky.value.set(.0, 1, 0); u.uPig.value = 0; },
    step, view, poke, touch: () => things, shadow: () => ({ at: V(6, 0, -90), fov: 62, near: 40, far: 500 }) };
}
