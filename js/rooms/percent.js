// The last one per cent. A great many people have been pulling it for a long time.
import * as THREE from '../lib/three.module.js';
import { Build, V, rnd, geometry } from '../build.js';
export const info = { lights: 1, draw: ENGRAVED, hand: { id: 'percent', u: {} } };
export const print = [0x16130f, 0xa87768, 0x12c8b6, 0xe9d5ae, 0xf6efe0];
// ---- what it sounds like. Each lot has a beat to work to, and then nobody does
const BEAT = { k: 0, pull: 0, hush: false, down: 0 }, hz = m => 440 * Math.pow(2, (m - 69) / 12);
const hum = (s, m, t, len, v, cut = 520) => { const C = s.c, f = C.createBiquadFilter(), f2 = C.createBiquadFilter(), g = C.createGain(); f.type = 'bandpass'; f.frequency.value = cut; f.Q.value = 1.3; f2.type = 'lowpass'; f2.frequency.value = 1300; g.gain.value = v; f.connect(f2).connect(g); g.connect(s.band); for (const d of [-.09, .02, .11, 12.05]) s.tone(hz(m + d), t + Math.random() * .03, len, d > 1 ? .10 : .2, 'sawtooth', f, .05, len * .45); };
export const band = { bpm: 66, level: 2.8, beats: 4, wet: .42, cast: { pluck: 'harp', pipe: 'oboe', organ: 'horn', hand: null }, players: ['oboe', 'horn', 'kit'], finger(S, y, t) { S.hit(y > 0 ? 'framehand' : 'frame', t, .4, { rate: 1 + y * .2 }); }, tune(s, t, e, bar, q) {
  if (BEAT.hush) return; const k = BEAT.k, p = Math.min(1.5, BEAT.pull), R = Math.random; if (e === 0) BEAT.down = t;
  if (k === 0) { // a big drum, and everyone grunting in time
    if (e === 0) { s.drum(t, .62 + .15 * p, 52); s.hit('frame', t, .3, { rate: .6 }); hum(s, [38, 38, 41, 36][bar % 4], t + .02, q * 1.7, .34 + .2 * p); } if (e === 2) { s.drum(t, .30, 78); hum(s, [45, 43, 45, 41][bar % 4], t + .02, q * 1.3, .20 + .16 * p, 640); } if (e === 3 && (p > .6 || bar % 2)) s.drum(t, .14, 120); if (e === 1 && bar % 4 === 3) s.drum(t, .12, 120);
    if (bar % 8 > 3 && e % 2 === 0) s.pipe([74, 77, 76, 74, 72, 74, 69, 69][(bar % 4) * 2 + (e >> 1)], t, q * 1.7, .05); }
  else if (k === 1) { // oars, and somebody with a harp
    if (e === 0) { s.drum(t, .26, 150); s.hiss(t + .05, q * 1.6, .055 + .03 * p, 700, 'bandpass', .7, .1, 1500); } if (e === 2) { s.drum(t, .12, 190); s.hiss(t, .10, .03, 2300, 'bandpass', 1.5, .01); }
    const c = [[50, 57, 62, 66], [47, 54, 62, 66], [43, 55, 59, 62], [45, 57, 61, 64]][(bar >> 1) % 4]; s.pluck(c[(e + bar) % 4] + (e === 3 ? 12 : 0), t, e ? .22 : .34); if (R() < .4) s.pluck(c[1 + (R() * 3 | 0)] + 12, t + q * .5, .15); }
  else if (k === 2) { // steam
    for (let i = 0; i < 2; i++) s.hiss(t + i * q * .5, q * .34, (e + i ? .055 : .10) + .03 * p, 520 + 160 * ((e * 2 + i) % 4), 'bandpass', .8, .02, 260); if (e % 2 === 0) s.drum(t, e ? .20 : .34, 60); if (e % 2) { s.tone(hz(88), t, .16, .012, 'triangle', s.band, .002, .14); s.tone(hz(88) * 2.7, t, .10, .006, 'sine', s.band, .002, .09); }
    const m = [38, 38, 43, 41, 38, 38, 45, 43][bar % 8]; if (e === 0 || e === 3) s.organ(m, t, q * .9, .07); if (e === 0 && bar % 2 === 0) { s.organ(m + 19, t, q * 3, .028); s.organ(m + 24, t, q * 3, .028); } }
  else if (k === 3) { // one note, and they mean it
    if (e === 0) { hum(s, 38, t, q * 4.4, .30, 420); if (bar % 2 === 0) { hum(s, [45, 45, 46, 45][(bar >> 1) % 4], t + q * .5, q * 7, .18, 560); s.toll([62, 57][(bar >> 1) % 2]); } } }
  else { // a bit of wind
    if (e === 0 && bar % 2 === 0) s.hiss(t, q * 9, .05, 340, 'bandpass', 1.8, q * 4, 620); if (e === 2 && bar % 3 === 0) s.pluck([62, 69, 66, 64][bar % 4], t, .16); }
} };
export const says = [["They're nearly there."], ["Ninety-eight. Somebody let go."]];
const PI = Math.PI, TAU = PI * 2, mix = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, E = (x, y, z) => new THREE.Euler(x, y, z);
const at = (x, y, z, ry = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(E(0, ry, 0)), typeof s === 'number' ? V(s, s, s) : s);

// ---- how far in. Every country is a hundredth the size of the one before, and stands on its road, just where the last gap was.
// Lengths are in metres, to whoever lives there. The far end of the line is x = 0, and it's the same place in all of them.
const S = 100, ROAD = 1.4, YS = ROAD / (1 - 1 / S), HALF = 27, GAP0 = 20, GAP1 = GAP0 / 10, FULL = GAP1 * S, BW = 6, BH = 11, NOSE = 4.2;
const DIST = 84, FOV = 42, LEVELS = 5, HAUL = .10;
const SUN = V(.53, .47, -.71).normalize();
const nose = z => { const f = Math.min(1, Math.abs(z) / BW); return -NOSE * (1 - Math.pow(1 - f * f * f, 1 / 3)); };

// ---- the plate: copper, ruled by machine, with a little colour laid on by hand
// what c.a says: 1 anything, .9 people, .8 something printed as it is
function ENGRAVED(noise) {
  return /* glsl */`layout(location=0) out vec4 o; in vec2 vUv;
uniform highp sampler2D tA; uniform sampler2D tB,tC,tPaper; uniform vec2 uRes; uniform float uPx,uAsp,uTime,uSeed; uniform vec3 uPal[5]; uniform vec4 uPlate,uSunny;
uniform vec4 uPoke[4],uPokeR,uPokeB; uniform float uPokeN,uPokeP; uniform mat4 uIPV; uniform vec3 uFw;
${noise}
vec4 A(vec2 uv){vec4 a=texture(tA,uv);if(a.z<=0.)a.z=9000.;return a;}
float haze(float z){return 1.-exp(-pow(max(0.,z-130.)/620.,1.35));}
// a ruled line. y: counted in lines, w: how much of the space it fills
float per(){return max(3.,floor(3.7*uPx+.5));}
float fine(){return max(3.,floor(2.7*uPx+.5));}
float rule(float y,float w){float a=2./per(),d=abs(fract(y)-.5)*2.;w=clamp(w,0.,1.);return smoothstep(1.-w-a*.5,1.-w+a*.5,d)*smoothstep(0.,a*.6,w);}
// one line, drawn just inside whatever's nearer
float edge(vec2 uv){vec4 c=A(uv);float n0=smoothstep(420.,30.,c.z);vec2 e=max(mix(.55,.95,n0)*uPx,.75)/uRes;vec2 ex=vec2(e.x,0.),ey=vec2(0.,e.y);vec4 l=A(uv-ex),r=A(uv+ex),u=A(uv+ey),d=A(uv-ey);
  float dz=max(l.z+r.z-2.*c.z,u.z+d.z-2.*c.z)/c.z;float ez=smoothstep(.012,.035,dz);float cz=c.z*.03+.02;
  vec2 id=step(.004,abs(c.ww-vec2(r.w,u.w)))*step(abs(c.zz-vec2(r.z,u.z)),vec2(cz));float ei=max(id.x*smoothstep(.02,.2,texture(tB,uv+ex).b),id.y*smoothstep(.02,.2,texture(tB,uv+ey).b));
  float me=texture(tB,uv).b;vec2 nn=max(abs(l.xy-r.xy)*step(abs(l.z-r.z),cz),abs(u.xy-d.xy)*step(abs(u.z-d.z),cz));float en=smoothstep(.17,.42,length(nn))*.5;
  return max(max(ez,ei*.85)*me,en*me*me)*mix(.55,1.,n0)*(1.-haze(c.z));}
void main(){
  vec2 px=vUv*uRes/uPx;vec4 pp=texture(tPaper,vUv*vec2(uAsp/1.6,1.)*.98+.005);float z=texture(tA,vUv).z;vec4 b=texture(tB,vUv),c=texture(tC,vUv);
  bool sky=z<=0.,fig=abs(c.a-.9)<.04,raw=abs(c.a-.8)<.04;float L=b.g*2.,ink=max(0.,(b.r-.5)*2.),lead=max(0.,(.5-b.r)*2.),glow=b.a*2.5,hz=sky?1.:haze(z);
  vec3 bone=uPal[4],blk=uPal[0];float ly=gl_FragCoord.y/per(),lf=gl_FragCoord.y/fine();
  // the sky: a ruling engine, and somebody turning the screw a little on every line
  float up=clamp((vUv.y-uPlate.x)/uPlate.y,0.,1.);float st=uPlate.z*pow(up,1.2);
  float skl=rule(ly,st);vec3 sc=mix(bone,mix(bone,blk,.93),skl);
  vec3 col=sc;
  if(raw)col=mix(c.rgb*L,sc,uPlate.w);
  else if(!sky){
    vec3 pg=c.rgb,q;
    if(fig&&glow>.02){ // somebody. Two flat inks each, one for the sunny side
      if(glow>1.2)q=pg;else{float l_=(L-glow)*2.,s_=1.-smoothstep(.44,.58,l_);vec3 lit=vec3(1.,.985,.945)*pg*glow;q=mix(lit,lit*mix(vec3(.80,.71,.80),vec3(.88,.74,.72),uSunny.x),s_*uSunny.y);q*=1.-.07*rule(lf,.42)*s_;}
      q=mix(q,blk,ink*.86);
    }else if(fig&&b.b<.1){ // and what they've done to the ground
      float sh=smoothstep(.30,.62,1.-L);vec3 lit=bone*pg;q=lit*mix(1.,.90,smoothstep(.05,.40,1.-L));q=mix(q,lit*uPal[1]*1.32,sh*.52);q=mix(q,uPal[1]*.62,rule(lf,.40)*sh*.34);
    }else{
      float T=clamp(1.-L,0.,1.),solid=fig||b.b>.2?1.-smoothstep(.38,.62,b.b):0.,sh=smoothstep(.36,.60,T);
      vec3 lit=bone*pg,dim=lit*mix(vec3(1.),uPal[1]*1.35,.58);
      q=mix(lit*mix(1.,.84,smoothstep(.05,.40,T)),dim,sh);
      float w=smoothstep(.10,1.05,T)*.66*sh+smoothstep(.12,.4,T)*.16*(1.-sh);
      q=mix(q,mix(uPal[1]*.50,blk,.35),mix(rule(lf,w)*.46,sh*.30,solid));
      q=mix(q,blk,ink*.93);q=mix(q,bone,lead);
      if(glow>.01){float g=glow;vec3 tl=mix(uPal[2]*.60,uPal[2],smoothstep(.35,.95,g));tl=mix(tl,mix(uPal[2],vec3(1.),.66),smoothstep(1.,1.9,g));tl=mix(tl,uPal[2]*.45,rule(ly,.34*smoothstep(.86,.52,g))*.8);q=mix(q,mix(tl,blk,ink*.8),smoothstep(.0,.42,g));}
    }
    col=mix(q,sc,hz);
  }
  float ln=edge(vUv);if(uSunny.z>.01){vec2 p_=1./uRes,q_=vec2(p_.x,0.),r_=vec2(0.,p_.y);ln=mix(ln,ln*.58+(edge(vUv+q_)+edge(vUv-q_)+edge(vUv+r_)+edge(vUv-r_))*.15,uSunny.z);} // a steadier pen, for the last two
  // rings where a finger's been
  if(uPokeN>.5){vec4 h0=uIPV*vec4(vUv*2.-1.,-1.,1.),h1=uIPV*vec4(vUv*2.-1.,1.,1.);vec3 ro=h0.xyz/h0.w,rd=normalize(h1.xyz/h1.w-ro);float zf=dot(rd,uFw);for(int i=0;i<4;i++){float R=abs(uPokeR[i]),a=uPoke[i].w;if(R<=0.||sky!=(uPokeR[i]<0.))continue;vec3 c0=uPoke[i].xyz;float far_=sky?distance(c0,ro):z/zf;float d=length(ro+rd*far_-c0),foot=far_*uPokeP*uPx,fd=clamp(fwidth(d),foot*.5,foot*4.);if(d>R*1.2)continue;float e=1.-exp(-a*1.9);for(int k=0;k<3;k++){float f=float(k),r=R*(e*1.12-.15*f-.02);if(r<=0.)continue;ln=max(ln,smoothstep(1.3,.3,abs(d-r)/fd)*(1.-smoothstep(.4,.98,r/R))*(1.-.25*f)*.8);}}}
  col=mix(col,blk,clamp(ln,0.,1.)*.95);
  col*=.975+.05*pp.r;
  // a clean margin with a ruled frame, and the dent the copper left
  {vec2 h_=vec2(uAsp,1.)*.5;float s_=min(uAsp,1.);vec2 q_=h_-abs(vUv-.5)*vec2(uAsp,1.);float d_=min(q_.x,q_.y),a_=1./uRes.y,w_=.036*s_;float out_=smoothstep(w_+a_,w_,d_);vec3 mg=bone*(.985+.03*pp.r);col=mix(col,mg,out_);
    float f1=smoothstep(a_*1.1,a_*.3,abs(d_-w_)),f2=smoothstep(a_*.9,a_*.2,abs(d_-w_*.80));col=mix(col,blk,max(f1*.9,f2*.6));float pm=w_*.34;col*=1.-.10*smoothstep(a_*3.,0.,abs(d_-pm));}
  o=vec4(clamp(col,0.,1.),1.);
}`;
}

// ---- people. One body, bent into shape on the graphics card: say where the feet and hands are and the knees and elbows work themselves out.
// They face +x and their right hand is +z. Bones: 0 hips, 1 chest, 2 head, 3 4 5 left leg, 6 7 8 right leg, 9 10 left arm, 11 12 right arm, 13 skirt,
// 14 whatever's held between the two hands (from the right one towards the left), 15 something upright in the right hand, 16 an oar, 17 something level on both hands,
// 20 21 hat and what shows under it, 22 23 whatever they've brought, in two pieces
const P_ = { haul: 0, stand: 1, sit: 2, wait: 3, cheer: 4, groan: 5, row: 6, walk: 7, pour: 8, peer: 9, hold: 10, shade: 11, drum: 12, push: 13, point: 14, shovel: 15, chair: 16, wipe: 17 };
// the inks. 26 lights up like the bar, 27 is a flame, 31 is whoever's in it
const INK = { white: 0, coral: 1, mustard: 2, cobalt: 3, pink: 4, green: 5, lilac: 6, navy: 7, orange: 8, sky: 9, brown: 10, coal: 11, lemon: 12, mint: 13, silver: 14, plum: 15, cream: 16, black: 17, dark: 18, ginger: 19, blonde: 20, grey: 21, snow: 22, brass: 23, denim: 24, red: 25, screen: 26, flame: 27, skin: 31 };
const INKS = [[1, .985, .95], [.93, .37, .29], [.97, .74, .24], [.25, .43, .76], [.98, .66, .70], [.36, .62, .41], [.70, .60, .85], [.21, .27, .44], [.98, .57, .22], [.60, .80, .93], [.60, .40, .28], [.30, .28, .32], [.90, .96, .28], [.68, .89, .76], [.78, .81, .85], [.58, .25, .43], [.98, .91, .75], [.16, .13, .15], [.33, .21, .15], [.82, .44, .20], [.94, .77, .44], [.67, .66, .68], [.94, .93, .91], [.84, .55, .30], [.40, .54, .74], [.82, .19, .20], [.3, .9, .85], [1, .80, .34]];
const SKINS = [[1, .85, .74], [.96, .76, .61], [.87, .64, .47], [.72, .49, .35], [.55, .36, .26], [.40, .26, .20]];
// what's cut into the cloth
const CUT_ = { plain: 0, stripes: 1, hoops: 2, hivis: 3, dots: 4, tie: 5, jacket: 6, buttons: 7, gown: 8, check: 9, armour: 10, bib: 11, band: 12, scarf: 13, towel: 14, panels: 15 };
// hats, in rings from the top: [height, forward, half as long, half as wide], seven for the hat and four for what shows under it
const HAT = { bald: 0, short: 1, scarf: 2, turban: 3, cap: 4, top: 5, hood: 6, long: 7, straw: 8, bun: 9, afro: 10, tail: 11, hard: 12, chef: 13, veil: 14, diver: 15, helm: 16, towel: 17, bobble: 18, night: 19, party: 20, swim: 21, bowler: 22, rain: 23 };
const NAPE = [[.21, -.030, .086, .084], [.155, -.050, .072, .083], [.095, -.066, .050, .073], [.050, -.066, .030, .048]], NONE = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
const HATS = {
  1: [[[.288, -.014, .01, .01], [.280, -.014, .058, .050], [.262, -.016, .086, .074], [.225, -.020, .101, .085], [.17, -.034, .092, .088], [.10, -.048, .066, .078], [.05, -.048, .050, .062]], NONE],
  2: [[[.292, -.012, .01, .01], [.275, -.012, .082, .072], [.22, -.014, .110, .096], [.15, -.036, .096, .104], [.05, -.052, .072, .102], [-.05, -.030, .098, .150], [-.08, -.020, .100, .165]], NONE],
  3: [[[.335, -.01, .01, .01], [.325, -.01, .070, .064], [.295, -.006, .118, .106], [.255, -.004, .134, .120], [.215, -.006, .120, .108], [.200, -.010, .100, .090], [.198, -.012, .09, .08]], NAPE],
  4: [[[.300, -.01, .01, .01], [.294, -.008, .092, .088], [.270, 0, .116, .108], [.240, .004, .108, .094], [.228, .046, .128, .080], [.220, .050, .124, .076], [.216, 0, .096, .080]], NAPE],
  5: [[[.476, 0, .01, .01], [.475, -.005, .098, .092], [.400, -.005, .092, .086], [.272, -.005, .096, .088], [.264, -.005, .150, .134], [.254, -.005, .155, .138], [.250, -.005, .09, .08]], NAPE],
  6: [[[.335, -.05, .01, .01], [.305, -.035, .080, .076], [.235, -.032, .112, .106], [.15, -.040, .104, .110], [.06, -.045, .088, .108], [-.03, -.03, .100, .140], [-.06, -.02, .110, .160]], NONE],
  7: [[[.288, -.014, .01, .01], [.276, -.014, .070, .062], [.225, -.022, .102, .090], [.15, -.046, .088, .100], [.04, -.062, .066, .110], [-.08, -.075, .052, .112], [-.16, -.078, .030, .080]], NONE],
  8: [[[.350, -.01, .01, .01], [.343, -.01, .070, .065], [.272, -.005, .102, .092], [.264, 0, .215, .200], [.250, 0, .245, .230], [.246, 0, .20, .19], [.244, 0, .09, .08]], NAPE],
  9: [[[.288, -.014, .01, .01], [.276, -.014, .066, .058], [.245, -.018, .096, .080], [.20, -.028, .098, .087], [.15, -.040, .082, .084], [.10, -.050, .062, .076], [.06, -.048, .046, .058]], [[.345, -.095, .01, .01], [.320, -.100, .048, .048], [.265, -.105, .052, .052], [.235, -.100, .02, .02]]],
  10: [[[.385, -.02, .01, .01], [.365, -.02, .085, .085], [.315, -.025, .140, .142], [.245, -.035, .152, .162], [.17, -.050, .130, .156], [.10, -.060, .092, .122], [.06, -.060, .05, .07]], NONE],
  11: [[[.288, -.014, .01, .01], [.276, -.014, .066, .058], [.245, -.018, .096, .080], [.20, -.028, .098, .087], [.15, -.040, .082, .084], [.10, -.050, .062, .076], [.06, -.048, .046, .058]], [[.270, -.120, .02, .02], [.235, -.150, .042, .038], [.120, -.175, .034, .032], [-.03, -.165, .008, .008]]],
  12: [[[.325, -.01, .01, .01], [.318, -.01, .050, .046], [.290, -.008, .100, .090], [.245, -.004, .122, .108], [.222, 0, .126, .110], [.218, .016, .150, .118], [.212, .014, .146, .114]], NAPE],
  13: [[[.560, 0, .01, .01], [.548, 0, .120, .115], [.500, 0, .150, .142], [.430, 0, .138, .130], [.345, 0, .098, .090], [.215, -.004, .100, .088], [.212, -.004, .09, .08]], NAPE],
  14: [[[.300, -.02, .01, .01], [.288, -.02, .072, .068], [.235, -.030, .108, .100], [.10, -.080, .085, .135], [-.15, -.130, .070, .190], [-.45, -.200, .070, .230], [-.80, -.290, .080, .270]], NONE],
  15: [[[.370, 0, .01, .01], [.352, 0, .080, .080], [.290, 0, .150, .150], [.180, .004, .175, .172], [.060, 0, .150, .150], [.010, 0, .130, .140], [-.050, 0, .165, .205]], NONE],
  16: [[[.325, 0, .01, .01], [.310, -.005, .062, .056], [.265, -.005, .110, .094], [.190, 0, .124, .104], [.110, .010, .116, .096], [.040, .010, .088, .084], [-.010, 0, .080, .085]], [[.560, -.10, .05, .02], [.480, -.12, .11, .030], [.380, -.09, .10, .026], [.300, -.04, .03, .014]]],
  17: [[[.400, -.12, .01, .01], [.392, -.11, .060, .050], [.350, -.055, .108, .092], [.290, -.022, .124, .112], [.230, -.012, .116, .104], [.190, -.016, .102, .092], [.186, -.016, .09, .08]], NONE],
  18: [[[.330, -.02, .01, .01], [.322, -.02, .050, .046], [.290, -.016, .098, .086], [.245, -.014, .112, .098], [.222, -.012, .120, .106], [.185, -.016, .118, .104], [.182, -.016, .09, .08]], [[.410, -.02, .01, .01], [.390, -.02, .046, .046], [.350, -.02, .048, .048], [.322, -.02, .02, .02]]],
  19: [[[.350, -.180, .012, .012], [.385, -.145, .034, .032], [.375, -.085, .062, .054], [.310, -.030, .096, .084], [.240, -.014, .112, .098], [.200, -.016, .112, .098], [.196, -.016, .09, .08]], [[.360, -.215, .01, .01], [.340, -.215, .038, .038], [.305, -.215, .038, .038], [.285, -.215, .01, .01]]],
  20: [[[.520, -.01, .004, .004], [.460, -.01, .018, .018], [.400, -.01, .036, .036], [.340, -.01, .054, .054], [.280, -.01, .074, .072], [.262, -.01, .080, .078], [.260, -.01, .02, .02]], NAPE],
  21: [[[.292, -.012, .01, .01], [.283, -.012, .060, .052], [.262, -.014, .090, .076], [.225, -.014, .104, .086], [.180, -.016, .103, .086], [.168, -.018, .100, .084], [.166, -.018, .09, .07]], [[.200, .000, .104, .086], [.196, .004, .112, .090], [.166, .004, .112, .090], [.162, 0, .104, .086]]],
  22: [[[.352, -.005, .01, .01], [.345, -.005, .056, .050], [.315, -.005, .096, .086], [.266, -.005, .102, .092], [.258, -.005, .140, .126], [.248, -.005, .144, .130], [.245, -.005, .09, .08]], NAPE],
  23: [[[.340, -.01, .01, .01], [.330, -.01, .060, .054], [.290, -.010, .104, .094], [.250, -.012, .114, .104], [.215, -.030, .160, .134], [.170, -.075, .190, .158], [.168, -.06, .16, .13]], NONE],
};
// what they've brought: six rings of one thing, four of another, and the bone each hangs from
const CARRY = { shade: 1, umbrella: 2, phone: 3, candle: 4, cake: 5, balloon: 6, flowers: 7, case: 8, ring: 9, oar: 10, shovel: 11, tray: 12, jug: 13, sticks: 14, lens: 15, hanky: 16, ice: 17 };
const rod = (y0, y1, r, x0 = 0, x1 = x0) => [[y1, x1, r, r], [mix(y0, y1, .66), mix(x0, x1, .66), r, r], [mix(y0, y1, .33), mix(x0, x1, .33), r, r], [y0, x0, r, r]];
const THINGS = {
  1: [15, 15, [[1.86, 0, .01, .01], [1.80, 0, .40, .40], [1.70, 0, .75, .75], [1.58, 0, 1.06, 1.06], [1.42, 0, 1.32, 1.32], [1.41, 0, 1.30, 1.30]], rod(-1.15, 1.80, .022)],
  2: [15, 15, [[1.02, 0, .01, .01], [1.00, 0, .22, .22], [.94, 0, .42, .42], [.86, 0, .56, .56], [.76, 0, .64, .64], [.755, 0, .63, .63]], rod(-.08, .98, .014)],
  3: [15, 15, [[.200, .02, .004, .040], [.196, .02, .010, .055], [.110, .02, .011, .056], [.020, .02, .011, .055], [.012, .02, .010, .050], [.010, .02, .004, .040]], NONE],
  4: [15, 15, [[.200, .01, .006, .006], [.198, .01, .022, .022], [.10, .01, .023, .023], [.0, .01, .024, .024], [-.02, .01, .045, .045], [-.03, .01, .04, .04]], [[.310, .01, .003, .003], [.262, .01, .017, .017], [.228, .01, .022, .022], [.202, .01, .005, .005]]],
  5: [17, 17, [[.215, 0, .09, .09], [.210, 0, .105, .105], [.115, 0, .105, .105], [.110, 0, .175, .175], [.010, 0, .175, .175], [.0, 0, .21, .21]], [[.340, 0, .006, .006], [.300, 0, .020, .020], [.262, 0, .012, .012], [.212, 0, .010, .010]]],
  6: [15, 15, [[1.52, 0, .01, .01], [1.49, 0, .10, .10], [1.38, 0, .175, .175], [1.24, 0, .165, .165], [1.11, 0, .080, .080], [1.05, 0, .012, .012]], rod(-.02, 1.06, .006)],
  7: [15, 15, [[.300, .02, .01, .01], [.285, .02, .080, .080], [.235, .02, .125, .125], [.180, .02, .125, .125], [.130, .02, .080, .080], [.110, .02, .03, .03]], [[.150, .02, .085, .085], [.060, .015, .045, .045], [-.06, 0, .020, .020], [-.12, 0, .026, .026]]],
  8: [12, 12, [[-.385, .01, .02, .02], [-.420, .01, .195, .055], [-.440, .01, .225, .065], [-.700, .01, .225, .065], [-.720, .01, .195, .055], [-.722, .01, .02, .02]], NONE],
  9: [0, 0, [[.075, 0, .16, .18], [.105, 0, .245, .270], [.050, 0, .310, .335], [-.020, 0, .310, .335], [-.075, 0, .245, .270], [-.045, 0, .16, .18]], NONE],
  10: [16, 16, [[.10, 0, .025, .025], [-1.2, 0, .024, .024], [-2.45, 0, .022, .022], [-2.62, 0, .11, .020], [-3.25, 0, .13, .016], [-3.30, 0, .09, .010]], NONE],
  11: [14, 14, [[1.36, 0, .03, .02], [1.30, 0, .13, .025], [1.20, 0, .14, .030], [1.08, 0, .13, .030], [1.04, 0, .10, .030], [1.02, 0, .02, .02]], rod(-.25, 1.05, .017)],
  12: [17, 17, [[.045, 0, .20, .20], [.040, 0, .215, .215], [.020, 0, .215, .215], [.010, 0, .205, .205], [.004, 0, .15, .15], [.0, 0, .02, .02]], [[.150, .06, .038, .038], [.120, .06, .042, .042], [.080, .06, .040, .040], [.046, .06, .034, .034]]],
  13: [14, 14, [[.30, 0, .075, .075], [.27, 0, .058, .058], [.20, 0, .125, .125], [.08, 0, .150, .150], [-.05, 0, .115, .115], [-.12, 0, .05, .05]], NONE],
  14: [12, 10, [[-.33, .30, .006, .006], [-.332, .29, .022, .022], [-.338, .24, .022, .022], [-.340, .22, .010, .010], [-.350, .10, .010, .010], [-.36, 0, .010, .010]], [[-.33, .30, .016, .016], [-.338, .24, .016, .016], [-.340, .20, .010, .010], [-.36, 0, .010, .010]]],
  15: [12, 12, [[-.28, .02, .012, .012], [-.30, .02, .016, .016], [-.34, .02, .016, .016], [-.38, .02, .016, .016], [-.42, .02, .012, .012], [-.46, .02, .010, .010]], NONE],
  16: [12, 12, [[-.300, .03, .02, .02], [-.316, .035, .040, .028], [-.350, .04, .046, .024], [-.400, .046, .052, .020], [-.450, .052, .058, .016], [-.452, .052, .01, .01]], NONE],
  17: [15, 15, [[.200, .02, .006, .006], [.190, .02, .026, .026], [.160, .02, .046, .046], [.125, .02, .050, .050], [.100, .02, .040, .040], [.095, .02, .02, .02]], [[.115, .02, .036, .036], [.060, .02, .022, .022], [.010, .02, .012, .012], [-.05, .02, .004, .004]]],
};
const WARD = () => { const d = new Float32Array(11 * 64 * 4); for (const h in HATS) [...HATS[h][0], ...HATS[h][1]].forEach((r, i) => d.set(r, (h * 11 + i) * 4)); for (const c in THINGS) { const [a, b, A, B] = THINGS[c], o = (32 + +c) * 11; [...A, ...B].forEach((r, i) => d.set(r, (o + i) * 4)); d.set([a, b, 0, 0], (o + 10) * 4); } const t = new THREE.DataTexture(d, 11, 64, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };
// iA: pose, the pose it's turning into, how far, where in the step. iB: who they are, the ground, skirt plus a hundred times how tall, skin. iC: effort, head round, head up, whatever the pose wants.
// iD: how tall on the page, hat, hat's inks and what's on the face, what they've brought. iE: top, bottom, sleeves and legs and feet, inks of what they've brought
const BODY_HEAD = /* glsl */`
in vec4 iA,iB,iC,iD,iE;uniform highp sampler2D uWard;
struct PS{vec3 pl,sp,hd,fl,fr,hl,hr,oar,pr;vec2 fp;float tw;};
const float TH=.43,SH=.42,UA=.285,FA=.25;float KD=1.;
mat3 tilt(float t){float c=cos(t),s=sin(t);return mat3(c,-s,0.,s,c,0.,0.,0.,1.);}
mat3 roll(float t){float c=cos(t),s=sin(t);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}
mat3 yaw(float t){float c=cos(t),s=sin(t);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}
mat3 bone(vec3 dn,vec3 fw){vec3 y=-normalize(dn),x=normalize(fw-y*dot(fw,y)+vec3(0.,0.,1e-4));return mat3(x,y,cross(x,y));}
vec3 ik(vec3 a,inout vec3 c,float l1,float l2,vec3 pole){vec3 d=c-a;float L=length(d)+1e-5;vec3 u=d/L;float m=(l1+l2)*.998;if(L>m){c=a+u*m;L=m;}float x=(l1*l1-l2*l2+L*L)/(2.*L),h=sqrt(max(0.,l1*l1-x*x));vec3 q=normalize(pole-u*dot(pole,u)+vec3(1e-4,0.,0.));return a+u*x+q*h;}
void step_(float p,float a,float b,float up,out vec3 f,out float pt){p=fract(p);if(p<.62){float t=p/.62;f=vec3(mix(a,b,t),.06+.10*smoothstep(.6,1.,t),0.);pt=.75*smoothstep(.6,1.,t);}else{float t=(p-.62)/.38;f=vec3(mix(b,a,t*t*(3.-2.*t)),.06+.10*(1.-t)+up*sin(t*3.14159),0.);pt=.75*(1.-t)-.25*sin(t*3.14159);}}
PS pose(int t,float ph,float sd,float ef,float x4){
  PS s;s.tw=0.;s.hd=vec3(0.);s.fp=vec2(0.);s.oar=vec3(0.,-1.,0.);s.pr=vec3(-.6,-.7,.5);float r1=fract(sd*7.13),r2=fract(sd*13.7),r3=fract(sd*29.3),sg=r1<.5?-1.:1.;
  s.pl=vec3(0.,.925,0.);s.sp=vec3(0.,.04,0.);s.fl=vec3(.02,.06,-.10);s.fr=vec3(-.02,.06,.10);s.hl=vec3(.04,.70,-.27);s.hr=vec3(.04,.70,.27);
  if(t==0){
    step_(ph,.24,-.50,.12,s.fl,s.fp.x);step_(ph+.5,.24,-.50,.12,s.fr,s.fp.y);s.fl.z=-.10;s.fr.z=.10;
    float bob=.02*sin(ph*12.566);s.pl=vec3(.02,.80-.06*ef+bob-.04*r2,0.);float ln=.34+.30*ef+.26*(r2-.5);s.sp=vec3(ln*.7,ln+.10,0.);
    s.hl=vec3(.60,.95/KD,x4*.20);s.hr=vec3(.24,.92/KD,x4*.20);if(r3>.5){vec3 h=s.hl;s.hl=s.hr;s.hr=h;}
    s.tw=.16*sin(ph*6.283)+x4*.22*(r3>.5?1.:-1.);s.hd=vec3(-.46+.6*r1*r1,.5*(r3-.5),0.);
  }else if(t==1){
    float sw=.012*sin(ph*6.283);s.pl=vec3(sw,.925,.02*sg);s.fl=vec3(.05*r2,.06,-.10-.04*r3);s.fr=vec3(-.05*r2+.06*r1,.06,.10+.04*r1);s.sp=vec3(0.,.04-.05*r2,.03*sg);
    if(r3<.25){s.hl=vec3(.08,.98,-.20);s.hr=vec3(.08,.98,.20);}else if(r3<.42){s.hl=vec3(.22,1.18,.10);s.hr=vec3(.24,1.12,-.10);}else if(r3<.52){s.hr=vec3(.16,1.62,.10);s.hd=vec3(-.1,0.,0.);}
  }else if(t==2){s.pl=vec3(0.,.13,0.);s.sp=vec3(-.15,.28+.2*r1,0.);s.fl=vec3(.52,.06,-.13);s.fr=vec3(.60-.12*r2,.06,.13);s.hl=vec3(.40,.44,-.10);s.hr=vec3(.42,.42,.10);s.hd=vec3(.2*r2,.6*(r3-.5),0.);
    if(r1>.6){s.sp.y=-.42;s.hl=vec3(-.42,.04,-.24);s.hr=vec3(-.40,.04,.26);}
  }else if(t==3){ // waiting. Every so often there might be something coming, and up they go on their toes
    float b=x4,sw=.02*sin(ph*6.283+r2*6.);s.pl=vec3(sw,.925+.035*b,.03*sg*(1.-b));s.fp=vec2(.35*b);s.fl=vec3(.03,.06+.05*b,-.10-.05*r3);s.fr=vec3(-.03+.07*r1,.06+.05*b,.10+.05*r2);s.sp=vec3(0.,.05-.03*b,.05*sg*(1.-b));
    s.hr=mix(vec3(.27,1.06+.08*r2,.08),vec3(.20,1.70+.14*r1,.17),b);s.hl=r3<.35?vec3(.24,1.02,-.02):r3<.6?vec3(.05,.98,-.21):vec3(.05,.70,-.27);s.hd=vec3(mix(.42-.25*r2,-.22,b),.5*(r1-.5)*(1.-b),0.);s.tw=.10*sg*(1.-b);
  }else if(t==4){float j=abs(sin(ph*6.283));s.pl=vec3(0.,.93+.10*j,0.);s.fl=vec3(0.,.06+.10*j,-.11);s.fr=vec3(.02,.06+.10*j,.11);s.fp=vec2(.6*j);s.sp=vec3(0.,-.06,0.);s.hl=vec3(.06,1.86+.1*j,-.26);s.hr=vec3(.08,1.90+.1*j,.24);s.hd=vec3(-.2,0.,0.);
  }else if(t==5){s.pl=vec3(-.02,.90,0.);s.fl=vec3(0.,.06,-.12);s.fr=vec3(.04,.06,.12);s.sp=vec3(.05,.35,0.);s.hl=vec3(.16,1.60,-.13);s.hr=vec3(.16,1.60,.13);s.hd=vec3(.45,0.,0.);
  }else if(t==6){float a=ph*6.28318,c=cos(a),d=sin(a);s.pl=vec3(0.,.12,0.);s.fl=vec3(.62,.02,-.11);s.fr=vec3(.62,.02,.11);s.fp=vec2(-.5);float ln=.06+.36*c;s.sp=vec3(ln*.6,ln,0.);s.hl=vec3(.38+.20*c,.62-.10*d,x4*.16-.10);s.hr=vec3(.38+.20*c,.62-.10*d,x4*.16+.10);s.oar=vec3(-.34*c,-.34+.17*d,x4);s.hd=vec3(-.1,.7*(r3-.5),0.);
  }else if(t==7){step_(ph,.30,-.30,.10,s.fl,s.fp.x);step_(ph+.5,.30,-.30,.10,s.fr,s.fp.y);s.fl.z=-.08;s.fr.z=.08;s.pl.y=.89+.02*sin(ph*12.566);s.sp=vec3(.02,.05+.05*r1,0.);float g=sin(ph*6.283+.6);s.hl=vec3(.06+.24*g,.76,-.24);s.hr=vec3(.06-.24*g,.76,.24);s.tw=.12*g;
    if(x4>1.5){s.hr=vec3(.20,1.14,.13);}else if(x4>.5){s.hl=vec3(.36,1.04,-.17);s.hr=vec3(.36,1.04,.17);s.tw=0.;}
  }else if(t==8){float w=.04*sin(ph*6.283);s.pl=vec3(-.10,.80,0.);s.fl=vec3(.18,.06,-.14);s.fr=vec3(-.30,.10,.14);s.fp=vec2(0.,.4);s.sp=vec3(.55,.85,0.);s.hl=vec3(.52,.74+w,-.12);s.hr=vec3(.36,.90+w,.12);s.hd=vec3(.1,0.,0.);
  }else if(t==9){float w=.02*sin(ph*6.283);s.pl=vec3(-.16,.44,0.);s.fl=vec3(.26,.06,-.15);s.fr=vec3(-.52,.08,.12);s.fp=vec2(0.,1.2);s.sp=vec3(.72,1.18+w,.0);s.hl=vec3(.40,.47,-.20);s.hr=vec3(.72,.62+w,.05);s.hd=vec3(.36,0.,0.);
  }else if(t==10){float w=.5+.5*sin(ph*6.283);s.pl=vec3(0.,.925+.03*w,0.);s.fp=vec2(.3*w);s.fl=vec3(.05,.06+.04*w,-.12);s.fr=vec3(-.03,.06+.04*w,.12);s.sp=vec3(0.,.02-.06*x4,0.);s.hl=vec3(.36,mix(1.02,1.74,x4)+.02*w,-.17);s.hr=vec3(.36,mix(1.02,1.74,x4)+.02*w,.17);s.hd=vec3(mix(.15,-.12,x4),0.,0.);
  }else if(t==11){s.hr=vec3(.26,1.22,.12);s.hl=vec3(.26,.94,.10);s.sp.y=-.04;s.hd=vec3(.30,0.,0.);
  }else if(t==12){float a=ph*6.28318;s.fl=vec3(.12,.06,-.20);s.fr=vec3(-.06,.06,.20);s.pl.y=.88;s.sp=vec3(.05,.22,0.);s.tw=.25*sin(a);s.hl=vec3(.40,1.14+.42*max(0.,sin(a)),-.20);s.hr=vec3(.40,1.14+.42*max(0.,-sin(a)),.20);s.hd=vec3(.1,0.,0.);
  }else if(t==13){step_(ph,.24,-.34,.07,s.fl,s.fp.x);step_(ph+.5,.24,-.34,.07,s.fr,s.fp.y);s.fl.z=-.09;s.fr.z=.09;s.pl=vec3(0.,.86+.015*sin(ph*12.566),0.);s.sp=vec3(.25,.50,0.);s.sp-=x4*vec3(.20,.34,0.);s.hl=vec3(.40+.08*x4,.70+.66*x4,-.27);s.hr=vec3(.40+.08*x4,.70+.66*x4,.27);s.hd=vec3(-.22+.34*x4,0.,0.);
  }else if(t==14){s.hr=vec3(.52,1.40+.03*sin(ph*6.283),.16);s.sp.y=.0;s.hl=vec3(.06,.98,-.22);
  }else if(t==15){float a=.5+.5*sin(ph*6.28318);s.fl=vec3(.22,.06,-.14);s.fr=vec3(-.24,.06,.14);s.pl=vec3(0.,.84,0.);s.sp=vec3(.35,mix(.95,.35,a),0.);s.tw=-.5*a;s.hl=mix(vec3(.62,.55,.02),vec3(.58,1.15,-.20),a);s.hr=mix(vec3(.18,.85,.18),vec3(.10,1.05,.16),a);
  }else if(t==17){float a=sin(ph*22.);s.pl=vec3(-.02,.92,0.);s.fl=vec3(.12,.06,-.11);s.fr=vec3(-.08,.06,.12);s.sp=vec3(-.02,-.10,.02);s.hr=vec3(.185+.012*a,1.572,.105+.05*a);s.pr=vec3(.45,-.45,.8);s.hl=vec3(-.02,.97,-.24);s.hd=vec3(-.16,.05*a,0.);
  }else{s.pl=vec3(-.10,.35,0.);s.fl=vec3(.50,.06,-.12);s.fr=vec3(.58,.06,.13);s.sp=vec3(-.34,-.48,0.);s.hl=vec3(.20,.56,-.12);s.hr=vec3(.24,.55,.10);s.hd=vec3(.40,0.,0.);}
  return s;}
void gone(inout vec3 p){p=vec3(0.,.5,0.);}
void body(inout vec3 p,inout vec3 n,vec4 k,float v,out float ly){
  ly=p.y;int b=int(k.z+.5);if(k.w>7.5&&k.w<9.5){float s_=max(step(.968,fract(uTime*.19+iB.x*3.)),int(iA.x+.5)==16&&iA.z<.5?1.-iC.w:0.);p.y=mix(p.y,.170+(p.y-.170)*.10,s_);p.x-=.0035*s_;}KD=max(.4,floor(iB.z)*.01);float sk_=fract(iB.z);if(v>.5&&abs(v-iD.w)>.5){gone(p);return;}
  if(b>=20){bool ht=b<22;int id=int((ht?iD.y:iD.w)+.5);if(id==0){gone(p);return;}int rw=ht?id:32+id,o_=b==20||b==22?0:b==21?7:6,m_=b==20?6:b==22?5:3,i=int(p.y+.5);
    vec4 R=texelFetch(uWard,ivec2(o_+i,rw),0),U=texelFetch(uWard,ivec2(o_+max(0,i-1),rw),0),D=texelFetch(uWard,ivec2(o_+min(m_,i+1),rw),0);if(R.z<=0.){gone(p);return;}
    float C=p.x,S=p.z,dr=((D.z-U.z)+(D.w-U.w))*.5/max(1e-3,U.x-D.x);p=vec3(R.y+C*R.z,R.x,S*R.w);n=normalize(vec3(C*R.w,dr*min(R.z,R.w),S*R.z)+vec3(0.,1e-5,0.));ly=p.y;if(ht)b=2;else{vec4 q=texelFetch(uWard,ivec2(10,rw),0);b=int((b==22?q.x:q.y)+.5);}}
  int ta=int(iA.x+.5),tb=int(iA.y+.5);PS s=pose(ta,iA.w,iB.x,iC.x,iC.w);if(iA.z>.001){PS q=pose(tb,iA.w,iB.x,iC.x,iC.w);float t=iA.z;s.pl=mix(s.pl,q.pl,t);s.sp=mix(s.sp,q.sp,t);s.hd=mix(s.hd,q.hd,t);s.fl=mix(s.fl,q.fl,t);s.fr=mix(s.fr,q.fr,t);s.hl=mix(s.hl,q.hl,t);s.hr=mix(s.hr,q.hr,t);s.fp=mix(s.fp,q.fp,t);s.tw=mix(s.tw,q.tw,t);s.oar=mix(s.oar,q.oar,t);s.pr=mix(s.pr,q.pr,t);}
  s.hd.xy+=iC.zy;const vec3 X=vec3(1.,0.,0.);float g_=fract(iB.x*47.7),wd=mix(.90,1.34,g_*g_*g_);
  if((b==3||b==4||b==6||b==7)&&sk_>.03)p.xz*=mix(.55,1.,smoothstep(sk_-.08,sk_+.01,(b==3||b==6?0.:.5)-ly*1.16));
  mat3 rp=tilt(s.sp.x),rc=tilt(s.sp.y)*roll(s.sp.z)*yaw(s.tw);vec3 W=s.pl+rp*vec3(0.,.10,0.);mat3 r=mat3(1.);vec3 o=vec3(0.);
  if(b==0){r=rp;o=s.pl;p.xz*=wd;}else if(b==1){r=rc;o=W;p.xz*=vec2(wd,mix(1.,wd,.6));}else if(b==2){p*=1.+max(0.,.92-KD)*.9;o=W+rc*vec3(.012,.42,0.);r=tilt(s.sp.y*.30+s.hd.x)*yaw(s.hd.y);}
  else if(b<=8||b==13){
    vec3 hl=s.pl+rp*vec3(0.,-.02,-.085),hr=s.pl+rp*vec3(0.,-.02,.085),al=s.fl,ar=s.fr;vec3 kl=ik(hl,al,TH,SH,vec3(1.,.15,-.16)),kr=ik(hr,ar,TH,SH,vec3(1.,.15,.16));
    if(b==3){r=bone(kl-hl,X);o=hl;}else if(b==4){r=bone(al-kl,X);o=kl;}else if(b==5){r=tilt(s.fp.x);o=al;}
    else if(b==6){r=bone(kr-hr,X);o=hr;}else if(b==7){r=bone(ar-kr,X);o=kr;}else if(b==8){r=tilt(s.fp.y);o=ar;}
    else{if(sk_<.02){gone(p);return;}float t=-p.y,u=t*sk_,fl=floor(iE.z/512.)*.052+(wd-1.)*.10;vec3 a_=u<.5?mix(hl,kl,u*2.):mix(kl,al,u*2.-1.),b_=u<.5?mix(hr,kr,u*2.):mix(kr,ar,u*2.-1.),c_=(a_+b_)*.5,dn=normalize(mix(kl+kr-hl-hr,al+ar-kl-kr,smoothstep(.35,.65,u))+vec3(0.,-1e-3,0.)),fx=normalize(vec3(-dn.y,dn.x,0.));
      float an_=atan(p.z,p.x),fo=u*(.075*sin(an_*8.+iB.x*9.)+.05*sin(an_*13.+iB.x*23.)),df=u*(.60*cos(an_*8.+iB.x*9.)+.65*cos(an_*13.+iB.x*23.));vec2 r_=normalize(p.xz);p.xz*=1.+fo;float rx=.124+(.03+fl*2.2)*t*(sk_+.08),rz=.160+(.03+fl*2.)*t*(sk_+.08);vec3 q=c_+fx*p.x*(abs(dot(a_-b_,fx))*.38+rx)+vec3(0.,0.,1.)*p.z*(abs(a_.z-b_.z)*.25+rz);q.y=max(q.y,.015);vec2 m_=r_-vec2(-r_.y,r_.x)*df*.9;n=normalize(fx*m_.x*rz+vec3(0.,0.,m_.y*rx)+vec3(0.,.02+fl,0.));p=q;return;}
  }else if(b==14){vec3 d=s.hl-s.hr;r=bone(-d,vec3(.3,1.,0.));o=s.hr;}else if(b==15){o=s.hr;}else if(b==16){o=(s.hl+s.hr)*.5;r=bone(s.oar,X);}else if(b==17){o=(s.hl+s.hr)*.5+vec3(.04,.02,0.);}
  else{vec3 Sl=W+rc*vec3(0.,.345,-.18),Sr=W+rc*vec3(0.,.345,.18),hl=s.hl,hr=s.hr;vec3 el=ik(Sl,hl,UA,FA,vec3(-.6,-.7,-.5)),er=ik(Sr,hr,UA,FA,s.pr);
    if(b==9){r=bone(el-Sl,X);o=Sl;}else if(b==10){r=bone(hl-el,X);o=el;}else if(b==11){r=bone(er-Sr,X);o=Sr;}else{r=bone(hr-er,X);o=er;}}
  p=o+r*p;n=r*n;
}
// what each bit's made of: [skin, and how much of it is covered; how tall on the page; inks and pattern]
vec3 dress(vec4 k){int b=int(k.z+.5);int l_=int(iE.z+.5),sl=l_&3,lg=(l_>>2)&3,ft=(l_>>4)&31;float c=1.,q=iE.x;
  if(b==9||b==11)c=sl==1?3.:sl==2?1.:0.;else if(b==10||b==12)c=sl==2?2.:0.;else if(b==0||b==13)q=iE.y;else if(b==3||b==6){q=iE.y;c=lg==1?4.:lg==2?1.:7.;}else if(b==4||b==7){q=iE.y;c=lg==2?1.:0.;}else if(b==5||b==8){q=float(ft);c=ft==31?0.:1.;}
  else if(b==2){q=iD.z;c=0.;}else if(b==20)q=mod(iD.z,32.);else if(b==21)q=mod(floor(iD.z/32.),32.);else if(b==22)q=iE.w;else if(b==23)q=mod(floor(iE.w/32.),32.);
  if(k.w>8.5&&k.w<9.5)c=5.;else if(k.w>7.5&&k.w<8.5)c=6.;else if(k.w>6.5&&k.w<7.5){c=1.;q=iE.w;}return vec3(clamp(iB.w,0.,1.)*.98+c,iD.x,q);}`;
// a stack of ovals: [y, x, z, rx, rz]
Build.prototype.loft = function (S, seg, { cap = 3, bump } = {}) {
  const b = this.count, n = S.length, q = V(), m = V();
  for (let i = 0; i < n; i++) { const [y, cx, cz, rx, rz] = S[i], a = S[Math.max(0, i - 1)], c = S[Math.min(n - 1, i + 1)], dy = a[0] - c[0] || 1e-3, dr = ((c[3] - a[3]) + (c[4] - a[4])) / 2 / dy;
    for (let j = 0; j <= seg; j++) { const t = j / seg * TAU, C = Math.cos(t), D = Math.sin(t), k = bump ? 1 + bump(t, y) : 1; q.set(cx + C * rx * k, y, cz + D * rz * k); m.set(C * rz, dr * Math.min(rx, rz), D * rx).normalize(); this.v(q, m, this.vr || 0, j / seg); } }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = b + i * (seg + 1) + j, d = a + seg + 1; this.i.push(a, a + 1, d, a + 1, d + 1, d); }
  for (const [on, i, s] of [[cap & 1, 0, 1], [cap & 2, n - 1, -1]]) if (on) { const c = this.v(q.set(S[i][1], S[i][0], S[i][2]), m.set(0, s, 0), this.vr || 0, 0), o = this.count; for (let j = 0; j <= seg; j++) { const t = j / seg * TAU; this.v(q.set(S[i][1] + Math.cos(t) * S[i][3], S[i][0], S[i][2] + Math.sin(t) * S[i][4]), m, this.vr || 0, 0); if (j) s > 0 ? this.i.push(c, o + j, o + j - 1) : this.i.push(c, o + j - 1, o + j); } }
  return this;
};
// q: -1 only good for a shadow, 0 a long way off, 1 middling, 2 close to, 3 face to face
function person(q) {
  const b = new Build(), sg = q < 0 ? 3 : [4, 6, 12, 20][q], th = (a, i, j) => q > 1 ? a : a.filter((_, n) => (q === 1 && j || i).includes(n)), bone = (k, z = 1, part = 1, v = 0) => { b.as(343); b.part = q > 1 ? part : 1; b.z = k; b.w = z; b.vr = v; return b; };
  const lg = q < 0 ? 2 : q ? Math.max(5, sg - 2) : 3, sl = q < 0 ? 2 : q ? Math.max(5, sg - 3) : 3;
  bone(1).loft(th([[.44, .012, 0, .046, .046], [.385, .004, 0, .055, .075], [.355, 0, 0, .085, .165], [.30, .006, 0, .108, .178], [.22, .012, 0, .118, .158], [.12, .008, 0, .10, .130], [0, 0, 0, .092, .122]], q < 0 ? [2, 6] : [1, 2, 6], [1, 2, 3, 5, 6]), sg, { cap: 0 });
  if (q >= 0) bone(0, 1, 6).loft(th([[.12, 0, 0, .098, .128], [.02, -.005, 0, .112, .150], [-.08, -.005, 0, .115, .155]], [0, 2], [0, 1, 2]), sg, { cap: 0 });
  { const n = q < 1 ? 1 : [0, 2, 5, 12][q], S = []; for (let i = 0; i <= n; i++) S.push([-i / n, 0, 0, 1, 1]); bone(13, 1, 2).loft(S, [3, 5, 8, 18, 44][q + 1], { cap: 0 }); }
  if (q < 3) bone(2, q > 0 ? 10 : 0).loft(th([[.272, -.005, 0, .02, .018], [.262, -.006, 0, .055, .046], [.225, -.004, 0, .090, .070], [.17, 0, 0, .098, .076], [.11, .008, 0, .090, .068], [.065, .022, 0, .066, .050], [.045, .02, 0, .045, .040], [-.02, 0, 0, .044, .044]], q < 0 ? [1, 7] : [1, 4, 7], [0, 2, 3, 4, 5, 7]), sg, { cap: 0 });
  else { // a proper face
    bone(2, 0).loft([[.045, .02, 0, .050, .046], [.0, .006, 0, .045, .045], [-.03, 0, 0, .050, .055]], 18, { cap: 0 });
    const g = (x, c, w) => Math.exp(-(((x - c) / w) ** 2)), f = (u, v) => { const la = (v - .5) * PI, lo = (u - .5) * TAU, cy = Math.sin(la), ch = Math.cos(la), a = Math.abs(lo); let r = 1;
      r += .30 * g(a, 0, .13) * g(la, -.13, .13) + .16 * g(a, 0, .10) * g(la, .10, .20) + .06 * g(a, .30, .22) * g(la, .26, .10) - .13 * g(a, .38, .15) * g(la, .10, .10) + .05 * g(a, .62, .20) * g(la, -.14, .18) + .07 * g(a, 0, .26) * g(la, -.47, .07) - .04 * g(a, 0, .26) * g(la, -.55, .045) + .07 * g(a, 0, .24) * g(la, -.63, .07) + .13 * g(a, 0, .26) * g(la, -.95, .16) + .14 * g(a, 1.62, .10) * g(la, .02, .22) - .06 * g(a, .75, .22) * g(la, -.50, .22);
      const jaw = cy < 0 ? 1 - .24 * cy * cy : 1; return V(.004 + .096 * ch * Math.cos(lo) * r + (cy < 0 ? .012 * -cy : -.006 * cy), .158 + .120 * cy * (cy < 0 ? 1.02 : 1), .080 * ch * Math.sin(lo) * r * jaw); };
    bone(2, 11); const t0 = b.t.length; b.sheet((u, v) => f(u, v), 48, 34, { billow: () => 2 }); for (let i = t0; i < b.t.length; i += 2) { b.t[i + 1] = b.t[i] + .5; b.t[i] = 0; }
    for (const s of [-1, 1]) { const e0 = b.t.length; bone(2, 9, 20 + s); b.geo(new THREE.SphereGeometry(.0165, 12, 8), at(.0785, .171, .031 * s), 343, 21 + s); b.w = 8; b.geo(new THREE.SphereGeometry(.0098, 10, 6), at(.0880, .170, .0315 * s), 343, 23 + s); for (let i = e0; i < b.t.length; i += 2) b.t[i] = 0; }
  }
  if (q === 2) bone(2, 0).loft([[.165, .092, 0, .008, .008], [.125, .110, 0, .020, .014], [.112, .098, 0, .012, .012]], 5);
  // rings for the wardrobe to bend: hat, what's under it, and whatever's been brought along
  const hoop = (k, rows, seg, part) => { bone(k, 1, part); const o = b.count, n = seg + 1; for (const y of rows) for (let j = 0; j <= seg; j++) { const t = j / seg * TAU; b.v(V(Math.cos(t), y, Math.sin(t)), UPY, 0, j / seg); } for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < seg; j++) { const a = o + i * n + j; b.i.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); } };
  hoop(20, q < 0 ? [1, 3, 6] : q ? [0, 1, 2, 3, 4, 5, 6] : [1, 3, 5], q < 0 ? 3 : [4, 6, 14, 26][q], 7); if (q > 0) hoop(21, [0, 1, 2, 3], [0, 5, 10, 20][q], 8);
  hoop(22, q < 1 ? [0, 2, 4] : [0, 1, 2, 3, 4, 5], [4, 6, 10, 16, 28][q + 1], 9); hoop(23, q < 1 ? [0, 3] : [0, 1, 2, 3], [2, 3, 4, 8, 12][q + 1], 10);
  for (const s of [0, 1]) {
    bone(3 + s * 3, 1, 6).loft(th([[.02, 0, 0, .080, .080], [-.10, .004, 0, .080, .078], [-.26, .004, 0, .066, .064], [-.43, 0, 0, .054, .054]], [0, 3], [0, 3]), lg, { cap: 0 });
    bone(4 + s * 3, 1, 6).loft(th([[.03, .004, 0, .052, .052], [-.10, -.012, 0, .058, .054], [-.20, -.008, 0, .050, .046], [-.34, 0, 0, .040, .040], [-.43, 0, 0, .042, .042]], [1, 4], [0, 4]), lg, { cap: 0 });
    if (q >= 0) { bone(5 + s * 3, 1, 11 + s); if (q) b.loft(th([[.02, -.015, 0, .036, .034], [-.02, .02, 0, .075, .038], [-.045, .045, 0, .105, .045], [-.058, .05, 0, .108, .046]], [], [0, 2, 3]), sg, { cap: q > 1 ? 3 : 0 }); else b.loft([[.0, .02, 0, .05, .036], [-.058, .05, 0, .108, .046]], 3, { cap: 0 }); }
    bone(9 + s * 2, 1, 4 + s).loft(th([[.03, 0, 0, .035, .035], [-.01, 0, 0, .054, .054], [-.12, 0, 0, .049, .047], [-.285, 0, 0, .039, .039]], [1, 3], [0, 1, 3]), sl, { cap: q > 1 ? 1 : 0 });
    bone(10 + s * 2, 1, 4 + s).loft(th([[.02, 0, 0, .039, .039], [-.08, 0, 0, .042, .040], [-.25, 0, 0, .029, .030], [-.30, .004, 0, .034, .022], [-.36, .01, 0, .030, .018], [-.39, .012, 0, .012, .010]], [0, 4], [0, 2, 3, 5]), sl, { cap: 0 });
    if (q === 3) for (let f = 0; f < 4; f++) bone(10 + s * 2, 1, 4 + s).loft([[-.33, .02 - f * .016, 0, .0085, .009], [-.375, .024 - f * .016, .006, .008, .008], [-.415, .02 - f * .014, .014, .007, .007]], 6);
  }
  if (q > 0) { bone(12, 7, 9, CARRY.lens); const g = new THREE.TorusGeometry(.085, .012, q < 2 ? 3 : 8, q < 2 ? 9 : 40), c0 = b.count; b.geo(g, new THREE.Matrix4().makeTranslation(.02, -.545, 0).multiply(new THREE.Matrix4().makeRotationY(PI / 2)), 343, 9); for (let i = c0; i < b.count; i++) b.t[i * 2] = CARRY.lens; }
  return b.done();
}

// ---- the wardrobe. Whatever they had on when it started loading
const k_ = (a, b = 'white', pat = 'plain') => INK[a] + 32 * INK[b] + 1024 * CUT_[pat], limb = (sleeve, leg, foot, flare = 0) => sleeve + 4 * leg + 16 * INK[foot] + 512 * flare;
const BRIGHT = ['coral', 'mustard', 'cobalt', 'pink', 'green', 'lilac', 'orange', 'sky', 'mint', 'plum', 'red'], SOFT = ['pink', 'sky', 'mint', 'lilac', 'cream', 'mustard', 'coral'];
function wardrobe(rr) {
  const pick = a => a[Math.floor(rr() * a.length)], two = (a = BRIGHT, b = ['white', 'cream', 'white', 'navy', 'mustard']) => { const x = pick(a); let y = pick(b); if (x === y) y = 'white'; return [x, y]; };
  // the same clothes above and below
  const all = (code, rest) => ({ top: code, bot: code, ...rest });
  const W = {
    pyjamas() { const [a, b] = pick([['cobalt', 'white'], ['coral', 'cream'], ['mint', 'white'], ['pink', 'white'], ['lilac', 'white'], ['sky', 'white'], ['mustard', 'cream'], ['navy', 'sky'], ['red', 'white']]); return all(k_(a, b, pick(['stripes', 'stripes', 'dots', 'check'])), { lb: limb(2, 2, pick(['pink', 'white', 'coal', 'sky'])), ...(rr() < .4 ? { hat: 'night', hc: [a, 'white'] } : {}) }); },
    gown() { const [a, b] = pick([['coral', 'cream'], ['plum', 'pink'], ['lilac', 'white'], ['sky', 'white'], ['mustard', 'brown'], ['pink', 'white'], ['cobalt', 'mustard'], ['green', 'cream'], ['white', 'sky'], ['red', 'navy']]); return all(k_(a, b, 'gown'), { sk: .70 + .1 * rr(), lb: limb(2, 0, pick(['pink', 'white', 'mustard'])), ...(rr() < .3 ? { hat: 'towel', hc: [pick(['white', b, 'pink'])] } : {}) }); },
    office() { return { top: k_(pick(['white', 'white', 'sky', 'pink', 'cream', 'lilac']), pick(['red', 'navy', 'green', 'mustard', 'plum', 'cobalt']), 'tie'), bot: k_(pick(['navy', 'coal', 'brown', 'denim', 'grey'])), lb: limb(pick([2, 2, 1]), 2, pick(['black', 'brown'])), face: pick([0, 0, 2, 2]) }; },
    suit() { const a = pick(['navy', 'coal', 'plum', 'cobalt', 'green', 'brown']); return all(k_(a, pick(['red', 'mustard', 'pink', 'sky', 'mint']), 'jacket'), { bot: k_(a), lb: limb(2, 2, 'black') }); },
    bride() { return all(k_('white', 'cream'), { sk: .98, lb: limb(pick([0, 2]), 0, 'white', 3), hat: 'veil', hc: ['snow'], carry: 'flowers', cc: ['pink', 'green'], w: 1 }); },
    hivis() { return { top: k_(pick(['lemon', 'lemon', 'orange']), 'silver', 'hivis'), bot: k_(pick(['navy', 'orange', 'coal']), 'silver', 'hivis'), lb: limb(2, 2, 'brown'), hat: 'hard', hc: [pick(['white', 'mustard', 'cobalt', 'orange'])] }; },
    diver() { return all(k_('cream', 'brass', 'armour'), { bot: k_('cream', 'brown'), lb: limb(2, 2, 'coal'), hat: 'diver', hc: ['brass'], s: 1.05 }); },
    chef() { return { top: k_('white', 'coal', 'buttons'), bot: k_('coal', 'white', 'check'), lb: limb(2, 2, 'black'), hat: 'chef', hc: ['white'], face: pick([0, 3, 3, 0]) }; },
    towel() { const a = pick(['pink', 'white', 'sky', 'mint', 'coral', 'mustard']); return all(k_(a, a === 'white' ? 'cobalt' : 'white', 'towel'), { sk: .52, lb: limb(0, 0, 'skin'), ...(rr() < .6 ? { hat: 'towel', hc: [a] } : rr() < .5 ? { hat: 'swim', hc: [pick(['coral', 'cobalt', 'mustard'])] } : {}) }); },
    knight() { return all(k_('silver', 'coal', 'armour'), { lb: limb(2, 2, 'silver'), hat: 'helm', hc: ['silver', pick(['red', 'cobalt', 'mustard'])], s: 1.04 }); },
    tee() { const [a, b] = two(); return { top: k_(a, b, pick(['plain', 'plain', 'hoops', 'dots', 'band'])), bot: k_(pick(['denim', 'denim', 'navy', 'coal', 'cream', 'mustard'])), lb: limb(1, pick([2, 2, 2, 1]), pick(['white', 'red', 'black', 'white'])) }; },
    dress() { const [a, b] = two(); return all(k_(a, b, pick(['dots', 'plain', 'check', 'stripes', 'plain'])), { sk: .46 + .3 * rr(), lb: limb(pick([0, 1, 1, 2]), 0, pick(['red', 'white', 'navy', 'brown']), pick([1, 1, 2])), w: 1 }); },
    jumper() { const [a, b] = two(); return { top: k_(a, b, pick(['band', 'band', 'hoops', 'plain', 'dots'])), bot: k_(pick(['denim', 'coal', 'brown', 'navy', 'plum', 'cream'])), lb: limb(2, 2, pick(['brown', 'black', 'white'])) }; },
    kit() { const [a, b] = pick([['red', 'white'], ['sky', 'white'], ['green', 'mustard'], ['mustard', 'cobalt'], ['cobalt', 'coral'], ['white', 'navy']]); return { top: k_(a, b, pick(['stripes', 'hoops', 'band'])), bot: k_(b), lb: limb(1, 1, 'black') }; },
    onesie() { const a = pick(['pink', 'mint', 'mustard', 'lilac', 'sky', 'orange', 'green']); return all(k_(a, 'white', pick(['plain', 'dots', 'plain'])), { lb: limb(2, 2, a), hat: 'hood', hc: [a] }); },
    rain() { const a = pick(['lemon', 'mustard', 'red', 'cobalt', 'mustard']); return all(k_(a, 'coal', 'buttons'), { sk: .48, lb: limb(2, 2, pick(['green', 'red', 'navy']), 1), hat: 'rain', hc: [a] }); },
    bib() { const [a, b] = two(BRIGHT, ['white', 'white', 'cream', 'mustard']), d = pick(['denim', 'denim', 'green', 'coral', 'mustard']); return { top: k_(pick([a, b]), d, 'bib'), bot: k_(d), lb: limb(pick([1, 2]), 2, pick(['brown', 'white', 'red'])) }; },
    scarfed() { const a = pick(['plum', 'mint', 'pink', 'cobalt', 'mustard', 'coral', 'lilac']), b = pick(['cream', 'navy', 'sky', 'pink', 'white', 'green']); return { top: k_(b, a, pick(['plain', 'dots', 'plain'])), bot: k_(pick([b, a, 'navy']), 'white'), sk: pick([.05, .9, .9, .62]), lb: limb(2, 2, 'brown', 1), hat: 'scarf', hc: [a], w: 1 }; },
    turbaned() { const a = pick(['orange', 'cobalt', 'pink', 'red', 'mustard', 'navy']); return { ...pick([W.office, W.suit, W.tee, W.jumper])(), hat: 'turban', hc: [a], face: 1 }; },
    scrubs() { const a = pick(['mint', 'sky', 'cobalt']); return all(k_(a, 'white'), { lb: limb(1, 2, 'white'), ...(rr() < .5 ? { hat: 'swim', hc: [a] } : {}) }); },
    // by the water
    bather() { const [a, b] = pick([['cobalt', 'white'], ['red', 'white'], ['navy', 'white'], ['coral', 'cream'], ['green', 'white'], ['plum', 'pink'], ['mustard', 'white'], ['navy', 'mustard']]); return all(k_(a, b, pick(['hoops', 'hoops', 'hoops', 'dots', 'plain'])), { lb: limb(pick([1, 2, 2]), pick([1, 2, 1]), pick(['skin', 'white', 'skin'])), ...(rr() < .55 ? { hat: 'swim', hc: [pick(['white', 'red', 'mustard', 'cobalt', 'pink', 'mint'])] } : rr() < .55 ? { hat: 'straw', hc: ['mustard'] } : {}) }); },
    afloat() { return { top: k_('orange', pick(['navy', 'lemon', 'white']), 'panels'), bot: k_(pick(['cobalt', 'white', 'navy', 'coral', 'sky'])), lb: limb(2, pick([1, 2]), 'white') }; },
    sunny() { const [a, b] = two(['coral', 'pink', 'sky', 'mustard', 'mint', 'white'], ['white', 'cobalt', 'red', 'white']); return all(k_(a, b, pick(['dots', 'stripes', 'check'])), { sk: .5 + .3 * rr(), lb: limb(pick([1, 2]), 0, 'white', 2), hat: 'straw', hc: ['blonde'], w: 1 }); },
    // on the way to work
    coat() { const a = pick(['coral', 'mustard', 'cobalt', 'green', 'plum', 'navy', 'red', 'cream', 'orange', 'lilac']); return all(k_(a, pick(['cream', 'red', 'mustard', 'mint', 'pink', 'sky']), pick(['scarf', 'scarf', 'buttons', 'jacket'])), { sk: .46 + .2 * rr(), lb: limb(2, 2, pick(['black', 'brown']), 1), ...(rr() < .4 ? { hat: pick(['bowler', 'bobble', 'cap', 'bowler', 'top']), hc: [pick(['coal', a, 'navy', 'brown']), 'white'] } : {}) }); },
    crew() { const a = pick(['cobalt', 'cobalt', 'denim', 'orange']); return all(k_(a, 'white', 'plain'), { top: k_(pick(['white', 'red', 'mustard']), a, 'bib'), bot: k_(a), lb: limb(2, 2, 'black'), hat: pick(['cap', 'hard']), hc: [pick(['navy', 'red', 'mustard'])] }); },
    // at the stop
    puffer() { const a = pick(['coral', 'mustard', 'cobalt', 'pink', 'green', 'lilac', 'orange', 'sky', 'mint', 'plum', 'red', 'navy']), h = rr(); return { top: k_(a, pick(['white', 'red', 'mustard', 'mint', 'cream', 'navy']), pick(['scarf', 'scarf', 'band', 'plain'])), ...(rr() < .3 ? { bot: k_(a), sk: .34 } : { bot: k_(pick(['denim', 'coal', 'navy', 'brown', 'plum', 'mustard'])) }), lb: limb(2, 2, pick(['brown', 'black', 'white', 'red'])), ...(h < .62 ? { hat: 'bobble', hc: [pick(BRIGHT), pick(['white', 'cream', 'mustard', 'red'])] } : h < .74 ? { hat: 'hood', hc: [a] } : {}) }; },
  };
  const MIX = { all: 'pyjamas pyjamas pyjamas gown gown gown office office suit bride hivis hivis diver chef towel towel knight tee tee tee dress dress dress jumper jumper kit onesie onesie rain bib bib scarfed scarfed turbaned scrubs'.split(' '), sea: 'bather bather bather bather bather afloat afloat sunny sunny tee rain scarfed'.split(' '), work: 'coat coat coat coat coat coat suit office rain scarfed turbaned hivis scrubs jumper'.split(' '), stop: 'puffer puffer puffer puffer puffer puffer coat rain onesie scarfed turbaned'.split(' '), crew: ['crew'] };
  // one person, from the skin out
  return (mixed, o = {}) => {
    const d = W[MIX[mixed] ? pick(MIX[mixed]) : mixed](), t = o.tone ?? rr(), ag = o.age ?? rr(), kid = ag < .13 && !d.s, old = ag > .82, w = d.w ?? (rr() < .5 ? 1 : 0), hair = old ? pick(['snow', 'grey', 'grey', 'snow']) : rr() < .05 ? pick(['pink', 'cobalt', 'green']) : t < .42 ? pick(['dark', 'brown', 'blonde', 'ginger', 'black', 'blonde', 'brown']) : t < .62 ? pick(['black', 'dark', 'black', 'brown']) : 'black';
    const own_ = w ? pick(t > .62 ? ['afro', 'bun', 'long', 'afro', 'tail'] : ['long', 'bun', 'tail', 'long', 'short']) : old ? pick(['short', 'bald', 'cap', 'short']) : pick(t > .62 ? ['short', 'short', 'afro', 'bald'] : ['short', 'short', 'short', 'cap']), hat = d.hat || own_, hc = d.hc || (hat === 'cap' ? [pick(BRIGHT)] : [hair]);
    const two_ = ['helm', 'bobble', 'night', 'swim'].includes(hat) ? hc[1] || hc[0] : hair, face = d.face ?? (!w && !kid && rr() < .3 ? pick([1, 1, 3, 2]) : rr() < .12 ? 2 : 0), c = o.carry ?? d.carry, cc = o.cc ?? d.cc ?? ['coral', 'white'];
    return { sk: .0, top: d.top, bot: d.bot, lb: d.lb, ...(d.sk ? { sk: d.sk } : {}), s: kid ? .62 + .14 * rr() : (d.s || 1) * (.90 + .16 * rr() - (w ? .04 : 0) - (old ? .03 : 0)), hat: HAT[hat], hk: INK[hc[0]] + 32 * INK[two_] + 1024 * (kid ? 0 : face), tone: t, ...(c ? { carry: CARRY[c], ck: INK[cc[0]] + 32 * INK[cc[1] || cc[0]] } : { carry: 0, ck: 0 }) };
  };
}

// ---- numbers, in the French fashion of 1800: fat uprights, and hairlines you could cut yourself on
const ADV = { 9: .66, 8: .66, 0: .66, 1: .56, '.': .25, '%': .98 }, GL = Object.keys(ADV), SLOTS = 13;
function glyph(c) {
  const out = [], el = (x, y, a, b, d = 1) => { const p = new THREE.Path(); p.absellipse(x, y, a, b, 0, TAU, d < 0); return p; }, ring = (x, y, a, b, x2, a2, b2) => { const s = new THREE.Shape(); s.absellipse(x, y, a, b, 0, TAU, false); if (b2) s.holes.push(el(x2, y, a2, b2, -1)); out.push(s); }, poly = p => out.push(new THREE.Shape(p.map(a => new THREE.Vector2(a[0], a[1]))));
  const strip = P => { const c = new THREE.CatmullRomCurve3(P.map(p => V(p[0], p[1], p[2]))).getPoints(26), l = [], r = []; c.forEach((p, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(26, i + 1)], x = b.x - a.x, y = b.y - a.y, k = Math.hypot(x, y) || 1; l.push([p.x - y / k * p.z, p.y + x / k * p.z]); r.unshift([p.x + y / k * p.z, p.y - x / k * p.z]); }); poly([...l, ...r]); };
  if (c === '9') { ring(.30, .69, .29, .31, .285, .125, .278); strip([[.505, .74, .083], [.502, .55, .080], [.46, .33, .062], [.36, .13, .038], [.24, .035, .020], [.13, .06, .020]]); ring(.125, .125, .075, .075); }
  if (c === '8') { ring(.30, .755, .235, .245, .30, .125, .212); ring(.30, .265, .285, .265, .30, .145, .232); }
  if (c === '0') ring(.30, .5, .285, .5, .30, .125, .468);
  if (c === '1') { poly([[.20, .03], [.36, .03], [.36, 1], [.30, 1], [.20, .965]]); poly([[.20, .965], [.03, .84], [.05, .815], [.20, .89]]); poly([[.05, 0], [.51, 0], [.51, .035], [.05, .035]]); }
  if (c === '.') ring(.115, .078, .078, .078);
  if (c === '%') { ring(.20, .73, .185, .27, .20, .080, .238); ring(.75, .27, .185, .27, .75, .080, .238); poly([[.20, 0], [.24, 0], [.76, 1], [.72, 1]]); }
  return out;
}
const slab = (b, c, depth, curve, m, part, kind = 346) => { for (const sh of glyph(c)) b.geo(new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: curve }), new THREE.Matrix4().multiplyMatrices(m || new THREE.Matrix4(), new THREE.Matrix4().makeTranslation(0, 0, -depth / 2)), kind, part); };
function digits(depth, curve) { const b = new Build(); for (let s = 0; s < SLOTS; s++) for (let g = 0; g < GL.length; g++) { const c = GL[g]; if (c === '%' ? s !== SLOTS - 1 : s === SLOTS - 1 || c === '.' && s !== 2 || (c === '1' || c === '0') && s > 2) continue; b.z = s; b.w = g; slab(b, GL[g], depth, curve, null, 5 + s); } return b.done(); }

// ---- shapes
// what makes a light a loading bar: x is how far behind the nose, and everything further back than the join is stretched to wherever it began
function bar(q) {
  const b = new Build(); b.as(342); const N = q ? 26 : 16, sec = q ? 40 : 28, P = [], pr = (w, h) => { const o = []; for (let j = 0; j <= sec; j++) { const t = j / sec * PI, c = Math.cos(t), s = Math.sin(t), n = 5, k = Math.pow(Math.pow(Math.abs(c), n) + Math.pow(s, n), -1 / n); o.push([-c * k * w, s * k * h]); } return o; };
  for (let i = 0; i <= N; i++) { const f = Math.sin(i / N * PI / 2), x = NOSE * (1 - Math.pow(1 - f * f * f, 1 / 3)); P.push([-x, pr(BW * f, BH - 3.0 * (1 - f))]); } P.push([-60, pr(BW, BH)], [-100, pr(BW, BH)]);
  const o = b.count, n = V(), e1 = V(), e2 = V(), pt = (i, j) => V(P[i][0], P[i][1][j][1], P[i][1][j][0]);
  for (let i = 0; i < P.length; i++) for (let j = 0; j <= sec; j++) { const I = Math.max(1, i); e1.copy(pt(Math.min(P.length - 1, I + 1), j)).sub(pt(I - 1, j)); e2.copy(pt(I, Math.min(sec, j + 1))).sub(pt(I, Math.max(0, j - 1))); n.crossVectors(e1, e2); if (i < 2 || n.lengthSq() < 1e-12) n.set(1, 0, 0); n.normalize(); b.v(pt(i, j), n, i, j / sec); }
  for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < sec; j++) { const A = o + i * (sec + 1) + j, B = A + sec + 1; b.i.push(A, B, A + 1, A + 1, B, B + 1); }
  return b.done();
}
const quad = (b, p, n, kind) => { b.as(kind); const o = b.count, f = V().crossVectors(V().subVectors(p[1], p[0]), V().subVectors(p[2], p[0])).dot(n) < 0; p.forEach(a => b.v(a, n, a.x, a.z)); f ? b.i.push(o, o + 2, o + 1, o, o + 3, o + 2) : b.i.push(o, o + 1, o + 2, o, o + 2, o + 3); };
const UPY = V(0, 1, 0);
// a level top cut finer and finer towards the last gap: at a hundred times the size, two big triangles here round off by more than the height of the next road
const CUT = [-300, -40, -10, -4, -2, -1, 0, 1, 2, 4, 10, 40, 300];
const flat = (b, x0, x1, z0, z1, y) => { const c = (a, e) => [a, ...CUT.filter(v => v > a && v < e), e], X = c(x0, x1), Z = c(z0, z1); b.as(340); const o = b.count, n = Z.length; for (const x of X) for (const z of Z) b.v(V(x, y, z), UPY, x, z); for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = o + i * n + j; b.i.push(a, a + 1, a + n + 1, a, a + n + 1, a + n); } };
// the causeway: a paved top and battered sides. dock: where the water starts, if there's a canal in it
function road(back, on, dock, disc) {
  const b = new Build(); if (disc) b.lathe([[disc + 1.2, 0], [disc, ROAD]], 96, null, 341).geo(new THREE.CircleGeometry(1, 96).rotateX(-PI / 2), at(0, ROAD, 0), 340); if (disc) for (const [a, c] of [[1, 2.5], [2.5, 6], [6, 16], [16, disc]]) b.geo(new THREE.RingGeometry(a, c, 96, 1).rotateX(-PI / 2), at(0, ROAD, 0), 340); const h = ROAD, w = HALF, f = 1.1, x0 = -back, x1 = on, k = Math.hypot(f, h), W = 18.5;
  if (!dock) flat(b, x0, x1, -w, w, h);
  else { flat(b, x0, dock, -w, w, h); for (const s of [-1, 1]) quad(b, s < 0 ? [V(dock, h, -w), V(dock, h, -W), V(x1, h, -W), V(x1, h, -w)] : [V(dock, h, W), V(dock, h, w), V(x1, h, w), V(x1, h, W)], UPY, 340);
    quad(b, [V(dock, .5, -W), V(dock, .5, W), V(x1, .5, W), V(x1, .5, -W)], UPY, 347); quad(b, [V(dock, h, -W), V(dock, h, W), V(dock, .5, W), V(dock, .5, -W)], V(1, 0, 0), 341); quad(b, [V(dock, h, -W), V(dock, .5, -W), V(x1, .5, -W), V(x1, h, -W)], V(0, 0, 1), 341); for (const [s, p, q] of [[1, .5, .9], [-1, .5, .9]]) { b.box(V((dock + x1) / 2, h + .12, s * (W + .45)), V(x1 - dock, .24, .9), 341); } b.box(V(dock - .45, h + .12, 0), V(.9, .24, W * 2 + 1.8), 341); }
  quad(b, [V(x0, 0, w + f), V(x1, 0, w + f), V(x1, h, w), V(x0, h, w)], V(0, f / k, h / k), 341); quad(b, [V(x0, h, -w), V(x1, h, -w), V(x1, 0, -w - f), V(x0, 0, -w - f)], V(0, f / k, -h / k), 341); quad(b, [V(x1, 0, w + f), V(x1 + 8, 0, w + f), V(x1 + 8, 0, -w - f), V(x1, h, -w)], V(.2, .98, 0), 341);
  return b.done();
}
const far_ = (b, f) => { b.w = 9; f(); b.w = 0; };
const mesa = (b, x, z, r, h, s, top = 1) => far_(b, () => b.lathe([[r * 2.3, -1], [r * 1.75, h * .12], [r * 1.35, h * .32], [r * 1.10, h * .50], [r * 1.03, h * .56], [r * 1.0, h * .80], [r * .95, h * .83], [r * .92 * top, h * .97], [r * .84 * top, h], [0, h * 1.01]], 72, at(x, 0, z), 350, (a, y, q) => q * (.17 * Math.sin(a * 2 + s) + .10 * Math.sin(a * 5 + s * 3) + .055 * Math.sin(a * 11 + s * 7) + .035 * Math.sin(a * 23 + s * 5) + .02 * Math.sin(a * 41 + y * .1 + s)) * (.45 + .55 * cl(y / h * 2))));
const wood = (b, a, c, r = .12) => b.as(345).rod(a, c, r, { seg: 4, n: 1, cap: false });
// a timber scaffold n bays long, two deep
function scaffold(b, x0, n, bay, y0, y1, z, deep = 3.2, r = .15) {
  const L = Math.max(2, Math.round((y1 - y0) / 4.2)), Y = i => mix(y0, y1, i / L), X = i => x0 + i * bay;
  for (let i = 0; i <= n; i++) for (const d of [0, deep]) wood(b, V(X(i), y0, z - d), V(X(i), y1, z - d), r);
  for (let j = 1; j <= L; j++) { for (const d of [0, deep]) wood(b, V(X(0) - .8, Y(j), z - d), V(X(n) + .8, Y(j), z - d), r * .85); for (let i = 0; i <= n; i++) wood(b, V(X(i), Y(j), z), V(X(i), Y(j), z - deep), r * .7); }
  for (let i = 0; i < n; i++) for (let j = 0; j < L; j++) { const f = (i + j) % 2; wood(b, V(X(i + f), Y(j), z), V(X(i + 1 - f), Y(j + 1), z), r * .6); }
  for (let i = 0; i <= n; i += 2) wood(b, V(X(i), y0, z - deep - (y1 - y0) * .55), V(X(i), y1 - 1, z - deep), r);
  b.box(V((X(0) + X(n)) / 2, y1 + .12, z - deep / 2), V(n * bay + 2, .24, deep + 1.4), 345);
}
const needle = (b, h, w, x, z) => { const R = Math.SQRT2; b.geo(new THREE.CylinderGeometry(w * .62 * R, w * R, h, 4, 1).rotateY(PI / 4), at(x, ROAD + 1.1 + h / 2, z), 341).geo(new THREE.ConeGeometry(w * .62 * R, w * 1.4, 4, 1).rotateY(PI / 4), at(x, ROAD + 1.1 + h + w * .7, z), 341).box(V(x, ROAD + .55, z), V(w * 3.1, 1.1, w * 3.1), 341).box(V(x, ROAD + .16, z), V(w * 4.1, .32, w * 4.1), 341); };
const SIGN = [{ x: -20, y: ROAD + 12.4, z: -31, s: 15 }, { x: -17, y: ROAD + 12.5, z: -31, s: 16 }, { x: -17, y: ROAD + 13, z: -31, s: 13.5 }, { x: -4, y: ROAD + 8.2, z: -52, s: 12 }, { x: -1.0, y: ROAD + 1.02, z: -2.2, s: .20 }];
const SEAT = [2.62, -1.10, PI + .62];
const SETS = [
  // ropes
  b => {
    const g = SIGN[0]; scaffold(b, -84, 15, 4.4, 0, g.y - .3, g.z + 1.4); needle(b, 15, .95, 1.4, -13.5);
    // spares, for later
    for (let i = 0; i < 5; i++) slab(b, '9', 1.5, 10, at(-34 + i * 10.5 + rnd(i) * 2, .8, 45 + rnd(i + 4) * 4).multiply(new THREE.Matrix4().makeRotationX(-PI / 2)).multiply(new THREE.Matrix4().makeRotationZ(.5 * rnd(i + 9) - .2)).multiply(new THREE.Matrix4().makeScale(9.5, 9.5, 1)), 60 + i, 345);
    b.w = 5; for (const [x, z] of [[35, 23.4], [73, 23.2]]) b.as(351).sheet((u, v) => V(x - 2.3 + 4.6 * u, ROAD + .03, z - 1.6 + 3.2 * v), 1, 1); b.w = 0;
    // the drum, on its stand
    b.lathe([[.86, 0], [1.06, .16], [1.10, .42], [1.06, .68], [.86, .84]], 28, at(12.4, ROAD + .24, 21.4), 345); b.lathe([[0, .01], [.86, .01], [.86, -.02]], 28, at(12.4, ROAD + 1.08, 21.4), 351); for (let i = 0; i < 4; i++) wood(b, V(12.4 + Math.cos(i * PI / 2 + .8) * 1.15, ROAD, 21.4 + Math.sin(i * PI / 2 + .8) * 1.15), V(12.4 + Math.cos(i * PI / 2 + 2.2) * .8, ROAD + .34, 21.4 + Math.sin(i * PI / 2 + 2.2) * .8), .06);
    b.w = 2; b.lathe([[0, 0], [.62, .02], [.72, .10], [.62, .19], [0, .21]], 24, at(27.0, ROAD, 22.7, .3, V(1.15, 1, .85)), 351); b.w = 0; for (let i = 0; i < 16; i++) { const x = -40 + rnd(i * 2.1) * 150, z = 40 + rnd(i * 3.7) * 26; b.geo(new THREE.IcosahedronGeometry(.25 + .5 * rnd(i), 0), new THREE.Matrix4().makeTranslation(x, .1, z).multiply(new THREE.Matrix4().makeScale(1.4, .7, 1)), 341); }
    for (const [x, z, r, h, s, t] of [[-520, -820, 130, 74, 1, .9], [-160, -1150, 200, 96, 2.2, .95], [210, -1000, 90, 60, 3.1, .6], [420, -900, 170, 82, 4.4, 1], [760, -760, 120, 70, 5.2, .8], [980, -560, 160, 60, 6, .9], [-800, -700, 160, 90, 7, .8]]) mesa(b, x, z, r, h, s, t);
   
  },
  // a canal
  b => {
    const g = SIGN[1]; for (let i = 0; i <= 5; i++) { const x = -84 + i * 13.6; b.as(345).rod(V(x, 0, g.z - 1.5), V(x, g.y + 20, g.z - 1.5), .34, { seg: 6, n: 1, taper: .4 }); for (const s of [-1, 1]) wood(b, V(x, g.y + 18, g.z - 1.5), V(x + s * 3, 0, g.z - 1.5 - 9), .06); if (i < 5) { b.as(345).rod(V(x + .7, g.y + 18.6, g.z - 1.2), V(x + 12.9, g.y + 18.9, g.z - 1.2), .2, { seg: 5, n: 1 }); b.rod(V(x + .7, g.y - 1.1, g.z - 1.2), V(x + 12.9, g.y - 1.1, g.z - 1.2), .16, { seg: 5, n: 1 }); b.as(351); b.w = 1; b.sheet((u, v) => V(x + 1.0 + 11.6 * u, g.y - 1 + 19.6 * v, g.z - 1.2 + (1.4 * Math.sin(u * PI) * Math.sin(v * PI)) - .3), 14, 14); b.w = 0; } }
    b.as(345).rod(V(1.2, ROAD, -13), V(1.2, ROAD + 22, -13), .3, { seg: 8, n: 1, taper: .5 }); b.lathe([[1.5, 0], [1.3, 1.6], [.7, 2]], 16, at(1.2, ROAD, -13), 341); b.lathe([[.3, 0], [1.1, .3], [1.1, .5], [.9, .6]], 14, at(1.2, ROAD + 18, -13), 345); b.as(351); b.w = 2; b.sheet((u, v) => V(1.3 + 7 * u, ROAD + 20.6 + (v - .5) * 1.3 * (1 - u) + .5 * Math.sin(u * 7), -13 + .5 * Math.sin(u * 9)), 14, 2); b.w = 0;
    // palms
    for (let i = 0; i < 22; i++) { const x = -110 + rnd(i * 1.7) * 330, z = i < 5 ? 34 + rnd(i) * 14 : -44 - rnd(i * 3.3) * 60, X = i < 5 ? 52 + i * 13 : x; palm(b, X, 0, z, 9 + 7 * rnd(i * 5.1), i); }
    for (const [x, z, r, h, s, t] of [[-120, -980, 260, 46, 3, .9], [330, -900, 220, 60, 1.2, .8], [820, -760, 260, 52, 5.2, .9]]) mesa(b, x, z, r, h, s, t);
  },
  // steam
  b => {
    const g = SIGN[2], X = i => -86 + i * 11.6, y1 = g.y + 15; for (let i = 0; i <= 6; i++) for (const d of [0, 2.4]) b.as(348).rod(V(X(i), 0, g.z - 1 - d), V(X(i), y1, g.z - 1 - d), .22, { seg: 4, n: 1 });
    for (const [y, r] of [[g.y - .5, .3], [y1, .24], [g.y - 6, .2]]) for (const d of [0, 2.4]) b.as(348).rod(V(X(0) - 1, y, g.z - 1 - d), V(X(6) + 1, y, g.z - 1 - d), r, { seg: 4, n: 1 }); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const q = j * 3.1, w = 11.6 / 4, x = X(i) + j * w; b.as(348).rod(V(x, g.y - 6, g.z - 1), V(x + w / 2, g.y - .5, g.z - 1), .1, { seg: 4, n: 1 }); b.rod(V(x + w / 2, g.y - .5, g.z - 1), V(x + w, g.y - 6, g.z - 1), .1, { seg: 4, n: 1 }); }
    for (let i = 0; i < 6; i++) for (const [a, c] of [[0, 1], [1, 0]]) b.as(348).rod(V(X(i), a ? 0 : 7, g.z - 1), V(X(i + 1), a ? 7 : 0, g.z - 1), .09, { seg: 4, n: 1 });
    // a signal, set to stop
    b.as(348).rod(V(1.2, ROAD, -13), V(1.2, ROAD + 17, -13), .26, { seg: 8, n: 1, taper: .3 }); b.box(V(-1.3, ROAD + 15.4, -13), V(5, .9, .14), 351); b.box(V(1.2, ROAD + .5, -13), V(1.6, 1, 1.6), 341); for (let i = 0; i < 12; i++) b.as(348).rod(V(.9, ROAD + 1.6 + i, -12.7), V(1.5, ROAD + 1.6 + i, -12.7), .035, { seg: 4, n: 1 });
    // rails, and heaps of coal
    for (const z of [-13.5, -4.5, 4.5, 13.5]) for (const s of [-1, 1]) b.box(V(120, ROAD + .06, z + s * 1.55), V(216, .14, .14), 348);
    for (const [x, z, r] of [[30, 24, 2.6], [52, 24.5, 2], [84, 24, 3], [-20, 23, 2.4]]) b.geo(new THREE.ConeGeometry(r, r * .75, 12, 3), at(x, ROAD + r * .36, z), 349);
    b.w = 9; for (let i = 0; i < 9; i++) { const x = -150 + i * 95 + rnd(i) * 40, z = -300 - rnd(i * 3) * 330, h = 44 + 30 * rnd(i * 5); b.lathe([[h * .075, 0], [h * .045, h * .96], [h * .055, h * .97], [h * .055, h], [h * .03, h]], 14, at(x, 0, z), 341); b.box(V(x + 14, h * .11, z + 3), V(40, h * .22, 18), 341); for (let j = 0; j < 4; j++) b.geo(new THREE.CylinderGeometry(6.4, 6.4, 18, 3, 1).rotateX(PI / 2).scale(1, .62, 1), at(x - 1 + j * 10, h * .22 + 1.2, z + 3), 341); } b.w = 0;
    for (const [x, z, r, h, s, t] of [[-300, -980, 180, 90, 3, .15], [260, -1000, 200, 110, 1.2, .1], [640, -900, 190, 84, 5.2, .1]]) mesa(b, x, z, r, h, s, t);
  },
  // the faithful
  b => {
    const g = SIGN[3], Y = g.y - 3.2, H = 19; b.box(V(-42, Y + H / 2, g.z - 3), V(88, H, 4), 341); b.box(V(-42, Y + H + .5, g.z - 3), V(91, 1.6, 6), 341); b.box(V(-42, Y / 2, g.z - 2), V(96, Y, 13), 341); b.box(V(-42, Y / 4, g.z - 1), V(104, Y / 2, 19), 341); b.box(V(-42, g.y - 1.2, g.z - .9), V(86, .5, .5), 341); b.box(V(-42, g.y + 13.4, g.z - .9), V(86, .5, .5), 341);
    for (const x of [-85, 1]) { b.box(V(x, Y + H / 2 + 1, g.z - 2), V(6, H + 2, 7), 341); b.box(V(x, Y + H + 2.6, g.z - 2), V(7.4, 1.4, 8.4), 341); }
    for (const [x, z, r, h, s, t] of [[-240, -1050, 300, 40, 3, .7], [420, -960, 260, 56, 1.2, .5], [900, -700, 200, 60, 4, .4]]) mesa(b, x, z, r, h, s, t);
  },
  // two people and a dog
  b => {
    b.as(345).rod(V(.72, ROAD, -1.65), V(.72, ROAD + 1.15, -1.65), .02, { seg: 6, n: 1 }); b.as(351); b.w = 2; b.sheet((u, v) => V(.73 + .34 * u, ROAD + 1.02 + (v - .5) * .2 * (1 - .4 * u) + .03 * Math.sin(u * 7) - .05 * u, -1.65 + .04 * Math.sin(u * 8)), 8, 3); b.w = 0;
    deck(b, SEAT[0], SEAT[1], SEAT[2]);
    // a flask, two mugs and what's left of the sandwiches
    b.lathe([[0, 0], [.055, .005], [.058, .03], [.058, .24], [.040, .27], [.042, .33], [0, .335]], 16, at(1.99, ROAD, -1.62), 351); b.w = 2; for (const [x, z] of [[2.19, -1.44], [1.83, -1.40]]) b.lathe([[0, .0], [.036, .002], [.040, .085], [.033, .083], [.030, .03]], 12, at(x, ROAD, z), 351); b.w = 5; b.sheet((u, v) => V(1.62 + .85 * u, ROAD + .012, -1.80 + .60 * v), 1, 1); b.w = 0;
  },
];
// their sign, from where the numbers stand. The posts go down as far as anybody could want
function notice() { const b = new Build(); for (const x of [-.70, .75]) b.as(345).rod(V(x, -2.1, -.1), V(x, .38, -.1), .035, { seg: 12, n: 1 }); b.as(351); b.w = 4; b.sheet((u, v) => V(-.91 + 1.86 * u, -.09 + .38 * v, -.025), 1, 1); b.w = 0; for (const y of [-.10, .30]) b.as(345).rod(V(-.94, y, -.05), V(.98, y, -.05), .018, { seg: 10, n: 1 }); return b.done(); }
// a deckchair
function deck(b, x, z, ry = 0) { const c = Math.cos(ry), s = Math.sin(ry), p = (a, y, d) => V(x + a * c + d * s, ROAD + y, z - a * s + d * c), bar_ = (a, e, r = .017) => b.as(345).rod(a, e, r, { seg: 14, n: 1 }); for (const d of [-.29, .29]) { bar_(p(.52, .02, d), p(-.68, 1.06, d)); bar_(p(-.60, .02, d * .9), p(.25, .41, d * .9)); bar_(p(-.60, .02, d * .9), p(-.52, .90, d), .012); } bar_(p(-.68, 1.06, -.31), p(-.68, 1.06, .31)); bar_(p(.25, .41, -.31), p(.25, .41, .31)); bar_(p(-.60, .03, -.28), p(-.60, .03, .28)); bar_(p(.50, .04, -.29), p(.50, .04, .29));
  const S = new THREE.CatmullRomCurve3([V(.26, .42, 0), V(.10, .27, 0), V(-.10, .215, 0), V(-.30, .40, 0), V(-.48, .70, 0), V(-.69, 1.07, 0)]); b.as(351); b.w = 6; b.sheet((u, v) => { const q = S.getPoint(u); return p(q.x, q.y - .015 * Math.sin(v * PI), -.255 + .51 * v); }, 26, 6); b.w = 0; }
function palm(b, x, y, z, h, s) { const L = .8 * (rnd(s) - .5), top = V(x + L * 2, y + h, z); b.as(345).tube(Array.from({ length: 7 }, (_, i) => { const t = i / 6; return V(x + L * 2 * t * t, y + h * t, z); }), t => .30 - .14 * t, { seg: 6, lump: .2, cap: false }); for (let i = 0; i < 13; i++) { const a = i / 13 * TAU + s, d = .9 + .5 * rnd(i + s), R = 3.4 * (.8 + .4 * rnd(i * 3 + s)), up = (i % 3) * .5; b.as(351); b.w = 3; b.sheet((u, v) => { const w = (v - .5) * .62 * Math.sin(Math.min(1, u * 1.1 + .1) * PI); return V(top.x + Math.cos(a) * R * u - Math.sin(a) * w, top.y + (up + .5) * u * 2 - 2.7 * d * u * u - Math.abs(v - .5) * .34, top.z + Math.sin(a) * R * u + Math.cos(a) * w); }, 7, 2); b.w = 0; } }
// what the ropes are tied to: a beam across the nose, and a band back round the light. Moves with it
function harness(kind) {
  const b = new Build(), n = 20, Pn = (o, y) => Array.from({ length: n + 1 }, (_, i) => { const z = (i / n - .5) * 2 * 5.75; return V(nose(z) + o, ROAD + y, z); }); b.as(kind).tube(Pn(.32, 4.6), .30, { seg: 7 }); b.tube(Pn(.22, 5.4), .16, { seg: 6 }); b.tube(Pn(.22, 3.8), .16, { seg: 6 });
  for (const s of [-1, 1]) { for (const y of [3.8, 4.6, 5.4]) b.as(kind).tube([V(nose(5.75) + .2, ROAD + y, s * 5.75), V(-6, ROAD + y + .1, s * 6.15), V(-17, ROAD + 5, s * 6.15)], .13, { seg: 5 }); }
  for (const x of [-11, -17]) b.as(kind).tube(Array.from({ length: 25 }, (_, i) => { const t = i / 24 * PI, c = Math.cos(t), s = Math.sin(t), k = Math.pow(Math.pow(Math.abs(c), 5) + Math.pow(s, 5), -.2); return V(x, ROAD + s * k * (BH + .1), -c * k * (BW + .1)); }), .22, { seg: 5 });
  return b.done();
}
function barge(q) {
  const b = new Build(), L = 7.6, W = u => 1.75 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.8)), .6) + .06, top = u => .62 + 1.9 * Math.pow(Math.abs(u), 4.2), n = q ? 24 : 14;
  b.as(345).sheet((u, v) => { const t = u * 2 - 1, a = v * PI; return V(t * L, top(t) - Math.pow(Math.sin(a), .7) * (1.15 - .1 * t * t), -Math.cos(a) * W(t)); }, n, q ? 10 : 6);
  b.as(345).sheet((u, v) => { const t = (u * 2 - 1) * .94; return V(t * L, top(t) - .22, (v * 2 - 1) * W(t) * .97); }, n, 1); for (const s of [-1, 1]) b.as(345).tube(Array.from({ length: n + 1 }, (_, i) => { const t = i / n * 2 - 1; return V(t * L, top(t) + .03, s * W(t)); }), .07, { seg: 4 });
  for (let i = 0; i < 10; i++) { const x = -4.4 + i * .95; b.box(V(x - .3, .66, 0), V(.2, .1, 2.9), 345); }
  b.as(345).rod(V(5.0, .4, 0), V(5.0, 11.4, 0), .13, { seg: 6, n: 1, taper: .4 }); b.rod(V(5.25, 10.7, -3.3), V(5.25, 10.7, 3.3), .09, { seg: 5, n: 1 }); b.rod(V(5.4, 4.6, -3.1), V(5.4, 4.6, 3.1), .07, { seg: 5, n: 1 }); for (const s of [-1, 1]) { b.rod(V(5, 11.2, 0), V(7.2, 2, 0), .025, { seg: 3, n: 1, cap: false }); b.rod(V(5, 11.2, 0), V(-6.8, 1.8, s * .4), .025, { seg: 3, n: 1, cap: false }); }
  b.as(351); b.w = 1; b.sheet((u, v) => V(5.3 + 1.0 * Math.sin(u * PI) * Math.sin(v * PI * .9 + .2), 4.7 + 5.95 * v, (u - .5) * 6.3), q ? 10 : 6, q ? 9 : 5); b.w = 0;
  b.as(345).rod(V(-6.6, 2.3, .4), V(-9.4, -1.0, 1.0), .06, { seg: 4, n: 1 }); b.box(V(-9.0, -.6, .92), V(1.1, .8, .06), 345, E(0, 0, .85));
  return b.done();
}
// a traction engine. What turns says so in z: 1 back wheel, 2 front wheel, 3 flywheel, 4 piston
function engine(q) {
  const b = new Build(), sg = q ? 16 : 9, cyl = (r0, r1, h, m, k = 348, s = sg) => b.geo(new THREE.CylinderGeometry(r0, r1, h, s, 1), m, k), RX = new THREE.Matrix4().makeRotationX(PI / 2), RZ = new THREE.Matrix4().makeRotationZ(PI / 2), T = (x, y, z, r) => { const m = new THREE.Matrix4().makeTranslation(x, y, z); return r ? m.multiply(r) : m; };
  const wheel = (id, x, y, z, r, w, n) => { b.z = id; b.geo(new THREE.TorusGeometry(r, w * .5, 5, sg + 6), T(x, y, z), 348); cyl(r, r, w * 1.6, T(x, y, z, RX)); cyl(r * .2, r * .2, w * 2.6, T(x, y, z, RX), 348, 10); b.z = 0; };
  const spokes = (id, x, y, z, r, w, n) => { b.z = id; b.geo(new THREE.TorusGeometry(r, w * .42, 6, sg + 8).scale(1, 1, 2.1), T(x, y, z), 348); cyl(r * .17, r * .17, w * 2.8, T(x, y, z, RX), 348, 10); for (let i = 0; i < n; i++) { const a = i / n * TAU; b.as(348).rod(V(x + Math.cos(a) * r * .12, y + Math.sin(a) * r * .12, z), V(x + Math.cos(a) * r * .97, y + Math.sin(a) * r * .97, z), w * .2, { seg: 4, n: 1, cap: false }); } b.z = 0; };
  cyl(.92, .92, 4.4, T(1.5, 2.45, 0, RZ)); cyl(.98, .98, .9, T(3.5, 2.45, 0, RZ)); cyl(.80, .80, .1, T(4.0, 2.45, 0, RZ)); b.geo(new THREE.SphereGeometry(.34, 12, 8), T(1.2, 3.42, 0), 348);
  b.lathe([[.30, 0], [.26, 2.5], [.28, 2.7], [.52, 3.25], [.50, 3.45], [.36, 3.5]], sg, at(3.4, 3.2, 0), 348); b.box(V(-1.1, 2.3, 0), V(1.7, 2.6, 1.9), 348); b.box(V(-2.9, 1.5, 0), V(2.2, .16, 2.1), 348); b.box(V(-4.0, 2.2, 0), V(.9, 1.5, 2.1), 348);
  for (const [x, z] of [[-3.8, -1], [-3.8, 1], [2.2, -.9], [2.2, .9]]) b.as(348).rod(V(x, x < 0 ? 1.6 : 3, z), V(x, 5.3, z), .05, { seg: 5, n: 1 }); b.as(351); b.sheet((u, v) => V(-4.3 + 7 * u, 5.3 + .28 * Math.sin(v * PI), (v - .5) * 2.7), 1, 8);
  for (const s of [-1, 1]) { spokes(1, -1.3, 1.75, s * 1.35, 1.7, .34, 12); spokes(2, 3.1, 1.02, s * 1.0, .98, .24, 8); } spokes(3, .6, 3.95, -1.25, .92, .16, 6); b.box(V(1.7, 3.55, .55), V(1.5, .5, .5), 348); b.z = 4; b.as(348).rod(V(1.0, 3.6, .55), V(-.2, 3.9, .55), .06, { seg: 5, n: 1 }); b.z = 0; b.as(348).rod(V(-.2, 3.95, -1.4), V(-.2, 3.95, 1.1), .07, { seg: 6, n: 1 });
  b.box(V(4.3, 1.0, 0), V(.5, .3, 1.6), 348); b.box(V(1.2, 1.35, 0), V(5.4, .2, .9), 348);
  return b.done();
}
const puff = () => { const b = new Build(); return b.geo(new THREE.PlaneGeometry(2, 2), null, 349).done(); }; // cut out of paper: the shape's all in the ink
// one of the twelve
function stone() { const b = new Build(), w = 2.1, L = 11, s = new THREE.Shape(); s.moveTo(-L + w, -w); s.lineTo(L - w, -w); s.absarc(L - w, 0, w, -PI / 2, PI / 2); s.lineTo(-L + w, w); s.absarc(-L + w, 0, w, PI / 2, PI * 1.5); const g = new THREE.ExtrudeGeometry(s, { depth: 5.4, bevelEnabled: true, bevelSize: .35, bevelThickness: .35, bevelSegments: 3, curveSegments: 14 }).rotateX(-PI / 2); return b.geo(g, null, 352).done(); }
function barrow() { const b = new Build(), R = .24; b.as(345); b.sheet((u, v) => { const a = v * PI, x = mix(-.42, .52, u), w = mix(.26, .36, .5 + .5 * Math.abs(Math.cos(a))); return V(x + .06 * (u - .5), .62 - .28 * Math.pow(Math.sin(a), .5), -Math.cos(a) * w); }, 1, 28); for (const u of [0, 1]) b.as(345).sheet((r, v) => { const a = v * PI, x = mix(-.42, .52, u), w = mix(.26, .36, .5 + .5 * Math.abs(Math.cos(a))), R_ = .04 + .96 * r; return V(x, .62 - .28 * R_ * Math.pow(Math.sin(a), .5), -Math.cos(a) * w * R_); }, 2, 28);
  for (const s of [-1, 1]) { b.as(345).rod(V(.82, .24, s * .07), V(-.95, .60, s * .28), .024, { seg: 14, n: 1 }); b.rod(V(-.25, .40, s * .20), V(-.34, .02, s * .24), .022, { seg: 12, n: 1 }); } b.geo(new THREE.TorusGeometry(R - .02, .022, 12, 56), at(.82, R, 0), 345); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.as(345).rod(V(.82, R, 0), V(.82 + Math.cos(a) * R * .93, R + Math.sin(a) * R * .93, 0), .012, { seg: 8, n: 1, cap: false }); }
  b.as(342); b.z = 1; b.sheet((u, v) => { const x = mix(-.38, .48, u), z = (v - .5) * 2, k = Math.sin(u * PI) * Math.cos(z * PI / 2); return V(x, .60 + .26 * Math.pow(Math.max(0, k), .6), z * .33); }, 36, 28, { billow: () => 1 }); b.z = 0; return b.done(); }
// a dog. z: 1 head, 2 tail, 3 to 6 legs
function dog(q) {
  const b = new Build(), sg = q ? 18 : 8, B = z => { b.as(354); b.part = 1 + (z > 2 ? z : z === 2 ? 1 : 0); b.z = z; return b; }, T = (P, r) => b.tube(P.map(p => V(...p)), t => { const n = r.length - 1, i = Math.min(n - 1, Math.floor(t * n)); return mix(r[i], r[i + 1], t * n - i); }, { seg: sg });
  B(0); T([[-.30, .40, 0], [-.24, .43, 0], [-.10, .43, 0], [.08, .42, 0], [.22, .43, 0], [.30, .47, 0]], [.05, .095, .085, .105, .115, .07]);
  B(1); T([[.24, .45, 0], [.32, .54, 0], [.37, .60, 0]], [.085, .065, .06]); T([[.32, .61, 0], [.39, .625, 0], [.45, .61, 0], [.53, .595, 0], [.575, .59, 0]], [.05, .075, .058, .036, .022]); for (const s of [-1, 1]) T([[.35, .66, s * .045], [.335, .715, s * .062], [.36, .735, s * .066]], [.032, .022, .004]);
  b.w = 1; T([[.572, .60, 0], [.59, .597, 0]], [.018, .010]); for (const s of [-1, 1]) T([[.435, .642, s * .044], [.442, .643, s * .049]], [.011, .006]); b.w = 0;
  B(2); T([[-.30, .43, 0], [-.42, .52, 0], [-.48, .63, 0], [-.45, .71, 0]], [.03, .025, .02, .008]);
  [[.23, -.07], [.23, .07], [-.23, -.07], [-.23, .07]].forEach(([x, z], i) => { B(3 + i); const h = i > 1 ? 1 : 0; T(h ? [[x, .40, z], [x + .03, .27, z], [x - .06, .15, z], [x - .02, .03, z], [x + .05, .015, z]] : [[x, .40, z], [x - .01, .22, z], [x, .03, z], [x + .05, .015, z]], h ? [.07, .05, .025, .022, .016] : [.055, .032, .022, .016]); });
  return b.done();
}
// ---- the two of them. By the time you reach them they're the only people in the world, so nobody else is built like this.
// Everything soft is a stack of hoops along a curve, and the curve's worked out afresh every frame: sleeves, trousers, the skirt, every finger.
// Heads, hair, hats and shoes are solid lumps, carved here. All of it hangs off one small table of where each hoop is.
const RIG = {}, HOOPS = (() => {
  let n = 0; const a = (k, c = 1) => { RIG[k] = { o: n, n: c }; n += c; };
  for (const w of 'mw') { a(w + 'torso', 40); a(w + 'neck', 8); a(w + 'head'); a(w + 'bl'); a(w + 'br'); a(w + 'top'); for (const s of 'lr') { a(w + 'arm' + s, 48); a(w + 'palm' + s, 11); for (let f = 0; f < 5; f++) a(w + 'f' + s + f, 14); a(w + 'leg' + s, w === 'm' ? 52 : 18); a(w + 'foot' + s); } }
  a('mseat', 14); a('hanky', 18); a('wskirt', 64); a('knit', 40); a('pin0'); a('pin1'); a('yarn', 26); a('ball'); return n; })();
// what they're made of. 1 jumper, 2 its sleeves, 3 trouser legs, 4 seat, 5 skin, 6 cardigan, 7 its sleeves, 8 skirt, 9 knitting, 10 hankie, 11 slippers, 12 shoes, 13 cap, 14 specs and needles, 15 wool
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; }, smax = (a, b, k) => -smin(-a, -b, k);
const sq2 = (x, y) => Math.sqrt(x * x + y * y), sq3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z), sph = (p, x, y, z, r) => sq3(p[0] - x, p[1] - y, p[2] - z) - r, ell = (p, x, y, z, a, b, c) => { const X = (p[0] - x) / a, Y = (p[1] - y) / b, Z = (p[2] - z) / c, k = sq3(X, Y, Z), m = sq3(X / a, Y / b, Z / c); return m < 1e-6 ? -Math.min(a, b, c) : k * (k - 1) / m; };
const pill = (p, a, b, r, q = r) => { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], X = p[0] - a[0], Y = p[1] - a[1], Z = p[2] - a[2], h = cl((X * x + Y * y + Z * z) / (x * x + y * y + z * z)); return sq3(X - x * h, Y - y * h, Z - z * h) - mix(r, q, h); };
// find the skin of a lump and lay a net over it
function lump(f, lo, hi, h) {
  const N = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1), [nx, ny, nz] = N, D = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), P = [], Q = [], I = [], q = [0, 0, 0], at_ = (i, j, k) => i + nx * (j + ny * k);
  for (let c = 0; c < nz; c += 4) for (let b = 0; b < ny; b += 4) for (let a = 0; a < nx; a += 4) { // nowhere near the edge, no need to look closer
    q[0] = lo[0] + (a + 1.5) * h; q[1] = lo[1] + (b + 1.5) * h; q[2] = lo[2] + (c + 1.5) * h; const d = f(q), far_ = Math.abs(d) > h * 6.5; for (let k = c; k < Math.min(nz, c + 4); k++) for (let j = b; j < Math.min(ny, b + 4); j++) for (let i = a; i < Math.min(nx, a + 4); i++) { if (!far_) { q[0] = lo[0] + i * h; q[1] = lo[1] + j * h; q[2] = lo[2] + k * h; } D[at_(i, j, k)] = far_ ? d : f(q); } }
  const grad = (p, e = .0012) => { const g = [0, 0, 0]; for (let a = 0; a < 3; a++) { const s = p[a]; p[a] = s + e; const u = f(p); p[a] = s - e; g[a] = (u - f(p)) / (2 * e); p[a] = s; } return g; };
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let m = 0, c = 0; const s = [0, 0, 0], v = c_ => D[at_(i + (c_ & 1), j + (c_ >> 1 & 1), k + (c_ >> 2))]; for (let e = 0; e < 8; e++) if (v(e) < 0) m |= 1 << e; if (!m || m === 255) continue;
    for (let e = 0; e < 8; e++) for (let a = 0; a < 3; a++) { const w = e | 1 << a; if (w === e || (m >> e & 1) === (m >> w & 1)) continue; const t = v(e) / (v(e) - v(w)); for (let b = 0; b < 3; b++) s[b] += (e >> b & 1) + (b === a ? t : 0); c++; }
    const p = [lo[0] + (i + s[0] / c) * h, lo[1] + (j + s[1] / c) * h, lo[2] + (k + s[2] / c) * h]; let g; for (let r = 0; r < 1; r++) { g = grad(p); const d = f(p), l = g[0] * g[0] + g[1] * g[1] + g[2] * g[2] + 1e-9, t = cl(d / l, -h, h); for (let b = 0; b < 3; b++) p[b] -= g[b] * t; } g = grad(p); const l = Math.hypot(...g) || 1; id[at_(i, j, k)] = P.length / 3; P.push(...p); Q.push(g[0] / l, g[1] / l, g[2] / l); }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = D[at_(i, j, k)] < 0; for (let a = 0; a < 3; a++) { const d = [0, 0, 0]; d[a] = 1; if (o === D[at_(i + d[0], j + d[1], k + d[2])] < 0) continue; const b = [0, 0, 0], c = [0, 0, 0]; b[(a + 1) % 3] = 1; c[(a + 2) % 3] = 1; const v = (x, y) => id[at_(i - x * b[0] - y * c[0], j - x * b[1] - y * c[1], k - x * b[2] - y * c[2])], A = v(1, 1), B = v(0, 1), C = v(0, 0), E_ = v(1, 0); if (A < 0 || B < 0 || C < 0 || E_ < 0) continue; if (o) I.push(A, B, C, A, C, E_); else I.push(A, C, B, A, E_, C); } }
  return { P, Q, I };
}
const LUMPS = {
  mhead: [p => { const z = Math.abs(p[2]), q = [p[0], p[1], z]; let d = smin(ell(p, -.014, .036, 0, .100, .094, .083), ell(p, .014, -.040, 0, .076, .084, .068), .05); d = smin(d, sph(q, .030, -.070, .038, .032), .035); d = smin(d, sph(p, .066, -.100, 0, .023), .03); d = smin(d, sph(q, .056, -.022, .042, .027), .025); d = smin(d, sph(p, .064, -.058, 0, .036), .03);
    d = smin(d, pill(q, [.074, .040, 0], [.066, .036, .042], .013), .02); d = smax(d, -sph(q, .104, .012, .036, .015), .018); d = smin(d, pill(p, [.086, .018, 0], [.114, -.020, 0], .009, .016), .014); d = smin(d, sph(p, .121, -.026, 0, .0225), .012); d = smin(d, sph(q, .104, -.034, .017, .0125), .010);
    let e = ell(q, -.016, -.002, .088, .026, .040, .012); e = smax(e, -ell(q, -.008, .002, .101, .017, .028, .012), .006); return smin(d, e, .008); }, [-.13, -.145, -.12], [.16, .15, .12]],
  whead: [p => { const z = Math.abs(p[2]), q = [p[0], p[1], z]; let d = smin(ell(p, -.012, .032, 0, .094, .090, .080), ell(p, .012, -.036, 0, .072, .074, .064), .05); d = smin(d, sph(q, .046, -.034, .038, .032), .03); d = smin(d, sph(p, .058, -.090, 0, .020), .028); d = smin(d, sph(p, .062, -.054, 0, .030), .03); d = smax(d, -sph(q, .100, .010, .034, .014), .018);
    d = smin(d, pill(p, [.082, .010, 0], [.098, -.014, 0], .007, .010), .014); d = smin(d, sph(p, .102, -.018, 0, .0135), .010); d = smin(d, sph(q, .090, -.022, .010, .009), .008); let e = ell(q, -.012, -.006, .080, .020, .030, .010); e = smax(e, -ell(q, -.006, -.004, .0925, .012, .020, .0070), .004); return smin(d, e, .008); }, [-.13, -.135, -.11], [.14, .14, .11]],
  // cotton wool round the back, and a moustache you could lose a biscuit in
  mhair: [p => { const z = Math.abs(p[2]); let d = 9; for (const [x, y, w, r] of [[.022, .030, .080, .016], [-.004, .036, .084, .022], [-.034, .024, .082, .027], [-.036, -.014, .078, .027], [-.064, .030, .066, .030], [-.066, -.016, .062, .032], [-.060, -.050, .050, .026], [-.092, .022, .036, .032], [-.094, -.020, .032, .033], [-.080, -.058, .024, .027], [-.104, .010, 0, .030], [-.104, -.034, 0, .029], [.016, .004, .080, .010]]) d = smin(d, sph([p[0], p[1], z], x, y, w, r), .012); return d; }, [-.15, -.10, -.125], [.055, .075, .125]],
  mtash: [p => { const q = [p[0], p[1], Math.abs(p[2])]; let d = pill(q, [.106, -.049, .008], [.092, -.060, .036], .0150, .0150); d = smin(d, pill(q, [.092, -.060, .036], [.068, -.088, .056], .0140, .0065), .010); d = smin(d, pill(q, [.098, -.060, .012], [.082, -.074, .036], .012, .010), .010); return d + .0012 * Math.sin(q[2] * 420 + q[1] * 160); }, [.03, -.115, -.08], [.135, -.02, .08]],
  mcap: [p => { const X = p[0] - .012 * 0, t = (p[0] + .02) * .20; let d = ell([p[0], p[1] - t * .6, p[2]], -.012, .086, 0, .128, .046, .108); d = smin(d, ell(p, -.012, .066, 0, .112, .026, .096), .02); const u = p[1] - .068 + 2.4 * Math.pow(Math.max(0, p[0] - .05), 2) + 3.4 * p[2] * p[2] * .6; d = smin(d, smax(Math.abs(u) - .0055, sq2((p[0] - .058) / 1.18, p[2]) - .083, .008), .007); d = smin(d, sph(p, -.016, .131, 0, .010), .006); return smax(d, -ell(p, -.012, .030, 0, .098, .040, .082), .006); }, [-.16, .02, -.13], [.18, .16, .13]],
  // swept back and pinned up
  whair: [p => { const z = Math.abs(p[2]); let d = ell(p, -.018, .036, 0, .104, .100, .091); const cut = p[0] * .80 - p[1] * .50 + .5 * Math.max(0, z - .05) - .024 - .016 * Math.cos(p[2] * 34); d = smax(d, cut, .022); d = smin(d, smax(ell([p[0], p[1], z], -.020, -.030, .062, .048, .050, .024), cut - .012, .012), .02); d = smin(d, sph(p, -.080, -.044, 0, .036), .03); const u = p[0] + .018, v = p[1] - .036, bx = -.667, by = .745, r = sq3(u, v, p[2]), po = Math.acos(cl((u * bx + v * by) / r, -1, 1)); return d + .0013 * Math.sin(Math.atan2(p[2], u * by - v * bx) * 24) * sm(.45, .95, po) * sm(2.6, 2.0, po); }, [-.15, -.10, -.12], [.11, .16, .12]],
  wbun: [p => { const x = p[0] + .086, y = p[1] - .112, r = sq3(x, y * 1.05, p[2]), a = Math.atan2(y, p[2]); return smin(r - .046 + .0035 * Math.cos(a * 2 + r * 60 + x * 70), sq2(Math.hypot(p[2], y * .7 + x * .7) - .030, (x * .7 - y * .7) - .022) - .010, .012); }, [-.16, .04, -.07], [-.02, .185, .07]],
  mfoot: [p => { const [x, y, z] = p; let d = ell(p, .118, .040, 0, .062, .042, .049); d = smin(d, ell(p, .035, .050, 0, .085, .050, .042), .04); d = smin(d, ell(p, -.050, .048, 0, .048, .055, .038), .04); d = smin(d, smax(ell(p, .045, .012, 0, .145, .03, .054), Math.abs(y - .012) - .012, .006), .006); return smax(d, -y, .006); }, [-.12, -.02, -.07], [.20, .12, .07]],
  wfoot: [p => { const [x, y, z] = p; let d = ell(p, .092, .036, 0, .068, .038, .050); d = smin(d, ell(p, .0, .030, 0, .090, .034, .042), .03); d = smin(d, smax(ell(p, .030, .010, 0, .130, .03, .052), Math.abs(y - .010) - .010, .005), .005); return smax(d, -y, .005); }, [-.11, -.015, -.065], [.18, .09, .065]],
  ball: [p => sph(p, 0, 0, 0, .062), [-.075, -.075, -.075], [.075, .075, .075]],
  // the fluffy bit
  wfluff: [p => { let d = 9; for (let i = 0; i < 13; i++) { const a = i / 13 * TAU; d = smin(d, sph(p, .012 + .058 * Math.cos(a), .072 + .014 * Math.cos(a) * -1, .040 * Math.sin(a), .0165), .010); } return smin(d, sph(p, .082, .078, 0, .020), .008); }, [-.08, .03, -.075], [.125, .115, .075]],
};
function couple(l) {
  const P = [], N = [], T = [], K = [], A = [], I = [], base = () => P.length / 3;
  const put = (x, y, z, n, u, v, kind, part, code, type, a) => { P.push(x, y, z); N.push(n * 127, 0, 0, 0); T.push(u, v); K.push(kind, part, code * 1000, type * 1000); A.push(...a); };
  // a stack of hoops. fold(angle, how far along) ruffles it, when it's asked to
  const tube = (name, seg, part, code, type, { fold, sq = 2 } = {}) => { const { o, n } = RIG[name], R = []; seg = Math.max(6, Math.round(seg * (l > 1 ? 1 : l ? .55 : .38))); for (let i = 0; i < n; i += l > 1 ? 1 : 2) R.push(i); if (R.at(-1) !== n - 1) R.push(n - 1);
    const b = base(); for (const i of R) for (let j = 0; j <= seg; j++) { const t = j / seg * TAU, e = 1e-3, sp = a => { const c = Math.cos(a), s = Math.sin(a), k = Math.pow(Math.pow(Math.abs(c), sq) + Math.pow(Math.abs(s), sq), -1 / sq); return [c * k, s * k]; }, [x, y] = sp(t), [x1, y1] = sp(t + e), [x0, y0] = sp(t - e), F = a => fold ? fold(a, i / (n - 1)) : 0; put(x, y, F(t), (F(t + e) - F(t - e)) / (2 * e) / 12, i / (n - 1), j / seg, 355, part, code, type, [o + i, (x1 - x0) / (2 * e), (y1 - y0) / (2 * e), i === 0 ? -1 : i === n - 1 ? 1 : 0]); }
    for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < seg; j++) { const a = b + i * (seg + 1) + j, d = a + seg + 1; I.push(a, a + 1, d, a + 1, d + 1, d); } };
  const solid = (name, on, part, code, type, kind = 355, h = .0052) => { const [f, lo, hi] = LUMPS[name], s = lump(f, lo, hi, h * [2.4, 1.55, 1][l]), o = RIG[on].o, b = base(); for (let i = 0; i < s.P.length; i += 3) put(s.P[i], s.P[i + 1], s.P[i + 2], 0, -1, 0, kind, part, code, type, [o, s.Q[i], s.Q[i + 1], s.Q[i + 2]]); for (const i of s.I) I.push(b + i); };
  // a bit of wire: specs, wisps, needles
  const wire = (on, pts, r, part, code, type, { closed, seg = 8, n = 24 } = {}) => { if (!l) return; const C = new THREE.CatmullRomCurve3(pts.map(p => V(...p)), !!closed), o = RIG[on].o, b = base(), F = C.computeFrenetFrames(n, !!closed); for (let i = 0; i <= n; i++) { const c = C.getPoint(i / n), R = typeof r === 'function' ? r(i / n) : r; for (let j = 0; j <= seg; j++) { const a = j / seg * TAU, q = F.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(F.binormals[i], Math.sin(a)); put(c.x + q.x * R, c.y + q.y * R, c.z + q.z * R, 0, -1, 0, 355, part, code, type, [o, q.x, q.y, q.z]); } } for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = b + i * (seg + 1) + j, d = a + seg + 1; I.push(a, a + 1, d, a + 1, d + 1, d); } };
  const ink2 = (a, b = 0) => a + 32 * b, brow = (p, r) => pill(p, [0, 0, -.017], [0, .003, .002], r, r * 1.1), curl = (n, a, f) => (t, u) => f * Math.cos(t * n + a) + f * .6 * Math.cos(t * (n + 4) + a * 2.3);
  for (const w of 'mw') { const m = w === 'm', B = m ? 0 : 100, sk = m ? 1 : 0;
    tube(w + 'torso', 72, B + 10, m ? ink2(INK.cobalt, INK.cream) : ink2(INK.coral, INK.cream), m ? 1 : 6, { sq: 2.15 }); tube(w + 'neck', 30, B + 13, sk, 5);
    for (const s of 'lr') { const S = s === 'l' ? 1 : -1; tube(w + 'arm' + s, 40, B + 10 + S, m ? ink2(INK.cobalt, INK.cream) : ink2(INK.coral, INK.cream), m ? 2 : 7); tube(w + 'palm' + s, 30, B + 16, sk, 5, { sq: 2.5 }); for (let f = 0; f < 5; f++) tube(w + 'f' + s + f, 18, B + 17 + f * .37, sk, 5); if (m) tube('mleg' + s, 44, 30 + S, ink2(INK.plum), 3); else tube('wleg' + s, 26, B + 60 + S, sk, 5); solid(w + 'foot', w + 'foot' + s, B + 70, m ? ink2(INK.coal) : ink2(INK.red), m ? 12 : 11, 355, .006); if (!m) solid('wfluff', 'wfoot' + s, B + 72, ink2(INK.cream), 15, 355, .0062); }
    solid(w + 'head', w + 'head', B + 80, sk, 0, 356, .0050); LUMPS.brow = [p => smin(pill(p, [0, .0005, -.019], [.001, .002, .000], .0062, .0074), pill(p, [.001, .002, .000], [.002, -.004, .009], .0070, .0030), .004) + .0006 * Math.sin(p[2] * 900), [-.014, -.018, -.034], [.014, .018, .020]]; LUMPS.brow2 = [p => LUMPS.brow[0]([p[0], p[1], -p[2]]), [-.014, -.018, -.020], [.014, .018, .034]]; if (!m) { LUMPS.brow = [p => pill(p, [0, .001, -.018], [0, .001, .004], .0036, .0024), [-.01, -.012, -.028], [.01, .012, .012]]; }
    solid('brow', w + 'br', B + 82, ink2(INK.snow), 15, 355, .0030); solid('brow2', w + 'bl', B + 82, ink2(INK.snow), 15, 355, .0030); }
  tube('mseat', 56, 30, ink2(INK.plum), 4); solid('mhair', 'mhead', 84, 0, 1, 357, .0050); solid('mtash', 'mhead', 86, 0, 2, 357, .0036); solid('mcap', 'mtop', 88, ink2(INK.mustard), 13, 355, .0048);
  tube('hanky', 40, 90, ink2(INK.white, INK.sky), 10, { fold: (t, u) => .42 * Math.cos(t * 4 + .6) + .20 * Math.cos(t * 7 + 1.9) }); solid('whair', 'whead', 184, 0, 3, 357, .0050); solid('wbun', 'whead', 186, 0, 4, 357, .0046);
  tube('wskirt', 96, 150, ink2(INK.mustard, INK.white), 8, { fold: (t, u) => .5 * Math.cos(t * 9 + .4) + .35 * Math.cos(t * 14 + 1.7) + .25 * Math.cos(t * 5 + 2.2) });
  tube('knit', 40, 192, ink2(INK.cobalt, INK.cream), 9, { sq: 3 }); tube('yarn', 6, 193, ink2(INK.cobalt), 14); for (const k of [0, 1]) wire('pin' + k, [[-.13, 0, 0], [0, 0, 0], [.13, 0, 0]], t => .0042 * (t > .96 ? 2.2 : t < .06 ? .3 : 1), 194 + k, ink2(INK.brown), 14, { n: 30 });
  // round specs, with string on them so she can't lose them
  for (const s of [-1, 1]) { wire('whead', Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU, z = s * .036 + .0245 * Math.cos(a); return [.1035 - 3.2 * z * z + .002, .006 + .0225 * Math.sin(a), z]; }), .0024, 188, ink2(INK.dark), 14, { closed: true, n: 40 }); wire('whead', [[.090, .010, s * .060], [.060, .014, s * .080], [.010, .014, s * .089], [-.022, .004, s * .087]], .0020, 188, ink2(INK.dark), 14, { n: 14 }); }
  wire('whead', [[.1055, .010, -.013], [.111, .014, 0], [.1055, .010, .013]], .0022, 188, ink2(INK.dark), 14, { n: 8 });
  for (const [p, r] of [[[[-.09, -.03, .03], [-.115, -.058, .034], [-.112, -.088, .044], [-.125, -.108, .040]], .0022], [[[-.09, -.03, -.02], [-.118, -.052, -.018], [-.128, -.080, -.026], [-.118, -.100, -.020]], .0020], [[[.010, .000, .084], [.020, -.026, .088], [.012, -.052, .084], [.022, -.070, .080]], .0019], [[[-.07, .150, .01], [-.10, .176, .02], [-.125, .172, .03]], .0018], [[[.045, .108, .02], [.075, .124, .026], [.098, .112, .034]], .0017], [[[-.085, .155, -.02], [-.080, .180, -.03], [-.060, .186, -.036]], .0016]]) wire('whead', p, t => r * (1 - .75 * t), 187, ink2(INK.snow), 15, { n: 16, seg: 6 });
  solid('ball', 'ball', 195, ink2(INK.cobalt), 16, 355, .0056);
  const n8 = new Int8Array(N.length); for (let i = 0; i < N.length; i++) n8[i] = Math.max(-127, Math.min(127, Math.round(N[i])));
  return { position: new Float32Array(P), normal: n8, uv: new Float32Array(T), aK: new Float32Array(K), aC: new Float32Array(A), cSize: 4, index: P.length / 3 > 65535 ? new Uint32Array(I) : new Uint16Array(I) };
}
export function geo(art, Q) {
  const G = {}, l = Q.low ? 0 : 1; for (let q = -1; q < 4; q++) G['p' + (q + 1)] = person(q);
  G.digits = digits(.10, l ? 13 : 8); G.bar = bar(l); G.road0 = road(2100, 420); G.road1 = road(FULL, 420, 9); G.road = road(FULL, 420); G.road3 = road(FULL, 0, 0, 64);
  const f = new Build(); f.geo(new THREE.CircleGeometry(1, 48).rotateX(-PI / 2), null, 340); G.floor = f.done();
  const r = new Build(); r.as(345).tube(Array.from({ length: 57 }, (_, i) => V(i / 56, 0, 0)), 1, { seg: l ? 5 : 3, cap: false }); G.rope = r.done();
  SETS.forEach((s, i) => { const b = new Build(); s(b); G['set' + i] = b.done(); }); G.harness = harness(345); G.irons = harness(348);
  G.barge = barge(l); G.engine = engine(l); G.puff = puff(); G.stone = stone(); G.barrow = barrow(); G.dog = dog(l); G.notice = notice(); G.duo = couple(l ? 2 : 1); G.duos = couple(0);
  { const b = new Build(); b.as(345).rod(V(0, -2.9, 0), V(0, .12, 0), .024, { seg: 6, n: 1 }); for (let i = 0; i < 14; i++) { b.as(351); b.w = i % 2 ? 2 : 0; b.sheet((u, v) => { const a = (i + v) / 14 * TAU, R = .03 + 1.30 * u, e = Math.sin(v * PI); return V(Math.cos(a) * R * (1 - .03 * e * u), .11 - .44 * Math.pow(u, 1.7) + .05 * e * u, Math.sin(a) * R * (1 - .03 * e * u)); }, 5, 3); } b.w = 0; G.parasol = b.done(); }
  const p = new Build(); p.geo(new THREE.PlaneGeometry(1, 1), null, 353); G.pic = p.done();
  return G;
}

// ---- what things are made of
// uRoomT.x: how big a metre is just now. uRoomU, uMorph: where the light in the bar stops, for this country's and the one outside it: nose, tail, half its width, how far it spills
const SPILL = `{float g_=0.;for(int i=0;i<2;i++){vec4 B_=i==0?uRoomU:uMorph;if(B_.w<=0.)continue;vec2 q_=vec2(max(vP.x-B_.x,B_.y-vP.x),abs(vP.z)-B_.z);float d_=length(max(q_,0.));g_=max(g_,exp(-d_/B_.w)*mix(1.,.30,smoothstep(6.,90.,B_.w))*exp(-max(0.,vZ-60.)/330.));}pig=mix(pig,vec3(.34,.93,.93),.66*g_);}`;
const SAND = `vec2 g_=vP.xz/uRoomT.x;float fw_=sqrt(length(dFdx(g_))*length(dFdy(g_)))*14.;float lo_=log(fw_)/log(2.15443469);float m0_=floor(lo_),t_=lo_-m0_;
  for(int i=0;i<2;i++){float m_=m0_+float(i)+1.;vec2 q_=g_/pow(2.15443469,m_);float sd_=mod(m_,6.);q_+=sd_*17.3;q_*=vec2(.35,1.);vec2 c_=floor(q_);float h_=h21(c_+sd_*7.);vec2 f_=fract(q_)-vec2(.5,.3+.4*h21(c_+31.));float w_=i==0?1.-t_:t_;if(h_>.88)ink=max(ink,w_*.7*smoothstep(.05,.0,abs(f_.y))*smoothstep(.40*fract(h_*37.),.0,abs(f_.x)));}`;
const JOINT = (a, b, w) => `line(.5-abs(fract(${a})-.5),${w})`;
export const surf = {
  340: `hs=0.;chk=0.;wrapL=0.;alb=1.;lineS=0.;pig=vec3(1.,.965,.90);pa=1.;${SAND}
    if(uRoomT.y>0.&&n.y>.9){vec2 j_=vO.xz/vec2(5.2,3.4);j_.x+=.5*mod(floor(j_.y),2.);vec2 e_=fwidth(vO.xz/vec2(5.2,3.4));float f_=smoothstep(.22,.05,max(e_.x,e_.y))*smoothstep(26.,7.,uRoomT.x);vec2 a_=.5-abs(fract(j_)-.5);ink=max(ink,f_*.42*max(smoothstep(e_.x*1.1,0.,a_.x),smoothstep(e_.y*1.1,0.,a_.y)));}${SPILL}`,
  341: `hs=0.;chk=0.;wrapL=0.;alb=.97;lineS=.7;pig=vec3(1.,.955,.88);pa=1.;{float H_=1.15,al_=abs(n.x)>abs(n.z)?vO.z:vO.x;vec2 j_=vec2(al_/2.4,vO.y/H_);j_.x+=.5*mod(floor(j_.y),2.);vec2 e_=fwidth(vec2(al_/2.4,vO.y/H_));float f_=smoothstep(.30,.08,max(e_.x,e_.y));vec2 a_=.5-abs(fract(j_)-.5);if(abs(n.y)<.7)ink=f_*.5*max(smoothstep(e_.x*1.1,0.,a_.x),smoothstep(e_.y*1.1,0.,a_.y));}${SPILL}`,
  342: `hs=0.;chk=0.;wrapL=0.;float s_=fract((vO.x*.8+vO.y*.7)/11.-uTime*.20);float st_=smoothstep(.0,.03,s_)*smoothstep(.5,.47,s_);float up_=max(0.,n.y);alb=0.;emis=.60+.17*st_*uTile.x+.55*up_*up_+.34*max(0.,n.x)+uTile.y;lineS=1.;`,
  343: `hs=0.;chk=0.;wrapL=.04;pa=1.;{int bo=int(vK.z+.5),zo=int(vK.w+.5),Q=int(vO.z+.5),pt=Q>>10,ca=min(Q&31,27),cb=min((Q>>5)&31,27),cu=int(vO.x);float tn=min(.999,fract(vO.x)/.98),h_=vO.y,ly=uv.x,an=fract(uv.y),fa=.5-abs(an-.5),ew=fwidth(uv.y)+1e-4,eh=fwidth(ly)+1e-4;
    const vec3 IK[28]=vec3[28](${INKS.map(c => `vec3(${c.map(v => v.toFixed(3)).join()})`).join()});const vec3 SK[6]=vec3[6](${SKINS.map(c => `vec3(${c.map(v => v.toFixed(3)).join()})`).join()});
    bool on_=cu==1||cu==2&&ly>-.245||cu==3&&ly>-.14||cu==4&&ly>-.26||cu==7&&ly>-.06;if(bo==1&&(ly>.392||pt==14&&ly>.29+.02*cos(an*6.283)))on_=false;
    float tk=tn*5.;int ti=int(tk);vec3 sk=mix(SK[ti],SK[min(5,ti+1)],fract(tk)),c_=sk;bool tor=bo==1,lim=bo>2&&bo<13;
    if(cu==5)c_=vec3(1.,.99,.96);else if(cu==6)c_=vec3(.11,.07,.06);
    else if(!on_){
      if(bo==2&&zo>9){float cz=smoothstep(26.,60.,h_);vec3 hr=IK[cb];float up_=step(.5,float(zo-10));
        c_=mix(c_,c_*vec3(1.,.80,.76),cz*.55*smoothstep(.055,.0,length(vec2((fa-.105)*.55,ly-.128))));
        if(up_<.5)c_=mix(c_,vec3(.12,.08,.08),cz*smoothstep(1.,.75,length(vec2((fa-.066)/.017,(ly-.164)/.017))));
        c_=mix(c_,mix(hr*.7,c_,.15),cz*smoothstep(.006,.003,abs(ly-.196+fa*.05-.004))*step(.03,fa)*step(fa,.112));
        c_=mix(c_,mix(c_*.62,vec3(.72,.26,.26),.45),cz*smoothstep(1.,.7,length(vec2(fa/.052,(ly-.090)/.0085))));
        if(pt==1)c_=mix(c_,hr,step(ly,.118-.05*smoothstep(.07,.0,fa)+.10*smoothstep(.13,.24,fa))*step(1.,length(vec2((fa-.262)/.034,(ly-.164)/.028)))*(1.-smoothstep(1.,.8,length(vec2(fa/.05,(ly-.090)/.010)))));
        if(pt==3||pt==1&&up_>.5)c_=mix(c_,hr,smoothstep(1.,.85,length(vec2(fa/.115,(ly-.1125+.16*fa)/.0125))));
        if(pt==2){float r_=length(vec2((fa-.068)*.50,ly-.166));ink=max(ink,.9*cz*max(smoothstep(.0045,.0025,abs(r_-.0225)),smoothstep(.0035,.0018,abs(ly-.170))*step(abs(fa-.068),.10)*step(.0215,r_)));}
        if(pt==4||up_>.5&&pt==1)ink=max(ink,.30*max(smoothstep(.003,.001,abs(ly-.218-.004*cos(an*50.)))*step(fa,.09),smoothstep(.004,.001,abs(fa-.115-.10*(.13-ly)))*step(.10,ly)*step(ly,.14)));}
    }else if(ca<26){c_=IK[ca];vec3 d_=IK[cb];float m=0.,fd=smoothstep(.75,.30,ew*(lim?7.:14.)),nn=lim?6.:bo==13?18.:12.,vv=bo==13?.085:.062;
      if(pt==1){float x_=abs(fract(uv.y*nn)-.5),w_=ew*nn;m=mix(.42,smoothstep(.21+w_*.6,.21-w_*.6,x_),smoothstep(.8,.35,w_));}
      else if(pt==2){float x_=abs(fract(ly/vv/1.25)-.5),w_=eh/vv/1.25;m=mix(.5,smoothstep(.25+w_*.6,.25-w_*.6,x_),smoothstep(.8,.35,w_));}
      else if(pt==3){float w_=max(eh,.004);m=lim?smoothstep(.024+w_,.024-w_,abs(ly+(bo==4||bo==7||bo==10||bo==12?.12:.19))):tor?max(smoothstep(.024+w_,.024-w_,min(abs(ly-.10),abs(ly-.22))),smoothstep(.014+ew,.014-ew,abs(fa-.10))*step(.22,ly)):0.;}
      else if(pt==4){vec2 g_=vec2(uv.y*nn,ly/vv);g_.x+=.5*mod(floor(g_.y),2.);float w_=max(ew*nn,eh/vv);m=mix(.22,smoothstep(.27+w_*.6,.27-w_*.6,length(fract(g_)-.5)),smoothstep(.8,.35,w_));}
      else if(pt==5&&tor){m=smoothstep(ew,-ew,fa-.020-.05*max(0.,.24-ly)*step(.03,ly))*step(ly,.37);ink=max(ink,.6*fd*smoothstep(.006,.002,abs(ly-.335-fa*.3))*step(fa,.12));}
      else if(pt==6&&tor){float v_=(ly-.05)*.36;m=0.;float in_=smoothstep(ew,-ew,fa-v_);c_=mix(c_,vec3(1.,.985,.95),in_);c_=mix(c_,d_,in_*smoothstep(ew,-ew,fa-.020));ink=max(ink,.55*fd*smoothstep(ew*1.6,0.,abs(fa-v_))*step(.05,ly));}
      else if(pt==7&&!lim){float y_=tor?ly:ly+.4;m=0.;c_=mix(c_,d_,smoothstep(1.,.7,length(vec2((fa-.050)/.017,(abs(fract(ly/.085)-.5)*.085)/.017)))*fd);ink=max(ink,.5*fd*smoothstep(ew*1.5,0.,abs(fa-.0))*step(ly,.34));if(tor)c_=mix(c_,c_*.82,step(.345,ly)*fd);}
      else if(pt==8){if(tor){float v_=(ly+.02)*.30;c_=mix(c_,IK[16],smoothstep(ew,-ew,fa-v_));m=smoothstep(.030+ew,.030-ew,abs(fa-v_-.012));}else if(bo==0)m=smoothstep(eh,-eh,abs(ly-.05)-.026);else if(bo==13)m=max(smoothstep(ew,-ew,fa-.022),step(ly,-.94));else m=bo==10||bo==12?step(ly,-.185):0.;}
      else if(pt==9){float n_=nn*.8,w_=ew*n_,a_=smoothstep(.25+w_,.25-w_,abs(fract(uv.y*n_)-.5)),b_=smoothstep(.25,.23,abs(fract(ly/vv/1.3)-.5));m=mix(.5,(a_+b_)*.5,smoothstep(.8,.35,w_));}
      else if(pt==10){c_=mix(c_,vec3(1.),smoothstep(.05,.0,abs(fa-.11))*.8);float y_=ly/(lim?.145:.095);ink=max(ink,.62*fd*smoothstep(fwidth(y_)*1.5+.03,.0,abs(fract(y_)-.5)));if(tor)ink=max(ink,.5*fd*smoothstep(ew*1.5,0.,fa));}
      else if(pt==11){m=tor?max(smoothstep(ew,-ew,fa-.135)*step(ly,.25),max(smoothstep(.022+ew,.022-ew,abs(fa-.110))*step(.24,ly),step(ly,.07))):lim&&bo>8?0.:1.;}
      else if(pt==12)m=tor?smoothstep(eh,-eh,abs(ly-.215)-.040):bo==9||bo==11?smoothstep(eh,-eh,abs(ly+.11)-.034):0.;
      else if(pt==13){float t_=max(step(.315,ly)*(tor?1.:0.),tor?smoothstep(ew,-ew,abs(an-.055)-.024)*step(.06,ly):0.);float s_=smoothstep(.0,.0,0.);c_=mix(c_,mix(d_,mix(d_,vec3(1.),.62),step(.5,fract(ly/.05))*fd),t_);}
      else if(pt==14){m=bo==13?smoothstep(.03,.02,abs(ly+.90)):tor?smoothstep(.02,.012,abs(ly-.265)):0.;}
      else if(pt==15&&tor){m=smoothstep(eh,-eh,min(abs(ly-.095),abs(ly-.215))-.017);ink=max(ink,.6*fd*smoothstep(ew*1.5,0.,fa));}
      c_=mix(c_,d_,clamp(m,0.,1.));
      if(bo==13)ink=max(ink,.20*smoothstep(70.,150.,h_)*smoothstep(ew*20.,0.,abs(fract(uv.y*13.)-.5)));
    }else c_=IK[ca];
    float m_=max(c_.r,max(c_.g,c_.b));pig=c_/m_;alb=.5;emis=m_;if(cu==1&&ca>25){emis=1.7;alb=0.;}
    lineS=mix(.18,.78,smoothstep(16.,90.,h_));if(cu==5||cu==6)lineS=.3;}`,
  344: `hs=0.;chk=0.;alb=0.;lift=mix(.33,1.,uTile.x);lineS=0.;pig=uv.y>5.&&uv.x>.5?vec3(.36,.66,.98):vec3(1.,.965,.90);pa=1.;${SPILL}`,
  345: `hs=0.;chk=0.;wrapL=0.;alb=.92;lineS=mix(.9,.36,smoothstep(.035,.10,fwidth(uv.y)));pig=vec3(.80,.62,.42);pa=1.;`,
  346: `hs=0.;chk=0.;wrapL=0.;emis=uTile.x*(.62+.3*step(.5,abs(n.z)));alb=.30;lineS=1.;pig=vec3(.6,.52,.46);pa=1.;if(uTile.x<.5&&(abs(n.z)>.5||n.y>.9&&vK.y>50.))ink=.94;`,
  347: `hs=0.;chk=0.;wrapL=0.;{vec2 w_=vP.xz/uRoomT.x;float a_=vn(vec2(w_.x*.30+uTime*.30,w_.y*.85))+.6*vn(vec2(w_.x*.8-uTime*.45,w_.y*2.1+9.)),e_=fwidth(a_)*1.2+.004;alb=.50;lift=.42;lineS=0.;pig=mix(vec3(.30,.60,.90),vec3(.38,.68,.93),smoothstep(.62,.64,a_));pig=mix(pig,vec3(.25,.53,.86),smoothstep(.985,1.,1.62-a_));ink=-.55*smoothstep(e_,0.,abs(a_-1.12)-.012)*smoothstep(.10,.02,e_);pa=1.;}${SPILL.replace('.66*g_', '.42*g_')}`,
  348: `hs=0.;chk=0.;wrapL=0.;alb=.74;spec=.5;lineS=mix(.9,.15,smoothstep(.14,.5,length(fwidth(vO))));pig=vec3(.52,.62,.80);pa=1.;`,
  349: `hs=0.;chk=0.;wrapL=0.;pa=1.;if(uTile.y>3.){lineS=.6;alb=.9;pig=vec3(.86,.80,.92);ink=mix(.80,.55,step(.56,vn(vO.xz*vec2(2.6,2.1)+vO.y*vec2(1.7,2.9))));}else{ // a flat-bottomed cloud: five circles standing on a line, each with its curl
      float sd_=vO.x,a_=vO.y;vec2 q_=vec2(uv.x*(vO.z>.5?-1.:1.),uv.y),w_=fwidth(uv);float e_=max(w_.x,w_.y),d_=9.,in_=0.,cr=0.;const vec3 C5[5]=vec3[5](vec3(-.60,-.24,.26),vec3(-.24,.02,.38),vec3(.20,.12,.44),vec3(.60,-.16,.30),vec3(.0,-.30,.30));
      for(int i=0;i<5;i++){vec3 c_=C5[i];float r_=c_.z*(.86+.26*fract(sd_*(7.3+float(i)*3.1)));vec2 v_=q_-vec2(c_.x+.10*(fract(sd_*(3.7+float(i)))-.5),c_.y);float l_=length(v_)-r_;
        float t_=atan(v_.y,v_.x),ar=smoothstep(1.25,.95,abs(t_-.9-float(i)*.16));float sp_=length(v_)-r_*(.60-.10*(t_-.9));if(l_<0.)cr=0.;cr=max(cr,max(smoothstep(e_*1.4,e_*.4,abs(l_))*step(d_,-e_*1.5)*step(-.2,v_.y+.3*r_),l_<0.?ar*smoothstep(e_*1.4,e_*.4,abs(sp_)):0.));d_=min(d_,l_);}
      d_=max(d_,-.46-q_.y);if(d_>0.)discard;
      float s_=smoothstep(.012,-.012,q_.y+.20+.05*sin(q_.x*7.+sd_*9.));alb=0.;lineS=.62;pig=mix(vec3(1.,.985,.95),vec3(.93,.80,.76),s_);pig=mix(vec3(.86,.78,.80),pig,smoothstep(0.,.16,a_));lift=.97;ink=max(cr*.55,.7*smoothstep(-e_*2.2,-e_*.8,d_))*smoothstep(.085,.025,e_);lineS=.62*smoothstep(.13,.04,e_);}`,
  350: `hs=0.;chk=0.;wrapL=.0;alb=.96;lineS=.8;pig=vec3(.99,.90,.80);pa=1.;{float y_=vO.y/9.+.35*vn(vO.xz*.02);ink=.4*line(.5-abs(fract(y_)-.5),.05)*step(.35,vn(vec2(vO.x*.03+floor(y_)*7.,vO.z*.03)))*step(abs(n.y),.9);}`,
  351: `hs=0.;chk=0.;wrapL=0.;pa=1.;lineS=.85;trans=.9;pig=vec3(1.,.975,.92);alb=.97;int w_=int(vK.w+.5);if(w_==1){float e_=fwidth(uv.x*6.);ink=.45*max(smoothstep(e_*1.1,0.,.5-abs(fract(uv.x*6.)-.5)),smoothstep(fwidth(uv.y*4.)*1.1,0.,.5-abs(fract(uv.y*4.)-.5)))*smoothstep(.4,.1,e_);pig=mix(pig,vec3(.88,.60,.52),step(.84,uv.y)*step(uv.y,.93));}else if(w_==2)pig=vec3(.84,.50,.44);else if(w_==4)lift=.86;else if(w_==5){vec2 g_=step(.5,fract(uv*vec2(7.,5.)));pig=mix(vec3(1.,.97,.92),vec3(.90,.36,.30),(g_.x+g_.y)*.5);}else if(w_==6)pig=mix(vec3(1.,.97,.92),vec3(.93,.37,.30),step(.5,fract(uv.y*4.5+.25)));else if(w_==3){trans=.1;alb=.70;pig=vec3(.72,.68,.50);ink=.6*line(.5-abs(fract(uv.x*14.+abs(uv.y-.5)*5.)-.5),.12);}`,
  352: `hs=0.;chk=0.;wrapL=0.;alb=.97;lineS=1.;pig=vec3(1.,.95,.87);pa=1.;emis=1.05*smoothstep(.0,.55,vUv.y)*(.75+.35*vUv.y)*(n.y>.6?1.2:.92);if(emis<=0.){float y_=vO.y/1.9;ink=.4*line(.5-abs(fract(y_)-.5),.02)*step(abs(n.y),.6);}`,
  353: `hs=0.;chk=0.;alb=0.;lineS=1.;vec3 t_=texture(uPage,uv).rgb;float f_=step(max(abs(uv.x-.5),abs(uv.y-.5)),.485);t_=mix(vec3(.965,.937,.878),t_,f_);pig=t_;pa=1.;lift=max(t_.r,max(t_.g,t_.b));`,
  354: `hs=0.;chk=0.;wrapL=0.;pa=1.;lineS=mix(.3,.95,smoothstep(16.,80.,vO.y));vec3 c_=vec3(.93,.70,.42);if(vK.w>.5){c_=vec3(.13,.10,.10);}else if(vK.z>1.5&&vK.z<2.5&&uv.x>.32||vK.z>2.5&&vO.x<.09)c_=vec3(1.,.97,.92);float m_=max(c_.r,max(c_.g,c_.b));pig=c_/m_;alb=.5;emis=m_;`,
  // the two of them, close to. Flat inks, and a pen line only where cloth would really fold
  355: `
#define LN(d,w) smoothstep(max(w,fwidth(d)*.55)+fwidth(d)*.7,max(w,fwidth(d)*.55)-fwidth(d)*.7,abs(d))
#define LF(x,s,w) smoothstep(max(w,fwidth(x)*s*.55)+fwidth(x)*s*.7,max(w,fwidth(x)*s*.55)-fwidth(x)*s*.7,abs(fract(x)-.5)*s)
#define IN(x,a,b) (step(a,x)*step(x,b))
#define TP(b) (smoothstep(0.,.35,b)*smoothstep(1.,.45,b)*step(0.,b)*step(b,1.))
hs=0.;chk=0.;wrapL=.04;pa=1.;{int Q=int(vK.z+.5),ca=Q&31,cb=(Q>>5)&31,ty=int(vK.w+.5);const vec3 IK[28]=vec3[28](${INKS.map(c => `vec3(${c.map(v => v.toFixed(3)).join()})`).join()});const vec3 SK[6]=vec3[6](${SKINS.map(c => `vec3(${c.map(v => v.toFixed(3)).join()})`).join()});
    vec3 c_=IK[min(ca,27)],d_=IK[min(cb,27)],q=vO;float u=uv.x,v=uv.y,fa=.5-abs(v-.5),um=vO.x,cr=vO.y,rr=vO.z,e_=fwidth(u)+1e-4,g_=fwidth(fa)+1e-4,rb=0.,ls=1.,pz=max(length(dFdx(vP)),length(dFdy(vP)))/uTile.x,fe=smoothstep(.0052,.0024,pz),fd=smoothstep(.55,.2,fwidth(v)*46.),b,d;float ba=floor((idv+5.)/10.)*10.;
    if(ty==2||ty==7||ty==3)idv=ba+(idv-ba)*.035*smoothstep(.16,.66,u);
    if(ty==1){c_=mix(c_,d_,smoothstep(-e_,e_,min(u-.585,.735-u)));rb=max(step(u,.092),step(.962,u));ink=max(ink,.62*max(LN((u-.094)*.55,.0013),LN((u-.960)*.55,.0011)));
      b=(.285-fa)/.15;d=(u-.70)*.55+b*.105-.030*sin(b*3.1);ink=max(ink,.75*LN(d,.0026*TP(b))*TP(b));b=(.27-fa)/.08;d=(u-.655)*.55+b*.075;ink=max(ink,.6*LN(d,.0020*TP(b))*TP(b));b=(fa-.29)/.10;d=(u-.68)*.55+b*.06;ink=max(ink,.65*LN(d,.0022*TP(b))*TP(b));
      b=(fa-.03)/.17;d=(u-.150)*.55-.020*b*b;ink=max(ink,.5*LN(d,.0020*TP(b))*TP(b));}
    else if(ty==2||ty==7){float uE=ty==2?.607:.585,L=ty==2?.625:.56;if(ty==2)c_=mix(c_,d_,smoothstep(-e_,e_,min(u-.355,.465-u)));rb=step(.930,u);fe*=smoothstep(.0055,.0024,fwidth(u)*L);ink=max(ink,.62*LN((u-.928)*L,.0012));float w_=abs(v-.5);for(int i=-1;i<2;i++){float f=float(i);b=1.-w_/(.31-.06*abs(f));d=(u-uE-.004)*L-f*(.004+.085*w_);ink=max(ink,.60*cr*fe*LN(d,.0026*b)*smoothstep(0.,.25,b));}
      b=(v-.30)/.26;d=(u-.80)*L+.020*b;ink=max(ink,.45*LN(d,.0016*TP(b))*TP(b));b=(v-.62)/.22;d=(u-.86)*L-.018*b;ink=max(ink,.45*LN(d,.0016*TP(b))*TP(b));}
    else if(ty==3){fe*=smoothstep(.0060,.0026,fwidth(u)*.84);ink=max(ink,.32*LN((fa-.25)*6.283*rr,.0008)*step(.12,u));for(int i=-1;i<2;i++){float f=float(i),w_=.5-fa;b=1.-(.5-w_)/(.30-.05*abs(f));d=(u-.50)*.84-f*(.006+.10*(.5-w_));ink=max(ink,.6*cr*fe*LN(d,.0030*b)*smoothstep(0.,.3,b));}
      b=(fa+.02)/.24;d=(u-.455)*.84+.020*b*b;ink=max(ink,.5*cr*fe*LN(d,.0022*TP(b))*TP(b));
      b=(v-.02)/.30;d=(u-.845)*.84-.020*sin(b*3.1);ink=max(ink,.75*LN(d,.0028*TP(b))*TP(b));b=(v-.66)/.32;d=(u-.885)*.84-.016*sin(b*3.1);ink=max(ink,.75*LN(d,.0026*TP(b))*TP(b));b=(v-.10)/.34;d=(u-.925)*.84-.012*sin(b*3.1);ink=max(ink,.65*LN(d,.0024*TP(b))*TP(b));}
    else if(ty==4){b=(u-.25)/.45;ink=max(ink,.6*LN((fa-.16-.09*b)*.9,.0016)*IN(b,0.,1.));}
    else if(ty==5||ty==0){if(idv-ba<-1.&&idv-ba>-4.5){ls=mix(1.,.55,smoothstep(.0034,.0062,pz));if(pz>.0042)idv=ba-3.5;}float tk=ca==1?3.62:1.15;int ti=int(tk);c_=mix(SK[ti],SK[ti+1],fract(tk));if(cr>.5){float n_=length(vec2((u-.88)/.085,fa/.15));c_=mix(c_,mix(c_,vec3(1.,.90,.84),.55),smoothstep(1.08,.95,n_));ink=max(ink,.35*smoothstep(.16,.04,abs(n_-1.))*step(u,.92));ink=max(ink,.4*(LN((u-.40)*.08,.0008)+LN((u-.66)*.08,.0007))*step(fa,.13));}}
    else if(ty==6){float fm=fa*6.283*rr,wv=max(0.,u-.50)*.150,o_=fm-wv;vec3 bl=vec3(1.,.985,.95);float tr=smoothstep(.0008,-.0008,abs(o_-.007)-.007);
      if(u>.50&&o_<0.){c_=bl;ink=max(ink,.4*LN(fm,.0007));d=length(vec2(fm,(fract(u*17.)-.5)/17.*.47))-.0045;ink=max(ink,.5*LN(d,.0008)*step(u,.92));float co=smoothstep(.0008,-.0008,(u<.90?1.:0.)+abs(fm-.012)-.03);ink=max(ink,.55*LN((u-.90)*.47-fm*.5,.0010)*step(.86,u));}
      else{if(u<=.50){tr=smoothstep(.0008,-.0008,fm-.0135);d=length(vec2(fm,(fract(u*9.5+.1)-.5)/9.5*.47))-.0078;}else d=1.;c_=mix(c_,d_,tr);ink=max(ink,.6*LN(u<=.50?fm-.0135:o_-.014,.0010));if(u>.50)ink=max(ink,.8*LN(o_,.0014));if(d<.0012&&u>.05){c_=IK[2];ink=max(ink,.8*LN(d,.0010));}}
      rb=step(u,.085)*step(.0135,fm);ink=max(ink,.55*LN((u-.087)*.47,.0011)*step(.0135,fm));vec2 k_=abs(vec2((fa-.165)*6.283*.17,(u-.22)*.47))-vec2(.042,.036);d=max(k_.x,k_.y);ink=max(ink,.6*LN(d,.0011));ink=max(ink,.45*LN(k_.y+.012,.0008)*step(d,0.)*step(.22,u));
      b=(.285-fa)/.13;d=(u-.72)*.47+b*.085-.026*sin(b*3.1);ink=max(ink,.7*LN(d,.0024*TP(b))*TP(b));b=(fa-.29)/.10;d=(u-.70)*.47+b*.05;ink=max(ink,.6*LN(d,.0020*TP(b))*TP(b));}
    else if(ty==8){vec2 k_=vec2(v*22.,um/.052);k_.x+=.5*mod(floor(k_.y),2.);c_=mix(c_,d_,smoothstep(.26+fwidth(k_.y),.26-fwidth(k_.y),length((fract(k_)-.5)*vec2(.95,1.))));float t_=smoothstep(.50,.80,u);ink=max(ink,.62*LF(v*9.+.064,.11,.0022*t_)*smoothstep(.0,.2,t_)*step(.35,fract(floor(v*9.+.064)*.37+.2)));ink=max(ink,.5*LN((u-.965)*.8,.0009));
      b=(v-.03)/.20;d=(u-.30)*.8+cr*.05*b-.02;ink=max(ink,.6*cr*LN(d,.0024*TP(b))*TP(b));b=(v-.80)/.18;d=(u-.26)*.8-cr*.04*b;ink=max(ink,.6*cr*LN(d,.0024*TP(b))*TP(b));}
    else if(ty==9){c_=mix(c_,d_,step(.5,fract(u*5.)));vec2 k_=vec2(fa*30.,um/.012);float z_=abs(fract(k_.x)-.5),w_=fwidth(k_.y);ink=max(ink,.42*smoothstep(.16+w_,.16-w_,abs(fract(k_.y+z_*1.3)-.5))*smoothstep(.9,.3,w_));ink=max(ink,.5*LF(u*10.+.5,.05,.0006));}
    else if(ty==10){c_=mix(c_,d_,smoothstep(.012+e_,.012-e_,abs(u-.86)));ink=max(ink,.30*LF(v*4.+.10,.05,.0009)*smoothstep(.1,.5,u));}
    else if(ty==11){ink=max(ink,.75*LN(q.y-.0185,.0011));c_=mix(c_,vec3(.98,.91,.75),step(q.y,.0185));}
    else if(ty==12){c_=mix(c_,vec3(.16,.13,.15),step(q.y,.021));ink=max(ink,.8*LN(q.y-.021,.0010));c_=mix(c_,vec3(.55,.50,.54),smoothstep(1.,.8,length((q.xy-vec2(.135,.066))/vec2(.024,.007))));float x_=fract(q.x/.016)-.5;c_=mix(c_,vec3(.98,.91,.75),smoothstep(.16,.10,abs(x_+q.z*4.*sign(q.z)*.6))*IN(q.x,.028,.082)*step(.070,q.y)*step(abs(q.z),.018));}
    else if(ty==13){float a_=atan(q.z,q.x+.012),r_=length(q.xz+vec2(.012,0.)),pk=step(.060,q.x)*step(q.y,.086);ink=max(ink,.42*LF(a_/6.283*8.+.5,r_*.785,.0008)*(1.-pk)*step(.02,r_)*smoothstep(.075,.10,q.y));ink=max(ink,.5*LN(r_-.0135,.0010)*step(.12,q.y));ink=max(ink,.35*LN(length(vec2((q.x-.058)/1.18,q.z))-.074,.0008)*pk*step(.066,q.x));}
    else if(ty==16){vec3 a_=abs(q);float f=a_.x>a_.y&&a_.x>a_.z?q.y+q.z*.7:a_.y>a_.z?q.x*.8-q.z:q.x+q.y*.5;ink=max(ink,.5*LF(f/.0125,.0125,.0008));}
    ink=max(ink,.40*rb*fd*LF(v*(ty==1||ty==6?58.:26.),1.,.10));ink*=smoothstep(.0085,.0032,pz);
    float m_=max(c_.r,max(c_.g,c_.b));pig=c_/m_;alb=.5;emis=m_;lineS=ls;}`,
  // two faces. vO is where on the head, and the rest is how they're feeling
  356: `
#define LN(d,w) smoothstep(max(w,fwidth(d)*.55)+fwidth(d)*.7,max(w,fwidth(d)*.55)-fwidth(d)*.7,abs(d))
#define LF(x,s,w) smoothstep(max(w,fwidth(x)*s*.55)+fwidth(x)*s*.7,max(w,fwidth(x)*s*.55)-fwidth(x)*s*.7,abs(fract(x)-.5)*s)
#define TP(b) (smoothstep(0.,.35,b)*smoothstep(1.,.45,b)*step(0.,b)*step(b,1.))
hs=0.;chk=0.;wrapL=.04;pa=1.;{const vec3 SK[6]=vec3[6](${SKINS.map(c => `vec3(${c.map(v => v.toFixed(3)).join()})`).join()});vec3 p=vO;float wo=step(40.,mod(idv,200.)-60.);int A_=int(vK.z+.5),B_=int(vK.w+.5);float bl=float(A_&63)/63.,sm_=float((A_>>6)&63)/63.,wm=float(A_>>12),pf=float(B_&63)/63.,br=float((B_>>6)&63)/63.;
    float tk=wm>.5?1.15:3.62;int ti=int(tk);vec3 sk=mix(SK[ti],SK[ti+1],fract(tk)),c_=sk,li=sk*mix(vec3(.50,.40,.42),vec3(.72,.46,.44),wm);float lon=atan(p.z,p.x+.015),a=abs(lon),sd=sign(p.z),R=.098,b,d;
    // roses
    c_=mix(c_,mix(sk,vec3(.98,.45,.38),wm>.5?.42:.28),smoothstep(1.,.55,length(vec2((a-.60)*R/.024,(p.y+.030-.004*sm_)/.017))));
    float ey=wm>.5?.007:.012,ex=wm>.5?.375:.370;vec2 E=vec2((a-ex)*R,p.y-ey);float op=1.-bl,w=wm>.5?.0180:.0175,h=(wm>.5?.0125:.0115)*op*(1.-.30*sm_);float s_=E.x/w,cu=max(0.,1.-s_*s_),up=h*pow(cu,.55)*(E.y>0.?1.:.72);
    if(p.x>0.){
      if(op>.22){float in_=smoothstep(.0006,-.0006,abs(E.y)-up)*step(abs(s_),1.);c_=mix(c_,vec3(1.,.99,.97),in_);vec2 g=E-vec2(uv.x*sd*.0085,uv.y*.006);c_=mix(c_,vec3(.13,.09,.09),in_*smoothstep(.0068,.0056,length(g)));c_=mix(c_,vec3(1.),in_*smoothstep(.0021,.0014,length(g-vec2(-.002*sd,.0025))));
        d=E.y-h*pow(cu,.55);ink=max(ink,LN(d,.0015)*step(abs(s_),1.02));d=E.y+.72*h*pow(cu,.55);c_=mix(c_,li,.8*LN(d,.0008)*step(abs(s_),.95));}
      else{d=E.y-mix(-.0050*cu+.002,.0062*cu-.0030,smoothstep(.25,.6,sm_));ink=max(ink,LN(d,.0017)*step(abs(s_),1.05));}
      if(wm>.5){b=(s_-.80)/.62;d=E.y-.0045-(b*.004)-(op>.22?0.:sm_*-.004);ink=max(ink,.9*LN(d,.0011*(1.-b))*step(0.,b)*step(b,1.));}
      // the lid above, the bag below, and sixty years of laughing at each other's jokes
      b=(s_+1.05)/2.2;d=E.y-.0135-.0035*sin(b*3.1)-.002*br;c_=mix(c_,li,.8*LN(d,.0008)*TP(b)*op);b=(s_+.75)/1.7;d=E.y+.0165-.0045*(1.-sin(b*3.1));c_=mix(c_,li,.9*LN(d,.0009)*TP(b));
      for(int i=-1;i<2;i++){float f=float(i);vec2 o=E-vec2(w*1.28+.001*abs(f),-.001+f*.0055);float an=f*.42-.10+.25*sm_;vec2 u_=vec2(cos(an),sin(an));b=dot(o,u_)/(.0125+.006*sm_);d=dot(o,vec2(-u_.y,u_.x))-.0014*sin(b*3.1);c_=mix(c_,li,(.65+.35*sm_)*LN(d,.0010)*TP(b));}
      for(int i=0;i<2;i++){float f=float(i);b=(lon+.52-.06*f)/(1.04-.12*f);d=p.y-.058-.012*f-.002*sin(b*12.)-.003*br;c_=mix(c_,li,(.30+.6*br)*LN(d,.0009)*TP(b));}
      b=(-.030-p.y)/.050;d=(a-(wm>.5?.30:.34)-(.20+.10*sm_)*smoothstep(0.,1.,b))*R;c_=mix(c_,li,(.55+.45*sm_)*LN(d,.0011)*TP(b));
      b=(p.y+.112)/.026;d=(a-.46-.06*sin(b*3.))*R;c_=mix(c_,li,.6*sm_*LN(d,.0009)*TP(b));
      // mouths
      float x_=lon*R,my=wm>.5?-.0600:-.0790,mw=(wm>.5?.0200:.0190)+.0085*sm_,t_=x_/mw,ml=my+(.0115*sm_-.0015)*(t_*t_-.45),oo=smoothstep(.15,.5,pf);
      if(wm>.5)c_=mix(c_,vec3(.88,.36,.34),(1.-oo)*smoothstep(.0007,-.0007,abs(p.y-ml)-.0052*(1.-t_*t_)*(p.y>ml?.75:1.))*step(abs(t_),1.));
      ink=max(ink,(1.-oo)*.9*LN(p.y-ml,.0011)*step(abs(t_),1.));b=abs(t_);d=length(vec2(x_-sign(x_)*mw,p.y-ml))-.0042;c_=mix(c_,li,.8*sm_*LN(d,.0009)*step(mw,abs(x_)));
      d=length(vec2(x_,(p.y-my-.002)*.85))-.0066*oo;if(oo>.05){c_=mix(c_,vec3(.42,.14,.14),smoothstep(.0006,-.0006,d));ink=max(ink,.9*oo*LN(d,.0011));}
      d=length(vec2((abs(p.z)-(wm>.5?.0075:.0125))/1.5,p.y+(wm>.5?.0290:.0425)))-.0024;ink=max(ink,.75*smoothstep(.0010,-.0006,d)*step(.085,p.x));}
    // ears
    if(a>1.15){d=length(vec2((p.x+(wm>.5?.010:.012))/(wm>.5?.0105:.0140),(p.y+(wm>.5?.005:.001))/(wm>.5?.0185:.0250)))-1.;c_=mix(c_,li,.75*LN(d*.014,.0009)*step(.074,abs(p.z))*step(-.6,(p.y+.02)/.03));}
    float m_=max(c_.r,max(c_.g,c_.b));pig=c_/m_;alb=.5;emis=m_;lineS=1.;}`,
  357: `
#define LN(d,w) smoothstep(max(w,fwidth(d)*.55)+fwidth(d)*.7,max(w,fwidth(d)*.55)-fwidth(d)*.7,abs(d))
#define LF(x,s,w) smoothstep(max(w,fwidth(x)*s*.55)+fwidth(x)*s*.7,max(w,fwidth(x)*s*.55)-fwidth(x)*s*.7,abs(fract(x)-.5)*s)
hs=0.;chk=0.;wrapL=.04;pa=1.;{vec3 p=vO,c_=vec3(.97,.965,.95);int ty=int(vK.w+.5);float f=0.,k=0.,t=0.;
    if(ty==2){f=(abs(p.z)*.80-p.y*.42)/.0075;t=fract(floor(f)*.618);k=.55*smoothstep(-.050-.012*t,-.060-.012*t,p.y)*smoothstep(-.100,-.080,p.y+.010*t);ink=k*LF(f,.0075,.0007);}
    else if(ty==1){vec2 q=vec2(atan(p.z,p.x)*.085,p.y);q=q/.026+vec2(0.,.5*mod(floor(q.x/.026),2.));vec2 i=floor(q);q=fract(q)-.5;t=fract(sin(dot(i,vec2(12.9,78.2)))*437.5);float an=atan(q.y,q.x)+t*6.283;ink=.42*LN((length(q)-.26)*.026,.0008)*step(0.,sin(an))*step(.3,t);}
    else if(ty==3){vec3 B=normalize(vec3(-.086,.112,0.)-vec3(-.018,.036,0.)),q=p-vec3(-.018,.036,0.),X=normalize(vec3(B.y,-B.x,0.)),Z=vec3(0.,0.,1.);f=atan(dot(q,Z),dot(q,X))/6.283*24.;float po=acos(clamp(dot(normalize(q),B),-1.,1.));t=fract(sin(floor(f)*12.99)*437.5);k=smoothstep(.55+.7*t,.75+.7*t,po)*smoothstep(1.35+.9*t,1.05+.9*t,po);ink=.42*k*step(.18,t)*LF(f,.0262*sin(po),.0008);}
    else{vec3 q=p-vec3(-.086,.112,0.);float r=length(q),a=atan(q.y+.3*q.x,q.z);f=(a/6.283*3.+r*0.+acos(clamp(dot(q/r,normalize(vec3(-.7,.7,0.))),-1.,1.))*1.9);ink=.55*LF(f,.020,.0009);}
    ink*=smoothstep(.0085,.0032,max(length(dFdx(vP)),length(dFdy(vP)))/uTile.x);float m_=max(c_.r,max(c_.g,c_.b));pig=c_/m_;alb=.5;emis=m_;lineS=1.;}`,
};

// ---- the camera: [how far in, round, up, how far back, look x, look y]
// a tall screen sees each country from further round
const TURN = [26, 24, 13, 18, 4], turn = z => { const i = cl(Math.floor(z), 0, 3); return mix(TURN[i], TURN[i + 1], sm(.3, .9, z - i)); };
const SHOTS = [[-.62, 4, 11.5, 1.24, -48, 12], [-.28, 26, 15, 1.10, -8, 10], [0, 46, 13, 1.12, 16, 11], [.10, 52, 12.5, 1.22, 26, 9], [.5, 12, 17, 1, 0, 1.5], [1, 24, 10.5, 1.08, 8, 15], [1.10, 44, 12.5, 1.20, 24, 10], [1.5, 8, 18, 1, 0, 1.5], [2, 24, 10.5, 1.08, 8, 15], [2.10, 46, 12.5, 1.20, 22, 10], [2.5, 8, 20, 1, 0, 1.5], [3, 15, 24, 1.42, -3, 6], [3.10, 19, 20, 1.22, 0, 8], [3.5, 8, 18, 1, 0, 2], [4, 15, 5, 1, 4, 23], [4.45, 22, 10, 1, 5, 12], [4.7, 26, 11, 1, 4, 9]];
function shot(Z, o) { let i = 0; while (i < SHOTS.length - 2 && Z > SHOTS[i + 1][0]) i++; const a = SHOTS[i], b = SHOTS[i + 1], p = SHOTS[Math.max(0, i - 1)], n = SHOTS[Math.min(SHOTS.length - 1, i + 2)], h = b[0] - a[0], t = cl((Z - a[0]) / h), t2 = t * t, t3 = t2 * t; for (let k = 1; k < 6; k++) { const m0 = i ? (b[k] - p[k]) / (b[0] - p[0]) * h : b[k] - a[k], m1 = n === b ? b[k] - a[k] : (n[k] - a[k]) / (n[0] - a[0]) * h; o[k - 1] = (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * b[k] + (t3 - t2) * m1; } return o; }

const DUO_HEAD = /* glsl */`in vec4 aC;uniform highp sampler2D uRig;
vec4 rg(int i,int c){return texelFetch(uRig,ivec2(c,i),0);}
vec3 hoop(int i,vec2 a,float f){vec4 C=rg(i,0),X=rg(i,1),Y=rg(i,2);vec2 q=a*(1.+Y.w*f);q.x-=X.w*max(q.x,0.)*exp(-q.y*q.y*9.);return C.xyz+X.xyz*q.x+Y.xyz*q.y;}`;
const DUO_BODY = `{int i=int(aC.x+.5);vec4 C=rg(i,0),Z=rg(i,3);
  if(uv.x<-.5){vec4 X=rg(i,1),Y=rg(i,2);vec3 m=aC.yzw;vO=p;if(int(k.x+.5)==356){int b=int(Z.w+.5);float pf=float(b&63)/63.,sm_=float((int(Y.w+.5)>>6)&63)/63.;vec3 q=vec3(p.x,p.y,abs(p.z));float a=exp(-dot(q-vec3(.062,-.050,.040),q-vec3(.062,-.050,.040))/.0009),c=exp(-dot(q-vec3(.066,-.022,.042),q-vec3(.066,-.022,.042))/.0005);p+=m*(a*pf*.013+c*sm_*.0055);vUv=vec2(C.w,X.w);vK.zw=vec2(Y.w,Z.w);}else if(int(k.x+.5)==357&&int(k.w+.5)==2){int b=int(Z.w+.5);float pf=float(b&63)/63.,sm_=float((int(Y.w+.5)>>6)&63)/63.,e=smoothstep(.012,.058,abs(p.z));p.y+=.013*max(0.,sm_-.3)*e;p.x+=pf*.007;p.y+=pf*.003;}
    p=C.xyz+mat3(X.xyz,Y.xyz,Z.xyz)*p;n=normalize(mat3(X.xyz,Y.xyz,Z.xyz)*m);}
  else{vec2 a=p.xy,d=aC.yz;float f=p.z,g=n.x*12.;int i0=aC.w<-.5?i:i-1,i1=aC.w>.5?i:i+1;p=hoop(i,a,f);vec3 dt=hoop(i,a+d*.03,f+g*.03)-hoop(i,a-d*.03,f-g*.03),ds=hoop(i1,a,f)-hoop(i0,a,f);n=cross(dt,ds);n=normalize(length(n)<1e-9?ds:n);vO=vec3(Z.x,C.w,Z.y);}}`;
// ---- where every hoop goes. Plain sums on little arrays: [x, y, z]
const add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len3 = a => Math.hypot(a[0], a[1], a[2]), nrm = a => mul3(a, 1 / (len3(a) || 1)), mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], off3 = (a, n) => nrm(add3(a, n, -dot3(a, n)));
const spin3 = (v, k, a) => { const c = Math.cos(a), s = Math.sin(a), d = dot3(v, k) * (1 - c), x = crs(k, v); return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d]; };
// a smooth line through a table: [[u, a, b, ...], ...]
const table = T => { const n = T.length, m = T[0].length, o = new Array(m - 1); return u => { let i = 0; while (i < n - 2 && u > T[i + 1][0]) i++; const a = T[i], b = T[i + 1], p = T[Math.max(0, i - 1)], q = T[Math.min(n - 1, i + 2)], h = b[0] - a[0], t = cl((u - a[0]) / h), t2 = t * t, t3 = t2 * t; for (let k = 1; k < m; k++) { const m0 = i ? (b[k] - p[k]) / (b[0] - p[0]) * h : b[k] - a[k], m1 = q !== b ? (q[k] - a[k]) / (q[0] - a[0]) * h : b[k] - a[k]; o[k - 1] = (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * b[k] + (t3 - t2) * m1; } return o; }; };
// a bent line with its corners rounded off, measured in metres along it
const bendy = (P, F) => { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + len3(sub3(P[i], P[i - 1]))); const D = P.slice(1).map((p, i) => nrm(sub3(p, P[i]))), n = P.length; return { L: L[n - 1], at: L, p: s => { for (let i = 1; i < n - 1; i++) { const f = Math.min(F[i - 1], (L[i] - L[i - 1]) * .5, (L[i + 1] - L[i]) * .5); if (Math.abs(s - L[i]) < f) { const t = (s - L[i] + f) / (2 * f), a = add3(P[i], D[i - 1], -f), b = add3(P[i], D[i], f); return mix3(mix3(a, P[i], t), mix3(P[i], b, t), t); } } let i = 1; while (i < n - 1 && s > L[i]) i++; return add3(P[i - 1], D[i - 1], s - L[i - 1]); } }; };
const smooth = P => { const n = P.length; return u => { const x = cl(u) * (n - 1), i = Math.min(n - 2, Math.floor(x)), t = x - i, a = P[i], b = P[i + 1], p = P[i - 1] || add3(a, sub3(b, a), -1), q = P[i + 2] || add3(b, sub3(b, a)), o = []; for (let k = 0; k < 3; k++) o.push(.5 * (2 * a[k] + (b[k] - p[k]) * t + (2 * p[k] - 5 * a[k] + 4 * b[k] - q[k]) * t * t + (3 * a[k] - p[k] - 3 * b[k] + q[k]) * t * t * t)); return o; }; };
const elbow = (a, c, l1, l2, pole) => { let d = sub3(c, a), L = len3(d) || 1e-5; const u = mul3(d, 1 / L), m = (l1 + l2) * .998; if (L > m) { c = add3(a, u, m); L = m; } const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(1e-6, l1 * l1 - x * x)), q = off3(pole, u); return { e: add3(add3(a, u, x), q, h), c, q, u, bend: 1 - cl((L - Math.abs(l1 - l2)) / (l1 + l2 - Math.abs(l1 - l2))) }; };
const quatOf = (X, Y, Z) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(...X), V(...Y), V(...Z)));
const SHAPE = { // how wide, front and back and sideways, from the hem up
  mtorso: table([[0, .144, .130, .167], [.03, .154, .134, .176], [.085, .158, .136, .180], [.125, .182, .142, .190], [.20, .206, .142, .194], [.32, .222, .134, .194], [.46, .206, .130, .186], [.60, .172, .134, .172], [.72, .146, .142, .160], [.82, .118, .138, .146], [.90, .088, .112, .120], [.955, .068, .080, .084], [.985, .064, .068, .070], [1, .054, .058, .060]]),
  wtorso: table([[0, .172, .150, .182], [.04, .176, .152, .186], [.09, .166, .144, .180], [.15, .172, .142, .180], [.28, .160, .124, .168], [.42, .160, .120, .160], [.55, .166, .124, .156], [.66, .148, .130, .148], [.76, .118, .132, .140], [.85, .088, .118, .130], [.925, .060, .078, .084], [.97, .050, .058, .060], [1, .044, .050, .052]]),
  marm: table([[0, .050], [.12, .072], [.21, .079], [.34, .072], [.50, .065], [.607, .064], [.72, .061], [.82, .058], [.885, .060], [.925, .054], [.945, .041], [.975, .042], [1, .036]]),
  warm: table([[0, .042], [.12, .060], [.20, .064], [.34, .058], [.50, .053], [.585, .053], [.70, .050], [.82, .050], [.89, .053], [.925, .047], [.945, .036], [.975, .038], [1, .032]]),
  mleg: table([[0, .080], [.06, .090], [.14, .101], [.28, .092], [.42, .080], [.50, .080], [.58, .074], [.70, .074], [.78, .077], [.835, .086], [.862, .079], [.893, .092], [.918, .083], [.95, .094], [.975, .086], [1, .090]]),
  wleg: table([[0, .050], [.25, .052], [.55, .042], [.80, .033], [.92, .034], [1, .036]]),
  palm: table([[0, .0200, .0260], [.12, .0195, .0265], [.35, .0215, .0360], [.65, .0195, .0415], [.88, .0150, .0405], [.97, .0105, .0360], [1, .0030, .0280]]),
  skirt: table([[0, .112, .140], [.08, .130, .160], [.20, .150, .186], [.34, .142, .194], [.50, .128, .190], [.62, .118, .184], [.74, .126, .192], [.88, .140, .204], [1, .150, .212]]),
};
function troupe() {
  const F = new Float32Array(HOOPS * 16), tex = new THREE.DataTexture(F, 4, HOOPS, THREE.RGBAFormat, THREE.FloatType);
  const ring = (i, C, X, Y, a = 0, b = 0, c = 0, z0 = 0, z1 = 0) => { const o = i * 16; F[o] = C[0]; F[o + 1] = C[1]; F[o + 2] = C[2]; F[o + 3] = a; F[o + 4] = X[0]; F[o + 5] = X[1]; F[o + 6] = X[2]; F[o + 7] = b; F[o + 8] = Y[0]; F[o + 9] = Y[1]; F[o + 10] = Y[2]; F[o + 11] = c; F[o + 12] = z0; F[o + 13] = z1; };
  const solid = (k, C, X, Y, Z, s = 1, w = [0, 0, 0, 0]) => { const o = RIG[k].o * 16; F.set([C[0], C[1], C[2], w[0], X[0] * s, X[1] * s, X[2] * s, w[1], Y[0] * s, Y[1] * s, Y[2] * s, w[2], Z[0] * s, Z[1] * s, Z[2] * s, w[3]], o); };
  // hoops along a path. X0 is which way the first number in the table points, at hoop i0, and it's carried along from there without twisting
  const sweep = (k, path, X0, i0, cut, len) => { const { o, n } = RIG[k], P = [], T = [], X = []; for (let i = 0; i < n; i++) P.push(path(i / (n - 1))); for (let i = 0; i < n; i++) T.push(nrm(sub3(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)]))); X[i0] = off3(X0, T[i0]); for (let i = i0 + 1; i < n; i++) X[i] = off3(X[i - 1], T[i]); for (let i = i0 - 1; i >= 0; i--) X[i] = off3(X[i + 1], T[i]);
    for (let i = 0; i < n; i++) { const u = i / (n - 1), c = cut(u, i), Y = crs(T[i], X[i]), a_ = Math.max(0, i - 1), b_ = Math.min(n - 1, i + 1), kv = mul3(sub3(T[b_], T[a_]), 1 / (len3(sub3(P[b_], P[a_])) || 1)), kl = len3(kv); let x = X[i], y = Y; if (c.tw) { x = spin3(x, T[i], c.tw); y = crs(T[i], x); } let Pc = add3(add3(P[i], x, c.ox || 0), y, c.oy || 0), Xc = mul3(x, c.x), Yc = mul3(y, c.y); if (kl > 1) { // cloth has nowhere to go on the inside of a tight bend, so it squashes
        const kn = mul3(kv, 1 / kl), r = Math.hypot(dot3(Xc, kn), dot3(Yc, kn)), w = r * kl / .88, q = Math.pow(1 + Math.pow(w, 5), -.2), s = (1 + q) / 2; Pc = add3(Pc, kn, -r * (1 - q) / 2); Xc = add3(Xc, kn, dot3(Xc, kn) * (s - 1)); Yc = add3(Yc, kn, dot3(Yc, kn) * (s - 1)); }
      ring(o + i, Pc, Xc, Yc, c.cr || 0, c.dip || 0, c.fold || 0, u * len, (c.x + c.y) / 2); } return { P, T, X }; };
  const limb = (k, P, pole, i0, cut, fil, cr) => { const b = bendy(P, fil); sweep(k, u => b.p(u * b.L), pole, Math.round(i0 * (RIG[k].n - 1)), (u, i) => { const r = cut(u)[0]; return { x: r, y: r, cr }; }, b.L); };
  // a hand: H = { p: where the palm is, F: along the fingers, N: out of the palm }, a curl for each finger, and the thumb
  const hand = (w, s, H, wrist, S = 1) => { const { F: f, N: m } = H, th = s === 'r' ? crs(f, m) : crs(m, f), D = mul3(m, -1), k = w + 'palm' + s, base = add3(add3(H.p, f, -.052 * S), m, -.018 * S), n = RIG[k].n;
    const knk = (i, d = 0) => add3(add3(add3(base, f, (.084 - .004 * (i - 1.2) * (i - 1.2)) * S), th, [.030, .010, -.0105, -.029][i] * S), m, (.002 + d) * S), a = wrist, pal = smooth([a, mix3(a, base, .75), add3(base, f, .030 * S), add3(add3(base, f, .062 * S), D, .002 * S), add3(base, f, .092 * S)]);
    sweep(k, pal, D, n - 3, u => { const c = SHAPE.palm(u); return { x: c[0] * S, y: c[1] * S }; }, .1);
    for (let i = 0; i < 5; i++) { const t = i === 4, L = [.070, .078, .072, .056, .060][i] * S, r = [.0104, .0108, .0104, .0092, .0125][i] * S, c = t ? H.th ?? .3 : (H.curl[i] ?? H.curl[0]), q = w + 'f' + s + i, { o, n } = RIG[q]; let p, d0, d1;
      if (t) { p = add3(add3(add3(base, f, .026 * S), th, .024 * S), m, .006 * S); d0 = nrm(add3(add3(mul3(th, .80 - .55 * c), f, .72), m, .15 + .75 * c)); d1 = nrm(add3(add3(mul3(th, -.55), m, .85), f, .15)); d1 = off3(d1, d0); } else { p = knk(i); d0 = nrm(add3(f, th, [.10, .02, -.05, -.13][i] * (1 - .6 * c))); d1 = off3(m, d0); }
      const J = t ? [[0, .25], [.48, .75]] : [[.02, 1.15], [.43, 1.65], [.73, .95]], dir = u => { let a = 0; for (const [j, g] of J) a += g * c * sm(j - .11, j + .11, u); return a + .10; }; let P_ = p, a0 = 0; const B = crs(d0, d1);
      for (let j = 0; j < n; j++) { const u = j / (n - 1), e = u < .80 ? u / .80 : 1, s_ = u < .80 ? e : 1 + Math.sin((u - .80) / .20 * PI / 2) * r / L * .92, A = dir(e); if (j) { const am = (a0 + A) / 2, ds = (s_ - (hand.s || 0)) * L; P_ = add3(add3(P_, d0, Math.cos(am) * ds), d1, Math.sin(am) * ds); } hand.s = s_; a0 = A; const Tn = add3(mul3(d0, Math.cos(A)), d1, Math.sin(A)), X = add3(mul3(d1, -Math.cos(A)), d0, Math.sin(A)), Y = crs(Tn, X), cap = u < .80 ? 1 : Math.max(.03, Math.cos((u - .80) / .20 * PI / 2)), R = r * cap * (1 + .07 * Math.exp(-(((e - .43) / .07) ** 2)) + .05 * Math.exp(-(((e - .73) / .06) ** 2)) - .12 * e * (t ? 0 : 1)); ring(o + j, P_, mul3(X, R * .95), mul3(Y, R), 1, 0, 0, u, R); } } };
  return { F, tex, ring, solid, sweep, limb, hand };
}
// ---- what they do with themselves. st: { x: how far the barrow's got, tip, te, puffed, load, tl: how high the handles are, cart, clock, nm, nw: when somebody last gave him or her a poke, eye: where you're looking from }
function couplet(rig) {
  const UP = [0, 1, 0], { sweep, limb, hand, solid } = rig, fwd = a => [Math.cos(a), 0, -Math.sin(a)], rgt = a => [Math.sin(a), 0, Math.cos(a)], from = (O, f, r, a, b, c) => [O[0] + f[0] * a + r[0] * c, O[1] + b, O[2] + f[2] * a + r[2] * c], tmp = V(), pulse = (a, b, c, d, x) => sm(a, b, x) * (1 - sm(c, d, x));
  const hq = H => quatOf(mul3(H.N, -1), crs(H.F, mul3(H.N, -1)), H.F), unq = q => { const m = new THREE.Matrix4().makeRotationFromQuaternion(q).elements; return { N: [-m[0], -m[1], -m[2]], F: [m[8], m[9], m[10]] }; };
  const fix = (p, F, N, curl = .3, th = .3) => { F = nrm(F); return { p, F, N: off3(N, F), curl: Array.isArray(curl) ? curl : [curl, curl * 1.04, curl * 1.10, curl * 1.18], th }; };
  // from one hold to another, round by the outside
  const reach = (a, b, t, out = [0, 0, 0]) => { if (t <= 0) return a; if (t >= 1) return b; const o = unq(hq(a).slerp(hq(b), t)); return { ...o, p: add3(mix3(a.p, b.p, t), out, Math.sin(t * PI)), curl: a.curl.map((c, i) => mix(c, b.curl[i], t)), th: mix(a.th, b.th, t) }; };
  const pack = (a, b) => Math.round(cl(a) * 63) + 64 * Math.round(cl(b) * 63);
  // hips, back and neck. L: how far each length of it leans forward
  const trunk = (w, P, yw, L, tw, S, breath) => { const f = fwd(yw), m = w === 'm', G = m ? [.05, .13, .16, .15, .07] : [.045, .11, .14, .125, .06], d = a => add3(mul3(UP, Math.cos(a)), f, Math.sin(a)), s1 = add3(P, d(L[0]), G[1]), s0 = add3(P, d(L[0]), -G[0]), s2 = add3(s1, d(L[1]), G[2]), s3 = add3(s2, d(L[2]), G[3]), s4 = add3(s3, d(L[3]), G[4]), C = m ? SHAPE.mtorso : SHAPE.wtorso, len = m ? .55 : .47;
    sweep(w + 'torso', smooth([s0, s1, s2, s3, s4]), f, 0, u => { const c = C(u), b = 1 + breath * Math.exp(-(((u - (m ? .42 : .55)) / .2) ** 2)); return { x: (c[0] + c[1]) / 2 * b, ox: (c[0] - c[1]) / 2 + (b - 1) * .1, y: c[2] * (1 + (b - 1) * .4), tw: tw * sm(.15, .8, u) }; }, len);
    const cf = spin3(f, UP, tw), up = d(L[2] * .8 + L[3] * .2), F_ = off3(cf, up); return { P, f, r: rgt(yw), s1, s2, s3, s4, up, cf: F_, cr: crs(F_, up), top: d(L[3]) }; };
  // the head goes where it's told: hy round, hp up, hr over. Eyes: gx, gy
  const skull = (w, B, yw, hy, hp, hr, e, S) => { const f0 = fwd(yw + hy), X = nrm(add3(mul3(f0, Math.cos(hp)), UP, Math.sin(hp))), r0 = rgt(yw + hy), Y0 = crs(r0, X), Y = spin3(Y0, X, hr), Z = crs(X, Y), piv = add3(add3(B.s4, B.top, .030 * S), B.cf, .004), C = add3(add3(piv, Y, .108 * S), X, .020 * S); if (w === 'm') B.head = { C, X, Y, Z, S };  else B.head = { C, X, Y, Z, S };
    const wm = w === 'w' ? 4096 : 0, ey = (a, k) => a * k, w4 = [e.gx || 0, e.gy || 0, pack(e.bl || 0, e.sm || 0) + wm, pack(e.pf || 0, e.br || 0)]; solid(w + 'head', C, X, Y, Z, S, w4);
    const loc = (x, y, z) => add3(add3(add3(C, X, x * S), Y, y * S), Z, z * S); B.loc = loc; const rise = (e.br || 0) * .013 - .003 - .003 * (e.sm || 0);
    for (const s of [-1, 1]) { const a = s * .36, n = nrm(add3(mul3(X, Math.cos(a)), Z, Math.sin(a))), q = loc((w === 'm' ? .0925 : .0850) * Math.cos(a) + .001, (w === 'm' ? .0385 : .0335) + rise, (w === 'm' ? .1020 : .0960) * Math.sin(a)), t = off3(mul3(Z, 1), n), tl = s * (.22 + (e.wo || 0) * .32 - .05 * (e.br || 0)), t2 = spin3(t, n, tl); solid(w + (s > 0 ? 'br' : 'bl'), q, n, crs(t2, n), t2, S); }
    sweep(w + 'neck', smooth([add3(B.s3, B.up, .02), B.s4, piv, loc(-.012, -.045, 0)]), B.cf, 0, u => { const c = w === 'm' ? mix(.060, .054, u) : mix(.046, .043, u); return { x: c, y: c * .97 }; }, .15); return B; };
  const arm = (w, s, B, H, pole, S, lift = 0, cr = 0) => { const m = w === 'm', k = s === 'r' ? 1 : -1, A = add3(add3(B.s3, B.up, m ? -.005 : -.004), B.cr, k * (m ? .045 : .036)), Sh = add3(add3(add3(B.s3, B.up, (m ? -.062 : -.052) + lift), B.cr, k * (m ? .164 : .128)), B.cf, .004), W = add3(add3(H.p, H.F, -.060 * S), H.N, -.016 * S), J = elbow(Sh, W, m ? .262 : .232, m ? .242 : .212, pole);
    limb(w + 'arm' + s, [A, Sh, J.e, add3(J.c, nrm(sub3(J.c, J.e)), .0)], J.q, .55, m ? SHAPE.marm : SHAPE.warm, m ? [.085, .075] : [.07, .065], cl(sm(.10, .55, J.bend) + cr)); hand(w, s, H, add3(J.c, nrm(sub3(J.c, J.e)), -.012), S); B['S' + s] = Sh; B['E' + s] = J.e; return J; };
  const foot = (w, s, C, yw, pitch, S = 1) => { const f = fwd(yw), X = nrm(add3(mul3(f, Math.cos(pitch)), UP, -Math.sin(pitch))), Z = rgt(yw), Y = crs(Z, X), b = add3(C, f, .11 * S), c = add3(b, X, -.11 * S); solid(w + 'foot' + s, c, X, Y, Z, S); return { a: add3(add3(c, Y, .088 * S), X, -.012 * S), h: add3(add3(c, Y, .034 * S), X, .004 * S), X, Y }; };
  const step = (p, a, b, up) => { p -= Math.floor(p); if (p < .62) { const t = p / .62; return [mix(a, b, t), 0, .62 * sm(.55, 1, t)]; } const t = (p - .62) / .38; return [mix(b, a, t * t * (3 - 2 * t)), up * Math.sin(t * PI), .62 * (1 - t) - .28 * Math.sin(t * PI)]; };
  const look = (B, yw, t) => { const d = sub3(t, B.head ? B.head.C : add3(B.s4, UP, .15)); let a = Math.atan2(-d[2], d[0]) - yw; a = Math.atan2(Math.sin(a), Math.cos(a)); return [a, Math.atan2(d[1], Math.hypot(d[0], d[2]))]; };
  const M = {}, W_ = {};
  function him(st) {
    const { x, tip, te, puffed: pf, tl, clock: t, cart } = st, wp = pulse(.03, .17, .86, .985, pf), ed = sm(1.25, 2.15, te), sd = Math.max(wp, ed), po = pulse(0, .35, 1.7, 2.3, t - st.nm) * (te > 0 ? 0 : 1), ph = (8 - x) / .93, go = st.go, tp = sm(0, .7, tip) * (1 - ed), S = 1.10;
    const puff_ = Math.max(pulse(.60, .67, .765, .80, pf), pulse(2.15, 2.4, 2.95, 3.1, te), .9 * pulse(.35, .7, 1.2, 1.4, t - st.nm)), heave = pulse(.50, .62, .74, .84, pf) + pulse(1.8, 2.3, 2.8, 3.2, te) + .5 * pulse(.1, .6, 1.1, 1.5, t - st.nm), br = .012 * Math.sin(t * (sd > .5 ? 3.4 : 2.2)) + .040 * heave, yw = PI + .52 * wp + 1.12 * ed, f = fwd(yw), r = rgt(yw);
    const O = [x + 1.02 - .10 * tl + .20 * ed, ROAD, .12 - .02 * ed], bob = .012 * Math.sin(ph * TAU * 2) * go, lift = .020 * heave - .008;
    const P = from(O, f, r, mix(mix(-.02, .03, tl), .015, sd), mix(.818 + bob + .012 * tl, .848, sd), .012 * Math.sin(ph * TAU) * go), k = (a, b, c, d) => mix(mix(mix(a, b, tl), c, wp), d, ed), L = [k(.16, .20, -.07, -.05), k(.32, .26, -.12, -.06), k(.48, .30, .10, .18), k(.66, .40, .30, .40)].map((v, i) => v - po * [.05, .10, .14, .16][i]);
    const B = trunk('m', P, yw, L, .10 * Math.sin(ph * TAU) * go, S, br);
    sweep('mseat', smooth([add3(P, sub3(B.s1, P), .8), P, add3(P, sub3(B.s1, P), -1.05)]), f, 0, u => { const c = seat(u); return { x: c[0], y: c[1], ox: -.012 }; }, .24);
    for (const s of 'lr') { const n = s === 'r' ? 1 : -1, c = step(ph + (n > 0 ? .5 : 0), .22, -.32, .055), a = [.07 * -n - .01, 0, 0], q = [n < 0 ? .13 : -.20, 0, (n < 0 ? .06 : .55) * tl], m = [0, 1, 2].map(i => mix(mix(c[i], a[i], sd), q[i], tp)), C = from(O, f, r, m[0], m[1], n * mix(.088, .115, sd)), T = foot('m', s, C, yw - n * mix(.12, .30, sd), m[2]); const h = add3(add3(P, B.r, n * .070), sub3(B.s1, P), -.15), J = elbow(h, T.a, .398, .398, add3(add3(mul3(f, 1), r, n * .16), UP, .1)); limb('mleg' + s, [h, J.e, J.c, T.h], J.q, .3, SHAPE.mleg, [.07, .05], cl(sm(.05, .30, J.bend) * 1.2)); }
    // head first, so there's something to mop
    const say_ = st.eye ? look(B, yw, st.eye) : [0, 0], toHer = W_.head ? look(B, yw, W_.head.C) : [0, 0], her = pulse(2.7, 3.3, 5.6, 6.6, te), hy = -.30 * pulse(.62, .72, .84, .95, pf) + mix(0, cl(toHer[0], -1.2, 1.2) * .76, her) + po * cl(say_[0], -1.1, 1.1) * .8 + .03 * Math.sin(t * .9), hp = mix(mix(-.10, -.20, tp), .10 + .08 * pulse(.24, .34, .56, .62, pf) - .10 * heave, wp) * (1 - ed) + ed * mix(.04, -.10, her) + po * .12, bk = t * .23 % 1;
    skull('m', B, yw, hy, hp, .10 * her - .05 * wp + .02 * Math.sin(ph * TAU) * go, { gx: her * .3 + .5 * tl * (1 - ed) * 0, gy: tp * -.5 * (1 - ed), bl: Math.max(bk > .965 ? 1 : .20 * (1 - tp * .6), .88 * pulse(.26, .33, .54, .60, pf), .55 * puff_, .92 * pulse(3.25, 3.45, 4.5, 5.2, te)), sm: Math.max(.25, .55 * wp, .95 * ed, .7 * po) * (1 - tp * .8), pf: puff_, br: Math.max(.28, .85 * tp, .5 * puff_ + .3 * wp, .45 * ed), wo: tp * .8 }, 1.09);
    const H = B.head, cb = .30 * pulse(.22, .30, .84, .95, pf), cC = add3(add3(H.C, H.Y, .012 * cb), H.X, -.045 * cb); solid('mtop', cC, spin3(H.X, H.Z, cb), spin3(H.Y, H.Z, cb), H.Z, 1.09);
    // hands. On the handles, or on his hip, or mopping
    cart.updateMatrix(); const hold = n => { const p = u => { tmp.set(mix(.82, -.95, u), mix(.24, .60, u), n * mix(.07, .28, u)).applyMatrix4(cart.matrix); return [tmp.x, tmp.y, tmp.z]; }, G = p(.915), ax = nrm(sub3(p(1), p(0))), o = off3([0, 0, n < 0 ? 1 : -1], ax), dn = crs(ax, o), D = dn[1] < 0 ? dn : mul3(dn, -1), a = 1.75 * tl, F_ = add3(mul3(D, Math.cos(a)), o, -Math.sin(a)), N = add3(mul3(o, -Math.cos(a)), D, -Math.sin(a)); return fix(add3(G, N, -.034), F_, N, [.80, .82, .84, .88], .62); };
    const gl = hold(-1), gr = hold(1), hip = n => fix(add3(add3(add3(P, r, n * .185), UP, .10), f, -.02), add3(add3(mul3(f, .8), UP, -.55), r, -n * .15), mul3(r, -n), .70, .5), hang = n => fix(add3(add3(add3(B.s3, r, n * (.225 + .01 * br)), UP, -.575), f, .05), add3(mul3(UP, -1), f, .22), add3(mul3(r, -n), f, -.35), .26, .25);
    const wl = pulse(.06, .22, .84, .97, pf); const HL = ed > 0 ? reach(gl, hang(-1), sm(1.3, 2.0, te), mul3(r, -.05)) : reach(gl, hip(-1), wl, add3(mul3(r, -.10), f, -.02));
    const pk = fix(add3(add3(add3(P, r, .175), UP, .03), f, .02), add3(mul3(UP, -1), f, .15), mul3(r, -1), .45, .4), rub = Math.sin(cl((pf - .30) / .28) * PI * 4), mop = fix(add3(add3(add3(H.C, H.X, .108), H.Y, .052 + .008 * rub), H.Z, .066 + .022 * rub), add3(add3(mul3(H.Z, -1), H.Y, .34), H.X, .28), add3(mul3(H.X, -1), H.Z, -.42), .20, .35), rest = fix(add3(add3(add3(B.s2, B.cf, .27), r, .10), UP, -.02), add3(add3(mul3(f, .7), r, -.7), UP, .05), add3(mul3(UP, -1), f, -.1), .35, .3);
    let HR; if (ed > 0) HR = reach(gr, hip(1), sm(1.35, 2.15, te), mul3(r, .10)); else { HR = reach(gr, pk, sm(.05, .15, pf), mul3(r, .06)); HR = reach(HR, mop, sm(.17, .30, pf), add3(mul3(f, .13), r, .06)); HR = reach(HR, rest, sm(.60, .70, pf), mul3(f, .06)); HR = reach(HR, pk, sm(.76, .85, pf), mul3(r, .05)); HR = reach(HR, gr, sm(.87, .98, pf), mul3(r, .04)); }
    const up_ = pulse(.17, .28, .60, .72, pf); arm('m', 'l', B, HL, add3(add3(mul3(f, mix(-.62, -.5, tl)), r, -1.0 - .4 * Math.max(wl, tl * .7)), UP, -.55), S, lift); arm('m', 'r', B, HR, add3(add3(mul3(f, mix(mix(-.62, -.5, tl), .35, up_)), r, mix(1.0 + .3 * tl, .75, up_)), UP, mix(-.55, -.75, up_)), S, lift);
    // a hankie, as limp as they come
    { const on = pulse(.145, .22, .80, .855, pf), q = add3(add3(HR.p, HR.F, .055 - .062 * up_), HR.N, .012 + .010 * up_), sw = M.q ? sub3(q, M.q) : [0, 0, 0]; M.v = M.v ? add3(mul3(M.v, .80), sw, 1.1) : [0, 0, 0]; M.q = q; const out = add3(add3(mul3(H.Z, .055 * up_), H.X, .012 * up_), M.v, -1), a = add3(q, HR.N, .006), e = .17 * on; sweep('hanky', smooth([add3(a, HR.F, .02), a, add3(add3(a, UP, -.34 * e), out, .5), add3(add3(a, UP, -.72 * e), out, .9), add3(add3(a, UP, -e), out, .8)]), HR.F, 4, u => ({ x: Math.max(.0004, on * (.010 + .062 * Math.pow(u, .75))), y: Math.max(.0004, on * (.010 + .046 * Math.pow(u, .75))), fold: sm(.05, .5, u) }), .19); }
    Object.assign(M, B); return B;
  }
  const seat = table([[0, .118, .148], [.3, .128, .156], [.55, .130, .156], [.75, .116, .140], [.9, .074, .10], [1, .012, .02]]), hemW = table([[0, 0], [.45, .012], [.7, .045], [1, .085]]);
  function her(st) {
    const { tip, te, puffed: pf, clock: t } = st, S = .96, wv = pulse(0, .45, 2.3, 3.0, t - st.nw), aw = Math.max(sm(.10, .40, pf), wv, tip > 0 ? 1 : 0), up = sm(.30, 1.20, te), wk = cl((te - 1.05) / 1.45), wa = sm(0, 1, wk), y0 = SEAT[2], f0 = fwd(y0), r0 = rgt(y0), s0 = [SEAT[0], ROAD, SEAT[1]], A = from(s0, f0, r0, .45, 0, 0);
    // out of the chair, round behind him, and there she is
    const K1 = [2.86, ROAD, -.46], K2 = [2.77, ROAD, -.06], pa = mix3(mix3(A, K1, wa), mix3(K1, K2, wa), wa), y1 = mix(mix(y0, y0 + 1.75, sm(0, .35, wk)), PI + .92, sm(.45, 1, wk)), yw = mix(y0, y1, sm(1.0, 1.2, te)), f = fwd(yw), r = rgt(yw), si = 1 - up, sl = 1 - aw, gasp = sm(1.0, 2.4, tip) * (1 - sm(3.6, 4.0, tip)), bz = sl > .5 ? .035 * Math.sin(t * 1.5) : .012 * Math.sin(t * 2.1);
    const lean = pulse(.25, .65, .75, 1.25, te), O = up > 0 ? add3(pa, f0, 0) : pa, Ps = from(s0, f0, r0, -.055 + .02 * gasp, .352, 0), Pu = from(pa, f, r, 0, .752 + .008 * Math.sin(wk * TAU * 5) * pulse(0, .1, .9, 1, wk), .010 * Math.sin(wk * TAU * 2.5) * pulse(0, .1, .9, 1, wk)), P = up <= 0 ? Ps : add3(mix3(Ps, Pu, up), f0, .10 * Math.sin(up * PI));
    const k = (a, b, c) => mix(mix(b, a, sl), c, up), L = [k(-.62, -.52 + .10 * gasp, .02) + .55 * lean, k(-.52, -.36 + .16 * gasp, .04) + .5 * lean, k(-.22, -.06 + .10 * gasp, .26) + .4 * lean, k(.18, .22, .44) + .3 * lean];
    const B = trunk('w', P, yw, L, si * aw * .28, S, bz);
    const FT = [], KN = []; for (const s of 'lr') { const n = s === 'r' ? 1 : -1, c = step(wk * 2.6 + (n > 0 ? .5 : 0), .13, -.13, .035), g = pulse(0, .06, .94, 1, wk), C = up <= 0 || te < 1.05 ? from(A, f0, r0, mix(.03, .02, up) + (n > 0 ? .03 : 0), 0, n * .075) : from(pa, f, r, c[0] * g + (1 - g) * (.02 + (n > 0 ? .03 : 0)), c[1] * g, n * .075), T = foot('w', s, C, yw - n * .16, te < 1.05 ? 0 : c[2] * g, S); const h = add3(P, B.r, n * .062), J = elbow(h, T.a, .365, .345, add3(add3(mul3(f, 1), UP, .7 * si), r, n * .10)); limb('wleg' + s, [mix3(J.e, h, .15), J.e, J.c, T.h], J.q, .4, SHAPE.wleg, [.05, .03], 0); FT.push(J.c); KN.push(J.e); }
    { const Kc = mul3(add3(KN[0], KN[1]), .5), Fc = mul3(add3(FT[0], FT[1]), .5), dn = nrm(sub3(Fc, Kc)), top = add3(P, sub3(B.s1, P), .75), hip = add3(P, sub3(B.s1, P), -.10), e = add3(add3(Kc, mix3(dn, [0, -1, 0], .45 * si), .245), f, .02 * si); const b = bendy([top, hip, add3(Kc, UP, .020 * si), e], [.11, .085]); sweep('wskirt', u => b.p(u * b.L), f, 0, u => { const c = SHAPE.skirt(u), q = si * pulse(.22, .36, .54, .66, u); return { x: c[0] * (1 - .16 * si * sm(.2, .4, u)), y: c[1], ox: .014 * q, dip: .16 * q, fold: hemW(u)[0] * (1 - .25 * si), cr: si, tw: .05 * Math.sin(wk * TAU * 2.6) * pulse(0, .1, .9, 1, wk) * u }; }, .8); }
    // her face
    const hm = M.head ? M.head.C : add3(B.s4, f, 2), a1 = look(B, yw, hm), cu = st.cart.position, lp = look(B, yw, [cu.x - .5, ROAD + .6, .12]), sg = look(B, yw, [-1, ROAD + 1.1, -1.4]), at_ = sm(0, 1.0, tip), sayy = st.eye ? look(B, yw, st.eye) : [0, 0], him_ = pulse(2.3, 2.8, 5.4, 6.4, te); let hy = aw * mix(cl(a1[0], -1.35, 1.35) * .86, cl(lp[0], -.8, .8), at_), hp = mix(-.62, mix(a1[1] * .95 + .04, -.02, at_), aw); hy = mix(hy, cl(sg[0], -.5, .5), up); hp = mix(hp, .05, up); hy = mix(hy, cl(a1[0], -1.2, 1.2) * .85, him_); hp = mix(hp, a1[1] * .9 + .05, him_); hy = mix(hy, cl(sayy[0], -1.2, 1.2) * .85, wv * si); hp = mix(hp, .12, wv * si); const bk = (t * .19 + .4) % 1;
    skull('w', B, yw, hy + .02 * Math.sin(t * .7), hp + (sl > .5 ? .03 * Math.sin(t * 1.5) : 0), sl * -.26 + .10 * aw * si * (1 - at_) - .10 * him_, { gx: 0, gy: at_ * -.3 * si, bl: Math.max(sl > .02 ? cl(sl * 1.3) : 0, bk > .97 ? 1 : .10, .92 * pulse(4.1, 4.4, 5.6, 6.4, te)), sm: mix(.30, mix(.75, .15, gasp), aw) * (1 - up) + up, pf: .55 * gasp, br: Math.max(mix(.15, .55, aw), gasp, .6 * him_), wo: gasp * .7 }, 1.05);
    // two needles, one long scarf, and it's his colours
    const lay = sm(.25, .75, te), tick = aw * (1 - at_) * (1 - wv) * Math.sin(t * 9.5) * .010, lap = add3(add3(add3(P, UP, .215 + .035 * gasp), f0, .215), B.cf, 0), sL = add3(add3(P, UP, .19), f0, .20), bed = from(s0, f0, r0, -.02, .365, .02), Mk = mix3(lap, bed, lay), ho = (n, dy) => add3(add3(Mk, r0, n * .058), UP, dy);
    const nd = n => { const d = nrm(add3(add3(mul3(r0, -n * .85), UP, .32 * (1 - lay) + .02), f0, .38)); return d; }; for (const n of [-1, 1]) { const d = nd(n), c = add3(add3(ho(n, .022 + n * tick), d, .055), f0, .012), z = off3(UP, d); solid('pin' + (n > 0 ? 1 : 0), c, d, z, crs(d, z), 1); }
    const kn = KN[0], kf = add3(add3(kn, UP, .135), f0, .02), g1 = add3(add3(kn, f0, .150), UP, .02), g2 = add3(add3(kn, f0, .165), UP, -.24), rail = from(s0, f0, r0, .27, .445, -.05), r2 = from(s0, f0, r0, .335, .33, -.05), r3 = from(s0, f0, r0, .34, .13, -.05); sweep('knit', smooth([add3(Mk, UP, .010), add3(Mk, f0, .055), mix3(kf, rail, lay), mix3(g1, r2, lay), mix3(g2, r3, lay)]), r0, 0, u => ({ x: .066 + .004 * Math.sin(u * 40), y: .0075 }), .52);
    const ball = [2.20, ROAD + .062, -1.16]; solid('ball', ball, [1, 0, 0], [0, 1, 0], [0, 0, 1]); sweep('yarn', smooth([add3(Mk, r0, .06), from(s0, f0, r0, .16, .36, .315), from(s0, f0, r0, .20, .012, .36), [2.36, ROAD + .006, -.98], [2.28, ROAD + .008, -1.10], add3(ball, [.04, 0, .03], 1)]), UP, 0, () => ({ x: .0032, y: .0032 }), 1);
    // and her hands
    const kh = n => fix(add3(add3(ho(n, .004 + n * tick), f0, -.030), r0, n * .012), add3(add3(mul3(f0, .72), r0, -n * .62), UP, -.12), add3(add3(mul3(UP, -.55), r0, -n * .65), f0, -.2), [.62, .72, .78, .82], .55), rl = n => fix(from(s0, f0, r0, .20, .485, n * .275), add3(mul3(f0, 1), UP, -.35), add3(mul3(UP, -1), f0, -.3), .45, .3), free = n => fix(add3(add3(add3(B.s3, r, n * .175), UP, -.44), f, .12), add3(mul3(UP, -1), f, .55), add3(mul3(r, -n), f, -.2), .30, .25), chest = n => fix(add3(add3(add3(B.s2, B.cf, .185), UP, .055), r, n * .035), add3(add3(mul3(r, -n * .9), UP, .45), f, .05), mul3(B.cf, -1), .18, .25);
    const go = n => { let H = reach(kh(n), chest(n), gasp * .0, f0); H = reach(H, rl(n), sm(.28, .55, te), add3(mul3(UP, .06), r0, n * .05)); return reach(H, free(n), sm(.85, 1.35, te), mul3(r, n * .03)); }; let HL = go(-1), HR = go(1);
    if (wv > 0 && te <= 0) HL = reach(HL, fix(add3(add3(add3(B.s3, B.cr, -.30), UP, .20), B.cf, .12), add3(mul3(UP, 1), B.cr, -.25 * Math.sin(t * 7)), add3(mul3(B.cf, 1), UP, .05), .06, .1), wv, mul3(f0, .10));
    if (te > 1.9 && M.s2) { const c = add3(add3(M.s2, M.f, -.185), UP, -.05); HR = reach(HR, fix(c, add3(add3(M.r, M.f, -.1), UP, .15), M.f, .2, .2), sm(1.95, 2.6, te), mul3(f, -.06)); } const pat = Math.max(0, Math.sin((te - 2.55) * TAU * 1.55)) * pulse(2.6, 2.8, 4.3, 4.7, te);
    if (te > 2.0 && M.Sl) { const c = mix3(M.Sl, M.El, .50), o = nrm(add3(add3(mul3(M.r, -.62), M.f, .62), UP, .12)), F_ = nrm(add3(add3(mul3(M.r, .70), M.f, .42), UP, .42)); HL = reach(HL, fix(add3(add3(c, o, .084 + .050 * pat), F_, -.02), F_, mul3(o, -1), .24, .12), sm(2.05, 2.65, te), mul3(f, .08)); }
    const wt = sm(2.05, 2.65, te); arm('w', 'l', B, HL, add3(add3(mul3(B.cf, mix(-.6, .1, wt)), B.cr, mix(-.55 - .6 * wv, -.5, wt)), UP, mix(-.6 + .3 * wv, -.9, wt)), S); arm('w', 'r', B, HR, add3(add3(mul3(B.cf, mix(-.6, -.8, wt)), B.cr, .55), UP, -.6), S);
    Object.assign(W_, B); return B;
  }
  return st => { him(st); her(st); rig.tex.needsUpdate = true; return { M, W: W_ }; };
}
export function make(C, R, G) {
  const low = C.Q.low, vec4 = (x = 0, y = 0, z = 0, w = 0) => new THREE.Vector4(x, y, z, w), plate = { value: vec4(.6, .4, .74, 0) }, zs = { value: vec4(1, 0, 0, 0) }, none = { value: vec4() }; Object.assign(info.hand.u, { uPlate: plate, uSunny: { value: vec4(.35, 1, 0, 0) } });
  const CH = [["99%", "99.9%"], ["99.99%", "99.999%"], ["99.9999%", "99.99999%"], ["99.999999%", "99.9999999%"], ["99.999999999%", "100%"]];
  // ---- one of everything, for each country
  const lv = [], floor = R.add(G.floor, { kinds: [340], uniforms: { uRoomT: zs, uRoomU: { value: vec4() }, uMorph: { value: vec4() } } }, 1); floor.scale.setScalar(6000);
  const gg = {}; for (const k of ['road0', 'road1', 'road', 'road3', 'bar', 'digits', 'rope', 'harness', 'irons', 'barge', 'engine', 'puff', 'stone', 'barrow', 'pic']) gg[k] = geometry(G[k]);
  const ROPES = [
    { y: .93, x1: 13.5, len: 122, at: Array.from({ length: 12 }, (_, i) => (i - 5.5) * 2.75), hi: 4.7, sp: .52 },
    { y: 1.5, x1: 13, len: 118, at: [-13.2, -4.4, 4.4, 13.2, -22.5, 22.5], hi: 4.7, sp: .36, r: .06 },
    { y: 1.1, x1: 15.6, len: 110, at: [-13.5, -4.5, 4.5, 13.5], hi: 4.7, sp: .36, r: .11 }, null, null];
  for (let k = 0; k < LEVELS; k++) {
    const g = new THREE.Group(), sc = k === 4 ? .1 : 1, l = { k, g, sc, gap: GAP0, end: k ? -FULL : -2000, sg: { value: Array.from({ length: SLOTS }, () => vec4(0, -1, 0, 0)) }, uB: { value: vec4() }, uW: { value: vec4() }, uRp: { value: vec4() }, uUp: { value: 1 }, uFd: { value: new THREE.Vector2(0, 0) }, people: [], chars: [], go: 0, mood: null }; R.scene.add(g); lv.push(l);
    const near = { uRoomT: { value: vec4(1, 1, 0, 0) }, uRoomU: l.uW, uMorph: k ? lv[k - 1].uW : none }; l.near = near;
    l.road = R.add(gg[['road0', 'road1', 'road', 'road3', 'road'][k]], { kinds: [340, 341, 347], uniforms: near }, 1, g);
    l.set = R.add(G['set' + k], { kinds: [341, 345, 346, 348, 349, 350, 351], uniforms: { ...near, uUp: l.uUp, uTile: { value: new THREE.Vector2(k === 2 ? .001 : 0, 6) } }, vhead: 'uniform float uUp;', vobj: 'if(k.w>8.5)p.y=mix(-3.,p.y,uUp);' }, 0, g);
    l.bar = R.add(gg.bar, { kinds: [342], uniforms: { uB: l.uB, uTile: { value: new THREE.Vector2(k === 4 ? .5 : 1, 0) } }, vhead: 'uniform vec4 uB;', vobj: `p.yz*=uB.w;p.x=p.x<-50.?uB.y:max(uB.x+p.x*uB.w,uB.y);p.y+=uB.z;vO=p;` }, 0, g);
    l.sign = R.add(gg.digits, { kinds: [346], uniforms: { uSg: l.sg, uTile: { value: new THREE.Vector2(k === 3 ? 1 : 0, 0) } }, vhead: `uniform vec4 uSg[${SLOTS}];`, vobj: `{vec4 s_=uSg[int(k.z+.5)];if(abs(s_.y-k.w)>.5)p=vec3(0.);else{float c_=cos(s_.w),d_=sin(s_.w);p.x-=.3;p=vec3(c_*p.x+d_*p.z,p.y,c_*p.z-d_*p.x);n=vec3(c_*n.x+d_*n.z,n.y,c_*n.z-d_*n.x);p.x+=s_.x+.3;p.y+=s_.z;if(p.y<-.02)p.y=-.02;}}` }, 0, g); l.sign.position.set(SIGN[k].x, SIGN[k].y, SIGN[k].z); l.sign.scale.setScalar(SIGN[k].s);
    const Rp = ROPES[k]; if (Rp) {
      const q = gg.rope.clone(), n = Rp.at.length, a = new Float32Array(n * 4); Rp.at.forEach((z, i) => a.set([z, rnd(i + k * 7.7), Math.abs(z) > 20 ? .93 : Rp.y, Math.abs(z) > 20 ? 1 : 0], i * 4)); q.setAttribute('iR', new THREE.InstancedBufferAttribute(a, 4));
      const shape = `{float t=p.x,q_=.32,x0=uRp.x+.2,x1=${Rp.x1.toFixed(1)}+uRp.y,x=t<q_?mix(x0,x1,t/q_):mix(x1,x1+${Rp.len.toFixed(1)},(t-q_)/(1.-q_));float u_=min(1.,t/q_),sl=uRp.w,sg_=(1.4-uRp.z*1.1+3.*sl)*sin(u_*3.14159)*(.7+.6*iR.y);float zf=clamp(iR.x*${(Rp.sp * .75).toFixed(3)},-5.6,5.6);float y=mix(${Rp.hi.toFixed(1)},iR.z,u_)-sg_;y=mix(y,.05,sl*smoothstep(.35,1.,u_));y=max(y,.05);float z=mix(zf,iR.x,smoothstep(0.,1.,u_*(.7+.3*u_)))+sl*.7*sin(x*.31+iR.y*19.)*smoothstep(.5,1.,u_);if(t<q_)x+=0.;x-=max(0.,.7*abs(zf)-2.6)*(1.-u_);vec3 c=vec3(x,y+${ROAD.toFixed(2)},z);float ms=length(modelMatrix[0].xyz);vec3 wc=(modelMatrix*vec4(c,1.)).xyz;float r=clamp(distance(wc,uCam)*.00090/ms,${(Rp.r || .05).toFixed(3)},.16);p=c+vec3(0.,p.y,p.z)*r;}`;
      l.rope = R.many(q, { kinds: [345], noShadow: 1, fog: .8, uniforms: { uRp: l.uRp }, vhead: 'in vec4 iR;uniform vec4 uRp;', vobj: shape }, n, (i, M) => M.identity(), 1, g);
      l.ropeS = R.many(q, { kinds: [344], uniforms: { ...near, uKind: { value: -1 }, uRp: l.uRp, uSunD: { value: SUN }, uTile: l.uFd }, noShadow: 1, fog: .8, vhead: 'in vec4 iR;uniform vec4 uRp;uniform vec3 uSunD;', vobj: shape + `{float h_=p.y-${ROAD.toFixed(2)};p.xz-=uSunD.xz/uSunD.y*h_;p.y=${(ROAD + .02).toFixed(2)};${k === 1 ? 'if(p.x>9.&&abs(p.z)<18.5){p.y=.53;vUv=vec2(1.,7.);}else vUv=vec2(0.);' : ''}}` }, n, (i, M) => M.identity(), 1, g);
      l.harness = R.add(gg[k === 2 ? 'irons' : 'harness'], { kinds: [345, 348], uniforms: { uB: l.uB }, vhead: 'uniform vec4 uB;', vobj: 'p.x+=uB.x;' }, 0, g);
    }
  }
  // the canal has boats on it, and the steam people have engines. Both in ranks, and each keeps to its place on the line
  const boats = []; for (const z of [-13.2, -4.4, 4.4, 13.2]) for (let i = 0; i < 6; i++) boats.push([22 + i * 18.6 + (Math.abs(z) > 10 ? 4 : 0), z]);
  const engines = []; for (const z of [-13.5, -4.5, 4.5, 13.5]) for (let i = 0; i < 6; i++) engines.push([20 + i * 17.5 + (Math.abs(z) > 10 ? 5 : 0), z]);
  const uCo = [0, 1, 2].map(() => ({ value: vec4() })), uBump = { value: vec4(-1, 9, -1, 9) }; // how far they've come, the beat, smoke clock, when the smoke stopped
  lv[1].boats = R.many(gg.barge, { kinds: [345, 351], uniforms: { uCo: uCo[1], uBump }, vhead: 'uniform vec4 uCo,uBump;', vobj: `{float s_=float(gl_InstanceID)*2.4;if(abs(uBump.x-float(gl_InstanceID))<.5){float e_=.16*exp(-uBump.y*.9)*sin(uBump.y*5.5)*smoothstep(0.,.2,uBump.y);float c_=cos(e_),d_=sin(e_);p.yz=mat2(c_,d_,-d_,c_)*p.yz;}p.y+=.05*sin(uCo.y*6.283+s_)+p.x*.006*sin(uCo.y*6.283+1.+s_*.3);p.x+=uCo.x;}` }, boats.length, (i, M) => M.makeTranslation(boats[i][0], .5 + .28, boats[i][1]), 0, lv[1].g);
  lv[2].engines = R.many(gg.engine, { kinds: [348, 351], uniforms: { uCo: uCo[2], uBump }, vhead: 'uniform vec4 uCo,uBump;', vobj: `{int w_=int(k.z+.5);vec2 c_=w_==1?vec2(-1.3,1.75):w_==2?vec2(3.1,1.02):vec2(.6,3.95);if(w_>0&&w_<4){float a_=w_==3?-uCo.y*6.283:-uCo.x/(w_==1?1.7:.98)+float(gl_InstanceID);float s_=sin(a_),d_=cos(a_);vec2 q_=p.xy-c_;p.xy=c_+mat2(d_,s_,-s_,d_)*q_;n.xy=mat2(d_,s_,-s_,d_)*n.xy;}else if(w_==4)p.x+=.22*sin(uCo.y*6.283);p.y+=.012*sin(uCo.y*12.566+float(gl_InstanceID));if(abs(uBump.z-float(gl_InstanceID))<.5)p.y+=.45*abs(sin(uBump.w*8.))*exp(-uBump.w*2.2);p.x+=uCo.x;}` }, engines.length, (i, M) => M.makeTranslation(engines[i][0], ROAD + .12, engines[i][1]).scale(V(1.25, 1.25, 1.25)), 0, lv[2].g);
  const NP = low ? 8 : 10, life = 6.6; lv[2].smoke = R.many(gg.puff, { kinds: [349], noShadow: 1, uniforms: { uCo: uCo[2], uBump, uTile: { value: new THREE.Vector2(1, 1) } }, vhead: 'uniform vec4 uCo,uBump;', vobj: `{float i_=float(gl_InstanceID),e_=floor(i_/${NP}.),a_=fract(uCo.z/${life.toFixed(1)}+(i_-e_*${NP}.)/${NP}.+e_*.37),r_=h11(i_*1.7+3.);float on_=step(uCo.w,a_*${life.toFixed(1)});float s_=(.95+4.1*pow(a_,.80))*(.80+.4*r_)*smoothstep(1.,.84,a_)*on_;if(abs(uBump.z-e_)<.5)s_*=1.+1.1*exp(-uBump.w*.8)*smoothstep(0.,.3,uBump.w)*smoothstep(.7,.0,a_);vec2 q_=p.xy;vec3 R_=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x),U_=vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y);n=vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z);p=(R_*q_.x*1.25+U_*q_.y*.95)*s_;p+=vec3(4.25+uCo.x+(5.*a_+13.*a_*a_)+(r_-.5)*2.2*a_,8.6+25.*pow(a_,.9),(r_-.5)*3.4*a_-7.*a_*a_);vUv=q_;vO=vec3(r_,a_,fract(r_*17.));}` }, NP * engines.length, (i, M) => { const e = engines[Math.floor(i / NP)]; M.makeTranslation(e[0], ROAD, e[1]); }, 1, lv[2].g);
  const uSp = { value: 0 }; lv[3].stones = R.many(gg.stone, { kinds: [352], uniforms: { uSp }, vhead: 'uniform float uSp;', vobj: `{float a_=fract(uSp/12.+(float(gl_InstanceID)+.5)/12.);vUv.y=pow(1.-a_,3.4);if(p.y<.3)vUv.y=0.;}` }, 12, (i, M) => { const a = (i + .5) / 12 * TAU; M.copy(at(Math.cos(a) * 45, ROAD, Math.sin(a) * 45, -a)); }, 0, lv[3].g);
  const cart = R.add(gg.barrow, { kinds: [345, 342], uniforms: { uLoad: { value: 0 }, uTile: { value: new THREE.Vector2(0, .25) } }, vhead: 'uniform float uLoad;', vobj: 'if(k.z>.5){float a_=min(1.,uLoad/.56),d_=max(0.,uLoad-.56)/.44;p.x+=.60*a_;p.y+=.05*sin(a_*3.1416);float r_=.9*max(0.,a_-.75)+1.4*d_;vec2 c_=vec2(.62,.62),v_=(p.xy-c_)*(1.-.5*d_);p.z*=1.-.5*d_;p.xy=c_+vec2(v_.x*cos(r_)+v_.y*sin(r_),-v_.x*sin(r_)+v_.y*cos(r_));p.xy+=vec2(.44,-.90)*1.7*d_*d_;if(uLoad>.995||p.y<-3.)p=vec3(0.,.4,0.);}' }, 0, lv[4].g); lv[4].cart = cart; lv[4].board = R.add(G.notice, { kinds: [345, 351], uniforms: { uTile: { value: new THREE.Vector2(0, 6) } } }, 0, lv[4].g);
  const POST = { x: 0, y: 0, z: 0, s: 1 }, hang = up => { const l = lv[4], g = SIGN[4], k = up ? 1.28 : 1, a = up ? -.50 : 0; if (POST.up === up) return; Object.assign(POST, up ? { x: 3.55, y: ROAD + 2.42, z: -2.35, s: g.s * k, up } : { ...g, up }); for (const m of [l.board, l.sign]) { m.position.set(POST.x, POST.y, POST.z); m.rotation.y = a; } l.board.scale.setScalar(k); l.sign.scale.setScalar(POST.s); const d = dogs.d[4]; d.home = up ? [1.22, .68, 2.6] : [1.66, .95, 2.6]; if (!d.trip) [d.x, d.z, d.yaw] = d.home; };
  const pic = R.add(gg.pic, { kinds: [353], noShadow: 1, fog: .6, uniforms: { uPage: { value: null } } }, 1); pic.visible = false;

  // ---- who's here
  let seed = 1; const rr = () => rnd(seed++ * 1.913 + 3.7), pick = a => a[Math.floor(rr() * a.length)], who = wardrobe(rr);
  const add = (k, o, kit = 'all', w = {}) => { const p = { x: 0, y: ROAD, z: 0, yaw: 0, a: P_.stand, ph: rr(), rate: .25, sd: rr(), aux: 0, ride: 0, hy: 0, hp: 0, act: null, ...who(kit, w), ...o }; lv[k].people.push(p); return p; };
  const CUPS = [['silver', 'white'], ['mustard', 'coral'], ['cobalt', 'white']], CAKE = [['pink', 'flame'], ['cream', 'flame'], ['brown', 'flame'], ['mint', 'flame']], AIRY = [['coral', 'coal'], ['mustard', 'coal'], ['cobalt', 'coal'], ['pink', 'coal'], ['red', 'coal']];
  { const nR = 12, per = low ? 80 : 158; for (let i = 0, x = 15; i < nR * per; i++) { const r = i % nR, j = Math.floor(i / nR), side = j % 2 ? 1 : -1, far_ = Math.max(0, j - (low ? 40 : 80)); if (rr() < .02) continue; add(0, { x: 15 + j * (low ? .85 : .62) + far_ * (low ? .75 : .50) + .22 * (rr() - .5), z: ROPES[0].at[r] - side * .25, a: P_.haul, ph: .5 * (j % 2) + .12 * (rr() - .5), aux: side, ride: 1 }).s *= 1.14; }
    // the parasol's for the dog
    lv[0].shade = add(0, { x: 26.0, z: 21.9, a: P_.shade, yaw: -.5, s: 1.02 }, 'towel', { tone: .62, age: .5, carry: 'shade', cc: ['coral', 'brown'] });
    // it's gran's turn on the drum. There's a queue
    lv[0].drummer = add(0, { x: 10.9, z: 21.5, a: P_.drum, s: .97 }, 'gown', { tone: .3, age: .95, carry: 'sticks', cc: ['brown', 'brown'] });
    ['kit', 'chef', 'diver', 'bride', 'onesie'].forEach((k, i) => add(0, { x: 9.6 - i * 1.0, z: 22.6 + .25 * rr() + (i % 2) * .2, a: P_.stand, yaw: .15 + .3 * (rr() - .5) }, k, { tone: [.85, .15, .5, .95, .05][i], age: i ? .5 : .05 }));
    // tea, cake, and one or two just out for a walk
    for (let i = 0; i < 9; i++) { const c = pick(['tray', 'tray', 'cake', 'umbrella', 'balloon', 'case']); add(0, { x: 10 + i * 14, z: 25.4 + .7 * rr(), a: P_.walk, aux: c === 'tray' || c === 'cake' ? 1 : c === 'case' ? 0 : 2, yaw: i % 2 ? PI : 0, walk: i % 2 ? -1 : 1 }, 'all', { age: .3 + .7 * rr(), carry: c, cc: c === 'tray' ? pick(CUPS) : c === 'cake' ? pick(CAKE) : c === 'case' ? ['brown'] : pick(AIRY) }); }
    for (const [X, Z_, n] of [[35, 23.4, 6], [73, 23.2, 9]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + .4; add(0, { x: X + Math.cos(a) * 1.5 + .4 * rr(), z: Z_ + Math.sin(a) * 1.0, a: P_.sit, yaw: Math.atan2(Math.sin(a), -Math.cos(a)) }); }
    lv[0].pourer = add(0, { x: 2.8, z: -2.6, a: P_.pour, yaw: PI, near: 1, s: 1 }, 'hivis', { tone: .4, age: .5, carry: 'jug', cc: ['sky', 'sky'] });
    lv[0].peer = add(0, { x: -.45, z: -5.0, a: P_.peer, yaw: -1.43, s: 1, near: 1, sd: .31 }, 'gown', { tone: .55, age: .5, carry: 'lens', cc: ['brown', 'brass'] });
    const g = SIGN[0]; for (let i = 0; i < 6; i++) add(0, { x: g.x - 4 - i * 9 + rr() * 3, y: g.y, z: g.z + 1.6, a: pick([P_.stand, P_.point, P_.sit]), yaw: -1.4 + rr() }); }
  { boats.forEach(([x, z], b) => { for (let i = 0; i < 20; i++) { if (low && i % 2) continue; const s = i % 2 ? 1 : -1; add(1, { x: x - 4.4 + (i >> 1) * .95 + .2, z: z + s * .62, y: 1.42, a: P_.row, aux: -s, yaw: PI, ride: 1, ph: .03 * (rr() - .5) }, 'sea', { age: .14 + .86 * rr(), carry: 'oar', cc: ['mustard', 'mustard'] }); } add(1, { x: x - 6.2, z, y: 1.95, a: P_.stand, ride: 1 }, 'sunny'); add(1, { x: x + 3.7, z: z + .2, y: 1.25, a: P_.drum, ride: 1, yaw: PI }, 'sea', { carry: 'sticks', cc: ['brown', 'brown'] }); });
    for (const z of [-22.5, 22.5]) for (let i = 0; i < 84; i++) { const s = i % 2 ? 1 : -1; add(1, { x: 15 + i * 1.28, z: z - s * .25, a: P_.haul, ph: .5 * (i % 2) + .1 * rr(), aux: s, ride: 1 }, 'sea', rr() < .16 ? { carry: 'ring', cc: [pick(['red', 'mustard', 'pink', 'mint']), 'white'] } : {}); }
    for (let i = 0; i < 30; i++) { const c = pick([0, 0, 'ice', 'ice', 'ring', 'umbrella', 'balloon', 'ring']); add(1, { x: -8 + rr() * 130, z: 24.6 + rr() * 1.4, a: c === 'ring' ? P_.stand : c ? P_.point : pick([P_.stand, P_.walk, P_.sit]), yaw: rr() * 6 }, 'sea', c ? { carry: c, cc: c === 'ice' ? [pick(['pink', 'cream', 'mint']), 'mustard'] : [pick(['red', 'mustard', 'pink', 'cobalt']), 'white'] } : {}); }
    lv[1].peer = add(1, { x: -.45, z: -5.0, a: P_.peer, yaw: -1.43, s: 1, near: 1, sd: .31 }, 'sunny', { tone: .85, age: .5, carry: 'lens', cc: ['coal', 'red'] }); }
  { engines.forEach(([x, z]) => { add(2, { x: x - 3.4, z: z - .5, y: ROAD + 2.1, ride: 1, sd: .3 }, 'crew'); add(2, { x: x - 3.0, z: z + .5, y: ROAD + 2.1, a: P_.shovel, ride: 1, rate: .7 }, 'crew', { age: .5, carry: 'shovel', cc: ['silver', 'brown'] }); });
    for (const z of [-9, 0, 9, 18.6, 21.6]) for (let i = 0; i < 38; i++) { const c = pick([0, 0, 'case', 'case', 'case', 'umbrella', 'umbrella', 'tray', 'balloon']), back = z === 0 || z > 20; add(2, { x: 12 + i * 3.3 + rr(), z: z + 1.1 * (rr() - .5), a: P_.walk, aux: c === 'tray' ? 1 : c === 'umbrella' || c === 'balloon' ? 2 : 0, walk: back ? -1 : 1, yaw: back ? PI : 0 }, 'work', c ? { age: .14 + .86 * rr(), carry: c, cc: c === 'case' ? [pick(['brown', 'red', 'mustard', 'coal'])] : c === 'umbrella' ? [pick(['red', 'mustard', 'cobalt', 'pink', 'coal', 'green']), 'coal'] : c === 'tray' ? ['brown', 'white'] : pick(AIRY) } : {}); }
    for (let i = 0; i < 20; i++) add(2, { x: -26 + rr() * 130, z: 24.6 + rr() * 1.6, a: pick([P_.stand, P_.point, P_.stand]), yaw: 1 + rr() * 2 }, 'work', i % 2 ? { carry: 'case', cc: [pick(['brown', 'red', 'mustard'])] } : {});
    lv[2].peer = add(2, { x: -.45, z: -5.0, a: P_.peer, yaw: -1.43, s: 1, near: 1, sd: .31 }, 'suit', { tone: .12, age: .9, carry: 'lens', cc: ['coal', 'brass'] }); lv[2].peer.hat = HAT.bowler; lv[2].peer.hk = INK.coal + 32 * INK.grey + 1024 * 3; }
  { const n = low ? 640 : 1640; for (let i = 0, j = 0; j < n && i < 9000; i++) { const r = 12 + 47 * Math.sqrt((i + .5) / (n * 1.45)), a = i * 2.399963, x = Math.cos(a) * r, z = Math.sin(a) * r, u = ((a / TAU * 12) % 1 + 1) % 1 - .5; if (r > 59) break; if (x < 3 && Math.abs(z) < 8.5) continue; if (r > 32.5 && r < 57.8 && Math.abs(u) * TAU / 12 * r < 3.3) continue; j++; const c = pick(['phone', 'phone', 'phone', 'phone', 'phone', 0, 0, 'candle', 'umbrella', 'balloon', 'flowers', 'case']); add(3, { x: x + .3 * rr(), z: z + .3 * rr(), a: P_.wait, yaw: Math.atan2(z, -x) + .5 * (rr() - .5) }, 'stop', c ? { carry: c, cc: c === 'phone' ? ['screen', 'screen'] : c === 'candle' ? ['cream', 'flame'] : c === 'umbrella' ? [pick(['red', 'mustard', 'cobalt', 'pink', 'green']), 'coal'] : c === 'flowers' ? [pick(['red', 'mustard', 'pink']), 'green'] : c === 'case' ? [pick(['red', 'brown', 'mustard'])] : pick(AIRY) } : {}); }
    lv[3].peer = add(3, { x: -.45, z: -5.0, a: P_.hold, yaw: -1.43, s: 1.02, near: 1, sd: .31, rate: .15 }, 'puffer', { tone: .72, age: .5, carry: 'cake', cc: ['pink', 'flame'] }); lv[3].peer.hat = HAT.bobble; lv[3].peer.hk = INK.mustard + 32 * INK.white;
    for (let i = 0; i < 9; i++) { const a = -1.0 + i * .26, c = ['cake', 'candle', 'cake', 'balloon', 'phone', 'cake', 'candle', 'flowers', 'cake'][i]; add(3, { x: 9.5 * Math.cos(a), z: 9.5 * Math.sin(a) - 1, a: c === 'cake' ? P_.hold : P_.wait, aux: c === 'cake' ? .3 * rr() : 0, yaw: PI + a }, i === 2 ? 'onesie' : 'stop', { age: .3 + .7 * rr(), carry: c, cc: c === 'cake' ? pick(CAKE) : c === 'phone' ? ['screen', 'screen'] : c === 'candle' ? ['cream', 'flame'] : c === 'flowers' ? ['red', 'green'] : pick(AIRY) }); } }
  // the two of them
  const man = add(4, { x: 8, z: .5, a: P_.push, s: 1, near: 1, sd: .4, yaw: PI, sk: 0, hat: HAT.cap, hk: INK.mustard + 32 * INK.snow + 1024, top: k_('cobalt', 'cream', 'band'), bot: k_('plum'), lb: limb(2, 2, 'coal') }, 'jumper', { tone: .74, age: .95 }), wife = add(4, { x: SEAT[0], z: SEAT[1], a: P_.chair, s: .95, near: 1, sd: .6, yaw: SEAT[2], hat: HAT.bun, hk: INK.snow + 32 * INK.snow + 1024 * 2, top: k_('coral', 'cream', 'scarf'), bot: k_('mustard', 'white', 'dots'), sk: .62, lb: limb(2, 0, 'red', 1) }, 'dress', { tone: .22, age: .95 }); lv[4].peer = null;

  // ---- the crowd, near ones finer than far ones. MX: how many of each we can afford
  const MX = low ? [1200, 130, 16, 3] : [2300, 320, 40, 4], ATT = ['iA', 'iB', 'iC', 'iD', 'iE'], uWard = { value: WARD() };
  const troop = (g0, n, o, layer = 1) => { const q = geometry(g0), a = {}; for (const k of ATT) { a[k] = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); q.setAttribute(k, a[k]); } const m = R.many(q, o, n, (i, M) => M.identity(), layer); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; return { m, a, n: 0, max: n }; };
  const DRESS = `float ly_;body(p,n,k,uv.x,ly_);vO=dress(k);vUv=vec2(ly_,uv.y);`, crowd = [1, 2, 3, 4].map((q, i) => Object.assign(troop(G['p' + q], MX[i], { kinds: [343], uniforms: { uWard }, vhead: BODY_HEAD, vobj: DRESS, id: 9, fog: .8 }), { q: i }));
  const SHD = troop(G.p0, low ? 1500 : 2900, { kinds: [344], id: 3, noShadow: 1, fog: .8, vhead: BODY_HEAD + 'uniform vec3 uSunD;', uniforms: { uKind: { value: 1 }, uSunD: { value: SUN }, uRoomU: none, uMorph: none, uWard, uTile: { value: new THREE.Vector2() } }, vobj: `float ly_;body(p,n,k,uv.x,ly_);vUv=vec2(iD.x<0.?1.:0.,7.);`, vworld: `{float sc_=length(M[1].xyz),y0=iB.y;w.xz-=uSunD.xz/uSunD.y*(w.y-y0);w.y=y0+.015*min(sc_,3.);N=vec3(0.,1.,0.);}` });
  const dogs = (() => { const q = geometry(G.dog), a = new THREE.InstancedBufferAttribute(new Float32Array(LEVELS * 4), 4).setUsage(THREE.DynamicDrawUsage); q.setAttribute('iG', a);
    // iG: run phase, sitting 0 to 1, lying 0 to 1, bark
    const V_ = `{int b_=int(k.z+.5);float si=iG.y,ly=iG.z,rn=iG.x;vO=p;if(b_>=3)vO.x=p.y;vec3 h_=b_==1?vec3(.26,.46,0.):b_==2?vec3(-.30,.43,0.):vec3(b_<5?.23:-.23,.38,0.);float a_=0.;if(b_>=3){a_=sin(rn*6.283+(b_==3||b_==6?0.:2.6))*.75*step(.0001,abs(rn));a_=mix(a_,b_<5?1.35:1.5,ly);if(b_>=5)a_=mix(a_,1.25,si);}else if(b_==1)a_=.55*iG.w+.12*ly;else if(b_==2)a_=.35*sin(uTime*(iG.w>.01?22.:7.))*(1.-ly)-.9*ly;float c_=cos(a_),s_=sin(a_);vec2 q_=p.xy-h_.xy;if(b_!=0){p.xy=h_.xy+mat2(c_,s_,-s_,c_)*q_;n.xy=mat2(c_,s_,-s_,c_)*n.xy;}
      float t_=si*.62*(1.-ly);c_=cos(t_);s_=sin(t_);if(b_<3){q_=p.xy-vec2(.23,.42);p.xy=vec2(.23,.42)+mat2(c_,s_,-s_,c_)*q_;n.xy=mat2(c_,s_,-s_,c_)*n.xy;}else if(b_>=5)p.xy+=vec2(.09,-.27)*si*(1.-ly);p.y-=.29*ly;p.y=max(p.y,.01);}`;
    const m = R.many(q, { kinds: [354], id: 20, fog: .8, vhead: 'in vec4 iG;uniform vec2 uTile;', vobj: V_ + 'vO.y=uTile.x;', uniforms: { uTile: { value: new THREE.Vector2(60, 0) } } }, LEVELS, (i, M) => M.makeScale(0, 0, 0), 1), s = R.many(q, { kinds: [344], uniforms: { uKind: { value: -10 }, uSunD: { value: SUN }, uRoomU: none, uMorph: none, uTile: { value: new THREE.Vector2() } }, noShadow: 1, fog: .8, vhead: 'in vec4 iG;uniform vec3 uSunD;', vobj: V_, vworld: `{float y0=M[3].y;w.xz-=uSunD.xz/uSunD.y*(w.y-y0);w.y=y0+.012*min(3.,length(M[1].xyz));N=vec3(0.,1.,0.);}` }, LEVELS, (i, M) => M.makeScale(0, 0, 0), 1); return { m, s, a, d: Array.from({ length: LEVELS }, (_, k) => ({ k, ...[{ x: 27.0, z: 22.7, yaw: .5, u0: .17 }, { x: 2.8, z: 13, yaw: -.6 }, { x: 5.5, z: 16, yaw: -.4 }, { x: 8.2, z: 10.5, yaw: 2.4 }, { x: 1.66, z: .95, yaw: 2.6 }][k], home: null, lie: 1, sit: 0, run: 0, bark: 0, t: 99 })) }; })();
  dogs.d.forEach(d => { d.home = [d.x, d.z, d.yaw]; });

  // ---- the numbers. They stand on the scaffold with the per cent sign at the end, and make room for each other
  const spell = (l, str, how = 0) => { const a = l.slots ||= Array.from({ length: SLOTS }, () => ({ g: -1, x: 0, tx: 0, y: -1, ty: -1, f: 0, n: -1 })), c = str.split(''), w = c.reduce((s, q) => s + ADV[q], 0); let x = l.k === 4 ? -w / 2 : -w; const on = new Set(); l.str = str;
    c.forEach((q, i) => { const s = q === '%' ? SLOTS - 1 : i, o = a[s], g = GL.indexOf(q); on.add(s); o.tx = x; x += ADV[q]; if (!how) Object.assign(o, { g, n: g, x: o.tx, y: 0, ty: 0, f: 0 }); else if (o.ty < 0) Object.assign(o, { g, n: g, x: o.tx, y: -1.15, ty: 0, f: 0 }); else if (o.g !== g) { o.n = g; o.f = 1; } }); a.forEach((o, s) => { if (!on.has(s)) { o.ty = -1.15; if (!how) o.y = -1.15, o.g = -1; } }); };
  const roll = (l, dt) => { const blank = l.k > k0 && l.up === false; l.slots?.forEach((o, i) => { const e = 1 - Math.exp(-dt * 3.4); o.x += (o.tx - o.x) * e; if (!blank) o.y += cl(o.ty - o.y, -dt * 1.1, dt * 1.1); if (o.f > 0) { const was = o.f; o.f = Math.max(0, o.f - dt * 2.4); if (was > .5 && o.f <= .5) o.g = o.n; } if (o.y <= -1.14 && o.ty < 0) o.g = -1; const v = l.sg.value[i]; v.set(o.x, o.g, o.y, o.f > .5 ? (1 - o.f) * PI : -o.f * PI); }); };

  // ---- the story so far
  const eye = V(), look = V(), pv = new THREE.Matrix4(), c4 = vec4(), dir = V(), sh = [0, 0, 0, 0, 0], Y0 = ROAD - YS, W3 = V();
  let Z = 0, k0 = 0, phase = 'haul', q = 0, open = 0, beat = 0, clock = 0, wt = 0, pull = 0, was = false, slip = 0, te = 0, sx = 0, sy = 0, second = false, gaze = null, spin = 0, hush = 0, fly = null, gone = false, sway = 0, bump = { b: -1, t: 9, e: -1, u: 9 }, still = 1, lock = null, tilt = 0;
  const snd = C.sound, on = () => snd.on && snd.c, T = () => snd.c.currentTime;
  const world = (l, x, y, z, o = V()) => { const s = l.g.scale.x; return o.set(x * s, (y - YS) * s, z * s); };
  const act = (p, a, d = 3, o = {}) => { p.act = { a, t: clock, d, in: .35, out: .6, go: lv_(p).go, ...o }; }, lv_ = p => lv.find(l => l.people.includes(p));
  const mood = (l, a, d, o = {}) => { l.mood = { a, t: clock, d, spread: .8, in: .4, out: .8, part: 1, ...o }; };
  const barkNow = (d, n = 2) => { d.bark = n; d.bt = 0; };
  // ---- noises nobody else has
  const voices = (from, to, len, v, n = 9, cut = 620) => { if (!on()) return; const C_ = snd.c, t = T() + .01, f = C_.createBiquadFilter(), f2 = C_.createBiquadFilter(), g = C_.createGain(); f.type = 'bandpass'; f.frequency.setValueAtTime(cut, t); f.frequency.linearRampToValueAtTime(cut * .62, t + len); f.Q.value = 1.6; f2.type = 'lowpass'; f2.frequency.value = 1500; g.gain.value = v; f.connect(f2).connect(g); g.connect(snd.band); for (let i = 0; i < n; i++) { const r = Math.random(), w = from * (.8 + .5 * r) * (i % 3 === 0 ? 2 : 1), o = snd.tone(w, t + Math.random() * .16, len * (.7 + .3 * Math.random()), .16, 'sawtooth', f, .08, len * .5); o.frequency.exponentialRampToValueAtTime(w * to, t + len); } };
  const groan = () => voices(150, .66, 1.7, .55, 14, 560), cheer = () => voices(190, 1.35, 1.1, .4, 14, 900), grunt = () => voices(130 + Math.random() * 60, .75, .32, .7, 2, 640);
  const woof = (v = 1) => { if (!on()) return; for (const d of [0]) { const t = T() + d + .01, o = snd.tone(430, t, .13, .20 * v, 'sawtooth', snd.lp, .008, .09); o.frequency.exponentialRampToValueAtTime(210, t + .12); snd.hiss(t, .10, .16 * v, 900, 'bandpass', 1.2, .008); } };
  const splash = () => { if (!on()) return; const t = T(); snd.hiss(t, .7, .13, 1500, 'bandpass', .8, .04, 500); snd.bubble(5); }, whistle = () => { if (!on()) return; const t = T(); for (const [f, v] of [[587, .05], [698, .045], [880, .03]]) { const o = snd.tone(f * .94, t, 1.1, v, 'triangle', snd.band, .08, .35); o.frequency.linearRampToValueAtTime(f, t + .18); } snd.hiss(t, 1.2, .07, 2400, 'bandpass', .7, .05); };
  const ding = (m = 81, v = .1) => { if (!on()) return; const t = T(); for (const [r, a, l] of [[1, v, 2.6], [2.76, v * .3, 1.2], [5.4, v * .1, .5]]) snd.tone(440 * Math.pow(2, (m - 69) / 12) * r, t, l, a, 'sine', snd.band, .004, l * .95); }, squeak = (v = 1) => { if (!on()) return; const t = T(), o = snd.tone(1240, t, .16, .016 * v, 'triangle', snd.band, .03, .08); o.frequency.linearRampToValueAtTime(1560, t + .10); o.frequency.linearRampToValueAtTime(1380, t + .16); };
  let surge = -9, rest = 0, mx = 8, tip = 0, load = 0, sqk = 0, puffed = 0; const STOP = 2.55, EDGE = 1.12;
  // ---- what answers
  const flick = l => { if (l.back) return; l.back = { t: clock + 1.7, s: l.str }; spell(l, l.k === 4 ? '99.999999998%' : l.str.replace(/9%$/, '8%'), 1); if (l.k === 0 && l.str === '99%') { } mood(l, P_.groan, 1.6, { spread: .7 }); groan(); slip = Math.max(slip, .5); };
  const tumble = l => { l.jolt = clock; for (const p of l.people) if (p.a === P_.haul && p.x < 34 && !p.act) act(p, P_.sit, 1.5 + rnd(p.x + p.z) * 1.6, { t: clock + (p.x - 14) * .035, in: .22, out: .7 }); ding(69, .12); grunt(); if (phase === 'haul') q = Math.min(1, q + .035); };
  const sunshade = () => { if (fly) return; const p = lv[0].shade; fly = { t: 0, x: p.x + .3, y: ROAD + 2.9, z: p.z + .1 }; p.carry = 0; act(p, P_.cheer, 4.4); barkNow(dogs.d[0], 2); gaze = { l: lv[0], x: fly.x, y: fly.y, z: fly.z, t: clock, d: 5.2 }; if (on()) { snd.whoosh(1.6); snd.gust(2.2); } };
  const wake = d => { d.t = 0; d.trip = true; barkNow(d, 2); gaze = { l: lv[d.k], x: d.x, y: ROAD, z: d.z, t: clock, d: 4.5, dog: d }; };
  const stare = p => { const a = eyeYaw(p); act(p, p.a, 2.6, { a: p.a, hy: a, hp: p.a === P_.peer ? -1.25 : -.25, in: .25, look: 1 }); if (on()) snd.hiss(T(), .5, .05, 3800, 'bandpass', 1.2, .08); };
  const eyeYaw = p => { const l = lv_(p), s = l.g.scale.x, x = eye.x + look.x - p.x * s, z = eye.z + look.z - p.z * s; let d = Math.atan2(-z, x) - p.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); return cl(d, -1.35, 1.35); };
  const nudge = (p, l) => { if (p === wife) { if (clock - duo.nw > 3) { duo.nw = clock; act(p, P_.stand, 3); grunt(); } return; } if (p === man) { if (clock - duo.nm > 2.4) { rest = 2.2; duo.nm = clock; act(p, P_.stand, 1.5); grunt(); } return; } if (p.act) return; if (p.a === P_.haul) { act(p, P_.sit, 4 + 3 * Math.random(), { in: .5 }); grunt(); } else if (p.a === P_.row) { act(p, P_.cheer, 2); grunt(); } else if (p.a === P_.walk) { act(p, P_.sit, 4); grunt(); } else if (p.a === P_.wait) { act(p, P_.cheer, 2.2, { hy: 0, in: .5 }); grunt(); } else if (p.a === P_.sit || p.a === P_.chair) { act(p, P_.stand, 3); grunt(); } else { act(p, P_.cheer, 1.8); grunt(); } };
  const folk = h => { let best = null, bs = 1e9; for (const l of lv) { const s = l.g.scale.x; if (!l.g.visible || s < .3 || s > 60) continue; for (const p of l.people) { if (!p.seen) continue; W3.set(p.wx, p.wy + .8 * s, p.wz).sub(h.o); const d = W3.dot(h.d); if (d < 1) continue; const e = Math.sqrt(Math.max(0, W3.lengthSq() - d * d)), r = Math.max(.62 * s, d * .009); if (e < r && d * (1 + .2 * e / r) < bs) { bs = d * (1 + .2 * e / r); best = [p, l]; } } } return best; };
  const things = () => { if (te > 9 || gone) return []; const a = [], add_ = (l, x, y, z, r, f, o) => { const s = l.g.scale.x; if (!l.g.visible || s < .35 || s > (l.k === 4 ? 12 : 9)) return; a.push({ p: world(l, x, y, z), r: r * s, f, ...o }); }, l = lv[k0], n = lv[k0 + 1];
    for (const l of [lv[k0 - 1], lv[k0], lv[k0 + 1]]) if (l) { const g = l.k === 4 ? POST : SIGN[l.k], wd = l.str ? l.str.split('').reduce((s, q) => s + ADV[q], 0) * g.s : 9, d = dogs.d[l.k];
      for (let i = 0; i < 3; i++) add_(l, l.k === 4 ? g.x + (i - 1) * wd * .3 : g.x - wd * (.18 + .32 * i), g.y + g.s * .5, g.z, g.s * .55, () => flick(l), { last: 1 }); add_(l, d.x, ROAD + .4, d.z, .9, () => wake(d));
      if (l.k < 4) add_(l, -l.gap - 3, ROAD + 7, 2, 5.5, () => { l.pulse = clock; if (l.k === 0) tumble(l); else { l.jolt = clock; ding(69 + l.k * 3, .12); if (phase === 'haul') q = Math.min(1, q + .03); } }, { last: 1 }); else add_(l, -l.gap - .4, ROAD + .6, .2, .6, () => { l.pulse = clock; ding(88, .08); });
      if (l.peer) { const p = l.peer, s = l.g.scale.x; if (s < 9) add_(l, p.x, ROAD + .9, p.z, 1.0, () => stare(p)); } }
    const up = lv[k0 - 1]; if (up?.peer && up.g.visible && up.g.scale.x > 30 && up.g.scale.x < 330) { const p = up.peer, s = up.g.scale.x; a.push({ p: world(up, p.x + .2, ROAD + .9, p.z + .3), r: .6 * s, f: () => stare(p), last: 1 }); }
    const L0 = lv[0], L1 = lv[1], L2 = lv[2], L3 = lv[3], L4 = lv[4]; add_(L0, 12.0, ROAD + 1.0, 21.4, 1.6, () => { surge = clock; act(L0.drummer, P_.cheer, 1.2); if (on()) for (let i = 0; i < 7; i++) snd.drum(T() + i * .16, .5 + .07 * i, 62); }); if (!fly) add_(L0, 26.3, ROAD + 2.7, 22.1, 1.5, sunshade); add_(L0, L0.pourer.x, ROAD + .9, L0.pourer.z, 1.1, () => { act(L0.pourer, P_.cheer, 2.4, { aux: 1 }); splash(); });
    if (L1.g.visible && L1.go !== undefined) boats.forEach(([x, z], i) => add_(L1, x + L1.go + 4.6, 8, z, 3.4, () => { bump.b = i; bump.t = 0; for (const p of L1.people) if (p.a === P_.row && Math.abs(p.z - z) < 1.2 && Math.abs(p.x - x) < 7) act(p, P_.cheer, 1.4 + Math.random(), { t: clock + Math.random() * .4 }); splash(); cheer(); }));
    if (L2.g.visible) engines.forEach(([x, z], i) => add_(L2, x + L2.go + 2, 4.6, z, 3.2, () => { bump.e = i; bump.u = 0; whistle(); }));
    if (L3.g.visible) for (let i = 0; i < 12; i++) { const r = (i + .5) / 12 * TAU; add_(L3, Math.cos(r) * 45, ROAD + 5, Math.sin(r) * 45, 5.5, () => { lock = { i, t: clock }; mood(L3, P_.cheer, 1.5, { spread: .5, aux: 1 }); snd.toll?.(57); }); }
    if (L4.g.visible) { add_(L4, wife.x, ROAD + .7, wife.z, .6, () => nudge(wife)); add_(L4, man.x, ROAD + .9, man.z, .6, () => nudge(man)); add_(L4, man.x - .75, ROAD + .5, man.z, .4, () => { L4.pulse = clock; squeak(3); ding(93, .06); }); }
    return a; };
  

  // ---- the two of them, close to. Further off they're the same as anybody
  const duo = (() => { const rig = troupe(), u = { uRig: { value: rig.tex } }, SH = '{float y0=M[3].y+' + ROAD.toFixed(2) + '*M[1].y;w.xz-=uSunD.xz/uSunD.y*(w.y-y0);w.y=y0+.015*min(M[1].y,3.);N=vec3(0.,1.,0.);}';
    const m = R.add(G.duo, { kinds: [355, 356, 357], uniforms: { ...u, uTile: { value: new THREE.Vector2(10, 0) } }, vhead: DUO_HEAD, vobj: DUO_BODY, id: 0, fog: .8 }, 1, lv[4].g), s = R.add(G.duos, { kinds: [344], uniforms: { ...u, uSunD: { value: SUN }, uRoomU: none, uMorph: none, uTile: { value: new THREE.Vector2() } }, noShadow: 1, id: 3, fog: .8, vhead: DUO_HEAD + 'uniform vec3 uSunD;', vobj: DUO_BODY + 'vK.x=344.;vUv=vec2(0.,7.);', vworld: SH }, 1, lv[4].g); m.frustumCulled = s.frustumCulled = false;
    return { m, s, play: couplet(rig), dump() { return this.last; }, go: 0, nm: -99, nw: -99, eye: [0, 0, 0], on: false }; })();

  // ---- the crowd as it stands this instant
  const put = (c, p, s, x, y, z, yaw, ph, a, b, t, ef, hy, hp, aux, h, y0) => { const i = c.n; if (i >= c.max) return; c.n++; const k = s * p.s, C1 = Math.cos(yaw) * k, S1 = Math.sin(yaw) * k, M = c.m.instanceMatrix.array, o = i * 16; M[o] = C1; M[o + 1] = 0; M[o + 2] = -S1; M[o + 3] = 0; M[o + 4] = 0; M[o + 5] = k; M[o + 6] = 0; M[o + 7] = 0; M[o + 8] = S1; M[o + 9] = 0; M[o + 10] = C1; M[o + 11] = 0; M[o + 12] = x; M[o + 13] = y; M[o + 14] = z; M[o + 15] = 1;
    const j = i * 4, A = c.a.iA.array, B = c.a.iB.array, C_ = c.a.iC.array, D = c.a.iD.array, F = c.a.iE.array; A[j] = a; A[j + 1] = b; A[j + 2] = t; A[j + 3] = ph; B[j] = p.sd; B[j + 1] = y0; B[j + 2] = Math.floor(p.s * 100) + p.sk * .98; B[j + 3] = p.tone; C_[j] = ef; C_[j + 1] = hy; C_[j + 2] = hp; C_[j + 3] = aux; D[j] = h; D[j + 1] = p.hat; D[j + 2] = p.hk; D[j + 3] = p.carry; F[j] = p.top; F[j + 1] = p.bot; F[j + 2] = p.lb; F[j + 3] = p.ck; };
  const env = (e, o) => e < 0 ? 0 : sm(0, o.in, e) * (1 - sm(o.d, o.d + o.out, e));
  // barges, engines, steam, stones: not drawn when none of it's in the picture. The box leaves room for shadows
  const fr = new THREE.Frustum(), bx = new THREE.Box3(), BIG = [[], [['boats', -8, 0, -26, 150, 26, 26]], [['engines', -8, 0, -30, 150, 12, 30], ['smoke', -8, 0, -70, 220, 90, 60]], [['stones', -72, 0, -72, 72, 14, 72]], []];
  const spare = (l, s) => { const near_ = s > .08 && s < 8 ? 0 : 1; for (const m of [l.set, l.board, l.sign, l.harness, l.boats, l.engines, l.stones]) if (m) m.layers.set(near_); l.sign.visible = l.k <= k0 || l.up !== false; for (const [k, a, b, c, d, e, f] of BIG[l.k]) { bx.min.set((s > 8 && l.k < 3 ? 14 : a) * s, (b - YS) * s, c * s); bx.max.set(d * s, (e - YS) * s, f * s); l[k].visible = s > .026 && fr.intersectsBox(bx); } };
  function muster(l, s, px) {
    const go = l.go, me = l.k === k0 || phase === 'dive' && l.k === k0 + 1, wy = Y0 * s, far = s > 12, M = l.mood; let gw = gaze && gaze.l === l ? env(clock - gaze.t, { in: .5, d: gaze.d, out: .8 }) : 0; if (M && clock - M.t > M.d + M.out + M.spread + .2) l.mood = null;
    for (const p of l.people) { p.seen = false; if (far && !p.near) continue; let G_ = go, a = p.a, b = 0, t = 0, hy = p.hy, hp = p.hp, aux = p.aux, yaw = p.yaw, ph;
      let X = p.x, y = p.y; if (p.walk) X = l.wrap + ((X - l.wrap + p.walk * wt * 1.15) % 126 + 126) % 126;
      if (p.act) { const o = p.act, e = clock - o.t; if (e > o.d + o.out) p.act = null; else { t = env(e, o); b = o.a; if (o.hy !== undefined) hy = mix(hy, o.hy, t), hp = mix(hp, o.hp ?? hp, t); if (o.look) t = 0; else if (p.ride && p.a === P_.haul) G_ = mix(go, o.go, e < o.d ? Math.min(1, t * 1.2) : t); if (o.aux !== undefined) aux = mix(aux, o.aux, t); } }
      else if (M && p !== l.peer && p.sd < M.part + .0001) { const e = clock - M.t - M.spread * ((p.sd * 7.7) % 1); t = env(e, M); b = M.a; if (M.aux !== undefined && t > .5) aux = M.aux; }
      if (l.k === 4 && duo.on) { p.seen = true; p.wx = X * s; p.wy = (y - YS) * s; p.wz = p.z * s; continue; } const x = (X + p.ride * G_) * s, z = p.z * s, Y = (y - YS) * s; c4.set(x, Y + s, z, 1).applyMatrix4(pv); if (c4.w < 1 || Math.abs(c4.x) > c4.w * 1.10 + 4 * s || Math.abs(c4.y) > c4.w * 1.12 + 4 * s) continue; const h = 1.7 * s * p.s / c4.w * px; if (h < 1.1) continue; p.seen = true; p.wx = x; p.wy = Y; p.wz = z;
      const ln = beat - (X - 14) * .0035 + p.sd * .05, hv = Math.pow(.5 + .5 * Math.cos((ln % 1 - .25) * TAU), 1.5); let ef = me ? .22 + .78 * hv * (.55 + .45 * pull) : .4; ef = mix(ef, .1, hush);
      if (a === P_.haul) ph = p.ph + G_ / 1.3; else if (a === P_.walk) ph = p.ph + wt * 1.15 / .97; else if (a === P_.row) ph = beat + p.ph; else if (a === P_.drum) ph = beat * (l.k ? 1 : 1) * 1 + p.ph * (l.k ? .03 : 0); else if (a === P_.push) ph = p.ph + (8 - mx) / .93; else ph = p.ph + clock * p.rate * still;
      if (a === P_.wait) { let u = (Math.atan2(p.z, p.x) / TAU - spin / 12 + 20) % 1; aux = Math.pow(Math.max(0, Math.cos((u < .5 ? u : u - 1) * PI * 1.15)), 2.4); aux *= 1 - hush; } else if (a === P_.hold && p.near) aux = .12 + .10 * Math.sin(clock * 1.1);
      if (gw > .01) { let d = Math.atan2(-(gaze.z - p.z), gaze.x - X - p.ride * G_) - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); const D = Math.hypot(gaze.z - p.z, gaze.x - X - p.ride * G_), w = gw * sm(120, 60, D); hy = mix(hy, cl(d, -1.3, 1.3), w); hp = mix(hp, -Math.min(.9, Math.max(0, Math.atan2(gaze.y - ROAD - 1.6, D))) - (a === P_.haul ? .4 : 0), w); }
      if (hush > 0 && !far) { const w = hush * sm(0, 1, hush * 2 - p.sd); if (l.k !== 4) { hy = mix(hy, (p.sd * 31.7 % 1 - .5) * 1.9 * Math.sin(clock * .5 + p.sd * 40), w); } }
      if (l.k === 0 && l.jolt && a === P_.haul && X < 34) { }
      const H_ = h / pxk; let i = H_ > 150 ? 3 : H_ > 58 ? 2 : H_ > (l.k === 3 ? 36 : 27) ? 1 : 0; while (i && crowd[i].n >= crowd[i].max) i--; put(crowd[i], p, s, x, Y, z, yaw, ph, a, b, t, ef, hy, hp, aux, h / pxk, wy); if (h > 3 && !(l.k === 1 && Math.abs(p.z) < 18 && X > 9)) put(SHD, p, s, x, Y, z, yaw, ph, a, b, t, ef, hy, hp, aux, h, p.y > 9 ? -YS * s : wy); }
  }
  let pxk = 1;
  const flush = c => { c.m.count = c.n; c.m.visible = c.n > 0; if (!c.n) return; const f = (a, n) => { a.clearUpdateRanges(); a.addUpdateRange(0, n); a.needsUpdate = true; }; f(c.m.instanceMatrix, c.n * 16); for (const k in c.a) f(c.a[k], c.n * 4); };
  const Q4 = new THREE.Quaternion(), M4 = new THREE.Matrix4(), YU = V(0, 1, 0), parasol = R.add(G.parasol, { kinds: [345, 351] }, 0, lv[0].g); parasol.visible = false;
  // ---- dogs
  function hounds(dt, px) {
    dogs.d.forEach((d, i) => { const l = lv[d.k], s = l.g.scale.x, g = dogs.a.array; if (!l.g.visible || s < .2 || s > 40) { M4.makeScale(0, 0, 0); dogs.m.setMatrixAt(i, M4); dogs.s.setMatrixAt(i, M4); return; }
      if (d.trip) { d.t += dt; const e = d.t, far = d.k === 4 ? 3 : 15, u = e < .7 ? 0 : e < 6 ? (e - .7) / 5.3 : 1; if (e > .3) { d.lie = Math.max(0, d.lie - dt * 4); d.sit = 0; } const a = u * TAU, x = d.home[0] - far * (1 - Math.cos(a)) * .5 * (d.k === 4 ? -1 : 1), z = d.home[1] + Math.sin(a) * far * (d.k === 4 ? .35 : .10); if (u > 0 && u < 1) { const dx = x - d.x, dz = z - d.z, v = Math.hypot(dx, dz); if (v > 1e-5) d.yaw = Math.atan2(-dz, dx); d.run += v / (d.k === 4 ? .8 : 1.3); d.x = x; d.z = z; } else if (u >= 1) { d.run = 0; d.yaw = d.home[2]; d.lie = Math.min(1, d.lie + dt * 1.6); if (e > 7.5) d.trip = false; } }
      else if (hush > .3) { d.lie = Math.max(0, d.lie - dt * 2); d.sit = Math.min(1, d.sit + dt * 2); d.run = 0; }
      if (d.bark > 0) { d.bt -= dt; if (d.bt <= 0) { d.bark--; d.bt = .42; d.jaw = 1; woof(d.k === 4 || hush ? 1.2 : 1); } } d.jaw = Math.max(0, (d.jaw || 0) - dt * 6);
      if (d.u0) d.up = d.u0 * sm(.9, .4, Math.hypot(d.x - d.home[0], d.z - d.home[1])); const rise = ROAD + (d.up || 0); world(l, d.x, rise, d.z, W3); M4.compose(W3, Q4.setFromAxisAngle(YU, d.yaw), eye_.setScalar(s * (d.k === 4 ? .62 : 1.02))); dogs.m.setMatrixAt(i, M4); dogs.s.setMatrixAt(i, M4); g[i * 4] = d.run || .0001; g[i * 4 + 1] = d.sit; g[i * 4 + 2] = d.lie; g[i * 4 + 3] = d.jaw; if (l.k === k0) dogs.m.material.uniforms.uTile.value.x = .7 * s / eye.length() * px / pxk; });
    dogs.m.instanceMatrix.needsUpdate = dogs.s.instanceMatrix.needsUpdate = dogs.a.needsUpdate = true;
  }
  const eye_ = V(); let dt_ = 0;

  // ---- on with it
  const over = () => te > 0; const DIVE = C.calm ? 7 : 5.4;
  function arrive(k) { if (k === 3 && !over()) C.say("Any minute now."); }
  return {
    own: true, press: 'pull', show: 130, touch: things,
    hand: () => folk({ o: C.cam.position, d: V(C.steer?.px ?? 0, C.steer?.py ?? 0, .5).unproject(C.cam).sub(C.cam.position).normalize() }),
    poke(h) { const f = folk(h); if (f) { C.touch.ring(h.p, Math.max(4, h.p.distanceTo(h.o) * .12)); nudge(...f); return true; } C.touch.ring(h.p, Math.max(5, h.p.distanceTo(h.o) * .2), 0, h.sky); return true; },
    enter() {
      second = this.visits_ > 1; Object.assign(BEAT, { k: 0, pull: 0, hush: false, down: 0 }); Z = -.62; k0 = 0; q = second ? -1.11 : 0; phase = 'haul'; open = 0; beat = clock = wt = pull = slip = te = spin = hush = tip = puffed = load = 0; mx = 8; rest = 0; gaze = fly = lock = null; gone = false; still = 1; surge = -9; parasol.visible = false; lv[0].shade.carry = CARRY.shade;
      for (const l of lv) { l.gap = l.k ? FULL : GAP0 - q * 0; l.go = 0; l.mood = l.back = null; l.jolt = l.pulse = -9; l.wrap = l.k === 2 ? 12 : 8; for (const p of l.people) p.act = null; spell(l, CH[l.k][0]); if (l.k) l.slots.forEach(o => { o.y = -1.15; }); } if (second) spell(lv[0], '98%');
      dogs.d.forEach(d => { [d.x, d.z, d.yaw] = d.home; Object.assign(d, { lie: 1, sit: 0, run: 0, bark: 0, trip: false, out: false, up: d.u0 || 0, jaw: 0, t: 0 }); }); man.act = wife.act = null; duo.go = 0; duo.nm = duo.nw = -99; pic.visible = false; plate.value.w = 0;
      C.U.uAmb.value = .28; C.U.uAmbC.value.set(1, 1, 1); C.U.uSoft.value = 0; C.U.uShB.value = .045; R.L[0].g = 0; },
    step(dt, hero, t, s) {
      dt_ = dt; clock += dt; const held = !!s.held, au = s.auto; pull += ((held ? 1 : .30 * Math.max(au, .5)) - pull) * (1 - Math.exp(-dt * 4)); const alive = 1 - hush, surging = clock - surge < 2.6 ? 1 : 0;
      BEAT.k = k0; BEAT.pull = pull + surging; BEAT.hush = hush > .02; band.bpm = [66, 60, 76, 50, 54][k0] * (1 + .32 * Math.max(0, pull - .3) + .3 * surging); const per = 120 / band.bpm; beat += dt / per * alive; if (snd.on && snd.c && BEAT.down) { let e = (T() - BEAT.down) / per - (beat - .25); e -= Math.round(e); if (Math.abs(e) < .5) beat += e * Math.min(1, dt * 4) * alive; }
      wt += dt * alive; const hv = Math.pow(.5 + .5 * Math.cos((beat % 1 - .25) * TAU), 2);
      // letting go
      if (was && !held && phase === 'haul' && !over() && q > .04) { slip = .5; if (k0 < 3) grunt(); } was = held; slip = Math.max(0, slip - dt);
      if (open < 1) { open = Math.min(1, open + dt / 5.6); }
      if (phase === 'haul') {
        const l = lv[k0], base = .062 + .035 * au + .105 * (held ? 1 : 0) + .07 * surging; if (k0 < 4) { q += slip > 0 ? -dt * .10 * slip : dt * base * (k0 === 3 ? 1 : .45 + 1.45 * hv); q = Math.min(1, q); if (second && k0 === 0 && q >= 0 && l.str === '98%') spell(l, '99%', 1);
          if (q >= 1) { phase = 'dive'; q = 0; l.back = null; spell(l, CH[k0][1], 1); l.pulse = clock; mood(l, k0 === 3 ? P_.cheer : P_.groan, 3.2, { spread: 1.1, aux: 1 }); C.soon(.7, () => k0 < 3 ? groan() : 0); if (on()) snd.whoosh(1.4); }
        } else { // two people and a wheelbarrow. He stops for a breather on the way, and he's careful with the last bit
          const h_ = held ? 1 : 0; rest = Math.max(0, rest - dt); if (mx <= STOP && puffed < 1) { if (!puffed) { act(man, P_.wipe, 3.0, { in: .7, out: .6 }); squeak(.5); } puffed = Math.min(1, puffed + dt / (h_ ? 2.4 : 3.9)); } const go_ = rest <= 0 && (puffed <= 0 || puffed >= 1), v = !go_ ? 0 : mx > STOP ? (.62 + .30 * au + .95 * h_) * mix(.55, 1, sm(STOP, STOP + .7, mx)) : (.38 + .25 * h_) * mix(.45, 1, sm(EDGE, EDGE + .4, mx));
          duo.v = v ? 1 : 0; if (tip <= 0) { mx = Math.max(EDGE, mx - dt * v); if (v && (sqk += dt * Math.max(.4, v)) > .82) { sqk = 0; squeak(); } if (mx <= EDGE) tip = .001; } else { tip += dt; if (tip > 3.55 && te <= 0) { te = .001; phase = 'end'; splash(); } } q = cl((8 - mx) / (8 - EDGE)); }
      } else if (phase === 'dive') { q = Math.min(1, q + dt / DIVE); const nx = lv[k0 + 1]; if (q > .62 && !nx.up) { nx.up = true; nx.slots.forEach((o, i) => { if (o.g >= 0) o.y = -1.15 - .12 * i; }); if (on()) snd.hiss(T(), 1.8, .06, 300, 'lowpass', 1, 1.4, 1800); } if (q >= 1) { phase = 'haul'; q = 0; k0++; arrive(k0); } }
      if (tip > .5) tip += phase === 'end' ? dt : 0;
      if (te > 0) finish(dt); else if (phase !== 'still') Z = (phase === 'dive' ? k0 + HAUL + (1 - HAUL) * (e => e * e * e * (e * (e * 6 - 15) + 10))(q) : k0 === 4 ? 4 + .50 * sm(0, 1, q * 1.3) : k0 + HAUL * cl(q)) - .62 * (1 - sm(0, 1, open)); else { k0 = cl(Math.floor(Z + 1e-6), 0, LEVELS - 1); hush = 0; }
      if (te <= 0) for (const l of lv) { const h = l.k < k0 ? 1 : l.k > k0 ? null : phase === 'haul' ? q : phase === 'dive' ? 1 : q; const g0 = l.k === 4 ? 2 : GAP0, g1 = l.k === 4 ? 2 : GAP1; if (h === null) { const u = phase === 'dive' && l.k === k0 + 1 ? sm(.52, 1, q) : 0; l.gap = mix(FULL, g0, u); l.go = 0; } else { l.gap = mix(g0, g1, h); l.go = g0 - l.gap; } if (l.jolt > 0 && clock - l.jolt < 1) { } }
      for (const l of lv) { roll(l, dt); if (l.back && clock > l.back.t) { const s_ = l.back.s; l.back = null; if (!over() && l.str !== CH[l.k][1]) spell(l, s_, 1); } const e = clock - l.pulse; l.bar.material.uniforms.uTile.value.y = (l.k === 4 ? .15 : 0) + .8 * Math.exp(-e * 1.6) * sm(0, .12, e) + (te > 0 ? .30 * sm(1.4, 2.4, te) : 0); if (l.k && te <= 0 && l.k > k0 && phase !== 'dive' && l.up !== false) { l.up = false; l.slots?.forEach(o => { o.y = -1.15; }); } }
      // the ring goes round, faster if you ask it to
      if (lock) { const e = clock - lock.t; if (e > 1.9) lock = null; else { let d = lock.i + .99 - spin; d -= 12 * Math.round(d / 12); spin += d * (1 - Math.exp(-dt * 10)); } } else spin += dt * (4.2 + 4 * pull) * alive; uSp.value = spin;
      for (const i of [1, 2]) { const u = uCo[i].value; u.x = lv[i].go; u.y = beat; u.z += dt; u.w = hush > .02 ? u.w + dt : 0; } bump.t += dt; bump.u += dt; uBump.value.set(bump.b, bump.t, bump.e, bump.u);
      if (fly) { fly.t += dt; const e = fly.t; fly.x -= dt * (3.2 + e * 2.6); fly.y += dt * (3.6 * Math.exp(-e * .35) - .3 + 1.1 * Math.sin(e * 2.2)); fly.z -= dt * (2.6 + 1.6 * Math.sin(e * 1.7)); Object.assign(gaze || {}, gaze?.l === lv[0] && !gaze.dog ? { x: fly.x, y: fly.y, z: fly.z } : {}); parasol.visible = true; parasol.position.set(fly.x, fly.y, fly.z); parasol.rotation.set(.5 * Math.sin(e * 2.3) + .2, e * 2.6, .7 * Math.sin(e * 1.9) + .25); if (e > 15) { fly = null; parasol.visible = false; lv[0].shade.carry = CARRY.shade; } } if (gaze) { if (gaze.dog) { gaze.x = gaze.dog.x; gaze.z = gaze.dog.z; } if (clock - gaze.t > gaze.d + 1) gaze = null; }
      // the old man
      { const tl = sm(.35, 1.9, tip) * (1 - sm(4.1, 5.0, tip)), dn = Math.max(sm(0, .12, puffed) * (1 - sm(.86, 1, puffed)), sm(4.8, 5.2, tip)), a = -(.085 * (1 - dn) + .47 * tl), c = Math.cos(a), s = Math.sin(a), W = lv[4].cart; W.position.set(mx - .82 + .82 * c - .24 * s, ROAD + .24 - .82 * s - .24 * c, .12); W.rotation.set(0, PI, a); man.x = mx + 1.02; man.z = .12; man.aux = tl;
        // it slides to the lip, and it thinks about it
        load = tip <= 0 ? 0 : .46 * sm(.9, 2.2, tip) + .10 * sm(2.2, 3.05, tip) + .44 * sm(3.05, 3.75, tip); W.material.uniforms.uLoad.value = load;
        const wp = sm(.02, .25, puffed) * (1 - sm(.80, .98, puffed)); man.yaw = PI + .50 * wp; man.carry = puffed > .04 && puffed < .93 ? CARRY.hanky : 0; man.ck = INK.white; const dx = man.x - wife.x, dz = man.z - wife.z, lk = Math.atan2(-dz, dx) - wife.yaw, at0 = sm(0, 1.2, tip), aw = sm(.12, .42, puffed); wife.aux = aw; wife.hp = mix(.12, mix(-.62, -.34, at0), aw); const wy = Math.atan2(Math.sin(lk), Math.cos(lk)), gy = .10; wife.hy = aw * mix(cl(wy, -1.1, 1.1), gy, at0); if (te <= 0) { man.hy = -.55 * wp; man.hp = .16 * at0; } }
 if (second && dogs.d[4]) { const d = dogs.d[4]; if (!d.trip && tip < .25 && puffed < .5) { d.x = mx; d.z = .12; d.yaw = PI; d.up = .62; d.lie = 0; d.sit = 1; d.out = true; } else { d.up = Math.max(0, (d.up || 0) - dt * 2.4); if (d.out && !d.trip && d.up < .2) { const dx = d.home[0] - d.x, dz = d.home[1] - d.z, r = Math.hypot(dx, dz), v = Math.min(r, dt * 1.15); if (r > .02) { d.x += dx / r * v; d.z += dz / r * v; d.yaw = Math.atan2(-dz, dx); d.run += v / .8; d.sit = Math.max(0, d.sit - dt * 5); } else { d.out = false; d.run = 0; d.sit = 1; d.yaw = d.home[2]; } } } }
      const D = 1200, sw = -.930 + 3.10 * sm(4.03, 4.42, Z), sh_ = Math.hypot(.53, .71); SUN.set(Math.cos(sw) * sh_, mix(.47, .62, sm(4.03, 4.42, Z)), Math.sin(sw) * sh_).normalize(); info.hand.u.uSunny.value.x = mix(.35, 1, sm(4.03, 4.42, Z)); info.hand.u.uSunny.value.z = sm(4.1, 4.45, Z); R.light(0, dir.copy(SUN).multiplyScalar(D), [1, 1, 1], 3.6, 1e6, 0);
    },
    view(cam, dt, t, snap) {
      const s = C.steer || { x: 0, y: 0 }, px = C.I.u.uRes.value.y; pxk = C.I.u.uPx.value; const tall = sm(1.15, .55, cam.aspect), mid = phase === 'dive' ? Math.sin(PI * cl(q * 1.05)) : 0, free = (1 - .72 * mid) * (te > 3 ? .3 : 1), kx = Math.min(1, dt * 2.4);
      sx += (cl(s.x || 0, -1.2, 1.2) - sx) * kx; sy += (cl(s.y || 0, -1, 1) - sy) * kx; if (snap && !dt) sx = sy = 0; sway += dt;
      const cu = sm(7.2, 3.3, mx) * (te > 0 ? 1 - sm(4.4, 7.6, te) : 1) * (k0 === 4 || te > 0 ? 1 : 0), cn = sm(2.5, 1.5, mx);
      const up = cam.aspect < .8, w0 = tall * sm(.09, .19, Z) * (1 - sm(.26, .47, Z)); hang(up); shot(Z, sh); const az = (sh[0] + cu * mix(-34, -19, cn) + sx * 36 * free + tall * turn(Z) * (1 - .45 * mid) + 14 * w0 + (C.calm ? 0 : 1.6 * Math.sin(sway * .19))) * PI / 180, el = Math.max(3.4, mix(sh[1], 7, tilt) + 7 * w0 - sy * (sy > 0 ? 8 : 16) * free) * PI / 180, D = DIST * sh[2] * (1 + .85 * w0) * (1 + .10 * tall + .22 * tall * sm(4.1, 4.5, Z)) * (1 + .1 * Math.abs(sx) * free);
      let az_ = az, el_ = el, D_ = D; const pk_ = [0, 0, 0]; if (up && cu > 0) { // a phone's narrow, so it stands lower and nearer, and goes to them when it's done
        const e = Math.pow(S, Z - 4), g = sm(2.4, 1.3, mx), h = sm(.9, 3.2, te), P = [[-22, 4.5, ((mx + 1.02 - SEAT[0]) * .9 + 1.36) / .51, mix(SEAT[0], mx + 1.02, .54), .98, -.45], [-38, 4.5, 4.1, 1.30 + .95 * (mx - EDGE), .98, .1], [-28, 4, 2.76, 2.44, .97, 0]], at_ = i => mix(mix(P[0][i], P[1][i], g), P[2][i], h); az_ = mix(az, (at_(0) + sx * 30 * free + (C.calm ? 0 : 1.6 * Math.sin(sway * .19))) * PI / 180, cu); el_ = mix(el, Math.max(1.5, at_(1) - sy * (sy > 0 ? 4 : 16) * free) * PI / 180, cu); D_ = D * Math.pow(at_(2) * e / D, cu); for (let i = 0; i < 3; i++) pk_[i] = (at_(3 + i) - (i === 1 ? .014 : 0)) * e; }
      eye.set(Math.sin(az_) * Math.cos(el_), Math.sin(el_), Math.cos(az_) * Math.cos(el_)).multiplyScalar(D_); look.set(sh[3] * (1 - .3 * tall) + sx * 9 * free + 9 * tall * sm(3.5, 4, Z), sh[4] - tall * 1, -9 * tall * (1 - mid) * sm(-.3, .05, Z) * (Z > 3.6 ? sm(4.2, 3.6, Z) : 1)); if (up && cu > 0) look.lerp(W3.fromArray(pk_), cu); else if (cu > 0) { const e = Math.pow(S, Z - 4); eye.multiplyScalar(mix(1, mix(.36, .47, cn) * (1 + (.62 + .36 * cn) * tall), cu)); look.lerp(W3.set(mix(2.92, 1.24 - .08 * tall, cn) * e, (mix(.98, .82, cn) - .014) * e, -.45 * e), cu); } cam.position.copy(eye).add(look);  if (tilt) look.y += D * .19 * tilt; cam.up.set(0, 1, 0); cam.fov = FOV + 12 * tall; cam.near = 1; cam.far = 4200; cam.lookAt(look); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      const el2 = Math.atan2(-cam.getWorldDirection(dir).y, Math.hypot(dir.x, dir.z)), tf = Math.tan(cam.fov * PI / 360); plate.value.x = .5 + .5 * Math.tan(el2) / tf; plate.value.y = Math.max(.28, 1 - plate.value.x); plate.value.z = .68;
      const kf = cl(Math.floor(Z + 1e-6), 0, LEVELS - 1); floor.position.y = -Math.pow(S, Z - kf) * YS; zs.value.x = Math.pow(S, Z - kf); pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(pv); const pk = px / (2 * tf);
      for (const c of [...crowd, SHD]) c.n = 0;
      for (const l of lv) { const s = Math.pow(S, Z - l.k), vis = l.k >= kf - 1 && l.k <= kf + 1 && s < 4e3 && s > .0098; l.g.visible = vis; if (!vis) continue; l.g.scale.setScalar(s); l.g.position.y = -s * YS; l.g.updateMatrixWorld(true);
        const j = clock - l.jolt, jx = j < 1.2 ? .5 * Math.exp(-j * 4) * Math.sin(j * 16) : 0, face = -l.gap + jx; l.uB.value.set(face, l.end, ROAD, l.sc); l.near.uRoomT.value.x = s; l.uW.value.set((face - .3) * s, l.end * s, BW * l.sc * s, 4.2 * l.sc * s * mix(1, .34, sm(1.5, 24, s))); l.uUp.value = l.k ? sm(.03, .13, s) : 1; l.uFd.value.x = sm(4, 13, s); if (l.ropeS) l.ropeS.visible = s < 13; l.road.visible = l.k >= kf; const slack = l.k < 4 ? hush : 0, taut = (l.k === k0 ? .35 + .65 * (phase === 'haul' ? pull : .3) : .4) - (j < 1.2 ? .8 * Math.exp(-j * 3) : 0); l.uRp.value.set(face, l.go, taut, slack);
        if (l.k === 4) { duo.on = duo.m.visible = duo.s.visible = s > .4; if (duo.on) { duo.m.material.uniforms.uTile.value.x = s; const p = cam.position, st = duo; st.eye[0] = p.x / s; st.eye[1] = p.y / s + YS; st.eye[2] = p.z / s; duo.go += ((tip <= 0 && te <= 0 && mx > EDGE ? duo.v || 0 : 0) - duo.go) * (1 - Math.exp(-dt * 6)); Object.assign(st, { x: mx, tip, te, puffed, tl: man.aux, clock, cart: l.cart }); duo.last = duo.play(st); } }
        spare(l, s); if (s > .02) muster(l, s, pk); }
      floor.material.uniforms.uRoomU.value.copy(lv[kf].uW.value); if (kf) floor.material.uniforms.uMorph.value.copy(lv[kf - 1].uW.value); else floor.material.uniforms.uMorph.value.set(0, 0, 0, 0);
      for (const c of [...crowd, SHD]) flush(c); hounds(dt, pk);
    },
    shadow: () => ({ at: V(-14, 0, -4), fov: 11.5, near: 900, far: 1500 }),
  };
  // ---- a hundred
  function finish(dt) {
    const p = te; te += dt; const hit = x => p < x && te >= x, l4 = lv[4]; hush = sm(1.5, 2.2, te);
    l4.gap = 2 * (1 - sm(.0, 1.6, te)); if (hit(1.5)) { spell(l4, '100%', 1); ding(81, .10); l4.pulse = clock; act(man, P_.stand, 60, { in: 1 }); act(wife, P_.stand, 60, { in: 1.4, t: clock + 1 }); still = .35; }
    if (hit(2.6)) for (const l of lv) if (l.k < 4) { spell(l, '100%'); l.mood = { a: P_.stand, t: -99, d: 1e9, in: .1, out: 1, spread: .1, part: 1 }; for (const p of l.people) p.act = null; l.back = null; if (l.peer) { l.peer.x0 ??= l.peer.x; } }
    const U = 4.6, W = C.calm ? 9 : 6.6; let e = cl((te - U) / W); e = e * e * e * (e * (e * 6 - 15) + 10); const top = .10; Z = mix(4.5, top, e); const E2 = sm(0, 1, (te - U - W - 5.2) / 4); Z -= (top + .46) * E2; tilt = E2;
    for (const l of lv) if (l.k < 4) { l.gap = GAP1 * sm(.18, .52, Z - l.k); l.go = GAP0 - Math.max(0, l.gap); }
    k0 = cl(Math.floor(Z + 1e-6), 0, 4); const F_ = te - U - W;
    if (te > U + W && p <= U + W) { lv[0].mood = { a: P_.stand, t: -99, d: 1e9, in: .1, out: 1, spread: .1, part: 1 }; }
    const at_ = x => p - U - W < x && F_ >= x, d = dogs.d[0]; if (at_(1.3)) barkNow(d, 1); if (at_(2.3)) barkNow(d, 2); if (at_(1.4)) gaze = { l: lv[0], x: d.x, y: ROAD, z: d.z, t: clock, d: 3 }; if (at_(3.0)) C.say("Now what?", '', 3, true); if (at_(3.4)) for (const p of lv[0].people) if (p.a === P_.haul) act(p, P_.sit, 99, { t: clock + 5.5 * Math.pow((p.sd * 13.7) % 1, .6), in: .7, go: lv[0].go }); 
    // and what it was loading
    const r = sm(5.6, 9.6, F_); if (r > 0) { const m = pic.material.uniforms.uPage; if (!m.value) m.value = C.door.pic || C.u.uGlimpse.value; const Dp = 900, a_ = C.cam.aspect, H = Dp * Math.tan(C.cam.fov * PI / 360) * 2 * Math.min(.70, a_ * .92); pic.visible = !!m.value; C.cam.getWorldDirection(dir).setY(0).normalize(); pic.position.set(C.cam.position.x + dir.x * Dp, H * (r * .84 - .53), C.cam.position.z + dir.z * Dp); pic.lookAt(C.cam.position.x, pic.position.y, C.cam.position.z); pic.scale.setScalar(H); if (at_(5.6) && on()) { for (const [i, n] of [45, 57, 64, 69].entries()) snd.tone(440 * Math.pow(2, (n - 69) / 12), T() + i * .3, 5.4 - i * .3, .05, 'triangle', snd.band, 1.6, 1.6); } }
    if (F_ > 11 && !gone && !C.busy()) { const m = pic.material.uniforms.uPage.value; if (m) C.u.uGlimpse.value = m; W3.copy(pic.position).project(C.cam); gone = C.go(null, { x: cl(W3.x * .5 + .5, .1, .9), y: cl(W3.y * .5 + .5, .1, .9), picture: !!m }) !== false; }
  }
}
