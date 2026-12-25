// Pictures and short clips of Living Earth's nature: dawn, day, sunset, night, rain arriving, the farm, the biomes. Shot in
// the real built game, one exact step of its own clock at a time, from docs/film/nature-shots.json. Nothing else is used.
// Usage: npm run build, then: node scripts/nature-film.mjs [--size 1280x720] [--fps 12] [--jobs 3] [--only dawn,rain]
//   [--stills] (one frame in the middle of each shot, no clips)  [--light] (the phone picture)  [--dist <folder>]  [--out <folder>]
// Output, never committed: test-results/media/nature/<shot>.jpg, <shot>.mp4, nature.mp4, contact.jpg, manifest.json
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {extname, join, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const {chromium} = createRequire(import.meta.url)('playwright'); // resolved like the other checks, or from the machine's own copy

const args = process.argv.slice(2), has = (n) => args.includes('--' + n), arg = (n, or) => { const i = args.indexOf('--' + n); return i < 0 ? or : args[i + 1]; };
const app = fileURLToPath(new URL('..', import.meta.url)), dist = resolve(arg('dist', join(app, 'dist'))), stills = has('stills'), light = has('light');
const [W, H] = arg('size', '1280x720').split('x').map(Number), FPS = Number(arg('fps', 12)), JOBS = Number(arg('jobs', 3)), only = arg('only', '').split(',').filter(Boolean);
const profile = arg('profile', '');
const film = JSON.parse(readFileSync(arg('shots', join(app, '../docs/film/nature-shots.json')), 'utf8')), worldFile = join(dist, 'worlds/living-earth/world.json');
if (!existsSync(worldFile)) throw Error('Build the app first: npm run assets && npm run build');
const world = JSON.parse(readFileSync(worldFile, 'utf8')), out = resolve(arg('out', join(app, 'test-results/media/nature'))); mkdirSync(out, {recursive: true});
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm'};
const server = createServer((q, r) => {
  const f0 = resolve(join(dist, decodeURIComponent(new URL(q.url, 'http://x').pathname))); if (f0 !== dist && !f0.startsWith(dist + sep)) { r.writeHead(403); return r.end(); }
  const f = !existsSync(f0) || statSync(f0).isDirectory() ? join(dist, 'index.html') : f0; r.writeHead(200, {'content-type': TYPES[extname(f)] ?? 'application/octet-stream'}); r.end(readFileSync(f));
});
await new Promise((k) => server.listen(0, '127.0.0.1', k)); const site = 'http://localhost:' + server.address().port;
/** Where a shot is measured from: the world, an area, a ground, or a regenerative plot. */
const origin = (on) => { if (!on || on === 'world') return {x: 0, z: 0}; const p = world.grounds[on] ?? world.areas.find((a) => a.id === on) ?? (world.farm ?? []).find((a) => a.id === on) ?? (on === 'pond' ? world.waters[0].bank : null); if (!p) throw Error('No such place: ' + on); return p; };
const mix = (keys, t) => { const k = Math.max(0, keys.findLastIndex((q) => q.at <= t)), a = keys[k], b = keys[k + 1]; if (!b) return a; const u = (t - a.at) / (b.at - a.at), o = {...a}; for (const n of Object.keys(b)) if (typeof b[n] === 'number' && typeof a[n] === 'number') o[n] = a[n] + (b[n] - a[n]) * u; return o; };

async function shoot(s) {
  const from = Date.now(), dir = join(out, 'frames', s.id); rmSync(dir, {recursive: true, force: true}); mkdirSync(dir, {recursive: true});
  const browser = await chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}), errors = [];
  try {
    const context = await browser.newContext({viewport: {width: W, height: H}, deviceScaleFactor: 1}); await context.route(/^https:\/\//, (r) => r.abort());
    const save = {version: 1, comfort: {detail: light ? 'light' : 'rich', reduced: false, guide: false}, learned: ['look', 'move', 'talk'], ...(s.save ?? film.save ?? {})};
    await context.addInitScript(([v, c]) => { localStorage.setItem('lemuria:living-earth:v1:guest', v); window.__earthClimate = c; }, [JSON.stringify(save), mix(s.sky, 0)]);
    const page = await context.newPage(); let flying = 0; page.on('request', () => flying++); for (const e of ['requestfinished', 'requestfailed']) page.on(e, () => flying--); page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && /shader|webgl|THREE/i.test(m.text())) errors.push(m.text().slice(0, 400)); });
    const calm = async () => { const until = Date.now() + 15000; while (flying > 0 && Date.now() < until) await new Promise((r) => setTimeout(r, 5)); };
    await page.goto(site + '/worlds/living-earth?film=1' + (profile ? '&profile=' + profile : '')); await page.addStyleTag({content: '.earth{position:fixed!important;inset:0!important;z-index:9999}.earth[data-cinema]::before,.earth[data-cinema]::after{display:none!important}.earth>:not(.earth-view){display:none!important}'});
    const go = page.getByRole('button', {name: /^(Start|Continue|Resume) Game$/, includeHidden: true}); await go.waitFor({state: 'attached', timeout: 90000}); await go.evaluate((b) => b.click()); await page.waitForFunction(() => window.__livingEarthFilm, null, {timeout: 60000});
    const run = (f, a) => page.evaluate(f, a), o = origin(s.on), seconds = s.seconds ?? 5, keys = s.keys.map((k) => ({...k, fov: k.fov ?? 50, hour: k.hour ?? mix(s.sky, k.at).hour, eye: {x: o.x + k.eye[0], z: o.z + k.eye[2], y: k.eye[1]}, look: {x: o.x + k.look[0], z: o.z + k.look[2], y: k.look[1]}}));
    const load = async () => { const hs = await run((ks) => ks.map((k) => [window.__livingEarthFilm.height(k.eye.x, k.eye.z), window.__livingEarthFilm.height(k.look.x, k.look.z)]), keys);
      const shot = {format: 'lemuria.living-earth.shot.v1', name: s.id, keys: keys.map((k, i) => ({...k, eye: {...k.eye, y: k.eye.y + hs[i][0]}, look: {...k.look, y: k.look.y + hs[i][1]}}))};
      if (!await run((j) => window.__livingEarthFilm.shot(j), JSON.stringify(shot))) throw Error(s.id + ': the game refused this shot'); await run((q) => window.__livingEarthFilm.seek(q), 0); await run((r) => window.__livingEarthFilm.settle(r), light ? 200 : 600); await calm(); };
    // Nothing is looked at while the land arrives, so it is drawn small until then.
    await page.setViewportSize({width: 256, height: 144}); await load(); await load(); if (stills) { await run((c) => { window.__earthClimate = c; }, mix(s.sky, seconds * (s.still ?? .5))); await run((q) => window.__livingEarthFilm.seek(q), seconds * (s.still ?? .5)); await run(() => window.__livingEarthFilm.step(.1, 40)); }
    await page.setViewportSize({width: W, height: H}); await page.waitForFunction((w) => document.querySelector('.earth canvas')?.clientWidth === w, W); await run(() => window.__livingEarthFilm.step(.04, 2)); const ready = Date.now(), times = stills ? [seconds * (s.still ?? .5)] : Array.from({length: Math.round(seconds * FPS)}, (_, i) => i / FPS);
    for (const [i, t] of times.entries()) {
      await run(([q, c]) => { window.__earthClimate = c; window.__livingEarthFilm.seek(q); }, [t, mix(s.sky, t)]);
      const url = await run((d) => window.__livingEarthFilm.frame(d, 'image/jpeg', .93), 1 / FPS); writeFileSync(join(dir, String(i).padStart(5, '0') + '.jpg'), Buffer.from(url.slice(url.indexOf(',') + 1), 'base64')); await calm();
    }
    const seen = await run(() => ({wildlife: window.__earthWildlife?.count ?? {}, nature: window.__earthNature?.() ?? null}));
    return {id: s.id, frames: times.length, load: +((ready - from) / 1000).toFixed(1), perFrame: +((Date.now() - ready) / 1000 / times.length).toFixed(2), errors: [...new Set(errors)].slice(0, 4), ...seen};
  } finally { await browser.close(); }
}
const ff = (...a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a], {stdio: ['ignore', 'inherit', 'inherit']}), shots = film.shots.filter((s) => !only.length || only.includes(s.id)), done = [];
try {
  let next = 0; await Promise.all(Array.from({length: Math.min(JOBS, shots.length)}, async () => { while (next < shots.length) { const i = next++; try { done[i] = await shoot(shots[i]); console.log(JSON.stringify(done[i])); } catch (e) { done[i] = {id: shots[i].id, failed: String(e.message).slice(0, 400)}; console.log(JSON.stringify(done[i])); process.exitCode = 1; } } }));
  const good = shots.filter((_, i) => !done[i].failed), dir = (s) => join(out, 'frames', s.id);
  for (const s of good) { const n = done[shots.indexOf(s)].frames, mid = String(Math.floor(n * (s.still ?? .5))).padStart(5, '0'); writeFileSync(join(out, s.id + '.jpg'), readFileSync(join(dir(s), (n === 1 ? '00000' : mid) + '.jpg'))); if (n > 1) ff('-framerate', String(FPS), '-i', join(dir(s), '%05d.jpg'), '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', join(out, s.id + '.mp4')); }
  if (good.length > 1) { const cols = Math.min(3, good.length); ff(...good.flatMap((s) => ['-i', join(out, s.id + '.jpg')]), '-filter_complex', good.map((_, i) => `[${i}]scale=640:360:force_original_aspect_ratio=decrease,pad=640:360[a${i}]`).join(';') + ';' + good.map((_, i) => `[a${i}]`).join('') + `xstack=inputs=${good.length}:fill=black:layout=` + good.map((_, i) => `${(i % cols) * 640}_${Math.floor(i / cols) * 360}`).join('|'), '-frames:v', '1', join(out, 'contact.jpg')); }
  if (!stills && good.length > 1) { const list = join(out, 'list.txt'); writeFileSync(list, good.map((s) => `file '${s.id}.mp4'`).join('\n')); ff('-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', join(out, 'nature.mp4')); rmSync(list); }
  writeFileSync(join(out, 'manifest.json'), JSON.stringify({standing: film.standing, size: W + 'x' + H, fps: FPS, picture: light ? 'light' : 'rich', renderer: 'SwiftShader (no graphics card)', build: createHash('sha256').update(readFileSync(join(dist, 'index.html'))).digest('hex').slice(0, 12), shots: done.map((d, i) => ({...d, caption: shots[i].caption}))}, null, 1));
} finally { server.close(); }
