// Hold On to the Piano. A room made of inlaid wood, and the grain is the sound.
import * as THREE from '../lib/three.module.js';
import { V } from '../build.js';

// ---- the fretsaw. Shapes go down one on top of another, the way you'd lay out a panel on a bench: each spot ends up belonging to one piece of veneer.
// Then every spot is told how far it is to the nearest cut and which way that is, for the glue line and the scorched edges.
const PI = Math.PI, TAU = PI * 2, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const hash = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
export const PW = 2.4, PH = 1.28; // the panel, in heights of the screen. It runs on past the edges
class Cut {
  constructor(w, h, k, x0, y0) { Object.assign(this, { w, h, k, x0, y0 }); this.id = new Uint16Array(w * h); this.seg = []; }
  // polys: rings of points [x, y, x, y ...]. Holes go the other way round
  fill(id, polys) {
    const { w, h, k, x0, y0 } = this, rows = new Map(); let lo = 1e9, hi = -1e9;
    for (const p of polys) { const n = p.length >> 1; for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = (p[i * 2] - x0) * k, ay = (p[i * 2 + 1] - y0) * k, bx = (p[j * 2] - x0) * k, by = (p[j * 2 + 1] - y0) * k; this.seg.push(id, ax, ay, bx, by); if (ay === by) continue;
      const up = by > ay, y1 = up ? ay : by, y2 = up ? by : ay, a = Math.max(0, Math.ceil(y1 - .5)), b = Math.min(h - 1, Math.ceil(y2 - .5) - 1), m = (bx - ax) / (by - ay); for (let y = a; y <= b; y++) { let r = rows.get(y); if (!r) rows.set(y, r = []); r.push([ax + (y + .5 - ay) * m, up ? 1 : -1]); } lo = Math.min(lo, a); hi = Math.max(hi, b); } }
    for (let y = lo; y <= hi; y++) { const r = rows.get(y); if (!r) continue; r.sort((a, b) => a[0] - b[0]); let c = 0; for (let i = 0; i < r.length - 1; i++) { c += r[i][1]; if (!c) continue; const a = Math.max(0, Math.ceil(r[i][0] - .5)), b = Math.min(w - 1, Math.ceil(r[i + 1][0] - .5) - 1); for (let x = a, o = y * w + a; x <= b; x++, o++) this.id[o] = id; } }
    return this; }
  // four bytes a spot: which piece (two of them), how far to the cut in quarters of a spot, and which way
  done(out, W, ox, oy) {
    const { w, h, id, seg } = this, n = w * h, D = new Float32Array(n).fill(9), both = (x, y, k) => { let a = false, b = false; for (let j = Math.max(0, y - 1); j <= Math.min(h - 1, y + 1); j++) for (let i = Math.max(0, x - 1); i <= Math.min(w - 1, x + 1); i++) if (id[j * w + i] === k) a = true; else b = true; return a && b; };
    for (let s = 0; s < seg.length; s += 5) { const k = seg[s], ax = seg[s + 1] - .5, ay = seg[s + 2] - .5, bx = seg[s + 3] - .5, by = seg[s + 4] - .5, dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1e-9, st = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 8));
      for (let q = 0; q < st; q++) { const u0 = q / st, u1 = (q + 1) / st, x1 = Math.max(0, Math.floor(Math.min(ax + dx * u0, ax + dx * u1) - 1.6)), x2 = Math.min(w - 1, Math.ceil(Math.max(ax + dx * u0, ax + dx * u1) + 1.6)), y1 = Math.max(0, Math.floor(Math.min(ay + dy * u0, ay + dy * u1) - 1.6)), y2 = Math.min(h - 1, Math.ceil(Math.max(ay + dy * u0, ay + dy * u1) + 1.6));
        for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) { const t = clamp(((x - ax) * dx + (y - ay) * dy) / L), d = Math.hypot(x - ax - dx * t, y - ay - dy * t), o = y * w + x; if (d < 1.7 && d < D[o] && both(x, y, k)) D[o] = d; } } }
    // nearest cut for everywhere else: down the columns, then along the rows
    const near = new Int32Array(n).fill(-1); for (let x = 0; x < w; x++) { let l = -1; for (let y = 0; y < h; y++) { const o = y * w + x; if (D[o] < 9) l = y; near[o] = l; } l = -1; for (let y = h - 1; y >= 0; y--) { const o = y * w + x; if (D[o] < 9) l = y; if (l >= 0 && (near[o] < 0 || l - y < y - near[o])) near[o] = l; } }
    const v = new Int32Array(w), z = new Float32Array(w + 1), g = new Float32Array(w);
    for (let y = 0; y < h; y++) { const r = y * w; let k = -1; for (let x = 0; x < w; x++) { if (near[r + x] < 0) continue; g[x] = (near[r + x] - y) ** 2; let s = -1e9; while (k >= 0) { s = (g[x] + x * x - g[v[k]] - v[k] * v[k]) / (2 * (x - v[k])); if (s <= z[k]) k--; else break; } if (k < 0) s = -1e9; v[++k] = x; z[k] = s; z[k + 1] = 1e9; }
      let j = 0; for (let x = 0; x < w; x++) { const o = r + x, q = ((oy + y) * W + ox + x) * 4; let d = 64, a = 0; if (k >= 0) { while (z[j + 1] < x) j++; const sx = v[j], sy = near[r + sx], dd = Math.hypot(sx - x, sy - y); d = D[o] < 9 ? D[o] : dd + D[sy * w + sx]; a = dd > 0 ? Math.atan2(sy - y, sx - x) : 0; } out[q] = id[o] & 255; out[q + 1] = id[o] >> 8; out[q + 2] = Math.min(255, Math.round(d * 4)); out[q + 3] = Math.round(((a / TAU) + 1) % 1 * 255); } }
    return out; }
}
// ---- drawing with it
const flat = pts => { const o = []; for (const p of pts) o.push(p[0], p[1]); return o; };
const oval = (x, y, rx, ry = rx, a = 0, n = 48) => { const o = []; for (let i = 0; i < n; i++) { const t = i / n * TAU, c = Math.cos(t) * rx, s = Math.sin(t) * ry; o.push(x + c * Math.cos(a) - s * Math.sin(a), y + c * Math.sin(a) + s * Math.cos(a)); } return o; };

// ---- the woods. light, middle, dark; rings to a height of the picture, how strong; how much they wander; fibre, pores, curl and how close; sheen, kind, gloss, how the board was cut; and how fast sound goes through it, in metres a second, along the grain
const WOODS = {
  walnut: [[.56, .37, .22], [.40, .245, .135], [.17, .095, .055], 34, .75, 2.2, .30, .55, .20, 40, .8, 0, .9, .9, 4360],
  maple: [[.95, .80, .56], [.88, .68, .41], [.70, .47, .24], 26, .30, 1.6, .10, .05, .85, 34, 1, 0, 1, .8, 4500],
  padouk: [[.80, .33, .13], [.66, .20, .075], [.32, .07, .04], 46, .55, 1.0, .30, .6, .35, 26, .9, 1, 1, .4, 3960],
  ebony: [[.12, .095, .085], [.070, .055, .052], [.028, .022, .022], 60, .5, .8, .25, .1, .1, 40, .7, 0, 1.2, .3, 3930],
};
export const NAMES = Object.keys(WOODS), W_ = Object.fromEntries(NAMES.map((k, i) => [k, i]));
const NW = 24;

// ---- where everything goes
class Panel { // a list of pieces, and the cuts for them
  constructor(cuts) { this.cuts = cuts; this.t = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; this.n = 1; }
  // wood, which way the grain goes, shapes. o: tone, seed, scale, burn [amount, direction, how wide]
  put(wood, a, polys, o = {}) { const i = this.n++, sd = o.seed ?? i, b = o.burn || [0, 0, 1]; this.t.push(W_[wood], a, hash(sd * 3.1) * 40, hash(sd * 7.7) * 40, o.tone ?? 1, o.scale ?? 1, o.pith ?? (.02 + .10 * hash(sd * 5.3)), o.cone ?? (.12 + .25 * hash(sd * 9.1)), b[0], b[1], b[2], o.sheen ?? 1, 0, 0, 0, 0); for (const c of this.cuts) c.fill(i, polys); return i; }
}
export function geo(art, Q) {
  const K = Q.low ? 600 : 1200, w = Math.round(PW * K), h = Math.round(PH * K), SK = Q.low ? 150 : 213, sw = Math.round(PW * SK), sh = Math.round(PH * SK);
  const big = new Cut(w, h, K, -PW / 2, -PH / 2), sm = new Cut(sw, sh, SK, -PW / 2, -PH / 2), P = new Panel([big, sm]);
  P.put('walnut', .12, [[-1.3, -.7, 1.3, -.7, 1.3, .7, -1.3, .7]], { pith: .3, cone: .1 });
  P.put('maple', 1.2, [oval(-.36, .02, .27)], { burn: [.5, -.8, .06] });
  P.put('padouk', .5, [[.12, -.27, .60, -.20, .52, .27, .05, .2]], { burn: [.5, -.8, .06] });
  P.put('ebony', 2.4, [[.35, .05, .72, -.12, .7, .38]], { burn: [.5, -.8, .06] });
  const T = new Uint8Array(w * h * 4); big.done(T, w, 0, 0);
  // what the wave needs to know about each spot
  const C = new Float32Array(sw * sh * 4); for (let i = 0; i < sw * sh; i++) { const p = sm.id[i] * 16, wd = WOODS[NAMES[P.t[p]]], a = P.t[p + 1], c1 = wd[14] / 4200, c2 = c1 * .62, x = Math.cos(a), y = Math.sin(a), k1 = c1 * c1, k2 = c2 * c2; C[i * 4] = k2 + (k1 - k2) * x * x; C[i * 4 + 1] = (k1 - k2) * x * y; C[i * 4 + 2] = k2 + (k1 - k2) * y * y; C[i * 4 + 3] = 1; }
  return { map: { px: T }, speed: { px: C }, list: { px: new Float32Array(P.t) }, size: { px: new Float32Array([w, h, K, sw, sh, SK, P.n]) } };
}

// ---- the wave. u and how fast it's changing. Every veneer has a speed along the grain and a slower one across it, so it bends where they meet
const HEAD = `layout(location=0) out vec4 o; in vec2 vUv; uniform highp sampler2D uHoU,uHoC; uniform vec2 uHoN;`, NV = 12;
const STEP = HEAD + `uniform float uHoDt,uHoLoss; uniform vec4 uHoS[${NV}],uHoA[${NV}];
void main(){ivec2 c=ivec2(gl_FragCoord.xy),m=ivec2(uHoN)-1;
  #define S(i,j) texelFetch(uHoU,clamp(c+ivec2(i,j),ivec2(0),m),0).r
  #define K(i,j) texelFetch(uHoC,clamp(c+ivec2(i,j),ivec2(0),m),0).xyz
  vec2 s=texelFetch(uHoU,c,0).rg;float u=s.r,e=S(1,0),w=S(-1,0),n=S(0,1),q=S(0,-1),ne=S(1,1),nw=S(-1,1),se=S(1,-1),sw=S(-1,-1);
  vec3 k=K(0,0),ke=.5*(k+K(1,0)),kw=.5*(k+K(-1,0)),kn=.5*(k+K(0,1)),ks=.5*(k+K(0,-1));
  float a=ke.x*(e-u)-kw.x*(u-w)+kn.z*(n-u)-ks.z*(u-q)+.25*(ke.y*(ne+n-se-q)-kw.y*(nw+n-sw-q)+kn.y*(ne+e-nw-w)-ks.y*(se+e-sw-w));
  vec2 p=gl_FragCoord.xy;float f=0.;for(int i=0;i<${NV};i++){vec4 r=uHoS[i];if(r.w==0.)continue;vec2 d=(p-r.xy)*r.z;f+=r.w*exp(-dot(d,d));}
  // the ground the veneers are glued to soaks it up in the end, and the edge of the panel's wrapped in felt
  vec2 b=min(p,uHoN-p)/uHoN.y;float ed=smoothstep(.10,.0,min(b.x,b.y)),v=(s.g+uHoDt*(a*uHoLoss+f))*exp(-uHoDt*(uHoA[0].x+14.*ed));
  o=vec4(u+uHoDt*v,v,0.,1.);}`;

const UN = {}; for (const k of ['Map', 'List', 'U', 'C']) UN['uHo' + k] = { value: null }; for (const k of ['Size', 'View', 'L', 'Eye', 'Tw']) UN['uHo' + k] = { value: new THREE.Vector4() };
UN.uHoW = { value: Array.from({ length: NW * 4 }, () => new THREE.Vector4()) }; UN.uHoN = { value: new THREE.Vector2() }; UN.uHoAmp = { value: .012 };
NAMES.forEach((k, i) => { const a = WOODS[k], w = UN.uHoW.value; w[i * 4].set(...a[0], a[3]); w[i * 4 + 1].set(...a[1], a[4]); w[i * 4 + 2].set(...a[2], a[5]); w[i * 4 + 3].set(a[6], a[7], a[8], a[9]); });
export const SHEEN = { value: Array.from({ length: NW }, (_, i) => { const a = WOODS[NAMES[i]] || []; return new THREE.Vector4(a[10] || 0, a[11] || 0, a[12] || 0, a[13] || 0); }) }; UN.uHoG = SHEEN;

const polish = lib => /* glsl */`layout(location=0) out vec4 o; in vec2 vUv;
uniform highp sampler2D uHoMap,uHoList,uHoU; uniform vec4 uHoSize,uHoView,uHoL,uHoEye,uHoTw,uHoW[${NW * 4}],uHoG[${NW}]; uniform vec2 uHoN; uniform float uHoAmp,uAsp,uTime; uniform vec2 uRes;
${lib}
// smooth all the way through, or the rings would have corners
vec2 wave(vec2 p){vec2 q=(p+uHoSize.zw)*uHoN.y/(uHoSize.w*2.)-.5,i=floor(q),f=q-i,f2=f*f,f3=f2*f;vec2 w0=(1.-3.*f+3.*f2-f3)/6.,w1=(4.-6.*f2+3.*f3)/6.,w2=(1.+3.*f+3.*f2-3.*f3)/6.,w3=f3/6.,g0=w0+w1,g1=w2+w3,h0=(i-.5+w1/g0+.0)/uHoN+0.,h1=(i+1.5+w3/g1)/uHoN;
  return (texture(uHoU,vec2(h0.x,h0.y)).rg*g0.x+texture(uHoU,vec2(h1.x,h0.y)).rg*g1.x)*g0.y+(texture(uHoU,vec2(h0.x,h1.y)).rg*g0.x+texture(uHoU,vec2(h1.x,h1.y)).rg*g1.x)*g1.y;}
#define L4(i,r) texelFetch(uHoList,ivec2(i,r),0)
// one kind of wood at one spot. st: along the grain and across it. Gives the colour, and how much the fibres dip
vec4 wood(int k,vec2 st,vec4 P,vec2 dq,float foot,float pull){
  vec4 A=uHoW[k*4],B=uHoW[k*4+1],C=uHoW[k*4+2],D=uHoW[k*4+3],G=uHoG[k];float t=st.x*P.y,s=st.y*P.y;
  // a board's cut from a trunk that tapers, so the rings come out as long pointed arches
  float dd=P.z+(t-.1)*P.w*G.w,r=sqrt(s*s+dd*dd),w1=vn(vec2(t*2.3,s*5.)+dq),w2=vn(vec2(t*7.,s*17.)+dq.yx);
  float R=(r+.018*C.w*(w1-.5)+.006*C.w*(w2-.5))*A.w*1.6,a=foot*P.y*A.w*1.6*(length(vec2(s*pull,dd*P.w*G.w))/r+.1),x=fract(R),id=floor(R),h=h11(id*1.37+dq.x);
  float late=pow(x,2.2+2.*h)*(1.-smoothstep(1.-min(a*1.5,.5),1.,x));late=mix(late,.28,smoothstep(.35,1.1,a));
  float broad=vn(vec2(R*.23,t*1.1)+dq*1.7);vec3 c=mix(A.rgb,B.rgb,clamp(broad*1.3-.1+.35*(h-.5),0.,1.));c=mix(c,C.rgb,late*B.w*(.55+.6*h));
  float ff=smoothstep(.0045,.0012,foot),fi=vn(vec2(t*16.,s*420.)+dq),f2=vn(vec2(t*6.,s*150.)+dq.yx);c*=1.+D.x*((fi-.5)*.55*ff+(f2-.5)*.6);
  float po=smoothstep(.70,.84,vn(vec2(t*30.,s*520.)+dq*3.))*smoothstep(.35,.7,vn(vec2(t*4.,s*22.)+dq));c=mix(c,C.rgb*.6,po*D.y*ff);
  // where the tree grew in waves the fibres dip and come up again, and that's what flashes
  float cu=sin(t*D.w*(1.+.0*h)+5.*vn(vec2(s*9.,t*2.)+dq)+2.*vn(vec2(s*30.,t*3.)))*D.z*(.4+1.2*vn(vec2(t*3.,s*4.)+dq+9.));
  if(G.y>.5&&G.y<1.5)cu+=.8*sin(s*58.+3.*vn(vec2(s*8.,t*.8)+dq));
  return vec4(c,cu);}
void main(){
  vec2 p=uHoView.xy+(vUv-.5)*vec2(uAsp,1.)*uHoView.z;float foot=uHoView.z/uRes.y;
  // which piece
  vec2 T=(p+uHoSize.zw)/(uHoSize.zw*2.);ivec2 tx=ivec2(T*uHoSize.xy);vec4 m=texelFetch(uHoMap,tx,0);float d=texture(uHoMap,T).b*63.75/(uHoSize.y/(uHoSize.w*2.));int id=int(m.r*255.+.5)+256*int(m.g*255.+.5);
  vec4 a=L4(id,0),b=L4(id,1),e=L4(id,2);int k=int(a.x+.5);vec2 dir=vec2(cos(a.y),sin(a.y)),nn=vec2(-dir.y,dir.x);
  // the wave, and which way it's leaning
  vec2 W=wave(p);float h=.004;vec2 g=vec2(wave(p+vec2(h,0.)).x-wave(p-vec2(h,0.)).x,wave(p+vec2(0.,h)).x-wave(p-vec2(0.,h)).x)/(2.*h);
  vec2 st=vec2(dot(p,dir),dot(p,nn)+uHoAmp*W.x);float gn=dot(g,nn)*uHoAmp,gd=dot(g,dir)*uHoAmp;vec4 c=wood(k,st,b,a.zw,foot,length(vec2(1.+gn,gd)));
  // light. The fibres are little shiny threads: they flash when they lie across it
  vec3 Lp=uHoL.xyz,ld=normalize(Lp-vec3(p,0.)),v=normalize(uHoEye.xyz-vec3(p,0.)),H=normalize(ld+v);float gs=gd;
  vec3 Tn=normalize(vec3(dir-nn*gs*1.0,c.a*.16+gs*.55));float th=dot(Tn,H),fl=exp(-th*th/(.10*.10*2.))*uHoG[k].x*e.w;
  float at=uHoL.w/(1.+dot(Lp.xy-p,Lp.xy-p)*1.1);vec3 base=c.rgb*c.rgb*b.x;vec3 col=base*(.30+.55*at)+base*(1.4+.6*base)*fl*at*1.1;
  // scorched in hot sand along one side, which is how they did shadows
  if(e.x>0.){float an=m.a*6.28318;col*=1.-e.x*max(0.,.25+.75*cos(an-e.y))*pow(smoothstep(e.z,0.,d),1.6)*vec3(.82,.95,1.);}
  // french polish, with a window in it
  vec3 N=normalize(vec3(-g*uHoAmp*.35+(vec2(vn(p*5.),vn(p*5.+40.))-.5)*.012,1.)),rf=reflect(-v,N);vec2 w=(p+rf.xy/rf.z*1.6-uHoTw.xy)*vec2(1.,.62);vec2 q=abs(w);float win=smoothstep(.30,.24,max(q.x,q.y))*(1.-.85*smoothstep(.026,.014,min(abs(w.x),abs(abs(w.y+.02)-.09))));
  float fr=.045+.95*pow(1.-max(0.,dot(N,v)),5.);col+=vec3(.80,.90,1.)*win*fr*uHoTw.z*uHoG[k].z;
  float w0=max(.0009,foot*.55),ln=1.-smoothstep(w0-foot*.5,w0+foot*.6,d);col=mix(col,vec3(.010,.006,.004),ln*.86);
  col=col/(1.+.35*max(col.r,max(col.g,col.b)));col=sqrt(max(col,0.));o=vec4(col,1.);}`;

export const print = [0x160d0a, 0x5b2413, 0x3f6b5c, 0xe0a24a, 0xf8ecd2];
export const info = { lights: 1, draw: polish, hand: { id: 'hold', u: UN } };
export const says = [["He can't hear it either."], ["The cat's moved."]];
export const band = { bpm: 76, beats: 4, wet: .3, tune() { } };

export function make(C, R, G) {
  const { U, I } = C, gl = I.r, low = C.Q.low, S = G.size.px, [w, h, K, sw, sh, SK, NP] = S;
  const tex = (d, w, h, type, f = THREE.LinearFilter) => { const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, type); t.minFilter = t.magFilter = f; t.needsUpdate = true; R.bin.push(t); return t; };
  UN.uHoMap.value = tex(G.map.px, w, h, THREE.UnsignedByteType); { const n = NP, a = new Float32Array(n * 4 * 4); for (let i = 0; i < n; i++) for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) a[(r * n + i) * 4 + c] = G.list.px[i * 16 + r * 4 + c]; UN.uHoList.value = tex(a, n, 4, THREE.FloatType, THREE.NearestFilter); }
  UN.uHoSize.value.set(w, h, PW / 2, PH / 2); UN.uHoN.value.set(sw, sh);
  const cells = G.speed.px.slice(), c0 = .45 * SK; for (let i = 0; i < cells.length; i += 4) for (let j = 0; j < 3; j++) cells[i + j] *= c0 * c0; const cT = tex(cells, sw, sh, THREE.FloatType, THREE.NearestFilter);
  const lin = gl.extensions.has('OES_texture_float_linear'), rt = () => { const t = new THREE.WebGLRenderTarget(sw, sh, { depthBuffer: false, type: lin ? THREE.FloatType : THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); R.bin.push(t); return t; }; let a = rt(), b = rt();
  const v4 = () => new THREE.Vector4(0, 0, 0, 0), us = { uHoU: { value: null }, uHoC: { value: cT }, uHoN: UN.uHoN, uHoDt: { value: 1 / 240 }, uHoLoss: { value: 1 }, uHoS: { value: Array.from({ length: NV }, v4) }, uHoA: { value: Array.from({ length: NV }, v4) } }, stepM = I.pass(STEP, us); R.bin.push(stepM);
  let T = 0, left = 0; const wipe = () => { for (const t of [a, b]) { gl.setRenderTarget(t); gl.setClearColor(0, 0); gl.clear(); } gl.setRenderTarget(null); };
  function run(dt) { left = Math.min(left + dt, .1); const was = gl.getRenderTarget(); us.uHoA.value[0].x = .35; while (left > 1 / 240) { left -= 1 / 240; T += 1 / 240; const s = us.uHoS.value, f = [1.6, 3.65]; for (let i = 0; i < 2; i++) { s[i].set((-.36 + PW / 2 + .05 * i) * SK, (.02 + PH / 2) * SK, 1 / (.02 * SK), 2600 * Math.sin(T * TAU * f[i]) * (T < 6 ? 1 : 0)); } us.uHoU.value = a.texture; stepM.uniformsNeedUpdate = true; I.fs(stepM, b); [a, b] = [b, a]; } gl.setRenderTarget(was); UN.uHoU.value = a.texture; }
  return { own: true, enter() { T = 0; wipe(); UN.uHoU.value = a.texture; for (const l of R.L) l.g = 0; },
    step(dt) { run(dt); },
    view(cam) { cam.position.set(0, 0, 5); cam.lookAt(0, 0, 0); cam.fov = 40; UN.uHoView.value.set(0, 0, 1, 1); UN.uHoL.value.set(C.input?.px * .8 || -.3, .5, .9, 1.4); UN.uHoEye.value.set(0, -.2, 1.9, 0); UN.uHoTw.value.set(.35, .45, 1, 0); } };
}
