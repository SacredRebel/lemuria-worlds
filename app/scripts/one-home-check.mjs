// One home (M2, step A), in a real browser, PC and phone: from the start into Black Mountain by the menu, on through an arch of the
// map into a world, and back by the menu. One address, one record of what the player chose, the same character and way of moving, and
// never a second start screen in between. Usage (after `npm run build`, with black-mountain-spatial beside): node scripts/one-home-check.mjs [desktop|phone]
import assert from 'node:assert/strict';
import {mkdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import * as ui from './menu-kit.mjs';
import {mapSide, routes, serveGame} from './one-server.mjs';
const out = join(fileURLToPath(new URL('..', import.meta.url)), 'test-results/browser'); mkdirSync(out, {recursive: true});
assert.ok(mapSide, 'the map (black-mountain-spatial beside this repository, or MAP_DIR) and three@0.170.0 (THREE_DIR) are needed');
const only = process.argv[2], port = only === 'phone' ? 4189 : 4188, {base, close} = await serveGame(port), results = [], browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const shared = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('lemuria-shared-v1') ?? '{}'));
const go = async (p, part, tab, id) => { await p.waitForFunction(([a, b, c]) => { const m = window.__lemuriaMenu; if (!m || m.part === 'none') return false; m.show(a, b ?? undefined, c); return m.chosen === c; }, [part, tab, id], {timeout: 60000, polling: 300}); await p.evaluate(() => { const r = window.__lemuriaMenu.root; (r.querySelector('#foot [data-enter]') ?? r.querySelector('main [aria-current=true], main .on')).click(); }); };
for (const run of [{tag: 'desktop', viewport: {width: 1180, height: 720}}, {tag: 'phone', viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true}].filter((r) => !only || r.tag === only)) {
  const {tag, ...view} = run, errors = [], parts = [], steps = [], context = await browser.newContext({...view, deviceScaleFactor: 1}); await routes(context);
  // Every part the menu ever shows, over all pages: a start screen in between would stand here.
  await context.exposeFunction('__saw', (path, part) => { if (parts.at(-1) !== path + ' ' + part) parts.push(path + ' ' + part); });
  await context.addInitScript(() => { setInterval(() => { const m = window.__menuNow = window.__lemuriaMenu ?? window.__mapMenu; if (window.__menuUp && !window.__asked) { window.__asked = 1; window.__menuUp.then((a) => { window.__mapMenu = a.menu; }); } if (m) window.__saw(location.pathname, m.part + (m.over ? ' under a portal' : '')); }, 50); });
  const page = await context.newPage(); page.on('pageerror', (e) => errors.push(e.message)); page.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(base) && !/study-packs|favicon/.test(r.url())) errors.push(r.status() + ' ' + r.url()); });
  const asked = new Set(); page.on('request', (r) => { const u = new URL(r.url()); if (/vercel\.app$|lemuria\.life$/.test(u.hostname)) asked.add(u.href); });
  /** A picture for whoever looks at the run; a computer without a graphics card may be too busy for one. */
  const shot = (name) => page.screenshot({path: join(out, `one-home-${name}-${tag}.png`), timeout: 20000}).catch(() => {});
  const step = async (name, f) => { const t = Date.now(); try { await f(); steps.push(name + ' ' + Math.round((Date.now() - t) / 100) / 10 + ' s'); console.error(tag, steps.at(-1)); } catch (e) { errors.push(name + ': ' + e.message.split('\n').slice(0, 3).join(' ')); await page.screenshot({path: join(out, 'one-home-failed-' + tag + '.png')}).catch(() => {}); throw e; } };
  try {
    await step('the start; larger words, a way of moving, a quieter sound and light drawing are chosen', async () => {
      await page.goto(base + '/'); await page.waitForFunction(() => window.__lemuriaMenu?.part === 'circle', null, {timeout: 60000});
      await page.evaluate(() => localStorage.setItem('lemuria-shared-v1', JSON.stringify({text: 1.15, sound: 30, way: 'pockets', quality: 'light'})) /* the keepers of both worlds have let this player in before (ways-in-check plays who has not) */ ?? localStorage.setItem('lemuria-doors-v1', JSON.stringify({v: 1, open: {'black-mountain': '2026-12-01T00:00:00.000Z', 'living-earth': '2026-12-01T00:00:00.000Z'}, part: {}}))); await page.reload(); await page.waitForFunction(() => window.__lemuriaMenu?.part === 'circle', null, {timeout: 60000});
    });
    await step('the menu leads into Black Mountain, under the same address', async () => {
      parts.length = 0; await go(page, 'worlds', undefined, 'black-mountain'); await page.waitForURL((u) => u.pathname === '/black-mountain/twin/', {timeout: 120000, waitUntil: 'commit'});
      await page.waitForFunction(() => window.__twin?.T && window.__menuNow?.part === 'hud' && !window.__menuNow.over, null, {timeout: 240000}); assert.equal(new URL(page.url()).origin, base);
      const s = await shared(page); assert.equal(s.text, 1.15); assert.equal(s.sound, 30); assert.equal(s.way, 'pockets'); assert.equal(s.last, 'black-mountain');
      assert.ok(!parts.some((x) => x === '/black-mountain/twin/ circle'), 'a second start screen: ' + parts.join(' | '));
      await page.waitForFunction(() => window.__twin?.T, null, {timeout: 120000}); await shot('map');
    });
    await step('an arch of the map leads into Living Earth, no start in between', async () => {
      parts.length = 0; await page.evaluate(() => window.__twin.goPortal(window.__twin.portals.find((p) => p.id === 'living-earth'))); await page.waitForURL((u) => u.pathname === '/worlds/living-earth', {timeout: 120000, waitUntil: 'commit'}); assert.equal(new URL(page.url()).origin, base);
      await page.waitForFunction(() => window.__livingEarth?.arrived, null, {timeout: 120000}); assert.ok(!parts.some((x) => /living-earth circle|^\/ /.test(x)), 'a second start screen: ' + parts.join(' | '));
      const s = await shared(page); assert.equal(s.last, 'living-earth'); assert.equal(s.way, 'pockets'); assert.equal(s.sound, 30); await shot('world');
    });
    await step('and the menu leads back onto the map, to the arch one went through', async () => {
      const intro = page.getByRole('option', {name: 'Skip the prologue'}); if (await intro.isVisible().catch(() => false)) await intro.click();
      parts.length = 0; await go(page, 'worlds', undefined, 'black-mountain'); await page.waitForURL((u) => u.pathname === '/black-mountain/twin/', {timeout: 120000, waitUntil: 'commit'}); await page.waitForFunction(() => window.__twin?.T && window.__menuNow?.part === 'hud' && !window.__menuNow.over, null, {timeout: 120000});
      assert.ok(!parts.some((x) => x === '/black-mountain/twin/ circle'), 'a second start screen: ' + parts.join(' | '));
      const at = await page.waitForFunction(() => window.__twinArrival, null, {timeout: 60000}).then((h) => h.jsonValue(), () => null); assert.equal(at?.portal, 'living-earth', 'not back at the arch: ' + JSON.stringify(at) + ' ' + page.url().slice(0, 160));
    });
    assert.deepEqual([...asked], [], 'the other address was asked for');
  } catch { /* noted */ }
  if (asked.size) errors.push('asked elsewhere: ' + [...asked].slice(0, 6).join(' '));
  results.push({tag, ok: !errors.length, steps, errors}); await Promise.race([context.close(), new Promise((r) => setTimeout(r, 8000))]);
}
writeFileSync(join(out, `one-home-check${only ? '-' + only : ''}.json`), JSON.stringify(results, null, 2)); console.log(JSON.stringify(results, null, 2)); close(); void browser.close(); await new Promise((r) => setTimeout(r, 1500)); process.exit(results.some((r) => !r.ok) ? 1 : 0);
