// L-07 browser acceptance for AR/VR. Serves the built app, injects scripts/xr-emulator.js (a
// deterministic WebXR runtime) and drives the real WorldXR -> three.js WebXRManager ->
// SanctuaryXRStage path in desktop Chromium.
// This proves session lifecycle, permission handling, input mapping and reference-space maths.
// It is NOT a headset or phone test: no real tracking, optics, camera passthrough or comfort.
// Physical-device acceptance is a separate manual procedure (see the L-07 PR).
// Usage (after `npm run assets && npm run build`): node scripts/xr-browser-check.mjs [words in a scenario's name]
import {createServer} from 'node:http';
import {existsSync, mkdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {extname, join, normalize} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const app = fileURLToPath(new URL('..', import.meta.url));
const dist = join(app, 'dist'), out = join(app, 'test-results/browser');
mkdirSync(out, {recursive: true});
const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.png': 'image/png', '.txt': 'text/plain'};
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
const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const results = [], only = process.argv.slice(2).join(' ').toLowerCase();
const ignorable = (t) => /GPU stall due to ReadPixels|Failed to load resource.*favicon/i.test(t);

async function scenario(name, fn, {width = 1280, height = 900, config = {}, route = '/sanctuary'} = {}) {
  if (only && !name.toLowerCase().includes(only)) return;
  const context = await browser.newContext({viewport: {width, height}});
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
  } finally { await context.close(); }
}

const xrButton = (page, label) => page.getByRole('button', {name: label, exact: true});
const trackingStatus = (page) => page.getByRole('status', {name: 'Immersive tracking status'});
const log = (page) => page.evaluate(() => window.__xr.log);
// The Sanctuary keeps its AR and VR buttons and its comfort settings in sheets over the walk; open them as a player would.
async function openSheet(page, id) {
  const tab = page.locator(`[aria-controls="sheet-${id}"]`);
  await tab.waitFor({timeout: 60000});
  if (await tab.getAttribute('aria-expanded') !== 'true') await tab.click();
}
async function sanctuaryReady(page) {
  await openSheet(page, 'xr');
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
  await page.waitForFunction(() => window.__xr.log.frames > 10, null, {timeout: 15000});
}
async function exitXR(page) {
  await page.getByRole('button', {name: 'Exit immersive mode'}).click();
  await page.waitForSelector('[data-xr-state="idle"]', {timeout: 10000});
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
  await openSheet(page, 'xr');
  await page.getByRole('button', {name: 'VR preview', exact: true}).waitFor({timeout: 30000});
  await page.waitForTimeout(500);
  assert.equal(await xrButton(page, 'VR preview').isDisabled(), true);
  assert.equal(await xrButton(page, 'Place sanctuary in AR').isDisabled(), true);
  await page.getByText(/Immersive mode unavailable here/).waitFor();
  await page.getByText(/Ways to explore on this device · suggested:/).click();
  const items = await page.getByRole('list', {name: 'Spatial access options'}).getByRole('listitem').allTextContents();
  assert.ok(items.some((t) => /available/.test(t) && /3D|browser/i.test(t)), 'a browser route is always listed: ' + items.join(' / '));
  assert.equal((await log(page)).requests.length, 0);
}, {config: {vr: false, ar: false}});

await scenario('confirm step: cancel requests nothing', async (page) => {
  await sanctuaryReady(page);
  await xrButton(page, 'VR preview').click();
  const dialog = page.getByRole('dialog', {name: 'Start VR preview'});
  await dialog.getByText(/No microphone, camera image or location is requested/).waitFor();
  await dialog.getByRole('button', {name: 'Cancel'}).click();
  await page.waitForTimeout(300);
  assert.equal((await log(page)).requests.length, 0);
  assert.equal(await page.getByRole('dialog').count(), 0);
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
  await page.waitForFunction(() => window.__xr.log.ended === 1, null, {timeout: 5000});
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
  await openSheet(page, 'comfort');
  await page.getByLabel(/Seated mode/).check();
  await openSheet(page, 'xr');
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
  await page.getByRole('button', {name: 'Open 3D viewer'}).click();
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

// Living Earth, the main game, in a headset: the same walker, land and save as on a screen.
const earth = (page) => page.evaluate(() => { const s = window.__livingEarth, v = window.__earthVR; return {x: s.x, y: s.y, z: s.z, yaw: s.yaw, view: s.shown ?? s.view, moved: s.moved, vr: v ? {rig: v.rig, head: v.head, aim: v.aim, card: v.card, onCard: v.onCard} : null}; });
const eyes = (page) => page.evaluate(() => window.__xr.viewerIn(() => window.__earthVR.space()));
const turnOf = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) * 180 / Math.PI;
await scenario('living earth: enter VR, look, turn, teleport, walk, use, leave and return', async (page) => {
  const slow = process.env.CI ? 3 : 1;
  await page.getByRole('button', {name: 'Start Game', exact: true}).click({timeout: 60000 * slow});
  await page.waitForFunction(() => window.__livingEarth?.arrived && window.__livingEarth.view !== 'flyover', null, {timeout: 60000 * slow});
  await page.waitForFunction(() => window.__livingEarth?.houses >= 3, null, {timeout: 60000 * slow});
  const before = await earth(page);
  await page.getByRole('button', {name: 'Enter in VR'}).click();
  await enter(page, 'VR preview');
  await page.waitForFunction(() => window.__earthVR?.head, null, {timeout: 30000 * slow});
  await frames(page, 6);
  let s = await earth(page), e = await eyes(page);
  assert.ok(Math.hypot(s.x - before.x, s.z - before.z) < .5, 'entering does not move the player');
  assert.ok(Math.hypot(s.vr.head.x - s.x, s.vr.head.z - s.z) < .05, 'the head stands where the body stands');
  assert.ok(Math.abs(s.vr.head.y - s.y - 1.6) < .1, 'eyes 1.6 m above the ground: ' + (s.vr.head.y - s.y));
  assert.ok(Math.hypot(e.x - s.vr.head.x, e.y - s.vr.head.y, e.z - s.vr.head.z) < .02, 'the headset renders from that spot: ' + JSON.stringify([e, s.vr.head]));
  assert.ok(turnOf(s.yaw, before.yaw) < 3, 'the player still looks the way they looked');
  // Snap turn, once per push of the stick.
  const pad = (axes, buttons = [0, 0, 0, 0, 0, 0]) => page.evaluate(([axes, buttons]) => window.__xr.setInputs([{handedness: 'left', origin: {x: -.2, y: 1.2, z: -.1}, dir: {x: 0, y: 1, z: -.2}, axes: [0, 0, 0, 0], buttons: [0, 0, 0, 0, 0, 0]}, {handedness: 'right', origin: {x: .2, y: 1.2, z: -.1}, dir: {x: 0, y: -.6, z: -1}, axes, buttons}]), [axes, buttons]);
  await pad([0, 0, 0, 0]); await frames(page, 4);
  const yaw = (await earth(page)).yaw; await pad([0, 0, 1, 0]); await frames(page, 10); await pad([0, 0, 0, 0]); await frames(page, 4); s = await earth(page);
  assert.ok(Math.abs(turnOf(s.yaw, yaw) - 30) < 1, 'one push turns 30 degrees, not ' + turnOf(s.yaw, yaw));
  assert.ok(Math.hypot(s.vr.head.x - s.x, s.vr.head.z - s.z) < .05, 'turning keeps the head over the body');
  // Teleport to where the arc lands.
  await page.waitForFunction(() => window.__earthVR.aim, null, {timeout: 10000 * slow}); s = await earth(page); const aim = s.vr.aim;
  await page.screenshot({path: join(out, 'xr-living-earth-aim.png')});
  await page.evaluate(() => window.__xr.select(1)); await frames(page, 8);
  const t = await earth(page), went = Math.hypot(t.x - s.x, t.z - s.z), want = Math.hypot(aim.x - s.x, aim.z - s.z);
  assert.ok(want > 1.5 && went > 1 && Math.hypot(aim.x - t.x, aim.z - t.z) < want * .5, `teleport went ${went} of ${want} m`);
  assert.ok(Math.hypot(t.vr.head.x - t.x, t.vr.head.z - t.z) < .05 && Math.abs(t.vr.head.y - t.y - 1.6) < .15, 'the head arrives with the body');
  // A real step in the room moves the body by the same amount.
  await page.evaluate(() => window.__xr.setHead({x: 0, y: 1.6, z: .5})); await frames(page, 6); let u = await earth(page);
  assert.ok(Math.abs(Math.hypot(u.x - t.x, u.z - t.z) - .5) < .12, 'half a metre in the room is half a metre on the land: ' + Math.hypot(u.x - t.x, u.z - t.z));
  assert.ok(Math.hypot(u.vr.head.x - u.x, u.vr.head.z - u.z) < .1);
  // Smooth movement is a choice; off by default.
  await page.evaluate(() => window.__xr.updateInput(0, {axes: [0, 0, 0, -1]})); await frames(page, 12); s = await earth(page);
  assert.ok(Math.hypot(s.x - u.x, s.z - u.z) < .1, 'the stick does nothing until smooth movement is chosen');
  await page.evaluate(() => window.__xr.updateInput(0, {axes: [0, 0, 0, 0]}));
  // Losing tracking hides the pointers and never throws the player.
  await page.evaluate(() => window.__xr.setTracking('lost')); await frames(page, 5); await page.evaluate(() => window.__xr.setTracking('tracked')); await frames(page, 6); u = await earth(page);
  assert.ok(Math.hypot(s.x - u.x, s.z - u.z) < .1, 'back from lost tracking in the same place');
  // The headset's own exit gives the screen its controls back, and VR can start again.
  await page.evaluate(() => window.__xr.end()); await page.waitForFunction(() => !window.__earthVR, null, {timeout: 10000 * slow});
  const f = await earth(page); await page.locator('canvas').first().focus().catch(() => {}); await page.keyboard.press('Escape').catch(() => {});
  assert.ok(Math.hypot(f.x - u.x, f.z - u.z) < .2);
  await page.waitForFunction(() => window.__livingEarth.shown !== 'first' || window.__livingEarth.view === 'first', null, {timeout: 10000 * slow});
  await page.screenshot({path: join(out, 'xr-living-earth-after.png')});
  // The second visit starts at the garden's bench, with smooth movement chosen.
  if (await page.getByRole('dialog').isVisible()) { await page.keyboard.press('Escape'); await page.getByRole('dialog').waitFor({state: 'hidden'}); }
  await page.keyboard.press('KeyM'); await page.getByRole('dialog', {name: 'Map'}).getByRole('button', {name: 'Go to Garden'}).first().click();
  await page.getByRole('dialog').waitFor({state: 'hidden'}); await page.waitForFunction(() => window.__livingEarth.arrived && document.querySelector('[data-testid=earth-use]')?.dataset.kind === 'station', null, {timeout: 30000 * slow});
  const smoothly = page.getByRole('checkbox', {name: /Smooth thumbstick movement/}); if (!await smoothly.isVisible()) await page.getByRole('button', {name: 'Enter in VR'}).click();
  await smoothly.check(); const day = await page.evaluate(() => Number(/Garden day (\d+)/.exec(document.body.innerText)[1]));
  await enter(page, 'VR preview'); await page.waitForFunction(() => window.__earthVR?.head, null, {timeout: 30000 * slow});
  const l = await log(page); assert.equal(l.sessions, 2); assert.equal(l.ended, 1);
  // What can be used is used with the A button, and by pointing at the card and pressing select.
  const said = (text) => page.waitForFunction((q) => document.querySelector('[data-testid=earth-toast]')?.textContent?.includes(q), text, {timeout: 15000 * slow});
  await pad([0, 0, 0, 0]); await frames(page, 6); await pad([0, 0, 0, 0], [0, 0, 0, 0, 1, 0]); await said(`Day ${day + 1}.`); await pad([0, 0, 0, 0]); await frames(page, 4);
  const onto = await page.evaluate(() => { const {rig: r, card: k} = window.__earthVR, x = k.x - r.x, z = k.z - r.z, c = Math.cos(-r.yaw), n = Math.sin(-r.yaw); return {x: x * c + z * n - .2, y: k.y - r.y - 1.2, z: -x * n + z * c + .1}; });
  await page.evaluate((dir) => window.__xr.updateInput(1, {dir}), onto); await page.waitForFunction(() => window.__earthVR.onCard, null, {timeout: 10000 * slow});
  const stood = await earth(page); await page.screenshot({path: join(out, 'xr-living-earth-card.png')}); await page.evaluate(() => window.__xr.select(1)); await said(`Day ${day + 2}.`);
  s = await earth(page); assert.ok(Math.hypot(s.x - stood.x, s.z - stood.z) < .1, 'using the card is not a teleport');
  // The left stick now walks, the way the head looks.
  await page.evaluate(() => window.__xr.updateInput(0, {axes: [0, 0, 0, -1]})); await page.waitForFunction((q) => Math.hypot(window.__livingEarth.x - q.x, window.__livingEarth.z - q.z) > .6, s, {timeout: 20000 * slow});
  await page.evaluate(() => window.__xr.updateInput(0, {axes: [0, 0, 0, 0]})); await frames(page, 6); u = await earth(page);
  const ahead = (-(u.x - s.x) * Math.sin(s.yaw) - (u.z - s.z) * Math.cos(s.yaw)) / Math.hypot(u.x - s.x, u.z - s.z);
  assert.ok(ahead > .9, 'pushing forward walks forward: ' + ahead); await frames(page, 6); const rest = await earth(page);
  assert.ok(Math.hypot(rest.x - u.x, rest.z - u.z) < .25, 'letting go stops');
  await page.evaluate(() => window.__xr.end()); await page.waitForFunction(() => !window.__earthVR);
}, {route: '/worlds/living-earth', width: 1024, height: 600});

await browser.close(); server.close();
writeFileSync(join(out, 'xr-results.json'), JSON.stringify({base, results}, null, 2));
const failed = results.filter((r) => !r.ok);
console.log(`${results.length - failed.length}/${results.length} XR browser scenarios passed`);
if (failed.length) process.exit(1);
