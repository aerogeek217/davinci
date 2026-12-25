// Storm in a teacup. You're the spoon.
// There's weather in the tea, and people, and they've been here for centuries.
import * as THREE from '../lib/three.module.js';
import { Build as Base, V, rnd, curve } from '../build.js';
import { at, mat } from '../kit.js';
export const info = { lights: 3, sun: 'day' };
const PI = Math.PI, TAU = PI * 2, E = (x, y, z) => new THREE.Euler(x, y, z), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
// a sheet should remember what it's made of, like everything else
class Build extends Base { sheet(f, nu, nv, o) { return super.sheet(f, nu, nv, { billow: () => this.z, ...o }); } }
export const print = [0x14161f, 0x4b4350, 0xa5876c, 0xe9d6b2, 0xfffaec];
export const band = { bpm: 66, lute: .9, organ: .25, sparse: .5, wet: .45 };
export const says = [["Handle, Rim, Leaves. Spoon, gale eight. Milk later. Good.", "the shipping forecast"], ["Handle, Rim, Leaves. Spoon again. Moderate, occasionally biscuit.", "the shipping forecast"]];

// ---- the cup. y = 0 is the top of the tea, and the tea is 86 across from the middle
const L = 92, SIZE = 2048, WALL = [[0, -62], [26, -61], [48, -54], [66, -39], [78.5, -18], [86, 0], [92.5, 18], [99, 34], [105, 45]];
const flute = (a, y) => 1 + .009 * Math.cos(16 * a) * clamp((y + 56) / 50);
const along = pts => { const c = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1], 0)), false, 'centripetal').getSpacedPoints(120); return v => { const f = clamp(v) * 120, i = Math.min(119, Math.floor(f)); return [mix(c[i].x, c[i + 1].x, f - i), mix(c[i].y, c[i + 1].y, f - i)]; }; };
const wallR = (() => { const f = along(WALL), T = []; for (let i = 0; i <= 600; i++) T.push(f(i / 600)); return y => { let a = 0, b = 600; while (b - a > 1) { const m = (a + b) >> 1; if (T[m][1] < y) a = m; else b = m; } return mix(T[a][0], T[b][0], clamp((y - T[a][1]) / (T[b][1] - T[a][1] + 1e-6))); }; })();
export const shore = (a, y = 0) => wallR(y) * flute(a, y);
// the house with your window in it: which way round the cup, how high, and where the window is in the room
const HA = -25 * PI / 180, HP = V(86.5 * Math.cos(HA), 15.2, 86.5 * Math.sin(HA)), WIN = { x: -220, y: 480, z: -640, w: 280, h: 420 }, TURN = HA - PI / 2;

export function geo(art, Q) {
  const G = {}, q = Q.low ? .6 : 1, N = n => Math.round(n * q);
  { const b = new Build(), inn = along(WALL), out = along([[105, 45], [106.4, 46.6], [108.6, 45.6], [103, 34], [96.4, 18], [89.8, 0], [82.6, -18], [70.4, -41], [51, -58], [37, -63.5]]);
    const wall = (f, z, nv) => { b.z = z; b.as(210).sheet((u, v) => { const a = u * TAU, [r, y] = f(v), R = r * flute(a, y); return V(Math.cos(a) * R, y, Math.sin(a) * R); }, N(240), nv); };
    wall(inn, 2, N(46)); wall(out, 1, N(50)); b.lathe([[36, -62], [38, -66], [37, -71], [35.5, -72.5], [32, -72.5], [31, -66]], N(96), null, 210);
    b.z = 4; const HAx = .24, h = curve([[98, 27], [112, 37], [131, 40], [147, 30], [151, 12], [143, -8], [126, -22], [106, -27], [84, -26]].map(p => V(p[0] * Math.cos(HAx), p[1], p[0] * Math.sin(HAx))), N(70)); b.as(210).tube(h, t => 3.1 + 2.6 * Math.pow(Math.abs(t - .5) * 2, 3) + 1.1 * Math.exp(-Math.pow((t - .16) * 14, 2)), { seg: N(18), flat: 1.35 });
    b.as(210).tube(curve([[118, 40], [124, 47], [133, 49], [139, 45], [135, 41]].map(p => V(p[0] * Math.cos(HAx), p[1], p[0] * Math.sin(HAx))), 24), t => 2.8 * (1 - .6 * t), { seg: 10 });
    G.cup = b.done(); }
  { const b = new Build(), top = along([[0, -70], [30, -70], [40, -70.4], [44, -68], [47, -70.6], [70, -69], [100, -63], [130, -55], [152, -50.4], [155, -50.6], [153.6, -53], [128, -59.5], [92, -68], [74, -73], [66, -76.5], [58, -76.5], [54, -72.5], [0, -73]]); b.z = 3;
    b.as(210).sheet((u, v) => { const a = u * TAU, [r, y] = top(v), k = 1 + .012 * Math.cos(16 * a) * smooth(70, 130, r); return V(Math.cos(a) * r * k, y + .9 * Math.cos(16 * a) * smooth(80, 140, r), Math.sin(a) * r * k); }, N(240), N(84)); G.saucer = b.done(); }
  // the spoon stands along y, bowl round the middle, handle up
  { const b = new Build(), wid = s => s < 34 ? 23.5 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(s + 4) / 38, 2.3)), .5) : 0, arm = s => 3.3 + 8.5 * Math.pow(smooth(170, 292, s), 1.5) + 3.5 * Math.exp(-Math.pow((s - 40) / 12, 2)) - 1.0 * Math.exp(-Math.pow((s - 262) / 9, 2));
    const cross = (s, f) => { const e = s > 296 ? Math.sqrt(Math.max(0, 1 - Math.pow((s - 296) / 10, 2))) : 1, w = Math.max(wid(s), s > 24 ? arm(s) * e * smooth(18, 34, s) : 0) + .02, d = 11 * Math.pow(clamp(1 - Math.pow((s + 4) / 36, 2)), .7) * (s < 32 ? 1 : 0), th = (1.3 + 1.6 * smooth(20, 50, s) - .9 * smooth(170, 280, s)) * e, sn = Math.sin(f), z0 = 9 * smooth(24, 80, s) - 13 * Math.pow(smooth(120, 306, s), 1.6) + 7 * smooth(240, 306, s); return V(w * Math.cos(f) * (Math.abs(sn) > .999 ? 1 : 1), s, z0 + (sn < 0 ? (d + th) * sn : (-d + th * .8) * sn)); };
    b.as(212).sheet((u, v) => { const s = v < .42 ? -42 + 80 * (.5 - .5 * Math.cos(v / .42 * PI)) : 38 + 268 * (v - .42) / .58; return cross(clamp(s, -41.9, 305.9), -u * TAU); }, N(64), N(150)); G.spoon = b.done(); }
  // table, wall and the window you look out of
  { const b = new Build(); b.z = 1; b.as(218).sheet((u, v) => V((u - .5) * 3600, -77, 1300 - v * 1940), 24, 24); G.room = b.done(); }
  { const b = new Build(); b.z = 2; const w = WIN, x0 = w.x - w.w, x1 = w.x + w.w, y0 = w.y - w.h, y1 = w.y + w.h, flat = (a, c, e, d) => b.as(218).sheet((u, v) => V(mix(a, c, u), mix(e, d, v), w.z), 8, 8); flat(-3200, x0, -900, 2600); flat(x1, 3200, -900, 2600); flat(x0, x1, -900, y0); flat(x0, x1, y1, 2600);
    b.z = 3; const rec = (A, B, C, D) => b.as(218).sheet((u, v) => A.clone().lerp(B, u).lerp(D.clone().lerp(C, u), v), 4, 4), zf = w.z, zb = w.z - 120; rec(V(x0, y0, zf), V(x0, y1, zf), V(x0, y1, zb), V(x0, y0, zb)); rec(V(x1, y0, zf), V(x1, y0, zb), V(x1, y1, zb), V(x1, y1, zf)); rec(V(x0, y1, zf), V(x1, y1, zf), V(x1, y1, zb), V(x0, y1, zb)); rec(V(x0, y0, zf), V(x0, y0, zb), V(x1, y0, zb), V(x1, y0, zf));
    b.z = 4; const bar = (x, y, sx, sy, d = 22) => b.box(V(x, y, zb + 14), V(sx, sy, d), 218); for (const s of [-1, 1]) { bar(w.x + s * (w.w - 13), w.y, 26, w.h * 2, 34); bar(w.x, w.y + s * (w.h - 13), w.w * 2, 26, 34); } bar(w.x, w.y, 30, w.h * 2, 40); for (const k of [-1, 1]) bar(w.x, w.y + k * w.h / 3, w.w * 2, 11, 16); for (const s of [-1, 1]) bar(w.x + s * w.w / 2, w.y, 9, w.h * 2, 14);
    b.box(V(w.x, y0 - 12, w.z + 26), V(w.w * 2 + 90, 24, 92), 218); G.wall = b.done(); }
  // the other window, off to the left. Only its light gets into the picture
  { const b = new Build(), O = V(-900, 583, 420), X = V(-.36, 0, .93).normalize(), Y = V(0, 1, 0), bar = (u, v, w, h) => { const c = O.clone().addScaledVector(X, u).addScaledVector(Y, v); const m = new THREE.Matrix4().makeBasis(X, Y, V().crossVectors(X, Y)).setPosition(c); b.geo(new THREE.BoxGeometry(w, h, 20), m, 0); };
    bar(-2400, 0, 4000, 5000); bar(2400, 0, 4000, 5000); bar(0, 1450, 1000, 2000); bar(0, -1450, 1000, 2000); for (const u of [-200, 200]) bar(u, 0, 26, 1000); for (const v of [-230, 230]) bar(0, v, 1000, 20); G.gobo = b.done(); }
  { const b = new Build(), n = N(170); b.as(211).sheet((u, v) => V(u * 2 - 1, 0, 1 - v * 2), n, n); G.tea = b.done(); }
  return G;
}

// ---- the tea. Whirls ride on the stream they make between them, so two eddies really do fight
export class Tea {
  constructor(n) { this.n = n; const m = n * n; for (const k of ['w', 'w2', 'psi', 'u', 'v', 'eta', 'vel', 'fx', 'fz']) this[k] = new Float32Array(m); this.out = new Float32Array(m * 4); this.h = 2 * L / (n - 1); this.sea = new Uint8Array(m); this.cells = []; this.pushes = []; this.energy = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = -L + i * this.h, z = -L + j * this.h; if (Math.hypot(x, z) < shore(Math.atan2(z, x)) - .4) { this.sea[j * n + i] = 1; this.cells.push(j * n + i); } } this.red = this.cells.filter(c => (c % n + (c / n | 0)) % 2 === 0); this.black = this.cells.filter(c => (c % n + (c / n | 0)) % 2 === 1); }
  clear() { for (const k of ['w', 'w2', 'psi', 'u', 'v', 'eta', 'vel']) this[k].fill(0); this.energy = 0; }
  push(x, z, vx, vz, r, k) { this.pushes.push([x, z, vx, vz, r, k]); }
  // drop something in: the surface jumps by a at (x, z)
  drop(x, z, a, r) { const { n, h, vel } = this; for (const c of this.cells) { const dx = -L + (c % n) * h - x, dz = -L + (c / n | 0) * h - z, d = (dx * dx + dz * dz) / (r * r); if (d < 9) vel[c] += a * (1 - d) * Math.exp(-d); } }
  // a whirl of its own, strength g
  spin(x, z, g, r) { const { n, h, w } = this; for (const c of this.cells) { const dx = -L + (c % n) * h - x, dz = -L + (c / n | 0) * h - z, d = (dx * dx + dz * dz) / (r * r); if (d < 9) w[c] += g * Math.exp(-d); } }
  step(dt) {
    const { n, h, w, w2, psi, u, v, eta, vel, fx, fz, cells, sea } = this;
    for (const [px, pz, vx, vz, r, k] of this.pushes) { const i0 = Math.max(1, Math.floor((px - 2.4 * r + L) / h)), i1 = Math.min(n - 2, Math.ceil((px + 2.4 * r + L) / h)), j0 = Math.max(1, Math.floor((pz - 2.4 * r + L) / h)), j1 = Math.min(n - 2, Math.ceil((pz + 2.4 * r + L) / h));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = j * n + i, dx = -L + i * h - px, dz = -L + j * h - pz, g = k * Math.exp(-(dx * dx + dz * dz) / (r * r)); fx[c] = g * (vx - u[c]); fz[c] = g * (vz - v[c]); if (sea[c]) vel[c] += dt * g * (vx * dx + vz * dz) / r * .9; }
      for (let j = j0 + 1; j < j1; j++) for (let i = i0 + 1; i < i1; i++) { const c = j * n + i; if (sea[c]) w[c] += dt * (fx[c + n] - fx[c - n] - fz[c + 1] + fz[c - 1]) / (2 * h); } for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) fx[j * n + i] = fz[j * n + i] = 0; }
    this.pushes.length = 0; const hh = h * h;
    for (let k = 0; k < 9; k++) for (const list of [this.red, this.black]) for (let q = 0; q < list.length; q++) { const c = list[q]; psi[c] += 1.72 * ((psi[c - 1] + psi[c + 1] + psi[c - n] + psi[c + n] - hh * w[c]) * .25 - psi[c]); }
    let en = 0; for (let q = 0; q < cells.length; q++) { const c = cells[q]; u[c] = (psi[c + n] - psi[c - n]) / (2 * h); v[c] = -(psi[c + 1] - psi[c - 1]) / (2 * h); en += u[c] * u[c] + v[c] * v[c]; } this.energy = Math.sqrt(en / cells.length);
    // carry the whirls along, with a cubic so they keep their edges
    const fade = Math.exp(-dt * .045), W = [0, 0, 0, 0], Z = [0, 0, 0, 0], cu = (t, o) => { const t2 = t * t, t3 = t2 * t; o[0] = -.5 * t + t2 - .5 * t3; o[1] = 1 - 2.5 * t2 + 1.5 * t3; o[2] = .5 * t + 2 * t2 - 1.5 * t3; o[3] = -.5 * t2 + .5 * t3; };
    for (let q = 0; q < cells.length; q++) { const c = cells[q], i = c % n, j = (c / n) | 0; let x = i - dt * u[c] / h, z = j - dt * v[c] / h; x = clamp(x, 1.001, n - 3.001); z = clamp(z, 1.001, n - 3.001); const xi = x | 0, zi = z | 0; cu(x - xi, W); cu(z - zi, Z); let s = 0, lo = 1e9, hi = -1e9; for (let b = 0; b < 4; b++) { const o = (zi + b - 1) * n + xi - 1; for (let a = 0; a < 4; a++) { const f = w[o + a]; s += W[a] * Z[b] * f; if (a > 0 && a < 3 && b > 0 && b < 3) { if (f < lo) lo = f; if (f > hi) hi = f; } } } w2[c] = Math.max(lo, Math.min(hi, s)) * fade; }
    this.w = w2; this.w2 = w;
    // rings on the water, which come back off the china
    const cc = 38 * 38 / hh, sd = dt / 2, damp = Math.exp(-sd * .55); for (let k = 0; k < 2; k++) { for (let q = 0; q < cells.length; q++) { const c = cells[q], e = eta[c]; vel[c] = (vel[c] + sd * cc * ((sea[c - 1] ? eta[c - 1] : e) + (sea[c + 1] ? eta[c + 1] : e) + (sea[c - n] ? eta[c - n] : e) + (sea[c + n] ? eta[c + n] : e) - 4 * e)) * damp; } for (let q = 0; q < cells.length; q++) { const c = cells[q]; eta[c] += sd * vel[c]; } }
    const o = this.out; let mean = 0; for (let q = 0; q < cells.length; q++) { const c = cells[q], p = psi[c] / 620; mean += 1 / (1 + p * p); } mean = 1 - mean / cells.length;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let c = j * n + i, s = c; if (!sea[c]) { const x = -L + i * h, z = -L + j * h, r = Math.hypot(x, z), R = shore(Math.atan2(z, x)) - 1.2 * h; if (r < R + 5 * h) { const I = Math.round((x / r * R + L) / h), J = Math.round((z / r * R + L) / h); s = J * n + I; } } const p = psi[s] / 620; o[c * 4] = u[s]; o[c * 4 + 1] = v[s]; o[c * 4 + 2] = psi[c]; o[c * 4 + 3] = eta[s] - 10 * ((1 - 1 / (1 + p * p)) - mean); }
  }
  // what the tea's doing at a place
  at(x, z, o) { const { n, h, out } = this, X = clamp((x + L) / h, 0, n - 1.001), Z = clamp((z + L) / h, 0, n - 1.001), i = X | 0, j = Z | 0, a = X - i, b = Z - j, c = (j * n + i) * 4, k = n * 4, f = e => (out[c + e] * (1 - a) + out[c + 4 + e] * a) * (1 - b) + (out[c + k + e] * (1 - a) + out[c + k + 4 + e] * a) * b; o.u = f(0); o.v = f(1); o.y = f(3); o.sx = (out[c + 7] - out[c + 3]) / h; o.sz = (out[c + k + 3] - out[c + 3]) / h; return o; }
}

// ---- what things are made of
const FLOW = `vec2 X=vO.xz,q_=(X/uTile.y*.5+.5)*(uTile.x-1.),i_=floor(q_),f_=q_-i_,g_=1.-f_;
  vec4 wx=vec4(g_.x*g_.x*g_.x,3.*f_.x*f_.x*f_.x-6.*f_.x*f_.x+4.,-3.*f_.x*f_.x*f_.x+3.*f_.x*f_.x+3.*f_.x+1.,f_.x*f_.x*f_.x)/6.,wy=vec4(g_.y*g_.y*g_.y,3.*f_.y*f_.y*f_.y-6.*f_.y*f_.y+4.,-3.*f_.y*f_.y*f_.y+3.*f_.y*f_.y+3.*f_.y+1.,f_.y*f_.y*f_.y)/6.;
  vec4 F=vec4(0.);for(int j=0;j<4;j++)for(int i=0;i<4;i++)F+=texelFetch(uPage,ivec2(clamp(i_+vec2(float(i)-1.,float(j)-1.),vec2(0.),vec2(uTile.x-1.))),0)*wx[i]*wy[j];`;
export const surf = {
  // china, with blue on it
  210: `float a_=atan(vO.z,vO.x)/6.2831853+.5,y_=vO.y,r_=length(vO.xz);int Z=int(vK.z+.5);vec2 t_=vec2(0.);float on_=0.,gd_=0.;
    if(Z==1){if(y_>31.){t_=vec2(a_*6.,.5+(44.-y_)/13.*.25);on_=step(y_,44.);}else if(y_>-41.){t_=vec2(a_*2.,(30.-y_)/71.*.5);on_=step(y_,30.);}else{t_=vec2(a_*6.,.75+(-43.-y_)/14.*.25);on_=step(y_,-43.)*step(-57.,y_);}gd_=step(44.4,y_)+step(abs(y_+62.),.8);}
    if(Z==2){t_=vec2(a_*6.,.5+(43.-y_)/12.*.25);on_=step(y_,43.)*step(31.,y_);gd_=step(44.4,y_)+step(abs(y_-30.2),.22);}
    if(Z==3){if(r_>110.){t_=vec2(a_*8.,.5+(149.-r_)/26.*.25);on_=step(r_,149.)*step(123.,r_);}else{t_=vec2(a_*4.,.75+(76.-r_)/14.*.25);on_=step(r_,76.)*step(62.,r_);}gd_=step(151.6,r_)+step(abs(r_-120.6),.5)+step(abs(r_-59.),.4);}
    vec2 t2=t_*vec2(2048.,1024.);float lo_=length(fwidth(t2));float tx=texture(uWords,t_).r*on_;float bw_=mix(.09,.55,smoothstep(1.2,4.,lo_));float b_=smoothstep(.5-bw_,.5+bw_,tx);
    if(Z==4){float e_=abs(uv.y-.5);b_=max(b_,smoothstep(.045,.03,abs(e_-.25))*.9);}
    float st_=Z==2?smoothstep(2.6,.4,y_+.7*vn(vec2(a_*90.,1.)))*step(-2.,y_):0.;
    alb=mix(.98,.36,b_);pig=mix(vec3(.97,.98,1.),vec3(.07,.22,.70),b_);pa=mix(.35,1.,b_);alb-=.22*st_;pig=mix(pig,vec3(.80,.52,.28),st_*.8);pa=max(pa,st_*.8);
    if(gd_>.5){alb=.62;pig=vec3(1.,.74,.26);pa=1.;spec=1.1;emis=.10;}spec=max(spec,.35);hp=vO;hd=normalize(vec3(.05,1.,.04));sp=4.9;hs=.85;wrapL=.18;`,
  // tea. The lines follow the current
  211: FLOW + `vec4 D=texture(uRelief,X/uTile.y*.5+.5);float R_=length(X),A_=atan(X.y,X.x),sd=86.*(1.+.009*cos(16.*A_))-R_+.36*vO.y,spd=length(F.xy);
    float tm=uMorph.x,mk=smoothstep(.10,.46,D.r+.10*(vn(X*.35)-.5)),ic=uMorph.w*mk;vec2 rp=vec2(vn(X*.9+tm*.5),vn(X*.9+40.-tm*.4))-.5;vec3 nn=normalize(n+vec3(rp.x,0.,rp.y)*mix(.018,.10,uGlow)*(1.-.8*ic));
    vec3 vw=normalize(vP),rr=reflect(vw,nn);float tw=(-640.-X.y)/min(rr.z,-.002);vec2 hw=vec2(X.x,vO.y)+rr.xy*tw;hw=(hw-vec2(-220.,480.))/vec2(280.,420.);float win=step(rr.z,-.002)*step(abs(hw.x),1.)*step(abs(hw.y),1.)*step(.06,abs(hw.x))*step(.03,abs(abs(hw.y)-.333));
    float fr=pow(1.-max(0.,-dot(vw,nn)),4.);float deep=smoothstep(0.,26.,sd);alb=mix(mix(.70,.42,deep),.80,uMorph.z);
    float s_=F.z+3.6*(X.y+.55*sin(X.x*.21+tm*.2)+.25*sin(X.x*.53-X.y*.3));float tn=mix(.50,.36,uMorph.z)+.20*smoothstep(0.,70.,spd)-.30*max(0.,dot(nn,vec3(-.755,.553,.352))-.55)-.55*fr;tn=mix(tn,.16,mk);
    ink=strokes(s_,X.x*.8+X.y*.35-tm*1.4,clamp(tn,.05,.8),5.,2.)*.92;
    float wl=log2(1.+max(0.,sd)*.8)*2.1;ink=max(ink,line(abs(fract(wl)-.5),.07)*step(wl,6.5)*smoothstep(.42,.18,fwidth(wl))*(1.-ic));
    float fo=D.g*(.55+.9*vn(X*2.3))+smoothstep(.55,.0,sd)*.8;float fm=smoothstep(.42,.55,fo);
    float cg=abs(fract(D.r*4.+.25)-.5);ink=max(ink*(1.-.6*mk),line(cg,.045)*smoothstep(.06,.2,D.r)*smoothstep(1.02,.7,D.r)*.8*(1.-ic));
    pig=mix(mix(vec3(.93,.44,.12),vec3(.98,.76,.52),uMorph.z),vec3(1.,.97,.92),max(mk,fm));pa=mix(.95,.3,max(mk,fm));alb=mix(alb,.98,max(mk,fm));ink*=1.-fm*.85;lift=.10*fr;
    if(win>.5&&mk<.5){emis=.62;pig=vec3(1.,.96,.88);pa=.4;ink*=.12;}
    if(ic>.01){vec2 c_=X*.23;vec2 id=floor(c_);float m1=9.,m2=9.;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 g2=id+vec2(float(i),float(j));float d_=length(g2+h22(g2)-c_);if(d_<m1){m2=m1;m1=d_;}else m2=min(m2,d_);}ink=max(ink,line(m2-m1,.025)*ic*.8);pig=mix(pig,vec3(.86,.94,1.),ic);}
    spec=.0;hs=.35*(1.-win);hp=vO;hd=normalize(vec3(.1,.2,1.));sp=6.;chk=1.-win;`,
  // silver: mostly other things, bent
  212: `vec3 r2=reflect(normalize(vP),n);float b=r2.y*.6+.22*r2.x+.10*vn(vec2(uv.x*3.,vO.y*.03));alb=.50+.50*smoothstep(-.15,.30,b);alb*=1.-.80*smoothstep(.11,.03,abs(b+.06));lift=.12*smoothstep(-.2,.3,b);emis=.55*smoothstep(.80,.92,dot(r2,vec3(-.755,.553,.352)))+.10*smoothstep(.3,.8,b);pig=vec3(.90,.95,1.);pa=.45;
    float e=abs(uv.x-.25);float th=step(170.,vO.y)*smoothstep(.0,.02,.5-abs(uv.x-.5));ink=th*line(abs(abs(cos(uv.x*6.28318))-.86),.03)*.8*step(vO.z,99.);hp=vO;hd=normalize(vec3(.05,1.,.02));sp=4.2;hs=.8;spec=.5;`,
  // the room you're in
  218: `int Z=int(vK.z+.5);hp=vO;if(Z==1){float b=floor(vO.z/190.);float g=vn(vec2(vO.x*.006+b*7.,vO.z*.09+vn(vec2(vO.x*.004,b))*3.));ink=line(abs(fract(g*7.)-.5),.06)*.55;alb=.74-.22*g;ink=max(ink,line(.5-abs(fract(vO.z/190.)-.5),.006));pig=vec3(.86,.62,.42);pa=.85;spec=.25;hd=normalize(vec3(.12,.2,1.));sp=5.;}
    else if(Z==2){alb=.42-.10*fbm(vO.xy*.004);pig=vec3(.62,.66,.70);pa=.6;hd=normalize(vec3(.72,.62,.1));sp=5.6;hs=.9;}
    else if(Z==3){alb=.95;pig=vec3(1.,.95,.86);pa=.3;hd=normalize(vec3(.3,.9,.5));}
    else{alb=.55;pig=vec3(.72,.50,.32);pa=.6;hd=normalize(vec3(.9,.8,.1));}`,
};
const SWELL = `float swell(vec2 X,float t){float a=.5*sin(dot(X,vec2(.62,.28))+t*1.3)+.3*sin(dot(X,vec2(-.35,.80))+t*1.6+1.)+.2*sin(dot(X,vec2(1.1,-.9))+t*2.1);return a+.45*a*abs(a);}`;
const swell = (x, z, t) => { const a = .5 * Math.sin(.62 * x + .28 * z + t * 1.3) + .3 * Math.sin(-.35 * x + .8 * z + t * 1.6 + 1) + .2 * Math.sin(1.1 * x - .9 * z + t * 2.1); return a + .45 * a * Math.abs(a); };
const seaV = { vhead: `uniform sampler2D uPage;uniform vec2 uTile;uniform vec4 uFoc;${SWELL}
  float high(vec2 X){vec2 q=clamp((X/uTile.y*.5+.5)*(uTile.x-1.),vec2(0.),vec2(uTile.x-1.001));ivec2 i=ivec2(q);vec2 f=q-vec2(i);float a=mix(mix(texelFetch(uPage,i,0).w,texelFetch(uPage,i+ivec2(1,0),0).w,f.x),mix(texelFetch(uPage,i+ivec2(0,1),0).w,texelFetch(uPage,i+ivec2(1,1),0).w,f.x),f.y);return a+uMorph.y*swell(X,uMorph.x);}`,
  vobj: `{vec2 v=p.xz;vec2 X=uFoc.xy+sign(v)*(uFoc.z*abs(v)+(1.-uFoc.z)*abs(v)*v*v)*uFoc.w;float r=length(X),a=atan(X.y,X.x),R=86.*(1.+.009*cos(16.*a));float h0=high(X);R+=.9+.36*h0;if(r>R){X*=R/r;h0=high(X);}float e=.35+.02*uFoc.w*uFoc.z;p=vec3(X.x,h0,X.y);n=normalize(vec3(h0-high(X+vec2(e,0.)),e,h0-high(X+vec2(0.,e))));vO=p;}` };

// milk and foam, carried about by the same current
const DYE = `layout(location=0) out vec4 o;in vec2 vUv;uniform sampler2D tV,tD;uniform float uN,uL,uDt,uMix;uniform vec4 uS[3];uniform vec4 uSa[3];uniform vec2 uKeep;
vec2 vel(vec2 X){vec2 q=clamp((X/uL*.5+.5)*(uN-1.),vec2(0.),vec2(uN-1.001));ivec2 i=ivec2(q);vec2 f=q-vec2(i);return mix(mix(texelFetch(tV,i,0).xy,texelFetch(tV,i+ivec2(1,0),0).xy,f.x),mix(texelFetch(tV,i+ivec2(0,1),0).xy,texelFetch(tV,i+ivec2(1,1),0).xy,f.x),f.y);}
vec4 cub(vec2 uv){vec2 S=vec2(textureSize(tD,0));vec2 p=uv*S-.5,i=floor(p),f=p-i;vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),g=w1+w2,m=(i+.5+w2/g)/S,a=(i-.5)/S,b=(i+2.5)/S;
  vec4 c=texture(tD,vec2(m.x,a.y))*g.x*w0.y+texture(tD,vec2(a.x,m.y))*w0.x*g.y+texture(tD,m)*g.x*g.y+texture(tD,vec2(b.x,m.y))*w3.x*g.y+texture(tD,vec2(m.x,b.y))*g.x*w3.y;return c/(g.x*w0.y+w0.x*g.y+g.x*g.y+w3.x*g.y+g.x*w3.y);}
void main(){vec2 X=(vUv*2.-1.)*uL;vec2 v=vel(X);v=vel(X-v*uDt*.5);vec2 u=((X-v*uDt)/uL)*.5+.5;vec4 c=clamp(cub(u),0.,1.5);c.r*=uKeep.x;c.g*=uKeep.y;for(int i=0;i<3;i++){float d=length(X-uS[i].xy);c+=uSa[i]*smoothstep(uS[i].z,uS[i].z*uS[i].w,d);}c.r=min(c.r,1.05);c.g=min(c.g,1.2);o=c;}`;

// ---- the painting on the china: a bridge, a pagoda, a willow, all drawn with one brush
function china() {
  const c = document.createElement('canvas'), W = c.width = 2048, H = c.height = 1024, x = c.getContext('2d'); let s = 5; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647; x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.strokeStyle = x.fillStyle = '#fff'; x.lineCap = x.lineJoin = 'round';
  const L_ = (w, ...p) => { x.lineWidth = w; x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.stroke(); }, C_ = (w, a, b, c1, d, e, f, g, h) => { x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.bezierCurveTo(c1, d, e, f, g, h); x.stroke(); }, O = (cx, cy, r, w = 0) => { x.beginPath(); x.arc(cx, cy, r, 0, TAU); if (w) { x.lineWidth = w; x.stroke(); } else x.fill(); }, hole = f => { x.save(); x.fillStyle = x.strokeStyle = '#000'; f(); x.restore(); };
  const clip = (y, h, f) => { x.save(); x.beginPath(); x.rect(0, y, W, h); x.clip(); f(); x.restore(); };
  const roof = (cx, y, w, h) => { x.beginPath(); x.moveTo(cx - w, y); x.quadraticCurveTo(cx - w * .45, y - h * .15, cx - w * .30, y - h); x.lineTo(cx + w * .30, y - h); x.quadraticCurveTo(cx + w * .45, y - h * .15, cx + w, y); x.lineTo(cx + w * .86, y + h * .20); x.lineTo(cx - w * .86, y + h * .20); x.fill(); C_(5, cx - w, y, cx - w * 1.08, y - 6, cx - w * 1.08, y - 14, cx - w * 1.02, y - 20); C_(5, cx + w, y, cx + w * 1.08, y - 6, cx + w * 1.08, y - 14, cx + w * 1.02, y - 20); hole(() => { for (let i = -3; i <= 3; i++) L_(3, cx + i * w * .085, y - h * .9, cx + i * w * .22, y + h * .05); }); };
  const pagoda = (cx, y, k, n = 3) => { let w = 70 * k, yy = y; for (let i = 0; i < n; i++) { const h = 52 * k * (1 - i * .10); x.fillRect(cx - w * .62, yy - h, w * 1.24, h); hole(() => { for (let j = -1; j <= 1; j++) { x.fillRect(cx + j * w * .38 - w * .13, yy - h * .82, w * .26, h * .82); } }); for (let j = -1; j <= 1; j++) { L_(4, cx + j * w * .38, yy - h * .8, cx + j * w * .38, yy); L_(3, cx + j * w * .38 - w * .12, yy - h * .42, cx + j * w * .38 + w * .12, yy - h * .42); } roof(cx, yy - h, w * 1.05, 34 * k); yy -= h + 30 * k; w *= .74; } L_(6 * k, cx, yy + 4, cx, yy - 34 * k); O(cx, yy - 22 * k, 7 * k); };
  const willow = (cx, y, k) => { C_(17 * k, cx, y, cx - 24 * k, y - 60 * k, cx + 40 * k, y - 110 * k, cx + 6 * k, y - 190 * k); C_(10 * k, cx + 12 * k, y - 110 * k, cx + 40 * k, y - 150 * k, cx + 70 * k, y - 170 * k, cx + 92 * k, y - 176 * k); for (let i = 0; i < 26; i++) { const a = -1.15 + 2.3 * rn(), r = 60 + 60 * rn(), px = cx + 26 * k + Math.sin(a) * r * k * 1.3, py = y - 196 * k - Math.cos(a) * 34 * k, l = (60 + 90 * rn()) * k; C_(2.6, cx + 16 * k, y - 180 * k, cx + 16 * k, y - 215 * k, px, py - 18 * k, px + 6 * k * Math.sign(a), py + l); for (let j = 0; j < 7; j++) { const t = .35 + .62 * j / 7, bx = mix(px, px + 6 * k * Math.sign(a), t), by = py + l * (t * 1.35 - .35); for (const q of [-1, 1]) { x.beginPath(); x.ellipse(bx + q * 5 * k, by + 4 * k, 7.5 * k, 2.6 * k, q * .9, 0, TAU); x.fill(); } } } };
  const tree = (cx, y, k) => { C_(12 * k, cx, y, cx + 14 * k, y - 40 * k, cx - 20 * k, y - 80 * k, cx + 4 * k, y - 120 * k); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 14 + 11 * i, px = cx + Math.cos(a) * r * k * .8, py = y - 130 * k + Math.sin(a) * r * k * .55; O(px, py, 23 * k); hole(() => { O(px, py, 15 * k, 3.5); }); O(px, py, 6 * k); } };
  const isle = (cx, y, w, h) => { x.beginPath(); x.moveTo(cx - w, y); for (let i = 0; i <= 20; i++) { const t = i / 20; x.lineTo(cx - w + 2 * w * t, y - h * Math.sin(t * PI) * (.75 + .35 * rn())); } x.quadraticCurveTo(cx, y + h * .5, cx - w, y); x.fill(); hole(() => { for (let i = 0; i < 9; i++) { const u = (rn() * 2 - 1) * w * .7; C_(3.2, u + cx, y - h * .5 * rn(), cx + u + 10, y - 4, cx + u + 22, y - 6, cx + u + 34, y + 2); } }); for (let i = 0; i < 5; i++) L_(3, cx - w * (1.05 + .08 * i), y + 10 + i * 9, cx + w * (.7 + .12 * i), y + 10 + i * 9); };
  const man = (cx, y, k) => { x.beginPath(); x.moveTo(cx - 9 * k, y); x.quadraticCurveTo(cx - 9 * k, y - 34 * k, cx, y - 38 * k); x.quadraticCurveTo(cx + 9 * k, y - 34 * k, cx + 9 * k, y); x.fill(); O(cx, y - 44 * k, 6 * k); };
  const boat = (cx, y, k) => { x.beginPath(); x.moveTo(cx - 60 * k, y - 16 * k); x.quadraticCurveTo(cx, y + 22 * k, cx + 64 * k, y - 20 * k); x.lineTo(cx + 40 * k, y - 8 * k); x.lineTo(cx - 40 * k, y - 6 * k); x.fill(); L_(5 * k, cx + 4 * k, y - 4 * k, cx + 4 * k, y - 92 * k); x.beginPath(); x.moveTo(cx + 9 * k, y - 88 * k); x.quadraticCurveTo(cx + 62 * k, y - 50 * k, cx + 42 * k, y - 18 * k); x.lineTo(cx + 9 * k, y - 18 * k); x.fill(); hole(() => { for (let i = 1; i < 5; i++) L_(3, cx + 9 * k, y - (18 + i * 14) * k, cx + 56 * k, y - (20 + i * 13) * k); }); roof(cx - 20 * k, y - 22 * k, 24 * k, 12 * k); };
  const bird = (cx, y, k, d) => { C_(6 * k, cx, y, cx + d * 18 * k, y - 26 * k, cx + d * 40 * k, y - 24 * k, cx + d * 54 * k, y - 12 * k); C_(6 * k, cx, y, cx - d * 4 * k, y - 34 * k, cx - d * 20 * k, y - 46 * k, cx - d * 40 * k, y - 44 * k); C_(8 * k, cx - d * 14 * k, y + 14 * k, cx, y + 2 * k, cx + d * 8 * k, y, cx + d * 26 * k, y + 10 * k); };
  const cloud = (cx, y, k) => { for (let i = 0; i < 4; i++) { const px = cx + (i - 1.5) * 34 * k; C_(4.5, px - 20 * k, y, px - 26 * k, y - 30 * k, px + 22 * k, y - 34 * k, px + 16 * k, y - 6 * k); C_(3.5, px + 16 * k, y - 6 * k, px + 12 * k, y + 4 * k, px - 2 * k, y, px + 2 * k, y - 10 * k); } L_(4.5, cx - 80 * k, y, cx + 90 * k, y); };
  // the long picture round the outside
  clip(0, 512, () => { isle(360, 430, 250, 60); pagoda(330, 392, 1.05, 3); tree(490, 396, 1.0); tree(180, 402, .8); isle(1010, 442, 170, 40); willow(985, 414, 1.15);
    x.lineWidth = 13; x.beginPath(); x.moveTo(600, 424); x.quadraticCurveTo(730, 318, 862, 424); x.stroke(); x.lineWidth = 5; x.beginPath(); x.moveTo(600, 396); x.quadraticCurveTo(730, 290, 862, 396); x.stroke(); for (let i = 0; i <= 10; i++) { const t = i / 10, u = mix(600, 862, t), v = 424 - 53 * 4 * t * (1 - t) * .5 * 2; L_(4, u, v, u, v - 28); } for (const u of [660, 730, 800]) { const t = (u - 600) / 262; man(u, 424 - 106 * 2 * t * (1 - t) - 8, 1); }
    isle(1560, 424, 210, 54); pagoda(1590, 388, .85, 2); tree(1440, 398, .95); willow(1720, 404, .8); boat(1270, 430, 1.15); boat(1905, 440, .9); bird(830, 150, 1.5, 1); bird(930, 110, 1.5, -1); cloud(620, 120, 1.2); cloud(1300, 170, 1.3); cloud(1880, 110, 1.1); cloud(60, 160, 1.1);
    for (let i = 0; i < 60; i++) { const u = rn() * W, v = 462 + 44 * rn(); C_(3, u, v, u + 20, v - 9, u + 34, v + 9, u + 60, v); } });
  // the border under the rim
  clip(512, 256, () => { x.fillRect(0, 512, W, 22); x.fillRect(0, 746, W, 22); L_(5, 0, 548, W, 548); L_(5, 0, 732, W, 732); const n = 8, w = W / n; for (let i = 0; i < n; i++) { const cx = (i + .5) * w; for (let u = -5; u < 5; u++) for (let v = 0; v < 6; v++) { const px = i * w + (u + 5) * w / 10, py = 556 + v * 28; L_(3.4, px, py, px + w / 10, py + 28); L_(3.4, px + w / 10, py, px, py + 28); } hole(() => { x.beginPath(); x.ellipse(cx, 640, 92, 84, 0, 0, TAU); x.fill(); }); x.lineWidth = 6; x.beginPath(); x.ellipse(cx, 640, 90, 80, 0, 0, TAU); x.stroke(); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + i; x.beginPath(); x.ellipse(cx + Math.cos(a) * 36, 640 + Math.sin(a) * 32, 25, 15, a, 0, TAU); x.fill(); } hole(() => { for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + i; L_(3, cx + Math.cos(a) * 24, 640 + Math.sin(a) * 21, cx + Math.cos(a) * 50, 640 + Math.sin(a) * 45); } O(cx, 640, 15); }); O(cx, 640, 9); } });
  // and a vine
  clip(768, 256, () => { L_(5, 0, 782, W, 782); L_(5, 0, 1010, W, 1010); const n = 8, w = W / n; for (let i = 0; i < n; i++) { const a = i * w, d = i % 2 ? 1 : -1; C_(8, a, 896, a + w * .3, 896 - d * 120, a + w * .7, 896 - d * 120, a + w, 896); C_(6, a + w * .5, 896 - d * 86, a + w * .8, 896 - d * 30, a + w * .7, 896 + d * 70, a + w * .45, 896 + d * 40); const fx = a + w * .46, fy = 896 + d * 34; for (let k = 0; k < 7; k++) { const b = k / 7 * TAU; x.beginPath(); x.ellipse(fx + Math.cos(b) * 22, fy + Math.sin(b) * 22, 17, 11, b, 0, TAU); x.fill(); } hole(() => O(fx, fy, 11)); O(fx, fy, 6); for (let k = 0; k < 6; k++) { const t = .1 + k * .15, px = a + w * t, py = 896 - d * 90 * 4 * t * (1 - t) * .95; x.beginPath(); x.ellipse(px + 8, py + d * (k % 2 ? 26 : -24), 22, 9, d * (k % 2 ? .9 : -.9), 0, TAU); x.fill(); } } });
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

export function make(C, R, G) {
  const { U, u } = C, low = C.Q.low, tea = new Tea(low ? 84 : 112), O = { u: 0, v: 0, y: 0, sx: 0, sz: 0 };
  // two of everything: the cup on your table, and the one your table's in
  const gi = new THREE.Group(), go = new THREE.Group(), room = new THREE.Group(); gi.matrixAutoUpdate = go.matrixAutoUpdate = false; R.scene.add(gi, go); gi.add(room);
  const T = new THREE.Matrix4().makeTranslation(WIN.x, WIN.y, WIN.z).multiply(new THREE.Matrix4().makeRotationY(TURN)).multiply(new THREE.Matrix4().makeScale(SIZE, SIZE, SIZE)).multiply(new THREE.Matrix4().makeTranslation(-HP.x, -HP.y, -HP.z)), Ti = T.clone().invert();
  const twin = (m, on = go) => { const c = m.isInstancedMesh ? new THREE.InstancedMesh(m.geometry, m.material, 1) : new THREE.Mesh(m.geometry, m.material); if (m.isInstancedMesh) { c.instanceMatrix = m.instanceMatrix; c.count = m.count; } c.layers.mask = m.layers.mask; c.frustumCulled = false; on.add(c); m.userData.twin = c; return m; }, both = (g, o, layer = 0) => twin(R.add(g, o, layer, gi));
  // ---- the tea and what's stirred into it
  const n = tea.n, flow = new THREE.DataTexture(tea.out, n, n, THREE.RGBAFormat, THREE.FloatType); flow.minFilter = flow.magFilter = THREE.NearestFilter; flow.needsUpdate = true;
  const dn = low ? 256 : 512, dye = [0, 1].map(() => new THREE.WebGLRenderTarget(dn, dn, { depthBuffer: false, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }));
  const v4 = (x = 0, y = 0, z = 0, w = 0) => new THREE.Vector4(x, y, z, w), dU = { tV: { value: flow }, tD: { value: null }, uN: { value: n }, uL: { value: L }, uDt: { value: 0 }, uS: { value: [v4(), v4(), v4()] }, uSa: { value: [v4(), v4(), v4()] }, uKeep: { value: new THREE.Vector2(1, 1) }, uNz: U.uNz }, dM = C.I.pass(DYE, dU);
  const tU = { uPage: { value: flow }, uRelief: { value: dye[0].texture }, uFoc: { value: v4(0, 0, 1, L) }, uMorph: { value: v4(0, .3, 0, 0) }, uGlow: { value: 0 } }, ware = china();
  const wipe = () => { const r = C.I.r, was = r.getRenderTarget(); for (const d of dye) { r.setRenderTarget(d); r.setClearColor(0, 0); r.clear(); } r.setRenderTarget(was); };
  const splat = (i, x, z, r, soft, ch, a) => { dU.uS.value[i].set(x, z, r, soft); const s = dU.uSa.value[i].set(0, 0, 0, 0); s[ch] = a; };
  const cup = both(G.cup, { kinds: [210], words: ware, id: 3 }), sauce = both(G.saucer, { kinds: [210], words: ware, id: 9 }), sea = both(G.tea, { kinds: [211], id: 17, tile: [n, L], uniforms: tU, noShadow: 0, ...seaV }, 1);
  const spoon = both(G.spoon, { kinds: [212], id: 23 }); for (const m of [spoon, spoon.userData.twin]) m.matrixAutoUpdate = false;
  R.add(G.room, { kinds: [218], id: 31 }, 0, room); R.add(G.wall, { kinds: [218], id: 37, keyGain: .06 }, 0, room); const gobo = R.add(G.gobo, { kinds: [0] }, 2, room);

  // ---- you
  const me = { p: V(20, 0, 10), v: V(), lift: 0, aim: V(), px: 0, py: 0, keys: false, stir: 0, gale: 0, far: 0 }, a = V(), b = V(), c = V(), d = V(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), q = new THREE.Quaternion();
  const LIGHT = V(-.75, .55, .35).normalize(), LB = LIGHT.clone().applyAxisAngle(V(0, 1, 0), TURN);
  let t = 0, milk = 0, ice = 0;
  function stir(dt, s) {
    if (s.px !== me.px || s.py !== me.py) { me.keys = false; me.px = s.px; me.py = s.py; me.aim.set(s.px * 74 * Math.min(1.1, Math.max(.8, C.cam.aspect)), 0, -s.py * 78 + 6); } else if ((s.x || s.y) && (me.keys || Math.abs(s.x) > .1 || Math.abs(s.y) > .1)) { if (me.touch !== s.x + s.y * 7) { me.keys = true; } if (me.keys) { me.aim.x += s.x * dt * 130; me.aim.z += s.y * dt * 130; } }
    if (s.auto > .5) { const w = t * .5; me.aim.set(44 * Math.cos(w) + 8, 0, 36 * Math.sin(w) + 4); }
    const R0 = 64, l = Math.hypot(me.aim.x, me.aim.z); if (l > R0) { me.aim.x *= R0 / l; me.aim.z *= R0 / l; }
    // a heavy spoon on a light arm
    a.copy(me.aim).sub(me.p).setY(0).multiplyScalar(26).addScaledVector(me.v, -9.5); me.v.addScaledVector(a, dt); const sp = me.v.length(); if (sp > 210) me.v.multiplyScalar(210 / sp); me.p.addScaledVector(me.v, dt); me.speed = me.v.length();
    if (me.lift < 14) { const k = 1 - me.lift / 14; tea.push(me.p.x, me.p.z, me.v.x, me.v.z, 13, 10 * k); if (me.speed > 26) splat(0, me.p.x, me.p.z, 9, .2, 'y', clamp((me.speed - 26) / 160) * dt * 9 * k); }
  }
  const sB = V(), guide = V(74, 210, 88);
  function hold() { // the handle always points at the hand that isn't there
    b.copy(guide).addScaledVector(me.p, .35).addScaledVector(me.v, -.10); b.y += me.lift; sB.set(me.p.x, -25 + me.lift, me.p.z); a.copy(b).sub(sB).normalize(); c.set(-.2, .3, 1).addScaledVector(a, -a.dot(c)).normalize(); d.crossVectors(a, c); M.makeBasis(d, a, c); M.setPosition(sB); spoon.matrix.copy(M); spoon.userData.twin.matrix.copy(M);
  }

  // ---- looking. Every shot is somewhere to look, how far off, and from which side
  const shots = {
    table: o => { const w = t * .05; o.p.set(-16, 40, -40); o.d = 640 - 26 * Math.sin(w); o.az = .16 + .03 * Math.sin(w * 1.3); o.el = .235; o.fov = 38; },
    over: o => { o.p.set(0, 2, -4); o.d = 250; o.az = .12 + .05 * Math.sin(t * .11); o.el = .86; o.fov = 46; },
  };
  const mk = () => ({ p: V(), d: 600, az: 0, el: .3, fov: 40, roll: 0 }), S0 = mk(), S1 = mk(), P = mk(), pose = { e: V(), t: V(), foc: 600, fr: 0 }; let from = null, to = 'table', e0 = 0, e1 = 1; const kp = (o, s) => { o.p.copy(s.p); for (const k of ['d', 'az', 'el', 'fov', 'roll']) o[k] = s[k]; return o; }, still = mk();
  function look(k, secs = 4) { if (to === k) return; if (e0 < e1) { kp(still, P); from = still; } else from = to; to = k; e0 = 0; e1 = secs * (C.calm ? 1.7 : 1); }
  const shot = (k, o) => { o.roll = 0; if (typeof k === 'string') shots[k](o); else kp(o, k); return o; };
  function frame(dt) { e0 = Math.min(e1, e0 + dt); shot(to, S1); const f = e0 / e1; if (f >= 1 || !from) kp(P, S1); else { shot(from, S0); const e = f * f * f * (f * (6 * f - 15) + 10); P.d = Math.exp(mix(Math.log(S0.d), Math.log(S1.d), e)); const w = Math.abs(S0.d - S1.d) > .25 * Math.min(S0.d, S1.d) ? (S0.d - P.d) / (S0.d - S1.d) : e; P.p.lerpVectors(S0.p, S1.p, w); P.az = mix(S0.az, S1.az, e); P.el = mix(S0.el, S1.el, e); P.fov = mix(S0.fov, S1.fov, e); P.roll = mix(S0.roll, S1.roll, e); }
    const ce = Math.cos(P.el); pose.t.copy(P.p); pose.e.set(P.p.x + P.d * ce * Math.sin(P.az), P.p.y + P.d * Math.sin(P.el), P.p.z + P.d * ce * Math.cos(P.az)); pose.foc = P.d; }
  const cover = { p: V(), r: 100, n: 1, f: 1 };

  return { own: true, show: 170, tea, me, look, shots, P,
    enter() { t = 0; milk = ice = 0; tea.clear(); wipe(); me.p.set(20, 0, 10); me.v.set(0, 0, 0); me.lift = 90; me.aim.set(20, 0, 10); from = null; to = 'table'; e0 = e1 = 1; U.uAmb.value = .16; U.uAmbC.value.set(1, .96, .92); u.uPig.value = 1; u.uWob.value = 1.3; u.uBold.value = 1.9; u.uQuiet.value = 1; U.uShB.value = .5; },
    step(dt, hero, tt, s) { t += dt; me.lift = 90 * (1 - smooth(1.2, 3.6, t)); for (const v of dU.uSa.value) v.set(0, 0, 0, 0); stir(dt, s); tea.step(dt); flow.needsUpdate = true; hold();
      dU.uDt.value = dt; dU.uKeep.value.set(1, Math.exp(-dt * .9)); dU.tD.value = dye[0].texture; const r = C.I.r, was = r.getRenderTarget(); C.I.fs(dM, dye[1]); r.setRenderTarget(was); dye.reverse(); tU.uRelief.value = dye[0].texture; tU.uMorph.value.x = t;
      hero.p.set(0, 0, 0); },
    view(cam, dt) { frame(dt); const k = 40 / pose.foc, port = Math.max(1, .82 / cam.aspect);
      cam.near = .3; cam.far = 60000; cam.position.set(0, 0, 0); cam.up.set(0, 1, 0); cam.fov = 2 * Math.atan(Math.tan(P.fov * PI / 360) * Math.min(port, 1.75)) * 180 / PI; cam.lookAt(a.copy(pose.t).sub(pose.e).normalize()); if (P.roll) cam.rotateZ(P.roll);
      M.makeScale(k, k, k).multiply(M2.makeTranslation(-pose.e.x, -pose.e.y, -pose.e.z)); gi.matrix.copy(M); go.matrix.copy(M).multiply(T); if (pose.fr) { go.matrix.copy(M); gi.matrix.copy(M).multiply(Ti); }
      const cl = clamp((pose.foc - 60) / 260), f = tU.uFoc.value; f.set(P.p.x * (1 - smooth(60, 200, pose.foc)), P.p.z * (1 - smooth(60, 200, pose.foc)), mix(.07, 1, cl), 0); f.w = L + 88 * (1 - cl);
      cover.r = Math.min(1100, pose.foc * 1.15); cover.p.copy(pose.t); a.copy(cover.p).sub(pose.e).multiplyScalar(k); cover.w = cover.r * k; cover.at = a.clone(); const D = cover.w * 3.2; R.light(0, b.copy(a).addScaledVector(LIGHT, D), [1, .95, .86], 2.5, D * 3, 0); U.uSun.value.set(-.25, .55, -.8).normalize(); U.uSunC.value.set(.86, .94, 1, .34); tU.uGlow.value = 1 - cl; tU.uMorph.value.y = mix(.55, .02, cl); R.light(1, b.set(WIN.x, WIN.y + 60, WIN.z + 130).sub(pose.e).multiplyScalar(k), [.95, .97, 1], pose.fr ? 0 : .75, 420 * k, 0); R.light(2, a, [1, 1, 1], 0, 1, 0);
      u.uSky.value.set(.98, .9, .06); u.uFog.value = .00013; u.uFogC.value.set(.93, .88, .78); },
    shadow: () => ({ at: cover.at, fov: 36, near: cover.w * 1.2, far: cover.w * 6 }) };
}
