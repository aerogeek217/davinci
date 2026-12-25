// Carves the next room while you're still flying in this one.
import { rooms } from './rooms/index.js';
let art, Q;
self.onmessage = e => { const m = e.data; if (m.Q) { Q = m.Q; art = m.art || art; return; } try { const G = rooms[m.room].geo(art, Q), tr = []; for (const k in G) for (const a in G[k]) if (G[k][a].buffer) tr.push(G[k][a].buffer); self.postMessage({ room: m.room, G }, tr); } catch (err) { self.postMessage({ room: m.room, error: String(err && err.stack || err) }); } };
