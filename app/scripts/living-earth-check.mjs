// Browser acceptance for Living Earth (V17): plays an activity from start to completion with real
// taps and keys, reloads mid-way to prove save/resume, and checks the hub, preparation checklist,
// keyboard control and layout at desktop and 390 px. Screenshots go to test-results/browser.
// Usage (after `npm run build`): node scripts/living-earth-check.mjs
// LEMURIA_BASE_URL=https://… runs the same checks against a deployment (no local server).
import {createServer} from 'node:http';
import {existsSync, mkdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {extname, join, normalize} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const app = fileURLToPath(new URL('..', import.meta.url));
const dist = process.env.LEMURIA_DIST ?? join(app, 'dist'), out = join(app, 'test-results/browser');
mkdirSync(out, {recursive: true});
const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png'};
const remote = process.env.LEMURIA_BASE_URL?.replace(/\/+$/, '');
const port = Number(process.env.LEMURIA_PORT ?? 4175);
const base = remote || 'http://localhost:' + port;
const server = remote ? null : createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  let file = normalize(join(dist, decodeURIComponent(url.pathname)));
  if (!file.startsWith(dist + '/') || !existsSync(file) || statSync(file).isDirectory()) {
    if (extname(url.pathname)) { res.writeHead(404); res.end('Missing asset'); return; }
    file = join(dist, 'index.html');
  }
  res.writeHead(200, {'content-type': types[extname(file)] ?? 'application/octet-stream'});
  res.end(readFileSync(file));
}).listen(port);

const results = {base, steps: [], errors: []};
const step = (name, detail = '') => { results.steps.push({name, detail}); console.log('✓', name, detail); };
const browser = await chromium.launch();

async function overflow(page, label) {
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(extra <= 2, label + ' overflows horizontally by ' + extra + ' px');
}
const layout = page => page.getByRole('grid').getByRole('button').evaluateAll(cells => cells.map(c => (c.getAttribute('aria-label') ?? '').replace(/, water .*$/, '')));
const goalsDone = page => page.locator('section[aria-label="Goals"] li').filter({hasText: '— done.'}).count();

async function run(viewport, label) {
  const context = await browser.newContext({viewport, acceptDownloads: true});
  const page = await context.newPage();
  page.on('pageerror', e => results.errors.push(label + ': ' + e.message));
  page.on('console', m => { if (m.type() === 'error') results.errors.push(label + ' console: ' + m.text()); });

  await page.goto(base + '/living-earth');
  await page.getByRole('heading', {name: /Read the land/}).waitFor({timeout: 30000});
  assert.equal(await page.locator('section[aria-label="Activities"] article').count(), 10, 'ten activities');
  assert.equal(await page.getByText('Not started').count(), 10, 'fresh player sees ten unstarted activities');
  await page.getByRole('heading', {name: 'Verified on Playground'}).waitFor();
  await overflow(page, label + ' hub');
  await page.screenshot({path: join(out, label + '-living-earth-hub.png'), fullPage: true});
  step(label + ' hub', '10 activities, verified section separate');

  // First five minutes: one button into the watershed, where Look is already selected.
  await page.getByRole('button', {name: /Start here/}).click();
  const grid = page.getByRole('grid');
  await grid.waitFor();
  assert.equal(await page.getByRole('gridcell').count(), 36, '6 × 6 land');
  assert.equal(await page.getByRole('radio', {name: /Look/}).getAttribute('aria-checked'), 'true', 'Look is the first tool');
  await grid.getByRole('button').nth(8).click();
  await page.getByRole('status').filter({hasText: /Row 2, column 3/}).waitFor();
  assert.equal(await goalsDone(page), 1, 'tracing the water meets the first goal');
  await page.screenshot({path: join(out, label + '-living-earth-watershed-look.png'), fullPage: true});
  step(label + ' first goal by looking', 'Look → tap → goal 1 done');

  // Keyboard: arrow keys move between cells.
  await grid.getByRole('button').nth(8).focus();
  await page.keyboard.press('ArrowRight');
  assert.match(await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? ''), /Row 2, column 4/);
  await page.keyboard.press('ArrowDown');
  assert.match(await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? ''), /Row 3, column 4/);
  step(label + ' keyboard', 'arrow keys move focus across the grid');

  // Play with hints: each hint selects the tool and focuses the cell; Enter acts on it.
  let reloaded = false, moves = 0;
  for (let k = 0; k < 40 && !(await page.getByRole('button', {name: 'Finish design'}).isVisible()); k++) {
    await page.getByRole('button', {name: 'Hint'}).click();
    const said = await page.getByRole('status').first().innerText();
    if (/^Try /.test(said)) { await page.keyboard.press('Enter'); moves++; }
    if (!reloaded && moves === 3) {
      const before = await goalsDone(page), board = await layout(page);
      await page.reload();
      await grid.waitFor();
      assert.equal(await goalsDone(page), before, 'checkpoints survive a reload');
      assert.deepEqual(await layout(page), board, 'the layout survives a reload');
      reloaded = true;
      step(label + ' save and resume', before + ' goals and the layout came back after reload');
    }
  }
  assert.ok(reloaded, 'reload checkpoint reached');
  await page.getByRole('button', {name: 'Finish design'}).click();
  await page.getByRole('heading', {name: /Design complete/}).waitFor();
  await page.getByRole('radio', {name: /Look/}).click().catch(() => {});
  await overflow(page, label + ' watershed');
  await page.screenshot({path: join(out, label + '-living-earth-watershed-complete.png'), fullPage: true});
  step(label + ' watershed completed', moves + ' hinted moves');

  // Retry: replaying a finished land rebuilds the same land empty.
  await page.getByRole('button', {name: 'Replay this land'}).click();
  assert.equal(await goalsDone(page), 0, 'replay starts fresh');
  await page.getByRole('button', {name: 'All activities'}).click();
  const card = page.locator('article', {hasText: 'Explore a watershed'});
  await card.getByText('Complete', {exact: false}).first().waitFor();
  step(label + ' retry and hub status', 'replayed land is fresh; hub keeps the completion');

  // Real-world preparation stays a checklist; download only when every check is ticked.
  const prep = page.locator('section#prepare');
  const download = prep.getByRole('button', {name: 'Download preparation notes'});
  assert.equal(await download.isDisabled(), true);
  for (const box of await prep.getByRole('checkbox').all()) await box.check();
  const [file] = await Promise.all([page.waitForEvent('download'), download.click()]);
  const packet = JSON.parse(readFileSync(await file.path(), 'utf8'));
  assert.equal(packet.status, 'self_reported_preparation_only');
  await page.locator('article', {hasText: 'Prepare a real-world contribution'}).getByText('Complete').waitFor();
  step(label + ' preparation checklist', 'packet status ' + packet.status);

  // A second design activity at this size, for layout and screenshots.
  await page.locator('article', {hasText: 'Restore a village gathering space'}).getByRole('button', {name: 'Play'}).click();
  await grid.waitFor();
  await page.getByRole('radio', {name: /Clear/}).click();
  const rubble = grid.getByRole('button', {name: /Rubble/}).first();
  await rubble.click();
  await page.getByRole('status').filter({hasText: /Rubble cleared/}).waitFor();
  await overflow(page, label + ' gathering');
  await page.screenshot({path: join(out, label + '-living-earth-gathering.png'), fullPage: true});
  step(label + ' gathering', 'rubble cleared by tap');

  const text = await page.locator('main').innerText();
  assert.match(text, /Nothing here is verified, earns XP/);
  await context.close();
}

try {
  await run({width: 1280, height: 900}, 'desktop');
  await run({width: 390, height: 844}, 'mobile390');
  assert.deepEqual(results.errors, [], 'no page errors');
} finally {
  writeFileSync(join(out, 'living-earth.json'), JSON.stringify(results, null, 2));
  await browser.close();
  server?.close();
}
