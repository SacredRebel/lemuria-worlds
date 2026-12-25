// Founders Collection browser acceptance: the built app, the generated residence GLBs, the R3F renderer and
// the real walking loop in Chromium. Desktop: every one of the ten residences is chosen from the collection,
// entered through its front door and toured room by room (stairs included) by the guide, all from the rows of the
// game menu (Map: Places, Travel, Study), then left and the collection returned to. 390 px: the collection, Oak Court's tour, and the touch pad.
// Usage (after `npm run assets && npm run build`): node scripts/residence-check.mjs [--part=2/4]
// All tours together take longer than one CI job may run, so CI walks them in four parts side by side; without --part all of them run.
import {createServer} from 'node:http';
import {existsSync, mkdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {extname, join, normalize} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import * as ui from './menu-kit.mjs';

const app = fileURLToPath(new URL('..', import.meta.url));
const dist = join(app, 'dist'), out = join(app, 'test-results/browser');
mkdirSync(out, {recursive: true});
const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.png': 'image/png', '.q2': 'application/octet-stream'};
const base = 'http://localhost:4174';
const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  let file = normalize(join(dist, decodeURIComponent(url.pathname)));
  if (!file.startsWith(dist + '/') || !existsSync(file) || statSync(file).isDirectory()) {
    if (extname(url.pathname)) { res.writeHead(404); res.end('Missing asset'); return; }
    file = join(dist, 'index.html');
  }
  res.writeHead(200, {'content-type': types[extname(file)] ?? 'application/octet-stream'});
  res.end(readFileSync(file));
}).listen(4174);

const manifest = JSON.parse(readFileSync(join(app, '../assets/export/worlds/residences/manifest.json'), 'utf8'));
const houses = manifest.assets.filter((a) => a.lod === 0);
const short = (id) => id.replace(/^residence-/, '').replace(/^\d+-/, '');
const [PART, PARTS] = (process.argv.find((a) => a.startsWith('--part='))?.slice(7) ?? '1/1').split('/').map(Number);
if (!(PART >= 1 && PART <= PARTS)) throw Error('--part=1/4 to 4/4');
// The kinds of room a design idea is written for (game/place-interactions.ts), and the kind of every room of a house, from its model.
const IDEAS = new Set([...readFileSync(join(app, 'src/game/place-interactions.ts'), 'utf8').split('roomInsights:')[1].split('\n};')[0].matchAll(/^ {2}(\w+): \{theme:/gm)].map((m) => m[1]));
if (IDEAS.size < 10) throw Error('the written design ideas were not found');
function roomUses(house) {
  const file = ['residences', 'village', 'sacred'].map((d) => join(app, '../assets/export/worlds', d, house.file)).find(existsSync), glb = readFileSync(file);
  let rooms = null; const walk = (o) => { if (rooms || !o || typeof o !== 'object') return; if (Array.isArray(o.rooms) && o.rooms[0]?.use) rooms = o.rooms; else Object.values(o).forEach(walk); };
  const {nodes, scenes, extras, asset} = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString()); walk({nodes, scenes, extras, asset});
  return new Map((rooms ?? []).toReversed().map((x) => [x.name, x.use]));   // the first of two rooms of one name counts, as on the page
}
let counted = 0, wanted = 0;
/** Whether this part walks the next tour. */
const mine = () => { const yes = counted++ % PARTS === PART - 1; if (yes) wanted++; return yes; }, first = PART === 1;
const results = {base, collection: [], journey: null, tours: [], keyboard: null, touch: null, errors: []};
const browser = await chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});

async function open(context, label, errors) {
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(label + ' pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|Download the React DevTools/i.test(m.text())) errors.push(label + ' console: ' + m.text().slice(0, 300)); });
  page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) errors.push(label + ' HTTP ' + r.status() + ' ' + new URL(r.url()).pathname); });
  await page.goto(base + '/worlds/residences', {waitUntil: 'networkidle', timeout: 60000});
  await page.getByTestId('residence-collection').waitFor({timeout: 30000});
  return page;
}
const state = (page) => page.evaluate(() => window.__lemuriaResidence ?? null);
async function waitFor(page, test, arg, seconds) {
  await page.waitForFunction(test, arg, {timeout: seconds * 1000, polling: 250});
  return state(page);
}
/** The view has settled after the last change and the traveller is in frame and in sight (residence-view.ts). */
async function settle(page, seconds = 45) {
  const t0 = Date.now();
  try { await page.waitForFunction(() => { const v = window.__lemuriaResidence?.view; return v && v.settled && v.clear && v.visible && v.inFrame; }, null, {timeout: seconds * 1000, polling: 200}); }
  catch { /* reported by the caller from the state below */ }
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  const view = (await state(page))?.view ?? null;
  return view && {...view, settleMs: Date.now() - t0};
}
/** Pixel check of the 3D view, without the menu's buttons over it: the share of the most common colour (3 bits per channel) and how many colours hold
 * at least 0.5% of it. A view filled by one surface (a roof, a berm, a crown) scores dominant > 0.6 with few colours. */
async function pixels(page) {
  const png = await page.getByTestId('residence-canvas').screenshot({style: '.nm-menu{display:none!important}'});
  return page.evaluate(async (b64) => {
    const img = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob());
    const c = new OffscreenCanvas(img.width, img.height), g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, img.width, img.height).data, bins = new Uint32Array(512), n = d.length / 4;
    for (let i = 0; i < d.length; i += 4) bins[(d[i] >> 5) * 64 + (d[i + 1] >> 5) * 8 + (d[i + 2] >> 5)]++;
    let top = 0, used = 0; for (const v of bins) { top = Math.max(top, v); if (v / n >= 0.005) used++; }
    return {dominant: +(top / n).toFixed(3), colours: used, width: img.width, height: img.height};
  }, png.toString('base64'));
}
/** Opens a row of the menu, as soon as the building has handed it over; the menu lies over the house and the house waits. */
const row = (page, part, tab, id) => page.waitForFunction(([p, t, i]) => { const m = window.__lemuriaMenu; if (!m || m.part === 'none') return false; m.show(p, t, i); return m.chosen === i; }, [part, tab, id], {timeout: 60000, polling: 300});
/** Opens a row and does what it is for (the button at the bottom line): the menu closes and the guide sets off. */
async function go(page, tab, id) {
  await row(page, 'map', tab, id); await page.evaluate(() => window.__lemuriaMenu.root.querySelector('#foot [data-enter]').click()); await ui.walking(page);
  if (id !== 'back') await page.waitForFunction(() => window.__lemuriaResidence?.guiding, null, {timeout: 3000, polling: 50}).catch(() => {});   // already on the spot, or there sooner than we look
}
/** The page about the building: its progress, the idea of the room one stands in, the ways out. */
const about = async (page) => { await row(page, 'map', 'study', 'about-building'); await page.getByTestId('place-progress').waitFor({timeout: 30000}); };
/** Sideways, in the page itself too: it scrolls inside the game screen. */
const sideways = (page) => page.evaluate(() => Math.max(document.documentElement.scrollWidth - innerWidth, ...[...document.querySelectorAll('.nm-page')].map((e) => e.scrollWidth - e.clientWidth)));
const slug = (s) => s.toLowerCase().replace(/[^a-z]+/g, '-').replace(/-$/, '');
// Calibrated on the 10 Dec captures: the flagged frames scored 0.82-0.95; good plan views 0.15-0.63, and the bird hide, a small dark box with a slit to look out, 0.70-0.75; a turf roof over a lawn, seen from behind, 0.55-0.66 by the light, a hall with tables the colour of its floor 0.71-0.79.
const MAX_DOMINANT = 0.8, MIN_COLOURS = 8, FEW = 0.7, plain = (px) => px.dominant > MAX_DOMINANT || px.colours < MIN_COLOURS && px.dominant > FEW; // upright on a phone the view now fills the whole screen: a terrace is sky, wall and lawn, few colours but no single surface
async function fps(page, ms = 2500) {
  return page.evaluate((ms) => new Promise((done) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < ms) requestAnimationFrame(f); else done(+(n * 1000 / (performance.now() - t0)).toFixed(1)); }; requestAnimationFrame(f); }), ms);
}

/** Chooses a residence from the collection, enters it and walks to every room with the guide (Shift = run). */
// The Founders Collection and the Lemuria Village (V34) share the card, the explorer and the walk.
const RESIDENCES = {short, card: 'residence-card-', collection: 'residence-collection', shot: 'residences'};
const villageShort = (id) => id.replace(/^village-\d+-/, '');
const VILLAGE = {short: villageShort, card: 'village-card-', collection: 'village-collection', shot: 'territory-l'};
const sacredShort = (id) => id.replace(/^l63-[a-z]{2}-\d{2}-/, '');
const SACRED = {short: sacredShort, card: 'sacred-card-', collection: 'sacred-collection', shot: 'sacred'};
async function tour(page, house, tag, errors, {shots = true, kind = RESIDENCES} = {}) {
  const t0 = Date.now(), id = kind.short(house.id), steps = [];
  await page.getByTestId(kind.card + id).click();
  const ready = await waitFor(page, (want) => window.__lemuriaResidence?.id === want && window.__lemuriaResidence.ready, house.concept, 90);
  steps.push({step: 'loaded', ...ready});
  if (shots) { await settle(page); await page.screenshot({path: join(out, `${tag}-${kind.shot}-${id}-approach.png`)}); }
  const frames = await fps(page);
  await page.keyboard.down('Shift');
  try {
    await go(page, 'travel', 'enter');
    steps.push({step: 'front door', ...await waitFor(page, () => { const s = window.__lemuriaResidence; return s && s.inside && !s.guiding; }, null, 90)});
    // L59-B: the front door's leaf swung open as the traveller came through it (game/PlaceDoors.tsx). A test machine draws only a few pictures a second, and the leaf moves with the pictures: it gets the time it needs.
    await page.waitForFunction((n) => (window.__lemuriaDoors?.[n] ?? 0) >= 0.5, house.concept + '-door', {timeout: 30000, polling: 100}).catch(() => {});
    const doors = await page.evaluate(() => window.__lemuriaDoors ?? null), front = doors?.[house.concept + '-door'];
    steps.push({step: 'door leaves', doors});
    if (!(front >= 0.5)) errors.push(`${tag} ${id}: the front door leaf is not open on entry (${JSON.stringify(doors)})`);
    await row(page, 'map', 'places', 'room-0'); const rooms = (await ui.rows(page)).filter((x) => x.id.startsWith('room-'));
    const uses = roomUses(house); if (!uses.size) errors.push(`${tag} ${id}: the model names no rooms`);
    for (const {id: at, name, text} of rooms) {
      const upper = /Upper level/.test(text);
      await go(page, 'places', at);   // by place in the list: a house can have two rooms of one name
      const s = await waitFor(page, ([n, up]) => { const s = window.__lemuriaResidence; return s && s.room === n && !s.guiding && (s.level === 1) === up; }, [name, upper], 120);
      // Every room: the view settles with the traveller in frame and in clear sight, then it is captured and
      // checked pixel by pixel (V32: the review found rooms filled by a roof, a berm, a crown or the loft).
      let view = await settle(page), px = shots ? await pixels(page) : null;
      // The camera chooses its place ten times a second; on a slow computer the first picture can still be the way there. Look once more before calling it plain.
      if (px && plain(px)) { await page.waitForTimeout(2000); view = await settle(page); px = await pixels(page); }
      const roomFps = await fps(page, 1200);
      steps.push({step: name, ...s, view, pixels: px, fps: roomFps});
      const where = `${tag} ${id} ${name}`;
      if (!view?.settled) errors.push(`${where}: the view did not settle (${JSON.stringify(view)})`);
      else if (!view.visible || !view.inFrame) errors.push(`${where}: the traveller is not in view (${JSON.stringify(view)})`);
      if (px && plain(px)) errors.push(`${where}: one surface fills the view (${JSON.stringify(px)})`);
      if (shots) await page.screenshot({path: join(out, `${tag}-${kind.shot}-${id}-${slug(name)}.png`)});
      // L59-B: every room shows its design idea, named for that room, and a way out is offered.
      await about(page);
      const idea = IDEAS.has(uses.get(name)), insight = idea ? await page.getByTestId('room-insight').innerText().catch(() => '') : '';   // no idea is written yet for a workshop, a seed vault and their like
      if (idea && !insight.toLowerCase().includes(name.toLowerCase())) errors.push(`${where}: no design idea shown for this room (${JSON.stringify(insight.slice(0, 80))})`);
      if (s.inside && !(await page.getByTestId('place-way-out').count())) errors.push(`${where}: no way out offered`);
    }
    await go(page, 'travel', 'exit');
    steps.push({step: 'exit', ...await waitFor(page, () => { const s = window.__lemuriaResidence; return s && !s.inside && !s.guiding && s.level === 0; }, null, 120)});
  } finally { await page.keyboard.up('Shift'); }
  await go(page, 'travel', 'back');
  await page.getByTestId(kind.collection).waitFor({timeout: 15000});
  return {id, ms: Date.now() - t0, fps: frames, steps};
}

try {
  for (const [w, h, tag] of [[1366, 900, 'desktop'], [390, 844, 'mobile-390']]) {
    const context = await browser.newContext({viewport: {width: w, height: h}, deviceScaleFactor: 1, hasTouch: tag !== 'desktop'});
    const errors = [], page = await open(context, tag, errors);
    const cards = await page.locator('[data-testid^="residence-card-"]').count();
    const overflow = await sideways(page);
    await page.screenshot({path: join(out, `${tag}-residences-collection.png`), fullPage: tag !== 'desktop'});
    results.collection.push({tag, cards, overflow});
    if (cards !== 10) errors.push(`${tag}: ${cards} residence cards, expected 10`);
    if (overflow > 2) errors.push(`${tag}: page overflows by ${overflow}px`);
    // The journey: the collection links to the Black Mountain twin, and the twin links back to the collection.
    if (tag === 'desktop') {
      try {
        const journey = await page.getByTestId('residence-journey').getByRole('link').allInnerTexts();
        await page.getByTestId('residence-journey').getByRole('link', {name: 'Black Mountain twin'}).click();
        await page.waitForURL('**/worlds/black-mountain', {timeout: 30000});
        await row(page, 'map', 'study', 'future-page'); await page.getByTestId('journey-founders').click(); await page.getByRole('option', {name: 'Go to Founders Collection'}).click(); // another place asks first
          // the proposal's own page is a row of the map
        await page.getByTestId('residence-collection').waitFor({timeout: 30000});
        results.journey = {links: journey, roundTrip: 'collection → Black Mountain twin → collection'};
      } catch (e) {
        errors.push(`${tag}: journey round trip failed: ${(e instanceof Error ? e.message : String(e)).split('\n')[0]}`);
        await page.goto(base + '/worlds/residences', {waitUntil: 'networkidle'});
      }
    }
    // 390 px: the four rooms the visual review flagged (Oak Court, Hillside Terraces, Earth-Sheltered, Timber Loft).
    const list = tag === 'desktop' ? houses : houses.filter((x) => /oak-court|hillside-terraces|earth-berm|timber-loft/.test(x.id));
    for (const house of list) {
      if (!mine()) continue;
      try { results.tours.push({tag, ...await tour(page, house, tag, errors)}); }
      catch (e) { errors.push(`${tag} ${short(house.id)} tour failed: ${(e instanceof Error ? e.message : String(e)).split('\n')[0]} at ${JSON.stringify(await state(page))}`); await page.goto(base + '/worlds/residences', {waitUntil: 'networkidle'}); }
    }
    // Free walking with the real input paths: arrow keys on desktop, the touch pad at 390 px.
    await page.getByTestId('residence-card-long-bench').click();
    await waitFor(page, () => window.__lemuriaResidence?.id === 'residence-02-long-bench' && window.__lemuriaResidence.ready, null, 90);
    await page.waitForTimeout(500);
    const before = await state(page);
    if (tag === 'desktop') {
      await page.getByTestId('residence-canvas').click({position: {x: 20, y: 20}});
      await page.keyboard.down('ArrowUp'); await page.waitForTimeout(2500); await page.keyboard.up('ArrowUp');
      const after = await state(page);
      results.keyboard = {before, after, moved: +(before.z - after.z).toFixed(2)};
      if (!(before.z - after.z > 0.5)) errors.push('desktop: ArrowUp did not walk the traveller forward');
    } else {
      const fwd = page.getByRole('group', {name: 'Move stick', exact: true});
      // A phone user must not have to scroll away from the 3D view to find the pad: opening a residence brings it on screen.
      const shown = await fwd.boundingBox(), vh = page.viewportSize().height;
      if (!shown || shown.y < 0 || shown.y + shown.height > vh) errors.push(`390 px: the walking stick is off screen when a residence opens (top ${shown?.y?.toFixed(0)} of ${vh})`);
      await fwd.scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
      const box = await fwd.boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 - 50, {steps: 3}); await page.waitForTimeout(2500); await page.mouse.up();
      const after = await state(page);
      results.touch = {before, after, moved: +(before.z - after.z).toFixed(2)};
      if (!(before.z - after.z > 0.5)) errors.push('390 px: the walking stick did not walk the traveller forward');
      await page.screenshot({path: join(out, `${tag}-residences-long-bench-walk.png`)});
    }
    if (tag === 'desktop' && first) {
      // Cross-world deep links (playground-app #104): every canonical link opens its residence directly and survives a
      // refresh; the path, full-id and number aliases settle on the canonical URL; an unknown link shows the collection with a notice.
      // Wait for the model to be ready, not just chosen: leaving mid-load revokes its texture blobs (console noise).
      const opened = (id) => waitFor(page, (want) => window.__lemuriaResidence?.id === want && window.__lemuriaResidence.ready, id, 90);
      const links = results.deepLinks = [];
      for (const house of houses) {
        const s = short(house.id), t0 = Date.now();
        try { await page.goto(base + '/worlds/residences?residence=' + s, {waitUntil: 'domcontentloaded'}); await opened(house.id); links.push({link: s, ms: Date.now() - t0}); }
        catch { errors.push(`deep link ?residence=${s} did not open ${house.id}`); }
      }
      const alias = async (path, id, label) => {
        try { await page.goto(base + path, {waitUntil: 'domcontentloaded'}); await opened(id); await page.waitForFunction((s) => new URL(location.href).searchParams.get('residence') === s, short(id), {timeout: 10000}); links.push({link: path, canonical: true}); }
        catch { errors.push(`${label} ${path} did not settle on ?residence=${short(id)}`); }
      };
      await alias('/worlds/residences/stone-tower', 'residence-06-stone-tower', 'path link');
      await alias('/worlds/residences?residence=residence-08-cloister', 'residence-08-cloister', 'full-id link');
      await alias('/worlds/residences?residence=l-house-pergola', 'residence-07-l-pergola', 'Playground slug');
      await alias('/worlds/residences?residence=earth-sheltered', 'residence-09-earth-berm', 'Playground slug');
      await alias('/worlds/residences?residence=10', 'residence-10-timber-loft', 'number link');
      try { await page.reload({waitUntil: 'domcontentloaded'}); await opened('residence-10-timber-loft'); links.push({link: 'refresh', kept: true}); }
      catch { errors.push('refresh did not keep the open residence'); }
      try { await page.goto(base + '/worlds/residences?residence=no-such-house', {waitUntil: 'domcontentloaded'}); await page.getByTestId('residence-unknown').waitFor({timeout: 30000}); await page.getByTestId('residence-collection').waitFor({timeout: 5000}); links.push({link: 'unknown', notice: true}); }
      catch { errors.push('an unknown residence link did not show the collection with a notice'); }
    }
    results.errors.push(...errors);
    await context.close();
  }
  // Lemuria Village (V34): the three territory-L buildings on the same explorer. Desktop tours all three;
  // 390 px tours the two-storey shop row. Deep link, alias and unknown link as for the residences.
  const village = JSON.parse(readFileSync(join(app, '../assets/export/worlds/village/manifest.json'), 'utf8')).assets.filter((a) => a.lod === 0);
  results.village = {collection: [], tours: [], links: []};
  for (const [w, h, tag] of [[1366, 900, 'desktop'], [390, 844, 'mobile-390']]) {
    const context = await browser.newContext({viewport: {width: w, height: h}, deviceScaleFactor: 1, hasTouch: tag !== 'desktop'});
    const errors = [], page = await open(context, tag + ' village', errors);
    await page.goto(base + '/worlds/village', {waitUntil: 'networkidle', timeout: 60000});
    await page.getByTestId('village-collection').waitFor({timeout: 30000});
    const cards = await page.locator('[data-testid^="village-card-"]').count(), overflow = await sideways(page);
    await page.screenshot({path: join(out, `${tag}-territory-l-collection.png`), fullPage: tag !== 'desktop'});
    results.village.collection.push({tag, cards, overflow});
    if (cards !== village.length) errors.push(`${tag}: ${cards} village cards, expected ${village.length}`);
    if (overflow > 2) errors.push(`${tag} village: page overflows by ${overflow}px`);
    for (const house of tag === 'desktop' ? village : village.filter((x) => /shop-row/.test(x.id))) {
      if (!mine()) continue;
      try { results.village.tours.push({tag, ...await tour(page, house, tag, errors, {kind: VILLAGE})}); }
      catch (e) { errors.push(`${tag} village ${villageShort(house.id)} tour failed: ${(e instanceof Error ? e.message : String(e)).split('\n')[0]} at ${JSON.stringify(await state(page))}`); await page.goto(base + '/worlds/village', {waitUntil: 'networkidle'}); }
    }
    if (tag === 'desktop' && first) {
      const opened = (id) => waitFor(page, (want) => window.__lemuriaResidence?.id === want && window.__lemuriaResidence.ready, id, 90);
      for (const [path, id] of [['/worlds/village?building=farm-stand', 'village-01-farm-stand'], ['/worlds/village?building=03', 'village-03-shop-row']]) {
        try { await page.goto(base + path, {waitUntil: 'domcontentloaded'}); await opened(id); await page.waitForFunction((s) => new URL(location.href).searchParams.get('building') === s, villageShort(id), {timeout: 10000}); results.village.links.push({link: path, canonical: villageShort(id)}); }
        catch { errors.push(`village link ${path} did not open ${id}`); }
      }
      try { await page.goto(base + '/worlds/village?building=no-such-building', {waitUntil: 'domcontentloaded'}); await page.getByTestId('village-unknown').waitFor({timeout: 30000}); results.village.links.push({link: 'unknown', notice: true}); }
      catch { errors.push('an unknown village link did not show the village with a notice'); }
    }
    results.errors.push(...errors);
    await context.close();
  }
  // Sacred Collection (L63-06): the Octave Hearth House toured room by room at desktop and 390 px, plus its links.
  const sacred = JSON.parse(readFileSync(join(app, '../assets/export/worlds/sacred/manifest.json'), 'utf8')).assets.filter((a) => a.lod === 0);
  results.sacred = {collection: [], tours: [], links: []};
  for (const [w, h, tag] of [[1366, 900, 'desktop'], [390, 844, 'mobile-390']]) {
    const context = await browser.newContext({viewport: {width: w, height: h}, deviceScaleFactor: 1, hasTouch: tag !== 'desktop'});
    const errors = [], page = await open(context, tag + ' sacred', errors);
    await page.goto(base + '/worlds/sacred', {waitUntil: 'networkidle', timeout: 60000});
    await page.getByTestId('sacred-collection').waitFor({timeout: 30000});
    const cards = await page.locator('[data-testid^="sacred-card-"]').count(), overflow = await sideways(page);
    await page.screenshot({path: join(out, `${tag}-sacred-collection.png`), fullPage: tag !== 'desktop'});
    results.sacred.collection.push({tag, cards, overflow});
    if (cards !== sacred.length) errors.push(`${tag}: ${cards} sacred cards, expected ${sacred.length}`);
    if (overflow > 2) errors.push(`${tag} sacred: page overflows by ${overflow}px`);
    for (const house of sacred) {
      if (!mine()) continue;
      try { results.sacred.tours.push({tag, ...await tour(page, house, tag, errors, {kind: SACRED})}); }
      catch (e) { errors.push(`${tag} sacred ${sacredShort(house.id)} tour failed: ${(e instanceof Error ? e.message : String(e)).split('\n')[0]} at ${JSON.stringify(await state(page))}`); await page.goto(base + '/worlds/sacred', {waitUntil: 'networkidle'}); }
    }
    if (tag === 'desktop' && first) {
      const opened = (id) => waitFor(page, (want) => window.__lemuriaResidence?.id === want && window.__lemuriaResidence.ready, id, 90);
      try { await page.goto(base + '/worlds/sacred?building=sg-01', {waitUntil: 'domcontentloaded'}); await opened(sacred[0].id); await page.waitForFunction((s) => new URL(location.href).searchParams.get('building') === s, sacredShort(sacred[0].id), {timeout: 10000}); results.sacred.links.push({link: 'sg-01', canonical: sacredShort(sacred[0].id)}); }
      catch { errors.push('sacred link ?building=sg-01 did not open the Octave Hearth House'); }
      try { await page.goto(base + '/worlds/sacred?building=no-such-building', {waitUntil: 'domcontentloaded'}); await page.getByTestId('sacred-unknown').waitFor({timeout: 30000}); results.sacred.links.push({link: 'unknown', notice: true}); }
      catch { errors.push('an unknown sacred link did not show the collection with a notice'); }
    }
    results.errors.push(...errors);
    await context.close();
  }
} catch (e) {
  results.errors.push('check failed: ' + (e instanceof Error ? e.message : String(e)));
} finally {
  await browser.close();
  server.close();
  writeFileSync(join(out, 'residences-results.json'), JSON.stringify(results, null, 2));
  const brief = (t) => ({tag: t.tag, id: t.id, ms: t.ms, fps: t.fps, steps: t.steps.map((s) => `${s.step}${s.level ? ' (upper)' : ''}${s.view ? ` [cut ${s.view.cut ?? '-'} step ${s.view.step} cam ${s.view.camera} ${s.view.visible ? 'visible' : 'HIDDEN'}${s.pixels ? ` dom ${s.pixels.dominant} col ${s.pixels.colours}` : ''} ${s.view.settleMs} ms ${s.fps} fps]` : ''}`).join(' → ')});
  console.log(JSON.stringify({...results, tours: results.tours.map(brief), village: results.village && {...results.village, tours: results.village.tours.map(brief)}, sacred: results.sacred && {...results.sacred, tours: results.sacred.tours.map(brief)}}, null, 2));
}
const walked = results.tours.length + (results.village?.tours ?? []).length + (results.sacred?.tours ?? []).length;
console.log(`part ${PART} of ${PARTS}: ${walked} of ${wanted} tours`);
const bad = results.errors.length > 0 || !wanted || walked !== wanted || !results.keyboard || !results.touch;
process.exit(bad ? 1 : 0);
