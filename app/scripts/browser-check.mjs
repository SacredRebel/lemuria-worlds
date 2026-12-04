// Browser acceptance for Lemuria Worlds: serves the built app, loads every world at 390 px and
// desktop, checks the avatar model loads, and proves two travelers see each other in a room.
// Usage (after `npm run assets && npm run build`): node scripts/browser-check.mjs
import {createServer} from 'node:http';
import {existsSync, mkdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {extname, join, normalize} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

const app = fileURLToPath(new URL('..', import.meta.url));
const dist = join(app, 'dist'), out = join(app, 'test-results/browser');
mkdirSync(out, {recursive: true});
const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.png': 'image/png', '.txt': 'text/plain'};
const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  let file = normalize(join(dist, decodeURIComponent(url.pathname)));
  if (!file.startsWith(dist) || !existsSync(file) || statSync(file).isDirectory()) file = join(dist, 'index.html');
  res.writeHead(200, {'content-type': types[extname(file)] ?? 'application/octet-stream'});
  res.end(readFileSync(file));
}).listen(4173);

const results = {pages: [], multiplayer: null, avatar: null, errors: []};
const browser = await chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const routes = [['home', '/'], ['sanctuary', '/sanctuary'], ['seven-worlds', '/worlds'], ['avatar', '/avatar'], ['portal', '/portal'], ['regenerate', '/regenerate'], ['black-mountain', '/worlds/black-mountain'], ['future-earth', '/worlds/future-earth']];
const ignorable = (t) => /WebGL|GPU stall|THREE\.WebGLRenderer: .*context|Failed to load resource: the server responded with a status of 404 \(\)$/i.test(t);

async function open(context, path, label, errors) {
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(label + ' pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !ignorable(m.text())) errors.push(label + ' console: ' + m.text().slice(0, 300)); });
  await page.goto('http://localhost:4173' + path, {waitUntil: 'networkidle', timeout: 60000});
  return page;
}

try {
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

  // Avatar: the Lemurian linen model loads, and the movement buttons switch clips.
  {
    const context = await browser.newContext({viewport: {width: 1366, height: 900}});
    const errors = [];
    const page = await open(context, '/avatar', 'avatar', errors);
    await page.getByText(/Model ready|Your traveler will enter/).waitFor({timeout: 60000});
    await page.getByRole('button', {name: 'Wave'}).click();
    await page.waitForTimeout(1500);
    await page.screenshot({path: join(out, 'desktop-avatar-wave.png')});
    await page.getByLabel('Lemurian linen · masculine').check();
    await page.getByText('Your traveler will enter every world in this look.').waitFor({timeout: 60000});
    await page.waitForTimeout(1500);
    await page.screenshot({path: join(out, 'desktop-avatar-masculine.png')});
    results.avatar = {loaded: true, errors};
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

  // Seven worlds: open the 3D viewer.
  for (const [w, h, tag] of [[1366, 900, 'desktop'], [390, 844, 'mobile-390']]) {
    const context = await browser.newContext({viewport: {width: w, height: h}});
    const errors = [];
    const page = await open(context, '/worlds?world=living-gardens', tag + ' gallery-3d', errors);
    await page.getByRole('button', {name: 'Open 3D viewer'}).click();
    await page.waitForTimeout(6000);
    results.gallery3d = {...(results.gallery3d ?? {}), [tag]: {canvases: await page.locator('canvas').count()}};
    await page.screenshot({path: join(out, `${tag}-seven-worlds-3d.png`)});
    results.errors.push(...errors);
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
const bad = results.errors.length > 0 || results.pages.some((p) => p.overflow > 2) || !results.avatar || !results.multiplayer;
process.exit(bad ? 1 : 0);
