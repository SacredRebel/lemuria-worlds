// The rules of vercel.json, followed on this computer: the game and the Black Mountain map under one address, as they are when published.
// Used by `npm run dev` and `npm run preview` (vite.config.ts) and by the browser checks. The map's files come from the folder
// MAP_DIR, or black-mountain-spatial beside this repository; without either, from the published map.
import {createReadStream, existsSync, readFileSync, statSync} from 'node:fs';
import {extname, join, normalize, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const repo = fileURLToPath(new URL('../../', import.meta.url)), MAP = 'https://black-mountain-spatial.vercel.app';
export const rules = () => JSON.parse(readFileSync(join(repo, 'vercel.json'), 'utf8'));
export const mapDir = () => [process.env.MAP_DIR, join(repo, '../black-mountain-spatial')].find((d) => d && existsSync(join(d, 'twin/index.html')));
/** A source of vercel.json as a pattern: the whole path, one trailing slash counts. */
const pattern = (s) => { const names = []; const re = s.replace(/:([a-z]+)\(((?:[^()\\]|\\.|\([^)]*\))*)\)/g, (_, n, r) => { names.push(n); return '(' + r + ')'; }); return {re: new RegExp('^' + re + '$'), names}; };
const fill = (to, m, names) => to.replace(/\$(\d)/g, (_, i) => m[i] ?? '').replace(/:([a-z]+)/g, (all, n) => names.includes(n) ? m[names.indexOf(n) + 1] : all);
/** What Vercel answers for a path that is no file of the game: {redirect} | {rewrite} | null. */
export function follow(path, v = rules()) {
  for (const [list, kind] of [[v.redirects ?? [], 'redirect'], [v.rewrites ?? [], 'rewrite']]) for (const r of list) { const {re, names} = pattern(r.source), m = re.exec(path); if (m) return {[kind]: fill(r.destination, m, names)}; }
  return null;
}
const TYPES = {'.html': 'text/html; charset=utf-8', '.mjs': 'text/javascript', '.js': 'text/javascript', '.json': 'application/json', '.geojson': 'application/geo+json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.pdf': 'application/pdf'};
/** Answers one request for the map; false when the path is not the map's. Works with node's own server and as a step of vite's. */
export function serveMap(req, res, {dir = mapDir()} = {}) {
  const u = new URL(req.url, 'http://x'); if (!/^\/black-mountain(\/|$)/.test(u.pathname)) return false; const to = follow(u.pathname);
  if (to?.redirect) { res.writeHead(307, {location: to.redirect + u.search}); res.end(); return true; } if (!to?.rewrite?.startsWith(MAP)) return false;
  if (!dir) { fetch(to.rewrite + u.search).then(async (r) => { res.writeHead(r.status, {'content-type': r.headers.get('content-type') ?? 'application/octet-stream'}); res.end(Buffer.from(await r.arrayBuffer())); }).catch(() => { res.writeHead(502); res.end('The published map did not answer'); }); return true; }
  let file = normalize(join(dir, decodeURIComponent(new URL(to.rewrite).pathname))); if (file !== normalize(dir) && !file.startsWith(normalize(dir) + sep)) { res.writeHead(403); res.end(); return true; }
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html'); if (!existsSync(file)) { res.writeHead(404); res.end('Not on the map'); return true; }
  res.writeHead(200, {'content-type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream', 'content-length': statSync(file).size, 'cache-control': 'no-cache'}); createReadStream(file).pipe(res); return true;
}
/** For vite.config.ts. */
export const mapBeside = () => { const use = (s) => { s.middlewares.use((req, res, next) => { if (!serveMap(req, res)) next(); }); }; return {name: 'the-map-beside', configureServer: use, configurePreviewServer: use}; };
