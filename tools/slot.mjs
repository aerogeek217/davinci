// Renders are heavy without a graphics card, so only a few run at once on one machine, whoever starts them.
import fs from 'fs'; import os from 'os'; import path from 'path';
const dir = path.join(os.tmpdir(), 'great-bird-slots'), N = +(process.env.SLOTS || 3); fs.mkdirSync(dir, { recursive: true });
const alive = p => { try { process.kill(p, 0); return true; } catch { return false; } };
export async function slot() { for (;;) { for (let i = 0; i < N; i++) { const f = path.join(dir, String(i)); try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); process.on('exit', () => { try { fs.unlinkSync(f); } catch { } }); return; } catch { try { const p = +fs.readFileSync(f, 'utf8'); if (p && !alive(p)) fs.unlinkSync(f); } catch { } } } await new Promise(r => setTimeout(r, 400 + Math.random() * 400)); } }
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => process.exit(1));
