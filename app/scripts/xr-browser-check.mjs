// L-07 browser acceptance for AR/VR. Serves the built app, injects scripts/xr-emulator.js (a
// deterministic WebXR runtime) and drives the real WorldXR -> three.js WebXRManager ->
// SanctuaryXRStage path in desktop Chromium.
// This proves session lifecycle, permission handling, input mapping and reference-space maths.
// It is NOT a headset or phone test: no real tracking, optics, camera passthrough or comfort.
// Physical-device acceptance is a separate manual procedure (see the L-07 PR).
// Usage (after `npm run assets && npm run build`): node scripts/xr-browser-check.mjs [words in a scenario's name]
// Parts can run side by side when each has its own XR_CHECK_PORT and its own words.
// XR_CHECK_VIDEO=<folder> also records each scenario. Such a film shows the scripted runtime, not a headset.
import {createServer} from 'node:http';
import {existsSync, mkdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {extname, join, normalize} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import * as ui from './menu-kit.mjs';

const app = fileURLToPath(new URL('..', import.meta.url));
const dist = join(app, 'dist'), out = join(app, 'test-results/browser');
mkdirSync(out, {recursive: true});
const types = {'.html': 'text/html', '.js': 'text/javascript','.wasm':'application/wasm', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.png': 'image/png', '.txt': 'text/plain'};
const port = Number(process.env.XR_CHECK_PORT ?? 4174), base = 'http://localhost:' + port;
const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  let file = normalize(join(dist, decodeURIComponent(url.pathname)));
  if (!file.startsWith(dist + '/') || !existsSync(file) || statSync(file).isDirectory()) {
    if (extname(url.pathname)) { res.writeHead(404); res.end('Missing asset'); return; }
    file = join(dist, 'index.html');
  }
  res.writeHead(200, {'content-type': types[extname(file)] ?? 'application/octet-stream'});
  res.end(readFileSync(file));
}).listen(port);

const emulator = join(app, 'scripts/xr-emulator.js');
const worlds = JSON.parse(readFileSync(join(app, 'src/worlds/seven-worlds/data/seven-worlds.v1.json'), 'utf8')).worlds;
const browser = await chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const results = [], only = process.argv.slice(2).map((w) => w.toLowerCase());
const ignorable = (t) => /GPU stall due to ReadPixels|Failed to load resource.*favicon/i.test(t);

/** A first game opens on the story's prologue, a sheet over everything; these scenarios are about the headset. */
const noPrologue = async (page) => { const intro = page.getByTestId('tale-intro'); if (!await intro.waitFor({timeout: 5000}).then(() => true, () => false)) return; await page.getByRole('option', {name: 'Skip the prologue'}).click(); await intro.waitFor({state: 'detached', timeout: 30000}); };
async function scenario(name, fn, {width = 1280, height = 900, config = {}, route = '/sanctuary/village'} = {}) {
  if (only.length && !only.some((w) => name.toLowerCase().includes(w))) return;
  const context = await browser.newContext({viewport: {width, height}, ...(process.env.XR_CHECK_VIDEO ? {recordVideo: {dir: process.env.XR_CHECK_VIDEO, size: {width, height}}} : {})});
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !ignorable(m.text())) errors.push(m.text()); });
  await page.addInitScript({path: emulator});
  await page.addInitScript((c) => window.__xr.set(c), config);
  const started = Date.now();
  try {
    await page.goto(base + route, {waitUntil: 'domcontentloaded'});
    await fn(page);
    const log = await page.evaluate(() => window.__xr.log);
    // Policy invariants for every scenario.
    assert.equal(log.getUserMedia, 0, 'no camera/microphone request');
    assert.equal(log.geolocation, 0, 'no location request');
    assert.ok(log.activeMax <= 1, 'never more than one immersive session');
    for (const r of log.requests) assert.equal(r.activation, true, 'sessions are only requested from a user gesture');
    assert.deepEqual(errors, [], 'no page errors');
    results.push({name, ok: true, ms: Date.now() - started, sessions: log.sessions, ended: log.ended});
    console.log('  ✓', name);
  } catch (e) {
    await page.screenshot({path: join(out, 'xr-fail-' + name.replace(/\W+/g, '-') + '.png')}).catch(() => {});
    results.push({name, ok: false, error: String(e?.message ?? e), errors});
    console.log('  ✗', name, '\n    ', e?.message ?? e, errors.length ? '\n     page errors: ' + errors.join(' | ') : '');
  } finally {
    const video = page.video(); await context.close();
    if (video) await video.saveAs(join(process.env.XR_CHECK_VIDEO, name.replace(/\W+/g, '-').toLowerCase().slice(0, 60) + '.webm')).then(() => video.delete());
  }
}

const xrButton = (page, label) => page.getByRole('button', {name: label, exact: true});
const trackingStatus = (page) => page.getByRole('status', {name: 'Immersive tracking status'});
const log = (page) => page.evaluate(() => window.__xr.log);
// AR and VR keep a sheet of their own over the land. A player opens it in the game menu: Settings, Comfort, then its row.
/** The world has handed itself to the menu: its goal stands at the top left. */
const land = (page) => page.waitForFunction(() => { const m = window.__lemuriaMenu, g = m?.part === 'hud' && m.root.querySelector('.goal'); return g && !g.hidden && g.textContent.trim(); }, null, {timeout: 120000});
async function openSheet(page, option, sheet) {
  await land(page); await ui.show(page, 'settings', 'comfort');
  const b = page.locator('.nm-menu .opt').filter({hasText: option}).locator('button').first();
  await b.waitFor({state: 'attached', timeout: 30000}); await b.evaluate((e) => e.click());
  await ui.walking(page); await page.getByRole('dialog', {name: sheet, exact: true}).waitFor({timeout: 30000});
}
const earthSheet = (page) => openSheet(page, 'Virtual reality', 'Virtual reality');
async function sanctuaryReady(page) {
  await openSheet(page, 'This village in AR or VR', 'AR and VR');
  await xrButton(page, 'VR preview').waitFor({timeout: 30000});
  await page.waitForFunction(() => [...document.querySelectorAll('button')].some((b) => b.textContent === 'VR preview' && !b.disabled), null, {timeout: 30000});
}
async function enter(page, label) {
  const before = (await log(page)).requests.length;
  await xrButton(page, label).click();
  await page.getByRole('dialog', {name: /^Start /}).waitFor();
  assert.equal((await log(page)).requests.length, before, 'no session request before the person confirms');
  await page.getByRole('button', {name: 'Allow and start'}).click();
}
async function waitActive(page) {
  await page.waitForSelector('[data-xr-state="active"]', {timeout: 15000});
  await page.waitForFunction(() => window.__xr.log.frames > 10, null, {timeout: 90000}); // as for Living Earth: a slow machine draws a picture every one or two seconds
}
async function exitXR(page, ms = 10000) {
  await page.getByRole('button', {name: 'Exit immersive mode'}).click();
  await page.waitForSelector('[data-xr-state="idle"]', {timeout: ms, state: 'attached'});// Living Earth puts its sheet away once the session has begun
}
const statusText = (page) => trackingStatus(page).textContent();
// The status must change within the longer of `timeout` and 6 XR frames: under software rendering a mocked
// stereo session over the full village can take seconds per frame, and the app reacts on its next XR frame.
async function waitStatus(page, re, timeout = 5000) {
  await page.evaluate(() => { window.__statusWait = undefined; });
  try {
    await page.waitForFunction(({src, timeout}) => {
      const w = window, now = performance.now(), frames = w.__xr?.log.frames ?? 0;
      w.__statusWait ??= {src, start: now, frames};
      if (w.__statusWait.src !== src) w.__statusWait = {src, start: now, frames};
      if (new RegExp(src).test(document.querySelector('[aria-label="Immersive tracking status"]')?.textContent ?? '')) { w.__statusWait = undefined; return true; }
      if (now - w.__statusWait.start > timeout && frames - w.__statusWait.frames >= 6) throw new Error('status did not change within ' + timeout + ' ms and 6 XR frames (' + Math.round((now - w.__statusWait.start) / Math.max(1, frames - w.__statusWait.frames)) + ' ms per XR frame)');
      return false;
    }, {src: re.source, timeout}, {timeout: 120000, polling: 100});
  } catch (e) {
    const actual = await page.evaluate(() => document.querySelector('[aria-label="Immersive tracking status"]')?.textContent ?? '(no status element)');
    const detail = String(e instanceof Error ? e.message : e).split('\n').find(l => l.includes('XR frame')) ?? '';
    throw new Error(`status did not match ${re} within ${timeout} ms; it reads: "${actual}"${detail ? ' (' + detail.trim() + ')' : ''}`);
  }
}
// Arms the status wait before the action, so a briefly held one-off message cannot be missed on a slow renderer.
async function statusAfter(page, re, action, timeout = 8000) { const seen = waitStatus(page, re, timeout); await action(); await seen; }
const viewer = (page) => page.evaluate(() => window.__xr.viewerIn());
const frames = (page, n = 6) => page.evaluate((n) => new Promise((r) => { const start = window.__xr.log.frames; const tick = () => window.__xr.log.frames >= start + n ? r() : requestAnimationFrame(tick); tick(); }), n);

console.log('L-07 mocked-WebXR browser acceptance (' + base + ')');

await scenario('no WebXR: accessible fallback, nothing requested', async (page) => {
  await page.getByRole('dialog', {name: 'AR and VR', exact: true}).waitFor({timeout: 60000}); // the address opens the sheet by itself
  await page.getByRole('button', {name: 'VR preview', exact: true}).waitFor({timeout: 30000});
  await page.waitForTimeout(500);
  assert.equal(await xrButton(page, 'VR preview').isDisabled(), true);
  assert.equal(await xrButton(page, 'Place sanctuary in AR').isDisabled(), true);
  await page.getByText(/Immersive mode unavailable here/).waitFor();
  await page.getByText(/Ways to explore on this device · suggested:/).click();
  const items = await page.getByRole('list', {name: 'Spatial access options'}).getByRole('listitem').allTextContents();
  assert.ok(items.some((t) => /available/.test(t) && /3D|browser/i.test(t)), 'a browser route is always listed: ' + items.join(' / '));
  assert.equal((await log(page)).requests.length, 0);
}, {route: '/sanctuary/village#sanctuary-xr', config: {vr: false, ar: false}});

await scenario('confirm step: cancel requests nothing', async (page) => {
  await sanctuaryReady(page);
  await xrButton(page, 'VR preview').click();
  const dialog = page.getByRole('dialog', {name: 'Start VR preview'});
  await dialog.getByText(/No microphone, camera image or location is requested/).waitFor();
  await dialog.getByRole('button', {name: 'Cancel'}).click();
  await page.waitForTimeout(300);
  assert.equal((await log(page)).requests.length, 0);
  assert.equal(await page.getByRole('dialog', {name: /^Start /}).count(), 0);
  // The sheet closes, and the menu's own buttons for walking are back.
  await page.getByRole('button', {name: 'Close this panel'}).click();
  await page.getByRole('dialog', {name: 'AR and VR'}).waitFor({state: 'hidden'}); await land(page);
});

await scenario('permission denied: nothing enabled, retry possible', async (page) => {
  await sanctuaryReady(page);
  await enter(page, 'VR preview');
  await page.getByRole('alert').filter({hasText: 'Permission was not granted'}).waitFor();
  const l = await log(page);
  assert.equal(l.requests.length, 1); assert.equal(l.sessions, 0);
  assert.equal(await page.locator('[data-xr-state]').getAttribute('data-xr-state'), 'idle');
  assert.equal(await xrButton(page, 'VR preview').isDisabled(), false, 'can retry after denial');
  await page.evaluate(() => window.__xr.set({deny: false}));
  await enter(page, 'VR preview'); await waitActive(page); await exitXR(page);
}, {config: {deny: true}});

await scenario('interrupted initialization: session ended during setup', async (page) => {
  await sanctuaryReady(page);
  await enter(page, 'VR preview');
  await page.getByRole('alert').filter({hasText: /interrupted|ended/i}).waitFor({timeout: 10000}).catch(async () => {
    // The end may arrive after setSession resolved; then the session simply returns to the browser.
    await page.getByRole('status', {name: 'Immersive session notice'}).waitFor({timeout: 5000});
  });
  await page.waitForSelector('[data-xr-state="idle"]');
  const l = await log(page);
  assert.equal(l.sessions, l.ended, 'every session ended');
  assert.equal(await page.getByRole('button', {name: 'Exit immersive mode'}).count(), 0);
  assert.equal(await xrButton(page, 'VR preview').isDisabled(), false);
}, {config: {endDuringSetup: true}});

await scenario('stale session: page left while permission prompt pending', async (page) => {
  await sanctuaryReady(page);
  await enter(page, 'VR preview');
  await page.waitForFunction(() => window.__xr.state.held !== null);
  // Client-side navigation unmounts the world while the browser prompt is still open.
  await page.evaluate(() => { history.pushState({}, '', '/'); dispatchEvent(new PopStateEvent('popstate')); });
  await page.waitForTimeout(500);
  await page.evaluate(() => window.__xr.release());
  await page.waitForFunction(() => window.__xr.log.ended === 1, null, {timeout: 30000});
  const l = await log(page);
  assert.equal(l.sessions, 1); assert.equal(l.ended, 1, 'orphaned session ended immediately');
  assert.equal(l.frames, 0, 'orphaned session never rendered');
}, {config: {hold: true}});

await scenario('VR lifecycle, comfort, tracking and exit (desktop)', async (page) => {
  await sanctuaryReady(page);
  await enter(page, 'VR preview');
  await waitActive(page);
  const l = await log(page);
  assert.deepEqual(l.requests[0].init, {requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking'], domOverlay: false});
  await waitStatus(page, /VR tracking active/);
  await page.screenshot({path: join(out, 'xr-vr-sanctuary-desktop.png')});
  // Snap turn right: one 30° step per flick about the head; head position unchanged.
  await page.evaluate(() => window.__xr.setInputs([{handedness: 'right', origin: {x: .2, y: 1.2, z: 0}, dir: {x: 0, y: -.5, z: -1}, axes: [0, 0, 0, 0], buttons: [false, false, false, false]}, {handedness: 'left', origin: {x: -.2, y: 1.2, z: 0}, dir: {x: 0, y: -.5, z: -1}, axes: [0, 0, 0, 0]}]));
  await frames(page);
  const v0 = await viewer(page);
  await page.evaluate(() => window.__xr.updateInput(0, {axes: [0, 0, .95, 0]})); await frames(page, 10);
  const v1 = await viewer(page);
  assert.ok(Math.abs(v1.yawDeg - (v0.yawDeg - 30)) < .01, `right flick turns 30° right: ${v0.yawDeg} -> ${v1.yawDeg}`);
  assert.ok(Math.abs(v1.x - v0.x) < 1e-6 && Math.abs(v1.z - v0.z) < 1e-6, 'turn pivots about the head');
  await frames(page, 10);
  assert.ok(Math.abs((await viewer(page)).yawDeg - v1.yawDeg) < .01, 'held stick does not repeat');
  await page.evaluate(() => window.__xr.updateInput(0, {axes: [0, 0, 0, 0]})); await frames(page);
  await page.evaluate(() => window.__xr.updateInput(0, {axes: [0, 0, .95, 0]})); await frames(page, 10);
  assert.ok(Math.abs((await viewer(page)).yawDeg - (v0.yawDeg - 60)) < .01, 'second flick turns again');
  await page.evaluate(() => window.__xr.updateInput(0, {axes: [0, 0, 0, 0]}));
  // Re-centre (right stick press) restores the original facing.
  await statusAfter(page, /Re-centred/, async () => { await page.evaluate(() => window.__xr.updateInput(0, {buttons: [false, false, false, true]})); await frames(page, 4); });
  await page.evaluate(() => window.__xr.updateInput(0, {buttons: [false, false, false, false]}));
  assert.ok(Math.abs((await viewer(page)).yawDeg - v0.yawDeg) < .01, 're-centre restores facing');
  // The flat offset never chains: every space is derived from the base space.
  assert.ok((await log(page)).offsets.every((o) => Number.isFinite(o.x) && Number.isFinite(o.yawDeg)));
  // Tracking loss and recovery; 3DoF fallback; system pause.
  await page.evaluate(() => window.__xr.setTracking('lost')); await waitStatus(page, /Headset tracking lost/);
  await page.evaluate(() => window.__xr.setTracking('tracked')); await waitStatus(page, /VR tracking active|Re-centred/);
  await page.evaluate(() => window.__xr.setTracking('emulated')); await waitStatus(page, /Position tracking limited/);
  await page.evaluate(() => window.__xr.setTracking('tracked')); await waitStatus(page, /VR tracking active/);
  await page.evaluate(() => window.__xr.visibility('visible-blurred')); await waitStatus(page, /paused/);
  await page.evaluate(() => window.__xr.visibility('visible')); await waitStatus(page, /VR tracking active/);
  // A physical jump of several metres is re-anchored, not walked.
  await page.evaluate(() => window.__xr.setHead({x: 6, z: -6})); await frames(page, 6);
  await page.evaluate(() => window.__xr.setHead({x: 0, z: 0})); await frames(page, 6);
  // Exit returns to browser gameplay with focus on the immersive controls.
  await exitXR(page);
  await page.getByRole('status', {name: 'Immersive session notice'}).filter({hasText: /back in the browser view/}).waitFor();
  assert.equal(await page.getByRole('status', {name: 'Immersive tracking status'}).count(), 0);
  assert.equal(await xrButton(page, 'VR preview').isDisabled(), false);
  assert.ok(await page.evaluate(() => document.activeElement?.tagName === 'BUTTON'), 'focus returned to a control');
  const f = (await log(page)).frames; await page.waitForTimeout(300);
  assert.equal((await log(page)).frames, f, 'no XR frames after exit');
  // Re-entry works three times without leaking sessions.
  for (let i = 0; i < 3; i++) { await enter(page, 'VR preview'); await waitActive(page); await exitXR(page); }
  const end = await log(page);
  assert.equal(end.sessions, 4); assert.equal(end.ended, 4); assert.equal(end.activeMax, 1);
});

await scenario('VR seated mode raises the eye point', async (page) => {
  await sanctuaryReady(page);
  await ui.open(page, 'settings', 'account', 'sanctuary-comfort');
  await page.getByLabel(/Seated mode/).check();
  await ui.walk(page); // back on the land, where the sheet is still open
  await enter(page, 'VR preview'); await waitActive(page); await frames(page, 4);
  const v = await viewer(page);
  assert.ok(Math.abs(v.y - (1.6 + .45)) < 1e-3, 'seated lift applied: ' + v.y);
  await waitStatus(page, /seated/);
  await exitXR(page);
  // The setting persists on this device only.
  assert.match(await page.evaluate(() => localStorage.getItem('lemuria.xr-comfort.v1')), /"seated":true/);
});

await scenario('AR placement, gestures, tracking recovery and cleanup (390 px)', async (page) => {
  await sanctuaryReady(page);
  await enter(page, 'Place sanctuary in AR');
  await waitActive(page);
  const l = await log(page);
  assert.deepEqual(l.requests[0].init, {requiredFeatures: ['local', 'hit-test'], optionalFeatures: ['dom-overlay'], domOverlay: true});
  await page.getByRole('status', {name: 'AR overlay status'}).filter({hasText: 'On-screen controls are available'}).waitFor();
  await waitStatus(page, /Scan a level surface/);
  // A wall is rejected; a level surface is accepted.
  await page.evaluate(() => window.__xr.setHit([1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, -1, 1])); await frames(page);
  await waitStatus(page, /Scan a level surface/);
  await page.evaluate(() => window.__xr.setHit([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, .1, -.8, -1, 1])); await waitStatus(page, /Level surface found; select to place/);
  await page.evaluate(() => window.__xr.setInputs([{targetRayMode: 'screen', origin: {x: 0, y: 0, z: 0}, dir: {x: 0, y: -.6, z: -1}, axes: [0, 0]}]));
  await frames(page);
  await statusAfter(page, /Model placed/, () => page.evaluate(() => window.__xr.select(0)));
  await page.screenshot({path: join(out, 'xr-ar-sanctuary-390.png')});
  // Two-finger pinch out scales up; twist rotates.
  const before = await page.getByText(/^AR scale 1:/).textContent();
  await page.evaluate(() => window.__xr.setInputs([{targetRayMode: 'screen', axes: [-.1, 0]}, {targetRayMode: 'screen', axes: [.1, 0]}]));
  await frames(page, 3);
  for (const d of [.12, .14, .16]) { await page.evaluate((d) => { window.__xr.updateInput(0, {axes: [-d, 0]}); window.__xr.updateInput(1, {axes: [d, 0]}); }, d); await frames(page, 2); }
  await page.waitForFunction((b) => document.body.innerText.match(/AR scale 1:\d+/)?.[0] !== b.match(/AR scale 1:\d+/)?.[0], before);
  const after = await page.getByText(/^AR scale 1:/).textContent();
  assert.ok(Number(after.match(/1:(\d+)/)[1]) < Number(before.match(/1:(\d+)/)[1]), `pinch out enlarges the model: ${before} -> ${after}`);
  await page.evaluate(() => { window.__xr.updateInput(0, {axes: [-.16 * Math.cos(.3), -.16 * Math.sin(.3)]}); window.__xr.updateInput(1, {axes: [.16 * Math.cos(.3), .16 * Math.sin(.3)]}); }); await frames(page, 3);
  assert.notEqual(await page.getByLabel('AR model rotation').inputValue(), '0', 'twist rotates the model');
  // Lifting fingers is not a placement.
  await page.evaluate(() => { window.__xr.setInputs([{targetRayMode: 'screen', axes: [0, 0]}]); window.__xr.select(0); });
  // Tracking loss hides the model; recovery shows it again; an origin reset asks for a rescan.
  await page.evaluate(() => window.__xr.setTracking('lost')); await waitStatus(page, /Tracking lost/);
  await page.evaluate(() => window.__xr.setTracking('tracked')); await waitStatus(page, /reposition/);
  await page.evaluate(() => window.__xr.resetSpace()); await waitStatus(page, /Tracking origin changed|Scan a level surface/);
  await page.getByRole('button', {name: 'Clear AR placement'}).click(); await waitStatus(page, /Scan a level surface|select to place/);
  await exitXR(page);
  const end = await log(page);
  assert.equal(end.hitSourcesCreated, 1); assert.equal(end.hitSourcesCancelled, 1, 'hit-test source released on exit');
}, {width: 390, height: 844});

await scenario('AR without DOM overlay is reported honestly', async (page) => {
  await sanctuaryReady(page);
  await enter(page, 'Place sanctuary in AR'); await waitActive(page);
  await page.getByRole('status', {name: 'AR overlay status'}).filter({hasText: 'not available'}).waitFor();
  await exitXR(page);
}, {config: {domOverlay: false}});

// SevenWorlds: teleport through the world and use a portal from inside VR, which must end the
// session cleanly and continue in the browser view at the destination.
await scenario('VR teleport and portal travel return to browser gameplay (seven worlds)', async (page) => {
  const w = worlds[0];
  const gates = w.portals.map((g, i) => ({...g, i, d: Math.hypot(g.x - w.spawn.x, g.z - w.spawn.z)})).sort((a, b) => a.d - b.d);
  const gate = gates[0], destination = worlds.find((v) => v.id === gate.to);
  // The world fills the screen; its page with AR and VR is a row of the map. The session belongs to that page, so it stays open.
  await land(page); await ui.open(page, 'map', 'study', 'gallery-page');
  await page.getByRole('status', {name: 'World render status'}).filter({hasText: 'World geometry loaded'}).waitFor({timeout: 60000});
  await page.waitForFunction(() => [...document.querySelectorAll('button')].some((b) => b.textContent === 'VR preview' && !b.disabled), null, {timeout: 30000});
  await enter(page, 'VR preview'); await waitActive(page);
  const position = async () => { const t = await page.locator('[aria-label="World position"]').textContent(); const [x, z] = t.match(/-?\d+\.\d+/g).map(Number); return {x, z}; };
  const head = {x: 0, z: 0};
  await page.evaluate(() => window.__xr.setInputs([{handedness: 'right', origin: {x: 0, y: 1.2, z: 0}, dir: {x: 0, y: -.5, z: -1}, axes: [0, 0, 0, 0]}]));
  await frames(page, 10);
  // Teleport toward the portal in steps, aiming each ray at a ground point in tracking space.
  for (let step = 0; step < 20; step++) {
    const p = await position();
    const dist = Math.hypot(gate.x - p.x, gate.z - p.z);
    if (dist < 3) break;
    let moved = false;
    for (const [angle, len] of [[0, 3], [.5, 3], [-.5, 3], [1, 2], [-1, 2], [1.6, 2], [-1.6, 2]]) {
      const a = Math.atan2(gate.z - p.z, gate.x - p.x) + angle;
      const target = {x: p.x + Math.cos(a) * Math.min(len, dist - 2), z: p.z + Math.sin(a) * Math.min(len, dist - 2)};
      const ref = {x: target.x + head.x - p.x, z: target.z + head.z - p.z};
      await page.evaluate((r) => window.__xr.updateInput(0, {origin: {x: 0, y: 1.2, z: 0}, dir: {x: r.x, y: -1.2, z: r.z}}), ref);
      await frames(page, 3);
      await page.evaluate(() => window.__xr.select(0));
      await frames(page, 8);
      const q = await position();
      if (Math.hypot(q.x - p.x, q.z - p.z) > .5) { moved = true; break; }
    }
    assert.ok(moved, 'teleport made progress toward ' + JSON.stringify(gate));
  }
  const p = await position();
  assert.ok(Math.hypot(gate.x - p.x, gate.z - p.z) < 3.5, 'reached the portal by teleport');
  await page.screenshot({path: join(out, 'xr-vr-teleport-desktop.png')});
  const ref = {x: gate.x + head.x - p.x, z: gate.z + head.z - p.z};
  await page.evaluate((r) => window.__xr.updateInput(0, {origin: {x: 0, y: 1.2, z: 0}, dir: {x: r.x, y: .3, z: r.z}}), ref);
  await frames(page, 3);
  await page.evaluate(() => window.__xr.select(0));
  await page.waitForSelector('[data-xr-state="idle"]', {timeout: 10000});
  await page.getByRole('status', {name: 'World render status'}).filter({hasText: destination.title}).waitFor({timeout: 60000});
  const l = await log(page);
  assert.equal(l.sessions, 1); assert.equal(l.ended, 1);
  assert.equal(await page.getByRole('button', {name: 'Exit immersive mode'}).count(), 0);
}, {route: '/worlds'});

// L65-XR: the open land itself in a headset. Same place, same save and the game's own ground, not a separate scene.
await scenario('Living Earth: enter VR where you stand, teleport, turn, step, use, exit and return', async (page) => {
  const st = () => page.evaluate(() => { const s = window.__livingEarth; return {x: s.x, y: s.y, z: s.z, yaw: s.yaw, frames: s.frames, moved: s.moved, arrived: s.arrived}; });
  const vr = () => page.evaluate(() => window.__earthVR);
  const until = (f, arg, timeout = 120000) => page.waitForFunction(f, arg, {timeout, polling: 100});
  const drawn = async (n = 4) => { const f = (await st()).frames; await until((k) => window.__livingEarth?.frames >= k, f + n); };
  const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const start = async () => {
    await earthSheet(page); await enter(page, 'VR preview');
    await page.waitForSelector('[data-xr-state="active"]', {timeout: 90000}); await until(() => window.__earthVR?.tracked && window.__livingEarth?.arrived); await drawn(3);
  };
  await until(() => window.__livingEarth?.arrived && window.__livingEarth.houses >= 3);
  await noPrologue(page);
  // The closed sheet must not count as an open dialog: the keys still work before VR is ever used.
  await earthSheet(page); await xrButton(page, 'VR preview').click(); await page.keyboard.press('Escape');
  await page.keyboard.down('KeyS'); await until(() => window.__livingEarth.speed > 1); await page.keyboard.up('KeyS'); await until(() => window.__livingEarth.speed < .1);
  await earthSheet(page); await page.getByRole('button', {name: 'Cancel', exact: true}).click(); await page.keyboard.press('Escape');
  const before = await st();
  await start();
  const a = await st(), v = await vr();
  assert.ok(far(a, before) < .5, 'VR starts where the player stood: ' + far(a, before).toFixed(2) + ' m away');
  assert.ok(Math.abs(v.head.y - a.y - 1.6) < .05, 'eyes 1.6 m over the ground: ' + (v.head.y - a.y).toFixed(2));
  assert.ok(Math.hypot(v.camera.x - v.head.x, v.camera.y - v.head.y, v.camera.z - v.head.z) < .2, 'three.js draws from the head: ' + JSON.stringify(v));
  assert.ok(Math.abs(Math.atan2(Math.sin(a.yaw - before.yaw), Math.cos(a.yaw - before.yaw))) < .05, 'faces the way the player faced');
  // Teleport along the ground, in whichever direction is open.
  await page.evaluate(() => window.__xr.setInputs([{handedness: 'right', origin: {x: .2, y: 1.2, z: 0}, dir: {x: 0, y: -.35, z: -1}, axes: [0, 0, 0, 0], buttons: [false, false, false, false, false, false]}]));
  let hop = 0;
  for (const deg of [0, 45, -45, 90, -90, 135, -135, 180]) {
    const r = deg * Math.PI / 180; await page.evaluate((d) => window.__xr.updateInput(0, {dir: d}), {x: Math.sin(r), y: -.35, z: -Math.cos(r)}); await drawn();
    if ((await vr()).aim !== 'ok') continue;
    const p = await st(); await page.evaluate(() => window.__xr.select(0)); await drawn(); hop = far(await st(), p); break;
  }
  const b = await st(), w = await vr();
  assert.ok(hop > 1.5 && hop < 13, 'a teleport moves the player: ' + hop.toFixed(2) + ' m'); assert.equal(w.teleports, 1);
  assert.ok(Math.abs(w.head.y - b.y - 1.6) < .05, 'still 1.6 m over the ground after it');
  await page.screenshot({path: join(out, 'xr-living-earth-desktop.png')});
  // One flick turns 30 degrees to the right about the head and moves nobody.
  await page.evaluate(() => window.__xr.updateInput(0, {axes: [0, 0, .95, 0]})); await drawn(); await page.evaluate(() => window.__xr.updateInput(0, {axes: [0, 0, 0, 0]})); await drawn();
  const c = await st(), turn = Math.atan2(Math.sin(b.yaw - c.yaw), Math.cos(b.yaw - c.yaw)) * 180 / Math.PI;
  assert.ok(Math.abs(turn - 30) < 1, 'turns 30 degrees right: ' + turn.toFixed(1)); assert.ok(far(b, c) < .05, 'the turn moves nobody');
  // Half a metre in the real room is half a metre on the land.
  await page.evaluate(() => window.__xr.setHead({x: .3, z: .4})); await drawn(); const d = await st();
  assert.ok(Math.abs(far(c, d) - .5) < .12, 'a real step is a step: ' + far(c, d).toFixed(2) + ' m');
  // A uses what is in reach; so does a pinch or trigger that points away from the ground.
  await page.evaluate(() => window.__xr.updateInput(0, {buttons: [false, false, false, false, true, false]})); await drawn(); await page.evaluate(() => window.__xr.updateInput(0, {buttons: [false, false, false, false, false, false], dir: {x: 0, y: 1, z: -.05}, origin: {x: 0, y: 1.2, z: 0}})); await drawn();
  assert.equal((await vr()).used, 1, 'A uses once per press');
  // Lost tracking pauses the walk and brings the player back to the same spot.
  await page.evaluate(() => window.__xr.setTracking('lost')); await drawn(); await page.evaluate(() => { window.__xr.setHead({x: 2.6, z: -2.2}); window.__xr.setTracking('tracked'); }); await until(() => window.__earthVR.tracked); await drawn();
  assert.ok(far(d, await st()) < .05, 'tracking loss never moves the player');
  await exitXR(page, 90000);// the whole land goes back to the screen's walker in one frame, which takes a while without a graphics card
  await until(() => window.__earthVR === undefined && window.__livingEarth?.arrived); await drawn(6);
  const e = await st(); assert.ok(far(e, d) < .6, 'back on the screen where VR ended: ' + far(e, d).toFixed(2) + ' m');
  const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('lemuria:living-earth:v1:guest')).where); assert.ok(far(kept, d) < .6, 'the place is saved');
  await page.keyboard.down('KeyS'); await until((m) => window.__livingEarth.moved > m + .5, e.moved); await page.keyboard.up('KeyS');
  // A second session starts clean, with nothing left over from the first one's floor.
  await start(); const f = await st(), g = await vr(); assert.ok(Math.hypot(g.camera.x - f.x, g.camera.z - f.z) < .3 && Math.abs(g.camera.y - f.y - 1.6) < .2, 'the second visit draws from the player: ' + JSON.stringify({g, f})); await exitXR(page, 90000);
  const l = await log(page); assert.equal(l.sessions, 2); assert.equal(l.ended, 2);
  assert.deepEqual(l.requests[0].init, {requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking'], domOverlay: false});
}, {route: '/worlds/living-earth', width: 1024, height: 600});

// ---- L70-08: two eyes, hands, eye-and-pinch, pacing, the land on a table ----
const table = (page) => page.evaluate(() => window.__tabletop);
const tableReady = async (page) => { await page.getByTestId('table-list').waitFor({timeout: 60000}); await page.waitForFunction(() => [...document.querySelectorAll('button')].some((b) => b.textContent === 'VR preview' && !b.disabled), null, {timeout: 60000}); await page.getByText('Loading the detailed ground').waitFor({state: 'detached', timeout: 60000}); };
/** Points input 0 at places on the table until it meets something; says what. */
const findOnTable = async (page, from) => {
  const t = await table(page);
  for (let r = 0; r <= .4; r += .05) for (let a = 0; a < Math.PI * 2; a += r ? .4 : 7) {
    const to = {x: t.x + Math.cos(a) * r * t.width, y: t.y + .02, z: t.z + Math.sin(a) * r * t.width};
    await page.evaluate((v) => window.__xr.updateInput(0, v), {origin: from, dir: {x: to.x - from.x, y: to.y - from.y, z: to.z - from.z}}); await frames(page, 2);
    const h = (await table(page)).hover; if (h) return h;
  }
  return null;
};

await scenario('Table: works without XR, by list, by address and at 390 px', async (page) => {
  await tableReady(page);
  await page.getByTestId('table-part').selectOption('lemuria-village'); await page.getByText('Buildings here').waitFor();
  await page.getByTestId('table-list').getByRole('button', {name: 'Farm Stand', exact: true}).click();
  await page.getByTestId('table-facts').getByRole('heading', {name: 'Farm Stand'}).waitFor();
  assert.match(page.url(), /part=lemuria-village/); assert.match(page.url(), /building=b029/);
  assert.match(await page.getByTestId('table-facts').innerText(), /Not surveyed, permitted or built/);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.nm-page')].every((e) => e.scrollWidth <= e.clientWidth)), true, 'nothing runs off the side');
  await page.waitForTimeout(1500); await page.screenshot({path: join(out, 'table-390.png')});
  // The iPhone file is a real archive, made here.
  await page.getByRole('button', {name: 'Make the table model'}).click(); await page.getByTestId('table-usdz').waitFor({timeout: 60000});
  const head = await page.evaluate(async () => { const b = new Uint8Array(await (await fetch(document.querySelector('[data-testid=table-usdz]').href)).arrayBuffer()); return {pk: b[0] === 0x50 && b[1] === 0x4b, size: b.length}; });
  assert.ok(head.pk && head.size > 100000 && head.size < 20000000, JSON.stringify(head));
}, {width: 390, height: 844, route: '/worlds/tabletop', config: {vr: true}});

await scenario('Table in AR: surface, placing, picking up, resizing, moving, back (390 px)', async (page) => {
  await tableReady(page); await enter(page, 'Place the table in AR'); await waitActive(page);
  assert.deepEqual((await log(page)).requests[0].init, {requiredFeatures: ['local', 'hit-test'], optionalFeatures: ['dom-overlay'], domOverlay: true});
  await waitStatus(page, /find a level surface/);
  await page.evaluate(() => window.__xr.setHit([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, .1, .9, -1, 1])); await waitStatus(page, /Level surface found/);
  await page.evaluate(() => window.__xr.setInputs([{targetRayMode: 'tracked-pointer', handedness: 'right', grip: true, origin: {x: .2, y: 1.4, z: 0}, dir: {x: 0, y: -.5, z: -1}, axes: [0, 0, 0, 0]}])); await frames(page);
  await statusAfter(page, /Table placed/, () => page.evaluate(() => window.__xr.select(0)));
  await frames(page, 3); const t = await table(page);
  assert.ok(Math.hypot(t.x - .1, t.y - .9, t.z + 1) < 1e-3, 'it stands on the surface that was found: ' + JSON.stringify(t));
  const found = await findOnTable(page, {x: .2, y: 1.6, z: -.3}); assert.ok(found, 'a district can be pointed at');
  await page.evaluate(() => window.__xr.select(0)); await page.waitForFunction((id) => new URL(location.href).searchParams.get('part') === id, found);
  const near = await findOnTable(page, {x: .2, y: 1.6, z: -.3}); assert.ok(near, 'a building can be pointed at');
  await page.evaluate(() => window.__xr.select(0)); await page.waitForFunction((id) => new URL(location.href).searchParams.get('building') === id, near);
  await page.getByRole('button', {name: 'Put it back', exact: true}).first().waitFor(); await frames(page, 4); await page.screenshot({path: join(out, 'table-ar-390.png')});
  // Two hands apart: larger. Then the gold handle, and a new place.
  await page.evaluate(() => { window.__xr.setInputs([{handedness: 'left', grip: true, origin: {x: -.1, y: 1.2, z: -.3}}, {handedness: 'right', grip: true, origin: {x: .1, y: 1.2, z: -.3}}]); window.__xr.fire('selectstart', 0); window.__xr.fire('selectstart', 1); }); await frames(page, 3);
  for (const x of [.11, .12, .13]) { await page.evaluate((x) => { window.__xr.updateInput(0, {origin: {x: -x, y: 1.2, z: -.3}}); window.__xr.updateInput(1, {origin: {x, y: 1.2, z: -.3}}); }, x); await frames(page, 3); }
  await page.evaluate(() => { window.__xr.fire('selectend', 0); window.__xr.fire('selectend', 1); }); await frames(page, 3);
  const big = await table(page); assert.ok(Math.abs(big.width / t.width - 1.3) < .03, 'hands 30% further apart, 30% larger: ' + t.width + ' -> ' + big.width);
  await page.waitForTimeout(450); const front = big.width / 2 + .07, a = Math.atan2(0 - .1, 0 + 1), h = {x: big.x + Math.sin(a) * front, y: big.y + .02, z: big.z + Math.cos(a) * front};
  await page.evaluate((v) => window.__xr.updateInput(0, v), {origin: {x: 0, y: 1.5, z: .2}, dir: {x: h.x, y: h.y - 1.5, z: h.z - .2}}); await frames(page, 2);
  await statusAfter(page, /Moving the table/, () => page.evaluate(() => window.__xr.select(0)));
  await page.evaluate(() => window.__xr.setHit([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -.4, .5, -1.4, 1])); await waitStatus(page, /Level surface found/); await page.evaluate(() => window.__xr.select(0)); await frames(page, 3);
  const moved = await table(page); assert.ok(Math.hypot(moved.x + .4, moved.y - .5, moved.z + 1.4) < 1e-3, 'moved to the new surface');
  await page.evaluate(() => window.__xr.setTracking('lost')); await waitStatus(page, /Tracking lost/); await page.evaluate(() => window.__xr.setTracking('tracked')); await frames(page, 3);
  await exitXR(page); const l = await log(page); assert.equal(l.hitSourcesCreated, 1); assert.equal(l.hitSourcesCancelled, 1);
}, {width: 390, height: 844, route: '/worlds/tabletop'});

await scenario('Table in VR: two eyes, tracked hands, pinch and pull, pacing, device report', async (page) => {
  await tableReady(page); await enter(page, 'VR preview'); await waitActive(page); await page.waitForFunction(() => window.__tabletop?.placed);
  const t = await table(page); assert.ok(t.y > .45 && t.y <= 1.05 && Math.hypot(t.x, t.z) < 1.2, 'at hand height within reach: ' + JSON.stringify(t));
  await page.evaluate(() => window.__xr.setInputs([{handedness: 'right', hand: true, origin: {x: .15, y: 1.35, z: -.35}, dir: {x: -.1, y: -.3, z: -1}}, {handedness: 'left', hand: true, origin: {x: -.2, y: 1.35, z: -.35}, dir: {x: .1, y: -.3, z: -1}}])); await frames(page, 4);
  assert.equal((await table(page)).hands, 2); await page.getByText('Hands detected').waitFor();
  await frames(page, 31); // the device report notes the input on every 30th frame only
  // The two eyes must see different pictures, and the near hands must shift more between them than the far floor does.
  const shot = await page.getByTestId('table-view').locator('canvas').screenshot({path: join(out, 'table-vr-stereo.png')});
  const seen = await page.evaluate(async (b64) => { const i = new Image(); i.src = 'data:image/png;base64,' + b64; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); const h = Math.floor(i.width / 2), L = g.getImageData(0, 0, h, i.height).data, R = g.getImageData(h, 0, h, i.height).data; let differ = 0; const tones = [new Set(), new Set()]; for (let k = 0; k < L.length; k += 4) { if (Math.abs(L[k] - R[k]) + Math.abs(L[k + 1] - R[k + 1]) > 40) differ++; tones[0].add(L[k] >> 4 | (L[k + 1] >> 4) << 4); tones[1].add(R[k] >> 4 | (R[k + 1] >> 4) << 4); } return {differ: differ / (L.length / 4), left: tones[0].size, right: tones[1].size}; }, shot.toString('base64'));
  assert.ok(seen.left > 20 && seen.right > 20 && seen.differ > .02, 'two different pictures: ' + JSON.stringify(seen));
  // One pinch pulled 13 cm to the right turns the near edge to the right, and does not count as a selection.
  const yaw = (await table(page)).yaw, url = page.url();
  await page.evaluate(() => { window.__xr.updateInput(1, {dir: {x: 0, y: 1, z: 0}}); window.__xr.fire('selectstart', 0); }); await frames(page, 2); await page.evaluate(() => window.__xr.updateInput(0, {origin: {x: .28, y: 1.35, z: -.35}})); await frames(page, 4); await page.evaluate(() => { window.__xr.fire('select', 0); window.__xr.fire('selectend', 0); }); await frames(page, 3);
  assert.ok(Math.abs((await table(page)).yaw - yaw - 15 * Math.PI / 180) < .01, 'a pull turns the table 15 degrees'); assert.equal(page.url(), url, 'and picks nothing up');
  const l = await log(page); assert.equal(l.rateRequests[0], 90, 'asks for the best rate up to 90 Hz'); assert.ok(l.rateRequests.every((r) => [72, 80, 90].includes(r)), 'only listed rates, never under 72: ' + l.rateRequests); assert.equal(l.foveation[0], 1);
  await exitXR(page); await page.getByTestId('xr-report').locator('summary').click(); const said = await page.getByTestId('xr-report').innerText();
  assert.match(said, /a scripted WebXR runtime, not a headset or phone/); assert.match(said, /one for each eye/); assert.match(said, /hands/); assert.match(said, /72, 80, 90, 120 Hz/);
}, {width: 1280, height: 800, route: '/worlds/tabletop?part=lemuria-village', config: {stereo: true, rates: [72, 80, 90, 120]}});

await scenario('Sanctuary with hands and with eye-and-pinch: turn, teleport, no stray selection', async (page) => {
  await sanctuaryReady(page); await enter(page, 'VR preview'); await waitActive(page); await waitStatus(page, /VR tracking active/);
  for (const kind of [{hand: true}, {targetRayMode: 'transient-pointer', grip: true}]) {
    await page.evaluate((k) => window.__xr.setInputs([{handedness: 'right', ...k, origin: {x: .2, y: 1.2, z: -.3}, dir: {x: 0, y: -.6, z: -1}}]), kind); await frames(page, 3); const v = await viewer(page);
    await page.evaluate(() => window.__xr.fire('selectstart', 0)); await frames(page, 2); await page.evaluate(() => window.__xr.updateInput(0, {origin: {x: .06, y: 1.2, z: -.3}})); await frames(page, 4);
    const w = await viewer(page), turn = ((v.yawDeg - w.yawDeg) % 360 + 540) % 360 - 180; assert.ok(Math.abs(turn - 30) < .01, 'pulled left, turned 30 right: ' + turn);
    const said = await page.evaluate(() => { window.__xr.fire('select', 0); window.__xr.fire('selectend', 0); }).then(() => frames(page, 3)).then(() => statusText(page)); assert.doesNotMatch(said, /Teleported/, 'the pull does not teleport');
    // The same input teleports when it only pinches. Blocked ground refuses, so try round about until some is open.
    let went = false; for (let deg = 0; deg < 360 && !went; deg += 45) { const r = deg * Math.PI / 180; await page.evaluate((d) => window.__xr.updateInput(0, {dir: d}), {x: Math.sin(r), y: -.6, z: -Math.cos(r)}); await frames(page, 2); await page.evaluate(() => { window.__xr.fire('selectstart', 0); window.__xr.fire('select', 0); window.__xr.fire('selectend', 0); }); await frames(page, 2); went = /Teleported/.test(await statusText(page)); }
    assert.ok(went, 'a plain pinch teleports: ' + JSON.stringify(kind)); await page.waitForTimeout(1600);
    // A pinch-only pointer is gone between pinches; the app must live with an empty list.
    await page.evaluate(() => window.__xr.setInputs([])); await frames(page, 3);
  }
  await exitXR(page);
});

await scenario('Living Earth: pointing at a building shows what it is, and a hand can turn', async (page) => {
  const until = (f, arg) => page.waitForFunction(f, arg, {timeout: 120000, polling: 100}), vr = () => page.evaluate(() => window.__earthVR);
  const drawn = async (n = 3) => { const f = await page.evaluate(() => window.__livingEarth.frames); await until((k) => window.__livingEarth?.frames >= k, f + n); };
  await until(() => window.__livingEarth?.arrived && window.__livingEarth.houses >= 1); await noPrologue(page);
  await earthSheet(page); await enter(page, 'VR preview'); await page.waitForSelector('[data-xr-state="active"]', {timeout: 90000}); await until(() => window.__earthVR?.tracked && window.__livingEarth?.arrived);
  await page.evaluate(() => window.__xr.setInputs([{handedness: 'right', hand: true, origin: {x: .15, y: 1.4, z: -.3}, dir: {x: 0, y: .02, z: -1}}]));
  let looking = null; for (let deg = 0; deg < 360 && !looking; deg += 12) { const r = deg * Math.PI / 180; await page.evaluate((d) => window.__xr.updateInput(0, {dir: d}), {x: Math.sin(r), y: .12, z: -Math.cos(r)}); await drawn(2); looking = (await vr()).looking; }
  assert.ok(looking, 'a building nearby can be pointed at'); await page.screenshot({path: join(out, 'xr-inspect-desktop.png')});
  const a = await page.evaluate(() => window.__livingEarth), hops = (await vr()).teleports; await page.evaluate(() => { window.__xr.updateInput(0, {dir: {x: 0, y: -.5, z: -1}}); window.__xr.fire('selectstart', 0); }); await drawn(2); await page.evaluate(() => window.__xr.updateInput(0, {origin: {x: .01, y: 1.4, z: -.3}})); await drawn(3); await page.evaluate(() => { window.__xr.fire('select', 0); window.__xr.fire('selectend', 0); }); await drawn(3);
  const b = await page.evaluate(() => window.__livingEarth), turn = Math.atan2(Math.sin(a.yaw - b.yaw), Math.cos(a.yaw - b.yaw)) * 180 / Math.PI; assert.ok(Math.abs(turn - 30) < 1, 'pulled left, turned 30 right: ' + turn); assert.equal((await vr()).teleports, hops, 'and went nowhere');
  await exitXR(page, 90000);
}, {route: '/worlds/living-earth?place=b029', width: 800, height: 480, config: {stereo: true}});

await browser.close(); server.close();
writeFileSync(join(out, only.length ? 'xr-results-' + port + '.json' : 'xr-results.json'), JSON.stringify({base, results}, null, 2));
const failed = results.filter((r) => !r.ok);
console.log(`${results.length - failed.length}/${results.length} XR browser scenarios passed`);
if (failed.length) process.exit(1);
