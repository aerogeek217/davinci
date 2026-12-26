// Two ways into harbour. A boat goes under the gate and stops being anywhere in particular.
// The water is the wave: Schrödinger's equation, worked out on the graphics card as you watch.
// What's drawn on the sea is what's in the sum, and every boat ties up where the sum says it might.
import * as THREE from '../lib/three.module.js';
import { Build, V, rnd, curve, geometry } from '../build.js';
import { at, mat } from '../kit.js';
const PI = Math.PI, TAU = PI * 2, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const E3 = (x, y, z) => new THREE.Euler(x, y, z);

// ---------------------------------------------------------------- where everything is
// The quay is z = 0 and the sea is behind it. A unit is about three quarters of a metre.
const HALF = 64, ZA = -118, ZB = 6;          // the patch of sea that's worked out
const WALL = -60, THICK = 1, APART = 20, GAP = 3.5; // the sea wall, and the two ways in
const GATE = -102, WAVE = 14 / 3, PITCH = 2.36, NB = 31, MID = 15, CAT = 12; // the gate, the length of the swell, the berths, and the cat's
const berthX = i => (i - MID) * PITCH;

// ---------------------------------------------------------------- the sum
const HEADS = `layout(location=0) out vec4 o; in vec2 vUv; uniform highp sampler2D t; uniform vec2 uN; uniform vec4 uGap;
vec2 place(vec2 q){return vec2((q.x*2.-1.)*${HALF}.,mix(${ZA}.,${ZB}.,q.y));}
`;
// half a step: the real part moves by the imaginary part, then the other way about. rg is the boats, ba is pebbles
const STEP = HEADS + `uniform float uK; uniform int uW;
#define F(a,b) texture(t,vUv+vec2(a,b)/uN)
void main(){vec4 s=texture(t,vUv);vec4 l=4.*(F(1.,0.)+F(-1.,0.)+F(0.,1.)+F(0.,-1.))+F(1.,1.)+F(-1.,1.)+F(1.,-1.)+F(-1.,-1.)-20.*s;l*=uK;
  if(uW==0)s.xz-=l.yw;else s.yw+=l.xz;
  vec2 p=place(vUv);if(abs(p.y-(${WALL}.))<${THICK}.&&abs(p.x-uGap.x)>uGap.y&&abs(p.x-uGap.z)>uGap.w)s=vec4(0.);o=s;}`;
const QUAY = `float quay(float z){return z>0.?.9*sqrt(min(1.,z/6.)):0.;}`;
// once a frame: what gets soaked up at the edges, at the quay and in the light, and what the boats pour in
const SOAK = HEADS + QUAY + `uniform float uTau; uniform vec4 uLamp,uKill[4],uSrc[3],uAmp[3],uSrcS,uPeb; uniform vec4 uKillS;
float run(vec2 p,vec2 c){return p.y>${WALL}.&&c.y<${WALL + 1}.?length(vec2(abs(c.x-uGap.x),c.y-(${WALL}.)))+min(uGap.y>.2?length(p-vec2(uGap.x,${WALL}.)):999.,uGap.w>.2?length(p-vec2(uGap.z,${WALL}.)):999.):length(p-c);}
void main(){vec4 s=texture(t,vUv);vec2 p=place(vUv);vec2 e=max(vec2(0.),1.-vec2(${HALF}.-abs(p.x),p.y-(${ZA}.))/9.);float g=.9*dot(e,e),a=quay(p.y);s*=exp(-uTau*(g+a));
  if(uLamp.w>0.)s.xy*=exp(-uTau*uLamp.w*smoothstep(uLamp.z,uLamp.z*.6,length(p-uLamp.xy)));
  for(int i=0;i<4;i++)if(uKillS[i]>0.)s.xy*=1.-uKillS[i]*smoothstep(uKill[i].w,uKill[i].w*.7,abs(run(p,uKill[i].xy)-uKill[i].z));
  for(int i=0;i<3;i++)if(uAmp[i].x>0.){vec2 q=p-uSrc[i].xy,d=uSrc[i].zw;float al=dot(q,d),ac=dot(q,vec2(-d.y,d.x));float w=uAmp[i].x*exp(-ac*ac/(4.*uSrcS.x*uSrcS.x)-al*al/(4.*uSrcS.y*uSrcS.y));s.x+=w*cos(uAmp[i].w*al-uAmp[i].y);s.y+=w*sin(uAmp[i].w*al-uAmp[i].z);}
  if(uPeb.w!=0.){float r=dot(p-uPeb.xy,p-uPeb.xy)/(uPeb.z*uPeb.z);s.z+=uPeb.w*(1.-r*.5)*exp(-r*.5);}
  if(abs(p.y-(${WALL}.))<${THICK}.&&abs(p.x-uGap.x)>uGap.y&&abs(p.x-uGap.z)>uGap.w)s=vec4(0.);o=s;}`;
// how much has come ashore at each berth, not counting what's been counted
const SHORE = HEADS + QUAY + `uniform highp sampler2D tS; uniform float uTau,uKeep; void main(){float i=floor(gl_FragCoord.x),a=0.;float x0=(i-15.5)*${PITCH};for(int j=0;j<16;j++){float z=(float(j)+.5)*${ZB}./16.;float m=1.-exp(-2.*uTau*quay(z));float r=0.;for(int k=0;k<6;k++){vec2 q=vec2(x0+(float(k)+.5)*${PITCH}/6.,z);vec4 s=texture(t,vec2(q.x/${HALF * 2}.+.5,(q.y-(${ZA}.))/${ZB - ZA}.));r+=dot(s.xy,s.xy);}a+=m*r;}
  o=texelFetch(tS,ivec2(gl_FragCoord.xy),0)*uKeep;o.r+=i<31.?a*${(PITCH / 6 * ZB / 16).toFixed(5)}:0.;}`;
// what the picture needs: the wave with its crests running at a pleasant speed, and how stirred up the water's been
const SKIN = `layout(location=0) out vec4 o; layout(location=1) out vec4 o2; in vec2 vUv; uniform highp sampler2D t; uniform sampler2D tS; uniform vec4 uTurn; uniform vec2 uMem;
void main(){vec4 s=texture(t,vUv);float z=mix(${ZA}.,${ZB}.,vUv.y),x=(vUv.x*2.-1.)*${HALF}.;float g=uTurn.z*mix(1.,uTurn.w,smoothstep(${WALL - 1}.,${WALL + 9}.,z))*(1.+.006*max(0.,z-(${WALL}.)));vec2 a=vec2(s.x*uTurn.x+s.y*uTurn.y,s.y*uTurn.x-s.x*uTurn.y)*g,b=vec2(s.z*uTurn.x+s.w*uTurn.y,s.w*uTurn.x-s.z*uTurn.y);
  float m=texture(tS,vUv).b;m=m*uMem.x+uMem.y*min(4.,dot(a,a));o=vec4(a,m,0.);o2=vec4(b,0.,0.);}`;
// a small rough copy to send back: how much is where, which way it's going, how much of it is in the light. The bottom row is the quay
const TELL = HEADS + `uniform sampler2D tS; uniform vec4 uLamp; vec2 two(float v){v=clamp(v,0.,1.)*65535.;float h=floor(v/256.);return vec2(h,v-h*256.)/255.;}
void main(){ivec2 c=ivec2(gl_FragCoord.xy);if(c.y==0){o=vec4(two(texelFetch(tS,ivec2(c.x,0),0).r*uK_),0.,1.);return;}
  vec2 q0=vec2(float(c.x)/32.,float(c.y-1)/31.);float P=0.,M=0.;vec2 J=vec2(0.);for(int j=0;j<5;j++)for(int i=0;i<5;i++){vec2 q=q0+(vec2(i,j)+.5)/vec2(160.,155.);vec2 s=texture(t,q).xy,sx=texture(t,q+vec2(1.,0.)/uN).xy,sy=texture(t,q+vec2(0.,1.)/uN).xy;float r=dot(s,s);P+=r;J+=vec2(s.x*sx.y-s.y*sx.x,s.x*sy.y-s.y*sy.x);M+=r*smoothstep(uLamp.z,uLamp.z*.6,length(place(q)-uLamp.xy));}
  o=vec4(two(P*.64*uK_),atan(J.y,J.x+1e-9)/6.28318+.5,P>0.?M/P:0.);}`;

class Sea {
  constructor(C, R, low) {
    this.C = C; this.rend = C.I.r; const dx = this.dx = low ? .5 : .4, nx = this.nx = Math.round(HALF * 2 / dx), nz = this.nz = Math.round((ZB - ZA) / dx); this.dt = .7 * dx * dx;
    const ok = this.rend.extensions.has('EXT_color_buffer_float'), rt = (w, h, type, f, o = {}) => { const t = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, type, minFilter: f, magFilter: f, ...o }); R.bin.push(t); return t; };
    this.a = [0, 1].map(() => rt(nx, nz, ok ? THREE.FloatType : THREE.HalfFloatType, THREE.NearestFilter)); this.skin = [0, 1].map(() => rt(nx, nz, THREE.HalfFloatType, THREE.LinearFilter, { count: 2 })); this.sh = [0, 1].map(() => rt(32, 1, THREE.HalfFloatType, THREE.NearestFilter)); this.tell = rt(32, 32, THREE.UnsignedByteType, THREE.NearestFilter);
    const v = () => new THREE.Vector4(0, 0, 0, 0), n = { value: new THREE.Vector2(nx, nz) }, gap = this.gap = { value: new THREE.Vector4(-APART / 2, GAP / 2, APART / 2, GAP / 2) }; this.t = { value: null }; this.s = { value: null }; const S = { t: this.t, uN: n, uGap: gap };
    this.uStep = { ...S, uK: { value: this.dt * .5 / (6 * dx * dx) }, uW: { value: 0 } }; this.uSoak = { ...S, uTau: { value: 0 }, uLamp: { value: v() }, uKill: { value: [v(), v(), v(), v()] }, uKillS: { value: v() }, uSrc: { value: [v(), v(), v()] }, uAmp: { value: [v(), v(), v()] }, uSrcS: { value: new THREE.Vector4(1.5, 2.5, 0, 0) }, uPeb: { value: v() } };
    this.uShore = { ...S, tS: this.s, uTau: this.uSoak.uTau, uKeep: { value: 1 } }; this.uSkin = { ...S, tS: { value: null }, uTurn: { value: v() }, uMem: { value: new THREE.Vector2() } }; this.uTell = { ...S, tS: this.s, uLamp: this.uSoak.uLamp };
    const P = (f, u) => { const m = C.I.pass(f, u); R.bin.push(m); return m; }; this.mStep = P(STEP, this.uStep); this.mSoak = P(SOAK, this.uSoak); this.mShore = P(SHORE, this.uShore); this.mSkin = P(SKIN, this.uSkin); this.mTell = P(TELL.replaceAll('uK_', '.5'), this.uTell);
    this.buf = new Uint8Array(32 * 32 * 4); this.peb = []; this.v = 1; this.clear();
  }
  // the numbers for a swell this long
  static law(lam, dx) { const k = TAU / lam; return { k, E: (1 - Math.cos(k * dx)) / (dx * dx), v: Math.sin(k * dx) / dx }; }
  fs(m, t) { m.uniformsNeedUpdate = true; this.C.I.fs(m, t); } // or it'd be handed yesterday's numbers
  wipe(t) { const r = this.rend; r.setRenderTarget(t); r.setClearColor(0, 0); r.clear(); r.setRenderTarget(null); }
  clear() { for (const t of [...this.a, ...this.skin, ...this.sh]) this.wipe(t); this.T = 0; this.left = 0; this.far = 0; this.ph = 0; this.w = 0; this.peb.length = 0; }
  still() { for (const t of this.a) this.wipe(t); }
  flip(m) { this.t.value = this.a[0].texture; this.fs(m, this.a[1]); this.a.reverse(); }
  // go on by so much of its time. src: who's pouring in, as { x, z, dx, dz, k, E, a }
  step(tau, src, dt) {
    this.left = Math.min(this.left + tau, this.dt * 14); const n = Math.floor(this.left / this.dt); this.left -= n * this.dt;
    for (let i = 0; i < n; i++) { this.uStep.uW.value = 0; this.flip(this.mStep); this.uStep.uW.value = 1; this.flip(this.mStep); } this.T += n * this.dt; this.far += n * this.dt * this.v; this.w += n * this.dt * this.turn; if (src[0]) this.ph += src[0].E * n * this.dt; const u = this.uSoak, el = u.uTau.value = n * this.dt;
    if (n) { this.t.value = this.a[0].texture; this.s.value = this.sh[0].texture; this.uShore.uKeep.value = this.forget ? 0 : 1; this.forget = false; this.fs(this.mShore, this.sh[1]); this.sh.reverse();
      for (let i = 0; i < 3; i++) { const s = src[i], A = u.uAmp.value[i]; if (!s) { A.x = 0; continue; } u.uSrc.value[i].set(s.x, s.z, s.dx, s.dz); A.set(s.a * el, this.ph % TAU, (this.ph + s.E * this.dt / 2) % TAU, s.k); }
      const p = this.peb.shift(); if (p) u.uPeb.value.set(p[0], p[1], p[2], p[3]); else u.uPeb.value.w = 0; this.flip(this.mSoak); }
    const s = this.uSkin; this.t.value = this.a[0].texture; s.tS.value = this.skin[0].textures[0]; const w = this.w; s.uTurn.value.set(Math.cos(w), Math.sin(w), this.loud, this.lift); s.uMem.value.set(Math.exp(-dt / this.hold), dt * this.soak); this.fs(this.mSkin, this.skin[1]); this.skin.reverse(); return n;
  }
  // ask how things stand. now: wait for the answer
  ask(now, f) { if (this.asking) return false; this.t.value = this.a[0].texture; this.s.value = this.sh[0].texture; this.fs(this.mTell, this.tell); const r = this.rend; if (now || !r.readRenderTargetPixelsAsync) { r.readRenderTargetPixels(this.tell, 0, 0, 32, 32, this.buf); r.setRenderTarget(null); f(this.buf); return true; } this.asking = true; r.readRenderTargetPixelsAsync(this.tell, 0, 0, 32, 32, this.buf).then(() => { this.asking = false; f(this.buf); }, () => { this.asking = false; }); { const gl = r.getContext(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); } r.setRenderTarget(null); return true; } // it leaves its bucket under the tap, and somebody else wants the tap
}
const word = (b, i) => (b[i * 4] * 256 + b[i * 4 + 1]) / 65535 * 2;

// ---------------------------------------------------------------- the printing
const v4_ = () => ({ value: new THREE.Vector4(0, 0, 0, 0) });
const HU = { uHaLamp: v4_(), uHaPool: v4_(), uHaTan: v4_(), uHaAir: v4_(), uHaMore: v4_(), uHaMoon: v4_(), uHaCard: { value: null }, uHaBlock: { value: null }, uHaBook: v4_() };
export const info = { lights: 1, draw: ukiyo, hand: { id: 'harbour', u: HU } };
export const print = [0x16202f, 0x1d4a78, 0x5f93b5, 0xf0b9a0, 0xf6ecda];
// a few notes at a time, the way somebody plays who's looking out of the window
const AIRS = [[69, 0, 0, 0, 70, 0, 69, 0], [67, 0, 63, 0, 62, 0, 0, 0], [62, 0, 63, 0, 67, 0, 69, 0], [70, 0, 69, 67, 0, 0, 63, 0], [62, 0, 0, 0, 0, 0, 0, 0], [74, 0, 0, 0, 75, 0, 74, 0], [70, 0, 69, 0, 67, 0, 0, 0], [69, 67, 63, 0, 62, 0, 0, 0], [0, 0, 57, 0, 58, 0, 62, 0], [63, 0, 0, 62, 58, 0, 57, 0], [55, 0, 57, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0]];
// A bamboo flute, or as near as this band's got, and a harp for the water under it. Notes arrive from just below and leave with a bit of a wobble
export const band = { bpm: 58, level: 3.0, beats: 8, wet: .75, cast: { pluck: 'harp', hand: 'harp', organ: 'flute' }, players: ['flute', 'kit', 'contra'], scale: [50, 51, 55, 57, 58, 62, 63, 67, 69, 70, 74, 75], tune(s, t, beat, bar, q) { const A = AIRS[bar % 12], n = A[beat], R = Math.random, low = bar % 12 > 7; if (n) { let l = 1; while (beat + l < 8 && !A[beat + l]) l++; if (low) s.play('harp', n, t + R() * .03, undefined, .34); else s.play('flute', n, t + R() * .03, Math.min(l, 4.5) * q * .95, .30 + .06 * (beat === 0), { attack: .08, release: .35, from: beat ? 0 : -.8, slide: .16, vib: l > 2 ? 16 : 5, rateHz: 4.4 }); }
  if (beat === 0 && bar % 2 === 0) s.play('harp', [38, 43, 45][(bar >> 1) % 3], t, undefined, .32); if (beat === 3 && bar % 4 === 1) s.play('harp', [55, 67, 57][(bar >> 1) % 3], t, undefined, .14); if (beat === 0 && bar % 12 === 0) s.hit('gongbig', t, .07, { rate: .8 }); if (beat === 6 && bar % 12 === 11) { s.hit('wood', t, .16); s.hit('wood', t + q * 1.1, .10); } if (beat === 4 && bar % 2 === 1) s.hiss(t, 4.2, .016, 520, 'bandpass', .6, 1.7, 260, s.band); } };
export const says = [["The cat's been here since Tuesday."], ["It snowed. The cat stayed."]];

// the blocks: ink, new wood, old wood, inside a boat, straw, sail, vermilion, indigo, tiles, lit paper, white, pine, stone, bronze, weathered wood, skin, dark blue, rose
const INKS = [[.12, .14, .19], [.84, .69, .46], [.70, .52, .33], [.40, .30, .25], [.88, .78, .54], [.97, .94, .86], [.80, .25, .15], [.17, .34, .54], [.47, .56, .62], [1, .88, .60], [.97, .95, .89], [.27, .40, .33], [.70, .70, .65], [.36, .47, .42], [.62, .53, .43], [.93, .78, .64], [.09, .18, .33], [.90, .62, .55]];
const PAL = `vec3 P_[18]=vec3[18](${INKS.map(c => `vec3(${c.map(x => x.toFixed(2)).join(',')})`).join(',')});`;
const FLAT = `{float m_=max(max(c.r,max(c.g,c.b)),1e-3);pig=c/m_;pa=1.;alb=0.;hs=0.;chk=0.;lift=m_*2.-emis;}`;
const cubic = (tex, uv, out) => `{vec2 sz=vec2(textureSize(${tex},0));vec2 st=${uv}*sz-.5;vec2 i_=floor(st),f_=st-i_;vec2 w0=(1.-f_)*(1.-f_)*(1.-f_)/6.,w1=(4.-6.*f_*f_+3.*f_*f_*f_)/6.,w3=f_*f_*f_/6.,w2=1.-w0-w1-w3;vec2 g0=w0+w1,g1=w2+w3;vec2 a_=(i_-.5+w1/g0)/sz,b_=(i_+1.5+w3/g1)/sz;${out}=g0.y*(g0.x*texture(${tex},a_)+g1.x*texture(${tex},vec2(b_.x,a_.y)))+g1.y*(g0.x*texture(${tex},vec2(a_.x,b_.y))+g1.x*texture(${tex},b_));}`;
// one crest: a dark hollow in front, white on top, and the white's front edge breaks into fingers and drops
const crest = (amp, an, k = 1) => `{float amp_=${amp},d=(${an})*${(WAVE / TAU).toFixed(5)};float wh=amp_*.44,dk=.07+amp_*.27,fr=wh,sp_=0.;
      if(fine>.02&&amp_>.12){vec2 ce=vec2(0.,q.y<${WALL}.?${GATE}.:${WALL + 6}.),pq=q-ce;float R_=length(pq);vec2 g_=vec2(atan(pq.x,pq.y)*R_,d)*vec2(1.25,1.5),gi=floor(g_),gf=fract(g_);float cl=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 b_=vec2(i,j);cl=min(cl,length(b_+.18+.64*h22(gi+b_)-gf));}fr=wh*.72+fine*(amp_*.95*(1.-smoothstep(.12,.66,cl))-.10*amp_);sp_=smoothstep(.17,.11,cl)*smoothstep(dk*3.4+wh,dk*1.2+wh,d)*step(wh,d)*smoothstep(.25,.6,amp_)*fine;}
      float cr=smoothstep(fr+pw,fr-pw*.3,d)*smoothstep(-wh-pw,-wh+pw*.3,d)*smoothstep(.06,.30,amp_);
      float ln=smoothstep(dk+pw,dk-pw*.3,abs(d-wh-dk))*smoothstep(.01,.14,amp_);
      float d2=abs(${an})-1.95;float mid=smoothstep(.03+.07*amp_+pw,.03+.07*amp_-pw*.3,abs(d2)*${(WAVE / TAU).toFixed(5)})*smoothstep(.10,.35,amp_)*fine;
      c=mix(c,line_,max(ln,mid*.7)*${k.toFixed(2)});c=mix(c,foam_,max(cr,sp_)*${k.toFixed(2)});lit_=max(lit_,max(cr,sp_));}`;
const MOON = [.23, .055]; // which way the moon is, and how big
// uSkin: 1 snow, 2 wind, 3 how ginger the sea is, 4 moonlight, 5 whose, 6 somebody's dropped something in
export const surf = {
  // the sea. How dark it is, how thick the lines are and where they run all come out of the sum
  500: `vec2 q=vP.xz;vec2 su=vec2(q.x/${HALF * 2}.+.5,(q.y-(${ZA}.))/${ZB - ZA}.);vec4 w=vec4(0.),peb_=vec4(0.);vec2 eg=min(su,1.-su)*vec2(${HALF * 2}.,${ZB - ZA}.);float inn=smoothstep(1.,12.,min(eg.x,su.y*${ZB - ZA}.));if(inn>0.){${cubic('uPage', 'su', 'w')}if(uSkin[6]>.5)${cubic('uRelief', 'su', 'peb_')}w*=inn;peb_*=inn;if(q.y<-61.)w*=mix(1.,smoothstep(56.,30.,length((q-vec2(0.,-102.))*vec2(1.,1.15))),smoothstep(-61.,-66.,q.y));}
    float dz=uCam.z-q.y,pw=max(length(dFdx(q)),length(dFdy(q)))*.55,fine=smoothstep(.42,.16,pw);
    float am=length(w.xy);am=am/(1.+.55*am);float st=1.-exp(-w.z);
    float out_=smoothstep(${WALL}.+.5,${WALL}.-.5,q.y);
    // still water has the sky in it
    vec3 calm=mix(vec3(.74,.83,.82),vec3(.95,.79,.70),smoothstep(-2.,-50.,q.y));vec3 sea_=mix(vec3(.55,.72,.79),vec3(.25,.47,.63),smoothstep(-64.,-175.,q.y));sea_=mix(sea_,vec3(.13,.33,.52),smoothstep(-150.,-330.,q.y)*(1.-smoothstep(-420.,-900.,q.y)));sea_=mix(sea_,vec3(.93,.76,.67),smoothstep(-460.,-2200.,q.y));calm=mix(calm,sea_,out_);
    vec3 deep=mix(vec3(.17,.39,.58),vec3(.08,.23,.42),smoothstep(-4.,-58.,q.y));
    vec3 c=mix(calm,deep,clamp(st*1.08,0.,1.)*mix(.94,.75,out_));float lit_=0.,gd_=0.;vec3 line_=mix(vec3(.05,.13,.27),vec3(.36,.13,.08),uSkin[3]*.9),foam_=mix(vec3(.97,.95,.88),vec3(.99,.63,.31),uSkin[3]);
    // the lines a printer puts on any sea, further apart the nearer they are
    {float n_=log(max(dz,1.))*17.;float id=floor(n_);float len=vn(vec2((q.x+uTime*.35*(h11(id+3.)-.3))*7./dz+id*7.3,id*1.7));float th=smoothstep(.66,.86,len);float d=abs(fract(n_+.10*sin(q.x*26./dz+id))-.5);float aw=fwidth(n_)+.004;float ma_=atan(q.x-uCam.x,dz)-${MOON[0]};gd_=uSkin[4]*smoothstep(.62,.40,vn(vec2(ma_*34.+uTime*.25*(h11(id+5.)-.5),id*2.7))+abs(ma_)*(7.+3.5*sin(id*2.1)))*smoothstep(.30+aw,.30-aw*.3,d)*smoothstep(70.,130.,dz)*(1.-st*out_*.6);c=mix(c,mix(line_,vec3(.30,.48,.62),.6-.4*out_),smoothstep(.07*th+aw,.07*th-aw*.2,d)*step(.02,th)*(1.-st)*mix(.34,.40,out_)*smoothstep(700.,200.,dz));c=mix(c,mix(vec3(.99,.92,.68),vec3(.95,.62,.30),uSkin[5]*step(.5,fract(id*.5))),gd_);}
    ${crest('smoothstep(.04,1.,am)', 'atan(w.y,w.x)')}
    if(uSkin[6]>.5){float ap=length(peb_.xy);ap=ap/(1.+.8*ap);${crest('smoothstep(.05,.9,ap)*.8', 'atan(peb_.y,peb_.x)', .9)}}
    // it goes dark at the foot of the stones
    if(out_>.5)c=mix(c,line_,smoothstep(1.9,1.,abs(q.y-(${WALL}.)))*.0);else c*=mix(vec3(.72,.80,.88),vec3(1.),smoothstep(1.3,3.2,abs(q.y-(${WALL}.))));
    c*=mix(vec3(.70,.78,.86),vec3(1.),smoothstep(-2.5,-4.5,q.y)+step(8.,abs(q.x)+99.)*0.);
    emis=max(lit_*uSkin[3]*.64,gd_*.6)*uRoomT.x;ink=0.;lineS=.5*smoothstep(1800.,500.,dz);` + FLAT,
  // fitted stone. vK.z picks: 0 the wall, 1 the quay
  501: `bool top_=n.y>.5;vec2 q=top_?vP.xz*vec2(.42,.8):vec2(vP.x+vP.z,vP.y*1.5)*.42;vec2 ci=floor(q),cf=fract(q);float d1=9.,d2=9.;vec2 id=vec2(0.);for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 b_=vec2(i,j),o_=b_+.12+.76*h22(ci+b_)-cf;float d=dot(o_,o_);if(d<d1){d2=d1;d1=d;id=ci+b_;}else if(d<d2)d2=d;}float ed=sqrt(d2)-sqrt(d1),h=h21(id+3.);
    vec3 c=top_?mix(vec3(.86,.82,.72),vec3(.80,.77,.69),step(.6,h)):mix(vec3(.52,.55,.55),vec3(.62,.63,.60),h);if(!top_)c=mix(vec3(.30,.38,.44),c,smoothstep(.1,1.5,vP.y));
    ink=line(ed,.03)*(top_?.35:.8)*smoothstep(170.,40.,vZ);if(uSkin[1]>.5&&top_){c=vec3(.97,.96,.93);ink=0.;}lineS=.9;` + FLAT,
  // anything that's one flat colour
  502: `${PAL}vec3 c=P_[int(vK.z+.5)];if(vK.w>.5&&vK.w<1.5)c*=n.y>.5?1.:abs(n.x)>.6?.74:.88;if(vK.w>1.5&&vK.w<2.5)ink=line(abs(fract(uv.x)-.5),.07)*.6*smoothstep(80.,30.,vZ);if(uSkin[1]>.5&&n.y>.55&&vK.w>.5)c=vec3(.97,.96,.93);lineS=.95;` + FLAT,
  // boats that haven't got to the gate yet. There's nothing on the other side of it
  503: `${PAL}if(vP.z>${GATE}.+.12*sin(vP.x*3.+uTime*4.))discard;vec3 c=P_[int(vK.z+.5)];if(vK.w>1.5&&vK.w<2.5)ink=line(abs(fract(uv.x)-.5),.07)*.6*smoothstep(80.,30.,vZ);if(vK.w>2.2&&vK.w<2.4)c=mix(c,P_[7],step(abs(uv.y-.62),.13));lineS=.95;` + FLAT,
  // the top of the quay
  504: `vec3 c=mix(vec3(.90,.83,.69),vec3(.84,.74,.58),smoothstep(6.,30.,vP.z));ink=0.;if(uSkin[1]>.5){c=mix(vec3(.96,.95,.92),vec3(.84,.88,.90),smoothstep(4.,30.,vP.z));ink=0.;}lineS=.9;` + FLAT,
  // tiled roofs: rows of round tiles down the slope
  505: `vec3 c=mix(vec3(.36,.45,.53),vec3(.50,.59,.65),uv.y);float rx=abs(fract(uv.x)-.5);ink=max(line(abs(rx-.24),.045)*.9,line(abs(fract(uv.y*uTile.x)-.5),.05)*step(rx,.24)*.55)*smoothstep(90.,30.,vZ);c*=rx<.24?1.12:.86;if(uSkin[1]>.5){float s_=step(.16,vn(vec2(uv.x*.7,uv.y*3.))-.12*uv.y);c=mix(c,vec3(.97,.96,.93),s_);ink*=1.-s_*.8;}lineS=.9;` + FLAT,
  // paper with a light behind it. vK.w: how bright by day
  506: `vec3 c=mix(vec3(.96,.90,.76),vec3(1.,.84,.46),uRoomT.x);emis=uRoomT.x*1.6*(vK.w>0.?vK.w:1.);ink=line(abs(fract(uv.x)-.5),.05)*.5*smoothstep(60.,20.,vZ);lineS=.9;` + FLAT,
  // something cut out and stood up. How much of it there is in this dot goes along as less than no ink, and the edge gets made soft when it's printed
  507: `vec4 w=texture(uWords,uv);float cv_=clamp((w.a-.5)/max(fwidth(w.a),.35)+.5,0.,1.);if(cv_<.06)discard;vec3 c=w.rgb/w.a;if(uSkin[1]>.5&&vK.z>0.){float e_=.0068;if(texture(uWords,uv+vec2(0.,e_)).a>.5&&(texture(uWords,uv+vec2(0.,e_+vK.z)).a<.5||texture(uWords,uv+vec2(.004,e_+vK.z*.8)).a<.5))c=vec3(.97,.97,.95);}emis=uRoomT.x*vK.w*.4;lineS=0.;ink=cv_-1.;` + FLAT,
  // the plank along the bottom
  509: `vec3 c=vK.w>.5?mix(vec3(.72,.52,.34),vec3(.55,.38,.26),smoothstep(-.05,-.7,vO.y)):vec3(.90,.74,.52);float gr=vn(vec2(vO.x*.7,vO.z*14.+vO.y*9.));ink=0.;c*=mix(1.,.93,smoothstep(.55,.6,gr)-smoothstep(.66,.70,gr));if(uSkin[1]>.5&&vK.w<.5)c=vec3(.97,.96,.93);lineS=.8;` + FLAT,
};
export const cut = {};
function ukiyo(lib) { return /* glsl */`layout(location=0) out vec4 o; in vec2 vUv; uniform highp sampler2D tA; uniform sampler2D tB,tC,tPaper,uHaCard,uHaBlock; uniform vec2 uRes; uniform float uPx,uSeed,uAsp,uTime,uBoil; uniform vec3 uPal[5]; uniform mat4 uIPV; uniform vec3 uFw,uCam;
uniform vec4 uHaLamp; // where the lamp is on the page, how bright, how lit the lanterns are
uniform vec4 uHaPool; // the pool of light: where it falls, how big, how strong
uniform vec4 uHaTan;  // where its two edges touch, on the page
uniform vec4 uHaAir;  // night, snow, blank page, the horizon
uniform vec4 uHaMore,uHaMoon,uHaBook;
${lib}
float blob(vec2 p,vec2 a,vec2 b,float r){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-r;}
// long flat clouds with round ends, the kind that only exist in prints
float mist(vec2 q,float s){float d=9.;for(int i=0;i<4;i++){float f=float(i),h=h11(f*3.7+s),y=(f-1.5)*.0105,x=(h11(f*7.1+s)-.5)*.34,l=.08+.17*h;d=min(d,blob(q,vec2(x-l,y),vec2(x+l,y),.0058));}return d;}
float ridge(float a,float s){return .5*vn(vec2(a*9.+s,s))+.3*vn(vec2(a*21.+s,s+3.))+.2*vn(vec2(a*47.+s,s+7.));}
vec3 sky(vec3 d,out float ln,out float glow){ln=0.;glow=0.;float a=atan(d.x,-d.z),e=d.y/length(d.xz),nt=uHaAir.x,w=fwidth(e)+1e-5;
  float tp=max(.2,uHaAir.w),k=e/tp;vec3 c=mix(vec3(.92,.58,.49),vec3(.97,.77,.60),smoothstep(.0,.26,k));c=mix(c,vec3(.965,.91,.79),smoothstep(.20,.55,k));c=mix(c,vec3(.55,.72,.78),smoothstep(.62,.86,k));c=mix(c,vec3(.16,.35,.54),smoothstep(.80,.99,k));
  vec3 n=mix(vec3(.62,.55,.60),vec3(.38,.48,.62),smoothstep(.0,.25,k));n=mix(n,vec3(.17,.30,.48),smoothstep(.20,.62,k));n=mix(n,vec3(.06,.13,.27),smoothstep(.60,.98,k));c=mix(c,n,nt);
  // snow's on its way
  c=mix(c,mix(mix(vec3(.90,.80,.76),vec3(.80,.83,.85),smoothstep(.0,.5,k)),vec3(.50,.60,.68),smoothstep(.65,1.,k)),uHaAir.y*(1.-nt)*.75);
  // the moon comes up late
  {vec2 m=vec2(a-uHaMoon.x,e-uHaMoon.y);float r=length(m),R=uHaMoon.w;glow=smoothstep(R+w,R-w,r)*step(.001,uHaMoon.z);c=mix(c,mix(c,vec3(.95,.90,.74),.35),smoothstep(R*2.1+w*2.,R*2.1-w*2.,r)*uHaMoon.z*.6);c=mix(c,vec3(.99,.94,.77),glow);if(uHaMore.x>.01&&r<R){vec2 k=m/(R*.84*uHaMore.x)*vec2(90.,-90.)+vec2(90.,66.);if(k.x>1.&&k.y>1.&&k.x<179.&&k.y<123.){vec4 t=texture(uHaBlock,vec2((640.+k.x)/2048.,1.-(900.+k.y)/1024.));c=mix(c,t.rgb/max(t.a,.02),smoothstep(.25,.75,t.a));}}ln=max(ln,smoothstep(w*1.2,0.,abs(r-R))*.7*uHaMoon.z);}
  // hills, and the one everybody knows
  float am=a+.30-uHaMore.y,fu=.128-.42*pow(abs(am),.80)*.62-.02*smoothstep(.0,.2,abs(am));fu=max(fu,-.1)+.0030*vn(vec2(a*70.,1.));float top_=.121;fu=min(fu,top_+.0022*sin(a*330.));float h1=.018+.035*ridge(a,3.)*smoothstep(-.9,.3,abs(a+.25)),h2=.004+.030*ridge(a*1.6,8.)*smoothstep(.0,.55,abs(a-.10));
  vec3 mc=mix(mix(vec3(.45,.57,.66),vec3(.94,.72,.62),smoothstep(.10,.018,e)),mix(vec3(.12,.21,.36),vec3(.40,.44,.56),smoothstep(.10,.018,e)),nt);float sn=smoothstep(-.002,.002,e-.086-.017*vn(vec2(am*46.,2.))-.010*abs(fract(am*17.)-.5));mc=mix(mc,mix(vec3(.97,.95,.90),vec3(.66,.74,.84),nt),sn);
  float f0=smoothstep(w,-w,e-fu);c=mix(c,mc,f0);ln=max(ln,smoothstep(w*1.3,w*.2,abs(e-fu))*smoothstep(.040,.075,e));
  vec3 h1c=mix(mix(vec3(.49,.62,.66),vec3(.93,.76,.66),smoothstep(.045,.006,e)),mix(vec3(.13,.22,.36),vec3(.38,.42,.55),smoothstep(.045,.006,e)),nt);c=mix(c,h1c,smoothstep(w,-w,e-h1));ln=max(ln*step(h1,e),smoothstep(w*1.1,w*.1,abs(e-h1))*.7);
  vec3 h2c=mix(mix(vec3(.24,.40,.45),vec3(.66,.66,.63),smoothstep(.030,.002,e)),mix(vec3(.05,.11,.22),vec3(.24,.31,.44),smoothstep(.030,.002,e)),nt);c=mix(c,h2c,smoothstep(w,-w,e-h2));ln*=step(h2,e);ln=max(ln,smoothstep(w*1.1,w*.1,abs(e-h2))*.6);
  {float dm=mist(vec2(a+.20-uHaMore.z,e-.060),4.);dm=min(dm,mist(vec2(a-.36-uHaMore.z*1.6,e-.108),9.));float dw=fwidth(dm);vec3 cc=mix(vec3(.985,.90,.80),vec3(.40,.49,.63),nt);c=mix(c,cc,smoothstep(dw,-dw,dm));ln*=smoothstep(-dw,dw,dm);}
  if(e<0.)c=mix(vec3(.93,.76,.67),vec3(.40,.44,.56),nt);return c;}
vec3 night(vec3 c,float k){float y=dot(c,vec3(.35,.5,.15));vec3 n=c*vec3(.25,.37,.60)+vec3(.000,.020,.065);n=mix(n,vec3(.48,.64,.86)*y,.34*smoothstep(.60,.95,y));return mix(c,n,k);}
void main(){vec2 px=vUv*uRes/uPx,p1=uPx/uRes;vec4 pp=texture(tPaper,vUv*vec2(uAsp/1.6,1.)*.98+.005);
  vec4 h0=uIPV*vec4(vUv*2.-1.,-1.,1.),h1=uIPV*vec4(vUv*2.-1.,1.,1.);vec3 ro=h0.xyz/h0.w,rd=normalize(h1.xyz/h1.w-ro);
  // the colour blocks never sit quite true to the line block
  vec2 off=vec2(.55,-.40)*p1;vec4 A=texture(tA,vUv),A2=texture(tA,vUv+off);bool air=A2.z<=0.;float sl=0.,mg=0.;vec4 B=texture(tB,vUv+off);vec3 col;
  float lamp=0.,em=B.a*2.5;
  {float z=A.z<=0.?0.:A.z;vec3 wp=z>0.?ro+rd*z/dot(rd,uFw):ro+rd*(ro.y/max(1e-3,-rd.y));if(rd.y<-1e-3||z>0.){float r=length(wp.xz-uHaPool.xy);float wv=.35*(vn(wp.xz*1.3+uTime*.2)-.5);lamp=smoothstep(uHaPool.z+.12,uHaPool.z-.12,r+wv)*uHaPool.w;}}
  // the edge of something cut out: how much of this dot is it, and what's behind the rest
  float cov=air?1.:min(1.,B.r*2.),bn=0.,bs=0.,be=0.;vec3 bk=vec3(0.),sk_=vec3(0.);
  if(cov<.98)for(int i=0;i<8;i++){float a=float(i)*.7854+.39;vec2 u=vUv+off+vec2(cos(a),sin(a))*1.5*p1;vec4 q=texture(tA,u);if(q.z<=0.){bs+=1.;continue;}if(abs(q.w-A2.w)<.004)continue;vec4 b=texture(tB,u);if(b.r<.49)continue;bk+=texture(tC,u).rgb*b.g;be+=b.a*2.5;bn+=1.;}
  if(air||bs>0.)sk_=sky(rd,sl,mg);if(air)col=sk_;else{col=texture(tC,vUv+off).rgb*B.g;sl=0.;mg=0.;}
  {float n=0.;vec3 k=vec3(0.);for(int i=0;i<4;i++){vec2 u=vUv+off+vec2(i<2?1.:-1.,(i&1)==0?1.:-1.)*.62*p1;vec4 a=texture(tA,u);if(a.z>0.&&!air&&cov>.98&&abs(a.w-A2.w)>.004){vec4 b=texture(tB,u);if(b.r>.49){k+=texture(tC,u).rgb*b.g;n+=1.;}}}col=(col*4.+k)/(4.+n);}
  float nt=uHaAir.x,L=nt*(1.-lamp)*(1.-clamp(em,0.,1.));if(!air)col=night(col,L);
  // the light lies on things as one flat pale block
  if(!air)col=mix(col,vec3(1.,.93,.66),lamp*mix(.58,.22,dot(col,vec3(.3,.5,.2))));
  if(bn+bs>0.){vec3 g=bk/max(1.,bn);g=night(g,nt*(1.-lamp)*(1.-clamp(be/max(1.,bn),0.,1.)));g=mix(g,vec3(1.,.93,.66),lamp*mix(.58,.22,dot(g,vec3(.3,.5,.2))));col=mix(mix(g,sk_,bs/(bn+bs)),col,cov);}
  // lanterns: a halo with an edge to it
  if(uHaLamp.w>.01&&!air){float h=0.;for(int i=0;i<26;i++){float a=float(i)*2.4,r=sqrt((float(i)+.5)/26.)*13.;h+=max(0.,texture(tB,vUv+vec2(cos(a),sin(a))*r*p1).a-.26)*1.6*(1.2-r/22.);}h=h*2.5/26.*uHaLamp.w;float hq=.30*smoothstep(.03,.07,h)+.35*smoothstep(.14,.20,h);col=mix(col,col*vec3(1.6,1.25,.72)+vec3(.26,.16,.03),hq*(1.-clamp(em,0.,1.))*nt);}
  // the beam: from the lamp to the edges of the pool
  if(uHaLamp.z>.01){vec2 P=vUv*vec2(uAsp,1.),l=uHaLamp.xy*vec2(uAsp,1.),a=uHaTan.xy*vec2(uAsp,1.)-l,b=uHaTan.zw*vec2(uAsp,1.)-l,q=P-l;float D=a.x*b.y-a.y*b.x;float s=(q.x*b.y-q.y*b.x)/D,t=(a.x*q.y-a.y*q.x)/D,ws=fwidth(s)+1e-5,wt=fwidth(t)+1e-5,wu=fwidth(s+t)+1e-5;float in_=smoothstep(-ws,ws,s)*smoothstep(-wt,wt,t)*smoothstep(1.+wu,1.-wu,s+t)*(1.-lamp)*(air?1.:step(16.,A2.z));
    float k=in_*uHaLamp.z*mix(.55,.22,clamp(s+t,0.,1.));col=mix(col,vec3(1.,.94,.74),k*mix(.8,1.,nt));}
  // the line block. A line's fatter where the knife was slower
  float ln=0.;{float cz=A.z<=0.?9e3:A.z,near=mix(.55,1.,smoothstep(190.,35.,cz)),r=1.2*near*(.85+.55*vn(px*.021+3.));for(int i=0;i<8;i++){float a=float(i)*.7854+.2;vec2 e=vec2(cos(a),sin(a))*p1;for(int j=0;j<2;j++){vec2 u=vUv+e*r*(j==0?.55:1.25);vec4 n=texture(tA,u);float nz=n.z<=0.?9e3:n.z;ln+=step(.004,abs(n.w-A.w))*step(nz*1.0015,cz)*texture(tB,u).b*(j==0?1.:.6);}}ln=smoothstep(.6,2.6,ln);
    float dk=max(0.,(texture(tB,vUv).r-.5)*2.);ln=max(ln,air?0.:dk);ln=max(ln,sl);}
  vec3 lc=mix(vec3(.10,.13,.20),vec3(.17,.33,.50),smoothstep(60.,220.,A.z<=0.?300.:A.z));lc=mix(lc,vec3(.02,.05,.12),nt*(1.-lamp));col=mix(col,lc,clamp(ln*(.92+.2*(pp.r-.5)),0.,1.));
  // the grain of the plank, where the colour's flat
  {vec2 g=vUv*vec2(uAsp,1.);float y=g.y*46.+3.2*vn(vec2(g.x*1.1,g.y*2.3))+1.1*vn(vec2(g.x*5.,g.y*6.));float gr=vn(vec2(g.x*1.7,y*2.))*.6+.4*vn(vec2(g.x*4.,y*6.));float ring=smoothstep(.30,.0,abs(fract(y*.55)-.5));col*=1.+(.085*(gr-.5)-.035*ring*smoothstep(.45,.7,vn(g*2.1+9.)))*(1.-.5*ln);}
  col*=.965+.07*pp.r;col=mix(col,col*vec3(.96,.92,.84),pp.g*.18);
  if(uHaAir.y>.5){float f=0.;for(int k=0;k<3;k++){float s=float(k),sc=mix(20.,46.,s*.5);vec2 g=vUv*vec2(uAsp,1.)*sc;g.y+=uTime*(1.5-.25*s);g.x+=sin(uTime*.25+s*2.+floor(g.y)*0.)*.6+uTime*.22;vec2 c=floor(g),h=h22(c+s*37.);float r=length(fract(g)-.2-.6*h);f=max(f,smoothstep(.15,.10,r*(1.+.3*s))*step(.58,h21(c+s*11.)));}col=mix(col,vec3(.98,.97,.94),f*.95);}
  // whoever made this signs with a paw
  {bool ta=uAsp<1.;vec2 P=(ta?(vUv-vec2(1.,0.))*vec2(uAsp,1.)+vec2(.056,-.052):(vUv-1.)*vec2(uAsp,1.)+vec2(.078,.082))/(ta?.0125:.0185);if(max(abs(P.x),abs(P.y))<1.4){P=mat2(.999,.035,-.035,.999)*P;vec2 q=abs(P)-.78;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.2+.10*(vn(px*.35)-.5),a=fwidth(P.x)*1.1;float pw_=length((P-vec2(0.,-.30))*vec2(1.,1.22))-.40;pw_=min(pw_,length((P-vec2(-.56,.10))*vec2(1.2,1.))-.20);pw_=min(pw_,length((P-vec2(.56,.10))*vec2(1.2,1.))-.20);pw_=min(pw_,length((P-vec2(-.22,.50))*vec2(1.2,1.))-.215);pw_=min(pw_,length((P-vec2(.22,.50))*vec2(1.2,1.))-.215);col=mix(col,mix(vec3(.77,.20,.13),vec3(.97,.92,.82),smoothstep(a,-a,pw_))*mix(1.,.78,nt),smoothstep(a,-a,d));}}
  // his notebook, if he's holding it up
  if(uHaBook.w>.003){vec2 as_=vec2(uAsp,1.),P=(vUv-vec2(.5,.80))*as_;float hw=min(.42*uAsp,.62)*.5*2.;vec2 sz=vec2(hw,hw*.4)*.5;P.y-=(1.-uHaBook.w)*.7;P=mat2(.9992,.04,-.04,.9992)*P;vec2 b=P/sz*.5+.5;vec2 e=sz-abs(P);float a=fwidth(P.x)+1e-5,in_=smoothstep(-a,a,min(e.x,e.y));vec2 sh=sz-abs(P-vec2(.008,-.010));if(min(sh.x,sh.y)>0.)col*=mix(.72,1.,in_);if(in_>0.){vec3 k=texture(uHaCard,b).rgb*(.95+.08*pp.r);k=mix(k,vec3(.10,.13,.20),smoothstep(a*2.2,a*.8,min(e.x,e.y))*.9);col=mix(col,mix(k,k*vec3(.80,.86,.98),nt),in_);}}
  // margin, and the thin black frame inside it
  {vec2 h=vec2(uAsp,1.)*.5,q=abs(vUv-.5)*vec2(uAsp,1.)-h+.032*min(uAsp,1.);float wb=.0012*(vn(px*.03)-.5);float d=max(q.x,q.y)+wb,a=fwidth(d);col=mix(col,vec3(.10,.13,.20),smoothstep(.0030+a,.0030,abs(d+.001)));col=mix(col,uPal[4]*(.94+.09*pp.r)*mix(vec3(1.),vec3(.94,.90,.82),pp.g*.4),smoothstep(-a*.5,a,d-.0018));}
  o=vec4(clamp(col,0.,1.),1.);}`; }

// ---------------------------------------------------------------- the figures, all cut on one block
// where each of them is on the block: x, y, width, height
const CELL = { nape: [0, 0, 344, 300], quart: [344, 0, 344, 300], side: [0, 300, 344, 300], face: [344, 300, 344, 300], ear: [720, 0, 120, 150], ear2: [850, 0, 120, 150], blink: [720, 160, 180, 70], back: [1024, 404, 520, 516], tail: [1024, 924, 520, 96], leap: [1560, 404, 310, 470], sew: [260, 700, 160, 160], cast: [260, 860, 160, 164], book0: [420, 700, 110, 200], book1: [530, 700, 110, 200], gull0: [640, 790, 170, 110], gull1: [810, 790, 170, 110], net: [820, 900, 124, 124], curl: [640, 900, 180, 124], fish: [420, 910, 200, 90], pine: [1024, 0, 1024, 400] };
const INK = '#141b2b', GINGER = '#dd8a45', RUST = '#a4491f', CREAM = '#fbeeda', RED = '#c8402a';
function block(s) {
  const cv = document.createElement('canvas'); cv.width = 2048 * s; cv.height = 1024 * s; const x = cv.getContext('2d'); let sd = 7; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647; x.lineJoin = x.lineCap = 'round';
  const cell = (k, f) => { const [a, b, w, h] = CELL[k]; x.save(); x.setTransform(s, 0, 0, s, a * s, b * s); x.beginPath(); x.rect(1, 1, w - 2, h - 2); x.clip(); f(w, h); x.restore(); };
  // points along a smooth line through these
  const line_ = (p, shut, n = 14) => { const o = [], m = p.length, g = i => shut ? p[(i + m) % m] : p[clamp(i, 0, m - 1)]; for (let i = 0; i < (shut ? m : m - 1); i++) { const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t; o.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3))); } } if (!shut) o.push(p[m - 1]); return o; };
  const trace = q => { x.beginPath(); q.forEach((a, i) => i ? x.lineTo(a[0], a[1]) : x.moveTo(a[0], a[1])); };
  // a stroke that swells and thins. w(t): how wide
  const cutl = (p, w, c = INK, shut = false) => { const q = line_(p, shut), n = q.length, L = [], Rr = []; for (let i = 0; i < n; i++) { const a = q[shut ? (i + n - 1) % n : Math.max(0, i - 1)], b = q[shut ? (i + 1) % n : Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = w(i / (n - 1)) / 2; L.push([q[i][0] - dy / l * h, q[i][1] + dx / l * h]); Rr.push([q[i][0] + dy / l * h, q[i][1] - dx / l * h]); } if (shut) { L.push(L[0]); Rr.push(Rr[0]); } trace([...L, ...Rr.reverse()]); x.closePath(); x.fillStyle = c; x.fill(); };
  const taper = (w, a = 0, b = 0) => t => w * (a + (1 - a) * Math.min(1, t * 3.2)) * (b + (1 - b) * Math.min(1, (1 - t) * 1.6));
  const wob = (w, f = 3) => { const o = rn() * 9; return t => w * (.72 + .42 * Math.sin(t * TAU * f + o) * Math.sin(t * TAU * 2 + o)); };
  const form = (p, c, w = 8) => { const q = line_(p, true); trace(q); x.closePath(); x.fillStyle = c; x.fill(); if (w) cutl(p, wob(w), INK, true); return q; };
  const inside = (p, f) => { x.save(); trace(line_(p, true)); x.closePath(); x.clip(); f(); x.restore(); };
  const dot = (a, b, r, c, r2 = r) => { x.beginPath(); x.ellipse(a, b, r, r2, 0, 0, TAU); x.fillStyle = c; x.fill(); };

  // ---- the cat. A brush for it: pressed harder here and lighter there
  const press = (w, ...k) => t => { const a = clamp(t) * (k.length - 1), i = Math.min(k.length - 2, a | 0), f = a - i; return Math.max(.3, w * mix(k[i], k[i + 1], f * f * (3 - 2 * f))); };
  const hair = (a, b, dx, dy, bend, w, c) => cutl([[a, b], [a + dx * .5 - dy * bend, b + dy * .5 + dx * bend], [a + dx, b + dy]], press(w, .9, 1, .1), c);
  // an edge with fur on it: little tufts, all of them lying the way they'd lie
  const furry = (p, amp, pitch, lie = 1) => { const q = line_(p, true, 18), o = []; let run = 0, next = pitch * rn(); for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; o.push(a); run += l; if (run > next) { const m = amp(a[0], a[1]), s = dy * lie >= 0 ? 1 : -1, r = .45 + .75 * rn(); if (m > .3) { o.push([a[0] + dy / l * m * r * -1 + dx / l * s * m * .9, a[1] - dx / l * m * r * -1 + dy / l * s * m * .9]); } next = run + pitch * (.5 + rn()); } } return o; };
  // a tabby's stripe is a lot of dark hairs side by side
  const stripe = (p, w, c = RUST, n = 7) => { const q = line_(p, false, 10), m = q.length - 1; for (let j = 0; j < n; j++) { const o = (j / (n - 1) - .5) * w, e = Math.abs(j / (n - 1) - .5) * 2, a = Math.round(m * (.02 + .16 * e * rn() + .05 * rn())), b = Math.round(m * (1 - .30 * e * rn() - .12 * rn())), pts = []; for (let i = a; i <= b; i += Math.max(1, (b - a) >> 3)) { const u = q[Math.max(0, i - 1)], v = q[Math.min(m, i + 1)], dx = v[0] - u[0], dy = v[1] - u[1], l = Math.hypot(dx, dy) || 1, k = o * (.55 + .75 * Math.sin(PI * Math.min(1, i / m * 1.15 + .12))); pts.push([q[i][0] - dy / l * k, q[i][1] + dx / l * k]); } if (pts.length > 2) cutl(pts, press(w / n * 2.3, .12, 1, 1.1, .7, .06), c); if (j % 3 === 1 && w > 10) cutl(pts.slice(1, -1), press(2.2, .1, 1, .1), HAIR); } };
  const soft = (a, b, r, r2, c, k = 1) => { x.save(); x.translate(a, b); x.scale(1, r2 / r); const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, c + 'ff'); g.addColorStop(.35, c + 'c0'); g.addColorStop(1, c + '00'); x.globalAlpha = k; x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); x.restore(); };
  const HAIR = '#74301a', PALE = '#f2c48e';
  // the edge of a coat: short strokes laid along it one over another, each of them flicking out at the end
  const coat = (p, n, len, w, out) => { const q = line_(p, false, 20), m = q.length - 1, L = [0]; for (let i = 1; i <= m; i++) L.push(L[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])); const at_ = (d, o) => { let i = 1; while (i < m && L[i] < d) i++; const a = q[i - 1], b = q[i], l = L[i] - L[i - 1] || 1, f = (d - L[i - 1]) / l; return [a[0] + (b[0] - a[0]) * f - (b[1] - a[1]) / l * o, a[1] + (b[1] - a[1]) * f + (b[0] - a[0]) / l * o]; };
    for (let i = 0; i < n; i++) { const d = L[m] * (i + .5 * rn()) / n, l = len * (.7 + .6 * rn()), k = out * (.5 + .9 * rn()); cutl([at_(d, -k * .15), at_(d + l * .35, 0), at_(d + l * .7, k * .25), at_(d + l, k)], press(w * (.75 + .5 * rn()), .15, 1, .8, .08)); } };
  cell('back', () => {
    // she's facing the way in, so it's her back and a bit of her right side
    const B = [[188, 78], [148, 114], [114, 166], [99, 222], [96, 274], [78, 328], [46, 386], [27, 444], [42, 488], [92, 504], [170, 506], [290, 506], [400, 506], [440, 496], [454, 440], [450, 370], [444, 300], [438, 232], [430, 160], [406, 102], [364, 62], [312, 40], [250, 40]];
    // the front leg, on the far side of her
    const G_ = [[398, 210], [438, 256], [452, 330], [457, 410], [460, 462], [486, 470], [500, 482], [494, 494], [458, 498], [418, 490], [396, 400], [380, 290]]; form(G_, GINGER, 0); inside(G_, () => { soft(470, 484, 36, 26, CREAM, 1); soft(470, 484, 30, 20, CREAM, 1); for (const b of [292, 334, 376, 418]) stripe([[404, b], [428, b + 2], [456, b + 12]], 13, RUST, 5); }); cutl([[458, 452], [463, 464], [486, 469], [501, 482], [494, 494], [466, 497]], press(7, .2, .9, .6, 1, .3)); cutl([[480, 482], [484, 492]], press(3.5, .2, 1)); cutl([[434, 236], [447, 300], [456, 372], [459, 452]], press(7.5, .05, 1, .3, .8, .2));
    const E = furry(B, (a, b) => b > 494 || b < 60 ? 0 : 6 + 3 * Math.sin(a * .05 + b * .03), 13); trace(E); x.closePath(); x.fillStyle = GINGER; x.fill();
    x.save(); trace(E); x.closePath(); x.clip();
    soft(210, 250, 90, 290, '#c96f33', .6); soft(70, 440, 50, 90, PALE, .6); soft(330, 210, 70, 120, PALE, .35); soft(300, 512, 180, 50, PALE, .9); soft(380, 440, 70, 80, PALE, .5);
    // down the back
    stripe([[250, 60], [236, 130], [212, 210], [186, 296], [164, 380], [150, 470]], 26, RUST, 9);
    stripe([[214, 92], [196, 150], [172, 222], [146, 296], [124, 366]], 12, RUST, 5); stripe([[284, 92], [278, 160], [256, 232], [232, 306], [212, 372]], 12, RUST, 5);
    // round the ribs, the long way and the short way
    for (const [y, a, b, w] of [[108, 308, 410, 16], [148, 300, 432, 19], [192, 286, 440, 20], [236, 270, 440, 19], [278, 256, 392, 17]]) { const l = b - a; stripe([[a, y], [a + l * .32, y - 8], [a + l * .68, y + 4], [b, y + 38]], w, RUST, 8); }
    for (const [y, a, b, w] of [[120, 180, 122, 14], [168, 166, 100, 16], [216, 150, 88, 17], [264, 134, 78, 17], [314, 116, 60, 17], [366, 102, 34, 17], [420, 96, 22, 16]]) stripe([[a, y], [mix(a, b, .5), y + 6], [b, y + 34]], w, RUST, 6);
    // the haunch, and round that too
    const T_ = [[206, 506], [206, 440], [236, 368], [292, 320], [352, 312], [404, 344], [432, 402], [436, 458], [414, 506]]; x.save(); trace(line_(T_, true)); x.closePath(); x.clip(); x.fillStyle = GINGER; x.fillRect(190, 300, 260, 220); soft(326, 340, 110, 60, '#c96f33', .5); soft(330, 500, 130, 70, PALE, .9); for (const [r, w] of [[158, 20], [120, 20], [82, 17], [46, 13]]) stripe([-172, -138, -104, -70, -36, -8].map(g => [322 + Math.cos(g * PI / 180) * r * .74, 484 + Math.sin(g * PI / 180) * r]), w, RUST, 8); x.restore();
    for (let i = 0; i < 150; i++) { const b = 70 + 420 * rn(), a = 250 + (rn() - .5) * (b < 260 ? 270 : 400), s = (a - 240) / 200, l = 13 + 13 * rn(); hair(a, b, s * l * .6, l, .1 * s, 2.4, rn() < .5 ? PALE : HAIR); }
    x.restore();
    // where she sits on it
    form([[418, 482], [406, 498], [420, 510], [462, 512], [488, 508], [494, 496], [474, 484]], CREAM, 0); cutl([[416, 486], [408, 500], [426, 511], [466, 512], [490, 508], [494, 495], [476, 484], [446, 482]], press(7, .2, 1, .7, 1.1, .8, .5, .1)); cutl([[464, 498], [468, 510]], press(3.5, .2, 1)); cutl([[479, 495], [484, 506]], press(3.5, .2, 1));
    // the line. She's heavy, so it's heavy low down
    coat([[178, 86], [147, 115], [113, 166], [99, 222]], 9, 34, 6, 6); cutl([[104, 200], [97, 242], [94, 280], [84, 314]], press(7.5, .05, 1, .4, .05)); coat([[88, 302], [66, 352], [38, 404]], 7, 40, 7, 7); cutl([[46, 386], [30, 428], [30, 468], [52, 494], [96, 505], [170, 507], [230, 505]], press(10.5, .05, .55, 1.15, 1.2, .8, .45, .05));
    coat([[360, 60], [405, 101], [429, 159], [438, 220]], 9, 36, 6.5, -6); cutl([[427, 152], [436, 206], [441, 262]], press(6, .05, 1, .05));
    cutl([[232, 374], [262, 338], [306, 314], [354, 311], [404, 343], [432, 402], [437, 456], [424, 486]], press(8.5, .05, .5, 1, .5, .9, 1.25, .8, .2)); coat([[262, 340], [306, 315], [354, 312], [404, 344], [430, 396]], 9, 30, 4.5, -6); cutl([[206, 500], [203, 462], [212, 422]], press(7, .9, .9, .05));
    cutl([[212, 508], [280, 506], [350, 509], [412, 505]], press(8.5, .05, .9, .4, 1, .1)); cutl([[356, 214], [366, 252], [360, 292]], press(4.5, .05, 1, .05)); cutl([[300, 474], [342, 456], [388, 470]], press(4, .05, .9, .05));
    // a red cord round her neck, half lost in the fur
    const K_ = t => [mix(134, 402, t), 126 + 50 * Math.sin(PI * mix(.04, .96, t)) - 32 * t], KK = [0, .2, .4, .6, .8, 1].map(K_); cutl(KK, press(14, .5, 1, .95, 1, .5), INK); cutl(KK, press(9.5, .6, 1, .95, 1, .6), RED); for (let i = 0; i < 12; i++) { const [a, b] = K_((i + .5) / 12); cutl([[a - 3, b - 4], [a + 3, b + 4]], press(1.8, .2, 1, .2), '#8d2a1c'); }
    for (const [w, c, d] of [[10, INK, 0], [6, RED, 1.5]]) { cutl([[230, 168], [220, 184], [224, 206 - d]], press(w, .7, .9, 1), c); cutl([[238, 168], [248, 182], [248, 199 - d]], press(w, .7, .9, 1), c); } form([[224, 160], [240, 158], [247, 167], [238, 177], [224, 174]], RED, 3);
    for (let i = 0; i < 34; i++) { const t = (i + rn()) / 34; if (Math.abs(t - .36) < .07) continue; const [a, b] = K_(t); hair(a - (t - .5) * 6, b - 17 - 8 * rn(), (t - .5) * (6 + 14 * rn()), 17 + 15 * rn(), .1 * (rn() - .5), 4.6, rn() < .22 ? HAIR : GINGER); }
  });
  // the backs of her ears. One lying easy, one that's heard something
  cell('ear', () => { const P = [[10, 134], [13, 100], [27, 66], [50, 36], [62, 31], [73, 40], [90, 74], [103, 110], [108, 138]]; form([...P, [60, 150]], GINGER, 0); inside([...P, [60, 150]], () => { soft(62, 34, 56, 56, '#8f3c1c', 1); soft(20, 124, 24, 44, PALE, .9); for (let i = 0; i < 18; i++) { const a = 26 + 68 * rn(); hair(a, 78 + 50 * rn(), (60 - a) * .12, -18 - 8 * rn(), 0, 2.4, rn() < .5 ? HAIR : PALE); } });
    cutl([[9, 132], [12, 101], [26, 66], [50, 35], [60, 30]], press(7, .1, 1.1, .7, 1, .6)); cutl([[54, 32], [64, 30], [74, 41], [91, 74], [104, 110], [109, 134]], press(8.5, .4, .8, 1.2, .7, 1, .1)); for (const [a, b] of [[17, 118], [22, 108], [28, 102], [33, 98]]) hair(a, b, -14, -10, .2, 3, INK); });
  cell('ear2', () => { const P = [[18, 136], [12, 104], [21, 68], [42, 34], [52, 32], [68, 68], [80, 108], [86, 138]]; form([...P, [50, 150]], GINGER, 0); inside([...P, [50, 150]], () => { soft(66, 56, 34, 60, '#8f3c1c', .9); const I = [[8, 142], [14, 104], [24, 70], [44, 36], [52, 66], [50, 104], [40, 142]]; form(I, '#e3a48c', 0); inside(I, () => { soft(38, 84, 18, 50, '#a9543f', .9); for (let i = 0; i < 8; i++) hair(14 + i * 3, 136 - i * 5, 12 + 4 * rn(), -24 - 8 * rn(), .1, 4, CREAM); }); cutl([[44, 36], [53, 66], [51, 104], [42, 134]], press(4, .3, 1, .8, .1)); });
    cutl([[17, 134], [11, 104], [20, 68], [42, 34]], press(7, .1, 1.1, .7, 1)); cutl([[40, 35], [52, 31], [69, 68], [81, 108], [87, 134]], press(8.5, .6, .8, 1.2, .8, .1)); });
  // the top of her head, from behind. It hasn't got a line under it, it goes down into the shoulders
  const skull = (H, cut, marks, lines) => { const E = furry(H, cut, 13); trace(E); x.closePath(); x.fillStyle = GINGER; x.fill(); x.save(); trace(E); x.closePath(); x.clip(); marks(); x.restore(); lines(); };
  const nape_ = (n, a0, a1) => { for (let i = 0; i < n; i++) { const a = mix(a0, a1, (i + rn()) / n), b = 236 + 14 * Math.sin((a - a0) / (a1 - a0) * PI) + 8 * rn(); const u = rn(); hair(a, b - 10 - (u < .4 ? 26 * rn() : 0), (a - 170) * (.04 + .08 * rn()), 13 + 13 * rn(), .08 * (rn() - .5), u < .4 ? 3 : 4.4, u < .3 ? HAIR : u < .4 ? PALE : GINGER); } };
  cell('nape', () => { const H = [[94, 246], [58, 224], [42, 192], [47, 152], [66, 118], [98, 92], [136, 80], [178, 77], [222, 84], [262, 104], [288, 138], [298, 180], [286, 214], [254, 244], [212, 260], [168, 264], [126, 259]];
    for (const [a, b, c, d] of [[56, 196, 12, 206], [60, 206, 20, 226], [290, 186, 330, 192], [286, 198, 324, 214]]) cutl([[a, b], [(a + c) / 2, (b + d) / 2 - 5], [c, d]], press(3.4, .6, .9, .1));
    skull(H, (a, b) => b > 236 ? 6 : b > 150 ? 8 : 2.5, () => { soft(174, 116, 110, 64, '#c96f33', .6); soft(62, 206, 40, 44, PALE, .9); soft(280, 200, 38, 48, PALE, .85);
      stripe([[174, 78], [176, 122], [171, 170], [168, 236]], 20, RUST, 8); stripe([[146, 80], [139, 124], [141, 170], [147, 216]], 13, RUST, 5); stripe([[204, 82], [211, 124], [204, 172], [195, 218]], 13, RUST, 5); stripe([[116, 90], [104, 128], [109, 168], [124, 200]], 12, RUST, 5); stripe([[234, 94], [246, 130], [240, 170], [224, 204]], 12, RUST, 5); stripe([[44, 158], [70, 166], [90, 190], [104, 226]], 12, RUST, 5); stripe([[296, 156], [272, 166], [254, 190], [240, 226]], 12, RUST, 5); stripe([[46, 196], [68, 204], [86, 226]], 9, RUST, 4); stripe([[296, 194], [276, 202], [260, 226]], 9, RUST, 4);
      for (let i = 0; i < 50; i++) { const a = 64 + 218 * rn(), b = 90 + 140 * rn(), s = (a - 170) / 100; hair(a, b, s * 5, 13 + 8 * rn(), 0, 2.4, rn() < .5 ? PALE : HAIR); } },
      () => { cutl([[80, 104], [104, 88], [136, 79], [178, 76], [222, 83], [258, 100]], press(7.5, .1, 1, .6, 1.1, .7, 1, .1)); cutl([[84, 100], [62, 122], [46, 154], [41, 186]], press(8, .1, 1.1, .8, .2)); coat([[46, 156], [41, 192], [58, 226], [92, 248]], 8, 28, 6, 7); cutl([[256, 98], [282, 126], [296, 162], [299, 188]], press(8, .1, 1.1, .8, .2)); coat([[295, 160], [298, 184], [286, 214], [256, 244]], 8, 28, 6, -7); nape_(26, 92, 250); }); });
  // turning to see
  cell('quart', () => { const H = [[110, 250], [78, 236], [48, 214], [35, 184], [42, 154], [56, 134], [64, 114], [90, 92], [134, 79], [184, 77], [234, 88], [270, 114], [292, 152], [294, 192], [274, 228], [240, 250], [198, 262], [156, 262]];
    for (const [a, b] of [[-8, 172], [-12, 194], [0, 216]]) cutl([[70, 188 + (b - 194) * .2], [32, mix(190, b, .55) - 5], [a, b]], press(3.6, .9, 1, .15));
    skull(H, (a, b) => b > 238 ? 6 : b > 160 ? 8 : 2.5, () => { soft(196, 114, 104, 64, '#c96f33', .6); soft(58, 200, 46, 44, CREAM, 1); soft(280, 200, 34, 50, PALE, .7);
      stripe([[170, 78], [200, 118], [208, 170], [200, 236]], 20, RUST, 8); stripe([[142, 80], [166, 120], [174, 170], [172, 222]], 13, RUST, 5); stripe([[204, 80], [234, 122], [240, 170], [226, 218]], 13, RUST, 5); stripe([[114, 86], [130, 120], [138, 162], [140, 204]], 12, RUST, 5); stripe([[238, 92], [264, 134], [268, 174], [254, 210]], 11, RUST, 5); stripe([[58, 148], [88, 154], [110, 176], [120, 214]], 12, RUST, 5); stripe([[56, 180], [80, 184], [96, 202], [106, 230]], 10, RUST, 4);
      for (let i = 0; i < 44; i++) { const a = 80 + 200 * rn(), b = 90 + 140 * rn(), s = (a - 190) / 100; hair(a, b, s * 5, 13 + 8 * rn(), 0, 2.4, rn() < .5 ? PALE : HAIR); } },
      () => { cutl([[86, 94], [108, 84], [136, 78], [184, 76], [234, 87], [264, 108]], press(7.5, .1, 1, .6, 1.1, .7, 1, .1)); cutl([[94, 89], [66, 110], [57, 132], [42, 154], [35, 180]], press(8, .1, 1, .6, 1.1, .3)); coat([[40, 158], [34, 184], [48, 214], [80, 238], [108, 250]], 9, 28, 6, 7); cutl([[260, 106], [288, 142], [295, 180]], press(8, .1, 1.1, .3)); coat([[292, 160], [295, 190], [276, 228], [246, 248]], 8, 28, 6, -7); nape_(24, 108, 240); }); });
  // turned as far as she'll turn for a boat
  cell('side', () => { const H = [[128, 252], [102, 240], [84, 230], [64, 228], [46, 220], [40, 206], [41, 190], [50, 174], [58, 156], [66, 134], [82, 110], [110, 90], [150, 78], [198, 77], [246, 90], [278, 120], [294, 162], [290, 204], [266, 236], [228, 256], [184, 264], [156, 260]];
    skull(H, (a, b) => b > 238 ? 6 : a > 200 && b > 150 ? 8 : a < 130 ? 0 : 2.5, () => { soft(206, 114, 104, 64, '#c96f33', .6); for (const k of [1, 1]) soft(58, 216, 40, 34, CREAM, k); soft(120, 224, 40, 34, PALE, .8);
      stripe([[160, 79], [206, 118], [232, 170], [228, 236]], 18, RUST, 7); stripe([[132, 82], [168, 122], [194, 170], [198, 228]], 13, RUST, 5); stripe([[194, 79], [244, 122], [264, 170], [252, 222]], 12, RUST, 5); stripe([[106, 94], [128, 116], [142, 144]], 11, RUST, 5); stripe([[90, 164], [122, 162], [152, 180], [166, 218]], 12, RUST, 6); stripe([[96, 190], [122, 194], [142, 210], [152, 240]], 10, RUST, 5);
      for (let i = 0; i < 44; i++) { const a = 120 + 164 * rn(), b = 90 + 140 * rn(), s = (a - 150) / 100; hair(a, b, 5 + s * 5, 13 + 8 * rn(), 0, 2.4, rn() < .5 ? PALE : HAIR); } },
      () => { cutl([[100, 94], [124, 84], [150, 77], [198, 76], [246, 89], [272, 112]], press(7.5, .1, 1, .6, 1.1, .7, 1, .1)); cutl([[106, 91], [81, 110], [65, 134], [57, 156]], press(7.5, .1, 1.1, .6, .2)); cutl([[59, 150], [50, 172], [41, 186]], press(5.5, .2, .9, .6)); form([[37, 187], [43, 183], [51, 188], [46, 196], [39, 197]], '#b5503f', 0); cutl([[42, 183], [37, 188], [38, 197], [46, 196]], press(4, .4, 1, .3)); cutl([[39, 197], [40, 210], [50, 222], [68, 229], [86, 231]], press(6, .6, 1, .8, .1)); cutl([[43, 206], [56, 211], [68, 206]], press(3.6, .7, 1, .1)); cutl([[266, 108], [290, 146], [296, 186]], press(8, .1, 1.1, .3)); coat([[294, 164], [292, 200], [268, 236], [240, 252]], 8, 28, 6, -7);
        // the cheek comes in front of the rest of it
        coat([[92, 172], [82, 200], [92, 230], [116, 248], [134, 256]], 9, 24, 4.6, 7); dot(67, 162, 5, '#e2b53a', 3.6); dot(65, 162, 2, INK, 3.6); cutl([[59, 160], [68, 157], [82, 157]], press(5.5, .5, 1.1, .1)); cutl([[62, 167], [70, 167], [77, 163]], press(2.6, .4, 1, .1));
        for (const [a, b] of [[0, 186], [-6, 206], [4, 226]]) cutl([[60, 206 + (b - 206) * .15], [32, mix(206, b, .55) - 4], [a, b]], press(3.4, .9, 1, .15)); for (const [a, b] of [[58, 201], [66, 205], [60, 210]]) dot(a, b, 1.7, INK); nape_(22, 132, 238); }); });
  // round over her shoulder, at you
  cell('face', () => { const H = [[106, 252], [70, 236], [46, 206], [42, 170], [56, 132], [84, 102], [126, 84], [176, 80], [222, 88], [258, 108], [278, 138], [286, 172], [280, 204], [262, 226], [240, 238], [220, 250], [194, 256], [168, 262], [136, 262]];
    const e_ = (p, inn, k) => { form([...p, [170, 140]], GINGER, 0); form(inn, '#dda089', 0); inside(inn, () => { soft(k[0], k[1], 22, 34, '#a9543f', .7); }); };
    e_([[62, 128], [50, 90], [50, 48], [62, 42], [98, 66], [124, 92]], [[72, 118], [63, 86], [62, 60], [82, 74], [102, 94]], [78, 100]); e_([[266, 126], [280, 92], [282, 52], [270, 45], [242, 66], [220, 92]], [[258, 116], [268, 88], [270, 62], [254, 76], [240, 98]], [258, 100]);
    for (let i = 0; i < 7; i++) { hair(68 + i * 6, 122 - i * 4, 3 + i * 1.5, -32 + 2 * i, .1, 4.4, CREAM); hair(262 - i * 5, 122 - i * 3, -2 - i, -30 + 2 * i, -.1, 4.4, CREAM); }
    cutl([[60, 126], [49, 91], [49, 48], [58, 42]], press(8, .1, 1.1, .8, .8)); cutl([[56, 43], [66, 44], [98, 66], [122, 90]], press(8, .7, 1.1, .8, .1)); cutl([[269, 124], [281, 92], [283, 52], [274, 45]], press(8, .1, 1.1, .8, .8)); cutl([[277, 46], [266, 47], [242, 66], [222, 90]], press(8, .7, 1.1, .8, .1));
    skull(H, (a, b) => b > 236 ? 6 : b > 150 ? 8 : 2, () => { soft(180, 96, 90, 40, '#c96f33', .6); for (const k of [1, 1]) soft(196, 226, 62, 44, CREAM, k); soft(64, 214, 44, 44, CREAM, .9); soft(272, 206, 26, 44, CREAM, .8); form([[188, 146], [200, 176], [216, 200], [194, 214], [166, 202], [178, 174]], CREAM, 0);
      stripe([[182, 84], [186, 106], [188, 134]], 13, RUST, 5); stripe([[152, 86], [160, 108], [172, 134]], 12, RUST, 5); stripe([[212, 88], [210, 108], [203, 134]], 11, RUST, 5); stripe([[122, 92], [134, 112], [150, 130]], 11, RUST, 5); stripe([[240, 98], [234, 114], [222, 130]], 10, RUST, 5); stripe([[104, 158], [84, 158], [48, 170]], 11, RUST, 5); stripe([[108, 184], [84, 188], [50, 206]], 11, RUST, 5); stripe([[116, 208], [94, 216], [72, 234]], 9, RUST, 5); stripe([[252, 164], [268, 164], [286, 172]], 9, RUST, 4); stripe([[250, 188], [266, 190], [282, 202]], 8, RUST, 4);
      for (let i = 0; i < 30; i++) { const a = 60 + 70 * rn(), b = 120 + 110 * rn(); hair(a, b, -9 - 5 * rn(), 9 + 5 * rn(), 0, 2.4, rn() < .5 ? PALE : HAIR); } },
      () => { // it doesn't miss much
        for (const [c, d, w, s] of [[140, 164, 27, 1], [233, 166, 20, -1]]) { const g = a => c + s * a * w / 27, E = [[g(27), d + 10], [g(16), d - 5], [g(0), d - 13], [g(-16), d - 11], [g(-27), d - 2], [g(-20), d + 11], [g(0), d + 17], [g(16), d + 15]]; form(E, '#e8c24c', 0); inside(E, () => { soft(c, d + 16, 32, 13, '#b97a24', .8); dot(g(1), d + 1, 6.2 * (w / 27), INK, 14); dot(g(-4), d - 5, 2.6, '#fffdf0'); }); cutl([[g(33), d + 17], [g(26), d + 8], [g(15), d - 7], [g(0), d - 15], [g(-17), d - 13], [g(-31), d - 3]], press(8.5, .2, .9, 1.1, 1.1, .8, .1)); cutl([[g(28), d + 11], [g(14), d + 17], [g(-4), d + 18], [g(-20), d + 12], [g(-28), d - 1]], press(3.6, .5, .9, 1, .4)); }
        form([[182, 194], [195, 190], [208, 194], [203, 203], [195, 208], [187, 203]], '#b9604e', 0); cutl([[180, 195], [195, 189], [210, 195]], press(4, .3, 1, .3)); cutl([[182, 197], [195, 209], [208, 197]], press(3.4, .2, 1, .2)); cutl([[195, 208], [194, 217], [184, 223], [174, 220]], press(4.6, .8, 1, .7, .1)); cutl([[194, 217], [205, 223], [214, 219]], press(4.6, .6, .9, .1)); cutl([[186, 234], [196, 236], [206, 233]], press(3, .1, 1, .1));
        for (const [a, b] of [[164, 205], [154, 210], [166, 214], [222, 205], [230, 210], [220, 214]]) dot(a, b, 1.8, INK); for (const [b, c, d] of [[204, 184, 0], [210, 210, 2], [216, 236, 6]]) { cutl([[160, b], [98, mix(b, c, .55) - 6], [22, c + d]], press(3.6, .7, 1, .15)); cutl([[226, b], [276, mix(b, c, .55) - 5], [330, c + d]], press(3.6, .7, 1, .15)); }
        cutl([[90, 100], [126, 84], [176, 79], [222, 88], [250, 102]], press(7.5, .2, 1.1, .7, 1, .1)); cutl([[86, 102], [56, 134], [42, 170], [43, 196]], press(8, .1, 1.1, .9, .2)); coat([[43, 180], [46, 206], [68, 236], [104, 252]], 9, 28, 6, 8); cutl([[256, 108], [279, 138], [287, 172], [285, 190]], press(8, .1, 1.1, .8, .2)); coat([[286, 176], [280, 206], [258, 230], [236, 242]], 7, 24, 5.4, -7); nape_(18, 110, 236); }); });
  // a slow blink. It means she likes you
  cell('blink', () => { for (const [c, d, w, s] of [[40, 34, 27, 1], [133, 36, 20, -1]]) { const g = a => c + s * a * w / 27; form([[g(30), d + 12], [g(14), d - 10], [g(-14), d - 14], [g(-31), d - 2], [g(-20), d + 15], [g(10), d + 20]], '#dd9350', 0); cutl([[g(32), d + 12], [g(18), d + 14], [g(0), d + 13], [g(-18), d + 7], [g(-32), d - 2]], press(6.5, .2, 1.1, 1, .9, .1)); cutl([[g(14), d - 6], [g(0), d - 9], [g(-16), d - 6]], press(2.4, .1, 1, .1), HAIR); } });
  // her tail, out straight. It gets bent later on
  cell('tail', w_ => { const T = t => 27 - 5 * t, up = [], dn = []; for (let i = 0; i <= 12; i++) { const t = i / 12, a = 8 + t * 474; up.push([a, 48 - T(t) - 2 * rn()]); dn.push([a, 48 + T(t) + 2 * rn()]); }
    const E = furry([...up.reverse(), [2, 48], ...dn, [506, 60], [513, 47], [505, 34]].reverse(), a => a > 470 ? 4 : 5, 17, 0); x.save(); trace(E); x.closePath(); x.clip(); x.fillStyle = GINGER; x.fillRect(0, 0, 520, 96); { const g = x.createLinearGradient(0, 20, 0, 80); g.addColorStop(0, '#c96f33'); g.addColorStop(.6, GINGER); g.addColorStop(1, PALE); x.globalAlpha = .7; x.fillStyle = g; x.fillRect(0, 0, 520, 96); x.globalAlpha = 1; }
    for (let i = 0; i < 9; i++) { const a = 54 + i * 47, l = 6 * (rn() - .5); stripe([[a - 5, 16], [a + 7 + l, 34], [a + 8 + l, 56], [a - 3, 80]], 17 + 3 * (i % 2), RUST, 7); } soft(500, 48, 34, 44, '#7a3319', .95); for (let i = 0; i < 60; i++) hair(10 + 480 * rn(), 24 + 46 * rn(), 14 + 9 * rn(), 3 * (rn() - .5), 0, 2.4, rn() < .5 ? PALE : HAIR); x.restore();
    const a = dn.map(p => [p[0], p[1] + 1]), b = up.slice().reverse().map(p => [p[0], p[1] - 1]); cutl(a, press(11, .2, 1, 1.3, .8, 1.2, 1, .9)); cutl(b, press(9, .2, 1, .5, 1.1, .7, 1, .9)); cutl([a[12], [507, 61], [514, 47], [506, 33], b[12]], press(10, .9, 1.1, .8, .9)); for (let i = 0; i < 9; i++) { const q = 60 + i * 50 + 14 * rn(); if (i % 3) hair(q, 70, 15, 7, 0, 4, INK); else hair(q, 26, 15, -6, 0, 4, INK); } });
  // going, going
  cell('leap', () => { const LB = [[150, 92], [128, 130], [118, 190], [112, 250], [104, 306], [112, 350], [150, 366], [190, 352], [200, 306], [196, 250], [192, 190], [186, 132]];
    const T = [[150, 344], [164, 388], [206, 412], [236, 446]]; cutl(T, t => 38 - 8 * t, INK); dot(236, 446, 15, INK); cutl(T, t => 27 - 6 * t, GINGER); dot(236, 446, 10, '#7a3319'); for (const [a, b, c, d] of [[146, 366, 174, 358], [160, 392, 180, 374], [186, 412, 196, 390], [210, 428, 226, 408]]) cutl([[a, b], [(a + c) / 2 + 3, (b + d) / 2 + 3], [c, d]], press(9, .4, 1, .4), RUST);
    for (const F of [[[134, 150], [104, 118], [92, 70], [78, 40], [84, 24], [102, 26], [116, 62], [134, 100], [156, 128]], [[176, 146], [202, 112], [212, 62], [226, 30], [242, 26], [248, 42], [236, 74], [226, 118], [200, 156]]]) { form(F, GINGER, 0); cutl(F, press(10, .1, 1, .7, 1.2, .8, 1, .6, .1), INK); }
    for (const [a, b, c, d] of [[96, 62, 114, 56], [104, 88, 124, 80], [216, 60, 236, 68], [208, 90, 230, 98]]) cutl([[a, b], [(a + c) / 2, (b + d) / 2 + 3], [c, d]], press(9, .5, 1, .5), RUST);
    for (const K of [[[116, 280], [84, 300], [66, 340], [74, 380], [58, 410], [66, 424], [86, 420], [100, 384], [112, 356], [140, 340]], [[186, 276], [222, 296], [238, 334], [226, 372], [240, 402], [230, 416], [210, 410], [198, 374], [188, 350], [164, 338]]]) { form(K, GINGER, 0); cutl(K, press(11, .1, 1.1, 1, .8, 1.2, .8, 1, .1), INK); }
    for (const [a, b, c, d] of [[72, 330, 96, 338], [80, 304, 108, 316], [76, 378, 98, 386], [232, 326, 208, 336], [220, 302, 194, 314], [224, 368, 202, 376]]) cutl([[a, b], [(a + c) / 2, (b + d) / 2 - 3], [c, d]], press(10, .4, 1.1, .3), RUST);
    const E = furry(LB, () => 5, 13); trace(E); x.closePath(); x.fillStyle = GINGER; x.fill(); x.save(); trace(E); x.closePath(); x.clip(); soft(156, 220, 36, 150, '#c96f33', .6); stripe([[158, 100], [156, 180], [152, 260], [152, 352]], 18, RUST, 7); for (let i = 0; i < 7; i++) { const b = 146 + i * 28; stripe([[146, b], [130, b + 4], [104, b + 22]], 12, RUST, 5); stripe([[166, b - 3], [182, b], [208, b + 18]], 12, RUST, 5); } x.restore();
    cutl([[146, 100], [128, 132], [118, 190], [112, 250], [104, 300]], press(11, .2, 1.1, .7, 1.1, .1)); cutl([[186, 128], [193, 190], [197, 250], [201, 300]], press(11, .2, 1.1, .7, .1));
    for (const s of [-1, 1]) { const g = a => 160 + s * a, P = [[g(52), 76], [g(55), 50], [g(47), 26], [g(40), 25], [g(24), 38], [g(10), 58]]; form(P, '#a04a22', 0); cutl(P, press(9, .2, 1.1, .8, .8, 1, .2), INK); }
    const HH = [[108, 92], [116, 64], [140, 50], [168, 47], [196, 56], [212, 82], [206, 108], [184, 122], [152, 126], [122, 116]], K = furry(HH, (a, b) => b > 84 ? 5 : 1, 11); trace(K); x.closePath(); x.fillStyle = GINGER; x.fill(); x.save(); trace(K); x.closePath(); x.clip(); for (const a of [-34, -17, 0, 17, 34]) stripe([[160 + a * .8, 46], [160 + a * 1.1, 76], [160 + a, 108]], 9, RUST, 4); x.restore(); cutl([[112, 102], [109, 80], [122, 60], [142, 49], [170, 46], [198, 57], [212, 82], [207, 106]], press(10, .1, 1.2, .9, .7, 1, 1.2, .1)); cutl([[126, 122], [156, 134], [190, 120]], press(12, .5, 1, .5), INK); cutl([[127, 122], [156, 133], [189, 120]], press(7, .5, 1, .5), RED); });
  // asleep, a long way up
  cell('curl', () => { const c = '#33466a', d = '#fbf0cc'; dot(96, 76, 70, c, 38); dot(46, 66, 32, c, 28); for (const [a, b] of [[24, 48], [58, 40]]) { x.beginPath(); x.moveTo(a - 10, b + 6); x.lineTo(a - 2, b - 24); x.lineTo(a + 14, b + 2); x.closePath(); x.fillStyle = c; x.fill(); } cutl([[156, 74], [150, 104], [104, 112], [56, 104], [34, 92]], t => 19 - 7 * t, d); cutl([[158, 72], [152, 100], [104, 107], [56, 99], [38, 88]], t => 17 - 5 * t, c); cutl([[30, 70], [38, 75], [47, 71]], taper(4, .4, .4), d); cutl([[54, 76], [62, 80], [70, 75]], taper(4, .4, .4), d); cutl([[96, 46], [118, 66], [120, 92]], taper(5, .2, .1), d); });
  // the man who mends nets
  const hat = (a, b, w, h) => { const P = [[a - w, b], [a - w * .4, b - h * .62], [a, b - h], [a + w * .4, b - h * .62], [a + w, b], [a, b + h * .28]]; form(P, '#e6cc8c', 5); for (const k of [-.55, -.2, .18, .52]) cutl([[a, b - h * .9], [a + k * w * .7, b - h * .3], [a + k * w * 1.2, b + h * .12]], taper(2.6, .4, .6)); };
  cell('sew', () => { form([[98, 150], [84, 120], [110, 98], [142, 118], [154, 148], [126, 156]], '#7d5a45', 5); for (let i = 0; i < 5; i++) { cutl([[90 + i * 13, 148], [100 + i * 10, 124], [114 + i * 4, 104]], taper(2.4, 1, 1), '#d9c39a'); cutl([[90, 118 + i * 8], [118, 108 + i * 10], [148, 124 + i * 6]], taper(2.4, 1, 1), '#d9c39a'); } form([[30, 152], [24, 104], [44, 68], [72, 64], [98, 84], [112, 116], [96, 134], [100, 152], [64, 158]], '#35618f', 6); cutl([[62, 72], [66, 110], [60, 150]], taper(4, .5, .5)); cutl([[92, 90], [84, 112], [104, 124]], taper(4, .5, .5)); for (const [a, b] of [[44, 100], [48, 128], [78, 100], [78, 134]]) { dot(a, b, 6, '#f2ead6'); dot(a, b, 3, '#35618f'); } hat(66, 58, 46, 44); });
  cell('cast', () => { form([[56, 158], [58, 118], [80, 108], [104, 118], [110, 158], [92, 158], [82, 134], [74, 158]], '#e8d3b0', 5); form([[44, 122], [50, 84], [34, 58], [18, 32], [30, 22], [54, 46], [80, 62], [108, 46], [130, 20], [142, 30], [126, 60], [112, 86], [116, 124], [80, 132]], '#35618f', 6); for (const [a, b] of [[64, 100], [94, 100], [80, 84]]) { dot(a, b, 6, '#f2ead6'); dot(a, b, 3, '#35618f'); } hat(80, 52, 40, 38); });
  // and the one who's writing it all down
  for (const k of [0, 1]) cell('book' + k, () => { form([[30, 196], [26, 130], [34, 96], [76, 96], [88, 130], [90, 196]], '#8d9aa0', 6); for (const a of [40, 52, 64, 76]) cutl([[a, 104], [a + (a - 58) * .15, 150], [a + (a - 58) * .3, 192]], taper(3, .6, .8), '#59666f'); form([[26, 112], [20, 76], [36, 50], [58, 44], [80, 50], [92, 76], [86, 112], [56, 120]], '#28324a', 6); cutl([[58, 48], [57, 80], [58, 114]], taper(4, .5, .5), '#59668a'); dot(58, 82, 7, '#f2ead6'); form([[84, 78], [104, 70 - k * 3], [106, 88 - k * 3], [86, 96]], '#fbf3df', 4); cutl([[94 + k * 4, 78 - k * 3], [101 + k * 3, 58 - k * 4]], taper(4, 1, .5)); form([[50, 36], [50, 52], [66, 52], [66, 36]], '#ecc7a2', 4); form([[38, 28], [40, 16], [58, 10], [76, 16], [78, 28], [70, 42], [58, 45], [46, 42]], INK, 2); dot(37, 30, 4, '#ecc7a2', 6); dot(79, 30, 4, '#ecc7a2', 6); cutl([[50, 9], [58, 5], [68, 10]], taper(9, .8, .7)); cutl([[52, 20], [58, 16], [64, 20]], taper(2.5, .4, .4), '#59668a'); });
  cell('gull0', () => { const P = [[8, 14], [40, 24], [70, 52], [85, 58], [100, 52], [130, 24], [162, 14], [136, 44], [108, 72], [94, 82], [85, 96], [76, 82], [62, 72], [34, 44]]; form(P, '#fdf9ee', 5); cutl([[8, 14], [24, 20], [38, 34]], taper(9, .4, .1)); cutl([[162, 14], [146, 20], [132, 34]], taper(9, .4, .1)); }); cell('gull1', () => { const P = [[6, 74], [34, 54], [68, 50], [85, 54], [102, 50], [136, 54], [164, 74], [130, 70], [104, 72], [94, 82], [85, 98], [76, 82], [66, 72], [40, 70]]; form(P, '#fdf9ee', 5); cutl([[6, 74], [20, 64], [36, 62]], taper(9, .4, .1)); cutl([[164, 74], [150, 64], [134, 62]], taper(9, .4, .1)); });
  cell('net', () => { x.strokeStyle = '#6b4a38'; x.lineWidth = 3; for (let r = 12; r < 60; r += 9) { x.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU, q = r + (i % 2 ? 3 : -3); x.lineTo(62 + Math.cos(a) * q, 62 + Math.sin(a) * q); } x.stroke(); } for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; x.beginPath(); x.moveTo(62, 62); x.lineTo(62 + Math.cos(a) * 58, 62 + Math.sin(a) * 58); x.stroke(); dot(62 + Math.cos(a) * 57, 62 + Math.sin(a) * 57, 4, INK); } });
  cell('fish', () => { const P = [[14, 46], [44, 22], [92, 14], [138, 30], [160, 42], [190, 18], [182, 46], [192, 76], [158, 54], [134, 64], [90, 76], [42, 70]]; form(P, '#dd6a55', 6); inside(P, () => { x.beginPath(); x.ellipse(90, 78, 70, 20, 0, 0, TAU); x.fillStyle = CREAM; x.fill(); }); cutl(P, wob(6), INK, true); dot(40, 42, 8, '#fff'); dot(40, 42, 4.5, INK); cutl([[62, 26], [72, 46], [62, 68]], taper(5, .3, .3)); form([[70, 18], [90, 2], [122, 8], [116, 22]], '#c8402a', 5); });
  // a pine that's leaned out over this harbour for years
  cell('pine', () => { const limb = (p, w0, w1) => { cutl(p, t => mix(w0, w1, t) + 9, INK); cutl(p, t => mix(w0, w1, t), '#6e5546'); const q = line_(p, false, 5); for (let i = 1; i < q.length - 1; i++) { const t = i / q.length, h = mix(w0, w1, t); if (h > 12) cutl([[q[i][0], q[i][1] - h * .3], [q[i][0] + 9, q[i][1]], [q[i][0] - 2, q[i][1] + h * .3]], taper(3.6, .2, .2)); } };
    const tuft = (a, b, r) => { for (const [d, c, g] of [[7, INK, 0], [0, '#2f5a4d', 0]]) { x.beginPath(); for (let i = 0; i <= 26; i++) { const t = PI + i / 26 * PI, q = (r + d) * (i % 2 ? .93 : 1.03); x.lineTo(a + Math.cos(t) * q * 1.35, b + Math.sin(t) * q * .72); } x.quadraticCurveTo(a, b + r * .30 + d, a - (r + d) * 1.35, b); x.closePath(); x.fillStyle = c; x.fill(); } for (let i = 0; i < 13; i++) { const t = PI + (i + .5) / 13 * PI; cutl([[a, b + r * .06], [a + Math.cos(t) * r * .7, b + Math.sin(t) * r * .36], [a + Math.cos(t) * r * 1.24, b + Math.sin(t) * r * .66]], taper(4.2, .3, .3), i % 2 ? '#79a183' : '#173a35'); } };
    limb([[-30, 60], [120, 96], [250, 70], [380, 120], [520, 128], [640, 190], [742, 196]], 58, 10); limb([[240, 74], [310, 170], [420, 214], [500, 290], [566, 300]], 30, 8); limb([[60, 90], [110, 200], [200, 262], [236, 340]], 34, 8);
    for (const [a, b, r] of [[90, 40, 70], [230, 34, 62], [330, 96, 58], [452, 92, 66], [560, 120, 58], [668, 156, 64], [768, 192, 56], [380, 196, 56], [476, 260, 60], [586, 296, 54], [70, 170, 56], [160, 236, 62], [262, 330, 58], [180, 360, 46]]) tuft(a, b, r); });
  return cv;
}

// ---------------------------------------------------------------- shapes
const BL = 4.4, BW = .92; // half a boat's breadth, and its length
const hw = u => BW * (.70 + .30 * Math.min(1, u / .3)) * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, u - .42) / .58, 2.3)), .62), gy = u => .62 + .22 * Math.pow(1 - u, 3) + .95 * Math.pow(u, 5.5);
const bz = u => BL * (.5 - u); // the bow points up the harbour, -z... and is turned round where it's wanted
// a bit of sheet in one of the inks
// four sorts of sail, and which one it is comes along in how big the boat is: plain, matting, half taken in, or with a stripe
const SAILS = `if(vK.w>1.5&&vK.w<2.5){float q_=mod(floor(length(M[0].xyz)*1000.+.5),4.);if(q_>2.5)vK.w=2.3;else if(q_>1.5)p.y=4.95-(4.95-p.y)*.62;else if(q_>.5)vK.z=4.;}`;
const cut_ = (b, kind, ink_, f, nu, nv) => { b.as(kind).sheet(f, nu, nv, { billow: () => ink_ }); return b; };
let FINE = [16, 8];
function hull(b, kind) {
  b.w = 0; cut_(b, kind, 1, (u, v) => { const t = v * 2 - 1, w = hw(u), s = Math.sign(t), k = Math.abs(t); return V(s * w * Math.pow(k, .55), mix(-.2, gy(u), Math.pow(k, 2.2)), bz(u) - .35 * u * k); }, FINE[0], FINE[1]);
  for (const s of [-1, 1]) cut_(b, kind, 2, (u, v) => { const w = hw(u) + .05; return V(s * (w - .16 * v), gy(u) + .06, bz(u) - .35 * u); }, FINE[0], 1); // the rail
  cut_(b, kind, 3, (u, v) => { const w = hw(u) * .86; return V((v * 2 - 1) * w, .22, bz(u) - .2 * u); }, FINE[0] >> 1, 1);
  b.z = 2; cut_(b, kind, 2, (u, v) => V((u * 2 - 1) * hw(0), mix(-.2, gy(0), v), bz(0) + .02), 2, 1); for (const u of [.18, .74]) b.box(V(0, gy(u) - .12, bz(u)), V(hw(u) * 1.9, .10, .30), kind); b.w = 0;
}
const boatman = (b, kind, z) => { b.as(kind); b.z = 7; b.lathe([[.34, 0], [.30, .5], [.16, .95], [0, 1.0]], 9, at(0, .25, z), kind); b.z = 4; b.lathe([[.46, .92], [.0, 1.30]], 10, at(0, .22, z), kind); };
export function geo(art, Q) {
  const G = {}; FINE = Q?.low ? [10, 4] : [16, 8];
  { const b = new Build(); b.as(500).sheet((u, v) => V(mix(-3600, 3600, u), 0, mix(3, -3900, v)), 1, 1); G.sea = b.done(); }
  { const b = new Build(), g = GAP / 2; // the wall, wider at the bottom, and a light at each side of each way in
    const run = (x0, x1, e0, e1) => { const P = [[-1.7, -.4], [-1.05, 2.7], [1.05, 2.7], [1.7, -.4]]; for (let i = 0; i < 3; i++) { const [a, c] = [P[i], P[i + 1]]; b.as(501).sheet((u, v) => V(mix(x0, x1, u), mix(a[1], c[1], v), WALL + mix(a[0], c[0], v)), 1, 1); } for (const [x, s, on] of [[x0, -1, e0], [x1, 1, e1]]) if (on) b.as(501).sheet((u, v) => { const t = v; return V(x, mix(-.4, 2.7, t), WALL + (u * 2 - 1) * mix(1.7, 1.05, t)); }, 1, 1); };
    run(-1200, -APART / 2 - g, 0, 1); run(-APART / 2 + g, APART / 2 - g, 1, 1); run(APART / 2 + g, 1200, 1, 0); G.wall = b.done();
    const l = new Build(); for (const x of [-APART / 2 - g - 1.1, -APART / 2 + g + 1.1, APART / 2 - g - 1.1, APART / 2 + g + 1.1]) { l.z = 12; l.w = 1; l.lathe([[.62, 2.6], [.62, 2.9], [.26, 3.0], [.24, 4.1], [.66, 4.3], [.66, 4.5]], 6, at(x, 0, WALL), 502); l.w = 1; l.lathe([[.44, 4.5], [.44, 5.3]], 6, at(x, 0, WALL), 506); l.z = 12; l.lathe([[.95, 5.3], [.72, 5.6], [.16, 6.0], [.18, 6.3], [0, 6.5]], 6, at(x, 0, WALL), 502); } G.lights = l.done(); }
  { const b = new Build(); b.as(504).sheet((u, v) => V(mix(-160, 160, u), 2.0, mix(70, 1.5, v)), 1, 1); b.as(501); b.box(V(0, 1.0, .75), V(320, 2.5, 1.5), 501); b.w = 1; b.z = 14; for (let i = 0; i <= NB; i++) { const x = (i - NB / 2) * PITCH; b.lathe([[.17, 1.4], [.17, 2.9], [.12, 3.0], [0, 3.05]], 8, at(x, 0, .5), 502); } G.quay = b.done(); }
  { const b = new Build(); b.z = 6; b.w = 1; for (const s of [-1, 1]) { b.as(502).rod(V(s * 5.6, -1, GATE), V(s * 4.9, 11.6, GATE), .52, { seg: 10 }); b.z = 0; b.lathe([[.78, -.5], [.72, 1.3], [.5, 1.4]], 10, at(s * 5.55, 0, GATE), 502); b.z = 6; for (const d of [-1, 1]) { b.as(502).rod(V(s * 5.3, -1, GATE + d * 2.4), V(s * 5.2, 5, GATE + d * 2.4), .3, { seg: 8 }); } b.box(V(s * 5.25, 3.6, GATE), V(.35, .5, 5.6), 502); } b.box(V(0, 8.6, GATE), V(13.4, .8, .6), 502); b.box(V(0, 9.9, GATE), V(.9, 2, .5), 502);
    cut_(b, 502, 6, (u, v) => { const x = (u * 2 - 1); return V(x * 8.4, 11.5 + .75 * x * x * Math.abs(x) + v * 1.0, GATE + .62); }, 16, 1); cut_(b, 502, 0, (u, v) => { const x = (u * 2 - 1); return V(x * 9.0, 12.5 + .95 * x * x * Math.abs(x) + .42 * Math.sin(v * PI), GATE + 1.0 * (1 - 2 * v)); }, 16, 4); G.gate = b.done(); }
  for (const [k, kind] of [['sail', 503], ['lit', 502]]) { const b = new Build(); hull(b, kind); b.z = 14; b.rod(V(0, .2, -.2), V(0, 5.2, -.2), .08, { seg: 5, n: 1 }); b.rod(V(-1.75, 5.0, -.25), V(1.75, 5.0, -.25), .07, { seg: 5, n: 1 }); b.w = 2; cut_(b, kind, 5, (u, v) => V((u * 2 - 1) * (1.55 + .10 * v), 1.0 + 3.95 * v, -.3 - .55 * Math.sin(v * PI) * (1 - .25 * (u * 2 - 1) ** 2)), 6, 5); const n = b.t.length; for (let i = n - 7 * 6 * 2; i < n; i += 2) b.t[i] *= 5; b.w = 0; boatman(b, kind, 1.55); G[k] = b.done(); }
  { const b = new Build(); hull(b, 502); b.w = 2; cut_(b, 502, 4, (u, v) => { const a = (u - .5) * 2.6; return V(Math.sin(a) * .80, .45 + .80 * Math.cos(a), mix(-.95, 1.05, v)); }, 8, 1); const n = b.t.length; for (let i = n - 9 * 2 * 2; i < n; i += 2) { const q = b.t[i]; b.t[i] = b.t[i + 1] * 6; b.t[i + 1] = q; } b.w = 0; b.z = 14; b.rod(V(.25, 1.36, 1.9), V(.1, 1.52, -1.6), .06, { seg: 5, n: 1 }); b.rod(V(0, .3, 1.75), V(0, 1.75, 1.75), .05, { seg: 5, n: 1 }); G.home = b.done();
    const l = new Build(); l.w = 1; l.lathe([[0, 1.62], [.15, 1.66], [.25, 1.86], [.25, 2.06], [.15, 2.26], [0, 2.3]], 8, at(0, 0, 1.75), 506); G.lantern = l.done(); }
  { const b = new Build(), sq = p => p.map(([r, y]) => [r * 1.4142, y]), q = at(0, 0, 0, PI / 4); b.lathe(sq([[3.1, 1.6], [2.35, 7.6]]), 4, q, 501); b.z = 12; b.w = 1; b.lathe(sq([[2.35, 7.6], [2.7, 7.7], [2.7, 8.1], [0, 8.1]]), 4, q, 502); b.z = 14; for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.as(502).rod(V(x * 1.75, 8, z * 1.75), V(x * 1.6, 15.2, z * 1.6), .17, { seg: 6 }); b.lathe(sq([[1.66, 8.1], [1.6, 11.2]]), 4, q, 502); b.z = 14; b.lathe(sq([[2.6, 11.2], [2.6, 11.5], [0, 11.5]]), 4, q, 502); for (const s of [-1, 1]) for (const [a, c] of [[V(-2.5, 12.3, s * 2.5), V(2.5, 12.3, s * 2.5)], [V(s * 2.5, 12.3, -2.5), V(s * 2.5, 12.3, 2.5)]]) b.as(502).rod(a, c, .09, { seg: 5, n: 1 }); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1], [1, 0], [-1, 0]]) b.rod(V(x * 2.5, 11.5, z * 2.5), V(x * 2.5, 12.4, z * 2.5), .08, { seg: 5, n: 1 });
    for (let s = 0; s < 4; s++) { const M = new THREE.Matrix4().makeRotationY(s * PI / 2); b.as(506); b.w = 1; b.sheet((u, v) => V((u * 2 - 1) * 1.45, 11.6 + 3.3 * v, 1.45).applyMatrix4(M), 1, 1); for (let i = b.t.length - 8; i < b.t.length; i += 2) b.t[i] *= 4; b.as(505); b.sheet((u, v) => { const e = mix(3.3, .16, v), x = (u * 2 - 1); return V(x * e, 14.7 + 2.9 * Math.pow(v, 1.35) + .42 * Math.pow(Math.abs(x), 3) * (1 - v) * (1 - v), e).applyMatrix4(M); }, 14, 8); const n = b.t.length; for (let i = n - 15 * 9 * 2; i < n; i += 2) { const v = b.t[i + 1]; b.t[i] = (b.t[i] - .5) * mix(11, 1, v); } }
    b.z = 13; b.w = 0; b.lathe([[.3, 17.4], [.34, 17.7], [.12, 17.9], [.28, 18.3], [0, 19.0]], 8, null, 502); G.tower = b.done(); }
  { const b = new Build(); b.as(509); b.sheet((u, v) => V(mix(-14, 14, u), 0, mix(.62, 0, v)), 1, 1); b.as(509); b.w = 1; b.sheet((u, v) => V(mix(-14, 14, u), mix(-4, 0, v), .62), 1, 1); G.sill = b.done(); }
  { const b = new Build(); b.z = 2; b.w = 1; b.as(502).rod(V(-GAP / 2 - .3, 0, 0), V(GAP / 2 + .3, 0, 0), .62, { seg: 10 }); b.z = 0; for (const x of [-1.2, 1.2]) b.as(502).rod(V(x - .12, 0, 0), V(x + .12, 0, 0), .68, { seg: 10 }); G.boom = b.done(); }
  { const b = new Build(); b.z = 2; b.w = 1; for (const s of [-1, 1]) b.as(502).rod(V(s * 1.7, 1.8, 0), V(s * 1.45, 6.6, 0), .16, { seg: 6 }); b.box(V(0, 6.5, 0), V(4.4, .3, .34), 502); b.z = 8; b.box(V(0, 6.85, 0), V(5, .16, 1.5), 502); b.z = 13; b.lathe([[.95, 3.1], [.86, 3.5], [.74, 4.9], [.5, 5.6], [0, 5.8]], 12, null, 502); b.rod(V(0, 5.7, 0), V(0, 6.5, 0), .1, { seg: 5 }); G.gong = b.done(); }
  return G;
}


// ---------------------------------------------------------------- and so
// where you look from: down by the cat to begin with, then up where you can see what's going on, then at the moon. There's a set for tall screens too
const SEE = { wide: [{ x: 3, y: 14, z: 36, yaw: .05, span: .92, hor: .47, cat: .40, sill: .90 }, { x: 5, y: 33.5, z: 43, yaw: .09, span: 1.12, hor: .15, cat: .27, sill: .885 }, { x: 5, y: 25, z: 24, yaw: -.07, span: .64, hor: .50, cat: .27, sill: 1.0 }],
  tall: [{ x: 1, y: 15, z: 38, yaw: .02, span: 1.25, hor: .46, cat: .25, sill: .815 }, { x: 1.5, y: 49, z: 50, yaw: .03, span: 1.66, hor: .17, cat: .20, sill: .815 }, { x: 2, y: 30, z: 24, yaw: -.10, span: .95, hor: .52, cat: .19, sill: 1.0 }] };
// paper figures, all of them in one go
function deck(n) {
  const g = new THREE.BufferGeometry(), P = new Float32Array(n * 12), N = new Float32Array(n * 12), T = new Float32Array(n * 8), K = new Float32Array(n * 16), I = []; for (let i = 0; i < n; i++) { I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3); for (let j = 0; j < 4; j++) { N[(i * 4 + j) * 3 + 2] = 1; K[(i * 4 + j) * 4] = 507; K[(i * 4 + j) * 4 + 1] = 300 + i; } }
  for (const [k, a, s] of [['position', P, 3], ['normal', N, 3], ['uv', T, 2], ['aK', K, 4]]) { const b = new THREE.BufferAttribute(a, s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); } g.setIndex(I); let c = 0; const R_ = V(1, 0, 0);
  return { g, R: R_, begin() { c = 0; }, end() { for (let i = c * 12; i < n * 12; i++) P[i] = 0; for (const k of ['position', 'uv', 'aK']) g.attributes[k].needsUpdate = true; },
    // put a picture so that the spot ax, ay in it is at p. k: world units to a dot of the block
    put(cell, p, k, ax, ay, { flip = 0, turn = 0, sy = 1, glow = 0, fx = 1, snow = 0 } = {}) { if (c >= n) return; const [a, b, w, h] = CELL[cell], co = Math.cos(turn), si = Math.sin(turn); for (let j = 0; j < 4; j++) { const u = j & 1, v = j >> 1, dx = (u * w - ax) * k * (flip ? -1 : 1) * fx, dy = (ay - v * h) * k * sy, x = dx * co - dy * si, y = dx * si + dy * co, o = c * 4 + j; P[o * 3] = p.x + R_.x * x; P[o * 3 + 1] = p.y + y; P[o * 3 + 2] = p.z + R_.z * x; T[o * 2] = (a + mix(1, w - 1, u)) / 2048; T[o * 2 + 1] = 1 - (b + mix(1, h - 1, v)) / 1024; K[o * 4 + 2] = snow * 1000; K[o * 4 + 3] = glow * 1000; } c++; },
    // the same, but bent along a line. Q: x, y, x, y, from p, in dots of the block. h: half how wide
    bend(cell, p, k, Q, m, h, glow) { const [a, b, w, H] = CELL[cell]; for (let i = 0; i < m && c < n; i++, c++) for (let j = 0; j < 4; j++) { const e = i + (j & 1), s = j >> 1 ? -1 : 1, l = Math.max(0, e - 1) * 2, r = Math.min(m, e + 1) * 2, dx = Q[r] - Q[l], dy = Q[r + 1] - Q[l + 1], d = Math.hypot(dx, dy) || 1, x = (Q[e * 2] + dy / d * h * s) * k, y = (Q[e * 2 + 1] - dx / d * h * s) * k, o = c * 4 + j; P[o * 3] = p.x + R_.x * x; P[o * 3 + 1] = p.y + y; P[o * 3 + 2] = p.z + R_.z * x; T[o * 2] = (a + mix(2, w - 2, e / m)) / 2048; T[o * 2 + 1] = 1 - (b + (s > 0 ? 1 : H - 1)) / 1024; K[o * 4 + 2] = 0; K[o * 4 + 3] = glow * 1000; } } };
}
const IN_ = [50, 51, 55, 57, 58, 62, 63, 67, 69, 70, 74, 75, 79, 81]; // the notes there are round here
export function make(C, R, G) {
  const { U, u, Q } = C, low = Q.low, SYNC = new URLSearchParams(location.search).has('test'), sea = R.sea = new Sea(C, R, low), rng = C.rng, M = new THREE.Matrix4(), q = new THREE.Quaternion(), D = V(), F = V(), A = V(), W = V(), NIL = new THREE.Matrix4().makeScale(0, 0, 0);
  const calmLaw = Sea.law(WAVE, sea.dx); let law = calmLaw; Object.assign(sea, { turn: 0, loud: 5, lift: 2.5, hold: 7, soak: .8 });
  const un = { uSkin: { value: new Array(12).fill(0) }, uPage: { value: null }, uRelief: { value: null } }, o = (kinds, x = {}) => ({ kinds, uniforms: un, noShadow: 1, ...x });
  const S = R.S = { t: 0 }, glowT = { value: new THREE.Vector4(0, 0, 0, 0) };
  const tx_ = new THREE.CanvasTexture(block(low ? .5 : 1)); tx_.generateMipmaps = true; tx_.minFilter = THREE.LinearMipmapLinearFilter; tx_.anisotropy = 4; tx_.premultiplyAlpha = true; R.bin.push(tx_); HU.uHaBlock.value = tx_; const cards = deck(48);
  R.add(G.sea, o([500])); R.add(G.wall, o([501])); R.add(G.lights, o([502, 506])); R.add(G.quay, o([501, 502, 504])); R.add(G.gate, o([502])); const tower = R.add(G.tower, { ...o([501, 502, 505, 506], { tile: 9 }), uniforms: { ...un, uRoomT: glowT } }), sill = R.add(G.sill, o([509])), booms = [0, 1].map(() => R.add(G.boom, o([502]))), gong = R.add(G.gong, o([502])); R.add(cards.g, o([507], { words: tx_ }));
  const NQ = 40, NH = 72, queue = R.many(G.sail, o([503], { vobj: SAILS }), NQ, (i, m) => m.copy(NIL)), plain = R.many(G.lit, o([502]), 8, (i, m) => m.copy(NIL)), moored = R.many(G.home, o([502]), NH, (i, m) => m.copy(NIL)), lamps = R.many(G.lantern, o([506]), NH, (i, m) => m.copy(NIL));
  // the notebook, and what's in it so far
  const book = document.createElement('canvas'); book.width = low ? 384 : 768; book.height = low ? 154 : 308; const bookT = new THREE.CanvasTexture(book); bookT.minFilter = THREE.LinearFilter; bookT.generateMipmaps = false; R.bin.push(bookT); HU.uHaCard.value = bookT;

  // ---- noises
  const snd = f => { const s = C.sound; if (s?.c && s.on) f(s, s.c.currentTime + .01); };
  let lastTok = 0; const tok = (i, v = 1) => snd((s, t) => { if (t - lastTok < .07) return; lastTok = t; const n = IN_[3 + Math.min(10, Math.abs(i - MID))]; s.tone(760 + 30 * (i % 5), t, .05, .09 * v, 'sine', s.band, .002, .045); s.hiss(t, .03, .03 * v, 1500, 'bandpass', 2, .002); s.pluck(n, t + .01, .20 * v); });
  const chime = () => snd((s, t) => { for (const [m, d] of [[74, 0], [81, .06]]) s.tone(440 * Math.pow(2, (m - 69) / 12), t + d, .8, .035, 'sine', s.band, .004, .75); });
  const plop = () => snd((s, t) => { const o = s.tone(340, t, .16, .12, 'sine', s.band, .006, .1); o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(150, t + .12); s.hiss(t, .1, .03, 900, 'bandpass', 1, .01); });
  const chain = () => snd((s, t) => { for (let i = 0; i < 9; i++) s.tone(380 + 90 * (i % 3), t + i * .05, .05, .03, 'triangle', s.band, .002, .04); s.drum(t + .5, .2, 70); });
  const mew = (k = 1) => snd((s, t) => { const o = s.tone(520, t, .34, .07 * k, 'triangle', s.band, .05, .16); o.frequency.setValueAtTime(470, t); o.frequency.linearRampToValueAtTime(780, t + .13); o.frequency.linearRampToValueAtTime(560, t + .34); });
  const drum = (f = 80, v = .3) => snd((s, t) => s.drum(t, v, f));

  // ---- boats
  let boats = [], home = [], kills = []; const berth = Array.from({ length: NB }, () => []), tally = R.tally = new Array(NB).fill(0);
  const lane = d => { d = Math.max(0, d); const e = d - 16 * (1 - Math.exp(-d / 16)); return [.86 * e, GATE - d + .48 * e]; };
  // how far a wave has to run to get to a place, by way of a gap if it must
  const gaps = () => { const g = sea.gap.value; return [g.y > .2 ? g.x : null, g.w > .2 ? g.z : null].filter(x => x !== null); };
  const run = (b, x, z) => { if (b.z < WALL && z > WALL) { let e = 1e9; for (const g of gaps()) e = Math.min(e, Math.hypot(x - g, z - WALL)); return Math.hypot(Math.abs(b.x) - APART / 2, b.z - WALL) + e; } return Math.hypot(x - b.x, z - b.z); };
  const gone = b => sea.far - b.T, put = (mesh, i, x, y, z, a, s = 1, roll = 0) => { q.setFromEuler(E3(0, a, roll, 'YXZ')); M.compose(D.set(x, y, z), q, F.set(s, s, s)); mesh.setMatrixAt(i, M); };
  const pick = w => { let t = 0; for (const x of w) t += x; let r = rng() * t; for (let i = 0; i < w.length; i++) if ((r -= w[i]) <= 0) return i; return w.length - 1; };
  const kill = (b, w = 20) => { kills.push({ b, w, t: 0 }); if (kills.length > 4) kills.shift(); };
  const rowZ = r => 4.6 + r * 4.75;
  function moor(i, from) { const col = berth[i], b = { i, row: col.length, t: 0, x: berthX(i), z: 0, ph: rng() * 9, from, hop: 0 }; b.z = from ? from.z : -rowZ(b.row); if (from) b.x = from.x; col.push(b); home.push(b); tally[i]++; S.count++; S.wrote = .3; sea.peb.push([berthX(i), -rowZ(b.row) - 1.5, 1.1, .35]); tok(i, S.count < 12 ? 1 : .6);
    if (home.length > (low ? 46 : 64)) { const old = home.find(h => h !== b && !h.keep); berth[old.i].splice(berth[old.i].indexOf(old), 1); berth[old.i].forEach((h, k) => h.row = k); home.splice(home.indexOf(old), 1); }
    if (i === CAT && S.cat.m === 'sit' && b.row === 0) { b.keep = 1; S.cat = { m: 'see', t: 0, h: b }; mew(); } else if (S.cat.m === 'sit') hope(i, b.row); return b; }
  // the wave's got to the quay. Everything the sum says about where the boat might be is settled in one go
  function settle(b) { sea.ask(SYNC, buf => { if (b.s !== 'wave') return; const w = []; let t = 0; for (let i = 0; i < NB; i++) { w.push(i === CAT && (S.cat.m !== 'sit' || (S.g.t > 0 && S.g.t < 16)) ? 0 : word(buf, i)); t += w[i]; } b.asked = 0; if (t < .012) { if (gone(b) > b.far + 26) b.s = 'lost'; return; } for (let i = 0; i < NB; i++) { S.odds[i] = S.odds[i] * .97 + w[i] / t; if (w[i] < t * .008) w[i] = 0; } sea.forget = true; b.s = 'home'; if (S.count < 9) kill(b, 26); moor(S.must && S.cat.m === 'sit' ? CAT : pick(w)); }); }
  // what the lamp finds. The light soaks up some of the wave, and however much it soaks up, that's the chance there was a boat in it
  function look(gap_) { const L = S.L; if (L.lev < .25 || L.z > 3 || !boats.some(b => b.s === 'wave') || boats.filter(b => b.s === 'lit').length > 5) return; const took = 1 - Math.exp(-2 * GLOW * L.lev * gap_);
    sea.ask(SYNC, buf => { const wv = boats.filter(b => b.s === 'wave'); if (!wv.length || S.L.lev < .2) return; for (const b of wv) { b.sum = 0; b.hit = 0; b.cells = []; b.l = gone(b); }
      for (let j = 0; j < 31; j++) for (let i = 0; i < 32; i++) { const k = (j + 1) * 32 + i, P = word(buf, k); if (P < 1e-5) continue; const x = (i + .5) * 4 - HALF, z = ZA + (j + .5) * 4, a = (buf[k * 4 + 2] / 255 - .5) * TAU; let best = wv[0].out ? wv[0] : null, e = 24; if (!best) for (const b of wv) { const d = Math.abs(run(b, x, z) - b.l); if (d < e) { e = d; best = b; } } if (!best) continue; if (!best.out && z < WALL && best.z < WALL && best.l > 38 && Math.sin(a) < -.1) continue; best.sum += P; const h = P * buf[k * 4 + 3] / 255; if (h > 0) { best.hit += h; best.cells.push([h, x, z, a]); } }
      for (const b of wv) if (b.sum > 0 && rng() < took * b.hit / b.sum * (b.cat ? 3 : 1)) { const c = b.cells[pick(b.cells.map(c => c[0]))]; found(b, inPool(c[1] + (rng() - .5) * 3, c[2] + (rng() - .5) * 3), c[3]); } }); }
  const inPool = (x, z) => { const L = S.L, d = Math.hypot(x - L.x, z - L.z), r = L.r * .75; if (d > r) { x = L.x + (x - L.x) * r / d; z = L.z + (z - L.z) * r / d; } return [x, z]; };
  function found(b, [x, z], a) { const w = b.out ? -1 : 1; kill(b, b.solo ? 28 : 11); b.s = 'lit'; b.t = 0; if (Math.abs(z - WALL) < 2.4) { const g = gaps().sort((p, r) => Math.abs(p - x) - Math.abs(r - x))[0]; x = g + clamp(x - g, -.6, .6); a = mix(a, w * PI / 2, .7); } b.x = x; b.z = z; b.vx = Math.cos(a); b.vz = Math.sin(a); if (z > WALL && b.vz * w < .35) b.vz = .35 * w; const l = Math.hypot(b.vx, b.vz); b.vx /= l; b.vz /= l; S.seen++; chime(); }
  // while there's light on it, it's a boat, and it goes where the light goes. Out of the light it's nowhere again
  function sail(b, dt) { const L = S.L, w = b.out ? -1 : 1, fw = smooth(1.5, 6, L.v); b.t += dt; const dx = L.x - b.x, dz = L.z - b.z, d = Math.hypot(dx, dz), inn = L.lev > .3 && d < L.r * 1.15 && !(b.out && b.t > 6); let sp = 9.5;
    if (inn && fw > .02 && d > .1) { const k = (1 - Math.exp(-dt * 7)) * fw; b.vx += (dx / d - b.vx) * k; b.vz += (dz / d - b.vz) * k; const l = Math.hypot(b.vx, b.vz) || 1; b.vx /= l; b.vz /= l; sp = mix(9.5, clamp(d * 5, 0, 24), fw); }
    b.x += b.vx * sp * dt; b.z += b.vz * sp * dt;
    if (b.z > WALL - 2.6 && b.z < WALL + 2.4) { const g = gaps().sort((p, r) => Math.abs(p - b.x) - Math.abs(r - b.x))[0]; if (Math.abs(b.x - g) > .7) { if (b.z < WALL === !b.out) b.z = b.out ? Math.max(b.z, WALL + 2.3) : Math.min(b.z, WALL - 2.4); b.x += clamp(g - b.x, -1, 1) * 11 * dt; } }
    if (!b.out) { const row = berth[clamp(Math.round(b.x / PITCH) + MID, 0, NB - 1)], i = berth.indexOf(row); if (b.z > -rowZ(row.length) - 1 && !(i === CAT && S.cat.m !== 'sit')) { b.s = 'home'; moor(i, b); return; } } else if (b.z < GATE - 6) inn_(b);
    if (!inn && Math.abs(b.z - WALL) > 2.7) { b.s = 'wave'; b.vz = w * Math.max(b.vz * w, .25); const l = Math.hypot(b.vx, b.vz); b.dx = b.vx / l; b.dz = b.vz / l; b.T = sea.far + 5; b.spot = 1; b.asked = 0; b.fade = 0; b.far = b.out ? 999 : b.z < WALL ? run(b, 0, 0) + 8 : -b.z / Math.max(.5, b.dz) + 6 + 4 * (rng() - .5); } }
  const inn_ = b => { b.s = 'home'; };
  const S_L = 6, GLOW = .5, AMP = .1, PACE = [0, 5.5, 4.2, 3.2, 2.4, 1.8, 1.4, 1.1, .9, .75, .65], quick = t => mix(12, 20, smooth(9, 22, t));
  // the log across a way in. There's only the one rope, so letting one down pulls the other up
  function shut(i) { S.boom[i] = S.boom[i] ? 0 : 1; if (S.boom[i]) S.boom[1 - i] = 0; chain(); }

  function step(dt, hero, t, st) {
    dt = Math.min(dt, .05); S.t += dt; const now = S.t, sp = S.speed = mix(quick(now), 12, S.gin); S.auto = st?.auto ?? 1; if (S.auto < .5) S.played += dt; if (!S.hold || boats.some(b => b.s === 'sail' && b.d_ < 4)) S.go += sp * dt * (S.hold ? .7 : 1);
    S.wind += ((S.gust > 0 ? 1 : 0) - S.wind) * (1 - Math.exp(-dt * 1.2)); S.gust -= dt; law = S.wind > .002 ? Sea.law(mix(WAVE, 3.5, S.wind), sea.dx) : calmLaw; sea.v = law.v; un.uSkin.value[2] = S.wind;
    sea.turn = law.k * law.v * .72 * 12 / sp - law.E;
    S.drift += dt * (.0007 + .010 * S.wind); HU.uHaMore.value.z = S.drift;
    // who's next through the gate
    while (S.due < now + 26 && S.on) { const w = S.n < PACE.length ? PACE[S.n] : .55; boats.push({ s: 'sail', d: S.last += w * quick(S.due), ph: rng() * 9, n: S.n }); S.n++; S.due += S.n < PACE.length ? PACE[S.n] : .55; }
    const src = []; let a = 0;
    for (const b of boats) {
      if (b.s === 'sail') { b.d_ = b.d - S.go; if (S.hold) { if (b.d_ < 9) b.d_ = b.d_; } if (b.d_ < 1 && S.L.lev > .3 && Math.hypot(S.L.x, S.L.z - GATE) < S.L.r) { b.s = 'lit'; b.t = 0; b.x = 0; b.z = GATE - b.d_; b.vx = 0; b.vz = 1; chime(); } else if (b.d_ < -2) { b.s = 'wave'; b.solo = S.n < 9; b.x = 0; b.z = GATE; b.T = sea.far + 8; b.far = Math.hypot(APART / 2, WALL - GATE) - WALL + 6 + 5 * (rng() + rng() + rng() - 1.5); if (S.dips++ < 6) snd((s, t) => { s.hiss(t, 1.1, .035, 500, 'bandpass', .8, .3, 1100); }); } }
      if (b.s === 'lit') sail(b, dt);
      if (b.s === 'wave') { const l = gone(b); if (b.out && !b.spot) { if (Math.abs(l) < 40) src.push({ x: b.x, z: b.z, dx: b.dx, dz: b.dz, k: law.k, E: law.E, a: AMP * 3 * Math.exp(-l * l / (4 * 11 * 11)) }); } else if (b.spot) { if (Math.abs(l) < 9 && src.length < 2) src.push({ x: b.x, z: b.z, dx: b.dx, dz: b.dz, k: law.k, E: law.E, a: AMP * (b.z > WALL ? .42 : 1) * (b.out ? 3 : 1.6) * Math.exp(-l * l / 20) }); } else if (Math.abs(l) < 4 * S_L) a += Math.exp(-l * l / (4 * S_L * S_L)); if (!b.out && l > b.far && !b.asked) { b.asked = 1; settle(b); } }
    }
    boats = boats.filter(b => b.s !== 'home' && b.s !== 'lost');
    if (a > .002) src.push({ x: 0, z: GATE, dx: 0, dz: 1, k: law.k, E: law.E, a: a * AMP });
    { const K = sea.uSoak, k = 1 - Math.exp(-dt * 7); kills = kills.filter(k => (k.t += dt) < .8); for (let i = 0; i < 4; i++) { const c = kills[i]; K.uKillS.value.setComponent(i, c ? k : 0); if (c) K.uKill.value[i].set(c.b.x, c.b.z, gone(c.b), c.w); } }
    const g = sea.gap.value; for (const i of [0, 1]) { S.shut[i] += clamp(S.boom[i] - S.shut[i], -dt * 1.6, dt * 1.6); g[i ? 'w' : 'y'] = GAP / 2 * (1 - smooth(.35, 1, S.shut[i])); const m = booms[i]; m.position.set((i - .5) * APART, mix(-1.6, .35, smooth(0, .9, S.shut[i])), WALL); m.visible = S.shut[i] > .01; }
    lamp(dt, now, st); if ((S.lookT += dt) > .09) { look(S.lookT * sp / law.v); S.lookT = 0; }
    sea.loud = mix(5, 17, S.gin); sea.lift = mix(2.5, .5, S.gin); sea.uSoak.uSrcS.value.x = mix(1.5, .75, S.gin); sea.step(dt * sp / law.v, src, dt); un.uPage.value = sea.skin[0].textures[0]; un.uRelief.value = sea.skin[0].textures[1];
    story(dt, now); fleet(dt, now);
    S.night = R.dbg?.night ?? smooth(26, 58, now); U.uRoomT.value.set(S.night, 0, 0, 0); glowT.value.x = S.night * (S.L.on ? 1 : .12); un.uSkin.value[3] = S.gin; if (sea.peb.length) S.splash = 0; else S.splash += dt; un.uSkin.value[6] = S.splash < 7 ? 1 : 0; un.uSkin.value[4] = smooth(44, 62, now); un.uSkin.value[5] = S.cat.m === 'gone' ? smooth(11.5, 13.5, S.cat.t) : 0;
    HU.uHaMoon.value.set(MOON[0], mix(-.10, S.cat.m === 'gone' ? mix(.105, .215, smooth(0, 1, S.up)) : .105, smooth(34, 62, now)), smooth(32, 40, now), MOON[1]);
    HU.uHaBook.value.w += ((S.read > 0 ? 1 : 0) - HU.uHaBook.value.w) * (1 - Math.exp(-dt * 7)); S.read -= dt;
  }
  // ---- the lamp
  function lamp(dt, now, st) { const L = S.L, I = C.touch.input, a = S.auto, keys = I.k && Object.keys(I.k).some(k => /Arrow|Key/.test(k)); let tx, tz, k = 9, on = L.on; const ox = L.x, oz = L.z;
    if (a > .5) { const p = guide(dt, now); tx = p[0]; tz = p[1]; on = on && p[2]; k = 2.4; L.free = 1; } else if (keys) { tx = L.tx + st.x * dt * 46; tz = L.tz + st.y * dt * 46; L.free = 0; L.px = I.px; L.py = I.py; } else if (I.px !== L.px || I.py !== L.py || L.free) { L.px = I.px; L.py = I.py; C.touch.ray(I.px, I.py, A, D); let l = D.y < -.012 ? -A.y / D.y : 1e9; const h = Math.hypot(D.x, D.z), far = 175; if (l * h > far) l = far / h; tx = A.x + D.x * l; tz = A.z + D.z * l; L.free = 1; } else { tx = L.tx; tz = L.tz; }
    if (S.cat.m === 'gone' && S.cat.t > 9) on = false; L.alone = a > .95 ? L.alone + dt : 0; if (L.alone > 8) L.on = true; L.tx = clamp(tx, -120, 120); L.tz = clamp(tz, -150, 16); const e = 1 - Math.exp(-dt * k); L.x += (L.tx - L.x) * e; L.z += (L.tz - L.z) * e; L.v += (Math.hypot(L.x - ox, L.z - oz) / Math.max(dt, .001) - L.v) * (1 - Math.exp(-dt * 6)); L.lev += ((on ? 1 : 0) - L.lev) * (1 - Math.exp(-dt * 8)); sea.uSoak.uLamp.value.set(L.x, L.z, L.r, L.lev > .05 ? GLOW * L.lev : 0); HU.uHaPool.value.set(L.x, L.z, L.r, L.lev); }
  // what the lamp does when nobody's got hold of it: nothing for a good while, then it has a look at one of the ways in, then it sees somebody to the cat
  function guide(dt, now) { const g = S.g, cx = berthX(CAT); if (now < 38 || S.cat.m !== 'sit') { g.t = 0; return [mix(cx, 6, .5), -30, 0]; } g.t += dt; if (g.t < 1.2) { const k = smooth(0, 1.2, g.t); return [mix(24, -APART / 2, k), mix(-20, WALL, k), 1]; }
    if (!g.b || g.b.s !== 'lit') { g.b = null; g.x += (-APART / 2 - g.x) * .08; g.z += (WALL - g.z) * .08; if (g.t > 11) g.b = boats.find(b => b.s === 'lit' && b.z > WALL - 1 && b.z < WALL + 5); return [g.x, g.z, 1]; }
    const b = g.b, dx = cx - b.x, dz = -6 - b.z, d = Math.hypot(dx, dz) || 1, k = Math.min(3.4, d); g.x = b.x + dx / d * k; g.z = b.z + dz / d * k; return [g.x, g.z, 1]; }
  const edge = V(), EARS = { nape: [[-72, -118, .26, 1, 1], [76, -120, -.22, 1, 0]], quart: [[-44, -126, .16, .9, 1], [84, -114, -.30, .84, 0]], side: [[66, -124, -.26, .74, 0], [-16, -128, .12, .86, 1]] }; for (const k in EARS) for (const e of EARS[k]) e[1] *= -1; // where her ears go on each head: across, up, leaning, how much of them you see, and whether they're turned over
  function beam(cam) { const L = S.L, as = u.uAsp.value; A.set(tower.position.x, 13.3, tower.position.z).project(cam); const ox = A.x * as, oy = A.y, ax = A.x, ay = A.y; let lo = 9, hi = -9, x0 = 0, y0 = 0, x1 = 0, y1 = 0; D.set(L.x, 0, L.z).project(cam); const c = Math.atan2(D.y - oy, D.x * as - ox); for (let i = 0; i < 40; i++) { const t = i / 40 * TAU; edge.set(L.x + Math.cos(t) * L.r, 0, L.z + Math.sin(t) * L.r).project(cam); let d = Math.atan2(edge.y - oy, edge.x * as - ox) - c; d -= TAU * Math.round(d / TAU); if (d < lo) { lo = d; x0 = edge.x; y0 = edge.y; } if (d > hi) { hi = d; x1 = edge.x; y1 = edge.y; } } const far = hi - lo < 2.6; HU.uHaLamp.value.set(ax * .5 + .5, ay * .5 + .5, far ? L.lev : 0, S.night); HU.uHaTan.value.set(x0 * .5 + .5, y0 * .5 + .5, x1 * .5 + .5, y1 * .5 + .5); }
  // ---- what happens, and in what order
  function story(dt, now) {
    const c = S.cat; c.t += dt; S.flare += dt; S.wrote -= dt; S.stare -= dt; S.up += ((c.m === 'gone' && c.t > 6.2 ? 1 : 0) - S.up) * (1 - Math.exp(-dt * .55));
    if (now > 22 && !S.glanced) { S.glanced = 1; if (S.stare < 0) S.stare = 2.4; }
    if (now > 33 && !S.told && c.m === 'sit') { S.told = 1; if (!(R.visits_ > 1)) C.say("Nobody ever ties up by the cat."); }
    if (c.m === 'sit') { const alone = S.auto > .9 && S.played < 3; if (now > (alone ? 60 : 104) && !S.pushed) { S.pushed = 1; if (!S.boom[0] && !S.boom[1]) shut(0); S.wrote = 2; } if (now > (alone ? 68 : 118)) S.must = 1; }
    if (c.m === 'see' && c.t > 1.5) { S.cat = { ...c, m: 'jump', t: 0 }; snd((s, t) => s.whoosh(.7)); }
    if (c.m === 'jump' && c.t > 1.05) { S.cat = { ...c, m: 'ride', t: 0 }; c.h.hop = 1; drum(120, .22); sea.peb.push([c.h.x, c.h.z - 2.5, 1.4, .8]); }
    if (c.m === 'ride') { const h = c.h; if (c.t > 1.6 && now > (S.auto < .5 ? 64 : 53)) { S.hold = 1; c.go = (c.go || 0) + dt; } h.out = c.go || 0; h.x += (berthX(CAT) - h.x) * .05; if (c.go > 2.2) h.sz = (h.sz || 0) - dt * Math.min(9, (c.go - 2.2) * 3.4); if (h.sz < -15) { home.splice(home.indexOf(h), 1); berth[h.i].splice(berth[h.i].indexOf(h), 1); boats.push({ s: 'wave', out: 1, cat: 1, x: h.x, z: h.z, dx: .16, dz: -.987, T: sea.far + 22, far: 999, t: 0 }); S.cat = { m: 'gone', t: 0 }; sea.still(); snd((s, t) => { s.hiss(t, 2.4, .05, 420, 'bandpass', .8, .8, 1300); [62, 63, 67, 69, 74].forEach((m, i) => s.pluck(m, t + i * .13, .28)); }); } }
    if (c.m === 'gone') { S.gin += (1 - S.gin) * (1 - Math.exp(-dt * 2.2)); if (c.t > 11.5 && !c.up) { c.up = 1; snd((s, t) => s.toll(74)); C.say("Back Tuesday."); } if (c.t > 17 && !c.over) { c.over = 1; if (!(SYNC && S.stay)) leave(); } }
  }
  function leave() { D.copy(moonAt).project(C.cam); const pic = C.door?.pic; if (pic) C.u.uGlimpse.value = pic; if (!C.go(null, { x: clamp(D.x * .5 + .5, .1, .9), y: clamp(D.y * .5 + .5, .1, .9), picture: !!pic })) C.soon(2, () => { S.cat.over = 0; }); }
  const moonAt = V();
  const some = (n, k) => { const a = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453; return a - Math.floor(a); };
  function fleet(dt, now) { // no two of them the same, and none of them in line
    let i = 0; for (const b of boats) if ((b.s === 'lit' || (b.spot && (b.fade += dt) < .5)) && i < 8) { const bob = Math.sin(now * 2 + b.x), k = b.s === 'lit' ? 1 : 1 - smooth(0, .5, b.fade); if (b.s !== 'lit') { b.gx = (b.gx ?? b.x) + b.vx * 9 * dt; b.gz = (b.gz ?? b.z) + b.vz * 9 * dt; } else b.gx = b.gz = undefined; put(plain, i++, b.gx ?? b.x, .06 * bob - .9 * (1 - k), b.gz ?? b.z, Math.atan2(-b.vx, -b.vz), 1.15 * (.4 + .6 * k), .04 * bob); } plain.count = Math.max(1, i); if (!i) plain.setMatrixAt(0, NIL); plain.instanceMatrix.needsUpdate = true;
    i = 0; for (const b of boats) if (b.s === 'sail' && i < NQ && b.d_ < 420) { const n = b.n, d = b.d_ + 8 * (some(n, 1) - .5) * smooth(5, 34, b.d_), [x, z] = lane(d), [x2, z2] = lane(d - 2), l = Math.hypot(x2 - x, z2 - z) || 1, w = ((n * 2 % 3 - 1) * 5 + 5 * (some(n, 2) - .5)) * smooth(12, 90, d), bob = Math.sin(now * 1.9 + b.ph); put(queue, i++, x + (z2 - z) / l * w, .08 * bob - .1, z - (x2 - x) / l * w, Math.atan2(-(x2 - x), -(z2 - z)) + .2 * (some(n, 3) - .5) * smooth(12, 60, d), (Math.round(270 + 145 * some(n, 4)) * 4 + [0, 1, 0, 2, 3, 0, 1, 2][some(n, 5) * 8 | 0]) / 1000, .035 * bob + .10 * S.wind); } queue.count = Math.max(1, i); if (!i) queue.setMatrixAt(0, NIL); queue.instanceMatrix.needsUpdate = true;
    i = 0; for (const h of home) { h.t += dt; h.hop = Math.max(0, h.hop - dt * 1.6); const k = 1 - Math.exp(-dt * 5); h.bz = (h.bz ?? h.z) + (-rowZ(h.row) - (h.bz ?? h.z)) * k; h.z = h.bz + (h.sz || 0); h.x += (berthX(h.i) - h.x) * k; const e = h.from ? 1 : Math.min(1, h.t / .22), s = e < 1 ? .3 + .7 * e + .25 * Math.sin(e * PI) : 1 + .06 * Math.exp(-h.t * 5) * Math.sin(h.t * 22), bob = Math.sin(now * 1.3 + h.ph), up = .9 * Math.sin(Math.min(1, h.hop) * PI) * h.hop, tn = h.out ? smooth(.6, 2.2, h.out) : 0; h.y = .05 * bob + up; put(moored, i, h.x + .05 * bob, h.y, h.z, PI * (1 - tn), s, .03 * bob + h.hop * .25 * Math.sin(h.hop * 9)); const fl = S.flare - Math.hypot(h.x + 22, h.z - 4) * .035, g = fl > 0 && fl < .5 ? 1 + 1.4 * Math.sin(fl / .5 * PI) : 1; if (g !== 1) put(lamps, i, h.x + .05 * bob, h.y - (g - 1) * 1.96, h.z, PI * (1 - tn), g); else lamps.setMatrixAt(i, M); i++; }
    moored.count = lamps.count = Math.max(1, i); if (!i) { moored.setMatrixAt(0, NIL); lamps.setMatrixAt(0, NIL); } moored.instanceMatrix.needsUpdate = lamps.instanceMatrix.needsUpdate = true;
  }
  // ---- where you're looking from. A level eye with the picture slid down under it, so posts stay upright the way they do in prints
  let k1_ = 0; const eye = {}, fwd = V(), side = V(), pin = (sx, sy, d, to = V()) => to.set(eye.x, eye.y + (eye.hor - sy) * d * eye.span, eye.z).addScaledVector(fwd, d).addScaledVector(side, (sx - .5) * d * eye.span * eye.as);
  function view(cam, dt, t, snap) {
    const now = S.t, as = eye.as = u.uAsp.value, wide = eye.wide = smooth(.62, 1.25, as), k1 = C.calm ? 1 : smooth(4.5, 14, now), k2 = smooth(0, 1, S.up); k1_ = k1; for (const n in SEE.wide[0]) { const f = s => mix(mix(s[0][n], s[1][n], k1), s[2][n], k2); eye[n] = mix(f(SEE.tall), f(SEE.wide), wide); } if (R.dbg?.eye) Object.assign(eye, R.dbg.eye); if (!C.calm) { eye.x += .5 * Math.sin(now * .11); eye.y += .3 * Math.sin(now * .083); }
    fwd.set(-Math.sin(eye.yaw), 0, -Math.cos(eye.yaw)); side.set(Math.cos(eye.yaw), 0, -Math.sin(eye.yaw)); cam.position.set(eye.x, eye.y, eye.z); cam.up.set(0, 1, 0); cam.fov = 2 * Math.atan(eye.span / 2) * 180 / PI; cam.lookAt(eye.x + fwd.x, eye.y, eye.z + fwd.z); cam.setViewOffset(1000 * as, 1000, 0, (.5 - eye.hor) * 1000, 1000 * as, 1000); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    HU.uHaMore.value.y = .13 * (1 - wide); HU.uHaAir.value.set(S.night, un.uSkin.value[1], 0, eye.span * eye.hor); beam(cam); figures(cam, dt || .016, now); queueMicrotask(() => { if (cam.view) cam.view.enabled = false; });
  }
  // ---- everybody who's drawn on paper
  let quayX = [-19, -27]; const catP = V(), sewP = V(), bookP = V(), ringP = V();
  function figures(cam, dt, now) {
    const c = S.cat, as = eye.as; cards.R.copy(side); cards.begin(); sill.rotation.y = eye.yaw; pin(.5, eye.sill, 9, sill.position); sill.visible = eye.sill < .99; sill.scale.set(1, eye.span, 1);
    // the moon, with or without
    { const e = HU.uHaMoon.value.y, a = MOON[0], d = 3300; moonAt.set(eye.x + Math.sin(a) * d, eye.y + e * d, eye.z - Math.cos(a) * d); { const k = c.m === 'gone' ? smooth(11.4, 11.8, c.t) : 0; HU.uHaMore.value.x = k + .15 * Math.sin(k * PI); } }
    // the pine leans in at both ends of the evening
    { const away = Math.max(0, k1_ * (1 - S.up)), w = .62 * Math.min(1, .55 + .45 * as); if (away < .98) cards.put('pine', pin(-.01 - .1 * away, -.02 - .55 * away, 7, F), w * 7 * eye.span / 900, 0, 0, { turn: .012 * Math.sin(now * .8) * (1 + 3 * S.wind), glow: .1, snow: .017 }); }
    // gulls, minding their own business
    for (const g of S.gulls) { g.t += dt; g.a += dt * g.w * (g.off ? 3 : 1); if (g.off) g.off += dt; const r = g.r + (g.off || 0) * 9, x = g.x + Math.cos(g.a) * r, z = g.z + Math.sin(g.a) * r * .5, y = g.y + 1.2 * Math.sin(now * .5 + g.a) + (g.off || 0) * (g.off || 0) * 1.6; g.p.set(x, y, z); if (g.off > 7) { g.off = 0; } const fl = (now * (g.off ? 5 : 2.1) + g.a * 3) % 2 < .9 && (g.off || (now * .23 + g.w * 40) % 1 < .5); cards.put(fl ? 'gull0' : 'gull1', g.p, .021, 85, 60, { turn: .18 * Math.sin(g.a) }); }
    // on the quay
    const N = S.net; quayX = [mix(-16.5, -19, eye.wide), eye.wide > .5 ? -27 : 17]; sewP.set(quayX[0], 2, 3.4); bookP.set(9.4, 2, 3.2); gong.position.x = bell.x = quayX[1]; cards.put(N ? 'cast' : 'sew', sewP, .021, 80, N ? 160 : 156, { sy: N ? 1 : 1 + .015 * Math.sin(now * 3), snow: .012 }); cards.put(S.wrote > 0 && Math.sin(now * 26) > 0 ? 'book1' : 'book0', bookP, .0155, 58, 196, { snow: .009 });
    if (N) netting(N, dt);
    // the cat
    const k = eye.cat * 9 * eye.span / 600; D.set(berthX(CAT), 0, 0).project(cam); const sx = clamp(D.x * .5 + .5, .05 + eye.cat * .5 / as + .072 * (1 - eye.wide), .84);
    if (sill.visible && (c.m === 'sit' || c.m === 'see')) { const m = mull(cam, dt, now, sx), gr = c.m === 'see' ? smooth(1.1, 1.45, c.t) : 0; pin(sx, eye.sill, 8.72, catP).setY(sill.position.y + .012); m.sy = 1 + .008 * Math.sin(now * 1.7) + .012 * m.perk - .02 * m.sag - .20 * gr; m.x += 3 * gr * Math.sin(now * 24); m.long = mix(215, 330, eye.wide); m.curl = .5 * (1 - eye.wide); puss(catP, k, m, .015); }
    if (c.m === 'jump') { const e = clamp(c.t / 1.05), ee = e * e * (3 - 2 * e) * .5 + e * .5; if (!c.from) { c.from = pin(sx, eye.sill, 8.8); c.k = k; } W.set(c.h.x, c.h.y + 1.2, c.h.z); F.copy(c.from).lerp(W, ee); F.y += 3.4 * Math.sin(e * PI) * (1 - .4 * e); const d0 = c.k, d1 = .0052, kk = Math.exp(mix(Math.log(d0), Math.log(d1), Math.pow(ee, .5))); cards.put('leap', F, kk * mix(1.2, 1, e), 156, 366, { turn: -.12 * Math.sin(e * PI), glow: 1.1 }); }
    if (c.m === 'ride') cat_(c.h.x, c.h.y + 1.22, c.h.z + .2, .0049, now); for (const b of boats) if (b.cat && b.s === 'lit') cat_(b.x, 1.5, b.z + 1.2, .0051, now);
    sill.visible = sill.visible && eye.sill < .985; cards.end();
  }
  // the cat, put together: tail, back, ears, head. m: which head, which way round, how far over and up it is, what the ears and the tail are doing
  const TQ = new Float32Array(32), glow = { glow: 1.1 };
  function puss(P, k, m, d) { const s = m.flip ? -1 : 1, co = Math.cos(m.tilt), si = Math.sin(m.tilt), n = m.n || 14, l = (m.long || 230) / n; let a = 0, x = -186, y = 27;
    for (let i = 0; i <= n; i++) { TQ[i * 2] = x; TQ[i * 2 + 1] = y; const t = (i + .5) / n; a = PI + .10 * Math.sin(t * 7) - smooth(.40, 1, t) * (.12 + (m.curl || 0) + 1.5 * m.tip) - smooth(.86, 1, t) * .8 * m.tip; x += Math.cos(a) * l; y += Math.sin(a) * l; } W.copy(P).addScaledVector(fwd, d * 2); cards.bend('tail', W, k, TQ, n, 46, 1.1);
    cards.put('back', P, k, 260 - m.x * .2, 506, { sy: m.sy, glow: 1.1 }); const nx = -8 + m.x, ny = 402 * m.sy + m.y, at_ = (u, v, f) => W.copy(P).addScaledVector(side, (nx + u * co - v * si) * k).addScaledVector(fwd, f).setY(P.y + (ny + u * si + v * co) * k);
    if (EARS[m.hd]) for (const [u, v, r, w, o] of EARS[m.hd]) { const e = u * s > 10 ? 1 : 0, h = m.hear[e]; cards.put(h > .5 ? 'ear2' : 'ear', at_(u * s, v, -d), k * .92, 60, 122, { fx: w, flip: (h > .5 ? !e : o ^ (s < 0)), turn: m.tilt + r * s - (e ? 1 : -1) * (m.ear[e] + .22 * h), glow: 1.1 }); }
    cards.put(m.hd, at_(0, 0, -d * 2), k, 170, 236, { turn: m.tilt, flip: m.flip, glow: 1.1, snow: .014 }); if (m.lids) cards.put('blink', at_(0, 0, -d * 2.4), k, 70, 106, { turn: m.tilt, glow: 1.1 }); }
  const boatCat = { hd: 'nape', flip: 0, tilt: 0, x: 0, y: 6, sy: 1, n: 7, long: 210, tip: 1, ear: [0, 0], hear: [0, 0], lids: 0 }, cat_ = (x, y, z, k, now) => { boatCat.tilt = .1 * Math.sin(now * 2); boatCat.tip = .9 + .2 * Math.sin(now * 3); puss(F.set(x, y, z), k, boatCat, .02); };
  // somebody's tied up, and it isn't here
  function hope(i, row) { const m = S.mind; m.fl[berthX(i) > berthX(CAT) ? 1 : 0] = .2; if (!m.at && m.rest > (S.auto < .5 && S.L.lev > .3 ? 4 : .5)) { m.at = { i, row, t: 0 }; m.low = Math.min(.35, m.low + .03); } }
  // what she's thinking, as far as anybody can tell from behind. She watches each one all the way in. Then it goes somewhere else
  function mull(cam, dt, now, sx) { const m = S.mind, c = S.cat, L = HU.uHaPool.value; let tx = 0, tz = GATE - 8, perk = .15, sag = m.low, off = 0; m.rest += dt;
    if (c.m === 'see') { tx = berthX(CAT); tz = -5; perk = 1.5; sag = 0; }
    else if (m.at) { const a = m.at; a.t += dt; tx = berthX(a.i); tz = -rowZ(a.row); if (a.t < .9) perk = .8; else { perk = 0; sag = 1; } off = 1 - .6 * smooth(1.3, 2, a.t); if (a.t > 2.6) { m.at = null; m.rest = 0; } }
    else if (L.w > .3) { tx = L.x; tz = L.y; perk = .3; }
    else for (const b of boats) if (b.s === 'wave' && !b.out && !b.spot) { const z = Math.min(GATE + gone(b), -7); if (z > tz) { tz = z; perk = .15 + .5 * smooth(-60, -10, z); } }
    edge.set(tx, 1, tz).project(cam); const go = (v, to, r) => v + (to - v) * (1 - Math.exp(-dt * r)); m.yaw = go(m.yaw, c.m === 'see' ? 0 : clamp((edge.x * .5 + .5 - sx) * eye.as / eye.cat * .5 * (off || mix(.6, 1, smooth(-90, -12, tz))), -1, 1), off && off < 1 ? 2.5 : 6.5); m.up = go(m.up, clamp(edge.y, -1, 1), 5); m.perk = go(m.perk, perk, 8); m.sag = go(m.sag, sag, sag > m.sag ? 3.2 : 1.5);
    // turned a little, turned a lot
    const w = Math.abs(m.yaw), to = [0, .26, .62]; if (w > (to[m.at_ + 1] ?? 9) + .03) m.at_++; else if (w < to[m.at_] - .03) m.at_--; m.hd = ['nape', 'quart', 'side'][m.at_]; m.flip = m.yaw > 0 ? 1 : 0; if (!m.at_) m.flip = 0;
    m.x = m.yaw * 13; m.y = 16 * m.up + 13 * m.perk - 27 * m.sag; m.tilt = -m.yaw * (.07 + .13 * m.sag) + .025 * Math.sin(now * .37) + .02; m.lids = 0;
    // round over her shoulder, a look, a slow blink, and back to it
    if (S.stare > 0 && c.m === 'sit') { m.st += dt; const e = Math.min(m.st, S.stare); m.flip = e < .24 ? 1 : 0; m.hd = e < .12 ? 'quart' : e < .24 ? 'side' : 'face'; m.y = 4; m.x = 6; m.tilt = -.05; m.lids = m.st > 1.15 && m.st < 1.75; } else m.st = 0;
    // ears. The one that's nearest the bell goes round to it by itself
    const f = S.flare, on = f < 1.7 ? smooth(0, .12, f) * (1 - smooth(1.2, 1.6, f)) : 0, sd = bell.x > berthX(CAT) ? 1 : 0; m.nf -= dt; if (m.nf < 0) { const h = some(Math.floor(now * 10), 7); m.nf = 2.5 + 6 * h; m.fl[h * 97 % 1 > .5 ? 1 : 0] = .2; }
    for (const e of [0, 1]) { m.fl[e] = Math.max(0, m.fl[e] - dt); m.hear[e] = e === sd ? on : 0; m.ear[e] = .46 * m.sag - .14 * m.perk + .34 * Math.sin(m.fl[e] / .2 * PI) + (e === sd ? on * .1 * Math.sin(f * 26) * Math.exp(-f * 3) : 0); }
    // the tip of her tail, on the wood. Up slowly, down quick
    m.tap += dt * (c.m === 'see' ? 3 : .52 + .25 * m.perk) * (1 - .55 * m.sag); const p = m.tap % 1, hi = (.45 + .55 * some(Math.floor(m.tap), 9)) * (1 - .6 * m.sag); m.tip = go(m.tip, hi * (p < .58 ? smooth(.05, .5, p) : p < .78 ? .25 * Math.sin(smooth(.66, .78, p) * PI) : 0), p > .58 && p < .7 ? 34 : 14); return m; }
  // he throws his net in the wave. Whatever's in it comes out
  function netting(N, dt) { N.t += dt; const t = N.t, at_ = Math.round(sewP.x / PITCH) + MID, a = V(sewP.x, 5, 3), b = V(sewP.x + 2, .3, -17); if (t < .8) { const e = t / .8; F.copy(a).lerp(b, e); F.y += 9 * Math.sin(e * PI); cards.put('net', F, mix(.015, .085, e), 62, 62, { turn: t * 5, sy: mix(1, .55, e) }); } else { if (!N.got) { N.got = 1; plop(); sea.peb.push([b.x, b.z, 1.6, 1]); const w = boats.filter(b => b.s === 'wave' && !b.out && gone(b) > 48).sort((p, r) => gone(r) - gone(p))[0]; if (w) { kill(w, w.solo ? 28 : 12); w.s = 'home'; N.b = 1; } } const e = smooth(1.2, 2.5, t); F.copy(b).lerp(V(berthX(at_), .8, -rowZ(berth[at_].length)), e); if (N.b) { N.w ||= (() => { const h = { x: b.x, z: b.z }; const m = moor(at_, h); m.from = h; m.bz = b.z; m.hold = 1; return m; })(); F.set(N.w.x, N.w.y + 1.1, N.w.z); if (t < 3.6) cards.put('net', F, .062 * (1 - smooth(3, 3.6, t)), 62, 70, { sy: .8 }); } else { F.y += .8 * Math.abs(Math.sin(t * 5)); cards.put('fish', F, .017, 100, 60, { turn: .5 * Math.sin(t * 14) }); } } if (t > 3.8) S.net = null; }
  // the notebook, held up. A little boat for every boat, and behind them in blue what the sum says he ought to have by now
  function notes() { const x = book.getContext('2d'), k = book.width / 768, w = 23, X = i => 28 + (i + .5) * w, base = 250, n = tally.reduce((a, b) => a + b, 0), big = Math.max(5, ...tally), row = Math.min(34, 214 / big), at_ = i => S.odds[i] / Math.max(1e-6, S.odds.reduce((a, b) => a + b, 0)) * n * row; x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = '#f7eed8'; x.fillRect(0, 0, 768, 308); x.lineCap = x.lineJoin = 'round';
    if (n) { x.beginPath(); x.moveTo(X(0), base); for (let i = 0; i < NB; i++) { const a = X(i), b = base - at_(i); if (!i) x.lineTo(a, b); else { const c = X(i - 1), d = base - at_(i - 1); x.bezierCurveTo(c + w / 2, d, a - w / 2, b, a, b); } } x.lineTo(X(NB - 1), base); x.closePath(); x.fillStyle = '#9fc0cd'; x.fill(); }
    for (let i = 0; i < NB; i++) for (let m = 0; m < tally[i]; m++) { const a = X(i) + 1.5 * Math.sin(i * 7 + m * 3), b = base - 5 - m * row, h = Math.min(1, row / 27); x.fillStyle = INK; x.beginPath(); x.moveTo(a - 11.5, b - 7 * h); x.quadraticCurveTo(a, b - 1 * h, a + 11.5, b - 8 * h); x.quadraticCurveTo(a + 6, b + 3 * h, a, b + 3 * h); x.quadraticCurveTo(a - 7, b + 3 * h, a - 11.5, b - 7 * h); x.fill(); x.lineWidth = 1.8; x.strokeStyle = INK; x.fillStyle = '#fffaf0'; x.beginPath(); x.moveTo(a - 6, b - 8 * h); x.lineTo(a - 7, b - 24 * h); x.lineTo(a + 7, b - 25 * h); x.lineTo(a + 6, b - 8 * h); x.stroke(); x.closePath(); x.fill(); }
    x.strokeStyle = INK; x.lineWidth = 3.5; x.beginPath(); x.moveTo(20, base + 1); x.quadraticCurveTo(380, base + 4, 750, base); x.stroke(); { const a = X(CAT), b = 280; x.fillStyle = GINGER; x.strokeStyle = INK; x.lineWidth = 2.4; x.beginPath(); x.moveTo(a - 11, b + 2); x.lineTo(a - 10, b - 15); x.lineTo(a - 3, b - 8); x.lineTo(a + 3, b - 8); x.lineTo(a + 10, b - 15); x.lineTo(a + 11, b + 2); x.quadraticCurveTo(a, b + 14, a - 11, b + 2); x.fill(); x.stroke(); x.beginPath(); x.moveTo(a - 6, b); x.lineTo(a - 3, b); x.moveTo(a + 3, b); x.lineTo(a + 6, b); x.stroke(); } bookT.needsUpdate = true; }

  // ---- what answers
  const box = (p, r, f, x = {}) => ({ p, r, f, quiet: 1, ...x }), gapP = [0, 1].map(i => V((i - .5) * APART, 1, WALL)), lampP = V(), bell = V(-27, 5, 5);
  function touch() { const a = [], c = S.cat; if (c.m === 'sit') a.push(box(F.copy(catP).setY(catP.y + eye.cat * 4 * eye.span).clone(), eye.cat * 9 * eye.span * .45, () => { S.stare = 2.6; mew(.9); S.pets++; }));
    if (c.m === 'ride') a.push(box(V(c.h.x, 2.4, c.h.z), 2.2, () => { mew(.9); c.h.hop = .7; }));
    for (const i of [0, 1]) a.push(box(gapP[i], 4, () => shut(i))); lampP.set(tower.position.x, 13, tower.position.z); a.push(box(lampP, 5, () => { S.L.on = !S.L.on; snd(s => S.L.on ? s.strike() : s.snuff()); }));
    a.push(box(V(sewP.x, 3.6, sewP.z), 3.2, () => { if (S.net) return; S.net = { t: 0 }; snd((s, t) => s.whoosh(.9)); })); a.push(box(V(bookP.x, 3.8, bookP.z), 2.6, () => { if (S.read > .5) { S.read = 0; return; } notes(); S.read = 7; snd((s, t) => s.hiss(t, .25, .05, 2600, 'bandpass', 1, .05)); }));
    a.push(box(bell, 3.4, () => { S.flare = 0; S.swing = 1; snd(s => s.toll(55)); for (const g of S.gulls) if (!g.off) g.off = .01; })); for (const g of S.gulls) if (!g.off) a.push(box(g.p, 2.4, () => { g.off = .01; snd((s, t) => { for (let i = 0; i < 3; i++) { const o = s.tone(1250, t + i * .19, .15, .03, 'triangle', s.lp, .02, .08); o.frequency.setValueAtTime(980, t + i * .19); o.frequency.linearRampToValueAtTime(1330, t + i * .19 + .05); o.frequency.linearRampToValueAtTime(900, t + i * .19 + .15); } }); }));
    for (const h of home) if (!h.keep) a.push(box(V(h.x, 1, h.z), 1.5, () => { h.hop = 1; tok(h.i, 1.2); }, { last: 0 })); return a; }
  function poke(h) { if (h.sky || !h.d || h.d.y > -.012) { S.gust = 9; S.blew++; snd(s => s.gust(3)); return true; } const l = -h.o.y / h.d.y, x = h.o.x + h.d.x * l, z = h.o.z + h.d.z * l; if (Math.abs(x) < HALF - 4 && z > ZA + 4 && z < -1 && Math.abs(z - WALL) > 2) { sea.peb.push([x, z, 1.25, 1.5]); plop(); } else drum(140, .1); return true; }
  R.boats_ = () => boats; return { own: true, show: 150, step, view, touch, poke, enter(first) {
    U.uAmb.value = 1; U.uAmbC.value.set(1, 1, 1); sea.clear(); sea.gap.value.set(-APART / 2, GAP / 2, APART / 2, GAP / 2); boats = []; home = []; kills = []; berth.forEach(b => b.length = 0); tally.fill(0); HU.uHaBook.value.set(0, 0, 0, 0);
    Object.assign(S, { t: 0, due: 2.2, last: 26, go: 0, n: 0, count: 0, on: true, hold: 0, must: 0, night: 0, seen: 0, lookT: 0, dips: 0, played: 0, wind: 0, gust: 0, blew: 0, gin: 0, up: 0, splash: 9, odds: new Array(NB).fill(0), drift: 0, flare: 99, wrote: 0, stare: 0, glanced: 0, told: 0, pushed: 0, pets: 0, read: 0, net: null, boom: [0, 0], shut: [0, 0], cat: { m: 'sit', t: 0 }, mind: { yaw: 0, up: 0, sag: 0, low: 0, perk: 0, at: null, at_: 0, rest: 9, st: 0, nf: 3, tap: 0, tip: 0, fl: [0, 0], ear: [0, 0], hear: [0, 0] }, g: { t: 0, x: -APART / 2, z: WALL, b: null }, L: { x: 24, z: -20, tx: 0, tz: 0, r: 5.4, lev: 0, v: 0, alone: 0, on: true, px: 0, py: 0, free: 1 }, gulls: [[-24, 14, -46, 9, .16], [-15, 17, -52, 6, -.2], [30, 13, -34, 8, .13], [18, 20, -90, 12, -.1]].map(([x, y, z, r, w], i) => ({ x, y, z, r, w, a: i * 1.9, t: 0, off: 0, p: V(x, y, z) })) });
    tower.position.set(31, 0, 4); gong.position.set(-27, 0, 5.4); un.uSkin.value.fill(0); un.uSkin.value[1] = R.visits_ > 1 ? 1 : 0; } };
}
