// The colour that isn't there. There's a tiger in this one, and it has never been drawn.
// What's on the screen is bamboo, in plain ink. First it's shown in all the wrong colours, and you look at a flower
// for a while. Then the colours go, and your own eyes print the right ones: orange between the leaves, and the leaves
// are its stripes, and the flower is its nose. Take a picture and you've got a picture of some bamboo.
import * as THREE from '../lib/three.module.js';
import { Build, V, rnd, curve, geometry } from '../build.js';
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
export const band = { bpm: 46, lute: .8, sparse: .92, wet: .85 };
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
uniform vec4 uCoShake; // how hard it's shaking, how long since the snow came off, a gust, and where the shake has got to
uniform float uCoLit[12]; // each of the lights
${lib}
vec4 Af(vec2 uv){vec4 a=texture(tA,uv);if(a.z<=0.)a.z=6000.;return a;}
float idl(vec4 c,vec4 n){return step(.004,abs(c.w-n.w))*max(step(n.z*1.003,c.z),step(abs(c.z-n.z),c.z*.003)*step(n.w,c.w));}
float edge(vec2 uv,float w){vec4 c=Af(uv);vec2 e=w*uPx/uRes;vec4 l=Af(uv-vec2(e.x,0.)),r=Af(uv+vec2(e.x,0.)),u=Af(uv+vec2(0.,e.y)),d=Af(uv-vec2(0.,e.y));float m=min(min(l.z,r.z),min(u.z,d.z));vec2 nu=l.z==m?vec2(-e.x,0.):r.z==m?vec2(e.x,0.):u.z==m?vec2(0.,e.y):vec2(0.,-e.y);
  float dz=max(2.*c.z-l.z-r.z,2.*c.z-u.z-d.z)/max(.4,m);float ez=smoothstep(.02,.05,dz);float ei=max(max(idl(c,l),idl(c,r)),max(idl(c,u),idl(c,d)));float k=c.z>m*1.003?texture(tB,uv+nu).b:texture(tB,uv).b;return max(ez,ei*.92)*k*smoothstep(34.,15.,m);}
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
  vec2 k_=(vUv-.5)/uCoFace.xy;{float sd=k_.x<0.?-1.:1.;vec2 b=vec2(sd*.66,.72);float an=(sd<0.?uCoEar.x:uCoEar.y)*smoothstep(.66,.34,length(k_-vec2(sd*.90,1.04)))*sd,c=cos(an),s=sin(an);k_=b+mat2(c,s,-s,c)*(k_-b);k_.x+=uCoEar.z*sin(uCoEar.w-k_.y*1.7)*smoothstep(1.45,1.75,k_.x)*smoothstep(-.9,.9,k_.y);}
  vec2 f=k_/${(EXT * 2).toFixed(2)}+.5;vec3 pl;{float ld=(1.-uCoFace.z)*7.;if(ld<.05)pl=textureLod(uCoPlate,f,0.).rgb;else{pl=vec3(0.);float R=exp2(ld)/2048.*1.1;for(int i=0;i<9;i++){float a=float(i)*2.4;pl+=textureLod(uCoPlate,f+vec2(cos(a),sin(a))*sqrt((float(i)+.3)/9.)*R*1.6,ld).rgb;}pl/=9.;}}
  // its eyelids
  {vec2 e=(vec2(abs(k_.x),k_.y)-vec2(${LID[0]},${LID[1]}))/vec2(${LID[2]},${LID[3]});float m=k_.x<0.?uCoEye.x:uCoEye.y;if(m>0.&&e.x>0.&&e.x<1.&&e.y>0.&&e.y<1.){bool dz=uCoEye.z>.5;vec3 q=textureLod(uCoLid,e,0.).rgb,op=dz?q:pl;float y=mix(.90,.10,dz?1.-m:m)+.16*(1.-pow((e.x-.52)*2.2,2.));float bl=step(.12,distance(op,${g3(DYE.fur)}));pl=(dz?e.y<y:e.y>y)?q:pl;pl=mix(pl,${g3(DYE.pale)},bl*step(abs(e.y-y),.035));}}
  float isM=smoothstep(.10,.02,distance(pl,${g3(DYE.mist)}));vec3 skyD=pl*(1.-.045*gr)*mix(1.,.93+.10*smoothstep(1.,.1,vUv.y),isM);skyD=mix(skyD,skyD*vec3(1.02,.93,.90),isM*smoothstep(.45,.0,vUv.y));
  // four looks at the drawing, so the edges come out clean
  vec3 D=vec3(0.);float T=0.,I=0.,K=0.,C=0.;vec2 e=.5/uRes;for(int i=0;i<4;i++){vec2 s=u1+e*vec2(i%2==0?-1.:1.,i<2?-1.:1.);float z=texture(tA,s).z;float on=step(1e-4,z);vec4 b=texture(tB,s),c=texelFetch(tC,ivec2(s*uRes),0);float fk=on*(1.-exp(-pow(max(0.,z-9.)*uCoAir.w,1.6)));fk=floor(fk*7.+.5+(pp.g-.5)*.4)/7.;fk*=step(.7,c.a)*mix(1.,step(19.,z),uCoFace.w);
    float keep=on*(1.-fk);C+=keep;T+=keep*b.g*2.;D+=keep*c.rgb*b.a;I+=keep*(b.r-.5)*2.;K+=on*step(c.a,.8)*(c.a<.55?1.:.5);}C*=.25;T*=.25;D*=.25;I*=.25;K*=.25;
  T+=(1.-C)*skyT;D+=(1.-C)*skyD;
  float ln=edge(u1,uBold*(.55+.8*vn(px*.013+7.)))*(.8+.4*pp.r);float w=T+(pp.r-.5)*.10+(pp.g-.5)*.05;
  // the ink. Not a drop of colour in it
  float g=uPal[0].r;g=mix(g,uPal[1].r,blk(w,.235));g=mix(g,uPal[2].r,blk(w,.46));g=mix(g,uPal[3].r,blk(w,.70));g=mix(g,uPal[4].r,blk(w,.90));g=mix(g,T,.42);g*=.965+.07*pp.r;
  g=mix(g,uPal[0].r*(.9+.3*pp.r),clamp(max(I,0.)*.86,0.,1.));g=mix(g,.80,clamp(-I,0.,1.));g=mix(g,uPal[0].r,clamp(ln,0.,1.)*smoothstep(.06,.2,g));
  float hasF=step(.55,K);float du=uCoAir.y*(1.-hasF*.35);g*=1.-du*mix(.34,.62,smoothstep(.42,.80,vUv.y));
  // the wrong colours
  vec3 d=D*(.975+.05*pp.r);d=mix(d,d*.80,clamp(max(I,0.)*.35,0.,1.));
  vec3 col=mix(vec3(g),d,uCoFace.w);
  // fog over everything but the flower
  float v=length((vUv-.5)*vec2(uAsp,1.)/min(1.,uAsp));float mk=uCoAir.x*(1.-hasF)*(1.-.16*smoothstep(uCoRing.z*1.25,uCoRing.z*2.1,v)*step(K,.2));col=mix(col,vec3(.690)*(1.-.10*smoothstep(.55,1.1,v)),mk);
  // twelve lights, no edges to them
  if(uCoRing.x>0.){vec2 q=(vUv-.5)*vec2(uAsp,1.)/min(1.,uAsp);float a=0.;for(int i=0;i<12;i++){float n=float(i)*.523599;vec2 c=vec2(sin(n),cos(n))*uCoRing.z;float dd=abs(mod(float(i)-uCoRing.y+6.,12.)-6.);float on=smoothstep(.30,.62,dd);vec2 h=q-c;a+=on*uCoLit[i]*exp(-dot(h,h)/(2.*uCoRing.w*uCoRing.w));}col=mix(col,vec3(.910,.556,.941),min(1.,a)*uCoRing.x);}
  // snow
  if(uCoSnow.x>0.){vec2 q=(vUv-.5)*vec2(uAsp,1.)/min(1.,uAsp)+3.;float s=max(flakes(q,vec2(uCoShake.z,uCoSnow.y),.140,.0145,1.),max(flakes(q,vec2(.03+uCoShake.z*.8,uCoSnow.y*.80),.096,.0105,7.),flakes(q,vec2(.01+uCoShake.z*.62,uCoSnow.y*.62),.066,.0072,13.)));if(uCoShake.y>0.&&uCoShake.y<1.)s=max(s,max(flung(q-3.,uCoShake.y,.040,.022,1.15,3.),flung(q-3.,uCoShake.y,.031,.015,1.9,8.)));
    if(uCoSnow.z>0.){vec2 a_=sat(u1+vec2(0.,uCoSnow.w),0.);float h_=a_.g-1.+uCoSnow.z*.64;float fw=fwidth(h_)*.8+.004;s=max(s,smoothstep(-fw,fw,h_)*(1.-smoothstep(.45,.55,a_.r))*smoothstep(.5,.1,uCoSnow.w));}
    col=mix(col,vec3(.955+.04*pp.r),s*uCoSnow.x*(1.-hasF));}
  // the bare page, with only the flower and the footprints left on it
  col=mix(col,vec3(.835)*(.975+.05*pp.r),uCoAir.z*(1.-step(.2,K)));
  col*=1.-uCoLife;
  vec2 m=min(vUv,1.-vUv)*vec2(uAsp,1.);float ed=min(m.x,m.y)+.026*(fbm(px*.012+3.)-.5)+.010*(vn(px*.09)-.5);float fin=smoothstep(.003,.012,ed);col=mix(vec3(.90)*(.95+.10*pp.r),col,fin);
  o=vec4(clamp(col,0.,1.),1.);
}`; }

const HEAD = () => spline(sym([[0, 1.10], [.36, 1.17], [.66, 1.08], [.93, .84], [1.10, .52], [1.17, .18], [1.32, -.04], [1.20, -.16], [1.29, -.36], [1.10, -.42], [1.12, -.64], [.90, -.66], [.72, -.84], [.40, -.93], [0, -.97]]), 8);
const BODY = () => spline([[1.05, -.35], [1.55, -.42], [2.0, -.72], [2.22, -1.2], [2.2, -2.3], [-2.2, -2.3], [-2.16, -1.2], [-1.9, -.74], [-1.45, -.44], [-1.05, -.35]], 10);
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
  both(oval(.86, 1.0, .30, .29), D.stripe); both(oval(.85, .98, .25, .24), D.fur); both(oval(.87, 1.0, .15, .15), D.pale); fill(oval(0, -1.35, .36, .62), D.pale);
  fill(HEAD(), D.fur);
  both(spline([[.74, .10], [.98, .17], [1.28, -.02], [1.10, -.12], [1.27, -.35], [1.02, -.36], [1.10, -.63], [.86, -.58], [.71, -.83], [.62, -.60], [.42, -.80], [.52, -.52], [.66, -.30], [.68, -.08]], 8), D.pale);
  both(oval(.47, .66, .25, .115, 14), D.pale); both(oval(.42, .12, .17, .06, 12), D.pale); both(oval(.25, -.24, .32, .24, -10), D.pale); fill(oval(0, -.62, .36, .28), D.pale);
  if (asleep) { mark([.18, .33], [.72, .37], -.24, .085); mark([.24, .45], [.66, .50], .10, .03); }
  // it looks back
  else { both(spline([[.17, .26], [.27, .44], [.46, .52], [.64, .49], [.74, .42], [.66, .27], [.50, .20], [.32, .20]], 8), D.stripe); both(spline([[.25, .29], [.31, .41], [.45, .465], [.58, .45], [.66, .40], [.60, .29], [.48, .245], [.34, .24]], 8), D.iris); both(oval(.455, .355, .088, .102), D.pupil); }
  mark([.28, .27], [.16, 0], -.12, .055); mark([0, -.36], [.50, -.40], -.24, .065); mark([.16, -.80], [.02, -.84], -.2, .04); mark([0, -.05], [0, -.42], 0, .05);
  for (let i = 0; i < 3; i++) for (let j = 0; j < (i === 2 ? 2 : 3); j++) both(oval(.20 + .105 * j + .03 * i, -.16 - .085 * i - .012 * j, .019, .019, 0, 12), D.stripe);
  fill(spline(sym([[0, .12], [.21, .09], [.18, -.05], [0, -.19]]), 10), D.nose);
  for (const [a, b, c_, w] of [[[1.16, .26], [.92, .24], .1, .07], [[.96, .70], [.70, .76], .1, .05], [[.56, -1.05], [.34, -1.2], -.1, .10], [[.70, -1.28], [.42, -1.5], -.1, .11], [[1.75, -.62], [1.55, -.95], -.1, .10], [[2.08, -.9], [1.7, -1.35], -.12, .13], [[1.55, -.50], [1.42, -.72], -.1, .07]]) mark(a, b, c_, w);
  return c;
}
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
  { const b = new Build(); b.as(205).sheet((u, v) => V((u - .5) * 2, (v - .5) * 2, 0), 1, 1); G.flower = b.done(); }
  { const b = new Build(); b.as(206).sheet((u, v) => V((u - .5) * 2, 0, (.5 - v) * 2), 1, 1); G.paw = b.done(); }
  { const b = new Build(); b.as(207).sheet((u, v) => V((u - .5) * 2, (v - .5) * 2, 0), 1, 1); G.clod = b.done(); }
  { const b = new Build(); b.as(204).tube(curve([V(0, 0, 0), V(.04, -.8, -.05), V(-.10, -2.2, -.1), V(.05, -4.4, 0)], 20), t => .030 + .018 * t, { seg: 7 }); for (const [y, s, l] of [[-1.7, 1, .9], [-2.5, -1, 1.1]]) { const P = blade([0, 0], [s * l, .55], -.12 * s, .22, 12); b.as(203).sheet((u, v) => { const [x, z, h] = on(P, u, v); return V(x - .06, y + z, .05 - .2 * Math.abs(h)); }, 12, 2); } G.stem = b.done(); }
  return G;
}

// painted once, however often you come back. Every other visit it's asleep when you get there
const kept = {}; let been = 0;
export function make(C, R, G) {
  const { U, u } = C, M = new THREE.Matrix4(), Qn = new THREE.Quaternion(), UP = V(0, 1, 0), a = V(), b = V(), S1 = V(1, 1, 1);
  const face = u.uCoFace = { value: new THREE.Vector4(.3, .3, 0, 0) }, air = u.uCoAir = { value: new THREE.Vector4(0, 0, 0, .03) }, ring = u.uCoRing = { value: new THREE.Vector4(0, 0, .36, .038) }, snow = u.uCoSnow = { value: new THREE.Vector4(0, 0, 0, 0) };
  const paint = (k, f) => { if (kept[k]) return kept[k]; const t = kept[k] = new THREE.CanvasTexture(f()); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }, big = C.Q.low ? 1024 : 2048, dozy = been++ % 2 === 1;
  const awake = paint('awake', () => plate(big)), asleep = dozy ? paint('asleep', () => plate(big, true)) : awake, sheet = u.uCoPlate = { value: awake }, life = u.uCoLife = { value: 0 }; u.uCoGhost = { value: paint('ghost', () => ghost(1024)) };
  const lidO = paint('lidO', () => plate(big, false, true)), lidS = paint('lidS', () => plate(big, true, true)), lid = u.uCoLid = { value: lidS }, eye = u.uCoEye = { value: new THREE.Vector4(0, 0, 0, 0) }, ear = u.uCoEar = { value: new THREE.Vector4(0, 0, 0, 0) }, shake = u.uCoShake = { value: new THREE.Vector4(0, 0, 0, 0) }, lamp = u.uCoLit = { value: new Float32Array(12).fill(1) };
  R.add(G.snow, { kinds: [201], id: 3, noShadow: 1 });
  // leaves stir a little when nobody has to keep still
  const stir = 'if(k.x<203.5){float sw_=uRoomU.y*uv.x*uv.x;p.x+=sw_*.16*sin(uTime*1.1+k.y*2.3+p.y*.2);p.y+=sw_*.13*sin(uTime*1.45+k.y*1.3);if(uMorph.w>0.){vec3 wq=(M*vec4(p,1.)).xyz-uMorph.xyz;float fq=uMorph.w*exp(-dot(wq,wq)*uFlap.x)*uv.x;p.x+=fq*.62*sin(uTime*25.+k.y*1.9);p.y-=fq*(.42+.40*sin(uTime*21.+k.y*2.3));}}', tug = { value: new THREE.Vector4(0, 0, 0, 0) }, wide = { value: new THREE.Vector4(.05, 0, 0, 0) }, leafy = { uMorph: tug, uFlap: wide };
  const near = R.add(G.near, { kinds: [203, 204], id: 5, noShadow: 1, vobj: stir, uniforms: leafy }); near.position.copy(EYE);
  // the grove: thick at the back, none where you're looking
  { const P = []; let i = 0; const ok = (x, z) => { if (x > -26 && Math.abs(x) < 5 + .40 * Math.max(0, -z)) return false; const dx = x - FB.x; if (z > -20 + 3 * Math.sin(x) && Math.abs(dx) < 26) return false; if (z > -13) return false; return P.every(p => Math.hypot(p[0] - x, p[1] - z) > 3.3); }; while (P.length < (C.Q.low ? 70 : 120) && i < 4000) { i++; const x = -112 + 160 * rnd(i * 1.7), z = -13 - 40 * Math.pow(rnd(i * 2.9 + 3), 1.3); if (ok(x, z)) P.push([x, z, .24 + .20 * rnd(i * .7), i]); }
    P.push([-7.4, -12.5, .50, 1.1], [-10.2, -17, .42, 2.3], [8.4, -13.5, .46, 3.7], [12.4, -19, .40, 4.4], [FB.x - 12.5, -4, .46, 5.1], [FB.x + 13.5, -9, .42, 6.6], [FB.x + 9.5, -21, .36, 7.2], [FB.x - 8.5, -19, .36, 8.8]);
    const tilt = new THREE.Euler(); R.many(G.cane, { kinds: [202], noShadow: 1 }, P.length, (k, m) => { const [x, z, r, s] = P[k]; Qn.setFromEuler(tilt.set((rnd(s) - .5) * .06, rnd(s + 2) * 6, (rnd(s + 4) - .5) * .09)); m.compose(a.set(x, land(x, z) - .6 - 2 * rnd(s + 5), z), Qn, b.set(r, 1, r)); });
    const n = C.Q.low ? 60 : 130; for (let k = 0; k < 3; k++) R.many(G['spray' + k], { kinds: [203, 204], noShadow: 1, vobj: stir, uniforms: leafy }, n, (j, m) => { const p = P[(j * 7 + k * 3) % P.length], s = j * 3 + k + .5, h = 3 + 14 * rnd(s), side = rnd(s + 1) < .5 ? -1 : 1, q = .8 + .7 * rnd(s + 2); Qn.setFromEuler(tilt.set(0, side < 0 ? PI + (rnd(s + 3) - .5) : (rnd(s + 3) - .5), 0)); m.compose(a.set(p[0] + side * 2.6 * q, h, p[1] + .5), Qn, b.set(q, q, q)); if (Math.abs(a.x) < 6 + .3 * -a.z && a.x > -20 && a.z > -30) m.makeScale(0, 0, 0); }); }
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
  const COME = path([[-5.5, 9], [-3.6, 3], [-2.2, -3], [-2.4, -8.5], [-1.3, -13], [-.5, -17.2]]), AWAY = path([[-1.2, -16.4], [-4.2, -13.4], [-10, -10.6], [-19, -9.4], [-30, -8.2], [-39.5, -7.6]]), OUT = path([[.4, -16.8], [1.2, -14], [1.1, -11], [2.0, -7.6], [2.6, -3.5], [3.0, 1]]);
  const HOME = path([[FB.x + 1, FB.z - 2.4], [FB.x + 8, FB.z - 4], [-26, -7.6], [-16, -8.8], [-7, -12], [-2.4, -14.2], [-.8, -17]]);
  const RINGP = path(Array.from({ length: 56 }, (_, i) => { const t = i / 55 * TAU * 2.6, r = 5.3 + .55 * Math.sin(i * 1.9) + .3 * Math.sin(i * .7); return [FB.x + Math.sin(t) * r * 1.12, FB.z - Math.cos(t) * r * .86]; }));
  // ---- what happens
  let st = 0, q = 0, dye = 0, blank = 0, mist = 0, dusk = 0, sharp = 0, open = 0, fall = 0, thick = 0, lit = 0, gap = 0, vel = 0, place_ = 0, zoom = 1, tilt = 0, lookX = 0, lookY = 0, cover = 0, held = 0, settle = 0, slip = 0, breeze = 0, seen = 0, said = {}, petal = 0, kit = { x: 0, z: 0, d: 0, w: 0 }, play = 0, wasAt = 0;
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
  const spot = (x, y, d, o) => o.set(x * face.value.x * 2, y * face.value.y * 2, .5).unproject(C.cam).sub(C.cam.position).normalize().multiplyScalar(d).add(C.cam.position), clear = () => (st === 1 || st === 10) && sharp > .9 && dye > .9;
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
    { on: () => st < 11 && flower.visible && (place_ < .02 || place_ > .98), p: flower.position, r: () => flower.scale.x * 1.05, f() { ate = 1; if (fold < 1.3) return; fold = 0; NOTES.forEach((m, i) => { const s = C.sound; if (!s?.on || !s.c) return; const t = s.c.currentTime + .16 + i * .075, f = 440 * Math.pow(2, (m - 69) / 12); s.tone(f, t, 1.6, .022, 'sine', s.band, .01, 1.5); }); } },
    // the one that isn't there. If you do catch it, it turns round and goes the other way
    { on: () => st === 4 && q > 3 && lit > .5, p: () => bulb(gap), r: () => .62, f() { ate = 1; if (stay > 0) return; stay = .55; way = -way; bell(way > 0 ? 86 : 81, .05, 2.4); C.voice.once('nearly', "Nearly.", '', 2.2, true); } },
    ...Array.from({ length: 12 }, (_, i) => ({ on: () => st === 4 && lit > .5, p: () => bulb(i), r: () => .62, f() { ate = 1; dark[i] = 0; bell(NOTES[i], .05, 2.6); } })),
    ...[-1, 1].map((sd, i) => ({ on: clear, p: () => spot(sd * .455, .355, 7, a), r: .34, f() { ate = 1; shut(i); if (dozing()) chuff(.02); else bell(86, .02, .6); } })),
    ...[-1, 1].map((sd, i) => ({ on: clear, p: () => spot(sd * .88, 1.04, 7, a), r: .40, f() { ate = 1; ears[i] = 0; rustle(.03); } })),
    { on: clear, p: () => spot(2.24, .25, 7, a), r: 1.0, last: 1, f() { ate = 1; if (tail > 1.2) tail = 0; C.sound.whoosh(.5); } },
    ...[...STRIPES.map(([n, d, L]) => { let x = n[0], y = n[1]; for (const [t] of L) { x += t[0]; y += t[1]; } const k = L.length + 1; return [x / k, y / k, d, .42]; }), ...WILD.map(([x, y, d, ang, , l]) => [x + Math.cos(ang) * l * .5, y + Math.sin(ang) * l * .5, d, l * .55])].map(([x, y, d, r]) => { const p = place(x, y, d).add(EYE); return { on: () => place_ < .3 && !clear(), p, r: r * U0 * d / D0, last: 1, f() { ate = 1; shiver(p); } }; }),
  ], live = [];
  const bulb = i => { const n = i * TAU / 12, m = Math.min(1, C.cam.aspect), r = ring.value.z * m * 2; return a.set(Math.sin(n) * r / C.cam.aspect, Math.cos(n) * r, .5).unproject(C.cam).sub(C.cam.position).normalize().multiplyScalar(7).add(C.cam.position); };
  function poke(h) {
    const X = h.x * .5 / face.value.x, Y = h.y * .5 / face.value.y, it = onIt(X, Y), low = !h.sky && h.p.y < land(h.p.x, h.p.z) + .6;
    if ((st === 1 || st === 10) && it) { ate = 1; if (sharp < .9) { if (peep > 1.2) peep = 0; } else if (lids[0] > 1.2 && lids[1] > 1.2) { lids[0] = lids[1] = 0; slow[0] = slow[1] = 1; if (dozing()) ears[X < 0 ? 0 : 1] = 0; chuff(.045); } } // a slow blink. It's what they do when they like you
    else if (st === 2 && it) { shiver(place(0, .3, 13).add(EYE), 1.6, .006); chuff(.05); } // it was sitting there all right
    else if ((st === 0 || st === 2 || st === 3 || st === 9) && low) { ate = 1; pat(h.p, st === 2 ? PI : 0); }
    else if (st === 6 && q > .4) { const l = Math.min(40, h.p.distanceTo(h.o)); if (!kit.w) kit = { x: FB.x + 5, z: FB.z + 3, d: 0, w: 1 }; b.copy(h.o).addScaledVector(h.d, h.d.y < -.02 ? Math.min(40, (h.o.y - .2) / -h.d.y) : l); if (leap.t < .6) { leap.next = 1; leap.nx = b.x; leap.nz = b.z; } else jump(b.x, b.z); }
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
  return {
    own: true, show: 1e9, stage: () => st, touch: () => { live.length = 0; for (const t of aims) if (t.on()) live.push(t); return live; }, poke,
    enter() {
      ate = shk = gust = jolt = bald = stay = 0; way = 1; fold = peep = tail = shk = leap.t = 99; leap.next = 0; lids.fill(99); slow.fill(0); ears.fill(99); dark.fill(99); lamp.value.fill(1); tug.value.w = 0; eye.value.set(0, 0, 0, 0); ear.value.set(0, 0, 0, 0); shake.value.set(0, 0, 0, 0); for (let i = 0; i < NC; i++) { bits[i].t = 99; clods.setMatrixAt(i, M.makeScale(0, 0, 0)); } clods.instanceMatrix.needsUpdate = true;
      sheet.value = asleep; life.value = 0; st = 0; q = 0; dye = blank = mist = dusk = sharp = open = fall = thick = lit = gap = vel = place_ = tilt = lookX = lookY = settle = slip = cover = held = play = petal = 0; zoom = 1; said = {}; kit.w = walk.w = walk.o = 0; wipe(); go_(COME, 13);
      U.uAmb.value = 1; U.uAmbC.value.set(1, 1, 1); u.uWob.value = 1.2; u.uBold.value = 1.5; U.uExp.value = 2;
    },
    step(dt, hero, t, s) {
      q += dt; U.uBoil.value = 0; const tap = s.tap && !ate && !(st === 2 && held > .25), calm = C.calm;
      held = s.held ? held + dt : 0; const px = s.auto > .5 ? 0 : clamp(s.px, -1, 1), py = s.auto > .5 ? 0 : clamp(s.py, -1, 1);
      let free = 0, wantDye = 0;
      if (st === 0) { // following somebody's tracks into the bamboo
        if (dozy && t < 1) C.voice.first = ["You know about the flower."]; free = 1; place_ = 0; stride(dt * 3.1, 0); open = .10 * ss(2, 5, q); if (q > 7.2 || (tap && q > 2)) next();
      } else if (st === 1 || st === 10) { // look at the flower. The colours are all wrong
        wantDye = 1; sharp = st === 1 ? .16 * ss(1.5, 6, q) + .84 * ss(6.2, 11, q) : ss(.6, 3, q); open = .10 + .90 * clamp((q - 1.2) / (HOLD - 1.8)); petals((open - .1) / .9); if (q > HOLD || (tap && q > 6)) { chuff(.05); if (st === 10) { wipe(); walk.c = null; } next(); }
      } else if (st === 2) { // and now there's no colour at all
        open = 1; if (held > .25) { wantDye = 1; q = Math.min(q, 6); } if (q > 3.8) say('sit', "And now it's sitting on these words.", 4.6); if (q > 10.4) say('pic', dozy ? "Shh. It's asleep." : "Take a picture of it, if you like.", 4.4); free = ss(8, 11, q) * (held ? 0 : .5); if (q > 16.4 || (tap && q > 1.5)) { next(); go_(AWAY); }
      } else if (st === 3) { // it's gone. You can see which way
        free = .6; stride(dt * 6.2, 0); open = 1 - .92 * ss(.2, 2.2, q); place_ = ss(1.6, 8.2, q); if (q > 5.2) say('again', "Look at the flower again.", 3.4); if (q > 8.4) { next(); wipe(); walk.c = null; petal = 0; }
      } else if (st === 4) { // twelve lights, and one that isn't there
        place_ = 1; mist = toward(mist, 1, 1.6, dt); lit = toward(lit, q > 1.4 ? 1 : 0, 1.6, dt); if (stay > 0) stay -= dt; else if (q > 3) gap = (gap + way * dt * (calm ? 5 : 8) + 12) % 12; else gap = 0; open = .08 + .92 * clamp((q - 2) / 17); petals((open - .08) / .92); if (q > 20 || (tap && q > 8)) next();
      } else if (st === 5) { lit = toward(lit, 0, .3, dt); open = 1; if (q > 4.6) { next(); go_(RINGP, 400); } } else if (st === 6) { // it saw it too
        lit = 0; mist = toward(mist, 0, 1.8, dt); dusk = toward(dusk, .55, 5, dt); if (q > 1 && s.auto < .5 && (s.tap || s.held || Math.abs(px - wasAt) > .002)) play = q; wasAt = px;
        if (q > 1.8) { const on = s.auto < .5; if (!kit.w) { kit = { x: FB.x + 5, z: FB.z + 3, d: 0, w: 1 }; } if (on) { a.set(px, py, .5).unproject(C.cam).sub(C.cam.position); const k = a.y < -.02 ? Math.min(40, -(C.cam.position.y - .2) / a.y) : 40; b.copy(C.cam.position).addScaledVector(a, k); } else b.set(FB.x + 6.5 * Math.sin(q * .8 + 1.2), 0, FB.z + 4 * Math.cos(q * 1.1)); const dx = b.x - kit.x, dz = b.z - kit.z, l = Math.hypot(dx, dz); if (l > 1.1 && leap.t > .6) { const v = Math.min(l - .8, (on ? 9 : 4.5) * dt); kit.x += dx / l * v; kit.z += dz / l * v; kit.d += v; if (kit.d > GAP) { kit.d = 0; step1(kit.x, kit.z, Math.atan2(-dx, -dz)); } } }
        if (q > (play > q - 1.4 && q < 15 ? 99 : 6.4) || q > 15) { kit.w = 0; next(); if (calm) { st = 9; } }
      } else if (st === 7) { // snow. It comes down for a while
        dusk = toward(dusk, 1, 3, dt); thick = toward(thick, 1, 2, dt); vel = toward(vel, 1, 1.5, dt); cover = clamp((q - 3) / 9); settle = ss(4, 16.5, q); open = 1 - .15 * ss(0, 14, q); if (q > 17 || (tap && q > 7)) next();
      } else if (st === 8) { // and then it doesn't
        vel = toward(vel, 0, .35, dt); if (q > 2.4) say('stop', "It's stopped snowing.", 3.4); if (q > 8.6) next();
      } else if (st === 9) { if (!walk.w) { walk.w = 1; sheet.value = awake; wipe(); cover = 0; go_(HOME); } stride(dt * 6.4, 0); free = .5; slip = q * q * .55; if (q < .1) say('last', "One more time. When it goes white, look at the wall.", 5.6); vel = toward(vel, .5, 1, dt); thick = toward(thick, 0, 2.2, dt); dusk = toward(dusk, 0, 4, dt); place_ = 1 - ss(.4, 6, q); open = toward(open, .10, 3, dt); if (q > 7) { walk.w = 0; petal = 0; next(); } } else if (st === 11) { // nothing left
        open = 1; blank = toward(blank, 1, .4, dt); if (q > 3.4 && !walk.o) { walk.o = 1; go_(OUT); } if (walk.o) stride(dt * 3, 0); tilt = ss(2.4, 8, q); if (q > 5.4 && walk.o === 1) { walk.o = 2; chuff(.05); } if (q > 11 || (tap && q > 3)) { walk.o = 0; C.go(null, { x: .5, y: .5 }); st = 12; q = 0; }
      } else if (st === 12 && q > 5) { q = 0; C.go(null, { x: .5, y: .5 }); }
      if (st < 12) { dye = toward(dye, wantDye, wantDye ? (st === 2 ? .5 : 2) : .38, dt); }
      if (st !== 11 && st !== 12) blank = 0; zoom = mixn(1, Math.min(1.3, Math.max(1.08, .45 * C.cam.aspect / Math.min(.29, .37 * C.cam.aspect))), st >= 9 ? ss(1, 7, st > 9 ? 9 : q) : 0) * (st >= 11 ? 1 - .25 * tilt : 1);
      life.value = (st === 2 && !wantDye) || st === 11 ? .075 * (.5 - .5 * Math.cos(Math.max(0, q - 1) * TAU / 3.8)) * ss(1, 2, q) : 0;
      settleDown(dt); fall += vel * dt * .25; const k = 1 - Math.exp(-dt * 2.2); lookX += (px * free - lookX) * k * back(); lookY += (py * free - lookY) * k * back();
      for (let i = 0; i < NP; i++) if (paw[i].t >= 0 && paw[i].t < .3) { paw[i].t += dt; put(i); }
      U.uRoomT.value.set(open * (fold > 1.5 ? 1 : 1 - there(fold, .12, .03, 1.3)), calm ? 0 : t * 1.1, 0, 0); U.uRoomU.value.x = cover; U.uRoomU.value.y = breeze = toward(breeze, calm || wantDye || st > 9 || st === 7 || st === 8 || (st === 0 && q > 5) || (st === 2 && q < 9) ? 0 : 1, 1.6, dt);
      face.value.z = peep > 1.5 ? sharp : Math.max(sharp, .95 * there(peep, .10, .45, .6)); face.value.w = dye * dye * (3 - 2 * dye); air.value.set(mist * mist * (3 - 2 * mist), dusk, blank * blank * (3 - 2 * blank), .042); ring.value.x = lit; ring.value.y = gap; snow.value.set(thick, fall, settle * (1 - bald), slip);
      R.light(0, a.set(0, 50, 0), [1, 1, 1], 0, 10, 0);
    },
    view(cam, dt, t) {
      const as = cam.aspect, s = Math.min(.29, .37 * as), tan = .1 / s; cam.up.copy(UP);
      const inn = ss(0, 6.6, st === 0 ? q : 99), w = place_, h = w * w * (3 - 2 * w);
      // from the tracks, up to the flower
      a.set(mixn(3.4, 0, inn), mixn(8.2, CY, inn), mixn(13, 0, inn)); b.set(mixn(-1.6, 0, ss(0, 5.4, st === 0 ? q : 99)), mixn(-1.2, CY, ss(.3, 6.2, st === 0 ? q : 99)), mixn(-3, -14, inn));
      if (h > 0) { const arc = Math.sin(h * PI); a.lerp(EYEB, h); a.y += 1.6 * arc; a.z += 5 * arc; b.lerp(FB, h); b.y -= 1.2 * arc; }
      if (st >= 11) { b.y -= 2.6 * tilt; }
      a.x += lookX * 1.5; a.y += lookY * .5; cam.position.copy(a); cam.lookAt(b); cam.fov = 2 * Math.atan(tan / zoom) * 180 / PI;
      face.value.x = s * zoom / as; face.value.y = s * zoom;
      // one flower, wherever you're looking
      const at = h > .5 ? FB : FA, d = h > .5 ? EYEB.distanceTo(FB) : 8, r = .30 * U0 * d / D0 * (h > .5 ? 1 : 1), hid = h > .02 && h < .98 ? 1 - Math.sin(clamp((h < .5 ? h : 1 - h) * 6) * PI / 2) : 1; flower.position.copy(at); flower.quaternion.copy(cam.quaternion); flower.scale.setScalar(Math.max(.001, r * hid)); flower.visible = stem.visible = hid > .02; stem.position.copy(at); stem.position.z -= .05; const sc = d / 8 * hid; stem.scale.set(sc, sc, sc);
    },
  };
}
