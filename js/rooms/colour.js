// The colour that isn't there. There's a tiger in this one, and it has never been drawn.
// What's on the screen is bamboo, in plain ink. First it's shown in all the wrong colours, and you look at a flower
// for a while. Then the colours go, and your own eyes print the right ones: orange between the leaves, and the leaves
// are its stripes, and the flower is its nose. Take a picture and you've got a picture of some bamboo.
import * as THREE from '../lib/three.module.js';
import { Build, V, rnd, curve, geometry } from '../build.js';
import { Walker } from '../feet.js';
const PI = Math.PI, TAU = PI * 2, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mixn = (a, b, k) => a + (b - a) * k;

// ---- how big things are. One 'unit' is half the width of the animal's face, and its nose is at 0, 0.
// The face is measured on a sheet D0 in front of the eye, where a unit is U0 long.
const U0 = 2.8, D0 = 14, CY = 3.4, EXT = 2.7;
// where you stand the first time, and the clearing
const EYE = V(0, CY, 0), FA = V(0, CY, -8), FB = V(-46, 1.25, -6), EYEB = V(-46, 5.6, 9);

// the wrong colours. Each one is there for what the eye makes of it afterwards
export const DYE = { mist: [.925, .561, .769], fur: [.039, .447, .769], pale: [.298, .290, .408], stripe: [.992, .953, .863], iris: [.251, .157, .722], pupil: [1, .973, .910], nose: [.102, .541, .502], snow: [1, .82, .64], cane: [.80, .37, .60], cane2: [.90, .50, .70] };
const g3 = a => `vec3(${a.map(x => x.toFixed(3)).join(',')})`, css = a => `rgb(${a.map(x => Math.round(x * 255)).join(',')})`;

// ---- leaves. Base, tip, bend, width
function blade(a, b, bend, w, n) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, o = [];
  const prof = t => { const u = clamp((t - .07) / .93); return Math.max(t < .12 ? .06 : .025, Math.pow(u, .62) * Math.pow(1 - u, 1.05) / .487); };
  const c = t => { const k = Math.sin(PI * Math.pow(t, .8)) * bend * L; return [a[0] + dx * t + nx * k, a[1] + dy * t + ny * k]; };
  for (let i = 0; i <= n; i++) { const t = i / n, p = c(t), q = c(Math.min(1, t + .01)), r = c(Math.max(0, t - .01)), tx = q[0] - r[0], ty = q[1] - r[1], l = Math.hypot(tx, ty); o.push([p[0], p[1], -ty / l, tx / l, w * .5 * prof(t)]); }
  return o;
}
// a point on one: u from base to tip, v from side to side
const on = (P, u, v) => { const n = P.length - 1, i = Math.min(n - 1, Math.floor(u * n)), f = u * n - i, p = P[i], q = P[i + 1], h = mixn(p[4], q[4], f) * (v - .5) * 2; return [mixn(p[0], q[0], f) + mixn(p[2], q[2], f) * h, mixn(p[1], q[1], f) + mixn(p[3], q[3], f) * h, h]; };
// the sprays that will turn out to be stripes: where the twig ends, how deep in the grove it hangs, its leaves, and where the twig comes from
const STRIPES = [
  [[0, 1.50], 11.6, [[[0, .56], 0, .115], [[.17, .80], .08, .09], [[.40, .74], .18, .12], [[.64, .92], .25, .125], [[.80, 1.16], .26, .10], [[-.18, .80], -.08, .09], [[-.41, .73], -.18, .12], [[-.65, .92], -.25, .125], [[-.79, 1.17], -.26, .10]], [[.10, 1.86], [.55, 2.35], [1.3, 2.9]]],
  [[1.56, .74], 13.2, [[[.76, .90], .14, .12], [[.80, .62], .10, .14], [[.86, .36], .05, .12]], [[1.95, .96], [2.5, 1.08], [3.6, 1.02]]],
  [[-1.52, .78], 16.4, [[[-.77, .90], -.14, .12], [[-.79, .63], -.10, .14], [[-.87, .36], -.05, .12]], [[-1.9, 1.06], [-2.4, 1.2], [-3.4, 1.5]]],
  [[1.66, .02], 16.0, [[[.84, .16], .12, .12], [[.70, -.06], .14, .14], [[.66, -.30], .12, .14], [[.80, -.52], .08, .12]], [[2.05, .20], [2.6, .22], [3.7, .02]]],
  [[-1.68, .06], 12.6, [[[-.85, .17], -.12, .12], [[-.70, -.05], -.14, .14], [[-.67, -.30], -.12, .14], [[-.79, -.53], -.08, .12]], [[-2.1, .28], [-2.7, .36], [-3.7, .30]]],
  [[1.86, -.46], 12.2, [[[1.16, -.66], .16, .13], [[1.02, -.96], .12, .16], [[1.20, -1.30], .08, .16]], [[2.2, -.28], [2.8, -.30], [3.8, -.55]]],
  [[-1.84, -.48], 14.6, [[[-1.15, -.67], -.16, .13], [[-1.02, -.98], -.12, .16], [[-1.22, -1.30], -.08, .16]], [[-2.2, -.24], [-2.8, -.14], [-3.8, -.2]]],
];
// and the ones that are only bamboo: where, how deep, which way they hang, how many leaves, how long
const WILD = [[-2.35, 1.42, 13, -1.5, 5, .74], [-1.25, 1.98, 17, -1.7, 4, .66], [2.45, 1.52, 15, -1.75, 5, .70], [1.42, 1.90, 18, -1.3, 4, .58], [-2.75, .50, 18, -1.35, 4, .62], [2.72, .62, 19, -1.9, 4, .56], [-2.55, -.62, 11.5, -1.2, 4, .72], [2.62, -.86, 16, -1.8, 4, .6], [-.62, 2.45, 13, -1.4, 5, .72], [.95, 2.62, 15, -1.7, 4, .66]];
const place = (x, y, d) => V(x * U0 * d / D0, y * U0 * d / D0, -d);
function leaf(b, a, tip, bend, w, d, n = 18) { const P = blade(a, tip, bend, w, n), k = U0 * d / D0; b.as(203).sheet((u, v) => { const [x, y, h] = on(P, u, v); return V(x * k, y * k, -d - .22 * Math.abs(h) * k); }, n, 2); }
const twig = (b, pts, d, r) => b.as(204).tube(curve(pts.map(p => place(p[0], p[1], d)), 22), t => r * d / D0 * (.45 + .75 * t), { seg: 6 });
function spray(b, x, y, d, a, n, len, s) { twig(b, [[x, y], [x + .10 * Math.sign(x || 1), y + .28], [x + .34 * Math.sign(x || 1), y + .72], [x + .9 * Math.sign(x || 1), y + 1.3]], d, .055); for (let j = 0; j < n; j++) { const t = a + (j - (n - 1) / 2) * (.46 + .14 * rnd(s + j)), L = len * (.72 + .5 * rnd(s * 3 + j * 7)); leaf(b, [x, y], [x + Math.cos(t) * L, y + Math.sin(t) * L], (rnd(s + j * 5) - .5) * .30, .10 + .05 * rnd(s * 2 + j), d); } }

// ---- the ground: a bank of snow with a drop behind it, then open snow over by the clearing
export const land = (x, z) => { const w = ss(-28, -15, x), crest = -17 - .8 * Math.sin(x * .16 + 1) - .5 * Math.sin(x * .41); return .16 * Math.sin(x * .33 + z * .21) + .12 * Math.sin(z * .5 - x * .17) - w * 7 * ss(crest, crest - 7, z) + .28 * w * Math.exp(-Math.pow((z - crest) / 2.2, 2)); };

export const info = { lights: 1, draw: colourHand };
export const print = [0x161616, 0x4c4c4c, 0x8e8e8e, 0xcccccc, 0xf0f0f0];
// four chords, and each one's as far as you can get from the one before it. The second of a pair comes up in the quiet after the first, the way the colour does
const WASH = [[48, 64, 67, 71], [54, 61, 66, 70], [45, 61, 64, 68], [51, 58, 67, 70]], TOPS = [[76, 79, 74], [73, 78, 70], [76, 73, 80], [74, 79, 82]];
let on_ = 0;
export const band = { bpm: 46, level: 1.9, beats: 6, wet: .9, cast: { pluck: 'vibes', hand: 'glasses' }, players: ['strings', 'bowvibes', 'glasses', 'flute', 'contra', 'cello', 'vibes'],
  finger(S, y, t) { const c = WASH[on_]; S.play('vibes', c[1 + Math.floor((y * .5 + .499) * 3)] + (y > .5 ? 12 : 0), t, undefined, .34); },
  tune(S, t, e, bar, s) { const k = bar % 24, p = Math.floor(k / 6), q = k % 6, first = q < 4, i = p % 2 ? (first ? 2 : 3) : first ? 0 : 1, c = WASH[i], T = TOPS[i]; if (q === 3 && e > 2) return; // a breath, with nothing in it
    if (e === 0 && (q === 0 || q === 4)) { on_ = i; const len = s * (first ? 19 : 10), o = { attack: first ? 2.6 : 3.6, release: 2.4 }, v = first ? .20 : .11; S.play('contra', c[0] - 12, t, len, v * .9, o); S.play('cello', c[0], t, len, v, o); for (const m of c.slice(1)) S.play(first ? 'strings' : 'bowvibes', m, t + .1, len, v * (first ? .75 : 1.2), o); }
    if (first && q === 1 && e === 0) S.play('glasses', T[0] > 76 ? T[0] - 12 : T[0], t, s * 7, .13, { attack: 1.4, release: 1.6 }); if (first && q === 2 && (e === 0 || e === 3)) S.play('flute', T[e ? 1 : 0], t, s * (e ? 5 : 2.8), .15, { attack: .3, release: .7, vib: 8 }); if (!first && q === 5 && e === 1) S.play('glasses', T[2] > 76 ? T[2] - 12 : T[2], t, s * 4, .08, { attack: 1.2, release: 1.4 }); } };
export const says = [["Look at the flower. Keep looking."], ["You know about the flower."]];

// ---- what things are made of. Everything carries two prints at once: a grey for the ink, and a flat wrong colour.
// The grey goes out as light, the colour goes out where the glow would be.
const two = `chk=0.;pa=1.;alb=0.;emis=2.5*max(pig.r,max(pig.g,pig.b));lift=tone-emis;`;
export const surf = {
  // snow
  201: `float st=fbm(vec2(vP.x*.045,vP.z*.17)+.6*vn(vP.xz*.11));float fd=min(length(vP.xz-vec2(${FA.x},${FA.z}.)),length(vP.xz-vec2(${FB.x}.,${FB.z}.)));float sh=max(step(.53,st),smoothstep(.36,.33,fd));float tone=.965-.055*sh;tone=mix(tone,.6,smoothstep(.17,.15,fd));pig=${g3(DYE.snow)};pig=mix(pig,vec3(1.,.90,.76),sh*.7);hp=vP;hs=0.;lineS=.75;${two}`,
  // canes: one side lit, joints every so often, brushed on dry
  202: `float a=dot(n,normalize(vec3(-.62,.25,.74)));float dry=vn(vec2(uv.y*34.+idv*3.,vO.y*.35+idv));float lit=smoothstep(.10,.34,a+.34*(dry-.5));float jy=vO.y/2.6;float j=abs(fract(jy+.5)-.5);float tone=mix(.17,.60,lit);tone=mix(tone,.86,step(.62,a)*step(.3,dry));tone=mix(tone,.92,smoothstep(.030,.022,abs(j-.036)));ink=line(j,.010)*.9;pig=mix(${g3(DYE.cane)},${g3(DYE.cane2)},lit);hp=vP;hd=normalize(vec3(.1,1.,.2));hs=.55;sp=4.4;lineS=.5;${two}`,
  // leaves
  203: `float m=abs(uv.y-.5);float br=vn(vec2(uv.x*3.+idv*1.7,uv.y*17.+idv*5.));float tone=.135+.05*vn(vec2(uv.x*2.,idv));tone=mix(tone,.62,smoothstep(.70,.80,br)*smoothstep(.42,.95,uv.x)*.8);ink=-line(m,.012)*.34*smoothstep(.95,.6,uv.x)*smoothstep(.02,.1,uv.x);pig=${g3(DYE.stripe)};pig=mix(pig,vec3(.98,.86,.80),line(m,.02)*.5);hs=0.;lineS=.35;${two}`,
  204: `float tone=.15;pig=${g3(DYE.stripe)};hs=0.;lineS=.3;${two}`,
  // the flower. Sixteen petals, and a dark middle to rest your eye on
  205: `vec2 q=(uv-.5)*2.;float r=length(q),an=atan(q.x,q.y);if(r>1.)discard;float tone=-1.;vec3 pc=vec3(0.);float ed=0.;
    for(int i=0;i<16;i++){float fi=float(i);bool in_=i>=8;float op=smoothstep(0.,1.,uRoomT.x*16.5-(in_?fi:fi));float a=(mod(fi,8.)+(in_?.5:0.))*.785398+.0;vec2 e=vec2(sin(a),cos(a));vec2 p=vec2(dot(q,e),dot(q,vec2(e.y,-e.x)));float ln=mix(.36,in_?.74:.97,op)*(1.+.012*sin(uRoomT.y+fi*.4)),wd=mix(.085,in_?.17:.215,op);float t=clamp(p.x/ln,0.,1.);float pf=pow(sin(3.14159*pow(t,.86)),.72)*(1.+.10*(1.-t));float d=abs(p.y)-wd*pf;if(p.x>0.&&p.x<ln&&d<0.){float sh=smoothstep(.12,.9,t);float v_=line(abs(fract(p.y/wd*2.2)-.5),.05)*smoothstep(.95,.35,t);tone=mix(.80,.99,sh)-.10*step(0.,p.y);pc=mix(vec3(.05,.40,.40),vec3(.36,.80,.74),sh);pc=mix(pc,vec3(.86,.96,.88),smoothstep(.80,.97,t));pc*=1.-.12*step(0.,p.y);ed=max(v_*.45,smoothstep(-.030,-.008,d));ed=max(ed,smoothstep(ln-.03,ln-.008,p.x));}}
    float sr=.235+.016*sin(an*24.);float dt=length(vec2(fract(an*2.5465)-.5,(r-.225)*9.));if(r<sr){tone=.93;pc=vec3(1.,.80,.30);ed=0.;}ed=max(ed,line(abs(r-sr),.010)*.9);if(r<.30&&dt<.30){tone=.2;pc=vec3(.80,.28,.10);ed=0.;}ed=max(ed,line(abs(r-.150),.008)*.8);if(r<.105){tone=.03;pc=vec3(.05,.03,.10);ed=0.;}float gl=length(q-vec2(-.035,.035));if(gl<.022){tone=1.;pc=vec3(1.);}
    if(tone<0.)discard;pig=mix(pc,vec3(.04,.20,.26),ed*.75);ink=ed;hs=0.;lineS=.0;${two}`,
  // where it's been
  206: `vec2 q=(uv-.5)*2.;float d=length((q-vec2(0.,-.30))*vec2(1.,1.18)-vec2(0.,.10*cos(q.x*7.)))-.40;for(int i=0;i<4;i++){float k=float(i)-1.5;vec2 c=vec2(k*.40,.50-.17*k*k*.72);d=min(d,length((q-c)*vec2(1.18,.92))-.185);}float wb=(vn(q*4.+idv)-.5)*.07;if(d+wb>.0)discard;float cover=smoothstep(uRoomU.x*1.25-.1,uRoomU.x*1.25,vn(vP.xz*3.1)*.75+.25*vn(vP.xz*9.));if(cover<.5)discard;float tone=mix(.30,.62,smoothstep(-.02,-.17,d+q.y*.10-q.x*.06));pig=mix(vec3(.90,.52,.40),vec3(.97,.70,.52),step(.5,tone));hs=0.;lineS=0.;${two}`,
  // a bit of snow that got kicked up
  207: `vec2 q=(uv-.5)*2.;float r=length(q)+.30*(vn(q*2.1+idv*5.)-.5);if(r>.82)discard;float tone=1.02;pig=vec3(1.,.93,.86);hs=0.;lineS=.25;${two}`,
};
export const cut = {};

// ---- the drawing hand for this one. Two pictures out of one drawing: plain ink with no colour in it at all, and the wrong colours, flat as playing cards.
// the bit of its face with an eye in it: left, bottom, width, height
const LID = ['.10', '.08', '.74', '.52'];
function colourHand(lib) { return /* glsl */`layout(location=0) out vec4 o; in vec2 vUv;
uniform highp sampler2D tA; uniform sampler2D tB,tC,tPaper,uCoPlate,uCoGhost; uniform vec2 uRes; uniform float uPx,uSeed,uAsp,uWob,uBold; uniform vec3 uPal[5];
uniform vec4 uCoFace; // how big the face is on the page, how sharp, how far the dye has gone in
uniform vec4 uCoAir;  // mist, dusk, blank page, how thick the fog is
uniform vec4 uCoRing; // how many lights are lit, where the gap is, how far out, how big
uniform float uCoLife; // the page breathes, very slightly, which keeps what you're seeing from fading
uniform vec4 uCoSnow; // how much, how far it's fallen, how much has settled, and how far that's slipped
uniform sampler2D uCoLid; // its eyes the other way: shut if they're open, open if they're shut
uniform vec4 uCoEye;  // how far each lid has gone, and 1 if it was asleep to begin with
uniform vec4 uCoEar;  // how far round each ear is, how hard the tail's going, and where it's got to
uniform float uCoSit; // how far down its feet are. Whatever's between them and its chin gets squashed to fit
uniform vec4 uCoShake; // how hard it's shaking, how long since the snow came off, a gust, and where the shake has got to
uniform float uCoCubA; uniform float uCoLit[12]; // each of the lights
uniform sampler2D uCoCub; uniform vec4 uCoCubAt; // the small one: where its feet are, how big, and which drawing (minus if it's going left)
uniform vec4 uCoBit; // a bit torn out of the page: where, how far up it's come, and how far it's gone
uniform vec4 uCoGrove; uniform mat3 uVw; uniform vec3 uEye; uniform float uF; uniform sampler2D uMap; // are you up and about, how white it's gone
uniform sampler2D uCoSpk; uniform vec4 uCoHush; // the still snow, how dark it is behind it, and how much of it there is
${LICK}
${lib}
vec4 Af(vec2 uv){vec4 a=texture(tA,uv);if(a.z<=0.)a.z=6000.;return a;}
float idl(vec4 c,vec4 n){return step(.004,abs(c.w-n.w))*max(step(n.z*1.003,c.z),step(abs(c.z-n.z),c.z*.003)*step(n.w,c.w));}
float edge(vec2 uv,float w){vec4 c=Af(uv);vec2 e=w*uPx/uRes;vec4 l=Af(uv-vec2(e.x,0.)),r=Af(uv+vec2(e.x,0.)),u=Af(uv+vec2(0.,e.y)),d=Af(uv-vec2(0.,e.y));float m=min(min(l.z,r.z),min(u.z,d.z));vec2 nu=l.z==m?vec2(-e.x,0.):r.z==m?vec2(e.x,0.):u.z==m?vec2(0.,e.y):vec2(0.,-e.y);
  float dz=max(2.*c.z-l.z-r.z,2.*c.z-u.z-d.z)/max(.4,m);float ez=smoothstep(.02,.05,dz);float ei=max(max(idl(c,l),idl(c,r)),max(idl(c,u),idl(c,d)));float k=c.z>m*1.003?texture(tB,uv+nu).b:texture(tB,uv).b;return max(ez,ei*.92)*k*smoothstep(34.,15.,m);}
// the clean places. A tongue like that's a rasp, so they've got rough edges
float licked(vec2 q){float m=0.;for(int i=0;i<3;i++){vec4 k=uCoLick[i];if(k.w<-8.)continue;float d=lkD(k,q),r=vn(vec2(d*19.+k.x*50.,q.y*4.))-.5,f=vn(vec2(d*64.+k.x*90.,q.y*2.4));m=max(m,smoothstep(1.03,.95,abs(d)+.20*r)*smoothstep(-.02,.02,q.y-lkB(k,d)+.10*r)*smoothstep(.006,-.006,q.y-lkF(k,d)+.012*r)*(1.-.75*smoothstep(.70,.78,f)*smoothstep(.55,.95,abs(d)+.3*r)));}return m;}
float blk(float x,float th){float a=clamp(fwidth(x)*.9,.008,.05);return smoothstep(th-a,th+a,x);}
// the grain of the plank the mist was printed from
float plank(vec2 p){float w=fbm(p*vec2(.9,2.6)+3.);float k=length((p-vec2(1.25,.9))*vec2(.55,1.5));float s=(p.y*7.+w*3.2+1.2*exp(-k*k*7.)*sin(k*30.));return smoothstep(.62,.98,abs(fract(s*2.6)-.5)*2.)*(.45+.55*vn(p*vec2(3.,60.)));}
// is something sitting here? Nothing on the page says so
vec2 sat(vec2 uv,float l){vec2 k=(uv-.5)/uCoFace.xy;k.x+=uCoShake.x*sin(uCoShake.w-k.y*2.1);return textureLod(uCoGhost,k/${(EXT * 2).toFixed(2)}+.5,l).rg*vec2(smoothstep(-1.02,-.80,k.y+.05*sin(k.x*5.)),1.);}
float flakes(vec2 p,vec2 o_,float c,float r,float s){vec2 q=(p+o_)/c;vec2 id=floor(q);float m=0.;vec2 f=fract(q)-.5;vec2 h=h22(id+s);if(h21(id+s*3.)>.16){float R=r/c*(.65+.7*h.x);vec2 w=(id+.5+(h-.5)*(1.-2.2*R))*c-o_;R*=1.-sat((w-3.)*min(1.,uAsp)/vec2(uAsp,1.)+.5,2.).r;if(R<.004)return 0.;float a=length(f-(h-.5)*(1.-2.2*R))+.10*R*(vn(f*9.+h*40.)-.5);m=smoothstep(R,R-.9*fwidth(q.x),a);}return m;}
// what comes off when it shakes itself: every lump starts where the snow was lying, and goes outwards
float flung(vec2 q,float b,float c,float r,float v,float s){vec2 p=(q+vec2(0.,.55*b*b))/(1.+v*b),i0=floor(p/c-.5);float m=0.;for(int j=0;j<4;j++){vec2 id=i0+vec2(j&1,j>>1),h=h22(id+s),o=(id+.5+(h-.5)*.7)*c;float on=step(.24,sat(o*min(1.,uAsp)/vec2(uAsp,1.)+.5,1.).g);vec2 d=(p-o)*(1.+v*b);float R=r*(.35+.8*h.y)*(1.-b*b*.8),a=length(d)+.30*R*(vn(d/r*1.7+h*40.)-.5);m=max(m,on*smoothstep(R,R-1.2/min(uRes.x,uRes.y),a));}return m;}
void main(){
  vec2 px=vUv*uRes/uPx;vec4 pp=texture(tPaper,vUv*vec2(uAsp/1.6,1.)*.98+.005);
  vec2 wob=vec2(vn(px*.021+uSeed)+.35*vn(px*.07+uSeed+4.),vn(px*.021+uSeed+40.)+.35*vn(px*.07+uSeed+44.))-.675;vec2 u1=vUv+wob*uWob*uPx/uRes;
  vec2 P=vec2(vUv.x*uAsp,vUv.y);float gr=plank(P);
  // the empty air: mist in the ink, and in the dye whatever isn't bamboo
  float up=smoothstep(.15,1.,vUv.y);float skyT=.80+.05*smoothstep(.9,.2,vUv.y)-.05*up*up-.022*gr;
  vec2 k_=(vUv-.5)/uCoFace.xy;{float sd=k_.x<0.?-1.:1.;vec2 b=vec2(sd*.66,.72);float an=(sd<0.?uCoEar.x:uCoEar.y)*smoothstep(.66,.34,length(k_-vec2(sd*.90,1.04)))*sd,c=cos(an),s=sin(an);k_=b+mat2(c,s,-s,c)*(k_-b);k_.x+=uCoEar.z*sin(uCoEar.w-k_.y*1.7)*smoothstep(1.45,1.75,k_.x)*smoothstep(-.9,.9,k_.y);if(k_.y<-.97)k_.y=k_.y<.42-uCoSit?k_.y+uCoSit-2.02:-.97+(k_.y+.97)*.63/(uCoSit-1.39);}
  vec2 f=k_/${(EXT * 2).toFixed(2)}+.5;vec3 pl;float lap=0.;{float ld=(1.-uCoFace.z)*7.;if(ld<.05){pl=textureLod(uCoPlate,f,0.).rgb;lap=textureLod(uCoGhost,f,0.).r;}else{pl=vec3(0.);float R=exp2(ld)/2048.*1.1;for(int i=0;i<9;i++){float a=float(i)*2.4;vec2 g_=f+vec2(cos(a),sin(a))*sqrt((float(i)+.3)/9.)*R*1.6;pl+=textureLod(uCoPlate,g_,ld).rgb;lap+=textureLod(uCoGhost,g_,max(0.,ld-1.)).r;}pl/=9.;lap/=9.;}}
  // its eyelids
  {vec2 e=(vec2(abs(k_.x),k_.y)-vec2(${LID[0]},${LID[1]}))/vec2(${LID[2]},${LID[3]});float m=k_.x<0.?uCoEye.x:uCoEye.y;if(m>0.&&e.x>0.&&e.x<1.&&e.y>0.&&e.y<1.){bool dz=uCoEye.z>.5;vec3 q=textureLod(uCoLid,e,0.).rgb,op=dz?q:pl;float y=mix(.90,.10,dz?1.-m:m)+.16*(1.-pow((e.x-.52)*2.2,2.));float bl=step(.12,distance(op,${g3(DYE.fur)}));pl=(dz?e.y<y:e.y>y)?q:pl;pl=mix(pl,${g3(DYE.pale)},bl*step(abs(e.y-y),.035));}}
  float isM=smoothstep(.10,.02,distance(pl,${g3(DYE.mist)}));vec3 skyD=pl*(1.-.045*gr)*mix(1.,.93+.10*smoothstep(1.,.1,vUv.y),isM);skyD=mix(skyD,skyD*vec3(1.02,.93,.90),isM*smoothstep(.45,.0,vUv.y));
  // or, if you've got up: snow, ice, and air
  bool gv=uCoGrove.x>.5;vec3 dw=vec3(0.,0.,-1.);float gI=0.;
  if(gv){vec2 p_=(vUv-.5)*vec2(uAsp,1.)/min(1.,uAsp);dw=vec3(p_,-uF)*uVw/uF;float el=dw.y/length(dw);skyT=mix(.955,.80,smoothstep(.0,.85,el))-.022*gr;
    if(dw.y<-.001){float t=uEye.y/-dw.y;vec2 g_=uEye.xz+dw.xz*t;float R=length(dw)*t,fr=smoothstep(14.,80.,R);vec4 m=texture(uMap,g_/224.);float a=fwidth(m.g)*1.1+.003,dr=smoothstep(.5-a,.5+a,m.g),d2=smoothstep(.62-a,.62+a,m.g);float s_=.985-.050*dr-.045*d2;
      float lw=fwidth(m.g)+1e-4;gI=(smoothstep(1.7*lw,.6*lw,abs(m.g-.5))*.50+smoothstep(1.3*lw,.4*lw,abs(m.g-.62))*.32)*smoothstep(60.,12.,R)*smoothstep(.40,.60,vn(g_*.7))*step(m.b,.5);
      float b=fwidth(m.b)*1.1+.01,ic=smoothstep(.72-b,.72+b,m.b);float ti=.30+.10*vn(g_*vec2(.10,.9))+.05*vn(g_*.35+9.);gI=max(gI,smoothstep(2.,.8,abs(m.b-.72)/(fwidth(m.b)+1e-4))*step(.2,m.b)*.8*smoothstep(70.,14.,R));s_=mix(s_,ti,ic);skyT=mix(s_,.945,fr*(1.-.35*ic));}
  }
  // the part of it that's sitting in front of the snow
  vec3 lapD=clamp((pl-${g3(DYE.mist)}*(1.-lap))/max(lap,.08),0.,1.);
  // four looks at the drawing, so the edges come out clean
  vec3 D=vec3(0.);float T=0.,I=0.,K=0.,C=0.;vec2 e=.5/uRes;for(int i=0;i<4;i++){vec2 s=u1+e*vec2(i%2==0?-1.:1.,i<2?-1.:1.);float z=texture(tA,s).z;float on=step(1e-4,z);vec4 b=texture(tB,s),c=texelFetch(tC,ivec2(s*uRes),0);float fk=on*(1.-exp(-pow(max(0.,z-9.)*uCoAir.w,1.6)));if(gv){float hy=uEye.y+dw.y*z;fk=on*max(1.-exp(-pow(max(0.,z-20.)*.020,1.5)),smoothstep(8.,15.,z)*smoothstep(3.4,1.,hy));}fk=floor(fk*7.+.5+(pp.g-.5)*.4)/7.;fk*=step(.7,c.a)*mix(1.,step(19.,z),uCoFace.w);
    float keep=on*(1.-fk);C+=keep;T+=keep*b.g*2.;D+=keep*mix(c.rgb*b.a,lapD,lap*max(step(.99,c.r)*step(abs(c.g-.852),.045),step(.55,c.a)*step(c.a,.7)));I+=keep*(b.r-.5)*2.;K+=on*step(c.a,.8)*(c.a<.55?1.:.5);}C*=.25;T*=.25;D*=.25;I*=.25;K*=.25;I+=(1.-C)*gI;
  T+=(1.-C)*skyT;D+=(1.-C)*skyD;
  float ln=edge(u1,uBold*(.55+.8*vn(px*.013+7.)))*(.8+.4*pp.r);float w=T+(pp.r-.5)*.10+(pp.g-.5)*.05;
  // the ink. Not a drop of colour in it
  float g=uPal[0].r;g=mix(g,uPal[1].r,blk(w,.235));g=mix(g,uPal[2].r,blk(w,.46));g=mix(g,uPal[3].r,blk(w,.70));g=mix(g,uPal[4].r,blk(w,.90));g=mix(g,T,.42);g*=.965+.07*pp.r;
  g=mix(g,uPal[0].r*(.9+.3*pp.r),clamp(max(I,0.)*.86,0.,1.));g=mix(g,.80,clamp(-I,0.,1.));g=mix(g,uPal[0].r,clamp(ln,0.,1.)*smoothstep(.06,.2,g));
  vec2 q_=(vUv-.5)*vec2(uAsp,1.)/min(1.,uAsp);float lm=uCoHush.z>0.?licked(q_)*uCoHush.z:0.;float hasF=step(.55,K);float du=uCoAir.y*(1.-hasF*.35)*(1.-lm);g*=1.-du*mix(.34,.62,smoothstep(.42,.80,vUv.y));
  // the wrong colours
  vec3 d=D*(.975+.05*pp.r);d=mix(d,d*.80,clamp(max(I,0.)*.35,0.,1.));
  vec3 col=mix(vec3(g),d,uCoFace.w);
  // everything small that's lying about, and everybody
  if(gv){vec4 k=texture(uCoSpk,vUv)*(1.-C);float w_=k.r/max(k.a,.01);col=mix(col*(1.-k.a)+k.rgb*(.80+.45*pp.r),mix(col,mix(vec3(.992,.953,.863),vec3(.10,.42,.66),smoothstep(.3,.7,w_)),k.a),uCoFace.w);
    if(uCoGrove.y>0.){float n_=.55*fbm(P*3.1+uSeed)+.30*vn(P*9.)+.15*pp.r,y_=uCoGrove.y*1.5-.25;col=mix(col,vec3(.915)*(.965+.07*pp.r),smoothstep(n_-.14,n_+.14,y_));}}
  // fog over everything but the flower
  float v=length((vUv-.5)*vec2(uAsp,1.)/min(1.,uAsp));float mk=uCoAir.x*(1.-hasF)*(1.-.16*smoothstep(uCoRing.z*1.25,uCoRing.z*2.1,v)*step(K,.2));col=mix(col,vec3(.690)*(1.-.10*smoothstep(.55,1.1,v)),mk);
  // twelve lights, no edges to them
  if(uCoRing.x>0.){vec2 q=(vUv-.5)*vec2(uAsp,1.)/min(1.,uAsp);float a=0.;for(int i=0;i<12;i++){float n=float(i)*.523599;vec2 c=vec2(sin(n),cos(n))*uCoRing.z;float dd=abs(mod(float(i)-uCoRing.y+6.,12.)-6.);float on=smoothstep(.30,.62,dd);vec2 h=q-c;a+=on*uCoLit[i]*exp(-dot(h,h)/(2.*uCoRing.w*uCoRing.w));}col=mix(col,vec3(.910,.556,.941),min(1.,a)*uCoRing.x);}
  // snow
  if(uCoSnow.x>0.){vec2 q=(vUv-.5)*vec2(uAsp,1.)/min(1.,uAsp)+3.;float s=max(flakes(q,vec2(uCoShake.z,uCoSnow.y),.140,.0145,1.),max(flakes(q,vec2(.03+uCoShake.z*.8,uCoSnow.y*.80),.096,.0105,7.),flakes(q,vec2(.01+uCoShake.z*.62,uCoSnow.y*.62),.066,.0072,13.)));if(uCoShake.y>0.&&uCoShake.y<1.)s=max(s,max(flung(q-3.,uCoShake.y,.040,.022,1.15,3.),flung(q-3.,uCoShake.y,.031,.015,1.9,8.)));
    if(uCoSnow.z>0.){vec2 a_=sat(u1+vec2(0.,uCoSnow.w),0.);float h_=a_.g-1.+uCoSnow.z*.64;float fw=fwidth(h_)*.8+.004;s=max(s,smoothstep(-fw,fw,h_)*(1.-smoothstep(.45,.55,a_.r))*smoothstep(.5,.1,uCoSnow.w));}
    col=mix(col,vec3(.955+.04*pp.r),s*uCoSnow.x*(1.-hasF));}
  // and the snow that's stopped. If there's anything in it, you won't find it by looking
  if(uCoHush.y>0.){col=mix(col,vec3(.235+.10*vUv.y)*(.90+.2*pp.r)*(1.-.12*gr),uCoHush.x*(1.-lm));vec4 k=texture(uCoSpk,vUv);col=col*(1.-k.a)+k.rgb*(.945+.05*pp.r);}
  // the bare page, with only the flower and the footprints left on it
  col=mix(col,vec3(.835)*(.975+.05*pp.r),uCoAir.z*(1.-step(.2,K)));
  // the small one. You can take as many pictures of this as you like
  if(uCoCubAt.w!=0.){float w=abs(uCoCubAt.w)-1.,l=log2(max(1.,fwidth(q_.y)/uCoCubAt.z*${CUB.k}.));vec2 e=(q_-uCoCubAt.xy)/uCoCubAt.z*vec2(sign(uCoCubAt.w),1.)*vec2(${(CUB.k / CUB.w).toFixed(5)},${(CUB.k / CUB.h).toFixed(5)})+vec2(.5,${(.055 * CUB.k / CUB.h).toFixed(5)});if(e.x>0.&&e.x<1.&&e.y>0.&&e.y<1.){vec4 k=textureLod(uCoCub,(vec2(mod(w,4.),3.-floor(w/4.))+e)*.25,l);col=col*(1.-k.a*uCoCubA)+k.rgb*(.945+.09*pp.r)*uCoCubA;}}
  col*=1.-uCoLife;
  // and a bit of the paper, so you can see for yourself
  if(uCoBit.z>0.){float k=uCoBit.z,gz=uCoBit.w;vec2 c=uCoBit.xy,h=q_-c;float t1=.0085*(vn(q_*62.)-.5)+.0040*(vn(q_*190.)-.5),s=.058;
    float hd=max(abs(h.x),abs(h.y))-s+t1,in_=smoothstep(.0014,-.0014,hd);vec2 hs=h-vec2(-.006,.008);float sh=smoothstep(-.004,.010,max(abs(hs.x),abs(hs.y))-s+t1);col=mix(col,vec3(.46-.20*sh)*(.93+.14*pp.r),in_*smoothstep(0.,.08,k)*(1.-gz));
    float a=.17*k+.5*gz,ca=cos(a),sa=sin(a);vec2 o_=vec2(.016,.058)*k+vec2(.10,-.95*gz)*gz,g=mat2(ca,-sa,sa,ca)*(h-o_)/(1.+.10*k);vec2 z_=g+c;float t2=.0085*(vn(z_*62.)-.5)+.0040*(vn(z_*190.)-.5),pd=max(abs(g.x),abs(g.y))-s+t2;
    vec2 g2=mat2(ca,-sa,sa,ca)*(h-o_-vec2(.010,-.013)*(k+gz))/(1.+.10*k);float sd=smoothstep(.016,-.012,max(abs(g2.x),abs(g2.y))-s);col*=1.-.42*sd*smoothstep(0.,.1,k);
    float on=smoothstep(.0014,-.0014,pd)*step(.001,k);col=mix(col,mix(vec3(.93),vec3(.745+.05*vn(z_*vec2(40.,420.))),smoothstep(-.0035,-.0060,pd-.3*t2))*(.955+.09*pp.r),on);}
  vec2 m=min(vUv,1.-vUv)*vec2(uAsp,1.);float ed=min(m.x,m.y)+.026*(fbm(px*.012+3.)-.5)+.010*(vn(px*.09)-.5);float fin=smoothstep(.003,.012,ed);col=mix(vec3(.90)*(.95+.10*pp.r),col,fin);
  o=vec4(clamp(col,0.,1.),1.);
}`; }

const HEAD = () => spline(sym([[0, 1.10], [.36, 1.17], [.66, 1.08], [.93, .84], [1.10, .52], [1.17, .18], [1.32, -.04], [1.20, -.16], [1.29, -.36], [1.10, -.42], [1.12, -.64], [.90, -.66], [.72, -.84], [.40, -.93], [0, -.97]]), 8);
const BODY = () => spline([[1.05, -.35], [1.55, -.42], [1.92, -.70], [2.08, -.98], [2.12, -1.30], [2.11, -1.60], [1.96, -1.86], [1.66, -1.98], [1.24, -2.00], [1.02, -1.93], [.93, -1.78], [.90, -1.63], [.88, -1.80], [.78, -1.95], [.52, -2.02], [.24, -1.99], [.08, -1.86], [.03, -1.72], [0, -1.58], [-.03, -1.72], [-.08, -1.86], [-.24, -1.99], [-.52, -2.02], [-.78, -1.95], [-.88, -1.80], [-.90, -1.63], [-.93, -1.78], [-1.02, -1.93], [-1.24, -2.00], [-1.66, -1.98], [-1.94, -1.86], [-2.07, -1.60], [-2.08, -1.30], [-2.04, -.98], [-1.86, -.70], [-1.45, -.44], [-1.05, -.35]], 10);
const TAIL = () => { const T = spline([[1.7, -1.1], [2.05, -.85], [2.4, -.42], [2.36, .12], [2.08, .52], [2.10, .98], [2.5, 1.18]], 16, false), n = T.length, N = T.map((p, i) => { const a = T[Math.max(0, i - 1)], b = T[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }), w = i => { const e = i / (n - 1); return .17 * (e < .88 ? 1 : Math.sqrt(Math.max(.01, 1 - Math.pow((e - .88) / .12, 2)))); }, L = (i, s, m = 1) => [T[i][0] + s * N[i][0] * w(i) * m, T[i][1] + s * N[i][1] * w(i) * m]; return { n, L, edge: T.map((_, i) => L(i, 1)).concat(T.map((_, i) => L(i, -1)).reverse()) }; };
// ---- the animal, as the page will have it: everything it isn't, in every colour it isn't
const spline = (P, n, closed = true) => { const N = P.length, o = [], at = i => P[closed ? (i + N) % N : clamp(i, 0, N - 1)]; for (let i = 0; i < (closed ? N : N - 1); i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); for (let j = 0; j < n; j++) { const t = j / n, f = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); o.push([f(0), f(1)]); } } return o; };
const sym = H => H.concat(H.filter(p => p[0] > 1e-6).reverse().map(p => [-p[0], p[1]]));
const oval = (x, y, rx, ry, a = 0, n = 40) => { a *= PI / 180; return Array.from({ length: n }, (_, i) => { const t = i / n * TAU, p = rx * Math.cos(t), q = ry * Math.sin(t); return [x + p * Math.cos(a) - q * Math.sin(a), y + p * Math.sin(a) + q * Math.cos(a)]; }); };
export function plate(S, asleep, eye) {
  const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), k = S / (EXT * 2), D = DYE; if (eye) { const [l, b, w, h] = LID.map(Number); c.width = Math.round(w * k); c.height = Math.round(h * k); x.translate(-S / 2 - l * k, -S / 2 + (b + h) * k); }
  x.fillStyle = css(D.mist); x.fillRect(0, 0, S, S);
  const fill = (P, col, s = 1) => { x.fillStyle = css(col); x.beginPath(); P.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](S / 2 + p[0] * s * k, S / 2 - p[1] * k)); x.closePath(); x.fill(); }, both = (P, col) => { fill(P, col); fill(P, col, -1); };
  const mark = (a, b, bend, w, col = D.stripe) => { const B = blade(a, b, bend, w, 24); both(B.map(p => [p[0] + p[2] * p[4], p[1] + p[3] * p[4]]).concat(B.map(p => [p[0] - p[2] * p[4], p[1] - p[3] * p[4]]).reverse()), col); };
  // tail
  { const { n, L, edge } = TAIL(); fill(edge, D.fur); for (let i = 16; i < n - 6; i += 13) fill([L(i - 2, -1, 1.04), L(i + 3, -1, 1.04), L(i + 4, 1, 1.04), L(i - 1, 1, 1.04)], D.stripe); fill([...Array(7)].map((_, i) => L(n - 7 + i, 1, 1.04)).concat([...Array(7)].map((_, i) => L(n - 7 + i, -1, 1.04)).reverse()), D.stripe); }
  fill(BODY(), D.fur);
  both(oval(.86, 1.0, .30, .29), D.stripe); both(oval(.85, .98, .25, .24), D.fur); both(oval(.87, 1.0, .15, .15), D.pale); fill(oval(0, -1.18, .33, .50), D.pale); both(oval(.48, -1.96, .27, .055), D.pale); both(oval(1.38, -1.95, .28, .045), D.pale);
  fill(HEAD(), D.fur);
  both(spline([[.74, .10], [.98, .17], [1.28, -.02], [1.10, -.12], [1.27, -.35], [1.02, -.36], [1.10, -.63], [.86, -.58], [.71, -.83], [.62, -.60], [.42, -.80], [.52, -.52], [.66, -.30], [.68, -.08]], 8), D.pale);
  both(oval(.47, .66, .25, .115, 14), D.pale); both(oval(.42, .12, .17, .06, 12), D.pale); both(oval(.25, -.24, .32, .24, -10), D.pale); fill(oval(0, -.62, .36, .28), D.pale);
  if (asleep) { mark([.18, .33], [.72, .37], -.24, .085); mark([.24, .45], [.66, .50], .10, .03); }
  // it looks back
  else { both(spline([[.17, .26], [.27, .44], [.46, .52], [.64, .49], [.74, .42], [.66, .27], [.50, .20], [.32, .20]], 8), D.stripe); both(spline([[.25, .29], [.31, .41], [.45, .465], [.58, .45], [.66, .40], [.60, .29], [.48, .245], [.34, .24]], 8), D.iris); both(oval(.455, .355, .088, .102), D.pupil); }
  mark([.28, .27], [.16, 0], -.12, .055); mark([0, -.36], [.50, -.40], -.24, .065); mark([.16, -.80], [.02, -.84], -.2, .04); mark([0, -.05], [0, -.42], 0, .05);
  for (let i = 0; i < 3; i++) for (let j = 0; j < (i === 2 ? 2 : 3); j++) both(oval(.20 + .105 * j + .03 * i, -.16 - .085 * i - .012 * j, .019, .019, 0, 12), D.stripe);
  fill(spline(sym([[0, .12], [.21, .09], [.18, -.05], [0, -.19]]), 10), D.nose);
  for (const [a, b, c_, w] of [[[1.16, .26], [.92, .24], .1, .07], [[.96, .70], [.70, .76], .1, .05], [[.56, -1.05], [.34, -1.2], -.1, .10], [[1.75, -.62], [1.55, -.95], -.1, .10], [[2.08, -.9], [1.7, -1.35], -.12, .13], [[1.55, -.50], [1.42, -.72], -.1, .07],
    [[.90, -1.20], [.56, -1.26], -.1, .11], [[2.10, -1.34], [1.62, -1.28], .16, .12], [[.90, -1.56], [.50, -1.63], -.14, .085], [[.07, -1.66], [.34, -1.70], .14, .06], [[2.13, -1.66], [1.62, -1.60], .18, .10], [[1.92, -1.87], [1.62, -1.78], .14, .07], [[.34, -2.03], [.38, -1.83], .06, .042], [[.52, -2.04], [.53, -1.82], 0, .042], [[.70, -2.01], [.67, -1.84], -.06, .038], [[1.26, -2.01], [1.30, -1.86], .05, .036], [[1.44, -2.01], [1.45, -1.86], 0, .036]]) mark(a, b, c_, w);
  return c;
}
// the only tiger in the place that anybody's actually drawn: a few weeks old, low to the ground, not sure about any of this. It's small, and it's the one you'll lose.
// Every hair's put down again for each step, as if somebody were drawing it while it walked. x: the paper, k: how big, o: how it's standing
export function runt(x, k, X0, Y0, o) {
  const at = p => [X0 + p[0] * k, Y0 - p[1] * k], hyp = Math.hypot, rnd = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, grey = (v, a = 1) => `rgba(${v},${v},${v},${a})`, INK = 18, FUR = 246, run = (P, n = 8) => spline(P, n, false).concat([P[P.length - 1]]);
  let seed = 1; const R = () => rnd(seed++ * 1.37);
  const poly = P => { for (let i = 0; i < P.length; i++) { const p = at(P[i]); i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); } x.closePath(); }, fill = (P, v, a = 1) => { x.fillStyle = grey(v, a); x.beginPath(); poly(P); x.fill(); }, inside = (P, f) => { x.save(); x.beginPath(); poly(P); x.clip(); f(); x.restore(); };
  // one hair, thick end first
  const hair = (px, py, dx, dy, w) => { const l = hyp(dx, dy) || 1, nx = -dy / l * w, ny = dx / l * w, a = at([px + nx, py + ny]), m = at([px + dx * .55 + nx * .7 - dy * .08, py + dy * .55 + ny * .7 + dx * .08]), t = at([px + dx, py + dy]), m2 = at([px + dx * .55 - nx * .7 - dy * .08, py + dy * .55 - ny * .7 + dx * .08]), b = at([px - nx, py - ny]); x.moveTo(a[0], a[1]); x.lineTo(m[0], m[1]); x.lineTo(t[0], t[1]); x.lineTo(m2[0], m2[1]); x.lineTo(b[0], b[1]); x.closePath(); };
  // fur along an edge. out: which side's outside, lean: how flat it lies
  const fur = (P, len, v, gap, out, lean = .8, w = .0034, a = 1) => { x.fillStyle = grey(v, a); x.beginPath(); let d = 0; for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i], l = hyp(q[0] - p[0], q[1] - p[1]) || 1e-6, tx = (q[0] - p[0]) / l, ty = (q[1] - p[1]) / l; for (d += l; d > 0; d -= gap * (.5 + R())) { const f = 1 - d / l, r = R(), L = len * (.35 + .9 * r * r), an = (R() - .5) * .5, c = lean + an * .4, n = (.42 + an) * out, X = mixn(p[0], q[0], f), Y = mixn(p[1], q[1], f); hair(X + ty * .014 * out, Y - tx * .014 * out, (tx * c - ty * n) * (L + .014), (ty * c + tx * n) * (L + .014), w * (.7 + .6 * R())); } } x.fill(); };
  // one pull of the brush: it presses, it lifts, it wanders, and the two edges never agree
  const edge = (P, w, { press = .4, start = .12, end = 0, n = 8 } = {}) => { const L = run(P, n), N = L.length - 1, s = R() * 9, A = [], B = []; for (let i = 0; i <= N; i++) { const t = i / N, p = L[Math.max(0, i - 1)], q = L[Math.min(N, i + 1)], l = hyp(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l, ny = (q[0] - p[0]) / l, f = t < press ? mixn(start, 1, Math.sin(t / press * PI / 2)) : mixn(end, 1, Math.pow(Math.cos((t - press) / (1 - press) * PI / 2), .85)), a = w * f * (1 + .28 * Math.sin(t * 6 + s * 5) + .08 * Math.sin(t * 19 + s * 11)), b = w * f * (1 + .28 * Math.sin(t * 5 + s * 7 + 2) + .08 * Math.sin(t * 21 + s * 3)); A.push([L[i][0] + nx * a, L[i][1] + ny * a, w * f]); B.push([L[i][0] - nx * b, L[i][1] - ny * b]); } return { L, A, B }; };
  const pull = (P, w, o_ = {}) => { const e = edge(P, w, o_); fill(e.A.concat(e.B.reverse()), o_.v ?? INK, o_.a ?? 1); };
  // stripes: the same pull, but it's fur, so it goes ragged the way the fur lies
  const bars = (Z, lie, v = INK, len = .034) => { const s0 = seed; for (const [wd, V, a, ln, dens] of [[1.4, mixn(v, 150, .5), .30, 1.3, 1.4], [1, v, 1, 1, 3.6]]) { seed = s0; x.fillStyle = grey(V, a); x.beginPath(); for (const [P, w, o_] of Z) { const e = edge(P, w * .66 * wd, o_), N = e.L.length - 1; poly(e.A.concat(e.B.slice().reverse())); const m = Math.round(N * dens); for (let j = 0; j < m; j++) { const u = R() * 2 - 1, i = clamp(Math.floor(R() * N), 0, N), W = e.A[i][2] * 1.25, q = e.L[i], r = e.L[Math.min(N, i + 1)], l = hyp(r[0] - q[0], r[1] - q[1]) || 1, X = q[0] - (r[1] - q[1]) / l * W * u, Y = q[1] + (r[0] - q[0]) / l * W * u, d = lie(X, Y), al = Math.sign((r[0] - q[0]) * d[0] + (r[1] - q[1]) * d[1]) || 1, D = [d[0] * .72 + (r[0] - q[0]) / l * al * .5, d[1] * .72 + (r[1] - q[1]) / l * al * .5], L = len * ln * (.30 + .85 * R()) * (.35 + .65 * Math.min(1, W / .012)), an = (R() - .5) * .4; hair(X - D[0] * L * .35, Y - D[1] * L * .35, (D[0] - D[1] * an) * L, (D[1] + D[0] * an) * L, .0024); } } x.fill(); } };
  // loose hairs, anywhere inside something
  const strew = (n, pt, lie, len, v, a, w = .0020) => { x.fillStyle = grey(v, a); x.beginPath(); for (let i = 0; i < n; i++) { const p = pt(R(), R()), d = lie(p[0], p[1]), L = len * (.5 + R()), an = (R() - .5) * .5; hair(p[0], p[1], (d[0] - d[1] * an) * L, (d[1] + d[0] * an) * L, w); } x.fill(); };
  const wash = (p, r, v, a, sq = 1, ang = 0) => { const c = at(p); x.save(); x.translate(c[0], c[1]); x.rotate(-ang); x.scale(1, sq); const g = x.createRadialGradient(0, 0, 0, 0, 0, r * k); g.addColorStop(0, grey(v, a)); g.addColorStop(.5, grey(v, a * .62)); g.addColorStop(.8, grey(v, a * .16)); g.addColorStop(1, grey(v, 0)); x.fillStyle = g; x.fillRect(-r * k, -r * k, 2 * r * k, 2 * r * k); x.restore(); };

  // ---- how it's standing
  const DOWN = .64, ST = .46, go = o.go, br = .006 * Math.sin(o.breath), sag = .010 * go, bob = .009 * go * Math.cos(o.ph * TAU * 2 + .7);
  const step = u => { const f = u - Math.floor(u), a = ST * DOWN / 2; if (f < DOWN) return [mixn(a, -a, f / DOWN) * go, 0, Math.sin(PI * f / DOWN) * go, 0]; const w = (f - DOWN) / (1 - DOWN), e = w * w * (3 - 2 * w); return [mixn(-a, a, e) * go, .075 * Math.sin(PI * Math.pow(w, .8)) * go, 0, w * go]; };
  const knee = (a, b, l1, l2, sd) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = hyp(dx, dy), l = Math.min(L, (l1 + l2) * .985), t = (l1 * l1 - l2 * l2 + l * l) / (2 * l), h = Math.sqrt(Math.max(0, l1 * l1 - t * t)) * sd; return [a[0] + dx / L * t - dy / L * h, a[1] + dy / L * t + dx / L * h]; };
  const RH = step(o.ph), RF = step(o.ph + .25), LH = step(o.ph + .5), LF = step(o.ph + .75), rf = .018 * RF[2] - .004 * LF[2], rh = .012 * RH[2];
  const front = (f, far) => { const sh = [.150 + far * .075 + .09 * f[0], .370 - sag + bob + .012 * f[2]], pw = [.185 + far * .105 + f[0], .034 + f[1]], tip = f[3] ? -.85 * Math.sin(PI * Math.pow(f[3], .8)) : 0, wr = [pw[0] - .030 - .018 * tip, pw[1] + .066], el = knee(sh, wr, .155, .150, -1); return { sh, el, wr, pw, tip, C: run([sh, el, [mixn(el[0], wr[0], .55), mixn(el[1], wr[1], .55)], wr, [pw[0] - .012, pw[1] + .012]], 7), F: [.105, .070, .052, .045, .044], B: [.110, .060, .045, .040, .036] }; };
  const hind = (f, far) => { const hp = [-.335 + far * .055 + .05 * f[0], .385 - sag * .6 + bob * .5], pw = [-.330 + far * .105 + f[0], .032 + f[1]], tip = f[3] ? -.65 * Math.sin(PI * f[3]) : 0, hk = [pw[0] - .088 + .02 * tip, pw[1] + .108 + .025 * f[3]], kn = knee(hp, hk, .175, .165, 1); return { hp, kn, hk, pw, tip, C: run([hp, kn, [mixn(kn[0], hk[0], .6), mixn(kn[1], hk[1], .6)], hk, [mixn(hk[0], pw[0], .55), mixn(hk[1], pw[1], .55)], [pw[0] - .012, pw[1] + .010]], 7), F: [.150, .088, .066, .048, .046, .046], B: [.150, .098, .056, .034, .036, .038] }; };
  const limb = L => { const N = L.C.length - 1, m = L.F.length - 1, A = [], B = []; for (let i = 0; i <= N; i++) { const t = i / N * m, j = Math.min(m - 1, Math.floor(t)), f = t - j, p = L.C[Math.max(0, i - 1)], q = L.C[Math.min(N, i + 1)], l = hyp(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l, ny = (q[0] - p[0]) / l, a = mixn(L.F[j], L.F[j + 1], f), b = mixn(L.B[j], L.B[j + 1], f); A.push([L.C[i][0] + nx * a, L.C[i][1] + ny * a]); B.push([L.C[i][0] - nx * b, L.C[i][1] - ny * b]); } const cl = P => { for (let r = 0; r < 2; r++) P = P.map((p, i) => i && i < N ? [(P[i - 1][0] + 2 * p[0] + P[i + 1][0]) / 4, (P[i - 1][1] + 2 * p[1] + P[i + 1][1]) / 4] : p); return P; }; const a = cl(A), b = cl(B); return { A: a, B: b, all: a.concat(b.slice().reverse()), on: (t, d) => { const i = clamp(Math.round(t * N), 0, N); return [mixn(a[i][0], b[i][0], d), mixn(a[i][1], b[i][1], d)]; } }; };
  const turn = (P, Q) => { const s = P => P.reduce((n, p, i) => { const q = P[(i + 1) % P.length]; return n + p[0] * q[1] - q[0] * p[1]; }, 0); return s(P) * s(Q) < 0 ? P.slice().reverse() : P; };
  const down = (a, b) => (X, Y) => [a, b];
  // d runs from the front of the leg to the back of it
  const leg = (L, far, back) => { const M = limb(L), v = far ? 192 : FUR, ink = far ? 58 : INK, c = Math.cos(L.tip), s = Math.sin(L.tip), F = (a, b) => [L.pw[0] + a * c - b * s, L.pw[1] + a * s + b * c], n = M.A.length, i0 = Math.round(n * (back ? .36 : .34)), lo = M.on(back ? .30 : .28, .5)[1], hi = lo + (back ? .085 : .075);
    const PW = spline([F(-.056, .004), F(-.046, .042), F(.000, .058), F(.046, .042), F(.074, .010), F(.073, -.020), F(.036, -.032), F(-.020, -.032), F(-.052, -.026)], 5);
    const g = x.createLinearGradient(0, at([0, hi])[1], 0, at([0, lo])[1]); g.addColorStop(0, grey(v, far ? 1 : 0)); g.addColorStop(1, grey(v)); x.fillStyle = g; x.beginPath(); poly(M.all); x.fill(); fur(M.A.slice(i0, -8), .022, v, .0060, 1, .85); fur(M.B.slice(i0, -10), .028, v, .0055, -1, .85); fill(PW, v); fur(PW.slice(0, 13), .012, v, .006, 1, .5, .003);
    x.save(); x.beginPath(); poly(M.all); poly(turn(PW, M.all)); x.clip(); { if (far) { wash([L.C[0][0], L.C[0][1] - .06], .26, 60, .62); wash(M.on(.75, .8), .12, 90, .30, 1.4); } else { wash(M.on(.62, 1.05), .080, 105, .50, 1.7); wash(M.on(.86, 1.0), .055, 120, .40, 1.2); } wash(F(-.03, -.045), .10, far ? 70 : 110, .50, .5); wash(F(-.06, .03), .05, 120, .30); } x.restore();
    // bars, from the back of the leg round, and none of them get all the way
    inside(M.all, () => { const Z = back ? [[.40, .0105, .60, -.02], [.51, .0130, .72, -.03], [.63, .0095, .52, -.02], [.77, .0085, .66, .01]] : [[.38, .0085, .52, -.01], [.52, .0115, .70, .01], [.67, .0090, .56, .02], [.80, .0060, .40, .01]]; bars(Z.map(([t, w, r, d]) => [[M.on(t + .02, 1.05), M.on(t + d * .3, 1 - r * .5), M.on(t + d, 1 - r)], far ? w * .85 : w, { press: .25, start: .8 }]).concat([[[M.on(back ? .47 : .60, -.06), M.on(back ? .49 : .615, .10), M.on(back ? .48 : .61, .22)], .0075, { press: .2, start: .8 }]]), down(-.35, -.94), ink, .022); if (!far) strew(26, (a, b) => M.on(.35 + .6 * a, b), down(-.3, -.95), .024, FUR, .75, .0016); });
    const some = (A, a, b) => A.filter((_, i) => i >= n * a && i < n * b && (i - Math.ceil(n * a)) % 4 === 0);
    if (back) { pull(some(M.B, .52, .90), .0052, { v: ink, press: .45, start: .1 }); pull(some(M.A, .40, .62), .0042, { v: ink, press: .5, start: .05 }); } else { pull(some(M.A, .50, .95), .0048, { v: ink, press: .6, start: .05 }); pull(some(M.B, .40, .66), .0042, { v: ink, press: .5, start: .05 }); }
    pull([F(-.046, -.030), F(.012, -.036), F(.058, -.030), F(.078, -.004), F(.070, .022)], .0060, { v: ink, press: .62, start: .1 }); for (const [a, h] of [[.022, .010], [.048, .004]]) pull([F(a - .008, -.030), F(a + .006, -.012), F(a, h)], .0036, { v: ink, press: .2, start: .7, n: 4 }); };

  // ---- the far side first
  const fn = front(RF, 0), hn = hind(RH, 0); leg(hind(LH, 1), 1, 1); leg(front(LF, 1), 1, 0);
  // the tail drags behind, more or less
  { const w1 = .020 * Math.sin(o.ph * TAU - .4) * go + .010 * Math.sin(o.breath * .7), w2 = .035 * Math.sin(o.ph * TAU - 1.3) * go + .026 * Math.sin(o.breath * .7 - .8), T = run([[-.430, .490 + bob], [-.505, .455], [-.570, .365 + w1], [-.610, .265 + w1 + w2 * .5], [-.668, .205 + w2], [-.732, .222 + w2 * 1.3]], 8), N = T.length - 1, side = s => T.map((p, i) => { const a = T[Math.max(0, i - 1)], b = T[Math.min(N, i + 1)], l = hyp(b[0] - a[0], b[1] - a[1]), t = i / N, w = mixn(.040, .029, t) * (t > .88 ? Math.sqrt(Math.max(.03, (1 - t) / .12)) : 1); return [p[0] - s * (b[1] - a[1]) / l * w, p[1] + s * (b[0] - a[0]) / l * w]; }), A = side(1), B = side(-1), all = A.concat(B.slice().reverse()), lie = (X, Y) => { let j = 0, d = 9; for (let i = 0; i < N; i += 3) { const e = hyp(T[i][0] - X, T[i][1] - Y); if (e < d) { d = e; j = i; } } const a = T[j], b = T[Math.min(N, j + 2)], l = hyp(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    fill(all, FUR); fur(A, .026, FUR, .006, 1, .9); fur(B, .026, FUR, .006, -1, .9); inside(all, () => { wash(T[Math.round(N * .35)], .09, 120, .34); wash(T[2], .10, 110, .45); }); const Z = []; for (let i = 7, j = 0; i < N - 8; i += 6 + (j % 2), j++) Z.push([[A[i], T[i + 1], B[Math.min(N, i + (j % 2 ? 2 : 0))]], .0095 + .005 * rnd(j + 4), { press: .5, start: .8, end: .5 }]); bars(Z, lie, INK, .022); fill(A.slice(N - 6).concat(B.slice(N - 7).reverse()), INK); fur([A[N - 6], T[N - 6], B[N - 7]], .030, INK, .0035, 1, .1); fur([A[N - 6], T[N - 6], B[N - 7]], .030, INK, .0035, -1, .1); fur(A.slice(N - 7), .024, INK, .004, 1, .9); fur(B.slice(N - 7), .024, INK, .004, -1, .9); pull(A.filter((_, i) => i > 9 && i < N - 6 && i % 4 === 0), .0042, { press: .5, start: .05 }); }

  // ---- the body: a loose bag with a cub in it
  const wx = .125 + .02 * RF[0], back_ = [[-.470, .478], [-.442, .548 + rh], [-.365, .598 + rh], [-.250, .600 - sag], [-.115, .580 - sag + br], [.015, .592 - sag + br], [wx, .640 + rf + bob], [.225, .628 + bob]], belly = [[.335, .420 + bob], [.300, .275], [.195, .205 - sag], [.050, .178 - sag + br], [-.110, .172 - sag + br], [-.240, .212], [-.370, .245], [-.470, .320], [-.500, .405]];
  const BK = run(back_, 8), body = spline(back_.concat(belly), 8), under = run([[-.480, .400], [-.375, .265], [-.240, .212], [-.110, .172 - sag + br], [.050, .178 - sag + br], [.195, .205], [.295, .290], [.320, .400]], 8);
  const pick = (L, s) => { const f = clamp(s) * (L.length - 1), i = Math.min(L.length - 2, Math.floor(f)); return [mixn(L[i][0], L[i + 1][0], f - i), mixn(L[i][1], L[i + 1][1], f - i)]; }, on = (s, t) => { const a = pick(BK, s), b = pick(under, s), w = Math.sin(PI * clamp(t)); return [mixn(a[0], b[0], t) + w * (s < .4 ? -.05 : .035), mixn(a[1], b[1], t)]; }, lie = (X, Y) => { const t = clamp((.60 - Y) / .42), l = hyp(.95, .15 + .75 * t); return [-.95 / l, -(.15 + .75 * t) / l]; };
  fill(body, FUR); fur(BK, .020, FUR, .0045, 1, -.9); fur(body.slice(BK.length + 10), .034, FUR, .0045, 1, .75);
  inside(body, () => { wash([-.05, .165], .25, 95, .55, .42); wash([-.40, .30], .17, 115, .40); wash([.28, .30], .16, 100, .52); wash([-.02, .47], .24, 165, .28, .5); wash([.02, .62], .22, 165, .35, .35); strew(420, on, lie, .032, 110, .34, .0013); });
  inside(body, () => { const Z = [[.09, .16, .01, .0110], [.175, .22, .02, .0160], [.255, .13, .01, .0095], [.335, .28, .02, .0165], [.42, .60, .03, .0175], [.485, .25, .01, .0095], [.56, .66, .02, .0170], [.64, .24, .02, .0095], [.71, .47, -.02, .0145], [.80, .30, -.02, .0110], [.90, .34, -.03, .0110]].map(([s, b, d, w]) => [[on(s, -.04), on(s + d * .4, b * .35), on(s + d * 1.3, b * .7), on(s + d, b)], w, { press: .22, start: .75 }]);
    // the odd one comes up from underneath, and some have a friend
    for (const [s, a, b, d, w] of [[.505, 1.0, .72, -.03, .0120], [.62, 1.0, .76, .02, .0090], [.50, .44, .64, .02, .0070], [.615, .36, .56, .02, .0065]]) Z.push([[on(s, a), on(s + d * .6, mixn(a, b, .5)), on(s + d, b)], w, { press: .35, start: .3 }]);
    bars(Z, lie); strew(300, on, lie, .030, FUR, .85, .0015); });
  // ---- near legs, and the skin that hangs over them
  leg(hn, 0, 1); leg(fn, 0, 0);
  { const h = hn.hp, q = hn.kn, H = [[h[0] + .055, h[1] + .155], [h[0] + .125, h[1] + .075], [q[0] + .098, q[1] + .050], [q[0] + .072, q[1] - .050]]; wash([q[0] + .135, q[1] + .035], .080, 90, .50, 1.7); pull(H, .0044, { press: .75, start: .02 }); const Z = [[.085, .0105, .14], [.022, .0145, .20], [-.044, .0125, .17], [-.105, .0095, .12]].map(([y, w, l]) => [[[h[0] - .150, h[1] + y - .005], [h[0] - .070, h[1] + y + .016], [h[0] - .150 + l, h[1] + y - .012]], w, { press: .32, start: .55 }]); inside(body, () => bars(Z, down(-.75, -.66))); strew(40, (a, b) => [h[0] - .13 + .22 * a, h[1] - .12 + .24 * b], down(-.75, -.66), .028, FUR, .8, .0017); }
  { const q = fn.sh; wash([q[0] - .118, q[1] - .055], .075, 95, .46, 1.7); pull([[q[0] - .085, q[1] + .080], [q[0] - .102, q[1] - .020], [fn.el[0] - .066, fn.el[1] - .030]], .0046, { press: .6, start: .02 }); bars([[.105, .0080, .12], [.030, .0105, .13], [-.050, .0085, .10]].map(([y, w, l]) => [[[q[0] - .060, q[1] + y + .022], [q[0] + .000, q[1] + y + .018], [q[0] - .060 + l, q[1] + y - .014]], w, { press: .35, start: .25 }]), down(-.55, -.83)); }
  // the back, in two goes, and a bit of the belly
  pull(BK.filter((_, i) => i < BK.length * .36 && i % 5 === 0), .0062, { press: .45, start: .05 }); pull(BK.filter((_, i) => i > BK.length * .66 && i % 5 === 0), .0066, { press: .5, start: .05 }); pull(under.filter((_, i) => i > under.length * .34 && i < under.length * .64 && i % 5 === 0).map(p => [p[0], p[1] - .003]), .0048, { press: .5 });

  // ---- the head, which is most of it
  const yaw = o.look, hx = .365 + .010 * Math.sin(o.ph * TAU * 2) * go, hy = .455 + bob * 1.6 + o.nod, tl = -.11 + o.tilt, ct = Math.cos(tl), st_ = Math.sin(tl), h = (a, b) => [hx + a * ct - b * st_, hy + a * st_ + b * ct], hh = P => P.map(p => h(p[0], p[1])), Y = (a, b) => mixn(a, b, yaw), from = (X, Q) => { const c = h(Y(.150, .02), -.01), dx = X - c[0], dy = Q - c[1], l = hyp(dx, dy) || 1; return [dx / l, dy / l]; };
  // loose skin at the neck
  { const N = spline([h(-.08, .150), h(-.165, .120), h(-.215, .02), h(-.200, -.10), h(-.120, -.185), h(.010, -.165)], 7); fill(N, FUR); fur(N.slice(7, 34), .036, FUR, .0045, -1, .6); inside(N, () => { wash(h(-.10, -.15), .16, 60, .62, .75); wash(h(-.17, .0), .09, 90, .46, 1.7); strew(90, (a, b) => h(-.21 + .16 * a, -.16 + .28 * b), from, .030, 100, .4, .0013); }); bars([[[h(-.150, .150), h(-.212, .075), h(-.232, .000)], .0110, { press: .3, start: .4 }], [[h(-.205, -.030), h(-.200, -.085), h(-.165, -.135)], .0085, { press: .35, start: .3 }]], from, INK, .026); }
  const ear = (ex, ey, a, far) => { const c = Math.cos(a), n = Math.sin(a), w = far ? .74 : 1, e = (p, q) => h(ex + p * w * c - q * n, ey + p * w * n + q * c), E = spline([e(-.056, -.03), e(-.060, .022), e(-.036, .060), e(.010, .066), e(.046, .036), e(.054, -.02)], 6); fill(E, FUR); inside(E, () => { wash(e(.002, .006), .050, 30, .92, 1.15, a); }); fur(E.slice(6, 25), .012, INK, .0032, 1, .3, .0030); pull([e(-.058, -.010), e(-.058, .034), e(-.026, .067), e(.016, .064), e(.048, .030)], .0088, { press: .42, start: .1 }); x.fillStyle = grey(FUR); x.beginPath(); for (let i = 0; i < 26; i++) { const r = R(), p = e(-.050 + .098 * i / 25, -.034), q = e(-.040 + .070 * i / 25 + .012 * R(), -.006 + .036 * r); hair(p[0], p[1], q[0] - p[0], q[1] - p[1], .0032); } x.fill(); };
  ear(Y(.096, .118), .140, -.42, 1);
  const HD = spline(hh([[-.130, .112], [-.075, .158], [.005, .174], [.080, .160], [Y(.134, .146), .112], [Y(.152, .166), .052], [Y(.146, .160), .006], [Y(.176, .140), -.024], [Y(.212, .128), -.046], [Y(.214, .118), -.086], [Y(.168, .085), -.122], [Y(.08, .02), -.136], [-.030, -.142], [-.115, -.128], [-.172, -.070], [-.172, .025]]), 7);
  fill(HD, FUR); fur(HD.slice(0, 28), .014, FUR, .0045, 1, -.5, .0030); fur(HD.slice(11 * 7), .036, FUR, .0038, 1, .50, .0036);
  inside(HD, () => { wash(h(Y(.085, .02), .085), .085, 150, .42, .8); wash(h(-.095, -.055), .095, 140, .34); wash(h(Y(.09, .01), -.140), .10, 95, .55, .45); wash(h(Y(.140, .10), .000), .040, 130, .45); strew(150, (a, b) => h(-.17 + .30 * a, -.13 + .29 * b), from, .020, 105, .36, .0012); });
  ear(-.098, .132, .46, 0);
  const cx = Y(.082, .012);
  // stripes on its forehead and cheeks, none of them a pair
  inside(HD, () => { bars([[[[cx - .030, .180], [cx - .026, .138], [cx - .020, .104]], .0085], [[[cx + .010, .182], [cx + .012, .140], [cx + .006, .096]], .0070], [[[cx - .086, .160], [cx - .068, .126], [cx - .062, .098]], .0080], [[[cx + .050, .160], [cx + .046, .128], [cx + .038, .104]], .0060], [[[cx - .128, .108], [cx - .108, .092], [cx - .088, .068]], .0075], [[[-.172, .046], [-.120, .042], [-.082, .014]], .0095], [[[-.180, -.012], [-.122, -.018], [-.072, -.044]], .0110], [[[-.160, -.072], [-.108, -.070], [-.066, -.086]], .0085], [[[-.100, -.128], [-.062, -.112], [-.030, -.112]], .0065]].map(([P, w]) => [hh(P), w, { press: .3, start: .65 }]), from, INK, .020); strew(60, (a, b) => h(-.17 + .30 * a, -.13 + .30 * b), from, .020, FUR, .8, .0015); });
  // the white over each eye, then the eyes: small, and not pleased
  const lid = o.lid, ex1 = cx - Y(.044, .052), ex2 = cx + Y(.046, .054), mz = Y(.160, .014), my = -.058;
  wash(h(ex1 - .004, .052), .032, 255, .95, .6); wash(h(ex2 + .004, .053), .024, 255, .95, .7); wash(h(ex1 - .010, .004), .034, 255, .8, .6);
  { const Mz = spline(hh([[mz - .080, my + .004], [mz - .044, my + .040], [mz + .020, my + .042], [mz + .054, my + .008], [mz + .050, my - .038], [mz + .000, my - .058], [mz - .064, my - .046]]), 6); fill(Mz, 252, .92); wash(h(mz - .050, my - .042), .050, 120, .38); }
  const eye = (ex, ey, w, sd) => { const f = (a, b) => h(ex + a * w * sd, ey + b), u = 1 - lid; fill(spline([f(-1.2, .008), f(-.45, .0155), f(.45, .009), f(1.25, -.012), f(.35, -.012), f(-.55, -.007)], 5), INK, .95); if (lid < .7) { fill(spline([f(-.74, .0045), f(-.3, .0075 * u), f(.35, .0025 * u), f(.74, -.006), f(.20, -.0085), f(-.40, -.0050)], 5), 140); const g = at(f(.0, .0000)); x.fillStyle = grey(8); x.beginPath(); x.ellipse(g[0], g[1], .0056 * k * Math.min(1, w / .017), .0062 * k * u, 0, 0, TAU); x.fill(); const q = at(f(-.20, .0032)); x.fillStyle = grey(255, .95); x.beginPath(); x.arc(q[0], q[1], .0020 * k, 0, TAU); x.fill(); }
    pull([f(-1.75, .008), f(-.7, .0150 - .007 * lid), f(.5, .0100 - .010 * lid), f(1.45, -.013)], .0056, { press: .5, start: .15 }); pull([f(1.15, -.011), f(1.45, -.022), f(1.6, -.034)], .0030, { press: .15, start: .9, n: 5 }); };
  eye(ex1, .026, Y(.0178, .0185), 1); eye(ex2, .028, Y(.0130, .0178), -1);
  { const nx = mz + Y(.026, 0), ny = my + .030; wash(h(Y(.128, .012), -.004), .030, 150, .35, 1.3); fill(spline(hh([[nx - .024, ny + .008], [nx + .001, ny + .012], [nx + .019, ny + .004], [nx + .012, ny - .009], [nx - .001, ny - .017], [nx - .014, ny - .008]]), 5), 34); pull(hh([[nx - .016, ny + .010], [nx + .001, ny + .014], [nx + .014, ny + .008]]), .0026, { v: 90, n: 5 }); pull(hh([[nx - .001, ny - .016], [nx - .004, ny - .030], [nx - .003, ny - .040]]), .0032, { press: .3, start: .7, n: 4 });
    // the corners of its mouth go down
    pull(hh([[nx - .003, ny - .040], [nx - .024, ny - .046], [nx - .046, ny - .060]]), .0036, { press: .35, start: .5 }); pull(hh([[nx - .003, ny - .040], [nx + .010, ny - .045], [nx + Y(.018, .044), ny - .055]]), .0030, { press: .35, start: .5 }); pull(hh([[mz - .040, my - .062], [mz - .004, my - .072], [mz + .032, my - .058]]), .0036, { press: .5 });
    x.fillStyle = grey(INK, .8); for (const [a, b] of [[-.026, -.020], [-.040, -.032], [-.043, -.014], [-.056, -.024]]) { const g = at(h(nx + a, ny + b)); x.beginPath(); x.arc(g[0], g[1], .0028 * k, 0, TAU); x.fill(); }
    x.fillStyle = grey(250, .95); x.beginPath(); for (const [a, b, c, d] of [[-.040, -.016, -.150, .020], [-.050, -.026, -.170, -.020], [-.050, -.034, -.160, -.060], [-.044, -.038, -.130, -.094], [.014, -.016, .075, .008], [.016, -.026, .080, -.024], [.014, -.032, .066, -.054]]) { const p = h(nx + a, ny + b), q = h(nx + c, ny + d); hair(p[0], p[1], q[0] - p[0], q[1] - p[1], .0016); } x.fill(); }
  // cheek and brow, where the brush came round
  pull([h(-.148, -.104), h(-.176, -.060), h(-.178, .004)], .0050, { press: .4, start: .05 }); pull([h(-.030, .172), h(.030, .172), h(.082, .160)], .0040, { press: .5, start: .05 }); pull(hh([[Y(.140, .150), .100], [Y(.154, .168), .052], [Y(.148, .162), .004]]), .0040, { press: .5, start: .05 }); pull(hh([[Y(.150, .150), -.004], [Y(.180, .144), -.026], [Y(.206, .132), -.040]]), .0034, { press: .5, start: .05 });
}
// twelve steps, then four of it standing about: waiting, looking at you, blinking, and an ear
const CUB = { k: 168, w: 272, h: 136, n: 16 }, STAND = [{}, { look: .62, nod: .012, tilt: .05 }, { look: .62, nod: .008, tilt: .05, lid: 1 }, { look: .02, nod: -.012, tilt: -.05, breath: 2 }];
const pose = (x, i) => { const X = i % 4 * CUB.w, Y = (i >> 2) * CUB.h; x.save(); x.beginPath(); x.rect(X + 2, Y + 2, CUB.w - 4, CUB.h - 4); x.clip(); runt(x, CUB.k, X + CUB.w / 2 + .07 * CUB.k, Y + CUB.h - .055 * CUB.k, { ph: i < 12 ? i / 12 : .06, go: i < 12 ? 1 : .42, look: .12, nod: 0, tilt: 0, breath: 0, lid: 0, ...(i < 12 ? null : STAND[i - 12]) }); x.restore(); };
// where the snow can't fall, because something's in the way (red), and where it settles instead (green)
export function ghost(S) {
  const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true }), k = S / (EXT * 2); x.fillStyle = '#000'; x.fillRect(0, 0, S, S);
  const fill = (P, s = 1) => { x.fillStyle = '#f00'; x.beginPath(); P.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](S / 2 + p[0] * s * k, S / 2 - p[1] * k)); x.closePath(); x.fill(); };
  fill(TAIL().edge); fill(BODY()); fill(HEAD()); for (const s of [1, -1]) fill(oval(.86, 1.0, .30, .29), s);
  const d = x.getImageData(0, 0, S, S).data, on_ = (X, Y) => X < 0 || Y < 0 || X >= S || Y >= S ? 0 : d[(Y * S + X) * 4] > 127 ? 1 : 0, w = Math.round(.06 * k); x.globalCompositeOperation = 'lighten';
  for (let X = 2; X < S - 2; X += 2) for (let Y = 2, was = 0; Y < S * .72; Y++) { const v = on_(X, Y); if (v && !was) { let gx = 0, gy = 0; for (let i = -w; i <= w; i += 2) for (let j = -w; j <= w; j += 2) if (on_(X + i, Y + j)) { gx += i; gy += j; } const flat = ss(.45, .95, gy / (Math.hypot(gx, gy) + 1e-3)), r = k * .23 * flat * (.55 + .45 * Math.sin(X / k * 9 + 2 * Math.sin(X / k * 3.1))) + k * .05 * flat; if (r > 3) { const g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, '#0f0'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(X - r, Y - r, 2 * r, 2 * r); } } was = v; }
  return c;
}

export function geo(art, Q) {
  const G = {};
  { const b = new Build(); STRIPES.forEach(([n, d, L, tw], i) => { twig(b, [n, ...tw], d, .06); L.forEach(([t, c, w]) => leaf(b, n, t, c, w, d, Q.low ? 14 : 20)); }); WILD.forEach((w, i) => spray(b, ...w, 11 + i * 13)); G.near = b.done(); }
  // more of the same for the rest of the grove, three kinds
  for (let k = 0; k < 3; k++) { const b = new Build(); for (let j = 0; j < 3 + k; j++) { const n = 3 + k, t = -PI / 2 + (j - (n - 1) / 2) * (.5 + .1 * rnd(k + j)), L = 1.5 + .9 * rnd(k * 7 + j), P = blade([0, 0], [Math.cos(t) * L, Math.sin(t) * L], (rnd(j * 3 + k) - .5) * .3, .34 + .1 * rnd(j + k * 2), 10); b.as(203).sheet((u, v) => { const [x, y, h] = on(P, u, v); return V(x, y, -.25 * Math.abs(h) + .25 * Math.sin(j * 2) * u); }, 10, 2); } b.as(204).tube(curve([V(0, 0, 0), V(-.25, .8, 0), V(-1.0, 1.7, -.2), V(-2.6, 2.5, -.4)], 10), t => .035 + .05 * t, { seg: 5, cap: false }); G['spray' + k] = b.done(); }
  { const b = new Build(), pr = [], H = 26, step = 2.6; for (let y = 0; y < H; y += step) for (const [f, r] of [[.0, 1.0], [.014, 1.15], [.032, 1.15], [.046, .95], [.075, 1.04], [.5, .97], [.96, 1.03]]) pr.push([r, y + f * step]); b.lathe(pr, Q.low ? 11 : 18, null, 202); G.cane = b.done(); }
  { const b = new Build(), n = Math.round(150 * Q.tri); b.as(201).sheet((u, v) => { const x = -120 + u * 180, z = 24 - v * 90; return V(x, land(x, z), z); }, n, n); G.snow = b.done(); }
  { const b = new Build(), pr = [], step = 2.6, n = Q.low ? 7 : 10; for (let y = 0; y < 27; y += step) for (const [f, r] of [[.0, 1.0], [.016, 1.16], [.036, 1.12], [.055, .97], [.5, .97]]) pr.push([r, y + f * step]); b.lathe(pr, n, null, 202); G.reed = b.done(); }
  { const P = grow(Q.low), N = 1024; G.chart = { canes: Float32Array.from(P.flat()), N, D: chart(N, P) }; }
  { const b = new Build(); b.as(205).sheet((u, v) => V((u - .5) * 2, (v - .5) * 2, 0), 1, 1); G.flower = b.done(); }
  { const b = new Build(); b.as(206).sheet((u, v) => V((u - .5) * 2, 0, (.5 - v) * 2), 1, 1); G.paw = b.done(); }
  { const b = new Build(); b.as(207).sheet((u, v) => V((u - .5) * 2, (v - .5) * 2, 0), 1, 1); G.clod = b.done(); }
  { const b = new Build(); b.as(204).tube(curve([V(0, 0, 0), V(.04, -.8, -.05), V(-.10, -2.2, -.1), V(.05, -4.4, 0)], 20), t => .030 + .018 * t, { seg: 7 }); for (const [y, s, l] of [[-1.7, 1, .9], [-2.5, -1, 1.1]]) { const P = blade([0, 0], [s * l, .55], -.12 * s, .22, 12); b.as(203).sheet((u, v) => { const [x, z, h] = on(P, u, v); return V(x - .06, y + z, .05 - .2 * Math.abs(h)); }, 12, 2); } G.stem = b.done(); }
  return G;
}

// ---- the one that's only there while it moves. There's no picture of it anywhere: it's a few thousand flecks of snow that all happen to be going the same way.
// These are its bones, in metres, facing along a path. s is how far it's walked and everything follows from that, so if s stops it stops dead, one foot in the air.
const V3 = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], mid: (a, b, k = .5) => [mixn(a[0], b[0], k), mixn(a[1], b[1], k), mixn(a[2], b[2], k)], crs: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };
export function bones() {
  const { sub, add, mid, crs, nrm } = V3, m = new Float32Array(56 * 12), g = new Uint8Array(56), B = { m, g, n: 0, at: 0, steps: 0 }, UP = [0, 1, 0], DOWN = .64;
  // a lump: where it is, which way it lies, and how far it goes each way. Lumps with the same number move as one
  const put = (c, x, y, z, a, b, d) => { const o = B.n * 12; for (let i = 0; i < 3; i++) { m[o + i] = x[i] * a; m[o + 4 + i] = y[i] * b; m[o + 8 + i] = z[i] * d; m[o + 3 + i * 4] = c[i]; } g[B.n++] = B.at; };
  const bone = (P, Q, more, r, q, w) => { const d = sub(Q, P), x = nrm(d), y = nrm(crs(w, x)); put(mid(P, Q), x, y, crs(x, y), Math.hypot(d[0], d[1], d[2]) / 2 + more, r, q); };
  // where the joint goes between two bones, if it bends towards v
  const joint = (a, b, l1, l2, v) => { const d = sub(b, a), l = Math.min(Math.hypot(d[0], d[1], d[2]), (l1 + l2) * .995), x = nrm(d), k = (l1 * l1 - l2 * l2 + l * l) / (2 * l), t = v[0] * x[0] + v[1] * x[1] + v[2] * x[2]; return add(add(a, x, k), nrm(add(v, x, -t)), Math.sqrt(Math.max(0, l1 * l1 - k * k))); };
  // back left, front left, back right, front right, a quarter of a step apart. That's how they walk
  const LEGS = [[0, -.52, -1], [.25, .45, -1], [.5, -.52, 1], [.75, .45, 1]], was = [0, 0, 0, 0];
  B.pose = (s, path, o) => {
    B.n = B.at = B.steps = 0; const low = o.low, tw = s * TAU, bob = .010 * Math.cos(tw * 2 + .6), Y = (y, k = 1) => y - .17 * low * k + bob, at = (d, y, z) => { const p = path(s + d), l = z + .02 * Math.sin(tw + d * 1.6); return [p[0] - p[3] * l, y, p[1] + p[2] * l]; }, fwd = d => { const p = path(s + d); return [p[2], 0, p[3]]; }, right = f => [-f[2], 0, f[0]], part = () => { B.at++; };
    // feet first. Each one's either down, and stays exactly where it was put, or on its way to the next place
    const F = LEGS.map(([off, xj, sd], i) => {
      const u = s + off, k = Math.floor(u), f = u - k, down = f < DOWN, w = down ? 0 : (f - DOWN) / (1 - DOWN), e = w * w * (3 - 2 * w), foot = k => { const q = path(k - off + xj + DOWN / 2), z = sd * (xj > 0 ? .085 : .10); return [q[0] - q[3] * z, 0, q[1] + q[2] * z]; }, p = down ? foot(k) : mid(foot(k), foot(k + 1), e);
      if (k > was[i]) { B.steps++; if (B.fell) B.fell.push([...foot(k), xj > 0 ? 1 : 0, i]); } was[i] = k; if (!down) p[1] = Math.sin(PI * Math.pow(w, .8)) * (xj > 0 ? .115 : .10); return { p, down, w, fw: down ? 1 - 2 * f / DOWN : -1 + 2 * e, load: down ? Math.sin(PI * f / DOWN) : 0, sd, xj };
    });
    // the barrel of it
    const air = 1 + .045 * o.air, lump = (d, y, rx, ry, rz, tip) => { const r = right(fwd(d)), x = nrm(add(fwd(d), UP, tip)); part(); put(at(d, y, 0), x, nrm(crs(r, x)), r, rx, ry, rz); };
    lump(.33, Y(.655), .31, .280 * air, .200 * air, .02); lump(.10, Y(.670), .34, .265 * air, .215 * air, .03); lump(-.16, Y(.680), .34, .240 * air, .205 * air, .02); lump(-.37, Y(.730), .28, .200, .175, -.02); lump(-.54, Y(.730) + .012 * (F[0].load - F[2].load), .235, .215, .18, -.18);
    // the head goes where it likes
    const fH = fwd(.62), rH = right(fH), cl = Math.cos(o.look), sl = Math.sin(o.look), cr = Math.cos(o.roll), sr = Math.sin(o.roll), hd = nrm(add([fH[0] * cl + rH[0] * sl, 0, fH[2] * cl + rH[2] * sl], UP, o.nod)), h0 = nrm(crs(hd, UP)), u0 = crs(h0, hd), hr = [0, 1, 2].map(i => h0[i] * cr + u0[i] * sr), hu = crs(hr, hd), N0 = at(.42, Y(.79), 0), c0 = add(add(N0, fH, .20), hd, .16), H = [c0[0], Y(.825, 1.35) + .016 * Math.cos(tw * 2 - .5) + .34 * o.up, c0[2]], P = (x, y, z) => add(add(add(H, hd, x), hu, y), hr, z), blob = (x, y, z, rx, ry, rz, X = hd, Uu = hu, Rr = hr) => put(P(x, y, z), X, Uu, Rr, rx, ry, rz), NM = mid(N0, H, .52);
    part(); bone(at(.30, Y(.73), 0), NM, .11, .195, .165, hr); part(); bone(NM, P(-.03, -.02, 0), .12, .160, .145, hr);
    part(); blob(0, .015, 0, .150, .128, .138); for (const z of [-1, 1]) { blob(-.030, -.045, z * .108, .060, .122, .070); blob(.035, -.055, z * .070, .080, .070, .065); }
    part(); { const n = .007 * o.sniff; blob(.110, -.050 + n, 0, .112, .066, .080); blob(.085, .020 + n * .5, 0, .105, .056, .044); }
    part(); blob(.075, -.108 - .035 * o.jaw, 0, .095, .042, .060);
    for (const z of [-1, 1]) { const X = nrm(add(hd, hr, z * (.25 + o.ear * (z < 0 ? 1 : .55)))); part(); blob(-.050, .120, z * .108, .028, .056, .050, X, hu, nrm(crs(X, hu))); }
    for (const z of [-1, 1]) { const q = -o.lid * 1.25, c = Math.cos(q), n = Math.sin(q); part(); blob(.098, .038, z * .066, .036, .034, .040, [0, 1, 2].map(i => hd[i] * c + hu[i] * n), [0, 1, 2].map(i => hu[i] * c - hd[i] * n)); }
    for (const L of F) {
      const f = fwd(L.xj), r = right(f), z = L.sd, toe = L.down ? Math.max(0, (-.55 - L.fw) * 1.2) : 1.15 * Math.sin(PI * Math.pow(L.w, .62)) * (1 - .3 * L.w), pf = nrm(add(f, UP, -toe * .8)), pawAt = add([L.p[0], L.p[1] + .046 + .02 * Math.min(1, toe), L.p[2]], f, .025);
      // the shoulder blades go up and down past its back
      if (L.xj > 0) { const roll = .052 * L.load * (1 + .6 * low), top = at(L.xj - .13 + .035 * L.fw, Y(.905, .72) + roll, z * .072), sh = at(L.xj + .03 + .055 * L.fw, Y(.610) + .5 * roll, z * .130), wr = add([L.p[0], L.p[1] + .125 + .015 * toe, L.p[2]], f, L.down ? -.02 + .05 * Math.max(0, -L.fw) : -.055 * toe), el = joint(sh, wr, .255, .30, add([0, -.15, 0], f, -1)), k1 = mid(el, wr, .45); part(); bone(top, sh, .05, .115, .070, r); part(); bone(sh, el, .06, .105, .080, r); part(); bone(el, k1, .06, .082, .070, r); bone(k1, wr, .04, .064, .060, r); part(); bone(wr, pawAt, .02, .056, .058, r); }
      else { const hp = at(L.xj, Y(.735) + .014 * L.load, z * .11), th = L.down ? mixn(.50, -.10, (1 - L.fw) / 2) : mixn(-.10, .95, Math.sin(PI * L.w * .9)), hk = add([L.p[0], L.p[1] + .045 + .215 * Math.cos(th), L.p[2]], f, -.215 * Math.sin(th) - .02), kn = joint(hp, hk, .33, .335, add([0, .12, 0], f, 1)); part(); bone(hp, kn, .08, .158, .092, r); part(); bone(at(L.xj - .10, Y(.725), z * .10), mid(kn, hk, .24), .06, .110, .078, r); part(); bone(kn, hk, .045, .072, .062, r); part(); bone(hk, pawAt, .03, .050, .052, r); }
      put(pawAt, pf, nrm(crs(r, pf)), r, .092, .052, .072);
    }
    // and the tail has ideas
    let p = at(-.69, Y(.79), 0), ang = -1.02 - .25 * low, yaw = 0; const fb = fwd(-.7), rb = right(fb); for (let i = 0; i < 9; i++) { const t = i / 8, fl = o.tail * Math.sin(o.beat - t * 2.6) * t * t * 1.1; ang += i < 3 ? -.04 : i < 6 ? .17 : .40; yaw += .10 * Math.sin(tw + .8 - i * .55) * t + fl * .55; const q = add(p, nrm(add(add([-fb[0] * Math.cos(ang), Math.sin(ang), -fb[2] * Math.cos(ang)], rb, Math.sin(yaw)), UP, Math.abs(fl) * .35)), .108); part(); bone(p, q, .045, mixn(.056, .046, t), mixn(.056, .046, t), rb); p = q; }
    return B;
  };
  return B;
}
// where a tongue has been. x: the middle, y: half as wide, z: where it started, w: where it's got to
export const LICK = `uniform vec4 uCoLick[3];float lkD(vec4 k,vec2 q){return(q.x-k.x+.30*k.x*(q.y-k.z)-.05*sin((q.y-k.z)*4.+k.x*9.))/k.y;}float lkF(vec4 k,float d){return k.w-k.y*.62*d*d;}float lkB(vec4 k,float d){return k.z+k.y*.55*d*d;}`;
// The rule that keeps it honest: a fleck is never cut, never changes size or tone, and there are always just as many. All that's ever different is which flecks belong to what. So a picture of it is a picture of snow.
function flecks(C, R) {
  const { u } = C, gl = C.I.r, low = C.Q.low, MANY = low ? 6600 : 8600, BIG = low ? 1.12 : 1, NT = 40000, MAX = 70000, B = bones(), NG = 48, F = 1.35, EY = .66, raw = (vs, fs, uniforms, o = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'precision highp float;precision highp int;' + vs, fragmentShader: 'precision highp float;' + fs, uniforms, ...o });
  const half = { value: new THREE.Vector2(.8, .5) }, idT = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), out = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }); idT.texture.generateMipmaps = out.texture.generateMipmaps = false;
  const spk = u.uCoSpk = { value: out.texture }, hush = u.uCoHush = { value: new THREE.Vector4(0, 0, 0, 0) }, lick = u.uCoLick = { value: [0, 1, 2].map(() => new THREE.Vector4(0, .1, 0, -9)) };
  // which bit of it is where. Nobody ever sees this
  const ball = new THREE.IcosahedronGeometry(1, 5), lumps = new THREE.InstancedBufferGeometry(); lumps.setAttribute('position', ball.attributes.position); const LA = [0, 4, 8].map(o => o), lb = new THREE.InstancedInterleavedBuffer(B.m, 12, 1).setUsage(THREE.DynamicDrawUsage), ln = new THREE.InstancedBufferAttribute(new Float32Array(56), 1).setUsage(THREE.DynamicDrawUsage); LA.forEach((o, i) => lumps.setAttribute('a' + i, new THREE.InterleavedBufferAttribute(lb, 4, o))); lumps.setAttribute('who', ln);
  const mId = raw(`in vec3 position;in vec4 a0,a1,a2;in float who;flat out float w;uniform vec2 uHalf;void main(){vec3 p=position.x*a0.xyz+position.y*a1.xyz+position.z*a2.xyz+vec3(a0.w,a1.w,a2.w);float z=-p.z;w=who;gl_Position=vec4(${F}*vec2(p.x,p.y-${EY})/uHalf,z-.16,z);}`, `flat in float w;out vec4 o;void main(){o=vec4(w/255.,0.,0.,1.);}`, { uHalf: half }, { side: THREE.DoubleSide });
  const sId = new THREE.Scene(), body = new THREE.Mesh(lumps, mId), eye = new THREE.Camera(); body.frustumCulled = false; sId.add(body);
  // the flecks. The page has one lot, and every bit of the animal has some that go where it goes
  const quad = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], T = new Float32Array(NT * 3); { let h = 20250; const r = () => { h = Math.imul(h ^ h >>> 15, 1 | h); h = h + Math.imul(h ^ h >>> 7, 61 | h) ^ h; h = (h + 0x6D2B79F5) | 0; return ((h ^ h >>> 14) >>> 0) / 4294967296; }; for (let i = 0; i < T.length; i++) T[i] = r(); }
  const uf = { uHalf: half, uId: { value: idT.texture }, uGo: { value: new THREE.Vector4(0, 0, 0, 0) }, uPt: { value: new THREE.Vector4(0, 0, 0, 9) }, uPix: { value: 600 }, uCoLick: lick };
  const mFl = raw(`in vec3 position;in vec4 f;out vec2 c;out float R,tn,sd;uniform vec2 uHalf;uniform sampler2D uId;uniform vec4 uGo,uPt;uniform float uPix;${LICK}
    float hh(float n){return fract(sin(n*127.1+3.7)*43758.5453);}
    void main(){vec2 p=f.xy;float h=f.z,g=f.w;gl_Position=vec4(9.,9.,9.,1.);
      if(g<.5){float H=2.*uHalf.y+.06;p.y=mod(p.y*H-uGo.x*(.65+.7*hh(h+2.))+9.*H,H)-.5*H;p.x*=2.*uHalf.x+.06;if(hh(h+5.)>uGo.y)return;}
      ivec2 sz=textureSize(uId,0);float who=floor(texelFetch(uId,clamp(ivec2((p/uHalf*.5+.5)*vec2(sz)),ivec2(0),sz-1),0).r*255.+.5);if(who!=g)return;
      float r=.0019+.0030*h*h+.0036*pow(h,14.);
      for(int i=0;i<3;i++){vec4 k=uCoLick[i];if(k.w<-8.)continue;float d=lkD(k,p),e=hh(h*3.+float(i));if(abs(d)<1.&&p.y>lkB(k,d)&&p.y<lkF(k,d)&&e>.03){p.y=lkF(k,d)+.055*pow(hh(h+7.),2.2)*smoothstep(0.,.35,k.w-k.z);p.x+=(hh(h+11.)-.5)*.012;}}
      vec2 a=p-uPt.xy;float l=length(a),w=uPt.w*.9;p+=a/max(l,.02)*uPt.z*.016*sin(clamp((w-l)*26.,0.,6.283))*exp(-l*2.2);
      float dl=max(0.,uGo.z-.55*hh(h+3.)-.25*(p.y/uHalf.y*.5+.5));p.y-=1.9*dl*dl;p.x+=.05*sin(h*40.+dl*5.)*dl;
      R=r*${BIG.toFixed(2)}*uPix;tn=.90+.10*hh(h+8.);sd=h;c=position.xy*(R+1.);gl_Position=vec4((p+c/uPix)/uHalf,0.,1.);}`,
    `in vec2 c;in float R,tn,sd;out vec4 o;void main(){float a=atan(c.y,c.x),e=length(c)*(1.+.11*sin(a*3.+sd*50.)+.07*sin(a*5.+sd*90.)),m=clamp(R+.5-e,0.,1.);m*=min(1.,R*1.4);o=vec4(vec3(tn-.10*smoothstep(-.2,1.,(c.x*.5-c.y*.7)/R)),1.)*m;}`, uf, { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const fine = (n, f, use) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(quad, 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const A = new THREE.InstancedBufferAttribute(f, 4).setUsage(use); g.setAttribute('f', A); g.instanceCount = n; const m = new THREE.Mesh(g, mFl); m.frustumCulled = false; sFl.add(m); return { g, A, f }; }, sFl = new THREE.Scene();
  const N0 = 24000, still = fine(0, Float32Array.from({ length: N0 * 4 }, (_, i) => { const j = NT * 3 - 1 - (i >> 2) * 3; return i % 4 === 0 ? T[j] - .5 : i % 4 === 1 ? T[j - 1] : i % 4 === 2 ? T[j - 2] : 0; }), THREE.StaticDrawUsage), move = fine(0, new Float32Array(MAX * 4), THREE.DynamicDrawUsage);
  R.bin.push(idT, out, ball, lumps, mId, mFl, still.g, move.g);
  // how big each bit ever gets, so its share of the flecks never has to change
  const RG = new Float32Array(NG), ax = new Float32Array(NG * 9), th = new Float32Array(NG), ox = new Float32Array(NG), oy = new Float32Array(NG), box = new Float32Array(NG * 4), first = new Int16Array(NG), had = new Uint8Array(NG);
  const nil = { low: 0, air: 0, look: 0, roll: 0, nod: 0, up: 0, jaw: 0, ear: 0, lid: 0, tail: 0, beat: 0, sniff: 0 }, each = f => { let g = 0; for (let i = 0; i < B.n; i++) { if (B.g[i] !== g) { g = B.g[i]; first[g] = i; } f(i, g, first[g]); } return g; };
  for (let k = 0; k < 40; k++) { B.pose(k / 20, d => [d, 0, 1, 0], { ...nil, low: k % 2, air: 1, jaw: 1, tail: 1, beat: k }); each((i, g, j) => { const o = i * 12, p = j * 12, m = B.m; RG[g] = Math.max(RG[g], 1.06 * (Math.hypot(m[o + 3] - m[p + 3], m[o + 7] - m[p + 7], m[o + 11] - m[p + 11]) + Math.max(Math.hypot(m[o], m[o + 1], m[o + 2]), Math.hypot(m[o + 4], m[o + 5], m[o + 6]), Math.hypot(m[o + 8], m[o + 9], m[o + 10])))); }); }
  const X = { idT, out, B, uf, hush, lick, T, size() { const s = u.uRes.value, k = Math.min(1, 900 / Math.max(s.x, s.y)); if (out.width !== s.x || out.height !== s.y) { out.setSize(s.x, s.y); idT.setSize(Math.round(s.x * k), Math.round(s.y * k)); } uf.uPix.value = Math.min(s.x, s.y); }, on: false, moving: 0, n: 0, reset() { had.fill(0); th.fill(0); ox.fill(0); oy.fill(0); X.on = false; hush.value.set(0, 0, 0, 0); uf.uGo.value.set(0, 0, 0, 0); uf.uPt.value.set(0, 0, 0, 9); for (const l of lick.value) l.set(0, .1, 0, -9); move.g.instanceCount = 0; B.n = 0; },
    // is it there? Only the snow knows
    hit(x, y) { let z = 1e9, w = 0; const dx = x / F, dy = y / F, m = B.m; for (let i = 0; i < B.n; i++) { const o = i * 12; let A = 0, b = 0, c = -1; for (let j = 0; j < 3; j++) { const e = o + j * 4, l = m[e] * m[e] + m[e + 1] * m[e + 1] + m[e + 2] * m[e + 2], d = (m[e] * dx + m[e + 1] * dy - m[e + 2]) / l, q = -(m[e] * m[o + 3] + m[e + 1] * (m[o + 7] - EY) + m[e + 2] * m[o + 11]) / l; A += d * d; b += d * q; c += q * q; } const q = b * b - A * c; if (q > 0) { const t = (-b - Math.sqrt(q)) / A; if (t > .16 && t < z) { z = t; w = B.g[i]; } } } return w; },
    shape(as) {
      const H = half.value, m = B.m, f = move.f; H.set(.5 * as / Math.min(1, as), .5 / Math.min(1, as)); still.g.instanceCount = Math.min(N0, Math.round(MANY * (2 * H.x + .06) * (2 * H.y + .06)));
      box.fill(9); for (let i = 2; i < box.length; i += 4) box[i] = box[i + 1] = -9; let n = 0, ng = each((i, g) => { const o = i * 12, z = -m[o + 11], k = F / Math.max(.2, z), x = m[o + 3] * k, y = (m[o + 7] - EY) * k, p = g * 4, ex = k * 1.05 * Math.hypot(m[o], m[o + 4], m[o + 8]) + .02, ey = k * 1.05 * Math.hypot(m[o + 1], m[o + 5], m[o + 9]) + .02; ln.array[i] = g; if (z < .16) return; box[p] = Math.min(box[p], x - ex); box[p + 1] = Math.min(box[p + 1], y - ey); box[p + 2] = Math.max(box[p + 2], x + ex); box[p + 3] = Math.max(box[p + 3], y + ey); });
      for (let g = 1; g <= ng; g++) {
        const o = first[g] * 12, e = g * 9, r = RG[g]; let wx = 0, wy = 0, wz = 0;
        for (let j = 0; j < 3; j++) { const p = o + j * 4, q = e + j * 3, l = Math.hypot(m[p], m[p + 1], m[p + 2]), a = m[p] / l, b = m[p + 1] / l, c = m[p + 2] / l, A = ax[q], B_ = ax[q + 1], c_ = ax[q + 2]; wx += B_ * c - c_ * b; wy += c_ * a - A * c; wz += A * b - B_ * a; ax[q] = a; ax[q + 1] = b; ax[q + 2] = c; }
        // it turns with the bone, and slides a little as the bone rolls round
        if (had[g]) { th[g] += wz * .5; const c = Math.cos(th[g]), s = Math.sin(th[g]), dx = wy * .32 * r, dy = -wx * .32 * r; ox[g] += dx * c + dy * s; oy[g] += dy * c - dx * s; } had[g] = 1;
        const z = -m[o + 11]; if (z < .16) continue; const k = F / z, x0 = Math.max(-H.x - .02, box[g * 4]), y0 = Math.max(-H.y - .02, box[g * 4 + 1]), x1 = Math.min(H.x + .02, box[g * 4 + 2]), y1 = Math.min(H.y + .02, box[g * 4 + 3]); if (x0 >= x1 || y0 >= y1) continue;
        const cu = m[o + 3] * k, cv = (m[o + 7] - EY) * k, D = 2 * r, nn = Math.min(NT, Math.round(MANY * D * D * k * k)), c = Math.cos(th[g]) * k, s = Math.sin(th[g]) * k, px = ox[g] / D + 90, py = oy[g] / D + 90; let i = (g * 7919) % NT * 3;
        for (let j = 0; j < nn; j++, i += 3) { if (i >= NT * 3) i = 0; let a = T[i] + px, b = T[i + 1] + py; a = (a - Math.floor(a) - .5) * D; b = (b - Math.floor(b) - .5) * D; const x = cu + c * a - s * b, y = cv + s * a + c * b; if (x < x0 || x > x1 || y < y0 || y > y1 || n >= MAX) continue; const p = n++ * 4; f[p] = x; f[p + 1] = y; f[p + 2] = T[i + 2]; f[p + 3] = g; }
      }
      X.n = n; move.g.instanceCount = n; move.A.clearUpdateRanges(); move.A.addUpdateRange(0, n * 4); move.A.needsUpdate = true; lumps.instanceCount = B.n; lb.needsUpdate = ln.needsUpdate = true;
    },
    draw() { X.size(); gl.setClearColor(0, 0); body.visible = B.n > 0; gl.setRenderTarget(idT); gl.render(sId, eye); gl.setRenderTarget(out); gl.render(sFl, eye); gl.setRenderTarget(null); },
  };
  return X;
}

//<<GROVE
// ================================================================ the grove
// Get up from the flower and you can walk about in it. It's SZ across and it joins up with itself, so if you walk far enough you come up behind your footprints.
// It's in the same measure as the rest: 2.6 to a metre, and your eyes are EH up, because you're keeping low.
const SZ = 224, EH = 3.4, MT = 2.6, RFAR = 95, F0 = .9, LV = 7, near_ = d => d - SZ * Math.round(d / SZ);
export const SPOTS = { first: [0, -8, 7], lamp: [0, -34, 5], pond: [-68, -58, 0], hut: [62, -52, 17], rock: [9, -80, 8], ring: [-14, -122, 17], basin: [-90, -128, 9], sun: [84, -152, 34] };
const TRACKS = [[[0, -8], [1, -20], [0, -34]], [[0, -34], [-16, -42], [-32, -43], [-46, -52]], [[0, -34], [16, -42], [32, -43], [46, -51]], [[0, -34], [-5, -56], [-3, -78], [-10, -98], [-14, -110]], [[-74, -76], [-88, -100], [-86, -122], [-66, -134], [-40, -128], [-26, -122]], [[60, -68], [74, -92], [70, -112], [80, -130]], [[-2, -126], [24, -138], [48, -147], [62, -150]], [[-14, -134], [-6, -160], [4, -188], [0, -214], [0, -232]], [[-96, -132], [-114, -142], [-132, -150]]];
const segD = (x, z, a, b) => { const px = near_(x - a[0]), pz = near_(z - a[1]), dx = b[0] - a[0], dz = b[1] - a[1], k = clamp((px * dx + pz * dz) / (dx * dx + dz * dz)); return Math.hypot(px - dx * k, pz - dz * k); };
const trackD = (x, z) => { let d = 99; for (const T of TRACKS) for (let i = 1; i < T.length; i++) d = Math.min(d, segD(x, z, T[i - 1], T[i])); return d; };
// the pond. Under 1 is ice
const pondK = (x, z) => { const dx = near_(x - SPOTS.pond[0]), dz = near_(z - SPOTS.pond[1]), a = Math.atan2(dz, dx); return Math.hypot(dx / 27, dz / 19) / (1 + .07 * Math.sin(a * 3 + 1) + .05 * Math.sin(a * 5 + 4)); };
export const grow = low => { const P = [], n = low ? 230 : 320; for (let i = 0; P.length < n && i < 9000; i++) { const x = (rnd(i * 1.7 + 5) - .5) * SZ, z = -rnd(i * 2.9 + 3) * SZ; if (trackD(x, z) < 4.6 + 2 * rnd(i * 3.1) || pondK(x, z) < 1.12) continue; let ok = true; for (const k in SPOTS) { const s = SPOTS[k]; if (Math.hypot(near_(x - s[0]), near_(z - s[1])) < s[2]) { ok = false; break; } } const w = rnd(Math.floor(x / 28) * 7 + Math.floor(z / 28) * 13); if (ok) for (const p of P) if (Math.hypot(near_(p[0] - x), near_(p[1] - z)) < 3.2 + 5.5 * w) { ok = false; break; } if (ok) P.push([x, z, .20 + .20 * rnd(i * .7), i]); } return P; };
// what's on the ground, painted once and looked up ever after. Red: how thick the leaves lie. Green: how the snow's drifted. Blue: leaves, reeds or ice. Alpha: just some weather
export function chart(N, canes) {
  const D = new Uint8Array(N * N * 4), T = {}, lat = (f, s) => T[f + '_' + s] ||= Float32Array.from({ length: f * f }, (_, i) => rnd(i * 1.13 + s * 71.7)), pn = (u, v, f, s) => { const L = lat(f, s), x = u * f, y = v * f, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), i0 = i % f, i1 = (i + 1) % f, j0 = j % f * f, j1 = (j + 1) % f * f; return mixn(mixn(L[j0 + i0], L[j0 + i1], p), mixn(L[j1 + i0], L[j1 + i1], p), q); }, fb = (u, v, f, s) => (pn(u, v, f, s) * 4 + pn(u, v, f * 2, s + 1) * 2 + pn(u, v, f * 4, s + 2)) / 7;
  // leaves lie thick round the bottoms of the canes
  const heap = new Float32Array(N * N), px = SZ / N; for (const [x, z, r] of canes) { const w = 5 + 9 * r, n = Math.ceil(w / px), ci = Math.round(x / px), cj = Math.round(z / px); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const d = Math.hypot(i, j) * px / w; if (d < 1) { const o = ((cj + j) % N + N) % N * N + ((ci + i) % N + N) % N; heap[o] = Math.max(heap[o], Math.pow(1 - d, 1.4)); } } }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u = (i + .5) / N, v = (j + .5) / N, x = u * SZ, z = v * SZ, o = (j * N + i) * 4, td = trackD(x, z) + 2.4 * (fb(u, v, 48, 9) - .5), pk = pondK(x, z), f1 = fb(u, v, 11, 1), f2 = fb(u, v, 40, 5);
    let r = .30 + .62 * ss(.36, .66, f1) + .5 * (f2 - .5); r = Math.max(r, heap[j * N + i] * 1.05); r = mixn(r, .30, 1 - ss(1.6, 4.2, td)); for (const k in SPOTS) { const s = SPOTS[k]; if (s[2] > 6) r = mixn(r, k === 'sun' ? .34 : .40, .8 * (1 - ss(s[2] * .7, s[2] * 1.05, Math.hypot(near_(x - s[0]), near_(z - s[1]))))); }
    let b = 0; const reed = Math.max(0, 1 - Math.abs(pk - 1.10) / .13) * ss(.30, .55, fb(u, v, 16, 13)); if (pk < 1.3) { r = Math.max(r, reed); b = .45 * ss(.1, .4, reed); } if (pk < 1.04) { const e = 1 - ss(.97, 1.03, pk); b = mixn(b, 1, e); r = mixn(r, .22 + .5 * ss(.45, .7, f2) * .8 + .5 * ss(.78, 1, pk), e); }
    D[o] = clamp(r, .16, 1) * 255; D[o + 1] = clamp(.5 + 1.5 * (fb(u, v, 9, 21) - .5) + .30 * (fb(u, v, 70, 25) - .5)) * 255; D[o + 2] = b * 255; D[o + 3] = fb(u, v, 32, 31) * 255;
  }
  return D;
}
// The rule for everything alive in here: a mark takes its size, its slant and its tone from whatever is behind it on the page, never from whoever it belongs to.
// There are as many marks to the inch on a tiger as there'd be if the tiger weren't there. So stand still and there isn't one, and no picture of it will ever show you one.
const FIELD = `uniform mat3 uVw;uniform vec3 uEye;uniform float uF,uThk;uniform sampler2D uMap;const float RF_=${RFAR}.,SZ_=${SZ}.,F0_=${F0};
  float lam0(float R){return min(R*560.,19000.)*uThk;}
  float wall(vec3 d){float el=asin(clamp(d.y,-1.,1.)),az=atan(d.x,-d.z)*.15915494;float n=textureLod(uMap,vec2(az*4.,el*.9+.1),0.).a,c=textureLod(uMap,vec2(az*9.,.37),0.).a;return .92*smoothstep(.40,-.03,el+.34*(.5-c))*(.25+.9*smoothstep(.34,.62,n));}
  struct Bk{float lam,siz,kind,ink;};
  Bk back(vec2 p){vec3 d=vec3(p,-uF)*uVw;float L=length(d),ct=uF/L,z3=ct*ct*ct*F0_*F0_/(uF*uF);Bk b;float R=d.y<0.?uEye.y*L/-d.y:1e5;
    if(R<RF_){vec4 m=textureLod(uMap,(uEye.xz+d.xz*(uEye.y/-d.y))/SZ_,0.);b.lam=m.r*lam0(R)*z3;b.siz=1./sqrt(lam0(R));b.kind=m.b;b.ink=smoothstep(8.,RF_,R);}
    else{b.lam=19000.*uThk*wall(d/L)*z3;b.siz=1./sqrt(19000.*uThk);b.kind=0.;b.ink=1.;}
    b.siz*=uF/(F0_*ct);return b;}`;
// one mark. h: which, v: how sure it is of being there
const MARK = `out vec2 c;out float R,tn,al,sd;flat out int n;uniform vec2 uHalf;uniform float uPix;
  float hh(float n){return fract(sin(n*127.1+3.7)*43758.5453);}
  void mark(vec2 p,float h,float v,Bk b){float r=b.siz*(.60+.95*pow(hh(h+1.),2.2))*smoothstep(0.,.24,v),ice=smoothstep(.62,.80,b.kind),reed=smoothstep(.15,.4,b.kind)*(1.-ice);
    float a=(hh(h+2.)-.5),k=hh(h+3.);a=mix(mix(a*abs(a)*5.4+(k<.5?-.35:.35),a*.55,reed),1.57+a*.22,ice);r*=mix(mix(1.,1.45,reed),.85,ice);n=reed+ice>.5?0:int(k*3.6)+1;
    R=r*uPix;float g=1.+1./max(R,.5);c=position.xy*g;float C=cos(a),S=sin(a);tn=ice>.5?.90:.075+.06*hh(h+4.);al=mix(1.,.62,b.ink)*min(1.,R*.75);sd=h;gl_Position=vec4((p+mat2(C,S,-S,C)*c*r)/uHalf,0.,1.);}`;
export function thicket(C, R, fl, low) {
  const { u } = C, gl = C.I.r, raw = (vs, fs, uniforms, o = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'precision highp float;precision highp int;' + vs, fragmentShader: 'precision highp float;' + fs, uniforms, ...o }), THK = low ? .62 : 1;
  const map = new THREE.DataTexture(new Uint8Array(4), 1, 1), uVw = u.uVw = { value: new THREE.Matrix3() }, uEye = u.uEye = { value: V(0, EH, 0) }, uF = u.uF = { value: F0 }, uMap = u.uMap = { value: map }, half = fl.uf.uHalf, base = { uVw, uEye, uF, uMap, uThk: { value: THK }, uHalf: half, uPix: fl.uf.uPix, uId: fl.uf.uId };
  // how far off each lot of marks is still wanted. The thin ones first, and finer and finer as you get close
  const need = R => Math.min(R * 560, 19000) * THK * F0 * F0 * EH / (R * R * R), DEN = 4 / (7 * 7), CUM = l => (Math.pow(4, l) - 1) / 3 * DEN, FARL = Array.from({ length: LV }, (_, l) => { if (need(RFAR) >= CUM(l)) return RFAR; let a = 1, b = RFAR; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (need(m) > CUM(l)) a = m; else b = m; } return b; });
  const lv = { value: Array.from({ length: LV }, () => new THREE.Vector4()) }, at = { value: new Float32Array(LV + 2) }, WL = .0085 / Math.sqrt(THK), WN = Math.round(TAU / WL), wb = { value: new THREE.Vector4() };
  const blend = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  const PEN = `in vec2 c;in float R,tn,al,sd;flat in int n;out vec4 o;
    float leaf(vec2 q,float a,float l,float w){float s=sin(a),k=cos(a);q=vec2(q.x*k-q.y*s,q.x*s+q.y*k);q.x+=.10*sin(q.y*1.5+a*3.)*l;float t=clamp(-q.y/l,0.,1.),e=w*1.9*pow(t+.02,.55)*(1.-t);return max(abs(q.x)-e,max(q.y,-q.y-l));}
    void main(){float d;vec2 q=c-vec2(0.,.86);float s=fract(sd*91.7)-.5;if(n==0)d=leaf(q,s*.2,1.75,.17);else if(n==1)d=leaf(q,s*.5,1.8,.27);else if(n==2)d=min(leaf(q,-.42+s*.3,1.6,.25),leaf(q,.36,1.5,.23));else d=min(leaf(q,s*.3,1.7,.23),min(leaf(q,-.66,1.35,.21),leaf(q,.62+s*.2,1.4,.21)));
      float m=clamp(.5-d*R,0.,1.)*al;if(m<.004)discard;o=vec4(vec3(tn),1.)*m;}`;
  const HERE = `uniform sampler2D uId;float who(vec2 p){ivec2 sz=textureSize(uId,0);return floor(texelFetch(uId,clamp(ivec2((p/uHalf*.5+.5)*vec2(sz)),ivec2(0),sz-1),0).r*255.+.5);}`;
  // the ground and what's behind it. Nobody keeps a list of these: each one's worked out from where it is
  const mG = raw(`in vec3 position;uniform float uAt[${LV + 2}];uniform vec4 uLv[${LV}],uWb;${FIELD}${MARK}${HERE}
    uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
    void main(){gl_Position=vec4(9.,9.,9.,1.);c=vec2(0.);R=tn=al=sd=0.;n=0;int i=gl_InstanceID,l=0;for(;l<${LV};l++)if(float(i)<uAt[l+1])break;vec3 q;float rk,nd,h;
      if(l<${LV}){i-=int(uAt[l]);ivec4 L=ivec4(uLv[l]);ivec2 k=L.xy+ivec2(i%L.z,i/L.z);int N=64<<l;uvec3 r=pcg(uvec3(uint(k.x&(N-1)),uint(k.y&(N-1)),uint(l+7)));vec3 w=vec3(r&0xffffffu)/16777216.;vec2 g=(vec2(k)+w.xy)*(SZ_/float(N));vec3 P=vec3(g.x,0.,g.y)-uEye;float D=length(P);if(D>RF_)return;
        float e=exp2(2.*float(l));rk=((e-1.)/3.+w.z*e)*${DEN.toFixed(6)};nd=textureLod(uMap,g/SZ_,0.).r*lam0(D)*F0_*F0_*uEye.y/(D*D*D);h=float((r.x^r.z)>>8u)/16777216.*97.;q=uVw*P;}
      else{i-=int(uAt[${LV}]);ivec4 L=ivec4(uWb);ivec2 k=L.xy+ivec2(i%L.z,i/L.z);int N=${WN};uvec3 r=pcg(uvec3(uint(((k.x%N)+N)%N),uint(k.y+500),77u));vec3 w=vec3(r&0xffffffu)/16777216.;float az=(float(k.x)+w.x)*6.2831853/float(N),el=(float(k.y)+w.y)*${WL.toFixed(6)};vec3 d=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el));if(el<-uEye.y/RF_)return;
        rk=w.z/(${(WL * TAU / WN).toFixed(9)}*cos(el));nd=19000.*uThk*wall(d)*F0_*F0_;h=float((r.x^r.z)>>8u)/16777216.*97.;q=uVw*d*1000.;}
      if(rk>nd||q.z>-.5)return;vec2 p=uF*q.xy/-q.z;if(abs(p.x)>uHalf.x+.04||abs(p.y)>uHalf.y+.04||who(p)>.5)return;mark(p,h,1.-rk/nd,back(p));}`, PEN, { ...base, uAt: at, uLv: lv, uWb: wb }, blend);
  // and the ones that belong to somebody. f: where on the page, how far down the list it is, and whose
  const mB = raw(`in vec3 position;in vec4 f;${FIELD}${MARK}${HERE}void main(){gl_Position=vec4(9.,9.,9.,1.);c=vec2(0.);R=tn=al=sd=0.;n=0;float g=floor(f.w);if(who(f.xy)!=g)return;Bk b=back(f.xy);if(f.z>b.lam)return;mark(f.xy,fract(f.w)*97.,1.-f.z/b.lam,b);}`, PEN, base, blend);
  const quad = g => { g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; }, S = new THREE.Scene(), eye = new THREE.Camera(), gG = quad(new THREE.InstancedBufferGeometry()), gB = quad(new THREE.InstancedBufferGeometry()), MAX = 60000, F = new Float32Array(MAX * 4), fa = new THREE.InstancedBufferAttribute(F, 4).setUsage(THREE.DynamicDrawUsage); gB.setAttribute('f', fa); for (const [g, m] of [[gG, mG], [gB, mB]]) { const o = new THREE.Mesh(g, m); o.frustumCulled = false; S.add(o); }
  // whose bit is whose, seen from where you are. Nobody ever sees this
  const NL = 260, NG = 254, LM = new Float32Array(NL * 12), who = new Float32Array(NL), lumps = new THREE.InstancedBufferGeometry(), ball = new THREE.IcosahedronGeometry(1, 4); lumps.setAttribute('position', ball.attributes.position); const lb = new THREE.InstancedInterleavedBuffer(LM, 12, 1).setUsage(THREE.DynamicDrawUsage), ln = new THREE.InstancedBufferAttribute(who, 1).setUsage(THREE.DynamicDrawUsage); [0, 4, 8].forEach((o, i) => lumps.setAttribute('a' + i, new THREE.InterleavedBufferAttribute(lb, 4, o))); lumps.setAttribute('who', ln);
  const mI = raw(`in vec3 position;in vec4 a0,a1,a2;in float who;flat out float w;uniform vec2 uHalf;uniform float uF;uniform mat3 uVw;uniform vec3 uEye;void main(){vec3 p=uVw*(position.x*a0.xyz+position.y*a1.xyz+position.z*a2.xyz+vec3(a0.w,a1.w,a2.w)-uEye);float z=-p.z;w=who;gl_Position=vec4(uF*p.xy/uHalf,(z-.5)*1.002-.5,z);}`, `flat in float w;out vec4 o;void main(){o=vec4(w/255.,0.,0.,1.);}`, { uHalf: half, uF, uVw, uEye }, { side: THREE.DoubleSide }), sI = new THREE.Scene(), body = new THREE.Mesh(lumps, mI); body.frustumCulled = false; sI.add(body);
  R.bin.push(map, gG, gB, mG, mB, mI, lumps, ball);
  const T_ = fl.T, NT = T_.length / 3, first = new Int16Array(NG), box = new Float32Array(NG * 4), rad = new Float32Array(NG), sight = { x: 0, y: 0, z: 0 };
  const G_ = { map, uMap, beasts: [], n: 0, ground: 0, need,
    paint(D, N) { const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; uMap.value = t; R.bin.push(t); },
    // somebody to hide. B: their bones, k: how big, and RG and so on so the marks stay stuck to them
    hide(B, k, poses) { const o = { B, k, x: 0, z: 0, on: false, ng: 0, R: null, th: null, ox: null, oy: null, ax: null, had: null }; let ng = 0; const RG = []; for (const pose of poses) { pose(B); for (let i = 0, j = 0, g = 0; i < B.n; i++) { if (B.g[i] !== g) { g = B.g[i]; j = i; } const a = i * 12, p = j * 12, m = B.m; ng = Math.max(ng, g); RG[g] = Math.max(RG[g] || 0, 1.05 * (Math.hypot(m[a + 3] - m[p + 3], m[a + 7] - m[p + 7], m[a + 11] - m[p + 11]) + Math.max(Math.hypot(m[a], m[a + 1], m[a + 2]), Math.hypot(m[a + 4], m[a + 5], m[a + 6]), Math.hypot(m[a + 8], m[a + 9], m[a + 10])))); } } o.ng = ng; o.R = Float32Array.from(RG, x => (x || 0) * k); for (const q of ['th', 'ox', 'oy']) o[q] = new Float32Array(ng + 1); o.ax = new Float32Array((ng + 1) * 9); o.had = new Uint8Array(ng + 1); G_.beasts.push(o); return o; },
    // look at it all from here
    prep(cam) {
      const as = cam.aspect, sm = Math.min(1, as), e = cam.position, H = half.value; H.set(.5 * as / sm, .5 / sm); const f = uF.value = .5 / (sm * Math.tan(cam.fov * PI / 360)); uEye.value.copy(e); uVw.value.setFromMatrix4(cam.matrixWorldInverse); const W = uVw.value.elements, dir = (x, y) => [W[0] * x + W[1] * y - W[2] * f, W[3] * x + W[4] * y - W[5] * f, W[6] * x + W[7] * y - W[8] * f];
      // which bits of ground can be seen
      const edge = []; for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) { edge.push(dir(i / 3 * H.x * 1.04, s * H.y * 1.04), dir(s * H.x * 1.04, i / 3 * H.y * 1.04)); } let n = 0; const A = at.value;
      for (let l = 0; l < LV; l++) { const far = FARL[l], s = SZ / (64 << l); let x0 = e.x, x1 = e.x, z0 = e.z, z1 = e.z; for (const d of edge) { const h = Math.hypot(d[0], d[2]) || 1e-6, t = Math.min(d[1] < -1e-4 ? e.y / -d[1] : 1e9, far / h), x = e.x + d[0] * t, z = e.z + d[2] * t; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } const i0 = Math.floor(x0 / s), j0 = Math.floor(z0 / s), w = Math.floor(x1 / s) - i0 + 1, h = Math.floor(z1 / s) - j0 + 1; lv.value[l].set(i0, j0, w, h); A[l] = n; n += w * h; }
      A[LV] = n; { let a0 = 9, a1 = -9, y0 = 9, y1 = -9; const c = dir(0, 0), ca = Math.atan2(c[0], -c[2]); for (const d of edge) { const L = Math.hypot(d[0], d[1], d[2]), el = Math.asin(d[1] / L); let a = Math.atan2(d[0], -d[2]) - ca; a = Math.atan2(Math.sin(a), Math.cos(a)); a0 = Math.min(a0, a); a1 = Math.max(a1, a); y0 = Math.min(y0, el); y1 = Math.max(y1, el); } y0 = Math.max(y0, -.045); y1 = Math.min(y1 + .02, .58); const w = TAU / WN, i0 = Math.floor((ca + a0) / w), nx = Math.min(WN, Math.floor((ca + a1) / w) - i0 + 1), j0 = Math.floor(y0 / WL), ny = Math.max(0, Math.floor(y1 / WL) - j0 + 1); wb.value.set(i0, j0, nx, ny); n += y1 > y0 ? nx * ny : 0; A[LV + 1] = n; } gG.instanceCount = G_.ground = n;
      // and which bits of them
      let nl = 0, g0 = 0, m = 0; const vx = W[0], view = (x, y, z) => [W[0] * x + W[3] * y + W[6] * z, W[1] * x + W[4] * y + W[7] * z, W[2] * x + W[5] * y + W[8] * z];
      for (const o of G_.beasts) {
        if (!o.on || g0 + o.ng > NG - 1 || nl + o.B.n > NL) { o.had.fill(0); continue; } const B = o.B, M = B.m, k = o.k, sx = e.x + near_(o.x - e.x) - o.x, sz = e.z + near_(o.z - e.z) - o.z; if (Math.hypot(o.x + sx - e.x, o.z + sz - e.z) > 88) { o.had.fill(0); continue; }
        const nl0 = nl; for (let g = 1; g <= o.ng; g++) { const p = (g0 + g) * 4; box[p] = box[p + 1] = 9; box[p + 2] = box[p + 3] = -9; first[g0 + g] = -1; }
        for (let i = 0; i < B.n; i++, nl++) { const a = i * 12, b = nl * 12, g = g0 + B.g[i]; for (let j = 0; j < 12; j++) LM[b + j] = M[a + j] * k; LM[b + 3] += sx; LM[b + 11] += sz; who[nl] = g; if (first[g] < 0) first[g] = nl; const v = view(LM[b + 3] - e.x, LM[b + 7] - e.y, LM[b + 11] - e.z), z = -v[2], p = g * 4; if (z < .3) { if (z > -2) { box[p] = box[p + 1] = -9; box[p + 2] = box[p + 3] = 9; } continue; } const q = f / z, r = 1.1 * q * Math.max(Math.hypot(LM[b], LM[b + 1], LM[b + 2]), Math.hypot(LM[b + 4], LM[b + 5], LM[b + 6]), Math.hypot(LM[b + 8], LM[b + 9], LM[b + 10])) + .01; box[p] = Math.min(box[p], v[0] * q - r); box[p + 1] = Math.min(box[p + 1], v[1] * q - r); box[p + 2] = Math.max(box[p + 2], v[0] * q + r); box[p + 3] = Math.max(box[p + 3], v[1] * q + r); }
        for (let g = 1; g <= o.ng; g++) {
          const G = g0 + g; if (first[G] < 0) continue; const a = first[G] * 12, cx = LM[a + 3] - e.x, cy = LM[a + 7] - e.y, cz = LM[a + 11] - e.z, D = Math.hypot(cx, cy, cz) || 1, r = o.R[g];
          // a little sheet, square on to you, that turns and slides as the bone does. Which way you happen to be looking has nothing to do with it
          const nx = cx / D, ny = cy / D, nz = cz / D, h = Math.hypot(nx, nz) || 1, ex = [-nz / h, 0, nx / h], ey = [ex[1] * nz - ex[2] * ny, ex[2] * nx - ex[0] * nz, ex[0] * ny - ex[1] * nx], s_ = ey[1] < 0 ? -1 : 1; let wx = 0, wy = 0, wz = 0; const q = g * 9;
          for (let j = 0; j < 3; j++) { const p = a + j * 4, L = Math.hypot(LM[p], LM[p + 1], LM[p + 2]) || 1, X = LM[p] / L, Y = LM[p + 1] / L, Z = LM[p + 2] / L, x = X * ex[0] + Y * ex[1] + Z * ex[2], y = (X * ey[0] + Y * ey[1] + Z * ey[2]) * s_, z = -(X * nx + Y * ny + Z * nz), i = q + j * 3, A = o.ax[i], B_ = o.ax[i + 1], C_ = o.ax[i + 2]; wx += B_ * z - C_ * y; wy += C_ * x - A * z; wz += A * y - B_ * x; o.ax[i] = x; o.ax[i + 1] = y; o.ax[i + 2] = z; }
          if (o.had[g]) { o.th[g] += wz * .5; const c = Math.cos(o.th[g]), s = Math.sin(o.th[g]), dx = wy * .32 * r, dy = -wx * .32 * r; o.ox[g] += dx * c + dy * s; o.oy[g] += dy * c - dx * s; } o.had[g] = 1;
          const p = G * 4, x0 = Math.max(-H.x - .02, box[p]), y0 = Math.max(-H.y - .02, box[p + 1]), x1 = Math.min(H.x + .02, box[p + 2]), y1 = Math.min(H.y + .02, box[p + 3]); if (x0 >= x1 || y0 >= y1 || D < .4) continue;
          // the furthest thing behind it is behind the top of it, so that's where the most marks are wanted
          const td = dir((x0 + x1) / 2, y1), tl = Math.hypot(td[0], td[1], td[2]), RR = td[1] < -.001 ? Math.min(400, e.y * tl / -td[1]) : 400, W_ = 2 * r, nn = Math.min(NT, Math.ceil(Math.min(RR * 560, 19000) * THK * F0 * F0 * W_ * W_ / (Math.max(.3, D - r) ** 2))), c = Math.cos(o.th[g]), s = Math.sin(o.th[g]), px_ = o.ox[g] / W_ + 90, py = o.oy[g] / W_ + 90, vc = view(cx, cy, cz), vX = view(ex[0], ex[1], ex[2]), vY = view(ey[0] * s_, ey[1] * s_, ey[2] * s_); let i = (g * 7919 + g0 * 131) % NT * 3;
          for (let j = 0; j < nn; j++, i += 3) { if (i >= NT * 3) i = 0; let A = T_[i] + px_, B_ = T_[i + 1] + py; A = (A - Math.floor(A) - .5) * W_; B_ = (B_ - Math.floor(B_) - .5) * W_; const u_ = c * A - s * B_, v_ = s * A + c * B_, z = -(vc[2] + vX[2] * u_ + vY[2] * v_); if (z < .3) continue; const x = f * (vc[0] + vX[0] * u_ + vY[0] * v_) / z, y = f * (vc[1] + vX[1] * u_ + vY[1] * v_) / z; if (x < x0 || x > x1 || y < y0 || y > y1 || m >= MAX) continue; const w = m++ * 4; F[w] = x; F[w + 1] = y; F[w + 2] = (j + .5) / (W_ * W_) * z * z * z / (f * f * D); F[w + 3] = G + Math.min(.998, T_[i + 2]); }
        }
        g0 += o.ng;
      }
      lumps.instanceCount = nl; body.visible = nl > 0; G_.n = m; gB.instanceCount = m; if (nl) { lb.needsUpdate = ln.needsUpdate = true; } if (m) { fa.clearUpdateRanges(); fa.addUpdateRange(0, m * 4); fa.needsUpdate = true; }
    },
    draw() { fl.size(); const was = gl.getRenderTarget(), auto = gl.autoClear; gl.autoClear = true; gl.setClearColor(0, 0); gl.setRenderTarget(fl.idT); gl.render(sI, eye); gl.setRenderTarget(fl.out); gl.render(S, eye); gl.setRenderTarget(was); gl.autoClear = auto; },
  };
  return G_;
}
// ---- somebody walking about, going wherever they like. Where she's been stays put behind her, and where she's going is settled a metre and a half ahead
export function trail(x, z, a) {
  const N = 4096, G = .05, X = new Float32Array(N), Z = new Float32Array(N), T = { s: 0, x: x, z: z, a, n: 0, turn: 0 }, add = () => { X[T.n % N] = T.x; Z[T.n % N] = T.z; T.n++; T.x += Math.sin(T.a) * G; T.z -= Math.cos(T.a) * G; };
  T.start = (x, z, a) => { T.x = x - Math.sin(a) * 3; T.z = z + Math.cos(a) * 3; T.a = a; T.n = 0; T.s = 3; T.turn = 0; while (T.n * G < T.s + 1.7) add(); };
  // aim says which way she'd like to be going
  T.ahead = (aim, tight) => { while (T.n * G < T.s + 1.7) { const e = near2(aim(T.x, T.z, T.a) - T.a); T.turn += (clamp(e * 1.6, -tight, tight) - T.turn) * .12; T.a += T.turn * G; add(); } };
  T.path = d => { const e = clamp((T.s + d) / G, Math.max(1, T.n - N + 4), T.n - 3), i = Math.floor(e), k = e - i, g = (A, j) => A[j % N], x0 = g(X, i), x1 = g(X, i + 1), z0 = g(Z, i), z1 = g(Z, i + 1), tx = mixn(x1 - g(X, i - 1), g(X, i + 2) - x0, k), tz = mixn(z1 - g(Z, i - 1), g(Z, i + 2) - z0, k), l = Math.hypot(tx, tz) || 1; return [mixn(x0, x1, k), mixn(z0, z1, k), tx / l, tz / l]; };
  T.start(x, z, a); return T;
}
const near2 = a => Math.atan2(Math.sin(a), Math.cos(a));
function grove(K) {
  const { C, R, G, fl, prints: footmark, flower, stem } = K, { U, u } = C, low = C.Q.low, M = new THREE.Matrix4(), Qn = new THREE.Quaternion(), E3 = new THREE.Euler(), a = V(), b = V(), UP = V(0, 1, 0), th = thicket(C, R, fl, low), state = u.uCoGrove = { value: new THREE.Vector4(0, 0, 0, 0) };
  const CANES = G.chart.canes, near3 = { value: new THREE.Vector4(.05, 0, 0, 1) }, tug = { value: new THREE.Vector4(0, 0, 0, 0) }, wrap = `M[3].xz+=${SZ}.*floor((uFlap.yz-M[3].xz)/${SZ}.+.5);`, stir = K.stir, un = { uMorph: tug, uFlap: near3 }, set = []; th.paint(G.chart.D, G.chart.N);
  const many = (g, o, n, f) => { const m = R.many(g, { noShadow: 1, uniforms: un, ...o, vobj: wrap + (o.vobj || '') }, n, f); m.frustumCulled = false; set.push(m); return m; };
  many(G.reed, { kinds: [202] }, CANES.length / 4, (k, m) => { const [x, z, r, s] = CANES.subarray(k * 4, k * 4 + 4); Qn.setFromEuler(E3.set((rnd(s) - .5) * .09, rnd(s + 2) * 6, (rnd(s + 4) - .5) * .13)); m.compose(a.set(x, -.3 - 2 * rnd(s + 5), z), Qn, b.set(r, 1, r)); });
  for (let k = 0; k < 3; k++) many(G['spray' + k], { kinds: [203, 204], vobj: stir }, low ? 150 : 260, (j, m) => { const o = (j * 7 + k * 3) % (CANES.length / 4) * 4, s = j * 3 + k + .5, h = j % 5 ? 11 + 13 * rnd(s) : 6.5 + 3 * rnd(s), sd = rnd(s + 1) * TAU, q = .9 + .9 * rnd(s + 2); Qn.setFromEuler(E3.set(0, sd, 0)); m.compose(a.set(CANES[o] + Math.cos(sd) * 2.5 * q, h, CANES[o + 1] - Math.sin(sd) * 2.5 * q), Qn, b.set(q, q, q)); });
  // ---- you
  const W = new Walker({ p: [0, 0], speed: 5.8, run: 1.75, accel: 7, turning: 1.7, sense: 1.25, r: .7, stride: 1.75, tilts: [-.95, .95] }), solids = []; for (let i = 0; i < CANES.length; i += 4) solids.push([CANES[i], CANES[i + 1], CANES[i + 2] + .25]);
  const wrapTo = (p, x, z) => { p[0] = x + near_(p[0] - x); p[1] = z + near_(p[1] - z); };
  // ---- her
  const tb = bones(), nil = { low: 0, air: 0, look: 0, roll: 0, nod: 0, up: 0, jaw: 0, ear: 0, lid: 0, tail: 0, beat: 0, sniff: 0 }; tb.fell = [];
  const her = th.hide(tb, MT, Array.from({ length: 40 }, (_, k) => B => B.pose(k / 20, d => [d, 0, 1, 0], { ...nil, low: k % 2, air: 1, jaw: 1, tail: 1, beat: k })));
  const T = trail(0, 0, 0), cat = { v: 0, want: 0, beat: 0, still: 0, m: { ...nil }, d: 99, a: 0 };
  function tiger(dt) {
    const c = cat, m = c.m, px = W.p[0] / MT, pz = W.p[1] / MT, sz = SZ / MT, nr = d => d - sz * Math.round(d / sz); if (dt > 0) c.beat += dt;
    const R0 = 5.2; T.ahead((x, z) => { const dx = nr(px - x), dz = nr(pz - z), d = Math.hypot(dx, dz), to = Math.atan2(dx, -dz); return to + (PI / 2) * clamp(1 + (R0 - d) * .35, 0, 1.7); }, 1.1);
    T.s += c.v * dt; m.air = Math.sin(c.beat * 2.1); m.beat = c.beat * 1.9; m.tail = .4; m.low = .35; const p = T.path(.6), dx = nr(px - p[0]), dz = nr(pz - p[1]); m.look = clamp(Math.atan2(dx * -p[3] + dz * p[2], dx * p[2] + dz * p[3]), -1.15, 1.15) * .8;
    tb.fell.length = 0; tb.pose(T.s, d => T.path(d - T.s), m); const q = T.path(0); her.x = q[0] * MT; her.z = q[1] * MT; c.d = Math.hypot(nr(px - q[0]), nr(pz - q[1]));
  }
  const X = {
    on: false, W, T, cat, her, th, state, set,
    show(v) { X.on = v; state.value.x = v ? 1 : 0; for (const o of set) o.visible = v; her.on = v; },
    step(dt, s, t) {
      const run = s.go?.run; W.solids = solids.reduce((L, c) => { const dx = near_(c[0] - W.p[0]), dz = near_(c[1] - W.p[1]); if (dx * dx + dz * dz < 16) L.push([W.p[0] + dx, W.p[1] + dz, c[2]]); return L; }, []); W.step(dt, s); tiger(dt);
    },
    view(cam, dt) {
      const as = cam.aspect, sm = Math.min(1, as), tan = as > 1 ? .54 : .74; W.eyes(cam, EH, C.calm); cam.fov = 2 * Math.atan(tan) * 180 / PI; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); near3.value.y = cam.position.x; near3.value.z = cam.position.z;
      flower.visible = stem.visible = false; X.stale = 1; X.cam = cam;
    },
    // only when there's a picture to be made
    draw() { if (!X.on || !X.stale) return; X.stale = 0; th.prep(X.cam); th.draw(); },
  };
  X.show(false); return X;
}
//GROVE>>
// painted once, however often you come back. Every other visit it's asleep when you get there
const kept = {}; let been = 0;
export function make(C, R, G) {
  const { U, u } = C, M = new THREE.Matrix4(), Qn = new THREE.Quaternion(), UP = V(0, 1, 0), a = V(), b = V(), S1 = V(1, 1, 1);
  const sit = u.uCoSit = { value: 2.02 }, face = u.uCoFace = { value: new THREE.Vector4(.3, .3, 0, 0) }, air = u.uCoAir = { value: new THREE.Vector4(0, 0, 0, .03) }, ring = u.uCoRing = { value: new THREE.Vector4(0, 0, .36, .038) }, snow = u.uCoSnow = { value: new THREE.Vector4(0, 0, 0, 0) };
  const paint = (k, f) => { if (kept[k]) return kept[k]; const t = kept[k] = new THREE.CanvasTexture(f()); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }, big = C.Q.low ? 1024 : 2048, dozy = been++ % 2 === 1;
  const awake = paint('awake', () => plate(big)), asleep = dozy ? paint('asleep', () => plate(big, true)) : awake, sheet = u.uCoPlate = { value: awake }, life = u.uCoLife = { value: 0 }; u.uCoGhost = { value: paint('ghost', () => ghost(1024)) };
  const cubAt = u.uCoCubAt = { value: new THREE.Vector4(0, 0, .15, 0) }, cubA = u.uCoCubA = { value: 0 }, bit = u.uCoBit = { value: new THREE.Vector4(0, 0, 0, 0) }; u.uCoCub = { value: paint('runt', () => { const c = document.createElement('canvas'); c.width = CUB.w * 4; c.height = CUB.h * 4; c.did = 0; return c; }) }; u.uCoCub.value.premultiplyAlpha = true;
  // it gets drawn while you're staring at the flower, one pose at a time, because nothing else is moving then
  const draw1 = () => { const c = u.uCoCub.value.image; if (c.did < CUB.n) { pose(c.getContext('2d'), c.did++); if (c.did === CUB.n) u.uCoCub.value.needsUpdate = true; } };
  const lidO = paint('lidO', () => plate(big, false, true)), lidS = paint('lidS', () => plate(big, true, true)), lid = u.uCoLid = { value: lidS }, eye = u.uCoEye = { value: new THREE.Vector4(0, 0, 0, 0) }, ear = u.uCoEar = { value: new THREE.Vector4(0, 0, 0, 0) }, shake = u.uCoShake = { value: new THREE.Vector4(0, 0, 0, 0) }, lamp = u.uCoLit = { value: new Float32Array(12).fill(1) };
  const drift = R.add(G.snow, { kinds: [201], id: 3, noShadow: 1 });
  // leaves stir a little when nobody has to keep still
  const stir = 'if(k.x<203.5){float sw_=uRoomU.y*uv.x*uv.x;p.x+=sw_*.16*sin(uTime*1.1+k.y*2.3+p.y*.2);p.y+=sw_*.13*sin(uTime*1.45+k.y*1.3);if(uMorph.w>0.){vec3 wq=(M*vec4(p,1.)).xyz-uMorph.xyz;float fq=uMorph.w*exp(-dot(wq,wq)*uFlap.x)*uv.x;p.x+=fq*.62*sin(uTime*25.+k.y*1.9);p.y-=fq*(.42+.40*sin(uTime*21.+k.y*2.3));}}', tug = { value: new THREE.Vector4(0, 0, 0, 0) }, wide = { value: new THREE.Vector4(.05, 0, 0, 0) }, leafy = { uMorph: tug, uFlap: wide };
  const near = R.add(G.near, { kinds: [203, 204], id: 5, noShadow: 1, vobj: stir, uniforms: leafy }); near.position.copy(EYE);
  const early = []; // everything that's only there before you get up
  // the grove: thick at the back, none where you're looking
  { const P = []; let i = 0; const ok = (x, z) => { if (x > -26 && Math.abs(x) < 5 + .40 * Math.max(0, -z)) return false; const dx = x - FB.x; if (z > -20 + 3 * Math.sin(x) && Math.abs(dx) < 26) return false; if (z > -13) return false; return P.every(p => Math.hypot(p[0] - x, p[1] - z) > 3.3); }; while (P.length < (C.Q.low ? 70 : 120) && i < 4000) { i++; const x = -112 + 160 * rnd(i * 1.7), z = -13 - 40 * Math.pow(rnd(i * 2.9 + 3), 1.3); if (ok(x, z)) P.push([x, z, .24 + .20 * rnd(i * .7), i]); }
    P.push([-7.4, -12.5, .50, 1.1], [-10.2, -17, .42, 2.3], [8.4, -13.5, .46, 3.7], [12.4, -19, .40, 4.4], [FB.x - 12.5, -4, .46, 5.1], [FB.x + 13.5, -9, .42, 6.6], [FB.x + 9.5, -21, .36, 7.2], [FB.x - 8.5, -19, .36, 8.8]);
    const tilt = new THREE.Euler(); early[0] = R.many(G.cane, { kinds: [202], noShadow: 1 }, P.length, (k, m) => { const [x, z, r, s] = P[k]; Qn.setFromEuler(tilt.set((rnd(s) - .5) * .06, rnd(s + 2) * 6, (rnd(s + 4) - .5) * .09)); m.compose(a.set(x, land(x, z) - .6 - 2 * rnd(s + 5), z), Qn, b.set(r, 1, r)); });
    const n = C.Q.low ? 60 : 130; for (let k = 0; k < 3; k++) early[k + 1] = R.many(G['spray' + k], { kinds: [203, 204], noShadow: 1, vobj: stir, uniforms: leafy }, n, (j, m) => { const p = P[(j * 7 + k * 3) % P.length], s = j * 3 + k + .5, h = 3 + 14 * rnd(s), side = rnd(s + 1) < .5 ? -1 : 1, q = .8 + .7 * rnd(s + 2); Qn.setFromEuler(tilt.set(0, side < 0 ? PI + (rnd(s + 3) - .5) : (rnd(s + 3) - .5), 0)); m.compose(a.set(p[0] + side * 2.6 * q, h, p[1] + .5), Qn, b.set(q, q, q)); if (Math.abs(a.x) < 6 + .3 * -a.z && a.x > -20 && a.z > -30) m.makeScale(0, 0, 0); }); }
  const flower = R.add(G.flower, { kinds: [205], noShadow: 1, id: 71, fog: 0 }), stem = R.add(G.stem, { kinds: [203, 204], noShadow: 1, id: 73, fog: 0 });
  // footprints. Nobody's making them
  const NP = 180, prints = R.many(G.paw, { kinds: [206], noShadow: 1, fog: .25 }, NP, (i, m) => m.makeScale(0, 0, 0)); prints.instanceMatrix.setUsage(THREE.DynamicDrawUsage); const paw = Array.from({ length: NP }, () => ({ x: 0, z: 0, a: 0, t: -1, s: 0 })); let np = 0, foot = 0;
  const put = i => { const p = paw[i], k = p.t < 0 ? 0 : .55 + .45 * ss(0, .22, p.t); Qn.setFromAxisAngle(UP, p.a); M.compose(a.set(p.x, land(p.x, p.z) + .045, p.z), Qn, b.set(k * p.s, 1, k * p.s)); prints.setMatrixAt(i, M); prints.instanceMatrix.needsUpdate = true; };
  const step1 = (x, z, ang, old = 0) => { foot = 1 - foot; const o = foot ? .34 : -.34, p = paw[np]; p.x = x + Math.cos(ang) * o; p.z = z - Math.sin(ang) * o; p.a = ang + (foot ? -.10 : .10); p.t = old || 1e-4; p.s = .50 + .05 * rnd(np); put(np); np = (np + 1) % NP; if (!old && C.sound?.on) { const s = C.sound; s.hiss(s.c.currentTime, .09, .035, 900, 'bandpass', .8, .02); } };
  const wipe = () => { for (let i = 0; i < NP; i++) { paw[i].t = -1; put(i); } np = 0; };
  // it walks along a line, one foot after another
  const walk = { c: null, l: 0, d: 0, n: 0 }, path = P => new THREE.CatmullRomCurve3(P.map(p => V(p[0], 0, p[1])), false, 'centripetal'), GAP = 1.15;
  const go_ = (c, from = 0) => { walk.c = c; walk.l = c.getLength(); walk.d = 0; walk.n = 0; stride(from, 1); };
  function stride(d, old) { const w = walk; if (!w.c) return; w.d = Math.min(w.l, w.d + d); while (w.n * GAP < w.d) { const k = w.n * GAP / w.l; w.c.getPointAt(k, a); const x = a.x, z = a.z; w.c.getTangentAt(k, b); step1(x, z, Math.atan2(-b.x, -b.z), old); w.n++; } }
  const COME = path([[-5.5, 9], [-3.6, 3], [-2.2, -3], [-2.4, -8.5], [-1.3, -13], [-.5, -17.2]]), AWAY = path([[-1.2, -16.4], [-4.2, -13.4], [-10, -10.6], [-19, -9.4], [-30, -8.2], [-39.5, -7.6]]), OUT = path([[.4, -16.8], [1.2, -14], [1.1, -11], [2.0, -7.6], [2.6, -3.5], [3.0, 1]]), TUO = path([[-.4, -16.8], [-1.2, -14], [-1.1, -11], [-2.0, -7.6], [-2.6, -3.5], [-3.0, 1]]);
  const HOME = path([[FB.x + 1, FB.z - 2.4], [FB.x + 8, FB.z - 4], [-26, -7.6], [-16, -8.8], [-7, -12], [-2.4, -14.2], [-.8, -17]]);
  const RINGP = path(Array.from({ length: 56 }, (_, i) => { const t = i / 55 * TAU * 2.6, r = 5.3 + .55 * Math.sin(i * 1.9) + .3 * Math.sin(i * .7); return [FB.x + Math.sin(t) * r * 1.12, FB.z - Math.cos(t) * r * .86]; }));
  // ---- the snow that stopped, and what's in it
  const fl = flecks(C, R), cat = { s: 0, v: 0, go: 0, hold: 0, end: 0, pay: 0, beat: 0, ear: 99, dash: 0, drop: 0, wait: 0, x: 0, y: 0, knock: 0, path: null, as: 0, stops: [], hush: 0, far: 0, seen: 0, lk: 0 }, mood = { low: 0, air: 0, look: 0, roll: 0, nod: 0, up: 0, jaw: 0, ear: 0, lid: 0, tail: 0, beat: 0, sniff: 0 };
  // where it goes: across, round, back across, and then at you
  const lay = as => { const hx = .5 * as / Math.min(1, as), W = hx / .42, X0 = hx / .31 + 1.0, P = [[X0 + 4, -4.7], [X0 + 2, -4.6], [X0, -4.5], [X0 * .5, -4.4], [0, -4.35], [-W * .50, -4.1], [-W * .78, -3.45], [-W * .52, -2.92], [0, -2.95], [W * .36, -2.85], [W * .42, -2.35], [W * .16, -1.95], [.03, -1.5], [0, -.9], [0, 0], [0, 2], [0, 4]], L = spline(P, 40, false), D = [0]; for (let i = 1; i < L.length; i++) D.push(D[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
    const n = Math.floor(D[D.length - 1] / .02), xs = new Float32Array(n), zs = new Float32Array(n); for (let i = 0, j = 0; i < n; i++) { while (D[j + 1] < i * .02) j++; const k = (i * .02 - D[j]) / (D[j + 1] - D[j] || 1); xs[i] = mixn(L[j][0], L[j + 1][0], k); zs[i] = mixn(L[j][1], L[j + 1][1], k); }
    const start = 4, o = [0, 0, 0, 0], find = f => { for (let i = start * 50; i < n; i++) if (f(xs[i], zs[i], i)) return i * .02 - start; return 0; }; cat.as = as; cat.path = d => { const e = clamp((d + start) * 50, 1, n - 3), i = Math.floor(e), k = e - i, ax = xs[i + 1] - xs[i - 1], az = zs[i + 1] - zs[i - 1], bx = xs[i + 2] - xs[i], bz = zs[i + 2] - zs[i], tx = mixn(ax, bx, k), tz = mixn(az, bz, k), l = Math.hypot(tx, tz) || 1; return [mixn(xs[i], xs[i + 1], k), mixn(zs[i], zs[i + 1], k), tx / l, tz / l]; };
    cat.end = find((x, z) => z > -1.40); cat.stops = [find((x, z) => z > -3.2), find((x, z, i) => z > -2.5)]; cat.far = find(x => x < hx / .31 - .4); };
  const still0 = () => { Object.assign(cat, { s: 0, go: 0, hold: 0, pay: 0, beat: 0, ear: 99, dash: 0, drop: 0, wait: 0, knock: 0, taps: 0, hush: 0, seen: 0, lk: 0, x: 9, y: 9, stuck: 0, itch: 0 }); fl.reset(); };
  const loose = () => { if (!cat.drop) cat.drop = 1e-3; };
  // everything it does comes from how far it's got and how long it's been let. Nobody moving: it comes. Somebody moves: there's nobody there
  function stalk(dt, s) {
    const c = cat, calm = C.calm, m = mood; if (!c.path || Math.abs(c.as - C.cam.aspect) > .01) { const k = c.end ? c.s / c.end : 0; lay(C.cam.aspect); c.s = k * c.end; } const near = clamp(c.s / c.end);
    if (Math.hypot(s.px - c.x, s.py - c.y) > .012) { if (!c.lk && c.s > c.far + .5) { c.hold = c.dash > 0 ? c.hold : .75; if (c.dash <= 0) { if (c.go > .3) c.seen++; c.go = 0; } } c.x = s.px; c.y = s.py; }
    if (c.wait > 0) { c.wait -= dt; c.go = 0; } else if (c.hold > 0) { c.hold -= dt; c.stuck += dt; if (c.stuck > 3.4) { c.stuck = 0; c.itch = .5; c.ear = 0; } } else c.go = toward(c.go, 1, .55, dt);
    if (c.seen === 1 && c.hold < .45) { c.seen = 2; say('still', "Keep still.", 2.4); }
    if (c.dash > 0) { c.dash -= dt; c.go = 1; if (c.dash <= 0) { c.go = 0; c.hold = .8; } }
    if (c.go > 0) c.stuck = 0; c.itch = Math.max(0, c.itch - dt); const g = c.go, e = dt * g, e2 = c.itch > 0 ? dt : e; if (c.s < c.end) { const was = c.s, v = (c.dash > 0 ? 2.6 : mixn(.95, .46, ss(.25, .85, near))) * (calm ? .85 : 1); c.s = Math.min(c.end, c.s + v * e); for (const k of c.stops) if (was < k && c.s >= k && c.dash <= 0) c.wait = 1.5; } else c.pay += e;
    c.beat += e2; c.ear += e2; const p = c.path(c.s + .6), a = Math.atan2(p[0] * p[3] - p[1] * p[2], -p[0] * p[2] - p[1] * p[3]), T = c.pay, gz = Math.max(ss(.16, .22, near) * (1 - ss(.32, .36, near)), ss(.50, .56, near));
    m.look = clamp(a, -1.15, 1.15) * gz; m.low = mixn(.25, 1, ss(.3, .6, near)) * (1 - .12 * ss(0, 1.6, T)); m.up = .04 * ss(0, 1.8, T); m.sniff = T > 1.1 && T < 1.75 ? Math.max(0, Math.sin((T - 1.1) * 29)) : 0; m.air = Math.sin(c.beat * 2.1); m.beat = c.beat * 1.9; m.tail = .35 + .65 * ss(.5, 1, near); m.ear = -.62 * Math.sin(c.ear * 21) * Math.exp(-c.ear * 4.6); if (T > .7 && T - e <= .7) c.ear = 0; if (T > 1.1 && T - e <= 1.1) sniff();
    m.lid = ss(2.5, 2.95, T) * (1 - ss(3.2, 3.7, T)); m.nod = .02 * Math.sin(c.beat * 2.1 + 1); m.roll = .05 * Math.sin(c.beat * .7) * ss(.8, 1, near) + .30 * there(T - 1.75, .5, 1.0, .7); m.jaw = 0;
    if (T > 3.3 && T - e <= 3.3) chuff(.06);
    const LK = calm ? [[4.3, .02, .23, -.40, .33, 2.6]] : [[4.3, -.15, .15, -.36, .27, .95], [5.65, .17, .155, -.33, .33, .95], [7.0, .0, .20, -.46, .36, 1.15]]; LK.forEach(([t0, x, w, y0, y1, d], i) => { const k = (T - t0) / d; if (k <= 0) return; if (T - e <= t0) { c.lk = 1; rasp(d); } const y = ss(0, 1, k); fl.lick.value[i].set(x, w, y0, y0 + (y1 - y0) * y + .02); const b = there(k, .2, .5, .5); m.nod += b * (-.22 + .55 * y); m.roll += b * x * -1.1; m.jaw = Math.max(m.jaw, b); m.lid = Math.max(m.lid, b * .7); });
    if (T > LK[LK.length - 1][0] + LK[LK.length - 1][5] + .7) loose();
    fl.B.pose(c.s, c.path, m); if (fl.B.steps && g > 0 && c.s > c.far) soft((.035 + .09 * near * near) * (c.s < c.end ? 1 : 0));
  }
  const sniff = () => { const s = C.sound; if (!s?.on || !s.c) return; for (let i = 0; i < 3; i++) s.hiss(s.c.currentTime + i * .217, .10, .05, 1300 + 200 * i, 'bandpass', .9, .03); };
  const rasp = d => { const s = C.sound; if (!s?.on || !s.c) return; const t = s.c.currentTime; for (let i = 0; i < 22; i++) s.hiss(t + i * d / 24, .05, .085 * Math.sin((i + 2) / 25 * PI), 1500 + 46 * i, 'bandpass', 1.4, .006); }, knock = (x, y) => { cat.knock = 0; fl.uf.uPt.value.set(x, y, 1, 0); const s = C.sound; if (s?.on && s.c) { const t = s.c.currentTime; s.tone(1180, t, .09, .04, 'sine', s.band, .002, .08); s.tone(1890, t, .05, .02, 'sine', s.band, .002, .05); } };
  // ---- the small one. There's a hole in everybody's eye, about fifteen degrees out, and this is the right size to fall into it
  let nap = 0; const wee = { x: 0, v: 0, ph: 0, way: 1, turn: 0, idle: 0, on: 0, gone: 0, spot: null, moved: 0, px: 9, n: 0, k: 0, hop: 0, hx: 0, hz: 0, run: null }, page = () => { const as = C.cam.aspect, m = Math.min(1, as); return { m, hx: .5 * as / m, px: Math.min(innerWidth, innerHeight) }; }, SMALL = () => page().hx < .6;
  const swatch = { t: 99 }, tear = h => { const { m } = page(); bit.value.x = h.x * .5 * C.cam.aspect / m; bit.value.y = h.y * .5 / m; swatch.t = 0; const s = C.sound; if (s?.on && s.c) { const t = s.c.currentTime; for (let i = 0; i < 11; i++) s.hiss(t + i * .028 + .02 * C.rng(), .04, .05 + .05 * C.rng(), 2300 + 900 * C.rng(), 'bandpass', 1.6, .003); } };
  // it's going to say it's sitting on the words, so it had better be. Put them up where nobody can see, and look where they come
  const SAT = "And now it's sitting on these words."; let sat = ''; const seat = () => {
    const now = st + ' ' + innerWidth + ' ' + innerHeight, e = document.getElementById('say'); if (now === sat || !e) return; sat = now; const c = e.cloneNode(false), r = document.createRange(); c.style.cssText = 'opacity:0;transition:none'; c.textContent = SAT; e.after(c); r.selectNodeContents(c); const top = r.getBoundingClientRect().top + .26 * parseFloat(getComputedStyle(c).fontSize), as = C.cam.aspect; c.remove();
    if (top > innerHeight * .5) sit.value = clamp((top - innerHeight / 2) / (innerHeight * Math.min(.29, .37 * as)), 1.47, 3);
  };
  const HX = () => { const { hx } = page(); return SMALL() ? [-hx + .13, hx - .09] : [-hx + .20, hx - .13]; };
  function slide(dt, s) { // it goes where you push it, and if you don't, it goes by itself
    const w = wee, { m, px } = page(), [L, E] = HX(), h = clamp(SMALL() ? 66 / px : 110 / px, .10, .19) / 1.38; if (q < 2.6) draw1(); w.on = toward(w.on, w.gone ? 0 : q > 2.6 ? 1 : 0, w.gone ? .06 : .9, dt); if (Math.abs(s.px - w.px) > .01) { if (q > 3.6 && w.px < 5) w.moved = q; w.px = s.px; }
    const from = L + .30, k = clamp((q - 4.6) / 12), to = w.moved && q - w.moved < 6 ? clamp(s.px * .5 * C.cam.aspect / m, from, E) : w.moved ? w.x : mixn(from, E, mixn(k, ss(0, 1, k), .5)), was = w.x; if (q < 3) w.x = from; else w.x += clamp((to - w.x) * (1 - Math.exp(-dt * 5)), -.24 * dt, .24 * dt);
    // its feet stay where it puts them, unless you're really hurrying it. Left alone, it has a look at you
    const d = q < 3 ? 0 : w.x - was, D = d < 0 ? -1 : 1; w.v += (d / Math.max(dt, 1e-3) - w.v) * (1 - Math.exp(-dt * 7)); if (Math.abs(w.v) > .02 && D !== w.way && Math.sign(w.v) === D) { w.way = D; w.turn = .16; } w.turn -= dt; w.ph += Math.min(Math.abs(d) / (.46 * h), dt * 3.4); w.idle = Math.abs(w.v) < .012 ? w.idle + dt : 0;
    const i = w.idle, c = (i - .7) % 3.6, f = w.turn > 0 ? 13 : i < .1 ? Math.floor(w.ph * 12) % 12 : i < .7 ? 12 : c < 1.9 ? (c > 1 && c < 1.13 ? 14 : 13) : c < 2.8 ? 12 : 15; cubAt.value.set(w.x, -.095 * (w.x - L) - h * .34, h, (f + 1) * w.way); cubA.value = w.on * w.on * (3 - 2 * w.on);
  }
  // you've lost it, and you've said so. So it goes
  const lost = () => { wee.gone = q; const { m } = page(); wee.spot = { x: wee.x * m / C.cam.aspect * 2, m }; chuff(.022, .25); };
  // and later on there are some small tracks. They go to where you lost it, and that's as far as they go
  function tag(dt) {
    const w = wee; if (q < 8 || w.n === 2 || w.n > 3) return;
    if (!w.n) { w.n = 1; w.hop = w.k = 0; a.set(w.spot.x, -.44, .5).unproject(C.cam).sub(C.cam.position); const k = a.y < -.01 ? Math.min(22, -(C.cam.position.y - .15) / a.y) : 14; w.hx = C.cam.position.x + a.x * k; w.hz = C.cam.position.z + a.z * k; w.run = path([[-.5, -16.7], [mixn(-.5, w.hx, .25) - .7, mixn(-16.7, w.hz, .3)], [mixn(-.5, w.hx, .62) + .55, mixn(-16.7, w.hz, .66)], [w.hx, w.hz]]); }
    w.hop += dt * (w.n === 3 ? 11 : 6); const len = w.run.getLength(), G = .56; while (w.k * G < Math.min(len, w.hop)) { const u = w.k * G / len; w.run.getPointAt(u, a); const x = a.x, z = a.z; w.run.getTangentAt(u, b); const g = Math.atan2(-b.x, -b.z), o = w.k % 2 ? .17 : -.17; print(x + Math.cos(g) * o, z - Math.sin(g) * o, g, .31); soft(.03); w.k++; }
    if (w.hop >= len) { if (w.n === 1) for (const o of [-.17, .17]) print(w.hx + o, w.hz + .1, PI, .33); w.n++; }
  }
  // ---- what happens
  let st = 0, q = 0, dye = 0, blank = 0, mist = 0, dusk = 0, sharp = 0, open = 0, fall = 0, thick = 0, lit = 0, gap = 0, vel = 0, place_ = 0, zoom = 1, tilt = 0, lookX = 0, lookY = 0, cover = 0, held = 0, settle = 0, slip = 0, breeze = 0, seen = 0, said = {}, petal = 0, kit = { x: 0, z: 0, d: 0, w: 0 }, play = 0, wasAt = 0, pan = 0;
  const say = (k, t, hold = 0) => { if (said[k]) return; said[k] = 1; C.say(t, '', hold, true); }, next = () => { st++; q = 0; }, toward = (v, to, sec, dt) => v < to ? Math.min(to, v + dt / sec) : Math.max(to, v - dt / sec);
  const bell = (m, v = .05, l = 4) => { const s = C.sound; if (!s?.on || !s.c) return; const t = s.c.currentTime, f = 440 * Math.pow(2, (m - 69) / 12); s.tone(f, t, l, v, 'sine', s.band, .012, l * .95); s.tone(f * 2.756, t, l * .4, v * .22, 'sine', s.band, .006, l * .38); };
  // the friendly noise a tiger makes down its nose
  const chuff = (v, d = 0) => { const s = C.sound; if (!s?.on || !s.c) return; const t = s.c.currentTime + d; for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) s.hiss(t + k * .62 + i * .042, .05, v * Math.sin((i + 1) / 10 * PI), 300 + 40 * i, 'lowpass', 1.2, .012); };
  const NOTES = [62, 65, 69, 72, 74, 77, 81, 77, 74, 72, 69, 65, 74, 77, 81, 86];
  const petals = k => { const n = Math.floor(k * 16); if (n > petal && n <= 16) bell(NOTES[n - 1], .035, 3.2); petal = n; };
  const HOLD = 17.6, back = () => C.calm ? 0 : 1;
  // ---- what it does when you poke it
  // ate: something has already answered this click, so it doesn't move things along as well
  let ate = 0, fold = 99, peep = 99, way = 1, stay = 0, shk = 99, bald = 0, gust = 0, jolt = 0, leap = { t: 99, x: 0, z: 0, a: 0, next: 0, nx: 0, nz: 0 }; const lids = [99, 99], slow = [0, 0], ears = [99, 99], dark = new Float32Array(12).fill(99); let tail = 99;
  const there = (t, a, b, c) => ss(0, a, t) * (1 - ss(a + b, a + b + c, t)), head = HEAD(), body = BODY(), tailE = TAIL().edge, within = (P, x, y) => { let k = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) k = !k; return k; };
  const onIt = (x, y) => y > -.95 && (within(head, x, y) || within(body, x, y) || within(tailE, x, y) || Math.hypot(Math.abs(x) - .86, y - 1) < .3);
  // a place on its face, d in front of you
  const spot = (x, y, d, o) => o.set(x * face.value.x * 2, y * face.value.y * 2, .5).unproject(C.cam).sub(C.cam.position).normalize().multiplyScalar(d).add(C.cam.position), clear = () => (st === 1 || st === 10) && sharp > .9 && dye > .9, bare = () => swatch.t > 5 && (st === 2 && q > 1.2 && held < .25 || st === 11 && blank > .9);
  const rustle = (v = .05) => { const s = C.sound; if (!s?.on || !s.c) return; const t = s.c.currentTime; for (let i = 0; i < 9; i++) s.hiss(t + i * .055, .07, v * (1 - i / 11), 3000 + 420 * (i % 3), 'bandpass', 1.1, .01); };
  const shiver = (p, k = 1, r = .05) => { tug.value.set(p.x, p.y, p.z, k * (C.calm ? .4 : 1)); wide.value.x = r; rustle(.05 * k); };
  // bamboo's hollow, so it knocks
  const tok = () => { const s = C.sound; if (!s?.on || !s.c) return; const t = s.c.currentTime; [[0, 330, .10], [.13, 294, .055], [.24, 349, .03]].forEach(([d, f, v]) => { s.tone(f * (.97 + .06 * C.rng()), t + d, .13, v, 'sine', s.master, .003, .12); s.hiss(t + d, .025, v * .5, 1300, 'bandpass', 3, .002); }); };
  // snow that flies up, and comes down
  const NC = 18, clods = R.many(G.clod, { kinds: [207], noShadow: 1, id: 75, fog: 0 }, NC, (i, m) => m.makeScale(0, 0, 0)), bits = Array.from({ length: NC }, () => ({ t: 99, p: V(), v: V(), s: 0 })); clods.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const kick = (x, z, n, k) => { for (const b of bits) { if (n <= 0) break; if (b.t < 9) continue; n--; const q = C.rng() * TAU; b.t = 0; b.p.set(x + Math.sin(q) * .5, land(x, z) + .1, z + Math.cos(q) * .3); b.v.set(Math.sin(q) * (1.2 + 2.2 * C.rng()), 3.2 + 3.4 * C.rng(), Math.cos(q) * 1.3).multiplyScalar(k); b.s = (.10 + .15 * C.rng()) * k; } };
  const soft = v => { const s = C.sound; if (!s?.on || !s.c) return; const t = s.c.currentTime; s.drum(t, v, 62); s.hiss(t, .16, v * .45, 700, 'lowpass', .8, .015); };
  // a foot comes down where you pressed
  const print = (x, z, ang, size) => { const p = paw[np]; p.x = x; p.z = z; p.a = ang; p.t = 1e-4; p.s = size; put(np); np = (np + 1) % NP; }, pat = (p, ang) => { print(p.x, p.z, ang + (C.rng() - .5) * .3, .66); kick(p.x, p.z, 5, .7); soft(.16); };
  const jump = (x, z) => { const dx = x - kit.x, dz = z - kit.z; leap.a = Math.atan2(-dx, -dz); leap.x = x; leap.z = z; leap.t = 0; leap.next = 0; const c = Math.cos(leap.a), n = Math.sin(leap.a); for (const o of [-.42, .42]) print(kit.x + c * o, kit.z - n * o, leap.a, .60); kick(kit.x, kit.z, 4, .7); C.sound.whoosh(.6); };
  const shut = i => { lids[i] = 0; slow[i] = 0; }, dozing = () => dozy && sheet.value === asleep;
  const aims = [
    { on: () => st < 11 && st !== 8.5 && flower.visible && (place_ < .02 || place_ > .98), p: flower.position, r: () => flower.scale.x * 1.05, f() { ate = 1; if (fold < 1.3) return; fold = 0; NOTES.forEach((m, i) => { const s = C.sound; if (!s?.on || !s.c) return; const t = s.c.currentTime + .16 + i * .075, f = 440 * Math.pow(2, (m - 69) / 12); s.tone(f, t, 1.6, .022, 'sine', s.band, .01, 1.5); }); } },
    // the one that isn't there. If you do catch it, it turns round and goes the other way
    { on: () => st === 4 && q > 3 && lit > .5, p: () => bulb(gap), r: () => .62, f() { ate = 1; if (stay > 0) return; stay = .55; way = -way; bell(way > 0 ? 86 : 81, .05, 2.4); C.voice.once('nearly', "Nearly.", '', 2.2, true); } },
    ...Array.from({ length: 12 }, (_, i) => ({ on: () => st === 4 && lit > .5, p: () => bulb(i), r: () => .62, f() { ate = 1; dark[i] = 0; bell(NOTES[i], .05, 2.6); } })),
    ...[-1, 1].map((sd, i) => ({ on: clear, p: () => spot(sd * .455, .355, 7, a), r: .34, f() { ate = 1; shut(i); if (dozing()) chuff(.02); else bell(86, .02, .6); } })),
    ...[-1, 1].map((sd, i) => ({ on: clear, p: () => spot(sd * .88, 1.04, 7, a), r: .40, f() { ate = 1; ears[i] = 0; rustle(.03); } })),
    ...[-1, 1].map(sd => ({ on: bare, p: () => spot(sd * 1.58, -.74, 7, a), r: .72, f(h) { ate = 1; tear(h); } })),
    { on: clear, p: () => spot(2.24, .25, 7, a), r: 1.0, last: 1, f() { ate = 1; if (tail > 1.2) tail = 0; C.sound.whoosh(.5); } },
    ...[...STRIPES.map(([n, d, L]) => { let x = n[0], y = n[1]; for (const [t] of L) { x += t[0]; y += t[1]; } const k = L.length + 1; return [x / k, y / k, d, .42]; }), ...WILD.map(([x, y, d, ang, , l]) => [x + Math.cos(ang) * l * .5, y + Math.sin(ang) * l * .5, d, l * .55])].map(([x, y, d, r]) => { const p = place(x, y, d).add(EYE); return { on: () => place_ < .3 && !clear(), p, r: r * U0 * d / D0, last: 1, f() { ate = 1; shiver(p); } }; }),
  ], live = [];
  const bulb = i => { const n = i * TAU / 12, m = Math.min(1, C.cam.aspect), r = ring.value.z * m * 2; return a.set(Math.sin(n) * r / C.cam.aspect, Math.cos(n) * r, .5).unproject(C.cam).sub(C.cam.position).normalize().multiplyScalar(7).add(C.cam.position); };
  function poke(h) {
    const X = h.x * .5 / face.value.x, Y = h.y * .5 / face.value.y, it = onIt(X, Y), low = !h.sky && h.p.y < land(h.p.x, h.p.z) + .6;
    if (bare() && it && !within(head, X, Y)) { ate = 1; tear(h); } // go on then, what colour is it?
    else if (st === 6.5) { ate = 1; if (!wee.gone && q > 3.4) lost(); }
    else if (st === 11 && wee.n === 2 && Math.hypot(h.x - wee.spot.x, h.y + .44) < .5) { ate = 1; wee.n = 3; wee.hop = wee.k = 0; wee.run = path([[wee.hx, wee.hz], [wee.hx + 1.2, wee.hz + 1.4], [wee.hx + 1.6, wee.hz + 4], [wee.hx + 3.4, wee.hz + 9]]); chuff(.03); if (q > 12) q = 12; }
    else if ((st === 1 || st === 10) && it) { ate = 1; if (sharp < .9) { if (peep > 1.2) peep = 0; } else if (lids[0] > 1.2 && lids[1] > 1.2) { lids[0] = lids[1] = 0; slow[0] = slow[1] = 1; if (dozing()) ears[X < 0 ? 0 : 1] = 0; chuff(.045); } } // a slow blink. It's what they do when they like you
    else if (st === 2 && it) { shiver(place(0, .3, 13).add(EYE), 1.6, .006); chuff(.05); } // it was sitting there all right
    else if ((st === 0 || st === 2 || st === 3 || st === 9) && low) { ate = 1; pat(h.p, st === 2 ? PI : 0); }
    else if (st === 6 && q > .4) { const l = Math.min(40, h.p.distanceTo(h.o)); if (!kit.w) kit = { x: FB.x + 5, z: FB.z + 3, d: 0, w: 1 }; b.copy(h.o).addScaledVector(h.d, h.d.y < -.02 ? Math.min(40, (h.o.y - .2) / -h.d.y) : l); if (leap.t < .6) { leap.next = 1; leap.nx = b.x; leap.nz = b.z; } else jump(b.x, b.z); }
    else if (st === 8.5) { ate = 1; const m = Math.min(1, C.cam.aspect), x = h.x * .5 * C.cam.aspect / m, y = h.y * .5 / m; if (cat.drop || cat.lk) return true; if (fl.B.n && fl.hit(x, y)) { cat.ear = 0; chuff(.03); if (cat.s < cat.end) { cat.dash = .42; cat.hold = cat.wait = 0; } } else if (q > 2) { knock(x, y); if (q > 10 && ++cat.taps > 2) loose(); } } // you found it. It didn't expect that
    else if ((st === 7 || st === 8) && it) { ate = 1; if (shk > 1.1) { shk = 0; const s = C.sound; if (s?.on && s.c) { const t0 = s.c.currentTime; for (let i = 0; i < 13; i++) s.hiss(t0 + i * .062, .06, .10 * Math.sin((i + 1.5) / 15 * PI), i % 2 ? 420 : 760, 'bandpass', .8, .012); } chuff(.05, 1.0); } }
    else if ((st < 4 || st > 8) && st < 11 && !clear() && !h.sky && h.z < 70) { ate = 1; shiver(h.p, h.z < 16 ? 1 : 1.5, h.z < 16 ? .5 : .03); if (h.z > 13) tok(); }
    else if (st === 7) { gust += h.x < 0 ? .30 : -.30; C.sound.gust(1.5); } else if (st === 8 && q > .5) { jolt = 1; bell(98, .02, .5); }
    return true; }
  // and everything goes back to how it was
  function settleDown(dt) {
    ate = 0; fold += dt; peep += dt; tail += dt; for (let i = 0; i < 2; i++) { lids[i] += dt; ears[i] += dt; } const dz = dozing(), lk = i => dz ? slow[i] ? .34 * there(lids[i], .5, .5, .6) : there(lids[i], .30, 1.5, .5) : slow[i] ? there(lids[i], .34, .24, .42) : there(lids[i], .08, .13, .16);
    lid.value = dz ? lidO : lidS; eye.value.set(lk(0), lk(1), dz ? 1 : 0, 0); const fl = i => ears[i] > 1.5 ? 0 : -.62 * Math.sin(ears[i] * 21) * Math.exp(-ears[i] * 4.6); ear.value.set(fl(0), fl(1), tail > 4 ? 0 : (C.calm ? .10 : .20) * Math.exp(-tail * 1.1) * ss(0, .08, tail) * (1 - ss(3, 4, tail)), tail * 8.5);
    tug.value.w = tug.value.w < .004 ? 0 : tug.value.w * Math.exp(-dt * 2.7);
    for (let i = 0; i < 12; i++) { dark[i] += dt; lamp.value[i] = Math.max(1 - ss(0, .05, dark[i]), ss(3.6, 4.4, dark[i])); }
    shk += dt; if (shk > .16 && shk < .5) bald = 1; else if (st === 7) bald = toward(bald, 0, 6.5, dt); shake.value.x = shk > 1.1 ? 0 : (C.calm ? .025 : .075) * there(shk, .05, .55, .45); shake.value.y = shk > .1 && shk < 1.7 ? (shk - .1) / 1.6 : 0; shake.value.w = shk * 36; shake.value.z += (gust - shake.value.z) * (1 - Math.exp(-dt * 2)); fall += jolt * dt * .55; jolt = jolt < .01 ? 0 : jolt * Math.exp(-dt * 8);
    if (leap.t < 9) { const was = leap.t; leap.t += dt; if (was < .28 && leap.t >= .28) { const c = Math.cos(leap.a), n = Math.sin(leap.a); for (const [o, f] of [[-.46, .5], [.46, .62], [-.55, -.75], [.50, -.6]]) print(leap.x + c * o - n * f, leap.z - n * o - c * f, leap.a + o * .3, .66); kit.x = leap.x; kit.z = leap.z; kit.d = 0; kick(leap.x, leap.z, 11, 1.1); soft(.34); } if (leap.t > .6 && leap.next && st === 6) jump(leap.nx, leap.nz); }
    let any = 0; for (let i = 0; i < NC; i++) { const c = bits[i]; if (c.t > 9) continue; any = 1; c.t += dt; c.v.y -= 15 * dt; c.p.addScaledVector(c.v, dt); if (c.v.y < 0 && c.p.y < land(c.p.x, c.p.z)) c.t = 99; const e = c.t > 9 ? 0 : c.s * (1 + .12 * Math.sin(c.t * 14 + i)); M.compose(c.p, C.cam.quaternion, b.set(e, e, e)); clods.setMatrixAt(i, M); } if (any) clods.instanceMatrix.needsUpdate = true;
  }
  // ---- and then you get up
  const gv = grove({ C, R, G, fl, flower, stem, stir }); early.push(drift, near);
  const rise = v => { gv.show(v); for (const o of early) o.visible = !v; };
  R.scene.onBeforeRender = () => gv.draw();
  return {
    gv, rise,
    own: true, show: 1e9, stage: () => st, touch: () => { live.length = 0; for (const t of aims) if (t.on()) live.push(t); return live; }, poke,
    enter() {
      ate = shk = gust = jolt = bald = stay = 0; way = 1; fold = peep = tail = shk = leap.t = 99; leap.next = 0; lids.fill(99); slow.fill(0); ears.fill(99); dark.fill(99); lamp.value.fill(1); tug.value.w = 0; eye.value.set(0, 0, 0, 0); ear.value.set(0, 0, 0, 0); shake.value.set(0, 0, 0, 0); for (let i = 0; i < NC; i++) { bits[i].t = 99; clods.setMatrixAt(i, M.makeScale(0, 0, 0)); } clods.instanceMatrix.needsUpdate = true;
      still0(); Object.assign(wee, { x: 0, v: 0, ph: 0, way: 1, turn: 0, idle: 0, on: 0, gone: 0, spot: null, moved: 0, px: 9, n: 0, k: 0, hop: 0 }); cubAt.value.w = 0; cubA.value = 0; pan = 0; swatch.t = 99; bit.value.set(0, 0, 0, 0); sheet.value = asleep; life.value = 0; st = 0; q = 0; dye = blank = mist = dusk = sharp = open = fall = thick = lit = gap = vel = place_ = tilt = lookX = lookY = settle = slip = cover = held = play = petal = 0; zoom = 1; said = {}; sat = ''; nap = 0; kit.w = walk.w = walk.o = 0; wipe(); go_(COME, 13);
      U.uAmb.value = 1; U.uAmbC.value.set(1, 1, 1); u.uWob.value = 1.2; u.uBold.value = 1.5; U.uExp.value = 2;
    },
    step(dt, hero, t, s) {
      if (gv.on) return gv.step(dt, s, t);
      q += dt; U.uBoil.value = 0; const tap = s.tap && !ate && !(st === 2 && held > .25), calm = C.calm;
      held = s.held ? held + dt : 0; const px = s.auto > .5 ? 0 : clamp(s.px, -1, 1), py = s.auto > .5 ? 0 : clamp(s.py, -1, 1);
      let free = 0, wantDye = 0;
      if (st === 0) { // following somebody's tracks into the bamboo
        if (dozy && t < 1) C.voice.first = ["You know about the flower."]; free = 1; place_ = 0; stride(dt * 3.1, 0); open = .10 * ss(2, 5, q); if (q > 7.2 || (tap && q > 2)) next();
      } else if (st === 1 || st === 10) { // look at the flower. The colours are all wrong
        wantDye = 1; if (st === 1 && q > 1) { nap -= dt; if (nap < 0) { nap = .6; draw1(); } } sharp = st === 1 ? .16 * ss(1.5, 6, q) + .84 * ss(6.2, 11, q) : ss(.6, 3, q); open = .10 + .90 * clamp((q - 1.2) / (HOLD - 1.8)); petals((open - .1) / .9); if (q > HOLD || (tap && q > 6)) { chuff(.05); if (st === 10) { wipe(); walk.c = null; } next(); }
      } else if (st === 2) { // and now there's no colour at all
        open = 1; if (held > .25) { wantDye = 1; q = Math.min(q, 6); } if (q > 3.8) say('sit', SAT, 4.6); if (q > 10.4) say('pic', dozy ? "Shh. It's asleep." : "Take a picture of it, if you like.", 4.4); free = ss(8, 11, q) * (held ? 0 : .5); if (q > 16.4 || (tap && q > 1.5)) { next(); go_(AWAY); }
      } else if (st === 3) { // it's gone. You can see which way
        free = .6; stride(dt * 6.2, 0); open = 1 - .92 * ss(.2, 2.2, q); place_ = ss(1.6, 8.2, q); if (q > 5.2) say('again', "Look at the flower again.", 3.4); if (q > 8.4) { next(); wipe(); walk.c = null; petal = 0; }
      } else if (st === 4) { // twelve lights, and one that isn't there
        place_ = 1; mist = toward(mist, 1, 1.6, dt); lit = toward(lit, q > 1.4 ? 1 : 0, 1.6, dt); if (stay > 0) stay -= dt; else if (q > 3) gap = (gap + way * dt * (calm ? 5 : 8) + 12) % 12; else gap = 0; open = .08 + .92 * clamp((q - 2) / 17); petals((open - .08) / .92); if (q > 20 || (tap && q > 8)) next();
      } else if (st === 5) { lit = toward(lit, 0, .3, dt); open = 1; if (q > 4.6) { next(); go_(RINGP, 400); } } else if (st === 6) { // it saw it too
        lit = 0; mist = toward(mist, 0, 1.8, dt); dusk = toward(dusk, .55, 5, dt); if (q > 1 && s.auto < .5 && (s.tap || s.held || Math.abs(px - wasAt) > .002)) play = q; wasAt = px;
        if (q > 1.8) { const on = s.auto < .5; if (!kit.w) { kit = { x: FB.x + 5, z: FB.z + 3, d: 0, w: 1 }; } if (on) { a.set(px, py, .5).unproject(C.cam).sub(C.cam.position); const k = a.y < -.02 ? Math.min(40, -(C.cam.position.y - .2) / a.y) : 40; b.copy(C.cam.position).addScaledVector(a, k); } else b.set(FB.x + 6.5 * Math.sin(q * .8 + 1.2), 0, FB.z + 4 * Math.cos(q * 1.1)); const dx = b.x - kit.x, dz = b.z - kit.z, l = Math.hypot(dx, dz); if (l > 1.1 && leap.t > .6) { const v = Math.min(l - .8, (on ? 9 : 4.5) * dt); kit.x += dx / l * v; kit.z += dz / l * v; kit.d += v; if (kit.d > GAP) { kit.d = 0; step1(kit.x, kit.z, Math.atan2(-dx, -dz)); } } }
        if (q > (play > q - 1.4 && q < 15 ? 99 : 6.4) || q > 15) { kit.w = 0; st = 6.5; q = 0; }
      } else if (st === 6.5) { // one that's really there
        mist = toward(mist, q < 90 && !(wee.gone && q - wee.gone > 2.2) ? 1 : 0, 1.5, dt); if (q > 1.5) say('eye', SMALL() ? "Shut your left eye. Look at the flower, and come closer." : "Shut your left eye. Keep the other one on the flower.", 6.5);
        slide(dt, s); if ((wee.gone && q - wee.gone > 2.4) || (!wee.gone && (wee.moved ? q - wee.moved > 9 || q > 50 : q > 18))) { st = calm ? 8.5 : 7; q = 0; }
      } else if (st === 7) { // snow. It comes down for a while
        dusk = toward(dusk, 1, 3, dt); mist = toward(mist, 0, 2.2, dt); thick = toward(thick, 1, 2, dt); vel = toward(vel, 1, 1.5, dt); cover = clamp((q - 3) / 9); settle = ss(4, 16.5, q); open = 1 - .15 * ss(0, 14, q); if (q > 17 || (tap && q > 7)) next();
      } else if (st === 8) { // and then it doesn't
        vel = toward(vel, 0, .35, dt); if (q > 2.4) say('stop', "It's stopped snowing.", 3.4); if (q > 8.6) { st = 8.5; q = 0; }
      } else if (st === 8.5) { // it starts again, properly this time. Then it stops again, and something's in it
        const G = fl.uf.uGo.value, f = calm ? 0 : .52 * ss(0, .8, q) * (1 - ss(3.3, 3.75, q)); fl.on = true; dusk = toward(dusk, 1, 3, dt); mist = toward(mist, 0, 2.2, dt); thick = toward(thick, 0, 1.6, dt); vel = toward(vel, 1, 1, dt); slip = q * q * .4; if (q > 1.6) settle = 0; open = toward(open, .1, 2, dt); G.x += f * dt; G.y = ss(0, 3, q); cat.hush = ss(.2, 3.4, q);
        if (q > (calm ? 3.6 : 4.9)) stalk(dt, s); else { cat.x = s.px; cat.y = s.py; } if (q > 48 && !cat.pay) loose(); if (cat.drop > .5) { st = 9; q = 0; settle = 0; vel = 0; }
      } else if (st === 9) { if (!walk.w) { walk.w = 1; sheet.value = awake; wipe(); cover = 0; go_(HOME); } stride(dt * 6.4, 0); free = .5; slip = q * q * .55; if (q < .1) say('last', "One more time. When it goes white, look at the wall.", 5.6); vel = toward(vel, .5, 1, dt); thick = toward(thick, 0, 2.2, dt); dusk = toward(dusk, 0, 4, dt); place_ = 1 - ss(.4, 6, q); open = toward(open, .10, 3, dt); if (q > 7) { walk.w = 0; petal = 0; next(); } } else if (st === 11) { // nothing left
        open = 1; blank = toward(blank, 1, .4, dt); if (q > 3.4 && !walk.o) { walk.o = 1; go_(wee.spot && wee.spot.x > 0 ? TUO : OUT); } if (walk.o) stride(dt * 3, 0); if (wee.spot) tag(dt); tilt = ss(2.4, 8, q); if (q > 5.4 && walk.o === 1) { walk.o = 2; chuff(.05); } if (q > (wee.spot ? 15 : 11) || (tap && q > 3)) { walk.o = 0; C.go(null, { x: .5, y: .5 }); st = 12; q = 0; }
      } else if (st === 12 && q > 5) { q = 0; C.go(null, { x: .5, y: .5 }); }
      if (st < 12) { dye = toward(dye, wantDye, wantDye ? (st === 2 ? .5 : 2) : .38, dt); }
      if (st !== 11 && st !== 12) blank = 0; zoom = mixn(1, Math.min(1.3, Math.max(1.08, .45 * C.cam.aspect / Math.min(.29, .37 * C.cam.aspect))), st >= 9 ? ss(1, 7, st > 9 ? 9 : q) : 0) * (st >= 11 ? 1 - .25 * tilt : 1);
      life.value = (st === 2 && !wantDye) || st === 11 ? .075 * (.5 - .5 * Math.cos(Math.max(0, q - 1) * TAU / 3.8)) * ss(1, 2, q) : 0;
      if (fl.on || cat.drop) { const G = fl.uf.uGo.value, p = fl.uf.uPt.value; cat.knock += dt; p.w = cat.knock; if (cat.drop) { cat.drop += dt; G.z = cat.drop; if (fl.on && cat.drop > 2.1) { fl.on = false; fl.B.n = 0; } } const h = cat.hush * (1 - ss(.1, 1.7, cat.drop)); fl.hush.value.set(h, fl.on ? 1 : 0, cat.lk ? 1 - ss(1.4, 4.4, cat.drop) : 0, 0); if (cat.drop > 5) cat.drop = 0; }
      pan = toward(pan, st === 6.5 && !(wee.gone && q - wee.gone > 1.6) ? 1 : 0, 2.4, dt); if (st !== 6.5 && cubA.value > 0) { wee.on = toward(wee.on, 0, .8, dt); cubA.value = wee.on; if (!wee.on) cubAt.value.w = 0; }
      swatch.t += dt; bit.value.z = swatch.t > 5 ? 0 : ss(0, .30, swatch.t) * (1 + .12 * Math.sin(Math.min(PI, Math.max(0, swatch.t - .2) * 9))); bit.value.w = swatch.t > 5 ? 0 : Math.pow(clamp((swatch.t - 3.6) / .9), 1.6);
      settleDown(dt); fall += vel * dt * .25; const k = 1 - Math.exp(-dt * 2.2); lookX += (px * free - lookX) * k * back(); lookY += (py * free - lookY) * k * back();
      for (let i = 0; i < NP; i++) if (paw[i].t >= 0 && paw[i].t < .3) { paw[i].t += dt; put(i); }
      U.uRoomT.value.set(open * (fold > 1.5 ? 1 : 1 - there(fold, .12, .03, 1.3)), calm ? 0 : t * 1.1, 0, 0); U.uRoomU.value.x = cover; U.uRoomU.value.y = breeze = toward(breeze, calm || wantDye || st > 9 || st === 7 || st === 8 || (st === 0 && q > 5) || (st === 2 && q < 9) ? 0 : 1, 1.6, dt);
      face.value.z = peep > 1.5 ? sharp : Math.max(sharp, .95 * there(peep, .10, .45, .6)); face.value.w = dye * dye * (3 - 2 * dye); air.value.set(mist * mist * (3 - 2 * mist), dusk, blank * blank * (3 - 2 * blank), .042); ring.value.x = lit; ring.value.y = gap; snow.value.set(thick, fall, settle * (1 - bald), slip);
      R.light(0, a.set(0, 50, 0), [1, 1, 1], 0, 10, 0);
    },
    view(cam, dt, t) {
      if (gv.on) return gv.view(cam, dt, t);
      if (fl.on) { fl.shape(cam.aspect); fl.draw(); } if (st === 1 || st === 2) seat();
      const as = cam.aspect, s = Math.min(.29, .37 * as), tan = .1 / s; cam.up.copy(UP);
      const inn = ss(0, 6.6, st === 0 ? q : 99), w = place_, h = w * w * (3 - 2 * w);
      // from the tracks, up to the flower
      a.set(mixn(3.4, 0, inn), mixn(8.2, CY, inn), mixn(13, 0, inn)); b.set(mixn(-1.6, 0, ss(0, 5.4, st === 0 ? q : 99)), mixn(-1.2, CY, ss(.3, 6.2, st === 0 ? q : 99)), mixn(-3, -14, inn));
      if (h > 0) { const arc = Math.sin(h * PI); a.lerp(EYEB, h); a.y += 1.6 * arc; a.z += 5 * arc; b.lerp(FB, h); b.y -= 1.2 * arc; }
      if (st >= 11) { b.y -= 2.6 * tilt; }
      if (pan > 0) { const [L] = HX(), e = pan * pan * (3 - 2 * pan) * L * Math.min(1, as) * .2 / s * a.distanceTo(b); a.x -= e; b.x -= e; }
      a.x += lookX * 1.5; a.y += lookY * .5; cam.position.copy(a); cam.lookAt(b); cam.fov = 2 * Math.atan(tan / zoom) * 180 / PI;
      face.value.x = s * zoom / as; face.value.y = s * zoom;
      // one flower, wherever you're looking
      const at = h > .5 ? FB : FA, d = h > .5 ? EYEB.distanceTo(FB) : 8, r = .30 * U0 * d / D0 * (h > .5 ? 1 : 1), hid = h > .02 && h < .98 ? 1 - Math.sin(clamp((h < .5 ? h : 1 - h) * 6) * PI / 2) : 1; flower.position.copy(at); flower.quaternion.copy(cam.quaternion); flower.scale.setScalar(Math.max(.001, r * hid)); flower.visible = stem.visible = hid > .02; stem.position.copy(at); stem.position.z -= .05; const sc = d / 8 * hid; stem.scale.set(sc, sc, sc);
    },
  };
}
