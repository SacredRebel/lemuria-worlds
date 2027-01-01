// Films a talk of the story, one exact frame at a time, to judge mouths and feelings; counts what the faces do on the way.
// The page's clock is driven by its own frames, so a second of the film is a second of the game however slowly this machine draws.
//   (after `npm run assets && npm run build`)  node scripts/faces-film.mjs earth|city [name]   →  test-results/faces/<name>-0001.jpg … and <name>.json
//   PHONE=1 (390x844, touch)  SIZE=960x600  FPS=45 (below 42 the game takes the machine for a slow one and draws fewer pixels)  EVERY=3 (one picture in so many frames)  SAY="Who are you?|Tell me one."  QUALITY=light|full  CALM=1 (little motion)  DIST=<another build>  REST=1.5 (seconds after a line)  LOOK=1 (one picture a line)  MOST=12|6 (seconds of each line at most)  CLIP=x,y,w,h (only this part)  COST=90 (no pictures: so many frames of the first line are timed, three times)
import {createServer} from 'node:http';
import {existsSync, mkdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {extname, join, normalize, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const env = process.env, [,, world = 'earth', name = world] = process.argv, phone = !!env.PHONE, fps = +(env.FPS || 45), every = +(env.EVERY || 3), rest = +(env.REST || 1.5), clip = env.CLIP?.split(',').map(Number), [width, height] = (env.SIZE || (phone ? '390x844' : '960x600')).split('x').map(Number);
const dist = env.DIST || fileURLToPath(new URL('../dist', import.meta.url)), out = env.OUT || 'test-results/faces', types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.wasm': 'application/wasm'}; mkdirSync(out, {recursive: true});
const server = createServer((q, r) => { let f = normalize(join(dist, decodeURIComponent(new URL(q.url, 'http://x').pathname))); if (!f.startsWith(dist + sep) || !existsSync(f) || statSync(f).isDirectory()) { if (extname(f)) { r.writeHead(404); r.end(); return; } f = join(dist, 'index.html'); } r.writeHead(200, {'content-type': types[extname(f)] ?? 'application/octet-stream'}); r.end(readFileSync(f)); });
await new Promise((k) => server.listen(0, k)); const T0 = Date.now(), say = (...a) => console.log('FACES', name, Math.round((Date.now() - T0) / 1000) + ' s:', ...a);
const b = await chromium.launch({executablePath: env.CHROMIUM_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const c = await b.newContext({viewport: {width, height}, reducedMotion: env.CALM ? 'reduce' : 'no-preference', ...(phone ? {hasTouch: true, isMobile: true, deviceScaleFactor: 2} : {})}), p = await c.newPage(), errors = []; p.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
await c.route(/^https:\/\/fonts\./, (r) => r.fulfill({status: 200, contentType: 'text/css', body: ''}));
// A saved game in which the player already stands before the storyteller: the talk is the first one, as for everybody.
const code = await build({stdin: {contents: "export {encodeEarth, freshEarth} from './src/worlds/living-earth/save'", resolveDir: fileURLToPath(new URL('..', import.meta.url)), loader: 'ts'}, bundle: true, format: 'esm', write: false}), E = await import('data:text/javascript;base64,' + Buffer.from(code.outputFiles[0].text).toString('base64'));
const [px, pz] = (env.STAND || '9.3,-12.9').split(',').map(Number), fresh = E.freshEarth(), saved = E.encodeEarth({...fresh, at: new Date().toISOString(), seconds: +(env.CLOCK || fresh.seconds), where: {x: px, z: pz, yaw: Math.atan2(px - 8, pz + 14)}, tale: {...fresh.tale, intro: true}});
await p.addInitScript(([fps, quality, saved]) => {
  localStorage.setItem('lemuria:living-earth:v1:guest', saved);
  if (quality) localStorage.setItem('lemuria-shared-v1', JSON.stringify({quality}));
  const raf = window.requestAnimationFrame.bind(window), real = performance.now.bind(performance); let own = 0, t = performance.now(), list = [], left = -1, wake = null, id = 0; const gone = new Set(), scenes = []; performance.now = () => t;
  window.requestAnimationFrame = (f) => { list.push([++id, f]); return id; }; window.cancelAnimationFrame = (i) => gone.add(i);
  const beat = () => { raf(beat); if (left === 0) { if (wake) { const k = wake; wake = null; k(); } return; } t += 1000 / fps; const now = list, from = real(); list = []; see = all || left < 2; for (const [i, f] of now) if (!gone.delete(i)) try { f(t); } catch (e) { setTimeout(() => { throw e; }); } own += real() - from; if (left > 0) left--; }; raf(beat);
  (window.__THREE_DEVTOOLS__ = new EventTarget()).addEventListener('observe', (e) => { if (e.detail?.isScene) scenes.push(e.detail); });
  // Frames between two pictures are played but not drawn: a machine without a graphics card is a second faster for each.
  let see = true, all = false; const G = WebGL2RenderingContext.prototype; for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const draw = G[n]; G[n] = function (...a) { if (see) draw.apply(this, a); }; }
  // Every face that is shown: which shapes are up, and how far.
  const faces = () => { const l = []; for (const s of scenes) s.traverse((o) => { const d = o.morphTargetDictionary; if (!d || d.viseme_aa === undefined) return; for (let q = o; q; q = q.parent) if (!q.visible) return; const e = o.skeleton?.bones.find((q) => q.name === 'Head')?.matrixWorld.elements, v = {}; for (const n in d) { const x = o.morphTargetInfluences[d[n]]; if (x > .02) v[n] = +x.toFixed(2); } l.push({at: e ? [e[12], e[13], e[14]].map((x) => +x.toFixed(2)) : null, v}); }); return l; };
  window.__film = {hold() { left = 0; }, go() { left = -1; }, step: (n) => new Promise((k) => { left = n; wake = k; }), faces, now: () => t, own: () => own, real, drawAll() { all = true; }};
}, [fps, env.QUALITY || '', saved]);
const step = (n) => p.evaluate((n) => window.__film.step(n), n), until = (f, a, ms = 240000) => p.waitForFunction(f, a, {timeout: ms, polling: 200});
const end = setTimeout(async () => { say('TIME OVER'); await p.screenshot({path: `${out}/${name}-over.jpg`, type: 'jpeg', timeout: 9000}).catch(() => {}); process.exit(1); }, +(env.LIMIT || 1500) * 1000);
const offered = (re) => until((s) => { const q = window.__lemuriaMenu?.root.querySelector('.prompt'); return q && !q.hidden && new RegExp(s).test(q.textContent); }, re), use = () => p.evaluate(() => window.__lemuriaMenu.root.querySelector('.prompt').click());
await p.goto('http://localhost:' + server.address().port + (world === 'earth' ? '/worlds/living-earth' : '/sanctuary?from=living-earth'), {waitUntil: 'commit'});
if (world === 'earth') {
  await until(() => window.__livingEarth?.arrived && window.__livingEarth.kit);
} else { await until(() => document.querySelector('.city')?.dataset.ready !== undefined && window.__city?.play.life); await p.evaluate(() => { const l = window.__city.play.life, s = l.souls.get('living-earth').home; window.__city.go(s.x + Math.sin(s.yaw) * 1.7, s.z + Math.cos(s.yaw) * 1.7, s.yaw + Math.PI); }); }
await offered('Talk to'); say('ready to talk:', await p.evaluate(() => window.__lemuriaMenu.root.querySelector('.prompt').textContent.trim()));
await p.waitForTimeout(+(env.SETTLE || 2500)); await p.evaluate(() => window.__film.hold()); { const t = Date.now(); await step(4); say('four frames take', Date.now() - t, 'ms here'); }
let n = 0, shots = 0; const rows = [], lines = [], words = () => p.evaluate(() => window.__lemuriaMenu.root.querySelector('.talk p')?.innerText.trim() ?? '');
/** Lets the game go on and keeps a picture every so often, with what the nearest face does. */
const roll = async (seconds, done) => { for (let k = 0; k < seconds * fps; k += every) { await step(every); n += every; const f = await p.evaluate(() => window.__film.faces()); rows.push({t: +(n / fps).toFixed(3), line: lines.length - 1, faces: f}); if (!env.LOOK) await shoot(); if (done?.(f)) return; } };
const shoot = async () => { await p.screenshot({path: `${out}/${name}-${String(++shots).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 88, timeout: 60000, animations: 'allow', ...(clip ? {clip: {x: clip[0], y: clip[1], width: clip[2], height: clip[3]}} : {})}); };
await roll(+(env.BEFORE || .5)); await use(); const talk = async () => { await step(1); lines.push({at: n / fps, text: await words()}); say('line', lines.length); const s = Math.min(+(env.MOST?.split('|')[lines.length - 1] || env.MOST?.split('|').at(-1) || 60), Math.max(3, lines.at(-1).text.length * .085)); let quiet = 0, spoke = false; await roll(s, (f) => { const moving = f.some((q) => Object.keys(q.v).some((m) => m.startsWith('viseme'))); spoke ||= moving; quiet = moving ? 0 : quiet + every / fps; return spoke && quiet > rest; }); if (env.LOOK) await shoot(); };
if (env.COST) {
  await step(2 * fps); await p.evaluate(() => window.__film.drawAll()); const k = +env.COST, one = () => p.evaluate(async (k) => { const f = window.__film, a = f.real(), b = f.own(); await f.step(k); return [(f.real() - a) / k, (f.own() - b) / k]; }, k), l = [];
  for (let i = 0; i < 3; i++) l.push(await one()); const mid = (j) => l.map((q) => q[j]).sort((a, b) => a - b)[1].toFixed(1); say('a frame while somebody talks close by:', mid(0), 'ms in all, of these', mid(1), 'ms the game itself;', 'faces moving:', (await p.evaluate(() => window.__film.faces())).filter((f) => Object.keys(f.v).length).length, l.map((q) => q.map((v) => v.toFixed(1)).join('/')).join(' ')); await b.close(); process.exit(0);
}
await talk(); for (const answer of (env.SAY || '').split('|').filter(Boolean)) { const ok = await p.evaluate((a) => { const q = [...window.__lemuriaMenu.root.querySelectorAll('.talk [role=option]')].find((q) => q.textContent.includes(a)); q?.click(); return !!q; }, answer); if (!ok) { say('no such answer:', answer); break; } await talk(); }
for (const [i, l] of lines.entries()) { const r = rows.filter((q) => q.line === i), mouth = r.filter((q) => q.faces.some((f) => Object.keys(f.v).some((m) => m.startsWith('viseme')))); say(`“${l.text.slice(0, 60)}…”`, 'mouth from', mouth[0] ? (mouth[0].t - l.at).toFixed(1) : '-', 'to', mouth.at(-1) ? (mouth.at(-1).t - l.at).toFixed(1) : '-', 'of', r.length ? (r.at(-1).t - l.at).toFixed(1) + ' s' : '-', 'shapes', [...new Set(r.flatMap((q) => q.faces.flatMap((f) => Object.keys(f.v))))].filter((m) => !m.startsWith('viseme') && !/Blink|LookDown/.test(m)).join(' ')); }
writeFileSync(`${out}/${name}.json`, JSON.stringify({world, phone, fps, every, lines, rows})); say('pictures', shots, 'errors', errors.join(' | ') || 'none'); clearTimeout(end); await b.close(); server.close(); process.exit(errors.length ? 1 : 0);
