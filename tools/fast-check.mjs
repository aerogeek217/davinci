// Is js/rooms/fast.js right about what you'd see at nearly the speed of light? Checks its sums against the ones in the books.
// node tools/fast-check.mjs
import * as THREE from '../js/lib/three.module.js';
import { C, gam, seem, unseem, doppler, late, way, ahead, LAP } from '../js/rooms/fast.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z); let bad = 0, n = 0, seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, vec = r => { const z = rnd() * 2 - 1, a = rnd() * 6.283185307, s = Math.sqrt(1 - z * z); return V(s * Math.cos(a), s * Math.sin(a), z).multiplyScalar(r); };
const worst = {}, near = (name, a, b, tol = 1e-9) => { const e = Math.abs(a - b) / Math.max(1, Math.abs(b)); n++; worst[name] = Math.max(worst[name] || 0, e); if (!(e < tol)) { bad++; if (bad < 12) console.log('WRONG', name, a, 'should be', b); } };
// a Lorentz transform straight out of the book: what somebody going at b along v calls the place and time (x, t)
const boost = (x, t, v, b) => { const g = 1 / Math.sqrt(1 - b * b), s = x.dot(v); return [x.clone().addScaledVector(v, (g - 1) * s - g * b * t), g * (t - b * s)]; };
near('eleven miles an hour, in metres a second', C, 11 * 1609.344 / 3600);
for (let i = 0; i < 20000; i++) {
  const v = vec(1), b = rnd() * .998, q = vec(.3 + rnd() * 80), r = q.length(), g = gam(b);
  // light reaching the eye now, from q away, set off r ago. Ask the book where and when that was for the rider
  const [x, t] = boost(q, -r, v, b), p = seem(q, v, b); near('where it seems to be', p.distanceTo(x), 0, 1e-8 * r * g); near('and that far off as light goes', p.length(), -t, 1e-9);
  // aberration: cos A = (cos a + b) / (1 + b cos a), Einstein 1905 section 7, with the angles measured from dead ahead
  const ca = q.dot(v) / r; near('aberration', p.dot(v) / p.length(), (ca + b) / (1 + b * ca), 1e-9);
  // the shift, from the time between two flashes. The source stays put. The rider doesn't
  const D = doppler(q, v, b); near('shift, still things', D, g * (1 + b * ca), 1e-12); near('things seem as many times further off as their light is quickened', p.length() / r, D, 1e-9);
  near('there and back', unseem(p, v, b).distanceTo(q), 0, 1e-7 * r * g * g);
  // something that moves. Find when its light left by walking back a step at a time, and see if the short way agrees
  const u = vec(rnd() * .97), s = late(q, u); near('light left when it should', q.clone().addScaledVector(u, s).length(), -s, 1e-9); let lo = -4000, hi = 0; for (let k = 0; k < 90; k++) { const m = (lo + hi) / 2; q.clone().addScaledVector(u, m).length() > -m ? hi = m : lo = m; } near('and by trying every time', s, (lo + hi) / 2, 1e-6);
  // its shift, out of flashes: two flashes dT apart by its clock, seen by the rider's clock. Small dT, so this one's only near
  const e = q.clone().addScaledVector(u, s), dt = 1e-6, gu = gam(u.length()), seenAt = k => { const T0 = s + gu * k, X = q.clone().addScaledVector(u, T0); let T = T0 + X.length(); for (let j = 0; j < 200; j++) { const N = T0 + X.distanceTo(v.clone().multiplyScalar(b * T)); if (Math.abs(N - T) < 1e-15) break; T = N; } return T / g; };
  if (b < .9 && r < 30) near('shift, moving things, by counting', dt * 200 / (seenAt(dt * 100) - seenAt(-dt * 100)), doppler(e, v, b, u), 2e-4);
  // a stick going by at u is shorter by the root of 1 - uu: both ends at the same town moment
  const L = 2.36, [a0] = boost(V(0, 0, 0), 0, V(0, 0, 1), b), z1 = L / g, [a1] = boost(V(0, 0, z1), 0, V(0, 0, 1), b); near('short dogs', a1.z - a0.z, L, 1e-9);
}
// two that go together see no change in each other
for (let i = 0; i < 2000; i++) { const v = vec(1), b = rnd() * .99, u = v.clone().multiplyScalar(b), q = vec(4), s = late(q, u); near('riding along together', doppler(q.clone().addScaledVector(u, s), v, b, u), 1, 1e-9); }
// the morning goes away from you at the same speed however hard you pedal. You see its edge where light from it has just come back: half the speed of light, by your clock and your ruler
for (const b of [0, .3, .8, .97]) { const v = V(1, 0, 0), at = tau => { const T = tau * gam(b), X = b * T, x = (T + X) / 2 + .5; return seem(V(x - X, 0, 0), v, b).length(); }; near('nobody catches the morning', (at(30) - at(20)) / 10, .5, 1e-9); }
// and the road really joins up
near('the road joins up', way(LAP - 1e-7).distanceTo(way(0)), 0, 1e-6); near('and faces the right way', ahead(LAP - 1e-7).dot(ahead(0)), 1, 1e-6);
for (const k in worst) console.log(worst[k].toExponential(1).padStart(9), ' ', k); console.log(bad ? `${bad} wrong out of ${n}` : `all ${n} right`); process.exit(bad ? 1 : 0);
