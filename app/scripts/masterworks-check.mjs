// Masterworks browser acceptance: the built app and the real models. Each space opens, draws, can be walked, toured, heard and lit;
// VR runs through the real WorldXR session on the scripted runtime (scripts/xr-emulator.js), which proves the code path, not a headset.
// Usage (after `npm run assets && npm run build`): node scripts/masterworks-check.mjs [slug ...]
import {createServer} from 'node:http';
import {existsSync, mkdirSync, readFileSync, statSync} from 'node:fs';
import {extname, join, normalize, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

const app = fileURLToPath(new URL('..', import.meta.url)), dist = join(app, 'dist'), out = join(app, 'test-results/browser'), port = Number(process.env.CHECK_PORT) || 4187, base = 'http://localhost:' + port, errors = [];
mkdirSync(out, {recursive: true});
const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml'};
const server = createServer((req, res) => { const path = new URL(req.url, 'http://x').pathname; let file = normalize(join(dist, decodeURIComponent(path)));
  if (!file.startsWith(dist + sep) || !existsSync(file) || statSync(file).isDirectory()) { if (extname(path)) { res.writeHead(404); res.end(); return; } file = join(dist, 'index.html'); }
  res.writeHead(200, {'content-type': types[extname(file)] ?? 'application/octet-stream'}); res.end(readFileSync(file)); }).listen(port);
const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required']});
const all = JSON.parse(readFileSync(join(dist, 'worlds/masterworks/manifest.json'), 'utf8')).spaces.map((s) => s.slug), slugs = process.argv.slice(2).length ? process.argv.slice(2) : all, S = (p) => p.evaluate(() => window.__lemuriaMasterwork);
const wait = (p, f, a, s = 90) => p.waitForFunction(f, a, {timeout: s * 1000, polling: 250});
async function visit(slug, tag, w, h) {
  const phone = tag !== 'desktop', c = await browser.newContext({viewport: {width: w, height: h}, hasTouch: phone, isMobile: phone}), p = await c.newPage(), at = tag + ' ' + slug, check = (ok, why) => { if (!ok) errors.push(at + ': ' + why); };
  p.on('pageerror', (e) => errors.push(at + ' pageerror: ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/favicon|React DevTools|ERR_|Failed to load/i.test(m.text())) errors.push(at + ' console: ' + m.text().slice(0, 200)); });
  try {
    await p.addInitScript({path: join(app, 'scripts/xr-emulator.js')}); await p.goto(base + '/worlds/masterworks' + (slug === all[0] ? '' : '?space=' + slug), {waitUntil: 'domcontentloaded'});
    if (slug === all[0]) { await p.getByTestId('masterwork-card-' + slug).waitFor({timeout: 60000}); check(await p.locator('[data-testid^="masterwork-card-"]').count() === 10, 'ten cards'); check(await p.getByRole('region', {name: 'Held for consultation'}).count() === 1, 'held places are named'); await p.waitForTimeout(800); await p.screenshot({path: join(out, tag + '-masterworks.png')}); await p.getByTestId('masterwork-card-' + slug).click(); }
    await wait(p, (id) => window.__lemuriaMasterwork?.slug === id && window.__lemuriaMasterwork.ready, slug); await p.waitForTimeout(1500);
    check(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, 'the page scrolls sideways');
    const a = await S(p); await p.getByTestId('masterwork-stage').screenshot({path: join(out, `${tag}-masterwork-${slug}-start.png`)});
    await p.getByTestId('masterwork-stage').focus(); await p.keyboard.down('KeyW'); await wait(p, (q) => Math.hypot(window.__lemuriaMasterwork.position[0] - q[0], window.__lemuriaMasterwork.position[2] - q[2]) > .5, a.position, 40).catch(() => check(false, 'W did not walk')); await p.keyboard.up('KeyW');
    const sound = p.getByTestId('masterwork-sound'); await sound.click(); await wait(p, () => window.__lemuriaMasterwork.sound === 'running', null, 20).catch(() => check(false, 'sound did not start')); await sound.click();
    const rooms = p.getByRole('group', {name: 'Places inside'}).getByRole('button'); await rooms.first().click(); const name = await rooms.first().innerText(); await wait(p, (n) => window.__lemuriaMasterwork.room === n, name, 30).catch(() => check(false, 'did not arrive in ' + name)); await p.waitForTimeout(700); await p.getByTestId('masterwork-stage').screenshot({path: join(out, `${tag}-masterwork-${slug}-inside.png`)});
    await p.getByTestId('masterwork-tour').click(); await wait(p, () => window.__lemuriaMasterwork.tour > .02, null, 40).catch(() => check(false, 'the tour did not move')); await p.getByTestId('masterwork-tour').click();
    await p.getByLabel('Hour, solar time').fill('17'); await wait(p, () => window.__lemuriaMasterwork.sun === 17, null, 20).catch(() => check(false, 'the sun did not move'));
    if (!phone && [all[0], 'amphitheatre'].includes(slug)) { await p.getByRole('button', {name: 'VR preview'}).click(); await p.getByRole('button', {name: 'Allow and start'}).click(); await wait(p, () => window.__lemuriaMasterwork.vr, null, 30).catch(() => check(false, 'VR did not start'));
      const y = (await S(p)).position; check(y.every(Number.isFinite), 'VR position'); await p.getByRole('button', {name: 'Exit immersive mode'}).click(); await wait(p, () => !window.__lemuriaMasterwork.vr, null, 30).catch(() => check(false, 'VR did not end')); }
    if (phone) await p.screenshot({path: join(out, `${tag}-masterwork-${slug}-page.png`)});
    console.log('ok', at, a.calls, 'draws', a.triangles, 'triangles');
  } catch (e) { errors.push(at + ': ' + String(e.message).split('\n')[0]); }
  await c.close();
}
for (const s of slugs) await visit(s, 'desktop', 1280, 800);
await visit(slugs[0], '390', 390, 844);
// L72-07 activities: found, kept over a reload, quiet, breathing and the way back to the map, all on the one canvas.
async function activities(tag, w, h, slug) {
  const phone = tag !== 'desktop', c = await browser.newContext({viewport: {width: w, height: h}, hasTouch: phone, isMobile: phone, deviceScaleFactor: Number(process.env.SHOT_SCALE) || 1}), p = await c.newPage(), at = tag + ' activities ' + slug, check = (ok, why) => { if (!ok) errors.push(at + ': ' + why); }, T = (id) => p.getByTestId('masterwork-' + id), url = base + '/worlds/masterworks?space=' + slug;
  const open = async () => { await p.goto(url, {waitUntil: 'domcontentloaded'}); await wait(p, () => window.__lemuriaMasterwork?.ready); }, until = (f, a, why, s = 60) => wait(p, f, a, s).catch(() => check(false, why)), found = async () => Number((await T('progress').innerText()).split(' ')[0]);
  p.on('pageerror', (e) => errors.push(at + ' pageerror: ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/favicon|React DevTools|ERR_|Failed to load/i.test(m.text())) errors.push(at + ' console: ' + m.text().slice(0, 200)); });
  try {
    await open(); const start = (await S(p)).position, was = await found();
    await T('guide').click(); await until(() => window.__lemuriaMasterwork.guide, null, 'the guide did not start'); await until((q) => Math.hypot(window.__lemuriaMasterwork.position[0] - q[0], window.__lemuriaMasterwork.position[2] - q[2]) > 1, start, 'the guide did not walk');
    await T('stage').focus(); await p.keyboard.down('KeyS'); await until(() => window.__lemuriaMasterwork.guide === null, null, 'walking did not take over from the guide'); await p.keyboard.up('KeyS');
    // Planting: guide until a bed is within reach, look closer, and it counts.
    for (let i = 0; i < 6 && await T('notice').isDisabled(); i++) { await T('guide').click(); await wait(p, () => window.__lemuriaMasterwork.guide === null || window.__lemuriaMasterwork.plant, null, 90).catch(() => {}); await p.waitForTimeout(600); }
    check(await T('notice').isEnabled(), 'no planting was offered'); await T('notice').click(); await p.getByText('No species has been surveyed or chosen').waitFor(); check(/ [1-9] of \d plants/.test(await T('progress').innerText()), 'the plant was not counted');
    const room = p.getByRole('group', {name: 'Places inside'}).getByRole('button').first(); await room.click(); await until(() => window.__lemuriaMasterwork.room !== '', null, 'no room'); await p.waitForTimeout(600); const now = await found(); check(now > was, 'the place was not counted');
    await T('sit').click(); await until(() => window.__lemuriaMasterwork.sit, null, 'did not sit'); await T('sound').click(); await until(() => window.__lemuriaMasterwork.sound === 'running', null, 'sound did not start'); await p.getByLabel('Sound volume').fill('0.3');
    await T('breathe').click(); await until(() => window.__lemuriaMasterwork.breath > .8, null, 'the breath did not fill'); await T('breath').waitFor(); check((await S(p)).canvases === 1, 'more than one canvas'); await T('stage').scrollIntoViewIfNeeded(); await p.screenshot({path: join(out, tag + '-sanctuary-breathe.png')}); await T('breathe').click(); await T('breath').waitFor({state: 'detached'});
    await T('note').fill('A synthetic note.'); await p.getByRole('button', {name: 'Keep this note'}).click(); await T('guide').scrollIntoViewIfNeeded(); await p.waitForTimeout(300); await p.screenshot({path: join(out, tag + '-sanctuary-activities.png')});
    await T('quiet').click(); await until(() => window.__lemuriaMasterwork.sound === 'off', null, 'quiet left the sound on'); check(await T('room').count() === 0 && await T('sound').isDisabled(), 'quiet left notes or sound'); check(await p.getByText('Concept · not permitted · not built').isVisible(), 'quiet hid the concept label');
    check(/safety review|not switched on|Sign in/.test(await T('company').innerText()), 'the closed door for playing together does not say why');
    check(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, 'the page scrolls sideways'); const small = await p.locator('main button:visible').evaluateAll((b) => b.filter((e) => e.getBoundingClientRect().height < 43 && e.innerText !== 'VR preview').map((e) => e.innerText)); check(!small.length, 'small buttons: ' + small.join(', '));
    // ('VR preview' belongs to the shared WorldXR component, not to this page.)
    const stood = (await S(p)).position; await open(); await p.waitForTimeout(600); const back = (await S(p)).position; check(Math.hypot(back[0] - stood[0], back[2] - stood[2]) < .3, 'a reload lost the place'); check(await found() === now, 'a reload lost what was found'); check(await T('note').inputValue() === 'A synthetic note.', 'a reload lost the note'); check(await T('quiet').getAttribute('aria-pressed') === 'true', 'a reload lost quiet mode');
    check(await p.evaluate(() => !(localStorage.getItem('playground:place-progress:v1:guest') ?? '').includes('synthetic')), 'the note reached the game save');
    // Opened from the map inside the game, the way back is that map.
    await p.evaluate(() => sessionStorage.setItem('lemuria:map-inside', '1')); await open(); const map = p.getByTestId('masterworks-map'); check(await map.innerText() === 'Back to the map', 'the way back is not named'); await map.click(); await p.waitForURL('**/portal/map', {timeout: 30000}).catch(() => check(false, 'did not return to the map'));
    console.log('ok', at);
  } catch (e) { errors.push(at + ': ' + String(e.message).split('\n')[0]); }
  await c.close();
}
if (all.includes('meditation-pavilions') && (!process.argv[2] || slugs.includes('meditation-pavilions'))) await Promise.all([activities('desktop', 1280, 800, 'meditation-pavilions'), activities('390', 390, 844, 'meditation-pavilions')]);
await browser.close(); server.close(); for (const e of errors) console.log('ERROR ' + e); console.log(errors.length ? 'FAILED' : 'PASSED'); process.exit(errors.length ? 1 : 0);
