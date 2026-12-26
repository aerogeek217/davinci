// The whole thing as one HTML file you can keep, double-click and play with no internet.
//   npm i --no-save esbuild && node tools/onefile.mjs [where/to/put/it.html]
// Needs the internet once, to fetch the lettering. ESBUILD=/path/to/esbuild/lib/main.js if it's installed somewhere else.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { execFileSync } from 'child_process';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), at = f => path.join(root, f), out = path.resolve(process.argv[2] || at('prev/the-great-bird.html'));
const esbuild = await import(process.env.ESBUILD || 'esbuild').then(m => m.default || m);
const get = u => execFileSync('curl', ['-sSfL', '-A', 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36', u], { maxBuffer: 1e8 });
const TYPE = { jpg: 'image/jpeg', png: 'image/png', mp3: 'audio/mpeg', json: 'application/json' }, data = (b, t) => `data:${t};base64,${b.toString('base64')}`;

// files that used to be fetched are looked up in the page, and helpers start from text that's already in it
let swaps = 0; const swap = (s, a, b) => { const n = s.split(a).length - 1; swaps += n; return n ? s.split(a).join(b) : s; };
const inside = { name: 'inside', setup(b) { b.onLoad({ filter: /\.js$/ }, a => { if (/[\\/]lib[\\/]/.test(a.path)) return; let s = fs.readFileSync(a.path, 'utf8');
  s = swap(s, `new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })`, `new Worker(__job('worker'))`); s = swap(s, `new Worker(new URL('../worker.js', import.meta.url), { type: 'module' })`, `new Worker(__job('worker'))`);
  s = swap(s, `new Worker(import.meta.url, { type: 'module', name: 'everyone' })`, `new Worker(__job('everyone'), { name: 'everyone' })`); s = swap(s, `fetch(new URL('../../art/everyone/earth.json', import.meta.url)).then(r => r.json())`, `Promise.resolve(self.__earth)`);
  s = s.replace(/(['`])(art\/[^'`]+)\1/g, m => `__at(${m})`); if (/import\.meta/.test(s)) throw new Error('still looks for a file next door: ' + a.path); return { contents: s, loader: 'js' }; }); } };
const pack = async (entry, format) => (await esbuild.build({ entryPoints: [at(entry)], bundle: true, write: false, format, target: 'es2022', charset: 'utf8', legalComments: 'inline', plugins: [inside], logLevel: 'warning' })).outputFiles[0].text;
const [main, worker, everyone] = await Promise.all([pack('js/main.js', 'esm'), pack('js/worker.js', 'iife'), pack('js/rooms/everyone.js', 'iife')]);

const files = {}; (function walk(d) { for (const f of fs.readdirSync(at(d))) { const p = d + '/' + f; if (fs.statSync(at(p)).isDirectory()) walk(p); else files[p] = data(fs.readFileSync(at(p)), TYPE[p.split('.').pop()]); } })('art');
let css = fs.readFileSync(at('style.css'), 'utf8'); { const m = css.match(/@import url\('([^']+)'\);/); let f = get(m[1]).toString(); for (const [all, u] of [...f.matchAll(/url\((https:[^)]+)\)/g)]) f = f.replace(all, `url(${data(get(u), 'font/woff2')})`); css = css.replace(m[0], () => f); }

const safe = s => s.replace(/<\/(script|style)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
const pre = `const __files = JSON.parse(document.getElementById('files').textContent), __at = u => __files[u] || u, __jobs = {};
const __job = k => __jobs[k] ||= URL.createObjectURL(new Blob([...(k === 'everyone' ? ['self.__earth=', Uint8Array.from(atob(__files['art/everyone/earth.json'].split(',')[1]), c => c.charCodeAt(0)), ';'] : []), 'const __at=u=>u;', document.getElementById('job-' + k).textContent], { type: 'text/javascript' }));\n`;
let html = fs.readFileSync(at('index.html'), 'utf8'); const put = (a, b) => { if (html.split(a).length !== 2) throw new Error('not there once: ' + a); html = html.replace(a, () => b); };
put('<link rel="stylesheet" href="style.css">', `<style>\n${safe(css)}</style>`);
put('<script type="module" src="js/main.js"></script>', `<script type="application/json" id="files">${JSON.stringify(files)}</script>\n<script type="text/plain" id="job-worker">${safe(worker)}</script>\n<script type="text/plain" id="job-everyone">${safe(everyone)}</script>\n<script type="module">\n${safe(pre + main)}</script>`);
fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, html); console.log(out, (html.length / 1e6).toFixed(1) + ' MB', swaps, 'swaps', Object.keys(files).length, 'files inside');
