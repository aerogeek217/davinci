// Plays a great many pairs of socks and checks they come out the way real ones would. node tools/socks.mjs [how many]
import { pair, counts } from '../js/rooms/socks.js';
const N = +(process.argv[2] || 400000), Q = Math.PI / 4, rng = Math.random; let bad = 0; const ok = (name, got, want, tol) => { const f = Math.abs(got - want) < tol; if (!f) bad++; console.log((f ? 'yes  ' : 'NO   ') + name.padEnd(62) + got.toFixed(4) + '   should be ' + want.toFixed(4)); };
const tol = 4 * .5 / Math.sqrt(N) + 1e-4;
console.log(`${N} pairs for each line\n\nhow often the two come out in opposite colours`);
for (let k = 0; k <= 4; k++) { let n = 0; for (let i = 0; i < N; i++) { const [c, f] = pair(rng, 0, k * Q); if (c !== f) n++; } ok(`  held ${k * 45} degrees apart`, n / N, Math.cos(k * Q / 2) ** 2, tol); }
console.log('\nnobody can tell from their sock whether anybody has looked at the other one');
for (let a = 0; a < 3; a++) { let c1 = 0, f1 = 0; for (let i = 0; i < N; i++) { const [c, f] = pair(rng, a * 1.1, 2.3 - a); c1 += c; f1 += f; } ok(`  yours is mint, held at ${(a * 63)}`, c1 / N, .5, tol); ok(`  theirs is mint, held at ${Math.round((2.3 - a) * 57.3)}`, f1 / N, .5, tol); }
// two ways of asking on each side. The well known sum
const E = (a, b) => { let s = 0; for (let i = 0; i < N; i++) { const [c, f] = pair(rng, a, b); s += c === f ? 1 : -1; } return s / N; };
console.log('\nBell\'s sum. Ordinary socks can\'t get past 2'); ok('  ', Math.abs(E(0, Q) + E(0, -Q) + E(2 * Q, Q) - E(2 * Q, -Q)), 2 * Math.SQRT2, tol * 8);
// what the clerk counts, with every way round being as likely as every other. The far end hangs at eighths too
let n = 0, w = 0; while (n < N) { const a = Math.floor(rng() * 8) * Q, b = Math.floor(rng() * 8) * Q, k = counts(a, b); if (!k) continue; const [c, f] = pair(rng, a, b); n++; if ((c !== f) === (k === 1)) w++; }
console.log('\nwhat the clerk counts'); ok('  how often they do what he said', w / N, Math.cos(Q / 2) ** 2, tol);
// the best that socks could do if they'd made up their minds in the wash: try every possible set of instructions
let best = 0; for (let m = 0; m < 65536; m++) { let q = 0, t = 0; for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) { const k = counts(a * Q, b * Q); if (!k) continue; t++; if (((m >> a & 1) !== (m >> (8 + b) & 1)) === (k === 1)) q++; } best = Math.max(best, q / t); }
ok('  the most ordinary socks could ever manage', best, .75, 1e-9);
console.log(bad ? `\n${bad} wrong` : '\nall right'); process.exit(bad ? 1 : 0);
