// Plays the cat's room a few thousand times without drawing it, and checks that it never contradicts itself.
// node tools/cat.mjs [how many visits]
import { Story, NAMES, RULES } from '../js/rooms/cat.js';
const visits = +process.argv[2] || 4000, n = NAMES.length, ix = Object.fromEntries(NAMES.map((k, i) => [k, i])), R = RULES.map(([a, b]) => [ix[a], ix[b]]), bad = {}, wrong = k => { bad[k] = (bad[k] || 0) + 1; };
let seed = 7; const rng = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const s = new Story(rng), fits = q => R.every(([a, b]) => !q[a] || q[b]), first = NAMES.map(() => [0, 0]), chance = [...s.p], ends = new Set(); let looks = 0, waits = 0, long = 0, checks = 0;
// each plate is a whole drawing. The red one shows a thing as quiet while there's much chance of it, the green one only when it's all but certain
const plates = () => { checks++; for (const cut of [.155, .845]) if (!fits(Array.from(s.p, p => p > cut))) wrong('a plate contradicts itself'); let sum = 0; for (let i = 0; i < s.ways.length; i++) sum += s.re[i] ** 2 + s.im[i] ** 2; if (Math.abs(sum - 1) > 1e-9) wrong('the chances do not add up'); };
for (let v = 0; v < visits; v++) {
  s.reset(); let turns = 0, fresh = true;
  while (s.p.some(p => p > 1e-9 && p < 1 - 1e-9) && turns < 60) {
    turns++; if (rng() < .12) { waits++; for (let t = rng() * 40; t > 0; t -= .5) { s.run(.5, .034); plates(); } fresh = false; continue; }
    const b = Math.floor(rng() * n), before = [...s.p], q = s.look(b); looks++; if (fresh && turns === 1) { first[b][0]++; if (q) first[b][1]++; }
    if (before[b] < 1e-9 && q || before[b] > 1 - 1e-9 && !q) wrong('it was settled and it changed'); for (let k = 0; k < 3; k++) if (s.look(b) !== q) wrong('a second look gave a different answer');
    if (fresh) for (let k = 0; k < n; k++) if ((before[k] < 1e-9 && s.p[k] > 1e-9) || (before[k] > 1 - 1e-9 && s.p[k] < 1 - 1e-9)) wrong('looking at one thing undid another'); plates();
    for (const [a, c] of R) if (s.p[a] > 1 - 1e-9 && s.p[c] < 1 - 1e-6 || s.p[c] < 1e-9 && s.p[a] > 1e-6) wrong(`${NAMES[a]} and ${NAMES[c]} do not agree`);
  }
  long = Math.max(long, turns); if (turns < 60) { const w = NAMES.reduce((c, _, b) => c | (s.p[b] > .5) << b, 0); if (!s.ways.includes(w)) wrong('it ended up some way that is not allowed'); ends.add(w); } }
let off = 0; NAMES.forEach((k, b) => { const [m, y] = first[b], e = Math.sqrt(chance[b] * (1 - chance[b]) / m), z = (y / m - chance[b]) / e; off = Math.max(off, Math.abs(z)); if (Math.abs(z) > 4) wrong(k + ' comes up the wrong number of times'); console.log(`${k.padEnd(8)} should be quiet ${(chance[b] * 100).toFixed(1)}%, was ${(y / m * 100).toFixed(1)}% of ${m} first looks`); });
// left alone, it looks at the vase, lets it all blur, and looks again with the pack cut the other way. Each look has to be fair by itself, and the two have to differ
const V = ix.vase, whole = [0, 0], tally = NAMES.map(() => [0, 0]); for (let v = 0; v < visits; v++) { s.reset(); let was; for (const go of [0, 1]) { const way = s.deal(go ? [V, !was] : undefined), bit = b => !!(way >> b & 1); if (go && bit(V) === was) wrong('the vase went the same way twice'); was = bit(V); whole[go] += was; NAMES.forEach((_, b) => { tally[b][go] += bit(b); });
    for (const b of go ? [ix.cat, V] : [V]) { if (bit(b) ? s.p[b] < 1e-9 : s.p[b] > 1 - 1e-9) wrong('the card dealt was not one of the ways left'); s.keep(b, bit(b)); looks++; plates(); }
    for (let t = 0; t < 3.1; t += 1 / 20) { s.pull(Math.min(1, 1.5 / 20 * Math.min(1, t / .8))); plates(); } if (s.p.some((p, b) => Math.abs(p - chance[b]) > .06)) wrong('it had not blurred back before the next look'); s.reset(); } }
NAMES.forEach((k, b) => { for (const go of [0, 1]) if (Math.abs(tally[b][go] / visits - chance[b]) > 4.5 * Math.sqrt(chance[b] * (1 - chance[b]) / visits)) wrong(`left alone, ${k} comes up the wrong number of times`); }); console.log(`left alone: vase whole ${(whole[0] / visits * 100).toFixed(1)}% of first looks and ${(whole[1] / visits * 100).toFixed(1)}% of second ones, never the same twice running`);
console.log(`${visits} visits, ${looks} looks, ${waits} times left to blur, ${checks} checks of both plates. ${ends.size} of the ${s.ways.length} ways it can end turned up.`); console.log(Object.keys(bad).length ? bad : 'Nothing contradicted anything.'); process.exit(Object.keys(bad).length ? 1 : 0);
