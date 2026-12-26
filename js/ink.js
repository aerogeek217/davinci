// The ink engine. Every room is drawn by this one hand: geometry goes into a
// G-buffer (normal, depth, id, light, pigment), then the drawing pass turns that
// into pen lines, hatching, wash, chalk and gold on parchment.
//
// The one rule of this world lives here too: things are on layer 1 (seen) and
// their shadows are cast by other things on layer 2 (never seen).
import * as THREE from './lib/three.module.js';
import { SURF, SURF_DISCARD } from './surfaces.js';

const v2 = (x = 0, y = 0) => new THREE.Vector2(x, y);
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const v4 = (x = 0, y = 0, z = 0, w = 0) => new THREE.Vector4(x, y, z, w);
export const MAXL = 8;

export const U = {
  uTime: { value: 0 }, uBoil: { value: 0 }, uPx: { value: 1 }, uCam: { value: v3() }, uExp: { value: 1.35 },
  uNz: { value: null },
  // lights: number 0 is the key light and the only one that casts shadows
  uLP: { value: Array.from({ length: MAXL }, () => v4()) }, // xyz, reach
  uLC: { value: Array.from({ length: MAXL }, () => v4()) }, // rgb, strength
  uLG: { value: new Array(MAXL).fill(1) }, // how much it glows in the air
  uAmb: { value: 0.08 }, uAmbC: { value: v3(1, 1, 1) },
  uSun: { value: v3(0, 1, 0) }, uSunC: { value: v4(1, 1, 1, 0) }, uSpot: { value: v4() },
  uShOn: { value: 0 }, uShM: { value: new THREE.Matrix4() }, uShT: { value: null }, uSoft: { value: 1 }, uShB: { value: 1 },
  uHSh: { value: null }, uHM: { value: new THREE.Matrix4() }, uHK: { value: 0 }, uGlass: { value: null }, uPage: { value: null }, uWords: { value: null },
  uTwist: { value: v4() }, uHole: { value: v4() }, uHoleK: { value: 0 }, uNave: { value: v4(22, 26, 9, 34) },
  uFlap: { value: v4(0.35, 0, 0, 0) }, uMorph: { value: v4(-99, -98, 0, 0) }, uHero: { value: v3() }, uStretch: { value: v4() },
  uSkin: { value: new Array(12).fill(0) }, uBeat: { value: 0 }, uRoomT: { value: v4() }, uRoomU: { value: v4() },
};

export const NOISE = /* glsl */`
uniform sampler2D uNz;
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(uNz,(i+f+.5)/256.,0.).r;}
float vn3(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);vec2 u=(i.xy+vec2(37.,239.)*i.z)+f.xy;vec2 r=textureLod(uNz,(u+.5)/256.,0.).yx;return mix(r.x,r.y,f.z);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;a*=.5;}return s;}
`;
const LINE = `float line(float d,float w){float a=fwidth(d);return smoothstep(w+a,w,d);}\n`;

// How each universe bends. Light is always worked out in the unbent world.
export const WARP = {
  none: `vec3 warp(vec3 p){return p;} vec3 unwarp(vec3 p){return p;}`,
  // the nave swims like a spine
  nave: `vec4 spine(float z){float d=max(0.,abs(uCam.z-z)-22.);float s=uTwist.w;
    return vec4((sin(d*.0125+s)-sin(s))*d*.055*uTwist.x,(sin(d*.017+s*.8)-sin(s*.8))*9.*uTwist.y,uTwist.z*d*smoothstep(0.,60.,d),0.);}
  vec3 warp(vec3 p){vec4 k=spine(p.z);float c=cos(k.z),s=sin(k.z);vec2 q=p.xy-vec2(0.,24.);q=mat2(c,s,-s,c)*q;return vec3(q+vec2(k.x,24.+k.y),p.z);}
  vec3 unwarp(vec3 p){vec4 k=spine(p.z);float c=cos(k.z),s=sin(k.z);vec2 q=p.xy-vec2(k.x,24.+k.y);q=mat2(c,-s,s,c)*q;return vec3(q+vec2(0.,24.),p.z);}`,
  // space falls into the vanishing point
  hole: `vec3 warp(vec3 p){vec3 d=p-uHole.xyz;float r=length(d),R=uHole.w;float pull=uHoleK*R*R/(r+R*.35);float nr=max(r-pull,R*.10+r*.12);
    float a=uTwist.x*pow(R/(r+R*.2),1.6);float c=cos(a),s=sin(a);vec3 e=d/r*nr;e.xy=mat2(c,s,-s,c)*e.xy;return mix(p,uHole.xyz+e,smoothstep(10.,70.,distance(p,uCam)));}
  vec3 unwarp(vec3 p){return p;}`,
  // the stair corkscrews away above and below
  stair: `vec3 warp(vec3 p){float d=p.y-uCam.y;float k=uTwist.x*d*smoothstep(10.,120.,abs(d));float c=cos(k),s=sin(k);vec2 off=vec2(cos(d*.011+uTwist.w),sin(d*.013+uTwist.w))*d*d*.0011*uTwist.y;p.xz=mat2(c,s,-s,c)*p.xz+off;return p;} vec3 unwarp(vec3 p){return p;}`,
};
const WARPU = `uniform vec4 uTwist,uHole; uniform float uHoleK; uniform vec3 uCam; uniform float uTime;\n`;

// Stained glass: follow the sunlight back to the window it came through.
export const WINDOW = /* glsl */`
uniform sampler2D uGlass; uniform vec4 uNave; uniform vec3 uSun;
vec4 pane(vec3 hit){float bz=uNave.y;float b=floor(hit.z/bz);float z=hit.z-(b+.5)*bz;float side=hit.x<0.?0.:1.;
  float w=uNave.z,y0=5.,top=uNave.w;float yy=(hit.y-y0)/(top-y0);float spr=top-w*1.75;float inside=step(0.,yy)*step(abs(z),w);
  if(hit.y>spr){float R=w*2.05;vec2 c=vec2(abs(z)+(R-w),hit.y-spr);inside*=step(length(c),R);}
  if(inside<.5) return vec4(0.);
  float k=mod(b*3.+side*5.,8.);vec2 uv=vec2((k+.5+z/w*.485*(side<.5?-1.:1.))/8.,yy);return vec4(textureLod(uGlass,uv,0.).rgb,1.);}
vec4 sunThrough(vec3 p){vec3 s=uSun;float t=(sign(s.x)*uNave.x-p.x)/s.x;if(t<0.)return vec4(0.);return pane(p+s*t);}
`;

const VERT = o => /* glsl */`
in vec4 aK; // kind, part, and two spare numbers (thousandths)
uniform float uKind,uId,uPx; uniform vec4 uFlap,uMorph,uStretch,uRoomT,uRoomU; uniform vec3 uHero; uniform float uBeat;
out vec3 vP; out vec3 vO; out vec3 vN; out vec3 vWN; out vec2 vUv; flat out vec4 vK; out float vZ; out float vM;
${NOISE}
${WARPU}
${WARP[o.warp || 'none']}
#ifdef WING
// a wing bends along its whole length, tip last
void wing(inout vec3 p,inout vec3 n,float billow){
  float s=abs(p.x)-1.0;if(p.z>3.45){p.y+=(p.z-3.9)*.16*sin(uFlap.y+.6)*min(1.,uFlap.x*2.);return;}if(s<=0.)return;float sg=sign(p.x);float L=7.;vec2 q=vec2(1.0,.9);p.y-=.9;float th=0.;float ds=s/8.;
  for(int i=0;i<8;i++){float u=(float(i)+.5)*ds/L;th=uFlap.x*(.35+1.1*u)*sin(uFlap.y-u*1.7)+uFlap.z*(1.-1.6*u);q+=ds*vec2(cos(th),sin(th));}
  float y=p.y;float u=s/L;y+=billow*(.10+.34*cos(uFlap.y-u*1.7-.5)*min(1.,uFlap.x*2.))+uFlap.w*u*sg*(p.z+.4)+.03*sin(uTime*13.+p.x*3.+p.z*5.)*billow;
  p=vec3(sg*(q.x-sin(th)*y),q.y+cos(th)*y,p.z);
  float nx=n.x*sg;n=vec3(sg*(nx*cos(th)-n.y*sin(th)),nx*sin(th)+n.y*cos(th),n.z);}
#endif
${o.vhead || ''}
void main(){
  vec3 p=position,n=normal;vec4 k=aK;k.zw*=.001;vO=position;vUv=uv;vK=vec4(k.x+uKind,k.y+uId,k.zw);vM=1.;mat4 M=modelMatrix;
  #ifdef WING
    wing(p,n,k.z);
  #endif
  #ifdef USE_INSTANCING
    M=modelMatrix*instanceMatrix;vec3 t=instanceMatrix[3].xyz;vK.y+=floor(fract(sin(dot(t,vec3(12.98,78.2,37.7)))*4375.5)*97.);
  #endif
  ${o.vobj || ''}
  vec4 w=M*vec4(p,1.);vec3 N=normalize(mat3(M)*n);
  ${o.vworld || ''}
  #ifdef MORPH
    float m=smoothstep(uMorph.x,uMorph.y,uMorph.z>.5?dot(p,vec3(1.,0.,.25)):uMorph.w);vM=m;w.y=mix(uRoomT.w+.03+w.y*.004,w.y,m*m*(3.-2.*m));
  #endif
  #ifdef RIBBON
    vec3 T=N;vec3 e=uCam-w.xyz;vec3 sd=normalize(cross(T,e));float el=length(e);w.xyz+=sd*uv.y*max(k.z*smoothstep(1.,16.,el),el*uRibbon*.0011*min(1.,k.z*20.));N=normalize(e);
  #endif
  #ifdef STRETCH
    // near the hole things grow long
    vec3 sd_=uStretch.xyz;vec3 rel=w.xyz-uHero;w.xyz+=sd_*dot(rel,sd_)*uStretch.w-(rel-sd_*dot(rel,sd_))*min(.55,uStretch.w*.25);
  #endif
  vP=w.xyz;vN=N;w.xyz=warp(w.xyz);vec4 mv=viewMatrix*w;vZ=-mv.z;
  #ifdef BENT
    {vec3 ta=normalize(abs(N.y)>.9?cross(N,vec3(1,0,0)):cross(N,vec3(0,1,0))),tb=cross(N,ta);vec3 c0=w.xyz;N=normalize(cross(warp(vP+ta*.3)-c0,warp(vP+tb*.3)-c0));}
  #endif
  vWN=normalize(mat3(viewMatrix)*N);gl_Position=projectionMatrix*mv;
}`;

const HEAD = o => /* glsl */`
in vec3 vP; in vec3 vO; in vec3 vN; in vec3 vWN; in vec2 vUv; flat in vec4 vK; in float vZ; in float vM;
uniform float uKind,uPx,uBoil,uAmb,uShOn,uBeat,uSelf,uKeyG,uGlow,uExp,uSoft,uShB,uSeeMe,uFoggy; uniform vec2 uTile; uniform vec3 uAmbC,uHero; uniform float uSkin[12];
uniform vec4 uLP[${MAXL}],uLC[${MAXL}],uSunC,uSpot,uRoomT,uRoomU,uMorph; uniform mat4 uShM,uHM; uniform float uHK; uniform highp sampler2DShadow uShT,uHSh; uniform sampler2D uPage,uRelief,uWords;
${NOISE}${LINE}
${WARPU}
${o.sun === 'glass' ? WINDOW : 'uniform vec3 uSun;'}
${o.fhead || ''}
`;

const FRAG = o => /* glsl */`
layout(location=0) out vec4 gA; layout(location=1) out vec4 gB; layout(location=2) out vec4 gC;
${HEAD(o)}
float shadow(vec3 p,vec3 n){
  if(uShOn<.5)return 1.;vec3 l=uLP[0].xyz-p;float d=length(l);p+=n*(.03+d*.0022)*uShB+l/d*.05*uShB;vec4 c=uShM*vec4(p,1.);if(c.w<=0.)return 1.;
  vec3 q=c.xyz/c.w*.5+.5;if(q.x<.002||q.y<.002||q.x>.998||q.y>.998||q.z>1.)return 1.;
  float s=0.;float r=(.8+min(6.,d*.012)*uSoft)*.00065;float a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.28;
  for(int i=0;i<SHN;i++){float f=float(i);vec2 o=vec2(cos(a+f*2.4),sin(a+f*2.4))*sqrt((f+.5)/float(SHN))*r;s+=texture(uShT,vec3(q.xy+o,q.z));}return s/float(SHN);}
// your own shadow gets a map to itself, so it's always sharp, always there, and always wrong
float mine(vec3 p,vec3 n){if(uHK<=0.)return 0.;vec4 c=uHM*vec4(p,1.);if(c.w<=0.)return 0.;vec3 q=c.xyz/c.w*.5+.5;if(q.x<.004||q.y<.004||q.x>.996||q.y>.996||q.z>1.)return 0.;q.z-=.0004;
  float r=.0016;float s=texture(uHSh,q)*2.;s+=texture(uHSh,q+vec3(r,r*.4,0.))+texture(uHSh,q+vec3(-r,-r*.4,0.))+texture(uHSh,q+vec3(-r*.4,r,0.))+texture(uHSh,q+vec3(r*.4,-r,0.));return (1.-s/6.)*uHK;}
// pen strokes: slices through the form, evenly spaced on the page however close you fly
float strokes(float s,float al,float tone,float sp,float seed){
  float g=length(vec2(dFdx(s),dFdy(s)))+1e-6;sp*=uPx;float l=log2(1./(g*sp));float f=floor(l),t=l-f,fr=exp2(f);float x=s*fr;
  float k=al*fr;x+=(vn(vec2(k*.16+seed,s*fr*.13))-.5)*.6+(vn(vec2(k*.31+seed+uBoil*7.3,s*fr*.3+uBoil*3.1))-.5)*.16;
  float r=0.;for(int i=0;i<2;i++){float o=float(i)*.5;float id=floor(x-o+.5);float d=abs(x-o-id)/(fr*g);
    float pr=h11(id*1.7+seed+o*9.);float brk=smoothstep(.06,.24,tone*1.35-.18+.42*(vn(vec2(k*.09+pr*61.,id*3.7+seed))-.30));
    float w=sp*(.06+.40*tone)*(.65+.7*vn(vec2(k*.21+pr*17.,id*1.3)))*(i==0?1.:t);r=max(r,brk*smoothstep(w+.75,w-.55,d)*step(.02,w));}
  return r;}
void main(){
  #ifdef MORPH
  if(uRoomU.y<1.&&uKind<.5){float o_=abs(vO.x)/7.6*.50+(vO.z+2.6)/7.4*.34+.16*vn(vO.xz*2.+vK.y*3.);if(o_>uRoomU.y*1.04)discard;}
  #endif
  int K=int(vK.x+.5);vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 vn_=normalize(vWN);if(!gl_FrontFacing)vn_=-vn_;
  float alb=.86,ink=0.,lineS=1.,emis=0.,spec=0.,hs=1.,sp=5.2,wrapL=.10,trans=0.,chk=1.,lift=0.;vec3 pig=vec3(1.);float pa=0.;vec2 uv=vUv;float idv=vK.y;
  vec3 hp=vO;vec3 hd=normalize(vec3(.72,.62,.43));
  ${o.kinds.map((k, i) => `${i ? 'else ' : ''}if(K==${k}){${SURF[k] || ''}\n}`).join('\n  ')}
  vec3 V=normalize(uCam-vP);vec3 Lc=uAmbC*uAmb*(.75+.25*n.y);vec3 ln=n;if(vM<.999)ln=normalize(mix(vec3(0,1,0),n,vM));
  for(int i=0;i<${o.lights};i++){vec3 l=uLP[i].xyz-vP;float d2=dot(l,l),d=sqrt(d2);l/=d;float nl=max(0.,(dot(ln,l)+wrapL)/(1.+wrapL));float at=uLC[i].w/(1.+d2/(uLP[i].w*uLP[i].w));
    if(i==0){at*=uKeyG;if(uSpot.w>0.)at*=smoothstep(uSpot.w,uSpot.w+.05,dot(-l,uSpot.xyz));if(uSelf<.5)at*=shadow(vP,ln);}
    nl=max(nl,trans*max(0.,-dot(ln,l)));Lc+=uLC[i].rgb*at*nl;if(spec>0.)Lc+=uLC[i].rgb*at*spec*pow(max(0.,dot(reflect(-l,ln),V)),26.)*1.3;}
  ${o.sun === 'glass' ? `{float nl=max(0.,dot(ln,uSun)+.04);vec4 g=sunThrough(vP);vec3 gc=g.rgb*g.a*uSunC.w;Lc+=gc*(nl+(spec>0.?.25:0.)+trans*max(0.,-dot(ln,uSun))*1.5);}` : o.sun ? `{float nl=max(0.,dot(ln,uSun)+.04);Lc+=uSunC.rgb*uSunC.w*max(nl,trans*.6*max(0.,-dot(ln,uSun)));}` : ''}
  float my=uSelf<.5||uSeeMe>.5?mine(vP,ln):0.;Lc*=1.-.88*my;emis*=1.-.85*my;lift*=1.-.8*my;
  float mx=max(Lc.r,max(Lc.g,Lc.b))+1e-4;vec3 hue=Lc/mx;float L=(1.-exp(-mx*uExp))*alb+emis+lift;
  if(HERO>1.)L=max(L,.13+.30*alb*max(0.,dot(ln,normalize(V*.7+vec3(0.,.7,0.)))));
  float T=clamp(1.-L,0.,1.);float ink2=0.;
  if(hs>0.){float tt=smoothstep(.36,.94,T)*hs;vec3 ax=normalize(cross(hd,vec3(.2,.1,.97)));float s=dot(hp,hd);
    ink2=strokes(s,dot(hp,ax),tt,sp,idv*.7)*smoothstep(.02,.12,tt);
    #ifdef CROSS
    vec3 h2=normalize(vec3(-.52,.7,.5));float t2=smoothstep(.66,.95,T)*hs;if(t2>.01)ink2=max(ink2,strokes(dot(hp,h2),dot(hp,normalize(cross(h2,vec3(.1,.2,.9)))),t2*.7,sp*1.25,idv+4.)*.9);
    #endif
  }
  float chalk=0.;if(hs>0.&&chk>0.){float hi=smoothstep(.88,1.12,L);if(hi>.01)chalk=strokes(dot(hp,hd)+.37,dot(hp,vec3(.4,-.3,.7)),hi*.7,sp*1.5,idv+11.)*.7*chk;}
  if(vM<.999){L=mix(min(1.,mx*1.1)*.94,L,vM);chalk*=vM;pa*=vM;ink=max(ink,0.);}
  chalk=max(chalk,-ink);float I=clamp(max(ink,ink2),0.,1.);vec3 P=mix(vec3(1.),pig,pa)*mix(vec3(1.),hue,${o.sun === 'glass' ? '.95' : '.62'});float pm=max(P.r,max(P.g,P.b));
  gA=vec4(vn_.xy*.5+.5,vZ,fract(idv*.6180339+float(K)*.137)*.98+.01+HERO);
  gB=vec4(.5+.5*I-.5*chalk*(1.-I),clamp(L*.5,0.,1.),lineS,clamp(emis*.4,0.,1.));
  gC=vec4(P/max(pm,1e-3),uFoggy);
  #ifdef DOOR
  gA=vec4(.5,.5,vZ,4.5);gB=vec4(.5,0.,1.,0.);gC=vec4(1.,1.,1.,.5);
  #endif
}`;
const FRAG_SH = o => /* glsl */`layout(location=0) out vec4 o_;${HEAD(o)}
void main(){int K=int(vK.x+.5);vec2 uv=vUv;${o.kinds.filter(k => SURF_DISCARD[k]).map(k => `if(K==${k}){${SURF_DISCARD[k]}}`).join('')} o_=vec4(1.);}`;

export const quality = { shadowTaps: 9, cross: true };
let nextId = 3;
export function ink(opts = {}) {
  const kinds = opts.kind ? [opts.kind] : [...new Set(opts.kinds || [0])].sort((a, b) => a - b), r = opts.room || {};
  const o = { ...opts, kinds, lights: Math.max(1, r.lights || 1), warp: r.warp, sun: r.sun };
  const defines = { SHN: quality.shadowTaps, HERO: opts.hero ? '2.' : '0.' }; if (quality.cross) defines.CROSS = 1; if (r.sun === 'glass') defines.GLAZED = 1;
  for (const k of ['WING', 'MORPH', 'RIBBON', 'STRETCH']) if (opts[k]) defines[k] = 1;
  if (r.warp && r.warp !== 'none' && !opts.WING) defines.BENT = 1; if (opts.door) defines.DOOR = 1;
  const uniforms = Object.assign({}, U, {
    uKind: { value: opts.kind || 0 }, uId: { value: opts.id ?? (nextId = (nextId * 1.7 + 5) % 97) }, uSelf: { value: opts.noShadow ? 1 : 0 }, uKeyG: { value: opts.keyGain ?? 1 },
    uTile: { value: v2(...(Array.isArray(opts.tile) ? opts.tile : [opts.tile || 6, opts.tile || 6])) }, uGlow: { value: opts.glow ?? 1 }, uRelief: { value: opts.relief || null }, uRibbon: { value: opts.ribbon ?? 1 }, uFoggy: { value: .5 + .5 * (opts.fog ?? 1) }, uSeeMe: { value: opts.me ?? (opts.WING || opts.RIBBON ? 0 : 1) },
  }, opts.uniforms);
  if (opts.words) uniforms.uWords = { value: opts.words };
  const base = { glslVersion: THREE.GLSL3, side: opts.side ?? THREE.DoubleSide, uniforms };
  const vs = VERT(o).replace('uniform float uKind', (opts.RIBBON ? 'uniform float uRibbon; ' : '') + 'uniform float uKind');
  const m = new THREE.ShaderMaterial({ ...base, defines, vertexShader: vs, fragmentShader: FRAG(o) });
  // the shadow version only knows its outline
  const sd = { ...defines }; delete sd.CROSS; delete sd.GLAZED; delete sd.BENT;
  m.userData.shadow = new THREE.ShaderMaterial({ ...base, defines: sd, vertexShader: VERT({ ...o, warp: 'none' }).replace('uniform float uKind', (opts.RIBBON ? 'uniform float uRibbon; ' : '') + 'uniform float uKind'), fragmentShader: FRAG_SH(o), colorWrite: false });
  return m;
}

const QUAD_V = `out vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;

// Parchment, made once: fibres, laid lines, foxing, tide marks, creases.
const PAPER_F = /* glsl */`layout(location=0) out vec4 o; in vec2 vUv; ${NOISE}${LINE}
void main(){vec2 p=vUv*vec2(1.6,1.);
  float fib=0.;for(int i=0;i<5;i++){float a=float(i)*1.31+.4;mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));vec2 q=r*p;q+=.02*vec2(vn(q*9.),vn(q*9.+5.));fib+=vn(q*vec2(46.,760.))*.2;}
  float laid=.5+.5*sin(vUv.y*2048.*.9+vn(p*7.)*2.);float chain=exp(-pow(abs(fract(vUv.x*17.+vn(p*3.)*.05)-.5)*60.,2.));
  float grain=fib*.62+h21(floor(vUv*vec2(2048.,1280.)))*.10+vn(p*700.)*.15+laid*.07+chain*.05;float cloud=fbm(p*2.3+3.)*.6+fbm(p*7.+1.)*.4;
  float fox=0.;for(int s=0;s<3;s++){float k=9.+float(s)*13.;vec2 g=p*k;vec2 c=floor(g);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){vec2 cc=c+vec2(x,y);vec2 h=h22(cc+float(s)*31.);float pr=h21(cc+float(s)*17.);if(pr>.80){float r=(.06+.26*h21(cc+9.))*(.6+.6*vn(g*3.));float d=length(g-cc-h);fox+=smoothstep(r,r*.15,d)*(.35+.65*h21(cc+2.));}}}
  float tide=0.;for(int i=0;i<4;i++){float f=float(i);vec2 c=vec2(h11(f*3.1+1.)*1.6,h11(f*5.7+2.));float r=.14+.2*h11(f*9.1);float d=length(p-c)-r+.07*(fbm(p*4.+f*5.)-.5);tide+=exp(-pow(d*95.,2.))*.8+smoothstep(.0,-.10,d)*.14;}
  float cr=exp(-abs(vUv.x-.5+.002*(vn(vec2(vUv.y*30.,1.))-.5))*900.)+exp(-abs(vUv.y-.52+.002*(vn(vec2(vUv.x*30.,5.))-.5))*700.)*.7;
  o=vec4(grain,cloud,clamp(fox*.7+tide*.5,0.,1.),clamp(cr,0.,1.));}`;

const RAY = `vec4 h0=uIPV*vec4(U0*2.-1.,-1.,1.),h1=uIPV*vec4(U0*2.-1.,1.,1.);vec3 ro=h0.xyz/h0.w;vec3 rd=normalize(h1.xyz/h1.w-ro);float zf=dot(rd,uFw);`;
// Light in the air, at half size: shafts through the glass, haloes round flames.
const AIR_F = o => /* glsl */`layout(location=0) out vec4 o; in vec2 vUv; uniform highp sampler2D tA; uniform mat4 uIPV,uPV; uniform vec3 uFw; uniform float uAsp,uShaft; uniform vec4 uLP[${MAXL}],uLC[${MAXL}]; uniform float uLG[${MAXL}];
${NOISE}${WARPU}${WARP[o.warp || 'none']}${o.sun === 'glass' ? WINDOW : ''}
void main(){float z=texture(tA,vUv).z;vec2 U0=vUv;${RAY}vec3 s_=vec3(0.);float tm=z<=0.?4000.:z/zf;
  ${o.sun === 'glass' ? `{float jit=fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))));float T=min(tm,235.);const int N=STEPS;float dt=T/float(N);for(int i=0;i<N;i++){float t=(float(i)+jit)*dt;vec3 p=unwarp(ro+rd*t);if(abs(p.x)>uNave.x||p.y<0.)continue;vec4 g=sunThrough(p);if(g.a<.5)continue;
    vec3 s=uSun;vec3 q=p-s*(p.x/s.x);float hs=.62+.76*smoothstep(.25,.75,vn(vec2(q.z*3.1+q.y*.6,q.y*2.3)));float m=.45+1.*vn3(p*.09+vec3(0.,-uTime*.12,uTime*.05));s_+=pow(g.rgb,vec3(1.15))*hs*m*dt*exp(-t*.0055);}s_*=uShaft;}` : ''}
  for(int i=0;i<${o.lights};i++){if(uLG[i]<.01)continue;vec3 lp=warp(uLP[i].xyz);vec3 d=lp-ro;float tc=clamp(dot(d,rd),0.,tm);float dd=length(ro+rd*tc-lp);float R=uLP[i].w;float gl=uLC[i].w*.20/(1.+dd*dd/(R*R*.030))+uLC[i].w*.055/(1.+dd*dd/(R*R*.6));
    vec4 sp=uPV*vec4(lp,1.);vec2 sv=(vUv-(sp.xy/sp.w*.5+.5))*vec2(uAsp,1.);float an=atan(sv.y,sv.x);float ry=smoothstep(.35,.8,vn(vec2(an*34.+float(i)*7.,length(sv)*5.+uTime*.6)))*.75+.55;ry=mix(ry,.75,smoothstep(.22,.60,length(sv)));s_+=uLC[i].rgb*gl*ry*uLG[i]*step(0.,sp.w);}
  o=vec4(sqrt(1.-exp(-s_*1.25)),1.);}`;

// The drawing pass.
const DRAW_F = (o, h = {}) => /* glsl */`layout(location=0) out vec4 o; in vec2 vUv;
uniform highp sampler2D tA; uniform sampler2D tB,tC,tPaper,tL; uniform vec2 uRes; uniform float uPx,uBoil,uSeed,uAsp,uFog,uWob,uErase,uEdgeFade,uNight,uTime,uPig,uBold,uSkyH,uQuiet,uHat,uAge;uniform vec4 uSkyC,uHs; uniform float uHb,uDoorK; uniform vec4 uDoor; uniform sampler2D uGlimpse; uniform vec4 uPoke[4],uPokeR,uPokeB; uniform float uPokeN,uPokeP; uniform mat4 uIPV; uniform vec3 uFw; uniform vec3 uPal[5]; uniform vec3 uFogC,uSky;
${o.hole ? 'uniform float uHoleR,uHoleZ,uLeaf; uniform vec2 uHoleS;' : ''}
${NOISE}${LINE}
${h.head || ''}
vec4 A(vec2 uv){return texture(tA,uv);}
vec4 Af(vec2 uv){vec4 a=texture(tA,uv);if(a.z<=0.)a.z=6000.;return a;}
float idl(vec4 c,vec4 n){return step(.004,abs(c.w-n.w))*max(step(n.z*1.003,c.z),step(abs(c.z-n.z),c.z*.003)*step(n.w,c.w));}
// x: outlines, drawn just outside whatever is in front, so thin things keep their colour. y: folds and corners
vec2 edge(vec2 uv,float w,float w2){vec4 c=Af(uv);float near=smoothstep(1100.,50.,c.z)*.4+.6;w*=near;w2*=near;vec2 e=w*uPx/uRes;vec4 l=Af(uv-vec2(e.x,0.)),r=Af(uv+vec2(e.x,0.)),u=Af(uv+vec2(0.,e.y)),d=Af(uv-vec2(0.,e.y));
  float m=min(min(l.z,r.z),min(u.z,d.z));vec2 nu=l.z==m?vec2(-e.x,0.):r.z==m?vec2(e.x,0.):u.z==m?vec2(0.,e.y):vec2(0.,-e.y);
  float dz=max(2.*c.z-l.z-r.z,2.*c.z-u.z-d.z)/max(.4,m);float ez=smoothstep(.020,.05,dz);float ei=max(max(idl(c,l),idl(c,r)),max(idl(c,u),idl(c,d)));
  e=w2*uPx/uRes;l=Af(uv-vec2(e.x,0.));r=Af(uv+vec2(e.x,0.));u=Af(uv+vec2(0.,e.y));d=Af(uv-vec2(0.,e.y));float cz=c.z*.03+.02;vec2 nn=max(abs(l.xy-r.xy)*step(abs(l.z-r.z),cz),abs(u.xy-d.xy)*step(abs(u.z-d.z),cz));float en=smoothstep(.17,.36,length(nn))*mix(.25,1.,smoothstep(150.,45.,c.z))*smoothstep(420.,160.,c.z);
  float ks=texture(tB,uv).b,kn=c.z>m*1.003?texture(tB,uv+nu).b:ks;return vec2(max(ez,ei*.92)*kn,en*ks);}
// long pen strokes across an empty sky, always the way a left-handed man would do it
float strokeSky(vec2 p,float s){vec2 q=mat2(.80,-.60,.60,.80)*p;float r=0.;for(int i=0;i<2;i++){float o=float(i)*.5;float y=q.y/(i==0?6.:9.)+(vn(vec2(q.x*.006+o*9.,q.y*.004+s))-.5)*2.6+o;float id=floor(y);float d=abs(fract(y)-.5);float x=q.x*.0035+h11(id*1.3+s)*17.;float on=smoothstep(.50,.62,vn(vec2(x,id*.37+s))*.75+.35*vn(q*.0035+s)-.10+.22*(vUv.y-.4));float w=(.05+.12*vn(vec2(q.x*.02+id*7.,id)))*on;r=max(r,smoothstep(w+.11,w-.05,d)*step(.01,w)*(i==0?1.:.7));}return r;}
// a chiaroscuro woodcut: a few flat blocks of colour, one printed over the next
float blk(float x,float th,float aa){return smoothstep(th-aa,th+aa,x);}
vec3 ramp(float L,vec3 pap,float aa){vec3 r=uPal[0];r=mix(r,uPal[1],blk(L,.085,aa));r=mix(r,uPal[2],blk(L,.25,aa));r=mix(r,uPal[3],blk(L,.50,aa));return mix(r,uPal[4],blk(L,.90,aa));}
void main(){
  vec2 uv0=vUv;
  ${o.hole ? `float zq=texture(tA,vUv).z;bool fr=zq>0.&&zq<uHoleZ;if(!fr){vec2 d=(vUv-uHoleS)*vec2(uAsp,1.);float r=length(d),R=uHoleR;float q=r-R*R*1.15/max(r,1e-4)*smoothstep(R*4.6,R*1.0,r);uv0=uHoleS+d/max(r,1e-4)*q/vec2(uAsp,1.);
    float z2=texture(tA,uv0).z;if(z2>0.&&z2<uHoleZ){vec2 dd=normalize(d)/vec2(uAsp,1.);for(int i=0;i<14;i++){uv0+=dd*.012;z2=texture(tA,uv0).z;if(!(z2>0.&&z2<uHoleZ))break;}}}` : ''}
  vec2 px=vUv*uRes/uPx;vec4 pp=texture(tPaper,vUv*vec2(uAsp/1.6,1.)*.98+.005);
  float sd=uSeed;vec2 bo=vec2(uBoil*5.1,uBoil*2.7);
  vec2 wob=vec2(vn(px*.021+sd)+.35*vn(px*.07+sd+4.+bo),vn(px*.021+sd+40.)+.35*vn(px*.07+sd+44.+bo))-.675;vec2 wb2=vec2(vn(px*.013+sd+90.),vn(px*.013+sd+130.))-.5;
  vec2 u1=uv0+wob*uWob*uPx/uRes;vec2 u2=uv0+(wb2*7.+wob*2.)*uWob*uPx/uRes;
  float pr=vn(px*.013+7.);float lw=mix(1.45,.62,smoothstep(.10,.85,texture(tB,uv0).g*2.));vec2 e1=edge(u1,uBold*(.5+1.1*pr)*lw,.85);vec2 e2=edge(u2,uBold*.45,.5)*smoothstep(.50,.80,vn(px*.010+sd+20.));
  float ln=clamp(e1.x*(.80+.35*pr)+e1.y*(.40+.55*vn(px*.03+sd*2.))+e2.x*.55,0.,1.);
  vec4 b=texture(tB,u1*.35+uv0*.65);vec2 off=((vec2(pp.r,pp.g)-.5)*4.+vec2(1.3,-1.0))*uPx/uRes;vec4 bw=texture(tB,uv0+off);vec4 c=texture(tC,uv0+off*1.6);
  float hatch=max(0.,(b.r-.5)*2.),chalk=max(0.,(.5-b.r)*2.);float L=bw.g*2.;float z=A(uv0).z;
  vec3 lumw=vec3(.35,.5,.15);bool sky=c.a<.01;float fgy=clamp(c.a*2.-1.,0.,1.);if(sky){L=uSky.x*(uSky.y+(1.-uSky.y)*(.5+.5*vUv.y))+uSky.z*(fbm(px*.004+vec2(uTime*.01,0.))-.5);c=vec4(1.);hatch=uSkyH*smoothstep(.0,.9,strokeSky(px,sd));chalk=0.;ln*=1.;bw.a=0.;}
  float gr=(pp.r-.5)*.10+(pp.g-.5)*.10+(vn(px*.035+sd)-.5)*.05;float Lw=L*(1.+gr*1.4)+gr*.28;float aa=clamp(fwidth(L)*.9,.010,.05);
  ${h.tone || ''}
  float kz=z<=0.?0.:(1.-exp(-z*uFog))*fgy;vec3 col=ramp(Lw,uPal[3],aa);
  vec3 pg=c.rgb;float sat=max(pg.r,max(pg.g,pg.b))-min(pg.r,min(pg.g,pg.b));col*=mix(vec3(1.),pg/(dot(pg,lumw)*.75+.25),uPig*(1.-.5*blk(Lw,.90,.02)));
  // things that are really coloured: glass, tiles, robes
  float stp=.30+.28*smoothstep(.06,.22,Lw)+.34*blk(Lw,.42,aa)+.35*blk(Lw,.85,aa);col=mix(col,pg*pg*stp*1.05+col*.12,smoothstep(.50,.95,sat)*.92);
  if(bw.a>.02){float g_=min(1.,bw.a*2.1);g_=mix(g_,.35+.30*blk(g_,.45,.03)+.35*blk(g_,.85,.03),.65);col=mix(col,mix(pg*pg*g_,vec3(1.,.97,.86),smoothstep(1.5,2.2,L)*(1.-sat*.75)),smoothstep(.02,.10,bw.a)*.94);}
  // far things are printed fainter
  float fL=dot(uFogC,lumw);col=mix(col,uFogC,floor(kz*6.+.5+(pp.g-.5)*.5)/6.*.9);ln*=1.-kz*.75;hatch*=1.-kz;chalk*=1.-kz;if(!sky)hatch*=uHat*mix(uQuiet,1.,smoothstep(130.,30.,z));else{vec2 cv=px*.0045+vec2(uTime*.012,0.);float cl=smoothstep(.50,.56,fbm(cv+vec2(0.,vUv.y*1.5)));col=mix(col,mix(uSkyC.rgb*(.92+.12*pp.r),col,cl),uSkyC.w);hatch*=mix(1.,.6+.4*(1.-cl),uSkyC.w);}
  vec3 sf=vec3(0.);{vec2 e=1.4*uPx/uRes;sf=texture(tL,uv0+vec2(e.x,e.y)).rgb+texture(tL,uv0+vec2(-e.x,e.y)).rgb+texture(tL,uv0+vec2(e.x,-e.y)).rgb+texture(tL,uv0-e).rgb;sf*=.25;sf*=sf;}
  {float m_=max(sf.r,max(sf.g,sf.b))+1e-4;float q_=.16*smoothstep(.05,.24,m_)+.20*blk(m_,.27,.02)+.24*blk(m_,.44,.016)+.30*blk(m_,.70,.02);sf*=mix(m_,q_,.72)/m_;}
  col=col*(1.-sf*.55)+sf*(.88+.24*pp.r)*vec3(1.,.95,.84);
  // leave a little bare paper round the machine, the way an engraver would, so the eye never loses it
  if(uHs.w>0.&&A(uv0).w<1.5&&(z<=0.||z>uHs.w-uHb)){vec2 hd=(vUv-uHs.xy)*vec2(uAsp,1.);float hr=length(hd)/uHs.z;if(hr<2.2){vec2 ps=uPx/uRes;float far_=0.,nr=0.;for(int i=0;i<8;i++){float a=float(i)*.7854+.3;vec2 q=vec2(cos(a),sin(a));far_=max(far_,step(1.5,texture(tA,uv0+q*ps*(7.+2.5*pr)).w));far_=max(far_,step(1.5,texture(tA,uv0+q*ps*4.6).w));nr=max(nr,step(1.5,texture(tA,uv0+q*ps*2.3).w));}
    float ease_=smoothstep(2.1,.7,hr);float dk=smoothstep(.16,.05,dot(col,lumw));ln*=1.-max(far_*.9,ease_*.42)*(1.-nr);hatch*=1.-max(far_,ease_*.62)*(1.-nr);chalk*=1.-max(far_,ease_*.5)*(1.-nr);col=mix(col,uPal[3]*mix(vec3(1.),pg,.25)*1.04,max(far_*mix(.78,.16,dk),ease_*.16*(1.-dk)));}}
  // where somebody has put a finger: rings, and a spot of ink
  float wet=0.;if(uPokeN>.5){vec2 U0=uv0;${RAY}bool none=z<=0.;float hero_=A(uv0).w;for(int i=0;i<4;i++){float R=abs(uPokeR[i]),a=uPoke[i].w;vec3 c0=uPoke[i].xyz;float far_=none?distance(c0,ro):z/zf;vec3 rel=ro+rd*far_-c0;float d=length(rel),foot=far_*uPokeP*uPx;float fd=clamp(fwidth(d),foot*.5,foot*4.);if(R<=0.||none!=(uPokeR[i]<0.)||d>R*1.25||hero_>1.5)continue;
    float dw=d+(vn(px*.017+float(i)*9.)-.5)*R*.09,e=1.-exp(-a*1.9);for(int k=0;k<3;k++){float f=float(k),r=R*(e*1.12-.15*f-.02);if(r<=0.)continue;float w=uPx*(1.25-.3*f)*(.55+.9*vn(px*.05+f*7.));ln=max(ln,smoothstep(w+.9,w-.1,abs(dw-r)/fd)*(1.-smoothstep(.45,.98,r/R))*step(.22+.10*f,vn(px*.045+f*3.+float(i)))*(1.-.25*f));}
    if(uPokeB[i]>0.){float s=R*.135*(1.-exp(-a*8.));vec3 g=rel/max(s,1e-3);float q=.42+.85*vn3(g*1.3+float(i)*5.+3.)+.40*vn3(g*3.6+9.);wet=max(wet,smoothstep(1.05,.97,length(g)/max(q*uPokeB[i],.02)));}}}
  ${h.block || ''}
  // pen, then lead white
  float lum=dot(col,lumw);float bite=.86+.26*pp.r;float dark=smoothstep(.115,.055,lum);vec3 inkc=uPal[0]*(.85+.3*pp.r);
  col=mix(col,inkc,clamp(hatch*bite*(1.-dark)*.86,0.,1.));col=mix(col,inkc,clamp(ln*bite*(1.-dark),0.,1.));col=mix(col,mix(uPal[2],uPal[3],uNight)*mix(vec3(1.),pg,.4),clamp(ln*bite*mix(.62,.95,uNight)*dark,0.,1.));if(wet>0.)col=mix(col,inkc*(.8+.5*pp.r),wet*.95);
  col=mix(col,uPal[4]*mix(vec3(1.),pg,.2),clamp(chalk*(.70+.6*pp.r)*.95*(1.-dark*(1.-uNight)),0.,1.));
  // your shadow, standing up: ink at the edge, and the next room inside it
  if(uDoor.w>0.){vec2 ps=uPx/uRes;vec2 g=(vUv-uDoor.xy)*vec2(uAsp,1.)/uDoor.z;if(length(g)<1.25||uDoor.z>.9){vec4 a0=A(u1);float me=step(3.5,a0.w),a=1.,b=0.,c_=0.,dz=9999.;float w1=2.4+1.6*vn(px*.05+uTime*.7),w2=6.5+4.*vn(px*.022-uTime*.9),w3=w2+2.2;
    for(int i=0;i<12;i++){float t=float(i)*.5236+.2;vec2 q=vec2(cos(t),sin(t))*ps;a=min(a,step(3.5,A(u1+q*2.6).w));vec4 n_=A(u1+q*w1);if(n_.w>3.5){b=1.;dz=n_.z;}n_=A(u1+q*w3);if(n_.w>3.5)dz=min(dz,n_.z);c_=max(c_,step(3.5,n_.w));}
    if(me>.5){vec2 gu=clamp(g+.5,.004,.996);vec3 pc=texture(uGlimpse,gu).rgb;float op=smoothstep(.0,.10,uDoorK*1.25-length(g)*.95-.22*(1.-uDoorK)*vn(g*9.+3.));vec3 ik=vec3(.032,.015,.010)+.02*pp.r;col=mix(ik,pc*1.04,op*mix(a,1.,smoothstep(.6,1.2,uDoor.z)));}
    else if((a0.z<=0.||a0.z>dz)&&(a0.w<1.5)){float in2=0.;for(int i=0;i<8;i++){float t=float(i)*.7854;in2=max(in2,step(3.5,A(u1+vec2(cos(t),sin(t))*ps*w2).w));}col=mix(col,uPal[4]*mix(vec3(1.),pg,.1)*1.05,b);float ring=(1.-b)*(c_-in2*c_);col=mix(col,mix(uPal[0],uPal[4],step(dot(col,lumw),.22)),ring*.85);col=mix(col,uPal[4],(1.-b)*in2*.30);}}}
  // it's still paper
  col*=.95+.10*pp.r;col=mix(col,col*vec3(.80,.62,.44),pp.b*.30*uAge);col*=1.-.10*pp.a*uAge;
  ${o.hole ? `if(!fr){vec2 d=(vUv-uHoleS)*vec2(uAsp,1.);float r=length(d),R=uHoleR;float a=atan(d.y,d.x);float w=1.+.006*vn(vec2(a*9.,1.));float k=smoothstep(R*w,R*.965*w,r);col=mix(col,vec3(.012,.006,.004)+.018*pp.r,k);
    float sc=line(abs(fract(r/R*13.-uTime*.25+vn(vec2(a*5.,r*20.))*.5)-.5),.07)*k*.10*smoothstep(.3,1.,r/R);col+=vec3(.8,.6,.35)*sc;float a2=a+uTime*.05;
    float ring=exp(-pow((r/R-1.035)/.020,2.));vec3 gold=mix(vec3(1.,.72,.25),vec3(1.,.96,.78),vn(vec2(a2*40.,3.)));col=mix(col,gold,ring*.95);
    float q=r/R;float leaf=smoothstep(2.05,1.98,q+.02*vn(vec2(a*30.,2.)))*step(1.,q);float ry=smoothstep(.30,.72,vn(vec2(a2*46.,q*1.2-uTime*.3))*.6+vn(vec2(a2*120.,q*2.))*.4);
    float tool=line(abs(fract(a2*7.639)-.5),.03)*.5+line(abs(q-1.30),.008)+line(abs(q-1.36),.008)+line(abs(q-1.90),.010)+line(abs(length(vec2((fract(a2*7.639)-.5)*1.05,(q-1.63)*4.2))-.36),.03);
    vec3 lf=mix(vec3(.62,.36,.10),vec3(1.,.83,.42),ry*.75+.25*pp.r)*(1.25-.28*q);lf=mix(lf,vec3(.24,.11,.03),clamp(tool,0.,1.)*.75);float crk=step(.80,vn(vec2(a*22.,q*9.))*.6+pp.g*.45);lf=mix(lf,vec3(.45,.12,.06),crk*.55);col=mix(col,lf,leaf*uLeaf);
    float hal=exp(-max(0.,q-1.04)*1.15)*step(1.,q)*(.35+.65*smoothstep(.3,.8,vn(vec2(a2*70.,q*3.))));col+=vec3(.95,.62,.24)*hal*.34*min(1.,R*9.);}` : ''}
  // someone has been at it with a piece of bread
  if(uErase>0.&&!(z>0.&&z<11.)){float m=smoothstep(uErase*1.35-.12,uErase*1.35-.30,fbm(px*.006+uSeed)*.8+.35*length(vUv-.5));vec3 rub=mix(uPal[4]*(.93+.1*vn(px*vec2(.05,.35))),uPal[0],clamp(ln*.34+hatch*.05,0.,1.));col=mix(rub,col,m);}
  ${h.last || ''}
  ${h.edge ? h.edge + '\n  o=vec4(clamp(col,0.,1.),1.);return;' : ''}
  vec2 m=min(vUv,1.-vUv)*vec2(uAsp,1.);float ed=min(m.x,m.y)+.030*(fbm(px*.012+3.)-.5)+.012*(vn(px*.09)-.5);float fin=smoothstep(.002,.034,ed+.018*(vn(vec2(px.x*.02+px.y*.35,px.y*.02))-.5));vec3 bare=uPal[3]*(.92+.14*pp.r)*mix(vec3(.80,.68,.52),vec3(1.02),smoothstep(-.01,.03,ed));bare=mix(bare,bare*vec3(.80,.62,.44),pp.b*.4);col=mix(bare,col,mix(1.,fin,uEdgeFade));
  o=vec4(clamp(col,0.,1.),1.);
}`;

// Last: smooth the pen, then whatever is happening to the page itself.
const FINAL_F = /* glsl */`layout(location=0) out vec4 o; in vec2 vUv; uniform sampler2D tD,uGlimpse; uniform vec2 uRes; uniform float uAsp,uTime,uFlip,uFold,uSwirl,uPx; uniform vec4 uBlot; uniform vec3 uBlotS;
${NOISE}
vec2 bend(vec2 uv){
  if(uFlip>.5)uv.x=1.-uv.x;
  vec2 d=(uv-.5)*vec2(uAsp,1.);
  if(uFold>0.){float a=atan(d.y,d.x)+uTime*.13,r=length(d);float n=8.,s=6.28318/n;float f=abs(mod(a,s)-s*.5);vec2 e=r*vec2(cos(f+.35),sin(f+.35))*1.05;vec2 k=e;k=.5-abs(mod(k+.5,1.)-.5);k*=sign(e);d=mix(d,e,uFold);}
  if(uSwirl!=0.){float r=length(d);float a=uSwirl*exp(-r*2.6)/(r+.18);float c=cos(a),s=sin(a);d=mat2(c,s,-s,c)*d;}
  vec2 q=d/vec2(uAsp,1.)+.5;return 1.-abs(1.-abs(q));}
void main(){vec2 uv=bend(vUv);vec2 e=.75/uRes;vec3 c=texture(tD,uv).rgb*.40+(texture(tD,uv+e*vec2(1,.4)).rgb+texture(tD,uv+e*vec2(-.4,1)).rgb+texture(tD,uv-e*vec2(1,.4)).rgb+texture(tD,uv-e*vec2(-.4,1)).rgb)*.15;
  if(uBlot.w>0.){ // the shadow opens, or closes: a pool of ink with a wandering edge
    vec2 p=(vUv-uBlot.xy)*vec2(uAsp,1.);float a=atan(p.y,p.x);float r=length(p);float n=vn(vec2(a*2.2+9.,uBlotS.x))*.5+vn(vec2(a*6.+3.,uBlotS.x+4.))*.28+vn(p*14.+uBlotS.x)*.22;float R=uBlot.z*2.1*(.62+.76*n);
    float fing=smoothstep(.72,.95,vn(vec2(a*13.,uBlotS.x+2.)))*.35*uBlot.z;float m=smoothstep(R+fing+.012,R+fing-.012,r);if(uBlot.w>1.5)m=1.-m;
    vec3 ik=vec3(.030,.014,.008)+.02*vn(vUv*vec2(900.,900.));if(uBlotS.y>0.)ik=texture(uGlimpse,clamp((uv-.5)*vec2(uAsp,1.)/(max(1.,uAsp)*1.02)+.5,.004,.996)).rgb*1.02;float rim=smoothstep(.0,.06,abs(r-R-fing));c=mix(c,ik,m);c=mix(c*vec3(.72,.55,.38),c,mix(1.,rim,1.-m));}
  o=vec4(c,1.);}`;

const rgb = h => v3((h >> 16) / 255, (h >> 8 & 255) / 255, (h & 255) / 255);
// one set of woodblocks per room: line, shadow, middle, light, and the white of the paper
export const PRINTS = { page: [0x2a140a, 0x7a4524, 0xc08c50, 0xecd09a, 0xfff4d8], city: [0x240f12, 0x6b2a22, 0xc06a36, 0xf0bd70, 0xfff2cc], nave: [0x15152a, 0x34406a, 0x7a86a0, 0xd2c8b0, 0xfff6e0], hall: [0x241a0c, 0x6a5426, 0xb39550, 0xe8d296, 0xfff7da], sea: [0x0b1b2a, 0x1f4a62, 0x558f96, 0xacd0c0, 0xfbf8e4], stair: [0x3a0d0a, 0x97321f, 0xd77450, 0xf5c49c, 0xfff3e0], orrery: [0x0f1230, 0x2c3a78, 0x6f7fae, 0xd9c79a, 0xfff3d0], flock: [0x1c211a, 0x46604e, 0x8fa07a, 0xdccf98, 0xfaf1cf], word: [0x1c1512, 0x7d5a4e, 0xc59a86, 0xefdcc0, 0xfffaec] };
export class Ink {
  constructor(renderer, { shadow = 2048, steps = 40 } = {}) {
    this.r = renderer; renderer.autoClear = true; this.steps = steps;
    const nz = new Uint8Array(256 * 256 * 4), g = new Uint8Array(65536); let s = 1234567; for (let i = 0; i < 65536; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; g[i] = s >>> 24; }
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const i = y * 256 + x; nz[i * 4] = g[i]; nz[i * 4 + 1] = g[((y - 239 + 512) % 256) * 256 + ((x - 37 + 256) % 256)]; nz[i * 4 + 2] = g[(i * 7 + 99) & 65535]; nz[i * 4 + 3] = 255; }
    const nt = new THREE.DataTexture(nz, 256, 256); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.minFilter = nt.magFilter = THREE.LinearFilter; nt.needsUpdate = true; U.uNz.value = nt;
    this.cam2 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad);
    this.pass = (f, u, defines = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: QUAD_V, fragmentShader: f, uniforms: u, defines, depthTest: false, depthWrite: false });
    this.paper = new THREE.WebGLRenderTarget(2048, 1280, { depthBuffer: false, minFilter: THREE.LinearFilter, wrapS: THREE.MirroredRepeatWrapping, wrapT: THREE.MirroredRepeatWrapping });
    this.fs(this.pass(PAPER_F, { uNz: U.uNz }), this.paper);
    const dt = new THREE.DepthTexture(shadow, shadow, THREE.UnsignedIntType); dt.compareFunction = THREE.LessEqualCompare; dt.minFilter = dt.magFilter = THREE.LinearFilter;
    this.sh = new THREE.WebGLRenderTarget(shadow, shadow, { depthTexture: dt }); U.uShT.value = dt;
    const ht = new THREE.DepthTexture(shadow >> 1, shadow >> 1, THREE.UnsignedIntType); ht.compareFunction = THREE.LessEqualCompare; ht.minFilter = ht.magFilter = THREE.LinearFilter; this.hs = new THREE.WebGLRenderTarget(shadow >> 1, shadow >> 1, { depthTexture: ht }); U.uHSh.value = ht; this.hc = new THREE.PerspectiveCamera(10, 1, 1, 900); this.hc.layers.set(3); for (const t of [this.sh, this.hs]) { renderer.setRenderTarget(t); renderer.clear(); } renderer.setRenderTarget(null);
    this.g = new THREE.WebGLRenderTarget(4, 4, { count: 3, type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    for (const i of [1, 2]) { this.g.textures[i].type = THREE.UnsignedByteType; this.g.textures[i].minFilter = this.g.textures[i].magFilter = THREE.LinearFilter; }
    this.air = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }); this.d = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
    this.u = Object.assign({}, U, {
      tA: { value: this.g.textures[0] }, tB: { value: this.g.textures[1] }, tC: { value: this.g.textures[2] }, tPaper: { value: this.paper.texture }, tL: { value: this.air.texture }, tD: { value: this.d.texture },
      uRes: { value: v2(4, 4) }, uSeed: { value: 0 }, uIPV: { value: new THREE.Matrix4() }, uPV: { value: new THREE.Matrix4() }, uFw: { value: v3() }, uShaft: { value: 0 }, uFog: { value: 0 }, uFogC: { value: v3(.1, .07, .05) }, uSky: { value: v3(.0, 1, 0) },
      uWob: { value: 1.6 }, uPig: { value: .5 }, uBold: { value: 2.1 }, uSkyH: { value: 0 }, uQuiet: { value: .45 }, uHat: { value: 1 }, uAge: { value: 1 }, uSkyC: { value: new THREE.Vector4(0, 0, 0, 0) }, uPal: { value: Array.from({ length: 5 }, () => v3()) }, uAsp: { value: 1 }, uEdgeFade: { value: 1 }, uErase: { value: 0 }, uNight: { value: 0 }, uHoleR: { value: .1 }, uHoleZ: { value: 120 }, uHoleS: { value: v2(.5, .5) }, uLeaf: { value: .8 },
      uHs: { value: v4(0, 0, 1, 0) }, uHb: { value: 9 }, uDoor: { value: v4(0, 0, 1, 0) }, uPoke: { value: [v4(), v4(), v4(), v4()] }, uPokeR: { value: v4() }, uPokeB: { value: v4() }, uPokeN: { value: 0 }, uPokeP: { value: .001 }, uDoorK: { value: 0 }, uGlimpse: { value: null }, uFlip: { value: 0 }, uFold: { value: 0 }, uSwirl: { value: 0 }, uBlot: { value: v4() }, uBlotS: { value: v3() },
    });
    this.fin = this.pass(FINAL_F, this.u); this.variants = {}; this.shCam = new THREE.PerspectiveCamera(70, 1, 2, 1500); this.shCam.layers.set(0); this.shCam.layers.enable(2);
  }
  print(name) { PRINTS[name].forEach((h, i) => this.u.uPal.value[i].copy(rgb(h))); this.pal = name; }
  passes(room) { const key = `${room.warp}|${room.sun}|${room.lights}|${!!room.hole}|${room.draw?.name || ''}|${room.lens?.id}|${room.hand?.id}`, ln = room.lens, hand = room.draw ? room.draw(NOISE + LINE) : DRAW_F({ hole: room.hole }, room.hand); // a room can bring its own drawing hand: info.draw, a function that returns the shader
    const had = this.variants[key]; if (had) { for (const [m, us] of [[had.lens, ln?.u], [had.draw, ln?.u], [had.draw, room.hand?.u]]) if (m && us) Object.assign(m.uniforms, us); return had; } // back again: it may have brought new settings
    return this.variants[key] ||= { lens: ln && this.pass(ln.f, ln.u), draw: this.pass(ln?.ink ? ln.ink(hand) : hand, ln || room.hand?.u ? Object.assign({}, this.u, ln?.u, room.hand?.u) : this.u),
      air: this.pass(AIR_F({ warp: room.warp, sun: room.sun, lights: Math.max(1, room.lights || 1) }), this.u, { STEPS: this.steps }) }; }
  // what was last drawn at one spot on the page: how far off, and whether it's the machine or its open shadow
  peek(x, y) { const k = this.pk ||= { t: new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }), u: { value: v2() }, b: new Uint8Array(4) }; k.m ||= this.pass(`layout(location=0) out vec4 o; in vec2 vUv; uniform highp sampler2D tA; uniform vec2 uAt; void main(){vec4 a=texture(tA,uAt);float z=clamp(a.z/8000.,0.,.99999);vec3 e=fract(z*vec3(1.,255.,65025.));e-=e.yzz*vec3(1./255.,1./255.,0.);o=vec4(e,a.w>3.5?1.:a.w>1.5?.5:0.);}`, { tA: this.u.tA, uAt: k.u }); k.u.value.set(x, y); this.fs(k.m, k.t); this.r.readRenderTargetPixels(k.t, 0, 0, 1, 1, k.b); this.r.setRenderTarget(null); const b = k.b; return { z: (b[0] / 255 + b[1] / 65025 + b[2] / 16581375) * 8000, hero: b[3] > 60 && b[3] < 190, door: b[3] > 190 }; }
  fs(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.qs, this.cam2); }
  size(w, h, px) { w = Math.max(16, Math.round(w)); h = Math.max(16, Math.round(h)); this.g.setSize(w, h); this.d.setSize(w, h); this.air.setSize(w >> 1, h >> 1); this.u.uRes.value.set(w, h); U.uPx.value = px; this.u.uAsp.value = w / h; }
  // own: { from, at, r } — where the light that draws your shadow stands, and how big you are to it
  render(scene, camera, room, shadow, own = null, target = null) {
    const r = this.r; r.setClearColor(0, 0); camera.updateMatrixWorld(); U.uCam.value.setFromMatrixPosition(camera.matrixWorld);
    const P = this.passes(room);
    this.beat = !this.beat; if (shadow && !(this.lazy && this.beat && this.was === scene)) { this.was = scene;
      const s = this.shCam, p = U.uLP.value[0]; s.fov = shadow.fov; s.position.set(p.x, p.y, p.z); s.near = shadow.near || 2; s.far = shadow.far || 1500; s.up.set(0, 1, 0); if (Math.hypot(s.position.x - shadow.at.x, s.position.z - shadow.at.z) < Math.abs(s.position.y - shadow.at.y) * .05) s.up.set(0, 0, 1);
      s.lookAt(shadow.at); s.updateProjectionMatrix(); s.updateMatrixWorld(); U.uShM.value.multiplyMatrices(s.projectionMatrix, s.matrixWorldInverse);
      const sw = []; scene.traverse(m => { if (m.isMesh && m.material.userData.shadow) { sw.push(m, m.material); m.material = m.material.userData.shadow; } });
      U.uShT.value = null; r.setRenderTarget(this.sh); r.render(scene, s); U.uShT.value = this.sh.depthTexture; for (let i = 0; i < sw.length; i += 2) sw[i].material = sw[i + 1];
    }
    U.uHK.value = 0; if (own) { const s = this.hc, d = Math.max(4, own.from.distanceTo(own.at)); s.fov = Math.min(120, 2 * Math.atan(own.r / d) * 180 / Math.PI); s.near = Math.max(.5, d - own.r * 1.3); s.far = d + 700; s.position.copy(own.from); s.up.set(0, 1, 0); if (Math.hypot(own.from.x - own.at.x, own.from.z - own.at.z) < d * .05) s.up.set(0, 0, 1); s.lookAt(own.at); s.updateProjectionMatrix(); s.updateMatrixWorld(); U.uHM.value.multiplyMatrices(s.projectionMatrix, s.matrixWorldInverse); const m0 = own.mesh.material, a = U.uHSh.value; own.mesh.material = m0.userData.shadow; U.uHSh.value = null; const b = U.uShT.value; U.uShT.value = null; r.setRenderTarget(this.hs); r.render(scene, s); own.mesh.material = m0; U.uHSh.value = a; U.uShT.value = b; U.uHK.value = own.k ?? 1; }
    U.uShOn.value = shadow ? 1 : 0; camera.layers.set(0); camera.layers.enable(1);
    r.setRenderTarget(this.g); r.render(scene, camera);
    this.u.uPV.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); this.u.uIPV.value.copy(this.u.uPV.value).invert(); camera.getWorldDirection(this.u.uFw.value);
    // a room with a `lens` bends what was seen before the pen goes over it (see js/rooms/missing.js)
    let g = this.g; if (P.lens) { g = this.bent ||= Object.assign(this.g.clone(), { depthBuffer: false }); if (g.width !== this.g.width || g.height !== this.g.height) g.setSize(this.g.width, this.g.height); ['gA', 'gB', 'gC'].forEach((k, i) => { room.lens.u[k].value = this.g.textures[i]; }); this.fs(P.lens, g); } ['tA', 'tB', 'tC'].forEach((k, i) => { this.u[k].value = g.textures[i]; });
    this.fs(P.air, this.air); this.fs(P.draw, this.d); this.fs(this.fin, target);
  }
}
