// Touch things. Most of them mind.
// A short press finds whatever is drawn under it, sends rings out from the spot the way a stone does in water, and gives the thing a chance to answer.
//
// A room lists what will answer: touch: [{ p: V or () => V, r: how big, f: hit => what happens }], or a function that returns such a list.
// Anything else in the room goes to poke(hit), if there is one. If nobody answers, something small flies out of the ink.
import * as THREE from './lib/three.module.js';
import { V } from './build.js';
import { BIRD_FLAP } from './kit.js';
import { ink, U } from './ink.js';
const A = V(), B = V(), C = V(), D = V(), F = V(), S = V(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0), TAU = Math.PI * 2;
export const smooth = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const ss = (a, b, x) => smooth((x - a) / (b - a));
const spin = (v, a, b, k) => { const c = Math.cos(k), s = Math.sin(k), x = v[a], y = v[b]; v[a] = c * x - s * y; v[b] = s * x + c * y; };
// the same bends the ink makes (WARP in ink.js), so a finger lands where the eye says
const spine = z => { const T = U.uTwist.value, d = Math.max(0, Math.abs(U.uCam.value.z - z) - 22), s = T.w; return [(Math.sin(d * .0125 + s) - Math.sin(s)) * d * .055 * T.x, (Math.sin(d * .017 + s * .8) - Math.sin(s * .8)) * 9 * T.y, T.z * d * ss(0, 60, d)]; };
const BEND = {
  nave(p) { const k = spine(p.z); p.y -= 24; spin(p, 'x', 'y', k[2]); p.x += k[0]; p.y += 24 + k[1]; },
  hole(p) { const H = U.uHole.value, T = U.uTwist.value, R = H.w; A.copy(p).sub(H); const r = A.length() || 1, nr = Math.max(r - U.uHoleK.value * R * R / (r + R * .35), R * .10 + r * .12); A.multiplyScalar(nr / r); spin(A, 'x', 'y', T.x * Math.pow(R / (r + R * .2), 1.6)); p.lerp(A.add(H), ss(10, 70, p.distanceTo(U.uCam.value))); },
  stair(p) { const T = U.uTwist.value, d = p.y - U.uCam.value.y; spin(p, 'x', 'z', T.x * d * ss(10, 120, Math.abs(d))); const o = d * d * .0011 * T.y; p.x += Math.cos(d * .011 + T.w) * o; p.z += Math.sin(d * .013 + T.w) * o; },
};
const STRAIGHT = { nave(p) { const k = spine(p.z); p.x -= k[0]; p.y -= 24 + k[1]; spin(p, 'x', 'y', -k[2]); p.y += 24; }, stair(p) { const T = U.uTwist.value, d = p.y - U.uCam.value.y, o = d * d * .0011 * T.y; p.x -= Math.cos(d * .011 + T.w) * o; p.z -= Math.sin(d * .013 + T.w) * o; spin(p, 'x', 'z', -T.x * d * ss(10, 120, Math.abs(d))); } };

// candles, lit or not. Touch one to pinch it out, and again to light it
export class Wicks {
  constructor(G, up) { this.G = G; this.up = up; this.m = new Map(); this.n = 0; }
  clear() { this.m.clear(); this.n = 0; }
  k(id) { return this.m.get(id)?.k ?? 1; }
  out(id) { return this.m.get(id)?.on === false; }
  touch(id, tip, size = 3) { let w = this.m.get(id); if (!w) this.m.set(id, w = { on: true, k: 1 }); w.on = !w.on; this.n += w.on ? -1 : 1; if (w.on) this.G.sound.strike(); else { this.G.sound.snuff(); this.G.touch.smoke(tip, size, this.up?.()); } return w.on; }
  step(dt) { for (const w of this.m.values()) w.k += ((w.on ? 1 : 0) - w.k) * (1 - Math.exp(-dt * (w.on ? 5 : 16))); }
}
// statues that turn to see who that was, then go back to what they were doing. a: how far round to go, r: the way they face to begin with
export class Heads {
  constructor(G) { this.G = G; this.m = new Map(); }
  clear() { this.m.clear(); }
  touch(id) { if (!this.m.has(id)) this.m.set(id, 0); this.G.sound.grind(); }
  step(dt) { for (const [id, t] of this.m) t > 9 ? this.m.delete(id) : this.m.set(id, t + dt); }
  e(id) { const t = this.m.get(id); return t === undefined ? 0 : smooth(t / 1.5) * (1 - smooth((t - 7) / 1.8)); }
  turn(id, x, z, ry, look) { const e = this.e(id); if (!e) return ry; let d = Math.atan2(look.x - x, look.z - z) - ry; d = Math.atan2(Math.sin(d), Math.cos(d)); return ry + d * e; }
}

const NB = 10, NS = 3, ST = 5, PT = 26;
const STAR = () => { const g = new THREE.BufferGeometry(), P = [], N = [], ix = []; for (const s of [1, -1]) { const o = P.length / 3; P.push(0, 0, .16 * s); N.push(0, 0, s); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = i % 2 ? .34 : 1; P.push(Math.sin(a) * r, Math.cos(a) * r, 0); N.push(Math.sin(a + (i % 2 ? .4 : 0)) * .6, Math.cos(a) * .6, .7 * s); ix.push(o, o + 1 + i, o + 1 + (i + 1) % 12); } } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(ix); return g; };
const plain = g => { const n = g.attributes.position.count; g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(n * 4), 4)); return g; };
export class Touch {
  constructor(G, input, el) { this.G = G; this.input = input; this.el = el; this.i = 0; this.beat = 0; this.last = -9; this.hot = null; this.marks = Array.from({ length: 4 }, () => ({ t: 99, R: 0 })); this.b = Array.from({ length: NB }, () => ({ t: 99, p: V(), v: V(), s: 1, w: 0 })); this.sm = Array.from({ length: NS }, () => ({ t: 99, p: V(), up: V(0, 1, 0), s: 1 })); }
  // what comes out of the ink here: birds as a rule, bubbles under water, stars among the planets
  dress(r, H) {
    if (r.own && !r.puff) { r.tb = r.ts = null; } else { const k = r.puff || 'bird'; if (k.g) r.tb = r.many(k.g, k.o, NB, (i, m) => m.copy(ZERO)); else if (k === 'bird') r.tb = r.many(H.wren, { kinds: [24], vobj: BIRD_FLAP.replace('FLAPRATE', '15.').replace('PHASE', 'float(gl_InstanceID)*2.3'), noShadow: 1, me: 0, id: 71 }, NB, (i, m) => m.copy(ZERO)); else if (k === 'bubble') r.tb = r.many(plain(new THREE.TorusGeometry(1, .07, 6, 40)), { kind: 35, noShadow: 1, me: 0, id: 72 }, NB, (i, m) => m.copy(ZERO)); else r.tb = r.many(plain(STAR()), { kind: 31, noShadow: 1, me: 0, id: 73, glow: 1 }, NB, (i, m) => m.copy(ZERO)); }
    if (r.own && !r.smoke) return; const n = NS * ST, g = r.tsg = new THREE.BufferGeometry(), uv = new Float32Array(n * PT * 4), ix = []; for (let l = 0; l < n; l++) for (let j = 0; j < PT; j++) { const o = (l * PT + j) * 2; uv.set([j / PT * .7, -1, j / PT * .7, 1], o * 2); if (j < PT - 1) ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    for (const [k, s] of [['position', 3], ['normal', 3], ['aK', 4]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * PT * 2 * s), s)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix); r.ts = r.add(g, { kinds: [r.smoke || 35], kind: r.smoke || 35, RIBBON: 1, noShadow: 1, ribbon: 1.3, me: 0 }, 1); r.ts.visible = false;
  }
  enter(r) { this.r = r; this.hot = null; this.el.classList.remove('hot'); this.input.pokes.length = 0; for (const m of this.marks) m.R = 0, m.t = 99; for (const o of [...this.b, ...this.sm]) o.t = 99; if (r.tb) for (let i = 0; i < NB; i++) r.tb.setMatrixAt(i, ZERO); if (r.ts) r.ts.visible = false; this.G.u.uPokeN.value = 0; }
  // everything in the room that will answer
  list(r) { const G = this.G, a = [...(typeof r.touch === 'function' ? r.touch() : r.touch || [])]; if (r.own) return a;
    for (const k of r.cg || []) if (!k.open) a.push({ p: V(0, 1.4, 0).add(k.g.position), r: 3.2, f: () => { G.sound.grind(.4); this.puff(k.g.position, null, 3); this.G.flock_.free(k, r); } });
    const d = G.door; if (d.phase === 1 || d.phase === 2) a.push({ p: r.door.position, r: 11, f: () => { if (d.k > .5) { d.phase = 4; d.t = 0; } } });
    const g = G.visits.on; if (g?.m && G.visits.press) { const o = G.visits.press(r); if (o) a.push(o); } if (r.ma?.visible) a.push({ p: G.visits.mate.a.p, r: 7, f: () => G.visits.mate.wave() });
    return a; }
  // which of them is under the pointer. zr: how far off the first thing drawn there is, if there is one
  find(a, o, d, zr, slack) { const bend = BEND[this.r.info.warp]; let best = null, bs = 1e9; for (const t of a) { C.copy(typeof t.p === 'function' ? t.p() : t.p); bend?.(C); B.copy(C).sub(o); const l = B.dot(d); if (l < 1) continue; const r = typeof t.r === 'function' ? t.r() : t.r; if (r <= 0) continue; const e = B.addScaledVector(d, -l).length(), rr = Math.max(r, l * slack); if (e > rr || (zr && l - rr * 1.2 - 3 > zr)) continue; const s = l * (.4 + .6 * e / rr) + (t.last ? 1e4 : 0); if (s < bs) { bs = s; best = t; this.c = C.clone(); this.cr = r; } } return best; }
  ray(x, y, o, d) { const c = this.G.cam; o.copy(c.position); d.set(this.G.flip ? -x : x, y, .5).unproject(c).sub(o).normalize(); }
  press([x, y, soft]) {
    const G = this.G, r = this.r, o = V(), d = V(); if (r.hold || G.busy()) return; this.ray(x, y, o, d); G.cam.getWorldDirection(F); const px = G.I.peek((G.flip ? -x : x) * .5 + .5, y * .5 + .5), zr = px.z ? px.z / d.dot(F) : 0;
    if (px.hero) { if (G.time() - this.last < .5 && !G.calm) this.tumble(); this.last = G.time(); return; } if (px.door) { const t = this.list(r).find(t => t.p === r.door?.position); if (t) return t.f(); }
    const h = { o, d, x, y, z: zr, sky: !zr || zr > 900, p: o.clone().addScaledVector(d, zr && zr < 900 ? zr : 70) }; h.q = h.p.clone(); STRAIGHT[r.info.warp]?.(h.q); const t = this.find(this.list(r), o, d, zr, soft ? .05 : .024);
    G.sound.touch(y); if (t) { h.c = this.c; const at = zr && Math.abs(zr - h.c.distanceTo(o)) < this.cr * 1.5 + 2 ? h.p : h.c, R = Math.max(5, Math.min(70, at.distanceTo(o) * .30)); if (!t.quiet) this.ring(at, R); t.f(h); return; }
    if (r.poke?.(h)) return; const l = h.p.distanceTo(o); this.ring(h.p, Math.max(4, l * .26), h.sky ? 0 : 1, h.sky); this.puff(h.p, h, 5);
  }
  // for the keyboard: whatever you're most nearly pointing at
  nearest() { const G = this.G, r = this.r, bend = BEND[r.info.warp]; let b = null, s = 1; for (const t of this.list(r)) { C.copy(typeof t.p === 'function' ? t.p() : t.p); bend?.(C); if (C.distanceTo(G.cam.position) > 260) continue; B.copy(C).sub(G.cam.position); G.cam.getWorldDirection(F); if (B.dot(F) < 2) continue; C.project(G.cam); const e = Math.hypot(C.x, C.y * .8); if (Math.abs(C.x) < .95 && Math.abs(C.y) < .95 && e < s) { s = e; b = [G.flip ? -C.x : C.x, C.y, 1]; } } return b || [.0, .42, 1]; }
  // rings, and if you like a spot of ink where the finger was
  ring(p, R, blot = 0, sky = false) { const i = this.i = (this.i + 1) % 4; Object.assign(this.marks[i], { t: 0, R, blot, sky }); this.G.u.uPoke.value[i].set(p.x, p.y, p.z, 0); }
  tumble() { const h = this.G.hero; if (h.tumble > 0) return; h.tumble = 1; h.side = h.sx < 0 ? 1 : -1; this.G.sound.whoosh(1.2); }
  puff(p, h, n = 5) { const r = this.r; if (!r.tb) return; const t = this.G.time(); if (t - (this.pt ?? -9) < .7) return; this.pt = t; const l = p.distanceTo(this.G.cam.position), s = Math.max(.45, Math.min(3, l / 42)); let k = 0; for (const b of this.b) { if (k >= n) break; if (b.t < 90) continue; k++; b.t = -.05 * k; b.p.copy(p); b.s = s * (.7 + .6 * Math.random()); b.w = Math.random() * 9; b.v.set(Math.random() - .5, Math.random() * .6 + .25, Math.random() - .5); if (h) b.v.addScaledVector(h.d, -.35); b.v.normalize().multiplyScalar((10 + 9 * Math.random()) * s); } if (!r.puff) this.G.sound.flutter(); else if (r.puff === 'bubble') this.G.sound.bubble(); }
  smoke(p, s = 3, up) { const o = this.sm.reduce((a, b) => b.t > a.t ? b : a); o.t = 0; o.p.copy(p); o.s = s; o.up.copy(up || Y); }
  step(dt, r) {
    const G = this.G, u = G.u; if (r !== this.r) return; const P = this.input.pokes; while (P.length) { const p = P.shift(); if (!r.own || r.touch || r.poke) this.press(p === 'key' ? this.nearest() : p); }
    let n = 0; this.marks.forEach((m, i) => { if (!m.R) return; m.t += dt; u.uPoke.value[i].w = m.t; const life = m.blot ? 9 : 2.6; if (m.t > life) m.R = 0; else n++; u.uPokeR.value.setComponent(i, m.sky ? -m.R : m.R); u.uPokeB.value.setComponent(i, m.blot ? 1 - smooth((m.t - 4) / 5) : 0); }); u.uPokeN.value = n; if (n) u.uPokeP.value = 2 * Math.tan(G.cam.fov * Math.PI / 360) / u.uRes.value.y;
    if (r.tb) { let any = 0; this.b.forEach((b, i) => { if (b.t > 90) return; b.t += dt; any = 1; if (b.t <= 0) return r.tb.setMatrixAt(i, ZERO); const t = b.t, k = r.puff, up = r.up ? r.up(b.p, B) : B.set(0, 1, 0);
        if (k === 'star') { b.v.addScaledVector(A.copy(b.p).multiplyScalar(-1 / Math.max(12, b.p.length())), dt * 34); b.p.addScaledVector(b.v, dt); const e = Math.min(1, t * 6) * (1 - smooth((t - 5) / 1.2)) * Math.min(1, b.p.length() / 22); q.copy(G.cam.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(Z, t * 2 + b.w)); M.compose(b.p, q, S.setScalar(b.s * 1.5 * e)); if (t > 6.2) b.t = 99; }
        else if (k === 'bubble') { b.v.multiplyScalar(Math.exp(-dt * 1.6)).addScaledVector(up, dt * 13 * b.s); b.p.addScaledVector(b.v, dt); b.p.x += Math.sin(t * 5 + b.w) * dt * 2 * b.s; const e = Math.min(1, t * 4) * (t > 3.2 ? 1 + (t - 3.2) * 3 : 1) * (.5 + (i % 3) * .35); M.compose(b.p, G.cam.quaternion, S.set(b.s * e, b.s * e * (1 + .08 * Math.sin(t * 9 + b.w)), b.s * e)); if (t > 3.35) b.t = 99; }
        else if (k?.g) { k.step ? k.step(b, dt, i, M, G) : 0; if (t > (k.life || 4)) b.t = 99; }
        else { b.v.addScaledVector(up, dt * 5 * b.s); b.v.x += Math.sin(t * 6 + b.w) * dt * 26 * b.s; b.v.z += Math.cos(t * 5.2 + b.w * 2) * dt * 26 * b.s; b.v.multiplyScalar(1 + dt * .35); b.p.addScaledVector(b.v, dt); M.lookAt(b.p, A.copy(b.p).add(b.v), up); M.scale(S.setScalar(b.s * 1.5 * Math.min(1, t * 6) * (1 - smooth((t - 3) / 1.1)))); M.setPosition(b.p); if (t > 4.1) b.t = 99; }
        r.tb.setMatrixAt(i, b.t > 90 ? ZERO : M); }); if (any) r.tb.instanceMatrix.needsUpdate = true; }
    if (r.ts) this.curl(dt, r);
    if (++this.beat % 6 === 0 && (!r.own || r.touch)) { const I = this.input; let t = null; if (I.mouse && !I.held && I.idle < 4 && !r.hold) { this.ray(I.px, I.py, D, E_); t = this.find(this.list(r), D, E_, 0, .02) || r.hand?.() || null; } if (!!t !== !!this.hot) this.el.classList.toggle('hot', !!t); this.hot = t; }
  }
  // smoke, drawn the way he drew water: a few long hairs that curl over at the top
  curl(dt, r) { let any = false; const g = r.tsg, P = g.attributes.position.array, T = g.attributes.normal.array, K = g.attributes.aK.array; this.sm.forEach((s, k) => { if (s.t > 5) return; s.t += dt; any = true; const L = s.s * 9 * (1 - Math.exp(-s.t * .9)), lift = Math.max(0, s.t - .8) * s.s * 1.5, fade = s.t > 5 ? 0 : 1 - smooth((s.t - 2.2) / 2.7); q.setFromUnitVectors(Y, s.up); for (let l = 0; l < ST; l++) { const f = l * 1.9 + k, at = j => { const u = j / (PT - 1), a = u * (7 + l * .8) - s.t * (1.9 + .2 * l) + f, w = s.s * (.10 + 1.5 * Math.pow(u, 1.5)); A.set(Math.sin(a) * w * (.6 + .25 * l) + Math.sin(u * 3 + s.t * .5) * u * s.s * .9, u * L + lift * u + Math.cos(a) * w * .55, Math.cos(a * .83 + f) * w * .7); return A.applyQuaternion(q).add(s.p); }; for (let j = 0; j < PT; j++) { B.copy(at(Math.min(PT - 1, j + 1))); C.copy(at(Math.max(0, j - 1))); B.sub(C).normalize(); at(j); const u = j / (PT - 1), w = fade * s.s * .045 * Math.sin(Math.min(1, u * 1.05 + .04) * Math.PI) * (l % 2 ? .6 : 1) * 1000, o = ((k * ST + l) * PT + j) * 2; for (let e = 0; e < 2; e++) { const i = o + e; P[i * 3] = A.x; P[i * 3 + 1] = A.y; P[i * 3 + 2] = A.z; T[i * 3] = B.x; T[i * 3 + 1] = B.y; T[i * 3 + 2] = B.z; K[i * 4 + 2] = w; } } } }); r.ts.visible = any; if (any) for (const k of ['position', 'normal', 'aK']) g.attributes[k].needsUpdate = true; }
}
const Y = V(0, 1, 0), Z = V(0, 0, 1), E_ = V();
