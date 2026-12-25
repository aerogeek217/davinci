// Flies every machine through a room on autopilot, through its own shadow and out, then once more straight at the ground.
export default async (p, log) => {
  await p.waitForFunction(() => document.title === 'ready', null, { timeout: 90000 });
  log(process.env.ROOM + '\n' + await p.evaluate(() => {
    const o = [], r = G.cur(), hero = G.hero, f = x => x.toFixed(1), near = () => Math.min(r.surface ? r.surface(hero.p) : 99);
    if (r.own) { for (let i = 0; i < 1800; i++) { tick_(1 / 30); G.steer.auto = 1; } const p = G.cam.position; return 'own world, a minute alone: camera at ' + p.toArray().map(f) + (p.toArray().every(Number.isFinite) ? '' : '  NOT A NUMBER'); }
    let left = 0; G.go = () => { left ||= r.t; };
    for (const s of ['wings', 'screw', 'tent']) {
      const begin = () => { r.enter(false); r.t = 0; G.door.enter(r); hero.mode = 'wings'; hero.axes(); G.board(s); hero.mode = s; left = 0; };
      begin(); let up = 0, mn = 1e9, mt = 0, tries = 0, was = 0; for (let i = 0; i < 2100 && !left; i++) { tick_(1 / 30); if (r.t > 3 && !r.hold) { const d = near(); if (d < mn) { mn = d; mt = r.t; } } if (G.door.phase && !was) { tries++; up ||= r.t; } was = G.door.phase; }
      let line = s.padEnd(6) + ` closest ${f(mn)} at ${f(mt)}; shadow up at ${f(up)}, ${left ? 'out at ' + f(left) : 'NEVER GOT OUT'}${tries > 1 ? `, ${tries} tries` : ''}`;
      for (const y of [-1, 1]) { begin(); let lo = 1e9, bad = 0; for (let i = 0; i < 900; i++) { G.input.force = r.t > 4 && !r.hold ? { x: .25, y, flap: y > 0 } : null; tick_(1 / 30); if (r.t > 5 && !r.hold) { const d = near(); lo = Math.min(lo, d); if (d < .3) bad++; } } G.input.force = null; line += `; ${y < 0 ? 'nose down' : 'nose up'} ${f(lo)}${bad ? ` UNDER FOR ${bad} FRAMES` : ''}`; }
      o.push(line);
    } return o.join('\n'); })); };
