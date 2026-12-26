// The end of the world, the way Leonardo drew it: water as hair, water as wood shavings.
// Row at the storm and time runs on. Row away from it and time runs back.
import * as THREE from '../lib/three.module.js';
import { Build, V, rnd, curve, geometry, stand } from '../build.js';
import { at, mat } from '../kit.js';
import { line, chords, sing } from '../score.js';
export const info = { lights: 2, sun: 'day' };
export const print = [0x17130f, 0x3d4247, 0x8b8674, 0xd3c4a0, 0xf8efd8];
// the bass goes down a step at a time and never gets to the bottom. The high strings come in like weather, and a horn calls over it from somewhere dry
const DOWN = chords('d2 d4 f4 a4 | c#2 c#4 e4 a4 | c2 c4 e4 a4 | b1 b3 d4 g4 | bb1 bb3 d4 f4 | a1 a3 c#4 e4 | g1 bb3 d4 g4 | a1 a3 c#4 e4');
const ROW = line(`a3 . . f3 . . | e3 . . a3 . . | c4 . . a3 . e3 | g3 . b3 d4 . . | f4 . . d4 . bb3 | c#4 . . a3 . . | g3 . bb3 d4 . . | c#4 . . e4 . .`, 6);
const CALL = line(`d4 . . a4 . . | a4 . g4 e4 . . | e4 . . a4 . . | b4 . . g4 . . | bb4 . a4 f4 . . | e4 . . c#4 . . | d4 . g4 bb4 . . | a4 . . . . -`, 6);
export const band = { bpm: 50, level: 2.2, beats: 6, wet: .7, cast: { pluck: 'pizz', organ: 'strings', hand: null }, players: ['trem', 'contra', 'cello', 'horn', 'violin', 'kit'], scale: [38, 41, 43, 45, 50, 53, 55, 57, 62],
  finger(S, y, t) { S.play('cello', [38, 41, 45, 50, 53, 57, 62][Math.floor((y * .5 + .499) * 7)], t, .5, .5, { release: .6 }); S.play('contra', 38, t, .4, .3, { release: .5 }); },
  tune(S, t, e, bar, s) { const b = bar % 8, verse = Math.floor(bar / 8) % 4, c = DOWN[b], up = c[0] < 33 ? 12 : 0, low = verse === 2 ? .55 : 1; if (e === 0) { S.play('contra', c[0] + up, t, s * 5.8, .40 * low, { attack: .12, release: .4 }); if (verse) S.hit('gongbig', t, b ? .03 : .10, { rate: .7 }); }
    if (e % 3 === 0 && verse !== 2) { S.hit('kick', t, e ? .12 : .24, { rate: .7 }); }
    if (verse && e === 0) for (const m of c.slice(1)) S.play('trem', m, t + Math.random() * .1, s * 6, .15 * low, { attack: s * 2, release: .9, swell: b % 2 ? 0 : .8 }); // it heaves
    if (verse !== 3) sing(S, 'cello', ROW, b, e, t, s, .44 * (verse === 2 ? .8 : 1), { attack: .07, release: .3, vib: 10 }); if (verse === 1 || verse === 3) sing(S, 'horn', CALL, b, e, t, s, verse === 3 ? .40 : .26, { attack: .09, release: .5 }); if (verse === 3) sing(S, 'violin', CALL, b, e, t + .03, s, .20, { up: 12, attack: .12, vib: 14 }); } };
export const says = [["First show the clouds scattered and torn.", "Leonardo"], ["Emptying the boats of the rain water.", "Leonardo"]];
const TAU = Math.PI * 2, NC = 96, NR = 48, SP = 4;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;

// ---- the curls
// Every curl in here is one lock of water. Its middle line is worked out beforehand, for every
// moment of its life, and kept in a picture the shader reads: across is along the lock, down is time.
const KINDS_OF_CURL = [
  // a breaking wave: rears up off the sea, bows over, winds itself up, falls
  ph => { const g = sm(0, .40, ph) * (1 - sm(.80, 1, ph)), c = sm(.06, .62, ph); return { x: -.75 + 1.1 * ph, y: -.12 * (1 - g), a: .02, up: 1.45 * g, su: mix(.5, .22, c), c: 4.4 * c, s1: mix(.78, .15, c), len: .40 + .85 * g, w: .01 + .085 * g }; },
  // a petal of the storm: shoots out and rolls up at the end
  ph => { const c = sm(.05, .95, ph); return { x: 0, y: 0, a: 0, up: .8 * sm(0, .5, ph), su: .5, c: mix(.6, 4.8, c), s1: mix(.8, .30, c), len: .06 + .94 * sm(0, .7, ph), w: .012 + .085 * sm(0, .6, ph) }; },
  // the mother of them all: a short run along the sea, a climb, and then over and over
  ph => { const c = sm(.06, .80, ph); return { x: 0, y: -.02, a: 0, up: 1.75 * sm(0, .35, ph), su: mix(.40, .22, c), c: mix(.2, 4.3, c), s1: mix(.70, .10, c), len: .35 + 1.1 * sm(0, .62, ph), w: .015 + .085 * sm(0, .5, ph) }; },
  // a small fresh one, for breaking off the backs of the others
  ph => ({ x: 0, y: 0, a: 0, up: .5 * ph, su: .3, c: mix(.8, 4.2, sm(.05, .8, ph)), s1: mix(.7, .2, sm(.05, .8, ph)), len: .1 + .9 * sm(0, .6, ph), w: .02 + .1 * sm(0, .5, ph) }),
];
const along = x => 1 - Math.pow(1 - x, 1.7);
function bake() {
  const D = new Float32Array(NC * NR * SP * 4), S = 1.012, sub = 8;
  KINDS_OF_CURL.forEach((f, k) => { for (let j = 0; j < NR; j++) {
    const o = f(j / (NR - 1)); let x = o.x, y = o.y, th = o.a; const fat = s => (S - s) / Math.sqrt(1 + o.c * o.c) * (1 - Math.exp(-TAU / Math.max(o.c, .2))) * .53;
    for (let i = 0; i < NC; i++) {
      const s = along(i / (NC - 1)), s2 = along((i + 1) / (NC - 1)), ds = (s2 - s) / sub, w = Math.min(o.w, fat(Math.max(s, o.s1))) * ((k === 3 ? .62 : .18) + (k === 3 ? .38 : .82) * sm(0, Math.max(.30, o.s1), s)) * Math.min(1, (S - s) * 14);
      D.set([x, y, th, w * o.len], ((k * NR + j) * NC + i) * 4);
      for (let q = 0; q < sub; q++) { const ss = Math.min(s + (q + .5) * ds, .9999); const kap = o.up / o.su * (ss < o.su ? 2 * (1 - ss / o.su) : 0) - o.c / (S - ss) * sm(o.s1 - .14, o.s1 + .14, ss); th += kap * ds; x += Math.cos(th) * ds * o.len; y += Math.sin(th) * ds * o.len; }
    } } });
  const t = new THREE.DataTexture(D, NC, NR * SP, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t;
}
const CURL_HEAD = `
in vec4 aC; in vec4 aI; in vec4 aJ; in float aP; uniform sampler2D uCurl; uniform float uTau;
vec4 lk(float s,float ph,float k){float x=clamp(s,0.,1.)*${NC - 1}.,y=clamp(ph,0.,1.)*${NR - 1}.;float i=min(floor(x),${NC - 2}.),j=min(floor(y),${NR - 2}.);x-=i;y-=j;int I=int(i),J=int(j+k*${NR}.);
  return mix(mix(texelFetch(uCurl,ivec2(I,J),0),texelFetch(uCurl,ivec2(I+1,J),0),x),mix(texelFetch(uCurl,ivec2(I,J+1),0),texelFetch(uCurl,ivec2(I+1,J+1),0),x),y);}
`;
// aP: how far somebody has pulled it out straight. aI: when it starts, how long it lives (0 for ever), where in its life, seed. aJ: size, which kind, how wide the wave is, how much its ends hang back
// aC: where on the parent it grows (0 to 1), how big (0 for a strand of the wave itself), which strand it is, -1 to 1, its own luck
const CURL = `{
  float tt=uTau-aI.x,ph,gr=1.,kd=aJ.y,q=aC.z,lk1=fract(aC.w*7.13+aI.w*3.7),lk2=fract(aC.w*13.7+aI.w*5.1);
  if(aI.y>0.){ph=fract(tt/aI.y+aI.z);gr=smoothstep(0.,1.,tt/aI.y+aI.z);}else{ph=kd>1.5?clamp(tt/aI.z,0.,1.):1.-exp(-max(0.,tt)/aI.z);ph*=.95+.05*sin(uTau*.5+aI.w*9.);}
  float s=p.x,cp=p.y,sp=p.z;vec2 P;float th,w,z,h,lag=q*q*aJ.w+(lk1-.5)*.05+.05*sin(q*5.+aI.w*20.),big=(1.-.30*q*q)*(1.+.12*(lk2-.5));
  ph=aI.y>0.?ph-lag*4.*ph*(1.-ph):ph*(1.-lag);ph=min(mix(ph,kd>.5&&kd<1.5?.42:.30,aP*(1.+.25*q*lk1)),max(ph,.86));gr*=1.+(kd>.5&&kd<1.5?.45:.16)*aP;float W=aJ.z,hz=W*NSTR;
  if(aC.y>0.){vec4 b=lk(aC.x,ph,kd);float cph=ph*1.9-.45*lk1-.25;float sc=aC.y*b.w*7.*smoothstep(0.,.55,cph);if(aI.y>0.)sc*=smoothstep(1.,.82,ph);cph=clamp(cph,.55,1.);vec4 c=lk(s,cph,3.);float a0=b.z+.28;th=c.z+a0;w=c.w*sc;
    P=b.xy+vec2(-sin(b.z),cos(b.z))*b.w*.6+sc*vec2(cos(a0)*c.x-sin(a0)*c.y,sin(a0)*c.x+cos(a0)*c.y);z=q*W*(1.+.25*aC.x)+(lk2-.5)*sc*.7*s;h=w*.8;}
  else{vec4 c=lk(s,ph,kd);P=c.xy;th=c.z;w=c.w;float open=smoothstep(.12,.62,s);z=q*W*(1.+.25*s)+(lk2-.5)*hz*1.1*open;h=mix(hz*1.12,min(hz*(.8+.6*lk1),w*.9+hz*.3),open)*sqrt(smoothstep(1.02,.62,s));}
  vec2 N2=vec2(-sin(th),cos(th));P.x-=q*q*W*.45;
  p=vec3(P+N2*w*cp,z+h*sp)*vec3(big,big,1.)*aJ.x*gr;n=normalize(vec3(N2*cp*h,sp*w)+1e-5);
  vO=vec3(s,aC.y>0.?1.:0.,uTau);vUv=vec2(s,uv.y);vK.y+=floor(aC.w*61.);vK.z=lk2;vK.w=ph;}
`;
// one wave: strands laid side by side, and the little curls that break off their backs
function wave(strands, along, round, kids, kAlong, kRound) {
  const b = new Build(), C = []; b.as(100);
  const tube = (n, m, c) => { const o = b.count; for (let i = 0; i <= n; i++) { const s = i / n; for (let j = 0; j <= m; j++) { const a = j / m * TAU; b.v(V(s, Math.cos(a), Math.sin(a)), V(0, Math.cos(a), Math.sin(a)), s, j / m); C.push(...c); } } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = o + i * (m + 1) + j, q = a + m + 1; b.i.push(a, a + 1, q, q, a + 1, q + 1); } };
  for (let k = 0; k < strands; k++) { const q = strands > 1 ? k / (strands - 1) * 2 - 1 : 0; tube(along, round, [0, 0, q, rnd(k * 2.7 + 1)]);
    for (let i = 0; i < kids; i++) { const r = rnd(k * 5.1 + i * 3.3 + 7); if (r < .3) continue; tube(kAlong, kRound, [.30 + .34 * (i + r) / kids, .30 + .55 * rnd(k * 3 + i * 7 + 5), q, r]); } }
  const g = b.done(); g.aC = new Float32Array(C); g.cSize = 4; return g;
}
// ---- things that break
// Everything that can be carried off is made of loose pieces. aC says where a piece belongs and when it lets go.
class Stones extends Build {
  constructor() { super(); this.C = []; this.when = () => 99; }
  // wrap whatever f adds into one loose piece
  piece(f, late = 0) { const a = this.count; f(); const c = V(), n = this.count; for (let i = a; i < n; i++) c.add(V(this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2])); c.multiplyScalar(1 / (n - a)); const t = this.when(c) + late; for (let i = a; i < n; i++) this.C.push(c.x, c.y, c.z, t); return this; }
  // a block between two corners of a wall, in the wall's own measure so the windows carry across the joints
  block(M, x0, x1, y0, y1, z0, z1, kind, part, u0 = 0, plain = 0) { this.piece(() => { const q = [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]], X = [x0, x1], Y = [y0, y1], Z = [z0, z1], N = new THREE.Matrix3().setFromMatrix4(M); this.kind = kind; this.part = part; for (const [a, b, c] of q) { const o = this.count, n = V(a, b, c).applyMatrix3(N); for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const p = a ? V(X[a > 0 ? 1 : 0], Y[j], Z[a > 0 ? 1 - i : i]) : b ? V(X[i], Y[b > 0 ? 1 : 0], Z[b > 0 ? 1 - j : j]) : V(X[c > 0 ? i : 1 - i], Y[j], Z[c > 0 ? 1 : 0]); this.v(p.clone().applyMatrix4(M), n, p.x + u0, p.y, plain || c <= 0 ? 0 : 1); } this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); } }); return this; }
  // four walls of courses, w wide, d deep, from y0 to y1
  walls(M, w, d, y0, y1, part, { bw = 2.1, bh = 1.45, th = .55, kind = 103, plain = 0 } = {}) { const ny = Math.max(1, Math.round((y1 - y0) / bh)); for (let s = 0; s < 4; s++) { const L = s % 2 ? d : w, off = (s % 2 ? w : d) / 2, m = M.clone().multiply(new THREE.Matrix4().makeRotationY(s * Math.PI / 2)).multiply(new THREE.Matrix4().makeTranslation(0, 0, off - th)), nx = Math.max(1, Math.round(L / bw)); for (let j = 0; j < ny; j++) { const sh = j % 2 ? .5 : 0; for (let i = 0; i < nx + (sh ? 1 : 0); i++) { const a = clamp((i - sh) / nx) * L - L / 2, c = clamp((i + 1 - sh) / nx) * L - L / 2; if (c - a > .01) this.block(m, a, c, y0 + (y1 - y0) * j / ny, y0 + (y1 - y0) * (j + 1) / ny, 0, th, kind, part, s * 7.3, plain); } } } return this; }
  // a pitched roof in rafts of tiles
  gable(M, w, d, y, rise, part) { const o = .45, sl = Math.hypot(w / 2 + o, rise * (1 + 2 * o / w)); for (const s of [-1, 1]) { const m = M.clone().multiply(mat(V(0, y + rise, 0), new THREE.Euler(0, s > 0 ? 0 : Math.PI, 0))).multiply(new THREE.Matrix4().makeRotationZ(-Math.atan2(rise, w / 2))); const nx = Math.max(2, Math.round(sl / 1.5)), nz = Math.max(2, Math.round(d / 1.7)); for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) this.block(m, sl * i / nx, sl * (i + 1) / nx, -.02, .24, (k / nz - .5) * (d + 2 * o), ((k + 1) / nz - .5) * (d + 2 * o), 104, part, 0, 1); }
    for (const s of [-1, 1]) { const m = M.clone().multiply(mat(V(0, y, s * (d / 2 - .22)), new THREE.Euler(0, s > 0 ? 0 : Math.PI, 0))); const n = 3; for (let j = 0; j < n; j++) { const r = 1 - j / n, r2 = 1 - (j + 1) / n; this.piece(() => { this.kind = 103; this.part = part; for (const z of [.2, -.2]) { const q = this.count, nn = V(0, 0, z).normalize().applyMatrix3(new THREE.Matrix3().setFromMatrix4(m)); for (const [x, yy] of [[-w / 2 * r, rise * j / n], [w / 2 * r, rise * j / n], [w / 2 * r2, rise * (j + 1) / n], [-w / 2 * r2, rise * (j + 1) / n]]) this.v(V(x, yy, z).applyMatrix4(m), nn, x, yy, 0); if (z > 0) this.i.push(q, q + 1, q + 2, q, q + 2, q + 3); else this.i.push(q, q + 2, q + 1, q, q + 3, q + 2); } }); } } return this; }
  // a four sided spire
  spire(M, w, y, h, part, kind = 104, rows = 5) { for (let s = 0; s < 4; s++) for (let j = 0; j < rows; j++) for (const hs of [-1, 1]) this.piece(() => { this.kind = kind; this.part = part; const m = M.clone().multiply(new THREE.Matrix4().makeRotationY(s * Math.PI / 2)), a = 1 - j / rows, b = 1 - (j + 1) / rows, n = V(0, w / 2, h).normalize().transformDirection(m), o = this.count; for (const [x, t] of [[0, a], [hs, a], [hs, b], [0, b]]) this.v(V(x * w / 2 * t, y + h * (1 - t), w / 2 * t).applyMatrix4(m), n, x * w / 2 * t, h * (1 - t), 0); if (hs > 0) this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); else this.i.push(o, o + 2, o + 1, o, o + 3, o + 2); }); return this; }
  // a dome in gores, with ribs and a lantern
  dome(M, r, y, part) { const n = 12, m_ = 5, f = (a, t) => V(Math.sin(a) * r * Math.cos(t * 1.38), y + r * 1.12 * Math.sin(t * Math.PI / 2), Math.cos(a) * r * Math.cos(t * 1.38)); for (let i = 0; i < n; i++) for (let j = 0; j < m_; j++) this.piece(() => { this.kind = 104; this.part = part; const o = this.count, K = 2; for (let a = 0; a <= K; a++) for (let c = 0; c <= K; c++) { const u = (i + a / K) / n * TAU, t = (j + c / K) / m_, q = f(u, t), nn = f(u, t).sub(V(0, y, 0)); nn.y *= .8; this.v(q.applyMatrix4(M), nn.normalize().transformDirection(M), t * 7, u * r, 0); } for (let a = 0; a < K; a++) for (let c = 0; c < K; c++) { const q = o + a * (K + 1) + c; this.i.push(q, q + K + 1, q + 1, q + 1, q + K + 1, q + K + 2); } });
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) this.piece(() => { this.as(103); this.tube([0, .5, 1].map(q => f(i / 6 * TAU, (j + q) / 4).multiplyScalar(1).applyMatrix4(M)), .24, { seg: 5 }); }); for (let j = 0; j < 3; j++) this.piece(() => this.lathe([[[r * .2, 0], [r * .2, r * .3]], [[r * .27, r * .3], [r * .27, r * .36], [r * .08, r * .62]], [[r * .07, r * .62], [r * .1, r * .7], [.02, r * .82]]][j], 10, M.clone().multiply(new THREE.Matrix4().makeTranslation(0, y + r * 1.08, 0)), 103)); return this; }
  // a square tower: courses, a string or two, an open belfry or battlements
  tower(M, w, h, part, top = 'bell') { this.walls(M, w, w, -6, h, part, { bw: 2.1, bh: 1.5 }); const T = y => M.clone().multiply(new THREE.Matrix4().makeTranslation(0, y, 0)); const ledge = (y, o = .35, hh = .5) => this.walls(M, w + o * 2, w + o * 2, y, y + hh, part, { bw: 1.9, bh: hh, th: o + .5, plain: 1 }); ledge(h * .62); ledge(h);
    if (top === 'bell') { const H = w * .95; for (let s = 0; s < 4; s++) { const m = M.clone().multiply(new THREE.Matrix4().makeRotationY(s * Math.PI / 2)), z = w / 2 - .7; for (let j = 0; j < 4; j++) this.block(m, w / 2 - 1.1, w / 2, h + .5 + H * j / 4, h + .5 + H * (j + 1) / 4, z - .4, z + .7, 103, part, 0, 1); this.block(m, -.3, .3, h + .5, h + .5 + H * .62, z, z + .5, 103, part, 0, 1); for (let k = 0; k < 6; k++) this.piece(() => { this.as(103); const R = (w / 2 - 1.1) / 2 + .1, cx = k < 3 ? -R - .15 : R + .15, a0 = (k % 3) / 3 * Math.PI, a1 = (k % 3 + 1) / 3 * Math.PI; this.tube([a0, (a0 + a1) / 2, a1].map(a => V(cx + Math.cos(a) * R, h + .5 + H * .62 + Math.sin(a) * R, z + .25).applyMatrix4(m)), .3, { seg: 5 }); }); } ledge(h + .5 + H, .5, .7); this.spire(M, w + 1.0, h + 1.2 + H, w * 1.25, part); }
    else { for (let s = 0; s < 4; s++) { const m = M.clone().multiply(new THREE.Matrix4().makeRotationY(s * Math.PI / 2)), n = Math.round(w / 1.5); for (let i = 0; i < n; i++) this.block(m, (i + .1) / n * (w + .7) - w / 2 - .35, (i + .68) / n * (w + .7) - w / 2 - .35, h + .5, h + 1.8, w / 2 - .2, w / 2 + .35, 103, part, 0, 1); } } return this; }
  house(M, w, d, h, part, rise = w * .32) { this.walls(M, w, d, -5, h, part); this.gable(M, w, d, h, rise, part); if (rnd(part * 3.1) > .4) this.walls(M.clone().multiply(new THREE.Matrix4().makeTranslation(w * .22, 0, d * .2)), .9, .9, h + rise * .3, h + rise * 1.25, part, { bw: 1, bh: .8, th: .3, plain: 1 }); return this; }
  // living rock, in big loose lumps
  crag(c, r, h, seed, part) { this.piece(() => { const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const cut = 1 - .22 * Math.abs(Math.sin(x * 3.1 + seed) + Math.sin(z * 3.7 + seed * 2) * Math.sin(y * 2.3 + seed)) - .10 * Math.sin(x * 9 + y * 4 + seed) * Math.sin(z * 8); const yy = y > .25 ? .25 + (y - .25) * .35 : y; p.setXYZ(i, x * r * cut, yy * h * 1.6 * (.9 + .1 * cut), z * r * cut); } g.computeVertexNormals(); this.geo(g, new THREE.Matrix4().makeTranslation(c.x, c.y, c.z), 105, part); }); return this; }
  finish() { const g = this.done(); g.aC = new Float32Array(this.C); g.cSize = 4; return g; }
}
// something soft modelled in the round: f says how far a point is from the surface
function model(b, f, lo, hi, h, kind, tone = 0) {
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1), id = (i, j, k) => (k * n[1] + j) * n[0] + i, F = new Float32Array(n[0] * n[1] * n[2]), at_ = new Int32Array(F.length).fill(-1); b.as(kind);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) F[id(i, j, k)] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const ed = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) { const v = []; let m = 0; for (let c = 0; c < 8; c++) { v[c] = F[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (v[c] < 0) m++; } if (!m || m === 8) continue; let x = 0, y = 0, z = 0, q = 0; for (const [p, r] of ed) if ((v[p] < 0) !== (v[r] < 0)) { const t = v[p] / (v[p] - v[r]); x += mix(p & 1, r & 1, t); y += mix(p >> 1 & 1, r >> 1 & 1, t); z += mix(p >> 2, r >> 2, t); q++; }
    const P = V(lo[0] + (i + x / q) * h, lo[1] + (j + y / q) * h, lo[2] + (k + z / q) * h), e = h * .6, N = V(f(P.x + e, P.y, P.z) - f(P.x - e, P.y, P.z), f(P.x, P.y + e, P.z) - f(P.x, P.y - e, P.z), f(P.x, P.y, P.z + e) - f(P.x, P.y, P.z - e)).normalize(); at_[id(i, j, k)] = b.v(P, N, P.x, P.y, tone); }
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) { const a = F[id(i, j, k)] < 0; const q = (A, B, C, D, s) => { const v = [A, B, C, D].map(c => at_[c]); if (v.some(c => c < 0)) return; s ? b.i.push(v[0], v[1], v[2], v[0], v[2], v[3]) : b.i.push(v[0], v[2], v[1], v[0], v[3], v[2]); };
    if (a !== F[id(i + 1, j, k)] < 0) q(id(i, j - 1, k - 1), id(i, j, k - 1), id(i, j, k), id(i, j - 1, k), a); if (a !== F[id(i, j + 1, k)] < 0) q(id(i - 1, j, k - 1), id(i - 1, j, k), id(i, j, k), id(i, j, k - 1), a); if (a !== F[id(i, j, k + 1)] < 0) q(id(i - 1, j - 1, k), id(i, j - 1, k), id(i, j, k), id(i - 1, j, k), a); }
  return b;
}
const cap = (x, y, z, a, b, r0, r1 = r0) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz)); return Math.hypot(px - dx * t, py - dy * t, pz - dz * t) - mix(r0, r1, t); };
const ell = (x, y, z, c, r) => { const k = Math.hypot((x - c[0]) / r[0], (y - c[1]) / r[1], (z - c[2]) / r[2]); return (k - 1) * Math.min(...r); }, soft = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
// an old man sitting on a rock with a board across his knees. He draws with his left hand.
function draughtsman(h) {
  const b = new Build();
  model(b, (x, y, z) => { // gown and cloak
    let d = cap(x, y, z, [0, .15, -.05], [0, 1.12, .12], .40, .33); d = soft(d, cap(x, y, z, [-.34, 1.14, .10], [.34, 1.14, .10], .21), .25); for (const s of [-1, 1]) { d = soft(d, cap(x, y, z, [s * .2, .12, .05], [s * .36, .26, .92], .27, .24), .25); d = soft(d, cap(x, y, z, [s * .36, .24, .92], [s * .33, -.80, 1.0], .24, .30), .2); }
    d = soft(d, cap(x, y, z, [0, .0, .7], [0, -.62, .95], .22, .26), .4); d = soft(d, cap(x, y, z, [0, .9, -.18], [0, -.55, -.42], .34, .52), .35); d = soft(d, cap(x, y, z, [-.40, 1.10, .10], [-.60, .66, .34], .19, .20), .12); d = soft(d, cap(x, y, z, [-.60, .66, .34], [-.30, .62, .86], .18, .13), .12); return d + .034 * Math.sin(Math.atan2(x, z - .2) * 9 + y * 2.1 + 1.3 * Math.sin(y * 2.3 + x * 2)) * sm(1.35, .5, y) + .020 * Math.sin(y * 13 + x * 6 + 1.5 * Math.sin(z * 5)) * sm(.1, .8, y); }, [-1.05, -1.2, -1.1], [1.05, 1.5, 1.45], h, 108, .74);
  model(b, (x, y, z) => { // head, long hair, beard
    let d = ell(x, y, z, [0, 1.64, .30], [.185, .24, .215]); d = soft(d, cap(x, y, z, [0, 1.66, .50], [0, 1.585, .565], .028, .045), .05); d = soft(d, cap(x, y, z, [-.10, 1.715, .46], [.10, 1.715, .46], .035), .05); let q = cap(x, y, z, [0, 1.50, .42], [0, 1.02, .60], .155, .04) + .016 * Math.sin(x * 60 + Math.sin(y * 14) * 1.5); q = Math.min(q, cap(x, y, z, [-.12, 1.52, .44], [.12, 1.52, .44], .055)); for (const s of [-1, 1]) q = soft(q, cap(x, y, z, [s * .17, 1.66, .20], [s * .24, 1.18, .16], .10, .10) + .014 * Math.sin(z * 55 + Math.sin(y * 12)), .06); return soft(d, q, .03); }, [-.45, .9, -.05], [.45, 1.95, .75], h * .55, 108, .97);
  model(b, (x, y, z) => soft(ell(x, y, z, [0, 1.86, .24], [.30, .11, .30]), Math.hypot(Math.hypot(x, z - .29) - .20, y - 1.79) - .055, .05) + .008 * Math.sin(Math.atan2(x, z - .24) * 14), [-.4, 1.65, -.15], [.4, 2.05, .65], h * .7, 108, .34);
  // board and sheet
  const M = mat(V(0, .74, 1.06), new THREE.Euler(-.42, 0, 0)); b.geo(new THREE.BoxGeometry(1.25, .05, .92), M, 1); b.as(108); { const o = b.count, n = V(0, 1, 0).transformDirection(M); for (const [x, z] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) b.v(V(x * .53, .032, z * .38).applyMatrix4(M), n, x * .53, z * .38, 2); b.i.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const g = { man: b.done() }, a = new Build(); // the arm that draws, hung from the shoulder
  model(a, (x, y, z) => soft(cap(x, y, z, [0, 0, 0], [.20, -.36, .30], .185, .19), cap(x, y, z, [.20, -.36, .30], [-.12, -.22, .82], .18, .12), .12) + .012 * Math.sin(y * 13 + z * 6), [-.35, -.65, -.3], [.5, .3, 1.0], h, 108, .74); model(a, (x, y, z) => soft(ell(x, y, z, [-.15, -.215, .90], [.07, .05, .10]), cap(x, y, z, [-.16, -.22, .96], [-.19, -.27, 1.05], .026), .04), [-.32, -.36, .72], [0, -.08, 1.14], h * .5, 108, .97); a.as(21).rod(V(-.17, -.20, .98), V(-.21, -.33, 1.12), .014, { seg: 5, n: 1 }); g.arm = a.done(); return g;
}
// what a loose piece does: shudders, lets go, tumbles, and rides up into the coil with everything else
const LOOSE = `{
  vec3 pv=aC.xyz;float t=uTau-aC.w;float h1=fract(sin(dot(pv,vec3(12.98,47.3,78.2)))*4375.5),h2=fract(h1*57.31),h3=fract(h1*91.77);
  p+=.10*vec3(h1-.5,h2-.5,h3-.5)*smoothstep(-2.5,0.,t)*sin(uTau*23.+h1*40.)*step(t,0.);
  if(t>0.){vec3 r=p-pv,ax=normalize(vec3(h1-.5,h2-.5,h3-.45));float an=(h2*2.+.5)*t*smoothstep(0.,2.5,t)*.8,ca=cos(an),sa=sin(an);
    r=r*ca+cross(ax,r)*sa+ax*dot(ax,r)*(1.-ca);n=n*ca+cross(ax,n)*sa+ax*dot(ax,n)*(1.-ca);
    vec3 a=pv+uPush*(t*(1.+2.*h1)*smoothstep(0.,2.,t))+vec3(h2-.5,0.,h3-.5)*t*.9;a.y+=(2.+2.*h3)*t-(h3<uRide?.2:1.1)*t*t;float fl=uRoomT.y-1.2+.6*sin(uTau*1.3+h1*9.)-max(0.,t-5.)*.9;a.y=max(a.y,fl);
    if(h3<uRide){float s=min(.99,.18+.08*h1+t*(.040+.016*h2));vec4 c=lk(s,clamp((uTau-uCoilT.x)/uCoilT.y,0.,1.)*.95,2.);vec2 N2=vec2(-sin(c.z),cos(c.z));
      vec3 w=(uCoil*vec4(c.xy-N2*(c.w*(1.15+.5*h2)+.012),(h2*1.5-.3)*uCoilT.z*1.1,1.)).xyz;a=mix(a,w,smoothstep(.5,8.,t));r*=smoothstep(.985,.72,s);}
    p=a+r;}
  // knock on a wall and it goes as far as it would have gone, then time turns round and brings every stone back
  else for(int i=0;i<3;i++){float d=distance(pv,uKn[i].xyz),kt=uKn[i].w-d*.045-.14*h1;if(kt<=0.||kt>2.3||d>uKr.x)continue;float am=pow(1.-d/uKr.x,.6)*uKr.y,g_=max(0.,1.15-sqrt((kt-1.15)*(kt-1.15)+.012));
    vec3 r=p-pv,ax=normalize(vec3(h1-.5,h2-.5,h3-.45)),v_=normalize(normalize(pv-uKn[i].xyz+vec3(.01,.02,.01))+vec3(h1-.5,.35+h2*.7,h3-.5)*1.3)*(9.+12.*h3);float an=(h2*5.+1.5)*g_*am,ca=cos(an),sa=sin(an);
    r=r*ca+cross(ax,r)*sa+ax*dot(ax,r)*(1.-ca);n=n*ca+cross(ax,n)*sa+ax*dot(ax,n)*(1.-ca);p=pv+r+am*(v_*g_+vec3(0.,9.*g_-8.5*g_*g_,0.));}}
`;
const LOOSE_HEAD = CURL_HEAD.replace('in vec4 aI; in vec4 aJ; in float aP;', '') + 'uniform vec4 uKn[3]; uniform vec2 uKr; uniform vec3 uPush; uniform vec4 uCoilT; uniform mat4 uCoil; uniform float uRide;\n';
// a tree is a trunk and a head of hair
function tree(kind, q) {
  const b = new Build(), C = []; const add = (f, c) => { const a = b.count; f(); for (let i = a; i < b.count; i++) C.push(...c); }; const H = kind ? 11 : 6.5;
  add(() => b.as(106).tube(curve([V(0, -1.5, 0), V(.25, H * .3, .1), V(-.15, H * .62, 0), V(.1, H * .95, 0)], 12), t => (kind ? .32 : .5) * (1 - .75 * t) + (t < .15 ? .4 * (.15 - t) / .15 : 0), { seg: 7, lump: .2 }), [0, 0, 0, 0]);
  const n = Math.round((kind ? 46 : 54) * q);
  for (let i = 0; i < n; i++) { const u = (i + .5) / n, a = i * 2.39996, r1 = rnd(i * 1.3 + 2), r2 = rnd(i * 2.1 + 5); let B, dir, L, fat;
    if (kind) { const y = 1.6 + u * (H - 1.2), w = .95 * Math.sin(Math.min(1, u * 1.15 + .1) * Math.PI) + .15; B = V(Math.sin(a) * w * .55, y, Math.cos(a) * w * .55); dir = V(Math.sin(a) * .28, 1, Math.cos(a) * .28).normalize(); L = 2.6 + 1.2 * r1; fat = .50; }
    else { const el = Math.acos(1 - 1.55 * u), y = Math.cos(el), R = 2.9; B = V(Math.sin(a) * Math.sin(el) * R * .55, H * .98 + y * R * .42, Math.cos(a) * Math.sin(el) * R * .55); dir = V(Math.sin(a) * Math.sin(el), y * .9 + .25, Math.cos(a) * Math.sin(el)).normalize(); L = 3.0 + 1.6 * r1; fat = .62; }
    add(() => { b.as(107); const side = V().crossVectors(dir, V(Math.sin(a + 1), .3, Math.cos(a + 1))).normalize(), P = []; const N = 13; let th = 0, x = 0, y = 0; for (let k = 0; k <= N; k++) { P.push(B.clone().addScaledVector(dir, x * L).addScaledVector(side, y * L)); th += (.10 + 4.2 * Math.pow(k / N, 3)) * (kind ? .35 : .55); const ds = 1 / N * (1 - .35 * k / N); x += Math.cos(th) * ds; y += Math.sin(th) * ds; } b.tube(P, t => fat * Math.pow(Math.sin(Math.min(1, .16 + t * .86) * Math.PI), .75) + .02, { seg: 6 }); }, [B.x, B.y, B.z, .5 + .5 * r2]); }
  const g = b.done(); g.aC = new Float32Array(C); g.cSize = 4; return g;
}
// aT: when the storm reaches it, when it's torn up (99 for never), seed
const TREE = `{
  float t=uTau-aT.x,g=smoothstep(0.,7.,t)*(1.+.12*sin(uTau*2.3+aT.z*9.)+.06*sin(uTau*5.1+aT.z*21.));float hh=max(0.,p.y);
  if(aC.w>0.){vec3 r=p-aC.xyz;float k=g*(.75+.6*aC.w);float ln_=length(r);vec3 wd=normalize(vec3(1.,.12+.25*sin(ln_*1.7-uTau*3.+aC.w*20.)*g,.35*(aC.w-.75)+.18*sin(ln_*1.3-uTau*2.1+aC.w*31.)));vec3 r2=mix(r,wd*ln_*1.15,min(.92,k*.95));p=aC.xyz+r2;n=normalize(mix(n,n-wd*dot(n,wd),min(.92,k*.95))+1e-4);}
  float an=min(1.25,g*(.35+.45*aT.z)*(hh*.085));float ca=cos(an),sa=sin(an);p.xy=mat2(ca,-sa,sa,ca)*p.xy;n.xy=mat2(ca,-sa,sa,ca)*n.xy;
}`;
export const surf = {
  // water: hair lines that run the way it runs
  100: `float v=uv.y,s=vO.x,f=s*7.-vO.z*.55+vK.z*31.;float sd=abs(sin(v*6.28318));float st=vn(vec2(v*22.+vK.y*3.,f*.55));
    alb=1.02-.34*smoothstep(.52,.85,st);alb*=mix(.42,1.,smoothstep(.0,.42,sd));
    {float rb=v*50.265;float hv=-sin(rb)*.42*smoothstep(1.2,.4,fwidth(rb));vec3 dx_=dFdx(vP),dy_=dFdy(vP);float dt_=dot(dx_,cross(dy_,n));vec3 sg_=sign(dt_)*(cross(dy_,n)*dFdx(v)+cross(n,dx_)*dFdy(v));n=normalize(n-hv*normalize(sg_+1e-9));alb*=.90+.10*cos(rb);}
    float lnv=v*8.;float id=floor(lnv);ink=line(abs(fract(lnv)-.5),.045)*smoothstep(.42,.2,fwidth(lnv))*smoothstep(.36,.56,vn(vec2(id*7.3+vK.y,f*1.3)));ink=max(ink,strokes(v*24.+.5*sin(s*9.+vK.y),f*5.,.10+.42*smoothstep(.40,.80,vn(vec2(v*9.+vK.y*2.,f*.45)))*smoothstep(500.,60.,vZ),5.2,vK.y)*.9);
    hp=vec3(v*24.+.6*sin(s*11.+vK.y),f*7.,0.);hd=vec3(1.,0.,0.);sp=4.6;hs=.95;wrapL=.05;pig=vec3(.90,.95,1.);pa=.25;`,
  // the far storm: one long line that winds into every eye at once, and into any you open yourself (uSkin 0 to 7). 9 to 11 is where he's put the sun
  101: `vec3 d=normalize(vP-uCam);vec2 q=vec2(atan(d.x,-d.z),asin(d.y));for(int i=0;i<2;i++){vec2 c=vec2(uSkin[i*4],uSkin[i*4+1]),b=q-c;float kx=floor(b.x/6.28318+.5)*6.28318,cy=max(.2,cos(c.y));b.x=(b.x-kx)*cy;float a=uSkin[i*4+2]*exp(-dot(b,b)*uSkin[i*4+3]),ca=cos(a),sa=sin(a);if(abs(a)>.001){b=mat2(ca,sa,-sa,ca)*b;b.x/=cy;b.x+=kx;q=c+b;}}vec2 qc=q+dFdx(q)*(floor(gl_FragCoord.x*.5)*2.+1.-gl_FragCoord.x)+dFdy(q)*(floor(gl_FragCoord.y*.5)*2.+1.-gl_FragCoord.y);float S=0.,dk=0.;
    vec4 E[7]=vec4[7](vec4(-.62,.52,1.,.9),vec4(.10,.78,-1.,1.2),vec4(.66,.50,-1.,1.),vec4(-1.35,.62,-1.,1.),vec4(1.30,.70,1.,1.),vec4(-.18,.30,1.,.7),vec4(.95,.22,1.,.6));
    for(int i=0;i<7;i++){vec2 c=E[i].xy;vec2 a=qc-c,b=q-c;float r=length(b)+.004;float an=atan(a.y,a.x)+atan(a.x*b.y-a.y*b.x,dot(a,b));S+=E[i].z*an/6.28318+E[i].w*E[i].z*log(r)*.75;dk+=exp(-r*r*7.)*E[i].w;}
    S+=.4*(vn(q*3.)-.5)-uRoomT.x*.05;float up=smoothstep(-.02,.9,q.y),st=smoothstep(2.2,.9,abs(q.x));
    float tn=mix(.62,.30,st*smoothstep(.05,.75,q.y))-.10*dk*st;alb=0.;{vec2 c1=vec2(q.x>0.?2.62:-3.663,.36),c2=vec2(uRoomT.w+uSkin[9],.082+uSkin[10]);float r1=length(q-c1),r2=length(q-c2),hs_=uRoomT.z*uSkin[11];bool sd=hs_>.01&&r2<r1;vec2 cc=sd?c2:c1;float rr=sd?r2:r1,R=sd?.098*hs_:.085;vec2 e=q-cc;float day=sd?hs_:smoothstep(1.6,2.3,abs(q.x));float an=atan(e.y,e.x),ray=0.,px_=length(e.x*vec2(dFdx(e.y),dFdy(e.y))-e.y*vec2(dFdx(e.x),dFdy(e.x)))/max(rr*rr,1e-5)+1e-7;for(int i=0;i<3;i++){float M=i==2?144.:72.,x=an/6.28318*M+(i==0?0.:.5)+.10*(vn(vec2(an*9.,rr*14.))-.5),id=floor(x+.5),j=mod(id+M,M)+float(i)*200.,h1=h11(j*1.31+.7),h2=h11(j*2.17+5.3);float a_=R*(i==0?1.32+.16*h1:i==1?1.9+1.3*h1:3.7+2.2*h1),b_=R*(i==0?3.8+5.6*h2*h2:4.+4.6*h2);float w=uPx*(i==0?1.05:.85)*smoothstep(a_,a_*1.25,rr)*smoothstep(b_,b_*.55,rr);float gap=6.28318/M/px_,d=abs(x-id)*gap;ray=max(ray,smoothstep(w+.7,w-.5,d)*smoothstep(.12,.4,w)*smoothstep(1.6,3.6,gap));}ray*=day;float disc=smoothstep(R+.004,R-.004,rr)*step(.01,day)*step(-.02,q.y);tn=mix(tn,max(tn,.62),sd?hs_*smoothstep(.8,.2,rr):0.);tn=mix(tn,1.05,disc);ink=max(ray*.85,line(abs(rr-R),.0028)*day);hs_=1.-day*smoothstep(R*9.,R*4.,rr);hs=.9*hs_;}lift=tn;hp=vec3(S*3.,q.x*30.,q.y*30.);hd=vec3(1.,0.,0.);sp=6.5;lineS=0.;chk=0.;`,
  // the flood
  102: `vec2 q=vP.xz;{vec2 e=q-uHero.xz;vec2 f_=uRoomU.zw;float al_=dot(e,f_),ac_=dot(e,vec2(-f_.y,f_.x));if(al_>-2.5&&al_<3.&&abs(ac_)<.92*pow(max(0.,1.-pow(abs(al_)/3.1,2.6)),.62))discard;}float S=0.;vec2 qc=q+dFdx(q)*(floor(gl_FragCoord.x*.5)*2.+1.-gl_FragCoord.x)+dFdy(q)*(floor(gl_FragCoord.y*.5)*2.+1.-gl_FragCoord.y);
    vec4 E[4]=vec4[4](vec4(-34.,-46.,1.,1.),vec4(30.,-38.,-1.,1.),vec4(-46.,20.,-1.,1.),vec4(44.,30.,1.,1.));
    for(int i=0;i<4;i++){vec2 c=E[i].xy;vec2 a=qc-c,b=q-c;float r=length(b)+.3;S+=E[i].z*((atan(a.y,a.x)+atan(a.x*b.y-a.y*b.x,dot(a,b)))/6.28318+log(r)*.8);}
    S+=q.y*.03+.8*(vn(q*.06)-.5)-uRoomT.x*.08;float cr=vn(vec2(S*2.,q.x*.02)),sl=dot(n,normalize(vec3(-.5,0.,.86)));alb=.84-.13*smoothstep(.45,.8,cr)-1.1*max(0.,-sl);hp=vec3(S*3.,q.x*.4,q.y*.4);hd=vec3(1.,0.,0.);sp=6.;hs=.9;pig=vec3(.86,.93,1.);pa=.3;lineS=.6;float wt=.10+.42*smoothstep(.35,.75,vn(q*vec2(.05,.09)+S*.3))+1.6*max(0.,-sl);ink=strokes(S*3.,q.x*.4,wt,7.,3.)*.9*smoothstep(700.,120.,vZ);float bw_=length(q-uHero.xz);ink=max(ink,strokes(bw_*1.2-uRoomT.x*.6,atan(q.y-uHero.z,q.x-uHero.x)*4.,.5*smoothstep(11.,3.,bw_),7.,9.));`,
  // masonry, with windows where a wall faces out
  103: `float fb=fbm(vO.xz*.22+vO.y*.2+vK.y);alb=1.-.20*smoothstep(.4,.75,fb);pig=h11(vK.y*1.3)<.5?vec3(1.,.90,.74):vec3(1.,.82,.68);pa=.5;hp=vO;sp=4.6;hs=.9;hd=normalize(vec3(.5,.8,.35));wrapL=.06;
    if(vK.z>.5){float nr=smoothstep(150.,60.,vZ);vec2 q=uv/vec2(2.5,3.1);vec2 c=floor(q),f=fract(q)-.5;float hh=h21(c+vK.y*1.7);float top=max(0.,f.y-.05);float wn=max(abs(f.x)-.12,length(vec2(f.x,top))-.12);wn=max(wn,-f.y-.24);float in_=step(wn,0.)*step(.34,hh)*step(0.,q.y);alb=mix(alb,.05,in_);ink=max(ink,line(abs(wn-.05),.022)*step(.34,hh)*step(0.,q.y)*nr*.8);
      vec2 b=vec2(uv.x/1.5+mod(floor(uv.y/1.15),2.)*.5,uv.y/1.15);vec2 bf=abs(fract(b)-.5);ink=max(ink,max(line(.5-bf.x,.02),line(.5-bf.y,.03))*.55*smoothstep(110.,45.,vZ)*step(.35,vn(b*2.+vK.y)));}`,
  // tiles, the only red in the place
  104: `float r=floor(uv.x*2.2);float x=fract(uv.y*1.8+mod(r,2.)*.5)-.5,y=fract(uv.x*2.2);alb=.80-.18*h21(vec2(floor(uv.y*1.8+mod(r,2.)*.5),r)+vK.y);ink=max(line(abs(y-.1-x*x*.8),.06),line(.5-abs(x),.05)*.6)*smoothstep(120.,45.,vZ);pig=vec3(.98,.40,.22);pa=.88;hs=.8;hp=vO;sp=4.6;wrapL=.2;hd=normalize(vec3(.4,.8,.4));`,
  // rock
  105: `float ly=vO.y*.55+fbm(vO.xz*.16)*3.;alb=.92-.25*smoothstep(.45,.8,vn(vec2(ly*2.,vO.x*.1)));ink=line(abs(fract(ly)-.5),.05)*.7*step(.45,vn(vO.xz*.4+vO.y*.3))*smoothstep(260.,90.,vZ);hp=vO;hd=normalize(vec3(.25,.9,.3));sp=4.8;pig=vec3(.95,.90,.80);pa=.3;`,
  106: `alb=.62;float k=vn(vec2(uv.y*18.,uv.x*1.5));ink=line(abs(fract(k*3.)-.5),.10)*.8;pig=vec3(.75,.58,.42);pa=.5;hp=vO;sp=4.;`,
  // leaves, which are hair as well
  107: `float v=uv.y;alb=.70-.25*smoothstep(.45,.8,vn(vec2(v*18.+vK.y,uv.x*2.)));float l_=v*7.;ink=line(abs(fract(l_)-.5),.06)*smoothstep(.45,.22,fwidth(l_))*.9;pig=vec3(.72,.78,.52);pa=.7;hp=vec3(v*20.,uv.x*8.,0.);hd=vec3(1.,0.,0.);sp=4.2;wrapL=.12;`,
  // cloth and skin, in the boat and on the rock
  108: `if(vK.z>1.5){float r=length(uv-vec2(.08,.02)),a=atan(uv.y-.02,uv.x-.08);float L_=log(r+.01)*2.2;float ln_=line(abs(fract(L_+a/6.28318)-.5),.10)*step(r,.34);float r2=length(uv-vec2(-.30,-.10)),a2=atan(uv.y+.10,uv.x+.30);ln_=max(ln_,line(abs(fract(log(r2+.01)*2.2-a2/6.28318)-.5),.12)*step(r2,.16));alb=1.05;ink=ln_*.9;hs=.3;hp=vO;lineS=1.;}else{float fo=vn(vec2(vO.x*3.+vO.z*2.,vO.y*.8));alb=vK.z>0.?vK.z:.80;alb-=.18*smoothstep(.5,.8,fo);if(vK.z<.9){float fl=vn(vec2(atan(vO.x,vO.z-.2)*3.,vO.y*.7))*4.;ink=line(abs(fract(fl)-.5),.045)*.75*step(.4,vn(vO.xy*2.+vO.z));}pig=vec3(.95,.86,.74);pa=.35;hp=vO*2.2;sp=3.8;hs=.95;hd=normalize(vec3(.5,.75,.43));wrapL=.1;}`,
  // grass and terraces
  109: `float st=fbm(vP.xz*.09);float tr=abs(fract(vP.y*.42+st*.9)-.5);alb=.96-.24*smoothstep(.42,.7,st);ink=max(line(tr,.035)*.75*step(.4,vn(vP.xz*.2+5.)),smoothstep(.80,.86,vn(vP.xz*1.6))*.6*smoothstep(140.,60.,vZ));hp=vP;hd=normalize(vec3(.5,.75,.4));sp=5.;pig=vec3(.90,.88,.62);pa=.6;`,
};
const rgb = h => V((h >> 16) / 255, (h >> 8 & 255) / 255, (h & 255) / 255), BLACK = [...print, 0x9a927c].map(rgb), RED = [0x3b150a, 0x8f3f27, 0xcf8b66, 0xf3d3a8, 0xfff7e2, 0xf0c79c].map(rgb);
const TAUS = 15, hill = (x, z) => -7 + 21 * Math.exp(-Math.pow((x + 6) / 27, 2) - Math.pow((z - 112) / 21, 2)) + 12 * Math.exp(-Math.pow((x - 44) / 24, 2) - Math.pow((z - 128) / 18, 2)) + 9 * Math.exp(-Math.pow((x + 58) / 22, 2) - Math.pow((z - 120) / 20, 2)) + 1.1 * Math.sin(x * .21 + z * .1) + .7 * Math.sin(z * .37 - x * .11);
const mound = (x, z) => -6 + 13 * Math.exp(-Math.pow((x - 10) / 24, 2) - Math.pow((z + 98) / 15, 2)) + .6 * Math.sin(x * .4) * Math.cos(z * .5);
export function geo(art, Q) {
  const G = {}, l = Q.low;
  G.great = wave(13, l ? 60 : 112, l ? 7 : 12, l ? 2 : 4, l ? 20 : 28, l ? 5 : 7); G.wave = wave(l ? 7 : 9, l ? 32 : 58, l ? 6 : 7, l ? 1 : 2, l ? 14 : 18, 5);
  G.sea = (() => { const b = new Build(); b.as(102).sheet((u, v) => { const a = u * TAU, r = 1 + 1400 * Math.pow(v, 3.2); return V(Math.sin(a) * r, 0, Math.cos(a) * r); }, 120, 64); return b.done(); })();
  G.sky = (() => { const b = new Build(); b.as(101).sheet((u, v) => { const a = u * TAU, e = -.25 + v * (Math.PI / 2 + .25); return V(Math.sin(a) * Math.cos(e) * 1500, Math.sin(e) * 1500, Math.cos(a) * Math.cos(e) * 1500); }, 48, 24); return b.done(); })();
  // the town, which comes undone from the top down
  { const b = new Stones(), undo = (t0, top, k = .34) => { b.when = c => t0 + (top - c.y) * k + 3 * rnd(c.x * 1.7 + c.y * 3.1 + c.z); }; let n = 1; const pl = (x, z, ry = 0) => at(x, mound(x, z), z, ry);
    undo(17, 38, .45); b.tower(pl(1, -99, .12), 5, 25, n++); undo(24, 27); b.tower(pl(-13, -92, -.2), 5.4, 10, n++, 'wall'); undo(25, 34, .3); b.tower(pl(27, -100, .3), 4, 20, n++, 'wall');
    undo(22, 32, .5); { const M = pl(13, -98, .12); b.walls(M, 11, 11, -5, 10, n, {}); b.walls(M, 12, 12, 10, 10.8, n, { th: .9, bh: .8, bw: 2, plain: 1 }); for (let j = 0; j < 3; j++) for (let i = 0; i < 12; i++) b.piece(() => { b.as(103); b.part = n; b.lathe([[4.7, 10.8 + j * 1.2], [4.7, 12 + j * 1.2]], 2, M.clone().multiply(new THREE.Matrix4().makeRotationY(i / 12 * TAU)), 103); }); b.dome(M, 5.2, 14.2, n++); }
    const H = [[-6, -88, 6, 5, 5, .2], [4, -87, 5, 6, 6.5, -.1], [13, -86, 6, 5, 4.5, .15], [21, -90, 5, 7, 6, .5], [-20, -96, 5, 6, 4, .4], [33, -95, 6, 5, 4, -.3], [-8, -101, 6, 7, 7.5, 0], [21, -104, 6, 6, 7, .2], [8, -106, 7, 6, 8, 1.4], [-3, -92.5, 4.5, 5, 7.5, .1], [9.5, -91, 4.5, 4.5, 6.5, .3], [28, -89, 5, 5, 4.5, .9]]; H.forEach((h, i) => { undo(20 + 8 * rnd(i + 2) + (h[0] + 20) * .06, h[4] + 6, .4); b.house(pl(h[0], h[1], h[5]), h[2], h[3], h[4], n++); });
    b.when = () => 999; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, x = 10 + Math.sin(a) * 27 * (.9 + .25 * rnd(i)), z = -97 + Math.cos(a) * 15 * (.9 + .3 * rnd(i + 4)); b.crag(V(x, -2.5 + 2 * rnd(i + 8), z), 4 + 4 * rnd(i + 2), 3 + 4 * rnd(i + 6), i * 2.3, n + i); } G.town = b.finish(); }
  // the hill behind you: a church, a mill of a tower, a few roofs
  { const b = new Stones(), undo = (t0, top, k = .4) => { b.when = c => t0 + (top - c.y) * k + 2.5 * rnd(c.x * 1.7 + c.y * 3.1 + c.z); }; let n = 41; const pl = (x, z, ry = 0) => at(x, hill(x, z), z, Math.PI + ry);
    undo(12, 41, .28); b.tower(pl(-9, 110, .2), 5, 19, n++); undo(15, 27, .3); b.house(pl(-1, 111, .2), 8, 14, 7.5, n++, 3.6); undo(17, 20, .3); b.house(pl(9, 104, -.2), 5.5, 6, 4.5, n++); undo(15.5, 20, .3); b.house(pl(-20, 105, .5), 5.5, 6.5, 4.5, n++); undo(18, 18, .3); b.house(pl(40, 122, -.3), 6, 5.5, 5, n++); undo(16, 34, .3); b.tower(pl(47, 127, .2), 4.2, 10, n++, 'wall'); G.chapel = b.finish(); }
  { const b = new Build(); b.as(109).sheet((a, c) => { const x = -110 + 220 * a, z = 175 - 110 * c; return V(x, hill(x, z), z); }, l ? 60 : 100, l ? 34 : 56); b.sheet((a, c) => { const x = -26 + 74 * a, z = -72 - 46 * c; return V(x, mound(x, z), z); }, 40, 26); G.land = b.done(); }
  G.oak = tree(0, l ? .6 : 1); G.cypress = tree(1, l ? .6 : 1);
  // the boat: overlapping planks, a curled stem, and somebody sitting very still
  { const b = new Build(), LN = 3.6, sec = (u, v, o = 0) => { const t = u * 2 - 1, w = 1.28 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.6)), .62), d = 1.05 * (1 - .35 * t * t), a = (v - .5) * Math.PI * .98, sheer = .55 * t * t + (t < 0 ? .35 * t * t * t * t : 0); const st = 1 - .035 * (((Math.abs(v - .5) * 2) * 5) % 1); return V(Math.sin(a) * w * Math.pow(Math.abs(Math.cos(a)), -.12) * .97 * st - Math.sign(v - .5) * o * Math.abs(Math.sin(a)), -Math.pow(Math.abs(Math.cos(a)), .8) * d * st + sheer + .35 + o * Math.cos(a), t * LN); };
    b.as(1).sheet((u, v) => sec(u, v), 40, 40); for (let i = b.t.length - 41 * 41 * 2; i < b.t.length; i += 2) { const u = b.t[i], v = b.t[i + 1]; b.t[i] = u * 7; b.t[i + 1] = v * 5; } b.sheet((u, v) => sec(u, v, .07), 30, 16); for (const v of [.001, .999]) b.as(1).tube(Array.from({ length: 31 }, (_, i) => sec(i / 30, v)), .085, { seg: 6 });
    b.as(1).tube([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16].map(i => { const a = Math.max(0, i - 4) / 12 * 5.2, r = .34 * (1 - Math.max(0, i - 4) / 17); return i < 5 ? V(0, -.6 + i * .5, -LN + .1 - .28 * Math.sin(i / 4 * 1.2)) : V(0, 1.40 + r * Math.sin(a) + .0, -LN + .1 - .26 + .34 - r * Math.cos(a)); }), t => .11 * (1 - .5 * t), { seg: 7 }); b.as(1).tube([V(0, -.5, LN - .1), V(0, .4, LN + .02), V(0, 1.25, LN + .12)], .10, { seg: 7 });
    for (const z of [-1.7, .2, 1.9]) b.as(1).box(V(0, .22, z), V(2.0 - .18 * z * z, .09, .5), 1); for (let i = 0; i < 9; i++) { const u = .1 + i * .1; b.as(1).tube(Array.from({ length: 13 }, (_, j) => sec(u, .04 + j / 12 * .92, .11)), .045, { seg: 5 }); } G.boat = b.done(); }
  { const b = new Build(); b.sculpt(art, 'penelope', stand(art, 'penelope', 2.5), 108); G.sitter = b.done(); }
  { const b = new Build(); b.as(1).rod(V(0, 0, -.6), V(0, 0, 4.6), t => .055, { seg: 6 }); b.as(1).sheet((u, v) => V((u - .5) * .42 * (.6 + .4 * Math.sin(v * Math.PI)), 0, 4.4 + v * 1.5), 4, 6); G.oar = b.done(); }
  Object.assign(G, draughtsman(l ? .062 : .045)); { const b = new Stones(); for (const [x, y, z, r, h, k] of [[0, -2.5, 0, 2.3, 2.6, 1], [-2.2, -3.6, 1.2, 2.2, 1.9, 2.7], [2.1, -3.8, -.6, 2.4, 1.9, 4.4], [.5, -3.9, 2.4, 1.9, 1.7, 6.1]]) b.crag(V(x, y, z), r, h, k, 90 + k | 0); G.seat = b.done(); }
  // rain, as chalk strokes
  { const b = new Build(), n = l ? 160 : 320; b.kind = 35; for (let i = 0; i < n; i++) { b.part++; const o = b.count, w = .010 + .014 * rnd(i + 3); for (let j = 0; j < 2; j++) for (const s of [-1, 1]) b.v(V(rnd(i * 1.1 + 1), rnd(i * 1.7 + 2), rnd(i * 2.3 + 3)), V(0, -1, 0), j, s, w); b.i.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } G.rain = b.done(); }
  // a leaf, or a twig of one
  { const b = new Build(); b.as(107).tube([0, 1, 2, 3, 4, 5, 6].map(i => V(i * .16 - .5, .22 * Math.sin(i * .9), .16 * Math.cos(i * 1.1))), t => .13 * Math.sin(Math.min(1, t * .9 + .1) * Math.PI) + .008, { seg: 5 }); G.leaf = b.done(); }
  return G;
}
export function make(C, R, G) {
  const { U, u, hero } = C, S = { tau: TAUS, yaw: 0, rate: 1, x: 0, hush: 0, row: 0 }, D = V(), F = V(), Y = V(0, 1, 0), pal = [0, 1, 2, 3, 4].map(() => V());
  const uni = { uCurl: { value: bake() }, uTau: { value: TAUS } }, E = (x, y, z) => new THREE.Euler(x, y, z, 'YXZ');
  const skin = new Array(12).fill(0), kn = [0, 1, 2].map(() => new THREE.Vector4(0, 0, 0, 99)), kr = new THREE.Vector2(17, 1); R.add(G.sky, { kinds: [101], noShadow: 1, fog: 0, uniforms: { uSkin: { value: skin } } }, 1); const sea = R.add(G.sea, { kinds: [102], keyGain: .9, vobj: `{vec2 e=(modelMatrix*vec4(p,1.)).xz;float k=smoothstep(4.,40.,uTau)*1.3;float a_=e.x*.11+uTau*.7,b_=e.y*.13+e.x*.05-uTau*.9;k*=smoothstep(500.,60.,length(e));p.y+=k*(sin(a_)+.8*sin(b_));n=normalize(vec3(-k*(cos(a_)*.11+.04*cos(b_)),1.,-k*.104*cos(b_)));}`, vhead: 'uniform float uTau;', uniforms: uni }, 1);
  const swell = (x, z) => 1.3 * sm(4, 40, S.tau) * (Math.sin(x * .11 + S.tau * .7) + .8 * Math.sin(z * .13 + x * .05 - S.tau * .9));
  R.add(G.land, { kinds: [109] }, 0);
  // where every lock of water goes
  const L = []; const put = (x, y, z, yaw, roll, tilt, size, kind, start, life, off, o = {}) => (L.push({ x, y, z, yaw, roll, tilt, size, kind, start, life, off, seed: rnd(L.length * 3.3 + 2), ...o }), L[L.length - 1]), place = l => new THREE.Matrix4().makeTranslation(l.x, l.y, l.z).multiply(new THREE.Matrix4().makeRotationFromEuler(E(l.tilt, l.yaw, l.roll)));
  // the two great coils, one over the town and one over the hill
  const big = [put(-66, -3, -140, -.24, 0, 0, 138, 2, 1, 0, 50, { wide: .26, hang: .10, great: 1 }), put(80, -3, 146, Math.PI - .22, 0, 0, 112, 2, 3, 0, 32, { wide: .26, hang: .10, great: 1 })];
  // and the last two, which are for you: they come in from either side and close
  const last = [put(-60, -2, -62, -.10, 0, 0, 84, 2, 27.5, 0, 22, { wide: .24, hang: .10, last: 1 }), put(62, -2, -64, Math.PI + .12, 0, 0, 82, 2, 28.5, 0, 22, { wide: .24, hang: .10, last: 1 })];
  // petals behind the town
  for (let i = 0; i < 8; i++) { const a = mix(.10, 1.75, (i + .5) / 8), left = a > Math.PI / 2; put(40 + Math.cos(a) * 14, 0, -215 - 14 * (i % 2), (left ? Math.PI : 0) - .2, left ? Math.PI - a : a, 0, 130 + 60 * rnd(i + 3), 1, 1 + 6 * rnd(i + 8), 0, 9 + 4 * rnd(i + 5), { wide: .12, hang: .1 }); }
  // the rest go round and round, like everything in a whirlpool, so you always see them side on
  const ring = [[-40, 62, 24, .62], [58, 62, 32, .28], [57, 90, 44, .74], [113, 66, 20, .62], [124, 80, 30, .16], [150, 88, 26, .60], [186, 60, 14, .20], [204, 72, 24, .42], [222, 60, 34, .34], [229, 88, 44, .82], [294, 66, 20, .72], [305, 82, 30, .22]];
  ring.forEach(([az, r, size, off], i) => { const a = az * Math.PI / 180; put(Math.sin(a) * r, -1.2, -Math.cos(a) * r, -a - .28 - .2 * rnd(i + 4), 0, 0, size, 0, 0, 12, off, { wide: .5 + .4 * rnd(i + 33), hang: .2 }); });
  const fill = (geo, list, N, ly) => { const g = geometry(geo), aI = new Float32Array(list.length * 4), aJ = new Float32Array(list.length * 4); list.forEach((l, i) => { aI.set([l.start, l.life, l.off, l.seed], i * 4); aJ.set([l.size, l.kind, l.wide, l.hang], i * 4); });
    const aP = new THREE.InstancedBufferAttribute(new Float32Array(list.length), 1); g.setAttribute('aP', aP); list.forEach((l, i) => { l.aP = aP; l.i = i; l.t = 99; l.inv = place(l).invert(); });
    g.setAttribute('aI', new THREE.InstancedBufferAttribute(aI, 4)); g.setAttribute('aJ', new THREE.InstancedBufferAttribute(aJ, 4));
    return R.many(g, { kinds: [100], vhead: CURL_HEAD, vobj: CURL.replace('NSTR', (1 / (N - 1)).toFixed(4)), uniforms: uni }, list.length, (i, m) => m.copy(place(list[i])), ly); };
  fill(G.great, L.filter(l => l.great), 13, 0); const jaws = fill(G.great, last, 13, 1), fresh = Array.from({ length: 6 }, (_, i) => ({ x: 0, y: 0, z: 0, yaw: 0, roll: 0, tilt: 0, size: 1, kind: 0, wide: .50, hang: .2, start: -1e6, life: 1e9, off: 1, seed: rnd(i * 5.7 + 3) })); fill(G.wave, L.filter(l => !l.great && !l.last), C.Q.low ? 7 : 9, 1); const pool = fill(G.wave, fresh, C.Q.low ? 7 : 9, 1); pool.visible = false;
  // the pieces, and the coil that takes them
  const loose = (g, l, push, ride) => R.add(g, { kinds: [103, 104, 105], vhead: LOOSE_HEAD, vobj: LOOSE, uniforms: { ...uni, uKn: { value: kn }, uKr: { value: kr }, uPush: { value: push }, uCoilT: { value: new THREE.Vector4(l.start, l.off, l.wide, 0) }, uCoil: { value: place(l).multiply(new THREE.Matrix4().makeScale(l.size, l.size, l.size)) }, uRide: { value: ride } } }, 0);
  loose(G.town, big[0], V(.8, 0, .7), .72); loose(G.chapel, big[1], V(-.8, 0, -.7), .72);
  const grove = (g, list) => { const q = geometry(g), a = new Float32Array(list.length * 3); list.forEach((l, i) => a.set([l[2], 99, rnd(i * 1.7 + 3)], i * 3)); q.setAttribute('aT', new THREE.InstancedBufferAttribute(a, 3)); return R.many(q, { kinds: [106, 107], vhead: 'in vec4 aC; in vec3 aT; uniform float uTau;', vobj: TREE, uniforms: uni }, list.length, (i, m) => { const l = list[i]; m.compose(V(l[0], hill(l[0], l[1]) - .3, l[1]), new THREE.Quaternion().setFromEuler(E(0, (rnd(i + 5) - .5) * .5, 0)), V(1, 1, 1).multiplyScalar(l[3])); }, 0); };
  grove(G.oak, [[-32, 104, 2, 1.2], [-39, 110, 3, 1.0], [-28, 113, 2, 1.1], [16, 101, 4, .9], [22, 108, 3, 1.15], [27, 115, 4, 1.0], [-56, 118, 3, 1.2], [56, 124, 4, 1.2], [33, 121, 4, .9]]); grove(G.cypress, [[-14, 101, 2, 1.0], [-17.5, 100, 2.3, .85], [3, 101, 3, .95], [13, 111, 3, 1.1], [-25, 103, 2, 1.05], [36, 116, 4, 1.1], [51, 121, 4, .9]]);
  // whatever the wind has got hold of
  const air = 'uniform float uTau; uniform vec4 uAt;';
  const rain = R.add(G.rain, { kinds: [35], RIBBON: 1, noShadow: 1, ribbon: 1.1, fog: 0, uniforms: { ...uni, uAt: { value: new THREE.Vector4() } }, vhead: air, vobj: `{float a=p.x*6.28318+uTau*.42*(.7+.6*p.z),r=9.+70.*sqrt(p.z),y=mod(p.y*64.-uTau*(30.+14.*p.x),64.)-6.;vec3 T=normalize(vec3(cos(a)*.55,-1.,sin(a)*.55));float on=smoothstep(10.+16.*p.x,16.+16.*p.x,uTau);p=vec3(sin(a)*r,y,-cos(a)*r)+T*uv.x*(3.5+3.*fract(p.x*7.))+uAt.xyz;n=T;k.z*=on;}` }, 1), wet = rain.material.uniforms.uAt.value;
  const nl = C.Q.low ? 14 : 26, lg = geometry(G.leaf), la = new Float32Array(nl * 3); for (let i = 0; i < nl * 3; i++) la[i] = rnd(i * 1.31 + 4); lg.setAttribute('aT', new THREE.InstancedBufferAttribute(la, 3));
  R.many(lg, { kinds: [107], noShadow: 1, uniforms: { ...uni, uAt: { value: wet } }, vhead: air + 'in vec3 aT;', vobj: `{float a=aT.x*6.28318+uTau*(.22+.22*aT.y),r=17.+34.*aT.z,y=2.+15.*aT.y+2.*sin(uTau*.8+aT.x*20.);float t=uTau*(1.+2.*aT.x)+aT.z*9.,c=cos(t),s=sin(t),c2=cos(t*.7),s2=sin(t*.7);mat3 m=mat3(c,s,0.,-s,c,0.,0.,0.,1.)*mat3(1.,0.,0.,0.,c2,s2,0.,-s2,c2);float on=smoothstep(8.+12.*aT.y,12.+12.*aT.y,uTau);p=m*p*(.45+.35*aT.y)*on+vec3(sin(a)*r,y,-cos(a)*r)+uAt.xyz;n=m*n;}` }, nl, (i, m) => m.identity(), 1);
  const man = new THREE.Group(); R.scene.add(man); { const o = { kinds: [1, 21, 105, 108], me: 0 }; R.add(G.man, o, 0, man); const arm = R.add(G.arm, o, 0, man); arm.position.set(.40, 1.12, .12); man.arm = arm; man.scale.setScalar(1.45); R.add(G.seat, o, 0, man).position.set(0, -.1, .1); }
  const boat = new THREE.Group(); R.scene.add(boat); R.add(G.boat, { kinds: [1], me: 0 }, 0, boat); const sit = R.add(G.sitter, { kinds: [108], me: 0 }, 0, boat); sit.position.set(0, .1, 1.35); sit.rotation.y = Math.PI; const oar = R.add(G.oar, { kinds: [1], me: 0 }, 0, boat); oar.position.set(.3, .95, 3.0); let side = 1, still_ = 0, bt = 0, idle = 0, base = 0, gone = 0, pitch = 0, crash = 0, chalk = 0; const WHITE = rgb(0xfff8e6), P = V();
  // left to itself it looks at the storm, lingers at the still point, watches the town come back, and goes round again
  const PATH = [[0, 0], [12, 0], [17, .5], [24, .5], [29, 1], [43, 1], [48.5, 1.5], [68, 1.5], [72, 2], [74, 2]], tour = t => { t %= 74; for (let i = 1; i < PATH.length; i++) if (t < PATH[i][0]) { const [a, p] = PATH[i - 1], [b, q] = PATH[i]; return mix(p, q, sm(a, b, t)) * Math.PI; } return 0; };
  // forward, a wave breaks and hisses away. Backward, the hiss gathers and stops dead. At the still point there's only chalk.
  const noise = (dt, t) => { const s = C.sound, on = s && s.c && s.on, w = Math.floor(S.tau / 2.6); if (w !== crash) { const back = w < crash; crash = w; const big = sm(4, 34, S.tau); if (on && big > .05) { const n = s.c.currentTime + .02, L = 2.3 + rnd(w + 90), v = (.05 + .13 * big) * (.6 + .6 * rnd(w + 40)); s.hiss(n, L, v, back ? 240 : 900, 'lowpass', .7, back ? L * .94 : .12, back ? 900 : 180); s.hiss(n, L * .8, v * .35, back ? 1200 : 2600, 'bandpass', .8, back ? L * .76 : .08, back ? 2600 : 900); if (S.tau > 16) for (let i = 0; i < 5; i++) s.drum(n + (back ? 1.4 - i * i * .05 : i * i * .09) + rnd(w + i) * .1, .07 + .06 * rnd(i + w), 60 + 50 * rnd(i * 3 + w)); } }
    chalk -= dt; if (on && S.hush > .4 && chalk < 0) { chalk = 1.1 + rnd(t) * 1.4; s.scratch(16 + 20 * rnd(t + 1)); } };
  // ---- what they do if you touch them. None of it lasts, and none of it minds which way time is going
  const snd = f => { const s = C.sound; if (s && s.c && s.on) f(s, s.c.currentTime + .01); }, ZERO = new THREE.Matrix4().makeScale(0, 0, 0), eddy = [0, 1].map(() => ({ t: 99, a: 0 })), SUNS = [[0, 0], [-.22, .13], [.26, .20], [-.10, .25]], WHERE = [V(5, 13, -97), V(-6, 24, 110)], Q = V(), M4 = new THREE.Matrix4(); let nf = 0, jolt = 0, jt = 99, sun = 0, sunT = 99, busy = 0;
  const town = [{ r: 17, ok: () => S.tau < 29 }, { r: 15, ok: () => S.tau < 21 }];
  // a wall
  const knock = (p, big) => { const o = kn.reduce((a, b) => b.w > a.w ? b : a); if (o.w > 2.6) { o.set(p.x, p.y, p.z, 0); kr.set(17, C.calm ? .4 : 1); snd((s, w) => { for (let i = 0; i < 9; i++) { s.drum(w + i * .045 + .03 * rnd(i), .10 * (1 - i / 12), 70 + 60 * rnd(i + 5)); s.drum(w + 1.95 + i * .055, .05 + .008 * i, 80 + 50 * rnd(i + 9)); } s.hiss(w, .7, .10, 900, 'lowpass', .7, .02, 240); s.hiss(w + 1.3, .9, .08, 240, 'lowpass', .7, .8, 900); }); } C.sound.toll(big); };
  // a wave: it pulls out straight, and springs back
  const pull = l => { if (l.t < 1.4) return; if (l.kind === 1) { for (const o of L) if (o.kind === 1) o.t = -.055 * Math.abs(o.i - l.i); } else l.t = 0; snd((s, w) => { s.hiss(w, .8, .13, 240, 'lowpass', .7, .22, 1500); s.hiss(w + .5, 1.6, .10, 1300, 'lowpass', .7, .1, 200); }); };
  const which = p => { let b = null, m = 1e9; for (const l of L) { if (S.tau < l.start + 1) continue; Q.copy(p).applyMatrix4(l.inv).divideScalar(l.size); const k = l.kind, x = (Q.x - (k ? .45 : 0)) / (k ? 1.3 : 1.05), y = (Q.y - (k ? .7 : .45)) / (k ? 1.25 : .85), z = Q.z / (l.wide * 1.35 + .12), e = Math.max(Math.abs(x), Math.abs(y), Math.abs(z)); if (e < 1 && e * l.size < m) { m = e * l.size; b = l; } } return b; };
  // the water: up comes a new one
  const spring = (x, z, size, dir) => { const l = fresh[nf++ % 6]; if (l.t < .4) return; l.t = 0; l.x = x; l.z = z; l.size = size; l.yaw = -S.yaw + (dir > 0 ? .30 : Math.PI - .30); l.back = S.rate < -.05; l.len = C.calm ? 4 : 3.1; };
  const splash = k => snd((s, w) => { s.hiss(w, .5 * k, .11, 500, 'lowpass', .7, .06, 1700); s.hiss(w + .45 * k, 1.5 * k, .12 * k, 1500, 'lowpass', .7, .08, 220); });
  const touched = dt => {
    for (const o of kn) if (o.w < 90) { o.w += dt * (C.calm ? .7 : 1); if (o.w > 3.6) o.w = 99; }
    for (const l of L) { if (l.t > 90) continue; l.t += dt * (C.calm ? .6 : 1); const t = l.t, e = t < 0 ? 0 : t < .5 ? sm(0, .42, t) : Math.exp(-2 * (t - .5)) * (C.calm ? 1 : Math.cos(5 * (t - .5))); if (t > 4) l.t = 99; l.aP.array[l.i] = l.t > 90 ? 0 : e; l.aP.needsUpdate = true; }
    let any = false; fresh.forEach((l, i) => { if (l.t < 90) { l.t += dt; const f = l.t / l.len; if (f >= 1) { l.t = 99; pool.setMatrixAt(i, ZERO); } else { any = true; const ph = l.back ? 1 - f : f; l.y = sea.position.y + swell(l.x, l.z) - .03 * l.size; pool.geometry.attributes.aI.array[i * 4 + 2] = 1 + .02 + .95 * Math.pow(ph, .8); pool.geometry.attributes.aJ.array[i * 4] = l.size * sm(0, .12, f) * sm(1, .9, f); pool.setMatrixAt(i, place1(l)); } } else pool.setMatrixAt(i, ZERO); }); if (any || pool.visible) { pool.visible = any; pool.instanceMatrix.needsUpdate = pool.geometry.attributes.aI.needsUpdate = pool.geometry.attributes.aJ.needsUpdate = true; }
    eddy.forEach((o, i) => { if (o.t > 90) return; o.t += dt; const t = o.t; skin[i * 4 + 2] = t > 7 ? 0 : o.a * (1 - Math.exp(-t * (C.calm ? 1.2 : 3.2))) * (1 - sm(1.4, 7, t)); if (t > 7) o.t = 99; });
    // he rubs it out, thinks, and does it again somewhere else
    if (sunT < 90) { sunT += dt; if (sunT > .95 && busy === 1) { busy = 2; sun = (sun + 1) % SUNS.length; [skin[9], skin[10]] = SUNS[sun]; C.sound.scratch(34); } skin[11] = sunT < .95 ? 1 - sm(0, .85, sunT) : sm(1.25, 2.6, sunT); if (sunT > 2.7) { sunT = 99; skin[11] = 1; busy = 0; } }
    jt += dt; jolt = jt > 5 ? 0 : Math.exp(-jt * 1.1) * Math.sin(jt * 4.4) * Math.min(1, jt * 8); };
  const place1 = l => M4.makeRotationY(l.yaw).setPosition(l.x, l.y, l.z);
  const things = [
    { p: () => Q.copy(boat.position).setY(boat.position.y + .7), r: 2.7, quiet: 1, f() { if (jt < .8) return; jt = 0; const c = Math.cos(S.yaw), s = Math.sin(S.yaw); for (const e of [-1, 1]) spring(S.x + c * e * 2.6 - s * .6, s * e * 2.6 + c * .6, C.calm ? 1.9 : 3, e); splash(.7); snd((q, w) => { q.drum(w, .12, 120); q.drum(w + .16, .07, 150); }); } },
    { p: () => Q.copy(man.position).setY(man.position.y + 1.1), r: 4.2, quiet: 1, f() { if (sunT < 90 || !man.visible) return; busy = 1; if (S.hush > .25) { sunT = 0; C.sound.rub(); C.voice.once('delugesun', "That sun was in the wrong place.", "the man on the rock"); } else { sunT = 1.3; busy = 2; C.sound.scratch(30); } } },
    ...town.map((o, i) => ({ p: WHERE[i], r: () => o.ok() ? o.r : 0, quiet: 1, f(h) { knock(h.z && h.p.distanceTo(WHERE[i]) < 45 ? h.p : WHERE[i], i ? 57 : 50); } }))];
  const seen = things.slice(0, 1), shown = () => { seen.length = 0; seen.push(things[0]); if (man.visible) seen.push(things[1]); if (town[0].ok()) seen.push(things[2]); if (town[1].ok()) seen.push(things[3]); return seen; };
  const poke = h => { const p = h.p, lvl = sea.position.y;
    if (h.sky) { const o = eddy.reduce((a, b) => b.t > a.t ? b : a), i = eddy.indexOf(o) * 4; if (o.t < 90) return true; o.t = 0; skin[i] = Math.atan2(h.d.x, -h.d.z); skin[i + 1] = Math.asin(clamp(h.d.y, -1, 1)); skin[i + 3] = 8; o.a = (h.x < 0 ? 1 : -1) * (C.calm ? 2 : 5); C.sound.gust(2.6); return true; }
    const l = which(p); if (l && p.y > lvl + 1.5) { pull(l); return true; }
    for (let i = 0; i < 2; i++) if (p.y > lvl + 1 && Math.abs(p.x - WHERE[i].x) < 50 && Math.abs(p.z - WHERE[i].z) < 30) { if (town[i].ok()) knock(p, i ? 57 : 50); else C.sound.toll(i ? 57 : 50); return true; }
    const d = Math.hypot(p.x - S.x, p.z); if (d > 150) { if (l) pull(l); else C.touch.ring(p, 40); return true; } C.touch.ring(p, clamp(d * .28, 3, 22)); spring(p.x, p.z, clamp(d * .36, 4.5, 26), h.x < 0 ? 1 : -1); splash(1); if (d < 12 && jt > 2) jt = .4; return true; };

  return { own: true, hand: () => true, press: 'row', show: 75, state: S, touch: shown, poke,
    enter() { Object.assign(S, { tau: TAUS, yaw: 0, rate: 1, x: 0, hush: 0, row: 0 }); skin.fill(0); skin[3] = skin[7] = 8; skin[11] = 1; sun = busy = jolt = 0; sunT = jt = 99; for (const o of kn) o.w = 99; for (const o of eddy) o.t = 99; for (const l of L) { l.t = 99; l.aP.array[l.i] = 0; l.aP.needsUpdate = true; } fresh.forEach((l, i) => { l.t = 99; pool.setMatrixAt(i, ZERO); }); pool.visible = false; S.cam = still_ = pitch = idle = base = gone = crash = chalk = 0; side = 1; U.uAmb.value = .16; U.uAmbC.value.set(.9, .95, 1); u.uFogC.value.set(.60, .57, .48); u.uFog.value = .0016; u.uSky.value.set(.5, 1, 0); u.uQuiet.value = 1; u.uWob.value = 1.8; u.uBold.value = 2.2; U.uSoft.value = .5; u.uPig.value = .6; },
    step(dt, h, t, s) {
      // turning is heavy near the still point, and if you let go it settles there
      // anyone waiting at the still point is left alone there
      const wait = !idle && S.hush > .3, au = s.auto > .5 && !wait; if (au) { if (!idle) { const a = ((S.yaw % TAU) + TAU) % TAU, q = Math.round(a / (Math.PI / 2)); base = S.yaw - a + (q === 4 ? TAU : 0); idle = [.01, 17, 29, 48.5, .01][q]; } idle += dt; S.yaw += (base + tour(idle) + Math.floor(idle / 74) * TAU - S.yaw) * (1 - Math.exp(-dt * 1.6)); }
      else { if (!wait) idle = 0; const q = Math.round(S.yaw / (Math.PI / 2)) * Math.PI / 2, near = Math.abs(q - S.yaw) < .34 ? 1 - sm(.15, .5, Math.abs(s.x)) : 0; S.yaw += dt * (s.x * (C.calm ? .6 : 1) * (.45 + .55 * Math.abs(Math.cos(S.yaw))) + (q - S.yaw) * near); }
      // however you turn, in the end the water wins
      const late = 1 + Math.max(0, t - 60) / 25; pitch += ((au ? 0 : -s.y) - pitch) * (1 - Math.exp(-dt * 2)); const c = Math.cos(S.yaw), k = sm(.10, .55, Math.abs(c)) * Math.sign(c); S.row += ((s.held && !au ? 1 : 0) - S.row) * Math.min(1, dt * 2.5); S.rate = k * (1 + 1.3 * S.row) * (C.calm ? .8 : 1) * (k > 0 ? late : 1 / late); S.tau += dt * S.rate; R.rate = Math.abs(k); uni.uTau.value = S.tau; h.speed = 30 * Math.abs(k) * sm(0, 30, S.tau);
      // nothing moves but you
      S.hush = Math.max(0, Math.min(1, S.hush + dt * (k === 0 ? .5 : -1.2))); const T = U.uRoomT.value, lvl = mix(-1.5, 5, sm(12, 46, S.tau)); T.x = S.tau; T.y = lvl; T.z = sm(0, 1, S.hush); sea.position.y = lvl; jaws.visible = S.tau > 28;
      F.set(Math.sin(S.yaw), 0, -Math.cos(S.yaw)); side = F.x < 0 ? -1 : 1; const still = 1 - Math.abs(k); S.x += (F.x * still * still * (au && idle < 45 ? 1.2 : 1.75 + 6 * S.row) - S.x * .35 * Math.abs(k)) * dt; bt += dt * (.25 + Math.abs(k) + S.row);
      boat.position.set(S.x, lvl + swell(S.x, 0) * .9 + .1, 0); { const r = C.calm ? .4 : 1; boat.rotation.set(.05 * r * Math.sin(S.tau * .9) + .10 * r * jolt, -S.yaw, .06 * r * Math.sin(S.tau * .7) + .42 * r * jolt, 'YXZ'); sit.rotation.z = .30 * r * jolt; } oar.rotation.set(.32, .3 * Math.sin(bt * 1.7), 0); h.p.copy(boat.position); h.f.copy(F); U.uRoomU.value.z = F.x; U.uRoomU.value.w = F.z; wet.set(S.x, lvl, 0, 0);
      man.position.set(side * 31, lvl + 3.6, 0); man.rotation.y = Math.PI + side * .38; man.visible = Math.abs(F.x) > .35; const d = S.hush * (1 - Math.abs(k)); { const q = busy ? 1.6 : 0; man.arm.rotation.set(.05 * d * Math.sin(t * 5.2) + .07 * q * Math.sin(t * 19), .10 * d * Math.sin(t * 2.1) + .05 * d * Math.sin(t * 7) + .16 * q * Math.sin(t * 13), 0); }
      const cb = Math.cos(S.cam), sb = Math.sin(S.cam); R.light(0, D.set(-150 * cb - 150 * sb, 200, 150 * cb - 150 * sb), [1, .97, .9], 4.2, 420, 0); const w = .5 - .5 * cb; for (let i = 0; i < 5; i++) u.uPal.value[i].lerpVectors(BLACK[i], RED[i], sm(.12, .88, w)); u.uFogC.value.lerpVectors(BLACK[5], RED[5], sm(.12, .88, w)); // before the first stroke there was only paper
      { const a = sm(3, -5, S.tau), b = sm(-4, -10, S.tau); if (a > 0) { for (let i = 1; i < 5; i++) u.uPal.value[i].lerp(WHITE, a); u.uPal.value[0].lerp(WHITE, b * .93); u.uFogC.value.lerp(WHITE, a); } u.uPig.value = .6 * (1 - a); }
      if (!gone) { if (S.tau > 47) { gone = 1; C.go(null, { x: .5, y: .66 }); } else if (S.tau < -11) { gone = 1; C.go(null, { x: .5, y: .5 }); } else if (S.hush > .5 && !busy && man.visible && Math.abs(man.position.x - S.x) < 9.5 && !(au && idle < 45)) { gone = 1; P.set(0, .9, 1.05).applyMatrix4(man.matrixWorld).project(C.cam); C.go(null, { x: clamp(P.x * .5 + .5), y: clamp(P.y * .5 + .5) }); } }
      still_ = k === 0 ? still_ + dt : 0; if (still_ > 2.6) C.voice.once('deluge', "Stay just like that. I haven't finished the water.", "the man on the rock");
      touched(dt); noise(dt, t); R.light(1, D.copy(boat.position).add(V(0, 14, 10)), [1, .95, .85], .5, 20, 0); },
    view(cam, dt, t, snap) {
      const cy = S.cam = snap ? S.yaw : S.cam + (S.yaw - S.cam) * (1 - Math.exp(-dt * (C.calm ? 1.8 : 3))); const tall = cam.aspect < 1, fx = Math.sin(cy), fz = -Math.cos(cy), o = tall ? 1.6 : 3.2, sx = -fz * o, sz = fx * o, b = boat.position;
      cam.position.set(b.x - fx * 15 + sx, b.y + 4.6, b.z - fz * 15 + sz); cam.up.set(0, 1, 0); cam.fov = mix(tall ? 74 : 56, tall ? 60 : 43, U.uRoomT.value.z); cam.lookAt(b.x + fx * 30 + sx, b.y + mix(tall ? 14 : 9.5, 6.5, U.uRoomT.value.z) + pitch * 14, b.z + fz * 30 + sz);
      U.uRoomT.value.w = Math.atan2(man.position.x - cam.position.x, cam.position.z - man.position.z); },
    shadow: () => { const k = Math.cos(S.yaw); return { at: D.set(0, 20, k > 0 ? -90 : 100).clone(), fov: 60, near: 40, far: 800 }; } };
}
