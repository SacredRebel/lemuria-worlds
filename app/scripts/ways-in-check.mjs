// Nobody is locked out. In a real browser, PC and phone: the menu leads a new player straight into every world, the fantasy worlds first;
// whoever comes by a direct address is let in and has that door open from then on. (A gift link belongs to the
// map and is checked there: tests/m6-welcome-browser.mjs.) Usage (after `npm run build`): node scripts/ways-in-check.mjs [desktop|phone]
import assert from 'node:assert/strict';
import {mkdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {routes, serveGame} from './one-server.mjs';
const out = join(fileURLToPath(new URL('..', import.meta.url)), 'test-results/browser'); mkdirSync(out, {recursive: true});
const only = process.argv[2], {base, close} = await serveGame(only === 'phone' ? 4197 : 4196), results = [], browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
/** The worlds of the menu in their order, and those it would not lead into. */
const listed = async (p) => { await p.evaluate(() => window.__lemuriaMenu.show('worlds')); await p.waitForFunction(() => window.__lemuriaMenu.root.querySelectorAll('.door[data-pick]').length > 9, null, {timeout: 20000}); return p.evaluate(() => { const d = [...window.__lemuriaMenu.root.querySelectorAll('.door[data-pick]')]; return {all: d.map((e) => e.dataset.pick), shut: d.filter((e) => e.classList.contains('quiet') || /keeper waits/.test(e.textContent)).map((e) => e.dataset.pick)}; }); };
const up = (p) => p.waitForFunction(() => window.__lemuriaMenu && window.__lemuriaMenu.part !== 'none', null, {timeout: 90000});
for (const run of [{tag: 'desktop', viewport: {width: 1180, height: 720}}, {tag: 'phone', viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true}].filter((r) => !only || r.tag === only)) {
  const {tag, ...view} = run, steps = [], errors = [];
  const visit = async (name, path, before, f) => { const c = await browser.newContext({...view, deviceScaleFactor: 1}); await routes(c); const p = await c.newPage(), t = Date.now(); p.on('pageerror', (e) => errors.push(name + ': ' + e.message));
    try { await p.addInitScript((kept) => { if (sessionStorage.getItem('set')) return; sessionStorage.setItem('set', '1'); for (const k in kept) localStorage.setItem(k, kept[k]); }, {'lemuria-shared-v1': JSON.stringify({quality: 'light'}), ...before}); await p.goto(base + path); await up(p); await f(p); steps.push(name + ' ' + Math.round((Date.now() - t) / 100) / 10 + ' s'); console.error(tag, steps.at(-1)); }
    catch (e) { errors.push(name + ': ' + e.message.split('\n').slice(0, 3).join(' ')); await p.screenshot({path: join(out, `ways-in-${tag}.png`), timeout: 20000}).catch(() => {}); } await Promise.race([c.close(), new Promise((r) => setTimeout(r, 8000))]); };
  await visit('a new player: every world is open in the menu, the fantasy worlds first', '/', {}, async (p) => { const {all, shut} = await listed(p); assert.deepEqual(shut, []); assert.deepEqual(all.slice(0, 6), ['sanctuary', 'celestial', 'star-calendar', 'lyra', 'infinite-dream', 'skysea']); });
  await visit('a new player walks from the menu straight into Lyra', '/', {}, async (p) => { await p.evaluate(() => window.__lemuriaMenu.show('worlds', undefined, 'lyra')); await p.getByRole('button', {name: 'Walk through'}).first().click(); await p.waitForURL((u) => u.pathname === '/worlds/lyra', {timeout: 60000}); await p.waitForFunction(() => JSON.parse(localStorage.getItem('lemuria-doors-v1') ?? '{}').open?.lyra, null, {timeout: 90000});
    const groups = () => p.evaluate(() => { window.__lemuriaMenu.show('map', 'places'); return [...window.__lemuriaMenu.root.querySelectorAll('.grp')].map((e) => e.textContent); });
    await p.waitForFunction(() => window.__lemuriaMenu.part === 'hud', null, {timeout: 90000}); let own = []; /* Lyra hands its places over once it has loaded */ for (const end = Date.now() + 90000; !own.length && Date.now() < end; await p.waitForTimeout(500)) own = await groups(); assert.ok(own.length && !own.includes('Every building') && !own.includes('Ways in'), 'the map of Lyra holds other worlds: ' + own);
    await p.evaluate(() => window.__lemuriaMenu.show('map', 'study', 'every-building')); await p.getByRole('button', {name: 'Open the list'}).first().click(); await p.waitForFunction(() => [...window.__lemuriaMenu.root.querySelectorAll('.grp')].some((e) => e.textContent === 'Every building'), null, {timeout: 10000}); });
  for (const [id, path] of [['skysea', '/worlds/skysea'], ['masterworks', '/worlds/masterworks?space=water-garden']]) await visit('a direct link to ' + id + ' leads in, and its door is open from then on', path, {}, async (p) => {
    await p.waitForFunction((id) => JSON.parse(localStorage.getItem('lemuria-doors-v1') ?? '{}').open?.[id], id, {timeout: 90000}); assert.equal(new URL(p.url()).pathname, path.split('?')[0], 'sent away'); });
  results.push({tag, ok: !errors.length, steps, errors});
}
writeFileSync(join(out, 'ways-in-check.json'), JSON.stringify(results, null, 2)); console.log(JSON.stringify(results, null, 2)); close(); void browser.close(); await new Promise((r) => setTimeout(r, 1000)); process.exit(results.some((r) => !r.ok) ? 1 : 0);
