// Leonardo thought the earth was built like a body, with rivers for blood and rocks for bones.
// Here it is. You go in by a vein and nothing ever stops branching.
import * as THREE from '../lib/three.module.js';
import { Build, V, rnd, curve, geometry } from '../build.js';
export const info = { lights: 3 };
export const print = [0x14060a, 0x4a0f16, 0x9c2a22, 0xe08a5a, 0xffe6c0];
export const band = { bpm: 50, lute: .7, organ: .5, sparse: .7, wet: .8 };
export const says = [["All the branches of a tree at every stage of its height when put together are equal in thickness to the trunk.", 'Leonardo'], ["It never once stopped while you were away."]];

const TAU = Math.PI * 2, PI = Math.PI;
const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---- the course: how far along you are, in the same units as everything else
const VEIN = 170, OPEN = 300, PLAIN = 430, ROOT = 700, LEN = 1024, FORKS = [58, 122, 350];
const openAt = d => sst(VEIN - 6, OPEN, d) * .55 + .45 * clamp((d - VEIN + 6) / (OPEN - VEIN + 6));
const gap = d => mix(8.5, 25, sst(VEIN, OPEN - 20, d));

// ---- shaders
const PATH = `uniform highp sampler2D uPath;
vec4 pth(float d,float r){float x=clamp(d+40.,0.,1022.);float i=floor(x);return mix(texelFetch(uPath,ivec2(int(i),int(r+.5)),0),texelFetch(uPath,ivec2(int(i)+1,int(r+.5)),0),x-i);}
float pulse(float c){vec4 q=(c-uRoomT)/vec4(9.);q=exp(-q*q);return min(1.,q.x+q.y+q.z+q.w);}
`;
const WALL = PATH + `
// a pipe that unrolls into a country. a runs from one side to the other, d along
vec3 wall(float a,float d0,float row,out vec3 tag){vec4 P=pth(d0,0.);float o=P.w,ps=P.z,br=uRoomU.x;
  float Th=3.14159*pow(1.-o,1.25)*(1.+.035*br*smoothstep(.05,.3,o)),Lh=mix(34.6,190.,pow(o,1.6));float k=max(Th/Lh,1e-4),l=a*Lh,al=abs(l);
  float d=d0+al*.30*smoothstep(.0,.5,o)*(1.-.35*al/Lh);float id=floor(ps),t=ps-id-.5;
  vec2 q=vec2(sin(k*l)/k,(1.-cos(k*l))/k-7.5),N=vec2(-sin(k*l),cos(k*l));
  float bone=smoothstep(.02,.22,o),hill=smoothstep(.62,.98,o);
  float w=mix(mix(.17,.115,bone),.24,hill);float n1=vn(vec2(id*3.7+9.,l*.03+20.));
  float hh=(15.+7.*n1)*smoothstep(15.,58.,al)*(1.-smoothstep(105.,190.,al))*(1.+.22*sin(uTime*.55-al*.02))*(1.-smoothstep(${PLAIN - 30}.,${PLAIN + 90}.,d));
  float amp=mix(mix(1.15+.5*n1,2.1*(1.-.55*abs(a)),bone),hh,hill);float r=exp(-t*t/(w*w));
  float pu=pulse(d0);q+=N*(amp*r-pu*1.1*(1.-bone));
  q+=N*(vn(vec2(d0*.35,l*.22))-.5)*mix(.7,mix(.3,1.6,hill),bone);
  q.y+=mix(0.,7.9*smoothstep(7.,17.,al),smoothstep(.3,.9,o));
  tag=vec3(l,ps,o);return vec3(pth(d,row).x+q.x,q.y,-d);}
`;
export const surf = {
  110: `float o=vO.z,l=vO.x,t=abs(fract(vO.y)-.5),a=abs(vUv.x),d=vUv.y;
    float gone=smoothstep(.03,.2,o)*(1.-smoothstep(.55,.8,o));float edge_=mix(.52,.17+.03*vn(vec2(l*.4,vO.y*3.)),smoothstep(.24,.44,a))*1.;float th=mix(.52,edge_,gone);if(t>th)discard;
    vec2 ax=vec2(0.);for(int r=1;r<3;r++){float x_=clamp(d+40.,0.,1022.);float X1=texelFetch(uPage,ivec2(int(x_),r),0).x,X0=texelFetch(uPage,ivec2(int(x_),int(uTile.x+.5)==r?0:r),0).x;float da=length(vec2(vP.x-X0,vP.y-3.5));if(o<.05&&da<10.1&&abs(X0-X1)+uTile.x*9.>.02&&uTile.y<d)discard;}
    float v_=1.-smoothstep(.02,.5,o);
    alb=mix(.93,.80,v_);pig=mix(vec3(1.,.93,.80),vec3(.95,.34,.26),v_);pa=mix(.25,.8,v_);hp=vec3(l,0.,0.);hd=vec3(1.,0.,0.);sp=5.4;hs=mix(.8,.9,v_);
    float ve=abs(vn(vec2(l*.32,d*.16))*.6+vn(vec2(l*.9,d*.5))*.4-.5);ink=line(ve,.010)*.6*v_;ink=max(ink,line(abs(th-.012-t),.006)*step(.02,gone)*step(.24,a)*.9);`,
  111: `float bl=1.-smoothstep(190.,330.,vUv.y);float l=vO.x,w=vO.y;float c=vUv.y-uTime*5.;float q=l*.62+2.2*vn(vec2(l*.13+3.,c*.045))+1.1*vn(vec2(l*.4,c*.11+7.))+.35*vn(vec2(l*1.1,c*.3));float f=abs(fract(q)-.5);
    ink=line(f,.07)*(.35+.5*vn(vec2(l*.3,c*.08+40.)));float gl=smoothstep(.62,.75,vn(vec2(l*.5+9.,c*.16)));ink=mix(ink,-.8*line(f,.05),gl*.8);alb=mix(.62,.50,bl);pig=mix(vec3(.55,.70,.74),vec3(.90,.10,.07),bl);pa=mix(.7,.95,bl);hs=.35;hp=vec3(l,0.,0.);hd=vec3(1.,0.,0.);spec=.5;`,
  112: `alb=.86;pig=vec3(.93,.10,.07);pa=.95;hs=.7;sp=4.;hp=vO*3.;wrapL=.35;emis=.02;`,
  // rivers, boughs, windpipes
  113: `float c=vUv.x,r=vK.w;if(c>uRoomU.y*(1.+.12*vn(vec2(vP.x*.3,vP.z*.3))))discard;float m=uRoomU.z;hp=vec3(c,0.,0.);hd=vec3(1.,0.,0.);
    if(uTile.x<.5){float g=vn(vec2(uv.y*(6.+r*5.),c*.35));float w_=vn(vec2(vP.x*.5+vP.z*.13,vP.z*.06-uTime*.5));alb=mix(.30+.45*smoothstep(.62,.7,w_),.62-.22*g,m);pig=mix(vec3(.42,.52,.60),vec3(.80,.66,.52),m);pa=.75;ink=m*line(abs(fract(g*3.)-.5),.09)*.7*step(.45,r);hs=m;}
    else{if(abs(vO.x)<4.2&&vO.y>37.)discard;alb=.95;pig=vec3(1.,.80,.66);pa=.6;float rg=abs(fract(c*.42)-.5);ink=line(rg,.10)*.75*smoothstep(1.0,2.0,r);hs=.8;emis=.04;}
    float pu=0.;{vec4 q=(c+700.-uRoomT)/vec4(9.);q=exp(-q*q);pu=min(1.,q.x+q.y+q.z+q.w);}pig=mix(pig,vec3(.95,.10,.06),pu);pa=mix(pa,1.,pu);alb=mix(alb,.95,pu*.8);emis+=.3*pu;`,
  // little bags of breath
  114: `vec3 q=vO*2.1+idv*3.;vec3 i_=floor(q);float bd=9.;vec3 bn=vec3(0.);for(int k=0;k<27;k++){vec3 g=vec3(float(k%3)-1.,float((k/3)%3)-1.,float(k/9)-1.);vec3 o=vec3(h31(i_+g),h31(i_+g+7.1),h31(i_+g+13.7));vec3 d=q-(i_+g+.15+.7*o);float e=dot(d,d);if(e<bd){bd=e;bn=d;}}
    n=normalize(n+bn*.9);alb=.86-.30*smoothstep(.25,.62,sqrt(bd));ink=line(abs(sqrt(bd)-.60),.035)*.7;pig=mix(vec3(.93,.22,.20),vec3(1.,.55,.45),h11(idv));pa=.95;wrapL=.35;hs=.7;hp=vP;sp=4.6;emis=.03+.25*uBeat*h11(idv+3.);`,
  115: `float y=-vP.y;alb=0.;hs=0.;lift=mix(.30,.10,smoothstep(0.,120.,y))+.05*(fbm(vec2(atan(vP.x,vP.z)*3.,y*.01))-.5);pig=vec3(.80,.12,.14);pa=1.;lineS=.8;`,
  // the water, seen from underneath, closing over your head
  116: `if(gl_FrontFacing==(uCam.y>0.)&&false)discard;vec3 e=vP-uCam;float el=atan(e.y,length(e.xz));float an=atan(e.x,-e.z);if(uCam.y>0.||el>uRoomU.w*(1.+.10*vn(vec2(an*9.,uTime*.4)))+.02*vn(vec2(an*40.,uTime)))discard;alb=0.;lift=.13;pig=vec3(.75,.14,.16);pa=1.;hs=0.;lineS=1.;float r=length(vP.xz);ink=-line(abs(fract(r*.06+vn(vP.xz*.05+uTime*.2)*1.5)-.5),.05)*.5*step(.5,vn(vP.xz*.09))*smoothstep(400.,60.,r);`,
  // him. uMorph: how open the ribs stand, how far he's been drawn, how much he is still a country
  117: `float x_=vO.x,y_=vO.y,ad=abs(x_);bool bed=vK.w>.5;float rv=length(vO.xy-vec2(0.,-4.))+26.*(fbm(vO.xy*.045+3.)-.5);if(rv>uMorph.y)discard;
    float ph=(y_+.34*ad+.0024*x_*x_)/11.6,rb=.5+.5*cos(ph*6.28318);rb=max(rb,exp(-x_*x_/40.)*1.2);float ms=smoothstep(56.,50.,ad)*smoothstep(-74.,-62.,y_)*smoothstep(52.,42.,y_)*step(0.,vO.z)*(bed?0.:1.);float ga=uMorph.x*1.02*ms;if(rb<ga)discard;
    float ln_=uMorph.z;alb=bed?.97:.93;pig=mix(vec3(1.,.93,.82),vec3(1.,.90,.74),ln_);pa=.3;hp=vO;hd=bed?normalize(vec3(.75,.30,.5)):normalize(vec3(.42,.86,.28));sp=bed?6.4:5.;hs=bed?.75:.9;wrapL=.06;ink=line(abs(rb-ga-.03),.012)*step(.03,ga)*.8;
    if(bed){float far=smoothstep(120.,215.,ad+max(0.,-y_-300.)*1.2+30.*(vn(vO.xy*.03)-.5));alb=mix(alb,1.,far);lift=.6*far;hs*=1.-far;ink*=1.-far;lineS=1.-far;pa*=1.-far;}
    else{float st=vn(vec2(dot(vO.xy,vec2(.3,.9))*.55,dot(vO.xy,vec2(-.9,.3))*.05));ink=max(ink,line(abs(fract(st*4.)-.5),.03)*.3*ln_);}`,
  // hair, his rivers, and the eye
  118: `float rv=length(vO.xy-vec2(0.,-4.))+26.*(fbm(vO.xy*.045+3.)-.5);if(rv>uMorph.y)discard;int m_=int(vK.z+.5);
    if(m_==0){alb=.42+.5*vK.w;pig=mix(vec3(.72,.46,.26),vec3(1.,.78,.46),vK.w);pa=.75;hs=.45;hp=vec3(uv.x,0.,0.);hd=vec3(1.,0.,0.);sp=7.;lineS=.75;wrapL=.3;}
    else if(m_==1){float r=vK.w,c=uv.x*.5;alb=.62;pig=mix(vec3(.70,.24,.18),vec3(.44,.60,.68),uMorph.z);pa=.85;hs=.35;lineS=.8;float q=uv.y*9.+1.6*vn(vec2(uv.x*.10-uTime*1.2,uv.y*4.));ink=line(abs(fract(q)-.5),.06)*.6*smoothstep(1.2,2.2,r)*uMorph.z;vec4 e=(c+700.-uRoomT)/vec4(11.);e=exp(-e*e);float pu=min(1.,e.x+e.y+e.z+e.w);pig=mix(pig,vec3(1.,.10,.05),pu);pa=mix(pa,1.,pu);emis+=.45*pu;}
    else{float u=-14.6+uv.x*14.4,v=39.6+uv.y*9.4;float lo=41.+.17*abs(u+6.2)+.10*max(0.,-u-10.),hi=mix(lo,47.4-.05*(u+6.)*(u+6.)-.25*max(0.,-u-9.),uMorph.w);if(v<lo||v>hi||u>-1.6-.2*abs(v-44.)||uMorph.w<.01)discard;float ir=length(vec2((u+4.1)/2.3,(v-44.2)/3.5));alb=.97;ink=0.;hs=.3;pig=vec3(1.,.97,.9);pa=.2;lineS=.7;
      if(ir<1.){alb=.5+.3*smoothstep(.45,.95,ir);pig=vec3(.45,.60,.62);pa=.8;float an=atan(v-44.2,(u+4.1)*1.5);ink=line(abs(fract(an*4.5)-.5),.12)*.5*step(.5,ir);}ink=max(ink,line(abs(ir-1.),.08));if(ir<.47){alb=.0;ink=1.;}if(length(vec2(u+3.4,v-45.7))<.55){alb=1.;ink=0.;lift=.6;}ink=max(ink,smoothstep(1.3,.3,hi-v)*.6);}`,
  119: `if(vK.w>.5){float rv=length(vO.xy-vec2(0.,-4.))+26.*(fbm(vO.xy*.045+3.)-.5)+18.*(vn(vO.xy*.12)-.5);if(rv>uMorph.y*1.05)discard;float ln_=uMorph.z;float st=fbm(vO.xy*.03);alb=1.-.10*st*ln_;lift=.18*(1.-ln_);pig=vec3(1.,.94,.82);pa=.25;hp=vO;hd=normalize(vec3(.6,.7,.3));hs=.8;sp=6.5;lineS=0.;ink=line(abs(fract(vn(vec2(dot(vO.xy,vec2(.8,.6))*.14+st*5.,dot(vO.xy,vec2(-.6,.8))*.02))*4.)-.5),.03)*.35*ln_;vec2 q=(vO.xy-vec2(-345.,-150.))/vec2(690.,345.);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)ink=max(ink,smoothstep(.10,.55,textureLod(uWords,q,max(0.,log2(length(dFdx(q))*2048.)-.7)).r)*.95*(1.-ln_));}else{
    if(length(vP.xz-uTile)+16.*(fbm(vP.xz*.05+uTime*.02)-.5)*smoothstep(0.,40.,uGlow)<uGlow)discard;float st=fbm(vP.xz*.02);float bl=uRoomU.z;alb=mix(.95-.10*st,1.,bl);lift=.25*bl;hp=vP;hs=.6*(1.-bl);sp=7.;hd=normalize(vec3(.7,.2,.6));pig=vec3(1.,.93,.80);pa=.25;lineS=step(.5,uGlow);float rp=vn(vec2(dot(vP.xz,vec2(.8,.6))*.2+st*6.,dot(vP.xz,vec2(-.6,.8))*.02));ink=line(abs(fract(rp*4.)-.5),.03)*.35*(1.-bl)*step(.5,vn(vP.xz*.03));}`,
};
// what the shadows need to know
export const cut = {
  110: `float o=vO.z,l=vO.x,t=abs(fract(vO.y)-.5),a=abs(vUv.x);float gone=smoothstep(.03,.2,o)*(1.-smoothstep(.55,.8,o));if(t>mix(.52,mix(.52,.17,smoothstep(.24,.44,a)),gone))discard;`,
  113: `if(vUv.x>uRoomU.y)discard;`,
  117: `float x_=vO.x,y_=vO.y,ad=abs(x_);if(length(vO.xy)>uMorph.y)discard;float rb=.5+.5*cos((y_+.34*ad+.0024*x_*x_)/11.6*6.28318);if(vK.w<.5&&max(rb,exp(-x_*x_/40.)*1.2)<uMorph.x*smoothstep(56.,50.,ad)*smoothstep(-74.,-62.,y_)*smoothstep(52.,42.,y_))discard;`,
  118: `if(length(vO.xy)>uMorph.y)discard;`, 119: `discard;`,
};

// ---- the sleeper. Measured from the middle of the chest, head up the page, z toward you
const lerpT = (T, y) => { let i = 0; while (i < T.length - 2 && y < T[i + 1][0]) i++; const a = T[i], b = T[i + 1], f = clamp((y - a[0]) / (b[0] - a[0])), p = T[Math.max(0, i - 1)], n = T[Math.min(T.length - 1, i + 2)], o = []; for (let k = 1; k < a.length; k++) { const m0 = (b[k] - p[k]) / ((b[0] - p[0]) || 1) * (b[0] - a[0]), m1 = (n[k] - a[k]) / ((n[0] - a[0]) || 1) * (b[0] - a[0]), f2 = f * f, f3 = f2 * f; o.push((2 * f3 - 3 * f2 + 1) * a[k] + (f3 - 2 * f2 + f) * m0 + (3 * f2 - 2 * f3) * b[k] + (f3 - f2) * m1); } return o; };
// height, middle, half width, half thickness
const TRUNK = [[92, 8, 18, 16], [74, 5, 20, 17], [62, 3, 23, 19], [53, 1.5, 36, 23], [44, .5, 52, 27], [33, 0, 58, 30], [14, 0, 57.5, 33], [-15, 0, 54, 33], [-48, -1, 48, 30], [-78, -3, 43, 26], [-100, -5, 42.5, 25], [-130, -9, 50, 29], [-160, -13, 58, 34], [-200, -18, 54, 30], [-240, -22, 40, 24]];
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
const hyp = (x, y, z = 0) => Math.sqrt(x * x + y * y + z * z);
const cone = (x, y, z, c) => { const ax = c[0], ay = c[1], az = c[2], r0 = c[3], bx = c[4], by = c[5], bz = c[6], r1 = c[7], dx = bx - ax, dy = by - ay, dz = bz - az, t = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz)); return hyp(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - (r0 + (r1 - r0) * t); };
const egg = (x, y, z, c) => { const u = hyp((x - c[0]) / c[3], (y - c[1]) / c[4], (z - c[2]) / c[5]); return (u - 1) * Math.min(c[3], c[4], c[5]); };
const G_ = (x, w) => Math.exp(-x * x / (w * w));
const TAB = {}; const trunkAt = y => TAB[Math.round(y * 4)] ||= lerpT(TRUNK, Math.round(y * 4) / 4);
function trunk(x, y, z) { const TT = trunkAt(y), cx = TT[0], a = TT[1], b = TT[2], dx = x - cx, ad = Math.abs(dx); if (ad > a + 26 || z > b + 22) return Math.max(ad - a, z - b) * .8; let h = 0; if (z > 0 && ad < a) {
    const spn = sst(66, 48, y) * sst(-150, -120, y); h -= 4.6 * G_(dx, 7) * spn; h += 1.9 * G_(dx, 3.6) * (.5 + .5 * Math.cos(y * TAU / 10.8)) * spn; h += 3.2 * G_(ad - 14, 7.5) * sst(40, 0, y);
    const ph = (y + .34 * ad + .0024 * dx * dx) / 11.6, rb = Math.pow(.5 + .5 * Math.cos(ph * TAU), 1.25); h += 2.7 * (rb - .4) * sst(13, 27, ad) * sst(a * 1.02, a * .86, ad) * sst(-84, -66, y + .2 * ad) * (1 - .72 * sst(-8, 8, y) * sst(66, 52, ad)); }
  const p = ad / a, q = Math.abs(z - h * .5) / (b + h * .5), u = Math.pow(p * p * Math.sqrt(p) + q * q * Math.sqrt(q), .4); return (u - 1) * b * .92; }
// the profile, chin to crown to nape
const FACE = [[-22, -16], [-19, -7], [-14, -3.6], [-7, -3.4], [-1, -1], [1.6, 3.4], [1.5, 8], [-1, 12], [1.2, 14.4], [3.1, 16.6], [1.0, 19.1], [4.3, 21.6], [3.6, 24.3], [3.2, 26.6], [6.8, 27.4], [11.6, 28.6], [13.4, 31.4], [10.6, 36], [6.4, 42], [3.0, 46.8], [3.9, 50.5], [5.4, 54], [4.6, 61], [.4, 69], [-9, 76], [-23, 80], [-39, 79], [-52, 72], [-61, 60], [-63.5, 47], [-59.5, 34], [-52, 24], [-48, 10], [-49, -8], [-52, -26], [-24, -28]];
const HS = Math.sin(.2), HC = Math.cos(.2), HX = 40, HY = 75; const toHead = (x, y) => [(x - HX) * HC - (y - HY) * HS, (x - HX) * HS + (y - HY) * HC], fromHead = (u, v, z = 0) => V(HX + u * HC + v * HS, HY - u * HS + v * HC, z);
let FD = null; const FW = 220, FH = 250, FS = .5, FX = -78, FY = -34; // the distance to the profile, worked out once
function faceMap() { const P = new THREE.CatmullRomCurve3(FACE.map(p => V(p[0], p[1], 0)), true, 'centripetal').getPoints(260); FD = new Float32Array(FW * FH); for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) { const x = FX + i * FS, y = FY + j * FS; let d = 1e9, w = false; for (let k = 0; k < 260; k++) { const a = P[k], b = P[k + 1], ex = b.x - a.x, ey = b.y - a.y, t = clamp(((x - a.x) * ex + (y - a.y) * ey) / (ex * ex + ey * ey || 1)), q = (x - a.x - ex * t) ** 2 + (y - a.y - ey * t) ** 2; if (q < d) d = q; if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) w = !w; } FD[j * FW + i] = (w ? -1 : 1) * Math.sqrt(d); } }
const faceD = (u, v) => { if (!FD) faceMap(); const x = clamp((u - FX) / FS, 0, FW - 1.01), y = clamp((v - FY) / FS, 0, FH - 1.01), i = x | 0, j = y | 0, f = x - i, g = y - j, o = j * FW + i; return (FD[o] * (1 - f) + FD[o + 1] * f) * (1 - g) + (FD[o + FW] * (1 - f) + FD[o + FW + 1] * f) * g; };
function head(x, y, z) { const u = (x - HX) * HC - (y - HY) * HS, v = (x - HX) * HS + (y - HY) * HC, d = faceD(u, v); if (d > 7) return d * .8; const t = clamp(-d / 27); let w = 27 * Math.sqrt(1 - (1 - t) * (1 - t)); if (v < 0) w = Math.min(w, 17 + 10 * sst(-14, 0, v));
  // sockets, lids, cheek, wing of the nose, lips, jaw
  w -= 5.2 * G_(hyp((u + 5.5) / 8.5, (v - 46.5) / 6), 1); w += 3.9 * G_(hyp((u + 6) / 6.3, (v - 44) / 4.4), 1); w += 2.6 * G_(hyp((u + 13) / 11, (v - 34) / 6.5), 1); w -= 2.2 * G_(hyp((u + 15) / 9, (v - 20) / 8), 1); w += 2.8 * G_(hyp((u - 4.6) / 3.2, (v - 30) / 3), 1); w += 1.3 * G_(hyp((u + 1) / 6, (v - 21.6) / 1.7), 1) + 1.4 * G_(hyp((u + 1.5) / 5.5, (v - 16.4) / 1.9), 1) - 1.5 * G_(hyp((u + 3.5) / 6, (v - 19) / .9), 1); w += 1.6 * G_(hyp((u + 3) / 12, (v - 53) / 3), 1);
  const jaw = v - (4 + Math.max(0, -u - 6) * .30 + Math.max(0, -u - 26) * .75); if (u < 0 && u > -40) w += 2.6 * G_(jaw - 3, 5) - 2.4 * G_(jaw + 4, 4) * sst(-40, -30, u);
  return Math.max(Math.abs(z - 7) - w, d) * .8; }
const EAR = [-34, 37]; function ear(x, y, z) { const [u, v] = toHead(x, y), a = u - EAR[0] + (v - EAR[1]) * .22, b = v - EAR[1], r = hyp(a / 6.2, b / 10.5); const rim = hyp((r - .86) * 6.5, z - 34 - 1.5) - 1.9, bowl = Math.max(Math.abs(z - 33) - 1.6, (r - .9) * 6), cup = hyp((hyp((a - .6) / 3.4, (b + 1.4) / 5.2) - .9) * 3.6, z - 34.4) - 1.1; return Math.min(smin(rim, bowl, 1.5), b < 5 ? cup : 9); }
const LIMBS = { r: [[60, 44, 3, 21, 74, 62, 2, 20], [66, 50, 1, 18.5, 122, 112, -6, 12.5], [92, 74, -4, 15, 118, 106, -8, 11.5], [122, 113, -7, 12.5, 100, 141, -7, 12.4], [104, 137, -7, 12.4, 68, 172, -10, 7.6]], l: [[-60, 44, 3, 20, -70, 34, 2, 19], [-66, 40, 0, 18, -91, -44, -5, 12], [-78, 6, -4, 14.5, -88, -36, -6, 11.5], [-91, -45, -6, 12, -95, -76, -5, 12], [-95, -72, -5, 12, -99, -131, -7, 7.4]] };
const SCAP = [-1, 1].flatMap(s => { const w = s < 0 ? 0 : 6; return [[s * 21, 38 + w * .4, 25, 7, s * (33 + w), -10 + w, 27, 6], [s * (33 + w), -10 + w, 27, 6, s * 57, 32, 17, 9], [s * 21, 38 + w * .4, 25, 6.5, s * 60, 45, 20, 8]]; });
// a hand, fingers up the y axis, back toward you. curl closes it, spread opens it
const hand = (M, curl, side, flip = 0) => { const c = [], P = (x, y, z) => V(x * side, y, z * (flip ? -1 : 1)).applyMatrix4(M), seg = (a, r0, b, r1) => { const p = P(...a), q = P(...b); c.push([p.x, p.y, p.z, r0, q.x, q.y, q.z, r1]); }; seg([-3, 0, 0], 7.2, [-8, 25, 1], 6.0); seg([0, 0, 0], 7.4, [-1.5, 28, 1.6], 6.0); seg([3, 0, 0], 7.2, [5, 26.5, 1.4], 5.8); seg([4, 0, 0], 6.6, [10.5, 23, .4], 5.2);
  [[-9, 27, -.16, 13.2, 1], [-2.6, 30, -.04, 15, .9], [4, 29, .07, 14, 1.05], [10.4, 25.5, .2, 11, 1.2]].forEach(([x, y, a, L, k], i) => { let p = [x, y, 1], g = -.25 * curl * k; let r = 4.3 - (i === 3 ? .7 : 0); for (const [m, e] of [[1, .8], [.64, 1.1], [.52, .7]]) { const q = [p[0] + Math.sin(a) * L * m * Math.cos(g), p[1] + Math.cos(a) * L * m * Math.cos(g), p[2] + Math.sin(g) * L * m]; seg(p, r, q, r * .88); p = q; r *= .9; g -= e * curl * k * .8; } });
  let t = [-6, 4, -1]; for (const [q, r] of [[[-15, 13, -4], 5], [[-20.5, 23, -5.5], 4.4], [[-22, 32, -6.5], 3.7]]) { seg(t, r + .7, q, r); t = q; } return c; };
const HANDS = [hand(new THREE.Matrix4().makeTranslation(66, 173.5, -10).multiply(new THREE.Matrix4().makeRotationZ(1.13)), .55, 1), hand(new THREE.Matrix4().makeTranslation(-99.4, -133, -8).multiply(new THREE.Matrix4().makeRotationZ(PI - .06)).multiply(new THREE.Matrix4().makeRotationY(.1)), .95, 1, 1)];
const flesh = {
  body: (x, y, z) => { let f = y < 92 ? trunk(x, y, z) : 99; if (y > -30 && y < 66 && z > 0 && f < 14) { let s = 99; for (const c of SCAP) s = Math.min(s, cone(x, y, z, c)); f = smin(f, s + 12 * sst(46, 62, y), 9); } if (x > 34 ? y > 0 : x < -34) { let a = 99; const L = x > 0 ? LIMBS.r : LIMBS.l; for (let i = 0; i < L.length; i++) a = smin(a, cone(x, y, z, L[i]), i < 2 ? 14 : 7); f = smin(f, a, 7 + 11 * sst(-6, 40, y)); } return f; },
  head: (x, y, z) => { let f = head(x, y, z); if (x < 26 && x > -10 && z > 20) f = smin(f, ear(x, y, z), 1.6); if (y < 92) f = smin(f, trunk(x, y, z), 9); if (x > 40 && y < 100) f = smin(f, smin(cone(x, y, z, LIMBS.r[0]), cone(x, y, z, LIMBS.r[1]), 14), 18); return f; },
  hand0: (x, y, z) => { let f = 99; const H = HANDS[0]; for (let i = 0; i < H.length; i++) f = smin(f, cone(x, y, z, H[i]), i < 4 ? 5 : 1.6); return smin(f, cone(x, y, z, LIMBS.r[4]), 6); },
  hand1: (x, y, z) => { let f = 99; const H = HANDS[1]; for (let i = 0; i < H.length; i++) f = smin(f, cone(x, y, z, H[i]), i < 4 ? 5 : 1.6); return smin(f, cone(x, y, z, LIMBS.l[4]), 6); },
};
const BOX = { body: [-130, 148, -190, 164, -22, 48, 2.6], head: [-32, 68, 56, 164, -6, 44, 1.25], hand0: [0, 78, 160, 226, -24, 8, 1.15], hand1: [-124, -76, -202, -120, -26, 10, 1.15] };
// skin over a solid: one point per crossed cell, only looking where the surface can be
function skin(f, [x0, x1, y0, y1, z0, z1, h], b, kind, keep) {
  const nx = Math.ceil((x1 - x0) / h), ny = Math.ceil((y1 - y0) / h), nz = Math.ceil((z1 - z0) / h), sx = nx + 1, sy = ny + 1, F = new Float32Array(sx * sy * (nz + 1)).fill(NaN), B = 4; const at = (i, j, k) => k * sx * sy + j * sx + i, val = (i, j, k) => { const o = at(i, j, k); if (F[o] !== F[o]) F[o] = f(x0 + i * h, y0 + j * h, z0 + k * h); return F[o]; };
  const id = new Int32Array(F.length).fill(-1); b.as(kind); const n = V(), p = V(); const live = []; for (let K = 0; K < nz; K += B) for (let J = 0; J < ny; J += B) for (let I = 0; I < nx; I += B) { if (Math.abs(f(x0 + (I + B / 2) * h, y0 + (J + B / 2) * h, z0 + (K + B / 2) * h)) > h * B * 1.75) continue; live.push([I, J, K]); }
  for (const [I, J, K] of live) for (let k = K; k < Math.min(nz, K + B); k++) for (let j = J; j < Math.min(ny, J + B); j++) for (let i = I; i < Math.min(nx, I + B); i++) { let m = 0, px = 0, py = 0, pz = 0, c = 0; const v = []; for (let q = 0; q < 8; q++) { const w = val(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2)); v.push(w); if (w < 0) m |= 1 << q; } if (!m || m === 255) continue; for (const [a, d] of EDGE) if ((m >> a & 1) !== (m >> d & 1)) { const t = v[a] / (v[a] - v[d]); px += (a & 1) + ((d & 1) - (a & 1)) * t; py += (a >> 1 & 1) + ((d >> 1 & 1) - (a >> 1 & 1)) * t; pz += (a >> 2) + ((d >> 2) - (a >> 2)) * t; c++; } p.set(x0 + (i + px / c) * h, y0 + (j + py / c) * h, z0 + (k + pz / c) * h); if (keep && !keep(p)) continue;
      const e = h * .35; n.set(f(p.x + e, p.y, p.z) - f(p.x - e, p.y, p.z), f(p.x, p.y + e, p.z) - f(p.x, p.y - e, p.z), f(p.x, p.y, p.z + e) - f(p.x, p.y, p.z - e)).normalize(); id[at(i, j, k)] = b.v(p, n, p.x, p.y); }
  const quad = (a, c, d, e, s) => { const A = id[a], C = id[c], D = id[d], E = id[e]; if (!(A >= 0 && C >= 0 && D >= 0 && E >= 0)) return; s ? b.i.push(A, D, C, A, E, D) : b.i.push(A, C, D, A, D, E); };
  for (const [I, J, K] of live) for (let k = K; k < Math.min(nz, K + B); k++) for (let j = J; j < Math.min(ny, J + B); j++) for (let i = I; i < Math.min(nx, I + B); i++) { const a = val(i, j, k) < 0; if (j && k && (val(i + 1, j, k) < 0) !== a) quad(at(i, j, k), at(i, j - 1, k), at(i, j - 1, k - 1), at(i, j, k - 1), !a); if (i && k && (val(i, j + 1, k) < 0) !== a) quad(at(i, j, k), at(i - 1, j, k), at(i - 1, j, k - 1), at(i, j, k - 1), a); if (i && j && (val(i, j, k + 1) < 0) !== a) quad(at(i, j, k), at(i - 1, j, k), at(i - 1, j - 1, k), at(i, j - 1, k), !a); } return b; }
const EDGE = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];

const KEEP = { body: p => !(p.x > -28 && p.x < 64 && p.y > 60) && !(p.x < 74 && p.y > 162) && !(p.x < -80 && p.y < -124) && !(p.x > -80 && p.y < hem(p.x) - 16), head: p => p.y > 58.5, hand0: p => p.y > 160.8, hand1: p => p.y < -122.5 };
// where the top of him is, straight down from above
const GROUND = -19;
function top(x, y) { const f = x > -28 && x < 64 && y > 60 && y < 162 ? flesh.head : x > 0 && x < 76 && y > 161 ? flesh.hand0 : x < -78 && y < -122 ? flesh.hand1 : flesh.body; let z = 48; for (let i = 0; i < 60 && z > GROUND; i++) { const d = f(x, y, z); if (d < .06) return z; z -= Math.max(.12, d * .8); } return GROUND; }
// the drawn lines of the face: points, width
const PEN = [
  [[[-1.2, 42.9], [-3.6, 41.4], [-7, 40.9], [-10.6, 41.8], [-13.8, 44.2]], .62], [[[-.6, 47.6], [-4.2, 48.9], [-9, 48.3], [-13.8, 46.2]], .3], [[[-2, 39.2], [-6, 38], [-10, 38.6]], .16],
  ...[-2, -3.7, -5.4, -7.1, -8.8, -10.5, -12].map((x, i) => [[[x, 41 + Math.abs(x + 6.2) * .17], [x + 1.0, 39.6 + Math.abs(x + 6) * .1], [x + 2.4, 38.6 + (i % 2) * .4]], .26]),
  ...Array.from({ length: 15 }, (_, i) => { const t = i / 14, x = 3.6 - 19 * t, y = 52.6 + 4.6 * Math.sin(t * 2.3) - 2.2 * t * t; return [[[x, y - .9], [x - 2.4, y + .5 - t], [x - 5, y + .2 - 2 * t]], .34 - .16 * t]; }),
  [[[2.0, 27.6], [.6, 29.2], [.7, 32], [2.8, 34.4], [5, 35]], .36], [[[7.8, 28.6], [6.2, 29.7], [4.6, 29.4], [3.9, 28.4]], .7], [[[2.6, 19.3], [0, 19.7], [-3.4, 18.9], [-7.8, 19.7]], .5], [[[-7.4, 21], [-8.6, 19.8], [-8.2, 18.2]], .3], [[[-.4, 12.6], [-3.2, 12.9], [-5.6, 14]], .26], [[[-10, 27], [-12, 23], [-12.4, 18.5]], .16],
  [[[-5, .6], [-14, 3.4], [-24, 8.4], [-31, 16], [-34, 25]], .24], [[[-37, 22], [-33, 8], [-27, -8]], .26], [[[-22, 43], [-20, 36], [-24, 28]], .14]];
// hair that behaves like water: a stream with eddies in it
const EDDY = [[-66, 118, 1, 15], [-100, 142, -1, 13], [-58, 168, -1, 13], [-112, 100, 1, 12], [-24, 190, 1, 11], [-140, 128, 1, 12], [-88, 184, 1, 12]];
const flowAt = (x, y) => { const [u, v] = toHead(x, y), d = faceD(u, v), inn = sst(-3, 5, -d); let a = -1, b = .16 + .006 * (v - 52);
  if (inn > 0) { const e = 1.5; let gx = faceD(u + e, v) - faceD(u - e, v), gy = faceD(u, v + e) - faceD(u, v - e); const l = hyp(gx, gy) || 1; let tx = -gy / l, ty = gx / l; if (tx > .2 || (Math.abs(tx) <= .2 && u < -40 && ty > 0)) { tx = -tx; ty = -ty; } const k = sst(34, 6, -d) * sst(-60, -46, u) * sst(44, 54, v); tx = mix(-1, tx, k); ty = mix(v < 40 ? .12 : -.20, ty, k); a = mix(a, tx, inn); b = mix(b, ty, inn); }
  for (const [ex, ey, s, r] of EDDY) { const dx = x - ex, dy = y - ey, q = hyp(dx, dy) + 1e-3, g = 1.9 * s * Math.exp(-Math.pow(q / r / 1.35, 2)) * (1 - inn); a += -dy / q * g * Math.min(1, q / 5) - dx / q * Math.abs(g) * .22; b += dx / q * g * Math.min(1, q / 5) - dy / q * Math.abs(g) * .22; } const l = hyp(a, b) || 1; return [a / l, b / l]; };
const HAIRLINE = [[.5, 71], [-6, 66.5], [-12, 60], [-15.5, 54], [-20, 51], [-23.5, 45], [-26, 40]], BACK = [[-41, 47], [-43, 37], [-43, 28], [-46, 16], [-48, 4]];
function hair(low) { const out = [], n = low ? 190 : 380; const R = i => rnd(i * 2.17 + 3), on = (T, t) => { const q = t * (T.length - 1.001), j = q | 0, f = q - j; return [mix(T[j][0], T[j + 1][0], f), mix(T[j][1], T[j + 1][1], f)]; };
  for (let i = 0; i < n; i++) { const k = R(i), a = R(i + 400); let u, v; if (k < .40) [u, v] = on(HAIRLINE, a); else if (k < .54) [u, v] = on(BACK, a); else { u = mix(2, -56, a); let t = 79; while (faceD(u, t) > -1.2 && t > 40) t -= 1; v = mix(t, Math.max(52, t - 34), Math.pow(R(i + 800), 1.5)); if (u > -15 - (66 - v) * .6 && v < 68) v = 68 + 6 * R(i + 801); }
    let p = fromHead(u, v), l = 0, z0 = -99; const pts = [], L = 58 + 125 * Math.pow(R(i + 99), .8), w = R(i + 7) * 9, lay = R(i + 55); while (l < L) { const d = faceD(...toHead(p.x, p.y)); let z = d < 3 ? top(p.x, p.y) + .7 + 2.4 * lay * Math.min(1, l / 14) : GROUND + 1 + 11 * Math.exp(-d / 20) + 2.6 * lay; z0 = z = Math.max(z, z0 - 4); pts.push(V(p.x, p.y, z)); const [A, B] = flowAt(p.x, p.y), wv = .20 * Math.sin(l * .11 + w) * Math.min(1, l / 30), c = Math.cos(wv), s = Math.sin(wv); p = V(p.x + (A * c - B * s) * 3.1, p.y + (A * s + B * c) * 3.1, 0); l += 3.1; }
    if (pts.length > 4) out.push({ pts, r: .36 + .46 * R(i + 12), t: R(i + 31) }); } return out; }
// a blanket, and somebody's legs under it
const HEM = [[230, -30], [100, -74], [44, -92], [0, -103], [-38, -108], [-62, -128], [-96, -176], [-140, -222], [-230, -270]], hem = x => { return lerpT(HEM, clamp(x, -230, 230))[0]; };
const LEGS = [[-14, -150, 47, -16, -196, 50], [-30, -190, 44, -46, -292, 30], [-46, -292, 29, -50, -430, 21], [6, -186, 46, 92, -256, 33], [92, -256, 32, 30, -352, 23], [30, -352, 23, 8, -374, 18]];
const FOLDS = []; { const add = (pts, a, w) => { const p = curve(pts.map(q => V(q[0], q[1], 0)), 9), X = p.map(q => q.x), Y = p.map(q => q.y), r = w * 4; FOLDS.push({ p, a, w, x0: Math.min(...X) - r, x1: Math.max(...X) + r, y0: Math.min(...Y) - r, y1: Math.max(...Y) + r }); }, J = (i, k) => (rnd(i * 3.1 + 7) - .5) * k;
  // dragged across from the knee to the hip
  [[-116, -52], [-150, -58], [-186, -50], [-222, -30], [-254, 4]].forEach(([y, x], i) => add([[86 - i * 3, -240 - i * 9], [60 + J(i, 8), mix(-196, -270, i / 4)], [22 + J(i + 5, 8), mix(-160, -272, i / 4)], [x, y]], [3.4, 5.2, 4.4, 5.4, 4][i], [8, 9, 7, 9, 8][i]));
  // falling off the left side
  for (let i = 0; i < 6; i++) { const t = i / 5; add([[-58 - 4 * t + J(i, 6), -142 - 60 * t], [-84 - 10 * t, -196 - 52 * t + J(i + 9, 8)], [-112 - 14 * t, -262 - 34 * t], [-150 - 26 * t, -330 - 10 * t + J(i + 3, 12)]], 3.6 + 2.4 * rnd(i + 20), 7 + 4 * rnd(i + 5)); }
  // off the knee, and out to the right
  for (let i = 0; i < 5; i++) { const t = i / 4; add([[104, -236 - 12 * t], [134 + J(i, 8), -214 - 44 * t], [170, -192 - 80 * t + J(i + 2, 10)], [222, -168 - 120 * t]], 3.4 + 2.4 * rnd(i + 40), 7 + 4 * rnd(i + 15)); }
  for (let i = 0; i < 4; i++) { const t = i / 3; add([[56 + 34 * t, -98 + 12 * t], [74 + 34 * t, -134 + J(i, 6)], [88 + 34 * t, -180 + 10 * t], [96 + 12 * t, -222]], 3 + 2 * rnd(i), 7 + 3 * rnd(i + 1)); }
  for (let i = 0; i < 5; i++) add([[-26 + i * 12, -262 - i * 14], [-16 + i * 9 + J(i, 6), -314 - i * 8], [-20 + i * 11, -372], [-34 + i * 17, -436]], 3.4 + 2 * rnd(i + 60), 8 + 3 * rnd(i + 61)); }
function cloth(x, y) { let s = 0; for (const [ax, ay, r0, bx, by, r1] of LEGS) { const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)), r = mix(r0, r1, t), d = hyp(x - ax - dx * t, y - ay - dy * t); s += Math.pow(r * Math.exp(-Math.pow(d / (1.34 * r), 2.2)), 2.6); } let h = GROUND + 1.5 + 60 * (1 - Math.exp(-Math.pow(s, 1 / 2.6) / 52)); let f = 0; for (const F of FOLDS) { if (x < F.x0 || x > F.x1 || y < F.y0 || y > F.y1) continue; const { p, a, w } = F; let d = 1e9, at = 0; for (let k = 0; k < 9; k++) { const A = p[k], B = p[k + 1], ex = B.x - A.x, ey = B.y - A.y, t = clamp(((x - A.x) * ex + (y - A.y) * ey) / (ex * ex + ey * ey)), q = hyp(x - A.x - ex * t, y - A.y - ey * t); if (q < d) { d = q; at = (k + t) / 9; } } if (d < w * 4) f = Math.max(f, a * Math.exp(-Math.pow(d / w, 1.5)) * Math.sin(PI * Math.min(1, at * .92 + .06))); } h += f; const e = hem(x) - y; { const [cx, a, b] = trunkAt(Math.max(-130, y)), q = Math.abs(x - cx) / (a + 4), k = sst(-150, -112, y); if (q < 1 && k > 0) h = mix(h, Math.max(h, (b + 5) * Math.pow(1 - Math.pow(q, 2.5), .4)), k); } h += 3.4 * Math.exp(-Math.pow((e - 3) / 3.2, 2)) + 1.3 * sst(30, 27, e); return h; }
const hemAt = hem;

// growing toward what it hasn't reached yet. N: the wood so far. A: where it would like to be
function reach(N, A, r_, { step = 1.9, kill = 2.9, cell = 7, far = 34, keep = .55, wild = .45, up = null, turns = 70, flat = 0 }) {
  const H = new Map(), key = p => (Math.floor(p.x / cell) + 64) * 16384 + (Math.floor(p.y / cell) + 64) * 128 + Math.floor(p.z / cell) + 64, put = i => { const k = key(N[i].p); H.has(k) || H.set(k, []); H.get(k).push(i); }; N.forEach((_, i) => put(i));
  const near = (q, R) => { let b = -1, bd = R * R; const X = Math.floor(q.x / cell) + 64, Y = Math.floor(q.y / cell) + 64, Z = Math.floor(q.z / cell) + 64, w = Math.ceil(R / cell), wz = flat ? 0 : w; for (let x = X - w; x <= X + w; x++) for (let y = Y - w; y <= Y + w; y++) for (let z = Z - wz; z <= Z + wz; z++) { const L = H.get(x * 16384 + y * 128 + z); if (L) for (const i of L) { const d = N[i].p.distanceToSquared(q); if (d < bd) { bd = d; b = i; } } } return [b, Math.sqrt(bd)]; };
  let live = A, own = live.map(a => { for (const R of [cell, cell * 3, 60]) { const o = near(a, R); if (o[0] >= 0) return o; } return [-1, 1e9]; }); for (let it = 0; it < turns && live.length; it++) { const pull = new Map(), T = V(); live.forEach((a, i) => { const [n, d] = own[i]; if (n < 0 || d > far) return; T.copy(a).sub(N[n].p).normalize(); pull.has(n) ? pull.get(n).add(T) : pull.set(n, T.clone()); }); const n0 = N.length; for (const [n, v] of pull) { if (N[n].k.length > 3) continue; v.normalize(); const u = N[n].up; if (u >= 0) v.addScaledVector(T.copy(N[n].p).sub(N[u].p).normalize(), keep); if (up) v.add(up(N[n].p)); v.x += (r_() - .5) * wild; v.y += (r_() - .4) * wild; if (!flat) v.z += (r_() - .5) * wild; v.normalize(); N.push({ p: N[n].p.clone().addScaledVector(v, step), up: n, k: [], r: 0 }); N[n].k.push(N.length - 1); } if (N.length === n0) break; for (let i = n0; i < N.length; i++) put(i);
    // only look at new wood close by
    const L2 = [], O2 = [], F = new Map(); for (let i = n0; i < N.length; i++) { const k = key(N[i].p); F.has(k) || F.set(k, []); F.get(k).push(i); } live.forEach((a, i) => { let [n, d] = own[i]; const X = Math.floor(a.x / cell) + 64, Y = Math.floor(a.y / cell) + 64, Z = Math.floor(a.z / cell) + 64, w = Math.min(3, Math.ceil(d / cell)), wz = flat ? 0 : w; for (let x = X - w; x <= X + w; x++) for (let y = Y - w; y <= Y + w; y++) for (let z = Z - wz; z <= Z + wz; z++) { const L = F.get(x * 16384 + y * 128 + z); if (L) for (const f of L) { const e = N[f].p.distanceTo(a); if (e < d) { d = e; n = f; } } } if (d > kill) { L2.push(a); O2.push([n, d]); } }); live = L2; own = O2; } return N; }
const strand = (N, from, pts, step = 2.2) => { let i = from; for (const q of pts) { const a = N[i].p.clone(), n = Math.max(1, Math.round(a.distanceTo(q) / step)); for (let j = 1; j <= n; j++) { N.push({ p: a.clone().lerp(q, j / n), up: i, k: [], r: 0 }); N[i].k.push(N.length - 1); i = N.length - 1; } } return i; };
// put the branches together and you have the trunk again
const swell = (N, tip, e) => { for (let i = N.length - 1; i >= 0; i--) { const n = N[i]; n.r = n.k.length ? Math.pow(n.k.reduce((a, k) => a + Math.pow(N[k].r, e), 0), 1 / e) : tip; } N[0].c = 0; for (let i = 1; i < N.length; i++) N[i].c = N[N[i].up].c + N[i].p.distanceTo(N[N[i].up].p); return N; };
// the rivers he's made of
function veins(low) { let sd = 11; const r_ = () => (sd = (sd * 16807) % 2147483647) / 2147483647, P = (...a) => a.map(q => V(q[0], q[1], 0)), N = [{ p: V(-4, -112, 0), up: -1, k: [], r: 0 }];
  const up = strand(N, 0, P([-2, -60], [0, 0], [0, 44])), at = y => { let b = 0; N.forEach((n, i) => { if (Math.abs(n.p.y - y) < Math.abs(N[b].p.y - y) && Math.abs(n.p.x) < 6) b = i; }); return b; };
  const neck = strand(N, up, P([3, 60], [6, 76], [12, 88])); strand(N, neck, P([16, 97], [15, 106]));
  const r1 = strand(N, up, P([24, 50], [58, 50], [84, 74], [116, 108])); const r2 = strand(N, r1, P([110, 130], [90, 152], [70, 170])); strand(N, r2, P([50, 180], [30, 188])); strand(N, r2, P([54, 172], [38, 174]));
  const l1 = strand(N, up, P([-24, 50], [-60, 44], [-74, 10], [-90, -42])); const l2 = strand(N, l1, P([-94, -80], [-99, -128])); strand(N, l2, P([-100, -160], [-96, -184])); strand(N, l2, P([-90, -146], [-84, -162]));
  // the streams keep to the valleys between the ribs
  for (const s of [-1, 1]) for (let k = -6; k < 3; k++) { const Y = a => (k + .5) * 11.6 - .34 * a - .0024 * a * a, w = 36 + 20 * rnd(k * 3 + s + 20); strand(N, at(Y(4)), P([s * 12, Y(12)], [s * 24, Y(24) + 1.5 * rnd(k)], [s * w, Y(w)])); }
  const A = [], want = low ? 420 : 760; let g = 0; while (A.length < want && g++ < 40000) { const x = -130 + 280 * r_(), y = -190 + 390 * r_(); if (y < hem(x) - 6 || (x > -30 && x < 64 && y > 70 && y < 162)) continue; const z = top(x, y); if (z < GROUND + 9) continue; A.push(V(x, y, 0)); }
  reach(N, A, r_, { step: 2.4, kill: 6.2, cell: 9, far: 46, keep: .9, wild: .5, flat: 1, turns: 60 }); swell(N, low ? .3 : .22, 2.3); for (const n of N) { n.q = V(n.p.x + 1.3 * Math.sin(n.p.y * .26) + .5 * Math.sin(n.p.y * .7), n.p.y + 1.3 * Math.sin(n.p.x * .24) + .5 * Math.sin(n.p.x * .6), 0); n.q.z = Math.max(top(n.q.x, n.q.y), GROUND) + .2 - n.r * .4; } return N; }

// ---- one tree for the delta, the tree and the lung
function grow(low) {
  let sd = 5; const r_ = () => (sd = (sd * 16807) % 2147483647) / 2147483647, N = [{ p: V(0, 0, 0), up: -1, k: [], r: 0 }], fork = strand(N, 0, [V(.9, 8, .3), V(-.6, 17, -.2), V(0, 25, 0)]);
  for (const s of [-1, 1]) { const a = strand(N, fork, [V(s * 6, 31, s * 1.5), V(s * 13, 38, s * 2.5)]), b = strand(N, a, [V(s * 21, 44, -3), V(s * 28, 54, -5)]); strand(N, a, [V(s * 13, 50, 7), V(s * 17, 66, 8)]); strand(N, b, [V(s * 39, 62, 3)]); strand(N, b, [V(s * 27, 72, -7)]); }
  // where the crown is allowed to be: two lobes grown together
  const A = [], want = low ? 1500 : 3000; let g = 0; while (A.length < want && g++ < 90000) { const v = r_(), a = r_() * TAU, rr = Math.pow(r_(), .40), W = 51 * Math.pow(Math.sin((.10 + .83 * v) * PI), .66), x = Math.cos(a) * rr * W, z = Math.sin(a) * rr * W * .60, y = 25 + v * 83 - .0045 * x * x; if (Math.abs(x) < 2.5 + 3 * Math.sin(v * PI) + 9 * Math.pow(v, 5)) continue; A.push(V(x, y, z)); }
  const T = V(); reach(N, A, r_, { step: 1.9, kill: 2.7, keep: .75, wild: .34, up: p => T.set(p.x * .0035, .10, p.z * .0035) });
  // every end gets a spray of twigs
  const n0 = N.length; for (let i = 0; i < n0; i++) if (!N[i].k.length) { const d = N[i].p.clone().sub(N[N[i].up].p).normalize(); for (let j = 0; j < (low ? 2 : 3); j++) { const v = d.clone().add(V(r_() - .5, r_() - .38, r_() - .5).multiplyScalar(1.25)).normalize(); let q = i; for (let e = 0; e < 2; e++) { v.add(V(r_() - .5, r_() - .25, r_() - .5).multiplyScalar(.35)).normalize(); q = strand(N, q, [N[q].p.clone().addScaledVector(v, 1.7 + r_())], 9); } } }
  swell(N, low ? .15 : .11, 2.04); for (const n of N) { const p = n.p, w = Math.min(1, n.c / 20) * 1.15; n.q = V(p.x + w * (Math.sin(p.y * .16 + p.z * .13) + .4 * Math.sin(p.y * .37 + p.x * .31)), p.y + w * .5 * Math.sin(p.x * .24 + p.z * .3), p.z + w * (Math.cos(p.y * .15 + p.x * .12) + .4 * Math.sin(p.x * .33 + p.y * .3))); } return N;
}
// clothe the bones of it in tubes. The spare number is how thick, the other is how far from the start
function branches(N, b, low, flare = 0) { const ends = [];
  const go = (i, first) => { const pts = [], rad = [], cs = []; if (first >= 0) { pts.push(N[first].q); rad.push(Math.min(N[first].r * .8, N[i].r * 1.25)); cs.push(N[first].c); } let n = i; const side = []; for (; ;) { pts.push(N[n].q); rad.push(N[n].r); cs.push(N[n].c); const K = N[n].k; if (!K.length) { ends.push(n); break; } let m = K[0]; for (const k of K) if (N[k].r > N[m].r) m = k; for (const k of K) if (k !== m) side.push([k, n]); n = m; }
    if (pts.length > 1) { const R0 = Math.max(...rad), seg = R0 > 2.4 ? (low ? 12 : 22) : R0 > .9 ? (low ? 7 : 11) : R0 > .32 ? (low ? 4 : 6) : 3, ns = Math.max(1, Math.round((pts.length - 1) * (R0 > .9 ? 1.7 : R0 > .3 ? 1 : .8))), cr = pts.length > 2 ? new THREE.CatmullRomCurve3(pts, false, 'centripetal') : null, P = [], F = []; for (let j = 0; j <= ns; j++) { const f = j / ns; F.push(f * (pts.length - 1)); P.push(cr ? cr.getPoint(f) : pts[0].clone().lerp(pts[1], f)); } const look = (a, f) => { const k = Math.min(a.length - 2, Math.floor(f)); return a[k] + (a[k + 1] - a[k]) * (f - k); };
      const b0 = b.count; b.tube(P, (t, j) => look(rad, F[j]) * (1 + (i === 0 ? flare * Math.exp(-P[j].y / 2.6) : 0)), { seg, lump: R0 > 1 && flare ? .12 : 0, cap: false }); for (let v = b0, j = 0; v < b.count; v++, j++) { const k = Math.floor(j / (seg + 1)); b.t[v * 2] = look(cs, F[k]); b.k[v * 4 + 3] = look(rad, F[k]) * 1000; } }
    for (const [k, f] of side) go(k, f); }; go(0, -1); return ends; }

export function geo(art, Q) {
  const G = {}, q = Q.tri;
  { const N = grow(Q.low), b = new Build(); b.as(113); const ends = branches(N, b, Q.low, 1.25); G.net = b.done(); const p = []; ends.forEach((e, i) => { const q = N[e].q; if (i % 3 || Math.abs(q.x) < 6.5 || q.y < 30 || hyp(q.x + 4, q.y - 88) < 22) return; p.push(q.x, q.y, q.z, N[e].c); }); G.tips = { position: new Float32Array(p), normal: new Int8Array(4), uv: new Float32Array(2), aK: new Float32Array(4), index: new Uint16Array(3) }; }
  { const b = new Build(); b.geo(new THREE.IcosahedronGeometry(1, Q.low ? 1 : 2), null, 114); G.sac = b.done(); }
  { const b = new Build(), pr = [[900, 0], [900, -40], [860, -260], [600, -520], [1, -640]]; b.lathe(pr, 48, null, 115); G.deep = b.done(); const c = new Build(); c.as(116).sheet((u, v) => V(Math.cos(u * TAU) * 900 * v * v, 0, Math.sin(u * TAU) * 900 * v * v), 64, 40); G.skin = c.done(); }
  { // the wall: rows follow the ribs, so every rib is drawn along its own back
    const mk = (d0, d1, row) => { const b = new Build(); b.as(110); const D = []; let d = d0; while (d < d1) { D.push(d); d += gap(d) / (Q.low ? 9 : 15); } D.push(d1); const nu = Q.low ? 56 : 88, A = []; for (let i = 0; i <= nu; i++) { const s = i / nu * 2 - 1; A.push(Math.sign(s) * Math.pow(Math.abs(s), 1.0)); }
      for (const dd of D) for (const a of A) b.v(V(a, dd, row), V(0, 1, 0), a, dd); const w = nu + 1; for (let j = 0; j < D.length - 1; j++) for (let i = 0; i < nu; i++) { const o = j * w + i; b.i.push(o, o + 1, o + w, o + 1, o + w + 1, o + w); } return b.done(); };
    G.wall = mk(-38, 560, 0); G.wall1 = mk(FORKS[0], FORKS[0] + 95, 1); G.wall2 = mk(FORKS[1], VEIN + 20, 2); }
  { const mk = (d0, d1, row) => { const b = new Build(); b.as(111); const n = Math.round((d1 - d0) / 4), nu = 10; for (let j = 0; j <= n; j++) for (let i = 0; i <= nu; i++) b.v(V(i / nu * 2 - 1, mix(d0, d1, j / n), row), V(0, 1, 0), i / nu * 2 - 1, mix(d0, d1, j / n)); const w = nu + 1; for (let j = 0; j < n; j++) for (let i = 0; i < nu; i++) { const o = j * w + i; b.i.push(o, o + 1, o + w, o + 1, o + w + 1, o + w); } return b.done(); };
    G.stream = mk(-38, ROOT, 0); G.stream1 = mk(FORKS[0], FORKS[0] + 95, 1); G.stream2 = mk(FORKS[1], VEIN + 20, 2); G.stream3 = mk(FORKS[2], 640, 3); }
  { const b = new Build(); b.as(119).sheet((u, v) => { const s = u * 2 - 1; return V(Math.sign(s) * Math.pow(Math.abs(s), 1.6) * 1100, -.9, -160 - v * 1000); }, 60, 80); G.plain = b.done(); }
  { const b = new Build(); b.as(112); const pr = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * PI; const r = Math.sin(t), y = Math.cos(t); pr.push([Math.max(1e-4, r), Math.sign(y) * Math.pow(Math.abs(y), .8) * (.24 - .13 * Math.exp(-r * r * 5))]); } b.lathe(pr.reverse(), Q.low ? 14 : 22, null, 112); G.cell = b.done(); }
  { // somebody asleep
    const b = new Build(), k = Q.low ? 1.5 : 1; b.w = 0; for (const n in flesh) { const B = BOX[n].slice(); B[6] *= k; b.part = 4; skin(flesh[n], B, b, 117, KEEP[n]); } G.flesh = b.done();
    const c = new Build(), nx = Math.round(150 * q), ny = Math.round(140 * q); c.w = 1; c.as(117); const P = [], n = V(), e1 = V(), e2 = V(), pt = (i, j) => P[Math.min(ny, Math.max(0, j)) * (nx + 1) + Math.min(nx, Math.max(0, i))]; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = -230 + 460 * i / nx, y = hem(x) - Math.pow(j / ny, 1.15) * (460 + hem(x)); P.push(V(x, y, cloth(x, y))); } for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const p = pt(i, j); n.crossVectors(e1.copy(pt(i + 1, j)).sub(pt(i - 1, j)), e2.copy(pt(i, j - 1)).sub(pt(i, j + 1))).normalize(); c.v(p, n, p.x, p.y); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const o = j * (nx + 1) + i; c.i.push(o, o + nx + 1, o + 1, o + 1, o + nx + 1, o + nx + 2); } G.cloth = c.done();
    const h = new Build(); h.as(118); for (const s of hair(Q.low)) { h.part = 9; h.w = s.t; h.tube(s.pts, t => s.r * (1.05 - .8 * t), { seg: Q.low ? 3 : 4, cap: false }); } G.hair = h.done();
    const v = new Build(); v.as(118); v.z = 1; branches(veins(Q.low), v, Q.low); G.veins = v.done();
    const line = (b, [P, w], up = .25) => b.tube(curve(P.map(([u, v]) => { const p = fromHead(u, v); p.z = top(p.x, p.y) + up; return p; }), 12), t => w * (.35 + .65 * Math.sin(PI * Math.min(1, t * .9 + .08))), { seg: 5, cap: false }); const l = new Build(), m = new Build(); l.as(21); m.as(21); PEN.forEach((s, i) => { const lid = i === 0 || (i > 2 && i < 10); const b = lid ? m : l; b.part = 3; line(b, s, lid ? .75 : .5); }); G.pen = l.done(); G.lash = m.done();
    const y = new Build(); y.as(118); y.z = 2; y.sheet((a, b) => { const p = fromHead(-14.6 + a * 14.4, 39.6 + b * 9.4); p.z = top(p.x, p.y) + .35; return p; }, 24, 18, { billow: () => 2 }); G.eye = y.done(); const g = new Build(); g.as(119); g.w = 1; g.sheet((u, v) => V((u - .5) * 3600, (v - .5) * 3600, GROUND + .4), 40, 40); G.page = g.done(); }
  return G;
}

// his notes, in his hand, the way he wrote them: from right to left
const NOTES = ["By the ancients man has been called the world in miniature; and certainly this name is well bestowed, because, inasmuch as man is composed of earth, water, air and fire, his body resembles that of the earth;", "and as man has in him bones the supports and framework of his flesh, the world has its rocks the supports of the earth; as man has in him a pool of blood in which the lungs rise and fall in breathing, so the body of the earth has its ocean tide which likewise rises and falls every six hours, as if the world breathed;"];
function notes() { const W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.translate(W, 0); x.scale(-1, 1); const px = 27, put = (t, X, Y, w) => { x.font = `${px}px Meddon, cursive`; let l = ''; for (const q of t.split(' ')) { if (x.measureText(l + ' ' + q).width > w) { x.fillText(l, X + 5 * Math.sin(Y), Y); Y += px * 1.75; l = q; } else l += (l ? ' ' : '') + q; } x.fillText(l, X, Y); };
  put(NOTES[0], 60, 250, 400); put(NOTES[1], W - 440, 130, 390); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t; }

export function make(C, R, G) {
  const { U, u, hero } = C, M = new THREE.Matrix4(), D = V(), E = new THREE.Euler(), Qt = new THREE.Quaternion(), S = V();
  // the course, kept as a little picture the shaders can read
  const data = new Float32Array(LEN * 4 * 4), path = new THREE.DataTexture(data, LEN, 4, THREE.RGBAFormat, THREE.FloatType); path.minFilter = path.magFilter = THREE.NearestFilter; path.needsUpdate = true;
  const way = [1, -1, 1], turn = (d, f) => .46 * sst(f, f + 14, d) * (1 - sst(f + 40, f + 85, d));
  const lay = () => { const X = [0, 0, 0, 0]; let ps = 0; for (let i = 0; i < LEN; i++) { const d = i - 40, me = .16 * Math.sin(d * .021 + .4) + .10 * Math.sin(d * .047) * sst(0, 60, d); const m2 = me * (1 - sst(FORKS[2] - 30, FORKS[2], d)) + .42 * Math.sin((d - 440) * .042) * sst(436, 480, d) * (1 - sst(610, 690, d)); let h = m2; FORKS.forEach((f, k) => { h += way[k] * turn(d, f); }); const own = [h];
      FORKS.forEach((f, k) => { let g = m2; FORKS.forEach((e, j) => { if (j < k) g += way[j] * turn(d, e); }); own.push(d < f ? h : g - way[k] * turn(d, f)); }); for (let r = 0; r < 4; r++) { X[r] += own[r]; const o = (r * LEN + i) * 4; data[o] = X[r]; data[o + 1] = own[r]; data[o + 2] = ps; data[o + 3] = openAt(d); } ps += 1 / gap(d); } path.needsUpdate = true; };
  const at = (d, k = 0) => { const x = clamp(d + 40, 0, LEN - 2), i = Math.floor(x), f = x - i; return data[i * 4 + k] * (1 - f) + data[(i + 1) * 4 + k] * f; };
  const un = { uPath: { value: path }, uPage: { value: path } }, wv = { vhead: WALL, uniforms: un, vobj: `vec3 tg;float A_=p.x,D_=p.y,W_=p.z;vec3 p0=wall(A_,D_,W_,tg),t2;float ea=A_>0.?-.004:.004;vec3 pa_=wall(A_+ea,D_,W_,t2)-p0,pd_=wall(A_,D_+.22,W_,t2)-p0;n=normalize(cross(pa_,pd_))*(ea>0.?1.:-1.);p=p0;vO=tg;`, noShadow: 0 };
  lay();
  const old = [R.add(G.wall, { ...wv, kinds: [110], id: 5, tile: [0, FORKS[0]] }, 0), R.add(G.wall1, { ...wv, kinds: [110], id: 5, tile: [1, FORKS[0]] }, 1), R.add(G.wall2, { ...wv, kinds: [110], id: 5, tile: [2, FORKS[1]] }, 1)];
  const sv = { vhead: PATH, uniforms: un, kinds: [111], id: 9, vobj: `float a_=p.x,d_=p.y,r_=p.z;vec4 P_=pth(d_,r_);float w_=mix(10.3,11.,smoothstep(.1,.8,P_.w));w_*=r_>2.5?1.-smoothstep(480.,640.,d_):1.;vO=vec3(a_*w_,w_,0.);p=vec3(P_.x+a_*w_,-.02*r_+pulse(d_)*.5,-d_);n=vec3(0.,1.,0.);` };
  for (const k of ['stream', 'stream1', 'stream2', 'stream3']) old.push(R.add(G[k], sv, 1));
  const flood = { value: 0 }, plain = R.add(G.plain, { kinds: [119], id: 11, uniforms: { uGlow: flood } }, 1);
  // ---- the tree, and what's under it
  const kx = { x: 0 }, camT = { value: V(0, 122, 110) }, tree = new THREE.Group(), under = new THREE.Group(); R.scene.add(tree, under);
  const net = geometry(G.net), nv = { vhead: PATH + 'uniform vec3 uCamT;uniform float uTwig;', kinds: [113], uniforms: { uCamT: camT, uTwig: { value: .0008 }, uPath: { value: path } } };
  const upper = R.add(net, { ...nv, id: 21, tile: [0, 0], vobj: `float m_=uRoomU.z,pu_=pulse(uv.x+700.);{float df_=distance((modelMatrix*vec4(p,1.)).xyz,uCam);p+=n*(max(k.w,df_*uTwig)-k.w);}p+=n*pu_*(.15+.22*k.w);float hh_=p.y*.01;p.x+=m_*hh_*hh_*1.2*sin(uTime*.7+p.x*.03);float tf_=uCamT.y/max(uCamT.y-p.y,2.);p=uCamT+(p-uCamT)*mix(tf_,1.,m_);p.y+=.12*(1.-m_);n=normalize(mix(vec3(0.,1.,0.),n,m_));` }, 0, tree);
  const breathe = `float lb_=smoothstep(20.,60.,p.y);vec3 ce_=vec3(p.x>0.?30.:-30.,62.,0.);p+=(p-ce_)*.085*uRoomU.x*lb_;`;
  const lower = R.add(net, { ...nv, id: 22, tile: [1, 0], vobj: `{float df_=distance((modelMatrix*vec4(p,1.)).xyz,uCam);p+=n*(max(k.w,df_*uTwig)-k.w);}float pu_=pulse(uv.x+700.);p+=n*pu_*(.15+.22*k.w);${breathe}` }, 0, under);
  const tp = G.tips.position, NS = tp.length / 4, sacs = R.many(G.sac, { kinds: [114], noShadow: 1, vobj: `vec3 c_=instanceMatrix[3].xyz;mat4 I_=instanceMatrix;{vec3 p=c_;${breathe}I_[3].xyz=p;}M=modelMatrix*I_;p*=smoothstep(length(c_)*1.2,length(c_)*1.2+30.,uRoomU.y)*(1.+.22*uRoomU.x);` }, NS, (i, m) => { const a = i * 4, k = 2.1 + 1.5 * rnd(i); m.compose(D.set(tp[a], tp[a + 1], tp[a + 2]), Qt.setFromEuler(E.set(rnd(i + 1) * 6, rnd(i + 2) * 6, 0)), S.set(k, k * (.85 + .3 * rnd(i + 5)), k)); }, 1, under);
  const deep = R.add(G.deep, { kinds: [115], noShadow: 1, fog: 0 }, 1, tree), skin = R.add(G.skin, { kinds: [116], noShadow: 1, fog: 0 }, 1, tree); under.scale.y = -1;
  const NC = C.Q.low ? 150 : 260, cells = R.many(G.cell, { kinds: [112] }, NC, (i, m) => m.identity(), 0);
  const cell = Array.from({ length: NC }, (_, i) => ({ d: rnd(i) * 180, l: rnd(i + 500) * 2 - 1, y: Math.pow(rnd(i + 900), 1.4), s: .55 + .5 * rnd(i + 40), r: rnd(i + 77) * 9, w: .6 + rnd(i + 11) }));
  // ---- him
  const him = { value: new THREE.Vector4(1, 0, 1, 0) }, man = new THREE.Group(); R.scene.add(man); const sigh = `{float k_=exp(-pow((p.y+8.)/62.,2.))*smoothstep(-19.,16.,p.z);p.z+=k_*(1.6+2.*uMorph.z)*uRoomU.x;p.x*=1.+.012*k_*uRoomU.x;}`, mu = { uMorph: him, uPath: { value: path } };
  R.add(G.flesh, { kinds: [117], id: 31, uniforms: mu, vobj: sigh }, 0, man); R.add(G.cloth, { kinds: [117], id: 33, uniforms: mu }, 0, man); R.add(G.hair, { kinds: [118], id: 35, uniforms: mu, vobj: `float s_=smoothstep(-20.,-90.,p.x);p.x+=s_*1.6*sin(uTime*.8+p.y*.05+uv.x*.05);p.y+=s_*2.2*sin(uTime*.6+p.x*.045);` }, 0, man);
  R.add(G.veins, { kinds: [118], id: 37, uniforms: mu, vhead: PATH, vobj: `p.z+=0.;{float pu_=pulse(uv.x*.5+700.);p+=n*pu_*(.2+.3*k.w);}${sigh}` }, 1, man); const inkOn = `if(length(p.xy)>uMorph.y)p*=0.;`; R.add(G.pen, { kinds: [21], id: 39, uniforms: mu, noShadow: 1, vobj: inkOn }, 1, man); R.add(G.lash, { kinds: [21], id: 39, uniforms: mu, noShadow: 1, vobj: inkOn + `p.x+=1.2*uMorph.w;p.y+=5.6*uMorph.w;` }, 1, man); R.add(G.eye, { kinds: [118], id: 41, uniforms: mu, noShadow: 1 }, 1, man);
  R.add(G.page, { kinds: [119], id: 43, uniforms: mu, words: notes() }, 1, man);
  let at_ = 0, vel = 0, beatT = 0, camX = 0, lean = 0, tau = 0, br = 0, surge = 0, out = 0; const pulses = [-999, -999, -999, -999]; let np = 0;
  const INKS = { vein: [0x14060a, 0x4a0f16, 0x9c2a22, 0xe08a5a, 0xffe6c0], dawn: [0x1a0d10, 0x5b2f36, 0xa8604c, 0xeab583, 0xfff0d2], page: [0x2a140a, 0x7a4524, 0xc08c50, 0xecd09a, 0xfff4d8], winter: [0x15110f, 0x4d4640, 0x9d9280, 0xe2d6bd, 0xfbf5e6], lung: [0x12050a, 0x4a101c, 0x9a2c38, 0xec9c7e, 0xffecd2] };
  for (const k in INKS) INKS[k] = INKS[k].map(h => V((h >> 16) / 255, (h >> 8 & 255) / 255, (h & 255) / 255)); const tint = (a, b, t) => { for (let i = 0; i < 5; i++) u.uPal.value[i].copy(INKS[a][i]).lerp(INKS[b][i], t); };
  // after the plain the way is told in seconds. Places are measured from the foot of the tree
  const KEY = []; const chart = asp => { const tall = asp < 1 ? Math.min(1.5, .92 / asp) : 1, X = d => at(d) - kx.x; kx.x = at(ROOT); camT.value.set(0, 122 + 30 * (tall - 1), 110 * tall); KEY.length = 0; const K = (t, p, l, f = 58) => KEY.push({ t, p, l, f });
    const f0 = asp < 1 ? 84 : 66; K(-2, V(X(PLAIN - 22), 4.6, ROOT - PLAIN + 22), V(X(PLAIN + 4), 5, ROOT - PLAIN - 4), f0); K(0, V(X(PLAIN), 4.6, ROOT - PLAIN), V(X(PLAIN + 26), 5, ROOT - PLAIN - 26), f0);
    K(5, V(X(PLAIN + 40) * .8, 34, ROOT - PLAIN - 45), V(X(ROOT - 90) * .5, 4, 70), f0); const T = camT.value; K(11, T.clone(), V(0, 40, 0), 54); K(14.5, T.clone().add(V(0, 0, 0)), V(0, 42, 0), 54); K(22, V(-70 * tall, 62, 160 * tall), V(0, 40, 0), 54); K(29, V(-6, 3.4, 205 * tall), V(0, 2.4, 0), 56); K(36, V(6, 2.6, 190 * tall), V(0, 0, 0), 56); K(43, V(0, -56, 128 * tall), V(0, -60, 0), 54); K(50, V(0, -62, 114 * tall), V(0, -64, 0), 54);
    // out through the ribs, up the valley of his back, and away
    const B = -62; K(55, V(3, B - 58, 100), V(0, B - 6, 24), 56); K(59.5, V(-4, B - 82, 58), V(0, B - 12, 31), 60); K(67, V(-1, B - 22, 50), V(4, B + 66, 34), 62); K(76, V(16, B - 80, 330 * tall), V(6, B + 4, 0), 46); K(84, V(4, B - 2, 545 * tall), V(4, B - 1, 0), 42); K(90, V(4, B - 2, 560 * tall), V(4, B - 1, 0), 42); K(97, V(34, B + 112, 150 * Math.sqrt(tall)), V(31, B + 112, 0), 40); K(104, V(37, B + 114, 132 * Math.sqrt(tall)), V(33, B + 114, 0), 40); };
  const cp = V(), cl = V(), h_ = (a, b, c, d, t, o) => { const T1 = b.t, T2 = c.t, dt = T2 - T1, m = q => { const v1 = (q(c) - q(a)) / Math.max(.01, c.t - a.t) * dt, v2 = (q(d) - q(b)) / Math.max(.01, d.t - b.t) * dt, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * q(b) + (t3 - 2 * t2 + t) * v1 + (3 * t2 - 2 * t3) * q(c) + (t3 - t2) * v2; }; return m(o); };
  const ride = t => { let i = 1; while (i < KEY.length - 2 && KEY[i + 1].t < t) i++; const a = KEY[i - 1], b = KEY[i], c = KEY[i + 1], d = KEY[Math.min(KEY.length - 1, i + 2)], f = clamp((t - b.t) / (c.t - b.t)); for (const [o, k] of [[cp, 'p'], [cl, 'l']]) for (const x of ['x', 'y', 'z']) o[x] = h_(a, b, c, d, f, q => q[k][x]); return h_(a, b, c, d, f, q => q.f); };
  let asp = 0;
  return { own: true, show: 200, press: 'beat',
    enter() { at_ = 0; vel = 0; beatT = 0; tau = 0; asp = 0; out = 0; lay(); camX = at(0); lean = 0; },
    step(dt, h, t, s) {
      const a_ = C.cam.aspect; if (Math.abs(a_ - asp) > .01) { asp = a_; chart(a_); } tree.position.set(kx.x, 0, -ROOT); under.position.copy(tree.position);
      beatT += dt * .85; if (s.tap) beatT = 1; if (beatT >= 1) { beatT -= 1; pulses[np++ % 4] = tau > 0 ? ROOT - 30 : at_ - 8; C.sound.thump?.(); surge = 1; }
      surge *= Math.exp(-dt * 3); U.uBeat.value = surge; vel = 9.5 + 9 * surge * (C.calm ? .3 : 1); if (at_ < PLAIN) at_ += vel * dt; else tau += dt * vel / 12.2; for (let i = 0; i < 4; i++) pulses[i] += dt * 80; br = Math.sin(t * .8); U.uRoomT.value.fromArray(pulses);
      FORKS.forEach((f, k) => { if (at_ > f - 60 && at_ < f - 2 && Math.abs(s.x) > .15 && Math.sign(s.x) !== way[k]) { way[k] = Math.sign(s.x); lay(); chart(asp); } });
      lean += (s.x - lean) * (1 - Math.exp(-dt * 2));
      for (let i = 0; i < NC; i++) { const c = cell[i]; c.d += dt * (vel * .55 + 5 * c.w); let z = c.d; if (z < at_ - 14) c.d += 184; if (z > at_ + 170) c.d -= 184; const o = at(c.d, 3), up = 1 - sst(.02, .3, o); const ph = c.y * PI * 2, rr = 8.4 * Math.sqrt(rnd(i + 3)); const x = mix(c.l * 9, Math.cos(ph) * rr, up), y = mix(.25, 3.5 + Math.sin(ph) * rr, up); E.set(t * .7 * c.w * up + c.r, c.r, t * .5 * c.w * up + c.r * 2 * up); M.compose(D.set(at(c.d) + x, y, -c.d), Qt.setFromEuler(E), S.setScalar(c.s * (up > .5 ? 1.25 : 1))); cells.setMatrixAt(i, M); } cells.instanceMatrix.needsUpdate = true;
      if (tau > 103 && !out) { out = 1; const q = D.set(kx.x, 0, -ROOT).add(fromHead(-4, 44.2)).setY(-62 + fromHead(-4, 44.2).y).setZ(-ROOT + 30).project(C.cam); C.go(null, { x: q.x * .5 + .5, y: q.y * .5 + .5 }); }
      const o = at(at_ + 40, 3), stand_ = sst(11.3, 14.3, tau), wet = tau > 20 ? Math.pow((tau - 20) / 8.5, 2.2) * 700 : 0; flood.value = wet; plain.visible = wet < 900; tree.visible = at_ > 200; deep.visible = skin.visible = tau > 19 && tau < 48; under.visible = tau > 19 && tau < 72; if (tau > 48) tree.visible = false; man.visible = tau > 49; for (const m of old) m.visible = tau < 40; cells.visible = tau < 20; man.position.set(kx.x, -62, -ROOT); const rise = sst(66, 80, tau); him.value.set(1 - sst(54.5, 59.5, tau), tau < 49 ? 0 : Math.pow((tau - 49) / 9, 1.8) * 420, 1 - rise, sst(98, 101.5, tau));
      const sink = sst(37, 43, tau); U.uRoomU.value.set(br, tau <= 0 ? 60 : tau < 20 ? 60 + tau * 14 : 999, stand_, sink * 1.7);
      const f = sst(.0, .4, o), blank = sst(6, 11, tau); 
      if (tau <= 0) tint('vein', 'dawn', sst(.2, .8, o)); else if (tau < 36) tint('dawn', 'winter', sst(4, 11, tau)); else if (tau < 50) tint('winter', 'lung', sink); else if (tau < 66) tint('lung', 'dawn', sst(52, 58, tau)); else tint('dawn', 'page', rise);
      const dl = at_ + 62; if (tau < 20) { R.light(0, D.set(mix(at(dl), at(at_ + 60) - 190, o), mix(6.5, 150, o), mix(-dl, -at_ - 260, o)), [1, .84, .62], mix(3.2, 3.0, o), mix(34, 420, o), mix(.5, 0, o)); R.light(1, D.set(at(at_ + 16), 9, -at_ - 16), [1, .6, .45], .5 * (1 - o), 14, 0); R.light(2, D.set(at(at_ + 100), 60, -at_ + 60), [.75, .85, 1], .5 * o, 160, 0); }
      else { R.light(0, D.set(kx.x - 160, mix(170, 20, sink), -ROOT + 200), [1, .93, .82], 3.0, 330, 0); R.light(1, D.set(kx.x + 60, -40, -ROOT + 120), [1, .55, .45], .9, 120, 0); R.light(2, D.set(kx.x - 90, -150, -ROOT - 40), [1, .35, .3], .8, 120, 0); }
      u.uFogC.value.set(mix(.16, .97, f), mix(.02, .90, f), mix(.03, .78, f)); u.uFog.value = mix(mix(.0055, .0016, f), .0004, blank); U.uAmb.value = mix(.05, .2, f); u.uSky.value.set(mix(.95, 1.05, blank), mix(.9, 1, blank), mix(.2, .03, blank)); if (tau > 48) { const k = sst(52, 57, tau); u.uSky.value.set(mix(.16, .97, k), 1, .2 * k); u.uFogC.value.set(.98, .90, .78); u.uFog.value = .0022 * k * (1 - rise); R.light(0, D.set(kx.x + mix(-190, 170, rise), -62 + 190, -ROOT + mix(75, 165, rise)), [1, .93, .82], mix(2.4, 3.2, k), 420, 0); R.light(1, D.set(kx.x + 40, -62 - 120, -ROOT + 160), [1, .75, .6], mix(.9, .35, k), 160, 0); R.light(2, D.set(kx.x - 90, -150, -ROOT + 90), [1, .8, .7], .3, 160, 0); } u.uQuiet.value = mix(.5, .9, blank); u.uHat.value = .8;
    },
    view(cam, dt, t, snap) { if (tau <= 0) { const x = at(at_) + lean * 3.2; camX = snap ? x : mix(camX, x, 1 - Math.exp(-dt * 4)); cam.position.set(camX, 4.6 + .5 * Math.sin(t * .8), -at_); D.set(at(at_ + 26) + lean * 6, 5.0, -at_ - 26); cam.up.set(-lean * .12, 1, 0); cam.fov = cam.aspect < 1 ? 84 : 66; cam.lookAt(D); return; }
      const f = ride(tau); cam.position.set(cp.x + kx.x, cp.y, cp.z - ROOT); D.set(cl.x + kx.x, cl.y, cl.z - ROOT); cam.up.set(0, 1, tau > 50 ? 1 : 0); cam.fov = f; cam.lookAt(D); },
    shadow: () => { if (tau > 49) return { at: V(kx.x, -62, -ROOT), fov: 74, near: 40, far: 900 }; if (tau > 20) return { at: V(kx.x, 0, -ROOT), fov: 60, near: 60, far: 900 }; const o = at(at_ + 40, 3); return { at: V(at(at_ + mix(0, 60, o)), mix(3, 0, o), -at_ - mix(0, 60, o)), fov: mix(110, 62, o), near: 1, far: 900 }; }, jump(T) { at_ = PLAIN; tau = T; } };
}
