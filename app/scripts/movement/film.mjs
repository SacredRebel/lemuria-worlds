// Films a character while keys or a thumb move them, one exact frame at a time, and writes down where the feet really are.
// The page's clock is driven by its own frames, so 60 frames a second is 60 here too, however slowly this machine draws.
//   node scripts/movement/film.mjs <name> </path or https://…>   →  test-results/movement/<name>.jpg (strip) and <name>.json (read.py)
//   MAP=<black-mountain-spatial> serves the map at /twin/ with the moves of this build
//   FPS=60  SIZE=640x400  EVERY=6 (one picture in so many frames)  OLD=1 (the walkers of before)  THUMB=1 (390x664, touch)  PLAY=walk|short|jump|thumb|park
import {createServer} from 'node:http';
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {extname, join, normalize, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
const [,, name, where] = process.argv, env = process.env, out = env.OUT || 'test-results/movement', fps = +(env.FPS || 60), thumb = !!env.THUMB, [w, h] = (env.SIZE || (thumb ? '390x664' : '640x400')).split('x').map(Number), every = +(env.EVERY || 6);
mkdirSync(out, {recursive: true}); const say = (...a) => console.log('LAB', name, ...a);
let url = where, server;
if (where.startsWith('/')) {
  const dist = env.DIST || fileURLToPath(new URL('../../dist', import.meta.url)), types = {'.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.wasm': 'application/wasm'};
  server = createServer((q, r) => { r.setHeader('access-control-allow-origin', '*'); let path = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = normalize(join(dist, path)); if (env.MAP && !path.startsWith('/assets/moves/')) { const g = normalize(join(env.MAP, path)); if (g.startsWith(normalize(env.MAP)) && existsSync(g)) { r.writeHead(200, {'content-type': types[extname(statSync(g).isDirectory() ? '.html' : g)] ?? 'application/octet-stream'}); r.end(readFileSync(statSync(g).isDirectory() ? join(g, 'index.html') : g)); return; } r.writeHead(404); r.end(); return; } if (f.startsWith(dist + sep) && existsSync(f) && statSync(f).isDirectory() && existsSync(join(f, 'index.html')) && path !== '/') f = join(f, 'index.html');
    if (!f.startsWith(dist + sep) || !existsSync(f) || statSync(f).isDirectory()) { if (extname(path)) { r.writeHead(404); r.end(); return; } f = join(dist, 'index.html'); } r.writeHead(200, {'content-type': types[extname(f)] ?? 'application/octet-stream'}); r.end(readFileSync(f)); });
  await new Promise((k) => server.listen(0, k)); url = 'http://localhost:' + server.address().port + where; if (env.MAP) url += (url.includes('?') ? '&' : '?') + 'moves=http://localhost:' + server.address().port;
}
if (env.OLD) url += (url.includes('?') ? '&' : '?') + 'walker=old';
const b = await chromium.launch({executablePath: env.CHROMIUM_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}), c = await b.newContext({viewport: {width: w, height: h}, ...(thumb ? {hasTouch: true, isMobile: true} : {})}), p = await c.newPage(), W = (ms) => p.waitForTimeout(ms), errs = new Set(), missing = new Set();
p.on('pageerror', (e) => errs.add(e.message.slice(0, 200))); p.on('console', (m) => { if (m.type() === 'warning' && /move|movement/i.test(m.text())) errs.add('warn ' + m.text().slice(0, 160)); }); p.on('response', (r) => { if (r.status() >= 400 && /moves\//.test(r.url())) missing.add(r.url().split('/').slice(-1)[0]); });
const limit = setTimeout(async () => { say('TIME OVER'); await p.screenshot({path: `${out}/${name}-over.jpg`, type: 'jpeg', quality: 60, timeout: 8000}).catch(() => {}); await b.close(); process.exit(1); }, +(env.LIMIT || 1500) * 1000);
await c.route(/^https:\/\/fonts\./, (r) => r.fulfill({status: 200, contentType: 'text/css', body: ''}));
await p.addInitScript((fps) => {
  if (!localStorage.getItem('lemuria-look-v1') && /course|moves/.test(location.search)) localStorage.setItem('lemuria-look-v1', 'wren');
  // The clock: free until __mv.hold, then only as many frames as asked for.
  const raf = window.requestAnimationFrame.bind(window), real = performance.now.bind(performance); let t = real(), list = [], left = -1, wake = null, id = 0; const gone = new Set(); performance.now = () => t;
  window.requestAnimationFrame = (f) => { list.push([++id, f]); return id; }; window.cancelAnimationFrame = (i) => gone.add(i);
  const beat = () => { raf(beat); if (left === 0) { if (wake) { const k = wake; wake = null; k(); } return; } t += 1000 / fps; const now = list; list = []; for (const [i, f] of now) if (!gone.delete(i)) try { f(t); } catch (e) { setTimeout(() => { throw e; }); } M.tick(); if (left > 0) left--; }; raf(beat);
  const S = window.__sc = [], T = window.__THREE_DEVTOOLS__ = new EventTarget(); T.addEventListener('observe', (e) => { const o = e.detail; if (o && o.isScene) S.push(new WeakRef(o)); });
  const M = window.__mv = {rows: [], marks: [], on: false, rigs: [], hold() { left = 0; }, go() { left = -1; }, step: (n) => new Promise((k) => { left = n; wake = k; }), now: () => t};
  M.scan = () => { const L = [], seen = new Set(); for (const r of S) { const s = r.deref(); if (!s) continue; s.traverse((o) => { if (!o.isSkinnedMesh || !o.skeleton || seen.has(o.skeleton.bones[0])) return; seen.add(o.skeleton.bones[0]); const f = (re) => o.skeleton.bones.find((q) => re.test(q.name)), l = f(/left.?toe|toe.*(_l|\.l|left)|l.?toe0$/i) || f(/left.?foot|foot.*(_l|\.l|left)$/i), R = f(/right.?toe|toe.*(_r|\.r|right)|r.?toe0$/i) || f(/right.?foot|foot.*(_r|\.r|right)$/i), hp = f(/hips|pelvis/i) || o.skeleton.bones[0], k = f(/^.*head$/i); if (l && R && hp) L.push({l, r: R, h: hp, k, o}); }); } M.rigs = L; return L.length; };
  const P = (o) => { const e = o.matrixWorld.elements; return [e[12], e[13], e[14]]; };
  M.tick = () => { if (!M.on) return; const row = [t]; for (const g of M.rigs) row.push([...P(g.l), ...P(g.r), ...P(g.h), ...(g.k ? P(g.k) : [0, 0, 0]), (() => { let v = true, o = g.o; while (o) { if (!o.visible) v = false; o = o.parent; } return v ? 1 : 0; })()]); M.rows.push(row); };
}, fps);
const click = async (re, ms = 2500) => p.getByRole('button', {name: re}).first().click({timeout: ms}).then(() => true, () => false);
const course = /[?&]course/.test(url), shots = []; let n = 0;
try {
  const T0 = Date.now(); await p.goto(url, {waitUntil: 'commit', timeout: 120000});
  if (course) { await p.waitForFunction(() => window.__course?.ready(), null, {timeout: 240000}); await p.addStyleTag({content: '[data-testid=movement-course]{position:fixed!important;inset:0;height:100dvh!important;z-index:9999;border-radius:0!important}[data-testid=movement-course]>*:not(:first-child){display:none!important}'}); if (env.PLAY !== 'park') await p.evaluate(() => __course.put(1.6, 11, Math.PI)); }
  else if (/infinite-dream/.test(url)) { await p.waitForFunction(() => { const d = document.querySelector('[data-page=infinite-dream]')?.dream; return d && d.place && !d.busy && d.ui.startB.disabled === false; }, null, {timeout: 240000}); await W(1200); await p.locator('[data-page=infinite-dream]').getByRole('button', {name: 'Begin', exact: true}).first().click(); }
  else if (/lyra/.test(url)) { await p.waitForFunction(() => [...document.querySelectorAll('.lyra')].some((e) => e.lyra && e.lyra.S.mode !== 'title'), null, {timeout: 240000}); await W(1200); await click(/Skip/); }
  else { const T = Date.now(); while (Date.now() - T < 240000) { await W(1500); const k = await p.evaluate(() => __mv.scan()).catch(() => 0); if (k && Date.now() - T > 15000) break; await click(/^(skip|enter|walk|step inside|start walking|explore on foot|begin|continue|start)/i, 300); }
    for (const r of [/skip/i, /start walking|walk (here|in|on)|explore on foot|enter on foot/i, /^not now|^later|^close$/i]) await click(r, 400);
    if (/living-earth/.test(url)) { const o = p.getByRole('option', {name: 'Skip the prologue'}); await o.click({timeout: 60000}).catch(() => {}); }
    await p.evaluate(() => { const t = window.__twin; if (t && t.rig?.mode !== 'third') { t.startWalk?.(t.walkPos?.x ?? 5000, t.walkPos?.y ?? 2400, 0); } }).catch(() => {}); }
  await W(2500); for (let k = 0; k < 4 && !course; k++) { const ok = await p.getByText(/^skip/i).first().click({timeout: 1500}).then(() => true, () => false); if (ok) await W(1500); else break; }
  if (env.TURN) await p.evaluate((a) => { const t = window.__twin; if (t) { const [x, y, o] = a.split(',').map(Number); t.startWalk(t.walkPos.x + x, t.walkPos.y + y, o); } }, env.TURN);
  if (!course) await p.evaluate(() => window.__lemuriaMenu?.show?.('hud')).catch(() => {}); if (env.PUT) await p.evaluate(env.PUT);
  await W(+(env.SETTLE || 4000)); if (!thumb && !course) await p.mouse.click(w / 2, h * .45).catch(() => {}); await W(700);
  say('bodies', await p.evaluate(() => __mv.scan()), 'ready after', Math.round((Date.now() - T0) / 1000) + ' s');
  await p.evaluate(() => __mv.hold()); await p.evaluate(() => { __mv.on = true; });
  const shoot = async () => { const f = `${out}/${name}-${String(n).padStart(4, '0')}.jpg`; await p.screenshot({path: f, type: 'jpeg', quality: 72, timeout: 60000, animations: 'allow'}).then(() => shots.push(f), () => {}); };
  const F = async (s) => { for (let k = Math.round(s * fps); k > 0;) { const q = Math.min(k, every - n % every); await p.evaluate((q) => __mv.step(q), q); n += q; k -= q; if (n % every === 0) await shoot(); } };
  const mark = (m) => p.evaluate((m) => { __mv.marks.push([__mv.now(), m]); }, m);
  const key = (k, on) => course && !env.KEYS ? p.evaluate(([k, on]) => { const i = __course.input; if (k === 'w') i.z = on ? -1 : 0; if (k === 's') i.z = on ? 1 : 0; if (k === 'd') i.x = on ? 1 : 0; if (k === 'a') i.x = on ? -1 : 0; if (k === 'Shift') i.run = on; if (k === 'Full') i.full = on; if (k === 'Space' && on) i.jump = true; }, [k, on]) : on ? p.keyboard.down(k) : p.keyboard.up(k);
  const D = async (k, m) => { await mark(m); await key(k, true); }, U = async (k, m) => { if (m) await mark(m); await key(k, false); };
  // A thumb: the stick's middle, then so far out.
  const cdp = await c.newCDPSession(p), stick = {x: +(env.STICK || '86,560').split(',')[0], y: +(env.STICK || '86,560').split(',')[1]}, touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type === 'touchEnd' ? [] : [{x, y, id: 1}]});
  const push = async (x, y, m) => { await mark(m); await touch('touchStart', stick.x, stick.y); await touch('touchMove', stick.x + x * .5, stick.y + y * .5); await touch('touchMove', stick.x + x, stick.y + y); }, let_ = async (m) => { await mark(m); await touch('touchEnd'); };
  const plays = {
    async walk() { await F(.9); await D('w', 'walk'); await F(2.4); await U('w', 'walkstop'); await F(1.3); await key('Shift', true); await D('w', 'run'); await F(2.2); await D('d', 'runturn'); await F(1); await U('w', 'side'); await F(.8); await U('d', 'runstop'); await key('Shift', false); await F(1.4); await D('s', 'back'); await F(1.3); await U('s', 'backstop'); await F(1); await D('w', 'walk2'); await F(.9); await D('Space', 'jump'); await F(.1); await key('Space', false); await F(1.2); await U('w', 'end'); await F(.7); },
    async short() { await F(.4); await D('w', 'walk'); await F(1.6); await U('w', 'walkstop'); await F(1); await key('Shift', true); await D('w', 'run'); await F(1.4); await U('w', 'runturn'); await key('Shift', false); await mark('side'); await mark('runstop'); await F(1.2); await D('s', 'back'); await F(1.4); await U('s', 'backstop'); await F(.8); await mark('walk2'); await D('Space', 'jump'); await F(.1); await key('Space', false); await F(1.2); await mark('end'); await F(.3); },
    async thumb() { await F(.6); await push(0, -26, 'walk'); await F(1.8); await let_('walkstop'); await F(1); await push(0, -60, 'run'); await F(1.8); await mark('runturn'); await touch('touchMove', stick.x + 45, stick.y - 40); await F(1); await mark('side'); await let_('runstop'); await F(1.4); await push(0, 60, 'back'); await F(1.4); await let_('backstop'); await F(.8); await mark('walk2'); const j = p.getByRole('button', {name: /jump/i}).first(); await mark('jump'); await j.tap({timeout: 4000, force: true}).catch((e) => say('no jump button', e.message.split('\n')[0])); await F(1.3); await mark('end'); await F(.4); },
    /** The climbing park, one thing after the other, seen from the side. SPOTS=Crate,Ladder picks some. */
    async park() {
      const N = {z: -1, x: 0}, S = {z: 1, x: 0}, W_ = {x: -1, z: 0}, E = {x: 1, z: 0};
      const list = {Crate: [2, 1, {...N, full: true, hold: true}], 'Low wall': [2.2, 1, {...N, full: true, hold: true}], Gap: [1.6, 1, {...S, run: true}, [[.42, 'jump']]], 'Chest-high wall': [3.4, 1, N, [[1.3, 'action']]], 'High wall': [4.6, 1, N, [[1, 'action']], [[1.02, {x: 0, z: 0}]], [[2.6, 'action']]], 'Two ledges': [7.4, 1, N, [[1.3, 'action'], [2.6, 'action'], [4, 'action'], [5.4, 'action']], [[1.6, {x: 0, z: 0}]]], Ladder: [7.2, 1, N, [[.9, 'action']]], 'Climbing wall': [6, -.9, W_, [[1.1, 'action']], [[3, {x: 0, z: 1}], [4.4, {x: -1, z: 0}]]], Pole: [4, 1, E, [[.7, 'action']]],
        Rope: [6.5, 1, {...N, full: true}, [[.7, 'action'], [5.6, 'jump']], [[2.2, S], [3.2, N], [4.4, S]]], Beam: [4, 1, S], Slide: [4.6, 1, W_, [[.9, 'action']]], 'Wall run': [2.6, 2.6, {...N, run: true}, [[.9, 'action']]], Roll: [2.8, 1, {...N, full: true}], Dive: [6, 1, S, [[.5, 'action']]], Glide: [5, 1, {...S, run: true}, [[.35, 'jump'], [.95, 'action']]], 'Gentle slope': [4, 1, N], 'Steep slope': [3.4, 1, N], Stairs: [3, 1, N], 'Narrow door': [2.2, 1, N]};
      for (const [spot, [secs, side, first, taps = [], turns = [], more = []]] of Object.entries(list)) { if (env.SPOTS && !env.SPOTS.split(',').includes(spot)) continue;
        await p.evaluate(([spot, side]) => { const b = [...document.querySelectorAll('[aria-label="Go to a part of the course"] button')].find((q) => q.textContent === spot); const i = __course.input; Object.assign(i, {x: 0, z: 0, full: false, run: false, hold: false, action: false}); b.click(); i.yaw += side; i.pitch = .16; }, [spot, side]); await F(.7); await mark(spot); say('film', spot, 'from picture', shots.length);
        const set = (o) => p.evaluate((o) => Object.assign(__course.input, o), o), at = [...taps, ...more].map(([t, k]) => [t, {[k]: true}]).concat(turns).sort((a, b) => a[0] - b[0]); await set(first); let t = 0; for (const [when, what] of at) { await F(when - t); t = when; await set(what); } await F(secs - t);
        const r = await p.evaluate(() => ({w: __course.walk(), did: __course.showing(), cost: __course.cost()})); say(spot, 'ends at', r.w.x.toFixed(1), r.w.y.toFixed(2), r.w.z.toFixed(1), r.w.mode, r.did, 'body ' + r.cost.toFixed(2) + ' ms a frame'); }
    },
  };
  if (env.SCRIPT) { const step = {F, D, U, key, mark, push, let_, p, say}; await new (Object.getPrototypeOf(async () => {}).constructor)(...Object.keys(step), env.SCRIPT)(...Object.values(step)); } else await plays[env.PLAY || (thumb ? 'thumb' : 'walk')]();
  const R = await p.evaluate(() => { __mv.on = false; return {rows: __mv.rows, marks: __mv.marks, names: __mv.rigs.map((g) => g.o.name + '/' + g.l.name)}; }); writeFileSync(`${out}/${name}.json`, JSON.stringify(R)); say('frames', R.rows.length, 'pictures', shots.length);
} catch (e) { say('STOPPED', e.message.split('\n')[0].slice(0, 300)); await p.evaluate(() => __mv.go()).catch(() => {}); await p.screenshot({path: `${out}/${name}-stop.jpg`, type: 'jpeg', quality: 70, timeout: 20000}).catch(() => {}); }
say('errors', [...errs].slice(0, 6).join(' | ') || 'none', missing.size ? 'missing moves ' + [...missing].join(' ') : ''); clearTimeout(limit); await b.close(); server?.close();
if (shots.length) { execFileSync('python3', [fileURLToPath(new URL('./strip.py', import.meta.url)), `${out}/${name}.jpg`, env.CROP || '', env.COLS || '16', env.CELL || '', ...shots]); if (!env.KEEP) for (const f of shots) rmSync(f); }
process.exit(0);
