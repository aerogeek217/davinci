// Don't Touch the Painting. An empty gallery late in the day, and one very large picture.
// The paint's real paint: every coat is a pigment that soaks up some of the light and throws some back (Kubelka and Munk did the sum in 1931),
// laid thinly over white, so light goes in, comes back up through all of it and brings the colour along.
// A film like that and a fog are the same sum. So the picture on the wall and the weather inside it are the same nine pigments,
// and all that happens when you stand still is that the gaps between the coats open.
// The other true thing: keep your eyes still in a dim place and soft edges fade, reds go black, and blues you couldn't see come up. Move, and it's all gone again.
import * as THREE from '../lib/three.module.js';
import { Build, V, geometry } from '../build.js';

const PI = Math.PI, { min, max, abs, sin, cos, exp, sqrt, floor } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const v2 = (x = 0, y = 0) => new THREE.Vector2(x, y), v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), v4 = (x = 0, y = 0, z = 0, w = 0) => new THREE.Vector4(x, y, z, w), F1 = x => { const s = String(x); return /[.e]/.test(s) ? s : s + '.'; };

// ---- the room, four units to the metre
const W = 7, Y0 = 1.4, Y1 = 16.6, EYE = 7.2, D0 = 16, GROUND = 1.2; // the canvas (hung low, near the floor), where the horizon is in it, how far back it was painted from, and how high the ground is inside
const HALL = { x: 31, z: 64, y: 27 }, BENCH = 24, GUARD = [11.7, 3.7, -.42], LABEL = [-9.3, 6.1], KNOB = [9.15, 5.2];

// ---- pigments. Two colours each: what a coat looks like over white, and over black
const lin = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(c => { c /= 255; return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); });
const pigment = ([w, b]) => { w = lin(w); b = lin(b); const K = [], S = []; for (let i = 0; i < 3; i++) { const Rw = clamp(w[i], .002, .985), Rb = clamp(min(b[i], Rw * .96), .0008, .97), a = .5 * (Rw + (Rb - Rw + 1) / Rb), q = sqrt(max(a * a - 1, 1e-6)), t = max((q * q - (a - Rw) * (a - 1)) / (q * (1 - Rw)), 1.0001), s = .5 * Math.log((1 + 1 / t) / (1 - 1 / t)) / q; S.push(s); K.push(s * (a - 1)); } return [v3(...K), v3(...S)]; };
const coat = (R, [K, S], x) => R.map((r, i) => { const k = K.getComponent(i), s = S.getComponent(i), a = 1 + k / s, b = sqrt(a * a - 1), e = exp(-2 * b * s * x), c = b * (1 + e) / max(1 - e, 1e-6); return x < 1e-4 ? r : (1 - r * (a - c)) / (a - r + c); });
// ground (two coats), then the big one: what's under it, the coat you see, the glaze. Then the low one: what's hiding at the bottom, the coat, the glaze. The light between them. And the one nobody knows about
// last number: how far your eyes go over to the dark. In the second one it's nearly morning
const PICTURES = [
  [[0xa85a90, 0x3c1c38], [0x784078, 0x24122c], [0xff8a68, 0xa84028], [0xff6a30, 0xb03808], [0xf23c3c, 0x7c1012], [0x3a70e8, 0x0c2070], [0x983060, 0x280a1c], [0x642460, 0x16061a], [0xffb890, 0xe88a68], [0x4a6cff, 0x0c1688], 1],
  [[0x46708c, 0x142838], [0x35507c, 0x101a34], [0x58d0c0, 0x1c6a68], [0x1f8fb0, 0x083a58], [0x1c4c9a, 0x06122e], [0xff6a4a, 0x701808], [0x7a2a50, 0x1c0614], [0x3c1a48, 0x0c0412], [0xf8e0a8, 0xd8b068], [0xff7a4c, 0xa82c0c], .25],
  [[0xb4c0a8, 0x46543c], [0x8ca894, 0x2c4034], [0xfff0b0, 0xd0a850], [0xffd048, 0xc88c10], [0xffa030, 0xa05008], [0x28a080, 0x063428], [0xb04a30, 0x34100a], [0x70283c, 0x180810], [0xffffff, 0xf0e0d0], [0x5a78ff, 0x101c90], .9],
];
const WHITE = [.877, .806, .704];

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
const TILE = 16.4, SEEDS = [3, 8, 5];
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
  out.push(coat_(boxes[6], { cloud: .55, rag: 1 })); runs(4, mix(-4, 3, R()), 2.62, mix(.8, 1.2, R()), -up, .05, .6); runs(2, mix(1, 4.6, R()), 6, mix(1.6, 2.6, R()), up, .04, .6);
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

// ---- people. Each one's a heap of rounded shapes melted together, in metres, and then given a skin
const BN = 11, [PEL, CHE, HED, UAL, UAR, FAL, FAR, THL, THR, SHL, SHR] = Array.from({ length: BN }, (_, i) => i);
const KIN = [-1, 0, 1, 1, 1, 3, 4, 0, 0, 7, 8];
// joints, standing easy, facing +z
const STAND = { [PEL]: [0, .96, 0], [CHE]: [0, 1.12, 0], [HED]: [0, 1.47, -.012], [UAL]: [.172, 1.405, -.012], [UAR]: [-.172, 1.405, -.012], [FAL]: [.215, 1.125, -.03], [FAR]: [-.215, 1.125, -.03], [THL]: [.088, .93, 0], [THR]: [-.088, .93, 0], [SHL]: [.098, .50, .012], [SHR]: [-.098, .50, .012] };
const qE = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
// turn a pose (angles at each joint) into a matrix for each bone, measured from the way the joints J started out
function bones(pose, J, out = []) { for (let b = 0; b < BN; b++) { const j = J[b], a = pose[b] || [0, 0, 0], M = out[b] ||= new THREE.Matrix4(); M.compose(V(j[0] + (a[3] || 0), j[1] + (a[4] || 0), j[2] + (a[5] || 0)), qE(a[0], a[1], a[2]), V(1, 1, 1)).multiply(new THREE.Matrix4().makeTranslation(-j[0], -j[1], -j[2])); if (KIN[b] >= 0) M.premultiply(out[KIN[b]]); } return out; }
const C_ = { cloth: 0, legs: 1, skin: 2, hair: 3, hat: 4, shoe: 5, shirt: 6 };
// o: who they are. Everything's optional
function dress(o) {
  const P = [], w = o.w ?? 1, add = (b, m, a, ra, e, rb, sq = [1, 1, 1], k = .02) => P.push({ b, m, a, ra, e: e || a, rb: rb ?? ra, sq, k }), { cloth, legs, skin, hair, hat, shoe, shirt } = C_;
  const c_ = o.coat || o.skirt;
  // legs
  for (const [s, T, S] of [[1, THL, SHL], [-1, THR, SHR]]) { const f = o.flare || 0, g = o.bare ? skin : legs, t = o.bare ? .85 : 1;
    { const h = c_ ? .78 : 1; add(T, g, [.088 * s, .90, 0], .088 * w * t * h, [.098 * s, .51, .012], .058 * t + f * .2); } add(S, g, [.098 * s, .50, .012], .056 * t + f * .2, [.105 * s, .12, -.018], (o.bare ? .034 : .050) + f);
    add(S, shoe, [.105 * s, .055, -.045], .040, [.122 * s, .036, .125], .034, [1, 1, 1], .012); if (o.heel) add(S, shoe, [.105 * s, .08, -.05], .02, [.105 * s, .02, -.06], .014); }
  // the middle of them
  const c = o.coat || 0, sq = [1, 1, .74];
  add(PEL, c ? cloth : legs, [0, .95, -.004], .142 * w, [0, .99, -.004], .138 * w, sq, .04); add(PEL, cloth, [0, 1.02, 0], .130 * w, [0, 1.12, .004], .128 * w, sq, .05); add(CHE, cloth, [0, 1.13, .004], .128 * w, [0, 1.28, 0], .158 * w, sq, .05); add(CHE, cloth, [-.085, 1.375, -.014], .078 * w, [.085, 1.375, -.014], .078 * w, [1, 1, .95], .06); if (o.bust) add(CHE, cloth, [-.055, 1.27, .055], .062, [.055, 1.27, .055], .062, [1, 1, 1], .04);
  if (o.belly) add(PEL, cloth, [0, 1.08, .045], .125 * w, [0, 1.16, .03], .11 * w, [1, 1, .9], .06);
  const bell = (m, y0, y1, r0, r1, sz, n, f) => P.push({ b: PEL, m, bell: 1, a: [0, y0, -.002], y1, r0, r1, sz, n, f, k: .02 });
  if (c) bell(cloth, 1.06, 1.06 - c, .150 * w, (.158 + (o.full || .03)) * w, .80, 5, .016);
  // arms
  for (const [s, U, F] of [[1, UAL, FAL], [-1, UAR, FAR]]) { const g = o.sleeve === 0 ? skin : cloth, r = o.sleeve === 0 ? .8 : 1; add(U, cloth, [.165 * s * w, 1.40, -.012], .062, [.172 * s, 1.36, -.012], .058, [1, 1, 1], .03); add(U, g, [.176 * s, 1.37, -.014], .054 * r, [.215 * s, 1.13, -.03], .044 * r, [1, 1, 1], .015); add(F, g, [.215 * s, 1.125, -.03], .044 * r, [.238 * s, .895, .012], .033 * r + (o.sleeve === 0 ? 0 : .006), [1, 1, 1], .012); add(F, skin, [.240 * s, .875, .016], .030, [.244 * s, .80, .030], .030, [.75, 1, 1], .012); add(F, skin, [.236 * s, .85, .036], .013, [.224 * s, .805, .060], .010, [1, 1, 1], .008); if (o.point) { add(F, skin, [.243 * s, .81, .034], .0125, [.243 * s, .748, .046], .010, [1, 1, 1], .006); } }
  // neck and head
  add(HED, skin, [0, 1.44, -.014], .054, [0, 1.53, -.004], .050, [1, 1, 1], .015); add(HED, skin, [0, 1.625, -.004], .092, [0, 1.612, .012], .086, [.86, 1.05, 1], .02); add(HED, skin, [0, 1.560, .042], .046, [0, 1.545, .056], .030, [1.05, 1, 1], .03); add(HED, skin, [0, 1.625, .092], .009, [0, 1.592, .112], .013, [1, 1, 1], .008); for (const s of [-1, 1]) add(HED, skin, [.079 * s, 1.607, .0], .020, null, .02, [.55, 1.3, 1], .008); add(HED, skin, [-.03, 1.643, .083], .010, [.03, 1.643, .083], .010, [1, 1, 1], .012);
  if (o.collar) add(CHE, o.collar === 2 ? cloth : shirt, [0, 1.435, -.012], .066, [0, 1.465, -.01], .062, [1, 1, .95], .01);
  const H = o.hair;
  if (H !== 'bald') { add(HED, hair, [0, 1.650, -.018], .096, [0, 1.622, -.032], .088, [.90, 1.02, 1], .012); if (H === 'bob') { for (const s of [-1, 1]) add(HED, hair, [.070 * s, 1.63, -.005], .045, [.074 * s, 1.53, .0], .040, [.8, 1, 1.4], .03); add(HED, hair, [0, 1.60, -.055], .080, [0, 1.52, -.060], .060, [1.2, 1, .8], .03); } if (H === 'long') { add(HED, hair, [0, 1.62, -.045], .088, [0, 1.40, -.092], .060, [1.35, 1, .7], .03); for (const s of [-1, 1]) add(HED, hair, [.072 * s, 1.62, .0], .036, [.085 * s, 1.40, .0], .030, [1, 1, 1.2], .03); } if (H === 'bun') add(HED, hair, [0, 1.70, -.095], .046, null, .046, [1, 1, 1], .012); if (H === 'tail') { add(HED, hair, [0, 1.66, -.11], .030, [0, 1.60, -.155], .030); add(HED, hair, [0, 1.60, -.155], .030, [0, 1.42, -.135], .014); } if (H === 'big') { add(HED, hair, [0, 1.655, -.02], .135, [0, 1.60, -.035], .130, [1.02, 1, 1], .03); add(HED, hair, [0, 1.55, -.05], .11, null, .11, [1.2, .9, 1], .03); } }
  const T = o.hat; const disc = (y, r, h, z = 0, tilt = 0, m = hat) => P.push({ b: HED, m, disc: 1, a: [0, y, z], r, h, tilt, k: .008 });
  if (T === 'trilby') { disc(1.688, .150, .006, -.004, .08); add(HED, hat, [0, 1.705, -.012], .094, [0, 1.76, -.018], .078, [.88, 1, 1.08], .012); }
  if (T === 'cap') { add(HED, hat, [0, 1.705, -.012], .100, [0, 1.728, -.014], .112, [1, .55, 1.02], .015); add(HED, hat, [0, 1.678, -.008], .096, [0, 1.69, -.008], .097, [.94, 1, 1.02], .006); P.push({ b: HED, m: hat, disc: 1, a: [0, 1.672, .100], r: .070, h: .004, tilt: .35, k: .006 }); }
  if (T === 'beret') add(HED, hat, [.02, 1.725, -.03], .115, null, .115, [1.02, .38, 1], .015);
  if (T === 'pillbox') add(HED, hat, [0, 1.735, -.02], .062, [0, 1.755, -.02], .062, [1, 1, 1], .008);
  if (T === 'wool') { add(HED, hat, [0, 1.685, -.014], .099, [0, 1.70, -.016], .096, [.92, 1.05, 1], .012); add(HED, hat, [0, 1.812, -.02], .03); }
  if (T === 'veil') { add(HED, hat, [0, 1.655, -.022], .108, [0, 1.60, -.04], .115, [1, 1, 1], .02); add(CHE, hat, [0, 1.55, -.06], .125, [0, 1.25, -.085], .165, [1.05, 1, .62], .04); }
  if (T === 'sun') { disc(1.692, .235, .006, 0, .06); add(HED, hat, [0, 1.71, -.01], .092, [0, 1.75, -.012], .080, [.95, 1, 1.02], .012); }
  if (o.tash) add(HED, hair, [-.030, 1.578, .094], .010, [.030, 1.578, .094], .010, [1, 1, 1], .006);
  if (o.pack) { add(CHE, hat, [0, 1.36, -.155], .095, [0, 1.14, -.165], .110, [1.25, 1, .75], .02); }
  if (o.scarf) add(CHE, hat, [0, 1.455, -.004], .080, null, .080, [1.1, .55, 1], .015);
  // a skirt
  if (o.skirt) bell(legs, 1.07, 1.07 - o.skirt, .118 * w, .15 + (o.full || .08), .88, 9, .03);
  if (o.bag) { const s = o.bag; add(s > 0 ? FAL : FAR, hat, [.262 * s, .72, .03], .058, [.262 * s, .66, .03], .062, [.5, 1, 1.7], .008); add(s > 0 ? FAL : FAR, hat, [.25 * s, .81, .03], .008, [.262 * s, .75, .03], .008); }
  if (o.stick) add(o.stick > 0 ? FAL : FAR, shoe, [.246 * o.stick, .83, .03], .012, [.25 * o.stick, -.02, .10], .011);
  return P;
}
// melt it together and skin it. size: how tall. g: how fine. Returns points, normals, what it's made of, and which two bones hold each point and how much
function folk(o, pose, g = .035, soft = 0) {
  const J = STAND, B = bones(pose, J), P = dress(o), BI = B.map(M => M.clone().invert().elements), inv = P.map(p => BI[p.b]), N = P.length, S = o.size || 1;
  for (const p of P) { if (p.bell) { p.R = Math.hypot(max(p.r0, p.r1), (p.a[1] - p.y1) / 2) + .02; p.mid = [0, (p.a[1] + p.y1) / 2, 0]; } else if (p.disc) { p.c = Math.cos(p.tilt); p.s = Math.sin(p.tilt); p.R = p.r + .02; p.mid = p.a; p.hl = 0; } else { p.d = [p.e[0] - p.a[0], p.e[1] - p.a[1], p.e[2] - p.a[2]]; const q = p.sq; p.iq = [1 / q[0], 1 / q[1], 1 / q[2]]; const X = p.d[0] * p.iq[0], Y = p.d[1] * p.iq[1], Z = p.d[2] * p.iq[2]; p.L = X * X + Y * Y + Z * Z; p.mn = min(1, q[0], q[1], q[2]); p.mid = [0, 1, 2].map(i => (p.a[i] + p.e[i]) / 2); p.R = max(p.ra, p.rb) * max(q[0], q[1], q[2], 1) + Math.hypot(...p.d) / 2; } p.C = V(...p.mid).applyMatrix4(B[p.b]); }
  const dist = (i, x, y, z) => { const p = P[i], m = inv[i], X = m[0] * x + m[4] * y + m[8] * z + m[12] - p.a[0], Y = m[1] * x + m[5] * y + m[9] * z + m[13] - p.a[1], Z = m[2] * x + m[6] * y + m[10] * z + m[14] - p.a[2]; if (p.bell) { const h = p.a[1] - p.y1, t = clamp(-Y / h), zz = Z / p.sz, l = Math.hypot(X, zz), r = mix(p.r0, p.r1, Math.pow(t, .75)) * (1 + p.f * t * sin(Math.atan2(zz, X) * p.n + 1) + p.f * .5 * t * sin(Math.atan2(zz, X) * (p.n * 2 + 1))); return max((l - r) * .9, Y - .0, -Y - h); } if (p.disc) { const yy = Y * p.c + Z * p.s, zz = -Y * p.s + Z * p.c, a = Math.hypot(X, zz) - p.r, b = abs(yy) - p.h; return min(max(a, b), 0) + Math.hypot(max(a, 0), max(b, 0)) - .006; } const u = X * p.iq[0], v = Y * p.iq[1], w = Z * p.iq[2], dx = p.d[0] * p.iq[0], dy = p.d[1] * p.iq[1], dz = p.d[2] * p.iq[2], t = p.L > 1e-9 ? clamp((u * dx + v * dy + w * dz) / p.L) : 0, r = mix(p.ra, p.rb, t); return (Math.hypot(u - dx * t, v - dy * t, w - dz * t) - r) * (p.mn + (1 - p.mn) * .5); };
  const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const p of P) for (let i = 0; i < 3; i++) { const c = p.C.getComponent(i); lo[i] = min(lo[i], c - p.R - .04); hi[i] = max(hi[i], c + p.R + .04); }
  const n = lo.map((l, i) => Math.ceil((hi[i] - l) / g) + 2), F = new Float32Array(n[0] * n[1] * n[2]).fill(1), id = (i, j, k) => i + n[0] * (j + n[1] * k), Q = 6, D = new Float64Array(N); let act = [], na = 0;
  const f = (x, y, z) => { let d = 9; for (let a = 0; a < na; a++) { const i = act[a], e = dist(i, x, y, z), k = P[i].k; D[i] = e; const h = max(k - abs(d - e), 0) / k; d = min(d, e) - h * h * k * .25; } return d; };
  const near = (x, y, z, r) => { na = 0; for (let i = 0; i < N; i++) { const c = P[i].C, d = Math.hypot(x - c.x, y - c.y, z - c.z) - P[i].R; if (d < r) act[na++] = i; } return na; };
  const verts = [], nrm = [], mat = [], bw = [], rest = [], idx = [], vi = new Int32Array(F.length).fill(-1), half = Q * g * .5;
  for (let K = 0; K < n[2]; K += Q) for (let Jj = 0; Jj < n[1]; Jj += Q) for (let I = 0; I < n[0]; I += Q) { if (!near(lo[0] + (I + Q / 2) * g, lo[1] + (Jj + Q / 2) * g, lo[2] + (K + Q / 2) * g, half * 1.75 + .06)) continue; for (let k = K; k < min(K + Q, n[2]); k++) for (let j = Jj; j < min(Jj + Q, n[1]); j++) for (let i = I; i < min(I + Q, n[0]); i++) F[id(i, j, k)] = f(lo[0] + i * g, lo[1] + j * g, lo[2] + k * g); }
  const ED = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], e = .006, vv = new Float64Array(8), W = new Float64Array(BN);
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) { let m = 0; for (let q = 0; q < 8; q++) { const z = vv[q] = F[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (z < 0) m |= 1 << q; } if (!m || m === 255) continue; let cx = 0, cy = 0, cz = 0, c = 0; for (const [a, b] of ED) if ((vv[a] < 0) !== (vv[b] < 0)) { const t = vv[a] / (vv[a] - vv[b]); cx += mix(a & 1, b & 1, t); cy += mix(a >> 1 & 1, b >> 1 & 1, t); cz += mix(a >> 2, b >> 2, t); c++; }
    let x = lo[0] + (i + cx / c) * g, y = lo[1] + (j + cy / c) * g, z = lo[2] + (k + cz / c) * g; near(x, y, z, .10); let gx = 0, gy = 0, gz = 0; for (let r = 0; r < 2; r++) { const f0 = f(x, y, z); gx = f(x + e, y, z) - f(x - e, y, z); gy = f(x, y + e, z) - f(x, y - e, z); gz = f(x, y, z + e) - f(x, y, z - e); const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; if (!r) { const s = max(-g, min(g, f0)); x -= gx * s; y -= gy * s; z -= gz * s; } }
    f(x, y, z); let bm = 0, bd = 9; W.fill(0); for (let a = 0; a < na; a++) { const q = act[a], d = D[q]; if (d < bd) { bd = d; bm = P[q].m; } W[P[q].b] += exp(-max(0, d + .01) / .028); } let b1 = 0; for (let q = 1; q < BN; q++) if (W[q] > W[b1]) b1 = q; let b2 = b1 ? 0 : 1; for (let q = 0; q < BN; q++) if (q !== b1 && W[q] > W[b2]) b2 = q;
    vi[id(i, j, k)] = verts.length / 3; verts.push(x * S, y * S, z * S); nrm.push(gx, gy, gz); mat.push(bm); bw.push(b1 + b2 * 32, W[b2] / (W[b1] + W[b2] + 1e-12)); const q = BI[b1]; rest.push(q[0] * x + q[4] * y + q[8] * z + q[12] + (q[2] * x + q[6] * y + q[10] * z + q[14] < -.022 ? 8 : 0), q[1] * x + q[5] * y + q[9] * z + q[13]); }
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) { const a = F[id(i, j, k)] < 0, t = (A, w, x, y, z) => { if ((F[A] < 0) === a) return; w = vi[w]; x = vi[x]; y = vi[y]; z = vi[z]; if (min(w, x, y, z) < 0) return; a ? idx.push(w, y, x, w, z, y) : idx.push(w, x, y, w, y, z); }; t(id(i + 1, j, k), id(i, j, k), id(i, j - 1, k), id(i, j - 1, k - 1), id(i, j, k - 1)); t(id(i, j + 1, k), id(i, j, k), id(i, j, k - 1), id(i - 1, j, k - 1), id(i - 1, j, k)); t(id(i, j, k + 1), id(i, j, k), id(i - 1, j, k), id(i - 1, j - 1, k), id(i, j - 1, k)); }
  // where the joints have got to, for anyone who wants to move it again
  const joints = Object.fromEntries(Object.keys(J).map(b => { const v = V(...J[b]).applyMatrix4(KIN[b] >= 0 ? B[KIN[b]] : B[b]); return [b, [v.x * S, v.y * S, v.z * S]]; }));
  return { verts, nrm, mat, bw, rest, idx, joints };
}
const POSES = {
  apart: { [UAL]: [0, 0, .5], [UAR]: [0, 0, -.5] }, // arms held away from the sides, so nothing sticks when they're knitted together
  easy: { [UAL]: [.05, 0, .04], [UAR]: [.05, 0, -.04] },
  // the way people stand in galleries
  behind: { [PEL]: [.02, 0, 0], [CHE]: [-.03, 0, 0], [HED]: [-.06, 0, 0], [UAL]: [.42, 0, .10], [UAR]: [.42, 0, -.10], [FAL]: [.25, .0, -1.05], [FAR]: [.20, 0, 1.05] },
  pockets: { [PEL]: [0, 0, .03], [CHE]: [.05, 0, -.03], [HED]: [-.05, .1, 0], [UAL]: [.26, 0, .10], [UAR]: [.26, 0, -.10], [FAL]: [-.62, 0, -.20], [FAR]: [-.62, 0, .20], [THL]: [-.10, .15, .02], [THR]: [.03, -.1, -.03] },
  chin: { [CHE]: [.04, 0, 0], [HED]: [-.02, 0, .10], [UAL]: [-.62, 0, .05], [UAR]: [-.35, -.2, -.02], [FAL]: [-2.05, -.45, -.05], [FAR]: [-1.35, .95, .1], [THR]: [-.04, -.12, -.04] },
  folded: { [CHE]: [-.02, 0, 0], [HED]: [.02, 0, 0], [UAL]: [-.45, 0, .08], [UAR]: [-.38, 0, -.08], [FAL]: [-1.40, -1.05, 0], [FAR]: [-1.45, 1.05, 0] },
  old: { [PEL]: [.06, 0, 0, 0, -.02, 0], [CHE]: [.30, 0, 0], [HED]: [-.30, 0, 0], [UAR]: [-.45, 0, -.06], [FAR]: [-.35, .1, 0], [UAL]: [.10, 0, .06], [FAL]: [-.3, 0, 0], [THL]: [-.10, 0, .02], [SHL]: [.12, 0, 0], [THR]: [-.10, 0, -.02], [SHR]: [.12, 0, 0] },
  // asleep on a hard chair
  doze: { [PEL]: [-.16, 0, 0, 0, -.42, 0], [CHE]: [.14, 0, .02], [HED]: [.50, .12, .10], [UAL]: [-.42, 0, .06], [UAR]: [-.36, 0, -.06], [FAL]: [-1.42, -1.05, 0], [FAR]: [-1.48, 1.05, 0], [THL]: [-1.26, .06, 0], [THR]: [-1.28, -.10, 0], [SHL]: [.94, 0, 0], [SHR]: [.80, .04, 0] },
};

// ---- what things are, for the drawing pass: it only wants to know which thing it's looking at, and what colour that is in a plain light
const M = { wall: 680, floor: 681, bench: 682, folk: 683, chair: 684, label: 685, knob: 686, trim: 687, soul: 688 }, CODE = Object.fromEntries(Object.keys(M).map((k, i) => [k, i + 1])), code = k => `lineS=${(CODE[k] / 16).toFixed(5)};hs=0.;pa=1.;`, flat = (k, alb, pig) => `alb=${F1(alb)};pig=vec3(${pig});` + code(k), WEAR = `int m_=int(vK.y+.5);vec3 a_=uFdWear[m_];vec2 r_=uv;bool bk_=r_.x>1.5;float x_=abs(r_.x),y_=r_.y,e_=clamp(fwidth(y_)*.8,.0015,.012),G_=uFdKit.x;if(bk_)x_=min(x_,abs(r_.x-8.));
    #define IN_(a) smoothstep(e_,-e_,a)
    if(m_==2||m_==3){if(y_>1.505&&x_<.13){float h_=bk_?IN_(1.555-y_):max(IN_(1.690-5.5*x_*x_-y_),IN_(.076-x_)*IN_(1.594-y_));a_=mix(uFdWear[2],uFdWear[3],h_);
        if(!bk_){vec3 dk_=uFdWear[3]*.7;vec2 q_=vec2(x_-.0315,y_-1.627);float lid_=uFdKit.y;a_*=1.-.16*exp(-dot(q_*vec2(38.,60.),q_*vec2(38.,60.)));float ey_=length(q_*vec2(1.,mix(7.,2.1,lid_))-vec2(0.,mix(-.035,0.,lid_)))-.0125;a_=mix(a_,mix(dk_,uFdWear[2]*1.25,.38*lid_*step(.0062,length(q_))),IN_(ey_)*.85);a_=mix(a_,vec3(.05),IN_(length(q_)-.0058)*lid_);
          float bw_=abs(y_-1.6535+.10*(x_-.014)+3.*(x_-.03)*(x_-.03))-.003;a_=mix(a_,dk_,.7*IN_(max(bw_,abs(x_-.031)-.017)));a_=mix(a_,a_*vec3(.72,.55,.52),IN_(length(vec2(x_-.007,(y_-1.583)*1.6))-.0055)*.8);
          float mo_=abs(y_-1.5605-2.*x_*x_)-.0022;a_=mix(a_,a_*vec3(.62,.36,.34),IN_(max(mo_,x_-.022)));a_=mix(a_,a_*vec3(1.04,.84,.80),.5*exp(-pow(length(vec2(x_-.043,y_-1.592))/.018,2.)));}}}
    if((m_==0||m_==2)&&x_>.19&&y_<1.1)a_=mix(uFdWear[0],uFdWear[2],IN_(y_-.892));
    if((m_==0||m_==1||m_==6)&&x_<.19&&y_<1.3){float w_=mix(.985,.925,G_);a_=mix(uFdWear[0],uFdWear[1],IN_(y_-w_));a_*=1.-.35*IN_(abs(y_-w_)-.003);if(y_<.2)a_=mix(a_,uFdWear[5],IN_(y_-.072));}
    if(m_==5||(m_==1&&y_<.2))a_=mix(uFdWear[1],uFdWear[5],IN_(y_-.076));
    if(G_>.5&&!bk_&&m_==0&&y_>.93&&y_<1.46&&x_<.13){float v_=y_-1.235;a_=mix(a_,uFdWear[6],IN_(x_-.32*v_));a_=mix(a_,vec3(.16,.10,.13),IN_(max(x_-.011-.05*max(0.,1.40-y_)*step(1.25,y_),1.235-y_)));a_*=1.-.4*IN_(max(abs(r_.x-.004)-.0018,y_-1.235));a_=mix(a_,vec3(.80,.62,.30),IN_(length(vec2(r_.x+.012,mod(y_-1.,.085)-.04))-.0065)*step(y_,1.21)*step(1.0,y_));a_=mix(a_,vec3(.78,.70,.50),IN_(max(abs(r_.x-.082)-.020,abs(y_-1.305)-.008)));}
    alb=max(a_.r,max(a_.g,a_.b));pig=a_/alb;`;
export const surf = {
  [M.wall]: flat('wall', .66, '1.,.975,.93'), [M.floor]: flat('floor', .5, '1.,.86,.70'), [M.bench]: flat('bench', .34, '1.,.80,.62'), [M.folk]: WEAR + code('folk'), [M.chair]: flat('chair', .26, '1.,.80,.62'), [M.label]: flat('label', .92, '1.,.99,.96'), [M.knob]: flat('knob', .8, '1.,.97,.9'), [M.trim]: flat('trim', .6, '1.,.97,.92'),
  [M.soul]: `alb=.5;pig=vec3(1.,1.-.9*vK.w,1.);emis=2.5*uFdWho[int(vK.z+.5)];` + code('soul'),
};

export const print = [0x14060f, 0x4a1a3c, 0xb03a30, 0xe8a080, 0xf4e6da];
export const says = [["Don't touch the painting.", 'the guard'], ["You're still in there, you know.", 'the guard']];
const NC = 14, NK = 10;
// ---- the paint. Give it a line through the picture and it comes back with the colour
const PAINT = /* glsl */`
uniform sampler2D uFdB,uFdW,uFdP0,uFdP1; uniform float uFdLod; uniform vec3 uFdK[${NK}],uFdS[${NK}]; uniform vec4 uFdBox[9],uFdHow[9],uFdLay[${NC}],uFdDo,uFdIn,uFdGo,uFdRing[4],uFdBlo[3],uFdWin; uniform vec3 uFdE; uniform float uFdT;
const vec3 E0=vec3(0.,${F1(EYE)},${F1(D0)});
// one coat over whatever's there already
vec3 km(vec3 R,vec3 K,vec3 S,float x){if(x<1e-4)return R;vec3 a=1.+K/S,b=sqrt(a*a-1.),e=exp(-2.*b*S*x),c=b*(1.+e)/max(1.-e,1e-6);return (1.-R*(a-c))/(a-R+c);}
vec4 br(vec2 p){return (textureLod(uFdB,p/16.,0.)-.5)*6.71;}
// how thick the paint is here, four coats at a time
vec4 thick(sampler2D t,vec2 c){vec4 x=textureLod(t,(c-vec2(0.,9.))/${F1(TILE)}+.5,uFdLod);return 3.*x*x;}
// the picture, on the wall. X is where you're looking on the canvas. Once it opens, each coat hangs a bit further back
vec4 picture(vec3 X,vec3 rd,vec2 push){
  float az=max(-rd.z,.05),br_=uFdIn.y;vec3 R=vec3(.877,.806,.704);X.xy+=push;vec2 cf=X.xy;
  float x=uFdHow[0].y*thick(uFdP0,cf).r,all=x;R=km(R,uFdK[0],uFdS[0],x);x=uFdHow[1].y*thick(uFdP0,vec2(9.-cf.y,cf.x+9.)).r;all+=x;R=km(R,uFdK[1],uFdS[1],x); // the same brushwork twice, with the canvas on its side the second time
  if(max(abs(cf.x)-7.6,abs(cf.y-9.)-8.1)<0.)for(int i=0;i<${NC};i++){vec4 L=uFdLay[i];int k=int(L.x);if(k<0)break;float s=L.y;vec3 p=X+rd*s/az;vec2 c=E0.xy+(p.xy-E0.xy)*E0.z/(E0.z+s);
    vec4 B=uFdBox[k];float up=k<5?1.:k<8?-1.:0.;vec2 g=br_*vec2(1.,abs(up));c=B.xy+(c-B.xy-vec2(0.,up*br_))*B.zw/(B.zw+g);if(max(abs(c.x)-8.,abs(c.y-9.)-8.)>0.)continue;
    vec4 T=k<5?thick(uFdP0,c):thick(uFdP1,c);x=(k<5?T[k-1]:T[k-5])*uFdHow[k].y*uFdHow[k].w*(1.+.13*sin(uFdT*.55+L.z*.7+c.x*.35-c.y*.5));all+=x;R=km(R,uFdK[k],uFdS[k],x);}
  return vec4(R,exp(-.8*all));}
// ---- and inside. The light's at the horizon; everything else is what the coats do to it on the way
uniform vec4 uFdSh[8];
vec3 sky(float e,float X,float c0,float fr){float Y=e*16.,dp=uFdWin.z,blue=uFdIn.w*fr;
  float L=.035+(.44*exp(-e/.17)+.36*exp(-e/.04))*(.35+.65*c0)+.20*exp(-pow((e-.27)/.17,2.))*exp(-pow(X/6.7,2.))*(.3+.7*fr);
  vec3 R=min(vec3(.95,.87,.78)*L*1.25,vec3(.98));float sc=.25+.75*min(L*1.4,1.),thin=1.-uFdGo.w;
  float B=0.;for(int i=0;i<3;i++)if(uFdBlo[i].w>0.)B+=uFdBlo[i].w*exp(-dot(vec2(X,Y)-uFdBlo[i].xy,vec2(X,Y)-uFdBlo[i].xy)/(uFdBlo[i].z*uFdBlo[i].z));B=min(B,1.);R=min(R*(1.+1.6*B)+vec3(.30,.20,.12)*B,vec3(.97));
  float lift=.40+1.1*smoothstep(0.,.35,e)+1.6*smoothstep(.2,.7,e);
  for(int j=0;j<8;j++){vec4 H=uFdSh[j];float s=H.y,f=smoothstep(0.,10.,s-dp)*thin*(j<2?1.:1.-.95*B);if(f<=0.)continue;float zm=max(s-dp,1.)/s,q=float(j);int k=int(H.x);float h=fract(H.x)*10.;
    vec4 n=br(vec2(X*zm+uCam.x*.2+uFdT*.05*(1.+.3*q),Y*zm*1.8)*H.z+vec2(q*3.7,q*5.3));R=km(R,uFdK[k],uFdS[k]*sc,H.w*f*lift*exp(h*(.40*n.x+.42*n.y)));}
  {vec4 n=br(vec2(X,Y)*.13+vec2(9.,uFdT*.012));R=km(R,uFdK[6],uFdS[6]*sc,.75*smoothstep(.10,.62,e+.05*n.y+.03*n.x)*(1.+.5*min(abs(X)/16.,1.))*thin*(1.-.95*B)*exp(.35*n.x));}
  if(blue>0.){vec4 n=br(vec2(X,Y)*.22+vec2(4.,2.)+uFdT*.02);float bb=uFdWin.w;vec2 q=abs(vec2(X,Y-4.3))-vec2(4.8,2.45)-bb+vec2(.20*n.y,.16*n.x)+1.3;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-1.3;R=km(R,uFdK[9],uFdS[9],smoothstep(1.9,-2.1,d)*1.35*blue*(1.-.85*B)*exp(.26*n.x));}
  return R;}
vec3 inside(vec3 rd,vec2 push){
  float l=length(rd.xz)+1e-5,az=atan(rd.x,-rd.z),e=rd.y+push.y;az=sign(az)*(abs(az)>1.5708?3.14159-abs(az):abs(az));float X=16.*(az+push.x),fr=smoothstep(-.25,.45,-rd.z/l),c0=exp(-pow(az/.85,2.))*(.35+.65*fr),h=uFdGo.x;
  vec3 up=sky(max(e,0.),X,c0,fr);
  float r=min(h/max(-e,1e-3),900.);vec2 p=uCam.xz+rd.xz*r,q=p-uCam.xz;
  // the water, or whatever it is. It's hardly moving
  vec4 a=br(p*vec2(.05,.045)),b=br(vec2(X*.35,log(r+1.)*2.2)),w1=br(p*vec2(.16,.30)+uFdT*vec2(.05,.11)),w2=br(p*vec2(.34,.62)-uFdT*vec2(.09,.13));
  float near=exp(-r/26.),sl=(w1.y*.5+w2.y*.35)*near*.35,rg=0.;
  for(int i=0;i<4;i++){vec4 R=uFdRing[i];if(R.w<=0.)continue;float d=length(p-R.xy)-R.z*8.;rg+=R.w*cos(d*.95)*exp(-d*d/(6.+R.z*7.));}sl+=rg*1.8;
  float ed=max(-e,0.);vec3 ref=sky(max(ed*1.2+.01+sl*.055,.002),X+sl*.5,c0,fr);
  vec3 W_=vec3(.30,.28,.26)*(.5+.5*c0);float dk=exp(-r/50.);float ad=uFdIn.z;
  W_=km(W_,uFdK[5],uFdS[5]*.6,1.4*(.5+.8*dk)*exp(.30*b.x+.25*a.y));W_=km(W_,uFdK[6],uFdS[6]*.6,.7*(1.-.6*ad)*(.5+.8*dk)*exp(.30*b.x+.25*a.y));W_=km(W_,uFdK[7],uFdS[7]*.6,.8*(1.-.8*ad)*(.5+.8*dk)*exp(.30*b.x+.25*a.y));
  float fz=.05+.60*exp(-ed/.13)*exp(.10*b.z);vec3 sea=W_+ref*fz*vec3(1.,.8,1.05)*(1.+.35*sl+.55*rg)+vec3(.05,.03,.045)*max(rg,0.);
  float m=smoothstep(-.012,.008,e+.0025*br(vec2(X*.8,3.)).y);vec3 c=mix(sea,up,m);
  vec3 hz=sky(.02,X,c0,fr);return mix(c,hz,exp(-abs(e)/.035)*.65*(.4+.6*c0));}
// eyes, getting used to it. In the dark the reds go first, and what's left is mostly blue (Purkyne, 1819, looking at his flowers before breakfast)
vec3 eyes(vec3 c,float a){float v=max(dot(c,vec3(.010,.20,.95)),0.),l=dot(c,vec3(.3,.6,.1));a*=1.-.75*smoothstep(.16,.55,l);return c*(1.-.84*a)+a*vec3(.07,.20,1.)*(1.5*v/(v+.20))*.60;}
`;
const RAYS = `uniform mat4 uFdV;uniform vec3 uCam;vec3 look(vec2 u){vec4 h=uFdV*vec4(u*2.-1.,.5,1.);return normalize(h.xyz/h.w-uCam);}`;
// the slow, soft part, worked out small
const FIELD_F = `layout(location=0) out vec4 o; in vec2 vUv; ${RAYS} ${PAINT}
void main(){vec3 rd=look(vUv),ro=uCam;float w=uFdIn.x;vec4 a=vec4(0.);vec3 b=vec3(0.);bool out_=ro.z>0.;
  vec3 X=vec3(0.);if(out_){float t=rd.z<-1e-4?-ro.z/rd.z:1e4;X=ro+rd*min(t,400.);}
  vec2 u=uFdWin.x>.5?vUv:(X.xy-vec2(0.,9.))/22.+.5;vec4 s=vec4(0.);if(u==clamp(u,0.,1.))s=textureLod(uFdW,u,0.);vec2 e=vec2(1./160.,0.);
  vec2 gr=vec2(textureLod(uFdW,u+e.xy,0.).z-textureLod(uFdW,u-e.xy,0.).z,textureLod(uFdW,u+e.yx,0.).z-textureLod(uFdW,u-e.yx,0.).z);
  if(w<1.&&out_&&length(max(abs(X.xy-vec2(0.,9.))-vec2(7.,7.6),0.))>uFdGo.z){o=vec4(0.);return;}
  if(w<1.){a=picture(X,normalize(X-uFdE),s.xy+gr*2.2);a.rgb*=uFdDo.z;}
  if(w>0.)b=eyes(inside(rd,(s.xy+gr*2.2)*.05)*1.25*uFdDo.w,uFdIn.z);
  o=vec4(mix(a.rgb,b,w),a.a);}`;
// what fingers do to it: it gets dragged about, it ripples, and it heals
const WET_F = `layout(location=0) out vec4 o; in vec2 vUv; uniform sampler2D tW; uniform vec4 uP,uQ; uniform vec2 uK;
void main(){vec2 e=vec2(1./160.,0.);vec2 d=vUv-uP.xy;d.x*=uQ.z;float g=exp(-dot(d,d)/(uQ.x*uQ.x));vec4 s=texture(tW,vUv-uP.zw*g*uQ.w);vec4 l=texture(tW,vUv-e.xy),r=texture(tW,vUv+e.xy),t=texture(tW,vUv+e.yx),b=texture(tW,vUv-e.yx);
  s.xy=mix(s.xy,(l.xy+r.xy+t.xy+b.xy)*.25,.12);s.xy=(s.xy-uP.zw*g*uQ.w*uK.x)*uK.y;s.w+=((l.z+r.z+t.z+b.z)*.25-s.z)*1.1;s.w*=.975;s.w-=s.z*.004;s.z+=s.w-uQ.y*g;s.z*=.995;o=clamp(s,-6.,6.);}`;

const DRAW = noise => /* glsl */`layout(location=0) out vec4 o; in vec2 vUv;
uniform highp sampler2D tA; uniform sampler2D tB,tC,uFdF,uFdW,uFdB,uFdLab,uFdP0; uniform vec2 uRes; uniform float uPx,uAsp,uTime; uniform vec3 uFw,uFdUp,uFdLow; uniform mat3 uFdR; uniform vec4 uFdRoom,uFdRoom2,uFdGuest,uFdGuard,uFdIn,uFdDo,uFdTouch,uFdPool,uFdPoolC,uFdDrip[4],uFdDripC[4],uFdMark[10],uFdMarkC[10],uFdMarkN[10],uFdWin,uFdGo,uFdKnob;
${RAYS}${noise}
const vec3 WIN=vec3(${F1(W)},${F1(Y0)},${F1(Y1)});
// smooth enough to blow up: a soft picture kept small, brought back full size without a stair in it
vec3 big(sampler2D t,vec2 u){vec2 s=vec2(textureSize(t,0)),p=u*s-.5,i=floor(p),f=p-i;vec2 w0=f*(f*(3.-f)-3.)+1.,w1=f*f*(3.*f-6.)+4.,w3=f*f*f,w2=6.-w0-w1-w3;w0/=6.;w1/=6.;w2/=6.;w3/=6.;vec2 a=w0+w1,b=w2+w3,p0=(i-1.+w1/a+.5)/s,p1=(i+1.+w3/b+.5)/s;
  return (textureLod(t,p0,0.).rgb*a.x+textureLod(t,vec2(p1.x,p0.y),0.).rgb*b.x)*a.y+(textureLod(t,vec2(p0.x,p1.y),0.).rgb*a.x+textureLod(t,p1,0.).rgb*b.x)*b.y;}
vec3 disp(vec3 x){x=max(x,0.);return mix(x*12.92,1.055*pow(x,vec3(1./2.4))-.055,step(.0031308,x));}
vec4 br(vec2 p){return (texture(uFdB,p/16.)-.5)*6.71;}
// how much light a bright oblong on the wall throws on this spot. Exact, for a flat even one (Lambert, 1760)
float edgeE(vec3 a,vec3 b,vec3 n){vec3 c=cross(a,b);float l=length(c);return l<1e-6?0.:acos(clamp(dot(a,b),-.99999,.99999))*dot(c/l,n);}
float lit(vec3 P,vec3 n,vec4 r){vec3 a=normalize(vec3(r.x,r.z,0.)-P),b=normalize(vec3(r.y,r.z,0.)-P),c=normalize(vec3(r.y,r.w,0.)-P),d=normalize(vec3(r.x,r.w,0.)-P);return abs(edgeE(a,b,n)+edgeE(b,c,n)+edgeE(c,d,n)+edgeE(d,a,n))/6.28318*step(0.,dot(n,normalize(vec3(clamp(P.x,r.x,r.y),(r.z+r.w)*.5,0.)-P))+.9);}
// the picture as it shows in polish: only roughly
vec3 blurred(vec2 X,float s){float x=smoothstep(${F1(W)}+s,${F1(W)}-s-.4,abs(X.x)),y=smoothstep(1.4-s,1.8+s,X.y)*smoothstep(16.4+s,15.6-s,X.y);return mix(uFdLow,uFdUp,smoothstep(6.9-s,6.9+s,X.y))*x*y;}
// long blocks of wood laid like the bones of a fish. xy: along and across this one, z: which one
vec4 bones(vec2 p){const float n=6.;p=mat2(.7071,-.7071,.7071,.7071)*p/.42;vec2 i=floor(p),f=p-i;float k=mod(i.x-i.y,2.*n);if(k<n)return vec4((k+f.x)/n,f.y,h21(vec2(i.x-k,i.y)),0.);k-=n;return vec4((n-1.-k+f.y)/n,f.x,h21(vec2(i.x,i.y+k)+91.7),1.);}
float soft(vec2 p,vec2 h,float r){vec2 q=abs(p)-h;float d=length(max(q,0.))+min(max(q.x,q.y),0.);return 1.-smoothstep(-r*.6,r,d);}
// a hand, a bit bigger than life
float hand(vec2 p,float s){p/=s;float d=length(p*vec2(1.,.9)-vec2(0.,-.12))-.30;for(int i=0;i<4;i++){float a=(float(i)-1.5)*.20;vec2 r=vec2(cos(a)*p.x-sin(a)*p.y,sin(a)*p.x+cos(a)*p.y);float l=.80-.07*abs(float(i)-1.6);d=min(d,length(vec2(r.x-(float(i)-1.5)*.045,r.y-clamp(r.y,.1,l)))-.066);}vec2 r=p-vec2(-.30,-.10);d=min(d,length(r-vec2(-.72,.69)*clamp(dot(r,vec2(-.72,.69)),0.,.36))-.075);return d*s;}
float geo_(vec3 P,int k){ // how far the paint would have to creep to get here
  if(k==2)return length(vec2(max(abs(P.x)-WIN.x,0.),WIN.y+max(P.z,0.)));if(abs(P.x)>${F1(HALL.x - .4)})return ${F1(HALL.x - W)}+P.z;return length(vec2(max(abs(P.x)-WIN.x,0.),max(max(WIN.y-P.y,P.y-WIN.z),0.)));}
float drip(vec2 P,int i){vec4 d=uFdDrip[i];float o=0.;if(uFdDripC[i].a<=0.||abs(P.x-d.x)>1.)return 0.;for(int j=0;j<2;j++){float f=float(j);float x=P.x-d.x-f*.42-.10*sin(P.y*.9+d.x*9.+f*2.)-.03*sin(P.y*3.1+d.x*3.),y1=mix(d.z,d.y,f*.45);float w=(.30-.12*f)*(.75+.25*sin(P.y*1.3+d.x*5.))+.07*exp(-pow((P.y-y1-.2)/.25,2.));o=max(o,(1.-.35*f)*smoothstep(w,w*.35,abs(x))*smoothstep(y1-.06,y1+.16,P.y)*smoothstep(d.y+.3,d.y-2.6,P.y));}return o*uFdDripC[i].a;}
// it goes over the wall the way it went on the canvas: a wide wet brush, in arcs, and then it soaks
float laid(vec2 p){float x=texture(uFdP0,p/${F1(TILE)}).r;return 3.*x*x-.8;}
float soak(vec2 p){return .95*laid(p*.30+3.)+.62*laid(vec2(-p.y,p.x)*.62+7.)+.30*laid(p*1.55);}
float creep(vec3 P,int k){float fr=uFdRoom.z,g=geo_(P,k);if(g>fr*1.8+4.)return 0.;float x=clamp((fr-g+soak(k==2?P.xz:P.xy)*(1.05+.16*max(fr,0.)))/(2.4+.40*max(fr,0.)),0.,1.);return x*x*(3.-2.*x);}
vec3 gallery(vec3 P,vec3 n,int k,vec3 alb,vec3 rd){
  float day=uFdRoom.x,glow=uFdRoom.y,gr=1.;vec4 B=vec4(0.);vec3 wet=vec3(0.);float wetA=0.,gloss=0.;
  if(k==1){B=br(P.xy*vec2(.42,.42)+vec2(3.,8.));alb*=1.+.035*B.x+.018*B.w;}
  if(k==2){float fp=length(P-uCam)*uFdRoom2.w;vec4 h=bones(P.xz);float near=smoothstep(.55,.12,fp/.42/max(.12,-rd.y)*.5);B=br(vec2(P.x*.25+h.z*9.,P.z*.25));float j=min(min(h.y,1.-h.y)*.42,min(h.x,1.-h.x)*2.5);float ft=fp/max(.1,-rd.y),jw=max(.03,ft);near*=smoothstep(.40,.10,ft);alb*=(.80+.36*(h.z-.5)*near+.05*B.x)*(1.-.5*(.03/jw)*(1.-smoothstep(0.,jw,j)));alb*=mix(vec3(1.),mix(vec3(1.05,1.,.94),vec3(.95,1.,1.06),h.z),near*.6);gloss=1.7+.5*(h.z-.5)*near;}
  if(k==3||k==5){B=br(vec2(P.x*.5,P.y*4.+P.z*3.));alb*=1.+.12*B.w+.05*B.x;gloss=.12;}
  if(k==4)alb*=1.+.05*br(P.xy*1.3+P.z).x;
  if(k==6){vec2 q=(P.xy-vec2(${F1(LABEL[0])},${F1(LABEL[1])}))/vec2(1.7,1.12)+.5;if(n.z>.5)alb*=texture(uFdLab,q).rgb;}
  // a big dull skylight somewhere overhead, going
  vec3 sun=vec3(1.,.985,.95);float up=.5+.5*n.y,E=.30+.70*up;float dd=length((P.xz-vec2(0.,24.))/vec2(30.,36.));
  if(k==1||k==8||k==6||k==7){float y=P.y/27.;E=.60*(.50+.72*exp(-pow((y-.60)/.40,2.)))*mix(1.,.55,smoothstep(6.,30.,abs(P.x)));{float b_=.62*(.45+.8*exp(-pow((y-.7)/.4,2.)));if(P.z>1.)E=mix(b_*.62,b_,smoothstep(2.,62.,P.z));if(P.z>1.&&abs(n.x)>.5)E*=.86;}
    E*=1.-.34*exp(-P.y/2.2);E*=1.-.5*soft(P.xy-vec2(uFdGuard.x+.2,2.),vec2(1.3,2.0),2.2)*step(P.z,1.)*.7;if(k==1&&P.z<1.)E*=1.-.34*soft(P.xy-vec2(.14,8.82),vec2(7.05,7.66),.6);if(k==8&&P.y>26.){vec2 q=P.xz-vec2(0.,30.);float bar=min(abs(fract(q.x/5.+.5)-.5)*5.,abs(fract(q.y/5.)-.5)*5.);E=mix(.40,1.28,soft(q,vec2(15.,20.),.5)*(.35+.65*smoothstep(.10,.22,bar)));}}
  else if(k==2){E=.92*mix(1.,.42,smoothstep(.25,1.45,dd))*(1.-.42*exp(-max(P.z,0.)/2.4));E*=1.-.62*soft(P.xz-vec2(0.,${F1(BENCH)}),vec2(4.3,.9),2.1);E*=1.-.66*soft(P.xz-uFdGuard.xy,vec2(.9,.9),1.9);if(uFdGuest.z>0.)E*=1.-.5*uFdGuest.z*soft(P.xz-uFdGuest.xy,vec2(.5,.5),1.6);}
  else E*=.72*mix(1.,.6,smoothstep(.3,1.4,dd));
  vec3 light=sun*E*day*.74;
  // what the last of the day leaves on the wall, a long way round from a side window
  if(k==1&&P.z<1.){vec2 q=vec2(P.x+20.5+.34*(P.y-12.),P.y-12.6);float s=soft(q,vec2(2.5,4.4),.9)*(1.-.75*soft(q,vec2(.10,9.),.35))*(1.-.75*soft(q-vec2(0.,.6),vec2(9.,.10),.35));light+=vec3(1.,.80,.56)*s*.15*day*day;}
  vec3 g=uFdUp*lit(P,n,vec4(-5.9,5.9,7.1,15.2))+uFdLow*lit(P,n,vec4(-5.9,5.9,2.2,6.4));if(P.z<.2&&(k==1||k>5))g=vec3(0.);if(k==2)g*=1.-.55*soft(P.xz-vec2(0.,${F1(BENCH + 2.5)}),vec2(4.3,2.2),2.5);
  light+=g*glow*4.2;
  // paint that's got where it shouldn't
  if(k==2&&uFdPool.w>0.){vec2 q=P.xz-uFdPool.xz;vec4 b=br(P.xz*.9+4.);float an=length(q*vec2(1.,1.2))+.22*b.y+.10*b.z;float a=smoothstep(uFdPool.y,uFdPool.y-.16,an);wetA=a*uFdPool.w;wet=uFdPoolC.rgb;gloss=mix(gloss,2.3,wetA);wet*=1.+.8*smoothstep(uFdPool.y-.55,uFdPool.y-.12,an)*a;}
  for(int i=0;i<10;i++){vec4 m=uFdMark[i],c=uFdMarkC[i];if(c.a<=0.)continue;vec3 d=P-m.xyz;if(dot(d,d)>m.w*m.w*1.6)continue;vec3 mn=uFdMarkN[i].xyz;vec3 ux=normalize(abs(mn.y)>.6?vec3(1.,0.,0.):cross(vec3(0.,1.,0.),mn)),uy=cross(mn,ux);if(mn.y>.6)uy=vec3(0.,0.,-1.);vec2 q=vec2(dot(d,ux),dot(d,uy));float an=uFdMarkN[i].w;q=mat2(cos(an),-sin(an),sin(an),cos(an))*q;float h=hand(q,m.w);float bb=br(q*3.+m.xy).z;float a=smoothstep(.05,-.05,h+.03*bb)*(.72+.28*smoothstep(-.02,-.12,h+.05*bb))*c.a*smoothstep(.0,.3,dot(n,mn));wet=mix(wet,c.rgb,a/max(a+wetA*(1.-a),1e-3));wetA=a+wetA*(1.-a);}
  if(P.z<1.&&k!=2)for(int i=0;i<4;i++){float a=drip(P.xy,i);wet=mix(wet,uFdDripC[i].rgb,a);wetA=max(wetA,a);}
  alb=mix(alb,wet,wetA);
  vec3 c=alb*light+wet*wetA*(.10+.10*glow);
  if(gloss>0.){vec3 r=reflect(rd,n);if(r.z<-1e-3){float t=-P.z/r.z;vec2 X=(P+r*t).xy;float f=.075+.62*pow(1.-clamp(-dot(rd,n),0.,1.),3.3);c+=blurred(X,.35+t*.055)*f*gloss*glow*(.62+.05*B.y);}c+=vec3(.9,.95,1.)*day*.035*gloss*pow(1.-clamp(-dot(rd,n),0.,1.),3.)*smoothstep(-.2,1.,r.y);}
  return c;}
// how much of somebody there is at this spot, with the edge left soft
vec4 someone(ivec2 q){float a=0.,z=0.,s=0.,h=0.;float r=1.15*max(uPx,.7);for(int i=0;i<9;i++){vec2 d=i==0?vec2(0.):vec2(cos(float(i)*.785),sin(float(i)*.785))*r*(i%2==0?1.35:.8);ivec2 p=clamp(q+ivec2(round(d)),ivec2(0),ivec2(uRes)-1);vec4 b=texelFetch(tB,p,0);if(int(b.b*16.+.5)!=${CODE.soul})continue;float w=i==0?2.:1.;a+=b.a*w;h+=(1.-texelFetch(tC,p,0).g)*1.1*w;z+=texelFetch(tA,p,0).z*w;s+=w;}return vec4(a/10.,s>0.?z/s:0.,s/10.,s>0.?h/s:0.);}
// one bit of the room, and how far the colour's got over it
vec4 bit(ivec2 q,vec3 rd,vec3 ro,int k,vec4 a){vec4 b=texelFetch(tB,q,0),c=texelFetch(tC,q,0);float t=a.z/max(dot(rd,uFw),1e-3),tw=-ro.z/(abs(rd.z)<1e-5?1e-5:rd.z);vec3 n;n.xy=a.xy*2.-1.;n.z=sqrt(max(0.,1.-dot(n.xy,n.xy)));n=uFdR*n;vec3 P=ro+rd*t;
  if(k==1||k==6){n=vec3(0.,0.,1.);if(k==1){if(abs(P.x)>${F1(HALL.x - .4)})n=vec3(-sign(P.x),0.,0.);else if(P.z>50.)n=vec3(0.,0.,-1.);else{P=ro+rd*tw;P.z=0.;}}}if(k==2){n=vec3(0.,1.,0.);P=ro+rd*(-ro.y/min(rd.y,-1e-4));P.y=0.;}
  vec3 alb=c.rgb*b.g*2.;alb*=alb*1.25;return vec4(gallery(P,n,k,alb,rd),ro.z<=0.?0.:k==1||k==2||k==8?creep(P,k):uFdRoom.w);}
void main(){ivec2 q=ivec2(gl_FragCoord.xy);vec2 sw=vec2(0.);if(uFdWin.y>0.){vec2 e=vec2(1./160.,0.);sw=vec2(textureLod(uFdW,vUv+e.xy,0.).z-textureLod(uFdW,vUv-e.xy,0.).z,textureLod(uFdW,vUv+e.yx,0.).z-textureLod(uFdW,vUv-e.yx,0.).z)*uFdWin.y;q=clamp(q+ivec2(sw*uRes.y),ivec2(0),ivec2(uRes)-1);}
  vec4 a=texelFetch(tA,q,0),b=texelFetch(tB,q,0),_=a;vec3 ro=uCam,rd=look(vUv+sw);
  float t=a.z>0.?a.z/max(dot(rd,uFw),1e-3):1e5;int k=a.z>0.?int(b.b*16.+.5):0;
  float tw=-ro.z/(abs(rd.z)<1e-5?1e-5:rd.z);vec3 X=ro+rd*tw;bool in_=ro.z<=0.;float px=uFdRoom2.w;
  // the edge of the picture, to a fraction of a pixel. It's the only hard edge there is
  float fw=max(abs(tw)*px,1e-4),cov=tw>0.?clamp(.5+min(WIN.x-abs(X.x),min(X.y-WIN.y,WIN.z-X.y))/fw,0.,1.):0.;
  if(in_&&uFdTouch.z>0.){cov*=smoothstep(uFdTouch.z-1.2-.10*uFdTouch.z,uFdTouch.z+.25,length(X.xy-uFdTouch.xy)+soak(X.xy*1.3)*(.35+.12*uFdTouch.z));} // and in it all comes
  vec3 F;float thin=0.;if(textureSize(uFdF,0).x==int(uRes.x)){ivec2 e=ivec2(1,0),h=ivec2(uRes)-1;{vec4 f=texelFetch(uFdF,q,0);F=f.rgb;thin=f.a;}if(!in_&&cov>.99)F=clamp(F*1.4-.1*(texelFetch(uFdF,min(q+e.xy,h),0).rgb+texelFetch(uFdF,max(q-e.xy,ivec2(0)),0).rgb+texelFetch(uFdF,min(q+e.yx,h),0).rgb+texelFetch(uFdF,max(q-e.yx,ivec2(0)),0).rgb),F*.7,F*1.4);}else F=big(uFdF,vUv);vec3 col=F;bool room=k>0&&k!=${CODE.soul};
  if(!in_){ // the cloth. It shows most where there's least on it
    vec4 B=br(X.xy*1.7+.37);vec3 G_=F;
    float pt=.05,near=smoothstep(.40,.06,fw/pt)*smoothstep(.12,1.6,tw)*(.45+1.3*thin);if(near>0.){vec2 g=X.xy/pt+.12*B.yz;vec2 i=floor(g),f=fract(g)-.5;float o_=mod(i.x+i.y,2.);vec2 h=o_>.5?f:f.yx;float th=sqrt(max(0.,1.-4.*h.x*h.x*.92))*(.72+.28*cos(h.y*3.14159));float hole=smoothstep(.36,.5,abs(f.x))*smoothstep(.36,.5,abs(f.y));G_=pow(max(G_,1e-4),vec3(1.+near*(.42*(.62-th)+.5*hole)));G_*=1.+near*.10*(th-.6);}
    if(uFdIn.x<.9){for(int i=0;i<4;i++){float dr=drip(X.xy,i);G_=mix(G_,uFdDripC[i].rgb*uFdDo.z,dr*(.46+.08*B.w));}}
    col=G_;}
  vec4 s=someone(q);float open=in_?1.:cov;
  if(s.x>0.&&(in_||open>0.)&&!(room&&t<tw&&!in_)){float d=s.y/max(dot(rd,uFw),1e-3),T=exp(-max(d-14.,0.)/uFdGo.y);vec3 dark=col*mix(vec3(.10,.085,.12),vec3(.62,.50,.46),s.w)+vec3(.010,.004,.012)+vec3(.030,.018,.030)*(1.-smoothstep(.005,.08,dot(col,vec3(.3,.6,.1))));float a_=s.x*(rd.y<0.&&(ro.y+rd.y*d)<${F1(GROUND)}?.42*exp(-(${F1(GROUND)}-ro.y-rd.y*d)/5.):1.);col=mix(col,dark,clamp(a_*T*open,0.,1.));}
  if(room){vec4 g=bit(q,rd,ro,k,a);{ // no stairs up the side of anybody
      vec4 sum=g*2.;float w=2.;for(int i=0;i<4;i++){ivec2 p=clamp(q+ivec2(i==0?1:i==1?-1:0,i==2?1:i==3?-1:0),ivec2(0),ivec2(uRes)-1);int j=int(texelFetch(tB,p,0).b*16.+.5);if(j==k||j==0||j==${CODE.soul}||!(k>2&&k<6||j>2&&j<6))continue;sum+=bit(p,look((vec2(p)+.5)/uRes),ro,j,texelFetch(tA,p,0));w+=1.;}g=sum/w;}
    if(in_)col=mix(col,g.rgb*uFdRoom2.y,cov*exp(-tw/330.));else col=mix(g.rgb,col,k==1?max(g.a,cov):g.a);} // from outside, it creeps out over the wall
  else if(!in_&&cov<1.&&k==0)col=mix(gallery(vec3(X.xy,0.),vec3(0.,0.,1.),1,vec3(.66,.6435,.614)*.66*1.25,rd),col,max(cov,creep(vec3(X.xy,0.),1)));
  if(in_&&rd.y<-.004&&uFdRoom2.x>0.){ // that bright thing behind you, on the water
    float r=(ro.y-${F1(GROUND)})/-rd.y;vec3 P=ro+rd*r;vec4 w=br(P.xz*vec2(.3,.12)+uTime*.05);vec3 r2=normalize(vec3(rd.x+.02*w.y,-rd.y,rd.z));if(r2.z>0.){float tt=-P.z/r2.z;vec2 Y=(P+r2*tt).xy;float sft=.6+tt*.02;col+=vec3(.9,.88,.84)*uFdRoom2.x*.20*smoothstep(${F1(W)}+sft,${F1(W)}-sft,abs(Y.x))*smoothstep(1.,2.5,Y.y)*smoothstep(17.+sft,16.-sft,Y.y)*exp(-tt/200.);}}
  col=disp(col);
  // cotton, all over, very faint. Then enough grit that no two neighbours ever agree
  float cl=(vn(gl_FragCoord.xy*vec2(.9,.11)/uPx)+vn(gl_FragCoord.xy*vec2(.11,.9)/uPx+40.)-1.);col*=1.+.016*cl;
  float r1=h21(gl_FragCoord.xy+.5),r2=h21(gl_FragCoord.xy+71.3),r3=h21(gl_FragCoord.xy+133.1);col+=(vec3(r1+r2,r2+r3,r3+r1)-1.)*2.4/255.;
  o=vec4(clamp(col,0.,1.),1.);}`;

const UN = {};
const fieldHand = noise => DRAW(noise);
export const info = { lights: 1, draw: fieldHand, hand: { id: 'field', u: UN } };

// ---- everybody who ever stood in front of it for long enough
const CROWD = [
  { o: { hair: 'short', w: .96 }, pose: 'easy', at: [9, -140] }, // that's you
  { o: { hat: 'trilby', coat: .52, collar: 2 }, pose: 'behind', at: [-13, -132] },
  { o: { hair: 'bob', skirt: .52, full: .16, bare: 1, heel: 1, bag: 1, bust: 1, w: .88, size: .96 }, pose: 'easy', at: [19, -150] },
  { o: { hair: 'tail', pack: 1, w: .92, size: .97 }, pose: 'pockets', at: [-29, -158] },
  { o: { hat: 'veil', coat: .95, full: .07, size: .95 }, pose: 'folded', at: [33, -140] },
  { o: { hair: 'short', w: .82, size: .66 }, pose: 'easy', at: [-15.6, -131] },
  { o: { hair: 'long', flare: .035 }, pose: 'pockets', at: [3, -176] },
  { o: { hair: 'big', coat: .62, w: .95, full: .06 }, pose: 'chin', at: [-44, -150] },
  { o: { hair: 'bun', coat: .6, size: .92 }, pose: 'old', at: [-6, -118] },
  { o: { hat: 'wool', collar: 2, w: 1.05 }, pose: 'folded', at: [47, -170] },
  { o: { hat: 'beret', coat: .4, scarf: 1 }, pose: 'chin', at: [-24, -190] },
  { o: { hat: 'sun', skirt: .8, full: .12, sleeve: 0, w: .9 }, pose: 'behind', at: [25, -186] },
], NW = 14;
export function geo(art, Q) {
  const G = {}, { x: HX, z: HZ, y: HY } = HALL, low = Q.low, S4 = 4;
  { const b = new Build(), quad = (k, f) => b.as(M[k]).sheet(f, 1, 1);
    // the wall has a hole in it exactly as big as the picture
    const wall = (x0, x1, y0, y1) => quad('wall', (u, v) => V(mix(x0, x1, u), mix(y0, y1, v), 0)); wall(-HX, -W, 0, HY); wall(W, HX, 0, HY); wall(-W, W, 0, Y0); wall(-W, W, Y1, HY);
    quad('floor', (u, v) => V(mix(-HX, HX, u), 0, mix(HZ, 0, v))); for (const s of [-1, 1]) quad('wall', (u, v) => V(s * HX, v * HY, mix(0, HZ, u))); quad('trim', (u, v) => V(mix(-HX, HX, u), HY, mix(0, HZ, v))); quad('wall', (u, v) => V(mix(-HX, HX, u), v * HY, HZ));
    b.box(V(0, .34, .08), V(HX * 2, .68, .16), M.trim); b.box(V(0, .72, .05), V(HX * 2, .10, .10), M.trim);
    b.box(V(LABEL[0], LABEL[1], .02), V(1.7, 1.12, .05), M.label); b.box(V(KNOB[0], KNOB[1], .03), V(.42, .62, .06), M.knob); G.hall = b.done(); }
  { const b = new Build(); b.box(V(0, 1.72, 0), V(9, .3, 2.3), M.bench); for (const s of [-1, 1]) { b.box(V(s * 3.5, .79, 0), V(.34, 1.58, 1.9), M.bench); } b.box(V(0, 1.2, 0), V(6.8, .34, .24), M.bench); G.bench = b.done(); const k = new Build(); k.as(M.knob).lathe([[0, 0], [.07, 0], [.06, .10], [.045, .15], [0, .16]], 12, new THREE.Matrix4().makeRotationX(PI / 2), M.knob); G.knob = k.done(); }
  { // a gallery chair, the sort nobody sits on for pleasure
    const b = new Build(), t = (P, r) => b.as(M.chair).tube(P.map(p => V(p[0] * 4, p[1] * 4, p[2] * 4)), r * 4, { seg: 8 }); b.box(V(0, 1.74, -.10), V(1.86, .13, 1.80), M.chair); for (const s of [-1, 1]) { t([[.205 * s, 0, .19], [.195 * s, .44, .175]], .017); t([[.20 * s, 0, -.25], [.195 * s, .45, -.225], [.19 * s, .70, -.25], [.185 * s, .90, -.30]], .017); t([[.198 * s, .16, .18], [.198 * s, .16, -.24]], .010); } for (const y of [.70, .80, .885]) t([[-.187, y, -.25 - (y - .7) * .25], [0, y + .004, -.272 - (y - .7) * .25], [.187, y, -.25 - (y - .7) * .25]], .017); G.chair = b.done(); }
  const pack = (b, r, f) => { const n = b.count; for (let i = 0; i < r.verts.length / 3; i++) f(b, r, i); for (const i of r.idx) b.i.push(n + i); };
  const wear = (b, r) => pack(b, r, (b, r, i) => { b.kind = M.folk; b.part = r.mat[i]; b.w = r.bw[i * 2 + 1]; b.v(V(r.verts[i * 3], r.verts[i * 3 + 1], r.verts[i * 3 + 2]), V(r.nrm[i * 3], r.nrm[i * 3 + 1], r.nrm[i * 3 + 2]), r.rest[i * 2], r.rest[i * 2 + 1], r.bw[i * 2]); });
  for (const [k, o, pose, g] of [['guard', { hat: 'cap', tash: 1, collar: 1, belly: 1, w: 1.06, size: S4 }, 'doze', .023], ['guest', { hair: 'short', collar: 2, w: .97, point: 1, size: S4 }, 'apart', .021]]) { const r = folk(o, POSES[pose] || {}, low ? g * 1.35 : g), b = new Build(); wear(b, r); G[k] = b.done(); G[k + 'J'] = { d: r.joints }; }
  { const b = new Build(); CROWD.forEach((c, i) => { const r = folk({ ...c.o, size: S4 * (c.o.size || 1) }, POSES[c.pose], low ? .055 : .042); pack(b, r, (b, r, j) => { b.kind = M.soul; b.part = 1; b.w = r.mat[j] === C_.skin ? 1 : 0; b.v(V(r.verts[j * 3], r.verts[j * 3 + 1], r.verts[j * 3 + 2]), V(r.nrm[j * 3], r.nrm[j * 3 + 1], r.nrm[j * 3 + 2]), 0, 0, i); }); if (c.pose === 'old') { b.kind = M.soul; b.z = i; b.w = 0; b.tube([V(-.95, 3.0, 1.5), V(-1.05, 0, 1.75)], .06, { seg: 5 }); } }); G.crowd = b.done(); }
  G.brush = { d: brushes() }; G.hairs = { d: bristles() }; return G;
}

// ---- the tune. One long chord of voices and low strings. It opens when the picture does, and goes quiet when you fidget
const MOOD = { open: 0, inn: 0, blue: 0, turn: 0, hush: 1, dark: 0 }, F = m => 440 * Math.pow(2, (m - 69) / 12);
// everybody sings through the same throat: five narrow windows on a buzz, which is all a vowel is
function choir(S) {
  if (S.choir_?.c === S.c) return S.choir_; const C = S.c, inp = C.createGain(), out = C.createGain(), vib = C.createOscillator(), deep = C.createGain(); out.gain.value = .0001;
  for (const [f, q, g] of [[500, 4, 2.6], [880, 6, 1.9], [2350, 8, .5], [2900, 9, .28]]) { const b = C.createBiquadFilter(), a = C.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; a.gain.value = g; inp.connect(b).connect(a).connect(out); }
  const low = C.createBiquadFilter(), lg = C.createGain(); low.type = 'lowpass'; low.frequency.value = 260; lg.gain.value = .22; inp.connect(low).connect(lg).connect(out); vib.frequency.value = 4.6; deep.gain.value = 5; vib.connect(deep); vib.start();
  const str = C.createBiquadFilter(); str.type = 'lowpass'; str.frequency.value = 560; str.Q.value = .4; str.connect(out); out.connect(S.band); return S.choir_ = { c: C, inp, out, vib: deep, str };
}
function sing(S, m, t, len, v, a = 1.8) { const c = choir(S), C = S.c; for (const [d, k] of [[-5, .5], [4, .5], [.7, .35]]) { const o = C.createOscillator(), g = C.createGain(); o.type = 'sawtooth'; o.frequency.value = F(m) * (1 + d * .0006); o.detune.value = d; c.vib.connect(o.detune); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * k, t + a); g.gain.setValueAtTime(v * k, t + max(a, len - 2.2)); g.gain.linearRampToValueAtTime(0, t + len); o.connect(g).connect(c.inp); o.start(t); o.stop(t + len + .1); } }
function bow(S, m, t, len, v) { const c = choir(S), C = S.c; for (const d of [-4, 3]) { const o = C.createOscillator(), g = C.createGain(); o.type = 'sawtooth'; o.frequency.value = F(m); o.detune.value = d; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 1.6); g.gain.setValueAtTime(v, t + max(1.6, len - 2)); g.gain.linearRampToValueAtTime(0, t + len); o.connect(g).connect(c.str); o.start(t); o.stop(t + len + .1); } }
// low string, then the voices from the bottom up. Two notes stay put all the way through and everything else moves round them
const CHORDS = { red: [[38, 45, 57, 62, 66, 69], [35, 47, 57, 62, 66, 69], [31, 43, 57, 62, 66, 71], [33, 45, 57, 62, 64, 73]], blue: [[34, 46, 57, 62, 65, 69], [31, 43, 57, 62, 65, 70], [27, 46, 58, 62, 67, 69], [36, 43, 55, 62, 64, 69]] };
const AIR = { red: [[69, 0, 0, 0, 71, 0, 0, 0], [66, 0, 0, 0, 0, 0, 64, 0], [62, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 64, 0, 66, 0]], blue: [[69, 0, 0, 0, 0, 0, 72, 0], [70, 0, 0, 0, 69, 0, 0, 0], [67, 0, 0, 0, 0, 0, 65, 0], [64, 0, 0, 0, 0, 0, 0, 0]] };
export const band = { bpm: 40, wet: .95, cut: 4200, beats: 8, tune(S, t, e, bar, s) {
  const { open: o, inn, blue, turn } = MOOD, k = blue > .5 ? 'blue' : 'red', c = CHORDS[k][bar % 4], L = s * 8 + 2.6;
  if (e === 0) { bow(S, c[0], t, L, .055 + .02 * inn); if (o > .25) bow(S, c[1], t + .3, L, .055 * o); if (o > .4 && !(turn > .8)) sing(S, c[2], t + .2, L, .10 * o); if (o > .55) sing(S, c[3], t + .5, L, .10 * o); if (inn > .1) { sing(S, c[4], t + .9, L, .085 * inn, 2.4); sing(S, c[5], t + 1.4, L, .06 * inn, 2.8); } }
  const a = AIR[k][bar % 4][e]; if (a && inn > .4 && bar % 8 < 6) sing(S, a + (blue > .5 ? 12 : 12), t, s * (e === 0 ? 4 : 3) + 1.6, .05 * inn, .9);
} };

const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'], ONES = 'nought one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const spell = n => n < 20 ? ONES[n] : n < 100 ? TENS[floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '') : n < 200 ? 'a hundred' + (n % 100 ? ' and ' + spell(n % 100) : '') : 'far too many';
// a smooth road through some points, never doubling back
const road = pts => { const n = pts.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0])); for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] * .2 : i === n - 1 ? d[n - 2] * .4 : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])); return x => { x = clamp(x, pts[0][0], pts[n - 1][0]); let i = 0; while (i < n - 2 && x > pts[i + 1][0]) i++; const h = pts[i + 1][0] - pts[i][0], t = (x - pts[i][0]) / h, u = t * t, w = u * t; return (2 * w - 3 * u + 1) * pts[i][1] + (w - 2 * u + t) * h * m[i] + (3 * u - 2 * w) * pts[i + 1][1] + (w - u) * h * m[i + 1]; }; };
// how many seconds you've been still, and how far that's brought you
const WAY = road([[0, 42], [3, 41.2], [8, 34], [13, 19], [16.3, 8], [18.8, 2], [20.8, -2.5], [31, -20], [46, -45], [64, -74]]), TURN = 64;

export function make(C, R, G) {
  const { U, u, I } = C, gl = I.r, low = C.Q.low, num = (x = 0) => ({ value: x }), many = (n, f) => ({ value: Array.from({ length: n }, f) }), calm = C.calm;
  const brush = new THREE.DataTexture(G.brush.d, TS, TS, THREE.RGBAFormat); brush.wrapS = brush.wrapT = THREE.RepeatWrapping; brush.magFilter = THREE.LinearFilter; brush.minFilter = THREE.LinearMipmapLinearFilter; brush.generateMipmaps = true; brush.needsUpdate = true; R.bin.push(brush);
  const hairs = new THREE.DataTexture(G.hairs.d, TS, TS, THREE.RGBAFormat); hairs.wrapS = hairs.wrapT = THREE.RepeatWrapping; hairs.magFilter = THREE.LinearFilter; hairs.minFilter = THREE.LinearMipmapLinearFilter; hairs.generateMipmaps = true; hairs.needsUpdate = true; R.bin.push(hairs);
  const RT = (n, f = THREE.LinearFilter) => { const t = new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: f, magFilter: f }); R.bin.push(t); return t; }, field = RT(4), wet = [RT(160), RT(160)];
  // the label. It's typed again whenever somebody leans in
  const card = document.createElement('canvas'); card.width = 680; card.height = 448; const cx = card.getContext('2d'), label = new THREE.CanvasTexture(card); label.colorSpace = THREE.NoColorSpace; label.generateMipmaps = true; label.minFilter = THREE.LinearMipmapLinearFilter; label.anisotropy = 4; R.bin.push(label);
  const type = (a, b) => { cx.fillStyle = '#fbf8f1'; cx.fillRect(0, 0, 680, 448); cx.fillStyle = '#2a2624'; cx.textBaseline = 'alphabetic'; const f = '"Helvetica Neue",Helvetica,Arial,sans-serif'; cx.font = `600 40px ${f}`; cx.fillText('Untitled', 56, 92); cx.font = `400 29px ${f}`; cx.fillText('Oil on cotton, still wet', 56, 138); cx.font = `400 29px ${f}`; a.forEach((l, i) => cx.fillText(l, 56, 236 + i * 41)); cx.fillText(b, 56, 236 + a.length * 41 + 14); label.needsUpdate = true; };
  type(['Half of everybody gives a painting', 'seventeen seconds or less.'], "You've only just come in.");
  const P = { uFdB: { value: brush }, uFdW: { value: wet[0].texture }, uFdK: num([]), uFdS: num([]), uFdBox: many(9, () => v4()), uFdHow: many(9, () => v4()), uFdLay: many(NC, () => v4(-1)), uFdP0: num(), uFdP1: num(), uFdLod: num(), uFdDo: num(v4(0, 0, 1.3, 1)), uFdIn: num(v4()), uFdGo: num(v4(6, 150, 0, 0)), uFdRing: many(4, () => v4()), uFdBlo: many(3, () => v4()), uFdWin: num(v4()), uFdE: num(v3()), uFdT: num(), uFdSh: many(8, () => v4()), uFdV: num(new THREE.Matrix4()), uCam: num(v3()) };
  let pal = null; const S = { dusk: 1 }, wear = i => { const p = PICTURES[i % PICTURES.length]; S.dusk = p[10]; pal = p.slice(0, 10).map(pigment); P.uFdK.value = pal.map(a => a[0]); P.uFdS.value = pal.map(a => a[1]); }; wear(0);
  // where everything is in the picture: middle, half across, half up. Then how thick
  const UPB = [0, 11.38, 5.7, 3.92], LOB = [0, 4.3, 5.7, 1.86], LAY = [[2, [230, 160, 110]], [3, [80, 58, 42]], [4, [30, 20]], [8, [120]], [5, [70]], [6, [46, 28]], [7, [15]]], put = (k, box, th) => { P.uFdBox.value[k].set(...box); P.uFdHow.value[k].set(0, th, 0, 1 / (LAY.find(l => l[0] === k)?.[1].length || 1)); };
  put(0, [0, 9, 99, 99], 1.5); put(1, [0, 9, 99, 99], .85); put(2, [0, 11.38, 5.95, 4.15], 1.5); put(3, UPB, 1); put(4, [.05, 11.4, 5.45, 3.62], .62); put(5, [0, 4.3, 5.9, 2.05], 1.3); put(6, LOB, .85); put(7, [-.05, 4.25, 5.35, 1.55], .5); put(8, [0, 6.84, 5.25, .20], .75);
  { let i = 0; for (const [k, zs] of LAY) for (const z of zs) P.uFdLay.value[i++].set(k, z, i * 1.37, 1); [[2.06, 240, .16, .5], [2.06, 170, .22, .4], [3.08, 120, .20, .40], [3.08, 90, .28, .34], [3.08, 64, .34, .28], [4.1, 44, .22, .34], [4.1, 28, .32, .3], [4.1, 16, .42, .26]].forEach((a, j) => P.uFdSh.value[j].set(...a)); }
  // what colour the picture is at a spot, and what a good thick puddle of that would look like
  const mean = (Y, X = 0, base = WHITE, th = 1) => { let R = base; const ks = abs(X) > 5.9 || Y > 15.4 || Y < 2.3 ? [0, 1] : Y > 7.3 ? [0, 1, 2, 3, 4] : Y > 6.5 ? [0, 1, 8] : [0, 1, 5, 6, 7]; for (const k of ks) R = coat(R, pal[k], P.uFdHow.value[k].y * th); return R; };
  const juice = (Y, X) => abs(X) > 5.9 || Y > 15.4 || Y < 2.3 ? coat([.9, .84, .78], pal[0], .8) : Y > 7.3 ? coat(coat([.95, .88, .78], pal[2], .5), pal[3], .55) : Y > 6.5 ? coat(WHITE, pal[8], .8) : coat(coat(WHITE, pal[5], .9), pal[7], .12);
  const wetM = I.pass(WET_F, { tW: num(), uP: num(v4()), uQ: num(v4()), uK: num(v2()) }), fieldM = I.pass(FIELD_F, P); R.bin.push(wetM, fieldM);
  Object.assign(UN, { uFdF: num(field.texture), uFdW: P.uFdW, uFdB: P.uFdB, uFdLab: num(label), uFdP0: P.uFdP0, uFdV: P.uFdV, uFdR: num(new THREE.Matrix3()), uFdRoom: num(v4(1, 1, -1.5, 0)), uFdRoom2: num(v4(0, 1, 0, .001)), uFdGuest: num(v4()), uFdGuard: num(v4()), uFdUp: num(v3()), uFdLow: num(v3()), uFdIn: P.uFdIn, uFdDo: P.uFdDo, uFdGo: P.uFdGo, uFdWin: P.uFdWin, uFdTouch: num(v4()), uFdPool: num(v4()), uFdPoolC: num(v4()), uFdDrip: many(4, () => v4()), uFdDripC: many(4, () => v4()), uFdMark: many(10, () => v4()), uFdMarkC: many(10, () => v4()), uFdMarkN: many(10, () => v4()), uFdKnob: num(v4()) });
  // ---- paint it. A coat a frame, so nobody has to wait
  const easel = { at: 99, pic: -1, geo: [], n: low ? 1024 : 0 }, slip = (n, o) => { const t = new THREE.WebGLRenderTarget(n, n, { depthBuffer: false, magFilter: THREE.LinearFilter, ...o }); R.bin.push(t); return t; };
  const strokeM = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: STROKE_V, fragmentShader: STROKE_F, uniforms: { tH: num(hairs), uB: num(v4()) }, depthTest: false, depthWrite: false, side: THREE.DoubleSide, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), dryM = I.pass(DRY_F, { tP: num(), uC: num(v4()) }); Object.assign(dryM, { transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }); R.bin.push(strokeM, dryM);
  const ribbon = new THREE.Mesh(new THREE.BufferGeometry(), strokeM), studio = new THREE.Scene(); ribbon.frustumCulled = false; studio.add(ribbon); studio.matrixAutoUpdate = false;
  const stretch = i => { if (easel.pic === i) return; easel.pic = i; easel.at = 0; for (const g of easel.geo) g.dispose(); const n = 14, pos = [], idx = []; for (let j = 0; j <= n; j++) { pos.push(j / n, -1, 0, j / n, 1, 0); if (j < n) idx.push(j * 2, j * 2 + 2, j * 2 + 1, j * 2 + 1, j * 2 + 2, j * 2 + 3); } easel.geo = painter(SEEDS[i], P.uFdBox.value.map(b => b.toArray())).map(d => { const g = new THREE.InstancedBufferGeometry(), b = new THREE.InstancedInterleavedBuffer(d, 14); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.setAttribute('a0', new THREE.InterleavedBufferAttribute(b, 4, 0)); g.setAttribute('a1', new THREE.InterleavedBufferAttribute(b, 4, 4)); g.setAttribute('a2', new THREE.InterleavedBufferAttribute(b, 4, 8)); g.setAttribute('a3', new THREE.InterleavedBufferAttribute(b, 2, 12)); g.instanceCount = d.length / 14; return g; }); };
  const paintOn = h => { const e = easel; if (e.at > 7) return; if (!e.wet) { e.n ||= clamp(Math.ceil(h * 1.9 / 256) * 256, 1024, 2048); e.wet = slip(e.n, { type: THREE.HalfFloatType, format: THREE.RedFormat, minFilter: THREE.LinearFilter }); e.dry = [0, 1].map(() => slip(e.n, { minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping })); P.uFdP0.value = e.dry[0].texture; P.uFdP1.value = e.dry[1].texture; }
    const k = e.at++, to = e.dry[k >> 2], ac = gl.autoClear; gl.autoClear = false; if (!k) for (const d of e.dry) { gl.setRenderTarget(d); gl.clear(); } gl.setRenderTarget(e.wet); gl.clear(); strokeM.uniforms.uB.value.copy(P.uFdBox.value[k ? k + 1 : 0]); ribbon.geometry = e.geo[k]; gl.render(studio, I.cam2);
    dryM.uniforms.tP.value = e.wet.texture; dryM.uniforms.uC.value.set(...[0, 1, 2, 3].map(i => i === (k & 3) ? 1 : 0)); I.fs(dryM, to); gl.autoClear = ac; if (e.at > 7) { for (const g of e.geo) g.dispose(); e.geo = []; } };
  R.bin.push(() => { for (const g of easel.geo) g.dispose(); });
  // ---- who's here
  const kit = [num(v2(1, 0)), num(v2(0, 1))], cloth = a => ({ value: a.map(c => v3(...c.map(x => sqrt(x / 1.25)))) }), BONE = u => ({ vhead: `uniform mat4 uBone[${BN}];`, uniforms: u, fhead: 'uniform vec3 uFdWear[7];uniform vec2 uFdKit;', kinds: [M.folk], id: 0, noShadow: 1, vobj: `{int q_=int(k.z+.5);mat4 B=uBone[q_%32]*(1.-k.w)+uBone[q_/32]*k.w;p=(B*vec4(p,1.)).xyz;n=normalize(mat3(B)*n);}` });
  R.add(G.hall, { kinds: [M.wall, M.floor, M.label, M.knob, M.trim], noShadow: 1 }); const bench = R.add(G.bench, { kinds: [M.bench], noShadow: 1 }), knob = R.add(G.knob, { kinds: [M.knob], noShadow: 1 }); bench.position.set(0, 0, BENCH); knob.position.set(KNOB[0], KNOB[1], .06);
  const mats = J => bones({}, J), guard = new THREE.Group(), gB = mats(G.guardJ.d), guest = new THREE.Group(), J4 = Object.fromEntries(Object.entries(STAND).map(([k, a]) => [k, a.map(x => x * 4)])), vB = mats(J4), apart = bones(POSES.apart, J4), unpart = apart.map(M => M.clone().invert()); R.scene.add(guard, guest); R.add(G.chair, { kinds: [M.chair], noShadow: 1 }, 1, guard);
  R.add(G.guard, BONE({ uFdKit: kit[0], uBone: { value: gB }, uFdWear: cloth([[.050, .058, .085], [.052, .052, .062], [.44, .26, .18], [.46, .44, .41], [.040, .046, .070], [.018, .016, .016], [.62, .62, .60]]) }), 1, guard);
  R.add(G.guest, BONE({ uFdKit: kit[1], uBone: { value: vB }, uFdWear: cloth([[.30, .285, .255], [.085, .095, .13], [.48, .30, .215], [.085, .06, .045], [.1, .1, .1], [.10, .07, .05], [.55, .55, .53]]) }), 1, guest); guest.visible = false; guest.rotation.y = PI;
  const who = { value: new Float32Array(NW) }, at = many(NW, () => v4(0, 0, PI, 0)), soul = { kinds: [M.soul], noShadow: 1, vhead: `uniform vec4 uFdAt[${NW}];`, fhead: `uniform float uFdWho[${NW}];`, uniforms: { uFdAt: at, uFdWho: who }, vobj: `{vec4 a_=uFdAt[int(k.z+.5)];float c_=cos(a_.z),s_=sin(a_.z);p.x+=sin(uTime*.45+a_.x)*.006*p.y;p.z+=p.y*a_.w;p=vec3(c_*p.x+s_*p.z,p.y,-s_*p.x+c_*p.z);p.xz+=a_.xy;}` }, crowd = [R.add(G.crowd, soul), R.add(G.crowd, soul)]; crowd[0].position.y = GROUND; crowd[1].position.y = GROUND; crowd[1].scale.y = -1;

  Object.assign(S, { t: 0, D: 0, m: 0, z: 42, x: 0, y: 6.5, yaw: 0, pitch: 0, turn: -1, lamp: 1, day: 1, look: 0, wake: 0, lean: 0, sit: 0, paint: 0, pc: [0, 0, 0], pool: 0, poolTo: 0, feet: 0, touches: 0, gone: false, keys: new Set(), kx: 0, ky: 0, px: 0, py: 0, hold: 0, dx: 0, dy: 0, on: 0, hit: 0, crowdT: 99, crowdI: -1, close: 0, sub: 0 });
  const key = d => e => { if (!/^(Arrow|Key[WASD])/.test(e.code)) return; d ? S.keys.add(e.code) : S.keys.delete(e.code); }, kd = key(1), ku = key(0), kb = () => S.keys.clear(); addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('blur', kb); R.bin.push(() => { removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', kb); });
  const O = v3(), D = v3(), X = v3(), Tm = v3(), Tq = v4();
  // where on the canvas, or in the air inside, a spot on the screen is
  const aim = (px, py) => { O.copy(C.cam.position); D.set(px, py, .5).unproject(C.cam).sub(O).normalize(); if (O.z > .01 && D.z < -1e-3) { X.copy(O).addScaledVector(D, -O.z / D.z); return abs(X.x) < W && X.y > Y0 && X.y < Y1; } return false; };
  const fold = d => { let a = Math.atan2(d.x, -d.z); const s = Math.sign(a) || 1; a = abs(a); return s * (a > PI / 2 ? PI - a : a); };

  // ---- noises
  const now = () => C.sound.on && C.sound.c ? C.sound.c.currentTime : 0;
  const dip = (y, v = 1) => { const t = now(); if (!t) return; const s = C.sound, f = [146.8, 164.8, 185, 220, 247, 293.7][clamp(floor(y * 6), 0, 5)]; s.tone(f, t, 1.8, .07 * v, 'sine', s.band, .03, 1.6); s.tone(f * 1.5, t + .05, 1.5, .03 * v, 'sine', s.band, .05, 1.3); s.hiss(t, .5, .05 * v, 420, 'lowpass', 1, .06, 180); };
  const plip = () => { const t = now(); if (!t) return; const s = C.sound, o = s.tone(300, t, .16, .05, 'sine', s.band, .004, .12); o.frequency.setValueAtTime(240, t); o.frequency.exponentialRampToValueAtTime(560, t + .07); };
  const creak = (k = 1) => { const t = now(); if (!t) return; const s = C.sound; for (let i = 0; i < 9; i++) { const q = t + i * .028 * (1 + i * .10), f = (210 + 26 * i) * k; s.hiss(q, .05, .055, f, 'bandpass', 14, .004); s.hiss(q, .04, .028, f * 2.7, 'bandpass', 12, .003); } };
  const click = () => { const t = now(); if (!t) return; C.sound.hiss(t, .03, .16, 1900, 'bandpass', 3, .002); C.sound.hiss(t + .035, .05, .10, 700, 'bandpass', 3, .002); };
  const pat = () => { const t = now(); if (!t) return; C.sound.hiss(t, .10, .10, 330, 'lowpass', 1, .006); C.sound.tone(98, t, .12, .06, 'sine', C.sound.band, .004, .1); };
  const snort = () => { const t = now(); if (!t) return; C.sound.hiss(t, .5, .05, 190, 'bandpass', 5, .3, 260); C.sound.hiss(t + .75, .9, .028, 700, 'bandpass', 1.4, .2, 380); };
  const hum = (m, v = .06, l = 4) => { const t = now(); if (t) sing(C.sound, m, t, l, v, .6); };

  // ---- answers
  let mk = 0; const print_ = (p, n, k = .8) => { if (S.paint < .06) return false; const i = mk++ % 10, UM = UN.uFdMark.value[i]; UM.set(p.x, p.y, p.z, k); UN.uFdMarkC.value[i].set(...S.pc, S.paint); UN.uFdMarkN.value[i].set(n.x, n.y, n.z, (C.rng() - .5) * .7); S.paint *= .72; return true; };
  const run = (x, y) => { let b = 0; UN.uFdDripC.value.forEach((c, i) => { if (c.w < UN.uFdDripC.value[b].w) b = i; }); UN.uFdDrip.value[b].set(x, y, y, .35 + .3 * C.rng()); UN.uFdDripC.value[b].set(...S.pc, 1); if (S.pool <= .01) S.p0 = x; };
  const dab = () => { S.touches++; const k = juice(X.y, X.x); S.pc = k; S.paint = 1; S.hit = -1.5; dip((X.y - Y0) / 15); UN.uFdPoolC.value.lerp(Tq.set(...k, 1), S.pool > .1 ? .5 : 1); run(X.x, X.y); if (S.touches === 1) C.soon(1.3, () => { if (S.z > 0) C.say('Everybody does.', 'the guard'); }); };
  const poke = h => {
    if (S.turn > 9) return true; const o = h.o, d = h.d;
    if (S.z > .4) { // out here
      if (aim(h.x, h.y)) { dab(); return true; } const mark = (p, n, k) => { if (!print_(p, n, k)) pat(); };
      const tf = d.y < 0 ? -o.y / d.y : 1e9, tw = d.z < 0 ? -o.z / d.z : 1e9; if (tw < tf && tw < 1e8) { Tm.copy(o).addScaledVector(d, tw); if (abs(Tm.x) < HALL.x - 1) { mark(Tm.clone(), v3(0, 0, 1), .8); return true; } } else if (tf < 1e8) { Tm.copy(o).addScaledVector(d, tf); mark(Tm.clone(), v3(0, 1, 0), .8); return true; } pat(); return true;
    }
    // and in there
    if (d.z > 0 && S.turn < 0) { const t = -o.z / d.z; Tm.copy(o).addScaledVector(d, t); if (abs(Tm.x) < W + 3 && Tm.y > Y0 - 3 && Tm.y < Y1 + 3) { S.D = max(S.D, TURN + .01); S.early = 1; hum(69, .07); return true; } }
    if (d.y < -.004) { const r = min((o.y - GROUND) / -d.y, 160); Tm.copy(o).addScaledVector(d, r); const q = P.uFdRing.value.reduce((a, b) => b.w < a.w ? b : a); q.set(Tm.x, Tm.z, .2, 1); dip(clamp(r / 80)); return true; }
    const q = P.uFdBlo.value.reduce((a, b) => b.w < a.w ? b : a); q.set(16 * fold(d), 16 * d.y, 1.4, .05); S.bl = S.bl || new Map(); S.bl.set(q, 0); hum([69, 74, 78, 81][clamp(floor(d.y * 9), 0, 3)] - (MOOD.blue > .5 ? [0, 0, 1, 0][clamp(floor(d.y * 9), 0, 3)] : 0), .05, 3.6); return true;
  };
  const touch = () => { const a = [];
    if (S.z > .4 && S.turn < 0) { const g = guard.position;
      a.push({ p: v3(g.x, 4.3, g.z), r: 2.1, quiet: 1, f: h => { if (S.paint > .1) { Tm.copy(h.o).addScaledVector(h.d, h.z || h.o.distanceTo(h.c)); print_(Tm.clone(), h.d.clone().negate(), .7); } if (S.look <= 0) { S.look = 4.4; snort(); } else S.look = 4.4; } });
      a.push({ p: v3(0, 1.6, BENCH), r: 2.6, quiet: 1, f: h => { creak(S.sit ? .8 : 1); S.sit = 1 - S.sit; S.sitT = S.t; if (S.paint > .1) { Tm.copy(h.o).addScaledVector(h.d, h.z || h.o.distanceTo(h.c)); print_(v3(Tm.x, 1.87, BENCH + clamp(Tm.z - BENCH, -.7, .7)), v3(0, 1, 0), .7); } } });
      a.push({ p: v3(KNOB[0], KNOB[1], 0), r: .75, quiet: 1, f: () => { S.lamp = 1 - S.lamp; click(); if (S.paint > .1) print_(v3(KNOB[0] + .1, KNOB[1] - .2, 0), v3(0, 0, 1), .7); } });
      a.push({ p: v3(LABEL[0], LABEL[1], 0), r: 1.1, quiet: 1, f: () => { if (S.lean > 0) { S.lean = .01; return; } S.lean = 7; pat(); const n = Math.round(S.t); type(['Half of everybody gives a painting', 'seventeen seconds or less.'], n < 8 ? "You've only just come in." : `You're on ${spell(n)}.`); if (S.paint > .1) print_(v3(LABEL[0] + .45, LABEL[1] - .3, .03), v3(0, 0, 1), .55); } }); }
    if (S.z < 6) CROWD.forEach((c, i) => { if (who.value[i] < .3) return; const p = at.value[i]; a.push({ p: v3(p.x, GROUND + 4, p.y), r: 3, quiet: 1, f: () => { S.crowdT = 0; S.crowdI = i; hum(57 + [0, 5, 9, 12][i % 4], .08, 4); } }); });
    return a; };

  R.scene.onAfterRender = (r, s, cam) => { if (cam !== C.cam) return; const was_ = gl.getRenderTarget(), z = u.uRes.value, k = S.z > 15 && S.turn < 0 ? low ? .75 : 1 : low ? .4 : .5, w = max(8, Math.round(z.x * k)), h = max(8, Math.round(z.y * k)); if (field.width !== w || field.height !== h) field.setSize(w, h);
    if (S.t > .6) while (easel.at < 8) paintOn(z.y); else paintOn(z.y); P.uFdLod.value = max(0, Math.log2(easel.n / TILE * max(.5, S.z) * 2 * Math.tan(cam.fov * PI / 360) / h) - .5);
    P.uFdV.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert(); P.uCam.value.copy(cam.position); UN.uFdR.value.setFromMatrix4(cam.matrixWorld); UN.uFdRoom2.value.w = 2 * Math.tan(cam.fov * PI / 360) / z.y;
    const n = min(3, floor(S.sub)), M_ = wetM.uniforms; S.sub = S.sub > 8 ? 0 : S.sub - n; for (let i = 0; i < n; i++) { M_.tW.value = wet[0].texture; M_.uP.value.set(S.wx, S.wy, S.dx / n, S.dy / n); M_.uQ.value.set(P.uFdWin.value.x > .5 ? .10 : .072, S.hit / n, P.uFdWin.value.x > .5 ? z.x / z.y : 1, S.on); M_.uK.value.set(P.uFdWin.value.x > .5 ? 14 : 20, S.held ? .996 : .985); I.fs(wetM, wet[1]); wet.reverse(); } if (n) { S.dx = S.dy = S.hit = 0; } P.uFdW.value = wet[0].texture;
    I.fs(fieldM, field); gl.setRenderTarget(was_); };
  const wipe = () => { const t = gl.getRenderTarget(); for (const w of wet) { gl.setRenderTarget(w); gl.clear(); } gl.setRenderTarget(t); };

  const REVEAL = [[1, 20], [5, 20.6], [8, 25], [2, 28], [4, 31], [3, 33.5], [6, 36], [7, 38.5], [9, 41], [10, 43], [11, 45], [0, 48]];
  // ---- somebody, sitting, leaning, getting up, coming over
  const SIT = { [PEL]: [-.06, 0, 0, 0, -.40, 0], [CHE]: [.10, 0, 0], [HED]: [-.05, 0, 0], [UAL]: [-.50, 0, .10], [UAR]: [-.50, 0, -.10], [FAL]: [-.60, -.25, 0], [FAR]: [-.60, .25, 0], [THL]: [-1.44, .10, 0], [THR]: [-1.44, -.10, 0], [SHL]: [1.48, 0, 0], [SHR]: [1.50, 0, 0] }, LEAN = { ...SIT, [PEL]: [.24, 0, 0, 0, -.40, 0], [CHE]: [.30, 0, 0], [HED]: [-.42, 0, 0], [UAL]: [-.75, 0, .06], [UAR]: [-.75, 0, -.06], [FAL]: [-.85, -.25, 0], [FAR]: [-.85, .25, 0], [THL]: [-1.74, .10, 0], [THR]: [-1.74, -.10, 0] }, UP = { [UAL]: [.04, 0, .05], [UAR]: [.04, 0, -.05], [FAL]: [-.18, 0, 0], [FAR]: [-.18, 0, 0] }, REACH = { [PEL]: [.04, 0, 0], [CHE]: [.08, .06, 0], [HED]: [-.20, -.30, .04], [UAR]: [-2.10, 0, -.26], [FAR]: [-.16, 0, 0], [UAL]: [.10, 0, .05], [FAL]: [-.2, 0, 0], [THR]: [-.1, 0, 0], [THL]: [.06, 0, 0] };
  const tip = () => v3(-.243 * 4, .748 * 4, .046 * 4).applyMatrix4(apart[FAR]).applyMatrix4(vB[FAR]).applyMatrix4(guest.matrixWorld), POSE = {}, pose = (...L) => { for (let b = 0; b < BN; b++) { const o = POSE[b] ||= [0, 0, 0, 0, 0, 0]; o.fill(0); for (const [p, w] of L) if (w > 0 && p[b]) for (let i = 0; i < p[b].length; i++) o[i] += p[b][i] * w * (i > 2 ? 4 : 1); } return POSE; };

  const step = (dt, s) => {
    S.t += dt; const auto = s.auto || 0, t = S.t, port = C.cam.aspect < 1; let mv = 0;
    // are you keeping still?
    const dx = s.px - S.px, dy = s.py - S.py; S.px = s.px; S.py = s.py; mv = Math.hypot(dx * min(1, C.cam.aspect), dy) / max(dt, .004); if (S.keys.size) mv += 1.2; if (t < .4 || Math.hypot(dx, dy) > 1.2 || (s.held && !S.held)) mv = 0; // putting a finger down isn't fidgeting
    const go = clamp(mv / 1.1); S.m += (go - S.m) * (1 - exp(-dt * (go > S.m ? 9 : 1.6)));
    const L = S.keys, kx = (L.has('ArrowRight') || L.has('KeyD') ? 1 : 0) - (L.has('ArrowLeft') || L.has('KeyA') ? 1 : 0), ky = (L.has('ArrowUp') || L.has('KeyW') ? 1 : 0) - (L.has('ArrowDown') || L.has('KeyS') ? 1 : 0), ins = S.z < 0; S.kx = clamp(S.kx + kx * dt * (ins ? .5 : .55), -1, 1); S.ky = clamp(S.ky + ky * dt * .6, -1, 1); if (auto > .9) { S.kx *= exp(-dt * .3); S.ky *= exp(-dt * .3); }
    S.close = t > 80 && S.turn < 0 && S.D < 19 ? min(1, S.close + dt / 3) : S.close * exp(-dt);
    if (S.turn < 0) { let r = S.look > 0 && S.D < 11 ? -9 : S.lean > 0 ? 0 : S.close > .3 ? 1.6 : S.m > .10 ? -2.6 * S.m * (S.D > 17 ? .55 : 1) : (S.sit && S.D < 17 ? 1.25 : 1); if (t > 80) r = max(r, 1.1); S.D = clamp(S.D + r * dt, S.D > 18.5 ? 18.5 : 0, TURN + .1); if (S.D >= TURN) { S.turn = 0; S.y0 = S.yaw; S.z0 = S.z; guest.visible = true; } } else S.turn += dt;
    const D = S.D, T = S.turn, open = ss(.5, 3.2, D) * (1 - .75 * S.m) * (S.look > 0 ? 0 : 1); S.open = (S.open ?? 0) + (open - (S.open ?? 0)) * (1 - exp(-dt * (open > (S.open ?? 0) ? 1.6 : 7)));

    // ---- where you are
    let z = WAY(D); if (S.sit) { z = min(z, BENCH + 2); if (S.D > 10) S.sit = 0; } if (T >= 0) z = T < 7 ? S.z0 : mix(mix(S.z0, port ? -26 : -16, ss(7, 24, T)), port ? -17 : -10, ss(20, 28, T)); S.z += (z - S.z) * (1 - exp(-dt * (T >= 0 ? 3 : 2.4)));
    const deep = ss(6, -6, S.z), e = 1 - exp(-dt * 2.2), look = (1 - auto) * (T >= 0 ? 1 - ss(0, 6, T) : 1), px = clamp(s.px, -1, 1), big = Math.sign(px) * Math.pow(max(0, abs(px) - .62) / .38, 1.6);
    let yaw = mix(-px * .05 - S.kx * .05, (-px * .24 - big * 1.5) * look - S.kx * PI, deep), pitch = mix(.052 + s.py * .025 * look, .135 + s.py * .13 * look + S.ky * .2, ss(14, 0, S.z)); if (T >= 0) { const f = ss(0, calm ? 10 : 7.5, T); let a = S.y0 % (2 * PI); if (a > PI) a -= 2 * PI; if (a < -PI) a += 2 * PI; const to = a < 0 ? -PI : PI; yaw = mix(a, to, f); pitch = mix(.135, .03, f); S.yaw = yaw; } S.yaw += (yaw - S.yaw) * e; S.pitch += (pitch - S.pitch) * e;
    const sway = calm ? .3 : 1; S.x += ((mix(px * 2.2 * (1 - auto) + S.kx * 6, S.kx * 0, deep)) - S.x) * e; S.y += ((mix(6.5 - S.sit * 1.5, EYE, ss(24, 3, S.z)) + (mix(s.py * .5, 0, deep))) - S.y) * e;
    S.lean = max(0, S.lean - dt); S.le = (S.le || 0) + ((S.lean > 0 ? 1 : 0) - (S.le || 0)) * (1 - exp(-dt * 2.6));

    // ---- the picture
    const I_ = P.uFdIn.value; I_.x = ss(13, 1.5, S.z); I_.y = .16 * S.open + 1.1 * ss(24, 4, S.z) - .10 * S.m; const back = T >= 0 ? ss(2, 10, T) : 0, ad = ss(33, 47, D) * (1 - .8 * S.m) * (1 - .5 * back); S.ad = (S.ad || 0) + (ad - (S.ad || 0)) * (1 - exp(-dt * (ad > (S.ad || 0) ? .8 : 2.6))); I_.z = S.ad * S.dusk; const bl = ss(35, 48, D) * (1 - .7 * S.m); S.blue = (S.blue || 0) + (bl - (S.blue || 0)) * (1 - exp(-dt * (bl > (S.blue || 0) ? .8 : 2.2))); I_.w = S.blue;
    P.uFdDo.value.z = 1.02 + .34 * S.open - .10 * S.m; P.uFdDo.value.w = 1 - .12 * S.m; P.uFdGo.value.x = S.y - GROUND; P.uFdGo.value.w = .22 * S.ad; P.uFdT.value += dt * (.4 + .6 * S.open); const W_ = P.uFdWin.value; const scr = S.z < 5 ? 1 : 0; if (scr !== W_.x) { W_.x = scr; S.wipe = 1; } W_.z = T >= 0 ? W_.z : clamp(-S.z * 1.08, 0, 82); W_.w = .16 * sin(t * .5) + .10 * sin(t * .31);
    if (S.wipe) { S.wipe = 0; wipe(); }
    const E = P.uFdE.value, f = S.z > 0 ? min(1, D0 / S.z) : 1, br = S.open * (calm ? .4 : 1); E.set(mix(0, S.x * f, S.open) + br * .5 * sin(t * .43) * ss(1, 12, S.z), EYE + (S.y - EYE) * f * S.open + br * .35 * sin(t * .31 + 1) * ss(1, 12, S.z), mix(D0, max(min(D0, S.z), .02), S.open > .02 ? 1 : 0));
    P.uFdRing.value.forEach(r => { if (r.w > 0) { r.z += dt; r.w = max(0, r.w - dt * .26); } }); if (S.bl) for (const [q, a] of S.bl) { const b = a + dt; S.bl.set(q, b); q.z = 1.4 + b * 1.5; q.w = ss(0, .8, b) * (1 - ss(1.4, 5, b)); if (b > 5) { q.w = 0; S.bl.delete(q); } }

    // ---- fingers
    const on = T < 0 && S.z > 5 && aim(s.px, s.py); if (scr) { S.wx = s.px * .5 + .5; S.wy = s.py * .5 + .5; } else if (on) { S.wx = X.x / 22 + .5; S.wy = (X.y - 9) / 22 + .5; }
    S.held = !!s.held; S.on = scr ? (s.held ? .9 : .30) : on ? (s.held ? 1 : .28) : 0; if (S.pwx !== undefined && (scr || on)) { const a = S.wx - S.pwx, b = S.wy - S.pwy; if (Math.hypot(a, b) < .3) { S.dx += a; S.dy += b; } } if (scr || on) { S.pwx = S.wx; S.pwy = S.wy; } else S.pwx = undefined; S.sub += dt * 60;
    if (on && s.held) { S.hold += dt; if (S.hold > .35 && floor(S.hold * 1.6) !== floor((S.hold - dt) * 1.6)) { S.pc = juice(X.y, X.x); S.paint = 1; run(X.x, X.y); UN.uFdPoolC.value.lerp(Tq.set(...S.pc, 1), .3); } } else S.hold = 0;

    // ---- paint where it shouldn't be
    UN.uFdDrip.value.forEach((d, i) => { const c = UN.uFdDripC.value[i]; if (c.w <= 0) return; if (d.z > 0) { d.z = max(0, d.z - dt * (d.z > Y0 ? 3.4 : 1.1) * (.6 + d.w)); if (d.z === 0) { S.poolTo = min(5.4, S.poolTo + .85); plip(); } } else c.w = max(0, c.w - dt * .07); }); S.pool += (S.poolTo - S.pool) * (1 - exp(-dt * .5)); if (S.poolTo > 0 && T < 0 && S.look <= 0) S.poolTo = min(5.2, S.poolTo + dt * .02); UN.uFdPool.value.y = S.pool; UN.uFdPool.value.x = mix(S.p0 || 0, (port ? 10.3 : GUARD[0]) - 2.8, .85 * ss(1, 4.6, S.pool)); UN.uFdPool.value.z = .35 + .36 * S.pool; UN.uFdPool.value.w = clamp(S.pool * 2);

    // ---- the room
    const rm = UN.uFdRoom.value, r2 = UN.uFdRoom2.value, inn = ss(3, -3, S.z); S.day += ((S.lamp * (1 - S.close * .97) * mix(1, .60, ss(1, 6, D)) + .015) * (1 + (S.look > 0 ? .25 : 0)) - S.day) * (1 - exp(-dt * 4)); rm.x = T >= 0 ? S.lamp ? .95 : .75 : S.day; rm.y = T >= 0 ? .9 : (.34 + .9 * S.open) * mix(1, 1.8, 1 - clamp(S.day)) * mix(1, 1.3, ss(4, 12, D)); const flood = road_(D) - 4 * S.m * ss(3, 6, D); S.fl = (S.fl ?? -2) + (flood - (S.fl ?? -2)) * (1 - exp(-dt * (flood > (S.fl ?? -2) ? 2.5 : 5))); rm.z = S.fl; P.uFdGo.value.z = max(0, S.fl) * 1.5 + 5; rm.w = ss(15, 6, S.z); r2.y = 1.55; r2.x = T >= 0 ? ss(1, 9, T) : inn * .5;
    if (S.pc0 !== pal) { S.pc0 = pal; UN.uFdUp.value.set(...mean(11)); UN.uFdLow.value.set(...mean(4.2)); }
    { const b = t - (S.sitT ?? -9); bench.position.y = -.07 * exp(-4 * b) * sin(b * 14); } const gx = port ? 10.3 : GUARD[0]; guard.position.set(gx, 0, GUARD[1]); guard.rotation.y = GUARD[2]; UN.uFdGuard.value.set(gx, GUARD[1], 0, 0);

    // ---- the guard, asleep on duty
    S.look = max(0, S.look - dt); S.wake += ((S.look > 0 ? 1 : 0) - S.wake) * (1 - exp(-dt * (S.look > 0 ? 7 : 1.6))); const near = Math.hypot(UN.uFdPool.value.x - gx + .5, (GUARD[1] + 1.5 - UN.uFdPool.value.z) * 1.2) - S.pool; S.feet += ((near < .5 && S.pool > .5 ? 1 : 0) - S.feet) * (1 - exp(-dt * 2.4)); const breathe = sin(t * 1.25) * .5 + .5, w = S.wake; kit[0].value.y = ss(.35, .75, w); kit[1].value.y = calm || (t * .31) % 1 > .035 ? 1 : 0;
    bones({ [CHE]: [-.03 * breathe - .06 * w, 0, 0], [HED]: [(.03 * breathe) * (1 - w) - .50 * w, .30 * w, -.10 * w], [THL]: [-.34 * S.feet, 0, .02], [THR]: [-.30 * S.feet, 0, -.02], [SHL]: [-.62 * S.feet, 0, 0], [SHR]: [-.56 * S.feet, 0, 0] }, G.guardJ.d, gB);

    // ---- everybody else
    S.crowdT += dt; const second = R.visits_ > 1; REVEAL.forEach(([i, d]) => { let k = ss(d, d + 5, D) * (1 - .35 * S.m); if (i === 0 && second && S.z > -2) k = max(k, S.open * .9); who.value[i] = k; }); CROWD.forEach((c, i) => { const a = at.value[i], me = i === S.crowdI, d0 = me ? 0 : 1.6 + ((i * 7) % 11) * .16, k = S.crowdT < 14 ? ss(d0, d0 + 1.3, S.crowdT) * (1 - ss(7.5 + d0 * .5, 9.5 + d0 * .5, S.crowdT)) : 0, f = T >= 0 ? ss(3 + (i % 5) * .7, 6 + (i % 5) * .7, T) : 0; a.x = c.at[0]; a.y = c.at[1]; if (i === 0 && S.z > -2) { a.x = 2.7; a.y = -52; } const face = Math.atan2(S.x - a.x, S.z - a.y); a.z = mix(PI + .25 * sin(i * 2.1), face > 0 ? face : face + 2 * PI, max(k, f)); if (abs(a.z) > 7) a.z -= 2 * PI; a.w = me ? .05 * sin(clamp((S.crowdT - 1.4) / 1.4) * PI) * 2 : 0; });

    // ---- and somebody new
    if (T >= 0) { const sit = 1 - ss(14, 16, T), ln = ss(8, 11, T), walk = ss(16, 23, T), reach = ss(25.3, 27.6, T), a = sin((T - 16) * 5.2) * ss(16, 16.8, T) * (1 - ss(22, 23, T)); pose([SIT, sit * (1 - ln)], [LEAN, sit * ln], [UP, (1 - sit) * (1 - reach)], [REACH, reach]); const q = POSE; q[THL][0] += -.42 * a; q[THR][0] += .42 * a; q[SHL][0] += .35 * max(0, a) + .12 * abs(a); q[SHR][0] += .35 * max(0, -a) + .12 * abs(a); q[UAL][0] += .22 * a; q[UAR][0] -= .22 * a * (1 - reach); q[HED][2] += .12 * ss(23.2, 24.2, T) * (1 - reach); bones(q, J4, vB); vB.forEach((M, i) => M.multiply(unpart[i])); guest.position.set(mix(-.2, -.7, walk), 0, mix(BENCH + .2, 2.05, walk)); UN.uFdGuest.value.set(guest.position.x, guest.position.z, 1 - .4 * sit, 0);
      if (T > 23.6 && !S.told) { S.told = 1; C.voice.say("Don't touch the painting.", 'the guard', 3.4, true); } if (T > 27.5 && !S.gone) { S.gone = true; const p = tip(), g = p.clone().project(C.cam); S.wx = g.x * .5 + .5; S.wy = g.y * .5 + .5; S.hit = -5; P.uFdWin.value.y = .012; UN.uFdTouch.value.set(p.x, p.y, .01, 0); p.copy(g);  dip(.7, 1.4); S.end = [p.x * .5 + .5, p.y * .5 + .5]; C.soon(2.3, () => C.go(null, { x: S.end[0], y: S.end[1] })); } if (S.gone) { const o = T - 27.5; UN.uFdTouch.value.z = .3 + 5.2 * o * o * (o < 3 ? 1 : 0) + (o >= 3 ? 60 : 0) + 1.2 * o; } }

    // ---- and what it sounds like
    const q = MOOD; q.open = S.open; q.inn = ss(10, -4, S.z); q.blue = S.ad; q.turn = T >= 0 ? ss(8, 14, T) : 0; if (now()) { const c = choir(C.sound), h = (.10 + .55 * S.open + .35 * q.inn) * (1 - .72 * S.m) * (1 - .55 * q.turn); c.out.gain.setTargetAtTime(h * 1.25, now(), S.m > .3 ? .12 : .9); }
  };
  const road_ = road([[0, -2.2], [1.2, -1.7], [3.5, .2], [8, 4.5], [13, 20], [17, 58]]);

  return { own: true, show: 170, S, P, UN, touch, poke, hand: () => S.z > .4 || S.D > 18,
    enter() { const v = R.visits_ || 1; Object.assign(S, { t: 0, D: 0, m: 0, z: 42, x: 0, y: 6.5, yaw: 0, pitch: .05, turn: -1, lamp: 1, day: 1, look: 0, wake: 0, lean: 0, le: 0, sit: 0, sitT: -9, held: false, paint: 0, pool: 0, poolTo: 0, feet: 0, touches: 0, gone: false, told: 0, kx: 0, ky: 0, m: 0, open: 0, ad: 0, blue: 0, fl: -2.2, crowdT: 99, close: 0, wipe: 1, early: 0, px: 0, py: 0, pwx: undefined }); S.keys.clear(); wear(v - 1); stretch((v - 1) % PICTURES.length); S.pc0 = null; guest.visible = false; for (const c of UN.uFdDripC.value) c.w = 0; for (const c of UN.uFdMarkC.value) c.w = 0; P.uFdRing.value.forEach(r => r.w = 0); P.uFdBlo.value.forEach(r => r.w = 0); P.uFdWin.value.set(0, 0, 0, 0); UN.uFdGuest.value.set(0, 0, 0, 0); UN.uFdTouch.value.set(0, 0, 0, 0);
      U.uAmb.value = 40; U.uAmbC.value.set(1, 1, 1); u.uEdgeFade.value = 0; C.hero.p.set(0, -400, 0); },
    step(dt, hero, t, s) { step(dt, s); },
    view(cam, dt, t) { const port = cam.aspect < 1, k = S.le || 0, fo = max(40, 2 * Math.atan(.30 / cam.aspect) * 180 / PI), fi = port ? 64 : 52; cam.fov = mix(mix(fo, fi, ss(26, 2, S.z)), port ? 46 : 34, k); cam.up.set(0, 1, 0); const b = calm ? 0 : .06 * sin(t * .5); cam.position.set(mix(S.x, LABEL[0], k), mix(S.y + b, LABEL[1], k), mix(S.z, port ? 5.4 : 3.3, k)); const p = S.pitch * (1 - k), y = S.yaw * (1 - k); cam.rotation.set(0, 0, 0); cam.quaternion.setFromEuler(new THREE.Euler(p, y, 0, 'YXZ')); },
  };
}
