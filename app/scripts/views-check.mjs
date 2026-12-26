// The camera where walker-check does not look: going into a house faces into the room, something behind the player never pushes the
// camera into the head, and C goes round every view.
//   npm run build && node scripts/views-check.mjs [house|pillar|round]      DIST, OUT as in the other checks
import {createServer} from 'node:http';
import {existsSync, mkdirSync, readFileSync, statSync} from 'node:fs';
import {extname, join, normalize, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import * as ui from './menu-kit.mjs';

const app = fileURLToPath(new URL('..', import.meta.url)), dist = normalize(process.env.DIST ?? join(app, 'dist')), out = process.env.OUT ?? join(app, 'test-results/views'); mkdirSync(out, {recursive: true});
const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary'};
const server = createServer((q, r) => { const path = decodeURIComponent(new URL(q.url, 'http://x').pathname); let f = normalize(join(dist, path)); if (!f.startsWith(dist + sep) || !existsSync(f) || statSync(f).isDirectory()) { if (extname(path)) { r.writeHead(404); r.end(); return; } f = join(dist, 'index.html'); } r.writeHead(200, {'content-type': types[extname(f)] ?? 'application/octet-stream'}); r.end(readFileSync(f)); });
await new Promise((k) => server.listen(0, k)); const base = 'http://localhost:' + server.address().port;
/** three.js tells its developer tools about every renderer: the camera and the scene of the newest picture can be read from there. */
const watch = () => { localStorage.setItem('lemuria-look-v1', 'feminine'); window.__THREE_DEVTOOLS__ = new EventTarget(); window.__THREE_DEVTOOLS__.addEventListener('observe', ({detail: r}) => { if (!r.isWebGLRenderer && !r.domElement) return; const draw = r.render; r.render = function (scene, camera) { if (camera.isPerspectiveCamera && !r.getRenderTarget?.() && r.domElement.clientWidth > 600) window.__eye = {scene, camera, canvas: r.domElement}; return draw.call(this, scene, camera); }; }); };
/** Metres from the camera to the nearest drawn surface straight ahead, glass too. The player's own body is not counted. */
const AHEAD = () => {
  const {scene, camera} = window.__eye, m = camera.matrixWorld.elements, o = [m[12], m[13], m[14]], d = [-m[8], 0, -m[10]], l = Math.hypot(d[0], d[2]); d[0] /= l; d[2] /= l; let near = 99;
  scene.traverse((n) => { if (!n.isMesh || n.isSkinnedMesh || !n.visible || !n.geometry?.attributes.position) return; const e = n.matrixWorld.elements, p = n.geometry.attributes.position, ix = n.geometry.index, c = ix ? ix.count : p.count;
    const at = (k) => { const i = ix ? ix.getX(k) : k, x = p.getX(i), y = p.getY(i), z = p.getZ(i); return [e[0] * x + e[4] * y + e[8] * z + e[12] - o[0], e[1] * x + e[5] * y + e[9] * z + e[13] - o[1], e[2] * x + e[6] * y + e[10] * z + e[14] - o[2]]; };
    for (let k = 0; k + 2 < c; k += 3) { const a = at(k), b = at(k + 1), q = at(k + 2), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [q[0] - a[0], q[1] - a[1], q[2] - a[2]], h = [d[1] * v[2] - d[2] * v[1], d[2] * v[0] - d[0] * v[2], d[0] * v[1] - d[1] * v[0]], det = u[0] * h[0] + u[1] * h[1] + u[2] * h[2]; if (Math.abs(det) < 1e-9) continue;
      const s = -(a[0] * h[0] + a[1] * h[1] + a[2] * h[2]) / det; if (s < 0 || s > 1) continue; const w = [-(a[1] * u[2] - a[2] * u[1]), -(a[2] * u[0] - a[0] * u[2]), -(a[0] * u[1] - a[1] * u[0])], t2 = (d[0] * w[0] + d[1] * w[1] + d[2] * w[2]) / det; if (t2 < 0 || s + t2 > 1) continue; const t = (v[0] * w[0] + v[1] * w[1] + v[2] * w[2]) / det; if (t > .05 && t < near) near = t; } });
  return near;
};
const b = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}), faults = [], say = (t) => console.log(t);
const open = async (path) => { const c = await b.newContext({viewport: {width: 1366, height: 768}, serviceWorkers: 'block'}), p = await c.newPage(); p.on('pageerror', (e) => faults.push(path + ': ' + e.message)); await p.route(/^https:\/\//, (r) => r.abort()); await p.addInitScript(watch); await p.goto(base + path); await ui.ready(p); if (path.endsWith('living-earth')) { await p.waitForFunction(() => window.__livingEarth?.arrived, null, {timeout: 240000}); await p.getByRole('option', {name: 'Skip the prologue'}).click({timeout: 60000}).catch(() => {}); } await ui.walking(p).catch(() => ui.walk(p)); await p.waitForFunction(() => window.__eye, null, {timeout: 90000}); await p.waitForTimeout(2500); return p; };
const parts = {
  async house() {
    for (const house of ['oak-court', 'stone-tower']) {
      const p = await open('/worlds/residences?residence=' + house); await p.waitForFunction(() => window.__lemuriaResidence?.ready, null, {timeout: 90000}); await p.waitForTimeout(1500);
      for (let k = 0; k < 4; k++) {
        await ui.offered(p, /Go in|Next room|way out/, 90000); if (/way out/.test(await p.locator('.nm-menu .prompt').innerText())) break; await p.keyboard.press('e'); await p.waitForFunction(() => window.__lemuriaResidence.guiding, null, {timeout: 20000}); await p.waitForFunction(() => !window.__lemuriaResidence.guiding, null, {timeout: 110000}); await p.waitForTimeout(700);
        await p.keyboard.press('w', {delay: 200});
        // The view glides from above the room down to the eyes: it is measured when it has landed and stands still, however slow the machine is.
        await p.evaluate(() => { window.__rest = [0, 0, 0, 0]; }); await p.waitForFunction(() => { const c = window.__eye.camera.matrixWorld.elements, [x, y, z, n] = window.__rest, still = Math.hypot(c[12] - x, c[13] - y, c[14] - z) < .01 && c[13] - window.__lemuriaResidence.y < 2.2; window.__rest = [c[12], c[13], c[14], still ? n + 1 : 0]; return window.__rest[3] >= 4; }, null, {timeout: 60000, polling: 250}); const r = await p.evaluate(() => ({room: window.__lemuriaResidence.room, inside: window.__lemuriaResidence.inside})), m = await p.evaluate(AHEAD);
        say(`${house}, ${r.room}: ${m.toFixed(1)} m open ahead`); await p.screenshot({path: join(out, `house-${house}-${k}.png`)}); if (r.inside && m < 3) faults.push(`${house}, ${r.room}: the view stands ${m.toFixed(1)} m before a wall or a window`);
      }
      await p.context().close();
    }
  },
  async pillar() {
    const p = await open('/sanctuary'), gap = () => p.evaluate(() => { const {camera, scene} = window.__eye, m = camera.matrixWorld.elements; let head = null; scene.traverse((n) => { if (n.isBone && /head$/i.test(n.name)) head ??= n; }); const h = head.matrixWorld.elements; return Math.hypot(m[12] - h[12], m[13] - h[13], m[14] - h[14]); });
    say(`Sanctuary, at the start: camera ${(await gap()).toFixed(2)} m from the head`);
    for (const key of ['d', 'w', 'a', 's', 'd']) { await p.keyboard.down(key); let least = 99; for (let i = 0; i < 12; i++) { await p.waitForTimeout(210); least = Math.min(least, await gap()); } await p.keyboard.up(key); await p.waitForTimeout(900); const now = await gap(); say(`Sanctuary, ${key} for 2.5 s: nearest ${least.toFixed(2)} m, at rest ${now.toFixed(2)} m`); await p.screenshot({path: join(out, `pillar-${key}.png`)}); if (Math.min(least, now) < 1.2) faults.push(`Sanctuary, ${key}: the camera is ${Math.min(least, now).toFixed(2)} m from the head`); }
    await p.context().close();
  },
  async round() {
    for (const path of ['/sanctuary', '/worlds?world=living-gardens', '/worlds/living-earth', '/worlds/skysea']) {
      const p = await open(path), views = () => p.evaluate(() => [...window.__lemuriaMenu.root.querySelectorAll('.views [data-look]:not(.cb)')].map((e) => [e.textContent.trim(), e.getAttribute('aria-pressed')])), n = (await views()).length, seen = [];
      const now = async () => (await views()).find((v) => v[1] === 'true')?.[0] ?? 'none';
      // the sign follows with the next picture, and this computer may draw less than one a second
      for (let i = 0, was = await now(); i <= n; i++) { await p.keyboard.press('c'); await p.waitForTimeout(300); for (let k = 0; k < 40 && await now() === was; k++) await p.waitForTimeout(200); seen.push(was = await now()); }
      say(`${path}: C goes ${seen.join(' > ')}`); if (new Set(seen.slice(0, n)).size !== n || seen[n] !== seen[0]) faults.push(`${path}: C does not go round (${seen.join(' > ')})`); await p.context().close();
    }
  },
};
for (const name of Object.keys(parts).filter((k) => process.argv.length < 3 || process.argv.includes(k))) await parts[name]().catch((e) => faults.push(name + ' stopped: ' + String(e.message).slice(0, 300)));
await b.close(); server.close();
if (faults.length) { say(faults.map((f) => '  ' + f).join('\n')); process.exitCode = 1; } else say('The camera keeps its place.');
