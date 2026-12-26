// Writing tunes down, so they can be read. line('d5 . . f5 . e5 | d5 . . . - -', 6): a letter's a note, a dot keeps the last one going,
// a dash is a rest, and bars are there for the eye. Each step's one eighth, or whatever the band calls a beat.
const N = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
export const note = w => { const m = /^([a-g])([#b]*)(-?\d)$/.exec(w); if (!m) throw new Error('not a note: ' + w); return 12 * (+m[3] + 1) + N[m[1]] + (m[2].split('#').length - 1) - (m[2].split('b').length - 1); };
export function line(s, beats) { const w = s.replace(/\|/g, ' ').trim().split(/\s+/), n = Math.ceil(w.length / beats), o = Array.from({ length: n }, () => new Array(beats).fill(0)); if (w.length % beats) throw new Error(`${w.length} steps don't make bars of ${beats}: ${s.slice(0, 60)}`); let last = null; w.forEach((x, i) => { if (x === '.') { if (last) last[1]++; } else if (x === '-') last = null; else o[Math.floor(i / beats)][i % beats] = last = [note(x), 1]; }); return o; }
// chords('d2 a2 f3 | g2 ...'): one lot of notes to a bar
export const chords = s => s.split('|').map(b => b.trim().split(/\s+/).map(note));
const R = Math.random;
// play whatever's written at this step. o as in players.js, and up (so many semitones), ring (let it die away), legato (how much of its length it gets)
export function sing(S, who, L, bar, e, t, s, v, o = {}) { const q = L[((bar % L.length) + L.length) % L.length][e]; if (!q) return null; return S.play(who, q[0] + (o.up || 0), t + (o.late || 0) + R() * .012, o.ring ? undefined : q[1] * s * (o.legato ?? .96), v * (.9 + R() * .16) * (e ? 1 : 1.07), o); }
// notes of a chord one after another, or all but together
export function roll(S, who, c, t, len, v, gap = .014, o = {}) { c.forEach((m, i) => S.play(who, m, t + i * gap + R() * .006, len, v * (.9 + R() * .15), o)); }
export const swellAt = (bar, over, lo = 0, hi = 1) => lo + (hi - lo) * (.5 - .5 * Math.cos(bar / over * Math.PI * 2)); // comes and goes once every so many bars
