// Nobody is locked out. In a real browser, PC and phone: a new player finds every door kept by its keeper; one who was in worlds before there
// were doors has them open; whoever comes by a direct address is let in and has that door open from then on. (A gift link belongs to the
// map and is checked there: tests/m6-welcome-browser.mjs.) Usage (after `npm run build`): node scripts/ways-in-check.mjs [desktop|phone]
import assert from 'node:assert/strict';
import {mkdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {routes, serveGame} from './one-server.mjs';
const out = join(fileURLToPath(new URL('..', import.meta.url)), 'test-results/browser'); mkdirSync(out, {recursive: true});
const only = process.argv[2], {base, close} = await serveGame(only === 'phone' ? 4197 : 4196), results = [], browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
/** What the menu says of each world: closed doors carry the keeper's words. */
const closed = async (p) => { await p.evaluate(() => window.__lemuriaMenu.show('worlds')); await p.waitForFunction(() => window.__lemuriaMenu.root.querySelectorAll('.door[data-pick]').length > 9, null, {timeout: 20000}); return p.evaluate(() => [...window.__lemuriaMenu.root.querySelectorAll('.door[data-pick]')].filter((e) => /keeper waits/.test(e.textContent)).map((e) => e.dataset.pick).sort()); };
const up = (p) => p.waitForFunction(() => window.__lemuriaMenu && window.__lemuriaMenu.part !== 'none', null, {timeout: 90000});
for (const run of [{tag: 'desktop', viewport: {width: 1180, height: 720}}, {tag: 'phone', viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true}].filter((r) => !only || r.tag === only)) {
  const {tag, ...view} = run, steps = [], errors = [];
  const visit = async (name, path, before, f) => { const c = await browser.newContext({...view, deviceScaleFactor: 1}); await routes(c); const p = await c.newPage(), t = Date.now(); p.on('pageerror', (e) => errors.push(name + ': ' + e.message));
    try { await p.addInitScript((kept) => { if (sessionStorage.getItem('set')) return; sessionStorage.setItem('set', '1'); for (const k in kept) localStorage.setItem(k, kept[k]); }, {'lemuria-shared-v1': JSON.stringify({quality: 'light'}), ...before}); await p.goto(base + path); await up(p); await f(p); steps.push(name + ' ' + Math.round((Date.now() - t) / 100) / 10 + ' s'); console.error(tag, steps.at(-1)); }
    catch (e) { errors.push(name + ': ' + e.message.split('\n').slice(0, 3).join(' ')); await p.screenshot({path: join(out, `ways-in-${tag}.png`), timeout: 20000}).catch(() => {}); } await Promise.race([c.close(), new Promise((r) => setTimeout(r, 8000))]); };
  const doors = ['black-mountain', 'infinite-dream', 'living-earth', 'lyra', 'masterworks', 'residences', 'sacred', 'seven-worlds', 'skysea'];
  await visit('a new player: every door has its keeper, Future Earth and the Sanctuary stand open', '/', {}, async (p) => { const shut = await closed(p); for (const d of doors) assert.ok(shut.includes(d), d + ' is not kept: ' + shut); assert.ok(!shut.includes('future-earth') && !shut.includes('sanctuary'), String(shut)); });
  await visit('an old player: the worlds of their own saves are open, the others are not', '/', {'lemuria:lyra:v1:guest': '{}', 'lemuria:skysea:v1:guest': '{}', 'lemuria-shared-v1': JSON.stringify({quality: 'light', last: 'living-earth'})}, async (p) => { const shut = await closed(p); for (const d of ['lyra', 'skysea', 'living-earth']) assert.ok(!shut.includes(d), d + ' is locked'); assert.ok(shut.includes('masterworks'), 'everything is open'); });
  for (const [id, path] of [['skysea', '/worlds/skysea'], ['masterworks', '/worlds/masterworks?space=water-garden']]) await visit('a direct link to ' + id + ' leads in, and its door is open from then on', path, {}, async (p) => {
    await p.waitForFunction((id) => JSON.parse(localStorage.getItem('lemuria-doors-v1') ?? '{}').open?.[id], id, {timeout: 90000}); assert.equal(new URL(p.url()).pathname, path.split('?')[0], 'sent away');
    await p.goto(base + '/'); await up(p); const shut = await closed(p); assert.ok(!shut.includes(id), id + ' closed again'); assert.ok(shut.includes('lyra'), 'one link opened everything'); });
  results.push({tag, ok: !errors.length, steps, errors});
}
writeFileSync(join(out, 'ways-in-check.json'), JSON.stringify(results, null, 2)); console.log(JSON.stringify(results, null, 2)); close(); void browser.close(); await new Promise((r) => setTimeout(r, 1000)); process.exit(results.some((r) => !r.ok) ? 1 : 0);
