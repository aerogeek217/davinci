// Small geometry kit. Everything merges into one buffer per material, and carries
// what it is made of (kind), which piece it is (part), and how much a wing panel billows.
import * as THREE from './lib/three.module.js';
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const N1 = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
export const rnd = N1;
export class Build {
  constructor() { this.p = []; this.n = []; this.t = []; this.k = []; this.i = []; this.part = 1; this.kind = 0; this.z = 0; this.w = 0; }
  get count() { return this.p.length / 3; }
  v(p, n, u, w, b = this.z) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.t.push(u, w); this.k.push(this.kind, this.part, b * 1000, this.w * 1000); return this.count - 1; }
  as(kind) { this.kind = kind; this.part++; return this; }
  // a rod, rope or limb along a path. lump makes it look whittled by hand
  tube(pts, rad, { seg = 8, lump = 0, twist = 0, cap = true, flat = 1, squash } = {}) {
    const n = pts.length, R = typeof rad === 'function' ? rad : () => rad; let len = 0; const base = this.count; const T = V(), A = V(), B = V(), q = V(), nn = V(); let prev = null;
    for (let i = 0; i < n; i++) {
      T.copy(pts[Math.min(n - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize(); if (i) len += pts[i].distanceTo(pts[i - 1]);
      if (!prev) { A.set(0, 1, 0); if (Math.abs(T.y) > .9) A.set(1, 0, 0); } else A.copy(prev); A.addScaledVector(T, -A.dot(T)).normalize(); prev = A.clone(); B.crossVectors(T, A);
      const r0 = R(i / (n - 1), i);
      for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2 + twist * len; const r = r0 * (1 + lump * (N1(i * 3.3 + (j % seg) * 7.7 + this.part) - .5)); nn.copy(A).multiplyScalar(Math.cos(a) * flat).addScaledVector(B, Math.sin(a)); q.copy(pts[i]).addScaledVector(nn, r); this.v(q, nn.clone().normalize(), len, j / seg); }
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = base + i * (seg + 1) + j, b = a + seg + 1; this.i.push(a, a + 1, b, b, a + 1, b + 1); }
    if (cap) for (const e of [0, n - 1]) { T.copy(pts[e ? n - 1 : 1]).sub(pts[e ? n - 2 : 0]).normalize().multiplyScalar(e ? 1 : -1); const c = this.v(pts[e], T, 0, 0), s = this.count; for (let j = 0; j <= seg; j++) { const o = (base + e * (seg + 1) + j) * 3; q.set(this.p[o], this.p[o + 1], this.p[o + 2]); this.v(q, T, 0, j / seg); if (j) e ? this.i.push(c, s + j - 1, s + j) : this.i.push(c, s + j, s + j - 1); } }
    return this;
  }
  rod(a, b, r, o = {}) { const n = o.n || 6, P = []; for (let i = 0; i <= n; i++) { const t = i / n, p = a.clone().lerp(b, t); if (o.bow) p.addScaledVector(o.bow, 4 * t * (1 - t)); P.push(p); } return this.tube(P, typeof r === 'number' ? (t => r * (o.taper ? 1 - o.taper * t : 1)) : r, o); }
  // rope wound round a joint
  lash(c, axis, r, turns = 5, w = .02) { const T = axis.clone().normalize(), A = V(0, 1, 0); if (Math.abs(T.y) > .9) A.set(1, 0, 0); A.addScaledVector(T, -A.dot(T)).normalize(); const B = V().crossVectors(T, A), P = [], n = turns * 10; for (let i = 0; i <= n; i++) { const a = i / 10 * Math.PI * 2; P.push(c.clone().addScaledVector(T, (i / n - .5) * turns * w * 1.9).addScaledVector(A, Math.cos(a) * r).addScaledVector(B, Math.sin(a) * r)); } const k = this.kind; this.as(3).tube(P, w, { seg: 5 }); this.kind = k; return this; }
  geo(g, m, kind = this.kind, part) { if (g.index === null) { const ix = []; for (let i = 0; i < g.attributes.position.count; i++) ix.push(i); g.setIndex(ix); } const b = this.count, P = V(), N = V(), nm = new THREE.Matrix3().getNormalMatrix(m || new THREE.Matrix4()); this.as(kind); if (part !== undefined) this.part = part; const a = g.attributes; for (let i = 0; i < a.position.count; i++) { P.fromBufferAttribute(a.position, i); N.fromBufferAttribute(a.normal, i); if (m) { P.applyMatrix4(m); N.applyMatrix3(nm).normalize(); } this.v(P, N, a.uv ? a.uv.getX(i) : 0, a.uv ? a.uv.getY(i) : 0); } for (const x of g.index.array) this.i.push(b + x); return this; }
  box(c, s, kind = this.kind, rot) { const m = new THREE.Matrix4().compose(c, new THREE.Quaternion().setFromEuler(rot || new THREE.Euler()), V(1, 1, 1)); return this.geo(new THREE.BoxGeometry(s.x, s.y, s.z), m, kind); }
  pulley(c, axis, r) { const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), axis.clone().normalize()), M = new THREE.Matrix4().compose(c, q, V(1, 1, 1)); this.geo(new THREE.TorusGeometry(r, r * .24, 6, 20), M, 1); this.geo(new THREE.CylinderGeometry(r * .92, r * .92, r * .3, 18).rotateX(Math.PI / 2), M, 1); this.geo(new THREE.CylinderGeometry(r * .2, r * .2, r * 1.5, 8).rotateX(Math.PI / 2), M, 4); for (const s of [-1, 1]) this.geo(new THREE.BoxGeometry(r * .7, r * 2.7, r * .16).translate(0, r * .35, s * r * .42), M, 1); return this; }
  lathe(prof, seg, m, kind, disp) { const g = new THREE.LatheGeometry(prof.map(a => new THREE.Vector2(a[0], a[1])), seg); if (disp) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z) || 1e-6, d = disp(Math.atan2(z, x), y, r); p.setXYZ(i, x * (1 + d / r), y, z * (1 + d / r)); } g.computeVertexNormals(); } return this.geo(g, m, kind); }
  // surface from a function of u,v. billow(u,v) marks how far the cloth swells
  sheet(f, nu, nv, { billow = () => 0, wrapU = false } = {}) { const b = this.count, e = 1e-3, a = V(), c = V(), n = V(); for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, w = j / nv, p = f(u, w); const u2 = u > .5 ? u - e : u + e, w2 = w > .5 ? w - e : w + e; a.copy(f(u2, w)).sub(p).multiplyScalar(u > .5 ? -1 : 1); c.copy(f(u, w2)).sub(p).multiplyScalar(w > .5 ? -1 : 1); n.crossVectors(c, a).normalize(); this.v(p, n, u, w, billow(u, w)); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a0 = b + i * (nv + 1) + j, b0 = a0 + nv + 1; this.i.push(a0, a0 + 1, b0, b0, a0 + 1, b0 + 1); } return this; }
  // plain arrays, cheap to hand over from the worker
  done() { const n = new Int8Array(this.n.length / 3 * 4); for (let i = 0, j = 0; i < this.n.length; i += 3, j += 4) for (let k = 0; k < 3; k++) n[j + k] = Math.round(Math.max(-1, Math.min(1, this.n[i + k])) * 127); return { position: new Float32Array(this.p), normal: n, uv: new Float32Array(this.t), aK: new Float32Array(this.k), index: this.count > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i) }; }
  // a sculpture from the scans, placed by matrix; tone(p) picks how light each part is
  sculpt(art, name, m, kind, tone) { const s = mesh(art, name), b = this.count, P = V(), N = V(), nm = new THREE.Matrix3().getNormalMatrix(m || new THREE.Matrix4()); this.as(kind); for (let i = 0; i < s.v; i++) { P.set(s.p[i * 4] / 32767 * s.s + s.c[0], s.p[i * 4 + 1] / 32767 * s.s + s.c[1], s.p[i * 4 + 2] / 32767 * s.s + s.c[2]); N.set(s.n[i * 4], s.n[i * 4 + 1], s.n[i * 4 + 2]).normalize(); const z = tone ? tone(P) : 0; if (m) { P.applyMatrix4(m); N.applyMatrix3(nm).normalize(); } this.v(P, N, P.x * .3, P.y * .3, z); } for (let i = 0; i < s.f.length; i++) this.i.push(b + s.f[i]); return this; }
}
export function mesh(art, name) { const d = art.index.mesh[name], pad = n => Math.ceil(n / 4) * 4; const p = new Int16Array(art.sculpture, d.o, d.v * 4), n = new Int8Array(art.sculpture, d.o + d.v * 8, d.v * 4), f = new Uint16Array(art.sculpture, d.o + d.v * 12, d.i); return { ...d, p, n, f }; }
// fit a scan to a height, standing on y = 0
export function stand(art, name, h, x = 0, y = 0, z = 0, ry = 0) { const d = art.index.mesh[name], k = h / (d.hi[1] - d.lo[1]); return new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(ry)).multiply(new THREE.Matrix4().makeScale(k, k, k)).multiply(new THREE.Matrix4().makeTranslation(-(d.lo[0] + d.hi[0]) / 2, -d.lo[1], -(d.lo[2] + d.hi[2]) / 2)); }
export function geometry(r) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(r.position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(r.normal, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(r.uv, 2)); g.setAttribute('aK', new THREE.BufferAttribute(r.aK, 4)); if (r.aC) g.setAttribute('aC', new THREE.BufferAttribute(r.aC, r.cSize || 3)); g.setIndex(new THREE.BufferAttribute(r.index, 1)); return g; }
export const curve = (pts, n) => new THREE.CatmullRomCurve3(pts, false, 'centripetal').getPoints(n);
