// Masterworks browser acceptance: the built app and the real models. Each space opens, draws, can be walked, toured, heard and lit;
// VR runs through the real WorldXR session on the scripted runtime (scripts/xr-emulator.js), which proves the code path, not a headset.
// Usage (after `npm run assets && npm run build`): node scripts/masterworks-check.mjs [slug ...]
import {createServer} from 'node:http';
import {existsSync, mkdirSync, readFileSync, statSync} from 'node:fs';
import {extname, join, normalize, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

const app = fileURLToPath(new URL('..', import.meta.url)), dist = join(app, 'dist'), out = join(app, 'test-results/browser'), port = 4187, base = 'http://localhost:' + port, errors = [];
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
    if (slug === all[0]) { await p.getByTestId('masterwork-card-' + slug).waitFor({timeout: 60000}); check(await p.locator('[data-testid^="masterwork-card-"]').count() === 11, 'eleven cards'); check(await p.getByRole('region', {name: 'Held for consultation'}).count() === 1, 'held places are named'); await p.waitForTimeout(800); await p.screenshot({path: join(out, tag + '-masterworks.png')}); await p.getByTestId('masterwork-card-' + slug).click(); }
    await wait(p, (id) => window.__lemuriaMasterwork?.slug === id && window.__lemuriaMasterwork.ready, slug); await p.waitForTimeout(1500);
    check(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, 'the page scrolls sideways');
    const a = await S(p); await p.getByTestId('masterwork-stage').screenshot({timeout: 120000, path: join(out, `${tag}-masterwork-${slug}-start.png`)});
    await p.getByTestId('masterwork-stage').focus(); await p.keyboard.down('KeyW'); await wait(p, (q) => Math.hypot(window.__lemuriaMasterwork.position[0] - q[0], window.__lemuriaMasterwork.position[2] - q[2]) > .5, a.position, 120).catch(() => check(false, 'W did not walk')); await p.keyboard.up('KeyW');
    const sound = p.getByTestId('masterwork-sound'); await sound.click(); await wait(p, () => window.__lemuriaMasterwork.sound === 'running', null, 120).catch(() => check(false, 'sound did not start')); await sound.click();
    const rooms = p.getByRole('group', {name: 'Places inside'}).getByRole('button'); await rooms.first().click(); const name = await rooms.first().innerText(); await wait(p, (n) => window.__lemuriaMasterwork.room === n, name, 120).catch(() => check(false, 'did not arrive in ' + name)); await p.waitForTimeout(700); await p.getByTestId('masterwork-stage').screenshot({timeout: 120000, path: join(out, `${tag}-masterwork-${slug}-inside.png`)});
    await p.getByTestId('masterwork-tour').click(); await wait(p, () => window.__lemuriaMasterwork.tour > .004, null, 120).catch(() => check(false, 'the tour did not move')); await p.getByTestId('masterwork-tour').click();
    await p.getByLabel('Hour, solar time').fill('17'); await wait(p, () => window.__lemuriaMasterwork.sun === 17, null, 120).catch(() => check(false, 'the sun did not move'));
    if (!phone && [all[0], 'amphitheatre'].includes(slug)) { await p.getByRole('button', {name: 'VR preview'}).click(); await p.getByRole('button', {name: 'Allow and start'}).click(); await wait(p, () => window.__lemuriaMasterwork.vr, null, 120).catch(() => check(false, 'VR did not start'));
      const y = (await S(p)).position; check(y.every(Number.isFinite), 'VR position'); await p.getByRole('button', {name: 'Exit immersive mode'}).click(); await wait(p, () => !window.__lemuriaMasterwork.vr, null, 120).catch(() => check(false, 'VR did not end')); }
    if (phone) await p.screenshot({path: join(out, `${tag}-masterwork-${slug}-page.png`)});
    console.log('ok', at, a.calls, 'draws', a.triangles, 'triangles');
  } catch (e) { errors.push(at + ': ' + String(e.message).split('\n')[0]); }
  await c.close();
}
for (const s of slugs) await visit(s, 'desktop', 1280, 800);
await visit(slugs[0], '390', 390, 844);
await browser.close(); server.close(); for (const e of errors) console.log('ERROR ' + e); console.log(errors.length ? 'FAILED' : 'PASSED'); process.exit(errors.length ? 1 : 0);
