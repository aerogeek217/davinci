// Other people's printing. A world sets info.hand to one of these, or brings its own, and the drawing pass changes its manners.
//   id     a name, so the shader's only made once. Different settings need different names
//   u      your own uniforms, if you've got any
//   head   GLSL: declarations and functions
//   tone   GLSL: runs before anything's coloured. Change hatch, chalk (0 to 1), ln (outlines), L and Lw (light), c.rgb (pigment). z<=0 or sky means nothing there
//   block  GLSL: the flat colours are down, the pen isn't. Change col
//   last   GLSL: everything's drawn. Change col
//   edge   GLSL: instead of the torn paper edge. Write into col
// To hand: px (pen-sized pixels), vUv, uv0, uRes, uPx, uAsp, uTime, uPal[5] (dark to light), pp (paper: grain, cloud, stains, creases), ink functions line() vn() fbm() h21().

// tone as dots on a slanted grid, the way cheap comics did it. n: dots across the short side
export const dots = (n = 110, a = .4) => ({ id: `dots${n}_${a}`,
  tone: `{float n_=${n.toFixed(1)}/min(uAsp,1.);mat2 r_=mat2(${Math.cos(a).toFixed(4)},${Math.sin(a).toFixed(4)},${(-Math.sin(a)).toFixed(4)},${Math.cos(a).toFixed(4)});vec2 g_=r_*(vUv*vec2(uAsp,1.))*n_;float t_=clamp(1.-Lw,0.,1.);
    float rad=.72*sqrt(smoothstep(.12,.98,t_));float d_=length(fract(g_)-.5),w_=fwidth(g_.x)+fwidth(g_.y);hatch=sky?0.:smoothstep(rad+w_*.5,rad-w_*.5,d_)*step(.06,rad)*.55;chalk=0.;}` });

// tone as level lines that swell where it's dark, like the face on a banknote. n: lines down the page
export const rules = (n = 150, bend = 0) => ({ id: `rules${n}_${bend}`,
  tone: `{float y_=vUv.y*${n.toFixed(1)}+${bend.toFixed(2)}*(L*3.+vn(px*.006)*2.);float t_=clamp(1.-Lw,0.,1.);float w_=.46*smoothstep(.05,1.,t_);float d_=abs(fract(y_)-.5),a_=fwidth(y_);hatch=smoothstep(w_+a_*.6,w_-a_*.6,d_)*step(.03,w_);chalk=0.;}` });

// a clean white margin with square corners, like a poster or a postcard. w: how wide, as a part of the short side
export const margin = (w = .035, r = 0) => ({ edge: `{vec2 h_=vec2(uAsp,1.)*.5,q_=abs(vUv-.5)*vec2(uAsp,1.)-h_+${w.toFixed(4)}*min(uAsp,1.)+${r.toFixed(4)};float d_=length(max(q_,0.))+min(max(q_.x,q_.y),0.)-${r.toFixed(4)};float a_=fwidth(d_);col=mix(col,uPal[4]*(.97+.05*pp.r),smoothstep(-a_,a_,d_));}` });
// the picture runs right to the edge of the screen
export const bleed = { edge: ' ' };

// put two or three together: hand('mine', dots(), margin())
export const hand = (id, ...parts) => parts.reduce((o, p) => { for (const k of ['head', 'tone', 'block', 'last', 'edge']) if (p[k]) o[k] = k === 'edge' ? p[k] : (o[k] || '') + p[k]; Object.assign(o.u, p.u); return o; }, { id, u: {} });
