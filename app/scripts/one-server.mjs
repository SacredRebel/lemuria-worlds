// The built game on this computer, under one address with the Black Mountain map as when it is published. For the browser checks.
import {createServer} from 'node:http';
import {existsSync, readFileSync, statSync} from 'node:fs';
import {extname, join, normalize, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {mapDir, serveMap} from './one-address.mjs';
const dist = fileURLToPath(new URL('../dist', import.meta.url));
const types = {'.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.q2': 'application/octet-stream'};
/** Where the map's three.js comes from without the network: a three@0.170 package (THREE_DIR, or the copy another package brings). */
export const threeDir = [process.env.THREE_DIR, fileURLToPath(new URL('../node_modules/stats-gl/node_modules/three', import.meta.url))].find((d) => d && existsSync(join(d, 'build/three.module.js')) && JSON.parse(readFileSync(join(d, 'package.json'), 'utf8')).version === '0.170.0');
/** TWIN_DIR is the older name of MAP_DIR. */
export const map = process.env.TWIN_DIR || mapDir();
export const mapSide = !!(map && threeDir);
const file = (root, path, spa) => { let f = normalize(join(root, decodeURIComponent(path))); if (!f.startsWith(root + sep) || !existsSync(f) || statSync(f).isDirectory()) { if (!spa || extname(path)) return null; f = join(root, 'index.html'); } return {body: readFileSync(f), contentType: types[extname(f)] ?? 'application/octet-stream'}; };
export async function serveGame(port) {
  const server = createServer((req, res) => {
    const path = new URL(req.url, 'http://x').pathname;
    if (/^\/black-mountain(\/|$)/.test(path)) { if (map ? serveMap(req, res, {dir: map}) : false) return; if (!map) { res.writeHead(200, {'content-type': 'text/html'}); res.end('<!doctype html><title>map stub</title><p>Black Mountain map (stub)</p>'); return; } }
    const hit = file(dist, path, true); if (!hit) { res.writeHead(404); res.end('Missing asset'); return; }
    res.writeHead(200, {'content-type': hit.contentType}); res.end(hit.body);
  }); await new Promise((r) => server.listen(port, r)); return {server, base: 'http://localhost:' + port, close: () => server.close()};
}
/** Fonts stay out, and the map's pinned three.js comes from disk. */
export async function routes(context) {
  await context.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, (r) => r.fulfill({status: 200, contentType: 'text/css', body: ''}));
  if (threeDir) await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', (r) => { const hit = file(threeDir, new URL(r.request().url()).pathname.replace('/npm/three@0.170.0', ''), false); return hit ? r.fulfill({status: 200, headers: {'access-control-allow-origin': '*'}, contentType: hit.contentType, body: hit.body}) : r.fulfill({status: 404, body: 'missing'}); });
}
