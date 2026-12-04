// Browser acceptance for Lemuria Worlds: serves the built app, loads every world at 390 px and
// desktop, checks the avatar model loads, and proves two travelers see each other in a room.
// Usage (after `npm run assets && npm run build`): node scripts/browser-check.mjs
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
const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  let file = normalize(join(dist, decodeURIComponent(url.pathname)));
  if (!file.startsWith(dist + '/') || !existsSync(file) || statSync(file).isDirectory()) {
    if (extname(url.pathname)) { res.writeHead(404); res.end('Missing asset'); return; }
    file = join(dist, 'index.html');
  }
  res.writeHead(200, {'content-type': types[extname(file)] ?? 'application/octet-stream'});
  res.end(readFileSync(file));
}).listen(4173);

const results = {pages: [], multiplayer: null, avatar: null, errors: []};
const browser = await chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const routes = [['home', '/'], ['sanctuary', '/sanctuary'], ['seven-worlds', '/worlds'], ['avatar', '/avatar'], ['portal', '/portal'], ['regenerate', '/regenerate'], ['black-mountain', '/worlds/black-mountain'], ['future-earth', '/worlds/future-earth'], ['builder', '/builder'], ['activities', '/activities'], ['build-future-earth', '/build-future-earth']];
const ignorable = (t) => /GPU stall due to ReadPixels/i.test(t);
const worlds = JSON.parse(readFileSync(join(app, 'src/worlds/seven-worlds/data/seven-worlds.v1.json'), 'utf8')).worlds;
const clips = ['Idle','Walk','Run','Wave','HeartGreeting','Meditation','Dance','Sit','Speak','Gesture','Listen','Smile','Blink'];
const avatarNames = ['feminine','masculine'];
function validateAvatar(id) {
  const bytes = readFileSync(join(dist, 'assets/avatars/lemurian-linen-' + id + '.glb'));
  assert.equal(bytes.readUInt32LE(0), 0x46546c67); assert.equal(bytes.readUInt32LE(4), 2); assert.equal(bytes.readUInt32LE(8), bytes.length);
  assert.equal(bytes.readUInt32LE(16), 0x4e4f534a);
  const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString());
  assert.deepEqual(gltf.animations.map(a => a.name).sort(), [...clips].sort());
  assert.ok(gltf.skins?.some(s => s.joints.length === 80), id + ' missing human rig');
  for (const clip of gltf.animations) assert.ok(clip.channels.length && clip.samplers.length, clip.name);
  return {id, clips: gltf.animations.map(a => a.name), bytes: bytes.length};
}
async function checkOverflow(page, label) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 2, label + ' horizontal overflow');
}


async function open(context, path, label, errors) {
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(label + ' pageerror: ' + e.message));
  page.on('console', (m) => { if ((m.type() === 'error' || /shader error|shader compilation|context lost/i.test(m.text())) && !ignorable(m.text())) errors.push(label + ' console: ' + m.text().slice(0, 300)); });
  page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) errors.push(label + ' HTTP ' + r.status() + ' ' + new URL(r.url()).pathname); if (/\.glb(?:\?|$)/i.test(r.url()) && !/model\/gltf-binary|application\/octet-stream/i.test(r.headers()['content-type'] ?? '')) errors.push(label + ' invalid GLB response'); });
  page.on('requestfailed', (r) => { if (!/ERR_ABORTED/.test(r.failure()?.errorText ?? '')) errors.push(label + ' request failed: ' + new URL(r.url()).pathname); });
  await page.goto('http://localhost:4173' + path, {waitUntil: 'networkidle', timeout: 60000});
  return page;
}

try {
  results.avatarFiles = avatarNames.map(validateAvatar);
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
      results.pages.push({tag, name, path, ms: Date.now() - t, canvases, overflow, heading, errors});
      results.errors.push(...errors);
      await page.close();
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
    for (const id of avatarNames) {
      await page.getByLabel('Lemurian linen · ' + id).check();
      await status.filter({hasText: 'lemurian-linen-' + id + '.glb'}).waitFor({timeout: 60000});
      assert.match(await status.textContent(), /13 clips/);
      for (const clip of clips) {
        const button = page.getByRole('button', {name: clip, exact: true});
        await button.click();
        assert.equal(await button.getAttribute('aria-pressed'), 'true');
      }
      await page.getByRole('button', {name: 'Wave', exact: true}).click();
      await page.waitForTimeout(750);
      await page.getByTestId('avatar-stage').screenshot({path: join(out, 'desktop-avatar-' + id + '.png')});
      await page.reload({waitUntil: 'networkidle'});
      await status.filter({hasText: 'lemurian-linen-' + id + '.glb'}).waitFor({timeout: 60000});
      assert.ok(await page.getByLabel('Lemurian linen · ' + id).isChecked());
    }
    results.avatar = {loaded: true, restored: true, clipsSelected: clips, errors};
    results.errors.push(...errors);
    await context.close();
  }

  // Multiplayer: two travelers in one browser meet in the Community Circle local room and chat.
  {
    const context = await browser.newContext({viewport: {width: 1366, height: 900}});
    const errors = [];
    const pages = [await open(context, '/sanctuary', 'mp-a', errors), await open(context, '/sanctuary', 'mp-b', errors)];
    for (const page of pages) {
      await page.bringToFront();
      await page.getByRole('button', {name: 'Meet travelers at the Community Circle'}).click();
      await page.getByRole('button', {name: 'Join local social preview'}).click({timeout: 15000});
      await page.getByRole('button', {name: 'People'}).click({force: true});
    }
    for (const page of pages) await page.getByText('1 in this room').first().waitFor({timeout: 20000});
    await pages[0].getByRole('button', {name: 'Chat'}).click({force: true});
    await pages[1].getByRole('button', {name: 'Chat'}).click({force: true});
    await pages[0].getByLabel('World message').fill('Hello from the circle');
    await pages[0].getByRole('button', {name: 'Send message'}).click({force: true});
    await pages[1].getByText('Hello from the circle').first().waitFor({timeout: 15000});
    await pages[0].screenshot({path: join(out, 'desktop-multiplayer-a.png')});
    await pages[1].screenshot({path: join(out, 'desktop-multiplayer-b.png')});
    await pages[1].setViewportSize({width: 390, height: 844});
    await pages[1].waitForTimeout(800);
    await pages[1].screenshot({path: join(out, 'mobile-390-multiplayer-b.png'), fullPage: true});
    results.multiplayer = {travelersSeeEachOther: true, chatDelivered: true, errors};
    results.errors.push(...errors);
    await context.close();
  }

  // Every gallery world: wait for real geometry, follow collision-aware directions and
  // interact at a station (or enter a portal). Capture the rendered scene, not the gallery card.
  results.walks = [];
  for (const [w, h, tag] of [[1366, 900, 'desktop'], [390, 844, 'mobile-390']]) {
    const context = await browser.newContext({viewport: {width: w, height: h}, isMobile: w === 390, hasTouch: w === 390, deviceScaleFactor: 1});
    for (const world of worlds) {
      const errors = [];
      const page = await open(context, '/worlds?world=' + world.id, tag + ' ' + world.id, errors);
      await page.getByRole('button', {name: 'Open 3D viewer'}).click();
      await page.getByLabel('World render status').filter({hasText: 'World geometry loaded · ' + world.title}).waitFor({timeout: 60000});
      const canvas = page.locator('canvas');
      assert.equal(await canvas.count(), 1);
      await canvas.scrollIntoViewIfNeeded();
      await page.waitForTimeout(700);
      await canvas.screenshot({path: join(out, tag + '-' + world.id + '-arrival.png')});
      const position = page.getByLabel('World position');
      const before = await position.textContent();
      const destination = page.getByLabel('Navigation destination');
      const options = await destination.locator('option').evaluateAll(nodes => nodes.map(n => n.value));
      const target = options.includes('station') ? 'station' : options.find(v => v.startsWith('gate:'));
      assert.ok(target, world.id + ' has no destination');
      await destination.selectOption(target);
      const guidance = page.getByLabel('Route guidance');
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
      await page.waitForTimeout(500);
      await canvas.screenshot({path: join(out, tag + '-' + world.id + '-walk.png')});
      if (target === 'station') {
        await page.getByRole('button', {name: 'Inspect field station', exact: true}).click();
        await page.getByText('Field station explored. This is a practice discovery, not verified impact.').waitFor();
      } else {
        const next = worlds.find(v => v.id === target.slice(5));
        assert.ok(next);
        await page.getByRole('button', {name: 'Enter nearby portal', exact: true}).click();
        await page.getByLabel('World render status').filter({hasText: 'World geometry loaded · ' + next.title}).waitFor({timeout: 60000});
      }
      results.walks.push({tag, world: world.id, steps, target, errors});
      results.errors.push(...errors);
      await page.close();
    }
    await context.close();
  }
} catch (e) {
  results.errors.push('check failed: ' + (e instanceof Error ? e.message : String(e)));
} finally {
  await browser.close();
  server.close();
  writeFileSync(join(out, 'results.json'), JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results, null, 2));
}
const bad = results.errors.length > 0 || results.pages.some((p) => p.overflow > 2) || !results.avatar || !results.multiplayer || results.walks?.length !== 14;
process.exit(bad ? 1 : 0);
