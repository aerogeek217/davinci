// The way out of a room. When you've had a good look round, your shadow gets up off the ground, goes on ahead,
// and holds itself open like a door with the next room showing through it. Fly into it, or don't. It'll come back.
import * as THREE from './lib/three.module.js';
import { V } from './build.js';
import { ink } from './ink.js';
import { SPIN } from './contraptions.js';
const A = V(), B = V(), C = V(), D = V(), E = V(), UP = V(0, 1, 0), Z = V(0, 0, 1), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), M = new THREE.Matrix4();
const smooth = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
// which side of each shadow you'd know it by: from above, from the side, or from the front
const VIEW = { zeppelin: 'side', steamer: 'side', garnerin: 'front', phillips: 'front' }, WIDER = { bleriot: 1.1, wright: 1.2, avion: 1.2, phillips: 1.2, zeppelin: 1.4, gyroplane: 1.15, henson: 1.25, lilienthal: 1.25, codykite: 1.15, steamer: 1.45, garnerin: 1.35 }, HALF = 13;
export class Door {
  constructor(G) { this.G = G; this.p = V(); this.g = V(); this.dir = V(); this.n = V(0, 0, 1); this.up = V(0, 1, 0); this.lift = 0; this.at = [.5, .5]; this.on = 0; this.guide = null; this.phase = 0; this.dark = 0; }
  // one for each machine you might be in, all made from the shadow you already have
  dress(r) {
    const o = new THREE.Group(); r.door = o; o.visible = false; r.scene.add(o); r.doors = {};
    for (const [k, name] of [['wings', r.ghost], ['screw', 'steamer'], ['tent', 'garnerin']]) {
      const s = r.shades[k], g = s.geometry, w = new THREE.Group(), v = VIEW[name] || 'above'; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; b.getSize(A); b.getCenter(B);
      const m = r.add(g, ink({ kinds: [0], noShadow: 1, me: 0, id: 89, door: 1, room: r.info, vobj: SPIN }), 1, w);
      const [x, y] = v === 'above' ? [A.x, A.z] : v === 'side' ? [A.z, A.y] : [A.x, A.y], f = 2 * HALF * (WIDER[name] || 1) / Math.max(x, y); m.position.copy(B).negate(); w.rotation.set(v === 'above' ? Math.PI / 2 : 0, v === 'side' ? -Math.PI / 2 : 0, 0); const h = new THREE.Group(); h.scale.set(f, f, f * .02); h.add(w); h.half = [x * f / 2, y * f / 2]; o.add(h); r.doors[k] = h; }
  }
  enter(r) { this.r = r; this.phase = 0; this.on = this.dark = 0; this.guide = null; this.free = 0; this.low = 0; this.wait = 0; this.missed = 0; this.tried = 0; if (r.door) r.door.visible = false; this.G.u.uDoor.value.w = 0; this.picture(); }
  picture() { const r = this.r, next = this.G.next(); this.pic = null; this.G.tex(`art/glimpse/${next}.jpg`).then(t => { if (this.r === r && this.G.next() === next) this.pic = t; }).catch(() => { }); }
  clear(p) { const r = this.r; return Math.min(r.surface ? r.surface(p) : 99, r.maw ? r.maw(p) : 99); }
  // never past the edge of the room
  seat(r) { const l = Math.hypot(this.p.x, this.p.z), m = r.reach || 1e9; if (l > m) { this.p.x *= m / l; this.p.z *= m / l; } r.seat?.(this.p); }
  // somewhere ahead with room to stand in and room to run up to it
  find(h) {
    const r = this.r, need = r.doorRoom || 15; r.up(h.p, C); A.copy(h.f).addScaledVector(C, -h.f.dot(C) * .7).normalize(); D.crossVectors(A, C).normalize();
    const wings = h.mode === 'wings'; this.lift = wings ? 4.5 : h.mode === 'tent' ? 1 : 9; for (const d of wings ? [70, 54, 40] : [48, 38, 30]) for (const y of [0, .3, -.3, .6, -.6, .95, -.95, 1.4, -1.4]) { B.copy(A).multiplyScalar(Math.cos(y)).addScaledVector(D, Math.sin(y)); this.p.copy(h.p).addScaledVector(B, d); this.seat(r); for (let i = 0; i < 3; i++) { const c = this.clear(this.p); if (c < need) this.p.addScaledVector(C, Math.min(18, need - c) * (this.clear(M_.copy(this.p).addScaledVector(C, 3)) >= c ? 1 : -1)); } if (this.clear(this.p) < need * .9) continue;
      E.copy(this.p).sub(h.p); const l = E.length(); E.normalize(); let ok = 1; for (let i = 1; i < 5; i++) if (this.clear(M_.copy(h.p).addScaledVector(E, l * i / 5)) < 4) ok = 0; if (this.clear(M_.copy(this.p).addScaledVector(C, 8)) > 8) this.p.addScaledVector(C, this.lift); else this.lift = 0; this.seat(r); if (!ok || this.clear(M_.copy(this.p).addScaledVector(E, 14)) < 3) continue; this.dir.copy(E); this.n.copy(E).negate(); this.g.copy(this.p); for (let i = 0; i < 26 && this.clear(this.g) > 1; i++) this.g.addScaledVector(C, -Math.min(3, Math.max(.6, this.clear(this.g) - .6))); this.up.copy(C); return true; }
    return false;
  }
  start(h) { if (!this.find(h)) { this.wait = .8; return; } const G = this.G; this.phase = 1; this.k = 0; this.t = 0; this.lost = 0; this.since = 0; this.side = 1; this.on = 1; this.mode = h.mode; for (const k in this.r.doors) this.r.doors[k].visible = k === h.mode; G.sound.rise(); if (!G.voice.once('door', "Your shadow hath got up without you. Fly into it.") && this.missed === 2) G.voice.once('door2', "It is in no hurry."); }
  step(dt, r, auto, busy) {
    const h = this.G.hero, o = r.door; this.guide = null; if (!o || r.hold) return; this.free += dt; this.dark += ((this.phase && this.phase < 3 ? 1 : 0) - this.dark) * (1 - Math.exp(-dt * 3));
    if (!this.phase) { this.wait -= dt; if (busy) return; const s = r.surface ? r.surface(h.p) : 99; this.low = s < 6 && auto < .5 ? this.low + dt : Math.max(0, this.low - dt * .5); // go and look for it and it gets up sooner
      if (this.wait <= 0 && (this.free > (auto > .9 ? 24 : r.key === 'page' ? 30 : 45) || (this.free > 8 && this.low > 1.3))) { this.low = 0; this.start(h); } return; }
    this.t += dt; A.copy(this.p).sub(h.p); const d = A.length(), ah = A.dot(h.f) / (d || 1);
    if (this.phase === 1) { this.k = Math.min(1, this.k + dt / 2.7); if (this.k >= 1) { this.phase = 2; this.t = 0; } }
    if (this.phase < 3) { // it keeps ahead of you for a while, then waits
      this.since += dt; const v = ah > .86 || auto > .5 ? Math.max(0, Math.min(h.speed * 1.1, h.speed - (d + 8) / Math.max(.4, 6.8 - this.since))) : this.since < 9 ? h.speed * Math.max(0, ah) : 0; B.copy(this.p).addScaledVector(this.dir, v * dt + 18); if (this.clear(B) > (r.doorRoom || 15) * .6) { this.p.addScaledVector(this.dir, v * dt); this.g.addScaledVector(this.dir, v * dt); }
      if (this.since < 9 && ah < .93 && auto < .5) { B.copy(h.p).addScaledVector(h.f, Math.max(42, d)); if (this.clear(B) > 9) { D.copy(this.p); this.p.lerp(B, 1 - Math.exp(-dt * 1.5)); this.g.add(D.subVectors(this.p, D)); } } // while you've not had time to notice, it stays where you're looking
      if (this.since > 6 && (auto > .5 || ah > .8)) this.p.addScaledVector(A, -Math.min(20, (this.since - 6) * 5) * dt / (d || 1)); // if you're slow, or the wind's against you, it comes to you
      if (d > 20) { B.copy(A).multiplyScalar(-1 / d); this.n.lerp(B, 1 - Math.exp(-dt * 1.6)).normalize(); } if (d < 130 && ah > (auto > .5 ? -1 : .72)) this.guide = { p: E.copy(this.p).addScaledVector(this.up, -this.lift * .55), k: auto > .5 ? .95 : .30 * smooth((ah - .72) / .15) };
      const s = -A.dot(this.n), lat = Math.sqrt(Math.max(0, d * d - s * s)); if (this.k > .8 && (d < 8 || (this.side > 0 && s <= 0 && lat < HALF * 1.1))) { this.phase = 4; this.t = 0; } this.side = s;
      if (this.phase === 2) { this.lost = (ah < .15 && auto < .5) || d > 170 ? this.lost + dt : 0; if (this.lost > 2.4) { this.phase = 3; this.missed++; this.wait = 14; } } }
    if (this.phase === 3) { this.k -= dt / 1.3; if (this.k <= 0) { this.phase = 0; this.on = 0; o.visible = false; return; } }
    if (this.phase === 4) { this.guide = { p: B.copy(this.p).addScaledVector(this.n, -40), k: .8 }; if (!this.gone && this.t > .5) { this.gone = 1; this.G.go(null, { x: Math.max(0, Math.min(1, this.at[0])), y: Math.max(0, Math.min(1, this.at[1])), picture: !!this.pic }); } } else this.gone = 0;
    // lying on the ground, then standing in the air
    const e = smooth(this.k), T = this.G.time(); o.visible = true; o.position.copy(this.g).lerp(this.p, e); o.position.addScaledVector(this.up, Math.sin(T * 1.1) * .7 * e); M.lookAt(this.n, V0, this.up); q1.setFromRotationMatrix(M); FLAT(this, q0); o.quaternion.copy(q0).slerp(q1, smooth(this.k * 1.25 - .2)); q0.setFromAxisAngle(Z, .10 * Math.sin(T * .8)); o.quaternion.multiply(q0);
    const g = (.45 + .55 * e) * (this.phase === 4 ? 1 + 1.6 * this.t : 1); o.scale.set(g, g, g);
  }
  // tell the drawing where it is on the page
  frame(cam) { const u = this.G.u.uDoor.value; if (!this.phase || !this.r.door?.visible) { u.w = 0; return; } const o = this.r.door; A.copy(o.position).sub(cam.position); cam.getWorldDirection(B); const z = A.dot(B); if (z < .5) { u.w = this.phase === 4 ? 1 : 0; return; } C.copy(o.position).project(cam); const hf = this.r.doors[this.mode].half, H = Math.max(hf[0], hf[1]) * o.scale.x / (z * Math.tan(cam.fov * Math.PI / 360)), full = Math.max(1, cam.aspect) * 1.02, go = this.phase === 4 ? smooth(this.t / .5) : 0, s = Math.min(full, H * 1.04 + go * full), k = Math.max(go, smooth((H * 1.04 / full - .5) / .5)); this.at = [C.x * .5 + .5, C.y * .5 + .5]; u.set((C.x * .5 + .5) * (1 - k) + .5 * k, (C.y * .5 + .5) * (1 - k) + .5 * k, s, 1); this.G.u.uDoorK.value = this.pic ? smooth(this.k * 2 - .85) : 0; if (this.pic) this.G.u.uGlimpse.value = this.pic; }
}
const V0 = V(), M_ = V();
// flat on whatever's below, nose the way it's going to go
function FLAT(o, q) { A.copy(o.dir).addScaledVector(o.up, -o.dir.dot(o.up)).normalize(); B.crossVectors(A, o.up).normalize(); M.makeBasis(B, A, o.up); q.setFromRotationMatrix(M); }
