// What things are made of, all drawn with the same pen. Each mesh only compiles
// the surfaces it uses. A surface sets: alb (how light), ink (drawn detail),
// pig/pa (pigment and how much), emis (glows by itself), hs/sp/hp/hd (hatching).
export const K = { PLAIN: 0, WOOD: 1, LINEN: 2, ROPE: 3, METAL: 4, WAX: 5, PAGE: 6, LEATHER: 7, STONE: 9, FLOOR: 10, GLASS: 11, FLAME: 12, HEART: 13, TOWER: 14, FIGURE: 15, VOID: 16, BONE: 18, HILL: 19, TABLE: 20, INK: 21, VAULT: 22, TILES: 23, BIRD: 24, WORDS: 25, STARS: 26, ROCK: 27, WATER: 28, TRAIL: 29, MIRROR: 30, GOLD: 31, HOUSE: 32, BODY: 33, DOME: 34, CHALK: 35, FIELD: 36, SEABED: 37, PLASTER: 38, SHAFT: 39, GLOBE: 40, BEAST: 41, LETTER: 42, BREAD: 43 };

const grain = `float g=vn(vec2(uv.x*.9,uv.y*9.+vn(vec2(uv.x*.6,3.))*2.+vK.y));float gr=abs(fract(g*5.)-.5);ink=line(gr,.05)*.55*smoothstep(.35,.6,vn(vec2(uv.x*2.3,uv.y*5.)));
  vec2 kn=vec2(uv.x*.45,uv.y*2.)+vK.y*.37;vec2 kc=h22(floor(kn))-.5;float kd=length((fract(kn)-.5-kc*.5)*vec2(1.6,1.));if(h21(floor(kn)+3.)>.7)ink=max(ink,line(abs(fract(kd*9.)-.5),.10)*smoothstep(.34,.1,kd)*.8);`;

export const SURF = {
  0: `alb=.9;`,
  1: grain + `alb=.70-.16*g;pig=vec3(.86,.62,.36);pa=.34;
    #ifdef WING
    alb=.90-.16*g;ink*=smoothstep(12.,5.,vZ);lineS=.55;hs=.45;wrapL=.4;pa=.55;
    #endif`,
  2: `vec2 w=vO.xz*22.;float we=max(line(abs(fract(w.x+vn(w*.2)*.3)-.5),.09),line(abs(fract(w.y+vn(w*.2+9.)*.3)-.5),.09));float near=smoothstep(26.,7.,vZ);ink=we*.24*near;
    float st=vn(vO.xz*.9)+.5*vn(vO.xz*2.7);alb=.97-.20*smoothstep(.75,1.15,st);float e=min(uv.y,1.-uv.y);ink=max(ink,line(abs(e-.055),.006)*step(.35,fract(uv.x*34.))*.8*near);trans=.55;
    pig=vec3(1.,.90,.70);pa=.25;sp=4.6;
    #ifdef WING
    // the cloth keeps a souvenir from everywhere it has been
    int pn=int(vK.w+.5);float sk=pn<12?uSkin[pn]:0.;float amt=fract(sk)*1.02;int S=int(floor(sk));if(S>0){float rv=smoothstep(amt+.02,amt-.06,vn(uv*7.+vK.y)*.6+.4*uv.y);vec3 P2=vec3(1.);float a2=alb,i2=0.,e2=0.;
      if(S==1){float ln=line(abs(fract(uv.y*13.)-.5),.05);i2=ln*step(.35,vn(vec2(uv.x*24.,floor(uv.y*13.)*3.)))*.8;P2=vec3(1.,.9,.7);}
      else if(S==2){P2=vec3(1.,.55,.16);float dr=vn(vec2(uv.x*22.,uv.y*2.));a2=.75+.3*dr;e2=.22*dr*uv.y;}
      else if(S==3){vec2 q=uv*vec2(3.,7.);q.x+=mod(floor(q.y),2.)*.5;vec2 f=fract(q)-.5;float dm=abs(f.x)+abs(f.y);float h=h21(floor(q)+vK.y+step(.5,dm)*7.);P2=h<.3?vec3(.10,.22,.85):h<.55?vec3(.92,.07,.08):h<.75?vec3(1.,.70,.12):h<.9?vec3(.06,.48,.26):vec3(.95,.92,.8);i2=max(line(abs(dm-.5),.05),line(.5-max(abs(f.x),abs(f.y)),.04));a2=.8;e2=.16;}
      else if(S==4){vec2 q=floor(uv*vec2(4.,9.));a2=mod(q.x+q.y,2.)>.5?.22:.96;}
      else if(S==5){float r=length(uv-vec2(.5,0.));i2=line(abs(fract(r*9.)-.5),.07);a2=.30;P2=vec3(.35,.55,.62);}
      else if(S==6){float t=uv.y*18.;float s1=sin(t)*.32,s2=-s1;float x=uv.x-.5;i2=max(line(abs(x-s1),.035),line(abs(x-s2),.035));i2=max(i2,step(abs(x),abs(s1))*line(abs(fract(t*.9)-.5),.07));}
      else if(S==7){vec2 q=uv*vec2(5.,12.);vec2 c=floor(q);vec2 o=h22(c+vK.y);float d=length(fract(q)-.2-.6*o);P2=vec3(.16,.22,.42);a2=.34;e2=smoothstep(.14,.02,d)*.9;P2=mix(P2,vec3(1.,.85,.5),step(d,.14));}
      else if(S==8){vec2 q=uv*vec2(5.,11.);q.x+=mod(floor(q.y),2.)*.5;vec2 f=fract(q)-vec2(.5,.9);float d=length(f*vec2(1.,.8));i2=max(line(abs(d-.55),.05),line(abs(f.x),.03)*step(d,.55));a2=.9-.4*step(.42,d);}
      else if(S==9){float r=0.;vec2 q=uv*vec2(5.,10.);vec2 c=floor(q);float d=length(fract(q)-.5-.2*(h22(c)-.5));i2=line(abs(d-.33),.05)+line(d,.06);a2=.8;}
      alb=mix(alb,a2,rv);ink=mix(ink,min(1.,i2),rv);pig=mix(pig,P2,rv);pa=mix(pa,S==3||S==7?.95:.6,rv);emis+=e2*rv;ink=max(ink,smoothstep(.10,.0,abs(vn(uv*7.+vK.y)*.6+.4*uv.y-amt+.02))*step(amt,.99)*.8);}
    #endif`,
  3: `
    #ifdef WING
    lineS=.35;hs=.4;
    #endif
    float a=fract(uv.x*9.+uv.y*2.);ink=line(abs(a-.5),.10)*.85*smoothstep(60.,20.,vZ);alb=.74;pig=vec3(.95,.80,.55);pa=.2;`,
  4: `
    #ifdef WING
    lineS=.4;
    #endif
    alb=.62;spec=1.;pig=vec3(.95,.72,.34);pa=.4;float wr=vn(vO.xz*3.+vO.y*5.);alb-=.2*smoothstep(.6,.8,wr);`,
  5: `float dr=vn(vec2(uv.x*46.,uv.y*2.2));alb=.95-.10*dr;pig=vec3(1.,.88,.64);pa=.35;emis=.03;hs=.62;sp=5.8;wrapL=.38;hd=normalize(vec3(.8,.42,.42));`,
  // a manuscript page: red is ink, green is stain, blue is the order it was written in
  6: `vec3 t=texture(uPage,uv).rgb;float shown=smoothstep(t.b-.03,t.b+.01,uRoomU.x*1.05);ink=min(1.,(1.-t.r)*1.25)*shown;alb=.94-.30*(1.-t.g);pig=vec3(.86,.60,.34);pa=(1.-t.g)*.8+.12;hs=.8;hp=vP;sp=6.5;hd=normalize(vec3(.8,.1,-.62));`,
  7: `alb=.30;pig=vec3(.70,.30,.18);pa=.6;spec=.3;`,
  9: `
#ifdef GLAZED
if(pane(vP).a>.5)discard;
#endif
float r=floor(vP.y/2.4);vec2 q=vec2((abs(n.x)>.6?vP.z:vP.x)/4.6+mod(r,2.)*.5,vP.y/2.4);vec2 f=abs(fract(q)-.5);float jt=max(line(.5-f.x,.010),line(.5-f.y,.020));
    ink=jt*.5*step(.32,vn(q*3.));alb=.86-.12*h21(floor(q)+vK.y)-.12*fbm(vP.xz*.1+vP.y*.13);hp=vP;float ch=vn(vP.zy*1.7+vP.x);ink=max(ink,smoothstep(.80,.86,ch)*.5);`,
  10: `vec2 q=vP.xz/uTile.x;vec2 c=floor(q),f=fract(q)-.5;float ck=mod(c.x+c.y,2.);float ve=abs(fbm(vP.xz*.11+h21(c)*9.)-.5);alb=mix(.95,uTile.y,ck);
    float ins=max(abs(f.x),abs(f.y));float dm=abs(f.x)+abs(f.y);if(ck<.5&&dm<.24)alb=.36;ink=line(abs(ins-.485),.008)*.8+line(ve,.012)*.5+line(abs(dm-.24),.008)*(1.-ck)*.7+line(abs(ins-.44),.004)*.5;spec=.55;hp=vP;`,
  11: `vec4 g=pane(vP);if(g.a<.5)discard;float s=.42+.58*smoothstep(-.35,.35,sign(vP.x)*uSun.x);pig=g.rgb*1.05+.02;pa=1.;emis=(.10+1.5*pow(max(max(g.r,g.g),g.b),.9))*s*(.8+.35*uBeat);alb=.1;hs=0.;lineS=.4;`,
  12: `float f=1.-abs(dot(vn_,vec3(0,0,1)));float a=uv.y;emis=mix(3.2,.75,f*f);emis*=smoothstep(.0,.16,a)*.75+.25;pig=mix(vec3(1.,.93,.66),vec3(1.,.50,.13),smoothstep(.25,.95,f+a*.25));pa=.9;hs=0.;lineS=.35;ink=line(abs(fract((f*.9+a*.35)*4.)-.5),.03)*.35*step(.35,f);`,
  // one pane of the glass heart; uv.x is how far in from the lead
  13: `float h=vK.z;pig=h<.46?mix(vec3(.80,.04,.05),vec3(.95,.12,.08),h*2.):h<.62?vec3(.98,.36,.06):h<.74?vec3(1.,.74,.20):h<.88?vec3(.10,.22,.78):vec3(.56,.06,.40);pa=1.;float sd=vn(vO.xy*2.+vO.z*3.);emis=(.34+1.35*uBeat*(.4+.7*h31(vec3(idv,1.,2.)))+.3*sd)*(.72+.28*smoothstep(0.,.35,uv.x));hs=0.;alb=.12;spec=.7;ink=line(abs(uv.x-.16),.012)*.5;`,
  // towers of wax with small windows
  14: `vec2 q=vec2(uv.x*18.,vO.y);vec2 c=vec2(q.x,q.y*.30);vec2 f=fract(c)-.5;float ar=length(vec2(f.x,max(0.,f.y-.12)*1.4));float win=step(ar,.17)*step(-.26,f.y)*step(.60,h21(floor(c)+vK.y*3.))*step(abs(n.y),.5);float fr=line(abs(ar-.22),.03)*step(-.30,f.y)*step(.60,h21(floor(c)+vK.y*3.))*step(abs(n.y),.5);
    alb=.93-.12*vn(vec2(q.x*4.,vO.y*.2));alb=mix(alb,.05,win);emis=win*step(.45,h21(floor(c)+7.+vK.y))*.9;pig=mix(vec3(1.,.87,.62),vec3(1.,.66,.25),win);pa=.35+win*.5;hp=vP;hd=normalize(vec3(.35,.9,.2));wrapL=.38;ink=fr*.6;float bd=abs(fract(vO.y*.055)-.5);ink=max(ink,line(bd,.012)*.6);`,
  // painted figures stood up off the wall: four pictures in one (tone, line, depth, outline)
  15: `vec2 q=vec2(uv.x,1.-uv.y);float m=texture(uRelief,vec2(q.x*.5+.5,1.-(q.y*.5+.5))).r;if(m<.5)discard;float t=texture(uRelief,vec2(q.x*.5,1.-q.y*.5)).r;float li=texture(uRelief,vec2(q.x*.5+.5,1.-q.y*.5)).r;
    float tn=smoothstep(.10,.80,t);alb=.25*tn;lift=uGlow*(.06+.86*tn);ink=smoothstep(.40,.75,li)*.9*smoothstep(.85,.35,t);lineS=.9;hs=.55;sp=3.6;hp=vec3(uv*6.,0.);`,
  16: `alb=0.;hs=0.;lineS=0.;`,
  18: `float st=vn(vec2(uv.x*1.1,uv.y*7.));ink=line(abs(fract(st*4.)-.5),.045)*.35;float pit=vn(vP.xy*2.3+vP.z);alb=.96-.12*smoothstep(.55,.85,pit);hp=vP;pig=vec3(1.,.93,.80);pa=.2;`,
  19: `vec3 q=vP*.035;alb=.92-.12*fbm(q.xz*2.+q.y);hp=vP;sp=6.4;hd=normalize(vec3(.6,.75,.2));pig=vec3(1.,.90,.70);pa=.2;`,
  20: `float b=floor(vP.z/uTile.x);float g=vn(vec2(vP.x*.10,vP.z*14.4/uTile.x+vn(vec2(vP.x*.07,b))*3.));ink=line(abs(fract(g*7.)-.5),.06)*.6;alb=.26-.1*g;ink=max(ink,line(abs(fract(vP.z/uTile.x)-.5),.012));pig=vec3(.62,.34,.17);pa=.75;spec=.35;hp=vP;hd=normalize(vec3(.5,.2,.8));`,
  21: `alb=.02;pig=vec3(.3,.2,.15);pa=.4;hs=0.;lineS=0.;ink=1.;`,
  22: `alb=.90-.45*uv.x;hp=vP;float ve=abs(fbm(vP.xz*.3+vP.y*.2)-.5);ink=line(ve,.008)*.3;pig=mix(vec3(1.),vec3(.95,.72,.34),step(.8,uv.y));pa=.6*step(.8,uv.y);emis=.10*step(.8,uv.y);`,
  23: `vec2 q=uv*vec2(1.,1.);float r=floor(q.y*2.);float x=fract(q.x*3.+mod(r,2.)*.5)-.5;float y=fract(q.y*2.);alb=.72-.22*h21(vec2(floor(q.x*3.+mod(r,2.)*.5),r)+vK.y);ink=max(line(abs(y-.08-.25*x*x*4.*.5),.05),line(.5-abs(x),.05)*.7)*smoothstep(160.,30.,vZ);pig=vec3(.92,.50,.28);pa=.55;hs=.8;wrapL=.3;`,
  24: `alb=vK.z>0.?vK.z:.22;pig=vec3(.75,.55,.40);pa=.4;hs=0.;lineS=vZ<60.?.6:0.;trans=.3;`,
  25: `float a=texture(uWords,uv).r;if(a<.45)discard;alb=.06;ink=1.;hs=0.;lineS=0.;pa=.5;pig=vec3(.5,.3,.2);`,
  // the inside of a painted sky
  26: `vec3 d=normalize(vP);float la=asin(d.y),lo=atan(d.z,d.x);vec2 q=vec2(lo*7.,la*9.);vec2 c=floor(q);vec2 o=.2+.6*h22(c);float m=h21(c+5.);float dd=length((fract(q)-o)*vec2(cos(la)*1.28,1.));float an=atan(fract(q.y)-o.y,(fract(q.x)-o.x)*1.28);float R=.03+.11*m*m;float star=smoothstep(R,R*.55,dd*(1.25+.55*cos(an*(m>.5?8.:5.))));
    float gl=line(abs(fract(lo*24./6.28318)-.5),.006)+line(abs(fract(la*12./3.14159)-.5),.006);float ec=line(abs(d.y-.38*sin(lo+.6)),.005)+line(abs(d.y-.38*sin(lo+.6)-.05),.003)+line(abs(d.y-.38*sin(lo+.6)+.05),.003);
    alb=.02;lift=.17;pig=vec3(.34,.46,.80);pa=.85;
    // figures in the stars, joined up by somebody with a ruler
    vec2 g2=vec2(lo*3.2,la*4.2),c2=floor(g2);float jn=0.;for(int k=0;k<4;k++){vec2 a0=c2+vec2(float(k%2),float(k/2));for(int e=0;e<2;e++){vec2 b0=a0+(e==0?vec2(1.,h21(a0)>.5?1.:0.):vec2(h21(a0+3.)>.5?-1.:0.,1.));float on_=step(.46,h21(a0+b0*1.7));vec2 A_=a0+.2+.6*h22(a0),B_=b0+.2+.6*h22(b0),pa_=g2-A_,ba_=B_-A_;float hh=clamp(dot(pa_,ba_)/dot(ba_,ba_),0.,1.);jn=max(jn,on_*line(length(pa_-ba_*hh),.006)*step(.06,hh)*step(hh,.94));}}
    ink=-min(1.,ec*.45+jn*.55);emis=star*.9;pig=mix(pig,vec3(1.,.84,.45),star);hp=vP;hs=.34;sp=8.;hd=normalize(cross(d,vec3(.1,.2,1.)));lineS=0.;chk=0.;`,
  27: `float st=fbm(vP.xz*.05+vP.y*.02);alb=.98-.16*st;hp=vP;sp=5.2;hd=normalize(vec3(.12,.97,.20));float ly=fract(vP.y*.07+fbm(vP.xz*.03)*2.);ink=line(abs(ly-.5),.02)*.35*step(.60,vn(vP.xz*.12+vP.y*.09));pig=mix(vec3(.80,.66,.44),vec3(.44,.66,.70),smoothstep(170.,420.,vZ));pa=.85;`,
  28: `float cr=vn(vec2(vP.x*.05+uTime*.12,vP.z*.02))*2.;ink=strokes(vP.z+cr+sin(uTime*.6)*.4,vP.x,.30+.35*smoothstep(.4,.75,vn(vec2(vP.x*.018+uTime*.05,vP.z*.05))),6.5,3.)*.85;alb=.80;pig=vec3(.42,.70,.74);pa=.75;hs=.35;hp=vP;spec=.4;`,
  // the line you leave behind you; it dries from wet black to brown, or turns to gold
  29: `float a=uv.x;float ed=1.-abs(uv.y);float dry=smoothstep(.15,.9,a);if(ed<.35*vn(vec2(a*90.,uv.y*3.))||vn(vec2(a*36.,uv.y*2.6+7.))<dry*.62)discard;alb=.05;emis=0.;lift=.03;ink=0.;hs=0.;lineS=0.;chk=0.;if(vK.w>.5){lift=0.;alb=.3;emis=.55+.5*vn(vec2(a*90.-uTime*2.,1.))+.4*ed;pig=vec3(1.,.74,.26);pa=1.;}`,
  30: `vec3 r=reflect(normalize(vP-uCam),n);float w=vn(r.xy*3.+uTime*.05)*.5+vn(r.yz*7.)*.3;emis=.35+.9*smoothstep(.2,.95,w+.35*r.y);pig=vec3(.80,.88,.95);pa=.5;hs=0.;ink=line(abs(fract(length(uv-.5)*7.-uTime*.4)-.5),.03)*.35;lineS=.8;`,
  31: `float w=vn(vO.xy*4.+vO.z*3.);alb=.55;spec=1.2;emis=.13+.16*w;pig=vec3(1.,.76,.30);pa=.95;hs=.5;chk=0.;`,
  // plastered house walls: quoins, shuttered windows, a door, damp
  32: `vec2 q=uv;vec2 c=floor(q),f=fract(q)-.5;bool gd=vK.w>.5;float dp=fbm(vP.xz*.5+vP.y*.7+vK.y);alb=.93-.20*smoothstep(.45,.75,dp);pig=h11(vK.y)<.5?vec3(1.,.86,.62):vec3(.97,.74,.56);pa=.42;wrapL=.30;hd=normalize(vec3(.35,.9,.2));
    if(abs(n.y)<.5&&vZ<260.){float hh=h21(c+vK.y);bool door=c.y<.5&&hh>.72;vec2 g=f-vec2(0.,door?-.16:.03);vec2 sz=door?vec2(.17,.34):vec2(.13,.22);float top=max(0.,g.y-sz.y*.55);float wn=max(abs(g.x)-sz.x,length(vec2(g.x*.9,top*1.3))-sz.x*1.0);wn=max(wn,-g.y-sz.y);if(hh>.18){float in_=step(wn,0.);alb=mix(alb,door?.22:.07,in_);ink=max(line(abs(wn-.02),.012),in_*(door?line(abs(fract(g.x*18.)-.5),.10)*.6:max(line(abs(g.x),.008),line(abs(g.y-.02),.010))));
      float sh=step(abs(abs(g.x)-sz.x-.075),.055)*step(abs(g.y),sz.y*.95)*(door?0.:step(.45,hh));alb=mix(alb,.55,sh);ink=max(ink,sh*line(abs(fract(g.y*26.)-.5),.14)*.7);pig=mix(pig,vec3(.58,.62,.42),sh);emis=in_*(door?0.:step(.62,h21(c+vK.y*1.7+3.)))*.85;pig=mix(pig,vec3(1.,.62,.22),step(.01,emis));}
      ink=max(ink,line(abs(fract(q.y+.02)-.5)-.47,.012)*.3);}hp=vP;`,
  33: `alb=vK.z>0.?vK.z:.82;pig=vec3(.94,.74,.52);pa=.35;if(alb>.965){alb=.8;pig=vec3(.95,.10,.06);pa=1.;}else if(alb>.93)alb=1.;else if(alb<.6){pig=vec3(.36,.46,.72);pa=.7;alb+=.12;}lineS=.6;hs=.9;sp=4.2;wrapL=.2;hp=vO*1.0;hd=normalize(vec3(.5,.75,.43));`,
  34: `float rb=uv.x;vec2 q=vec2(uv.x*9.,uv.y*30.);float r=floor(q.y);float x=fract(q.x+mod(r,2.)*.5)-.5;ink=max(line(abs(fract(q.y)-.12-.4*x*x),.05),line(.5-abs(x),.04)*.7)*smoothstep(140.,30.,vZ)*.8;alb=.62-.12*h21(vec2(floor(q.x+mod(r,2.)*.5),r));pig=vec3(.95,.42,.22);pa=.75;wrapL=.35;trans=.35;emis=.05+.10*uBeat;hs=.8;`,
  35: `alb=.2;hs=0.;ink=-1.;lift=.98;lineS=0.;pig=vec3(1.,.96,.88);pa=.3;`,
  36: `float st=fbm(vP.xz*.03);alb=.95-.22*smoothstep(.45,.6,st);hp=vP;sp=6.8;hs=uTile.x;hd=normalize(vec3(.6,.2,.75));pig=mix(vec3(.90,.72,.38),vec3(.62,.72,.44),smoothstep(.35,.6,fbm(vP.xz*.012+4.)));pa=.75;float tuft=vn(vP.xz*1.3);ink=smoothstep(.78,.82,tuft)*.5*smoothstep(90.,20.,vZ);
    // a shadow that says something, if you've a glass to read it with
    if(uRoomT.w>0.){vec2 q=(vP.xz-uRoomT.xy)/uRoomT.z+.5;if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.){float N=float(textureSize(uPage,0).x);vec2 c=floor(q*N);float b=texelFetch(uPage,ivec2(c),0).r;float on=step(h21(c+3.)*.9+.05,uRoomT.w);vec2 f=abs(fract(q*N)-.5);if(b*on>.5){alb=.03;ink=0.;hs=0.;}else hs*=1.-uRoomT.w;}}`,
  // the closer you look, the less there is
  41: `vec2 q=vec2(uv.x,1.-uv.y);float m=texture(uRelief,vec2(q.x*.5+.5,1.-(q.y*.5+.5))).r;if(m<.5)discard;float t=texture(uRelief,vec2(q.x*.5,1.-q.y*.5)).r;float li=texture(uRelief,vec2(q.x*.5+.5,1.-q.y*.5)).r;float far=smoothstep(uTile.x,uTile.y,vZ);
    alb=mix(.97,.16+.90*smoothstep(.12,.74,t),far);ink=smoothstep(.42,.75,li)*smoothstep(.95,.45,t)*far*.9;hs=.5;sp=6.;hp=vec3(uv*90.,0.);wrapL=.5;pig=vec3(.98,.90,.74);pa=.2;`,
  // paper with a letter written on it
  42: `float st=fbm(vP.xz*.012);vec4 w=texture(uPage,vP.xz/uTile.x);alb=.97-.10*st;ink=w.r*smoothstep(420.,60.,vZ)*.62;hp=vP;sp=7.;hs=.55;hd=normalize(vec3(.6,.2,.75));pig=vec3(1.,.93,.78);pa=.25;`,
  43: `float cr=vO.x*.9+.35*vO.z;float ct=smoothstep(.10,.03,abs(fract(cr*1.7+.5)-.5)*.6)*smoothstep(-.1,.25,vO.y)*smoothstep(.75,.5,abs(vO.z));float fl=fbm(vO.xz*5.+vO.y*3.);alb=mix(.60-.22*fl,.98,ct);pig=mix(vec3(.80,.46,.18),vec3(1.,.92,.72),ct);pa=.9;ink=max(line(abs(ct-.5),.10)*.8,.5*step(.74,vn(vO.xz*13.+vO.y*9.)));hs=.8;sp=4.6;hd=normalize(vec3(.7,.5,.5));`,
  37: `float st=fbm(vP.xz*.03);float rp=vn(vec2(dot(vP.xz,vec2(.8,.6))*.28+st*5.,dot(vP.xz,vec2(-.6,.8))*.03));alb=.80-.20*st;ink=line(abs(fract(rp*3.)-.5),.04)*.4;hp=vP;sp=6.6;hs=.7;pig=vec3(.62,.78,.80);pa=.55;`,
  39: `float r=length(vO.xz);float l=fract(vO.y*.35);alb=.93;vec2 q=vec2(atan(vP.z,vP.x)*uTile.x,vP.y*uTile.y);float jt=line(abs(fract(q.y)-.5)-.488,.006);alb-=.12*smoothstep(.5,.8,fbm(vec2(q.x*.7,vP.y*.08)));hp=vP;sp=6.4;hs=.7;hd=normalize(vec3(.35,.86,.36));pa=.1;pig=vec3(1.,.92,.8);`,
  40: `vec3 d=normalize(vO);float lo=atan(d.z,d.x),la=asin(d.y);float lnd=fbm(d.xy*2.3+d.z*1.7+3.)+.35*fbm(d.yz*6.);float sea=smoothstep(.66,.64,lnd);float cs=line(abs(lnd-.65),.008);float wv=line(abs(fract(lnd*26.)-.5),.10)*sea*smoothstep(.40,.60,lnd);float gr=line(abs(fract(lo*12./6.28318)-.5)-.492,.004)+line(abs(fract(la*6./3.14159)-.5)-.488,.006);alb=mix(.95,.62,sea);pig=mix(vec3(1.,.86,.58),vec3(.55,.70,.80),sea);pa=.8;ink=max(cs,max(wv*.6,gr*.5));hs=.9;`,
  38: `float st=fbm(vP.xz*.08+vP.y*.06);alb=.93-.14*smoothstep(.4,.7,st);float ck=abs(vn(vP.zy*.35+vP.x*.35+3.)-.5);ink=line(ck,.005)*.3*step(.62,vn(vP.xy*.2+vP.z*.2));hp=vP;sp=5.8;pig=vec3(1.,.90,.72);pa=.22;`,
};
// the same outlines, for the shadow pass
export const SURF_DISCARD = {
  11: `discard;`, 12: `discard;`, 16: `discard;`, 29: `discard;`, 30: `discard;`,
  15: `vec2 q=vec2(uv.x,1.-uv.y);if(texture(uRelief,vec2(q.x*.5+.5,1.-(q.y*.5+.5))).r<.5)discard;`,
  41: `discard;`,
  25: `if(texture(uWords,uv).r<.45)discard;`,
};
