// Everyone in here has an opinion. The good lines are Leonardo's own.
import { V } from './build.js';
import { PRINTS } from './ink.js';
const L = 'Leonardo';
export const ARRIVE = {
  city: [["A city made of wax. Keep your linen from the flames."], ["Still burning."]],
  nave: [["How could you describe this heart in words, without filling a whole book?", L], ["The organ here is an organ."]],
  hall: [["Perspective is the bridle and rudder of painting.", L], ["All lines run to one point. Mind you do not."]],
  sea: [["Observe the motion of water, how like it is to that of hair.", L], ["Brunelleschi would tell no man how his domes stay up."]],
  stair: [["Two may climb this stair together and never meet."], ["Which way is down? Ask again when you have turned round."]],
  orrery: [["The sun does not move.", L], ["Round again."]],
  flock: [["So many birds, and not one will sit still for the painter."], ["They have been practising."]],
  word: [["The painter never saw the beast. He had a letter, and made do."], ["He sold a great many of them, all the same."]],
  page: [null, ["Home again. The ink is dry."]],
};
export class Voice {
  constructor(el) { this.el = el; this.q = []; this.t = 0; this.on = false; this.said = new Set(); this.rest = 0; this.bit = {}; }
  say(text, who = '', hold = 0, now = false) { const o = { text, who, hold: hold || 2.6 + text.length * .06 }; if (now) { this.q = [o]; this.t = 0; this.rest = 0; } else if (this.q.length < 2) this.q.push(o); }
  once(k, ...a) { if (this.said.has(k)) return false; this.said.add(k); this.say(...a); return true; }
  room(k, n) { this.q = []; if (this.on) this.t = 0; this.at = 0; this.rest = 0; this.bit = {}; const a = ARRIVE[k]?.[Math.min(n - 1, 1)]; if (a && (n <= 2 || Math.random() < .3)) this.first = a; else this.first = null; }
  step(dt, G) {
    this.at += dt; this.rest -= dt; if (this.first && this.at > 2.2) { this.say(...this.first); this.first = null; } this.gossip(G);
    this.t -= dt; if (this.t > 0) return; if (this.on) { this.el.classList.remove('up'); this.on = false; this.t = .7; this.rest = 1.5; return; } this.t = 0; if (this.rest > 0) return;
    const o = this.q.shift(); if (!o) return; this.el.textContent = ''; if (o.who) { const s = document.createElement('span'); s.className = 'who'; s.textContent = o.who; this.el.append(s); } const p = document.createElement('span'); p.textContent = o.text; this.el.append(p); this.el.style.width = ''; const g = document.createRange(); g.selectNodeContents(p); let w = 0; for (const q of g.getClientRects()) w = Math.max(w, q.width); if (w > 60) this.el.style.width = Math.ceil(w + 6) + 'px'; this.el.classList.add('up'); this.on = true; this.t = o.hold; const now = performance.now(); this.look = [now, now + 2400]; if (!G.cur().own) G.sound.scratch(o.text.length); }
  // light letters or dark ones? Straight after a frame's drawn, look at what's behind the words. Once as they come up, and again a bit later in case the view's moved on
  sit(G, gl) {
    if (!this.on || !this.look?.length || performance.now() < this.look[0]) return; this.look.shift(); const c = gl.canvas, B = c.getBoundingClientRect(), q = this.el.getBoundingClientRect(), k = c.width / B.width, x = Math.max(0, Math.round((q.left - B.left) * k)), w = Math.min(c.width - x, Math.round(q.width * k)), h = Math.max(1, q.height), n = 3, px = new Uint8Array(w * 4); if (w < 4) return; let m = 0, v = 0;
    for (let i = 0; i < n; i++) { const y = Math.round((B.bottom - q.top - h * (i + .5) / n) * k); if (y < 0 || y >= c.height) continue; gl.readPixels(x, y, w, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); for (let j = 0; j < px.length; j += 4) { const l = Math.pow((.299 * px[j] + .587 * px[j + 1] + .114 * px[j + 2]) / 255, 2.2); m += l; v += l * l; } }
    m /= n * w; v = Math.sqrt(Math.max(0, v / (n * w) - m * m)); const dark = this.dark ? m > .20 : m > .27, P = PRINTS[G.I.pal]; if (this.dark !== dark || this.pal !== P) { this.dark = dark; this.pal = P; const s = this.el.style, hex = c => '#' + c.toString(16).padStart(6, '0'); s.setProperty('--ink', hex(dark ? P[0] : P[4])); s.setProperty('--glow', hex(dark ? P[4] : P[0])); }
    this.el.style.setProperty('--haze', Math.min(.72, .16 + v * 1.9 + Math.max(0, .16 - Math.abs(m - .235)) * 1.6).toFixed(2));
  }
  // things people say when you get near them
  gossip(G) { const r = G.cur(), h = G.hero; if (!r) return; const t = r.t, b = this.bit;
    if (r.key === 'hall' && r.philos) { const d = r.philos.position.distanceTo(h.p); if (!b.a && t > 11 && d < 90) { b.a = 1; this.say("Higher.", "Plato", 1.8); this.say("Lower.", "Aristotle", 1.8); } if (!b.b && t > 26 && d < 90) { b.b = 1; this.say("Is that a machine, or only the shadow of one?", "Plato"); } if (!b.c && t > 40) { b.c = 1; this.say("You are in my light.", "Diogenes"); } if (!b.d && (r.near || 0) > .72) { b.d = 1; this.say("The nearer you come, the slower the candles burn."); } }
    if (r.key === 'nave' && !b.a && t > 6) { const z = ((h.p.z + 84 + 104) % 208 + 208) % 208 - 104; if (Math.abs(z - 34) < 20 && h.p.y < 34) { b.a = 1; this.say("Stand clear. I am lighting the place.", "a gentleman, lately dead"); } }
    if (r.key === 'orrery' && !b.a && t > 8 && Math.hypot(h.p.x, h.p.z) < 72 && !(G.steer?.auto > .5)) { b.a = 1; this.say("I would not.", "Icarus", 2.6); } }
}
// what happens when things happen
export function tell(G, voice, hint) {
  G.onAir = () => { voice.say("The great bird shall take its first flight.", "Leonardo, 1505"); };
  G.onPop = k => { if (k === 'screw') voice.once('screw', "If this screw be well made, of starched linen, and turned with speed, it will climb the air.", L); if (k === 'chute') voice.once('chute', "With a tent of linen, a man may throw himself from any height and take no hurt.", L); };
  G.onHeart = () => { if (voice.once('heart', "There. It is broken.")) G.soon(7, () => voice.say("No matter. It mends.")); };
  G.onFace = k => { const a = { vitr: ["My arms grow weary.", "the man in the circle"], adam: ["So near.", "Adam"], self: ["Tell me if anything was ever done.", L], mona: ["Again? Very well.", "the lady"] }[k]; if (a && !G.finale) voice.once('face' + k, ...a); };
  G.onNose = () => voice.once('nose', "That was my nose.", "the lady");
  G.onMirror = f => { if (!f) return; if (voice.once('mirror', "He wrote it backward. Now it may be read.", '', 0, true)) { voice.say("The great bird shall take its first flight from the back of its great Swan,", L, 5); G.soon(11, () => { voice.say("filling the world with wonder, and all writings with its fame,", L, 5); voice.say("and eternal glory to the nest where it was born.", L, 6); }); } };
}
