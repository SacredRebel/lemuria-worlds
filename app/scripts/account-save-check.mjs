// L63 account saves, in the real app: a signed-in player plays on a computer, the journey reaches the account, and a
// phone with the same account resumes it. Then a second account sees none of it, and a Playground without the save
// calls leaves the game device-only. The account server here is a small stand-in that follows Playground's published
// contract (docs/schemas/game-saves.v1.md); Playground tests the real database. No hosted service is contacted.
// Usage: VITE_APP_ENV=development VITE_PLAYGROUND_SUPABASE_URL=http://localhost:54321 VITE_PLAYGROUND_SUPABASE_ANON_KEY=sb_publishable_localtest npx vite build --outDir dist-account && node scripts/account-save-check.mjs
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {existsSync, mkdirSync, readFileSync, statSync} from 'node:fs';
import {extname, join, normalize, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import * as ui from './menu-kit.mjs';

const app = fileURLToPath(new URL('..', import.meta.url)), dist = join(app, 'dist-account'), out = join(app, 'test-results/browser'); mkdirSync(out, {recursive: true});
const types = {'.html': 'text/html', '.js': 'text/javascript','.wasm':'application/wasm', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml'}, port = 4183, base = 'http://localhost:' + port;
const server = createServer((req, res) => { const path = decodeURIComponent(new URL(req.url, 'http://x').pathname); let file = normalize(join(dist, path));
  if (!file.startsWith(dist + sep) || !existsSync(file) || statSync(file).isDirectory()) { if (extname(path)) { res.writeHead(404); res.end(); return; } file = join(dist, 'index.html'); }
  res.writeHead(200, {'content-type': types[extname(file)] ?? 'application/octet-stream'}); res.end(readFileSync(file)); }).listen(port);
const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222', rows = {}, answers = {}, errors = [], steps = [];
let installed = true, slow = 0, down = false, held = null;   // held: the account's answer waits for this
const patience = process.env.CI ? 3 : 1; // shared runners draw a few frames a second; the waits stretch, the criteria do not
const cors = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'};
const account = (uid) => async (route) => {
  const q = route.request(), path = new URL(q.url()).pathname, say = (body, status = 200) => route.fulfill({status, headers: cors, contentType: 'application/json', body: JSON.stringify(body)});
  if (q.method() === 'OPTIONS') return route.fulfill({status: 204, headers: cors});
  if (path.endsWith('/logout')) return route.fulfill({status: 204, headers: cors});
  if (path.includes('/rpc/lemuria_')) {
    if (held) await Promise.race([held, new Promise((r) => setTimeout(r, 15000))]);   // the game itself gives up after twenty seconds
    if (slow) await new Promise((r) => setTimeout(r, slow));
    if (down) return say({code: 'XX000', message: 'unavailable'}, 503);
    if (!installed) return say({code: 'PGRST202', message: 'Could not find the function'}, 404);
    const a = q.postDataJSON() ?? {}, row = rows[uid] ?? null;
    if (path.endsWith('/lemuria_resume_v1')) answers[uid] = (answers[uid] ?? 0) + 1;
    if (path.endsWith('/lemuria_resume_v1')) return say({v: 1, accountId: uid, displayName: '', member: true, character: null, saves: row ? [row] : [], missions: {accepted: 0, verified: 0}, rooms: []});
    if (a.p_owner !== uid) return say({code: '42501', message: 'Save belongs to another account'}, 403);
    if ((row?.revision ?? -1) !== a.p_expected) return say({status: 'conflict', replayed: false, current: row});
    rows[uid] = {slot: 'auto', revision: (row?.revision ?? -1) + 1, save: a.p_save, deviceId: a.p_device, savedAt: new Date().toISOString()};
    return say({status: 'saved', replayed: false, current: rows[uid]});
  }
  return say(q.headers().accept?.includes('vnd.pgrst.object') ? {id: uid, display_name: 'Test traveler', avatar_url: null, region: '', public_opt_in: false} : path.includes('/rpc/') ? null : []);
};
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const browser = await chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
let cardUp = () => {};
/** Opens the game as this player: at the start, the circle of signs, or straight at an address. */
async function device(tag, uid, viewport, touch = false, path = null, freeze = 0, held = {}) {
  const c = await browser.newContext({viewport, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1}), exp = Math.floor(Date.now() / 1000) + 86400;
  await c.route(/^https:\/\/fonts\./, (r) => r.fulfill({contentType: 'text/css', body: ''})); await c.route('http://localhost:54321/**', account(uid));
  const user = {id: uid, aud: 'authenticated', role: 'authenticated', email: 'traveler@example.test', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z'};
  await c.addInitScript(([s, held]) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); for (const [k, v] of Object.entries(held)) localStorage.setItem(k, JSON.stringify(v)); localStorage.setItem('sb-localhost-auth-token', s); } }, [JSON.stringify({access_token: b64({alg: 'HS256'}) + '.' + b64({sub: uid, exp, role: 'authenticated'}) + '.x', refresh_token: 'r', token_type: 'bearer', expires_in: 86400, expires_at: exp, user}), held]);
  const page = await c.newPage(); await page.exposeFunction('__card', () => { cardUp(); }); const before = answers[uid] ?? 0; page.on('pageerror', (e) => errors.push(tag + ': ' + e.message + ' ' + String(e.stack ?? '').split('\n').slice(1, 4).join(' ').slice(0, 300)));
  await page.addInitScript((ms) => { window.__offered = []; let frozen = !ms; new MutationObserver(() => { const b = document.querySelector('.earth-start .earth-main'); if (b && !window.__cardAt) { window.__cardAt = performance.now(); void window.__card(); } if (b && !frozen) { frozen = true; setTimeout(() => { const end = performance.now() + ms; while (performance.now() < end); window.__froze = true; }, 0); } if (b && !b.disabled && window.__offered.at(-1) !== b.textContent) { window.__offered.push(b.textContent); if (/anyway/.test(b.textContent)) window.__blindAt ??= performance.now(); } }).observe(document, {subtree: true, childList: true, attributes: true, characterData: true}); }, freeze);
  await page.goto(base + (path ?? '/'), {waitUntil: 'domcontentloaded'}); if (!path) await page.waitForFunction(() => window.__lemuriaMenu?.part === 'circle', null, {timeout: 60000 * patience, polling: 200});
  return {page, c, journey: (id) => page.evaluate((k) => JSON.parse(localStorage.getItem('playground:sanctuary-campaign:v1:' + k))?.journey ?? null, id),
    /** The account has answered this device, and the device has had a moment to take it in. */
    answered: async () => { for (let i = 0; (answers[uid] ?? 0) <= before; i++) { if (i > 120 * patience) throw Error('the account was never asked'); await page.waitForTimeout(250); } await page.waitForTimeout(800); },
    /** The first of the signs at the start: what it says, once it says this. */
    sign: (words) => page.waitForFunction(([s]) => new RegExp(s).test(window.__lemuriaMenu.root.querySelector('main button')?.textContent.replace(/\s+/g, ' ').trim() ?? ''), [words.source], {timeout: 30000 * patience, polling: 200}).catch(async () => { throw Error('the first sign says "' + await page.evaluate(() => window.__lemuriaMenu.root.querySelector('main button')?.textContent.replace(/\s+/g, ' ').trim()).catch(() => 'nothing: the page is not answering') + '", not ' + words); })};
}
/** The Sanctuary's courtyard stands and the player walks. */
const courtyard = async (page) => { await page.locator('.world-hud-canvas canvas').waitFor({state: 'attached', timeout: 60000 * patience}); await ui.walking(page, 60000 * patience); };
/** Living Earth begins by itself; the story's prologue, which every new device shows once, is put away. */
const playing = async (page) => {
  await page.waitForFunction(() => window.__lemuriaMenu && document.querySelector('main.earth[data-playing]'), null, {timeout: 90000 * patience, polling: 200}).catch(async (e) => { throw Error(String(e.message).split('\n')[0] + ' The card showed: ' + (await page.locator('.earth-start').innerText({timeout: 2000}).catch(() => 'nothing')).replace(/\s+/g, ' ').slice(-600)); });
  if (await page.getByTestId('tale-intro').count()) { await page.getByRole('option', {name: 'Skip the prologue'}).click({timeout: 60000 * patience}); await page.getByTestId('tale-intro').waitFor({state: 'detached', timeout: 30000 * patience}); }
  // Read in the same moment: when the body takes over from the plain walker, or a slow device is given the lighter land, the page has none for a picture.
  return (await page.waitForFunction(() => window.__livingEarth?.arrived && window.__livingEarth, null, {timeout: 90000 * patience, polling: 200})).jsonValue();
};
// What the card offered while the account was asked; the game begins by itself once it answers, so mostly nothing. Plain
// 'Start Game' never. The start that warns only if the account truly was late: ten seconds after the card appeared, with
// the answer not yet in the page. An answer that was there and unread is a fault.
const offeredFairly = async (page) => {
  const o = await page.evaluate(() => ({labels: window.__offered, card: window.__cardAt, blind: window.__blindAt ?? null, answered: performance.getEntriesByType('resource').filter((e) => e.name.includes('/rpc/lemuria_resume_v1') && e.responseEnd > 0).map((e) => e.responseEnd).sort((a, b) => a - b).at(0) ?? null}));
  const why = 'offered: ' + (o.labels.join(', ') || 'nothing') + '; card at ' + Math.round(o.card) + ' ms, warned start at ' + (o.blind === null ? 'never' : Math.round(o.blind) + ' ms') + ', account answered at ' + (o.answered === null ? 'unknown' : Math.round(o.answered) + ' ms');
  assert.ok(!o.labels.includes('Start Game'), why);
  if (o.blind !== null) { assert.ok(o.answered !== null && o.answered > o.blind && o.blind - o.card >= 9000, why); console.log('note: the account took longer than the start card waits. ' + why); }
};
const step = async (name, fn) => { try { await fn(); steps.push(name); } catch (e) { errors.push(name + ': ' + String(e.message ?? e).split('\n')[0]); throw e; } };
try {
  let pc;
  await step('computer: signed in, new game, account checked', async () => { pc = await device('computer', A, {width: 1280, height: 800}, false, '/portal?depth=world'); await courtyard(pc.page); await pc.answered(); });
  await step('computer: play, and the journey reaches the account', async () => {
    // The simple figure walks at once on a machine without a graphics card.
    await ui.show(pc.page, 'character', 'look'); await pc.page.waitForFunction(() => { const l = window.__lemuriaMenu.root.querySelector('.list'); return l && !/Getting dressed/.test(l.textContent); }, null, {timeout: 60000 * patience, polling: 200}); await ui.pick(pc.page, 'figure'); await pc.page.waitForTimeout(500); await ui.walk(pc.page);
    for (let i = 0; i < 8 * patience && !(await pc.journey(A))?.moved; i++) { await pc.page.keyboard.press('ArrowUp'); await pc.page.waitForTimeout(400); }
    assert.equal((await pc.journey(A))?.moved, true, 'the game recorded the move');
    for (let i = 0; i < 60 && !rows[A]?.save.progress.journey.moved; i++) await pc.page.waitForTimeout(500);
    assert.equal(rows[A]?.save.progress.journey.moved, true, 'the account has the move'); assert.equal(rows[A].save.destination, 'sanctuary');
    await pc.page.screenshot({timeout: 90000, path: join(out, 'account-save-computer.png')}); await pc.c.close();   // its world would go on drawing beside every later step
  });
  await step('phone: the same account resumes the journey', async () => {
    const phone = await device('phone', A, {width: 390, height: 844}, true); await phone.answered();
    await phone.sign(/^Continue.*Walk on in the Sanctuary/); assert.equal((await phone.journey(A)).moved, true);
    assert.ok(await phone.page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'no sideways scroll'); await phone.page.screenshot({timeout: 90000, path: join(out, 'account-save-phone.png')}); await phone.c.close();
  });
  // The account answers late, as it does on a phone network: the place must still arrive, and must not be overwritten.
  await step('Living Earth: a new device opened straight into it starts where the player stood', async () => {
    const before = rows[A]; rows[A] = {...before, revision: before.revision + 1, save: {...before.save, destination: 'black-mountain', world: 'living-earth', position: {x: 580, y: 0, z: -68}, orientation: {heading: 90, pitch: 0}}}; slow = 1500;
    const d = await device('living earth', A, {width: 1024, height: 600}, false, '/worlds/living-earth');
    // While the account is asked a card says so; then the game begins by itself, where the player stood.
    const s = await playing(d.page); await offeredFairly(d.page);
    assert.ok(Math.hypot(s.x - 580, s.z + 68) < 6, 'stands at ' + s.x + ', ' + s.z); await ui.walking(d.page, 60000 * patience); await d.page.keyboard.press('Escape'); await d.page.waitForFunction(() => window.__lemuriaMenu.open, null, {timeout: 30000 * patience}); await d.page.keyboard.press('Escape'); await ui.walking(d.page, 60000 * patience); await d.page.waitForTimeout(12000);
    assert.equal(new URL(d.page.url()).pathname, '/worlds/living-earth', 'Escape stays in the game'); const p = rows[A].save.position; assert.ok(p && Math.hypot(p.x - 580, p.z + 68) < 8, 'the account keeps the place: ' + JSON.stringify(p));
    await d.page.screenshot({timeout: 90000, path: join(out, 'account-save-living-earth.png')}); await d.c.close(); slow = 0;
  });
  await step('Living Earth: story quests and choices reach a second device, and never another account', async () => {
    const made = await build({entryPoints: [join(app, 'src/worlds/living-earth/save.ts')], bundle: true, format: 'esm', write: false}), {freshEarth} = await import('data:text/javascript;base64,' + Buffer.from(made.outputFiles[0].text).toString('base64')), fresh = freshEarth();
    const mine = structuredClone(rows[A]), quests = {story: 5, garden: 1}, choice = {dry: 'tank'}, held = {['lemuria:living-earth:v1:' + A]: {...fresh, where: {x: 14, z: -21, yaw: 0}, tale: {...fresh.tale, intro: true, quests, choice}}}, land = {width: 1024, height: 600};
    const tale = (d, uid) => d.page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null')?.tale ?? null, 'lemuria:living-earth:v1:' + uid);
    const one = await device('quests, first device', A, land, false, '/worlds/living-earth', 0, held); await playing(one.page);
    for (let i = 0; i < 90 * patience && !JSON.stringify(rows[A].save).includes('earth-tale-choice-dry'); i++) await one.page.waitForTimeout(500);
    assert.ok(JSON.stringify(rows[A].save).includes('earth-tale-story'), 'the account did not receive the quests'); await one.c.close();
    const two = await device('quests, second device', A, land, false, '/worlds/living-earth'); await playing(two.page); await two.page.waitForFunction(() => window.__livingEarth?.arrived, null, {timeout: 90000 * patience}); await two.page.waitForTimeout(6000);
    const got = await tale(two, A); assert.equal(got.quests.story, 5); assert.equal(got.quests.garden, 1); assert.equal(got.choice.dry, 'tank'); await two.page.screenshot({timeout: 90000, path: join(out, 'account-save-quests.png')}); await two.c.close();
    // The same browser, now signed in as someone else: the first person's save is still on the device, and stays theirs.
    const other = await device('quests, other account', B, land, false, '/worlds/living-earth', 0, held); await playing(other.page); await other.page.waitForTimeout(6000);
    assert.deepEqual((await tale(other, B))?.quests ?? {}, {}); assert.deepEqual((await tale(other, A)).quests, quests); await other.c.close(); delete rows[B]; rows[A] = mine; // the next steps look for the place the traveler stood before
  });
  // L65: building the land can freeze a slow device for longer than the start card waits. The answer is already there
  // when it wakes, so a new game must not be offered first: one tap would replace the player's place on the account.
  await step('Living Earth: a device that freezes while the account answers still goes on with the saved game only', async () => {
    // The answer sets out a moment after the card stands, so it always comes while the page is frozen.
    held = new Promise((r) => { cardUp = () => setTimeout(r, 1500); }); const d = await device('frozen', A, {width: 1024, height: 600}, false, '/worlds/living-earth', 10600);
    await d.page.waitForFunction(() => window.__froze || document.querySelector('main.earth[data-playing]'), null, {timeout: 90000 * patience, polling: 200}); if (!(await d.page.evaluate(() => window.__froze))) console.log('note: the land took longer than the account may, so the freeze was not tested in this run'); const s = await playing(d.page); assert.ok(Math.hypot(s.x - 580, s.z + 68) < 6, 'stands at ' + s.x + ', ' + s.z);
    await offeredFairly(d.page); await d.c.close(); held = null; cardUp = () => {};
  });
  await step('Living Earth: an account out of reach is said plainly before a start that would replace its place', async () => {
    down = true; const d = await device('out of reach', A, {width: 390, height: 844}, true, '/worlds/living-earth');
    await d.page.getByRole('button', {name: 'Start at the village anyway', exact: true}).waitFor({timeout: 90000 * patience}); await d.page.getByText('that becomes your saved place').waitFor({timeout: 30000 * patience});
    assert.ok(!(await d.page.evaluate(() => window.__offered)).includes('Start Game'), 'the plain start button never opened');
    // The account comes back while the card is open: the saved game must arrive, and go on, without a reload.
    down = false; const s = await playing(d.page); assert.ok(Math.hypot(s.x - 580, s.z + 68) < 6, 'stands at ' + s.x + ', ' + s.z); await d.page.waitForTimeout(8000); assert.equal(rows[A].save.world, 'living-earth'); assert.ok(Math.hypot(rows[A].save.position.x - 580, rows[A].save.position.z + 68) < 8, 'the account keeps the place'); await d.c.close();
  });
  await step('an unfinished earlier save retried in the background never brings the plain start button back', async () => {
    down = true; const {position, orientation, world, ...rest} = rows[A].save, save = {...rest, destination: 'sanctuary', world: null, position: null, orientation: null};
    const d = await device('unfinished', A, {width: 390, height: 844}, true, '/worlds/living-earth', 0, {['lemuria:game-sync:v1:' + A]: {draft: null, write: {id: B, expected: 0, save}, revision: 0}});
    await d.page.getByRole('button', {name: 'Start at the village anyway', exact: true}).waitFor({timeout: 90000 * patience}); await d.page.waitForTimeout(12000);
    assert.deepEqual(await d.page.evaluate(() => window.__offered), ['Start at the village anyway']); await d.c.close(); down = false;
  });
  // L65: only looking at the game on a device used earlier replaced the player's place on the account.
  await step('an older device that is opened but not played leaves the place on the account alone', async () => {
    const was = rows[A].save, d = await device('older', A, {width: 390, height: 844}, true, null, 0, {['lemuria:start:v1:' + A]: {destination: 'sanctuary', at: '2026-12-01T00:00:00.000Z'}});
    await d.answered(); await d.sign(/^Continue.*Walk on in the Sanctuary/); await d.page.waitForTimeout(12000); assert.deepEqual([rows[A].save.world, rows[A].save.position], [was.world, was.position]);
    // Going on there is playing there: now the account follows this device. Without a graphics card, building the world can hold the page for 20 s first.
    await ui.begin(d.page); await d.page.waitForURL(/\/sanctuary(\?|$)/, {timeout: 60000 * patience, waitUntil: 'commit'}); await d.page.waitForFunction(() => document.querySelector('.city[data-ready]'), null, {timeout: 90000 * patience, polling: 500}); for (let i = 0; i < 120 * patience && rows[A].save.destination !== 'sanctuary'; i++) await d.page.waitForTimeout(500);
    assert.equal(rows[A].save.destination, 'sanctuary', 'the account follows the player into the Sanctuary'); assert.equal(rows[A].save.progress.journey.moved, true); await d.c.close();
  });
  await step('another account sees none of it', async () => { const other = await device('other', B, {width: 390, height: 844}, true); await other.answered(); await other.sign(/^Begin.*Arrive in the Sanctuary/); assert.equal(await other.journey(B), null); assert.equal(rows[B], undefined); await other.c.close(); });
  await step('without the save calls the game begins all the same and stays device-only', async () => {
    installed = false; const old = await device('old server', B, {width: 390, height: 844}, true, '/worlds/living-earth'); await playing(old.page);
    await old.page.waitForFunction((k) => localStorage.getItem(k) !== null, 'lemuria:living-earth:v1:' + B, {timeout: 60000 * patience, polling: 500}); await old.page.locator('[data-testid=earth-save][data-saved=yes]').waitFor({state: 'attached', timeout: 20000 * patience});
    assert.ok(!(await old.page.evaluate(() => window.__offered)).includes('Start at the village anyway'), 'no warning where there is no account to lose'); assert.equal(rows[B], undefined); await old.c.close();
  });
} catch { /* reported below */ } finally { await browser.close(); server.close(); }
console.log(JSON.stringify({steps, errors}, null, 2)); process.exit(errors.length ? 1 : 0);
