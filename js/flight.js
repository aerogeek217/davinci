// One flying machine, many ideas about gravity.
import * as THREE from './lib/three.module.js';
import { V } from './build.js';
const f = V(), r = V(), u = V(), t = V(), a = V(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m = new THREE.Matrix4(), X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
export class Flyer {
  constructor() { this.p = V(); this.q = new THREE.Quaternion(); this.speed = 14; this.w = V(); this.f = V(0, 0, -1); this.up = V(0, 1, 0); this.r = V(1, 0, 0); this.flap = 0; this.phase = 1.2; this.amp = .1; this.bank = 0; this.sx = 0; this.sy = 0; this.lift = 0; this.vis = new THREE.Quaternion(); this.beat = 0; this.mode = 'wings'; this.v = V(); this.spin = 0; this.sway = [0, 0, 0, 0]; }
  axes() { this.f.set(0, 0, -1).applyQuaternion(this.q); this.up.set(0, 1, 0).applyQuaternion(this.q); this.r.set(1, 0, 0).applyQuaternion(this.q); }
  place(p, look, up = Y) { this.p.copy(p); m.lookAt(p, look, up); this.q.setFromRotationMatrix(m); this.axes(); this.w.set(0, 0, 0); this.bank = this.sx = this.sy = 0; this.v.copy(this.f).multiplyScalar(this.speed); }
  // steer: -1..1 each way. room says where up is and how it feels to fly there
  step(dt, sx, sy, flapping, room) {
    if (this.mode !== 'wings') return this.stand(dt, sx, sy, flapping, room, this.mode === 'screw');
    this.sx += (sx - this.sx) * (1 - Math.exp(-dt * 5)); this.sy += (sy - this.sy) * (1 - Math.exp(-dt * 5)); const g = room.up(this.p, u), T = room.turn || 1;
    q1.setFromAxisAngle(Y, -this.sx * 1.15 * T * dt); this.q.multiply(q1); q1.setFromAxisAngle(X, this.sy * 1.0 * T * dt); this.q.multiply(q1); this.axes();
    // level off toward the local idea of up, unless you're pointing straight along it
    const lv = room.level ?? 1; if (lv > 0) { a.copy(g).addScaledVector(this.f, -g.dot(this.f)); const l = a.length(); if (l > .02) { a.multiplyScalar(1 / l); const s = t.crossVectors(this.up, a).dot(this.f), c = this.up.dot(a); q1.setFromAxisAngle(Z, -Math.atan2(s, c) * (1 - Math.exp(-dt * 2.2 * lv * Math.min(1, l * 1.6)))); this.q.multiply(q1); } const cl = this.f.dot(g); if (Math.abs(cl) > .80) { q1.setFromAxisAngle(X, -Math.sign(cl) * (Math.abs(cl) - .80) * 4 * dt * lv); this.q.multiply(q1); } }
    this.q.normalize(); this.axes();
    this.flap += ((flapping ? 1 : 0) - this.flap) * (1 - Math.exp(-dt * 4)); const fl = this.flap; const pf = this.phase; this.phase += dt * (1.6 + 7.4 * fl); this.beat = Math.floor((this.phase - .5) / 6.283) > Math.floor((pf - .5) / 6.283) ? 1 : 0;
    const cr = room.cruise || 15, push = .75 + .5 * Math.max(0, Math.sin(this.phase + 1.2)); this.speed += ((cr * (1 + .85 * fl * push) - this.speed) * .8 - this.f.dot(g) * (room.g ?? 9) * .8) * dt; this.speed = Math.max(cr * .45, Math.min(cr * 2.6, this.speed));
    this.amp += ((.055 + .47 * fl) - this.amp) * (1 - Math.exp(-dt * 4)); this.lift += ((fl * 2.2 * push) - this.lift) * (1 - Math.exp(-dt * 6));
    this.p.addScaledVector(this.f, this.speed * dt).addScaledVector(this.w, dt).addScaledVector(g, this.lift * dt * (room.lift ?? 1)); this.w.multiplyScalar(Math.exp(-dt * (room.drag ?? 1.1)));
    this.bank += (-this.sx * .85 - this.bank) * (1 - Math.exp(-dt * 3.4)); q1.setFromAxisAngle(Z, this.bank); this.vis.copy(this.q).multiply(q1); q1.setFromAxisAngle(X, this.sy * .22 + .05 * Math.sin(this.phase) * fl); this.vis.multiply(q1);
  }
  // the screw and the tent both hang upright from the air. One of them drives, the other one asks nicely
  stand(dt, sx, sy, on, room, screw) {
    this.sx += (sx - this.sx) * (1 - Math.exp(-dt * 4)); this.sy += (sy - this.sy) * (1 - Math.exp(-dt * 4)); this.flap += ((on ? 1 : 0) - this.flap) * (1 - Math.exp(-dt * (screw ? 2.6 : 3.4))); const fl = this.flap, g = room.up(this.p, u), T = room.turn || 1, cr = room.cruise || 15;
    q1.setFromAxisAngle(Y, -this.sx * (screw ? 1.5 : .9) * T * dt); this.q.multiply(q1); if (room.gaze) { q1.setFromAxisAngle(X, this.sy * .8 * dt); this.q.multiply(q1); } this.axes(); t.crossVectors(this.up, g); const s = t.length(), c = this.up.dot(g); if (s > 1e-4 || c < 0) { if (s < 1e-3) t.copy(this.r); else t.multiplyScalar(1 / s); q1.setFromAxisAngle(t, Math.atan2(s, c) * (1 - Math.exp(-dt * 2.4))); this.q.premultiply(q1); } this.q.normalize(); this.axes();
    a.copy(this.v); const kv = screw ? 1.7 : .95, G = room.g ? 1 : .2; if (screw) t.copy(this.f).multiplyScalar(cr * (.16 + 1.2 * fl)).addScaledVector(this.up, cr * (this.sy * (.55 + .5 * fl) + .10 * fl) - .5 * G); else t.copy(this.f).multiplyScalar(cr * (.42 + .22 * fl)).addScaledVector(this.r, this.sx * cr * .38).addScaledVector(this.up, cr * ((fl * .85 - .30 * G) + this.sy * .24));
    this.v.addScaledVector(t.sub(this.v), 1 - Math.exp(-dt * kv)); this.p.addScaledVector(this.v, dt).addScaledVector(this.w, dt); this.w.multiplyScalar(Math.exp(-dt * (room.drag ?? 1.1))); this.speed = Math.max(3, this.v.length()); a.sub(this.v).multiplyScalar(-1 / Math.max(dt, .001));
    const ps = this.spin; this.spin += dt * (screw ? 2.4 + 9.5 * fl : 0); this.phase += dt * 2; this.beat = Math.floor(this.spin / 3.1416) > Math.floor(ps / 3.1416) ? 1 : 0;
    const S = this.sway, ax = a.dot(this.r), az = a.dot(this.f), K = screw ? 9 : 2.6, C = screw ? 3 : .75; S[2] += (-K * S[0] - C * S[2] - ax * (screw ? .10 : .055)) * dt; S[3] += (-K * S[1] - C * S[3] - az * (screw ? .06 : .055)) * dt; S[0] = Math.max(-.7, Math.min(.7, S[0] + S[2] * dt)); S[1] = Math.max(-.7, Math.min(.7, S[1] + S[3] * dt)); const wb = screw ? .035 + .03 * fl : .05, wf = screw ? this.spin * .5 : this.phase * .55;
    this.bank = (screw ? S[0] - this.sx * .22 : S[0]) + wb * Math.cos(wf); this.vis.copy(this.q); q1.setFromAxisAngle(Z, this.bank); this.vis.multiply(q1); q1.setFromAxisAngle(X, (screw ? -.30 * fl - S[1] * .5 : S[1]) + wb * Math.sin(wf * (screw ? 1 : .73))); this.vis.multiply(q1);
  }
  // which way to lean to get somewhere
  // the air thickens near anything hard, so you slide along it instead of hitting it. Says how hard you leaned on it
  skim(dt, room) {
    const f = p => room.surface(p), d = f(this.p); if (d > 10) return 0; const e = .7, n = a; n.set(0, 0, 0); for (const k of ['x', 'y', 'z']) { t.copy(this.p); t[k] += e; const hi = f(t); t[k] -= 2 * e; n[k] = hi - f(t); } if (n.lengthSq() < 1e-6) room.up(this.p, n); n.normalize();
    const near = 1 - Math.max(0, Math.min(1, (d - 2) / 8)); let into = 0;
    if (this.mode === 'wings') { into = Math.max(0, -this.f.dot(n)); if (into > 0 || d < 3) { t.copy(this.f).addScaledVector(n, into + .20 * near).normalize(); q1.setFromUnitVectors(this.f, t); q2.identity().slerp(q1, 1 - Math.exp(-dt * (1 + 9 * near * near))); this.q.premultiply(q2).normalize(); this.axes(); } }
    else { const s = -this.v.dot(n); if (s > 0) { into = s / Math.max(6, this.speed); this.v.addScaledVector(n, s * (1 - Math.exp(-dt * 14 * near * near))); } }
    const w = -this.w.dot(n); if (w > 0) this.w.addScaledVector(n, w * near); if (d < 2.4) this.p.addScaledVector(n, d < .9 ? .9 - d + 1.5 * Math.min(1, dt * 8) : (2.4 - d) * Math.min(1, dt * 8)); return d < 4 ? into : 0;
  }
  aim(p, out) { t.copy(p).sub(this.p); const d = t.length(); t.multiplyScalar(1 / (d || 1)); const x = t.dot(this.r), y = t.dot(this.up), z = t.dot(this.f); const yaw = Math.atan2(x, Math.max(z, -.999)), k = z < 0 ? Math.sign(x || 1) : Math.max(-1, Math.min(1, yaw * 1.7)); out.x = k * .8; out.y = Math.max(-1, Math.min(1, Math.asin(Math.max(-1, Math.min(1, y))) * 1.8)) * .75; return d; }
}
