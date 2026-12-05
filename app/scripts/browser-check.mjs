// Browser acceptance for Lemuria Worlds: serves the built app, loads every world at 390 px and
// desktop, checks the avatar model loads, and proves two travelers see each other in a room.
// Usage (after `npm run assets && npm run build`): node scripts/browser-check.mjs
// LEMURIA_BASE_URL=https://lemuria-worlds.vercel.app runs the same acceptance against a deployment
// (no local server). Every asset check then goes over HTTP to that deployment.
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
const routes = [['home', '/'], ['sanctuary', '/sanctuary'], ['seven-worlds', '/worlds'], ['avatar', '/avatar'], ['portal', '/portal'], ['regenerate', '/regenerate'], ['black-mountain', '/worlds/black-mountain'], ['future-earth', '/worlds/future-earth'], ['builder', '/builder'], ['activities', '/activities'], ['build-future-earth', '/build-future-earth']];
const ignorable = (t) => /GPU stall due to ReadPixels/i.test(t);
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
async function observeClip(page, model, clip) {
  await page.waitForFunction(({model,clip}) => {
    const c = document.querySelector('canvas');
    return c?.dataset.renderedAvatar === model && c.dataset.renderedClip === clip &&
      Number(c.dataset.renderedClipTime) > 0 && c.dataset.renderedPoseChanged === 'true';
  }, {model,clip}, {timeout: 30000});
}
async function observeAvatar(page, model) {
  const canvas = page.locator('canvas');
  // Sanctuary mounts only after its manifest resolves; navigation alone is not render readiness.
  await canvas.first().waitFor({state: 'visible', timeout: 60000});
  assert.equal(await canvas.count(), 1, `${page.url()} must render exactly one avatar canvas`);
  await canvas.scrollIntoViewIfNeeded();
  await page.waitForFunction(model => document.querySelector('canvas')?.dataset.renderedAvatar === model, model, {timeout: 60000});
  assert.equal(await canvas.count(), 1, `${page.url()} must retain exactly one rendered avatar canvas`);
  return canvas;
}
async function waitChecked(locator, label) {
  const input = await locator.elementHandle();
  await locator.page().waitForFunction(el => el.checked, input, {timeout: 30000})
    .catch(() => { throw Error(label + ' was not shown as selected'); });
}
async function checkOverflow(page, label) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 2, label + ' horizontal overflow');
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
// Reconcile three's loss logs with observed disposals before a page is closed.
function settleContextLoss(page) {
  const state = contextLoss.get(page);
  if (state && state.logs > state.intentional) state.errors.push(`${state.label} unobserved WebGL context loss (${state.logs} logged, ${state.intentional} intentional disposals)`);
}

async function open(context, path, label, errors) {
  const page = await context.newPage();
  const loss = {label, errors, logs: 0, intentional: 0};
  contextLoss.set(page, loss);
  await page.exposeFunction('__lemuriaContextLost', ({attached, path: at}) => {
    if (attached) errors.push(`${label} genuine WebGL context loss on a rendered canvas at ${at}`);
    else { loss.intentional++; results.rendererDisposals.push({label, path: at}); }
  });
  await page.addInitScript(watchWebGLContexts);
  page.on('pageerror', (e) => errors.push(label + ' pageerror: ' + e.message));
  page.on('console', (m) => {
    if (m.text() === THREE_CONTEXT_LOST) { loss.logs++; return; }
    if ((m.type() === 'error' || /shader error|shader compilation|context lost/i.test(m.text())) && !ignorable(m.text())) errors.push(label + ' console: ' + m.text().slice(0, 300));
  });
  page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) errors.push(label + ' HTTP ' + r.status() + ' ' + new URL(r.url()).pathname); if (/\.glb(?:\?|$)/i.test(r.url()) && !/model\/gltf-binary|application\/octet-stream/i.test(r.headers()['content-type'] ?? '')) errors.push(label + ' invalid GLB response'); });
  page.on('requestfailed', (r) => { if (!/ERR_ABORTED/.test(r.failure()?.errorText ?? '')) errors.push(label + ' request failed: ' + new URL(r.url()).pathname); });
  await page.goto(base + path, {waitUntil: 'networkidle', timeout: 60000});
  return page;
}

try {
  results.avatarFiles = [];
  for (const id of avatarNames) results.avatarFiles.push(await validateAvatar(id));
  for (const [w, h, tag] of [[1366, 900, 'desktop'], [390, 844, 'mobile-390']]) {
    const context = await browser.newContext({viewport: {width: w, height: h}, deviceScaleFactor: 1});
    for (const [name, path] of routes) {
      const errors = [];
      const t = Date.now();
      const page = await open(context, path, `${tag} ${name}`, errors);
      await page.waitForTimeout(name === 'home' ? 500 : 4000);
      const canvases = await page.locator('canvas').count();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      const heading = (await page.locator('h1, h2').first().textContent().catch(() => ''))?.trim().slice(0, 80);
      await page.screenshot({path: join(out, `${tag}-${name}.png`), fullPage: false});
      settleContextLoss(page);
      results.pages.push({tag, name, path, ms: Date.now() - t, canvases, overflow, heading, errors});
      results.errors.push(...errors);
      await page.close();
    }
    // Flagship portal: actual human motion, interaction, mode changes and one live renderer.
    const portalErrors = [];
    let portalPage;
    try {
      portalPage = await open(context, '/portal', tag + ' flagship HUD', portalErrors);
      await portalPage.getByRole('textbox', {name:'Starter character name'}).fill('Synthetic explorer');
      await portalPage.getByRole('button', {name:'Enter Lemuria', exact:true}).click({timeout:60000});
      const canvas = await observeAvatar(portalPage, 'lemurian-linen-feminine.glb');
      const mountedCanvas = await canvas.elementHandle();
      const stage = portalPage.locator('.immersive-world');
      assert.equal(await stage.getAttribute('data-hud'), 'full');
      const dimensions = await canvas.evaluate(el => ({w:el.clientWidth,h:el.clientHeight,viewportW:innerWidth,viewportH:innerHeight}));
      assert.ok(dimensions.w >= dimensions.viewportW-2 && dimensions.h >= dimensions.viewportH-2, 'Canvas must fill the viewport');
      await checkOverflow(portalPage, tag + ' portal');
      await portalPage.screenshot({path:join(out, tag+'-flagship-full.png')});
      const initial = await canvas.evaluate(el=>({x:Number(el.dataset.renderedX),z:Number(el.dataset.renderedZ),frames:Number(el.dataset.renderedWalkFrames)}));
      for (const direction of ['east','north','east','east','east','east','north','north','north']) {
        await portalPage.getByRole('button',{name:'HUD: Move '+direction,exact:true}).click();
      }
      await portalPage.waitForFunction(start=>{
        const d=document.querySelector('.world-hud-canvas canvas')?.dataset;
        return d && Math.hypot(Number(d.renderedX)-start.x,Number(d.renderedZ)-start.z)>3 && Number(d.renderedWalkFrames)>start.frames;
      },initial,{timeout:30000});
      await portalPage.getByRole('button',{name:'Interact',exact:true}).click();
      await portalPage.getByRole('region',{name:'Protect the watershed'}).waitFor();
      await portalPage.getByRole('button',{name:'A permitted public viewpoint',exact:true}).click();
      await portalPage.getByText('Simulation · 1 / 3 actions completed',{exact:true}).waitFor();
      await portalPage.getByRole('button',{name:'Close controls',exact:true}).click();
      await portalPage.getByRole('button',{name:'Minimal HUD',exact:true}).click();
      assert.equal(await stage.getAttribute('data-hud'),'minimal');
      await portalPage.screenshot({path:join(out,tag+'-flagship-minimal.png')});
      await portalPage.getByRole('button',{name:'Cinematic mode',exact:true}).click();
      assert.equal(await stage.getAttribute('data-hud'),'cinematic');
      assert.equal(await portalPage.getByRole('navigation',{name:'World portal navigation'}).isVisible(),false);
      assert.equal(await portalPage.evaluate(el=>el===document.querySelector('.world-hud-canvas canvas'),mountedCanvas),true,'HUD mode change remounted the renderer');
      await portalPage.screenshot({path:join(out,tag+'-flagship-cinematic.png')});
      const frameMs=await portalPage.evaluate(()=>new Promise(resolve=>{
        const times=[];let previous=performance.now();
        function sample(now){times.push(now-previous);previous=now;if(times.length<60)requestAnimationFrame(sample);else resolve(times.slice(1).sort((a,b)=>a-b))}
        requestAnimationFrame(sample);
      }));
      await portalPage.getByRole('button',{name:'Show interface',exact:true}).click();
      assert.equal(await stage.getAttribute('data-hud'),'full');
      await portalPage.getByRole('button',{name:'Exit world',exact:true}).click();
      await portalPage.getByRole('heading',{name:'Choose your Higher Self'}).waitFor();
      await portalPage.getByRole('button',{name:'Resume Journey',exact:true}).click({timeout:60000});
      await observeAvatar(portalPage,'lemurian-linen-feminine.glb');
      assert.equal(await stage.getAttribute('data-hud'),'full');
      (results.portalHud??=[]).push({tag,dimensions,frameIntervalMedianMs:frameMs[Math.floor(frameMs.length/2)],frameIntervalP95Ms:frameMs[Math.floor(frameMs.length*.95)],softwareRendering:true,waterActivityProgressed:true});
    } catch(e) {
      results.errors.push(tag+' flagship HUD failed: '+(e instanceof Error?e.message:String(e)));
    } finally {
      if(portalPage)settleContextLoss(portalPage);
      results.errors.push(...portalErrors);
      await portalPage?.close();
    }
    // L-01: the layered World Portal. Enter from home, walk (stick, pad, auto-walk), interact, open and
    // close panels while the world keeps rendering, pause walking while typing, travel to the full
    // Sanctuary and a world, return to the saved journey, exit and see Resume Journey at home.
    const l01Errors = [];
    let gp;
    const rendered = () => gp.evaluate(() => { const d = document.querySelector('.world-hud-canvas canvas')?.dataset ?? {}; return {x: Number(d.renderedX), z: Number(d.renderedZ), frames: Number(d.renderedWalkFrames), clipTime: Number(d.renderedClipTime)}; });
    const hudPos = async () => { const t = await gp.getByRole('img', {name: /^Minimap: you are at /}).getAttribute('aria-label'); const [x, z] = t.replace('Minimap: you are at ', '').split(', ').map(Number); return {x, z}; };
    const noPageScroll = async label => { await checkOverflow(gp, label); assert.ok(await gp.evaluate(() => document.scrollingElement.scrollHeight - innerHeight) <= 2, label + ' page scrolls during play'); };
    try {
      gp = await open(context, '/', tag + ' L-01 home', l01Errors);
      await gp.getByRole('button', {name: 'Resume Journey · no saved journey', exact: true}).or(gp.getByRole('link', {name: 'Resume Journey', exact: true})).waitFor();
      await gp.getByRole('link', {name: 'Enter Lemuria', exact: true}).click();
      await gp.waitForURL(/\/portal\?enter=1$/);
      const nameBox = gp.getByRole('textbox', {name: 'Starter character name'});
      if (!(await nameBox.inputValue())) await nameBox.fill('Synthetic explorer');
      await gp.getByRole('button', {name: /^(Enter Lemuria|Resume Journey)$/}).click({timeout: 60000});
      const canvas = await observeAvatar(gp, 'lemurian-linen-feminine.glb');
      const mounted = await canvas.elementHandle();
      const stage = gp.locator('.immersive-world');
      await gp.getByRole('img', {name: /^Live portrait of /}).first().waitFor({timeout: 30000}).catch(() => { if (tag === 'desktop') throw Error('Portrait from the live renderer never appeared'); });
      await gp.locator('header[aria-label="Lemuria global navigation"]').waitFor();
      await gp.getByRole('navigation', {name: 'World portal navigation'}).waitFor();
      await gp.getByRole('group', {name: 'Gameplay controls'}).waitFor();
      await gp.getByRole('group', {name: 'World movement'}).waitFor();
      await gp.getByRole('region', {name: 'Minimap'}).waitFor();
      await noPageScroll(tag + ' L-01 portal');
      await gp.screenshot({path: join(out, tag + '-l01-portal-full.png')});
      // Joystick: hold up (north) on the stick.
      const start = await hudPos();
      const box = await gp.getByRole('group', {name: 'World movement'}).boundingBox();
      await gp.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await gp.mouse.down();
      await gp.mouse.move(box.x + box.width / 2, box.y + 8, {steps: 4});
      await gp.waitForTimeout(900);
      await gp.mouse.up();
      const afterStick = await hudPos();
      assert.ok(start.z - afterStick.z > 1, `Joystick did not move north: ${JSON.stringify({start, afterStick})}`);
      // Typing pauses walking: keys typed into search must not move the traveler.
      await gp.getByRole('button', {name: 'HUD: Move south', exact: true}).click();
      const beforeType = await hudPos();
      if (tag === 'desktop') { await gp.getByRole('textbox', {name: 'Search Lemuria'}).click(); await gp.keyboard.type('water'); }
      else { await gp.getByRole('button', {name: 'Search Lemuria', exact: true}).click(); await gp.getByRole('textbox', {name: 'Search query'}).fill('water'); await gp.keyboard.type('dd'); }
      await gp.getByText(/Walking paused while (you type|a menu is open)/).first().waitFor();
      await gp.waitForTimeout(400);
      assert.deepEqual(await hudPos(), beforeType, 'Typing moved the traveler');
      await gp.getByRole('list', {name: 'Search results'}).getByRole('button', {name: /Water sanctuary/}).click();
      await gp.getByRole('region', {name: 'Selected destination'}).waitFor();
      // The panel has closed: walking keys work again.
      await gp.locator('body').click({position: {x: 5, y: Math.round(h / 2)}}).catch(() => {});
      await gp.screenshot({path: join(out, tag + '-l01-destination.png')});
      // Auto-walk to the selected destination and interact there.
      await gp.getByRole('button', {name: 'Walk there', exact: true}).click();
      await gp.getByRole('region', {name: 'Selected destination'}).getByText('You have arrived', {exact: true}).waitFor({timeout: 30000});
      await gp.waitForTimeout(600);
      const arrived = await rendered();
      assert.ok(Math.hypot(arrived.x - 5, arrived.z + 4) < 1.6, 'Auto-walk did not reach the Water sanctuary: ' + JSON.stringify(arrived));
      await gp.getByRole('button', {name: 'Interact', exact: true}).click();
      await gp.getByRole('region', {name: 'Protect the watershed'}).waitFor();
      await gp.getByRole('button', {name: 'Close controls', exact: true}).click();
      // Panels: open and close while the renderer keeps drawing.
      for (const [open, dialog] of [['Events', 'Events'], ['AR / VR', 'AR and VR'], ['Explore', 'Explore destinations']]) {
        const before = (await rendered()).clipTime;
        await gp.getByRole('navigation', {name: 'World portal navigation'}).getByRole('button', {name: open, exact: true}).click();
        const panel = gp.getByRole('dialog', {name: dialog});
        await panel.waitFor();
        if (open === 'Events') await panel.getByText('No events are published for Lemuria.', {exact: true}).waitFor();
        await gp.waitForFunction(t => Number(document.querySelector('.world-hud-canvas canvas')?.dataset.renderedClipTime) !== t, before, {timeout: 10000});
        if (open === 'Explore') await gp.screenshot({path: join(out, tag + '-l01-explore-panel.png')});
        await panel.getByRole('button', {name: 'Close panel', exact: true}).click();
        await panel.waitFor({state: 'detached'});
      }
      await gp.getByRole('navigation', {name: 'World portal navigation'}).getByRole('button', {name: 'Meet', exact: true}).click();
      await gp.getByRole('complementary', {name: 'World social controls'}).waitFor();
      await gp.screenshot({path: join(out, tag + '-l01-meet-drawer.png')});
      await gp.locator('.world-hud-social').getByRole('button', {name: 'Close panel', exact: true}).click();
      for (const name of ['Rotate camera left', 'Zoom camera in', 'Reset camera']) await gp.getByRole('button', {name, exact: true}).click();
      assert.equal(await gp.evaluate(el => el === document.querySelector('.world-hud-canvas canvas'), mounted), true, 'Panels remounted the renderer');
      await noPageScroll(tag + ' L-01 after panels');
      // Travel to the full Sanctuary and back to the saved journey.
      const saved = await hudPos();
      await gp.waitForTimeout(500);
      await gp.getByRole('navigation', {name: 'World portal navigation'}).getByRole('button', {name: 'Explore', exact: true}).click();
      await gp.getByRole('link', {name: 'Full-scale Sanctuary & village', exact: true}).click();
      await gp.waitForURL(/\/sanctuary\?from=portal$/);
      await gp.locator('canvas').first().waitFor({timeout: 60000});
      await gp.getByRole('link', {name: 'Return to World Portal', exact: true}).click();
      await gp.waitForURL(/\/portal/);
      await stage.waitFor({timeout: 60000});
      await observeAvatar(gp, 'lemurian-linen-feminine.glb');
      const back = await hudPos();
      assert.ok(Math.hypot(back.x - saved.x, back.z - saved.z) < 0.01, 'Journey position not restored: ' + JSON.stringify({saved, back}));
      // Travel to one of the seven worlds and back.
      const world = worlds[1];
      await gp.getByRole('navigation', {name: 'World portal navigation'}).getByRole('button', {name: 'Explore', exact: true}).click();
      await gp.getByRole('dialog', {name: 'Explore destinations'}).getByRole('link', {name: world.title, exact: true}).click();
      await gp.waitForURL(new RegExp('/worlds\\?world=' + world.id + '&from=portal$'));
      await gp.getByRole('link', {name: 'Return to World Portal', exact: true}).click();
      await stage.waitFor({timeout: 60000});
      await observeAvatar(gp, 'lemurian-linen-feminine.glb');
      await gp.screenshot({path: join(out, tag + '-l01-returned.png')});
      // Minimal and cinematic keep the same renderer; exit safely; home now offers Resume Journey.
      await gp.getByRole('button', {name: 'Minimal HUD', exact: true}).click();
      assert.equal(await stage.getAttribute('data-hud'), 'minimal');
      await gp.screenshot({path: join(out, tag + '-l01-minimal.png')});
      await gp.getByRole('button', {name: 'Cinematic mode', exact: true}).click();
      await gp.screenshot({path: join(out, tag + '-l01-cinematic.png')});
      await gp.getByRole('button', {name: 'Show interface', exact: true}).click();
      await gp.getByRole('button', {name: 'Exit world', exact: true}).click();
      await gp.getByRole('heading', {name: 'Choose your Higher Self'}).waitFor();
      await gp.goto(base + '/', {waitUntil: 'networkidle'});
      await gp.getByRole('link', {name: 'Resume Journey', exact: true}).waitFor();
      await gp.screenshot({path: join(out, tag + '-l01-home-resume.png')});
      (results.l01 ??= []).push({tag, joystick: {start, afterStick}, autoWalkArrived: arrived, journeyRestored: {saved, back}, travelled: ['sanctuary', world.id]});
    } catch (e) {
      results.errors.push(tag + ' L-01 portal failed: ' + (e instanceof Error ? e.message : String(e)));
    } finally {
      if (gp) settleContextLoss(gp);
      results.errors.push(...l01Errors);
      await gp?.close();
    }
    await context.close();
  }

  // Verify both real model selections and persistence, not merely the radio state.
  {
    const context = await browser.newContext({viewport: {width: 1366, height: 900}});
    const errors = [];
    const page = await open(context, '/avatar', 'avatar', errors);
    const status = page.getByTestId('avatar-loaded-model');
    await status.filter({hasText: 'lemurian-linen-feminine.glb'}).waitFor({timeout: 60000});
    const playback = [], parity = [];
    for (const id of avatarNames) {
      const model = 'lemurian-linen-' + id + '.glb';
      const choice = page.getByLabel('Lemurian linen · ' + id);
      await choice.click();
      await status.filter({hasText: model}).waitFor({timeout: 60000});
      assert.ok(await choice.isChecked(), id + ' valid look did not remain selected');
      await observeAvatar(page, model);
      assert.match(await status.textContent(), /13 clips/);
      for (const clip of clips) {
        const button = page.getByRole('button', {name: clip, exact: true});
        await button.click();
        assert.equal(await button.getAttribute('aria-pressed'), 'true');
        await observeClip(page, model, clip);
        playback.push({id,clip,poseChanged:true});
      }
      await page.getByRole('button', {name: 'Wave', exact: true}).click();
      await observeClip(page, model, 'Wave');
      await page.getByTestId('avatar-stage').screenshot({path: join(out, 'desktop-avatar-' + id + '.png')});
      await page.reload({waitUntil: 'networkidle'});
      await status.filter({hasText: 'lemurian-linen-' + id + '.glb'}).waitFor({timeout: 60000});
      assert.ok(await page.getByLabel('Lemurian linen · ' + id).isChecked());
      await observeAvatar(page, model);
      await page.getByRole('link', {name: 'Walk into the Sanctuary'}).click();
      await page.waitForURL('**/sanctuary');
      const worldCanvas = await observeAvatar(page, model);
      await worldCanvas.screenshot({path: join(out, 'desktop-sanctuary-avatar-' + id + '.png')});
      parity.push({id,studio:model,sanctuary:await worldCanvas.getAttribute('data-rendered-avatar')});
      await page.goto(base + '/avatar', {waitUntil:'networkidle'});
      await status.filter({hasText:model}).waitFor({timeout:60000});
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
    await observeAvatar(page, 'lemurian-linen-masculine.glb');
    await page.unroute(femaleUrl);
    await female.click();
    await status.filter({hasText: 'lemurian-linen-feminine.glb'}).waitFor({timeout: 60000});
    await observeAvatar(page, 'lemurian-linen-feminine.glb');
    await waitChecked(female, 'recovered feminine selection');
    assert.equal(await stored(), 'feminine');
    await male.click();
    await status.filter({hasText: 'lemurian-linen-masculine.glb'}).waitFor({timeout: 60000});
    await observeAvatar(page, 'lemurian-linen-masculine.glb');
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
    await status.filter({hasText: 'lemurian-linen-masculine.glb'}).waitFor({timeout: 60000});
    release();
    await page.unroute(femaleUrl);
    await waitChecked(male, 'newer masculine selection');
    assert.equal(await stored(), 'masculine');
    await page.reload({waitUntil: 'networkidle'});
    await status.filter({hasText: 'lemurian-linen-masculine.glb'}).waitFor({timeout: 60000});
    assert.ok(await male.isChecked());
    results.avatar = {loaded: true, restored: true, failedSelectionPreserved: true, recoveredValidSelection: true, staleSelectionRejected: true, clipsSelected: clips, playback, parity, errors};
    settleContextLoss(page);
    results.errors.push(...errors);
    await context.close();
  }

  // Multiplayer: two travelers in one browser meet in the Community Circle local room and chat.
  // Do not force clicks: verify the actual visible state after each user interaction.
  {
    const context = await browser.newContext({viewport: {width: 1366, height: 900}});
    const errors = [];
    const pages = [];
    const diagnostics = [];
    const panel = page => page.getByRole('complementary', {name: 'World social controls'});
    async function clickControl(page, locator) {
      await page.bringToFront();
      await locator.waitFor({state: 'visible', timeout: 30000});
      await locator.evaluate(el => el.scrollIntoView({block: 'center', inline: 'nearest', behavior: 'instant'}));
      await locator.click({timeout: 30000});
    }
    async function inspectRoom(page, label) {
      const state = await panel(page).innerText({timeout: 5000}).catch(() => 'Panel unavailable');
      diagnostics.push({label, state: state.slice(0, 1600)});
    }
    try {
      for (const [i, label] of ['mp-a','mp-b'].entries()) {
        const page = await open(context, '/sanctuary', label, errors);
        pages.push(page);
        await clickControl(page, page.getByRole('button', {name: 'Meet travelers at the Community Circle'}));
        await clickControl(page, panel(page).getByRole('button', {name: 'Join local social preview'}));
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
      await pages[0].screenshot({path: join(out, 'desktop-multiplayer-a.png')});
      await pages[1].screenshot({path: join(out, 'desktop-multiplayer-b.png')});
      await pages[1].setViewportSize({width: 390, height: 844});
      await checkOverflow(pages[1], 'mobile multiplayer');
      await pages[1].screenshot({path: join(out, 'mobile-390-multiplayer-b.png'), fullPage: true});
      results.multiplayer = {travelersSeeEachOther: true, chatDelivered: true, diagnostics, errors};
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
  for (const [w, h, tag] of [[1366, 900, 'desktop'], [390, 844, 'mobile-390']]) {
    const context = await browser.newContext({viewport: {width: w, height: h}, isMobile: w === 390, hasTouch: w === 390, deviceScaleFactor: 1});
    for (const world of worlds) {
      const errors = [];
      let page, portal = null;
      try {
      page = await open(context, '/worlds?world=' + world.id, tag + ' ' + world.id, errors);
      await page.getByRole('button', {name: 'Open 3D viewer'}).click();
      await page.getByLabel('World render status').filter({hasText: 'World geometry loaded · ' + world.title}).waitFor({timeout: 60000});
      const canvas = await observeAvatar(page, 'lemurian-linen-feminine.glb');
      await page.waitForTimeout(700);
      const renderedStart = await canvas.evaluate(el => ({x:Number(el.dataset.renderedX),z:Number(el.dataset.renderedZ),frames:Number(el.dataset.renderedWalkFrames)}));
      await canvas.screenshot({path: join(out, tag + '-' + world.id + '-arrival.png')});
      const position = page.getByLabel('World position');
      const before = await position.textContent();
      const roleMap = page.getByRole('region', {name: 'World navigation map', exact: true});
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
        const button = page.getByRole('button', {name: direction[0].toUpperCase() + direction.slice(1), exact: true});
        const previous = await position.textContent();
        if (w === 390) await button.tap(); else await button.click();
        await page.waitForFunction(({previous}) => document.querySelector('[aria-label="World position"]')?.textContent !== previous, {previous}, {timeout: 5000});
      }
      assert.ok(steps > 0 && steps < 150 && (await position.textContent()) !== before, world.id + ' did not walk to target');
      assert.match(await guidance.textContent(), /within interaction range/);
      await checkOverflow(page, tag + ' ' + world.id);
      await canvas.scrollIntoViewIfNeeded();
      await page.waitForFunction(start => {
        const d = document.querySelector('canvas')?.dataset;
        return d && Math.hypot(Number(d.renderedX)-start.x, Number(d.renderedZ)-start.z) > .1 && Number(d.renderedWalkFrames) > start.frames;
      }, renderedStart, {timeout:30000});
      const renderedEnd = await canvas.evaluate(el => ({x:Number(el.dataset.renderedX),z:Number(el.dataset.renderedZ),frames:Number(el.dataset.renderedWalkFrames)}));
      assert.ok(Math.hypot(renderedEnd.x-renderedStart.x,renderedEnd.z-renderedStart.z) > .1, world.id + ' rendered avatar did not move');
      await canvas.screenshot({path: join(out, tag + '-' + world.id + '-walk.png')});
      if (target === 'station') {
        await page.getByRole('button', {name: 'Inspect field station', exact: true}).click();
        await page.getByText('Field station explored. This is a practice discovery, not verified impact.').waitFor();
      } else {
        const next = worlds.find(v => v.id === target.slice(5));
        assert.ok(next);
        const disposedBefore = contextLoss.get(page).intentional;
        await page.getByRole('button', {name: 'Enter nearby portal', exact: true}).click();
        await page.getByLabel('World render status').filter({hasText: 'World geometry loaded · ' + next.title}).waitFor({timeout: 60000});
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
        results.errors.push(tag + ' ' + world.id + ' walk failed: ' + (e instanceof Error ? e.message : String(e)));
      } finally {
        if (page) settleContextLoss(page);
        results.errors.push(...errors);
        await page?.close();
      }
    }
    await context.close();
  }
} catch (e) {
  results.errors.push('check failed: ' + (e instanceof Error ? e.message : String(e)));
} finally {
  await browser.close();
  server?.close();
  writeFileSync(join(out, 'results.json'), JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results, null, 2));
}
const bad = results.errors.length > 0 || results.pages.some((p) => p.overflow > 2) || !results.avatar || results.avatar.playback?.length !== 26 || results.avatar.parity?.length !== 2 || !results.multiplayer || results.walks?.length !== 14;
process.exit(bad ? 1 : 0);
