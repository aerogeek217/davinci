// Two in the morning, summer, a city that can play. If a note comes out wrong, play it again.
import * as THREE from '../lib/three.module.js';
import { NOISE } from '../ink.js';
import { V } from '../build.js';

// ================================================================ the harmony
const mod = (a, n = 12) => ((a % n) + n) % n, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), hz = m => 440 * Math.pow(2, (m - 69) / 12);
const PC = { C: 0, Db: 1, D: 2, Eb: 3, E: 4, F: 5, Gb: 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 }, NAMES = Object.keys(PC);
// every sort of chord there is in here. fit: notes that go. lean: the ones you can stop on. ct: what the bass is after.
// v: how a piano player would hold it, leaving the root to the bass. bad: what's wrong over it, worst first
const KIND = {
  maj: { fit: [0, 2, 4, 5, 7, 9, 11], lean: [0, 2, 4, 7, 9, 11], ct: [0, 4, 7, 9], v: [[4, 9, 2], [4, 7, 9, 2], [9, 2, 4, 7], [11, 2, 4, 7]], bad: [1, 8, 6, 3, 10], n: '6/9' },
  lyd: { fit: [0, 2, 4, 6, 7, 9, 11], lean: [0, 2, 4, 6, 7, 9, 11], ct: [0, 4, 7, 9], v: [[4, 6, 9, 2], [9, 2, 4, 6], [11, 2, 4, 6]], bad: [1, 8, 5, 3, 10], n: 'maj7#11' },
  m: { fit: [0, 2, 3, 5, 7, 9, 10], lean: [0, 2, 3, 5, 7, 10], ct: [0, 3, 7, 10], v: [[3, 7, 10, 2], [10, 2, 3, 7], [3, 5, 10], [10, 2, 5]], bad: [4, 8, 11, 1, 6], n: 'm9' },
  dom: { fit: [0, 2, 4, 5, 7, 9, 10], lean: [0, 2, 4, 7, 9, 10], ct: [0, 4, 7, 10], v: [[4, 9, 10, 2], [10, 2, 4, 9], [4, 10, 2]], bad: [11, 8, 3, 1, 6], n: '13' },
  lyd7: { fit: [0, 2, 4, 6, 7, 9, 10], lean: [0, 2, 4, 6, 7, 9, 10], ct: [0, 4, 7, 10], v: [[4, 6, 10, 2], [10, 2, 4, 6], [4, 9, 10, 2], [10, 2, 4, 9]], bad: [11, 5, 1, 8, 3], n: '9#11' },
  b9: { fit: [0, 1, 3, 4, 6, 7, 9, 10], lean: [1, 4, 7, 9, 10], ct: [0, 4, 7, 10], v: [[4, 9, 10, 1], [10, 1, 4, 9], [4, 10, 1]], bad: [11, 5, 8, 2], n: '13b9' },
  dark: { fit: [0, 1, 4, 5, 7, 8, 10], lean: [0, 1, 4, 7, 8, 10], ct: [0, 4, 7, 10], v: [[4, 8, 10, 1], [10, 1, 4, 8], [4, 10, 1]], bad: [11, 9, 3, 6, 2], n: '7b9b13' },
  alt: { fit: [0, 1, 3, 4, 6, 8, 10], lean: [1, 3, 4, 8, 10], ct: [0, 4, 8, 10], v: [[4, 8, 10, 3], [10, 3, 4, 8], [4, 10, 3]], bad: [11, 9, 7, 5, 2], n: '7alt' },
};
const ch = s => { const [r, k] = s.split(' '); return { r: PC[r], k }; };
const chart = s => s.split('|').map(b => b.split(',').map(x => ch(x.trim())));
// ---- the tune. Thirty-two bars in F, and everything in it gets said twice: the same three notes come round again and it's the chord that's changed
const TUNE = {
  in: chart('F maj|Db lyd7|G m|C b9'),
  A1: chart('F maj|Db lyd7|G m|C b9|A m, D dark|G m, C dom|F maj, D alt|G m, C alt'),
  A2: chart('F maj|Db lyd7|G m|C b9|A m, D dark|G m, C dom|F maj|F maj, F alt'),
  B: chart('Bb m|Eb dom|Ab maj|Ab maj|Ab m|Db dom|Gb lyd|C alt'),
  out: chart('F maj|Db lyd7|G m|C b9|F lyd|F lyd|F lyd|F lyd'),
};
// where (in eighths from the top of the section), how long, which note
const HEAD_A = [[0, 3, 71], [6, 1, 72], [7, 1, 69], [8, 3, 71], [11, 1, 68], [12, 2, 65], [17, 1, 70], [18, 1, 74], [19, 2, 77], [21, 1, 76], [22, 1, 74], [23, 3, 73], [26, 1, 70], [27, 3, 69], [30, 1, 76], [31, 1, 72], [32, 3, 74], [38, 1, 75], [39, 1, 72], [40, 3, 74], [43, 1, 70], [44, 3, 69], [47, 1, 67], [48, 1, 69], [49, 2, 65], [52, 1, 69], [53, 3, 65]], UP = [[62, 1, 72], [63, 1, 69]];
const LINES = {
  in: [[30, 1, 72], [31, 1, 69]],
  A1: [...HEAD_A, ...UP], A2: [...HEAD_A, [61, 1, 75], [62, 2, 73]],
  B: [[0, 5, 72], [5, 1, 73], [6, 1, 75], [7, 1, 77], [8, 4, 79], [12, 2, 77], [14, 2, 73], [16, 6, 75], [22, 1, 72], [23, 1, 70], [24, 3, 72], [32, 5, 70], [37, 1, 71], [38, 1, 73], [39, 1, 75], [40, 4, 77], [44, 2, 75], [46, 2, 71], [48, 6, 73], [54, 1, 70], [55, 1, 68], [56, 3, 70], [59, 2, 68], ...UP],
  A3: [...HEAD_A, ...UP],
  // what the horn says when nobody's holding it
  solo: [[1, 1, 69], [2, 1, 72], [3, 1, 74], [4, 2, 77], [6, 1, 74], [7, 1, 72], [8, 1, 71], [9, 1, 68], [10, 1, 65], [11, 1, 63], [12, 1, 67], [13, 2, 68], [17, 1, 69], [18, 1, 70], [19, 1, 74], [20, 1, 77], [21, 1, 81], [22, 1, 79], [23, 1, 77], [24, 1, 76], [25, 1, 73], [26, 1, 70], [27, 1, 67], [28, 3, 69], [35, 1, 76], [36, 1, 75], [37, 1, 72], [38, 1, 69], [39, 1, 66], [40, 1, 67], [41, 1, 70], [42, 1, 74], [43, 1, 77], [44, 2, 76], [47, 1, 74], [48, 1, 72], [49, 1, 69], [50, 3, 65]],
  solo2: [[0, 1, 72], [1, 1, 69], [2, 4, 71], [7, 1, 72], [8, 1, 69], [9, 3, 71], [13, 1, 68], [14, 2, 65], [17, 1, 77], [18, 1, 74], [19, 1, 70], [20, 1, 69], [21, 1, 72], [22, 1, 74], [23, 1, 70], [24, 1, 73], [25, 3, 76], [29, 1, 75], [30, 1, 73], [31, 1, 70], [32, 3, 72], [36, 1, 78], [37, 1, 75], [38, 1, 72], [39, 1, 69], [40, 3, 70], [44, 1, 69], [45, 1, 70], [46, 1, 73], [47, 1, 76], [48, 4, 81], [54, 1, 77], [55, 1, 74]],
  // the moon, over the bridge
  moon: [[0, 3, 77], [3, 1, 80], [4, 4, 84], [11, 1, 85], [12, 1, 84], [13, 1, 79], [14, 2, 77], [16, 3, 79], [19, 1, 75], [20, 1, 72], [21, 3, 70], [28, 1, 75], [29, 1, 79], [30, 2, 82], [32, 3, 82], [35, 1, 78], [36, 1, 75], [37, 1, 71], [38, 2, 75], [41, 1, 77], [42, 1, 80], [43, 1, 83], [44, 4, 87], [48, 2, 85], [50, 2, 82], [52, 4, 77], [56, 1, 76], [57, 1, 80], [58, 2, 75], [60, 2, 85], [62, 2, 84]],
};
// what each section is: its chords, its tune, who's out front
const FORM = [
  { k: 'in', bars: 4, ch: 'in', l: 'in' }, { k: 'A1', bars: 8, ch: 'A1', l: 'A1' }, { k: 'A2', bars: 8, ch: 'A2', l: 'A2' }, { k: 'B', bars: 8, ch: 'B', l: 'B' }, { k: 'A3', bars: 8, ch: 'A1', l: 'A3' },
  { k: 'solo', bars: 8, ch: 'A1', l: 'solo' }, { k: 'moon', bars: 8, ch: 'B', l: 'moon' },
  { k: 'solo2', bars: 8, ch: 'A1', l: 'solo2', extra: 1 }, { k: 'C2', bars: 8, ch: 'A2', l: 'A2', extra: 1 },
  { k: 'alone', bars: 5, ch: 'out', l: 'out' }];
// how lopsided a pair of eighths is. Slow, nearly three to one; fast, they even out, because nobody's wrist can make the short one much shorter than a tenth of a second
export const swing = bpm => clamp(2.9 - 1.9 * (bpm - 100) / 200, 1, 3);
const pcs = c => KIND[c.k].fit.map(i => mod(c.r + i)), leans = c => KIND[c.k].lean.map(i => mod(c.r + i));
export const named = c => NAMES[c.r] + KIND[c.k].n;

// ================================================================ the band
// Nobody in it needs loudspeakers. It keeps time by itself and tells the picture what it's playing; if there's sound, the same notes go there too.
export class Band {
  constructor(rnd, tell = () => { }) { this.rnd = rnd; this.tell = tell; this.kit = null; this.reset(); }
  reset(o = {}) {
    this.bpm = this.bpm0 = o.bpm || 138; this.key = o.key || 0; this.T = 0; this.sec = 0; this.bar = 0; this.slot = 0; this.beatT = o.wait ?? .35; this.q = []; this.rep = {}; this.x = null; this.keys = [this.key];
    this.hand = [53, 57, 62, 67]; this.walk = 41; this.dir = 1; this.path = []; this.heat = .25; this.recent = []; this.wrong = null; this.bends = []; this.lastWait = -99; this.over = false; this.stops = 0;
    this.h = { on: false, m: 69, t0: -9, off: 0, start: 0, n: 0, last: [], rest: -9, id: 0, since: 0, auto: false }; this.front = null; this.frontTill = -9; this.turn = 0; this.solo = !!o.solo; this.quietTill = -9; this.pat = [3]; this.sung = null; this.played = 0; this.auto = 1; this.slips = 0; this.anchor = this.beatT; this.gone = null; this.lonelyT = 1e9; this.lone = 0; this.humT = -9; this.longer = false;
  }
  get beat() { return 60 / this.bpm; }
  get sw() { const r = swing(this.bpm); return r / (1 + r); }
  get form() { return FORM[this.sec]; }
  R(a = 1, b = 0) { return b + (a - b) * this.rnd(); }
  emit(t, k, d = {}) { const e = { t, k, ...d }; let i = this.q.length; while (i && this.q[i - 1].t > t) i--; this.q.splice(i, 0, e); return e; }
  // ---- which chord is going by
  raw(sec, bar) { const f = FORM[sec]; if (!f) return [{ r: 5, k: 'lyd' }]; if (bar >= f.bars) return this.raw(this.after(sec), 0); const id = f.ch + ':' + bar; return (this.rep[id] && !(this.x && this.x.id === id)) ? this.rep[id] : TUNE[f.ch][Math.min(bar, TUNE[f.ch].length - 1)]; }
  after(sec) { let s = sec + 1; while (FORM[s]?.extra && !this.longer) s++; return s; }
  chords(sec, bar) { if (this.x && this.x.sec === sec && this.x.bar === bar) return [this.x.c]; return this.raw(sec, bar).map(c => ({ r: mod(c.r + this.key), k: c.k })); }
  chord(slot = this.slot, bar = this.bar, sec = this.sec) { if (slot > 7) { slot -= 8; bar++; } if (bar >= FORM[sec].bars) { sec = this.after(sec); bar = 0; if (!FORM[sec]) return { r: mod(5 + this.key), k: 'lyd' }; } const c = this.chords(sec, bar); return c[c.length > 1 && slot > 3 ? 1 : 0]; }
  // ---- piano: try every sensible way of holding the chord and take the one that moves the hand least
  voice(c, mel = 0) {
    let best = null, bs = 1e9; const prev = this.hand;
    for (const set of KIND[c.k].v) for (let base = 48; base < 64; base++) { if (mod(base - c.r) !== set[0]) continue; const v = [base]; for (let i = 1; i < set.length; i++) { let n = v[i - 1] + mod(set[i] - set[i - 1]); v.push(n); }
      const top = v[v.length - 1]; if (top > 74 || v[0] < 49) continue; let s = 0;
      for (const n of v) s += Math.min(...prev.map(p => Math.abs(p - n))); for (const p of prev) s += .5 * Math.min(...v.map(n => Math.abs(p - n)));
      s += Math.abs((v[0] + top) / 2 - 60) * .35; if (v[1] - v[0] === 1 && v[0] < 55) s += 4; if (top - v[v.length - 2] === 1) s += 5; if (v.length < 4) s += 1.2;
      if (mel) for (const n of v) { const d = mel - n; if (d === 1 || d === -1) s += 9; else if (d < 0 && d > -4) s += 3; }
      s += this.R(.6); if (s < bs) { bs = s; best = v; } }
    return best || prev; }
  // ---- bass: from this root to the next one in a line, a step at a time where it can
  line(c, next, n) { // n: how many beats there are before the next chord turns up
    const from = this.walk, K = KIND[c.k], root = (r, near) => { const o = []; for (let m = 28; m <= 53; m++) if (mod(m - r) === 0) o.push(m); return o.sort((a, b) => Math.abs(a - near) - Math.abs(b - near)); };
    const starts = root(c.r, from + this.dir * 2).slice(0, 2), ends = m => root(next.r, m), ct = m => K.ct.includes(mod(m - c.r)), fit = m => K.fit.includes(mod(m - c.r));
    const out = m => m < 30 ? (30 - m) * 1.6 : m > 50 ? (m - 50) * 1.2 : 0, leap = d => { d = Math.abs(d); return d === 0 ? 6 : d <= 2 ? 0 : d <= 4 ? .8 : d === 5 ? 1.3 : d === 7 ? 1.6 : d === 12 ? 2.2 : d < 12 ? 3 : 9; };
    let best = null, bs = 1e9; const rate = (p, e) => { let s = leap(p[0] - from) * .6, up = this.dir; const a = [...p, e]; for (let i = 1; i < a.length; i++) { const d = a[i] - a[i - 1]; s += leap(d); if (d && Math.sign(d) !== up) { s += i === 1 ? .2 : .55; up = Math.sign(d); } }
      for (let i = 0; i < p.length; i++) s += out(p[i]); for (let i = 1; i < p.length; i++) { const last = i === p.length - 1, m = p[i]; if (last) { const d = Math.abs(e - m); s += d === 1 ? 0 : d === 2 && fit(m) ? .25 : (d === 5 || d === 7) && ct(m) ? .9 : 4; } else s += ct(m) ? 0 : fit(m) ? (i === 2 ? .8 : .25) : 1.4; if (p.indexOf(m) !== i) s += 1.3; }
      s += this.R(.9); if (s < bs) { bs = s; best = p; } };
    for (const a of starts) for (const e of ends(a).slice(0, 3)) {
      if (n === 1) { rate([a], e); continue; }
      const lasts = [e - 1, e + 1, e - 2, e + 2, e + 7, e - 5].filter(m => m >= 28 && m <= 55);
      if (n === 2) { for (const z of lasts) rate([a, z], e); continue; }
      for (let x = a - 9; x <= a + 9; x++) { if (x < 28 || x > 55 || !(ct(x) || fit(x) || Math.abs(x - a) === 1)) continue; if (Math.abs(x - a) > 7) continue; for (let y = x - 7; y <= x + 7; y++) { if (y < 28 || y > 55 || !(ct(y) || fit(y) || Math.abs(y - x) === 1)) continue; for (const z of lasts) if (Math.abs(z - y) <= 7) rate([a, x, y, z], e); } } }
    const p = best || [starts[0]]; this.dir = p.length > 1 ? Math.sign(p[p.length - 1] - p[0]) || -this.dir : this.dir; if (p[p.length - 1] > 47) this.dir = -1; if (p[p.length - 1] < 33) this.dir = 1; return p; }

  // ================================ one half-beat of everybody
  play(t) {
    const s = this.slot, f = this.form, K = this.kit, b = this.beat, on = !(s & 1), B = s >> 1, bar = this.bar, last = bar === f.bars - 1, alone = f.k === 'alone', heat = this.heat;
    const horn = this.h.on || t - this.h.rest < b * .9, busy = clamp(this.recent.filter(x => x > t - b * 4).length / 7, 0, 1);
    if (s === 0) { this.emit(t, 'bar', { bar, sec: this.sec, form: f.k, c: this.chord(0) }); if (bar === 0) this.emit(t, 'section', { form: f.k, sec: this.sec }); }
    if (alone) return this.lonely(t);
    // ---- the ride: ding, ding-a ding, ding-a
    const skip = s === 3 || s === 7, ride = s === 0 || s === 2 || s === 4 || s === 6 || (skip && !(this.sec > 0 && this.R() < .10)) || (s === 1 && this.R() < .08 * heat) || (s === 5 && this.R() < .10 * heat), first = f.k === 'in' && bar < 1;
    if (ride) { const v = (on ? (B & 1 ? .62 : .5) : .34) * (.72 + .5 * heat) * this.R(1.08, .92); this.emit(t, 'ride', { v, skip: !on, s }); K?.ride(t, v); }
    if (on && B & 1) { this.emit(t, 'hat', { v: .4 }); K?.hat(t, .5 + .3 * heat); }
    if (on) K?.kick(t, (.20 + .12 * heat) * (B ? .8 : 1));
    // brushes go round and round while it's quiet, and stop when there's something to say
    if (on) { const v = clamp(.75 - .7 * heat, .1, 1); this.emit(t, 'brush', { v, B }); K?.sweep(t, b * .92, v * (B & 1 ? 1 : .7)); }
    // the drummer's left hand. He chats more when you do
    const fill = last && s > 3 && f.bars === 8, p = fill ? .55 : (on ? .03 : .16) * (.3 + 1.6 * heat) + (horn ? 0 : .05); if (this.R() < p) { const v = this.R(.5, .16) * (.6 + .6 * heat); this.emit(t, 'snare', { v }); K?.snare(t, v); if (fill && this.R() < .5) K?.snare(t + b / 3 * (on ? 1 : .01) + .01, v * .6); }
    if (heat > .62 && !on && this.R() < .09) K?.kick(t, .5);
    // ---- the bass
    if (on) {
      if (!this.path.length) { const cs = this.chords(this.sec, bar), two = cs.length > 1, c = cs[two && B > 1 ? 1 : 0], n = two ? (B > 1 ? 4 - B : 2 - B) : 4 - B, nx = this.chord(s + n * 2); this.path = this.line(c, nx, Math.max(1, n)); }
      const m = this.path.shift(); this.walk = m; const sung = this.front?.who === 'bass' && t < this.frontTill;
      if (!first || B > 1) { this.emit(t, 'bass', { m, B, bar, v: 1 }); K?.bass(t - .004, m, b * .96, (B === 0 ? .92 : .8) * (.86 + .2 * heat)); if (sung || (this.R() < .05 + .06 * heat && B !== 3)) { K?.bass(t + b * this.sw, m + (sung ? 12 : 0), b * .22, .38); if (sung) this.emit(t + b * this.sw, 'bass', { m: m + 12, B, bar, v: .5, up: 1 }); } }
    }
    // ---- the piano: short, off the beat, and out of the way
    if (s === 0) { const R = this.R(), full = busy > .7; this.pat = f.k === 'in' ? (bar === 0 ? [] : [[3], [3, 7], [5]][bar % 3]) : full ? (R < .3 ? [3] : R < .55 ? [7] : R < .75 ? [] : [5]) : busy > .3 ? (R < .26 ? [3] : R < .48 ? [1, 5] : R < .66 ? [3, 7] : R < .84 ? [5] : [7]) : (R < .28 ? [3, 7] : R < .5 ? [1, 5] : R < .72 ? [0, 3] : R < .88 ? [3, 6] : [1, 4, 7]); }
    if (this.pat.includes(s) && t > this.quietTill) this.comp(t, s, s === 7 ? this.chord(8) : s === 3 ? this.chord(4) : this.chord(s), (this.R() < .35 && !horn) ? b * 1.3 : b * .34, .5 + .3 * heat);
  }
  comp(t, s, c, len, v) { const m = this.h.on && this.h.m || (t - this.h.rest < .3 ? this.h.m : 0), hand = this.voice(c, m); this.hand = hand; this.emit(t + .012, 'comp', { hand, c, len, v }); hand.forEach((n, i) => this.kit?.key(t + .012 + i * .003, n, len, v * (i === hand.length - 1 ? .9 : .68))); }
  // everyone else has stopped
  lonely(t) { if (this.slot === 0 && this.bar === 4) { const c = { r: mod(5 + this.key), k: 'lyd' }, hand = this.voice(c, 0); this.hand = hand; this.emit(t, 'comp', { hand, c, len: 5, v: .4, last: 1 }); hand.forEach((n, i) => this.kit?.key(t + i * .05, n, 6, .36)); this.kit?.bass(t, 29 + mod(this.key) > 36 ? 29 + mod(this.key) - 12 + 12 : 29 + mod(this.key), 5, .6); } }
  on_() { this.slot++; if (this.slot & 1) return; this.beatT += this.beat; if (this.slot < 8) return; this.slot = 0; if (this.x && this.x.sec === this.sec && this.x.bar === this.bar) this.x = null; this.bar++; this.recent = this.recent.filter(x => x > this.T - 8); if (this.bar >= this.form.bars) { this.sec = this.after(this.sec); this.bar = 0; this.path = []; if (this.sec >= FORM.length) { this.over = true; this.sec = FORM.length - 1; this.bar = FORM[this.sec].bars - 1; this.slot = 7; } } }

  // ================================ the horn
  // the nearest note that suits: something solid on the beat, anything in the scale between
  choose(want, c, strong, jump) { const L = strong ? leans(c) : pcs(c), last = this.h.m, far = Math.abs(want - last); let best = Math.round(want), bs = 1e9; for (let m = Math.max(53, Math.round(want) - 7); m <= Math.min(86, Math.round(want) + 7); m++) { if (!L.includes(mod(m))) continue; const d = Math.abs(m - last); let s = Math.abs(m - want) + (m === last ? 5 : 0); if (!strong && d <= 2 && d) s -= 1.6; if (d > 9 && far < 7) s += 3; if (this.h.last.length > 1 && m === this.h.last[this.h.last.length - 2] && !jump) s += 2.4; if (s < bs) { bs = s; best = m; } } return best; }
  sour(want, c) { let best = Math.round(want), bs = 1e9; KIND[c.k].bad.forEach((i, n) => { for (let o = 3; o < 8; o++) { const m = o * 12 + mod(c.r + i); if (m < 55 || m > 84) continue; const s = Math.abs(m - want) + n * 1.1; if (s < bs) { bs = s; best = m; } } }); return best; }
  blow(t, m, o = {}) {
    const h = this.h, slur = h.on && !o.tongue; h.on = true; h.auto = !!o.auto; h.m = m; h.t0 = t; h.until = o.len ? t + o.len : 0; h.id++; h.last.push(m); if (h.last.length > 5) h.last.shift(); if (!h.start) { h.start = t; h.n = 0; } h.n++; this.recent.push(t); const v = o.v ?? .7;
    this.emit(t, 'horn', { m, v, id: h.id, len: o.len || 0, auto: h.auto, wrong: !!o.wrong, ghost: !!o.ghost, hard: !!o.hard, x: o.x, y: o.y, again: !!o.again, first: h.n === 1, c: this.chord() });
    this.kit?.horn(t, m, v, { slur, scoop: o.scoop || 0, ghost: o.ghost, hard: o.hard, off: h.until || t + .4, long: (o.len || 0) > this.beat * 1.2 }); return h.id; }
  stop(t, why) { const h = this.h; if (!h.on) return; h.on = false; h.rest = t; h.until = 0; this.emit(t, 'hornoff', { id: h.id, n: h.n }); this.kit?.hush(t); const n = h.n; h.start = 0; if (why === 'done' && n > 1) this.reply(t, n); }
  // which of the triplets or swung eighths comes next
  grid(from, loose) { const b = this.beat, a = this.anchor, F = loose ? [0, 1 / 3, this.sw] : [0, this.sw]; let best = 1e9, w = 0; const k = Math.floor((from - a) / b); for (let i = k; i < k + 3; i++) for (const f of F) { const g = a + (i + f) * b; if (g >= from && g < best) { best = g; w = f; } } return [best, w === 0]; }
  // what the person wants
  human(cue) {
    const h = this.h, T = this.T, b = this.beat, want = 68 + cue.y * 14; if (this.over) return this.stop(T);
    if (h.on && !h.auto && !cue.go && !cue.held) { if (T - h.t0 > (h.n > 2 ? b * .95 : b * .7)) this.stop(T + .01, 'done'); }
    if (cue.held && h.on && !h.auto && h.long) { this.kit?.hold(T, Math.min(1, (T - h.t0) / 1.6)); if (T - h.t0 > b * 9) { this.stop(T + .01, 'done'); h.breathe = T + b; } return; }
    if (!cue.go && !cue.held) { h.long = false; return; } if (T < (h.breathe || 0)) return;
    if (h.on && h.auto) { this.stop(T); }
    const from = Math.max(T + .012, (this.lastG || -9) + .03), [g, down] = this.grid(from, !h.on); if (g > T + .07) return; this.lastG = g; const c = this.chordAt(g), gap = g - h.t0;
    if (h.on) { // fast hands get every note, slow ones get long notes
      const need = cue.speed > .8 ? .2 : cue.speed > .35 ? .6 : 1.2; if (gap < b * need) return; if (h.start && g - h.start > b * 9.5 && down) { this.stop(g, 'breath'); h.breathe = g + b * .92; return; } if (cue.speed > .5 && this.R() < .13 && h.n > 2 && !down) return; }
    let m, wrong = false, again = false; const W = this.wrong; h.since++;
    if (W && !cue.held && cue.near < .2 && T - W.t > b * 1.1) { this.bend(cue); return; }
    const edge = Math.abs(cue.x) > .985 || Math.abs(cue.sy ?? cue.y) > .985, luck = (this.slips === 0 ? h.since > 9 && this.R() < .4 : h.since > 34 && this.R() < .04);
    if (!W && (edge && h.since > 5 || luck) && T - this.lastWait > b * 8) { this.slip(g, this.sour(want, c), cue); return; }
    m = this.choose(want, c, down, cue.speed > 1.2); const ghost = down && h.on && cue.speed > .8 && this.R() < .16; if (m === h.m && h.on && this.R() < .7) return;
    h.long = !!cue.held; this.blow(g + (down ? .022 : .004), m, { v: ghost ? .3 : clamp(.5 + .2 * cue.speed, .5, .9) * (down ? .92 : 1.05), ghost, tongue: !down && this.R() < .7, scoop: !h.on && this.R() < .5 ? 1 : 0, x: cue.x, y: cue.sy ?? cue.y, wrong, again }); }
  chordAt(g) { const k = Math.round((g - this.anchor) / this.beat * 2 - .2); return this.chord(this.slotOf(g)); }
  slotOf(g) { // which half-beat of the bar that is. beatT and slot are where the band's got to in advance
    const at = this.beatT + (this.slot & 1 ? this.beat * this.sw : 0), n = Math.round((g - at) / (this.beat * .5)); return clamp(this.slot + n, 0, 15); }
  // ---- a hard one, wherever the pointer is
  hit(cue) {
    const T = this.T, W = this.wrong; this.tapped = true; if (this.over) return; if (W && cue.near < .24) return this.bend(cue);
    const done = this.bends.find(w => Math.hypot((w.x - cue.x) * cue.asp, w.y - cue.sy) < .2), c = this.chordAt(T); if (this.h.on) { this.h.on = false; this.h.rest = T; this.h.start = 0; }
    if (done) { let m = done.m, bs = 1e9; for (let k = done.m - 6; k <= done.m + 6; k++) if (leans(c).includes(mod(k)) && Math.abs(k - done.m) < bs) { bs = Math.abs(k - done.m); m = k; } this.blow(T + .006, m, { v: 1, hard: 1, scoop: 1, len: this.beat * 1.4, x: cue.x, y: cue.sy, again: 1 }); this.comp(T + .02, 0, c, this.beat * .4, .7); return; }
    this.slip(T + .004, this.sour(68 + cue.y * 14, c), cue, true); }
  // ---- a wrong one. Everybody hears it
  slip(t, m, cue, hard) {
    const b = this.beat, wait = t - this.lastWait > b * 7 && this.form.k !== 'alone'; this.slips++; this.h.since = 0;
    this.wrong = { m, t, x: cue.x, y: cue.sy ?? cue.y, auto: !!cue.auto, beats: 0, sec: this.sec, bar: this.bar, till: t + b * 11 };
    this.h.on = false; this.blow(t, m, { v: 1, hard: 1, wrong: 1, len: b * (hard ? 1.1 : .9), x: cue.x, y: cue.sy ?? cue.y, auto: cue.auto });
    this.h.start = 0; this.h.n = 0; this.h.breathe = t + b * 1.4; this.emit(t, 'wrong', { m, x: cue.x, y: cue.sy ?? cue.y, wait });
    if (wait) { this.lastWait = t; this.pause(t + .03, b * .5); } this.quietTill = Math.max(this.quietTill, t + b * 2.2); if (cue.auto) this.gone = { t: this.beatT + b * 2 + (this.slot & 1 ? b : 0), cue }; }
  // everyone stops, and comes back in half a beat late
  pause(t, d) { this.kit?.choke(t, t + d + .03); this.q = this.q.filter(e => e.t <= t || !/ride|bass|comp|brush|snare|hat/.test(e.k)); for (const e of this.q) if (e.t > t) e.t += d; this.beatT += d; this.anchor += d; }
  // ---- and again. Find a chord that wants that note, and a key it can lead to, and go there
  bend(cue) {
    const W = this.wrong; if (!W) return; const T = this.T, b = this.beat, w = mod(W.m), now = this.chordAt(T); this.wrong = null; this.gone = null; this.lastWait = T; let id = this.form.ch + ':' + this.bar, best = null, bs = -1e9; if (this.form.k === 'alone') id = 'x:0';
    const next = this.bar + 1 < this.form.bars ? this.raw(this.sec, this.bar + 1)[0] : this.raw(this.after(this.sec), 0)[0];
    const V7 = { 1: ['dark', 5], 3: ['alt', 5], 6: ['lyd7', 4], 8: ['alt', 5], 9: ['b9', 3], 4: ['dom', 2], 10: ['dom', 2], 2: ['dom', 1.5], 7: ['b9', 0], 0: ['b9', 0] }, SUB = { 6: ['lyd7', 5], 2: ['lyd7', 4], 9: ['lyd7', 4], 4: ['lyd7', 3], 10: ['lyd7', 2.5], 7: ['lyd7', 1], 0: ['lyd7', .5] }, LIKE = { 1: 2.4, 2: 2.4, 3: 3, 4: 2.6, 5: 1, 6: 1, '-1': .4, '-2': 1.2, '-3': 2.2, '-4': 2.2 };
    for (const k in LIKE) for (const [tab, up] of [[V7, 7], [SUB, 1]]) { const to = mod(next.r + this.key + +k), r = mod(to + up), e = tab[mod(w - r)]; if (!e) continue; let s = e[1] + LIKE[k] + (KIND[next.k].lean.includes(mod(w - to)) ? 2.6 : 0) + (r !== now.r ? .6 : -1) + ([1, 11, 5, 7].includes(mod(r - now.r)) ? .8 : 0) - (this.keys.includes(mod(this.key + +k)) ? 2.5 : 0) + this.R(1.2); if (s > bs) { bs = s; best = { c: { r, k: e[0] }, k: +k, to }; } }
    const { c, k } = best, was = this.key; this.key = mod(this.key + k); this.keys.push(this.key); this.x = { sec: this.sec, bar: this.bar, c, id }; this.rep[id] = [{ r: mod(c.r - this.key), k: c.k }];
    // the finger is the downbeat now
    this.kit?.choke(T, T + .02); this.q = this.q.filter(e => e.t <= T); const t = T + .02; this.beatT = t; this.anchor = t; this.slot = 0; this.path = []; this.quietTill = t + b * .5; this.lastG = t;
    const hand = this.voice(c, W.m); this.hand = hand; this.path = this.line(c, this.chord(8), 4); const root = this.path[0];
    this.h.on = false; this.h.start = 0; this.blow(t, W.m, { v: 1, hard: 1, scoop: .6, len: b * 2.4, x: cue.x ?? W.x, y: cue.sy ?? W.y, again: 1, auto: W.auto }); this.h.breathe = t + b * 1.2; this.h.since = 0;
    hand.forEach((n, i) => this.kit?.key(t + i * .004, n, b * 1.6, .95)); this.kit?.crash(t, .8); this.kit?.kick(t, .8); this.heat = Math.min(1, this.heat + .3);
    const e = { m: W.m, x: W.x, y: W.y, c, k, was, key: this.key, n: this.bends.length }; this.bends.push(e); this.emit(t, 'bend', e); this.emit(t, 'comp', { hand, c, len: b * 1.6, v: 1, tutti: 1 }); }
  // ---- somebody answers
  reply(t, n) { if (this.form.k === 'alone' || this.form.k === 'moon' || this.wrong || this.over || (n < 3 && this.R() < .6)) return; const b = this.beat, notes = this.h.last.slice(-3), who = ['hum', 'cab', 'piano', 'hum', 'cat', 'bass'][this.turn++ % 6]; const [g] = this.grid(t + b * .55); this.front = { who, t: g, notes }; this.frontTill = g + b * 3; }
  answer() { const f = this.front; if (!f || f.done || this.T < f.t - .06) return; f.done = 1; if (this.h.on && !this.h.auto) return; const b = this.beat, sw = this.sw, c = this.chordAt(f.t), L = pcs(c), near = (m, S = L) => { for (let d = 0; d < 7; d++) { if (S.includes(mod(m + d))) return m + d; if (S.includes(mod(m - d))) return m - d; } return m; }, third = m => { m = near(m); let k = 0; while (k < 2) { m++; if (L.includes(mod(m))) k++; } return m; }, at = [0, sw, 1, 1 + sw];
    if (f.who === 'hum') { const N = f.notes.map(third), T0 = [0, sw, 1].slice(3 - N.length); N.forEach((m, i) => { const last = i === N.length - 1, t = f.t + (last ? 1 : T0[i]) * b; this.emit(t, 'hum', { m, len: last ? b * 1.8 : b * .5 }); this.kit?.hum(t, m, last ? b * 1.9 : b * .55, .5); }); }
    else if (f.who === 'cab') { const m = near(f.notes[f.notes.length - 1] - 7, leans(c)), top = near(m + 4, leans(c)); for (const [d, l] of [[0, .3], [1 + sw - 1, .55]]) { this.emit(f.t + d * b, 'cab', { m }); this.kit?.cab(f.t + d * b, m, top === m ? m + 5 : top, b * l, .5); } }
    else if (f.who === 'piano') f.notes.map(m => near(m + 2)).forEach((m, i) => { const t = f.t + at[i] * b; this.emit(t, 'tink', { m }); this.kit?.key(t, m, b * (i === f.notes.length - 1 ? 1.2 : .4), .62); });
    else if (f.who === 'cat') { const m = near(f.notes[f.notes.length - 1], leans(c)); this.emit(f.t, 'meow', { m }); this.kit?.meow(f.t, m, b * 1.4, .5); }
    else this.frontTill = f.t + b * 4; }
  // ================================ the horn by itself, or whoever's got the tune
  lineAt(slot, bar) { const f = this.form, N = LINES[f.l]; return N && N.find(n => n[0] === bar * 8 + slot); }
  self(t, cue) {
    const f = this.form, b = this.beat, s = this.slot, bar = this.bar; if (this.gone || this.wrong) return; const n = this.lineAt(s, bar); if (this.x && this.x.bar === bar && this.x.sec === this.sec && s < 5) return;
    if (f.k === 'moon') { if (!n || cue.auto < .5 && (this.h.on || t - this.h.rest < b * .6)) return; const m = this.suit(n[2] + this.lift(), s); this.emit(t + .015, 'moon', { m, len: n[1] * b / 2 }); this.kit?.vibe(t + .015, m, n[1] * b / 2 + .4, .55); return; }
    if (cue.auto < .5) { // somebody's got the horn but isn't playing it, so she sings the tune
      if (!n || f.k[0] === 's' || f.k === 'in' || this.h.on || t - this.h.rest < b * 1.5 || (this.front && t < this.frontTill)) return; if (t - this.humT > b * 1.1 && LINES[f.l].some(q => q[0] < n[0] && q[0] + q[1] > n[0] - 1.5)) return; this.humT = t + n[1] * b / 2; const m = this.suit(n[2] + this.lift(), s); this.emit(t + .02, 'hum', { m, len: n[1] * b / 2, tune: 1 }); this.kit?.hum(t + .02, m, n[1] * b / 2 + .06, .42); return; }
    // once or twice he gets one wrong too
    if ((f.k === 'A1' || f.k === 'solo') && bar === 7 && s === 1) { const m = this.sour(f.k === 'A1' ? 73 : 70, this.chord()); this.slip(t, m, { x: f.k === 'A1' ? -.34 : .1, y: .3, sy: f.k === 'A1' ? .36 : .52, auto: 1, near: 9 }, 1); return; }
    if (f.k === 'B' && bar === 3 && s === 5) { this.front = { who: this.keys.length > 1 ? 'cab' : 'cat', t: t + .01, notes: this.h.last.slice(-2) }; this.frontTill = t + b * 2; }
    if (!n) return; if (f.k === 'A3' && n[1] > 2 && bar < 7) { const c = this.chord(s), L = pcs(c); let u = this.suit(n[2] + this.lift(), s), k = 0; while (k < 2) { u++; if (L.includes(mod(u))) k++; } this.emit(t + .05, 'hum', { m: u, len: n[1] * b / 2, tune: 1 }); this.kit?.hum(t + .05, u, n[1] * b / 2 + .1, .36); }
    const m = this.suit(n[2] + this.lift(), s), len = n[1] * b * .5 + (n[1] & 1 && !(s & 1) ? b * (this.sw - .5) : 0), up = s & 1, long = n[1] > 2;
    this.blow(t + (up ? .004 : .024), m, { len: Math.max(.09, len - (long ? .05 : .004)), v: (long ? .72 : up ? .72 : .6) * (f.k === 'B' ? .85 : 1), tongue: up || !this.h.on, scoop: long && this.R() < .6 ? 1 : 0, ghost: n[1] === 1 && !up && this.R() < .12, auto: 1 }); }
  lift() { const k = this.key; return k > 6 ? k - 12 : k; }
  // if the chord's been changed since it was written, the tune changes too
  suit(m, s) { const c = this.chord(s), L = pcs(c), was = this.raw(this.sec, this.bar); if (L.includes(mod(m)) || !this.rep[this.form.ch + ':' + this.bar]) return m; return L.includes(mod(m - 1)) ? m - 1 : m + 1; }
  // the last thing he plays, on his own
  goodbye(cue) { const f = this.form; if (f.k !== 'alone' || !(this.T >= this.lonelyT) || cue.auto < .5 && this.h.t0 > this.lonelyT) return; const N = [[0, 1, 72], [.8, 1, 69], [1.6, 3.2, 71], [5.4, .8, 72], [6.1, .8, 69], [6.8, 3, 71], [9.6, .9, 68], [10.5, 2.6, 65], [13.6, .8, 69], [14.4, 1.4, 65], [16.4, 5, 71]], e = this.T - this.lonelyT, b = this.beat; const n = N[this.lone || 0]; if (!n || e < n[0] * b * 1.08) return; this.lone = (this.lone || 0) + 1; const m = n[2] + this.lift(); this.blow(this.T + .01, m, { len: n[1] * b, v: n[1] > 2 ? .62 : .5, tongue: 1, scoop: n[1] > 2 ? 1 : 0, auto: 1 }); }

  // ================================ time
  step(dt, cue) {
    this.T += dt; const T = this.T; this.auto = cue.auto; if (cue.go || cue.held) this.played = Math.min(99, this.played + dt); if (this.played > 9) this.longer = true;
    this.heat += (clamp(this.recent.filter(x => x > T - this.beat * 8).length / 14, .12, 1) - this.heat) * (1 - Math.exp(-dt * .55)); this.bpm += (this.bpm0 + 7 * (this.heat - .25) - this.bpm) * (1 - Math.exp(-dt * .15));
    while (!this.over) { const t = this.beatT + (this.slot & 1 ? this.beat * this.sw : 0); if (t > T + .13) break; if (!(this.slot & 1)) this.anchor = this.beatT; if (this.form.k === 'alone' && this.bar === 0 && this.slot === 0) { this.lonelyT = t; this.lone = 0; } this.play(t); if (this.form.k !== 'alone') this.self(t, cue); this.on_(); if (this.over) break; }
    if (this.wrong && T > this.wrong.till) { this.emit(T, 'forgot', {}); this.wrong = null; }
    if (this.gone && T >= this.gone.t - .02) { const g = this.gone; this.gone = null; if (cue.auto > .5) this.bend(g.cue); }
    const h = this.h; if (h.on && h.until && T > h.until - .02) { const auto = h.auto, soon = auto && this.follows(); h.until = 0; if (!soon) this.stop(T + .02, auto ? 'auto' : 'done'); else { h.on = true; } }
    if (cue.auto < .5) this.human(cue); else if (h.on && !h.auto) this.stop(T); this.goodbye(cue); this.answer();
    while (this.q.length && this.q[0].t <= T) this.tell(this.q.shift()); }
  follows() { return false; }
}

// ================================================================ the instruments
// Struck and plucked things are worked out once as a pile of dying partials. The horn's alive the whole time and only opens its mouth.
export class Kit_ {
  constructor(S) {
    this.S = S; const C = this.C = S.c, G = (v, to) => { const g = C.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }; this.G = G; this.d = 0; this.buf = {}; this.live = []; this.nodes = [];
    this.out = G(.95, S.master); const room = C.createConvolver(), n = C.sampleRate * .95 | 0, b = C.createBuffer(2, n, C.sampleRate); // a low ceiling and a lot of coats
    for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let l = 0, sum = 0; for (let i = 0; i < n; i++) { const u = i / n; l += ((Math.random() * 2 - 1) - l) * (.42 - .3 * u); d[i] = l * Math.pow(1 - u, 4) * Math.min(1, i / 240); } for (const [ms, a] of [[7, .5], [13, -.42], [19, .36], [29, .3], [41, -.22]]) d[(ms + k * 2.3) * C.sampleRate / 1000 | 0] += a * .5; for (let i = 0; i < n; i++) sum += d[i] * d[i]; const g = 1 / Math.sqrt(sum); for (let i = 0; i < n; i++) d[i] *= g; }
    room.normalize = false; room.buffer = b; const wet = G(.5, this.out); room.connect(wet); const send = v => G(v, room);
    const strip = (v, w) => { const g = G(v, this.out); g.connect(send(w)); return g; }; this.gate = strip(1, .16); this.drums = G(1, this.gate); this.low = G(1, this.gate); this.pno = G(1, this.gate); this.front = strip(1, .5); this.hb = strip(1, .34); this.far = G(0); this.hb.connect(this.far); this.far.connect(send(1.5));
    this.mouth(); this.todo = []; for (let m = 30; m <= 50; m++) this.todo.push(['b', m]); for (let m = 50; m <= 74; m++) this.todo.push(['k', m]); this.todo.unshift(['r', 0], ['r', 1], ['b', 38], ['b', 36]);
  }
  at(t) { return Math.max(this.C.currentTime + .001, t + this.d); }
  // a few at a time, so nobody notices them tuning up
  warm() { const j = this.todo.shift(); if (j) this.tone(...j); }
  tone(k, m) {
    const id = k + m; if (this.buf[id]) return this.buf[id]; const C = this.C, sr = C.sampleRate, f0 = hz(m), len = k === 'r' ? 1.9 : k === 'b' ? 1.7 : Math.min(2.4, 1.1 + 200 / f0), n = sr * len | 0, b = C.createBuffer(1, n, sr), d = b.getChannelData(0), TAU = Math.PI * 2;
    const ring = (f, a, tau, late = 0) => { if (f > sr * .45) return; const r = Math.exp(-1 / (tau * sr)), w = TAU * f / sr, c = 2 * r * Math.cos(w), r2 = r * r, ph = Math.random() * TAU; let y1 = a * Math.sin(ph), y2 = a * Math.sin(ph - w) / r; const N = Math.min(n, tau * sr * 8 | 0), L = late * sr; for (let i = 0; i < N; i++) { const y = c * y1 - r2 * y2; y2 = y1; y1 = y; d[i] += late ? y * (1 - Math.exp(-i / L)) : y; } };
    if (k === 'k') { const B = .00035 * Math.pow(2, (m - 60) / 12); for (let i = 1; i < 13; i++) { const f = i * f0 * Math.sqrt(1 + B * i * i), a = Math.abs(Math.sin(i * Math.PI / 7.3)) / Math.pow(i, 1.05) * Math.exp(-i * .13 * f0 / 330), tau = 1.5 * Math.pow(220 / f0, .5) / (1 + .3 * i); for (const [c, q] of [[-.7, .55], [.8, .45]]) { ring(f * Math.pow(2, c / 1200), a * q * .7, tau * .28); ring(f * Math.pow(2, c / 1200), a * q * .4, tau); } } }
    else if (k === 'b') { for (let i = 1; i < 15; i++) { const f = i * f0 * Math.sqrt(1 + .00006 * i * i), a = Math.abs(Math.sin(i * Math.PI * .23)) / Math.pow(i, .72) * Math.exp(-i * .10); ring(f, a * .75, .95 / (1 + .3 * (i - 1)), i > 2 && i < 7 ? .02 : 0); ring(f, a * .5, .16 / (1 + .1 * i)); } }
    else { let r = 3 + m * 11; const rn = () => { r = (r * 16807 + 11) % 2147483647; return (r % 100000) / 100000; }; for (let i = 0; i < 46; i++) { const u = (i + rn()) / 46, f = 390 * Math.pow(19, u); ring(f, .05 * Math.pow(f / 900, -.25) * (.5 + rn()), .5 * Math.pow(600 / f, .4) * (.6 + .6 * rn()), .004); ring(f * 1.013, .07 * (.4 + rn()), .07 * (.6 + .8 * rn())); } for (const [f, a, u] of [[930, .22, .11], [1490, .30, .09], [2310, .32, .075], [3170, .26, .06], [4460, .18, .045], [5900, .10, .04]]) ring(f * (1 + m * .017), a, u); }
    // the hammer, the finger, the stick
    let l = 0, l2 = 0; const q = k === 'b' ? .06 : k === 'k' ? .16 : .8, dur = (k === 'r' ? .05 : k === 'b' ? .03 : .018) * sr, amp = k === 'r' ? .16 : k === 'b' ? .9 : .32; for (let i = 0; i < dur * 4 && i < n; i++) { const w = Math.random() * 2 - 1; l += (w - l) * q; l2 += (l - l2) * (k === 'r' ? .35 : .02); d[i] += (l - l2) * amp * Math.exp(-i / dur); }
    let p = 0; const at = k === 'r' ? 30 : k === 'b' ? 170 : 60, z = sr * .06; for (let i = 0; i < n; i++) { d[i] *= Math.min(1, i / at) * Math.min(1, (n - i) / z); p = Math.max(p, Math.abs(d[i])); } for (let i = 0; i < n; i++) d[i] *= .9 / p; return this.buf[id] = b; }
  shot(b, t, v, to, { rate = 1, lp = 0, hp = 0, pan = 0 } = {}) { const C = this.C, s = C.createBufferSource(), g = this.G(v); s.buffer = b; s.playbackRate.value = rate; let o = s; for (const [f, ty] of [[lp, 'lowpass'], [hp, 'highpass']]) if (f) { const q = C.createBiquadFilter(); q.type = ty; q.frequency.value = f; q.Q.value = .5; o.connect(q); o = q; } o.connect(g); if (pan && C.createStereoPanner) { const p = C.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(to); } else g.connect(to); s.start(t); this.keep(s, t); return { s, g }; }
  keep(s, t) { this.live.push([s, t]); if (this.live.length > 60) this.live.splice(0, 20); }
  noise(t, len, v, f, Q, to, a, f2 = 0, type = 'bandpass') { const C = this.C, s = C.createBufferSource(), q = C.createBiquadFilter(), g = this.G(0); s.buffer = this.S.noise; s.loop = true; q.type = type; q.Q.value = Q; q.frequency.setValueAtTime(f, t); if (f2) q.frequency.linearRampToValueAtTime(f2, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setTargetAtTime(0, t + a, (len - a) * .4); s.connect(q); q.connect(g); g.connect(to); s.start(t, Math.random() * 1.5); s.stop(t + len * 1.6 + .05); this.keep(s, t); }
  // ---- drums
  ride(t, v) { t = this.at(t); this.shot(this.tone('r', Math.random() < .5 ? 0 : 1), t, v * .66, this.drums, { rate: .985 + .03 * Math.random(), lp: 3400 + 5200 * v, hp: 420, pan: .28 }); }
  crash(t, v) { t = this.at(t); this.shot(this.tone('r', 0), t, v * .5, this.drums, { rate: .62, lp: 5200, hp: 260, pan: .2 }); this.shot(this.tone('r', 1), t, v * .4, this.drums, { rate: .81, lp: 6000, hp: 300, pan: .35 }); this.noise(t, .7, .035 * v, 3600, .5, this.drums, .004, 2200); }
  hat(t, v) { t = this.at(t); this.noise(t, .05, .10 * v, 4300, 1.1, this.drums, .002, 3300); this.noise(t, .03, .03 * v, 900, 1.5, this.drums, .002); }
  kick(t, v) { t = this.at(t); const C = this.C, o = C.createOscillator(), g = this.G(0, this.drums); o.frequency.setValueAtTime(92, t); o.frequency.exponentialRampToValueAtTime(50, t + .05); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.32 * v, t + .004); g.gain.setTargetAtTime(0, t + .02, .055); o.connect(g); o.start(t); o.stop(t + .4); this.keep(o, t); }
  sweep(t, len, v) { t = this.at(t); this.noise(t, len, .045 * v, 1500, .55, this.drums, len * .45, 2700); }
  snare(t, v) { t = this.at(t); this.noise(t, .11, .22 * v, 1900, .7, this.drums, .002, 1500); const C = this.C, o = C.createOscillator(), g = this.G(0, this.drums); o.frequency.value = 196; g.gain.setValueAtTime(.09 * v, t); g.gain.setTargetAtTime(0, t, .03); o.connect(g); o.start(t); o.stop(t + .2); this.keep(o, t); }
  // ---- bass and piano
  bass(t, m, len, v) { t = this.at(t); if (this.lastB) { const g = this.lastB.g.gain; g.setTargetAtTime(0, t, .018); } const o = this.lastB = this.shot(this.tone('b', m), t, v * .52, this.low, { lp: 1000 + 1100 * v, pan: -.12 }); o.s.playbackRate.setValueAtTime(1.012, t); o.s.playbackRate.setTargetAtTime(1, t, .022); o.g.gain.setTargetAtTime(0, t + len, .07); }
  key(t, m, len, v) { t = this.at(t); const o = this.shot(this.tone('k', m), t, v * .52, this.pno, { lp: 900 + 3600 * v * v, pan: -.3 + (m - 48) * .012 }); o.g.gain.setTargetAtTime(0, t + len, .075); }
  choke(t0, t1) { t0 = this.at(t0); t1 = Math.max(t0 + .012, this.at(t1)); const g = this.gate.gain; g.cancelScheduledValues(t0); g.setTargetAtTime(0, t0, .009); g.setTargetAtTime(1, t1 - .006, .003); for (const [s, t] of this.live) if (t > t0) try { s.stop(t0); } catch { } this.live = this.live.filter(x => x[1] <= t0); }
  // ---- the horn. A reed, or near enough: two waves, a quiet one and a rude one, that swap over as he leans on it, through a throat, with some air that never quite turns into a note
  mouth() {
    const C = this.C, wave = A => { const n = A.length + 1, re = new Float32Array(n), im = new Float32Array(n); A.forEach((a, i) => { const p = i * i * .7; re[i + 1] = a * Math.sin(p); im[i + 1] = a * Math.cos(p); }); return C.createPeriodicWave(re, im, { disableNormalization: true }); };
    const h = this.h = {}, osc = w => { const o = C.createOscillator(); o.setPeriodicWave(w); o.frequency.value = 440; return o; }; h.a = osc(wave([.62, .30, .20, .085, .05, .022, .012])); h.b = osc(wave([.40, .42, .46, .36, .30, .19, .15, .115, .08, .06, .045, .032, .022, .015]));
    h.ga = this.G(1); h.gb = this.G(0); h.a.connect(h.ga); h.b.connect(h.gb); h.lp = C.createBiquadFilter(); h.lp.type = 'lowpass'; h.lp.Q.value = .4; h.lp.frequency.value = 1400; const bell = (f, g, q) => { const b = C.createBiquadFilter(); b.type = 'peaking'; b.frequency.value = f; b.gain.value = g; b.Q.value = q; return b; }, t1 = bell(620, 4.5, 1.1), t2 = bell(1350, 3, 1.4), cut = bell(2900, -5, .9);
    h.amp = this.G(0); h.ga.connect(t1); h.gb.connect(t1); t1.connect(t2); t2.connect(cut); cut.connect(h.lp); h.lp.connect(h.amp); h.amp.connect(this.hb);
    h.air = this.G(0); h.bp = C.createBiquadFilter(); h.bp.type = 'bandpass'; h.bp.Q.value = 1.1; h.bp.frequency.value = 1500; const hiss = C.createBufferSource(); hiss.buffer = this.S.noise; hiss.loop = true; hiss.connect(h.bp); h.bp.connect(h.air); h.air.connect(this.hb);
    h.vib = this.G(0); const l = C.createOscillator(); l.frequency.value = 5.3; l.connect(h.vib); const wob = C.createOscillator(), wg = this.G(3.5); wob.frequency.value = .83; wob.connect(wg); for (const o of [h.a, h.b]) { h.vib.connect(o.detune); wg.connect(o.detune); } h.trem = this.G(0); l.connect(h.trem); h.trem.connect(h.amp.gain); for (const o of [h.a, h.b, l, wob, hiss]) { o.start(); this.nodes.push(o); } }
  horn(t, m, v, o = {}) {
    t = this.at(t); const h = this.h, f = hz(m), P = [h.a.frequency, h.b.frequency], S = (p, x, at, tc) => p.setTargetAtTime(x, at, tc); for (const p of [...P, h.amp.gain, h.air.gain, h.ga.gain, h.gb.gain, h.lp.frequency, h.bp.frequency, h.vib.gain, h.trem.gain]) p.cancelScheduledValues(t);
    // pitch: slurred notes slide the last little bit, the others come up from underneath
    for (const p of P) if (o.slur) S(p, f, t, .009); else { p.setValueAtTime(f * Math.pow(2, -(o.scoop ? 1.1 * o.scoop : .18) / 12), t); S(p, f, t + (o.scoop ? .02 : 0), o.scoop ? .045 : .012); }
    const low = clamp((70 - m) / 16, 0, 1), loud = (o.ghost ? .15 : .26) * (.45 + .65 * v), pk = loud * (o.hard ? 1.25 : 1), edge = clamp((v - .42) * 1.25 + (o.hard ? .3 : 0), 0, .95) * (1 - .3 * low);
    if (o.slur) { S(h.amp.gain, loud, t, .02); } else { S(h.amp.gain, loud * .22, t, .005); S(h.amp.gain, pk, t + .008, .012); S(h.amp.gain, loud * .8, t + .07, .07); }
    S(h.ga.gain, 1 - edge * .75, t, .02); S(h.gb.gain, edge * .8, t, .016); S(h.gb.gain, edge * .5, t + .09, .10); const br = 800 + f * 1.15 + 3100 * v * v * (o.ghost ? .3 : 1); S(h.lp.frequency, br * (o.slur ? 1 : 1.25), t, .012); S(h.lp.frequency, br * .82, t + .08, .12);
    S(h.bp.frequency, clamp(f * 2.6, 900, 2600), t, .01); const air = (.013 + .022 * low) * (o.ghost ? 1.8 : 1); if (!o.slur) S(h.air.gain, air * 2.6, Math.max(this.C.currentTime, t - .012), .006); S(h.air.gain, air, t + .035, .05);
    h.vib.gain.setValueAtTime(0, t); h.trem.gain.setValueAtTime(0, t); h.f = f; h.loud = loud; h.from = t; const off = this.at(o.off || 0); if (o.long) { const late = t + Math.max(.32, (off - t) * .42); S(h.vib.gain, 21, late, .22); S(h.trem.gain, loud * .055, late, .25); S(h.amp.gain, loud * 1.02, t + .25, .3); }
    this.hushAt(off, o.long); }
  hushAt(t, long) { const h = this.h, r = long ? .055 : .022; h.end = t; h.amp.gain.setTargetAtTime(0, t, r); h.air.gain.setTargetAtTime(0, t + .01, r * 1.4); h.trem.gain.setTargetAtTime(0, t, .02); }
  hush(t) { t = this.at(t); const h = this.h; if (t >= h.end) return; for (const p of [h.amp.gain, h.air.gain, h.trem.gain]) p.cancelScheduledValues(t); this.hushAt(t, 1); }
  // leaning on a long one. k: how far in. Nobody has to tell it to stop: it runs out of breath if this isn't called
  hold(T, k) { const h = this.h, t = this.C.currentTime, L = h.loud * (.95 + .5 * k); for (const p of [h.amp.gain, h.air.gain, h.trem.gain, h.gb.gain, h.lp.frequency, h.vib.gain]) p.cancelScheduledValues(t); h.amp.gain.setTargetAtTime(L, t, .12); h.trem.gain.setTargetAtTime(L * .06 * k, t, .1); h.vib.gain.setTargetAtTime(k > .3 ? 24 * k : 0, t, .15); h.gb.gain.setTargetAtTime(.25 + .55 * k, t, .2); h.lp.frequency.setTargetAtTime(1500 + h.f * 1.1 + 1700 * k, t, .2); this.hushAt(t + .3, 1); }
  // ---- everyone who answers back
  hum(t, m, len, v) { t = this.at(t); const C = this.C, f = hz(m), g = this.G(0, this.front), o = C.createOscillator(), s = C.createOscillator(), l = C.createOscillator(), lg = this.G(0); s.type = 'sawtooth'; for (const p of [o.frequency, s.frequency]) { p.setValueAtTime(f * .965, t); p.setTargetAtTime(f, t, .045); } l.frequency.value = 5.6; lg.gain.setValueAtTime(0, t); lg.gain.setTargetAtTime(24, t + .3, .25); l.connect(lg); lg.connect(o.detune); lg.connect(s.detune);
    const og = this.G(.5, g); o.connect(og); for (const [fr, q, a] of [[430, 4, .55], [980, 7, .22], [2500, 9, .05]]) { const b = C.createBiquadFilter(), bg = this.G(a, g); b.type = 'bandpass'; b.frequency.value = fr; b.Q.value = q; s.connect(b); b.connect(bg); } g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(v * .34, t, .055); g.gain.setTargetAtTime(0, t + len, .09); this.noise(t, len, .006 * v, 2200, 1, this.front, .08); for (const x of [o, s, l]) { x.start(t); x.stop(t + len + .7); } }
  cab(t, a, b, len, v) { t = this.at(t); const C = this.C, g = this.G(0), q = C.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = 1500; q.Q.value = 1.5; q.connect(g); g.connect(this.front); for (const m of [a, b]) for (const c of [-5, 6]) { const o = C.createOscillator(); o.type = 'square'; o.frequency.value = hz(m); o.detune.value = c; o.connect(q); o.start(t); o.stop(t + len + .2); } g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(v * .055, t, .012); g.gain.setTargetAtTime(0, t + len, .03); }
  meow(t, m, len, v) { t = this.at(t); const C = this.C, f = hz(m), o = C.createOscillator(), g = this.G(0, this.front); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .84, t); o.frequency.linearRampToValueAtTime(f * 1.12, t + len * .3); o.frequency.linearRampToValueAtTime(f, t + len * .55); o.frequency.linearRampToValueAtTime(f * .75, t + len); for (const [x, y, z, q, a] of [[600, 1050, 560, 4, .8], [1700, 1500, 1000, 6, .4]]) { const b = C.createBiquadFilter(), bg = this.G(a, g); b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(x, t); b.frequency.linearRampToValueAtTime(y, t + len * .35); b.frequency.linearRampToValueAtTime(z, t + len); o.connect(b); b.connect(bg); } g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * .20, t + len * .22); g.gain.setTargetAtTime(0, t + len * .7, len * .14); o.start(t); o.stop(t + len * 1.8); }
  vibe(t, m, len, v) { t = this.at(t); const C = this.C, f = hz(m), g = this.G(0, this.front), tr = this.G(.8, g), l = C.createOscillator(), lg = this.G(.22, tr.gain); l.frequency.value = 5.1; l.connect(lg); for (const [r, a, tau] of [[1, 1, .9], [3.98, .20, .16], [9.7, .07, .035]]) { if (f * r > 11000) continue; const o = C.createOscillator(), og = this.G(0, tr); o.frequency.value = f * r; og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(a, t + .003); og.gain.setTargetAtTime(0, t + .004, tau); o.connect(og); o.start(t); o.stop(t + tau * 6); } g.gain.setValueAtTime(v * .34, t); g.gain.setTargetAtTime(0, t + len, .16); l.start(t); l.stop(t + 5.5); }
  // it only pretends to be in time with anything
  alone(on) { const t = this.C.currentTime; this.far.gain.setTargetAtTime(on ? .5 : 0, t, .4); }
  fade(v, tc = .25) { const t = this.C.currentTime; this.out.gain.cancelScheduledValues(t); this.out.gain.setTargetAtTime(v, t, tc); }
  drop() { this.fade(0, .1); for (const o of this.nodes) try { o.stop(this.C.currentTime + .8); } catch { } const o = this.out; setTimeout(() => o.disconnect(), 1500); }
}

// ================================================================ the room
export const info = { lights: 1 };
export const print = [0x0c2b27, 0x0f6a54, 0xff5f7c, 0xf6d9c4, 0xf7efdd];
export const band = { bpm: 138, beats: 8, wet: .02, tune() { } };
export const says = [["Go on. You've got the horn."], ["Same corner, same moon. Let's hear it."]];
export const geo = () => ({});
export function make(C, R) {
  const B = new Band(C.rng, e => { }); let kit = null, was = 0; R.bin.push(() => kit?.drop());
  const cue = { auto: 1, x: 0, y: 0, sy: 0, speed: 0, go: false, held: false, near: 9, asp: 1.6 };
  return { own: true, show: 130, enter() { B.reset({}); R.band_ = B; }, step(dt, hero, t, s) {
    const S = C.sound; if (S.c && !kit) { kit = new Kit_(S); was = S.c.currentTime; } let d = dt; if (kit) { const n = S.c.currentTime; if (S.on && n > was) d = Math.min(.25, n - was); was = n; kit.d = n - B.T - d; kit.warm(); } B.kit = S.on ? kit : null;
    cue.auto = s.auto; if (globalThis.CUE) Object.assign(cue, globalThis.CUE(B, cue)); B.step(d, cue); },
    view(cam) { cam.position.set(0, 0, 2); cam.up.set(0, 1, 0); cam.fov = 53; cam.lookAt(0, 0, 0); } };
}
