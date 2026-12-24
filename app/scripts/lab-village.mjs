// Browser acceptance for Lemuria Worlds: serves the built app, loads every world at 390 px and
// desktop, checks the avatar model loads, and proves two travelers see each other in a room.
// Usage (after `npm run assets && npm run build`): node scripts/browser-check.mjs
// LEMURIA_BASE_URL=https://worlds.lemuria.life runs the same acceptance against a deployment
// (no local server). Every asset check then goes over HTTP to that deployment.
import {createServer} from 'node:http';
import {existsSync, mkdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {extname, join, normalize} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as ui from './menu-kit.mjs';

const app = fileURLToPath(new URL('..', import.meta.url));
const dist = join(app, 'dist'), out = join(app, 'test-results/browser');
mkdirSync(out, {recursive: true});
const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.png': 'image/png', '.txt': 'text/plain'};
const remote = process.env.LEMURIA_BASE_URL?.replace(/\/+$/, '');
const base = remote || 'http://localhost:4173';
const server = remote ? null : createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  let file = normalize(join(dist, decodeURIComponent(url.pathname)));
  if (!file.startsWith(dist + '/') || !existsSync(file) || statSync(file).isDirectory()) {
    if (extname(url.pathname)) { res.writeHead(404); res.end('Missing asset'); return; }
    file = join(dist, 'index.html');
  }
  res.writeHead(200, {'content-type': types[extname(file)] ?? 'application/octet-stream'});
  res.end(readFileSync(file));
}).listen(4173);

const results = {base, pages: [], multiplayer: null, avatar: null, errors: []};
const browser = await chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
// Name, address, and where the game menu stands there: 'hud' is a world or a page that fills the screen, the menu closed.
const routes = [['home', '/', 'circle'], ['sanctuary', '/sanctuary', 'hud'], ['seven-worlds', '/worlds', 'hud'], ['avatar', '/avatar', 'character/look'], ['portal', '/portal', 'circle'], ['regenerate', '/regenerate', 'journey/learn'], ['black-mountain', '/worlds/black-mountain', 'hud'], ['future-earth', '/worlds/future-earth', 'hud'], ['builder', '/builder', 'hud'], ['activities', '/activities', 'journey/learn'], ['build-future-earth', '/build-future-earth', 'hud']];
if (process.env.LEMURIA_PR_FEATURES !== 'skip') routes.push(['community', '/community', 'journey/people']);
// A server somewhere else that is busy for a moment is not a fault of the game, which goes on without that picture.
const busyElsewhere = (url, status) => /^https?:/.test(url) && !url.startsWith(base) && (status === 429 || status >= 500);
const ignorable = (t) => /GPU stall due to ReadPixels/i.test(t);
// Playground has not shipped `community_events` yet (docs/BLOCKERS.md): the page says so in words. Remove this line once it exists.
const pendingBackend = (url, status = 404) => status === 404 && /\/rest\/v1\/rpc\/community_events(?:\?|$)/.test(url);
const worlds = JSON.parse(readFileSync(join(app, 'src/worlds/seven-worlds/data/seven-worlds.v1.json'), 'utf8')).worlds;
const clips = ['Idle','Walk','Run','Wave','HeartGreeting','Meditation','Dance','Sit','Speak','Gesture','Listen','Smile','Blink'];
const avatarNames = ['feminine','masculine'];
// Download each human GLB exactly as the browser would and reject anything that is not a valid
// binary glTF 2.0 human (an SPA fallback returns index.html with status 200).
async function validateAvatar(id) {
  const url = base + '/assets/avatars/lemurian-linen-' + id + '.glb';
  const response = await fetch(url, {cache: 'no-store'});
  assert.equal(response.status, 200, url + ' status');
  const type = response.headers.get('content-type') ?? '';
  assert.ok(!/text\/html/i.test(type), url + ' returned HTML (' + type + '), not a GLB');
  const bytes = Buffer.from(await response.arrayBuffer());
  assert.ok(bytes.length > 20 && !/^\s*</.test(bytes.subarray(0, 64).toString('latin1')), url + ' body is HTML, not a GLB');
  assert.equal(bytes.readUInt32LE(0), 0x46546c67, url + ' missing glTF magic'); assert.equal(bytes.readUInt32LE(4), 2); assert.equal(bytes.readUInt32LE(8), bytes.length);
  assert.equal(bytes.readUInt32LE(16), 0x4e4f534a);
  const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString());
  assert.deepEqual(gltf.animations.map(a => a.name).sort(), [...clips].sort());
  assert.ok(gltf.skins?.some(s => s.joints.length === 80), id + ' missing human rig');
  for (const clip of gltf.animations) assert.ok(clip.channels.length && clip.samplers.length, clip.name);
  return {id, url, contentType: type, clips: gltf.animations.map(a => a.name), bytes: bytes.length};
}
// The canvas of the world one stands in. The menu has canvases of its own (its dust, its small round map, the player's
// figure), so a check always names the one it means.
const SCENE = '.nm-scene canvas', STUDIO = '[data-testid="avatar-stage"] canvas', FIGURE = '.nm-hero canvas';
async function observeClip(page, model, clip, which = SCENE) {
  await page.waitForFunction(({model,clip,which}) => {
    const c = document.querySelector(which);
    return c?.dataset.renderedAvatar === model && c.dataset.renderedClip === clip &&
      Number(c.dataset.renderedClipTime) > 0 && c.dataset.renderedPoseChanged === 'true';
  }, {model,clip,which}, {timeout: 30000});
}
const escaped = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** A click by the page itself, for a button that the mouse's screen does not show (the walking arrows are for thumbs). */
const press = locator => locator.evaluate(e => e.click());
/** Back on the land with the world awake: the menu is closed and no longer holds the world's input. */
async function land(page) {
  await ui.walk(page);
  await page.waitForFunction(() => !document.documentElement.classList.contains('menu-open') && !document.querySelector('[data-world-input="paused"]'), null, {timeout: 30000});
}
/** A world has opened: the menu stands, closed, the world has handed it its goal and its rows, and it listens. */
async function arrived(page) {
  await ui.ready(page); await ui.walking(page, ui.WAIT);
  await page.waitForFunction(() => { const g = window.__lemuriaMenu.root.querySelector('.goal'); return g && !g.hidden && g.textContent.trim(); }, null, {timeout: ui.WAIT});
  await land(page);
}
/** Opens a row as soon as the place has handed it to the menu. */
const row = (page, part, tab, id) => page.waitForFunction(([p, t, i]) => { const m = window.__lemuriaMenu; m.show(p, t, i); return m.chosen === i; }, [part, tab, id], {timeout: 30000, polling: 300});
/** The one button of the hand: waits until it offers this, then presses it. */
async function hand(page, words, timeout = 30000) { await ui.offered(page, words, timeout); await ui.use(page); }
/** The step of the journey at the top left. */
async function waitQuest(page, text) {
  await page.waitForFunction(t => { const m = window.__lemuriaMenu, g = m?.part === 'hud' && m.root.querySelector('.goal'); return g && !g.hidden && g.textContent.includes(t); }, text, {timeout: 30000})
    .catch(async () => { throw Error('Expected quest "' + text + '", saw "' + (await ui.goal(page).catch(() => 'none')) + '"'); });
}
/** The body on the screen has come to rest: three frames and half a second at one spot. The menu stops a walk where the body
 * stands, not where it was going, so a check waits for this before it opens the menu after walking. */
const rested = page => page.evaluate(which => new Promise((done, fail) => {
  const began = performance.now(); let spot = '', since = began, frame = '', seen = 0;
  const look = () => {
    const d = document.querySelector(which)?.dataset ?? {}, now = performance.now(), here = d.renderedX + ' ' + d.renderedZ;
    if (here !== spot) { spot = here; since = now; seen = 0; } else if (d.renderedAt !== frame) seen++;
    frame = d.renderedAt;
    if (frame && seen >= 3 && now - since > 500) done(); else if (now - began > 150000) fail(Error('The character did not come to rest, last seen at ' + spot)); else setTimeout(look, 50);
  };
  look();
}), SCENE);
async function observeAvatar(page, model, timeout = 150000, which = SCENE) {
  const canvas = page.locator(which);
  // Sanctuary mounts only after its manifest resolves; navigation alone is not render readiness.
  await canvas.first().waitFor({state: 'visible', timeout: 150000});
  assert.equal(await canvas.count(), 1, `${page.url()} must render exactly one avatar canvas`);
  await page.waitForFunction(([model, which]) => document.querySelector(which)?.dataset.renderedAvatar === model, [model, which], {timeout}).catch(async e => {
    const observed = await page.evaluate(which => ({model: document.querySelector(which)?.dataset.renderedAvatar ?? null, canvasCount: document.querySelectorAll(which).length, arrivalFailed: document.body.innerText.includes('Your character could not arrive'), arrivalPending: document.body.innerText.includes('Your character is arriving')}), which).catch(() => null);
    throw Error(`Expected avatar ${model}; observed ${JSON.stringify(observed)}; ${e.message}`);
  });
  assert.equal(await canvas.count(), 1, `${page.url()} must retain exactly one rendered avatar canvas`);
  return canvas;
}
/** One of the Seven Worlds stands and can be walked: its ground has loaded. */
async function galleryWorld(page, world, timeout = 90000) {
  await ui.ready(page);
  await page.waitForFunction(title => document.querySelector('.gallery-world')?.getAttribute('aria-label') === title && document.querySelector('.gallery-pad'), world.title, {timeout});
  await land(page);
}
/** Its page in the menu: what loaded, the map with its directions, the station, the headset and the gathering. */
async function galleryPage(page, world) {
  const about = await ui.open(page, 'map', 'study', 'gallery-page');
  await about.getByLabel('World render status').filter({hasText: 'World geometry loaded · ' + world.title}).waitFor({timeout: 30000});
  return about;
}
// Explicitly select the legacy linen fixture for linen-specific parity and gameplay checks.
async function seedLinenLook(context) {
  await context.addInitScript(origin => {
    if (location.origin === origin && localStorage.getItem('lemuria-look-v1') === null)
      localStorage.setItem('lemuria-look-v1','feminine');
  },base);
}
// The Community Circle: a page of the menu under Journey, Neighbours. Its room stays joined while the menu is closed.
const social = page => page.getByRole('complementary', {name: 'World social controls'});
const openCircle = page => ui.open(page, 'journey', 'people', 'circle');
let arrival; // where the Sanctuary's explorers start: the body on the screen is measured from there
/** The body on the screen has come to rest at this spot of the circle: opening the menu keeps the explorer where the body is. */
async function standsInCircle(page, x, z) {
  arrival ??= (await (await fetch(base + '/worlds/lemurian-sanctuary/manifest.json')).json()).spawn;
  await page.waitForFunction(([which, x, z]) => { const d = document.querySelector(which)?.dataset; return d && Math.abs(Number(d.renderedX) - x) < .04 && Math.abs(Number(d.renderedZ) - z) < .04; }, [SCENE, x - arrival.x, z + 8 - arrival.z], {timeout: 150000})
    .catch(async () => { throw Error('Not at ' + x + ', ' + z + ' in the circle: ' + JSON.stringify(await page.evaluate(which => ({...document.querySelector(which)?.dataset}), SCENE).catch(() => null))); });
  await rested(page);
}
/** From the arrival into the circle and into its local room; the menu stays open on the circle's page. */
async function joinCircle(page, click) {
  await arrived(page);
  await observeAvatar(page, 'lemurian-linen-feminine.glb');
  await openCircle(page);
  await click(page, ui.page(page).getByRole('button', {name: 'Meet travelers at the Community Circle'}));
  await land(page);
  await standsInCircle(page, 0, 0);
  await openCircle(page);
  await click(page, social(page).getByRole('button', {name: 'Join local social preview'}));
}
async function waitChecked(locator, label) {
  const input = await locator.elementHandle();
  await locator.page().waitForFunction(el => el.checked, input, {timeout: 30000})
    .catch(() => { throw Error(label + ' was not shown as selected'); });
}
/** Sideways in pixels: the window, a page that scrolls inside the game screen, and the menu's reading panel. */
const sideways = page => page.evaluate(() => Math.max(document.documentElement.scrollWidth - innerWidth, ...[...document.querySelectorAll('.nm-page'), window.__lemuriaMenu?.root.querySelector('.read')].filter(e => e?.getClientRects().length).map(e => e.scrollWidth - e.clientWidth)));
async function checkOverflow(page, label) {
  const over = await sideways(page);
  assert.ok(over <= 2, label + ' horizontal overflow of ' + over + ' px');
}


// WebGL context loss: every context the page creates is observed. R3F disposes an unmounted
// Canvas by calling forceContextLoss() after its element has left the document (route change,
// world portal); that is intentional renderer disposal. A loss while the canvas is still in the
// document is a genuine rendering failure. three.js logs "Context Lost." for both, so that one
// log line is only accepted when an observed detached disposal accounts for it.
const THREE_CONTEXT_LOST = 'THREE.WebGLRenderer: Context Lost.';
const contextLoss = new WeakMap();
results.rendererDisposals = [];
function watchWebGLContexts() {
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    const ctx = getContext.call(this, type, ...rest);
    if (ctx && /webgl/i.test(String(type)) && !this.__lemuriaContextWatch) {
      this.__lemuriaContextWatch = true;
      this.addEventListener('webglcontextlost', () => {
        window.__lemuriaContextLost?.({attached: this.isConnected, path: location.pathname + location.search});
      });
    }
    return ctx;
  };
}
// Frame and geometry probe, independent of the app: counts WebGL draw calls and triangles per frame,
// frame intervals, and bytes uploaded to buffers and textures. Works on any deployment, so the same
// probe measures production (before) and the pull request build (after) on the same runner.
function watchFrameStats() {
  const s = {calls: 0, tris: 0, frames: [], perFrame: [], bufferBytes: 0, textureBytes: 0};
  window.__lemuriaPerf = s;
  const count = (mode, n, instances = 1) => { s.calls++; if (mode === 4) s.tris += n / 3 * instances; else if (mode === 5 || mode === 6) s.tris += Math.max(0, n - 2) * instances; };
  for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    if (!C) continue;
    const P = C.prototype;
    const de = P.drawElements; P.drawElements = function (m, c, t, o) { count(m, c); return de.call(this, m, c, t, o); };
    const da = P.drawArrays; P.drawArrays = function (m, f, c) { count(m, c); return da.call(this, m, f, c); };
    if (P.drawElementsInstanced) { const f = P.drawElementsInstanced; P.drawElementsInstanced = function (m, c, t, o, i) { count(m, c, i); return f.call(this, m, c, t, o, i); }; }
    if (P.drawArraysInstanced) { const f = P.drawArraysInstanced; P.drawArraysInstanced = function (m, a, c, i) { count(m, c, i); return f.call(this, m, a, c, i); }; }
    const bd = P.bufferData; P.bufferData = function (t, d) { s.bufferBytes += typeof d === 'number' ? d : d?.byteLength ?? 0; return bd.apply(this, arguments); };
    const ti = P.texImage2D; P.texImage2D = function (...a) { const src = a[a.length - 1]; const w = a.length >= 9 ? a[3] : src?.width, h = a.length >= 9 ? a[4] : src?.height; if (w && h) s.textureBytes += w * h * 4; return ti.apply(this, a); };
  }
  let last = 0;
  const tick = t => { if (last) { s.frames.push(t - last); s.perFrame.push([s.calls, s.tris]); } last = t; s.calls = 0; s.tris = 0; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
async function measure(page, ms, rendered = false) {
  await page.evaluate(() => { const s = window.__lemuriaPerf; s.frames.length = 0; s.perFrame.length = 0; });
  if (rendered) {
    // A Node timer can expire before the software renderer has processed input. Sample
    // completed animation intervals instead, excluding the first (partly pre-input) interval.
    // Match the Sanctuary's stall policy: >2.5 s advances only 100 ms of simulation.
    // The deadline is independent of distance; a stationary or slow walker must still fail.
    await page.waitForFunction(duration => {
      const f = window.__lemuriaPerf.frames;
      return f.length >= 2 && f.slice(1).reduce((total, dt) => total + (dt > 2500 ? 100 : dt), 0) >= duration;
    }, ms, {timeout: 20000});
  } else {
    await page.waitForTimeout(ms); // wall-clock performance probe, not an interaction readiness check
  }
  return page.evaluate(() => {
    const s = window.__lemuriaPerf, f = [...s.frames].sort((a, b) => a - b), at = (a, p) => a.length ? a[Math.min(a.length - 1, Math.floor(p * a.length))] : null;
    const calls = s.perFrame.map(v => v[0]).sort((a, b) => a - b), tris = s.perFrame.map(v => v[1]).sort((a, b) => a - b);
    const round = (v, d = 2) => v === null ? null : Number(v.toFixed(d));
    return {frames: f.length, frameMsMedian: round(at(f, .5)), frameMsP95: round(at(f, .95)), drawCallsPerFrame: at(calls, .5), trianglesPerFrame: Math.round(at(tris, .5) ?? 0),
      uploadedBufferMB: round(s.bufferBytes / 1048576), uploadedTextureMB: round(s.textureBytes / 1048576), jsHeapMB: performance.memory ? round(performance.memory.usedJSHeapSize / 1048576, 1) : null};
  });
}
// Reconcile three's loss logs with observed disposals before a page is closed.
function settleContextLoss(page) {
  const state = contextLoss.get(page);
  if (state && state.logs > state.intentional) state.errors.push(`${state.label} unobserved WebGL context loss (${state.logs} logged, ${state.intentional} intentional disposals)`);
}

async function open(context, path, label, errors) {
  const page = await context.newPage();
  // A full software-rendered 3D page can take longer than the default 30 s to photograph on a shared runner.
  const photograph = page.screenshot.bind(page);
  page.screenshot = (options = {}) => photograph({timeout: 90000, ...options});
  const loss = {label, errors, logs: 0, intentional: 0};
  contextLoss.set(page, loss);
  await page.exposeFunction('__lemuriaContextLost', ({attached, path: at}) => {
    if (attached) errors.push(`${label} genuine WebGL context loss on a rendered canvas at ${at}`);
    else { loss.intentional++; results.rendererDisposals.push({label, path: at}); }
  });
  await page.addInitScript(watchWebGLContexts);
  await page.addInitScript(watchFrameStats);
  page.on('pageerror', (e) => errors.push(label + ' pageerror: ' + e.message));
  // A page that is left while a model is still being unpacked breaks off its pictures. Only that is no fault: a picture that
  // breaks off with nobody leaving within five seconds of it still is.
  let left = 0; const broken = [];
  page.on('framenavigated', (f) => { if (f === page.mainFrame()) { left = Date.now(); for (const b of broken) if (left - b.at < 5000) clearTimeout(b.timer); } });
  page.on('console', (m) => {
    if (m.text() === THREE_CONTEXT_LOST) { loss.logs++; return; }
    if (/Couldn't load texture blob:/.test(m.text())) { const at = Date.now(), text = m.text(); if (at - left > 5000) broken.push({at, timer: setTimeout(() => errors.push(label + ' console: ' + text.slice(0, 300)), 5000)}); return; }
    if ((m.type() === 'error' || /shader error|shader compilation|context lost/i.test(m.text())) && !ignorable(m.text()) && !(/status of 404/.test(m.text()) && pendingBackend(m.location().url)) && !busyElsewhere(m.location()?.url ?? '', +(/status of (\d+)/.exec(m.text())?.[1] ?? 0))) errors.push(label + ' console: ' + m.text().slice(0, 300));
  });
  page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('/favicon.ico') && !pendingBackend(r.url(), r.status()) && !busyElsewhere(r.url(), r.status())) errors.push(label + ' HTTP ' + r.status() + ' ' + new URL(r.url()).pathname); if (/\.glb(?:\?|$)/i.test(r.url()) && !/model\/gltf-binary|application\/octet-stream/i.test(r.headers()['content-type'] ?? '')) errors.push(label + ' invalid GLB response'); });
  page.on('requestfailed', (r) => { if (!/ERR_ABORTED/.test(r.failure()?.errorText ?? '')) errors.push(label + ' request failed: ' + new URL(r.url()).pathname); });
  await page.goto(base + path, {waitUntil: 'networkidle', timeout: 150000});
  return page;
}

try {
  // Village gameplay in the Sanctuary at desktop and 390 px: frame/geometry probe (idle and walking),
  // keyboard walk and run, the thumb's walking stick, the guided stewardship quest through Cedar Lane,
  // Market Square, Craft Quarter and the Community Orchard with its interactions, seating and gestures.
  // On pull request runs against production, production predates the change set, so only the probe runs.
  const villageFeatures = process.env.LEMURIA_PR_FEATURES !== 'skip';
  results.performance = []; results.village = [];
  const tasks = ['Collect a seed', 'Pick up compost', 'Borrow a watering can', 'Prepare the soil', 'Plant the seed', 'Water the seed'];
  for (const [tag, viewport, mobile] of [['desktop', {width: 1280, height: 800}, false], ['mobile-390', {width: 390, height: 844}, true]]) {
    const context = await browser.newContext({viewport, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile});
    await seedLinenLook(context);
    const errors = [], label = tag + ' village';
    const page = await open(context, '/sanctuary', label, errors);
    const record = {tag, errors};
    try {
      await arrived(page);
      const canvas = await observeAvatar(page, 'lemurian-linen-feminine.glb');
      const pos = () => canvas.evaluate(el => ({x: Number(el.dataset.renderedX), z: Number(el.dataset.renderedZ), clip: el.dataset.renderedClip, t: Number(el.dataset.renderedAt)}));
      // Reported, not asserted: gait speed between two rendered frames using their own timestamps (renderedAt).
      const speed = (a, b) => (a && b && b.t > a.t ? Number((dist(a, b) / ((b.t - a.t) / 1000)).toFixed(2)) : null);
      const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
      // Under software rendering (frames up to ~1 s) the first frame after a release can land after "Standing" is
      // read: wait three real animation frames, then until the rendered position is still for three checks in a row.
      const frames = (n) => page.evaluate(n => new Promise(done => { let k = 0; const tick = () => (++k >= n ? done() : requestAnimationFrame(tick)); requestAnimationFrame(tick); }), n);
      const settled = async () => { await frames(3); let a = await pos(), still = 0; for (let i = 0; i < 80 && still < 3; i++) { await page.waitForTimeout(300); const b = await pos(); still = dist(a, b) < 1e-3 ? still + 1 : 0; a = b; } return a; };
      // How fast the explorer goes while a key is held: metres over the pictures' own times, the best of any two in a row
      // (two, so a late clock evens out; the best, because the first pictures still speed up and the last may meet a wall).
      const pace = () => page.evaluate(([which, n]) => new Promise(done => {
        const seen = [], end = performance.now() + 25000, look = () => {
          const d = document.querySelector(which).dataset, q = {x: Number(d.renderedX), z: Number(d.renderedZ), t: Number(d.renderedAt)};
          if (seen.at(-1)?.t !== q.t) seen.push(q);
          if (seen.length > n || performance.now() > end) done(Math.max(0, ...seen.slice(2).map((q, i) => Math.hypot(q.x - seen[i].x, q.z - seen[i].z) / Math.max(.001, (q.t - seen[i].t) / 1000)))); else requestAnimationFrame(look);
        }; look();
      }), [SCENE, 5]);
      await page.bringToFront();
      const clipIs = (clip, timeout) => page.waitForFunction(([which, clip]) => document.querySelector(which)?.dataset.renderedClip === clip, [SCENE, clip], {timeout});
      await page.waitForFunction(which => {
        const d = document.querySelector(which)?.dataset;
        return d?.renderedX !== undefined && d?.renderedZ !== undefined &&
          Number.isFinite(Number(d.renderedX)) && Number.isFinite(Number(d.renderedZ)) && d.renderedClip === 'Idle';
      }, SCENE, {timeout: 30000});
      results.performance.push({tag, phase: 'idle', ...await measure(page, 3000)});
      await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
      const before = await pos();
      let walking, afterWalk, walkPace, runPace;
      await page.keyboard.down('w');
      try {
        walking = await measure(page, 1500, true);
        afterWalk = await pos();
        walkPace = await pace();
      } finally {
        await page.keyboard.up('w');
      }
      results.performance.push({tag, phase: 'walking', ...walking});
      record.keyboardWalk = {meters: Number(dist(before, afterWalk).toFixed(2)), metersPerSecond: speed(before, afterWalk)};
      // Deployed main before this change is frame-coupled under software rendering (PR production runs, where
      // villageFeatures is off), so there it must only move; the frame-rate independent locomotion must walk > 1 m.
      assert.ok(record.keyboardWalk.meters > (villageFeatures ? 1 : .2), tag + ' keyboard walking did not move the explorer');
      if (villageFeatures) {
        const gait = page.getByTestId('explorer-gait');
        await gait.filter({hasText: 'Standing'}).waitFor({timeout: 20000});
        const runStart = await settled();
        let runEnd;
        await page.keyboard.down('Shift');
        try {
          await page.keyboard.down('w');
          await gait.filter({hasText: 'Running'}).waitFor({timeout: 20000});
          await clipIs('Run', 5000);
          await measure(page, 1200, true);
          runEnd = await pos();
          runPace = await pace();
        } finally {
          await page.keyboard.up('w'); await page.keyboard.up('Shift');
        }
        await gait.filter({hasText: 'Standing'}).waitFor({timeout: 20000});
        record.run = {meters: Number(dist(runStart, runEnd).toFixed(2)), metersPerSecond: speed(runStart, runEnd), clip: 'Run'};
        record.pace = {walking: Number(walkPace.toFixed(2)), running: Number(runPace.toFixed(2))};
        assert.ok(runPace > walkPace * 1.3, tag + ' running must be faster than walking: ' + JSON.stringify(record.pace));
        // On a phone the walking stick, held with a real pointer: it keeps walking while it is held and stops when let go.
        if (mobile) {
          const box = await page.getByRole('group', {name: 'Move stick'}).boundingBox();
          const holdStart = await settled();
          await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down();
          try {
            await page.mouse.move(box.x + box.width / 2, box.y + box.height - 4);
            await page.waitForFunction(([which, from]) => { const d = document.querySelector(which).dataset; return Math.hypot(Number(d.renderedX) - from.x, Number(d.renderedZ) - from.z) > 1.2; }, [SCENE, holdStart], {timeout: 20000})
              .catch(() => { throw Error(tag + ' holding the walking stick did not keep walking'); });
          } finally { await page.mouse.up(); }
          await gait.filter({hasText: 'Standing'}).waitFor({timeout: 20000});
          record.stick = {holdMeters: Number(dist(holdStart, await settled()).toFixed(2))};
        }
        // Guided stewardship quest: "Guide me there" walks to each district, the hand opens its page, then its interaction.
        record.quest = [];
        const next = () => page.evaluate(() => { const g = window.__lemuriaMenu.root.querySelector('.goal'); return {place: g.querySelector('h3').textContent, line: g.querySelector('p').textContent}; });
        for (const [i, task] of tasks.entries()) {
          await waitQuest(page, 'Next in the village');
          const {place, line} = await next();
          const start = await pos(), t = Date.now();
          if (!/ [01] m$/.test(line)) await press(ui.extra(page, 'Guide me there'));
          await page.waitForFunction(place => { const g = window.__lemuriaMenu.root.querySelector('.goal'); return g.querySelector('h3').textContent === place && / [01] m$/.test(g.querySelector('p').textContent); }, place, {timeout: 150000})
            .catch(async () => { throw Error('The guide did not reach ' + place + ', the goal says "' + await ui.goal(page) + '"'); });
          await gait.filter({hasText: 'Standing'}).waitFor({timeout: 15000});
          const end = await pos();
          if (!record.quest.some(q => q.place === place)) await canvas.screenshot({path: join(out, tag + '-village-' + place.toLowerCase().replace(/[^a-z]+/g, '-') + '.png')});
          await hand(page, new RegExp('Look after ' + escaped(place)));
          const orchard = ui.page(page);
          // The orchard step's own status (the Village guide separately names the nearest district).
          await orchard.getByLabel('Orchard step status').filter({hasText: new RegExp('^At ' + escaped(place) + ': ready to ')}).waitFor({timeout: 30000});
          await orchard.getByRole('button', {name: task, exact: true}).click();
          await orchard.getByText(`${i + 1} / ${tasks.length} steps`).waitFor({timeout: 5000});
          record.quest.push({task, place, walkedMeters: Number(dist(start, end).toFixed(1)), seconds: Number(((Date.now() - t) / 1000).toFixed(1))});
          if (i === tasks.length - 1) { await orchard.getByText('Your orchard sapling has been planted and watered.').waitFor(); await checkOverflow(page, label + ' stewardship'); }
          await land(page);
        }
        // Rest: sit on the orchard bench, then meditate in the Sanctuary, then a gesture.
        // Map, Places lists every spot of the village; its row walks there.
        const walkTo = async place => {
          await ui.show(page, 'map', 'places');
          const spot = (await ui.rows(page)).find(r => r.name === place);
          assert.ok(spot, tag + ' Map, Places does not list ' + place);
          await ui.show(page, 'map', 'places', spot.id);
          await ui.press(page, 'Walk me there');
          await ui.walking(page);
        };
        const rest = async (place, words) => {
          await walkTo(place);
          await ui.offered(page, words, 150000).catch(async () => { throw Error('The guide did not reach ' + place + ', the goal says "' + await ui.goal(page) + '"'); });
          await gait.filter({hasText: 'Standing'}).waitFor({timeout: 15000});
          await ui.use(page);
        };
        record.restStep = 'sit';
        await rest('Orchard bench', /Sit at the orchard bench/);
        await gait.filter({hasText: 'Sitting'}).waitFor({timeout: 5000});
        await clipIs('Sit', 10000);
        await canvas.screenshot({path: join(out, tag + '-village-sitting.png')});
        record.restStep = 'meditate';
        await rest('Meditation cushion in the Sanctuary', /Meditate at a meditation cushion in the Sanctuary/);
        await clipIs('Meditation', 10000);
        await canvas.screenshot({path: join(out, tag + '-village-meditating.png')});
        record.restStep = 'wave';
        // A wave lasts 2.6 s: watch from before the click, or a slow runner starts looking after it is over.
        await page.evaluate(which => {
          window.__waved = false; const canvas = document.querySelector(which);
          const watch = new MutationObserver(() => { if (canvas.dataset.renderedClip === 'Wave') { window.__waved = true; watch.disconnect(); } });
          watch.observe(canvas, {attributes: true, attributeFilter: ['data-rendered-clip']});
        }, SCENE);
        await ui.show(page, 'character', 'moves', 'Wave');
        await ui.press(page, 'Do it on the land');
        await ui.walking(page);
        await page.waitForFunction(() => window.__waved === true, null, {timeout: 10000});
        record.rest = {sat: true, meditated: true, waved: true};
        delete record.restStep;
        await checkOverflow(page, label);
        await page.screenshot({path: join(out, tag + '-village-page.png'), fullPage: mobile});
      }
      results.village.push(record);
    } catch (e) {
      errors.push(label + ' failed: ' + (e instanceof Error ? e.message : String(e)));
      results.village.push(record);
    } finally {
      settleContextLoss(page);
      results.errors.push(...errors);
      await context.close();
    }
  }
} catch (e) {
  results.errors.push('check failed: ' + (e instanceof Error ? e.message : String(e)));
} finally {
  await browser.close();
  server?.close();
  writeFileSync(join(out, 'results.json'), JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results, null, 2));
}
const bad = results.errors.length > 0 || results.pages.some((p) => p.overflow > 2) || !results.avatar || results.avatar.playback?.length !== 26 || results.avatar.parity?.length !== 2 || !results.multiplayer || (!remote && process.env.LEMURIA_PR_FEATURES !== 'skip' && !results.voice) || results.walks?.length !== 14 || results.performance?.length !== 4 || (process.env.LEMURIA_PR_FEATURES !== 'skip' && (results.portalHud?.length !== 2 || !results.journey || results.journey.skipped || !results.journeyMobile || !(results.village?.length === 2 && results.village.every(v => v.quest?.length === 6 && v.rest?.sat && v.rest?.meditated && (v.tag === 'desktop' || v.stick) && v.run))));
process.exit(bad ? 1 : 0);
