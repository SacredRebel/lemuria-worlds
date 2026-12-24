// Drawn buildings browser acceptance: the built app, the GLBs compiled from the L59 drawings and the real walking
// loop. Four buildings on desktop (public hall, home, wellness, studio) and one at 390 px with touch: choose it, go in
// by the drawn front door, let the guide walk to every room, step outside and return, all from the rows of the game menu.
// Every building's walk is proved without a browser in tests/drawn-buildings.test.ts.
// With --estates the same visit is paid to the founding estates (tests/founding-estates.test.ts) and Oak Sanctuary (tests/oak-sanctuary.test.ts).
// With --resort it is paid to the Lemuria World Resort (tests/resort.test.ts), the two-storey lodge's stairs included.
// With --sacred it is paid to the Sacred Collection: the nine homes of L70 (tests/sacred-collection.test.ts), every room, the tower's stairs included.
// Usage (after `npm run assets && npm run build`): node scripts/drawn-check.mjs [--estates | --resort | --sacred] [short id ...]
import {createServer} from 'node:http';
import {existsSync, mkdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {extname, join, normalize, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import * as ui from './menu-kit.mjs';

const app = fileURLToPath(new URL('..', import.meta.url)), dist = join(app, 'dist'), out = join(app, 'test-results/browser'), port = 4181, base = 'http://localhost:' + port;
mkdirSync(out, {recursive: true});
const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp'};
const server = createServer((req, res) => {
  const path = new URL(req.url, 'http://x').pathname; let file = normalize(join(dist, decodeURIComponent(path)));
  if (!file.startsWith(dist + sep) || !existsSync(file) || statSync(file).isDirectory()) { if (extname(path)) { res.writeHead(404); res.end(); return; } file = join(dist, 'index.html'); }
  res.writeHead(200, {'content-type': types[extname(file)] ?? 'application/octet-stream'}); res.end(readFileSync(file));
}).listen(port);
const asked = process.argv.slice(2).filter((a) => !['--estates', '--resort', '--sacred'].includes(a)), estates = process.argv.includes('--estates'), errors = [], tours = [];
const browser = await chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const resort = process.argv.includes('--resort');
const NINE = {'pentagram-court-house': 'l63-sg-02-', 'honeycomb-court-house': 'l63-sg-03-', 'golden-spiral-house': 'l63-sg-04-', 'sun-wheel-house': 'l63-sg-06-', 'ad-quadratum-house': 'l63-sg-07-', 'sunflower-pavilions': 'l63-sg-08-', 'ring-house': 'l63-sg-09-', 'pentagonal-tower-house': 'l63-sg-10-', 'isometric-hex-house': 'l63-sg-11-'};
const SET = process.argv.includes('--sacred') ? {page: '/worlds/sacred', card: 'sacred-card-', id: (s) => (NINE[s] ?? '') + s, count: 22, first: 'pentagram-court-house', name: 'sacred', tours: Object.keys(NINE)}
  : resort ? {page: '/worlds/resort', card: 'resort-card-', id: (s) => 'resort-' + s, count: 13, first: 'arrival-house', name: 'resort', tours: ['arrival-house', 'retreat-villa', 'water-court', 'international-healing-center']}
  : estates ? {page: '/worlds/estates', card: 'estate-card-', id: (s) => 'estate-' + s, count: 10, first: 'oak-sanctuary', name: 'estates', tours: ['oak-sanctuary', 'lemuria-signature-estate', 'aqua-sanctuary', 'mountain-panorama', 'earth-sanctuary']}
  : {page: '/worlds/drawn', card: 'drawn-card-', id: (s) => 'drawn-' + s, count: 30, first: 'l-arrival-visitor', name: 'drawn', tours: ['l-arrival-visitor', 'i-farmworker-homes-home3', 'd-healing-pav1', 'b-pods-pod']};
const until = (page, test, arg, s) => page.waitForFunction(test, arg, {timeout: Math.max(s, 150) * 1000, polling: 200});
/** Opens a row of the menu's Map, as soon as the building has handed it over. */
const row = (page, tab, id) => until(page, ([t, i]) => { const m = window.__lemuriaMenu; if (!m || m.part === 'none') return false; m.show('map', t, i); return m.chosen === i; }, [tab, id], 60);
/** Opens a row and does what it is for (the button at the bottom line): the menu closes and the guide sets off. */
async function go(page, tab, id) {
  await row(page, tab, id); await page.evaluate(() => window.__lemuriaMenu.root.querySelector('#foot [data-enter]').click()); await ui.walking(page);
  if (id !== 'back') await page.waitForFunction(() => window.__lemuriaResidence?.guiding, null, {timeout: 3000, polling: 50}).catch(() => {});   // already on the spot, or there sooner than we look
}

async function visit(short, w, h, tag) {
  const context = await browser.newContext({viewport: {width: w, height: h}, hasTouch: tag !== 'desktop'}), page = await context.newPage(), where = tag + ' ' + short, t0 = Date.now(), rooms = [];
  page.on('pageerror', (e) => errors.push(where + ' pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|React DevTools/i.test(m.text())) errors.push(where + ' console: ' + m.text().slice(0, 200)); });
  try {
    await page.goto(base + SET.page, {waitUntil: 'domcontentloaded'});
    await page.getByTestId(SET.card + short).waitFor({timeout: 30000});
    const cards = await page.locator(`[data-testid^="${SET.card}"]`).count(), over = await page.evaluate(() => Math.max(document.documentElement.scrollWidth - innerWidth, ...[...document.querySelectorAll('.nm-page')].map((e) => e.scrollWidth - e.clientWidth)));
    if (cards !== SET.count) errors.push(where + ': ' + cards + ' cards, expected ' + SET.count);
    if (over > 0) errors.push(where + ': the page scrolls sideways by ' + over + ' px');
    if (short === SET.first) await page.screenshot({path: join(out, tag + `-${SET.name}-collection.png`)});
    await page.getByTestId(SET.card + short).click();
    await until(page, (id) => window.__lemuriaResidence?.id === id && window.__lemuriaResidence.ready, SET.id(short), 60);
    const shot = async (n) => { await until(page, () => { const v = window.__lemuriaResidence?.view; return v && v.settled && v.visible && v.inFrame; }, null, 45).catch(() => errors.push(`${where} ${n}: the traveller is not in clear view`)); await page.screenshot({path: join(out, `${tag}-drawn-${short}-${n}.png`)}); };
    await shot('approach');
    await page.keyboard.down('Shift');
    await go(page, 'travel', 'enter');
    await until(page, () => { const s = window.__lemuriaResidence; return s?.inside && !s.guiding; }, null, 60);
    await row(page, 'places', 'room-0'); const names = (await ui.rows(page)).filter((x) => x.id.startsWith('room-')).map((x) => x.name);
    for (const [i, name] of names.entries()) {
      await go(page, 'places', 'room-' + i);
      await until(page, (n) => { const s = window.__lemuriaResidence; return s?.room === n && !s.guiding; }, name, 60).then(() => rooms.push(name), () => errors.push(`${where}: did not reach ${name}`));
      await shot(name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, ''));
    }
    await row(page, 'study', 'about-building'); const line = await page.getByTestId('place-progress').innerText();
    await go(page, 'travel', 'exit');
    await until(page, () => { const s = window.__lemuriaResidence; return s && !s.inside && !s.guiding; }, null, 60);
    await page.keyboard.up('Shift');
    await go(page, 'travel', 'back');
    await page.getByTestId(SET.card + short).waitFor({timeout: 15000});
    tours.push({where, rooms, of: names.length, progress: line, ms: Date.now() - t0});
  } catch (e) { errors.push(where + ': ' + String(e.message).split('\n')[0]); }
  await context.close();
}
const desktop = asked.length ? asked : SET.tours;
// One tour at a time: five software-rendered (swiftshader) tours at once starve the CPU runner's frames.
for (const s of desktop) await visit(s, 1366, 900, 'desktop');
await visit(estates ? desktop.at(-1) : desktop[0], 390, 844, 'mobile-390');
await browser.close(); server.close();
const result = {base, tours, errors}; writeFileSync(join(out, SET.name + '-results.json'), JSON.stringify(result, null, 2)); console.log(JSON.stringify(result, null, 2));
process.exit(errors.length || tours.length !== desktop.length + 1 || tours.some((t) => t.rooms.length !== t.of) ? 1 : 0);
