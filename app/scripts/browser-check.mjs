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

/** PARTS=bodies,pages,hud,journey,avatar,village,rooms,gallery,voice: only these, to try a repair. The run that counts sets nothing and plays everything. */
const only = process.env.PARTS?.split(','), part = (name) => !only || only.includes(name);
const results = {base, pages: [], multiplayer: null, avatar: null, errors: []};
/** A click or a picture waits until the page stands still over two pictures; without a graphics card that can take longer than half a minute. */
const patient = b => { const make = b.newContext.bind(b); b.newContext = async o => { const c = await make(o); c.setDefaultTimeout(120000); return c; }; return b; };
const browser = patient(await chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}));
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
async function observeClip(page, model, clip, which = SCENE, timeout = 90000) {
  await page.waitForFunction(({model,clip,which}) => {
    const c = document.querySelector(which);
    return c?.dataset.renderedAvatar === model && c.dataset.renderedClip === clip &&
      Number(c.dataset.renderedClipTime) > 0 && c.dataset.renderedPoseChanged === 'true';
  }, {model,clip,which}, {timeout});
}
const escaped = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** A click by the page itself, for a button that the mouse's screen does not show (the walking arrows are for thumbs). */
const press = locator => locator.evaluate(e => e.click());
/** The thumb on the walking stick, pulled by so many pixels for a moment. */
async function push(page, dx, dy, ms = 500) {
  const b = await page.getByRole('group', {name: 'Move stick', exact: true}).boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
  await page.mouse.move(x, y); await page.mouse.down();
  try { await page.mouse.move(x + dx, y + dy, {steps: 3}); await page.waitForTimeout(ms); } finally { await page.mouse.up(); }
}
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
async function observeAvatar(page, model, timeout = 300000, which = SCENE) {
  const canvas = page.locator(which);
  // Sanctuary mounts only after its manifest resolves; navigation alone is not render readiness.
  await canvas.first().waitFor({state: 'visible', timeout: 150000});
  assert.equal(await canvas.count(), 1, `${page.url()} must render exactly one avatar canvas`);
  await page.waitForFunction(([model, which]) => document.querySelector(which)?.dataset.renderedAvatar === model, [model, which], {timeout, polling: 500}).catch(async e => {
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
  results.avatarFiles = [];
  for (const id of avatarNames) results.avatarFiles.push(await validateAvatar(id));
  if(process.env.LEMURIA_PR_FEATURES!=='skip'&&part('bodies')){
    const context=await browser.newContext({viewport:{width:390,height:844}});
    const errors=[];
    const card={v:1,body:'aarav',colors:{skin:'#b57a55',hair:'#33251d',outfit:'#176b5b',eyes:null},outfit:null,items:[]};
    const hash='#character='+Buffer.from(JSON.stringify(card)).toString('base64url');
    const page=await open(context,'/sanctuary'+hash,'portable body',errors);
    await arrived(page);
    // Stock character selection uses the pinned source and derives a pilot, not a linen look.
    const stock = JSON.parse(readFileSync(join(app,'src/avatar-pack/data/stock-human-avatars.v1.json'),'utf8')).assets;
    results.stockAvatarFiles = [];
    for (const asset of stock) {
      const response = await fetch(base + '/assets/avatars/' + asset.name, {cache:'no-store', signal:AbortSignal.timeout(180000)});
      assert.equal(response.status,200,asset.id + ' stock source status');
      const bytes = Buffer.from(await response.arrayBuffer());
      assert.equal(bytes.length,asset.size,asset.id + ' size');
      assert.equal(bytes.readUInt32LE(0),0x46546c67,asset.id + ' GLB magic');
      assert.equal(createHash('sha256').update(bytes).digest('hex'),asset.sha256,asset.id + ' SHA256');
      assert.equal(createHash('sha1').update('blob '+asset.size+'\0').update(bytes).digest('hex'),asset.gitBlobSha,asset.id + ' Git blob SHA');
      results.stockAvatarFiles.push({id:asset.id,bytes:bytes.length,verified:true});
    }
    const selected = stock.find(asset => asset.id === card.body);
    assert.ok(selected,'Incoming stock body is registered');
    const pilot = selected.name.replace(/\.glb$/i,'-pilot.glb');
    await observeAvatar(page,pilot,210000);
    await observeClip(page,pilot,'Idle');
    assert.equal(new URL(page.url()).hash,'','Incoming character fragment must be removed');
    assert.equal(await page.evaluate(()=>localStorage.getItem('lemuria-look-v1')),null,'incoming card must not persist as a local look');
    await page.screenshot({path:join(out,'mobile-390-portable-body.png')});
    const canvas = page.locator(SCENE);
    const pos = () => canvas.evaluate(c => ({x:Number(c.dataset.renderedX),z:Number(c.dataset.renderedZ)}));
    await page.bringToFront();
    await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
    results.stockLocomotion = {body:card.body,viewport:390,renderer:'software',idle:await measure(page,1500)};
    for (const [clip,sprint] of [['Walk',false],['Run',true]]) {
      const start = await pos();
      let stats,end;
      if(sprint) await page.keyboard.down('Shift');
      try {
        await page.keyboard.down('w');
        await observeClip(page,pilot,clip);
        stats = await measure(page,1000,true);
        end = await pos();
      } finally {await page.keyboard.up('w');if(sprint)await page.keyboard.up('Shift');}
      const meters=Math.hypot(end.x-start.x,end.z-start.z);
      assert.ok(Number.isFinite(meters)&&meters>.1,'Stock '+clip+' must move the rendered avatar');
      results.stockLocomotion[clip.toLowerCase()]={meters,...stats};
      await observeClip(page,pilot,'Idle');
    }
    settleContextLoss(page);
    results.errors.push(...errors);
    results.portableBody=true;
    await context.close();
  }
  // Cross-origin consumer gate: synthetic host, actual built Worlds portal.
  // Does not substitute for acceptance with the real Playground host.
  if (!remote && process.env.LEMURIA_PR_FEATURES !== 'skip' && part('bodies')) {
    results.embeddedPortableBodies = [];
    for (const [body, look, saved, width, height, tag] of [
      ['aarav','masculine','feminine',1366,900,'desktop'],
      ['ananya','feminine','masculine',390,844,'mobile-390'],
    ]) {
      const context = await browser.newContext({viewport:{width,height},deviceScaleFactor:1});
      const errors = [];
      try {
        const host = 'http://127.0.0.1:4175/';
        const card = {v:1,body,colors:{skin:'#b57a55',hair:'#33251d',outfit:'#176b5b',eyes:null},outfit:null,items:[]};
        const encoded = Buffer.from(JSON.stringify(card)).toString('base64url');
        const target = base + '/portal?depth=portal#character=' + encoded;
        await context.addInitScript(({origin,saved})=>{
          if(location.origin===origin && localStorage.getItem('lemuria-look-v1')===null)
            localStorage.setItem('lemuria-look-v1',saved);
        },{origin:base,saved});
        const page = await context.newPage();
        page.on('pageerror',e=>errors.push(tag+' embedded pageerror: '+e.message));
        const requests = [];
        page.on('request',r=>{if(new URL(r.url()).origin===base)requests.push(r.url())});
// A real server on another origin: a newer Chromium lets no made-up page load anything from this machine.
        const hosting = createServer((q,r)=>{r.writeHead(200,{'content-type':'text/html'});r.end('<!doctype html><html><body style="margin:0"><iframe title="Worlds" referrerpolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-forms allow-pointer-lock allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads" style="border:0;width:100vw;height:100vh" src="'+target+'"></iframe></body></html>')});
        await new Promise(k=>hosting.listen(4175,'127.0.0.1',k));context.on('close',()=>hosting.close());
        await page.goto(host);
        const iframe = await page.getByTitle('Worlds').elementHandle();
        assert.ok(iframe,'Missing world frame');
        const frame = await iframe.contentFrame();
        assert.ok(frame,'World frame unavailable');
        await frame.waitForURL(u=>u.origin===base && u.pathname==='/portal' && !u.hash);
        assert.notEqual(new URL(page.url()).origin,new URL(frame.url()).origin);
        await arrived(frame); // the address goes straight into the courtyard: the character is chosen already
        const pilot=body+'-pilot.glb';
        await frame.waitForFunction(name=>document.querySelector('.world-hud-canvas canvas')?.dataset.renderedAvatar===name,pilot,{timeout:210000});
        await observeClip(frame,pilot,'Idle');
        assert.equal(await frame.locator(SCENE).count(),1);
        assert.equal(await frame.evaluate(()=>localStorage.getItem('lemuria-look-v1')),saved,'Incoming card changed saved device look');
        assert.ok(requests.length>0);
        assert.ok(requests.every(url=>!url.includes(encoded)&&!url.includes('#character=')),'Appearance fragment leaked into HTTP request URL');
        await page.screenshot({path:join(out,tag+'-embedded-'+body+'.png')});
        await frame.waitForURL(u=>u.origin===base && u.pathname==='/portal' && !u.hash);
        await frame.goto(base+'/portal?depth=portal',{waitUntil:'networkidle',timeout:150000});
        await observeAvatar(frame,pilot,210000);
        assert.equal(await frame.evaluate(()=>localStorage.getItem('lemuria-look-v1')),saved);
        await frame.goto(base+'/portal?depth=portal#character=invalid!');
        await frame.waitForURL(u=>u.origin===base && u.pathname==='/portal' && !u.hash);
        await observeAvatar(frame,pilot,210000);
        await frame.goto(target);
        await frame.waitForURL(u=>u.origin===base && u.pathname==='/portal' && !u.hash);
        await observeAvatar(frame,pilot,210000);
        assert.equal(await frame.evaluate(()=>localStorage.getItem('lemuria-look-v1')),saved);
        assert.ok(requests.every(url=>!url.includes(encoded)&&!url.includes('#character=')),'Appearance fragment leaked during repeat entry');
        settleContextLoss(page);await page.close(); // its world would go on drawing behind the new tab
        const fresh=await open(context,'/portal?depth=portal',tag+' fresh tab',errors);
        assert.equal(await fresh.evaluate(()=>sessionStorage.getItem('lemuria-character-entry-v1')),null);
        await observeAvatar(fresh,'lemurian-linen-'+saved+'.glb',210000);
        assert.equal(await fresh.evaluate(()=>localStorage.getItem('lemuria-look-v1')),saved);
        settleContextLoss(fresh);await fresh.close();
        results.embeddedPortableBodies.push({tag,body,look,saved,actualPortal:true,syntheticHost:true,sameTabRetained:true,freshTabSavedLook:true,fragmentCleared:true,invalidRecovery:true,repeatedEntry:true,requestCount:requests.length});
      } catch(e) {errors.push(tag+' embedded portable body failed: '+(e instanceof Error?e.message:String(e)))}
      finally {results.errors.push(...errors);await context.close()}
    }
  }
  for (const [w, h, tag] of [[1366, 900, 'desktop'], [390, 844, 'mobile-390']]) {
    const context = await browser.newContext({viewport: {width: w, height: h}, deviceScaleFactor: 1});
    await seedLinenLook(context);
    for (const [name, path, stands] of part('pages') ? routes : []) {
      const errors = [];
      const t = Date.now();
      const page = await open(context, path, `${tag} ${name}`, errors);
      await page.waitForFunction(() => window.__lemuriaMenu && window.__lemuriaMenu.part !== 'none', null, {timeout: 150000}).catch(() => errors.push(`${tag} ${name}: the menu did not come up`));
      await page.waitForTimeout(name === 'home' ? 500 : 4000);
      const menu = await ui.at(page).catch(() => 'no menu');
      if (menu !== stands) errors.push(`${tag} ${name}: the menu stands at ${menu}, not at ${stands}`);
      const canvases = await page.evaluate(() => document.querySelectorAll('canvas').length);
      const overflow = await sideways(page);
      const heading = (await page.locator('h1, h2').first().textContent().catch(() => ''))?.trim().slice(0, 80);
      await page.screenshot({path: join(out, `${tag}-${name}.png`), fullPage: false});
      settleContextLoss(page);
      results.pages.push({tag, name, path, ms: Date.now() - t, menu, canvases, overflow, heading, errors});
      results.errors.push(...errors);
      await page.close();
    }
    // Flagship portal: actual human motion, interaction, the menu opened and closed over it, and one live renderer.
    const portalErrors = [];
    let portalPage;
    // Skipped only on pull-request runs against production, which predates this check's menu.
    if (process.env.LEMURIA_PR_FEATURES !== 'skip' && part('hud')) try {
      portalPage = await open(context, '/portal?depth=portal', tag + ' flagship HUD', portalErrors);
      await arrived(portalPage);
      const canvas = await observeAvatar(portalPage, 'lemurian-linen-feminine.glb');
      const mountedCanvas = await canvas.elementHandle();
      const sameRenderer = async when => assert.equal(await portalPage.evaluate(el=>el===document.querySelector('.world-hud-canvas canvas'),mountedCanvas),true,when+' remounted the renderer');
      const dimensions = await canvas.evaluate(el => ({w:el.clientWidth,h:el.clientHeight,viewportW:innerWidth,viewportH:innerHeight}));
      assert.ok(dimensions.w >= dimensions.viewportW-2 && dimensions.h >= dimensions.viewportH-2, 'Canvas must fill the viewport');
      await checkOverflow(portalPage, tag + ' portal');
      await portalPage.screenshot({path:join(out, tag+'-flagship-full.png')});
      const initial = await canvas.evaluate(el=>({x:Number(el.dataset.renderedX),z:Number(el.dataset.renderedZ),frames:Number(el.dataset.renderedWalkFrames)}));
      for (const direction of ['east','north','east','east','east','east','north','north','north'])
        await press(portalPage.locator(`[aria-label="HUD: Move ${direction}"]:enabled`));
      await portalPage.waitForFunction(start=>{
        const d=document.querySelector('.world-hud-canvas canvas')?.dataset;
        return d && Math.hypot(Number(d.renderedX)-start.x,Number(d.renderedZ)-start.z)>3 && Number(d.renderedWalkFrames)>start.frames;
      },initial,{timeout:120000});
      await rested(portalPage);
      await hand(portalPage,/Water sanctuary/);
      // The gate's activity opens on its page of the menu.
      const lesson = ui.page(portalPage).getByRole('region',{name:'Protect the watershed'});
      await lesson.waitFor();
      assert.equal(await ui.at(portalPage),'journey/missions');
      await lesson.getByRole('button',{name:'A permitted public viewpoint',exact:true}).click();
      await lesson.getByText('Simulation · 1 / 3 actions completed',{exact:true}).waitFor();
      await checkOverflow(portalPage, tag + ' portal activity');
      await portalPage.screenshot({path:join(out,tag+'-flagship-activity.png')});
      await sameRenderer('Opening the menu');
      await lesson.getByRole('button',{name:'Close activity',exact:true}).click();
      await land(portalPage);
      await sameRenderer('Closing the menu');
      const frameMs=await portalPage.evaluate(()=>new Promise(resolve=>{
        const times=[];let previous=performance.now();
        function sample(now){times.push(now-previous);previous=now;if(times.length<60)requestAnimationFrame(sample);else resolve(times.slice(1).sort((a,b)=>a-b))}
        requestAnimationFrame(sample);
      }));
      // Another part of the menu, then its start: Continue goes back in where this player was, with the same character.
      const before=await canvas.evaluate(el=>[Number(el.dataset.renderedX),Number(el.dataset.renderedZ)]);
      await ui.show(portalPage,'map','places');
      await ui.show(portalPage,'circle');
      await portalPage.locator('.nm-menu main .sign').filter({hasText:'Continue'}).waitFor({state:'attached'});
      await portalPage.screenshot({path:join(out,tag+'-flagship-rest.png')});
      await ui.begin(portalPage);
      await arrived(portalPage);
      await observeAvatar(portalPage,'lemurian-linen-feminine.glb');
      await rested(portalPage);
      const after=await canvas.evaluate(el=>[Number(el.dataset.renderedX),Number(el.dataset.renderedZ)]);
      assert.ok(Math.hypot(after[0]-before[0],after[1]-before[1])<.1,'The player must stand where they were: '+JSON.stringify([before,after]));
      await sameRenderer('Going to the start and back');
      (results.portalHud??=[]).push({tag,dimensions,frameIntervalMedianMs:frameMs[Math.floor(frameMs.length/2)],frameIntervalP95Ms:frameMs[Math.floor(frameMs.length*.95)],softwareRendering:true,waterActivityProgressed:true});
    } catch(e) {
      results.errors.push(tag+' flagship HUD failed: '+(e instanceof Error?e.message:String(e)));
    } finally {
      if(portalPage)settleContextLoss(portalPage);
      results.errors.push(...portalErrors);
      await portalPage?.close();
    }
    await context.close();
  }

  // The first 30-minute journey, played for real: arrival tutorial, discovery of the four gates and
  // the four village districts, garden restoration, the gate activities and lessons, save
  // and reload, a saved World Builder composition, the community board, the real contribution board
  // and the return to Playground. Skipped only on pull-request runs against production (main),
  // which predates the change under review; required everywhere else.
  if (process.env.LEMURIA_PR_FEATURES === 'skip') results.journey = {skipped: 'pull-request production run: deployed main predates this journey'};
  else if (part('journey')) {
    const context = await browser.newContext({viewport: {width: 1366, height: 900}, deviceScaleFactor: 1});
    await seedLinenLook(context);
    const errors = [];
    let page;
    const steps = [];
    let doing = 'the arrival'; // where the journey was when it stopped
    const shot = async (name) => { await page.screenshot({path: join(out, 'desktop-journey-' + name + '.png')}); steps.push(name); doing = 'after the picture ' + name; };
    const quest = async (text) => { doing = 'the goal "' + text + '"'; await waitQuest(page, text); };
    const move = async (direction, times = 1) => { for (let i = 0; i < times; i++) await press(page.locator(`[aria-label="HUD: Move ${direction}"]:enabled`)); };
    /** A page of the menu, once the walk before it has ended. */
    const read = async (part, tab, id) => { if (await ui.at(page) === 'hud') await rested(page); return ui.open(page, part, tab, id); };
    const courtyard = () => read('journey', 'missions', 'courtyard'), meeting = () => read('journey', 'people', 'courtyard-people');
    /** What the journey asks for now, with its way there, on the page of the courtyard's meeting place. */
    const objective = async () => (await meeting()).getByRole('region', {name: 'Current game objective'});
    /** The chapters of the practice journey that Journey, Done shows as finished. */
    async function chapters(n) {
      await ui.show(page, 'journey', 'done');
      const finished = () => page.evaluate(() => [...window.__lemuriaMenu.root.querySelectorAll('main [data-pick^="chapter-"]')].map(b => b.textContent.match(/Chapter \d+ of 8 · (\d+) of (\d+)$/)).filter(m => m && m[1] === m[2]).length);
      for (let i = 0; i < 60 && await finished() !== n; i++) await page.waitForTimeout(500);
      assert.equal(await finished(), n, 'finished chapters in Journey, Done');
      assert.equal((await ui.rows(page)).filter(r => r.id.startsWith('chapter-')).length, 8, 'Journey, Done lists every chapter');
    }
    /** Walks nowhere: uses the gate one stands at, answers its activity in the menu and comes back to the land. */
    async function playActivity(gate, title, answers) {
      await rested(page);
      await hand(page, gate);
      const region = ui.page(page).getByRole('region', {name: title});
      await region.waitFor({timeout: 30000});
      for (const [i, answer] of answers.entries()) {
        await region.getByRole('button', {name: answer, exact: true}).click();
        await region.getByText('Simulation · ' + (i + 1) + ' / ' + answers.length + ' actions completed', {exact: true}).waitFor();
      }
      await region.getByRole('heading', {name: 'Learning activity complete'}).waitFor();
      await region.getByText('No verified XP, token, land access or physical project progress is awarded.').waitFor();
      await region.getByRole('button', {name: 'Close activity', exact: true}).click();
      await land(page);
    }
    // Follow the direction under the goal to its gate, as a player would.
    async function walkToGoal() {
      const cue = () => page.evaluate(() => { const m = window.__lemuriaMenu; m.hud(); return m.root.querySelector('.goal p').textContent; });
      for (let i = 0; i < 40; i++) {
        const text = await cue();
        if (/^You are nearby/.test(text)) { await rested(page); if (/^You are nearby/.test(await cue())) return; continue; }
        const m = /^Head (north|south|east|west)\b/.exec(text);
        if (!m) throw Error('No direction to the goal: "' + text + '"');
        await move(m[1]);
      }
      throw Error('Did not reach the goal gate');
    }
    /** In the courtyard with the character on screen, ready to walk. */
    async function enter() { await arrived(page); await observeAvatar(page, 'lemurian-linen-feminine.glb'); }
    const wisdom = /House of wisdom/, community = /Community circle/;
    try {
      page = await open(context, '/portal?depth=portal', 'journey', errors);
      // 1. Arrival
      await enter();
      await quest('Take your first steps');
      await shot('arrival');
      await move('west');
      await quest('Try the camera');
      const viewIs = i => page.waitForFunction(i => window.__lemuriaMenu.root.querySelectorAll('.views [data-look]:not(.cb)')[i]?.getAttribute('aria-pressed') === 'true', i, {timeout: 30000});
      await viewIs(0);
      await ui.view(page, 1); // look around freely
      await viewIs(1);
      await quest('Interact with the world');
      await ui.view(page, 0);
      await viewIs(0);
      // 3. Restoration: the garden challenge (the first interaction also completes the tutorial)
      await move('west', 6);
      await hand(page, /Plant a seed in the north plot/);
      await page.getByTestId('world-feedback').waitFor();
      await quest('Find the Living gardens gate');
      await hand(page, /Water the north plot/);
      await move('south');
      await hand(page, /Plant a seed in the middle plot/); await hand(page, /Water the middle plot/);
      await move('south', 2);
      await hand(page, /Plant a seed in the south plot/); await hand(page, /Water the south plot/);
      await (await courtyard()).getByText('Plots restored 3/3').waitFor();
      await land(page);
      await shot('garden-restored');
      // 2. Discovery of the gates and 4. Learning at the House of Wisdom
      await move('east', 2); await move('north', 7);
      await move('south', 8);
      await playActivity(wisdom, 'Plan an ecological restoration', ['Record which native species are already present', 'Join an authorized removal led by the land steward', 'Monitor survival at a defined follow-up date and submit evidence for review']);
      await playActivity(wisdom, 'Design a regenerative building', ['Orientation, shade and natural ventilation', 'Locally suitable, low-embodied-carbon materials checked by a qualified professional', 'Licensed design review, permits, landholder consent and funding']);
      await playActivity(wisdom, 'Plan a renewable energy system', ['Record a year of actual energy use from bills or a meter', 'Reduce demand first: insulation, shading, efficient appliances', 'Compare metered generation and use with the earlier baseline']);
      await move('south'); await move('east', 10); await move('north');
      await playActivity(community, 'Organize the regeneration circle', ['Ask the steward for permission and an agreed task', 'Agree roles, safe tasks and available resources', 'Submit consented evidence and request review']);
      await move('north', 8);
      await playActivity(/Water sanctuary/, 'Protect the watershed', ['A permitted public viewpoint', 'Visible flow, vegetation, litter and date', 'Document it and contact the appropriate steward']);
      await quest('Walk the village districts · 0/4');
      await rested(page);
      await ui.show(page, 'journey', 'found', 'gates');
      for (const gate of ['Living gardens', 'Water sanctuary', 'House of wisdom', 'Community circle']) assert.ok((await ui.reading(page)).includes(gate), 'Places found shows the ' + gate + ' gate');
      const notes = await courtyard();
      await notes.getByLabel('Chapters complete').filter({hasText: '3/8'}).waitFor();
      await notes.getByRole('region', {name: 'Field notes'}).getByText('Biodiversity · unlocked').waitFor();
      await shot('journey-panel');
      await chapters(3);
      await land(page);
      // Save and reload: practice progress persists for the guest scope.
      await page.reload({waitUntil: 'networkidle'});
      await enter();
      await quest('Walk the village districts · 0/4');
      await chapters(3);
      await (await courtyard()).getByText('Plots restored 3/3').waitFor();
      // 2. Discovery: the four village districts of the full Sanctuary
      await (await objective()).getByRole('link', {name: 'Open the full Sanctuary'}).click();
      await page.locator('.nm-menu').getByRole('option', {name: 'Go to Sanctuary'}).click(); // the menu says where it leads and asks first
      await page.waitForURL('**/sanctuary?quest=1');
      await enter();
      // The Sanctuary is a city now: its map leads there on foot, and reaching a district counts for the same journey.
      await page.waitForFunction(() => window.__city?.play.life?.steward, null, {timeout: 150000, polling: 500});
      const districts = () => page.evaluate(() => JSON.parse(localStorage.getItem('playground:sanctuary-campaign:v1:guest') ?? 'null')?.journey?.districts ?? []);
      for (const [id, label] of [['homesteads', 'Cedar Lane'], ['market', 'The market terrace'], ['workshops', 'The craft quarter'], ['orchard', 'The orchard']]) {
        if ((await districts()).includes(id)) continue; // passed on the way to an earlier district
        await row(page, 'map', 'places', 'spot-' + id);
        await ui.press(page, 'Walk me there');
        await page.waitForFunction(id => JSON.parse(localStorage.getItem('playground:sanctuary-campaign:v1:guest') ?? 'null')?.journey?.districts?.includes(id), id, {timeout: 240000, polling: 500})
          .catch(async () => { throw Error('Nobody arrived at ' + label + ': ' + JSON.stringify(await page.evaluate(() => { const p = window.__city.play, m = p.mover; return [m.x, m.z, m.speed, p.way.length, p.goal].map(v => typeof v === 'number' ? +v.toFixed(1) : v); }))); });
      }
      assert.equal((await districts()).length, 4);
      await ui.show(page, 'journey', 'found');
      assert.match((await ui.rows(page)).find(r => r.id === 'districts')?.text ?? '', /4 of 4 found/);
      await shot('village-districts');
      // 3. Exploration: the seven worlds, the Black Mountain Ranch proposal and a residence concept on foot
      await page.goto(base + '/portal?depth=portal', {waitUntil: 'networkidle'});
      await enter();
      await quest('Explore the seven worlds · 0/7');
      for (const world of worlds) {
        await page.goto(base + '/worlds?world=' + world.id, {waitUntil: 'networkidle'});
        await galleryWorld(page, world);
        await galleryPage(page, world);
      }
      await page.goto(base + '/worlds/black-mountain', {waitUntil: 'networkidle'});
      await arrived(page);
      await (await ui.open(page, 'map', 'study', 'future-page')).getByText(/not a surveyed, engineered, entitled or acquired property/i).first().waitFor({timeout: 30000});
      await page.goto(base + '/worlds/residences', {waitUntil: 'networkidle'});
      await page.locator('[data-testid^="residence-card-"]').first().click();
      await page.waitForFunction(() => window.__lemuriaResidence?.ready, null, {timeout: 90000, polling: 250});
      await row(page, 'map', 'travel', 'enter');
      await ui.press(page, 'Go in');
      await ui.walking(page);
      await page.waitForFunction(() => window.__lemuriaResidence?.inside, null, {timeout: 90000, polling: 250});
      await shot('residence-inside');
      await page.goto(base + '/worlds/village', {waitUntil: 'networkidle'});
      await page.locator('[data-testid^="village-card-"]').first().waitFor({timeout: 150000});
      await shot('village');
      await page.goto(base + '/portal?depth=portal', {waitUntil: 'networkidle'});
      await enter();
      await quest('Compose and save a world');
      await (await courtyard()).getByLabel('Chapters complete').filter({hasText: '5/8'}).waitFor();
      // 5. Creation: compose and save a world with the existing World Builder
      await (await objective()).getByRole('link', {name: 'Open the World Builder'}).click();
      await page.locator('.nm-menu').getByRole('option', {name: 'Go to World Builder'}).click();
      await page.waitForURL('**/world-builder?quest=1');
      await page.getByRole('complementary', {name: 'Journey creation step'}).waitFor();
      doing = 'the World Builder';
      await page.getByRole('button', {name: /^Start /}).first().click();
      // The game asks before a new draft takes the place of the open one; its question lies over the page until it is answered.
      const asked = page.getByRole('dialog').filter({hasText: 'Start a new draft?'});
      await asked.getByRole('option', {name: 'Start a new draft'}).click();
      await asked.waitFor({state: 'detached'});
      await page.getByRole('button', {name: 'Save on this device', exact: true}).click();
      await page.getByText('Saved on this device.', {exact: true}).waitFor();
      await shot('creation-saved');
      await page.getByRole('complementary', {name: 'Journey creation step'}).getByRole('link', {name: 'Return to the World Portal'}).click();
      await page.waitForURL('**/portal?depth=world'); // straight back into the courtyard that waited behind the builder
      await enter();
      // 5. Creation, continued: the Majestic Studios lesson at the Community circle gate
      await quest('Produce a story with Majestic Studios');
      await walkToGoal();
      await playActivity(community, 'Produce a story with Majestic Studios', ['Ask the garden steward and everyone on camera for consent', 'Label it clearly as a concept or proposal', 'Credit contributors, list sources and licences, and get review before publishing']);
      // 6. Community
      await quest('Open Meet and the community board');
      await (await objective()).getByRole('button', {name: 'Open Meet', exact: true}).click();
      await ui.page(page).getByLabel('Published events').filter({hasText: remote ? /published event/i : 'Published events not connected. This build is not connected to Playground.'}).waitFor();
      await shot('community-board');
      await land(page);
      // 7. Real contribution: a personal stewardship commitment first, then authorized missions only from Playground
      await quest('Commit as a steward');
      await walkToGoal();
      await playActivity(community, 'Commit as a steward', ['A small, specific practice you can keep, such as a weekly 20-minute garden observation', 'Keep a private journal of what you did and observed', 'Choose a real mission, follow its permissions and submit evidence for independent review']);
      await (await courtyard()).getByRole('region', {name: 'Field notes'}).getByText('Personal stewardship · unlocked').waitFor();
      await shot('stewardship-field-note');
      await land(page);
      await quest('Open the real contribution board');
      await (await objective()).getByRole('button', {name: 'Open real contribution board', exact: true}).click();
      const missionStatus = ui.page(page).getByLabel('Authorized missions status');
      await page.waitForFunction(() => { const t = document.querySelector('[aria-label="Authorized missions status"]')?.textContent ?? ''; return t && !t.startsWith('Checking'); }, null, {timeout: 30000});
      const missionText = await missionStatus.textContent();
      if (!remote) assert.match(missionText, /not connected to Playground/);
      await ui.page(page).getByText('An independent steward, never yourself, reviews the evidence.').waitFor();
      await shot('contribution-board');
      await land(page);
      await quest('Keep regenerating');
      await page.reload({waitUntil: 'networkidle'});
      await enter();
      await quest('Keep regenerating');
      await chapters(8);
      const board = await meeting();
      doing = 'the way back at the end';
      await board.getByRole('button', {name: 'Real contribution', exact: true}).click();
      await board.getByLabel('Authorized missions status').waitFor();
      const back = board.getByRole('link', {name: 'Return to Playground', exact: true});
      let href = null;
      if (await back.count()) {
        href = await back.getAttribute('href');
        assert.ok(href && href.startsWith('https://'), 'Return must be an approved external origin');
        // The game asks first and opens Playground in a tab of its own; the world stays where it is.
        await back.click();
        const [tab] = await Promise.all([context.waitForEvent('page', {timeout: 30000}), page.getByRole('dialog').filter({hasText: 'in a new tab'}).getByRole('option', {name: /^Open /}).click()]);
        await tab.waitForURL(u => u.href.startsWith(href), {timeout: 30000});
        await tab.close();
      } else {
        await board.getByText(/Playground return is unavailable until its address is configured/).waitFor();
        await board.getByRole('link',{name:'Back to Lemuria',exact:true}).click();
        // The start comes over the same address, with the world still waiting behind it.
        await page.waitForFunction(() => window.__lemuriaMenu.part === 'circle', null, {timeout: 30000});
        await page.locator('.nm-menu main .sign').filter({hasText:'Continue'}).waitFor({state:'attached'});
      }
      await shot('return-to-playground');
      results.journey = {chapters: 8, steps, savedAndReloaded: 3, missionsStatus: missionText.trim(), returnHref: href, errors};
    } catch (e) {
      results.errors.push('journey failed at ' + doing + ': ' + (e instanceof Error ? e.message : String(e)));
      if (page) await page.screenshot({path: join(out, 'desktop-journey-failure.png')}).catch(() => {});
    } finally {
      if (page) settleContextLoss(page);
      results.errors.push(...errors);
      await context.close();
    }
    // 390 px: the goal stays readable and the journey opens without overflow, by thumb.
    const mobile = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, deviceScaleFactor: 1});
    await seedLinenLook(mobile);
    const mobileErrors = [];
    let m;
    try {
      m = await open(mobile, '/portal?depth=portal', 'mobile-390 journey', mobileErrors);
      await arrived(m);
      await observeAvatar(m, 'lemurian-linen-feminine.glb');
      await waitQuest(m, 'Take your first steps');
      const card = m.locator('.nm-menu .goal');
      const box = await card.boundingBox();
      assert.ok(box && box.x >= 0 && box.x + box.width <= 390 && box.y >= 0 && box.y + box.height <= 844, 'The goal must stay on screen at 390 px');
      await push(m, -40, 0);
      await waitQuest(m, 'Try the camera');
      await checkOverflow(m, 'mobile journey');
      await m.screenshot({path: join(out, 'mobile-390-journey-hud.png')});
      await rested(m);
      await card.tap(); // the goal is the way into the journey
      await m.waitForFunction(() => window.__lemuriaMenu.part === 'journey', null, {timeout: 30000});
      await (await ui.open(m, 'journey', 'missions', 'courtyard')).getByRole('region', {name: 'Your first journey'}).waitFor();
      await checkOverflow(m, 'mobile journey panel');
      await m.screenshot({path: join(out, 'mobile-390-journey-panel.png')});
      results.journeyMobile = {objectiveOnScreen: true, box, errors: mobileErrors};
    } catch (e) {
      results.errors.push('mobile journey failed: ' + (e instanceof Error ? e.message : String(e)));
    } finally {
      if (m) settleContextLoss(m);
      results.errors.push(...mobileErrors);
      await mobile.close();
    }
  }

  // Verify both real model selections and persistence, not merely the radio state.
  if (part('avatar')) {
    const context = await browser.newContext({viewport: {width: 1366, height: 900}});
    const errors = [];
    await seedLinenLook(context);
    // The old address opens the studio as the last row of Character, Look. It has its own stage; the menu's figure wears the same.
    const page = await open(context, '/avatar', 'avatar', errors);
    const inStudio = async () => { await ui.ready(page); await ui.page(page).first().waitFor({timeout: 150000}); assert.equal(await ui.at(page), 'character/look'); };
    const observeStudio = model => observeAvatar(page, model, 150000, STUDIO);
    await inStudio();
    const status = page.getByTestId('avatar-loaded-model');
    await status.filter({hasText: 'lemurian-linen-feminine.glb'}).waitFor({timeout: 150000});
    const playback = [], parity = [];
    for (const id of avatarNames) {
      const model = 'lemurian-linen-' + id + '.glb';
      const choice = page.getByLabel('Lemurian linen · ' + id);
      await choice.click();
      await status.filter({hasText: model}).waitFor({timeout: 150000});
      assert.ok(await choice.isChecked(), id + ' valid look did not remain selected');
      await observeStudio(model);
      await observeAvatar(page, model, 150000, FIGURE);
      assert.match(await status.textContent(), /13 clips/);
      for (const clip of clips) {
        const button = ui.page(page).getByRole('button', {name: clip === 'HeartGreeting' ? 'Heart greeting' : clip, exact: true});
        // A blink lasts 0.3 s: at five pictures a second it can pass between two of them. Then it is asked for again.
        for (let left = 5; ; left--) {
          await button.click();
          assert.equal(await button.getAttribute('aria-pressed'), 'true');
          try { await observeClip(page, model, clip, STUDIO, 30000); break; }
          catch (e) { if (left <= 1) throw Error(id + ' ' + clip + ' was never seen to move: ' + e.message); await ui.page(page).getByRole('button', {name: 'Idle', exact: true}).click(); await page.waitForTimeout(1000); }
        }
        playback.push({id,clip,poseChanged:true});
      }
      await ui.page(page).getByRole('button', {name: 'Wave', exact: true}).click();
      await observeClip(page, model, 'Wave', STUDIO);
      await page.getByTestId('avatar-stage').screenshot({path: join(out, 'desktop-avatar-' + id + '.png')});
      await page.reload({waitUntil: 'networkidle'});
      await inStudio();
      await status.filter({hasText: 'lemurian-linen-' + id + '.glb'}).waitFor({timeout: 150000});
      assert.ok(await page.getByLabel('Lemurian linen · ' + id).isChecked());
      await observeStudio(model);
      await page.getByRole('link', {name: 'Walk into the Sanctuary'}).click();
      await page.locator('.nm-menu').getByRole('option', {name: /^Go to .*Sanctuary/}).click(); // asked first, as from every open page of the menu
      await page.waitForURL('**/sanctuary');
      await arrived(page);
      const worldCanvas = await observeAvatar(page, model);
      await worldCanvas.screenshot({path: join(out, 'desktop-sanctuary-avatar-' + id + '.png')});
      parity.push({id,studio:model,sanctuary:await worldCanvas.getAttribute('data-rendered-avatar')});
      await page.goto(base + '/avatar', {waitUntil:'networkidle'});
      await inStudio();
      await status.filter({hasText:model}).waitFor({timeout:150000});
    }
    // Failed download must leave the last successfully loaded look intact.
    const female = page.getByLabel('Lemurian linen · feminine');
    const male = page.getByLabel('Lemurian linen · masculine');
    const femaleUrl = '**/assets/avatars/lemurian-linen-feminine.glb';
    const stored = () => page.evaluate(() => localStorage.getItem('lemuria-look-v1'));
    // Hold the invalid response until the pending choice is visibly selected, then release it and
    // wait for the rollback. Reading the radio once raced the rollback (main CI 47254458492).
    let invalidRequests = 0, releaseInvalid;
    const invalidHeld = new Promise(resolve => { releaseInvalid = resolve; });
    await page.route(femaleUrl, async route => { invalidRequests++; await invalidHeld; await route.fulfill({status: 200, contentType: 'model/gltf-binary', body: 'invalid GLB'}); });
    await female.click();
    await waitChecked(female, 'pending feminine selection');
    releaseInvalid();
    await page.getByText('Avatar file is not a GLB', {exact: false}).waitFor({timeout: 30000});
    await waitChecked(male, 'rolled-back masculine selection');
    assert.ok(!(await female.isChecked()), 'invalid feminine model must not stay selected');
    assert.equal(await stored(), 'masculine');
    await status.filter({hasText: 'lemurian-linen-masculine.glb'}).waitFor();
    assert.ok(invalidRequests > 0, 'invalid GLB was actually requested');
    await observeStudio('lemurian-linen-masculine.glb');
    await page.unroute(femaleUrl);
    await female.click();
    await status.filter({hasText: 'lemurian-linen-feminine.glb'}).waitFor({timeout: 150000});
    await observeStudio('lemurian-linen-feminine.glb');
    await waitChecked(female, 'recovered feminine selection');
    assert.equal(await stored(), 'feminine');
    await male.click();
    await status.filter({hasText: 'lemurian-linen-masculine.glb'}).waitFor({timeout: 150000});
    await observeStudio('lemurian-linen-masculine.glb');
    // A slow earlier selection must not win over the newer successful choice.
    let release, started;
    const held = new Promise(resolve => { release = resolve; });
    const seen = new Promise(resolve => { started = resolve; });
    await page.route(femaleUrl, async route => {
      started(); await held;
      await route.continue().catch(() => {}); // the superseded fetch is intentionally aborted
    });
    await female.click();
    await seen;
    await male.click();
    await status.filter({hasText: 'lemurian-linen-masculine.glb'}).waitFor({timeout: 150000});
    release();
    await page.unroute(femaleUrl);
    await waitChecked(male, 'newer masculine selection');
    assert.equal(await stored(), 'masculine');
    await page.reload({waitUntil: 'networkidle'});
    await status.filter({hasText: 'lemurian-linen-masculine.glb'}).waitFor({timeout: 150000});
    assert.ok(await male.isChecked());
    results.avatar = {loaded: true, restored: true, failedSelectionPreserved: true, recoveredValidSelection: true, staleSelectionRejected: true, clipsSelected: clips, playback, parity, errors};
    settleContextLoss(page);
    results.errors.push(...errors);
    await context.close();
  }

  // Village gameplay in the Sanctuary at desktop and 390 px: frame/geometry probe (idle and walking),
  // keyboard walk and run, the thumb's walking stick, the guided stewardship quest through Cedar Lane,
  // Market Square, Craft Quarter and the Community Orchard with its interactions, seating and gestures.
  // On pull request runs against production, production predates the change set, so only the probe runs.
  const villageFeatures = process.env.LEMURIA_PR_FEATURES !== 'skip';
  results.performance = []; results.village = [];
  const tasks = ['Collect a seed', 'Pick up compost', 'Borrow a watering can', 'Prepare the soil', 'Plant the seed', 'Water the seed'];
  for (const [tag, viewport, mobile] of [['desktop', {width: 1280, height: 800}, false], ['mobile-390', {width: 390, height: 844}, true]].filter(() => part('village'))) {
    const context = await browser.newContext({viewport, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile});
    await seedLinenLook(context);
    const errors = [], label = tag + ' village';
    const page = await open(context, '/sanctuary/village', label, errors);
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
      await page.bringToFront();
      const clipIs = (clip, timeout) => page.waitForFunction(([which, clip]) => document.querySelector(which)?.dataset.renderedClip === clip, [SCENE, clip], {timeout});
      await page.waitForFunction(which => {
        const d = document.querySelector(which)?.dataset;
        return d?.renderedX !== undefined && d?.renderedZ !== undefined &&
          Number.isFinite(Number(d.renderedX)) && Number.isFinite(Number(d.renderedZ)) && d.renderedClip === 'Idle';
      }, SCENE, {timeout: 180000});
      results.performance.push({tag, phase: 'idle', ...await measure(page, 3000)});
      await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
      const before = await pos();
      let walking, afterWalk;
      await page.keyboard.down('w');
      try {
        walking = await measure(page, 1500, true);
        afterWalk = await pos();
        // The gait is read off the explorer's real speed: up to 3.4 m/s it is walking, above that running (sanctuary-locomotion.ts).
        if (villageFeatures) await page.getByTestId('explorer-gait').filter({hasText: 'Walking'}).waitFor({timeout: 20000});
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
          await clipIs('Run', 20000);
          await measure(page, 1200, true);
          runEnd = await pos();
        } finally {
          await page.keyboard.up('w'); await page.keyboard.up('Shift');
        }
        await gait.filter({hasText: 'Standing'}).waitFor({timeout: 20000});
        record.run = {meters: Number(dist(runStart, runEnd).toFixed(2)), metersPerSecond: speed(runStart, runEnd), clip: 'Run'};
        // Metres are not compared: on a slow machine a second holds one picture or two, and the first ones still speed up.
        assert.ok(record.run.meters > 1, tag + ' running did not move the explorer');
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
          if (!/\s[01]\sm$/.test(line)) await ui.pressExtra(page, 'Guide me there');
          await page.waitForFunction(place => { const g = window.__lemuriaMenu.root.querySelector('.goal'); return g.querySelector('h3').textContent === place && /\s[01]\sm$/.test(g.querySelector('p').textContent); }, place, {timeout: 150000})
            .catch(async () => { throw Error('The guide did not reach ' + place + ', the goal says "' + await ui.goal(page) + '"'); });
          await gait.filter({hasText: 'Standing'}).waitFor({timeout: 15000});
          const end = await pos();
          if (!record.quest.some(q => q.place === place)) await canvas.screenshot({path: join(out, tag + '-village-' + place.toLowerCase().replace(/[^a-z]+/g, '-') + '.png')});
          await hand(page, new RegExp('Look after ' + escaped(place)));
          const orchard = ui.page(page);
          // The orchard step's own status (the Village guide separately names the nearest district).
          await orchard.getByLabel('Orchard step status').filter({hasText: new RegExp('^At ' + escaped(place) + ': ready to ')}).waitFor({timeout: 30000});
          await orchard.getByRole('button', {name: task, exact: true}).click();
          await orchard.getByText(`${i + 1} / ${tasks.length} steps`).waitFor({timeout: 30000});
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
        await gait.filter({hasText: 'Sitting'}).waitFor({timeout: 30000});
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

  // Multiplayer: two travelers in one browser meet in the Community Circle local room and chat.
  // Do not force clicks: verify the actual visible state after each user interaction.
  if (part('rooms')) {
    const context = await browser.newContext({viewport: {width: 1366, height: 900}});
    await seedLinenLook(context);
    const errors = [];
    const pages = [];
    const diagnostics = [];
    const panel = social;
    async function clickControl(page, locator) {
      await page.bringToFront();
      await locator.waitFor({state: 'visible', timeout: 30000});
      await locator.evaluate(el => el.scrollIntoView({block: 'center', inline: 'nearest', behavior: 'instant'}));
      await locator.click({timeout: 90000}); // up to three software-rendered 3D tabs share the runner here
    }
    /** The people of the room, with the menu open on the circle's page. */
    async function people(page) {
      await page.bringToFront();
      if (!await panel(page).isVisible()) await openCircle(page);
      await clickControl(page, panel(page).getByRole('button', {name: 'People', exact: true}));
    }
    /** One shared step in the circle, with the menu closed: the pad belongs to thumbs, so the page itself presses it here. */
    async function stepInCircle(page, direction, x, z) {
      await page.bringToFront(); await land(page);
      await press(page.locator(`.sanctuary-pad [aria-label="Move ${direction}"]:enabled`));
      await standsInCircle(page, x, z);
    }
    async function inspectRoom(page, label) {
      const state = await panel(page).innerText({timeout: 5000}).catch(() => 'Panel unavailable');
      diagnostics.push({label, state: state.slice(0, 1600)});
    }
    const roomCount = async (page, text, timeout = 15000) => panel(page).getByText(text, {exact: true}).waitFor({timeout});
    const logTexts = page => panel(page).getByRole('log').locator('p').allInnerTexts();
    try {
      for (const [i, label] of ['mp-a','mp-b'].entries()) {
        const page = await open(context, '/sanctuary/village', label, errors);
        pages.push(page);
        await joinCircle(page, clickControl);
        await panel(page).getByRole('button', {name: 'Leave social room'}).waitFor({timeout: 15000});
        await panel(page).getByText('Local preview · same browser only', {exact: true}).waitFor({timeout: 15000});
        const people = panel(page).getByRole('button', {name: 'People', exact: true});
        await clickControl(page, people);
        await page.waitForFunction(() => document.querySelector('[aria-label="Social panel views"] button:nth-child(2)')?.getAttribute('aria-pressed') === 'true');
        await inspectRoom(page, 'joined-' + i);
      }
      for (const [i, page] of pages.entries()) {
        await page.bringToFront();
        await panel(page).getByText('1 nearby · 1 in this room', {exact: true}).waitFor({timeout: 30000});
        await inspectRoom(page, 'peer-confirmed-' + i);
      }
      for (const page of pages) {
        const chat = panel(page).getByRole('button', {name: 'Chat', exact: true});
        await clickControl(page, chat);
        assert.equal(await chat.getAttribute('aria-pressed'), 'true');
        await panel(page).getByLabel('World message').waitFor();
      }
      await pages[0].bringToFront();
      await panel(pages[0]).getByLabel('World message').fill('Hello from the circle');
      await clickControl(pages[0], panel(pages[0]).getByRole('button', {name: 'Send message'}));
      await panel(pages[1]).getByRole('log').getByText('Hello from the circle', {exact: true}).waitFor({timeout: 30000});
      const chatEvidence = {};
      if (process.env.LEMURIA_PR_FEATURES !== 'skip') {
        // L-06 MW-05: a second message keeps its order, a replayed and an unsequenced duplicate delivery of the same
        // logical message never show twice, and a reply travels the other way.
        await pages[1].evaluate(() => { const w = window; w.__lemuriaCapture = new BroadcastChannel('playground-world-v1:sanctuary-circle-v1'); w.__lemuriaCapture.onmessage = e => { if (e.data && e.data.kind === 'chat') w.__lemuriaLastChat = e.data; }; });
        await pages[0].waitForTimeout(900);
        await panel(pages[0]).getByLabel('World message').fill('Second hello');
        await clickControl(pages[0], panel(pages[0]).getByRole('button', {name: 'Send message'}));
        await panel(pages[1]).getByRole('log').getByText('Second hello', {exact: true}).waitFor({timeout: 15000});
        const replayed = await pages[1].evaluate(async () => {
          const w = window; const original = w.__lemuriaLastChat; if (!original || typeof original.seq !== 'number') return false;
          const bus = new BroadcastChannel('playground-world-v1:sanctuary-circle-v1');
          bus.postMessage(original); bus.postMessage(original);
          const unsequenced = {...original}; delete unsequenced.seq; bus.postMessage(unsequenced);
          await new Promise(r => setTimeout(r, 1500)); bus.close(); w.__lemuriaCapture.close(); return true;
        });
        assert.ok(replayed, 'captured the real chat event with a sequence number');
        await pages[1].bringToFront();
        await panel(pages[1]).getByLabel('World message').fill('Welcome, traveler');
        await clickControl(pages[1], panel(pages[1]).getByRole('button', {name: 'Send message'}));
        await panel(pages[0]).getByRole('log').getByText('Welcome, traveler', {exact: true}).waitFor({timeout: 15000});
        // The reply also appears as a speech bubble above B's figure in A's scene.
        await pages[0].locator('[aria-label^="Message from Traveler "]').filter({hasText: 'Welcome, traveler'}).first().waitFor({state: 'attached', timeout: 5000});
        await land(pages[0]);
        await pages[0].waitForTimeout(400);
        await pages[0].screenshot({path: join(out, 'desktop-community-chat-bubble.png')});
        await openCircle(pages[0]); // the conversation is still there
        const seenByB = await logTexts(pages[1]);
        const seenByA = await logTexts(pages[0]);
        assert.deepEqual(seenByB.filter(t => /hello|welcome/i.test(t)), ['Hello from the circle', 'Second hello', 'Welcome, traveler'], 'B sees each message once, in order');
        assert.deepEqual(seenByA.filter(t => /hello|welcome/i.test(t)), ['Hello from the circle', 'Second hello', 'Welcome, traveler'], 'A sees each message once, in order');
        Object.assign(chatEvidence, {orderedBothWays: true, duplicateDeliveriesShownOnce: true, seenByB});
        // Per-traveler mute hides that traveler's lines without blocking; unmuting restores them and marks them unread.
        await clickControl(pages[1], panel(pages[1]).getByRole('button', {name: 'People', exact: true}));
        await clickControl(pages[1], panel(pages[1]).locator('article').first().getByRole('button', {name: /^Mute Traveler /}));
        await pages[0].bringToFront();
        await panel(pages[0]).getByLabel('World message').fill('While muted');
        await clickControl(pages[0], panel(pages[0]).getByRole('button', {name: 'Send message'}));
        await panel(pages[0]).getByRole('log').getByText('While muted', {exact: true}).waitFor({timeout: 5000});
        await pages[1].bringToFront();
        await pages[1].waitForTimeout(1500);
        assert.equal(await panel(pages[1]).locator('[data-unread]').count(), 0, 'a muted line is not counted as unread');
        await clickControl(pages[1], panel(pages[1]).locator('article').first().getByRole('button', {name: /^Unmute Traveler /}));
        await panel(pages[1]).locator('[data-unread="1"]').waitFor({timeout: 5000});
        await pages[1].screenshot({path: join(out, 'desktop-community-unread.png')});
        await clickControl(pages[1], panel(pages[1]).getByRole('button', {name: 'Chat', exact: true}));
        await panel(pages[1]).getByRole('log').getByText('While muted', {exact: true}).waitFor({timeout: 5000});
        assert.equal(await panel(pages[1]).locator('[data-unread]').count(), 0, 'reading the conversation clears unread');
        Object.assign(chatEvidence, {speechBubble: true, muteHidesThenRestores: true, unreadBadge: true});
      }
      await pages[0].screenshot({path: join(out, 'desktop-multiplayer-a.png')});
      await pages[1].screenshot({path: join(out, 'desktop-multiplayer-b.png')});
      await pages[1].setViewportSize({width: 390, height: 844});
      await checkOverflow(pages[1], 'mobile multiplayer');
      await pages[1].screenshot({path: join(out, 'mobile-390-multiplayer-b.png'), fullPage: true});
      if (process.env.LEMURIA_PR_FEATURES !== 'skip') {
      // L-06: the other traveler's approved look and a supported gesture reach the second tab.
      await clickControl(pages[1], panel(pages[1]).getByRole('button', {name: 'People', exact: true}));
      await pages[1].setViewportSize({width: 1366, height: 900});
      const appearance = panel(pages[1]).locator('[aria-label^="Appearance of Traveler "]').first();
      await appearance.waitFor({timeout: 15000});
      const lookText = (await appearance.innerText()).trim();
      assert.match(lookText, /^(Lemurian linen · (feminine|masculine)|Default traveler)$/);
      await clickControl(pages[0], panel(pages[0]).getByRole('group', {name: 'Gestures'}).getByRole('button', {name: 'Waving', exact: true}));
      await pages[1].bringToFront();
      await pages[1].waitForFunction(() => [...document.querySelectorAll('[aria-label^="Appearance of Traveler "]')].some(el => /· Waving$/.test(el.textContent || '')), null, {timeout: 15000});
      await pages[1].screenshot({path: join(out, 'desktop-multiplayer-gesture-b.png')});
      const gestureSeen = true;
      const peerCard=panel(pages[1]).locator('article').first();
      const selectPeer=peerCard.locator('button[aria-pressed]').first();
      await clickControl(pages[1],selectPeer);
      assert.equal(await selectPeer.getAttribute('aria-pressed'),'true');
      await stepInCircle(pages[0],'east',.8,0);
      await peerCard.getByText(/0\.8 world units/).waitFor({timeout:15000});
      await pages[1].screenshot({path:join(out,'desktop-community-selected.png')});
      if (!remote) {
        await pages[1].setViewportSize({width:390,height:844});
        // The menu draws itself again for the new size, a moment later on a slow computer.
        let bounds=null;for(let i=0;i<30;i++){await pages[1].waitForTimeout(500);await peerCard.scrollIntoViewIfNeeded();bounds=await selectPeer.boundingBox();if(bounds&&bounds.x>=0&&bounds.x+bounds.width<=390&&bounds.y>=0&&bounds.y+bounds.height<=844)break}
        assert.ok(bounds&&bounds.x>=0&&bounds.x+bounds.width<=390&&bounds.y>=0&&bounds.y+bounds.height<=844,'selected traveler control must fit the mobile viewport: '+JSON.stringify(bounds));
        await pages[1].screenshot({path:join(out,'mobile-390-community-selected-viewport.png')});
        await pages[1].setViewportSize({width:1366,height:900});
      }
      // MW-05: local preview travelers are labelled as such, never as authenticated members.
      const presence = (await panel(pages[1]).locator('[aria-label^="Presence of Traveler "]').first().innerText()).trim();
      assert.equal(presence, 'Local preview · this browser only');
      // A second supported greeting after the wave.
      await openCircle(pages[0]);
      await pages[0].waitForTimeout(1300);
      await clickControl(pages[0], panel(pages[0]).getByRole('group', {name: 'Gestures'}).getByRole('button', {name: 'Heart greeting', exact: true}));
      await pages[1].bringToFront();
      await pages[1].waitForFunction(() => [...document.querySelectorAll('[aria-label^="Appearance of Traveler "]')].some(el => /· Heart greeting$/.test(el.textContent || '')), null, {timeout: 15000});
      // Synchronized movement both ways: B walks west, A sees the distance grow.
      await stepInCircle(pages[1], 'west', -.8, 0);
      await people(pages[0]);
      await panel(pages[0]).locator('article').first().getByText(/1\.6 world units/).waitFor({timeout: 15000});
      await people(pages[1]);
      // Departure: leaving sends a goodbye, so B sees it well before the 6 s stale timeout; rejoining reappears.
      await clickControl(pages[0], panel(pages[0]).getByRole('button', {name: 'Leave social room'}));
      const leftAt = Date.now();
      await pages[1].bringToFront();
      await roomCount(pages[1], 'No other travelers here yet.', 4500);
      const departureMs = Date.now() - leftAt;
      await clickControl(pages[0], panel(pages[0]).getByRole('button', {name: 'Join local social preview'}));
      await pages[1].bringToFront();
      await roomCount(pages[1], '1 nearby · 1 in this room');
      await clickControl(pages[1],panel(pages[1]).locator('article').first().getByRole('button',{name:'Block',exact:true}));
      await panel(pages[1]).getByText('No other travelers here yet.',{exact:true}).waitFor({timeout:15000});
      // A block lasts for the page session: leaving and rejoining the room does not bring the blocked traveler back.
      await clickControl(pages[1], panel(pages[1]).getByRole('button', {name: 'Leave social room'}));
      await clickControl(pages[1], panel(pages[1]).getByRole('button', {name: 'Join local social preview'}));
      await clickControl(pages[1], panel(pages[1]).getByRole('button', {name: 'People', exact: true}));
      await pages[1].waitForTimeout(3000);
      await roomCount(pages[1], '0 nearby · 0 in this room', 2000);
      // A tab that goes away (no React cleanup) says goodbye through pagehide; one that vanishes silently is still removed.
      const c = await open(context, '/sanctuary/village', 'mp-c', errors);
      await joinCircle(c, clickControl);
      await panel(c).getByText('Local preview · same browser only', {exact: true}).waitFor({timeout: 15000});
      await pages[1].bringToFront();
      await roomCount(pages[1], '1 nearby · 1 in this room', 30000);
      settleContextLoss(c);
      // The goodbye itself, read from what the tab sends so a slow runner's frames cannot blur it with the silence limit.
      const goodbyeAt = Date.now();
      const sent = await c.evaluate(() => {
        const kinds = [], proto = BroadcastChannel.prototype, post = proto.postMessage;
        proto.postMessage = function (m) { kinds.push(m?.kind); return post.call(this, m); };
        try { window.dispatchEvent(new PageTransitionEvent('pagehide', {persisted: true})); } finally { proto.postMessage = post; }
        return kinds;
      });
      assert.deepEqual(sent, ['leave'], 'a tab going away says goodbye once');
      await roomCount(pages[1], 'No other travelers here yet.', 15000);
      const goodbyeMs = Date.now() - goodbyeAt;
      // Back from the browser's page cache: present again.
      await c.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', {persisted: true})));
      await roomCount(pages[1], '1 nearby · 1 in this room', 30000);
      // A real close. Chromium may end a busy 3D tab before pagehide runs, so either the goodbye or the silence limit
      // (6 s, checked every second) removes the traveler; the rest allows for a slow runner's frames.
      const closed = c.waitForEvent('close', {timeout: 150000});
      await c.close({runBeforeUnload: true});
      await closed;
      const closedAt = Date.now();
      await roomCount(pages[1], 'No other travelers here yet.', 15000);
      const tabCloseMs = Date.now() - closedAt;
      await pages[1].screenshot({path: join(out, 'desktop-community-after-departures.png')});
      await clickControl(pages[0],panel(pages[0]).getByRole('button',{name:'Leave social room'}));
      await pages[1].setViewportSize({width: 390, height: 844});
      await checkOverflow(pages[1], 'mobile multiplayer');
      await pages[1].screenshot({path: join(out, 'mobile-390-multiplayer-b.png'), fullPage: true});
      results.multiplayer = {travelersSeeEachOther: true, chatDelivered: true, chat: chatEvidence, remoteAppearance: lookText, localPresenceLabel: presence, gestureDelivered: gestureSeen, greetingDelivered: true, movementObserved: true, movementBothWays: true, travelerSelected: true, departureMs, rejoined: true, localBlock: true, blockSurvivesRejoin: true, goodbyeMs, tabCloseMs, diagnostics, errors};
      } else {
      results.multiplayer = {travelersSeeEachOther: true, chatDelivered: true, diagnostics, errors};
      }
    } catch (e) {
      for (const [i, page] of pages.entries()) await inspectRoom(page, 'failure-' + i);
      results.multiplayerDiagnostics = diagnostics;
      results.errors.push('multiplayer failed: ' + (e instanceof Error ? e.message : String(e)));
    } finally {
      pages.forEach(settleContextLoss);
      results.errors.push(...errors);
      await context.close();
    }
  }

  // Every gallery world: wait for real geometry, follow collision-aware directions and
  // interact at a station (or enter a portal). Capture the rendered scene, not the gallery card.
  results.walks = [];
  for (const [w, h, tag] of part('gallery') ? [[1366, 900, 'desktop'], [390, 844, 'mobile-390']] : []) {
    const context = await browser.newContext({viewport: {width: w, height: h}, isMobile: w === 390, hasTouch: w === 390, deviceScaleFactor: 1});
    await seedLinenLook(context);
    for (const world of worlds) {
      const errors = [];
      let page, portal = null;
      try {
      page = await open(context, '/worlds?world=' + world.id, tag + ' ' + world.id, errors);
      await galleryWorld(page, world, 150000);
      const canvas = await observeAvatar(page, 'lemurian-linen-feminine.glb');
      await page.waitForTimeout(700);
      const renderedStart = await canvas.evaluate(el => ({x:Number(el.dataset.renderedX),z:Number(el.dataset.renderedZ),frames:Number(el.dataset.renderedWalkFrames)}));
      await canvas.screenshot({path: join(out, tag + '-' + world.id + '-arrival.png')});
      // The map, its directions and the four walking buttons stand on the world's page in the menu.
      const about = await galleryPage(page, world);
      const position = about.getByLabel('World position');
      const before = await position.textContent();
      const roleMap = about.getByRole('region', {name: 'World navigation map', exact: true});
      const navigation = page.locator('section[aria-label="World navigation map"]');
      const mapDiagnostic = await page.evaluate(() => Array.from(document.querySelectorAll('[aria-label="World navigation map"]')).map(el => ({
        tag: el.tagName, role: el.getAttribute('role'), id: el.id, selects: el.querySelectorAll('select').length, visible: el.getClientRects().length > 0
      })));
      const roleCount = await roleMap.count();
      console.log(JSON.stringify({world: world.id, viewport: tag, mapDiagnostic, roleCount}));
      assert.equal(mapDiagnostic.length, 1, world.id + ' must have one DOM navigation map: ' + JSON.stringify(mapDiagnostic));
      assert.equal(await navigation.count(), 1, world.id + ' must have one map section');
      await navigation.waitFor({state: 'visible'});
      const destination = navigation.locator('select');
      assert.equal(await destination.count(), 1, world.id + ' must have one destination control');
      assert.equal(await destination.evaluate(el => Array.from(el.labels ?? []).map(label => label.textContent.trim()).join(' ')), 'Navigation destination');
      await destination.waitFor({state: 'visible'});
      const options = await destination.locator('option').evaluateAll(nodes => nodes.map(n => n.value));
      const target = options.includes('station') ? 'station' : options.find(v => v.startsWith('gate:'));
      assert.ok(target, world.id + ' has no destination');
      await destination.selectOption(target);
      const guidance = navigation.getByRole('status', {name: 'Route guidance', exact: true});
      let steps = 0;
      for (; steps < 150; steps++) {
        const instruction = await guidance.textContent();
        if (instruction.includes('within interaction range')) break;
        const direction = instruction.match(/Follow the path (north|south|east|west)/)?.[1];
        assert.ok(direction, world.id + ' guidance: ' + instruction);
        const button = about.getByRole('button', {name: direction[0].toUpperCase() + direction.slice(1), exact: true});
        const previous = await position.textContent();
        if (steps) await press(button); else if (w === 390) await button.tap(); else await button.click(); // the first one by hand
        await page.waitForFunction(({previous}) => document.querySelector('[aria-label="World position"]')?.textContent !== previous, {previous}, {timeout: 20000});
      }
      assert.ok(steps > 0 && steps < 150 && (await position.textContent()) !== before, world.id + ' did not walk to target');
      assert.match(await guidance.textContent(), /within interaction range/);
      await checkOverflow(page, tag + ' ' + world.id);
      await land(page); // the world rests under the menu and walks there now
      await page.waitForFunction(([which, start]) => {
        const d = document.querySelector(which)?.dataset;
        return d && Math.hypot(Number(d.renderedX)-start.x, Number(d.renderedZ)-start.z) > .1 && Number(d.renderedWalkFrames) > start.frames;
      }, [SCENE, renderedStart], {timeout:30000});
      const renderedEnd = await canvas.evaluate(el => ({x:Number(el.dataset.renderedX),z:Number(el.dataset.renderedZ),frames:Number(el.dataset.renderedWalkFrames)}));
      assert.ok(Math.hypot(renderedEnd.x-renderedStart.x,renderedEnd.z-renderedStart.z) > .1, world.id + ' rendered avatar did not move');
      await canvas.screenshot({path: join(out, tag + '-' + world.id + '-walk.png')});
      if (target === 'station') {
        await hand(page, /Look at /);
        await (await galleryPage(page, world)).getByText('Field station explored. This is a practice discovery, not verified impact.').waitFor();
      } else {
        const next = worlds.find(v => v.id === target.slice(5));
        assert.ok(next);
        const disposedBefore = contextLoss.get(page).intentional;
        await hand(page, new RegExp('To ' + escaped(next.title)));
        await galleryWorld(page, next, 150000);
        // The next world must render with its own live renderer, and the previous world's renderer
        // must be released as an intentional (detached) disposal, not lost while on screen.
        const arrival = await observeAvatar(page, 'lemurian-linen-feminine.glb');
        await arrival.screenshot({path: join(out, tag + '-' + world.id + '-portal-' + next.id + '.png')});
        for (let i = 0; i < 50 && contextLoss.get(page).intentional === disposedBefore; i++) await page.waitForTimeout(200);
        assert.ok(contextLoss.get(page).intentional > disposedBefore, world.id + ' portal did not release the previous renderer');
        portal = {to: next.id, previousRendererDisposed: true, nextRendererRendering: true};
      }
      results.walks.push({tag, world: world.id, steps, target, renderedStart, renderedEnd, portal, errors});
      } catch(e) {
        const seen = await page?.evaluate(() => { const m = window.__lemuriaMenu; return JSON.stringify({menu: m ? m.part : 'none', over: m?.over, pad: !!document.querySelector('.gallery-pad'), paused: !!document.querySelector('[data-world-input="paused"]'), text: document.body.innerText.slice(0, 160)}); }).catch(() => 'no answer');
        results.errors.push(tag + ' ' + world.id + ' walk failed: ' + (e instanceof Error ? e.message : String(e)) + ' The page: ' + seen);
      } finally {
        if (page) settleContextLoss(page);
        results.errors.push(...errors);
        await page?.close();
      }
    }
    await context.close();
  }
  // L-06 consent voice in the same-browser preview, with deterministic fake media (Chromium's
  // fake device). This proves consent flow and track handling, not a real call between people.
  if (!remote && process.env.LEMURIA_PR_FEATURES !== 'skip' && part('voice')) {
    const voiceBrowser = patient(await chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream']}));
    const context = await voiceBrowser.newContext({viewport: {width: 1366, height: 900}, permissions: ['microphone']});
    await seedLinenLook(context);
    await context.addInitScript(() => {
      const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      window.__mics = []; window.__micMode = 'ok'; window.__micRequests = 0;
      navigator.mediaDevices.getUserMedia = async (c) => {
        window.__micRequests++;
        if (window.__micMode === 'deny') throw new DOMException('Simulated denial', 'NotAllowedError');
        // The test releases this barrier only after the user cancels a genuinely pending
        // request; runner slowness cannot accidentally resolve the request before cancellation.
        if (window.__micMode === 'delay') await new Promise(r => { window.__releaseMic = r; });
        const s = await real(c); window.__mics.push(s); return s;
      };
    });
    const errors = [];
    const pages = [];
    const panel = social;
    const click = async (page, locator) => { await page.bringToFront(); await locator.waitFor({state: 'visible', timeout: 30000}); await locator.evaluate(el => el.scrollIntoView({block: 'center', behavior: 'instant'})); await locator.click({timeout: 90000}); }; // as clickControl: software-rendered 3D tabs share the runner
    const status = (page, text) => panel(page).getByText(text, {exact: typeof text === 'string'}).first().waitFor({timeout: 30000});
    const tracks = page => page.evaluate(() => window.__mics.map(s => s.getAudioTracks().map(t => ({state: t.readyState, enabled: t.enabled}))).flat());
    const voice = {};
    let voiceStep = 'join';
    try {
      for (const label of ['voice-a', 'voice-b']) {
        const page = await open(context, '/sanctuary/village', label, errors);
        pages.push(page);
        await joinCircle(page, click);
        await panel(page).getByRole('button', {name: 'Leave social room'}).waitFor({timeout: 15000});
        await click(page, panel(page).getByRole('button', {name: 'People', exact: true}));
      }
      const [a, b] = pages;
      let sentAt = 0;
      const invite = async (notBefore = 0) => {
        // Receiving an invite requires the sender to exist in the recipient's nearby roster.
        // Wait for both connected views and for the previous call's cleanup, not just A's button.
        for (const page of [b, a]) {
          await page.bringToFront();
          await status(page, 'Local preview · same browser only');
          await panel(page).getByRole('button', {name: 'People', exact: true, pressed: true}).waitFor({timeout: 30000});
          await status(page, '1 nearby · 1 in this room');
          await panel(page).getByRole('button', {name: 'Voice invite', exact: true, disabled: false}).waitFor({timeout: 30000});
        }
        // An invitation lapses after 30 s. A slow runner can need longer than that for one press: then it is sent again, as
        // a person would. Any other failure of the press still counts, and so does a third lapse.
        for (let time = 1; ; time++) {
          await click(a, panel(a).getByRole('button', {name: 'Voice invite', exact: true, disabled: false}));
          sentAt = Date.now();
          await status(a, 'Invitation sent; waiting for consent');
          await b.bringToFront();
          const accept = panel(b).getByRole('button', {name: 'Accept and enable microphone'});
          try {
            await status(b, 'Voice invitation');
            const seen = await b.waitForFunction(() => { const e = [...document.querySelectorAll('button')].find(x => /^Accept and enable microphone$/.test(x.textContent)), r = e?.getBoundingClientRect(); if (!r) return null; const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return {button: top === e, under: (top?.textContent ?? '').slice(0, 40), top: Math.round(r.top), high: innerHeight}; }, null, {timeout: 30000}).then(h => h.jsonValue());
            assert.ok(seen.button, 'the voice invitation can be pressed without scrolling: ' + JSON.stringify(seen));
            await b.waitForTimeout(Math.max(0, notBefore - (Date.now() - sentAt)));
            await click(b, accept);
            break;
          } catch (e) {
            if (e instanceof assert.AssertionError || time === 3 || Date.now() - sentAt < 30000 || await accept.count()) throw e;
          }
        }
      };
      // 1. Consent on both ends, connect, mute/unmute, end.
      voiceStep = '1 consent, connect, mute, end';
      assert.equal(await a.evaluate(()=>window.__micRequests),0,'no mic on join');
      assert.equal(await b.evaluate(()=>window.__micRequests),0,'no mic on join');
      // The yes gives the inviter 30 s more. Not before 6 s, so that the press below is past the invitation's own
      // 30 s and still well inside the inviter's. After an instant yes, the inviter's time ended before the press.
      await invite(6000);
      assert.equal(await a.evaluate(()=>window.__micRequests),0,'inviter has not consented to mic yet');
      // The invitation itself lapses after 30 s, but an accepted one must not: the inviter still has to press the button.
      await status(a, /^Peer accepted/);
      await a.waitForTimeout(Math.max(0, 31000 - (Date.now() - sentAt)));
      await click(a, panel(a).getByRole('button', {name: 'Enable microphone and connect'}));
      await status(a, 'Voice connected'); await status(b, 'Voice connected');
      assert.ok((await tracks(a)).some(t => t.state === 'live') && (await tracks(b)).some(t => t.state === 'live'), 'live microphone tracks');
      await click(a, panel(a).getByRole('button', {name: 'Mute', exact: true}));
      const mutedTracks=(await tracks(a)).filter(t=>t.state==='live');
      assert.ok(mutedTracks.length>0 && mutedTracks.every(t=>!t.enabled), 'muted live track disabled');
      await click(a, panel(a).getByRole('button', {name: 'Unmute', exact: true}));
      const unmutedTracks=(await tracks(a)).filter(t=>t.state==='live');
      assert.ok(unmutedTracks.length>0 && unmutedTracks.every(t=>t.enabled), 'unmuted live track enabled');
      await a.screenshot({path: join(out, 'desktop-voice-connected-a.png')});
      await click(a, panel(a).getByRole('button', {name: 'End / decline voice'}));
      await status(a, 'Voice off'); await status(b, /^Voice (off|ended)$/);
      await a.waitForFunction(() => window.__mics.every(s => s.getTracks().every(t => t.readyState === 'ended')), null, {timeout: 10000});
      await b.waitForFunction(() => window.__mics.every(s => s.getTracks().every(t => t.readyState === 'ended')), null, {timeout: 10000});
      voice.connectedMuteEnd = true;
      // 2. Simulated permission denial is reported as such, not as a generic failure.
      voiceStep = '2 permission denied';
      await b.evaluate(() => { window.__micMode = 'deny'; });
      await invite();
      await status(b, /^Microphone permission denied/);
      await status(a, 'Voice off');
      voice.denied = true;
      // 3. Cancel while permission is pending: the late microphone is released at once.
      voiceStep = '3 cancel during permission';
      await b.evaluate(() => { window.__micMode = 'delay'; window.__mics = []; });
      await invite();
      await b.waitForFunction(() => typeof window.__releaseMic === 'function', null, {timeout: 15000});
      await status(b, 'Requesting microphone');
      await click(b, panel(b).getByRole('button', {name: 'End / decline voice'}));
      await status(b, /^(Voice off|Call cancelled)$/);
      await status(a, 'Voice off');
      await b.evaluate(() => { const release = window.__releaseMic; delete window.__releaseMic; release(); });
      await b.waitForFunction(()=>window.__mics.length>0&&window.__mics.every(s=>s.getTracks().length>0&&s.getTracks().every(t=>t.readyState==='ended')),null,{timeout:15000});
      await status(b, /^(Voice off|Call cancelled)$/);
      voice.cancelledDuringPermission = true;
      // 4. Leaving the room ends voice and releases tracks.
      voiceStep = '4 leave ends voice';
      await b.evaluate(() => { window.__micMode = 'ok'; });
      await invite();
      await click(a, panel(a).getByRole('button', {name: 'Enable microphone and connect'}));
      await status(a, 'Voice connected'); await status(b,'Voice connected');
      await click(b, panel(b).getByRole('button', {name: 'Leave social room'}));
      await a.waitForFunction(() => window.__mics.every(s => s.getTracks().every(t => t.readyState === 'ended')), null, {timeout: 15000});
      await b.waitForFunction(()=>window.__mics.length>0&&window.__mics.every(s=>s.getTracks().every(t=>t.readyState==='ended')),null,{timeout:15000});
      voice.endsOnLeave = true;
      results.voice = {...voice, media: 'Chromium fake device; simulated denial; not a real call', errors};
    } catch (e) {
      // Name the step and what each tab's social panel said, so a failure is diagnosable from the log alone.
      const states = await Promise.all(pages.map(p => panel(p).innerText({timeout: 2000}).then(t => t.replace(/\s+/g, ' ').slice(-400)).catch(() => 'unavailable')));
      results.voiceFailure = {step: voiceStep, panels: states};
      results.errors.push('voice failed at step ' + voiceStep + ': ' + (e instanceof Error ? e.message : String(e)));
    } finally {
      pages.forEach(settleContextLoss);
      results.errors.push(...errors);
      await context.close();
      await voiceBrowser.close();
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
const bad = only ? results.errors.length > 0 : results.errors.length > 0 || results.pages.some((p) => p.overflow > 2) || !results.avatar || results.avatar.playback?.length !== 26 || results.avatar.parity?.length !== 2 || !results.multiplayer || (!remote && process.env.LEMURIA_PR_FEATURES !== 'skip' && !results.voice) || results.walks?.length !== 14 || results.performance?.length !== 4 || (process.env.LEMURIA_PR_FEATURES !== 'skip' && (results.portalHud?.length !== 2 || !results.journey || results.journey.skipped || !results.journeyMobile || !(results.village?.length === 2 && results.village.every(v => v.quest?.length === 6 && v.rest?.sat && v.rest?.meditated && (v.tag === 'desktop' || v.stick) && v.run))));
process.exit(bad ? 1 : 0);
