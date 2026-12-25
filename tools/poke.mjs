// Press on things in a room and see what they do. Writes prev/k_<room>_<n>.jpg, one picture for each step.
// node tools/poke.mjs ROOM SECONDS W H step step ...
//   "x,y,wait"   press at x,y (-1 to 1, up is positive), then let wait seconds go by. A negative wait presses nothing and just waits
//   "#0,wait"    press on whatever will answer that's nearest the middle of the picture (#1 for the next nearest, and so on)
//   "!3,wait"    set off number 3 in the room's own touch list, wherever it is
//   "hold:x,y,s" press and hold there for s seconds
// Set Q to add to the address, for instance Q="&calm" or Q="&low". It says what each press found, and any errors.
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { slot } from './slot.mjs';
await slot(); const { chromium } = createRequire('/')('playwright'), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), TY = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', jpg: 'image/jpeg' };
const [, , room, T = 8, W = 800, H = 500, ...steps] = process.argv; fs.mkdirSync('prev', { recursive: true });
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TY[f.split('.').pop()] || 'application/octet-stream' }); r.end(e ? '' : d); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: +W, height: +H } });
p.on('pageerror', e => console.log(room, 'PAGE', e.stack)); p.on('console', m => { if (/error|warning/.test(m.type()) && !/GPU stall|GL Driver|Failed to load/.test(m.text())) console.log(room, m.text().slice(0, 900)); });
await p.goto(`http://localhost:${srv.address().port}/?test&noworker&room=${room}&t=${T}${process.env.Q || ''}`); await p.waitForFunction(() => /^(ready|error)/.test(document.title), null, { timeout: 120000 }); const ti = await p.title(); if (ti !== 'ready') { console.log(ti); await b.close(); process.exit(1); }
let n = 0; for (const s of steps) {
  const r = await p.evaluate(s => {
    const [a, b, c] = s.split(','), t = G.touch, I = G.input, run = w => { for (let i = 0; i < w * 30; i++) tick_(1 / 30); draw_(); G.I.r.getContext().finish(); }, P = k => (typeof k.p === 'function' ? k.p() : k.p).clone(); draw_(); const L = t.list(G.cur());
    if (a.startsWith('hold:')) { const x = +a.slice(5); Object.assign(I, { px: x, py: +b, held: true, idle: 0 }); for (let i = 0; i < c * 30; i++) { I.idle = 0; tick_(1 / 30); } draw_(); I.held = false; return 'held'; }
    if (a[0] === '!') { const k = L[+a.slice(1)]; if (!k) return `there are only ${L.length}`; const q = P(k), o = G.cam.position.clone(), d = q.clone().sub(o).normalize(); k.f({ o, d, p: q, q: q.clone(), c: q.clone(), x: 0, y: 0, z: q.distanceTo(o) }); run(+b); return `set off ${a.slice(1)} of ${L.length}`; }
    let at, w; if (a[0] === '#') { w = +b; const o = []; L.forEach((k, i) => { const q = P(k), d = q.distanceTo(G.cam.position); q.project(G.cam); if (Math.abs(q.x) < .95 && Math.abs(q.y) < .95 && q.z < 1) o.push([Math.hypot(q.x, q.y), G.flip ? -q.x : q.x, q.y, i, d | 0]); }); o.sort((x, y) => x[0] - y[0]); const k = o[+a.slice(1)]; if (!k) return `nothing there that answers, of ${L.length}. On screen: ${JSON.stringify(o.map(x => x[3]))}`; at = [k[1], k[2]]; at.i = k[3]; at.d = k[4]; } else { at = [+a, +b]; w = +c; }
    let got = 'nobody asked'; const f0 = t.find; t.find = function (...x) { const r = f0.apply(this, x); if (x[4] !== .02) got = r ? 'found number ' + x[0].indexOf(r) : 'nothing in the list'; return r; };
    if (w >= 0) { I.idle = 0; Object.assign(I, { px: at[0], py: at[1] }); I.pokes.push([...at, 0]); I.taps++; } run(Math.abs(w)); t.find = f0; return `${at.map(x => x.toFixed(2))}${at.i === undefined ? '' : ` (number ${at.i}, ${at.d} away)`} of ${L.length}: ${w < 0 ? 'waited' : got}`;
  }, s); const f = `k_${room}_${n++}`; await p.screenshot({ path: `prev/${f}.jpg`, type: 'jpeg', quality: 88 }); console.log(f, s, '|', r); }
await b.close(); srv.close();
