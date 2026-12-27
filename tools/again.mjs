// Into a world, off to another, and back again, walking about each time. ROOM=name node tools/live.mjs ./tools/again.mjs 480x300
export default async (p, log, shot) => {
  p.setDefaultTimeout(120000); const n = process.env.ROOM; await p.waitForFunction(() => /^(ready|error)/.test(document.title));
  const r = await p.evaluate(async n => {
    const rest = () => new Promise(r => setTimeout(r, 2)), o = [];
    const walk = async (s, x, y) => { G.input.force = { x: 0, y: 0, flap: false, go: { x, y } }; for (let i = 0; i < s * 24; i++) { tick_(1 / 24); if (i % 24 === 0) { draw_(); await rest(); } } G.input.force = null; };
    const to = async k => { let i = 0; for (; i < 24 * 60 && G.cur().key !== k; i++) { if (i % 48 === 0) G.go(k); tick_(1 / 24); if (i % 12 === 0) { draw_(); await rest(); } } o.push(`${G.cur().key} (visit ${G.cur().visits_})`); };
    await walk(12, 0, 1); await to('cafe'); await walk(2, 0, 1); await to(n); await walk(8, 0, 0); await walk(14, .3, 1); return o.join(', then '); }, n);
  log(n, r); await shot('again_' + n); };
