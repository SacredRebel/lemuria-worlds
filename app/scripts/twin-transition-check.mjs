// L60-07 browser acceptance: the Black Mountain map (twin) → a building in Worlds → back to the same building and
// phase on the map, with a reload in the middle, at desktop width and at 390 px with touch.
// Worlds side (always): the built app, the generated village GLBs, the map's row in the game menu (Map, Study), the walk-in explorer.
// Map side (with a black-mountain-spatial checkout beside this one, or in MAP_DIR): the real map page under /black-mountain/twin/.
// Without it the map side is reported as skipped and the Worlds side still runs from the map's link form.
// Usage (after `npm run assets && npm run build`): node scripts/twin-transition-check.mjs
import {mkdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium, devices} from 'playwright';
import * as ui from './menu-kit.mjs';
import {mapSide, routes, serveGame} from './one-server.mjs';

const app = fileURLToPath(new URL('..', import.meta.url));
const out = join(app, 'test-results/browser');
mkdirSync(out, {recursive: true});
// Since M2 the map lies under the game's own address (vercel.json): one server answers for both.
const port = 4176, {server, base} = await serveGame(port), TWIN = base + '/black-mountain';
const results = {base, mapSide: mapSide ? 'the real map page, from its own repository' : 'skipped: no map folder (MAP_DIR) or no three@0.170.0 (THREE_DIR)', runs: [], cases: [], errors: []};
const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});

const route = routes;
// The twin asks for an optional study pack that its repository builds but does not commit (scripts/build-study-packs.mjs);
// its 404 and the browser's matching console line are the twin's own, reported apart and never counted as a Worlds error.
const TWIN_PACK = TWIN + '/models/study-packs/pack.json';
results.twinKnown = [];
function watch(page, label, errors) {
  const onTwin = () => page.url().startsWith(TWIN + '/');
  page.on('pageerror', (e) => errors.push(label + ' pageerror: ' + e.message));
  // A page that is left while a model is still being unpacked breaks off its pictures; that is only a fault when nobody left.
  let gone = 0; page.on('framenavigated', (f) => { if (f === page.mainFrame()) gone = Date.now(); });
  page.on('console', async (m) => {
    if (/Couldn't load texture blob:/.test(m.text())) { const t = Date.now(); await new Promise((r) => setTimeout(r, 4000)); if (gone < t - 4000) errors.push(label + ' console: ' + m.text()); return; }
    if (m.type() !== 'error' || /favicon|Download the React DevTools|ERR_TUNNEL_CONNECTION_FAILED/i.test(m.text())) return;
    if (onTwin() && /^Failed to load resource: the server responded with a status of 404/.test(m.text())) results.twinKnown.push(label + ' twin console: ' + m.text().slice(0, 120));
    else errors.push(label + ' console: ' + m.text().slice(0, 300));
  });
  page.on('response', (r) => {
    if (r.status() < 400 || r.url().endsWith('/favicon.ico')) return;
    if (r.url() === TWIN_PACK) results.twinKnown.push(label + ' twin HTTP ' + r.status() + ' ' + r.url());
    else errors.push(label + ' HTTP ' + r.status() + ' ' + r.url().slice(0, 160));
  });
}
/** Opens a row of the menu, as soon as the page behind it has handed it over. */
const row = (page, part, tab, id) => page.waitForFunction(([p, t, i]) => { const m = window.__lemuriaMenu; if (!m || m.part === 'none') return false; m.show(p, t, i); return m.chosen === i; }, [part, tab, id], {timeout: 60000, polling: 400});
/** Opens a row and does what it is for: the button at the bottom line. */
const go = async (page, part, tab, id) => { await row(page, part, tab, id); await page.evaluate(() => window.__lemuriaMenu.root.querySelector('#foot [data-enter]').click()); };
/** What the menu says about the building on the map: Map, Study, first row. The village's own record of it arrives a moment later. */
async function panel(page, crosswalk) {
  await row(page, 'map', 'study', 'from-map'); await page.getByTestId('twin-arrival').waitFor({timeout: 30000});
  if (crosswalk) await page.waitForFunction((k) => document.querySelector('[data-testid=twin-arrival]')?.dataset.crosswalk === k, crosswalk, {timeout: 20000}).catch(() => {});
  return page.getByTestId('twin-arrival').evaluate((el) => ({building: el.dataset.building, phase: el.dataset.phase, crosswalk: el.dataset.crosswalk,
    name: window.__lemuriaMenu.root.querySelector('#detail h2')?.textContent, back: el.querySelector('[data-testid=twin-return]')?.getAttribute('href')?.split('#')[0], // the character card follows the #
    chapter: el.querySelector('[data-testid=twin-lesson-chapter]')?.textContent ?? null, box: (({left, right, top, bottom}) => ({left, right, top, bottom}))(el.getBoundingClientRect()), vw: innerWidth}));
}
/** A way out of the menu's page says where it goes and asks first; the visitor says yes. */
const yes = (page, to) => page.locator('.nm-menu').getByRole('option', {name: 'Go to ' + to}).click({timeout: 60000});
const inViewport = (p) => p.box.left >= 0 && p.box.right <= p.vw + 0.5;

async function journey(label, contextOptions) {
  const errors = [], run = {label, steps: []};
  const context = await browser.newContext(contextOptions);
  await route(context);
  const page = await context.newPage();
  watch(page, label, errors);
  const step = (name, data) => run.steps.push({name, ...data});

  // 1. On the map: phase 1, the farm stand (b029), walked inside; then the twin's own "Open in Lemuria Worlds" link.
  let entryUrl = base + '/worlds/black-mountain?twin=b029&phase=phase1&type=farm_stand&from=inside';
  if (mapSide) {
    await page.goto(TWIN + '/twin/', {waitUntil: 'load', timeout: 90000});
    await page.waitForFunction(() => window.__twin?.T, null, {timeout: 90000});
    await page.evaluate(() => { const t = window.__twin; t.applyScenario(1); t.enterBuilding(t.T.buildings.find((b) => b.id === 'b029')); });
    const link = page.locator('#b-worlds');
    await link.waitFor({state: 'attached', timeout: 45000});
    entryUrl = await link.getAttribute('href');
    step('map: building inspected', {href: entryUrl});
    if (await link.isVisible()) await link.click(); else await link.evaluate((a) => a.click());
  } else await page.goto(entryUrl);
  await page.waitForURL(/\/worlds\/black-mountain\?/, {timeout: 60000});
  // One line says where the visitor comes from and where the way back is.
  const said = await page.waitForFunction(() => { const t = window.__lemuriaMenu?.root.querySelector('.say')?.textContent; return t?.startsWith('From the map') ? t : null; }, null, {timeout: 60000}).then((h) => h.jsonValue(), () => null);
  if (!/Farm stand.*way back is in the menu, under Map/.test(said ?? '')) errors.push(label + ' the arrival line is missing: ' + said);
  let p = await panel(page, 'walk-in');
  await page.screenshot({path: join(out, `twin-arrival-${label}.png`)});
  // The land opens on the phase the visitor was looking at.
  await row(page, 'map', 'study', 'future-page'); const phase = await page.getByRole('heading', {name: /^Phase 1 ·/}).waitFor({timeout: 45000}).then(() => 1, () => 0);
  step('worlds: arrival', {url: page.url(), said, ...p, inViewport: inViewport(p), phaseSelected: phase});
  if (!phase) errors.push(label + ' the page did not open on phase 1');
  if (p.building !== 'b029' || p.phase !== 'phase1' || p.crosswalk !== 'walk-in' || !/Farm stand/.test(p.name ?? '')) errors.push(label + ' arrival panel wrong: ' + JSON.stringify(p));
  if (!p.chapter || !/Journey chapter [1-8]/.test(p.chapter)) errors.push(label + ' no chapter link on arrival');
  if (!inViewport(p)) errors.push(label + ' arrival panel off screen');

  // 2. Into the building it crosswalks to, and through its front door.
  await row(page, 'map', 'study', 'from-map'); await page.getByTestId('twin-enter-building').click(); await yes(page, 'Lemuria Village');
  await page.waitForURL(/\/worlds\/village\?building=farm-stand/, {timeout: 30000});
  await page.waitForFunction(() => window.__lemuriaResidence?.ready, null, {timeout: 90000});
  await ui.walking(page); await go(page, 'map', 'travel', 'enter');
  await page.waitForFunction(() => window.__lemuriaResidence?.inside, null, {timeout: 60000, polling: 250});
  await page.screenshot({path: join(out, `twin-inside-${label}.png`)});
  const room = await page.evaluate(() => window.__lemuriaResidence?.room);
  p = await panel(page, 'walk-in');
  // The way back stands beside the ways of the building itself: Map, Travel.
  await row(page, 'map', 'travel', 'back-to-map'); const ways = (await ui.rows(page)).map((r) => r.id);
  step('worlds: inside the building', {url: page.url(), room, back: p.back, inViewport: inViewport(p), ways});
  if (!inViewport(p) || !ways.includes('exit')) errors.push(label + ' the way back is not beside the ways of the building: ' + JSON.stringify({box: p.box, ways}));

  // 3. Reload: the building, the way back and the room progress are all still there.
  await page.reload({waitUntil: 'load'});
  await page.waitForFunction(() => window.__lemuriaResidence?.ready, null, {timeout: 90000});
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('playground:place-progress:v1:guest') ?? '{}'));
  const afterReload = await panel(page);
  step('worlds: reload', {url: page.url(), building: afterReload.building, phase: afterReload.phase, progress: saved['village-01-farm-stand'] ?? null});
  if (afterReload.building !== 'b029' || !saved['village-01-farm-stand']?.entered) errors.push(label + ' reload lost the visit: ' + JSON.stringify({afterReload, saved}));

  // 4. Another proposal page without the link: the tab still remembers the way back.
  await go(page, 'map', 'travel', 'back'); await page.getByTestId('village-collection').waitFor({timeout: 30000}); await ui.walking(page);
  await page.getByTestId('village-journey').getByRole('link', {name: 'Founders Collection'}).click();
  await page.waitForURL(/\/worlds\/residences$/, {timeout: 30000}); await page.getByTestId('residence-collection').waitFor({timeout: 30000}); await ui.walking(page);
  p = await panel(page);
  step('worlds: other page keeps the way back', {url: page.url(), back: p.back});

  // 5. Back to the map at the same building and phase: by the link on the page, or by the row of Map, Travel.
  if (label === 'desktop') await page.getByTestId('twin-return').click(); else await go(page, 'map', 'travel', 'back-to-map');
  await page.waitForURL((u) => u.href.startsWith(TWIN + '/twin/?building=b029&scenario=phase1'), {timeout: 60000});
  if (mapSide) {
    const arrived = await page.waitForFunction(() => window.__twinArrival ?? null, null, {timeout: 90000}).then((h) => h.jsonValue());
    step('map: back at the building', {url: page.url(), ...arrived});
    if (arrived.building !== 'b029' || arrived.scenario !== 'phase1') errors.push(label + ' map did not restore building and phase');
    await page.screenshot({path: join(out, `twin-back-${label}.png`), timeout: 120000}); // the whole map again, drawn in software here
  } else step('map: return address', {url: page.url()});

  run.errors = errors; results.runs.push(run); results.errors.push(...errors);
  await context.close();
}

async function single(label, query, crosswalk, expect, contextOptions) {
  const errors = [];
  const context = await browser.newContext(contextOptions);
  await route(context);
  const page = await context.newPage();
  watch(page, label, errors);
  await page.goto(base + '/worlds/black-mountain?' + query, {waitUntil: 'load'});
  const p = await panel(page, crosswalk), links = await page.getByTestId('twin-arrival').locator('a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  const ok = expect(p, links);
  if (!ok) errors.push(label + ' unexpected: ' + JSON.stringify({p, links}));
  await page.screenshot({path: join(out, `twin-${label}.png`), timeout: 120000});
  results.cases.push({label, query, ...p, links, ok, errors});
  results.errors.push(...errors);
  await context.close();
}

const desktop = {viewport: {width: 1440, height: 900}, deviceScaleFactor: 1};
const phone = {...devices['iPhone 13'], viewport: {width: 390, height: 844}, deviceScaleFactor: 1};
try {
  await journey('desktop', desktop);
  await journey('390', phone);
  await single('estate-home', 'twin=b001&phase=phase1&type=estate_home&from=walk', 'design-studies', (p, links) => p.crosswalk === 'design-studies' && /Estate residence/.test(p.name) && links.every((h) => !/residence=/.test(h ?? '')) && p.back === TWIN + '/twin/?building=b001&scenario=phase1', desktop);
  await single('solar-390', 'twin=b150&phase=phase3&type=solar', 'twin-only', (p) => p.crosswalk === 'twin-only' && /solar/i.test(p.name) && inViewport(p), phone);
  await single('later-phase', 'twin=b118&phase=phase1', 'walk-in', (p) => p.crosswalk === 'walk-in' && p.phase === 'phase3' && p.back === TWIN + '/twin/?building=b118&scenario=phase3', desktop);
  await single('hostile', 'twin=b001&phase=phase1&type=__proto__&from=//evil.example&return=https://evil.example', 'twin-only', (p, links) => p.name === 'Building b001' && links.every((h) => h.startsWith('/') || h.startsWith(TWIN + '/twin/?')), desktop);
} catch (e) { results.errors.push('fatal: ' + (e?.message ?? e)); }
await browser.close();
server.close();
writeFileSync(join(out, 'twin-transition-check.json'), JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
process.exit(results.errors.length ? 1 : 0);
