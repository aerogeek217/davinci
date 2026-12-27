// The far end of time. One star is left, about the size of an orange, and you've got it.
// Whatever it shines on is there. Whatever it doesn't isn't, and that goes for shadows too, and for the backs of things.
// So a wall's only a wall while you light it. Everybody else is down to candles, and each of those keeps a small round of the world going.
import * as THREE from '../lib/three.module.js';
import { Build, V, rnd, curve } from '../build.js';
import { at, mat } from '../kit.js';
import { xf } from '../props.js';
import { Figure } from '../roam.js';
import { line as bars, chords, sing } from '../score.js';
export const info = { lights: 1 };
export const print = [0x11142b, 0x3b3f70, 0xc4683c, 0xf4bd78, 0xfaf4e8];
// a tune for one small person and nobody else. It's played on a thumb piano, over a cello that's hardly moving. The very high note's the star
const WALK = bars(`a4 . f#4 d4 . - | e4 . f#4 a4 . - | b4 . a4 f#4 . d4 | e4 . . . . - | a4 . f#4 d4 . a3 | b3 . d4 f#4 . - | g4 . f#4 e4 . c#4 | d4 . . . . -
  | f#4 . g4 a4 . - | d5 . a4 f#4 . - | g4 . b4 e4 . - | a4 . . . . - | b4 . g4 d4 . - | a4 . f#4 b3 . - | e4 . g4 c#4 . - | d4 . . . . -`, 6);
const DARK = chords('d2 a2 | d2 f#2 | b1 f#2 | a1 e2 | d2 a2 | g1 d2 | a1 g2 | d2 a2 | d2 a2 | b1 f#2 | e2 b2 | a1 e2 | g1 d2 | b1 f#2 | a1 e2 | d2 a2');
export const band = { bpm: 46, level: 3.3, beats: 6, wet: .9, cut: 6400, cast: { pluck: 'kalimba', hand: 'kalimba', organ: 'cello' }, players: ['cello', 'contra', 'violin', 'harp'], scale: [57, 59, 62, 64, 66, 69, 71, 74, 76, 78, 81],
  tune(S, t, e, bar, s) { const n = bar % 40, b = n % 16, c = DARK[b], o = { attack: .9, release: 1.2 }; if (e === 0) { S.play('cello', c[1] < 36 ? c[1] + 12 : c[1], t, s * 6, .15, o); S.play('contra', c[0] < 33 ? c[0] + 12 : c[0], t, s * 6, .14, o); }
    if (n < 32 && (n > 0 || e > 2)) sing(S, 'kalimba', WALK, b, e, t, s, n < 16 ? .46 : .38, { ring: 1 }); if (n > 15 && n < 32 && e % 3 === 0) S.play('harp', c[e ? 1 : 0] + 12 * (e ? 2 : 1), t + .02, undefined, .16);
    if (e === 0 && n % 4 === 2) S.play('violin', n % 8 === 2 ? 86 : 81, t, s * 15, .045, { attack: 3, release: 4, vib: 6 }); } };
export const says = [["This is the last star. Try not to drop it."], ["Same star. It's a bit smaller."]];
const TAU = Math.PI * 2, PI = Math.PI, E = (x, y, z) => new THREE.Euler(x, y, z), mix = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => x < a ? a : x > b ? b : x, near_ = a => Math.atan2(Math.sin(a), Math.cos(a)), sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---- the drawing
// uRoomT: x how far the light reaches, y how far the new night has got, z how dark the line is, w 1 when everything is there at once
// uRoomU: xy where the star is on the page, zw where the new night starts
// uTwist: x how much the line breathes, y your outline, z 1 when the new night is everywhere, w 1 when you can be seen
// uCa: the candles, and how far each one's light goes. uNC: how many are worth asking about
// uFq: x 1 while the star's having a look round (that's the shadow map), y how far it looks, z how big the map is, w how far off you are from the camera
const NC = 14, TH = 2.5; // the map is everything the star can see, all in one round picture with straight down in the middle. TH is how far up from there it goes
const NOTHING = hit => `
  vec2 pc_=gl_FragCoord.xy/uPx-uRoomU.xy;float r_=length(pc_)+1e-3;vec2 u_=pc_/r_;
  float s0_=(r_+(vn(u_*1.5+vec2(r_*.0042,3.))-.5)*r_*.17+(vn(u_*4.3+vec2(9.,r_*.013))-.5)*(4.+r_*.03))/7.4;
  float g_=length(vec2(dFdx(s0_),dFdy(s0_)))+1e-5;float dl_=abs(fract(s0_+atan(pc_.y,pc_.x)/6.28318)-.5)/g_;
  vec3 rd_=normalize(vP-uCam),ts_=uLP[0].xyz-uCam;float far_=length(vP-uCam),tc_=clamp(dot(ts_,rd_),0.,far_);float dn_=length(rd_*tc_-ts_)/uRoomT.x;
  float wo_=(vn(u_*3.1+r_*.012)-.5)*.14;float N_=smoothstep(1.20,.72,dn_+wo_)${hit ? '*(1.-smoothstep(.985,.90,rg_))' : ''};
  for(int i=0;i<${NC};i++){if(float(i)>=uNC)break;vec3 e_=uCa[i].xyz-uCam;float t_=clamp(dot(e_,rd_),0.,far_);N_=max(N_,smoothstep(1.34,.80,length(rd_*t_-e_)/uCa[i].w+wo_*2.4));}
  float cv_=.075+.05*sin(r_*.012-uTime*.5)*uTwist.x+2.*pow(N_,1.7);float hw_=.5*cv_/g_,sh2_=smoothstep(.90,.97,N_);
  float li_=smoothstep(hw_+.55,hw_-.55,dl_)*mix(.40*uRoomT.z,1.,smoothstep(.02,.25,N_));
  float nL_=mix(1.3,.02,step(dl_,hw_-2.3*uPx));float nI_=mix(li_,-.24*smoothstep(1.,.0,.5/g_-dl_)*(1.-.6*smoothstep(.6,.2,dn_)),sh2_);
  vec3 hu_=mix(vec3(1.),uLC[0].rgb/max(uLC[0].r,1e-3),.62);vec3 nP_=vec3(.955,.965,1.)/hu_;`;
const NEAREST = `float cd_=9.,cr_=1.;vec3 cs_=vec3(0.,1.,0.);for(int i=0;i<${NC};i++){if(float(i)>=uNC)break;vec3 e=uCa[i].xyz-vP;float d=length(e)/uCa[i].w;if(d<cd_){cd_=d;cs_=e;cr_=uCa[i].w;}}`;
const THERE = `{
  vec3 sl_=uLP[0].xyz-vP;float D_=length(sl_);sl_/=D_;float nd_=dot(n,sl_);nd_=max(nd_,-nd_*trans);float q_=vn3(vP*9./clamp(uRoomT.x,18.,60.)+7.)-.5;
  float rg_=D_/uRoomT.x+q_*.12,in_=smoothstep(1.0,.975,rg_),sh_=rg_<1.12&&uRoomT.w<.5?fish(vP,n):1.;
  float ex_=in_*smoothstep(.0,.07,nd_+q_*.12)*smoothstep(.42,.58,sh_),ei_=smoothstep(1.10,.92,rg_)*smoothstep(-.12,.05,nd_+q_*.12)*smoothstep(.35,.6,sh_);
  float cl_=cd_*cr_;vec3 ce_=cs_/max(cl_,1e-3);float cn_=dot(n,ce_);cn_=max(cn_,-cn_*trans);float cq_=cd_+q_*.20,ci_=smoothstep(1.,.96,cq_),cx_=ci_*smoothstep(.0,.07,cn_+q_*.12),cj_=smoothstep(1.08,.92,cq_)*smoothstep(-.12,.05,cn_+q_*.12);
  if(thr){ex_=smoothstep(1.32,1.28,rg_-q_*.12);ei_=ex_;cx_=smoothstep(1.32,1.28,cd_);cj_=cx_;}
  if(uRoomT.w<.5&&!you&&!gnd){if(thr){if(max(ex_,cx_)<.5)discard;}else{if(rg_>1.&&cq_>1.)discard;if(max(ex_,cx_)<.5&&(thru||vZ<uFq.w))discard;}}
  float yi_=you?ink:0.;if(you){ex_=0.;cx_=0.;}ex_=max(ex_,uRoomT.w);ei_=you?0.:max(max(ei_,cj_),uRoomT.w);
  float ca_=3.4/(1.+pow(cl_/(cr_*.52),2.)),cT_=1.-exp(-ca_*max(0.,(cn_+.1)/1.1)*uExp);
  float at_=uLC[0].w/(1.+D_*D_/(uLP[0].w*uLP[0].w));float T_=1.-(1.-exp(-at_*max(0.,(nd_+.1)/1.1)*uExp))*alb;if(cx_>ex_){D_=cl_;sl_=ce_;T_=1.-cT_*alb;}float tt_=smoothstep(.30,.94,T_)*hs*smoothstep(1.1,2.1,sp*uPx);
  ink=max(ink*max(max(in_,ci_),uRoomT.w),strokes(D_,dot(vP,normalize(cross(sl_,vec3(.31,.9,.13)))),tt_,sp,idv*.7)*smoothstep(.02,.12,tt_))*ei_;${NOTHING(1)}
  float a_=max(ex_,cx_),k_=1.-a_;lift=lift*a_+alb*cT_*cx_*(1.-.85*ex_)+nL_*k_;alb*=ex_;emis*=a_;spec*=ex_;if(you)nI_*=.0;ink=max(ink,nI_*k_);if(k_>.5&&ink<=0.)ink=nI_;if(you)ink=yi_;pig=mix(mix(vec3(1.),pig,pa),nP_,k_);pa=1.;lineS*=max(a_,you?max(.8*in_,uTwist.y):.16*in_)*(thr?.7:1.);hs=0.;}`;
// a small box of paints. Red is for the thread, and for hardly anything else
const COL = [[1, .97, .90, .97], [1, .90, .70, .90], [1, .10, .07, .80], [1, .70, .26, .80], [.34, .46, .86, .66], [.55, .50, .62, .16], [.90, .60, .34, .62], [.52, .66, .40, .60], [1, .66, .56, .88], [.80, .82, .90, .62], [1, .78, .34, .82], [.70, .16, .14, .42], [1, .84, .70, .92], [.30, .36, .62, .30], [.72, .46, .28, .55], [.75, .86, .90, .84]];
const SOLID = `${NEAREST}if(uRoomT.y>0.&&uTwist.z<.5){vec2 g0=gl_FragCoord.xy/uPx-uRoomU.zw;float rg=length(g0);if(texture(uWords,gl_FragCoord.xy/uTile).b<.5||rg*(.86+.28*vn(g0/max(rg,1.)*2.+3.))>uRoomT.y-6.)discard;}bool you=false,thr=false,thru=false,gnd=false;trans=0.;sp=5.2;int M_=int(vK.z),C_=int(fract(vK.z)*16.);vec4 ct_=vec4[16](${COL.map(c => `vec4(${c.map(x => x.toFixed(3)).join()})`).join()})[C_];pig=ct_.rgb;alb=ct_.a;pa=.92;float nr_=smoothstep(260.,60.,vZ);if(M_==0&&C_==7){lineS*=.15;alb=.9;pig=vec3(.80,.92,.45);hs=.4;}
  if(M_==15){you=uTwist.w<.5;if(C_==2)ink=line(abs(fract(uv.x*26.)-.5),.10)*.75*step(uv.y,9.);else if(C_==4)ink=line(abs(fract(uv.y*3.)-.5),.09)*.7;else if(C_==5)ink=1.;else if(C_==3)ink=max(line(abs(uv.x-.75),.0022)*step(.05,uv.y),line(abs(uv.y-.055),.004)*step(.35,fract(uv.x*60.)))*.85;}
  else if(M_==22){thr=true;emis=1.15;hs=0.;ink=line(abs(fract(uv.x*1.6+uv.y)-.5),.09)*.5*smoothstep(150.,60.,vZ);}
  else if(M_==1){float g=vn(vec2(uv.x*.6,uv.y*9.+vn(vec2(uv.x*.4,3.))*2.+vK.y));ink=line(abs(fract(g*5.)-.5),.05)*.55*smoothstep(.35,.6,vn(vec2(uv.x*1.3,uv.y*5.)))*nr_;alb*=1.12-.24*g;}
  else if(M_==2){trans=.35;alb*=.92+.14*vn(vP.xy*.6);}
  else if(M_==3){trans=.35;vec2 g=step(.5,fract(uv));float k=g.x+g.y;alb=mix(.97,.62,k*.5);pig=mix(vec3(1.,.97,.9),ct_.rgb,k*.5);ink=k>1.5?.25*step(.5,fract((uv.x+uv.y)*6.)):0.;}
  else if(M_==4){trans=.35;float k=step(.5,fract(uv.y));alb=mix(.96,ct_.a,k);pig=mix(vec3(1.,.97,.9),ct_.rgb,k);}
  else if(M_==5){trans=.15;vec2 q=uv;float x=fract(q.x)-.5;float y=fract(q.y+abs(x)*.9);ink=max(line(abs(y-.5)-.44,.05),line(.5-abs(x),.07))*.55*nr_;alb*=.90+.10*y;}
  else if(M_==7){float r=uv.y*26.;float cl=fract(uv.x*4.);ink=line(abs(fract(r)-.5),.13)*step(.08,cl)*step(cl,.92)*step(.25,vn(vec2(uv.x*60.,floor(r)*7.)))*.7;if(uv.y>.86){ink=line(abs(uv.y-.92),.03)*step(.12,uv.x)*step(uv.x,.88)*step(.2,vn(vec2(uv.x*18.,2.)));}
    vec2 c=(uv-vec2(.60,.10))/vec2(.32,.34);if(c.x>0.&&c.x<1.&&c.y>0.&&c.y<1.){vec2 f=c*9.;float b=step(.68,h21(floor(f)+3.));alb=b>.5?.08:.97;ink=max(line(.5-abs(fract(f.x)-.5),.05),line(.5-abs(fract(f.y)-.5),.05))*.8;}}
  else if(M_==8){float g=vn(vec2(uv.x*1.4,uv.y*13.+vK.y));ink=line(abs(fract(g*4.)-.5),.08)*.6;alb*=1.1-.3*g;}
  else if(M_==9){float g=vn(vec2(uv.x*7.,uv.y*30.));ink=smoothstep(.62,.72,g)*.6;}
  else if(M_==10||M_==26){thru=true;float r=floor(uv.y/1.05);vec2 q=vec2(uv.x/2.5+mod(r,2.)*.5,uv.y/1.05);vec2 f=abs(fract(q)-.5);float jt=max(line(.5-f.x,.030),line(.5-f.y,.07));float h=h21(floor(q));ink=jt*.75;if(C_==11){pig=vec3(.84,.50,.40);alb=.62;}alb*=.80+.34*h;if(h>.93)alb*=.6;if(M_==26&&!gl_FrontFacing){vec2 w=vec2(uv.x,uv.y)/vec2(3.6,4.4);float o=mod(floor(w.y),2.)*.5;vec2 c=fract(vec2(w.x+o,w.y))-.5;c.x*=.82;float a=atan(c.y,c.x),l=length(c);float pt=.20+.07*cos(a*5.+1.57);alb=l<pt?.96:.66;pig=l<.07?vec3(1.,.72,.28):l<pt?vec3(1.,.74,.62):vec3(.50,.62,.86);ink=max(line(abs(l-pt),.012),line(abs(l-.07),.012))*.7;ink=max(ink,line(abs(c.x+.10*sin(c.y*9.)),.010)*step(c.y,-.2)*.7);if(uv.y<4.6){alb=.94;pig=vec3(1.,.93,.80);ink=max(line(abs(uv.y-4.5),.10),line(abs(fract(uv.x/2.4)-.5)-.47,.02))*.7;if(uv.y<1.2){alb=.8;ink=line(abs(uv.y-1.1),.1);}}}}
  else if(M_==11){spec=1.;alb*=.9;}
  else if(M_==25){thru=true;float y=uv.y,x=uv.x;alb=.50;pig=vec3(.78,.20,.16);if(y>.80){pig=vec3(1.,.93,.80);alb=.9;}ink=max(max(line(abs(y-.80),.008),line(abs(y-.34),.006)),max(line(abs(fract(x*2.)-.5)-.49,.004),line(abs(y-.06),.01)))*.8;float gd=line(abs(y-.30),.007)+line(abs(y-.84),.005);if(gd>.5){alb=1.;pig=vec3(1.,.80,.36);ink=0.;}
    vec2 w=vec2((fract(x)-.5)*8.6,(y-.58)*22.);float wi=max(abs(w.x)-3.1,abs(w.y)-3.6);{vec2 e=vec2(max(0.,abs(w.x)-2.3),max(0.,abs(w.y)-2.8));wi=length(e)-.8;}float id=floor(x)+uMorph.x;float h=h11(id*1.37+2.);if(wi<.55){alb=.95;pig=vec3(1.,.82,.42);ink=line(abs(wi-.5),.05);}if(wi<0.){emis=1.1;alb=.3;pig=vec3(1.,.80,.40);ink=line(abs(wi+.08),.07);float cu=step(2.05+.25*sin(w.y*1.3),abs(w.x));if(cu>.5){pig=vec3(.86,.36,.20);emis=.7;ink=line(abs(fract(w.x*2.3)-.5),.1)*.7;}
      // who's on it
      vec2 p=w-vec2((h-.5)*1.4,-1.9);float b=9.;if(h<.86){b=min(length((p-vec2(0.,1.9))*vec2(1.05,.92))-.78,length((p+vec2(0.,1.2))*vec2(.80,.62))-1.5);float k=fract(h*7.31);if(k<.26)b=min(b,max(abs(p.y-2.65)-.16,abs(p.x)-1.25)),b=min(b,max(abs(p.y-3.1)-.5,abs(p.x)-.72));else if(k<.45)b=min(b,length((p-vec2(.5,2.7))*vec2(.9,1.))-.55);else if(k<.60)b=min(length((p-vec2(0.,1.2))*vec2(1.,.8))-.9,min(length((p-vec2(-.7,2.0))*vec2(1.6,.8))-.45,length((p-vec2(.7,2.0))*vec2(1.6,.8))-.45)),b=min(b,length((p-vec2(.75,.95))*vec2(.8,1.3))-.6);else if(k<.74)b=min(b,length((p-vec2(1.1,.4))*vec2(1.1,.92))-.55),b=min(b,max(abs(p.x)-.95,abs(p.y-2.35)-.25));}if(cu<.5&&b<0.){emis=0.;alb=.04;ink=0.;hs=0.;}}}
  else if(M_==27){vec4 tx=texture(uPage,uv);alb=.97-.05*vn(uv*vec2(60.,40.));pig=vec3(1.,.955,.86);ink=smoothstep(.42,.62,1.-tx.r)*.96;if(tx.g>tx.b+.2){pig=vec3(1.,.16,.10);alb=.8;ink=0.;}hs=.5;}
  else if(M_==28){vec2 w=uv;float k=abs(fract(w.x)-.5);alb=.90;pig=vec3(.80,.88,.98);spec=1.2;float ov=length((vec2(fract(w.x)-.5,w.y-.5))*vec2(2.5,2.2));if(ov>.92){pig=vec3(1.,.70,.24);alb=.82;spec=.5;float sc=vn(vec2(w.x*26.,w.y*17.));ink=max(line(abs(ov-.96),.02),line(abs(sc-.5),.04)*.6);}else ink=line(abs(fract((w.x*3.+w.y*2.)*2.)-.5),.012)*.4;}
  else if(M_==12){float cu=smoothstep(.02,.0,abs(uv.x-.5)-.5+.62*pow(max(0.,1.-uv.y),.5)*.0+.0);float k=abs(uv.x-.5)*2.;float dr=smoothstep(.42+.30*sin(uv.y*2.6),.46+.30*sin(uv.y*2.6),k);float fo=vn(vec2(uv.x*42.,uv.y*2.));alb=mix(.07,.93-.25*fo,dr);pig=mix(vec3(.4,.5,.9),vec3(1.,.95,.85),dr);ink=dr*line(abs(fract(uv.x*17.+.3*sin(uv.y*4.))-.5),.05)*.6;spec=1.-dr;}
  else if(M_==13){vec2 q=(uv-.5)*vec2(1.6,2.);float bg=1.;alb=.60-.12*vn(q*6.);pig=vec3(1.,.82,.55);
    for(int i=0;i<2;i++){float s=i==0?-1.:1.;vec2 p=q-vec2(s*.42,.18+.05*s);float hd=length(p*vec2(1.12,.92))-.17;float bo=length((p+vec2(0.,.78))*vec2(1.,.72))-.42;float nk=max(abs(p.x)-.06,abs(p.y+.2)-.14);float b=min(min(hd,bo),nk);if(b<0.){alb=hd<0.?.96:s<0.?.16:.84;if(hd<0.&&(p.y>.05-.35*abs(p.x+s*.05)))alb=.12;}ink=max(ink,line(abs(b),.008));if(hd<0.){vec2 e=vec2(abs(p.x)-.06,p.y+.0);ink=max(ink,step(length(e),.014));ink=max(ink,line(abs(length(p-vec2(0.,-.03))-.06),.007)*step(p.y,-.065));}}
    {vec2 p=q-vec2(-.02,-.42);float hd=length(p*vec2(1.05,.95))-.15;float ht=max(length((p-vec2(0.,.05))*vec2(1.,.86))-.17,-p.y+.03);float bb=length(p-vec2(0.,.27))-.055;float bo=length((p+vec2(0.,.62))*vec2(1.,.72))-.33;float b=min(min(hd,ht),min(bb,bo));if(b<0.){alb=0.;lift=1.3;ink=0.;hs=0.;pig=vec3(1.);}ink=max(ink*step(0.,b),line(abs(b),.008));}
    float ov=length(q*vec2(1.02,.92));if(ov>.86){alb=.95;lift=0.;pig=vec3(1.,.96,.86);ink=line(abs(ov-.9),.008);}}
  else if(M_==14){float a=uv.x,l=uv.y;float up=sin(a*6.28318);float bl=smoothstep(-.05,-.28,up+.10*(vn(vec2(a*20.,l*30.))-.5)-.30*smoothstep(.5,.75,l));hs=mix(.30,1.,bl);alb=mix(.235,1.,bl)-.05*fbm(vec2(a*9.,l*22.));pig=mix(vec3(.70,.80,1.),vec3(1.,.95,.86),bl);pa=.9;
    if(l<.56&&up<-.10){float g=abs(fract(a*58.)-.5);ink=line(g,.09)*smoothstep(.56,.45,l)*smoothstep(.02,.10,l);alb*=.86+.14*smoothstep(.0,.25,g);}
    float sc=vn(vec2(a*90.+l*30.,l*14.));ink=max(ink,line(abs(sc-.5),.012)*.5*(1.-bl)*step(.55,vn(vec2(a*12.,l*18.))));vec2 bq=vec2(a*40.,l*70.),bc=floor(bq);float bh=h21(bc);if(bh>.86&&vn(vec2(a*7.+3.,l*12.))>.56){float bd=length(fract(bq)-.5);alb=mix(alb,.98,step(bd,.34));ink=max(ink,line(abs(bd-.32),.05)*.9);ink=max(ink,line(bd,.10));}
    float mo=abs(a<.25?a+.0:.5-a)-(.012+.030*sin(l*16.));if(l<.27)ink=max(ink,line(abs(mo),.0035));}
  else if(M_==16){vec2 q=uv;vec2 c=floor(q);float x=fract(q.x)-.5;float y=fract(q.y+abs(x)*.95);float j=c.y,i=mod(c.x,12.);float cl=0.;float m=mod(j,26.);
      if(m<1.||(m>=2.&&m<3.&&mod(c.x,2.)<1.)||m==20.)cl=1.;else if(m>=5.&&m<17.){float t=m-5.;float w=t<2.?.6:5.6-(t-2.)*.60+(mod(t,3.)<1.?1.:0.);cl=step(abs(i-6.),t<2.?.6:max(.4,w-.6));}else if(m>=22.&&m<25.)cl=step(abs(mod(c.x,6.)-3.),m-21.5);
      float sn=smoothstep(-1.,1.,j-46.+3.*sin(c.x*.55)+2.*sin(c.x*.21));vec3 A=mix(vec3(.62,.72,1.),vec3(1.,.92,.76),cl);alb=mix(mix(.235,.93,cl),1.,sn);pig=mix(A,vec3(1.,.97,.93),sn);ink=max(line(abs(y-.5)-.43,.05),line(.5-abs(x),.07))*.8*smoothstep(150.,60.,vZ);alb*=.90+.10*smoothstep(.0,.5,y);hs=mix(.30,.55,cl);sp=6.;}
  else if(M_==17){vec2 q=uv;float r=floor(q.y);float x=abs(fract(q.x*.5+mod(r,2.)*.5)-.5);ink=max(line(abs(fract(q.y)-.5)-.40,.08),line(x,.05))*.7;alb*=.8+.4*x;}
  else if(M_==18){float rr=length(uv)+4.5*(vn(uv*.42+float(C_)*3.)-.5)+1.2*(vn(uv*1.9)-.5);if(rr>vK.w*1000.)discard;pig=vec3(1.,.93,.82);
      if(C_==0){vec2 c=floor(uv/3.2);float k=mod(c.x+c.y,2.);alb=mix(.96,.30,k);pig=mix(vec3(1.,.95,.84),vec3(.45,.52,.80),k);vec2 f=abs(fract(uv/3.2)-.5);ink=max(line(.5-f.x,.008),line(.5-f.y,.008))*.7;}
      else if(C_==1){float r=floor(uv.y/4.);vec2 q=vec2(uv.x/6.+mod(r,2.)*.5+.3*h11(r),uv.y/4.);vec2 f=abs(fract(q)-.5);ink=max(line(.5-f.x,.012),line(.5-f.y,.018));alb=.90-.22*h21(floor(q));pig=vec3(.92,.90,1.);}
      else if(C_==7){float g=vn(vec2(uv.x*2.2,uv.y*.9));alb=.88;pig=vec3(.78,.90,.52);ink=smoothstep(.76,.80,vn(uv*vec2(2.6,1.1)))*.5;}
      else {vec2 q=vec2(uv.x*.5,uv.y*.9);float r=length(uv);alb=.86;pig=ct_.rgb;ink=max(line(abs(fract(r*.55)-.5),.06),line(abs(fract(r*.55+.08)-.5),.03))*.6;if(r>vK.w*1000.*.86)alb=.95;}}
  else if(M_==19){if(uv.x<.99&&uv.x>.45+.55*vn(vec2(uv.y*26.,vK.y)))discard;alb=.21;pig=vec3(.60,.68,1.);trans=.2;float w=vn(vec2(uv.y*90.,uv.x*3.));ink=smoothstep(.60,.70,w)*.6*(1.-uv.x);}
  else if(M_==20){emis=1.6;alb=.3;}
  else if(M_==21){float h=uv.y;alb*=.95;ink=smoothstep(.76,.80,vn(uv*vec2(60.,30.)))*.5;}
  else if(M_==23){vec2 q=(vO.xy-vec2(23.7+uMorph.x,19.2))*1.5;float r=length(q),an=atan(q.y,q.x);if(abs(q.x)+1.4*abs(fract(q.y*.31)-.5)>24.)discard;hs=.35;
    // feathers, then the bare skin round the eye, then the eye
    {vec2 g=vec2(r/1.75-.35*abs(fract(an*4.)-.5),an*4.+.5*floor(r/1.75));vec2 f=fract(g)-.5;alb=.62+.20*h21(floor(g));pig=vec3(.62,.70,.95);ink=max(line(abs(f.x-.42+1.1*f.y*f.y),.05),line(f.y,.02)*step(f.x,.2)*.6)*.85;}
    if(r<8.6){alb=.46;pig=vec3(.50,.60,1.);float w=fract(r*1.15+.25*vn(vec2(an*5.,r)));ink=line(abs(w-.5),.07)*step(.30,vn(vec2(an*7.,floor(r*1.15)*3.)))*.8;ink=max(ink,line(abs(r-8.5),.12));}
    float up=mix(-1.2,6.6,uMorph.y)-.05*q.x*q.x,dn=mix(-1.6,-6.6,uMorph.y)+.05*q.x*q.x;if(r<6.6&&q.y<up&&q.y>dn){vec2 p=q-uMorph.zw;float pr=length(p),pa_=atan(p.y,p.x);alb=.92;pig=vec3(1.,.64,.20);hs=0.;ink=max(line(abs(fract(pa_*9.)-.5),.06)*smoothstep(3.1,3.9,pr)*smoothstep(6.4,5.2,pr)*.7,line(abs(pr-4.7),.05)*.6);if(r>6.05){alb=.05;ink=0.;}if(pr<2.75){alb=.03;ink=0.;vec2 z=p-vec2(-.85,1.0);float a_=atan(z.y,z.x);if(length(z)<.40+.42*pow(abs(cos(a_*2.)),7.)){emis=2.2;pig=vec3(1.,.90,.62);}}ink=max(ink,line(min(up-q.y,q.y-dn),.14));}
    else if(r<6.6)ink=max(ink,line(min(abs(up-q.y),abs(q.y-dn)),.10));}
  else if(M_==24){vec2 q=(uv-.5)*vec2(8.,11.5);emis=1.5;alb=.3;float cu=smoothstep(2.2,2.5,abs(q.x)+.25*sin(q.y*.7));pig=mix(pig,vec3(.90,.42,.18),cu);ink=cu*line(abs(fract(q.x*2.1+.2*sin(q.y*.8))-.5),.09)*.7;
    // somebody in a nightcap
    vec2 p=q-vec2(uMorph.x,-1.4);float b=length(p*vec2(1.,.92))-1.15;b=min(b,length(p-vec2(1.05,-.1))-.32);b=min(b,length((p+vec2(0.,4.6))*vec2(.92,.62))-2.1);{vec2 c=p-vec2(0.,.45);float k=clamp(c.y/2.1,0.,1.);b=min(b,max(abs(c.x+k*k*uMorph.y)-1.2*(1.-.82*k),max(-c.y,c.y-2.1)));b=min(b,length(c-vec2(-uMorph.y,2.1))-.38);}if(cu<.5&&b<0.){emis=0.;alb=.05;ink=0.;}hs=0.;}
`;
export const surf = {
  130: SOLID + THERE,
  131: `${NEAREST}bool you=false,thr=false,thru=false,gnd=true;trans=0.;sp=6.;float dr=length(uLP[0].xyz-vP)/uRoomT.x+.05*(vn(vP.xz*9./clamp(uRoomT.x,18.,60.))-.5);dr=min(dr,cd_+.10*(vn(vP.xz*.5)-.5));alb=mix(1.02,.80,smoothstep(.30,.62,dr))*mix(1.,.60,smoothstep(.76,.98,dr));pig=vec3(1.,.93,.82);pa=.5;float pb=vn(vP.xz*vec2(.55,2.1));ink=smoothstep(.86,.89,pb)*.45*smoothstep(260.,90.,vZ)*smoothstep(.25,.45,uPx);
  if(uFs2.w>0.){vec2 g=vP.xz-uFs2.xy;float cx=abs(g.x)/uFs2.z;float ed=uFs2.w*pow(max(0.,1.-cx*cx),.62)*(1.+.16*sin(g.x*.19)+.09*sin(g.x*.47+1.));float cz=7.*sin(g.x*.045);if(cx<1.&&abs(g.y-cz)<ed)discard;}` + THERE,
  132: `${NOTHING(0)}alb=0.;lift=nL_;ink=nI_;pig=nP_;pa=1.;hs=0.;lineS=0.;chk=0.;
  if(uRoomT.y>0.){vec2 sc_=gl_FragCoord.xy/uTile;float mk=uTwist.z>.5?1.:texture(uWords,sc_).b;vec2 e_=1.3*uPx/uTile;float ol=0.;if(uTwist.z<.5){float a0=texture(uWords,sc_+vec2(e_.x,0.)).b+texture(uWords,sc_-vec2(e_.x,0.)).b+texture(uWords,sc_+vec2(0.,e_.y)).b+texture(uWords,sc_-vec2(0.,e_.y)).b;ol=step(.5,a0)*step(a0,3.5);}
    vec2 g0=gl_FragCoord.xy/uPx-uRoomU.zw;float rg=length(g0)*(.86+.28*vn(g0/max(length(g0),1.)*2.+3.));
    if(mk>.5&&rg<uRoomT.y){vec2 p=rd_.xy/max(.05,-rd_.z)*uHoleK;float st=0.;vec3 sc=vec3(1.);float mw=fbm(vec2(p.x*1.3+p.y*.9,p.y*2.6-p.x*1.4)+4.);float bd=exp(-pow((p.y-.18-p.x*.32+.30*(mw-.5))*3.1,2.));
      for(int k=0;k<4;k++){float f=k==0?3.2:k==1?8.:k==2?21.:46.;vec2 q=p*f+float(k)*17.3,c=floor(q);vec2 o=.22+.56*h22(c);float m=h21(c+3.1+float(k));vec2 d=fract(q)-o;float on=step(k==0?.70:k==1?.60:mix(.74,k==2?.42:.30,bd),m);float r=length(d),an=atan(d.y,d.x);float R=(k==0?.13:k==1?.13:.13)*(.45+.55*h21(c+9.))*(1.+.25*sin(uTime*(1.+m*2.)+m*40.));float pt=k<2?1.35+.95*cos(an*(m>.76?8.:4.)):1.6;float aw=fwidth(p.x)*f+1e-5;float s_i=on*smoothstep(R+aw*.5,R-aw*.5,r*pt);
        if(k<2){float rw=.016*(1.-r/(R*2.3));float ry=on*step(0.,rw)*smoothstep(rw+aw*.5,rw-aw*.5,min(abs(d.x),abs(d.y)));s_i=max(s_i,ry);}if(s_i>st){st=s_i;float h=h21(c+5.);sc=k>1?vec3(1.,.95,.84):h<.45?vec3(1.,.95,.82):h<.76?vec3(1.,.80,.42):vec3(.74,.82,1.);}}
      float wv=line(abs(fract(mw*7.)-.5),.03)*smoothstep(.35,.8,bd);lift=.035+.10*step(.62,bd*(.6+.8*mw));ink=-.30*wv-.10*smoothstep(1.,.0,.5/g_-dl_);emis=st*2.6;pig=mix(vec3(.62,.70,1.),sc,step(.02,st));
      float fr=smoothstep(uRoomT.y-14.,uRoomT.y-2.,rg)*(1.-uTwist.z);if(fr>.0){emis=max(emis,fr*2.4);pig=mix(pig,vec3(1.,.78,.38),fr);}}
    else{ink=max(ink,ol*.85*uTwist.y);}}`,
  133: `float f=1.-abs(dot(vn_,vec3(0.,0.,1.)));float b_=vn3(vO*4.+uTime*.25);emis=3.;pig=mix(vec3(1.,.95,.74),vec3(1.,.62,.20),smoothstep(.45,1.,f));pa=1.;hs=0.;lineS=.0;ink=line(abs(fract(b_*4.)-.5),.05)*.25*step(.3,f);`,
  // the way suns used to be drawn: a straight ray, a wavy one, a straight one
  134: `vec2 q=uv*2.-1.;float r=length(q),a=atan(q.y,q.x)+uTime*.05;float s=a/6.28318*18.;float id=floor(s);float od=mod(id,2.);float w=(od>.5?.10*sin(r*26.-uTime*3.):0.);float x=abs(fract(s)-.5+w);float tp=od>.5?.74:1.;float th=(od>.5?.25:.30)*(1.-smoothstep(.30,tp,r));if(r<.30||x>th||r>tp)discard;emis=2.;pig=mix(vec3(1.,.92,.62),vec3(1.,.60,.18),smoothstep(.35,.9,r));pa=1.;hs=0.;lineS=0.;alb=0.;`,
  // what's left when a candle goes out
  135: `vec2 q=vec2((uv.x-.5)*20.,uv.y*30.);float t=uTile.x,y=q.y,top=uTile.y,g=smoothstep(.5,9.,y);float x1=(sin(y*.62-t*1.5)*.85+sin(y*1.45-t*2.3+1.)*.30)*g*(.30+y*.085),x2=x1+smoothstep(4.,13.,y)*(.9+.5*sin(y*.7-t*1.2))*sin(y*.5-t*.9+2.);float fd=smoothstep(top,top-9.,y)*smoothstep(uGlow-.5,uGlow+1.5,y);float w1=(.085-.050*smoothstep(0.,22.,y))*fd,w2=.05*fd;float a=max(step(abs(q.x-x1),w1),step(abs(q.x-x2),w2)*step(5.,y));if(a<.5||fd<.12)discard;alb=0.;lift=1.3;pig=vec3(1.);pa=0.;hs=0.;lineS=0.;chk=0.;ink=.9;`,
  // a candle in a jam jar, from any distance
  136: `vec2 q=uv*2.-1.;q.x*=1.;float r=length(q),a=atan(q.y,q.x)+.13;float s=a/6.28318*10.,x=abs(fract(s)-.5);vec2 f=vec2(q.x*(1.+.25*sin(uTime*7.+vK.y)),q.y+.06);float fl=length(vec2(f.x*2.3,f.y>0.?f.y*.95:f.y*1.7))-.24;float th=.22*(1.-smoothstep(.38,1.,r));if(fl>0.&&(r<.36||x>th))discard;emis=2.3;pig=fl<0.?mix(vec3(1.,.97,.80),vec3(1.,.74,.30),smoothstep(-.20,.0,fl)):vec3(1.,.72,.30);pa=1.;hs=0.;lineS=0.;alb=0.;`,
  // where you've been
  137: `vec2 q=(uv-.5)*vec2(1.25,2.);float b=length((q-vec2(0.,.30))*vec2(1.,.72))-.36;b=min(b,length((q+vec2(0.,.52))*vec2(1.,.95))-.27);if(b>0.||(abs(q.y+.13)<.10)||(b<-.07&&fract(q.y*5.)<.34))discard;alb=0.;lift=.0;pig=vec3(1.);pa=0.;hs=0.;lineS=0.;ink=0.;`,
};
// what the star can't see past. The second half throws away anything that got stretched on its way round the edge of the map
const ROUND_ = `if(uFq.x>.5){vec3 q=vN;float d=length(q)+1e-4,th=acos(clamp(-q.y/d,-1.,1.));vec2 m=q.xz/max(1e-4,length(q.xz))*th/${TH.toFixed(2)};if(th>${(TH + .1).toFixed(2)}||distance(m,gl_FragCoord.xy/uFq.z*2.-1.)>.10)discard;}`;
export const cut = { 130: `int M_=int(vK.z);if(M_==18||M_==19||M_==12)discard;${ROUND_}`, 134: `discard;`, 135: `discard;`, 136: `discard;`, 137: `discard;` };
const EYE = { // goes in every material here
  vhead: `uniform vec4 uFq,uFs;`,
  vworld: `if(uFq.x>.5){vec3 q=w.xyz-uFs.xyz;float d=length(q)+1e-4,th=acos(clamp(-q.y/d,-1.,1.));vec2 h=q.xz/max(1e-4,length(q.xz));N=q;w=vec4(h.x*th/${TH.toFixed(2)},h.y*th/${TH.toFixed(2)},-d/uFq.y,1.);}`,
  fhead: `uniform vec4 uFq,uCa[${NC}],uFs2;uniform float uNC;uniform highp sampler2DShadow uFi;
float fish(vec3 p,vec3 n){vec3 q=p-uLP[0].xyz;float d=length(q);q+=n*(.12+d*.012);float e=length(q),th=acos(clamp(-q.y/e,-1.,1.));if(th>${(TH - .04).toFixed(2)})return 1.;vec2 u=.5+.5*q.xz/max(length(q.xz),1e-4)*th/${TH.toFixed(2)};float z=(e-.10-d*.008)/uFq.y;if(z>=1.)return 1.;
  float a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.28,r=1.2/uFq.z,s=0.;for(int i=0;i<5;i++){float f=float(i);s+=texture(uFi,vec3(u+vec2(cos(a+f*2.4),sin(a+f*2.4))*sqrt((f+.5)/5.)*r,z));}return s/5.;}`,
};

// ---- the things
const SWAY = `if(k.w>0.&&k.z<18.){float a_=k.w;p.z+=a_*(sin(p.x*.31+p.y*.22-uTime*1.5)+.5*sin(p.x*.8-uTime*2.3));p.y+=a_*.12*sin(p.x*.5-uTime*1.9);}`;
class Draw extends Build {
  constructor() { super(); this.kind = 130; }
  m(M, C = 0, fl = 0) { this.kind = 130; this.z = M + (C + .5) / 16; this.w = fl; this.part++; return this; }
  sheet(f, nu, nv, o = {}) { return super.sheet(f, nu, nv, { billow: () => this.z, ...o }); }
  tube(p, r, o) { const n = this.i.length; super.tube(p, r, o); for (let i = n; i < this.i.length; i += 3) { const a = this.i[i]; this.i[i] = this.i[i + 1]; this.i[i + 1] = a; } return this; }
  put(M, f) { const n = this.count; f(this); xf(this, n, M); return this; }
  sway(n0, f) { for (let i = n0; i < this.count; i++) this.k[i * 4 + 3] = f(this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]) * 1000; return this; }
  fuse(n0) { const p = ++this.part; for (let i = n0; i < this.count; i++) this.k[i * 4 + 1] = p; return this; }
  ball(x, y, z, r, s, q = 1) { return this.geo(new THREE.SphereGeometry(r, Math.round(24 * q), Math.round(16 * q)).scale(...(s || [1, 1, 1])), at(x, y, z), 130); }
  ring(M, r, t, n = 40, s = 8) { return this.geo(new THREE.TorusGeometry(r, t, s, n), M, 130); }
}
const J = 7, JZ = -3; // where the thread goes into everything, and where it comes out
const one = f => { const b = new Draw(); f(b); return b.done(); };
const thread = (b, pts, n = 80, w = 0) => { b.m(22, 2, w); b.tube(curve(pts.map(p => Array.isArray(p) ? V(...p) : p), n), .19, { seg: 7 }); };
const patch = (b, x, z, r, C, y = .32) => { const n = b.count; b.m(18, C); b.geo(new THREE.CircleGeometry(r * 1.35, 40).rotateX(-PI / 2), at(x, y, z), 130); for (let i = n; i < b.count; i++) { b.t[i * 2] = b.p[i * 3] - x; b.t[i * 2 + 1] = b.p[i * 3 + 2] - z; b.k[i * 4 + 3] = r; } };

// you. Everything's modelled looking along -z. The last number in m() says which limb it is, and the shader does the walking
const SHO = [1.08, 7.3, 0], HIP = [.62, 4.0];
const KID = `{float l_=floor(k.w+.5);k.w=0.;if(uFq.x>.5&&(l_==5.||l_==3.))p=vec3(0.,6.,0.);
  else if(l_==1.||l_==2.){vec2 a=l_<1.5?uKid[0].xy:uKid[0].zw;float h=smoothstep(2.75,1.95,p.y)*a.y;vec2 q=p.yz-vec2(2.35,0.);mat2 K=mat2(cos(h),-sin(h),sin(h),cos(h));q=K*q;n.yz=K*n.yz;p.yz=q+vec2(2.35,0.);q=p.yz-vec2(${HIP[1].toFixed(1)},0.);mat2 H=mat2(cos(a.x),sin(a.x),-sin(a.x),cos(a.x));q=H*q;n.yz=H*n.yz;p.yz=q+vec2(${HIP[1].toFixed(1)},0.);}
  else if(l_==3.||l_==4.){float s=l_<3.5?1.:-1.;vec3 S=vec3(s*${SHO[0]},${SHO[1]},0.),T=l_<3.5?uKid[1].xyz:uKid[2].xyz,D_=T-S;float d=length(D_),h=sqrt(max(.02,5.6-d*d*.25));vec3 e=normalize(vec3(s*.55,-1.,.55));e=normalize(e-D_*dot(e,D_)/max(d*d,1e-3));vec3 C=(S+T)*.5+e*h*1.5;float t=min(p.y,1.),o=p.y-t;vec3 P=mix(mix(S,C,t),mix(C,T,t),t),G=normalize(mix(C-S,T-C,t)),A=normalize(cross(G,vec3(.1,.2,1.))),B=cross(A,G);p=P+A*p.x*s+B*p.z+G*o;n=normalize(A*n.x*s+B*n.z+G*n.y);}
  else{if(l_==5.){float a=uKid[3].w,c=cos(a),s=sin(a);p.xz=mat2(c,-s,s,c)*p.xz;n.xz=mat2(c,-s,s,c)*n.xz;a=uKid[4].z;c=cos(a);s=sin(a);vec2 q=p.yz-vec2(8.3,0.);p.yz=mat2(c,s,-s,c)*q+vec2(8.3,0.);n.yz=mat2(c,s,-s,c)*n.yz;}
    if(l_==6.){float w=clamp((8.2-p.y)/3.6,0.,1.);p.x+=w*(uKid[3].x+.35*sin(uTime*2.1+p.y*.9)*uKid[3].z);p.z+=w*w*uKid[3].y;p.y+=w*w*uKid[4].w;}
    if(l_==0.){float w=clamp((6.2-p.y)/3.4,0.,1.);p.z+=w*w*uKid[4].x;p.x+=w*w*uKid[4].y;}}}`;
function child(b) {
  const K = 15;
  for (const s of [-1, 1]) { const l = s < 0 ? 1 : 2, x = s * HIP[0]; b.m(K, 13, l); b.lathe([[.50, 1.7], [.52, 2.2], [.56, 3.0], [.6, 4.2]], 18, at(x, 0, 0), 130);
    b.m(K, 7, l); b.lathe([[.0, .12], [.60, .12], [.64, .3], [.60, .7], [.56, 1.1], [.60, 1.75], [.72, 1.86], [.72, 2.02], [.60, 2.06]], 22, at(x, 0, .05), 130); b.m(K, 7, l); { const n = b.count; b.ball(x, .52, -.52, .62, [.98, .82, 1.45], .9); b.fuse(n); } b.m(K, 6, l); b.lathe([[0, 0], [.70, 0], [.72, .16], [.66, .2]], 22, mat(V(x, 0, -.38), E(0, 0, 0), V(.98, 1, 1.72)), 130); }
  // the coat. It was somebody else's first
  { b.m(K, 3); const pr = []; for (let i = 0; i <= 30; i++) { const t = i / 30; pr.push([(2.30 - 1.12 * Math.pow(t, .78)) * (t > .9 ? 1 - Math.pow((t - .9) * 10, 2) * .30 : 1), 2.55 + 5.5 * t]); } b.lathe(pr, 56, new THREE.Matrix4().makeScale(1.03, 1, .84), 130, (a, y) => .15 * Math.sin(a * 7 + 1) * Math.pow(Math.max(0, 1 - (y - 2.5) / 4.6), 1.4) - (y < 6 ? .22 * Math.exp(-Math.pow(near_(a - PI / 2) * 9, 2)) * Math.pow((6 - y) / 3.5, .8) : 0)); }
  b.m(K, 6); b.sheet((u, v) => { const a = PI / 2 + (u - .5) * 1.5, r = 1.52 + .07; return V(Math.cos(a) * r * 1.03, 5.55 + .42 * v, Math.sin(a) * r * .86); }, 14, 2); for (const s of [-1, 1]) { b.m(K, 5); b.ball(s * .72, 5.76, 1.33, .17, [1, 1, .5], .5); }
  for (const s of [-1, 1]) { b.m(K, 6); b.sheet((u, v) => { const a = (s > 0 ? 0 : PI) + (u - .5) * .8 - s * .35, r = 1.78 + .1 * v; return V(Math.cos(a) * r * 1.03, 5.2 - .55 * v, Math.sin(a) * r * .86); }, 6, 2); } for (let i = 0; i < 4; i++) { b.m(K, 5); b.ball(.16, 7.0 - i * 1.05, -(1.10 + .22 * i), .15, [1, 1, .5], .5); }
  // scarf, and the end of the scarf
  b.m(K, 4); { const P = Array.from({ length: 41 }, (_, i) => { const a = i / 40 * TAU * 1.35 + 1.9; return V(Math.cos(a) * (1.02 + .05 * Math.sin(a * 3)), 8.02 + .22 * i / 40 + .10 * Math.sin(a * 2), Math.sin(a) * .98); }); b.tube(P, .40, { seg: 12, flat: 1 }); }
  b.m(K, 4, 6); b.sheet((u, v) => V(-.55 + (u - .5) * (.95 + .2 * v) + .25 * v, 8.05 - 3.5 * v, 1.12 + .62 * Math.pow(v, .7) + .10 * Math.sin(u * 7)), 6, 22); for (let i = 0; i < 6; i++) { b.m(K, 6, 6); b.rod(V(-.86 + i * .22, 4.56, 1.76), V(-.88 + i * .23, 4.05, 1.80), .055, { seg: 4, n: 2 }); }
  // head, hat
  { const n = b.count; b.m(K, 12, 5); b.ball(0, 9.35, -.05, 1.14, [1, 1.04, .98], 1.3); b.fuse(n); for (const s of [-1, 1]) { b.m(K, 12, 5); b.ball(s * 1.12, 9.2, .05, .24, [.6, 1, .8], .6); b.m(K, 5, 5); b.ball(s * .40, 9.22, -1.13, .105, [1, 1.35, .5], .6); } b.m(K, 12, 5); b.ball(0, 8.98, -1.17, .15, [1, .8, .8], .6); }
  b.m(K, 2, 5); b.lathe([[1.16, 9.62], [1.34, 9.70], [1.38, 9.95], [1.34, 10.14], [1.22, 10.2]], 60, mat(V(0, .02, .02), E(.10, 0, 0)), 130, (a) => .03 * Math.sin(a * 26)); b.m(K, 2, 5); b.lathe([[1.22, 10.1], [1.24, 10.45], [1.10, 10.95], [.78, 11.35], [.36, 11.55], [.02, 11.6]], 60, mat(V(0, .02, .02), E(.10, 0, 0)), 130, (a, y, r) => .025 * Math.sin(a * 26) * r); b.m(K, 6, 5); b.geo(new THREE.IcosahedronGeometry(.62, 3), at(0, 11.95, .28), 130); { const n = b.count - new THREE.IcosahedronGeometry(.62, 3).attributes.position.count; for (let i = n; i < b.count; i++) { const o = i * 3, q = 1 + .10 * Math.sin(b.p[o] * 31) * Math.sin(b.p[o + 1] * 29 + 1) * Math.sin(b.p[o + 2] * 27); b.p[o] *= q; b.p[o + 1] = 12 + (b.p[o + 1] - 12) * q; b.p[o + 2] = .28 + (b.p[o + 2] - .28) * q; } }
  // sleeves and mittens. Along the arm is up
  for (const l of [3, 4]) { b.m(K, 3, l); b.lathe([[.66, -.10], [.64, .1], [.56, .5], [.60, .84], [.64, .86], [.64, .96], [.52, .97]], 20, null, 130); b.m(K, 2, l); const n = b.count; b.ball(0, 1.42, 0, .52, [.82, 1.15, .62], .9); b.ball(-.42, 1.2, 0, .24, [.8, 1.3, .8], .6); b.fuse(n); }
}
// a candle in a jam jar
function jar(b) { b.m(0, 15); b.lathe([[0, .1], [1.15, .1], [1.25, .3], [1.25, 1.0]], 28, null, 130); b.m(11, 9); for (const y of [2.7, 3.0]) b.ring(at(0, y, 0).multiply(new THREE.Matrix4().makeRotationX(PI / 2)), 1.12, .09, 28, 6); b.m(11, 9); b.tube(Array.from({ length: 17 }, (_, i) => { const a = i / 16 * PI; return V(Math.cos(a) * 1.15, 3.0 + Math.sin(a) * 2.3, 0); }), .055, { seg: 5 }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.m(0, 15); b.rod(V(Math.cos(a) * 1.24, .9, Math.sin(a) * 1.24), V(Math.cos(a) * 1.15, 2.7, Math.sin(a) * 1.15), .05, { seg: 4, n: 1 }); }
  b.m(0, 0); b.lathe([[0, .2], [.52, .2], [.50, 1.45], [.42, 1.6], [.2, 1.5], [0, 1.5]], 20, null, 130, (a, y) => .05 * Math.sin(a * 3 + y * 4)); b.m(0, 0); b.tube([V(.5, 1.4, .1), V(.58, 1.0, .12), V(.56, .55, .1)], .10, { seg: 6 }); }
// a small bare tree
function tree(b) {
  let k = 0; const lim = 5; b.m(8, 14);
  const grow = (p, d, L, r, n) => { const P = [p.clone()], q = p.clone(), e = d.clone(), id = k++, N = n > 3 ? 8 : 5; for (let i = 0; i < N; i++) { e.x += (rnd(id * 9 + i) - .5) * .46; e.z += (rnd(id * 7 + i * 3 + 1) - .5) * .36; e.y += (rnd(id * 5 + i * 2 + 2) - .40) * .30; e.normalize(); q.addScaledVector(e, L / N); P.push(q.clone()); }
    b.part++; b.tube(P, t => r * (1 - .42 * t) * (n === lim + 1 && t < .2 ? 1.7 - t * 3.5 : 1), { seg: n > 3 ? 12 : n > 1 ? 6 : 4, lump: n > 3 ? .12 : 0, cap: n < 1 }); if (!n) return; const c = n > 4 ? 3 : 2 + (rnd(id + 3) > .5 ? 1 : 0); for (let i = 0; i < c; i++) { const a = rnd(id * 3 + i * 11) * TAU, s = .5 + .5 * rnd(id + i * 5), f = e.clone().add(V(Math.cos(a) * s * 1.35, .10, Math.sin(a) * s * .8)).normalize(); grow(i ? P[N - Math.min(3, i)] : q, f, L * (.62 + .22 * rnd(id + i)), r * (i ? .48 : .60), n - 1); } };
  grow(V(26, -.3, -5), V(.12, 1, 0).normalize(), 11, 1.35, lim + 1);
  // the low branch, where the robin is
  const B = curve([V(26.2, 7.5, -5), V(23, 10.2, -4), V(18.5, 11.3, -3.2), V(14, 11.0, -3), V(10.2, 12.4, -3.4)], 26); b.part++; b.tube(B, t => .66 * (1 - .78 * t), { seg: 10, lump: .12 });
  for (let i = 0; i < 9; i++) { const o = B[8 + i * 2]; grow(o, V(-.7, .55 + .5 * rnd(i), (i % 2 ? .5 : -.5)).normalize(), 3.6 + 2 * rnd(i + 4), .15, 2); }
  patch(b, 25, -5, 13, 7);
  for (let i = 0; i < 70; i++) { const a = rnd(i) * TAU, r = 1.5 + 11 * Math.sqrt(rnd(i + 90)), x = 25 + Math.cos(a) * r, z = -5 + Math.sin(a) * r * .8; b.m(0, 7); for (let j = 0; j < 3; j++) { const s = (rnd(i * 3 + j) - .5) * 1.2; b.tube([V(x + j * .2, 0, z), V(x + j * .2 + s * .3, .8, z), V(x + j * .2 + s, 1.3 + rnd(i + j), z)], t => .07 * (1 - t) + .01, { seg: 3, cap: false }); } }
  const P = [[0, J, JZ], [5, 6.7, -3], [10, 9.3, -2.8], [ROB[0] - 1.55, ROB[1] + 1.95, ROB[2]]]; thread(b, P); // taut to the beak
  thread(b, [[ROB[0] - 1.55, ROB[1] + 1.95, ROB[2]], [ROB[0] - 1.2, ROB[1] + .4, ROB[2] + .5], [ROB[0] + 1, ROB[1] - 2.6, ROB[2] + .9], [21, 6, -2.8], [24.4, 5.4, -3.4], [27.0, 6.0, -3.4], [27.6, 6.6, -5.2], [26, 6.9, -6.6], [24.6, 7.2, -5.4], [25.6, 7.4, -3.5], [28.5, 6.8, -3.2], [38, 5.0, -3], [48, J, JZ]], 140);
}
const ROB = [15.4, 11.55, -2.6];
function robin(b) { // faces -x, stands on 0
  const n = b.count; b.m(9, 14); b.tube(curve([V(2.6, .5, 0), V(1.5, .85, 0), V(.6, 1.15, 0), V(-.2, 1.5, 0), V(-.75, 2.05, 0), V(-1.05, 2.3, 0)], 22), t => [.14, .30, .62, .84, .86, .66, .42, .08][Math.min(7, Math.floor(t * 7.99))] * (1 - (t * 7.99 % 1)) + [.30, .62, .84, .86, .66, .42, .08, .02][Math.min(7, Math.floor(t * 7.99))] * (t * 7.99 % 1), { seg: 18 }); b.ball(-.72, 2.12, 0, .62, null, .8); b.fuse(n);
  const n2 = b.count; b.m(0, 2); b.geo(new THREE.SphereGeometry(.80, 18, 14).scale(.66, 1.0, .86), mat(V(-.52, 1.42, 0), E(0, 0, .35)), 130); b.ball(-.98, 2.0, 0, .46, [.8, .9, 1], .7); b.fuse(n2);
  b.m(0, 5); b.geo(new THREE.ConeGeometry(.13, .5, 8), mat(V(-1.52, 2.06, 0), E(0, 0, PI / 2 + .1)), 130); for (const s of [-1, 1]) { b.ball(-1.02, 2.30, s * .46, .10, null, .5); b.m(0, 5); b.rod(V(.0, .75, s * .28), V(-.12, 0, s * .3), .05, { seg: 5 }); for (const a of [-.4, 0, .4]) b.rod(V(-.12, .02, s * .3), V(-.6 * Math.cos(a), -.05, s * .3 + .5 * Math.sin(a)), .035, { seg: 4 }); }
  for (const s of [-1, 1]) { b.m(9, 14); b.sheet((u, v) => V(-.35 + 2.3 * u, 1.75 - .75 * u - (.75 - .55 * u) * v, s * (.62 + .22 * Math.sin(v * PI) * (1 - u) - .25 * u)), 10, 6); }
}
function chair(b, C = 6) { // stands on the ground facing +x, about 4 wide
  const H = 4.4; for (const z of [-1.8, 1.8]) { b.m(1, C); b.tube(curve([V(-1.7, 0, z), V(-1.6, H, z), V(-2.0, 7, z * 1.02), V(-2.5, 9.6, z * 1.04)], 20), t => .21 + .05 * Math.sin(t * 20), { seg: 8 }); b.m(1, C); b.tube(curve([V(2.0, 0, z * 1.05), V(1.9, H, z)], 12), t => .19 + .07 * Math.sin(t * 14), { seg: 8 }); for (const y of [1.3, 2.4]) { b.m(1, C); b.rod(V(-1.65, y, z), V(1.95, y, z), .12); } } for (const x of [-1.65, 1.95]) { b.m(1, C); b.rod(V(x, 1.8, -1.8), V(x, 1.8, 1.8), .12); }
  b.m(17, 3); b.sheet((u, v) => V(-1.9 + 4.1 * u, H + .12 - .14 * Math.sin(u * PI) * Math.sin(v * PI), (v - .5) * 4.0), 12, 12); for (let i = b.t.length - 169 * 2; i < b.t.length; i += 2) { b.t[i] *= 22; b.t[i + 1] *= 14; } b.m(1, C); b.ring(mat(V(.15, H + .02, 0), E(PI / 2, 0, 0), V(1.02, .98, 1)), 2.05, .17, 4, 6);
  for (let k = 0; k < 4; k++) { const y = 5.6 + k * 1.15, x = -1.68 - .21 * k; b.m(1, C); b.sheet((u, v) => V(x - .28 * Math.sin(u * PI) - .1 * v, y + v * .62 + .18 * Math.sin(u * PI) * v, (u - .5) * 3.8), 14, 3); b.sheet((u, v) => V(x - .14 - .28 * Math.sin(u * PI) - .1 * v, y + v * .62 + .18 * Math.sin(u * PI) * v, (u - .5) * 3.8), 14, 2); }
}
function breakfast(b) {
  const X = 26, Z = -7.5, T = 7.5; patch(b, X, Z, 17, 0);
  for (const x of [-7.6, 7.6]) for (const z of [-3.6, 3.6]) b.m(1, 6).lathe([[.28, 0], [.42, .4], [.30, .9], [.5, 1.6], [.36, 2.2], [.32, 4.0], [.55, 4.6], [.55, 5.0], [.40, 5.2], [.62, 5.4], [.62, 7.2]], 16, at(X + x, 0, Z + z), 130);
  // the cloth, with its corners hanging
  { const n = b.count, w = 8.9, d = 4.9, ov = 2.3; b.m(3, 4); b.sheet((u, v) => { let x = (u - .5) * 2 * (w + ov), z = (v - .5) * 2 * (d + ov), ox = Math.max(0, Math.abs(x) - w), oz = Math.max(0, Math.abs(z) - d), o = Math.hypot(ox, oz), y = T; if (o > 0) { const e = Math.min(o, .3); y = T - Math.max(0, o - .15) - e * .2; const cx = Math.sign(x), cz = Math.sign(z), a = Math.atan2(oz, ox), f = .28 * Math.min(1, o / 1.2) * Math.sin((ox > oz ? z : x) * 2.1 + a * 9), k = .22 + .05 * o + f; x = cx * (Math.min(Math.abs(x), w) + (ox ? k * Math.cos(a) : 0)); z = cz * (Math.min(Math.abs(z), d) + (oz ? k * Math.sin(a) : 0)); } return V(X + x, y + .02, Z + z); }, 96, 60); for (let i = n; i < b.count; i++) { b.t[i * 2] *= 22; b.t[i * 2 + 1] *= 14; } }
  const Y = T + .05;
  b.put(at(X - 6.2, Y, Z - 1.2, .5), b => { b.m(0, 14); b.lathe([[0, 0], [.7, 0], [.8, .1], [1.25, .6], [1.42, 1.15], [1.28, 1.7], [.82, 2.1], [.72, 2.15]], 36, null, 130); b.m(0, 14); b.lathe([[.78, 2.13], [.8, 2.2], [.62, 2.42], [.2, 2.55], [.14, 2.62], [.26, 2.78], [.2, 2.95], [.01, 3.0]], 28, null, 130); b.m(0, 14); b.tube(curve([V(1.15, .9, 0), V(1.75, 1.15, 0), V(2.0, 1.75, 0), V(2.45, 2.15, 0)], 14), t => .34 - .17 * t, { seg: 12 }); b.m(0, 14); b.tube(curve([V(-1.1, 1.85, 0), V(-1.9, 2.0, 0), V(-2.2, 1.35, 0), V(-1.9, .75, 0), V(-1.25, .6, 0)], 20), .16, { seg: 8 }); });
  b.put(at(X - 1.6, Y, Z + 2.9, -.9), b => { b.m(4, 4); b.lathe([[.62, 0], [.66, .06], [.66, 1.5], [.58, 1.5], [.56, .3], [0, .25]], 28, null, 130); for (let i = b.t.length - 29 * 6 * 2; i < b.t.length; i += 2) b.t[i + 1] *= 16; b.m(0, 14); b.lathe([[0, 1.3], [.58, 1.3]], 20, null, 130); b.m(0, 0); b.tube(curve([V(.62, 1.25, 0), V(1.25, 1.2, 0), V(1.3, .55, 0), V(.62, .3, 0)], 16), .11, { seg: 8 }); });
  b.put(at(X + 1.7, Y, Z + 2.3), b => { b.m(0, 0); b.lathe([[0, 0], [1.2, 0], [1.75, .2], [1.8, .26], [1.2, .10], [0, .08]], 40, null, 130); b.m(0, 15); b.lathe([[.4, .1], [.44, .16], [.16, .36], [.15, .56], [.46, .85], [.52, 1.1], [.46, 1.1], [.3, .8], [0, .7]], 26, null, 130); b.m(0, 12); b.lathe([[.1, .75], [.40, .9], [.50, 1.2], [.44, 1.55], [.36, 1.7]], 24, null, 130, (a, y) => y > 1.5 ? .05 * Math.sin(a * 9) : 0); b.m(0, 10); b.ball(0, 1.62, 0, .34, [1, .5, 1], .6); b.m(0, 12); b.lathe([[.38, 0], [.33, .2], [.2, .34], [.01, .4]], 20, mat(V(1.1, .3, .5), E(2.4, 0, .4)), 130, (a, y) => y < .05 ? .05 * Math.sin(a * 9) : 0);
    b.m(11, 9); b.rod(V(-.2, 1.75, .1), V(-.9, 2.75, .5), .055, { seg: 6 }); b.m(14 * 0 + 21, 3); for (let i = 0; i < 2; i++) b.box(V(-1.0 + i * .5, .28 + i * .1, .75 - i * .2), V(.34, .22, 1.5), 130, E(0, .5 + i * .5, 0)); });
  b.put(at(X + 5.4, Y, Z - .9, .15), b => { b.m(11, 9); b.rod(V(-1.6, .1, 0), V(1.6, .1, 0), .07); for (const z of [-.7, .7]) { b.m(11, 9); b.rod(V(-1.6, .1, z), V(1.6, .1, z), .06); } for (let i = 0; i < 6; i++) { const x = -1.5 + i * .6; b.m(11, 9); b.tube(Array.from({ length: 15 }, (_, j) => { const a = j / 14 * PI; return V(x, .1 + 1.3 * Math.sin(a), Math.cos(a) * .72); }), .05, { seg: 6 }); } b.m(11, 9); b.ring(at(0, 1.75, 0), .3, .05, 18, 6);
    for (const i of [0, 1, 3]) { const s = new THREE.Shape(); s.moveTo(-.95, .15); s.lineTo(.95, .15); s.lineTo(.95, 1.5); s.quadraticCurveTo(1.15, 2.05, .6, 2.05); s.lineTo(-.6, 2.05); s.quadraticCurveTo(-1.15, 2.05, -.95, 1.5); s.lineTo(-.95, .15); b.m(21, 3); b.geo(new THREE.ExtrudeGeometry(s, { depth: .30, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 2, curveSegments: 8 }), mat(V(-1.35 + i * .6, 0, 0), E(0, PI / 2, 0)), 130); } });
  b.put(at(X - 3.0, Y, Z - 2.5), b => { b.m(0, 15); b.lathe([[0, 0], [.62, 0], [.66, .1], [.66, 1.9], [.36, 2.7], [.34, 3.1], [.42, 3.15], [.42, 3.3], [.3, 3.3]], 24, null, 130); });
  b.put(at(X + 1.6, Y, Z - 2.4), b => { b.m(0, 11); b.lathe([[0, 0], [.7, 0], [.76, .1], [.76, 1.2], [.6, 1.45]], 24, null, 130); b.m(0, 1); b.lathe([[.77, .35], [.78, .36], [.78, 1.0], [.77, 1.01]], 24, null, 130); b.m(11, 9); b.rod(V(0, 1.2, 0), V(.75, 2.5, .2), .06); });
  b.put(at(X + 5.9, Y + .02, Z + 2.7, -.25), b => { b.m(7, 1); const n = b.count; b.sheet((u, v) => V((u - .5) * 3.6, .10 + .06 * Math.sin(u * PI), (v - .5) * -4.4), 8, 4); b.m(0, 1); b.box(V(0, .05, 0), V(3.58, .1, 4.38), 130); for (const s of [-1, 1]) { b.m(11, 5); b.ring(mat(V(s * .55 + .3, .22, .8), E(PI / 2 + .1, 0, 0)), .46, .05, 26, 6); b.m(11, 5); b.tube(curve([V(s * 1.0 + .3, .24, .8), V(s * 1.0 + .3, .30, -.4), V(s * .8 + .3, .2, -.9)], 10), .04, { seg: 5 }); } b.m(11, 5); b.tube([V(.18, .24, .72), V(.3, .32, .66), V(.42, .24, .72)], .04, { seg: 5 }); b.m(1, 10); b.rod(V(-1.1, .2, -1.2), V(.1, .2, -1.8), .07, { seg: 6 }); });
  // her chair, his chair, a cardigan
  b.put(at(X - 13.5, 0, Z + .8, .25), b => { chair(b); const n = b.count; b.m(5, 7); b.sheet((u, v) => { const s = (v - .32) * 9.5, z = (u - .5) * 4.7, f = .14 * Math.sin(u * 19 + v * 3); return s < 0 ? V(-2.05 + f - .12 * s * .4, 9.95 + s * .98, z) : V(-2.75 - f - .05 * s, 9.95 - s * .98, z * (1 + .02 * s)); }, 40, 30); for (let i = n; i < b.count; i++) { b.t[i * 2] *= 16; b.t[i * 2 + 1] *= 30; } for (const s of [-1, 1]) { const m = b.count; b.m(5, 7); b.tube(curve([V(-2.8, 9.5, s * 2.2), V(-3.1, 7.6, s * 2.55), V(-3.0, 5.4, s * 2.5), V(-2.7, 4.2, s * 2.3)], 20), t => .62 - .2 * t, { seg: 14, flat: .6 }); for (let i = m; i < b.count; i++) { b.t[i * 2 + 1] *= 8; b.t[i * 2] *= 3; const a = b.t[i * 2]; b.t[i * 2] = b.t[i * 2 + 1]; b.t[i * 2 + 1] = a; } } });
  b.put(at(X + 13.0, 0, Z - .6, PI - .5), b => { chair(b); b.m(2, 10); b.geo(new THREE.SphereGeometry(1.9, 24, 14).scale(1, .28, .95), at(.1, 4.75, 0), 130); });
  for (const [x, z, r] of [[X - 11.6, Z + 4.4, .3], [X - 10.4, Z + 5.0, .75]]) b.put(at(x, .1, z, r), b => { b.m(2, 11); b.geo(new THREE.SphereGeometry(1, 20, 12, 0, TAU, 0, PI / 2).scale(1.25, .72, .56), at(0, 0, 0), 130); b.m(0, 5); b.box(V(0, .04, 0), V(2.4, .10, 1.05), 130); });
  // the lamp, hanging from nothing
  b.m(0, 5); b.rod(V(X, 24.6, Z), V(X, 70, Z), .07, { seg: 5 }); b.m(0, 7); b.lathe([[.35, 24.6], [.5, 24], [1.0, 23.4], [3.4, 21.2], [3.5, 21.0], [3.3, 21.05], [.9, 23.1]], 40, at(X, 0, Z), 130); b.m(20, 1); b.ball(X, 21.7, Z, .75);
  thread(b, [[0, J, JZ], [7, 5.8, -3], [13, 8.6, -4], [X - 8.7, T + .4, Z + 2.6], [X - 5, Y + .16, Z + 3.6], [X - 2.9, Y + .5, Z + 3.4], [X - 2.35, Y + .8, Z + 4.1], [X - 1.4, Y + .2, Z + 4.5], [X + .2, Y + .16, Z + 3.4], [X + .9, Y + .55, Z + 1.5], [X + 2.2, Y + .55, Z + 1.55], [X + 2.45, Y + .5, Z + 2.8], [X + 1.4, Y + .5, Z + 3.0], [X + 1.0, Y + .45, Z + 1.7], [X + 3, Y + .16, Z + 1.2], [X + 6, Y + .4, Z + .6], [X + 8.9, T + .3, Z + 1.5], [X + 11, 5.5, Z + 3.5], [44, 5.4, -3.2], [52, J, JZ]], 260);
}
// somebody's bicycle, facing right, wheels on 0
const WH = 3.3;
function wheel(b) { b.m(0, 5); b.ring(null, WH - .17, .18, 72, 9); b.m(11, 9); b.ring(null, WH - .42, .09, 64, 6); b.m(11, 9); b.lathe([[0, -.5], [.24, -.5], [.24, -.38], [.13, -.32], [.13, .32], [.24, .38], [.24, .5], [0, .5]], 14, mat(V(), E(PI / 2, 0, 0)), 130); b.m(11, 9); for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, c = a + (i % 4 < 2 ? .42 : -.42), s = i % 2 ? .3 : -.3; b.tube([V(Math.cos(c) * .2, Math.sin(c) * .2, s), V(Math.cos(a) * (WH - .45), Math.sin(a) * (WH - .45), 0)], .024, { seg: 3, cap: false }); } b.m(0, 0); b.box(V(1.9, .2, .42), V(1.0, 1.4, .03), 130, E(0, .25, .1)); }
function bicycle(b) {
  const R = V(-5.3, WH, 0), F = V(5.3, WH, 0), BB = V(-.7, 3, 0), S = V(-1.9, 7.4, 0), Ht = V(3.55, 8.3, 0), Hb = V(3.95, 7, 0), t = (p, r, n = 14, C = 7, M = 0) => { b.m(M, C); b.tube(curve(p, n), r, { seg: 9 }); };
  t([BB, S, V(-2.2, 8.5, 0)], .24); t([BB, V(1.2, 3.4, 0), V(2.9, 5.1, 0), Hb], .25, 18); t([V(-1.35, 5.4, 0), V(.9, 5.3, 0), V(2.7, 6.6, 0), Ht], .22, 18); t([Hb, Ht, V(3.25, 9.4, 0)], .3, 8); t([V(3.4, 8.9, 0), V(3.2, 9.95, 0)], .15, 4, 9, 11);
  for (const s of [-1, 1]) { t([BB.clone().setZ(s * .2), V(-2.8, 3.1, s * .42), R.clone().setZ(s * .5)], .12); t([S.clone().setZ(s * .2), V(-3.6, 5.4, s * .42), R.clone().setZ(s * .5)], .11); t([Hb.clone().setZ(s * .25), V(4.35, 5.6, s * .42), V(4.75, 4.3, s * .45), F.clone().setZ(s * .5)], .13); }
  t([V(1.3, 9.75, -2.5), V(2.3, 10.25, -1.9), V(3.25, 10.1, -.8), V(3.3, 9.95, 0), V(3.25, 10.1, .8), V(2.3, 10.25, 1.9), V(1.3, 9.75, 2.5)], .13, 30, 9, 11); for (const s of [-1, 1]) t([V(1.15, 9.68, s * 2.56), V(2.0, 10.1, s * 2.1)], .2, 6, 14);
  b.m(11, 10); b.lathe([[0, .3], [.2, .28], [.36, .16], [.4, 0], [.3, 0]], 18, mat(V(2.4, 10.4, 1.5), E(.2, 0, .1)), 130); b.m(11, 9); b.lathe([[0, -.5], [.25, -.4], [.42, .1], [.46, .3], [0, .34]], 18, mat(V(4.5, 8.6, 0), E(0, 0, -PI / 2)), 130);
  b.m(0, 14); b.sheet((u, v) => { const x = (u - .5) * 2, w = .28 + .95 * Math.pow(sstep(.35, 0, v) * .9 + .1 * (1 - v), .8), a = Math.abs(x); return V(-3.5 + 3.1 * v, 8.95 + .22 * Math.cos(v * PI) * .6 - .55 * a * a * a, x * w); }, 16, 18); for (const s of [-1, 1]) { b.m(11, 9); b.tube(Array.from({ length: 41 }, (_, i) => V(-3.1 + Math.cos(i * .9) * .24, 7.95 + i / 40 * .85, s * .62 + Math.sin(i * .9) * .24)), .045, { seg: 4 }); }
  for (const [c, a0, a1] of [[R, -.15, 2.9], [F, .35, 3.45]]) { b.m(0, 1); b.sheet((u, v) => { const a = a0 + (a1 - a0) * u, r = WH + .32 + .12 * Math.cos((v - .5) * PI); return V(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, (v - .5) * .78); }, 30, 5); }
  { const sh = new THREE.Shape(); sh.absarc(0, 0, 1.15, PI * .5, PI * 1.5); sh.lineTo(-0, -1.15); sh.absarc(0, 0, 1.15, -PI * .5, PI * .5); b.m(0, 1); b.geo(new THREE.CylinderGeometry(1.2, 1.2, .16, 32).rotateX(PI / 2), at(BB.x, BB.y, .52), 130); b.m(0, 1); b.sheet((u, v) => { const x = mix(BB.x, R.x + .2, u), h = mix(1.2, .5, u); return V(x, mix(BB.y, R.y, u) + h * (1 - 2 * v), .6); }, 8, 2); }
  for (const s of [-1, 1]) { t([BB.clone().setZ(s * .7), V(BB.x + s * .9, BB.y - s * 1.35, s * .78)], .11, 4, 9, 11); b.m(0, 5); b.box(V(BB.x + s * .9, BB.y - s * 1.35, s * 1.25), V(.95, .22, .8), 130); }
  for (const s of [-1, 1]) { t([V(-2.5, 7.0, s * .5), V(-4.6, 7.25, s * .62), V(-7.7, 7.25, s * .62)], .08, 8, 9, 11); t([V(-6.9, 7.25, s * .62), R.clone().setZ(s * .56)], .07, 4, 9, 11); } for (let i = 0; i < 5; i++) t([V(-4.3 - i * .8, 7.25, -.62), V(-4.3 - i * .8, 7.25, .62)], .06, 2, 9, 11);
  // the shopping
  { const n = b.count; b.m(17, 3); b.sheet((u, v) => { const a = u * TAU, sq = Math.pow(Math.pow(Math.abs(Math.cos(a)), 5) + Math.pow(Math.abs(Math.sin(a)), 5), -.2), k = 1 + .22 * v; return V(5.5 + Math.cos(a) * sq * 1.35 * k, 8.4 + 2.5 * v, Math.sin(a) * sq * 1.75 * k); }, 48, 8); for (let i = n; i < b.count; i++) { b.t[i * 2] *= 30; b.t[i * 2 + 1] *= 9; } b.m(17, 3); b.tube(Array.from({ length: 41 }, (_, i) => { const a = i / 40 * TAU, sq = Math.pow(Math.pow(Math.abs(Math.cos(a)), 5) + Math.pow(Math.abs(Math.sin(a)), 5), -.2); return V(5.5 + Math.cos(a) * sq * 1.66, 10.95, Math.sin(a) * sq * 2.15); }), .16, { seg: 7, cap: false });
    b.m(21, 3); b.geo(new THREE.SphereGeometry(1, 20, 12).scale(.42, 3.1, .42), mat(V(5.2, 11.6, -.5), E(.35, 0, -.35)), 130); for (let i = 0; i < 3; i++) { b.m(0, 0); b.tube(curve([V(5.6 + i * .3, 9.5, .4 + i * .35), V(6.0 + i * .5, 12, .6 + i * .3)], 6), .24, { seg: 9 }); for (let j = 0; j < 4; j++) { b.m(2, 7); const o = V(6.0 + i * .5, 12, .6 + i * .3), a = (j - 1.5) * .42; b.sheet((u, v) => V(o.x + Math.sin(a) * v * 2.3 + .4 * v + (u - .5) * .55 * Math.sin(v * 2.6 + .4), o.y + Math.cos(a) * v * 2.6 - .9 * v * v, o.z + .3 * (j - 1.5) * v), 4, 8); } } }
  // the umbrella, for balance
  b.put(mat(V(-5.6, 7.2, 0), E(0, 0, -.16)), b => { b.m(1, 6); b.rod(V(0, 0, 0), V(0, 11.2, 0), .11); b.m(1, 6); b.tube(curve([V(0, .2, 0), V(0, -.7, 0), V(-.5, -1.1, 0), V(-.95, -.7, 0)], 14), .14, { seg: 8 }); const top = 10.8, Rm = 5.6, f = (u, v) => { const a = u * TAU, k = 8, p = Math.abs(((u * k) % 1) - .5) * 2, e = v * 1.12, r = Rm * Math.sin(e) / Math.sin(1.12) * (1 - .085 * (1 - p * p) * v * v), y = top - 3.3 * (1 - Math.cos(e)) / (1 - Math.cos(1.12)) + .30 * (1 - p * p) * v * v; return V(Math.cos(a) * r, y, Math.sin(a) * r); }; b.m(2, 4); b.sheet(f, 96, 14); for (let i = 0; i < 8; i++) { const a = i / 8; b.m(11, 9); b.tube(Array.from({ length: 9 }, (_, j) => f(a, j / 8 * 1.02).add(V(0, -.06, 0))), .05, { seg: 4 }); b.m(11, 9); b.rod(f(a, .5), V(0, top - 3.0, 0), .035, { seg: 3, n: 1 }); } b.m(11, 9); b.rod(V(0, top, 0), V(0, top + .9, 0), .09); });
}
const ROPE = [[0, J], [6, 8.8], [13, 14.0], [17, 14.6], [28, 14.2], [39, 14.6], [43, 14.0], [50, 8.8], [56, J]];
function tightrope(b) { thread(b, ROPE.map(([x, y]) => [x, y, JZ]), 120); }

// Monday's washing, and a whale
const line = x => { const P = [[0, 7], [6, 11], [12, 17.6], [20, 16.9], [28, 16.7], [36, 16.9], [44, 17.6], [56, 28], [66, 38.2], [80, 36.7], [97, 36.0], [114, 36.7], [129, 38.2], [140, 24], [148, 11], [156, 7]]; let i = 0; while (i < P.length - 2 && P[i + 1][0] < x) i++; const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)], t = (x - p1[0]) / (p2[0] - p1[0]), h = p2[0] - p1[0], m1 = (p2[1] - p0[1]) / (p2[0] - p0[0] || 1) * h, m2 = (p3[1] - p1[1]) / (p3[0] - p1[0] || 1) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * m2; };
function peg(b, x, y, s) { b.put(at(x, y, JZ, 0, s), b => { b.m(1, 6); b.lathe([[0, .95], [.13, .9], [.17, .78], [.13, .64], [.11, .58], [.17, .5], [.18, .2], [.2, 0]], 14, null, 130); for (const k of [-1, 1]) { b.m(1, 6); b.tube([V(0, .1, k * .1), V(0, -.35, k * .13), V(0, -.75, k * .19)], .1, { seg: 7 }); } }); }
function washing(b) {
  const n = 220; b.m(22, 2); b.tube(Array.from({ length: n + 1 }, (_, i) => V(i / n * 156, line(i / n * 156), JZ)), .19, { seg: 7 });
  const prop = (x, h, r, C) => { b.m(1, C); b.rod(V(x + h * .12, 0, JZ + h * .16), V(x, h - .6, JZ), r, { lump: .12, n: 10, seg: 10, taper: .25 }); for (const s of [-1, 1]) { b.m(1, C); b.tube(curve([V(x, h - .9, JZ), V(x + s * r * 1.4, h - .1, JZ), V(x + s * r * 1.8, h + 1.1 + r, JZ)], 8), r * .55, { seg: 7 }); } };
  prop(12, 17.6, .28, 6); prop(44, 17.6, .28, 6); prop(66, 38.2, .85, 14); prop(129, 38.2, .85, 14);
  const hang = (x0, w, len, M, C, uv = [1, 1], prof = () => 1, amp = .5, y0 = 0, dx = 0) => { const n = b.count; b.m(M, C); b.sheet((u, v) => { const x = x0 + w * (.5 + (u - .5) * prof(v)) + dx * v; return V(x, line(x0 + w * u) - .1 - y0 - len * v + (v < .15 ? -.18 * Math.sin(u * PI) * (1 - v / .15) : 0), JZ + .5 * Math.sin(u * 11 + x0 + v * 2) * (.25 + .75 * v) * Math.min(1, w / 3)); }, Math.max(8, Math.round(w * 5)), 18); for (let i = n; i < b.count; i++) { const v = b.t[i * 2 + 1]; b.k[i * 4 + 3] = amp * 1000 * Math.pow(v, 1.4); b.t[i * 2] *= uv[0]; b.t[i * 2 + 1] *= uv[1]; } };
  hang(14.6, 6.4, 8.6, 3, 8, [5, 7], () => 1, .8); for (const x of [14.9, 17.8, 20.7]) peg(b, x, line(x) - .1, .9);
  hang(22.6, 5.0, 6.6, 4, 4, [1, 12], v => 1 - .06 * Math.sin(v * PI), .6); hang(21.4, 1.5, 5.9, 4, 4, [1, 14], () => 1, .7, .25, -.5); hang(27.3, 1.5, 5.9, 4, 4, [1, 14], () => 1, .7, .25, .5); b.m(0, 10); for (let i = 0; i < 4; i++) b.ball(25.1, line(25.1) - 1.6 - i * 1.4, JZ + .55, .13, [1, 1, .5], .4); for (const x of [22.8, 27.4]) peg(b, x, line(x) - .1, .9);
  hang(30, 2.0, 9.0, 4, 4, [1, 15], v => 1 - .15 * v, .8, 0, -.3); hang(32, 2.0, 9.0, 4, 4, [1, 15], v => 1 - .15 * v, .8, 0, .3); for (const x of [30.1, 32, 33.8]) peg(b, x, line(x) - .1, .9);
  const sock = (x, C, M, len) => { const n = b.count; b.m(M, C); b.tube(curve([V(x, line(x) - .2, JZ), V(x + .05, line(x) - len * .55, JZ), V(x + .1, line(x) - len * .85, JZ), V(x - .5, line(x) - len, JZ), V(x - 1.3, line(x) - len * 1.03, JZ)], 24), t => .62 - .12 * Math.sin(t * PI) - (t > .93 ? (t - .93) * 6 : 0), { seg: 14, flat: 1 }); for (let i = n; i < b.count; i++) { b.p[i * 3 + 2] = JZ + (b.p[i * 3 + 2] - JZ) * .32; b.k[i * 4 + 3] = 420 * Math.max(0, line(x) - b.p[i * 3 + 1]) / len; const a = b.t[i * 2]; b.t[i * 2] = b.t[i * 2 + 1] * 9; b.t[i * 2 + 1] = a * 1.4; } peg(b, x, line(x) - .1, .85); };
  sock(36.2, 2, 5, 3.6); sock(38.2, 3, 4, 3.1); hang(39.6, 3.0, 3.6, 0, 0, [1, 1], v => .72 + .28 * sstep(.1, .3, v), .4); for (const x of [39.9, 42.3]) peg(b, x, line(x) - .1, .85);
  for (let i = 0; i < 8; i++) { const x = 74 + i * 6.4; peg(b, x, line(x) - .3, 4.2); }
  // the basket it all came out of
  { const n = b.count; b.m(17, 3); b.sheet((u, v) => { const a = u * TAU, k = .82 + .18 * v; return V(49 + Math.cos(a) * 3.4 * k, .1 + 2.8 * v, 0 + Math.sin(a) * 2.2 * k); }, 44, 8); for (let i = n; i < b.count; i++) { b.t[i * 2] *= 34; b.t[i * 2 + 1] *= 8; } b.m(17, 3); b.tube(Array.from({ length: 41 }, (_, i) => V(49 + Math.cos(i / 40 * TAU) * 3.42, 2.95, Math.sin(i / 40 * TAU) * 2.22)), .2, { seg: 7, cap: false }); b.m(2, 0); b.sheet((u, v) => { const a = u * TAU, r = v; return V(49 + Math.cos(a) * 3.1 * r, 2.6 + 1.2 * (1 - r * r) + .3 * Math.sin(a * 5 + r * 6), Math.sin(a) * 1.95 * r); }, 36, 8); }
}
const WHALE = { x: 69, y: 30.4, L: 62 };
const table = (T, t) => { let i = 0; while (i < T.length - 2 && T[i + 1][0] < t) i++; const [a, x] = T[i], [b, y] = T[i + 1]; const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return x + (y - x) * k * k * (3 - 2 * k); };
const wTop = [[0, .9], [.05, 2.6], [.14, 4.6], [.30, 7.2], [.42, 7.6], [.62, 5.6], [.80, 2.9], [.92, 1.35], [1, .9]], wBot = [[0, 1.2], [.05, 4.4], [.14, 6.8], [.28, 9.2], [.42, 8.6], [.60, 5.4], [.80, 2.5], [.92, 1.2], [1, .8]], wWid = [[0, .7], [.05, 3.6], [.14, 5.6], [.30, 7.4], [.42, 7.2], [.60, 4.8], [.80, 1.9], [.92, .75], [1, .55]];
function whale(b) { // the head is at 0, and it looks left
  const L = WHALE.L, cy = v => 1.2 * Math.sin(v * PI) - 1.6 * Math.pow(v, 3);
  b.m(14, 4); b.sheet((u, v) => { const a = u * TAU, s = Math.sin(a), c = Math.cos(a); let r = s > 0 ? table(wTop, v) : table(wBot, v), w = table(wWid, v); const g = s < -.1 && v < .56 ? .18 * Math.abs(Math.sin(a * 29)) * sstep(.56, .42, v) * sstep(.02, .1, v) * sstep(.1, .3, -s) : 0; return V(v * L, cy(v) + s * r * (1 - g * .25), c * w * (1 - g * .25)); }, 200, 120);
  for (const s of [-1, 1]) { b.m(14, 4); const n = b.count; b.sheet((u, v) => { const ch = (u - .5) * 5.4 * Math.pow(Math.sin(Math.min(1, v * .93 + .12) * PI), .55), kn = u < .1 ? .35 * Math.sin(v * 34) : 0; return V(18.5 + v * 7 + ch + kn, -4.6 - 16.5 * v + .4 * Math.sin(v * 3), s * (6.2 + 3.6 * Math.sin(v * 2.2) + .7 * Math.sin(u * PI))); }, 14, 34); b.sheet((u, v) => { const ch = (u - .5) * 5.4 * Math.pow(Math.sin(Math.min(1, v * .93 + .12) * PI), .55), kn = u < .1 ? .35 * Math.sin(v * 34) : 0; return V(18.5 + v * 7 + ch + kn, -4.6 - 16.5 * v + .4 * Math.sin(v * 3), s * (6.2 + 3.6 * Math.sin(v * 2.2) - .3 * Math.sin(u * PI))); }, 14, 34); for (let i = n; i < b.count; i++) { b.t[i * 2] = b.t[i * 2 + 1] < .5 ? .25 : .27; b.t[i * 2 + 1] = .6 + .3 * b.t[i * 2 + 1]; } b.fuse(n); }
  { const n = b.count; b.m(14, 4); for (const s of [-1, 1]) b.sheet((u, v) => { const ch = 5.2 * Math.pow(1 - v, .7) + .5; return V(L - 1.5 + v * 5.5 + (u - .35) * ch + .5 * Math.sin(v * 9) * u, cy(1) + 1.2 * v * v + .12 * Math.sin(u * PI), s * (.2 + v * 9.5)); }, 12, 26); b.sheet((u, v) => { const w = 1 - v; return V(L * .67 + (u - .2) * 5 * w + v * 3.4, 4.0 + v * 2.6 - (1 - w) * .2, .35 * (u - .5) * w); }, 8, 8); for (let i = n; i < b.count; i++) { b.t[i * 2] = .25; b.t[i * 2 + 1] = .7 + .2 * b.t[i * 2 + 1]; } }
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { b.m(14, 4); const n = b.count; b.tube(Array.from({ length: 25 }, (_, i) => { const a = i / 24 * TAU, r = 1.0 + k * .42; return V(10.6 + Math.cos(a) * r * 1.25, -1.5 + Math.sin(a) * r * .72, s * (5.35 + .10 * Math.cos(a) - .16 * k)); }), .24, { seg: 7, cap: false }); for (let i = n; i < b.count; i++) { b.t[i * 2] = .25; b.t[i * 2 + 1] = .62; } }
}
function whaleEye(b) { b.m(11, 14); b.ball(0, 0, 0, 1.0); b.m(0, 5); b.geo(new THREE.SphereGeometry(1.04, 24, 12, 0, TAU, 0, .52).rotateX(PI / 2), null, 130); b.m(20, 0); b.ball(-.26, .30, .98, .17, null, .5); }
// a street corner. Number nine
function corner(b) {
  const Z = -14, wall = (f, nu, nv, C = 11) => { const n = b.count; b.m(10, C); b.sheet(f, nu, nv); for (let i = n; i < b.count; i++) { const x = b.p[i * 3], z = b.p[i * 3 + 2]; b.t[i * 2] = Math.abs(b.n[i * 3]) > .5 ? z : x; b.t[i * 2 + 1] = b.p[i * 3 + 1]; } };
  wall((u, v) => V(14 + 46 * u, 46 * v, Z), 6, 6); wall((u, v) => V(60, 46 * v, Z - 40 * u), 6, 6); wall((u, v) => V(14, 46 * v, Z - 40 * (1 - u)), 6, 6);
  for (let i = 0; i < 16; i++) { const w = i % 2 ? 2.6 : 3.8; b.m(0, 1); b.box(V(60.15 - w / 2, 1.45 + i * 2.9, Z + .1), V(w, 2.8, .5), 130); b.m(0, 1); b.box(V(60.1, 1.45 + i * 2.9, Z - (6.4 - w) / 2 + .1), V(.5, 2.8, 6.4 - w), 130); }
  b.m(0, 1); b.box(V(37, 46.6, Z - 19.5), V(49, 1.2, 43), 130); b.m(0, 1); b.box(V(37, 24.4, Z + .2), V(46.6, .8, .9), 130); { const n = b.count; b.m(10, 9); b.sheet((u, v) => V(12.5 + 49 * u, 47 + 13 * v, Z + 1.6 - 20 * v), 4, 4); for (let i = n; i < b.count; i++) { b.t[i * 2] = b.p[i * 3] * .8; b.t[i * 2 + 1] *= 17; } }
  b.m(10, 11); b.box(V(52, 62, Z - 16), V(7, 12, 4), 130); for (let i = 0; i < 4; i++) { b.m(0, 3); b.lathe([[.75, 0], [.65, .4], [.55, 2.4], [.7, 2.7], [.5, 2.7]], 14, at(49.6 + i * 1.6, 68, Z - 16), 130); }
  const win = (x, y, w, h, lit) => { const z = Z + .12; b.m(lit ? 20 : 12, lit ? 3 : 0); b.sheet((u, v) => V(x + (u - .5) * w, y + h * v, z), 2, 2); const f = (cx, cy, sx, sy, d = .5, C = 0) => { b.m(0, C); b.box(V(cx, cy, z + d / 2), V(sx, sy, d), 130); }; f(x - w / 2, y + h / 2, .5, h + .5, .7); f(x + w / 2, y + h / 2, .5, h + .5, .7); f(x, y + h, w + .9, .5, .7); f(x, y, w + .9, .5, .7); f(x, y + h * .52, w, .42, .55); f(x, y + h * .5, .22, h, .4); f(x, y - .55, w + 2.4, .7, 1.5, 1); f(x, y + h + 1.2, w + 2.8, 1.9, .35, 1); b.m(0, 1); b.box(V(x, y + h + 1.35, z + .3), V(1.3, 2.4, .7), 130); };
  win(47, 7.5, 9, 12.5); win(47, 28.5, 8, 11.5, 1); win(28, 28.5, 8, 11.5);
  // the window box
  b.m(1, 6); b.box(V(47, 7.6, Z + 1.6), V(9.6, 1.5, 1.7), 130); for (let i = 0; i < 26; i++) { const x = 42.6 + 8.8 * rnd(i), z = Z + 1.1 + rnd(i + 40) * 1.1, h = 1.3 + 1.7 * rnd(i + 9); b.m(0, 7); b.tube(curve([V(x, 8.2, z), V(x + rnd(i + 3) - .5, 8.2 + h * .6, z + .2), V(x + (rnd(i + 5) - .5) * 1.4, 8.2 + h, z + .3)], 5), .06, { seg: 4 }); if (i % 3) { b.m(0, 8); b.geo(new THREE.IcosahedronGeometry(.42 + .2 * rnd(i), 1), at(x + (rnd(i + 5) - .5) * 1.4, 8.3 + h, z + .3), 130); } else { b.m(2, 7); b.geo(new THREE.CircleGeometry(.6, 9), mat(V(x, 8.1 + h * .6, z + .5), E(-.4, .3, 0)), 130); } }
  // the door
  { const x = 28, z = Z, w = 8.4, h = 18.5; b.m(0, 13); b.box(V(x, 1.4 + h / 2, z + .15), V(w, h, .5), 130); for (const [px, py, sx, sy] of [[-1.95, 4.6, 2.7, 5], [1.95, 4.6, 2.7, 5], [-1.95, 13.2, 2.7, 7], [1.95, 13.2, 2.7, 7]]) { b.m(0, 13); b.box(V(x + px, 1.4 + py, z + .42), V(sx, sy, .22), 130); b.m(0, 13); b.box(V(x + px, 1.4 + py, z + .56), V(sx - .8, sy - .8, .2), 130); } b.m(11, 10); b.box(V(x, 9.7, z + .55), V(3.4, .95, .3), 130); b.m(11, 10); b.ball(x + 3.3, 9.4, z + .9, .38, null, .6); b.m(11, 10); b.ring(at(x, 14.6, z + .75), .62, .13, 20, 7); b.m(11, 10); b.ball(x, 15.3, z + .6, .34, null, .5); // nine
    b.m(11, 10); b.ring(at(x, 17.9, z + .5), .42, .11, 18, 6); b.m(11, 10); b.tube(curve([V(x + .42, 17.9, z + .5), V(x + .36, 17.2, z + .5), V(x - .15, 16.75, z + .5)], 8), .11, { seg: 6 });
    for (const s of [-1, 1]) { b.m(0, 1); b.box(V(x + s * (w / 2 + .9), 11.5, z + .35), V(1.6, 23, .8), 130); b.m(0, 1); b.box(V(x + s * (w / 2 + .9), 22.6, z + .5), V(2.1, 1, 1.2), 130); b.m(0, 1); b.box(V(x + s * (w / 2 + .9), .9, z + .5), V(2.0, 1.8, 1.1), 130); } b.m(0, 1); b.box(V(x, 24.0, z + 1.1), V(w + 5, 1.3, 2.6), 130); b.m(12, 0); b.box(V(x, 21.3, z + .1), V(w, 2.4, .3), 130); b.m(0, 0); b.box(V(x, 20.0, z + .3), V(w, .4, .6), 130); b.m(0, 9); b.box(V(x, .65, z + 2.1), V(w + 5, 1.3, 4.2), 130); b.m(0, 9); b.box(V(x, .3, z + 4.9), V(w + 7, .6, 2.6), 130); b.m(17, 6); { const n = b.count; b.box(V(x + .2, 1.42, z + 2.2), V(5.6, .24, 2.7), 130); for (let i = n; i < b.count; i++) { b.t[i * 2] *= 18; b.t[i * 2 + 1] *= 8; } } }
  // milk, and somebody's boots
  for (const [x, z] of [[33.2, Z + 2.9], [34.4, Z + 3.3]]) { b.m(0, 0); b.lathe([[0, 0], [.42, 0], [.45, .1], [.45, 1.25], [.25, 1.8], [.23, 2.1], [.3, 2.12], [.3, 2.3], [0, 2.32]], 18, at(x, 1.3, z), 130); } for (const [x, r] of [[22.8, .2], [24.0, -.35]]) b.put(at(x, 1.3, Z + 3.2, r + 1.2), b => { b.m(0, 7); b.lathe([[.5, .3], [.46, 1.0], [.52, 2.4], [.55, 2.42], [.48, 2.3]], 16, null, 130); b.m(0, 7); b.ball(.42, .32, 0, .5, [1.7, .68, .95], .6); b.m(0, 5); b.box(V(.35, .06, 0), V(1.9, .14, .85), 130); });
  // the lamp
  b.put(at(18, 0, -5), b => { b.m(0, 13); b.lathe([[1.5, 0], [1.5, .6], [1.1, .9], [1.0, 2.6], [1.25, 2.9], [.8, 3.6], [.62, 4.2], [.55, 8.6], [.8, 8.9], [.8, 9.3], [.48, 9.7], [.38, 23], [.62, 23.4], [.62, 23.9], [.36, 24.4], [.9, 25.6]], 24, null, 130, (a, y) => y > 3.7 && y < 8.5 ? .07 * Math.sin(a * 10) : 0); b.m(0, 13); b.rod(V(-2.1, 22.4, 0), V(2.1, 22.4, 0), .14); for (const s of [-1, 1]) { b.m(0, 13); b.ball(s * 2.15, 22.4, 0, .26, null, .5); } for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + PI / 4, c = a + TAU / 4, p = (r, y, q) => V(Math.cos(q) * r, y, Math.sin(q) * r); b.m(0, 13); b.rod(p(1.15, 25.6, a), p(1.95, 29.6, a), .1); b.m(12, 0); b.sheet((u, v) => p(mix(1.15, 1.95, v), 25.6 + 4 * v, a).lerp(p(mix(1.15, 1.95, v), 25.6 + 4 * v, c), u), 2, 2); for (const [r, y] of [[1.15, 25.6], [1.95, 29.6]]) { b.m(0, 13); b.rod(p(r, y, a), p(r, y, c), .13); } } b.m(0, 13); b.lathe([[2.2, 29.6], [2.1, 29.9], [1.0, 31.1], [.7, 31.2], [.8, 31.7], [.3, 32.2], [.2, 32.9], [.01, 33.4]], 4, mat(V(), E(0, PI / 4 + PI / 2, 0)), 130); });
  patch(b, 35, -5, 27, 1);
  // the cat
  b.put(at(38.4, 0, -6.2, -.15), b => { const n = b.count; b.m(9, 3); b.tube(curve([V(1.9, .85, 0), V(1.7, 1.5, 0), V(1.0, 2.6, 0), V(.2, 3.6, 0), V(-.4, 4.5, 0)], 20), t => 1.05 - .32 * t + .15 * Math.sin(t * PI), { seg: 18 }); b.ball(1.5, 1.1, .75, .95, [1.25, 1, .6], .8); b.ball(1.5, 1.1, -.75, .95, [1.25, 1, .6], .8); b.ball(-.75, 5.05, 0, .92, [1.05, .92, 1.0]); b.ball(-1.45, 4.8, 0, .42, [1, .8, 1.15], .7); b.fuse(n); b.m(9, 3); b.tube(curve([V(-.5, 3.0, .45), V(-.75, 1.4, .5), V(-.8, .2, .5)], 10), t => .4 - .12 * t, { seg: 10 }); b.m(9, 3); b.ball(-1.0, .2, .5, .34, [1.4, .7, 1], .5); b.m(9, 3); b.tube(curve([V(-.5, 3.2, -.45), V(-1.6, 3.3, -.45), V(-2.5, 4.1, -.4)], 10), t => .4 - .12 * t, { seg: 10 }); b.m(9, 0); b.ball(-2.65, 4.3, -.4, .36, null, .5); for (const s of [-1, 1]) { b.m(9, 3); b.geo(new THREE.ConeGeometry(.38, .8, 4), mat(V(-.6, 5.95, s * .5), E(s * .25, .6, .1)), 130); b.m(0, 5); b.ball(-1.5, 5.18, s * .42, .13, null, .5); } b.m(9, 3); b.tube(curve([V(2.3, .5, 0), V(3.4, .35, .5), V(3.9, .4, 1.5), V(3.2, .4, 2.4), V(2.3, .55, 2.4)], 20), t => .34 - .10 * t, { seg: 9 }); });
  thread(b, [[0, J, JZ], [8, 6.4, -3], [15.5, 8.4, -4], [18, 9.3, -4.1], [19, 9.6, -5.2], [18, 9.7, -6], [17.1, 9.8, -5], [18.2, 9.9, -4.1], [22, 8.6, -7], [27.2, 9.6, Z + 1.2], [28, 9.7, Z - .5]], 130, 0); thread(b, [[47, 29, Z - .5], [47, 28.9, Z + 1.8], [45, 24, Z + 2.6], [41, 13, Z + 5], [37.2, 5.6, -7.2], [35.7, 4.5, -6.2], [37, 2.2, -5.0], [44, 1.6, -3.6], [54, 4.6, -3], [62, J, JZ]], 130, 0);
}
// a telephone on a table in a hall
function phone(b) {
  const X = 19, Z = -6, T = 7.8; patch(b, X, Z + 1, 13, 4); b.m(1, 14); b.lathe([[0, T - .45], [5.0, T - .45], [5.25, T - .3], [5.25, T - .1], [5.0, T], [0, T]], 56, at(X, 0, Z), 130); b.m(1, 14); b.lathe([[4.4, T - 1.9], [4.5, T - 1.8], [4.5, T - .5]], 40, at(X, 0, Z), 130); b.m(0, 0); b.lathe([[0, T + .03], [3.9, T + .03], [3.95, T + .06]], 72, at(X, 0, Z), 130, (a, y, r) => r > 3 ? .16 * Math.abs(Math.sin(a * 13)) : 0);
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5, c = Math.cos(a), s = Math.sin(a); b.m(1, 14); b.tube(curve([V(X + c * 3.8, T - .5, Z + s * 3.8), V(X + c * 4.5, 5.6, Z + s * 4.5), V(X + c * 3.4, 2.6, Z + s * 3.4), V(X + c * 3.9, .5, Z + s * 3.9), V(X + c * 4.6, .2, Z + s * 4.6)], 24), t => .42 - .2 * t, { seg: 10 }); }
  b.put(at(X - .6, T + .05, Z + .4, .28), b => { b.m(11, 5); b.sheet((u, v) => { const a = u * TAU, k = [1, .97, .80, .62, .5, .47, 0], hh = [0, .5, 1.3, 1.95, 2.3, 2.36, 2.36], i = Math.min(5, Math.floor(v * 6)), t = v * 6 - i, r = mix(k[i], k[i + 1], t), y = mix(hh[i], hh[i + 1], t), sq = Math.pow(Math.pow(Math.abs(Math.cos(a)), 4) + Math.pow(Math.abs(Math.sin(a)), 4), -.25); return V(Math.cos(a) * sq * r * 2.1, y, Math.sin(a) * sq * r * 1.9 - .35 * y * .5); }, 60, 24);
    b.put(mat(V(0, 1.18, 1.32), E(1.02, 0, 0)), b => { b.m(11, 9); b.lathe([[0, .25], [1.28, .25], [1.34, .15], [1.34, 0]], 44, null, 130); for (let i = 0; i < 10; i++) { const a = i / 13 * TAU + 1.15; b.m(0, 5); b.lathe([[0, .30], [.19, .30]], 14, at(Math.cos(a) * .95, 0, Math.sin(a) * .95), 130); } b.m(0, 0); b.lathe([[0, .33], [.5, .33], [.52, .27]], 24, null, 130); }); for (const s of [-1, 1]) { b.m(11, 5); b.tube(curve([V(s * 1.0, 2.2, -.3), V(s * 1.15, 2.7, -.3), V(s * 1.3, 3.05, -.3)], 6), .16, { seg: 7 }); } });
  // address book, pencil, a glass with one flower gone over
  b.put(at(X + 2.8, T + .05, Z + 1.7, -.5), b => { b.m(2, 11); b.box(V(0, .18, 0), V(1.7, .34, 2.3), 130); b.m(0, 0); b.box(V(.07, .18, 0), V(1.7, .22, 2.2), 130); b.m(1, 10); b.rod(V(-.7, .45, .7), V(.8, .45, -.4), .08, { seg: 6 }); }); b.m(0, 15); b.lathe([[0, 0], [.5, 0], [.62, .5], [.35, 1.6], [.3, 2.5], [.42, 2.7]], 24, at(X + 2.6, T, Z - 1.7), 130); b.m(0, 7); b.tube(curve([V(X + 2.6, T + .4, Z - 1.7), V(X + 2.75, T + 4, Z - 1.6), V(X + 3.4, T + 6.2, Z - 1.2), V(X + 4.4, T + 6.6, Z - .9)], 20), .09, { seg: 6 }); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; b.m(2, i > 8 ? 14 : 8); b.sheet((u, v) => { const r = v * 1.5; return V(X + 4.5 + .35 * r + Math.sin(a) * .15, T + 6.5 + Math.cos(a) * r * .9 - .35 * r * r * .4, Z - .8 + Math.sin(a) * r + (u - .5) * .55 * Math.sin(v * 2.8 + .2)); }, 3, 6); } b.m(0, 10); b.ball(X + 4.6, T + 6.4, Z - .8, .42, [.7, 1, 1], .6);
  // the picture that was over it
  b.put(mat(V(X - 1.2, 20.2, Z - 5), E(.08, 0, .06)), b => { const w = 9.6, h = 7.4; b.m(13, 1); b.sheet((u, v) => V((u - .5) * w, (v - .5) * h, 0), 2, 2); const pr = [[0, .35], [.3, .55], [.7, .5], [1.0, .15], [1.0, -.2]]; for (const [ax, ay, bx, by, ox, oy] of [[-1, -1, 1, -1, 0, -1], [1, -1, 1, 1, 1, 0], [1, 1, -1, 1, 0, 1], [-1, 1, -1, -1, -1, 0]]) { b.m(1, 10); const A = V(ax * w / 2, ay * h / 2, 0), B = V(bx * w / 2, by * h / 2, 0), O = V(ox, oy, 0), D = B.clone().sub(A).normalize(); b.sheet((u, v) => { const i = Math.min(3, Math.floor(v * 4)), t = v * 4 - i, q = mix(pr[i][0], pr[i + 1][0], t), z = mix(pr[i][1], pr[i + 1][1], t); return A.clone().addScaledVector(D, -q).lerp(B.clone().addScaledVector(D, q), u).addScaledVector(O, q).add(V(0, 0, z)); }, 12, 8); } b.m(3 - 3, 5); b.rod(V(-3, h / 2 + .8, -.1), V(0, h / 2 + 4.2, -.1), .05, { seg: 4 }); b.rod(V(3, h / 2 + .8, -.1), V(0, h / 2 + 4.2, -.1), .05, { seg: 4 }); b.m(11, 10); b.ball(0, h / 2 + 4.3, 0, .28, null, .5); });
  thread(b, [[0, J, JZ], [6, 5.4, -3], [11, 6.6, -4], [X - 5.2, T + .3, Z + .6], [X - 2.8, T + .3, Z + .3], [X - 1.2, T + 1.2, Z - 1.1], [X - .4, T + .9, Z - 1.0]], 80); thread(b, [[X + 1.2, T + .5, Z + 1.2], [X + 3.0, T + .4, Z + 3.2], [X + 4.6, T + .2, Z + 3.4], [X + 5.6, 6.2, Z + 3.6], [REC[0], REC[1] + 2.6, REC[2]], [REC[0] + .1, REC[1] + 1.9, REC[2]]], 60);
}
const REC = [25.4, 2.4, -2.2];
function receiver(b) { b.m(11, 5); b.tube(curve([V(0, 1.7, 0), V(-.35, .8, 0), V(-.35, -.8, 0), V(0, -1.7, 0)], 18), t => .34 + .06 * Math.cos(t * TAU), { seg: 12 }); for (const s of [-1, 1]) { b.m(11, 5); b.lathe([[.3, -.35], [.5, -.2], [.72, .25], [.72, .42], [.5, .5], [0, .5]], 24, mat(V(.15, s * 1.75, 0), E(0, 0, -PI / 2 - s * .25)), 130); } }
// a mountain, not finished
const MT = { w: 150, h: 78, z: -14 };
function mountain(b) {
  const X = MT.w / 2, H = MT.h, half = v => mix(66, 17, Math.pow(v, .82)) * (1 + .035 * Math.sin(v * 9)), n = b.count, nu = 110, nv = 90;
  b.m(16, 0); b.sheet((u, v) => { const s = (u - .5) * 2, w = half(v), rd = 1 - Math.pow(Math.abs(s), 2.4), rib = v < .04 ? .5 * Math.sin(u * 340) * (1 - v / .04) : 0; const bump = 5 * Math.sin(u * 9 + v * 3) * Math.sin(v * 7 + 1) * rd * (1 - v); return V(X + s * w + 2.5 * Math.sin(v * 5), H * v + .3, MT.z - 30 * Math.pow(v, .8) - (1 - rd) * 20 + rd * 9 * (1 - v) + bump + rib); }, nu, nv); for (let i = n; i < b.count; i++) { b.t[i * 2] = (b.t[i * 2] - .5) * 84; b.t[i * 2 + 1] *= 62; }
  // the stitches still on the needle, and the needle they came off
  const top = V(X + 2.5 * Math.sin(5), H, MT.z - 30); b.m(1, 6); b.rod(top.clone().add(V(-46, 6, 1)), top.clone().add(V(38, -.6, 1)), .95, { n: 24, seg: 14 }); b.m(1, 6); b.ball(top.x - 47, H + 6.1, top.z + 1, 2.3); b.m(1, 6); b.geo(new THREE.ConeGeometry(.95, 5, 14), mat(top.clone().add(V(40.4, -.8, 1)), E(0, 0, -PI / 2 - .078)), 130);
  for (let i = 0; i < 26; i++) { const x = top.x - 16.5 + i * 1.32, y = H + mix(3.8, .8, i / 25); b.m(5, 0); b.tube(Array.from({ length: 15 }, (_, j) => { const a = -.9 + j / 14 * (TAU - 1.3) + PI / 2 * 0; return V(x + .35 * Math.sin(a * .5), y - .9 + Math.sin(a) * 1.55, top.z + 1 + Math.cos(a) * 1.45); }), .5, { seg: 7 }); }
  // small fir trees in the same wool
  for (let i = 0; i < 17; i++) { const x = 8 + 134 * rnd(i * 3 + 1), z = 1 - 9 * rnd(i * 5 + 2) - (i % 3) * 1.5, h = 7 + 8 * rnd(i * 7 + 3); if (Math.abs(x - 58) < 9) continue; b.m(1, 14); b.rod(V(x, 0, z), V(x, 2, z), .4); const n2 = b.count; b.m(5, 7); b.lathe(Array.from({ length: 22 }, (_, j) => { const t = j / 21, k = 1 - ((t * 4) % 1) * .38; return [Math.max(.03, h * .27 * (1 - t * .93) * k), 1.4 + h * t]; }), 26, at(x, 0, z), 130); for (let j = n2; j < b.count; j++) { b.t[j * 2] *= 22; b.t[j * 2 + 1] *= h * 1.1; } b.m(5, 0); b.geo(new THREE.IcosahedronGeometry(h * .055 + .1, 1), at(x, 1.4 + h, z), 130); }
  // somebody lives here
  b.put(at(58, 0, -1.5, .12), b => { b.m(1, 6); b.box(V(0, 3, 0), V(8.4, 6, 6), 130); for (const s of [-1, 1]) { b.m(5, 0); const n3 = b.count; b.sheet((u, v) => V((u - .5) * 10, 5.6 + 4 * v, s * (4.1 - 4.1 * v)), 10, 8); for (let i = n3; i < b.count; i++) { b.t[i * 2] *= 9; b.t[i * 2 + 1] *= 5; } } b.m(1, 6); { const k = b.count, q = (x, y, z) => b.v(V(x, y, z), V(Math.sign(x), 0, 0), z, y); for (const x of [-4.2, 4.2]) { const o = b.count; q(x, 6, -3); q(x, 6, 3); q(x, 9.3, 0); b.i.push(o, o + 1, o + 2); } } b.m(0, 11); b.box(V(-1.6, 2.3, 3.05), V(2.0, 4.2, .3), 130); b.m(20, 3); b.box(V(1.9, 3.4, 3.05), V(1.9, 1.8, .2), 130); b.m(0, 0); b.box(V(1.9, 3.4, 3.2), V(.15, 1.9, .12), 130); b.m(0, 0); b.box(V(1.9, 3.4, 3.2), V(2.0, .15, .12), 130); b.m(0, 9); b.box(V(2.6, 9.6, -1), V(1.2, 3, 1.2), 130); });
  { const n4 = b.count; b.m(18, 0); }
  thread(b, [[0, J, JZ], [10, 4, 0], [24, .8, 5.5], [40, .4, 4.5], [52, .5, 6], [64, .4, 5.6], [82, .4, 4.2], [100, .6, 5.6], [116, 3, 0], [128, 18, -6], [130, 44, -14], [top.x + 44, H - 12, top.z + 6], [top.x + 26, H - 1, top.z + 3.4], [top.x + 17, H + 1.6, top.z + 2]], 220); thread(b, [[116, 3, 0], [126, 2.2, 0], [138, 4.6, -2], [MT.w, J, JZ]], 50);
}
// a hole, and somebody mending it
const TEAR = (() => { const X = 23, Y = 14.5, Z = -5, w = y => 4.1 * Math.pow(Math.max(0, Math.cos(y * PI / 2)), .8) * (1 + .12 * Math.sin(y * 17) + .1 * Math.sin(y * 31 + 1)) * (y < 0 ? 1 + y * .82 : 1), ax = y => 1.6 * Math.sin(y * 2.2), P = (y, s, o = 0) => V(X + ax(y) + s * (w(y) + o), Y + y * 13, Z + .10 * o); return { X, Y, Z, w, ax, P }; })(), DONE = TEAR.P(.06, 1, 1.6).add(V(0, .4, 1.2)); // where the last stitch comes out
function darn(b) {
  const { X, Y, Z, w, ax, P } = TEAR;
  b.m(15, 0); b.sheet((u, v) => { const y = (v - .5) * 1.998, s = (u - .5) * 2; return V(X + ax(y) + s * w(y), Y + y * 13, Z - .15); }, 6, 90);
  for (const s of [-1, 1]) { const n = b.count; b.m(19, 13); b.sheet((u, v) => { const y = (v - .5) * 2.0, o = u * 7.5, e = Math.max(0, 1 - u * 3), p = P(y * (1 + u * .25), s, o * (.35 + .65 * Math.cos(y * PI / 2))); p.z += .9 * e * e + .55 * Math.sin(y * 34 + s) * (1 - u) * .8 * (y < .1 ? 1.3 : .5); p.y += y * u * 3; return p; }, 26, 130); for (let i = n; i < b.count; i++) b.k[i * 4 + 3] = b.t[i * 2] * 1000; b.m(19, 13); b.tube(Array.from({ length: 81 }, (_, i) => { const y = (i / 80 - .5) * 1.99; return P(y, s, .05).add(V(0, 0, .75)); }), .30, { seg: 7 });
    for (let i = 0; i < 26; i++) { const y = rnd(i + s * 40) * 1.8 - .9, p = P(y, s, 0).add(V(0, 0, .8)); b.m(0, 4); b.tube(curve([p, p.clone().add(V(-s * .7, -.3, .2)), p.clone().add(V(-s * 1.0 - s * rnd(i), -1.2 - rnd(i + 3), .3))], 6), .035, { seg: 3, cap: false }); } }
  // done up to here
  const pts = [[0, J, JZ], [6, 4.4, -2.6], [14, 1.6, -3], [X + ax(-.95) - 1.6, 2.4, Z + .6]]; let s = 1; for (let y = -.93; y < .02; y += .105) { pts.push(P(y, s, 1.25).add(V(0, 0, 1.0)).toArray()); pts.push(P(y + .05, s, 1.0).add(V(0, .1, -.2)).toArray()); s = -s; } pts.push(DONE.toArray()); thread(b, pts, 420); // and the reel it's coming off
  b.put(at(X + 11.5, 0, 0, .3), b => { b.m(1, 6); b.lathe([[0, 0], [1.7, 0], [1.75, .15], [1.7, .5], [1.0, .8], [1.0, 3.9], [1.7, 4.2], [1.75, 4.55], [1.7, 4.7], [.45, 4.7], [.42, 4.3]], 32, null, 130); const n = 15; b.m(22, 2); b.tube(Array.from({ length: n * 22 + 1 }, (_, i) => { const a = i / 22 * TAU, t = i / (n * 22); return V(Math.cos(a) * 1.32, 1.0 + 2.6 * t + .05 * Math.sin(a * 3), Math.sin(a) * 1.32); }), .17, { seg: 6 }); });
  thread(b, [[X + 12.6, 3.6, 1.0], [X + 14.2, 3.3, .3], [X + 17, 4.0, -1.8], [X + 20, 5.6, -2.8], [46, J, JZ]], 50);
}
// the hole again, for whatever's on the other side
function peer(b) { const { X, Y, Z, w, ax } = TEAR; b.m(23, 0); b.sheet((u, v) => { const y = (v - .5) * 1.998, s = (u - .5) * 2; return V(X + ax(y) + s * w(y), Y + y * 13, Z - .10); }, 6, 90); }
// the window over the door, when there's somebody up
function upstairs(b) { b.m(24, 3); b.sheet((u, v) => V(28 + (u - .5) * 8, 28.5 + 11.5 * v, -13.84), 2, 2); }
function strand(b) { b.m(22, 2); b.rod(V(), V(0, 1, 0), .17, { seg: 7 }); }
function needle(b) { b.m(11, 9); b.tube(Array.from({ length: 21 }, (_, i) => V(0, -i / 20 * 13, 0)), t => t < .12 ? .34 + .1 * Math.sin(t / .12 * PI) : .36 * (1 - Math.pow((t - .12) / .88, 2.2)) + .01, { seg: 12, flat: 1 }); b.m(0, 5); b.box(V(0, -.9, 0), V(.16, 1.3, .95), 130); }
// the end of the thread
const CK = { x: 24, z: -3, t: 6.4 };
function cake(b) {
  const { x: X, z: Z, t: T } = CK; patch(b, X, Z, 12, 8);
  // a stool with a clean tea towel on it
  b.m(1, 6); b.lathe([[0, T - .5], [3.3, T - .5], [3.45, T - .35], [3.45, T - .12], [3.3, T], [0, T]], 44, at(X, 0, Z), 130); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .7; b.m(1, 6); b.rod(V(X + Math.cos(a) * 2.4, T - .4, Z + Math.sin(a) * 2.4), V(X + Math.cos(a) * 3.3, 0, Z + Math.sin(a) * 3.3), t => .28 + .08 * Math.sin(t * 10), { seg: 9, n: 14 }); } for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .7, c = a + TAU / 4; b.m(1, 6); b.rod(V(X + Math.cos(a) * 2.9, 2.4, Z + Math.sin(a) * 2.9), V(X + Math.cos(c) * 2.9, 2.4, Z + Math.sin(c) * 2.9), .13); }
  { const n = b.count; b.m(4, 4); b.sheet((u, v) => { let x = (u - .5) * 6.4, z = (v - .5) * 9.4; const r = Math.hypot(x, z), R = 3.55; let y = T + .05; if (r > R) { const k = r - R; y -= k * .96 + .02; x *= (R + .22 + .08 * k + .16 * Math.sin(Math.atan2(z, x) * 13) * Math.min(1, k)) / r; z *= (R + .22 + .08 * k + .16 * Math.sin(Math.atan2(z, x) * 13) * Math.min(1, k)) / r; } return V(X + x, y, Z + z); }, 48, 60); for (let i = n; i < b.count; i++) { const a = b.t[i * 2]; b.t[i * 2 + 1] = a < .12 || a > .88 ? .7 : (a < .2 || a > .8) ? .2 : .2; b.t[i * 2 + 1] = a * 7 + .25; b.t[i * 2] = 0; } }
  // the plate, the cake
  b.m(0, 0); b.lathe([[0, .1], [1.9, .1], [2.75, .38], [2.8, .46], [1.9, .22], [0, .2]], 56, at(X, T, Z), 130); b.m(21, 3); b.lathe([[0, .22], [2.0, .22], [2.05, .35], [2.03, 1.05], [2.0, 1.1]], 56, at(X, T, Z), 130, (a) => .03 * Math.sin(a * 17)); b.m(0, 11); b.lathe([[2.0, 1.08], [2.10, 1.14], [2.10, 1.24], [2.0, 1.3]], 56, at(X, T, Z), 130, (a) => .05 * Math.sin(a * 11) + .03 * Math.sin(a * 23)); b.m(21, 3); b.lathe([[2.0, 1.28], [2.04, 1.35], [2.02, 2.1]], 56, at(X, T, Z), 130, (a) => .03 * Math.sin(a * 15 + 2));
  b.m(0, 0); b.sheet((u, v) => { const a = u * TAU, dr = .35 + .55 * Math.pow(Math.abs(Math.sin(a * 5.5 + Math.sin(a * 3))), 3) + .15 * Math.sin(a * 4 + 1); if (v < .6) { const r = v / .6 * 2.02; return V(X + Math.cos(a) * r, T + 2.28 + .05 * Math.sin(a * 6 + r * 4) * (r / 2), Z + Math.sin(a) * r); } const k = (v - .6) / .4, r = 2.02 + .13 * Math.sin(Math.min(1, k * 1.15) * PI * .75); return V(X + Math.cos(a) * r, T + 2.28 - k * k * .1 - k * dr, Z + Math.sin(a) * r); }, 132, 20);
  for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + .15; b.m(0, 8); b.lathe([[.28, 0], [.32, .1], [.24, .24], [.12, .38], [.01, .46]], 16, at(X + Math.cos(a) * 1.65, T + 2.26, Z + Math.sin(a) * 1.65), 130, (q, y) => .05 * Math.sin(q * 6)); }
  // one candle
  b.m(0, 0); b.lathe([[.2, 0], [.27, .1], [.2, .2], [.16, .25]], 14, at(X, T + 2.26, Z), 130); { const n = b.count; b.m(4, 4); b.lathe([[.15, .1], [.15, 1.9], [.12, 1.98], [0, 1.95]], 16, at(X, T + 2.3, Z), 130); for (let i = n; i < b.count; i++) b.t[i * 2 + 1] = b.p[i * 3 + 1] * 2.2 + b.t[i * 2]; }
  thread(b, [[0, J, JZ], [6, 4.4, -2], [13, .5, 1.5], [18, .3, 3.2], [21.5, 1.0, 2.6], [22.6, 4.4, 1.9], [22.9, T + .3, 1.5], [22.3, T + .45, .2], [21.8, T + .8, -1.0], [22.1, T + 1.7, -1.1], [22.5, T + 2.45, -1.6], [23.4, T + 2.45, -2.1], [24.4, T + 2.42, -2.5], [24.5, T + 2.5, -3.3], [23.9, T + 2.6, -3.4], [23.75, T + 2.9, -2.9], [24.05, T + 3.2, -2.8], [24.2, T + 3.5, -3.05], [23.95, T + 3.8, -3.2], [23.8, T + 4.05, -2.95], [24.0, T + 4.25, -2.95], [24.0, T + 4.65, -3.0]], 330);
}
// the thread, the last time you see it
function last(b) { b.m(22, 2, 0); b.tube(curve([[-330, 70, -330], [-190, 26, -260], [-100, 44, -212], [-60, 27, -207], [-14, 44, -190], [30, 30, -176], [66, 32.5, -168], [110, 30, -190], [178, -4, -290], [150, -50, -322], [96, -76, -330], [30, -62, -420], [-60, -92, -520], [-100, -110, -470], [-112, -60, -262], [-160, -48, -240], [-330, -90, -300]].map(p => V(...p)), 420), .62, { seg: 6 }); }

// ---- where it all is. It isn't big, and if you walk off one side you come in at the other: L across, both ways
// x, z, turn. c: the middle of the thing in its drawing. rad: how much room it takes. can: its candle, in the drawing, and how far that goes before and after it's caught properly
const L = 900, MID = [10, -210];
const SPOT = {
  tree: { x: 0, z: -76, ry: 0, c: [25, -5], rad: 30, can: [31.5, 0, 2.5, 13, 21] },
  garden: { x: 122, z: -62, ry: .28, c: [0, 0], rad: 44, can: [0, 0, 1, 15, 24] },
  corner: { x: 78, z: -222, ry: 0, c: [37, -14], rad: 62, can: [40.5, 7.9, -31, 14, 22] },
  platform: { x: 236, z: -178, ry: -.62, c: [0, 0], rad: 62, can: [19, 4.2, -2.5, 14, 22] },
  crack: { x: 232, z: -312, ry: 0, c: [0, 0], rad: 140, can: [15, 0, 27, 9, 15] },
  horse: { x: 238, z: -432, ry: 0, c: [0, 0], rad: 34, can: [2.5, 1.6, 23.5, 15, 22] },
  library: { x: 62, z: -432, ry: .12, c: [0, 0], rad: 78, can: [-69, 13.2, -20, 14, 23] },
  stair: { x: -64, z: -282, ry: 0, c: [0, 0], rad: 26, can: [19, 0, 9, 9, 16] },
  darn: { x: -178, z: -412, ry: .35, c: [23, -5], rad: 32, can: [30.5, 0, 3.5, 13, 20] },
  wash: { x: -248, z: -270, ry: .5, c: [78, -3], rad: 86, can: [53, 3.4, 0, 13, 21] },
  table: { x: -112, z: -158, ry: .15, c: [26, -7.5], rad: 32, can: [30.3, 7.6, -8.2, 14, 22] },
  hill: { x: -232, z: -66, ry: .3, c: [75, -10], rad: 92, can: [50, 0, 6, 12, 20] },
};
const TURN = Object.fromEntries(Object.entries(SPOT).map(([k, s]) => [k, [Math.cos(s.ry), Math.sin(s.ry)]]));
// from a spot's drawing to the world, and back
const W = (k, x, y, z) => { const s = SPOT[k], [c, n] = TURN[k], X = x - s.c[0], Z = z - s.c[1]; return [s.x + X * c + Z * n, y, s.z - X * n + Z * c]; };
const IN = (k, x, z) => { const s = SPOT[k], [c, n] = TURN[k], X = x - s.x, Z = z - s.z; return [X * c - Z * n + s.c[0], X * n + Z * c + s.c[1]]; };
const CAKE = [-160, -22]; // the end of the thread, and which way's right from there is just right
const CRACK = { len: 128, w: 17 }, crack = x => { const c = Math.abs(x) / CRACK.len; return c >= 1 ? 0 : CRACK.w * Math.pow(1 - c * c, .62) * (1 + .16 * Math.sin(x * .19) + .09 * Math.sin(x * .47 + 1)); }, crackz = x => 7 * Math.sin(x * .045);
// the thread, from one thing to the next. It hangs about on the ground in between
function threads(b) {
  const link = (A, B, bow = 0) => { const dx = B[0] - A[0], dz = B[2] - A[2], l = Math.hypot(dx, dz), P = [A], n = Math.max(2, Math.round(l / 24)); for (let i = 1; i < n; i++) { const t = i / n, w = Math.sin(t * PI) * bow * l + 7 * Math.sin(t * 9 + l) * Math.sin(t * PI), e = Math.min(1, Math.min(t, 1 - t) * n * .55); P.push([A[0] + dx * t - dz / l * w, e >= .55 ? .28 : 2.2, A[2] + dz * t + dx / l * w]); } P.push(B); thread(b, P, Math.round(l * .34)); };
  const i = k => W(k, 0, J, JZ), o = (k, w) => W(k, w, J, JZ);
  link([0, .4, 6], i('tree'), .12); link(o('tree', 48), i('corner'), -.10); link(o('corner', 62), W('platform', -38, 5.2, 9), .08); link(W('platform', 34, 5.2, 9), W('crack', -8, .4, 34), -.14);
  thread(b, [W('crack', -8, .4, 34), W('crack', -9.5, 1.4, 22), W('crack', -9, 5.6, 17), W('crack', -8.5, 4.6, 0), W('crack', -9, 5.6, -17), W('crack', -9.5, 1.4, -24), W('crack', -6, .4, -38)], 70);
  link(W('crack', -6, .4, -38), W('horse', -8, .3, 34), .1); link(W('horse', -8, .3, 34), W('library', 66, .4, 20), .12); thread(b, [W('library', 66, .4, 20), W('library', 58, 3.4, 14), W('library', 30, 3.0, 18), W('library', 1, 1.6, 30), W('library', -1.2, 1.5, -20), W('library', -4, 3.2, -44), W('library', -18, .4, -52), W('library', -52, .4, -50)], 160);
  link(W('library', -52, .4, -50), W('darn', 46, J, JZ), .1); link(W('darn', 0, J, JZ), W('wash', 156, 7, JZ), -.12); link(W('wash', 0, 7, JZ), i('table'), -.2); link(o('table', 52), [CAKE[0] + 28, .4, CAKE[1] - 22], .24); thread(b, [[CAKE[0] + 28, .4, CAKE[1] - 22], [CAKE[0] + 10, .3, CAKE[1] + 10], [CAKE[0] - 14, .4, CAKE[1] + 5], [CAKE[0] - 24, J, CAKE[1]]].map(p => p), 50);
}
// ---- things that weren't here before
// a flat bit of wall from A to B, cut up small so its shadow comes out straight. M and C: what it's made of
const flat = (b, M, C, A, B, y0, y1, nu = 8, nv = 5) => { const n = b.count, l = Math.hypot(B[0] - A[0], B[1] - A[1]); b.m(M, C); b.sheet((u, v) => V(A[0] + (B[0] - A[0]) * u, y0 + (y1 - y0) * v, A[1] + (B[1] - A[1]) * u), nu, nv); for (let i = n; i < b.count; i++) { b.t[i * 2] *= l; b.t[i * 2 + 1] = b.p[i * 3 + 1]; } return b; };
const GW = 31, GH = 21; // the garden wall: how far out it is, and how high
function walls(b) {
  const R = GW, H = GH, t = .9, P = [[-R, -R], [R, -R], [R, R], [-R, R]];
  for (let i = 0; i < 4; i++) { const A = P[i], B = P[(i + 1) % 4], nx = Math.sign(A[0] + B[0]), nz = Math.sign(A[1] + B[1]); for (const s of [-1, 1]) flat(b, 10, 11, [A[0] + nx * t * s, A[1] + nz * t * s], [B[0] + nx * t * s, B[1] + nz * t * s], 0, H, 12, 6);
    for (let k = 0; k < 15; k++) { const u = (k + .5) / 15, x = mix(A[0], B[0], u), z = mix(A[1], B[1], u), w = R * 2 / 15 - .14; b.m(9, 1); b.geo(new THREE.CylinderGeometry(1.75, 1.75, w, 10, 1, false, 0, PI).rotateZ(PI / 2).rotateX(-PI / 2).scale(1, .62, 1), at(x, H, z, nz ? 0 : PI / 2), 130); } }
  for (const [x, z] of P) { b.m(10, 11); b.box(V(x, H / 2 + .4, z), V(4.2, H + .8, 4.2), 130); b.m(9, 1); b.box(V(x, H + 1.2, z), V(5.2, .9, 5.2), 130); b.m(9, 1); b.ball(x, H + 3.3, z, 1.7); b.m(9, 1); b.lathe([[1.5, 1.6], [.8, 1.9], [.7, 2.2], [1.1, 2.3]], 20, at(x, H, z), 130); }
}
// a hall porter's chair. It's as big as a door, which is handy
function tallchair(b) { // stands on the ground, facing +z
  const w = 4.3, H = 13.6, arch = (r, y0) => { const s = new THREE.Shape(); s.moveTo(-r, y0); s.lineTo(-r, H); s.absarc(0, H, r, PI, 0, true); s.lineTo(r, y0); s.lineTo(-r, y0); return s; };
  b.m(0, 11); b.geo(new THREE.ExtrudeGeometry(arch(w, 2.2), { depth: .7, bevelEnabled: true, bevelSize: .12, bevelThickness: .12, bevelSegments: 2, curveSegments: 28 }), at(0, 0, -2.9), 130);
  b.m(1, 14); b.tube([...Array.from({ length: 6 }, (_, i) => V(-w - .1, 2.2 + i * 2.2, -2.5)), ...Array.from({ length: 25 }, (_, i) => { const a = PI - i / 24 * PI; return V(Math.cos(a) * (w + .1), H + Math.sin(a) * (w + .1), -2.5); }), ...Array.from({ length: 6 }, (_, i) => V(w + .1, H - i * 2.2, -2.5))], .34, { seg: 8 });
  for (const s of [-1, 1]) { b.m(0, 11); b.sheet((u, v) => { const y = 4.6 + (H - 4.4) * v, d = 4.6 * (1 - .52 * sstep(.35, .5, v)) * (1 - .5 * sstep(.8, 1, v)); return V(s * (w - .1 + .25 * Math.sin(u * 2)), y, -2.4 + d * u); }, 8, 16); b.m(0, 11); b.tube(curve([V(s * (w - .1), 8.1, -2.2), V(s * (w + .1), 8.2, .4), V(s * (w + .1), 8.0, 2.2), V(s * (w + .1), 7.3, 2.6)], 16), .62, { seg: 12 }); b.m(0, 11); b.sheet((u, v) => V(s * (w + .02), 2.3 + 5.6 * v, -2.3 + 4.5 * u), 4, 4); }
  b.m(0, 11); { const n = b.count; b.geo(new THREE.SphereGeometry(1, 28, 14).scale(w - .2, .85, 2.75), at(0, 4.9, .1), 130); b.fuse(n); } b.m(0, 11); b.box(V(0, 3.3, .0), V(w * 2 - .1, 2.2, 5.1), 130);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4 - j % 2; i++) { b.m(11, 10); b.ball((i - (3 - j % 2) / 2) * 1.9, 7.4 + j * 2.1, -2.06, .17, [1, 1, .6], .4); }
  for (const x of [-1, 1]) for (const z of [-2.4, 2.2]) { b.m(1, 14); b.lathe([[.18, 0], [.42, .3], [.3, .7], [.45, 1.3], [.5, 2.3]], 14, at(x * (w - .4), 0, z), 130); }
}
export function geo(art, Q) {
  const G = {}, g = new Build(); g.as(131).geo(new THREE.PlaneGeometry(6000, 6000).rotateX(-PI / 2), null, 131); G.ground = g.done();
  const s = new Build(); s.geo(new THREE.SphereGeometry(3000, 24, 16), null, 132); G.none = s.done();
  const o = new Build(); o.geo(new THREE.SphereGeometry(1, 32, 24), null, 133); G.star = o.done(); for (const [k, n] of [['rays', 134], ['flame', 136], ['print', 137]]) { const y = new Build(), p = new THREE.PlaneGeometry(2, 2); if (n === 137) p.rotateX(-PI / 2); y.geo(p, null, n); G[k] = y.done(); } const m = new Build(); m.geo(new THREE.PlaneGeometry(20, 30).translate(0, 15, 0), null, 135); G.smoke = m.done();
  const T = { child, jar, threads, tree, robin, table: breakfast, bike: bicycle, wheel, rope: tightrope, wash: washing, whale, eye: whaleEye, corner, phone, receiver, hill: mountain, darn, needle, strand, cake, last, peer, upstairs, walls, tallchair }; for (const k in T) G[k] = one(T[k]);
  return G;
}
const WARM = [1, .86, .62], X_AXIS = V(1, 0, 0), UP = V(0, 1, 0);
export function make(C, R, G) {
  const { U, u } = C, snd = C.sound, low = C.Q.low, D = V(), F = V(), A = V();
  const res = { value: new THREE.Vector2(1, 1) }, mask = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), words = { value: mask.texture };
  // the round picture of everything the star can see
  const N = low ? 1024 : 2048, dt_ = new THREE.DepthTexture(N, N, THREE.UnsignedIntType); dt_.compareFunction = THREE.LessEqualCompare; dt_.minFilter = dt_.magFilter = THREE.LinearFilter; const map = new THREE.WebGLRenderTarget(N, N, { depthTexture: dt_ }), mcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); mcam.layers.set(0); R.bin.push(mask, map);
  const ca = Array.from({ length: NC }, () => new THREE.Vector4(0, -999, 0, .1)), UN = { uTile: res, uWords: words, uFq: { value: new THREE.Vector4(0, 90, N, 0) }, uFs: { value: new THREE.Vector4() }, uFs2: { value: new THREE.Vector4(SPOT.crack.x, SPOT.crack.z, CRACK.len, CRACK.w) }, uFi: { value: dt_ }, uCa: { value: ca }, uNC: { value: 0 } };
  const S = { kinds: [130], noShadow: 1, fog: 0, vobj: SWAY, ...EYE, uniforms: UN }, so = (more, extra = {}) => ({ ...S, ...extra, uniforms: { ...UN, ...more } });
  R.add(G.none, { ...S, kinds: [132], vobj: '' }, 1); const ground = R.add(G.ground, { ...S, kinds: [131], vobj: '' }, 1);
  const bare = k => ({ kinds: [k], noShadow: 1, fog: 0 }), star = R.add(G.star, bare(133), 1), rays = R.add(G.rays, bare(134), 1), smoke = R.add(G.smoke, { ...bare(135), tile: [0, 0] }, 1), string = R.add(G.strand, S, 1);

  // ---- you
  const limbs = [0, 1].map(() => Array.from({ length: 5 }, () => new THREE.Vector4())), kidOf = i => so({ uKid: { value: limbs[i] } }, { vobj: KID, vhead: EYE.vhead + 'uniform vec4 uKid[5];' });
  const kid = R.add(G.child, kidOf(0), 0), kid2 = R.add(G.child, kidOf(1), 0); kid2.visible = false; const J_ = limbs[0];
  // footprints
  const NP = 44, ZERO = new THREE.Matrix4().makeScale(0, 0, 0), M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), S3 = V(), prints = R.many(G.print, bare(137), NP, (i, m) => m.copy(ZERO), 1), step_ = Array.from({ length: NP }, () => ({ x: 0, z: 0, y: 0, a: 0, t: 99 })); let pn = 0;
  // everything else, one lot for each spot
  const T = {}, H = {}; for (const k in SPOT) { const g = T[k] = new THREE.Group(), h = H[k] = new THREE.Group(), s = SPOT[k]; g.add(h); h.position.set(-s.c[0], 0, -s.c[1]); g.position.set(s.x, 0, s.z); g.rotation.y = s.ry; R.scene.add(g); if (G[k]) R.add(G[k], S, 0, h); }
  const red = R.add(G.threads, S, 0), cake_ = new THREE.Group(); { const h = new THREE.Group(); h.position.set(-CK.x, 0, -CK.z); R.add(G.cake, S, 0, h); cake_.add(h); cake_.position.set(CAKE[0], 0, CAKE[1]); R.scene.add(cake_); } R.add(G.walls, S, 0, H.garden);
  const chairs = [{ x: 0, z: 0, ry: 0, v: [0, 0], g: R.add(G.tallchair, S, 0) }];

  // ---- the candles
  const cans = Object.entries(SPOT).map(([k, s]) => ({ k, p: W(k, ...s.can), r0: s.can[3], r1: s.can[4], r: s.can[3], on: true, got: false, t: 99, ox: 0, oz: 0 })), jars = R.many(G.jar, S, cans.length, (i, m) => m.makeTranslation(...cans[i].p), 0), flames = R.many(G.flame, bare(136), cans.length, (i, m) => m.copy(ZERO), 1);

  // ---- what you can bump into, stand on, or hide behind. It only counts while there's light on it
  const box = (k, x, z, hx, hz, y0, y1, o = {}) => { const [wx, , wz] = W(k, x, 0, z), [c, n] = TURN[k]; return { k, x: wx, z: wz, c, n, hx, hz, y0, y1, far: Math.hypot(hx, hz) + 14, ...o }; }, post = (k, x, z, r, y0 = 0, y1 = 20) => { const [wx, , wz] = W(k, x, 0, z); return { k, x: wx, z: wz, r, y0, y1, far: r + 14 }; };
  const Zh = -34, solid = [
    ...[[0, -GW, GW, .95], [0, GW, GW, .95], [-GW, 0, .95, GW], [GW, 0, .95, GW]].map(a => box('garden', ...a, 0, GH, { wall: 1 })),
    box('corner', 37, -14, 23.3, .7, 0, 46, { wall: 1 }), box('corner', 14, Zh, .7, 20, 0, 46, { wall: 1 }), box('corner', 60, Zh, .7, 20, 0, 46, { wall: 1 }), box('corner', 37, -54, 23.3, .7, 0, 46, { wall: 1 }),
    post('corner', 18, -5, 1.4), post('tree', 26, -5, 1.7), box('table', 26, -7.5, 8.6, 4.8, 0, 7.4), ];
  for (const c of chairs) { c.s = { chair: c, x: 0, z: 0, c: 1, n: 0, hx: 4.4, hz: 3, y0: 0, y1: 17.5, far: 20 }; solid.push(c.s); }
  const decks = []; // { in(x, z) -> how high it is there, or nothing }

  // ---- how things are
  const who = new Figure({ p: [0, 0], face: 0, speed: 21, run: 1.75, accel: 9, r: 1.6, stride: 7.4, tilts: [-1.15, .12], trail: .55, near: .5, far: 1.9, up: 2.7, hop: 0, g: 70, turnTo: 10, sense: 1.25, floor });
  const sp = V(), sv = V(), hand = V(), cam_ = V(), look_ = V(); let mode, socket, away, life, R_, flare, cup, cupOn, wantUp, wasUp, auto, held, hx, hy, drag, hopped, pressed, chase, push, through, tm, end, et, count, calm = C.calm, wide = 0, dist = 60, fed = 0, bob = 0, turnedHead = 0, last_ = 0, dropped, sup = 0;
  const now = () => snd.on && snd.c ? snd.c.currentTime + .03 : 0, say_ = f => { const t = now(); if (t) f(t); }, label = x => { const w = document.getElementById('wing'); if (w) w.textContent = x; };
  const carried = () => mode === 'hand', covered = () => carried() && cup > .5;

  // is there light on this spot? n is the way it faces. skip is the thing it's part of
  function lit(x, y, z, nx = 0, nz = 0, skip = null, flat_ = 0) {
    for (const c of cans) { if (!c.on) continue; const dx = c.p[0] - x, dy = c.p[1] + 2.6 - y, dz = c.p[2] - z; if (dx * dx + dy * dy + dz * dz < c.r * c.r * .92 && dx * nx + dz * nz >= 0) return true; }
    if (covered() || end) return false; const dx = sp.x - x, dy = sp.y - y, dz = sp.z - z; if (dx * dx + dy * dy + dz * dz > R_ * R_ * .94 || dx * nx + dz * nz < 0 || (flat_ && dy < 0)) return false;
    for (const o of solid) if (o !== skip && !o.r && !o.off && hides(o, x, y, z)) return false; return true;
  }
  function hides(o, x, y, z) { // does it stand between the star and there?
    const ax = sp.x - o.x, az = sp.z - o.z, bx = x - o.x, bz = z - o.z; if (Math.min(ax * ax + az * az, bx * bx + bz * bz) > 4900) return false; const ux = ax * o.c - az * o.n, uz = ax * o.n + az * o.c, vx = bx * o.c - bz * o.n, vz = bx * o.n + bz * o.c; let t0 = .001, t1 = .985;
    for (const [p, d, lo, hi] of [[ux, vx - ux, -o.hx, o.hx], [uz, vz - uz, -o.hz, o.hz], [sp.y, y - sp.y, o.y0, o.y1]]) { if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) return false; continue; } let a = (lo - p) / d, b = (hi - p) / d; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return false; } return true;
  }
  // how high the ground is there. Nothing at all, over the crack
  function floor(x, z, y = 0) { let h = 0; { const [a, b] = IN('crack', x, z); if (Math.abs(b - crackz(a)) < crack(a) - .8) h = -90; } for (const d of decks) { const q = d(x, z, y); if (q != null && q > h && q <= y + 2.8 && lit(x, q + .1, z, 0, 0, null, 1)) h = q; } return h; }
  // walls, posts and chairs. Push long enough at a wall and you put your hands round the star without thinking
  function bump(p) {
    push = Math.max(0, push - tm * 1.5); for (const o of solid) { if (o.off) continue; const dx = p[0] - o.x, dz = p[1] - o.z, r = who.r; if (dx * dx + dz * dz > o.far * o.far || who.y > o.y1 - 1.2 || who.y + 9 < o.y0) continue; const y = clamp(who.y + 6, o.y0 + .5, o.y1 - .5);
      if (o.r) { const d = Math.hypot(dx, dz) || 1e-5, m = o.r + r; if (d < m && lit(o.x + dx / d * o.r, y, o.z + dz / d * o.r, 0, 0, o)) { p[0] = o.x + dx / d * m; p[1] = o.z + dz / d * m; } continue; }
      const lx = dx * o.c - dz * o.n, lz = dx * o.n + dz * o.c; if (Math.abs(lx) > o.hx + r || Math.abs(lz) > o.hz + r) continue; const q = [lx + o.hx + r, o.hx + r - lx, lz + o.hz + r, o.hz + r - lz], i = q.indexOf(Math.min(...q)), n = [[-1, 0], [1, 0], [0, -1], [0, 1]][i], fx = i < 2 ? n[0] * o.hx : clamp(lx, -o.hx, o.hx), fz = i > 1 ? n[1] * o.hz : clamp(lz, -o.hz, o.hz), wx = o.x + fx * o.c + fz * o.n, wz = o.z - fx * o.n + fz * o.c, nx = n[0] * o.c + n[1] * o.n, nz = -n[0] * o.n + n[1] * o.c;
      if (!lit(wx, y, wz, nx, nz, o)) { if (o.wall && Math.abs(i < 2 ? lx : lz) < (i < 2 ? o.hx : o.hz) + .2) through = .4; continue; }
      if (o.chair) { const k = q[i] + .02; if (shove(o.chair, -nx * k, -nz * k)) continue; }
      p[0] += nx * q[i]; p[1] += nz * q[i]; const v = -(who.v[0] * nx + who.v[1] * nz); if (o.wall && v > who.speed * .5) push += tm * 2.5; } }
  function shove(c, x, z) { const X = c.x + x, Z = c.z + z; for (const o of solid) { if (o === c.s || o.off) continue; const dx = X - o.x, dz = Z - o.z; if (o.r) { if (Math.hypot(dx, dz) < o.r + 4) return false; continue; } const lx = dx * o.c - dz * o.n, lz = dx * o.n + dz * o.c; if (Math.abs(lx) < o.hx + 3.4 && Math.abs(lz) < o.hz + 3.4) return false; } c.x = X; c.z = Z; if (R.t > (c.rub || 0)) { c.rub = R.t + .24; say_(t => snd.hiss(t, .26, .05, 260 + 90 * C.rng(), 'bandpass', 2.2, .05)); } seat(c); return true; }
  function seat(c) { c.g.position.set(c.x, 0, c.z); c.g.rotation.y = c.ry; Object.assign(c.s, { x: c.x, z: c.z, c: Math.cos(c.ry), n: Math.sin(c.ry) }); }

  // ---- the star
  const sockets = [];
  function reach(out) { // where you're holding it
    const b = who.body, f = who.face, bx = Math.sin(b), bz = -Math.cos(b), rx = Math.cos(b), rz = Math.sin(b), ax = auto > .5 ? Math.sin(R.t * .7) * .35 : clamp(held && !wantUp ? 0 : pressed.x, -1, 1), ay = auto > .5 ? .1 + Math.sin(R.t * .9) * .2 : clamp(pressed.y, -1, 1); const f_ = 3.0, r_ = 2.3;
    out.set(who.p[0] + bx * f_ + rx * r_ + Math.cos(f) * ax * 3.4, who.y + 14.2 + ay * 2.4 + bob, who.p[1] + bz * f_ + rz * r_ + Math.sin(f) * ax * 3.4); const up = flare * flare; out.y += up * mix(30, 46, wide); out.x += bx * up * 8; out.z += bz * up * 8;
    // not through walls
    for (const o of solid) { if (!o.wall) continue; const dx = who.p[0] - o.x, dz = who.p[1] - o.z; if (dx * dx + dz * dz > o.far * o.far) continue; const ex = out.x - o.x, ez = out.z - o.z, ax_ = dx * o.c - dz * o.n, az = dx * o.n + dz * o.c, bx_ = ex * o.c - ez * o.n, bz_ = ex * o.n + ez * o.c, g = 1.0; if (out.y > o.y1 + 1) continue; if (o.hx > o.hz) { if (Math.abs(ax_) < o.hx + 2 && Math.abs(az) > o.hz && az * bz_ < Math.abs(az) * (o.hz + g)) { const k = (Math.abs(az) - o.hz - g) / Math.max(.01, Math.abs(az) - bz_ * Math.sign(az)); out.x = mix(who.p[0], out.x, clamp(k, 0, 1)); out.z = mix(who.p[1], out.z, clamp(k, 0, 1)); } } else if (Math.abs(az) < o.hz + 2 && Math.abs(ax_) > o.hx && ax_ * bx_ < Math.abs(ax_) * (o.hx + g)) { const k = (Math.abs(ax_) - o.hx - g) / Math.max(.01, Math.abs(ax_) - bx_ * Math.sign(ax_)); out.x = mix(who.p[0], out.x, clamp(k, 0, 1)); out.z = mix(who.p[1], out.z, clamp(k, 0, 1)); } }
    const k = cup; if (k > 0) { D.set(who.p[0] + bx * 1.9, who.y + 6.7 + bob, who.p[1] + bz * 1.9); out.lerp(D, k); } return out; }
  function ting(v) { say_(t => { snd.drum(t, .22 * v, 120); snd.play('kalimba', [69, 74, 78, 81][Math.floor(C.rng() * 4)], t, undefined, .34 * v); }); }
  function letgo(x, y, z) { mode = 'air'; socket = null; sv.set(x, y, z); away = 0; cupOn = false; }
  // throw it so that it comes down there
  function toss(p, high = 1) { const d = Math.hypot(p.x - sp.x, p.z - sp.z), g = 62, T_ = clamp(.42 + d * .0105, .5, 1.5) * high, y = p.y + 1; letgo((p.x - sp.x) / T_, (y - sp.y) / T_ + g * T_ * .5, (p.z - sp.z) / T_); say_(t => snd.whoosh(.5)); }
  function putdown() { let s = null, b = 17; for (const o of sockets) { if (o.off?.()) continue; const q = o.p(), d = Math.hypot(q.x - who.p[0], q.z - who.p[1]); if (d < b) { b = d; s = o; } } if (s) return into(s); letgo(Math.sin(who.body) * 9 + who.v[0] * .4, 3, -Math.cos(who.body) * 9 + who.v[1] * .4); chase = 0; }
  function into(s) { mode = 'fly'; socket = s; away = 0; cupOn = false; A.copy(sp); this_.from = A.clone(); s.go?.(); }
  function call() { mode = 'back'; away = 0; socket?.out?.(); socket = null; this_.from = sp.clone(); say_(t => { snd.play('kalimba', 74, t, undefined, .3); snd.play('kalimba', 81, t + .1, undefined, .26); }); }
  const this_ = { from: V() };
  function fly(dt) { // wherever it is, when it isn't in your hand
    away += dt; const G_ = 62;
    if (mode === 'air' || mode === 'floor') { const n = Math.max(1, Math.ceil(sv.length() * dt / 1.2)), h = dt / n; for (let i = 0; i < n; i++) { if (mode === 'air') sv.y -= G_ * h; sp.addScaledVector(sv, h); let g = -90; g = star_floor(sp); if (sp.y < g + 1) { sp.y = g + 1; if (sv.y < -7) { const v = Math.min(1, -sv.y / 34); ting(v); R_ *= 1 - .22 * v; sv.y *= calm ? -.3 : -.52; sv.x *= .80; sv.z *= .80; for (const s of sockets) s.near?.(); } else { sv.y = 0; mode = 'floor'; } } else if (mode === 'floor' && sp.y > g + 1.3) mode = 'air';
        for (const o of solid) { if (o.off || sp.y > o.y1 + .6 || sp.y < o.y0) continue; const dx = sp.x - o.x, dz = sp.z - o.z, r = 1; if (dx * dx + dz * dz > o.far * o.far) continue; if (o.r) { const d = Math.hypot(dx, dz) || 1e-5; if (d < o.r + r) { const nx = dx / d, nz = dz / d, v = sv.x * nx + sv.z * nz; sp.x = o.x + nx * (o.r + r); sp.z = o.z + nz * (o.r + r); if (v < 0) { sv.x -= 1.6 * v * nx; sv.z -= 1.6 * v * nz; ting(.5); } } continue; }
          const lx = dx * o.c - dz * o.n, lz = dx * o.n + dz * o.c; if (Math.abs(lx) > o.hx + r || Math.abs(lz) > o.hz + r) continue; const q = [lx + o.hx + r, o.hx + r - lx, lz + o.hz + r, o.hz + r - lz], j = q.indexOf(Math.min(...q)), m = [[-1, 0], [1, 0], [0, -1], [0, 1]][j], nx = m[0] * o.c + m[1] * o.n, nz = -m[0] * o.n + m[1] * o.c; if (o.y1 < 12 && sp.y > o.y1 - 2.2 && sv.y <= 0) { continue; } sp.x += nx * q[j]; sp.z += nz * q[j]; const v = sv.x * nx + sv.z * nz; if (v < 0) { sv.x -= 1.6 * v * nx; sv.z -= 1.6 * v * nz; if (v < -8) ting(.5); } } }
      if (mode === 'floor') { const k = Math.exp(-dt * .95); sv.x *= k; sv.z *= k; if (Math.hypot(sv.x, sv.z) < 1.2) sv.set(0, 0, 0); if (g_ < -50) mode = 'air'; }
      if (sp.y < -44) { sp.y = 92; sv.y = -20; sv.x *= .3; sv.z *= .3; const [a, b] = IN('crack', sp.x, sp.z), e = crackz(a) + (sv.z > 0 ? 1 : -1) * (crack(a) + 9); const q = W('crack', a, 0, e); sp.x = q[0]; sp.z = q[2]; C.soon(1.6, () => C.voice.once('fell', "It came down again. Lucky.", '', 3)); }
      const d = Math.hypot(who.p[0] - sp.x, who.p[1] - sp.z); if (away > .75 && d < 3.4 && Math.abs(sp.y - who.y) < 7 && (this_.left || !this_.set)) { mode = 'back'; away = 0; this_.from = sp.clone(); } if (d > 7) this_.left = true;
      // it doesn't like being left
      if (d > R_ + 74) { this_.lone = (this_.lone || 0) + dt; if (this_.lone > 2.2) { if (mode === 'floor') { const k = Math.min(1, 40 / d); sv.set((who.p[0] - sp.x) * k * .9, 21, (who.p[1] - sp.z) * k * .9); mode = 'air'; C.voice.once('lone', "It doesn't like being left.", '', 3); } } } else this_.lone = 0; }
    else if (mode === 'fly') { const q = socket.p(), k = Math.min(1, away / .62), e = k * k * (3 - 2 * k); sp.lerpVectors(this_.from, D.copy(q), e); sp.y += Math.sin(k * PI) * 7; if (k >= 1) { mode = 'in'; socket.in?.(); ting(.8); } }
    else if (mode === 'in') { sp.copy(socket.p()); socket.step?.(dt, away); }
    else if (mode === 'back') { const k = Math.min(1, away / .5), e = k * k * (3 - 2 * k); sp.lerpVectors(this_.from, reach(D), e); sp.y += Math.sin(k * PI) * 5; if (k >= 1) { mode = 'hand'; ting(.5); chase = 0; } } }
  let g_ = 0; function star_floor(p) { let h = 0; const [a, b] = IN('crack', p.x, p.z); if (Math.abs(b - crackz(a)) < crack(a)) h = -90; for (const d of decks) { const q = d(p.x, p.z, p.y); if (q != null && q > h && q <= p.y + 1.2) h = q; } for (const o of solid) if (!o.r && o.y1 < 12 && !o.off) { const dx = p.x - o.x, dz = p.z - o.z, lx = dx * o.c - dz * o.n, lz = dx * o.n + dz * o.c; if (Math.abs(lx) < o.hx && Math.abs(lz) < o.hz && o.y1 <= p.y + 1.4 && o.y1 > h) h = o.y1; } return g_ = h; }

  // ---- candles: how far each one reaches, and which of them you could see from here
  const view_ = V();
  function wicks(dt) { let n = 0; const cp = C.cam.position; C.cam.getWorldDirection(view_); cans.forEach((c, i) => { c.t += dt; const d = Math.hypot(c.p[0] - sp.x, c.p[1] + 2.6 - sp.y, c.p[2] - sp.z); if (c.on && !c.got && !covered() && !end && d < Math.min(R_ * .8, 26) && R.t > 1) { c.got = true; c.t = 0; caught(c); } if (c.got && c.on && !covered() && d < Math.max(24, R_ * .7)) fed = Math.max(fed, 1); const w = c.on ? (c.got ? c.r1 : c.r0) : 0; c.r += (w - c.r) * (1 - Math.exp(-dt * (c.on ? 2.2 : 7)));
      c.ox = L * Math.round((who.p[0] - c.p[0]) / L); c.oz = L * Math.round((who.p[1] - c.p[2]) / L); const x = c.p[0] + c.ox, y = c.p[1] + 2.75, z = c.p[2] + c.oz, dx = x - cp.x, dz = z - cp.z, q = Math.hypot(dx, dz), r = c.r * (1 + .012 * Math.sin(R.t * 9 + i * 2)) * sstep(470, 380, q); M4.makeTranslation(x, c.p[1], z); jars.setMatrixAt(i, r > .5 ? M4 : ZERO); const s = c.on ? 2.1 * (1 + .9 * Math.exp(-c.t * 2.4)) * sstep(470, 380, q) * (c.got ? 1.15 : .85) : 0; M4.compose(D.set(x, y, z), C.cam.quaternion, S3.set(s, s, s)); flames.setMatrixAt(i, M4); if (r > .5 && n < NC && !end && dx * view_.x + dz * view_.z > -c.r - 10) ca[n++].set(x, y, z, r); c.up = q; }); UN.uNC.value = n; jars.instanceMatrix.needsUpdate = flames.instanceMatrix.needsUpdate = true; }
  function caught(c) { count++; life = 1; say_(t => { snd.strike(); [62, 69, 74, 78].forEach((m, i) => snd.play('kalimba', m, t + .1 + i * .09, undefined, .3)); }); }

  // ---- things that answer
  const things = [];
  const hit = (k, x, y, z) => V(...W(k, x, y, z));
  function send(p) { if (!carried()) return false; this_.set = false; this_.left = true; toss(p); chase = R.t; return true; }
  const me = { p: () => A.set(who.p[0], who.y + 6, who.p[1]), r: 4.6, last: 1, quiet: 1, f: () => { if (carried()) { cupOn = !cupOn; } else call(); } };
  const it = { p: sp, r: () => 1.9 + 2 * flare, f: () => { if (!carried()) return call(); if (R.t < 1.2) return; const b = who.body; letgo(Math.sin(b) * 11, calm ? 9 : 25, -Math.cos(b) * 11); this_.set = true; this_.left = false; chase = 0; dropped ||= (C.soon(.9, () => C.voice.once('dropped', "I did say.", '', 2.6, true)), 1); } };

  // ---- each step
  const path = []; let pi = 0;
  function steer(s, dt) { const go = { ...s.go }; let on = false; const to = (x, z, v) => { const a = Math.atan2(x - who.p[0], -(z - who.p[1])) - who.face; go.x = Math.sin(a) * v; go.y = Math.cos(a) * v; go.run = false; return near_(a); };
    if (Math.hypot(go.x, go.y) > .1) chase = 0; else if (chase && !carried() && mode !== 'fly' && mode !== 'in' && R.t - chase > .35) { go.run = true; to(sp.x, sp.z, 1); go.run = true; on = true; } return { ...s, go, zoom: s.zoom }; }
  function anim(dt, V_) { const st = Math.min(1, V_ / 13), ph = who.gone / who.stride * PI, a = Math.sin(ph), rn = sstep(24, 36, V_), am = (.50 + .28 * rn) * st; J_[0].set(a * am, Math.max(0, -Math.cos(ph)) * (.75 + .5 * rn) * st + .04, -a * am, Math.max(0, Math.cos(ph)) * (.75 + .5 * rn) * st + .04); bob = Math.abs(Math.cos(ph)) * (.34 + .3 * rn) * st + (st < .1 ? .05 * Math.sin(R.t * 1.7) : 0);
    const b = who.body, bx = Math.sin(b), bz = -Math.cos(b), rx = Math.cos(b), rz = Math.sin(b), loc = (p, o, s) => { const x = p.x - who.p[0], y = p.y - who.y - bob, z = p.z - who.p[1]; let X = x * rx + z * rz, Z = -(x * bx + z * bz), dx = X - s * SHO[0], dy = y - SHO[1]; const l = Math.hypot(dx, dy, Z), m = Math.min(1, 4.5 / l); o.set(s * SHO[0] + dx * m, SHO[1] + dy * m, Z * m, 0); };
    const hold = carried() || mode === 'back'; if (hold) { D.copy(sp); if (flare > .05) D.lerp(A.set(who.p[0] + bx * 2.6 + rx * 2, who.y + 13, who.p[1] + bz * 2.6 + rz * 2), sstep(0, .3, flare)); D.y -= 2.6 * (1 - cup); if (cup > 0) { D.x += rx * .9 * cup; D.z += rz * .9 * cup; } loc(D, J_[1], 1); } const sw = (s, o) => o.set(s * (1.75 + .1 * a), 3.75 + .5 * Math.abs(a) * st + 1.6 * rn, s * a * (1.5 + .8 * rn) * st - .5 * st - .15, 0); if (!hold) { const o = F_[0]; sw(1, o); J_[1].lerp(o, 1 - Math.exp(-dt * 9)); } if (cup > .02) { D.copy(sp); D.x -= rx * .9; D.z -= rz * .9; loc(D, F_[1], -1); } else sw(-1, F_[1]); J_[2].lerp(F_[1], 1 - Math.exp(-dt * 11));
    J_[3].set(-.12 * a * st, .25 + 1.5 * st * (.6 + .6 * rn), .5 + st, turnedHead); J_[4].set(.10 + .32 * st * a * a - .1, .18 * a * st, mix(.02, -.16, Math.min(1, flare * 2)) + .22 * cup, .5 * st * st + .5 * rn);
    kid.position.set(who.p[0], who.y + bob, who.p[1]); kid.rotation.set(0, -b, 0); kid.rotateX(-.05 * st - .13 * rn - .10 * cup); kid.rotateZ(.025 * a * st);
    if (who.foot && V_ > 2) { const o = step_[pn++ % NP], sd = pn % 2 ? 1 : -1; Object.assign(o, { x: who.p[0] + rx * .7 * sd, z: who.p[1] + rz * .7 * sd, y: who.y + .36, a: b, t: 0 }); say_(t => snd.hiss(t, .05, .018 + .012 * rn, 420 + 160 * C.rng(), 'lowpass', .8, .01)); }
    for (let i = 0; i < NP; i++) { const o = step_[i]; o.t += dt; const s = o.t < 16 ? .72 * sstep(16, 11, o.t) : 0; if (s > 0) { Q4.setFromAxisAngle(UP, -o.a); M4.compose(D.set(o.x, o.y, o.z), Q4, S3.set(s, 1, s)); prints.setMatrixAt(i, M4); } else prints.setMatrixAt(i, ZERO); } prints.instanceMatrix.needsUpdate = true; }
  const F_ = [new THREE.Vector4(), new THREE.Vector4()];
  // the picture the star sees
  function gaze() { const r = C.I.r, sw = [], hid = []; UN.uFq.value.x = 1; UN.uFq.value.y = R_ * 1.25 + 14; const p = R.L[0].p; UN.uFs.value.set(p.x, p.y, p.z, 1); R.scene.traverseVisible(m => { if (m.isMesh && (m.layers.mask & 1) && m.material.userData.shadow) { sw.push(m, m.material); m.material = m.material.userData.shadow; } });
    for (const k in T) if (T[k].visible) { const s = SPOT[k], d = Math.hypot(T[k].position.x - p.x, T[k].position.z - p.z); if (d - s.rad > R_ * 1.15) { T[k].visible = false; hid.push(T[k]); } } UN.uFi.value = null; const was = r.getRenderTarget(); r.setRenderTarget(map); r.render(R.scene, mcam); r.setRenderTarget(was); UN.uFi.value = dt_; UN.uFq.value.x = 0; for (const g of hid) g.visible = true; for (let i = 0; i < sw.length; i += 2) sw[i].material = sw[i + 1]; }
  function page(v, out) { D.copy(v).project(C.cam); const r = u.uRes.value, p = U.uPx.value; const b = D.z > 1; out[0] = ((b ? -D.x : D.x) * .5 + .5) * r.x / p; out[1] = ((b ? -D.y : D.y) * .5 + .5) * r.y / p; return out; } const pg = [0, 0], ps = [0, 0];

  return { own: true, show: 260, press: 'star', star: sp, feet: { word: 'Walk', look: 'Drag to look' }, who,
    touch: () => [...things.filter(o => !o.on || o.on()), it, me],
    poke(h) { if (end) return true; if (!carried()) { if (mode === 'floor' || mode === 'air') { D.copy(h.sky ? F.copy(h.o).addScaledVector(h.d, 70).setY(1) : h.p); toss(D); chase = R.t; this_.set = false; } return !h.sky; } const p = h.sky ? F.copy(h.o).addScaledVector(h.d, 110).setY(1) : h.p; const d = Math.hypot(p.x - who.p[0], p.z - who.p[1]), k = Math.min(1, 95 / d); send(D.set(mix(who.p[0], p.x, k), Math.max(0, p.y), mix(who.p[1], p.z, k)).clone()); return !h.sky; },
    enter() {
      who.reset(); who.tilt = -.34; mode = 'hand'; socket = null; away = 0; life = 1; R_ = 1.5; flare = cup = 0; cupOn = false; wantUp = wasUp = false; auto = 0; held = false; drag = false; hopped = false; pressed = { x: 0, y: 0 }; chase = 0; push = through = 0; end = 0; et = 0; count = 0; dropped = 0; pi = 0; this_.set = false; this_.left = true;
      Object.assign(chairs[0], { ry: .28 + PI * .92 }); { const q = W('garden', -6, 0, GW + 13); chairs[0].x = q[0]; chairs[0].z = q[2]; } chairs.forEach(seat); for (const o of step_) o.t = 99; for (const c of cans) Object.assign(c, { on: true, got: false, r: c.r0, t: 99 });
      U.uAmb.value = .004; U.uAmbC.value.set(...WARM); u.uEdgeFade.value = 0; u.uNight.value = 1; u.uFog.value = 0; u.uAge.value = 0; u.uQuiet.value = 1; u.uPig.value = .7; u.uWob.value = 1.2; U.uRoomT.value.set(R_, 0, 1, 0); U.uTwist.value.set(calm ? 0 : 1, 1, 0, 0); U.uHoleK.value = 1; C.hero.speed = 0; smoke.visible = false; reach(sp); },
    step(dt, h, t, s) {
      auto = s.auto; tm = dt; h.speed = 0;
      // what the button's for: hold it and the star goes up. A quick press puts it down, or picks it up. Press on the star itself and you've got your hands round it
      if (s.jump) hopped = true; if (s.held && !held) { hx = s.px; hy = s.py; drag = false; this_.ht = 0; A.set(who.p[0], who.y + 7, who.p[1]); const q = page(A, pg), r = u.uRes.value, x = q[0] * U.uPx.value / r.x * 2 - 1, y = q[1] * U.uPx.value / r.y * 2 - 1, q2 = page(sp, pg), x2 = q2[0] * U.uPx.value / r.x * 2 - 1, y2 = q2[1] * U.uPx.value / r.y * 2 - 1, as = r.x / r.y; this_.on = !hopped && carried() && Math.min(Math.hypot((x - s.px) * as, (y - s.py) * .7), Math.hypot((x2 - s.px) * as, y2 - s.py)) < .16; }
      if (s.held) { this_.ht += dt; if (!hopped && Math.hypot(s.px - hx, s.py - hy) > .06) drag = true; } else { pressed.x += (s.px - pressed.x) * (1 - Math.exp(-dt * 7)); pressed.y += (s.py - pressed.y) * (1 - Math.exp(-dt * 7)); } const quick = !s.held && held && this_.ht < .26 && !drag && !s.tap; held = s.held; if (quick && !end && t > .8) { if (carried()) { this_.set = true; this_.left = false; putdown(); } else call(); } if (!s.held) hopped = false;
      const pr = held && this_.ht > .24 && !drag && !end; wantUp = pr && !this_.on && carried(); const wantCup = carried() && !end && ((pr && this_.on) || cupOn || push > .8 || through > 0); through = Math.max(0, through - dt); if (wantCup && push > .8) push = Math.max(push, .9); if (cupOn && wantUp) cupOn = false;
      // walking
      const q = steer(s, dt), slow = 1 - .35 * cup; who.speed = 21 * slow; who.step(dt, q); const V_ = Math.hypot(...who.v);
      if (who.y < -44) { who.y += 128; who.vy = -26; const [a, b] = IN('crack', ...who.p), e = crackz(a) + (who.v[1] <= 0 ? -1 : 1) * (crack(a) + 6), w = W('crack', a, 0, e); const mx = w[0] - who.p[0], mz = w[2] - who.p[1]; who.p[0] = w[0]; who.p[1] = w[2]; cam_.x += mx; cam_.z += mz; cam_.y += 128; look_.x += mx; look_.z += mz; look_.y += 128; if (carried()) { sp.x += mx; sp.y += 128; sp.z += mz; } C.voice.once('fall', "Down turns out to be up.", '', 3); }
      // round the edge of the world
      for (const [i, m] of [[0, 'x'], [1, 'z']]) { const e = who.p[i] - MID[i]; if (Math.abs(e) > L / 2 + 6) { const o = -Math.sign(e) * L; who.p[i] += o; sp[m] += o; sv; cam_[m] += o; look_[m] += o; for (const f of step_) f[m] += o; this_.from[m] += o; } }
      for (const k in T) { const s_ = SPOT[k]; T[k].position.set(s_.x + L * Math.round((who.p[0] - s_.x) / L), 0, s_.z + L * Math.round((who.p[1] - s_.z) / L)); }
      // the star, and what it costs
      flare += ((wantUp ? 1 : 0) - flare) * (1 - Math.exp(-dt * (wantUp ? 2.4 : 2.0))); cup += ((wantCup ? 1 : 0) - cup) * (1 - Math.exp(-dt * (wantCup ? 7 : 4.5))); if (wantUp && !wasUp) say_(() => snd.gust(2.4)); wasUp = wantUp;
      life = clamp(life + dt * (fed * .16 + (cup > .6 ? .09 : 0) - (1 / 130 + flare / 26)), .10, 1); fed = Math.max(0, fed - dt * 2); const base = 29 * mix(.50, 1, life), so_ = mode === 'in' ? socket.R || 0 : 0; let want = mix(so_ || base, mix(84, 128, wide), flare * flare); if (carried()) want = mix(want, 3.6, cup); R_ += (want - R_) * (1 - Math.exp(-dt * (t < 2.5 ? 2.2 : cup > .02 ? 7 : so_ ? 1.8 : 4.5)));
      if (carried()) { reach(hand); sp.lerp(hand, 1 - Math.exp(-dt * (calm ? 6 : 13))); } else fly(dt); wicks(dt); anim(dt, V_);
      const small = mix(.42, 1, Math.sqrt(life)), size = (.95 * small + .05 * Math.sin(t * 13) * (life < .3 ? 1 : .3)) * (1 + mix(1, 2, wide) * flare) * mix(1, .72, cup) * (so_ ? 1.5 : 1), power = mix(5, 11, Math.max(flare, so_ ? .6 : 0)); R.light(0, sp, WARM, power * mix(1, .8, cup), Math.max(1.5, R_ * .52), .35 * mix(1, .25, cup)); U.uRoomT.value.x = R_;
      star.position.copy(sp); star.scale.setScalar(size); rays.position.copy(sp); rays.scale.setScalar(size * (3 + .25 * Math.sin(t * 2.1)) * mix(1, .8, cup));
      string.visible = flare > .12 && carried(); if (string.visible) { const b = who.body; F.set(who.p[0] + Math.sin(b) * 2.6 + Math.cos(b) * 2, who.y + 12.4, who.p[1] - Math.cos(b) * 2.6 + Math.sin(b) * 2); D.copy(sp).sub(F); string.position.copy(F); string.scale.set(.6, D.length(), .6); string.quaternion.setFromUnitVectors(UP, D.normalize()); }
    },
    view(cam, dt, t, snap) {
      const asp = cam.aspect, tall = asp < 1 ? Math.min(1.75, 1.05 / asp) : 1, f = who.face, fx = Math.sin(f), fz = -Math.cos(f); D.set(who.p[0], who.y, who.p[1]); const sx = sp.x - D.x, sz = sp.z - D.z, sd = Math.hypot(sx, sz), w = carried() ? 0 : sstep(170, 80, sd);
      const want = 62 * who.out * tall * mix(1, mix(2.1, 2.7, wide), flare * flare) * mix(1, .80, cup) + w * sd * .62; dist += (want - dist) * (snap ? 1 : 1 - Math.exp(-dt * 2.4)); const k = snap ? 1 : 1 - Math.exp(-dt * 8), up = mix(7.5, mix(24, 40, wide), flare * flare); A.set(D.x + sx * w * .36, D.y + up, D.z + sz * w * .36); look_.x += (A.x - look_.x) * k; look_.z += (A.z - look_.z) * k; look_.y += (A.y - look_.y) * (snap ? 1 : 1 - Math.exp(-dt * (Math.abs(A.y - look_.y) > 30 ? 12 : 4)));
      const c = Math.cos(who.tilt), n = Math.sin(who.tilt), sway = calm ? 0 : 1.2 * Math.sin(t * .21); cam.position.set(look_.x - fx * c * dist + Math.cos(f) * sway, Math.max(2.5, look_.y - n * dist), look_.z - fz * c * dist + Math.sin(f) * sway); cam.up.set(0, 1, 0); cam.fov = 40; cam.lookAt(look_.x + fx * 6, look_.y + (tall > 1 ? -3 : 1.5), look_.z + fz * 6); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); rays.quaternion.copy(cam.quaternion); smoke.quaternion.copy(cam.quaternion);
      page(sp, pg); if (snap) { ps[0] = pg[0]; ps[1] = pg[1]; } const e = carried() ? 1 : 1 - Math.exp(-dt * 6); ps[0] += (pg[0] - ps[0]) * e; ps[1] += (pg[1] - ps[1]) * e; U.uRoomU.value.x = ps[0]; U.uRoomU.value.y = ps[1]; res.value.copy(u.uRes.value); cam.getWorldDirection(view_); UN.uFq.value.w = view_.dot(D.set(who.p[0], who.y + 6, who.p[1]).sub(cam.position)) - 2;
    },
    at: (k, x, z, f = 0) => { const q = W(k, x, 0, z); who.p[0] = q[0]; who.p[1] = q[2]; who.face = who.body = f - SPOT[k].ry; if (carried()) { reach(sp); } },
    peek: () => ({ mode, p: who.p.map(v => +v.toFixed(1)), y: +who.y.toFixed(1), R: +R_.toFixed(1), life: +life.toFixed(2), cup: +cup.toFixed(2), count, sp: sp.toArray().map(v => +v.toFixed(1)) }),
    shadow: () => { gaze(); return null; } };
}
