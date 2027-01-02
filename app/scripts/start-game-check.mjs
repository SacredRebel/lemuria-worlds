// Browser acceptance of the first minute, at 1440x900 with keys and at 375x812 with touch.
// The start (/) shows the circle with its signs, over the Sanctuary itself → keys and touch open them → Begin takes the menu away and
// the player walks in that same picture → the menu opens and closes over it, at the same place → after a reload the start offers to go
// on → Worlds shows which doors are open, and leads to a closed one → the first Sanctuary stands in the menu → its courtyard: first steps, camera, plant and water a plot → the practice journey is kept through another page and a reload.
// Synthetic guest only; nothing leaves the browser. What a player should know but that breaks nothing here is listed under `notes`.
// Usage (after `npm run assets && npm run build`): node scripts/start-game-check.mjs
import {mkdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import * as ui from './menu-kit.mjs';
import {routes, serveGame} from './one-server.mjs';

const app = fileURLToPath(new URL('..', import.meta.url));
const out = join(app, 'test-results/browser');
mkdirSync(out, {recursive: true});
const port = 4177, {server, base} = await serveGame(port);

const results = {base, runs: [], notes: [], errors: []};
const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
/** The menu's own elements stand in its shadow root. */
const inMenu = (page, f, a) => page.evaluate(([f, a]) => new Function('root', 'a', 'return (' + f + ')(root, a)')(window.__lemuriaMenu.root, a), [f.toString(), a]);
/** Sideways, in the window and in a page that scrolls inside the game screen. */
const sideways = (page) => page.evaluate(() => Math.max(document.documentElement.scrollWidth - innerWidth, ...[...document.querySelectorAll('.nm-page')].map((e) => e.scrollWidth - e.clientWidth)));
const chosen = (page) => page.evaluate(() => window.__lemuriaMenu.chosen);
/** The menu is closed and the world listens again. */
const land = async (page) => { await ui.walking(page, 120000); await page.waitForFunction(() => !document.documentElement.classList.contains('menu-open') && !document.querySelector('.nm-scene:not([data-rest]) [data-world-input="paused"]'), null, {timeout: 60000}); };
/** Opens a row of the menu, as soon as the world has handed it over; go also does what the row is for. */
const row = (page, part, tab, id) => page.waitForFunction(([p, t, i]) => { const m = window.__lemuriaMenu; if (!m || m.part === 'none') return false; m.show(p, t, i); return m.chosen === i; }, [part, tab, id], {timeout: 60000, polling: 300});
const go = async (page, part, tab, id) => { await row(page, part, tab, id); await page.evaluate(() => window.__lemuriaMenu.root.querySelector('#foot [data-enter]').click()); };
/** The goal at the top left says this. */
const goal = (page, words, ms = 60000) => page.waitForFunction(([s, f]) => { const m = window.__lemuriaMenu, g = m?.part === 'hud' && m.root.querySelector('.goal'); return g && !g.hidden && new RegExp(s, f).test(g.textContent); }, [words.source, words.flags], {timeout: ms}).catch(async () => { throw Error('expected the goal ' + words + ', saw "' + await ui.goal(page).catch(() => '') + '"'); });
const campaign = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('playground:sanctuary-campaign:v1:guest') ?? 'null'));
// A computer that cannot keep up gets the lighter land after about ten seconds: the picture is built again, and for a moment nothing is reported.
const earth = async (page) => { await page.waitForFunction(() => window.__livingEarth?.arrived, null, {timeout: 240000}); return page.evaluate(() => { const s = window.__livingEarth; return s && {x: s.x, z: s.z, moved: s.moved}; }).then((s) => s ?? earth(page)); };
/** Where the player stands in the city, and whether the picture is still the one from the start. */
const here = (page) => page.evaluate(() => { const m = window.__city.play.mover; return {x: m.x, z: m.z}; }), same = (page) => page.evaluate(() => document.querySelector('.city canvas')?.firstVisit === true);
const KEYS = ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'];

for (const run of [{tag: 'desktop', viewport: {width: 1440, height: 900}}, {tag: 'phone-375', viewport: {width: 375, height: 812}, hasTouch: true, isMobile: true}]) {
  const errors = [], steps = [], touch = !!run.hasTouch, note = (t) => results.notes.push(run.tag + ': ' + t);
  const context = await browser.newContext({viewport: run.viewport, hasTouch: touch, isMobile: !!run.isMobile, deviceScaleFactor: 1});
  await routes(context);
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(run.tag + ' pageerror: ' + e.message));
  // A page that is left while a model is still being unpacked breaks off its pictures; that is only a fault when nobody left.
  const left = [], broken = []; page.on('framenavigated', (f) => { if (f === page.mainFrame()) left.push(Date.now()); });
  page.on('console', (m) => { if (/Couldn't load texture blob:/.test(m.text())) return broken.push([Date.now(), m.text()]); if (m.type() === 'error' && !/favicon|DevTools|WebGL|GPU stall|context lost/i.test(m.text())) errors.push(run.tag + ' console: ' + m.text().slice(0, 240)); });
  const step = async (name, fn) => { try { await fn(); steps.push(name); } catch (e) { errors.push(run.tag + ' ' + name + ': ' + (e instanceof Error ? e.message.split('\n')[0] : String(e))); await page.screenshot({path: join(out, run.tag + '-start-failed.png')}).catch(() => {}); throw e; } };
  const shot = (name) => page.screenshot({path: join(out, run.tag + '-' + name + '.png')});
  /** A real tap or click on a button of the menu, on the part of it that is on the screen. */
  const press = async (selector) => {
    await page.waitForTimeout(1100); // the signs turn to their new places; on a slow machine that takes longer, and a tap must meet one that stands
    await page.waitForFunction(() => !window.__lemuriaMenu.root.getAnimations({subtree: true}).some((a) => a.playState === 'running' && a.effect.getComputedTiming().endTime !== Infinity), null, {timeout: 60000, polling: 100});
    // The cards of the start slide by scrolling, which is no animation to ask for: wait until the one that is meant stands still.
    for (let k = 0, was = ''; k < 60; k++) { const now = await inMenu(page, (root, q) => { const r = root.querySelector(q)?.getBoundingClientRect(); return r ? [r.left, r.top].map(Math.round).join() : ''; }, selector); if (now === was) break; was = now; await page.waitForTimeout(400); }
    const at = await inMenu(page, (root, q) => { const r = root.querySelector(q)?.getBoundingClientRect(); if (!r) return null; const x = [Math.max(r.left, 0), Math.min(r.right, innerWidth)], y = [Math.max(r.top, 0), Math.min(r.bottom, innerHeight)]; if (x[1] - x[0] <= 1 || y[1] - y[0] <= 1) return null; /* the cards of the start lie over each other: a finger goes to the part of it that one sees */ const Y = (y[0] + y[1]) / 2, mine = (X) => root.getRootNode().elementFromPoint(X, Y)?.closest(q); for (const k of [.5, .6, .7, .8, .9, .95, .4, .3, .2, .1, .05]) { const X = x[0] + (x[1] - x[0]) * k; if (mine(X)) return {x: X, y: Y}; } return null; }, selector);
    assert.ok(at, 'nothing to press on the screen: ' + selector);
    if (touch) await page.touchscreen.tap(at.x, at.y); else await page.mouse.click(at.x, at.y);
  };
  const opens = (part, ms = 15000) => page.waitForFunction((p) => window.__lemuriaMenu?.part === p, part, {timeout: ms});
  /** By touch: the sign at the side turns to the middle first; a second tap opens it. */
  const turnTo = async (id) => { await press(`main [data-pick="${id}"]`); await page.waitForFunction((i) => window.__lemuriaMenu.chosen === i, id, {timeout: 30000}); };
  /** Opens the menu over the world with its own button or key. */
  const menu = async () => { if (touch) await press('#hud .open[data-go="map"]'); else await page.keyboard.press('Tab'); await opens('map'); };
  try {
    await step('the start: the circle stands soon, one sign to begin, the honest line', async () => {
      const began = Date.now();
      await page.goto(base + '/', {waitUntil: 'domcontentloaded'});
      await page.waitForFunction(() => window.__lemuriaMenu?.part === 'circle' && window.__lemuriaMenu.root.querySelector('main .sign'), null, {timeout: 20000});
      run.startMs = Date.now() - began;
      const signs = await ui.rows(page);
      assert.deepEqual(signs.map((x) => x.name), ['Begin', 'Map', 'Journey', 'Character', 'Worlds', 'Settings']);
      assert.match(signs[0].text, /Arrive in .*Sanctuary/, 'the Sanctuary is where everybody begins');
      assert.equal(await chosen(page), 'go', 'Begin stands in the middle');
      assert.equal(await inMenu(page, (root) => root.querySelector('.brand h1').getAttribute('aria-label')), 'Lemuria Worlds');
      await page.waitForTimeout(1500);
      // The sign to begin is fully in view without scrolling.
      const box = await inMenu(page, (root) => { const r = root.querySelector('main [data-pick="go"]').getBoundingClientRect(); return {x: r.left, y: r.top, right: r.right, bottom: r.bottom, height: r.height}; });
      assert.ok(box.x >= -1 && box.y >= -1 && box.right <= run.viewport.width + 1 && box.bottom <= run.viewport.height + 1, 'Begin is not fully in view: ' + JSON.stringify(box));
      assert.ok(box.height >= 44, 'tap target ' + box.height);
      assert.equal(await page.evaluate(() => localStorage.getItem('lemuria:start:v1:guest')), null, 'nothing is started by looking');
      const line = await inMenu(page, (root) => { const c = root.querySelector('#chip'); return {text: c.textContent, shown: c.getClientRects().length > 0}; });
      assert.match(line.text, /Vision picture\./); assert.match(line.text, /Concept worlds and proposals\. Not built, not entitled\./);
      assert.ok(line.shown, 'the line about concepts and proposals is hidden');
      assert.ok(await sideways(page) <= 1, 'horizontal overflow ' + await sideways(page));
      await shot('new-player');
      await page.setViewportSize({width: 330, height: 740}); await page.waitForTimeout(400);
      assert.ok(await sideways(page) <= 1, 'overflow at 330');
      await page.setViewportSize(run.viewport); await page.waitForTimeout(400);
    });
    await step(touch ? 'touch opens the signs' : 'keys open the signs and lead back', async () => {
      for (const [id, part] of [['map', 'map'], ['journey', 'journey']]) {
        if (touch) { await turnTo(id); await press(`main [data-pick="${id}"]`); }
        else { await page.keyboard.press('ArrowRight'); assert.equal(await chosen(page), id); await page.keyboard.press('Enter'); }
        await opens(part); assert.ok((await ui.rows(page)).length > 0, part + ' is empty'); assert.ok(await sideways(page) <= 1, part + ' scrolls sideways');
        if (!touch) { await page.keyboard.press('Escape'); await opens('circle'); continue; }
        const back = await inMenu(page, (root) => [...root.querySelectorAll('[data-back],[data-go="circle"],[data-go="hud"]')].some((b) => b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden'));
        assert.ok(back, part + ': no button leads back to the start or to the land');
        await ui.show(page, 'circle');
      }
      // What the map says about the land: a proposal.
      await ui.show(page, 'map', 'study'); assert.match((await ui.rows(page)).find((x) => x.id === 'land')?.text ?? '', /A proposal, not acquired/); await ui.show(page, 'circle');
      assert.equal(new URL(page.url()).pathname, '/', 'the menu changes no address');
    });
    await step('Begin: the menu goes, the same picture stays, and one walks in it', async () => {
      await page.locator('.city[data-ready]').waitFor({state: 'attached', timeout: 240000}); await page.evaluate(() => { document.querySelector('.city canvas').firstVisit = true; });
      if (touch) { await turnTo('map'); await turnTo('go'); await press('main [data-pick="go"]'); }
      else { await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); assert.equal(await chosen(page), 'go'); await page.keyboard.press('Enter'); }
      await page.waitForURL((u) => u.pathname === '/sanctuary', {timeout: 60000}); await land(page); await goal(page, /\S/);
      assert.ok(await same(page), 'another picture stands in the world than behind the start');
      assert.equal(JSON.parse(await page.evaluate(() => localStorage.getItem('lemuria:start:v1:guest'))).destination, 'sanctuary');
      assert.ok(await sideways(page) <= 1, 'the city scrolls sideways');
      await shot('city');
    });
    await step('first steps in the city', async () => {
      const a = await here(page);
      if (touch) { const box = await page.getByLabel('Move stick', {exact: true}).boundingBox(); await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await page.mouse.move(box.x + box.width / 2, box.y + 8, {steps: 3}); }
      else await page.keyboard.down('KeyW');
      try { await page.waitForFunction((a) => { const m = window.__city.play.mover; return Math.hypot(m.x - a.x, m.z - a.z) > 1; }, a, {timeout: 60000}); } finally { if (touch) await page.mouse.up(); else await page.keyboard.up('KeyW'); }
      await page.waitForFunction(() => window.__city.play.mover.speed < .1, null, {timeout: 30000}); const b = await here(page); assert.ok(b.z < a.z - .8, 'ahead does not lead to the temple: ' + JSON.stringify([a, b]));
    });
    await step('the menu opens over the same city and closes at the same place', async () => {
      const before = await here(page), url = page.url();
      await menu(); await shot('menu');
      await press('#top [data-go="journey"]'); await opens('journey');
      if (touch) await ui.show(page, 'hud'); else await page.keyboard.press('Escape');
      await land(page);
      // Resting shows the circle, where the first sign goes on.
      if (touch) { await press('#hud [data-spread]'); await press('#hud .open[data-go="circle"]'); } else await page.keyboard.press('KeyR'); // on a phone Rest stands behind the three dots
      await opens('circle'); const first = (await ui.rows(page))[0]; assert.equal(first.name, 'Continue'); assert.match(first.text, /Walk on in .*Sanctuary/);
      if (touch) await ui.pick(page, 'go'); else for (let i = 0; i < 6 && await chosen(page) !== 'go'; i++) await page.keyboard.press('ArrowLeft');
      if (touch) await press('main [data-pick="go"]'); else await page.keyboard.press('Enter');
      await land(page);
      const after = await here(page);
      assert.ok(Math.hypot(after.x - before.x, after.z - before.z) < .5, 'the menu moved the player: ' + JSON.stringify([before, after]));
      assert.ok(await same(page), 'the city was drawn from the beginning again');
      assert.equal(page.url(), url, 'the menu changes no address');
    });
    await step('after a reload the start offers to go on', async () => {
      await page.goto(base + '/', {waitUntil: 'domcontentloaded'}); await opens('circle', 60000);
      const first = (await ui.rows(page))[0]; assert.equal(first.name, 'Continue'); assert.match(first.text, /Walk on in .*Sanctuary/);
      await page.waitForTimeout(1200); await shot('returning-player');
      if (touch) await press('main [data-pick="go"]'); else await page.keyboard.press('Enter');
      await page.waitForURL((u) => u.pathname === '/sanctuary', {timeout: 60000}); await page.locator('.city[data-ready]').waitFor({state: 'attached', timeout: 240000}); await land(page);
    });
    await step('Worlds shows every world, the fantasy worlds first, and leads straight in', async () => {
      await menu(); if (touch) await press('#top [data-go="worlds"]'); else for (const part of ['settings', 'worlds']) { await page.keyboard.press('KeyQ'); await opens(part); }
      await opens('worlds');
      const worlds = await ui.rows(page); assert.deepEqual(worlds.map((x) => x.id), ['sanctuary', 'celestial', 'star-calendar', 'lyra', 'infinite-dream', 'skysea', 'living-earth', 'black-mountain', 'seven-worlds', 'masterworks', 'sacred', 'residences', 'future-earth', 'build']);
      assert.match(worlds.find((x) => x.id === 'black-mountain').text, /A proposal/);
      assert.equal(await chosen(page), 'sanctuary', 'the world one stands in is the one in the middle');
      if (touch) await turnTo('celestial'); else { await page.keyboard.press('ArrowRight'); assert.equal(await chosen(page), 'celestial'); }
      await shot('worlds');
      await ui.show(page, 'worlds', undefined, 'living-earth'); await ui.press(page, 'Walk through'); await page.waitForURL((u) => u.pathname === '/worlds/living-earth', {timeout: 60000}); await earth(page);
    });
    await step('the first Sanctuary is a row of the menu', async () => {
      await page.goto(base + '/sanctuary', {waitUntil: 'domcontentloaded'}); await ui.ready(page); await page.locator('.city[data-ready]').waitFor({state: 'attached', timeout: 240000}); await land(page);
      await go(page, 'journey', 'missions', 'first'); await page.waitForURL((u) => u.pathname === '/sanctuary/village', {timeout: 60000});
      await page.locator('.sanctuary-view canvas').waitFor({timeout: 120000}); await land(page); await goal(page, /\S/);
      assert.ok(await sideways(page) <= 1, 'the Sanctuary scrolls sideways');
      await shot('sanctuary');
    });
    await step('its courtyard: first steps and the camera', async () => {
      await go(page, 'map', 'places', 'courtyard');
      await page.waitForURL((u) => u.searchParams.get('depth') === 'world', {timeout: 60000});
      await page.locator('.world-hud-canvas canvas').waitFor({timeout: 120000}); await land(page); await goal(page, /Take your first steps/);
      if (touch) {
        const covered = await page.locator('.walk-ring').evaluateAll((all) => all.filter((b) => { const r = b.getBoundingClientRect(), y = [r.top + 3, r.top + r.height / 2, r.bottom - 3]; return y.some((v) => !b.contains(document.elementFromPoint(r.left + r.width / 2, v))); }).map((b) => b.getAttribute('aria-label') || b.textContent));
        assert.deepEqual(covered, [], 'the walking stick is covered');
        { const b = await page.getByLabel('Move stick', {exact: true}).boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x, y + 40, {steps: 3}); await page.waitForTimeout(500); await page.mouse.up(); }
      } else await page.keyboard.press('ArrowDown');
      await goal(page, /Try the camera/);
      if (touch) { await ui.view(page, 1); await ui.view(page, 0); } else { await page.keyboard.press('KeyC'); await page.keyboard.press('KeyC'); }
      await goal(page, /Interact with the world.*Head west/); // the plot is west, as the goal says
      assert.equal((await campaign(page)).journey.moved, true);
      assert.doesNotMatch(await inMenu(page, (root) => root.querySelector('.extra').textContent), /not being saved/);
    });
    await step('the practice journey stands in the menu', async () => {
      await page.waitForTimeout(1500); // the step is walked to its end: the menu stops a walk where the body stands
      await row(page, 'journey', 'done', 'chapter-arrival');
      const chapters = (await ui.rows(page)).filter((x) => x.id.startsWith('chapter-')); assert.equal(chapters.length, 8); assert.match(chapters[0].text, /Chapter 1 of 8 · 2 of 3/);
      assert.match(await ui.reading(page), /Practice only, kept on this device/);
      assert.equal(await inMenu(page, (root) => root.querySelectorAll('#detail .steps li.y').length), 2);
      await row(page, 'journey', 'missions', 'courtyard'); await page.getByRole('status', {name: 'Portal position'}).waitFor({timeout: 30000});
      assert.match(await ui.reading(page), /Local practice only\. No actual seeds, water measurements, verified XP or physical restoration/);
      await shot('journey'); await ui.walk(page); await land(page);
    });
    await step('a page opened over the running courtyard saves progress', async () => {
      await page.evaluate(() => { history.pushState(null, '', '/worlds/black-mountain'); dispatchEvent(new PopStateEvent('popstate')); });
      await page.waitForFunction(() => JSON.parse(localStorage.getItem('playground:sanctuary-campaign:v1:guest')).journey.blackMountain, null, {timeout: 60000});
      await page.goBack(); await page.waitForURL((u) => u.searchParams.get('depth') === 'world', {timeout: 30000});
      await page.locator('.world-hud-canvas canvas').waitFor({timeout: 120000}); await land(page); await goal(page, /Interact with the world/);
    });
    await step('walk to the north plot, plant and water it', async () => {
      const trail = [];
      for (let i = 0; i < 30 && !/north plot/.test(await ui.offer(page)); i++) {
        const said = await ui.goal(page), way = said.match(/Head (north|west|south|east)/)?.[1];
        if (!way) { await page.waitForTimeout(400); continue; }
        // The arrows follow the camera: each knows which way it leads now, and the keys lead the same ways.
        const arrow = page.locator(`.world-hud-movement button[aria-label="HUD: Move ${way}"]`);
        if (touch) await arrow.evaluate((b) => b.click()); else await page.keyboard.press(KEYS[await arrow.evaluate((b) => [...b.parentNode.children].indexOf(b))]);
        // One whole step, drawn and finished before the next is asked for: on a slow computer the steps would pile up and lead past the
        // plot. Time alone cannot tell that: three pictures must show the body in one place (`renderedAt` changes with every picture).
        const at = await page.evaluate(() => new Promise((done) => { const d = document.querySelector('.world-hud-canvas canvas').dataset, t0 = performance.now(); let was = '', since = t0, picture = d.renderedAt, still = 0;
          const id = setInterval(() => { const now = d.renderedX + ' ' + d.renderedZ, t = performance.now(); if (d.renderedAt !== picture) { picture = d.renderedAt; still++; } if (now !== was) { was = now; since = t; still = 0; } if (still >= 3 && t - since > 900 || t - t0 > 30000) { clearInterval(id); done(now.split(' ').map((v) => Number(v).toFixed(1)).join(',')); } }, 60); }));
        trail.push(way[0] + ' ' + at);
      }
      const hand = async () => { if (touch) await press('#hud .prompt'); else await page.keyboard.press('KeyE'); };
      await ui.offered(page, /Plant a seed in the north plot/).catch(async () => { throw Error('the north plot was not reached: ' + trail.join(' | ') + ' | says: ' + await ui.goal(page) + ' | offers: ' + await ui.offer(page)); }); await hand();
      await ui.offered(page, /Water the north plot/); await hand();
      await page.getByTestId('world-feedback').filter({hasText: /restored/}).waitFor({timeout: 45000});
      await shot('first-activity');
    });
    await step('first activity done and saved on this device', async () => {
      const saved = await campaign(page);
      assert.equal(saved?.garden.north, 2, 'campaign not saved'); assert.equal(saved.journey.interacted, true);
      assert.equal(saved.journey.blackMountain, true, 'the courtyard overwrote progress another page saved');
    });
    await step('after a reload the courtyard goes on from there', async () => {
      await page.goto(base + '/', {waitUntil: 'domcontentloaded'}); await opens('circle', 60000);
      const first = (await ui.rows(page))[0]; assert.equal(first.name, 'Continue');
      assert.match(first.text, /Sanctuary/, 'the start leads back to where the player was');
      await page.goto(base + '/portal?depth=world', {waitUntil: 'domcontentloaded'});
      await page.locator('.world-hud-canvas canvas').waitFor({timeout: 120000}); await land(page); await goal(page, /\S/);
      assert.doesNotMatch(await ui.goal(page), /Take your first steps|Try the camera|Interact with the world/);
      await row(page, 'journey', 'done', 'chapter-arrival');
      const chapters = (await ui.rows(page)).filter((x) => x.id.startsWith('chapter-')); assert.match(chapters[0].text, /3 of 3/);
      assert.match(chapters.find((x) => x.id === 'chapter-exploration').text, /1 of 4/, 'the visit to the proposal page is kept');
      await row(page, 'journey', 'missions', 'courtyard'); await page.getByText(/Plots restored 1\/3/).waitFor({timeout: 30000});
      assert.ok(await sideways(page) <= 1, 'the menu scrolls sideways');
      await shot('resumed');
    });
  } catch { /* recorded in errors */ }
  results.runs.push({tag: run.tag, startMs: run.startMs, steps});
  results.errors.push(...errors);
  for (const [t, text] of broken) if (!left.some((l) => Math.abs(l - t) < 5000)) errors.push(run.tag + ' console: ' + text.slice(0, 240)); await context.close();
}
await browser.close(); server.close();
writeFileSync(join(out, 'start-game-check.json'), JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
if (results.errors.length) process.exit(1);
