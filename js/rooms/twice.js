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
    this.h = { on: false, m: 69, t0: -9, off: 0, start: 0, n: 0, last: [], rest: -9, id: 0, since: 0, auto: false }; this.front = null; this.frontTill = -9; this.turn = 0; this.solo = !!o.solo; this.quietTill = -9; this.pat = [3]; this.sung = null; this.played = 0; this.auto = 1; this.slips = 0; this.anchor = this.beatT; this.gone = null; this.lonelyT = 1e9; this.lone = 0; this.humT = -9; this.longer = false; this.paws = null; this.stopFor = 0;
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
    if (last && s === 7) { const n = this.after(this.sec); this.emit(t, 'turn', { form: FORM[n]?.k || 'end' }); }
    if (this.paws) this.pad(t);
    if (alone) return this.lonely(t);
    if (this.stopFor > 0) return this.stopped(t, s, last);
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
  // stop time. One good bang at the top of the bar and the rest of it's yours
  stopped(t, s, last) { const K = this.kit, b = this.beat, c = this.chord(s); if (s === 0) { this.stopFor--; if (!this.stopFor) { this.emit(t, 'dark', { on: 0 }); K?.crash(t, .5); return; } this.path = []; const r = this.line(c, this.chord(8), 4)[0]; this.walk = r; this.emit(t, 'bass', { m: r, B: 0, bar: this.bar, v: 1 }); K?.bass(t, r, b * .8, .95); K?.kick(t, .5); K?.snare(t, .3); this.comp(t, 0, c, b * .3, .85); this.emit(t, 'bang'); } else if (s === 2 || s === 6) { this.emit(t, 'hat', { v: .4 }); K?.hat(t, .4); } if (this.stopFor === 1 && s > 4) { this.emit(t, 'snare', { v: .4 }); K?.snare(t, .22 + .06 * s); } }
  // ---- everybody else, if you ask them
  ask(who, m) {
    if (this.over || (this.form.k === 'alone' && who !== 'key')) return false; const T = this.T, b = this.beat, sw = this.sw, [g] = this.grid(T + .03, 1), c = this.chordAt(g), L = pcs(c), near = (m, S = L) => { for (let d = 0; d < 7; d++) { if (S.includes(mod(m + d))) return m + d; if (S.includes(mod(m - d))) return m - d; } return m; }, K = this.kit, at = [0, sw, 1, 1 + sw];
    if (who === 'moon') { let m = near(70 + this.R(6) | 0), d = this.R() < .5 ? 1 : -1; at.forEach((a, i) => { this.emit(g + a * b, 'moon', { m, len: b * .5 }); K?.vibe(g + a * b, m, i > 2 ? b * 1.6 : b * .7, .55); do m += d; while (!L.includes(mod(m))); if (i === 1) { m = near(m + d * 3); d = -d; } }); }
    else if (who === 'tank') { const P = [[0, 1 / 3, sw, 1, 1 + sw, 2, 2 + 1 / 3, 2 + sw, 3], [0, sw, 1 + sw, 2, 2 + sw, 3, 3 + 1 / 3], [0, 1 / 3, sw, 1, 1 + 1 / 3, 1 + sw, 2, 3]][this.turn++ % 3]; P.forEach((a, i) => { const t = g + a * b, f = [168, 168, 124, 96][(i * 3 + this.turn) % 4], v = i % 3 ? .5 : .85; this.emit(t, 'tom', { n: i, v }); K?.tom(t, v, f); if (i === P.length - 1) K?.crash(t, .45); }); this.heat = Math.min(1, this.heat + .12); }
    else if (who === 'lamp') { if (this.stopFor) return false; this.stopFor = 3; this.path = []; this.emit(T, 'dark', { on: 1 }); K?.choke(T + .02, T + .06); this.q = this.q.filter(e => e.t <= T || !/ride|bass|comp|brush|snare/.test(e.k)); }
    else if (who === 'sign') { const N = this.h.last.slice(-4); this.emit(T, 'buzz'); N.forEach((m, i) => { m = near(m); const t = g + at[i] * b; this.emit(t, 'tink', { m }); K?.key(t, m, b * (i === N.length - 1 ? 1.2 : .4), .66); K?.key(t, m - 12, b * .4, .4); }); }
    else if (who === 'her') { let m = near(74 + this.R(5) | 0); const N = [m, near(m - 3), near(m + 4)]; N.forEach((m, i) => { const t = g + at[i] * b, l = i > 1 ? b * 2 : b * .55; this.emit(t, 'hum', { m, len: l }); K?.hum(t, m, l + .05, .5); }); this.humT = g + b * 3; }
    else if (who === 'cab') { const m = near(63, leans(c)); for (const [d, l] of [[0, .28], [sw, .5]]) { this.emit(g + d * b, 'cab', { m }); K?.cab(g + d * b, m, near(m + 5, leans(c)), b * l, .5); } }
    else if (who === 'cat') { const m = near(72, leans(c)); this.emit(g, 'meow', { m }); K?.meow(g, m, b * 1.3, .5); if (this.R() < .7) this.catwalk(); }
    else if (who === 'steam') { this.emit(T, 'brush', { v: 1.6, B: 0 }); K?.sweep(T, b * 1.6, 2.4); }
    else if (who === 'key') { this.emit(T, 'tink', { m }); K?.key(T, m, b * .5, .7); }
    else this.comp(T + .004, this.slot, c, b * .5, .72); return true; }
  // hold on to a wrong one for long enough and you find the right one's next door
  mend(t) { const W = this.wrong, c = this.chordAt(t), L = pcs(c), b = this.beat; let m = W.m; for (const d of [1, -1, 2, -2]) if (L.includes(mod(W.m + d))) { m = W.m + d; break; } this.wrong = null; this.gone = null; this.h.on = true; this.h.start ||= t; this.h.long = true; this.h.breathe = 0; this.blow(t, m, { v: .8, x: W.x, y: W.y, mend: 1 }); this.h.long = true; this.emit(t, 'mend', { m }); }
  // the cat, on her way somewhere
  catwalk() { if (this.paws || this.form.k === 'alone' || this.over) return false; this.paws = { n: 0, m: 52 + this.rnd() * 4 | 0 }; return true; }
  pad(t) { const p = this.paws, c = this.chord(), L = pcs(c); if (this.h.on && !this.h.auto && p.n > 3) { this.paws = null; this.emit(t, 'paw', { m: p.m, n: p.n, end: 1 }); return; } p.m += p.n % 4 === 3 ? 1 : 2; if (!L.includes(mod(p.m)) && p.n % 3) p.m++; p.n++; const end = p.m > 74 || p.n > 13; this.emit(t, 'paw', { m: p.m, n: p.n, end }); this.kit?.key(t, p.m, this.beat * .3, .42 + .2 * this.rnd()); if (end) this.paws = null; }
  // everyone else has stopped
  lonely(t) { if (this.slot === 0 && this.bar === 4) { const c = { r: mod(5 + this.key), k: 'lyd' }, hand = this.voice(c, 0); this.hand = hand; this.emit(t, 'comp', { hand, c, len: 5, v: .4, last: 1 }); hand.forEach((n, i) => this.kit?.key(t + i * .05, n, 6, .36)); this.kit?.bass(t, 29 + mod(this.key) > 36 ? 29 + mod(this.key) - 12 + 12 : 29 + mod(this.key), 5, .6); } }
  on_() { this.slot++; if (this.slot & 1) return; this.beatT += this.beat; if (this.slot < 8) return; this.slot = 0; if (this.x && this.x.sec === this.sec && this.x.bar === this.bar) this.x = null; this.bar++; this.recent = this.recent.filter(x => x > this.T - 8); if (this.bar >= this.form.bars) { this.sec = this.after(this.sec); this.bar = 0; this.path = []; if (this.sec >= FORM.length) { this.over = true; this.sec = FORM.length - 1; this.bar = FORM[this.sec].bars - 1; this.slot = 7; } } }

  // ================================ the horn
  // the nearest note that suits: something solid on the beat, anything in the scale between
  choose(want, c, strong, jump) { const L = strong ? leans(c) : pcs(c), last = this.h.m, far = Math.abs(want - last); let best = Math.round(want), bs = 1e9; for (let m = Math.max(53, Math.round(want) - 7); m <= Math.min(86, Math.round(want) + 7); m++) { if (!L.includes(mod(m))) continue; const d = Math.abs(m - last); let s = Math.abs(m - want) + (m === last ? 5 : 0); if (!strong && d <= 2 && d) s -= 1.6; if (d > 9 && far < 7) s += 3; if (this.h.last.length > 1 && m === this.h.last[this.h.last.length - 2] && !jump) s += 2.4; if (s < bs) { bs = s; best = m; } } return best; }
  sour(want, c) { let best = Math.round(want), bs = 1e9; KIND[c.k].bad.forEach((i, n) => { for (let o = 3; o < 8; o++) { const m = o * 12 + mod(c.r + i); if (m < 55 || m > 84) continue; const s = Math.abs(m - want) + n * 1.1; if (s < bs) { bs = s; best = m; } } }); return best; }
  blow(t, m, o = {}) {
    const h = this.h, slur = h.on && !o.tongue; h.on = true; h.auto = !!o.auto; h.m = m; h.t0 = t; h.until = o.len ? t + o.len : 0; h.id++; h.last.push(m); if (h.last.length > 5) h.last.shift(); if (!h.start) { h.start = t; h.n = 0; } h.n++; this.recent.push(t); const v = o.v ?? .7;
    this.emit(t, 'horn', { m, v, id: h.id, len: o.len || 0, auto: h.auto, wrong: !!o.wrong, ghost: !!o.ghost, hard: !!o.hard, x: o.x, y: o.y, again: !!o.again, first: h.n === 1, mend: o.mend, c: this.chord() });
    this.kit?.horn(t, m, v, { slur, scoop: o.scoop || 0, ghost: o.ghost, hard: o.hard, off: h.until || t + .4, long: (o.len || 0) > this.beat * 1.2 }); return h.id; }
  stop(t, why) { const h = this.h; if (!h.on) return; h.on = false; h.rest = t; h.until = 0; this.emit(t, 'hornoff', { id: h.id, n: h.n }); this.kit?.hush(t); const n = h.n; h.start = 0; if (why === 'done' && n > 1) this.reply(t, n); }
  // which of the triplets or swung eighths comes next
  grid(from, loose) { const b = this.beat, a = this.anchor, F = loose ? [0, 1 / 3, this.sw] : [0, this.sw]; let best = 1e9, w = 0; const k = Math.floor((from - a) / b); for (let i = k; i < k + 3; i++) for (const f of F) { const g = a + (i + f) * b; if (g >= from && g < best) { best = g; w = f; } } return [best, w === 0]; }
  // what the person wants
  human(cue) {
    const h = this.h, T = this.T, b = this.beat, want = 68 + cue.y * 14; if (this.over) return this.stop(T);
    if (this.wrong && cue.near > .38) this.wrong.away = 1;
    if (this.wrong && !this.wrong.auto && cue.held && cue.near < .3 && T - this.wrong.t > b * .85) return this.mend(T + .01);
    if (h.on && !h.auto && !cue.go && !cue.held) { if (T - h.t0 > (h.n > 2 ? b * .95 : b * .7)) this.stop(T + .01, 'done'); }
    if (cue.held && h.on && !h.auto && h.long) { this.kit?.hold(T, Math.min(1, (T - h.t0) / 1.6)); if (T - h.t0 > b * 9) { this.stop(T + .01, 'done'); h.breathe = T + b; } return; }
    if (!cue.go && !cue.held) { h.long = false; return; } if (T < (h.breathe || 0)) return;
    if (h.on && h.auto) { this.stop(T); }
    const from = Math.max(T + .012, (this.lastG || -9) + .03), [g, down] = this.grid(from, !h.on); if (g > T + .07) return; this.lastG = g; const c = this.chordAt(g), gap = g - h.t0;
    if (h.on) { // fast hands get every note, slow ones get long notes
      const need = cue.speed > .8 ? .2 : cue.speed > .35 ? .6 : 1.2; if (gap < b * need) return; if (h.start && g - h.start > b * 9.5 && down) { this.stop(g, 'breath'); h.breathe = g + b * .92; return; } if (cue.speed > .5 && this.R() < .13 && h.n > 2 && !down) return; }
    let m, wrong = false, again = false; const W = this.wrong; h.since++;
    if (W && W.away && !cue.held && cue.near < .2 && T - W.t > b * 1.1) { this.bend(cue); return; } // went off and came back to it
    const edge = Math.abs(cue.x) > .985 || Math.abs(cue.y) > .985, luck = (this.slips === 0 ? h.since > 9 && this.R() < .4 : h.since > 34 && this.R() < .04);
    if (!W && (edge && h.since > 5 || luck) && T - this.lastWait > b * 8) { this.slip(g, this.sour(want, c), cue); return; }
    m = this.choose(want, c, down, cue.speed > 1.2); const ghost = down && h.on && cue.speed > .8 && this.R() < .16; if (m === h.m && h.on && this.R() < .7) return;
    h.long = !!cue.held; this.blow(g + (down ? .022 : .004), m, { v: ghost ? .3 : clamp(.5 + .2 * cue.speed, .5, .9) * (down ? .92 : 1.05), ghost, tongue: !down && this.R() < .7, scoop: !h.on && this.R() < .5 ? 1 : 0, x: cue.x, y: cue.sy ?? cue.y, wrong, again }); }
  chordAt(g) { const k = Math.round((g - this.anchor) / this.beat * 2 - .2); return this.chord(this.slotOf(g)); }
  slotOf(g) { // which half-beat of the bar that is. beatT and slot are where the band's got to in advance
    const at = this.beatT + (this.slot & 1 ? this.beat * this.sw : 0), n = Math.round((g - at) / (this.beat * .5)); return clamp(this.slot + n, 0, 15); }
  // ---- a hard one, wherever the pointer is
  hit(cue) {
    const T = this.T, W = this.wrong; this.tapped = true; if (this.over) return; if (W && cue.near < .27) return this.bend(cue);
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
    hand.forEach((n, i) => this.kit?.key(t + i * .004, n, b * 1.6, 1.05)); this.kit?.crash(t, 1); this.kit?.kick(t, .85); this.heat = Math.min(1, this.heat + .3);
    const e = { m: W.m, x: W.x, y: W.y, c, by: k, was, key: this.key, n: this.bends.length }; this.bends.push(e); this.emit(t, 'bend', e); this.emit(t, 'comp', { hand, c, len: b * 1.6, v: 1, tutti: 1 }); }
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
    if (f.k === 'A2' && bar === 6 && s === 6) this.catwalk();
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
    this.out = G(.46, S.master); const room = C.createConvolver(), n = C.sampleRate * .95 | 0, b = C.createBuffer(2, n, C.sampleRate); // a low ceiling and a lot of coats
    for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let l = 0, sum = 0; for (let i = 0; i < n; i++) { const u = i / n; l += ((Math.random() * 2 - 1) - l) * (.42 - .3 * u); d[i] = l * Math.pow(1 - u, 4) * Math.min(1, i / 240); } for (const [ms, a] of [[7, .5], [13, -.42], [19, .36], [29, .3], [41, -.22]]) d[(ms + k * 2.3) * C.sampleRate / 1000 | 0] += a * .5; for (let i = 0; i < n; i++) sum += d[i] * d[i]; const g = 1 / Math.sqrt(sum); for (let i = 0; i < n; i++) d[i] *= g; }
    room.normalize = false; room.buffer = b; const wet = G(.5, this.out); room.connect(wet); const send = v => G(v, room);
    const strip = (v, w) => { const g = G(v, this.out); g.connect(send(w)); return g; }; this.gate = strip(1, .16); this.drums = G(1.3, this.gate); this.low = G(1.7, this.gate); this.pno = G(1, this.gate); this.front = strip(1.35, .5); this.hb = strip(1, .34); this.far = G(0); this.hb.connect(this.far); this.far.connect(send(1.5));
    this.mouth(); this.todo = []; for (let m = 30; m <= 50; m++) this.todo.push(['b', m]); for (let m = 50; m <= 74; m++) this.todo.push(['k', m]); this.todo.unshift(['r', 0], ['r', 1], ['b', 38], ['b', 36]);
  }
  at(t) { return Math.max(this.C.currentTime + .001, t + this.d); }
  // a few at a time, so nobody notices them tuning up
  warm() { const j = this.todo.shift(); if (j) this.tone(...j); }
  tone(k, m) {
    const id = k + m; if (this.buf[id]) return this.buf[id]; const C = this.C, sr = C.sampleRate, f0 = hz(m), len = k === 'r' ? 1.9 : k === 'b' ? 1.7 : Math.min(2.4, 1.1 + 200 / f0), n = sr * len | 0, b = C.createBuffer(1, n, sr), d = b.getChannelData(0), TAU = Math.PI * 2;
    const ring = (f, a, tau, late = 0) => { if (f > sr * .45) return; const r = Math.exp(-1 / (tau * sr)), w = TAU * f / sr, c = 2 * r * Math.cos(w), r2 = r * r, ph = Math.random() * TAU; let y1 = a * Math.sin(ph), y2 = a * Math.sin(ph - w) / r; const N = Math.min(n, tau * sr * 8 | 0), L = late * sr; for (let i = 0; i < N; i++) { const y = c * y1 - r2 * y2; y2 = y1; y1 = y; d[i] += late ? y * (1 - Math.exp(-i / L)) : y; } };
    if (k === 'k') { const B = .00035 * Math.pow(2, (m - 60) / 12); for (let i = 1; i < 13; i++) { const f = i * f0 * Math.sqrt(1 + B * i * i), a = Math.abs(Math.sin(i * Math.PI / 7.3)) / Math.pow(i, 1.05) * Math.exp(-i * .13 * f0 / 330), tau = 1.5 * Math.pow(220 / f0, .5) / (1 + .3 * i); for (const [c, q] of [[-.7, .55], [.8, .45]]) { ring(f * Math.pow(2, c / 1200), a * q * .7, tau * .28); ring(f * Math.pow(2, c / 1200), a * q * .4, tau); } } }
    else if (k === 'b') { for (let i = 1; i < 15; i++) { const f = i * f0 * Math.sqrt(1 + .00006 * i * i), a = Math.abs(Math.sin(i * Math.PI * .23)) / Math.pow(i, .5) * Math.exp(-i * .075) * (f > 280 ? 2.7 : 1); ring(f, a * .75, .95 / (1 + .2 * (i - 1)), i > 2 && i < 7 ? .02 : 0); ring(f, a * .7, .16 / (1 + .1 * i)); }
      for (const [f, a, tau] of [[392, .55, .035], [655, .60, .026], [980, .42, .018], [1510, .22, .010]]) ring(f, a, tau); } // the string and the wood. On a laptop that's all of him you get
    else { let r = 3 + m * 11; const rn = () => { r = (r * 16807 + 11) % 2147483647; return (r % 100000) / 100000; }; for (let i = 0; i < 46; i++) { const u = (i + rn()) / 46, f = 390 * Math.pow(19, u); ring(f, .05 * Math.pow(f / 900, -.25) * (.5 + rn()), .5 * Math.pow(600 / f, .4) * (.6 + .6 * rn()), .004); ring(f * 1.013, .07 * (.4 + rn()), .07 * (.6 + .8 * rn())); } for (const [f, a, u] of [[930, .22, .11], [1490, .30, .09], [2310, .32, .075], [3170, .26, .06], [4460, .18, .045], [5900, .10, .04]]) ring(f * (1 + m * .017), a, u); }
    // the hammer, the finger, the stick
    let l = 0, l2 = 0; const q = k === 'b' ? .06 : k === 'k' ? .16 : .8, dur = (k === 'r' ? .05 : k === 'b' ? .03 : .018) * sr, amp = k === 'r' ? .16 : k === 'b' ? .9 : .32; for (let i = 0; i < dur * 4 && i < n; i++) { const w = Math.random() * 2 - 1; l += (w - l) * q; l2 += (l - l2) * (k === 'r' ? .35 : .02); d[i] += (l - l2) * amp * Math.exp(-i / dur); }
    let p = 0; const at = k === 'r' ? 30 : k === 'b' ? 170 : 60, z = sr * .06; for (let i = 0; i < n; i++) { d[i] *= Math.min(1, i / at) * Math.min(1, (n - i) / z); p = Math.max(p, Math.abs(d[i])); } for (let i = 0; i < n; i++) d[i] *= .9 / p; return this.buf[id] = b; }
  shot(b, t, v, to, { rate = 1, lp = 0, hp = 0, pan = 0 } = {}) { const C = this.C, s = C.createBufferSource(), g = this.G(v); s.buffer = b; s.playbackRate.value = rate; let o = s; for (const [f, ty] of [[lp, 'lowpass'], [hp, 'highpass']]) if (f) { const q = C.createBiquadFilter(); q.type = ty; q.frequency.value = f; q.Q.value = .5; o.connect(q); o = q; } o.connect(g); if (pan && C.createStereoPanner) { const p = C.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(to); } else g.connect(to); s.start(t); this.keep(s, t); return { s, g }; }
  keep(s, t) { this.live.push([s, t]); if (this.live.length > 60) this.live.splice(0, 20); }
  noise(t, len, v, f, Q, to, a, f2 = 0, type = 'bandpass') { const C = this.C, s = C.createBufferSource(), q = C.createBiquadFilter(), g = this.G(0); s.buffer = this.S.noise; s.loop = true; q.type = type; q.Q.value = Q; q.frequency.setValueAtTime(f, t); if (f2) q.frequency.linearRampToValueAtTime(f2, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setTargetAtTime(0, t + a, (len - a) * .4); s.connect(q); q.connect(g); g.connect(to); s.start(t, Math.random() * 1.5); s.stop(t + len * 1.6 + .05); this.keep(s, t); }
  // ---- drums
  ride(t, v) { t = this.at(t); this.shot(this.tone('r', Math.random() < .5 ? 0 : 1), t, v * .66, this.drums, { rate: .985 + .03 * Math.random(), lp: 3400 + 5200 * v, hp: 420, pan: .28 }); }
  crash(t, v) { t = this.at(t); this.shot(this.tone('r', 0), t, v * .38, this.drums, { rate: .62, lp: 5200, hp: 260, pan: .2 }); this.shot(this.tone('r', 1), t, v * .3, this.drums, { rate: .81, lp: 6000, hp: 300, pan: .35 }); this.noise(t, .7, .035 * v, 3600, .5, this.drums, .004, 2200); }
  hat(t, v) { t = this.at(t); this.noise(t, .05, .10 * v, 4300, 1.1, this.drums, .002, 3300); this.noise(t, .03, .03 * v, 900, 1.5, this.drums, .002); }
  kick(t, v) { t = this.at(t); const C = this.C, o = C.createOscillator(), g = this.G(0, this.drums); o.frequency.setValueAtTime(92, t); o.frequency.exponentialRampToValueAtTime(50, t + .05); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.32 * v, t + .004); g.gain.setTargetAtTime(0, t + .02, .055); o.connect(g); o.start(t); o.stop(t + .4); this.keep(o, t); }
  tom(t, v, f) { t = this.at(t); const C = this.C, o = C.createOscillator(), g = this.G(0, this.drums); o.frequency.setValueAtTime(f * 1.35, t); o.frequency.setTargetAtTime(f, t, .03); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.30 * v, t + .003); g.gain.setTargetAtTime(0, t + .03, .10); o.connect(g); o.start(t); o.stop(t + .8); this.keep(o, t); this.noise(t, .03, .08 * v, 1300, .8, this.drums, .001); }
  // the number eleven. It isn't in time with anything
  engine(v, f) { if (!this.eng) { const C = this.C, a = C.createOscillator(), b = C.createOscillator(), q = C.createBiquadFilter(), g = this.G(0, this.front), n = C.createBufferSource(), nq = C.createBiquadFilter(), ng = this.G(.5, g), tr = this.G(.25), l = C.createOscillator(); a.type = b.type = 'sawtooth'; q.type = 'lowpass'; q.frequency.value = 260; n.buffer = this.S.noise; n.loop = true; nq.type = 'lowpass'; nq.frequency.value = 340; a.connect(q); b.connect(q); q.connect(g); n.connect(nq); nq.connect(ng); l.frequency.value = 13; l.connect(tr); tr.connect(ng.gain); for (const o of [a, b, n, l]) { o.start(); this.nodes.push(o); } this.eng = { a, b, g, l, q }; } const E = this.eng, t = this.C.currentTime; E.a.frequency.setTargetAtTime(f, t, .08); E.b.frequency.setTargetAtTime(f * 1.507, t, .08); E.l.frequency.setTargetAtTime(f * .3, t, .1); E.q.frequency.setTargetAtTime(150 + f * 3, t, .1); E.g.gain.setTargetAtTime(v, t, .09); }
  brakes() { const t = this.C.currentTime + .01; this.noise(t, .55, .10, 5200, .5, this.front, .01, 2600); this.noise(t + .5, .22, .06, 1100, .8, this.front, .01, 700); }
  sweep(t, len, v) { t = this.at(t); this.noise(t, len, .045 * v, 1500, .55, this.drums, len * .45, 2700); }
  snare(t, v) { t = this.at(t); this.noise(t, .11, .22 * v, 1900, .7, this.drums, .002, 1500); const C = this.C, o = C.createOscillator(), g = this.G(0, this.drums); o.frequency.value = 196; g.gain.setValueAtTime(.09 * v, t); g.gain.setTargetAtTime(0, t, .03); o.connect(g); o.start(t); o.stop(t + .2); this.keep(o, t); }
  // ---- bass and piano
  bass(t, m, len, v) { t = this.at(t); if (this.lastB) { const g = this.lastB.g.gain; g.setTargetAtTime(0, t, .018); } const o = this.lastB = this.shot(this.tone('b', m), t, v * .52, this.low, { lp: 2300 + 1500 * v, pan: -.12 }); o.s.playbackRate.setValueAtTime(1.012, t); o.s.playbackRate.setTargetAtTime(1, t, .022); o.g.gain.setTargetAtTime(0, t + len, .07); }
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

// ================================================================ scissors and paper
// Every shape's a flat bit of paper with an ink on it. Two inks and the paper, so four colours, counting the one you get where they cross.
const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, mix = (a, b, k) => a + (b - a) * k;
const h1 = i => { const s = sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
// [first plate, second plate, swap, covers what's under it]
const INK = { W: [0, 0, 0, 1], A: [1, 0, 0, 1], B: [0, 1, 0, 1], K: [1, 1, 0, 1], a: [1, 0, 0, 0], b: [0, 1, 0, 0], x: [0, 0, .25, 0] };
const shape = p => { const c = p.map(q => new THREE.Vector2(q[0], q[1])); let ar = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; ar += a[0] * b[1] - b[0] * a[1]; } if (ar < 0) { p = p.slice().reverse(); c.reverse(); } return { p: p.flat(), t: THREE.ShapeUtils.triangulateShape(c, []).flat() }; };
// a circle the way scissors do it: a lot of short straight snips, none of them the same
const snip = (n, seed = 1, w = .02) => { const o = []; let a = h1(seed) * .4; for (let i = 0; i < n; i++) { const r = 1 + (h1(seed + i * 3.1) - .5) * w * 2; o.push([cos(a) * r, sin(a) * r]); a += TAU / n * (1 + (h1(seed + i * 1.7) - .5) * .5); if (a > TAU + h1(seed) * .4 - TAU / n * .4) break; } return o; };
// and a torn edge
const tear = (P, amt, step, seed = 1) => { const o = []; let k = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], L = hyp(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / step)), nx = (b[1] - a[1]) / (L || 1), ny = -(b[0] - a[0]) / (L || 1); for (let j = 0; j < n; j++) { const u = j / n, d = j ? ((h1(seed + k * 1.31) - .5) * .7 + (h1(seed + Math.floor(k / 4) * 7.7) - .5)) * amt : 0; k++; o.push([mix(a[0], b[0], u) + nx * d, mix(a[1], b[1], u) + ny * d]); } } return o; };
export class Cut {
  constructor(n = 60000) { this.n = n; this.v = new Float32Array(n * 6); this.i = 0; this.M = [1, 0, 0, 1, 0, 0]; this.stack = []; }
  begin() { this.i = 0; this.M = [1, 0, 0, 1, 0, 0]; this.stack.length = 0; }
  push(x = 0, y = 0, r = 0, sx = 1, sy = sx) { this.stack.push(this.M); const [a, b, c, d, e, f] = this.M, C = cos(r), S = sin(r), A = C * sx, B = S * sx, D = -S * sy, E = C * sy; this.M = [a * A + c * B, b * A + d * B, a * D + c * E, b * D + d * E, a * x + c * y + e, b * x + d * y + f]; return this; }
  pop() { this.M = this.stack.pop(); return this; }
  at(x, y) { const M = this.M; return [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]]; }
  put(s, ink, k = 1) { const I = typeof ink === 'string' ? INK[ink] : ink, M = this.M, v = this.v, p = s.p; if (this.i + s.t.length > this.n) return this; let o = this.i * 6; for (const j of s.t) { const x = p[j * 2], y = p[j * 2 + 1]; v[o++] = M[0] * x + M[2] * y + M[4]; v[o++] = M[1] * x + M[3] * y + M[5]; v[o++] = I[0] * k; v[o++] = I[1] * k; v[o++] = I[2]; v[o++] = I[3]; } this.i += s.t.length; return this; }
  // four corners and no fuss
  quad(a, b, c, d, ink, k) { Q4.p = [a[0], a[1], b[0], b[1], c[0], c[1], d[0], d[1]]; return this.put(Q4, ink, k); }
  tri(a, b, c, ink, k) { T3.p = [a[0], a[1], b[0], b[1], c[0], c[1]]; return this.put(T3, ink, k); }
  // a strip from one spot to another, w wide at one end and w2 at the other
  bar(x0, y0, x1, y1, w, ink, w2 = w, k) { const dx = x1 - x0, dy = y1 - y0, l = hyp(dx, dy) || 1, nx = -dy / l / 2, ny = dx / l / 2; return this.quad([x0 + nx * w, y0 + ny * w], [x0 - nx * w, y0 - ny * w], [x1 - nx * w2, y1 - ny * w2], [x1 + nx * w2, y1 + ny * w2], ink, k); }
  box(x, y, w, h, ink, k) { return this.quad([x, y], [x + w, y], [x + w, y + h], [x, y + h], ink, k); }
}
const Q4 = { p: [], t: [0, 1, 2, 0, 2, 3] }, T3 = { p: [], t: [0, 1, 2] };
// a line through points. A third number of 1 makes a corner there. Kept a bit straight on purpose
const through = (P, step = .06) => { const n = P.length, o = [], at = i => P[(i + n) % n]; for (let i = 0; i < n; i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), s = Math.max(1, Math.min(9, Math.round(hyp(c[0] - b[0], c[1] - b[1]) / step))); for (let j = 0; j < s; j++) { const u = j / s, u2 = u * u, u3 = u2 * u, r = []; for (const k of [0, 1]) { const m1 = b[2] ? 0 : (c[k] - a[k]) * .5, m2 = c[2] ? 0 : (d[k] - b[k]) * .5, m1_ = b[2] ? (c[k] - b[k]) : m1, m2_ = c[2] ? (c[k] - b[k]) : m2; r.push((2 * u3 - 3 * u2 + 1) * b[k] + (u3 - 2 * u2 + u) * m1_ + (-2 * u3 + 3 * u2) * c[k] + (u3 - u2) * m2_); } o.push(r); } } return o; };
const cutout = (P, step) => shape(through(P, step));

// ================================================================ the cast
const DISC = snip(19, 4, .012), MOON = shape(snip(27, 9, .006)), DOT = shape(snip(9, 2, .05)), HALF = shape([...snip(20, 6, .02).filter(p => p[1] > -.02)]);
const HEAD = cutout([[.02, .085], [.055, .06], [.058, .03], [.074, .008, 1], [.055, -.004], [.056, -.03], [.03, -.055], [-.01, -.05], [-.05, -.02], [-.052, .05]], .03), HAT = shape([[-.085, .058], [.098, .048], [.10, .062], [.055, .07], [.048, .122], [-.046, .128], [-.056, .075], [-.088, .074]]);
const JACKET = cutout([[-.098, -.03, 1], [.10, -.045, 1], [.088, .10], [.105, .22], [.10, .31], [.045, .355], [-.03, .36], [-.092, .325], [-.112, .23], [-.085, .11]], .05), SHOE = shape([[-.035, 0], [.075, 0], [.072, .018], [.03, .042], [-.03, .045]]);
// the man with the horn. Facing right; f turns him round. th: where he's pointing it. Returns the mouth of the horn, on the page
function man(c, x, y, s, f, th, pose, ink, brass, o = {}) {
  const lean = pose === 'down' ? -.02 : pose === 'oops' ? .10 : -clamp(th, -.5, 1.2) * .24 - (o.dig || 0) * .16, tap = o.tap ? .28 : 0; c.push(x, y, 0, s * f, s);
  const hip = [.0, .455], leg = (kx, ky, ax, ay, r) => { c.bar(hip[0], hip[1] + .03, kx, ky, .115, ink, .09); c.bar(kx, ky + .012, ax, ay, .092, ink, .062); c.push(ax, ay - .035, r).put(SHOE, ink).pop(); };
  leg(-.055, .245, -.105, .035, 0); leg(.05 + (pose === 'oops' ? .03 : 0), .25, .085, .035, tap);
  c.push(hip[0], hip[1], lean); c.put(JACKET, ink); const S = [.03, .315]; if (o.shirt) c.tri([.055, .335], [.088, .26], [.03, .16], o.shirt);
  // head and hat, looking along the horn
  const tilt = pose === 'down' ? -.16 : pose === 'oops' ? -.05 : clamp(th, -.6, 1.1) * .62 - lean; c.push(.012, .40, tilt); c.bar(-.004, -.075, 0, .0, .058, ink); c.put(HEAD, ink); c.put(HAT, ink).pop();
  const lips = pose === 'play' ? [.012 + cos(tilt) * .068 + sin(tilt) * .018, .40 + sin(tilt) * .068 - cos(tilt) * .018] : [.13, .17], a = pose === 'play' ? th - lean : pose === 'oops' ? -.75 : -1.15, C = cos(a), Z = sin(a), L = q => [lips[0] + C * q[0] - Z * q[1], lips[1] + Z * q[0] + C * q[1]], el = [S[0] + .10 + .03 * C, S[1] - .15 + .05 * Z], g1 = L([.17, -.012]), g2 = L([.215, -.03]);
  c.bar(S[0] - .015, S[1] - .01, el[0] - .04, el[1] + .035, .075, ink, .06); c.bar(el[0] - .04, el[1] + .035, g2[0], g2[1], .058, ink, .04);
  c.push(lips[0], lips[1], a); c.bar(0, 0, .33, 0, .017, brass, .022); c.bar(.10, -.045, .28, -.045, .016, brass); c.bar(.10, -.05, .10, .005, .016, brass); c.bar(.28, -.05, .28, .005, .016, brass); for (const v of [.165, .195, .225]) c.bar(v, -.052, v, .034, .016, brass); c.quad([.32, -.013], [.425, -.062], [.432, .062], [.32, .013], brass); c.pop();
  c.bar(S[0] - .03, S[1] + .0, el[0], el[1], .078, ink, .062); c.bar(el[0], el[1], g1[0], g1[1], .06, ink, .044); const e = L([.43, 0]), p = c.at(e[0], e[1]); c.pop(); c.pop(); return p; }

const CATB = cutout([[-.42, .40], [-.20, .47], [.06, .44], [.26, .47], [.38, .52, 1], [.40, .40], [.30, .27], [.05, .235], [-.22, .25], [-.42, .24], [-.47, .32]], .07), CATH = cutout([[-.105, .02], [-.10, .10], [-.085, .22, 1], [-.02, .135], [.04, .135], [.10, .21, 1], [.115, .08], [.10, -.02], [.035, -.075], [-.045, -.075]], .05);
// the cat. Facing right. n: which foot. pose: walk, sit, huff
function cat(c, x, y, s, f, n, ink, eye, o = {}) { c.push(x, y, 0, s * f, s); const w = n & 1 ? 1 : -1, hump = o.huff ? .12 : 0;
  for (const [a, k] of [[-.36, 1], [-.27, -1], [.22, -1], [.31, 1]]) { const d = .085 * w * k; c.bar(a, .32, a + d * .5, .15, .095, ink, .062); c.bar(a + d * .5, .16, a + d, .0, .06, ink, .042); c.box(a + d - .02, 0, .068, .026, ink); }
  c.push(0, 0, 0, 1, 1 + hump).put(CATB, ink).pop(); let px = -.43, py = .37; const T = o.huff ? [[-.52, .52], [-.50, .72], [-.40, .92]] : [[-.60, .36], [-.73, .48], [-.70 + .02 * w, .66], [-.61 + .03 * w, .74]]; T.forEach(([qx, qy], i) => { c.bar(px, py, qx, qy, (o.huff ? .10 : .066) - i * .007, ink, (o.huff ? .12 : .06) - i * .007); px = qx; py = qy; });
  c.push(.47, .53 + (o.up ? .04 : 0), o.up ? .35 : -.05).put(CATH, ink); if (eye) { c.push(.045, .045, .1, .028, .02).put(DOT, eye).pop(); } c.pop(); c.pop(); }
// the cat sitting down, from behind, or from in front if there's something to look at. Her tail hangs off whatever she's on
const SAT = cutout([[-.17, 0, 1], [-.205, .13], [-.15, .30], [-.115, .37], [-.125, .43], [-.13, .575, 1], [-.055, .515], [.04, .515], [.11, .58, 1], [.112, .43], [.10, .37], [.13, .28], [.175, .12], [.15, 0, 1]], .05);
function sat(c, x, y, s, f, n, ink, eye, up) { c.push(x, y, 0, s * f, s * (up ? 1.14 : 1)).put(SAT, ink); let px = .10, py = .05; for (const [qx, qy] of [[.23, .0], [.27, -.16], [.24 + .03 * n, -.30], [.30 + .06 * n, -.40]]) { c.bar(px, py, qx, qy, .062, ink, .055); px = qx; py = qy; } if (eye) for (const e of [-.058, .042]) c.push(e, .43, 0, .030, .034).put(DOT, eye).pop(); c.pop(); }

// the woman at the window. Facing right, about one high from the sill to the top of her hair. o: how open her mouth is, 0 to 2. back: her head goes back for the high ones
const HAIR = cutout([[-.30, .60, 1], [-.36, .74], [-.33, .92], [-.20, 1.05], [-.02, 1.10], [.16, 1.05], [.24, .96], [.22, .88, 1], [.05, .84], [-.02, .70], [-.03, .56, 1], [-.14, .50], [-.24, .52]], .09), CURL = cutout([[-.38, .52, 1], [-.24, .62], [-.16, .52], [-.20, .40], [-.34, .40], [-.46, .46, 1]], .07);
const JAW = [0, .030, .047], FACES = [0, 1, 2].map(o => { const j = JAW[o]; return cutout([[.05, .98], [.19, .96], [.235, .90], [.232, .845], [.222, .81, 1], [.284, .732, 1], [.280, .712], [.232, .698, 1], [.243, .670, 1], [.240, .656], [.185, .644, 1], [.18, .630 - j * .7, 1], [.228, .624 - j * 1.35, 1], [.226, .606 - j * 1.4], [.200, .586 - j * 1.4, 1], [.215, .545 - j * 1.5], [.165, .505 - j * 1.35], [.07, .515 - j * .8], [-.02, .58 - j * .3], [-.10, .70], [-.10, .86]], .05); });
const NECK = cutout([[-.13, .72], [.075, .60, 1], [.058, .42], [.085, .30], [.20, .22], [.33, .16], [.395, .06], [.40, -.12, 1], [-.44, -.12, 1], [-.42, .08], [-.33, .19], [-.17, .27], [-.125, .40]], .07), DRESS = cutout([[-.45, -.12, 1], [-.43, .06], [-.33, .13], [-.20, .02], [.02, -.02], [.20, .03], [.31, .12], [.41, .04], [.42, -.12, 1]], .06);
function woman(c, x, y, s, f, o, back, skin, hair, dress, lip) {
  c.push(x, y, 0, s * f, s); c.put(NECK, skin); c.put(DRESS, dress); c.push(-.02, .56, back * .34).push(.02, -.56); c.put(CURL, hair); c.put(FACES[o], skin); c.put(HAIR, hair);
  // an eye that's shut, an eyebrow, an earring
  c.bar(.115, .815, .175, .80, .016, hair, .010); c.bar(.175, .80, .205, .812, .010, hair, .004); c.bar(.10, .885, .20, .895, .012, hair, .005); const j = JAW[o]; if (lip) c.quad([.215, .668], [.241, .667], [.238, .656], [.19, .645], lip); if (o && lip) c.quad([.184, .626 - j * .7], [.227, .623 - j * 1.35], [.225, .607 - j * 1.4], [.205, .600 - j * 1.38], lip); c.push(-.012, .60, .1, .03, .042).put(DOT, dress).pop(); c.pop().pop(); c.pop(); }

const CARB = shape([[-.50, .10], [-.51, .20], [-.44, .245], [-.27, .255], [-.19, .355], [-.14, .375], [.09, .375], [.15, .35], [.245, .25], [.44, .225], [.505, .185], [.515, .10]]), CARW = [shape([[-.175, .262], [-.125, .345], [-.035, .345], [-.035, .262]]), shape([[-.005, .262], [-.005, .345], [.085, .345], [.125, .325], [.18, .262]])], WHEEL = shape(snip(11, 3, .03)), FIN = shape([[-.51, .19], [-.56, .30], [-.40, .25]]);
// a car. Two and a bit tonnes of Detroit. n: how far the wheels have gone round
function car(c, x, y, s, f, n, ink, glass, beam) { c.push(x, y, 0, s * f, s); if (beam) c.quad([.50, .19], [1.55, .02], [1.62, .40], [.50, .215], beam); c.put(CARB, ink).put(FIN, ink); for (const w of CARW) c.put(w, glass); for (const a of [-.30, .31]) { c.push(a, .09, n * .7, .092).put(WHEEL, ink).pop(); c.push(a, .09, n * .7, .042, .036).put(WHEEL, glass).pop(); } c.bar(-.42, .165, .47, .15, .014, glass, .008); c.pop(); }
// a water tower, standing on y = 0
function tank(c, x, y, s, r, ink, hoop) { c.push(x, y, r, s); for (const [a, b] of [[-.30, -.36], [-.10, -.12], [.10, .12], [.30, .36]]) c.bar(a, .52, b, 0, .045, ink, .035); c.bar(-.34, .05, .30, .36, .018, ink); c.bar(.34, .05, -.30, .36, .018, ink); c.quad([-.42, .46], [.42, .46], [.42, .52], [-.42, .52], ink); c.quad([-.355, .50], [.355, .50], [.33, 1.06], [-.33, 1.06], ink); c.tri([-.42, 1.04], [.42, 1.05], [.02, 1.36], ink); if (hoop) for (const v of [.62, .80, .97]) c.bar(-.35, v, .35, v + .006, .014, hoop); c.pop(); }
// a street lamp. bend: how far over it's gone at the knee
function lamp(c, x, y, s, f, bend, ink, light) { c.push(x, y, 0, s * f, s); c.quad([-.05, 0], [.05, 0], [.025, .09], [-.025, .09], ink); c.bar(0, .05, 0, .56, .032, ink, .026); c.push(0, .55, -bend); c.bar(0, -.01, 0, .40, .026, ink, .022); c.bar(-.004, .392, .20, .43, .020, ink, .016); c.quad([.13, .40], [.30, .40], [.265, .455], [.17, .455], ink); if (light) c.quad([.15, .395], [.28, .395], [.30, .372], [.13, .372], light); c.pop(); c.pop(); }
// five letters, cut out by hand. When it's working it doesn't say gin
const LET = { A: shape([[-.36, 0], [-.13, 1], [.15, .99], [.38, .01], [.17, 0], [.125, .205], [-.10, .20], [-.145, 0]]), a: shape([[-.055, .37], [.085, .372], [.012, .76]]), G: shape([[.34, .69], [.29, .90], [.10, 1.01], [-.13, .99], [-.31, .84], [-.36, .50], [-.31, .17], [-.12, .0], [.10, -.01], [.30, .10], [.34, .26], [.34, .54], [.02, .54], [.02, .37], [.145, .37], [.135, .24], [.0, .175], [-.10, .22], [-.14, .50], [-.10, .77], [.01, .825], [.11, .77], [.135, .68]]), I: shape([[-.115, 0], [.11, .01], [.12, .99], [-.105, 1]]), N: shape([[-.35, 0], [-.36, 1], [-.13, .99], [.145, .42], [.14, 1], [.345, .99], [.34, 0], [.14, 0], [-.14, .585], [-.145, .01]]) };
const SIGN = ['A', 'G', 'A', 'I', 'N'];
const DEAD = { K: [1, .80, 0, 1], A: [1, .20, 0, 1] };
function sign(c, x, y, h, w, on, lit, bg) { const dead = DEAD[bg]; SIGN.forEach((l, i) => { const ok = on > 1 || (on && l !== 'A'); c.push(x + (h1(i * 3 + 1) - .5) * h * .05, y - i * h * 1.17, (h1(i * 5 + 2) - .5) * .07, w, h).put(LET[l], ok ? lit : dead); if (l === 'A') c.put(LET.a, bg); c.pop(); }); }
const BUS = shape([[-1.0, .13], [-1.02, .88], [-.96, .98], [.90, .99], [.99, .90], [1.02, .46], [1.0, .13]]);
function bus(c, x, y, s, f, n, ink, glass, trim, o = {}) { c.push(x, y, 0, s * f, s); c.put(BUS, ink); c.quad([-1.0, .36], [1.015, .37], [1.01, .43], [-1.01, .42], trim); for (let i = 0; i < 7; i++) { const a = -.93 + i * .24; c.quad([a, .52], [a + .195, .52], [a + .195, .84], [a, .84], glass); if (o.who?.[i]) { c.push(a + .1, .60, 0, .072, .09).put(DOT, ink).pop(); c.quad([a + .02, .52], [a + .18, .52], [a + .15, .57], [a + .05, .575], ink); } } c.quad([.775, .20], [.90, .20], [.90, .86], [.775, .86], glass); c.quad([.935, .50], [1.005, .50], [.975, .86], [.935, .86], glass); for (const a of [-.62, .58]) { c.push(a, .13, 0, .155).put(WHEEL, ink).pop(); c.push(a, .13, -n, .07, .06).put(WHEEL, trim).pop(); } c.pop(); }

// ================================================================ the sleeves
// Each eight bars gets a new picture, made of the same bits of paper. W: half the width of the page (its height's always two).
// slab: [middle, foot, width, height, turn, how much narrower at the top, ink, windows]. Windows: 0 none, 1 little ones, 2 the piano
const OFF = [0, -2.6, .3, .6, 0, 1, 'K', 0], fill = (a, n = 8) => { while (a.length < n) a.push(OFF.slice()); return a; };
const SLEEVES = {
  // a hot night, one tall building, and him halfway up it
  stairs(W, tall) { const e = tall ? W - .17 : W - .56; return { sky: 'B', moon: tall ? [-.13, .55, .27, 'W'] : [-.62, .36, .43, 'W'], slabs: fill([
      [e, -1, tall ? .52 : 1.02, 2.3, -.012, .97, 'K', 1], [e - (tall ? .52 : .84), -1, tall ? .27 : .40, tall ? .62 : .80, .008, .96, 'A', 1], [-W * .28, -1, W * .34, tall ? .27 : .52, -.01, 1, 'K', 1], [-W * .52, -1, W * .26, .36, .012, .98, 'A', 0], [-W * .82, -1, W * .34, .62, .01, .97, 'K', 1], [-W * 1.02, -1, W * .3, .44, 0, 1, 'A', 0]]),
    man: { slab: 0, side: -1, v: tall ? .455 : .47, s: tall ? .15 : .205 }, sign: { slab: 0, u: tall ? .1 : .16, v: tall ? .80 : .74, h: tall ? .115 : .165, lit: 'B', bg: 'K' }, tank: { slab: 4, u: .05, s: tall ? .12 : .19, ink: 'K', hoop: 'B' }, girl: { slab: 1, u: -.02, v: .66 }, lamps: tall ? [-.72, .25] : [-.86, -.12, .30], steam: -.36, sat: { slab: 2, u: tall ? .05 : .20, s: tall ? .15 : .20 } }; },
  // the piano, which is where everybody lives
  piano(W, tall) { return { sky: 'W', moon: tall ? [.10, .48, .31, 'B'] : [.52, .34, .56, 'B'], slabs: fill([
      [tall ? 0 : -.18, -.86, tall ? .94 : 2.36, tall ? .88 : 1.0, .004, 1, 'K', 2], [W - .12, -1, tall ? .3 : .52, tall ? 1.55 : 1.5, .012, .96, 'A', 1], [-W * .3, -1, .1, .3, 0, 1, 'K', 0], [W * .7, -1, .2, .3, 0, 1, 'K', 0], [-W * .97, -1, tall ? .16 : .34, tall ? .5 : .62, -.01, 1, 'A', 1], [-W, -1, .2, .4, 0, 1, 'A', 0]]),
    man: { slab: 0, roof: 1, u: tall ? -.26 : -.36, s: tall ? .16 : .22, f: 1 }, sign: { slab: 1, u: tall ? -.10 : -.06, v: .86, h: tall ? .09 : .15, lit: 'W', bg: 'A' }, tank: tall ? null : { slab: 0, u: .34, s: .22, ink: 'K', hoop: 'B' }, lamps: tall ? [-.6, .4] : [-.88, -.05, .62], steam: .3, cat: 1 }; },
  // flat on your back in the middle of the road
  up(W, tall) { const vx = tall ? 0 : -.12, vy = tall ? .22 : .10, R = tall ? 2.3 : 2.7, S = [[-.10, .92, 'K', 1], [.62, .74, 'B', 0], [1.36, .80, 'K', 1], [2.12, .74, 'B', 0], [2.86, .92, 'K', 1], [3.62, .80, 'B', 0], [4.40, 1.10, 'K', 1], [5.28, .90, 'B', 0]], hole = [.62, .52, .44, .55, .66, .50, .47, .60];
    return { sky: 'A', moon: [vx + (tall ? .02 : .08), vy + .05, tall ? .15 : .20, 'W'], street: 0, slabs: S.map(([a, w, ink, k], i) => [vx + cos(a) * R, vy + sin(a) * R, w * (tall ? 2.0 : 2.45), R - hole[i] * (tall ? .62 : 1), a + Math.PI / 2, .22, ink, k ? 3 : 0]),
      man: { x: tall ? .22 : -.98, y: tall ? -.50 : -.36, s: tall ? .17 : .22, plank: tall ? .34 : .66, side: tall ? 1 : -1, f: 1 }, sign: { x: tall ? W - .10 : W - .30, y: tall ? .0 : .28, h: tall ? .095 : .15, lit: 'W', bg: 'K' }, lamps: [], steam: 9, sat: { rail: tall ? .62 : .93, s: tall ? .15 : .21 } }; },
  // her, across the way
  window(W, tall) { return { sky: 'K', moon: tall ? [.27, .74, .10, 'B'] : [.40, .60, .145, 'B'], slabs: fill([
      [W - (tall ? -.05 : .24), -1, tall ? .28 : .58, 2.3, .012, .97, 'A', 1], [-W * .3, -2.4, .4, .5, 0, 1, 'A', 0], [-W * .5, -2.4, .3, .4, 0, 1, 'B', 0], [-W * .5, -2.4, .3, .4, 0, 1, 'B', 0], [-W * .8, -2.4, .3, .4, 0, 1, 'B', 0], [-W, -2.4, .3, .4, 0, 1, 'B', 0]]),
    man: { slab: 0, side: -1, v: tall ? .30 : .44, s: tall ? .13 : .19 }, sign: { slab: 0, u: .02, v: tall ? .80 : .74, h: tall ? .09 : .15, lit: 'W', bg: 'A' }, her: tall ? { x: -.17, y: .06, w: .58, h: 1.06, s: .80 } : { x: -.62, y: .02, w: 1.10, h: 1.44, s: 1.16 }, lamps: [], steam: 9 }; },
  // nothing up here but him
  roof(W, tall) { return { sky: 'W', moon: tall ? [-.22, -.42, .36, 'B'] : [-.80, -.42, .64, 'B'], slabs: fill([
      [tall ? .2 : .66, -1, tall ? .44 : .80, tall ? .50 : .56, -.01, .98, 'K', 1], [tall ? .46 : 1.30, -1, tall ? .3 : .52, tall ? .70 : .80, .01, .97, 'A', 1], [-W * .22, -1, W * .42, .30, 0, 1, 'A', 1], [-W * .55, -1, W * .28, .42, .01, .97, 'K', 1], [-W * .82, -1, W * .30, .26, -.01, 1, 'A', 0], [-W * 1.02, -1, W * .26, .50, 0, 1, 'K', 1]]),
    man: { slab: 0, roof: 1, u: tall ? -.16 : -.22, s: tall ? .16 : .21, f: -1 }, sign: { slab: 1, u: -.04, v: .80, h: tall ? .075 : .10, lit: 'W', bg: 'A' }, tank: { slab: 0, u: .24, s: tall ? .13 : .20, ink: 'K', hoop: 'W' }, lamps: tall ? [-.5, .05] : [-.62, -.20, .16], steam: -.1, sat: { slab: 3, u: .1, s: tall ? .13 : .17 } }; },
  // the moon's got something to say
  moon(W, tall) { return { sky: 'K', moon: tall ? [0, .12, .46, 'W'] : [-.10, .12, .80, 'W'], big: 1, slabs: fill([
      [tall ? .33 : 1.12, -1, tall ? .34 : .62, tall ? .40 : .46, -.01, .98, 'A', 1], [tall ? .1 : .62, -1, .3, .22, .01, 1, 'B', 0], [-W * .1, -1, W * .3, .16, 0, 1, 'A', 0], [-W * .42, -1, W * .3, .27, .01, .97, 'B', 0], [-W * .72, -1, W * .32, .18, -.01, 1, 'A', 0], [-W * .98, -1, W * .26, .34, 0, 1, 'B', 0]]),
    man: { slab: 0, roof: 1, u: -.18, s: tall ? .15 : .19, f: -1 }, lamps: [], steam: 9, street: 0, sat: { slab: 0, u: .16, s: tall ? .13 : .16, ink: 'W' } }; },
  // everybody's gone
  alone(W, tall) { return { sky: 'K', moon: [W * .62, .66, .0, 'W'], slabs: fill([[0, -2.6, W * 1.4, .4, 0, 1, 'K', 0]]), man: { x: tall ? .02 : .10, y: -.60, s: tall ? .17 : .22, plank: tall ? .4 : .62, f: -1 }, lamps: [], steam: 9, street: 0 }; },
};
const FOR = { in: 'stairs', A1: 'stairs', A2: 'piano', B: 'up', A3: 'window', solo: 'roof', moon: 'moon', solo2: 'stairs', C2: 'piano', alone: 'alone', end: 'alone' };
// [paper, first ink, second ink, both]. The one it starts in, and one for every note you might get wrong
const hex = h => [(h >> 16) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
const INKS = [[0xf5ecd9, 0x0f7a5e, 0xff6f86, 0x0d2b2c],
  [0xf7edd4, 0x7b4fd0, 0xf4b61e, 0x2a1445], [0xf3eee2, 0xe0457b, 0x9fd3c7, 0x4a1230], [0xf8efdc, 0x2b59d9, 0xff8f4a, 0x161a4a], [0xf4efdf, 0xc23a22, 0xe8c9f0, 0x43101f], [0xf6eed8, 0x00868a, 0xe6d317, 0x0c2f3a], [0xf5ebdc, 0x8a2f8f, 0xff7a3c, 0x2b0b33],
  [0xf6f0e0, 0x3f7f1f, 0xff9fc0, 0x142b18], [0xf4ecda, 0xf0562b, 0x7fb7f0, 0x2b1230], [0xf7efdb, 0x3a3fa8, 0xff6a5a, 0x14123a], [0xf5eedc, 0xb8860b, 0xc7b2f5, 0x2f1c3f], [0xf6ecd8, 0x006d9c, 0xffa3a0, 0x0b2440], [0xf4eedd, 0xd42f5f, 0xf2c230, 0x3d0c2c]].map(p => p.map(hex));
export { SLEEVES as sleeves_, INKS as inks_ };

// ---- what a note looks like once it's been cut out
const SHAPES = { leaf: shape([[-1, 0], [-.55, .30], [.02, .40], [.52, .27], [1, .02], [.5, -.26], [-.04, -.36], [-.58, -.26]]), slip: shape([[-1, -.20], [.94, -.28], [1, .20], [-.95, .27]]), half: HALF, disc: shape(DISC), dot: DOT, kite: shape([[-1, .04], [-.12, .52], [1, -.02], [-.05, -.48]]), fin: shape([[-.9, -.42], [.95, -.30], [.5, .10], [-.1, .52]]), torn: shape(tear([[-1, -.34], [-.4, -.62], [.15, -.30], [.9, -.66], [.72, .05], [1, .52], [.22, .42], [-.3, .74], [-.62, .22]], .10, .08, 3)), rag: shape(tear([[-1.12, -.42], [-.42, -.74], [.15, -.40], [1.02, -.80], [.84, .05], [1.14, .62], [.24, .54], [-.32, .88], [-.74, .28]], .12, .07, 8)) };
const STEAM = [0, 1, 2].map(k => shape(tear([[-.05, 0], [.05, 0], [.10 + .02 * k, .22], [.02 + .07 * (k % 2), .42], [.19, .62], [.10 - .06 * k, .86], [.16, 1.06], [-.02, 1.20 + .06 * k], [-.12, .92], [-.02 - .06 * (k % 2), .70], [-.17, .50], [-.07, .26]], .035, .05, 4 + k * 9)));
const STRIP = [0, 1, 2, 3].map(k => { const o = [[1.3, -3], [-1.3, -3]], n = 88; for (let i = 0; i <= n; i++) o.push([-1.3 + 2.6 * (i + (i % n ? (h1(i * 3.3 + k * 50) - .5) * .7 : 0)) / n, (h1(i * 1.9 + k * 31) - .5) * .014 + (h1(Math.floor(i / 5) + k * 17) - .5) * .022 + sin(i * .11 + k * 2) * .010]); return shape(o); });
const BIGS = [shape([[-1.1, -.72], [1.15, -.90], [.34, 1.16]]), shape(snip(23, 31, .008)), HALF, shape([[-1.2, -.34], [1.15, -.52], [1.25, .30], [-1.1, .46]]), SHAPES.leaf, shape([[-.75, -.9], [.7, -.8], [.82, .78], [-.66, .92]])];
const lune = (k, n = 15) => { const o = []; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + Math.PI * i / n; o.push([cos(a) * (1 + (h1(i + 40) - .5) * .012), sin(a)]); } for (let i = n - 1; i > 0; i--) { const a = -Math.PI / 2 + Math.PI * i / n; o.push([cos(a) * k, sin(a)]); } return shape(o); };
const LUNES = [-.97, -.7, -.42, -.15, .15, .42, .68, .86].map(k => lune(k));
const BLACK = [1, 3, 6, 8, 10], WHITE = m => { let n = 0; for (let k = 48; k < m; k++) if (!BLACK.includes(mod(k))) n++; return n; };

export class Stage {
  constructor(rnd, low) { this.c = new Cut(low ? 14000 : 20000); this.rnd = rnd; this.reset(1.6); }
  reset(W, o = {}) {
    this.page(W); W = this.W; this.map = { ...FOR, ...(o.map || {}) }; this.dark = 0; this.bangT = -9; this.buzzT = -9; this.tomT = -9; this.cabT = -9; this.meowT = -9; this.tinkT = -9; this.end = 0; this.lampOut = -9; this.sigh = this.last = this.hushed = 0; this.crook = 0; this.busAt = null; this.busV = 0; this.T = 0; this.key = this.goal = this.map.in; this.step = 9; this.stepT = -9; this.L = null; this.D = null; this.notes = []; this.bends = []; this.bigs = []; this.ink = o.ink || 0; this.lights = []; this.lightTill = -9; this.pave = Array.from({ length: 16 }, (_, i) => 34 + ((i * 5) % 9)); this.pi = -1; this.pt = -9; this.cars = [{ x: -1.9, f: 1, n: 0, ink: 0 }]; this.steam = 0; this.puff = 0;
    this.th = .5; this.pose = 'play'; this.f = -1; this.aim = [-.6, .3]; this.sound = 0; this.tap = -9; this.look = null; this.lampI = -1; this.lampA = []; this.lampT = -9; this.blush = -9; this.phase = 5; this.phaseR = .4; this.phaseT = -9; this.catP = null; this.catT = -99; this.hum = null; this.humT = -9; this.tutti = -9; this.tilt = 0; this.dawn = -1; this.bus = null; this.gone = false; this.flash = -9; this.red = -9; this.fr = -1; this.mouth = [0, 0]; this.now = null; this.night = 0; this.frame = 0; }
  // a page that's nearly square gets the wide picture, a bit smaller, with more sky on top
  page(W) { this.real = W; this.tall = W < .8; this.W = this.tall ? W : Math.max(W, 1.42); this.z = W / this.W; }
  size(W) { if (Math.abs(W - this.real) > .01) { this.page(W); this.L = null; } }
  lay(k) { const W = this.W, s = SLEEVES[k](W, this.tall); s.street ??= 1; return s; }
  // how far the buildings are leaning by now, and which way: every one of them bends its head towards wherever you insisted
  lean(x) { let a = 0; for (const b of this.bends) { const age = this.T - b.t; if (age < 0) continue; const k = age < .10 ? 1.7 : age < .2 ? .75 : 1, d = (b.x - x) / .55; a -= .135 * k * d / Math.sqrt(1 + d * d) * b.w; } return clamp(a, -.34, .34) * (this.tall ? .72 : 1); }
  // ================================ what the band says
  hear(e, B) {
    const t = this.T, W = this.W, beat = B.beat; this.beat = beat;
    if (e.k === 'turn') { const g = this.map[e.form] || 'alone'; if (g !== this.goal || g !== this.key) { this.goal = g; this.step = 0; this.stepT = t; } }
    else if (e.k === 'section') { const g = this.map[e.form]; if (this.key !== g) { this.key = this.goal = g; this.step = 1; this.stepT = t; this.from = this.D; this.L = null; this.notes = this.now ? [this.now] : []; } this.form = e.form; }
    else if (e.k === 'ride') { for (const c of this.cars) { c.x += c.f * (e.skip ? .055 : .115) * (this.tall ? .6 : 1); c.n++; } this.cars = this.cars.filter(c => Math.abs(c.x) < W + .5); if (!this.cars.length || (this.cars.length < 2 && this.cars.every(c => Math.abs(c.x) < W * .3) && this.rnd() < .12)) { const f = this.rnd() < .5 ? 1 : -1; if (!this.cars.some(c => c.f === f)) this.cars.push({ x: -f * (W + .35), f, n: 0, ink: this.rnd() < .5 ? 0 : 1 }); } }
    else if (e.k === 'hat') this.tap = t; else if (e.k === 'brush') { this.steam = (this.steam + 1) % 3; this.puff = e.v; } else if (e.k === 'snare') { this.flash = t; }
    else if (e.k === 'bass') { this.pi = (this.pi + 1) % 16; this.pave[this.pi] = e.m; this.pt = t; }
    else if (e.k === 'comp') { this.lights = e.hand; this.lightT = t; this.lightTill = t + Math.max(.16, e.len); if (e.tutti) this.tutti = t; if (e.last) this.lastChord = t; }
    else if (e.k === 'moon') { this.phase = clamp(Math.round((e.m - 70) / 2.4), 0, 7); this.phaseR = ((e.m * 5) % 12) / 12 * TAU; this.phaseT = t; this.now = null; }
    else if (e.k === 'paw') { this.catP = e; this.catT = t; }
    else if (e.k === 'hum') { this.hum = e; this.humT = t; }
    else if (e.k === 'dark') { this.dark = e.on; this.lampOut = t; } else if (e.k === 'bang') this.bangT = t; else if (e.k === 'tom') { this.tomT = t; this.tomN = e.n; } else if (e.k === 'buzz') this.buzzT = t; else if (e.k === 'tink') { this.tinkT = t; this.tink = e.m; if (this.key !== 'piano') { this.lights = [e.m]; this.lightT = t; this.lightTill = t + .24; } } else if (e.k === 'mend') { this.look = null; this.blush = t; this.notes = this.notes.filter(n => !n.wrong); }
    else if (e.k === 'bar' && e.form === 'alone' && e.bar) { this.dawn = e.bar; this.dawnT = t; }
    else if (e.k === 'cab' || e.k === 'meow') this[e.k + 'T'] = t;
    else if (e.k === 'horn') this.note(e, B); else if (e.k === 'hornoff') { if (this.now) { this.now.off = t; this.now = null; } }
    else if (e.k === 'wrong') { for (const n of this.notes) if (n.wrong && n !== this.now) n.fall ||= t; this.look = { x: e.x * W, y: e.y, t, wait: e.wait }; const L = this.view().lamps; let b = 9; L.forEach((x, i) => { const d = Math.abs(x - e.x * W); if (d < b) { b = d; this.lampI = i; } }); this.lampT = t; }
    else if (e.k === 'forgot') { this.look = null; this.blush = t; this.notes.forEach(n => { if (n.wrong) n.fall = t; }); }
    else if (e.k === 'bend') { this.look = null; this.bends.push({ x: e.x * W, y: e.y, t, w: Math.max(.55, 1 - .12 * this.bends.length) }); this.ink = 1 + mod(e.m); this.bigs.push({ x: e.x * W, y: e.y, k: e.n % BIGS.length, r: this.rnd() * 6.28, s: this.tall ? .40 : .62, t }); if (this.bigs.length > 3) this.bigs.shift(); this.tutti = t; this.tilt = clamp(this.tilt + (e.x > 0 ? -.02 : .02) * (1 + this.rnd()), -.055, .055); this.lampA = this.lampA.map(() => 0); this.notes = this.notes.filter(n => !n.wrong); this.lampI = -1; } }
  note(e, B) {
    const W = this.W, V = this.view(), t = this.T, beat = B.beat, len = e.len / beat; let x, y;
    if (e.x !== undefined && !(e.auto && !e.wrong && !e.again)) { x = e.x * W; y = e.y; } else { const b = B.bar % 4 + B.slot / 8, u = (b % 4) / 4; x = mix(-W * .90, W * (this.tall ? .5 : .42), u) + (h1(e.id) - .5) * .06; y = clamp(-.30 + (e.m - 62) / 21 * 1.12, -.42, .88); if (V.sky === 'A' && this.key === 'up') { x *= .55; y = .12 + y * .5; } if (this.key === 'window') x = mix(W * .02, W * .64, u); if (this.key === 'piano') y = mix(.30, .92, clamp((e.m - 62) / 19, 0, 1)); }
    if (e.auto && this.manP) { const d = hyp(x - this.manP[0], y - this.manP[1]), k = this.tall ? .2 : .3; if (d < k) { x -= (k - d) * (this.f > 0 ? -1 : 1); y += (k - d) * .6; } }
    const last = this.notes[this.notes.length - 1], iv = mod(e.m - e.c.r), long = len > 1.1, col = [2, 1, 6, 8, 9, 11].includes(iv) ? 2 : [3, 4, 10].includes(iv) ? 1 : 0; const n = { x, y, t, m: e.m, id: e.id, col, wrong: e.wrong, hard: e.hard, r: last && t - last.t < 1.2 ? Math.atan2(y - last.y, (x - last.x) || .01) : (h1(e.id * 3) - .5) * .8, k: e.wrong ? 'torn' : e.ghost ? 'dot' : KINDS[this.key][long || e.hard ? 1 : 0], s: e.wrong ? .19 : e.ghost ? .030 : e.hard ? .19 : long ? .15 : .098, long: long || e.hard, auto: e.auto };
    if (this.tall) n.s *= .82; if (n.k === 'half') n.r = (h1(e.id * 7) - .5) * 2.4;
    // it takes the spot of whatever was hanging there
    this.notes = this.notes.filter(q => t - q.t < beat * .9 || hyp(q.x - n.x, q.y - n.y) > (q.s + n.s) * (q.wrong ? .5 : .92)); this.notes.push(n); this.now = n; if (this.notes.length > 26) this.notes.shift(); this.v = e.v; }
  view() { return this.L ||= this.lay(this.key); }
  // where everything is: usually where it belongs, but for a moment on the turn it's on its way
  place() {
    const V = this.view(), a = this.T - this.stepT; let S = V.slabs, moon = V.moon; if (this.step === 0 && this.goal !== this.key) { const N = this.lay(this.goal); S = S.map((s, i) => this.go(s, N.slabs[i], .22)); moon = this.go(moon, N.moon, .22); }
    else if (this.step === 1 && a < .085 && this.from) { S = S.map((s, i) => this.go(this.from.S[i] || s, s, 1.05)); moon = this.go(this.from.moon, moon, 1.05); } return this.D = { V, S, moon }; }
  go(a, b, k) { return b.map((v, i) => typeof v === 'number' && typeof a[i] === 'number' && i < 6 ? mix(a[i], v, k) : v); }
  slab(s, f) { const [x, y, w, h, r, t, ink] = s, c = this.c; c.push(x, y, r + this.lean(x)); if (h > .01) f ? f(w, h, t) : c.quad([-w / 2, -.4], [w / 2, -.4], [w * t / 2, h], [-w * t / 2, h - w * .012], ink); return c; }
  // ================================ the picture
  draw() {
    const c = this.c, T = this.T, W = this.W, tall = this.tall, { V, S, moon } = this.place(), beat = this.beat || .43, X = W * 1.25; c.begin(); this.lampP = []; this.girlP = this.catAt = this.tankP = this.signP = this.steamP = this.keyBox = null; this.S = S; this.V = V;
    // somebody's turned the lights out. They come back on for one bang a bar
    const black = this.dark && !(T - this.bangT < .17 && !this.calm); const sky = this.sky_ = black ? 'K' : V.sky; this.black = black; c.box(-X, -1.3, 2 * X, 4.6, sky);
    c.push(0, -.9, this.tilt, 1.02).push(0, .9);
    if (!black && !V.big) for (const b of this.bigs) { const a = T - b.t, k = this.calm ? 1 : a < .09 ? 1.35 : a < .18 ? .94 : 1; c.push(b.x, b.y, b.r, b.s * k).put(BIGS[b.k], this.key === 'alone' ? 'a' : 'x').pop(); }
    this.moon(black && moon[3] === 'W' ? moon : black ? [moon[0], moon[1], moon[2], 'W'] : moon, V);
    if (!black) {
      if (V.her) this.her(V);
      S.forEach((s, i) => { this.slab(this.nudge(s, i, V)); this.windows(s, i, V); if (i === 0 && V.cat !== undefined) this.puss(s); c.pop(); });
      this.things(S, V); if (V.street) this.street(V); }
    if (this.key === 'alone') this.lone(V);
    c.pop().pop(); this.sky(V); if (this.dawn > 0) this.morning(); this.blow(S, V); const N = this.bigs[this.bigs.length - 1]; if (N && !this.calm && !black && T - N.t < beat * .92 && this.key !== 'alone') { const k = T - N.t < .07 ? 5 : T - N.t < beat * .46 ? 3.5 : 2; c.push(N.x, N.y, N.r + (k < 3 ? .12 : 0), N.s * k).put(BIGS[N.k], 'x').pop(); }
    if (this.end) { this.bye(); this.sky_ = 'W'; this.sky(V, 1); } return c; }
  // where there's no pavement, the buildings do the walking
  nudge(s, i, V) { if (V.street || this.key === 'alone' || i >= 6 && this.key === 'moon') return s; const n = this.key === 'up' ? 8 : 5, j = this.key === 'up' ? i : i - 1; if (j < 0 || mod(this.pi, n) !== mod(j, n)) return s; const q = s.slice(); q[3] += (this.T - this.pt < .07 ? .05 : .025) + clamp((this.pave[this.pi] - 28) / 24, 0, 1) * (this.key === 'up' ? .16 : .13); return q; }
  moon([x, y, r, ink], V) { const c = this.c, T = this.T, look = this.look, turning = T - this.phaseT < 2.4 * (this.beat || .43) && this.key !== 'moon'; if (r < .01) return; const p = T - this.phaseT < .07; let d = 0; for (const b of this.bends) d += clamp(b.x - x, -.5, .5) * .12; x += d; c.push(x, y, .2, r * (p ? 1.03 : 1)); this.moonP = [x, y, r];
    if (V.big || turning) { c.put(MOON, this.sky_ === 'A' ? 'K' : this.sky_ === 'W' ? 'A' : V.big || this.sky_ === 'B' ? 'A' : 'A'); c.push(0, 0, this.phaseR, 1).put(LUNES[this.phase], turning ? (this.sky_ === 'W' ? 'B' : ink) : T - this.phaseT < .5 || this.phase > 3 ? 'W' : 'B').pop(); } else c.put(MOON, ink); c.pop();
    if (look) this.eye(x + r * .1, y + r * .12, r * (V.big ? .30 : .42), ink === 'K' ? 'W' : 'K', ink === 'K' ? 'K' : V.big ? 'B' : ink === 'W' ? 'B' : 'W'); }
  // one eye, looking at whatever that was
  eye(x, y, s, white, dark) { const c = this.c, L = this.look, a = Math.atan2(L.y - y, L.x - x); c.push(x, y, .06, s, s * .8).put(SHAPES.leaf, white).pop(); c.push(x + cos(a) * s * .36, y + sin(a) * s * .12, 0, s * .26).put(DOT, dark).pop(); }
  windows(s, i, V) {
    const [x, y, w, h, r, t, ink, kind] = s, c = this.c, T = this.T, on = T < this.lightTill, all = T - this.tutti < .32 && !this.calm; if (!kind || h < .1) return; const hit = T - this.lightT < .07;
    if (kind === 2) return this.piano(w, h, on, hit);
    const pw = kind === 3 ? w * .15 : this.tall ? .036 : .050, ph = kind === 3 ? .07 : this.tall ? .052 : .074, gx = pw * 1.9, gy = ph * 1.75, nx = Math.max(1, Math.floor((w - pw) / gx)), ny = Math.max(1, Math.floor((h - gy * .6) / gy)), at = (a, b) => { const v = (b + .5) * gy + (h - ny * gy), k = kind === 3 ? 1 - (1 - t) * v / h : 1; return [((a + .5) - nx / 2) * gx * k - pw * k / 2, v - ph / 2, pw * k]; }, low = kind === 3 ? 0 : .12;
    const pane = (a, b, ink) => { const [px, py, w_] = at(a, b); if (py < low) return; c.box(px, py, w_, ph, ink); }, base = ink === 'K' ? 'W' : 'K';
    if (this.look && kind < 3) { let k = 0; for (let j = 0; j < 40 && k < (i ? 2 : 6); j++) { const a = Math.floor(h1(j * 7 + i * 31) * nx), b = ny - 1 - Math.floor(h1(j * 5 + i * 17) * Math.min(ny, i ? 3 : 9)); const [px, py] = at(a, b); if (py < .2 || this.busy(s, px, py, V, i)) continue; k++; const q = c.at(px + pw / 2, py + ph / 2), L = this.look, g = Math.atan2(L.y - q[1], L.x - q[0]) - (r + this.lean(x)); for (const e of [-1, 1]) { c.push(px + pw / 2 + e * pw * .42, py + ph / 2, 0, pw * .40, pw * .62).put(DOT, base).pop(); c.push(px + pw / 2 + e * pw * .42 + cos(g) * pw * .14, py + ph / 2 + sin(g) * pw * .26, 0, pw * .19, pw * .26).put(DOT, ink).pop(); } } return; }
    for (let j = 0; j < nx * ny; j++) if (h1(j * 3.7 + i * 19 + (this.key.length * 7)) > (i ? .90 : .945)) { const a = j % nx, b = Math.floor(j / nx), [px, py] = at(a, b); if (!this.busy(s, px, py, V, i)) pane(a, b, all && ink !== 'B' ? 'B' : base); }
    if (on && i === (V.lit ?? 0)) this.lights.forEach((m, k) => { const n = this.lights.length, a = clamp(Math.round((m - 50) / 24 * (nx - 1)), 0, nx - 1); let b = ny - 2 - (n - 1 - k) - (kind === 3 ? 0 : (this.lights[0] % 3) + (V.man?.slab === 0 && !V.man.roof ? Math.round(ny * .30) : 0)); if (b < 1) b = Math.min(ny - 1, 1 + k); const [px, py] = at(a, b); c.box(px - (hit ? .008 : 0), py - (hit ? .008 : 0), pw + (hit ? .016 : 0), ph + (hit ? .016 : 0), ink === 'B' ? 'W' : 'B'); }); }
  busy(s, px, py, V, i) { const g = V.sign; if (g && g.slab === i) { const u = px / s[2] - g.u, v = py; if (Math.abs(px - g.u * s[2]) < g.h * .75 && v > g.v * s[3] - g.h * 5.2 && v < g.v * s[3] + g.h * 1.3) return true; } const q = V.girl; return !!(q && q.slab === i && Math.abs(px + .03 - q.u * s[2]) < .13 && Math.abs(py - q.v * s[3]) < .16); }
  piano(w, h, on, hit) {
    const c = this.c, n = 16, m0 = w * .035, kw = (w - m0 * 2) / n, y0 = h * .30, y1 = h * .90, L = on ? this.lights : [], paw = this.T - this.catT < .22 ? this.catP?.m : 0, tk = this.T - this.tinkT < .2 ? this.tink : 0, down = m => L.includes(m) || m === paw || m === tk || (tk > 74 && m === tk - 12); this.keyBox = [c.at(-w / 2, y0), c.at(w / 2, y1)]; let i = 0; this.keys = { m0: -w / 2 + m0, kw, y0, y1 };
    for (let m = 48; m < 75; m++) if (!BLACK.includes(mod(m))) { const x = -w / 2 + m0 + i * kw, d = down(m); c.quad([x + kw * .06, y0 - (d ? .012 : 0)], [x + kw * .94, y0 - (d ? .012 : 0)], [x + kw * (.94 + (h1(m) - .5) * .05), y1], [x + kw * .06, y1], d ? 'B' : 'W'); i++; }
    for (let m = 48; m < 75; m++) if (BLACK.includes(mod(m))) { const x = -w / 2 + m0 + WHITE(m) * kw, d = down(m); c.quad([x - kw * .29, y0 + (y1 - y0) * .40], [x + kw * .29, y0 + (y1 - y0) * .395], [x + kw * .30, y1 + .01], [x - kw * .30, y1 + .01], 'K'); if (d) c.quad([x - kw * .20, y0 + (y1 - y0) * .44], [x + kw * .20, y0 + (y1 - y0) * .44], [x + kw * .20, y1 - .03], [x - kw * .20, y1 - .03], 'B'); }
    if (this.look) for (let k = 0; k < 5; k++) { const q = [2, 5, 7, 11, 14][k], x = -w / 2 + m0 + (q + .5) * kw, y = y0 + (y1 - y0) * .17, o = c.at(x, y), a = Math.atan2(this.look.y - o[1], this.look.x - o[0]); for (const e of [-1, 1]) { c.push(x + e * kw * .19, y, 0, kw * .15, kw * .24).put(DOT, 'K').pop(); c.push(x + e * kw * .19 + cos(a) * kw * .05, y + sin(a) * kw * .10, 0, kw * .062, kw * .085).put(DOT, 'W').pop(); } }
    // the shop underneath
    for (const [a, b, k] of [[.06, .20, 'A'], [.24, .30, 'B'], [.36, .60, 'A'], [.68, .74, 'B'], [.80, .95, 'A']]) c.box(-w / 2 + w * a, .02, w * (b - a), h * .20, k); }
  puss([x, y, w, h]) { const c = this.c, K = this.keys, a = this.T - this.catT, s = this.tall ? .15 : .24; if (this.catP && a < 1.6 && !this.catP.end) { const q = K.m0 + (WHITE(this.catP.m) + .3) * K.kw; cat(c, q, K.y0 - .004, s, 1, this.catP.n, 'K', 'W'); this.catAt = c.at(q, K.y0 + s * .3); } else { const q = w * (this.tall ? .02 : .10), huff = !!this.look; cat(c, q, h, s, -1, 0, 'K', 'B', { huff, up: huff }); this.catAt = c.at(q, h + s * .3); } }
  things(S, V) {
    const c = this.c, T = this.T, tall = this.tall;
    if (V.sat?.slab !== undefined) { const k = V.sat, s = this.nudge(S[k.slab], k.slab, V); this.slab(s, (w, h) => { this.sit(k.u * w, h - .008, k.s, k.ink || 'K'); }); c.pop(); }
    if (V.tank) { const k = V.tank, s = S[k.slab]; this.slab(s, (w, h) => tank(c, k.u * w, h - .01, k.s, T - this.tomT < .09 ? (this.tomN & 1 ? -.09 : .09) : 0, k.ink, k.hoop)); this.tankP = c.at(k.u * s[2], s[3] + k.s * .7); c.pop(); }
    if (V.sign) { const g = V.sign, on = this.look || T - this.buzzT < beatOf(this) * 3 ? 2 : 1, blink = this.look && !this.calm && Math.floor((T - this.look.t) * 3.6) % 2 && T - this.look.t < 1 ? 1 : on, W_ = g.h * .92; if (g.slab !== undefined) { const s = S[g.slab]; this.slab(s, (w, h) => sign(c, g.u * w, g.v * h, g.h, W_, blink, g.lit, g.bg)); this.signP = c.at(g.u * s[2], g.v * s[3] - g.h * 1.9); c.pop(); } else { c.push(g.x, g.y, this.lean(g.x)); c.quad([-g.h * .7, -g.h * 5], [g.h * .7, -g.h * 5.05], [g.h * .72, g.h * 1.2], [-g.h * .68, g.h * 1.25], g.bg); c.bar(g.h * .6, g.h * .5, 1, g.h * .7, .014, g.bg); sign(c, 0, 0, g.h, W_, blink, g.lit, g.bg); c.pop(); this.signP = [g.x, g.y - g.h * 1.9]; } }
    if (V.girl) { const g = V.girl, s = S[g.slab], sing = T - this.humT < (this.hum?.len || 0) ? this.hum : null; this.slab(s, (w, h) => { const a = tall ? .10 : .15, b = tall ? .13 : .20, x = g.u * w, y = g.v * h; c.box(x - a / 2, y - b / 2, a, b, sing ? 'B' : 'W'); woman(c, x - a * .06, y - b / 2 + .012, b * .82, -1, sing ? (sing.m > 74 ? 2 : 1) : 0, sing ? .5 : 0, 'K', 'K', 'K', sing ? 'B' : 'W'); c.box(x - a * .62, y - b / 2 - .012, a * 1.24, .014, 'K'); }); this.girlP = c.at(g.u * s[2], g.v * s[3]); c.pop(); } }
  sit(x, y, s, ink) { const c = this.c, T = this.T, f = this.look && this.look.x < c.at(x, y)[0] ? -1 : 1; sat(c, x, y, s, f, Math.floor(T / (this.beat || .43) / 2) & 1, ink, this.look ? (ink === 'W' ? 'K' : this.sky_ === 'K' ? 'B' : 'W') : null, T - this.meowT < .35); this.catAt = c.at(x, y + s * .3); }
  // her window, close to
  her(V) { const c = this.c, H = V.her, T = this.T, sing = T - this.humT < (this.hum?.len || 0) ? this.hum : null, up = sing ? clamp((sing.m - 72) / 10, -.2, 1) : 0, hit = T - this.humT < .08 ? .012 : 0; const x = H.x, y = H.y, w = H.w / 2, h = H.h / 2; c.push(x, y - h, this.lean(x) * .5).push(0, h); this.girlP = [x, y];
    c.quad([-w, -h], [w * 1.01, -h - .01], [w * .99, h], [-w * 1.01, h - .012], sing ? 'B' : 'W'); c.quad([-w, h * .60], [w, h * .57], [w, h], [-w, h - .012], 'A'); c.bar(-w * .1, h * .60, -w * .1, h * .5, .008, 'K'); const st = H.s * (this.tall ? .9 : .92); woman(c, -w * .10, -h + .10 + hit, st, 1, sing ? (up > .35 ? 2 : 1) : this.look ? 1 : 0, up, 'K', 'K', 'A', null);
    c.quad([-w * 1.14, -h - .02], [w * 1.16, -h - .035], [w * 1.12, -h + .045], [-w * 1.10, -h + .05], 'A'); if (!this.tall) { c.quad([w * .56, -h + .045], [w * .84, -h + .045], [w * .88, -h + .22], [w * .52, -h + .22], 'K'); for (const [a, b, r] of [[.62, .36, .3], [.72, .44, -.05], [.80, .37, -.4]]) { c.bar(w * .70, -h + .20, w * a, -h + b, .010, 'K'); c.push(w * a, -h + b, r + 1.5, .075).put(SHAPES.leaf, 'A').pop(); } } c.pop().pop(); }
  street(V) {
    const c = this.c, T = this.T, W = this.W, tall = this.tall, n = 16, sw = 2.3 * W / n, base = -.90, up = m => .018 + clamp((m - 28) / 24, 0, 1) * .125, paper = V.sky === 'W' ? 'B' : 'W'; const top = i => base + up(this.pave[i]) + (i === this.pi && T - this.pt < .07 ? .022 : 0);
    for (let i = 0; i < n; i++) { const x = -1.15 * W + i * sw, y = top(i); c.quad([x - .002, base - .05], [x + sw - .006, base - .05], [x + sw - .008, y + (h1(i) - .5) * .008], [x + .002, y], paper); }
    c.box(-W * 1.3, -1.5, W * 2.6, .60, 'K');
    if (V.steam < 5) { c.push(V.steam, base + .01, 0, tall ? .22 : .30, (tall ? .26 : .36) * (.6 + .5 * this.puff)).put(STEAM[this.steam], V.sky === 'W' ? 'B' : 'W').pop(); this.steamP = [V.steam, base + .15]; } else this.steamP = null;
    V.lamps.forEach((x, i) => { const j = clamp(Math.floor((x + 1.15 * W) / sw), 0, n - 1), s = tall ? .36 : .50, a = T - this.lampT, me = i === this.lampI; let b = 0; if (me && this.look) b = a < .07 ? 1.1 : a < .15 ? .55 : .8; if (this.bends.length) b += .42 * this.bends.length ** .5 * (this.bends[this.bends.length - 1].x > x ? 1 : -1) * (i % 2 ? .8 : 1); const f = me && this.look ? 1 : 1, red = me && T - this.blush < beatOf(this) * 2; const off = T - this.lampOut < .12; lamp(c, x, top(j) - .008, s, f, b, 'K', off ? null : red ? 'B' : V.sky === 'B' ? 'W' : 'B'); this.lampP.push([x, top(j) + s * .7, i]); });
    for (const q of this.cars) { const s = tall ? .26 : .34, up = T - this.flash < .06 ? .012 : T - this.cabT < .1 ? .02 : 0; q.y = -.985; car(c, q.x, -.985 + up + (q.f < 0 ? .034 : 0), s, q.f, q.n, q.ink ? 'B' : 'A', q.ink ? 'K' : 'W', V.sky === 'W' ? 'W' : 'x'); } }
  // everything that's been played, still hanging there
  sky(V, top) {
    const c = this.c, T = this.T, beat = this.beat || .43, set = { B: ['K', 'x', 'A'], W: ['K', 'x', 'A'], K: ['W', 'B', 'x'], A: ['x', 'W', 'B'] }[this.sky_]; this.notes = this.notes.filter(n => T - n.t < beat * 128 && !(n.fall && T - n.fall > .5));
    for (const n of this.notes) { if (!!n.top !== !!top) continue; const a = T - n.t, on = this.now === n; let k = a < .07 ? 1.32 : a < .14 ? .92 : 1; if (n.long && on) k *= 1 + Math.min(1.1, Math.floor(a / (beat * .5)) * .17); if (!n.wrong) { const old = Math.floor((T - (n.off || T)) / beat); if (n.off && old >= 1) k *= old > 3 ? .52 : .74; } let y = n.y, r = n.r; if (n.fall) { y -= Math.floor((T - n.fall) * 12) * .09; r += 1; }
      c.push(n.x, y, r, n.s * k); if (n.wrong) { if (!n.fall && Math.floor(a / beat) & 1) c.push(0, 0, .22, 1.08); else c.push(); c.put(SHAPES.rag, this.sky_ === 'W' ? 'K' : 'W'); c.put(SHAPES.torn, this.sky_ === 'A' ? 'B' : 'A').pop(); } else c.put(SHAPES[n.k], set[n.col]); c.pop(); } }
  // him, and what's coming out of the horn
  blow(S, V) {
    if (this.gone) return; const c = this.c, T = this.T, M = V.man, tall = this.tall, sky = this.sky_, lone = this.key === 'alone', dark = sky === 'K' && !lone ? 'W' : 'K', roof = M.roof, now = this.now, look = this.look; c.push(0, -.9, this.tilt, 1.02).push(0, .9); let f = this.f, fr = 0, x, y; const s = M.s, thin = tall ? .006 : .008;
    if (M.slab !== undefined) { const q = S[M.slab]; fr = q[4] + this.lean(q[0]); c.push(q[0], q[1], fr); if (roof) { x = M.u * q[2]; y = q[3] - q[2] * .006; }
      else { const e = -q[2] / 2, L = s * 1.62, G = s * 2.05; x = e - L * .5; y = M.v * q[3];
        // the fire escape
        const fe = V.sky === 'K' ? 'A' : 'K'; for (let j = -2; j < 6; j++) { const v = y + j * G; if (v < .2 || v > q[3]) continue; c.box(e - L, v - thin * 1.2, L + .01, thin * 1.8, fe); c.bar(e - L, v + s * .46, e, v + s * .46, thin, fe); for (let k = 0; k <= 6; k++) c.bar(e - L + k * L / 6, v, e - L + k * L / 6, v + s * .46, k % 6 ? thin * .55 : thin, fe); c.bar(e - L * .9, v, e, v - s * .5, thin, fe); if (j < 3 && v + G < q[3]) { const a = j & 1 ? e - L * .08 : e - L * .92, b = j & 1 ? e - L * .80 : e - L * .20; if (j !== 0) for (const d of [0, s * .15]) c.bar(a + d * (j & 1 ? -1 : 1), v, b + d * (j & 1 ? -1 : 1), v + G, thin, fe); if (j !== 0) for (let k = 1; k < 9; k++) c.bar(mix(a, b, k / 9), v + G * k / 9, mix(a, b, k / 9) + s * .15 * (j & 1 ? -1 : 1), v + G * k / 9, thin * .8, fe); } } } }
    if (this.black && M.slab !== undefined) c.box(x - s * .9, y - thin * 1.4, s * 1.8, thin * 2, 'W'); if (M.slab === undefined) { x = M.x; y = M.y; fr = this.lean(x) * .5; c.push(0, 0, 0); if (M.plank && !lone) { if (sky !== 'A') c.box(x - M.plank / 2, y - thin * 1.4, M.plank, thin * 2, dark); if (sky === 'A') { const D = M.side * M.plank, a = x + D, b = x - D * .5; c.bar(a, y + s * .5, b, y + s * .5, thin, dark); c.bar(a, y, b, y, thin * 2.4, dark); for (let k = 0; k < 10; k++) c.bar(mix(a, b, k / 9), y, mix(a, b, k / 9), y + s * .5, k < 9 ? thin * .6 : thin, dark); if (V.sat?.rail) this.sit(x + D * V.sat.rail * .8, y + s * .5, V.sat.s, dark); } } }
    // which way's he facing
    const at = c.at(x, y + s * .85), tx = this.aim[0] - at[0], ty = this.aim[1] - at[1]; if (Math.abs(tx) > .05) f = this.f = tx > 0 ? 1 : -1; let th = clamp(Math.atan2(ty, Math.abs(tx) + .02) - fr * f * -1 * -1, -.85, 1.25); const wrong = now?.wrong, pose = wrong || !look ? (now || this.ready ? 'play' : 'down') : 'oops';
    const tell = man(c, x, y, s, f, th, pose, dark, sky === 'B' || sky === 'A' || lone ? 'W' : 'B', { tap: T - this.tap < .12, dig: now?.hard ? 1 : 0, shirt: dark === 'W' ? 'K' : 'W' }); this.mouth = at; this.manP = [at[0], at[1] - s * .4]; c.pop().pop().pop();
    if (now) { const a = T - now.t, [bx, by] = tell, ex = now.auto ? now.x : this.aim[0], ey = now.auto ? now.y : this.aim[1], dx = ex - bx, dy = ey - by, l = hyp(dx, dy) || 1, w = (tall ? .05 : .075) * (.7 + .8 * (this.v || .6)) * (a < .07 ? 1.5 : 1) + (now.long ? Math.min(.10, Math.floor(a / .2) * .018) : 0); if (l > .06) c.bar(bx, by, ex + dx / l * .02, ey + dy / l * .02, .012, wrong ? 'a' : 'x', w * 2); } }
  // him, a lamp post and a circle of light
  lone(V) { const c = this.c, M = V.man, x = M.x, y = M.y, s = this.tall ? .8 : 1, day = this.dawn >= 3, a = this.T - (this.crook ?? -9), b = this.crook ? (a < .07 ? 1.3 : a < .15 ? .5 : a < 1.7 ? .8 : 0) : 0; this.lampAt = [x, y, s, b, day]; if (!day && !b) c.quad([x - .06 * s, y + .945 * s], [x + .035 * s, y + .945 * s], [x + .44 * s, y], [x - .47 * s, y], 'B'); c.box(-this.W * 1.3, y - .012, this.W * 2.6, .012, day ? 'K' : 'B'); if (!day) { lamp(c, x + .215 * s, y, s, -1, b, 'A', null); } }
  // one flat colour at a time
  morning() { const c = this.c, W = this.W, n = this.dawn, T = this.T, k = !this.calm && T - this.dawnT < .09 ? .05 : 0, U = [[-.40], [-.02, -.30], [.38, .06, -.22], [.80, .42, .02]][Math.min(n, 4) - 1], I = ['A', 'B', 'W']; U.forEach((y, i) => { c.push(0, y + (i === U.length - 1 ? k : k * .4) + .012, .004 * (i - 1), W).put(STRIP[(i + 1) % 4], 'W').pop(); c.push(0, y + (i === U.length - 1 ? k : k * .4), .006 * (1 - i), W).put(STRIP[i], I[i]).pop(); });
    const L = this.lampAt; if (n >= 1 && L) { const [x, y, s, b] = L; if (n < 3) { c.quad([x - .06 * s, y + .945 * s], [x + .035 * s, y + .945 * s], [x + .44 * s, y], [x - .47 * s, y], n > 1 ? 'W' : 'B'); } c.box(-W * 1.3, y - .012, W * 2.6, .012, 'K'); c.box(-W * 1.3, -1.5, W * 2.6, 1.5 + y - .012, n > 3 ? 'A' : 'K'); lamp(c, x + .215 * s, y, s, -1, b, 'K', null); } }
  // seconds since the last chord. The bus comes when it comes
  finale(e, dt, say) {
    if (!this.end) { this.end = 1; this.dawn = 4; this.dawnT = this.T; this.busAt = null; } const W = this.W, stop = (this.tall ? .02 : .10) + .03, from = -W - .75, t0 = 1.3, t1 = t0 + 3.3, t2 = t1 + 1.7; if (e < t0) return false; const was = this.busAt?.x ?? from; let x;
    if (e < t1) { const u = (e - t0) / (t1 - t0); x = mix(from, stop, 1 - Math.pow(1 - u, 2.1)); } else if (e < t2) { if (!this.sigh) { this.sigh = 1; say('brakes'); } if (e > t1 + .7) this.gone = true; x = stop; } else x = stop + .24 * (e - t2) ** 2.1;
    this.busAt = { x, n: ((this.busAt?.n || 0) + (x - was) / .08) }; this.busV = (x - was) / Math.max(dt, .004); if (x > stop + W * .52 && !this.last) { this.last = 1; this.crook = this.T; say('wrong'); this.notes.push({ x: x - .48, y: -.02, t: this.T, id: 5, col: 0, wrong: 1, r: .3, k: 'torn', s: .13, top: 1 }); }
    if (this.last && this.T - this.crook > 1.7 && !this.hushed) { this.hushed = 1; this.notes.forEach(n => { if (n.top) n.fall = this.T; }); } return e > t2 + 4.6; }
  // the bus. It's the only thing here that moves like that
  bye() { const c = this.c, B = this.busAt; if (!B) return; const s = this.tall ? .46 : .52, y = this.lampAt[1]; bus(c, B.x, y - .055, s, 1, B.n, this.night ? 'B' : 'K', 'W', 'B', { who: [0, 0, 1, 0, 1, 0, 0] }); if (this.gone) { c.push(B.x - s * .835, y - .055 + s * .60, .0, s * .82); c.push(0, 0).put(HEAD, 'K').put(HAT, 'K'); c.quad([-.10, -.10], [.10, -.10], [.07, -.03], [-.07, -.03], 'K'); c.pop().pop(); } }
}
const KINDS = { stairs: ['leaf', 'leaf'], piano: ['slip', 'slip'], up: ['kite', 'fin'], window: ['half', 'half'], roof: ['disc', 'disc'], moon: ['dot', 'disc'], alone: ['leaf', 'disc'] };
const beatOf = s => s.beat || .43;

// ================================================================ the press
// Each ink goes on by itself, a hair out of true with the other, onto a sleeve that's been on somebody's shelf since 1959.
const PRESS = K => `layout(location=0) out vec4 o; in vec2 vUv; uniform sampler2D uTwP,tPaper; uniform vec3 uTwC[4]; uniform vec2 uRes; uniform float uAsp,uSeed;
${K}
void main(){vec2 p=(vUv-.5)*vec2(uAsp,1.);float h=uRes.y,n=clamp(h,680.,1100.);vec4 g=texture(tPaper,p*1.35+.5),g2=texture(tPaper,p.yx*3.1+.27);
  float w=(vn(p*46.+3.)-.5)*.7/h;vec2 off=vec2(1.15,-.8)/max(h,1.)*clamp(h/620.,.8,2.2),q=vec2(w/uAsp,w);
  vec3 A=texture(uTwP,vUv+q).rgb,B=texture(uTwP,vUv+q+off*vec2(1./uAsp,1.)).rgb;float a=clamp(A.r,0.,1.),f=1.-abs(mod(B.b*4.,2.)-1.),b=mix(B.g,1.-B.g,f);
  // where the roller ran a bit dry
  float gr=vn(p*n*.46+11.)*.62+vn(p*n*.21)*.38,gs=vn(p*n*.40+77.)*.6+vn(p*n*.23+31.)*.4,m0=vn(p*vec2(1.7,3.9)+uSeed)*.6+vn(p*vec2(7.,13.)+uSeed)*.4,d1=smoothstep(.0,.10,gr-(1.13-.52*smoothstep(.42,.86,m0))),d2=smoothstep(.0,.10,gs-(1.13-.46*smoothstep(.45,.9,1.-m0))),pin=smoothstep(.93,.97,gr),pin2=smoothstep(.93,.97,gs);
  float m1=.945+.07*vn(p*9.+2.)+.07*(g.r-.5),m2=.945+.07*vn(p*7.+22.)+.07*(g2.r-.5);a*=clamp(m1,0.,1.)*(1.-.62*max(d1,pin));b*=clamp(m2,0.,1.)*(1.-.60*max(d2,pin2));
  vec3 pap=uTwC[0]*(.955+.065*g.r+.02*(g.g-.5)),c=pap*(1.-a)*(1.-b)+uTwC[1]*a*(1.-b)+uTwC[2]*b*(1.-a)+uTwC[3]*a*b;
  // the record inside's left its mark, and so has the shelf
  float R=min(uAsp,1.)*.468,r=length(p-vec2(.004,-.003)),scuff=vn(p*n*.30)*.6+vn(p*n*.12+5.)*.4,arc=smoothstep(.30,.75,vn(p*3.4+5.)),ring=smoothstep(.0085,.0,abs(r-R+.005*(vn(p*5.)-.5)))*smoothstep(.0,.12,scuff-(.88-.42*arc));
  vec2 e=abs(p)-vec2(uAsp,1.)*.5+.022;float ed=.022-length(max(e,0.))-min(max(e.x,e.y),0.),wear=smoothstep(.0,.0022,.0075*(vn(p*26.)*.55+vn(p*110.)*.45)+.010*smoothstep(.62,.9,vn(p*7.+3.))-ed-.0022);
  c=mix(c,pap*.985,clamp(ring*.42+wear*.86,0.,.9));c*=.985+.03*vn(p*3.+uSeed);o=vec4(c,1.);}`;
const uTwP = { value: null }, uTwC = { value: INKS[0].map(c => new THREE.Vector3(...c)) };

// ================================================================ the room
export const info = { lights: 1, draw: PRESS, hand: { id: 'twice', u: { uTwP, uTwC } } };
export const print = [0x0d2b2c, 0x0f7a5e, 0xff6f86, 0xf2d9c4, 0xf5ecd9];
export const band = { bpm: 138, beats: 8, wet: .02, tune() { } };
export const says = [["Go on. You've got the horn."], ["Same corner, same moon. Let's hear it."]];
export const geo = () => ({});
export function make(C, R) {
  const I = C.I, gl = I.r, inp = C.touch.input, low = C.Q.low, rnd = C.rng; let st, B, kit = null, was = 0, W = 1.6, dirty = 1, fresh = 0, over = -1, left = false, told = 0;
  st = new Stage(rnd, low); B = new Band(rnd, e => { st.hear(e, B); dirty = 1; if (e.k === 'wrong' && !cue.auto && !told && R.visits_ < 2) { told = 1; C.soon(1.3, () => { if (B.wrong && !B.bends.some(b => !b.auto)) C.say("Now do it again."); }); } });
  // the sheet everything's stuck down on
  const geo = new THREE.BufferGeometry(), buf = new THREE.InterleavedBuffer(st.c.v, 6); buf.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('position', new THREE.InterleavedBufferAttribute(buf, 2, 0)); geo.setAttribute('aInk', new THREE.InterleavedBufferAttribute(buf, 4, 2));
  const mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: `in vec2 position;in vec4 aInk;uniform vec2 uW;out vec4 k;void main(){k=aInk;gl_Position=vec4(position.x/uW.x,(position.y+1.)*uW.y-1.,0.,1.);}`, fragmentShader: `precision mediump float;in vec4 k;out vec4 o;void main(){o=k;}`, uniforms: { uW: { value: new THREE.Vector2(1.6, 1) } }, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, transparent: true });
  const mesh = new THREE.Mesh(geo, mat), sc = new THREE.Scene(), cam0 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); mesh.frustumCulled = false; sc.add(mesh); const rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, samples: low ? 2 : 4 }); uTwP.value = rt.texture; R.bin.push(geo, mat, rt, () => kit?.drop());
  const cue = { auto: 1, x: 0, y: 0, sy: 0, speed: 0, go: false, held: false, near: 9, asp: 1.6 }, cur = { x: -.35, y: .3, kb: 0, still: 9, down: false, skip: 0, ox: 0, oy: 0, moved: 9 }; let S = null;
  // that lute in the margin doesn't know this one
  const hush = () => { S = C.sound; if (S && !Object.hasOwn(S, 'touch')) { const f = S.touch; S.touch = function (y) { if (C.cur() !== R) f.call(this, y); }; R.bin.push(() => { delete S.touch; }); } };
  function enter() { const v = R.visits_ || 1, again = v > 1; hush(); over = -1; left = false; told = 0; dirty = 1; st.calm = C.calm; uTwP.value = rt.texture;
    st.reset(I.u.uAsp.value || 1.6, { ink: again ? [9, 1, 7, 3, 6, 11][(v - 2) % 6] : 0, map: again ? v % 2 ? { in: 'window', A1: 'window', A3: 'stairs' } : { in: 'roof', A1: 'roof', A2: 'stairs', A3: 'piano', solo: 'window', solo2: 'roof', C2: 'stairs' } : null }); B.reset(again ? { bpm: 176, key: [10, 3, 7, 0][(v - 2) % 4] } : {}); if (kit) { kit.fade(.46, .2); kit.alone(false); if (kit.eng) kit.engine(0, 34); } W = st.W; R.band_ = B; R.st_ = st; }
  // ---- what's under the pointer
  const V3 = (x, y) => new THREE.Vector3(x, y, 0);
  function things() { const a = [], add = (p, r, who) => { if (p) a.push({ x: p[0], y: p[1], r, who }); }; if (st.black || st.key === 'alone' || !st.V) return a; const V = st.V, t = st.tall;
    if (st.moonP && st.moonP[2] > .01) add(st.moonP, V.big ? .40 : st.moonP[2] * .96, 'moon'); add(st.catAt, t ? .10 : .13, 'cat'); add(st.girlP, V.her ? (t ? .30 : .52) : .12, 'her'); add(st.tankP, t ? .08 : .12, 'tank'); add(st.signP, t ? .13 : .20, 'sign'); if (st.steamP) add(st.steamP, .09, 'steam'); if (V.street) { for (const q of st.cars) if (q.y) add([q.x, q.y + .09], .15, 'cab'); for (const q of st.lampP) add(q, .10, 'lamp'); } return a; }
  const up = y => (y + 1) / st.z - 1;
  function act(nx, ny) { const x = nx * W, y = up(ny); if (left) return; dirty = 1; if (over >= 0) { if (kit && S.on) kit.cab(B.T, 58, 62, .4, .4); return; } cue.auto = 0; cue.speed = 0; cue.go = false; cur.x = nx; cur.y = ny; cue.x = nx; cue.y = ny; cue.sy = y; near(); let best = null, bs = 1; for (const q of things()) { const d = Math.hypot(q.x - x, q.y - y) / q.r - (q.who === 'moon' ? 0 : .8); if (Math.hypot(q.x - x, q.y - y) < q.r && d < bs) { bs = d; best = q; } }
    if (best && !(B.wrong && cue.near < .27)) return B.ask(best.who); const V = st.V, K = st.keyBox; if (K && !st.black) { const [a, b] = K, dx = b[0] - a[0], u = (x - a[0]) / dx, v = y - a[1] - (b[1] - a[1]) * 0; if (u > .03 && u < .97 && y > Math.min(a[1], b[1]) && y < Math.max(a[1], b[1])) { const n = Math.floor((u - .035) / .93 * 16), w = []; for (let m = 48; m < 75; m++) if (!BLACK.includes(mod(m))) w.push(m); return B.ask('key', w[clamp(n, 0, 15)]); } }
    if (V && !st.black && st.key !== 'up' && st.key !== 'moon' && st.key !== 'alone' && !(B.wrong && cue.near < .27)) for (const s of st.S) { const r = s[4] + st.lean(s[0]), dx = x - s[0], dy = y - s[1], u = dx * cos(r) + dy * sin(r), w = -dx * sin(r) + dy * cos(r); if (Math.abs(u) < s[2] / 2 && w > 0 && w < s[3]) return B.ask('rooms'); }
    st.aim = [x, y]; B.hit(cue); }
  const near = () => { const w = B.wrong; cue.near = w ? Math.hypot((w.x - cue.x) * W, w.y - cue.sy) : 9; };
  const at = h => cur.kb ? act(cur.x, cur.y) : act(h.x, h.y), poke = h => { if (cur.skip > 0) { cur.skip = 0; return true; } at(h); return true; };
  function step(dt, hero, t, s) {
    const k = inp.k, F = inp.force, kx = (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0), ky = (k.ArrowUp || k.KeyW ? 1 : 0) - (k.ArrowDown || k.KeyS ? 1 : 0), px = F ? F.px ?? F.x ?? 0 : s.px, py = F ? F.py ?? F.y ?? 0 : s.py, ox = cur.x, oy = cur.y;
    if (kx || ky) { cur.kb = 1; const v = 1.15 * dt / Math.hypot(kx, ky); cur.x = clamp(cur.x + kx * v * 1.5 / W, -.97, .97); cur.y = clamp(cur.y + ky * v, -.8, .95); } else if (Math.abs(px - cur.ox) + Math.abs(py - cur.oy) > .003) cur.kb = 0; cur.ox = px; cur.oy = py; if (!cur.kb && (s.auto < .5 || F)) { cur.x = px; cur.y = py; }
    const down = !!(inp.held || k.Space || F?.held), d = down && !cur.down && (inp.pt || !inp.mouse) && !cur.kb ? 0 : Math.hypot((cur.x - ox) * W, cur.y - oy); // a finger going down isn't a finger moving
    cue.speed += ((dt > 0 ? Math.min(4, d / dt) : 0) - cue.speed) * (1 - Math.exp(-dt * 11)); cue.go = cue.speed > .10; cur.still = cue.speed < .16 ? cur.still + dt : 0;
    if (down && !cur.down) cur.still = 0; if (down && !cur.down && inp.mouse && !inp.pt && inp.held && t > .3 && !C.busy()) { cur.x = s.px; cur.y = s.py; act(s.px, s.py); cur.skip = .6; } cur.down = down; cur.skip = Math.max(0, cur.skip - dt); cue.held = down && cur.still > .22; cue.x = cur.x; cue.y = cur.y; cue.sy = up(cur.y); cue.asp = W; cue.auto = s.auto; near();
    // time comes from the sound card if there's any sound, so nobody ever drifts
    S = C.sound; if (S?.c && !kit) { kit = new Kit_(S); was = S.c.currentTime; } let e = dt; if (kit) { const n = S.c.currentTime; if (S.on && n > was) e = Math.min(.25, n - was); was = n; kit.d = n - B.T - e; kit.warm(); } B.kit = S?.on ? kit : null; if (kit && C.busy() && !left) kit.fade(0, .2);
    B.step(e, cue); st.T = B.T; if (!cue.auto || cue.auto < .5) { const a = [cur.x * W, up(cur.y)]; if (Math.hypot(a[0] - st.aim[0], a[1] - st.aim[1]) > .02) { st.aim = a; } st.ready = B.h.on || B.T - B.h.rest < 1.4 || cue.go; } else { if (st.now) st.aim = [st.now.x, st.now.y]; st.ready = B.h.on || B.T - B.h.rest < .9; }
    if (kit && S.on && B.form.k === 'alone' && !st.end) kit.alone(true);
    if (B.over && !B.h.on || over >= 0) { over = over < 0 ? 0 : over + e; const done = st.finale(over, e, w => { if (!kit || !S.on) return; if (w === 'brakes') kit.brakes(); else { const m = B.sour(67, { r: mod(5 + B.key), k: 'lyd' }); kit.horn(B.T + .01, m, .5, { off: B.T + .34, tongue: 1 }); } }); if (kit && S.on && !left) { const v = Math.abs(st.busV), g = st.busAt ? Math.max(0, 1 - Math.abs(st.busAt.x) / (W + 1.2)) : 0; kit.engine(st.busAt ? .10 * (.35 + .65 * Math.min(1, v / 1.2)) * (.25 + g) : 0, 34 + 24 * Math.min(1.2, v)); } dirty = 1;
      if (done && !left) { left = true; kit?.fade(0, .5); C.go(null, { x: .5, y: .5, picture: true }); } } }
  function view(cam) {
    cam.position.set(0, 0, 2); cam.up.set(0, 1, 0); cam.fov = 53.13; cam.lookAt(0, 0, 0); const a = I.u.uAsp.value; if (Math.abs(a - st.real) > .01) { st.size(a); W = st.W; dirty = 1; } st.calm = C.calm;
    fresh -= 1; const now = B.T; if (now - (st.drawn ?? -9) > 1 / 13 || now < st.drawn || dirty) { st.drawn = now; dirty = 0; st.draw(); buf.clearUpdateRanges(); buf.addUpdateRange(0, st.c.i * 6); buf.needsUpdate = true; geo.setDrawRange(0, st.c.i); INKS[st.ink].forEach((p, i) => uTwC.value[i].set(...p)); mat.uniforms.uW.value.set(W, st.z); fresh = 1; }
    const r = I.u.uRes.value; if (rt.width !== r.x || rt.height !== r.y) { rt.setSize(r.x, r.y); fresh = 1; } if (fresh > 0) { const o = gl.getRenderTarget(); gl.setRenderTarget(rt); gl.setClearColor(0, 1); gl.render(sc, cam0); gl.setClearColor(0, 0); gl.setRenderTarget(o); } }
  return { own: true, show: 170, enter, step, view, poke, touch: () => things().map(q => ({ p: V3(q.x * st.z, (q.y + 1) * st.z - 1), r: q.r * st.z, f: h => { if (cur.skip > 0) { cur.skip = 0; return; } at(h); }, quiet: 1 })) };
}
