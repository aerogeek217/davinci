// Getting about on foot (or in a boat, or on a roof). For worlds that return feet: { word: 'Walk' } from make.
// What a world gets in steer, every step:
//   go    { x, y, run }  which way they're pushing: arrows, WASD or the thumb ring. x right, y forward, -1 to 1. Never the mouse
//   look  { x, y }       how far they've dragged since last time, in halves of the shorter side of the screen
//   zoom                 wheel or pinch since last time. Up is closer
//   turn                 Q and E, -1 to 1
//   jump                 true for one step when they hit the space bar
const TAU = Math.PI * 2, clamp = (x, a, b) => x < a ? a : x > b ? b : x, near = a => Math.atan2(Math.sin(a), Math.cos(a));
export class Walker {
  // p: [x, z]. face: 0 looks along -z, and turning right goes up. solids: [x, z, r] is a post and [x0, z0, x1, z1] a box. bounds(p) can push p back in.
  // tank: left and right turn you instead of sidestepping (boats, carts, tricycles)
  constructor(o = {}) { Object.assign(this, { speed: 3.4, run: 1.9, accel: 8, turning: 1.9, sense: 1.35, r: .35, stride: .85, tilts: [-1, .8], solids: [], bounds: null, tank: false }, o); this.home = { p: [...(o.p || [0, 0])], face: o.face || 0 }; this.reset(); }
  reset() { this.p = [...this.home.p]; this.face = this.home.face; this.tilt = 0; this.v = [0, 0]; this.gone = 0; this.foot = false; this.moving = 0; this.i = 0; this.ease_ = 0; }
  get f() { return [Math.sin(this.face), -Math.cos(this.face)]; }
  step(dt, s, path) { const g = s.go || { x: 0, y: 0 }, L = s.look || { x: 0, y: 0 }, auto = path && s.auto > .5; let gx = clamp(g.x, -1, 1), gy = clamp(g.y, -1, 1), run = g.run ? this.run : 1;
    this.face += L.x * -this.sense * (this.drag ?? 1) + (s.turn || 0) * this.turning * dt; this.tilt = clamp(this.tilt + L.y * this.sense * .8 * (this.drag ?? 1), ...this.tilts);
    if (auto) { const w = path[this.i % path.length], dx = w[0] - this.p[0], dz = w[1] - this.p[1], d = Math.hypot(dx, dz); if (d < (w[2] || 1.2)) this.i++; const e = near(Math.atan2(dx, -dz) - this.face); this.face += clamp(e, -1, 1) * dt * 1.1; this.tilt *= Math.exp(-dt); gx = 0; gy = Math.max(0, Math.cos(e)) * .62; run = 1; }
    if (this.tank) { this.face += gx * this.turning * dt * (gy < -.1 ? -1 : 1); gx = 0; } const l = Math.hypot(gx, gy); if (l > 1) { gx /= l; gy /= l; } const [fx, fz] = this.f, V = this.speed * run, k = 1 - Math.exp(-dt * this.accel); this.v[0] += ((fx * gy - fz * gx) * V - this.v[0]) * k; this.v[1] += ((fz * gy + fx * gx) * V - this.v[1]) * k;
    const ox = this.p[0], oz = this.p[1]; this.p[0] += this.v[0] * dt; this.p[1] += this.v[1] * dt; for (const c of this.solids) this.push(c); this.bounds?.(this.p); const d = Math.hypot(this.p[0] - ox, this.p[1] - oz), was = Math.floor(this.gone / this.stride); this.gone += d; this.foot = Math.floor(this.gone / this.stride) !== was; this.moving += ((dt > 0 ? Math.min(1, d / dt / this.speed) : 0) - this.moving) * (1 - Math.exp(-dt * 7)); return this; }
  push(c) { const p = this.p, r = this.r; if (c.length === 3) { const dx = p[0] - c[0], dz = p[1] - c[1], d = Math.hypot(dx, dz) || 1e-6, m = c[2] + r; if (d < m) { p[0] = c[0] + dx / d * m; p[1] = c[1] + dz / d * m; } } else { const [a, b, x, z] = c; if (p[0] > a - r && p[0] < x + r && p[1] > b - r && p[1] < z + r) { const q = [p[0] - a + r, x + r - p[0], p[1] - b + r, z + r - p[1]], i = q.indexOf(Math.min(...q)); if (i === 0) p[0] = a - r; else if (i === 1) p[0] = x + r; else if (i === 2) p[1] = b - r; else p[1] = z + r; } } }
  // a gentle nod with each step. None if they asked for less motion
  bob(calm) { return calm ? 0 : Math.abs(Math.sin(this.gone / this.stride * Math.PI)) * .035 * this.moving; }
  eyes(cam, h = 1.6, calm) { const [fx, fz] = this.f, c = Math.cos(this.tilt); cam.position.set(this.p[0], h + this.bob(calm), this.p[1]); cam.up.set(0, 1, 0); cam.lookAt(this.p[0] + fx * c, cam.position.y + Math.sin(this.tilt), this.p[1] + fz * c); }
}
// the thumb ring on phones, and a small drawing of the keys everywhere else. It goes away once they've got the idea
export class Cue {
  constructor(el, stick, input) { this.el = el; this.st = stick; this.input = input; this.t = 0; this.on = null; const K = stick.firstElementChild, R = 44; let id = null, cx = 0, cy = 0;
    const mv = e => { if (e.pointerId !== id) return; let x = (e.clientX - cx) / R, y = (e.clientY - cy) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } input.stick = { x, y: -y, run: l > 1.45 }; input.idle = 0; input.touched = true; K.style.transform = `translate(${x * R}px,${y * R}px)`; };
    stick.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; const b = stick.getBoundingClientRect(); cx = b.left + b.width / 2; cy = b.top + b.height / 2; try { stick.setPointerCapture(id); } catch { } stick.classList.add('down'); mv(e); }); stick.addEventListener('pointermove', mv);
    for (const n of ['pointerup', 'pointercancel']) stick.addEventListener(n, e => { if (e.pointerId !== id) return; id = null; input.stick = null; K.style.transform = ''; stick.classList.remove('down'); }); stick.addEventListener('contextmenu', e => e.preventDefault()); }
  enter(r) { const f = this.on = r.feet || null, c = document.body.classList; c.toggle('legs', !!f); this.input.legs = !!f; this.input.stick = null; this.el.classList.remove('up'); this.st.classList.remove('used'); this.t = 0; this.used = 0; if (!f) return; const w = f.word || 'Walk'; this.el.querySelector('.go').textContent = w; this.st.lastElementChild.textContent = w.toLowerCase(); const l = this.el.querySelector('.see'); l.textContent = f.look || ''; l.parentNode.hidden = !f.look; }
  step(dt, s, busy) { if (!this.on) return; this.t += dt; if (Math.hypot(s.go.x, s.go.y) > .3) this.used += dt; const done = this.used > 1.2; if (done) this.st.classList.add('used'); this.el.classList.toggle('up', !busy && !done && this.t > 2.2 && this.t < 16); }
}
