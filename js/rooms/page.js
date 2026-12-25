// Where it starts: a sketch on a desk. Then the sketch gets up, and you get small.
import * as THREE from '../lib/three.module.js';
import { Build, V, rnd, curve, stand } from '../build.js';
import { candle, at, mat } from '../kit.js';
import { book, skullCandle, quill, inkwell, compass, mirrorFrame, mirrorGlass, solid, gear, airscrew, parachute } from '../props.js';
export const info = { lights: 6, morph: 1 };
const PW = 162, PH = 114, E = (x, y, z) => new THREE.Euler(x, y, z);
const lie = (x, z) => { const e = Math.max(0, Math.hypot(Math.max(0, x - 44), Math.max(0, z - 20)) - 18), k = Math.max(0, Math.hypot(Math.min(0, x + 50), Math.min(0, z + 32)) - 18); return .22 * Math.sin(x * .085) * Math.sin(z * .07) + e * e * .0075 + k * k * .0055; };
const CAND = [[-96, -52, 30, 7.6], [118, -96, 46, 7], [134, -70, 34, 6], [98, -112, 24, 6.4]];
export function geo(art, Q) {
  const G = {}, q = Q.tri; { const b = new Build(); b.as(6).sheet((a, c) => { const x = (a - .5) * PW, z = (c - .5) * PH; return V(x + .3 * Math.sin(z * .33 + x), lie(x, z), z); }, Math.round(110 * q), Math.round(90 * q)); for (let i = 1; i < b.t.length; i += 2) b.t[i] = 1 - b.t[i]; G.page = b.done(); }
  { const b = new Build(); b.as(20).sheet((a, c) => V((a - .5) * 2600, -3.2, (c - .5) * 2000), 4, 4); // loose sheets, and the drawing underneath the drawing
    G.table = b.done(); }
  const b = new Build(), f = new Build(), tips = [];
  CAND.forEach(([x, z, h, r], i) => { tips.push(candle(b, f, x, -1.6, z, h, r, { seg: Q.low ? 48 : 96, rows: Q.low ? 40 : 90 })); b.lathe([[0, -3.2], [2.3 * r, -3.2], [2.6 * r, -1.8], [2.66 * r, .6], [2.45 * r, .5], [2.1 * r, -1.4], [1.2 * r, -1.1], [1.12 * r, 3], [1.0 * r, 3]], 64, at(x, 0, z), 4); b.geo(new THREE.TorusGeometry(.72 * r, .15 * r, 10, 30), mat(V(x - 3.1 * r, -1.2, z), E(.2, 0, 0)), 4); });
  book(b, at(122, -3.2, 34, .12), 96, 13, 70); book(b, at(118, 9.8, 30, -.10), 84, 9, 62); book(b, at(124, 18.8, 36, .30), 70, 11, 52); book(b, at(-128, -3.2, 40, 2.7), 80, 12, 60);
  tips.push(skullCandle(b, f, art, -124, 8.8, 38, 13, 1.25)); inkwell(b, 62, -3.2, -84, 15); quill(b, V(58, 14, -84), V(4, 96, -104), 11); compass(b, -14, -3.0, -92, 66, 22, .18);
  solid(b, at(-60, 14.4, 96, .4), 3, 18, 1.5); solid(b, mat(V(36, 9.6, 92), E(.55, .3, .1)), 1, 13, 1.3); G.things = b.done(); G.flames = f.done();
  for (const [k, fn] of [['screw', b => airscrew(b, at(0, 0, 0, 0, 2.2))], ['chute', b => parachute(b, at(0, 13, 0, .5, 1.7))], ['gears', b => { gear(b, mat(V(0, 8, 0), E(0, .1, 0)), 7.6, 18, 1.5); gear(b, mat(V(11.4, 11.5, -.1), E(0, .1, .12)), 4.6, 11, 1.4); gear(b, mat(V(-10.2, 13.6, .1), E(0, .1, .2)), 4.0, 10, 1.4); for (const [x, y] of [[0, 8], [11.4, 11.5], [-10.2, 13.6]]) { b.as(1).rod(V(x, y, -4), V(x, y, 4), .5); for (const s of [-1, 1]) b.rod(V(x, y, s * 3.6), V(x + s * 1.5, 0, s * 3.8), .42, { lump: .1 }); } }], ['star', b => { solid(b, at(0, 11, 0, .3), 2, 9, 1.0); b.as(3).rod(V(0, 20, 0), V(0, 34, 0), .12); }]]) { const c = new Build(); fn(c); G[k] = c.done(); }
  { const c = new Build(); mirrorFrame(c, 11); G.frame = c.done(); const d = new Build(); mirrorGlass(d, 11.2); G.glass = d.done(); }
  G.tips = { list: tips.map(p => p.toArray()) }; return G;
}
// The manuscript. Red: ink. Green: age. Blue: when each stroke was written.
function manuscript() {
  const c = document.createElement('canvas'); c.width = 2816; c.height = 1984; const x = c.getContext('2d'); x.fillStyle = '#ff0'; x.fillStyle = 'rgb(255,255,0)'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'multiply'; for (let i = 0; i < 30; i++) { const a = rnd(i) * c.width, b = rnd(i + 40) * c.height, r = 30 + rnd(i + 80) * 260, g = x.createRadialGradient(a, b, r * .2, a, b, r); g.addColorStop(0, `rgb(255,${190 + rnd(i + 9) * 50 | 0},255)`); g.addColorStop(.9, `rgb(255,${205 + rnd(i + 5) * 40 | 0},255)`); g.addColorStop(1, '#fff'); x.fillStyle = g; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } x.globalCompositeOperation = 'source-over';
  // drawing over the stains would lose them, so ink goes on in two passes: red down, blue up
  const pen = (t, fn) => { const T = Math.round(t * 250); x.globalCompositeOperation = 'multiply'; x.fillStyle = x.strokeStyle = 'rgb(38,255,255)'; fn(); x.globalCompositeOperation = 'lighter'; x.fillStyle = x.strokeStyle = `rgb(0,0,${T})`; fn(); };
  const L = ["Piglierà il primo volo il grande uccello", "sopra del dosso del suo magno Cecero,", "empiendo l'universo di stupore,", "empiendo di sua fama tutte le scritture,", "e gloria eterna al nido dove nacque.", "", "L'uccello è strumento operante", "per legge matematica, il quale strumento", "è in potestà dell'omo poterlo fare", "con tutti li sua moti."];
  const wr = (tt, X, Y, s, t0, t1) => tt.forEach((l, i) => pen(t0 + (t1 - t0) * i / tt.length, () => { x.save(); x.translate(c.width, 0); x.scale(-1, 1); x.font = `${s}px Meddon`; x.fillText(l, X + rnd(i + Y) * 14, Y + i * s * 1.62); x.restore(); }));
  wr(L, 150, 210, 40, .02, .55); wr(["dell'ombra"], 1970, 260, 62, .5, .6); wr(L.slice(6), 1960, 1540, 33, .55, .85); wr(L.slice(0, 5), 170, 1560, 33, .6, .95); wr(["l'ala", "a b c", "k"], 2360, 1330, 42, .4, .5);
  const cx = c.width / 2, cy = c.height / 2; x.lineWidth = 2.2; [330, 480, 486, 700, 820].forEach((r, i) => { for (let k = 0; k < 24; k++) pen(.02 + i * .05 + k / 24 * .10, () => { x.beginPath(); x.arc(cx, cy, r, k * .2618 - .01, k * .2618 + .2718); x.globalAlpha = .55; x.stroke(); x.globalAlpha = 1; }); }); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 8; pen(.1 + i * .03, () => { x.globalAlpha = .5; x.beginPath(); x.moveTo(cx - Math.cos(a) * 1130, cy - Math.sin(a) * 900); x.lineTo(cx + Math.cos(a) * 1130, cy + Math.sin(a) * 900); x.stroke(); x.globalAlpha = 1; }); } for (let i = 0; i < 72; i++) pen(.3 + i / 72 * .2, () => { const a = i * Math.PI / 36, k = i % 6 ? 836 : 856; x.beginPath(); x.moveTo(cx + Math.cos(a) * 820, cy + Math.sin(a) * 820); x.lineTo(cx + Math.cos(a) * k, cy + Math.sin(a) * k); x.stroke(); });
  x.lineWidth = 3.4; for (let k = 0; k < 7; k++) pen(.6 + k * .04, () => { const X = 420 + k * 95, Y = 300 + Math.sin(k * 2) * 40; x.beginPath(); x.moveTo(X - 40, Y - 14); x.quadraticCurveTo(X - 14, Y - 34, X, Y); x.quadraticCurveTo(X + 16, Y - 30, X + 44, Y - 6); x.stroke(); });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; return t; }
let page = null;
export function make(C, R, G) {
  const { U, u, hero } = C; page ||= manuscript(); const S = R.scene, tips = G.tips.list.map(a => V(...a)); const desk = new THREE.Group(); S.add(desk);
  R.add(G.page, { kinds: [6], id: 3 }, 0, desk); R.add(G.table, { kinds: [20], tile: [54, 0], id: 9 }, 0, desk); R.add(G.things, { kinds: [1, 2, 4, 5, 7, 18, 21] }, 0, desk); R.add(G.flames, { kinds: [12], vobj: `float fh=uv.y;p.x+=fh*fh*(sin(uTime*7.+aK.y)*1.2+sin(uTime*13.1)*.6);p.z+=fh*fh*sin(uTime*9.+aK.y*2.)*.9;` }, 1, desk);
  // drawings that stand up when your shadow goes over them
  const pop = [['screw', -46, -22, .5], ['chute', 50, 22, 0], ['gears', 34, -34, -.3], ['star', -40, 34, 0]].map(([k, x, z, ry], i) => { const m = { value: new THREE.Vector4(0, 1, 0, 0) }; const o = R.add(G[k], { kinds: [1, 2, 3, 4, 33], MORPH: 1, uniforms: { uMorph: m }, id: 20 + i }, 0, desk); o.position.set(x, 0, z); o.rotation.y = ry; return { o, m, x, z, k, v: 0 }; });
  const mir = new THREE.Group(); mir.position.set(-46, 34, -112); mir.rotation.y = .35; R.add(G.frame, { kinds: [31], id: 60 }, 0, mir); R.add(G.glass, { kinds: [30], id: 61 }, 1, mir); S.add(mir);
  // strands of wet ink that don't want to let go
  const strands = new THREE.Group(); S.add(strands); let st = null; const D = V(), sh = V(); let up = 0, grown = 0, T = 0;
  const seeds = Array.from({ length: 16 }, (_, i) => V((i % 2 ? 1 : -1) * (1.2 + (i >> 1) * .72), .5, [2.4, -.9][(i >> 1) % 2] + rnd(i + 50) * .6)), foot = seeds.map((p, i) => V(p.x + (rnd(i + 9) - .5) * .6, .05, p.z + (rnd(i + 3) - .5) * .5));
  const ropes = seeds.map((_, i) => { const g = new THREE.CylinderGeometry(1, 1, 1, 7, 14, true).translate(0, .5, 0); const n = g.attributes.position.count; g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(n * 4), 4)); return R.add(g, { kinds: [21], kind: 21, noShadow: 1, vobj: `float t_=p.y;float w_=${(.05).toFixed(3)}*(.25+pow(abs(t_-.5)*2.,3.)*1.6);p.xz*=w_;p.x+=sin(t_*9.+uId)*.04;` }, 1, strands); });
  const fresh = { p: false };
  return {
    reach: 170, ghost: 'bleriot', level: 1, g: 7, cruise: 13, shadeFrom: (h, o) => o.copy(R.L[0].p), cages: [V(-14, 24, -92), V(120, 44, 32), V(-96, 52, -52)], cam: { d: 15, h: 5.2, ahead: 9, fov: 52 }, mirror: { p: mir.position, q: mir.quaternion, r: 11 },
    enter(first) { U.uPage.value = page; fresh.p = first; up = first ? 0 : 1; grown = first ? 0 : 1; T = 0; this.hold = first; for (const p of pop) p.v = 0; if (first) { hero.place(V(0, .05, 2), V(0, .05, -10)); U.uMorph.value.set(20, 28, 1, 0); U.uRoomU.value.set(0, 0, 0, 0); } else hero.place(V(-10, 40, 60), V(0, 22, -20)); strands.visible = first; u.uFogC.value.set(.02, .012, .008); u.uFog.value = .0009; u.uSky.value.set(.40, 1.75, .18); u.uSkyH.value = .8; U.uAmb.value = .13; u.uWob.value = 1.6; },
    up: (p, o) => o.set(0, 1, 0),
    surface(p) { if (T < 14 && fresh.p) return 9; const on = Math.abs(p.x) < PW / 2 && Math.abs(p.z) < PH / 2 ? lie(p.x, p.z) : -3.2; return p.y - on; },
    path(w) { const a = w * .16; return D.set(Math.sin(a) * 78, 26 + 12 * Math.sin(a * 2.3), -18 + Math.cos(a * .8) * 74); },
    step(dt, h, t) {
      T = t; const s = R.t;
      if (fresh.p) { // the first ten seconds
        const w = Math.min(1, s / 3.4); U.uRoomU.value.x = w; U.uRoomU.value.y = Math.min(1, s / 3.0); const k = Math.max(0, s - 3.3); const sw = k * 9; U.uMorph.value.set(9.5 - sw, 9.5 - sw + 9, 1, 0); up = Math.min(1, Math.max(0, (k - .55) / 3.6)); const e = up * up * (3 - 2 * up);
        if (up < 1) { h.p.set(0, .05 + e * 5.2 + .12 * Math.sin(s * 1.7) * e, 2 - e * e * 5); const ro = E(.20 * Math.sin(up * Math.PI), 0, .26 * Math.sin(up * Math.PI * 1.0)); h.q.setFromEuler(new THREE.Euler(0, 0, 0)); h.axes(); h.vis.setFromEuler(ro); h.amp = .05 + .30 * e; h.phase = 1.2 + s * (1.2 + e * 3); h.speed = 4 + 9 * e; }
        this.hold = up < 1; grown = Math.min(1, Math.max(0, (k - 2.6) / 6.5)); if (up >= 1 && !this.freed) { this.freed = true; C.onAir?.(); } }
      if (R.shade) { const k = fresh.p ? Math.min(1, Math.max(0, (up - .06) * 1.7)) : 1; R.shade.visible = k > 0; R.shade.scale.setScalar((.45 + .55 * k) * .95); }
      const g = grown * grown * (3 - 2 * grown), sc = 1 / 6 + (1 - 1 / 6) * g; desk.scale.setScalar(sc); mir.visible = g > .5; mir.scale.setScalar(g);
      strands.visible = fresh.p && up > 0 && up < .98; if (strands.visible) ropes.forEach((m, i) => { D.copy(seeds[i]).applyQuaternion(h.vis).add(h.p); sh.copy(foot[i]).add(V(0, 0, 2)); const hang = Math.max(0, 1 - up * 1.1 - .25 * rnd(i)); m.position.copy(sh); const L = D.distanceTo(sh); m.quaternion.setFromUnitVectors(V(0, 1, 0), D.sub(sh).normalize()); m.scale.set(hang * 1.4, Math.max(.01, L), hang * 1.4); m.visible = hang > .02; });
      // your shadow walks across the page ahead of you, waking things
      const H = Math.max(2, h.p.y), lead = Math.min(1, s / 8) * .55; sh.set(h.p.x + h.f.x * H * lead + 2, 0, h.p.z + h.f.z * H * lead + 1); for (const p of pop) { const d = Math.hypot(p.x * sc - sh.x, p.z * sc - sh.z); const near = g > .8 && d < 17 ? 1 : 0; if (near && !p.woke) { p.woke = 1; C.sound.pop?.(); C.onPop?.(p.k); } p.v = p.woke ? Math.min(1, p.v + dt * .55) : 0; const e = p.v; p.m.value.set(0, 1, 0, e < 1 ? 1 - Math.pow(1 - e, 3) * Math.cos(e * 9) : 1); if (p.k === 'screw') { p.o.rotation.y += dt * p.v * 1.4; p.o.position.y = p.v * (3 + 2 * Math.sin(t * .8)) + Math.max(0, p.v - .98) * 0; } if (p.k === 'chute') p.o.position.y = p.v * (4 + 2 * Math.sin(t * .7)); if (p.k === 'star') p.o.rotation.y += dt * p.v * .3; }
      if (h.p.y > 105) h.w.y -= dt * 40; const far = Math.hypot(h.p.x, h.p.z); if (far > 210) { h.w.x -= h.p.x / far * dt * (far - 210) * 2; h.w.z -= h.p.z / far * dt * (far - 210) * 2; }
      const fl = i => 1 + .10 * Math.sin(t * 11 + i * 5) + .08 * Math.sin(t * 17.3 + i) * Math.sin(t * 3.1); const e = Math.min(1, s / 6), lp = V(h.p.x - h.f.x * H * lead * 2.4 - 6 - 6 * (1 - e), h.p.y + 34 + H * .7, h.p.z - h.f.z * H * lead * 2.4 - 9 - 4 * (1 - e)); R.light(0, lp, [1, .78, .50], 5.0, 26 + H * .35, 0);
      tips.forEach((p, i) => R.light(i + 1, D.copy(p).multiplyScalar(sc), [1, .70, .36], (i ? 2.0 : 2.3) * fl(i), (i ? 22 : 30) * sc)); },
    shadow: h => ({ at: sh, fov: 84, near: 4 }),
    eye(cam, dt) { if (!fresh.p) return; const k = Math.min(1, Math.max(0, (R.t - 3.9) / 4.6)), e = 1 - k * k * (3 - 2 * k); if (e <= 0) return; const port = Math.max(1, .95 / cam.aspect); const p = V(1.0, 25 * port, 7.5), q0 = cam.quaternion.clone(), p0 = cam.position.clone(); cam.position.copy(p); cam.up.set(0, 1, 0); cam.lookAt(.2, 0, 1.4); cam.fov = 42 + (cam.fov - 42) * (1 - e); cam.quaternion.slerp(q0, 1 - e); cam.position.lerp(p0, 1 - e); },
  };
}
