// Leonardo's flapping machine, joint by joint. The ones its shadow belongs to are in contraptions.js.
import * as THREE from './lib/three.module.js';
import { Build, V, curve, rnd } from './build.js';
const mir = p => V(-p.x, p.y, p.z);
// how much bigger the man is than the wings would like
const BIG = 1.5, UP = new THREE.Matrix4().makeScale(BIG, BIG, BIG), OUT = [.68 * (BIG - 1), .64 * (BIG - 1), -.32 * (BIG - 1)];
const grow = b => { for (let i = 0; i < b.p.length; i++) b.p[i] *= BIG; };
export function ornithopter(art) {
  let b = new Build(); const body = b;
  // keel board and frame
  b.as(1).box(V(0, 0, .1), V(.62, .07, 3.0), 1);
  for (const s of [-1, 1]) { b.as(1).tube(curve([V(s * .10, .04, -2.5), V(s * .46, .02, -1.5), V(s * .54, .02, 0), V(s * .46, .03, 1.6), V(s * .12, .16, 2.7)], 26), t => .055 - .012 * Math.abs(t - .5), { lump: .16 }); b.as(1).tube(curve([V(s * .06, .16, -2.62), V(s * .5, .62, -1.2), V(s * .56, .78, 0), V(s * .42, .55, 1.5), V(s * .08, .2, 2.7)], 26), .038, { lump: .16 }); }
  for (const z of [-1.7, -.95, .5, 1.45]) { const w = .50 - Math.abs(z) * .05, h = .74 - Math.abs(z + .1) * .12; b.as(1).tube(curve([V(-w, 0, z), V(-w * 1.05, h * .7, z), V(-w * .5, h * 1.22, z), V(0, h * 1.36, z), V(w * .5, h * 1.22, z), V(w * 1.05, h * .7, z), V(w, 0, z)], 24), .036, { lump: .12 }); for (const s of [-1, 1]) { b.lash(V(s * w, .03, z), V(0, 0, 1), .075, 5, .018); b.lash(V(s * w * 1.03, h * .72, z), V(0, .3, 1), .055, 4, .015); } }
  for (let i = 0; i < 7; i++) b.as(1).rod(V(-.46, -.02, -1.25 + i * .42), V(.46, -.02, -1.25 + i * .42), .024, { lump: .2 });
  // mast yoke that carries the wings
  b.as(1).tube(curve([V(-.72, .62, -.32), V(-.4, .98, -.32), V(0, 1.10, -.32), V(.4, .98, -.32), V(.72, .62, -.32)], 18), .062, { lump: .1 });
  for (const s of [-1, 1]) { b.as(1).rod(V(s * .52, .02, -.32), V(s * .66, .68, -.32), .055, { lump: .12 }); b.pulley(V(s * .50, 1.10, -.18), V(0, .15, 1), .15); b.pulley(V(s * .60, .30, .55), V(1, 0, .1), .13); b.pulley(V(s * .30, 1.05, -.50), V(0, 0, 1), .10); b.as(4).geo(new THREE.CylinderGeometry(.05, .05, .46, 10), new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(s * .68, .64, -.32), 4); }
  // rudder, ladder legs, stirrups
  for (const s of [-1, 1]) { b.as(1).rod(V(s * .30, 0, -.9), V(s * .42, -1.05, -1.15), .035, { lump: .15 }); b.as(1).rod(V(s * .30, 0, .9), V(s * .42, -1.05, 1.1), .035, { lump: .15 }); b.as(1).tube(curve([V(s * .42, -1.0, -1.7), V(s * .42, -1.08, -1.1), V(s * .42, -1.08, 1.1), V(s * .42, -.98, 1.7)], 18), .034, { lump: .1 }); }
  for (let i = 1; i < 4; i++) { b.as(1).rod(V(-.38, -.27 * i, -.96 - .06 * i), V(.38, -.27 * i, -.96 - .06 * i), .022); b.as(1).rod(V(-.38, -.27 * i, .95 + .05 * i), V(.38, -.27 * i, .95 + .05 * i), .022); }
  // tail: a fan of ribs with cloth between
  const tt = []; for (let i = 0; i <= 6; i++) { const a = (i / 6 - .5) * 1.5; tt.push(V(Math.sin(a) * 1.75, .30 + .10 * Math.cos(a * 2.), 2.65 + Math.cos(a) * 2.05)); }
  const root = V(0, .18, 2.6);
  tt.forEach((e, i) => { b.as(1).rod(root, e, .032, { taper: .6, lump: .15, bow: V(0, .10, 0), n: 8 }); });
  for (let i = 0; i < 6; i++) b.as(2).sheet((u, w) => { const e = tt[i].clone().lerp(tt[i + 1], u), sc = 1 - .13 * 4 * u * (1 - u) * w; const p = root.clone().lerp(e, (.08 + .90 * w) * sc); p.y += .10 * 4 * w * (1 - w) + .05 * Math.sin(u * Math.PI) * w; return p; }, 8, 12);
  // the pilot, prone, hands on the cranks, boots in the stirrups
  b.sculpt(art, 'pilot', null, 33, p => { const z = p.z, ax = Math.abs(p.x); if (z > 1.50) return .34; if (z > .47) return .93; if (ax > .24 && z < -1.40) return .95; if (ax > .20 && z < -.70) return z < -1.06 ? .90 : .62; if (z < -.93) return p.y > .665 ? .30 : .97; return z > .08 && z < .16 ? .25 : .56; });
  for (const s of [-1, 1]) { b.as(1).rod(V(s * .36, .05, -1.55), V(s * .36, .66, -1.55), .025); b.as(3).tube(curve([V(s * .16, .18, 1.95), V(s * .4, .3, 1.4), V(s * .60, .30, .60)], 14), .016, { seg: 5 }); }
  grow(b); b = new Build(); b.part = body.part + 1;
  // wings
  for (const s of [1, -1]) {
    const m = p => { const q = p.clone(); q.x += OUT[0]; q.y += OUT[1]; q.z += OUT[2]; return s > 0 ? q : mir(q); };
    const sh = V(.68, .64, -.32), el = V(2.35, .90, -1.08), wr = V(4.15, .86, -.98), tip = V(7.5, .42, .95);
    const spar = curve([sh, V(1.5, .80, -.80), el, V(3.2, .93, -1.14), wr, V(5.6, .74, -.52), V(6.8, .54, .28), tip].map(m), 60);
    b.as(1).tube(spar, t => .078 * (1 - .80 * t) + .008, { lump: .14, seg: 9 });
    // a second, thinner batten sprung under the first
    b.as(1).tube(curve([V(.70, .44, -.26), V(2.3, .66, -.92), V(4.1, .68, -.86)].map(m), 24), .034, { lump: .15 });
    for (const [c, r] of [[el, .10], [wr, .085]]) { b.as(4).geo(new THREE.CylinderGeometry(r * .5, r * .5, .34, 10), new THREE.Matrix4().makeTranslation(m(c).x, m(c).y - .06, m(c).z), 4); for (const d of [-.2, .2]) b.lash(m(c.clone().add(V(d, 0, 0))), V(1, 0, s * .15), r * .86, 6, .017); b.pulley(m(c.clone().add(V(0, .20, .06))), V(0, 0, 1), .105); }
    for (const t of [.12, .22, .33, .43, .62, .74, .85]) { const c = spar[Math.round(t * 60)]; b.lash(c, spar[Math.round(t * 60) + 1].clone().sub(c), .066 * (1 - .75 * t) + .018, 4, .012); }
    // finger ribs: each a bent stick from the spar to the trailing edge
    const F = [[V(1.05, .72, -.52), V(1.02, .46, 2.55)], [V(1.75, .84, -.90), V(2.12, .42, 3.05)], [el, V(3.28, .36, 3.45)], [V(3.25, .92, -1.12), V(4.42, .32, 3.40)], [wr, V(5.52, .30, 2.95)], [wr.clone().add(V(.35, 0, .10)), V(6.48, .32, 2.10)], [tip.clone().add(V(-.4, .02, -.2)), tip]];
    const rib = (i, t) => { const [a, c] = F[i]; const p = a.clone().lerp(c, t); p.y += .30 * 4 * t * (1 - t) * (1 - .25 * i / 6) * (i < 6 ? 1 : .05); p.x += .16 * 4 * t * (1 - t) * (i / 6); return p; };
    F.forEach((f, i) => { if (i === 6) return; const P2 = []; for (let j = 0; j <= 18; j++) P2.push(m(rib(i, j / 18 * 1.02))); b.as(1).tube(P2, t => .040 * (1 - .66 * t), { lump: .18, seg: 7 }); for (const t of [.06, .34, .63, .90]) { const c = P2[Math.round(t * 18)]; b.lash(c, P2[Math.min(18, Math.round(t * 18) + 1)].clone().sub(c), .030 * (1 - .5 * t) + .012, 3, .010); } });
    // cloth, one panel between each pair of ribs, scalloped behind and swelling in the middle
    for (let i = 0; i < 6; i++) { b.w = i + (s > 0 ? 6 : 0); b.as(2).sheet((u, w) => { const t = w * (1 - .155 * 4 * u * (1 - u)); const p = rib(i, t * .985).lerp(rib(i + 1, t * .985), u); p.y -= .020 + .10 * 4 * u * (1 - u) * Math.sin(w * 2.4); return m(p); }, 14, 22, { billow: (u, w) => 4 * u * (1 - u) * Math.sin(Math.min(1, w * 1.05) * Math.PI * .72) }); b.w = 0; }
    // rigging
    const rope = (pts, r = .013) => b.as(3).tube(curve(pts.map(m), 20), r, { seg: 5 });
    rope([V(.41, 1.54, -.11), V(1.5, 1.32, -.6), el.clone().add(V(0, .28, .06))]); rope([el.clone().add(V(0, .28, .06)), V(3.2, 1.22, -1.0), wr.clone().add(V(0, .28, .06))]); rope([wr.clone().add(V(0, .28, .06)), V(5.4, .98, -.3), V(6.5, .62, .15)]);
    rope([V(.56, .13, .985), V(1.4, .30, .1), el.clone().add(V(0, -.16, .1))]); rope([V(.56, .05, .985), V(2.0, .34, .6), rib(2, .5)]); rope([V(.56, .23, .985), V(2.4, .60, .2), rib(4, .42)]);
  }
  const n = body.count; body.p.push(...b.p); body.n.push(...b.n); body.t.push(...b.t); body.k.push(...b.k); for (const i of b.i) body.i.push(i + n); return body.done();
}
