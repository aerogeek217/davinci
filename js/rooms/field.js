// Don't Touch the Painting. A gallery late in the day: five rooms, four pictures, and a guard who's nodded off.
// Walk about. Then stop in front of something, and stopping is what does it.
// The paint's real paint: every coat is a pigment that soaks up some of the light and throws some back (Kubelka and Munk did the sum in 1931),
// laid thinly over white, so light goes in, comes back up through all of it and brings the colour along.
// A film like that and a fog are the same sum. So the picture on the wall and the weather inside it are the same pigments,
// and all that happens when you stand still is that the gaps between the coats open.
// The other true thing: keep your eyes still in a dim room and soft edges fade, reds go black, and blues you couldn't see come up.
// The insides are one long floor. Walk toward the light and the red goes plum, the plum goes pale, the pale goes yellow and the yellow goes red.
// That's mixed the way paint is, by adding up what each one soaks up and what it throws back.
import * as THREE from '../lib/three.module.js';
import { Build, V, geometry } from '../build.js';
import { Walker } from '../feet.js';

const PI = Math.PI, { min, max, abs, sin, cos, exp, sqrt, floor, round, sign, hypot } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, near = a => Math.atan2(sin(a), cos(a)), wrap = (x, n) => x - n * round(x / n), ease = (dt, k) => 1 - exp(-dt * k);
const v2 = (x = 0, y = 0) => new THREE.Vector2(x, y), v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), v4 = (x = 0, y = 0, z = 0, w = 0) => new THREE.Vector4(x, y, z, w), F1 = x => { const s = String(x); return /[.e]/.test(s) ? s : s + '.'; };

// ---- the building, four units to the metre. x is east, z is south
const EYE = 7.2, D0 = 16, GROUND = 1.2, TALL = 6.4; // where the horizon is in every picture, how far back they were painted from, how high the ground is inside, and how high your eyes are out here
const ROOMS = [[-31, 31, 0, 64, 27], [-95, -35, 6, 64, 22], [35, 95, 6, 64, 22], [-95, 95, 68, 84, 20], [22, 52, 88, 112, 14]];
// the ways through. Which way you go, from and to, the middle, half how wide, how high, and the two rooms
const DOORS = [['x', -35, -31, 35, 6, 16, 1, 0], ['x', 31, 35, 35, 6, 16, 0, 2], ['z', 64, 68, 0, 6, 16, 0, 3], ['z', 64, 68, -65, 6, 16, 1, 3], ['z', 64, 68, 65, 6, 16, 2, 3], ['z', 84, 88, 29, 4.5, 12, 3, 4]];
const GLASS = [-80, -64, -48, -32, -16, 0, 16, 48, 64, 80], PANE = [3.7, 2.2, 16.6], SUN = v3(-.20, .213, 1).normalize(), OUT = [76, 3.6, 12.6]; // tall windows down the south side of the long room, and the door at the end of it
// the pictures: which wall, which way round, half how wide and from where to where (on the canvas), how big, which room. x: where each one stands on the long floor inside
const HUNG = [
  { at: [0, 0], th: 0, hw: 7, y: [1.4, 16.6], k: 1, room: 0, x: 0, bench: 24, label: [-9.5, 6.1] },
  { at: [95, 35], th: -PI / 2, hw: 5.7, y: [1.3, 16.9], k: 1, room: 2, x: 30, bench: 24, label: [-8.2, 6.1] },
  { at: [43, 112], th: PI, hw: 6.4, y: [1.6, 16.2], k: .30, room: 4, x: -24, bench: 15, label: [-3.6, 6.0] },
  { at: [-95, 35], th: PI / 2, hw: 8, y: [2.2, 15.6], k: 1, room: 1, x: 16, bench: 24, label: [-10.6, 6.1] },
].map(h => ({ ...h, c: cos(h.th), s: sin(h.th), W: h.hw * h.k, Y0: EYE + (h.y[0] - EYE) * h.k, Y1: EYE + (h.y[1] - EYE) * h.k }));
const OF = [0, 3, 1, -1, 2], LEAGUE = 150; // which picture's in which room, and how far it is from one colour to the next
const GUARD = [11.7, 3.7, -.42], KNOB = [0, 5.2], knobX = h => h.W + 2.15;
// out of a picture's corner of the world and back into the building
const into = (h, x, z) => { const a = x - h.at[0], b = z - h.at[1]; return [h.c * a - h.s * b, h.s * a + h.c * b]; }, outof = (h, x, z) => [h.c * x + h.s * z + h.at[0], -h.s * x + h.c * z + h.at[1]];
const roomAt = (x, z) => z > 86 ? 4 : z > 66 ? 3 : x < -33 ? 1 : x > 33 ? 2 : 0;

// ---- pigments. Two colours each: what a coat looks like over white, and over black
const lin = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(c => { c /= 255; return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); });
const pigment = ([w, b]) => { w = lin(w); b = lin(b); const K = [], S = []; for (let i = 0; i < 3; i++) { const Rw = clamp(w[i], .002, .985), Rb = clamp(min(b[i], Rw * .96), .0008, .97), a = .5 * (Rw + (Rb - Rw + 1) / Rb), q = sqrt(max(a * a - 1, 1e-6)), t = max((q * q - (a - Rw) * (a - 1)) / (q * (1 - Rw)), 1.0001), s = .5 * Math.log((1 + 1 / t) / (1 - 1 / t)) / q; S.push(s); K.push(s * (a - 1)); } return [v3(...K), v3(...S)]; };
const coat = (R, [K, S], x) => R.map((r, i) => { const k = K.getComponent(i), s = S.getComponent(i), a = 1 + k / s, b = sqrt(a * a - 1), e = exp(-2 * b * s * x), c = b * (1 + e) / max(1 - e, 1e-6); return x < 1e-4 ? r : (1 - r * (a - c)) / (a - r + c); });
// red, plum, pale, yellow. Ground (two coats), then the big block: what's under it, the coat you see, the glaze. Then the low one: what's hiding at the bottom, the coat, the glaze. The light between them. And the one nobody knows about
const PICTURES = [
  [[0xa85a90, 0x3c1c38], [0x784078, 0x24122c], [0xff8a68, 0xa84028], [0xff6a30, 0xb03808], [0xf23c3c, 0x7c1012], [0x3a70e8, 0x0c2070], [0x983060, 0x280a1c], [0x642460, 0x16061a], [0xffb890, 0xe88a68], [0x4a6cff, 0x0c1688]],
  [[0x7a3656, 0x260e1c], [0x54263e, 0x180812], [0x5c2440, 0x1a0812], [0x33202e, 0x0c0609], [0x26161e, 0x060305], [0x4a3c78, 0x100c20], [0x2c1a2c, 0x080408], [0x1e1420, 0x050305], [0x93405a, 0x381020], [0x3c5cd0, 0x0a1250]],
  [[0xd9d0c8, 0x9c938c], [0xc9c6ca, 0x8a8890], [0xf6ded4, 0xc8a89c], [0xf3efe8, 0xc4beb6], [0xe9dcd8, 0xaea09c], [0xc4ccdc, 0x8490a8], [0xd6dbe4, 0x98a0b0], [0xbcc2d4, 0x747c94], [0xffd9bc, 0xe0a880], [0xf6b4a0, 0xb87860]],
  [[0xf0a860, 0x9c5018], [0xe08838, 0x84380c], [0xffe88a, 0xd8a838], [0xffc834, 0xcc8408], [0xffa41c, 0xb05c04], [0xff7a4a, 0x982408], [0xf07428, 0x8c3006], [0xc84a20, 0x5c1408], [0xfff6c8, 0xf0d080], [0xff4630, 0xa01808]],
];
const WHITE = [.877, .806, .704];
// what the light's doing in each: how much there is everywhere, the wide band at the horizon, the thin one, and a glow higher up. Then how tall the band is, how thickly it's laid on, how wet the floor is, how bright
const LIGHT = [[.035, .44, .36, .20], [.012, .11, .16, .03], [.40, .22, .10, .05], [.13, .62, .46, .30]], HOW = [[.17, 1, 1, 1.25], [.12, 1.15, 1.25, .95], [.34, .42, .55, 1.12], [.26, .62, 1.1, 1.36]];

// ---- brushwork, made once: broad washes, the way an edge wanders, the way it breaks up, and dry bristle
const TS = 512;
function brushes() {
  let s = 41; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, N = TS * TS, G = () => sqrt(-2 * Math.log(R() + 1e-9)) * cos(2 * PI * R());
  const norm = a => { let m = 0, v = 0; for (const x of a) m += x; m /= N; for (const x of a) v += (x - m) ** 2; v = sqrt(v / N) || 1; for (let i = 0; i < N; i++) a[i] = (a[i] - m) / v; return a; };
  const fbm = (fx, fy, oct, gain = .55) => { const o = new Float32Array(N); let A = 1; for (let k = 0; k < oct; k++) { const nx = fx << k, ny = fy << k; if (nx > 200 || ny > 200) break; const g = Float32Array.from({ length: nx * ny }, G); for (let y = 0; y < TS; y++) { const v = y / TS * ny, j = floor(v), f = v - j, w = f * f * f * (f * (f * 6 - 15) + 10), a = (j % ny) * nx, b = ((j + 1) % ny) * nx; for (let x = 0; x < TS; x++) { const u = x / TS * nx, i = floor(u), e = u - i, q = e * e * e * (e * (e * 6 - 15) + 10), i0 = i % nx, i1 = (i + 1) % nx; o[y * TS + x] += A * mix(mix(g[a + i0], g[a + i1], q), mix(g[b + i0], g[b + i1], q), w); } } A *= gain; } return norm(o); };
  const strokes = (n, L, W_, tilt, up) => { const o = new Float32Array(N), br = new Float32Array(130); for (let i = 0; i < n; i++) { const cx = R() * TS, cy = R() * TS, l = L * (.5 + .9 * R()) / 2, w = W_ * (.5 + R()) / 2, a = G() * tilt + (up ? PI / 2 : 0), c = cos(a), d = sin(a), bow = G() * w * .3; let q = 0; for (let k = 0; k < 130; k++) br[k] = q += (G() - q) * .45;
      const ex = Math.ceil(abs(c) * l + abs(d) * w * 1.6 + 2), ey = Math.ceil(abs(d) * l + abs(c) * w * 1.6 + 2); for (let y = -ey; y <= ey; y++) for (let x = -ex; x <= ex; x++) { const u = (x * c + y * d) / l, v = (-x * d + y * c + u * u * bow) / w; if (u * u >= 1 || v * v >= 1) continue; const m = min(1, (1 - abs(v)) * 3) * min(1, (1 - abs(u)) * 2.2), t = (v * .5 + .5) * 127, e = floor(t), z = mix(br[e], br[e + 1], t - e); o[((cy + y + TS * 4 | 0) % TS) * TS + ((cx + x + TS * 4 | 0) % TS)] += m * max(0, 1 - .55 * (u * .5 + .5) + .42 * z); } } return norm(o); };
  const n1 = fbm(2, 2, 6), n2 = fbm(5, 11, 5), st = strokes(300, 230, 46, .08), sv = strokes(190, 130, 40, .25, 1), eb = fbm(4, 4, 6), ec = fbm(14, 16, 4), n3 = fbm(14, 56, 2), s2 = strokes(1100, 110, 15, .13), gr = Float32Array.from({ length: N }, G);
  const o = new Uint8Array(N * 4), put = (i, x) => { o[i] = max(0, min(255, 127.5 + x * 38)); }; for (let i = 0; i < N; i++) { put(i * 4, (.32 * n1[i] + .26 * n2[i] + .27 * st[i] + .10 * sv[i]) / .55); put(i * 4 + 1, eb[i]); put(i * 4 + 2, (.10 * ec[i] + .05 * n3[i] + .05 * st[i] + .03 * s2[i]) / .13); put(i * 4 + 3, (.75 * s2[i] + .35 * n3[i] + .18 * gr[i]) / .85); } return o;
}
// ---- and the painting. Somebody has to paint it, so somebody does: two and a half thousand strokes with a wide soft brush, a coat at a time.
// It isn't colour that's laid down but how thick the paint is. The colour's worked out afterwards, from what the light has to get through
const TILE = 16.4, SEEDS = [3, 11, 8, 5];
// hairs of a brush (red: long one way, five units across), the tooth of the cloth (green), and a slow wander (blue)
function bristles() {
  let s = 77; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, N = TS * TS, o = new Uint8Array(N * 4), layer = (nx, ny) => { const g = Float32Array.from({ length: nx * ny }, R), f = new Float32Array(N); for (let y = 0; y < TS; y++) { const v = y / TS * ny, j = floor(v), b = v - j, w = b * b * (3 - 2 * b), a = j % ny * nx, c = (j + 1) % ny * nx; for (let x = 0; x < TS; x++) { const u = x / TS * nx, i = floor(u), e = u - i, q = e * e * (3 - 2 * e), i1 = (i + 1) % nx; f[y * TS + x] = mix(mix(g[a + i], g[a + i1], q), mix(g[c + i], g[c + i1], q), w); } } return f; };
  const put = (c, L) => { for (let i = 0; i < N; i++) { let x = 0; for (const [f, k] of L) x += f[i] * k; o[i * 4 + c] = clamp(x) * 255; } };
  put(0, [[layer(22, 35), .42], [layer(36, 95), .36], [layer(68, 230), .22]]); put(1, [[layer(55, 55), .6], [layer(230, 230), .4]]); put(2, [[layer(4, 4), .72], [layer(12, 12), .28]]); put(3, [[layer(3, 3), 1]]); return o;
}
// one coat after another. Where the arm goes, how loaded the brush is, and what gets done about the edges, which is never the same thing for long
function painter(seed, boxes) {
  let s = seed * 7919 + 17; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, N = () => sqrt(-2 * Math.log(R() + 1e-9)) * cos(2 * PI * R()), pick = a => a[floor(R() * a.length)], out = [], up = PI / 2; let L;
  // a stroke: its middle, which way, how long; half how wide, how bent, how much paint, how fast that runs out; how dry, how solid, how much it lifts of what's there, how far over the edge it's let go; and how suddenly it stops
  const st = (x, y, a, l, w, c, q, run, dry, op, lift, eo, es) => L.push([x, y, a, l, w, c, q, run, dry, op, lift, eo, es, R() * 97]);
  // stand somewhere, swing the arm to and fro, shuffle along a bit each time
  const spell = (x, y, a, n, l, w, q, dry, op, eo, es) => { const bend = (R() < .5 ? -1 : 1) * mix(.06, .26, R()), px = -sin(a), py = cos(a), go = w * mix(.7, 1.25, R()) * (R() < .5 ? -1 : 1); let d = -n / 2 * go; for (let i = 0; i < n; i++) { const f = i & 1, sl = N() * .35; st(x + px * d + cos(a) * sl, y + py * d + sin(a) * sl, a + (f ? PI : 0) + N() * .1 + i * .03 * bend, l * mix(.7, 1.2, R()), w * mix(.8, 1.15, R()), (f ? -bend : bend) * mix(.7, 1.3, R()), q * exp(N() * .16), mix(.35, .9, R()), dry * mix(.6, 1.3, R()), op * mix(.75, 1.15, R()), 1, eo + N() * .05, es); d += go * mix(.75, 1.25, R()); } };
  const dir = () => { const r = R(); return r < .40 ? N() * .22 : r < .70 ? pick([-1, 1]) * mix(.45, 1.05, R()) : r < .90 ? up + N() * .25 : R() * PI; };
  const coat_ = ([X, Y, HX, HY], { big = 1, arm = 1, cloud = .4, dry = 1, len = 1, wd = 1, rag = 0, ez = 1, ed = [.28, .60, .84] }) => { L = []; const all = HX > 8, area = all ? TILE * TILE : 4 * HX * HY, at = m => [X + (R() * 2 - 1) * (all ? TILE / 2 : max(HX - m, .1)), Y + (R() * 2 - 1) * (all ? TILE / 2 : max(HY - m, .1))];
    for (let i = 0, n = Math.ceil(area / 5 * big); i < n; i++) { const [x, y] = at(.6); st(x, y, R() * PI, mix(2.5, 5, R()), mix(1.1, 2.1, R()), N() * .12, exp(N() * cloud), .3, 0, mix(.35, .7, R()), 1, mix(-.2, .15, R()), mix(.25, .8, R())); } // wet and wide first, so it's cloudy
    for (let i = 0, n = Math.ceil(area / 4.2 * arm); i < n; i++) { const [x, y] = at(.4), e = R(); spell(x, y, dir(), 4 + floor(R() * 7), mix(2.4, 5.2, R()) * len, mix(.28, .62, R()) * wd, exp(N() * cloud * 1.1), mix(.25, .75, R()) * dry, mix(.16, .46, R()), e < .3 ? mix(0, .22, R()) : -mix(0, .3, R()), e < .35 ? .07 : mix(.12, .5, R())); }
    if (all) { for (const t of L.slice()) { const r = t[3] / 2 + t[4] * 1.3, nx = [0], ny = [0]; if (t[0] - X - r < -TILE / 2) nx.push(TILE); if (t[0] - X + r > TILE / 2) nx.push(-TILE); if (t[1] - Y - r < -TILE / 2) ny.push(TILE); if (t[1] - Y + r > TILE / 2) ny.push(-TILE); for (const a of nx) for (const b of ny) if (a || b) { const c = t.slice(); c[0] += a; c[1] += b; (t.more ||= []).push(c); } } L = L.flatMap(t => t.more ? [t, ...t.more] : [t]); return L; } // the ground goes on for ever: what runs off one side comes in at the other
    for (let i = 0, n = Math.ceil(area / 9 * rag); i < n; i++) { const [x, y] = at(.5); st(x, y, dir(), mix(1.4, 3.6, R()), mix(.5, 1.3, R()), N() * .2, .12, .4, R() < .5 ? .1 : .8, mix(.25, .6, R()), 1, 0, .5); } // a rag, here and there, so what's underneath comes up
    // round the edge: nearly crisp, or scrubbed out dry, or left to bloom, or dragged along
    const P = 4 * (HX + HY); for (let t = R(); t < P;) { const l = mix(1, 3.2, R()), p = (t + l / 2) % P; let x, y, a; if (p < 2 * HX) { x = X - HX + p; y = Y + HY; a = 0; } else if (p < 2 * HX + 2 * HY) { x = X + HX; y = Y + HY - (p - 2 * HX); a = -up; } else if (p < 4 * HX + 2 * HY) { x = X + HX - (p - 2 * HX - 2 * HY); y = Y - HY; a = PI; } else { x = X - HX; y = Y - HY + (p - 4 * HX - 2 * HY); a = up; }
      const nx = -sin(a), ny = cos(a), r = R(), w = min(.55, HY * .8), d = min(.5, HY);
      if (r < ed[0]) { const eo = mix(-.12, .10, R()) * ez; for (let i = 0; i < 3; i++) st(x - nx * w * .6, y - ny * w * .6, a + (i & 1 ? PI : 0) + N() * .04, l * 1.5, w * mix(.8, 1.1, R()), N() * .03, mix(.8, 1.15, R()), .5, .45, .55, 1, eo + N() * .03, mix(.03, .10, R())); }
      else if (r < ed[1]) { const n = 5 + floor(R() * 8), lean = mix(-1.1, 1.1, R()), far = mix(.1, .7, R()) * ez; for (let i = 0; i < n; i++) { const o = (i / n - .5) * l * 1.2; st(x + cos(a) * o - nx * d, y + sin(a) * o - ny * d, a + up + lean + N() * .22, mix(1.2, 2.6, R()) * mix(ez, 1, .3), mix(.16, .42, R()), N() * .3, mix(.4, .9, R()), 1.05, 1.1, mix(.25, .55, R()), 1, far * mix(.4, 1.2, R()), mix(.12, .45, R()) * ez); } }
      else if (r < ed[2]) { const far = mix(.1, .6, R()) * ez; for (let i = 0; i < 5; i++) st(x - nx * d * .7 + N() * .3, y - ny * d * .7 + N() * .3 * ez, a + N() * .3 * ez, l * 1.4, mix(.7, 1.2, R()) * mix(ez, 1, .3), N() * .1, mix(.5, .9, R()), .3, 0, .26, 1, far * mix(.6, 1.2, R()), mix(.4, 1, R()) * ez); }
      else for (let i = 0; i < 3; i++) st(x + nx * .02, y + ny * .02, a + N() * .06 + (i & 1 ? PI : 0), l * 1.6, mix(.2, .4, R()), N() * .05, mix(.5, .9, R()), .95, 1.2, .55, 1, mix(.1, .4, R()) * ez, .14);
      t += l * .8; }
    return L; };
  // thin paint runs. Some of it runs up, and some of it sideways, because the canvas gets turned round while it's wet
  const run = (x, y, l, a, w, q) => L.push([x + cos(a) * l / 2, y + sin(a) * l / 2, a, l, w, N() * .012, q, 0, -1, .9, 0, 9, .05, R() * 97]), runs = (n, x, y, l, a, w, q) => { for (let i = 0; i < n; i++) run(x + (abs(sin(a)) > .5 ? (i ? N() * .45 : 0) : 0), y + (abs(sin(a)) > .5 ? 0 : (i ? N() * .45 : 0)), l * (i ? mix(.25, .8, R()) : 1), a + N() * .012, w * mix(.7, 1.1, R()), q * mix(.6, 1.1, R())); };
  out.push(coat_(boxes[0], { cloud: .36, dry: .5, wd: 1.25, big: 1.3 })); runs(2, mix(-6, 6, R()), mix(14.8, 16.3, R()), mix(.9, 2, R()), -up, .035, .5); runs(2, mix(-6, 6, R()), 2.2, .9, -up, .035, .5);
  out.push(coat_(boxes[2], { cloud: .18, dry: .7 }));
  out.push(coat_(boxes[3], { cloud: .4, rag: .4 })); runs(3, mix(-4.5, 4.5, R()), 15.1, mix(.7, 1.2, R()), up, .045, .55); runs(2, -5.5, mix(9, 14, R()), mix(.6, 1.1, R()), PI, .04, .5); runs(3, mix(-4.8, 2, R()), 7.8, mix(1, 1.9, R()), -up, .045, .6);
  out.push(coat_(boxes[4], { cloud: .75, dry: 1.2, rag: 1.6, ed: [0, .30, .95] }));
  out.push(coat_(boxes[5], { cloud: .2 }));
  out.push(coat_(boxes[6], { cloud: .55, rag: 1 })); runs(4, mix(-4, 3, R()), 2.62, mix(.8, 1.2, R()), -up, .05, .6); runs(2, mix(1, 4.6, R()), 6, mix(1.6, 2.6, R()), up, .055, .42);
  out.push(coat_(boxes[7], { cloud: .7, dry: 1.2, rag: 1.5, ed: [0, .30, .95] }));
  out.push(coat_(boxes[8], { cloud: .6, len: .7, wd: .45, dry: 1.4, big: .8, ez: .32, ed: [.12, .6, .75] }));
  return out.map(L => new Float32Array(L.flat()));
}
const STROKE_V = `in vec4 a0,a1,a2;in vec2 a3;out vec2 vL,vP;flat out vec4 v1,v2;flat out vec3 v3;
void main(){float l=a0.w,w=a1.x,e=w*.6/l+.03,u=(mix(-e,1.+e,position.x)-.5)*l,v=position.y*(a2.x<0.?w*1.7+.13:w*1.3),y=v+a1.y*(u*u-l*l/12.)*.5,c=cos(a0.z),s=sin(a0.z);vL=vec2(u,v);vP=a0.xy+vec2(c*u-s*y,s*u+c*y);v1=a1;v2=a2;v3=vec3(a3,l);gl_Position=vec4((vP-vec2(0.,9.))/${F1(TILE / 2)},0.,1.);}`;
const STROKE_F = `layout(location=0) out vec4 o;in vec2 vL,vP;flat in vec4 v1,v2;flat in vec3 v3;uniform sampler2D tH;uniform vec4 uB;
void main(){float w=v1.x,dry=v2.x,sd=v3.y,l=v3.z,U=vL.x/l+.5,V=vL.y/w;
  if(dry<0.){float d=(1.-U)*l,s=U*l;vec4 n=texture(tH,vec2(s*.16,sd*.13)),m=texture(tH,vec2(s*.55,sd*.31));float e=vL.y-(n.b-.5)*.24-(m.b-.5)*.05,W=w*(.40+.35*m.g+1.2*exp(-s/.15)+.55*exp(-d*d/.010)),k=d<W?length(vec2(e,W-d)):abs(e);
    o=vec4(smoothstep(W,W*.3,k)*smoothstep(0.,.12,s)*v1.z*(.34+.5*n.b*exp(-s*.5)+.30*exp(-d/.16)),0.,0.,0.);return;}
  float B=(texture(tH,vec2(vL.x/40.+sd*.137,vL.y/5.+sd*.391)).r-.5)*3.9;vec4 c=texture(tH,vP/5.+vec2(sd*.173,sd*.419));float gr=(c.g-.5)*1.4;
  float load=1.-v1.w*clamp(U,0.,1.),side=1.-V*V,j=w/l*.25*(1.+.8*B),tip=min(U+j,1.-U+j)*l/w;
  float soft=smoothstep(0.,1.,side)*smoothstep(0.,.9,tip),need=dry*.75*(1.-load)+.18*dry,hairs=smoothstep(-.28,.34,load*.55-need+.42*B*(.4+.6*dry)+.20*gr*dry+.1)*smoothstep(-.05,.45,side+.22*B*dry)*smoothstep(0.,.5,tip+.3*B*dry),a=mix(soft,hairs,clamp(dry*2.2,0.,1.));
  if(uB.z<8.){vec2 e=abs(vP-uB.xy)-uB.zw+.35;float d=length(max(e,0.))+min(max(e.x,e.y),0.)-.35;a*=smoothstep(-v3.x,v3.x,v2.w-d+(c.b-.5)*.49+(.16*B*dry+.05*gr)*clamp(v3.x*3.,.3,1.));}
  a*=v2.y;o=vec4(a*max(v1.z*(.62+.38*load)*(1.+.30*B*clamp(dry*1.5,.12,1.)),0.),0.,0.,a*v2.z);}`;
const DRY_F = `layout(location=0) out vec4 o;in vec2 vUv;uniform sampler2D tP;uniform vec4 uC;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){float x=sqrt(clamp(texelFetch(tP,ivec2(gl_FragCoord.xy),0).r/3.,0.,1.));o=uC*clamp(x+(h(gl_FragCoord.xy)+h(gl_FragCoord.xy+91.7)-1.)*.6/255.,0.,1.)*step(1e-4,x);}`;

// ---- the two people out here. Each one's a heap of rounded shapes melted together, in metres, and then given a skin
const BN = 11, [PEL, CHE, HED, UAL, UAR, FAL, FAR, THL, THR, SHL, SHR] = Array.from({ length: BN }, (_, i) => i);
const KIN = [-1, 0, 1, 1, 1, 3, 4, 0, 0, 7, 8];
// joints, standing easy, facing +z
const STAND = { [PEL]: [0, .96, 0], [CHE]: [0, 1.12, 0], [HED]: [0, 1.45, -.012], [UAL]: [.150, 1.355, -.012], [UAR]: [-.150, 1.355, -.012], [FAL]: [.208, 1.115, -.03], [FAR]: [-.208, 1.115, -.03], [THL]: [.088, .93, 0], [THR]: [-.088, .93, 0], [SHL]: [.098, .50, .012], [SHR]: [-.098, .50, .012] };
const qE = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
// turn a pose (angles at each joint) into a matrix for each bone, measured from the way the joints J started out
function bones(pose, J, out = []) { for (let b = 0; b < BN; b++) { const j = J[b], a = pose[b] || [0, 0, 0], M = out[b] ||= new THREE.Matrix4(); M.compose(V(j[0] + (a[3] || 0), j[1] + (a[4] || 0), j[2] + (a[5] || 0)), qE(a[0], a[1], a[2]), V(1, 1, 1)).multiply(new THREE.Matrix4().makeTranslation(-j[0], -j[1], -j[2])); if (KIN[b] >= 0) M.premultiply(out[KIN[b]]); } return out; }
const C_ = { cloth: 0, legs: 1, skin: 2, hair: 3, hat: 4, shoe: 5, shirt: 6 };
// one of them's been sitting here since 1987, and one's just come in. Everything runs into everything else, the way it does in a coat
function dress(o) {
  const P = [], w = o.w ?? 1, g = o.guard, one = [1, 1, 1], add = (b, m, a, ra, e, rb, sq = one, k = .02) => P.push({ b, m, a, ra, e: e || a, rb: rb ?? ra, sq, k }), { cloth, legs, skin, hair, hat, shoe, shirt } = C_;
  for (const [s, T, S] of [[1, THL, SHL], [-1, THR, SHR]]) { const cuff = g ? .30 : .10; // his trousers are too short
    add(T, legs, [.080 * s, .92, 0], .098 * w, [.098 * s, .51, .012], .068, one, .06); add(S, legs, [.098 * s, .50, .012], .067, [.105 * s, cuff, -.012], g ? .062 : .055, one, .04);
    if (g) { const t = s > 0 ? .225 : .115; add(S, skin, [.105 * s, .28, -.014], .036, [.106 * s, .07, -.022], .035, one, .012); add(S, skin, [.1055 * s, t, -.016], .040, [.106 * s, t - (s > 0 ? .012 : .035), -.018], s > 0 ? .040 : .045, [1, .6, 1], .015); } // and one sock's given up
    add(S, shoe, [.106 * s, .060, -.048], .047, [.112 * s, .056, .03], .046, one, .02); add(S, shoe, [.112 * s, .050, .04], .045, [.124 * s, .044, .135], .044, [1.05, .9, 1], .03);
    add(T, cloth, [.066 * s, .95, .0], .118 * w, [g ? .084 * s : .078 * s, g ? .82 : .58, .012], g ? .104 * w : .112, one, .09); } // the bottom of the coat
  add(PEL, cloth, [0, .98, -.006], .146 * w, [0, 1.08, 0], .142 * w, [1.05, 1, .84], .11); if (g) add(PEL, cloth, [0, 1.05, .075], .142, [0, 1.15, .055], .130, [1.12, 1, 1], .10); // dinner
  add(CHE, cloth, [0, 1.17, 0], .140 * w, [0, 1.30, -.014], .130 * w, [1.10, 1, .82], .11); add(CHE, cloth, [0, 1.34, -.055], g ? .100 : .080, null, .09, [1.2, 1, .9], .10);
  for (const [s, U, F] of [[1, UAL, FAL], [-1, UAR, FAR]]) { add(CHE, cloth, [.030 * s, 1.425, -.022], .060, [.128 * s * w, 1.345, -.018], .070, one, .09); // shoulders that slope
    add(U, cloth, [.140 * s * w, 1.345, -.014], .068, [.205 * s, 1.12, -.03], .056, one, .06); add(F, cloth, [.207 * s, 1.115, -.03], .055, [.232 * s, .905, .012], .046, one, .04);
    add(F, skin, [.238 * s, .875, .018], .032, [.242 * s, .805, .032], .029, [.82, 1, 1], .015); add(F, skin, [.234 * s, .85, .036], .014, [.222 * s, .805, .058], .011, one, .010); if (o.point) add(F, skin, [.243 * s, .81, .034], .0125, [.243 * s, .748, .046], .010, one, .006); }
  add(HED, skin, [0, 1.42, -.014], .056, [0, 1.52, -.004], .054, one, .03); add(HED, skin, [0, 1.625, -.004], .092, [0, 1.610, .012], .087, [.88, 1.05, 1], .02); add(HED, skin, [0, 1.560, .040], .048, [0, 1.545, .054], .032, [1.08, 1, 1], .03);
  for (const s of [-1, 1]) add(HED, skin, [.081 * s, 1.605, 0], .021, null, .021, [.55, 1.35, 1], .008);
  if (g) { for (const s of [-1, 1]) { add(HED, skin, [.040 * s, 1.560, .036], .042, null, .042, [1, 1.1, 1], .04); add(HED, hair, [.007 * s, 1.576, .100], .0135, [.040 * s, 1.563, .086], .009, one, .010); } add(HED, skin, [0, 1.515, .032], .050, null, .05, [1.25, .9, 1], .04); add(HED, skin, [0, 1.625, .094], .010, [0, 1.592, .118], .0185, one, .012); }
  else add(HED, skin, [0, 1.625, .092], .009, [0, 1.592, .112], .013, one, .008); add(HED, skin, [-.03, 1.645, .082], .011, [.03, 1.645, .082], .011, one, .015);
  add(CHE, g ? shirt : cloth, [0, 1.42, -.012], .068, [0, 1.452, -.01], .064, [1.05, 1, .95], g ? .012 : .04);
  add(HED, hair, [0, 1.650, -.018], .096, [0, 1.615, -.034], .088, [.90, 1.02, 1], .012); if (!g) add(HED, hair, [-.02, 1.685, .035], .050, [.04, 1.69, .02], .045, one, .03);
  if (g) { add(HED, hat, [0, 1.715, -.014], .102, [0, 1.738, -.006], .118, [1.02, .50, 1.05], .02); add(HED, hat, [0, 1.676, -.006], .097, [0, 1.692, -.006], .099, [.94, 1, 1.03], .006); P.push({ b: HED, m: hat, disc: 1, a: [0, 1.672, .092], r: .078, h: .005, tilt: .42, k: .008 }); }
  if (o.kid) for (const p of P) if (p.b === HED) { const f = a => [a[0] * 1.30, 1.44 + (a[1] - 1.44) * 1.30, a[2] * 1.30], one_ = p.e === p.a; p.a = f(p.a); p.e = one_ || !p.e ? p.a : f(p.e); p.ra *= 1.28; p.rb *= 1.28; } // small people are mostly head
  return P;
}
// melt it together and skin it. size: how tall. g: how fine. Returns points, normals, what it's made of, and which two bones hold each point and how much
function folk(o, pose, g = .035, soft = 0) {
  const J = STAND, B = bones(pose, J), P = dress(o), BI = B.map(M => M.clone().invert().elements), inv = P.map(p => BI[p.b]), N = P.length, S = o.size || 1;
  for (const p of P) { if (p.disc) { p.c = Math.cos(p.tilt); p.s = Math.sin(p.tilt); p.R = p.r + .02; p.mid = p.a; p.hl = 0; } else { p.d = [p.e[0] - p.a[0], p.e[1] - p.a[1], p.e[2] - p.a[2]]; const q = p.sq; p.iq = [1 / q[0], 1 / q[1], 1 / q[2]]; const X = p.d[0] * p.iq[0], Y = p.d[1] * p.iq[1], Z = p.d[2] * p.iq[2]; p.L = X * X + Y * Y + Z * Z; p.mn = min(1, q[0], q[1], q[2]); p.mid = [0, 1, 2].map(i => (p.a[i] + p.e[i]) / 2); p.R = max(p.ra, p.rb) * max(q[0], q[1], q[2], 1) + Math.hypot(...p.d) / 2; } p.C = V(...p.mid).applyMatrix4(B[p.b]); }
  const dist = (i, x, y, z) => { const p = P[i], m = inv[i], X = m[0] * x + m[4] * y + m[8] * z + m[12] - p.a[0], Y = m[1] * x + m[5] * y + m[9] * z + m[13] - p.a[1], Z = m[2] * x + m[6] * y + m[10] * z + m[14] - p.a[2]; if (p.disc) { const yy = Y * p.c + Z * p.s, zz = -Y * p.s + Z * p.c, a = Math.hypot(X, zz) - p.r, b = abs(yy) - p.h; return min(max(a, b), 0) + Math.hypot(max(a, 0), max(b, 0)) - .006; } const u = X * p.iq[0], v = Y * p.iq[1], w = Z * p.iq[2], dx = p.d[0] * p.iq[0], dy = p.d[1] * p.iq[1], dz = p.d[2] * p.iq[2], t = p.L > 1e-9 ? clamp((u * dx + v * dy + w * dz) / p.L) : 0, r = mix(p.ra, p.rb, t); return (Math.hypot(u - dx * t, v - dy * t, w - dz * t) - r) * (p.mn + (1 - p.mn) * .5); };
  const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const p of P) for (let i = 0; i < 3; i++) { const c = p.C.getComponent(i); lo[i] = min(lo[i], c - p.R - .04); hi[i] = max(hi[i], c + p.R + .04); }
  const n = lo.map((l, i) => Math.ceil((hi[i] - l) / g) + 2), F = new Float32Array(n[0] * n[1] * n[2]).fill(1), id = (i, j, k) => i + n[0] * (j + n[1] * k), Q = 4, D = new Float64Array(N); let act = [], na = 0;
  const f = (x, y, z) => { let d = 9; for (let a = 0; a < na; a++) { const i = act[a], e = dist(i, x, y, z), k = P[i].k; D[i] = e; const h = max(k - abs(d - e), 0) / k; d = min(d, e) - h * h * k * .25; } return d; };
  const near = (x, y, z, r) => { na = 0; for (let i = 0; i < N; i++) { const c = P[i].C, d = Math.hypot(x - c.x, y - c.y, z - c.z) - P[i].R; if (d < r) act[na++] = i; } return na; };
  const verts = [], nrm = [], mat = [], bw = [], rest = [], idx = [], vi = new Int32Array(F.length).fill(-1), half = Q * g * .5;
  for (let K = 0; K < n[2]; K += Q) for (let Jj = 0; Jj < n[1]; Jj += Q) for (let I = 0; I < n[0]; I += Q) { if (!near(lo[0] + (I + Q / 2) * g, lo[1] + (Jj + Q / 2) * g, lo[2] + (K + Q / 2) * g, half * 1.75 + .06)) continue; const mid = f(lo[0] + (I + 1.5) * g, lo[1] + (Jj + 1.5) * g, lo[2] + (K + 1.5) * g), deep = abs(mid) > 3.9 * g + .03; for (let k = K; k < min(K + Q, n[2]); k++) for (let j = Jj; j < min(Jj + Q, n[1]); j++) for (let i = I; i < min(I + Q, n[0]); i++) F[id(i, j, k)] = deep ? mid : f(lo[0] + i * g, lo[1] + j * g, lo[2] + k * g); }
  const ED = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], e = .006, vv = new Float64Array(8), W = new Float64Array(BN);
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) { let m = 0; for (let q = 0; q < 8; q++) { const z = vv[q] = F[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (z < 0) m |= 1 << q; } if (!m || m === 255) continue; let cx = 0, cy = 0, cz = 0, c = 0; for (const [a, b] of ED) if ((vv[a] < 0) !== (vv[b] < 0)) { const t = vv[a] / (vv[a] - vv[b]); cx += mix(a & 1, b & 1, t); cy += mix(a >> 1 & 1, b >> 1 & 1, t); cz += mix(a >> 2, b >> 2, t); c++; }
    let x = lo[0] + (i + cx / c) * g, y = lo[1] + (j + cy / c) * g, z = lo[2] + (k + cz / c) * g; near(x, y, z, .10); let gx = 0, gy = 0, gz = 0; for (let r = 0; r < 2; r++) { const f0 = f(x, y, z); gx = f(x + e, y, z) - f(x - e, y, z); gy = f(x, y + e, z) - f(x, y - e, z); gz = f(x, y, z + e) - f(x, y, z - e); const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; if (!r) { const s = max(-g, min(g, f0)); x -= gx * s; y -= gy * s; z -= gz * s; } }
    f(x, y, z); let bm = 0, bd = 9; W.fill(0); for (let a = 0; a < na; a++) { const q = act[a], d = D[q]; if (d < bd) { bd = d; bm = P[q].m; } W[P[q].b] += exp(-max(0, d + .01) / .028); } let b1 = 0; for (let q = 1; q < BN; q++) if (W[q] > W[b1]) b1 = q; let b2 = b1 ? 0 : 1; for (let q = 0; q < BN; q++) if (q !== b1 && W[q] > W[b2]) b2 = q;
    vi[id(i, j, k)] = verts.length / 3; verts.push(x * S, y * S, z * S); nrm.push(gx, gy, gz); mat.push(bm); bw.push(b1 + b2 * 32, W[b2] / (W[b1] + W[b2] + 1e-12)); const q = BI[b1], r = BI[b2], t = W[b2] / (W[b1] + W[b2] + 1e-12), at = i => mix(q[i] * x + q[4 + i] * y + q[8 + i] * z + q[12 + i], r[i] * x + r[4 + i] * y + r[8 + i] * z + r[12 + i], t); let rx = at(0), ry = at(1); { const h = b1 === FAL || b1 === FAR ? b1 : b2 === FAL || b2 === FAR ? b2 : -1; let hd = 9, od = 9; if (h >= 0) for (let a = 0; a < na; a++) { const p = P[act[a]], d = D[act[a]]; if (p.b !== FAL && p.b !== FAR) od = min(od, d); else if (p.m === C_.skin) hd = min(hd, d); }
      if (hd < .05) { const m = BI[h], u = clamp((od - hd) / .012 + 1); rx = .226 + max(-.045, min(.02, (od - hd) * .8)); ry = mix(ry, m[1] * x + m[5] * y + m[9] * z + m[13], u); } } // where a hand stops and a lap starts
    rest.push(rx + (at(2) < -.022 && at(1) > .93 && abs(at(0)) < (at(1) > 1.5 ? 1 : .13) ? 8 : 0), ry); }
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) { const a = F[id(i, j, k)] < 0, t = (A, w, x, y, z) => { if ((F[A] < 0) === a) return; w = vi[w]; x = vi[x]; y = vi[y]; z = vi[z]; if (min(w, x, y, z) < 0) return; a ? idx.push(w, y, x, w, z, y) : idx.push(w, x, y, w, y, z); }; t(id(i + 1, j, k), id(i, j, k), id(i, j - 1, k), id(i, j - 1, k - 1), id(i, j, k - 1)); t(id(i, j + 1, k), id(i, j, k), id(i, j, k - 1), id(i - 1, j, k - 1), id(i - 1, j, k)); t(id(i, j, k + 1), id(i, j, k), id(i - 1, j, k), id(i - 1, j - 1, k), id(i, j - 1, k)); }
  // where the joints have got to, for anyone who wants to move it again
  const joints = Object.fromEntries(Object.keys(J).map(b => { const v = V(...J[b]).applyMatrix4(KIN[b] >= 0 ? B[KIN[b]] : B[b]); return [b, [v.x * S, v.y * S, v.z * S]]; }));
  return { verts, nrm, mat, bw, rest, idx, joints };
}
const POSES = {
  apart: { [UAL]: [0, 0, .5], [UAR]: [0, 0, -.5] }, // arms held away from the sides, so nothing sticks when they're knitted together
  // asleep on a hard chair, and going down it
  doze: { [PEL]: [-.34, 0, .03, 0, -.43, .13], [CHE]: [.50, 0, .05], [HED]: [.66, .10, .16, 0, -.035, .01], [UAL]: [-.52, .10, .20], [UAR]: [-.46, -.05, -.18], [FAL]: [-1.12, -1.18, 0], [FAR]: [-1.22, 1.12, 0], [THL]: [-1.16, .24, 0], [THR]: [-1.12, -.16, 0], [SHL]: [.92, .10, 0], [SHR]: [.72, -.05, 0] },
};
// ---- what things are, for the drawing pass: it only wants to know which thing it's looking at, and what colour that is in a plain light
const M = { wall: 680, floor: 681, bench: 682, folk: 683, chair: 684, label: 685, knob: 686, trim: 687, soul: 688, roof: 689, pane: 690, door: 691, sign: 692 }, CODE = Object.fromEntries(Object.keys(M).map((k, i) => [k, i + 1])), code = k => `lineS=${(CODE[k] / 16).toFixed(5)};hs=0.;pa=1.;`, flat = (k, alb, pig) => `alb=${F1(alb)};pig=vec3(${pig});` + code(k), WEAR = `int m_=int(vK.y+.5);vec3 a_=uFdWear[m_];vec2 r_=uv;bool bk_=r_.x>1.5;float X_=bk_?r_.x-8.:r_.x,sm_=fwidth(r_.x);bool join_=sm_>.35;if(join_)X_=r_.y>1.5?.09:.16;float x_=abs(X_),y_=r_.y,e_=clamp(fwidth(y_)*.9,.0022,.014),G_=uFdKit.x;
    #define IN_(a) smoothstep(e_,-e_,a)
    #define DAB_(p,r) exp(-dot((p)/(r),(p)/(r)))
    if(m_==2||m_==3){if(y_>1.505&&x_<.13){float h_=bk_?IN_(1.555-y_):max(IN_(1.690-5.5*x_*x_-y_),IN_(.076-x_)*IN_(1.594-y_));a_=mix(uFdWear[2],uFdWear[3],h_);
        if(!bk_){vec3 dk_=uFdWear[3]*.7;float s_=sign(X_),lid_=uFdKit.y;
          if(G_>.5){vec2 q_=vec2(x_-.036,y_-1.621);a_=mix(a_,a_*vec3(1.02,.66,.58),.75*DAB_(vec2(x_-.050,y_-1.585),vec2(.024,.018)));a_=mix(a_,a_*vec3(1.12,.60,.52),.8*DAB_(vec2(x_,y_-1.592),vec2(.017,.015)));a_*=1.-.42*DAB_(q_-vec2(-.012,.004),vec2(.014,.020))-.30*DAB_(q_+vec2(0.,.0175),vec2(.018,.0055))-.22*IN_(1.562-y_-.4*x_);
            float ey_=length(q_*vec2(1.,mix(7.,1.75,lid_))-vec2(0.,mix(-.035,0.,lid_)))-.0155;a_=mix(a_,mix(dk_*.8,vec3(.56,.53,.48),lid_),IN_(ey_)*.92);a_=mix(a_,vec3(.045,.04,.045),IN_(length(q_-vec2(-.002*s_,.0005))-.0072)*lid_*IN_(ey_));a_=mix(a_,vec3(.7),IN_(length(q_-vec2(.0015,.0035))-.0016)*lid_);a_=mix(a_,uFdWear[2]*.62,IN_(max(abs(q_.y-.0062+9.*q_.x*q_.x)-.0042,abs(q_.x)-.018))*lid_*.9);
            float bw_=abs(y_-1.6475-.006*s_*lid_+.22*(x_-.020)+4.*(x_-.036)*(x_-.036))-.0062;a_=mix(a_,uFdWear[3]*1.15,.92*IN_(max(bw_,abs(x_-.036)-.024)));a_=mix(a_,a_*vec3(.60,.38,.36),IN_(max(abs(y_-1.5415+1.5*x_*x_)-.0032,x_-.026)));vec2 t_=vec2(x_-.024,y_-1.5675+.25*(x_-.010));a_=mix(a_,uFdWear[3]*(1.1+.25*sin(x_*900.)),mix(.25,1.,lid_)*IN_((length(t_*vec2(1.,2.9))-.033)*.6));}
          else{vec2 q_=vec2(x_-.0315,y_-1.627);a_*=1.-.16*DAB_(q_,vec2(.026,.017));float ey_=length(q_*vec2(1.,mix(7.,2.1,lid_))-vec2(0.,mix(-.035,0.,lid_)))-.0125;a_=mix(a_,mix(dk_,uFdWear[2]*1.25,.38*lid_*step(.0062,length(q_))),IN_(ey_)*.85);a_=mix(a_,vec3(.05),IN_(length(q_)-.0058)*lid_);
            float bw_=abs(y_-1.6535+.10*(x_-.014)+3.*(x_-.03)*(x_-.03))-.003;a_=mix(a_,dk_,.7*IN_(max(bw_,abs(x_-.031)-.017)));a_=mix(a_,a_*vec3(.72,.55,.52),IN_(length(vec2(x_-.007,(y_-1.583)*1.6))-.0055)*.8);
            float mo_=abs(y_-1.5605-2.*x_*x_)-.0022;a_=mix(a_,a_*vec3(.62,.36,.34),IN_(max(mo_,x_-.022)));a_=mix(a_,a_*vec3(1.04,.84,.80),.5*DAB_(vec2(x_-.043,y_-1.592),vec2(.018)));}}}}
    if((m_==0||m_==6||m_==2)&&x_<.15&&y_>1.30&&y_<1.525){float c_=1.452+.10*x_-.05*step(.5,1.-G_)*smoothstep(.07,0.,x_);a_=mix(uFdWear[2],mix(uFdWear[0],uFdWear[6],G_*IN_(1.40-y_)*IN_(x_-.088)),IN_(y_-c_));a_*=1.-.3*IN_(abs(y_-c_)-.004);}
    bool hand_=x_>.226;if(m_<3&&hand_&&y_<1.1)a_=mix(uFdWear[0],uFdWear[2],IN_(y_-.892));
    if(m_<3&&!hand_&&y_<1.30&&y_>=1.){a_=uFdWear[0];if(G_<.5&&!bk_)a_*=1.-.38*IN_(abs(X_-.012)-.004);}
    if(m_<3&&!hand_&&y_<1.0&&y_>.32){float w_=mix(.500,.775,G_)+mix(.008,.02,G_)*sin(X_*31.);if(G_<.5&&!bk_&&y_>w_){a_*=1.-.38*IN_(abs(X_-.012)-.004);}a_=mix(uFdWear[0],uFdWear[1],IN_(y_-w_));a_*=1.-.35*IN_(abs(y_-w_)-.005);}
    if(m_==5||(m_<3&&x_<.19&&y_<.32)){a_=uFdWear[1];if(G_>.5){float t_=X_>0.?.222:.128;a_=mix(a_,mix(uFdWear[2]*1.12,vec3(.36,.25,.07)*(1.-.3*IN_(abs(y_-t_+.012)-.004)),IN_(y_-t_-.006*sin(X_*90.))),IN_(y_-.250));a_*=1.-.4*IN_(abs(y_-.250)-.005);}a_=mix(a_,uFdWear[5],IN_(y_-.076));}
    if(G_>.5&&!bk_&&m_==0&&y_>.93&&y_<1.46&&x_<.14){float v_=y_-1.19;a_*=1.-.4*IN_(abs(x_-.34*v_-.006)-.006)*step(0.,v_);a_=mix(a_,uFdWear[6],IN_(x_-.34*v_));float tx_=X_-.010-.10*(1.42-y_)*(1.42-y_)*4.;a_=mix(a_,vec3(.20,.085,.10),IN_(max(abs(tx_)-.013-.06*max(0.,1.41-y_)*step(1.20,y_),1.175-y_)));a_*=1.-.4*IN_(max(abs(X_-.004)-.003,y_-1.19));a_=mix(a_,vec3(.80,.62,.30),IN_(length(vec2(X_+.016,mod(y_-1.005,.080)-.04))-.0085)*step(y_,1.165)*step(1.005,y_));a_=mix(a_,vec3(.78,.70,.50),IN_(max(abs(X_-.090)-.022,abs(y_-1.300)-.009)));}
    if(m_==4&&G_>.5&&y_>1.668&&y_<1.694){a_*=.45;if(!bk_)a_=mix(a_,vec3(.70,.55,.26),IN_(length(vec2(x_,(y_-1.700)*1.2))-.017));}
    if(G_<.5&&m_<3&&y_>1.375&&y_<1.500&&x_<.13&&m_!=3){a_=mix(a_,uFdWear[6]*(.85+.3*sin(y_*210.+x_*60.)),IN_(abs(y_-1.440-.35*x_*x_)-.036)*IN_(x_-.10));}if(G_<.5&&!bk_&&m_==0&&y_>1.12&&y_<1.42)a_=mix(a_,uFdWear[6]*(.85+.2*sin(y_*190.)),IN_(max(abs(X_-.036-.05*(1.42-y_))-.020,1.16-y_)));
    a_=mix(a_,uFdWear[0]*.72,(join_?0.:smoothstep(.09,.16,length(vec2(sm_,fwidth(y_)))))*step(y_,1.4)*.85);alb=max(a_.r,max(a_.g,a_.b));pig=a_/alb;`;
export const surf = {
  [M.wall]: flat('wall', .66, '1.,.975,.93'), [M.floor]: flat('floor', .5, '1.,.86,.70'), [M.bench]: flat('bench', .34, '1.,.80,.62'), [M.folk]: WEAR + code('folk'), [M.chair]: flat('chair', .26, '1.,.80,.62'), [M.label]: flat('label', .92, '1.,.99,.96'), [M.knob]: flat('knob', .8, '1.,.97,.9'), [M.trim]: flat('trim', .6, '1.,.97,.92'), [M.roof]: flat('roof', .72, '1.,.985,.96'), [M.pane]: flat('pane', .9, '1.,1.,1.'), [M.door]: flat('door', .34, '1.,.90,.80'), [M.sign]: flat('sign', .8, '1.,.80,.16'),
  [M.soul]: `int i_=int(vK.z+.5);vec2 u_=(vec2(float(i_%8),float(i_/8))+clamp(uv,.004,.996))/8.*vec2(1.,2.),v_=(vec2(float((i_+16)%8),float((i_+16)/8))+clamp(uv,.004,.996))/8.*vec2(1.,2.);vec4 t_=mix(texture(uFdSheet,u_),texture(uFdSheet,v_),uFdTurn[i_].x);if(t_.r<.012||uFdWho[i_]<.02)discard;alb=.5;pig=vec3(1.,1.-t_.g,1.-t_.b);emis=2.5*uFdWho[i_]*t_.r;` + code('soul'),
};
export const print = [0x14060f, 0x4a1a3c, 0xb03a30, 0xe8a080, 0xf4e6da];
export const says = [["Don't touch the painting.", 'the guard'], ["You're still in there, you know.", 'the guard']];
const NC = 14, NK = 10, NW = 16, NR = 6, NS = 10, NSL = 7;
const vec = (...a) => `vec${a.length}(${a.map(F1).join(',')})`, list_ = (t, n, a) => `const ${t} ${n}[${a.length}]=${t}[${a.length}](${a.join(',')});`;
// ---- the building again, for the graphics card. T: a picture's corner of the world. loc takes a spot out here and says where that is from the picture's point of view (z is how far in front of it you are)
const PLAN = list_('vec4', 'PIC', HUNG.map(h => vec(h.c, h.s, ...h.at))) + list_('vec4', 'DIM', HUNG.map(h => vec(h.W, h.Y0, h.Y1, h.k))) + `
vec3 loc(vec4 T,vec3 P){vec2 d=P.xz-T.zw;return vec3(T.x*d.x-T.y*d.y,P.y,T.y*d.x+T.x*d.y);}
vec3 locd(vec4 T,vec3 d){return vec3(T.x*d.x-T.y*d.z,d.y,T.y*d.x+T.x*d.z);}
`;
// ---- the paint. Give it a line through the picture and it comes back with the colour. Everything here's measured on the canvas
const PAINT = /* glsl */`
uniform sampler2D uFdP0,uFdP1; uniform int uFdAct; uniform float uFdLod; uniform vec3 uFdKa[40],uFdSa[40]; uniform vec4 uFdBox[9],uFdHow[9],uFdLay[${NC}],uFdIn; uniform float uFdT;
const vec3 E0=vec3(0.,${F1(EYE)},${F1(D0)});
// one coat over whatever's there already
vec3 km(vec3 R,vec3 K,vec3 S,float x){if(x<1e-4)return R;vec3 a=1.+K/S,b=sqrt(a*a-1.),e=exp(-2.*b*S*x),c=b*(1.+e)/max(1.-e,1e-6);return (1.-R*(a-c))/(a-R+c);}
// how thick the paint is here, four coats at a time
vec4 thick(sampler2D t,vec2 c){vec4 x=textureLod(t,(c-vec2(0.,9.))/${F1(TILE)}+.5,uFdLod);return 3.*x*x;}
// the picture, on the wall. X is where you're looking on the canvas. Once it opens, each coat hangs a bit further back
vec4 picture(vec3 X,vec3 rd,vec2 push){int o_=uFdAct*10;
  float az=max(-rd.z,.05),br_=uFdIn.y;vec3 R=vec3(.877,.806,.704);X.xy+=push;vec2 cf=X.xy;
  float off=smoothstep(.2,3.2,length(max(abs(cf-vec2(0.,9.))-vec2(7.,7.6),0.))),x=thick(uFdP0,cf).r,y=thick(uFdP0,vec2(9.-cf.y,cf.x+9.)).r;if(off>0.){vec2 g=cf*mat2(.52,-.39,.39,.52);x=mix(x,thick(uFdP0,g+vec2(3.,5.)).r,off);y=mix(y,thick(uFdP0,vec2(-g.y,g.x)*1.31+7.).r,off);}
  x=uFdHow[0].y*mix(.95,x,.8);float all=x;R=km(R,uFdKa[o_],uFdSa[o_],x);x=uFdHow[1].y*mix(.95,y,.75);all+=x;R=km(R,uFdKa[o_+1],uFdSa[o_+1],x); // the same brushwork twice, with the canvas on its side the second time
  if(max(abs(cf.x),abs(cf.y-9.))<11.)for(int i=0;i<${NC};i++){vec4 L=uFdLay[i];int k=int(L.x);if(k<0)break;float s=L.y;vec3 p=X+rd*s/az;vec2 c=E0.xy+(p.xy-E0.xy)*E0.z/(E0.z+s);
    vec4 B=uFdBox[k];float up=k<5?1.:k<8?-1.:0.;vec2 g=br_*vec2(1.,abs(up));c=B.xy+(c-B.xy-vec2(0.,up*br_))*B.zw/(B.zw+g);float far=smoothstep(8.15,6.9,max(abs(c.x)-.9,abs(c.y-9.)));if(far<=0.)continue;
    vec4 T=k<5?thick(uFdP0,c):thick(uFdP1,c);x=far*(k<5?T[k-1]:T[k-5])*uFdHow[k].y*uFdHow[k].w*(1.+.13*sin(uFdT*.55+L.z*.7+c.x*.35-c.y*.5));all+=x;R=km(R,uFdKa[o_+k],uFdSa[o_+k],x);}
  return vec4(R,exp(-.8*all));}
`;
// ---- and inside. The light's at the horizon; everything else is what the coats do to it on the way
const INSIDE = /* glsl */`
uniform sampler2D uFdB; uniform vec4 uFdLa[4],uFdLb[4],uFdDo,uFdGo,uFdRing[${NR}],uFdRingC[${NR}],uFdBlo[3],uFdSh[8],uFdSun,uFdSlab[${NSL}],uFdSlabC[${NSL}],uFdStain[${NS}],uFdStainC[${NS}],uFdPan[4]; uniform float uFdBlue;
vec4 br(vec2 p){return (textureLod(uFdB,p/16.,0.)-.5)*6.71;}
vec3 Kp[10],Sp[10]; vec4 La,Lb; float wD,wP,wO;
// what the weather's mixed from, so far down the floor. Two colours at most, stirred together
void stir(float zz){float q=-zz/${F1(LEAGUE)},i=floor(q),f=smoothstep(.36,.80,q-i);int a=int(mod(i,4.)),b=int(mod(i+1.,4.));for(int j=2;j<10;j++){Kp[j]=mix(uFdKa[a*10+j],uFdKa[b*10+j],f);Sp[j]=mix(uFdSa[a*10+j],uFdSa[b*10+j],f);}
  La=mix(uFdLa[a],uFdLa[b],f);Lb=mix(uFdLb[a],uFdLb[b],f);wD=(a==1?1.-f:0.)+(b==1?f:0.);wP=(a==2?1.-f:0.)+(b==2?f:0.);wO=(a==3?1.-f:0.)+(b==3?f:0.);}
vec3 sky(float e,float X,float c0,float fr,vec3 ci){float Y=e*16.,blue=uFdBlue*fr;
  float L=La.x+(La.y*exp(-e/Lb.x)+La.z*exp(-e/.04))*(.35+.65*c0)+La.w*exp(-pow((e-.27)/.17,2.))*exp(-pow(X/6.7,2.))*(.3+.7*fr);
  vec3 R=min(vec3(.95,.87,.78)*L*1.25,vec3(.98));float sc=.25+.75*min(L*1.4,1.),thin=(1.-uFdGo.w)*Lb.y;
  float B=0.;for(int i=0;i<3;i++)if(uFdBlo[i].w>0.)B+=uFdBlo[i].w*exp(-dot(vec2(X,Y)-uFdBlo[i].xy,vec2(X,Y)-uFdBlo[i].xy)/(uFdBlo[i].z*uFdBlo[i].z));
  float sf_=uFdSun.w*wO*smoothstep(.35,.85,fr);if(sf_>0.){vec4 n=br(vec2(X,Y)*.5+3.);vec2 q=abs(vec2(X,Y)-uFdSun.xy)-uFdSun.z+vec2(.12*n.y,.10*n.x)+.5;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.5;B+=sf_*(smoothstep(.55,-.35,d)*.78+.24*exp(-max(d,0.)/2.6));}
  B=min(B,1.);R=min(R*(1.+1.6*B)+vec3(.30,.20,.12)*B,vec3(.97));
  float lift=.40+1.1*smoothstep(0.,.35,e)+1.6*smoothstep(.2,.7,e);
  for(int j=0;j<8;j++){vec4 H=uFdSh[j];float s=H.y,f=thin*(j<2?1.:1.-.95*B);float zm=max(s-min(uFdGo.z,s*.7),1.)/s,q=float(j);int k=int(H.x);float h=fract(H.x)*10.;
    vec4 n=br(vec2(X*zm+ci.x*.2+uFdT*.05*(1.+.3*q),Y*zm*1.8-ci.z*.012)*H.z+vec2(q*3.7,q*5.3));R=km(R,Kp[k],Sp[k]*sc,H.w*f*lift*exp(h*(.40*n.x+.42*n.y)));}
  {vec4 n=br(vec2(X,Y)*.13+vec2(9.,uFdT*.012));R=km(R,Kp[6],Sp[6]*sc,.75*smoothstep(.10,.62,e+.05*n.y+.03*n.x)*(1.+.5*min(abs(X)/16.,1.))*thin*(1.-.95*B)*exp(.35*n.x));}
  if(blue>0.){vec4 n=br(vec2(X,Y)*.22+vec2(4.,2.)+uFdT*.02);vec2 q=abs(vec2(X,Y-4.3))-vec2(4.8,2.45)-uFdGo.y+vec2(.20*n.y,.16*n.x)+1.3;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-1.3;R=km(R,Kp[9],Sp[9],smoothstep(1.9,-2.1,d)*1.35*blue*(1.-.85*B)*exp(.26*n.x));}
  return R;}
// anything flat that's standing on the water: you see it, and you see it upside down as well. h: how high your eyes are
void stands(vec3 ci,vec3 rd,float h,float sl,inout vec3 c){
  if(wD>.02)for(int i=0;i<${NSL};i++){vec4 s=uFdSlab[i];float t=(s.y-ci.z)/(abs(rd.z)<1e-4?1e-4:rd.z);if(t<=0.||t>240.)continue;float Y=h+rd.y*t,m=Y<0.?1.:0.;Y=abs(Y);float X=ci.x+rd.x*t-s.x+m*sl*(2.+.10*t),sf=.10+t*.012+m*(.25+.10*Y);vec4 n=br(vec2(X,Y)*.35+float(i)*3.);
      float a=smoothstep(sf,-sf,max(abs(X)-s.z+.10*n.y*s.z*.3,Y-s.w+.14*n.x))*exp(-t/170.);vec4 g=uFdSlabC[i];a*=clamp(uFdIn.z*1.1+g.a*1.6-.04,0.,1.);float in_=smoothstep(1.,-1.,(max(abs(X)-s.z,Y-s.w)+.55)*2.2);vec3 k=mix(g.rgb*.10,vec3(.004,.002,.005),.55*in_)*(1.+.25*n.x)+g.rgb*g.a*(.55+.35*in_)*exp(.18*n.x);c=mix(c,mix(k,c*.55+k*.45,m*.8),a*wD*(1.-.25*m));}
  for(int i=0;i<4;i++){vec4 s=uFdPan[i];if(s.w<=0.)continue;float t=(s.y-ci.z)/(abs(rd.z)<1e-4?1e-4:rd.z);if(t<=0.)continue;float Y=h+rd.y*t,m=Y<0.?1.:0.;Y=abs(Y);vec4 d=DIM[i];float X=ci.x+rd.x*t-s.x+m*sl*(3.+.12*t),sf=.05+t*.004+m*(.4+t*.03+.10*Y);float y0=d.y-${F1(GROUND)},y1=d.z-${F1(GROUND)};
      float a=smoothstep(sf,-sf,max(abs(X)-d.x,max(y0-Y,Y-y1)));c=mix(c,vec3(.40,.365,.315)*(1.-.35*smoothstep(y1,y0,Y)),a*s.w*exp(-t/190.)*(1.-m*(.52+.3*smoothstep(0.,14.,Y))));}}
vec3 inside(vec3 rd,vec3 ci,vec2 push){
  float l=length(rd.xz)+1e-5,az=atan(rd.x,-rd.z),e=rd.y+push.y;float h=uFdGo.x;
  float r=min(h/max(-e,1e-3),900.);stir(ci.z+rd.z/l*(e>0.?48.*exp(-e/.25):min(r,48.)));
  {float w=wO*exp(-abs(e)/.05);e+=w*.0042*(sin(az*90.+uFdT*2.3+e*400.)+.7*sin(az*37.-uFdT*1.6));} // heat
  float back=abs(az)>1.5708?1.:0.;az=sign(az)*(back>.5?3.14159-abs(az):abs(az));float X=16.*(az+push.x),fr=smoothstep(-.25,.45,-rd.z/l),c0=exp(-pow(az/.85,2.))*(.35+.65*fr);
  vec3 up=sky(max(e,0.),X,c0,fr,ci);
  vec2 q=rd.xz*r,p=ci.xz+q;
  // the water, or whatever it is. It's hardly moving
  vec4 a=br(p*vec2(.05,.045)),b=br(vec2(X*.35+ci.x*.02,log(r+1.)*2.2-ci.z*.02)),w1=br(p*vec2(.16,.30)+uFdT*vec2(.05,.11)),w2=br(p*vec2(.34,.62)-uFdT*vec2(.09,.13));
  float near=exp(-r/26.),sl=(w1.y*.5+w2.y*.35)*near*.35,rg=0.;vec3 rc=vec3(0.);
  for(int i=0;i<${NR};i++){vec4 R=uFdRing[i];if(R.w<=0.)continue;float d=length(p-R.xy)-R.z*(6.+2.*uFdRingC[i].a);float g=R.w*cos(d*.95)*exp(-d*d/(4.+R.z*7.));rg+=g;}sl+=rg*1.8;
  float ed=max(-e,0.);vec3 ref=sky(max(ed*1.2+.01+sl*.055,.002),X+sl*.5,c0,fr,ci);
  vec3 W_=vec3(.30,.28,.26)*(.5+.5*c0)*(1.+1.9*wP);float dk=exp(-r/50.),ad=uFdIn.z,mk=mix(1.,.42,wP);
  W_=km(W_,Kp[5],Sp[5]*.6,1.4*mk*(.5+.8*dk)*exp(.30*b.x+.25*a.y));W_=km(W_,Kp[6],Sp[6]*.6,.7*mk*(1.-.6*ad)*(.5+.8*dk)*exp(.30*b.x+.25*a.y));W_=km(W_,Kp[7],Sp[7]*.6,.8*mk*(1.-.8*ad)*(.5+.8*dk)*exp(.30*b.x+.25*a.y));
  for(int i=0;i<${NS};i++){vec4 s=uFdStain[i];if(s.w<=0.)continue;float d=length(p-s.xy)/s.z+.16*a.x+.13*w1.z+.10*w2.x;W_=mix(W_,uFdStainC[i].rgb*(.55+.45*wP),s.w*smoothstep(1.,.25,d)*(.75+.25*wP));} // what came in on your shoes
  float fz=.05+.60*exp(-ed/.13)*exp(.10*b.z);fz*=Lb.z;vec3 sea=W_+ref*fz*vec3(1.,.8,1.05)*(1.+.35*sl+.55*rg)+vec3(.05,.03,.045)*max(rg,0.)*(1.+2.*wP);
  {vec2 v=vec2(dot(q,vec2(uFdPan[0].z,uFdPan[1].z)),dot(q,vec2(uFdPan[1].z,-uFdPan[0].z)))+sl*.5;float hd=length((v-vec2(0.,.55))*vec2(1.,.86))-.25,sh=length((v-vec2(0.,-.10))*vec2(.62,1.25))-.34;sea*=1.-.52*smoothstep(.12,-.10,min(hd,sh))*step(r,30.);} // you, looking down
  float m=smoothstep(-.012,.008,e+.0025*br(vec2(X*.8,3.)).y);vec3 c=mix(sea,up,m);
  vec3 hz=sky(.02,X,c0,fr,ci);c=mix(c,hz,exp(-abs(e)/.035)*.65*(.4+.6*c0));
  c=mix(c,vec3(.86,.765,.735)*(.86+.14*c0),wP*.34*exp(-max(e,-.12)*max(e,-.12)*9.)*smoothstep(4.,60.,e<0.?r:200.)); // fog, in the pale one
  stands(ci,vec3(rd.x,e,rd.z),h,sl,c);return c;}
// eyes, getting used to it. In the dark the reds go first, and what's left is mostly blue (Purkyne, 1819, looking at his flowers before breakfast)
vec3 eyes(vec3 c,float a){float v=max(dot(c,vec3(.010,.20,.95)),0.),l=dot(c,vec3(.3,.6,.1));a*=1.-.75*smoothstep(.16,.55,l);return c*(1.-.84*a)+a*vec3(.07,.20,1.)*(1.5*v/(v+.20))*.60;}
`;
const RAYS = `uniform mat4 uFdV;uniform vec3 uCam;vec3 look(vec2 u){vec4 h=uFdV*vec4(u*2.-1.,.5,1.);return normalize(h.xyz/h.w-uCam);}`;
// the slow, soft part, worked out small. uFdIw: from the back of the picture you're nearest to the long floor
const FIELD_F = `layout(location=0) out vec4 o; in vec2 vUv; uniform sampler2D uFdW; uniform vec4 uFdWin,uFdIw; uniform vec3 uFdE; uniform float uFdTilt; ${RAYS} ${PLAN} ${PAINT} ${INSIDE}
void main(){vec4 T=PIC[uFdAct],dm=DIM[uFdAct];vec3 ro=loc(T,uCam),rd=locd(T,look(vUv));float w=uFdIn.x;vec4 a=vec4(0.);vec3 b=vec3(0.);bool out_=ro.z>0.;
  vec3 X=vec3(0.);if(out_){float t=rd.z<-1e-4?-ro.z/rd.z:1e4;X=ro+rd*min(t,400.);}if(uFdAct==2){float c=cos(uFdTilt),s=sin(uFdTilt);vec2 p=X.xy-vec2(0.,7.74);X.xy=vec2(c*p.x+s*p.y,c*p.y-s*p.x)+vec2(0.,7.74);}X.xy=vec2(X.x,X.y-${F1(EYE)})/dm.w+vec2(0.,${F1(EYE)});
  vec2 u=uFdWin.x>.5?vUv:(X.xy-vec2(0.,9.))/22.+.5;vec4 s=vec4(0.);if(u==clamp(u,0.,1.))s=textureLod(uFdW,u,0.);vec2 e=vec2(1./160.,0.);
  vec2 gr=vec2(textureLod(uFdW,u+e.xy,0.).z-textureLod(uFdW,u-e.xy,0.).z,textureLod(uFdW,u+e.yx,0.).z-textureLod(uFdW,u-e.yx,0.).z);
  if(w<1.&&out_&&length(max(abs(X.xy-vec2(0.,9.))-vec2(7.,7.6),0.))*dm.w>uFdWin.z){o=vec4(0.);return;}
  if(w<1.){a=picture(X,normalize(X-uFdE),s.xy+gr*2.2);a.rgb*=uFdDo.z;}
  if(w>0.){vec3 d=vec3(uFdIw.x*rd.x,rd.y,uFdIw.x*rd.z),c=vec3(uFdIw.x*ro.x+uFdIw.y,ro.y,uFdIw.x*ro.z+uFdIw.z);b=inside(d,c,(s.xy+gr*2.2)*.05);b=eyes(b*uFdDo.w,uFdIn.z);}
  o=vec4(mix(a.rgb,b,w),a.a);}`;
// the picture as it is when nobody's looking, kept for later. One quarter of a big sheet each
const BAKE_F = `layout(location=0) out vec4 o; in vec2 vUv; ${PAINT}
void main(){vec3 X=vec3((vUv-.5)*${F1(TILE)}+vec2(0.,9.),0.);vec4 a=picture(X,normalize(X-E0),vec2(0.));o=vec4(sqrt(clamp(a.rgb,0.,1.)),a.a);}`;
// what fingers do to it: it gets dragged about, it ripples, and it heals
const WET_F = `layout(location=0) out vec4 o; in vec2 vUv; uniform sampler2D tW; uniform vec4 uP,uQ; uniform vec2 uK;
void main(){vec2 e=vec2(1./160.,0.);vec2 d=vUv-uP.xy;d.x*=uQ.z;float g=exp(-dot(d,d)/(uQ.x*uQ.x));vec4 s=texture(tW,vUv-uP.zw*g*uQ.w);vec4 l=texture(tW,vUv-e.xy),r=texture(tW,vUv+e.xy),t=texture(tW,vUv+e.yx),b=texture(tW,vUv-e.yx);
  s.xy=mix(s.xy,(l.xy+r.xy+t.xy+b.xy)*.25,.12);s.xy=(s.xy-uP.zw*g*uQ.w*uK.x)*uK.y;s.w+=((l.z+r.z+t.z+b.z)*.25-s.z)*1.1;s.w*=.975;s.w-=s.z*.004;s.z+=s.w-uQ.y*g;s.z*=.995;o=clamp(s,-6.,6.);}`;
// what's been trodden in, on a plan of the whole floor. A shoe, a bare foot, or a puddle
const MAP = [-96, -1, 192, 114], STAMP_V = `uniform vec4 uAt;out vec2 vP;void main(){vP=position.xy*1.25;float c=cos(uAt.z),s=sin(uAt.z);vec2 p=vP*uAt.w;p=vec2(c*p.x+s*p.y,s*p.x-c*p.y)+uAt.xy;gl_Position=vec4((p-vec2(${F1(MAP[0])},${F1(MAP[1])}))/vec2(${F1(MAP[2])},${F1(MAP[3])})*2.-1.,0.,1.);}`;
const STAMP_F = `layout(location=0) out vec4 o;in vec2 vP;uniform vec4 uC,uHow;uniform sampler2D uFdB;
void main(){vec2 p=vP;p.x*=uHow.y;float d;vec4 n=(texture(uFdB,p*.08+uHow.zw)-.5)*6.71;
  if(uHow.x<.5){vec2 q=p-vec2(.03+.05*p.y,.38);d=(length(q/vec2(.31,.52))-1.)*.31;float h=(length((p-vec2(-.01,-.60))/vec2(.24,.28))-1.)*.24;d=min(d,h);}
  else if(uHow.x<1.5){d=(length((p-vec2(.02,.30))/vec2(.30,.30))-1.)*.28;d=min(d,(length((p-vec2(.09,-.10))/vec2(.15,.45))-1.)*.15);d=min(d,(length((p-vec2(.0,-.58))/vec2(.22,.25))-1.)*.22);for(int i=0;i<5;i++){float f=float(i);d=min(d,length(p-vec2(-.24+.125*f,.76-.030*f*f*.6-.02*f))-(i==0?.10:.065));}}
  else d=(length(p)-.72)*.5+.10*n.y+.05*n.x;
  float a=smoothstep(.09,-.09,d+.012*n.z)*uC.a;o=vec4(uC.rgb*a,a);}`;

const C_WALL = CODE.wall, SOUL = CODE.soul;
const DRAW = noise => /* glsl */`layout(location=0) out vec4 o; in vec2 vUv;
uniform highp sampler2D tA; uniform sampler2D tB,tC,uFdF,uFdW,uFdB,uFdLab,uFdP0,uFdTile,uFdMap; uniform vec2 uRes; uniform float uPx,uAsp,uTime; uniform vec3 uFw; uniform mat3 uFdR; uniform int uFdAct;
uniform vec4 uFdRoom,uFdMode,uFdIn,uFdDo,uFdTouch,uFdPool,uFdPoolC,uFdDrip[4],uFdDripC[4],uFdMark[10],uFdMarkC[10],uFdMarkN[10],uFdBlob[8],uFdMe,uFdLid; uniform float uFdDay[5],uFdShow[4],uFdGlow[4],uFdTilt,uFdKn[4]; uniform vec3 uFdUp[4],uFdLow[4];
${RAYS}${noise}${PLAN}
${list_('vec4', 'RM', ROOMS.map(r => vec(r[0], r[1], r[2], r[3])))}${list_('float', 'RH', ROOMS.map(r => F1(r[4])))}${list_('int', 'OF', OF)}${list_('vec2', 'LB', HUNG.map(h => vec(...h.label)))}
const vec3 SUN=${vec(SUN.x, SUN.y, SUN.z)};
int rm(vec3 P){return P.z>86.?4:P.z>66.?3:P.x<-33.?1:P.x>33.?2:0;}
// smooth enough to blow up: a soft picture kept small, brought back full size without a stair in it
vec3 big(sampler2D t,vec2 u){vec2 s=vec2(textureSize(t,0)),p=u*s-.5,i=floor(p),f=p-i;vec2 w0=f*(f*(3.-f)-3.)+1.,w1=f*f*(3.*f-6.)+4.,w3=f*f*f,w2=6.-w0-w1-w3;w0/=6.;w1/=6.;w2/=6.;w3/=6.;vec2 a=w0+w1,b=w2+w3,p0=(i-1.+w1/a+.5)/s,p1=(i+1.+w3/b+.5)/s;
  return (textureLod(t,p0,0.).rgb*a.x+textureLod(t,vec2(p1.x,p0.y),0.).rgb*b.x)*a.y+(textureLod(t,vec2(p0.x,p1.y),0.).rgb*a.x+textureLod(t,p1,0.).rgb*b.x)*b.y;}
vec3 disp(vec3 x){x=max(x,0.);return mix(x*12.92,1.055*pow(x,vec3(1./2.4))-.055,step(.0031308,x));}
float px_; // how big a pixel is, one unit away
vec4 br(vec2 p,float w){return (textureLod(uFdB,p/16.,max(0.,log2(w*32.)))-.5)*6.71;}
// how much light a bright oblong on the wall throws on this spot. Exact, for a flat even one (Lambert, 1760)
float edgeE(vec3 a,vec3 b,vec3 n){vec3 c=cross(a,b);float l=length(c);return l<1e-6?0.:acos(clamp(dot(a,b),-.99999,.99999))*dot(c/l,n);}
float lit(vec3 P,vec3 n,vec4 r){vec3 a=normalize(vec3(r.x,r.z,0.)-P),b=normalize(vec3(r.y,r.z,0.)-P),c=normalize(vec3(r.y,r.w,0.)-P),d=normalize(vec3(r.x,r.w,0.)-P);return abs(edgeE(a,b,n)+edgeE(b,c,n)+edgeE(c,d,n)+edgeE(d,a,n))/6.28318*step(0.,dot(n,normalize(vec3(clamp(P.x,r.x,r.y),(r.z+r.w)*.5,0.)-P))+.9);}
// long blocks of wood laid like the bones of a fish. xy: along and across this one, z: which one
vec4 bones(vec2 p){const float n=6.;p=mat2(.7071,-.7071,.7071,.7071)*p/.42;vec2 i=floor(p),f=p-i;float k=mod(i.x-i.y,2.*n);if(k<n)return vec4((k+f.x)/n,f.y,h21(vec2(i.x-k,i.y)),0.);k-=n;return vec4((n-1.-k+f.y)/n,f.x,h21(vec2(i.x,i.y+k)+91.7),1.);}
float soft(vec2 p,vec2 h,float r){vec2 q=abs(p)-h;float d=length(max(q,0.))+min(max(q.x,q.y),0.);return 1.-smoothstep(-r*.6,r,d);}
// a hand, a bit bigger than life
float hand(vec2 p,float s){p/=s;float d=length(p*vec2(1.,.9)-vec2(0.,-.12))-.30;for(int i=0;i<4;i++){float a=(float(i)-1.5)*.20;vec2 r=vec2(cos(a)*p.x-sin(a)*p.y,sin(a)*p.x+cos(a)*p.y);float l=.80-.07*abs(float(i)-1.6);d=min(d,length(vec2(r.x-(float(i)-1.5)*.045,r.y-clamp(r.y,.1,l)))-.066);}vec2 r=p-vec2(-.30,-.10);d=min(d,length(r-vec2(-.72,.69)*clamp(dot(r,vec2(-.72,.69)),0.,.36))-.075);return d*s;}
float drip(vec2 P,int i){vec4 d=uFdDrip[i];float o=0.;if(uFdDripC[i].a<=0.||abs(P.x-d.x)>1.)return 0.;for(int j=0;j<2;j++){float f=float(j);float x=P.x-d.x-f*.42-.10*sin(P.y*.9+d.x*9.+f*2.)-.03*sin(P.y*3.1+d.x*3.),y1=mix(d.z,d.y,f*.45);float w=(.30-.12*f)*(.75+.25*sin(P.y*1.3+d.x*5.))+.07*exp(-pow((P.y-y1-.2)/.25,2.));o=max(o,(1.-.35*f)*smoothstep(w,w*.35,abs(x))*smoothstep(y1-.06,y1+.16,P.y)*smoothstep(d.y+.3,d.y-2.6,P.y));}return o*uFdDripC[i].a;}
// it goes over the wall the way it went on the canvas: a wide wet brush, in arcs, and then it soaks
float laid(vec2 p){float x=textureLod(uFdP0,p/${F1(TILE)},2.).r;return 3.*x*x-.8;}
float soak(vec2 p){return .95*laid(p*.30+3.)+.62*laid(vec2(-p.y,p.x)*.62+7.)+.30*laid(p*1.55);}
// how far the paint's crept from the picture you're standing in front of. L: this spot, from the picture's side
float creep(vec3 L,int k){vec4 d=DIM[uFdAct];float fr=uFdRoom.z,g=k==2?length(vec2(max(abs(L.x)-d.x,0.),max(L.z,0.)+d.y*.7)):length(vec2(max(abs(L.x)-d.x,0.),max(max(d.y-L.y,L.y-d.z),0.)))+max(L.z,0.);if(g>fr*1.8+4.)return 0.;float x=clamp((fr-g+soak(k==2?L.xz:L.xy+L.z)*(1.05+.16*max(fr,0.)))/(2.4+.40*max(fr,0.))+1.3*smoothstep(0.,2.6,fr)*exp(-g/.7),0.,1.);return x*x*(3.-2.*x);}
// the last of the sun, in at the long windows. Follow the light back: out through a doorway if you have to, then through the glass
float stood(vec3 P,vec2 at,float k,float up){vec2 d=at-P.xz;float s=dot(d,SUN.xz)/dot(SUN.xz,SUN.xz);if(s<=.5||s>70.)return 1.;float y=(P.y+SUN.y*s)/k+up,x=abs(d.x*SUN.z-d.y*SUN.x)/length(SUN.xz)/k,b=y<2.9?.55+.05*sin(y*2.):y<5.0?.80:y<5.55?mix(.80,.24,(y-5.)/.55):.40*sqrt(max(0.,1.-pow((y-6.1)/.66,2.))),r=(.05+s*.013)/k;return 1.-.92*smoothstep(b+r,b-r,x)*smoothstep(6.76+r,6.76-r,y);}
float thru(vec3 o,vec3 c,vec3 h){vec3 a=(c-h-o)/SUN,b=(c+h-o)/SUN,m=min(a,b),M=max(a,b);return smoothstep(0.,.4,min(min(M.x,M.y),M.z)-max(max(max(m.x,m.y),m.z),.05));}
float sunny(vec3 P,vec3 n){float nl=dot(n,SUN);if(nl<=0.||P.z>83.9)return 0.;float a=1.;
  if(P.z<67.9){float t=max(64.-P.z,0.)/SUN.z,u=(68.-P.z)/SUN.z;vec3 q=P+SUN*t,w=P+SUN*u;float c=65.*floor(q.x/65.+.5),r=.05+t*.010;a=smoothstep(r,-r,max(abs(q.x-c)-6.,q.y-16.))*smoothstep(r,-r,max(abs(w.x-c)-6.,w.y-16.));if(a<=0.)return 0.;}
  float t=(84.-P.z)/SUN.z;vec3 q=P+SUN*t;float i=floor(q.x/16.+.5),x=q.x-16.*i,r=.04+t*.011;if(i==2.||abs(i)>5.)return 0.;
  a*=smoothstep(r,-r,max(abs(x)-${F1(PANE[0])},max(${F1(PANE[1])}-q.y,q.y-${F1(PANE[2])})));a*=1.-.9*(smoothstep(.16+r,.16-r,abs(x)))*min(1.,.16/r);float y=abs(fract((q.y-${F1(PANE[1])})/4.8+.5)-.5)*4.8;a*=1.-.9*smoothstep(.13+r,.13-r,y)*min(1.,.13/r);
  if(uFdMe.w>0.)a*=stood(P,uFdMe.xy,1.,0.);
  if(P.z<64.&&P.x>35.){ // the bench in the end room's right in the way of it, and so's whoever is on it
    vec3 o=P-vec3(71.,0.,35.);a*=(1.-.95*thru(o,vec3(0.,1.72,0.),vec3(1.15,.15,4.5)))*(1.-.95*thru(o,vec3(0.,.79,3.5),vec3(.95,.79,.17)))*(1.-.95*thru(o,vec3(0.,.79,-3.5),vec3(.95,.79,.17)));}
  if(uFdBlob[4].w>0.)a*=stood(P,uFdBlob[4].xy,1.,(1.-uFdBlob[4].w)*3.7);if(uFdBlob[6].w>0.)a*=stood(P,uFdBlob[6].xy,.64,0.);
  return a*pow(nl,.55);}
vec3 gallery(vec3 P,vec3 n,int k,vec3 alb,vec3 rd,float fp){
  int r=rm(P),pk=OF[r];vec4 R=RM[r];float H=RH[r],day=uFdDay[r];vec2 c=vec2(R.x+R.y,R.z+R.w)*.5,h=vec2(R.y-R.x,R.w-R.z)*.5;vec3 L=pk<0?vec3(0.,0.,99.):loc(PIC[pk],P),nl=pk<0?n:locd(PIC[pk],n);vec4 dm=DIM[max(pk,0)];bool front=pk>=0&&L.z<.6;
  vec4 B=vec4(0.);vec3 wet=vec3(0.);float wetA=0.,gloss=0.;
  if(k==1){vec2 q=(P.xy+P.zz*vec2(1.,0.))*.21;alb*=1.+.045*(textureLod(uFdP0,q/16.4+.3,1.).r-.56)+.05*(textureLod(uFdP0,q.yx*vec2(-.43,.43)/16.4,1.).r-.56);}
  if(k==2){vec4 h_=bones(P.xz);float gz=max(.12,-rd.y);float near=smoothstep(.55,.12,fp/.42/gz*.5);B=br(vec2(P.x*.25+h_.z*9.,P.z*.25),fp);float j=min(min(h_.y,1.-h_.y)*.42,min(h_.x,1.-h_.x)*2.5);float ft=fp/max(.1,-rd.y),jw=max(.03,ft);near*=smoothstep(.40,.10,ft);alb*=(.80+.36*(h_.z-.5)*near+.05*B.x)*(1.-.5*(.03/jw)*(1.-smoothstep(0.,jw,j)));alb*=mix(vec3(1.),mix(vec3(1.05,1.,.94),vec3(.95,1.,1.06),h_.z),near*.6);gloss=1.7+.5*(h_.z-.5)*near;}
  if(k==3||k==5||k==12){B=br(vec2(P.x*.5+P.z*.7,P.y*4.+P.z*3.),fp*2.);alb*=1.+.12*B.w+.05*B.x;gloss=.12;}
  if(k==4){vec2 q=P.xy+P.z*vec2(.45,.3);float a=laid(q*2.1+2.),c_=laid(vec2(-q.y,q.x)*4.3);alb*=max(1.+.55*a+.35*c_,.3);alb=mix(alb,(alb+.014)*vec3(1.25,.98,.82),smoothstep(.15,-.45,a)*.6);alb+=vec3(.016,.018,.024)*smoothstep(.05,.5,c_)+vec3(.012,.013,.018)*smoothstep(.1,.6,a);} // the same brush did him
  if(k==7){float kx=dm.x+2.15;vec2 q=L.xy-vec2(kx,${F1(KNOB[1])}),w=abs(q)-vec2(.20,.32);float e=smoothstep(-.012,.03,max(w.x,w.y)),c_=length(vec2(q.x,abs(q.y)-.275));alb=vec3(.70,.47,.17)*(1.+.14*br(q*vec2(2.,26.),fp).w*.3);if(L.z<.055){alb*=1.-.55*soft(q,vec2(.045,.10),.05);alb*=1.-.5*soft(q-vec2(.03,uFdKn[pk]*.17-.03),vec2(.05,.09),.09);alb*=1.-.55*smoothstep(.030,.024,c_);alb*=1.+.75*smoothstep(.022,.016,c_)*step(.004,abs(q.x*.8+(abs(q.y)-.275)*.6));}}
  if(k==6&&pk>=0){vec2 q=(L.xy-LB[pk])/vec2(1.7,1.12)+.5;if(L.z>.03)alb*=textureLod(uFdLab,(clamp(q,.004,.996)+vec2(float(pk&1),float(1-(pk>>1)))*1.)*.5*vec2(1.,.66)+vec2(0.,.34),max(0.,log2(fp*300.))).rgb;}
  if(k==13){if(P.x<-93.&&P.y>8.){vec2 q=vec2(-(P.z-${F1(OUT[0])})/6.,(P.y-${F1(OUT[2] + 1.6)})/1.3)+.5;float g=dot(textureLod(uFdLab,vec2(q.x,.17+q.y*.16),max(0.,log2(fp*160.))).rgb,vec3(.333));return mix(vec3(.02,.20,.10),vec3(.72,1.,.80),abs(n.x)>.5?g:0.)*(.55+.45*g)*1.3;}
    vec4 b=uFdBlob[7];vec2 v=P.xz-b.xy;float x=dot(v,normalize(vec2(n.z,-n.x)+1e-5));vec2 q=vec2(x/1.7,(P.y-1.42)/1.1)+.5;alb=vec3(.90,.60,.04);if(q==clamp(q,0.,1.)&&abs(n.y)<.6)alb=mix(alb,vec3(.02),1.-textureLod(uFdLab,vec2(q.x*.25+.002,q.y*.155+.004),max(0.,log2(fp*150.))).r);}
  if(k==11){float y=P.y/17.;float cl=br(P.xy*vec2(.11,.23)+4.,.5).x;return mix(vec3(1.16,.66,.30),vec3(.92,.80,.66),smoothstep(.05,.9,y))*(1.05+.07*cl)*1.15;} // it's all gone gold out there, whatever's out there
  // a big dull skylight overhead, going, and what the walls send on
  vec3 sun=vec3(1.02,.985,.93);float up=.5+.5*n.y,E=.30+.70*up;vec2 dq=(P.xz-c)/h;float dd=length(dq*vec2(1.,1.)),wx=min(h.x-abs(P.x-c.x),h.y-abs(P.z-c.y));
  if(k==1||k==8||k==6||k==7||k==12||k==13){float y=P.y/H;E=.62*(.50+.72*exp(-pow((y-.62)/.40,2.)));bool sx=abs(n.y)>.5?h.x-abs(P.x-c.x)<h.y-abs(P.z-c.y):abs(n.x)>.5;float al=sx?dq.y:dq.x;E*=mix(1.,.62,smoothstep(.25,1.05,abs(al)));if(!front)E*=.80;E*=1.-.34*exp(-P.y/2.2);float cn=sx?h.y-abs(P.z-c.y):h.x-abs(P.x-c.x);E*=1.-.24*exp(-max(cn,0.)/2.6);E*=1.-.20*exp(-max(H-P.y,0.)/2.);
    if(front&&k==1){E*=1.-.36*soft(L.xy-vec2(.10,(dm.y+dm.z)*.5-.14),vec2(dm.x+.05,(dm.z-dm.y)*.5+.05),.5*sqrt(dm.w));if(pk==0)E*=1.-.36*soft(L.xy-vec2(uFdBlob[0].x+.2,2.),vec2(1.3,2.),2.2)*uFdBlob[0].w;}}
  else if(k==10){vec2 q=P.xz-c,s=h*vec2(.52,.62);float bar=min(abs(fract(q.x/5.+.5)-.5)*5.,abs(fract(q.y/5.+.5)-.5)*5.);E=mix(.34,1.36,soft(q,s,.4)*(.30+.70*smoothstep(.10,.24,bar)));if(r==3)E=.46;}
  else if(k==2){E=.94*mix(1.,.44,smoothstep(.20,1.40,dd))*(1.-.40*exp(-max(wx,0.)/2.2));}
  else E*=.74*mix(1.,.62,smoothstep(.3,1.4,dd));
  if(k==2||k==3)for(int i=0;i<7;i++){vec4 b=uFdBlob[i];if(b.w<=0.)continue;if(k==2)E*=1.-.64*b.w*((i<4&&i>0)||i==5?soft(abs(PIC[OF[i-1]].x)>.5?P.xz-b.xy:(P.xz-b.xy).yx,vec2(b.z,.9),2.1):soft(P.xz-b.xy,vec2(b.z),b.z+1.));}
  if(k==7)E*=.65+1.1*pow(clamp(.5+.5*n.y+.25*nl.x,0.,1.),1.5)+.5*smoothstep(.25,-.1,abs(P.y-${F1(KNOB[1])}-.12));
  if(k==6)E*=1.4;vec3 light=sun*E*day*.81;
  float s_=k==10?0.:sunny(P,n);light+=vec3(1.36,.74,.34)*1.10*s_;
  if(r==3)light+=vec3(1.,.72,.46)*(.16+.20*exp(-max(P.z-68.,0.)/9.))*(k==10?.8:1.); // it bounces about in there
  else light+=vec3(1.,.66,.40)*.12*exp(-max(66.-P.z,0.)/16.)*smoothstep(26.,4.,abs(P.x-65.*floor(P.x/65.+.5)))*(.4+.6*up);
  if(pk>=0){float my=(dm.y+dm.z)*.5-.3*(dm.z-dm.y)*.16,gw=dm.x*.86,op=uFdGlow[pk];vec3 g=uFdUp[pk]*lit(L,nl,vec4(-gw,gw,my,dm.z-.8*dm.w))+uFdLow[pk]*lit(L,nl,vec4(-gw,gw,dm.y+.8*dm.w,my));if(L.z<.2&&(k==1||k>5))g=vec3(0.);if(k==4||k==5||k==7)g*=1.5*smoothstep(-.35,.85,dot(nl,normalize(vec3(clamp(L.x,-gw,gw),clamp(L.y,dm.y,dm.z),0.)-L)));if(k==2)g*=1.-.55*soft(L.xz-vec2(0.,uFdBlob[1+r].z<3.?17.:26.5),vec2(uFdBlob[1+r].z,2.2),2.5)*step(.01,uFdBlob[1+r].w);light+=g*op*4.2;}
  // paint that's got where it shouldn't
  if(k==2){vec2 u=(P.xz-vec2(${F1(MAP[0])},${F1(MAP[1])}))/vec2(${F1(MAP[2])},${F1(MAP[3])});vec4 m=textureLod(uFdMap,u,0.);if(m.a>.02){float nz=br(P.xz*1.7,fp).w*.10+br(P.xz*5.,fp).z*.10;float a=smoothstep(.40,.56,m.a*(1.+nz)+nz*.6);wetA=a*.94;wet=m.rgb/max(m.a,.02);gloss=mix(gloss,2.4,a);}
    if(uFdPool.w>0.){vec2 q=P.xz-uFdPool.xz;vec4 b=br(P.xz*.9+4.,fp);float an=length(q*vec2(1.,1.2))+.22*b.y+.10*b.z;float a=smoothstep(uFdPool.y,uFdPool.y-.16,an)*uFdPool.w;wet=mix(wet,uFdPoolC.rgb,a);wetA=max(wetA,a);gloss=mix(gloss,2.3,wetA);wet*=1.+.8*smoothstep(uFdPool.y-.55,uFdPool.y-.12,an)*a;}}
  for(int i=0;i<10;i++){vec4 m=uFdMark[i],c_=uFdMarkC[i];if(c_.a<=0.)continue;vec3 d=P-m.xyz;if(dot(d,d)>m.w*m.w*1.6)continue;vec3 mn=uFdMarkN[i].xyz;vec3 ux=normalize(abs(mn.y)>.6?vec3(1.,0.,0.):cross(vec3(0.,1.,0.),mn)),uy=cross(mn,ux);if(mn.y>.6)uy=vec3(0.,0.,-1.);vec2 q=vec2(dot(d,ux),dot(d,uy));float an=uFdMarkN[i].w;q=mat2(cos(an),-sin(an),sin(an),cos(an))*q;float hh=hand(q,m.w);float bb=br(q*3.+m.xy,fp).z;float a=smoothstep(.05,-.05,hh+.03*bb)*(.72+.28*smoothstep(-.02,-.12,hh+.05*bb))*c_.a*smoothstep(.0,.3,dot(n,mn));wet=mix(wet,c_.rgb,a/max(a+wetA*(1.-a),1e-3));wetA=a+wetA*(1.-a);}
  if(front&&k!=2)for(int i=0;i<4;i++)if(int(uFdDrip[i].w)==pk){float a=drip(L.xy,i);wet=mix(wet,uFdDripC[i].rgb,a);wetA=max(wetA,a);}
  alb=mix(alb,wet,wetA);
  vec3 col=alb*light+wet*wetA*.13;
  if(gloss>0.){vec3 rr=reflect(rd,n);float fz=.075+.62*pow(1.-clamp(-dot(rd,n),0.,1.),3.3);
    if(pk>=0){vec3 rl=locd(PIC[pk],rr);if(rl.z<-1e-3){float t=-L.z/rl.z;vec2 X=(L+rl*t).xy;float s=.35+t*.055,x=smoothstep(dm.x+s,dm.x-s-.4,abs(X.x)),y=smoothstep(dm.y-s,dm.y+s+.4,X.y)*smoothstep(dm.z+s,dm.z-s-.4,X.y),my=mix(dm.y,dm.z,.36);col+=mix(uFdLow[pk],uFdUp[pk],smoothstep(my-s,my+s,X.y))*x*y*fz*gloss*uFdGlow[pk]*(.62+.05*B.y);}}
    if(rr.z>1e-3&&P.z>66.&&P.z<84.){float t=(84.-P.z)/rr.z;vec3 q=P+rr*t;float i=floor(q.x/16.+.5),s=.25+t*.05;if(i!=2.&&abs(i)<=5.)col+=vec3(1.1,.70,.38)*soft(vec2(q.x-16.*i,q.y-9.4),vec2(3.7,7.2),s)*fz*gloss*(.60+.06*B.y);}
    col+=vec3(.9,.95,1.)*day*.035*gloss*pow(1.-clamp(-dot(rd,n),0.,1.),3.)*smoothstep(-.2,1.,rr.y);}
  return col;}
// how much of somebody there is at this spot, and what they're wearing
float second_;vec4 someone(ivec2 q){float a=0.,z=0.,s=0.,h=0.,l=0.;second_=0.;for(int i=0;i<5;i++){ivec2 p=clamp(q+ivec2(i==1?1:i==2?-1:0,i==3?1:i==4?-1:0),ivec2(0),ivec2(uRes)-1);vec4 b=texelFetch(tB,p,0);if(int(b.b*16.+.5)!=${SOUL})continue;float w=i==0?2.:1.;vec3 c=1.-texelFetch(tC,p,0).rgb;w*=b.a;a+=w;h+=c.g*w;l+=c.b*w;z+=texelFetch(tA,p,0).z*w;s+=w;}if(s<=.003)return vec4(0.);second_=l/s;return vec4(a/6.,z/s,s/6.,h/s);}
vec3 field(ivec2 q,vec2 u,bool sharp){if(textureSize(uFdF,0).x==int(uRes.x)){vec3 F=texelFetch(uFdF,q,0).rgb;if(sharp){ivec2 e=ivec2(1,0),h=ivec2(uRes)-1;F=clamp(F*1.4-.1*(texelFetch(uFdF,min(q+e.xy,h),0).rgb+texelFetch(uFdF,max(q-e.xy,ivec2(0)),0).rgb+texelFetch(uFdF,min(q+e.yx,h),0).rgb+texelFetch(uFdF,max(q-e.yx,ivec2(0)),0).rgb),F*.7,F*1.4);}return F;}return big(uFdF,u);}
// one of the pictures. X: where on the wall, w: how much wall there is to a pixel
vec3 canvas(int i,vec3 X,float w,float t,ivec2 q,vec2 uv){float k=DIM[i].w;vec2 c=vec2(X.x,X.y-${F1(EYE)})/k+vec2(0.,${F1(EYE)}),a=clamp((c-vec2(0.,9.))/${F1(TILE)}+.5,.004,.996);vec4 T=textureLod(uFdTile,(a+vec2(float(i&1),float(i>>1)))*.5,clamp(log2(w/k*64.),0.,6.));vec3 R=T.rgb*T.rgb*uFdShow[i];
  if(i==uFdAct&&uFdMode.x<.5&&uFdMode.y>0.)R=mix(R,field(q,uv,true),uFdMode.y);
  // the cloth. It shows most where there's least on it
  float pt=.05,near=smoothstep(.40,.06,w/pt)*smoothstep(.12,1.6,t)*min(.08+1.7*T.a,1.)*(i==uFdAct?1.-uFdIn.x:1.);if(near>0.){vec4 B=br(X.xy*1.7+.37,w);vec2 g=X.xy/pt+.12*B.yz,j=floor(g),f=fract(g)-.5;float o_=mod(j.x+j.y,2.);vec2 h=o_>.5?f:f.yx;float th=sqrt(max(0.,1.-4.*h.x*h.x*.92))*(.72+.28*cos(h.y*3.14159));float hole=smoothstep(.36,.5,abs(f.x))*smoothstep(.36,.5,abs(f.y));R=pow(max(R,1e-4),vec3(1.+near*(.42*(.62-th)+.5*hole)));R*=1.+near*.10*(th-.6);}
  if(uFdIn.x<.9)for(int j=0;j<4;j++)if(int(uFdDrip[j].w)==i){float dr=drip(X.xy,j);R=mix(R,uFdDripC[j].rgb*uFdShow[i],dr*.5);}
  return R;}
// one spot of the building, whatever's there
bool none_;vec3 shade(ivec2 q){none_=false;
  vec4 a=texelFetch(tA,q,0),b=texelFetch(tB,q,0);vec2 uv=(vec2(q)+.5)/uRes;vec3 ro=uCam,rd=look(uv);int k=a.z>0.?int(b.b*16.+.5):0;if(k==${SOUL})k=0;float t=k>0?a.z/max(dot(rd,uFw),1e-3):1e5;
  int ci=-1;float ct=t*1.004+.12,cv=0.,cw=0.;vec3 CX=vec3(0.);
  for(int i=0;i<4;i++){vec3 L=loc(PIC[i],ro),D=locd(PIC[i],rd);if(D.z>-1e-4||L.z<=0.)continue;float tt=-L.z/D.z;if(tt>ct)continue;vec3 X=L+D*tt;vec4 d=DIM[i];if(i==2){float c=cos(uFdTilt),s=sin(uFdTilt);vec2 p=X.xy-vec2(0.,7.74);X.xy=vec2(c*p.x+s*p.y,c*p.y-s*p.x)+vec2(0.,7.74);}float fw=max(tt*px_,1e-4);float c=clamp(.5+min(d.x-abs(X.x),min(X.y-d.y,d.z-X.y))/fw,0.,1.);if(c>0.||(k==0&&abs(X.x)<d.x+3.&&X.y>d.y-3.&&X.y<d.z+3.)){ci=i;ct=tt;cv=c;cw=fw;CX=X;}}
  vec3 col=vec3(0.);
  if(cv<1.){vec3 P,n,alb;if(k==0){if(ci<0){none_=true;return vec3(0.);}k=1;P=ro+rd*ct;t=ct;n=vec3(PIC[ci].y,0.,PIC[ci].x);alb=vec3(.66,.6435,.614)*.66*1.25;}
    else{n.xy=a.xy*2.-1.;n.z=sqrt(max(0.,1.-dot(n.xy,n.xy)));n=uFdR*n;P=ro+rd*t;vec4 c=texelFetch(tC,q,0);alb=c.rgb*b.g*2.;alb*=alb*1.25;
      if(k==1){if(abs(n.x)>.7){n=vec3(sign(n.x),0.,0.);float w=floor(P.x*2.+.5)*.5;t=(w-ro.x)/(abs(rd.x)<1e-5?1e-5:rd.x);P=ro+rd*t;P.x=w;}else if(abs(n.z)>.7){n=vec3(0.,0.,sign(n.z));float w=floor(P.z*2.+.5)*.5;t=(w-ro.z)/(abs(rd.z)<1e-5?1e-5:rd.z);P=ro+rd*t;P.z=w;}P+=n*.02;}
      if(k==2){n=vec3(0.,1.,0.);t=-ro.y/min(rd.y,-1e-4);P=ro+rd*t;P.y=0.;}}
    col=gallery(P,n,k,alb,rd,t*px_);vec3 L=loc(PIC[uFdAct],P);float cr=0.;if(uFdMode.x<.5&&uFdRoom.z>-1.9)cr=k==1||k==2||k==10||k==8?(loc(PIC[uFdAct],ro).z>0.?creep(L,k):0.):uFdRoom.w;if(cr>0.)col=mix(col,field(q,uv,false),cr);}
  if(cv>0.)col=mix(col,canvas(ci,CX,cw,ct,q,uv),cv);
  return col;}
// and without a stair up the side of anything
vec3 clean(ivec2 q){vec3 c=shade(q);vec4 a=texelFetch(tA,q,0);float z=a.z<=0.?1e4:a.z;int k=int(texelFetch(tB,q,0).b*16.+.5);bool met=false;ivec2 h=ivec2(uRes)-1;ivec2 e[4]=ivec2[4](ivec2(1,0),ivec2(-1,0),ivec2(0,1),ivec2(0,-1));if(none_){for(int i=0;i<4&&none_;i++)c=shade(clamp(q+e[i],ivec2(0),h));return c;}for(int i=0;i<4;i++){ivec2 p=clamp(q+e[i],ivec2(0),h);vec4 a1=texelFetch(tA,p,0);float z1=a1.z<=0.?1e4:a1.z;int k1=int(texelFetch(tB,p,0).b*16.+.5);if(k1!=k||abs(z1-z)>.03*min(z,z1)||(k!=2&&length(a1.xy-a.xy)>.12))met=true;}
  if(met){vec3 s=c*2.;for(int i=0;i<4;i++)s+=shade(clamp(q+e[i],ivec2(0),h));c=s/6.;}return c;}
void main(){ivec2 q=ivec2(gl_FragCoord.xy);vec2 sw=vec2(0.);px_=uFdMode.z;if(uFdMode.w>0.){vec2 e=vec2(1./160.,0.);sw=vec2(textureLod(uFdW,vUv+e.xy,0.).z-textureLod(uFdW,vUv-e.xy,0.).z,textureLod(uFdW,vUv+e.yx,0.).z-textureLod(uFdW,vUv-e.yx,0.).z)*uFdMode.w;q=clamp(q+ivec2(sw*uRes.y),ivec2(0),ivec2(uRes)-1);}
  vec3 col;if(uFdMode.x<.5)col=clean(q);
  else{ // and from in there. The building's only somewhere you can see through a hole in the weather
    vec3 ro=uCam,rd=look(vUv+sw);col=field(q,vUv,false);vec3 L=loc(PIC[uFdAct],ro),D=locd(PIC[uFdAct],rd);vec4 d=DIM[uFdAct];float tw=-L.z/(abs(D.z)<1e-5?1e-5:D.z),cov=0.;if(L.z<0.&&D.z>0.&&uFdIn.w>0.){vec3 X=L+D*tw;if(uFdAct==2){float c=cos(uFdTilt),s=sin(uFdTilt);vec2 p=X.xy-vec2(0.,7.74);X.xy=vec2(c*p.x+s*p.y,c*p.y-s*p.x)+vec2(0.,7.74);}float fw=max(tw*px_,1e-4);cov=clamp(.5+min(d.x-abs(X.x),min(X.y-d.y,d.z-X.y))/fw,0.,1.);
      if(uFdTouch.z>0.)cov*=smoothstep(uFdTouch.z-1.2-.10*uFdTouch.z,uFdTouch.z+.25,length(X.xy-uFdTouch.xy)+soak(X.xy*1.3)*(.35+.12*uFdTouch.z)); // and in it all comes
      if(cov>0.)col=mix(col,clean(q)*1.5,cov*uFdIn.w);}
    vec4 s=someone(q);if(s.x>0.){float ds=s.y/max(dot(rd,uFw),1e-3);if(!(cov>.5&&ds>tw)){float T=exp(-max(ds-14.,0.)/uFdRoom.y);vec3 dark=col*mix(mix(vec3(.10,.085,.12),vec3(.40,.30,.34),second_),vec3(.62,.50,.46),s.w)+vec3(.010,.004,.012)+vec3(.030,.018,.030)*(1.-smoothstep(.005,.08,dot(col,vec3(.3,.6,.1))))+uFdRoom.x*mix(vec3(.10,.09,.12),vec3(.34,.24,.20),max(s.w,second_));float a_=s.x*(rd.y<0.&&(ro.y+rd.y*ds)<${F1(GROUND)}?.42*exp(-(${F1(GROUND)}-ro.y-rd.y*ds)/5.):1.);col=mix(col,dark,clamp(a_*T,0.,1.));}}
  }
  col=disp(col);
  // cotton, all over, very faint. Then enough grit that no two neighbours ever agree
  float cl=(vn(gl_FragCoord.xy*vec2(.9,.11)/uPx)+vn(gl_FragCoord.xy*vec2(.11,.9)/uPx+40.)-1.);col*=1.+.016*cl;
  if(uFdLid.x>0.){vec2 u=vUv*2.-1.;float y=abs(u.y)*(1.+.22*u.x*u.x),l=1.-uFdLid.x*1.12;col*=smoothstep(l+.12,l-.10,y);}
  float r1=h21(gl_FragCoord.xy+.5),r2=h21(gl_FragCoord.xy+71.3),r3=h21(gl_FragCoord.xy+133.1);col+=(vec3(r1+r2,r2+r3,r3+r1)-1.)*2.4/255.;
  o=vec4(clamp(col,0.,1.),1.);}`;

const UN = {};
const fieldHand = noise => DRAW(noise);
export const info = { lights: 1, draw: fieldHand, hand: { id: 'field2', u: UN } };
// ---- everybody inside. Four or five wet strokes each, on a card that turns to face you. x is across, y is up, in metres; the third number's how wide the brush is there
const CELL = [128, 256], SHEET = [8, 4];
// how somebody's put together, seen from behind (or from the front, if f). Every stroke: the points it goes through, what it's for (0 dark, 1 skin, 2 the lighter colour, 3 the light catching them), how solid, how soft
function person(o, f) {
  const S = [], m = f ? -1 : 1, d = (pts, c = 0, op = .92, soft = .022, hem = -9) => S.push({ p: pts.map(([x, y, r]) => [((o.x || 0) + x * (o.k || 1)) * m, y * (o.k || 1), r * (o.k || 1)]), c, op, soft: soft * (o.k || 1) ** .5, hem: hem * (o.k || 1) });
  const s = (o.sway || 0) * 1.35, w = o.w ?? 1, hem = o.hem ?? .5, hw = (o.hw ?? .19), t = o.tilt || 0, b = o.bend || 0, hx = s * -.35 + t * .10 + b, sh = o.sh || 0, stand = o.leg ?? 1; // which leg's doing the work
  // legs first, so the coat goes over them
  const hy = max(hem, .30) + .18, lc = o.bare ? 1 : 0, lo = o.bare ? .62 : .95; if (!o.long) { d([[s * .9 + .060 * stand, hy, .080], [s + .058 * stand, .46, .058], [s + .05 * stand, .14, .042], [s + .06 * stand, .045, .044]], lc, lo, .02); d([[s * .9 - .062 * stand, hy, .080], [s - .105 * stand, .48, .054], [s - .115 * stand, .15, .040], [s - .15 * stand, .045, .042]], lc, lo * .94, .024); }
  // the coat, in one go from the collar to the hem
  const c0 = o.pale ? 2 : 0, he = hem > .7 ? .05 : .020; d([[hx * .8, 1.505, .050 * w], [hx * .65, 1.455, .086 * w], [hx * .5, 1.395, .128 * w], [hx * .35, 1.30, .160 * w], [s * .4, 1.16, .165 * w], [s * .8, 1.00, .160 * w], [s, .5 * (1 + hem) - .05, .5 * (.160 * w + hw)], [s * .8, hem + .02, hw]], c0, 1, .020, hem);
  d([[hx * .5 - .02, 1.40, .10 * w], [s * .5 + .02, 1.05, .12 * w], [s, hem + .10, hw * .8]], c0, .8, .04, hem); // and again while it's wet
  const arm = (k, how) => { const X = .132 * k * w + hx * .4, Y = 1.345 + sh * k; if (how === 'down') d([[X, Y, .056], [X + .055 * k, 1.12, .054], [X + .062 * k, .90, .040]], o.pale ? 2 : 0, .9); if (how === 'down') d([[X + .064 * k, .845, .026], [X + .060 * k, .80, .024]], 1, .8, .014);
    if (how === 'pocket') d([[X, Y, .056], [X + .094 * k, 1.13, .050], [X + .040 * k, .955, .048]], o.pale ? 2 : 0, .92);
    if (how === 'cross') d([[X, Y, .058], [X + .060 * k, 1.17, .056], [X - .10 * k, 1.12, .050]], o.pale ? 2 : 0, .9);
    if (how === 'back') { d([[X, Y, .056], [X + .07 * k, 1.15, .052], [X - .10 * k, .96, .038]], o.pale ? 2 : 0, .9); if (!f) d([[X - .12 * k, .95, .034], [X - .15 * k, .94, .030]], 1, .75, .014); }
    if (how === 'chin') { d([[X, Y, .056], [X + .07 * k, 1.17, .052], [X - .02 * k, 1.20, .046], [hx + .035 * k, 1.47, .034]], o.pale ? 2 : 0, .9); if (f) d([[hx + .045 * k, 1.50, .028], [hx + .02 * k, 1.53, .024]], 1, .8, .014); }
    if (how === 'stick') { d([[X, Y, .056], [X + .10 * k, 1.12, .050], [X + .15 * k, .93, .036]], o.pale ? 2 : 0, .9); d([[X + .155 * k, .90, .026], [X + .16 * k, .88, .024]], 1, .8, .014); d([[X + .155 * k, .90, .011], [X + .185 * k, .45, .010], [X + .20 * k, .03, .009]], 0, .85, .008); }
    if (how === 'hold') { d([[X, Y, .052], [X + .10 * k, 1.13, .048], [X + (o.reach || .16) * k, .92, .036]], o.pale ? 2 : 0, .9); }
    if (how === 'up') { d([[X, Y, .050], [X + .12 * k, 1.42, .044], [X + (o.reach || .2) * k, 1.62, .036]], o.pale ? 2 : 0, .9); }
  }; const [A, B] = o.arms || ['down', 'down']; arm(-1, A); arm(1, B);
  // the head, tipped
  const T = (x, y) => [hx + x + t * (y - 1.55) * 1.1, y - .012 - abs(t) * .02 - abs(b) * .9], H = (pts, c, op, so) => d(pts.map(([x, y, r]) => [...T(x, y), r]), c, op, so);
  H([[0, 1.49, .050], [0, 1.55, .050]], f ? 1 : 0, f ? .7 : .95, .018); H([[0, 1.58, .068], [0, 1.65, .080]], 0, 1, .016); if (!f) H([[-.012, 1.515, .030], [.012, 1.515, .030]], 1, .55, .014); if (f) H([[.004, 1.565, .048], [.002, 1.625, .056]], 1, .9, .018);
  if (!f && o.hair === 'bald') H([[0, 1.60, .058], [0, 1.67, .066]], 1, .75, .02); if (o.hair === 'long') H([[-.02, 1.66, .080], [.0, 1.56, .088], [.01, 1.40, .070], [.0, 1.30, .045]], 0, f ? .0 : .9, .022); if (o.hair === 'long' && f) for (const k of [-1, 1]) H([[.05 * k, 1.68, .040], [.075 * k, 1.56, .034], [.085 * k, 1.38, .024]], 0, .9, .018);
  if (o.hair === 'bun') H([[.01, 1.735, .042], [.0, 1.75, .040]], 0, .9, .016); if (o.hair === 'big') { H([[-.06, 1.60, .070], [0, 1.69, .100], [.06, 1.60, .070]], 0, .9, .03); if (f) H([[.0, 1.575, .046], [.0, 1.625, .050]], 1, .9, .018); } if (o.hair === 'bob') H([[-.055, 1.55, .040], [-.04, 1.67, .058], [.04, 1.67, .058], [.055, 1.55, .040]], 0, .92, .018); if (o.hair === 'tail' && !f) H([[.0, 1.66, .040], [.02, 1.56, .034], [.0, 1.42, .018]], 0, .9, .014);
  if (o.hat === 'trilby') { H([[-.135, 1.675, .010], [0, 1.690, .018], [.135, 1.668, .010]], 0, .95, .010); H([[-.035, 1.735, .050], [.035, 1.735, .050]], 0, .95, .016); } if (o.hat === 'beret') H([[-.055, 1.715, .034], [.03, 1.730, .042], [.085, 1.700, .024]], o.hatc ?? 2, .95, .014); if (o.hat === 'sun') { H([[-.20, 1.660, .010], [0, 1.690, .026], [.20, 1.655, .010]], 2, .92, .014); H([[-.03, 1.725, .050], [.03, 1.725, .050]], 2, .92, .016); }
  if (o.hat === 'veil') { H([[0, 1.67, .086], [0, 1.52, .092], [.0, 1.32, .13]], 2, f ? .0 : .85, .03); if (f) for (const k of [-1, 1]) H([[.02 * k, 1.735, .030], [.078 * k, 1.64, .030], [.10 * k, 1.40, .050]], 2, .85, .024); } if (o.hat === 'cap') { H([[-.06, 1.705, .046], [.06, 1.705, .046]], 0, .97, .012); H([[-.075, 1.745, .034], [.075, 1.745, .034]], 0, .97, .012); if (f) H([[-.05, 1.672, .013], [.05, 1.672, .013]], 0, .95, .008); } if (o.hat === 'wool') { H([[-.02, 1.70, .070], [.02, 1.705, .070]], 2, .95, .016); }
  if (o.scarf) H([[-.06, 1.455, .036], [.06, 1.45, .036]], 2, .9, .016); if (o.bag) { const k = o.bag; d([[.21 * k + s, .80, .008], [.215 * k + s, .74, .010]], 0, .8, .008); d([[.215 * k + s, .68, .055], [.22 * k + s, .62, .055]], 2, .9, .016); } if (o.pack && !f) d([[hx * .4, 1.33, .095], [s * .6, 1.10, .105]], 2, .85, .026);
  d([[hx * .5 - .13 * w * (o.side || 1), 1.36, .014], [s * .5 - .165 * w * (o.side || 1), 1.12, .016], [s * .8 - (hw - .02) * (o.side || 1), hem + .12, .010]], 3, .5, .016); // the light catching one side
  return S;
}
// who's in it. Some of them came together
const WHO = [
  [{ hem: .80, hw: .155, sway: .028, tilt: .25, arms: ['down', 'pocket'] }], // that's you
  [{ hem: .46, hw: .205, hat: 'trilby', sway: -.02, tilt: -.3, x: .09, w: 1.05, arms: ['hold', 'pocket'], reach: .16, leg: -1 }, { k: .60, x: -.21, hem: .54, hw: .19, w: .90, tilt: .5, hair: 'bob', sway: .03, arms: ['down', 'up'], reach: .13 }], // somebody small, holding on
  [{ hem: .54, hw: .235, w: .86, hair: 'bob', bare: 1, bag: 1, sway: .035, tilt: .35, arms: ['cross', 'down'] }],
  [{ hem: .80, hw: .150, w: .94, hair: 'tail', pack: 1, sway: .03, tilt: -.4, arms: ['pocket', 'pocket'], leg: -1 }],
  [{ hem: .07, hw: .235, w: .96, long: 1, hat: 'veil', tilt: .3, arms: ['cross', 'cross'] }],
  [{ x: -.10, hem: .50, hw: .20, w: 1, sway: .02, tilt: .35, arms: ['down', 'cross'] }, { x: .135, k: .94, hem: .42, hw: .20, w: .88, hair: 'long', tilt: -.75, bend: -.03, arms: ['cross', 'down'], leg: -1, side: -1 }], // and somebody leaning
  [{ hem: .62, hw: .175, w: .88, hair: 'long', sway: -.035, tilt: .4, arms: ['pocket', 'down'], leg: -1 }],
  [{ hem: .40, hw: .215, w: .95, hair: 'big', sway: .02, tilt: .3, pale: 1, arms: ['cross', 'chin'] }],
  [{ k: .93, hem: .38, hw: .225, w: 1.02, hair: 'bun', bend: .06, tilt: .35, sway: -.02, arms: ['down', 'stick'] }],
  [{ hem: .72, hw: .19, w: 1.12, hat: 'wool', sway: .02, tilt: -.2, arms: ['cross', 'cross'], leg: -1 }],
  [{ hem: .48, hw: .20, hat: 'beret', scarf: 1, sway: -.03, tilt: .4, arms: ['chin', 'pocket'] }],
  [{ hem: .20, hw: .27, w: .84, hat: 'sun', sway: .03, tilt: -.35, arms: ['back', 'back'] }],
  [{ k: .64, hem: .52, hw: .20, w: .94, hair: 'bob', sway: .02, tilt: .3, pale: 1, bare: 1, arms: ['down', 'down'] }], // who are you here with?
  [{ hem: .72, hw: .175, w: 1.06, hat: 'cap', sway: -.02, tilt: .2, bare: 1, arms: ['back', 'back'], leg: -1 }], // on his break
  [{ k: .96, hem: .46, hw: .215, w: 1.04, hat: 'trilby', bend: .05, tilt: .3, arms: ['down', 'stick'], leg: -1 }],
  [{ x: -.12, hem: .34, hw: .20, w: .90, hair: 'long', tilt: .3, arms: ['down', 'down'] }, { x: .12, hem: .50, hw: .19, w: .98, hair: 'tail', tilt: -.5, arms: ['down', 'pocket'], leg: -1, side: -1 }],
];
// paint them all, backs and then fronts. Red: how much paint. Green: skin. Blue: the lighter colour
function sheet(k = 1) {
  const cw = CELL[0] * k, ch = CELL[1] * k, W_ = cw * SHEET[0], H_ = ch * SHEET[1], o = new Uint8Array(W_ * H_ * 4), pm = ch / 2; let sd = 5; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, NQ = 64, q = Float32Array.from({ length: NQ * NQ }, R);
  const vn = (x, y) => { const i = floor(x), j = floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const i0 = i & 63, i1 = i + 1 & 63, j0 = (j & 63) * 64, j1 = (j + 1 & 63) * 64; return mix(mix(q[j0 + i0], q[j0 + i1], a), mix(q[j1 + i0], q[j1 + i1], a), b); };
  const A = new Float32Array(cw * ch), DD = new Float32Array(cw * ch).fill(9), UU = new Float32Array(cw * ch), VV = new Float32Array(cw * ch), K = [1, 2, 3].map(() => new Float32Array(cw * ch));
  for (let n = 0; n < WHO.length * 2; n++) { const f = n >= WHO.length ? 1 : 0, ox = n % SHEET[0] * cw, oy = floor(n / SHEET[0]) * ch; A.fill(0); K.forEach(a => a.fill(0));
    for (const who of WHO[n % WHO.length]) for (const s of person(who, f)) { if (s.op <= 0) continue; // smooth the path out
      const P = s.p, Q = [], m = P.length - 1; for (let i = 0; i < m; i++) { const a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(m, i + 2)]; for (let j = 0; j < 4; j++) { const t = j / 4; Q.push([0, 1, 2].map(z => .5 * (2 * b[z] + (c[z] - a[z]) * t + (2 * a[z] - 5 * b[z] + 4 * c[z] - d[z]) * t * t + (3 * b[z] - a[z] - 3 * c[z] + d[z]) * t * t * t))); } } Q.push(P[m]);
      const z = R() * 60, far = s.soft * 2 + .02; let X0 = cw, X1 = -1, Y0_ = ch, Y1_ = -1; const n_ = Q.length - 1; for (let e = 0; e < n_; e++) { const a = Q[e], b = Q[e + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy + 1e-9, sl = 1 / sqrt(l), r = max(a[2], b[2]) + far, i0 = max(0, floor((min(a[0], b[0]) - r + .5) * pm)), i1 = min(cw - 1, Math.ceil((max(a[0], b[0]) + r + .5) * pm)), j0 = max(0, floor((min(a[1], b[1]) - r + .08) * pm)), j1 = min(ch - 1, Math.ceil((max(a[1], b[1]) + r + .08) * pm)); X0 = min(X0, i0); X1 = max(X1, i1); Y0_ = min(Y0_, j0); Y1_ = max(Y1_, j1);
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = (i + .5) / pm - .5 - a[0], y = (j + .5) / pm - .08 - a[1], t = clamp((x * dx + y * dy) / l), r = a[2] + (b[2] - a[2]) * t, ex = x - dx * t, ey = y - dy * t, g = sqrt(ex * ex + ey * ey) - r, p = j * cw + i; if (g < DD[p]) { DD[p] = g; UU[p] = (e + t) / n_; VV[p] = (ex * dy - ey * dx) * sl / r; } } }
      for (let j = Y0_; j <= Y1_; j++) for (let i = X0; i <= X1; i++) { const p = j * cw + i, D = DD[p]; if (D > 8) continue; DD[p] = 9; if (D > s.soft * 1.6) continue; const x = (i + .5) / pm - .5, y = (j + .5) / pm - .08, u = UU[p], v = VV[p];
        const h = vn(v * 5 + z, u * 2.5 + z) * .6 + vn(v * 13 + z, u * 4) * .4 - .5, e = (vn(x * 9 + z, y * 6) - .5) * .6 + (vn(x * 40, y * 40 + z) - .5) * .2; let a = 1 - clamp((D + s.soft * .5 + s.soft * 1.3 * e + s.soft * .8 * h) / (s.soft * 1.5) * .5 + .5); a = a * a * (3 - 2 * a) * s.op * (1 - .10 * u) * clamp(1.06 + .42 * h); if (s.hem > -5) a *= ss(s.hem - .025, s.hem + .035, y + .05 * h + .02 * e);
        if (a < .004) continue; A[p] += (1 - A[p]) * a * (s.c === 3 ? .15 : 1); for (let c = 0; c < 3; c++) K[c][p] += ((s.c === c + 1 ? 1 : 0) - K[c][p]) * a; } }
    for (let j = 0; j < ch; j++) { const y = (j + .5) / pm - .08, lost = .16 + .84 * ss(-.03, .24, y); for (let i = 0; i < cw; i++) { const p = j * cw + i, t = ((oy + j) * W_ + ox + i) * 4; o[t] = clamp(A[p] * lost) * 255; o[t + 1] = clamp(K[0][p]) * 255; o[t + 2] = clamp(.8 * K[1][p] + .5 * K[2][p]) * 255; o[t + 3] = 255; } } }
  return { d: o, w: W_, h: H_ };
}
// ---- the building, in one piece
export function geo(art, Q) {
  const G = {}, low = Q.low, S4 = 4;
  { const b = new Build(), quad = (k, f) => b.as(M[k]).sheet(f, 1, 1), box = (x, y, z, sx, sy, sz, k) => b.box(V(x, y, z), V(sx, sy, sz), M[k]);
    // a wall along x or z, with holes in it: [from, to, bottom, top]
    const wall = (ax, c, a, z, h, holes = [], n = 1) => { const at = (s, y) => ax === 'x' ? V(s, y, c) : V(c, y, s), put = (s0, s1, y0, y1) => { if (s1 - s0 > .01 && y1 - y0 > .01) quad('wall', (u, v) => at(mix(s0, s1, u), mix(y0, y1, v))); }; let s = a; for (const q of holes.sort((p, r) => p[0] - r[0])) { put(s, q[0], 0, h); put(q[0], q[1], 0, q[2]); put(q[0], q[1], q[3], h); s = q[1]; } put(s, z, 0, h);
      s = a; for (const q of [...holes.filter(q => q[2] < .5), [z, z]]) { const l = q[0] - s; if (l > .1) { const m = s + l / 2; ax === 'x' ? (box(m, .34, c + n * .08, l, .68, .16, 'trim'), box(m, .72, c + n * .05, l, .10, .10, 'trim')) : (box(c + n * .08, .34, m, .16, .68, l, 'trim'), box(c + n * .05, .72, m, .10, .10, l, 'trim')); } s = q[1]; } };
    const [A, B, C, D, E] = ROOMS, door = (i, off = 0) => { const d = DOORS[i]; return [d[3] - d[4], d[3] + d[4], 0, d[5]]; }, hole = i => { const h = HUNG[i], m = i === 2 ? .4 : 0, c = i === 0 ? h.at[0] : i === 2 ? h.at[0] : h.at[1]; return [c - h.W - m, c + h.W + m, h.Y0 - m, h.Y1 + m]; }, glass = GLASS.map(x => [x - PANE[0], x + PANE[0], PANE[1], PANE[2]]);
    wall('x', 0, A[0], A[1], A[4], [hole(0)]); wall('x', 64, A[0], A[1], A[4], [door(2)], -1); wall('z', -31, A[2], A[3], A[4], [door(0)]); wall('z', 31, A[2], A[3], A[4], [door(1)], -1);
    wall('x', 6, B[0], B[1], B[4]); wall('x', 64, B[0], B[1], B[4], [door(3)], -1); wall('z', -95, B[2], B[3], B[4], [hole(3)]); wall('z', -35, B[2], B[3], B[4], [door(0)], -1);
    wall('x', 6, C[0], C[1], C[4]); wall('x', 64, C[0], C[1], C[4], [door(4)], -1); wall('z', 95, C[2], C[3], C[4], [hole(1)], -1); wall('z', 35, C[2], C[3], C[4], [door(1)]);
    wall('x', 68, D[0], D[1], D[4], [door(2), door(3), door(4)]); wall('x', 84, D[0], D[1], D[4], [door(5), ...glass], -1); wall('z', -95, D[2], D[3], D[4], [[OUT[0] - OUT[1], OUT[0] + OUT[1], 0, OUT[2]]]); wall('z', 95, D[2], D[3], D[4], [], -1);
    wall('x', 88, E[0], E[1], E[4], [door(5)]); wall('x', 112, E[0], E[1], E[4], [hole(2)], -1); wall('z', 22, E[2], E[3], E[4]); wall('z', 52, E[2], E[3], E[4], [], -1);
    // through the thickness of the walls, with a plain moulding round each way through
    for (const [ax, f, t, m, w, h] of DOORS) { const P = (s, y, d) => ax === 'x' ? V(d, y, s) : V(s, y, d); for (const s of [-1, 1]) { quad('wall', (u, v) => P(m + s * w, v * h, mix(f, t, u))); for (const [d, n] of [[f, -1], [t, 1]]) ax === 'x' ? box(d + n * .09, h / 2, m + s * (w + .32), .18, h, .64, 'trim') : box(m + s * (w + .32), h / 2, d + n * .09, .64, h, .18, 'trim'); } quad('wall', (u, v) => P(m - w + 2 * w * v, h, mix(f, t, u))); for (const [d, n] of [[f, -1], [t, 1]]) ax === 'x' ? box(d + n * .09, h + .32, m, .18, .64, w * 2 + 1.28, 'trim') : box(m, h + .32, d + n * .09, w * 2 + 1.28, .64, .18, 'trim'); }
    for (const x of GLASS) { const y = (PANE[1] + PANE[2]) / 2, hh = PANE[2] - PANE[1]; quad('pane', (u, v) => V(x - PANE[0] + 2 * PANE[0] * u, PANE[1] + hh * v, 84.9)); for (const e of [-1, 1]) { quad('wall', (u, v) => V(x + e * PANE[0], PANE[1] + hh * v, 84 + .95 * u)); quad('wall', (u, v) => V(x - PANE[0] + 2 * PANE[0] * v, e < 0 ? PANE[1] : PANE[2], 84 + .95 * u)); } for (const s of [-1, 0, 1]) box(x + s * PANE[0], y, 84.6, s ? .22 : .16, hh, .5, 'trim'); for (let i = 0; i < 4; i++) box(x, PANE[1] + min(hh, i * 4.8), 84.6, PANE[0] * 2, .16, .5, 'trim'); box(x, PANE[1] - .12, 84.1, PANE[0] * 2 + .8, .24, 1.1, 'trim'); }
    quad('floor', (u, v) => V(mix(-96, 96, u), 0, mix(113, -1, v))); for (const r of ROOMS) quad('roof', (u, v) => V(mix(r[0], r[1], u), r[4], mix(r[2], r[3], v)));
    { const [z, w, h] = OUT; for (const s of [-1, 1]) box(-95.3, h / 2, z + s * w / 2, .5, h, w - .06, 'door'); for (const s of [-1, 1]) box(-94.9, h / 2, z + s * (w + .32), .22, h, .64, 'trim'); box(-94.9, h + .32, z, .22, .64, w * 2 + 1.28, 'trim'); for (const s of [-1, 1]) box(-94.95, 4.4, z + s * .5, .14, 1.5, .16, 'knob'); box(-94.7, h + 1.6, z, .5, 1.3, 6, 'sign'); }
    HUNG.forEach((h, i) => { const y = h.th, R = new THREE.Euler(0, y, 0), at = (x, Y, z) => { const p = outof(h, x, z); return V(p[0], Y, p[1]); }; b.box(at(h.label[0], h.label[1], .02), V(1.7, 1.12, .05), M.label, R); if (i !== 2) b.box(at(knobX(h), KNOB[1], .025), V(.48, .72, .05), M.knob, R); });
    G.hall = b.done(); }
  { const b = new Build(); b.box(V(0, 1.72, 0), V(9, .3, 2.3), M.bench); for (const s of [-1, 1]) b.box(V(s * 3.5, .79, 0), V(.34, 1.58, 1.9), M.bench); b.box(V(0, 1.2, 0), V(6.8, .34, .24), M.bench); G.bench = b.done(); const k = new Build(); k.as(M.knob).lathe([[0, -.02], [.040, 0], [.040, .08], [.062, .29], [.052, .34], [0, .36]], 12, new THREE.Matrix4().makeRotationX(PI / 2), M.knob); G.knob = k.done(); }
  { // a gallery chair, the sort nobody sits on for pleasure
    const b = new Build(), t = (P, r) => b.as(M.chair).tube(P.map(p => V(p[0] * 4, p[1] * 4, p[2] * 4)), r * 4, { seg: 8 }); b.box(V(0, 1.74, -.06), V(2.24, .14, 1.90), M.chair); for (const s of [-1, 1]) { t([[.275 * s, 0, .21], [.255 * s, .44, .185]], .018); t([[.275 * s, 0, -.27], [.255 * s, .45, -.225], [.25 * s, .70, -.25], [.245 * s, .92, -.31]], .018); t([[.268 * s, .16, .19], [.268 * s, .16, -.25]], .011); } for (const y of [.70, .80, .90]) t([[-.247, y, -.25 - (y - .7) * .28], [0, y + .006, -.285 - (y - .7) * .28], [.247, y, -.25 - (y - .7) * .28]], .018); t([[-.268, .22, .20], [.268, .22, .20]], .011); G.chair = b.done();
    // his hat, when he isn't in it
    const h = new Build(), T = new THREE.Matrix4().makeTranslation(.1, 1.83, -.1); h.as(M.chair).lathe([[0, .46], [.36, .47], [.49, .40], [.52, .30], [.42, .20], [.40, .02], [.39, 0]], 28, T.clone().multiply(new THREE.Matrix4().makeRotationZ(.05))); h.as(M.chair).sheet((u, v) => { const a = mix(-.95, .95, u), r = mix(.38, .66, v * sqrt(max(0, cos(a * 1.35)))); return V(.1 + sin(a) * r * 1.02, 1.86 - .10 * v, -.1 + cos(a) * r); }, 18, 4); G.hat = h.done(); }
  { // a yellow board that folds
    const b = new Build(); for (const s of [-1, 1]) { b.box(V(0, 1.34, s * .42), V(1.95, 2.72, .07), M.sign, new THREE.Euler(-s * .28, 0, 0)); } b.box(V(0, 2.66, 0), V(1.2, .12, .2), M.sign); G.board = b.done(); }
  const pack = (b, r, f) => { const n = b.count; for (let i = 0; i < r.verts.length / 3; i++) f(b, r, i); for (const i of r.idx) b.i.push(n + i); };
  const wear = (b, r) => pack(b, r, (b, r, i) => { b.kind = M.folk; b.part = r.mat[i]; b.w = r.bw[i * 2 + 1]; b.v(V(r.verts[i * 3], r.verts[i * 3 + 1], r.verts[i * 3 + 2]), V(r.nrm[i * 3], r.nrm[i * 3 + 1], r.nrm[i * 3 + 2]), r.rest[i * 2], r.rest[i * 2 + 1], r.bw[i * 2]); });
  for (const [k, o, pose, g] of [['guard', { guard: 1, w: 1.06, size: S4 }, 'doze', .0165], ['guest', { w: .90, point: 1, size: S4 }, 'apart', .0185], ['child', { w: .94, kid: 1, size: S4 * .60 }, 'apart', .024]]) { const r = folk(o, POSES[pose] || {}, low ? g * 1.35 : g), b = new Build(); wear(b, r); G[k] = b.done(); G[k + 'J'] = { d: r.joints }; }
  { const b = new Build(); b.as(M.soul); for (let i = 0; i < NW; i++) { const n = b.count; b.kind = M.soul; b.part = 1; b.w = 0; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) b.v(V((u - .5) * 4, (v * 2 - .08) * 4, 0), V(0, 0, 1), u, v, i); b.i.push(n, n + 1, n + 2, n, n + 2, n + 3); } G.crowd = b.done(); G.sheet = sheet(low ? .5 : 1); }
  G.brush = { d: brushes() }; G.hairs = { d: bristles() }; return G;
}


// ---- the band. Hardly there: a contrabass and a cello holding on, a viola (it's the cello, high up), wine glasses, bowed vibes, a soft piano, a horn a long way off, a drum once in a while, and whoever's standing near you, humming.
// Every picture has its chord. A bar's six seconds and each harmony lasts two, so it's a minute and a half round.
// D and A belong to nearly all of it. They stay put while everything else moves, which is how you can walk from one to the next and never hear the join.
const MOOD = { k: 0, in: 0, open: 0, near: 0, dawn: 0, turn: 0, bar: 0 }, F = m => 440 * Math.pow(2, (m - 69) / 12);
// b: the bottom. p: cello, then two for the strings. g: glasses and bowed vibes
export const CHORDS = [
  [{ b: 38, p: [45, 54, 61], g: [64, 69] }, { b: 35, p: [45, 54, 62], g: [64, 69] }, { b: 31, p: [47, 54, 62], g: [64, 69] }, { b: 33, p: [45, 55, 62], g: [64, 71] }, { b: 30, p: [45, 52, 61], g: [64, 69] }, { b: 35, p: [45, 54, 62], g: [64, 73] }, { b: 40, p: [52, 55, 62], g: [66, 71] }, { b: 33, p: [45, 55, 61], g: [64, 69] }],
  [{ b: 34, p: [41, 53, 62], g: [64, 69] }, { b: 31, p: [46, 53, 62], g: [64, 69] }, { b: 39, p: [46, 55, 62], g: [67, 69] }, { b: 33, p: [45, 55, 62], g: [64, 69] }, { b: 38, p: [45, 53, 62], g: [64, 69] }, { b: 34, p: [46, 53, 62], g: [67, 72] }, { b: 31, p: [46, 55, 62], g: [64, 70] }, { b: 33, p: [45, 55, 61], g: [64, 70] }],
  [{ b: 0, p: [57, 62, 64], g: [71, 74] }, { b: 0, p: [55, 62, 64], g: [69, 74] }, { b: 43, p: [55, 62, 0], g: [71, 74] }, { b: 45, p: [57, 62, 0], g: [69, 71] }, { b: 40, p: [59, 64, 0], g: [67, 74] }, { b: 43, p: [55, 62, 0], g: [69, 71] }, { b: 38, p: [57, 62, 0], g: [64, 69] }, { b: 0, p: [57, 0, 0], g: [64, 0] }],
  [{ b: 31, p: [50, 59, 61], g: [66, 69] }, { b: 31, p: [52, 57, 61], g: [66, 71] }, { b: 38, p: [50, 57, 64], g: [69, 73] }, { b: 40, p: [47, 55, 64], g: [66, 74] }, { b: 30, p: [49, 57, 64], g: [69, 71] }, { b: 31, p: [47, 54, 62], g: [69, 74] }, { b: 33, p: [49, 59, 64], g: [69, 73] }, { b: 33, p: [50, 57, 64], g: [71, 76] }],
];
// the tunes, sixteen bars each: [bar, eighth, note, how many eighths, who]. v the viola, h the horn, f one note on the piano, d the drum
export const TUNES = [
  [[0, 0, 0, 0, 'd'], [1, 2, 66, 5, 'v'], [2, 1, 64, 2, 'v'], [2, 3, 62, 5, 'v'], [3, 4, 69, 0, 'f'], [4, 2, 62, 2, 'v'], [4, 4, 64, 2, 'v'], [4, 6, 66, 4, 'v'], [5, 3, 71, 5, 'v'], [6, 0, 69, 6, 'v'], [7, 0, 67, 3, 'v'], [7, 3, 64, 5, 'v'], [8, 0, 0, 0, 'd'], [8, 3, 73, 0, 'f'], [9, 0, 57, 3, 'h'], [9, 3, 61, 2, 'h'], [9, 5, 64, 6, 'h'], [10, 4, 66, 2, 'v'], [10, 6, 69, 2, 'v'], [11, 0, 73, 3, 'v'], [11, 3, 71, 5, 'v'], [12, 2, 71, 2, 'v'], [12, 4, 67, 4, 'v'], [13, 0, 66, 3, 'v'], [13, 3, 64, 5, 'v'], [14, 0, 61, 6, 'v'], [15, 3, 76, 0, 'f']],
  [[0, 0, 0, 0, 'd'], [1, 0, 57, 6, 'v'], [2, 4, 58, 4, 'v'], [3, 0, 57, 2, 'v'], [3, 2, 55, 6, 'v'], [4, 5, 74, 0, 'f'], [5, 0, 62, 3, 'v'], [5, 3, 65, 5, 'v'], [6, 0, 64, 4, 'v'], [6, 4, 62, 4, 'v'], [7, 4, 57, 0, 'f'], [8, 0, 0, 0, 'd'], [8, 2, 62, 2, 'h'], [8, 4, 57, 6, 'h'], [9, 4, 60, 2, 'v'], [9, 6, 62, 2, 'v'], [10, 0, 65, 5, 'v'], [11, 0, 67, 3, 'v'], [11, 3, 62, 5, 'v'], [12, 2, 70, 2, 'v'], [12, 4, 67, 4, 'v'], [13, 0, 64, 3, 'v'], [13, 3, 62, 5, 'v'], [14, 0, 64, 4, 'v'], [14, 4, 61, 4, 'v'], [15, 5, 69, 0, 'f']],
  [[0, 2, 76, 0, 'f'], [2, 4, 74, 0, 'f'], [4, 2, 71, 0, 'f'], [6, 1, 69, 0, 'f'], [7, 0, 76, 6, 'v'], [8, 3, 71, 0, 'f'], [9, 0, 74, 5, 'v'], [10, 0, 71, 6, 'v'], [12, 3, 69, 0, 'f'], [12, 4, 57, 0, 'f'], [14, 2, 64, 0, 'f']],
  [[0, 0, 0, 0, 'd'], [0, 4, 66, 4, 'v'], [1, 0, 69, 3, 'v'], [1, 3, 73, 5, 'v'], [2, 2, 71, 2, 'v'], [2, 4, 69, 4, 'v'], [3, 0, 64, 6, 'v'], [4, 3, 78, 0, 'f'], [5, 2, 66, 2, 'v'], [5, 4, 69, 2, 'v'], [5, 6, 74, 4, 'v'], [6, 4, 71, 4, 'v'], [7, 0, 67, 3, 'v'], [7, 3, 66, 5, 'v'], [8, 0, 61, 3, 'h'], [8, 3, 64, 2, 'h'], [8, 5, 69, 7, 'h'], [9, 5, 76, 0, 'f'], [10, 0, 74, 5, 'v'], [10, 5, 71, 5, 'v'], [12, 0, 69, 2, 'v'], [12, 2, 71, 2, 'v'], [12, 4, 76, 6, 'v'], [13, 5, 81, 0, 'f'], [14, 0, 74, 4, 'v'], [15, 0, 71, 5, 'v']],
];
const tones = () => { const c = CHORDS[MOOD.k][floor(MOOD.bar % 16 / 2)]; return [...c.p, ...c.g].filter(Boolean).sort((a, b) => a - b); };
// the nearest note to this one that the band's playing just now
const tuned = m => { let b = m, d = 9; for (const n of tones()) for (let o = -36; o <= 36; o += 12) if (abs(n + o - m) < d) { d = abs(n + o - m); b = n + o; } return b; };
// a tap for each part of the band, so that walking can shut most of it off. Plus the noise a big quiet room makes, and the weather
function taps(S) { if (S.fd_?.c === S.c) return S.fd_; const C = S.c, g = (v, to) => { const n = C.createGain(); n.gain.value = v; n.connect(to); return n; }, o = { c: C, low: g(.3, S.band), mid: g(.02, S.band), top: g(.02, S.band) }, src = () => { const s = C.createBufferSource(), f = C.createBiquadFilter(); s.buffer = S.noise; s.loop = true; s.connect(f); s.start(0, Math.random()); return [s, f]; };
  { const [s, f] = src(); f.type = 'lowpass'; f.frequency.value = 170; f.Q.value = .3; o.room = g(0, S.master); f.connect(o.room); const [s2, f2] = src(); f2.type = 'bandpass'; f2.frequency.value = 420; f2.Q.value = .5; o.air = g(0, S.lp); o.airF = f2; f2.connect(o.air); o.stop = () => { for (const x of [s, s2]) try { x.stop(); } catch { } for (const x of [o.low, o.mid, o.top, o.room, o.air]) x.disconnect(); S.fd_ = S.choir_ = null; }; }
  return S.fd_ = o; }
// everybody hums through the same throat: a few narrow windows on a buzz, which is all a vowel is
function choir(S) { const T = taps(S); if (S.choir_?.c === S.c) return S.choir_; const C = S.c, inp = C.createGain(), out = C.createGain(), vib = C.createOscillator(), deep = C.createGain(); out.gain.value = .5;
  for (const [f, q, g] of [[330, 3, 2.6], [760, 6, .9], [2350, 8, .10]]) { const b = C.createBiquadFilter(), a = C.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; a.gain.value = g; inp.connect(b).connect(a).connect(out); } const low = C.createBiquadFilter(), lg = C.createGain(); low.type = 'lowpass'; low.frequency.value = 300; lg.gain.value = .4; inp.connect(low).connect(lg).connect(out); vib.frequency.value = 4.4; deep.gain.value = 5; vib.connect(deep); vib.start(); out.connect(T.mid); return S.choir_ = { c: C, inp, out, vib: deep }; }
function hums(S, m, t, len, v, a = 1.8) { const c = choir(S), C = S.c; for (const [d, k] of [[-6, .5], [5, .5], [.7, .3]]) { const o = C.createOscillator(), g = C.createGain(); o.type = 'sawtooth'; o.frequency.value = F(m); o.detune.value = d; c.vib.connect(o.detune); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * k, t + a); g.gain.setValueAtTime(v * k, t + max(a, len - 2.2)); g.gain.linearRampToValueAtTime(0, t + len); o.connect(g).connect(c.inp); o.start(t); o.stop(t + len + .1); } }
export const band = { bpm: 40, wet: .95, cut: 5600, beats: 8, level: 3.4, cast: { pluck: 'felt', hand: 'bowvibes' }, players: ['contra', 'cello', 'strings', 'glasses', 'bowvibes', 'felt', 'horn', 'kit'], scale: [57, 62, 64, 69, 74, 76],
  finger(S, y, t) { const n = tones().filter(m => m > 56), m = n[clamp(round((y * .5 + .5) * (n.length - 1)), 0, n.length - 1)] ?? 69; S.play(MOOD.in ? 'bowvibes' : 'felt', m, t, undefined, MOOD.in ? .16 : .11, MOOD.in ? {} : { bright: 1500 }); },
  tune(S, t, e, bar, s) {
    const T = taps(S), M = MOOD; if (e === 0) M.k = M.want ?? M.k; const k = M.k, B = bar % 16, c = CHORDS[k][floor(B / 2)], L = s * 8, R = () => Math.random() - .5, soft = 1 - .5 * M.turn; M.bar = bar;
    if (e === 0) { const v = [1, 1.05, .55, .95][k], last = B % 2 ? 0 : 1.2; // the second bar of each harmony lets go before the next one comes
      if (c.b && B % 2 === 0) S.play('contra', c.b, t, L * 1.45, .25 * v, { attack: 2.4, release: 3, to: T.low, bright: 800 }); // a bar and a half, and then there's nothing under you
      if (c.p[0] && B % 8 !== 7) S.play('cello', c.p[0], t + .3, L + last - 1.1, .20 * v, { attack: 2.2, release: 1.6, to: T.mid, bright: 1100 });
      if (M.in || M.open > .4) c.p.slice(1).forEach((m, i) => { if (m) S.play('strings', m, t + .5 + .5 * i, L + last - 1.5 - .5 * i, (.19 - .03 * i) * v * (B % 8 === 7 ? .5 : 1), { attack: 2.4, release: 1.6, to: T.mid, bright: k === 1 ? 900 : 1500 }); });
      if (M.in) { if (B % 4 !== 3 && c.g[0]) S.play('glasses', c.g[0], t + 1.4, L - 2.6, .17 * v, { attack: 1.6, release: 1.6, to: T.mid, pan: -.3 }); if (B % 2 === 0 && c.g[1]) S.play('bowvibes', c.g[1], t + 2.1 + .3 * R(), undefined, .20 * v, { to: T.mid, pan: .35 }); }
      const n = min(4, round(M.near)); if (n > 0) tones().filter(m => m > 52).slice(-n - 1, -1).forEach((m, i) => hums(S, m - (m > 66 ? 12 : 0), t + .5 + i * .4, L - .8 - i * .4, .11, 2.4)); if (M.dawn > .3) hums(S, c.g[1] || 69, t + .4, L - .6, .10, 2); }
    if (!(M.in || M.open > .5)) { if (e === 3 && B % 4 === 1) S.play('felt', c.g[0] || 69, t + .1 * R(), undefined, .14, { to: T.top, bright: 1100 }); return; }
    for (const [b, q, m, l, w] of TUNES[k]) { if (b !== B || q !== e) continue; const j = t + .05 * (1 + R()), d = s * l;
      if (w === 'v') S.play('cello', m, j, d, (.30 + .05 * R()) * soft, { attack: .5, release: .9, vib: 13, rateHz: 4.7, to: T.top, bright: 2100, pan: -.12, ...(b % 4 === 1 && q > 0 ? { from: -.35, slide: .2 } : {}) });
      else if (w === 'h') S.play('horn', m, j, d, .22 * soft, { attack: .45, release: 1.4, to: T.top, bright: 720, pan: -.55 });
      else if (w === 'f') S.play('felt', m, j, undefined, .34 * soft, { to: T.top, bright: 2400, pan: .08 });
      else { S.hit('framesoft', j, .20, { rate: .52, pan: .1 }); S.hit('kick', j, .07, { rate: .7 }); } } } };

// ---- walking about. Out here first: which floor you can stand on, and how to get from one room to another
const INNER = [...ROOMS.map(r => [r[0] + 1.7, r[2] + 1.7, r[1] - 1.7, r[3] - 1.7]), ...DOORS.map(([ax, f, t, m, w]) => ax === 'x' ? [f - 2, m - w + 1.4, t + 2, m + w - 1.4] : [m - w + 1.4, f - 2, m + w - 1.4, t + 2])];
const indoors = p => { let d = 1e9, x = p[0], z = p[1]; for (const [a, b, c, e] of INNER) { const u = clamp(p[0], a, c), v = clamp(p[1], b, e), q = (u - p[0]) ** 2 + (v - p[1]) ** 2; if (q === 0) return; if (q < d) { d = q; x = u; z = v; } } p[0] = x; p[1] = z; };
const way = (a, b, x, z) => { const from = [a], back = { [a]: null }; while (from.length) { const r = from.shift(); if (r === b) break; DOORS.forEach((d, i) => { const n = d[6] === r ? d[7] : d[7] === r ? d[6] : -1; if (n >= 0 && !(n in back)) { back[n] = [r, i]; from.push(n); } }); } const P = [[x, z, 1.5]]; for (let r = b; back[r]; r = back[r][0]) { const [ax, f, t, m, , , r0] = DOORS[back[r][1]], on = r0 === back[r][0], u = on ? f - 4 : t + 4, v = on ? t + 4 : f - 4; P.unshift(ax === 'x' ? [u, m, 2.6] : [m, u, 2.6], ax === 'x' ? [v, m, 2.6] : [m, v, 2.6]); } return P; };
const SEAT = HUNG.map(h => { const a = outof(h, -6.4, h.bench - 3), b = outof(h, 6.4, h.bench + 3); return [min(a[0], b[0]), min(a[1], b[1]), max(a[0], b[0]), max(a[1], b[1])]; });
// round the end of a bench, not through it
const dodge = (x, z, P) => { const o = []; let p = [x, z]; for (const q of P) { for (const [a, b, c, e] of SEAT) { let hit = 0; for (let i = 1; i < 12; i++) { const u = mix(p[0], q[0], i / 12), v = mix(p[1], q[1], i / 12); if (u > a + 1 && u < c - 1 && v > b + 1 && v < e - 1) hit = 1; } if (!hit) continue; const wide = c - a > e - b; if (wide) { const u = (p[0] + q[0]) / 2 < (a + c) / 2 ? a - .6 : c + .6; o.push([u, p[1] < q[1] ? b : e, 2.2], [u, p[1] < q[1] ? e : b, 2.2]); } else { const v = (p[1] + q[1]) / 2 < (b + e) / 2 ? b - .6 : e + .6; o.push([p[0] < q[0] ? a : c, v, 2.2], [p[0] < q[0] ? c : a, v, 2.2]); } } o.push(q); p = q; } return o; };
const spell = n => { const a = ['nought', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], T = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']; return n < 20 ? a[n] : n < 100 ? T[floor(n / 10)] + (n % 10 ? '-' + a[n % 10] : '') : 'a lot'; };
// ways of sitting, leaning and standing about
const SIT = { [PEL]: [-.06, 0, 0, 0, -.40, 0], [CHE]: [.10, 0, 0], [HED]: [-.05, 0, 0], [UAL]: [-.50, 0, .10], [UAR]: [-.50, 0, -.10], [FAL]: [-.60, -.25, 0], [FAR]: [-.60, .25, 0], [THL]: [-1.44, .10, 0], [THR]: [-1.44, -.10, 0], [SHL]: [1.48, 0, 0], [SHR]: [1.50, 0, 0] }, LEAN = { ...SIT, [PEL]: [.24, 0, 0, 0, -.40, 0], [CHE]: [.30, 0, 0], [HED]: [-.42, 0, 0], [UAL]: [-.75, 0, .06], [UAR]: [-.75, 0, -.06], [FAL]: [-.85, -.25, 0], [FAR]: [-.85, .25, 0], [THL]: [-1.74, .10, 0], [THR]: [-1.74, -.10, 0] }, UP = { [UAL]: [.04, 0, .05], [UAR]: [.04, 0, -.05], [FAL]: [-.18, 0, 0], [FAR]: [-.18, 0, 0] }, REACH = { [PEL]: [.04, 0, 0], [CHE]: [.08, .06, 0], [HED]: [-.20, -.30, .04], [UAR]: [-2.10, 0, -.26], [FAR]: [-.16, 0, 0], [UAL]: [.10, 0, .05], [FAL]: [-.2, 0, 0], [THR]: [-.1, 0, 0], [THL]: [.06, 0, 0] };

export function make(C, R, G) {
  const { U, u, I } = C, gl = I.r, low = C.Q.low, num = (x = 0) => ({ value: x }), many = (n, f) => ({ value: Array.from({ length: n }, f) }), calm = C.calm, port = () => C.cam.aspect < 1;
  const cloth_ = d => { const t = new THREE.DataTexture(d, TS, TS, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; R.bin.push(t); return t; }, brush = cloth_(G.brush.d), hairs = cloth_(G.hairs.d);
  const RT = (n, m = n, o = { type: THREE.HalfFloatType }) => { const t = new THREE.WebGLRenderTarget(n, m, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o }); R.bin.push(t); return t; }, field = RT(4), wet = [RT(160), RT(160)], floor_ = RT(low ? 1280 : 3072, low ? 760 : 1824, {}), sheet_ = RT(low ? 1024 : 2048, low ? 1024 : 2048, { minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true });
  // ---- everything that's typed: four labels, the way out, and a yellow board
  const TY = 1536, card = document.createElement('canvas'); card.width = card.height = TY; const cx = card.getContext('2d'), label = new THREE.CanvasTexture(card), sans = '"Helvetica Neue",Helvetica,Arial,sans-serif'; label.colorSpace = THREE.NoColorSpace; label.generateMipmaps = true; label.minFilter = THREE.LinearMipmapLinearFilter; label.anisotropy = 4; R.bin.push(label);
  const type = (i, L) => { const w = TY / 2, h = TY * .33, k = w / 680; cx.save(); cx.translate((i & 1) * w, (i >> 1) * h); cx.beginPath(); cx.rect(0, 0, w, h); cx.clip(); cx.scale(k, k); cx.fillStyle = '#fbf8f1'; cx.fillRect(0, 0, 680, 448); cx.fillStyle = '#2a2624'; cx.textBaseline = 'alphabetic'; cx.font = `600 40px ${sans}`; cx.fillText('Untitled', 56, 92); cx.font = `400 29px ${sans}`; cx.fillText(['Oil on cotton, still wet', 'Oil on cotton, not dry yet', 'Oil on cotton, nearly dry', 'Oil on cotton, warm to the touch'][i], 56, 138); L.forEach((l, j) => cx.fillText(l, 56, 236 + j * 41 + (j === L.length - 1 && L.length > 1 ? 14 : 0))); cx.restore(); label.needsUpdate = true; };
  { cx.fillStyle = '#000'; cx.fillRect(0, TY * .66, TY, TY * .34); cx.fillStyle = '#fff'; cx.save(); cx.translate(TY / 2, TY * (1 - .25)); cx.scale(1, .74); cx.font = `700 196px ${sans}`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; try { cx.letterSpacing = '26px'; } catch { } cx.fillText('WAY OUT', 0, 8); cx.restore(); cx.save(); cx.fillStyle = '#fff'; cx.fillRect(0, TY * .84, TY / 4, TY * .16); cx.fillStyle = '#000'; cx.translate(TY / 8, TY * .92); cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.font = `800 92px ${sans}`; cx.fillText('STILL', 0, -44); cx.fillText('WET', 0, 48); cx.restore(); }
  const TIMES = [[8, "You've only just come in."], [30, 'Most people are gone by now.'], [90, 'You can sit down if you like.'], [240, "They'll be wanting to lock up."], [1e9, "We've stopped counting."]];
  const notes = i => { const n = S.walks[i], t = S.t; return i === 0 ? (n ? ['Somebody stood here for ' + spell(clamp(round(S.stood[0]), 1, 99)) + ' seconds', 'and then we lost sight of them.', "The shoes don't match the floor."] : ['Half of everybody gives a painting', 'seventeen seconds or less.', TIMES.find(q => t < q[0])[1]]) : i === 1 ? (S.dawn > .5 ? ['There are seven doors in this one.', 'Somebody has left them all open.'] : n ? ['There are seven doors in this one.', `You found ${spell(S.lit)}.`] : ['It looks black because you', "came in from somewhere bright.", 'The switch is on the right.']) : i === 2 ? (S.crook ? ['This one was hung by', 'somebody who was in a hurry.'] : ['Straight now.', 'Thank you.']) : (n ? ['The sun in this one goes down', 'when you walk towards it.', 'It was up when we bought it.'] : ['Please stand well back.', 'Further than that.']); };
  // ---- the paint
  const pal = PICTURES.map(p => p.map(pigment)), P = { uFdB: num(brush), uFdW: num(wet[0].texture), uFdAct: num(0), uFdKa: num(pal.flatMap(p => p.map(a => a[0]))), uFdSa: num(pal.flatMap(p => p.map(a => a[1]))), uFdLa: num(LIGHT.map(a => v4(...a))), uFdLb: num(HOW.map(a => v4(...a))), uFdBox: many(9, () => v4()), uFdHow: many(9, () => v4()), uFdLay: many(NC, () => v4(-1)), uFdP0: num(), uFdP1: num(), uFdLod: num(), uFdDo: num(v4(0, 0, 1.02, 1)), uFdIn: num(v4()), uFdGo: num(v4(6, 0, 0, 0)), uFdBlue: num(), uFdRing: many(NR, () => v4()), uFdRingC: many(NR, () => v4()), uFdBlo: many(3, () => v4()), uFdSun: num(v4(0, 5, 1.7, 0)), uFdSlab: many(NSL, () => v4()), uFdSlabC: many(NSL, () => v4()), uFdStain: many(NS, () => v4()), uFdStainC: many(NS, () => v4()), uFdPan: many(4, () => v4()), uFdWin: num(v4()), uFdIw: num(v4(1)), uFdE: num(v3()), uFdT: num(), uFdSh: many(8, () => v4()), uFdTilt: num(), uFdV: num(new THREE.Matrix4()), uCam: num(v3()) };
  // where everything is in a picture: middle, half across, half up. Then how thick
  const LAY = [[2, [230, 160, 110]], [3, [80, 58, 42]], [4, [30, 20]], [8, [120]], [5, [70]], [6, [46, 28]], [7, [15]]], put = (k, box, th) => { P.uFdBox.value[k].set(...box); P.uFdHow.value[k].set(0, th, 0, 1 / (LAY.find(l => l[0] === k)?.[1].length || 1)); };
  put(0, [0, 9, 99, 99], 1.5); put(1, [0, 9, 99, 99], .85); put(2, [0, 11.38, 5.95, 4.15], 1.8); put(3, [0, 11.38, 5.7, 3.92], 1); put(4, [.05, 11.4, 5.45, 3.62], .62); put(5, [0, 4.3, 5.9, 2.05], 1.3); put(6, [0, 4.3, 5.7, 1.86], .85); put(7, [-.05, 4.25, 5.35, 1.55], .5); put(8, [0, 6.84, 5.25, .20], .75);
  { let i = 0; for (const [k, zs] of LAY) for (const z of zs) P.uFdLay.value[i++].set(k, z, i * 1.37, 1); [[2.06, 240, .16, .5], [2.06, 170, .22, .4], [3.08, 120, .20, .40], [3.08, 90, .28, .34], [3.08, 64, .34, .28], [4.1, 44, .22, .34], [4.1, 28, .32, .3], [4.1, 16, .42, .26]].forEach((a, j) => P.uFdSh.value[j].set(...a)); }
  // what colour a picture is at a spot, and what a good thick puddle of that would look like
  const mean = (p, Y, X = 0) => { let r = WHITE; for (const k of abs(X) > 5.9 || Y > 15.4 || Y < 2.3 ? [0, 1] : Y > 7.3 ? [0, 1, 2, 3, 4] : Y > 6.5 ? [0, 1, 8] : [0, 1, 5, 6, 7]) r = coat(r, p[k], P.uFdHow.value[k].y); return r; };
  const juice = (p, Y, X) => abs(X) > 5.9 || Y > 15.4 || Y < 2.3 ? coat([.9, .84, .78], p[0], .8) : Y > 7.3 ? coat(coat([.95, .88, .78], p[2], .5), p[3], .55) : Y > 6.5 ? coat(WHITE, p[8], .8) : coat(coat(WHITE, p[5], .9), p[7], .12), SOLE = [[.62, .055, .030], [.15, .035, .085], [.70, .69, .74], [.88, .36, .035]]; // what comes off on your shoes
  const wetM = I.pass(WET_F, { tW: num(), uP: num(v4()), uQ: num(v4()), uK: num(v2()) }), fieldM = I.pass(FIELD_F, P), bakeM = I.pass(BAKE_F, { ...P, uFdAct: num(0), uFdIn: num(v4()), uFdLod: num(), uFdT: num() }), over = { depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }, stampM = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: STAMP_V, fragmentShader: STAMP_F, uniforms: { uAt: num(v4()), uC: num(v4()), uHow: num(v4()), uFdB: num(brush) }, side: THREE.DoubleSide, ...over }); R.bin.push(wetM, fieldM, bakeM, stampM);
  Object.assign(UN, { uFdF: num(field.texture), uFdLab: num(label), uFdTile: num(sheet_.texture), uFdMap: num(floor_.texture), uFdR: num(new THREE.Matrix3()), uFdRoom: num(v4(0, 150, -2.2, 0)), uFdMode: num(v4(0, 0, .001, 0)), uFdTouch: num(v4()), uFdPool: num(v4()), uFdPoolC: num(v4()), uFdDrip: many(4, () => v4()), uFdDripC: many(4, () => v4()), uFdMark: many(10, () => v4()), uFdMarkC: many(10, () => v4()), uFdMarkN: many(10, () => v4()), uFdBlob: many(8, () => v4()), uFdMe: num(v4()), uFdLid: num(v4()), uFdDay: num(new Float32Array(5).fill(1)), uFdShow: num(new Float32Array(4).fill(1)), uFdGlow: num(new Float32Array(4).fill(.34)), uFdKn: num(new Float32Array(4).fill(1)), uFdUp: num(pal.map(p => v3(...mean(p, 11)))), uFdLow: num(pal.map(p => v3(...mean(p, 4.2)))) });
  for (const k of ['uFdW', 'uFdB', 'uFdP0', 'uFdAct', 'uFdIn', 'uFdDo', 'uFdTilt', 'uFdV']) UN[k] = P[k];
  // ---- paint them. Two coats a frame, one picture after another, and then a photograph of each. The one you're nearest gets painted again and kept, for when it opens
  const easel = { at: 0, q: [0, 1, 2, 3, 0], has: -1, geo: [], n: low ? 1024 : 1536 }, strokeM = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: STROKE_V, fragmentShader: STROKE_F, uniforms: { tH: num(hairs), uB: num(v4()) }, side: THREE.DoubleSide, ...over }), dryM = I.pass(DRY_F, { tP: num(), uC: num(v4()) }); Object.assign(dryM, over, { blendDst: THREE.OneFactor }); R.bin.push(strokeM, dryM, () => { for (const L of easel.geo) for (const g of L || []) g.dispose(); });
  const ribbon = new THREE.Mesh(new THREE.BufferGeometry(), strokeM), studio = new THREE.Scene(), coats = RT(easel.n, easel.n, { type: THREE.HalfFloatType, format: THREE.RedFormat }), dry = [0, 1].map(() => RT(easel.n, easel.n, { minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping })); ribbon.frustumCulled = false; studio.add(ribbon); studio.matrixAutoUpdate = false; P.uFdP0.value = dry[0].texture; P.uFdP1.value = dry[1].texture; coats.texture.generateMipmaps = false;
  const cut = i => easel.geo[i] ||= (() => { const n = 14, pos = [], idx = []; for (let j = 0; j <= n; j++) { pos.push(j / n, -1, 0, j / n, 1, 0); if (j < n) idx.push(j * 2, j * 2 + 2, j * 2 + 1, j * 2 + 1, j * 2 + 2, j * 2 + 3); } return painter(SEEDS[i], P.uFdBox.value.map(b => b.toArray())).map(d => { const g = new THREE.InstancedBufferGeometry(), b = new THREE.InstancedInterleavedBuffer(d, 14); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); [4, 4, 4, 2].forEach((s, j) => g.setAttribute('a' + j, new THREE.InterleavedBufferAttribute(b, s, j * 4))); g.instanceCount = d.length / 14; return g; }); })();
  const paintOn = () => { const e = easel; if (!e.q.length) return false; const i = e.q[0], k = e.at++, G_ = cut(i), ac = gl.autoClear; e.has = -1; gl.autoClear = false; if (!k) for (const d of dry) { gl.setRenderTarget(d); gl.clear(); } gl.setRenderTarget(coats); gl.clear(); strokeM.uniforms.uB.value.copy(P.uFdBox.value[k ? k + 1 : 0]); ribbon.geometry = G_[k]; gl.render(studio, I.cam2); dryM.uniforms.tP.value = coats.texture; dryM.uniforms.uC.value.set(...[0, 1, 2, 3].map(j => j === (k & 3) ? 1 : 0)); I.fs(dryM, dry[k >> 2]);
    if (e.at > 7) { e.at = 0; e.q.shift(); e.has = i; if (!(e.shot & 1 << i)) { e.shot |= 1 << i; const s = sheet_.width / 2; bakeM.uniforms.uFdAct.value = i; bakeM.uniforms.uFdLod.value = Math.log2(e.n / s) - .3; sheet_.viewport.set((i & 1) * s, (i >> 1) * s, s, s); sheet_.scissor.copy(sheet_.viewport); sheet_.scissorTest = true; I.fs(bakeM, sheet_); } } gl.autoClear = ac; return true; };
  const stamps = [], stamp = (x, z, face, size, c, a, kind = 0, side = 1) => { if (stamps.length < 60) stamps.push([x, z, face, size, c[0], c[1], c[2], a, kind, side, C.rng(), C.rng()]); };

  // ---- who's here, and what there is to bump into
  const plain = (g, k, at, ry = 0) => { const m = R.add(g, { kinds: k, noShadow: 1 }); if (at) m.position.set(at[0], at[1], at[2]); m.rotation.y = ry; return m; }, BONE = u => ({ vhead: `uniform mat4 uBone[${BN}];`, uniforms: u, fhead: 'uniform vec3 uFdWear[7];uniform vec2 uFdKit;', kinds: [M.folk], id: 0, noShadow: 1, vobj: `{int q_=int(k.z+.5);mat4 B=uBone[q_%32]*(1.-k.w)+uBone[q_/32]*k.w;p=(B*vec4(p,1.)).xyz;n=normalize(mat3(B)*n);}` }), wear = a => ({ value: a.map(c => v3(...c.map(x => sqrt(x / 1.25)))) });
  plain(G.hall, [M.wall, M.floor, M.label, M.knob, M.trim, M.roof, M.pane, M.door, M.sign]); const seats = HUNG.map(h => { const q = outof(h, 0, h.bench); return plain(G.bench, [M.bench], [q[0], 0, q[1]], h.th); }), knobs = HUNG.map((h, i) => { if (i === 2) return null; const q = outof(h, knobX(h), .05); return plain(G.knob, [M.knob], [q[0], KNOB[1], q[1]], h.th); });
  const chair = plain(G.chair, [M.chair], [GUARD[0], 0, GUARD[1]], GUARD[2]), hat = plain(G.hat, [M.chair], [GUARD[0], 0, GUARD[1]], GUARD[2]), board = plain(G.board, [M.sign], [0, 0, 0]); hat.visible = board.visible = false;
  const J4 = Object.fromEntries(Object.entries(STAND).map(([k, a]) => [k, a.map(x => x * 4)])), KIT = { guard: v2(1, 0), guest: v2(0, 1), kid: v2(0, 1) }, gB = bones({}, G.guardJ.d), vB = bones({}, J4), kB = bones({}, G.childJ.d), undo = J => bones(POSES.apart, J).map(m => m.clone().invert()), unV = undo(J4), unK = undo(G.childJ.d), apart = bones(POSES.apart, J4);
  const man = (g, kit, B, w) => { const o = new THREE.Group(); R.scene.add(o); R.add(g, BONE({ uFdKit: num(kit), uBone: num(B), uFdWear: wear(w) }), 1, o); return o; };
  const guard = man(G.guard, KIT.guard, gB, [[.050, .058, .085], [.052, .052, .062], [.44, .26, .18], [.46, .44, .41], [.040, .046, .070], [.018, .016, .016], [.62, .62, .60]]), guest = man(G.guest, KIT.guest, vB, [[.150, .135, .110], [.085, .095, .13], [.48, .30, .215], [.085, .06, .045], [.1, .1, .1], [.10, .07, .05], [.36, .27, .10]]), kid = man(G.child, KIT.kid, kB, [[.34, .30, .33], [.50, .30, .22], [.52, .32, .23], [.12, .075, .045], [.1, .1, .1], [.30, .055, .05], [.60, .56, .50]]); guest.visible = kid.visible = false;
  const who = { value: new Float32Array(NW) }, at = many(NW, () => v4(0, 0, PI, 0)), turn = many(NW, () => v2(0, 1)), people = new THREE.DataTexture(G.sheet.d, G.sheet.w, G.sheet.h, THREE.RGBAFormat), soul = { kinds: [M.soul], noShadow: 1, vhead: `uniform vec4 uFdAt[${NW}];uniform vec2 uFdTurn[${NW}];`, fhead: `uniform float uFdWho[${NW}];uniform vec2 uFdTurn[${NW}];uniform sampler2D uFdSheet;`, uniforms: { uFdAt: at, uFdWho: who, uFdTurn: turn, uFdSheet: num(people) }, vobj: `{int i_=int(k.z+.5);vec4 a_=uFdAt[i_];float c_=cos(a_.z),s_=sin(a_.z);p.x*=uFdTurn[i_].y;p.x+=sin(uTime*.45+a_.x)*.006*p.y+p.y*a_.w;p=vec3(c_*p.x+s_*p.z,p.y,-s_*p.x+c_*p.z);p.xz+=a_.xy;}` }, crowd = [R.add(G.crowd, soul), R.add(G.crowd, soul)];
  people.magFilter = THREE.LinearFilter; people.minFilter = THREE.LinearMipmapLinearFilter; people.generateMipmaps = true; people.needsUpdate = true; R.bin.push(people); for (const c of crowd) { c.position.y = GROUND; c.frustumCulled = false; } crowd[1].scale.y = -1;

  // ---- you
  const W = new Walker({ p: [0, 41], face: 0, speed: 9, run: 1.85, accel: 5, turning: 1.5, r: 1.35, stride: 2.9, tilts: [-1.05, .75] }), S = { W }, GAL = [...HUNG.map(h => { const a = outof(h, -4.5, h.bench - 1.15), b = outof(h, 4.5, h.bench + 1.15); return [min(a[0], b[0]), min(a[1], b[1]), max(a[0], b[0]), max(a[1], b[1])]; }), [GUARD[0], GUARD[1], 1.5]]; const guardAt = [GUARD[0], GUARD[1] + .4];
  const X = v3(), Q = v3(), T4 = v4(), O = v3(), DR = v3();
  const zz = (z0, z) => z0 + 4 * LEAGUE * round((z - z0) / (4 * LEAGUE)), winZ = (i, z) => zz(-LEAGUE * i, z), climate = z => ((round(-z / LEAGUE) % 4) + 4) % 4;
  // where on one of the pictures a line of sight hits. X comes back as the spot on the wall
  const aim = (o, d, far = 60) => { if (S.in) return -1; let best = -1, bt = far; HUNG.forEach((h, i) => { if (h.room !== S.room) return; const a = into(h, o.x, o.z), dx = h.c * d.x - h.s * d.z, dz = h.s * d.x + h.c * d.z; if (dz > -1e-3) return; const t = -a[1] / dz; if (t > bt) return; const x = a[0] + dx * t, y = o.y + d.y * t; if (abs(x) < h.W && y > h.Y0 && y < h.Y1) { best = i; bt = t; X.set(x, y, t); } }); return best; };
  const beam = (px, py) => { O.copy(C.cam.position); DR.set(px, py, .5).unproject(C.cam).sub(O).normalize(); };
  const go = (x, z) => { S.path = dodge(W.p[0], W.p[1], way(S.room, roomAt(x, z), x, z)); W.i = 0; S.pt = 0; S.sit = 0; S.lean = 0; S.arr = S.turn = null; };

  // ---- noises. All of them soft, and the ones with a note in them borrow it from the band
  const now = () => C.sound.on && C.sound.c ? C.sound.c.currentTime : 0, N1 = f => (...a) => { const t = now(); if (t) f(C.sound, t, ...a); };
  const boards = N1((s, t, k, wet_) => { s.hiss(t, .09, .085 * k, 210 + 60 * C.rng(), 'lowpass', 1, .005); s.tone(66 + 8 * C.rng(), t, .11, .05 * k, 'sine', s.lp, .004, .09); s.hiss(t + .03, .05, .012 * k, 1300, 'bandpass', 1, .008); if (wet_ > .12) { s.hiss(t + .05, .11, .05 * wet_, 900, 'bandpass', 3, .03, 1900); } });
  const creak = N1((s, t, k = 1, v = 1) => { for (let i = 0; i < 9; i++) { const q = t + i * .028 * (1 + i * .10), f = (210 + 26 * i) * k; s.hiss(q, .05, .05 * v, f, 'bandpass', 14, .004); s.hiss(q, .04, .025 * v, f * 2.7, 'bandpass', 12, .003); } });
  const click = N1((s, t) => { s.hiss(t, .03, .12, 1500, 'bandpass', 3, .002); s.hiss(t + .035, .05, .09, 600, 'bandpass', 3, .002); }), pat = N1((s, t, v = 1) => { s.hiss(t, .10, .09 * v, 330, 'lowpass', 1, .006); s.tone(98, t, .12, .05 * v, 'sine', s.band, .004, .1); }), snort = N1((s, t) => { s.hiss(t, .5, .05, 190, 'bandpass', 5, .3, 260); s.hiss(t + .75, .9, .028, 700, 'bandpass', 1.4, .2, 380); });
  const plip = N1((s, t, v = 1) => { const m = tuned(74), o = s.tone(F(m), t, .3, .035 * v, 'sine', s.band, .004, .26); o?.frequency.setValueAtTime(F(m) * .8, t); o?.frequency.exponentialRampToValueAtTime(F(m), t + .06); });
  const step_ = N1((s, t, v) => { const m = tuned([57, 62, 64, 69][floor(C.rng() * 4)]); s.tone(F(m), t, .7, .026 * v, 'sine', s.band, .02, .62); s.hiss(t, .22, .022 * v, 380, 'lowpass', 1, .05, 170); }), dip = N1((s, t, y, v = 1) => { const L = tones(), m = L[clamp(floor(y * L.length), 0, L.length - 1)] + 12 * (y > .6 ? 1 : 0); s.play('bowvibes', clamp(m, 57, 88), t, undefined, .17 * v, {}); s.hiss(t, .5, .035 * v, 420, 'lowpass', 1, .06, 180); }), hum = N1((s, t, m, v = .13, l = 4) => hums(s, tuned(m), t, l, v, .5));

  // ---- answers
  let mk = 0, dk = 0; const hand_ = (p, n, k = .8) => { if (S.paint < .06) return false; const i = mk++ % 10; UN.uFdMark.value[i].set(p.x, p.y, p.z, k); UN.uFdMarkC.value[i].set(...S.pc, S.paint); UN.uFdMarkN.value[i].set(n.x, n.y, n.z, (C.rng() - .5) * .7); S.paint *= .74; pat(.7); return true; };
  const spillAt = (i, k) => { if (S.pool > .3 && S.pk !== i) { const q = UN.uFdPool.value; stamp(q.x, q.z, 1, S.pool * 1.35, UN.uFdPoolC.value.toArray(), 1, 2); S.pool = S.poolTo = 0; } S.pk = i; UN.uFdPoolC.value.lerp(T4.set(...k, 1), S.pool > .1 ? .5 : 1); };
  const dab = i => { const h = HUNG[i], cx_ = X.x / h.k, cy = (X.y - EYE) / h.k + EYE; S.touches++; const k = juice(pal[i], cy, cx_); S.pc = k; S.paint = 1; S.hit = -1.5; dip(clamp((cy - 2) / 14)); spillAt(i, k); const j = dk++ % 4; UN.uFdDrip.value[j].set(X.x, X.y, X.y, i); UN.uFdDripC.value[j].set(...k, 1); if (S.pool <= .01) S.p0 = X.x; if (S.touches === 1) C.soon(1.3, () => { if (!S.in) C.say('Everybody does.', 'the guard'); }); };
  const ring = (x, z, c = 0) => { const L = P.uFdRing.value; let b = 0; L.forEach((r, i) => { if (r.w < L[b].w) b = i; }); L[b].set(x, z, .2, 1); P.uFdRingC.value[b].w = c; };
  const bloom = (x, y) => { const L = P.uFdBlo.value; let b = 0; L.forEach((r, i) => { if (r.w < L[b].w) b = i; }); L[b].set(x, y, 1.4, .05); S.bl[b] = 0; };
  const near_ = (p, d) => hypot(p[0] - W.p[0], p[1] - W.p[1]) < d;
  // a click on something a long way off is how you walk to it
  const reach = (p, d, f) => h => { if (near_(p, d)) return f(h); const a = Math.atan2(W.p[0] - p[0], W.p[1] - p[1]); go(p[0] + sin(a) * d * .62, p[1] + cos(a) * d * .62); S.arr = { p, d, f, h }; }, hit_ = h => Q.copy(h.o).addScaledVector(h.d, h.z || h.o.distanceTo(h.c)).clone();
  const guardQ = ["I've just done that floor.", "I didn't see anything.", "It's only a painting.", "You want to try the little one."];
  const touch = () => { const a = []; if (S.lid > .3) return a;
    if (!S.in) { const r = S.room; HUNG.forEach((h, i) => { if (h.room !== r) return;
        const b = outof(h, 0, h.bench); a.push({ p: v3(b[0], 1.6, b[1]), r: 2.6, quiet: 1, f: reach(b, 13, g => { if (hand_(v3(clamp(hit_(g).x, b[0] - 1, b[0] + 1), 1.87, clamp(hit_(g).z, b[1] - .7, b[1] + .7)), v3(0, 1, 0), .7)) return; if (guest.visible && S.gi === i && S.g < 14) { C.say('Budge up.', ''); return; } creak(S.sit === i + 1 ? .8 : 1); S.sit = S.sit === i + 1 ? 0 : i + 1; S.sat[i] = S.t; S.path = null; S.D = min(S.D, 0); }) });
        if (i !== 2) { const k = outof(h, knobX(h), 0); a.push({ p: v3(k[0], KNOB[1], k[1]), r: .8, quiet: 1, f: () => { S.lamp[r] = 1 - S.lamp[r]; click(); if (S.paint > .1 && near_(k, 14)) hand_(v3(...[outof(h, knobX(h) + .1, .02)].map(q => [q[0], KNOB[1] - .2, q[1]])[0]), v3(h.s, 0, h.c), .7); } }); }
        const l = outof(h, h.label[0], 0); a.push({ p: v3(l[0], h.label[1], l[1]), r: 1.15, quiet: 1, f: () => { if (!near_(l, 30)) { const q = outof(h, h.label[0] * .8, 11); return go(q[0], q[1]); } if (S.lean > 0) { S.lean = .01; return; } type(i, notes(i)); S.lean = 8; S.li = i; S.path = null; pat(.6); } }); });
      if (r === 0) { if (S.gone_) a.push({ p: v3(guardAt[0], 2.4, guardAt[1]), r: 1.9, quiet: 1, f: reach(guardAt, 15, () => { S.nod = .01; S.path = null; creak(1.2); }) }); else a.push({ p: v3(GUARD[0], 4.3, GUARD[1]), r: 2.1, quiet: 1, f: reach(guardAt, 26, h => { if (hand_(hit_(h), h.d.clone().negate(), .7)) { S.look = 3; return; } if (S.look <= 0) snort(); S.look = 5; if (S.awake > .5 || S.asked++ > 0) C.say(guardQ[S.gq++ % 4], 'the guard'); }) }); }
      if (kid.visible && S.kid !== 'gone') a.push({ p: v3(kid.position.x, 2.4, kid.position.z), r: 1.5, quiet: 1, f: () => { hum(69, .10, 2); S.kidT = 0; } }); if (guest.visible) a.push({ p: v3(guest.position.x, 4, guest.position.z), r: 2, quiet: 1, f: () => { S.gl = 3; pat(.5); } });
      if (board.visible) a.push({ p: v3(board.position.x, 1.6, board.position.z), r: 1.6, quiet: 1, f: reach([board.position.x, board.position.z], 13, () => { S.bw = 1; creak(1.7, .7); }) });
      if (r === 3) a.push({ p: v3(-95, 6, OUT[0]), r: 4.6, quiet: 1, f: reach([-95, OUT[0]], 9, () => leave()) }); }
    else { const h = HUNG[S.act], g = q => { const l = [S.sg * (q[0] - S.hx), S.sg * (q[1] - S.hz)]; return outof(h, l[0], l[1]); }; at.value.forEach((p, i) => { if (who.value[i] < .25) return; const q = g([p.x, p.y]); a.push({ p: v3(q[0], GROUND + (i === 12 ? 2.6 : 4), q[1]), r: i === 12 ? 2 : 2.8, quiet: 1, f: () => { S.turned[i] = 0; hum(57 + [0, 5, 7, 12][i % 4], .12, 4); } }); }); }
    return a; };
  const leave = () => { if (S.out) return; S.out = 1; creak(.7); C.go(null, { x: .5, y: .5 }); };
  const poke = h => { if (S.lid > .3) return true; const o = h.o, d = h.d;
    if (!S.in) { const i = aim(o, d);
      if (i === 2 && S.crook && X.z < 24) { S.crook = 0; creak(1.5, .8); dip(.8); C.soon(1.6, () => { if (!S.in) C.say("That's been bothering me.", ''); }); return true; }
      if (i >= 0) { if (X.z < 15) dab(i); else { const g = HUNG[i], q = outof(g, clamp(X.x, -3, 3), i === 2 ? 8 : 10); go(q[0], q[1]); S.turn = outof(g, 0, 0); } return true; }
      if (h.p && !h.sky) { const p = h.p.clone(), r = ROOMS[S.room], up = p.y < .3; let n = v3(0, 1, 0); if (!up) { const w = [p.x - r[0], r[1] - p.x, p.z - r[2], r[3] - p.z], j = w.indexOf(min(...w)); n = v3([1, -1, 0, 0][j], 0, [0, 0, 1, -1][j]); if (p.y > r[4] - .3) return true; }
        if (h.z < 14 && S.paint > .06) { hand_(p, n, .8); return true; } if (up || h.z > 13) { const q = [p.x + n.x * 6 * !up, p.z + n.z * 6 * !up]; indoors(q); go(q[0], q[1]); } else pat(); } return true; }
    // and in there. Which way that is, on the long floor
    const g = HUNG[S.act], dx = S.sg * (g.c * d.x - g.s * d.z), dz = S.sg * (g.s * d.x + g.c * d.z), t = abs(dz) > 1e-3 ? (S.hz - S.I[1]) / dz : -1;
    if (t > 0 && t < 90) { const x = S.I[0] + dx * t - S.hx, y = o.y + d.y * t; if (abs(x) < g.W + 1 && y > g.Y0 - 2 && y < g.Y1 + 2) { S.path = [[S.hx, S.hz + sign(S.I[1] - S.hz) * 3, 2], [S.hx, S.hz - sign(S.I[1] - S.hz) * 6, 1]]; W.i = 0; S.pt = 0; dip(.7); return true; } }
    for (let i = 0; i < NSL; i++) { const s = P.uFdSlab.value[i], c = (s.y - S.I[1]) / dz; if (c > 0 && c < 90 && S.near[1] > .3 && abs(S.I[0] + dx * c - s.x) < s.z + .8 && o.y + d.y * c - GROUND < s.w + 1) { light(i); return true; } }
    if (d.y < -.004) { const r = min((o.y - GROUND) / -d.y, 160); ring(S.I[0] + dx * r, S.I[1] + dz * r); dip(clamp(r / 70)); if (r > 9) { const k = min(r, 60) / r; S.path = [[S.I[0] + dx * r * k, S.I[1] + dz * r * k, 1.5]]; W.i = 0; S.pt = 0; } return true; }
    let az = Math.atan2(dx, -dz); const f = abs(az) > PI / 2; az = (sign(az) || 1) * (f ? PI - abs(az) : abs(az)); bloom(16 * az, 16 * d.y); { const q = P.uFdSun.value; if (q.w * S.near[3] > .3 && !f && abs(16 * az - q.x) < 3 && abs(16 * d.y - q.y) < 3) { S.sunk = min(1, S.sunk + .22); hum(50, .2, 5); } else hum(69 + [0, 5, 7][clamp(floor(d.y * 9), 0, 2)], .10, 3.6); } return true; };
  const NOTE = [57, 62, 64, 69, 71, 74, 76], light = i => { if (S.slab[i] === 1) return; S.slab[i] = 1; S.lit++; const t = now(); if (t) { C.sound.play('bowvibes', tuned(NOTE[i]), t, undefined, .3, {}); hums(C.sound, tuned(NOTE[i] - 12), t, 6, .13, 1.2); } if (S.lit === NSL) C.soon(1.8, () => { S.dawn_ = 1; dip(.9); }); };
  R.scene.onAfterRender = (r, s, cam) => { if (cam !== C.cam) return; const was = gl.getRenderTarget(), z = u.uRes.value, h_ = HUNG[S.act]; if (!easel.shot) while (!easel.shot) paintOn(); else for (let i = 0; i < 2; i++) paintOn(); if (S.t > .6 && !S.dried) { S.dried = 1; while (paintOn()); } if (easel.has !== S.act && !easel.q.length && !S.in) easel.q.push(S.act);
    if (stamps.length || !S.swept) { const ac = gl.autoClear; gl.autoClear = false; if (!S.swept) { S.swept = 1; gl.setRenderTarget(floor_); gl.clear(); } for (const a of stamps) { const q = stampM.uniforms; q.uAt.value.set(a[0], a[1], a[2], a[3]); q.uC.value.set(a[4], a[5], a[6], a[7]); q.uHow.value.set(a[8], a[9], a[10], a[11]); I.fs(stampM, floor_); } stamps.length = 0; gl.autoClear = ac; }
    P.uFdV.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert(); P.uCam.value.copy(cam.position); UN.uFdR.value.setFromMatrix4(cam.matrixWorld); UN.uFdMode.value.z = 2 * Math.tan(cam.fov * PI / 360) / z.y;
    const n = min(3, floor(S.sub)), M_ = wetM.uniforms, win = P.uFdWin.value.x > .5; S.sub = S.sub > 8 ? 0 : S.sub - n; for (let i = 0; i < n; i++) { M_.tW.value = wet[0].texture; M_.uP.value.set(S.wx_, S.wy, S.dx / n, S.dy / n); M_.uQ.value.set(win ? .10 : .072, S.hit / n, win ? z.x / z.y : 1, S.on); M_.uK.value.set(win ? 14 : 20, S.held ? .996 : .985); I.fs(wetM, wet[1]); wet.reverse(); } if (n) { S.dx = S.dy = S.hit = 0; } P.uFdW.value = wet[0].texture;
    const mode = UN.uFdMode.value, live = S.in || P.uFdIn.value.x > 0 || UN.uFdRoom.value.z > -2; mode.y = S.in ? 0 : easel.has === S.act ? S.live : 0;
    if (live || mode.y > 0) { const k = !S.in && S.lz > 15 * h_.k + 1 ? low ? .75 : 1 : low ? .4 : .5, w = max(8, round(z.x * k)), h = max(8, round(z.y * k)); if (field.width !== w || field.height !== h) field.setSize(w, h); P.uFdLod.value = max(0, Math.log2(easel.n / TILE * max(.5, S.lz / h_.k) * 2 * Math.tan(cam.fov * PI / 360) / h) - .5); I.fs(fieldM, field); } gl.setRenderTarget(was); };
  const wipe = () => { const t = gl.getRenderTarget(); for (const w of wet) { gl.setRenderTarget(w); gl.clear(); } gl.setRenderTarget(t); };

  // ---- the long floor inside: what's standing about on it
  const DOORS7 = [[-15, 22, 2.6, 13], [13, 34, 3.4, 17], [-31, 3, 4.2, 21], [24, -6, 2.3, 11], [-10, -26, 3.8, 19], [17, -42, 3, 15], [-3, -58, 5, 25]], HUES = [[.80, .10, .05], [.95, .40, .07], [.62, .07, .20], [.12, .20, .95], [.42, .10, .62], [.95, .62, .16], [.80, .74, .92]], FOLK = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 14, 15], MANY = [8, 11, 4, 6];
  const mob = FOLK.map((i, j) => ({ i, j, x: 0, z: 0, k: 0, live: 0, b: 0 })), KID = [-17, -27], BREAK = [13, -34];
  const born = a => { const ahead = C.rng() < .8, b = (C.rng() - .5) * (ahead ? 1.9 : 5.5), f = S.fa ?? 0, d = mix(44, 82, C.rng()); a.x = S.I[0] + sin(f + b) * d; a.z = S.I[1] - cos(f + b) * d; const sd = sign(S.I[1] - S.hz) || 1; if ((a.z - S.hz) * sd < 3) { a.z = S.hz + sd * mix(3, 14, C.rng()); a.x = S.hx + (C.rng() < .5 ? -1 : 1) * mix(HUNG[S.act].W + 4, 34, C.rng()); } a.k = 0; a.live = 1; };
  // getting in, and getting out again
  const enter_ = (i, x, z, f, v = 0) => { S.in = 1; S.act = i; S.inT = 0; S.still = 0; S.I = W.p = [S.wx[i] + x, -LEAGUE * i + z]; W.face = f; W.bounds = null; W.solids = []; W.v = [sin(f) * v, -cos(f) * v]; W.gone = 0; S.path = S.turn = null; S.D = 0; S.back = 0; S.sit = S.lean = 0; S.g = 0; S.gone = 0; S.told = 0; S.goal = 0; S.from = i; S.adT = S.lamp[HUNG[i].room] ? 0 : 6; S.wipe = 1; UN.uFdTouch.value.set(0, 0, 0, 0); S.fa = f; if (S.kid === 'out') { S.kid = 'with'; S.kx = S.I[0] - 3; S.kz = S.I[1] + 3; kid.visible = false; } if (S.kid === 'home') { S.kid = 'gone'; kid.visible = false; trail(0, 3, [kid.position.x, kid.position.z], [-93, OUT[0]], SOLE[2], .55, 1.5); } frame(); for (const a of mob) { born(a); a.k = C.rng(); } S.walks[i] ||= 0; };
  const leaveBy = (lx, lz, f) => { const i = S.act, h = HUNG[i], q = outof(h, lx, lz); S.in = 0; W.p = q; W.face = f - h.th; W.bounds = indoors; W.solids = GAL.concat(board.visible ? [[board.position.x, board.position.z, .9]] : []); const sp = hypot(...W.v) * .8; W.v = [sin(W.face) * sp, -cos(W.face) * sp]; S.room = h.room; S.back = 1; S.fl = 50; S.open = 1; S.D = -3; S.m = 1; S.still = 0; S.walks[i]++; S.exits++; S.sole = [...SOLE[i]]; S.wetness = 1; S.steps = 0; S.path = S.path ? [[...outof(h, clamp(lx, -3, 3), i === 2 ? 8 : 12), 1.5]] : null; W.i = 0; S.pt = 0; S.wipe = 1; S.crumbs = []; P.uFdBlue.value = 0; for (let j = 0; j < 3; j++) { const p = outof(h, lx + (C.rng() - .5) * 1.6, 1.6 + j * .9); stamp(p[0], p[1], C.rng() * 6, 1.5 - j * .35, S.sole, 1, 2); }
    if (S.kid === 'with') { S.kid = 'out'; kid.visible = true; const p = outof(h, lx + 1.6, .6); kid.position.set(p[0], 0, p[1]); S.kidA = W.face; }
    if (S.met && S.gone_) { S.gone_ = 0; S.awake = 0; S.met = 2; trail(1, 0, outof(HUNG[3], 2, 1.5), guardAt, SOLE[3], .95, 2.2, 1); }
    else if (S.exits === 1) S.wantB = i + 1; else if (S.exits === 2) { S.awake = 1; C.soon(3, () => { if (!S.in) C.say("I've just done that floor.", 'the guard'); }); } else if (S.exits >= 3 && !S.met && S.kid !== 'out') { S.gone_ = 1; S.look = 0; } };
  const trail = (a, b, p, q, c, size, gap, kind = 0) => { const P_ = [p, ...way(a, b, q[0], q[1])]; let side = 1, n = 0; for (let i = 1; i < P_.length; i++) { const [x, z] = P_[i - 1], dx = P_[i][0] - x, dz = P_[i][1] - z, l = hypot(dx, dz), f = Math.atan2(dx, -dz); for (let s = 0; s < l && n < 56; s += gap * 1.6, n++) { side = -side; stamp(x + dx * s / l + cos(f) * side * .42 * size, z + dz * s / l + sin(f) * side * .42 * size, f, size, c, .95 - .35 * n / 56, kind, side); } } };
  // which window's nearest, and which side of it we are
  const frame = () => { const i = climate(S.I[1]); S.act = i; S.hx = S.wx[i]; S.hz = winZ(i, S.I[1]); S.sg = S.I[1] - S.hz > 0 ? -1 : 1; };
  const unsee = (x, z) => { const dx = x - W.p[0], dz = z - W.p[1], d = hypot(dx, dz); return d > 9 && (dx * sin(W.face) - dz * cos(W.face)) / d < .25; };

  const step = (dt, s) => {
    S.t += dt; const t = S.t, go_ = s.go || { x: 0, y: 0 }, L = s.look || { x: 0, y: 0 }, push = hypot(go_.x, go_.y) > .12, turnin = abs(L.x) + abs(L.y) > .003 || abs(s.turn || 0) > .1, auto = s.auto || 0;
    if (push || turnin || s.tap || s.held || s.zoom) { S.alone = 0; S.played = 1; } else S.alone += dt; const self = S.played ? S.alone > 42 : auto > .5 && t > 1; S.self = self; R.show = S.played ? S.alone > 100 ? 1 : 1e9 : 135;
    if (push) { S.path = S.arr = S.turn = null; S.lean = 0; if (S.sit) { S.sit = 0; creak(.8, .6); } if (S.nod && S.nod < 3) S.nod = 0; } S.zoom = clamp(S.zoom + (s.zoom || 0) * .5, 0, 1); if (push) S.zoom = max(0, S.zoom - dt * .8);

    // ---- are you keeping still?
    const mv = push || S.path ? 1 : turnin ? min(.6, .2 + (abs(L.x) + abs(L.y)) / max(dt, .004) * .25) : 0; S.m += (mv - S.m) * ease(dt, mv > S.m ? 9 : 1.8); const m = S.m; S.still = m > .4 ? 0 : S.still + dt;
    const busy = S.lid > .5 || (S.nod > 0); let h = HUNG[S.act], lx = 0, lz = 60, take = false;
    if (!S.in) { S.room = roomAt(W.p[0], W.p[1]); const k = OF[S.room]; if (k >= 0) { S.act = k; h = HUNG[k]; } [lx, lz] = into(h, W.p[0], W.p[1]); const off = near(W.face + h.th - Math.atan2(-lx, max(lz, 10)));
      if (self && !S.path && !busy && S.D < .3 && S.D >= 0 && !S.back) { // nobody's playing, so it plays itself
        const r = S.room, i = k >= 0 ? k : 0, q = outof(HUNG[i], 0, i === 2 ? 14 : 30), d = hypot(q[0] - W.p[0], q[1] - W.p[1]); if (k < 0 || d > 19 || lz < 6) { go(q[0], q[1]); } else if (abs(off) > .1) W.face -= clamp(off, -1, 1) * dt * .7; }
      take = k >= 0 && lz > 0 && lz < 54 && abs(off) < .60 && m < .16 && !S.path && S.lean <= 0 && !busy && !(S.look > 0 && k === 0) && !S.out; S.D = take ? min(S.D, 60) + dt * (S.sit ? 1.2 : 1) * (k === 1 ? S.lamp[2] ? .72 : 1.25 : 1) : S.D < 0 ? min(0, S.D + dt) : max(0, min(S.D, 3) - dt * (1 + 5 * m));
      const D = S.D, o = ss(.4, 3, D) * (1 - .8 * m); S.open += (o - S.open) * ease(dt, o > S.open ? 1.6 : 6); }
    // ---- feet
    if (busy) { if (S.nod) nodding(dt); }
    else if (S.in) { const w = P.uFdIw.value, was = sign(S.I[1] - S.hz), i0 = S.act; S.inT += dt; if (self) selfIn();
      if (S.inT < 5 && !push && !S.path) { const v = 7 * exp(-S.inT * .62); W.p[0] += sin(W.face) * v * dt; W.p[1] -= cos(W.face) * v * dt; } walk(dt, s); // you come in with a bit of way on
      const dz = S.I[1] - S.hz, rx = S.I[0] - S.hx, W_ = HUNG[i0].W; if (abs(dz) < 10 && abs(rx) < W_ + 3.5 && abs(rx) > W_ - 1.4 && W.v[1] * dz < -.5) S.I[0] += (S.hx + sign(rx) * (W_ - 1.4) - S.I[0]) * ease(dt, 5);
      if (sign(dz) !== was && was && abs(rx) < W_ + .3 && S.inT > .4 && !S.gone) leaveBy(S.sg * rx, 1.2, W.face + (S.sg < 0 ? PI : 0)); else frame(); }
    else if (take && S.D > (S.sit ? 6 : 2.2)) { S.sit = 0; S.v += (min(12, lz * .28 + 3.4) - S.v) * ease(dt, .9); const z = lz - S.v * dt, x = lx + (clamp(lx, -h.W * .3, h.W * .3) - lx) * ease(dt, .25 + 5 / max(lz, 2)), q = outof(h, x, z); W.p[0] = q[0]; W.p[1] = q[1]; W.v = [0, 0]; W.face -= near(W.face + h.th - Math.atan2(-x, max(z, 10))) * ease(dt, 1.5); W.tilt += (.03 - W.tilt) * ease(dt, 1.2); W.moving *= exp(-dt * 3); lx = x; lz = z; if (z < .15) { S.stood[S.act] = t - S.since; enter_(S.act, x, z, near(W.face + h.th), S.v * .4); } }
    else if (S.sit) { S.v = 0; const b = HUNG[S.sit - 1], q = outof(b, 0, b.bench + .3), e = ease(dt, 3.2); W.p[0] += (q[0] - W.p[0]) * e; W.p[1] += (q[1] - W.p[1]) * e; W.v = [0, 0]; if (t - S.sat[S.sit - 1] < 1.6 && !turnin) W.face -= near(W.face + b.th) * ease(dt, 2.6); W.face -= L.x * W.sense; W.tilt = clamp(W.tilt + L.y * W.sense * .8, ...W.tilts); W.moving *= exp(-dt * 5); }
    else { S.v = 0; walk(dt, s); if (S.room === 3 && W.p[0] < -92.2 && abs(W.p[1] - OUT[0]) < 3.2 && W.v[0] < -2 && !self) leave(); }
    if (m > .5) S.since = t; if (!S.in) { h = HUNG[S.act]; [lx, lz] = into(h, W.p[0], W.p[1]); } const ins = S.in;
    if (ins) { h = HUNG[S.act]; lx = S.sg * (S.I[0] - S.hx); lz = S.sg * (S.I[1] - S.hz); } S.lz = lz; S.lx = lx;

    // ---- footprints
    if (W.foot && W.moving > .12) { S.side = -(S.side || 1); const f = W.face, px = W.p[0] + cos(f) * S.side * .55, pz = W.p[1] + sin(f) * S.side * .55;
      if (ins) { ring(px, pz, -.35); step_(.7 + .5 * W.moving); const k = climate(S.I[1]), c = SOLE[k], d = abs(c[0] - S.sole[0]) + abs(c[1] - S.sole[1]) + abs(c[2] - S.sole[2]); if (S.wetness > .2 && d > .12) { const j = S.sn++ % NS; P.uFdStain.value[j].set(px, pz, 2.2, .1); P.uFdStainC.value[j].set(...S.sole, min(1, d * 1.1)); } for (let j = 0; j < 3; j++) S.sole[j] = mix(S.sole[j], c[j], .13); S.wetness = max(S.wetness, .9); }
      else { const q = UN.uFdPool.value; if (S.pool > .3 && hypot(px - q.x, pz - q.z) < S.pool) { S.sole = UN.uFdPoolC.value.toArray().slice(0, 3); S.wetness = 1; S.steps = 0; } boards(.7 + .5 * W.moving, S.wetness); if (sin(floor(px / 2.4) * 12.9 + floor(pz / 2.4) * 78.2) > .93) creak(.62, .35); if (S.wetness > .09) { const p = ROOMS[S.room]; if (px > p[0] && px < p[1]) stamp(px, pz, f, 1, S.sole, min(1, S.wetness * 1.15), 0, S.side); S.wetness *= S.steps++ < 7 ? .985 : .955; } } }
    P.uFdStain.value.forEach((q, i) => { const c = P.uFdStainC.value[i]; if (c.w <= 0) return; q.z += dt * 1.5; q.w = min(q.w + dt * 2, c.w); c.w = max(0, c.w - dt * .09); if (c.w <= 0) q.w = 0; });

    // ---- which colours are round you
    const q_ = -S.I[1] / LEAGUE, qi = floor(q_), qf = ss(.36, .80, q_ - qi), a0 = ((qi % 4) + 4) % 4, a1 = (a0 + 1) % 4; S.near.fill(0); if (ins) { S.near[a0] = 1 - qf; S.near[a1] = qf; } const N = S.near;
    if (ins) { S.adT = clamp(S.adT + dt * (N[1] > .5 ? m < .3 ? 1.2 : -.55 : -2), 0, 17); for (let i = 0; i < 4; i++) { const wz = winZ(i, S.I[1]), d = hypot(S.wx[i] - S.I[0], wz - S.I[1]), to = S.I[0] * (i === S.from ? .7 : 1) + HUNG[i].x * .7; if (d > 74) S.wx[i] += clamp(to - S.wx[i], -1, 1) * dt * 7; } } const ad = ss(2, 13, S.adT) * N[1], bl = ss(11, 24, S.still) * (N[0] + N[1]); S.ad += (ad - S.ad) * ease(dt, ad > S.ad ? 1 : 2.4); P.uFdBlue.value += (bl - P.uFdBlue.value) * ease(dt, bl > P.uFdBlue.value ? .8 : 2.2); S.dawn += ((S.dawn_ ? 1 : 0) - S.dawn) * ease(dt, .35);

    // ---- the picture, and what comes out of it
    P.uFdAct.value = S.act;
    const I_ = P.uFdIn.value, sm = S.act === 2 ? .62 : 1, open = S.open, br = open * (calm ? .4 : 1), wd = abs(S.I[1] - S.hz); if (ins) S.fl = 58; else { const f = S.D < 0 || !take ? -2.2 : mix(-2.2, -1, ss(0, .6, open)) + open * (1.6 + 4.5 * ss(26, 13, lz) + 15 * ss(14, 7, lz) + 42 * ss(8, 2.5, lz)); S.fl += (f - S.fl) * ease(dt, f > S.fl ? 2.4 : S.back > .5 ? 1.9 : 4.5); if (S.back && S.fl < -1.7) S.back = max(0, S.back - dt * 1.6); }
    S.ix = ins ? 1 : max(ss(14 * sm, 1.8, lz) * ss(.2, .75, open), ss(0, 1, S.back)); I_.set(S.ix, (.16 + 1.1 * ss(24 * sm, 4, lz)) * open - .06 * m * open, S.ad * (1 - .88 * S.dawn), ins ? ss(74, 48, wd) : 0); const live = ins ? 0 : open > .012 || S.back > 0 || (s.held && S.over >= 0) ? 1 : 0; S.live = clamp(S.live + (live ? dt * 5 : -dt * 3)); if (S.back > .9) S.live = 1;
    UN.uFdMode.value.x = ins ? 1 : 0; UN.uFdRoom.value.set(N[2], mix(150, 85, N[2]), S.fl, ins ? 0 : max(ss(15, 6, lz) * open, ss(0, .7, S.back) * ss(4, 26, S.fl))); P.uFdIw.value.set(S.sg, S.hx, S.hz, 0); if (!ins) P.uFdIw.value.set(1, S.wx[S.act], -LEAGUE * S.act, 0); P.uFdT.value += dt * (.4 + .6 * (ins ? 1 : open));
    P.uFdDo.value.w = 1 - .10 * m + .10 * S.dawn; { const g = P.uFdGo.value; g.x = S.y - GROUND; g.y = .16 * sin(t * .5) + .10 * sin(t * .31); g.z = 4; g.w = .22 * S.ad; } const W_ = P.uFdWin.value, scr = ins || (lz < 6 && open > .3) ? 1 : 0; if (scr !== W_.x) { W_.x = scr; S.wipe = 1; } W_.z = max(0, S.fl) * 1.5 + 5; if (S.wipe) { S.wipe = 0; wipe(); }
    { const ex = lx / h.k, ey = (S.y - EYE) / h.k + EYE, ez = lz / h.k, f = min(1, D0 / max(ez, .01)); P.uFdE.value.set(ex * f * open + br * .5 * sin(t * .43) * ss(1, 12, ez), EYE + (ey - EYE) * f * open + br * .35 * sin(t * .31 + 1) * ss(1, 12, ez), mix(D0, max(min(D0, ez), .02), open > .02 ? 1 : 0)); }
    P.uFdRing.value.forEach((r, i) => { if (r.w > 0) { r.z += dt; r.w = max(0, r.w - dt * (P.uFdRingC.value[i].w < 0 ? .6 : .26)); } }); P.uFdBlo.value.forEach((q, i) => { if (q.w <= 0) return; const b = S.bl[i] = (S.bl[i] || 0) + dt; q.z = 1.4 + b * 1.5; q.w = b > 5 ? 0 : ss(0, .8, b) * (1 - ss(1.4, 5, b)) + 1e-4; });
    { const d = LIGHT[1], b = [.17, .56, .46, .34], k = S.dawn; P.uFdLa.value[1].set(...d.map((x, i) => mix(x, b[i], k))); P.uFdLb.value[1].y = mix(HOW[1][1], .74, k); }
    P.uFdPan.value.forEach((q, i) => { q.set(S.wx[i], ins ? winZ(i, S.I[1]) : -999, 0, ins ? 1 : 0); }); P.uFdPan.value[0].z = cos(W.face); P.uFdPan.value[1].z = sin(W.face);
    // seven doors in the dark
    DOORS7.forEach(([x, z, w, tall], i) => { const q = P.uFdSlab.value[i]; q.set(S.wx[1] + x, winZ(1, S.I[1]) + z, w, tall); S.glow[i] += ((S.slab[i] === 1 ? 1 : 0) - S.glow[i]) * ease(dt, 1.1); P.uFdSlabC.value[i].set(...HUES[i], S.glow[i] * (.8 + .06 * sin(t * .7 + i * 2)) + .035 * S.ad); if (ins && N[1] > .5 && S.slab[i] !== 1 && hypot(q.x - S.I[0], q.y - S.I[1]) < 6 + w) light(i); });
    // the sun in the yellow one goes down as you walk at it
    { const d = winZ(3, S.I[1]) - S.I[1], k = clamp((d + 66) / 138 + S.sunk), y = mix(6.4, -2.6, k); const q = P.uFdSun.value; q.set(3.6 + (S.wx[3] - S.I[0]) * .02, y, 1.75, .95 * ss(-2.2, -.6, y)); if (ins && N[3] > .5 && y < -2 && !S.night) { S.night = 1; hum(50, .16, 7); } if (N[3] < .05) { S.sunk = 0; S.night = 0; } }

    // ---- fingers
    S.over = -1; if (!ins && !scr) { beam(s.px || 0, s.py || 0); S.over = aim(O, DR); } if (scr) { S.wx_ = (s.px || 0) * .5 + .5; S.wy = (s.py || 0) * .5 + .5; } else if (S.over === S.act) { S.wx_ = X.x / h.k / 22 + .5; S.wy = ((X.y - EYE) / h.k + EYE - 9) / 22 + .5; } if (S.gone) { S.wx_ = S.tx; S.wy = S.ty; }
    const on = scr || S.over === S.act; S.held = !!s.held; S.on = scr ? s.held ? .5 : .22 : on ? s.held ? 1 : .2 : 0; if (S.pwx !== undefined && on && S.pw === scr) { const a = S.wx_ - S.pwx, b = S.wy - S.pwy; if (hypot(a, b) < .3) { S.dx += a; S.dy += b; } } S.pw = scr; if (on) { S.pwx = S.wx_; S.pwy = S.wy; } else S.pwx = undefined; S.wx0 = S.wx_; S.sub += dt * 60;

    // ---- paint where it shouldn't be
    UN.uFdDrip.value.forEach((d, i) => { const c = UN.uFdDripC.value[i]; if (c.w <= 0) return; if (d.z > 0) { const g = HUNG[d.w | 0]; d.z = max(0, d.z - dt * (d.z > g.Y0 ? 3.2 * max(g.k, .5) : 1.2) * (.8 + .1 * i)); if (d.z === 0) { S.poolTo = min(5.4, S.poolTo + .85); if (S.room === g.room && !ins) plip(); } } else c.w = max(0, c.w - dt * .05); }); S.pool += (S.poolTo - S.pool) * ease(dt, .5); { const g = HUNG[S.pk], k = S.pk === 0 ? .85 * ss(1, 4.6, S.pool) : 0, p = outof(g, mix(S.p0 || 0, GUARD[0] - 2.8, k), .35 + .36 * S.pool), q = UN.uFdPool.value; q.set(p[0], S.pool, p[1], clamp(S.pool * 2)); }

    // ---- lamps
    for (let r = 0; r < 5; r++) S.day[r] += (S.lamp[r] + (r === S.room && S.look > 0 ? .1 : 0) + .02 - S.day[r]) * ease(dt, 5); for (let i = 0; i < 4; i++) { const r = HUNG[i].room, d = S.day[r], o = i === S.act && !ins ? open : 0; UN.uFdDay.value[r] = d * (1 - .45 * o); UN.uFdShow.value[i] = 1.02 * mix(.60, 1, clamp(d)); UN.uFdGlow.value[i] = (.36 + 1.0 * o) * mix(1.9, 1, clamp(d)); S.tog[i] += (S.lamp[r] - S.tog[i]) * ease(dt, 26); if (knobs[i]) knobs[i].rotation.x = 0; if (knobs[i]) { knobs[i].rotation.order = 'YXZ'; knobs[i].rotation.x = mix(.70, -.70, S.tog[i]); } UN.uFdKn.value[i] = S.tog[i] * 2 - 1; const b = t - S.sat[i]; seats[i].position.y = -.07 * exp(-4 * b) * sin(b * 14); } UN.uFdDay.value[3] = S.day[3]; P.uFdDo.value.z = UN.uFdShow.value[S.act] * (1 + .33 * open - .05 * m * open); S.crooked += ((S.crook ? 1 : 0) - S.crooked) * ease(dt, 3); P.uFdTilt.value = -.062 * S.crooked * (1 + .35 * exp(-3 * S.crooked) * 0);

    people_(dt, s, ins, m); everybody(dt, ins, m, N);

    // ---- your head
    { const bob = W.bob(calm) * (ins ? 2.2 : 3.4), yy = S.nod ? mix(TALL, 5.1, ss(0, 1.5, S.nod)) : ins ? EYE : S.sit ? 4.75 : mix(TALL, EYE, take || S.back ? ss(16, 3, lz) * max(open, S.back) : 0); S.y0 += (yy - S.y0) * ease(dt, 3); S.y = S.y0 + bob + (calm ? 0 : .05 * sin(t * .5)); S.roll += ((ins ? .13 * N[2] * S.crooked : 0) - S.roll) * ease(dt, 1.2); S.lean = max(0, S.lean - dt); S.le += ((S.lean > 0 ? 1 : 0) - S.le) * ease(dt, 2.8); const l = S.lid_ - S.lid; S.lid = clamp(S.lid + clamp(l, -dt * S.lidv, dt * S.lidv)); UN.uFdLid.value.x = ss(0, 1, S.lid); if (S.then && S.lid > .985) { const f = S.then; S.then = null; f(); } }
    for (const c of crowd) { c.visible = !!ins; if (ins) { const g = HUNG[S.act], q = outof(g, -S.sg * S.hx, -S.sg * S.hz); c.position.x = q[0]; c.position.z = q[1]; c.rotation.y = g.th + (S.sg < 0 ? PI : 0); } }
    { const c = S.cam, f = ins ? W.face - h.th - (S.sg < 0 ? PI : 0) : W.face, p = ins ? outof(h, lx, lz) : W.p; c[0] = p[0]; c[1] = S.y; c[2] = p[1]; c[3] = f; UN.uFdMe.value.set(p[0], p[1], 0, ins ? 0 : 1); }

    // ---- and what it sounds like
    const q = MOOD; q.want = ins ? climate(S.I[1]) : S.act; q.in = ins ? 1 : 0; q.open = open; q.dawn = S.dawn * N[1]; q.turn = S.g > 9 ? ss(9, 15, S.g) : 0; if (now()) { const T = taps(C.sound), w = now(), quiet = 1 - m, up = m > .3 ? .22 : 1.1, g = (n, v) => n.gain.setTargetAtTime(v, w, up), st = ss(.2, 3, S.still); g(T.low, ins ? mix(.36, 1, quiet) : .34 + .5 * open + .16 * st); g(T.mid, (ins ? mix(.10, 1, quiet) : .14 + .16 * st + .8 * open) * (1 - .35 * q.turn)); g(T.top, ins ? mix(.05, 1, quiet * st) : .16 + .3 * st + .6 * open); T.room.gain.setTargetAtTime(ins ? .02 : [.07, .055, .055, .085, .045][S.room], w, .6); T.air.gain.setTargetAtTime(ins ? .018 + .012 * sin(t * .23) + .022 * W.moving + .02 * N[2] : 0, w, .5); T.airF.frequency.setTargetAtTime(330 * N[0] + 170 * N[1] + 900 * N[2] + 560 * N[3] + 60, w, .8); }
  };
  // ---- one foot after the other, or following a path to wherever you clicked
  const walk = (dt, s) => { if (S.turn && !S.path) { const e = near(Math.atan2(S.turn[0] - W.p[0], W.p[1] - S.turn[1]) - W.face); W.face += e * ease(dt, 2.6); if (abs(e) < .03 || S.in || S.lean > 0 || S.sit || s.held) S.turn = null; } // walked up to it, so look at it
    if (S.path && !s.held) { S.pt += dt; const n = W.i; W.step(dt, { ...s, auto: 1, go: null }, S.path); if (W.i >= S.path.length && S.arr && near_(S.arr.p, S.arr.d)) { const a = S.arr; S.path = S.arr = null; W.v = [0, 0]; a.f(a.h); } else if (W.i >= S.path.length || S.pt > 60 || (S.pt > 2.5 && W.moving < .06 && n === W.i)) { S.path = null; W.v = [0, 0]; } } else W.step(dt, { ...s, auto: 0 }); };
  const selfIn = () => { if (S.path || S.gone) return; if (S.inT < 10) return; if (!S.goal) { const i = (S.act + (S.I[1] < S.hz ? 1 : 0)) % 4, z = S.I[1] < S.hz ? S.hz - LEAGUE : S.hz; S.goal = 1; if (abs(z - S.I[1]) > 26) { S.path = [[mix(S.I[0], S.wx[i] , .5) - 5, mix(S.I[1], z, .5), 3], [S.wx[i] + 1, z + 19, 2]]; W.i = 0; S.pt = 0; } } else { const e = near(Math.atan2(S.hx - S.I[0], -(S.hz - S.I[1])) - W.face); W.face += clamp(e, -.5, .5) * .02; } };
  const shut = (f, v = 6) => { S.lid_ = 1; S.lidv = v; S.then = () => { f(); S.lid_ = 0; S.lidv = v * .3; }; };
  // his chair's very comfortable
  const nodding = dt => { S.nod += dt; const n = S.nod, e = ease(dt, 2.6); W.p[0] += (GUARD[0] - .1 - W.p[0]) * e; W.p[1] += (GUARD[1] + .3 - W.p[1]) * e; W.v = [0, 0]; if (n < 3) W.face += near(PI + .42 - W.face) * e; W.tilt += ((n > 3 ? -.42 : -.05) - W.tilt) * ease(dt, n > 3 ? .5 : 2); W.moving = 0; if (n > 2.6 && n < 5) { S.lid_ = .5 + .22 * sin(n * 4); S.lidv = .5; } if (n >= 5 && !S.then && n < 90) { S.nod = 99; S.lid_ = 1; S.lidv = .45; S.then = () => { S.nod = 0; enter_(2, 7, -31, -.5); W.tilt = .2; S.y0 = 4; S.lid_ = 0; S.lidv = .3; }; } };

  // ---- the three of them out here
  const POSE = {}, pose = (...L) => { for (let b = 0; b < BN; b++) { const o = POSE[b] ||= [0, 0, 0, 0, 0, 0]; o.fill(0); for (const [p, w, k = 4] of L) if (w > 0 && p[b]) for (let i = 0; i < p[b].length; i++) o[i] += p[b][i] * w * (i > 2 ? k : 1); } return POSE; }, stride = (q, a, k = 1) => { q[THL][0] -= .42 * a * k; q[THR][0] += .42 * a * k; q[SHL][0] += (.35 * max(0, a) + .12 * abs(a)) * k; q[SHR][0] += (.35 * max(0, -a) + .12 * abs(a)) * k; q[UAL][0] += .22 * a * k; q[UAR][0] -= .22 * a * k; };
  const tip = () => v3(-.243 * 4, .748 * 4, .046 * 4).applyMatrix4(apart[FAR]).applyMatrix4(vB[FAR]).applyMatrix4(guest.matrixWorld);
  const people_ = (dt, s, ins, m) => { const t = S.t, N1_ = S.near[1], B = UN.uFdBlob.value;
    // the guard. Asleep on duty, or not
    guard.visible = !S.gone_; hat.visible = !!S.gone_; guard.position.set(GUARD[0], 0, GUARD[1]); guard.rotation.y = GUARD[2]; B[0].set(GUARD[0], GUARD[1], 1.3, 1); S.look = max(0, S.look - dt); const seen = !ins && S.room === 0, up = S.look > 0 || (S.awake > .5 && seen) ? 1 : 0; S.wake += (up - S.wake) * ease(dt, S.look > 0 ? 7 : 1.6); const q = UN.uFdPool.value, by = S.pk === 0 ? hypot(q.x - GUARD[0] + .5, (GUARD[1] + 1.5 - q.z) * 1.2) - S.pool : 9; S.feet += ((by < .5 && S.pool > .5 ? 1 : 0) - S.feet) * ease(dt, 2.4);
    const br = sin(t * 1.25) * .5 + .5, w = S.wake, a = clamp(near(Math.atan2(W.p[0] - GUARD[0], W.p[1] - GUARD[1]) - GUARD[2]), -1.15, 1.15) * (seen ? 1 : 0); S.eye += (a - S.eye) * ease(dt, 2.4); KIT.guard.y = ss(.35, .75, w); bones({ [CHE]: [-.03 * br - .15 * w, .25 * S.eye * w, 0], [HED]: [.03 * br * (1 - w) - .74 * w, .75 * S.eye * w, -.06 * w], [THL]: [-.34 * S.feet, 0, .02], [THR]: [-.30 * S.feet, 0, -.02], [SHL]: [-.62 * S.feet, 0, 0], [SHR]: [-.56 * S.feet, 0, 0] }, G.guardJ.d, gB);
    // somebody who's come in while you're in there
    const win = ins && P.uFdIn.value.w > .02; if (win && (!guest.visible || S.gi !== S.act)) { guest.visible = true; S.gi = S.act; S.g = 0; S.gx = -.2; } if (!ins && guest.visible && S.room !== HUNG[S.gi].room && S.g < 9) { guest.visible = false; }
    if (guest.visible) { const h = HUNG[S.gi], fw = ins ? near(W.face - Math.atan2(S.hx - S.I[0], -(S.hz - S.I[1]))) : 9, d = abs(S.lz), ok = win && S.gi === S.act && S.still > (N1_ > .5 ? 13 : 5) && abs(fw) < .55 && d > 3 && d < 42; S.gl = max(0, S.gl - dt); if (S.gone) S.g += dt; else if (ok) S.g += dt * (S.self ? 1.15 : 1); else if (S.g > 8) S.g = max(8, S.g - dt * (ins ? 1.7 : 3)); const T = S.g, sit = 1 - ss(14, 16, T), ln = ss(8, 11, T), wk = ss(16, 23, T), rc = ss(25.3, 27.6, T), q = pose([SIT, sit * (1 - ln)], [LEAN, sit * ln], [UP, (1 - sit) * (1 - rc)], [REACH, rc]); stride(q, sin((T - 16) * 5.2) * ss(16, 16.8, T) * (1 - ss(22, 23, T)), 1 - .5 * rc); q[HED][2] += .12 * ss(23.2, 24.2, T) * (1 - rc); { const g = into(h, W.p[0], W.p[1]), look = !ins && sit > .5 ? clamp(near(Math.atan2(g[0] + .2, g[1] - h.bench) - PI), -1.2, 1.2) * (S.gl > 0 || hypot(g[0], g[1] - h.bench) < 14 ? 1 : 0) : 0; S.gh += (look - S.gh) * ease(dt, 3); q[HED][1] += S.gh * .8; q[CHE][1] += S.gh * .3; } bones(q, J4, vB); vB.forEach((M, i) => M.multiply(unV[i])); KIT.guest.y = calm || (t * .31) % 1 > .035 ? 1 : 0;
      const p = outof(h, mix(-.2, -.7, wk), mix(h.bench + .2, 2.05, wk)); guest.position.set(p[0], 0, p[1]); guest.rotation.y = h.th + PI; B[4].set(p[0], p[1], 1.1, 1 - .4 * sit);
      if (T > 23.6 && !S.told && ins) { S.told = 1; C.voice.say("Don't touch the painting.", 'the guard', 3.4, true); }
      if (T > 27.5 && !S.gone && ins) { S.gone = 1; guest.updateMatrixWorld(true); const c = tip(), l = into(h, c.x, c.z), g = c.clone().project(C.cam); S.tx = g.x * .5 + .5; S.ty = g.y * .5 + .5; S.hit = -5; UN.uFdMode.value.w = calm ? .003 : .012; UN.uFdTouch.value.set(l[0], c.y, .01, 0); dip(.7, 1.4); S.end = [S.tx, S.ty]; S.gone = 1; const go = S.self; C.soon(2.2, () => { if (!S.in) return; if (go) { S.out = 1; C.go(null, { x: clamp(S.end[0], .1, .9), y: clamp(S.end[1], .1, .9) }); } else shut(swap); }); }
      if (S.gone) { const o = T - 27.5; UN.uFdTouch.value.z = .3 + 5.2 * o * o * (o < 3 ? 1 : 0) + (o >= 3 ? 60 : 0) + 1.2 * o; } } else B[4].w = 0;
    // and somebody small
    if (kid.visible) { const K = kid.position; S.kidT += dt; let to = null, sp = 0; if (S.kid === 'out') { const c = S.crumbs, l = c[c.length - 1]; if (!l || hypot(l[0] - W.p[0], l[1] - W.p[1]) > 1.4) c.push([W.p[0], W.p[1]]); while (c.length > 1 && hypot(c[0][0] - K.x, c[0][1] - K.z) < 1.5) c.shift(); if (hypot(W.p[0] - K.x, W.p[1] - K.z) > 5 && c.length) to = c[0]; if (S.room === 0 && !ins && near_(guardAt, 17) && !S.gone_) { S.kid = 'home'; S.look = 6; snort(); C.soon(1.2, () => C.voice.say('There you are. Your mother rang.', 'the guard', 4, true)); } } if (!ins && hypot(W.p[0] - K.x, W.p[1] - K.z) < 3.6) { const a = Math.atan2(K.x - W.p[0], K.z - W.p[1]), q = [K.x + sin(a) * 2, K.z + cos(a) * 2]; indoors(q); to = q; } else if (S.kid === 'home') { const g = [GUARD[0] - 4.1, GUARD[1] + 1.2]; if (hypot(g[0] - K.x, g[1] - K.z) > .5) to = g; }
      if (to) { const dx = to[0] - K.x, dz = to[1] - K.z, d = hypot(dx, dz) || 1, far = hypot(W.p[0] - K.x, W.p[1] - K.z); sp = S.kid === 'home' ? 6 : clamp(far * 1.3, 5, 19); K.x += dx / d * min(d, sp * dt); K.z += dz / d * min(d, sp * dt); S.kidA += near(Math.atan2(dx, -dz) - S.kidA) * ease(dt, 7); } else S.kidA += near((S.kid === 'home' ? PI - .3 : Math.atan2(W.p[0] - K.x, -(W.p[1] - K.z))) - S.kidA) * ease(dt, 2); S.kidV += (sp - S.kidV) * ease(dt, 8); const p0 = S.kidP; S.kidP += S.kidV * dt * 1.25; if (floor(p0 / PI) !== floor(S.kidP / PI) && S.kidN < 34) { S.kidN++; const sd = floor(S.kidP / PI) & 1 ? 1 : -1; stamp(K.x + cos(S.kidA) * sd * .22, K.z + sin(S.kidA) * sd * .22, S.kidA, .52, SOLE[2], .9 - S.kidN * .02, 0, sd); pat(.18); }
      const k = clamp(S.kidV / 5), q = pose([UP, 1, 2.4]); stride(q, sin(S.kidP), k * 1.25); q[HED][0] -= .22 * (1 - k); q[PEL][4] += .10 * abs(cos(S.kidP)) * k; if (S.kidT < 2) q[UAR][2] -= 2.4 * ss(0, .4, S.kidT) * ss(2, 1.4, S.kidT); bones(q, G.childJ.d, kB); kB.forEach((M, i) => M.multiply(unK[i])); kid.rotation.y = PI - S.kidA; B[6].set(K.x, K.z, .8, .8); } else B[6].w = 0;
    // a yellow board, when you weren't looking
    if (S.wantB && !ins) { const h = HUNG[S.wantB - 1], p = outof(h, h.k < 1 ? 3 : 4.6, h.k < 1 ? 4.6 : 7); if (unsee(p[0], p[1])) { S.wantB = 0; board.visible = true; board.position.set(p[0], 0, p[1]); board.rotation.y = h.th + .25; S.by = board.rotation.y; B[7].set(p[0], p[1], S.by, 1); W.solids = [...GAL, [p[0], p[1], .9]]; } } if (S.bw > 0) { S.bw = max(0, S.bw - dt * .7); board.rotation.z = .16 * S.bw * sin(S.bw * 26); }
    HUNG.forEach((h, i) => { const q = outof(h, 0, h.bench); B[h.room === 4 ? 5 : 1 + h.room].set(q[0], q[1], 4.5, 1); }); };

  // ---- everybody in there. They keep their distance till you stop
  const everybody = (dt, ins, m, N) => { if (!ins) return; const [x, z] = S.I, calm_ = ss(3.5, 11, S.still) * (1 - ss(.1, .4, m)), k0 = N.reduce((a, b, i) => a + b * MANY[i], 0), sd = sign(z - S.hz) || 1, W_ = HUNG[S.act].W; let close = 0; S.fa = W.face;
    const card_ = (i, px, pz, op, lean = 0) => { const a = at.value[i], n = S.turned[i] += dt, d = hypot(px - x, pz - z), k = n < 11 ? ss(0, 1.1, n) * (1 - ss(8.5, 10.5, n)) : 0, q = cos(PI * (1 - k)); if ((pz - S.hz) * sd < 1 && abs(S.hz - z) < 90) op = 0; a.set(px, pz, Math.atan2(x - px, z - pz), lean); turn.value[i].set(ss(-.3, .3, q), .5 + .5 * abs(q)); who.value[i] = op; if (op > .3 && d < 24) close += ss(24, 10, d); };
    for (const a of mob) { const dx = a.x - x, dz = a.z - z, d = hypot(dx, dz) || 1, r = a.j; if (d > 104 || (a.live && a.k <= 0 && a.die)) { born(a); a.die = 0; continue; } const friendly = r % 3 !== 2, want = mix(38 + (r * 7 % 11) * 2.4, friendly ? 9.5 + (r * 5 % 7) * 2.3 : 30, calm_), gap = want - d; let v = 0; if (gap > 1) v = min(26, gap * .9 + W.moving * 5) * (m > .2 ? 1 : .15); else if (gap < -2 && calm_ > .2 && d < 70) v = -min(3.4, -gap * .3) * calm_; a.v = (a.v || 0) + (v - (a.v || 0)) * ease(dt, v > 0 ? 3 : .8); a.x += dx / d * a.v * dt; a.z += dz / d * a.v * dt; // not all in one spot
      for (const b of mob) if (b !== a && b.k > .2) { const ex = a.x - b.x, ez = a.z - b.z, e = hypot(ex, ez); if (e < 4.4 && e > .01) { a.x += ex / e * dt * 1.6; a.z += ez / e * dt * 1.6; } } if ((a.z - S.hz) * sd < 2.2 && abs(S.hz - z) < 74) { a.z = S.hz + sd * 2.2; const ox = a.x - S.hx, lim = W_ + 2.6 + (r % 5) * 2.7; if (abs(ox) < lim) a.x += (sign(ox || r % 2 - .5) * lim - ox) * ease(dt, 3); }
      const on = r < k0 && hypot(S.wx[2] - x, winZ(2, z) - z) > -1 ? 1 : 0, dark = N[1] * (1 - .92 * S.ad) * (1 - S.dawn); a.k = clamp(a.k + (on ? dt * .5 : -dt * .5)); card_(a.i, a.x, a.z, a.k * (1 - dark) * ss(104, 78, d), .012 * clamp(a.v / 8, -1, 1) * sin(S.t * 3 + r)); }
    card_(0, S.wx[S.meW] + 5.5, winZ(S.meW, z) - 24, S.me ? .9 : 0);
    { const p = [S.wx[2] + KID[0], winZ(2, z) + KID[1]]; let o = 0; if (S.kid === 'lost') { S.kx = p[0]; S.kz = p[1]; o = N[2]; const d = hypot(S.kx - x, S.kz - z); if (d < 13 && N[2] > .5 && !S.kidS) { S.kidS = 1; S.turned[12] = 0; hum(74, .08, 3); C.say('Is this the red one?', 'somebody small'); } if (d < 8) S.kid = 'with'; } if (S.kid === 'with') { o = 1; const tx = x - sin(W.face) * 1.5 + cos(W.face) * 3.6, tz = z + cos(W.face) * 1.5 + sin(W.face) * 3.6, d = hypot(tx - S.kx, tz - S.kz); if (d > 1.2) { const v = min(1, dt * 2.6); S.kx += (tx - S.kx) * v; S.kz += (tz - S.kz) * v; } } card_(12, S.kx, S.kz, o, S.kid === 'with' ? .05 * W.moving * sin(S.t * 9) : 0); }
    { const px = S.wx[3] + BREAK[0], pz = winZ(3, z) + BREAK[1], on = S.gone_ ? N[3] : 0; card_(13, px, pz, on); if (on > .5 && !S.met && hypot(px - x, pz - z) < 15) { S.met = 1; S.turned[13] = 0; C.say('I only come in on my break.', 'the guard'); } }
    MOOD.near = close; };
  // you've swapped
  const swap = () => { const c = juice(pal[S.act], 9.5, 0), i = S.act; S.path = null; leaveBy(-.7, 3.6, 0); W.v = [0, 0]; W.tilt = .04; S.D = -7; S.gone = 0; S.g = 0; guest.visible = false; S.me = 1; S.meW = i; S.pc = c; S.paint = 1; S.y0 = TALL; UN.uFdTouch.value.set(0, 0, 0, 0); UN.uFdMode.value.w = 0; C.soon(2.6, () => { if (!S.in) C.say('I did say.', 'the guard'); }); };
  const start = () => { const v = R.visits_ || 1; Object.assign(S, { t: 0, in: 0, room: 0, act: 0, I: [0, -10], hx: 0, hz: 0, sg: 1, lz: 41, lx: 0, D: 0, m: 0, still: 0, open: 0, v: 0, y: TALL, y0: TALL, roll: 0, zoom: 0, alone: 0, played: 0, self: false, path: null, arr: null, turn: null, pt: 0, sit: 0, sat: [-9, -9, -9, -9], lean: 0, le: 0, li: 0, nod: 0, lid: 0, lid_: 0, lidv: 3, then: null, out: 0, since: 0, stood: [17, 0, 0, 0], exits: 0, walks: [0, 0, 0, 0], sole: [...SOLE[0]], wetness: 0, steps: 0, side: 1, sn: 0, near: [0, 0, 0, 0], adT: 0, ad: 0, dawn: 0, dawn_: 0, wx: HUNG.map(h => h.x), slab: new Array(NSL).fill(0), glow: new Array(NSL).fill(0), lit: 0, sunk: 0, night: 0, bl: [0, 0, 0], fl: -2.2, back: 0, ix: 0, live: 0, over: -1, wipe: 1, wx_: 0, wy: 0, dx: 0, dy: 0, on: 0, hit: 0, sub: 0, pwx: undefined, held: false, paint: 0, pc: [0, 0, 0], touches: 0, pool: 0, poolTo: 0, pk: 0, p0: 0, lamp: [1, 1, 1, 1, 1], day: [1, 1, 1, 1, 1], tog: [1, 1, 1, 1], crook: 1, crooked: 1, look: 0, wake: 0, eye: 0, feet: 0, awake: v > 1 ? 1 : 0, asked: 0, gq: 0, gone_: 0, met: 0, wantB: 0, bw: 0, g: 0, gi: 0, gl: 0, gh: 0, gone: 0, told: 0, goal: 0, inT: 0, from: 0, me: v > 1 ? 1 : 0, meW: 0, kid: 'lost', kidS: 0, kidT: 9, kidA: 0, kidV: 0, kidP: 0, kidN: 0, kx: 0, kz: 0, crumbs: [], turned: new Array(NW).fill(99), swept: 0, inTo: 0, cam: [0, TALL, 47, 0], tx: 0, ty: 0 }); S.wx0 = 0;
    W.reset(); W.tilt = .055; W.solids = GAL; W.bounds = indoors; MOOD.want = MOOD.k = 0; for (const o of [guest, kid, board]) o.visible = false; for (const n of ['uFdDripC', 'uFdMarkC']) for (const c of UN[n].value) c.w = 0; for (const n of ['uFdRing', 'uFdBlo', 'uFdStain']) P[n].value.forEach(c => { c.w = 0; }); UN.uFdTouch.value.set(0, 0, 0, 0); UN.uFdMode.value.w = 0; UN.uFdBlob.value[7].w = 0; P.uFdBlue.value = 0; P.uFdWin.value.set(0, 0, 0, 0); for (let i = 0; i < 4; i++) type(i, notes(i)); U.uAmb.value = 40; U.uAmbC.value.set(1, 1, 1); u.uEdgeFade.value = 0; C.hero.p.set(0, -400, 0); };
  R.bin.push(() => C.sound?.fd_?.stop?.()); start();
  const eu = new THREE.Euler(0, 0, 0, 'YXZ');
  return { own: true, show: 135, S, P, UN, touch, poke, feet: { word: 'Walk', look: 'Drag to look' }, hand: () => !S.in && S.over >= 0 && X.z < 15, enter: start, step(dt, hero, t, s) { step(dt, s); },
    view(cam) { const tall = cam.aspect < 1, k = ss(0, 1, S.le), c = S.cam, h = HUNG[S.li], l = outof(h, h.label[0], tall ? 5.2 : 3.2); let fo = mix(tall ? 66 : 50, tall ? 70 : 57, S.in ? 1 : ss(24, 3, S.lz) * S.open) * (1 - .38 * ss(0, 1, S.zoom)); cam.fov = mix(fo, tall ? 38 : 31, k); cam.up.set(0, 1, 0); cam.position.set(mix(c[0], l[0], k), mix(c[1], h.label[1], k), mix(c[2], l[1], k)); const f = c[3] + near(-h.th - c[3]) * k; eu.set(W.tilt * (1 - k), -f, S.roll * (1 - k)); cam.quaternion.setFromEuler(eu); },
  };
}
