// The game menu in Lemuria Worlds: every part, every row, at a computer's and a phone's size.
//   node scripts/new-menu-check.mjs            (after npm run assets && npm run build)   SIZE=1366x768 PART=pages|earth|lands|worlds|hands
// Pictures carry the names of the approved ones (playground-app docs/tasks/game-menu/screens). LOG_PICTURES=1 also writes them into the log.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {existsSync, mkdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {extname, join, normalize} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {openDoors} from './menu-kit.mjs';

const app = fileURLToPath(new URL('..', import.meta.url)), dist = join(app, 'dist'), out = join(app, 'test-results/new-menu');
mkdirSync(out, {recursive: true});
const size = process.env.SIZE || '1366x768', part = process.env.PART || 'pages', [width, height] = size.split('x').map(Number), phone = width < 500, pre = phone ? 'm' : 'd';
const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.wasm': 'application/wasm', '.ogg': 'audio/ogg'};
const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://x'); let file = normalize(join(dist, decodeURIComponent(url.pathname)));
  if (!file.startsWith(dist + '/') || !existsSync(file) || statSync(file).isDirectory()) { if (extname(url.pathname)) { console.log('MISSING ' + url.pathname); res.writeHead(404); res.end('Missing'); return; } file = join(dist, 'index.html'); }
  res.writeHead(200, {'content-type': types[extname(file)] ?? 'application/octet-stream'}); res.end(readFileSync(file));
}).listen(0); await new Promise((r) => server.once('listening', r));
const base = 'http://localhost:' + server.address().port;
const browser = await chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const context = await browser.newContext({viewport: {width, height}, deviceScaleFactor: 1, hasTouch: phone, isMobile: phone}), page = await context.newPage(), errors = []; await openDoors(context);
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
// Leaving a page breaks off the pictures it was still unpacking: no fault of the page. The same words at any other time are one.
const broken = [], left = []; page.on('framenavigated', (f) => { if (f === page.mainFrame()) left.push(Date.now()); });
page.on('console', (m) => { if (/Couldn't load texture blob:/.test(m.text())) return broken.push([Date.now(), m.text()]); if (m.type() === 'error' && !/favicon|Failed to load resource|React DevTools/.test(m.text())) errors.push('console: ' + m.text().slice(0, 300)); });
const done = [], failed = [], problems = {};
const step = async (name, f) => { const t = Date.now(); try { const v = await f(); done.push(name); console.log(`MENU ${size} ok ${name} ${((Date.now() - t) / 1000).toFixed(1)} s ${v ? JSON.stringify(v) : ''}`); } catch (e) { failed.push(name); console.log(`MENU ${size} FAIL ${name}: ${String(e.message || e).slice(0, 600)}`); await shot('fail-' + failed.length); } };
const settle = (ms = 1200) => page.waitForTimeout(ms), T = (f, a) => page.evaluate(f, a);
async function shot(n) { const b = await page.screenshot({type: 'jpeg', quality: 78, timeout: 120000, animations: 'allow'}).catch((e) => { console.log('no picture ' + n + ': ' + e.message.slice(0, 120)); return null; }); if (!b) return; writeFileSync(join(out, `${pre}-${n}.jpg`), b); if (process.env.LOG_PICTURES) console.log(`PICTURE ${pre}-${n}.jpg ${b.toString('base64')}`); }
/** What the interface before this menu was made of. None of it may be on the screen, wherever it stands. */
const OLD = ['.dash-bar', '[data-badge]', '.lm-panel', '.game-panel', '.game-screen', '.game-map', '.home-world', '.hub', '.hub-world', '.hub-rail', '.portal-hub', '.immersive-portal-shell', '.lemuria-app-shell', '.lemuria-sidebar', '.lemuria-topbar', '.pg-panel', '.pl-bar', '.pl-search',
  '.earth-side', '.earth-quest', '.earth-guide', '.earth-use', '.earth-compass', '.earth-dances', '.sky-menu', '.sky-pads', '.sky-top', '.sky-call', '.sky-use', '.sanctuary-tabs', '.sanctuary-controls', '.sanctuary-actions', '.sanctuary-walk', '.sanctuary-you', '[aria-controls^="sheet-"]',
  '.world-hud-header', '.world-hud-nav', '.world-hud-quest', '.world-hud-map', '.world-hud-portrait', '.world-hud-destinations', '.world-hud-controls', '.world-hud-social', '[data-hud]', '[data-testid="quest-title"]'];
/** Nothing sideways, nothing of the old interface, every button of the menu has a name and room for a thumb, no text under 13 px. */
const sound = () => T(([phone, OLD]) => {
  const bad = [], host = document.querySelector('.nm-menu > div'), root = host?.shadowRoot; if (!root) return ['no menu']; if (document.documentElement.scrollWidth > innerWidth) bad.push('sideways ' + document.documentElement.scrollWidth);
  for (const s of OLD) for (const e of document.querySelectorAll(s)) if (e.getClientRects().length) bad.push('old ' + s);
  const seen = (e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width && r.height && c.visibility !== 'hidden' && +c.opacity > .05 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
  for (const e of root.querySelectorAll('button,a,input,select')) { if (!seen(e)) continue; const r = e.getBoundingClientRect(), n = (e.getAttribute('aria-label') || e.innerText || e.getAttribute('placeholder') || (e.getAttribute('aria-labelledby') && 'x') || '').trim(); if (!n) bad.push('no name ' + e.outerHTML.slice(0, 90)); if (phone && !e.closest('#spots') && (r.height < 43 || r.width < 43) && e.type !== 'range') bad.push('small ' + Math.round(r.width) + 'x' + Math.round(r.height) + ' ' + n.slice(0, 24)); }
  for (const e of root.querySelectorAll('.tale h2, .info h2, .soon h2')) { const r = e.getBoundingClientRect(); if (r.width && (r.left < 0 || r.right > innerWidth + 1)) bad.push('beside the screen: ' + e.innerText.slice(0, 24)); }
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const p = w.currentNode.parentElement; if (!w.currentNode.data.trim() || !p || p.closest('svg,style') || !seen(p)) continue; const f = parseFloat(getComputedStyle(p).fontSize); if (f && f < 12.9) bad.push('text ' + f + ' ' + w.currentNode.data.trim().slice(0, 24)); }
  return [...new Set(bad)].slice(0, 10);
}, [phone, OLD]);
const look = async (name, ms) => { await settle(ms); await shot(name); const bad = await sound(); if (bad.length) problems[name] = bad; };
const show = (p, t, i) => T(([p, t, i]) => window.__lemuriaMenu.show(p, t ?? undefined, i ?? undefined), [p, t, i]);
const rows = () => T(() => [...window.__lemuriaMenu.root.querySelectorAll('main [data-pick]')].map((b) => [b.dataset.pick, (b.querySelector('b')?.innerText ?? '').trim()]));
const tap = (id) => T((id) => [...window.__lemuriaMenu.root.querySelectorAll('main [data-pick]')].find((b) => b.dataset.pick === id)?.click(), id);
const tabs = (p) => T((p) => [...window.__lemuriaMenu.root.querySelectorAll('main [data-sub]')].map((b) => b.dataset.sub), p);
const menuUp = () => page.waitForFunction(() => window.__lemuriaMenu, null, {timeout: 90000});
/** Every row of a tab opened once: it shows words of its own or its page, and nothing breaks. */
const every = async (p, t) => { await show(p, t); await settle(700); const all = await rows(), thin = []; for (const [id, name] of all.slice(0, 60)) { await tap(id); await settle(260); const said = await T(() => { const m = window.__lemuriaMenu.root, d = m.querySelector('#detail'), s = document.querySelector('.nm-read'); return (d?.innerText ?? '').trim().length + (s?.innerText ?? '').trim().length; }); if (said < 12) thin.push(name); } return {rows: all.length, thin}; };
try {
  if (part === 'pages' || part === 'hands') {
    const t = Date.now(); await page.goto(base + '/', {waitUntil: 'domcontentloaded'}); await menuUp(); console.log('MENU start stands after ' + (Date.now() - t) + ' ms');
    if (part === 'pages') {
      await step('the start', async () => { await look('01-start', 1800); });
      for (const [p, t, n] of [['map', 'places', '05-places'], ['map', 'study', '10-studymap'], ['journey', 'story', '15-story'], ['journey', 'people', '17-oriel'], ['journey', 'missions', '19-missions'], ['journey', 'found', '20-found'], ['journey', 'learn', '20-learn'], ['journey', 'done', '21-done'], ['character', 'look', '22-look'], ['character', 'moves', '22-moves'], ['character', 'pet', '23-pet'], ['settings', 'comfort', '36-comfort'], ['settings', 'controls', '35-controls'], ['settings', 'account', '36-account']])
        await step(p + ', ' + t, async () => { await show(p, t); await look(n, p === 'character' ? 9000 : 1800); });
      await step('worlds', async () => { await show('worlds'); await settle(900); const all = await rows(); for (const [i, [id]] of all.entries()) { await show('worlds', undefined, id); await T(() => window.__lemuriaMenu.draw()); await look('24-w' + i, 1500); } return {all: all.map((r) => r[1])}; });
      for (const [p, t] of [['map', 'places'], ['map', 'study'], ['journey', 'people'], ['journey', 'missions'], ['journey', 'learn'], ['journey', 'done'], ['settings', 'account']]) await step('every row of ' + p + ', ' + t, () => every(p, t));
    } else {
      const at = () => T(() => window.__lemuriaMenu.part + '/' + (window.__lemuriaMenu.tab ?? ''));
      if (!phone) await step('keyboard only: E and Q go through the parts, arrows choose', async () => { await show('map', 'places'); const seen = []; for (let i = 0; i < 5; i++) { seen.push(await at()); await page.keyboard.press('KeyE'); await settle(400); } assert.ok(new Set(seen.map((s) => s.split('/')[0])).size === 5, seen.join(' ')); await show('journey', 'story'); const a = await T(() => window.__lemuriaMenu.chosen); await page.keyboard.press('ArrowDown'); await settle(300); assert.notEqual(a, await T(() => window.__lemuriaMenu.chosen)); return {seen}; });
      await step('typing in the search keeps the letters', async () => { await show('map', 'places'); await settle(600); const f = page.locator('[data-find]'); await f.click(); await page.keyboard.type('oak', {delay: 40}); await settle(600); assert.equal(await f.inputValue(), 'oak'); const all = await rows(); assert.ok(all.length > 0 && all.length < 20, String(all.length)); return {rows: all.map((r) => r[1])}; });
      await step('old addresses open the right part', async () => { const got = {}; for (const [to, want] of [['/community', 'journey/people'], ['/portal/you', 'character/look'], ['/portal/buildings', 'map/places'], ['/portal/missions', 'journey/missions'], ['/account', 'settings/account'], ['/portal/create', 'worlds/'], ['/activities', 'journey/learn']]) { await page.goto(base + to, {waitUntil: 'domcontentloaded'}); await menuUp(); await settle(500); got[to] = await at(); assert.equal(got[to], want, to); } return got; });
      await step('the menu opens within 200 ms', async () => { const v = await T(async () => { const m = window.__lemuriaMenu, ms = []; for (const p of ['map', 'journey', 'character', 'worlds', 'settings', 'circle']) { const a = performance.now(); m.show(p); m.root.getBoundingClientRect(); ms.push([p, Math.round(performance.now() - a)]); await new Promise((r) => setTimeout(r, 700)); } return ms; }); assert.ok(v.every((x) => x[1] < 200), JSON.stringify(v)); return v; });
    }
  } else if (part === 'earth') {
    await page.goto(base + '/', {waitUntil: 'domcontentloaded'}); await menuUp();
    await step('Begin walks into the Sanctuary, without a cut', async () => { await page.waitForFunction(() => document.querySelector('.city[data-ready]'), null, {timeout: 240000}); await page.evaluate(() => { document.querySelector('.city canvas').same = 1; }); await T(() => window.__lemuriaMenu.root.querySelector('.sign[aria-selected=true]').click()); await page.waitForFunction(() => location.pathname === '/sanctuary' && window.__lemuriaMenu.part === 'hud' && !window.__lemuriaMenu.over, null, {timeout: 60000}); await look('29-city', 3000); assert.ok(await page.evaluate(() => document.querySelector('.city canvas')?.same === 1), 'another picture stands behind the menu than the one walked in'); });
    await step('Living Earth, for a new player', async () => { await page.goto(base + '/worlds/living-earth', {waitUntil: 'domcontentloaded'}); await menuUp(); await page.waitForFunction(() => window.__livingEarth?.arrived, null, {timeout: 240000}); await page.waitForFunction(() => window.__lemuriaMenu.part === 'hud' && (!window.__lemuriaMenu.over || window.__lemuriaMenu.root.querySelector('.talk')), null, {timeout: 60000}); await look('03-first', 5000); });
    await step('a talk of the story', async () => { const open = await T(() => !!window.__lemuriaMenu.root.querySelector('.talk')); assert.ok(open, 'the prologue is not told to a new player'); await look('31-talk', 600); await page.keyboard.press('Escape'); await page.waitForFunction(() => !window.__lemuriaMenu.over, null, {timeout: 30000}); await settle(700); await look('03-hud', 1500); return {open}; });
    for (const i of [0, 1, 2, 3, 4]) await step('view ' + i, async () => { await T((i) => window.__lemuriaMenu.root.querySelectorAll('.views [data-look]')[i + 1].click(), i); await look('03-view-' + i, 3500); });
    await T(() => window.__lemuriaMenu.root.querySelectorAll('.views [data-look]')[1].click());
    await step('the circle', async () => { await show('circle'); await look('02-circle', 7000); });
    await show('hud'); const stood = await T(() => ({x: window.__livingEarth.x, z: window.__livingEarth.z}));
    for (const p of ['map', 'journey', 'character', 'settings']) { await show(p); await settle(600); for (const t of await tabs(p)) await step('Living Earth: ' + p + ', ' + t, async () => { await show(p, t); await look('le-' + p + '-' + t, 1500); return p === 'settings' ? {} : every(p, t); }); }
    await step('back to the land, where you were', async () => { await show('hud'); /* another way of walking was tried on meanwhile: its walker steps in with the first picture of the land */ await page.waitForFunction(() => window.__livingEarth?.arrived, null, {timeout: 60000}); await settle(3000); const b = await T(() => ({x: window.__livingEarth.x, z: window.__livingEarth.z})); assert.ok(Math.hypot(stood.x - b.x, stood.z - b.z) < 3, JSON.stringify([stood, b])); });
    await step('a new player at the address of Living Earth walks at once, without a start card', async () => {
      await page.goto('about:blank'); const other = await browser.newContext({viewport: {width, height}, deviceScaleFactor: 1, hasTouch: phone, isMobile: phone});
      try { const q = await other.newPage(), t = Date.now(); await q.goto(base + '/worlds/living-earth', {waitUntil: 'domcontentloaded'}); await q.waitForFunction(() => window.__livingEarth?.arrived && window.__lemuriaMenu?.part === 'hud' && (!window.__lemuriaMenu.over || window.__lemuriaMenu.root.querySelector('.talk')), null, {timeout: 240000}); assert.equal(await q.locator('.earth-start').count(), 0, 'a start card stands in the way'); return {seconds: Math.round((Date.now() - t) / 1000)}; } finally { await other.close(); }
    });
  } else if (part === 'lands') {
    // the lands that hand their own rows, views and settings to the menu: seen, walked, every view and every row opened once
    for (const [to, n, name] of [['/sanctuary', 'city', 'Lemurian Sanctuary'], ['/sanctuary/village', 'sanctuary', 'Lemurian Sanctuary'], ['/portal?depth=world', 'courtyard', 'Courtyard of the Sanctuary'], ['/worlds/skysea', 'skysea', 'Skysea'], ['/worlds', 'seven', 'Seven Worlds'], ['/worlds/future-earth', 'future', 'Future Earth']]) {
      await step(n + ': arrive', async () => { await page.goto(base + to, {waitUntil: 'domcontentloaded'}); await menuUp(); await page.waitForFunction((name) => document.querySelector('.nm-scene:not([data-rest]) canvas') && window.__lemuriaMenu.part === 'hud' && window.__lemuriaMenu.root.querySelector('.goal, #hud'), name, {timeout: 90000}); await look('l-' + n, 9000); const goal = await T(() => (window.__lemuriaMenu.root.querySelector('#hud')?.innerText ?? '').replace(/\s+/g, ' ').slice(0, 160)); assert.ok(goal.length > 4, 'nothing to do is shown'); return {goal}; });
      await step(n + ': walk', async () => { await page.keyboard.down('KeyW'); await settle(2500); await page.keyboard.up('KeyW'); await look('l-' + n + '-walked', 1500); });
      const views = await T(() => window.__lemuriaMenu.root.querySelectorAll('.views [data-look]').length);
      for (let i = 2; i < views; i++) await step(n + ': view ' + (i - 1), async () => { await T((i) => window.__lemuriaMenu.root.querySelectorAll('.views [data-look]')[i].click(), i); await look('l-' + n + '-view' + (i - 1), 2500); });
      if (views) await T(() => window.__lemuriaMenu.root.querySelectorAll('.views [data-look]')[1].click());
      for (const [p, only] of [['map', 0], ['journey', ['missions', 'people', 'found', 'done']], ['settings', 0]]) { await show(p); await settle(600); for (const t of (await tabs(p)).filter((t) => !only || only.includes(t))) await step(n + ': ' + p + ', ' + t, async () => { await show(p, t); await look('l-' + n + '-' + p + '-' + t, 1200); return p === 'settings' ? {} : every(p, t); }); }
      await step(n + ': back on the land', async () => { await show('hud'); await settle(1500); assert.equal(await T(() => window.__lemuriaMenu.part), 'hud'); });
    }
  } else {
    for (const [to, n] of [['/worlds/black-mountain', 'black-mountain'], ['/worlds/residences', 'homes'], ['/worlds/masterworks', 'masterworks'], ['/worlds/residences?residence=oak-court', 'house'], ['/worlds/masterworks?space=mountain-observation', 'space'], ['/worlds/tabletop', 'tabletop'], ['/worlds/library', 'library'], ['/builder', 'builder'], ['/worlds/village', 'village'], ['/nothing-here', 'lost']])
      await step(to, async () => { await page.goto(base + to, {waitUntil: 'domcontentloaded'}); await menuUp(); await page.waitForFunction(() => document.querySelector('.nm-scene:not([data-rest]) :is(main, canvas, h1, h2)'), null, {timeout: 60000}); await look('w-' + n, 6000); const at = await T(() => window.__lemuriaMenu.part); assert.equal(at, 'hud');
        // Over a page to read the menu lays no shade and offers no rest; over a place to walk it does.
        if (!['black-mountain', 'lost'].includes(n)) assert.equal(await T(() => window.__lemuriaMenu.root.classList.contains('sheet')), n !== 'house' && n !== 'space', 'a page to read is taken for a land, or the other way round'); await show('map'); await settle(500); const more = n === 'house' || n === 'space' ? {places: await every('map', 'places'), study: await every('map', 'study')} : undefined; if (more) await shot('w-' + n + '-study'); await show('hud'); return more; });
  }
  if (Object.keys(problems).length) console.log('PROBLEMS ' + JSON.stringify(problems));
  for (const [t, text] of broken) if (!left.some((l) => Math.abs(l - t) < 5000)) errors.push('console: ' + text.slice(0, 300));
  const real = [...new Set(errors)]; if (real.length) { failed.push('page errors'); console.log('ERRORS ' + JSON.stringify(real).slice(0, 2500)); }
  console.log(`MENU ${size} ${part}: ${done.length} ok, ${failed.length} failed ${failed.join('; ')}`); if (failed.length || Object.keys(problems).length) process.exitCode = 1;
} catch (e) { console.log('MENU ' + size + ' FAIL ' + String(e.stack || e).slice(0, 900)); await shot('fail'); process.exitCode = 1; } finally { await browser.close(); server.close(); }
