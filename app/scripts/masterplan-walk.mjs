// The grand walk of the masterplan in one take: the game's own walker runs from the arrival gate through the plaza, the village,
// the gardens, the lake, the campus, the studios, the orchards and the resort to the Grand Portal, along paths only. Its body,
// collision and ground are the game's; the script holds Forward and Run and turns the view, as a player would. Nothing is
// skipped: the log holds every step, and the check fails on a jump of the body, a standstill, or a district not reached.
// Usage: npm run build, then: node scripts/masterplan-walk.mjs [--film] [--rich] [--size 960x540] [--every 8] [--fps 24] [--until <district>] [--dist <folder>]
// --every 1 --fps 20 records at true speed; --until stops at a district.
// Output, never committed: test-results/masterplan/walk.json and, with --film, grand-walk.mp4 (one picture each `every` steps of .05 s).
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {existsSync, mkdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {extname, join, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const {chromium} = createRequire(import.meta.url)('playwright');

const args = process.argv.slice(2), has = (n) => args.includes('--' + n), arg = (n, or) => { const i = args.indexOf('--' + n); return i < 0 ? or : args[i + 1]; };
const app = fileURLToPath(new URL('..', import.meta.url)), dist = resolve(arg('dist', join(app, 'dist'))), out = join(app, 'test-results/masterplan'), film = has('film'), [W, H] = arg('size', film ? '960x540' : '256x144').split('x').map(Number), EVERY = Number(arg('every', 8)), FPS = Number(arg('fps', 24)), DT = .05; mkdirSync(out, {recursive: true});
const world = JSON.parse(readFileSync(join(dist, 'worlds/living-earth/world.json'), 'utf8')), m = world.masterplan,
  // --journey: the shorter walk from the gate through the village, the Signature green, the gardens and the lake into the Temple of Resonance.
  journey = has('journey'), all = journey ? ['arrival', 'plaza', 'village', 'signature', 'botanical', 'lake', 'resonance'] : m.walk, last = arg('until', all.at(-1)), walk = all.slice(0, all.indexOf(last) + 1), tag = (journey ? '-journey' : '') + (has('until') ? '-to-' + last : ''); assert.ok(walk.length, 'no such stop: ' + last);
const code = await build({stdin: {contents: "export {Net} from './src/worlds/living-earth/masterplan/route'", resolveDir: app, loader: 'ts'}, bundle: true, format: 'esm', write: false}), {Net} = await import('data:text/javascript;base64,' + Buffer.from(code.outputFiles[0].text).toString('base64'));
const net = new Net(world), t = world.temple, home = world.buildings.concat(world.estates ?? []).find((b) => b.model === 'estate-lemuria-signature-estate'), stops = walk.map((id) => id === 'signature' ? {id, name: 'Lemuria Signature Estate', at: {x: home.x + Math.sin(home.yaw) * 40, z: home.z + Math.cos(home.yaw) * 40}} : id === 'resonance' ? {id, name: t.name, at: {x: t.x, z: t.z + t.d / 2 + 3}} : m.districts.find((d) => d.id === id)), road = world.ways.paths.find((p) => p.id === 'arrival-road').points, start = {x: road[0], z: road[1]}, points = [start], marks = [];
{ let at = start; for (const d of stops) { const leg = net.walk(at, d.at); assert.ok(leg, 'no path to ' + d.name); for (const q of leg.points) if (Math.hypot(q.x - points.at(-1).x, q.z - points.at(-1).z) > .6) points.push(q); marks.push({id: d.id, name: d.name, i: points.length - 1}); at = d.at; }
  // Through the south doors of the temple, to the middle of the hall.
  if (walk.at(-1) === 'resonance') { for (let z = t.d / 2 + 1; z > 3; z -= 1.5) points.push({x: t.x, z: t.z + z}); marks.at(-1).i = points.length - 1; } }
const metres = points.reduce((s, q, i) => i ? s + Math.hypot(q.x - points[i - 1].x, q.z - points[i - 1].z) : 0, 0);
const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm'};
const server = createServer((q, r) => { let f = resolve(join(dist, decodeURIComponent(new URL(q.url, 'http://x').pathname))); if (f !== dist && !f.startsWith(dist + sep)) { r.writeHead(403); return r.end(); } if (!existsSync(f) || statSync(f).isDirectory()) f = join(dist, 'index.html'); r.writeHead(200, {'content-type': types[extname(f)] ?? 'application/octet-stream'}); r.end(readFileSync(f)); });
await new Promise((k) => server.listen(0, '127.0.0.1', k)); const site = 'http://localhost:' + server.address().port, from = Date.now();
const browser = await chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}), errors = [], log = [], reached = []; let failed = null, tape = null, frames = 0;
try {
  const c = await browser.newContext({viewport: {width: W, height: H}, deviceScaleFactor: 1}); await c.route(/^https:\/\//, (r) => r.abort());
  const save = {version: 1, tale: {intro: true}, /* the story's prologue, seen before; it would hold the walker still */ comfort: {detail: has('rich') ? 'rich' : 'light', reduced: false, guide: false}, learned: ['look', 'move', 'talk']};
  await c.addInitScript((v) => { localStorage.setItem('lemuria:living-earth:v1:guest', v); window.__earthClimate = {hour: 9.5, season: 'spring', rain: 0, cloud: .25, wind: .3, life: .8}; }, JSON.stringify(save));
  const p = await c.newPage(); let flying = 0; p.on('request', () => flying++); for (const e of ['requestfinished', 'requestfailed']) p.on(e, () => flying--); p.on('pageerror', (e) => errors.push(e.message));
  const calm = async () => { const until = Date.now() + 8000; while (flying > 0 && Date.now() < until) await new Promise((r) => setTimeout(r, 4)); };
  await p.goto(site + '/worlds/living-earth?film=1'); await p.addStyleTag({content: '.earth{position:fixed!important;inset:0!important;z-index:9999}.earth>:not(.earth-view){display:none!important}'});
  await p.waitForFunction(() => window.__livingEarthFilm, null, {timeout: 120000}); await p.waitForFunction((w) => document.querySelector('.earth canvas')?.clientWidth === w, W);
  const yaw = (a, b) => Math.atan2(a.x - b.x, a.z - b.z); await p.evaluate(async ([a, y, near]) => { const f = window.__livingEarthFilm; f.place(a.x, a.z, y); await f.run(.1, 4); await f.settle(near); }, [start, yaw(start, points[3]), has('rich') ? 600 : 200]); await calm(); await p.evaluate((near) => window.__livingEarthFilm.settle(near), has('rich') ? 600 : 200);
  if (film) { tape = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '21', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', join(out, `grand-walk${tag}.mp4`)], {stdio: ['pipe', 'inherit', 'inherit']}); }
  let i = 1, turn = yaw(start, points[1]), me = await p.evaluate(() => window.__livingEarthFilm.me()), still = 0, walked = 0, steps = 0;
  while (i < points.length) {
    // Look a few metres ahead along the path, and turn no faster than a hand on a mouse.
    while (i < points.length && Math.hypot(points[i].x - me.x, points[i].z - me.z) < 1.5) { for (const k of marks) if (k.i === i) { reached.push({id: k.id, name: k.name, seconds: +(steps * DT).toFixed(1), metres: Math.round(walked)}); console.log(`ok   ${k.name} after ${Math.round(walked)} m`); } i++; }
    if (i >= points.length) break; const want = yaw(me, points[i]), off = Math.atan2(Math.sin(want - turn), Math.cos(want - turn)); turn += Math.max(-.2, Math.min(.2, off));
    const draw = film && steps % EVERY === 0, r = await p.evaluate(async ([y, run, dt, draw]) => { const f = window.__livingEarthFilm; f.aim(y, -.06); f.hold(run ? ['forward', 'sprint'] : ['forward']); let url = null; if (draw) url = await f.frame(dt, 'image/jpeg', .9); else await f.run(dt, 1); return {me: f.me(), url}; }, [turn, Math.abs(off) < .5, DT, draw]);
    if (r.url) { if (!tape.stdin.write(Buffer.from(r.url.slice(r.url.indexOf(',') + 1), 'base64'))) await new Promise((k) => tape.stdin.once('drain', k)); frames++; }
    if (steps % 10 === 0) await calm(); const d = Math.hypot(r.me.x - me.x, r.me.z - me.z); walked += d; steps++; log.push([+r.me.x.toFixed(2), +r.me.y.toFixed(2), +r.me.z.toFixed(2)]);
    if (d > .8) throw Error(`the body jumped ${d.toFixed(1)} m at ${me.x.toFixed(1)}, ${me.z.toFixed(1)}`); still = d < .03 ? still + 1 : 0; me = r.me;
    if (still > 80) throw Error(`stands still at ${me.x.toFixed(1)}, ${me.z.toFixed(1)} on the way to ${points[i].x.toFixed(1)}, ${points[i].z.toFixed(1)}`); if (steps > metres / 2 / DT) throw Error('ran out of time');
  }
  assert.deepEqual(reached.map((r) => r.id), walk); assert.deepEqual(errors, []);
} catch (e) { failed = e.message.split('\n')[0]; } finally { if (tape) { tape.stdin.end(); await new Promise((k) => tape.on('close', k)); } await browser.close(); server.close(); }
writeFileSync(join(out, `walk${tag}.json`), JSON.stringify({route: Math.round(metres), steps: log.length, step: DT, seconds: log.length * DT, frames, speed: film ? EVERY * DT * FPS : null, reached, failed, errors, body: log}));
console.log(JSON.stringify({route: Math.round(metres), walked: log.length, gameSeconds: Math.round(log.length * DT), frames, took: Math.round((Date.now() - from) / 1000), failed, errors})); if (failed) process.exitCode = 1;
