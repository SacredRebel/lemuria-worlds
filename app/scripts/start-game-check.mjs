// L61-07 browser acceptance: the first-time journey through Start Game, at 1440x900 and at 375x812 with touch.
// Open /portal → one Start Game button in view (seven destinations folded under "Choose another place") → choose Village in the fold and arrive → return → choose the Sanctuary and
// enter → learn movement and camera → compass points to the objective → world map (M) → walk to a plot → plant
// and water it (first activity) → saved → reload → Resume. Synthetic guest only; nothing leaves the browser.
// Usage (after `npm run assets && npm run build`): node scripts/start-game-check.mjs
import {createServer} from 'node:http';
import {existsSync, mkdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {extname, join, normalize, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const app = fileURLToPath(new URL('..', import.meta.url));
const dist = join(app, 'dist'), out = join(app, 'test-results/browser');
mkdirSync(out, {recursive: true});
const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.png': 'image/png', '.q2': 'application/octet-stream'};
const port = 4177, base = 'http://localhost:' + port;
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let file = normalize(join(dist, path));
  if (!file.startsWith(dist + sep) || !existsSync(file) || statSync(file).isDirectory()) {
    if (extname(path)) { res.writeHead(404); res.end('Missing asset'); return; }
    file = join(dist, 'index.html');
  }
  res.writeHead(200, {'content-type': types[extname(file)] ?? 'application/octet-stream'}); res.end(readFileSync(file));
}).listen(port);

const results = {base, runs: [], errors: []};
const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const position = async (page) => { const t = await page.locator('[aria-label="Portal position"]').first().textContent(); const m = t.match(/position (-?[\d.]+), (-?[\d.]+)/); return {x: +m[1], z: +m[2]}; };
const key = async (page, k, n = 1) => { for (let i = 0; i < n; i++) { await page.keyboard.press(k); await page.waitForTimeout(280); } };

for (const run of [{tag: 'desktop', viewport: {width: 1440, height: 900}}, {tag: 'phone-375', viewport: {width: 375, height: 812}, hasTouch: true, isMobile: true}]) {
  const errors = [], steps = [];
  const context = await browser.newContext({viewport: run.viewport, hasTouch: !!run.hasTouch, isMobile: !!run.isMobile, deviceScaleFactor: 1});
  await context.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, (r) => r.fulfill({status: 200, contentType: 'text/css', body: ''}));
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(run.tag + ' pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|DevTools|WebGL|GPU stall|context lost/i.test(m.text())) errors.push(run.tag + ' console: ' + m.text().slice(0, 240)); });
  const step = async (name, fn) => { try { await fn(); steps.push(name); } catch (e) { errors.push(run.tag + ' ' + name + ': ' + (e instanceof Error ? e.message.split('\n')[0] : String(e))); throw e; } };
  try {
    await step('open portal: Start Game panel, seven destinations, new game', async () => {
      await page.goto(base + '/portal?depth=portal', {waitUntil: 'domcontentloaded'});
      const panel = page.getByRole('region', {name: 'Start Game'});
      await panel.waitFor({timeout: 60000});
      assert.equal(await panel.locator('input[type=radio]').count(), 7);
      assert.ok(await panel.locator('input[type=radio]').first().isChecked(), 'Sanctuary is the default');
      // one main action, fully in view without scrolling; the other places are folded away
      const main = panel.getByRole('button', {name: 'Start Game', exact: true});
      const box = await main.boundingBox();
      assert.ok(box && box.y >= 0 && box.y + box.height <= run.viewport.height, 'Start Game button not fully in view: ' + JSON.stringify(box));
      assert.ok(box.height >= 44, 'tap target ' + box.height);
      assert.equal(await panel.locator('details').evaluate((d) => d.open), false, 'fold should start closed');
      assert.equal(await panel.locator('input[type=radio]').first().isVisible(), false);
      assert.ok(await panel.getByTestId('choose-first').isVisible(), 'a new player without a character is told to choose one first');
      assert.match(await panel.getByTestId('first-activity').textContent(), /Central Lemurian Sanctuary/);
      assert.equal(await page.getByRole('button', {name: 'Enter Lemuria', exact: true}).isVisible(), false, 'Enter Lemuria belongs in the fold');
      assert.ok(await page.getByRole('button', {name: 'Enter shared Lemuria'}).isVisible(), 'Enter shared Lemuria stays');
      assert.match(await panel.getByRole('status', {name: 'Save status'}).textContent(), /New game/);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(overflow <= 1, 'horizontal overflow ' + overflow);
      await page.setViewportSize({width: 330, height: 740});
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth) <= 1, 'overflow at 330');
      await page.setViewportSize(run.viewport);
      await page.screenshot({path: join(out, run.tag + '-new-player.png')});
      await panel.getByText('Choose another place').click();
      assert.equal(await panel.locator('details').evaluate((d) => d.open), true);
      assert.match(await panel.textContent(), /Proposal: not surveyed, georeferenced, acquired or entitled/);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth) <= 1, 'overflow with the fold open');
      await panel.scrollIntoViewIfNeeded(); await panel.screenshot({path: join(out, run.tag + '-start-game.png')});
    });
    await step('choose Lemuria Village and arrive there', async () => {
      const panel = page.getByRole('region', {name: 'Start Game'});
      await panel.getByRole('radio', {name: /Lemuria Village/}).check();
      assert.match(await panel.getByTestId('first-activity').textContent(), /Farm Stand/);
      await panel.getByRole('button', {name: 'Start Game', exact: true}).click();
      await page.waitForURL((u) => u.pathname === '/worlds/living-earth', {timeout: 30000});
      const rec = JSON.parse(await page.evaluate(() => localStorage.getItem('lemuria:start:v1:guest')));
      assert.equal(rec.destination, 'village');
    });
    await step('return: last destination remembered, choose the Sanctuary, Start Game enters the world', async () => {
      await page.goto(base + '/portal?depth=portal', {waitUntil: 'domcontentloaded'});
      const panel = page.getByRole('region', {name: 'Start Game'});
      await panel.waitFor({timeout: 60000});
      assert.match(await panel.getByRole('status', {name: 'Save status'}).textContent(), /Last played Lemuria Village/);
      assert.match(await panel.getByTestId('resume-line').textContent(), /last played/i);
      await page.screenshot({path: join(out, run.tag + '-returning-player.png')});
      await panel.getByText('Choose another place').click();
      assert.ok(await panel.getByRole('radio', {name: /Lemuria Village/}).isChecked(), 'last place is preselected');
      await panel.getByRole('radio', {name: /Central Lemurian Sanctuary/}).check();
      await panel.getByRole('button', {name: 'Resume Game', exact: true}).click({timeout: 60000});
      await page.locator('.world-hud-canvas canvas').waitFor({timeout: 120000});
      await page.waitForURL((u) => u.searchParams.get('depth') === 'world');
      await page.getByTestId('compass').waitFor();
    });
    await step('learn movement and camera', async () => {
      await page.evaluate(() => (document.activeElement instanceof HTMLElement) && document.activeElement.blur());
      const before = await position(page);
      await key(page, 'ArrowDown');
      const after = await position(page);
      assert.notDeepEqual(after, before, 'did not move');
      const covered = await page.locator('.world-hud-movement button').evaluateAll((all) => all.filter((b) => { const r = b.getBoundingClientRect(), y = [r.top + 3, r.top + r.height / 2, r.bottom - 3]; return y.some((v) => !b.contains(document.elementFromPoint(r.left + r.width / 2, v))); }).map((b) => b.getAttribute('aria-label') || b.textContent));
      assert.deepEqual(covered, [], 'movement controls covered by another panel');
      const camera = page.getByRole('button', {name: 'Camera', exact: true});
      await camera.click(); await camera.click();
      await page.evaluate(() => (document.activeElement instanceof HTMLElement) && document.activeElement.blur());
      assert.match(await page.getByTestId('quest-title').textContent(), /Interact with the world/);
    });
    await step('compass points west to the garden plot and save status shows saved', async () => {
      const bearing = +(await page.getByTestId('compass').getAttribute('data-bearing'));
      assert.ok(bearing > 200 && bearing < 340, 'bearing ' + bearing);
      assert.equal(await page.getByTestId('save-status').getAttribute('data-saved'), 'yes');
    });
    await step('world map opens with M, shows the journey, closes with Escape', async () => {
      await page.keyboard.press('m');
      const dialog = page.getByRole('dialog', {name: /World map/});
      await dialog.waitFor();
      assert.equal(await dialog.locator('[data-step="move"]').getAttribute('data-done'), 'yes');
      assert.equal(await dialog.locator('[data-step="activity"]').getAttribute('data-done'), 'no');
      assert.equal(await dialog.getByRole('navigation', {name: 'Other destinations'}).getByRole('link').count(), 6);
      await page.screenshot({path: join(out, run.tag + '-world-map.png')});
      await page.keyboard.press('Escape');
      await dialog.waitFor({state: 'detached'});
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Map (M)');
      await page.evaluate(() => (document.activeElement instanceof HTMLElement) && document.activeElement.blur());
    });
    await step('a page opened over the running world saves progress', async () => {
      await page.evaluate(() => { history.pushState(null, '', '/worlds/black-mountain'); dispatchEvent(new PopStateEvent('popstate')); });
      await page.waitForFunction(() => JSON.parse(localStorage.getItem('playground:sanctuary-campaign:v1:guest')).journey.blackMountain, null, {timeout: 60000});
      await page.goBack();
      await page.getByTestId('compass').waitFor({timeout: 60000});
      await page.evaluate(() => (document.activeElement instanceof HTMLElement) && document.activeElement.blur());
    });
    await step('walk to the north plot and plant and water it', async () => {
      for (let i = 0; i < 24; i++) {
        const p = await position(page);
        const dx = -7 - p.x, dz = -1 - p.z;
        if (Math.hypot(dx, dz) < 0.9) break;
        await key(page, Math.abs(dx) > Math.abs(dz) ? (dx < 0 ? 'ArrowLeft' : 'ArrowRight') : (dz < 0 ? 'ArrowUp' : 'ArrowDown'));
      }
      await key(page, 'e'); await key(page, 'e');
      await page.getByTestId('world-feedback').filter({hasText: /restored/}).waitFor({timeout: 10000});
    });
    await step('first activity done and saved on this device', async () => {
      await page.getByRole('button', {name: 'Map (M)'}).click();
      const dialog = page.getByRole('dialog', {name: /World map/});
      for (const s of ['account', 'destination', 'move', 'explore', 'activity', 'saved']) assert.equal(await dialog.locator(`[data-step="${s}"]`).getAttribute('data-done'), 'yes', s);
      await dialog.getByRole('button', {name: 'Close map'}).click();
      const saved = await page.evaluate(() => localStorage.getItem('playground:sanctuary-campaign:v1:guest'));
      assert.ok(saved && saved.includes('north'), 'campaign not saved');
      assert.equal(JSON.parse(saved).journey.blackMountain, true, 'the world overwrote progress another page saved');
      await page.screenshot({path: join(out, run.tag + '-first-activity.png')});
    });
    await step('reload and resume', async () => {
      await page.goto(base + '/portal?depth=portal', {waitUntil: 'domcontentloaded'});
      const panel = page.getByRole('region', {name: 'Start Game'});
      await panel.waitFor({timeout: 60000});
      assert.match(await panel.getByRole('status', {name: 'Save status'}).textContent(), /Last played Central Lemurian Sanctuary/);
      assert.match(await panel.getByTestId('resume-line').textContent(), /^Chapter \d · /);
      await panel.getByRole('button', {name: 'Resume Game', exact: true}).waitFor({timeout: 60000});
      await panel.getByRole('button', {name: 'Resume Game', exact: true}).click({timeout: 60000});
      await page.getByTestId('compass').waitFor({timeout: 120000});
      assert.doesNotMatch(await page.getByTestId('quest-title').textContent(), /Take your first steps|Interact with the world/);
    });
  } catch { /* recorded in errors */ }
  results.runs.push({tag: run.tag, steps});
  results.errors.push(...errors);
  await context.close();
}
await browser.close(); server.close();
writeFileSync(join(out, 'start-game-check.json'), JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
if (results.errors.length) process.exit(1);
