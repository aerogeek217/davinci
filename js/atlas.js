// Two sheets of paper you can call for: the one that says where you are, and the one with a picture of everywhere else.
import { GUIDE, GROUPS, count } from './guide.js';
const $ = id => document.getElementById(id), el = (t, o = {}, ...kids) => { const e = Object.assign(document.createElement(t), o); e.append(...kids); return e; };
// o.keys: every world there is. o.cur(), o.seen(): where you are, and where you've been. o.go(key, at): key is null for a surprise. o.pause(yes)
export class Atlas {
  constructor(o) {
    this.o = o; this.about = $('about'); this.sheet = $('atlas'); this.told = {}; this.groups = GROUPS.map(([t, L]) => [t, L.filter(k => o.keys.includes(k))]); const put = this.groups.flatMap(g => g[1]), rest = o.keys.filter(k => !put.includes(k)); if (rest.length) this.groups.push(['And', rest]); this.groups = this.groups.filter(g => g[1].length); this.keys = o.keys;
    for (const d of [this.about, this.sheet]) { d.addEventListener('close', () => { if (!this.open) o.pause(false); }); d.addEventListener('click', e => { if (e.target === d) d.close(); }); }
    $('info').onclick = () => this.card(); $('another').onclick = () => this.hint(); $('worlds').onclick = e => this.show(!e.detail); $('elsewhere').onclick = e => { this.about.close(); this.show(!e.detail); }; $('surprise').onclick = e => this.pick(null, e.currentTarget);
    addEventListener('keydown', e => { if (e.code === 'KeyM' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) { if (this.sheet.open) this.sheet.close(); else if (!this.open) this.show(true); } });
    this.sheet.addEventListener('keydown', e => { const L = [...$('prints').querySelectorAll('button')], i = L.indexOf(document.activeElement); if (i < 0) return; let j = i + ({ ArrowLeft: -1, ArrowRight: 1 }[e.key] || 0); const v = { ArrowUp: -1, ArrowDown: 1 }[e.key];
      if (v) { const at = b => { const q = b.getBoundingClientRect(); return [q.left + q.width / 2, q.top]; }, [x, y] = at(L[i]); let best = 1e9; L.forEach((b, n) => { const [X, Y] = at(b), d = (Y - y) * v; if (d > 20 && d * 4 + Math.abs(X - x) < best) { best = d * 4 + Math.abs(X - x); j = n; } }); }
      if (j !== i && L[j]) { e.preventDefault(); L[j].focus(); } });
  }
  get open() { return this.about.open || this.sheet.open; }
  name(k) { return GUIDE[k]?.name || k; }
  // for anyone who can't see the drawing
  label(r) { const g = GUIDE[r.key]; return !g ? 'A drawing that moves.' : r.own ? `${g.name}. ${g.what[0]} Use the arrow keys, the space bar and the Enter key. Press M to choose another world.` : `${g.name}. Leonardo's flying machine, in flight. Steer with the arrow keys, beat the wings with the space bar, change machines with 1, 2 and 3, and touch whatever is ahead with the Enter key. Press M to choose another world.`; }
  // what is this? It depends where you ask
  card() {
    const r = this.o.cur(), g = r && GUIDE[r.key]; if (!g) return; const P = (t, c) => el('p', { textContent: t, className: c || '' });
    $('about-t').textContent = g.name; $('about-what').replaceChildren(...g.what.map(t => P(t))); const how = [...g.how]; if (r.own && r.press && matchMedia('(pointer:coarse)').matches) how.push(`The round button marked \u201c${r.press}\u201d is for pressing and holding.`); $('about-how').replaceChildren(...how.map(t => el('li', { textContent: t }))); if (g.note) $('about-what').append(P(g.note)); this.hint();
    $('about-fly').hidden = !!r.own; $('about-back').textContent = r.own ? 'Back' : 'Back to flying'; this.o.pause(true); this.about.showModal(); this.about.scrollTop = 0;
  }
  // one at a time, and a different one whenever you look
  hint() { const k = this.o.cur().key, L = GUIDE[k].hints, i = this.told[k] = ((this.told[k] ?? -1) + 1) % L.length; $('about-hint').textContent = L[i]; $('another').hidden = L.length < 2; }
  // everywhere there is, on one sheet
  show(byKey) {
    const here = this.o.cur()?.key, seen = this.o.seen(), n = this.keys.filter(k => seen.includes(k)).length, all = this.keys.length;
    $('atlas-n').textContent = n >= all ? `You've been to all ${count(all)}.` : `There are ${count(all)}, and you've been to ${n < 2 ? 'this one' : count(n)}. The rest get their colours when you go there.`;
    if (!$('prints').firstChild) $('prints').append(...this.groups.map(([t, keys], n) => { const ul = el('ul', {}, ...keys.map(k => { const b = el('button', { type: 'button' }, el('span', { className: 'plate' }, el('img', { src: `art/glimpse/${k}.jpg`, alt: '', width: 640, height: 640, decoding: 'async', loading: 'lazy', draggable: false })), el('span', { className: 'title', textContent: this.name(k) })); b.dataset.world = k; b.onclick = () => this.pick(k, b); return el('li', {}, b); })), h = el('h2', { textContent: t, id: 'group' + n }), s = el('section', {}, h, ul); ul.style.setProperty('--n', keys.length); ul.setAttribute('role', 'list'); ul.setAttribute('aria-labelledby', h.id); return s; }));
    let mine = null; for (const b of $('prints').querySelectorAll('button')) { const k = b.dataset.world, me = k === here; b.classList.toggle('been', seen.includes(k)); if (me) { b.setAttribute('aria-current', 'location'); mine = b; } else b.removeAttribute('aria-current'); b.setAttribute('aria-label', this.name(k) + (me ? ", where you are now" : seen.includes(k) ? ", been there" : '')); }
    this.o.pause(true); this.sheet.showModal(); this.sheet.scrollTop = 0; if (byKey) mine?.focus();
  }
  // the ink spreads from the picture you chose
  pick(k, b) { const q = b.getBoundingClientRect(); this.sheet.close(); if (k !== this.o.cur()?.key) this.o.go(k, { x: Math.max(0, Math.min(1, (q.left + q.width / 2) / innerWidth)), y: Math.max(0, Math.min(1, 1 - (q.top + q.height / 2) / innerHeight)) }); }
}
