// Settings do what they say: Back to standard shows at once, the view and the keys are kept, larger words are larger.
//   npm run build && node scripts/settings-check.mjs [earth|sanctuary|skysea|phone]      DIST, OUT as in the other checks
import {createServer} from 'node:http';
import {existsSync, mkdirSync, readFileSync, statSync} from 'node:fs';
import {extname, join, normalize, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import * as ui from './menu-kit.mjs';

const app = fileURLToPath(new URL('..', import.meta.url)), dist = normalize(process.env.DIST ?? join(app, 'dist')), out = process.env.OUT ?? join(app, 'test-results/settings'); mkdirSync(out, {recursive: true});
const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary'};
const server = createServer((q, r) => { const path = decodeURIComponent(new URL(q.url, 'http://x').pathname); let f = normalize(join(dist, path)); if (!f.startsWith(dist + sep) || !existsSync(f) || statSync(f).isDirectory()) { if (extname(path)) { r.writeHead(404); r.end(); return; } f = join(dist, 'index.html'); } r.writeHead(200, {'content-type': types[extname(f)] ?? 'application/octet-stream'}); r.end(readFileSync(f)); });
await new Promise((k) => server.listen(0, k)); const base = 'http://localhost:' + server.address().port;
const b = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}), faults = [], say = (t) => console.log(t);
const want = (ok, t) => { say((ok ? 'ok    ' : 'FAULT ') + t); if (!ok) faults.push(t); };
const land = async (p) => { await ui.ready(p); if (p.url().endsWith('living-earth')) { await p.waitForFunction(() => window.__livingEarth?.arrived, null, {timeout: 240000}); await p.getByRole('option', {name: 'Skip the prologue'}).click({timeout: 90000}).catch(() => {}); } await ui.walking(p).catch(() => ui.walk(p)); await p.waitForTimeout(1500); };
const open = async (path, phone) => { const c = await b.newContext({viewport: phone ? {width: 390, height: 844} : {width: 1366, height: 768}, hasTouch: !!phone, isMobile: !!phone, serviceWorkers: 'block'}), p = await c.newPage(); p.on('pageerror', (e) => faults.push(path + ': ' + e.message)); await p.route(/^https:\/\//, (r) => r.abort()); await p.addInitScript(() => localStorage.setItem('lemuria-look-v1', 'feminine')); await p.goto(base + path); await land(p); return p; };
/** Every row of the open settings page: its name, what it shows, its small line. */
const rows = (p) => p.evaluate(() => Object.fromEntries([...window.__lemuriaMenu.root.querySelectorAll('.set .opt')].map((e) => [e.querySelector('label').childNodes[0].textContent.trim(), e.querySelector('input')?.value ?? e.querySelector('.key, .pick > span')?.textContent.trim() ?? ''])));
const at = async (p, tab) => { await ui.show(p, 'settings', tab); await p.waitForTimeout(500); return rows(p); };
const standard = async (p) => { await p.evaluate(() => window.__lemuriaMenu.root.querySelector('[data-reset]').click()); await p.waitForTimeout(500); return rows(p); };
const tabs = (p) => p.evaluate(() => [...window.__lemuriaMenu.root.querySelectorAll('.sub [data-sub]')].map((e) => e.dataset.sub));
const allStandard = async (p, land) => { await at(p, 'camera'); for (const t of await tabs(p)) { if (t === 'account') continue; await at(p, t); const root = await p.evaluate(() => { const r = window.__lemuriaMenu.root; return !!r.querySelector('[data-reset]') || !r.querySelector('.set .opt :is(input, .key, [data-o])'); }); want(root, land + ', ' + t + ': there is Back to standard'); } };
const slide = (p, name, v) => p.evaluate(([name, v]) => { const e = [...window.__lemuriaMenu.root.querySelectorAll('.set .opt')].find((e) => e.textContent.includes(name)), i = e.querySelector('input'); i.value = v; i.dispatchEvent(new Event('input', {bubbles: true})); i.dispatchEvent(new Event('change', {bubbles: true})); }, [name, v]);
/** The arrow to the next value of a row. */
const next = async (p, name) => { await p.evaluate((name) => { const e = [...window.__lemuriaMenu.root.querySelectorAll('.set .opt')].find((e) => e.textContent.includes(name)); [...e.querySelectorAll('button')].at(-1).click(); }, name); await p.waitForTimeout(500); return rows(p); };
const parts = {
  async earth() {
    const p = await open('/worlds/living-earth'), first = await at(p, 'camera'); say(JSON.stringify(first));
    await slide(p, 'speed', 100); await next(p, 'Reverse'); let now = await next(p, 'View');
    want(now.View !== first.View, 'the view changes in Settings: ' + now.View); want(!/^(Behind|Further back|Your eyes|From above|Free fly|Third person|First person)/.test(await p.evaluate(() => document.querySelector('.earth-toast[data-on]')?.textContent ?? '')), 'no message about the view lies over the menu'); await p.screenshot({path: join(out, 'earth-camera.png')});
    now = await standard(p); want(JSON.stringify(now) === JSON.stringify(first), 'Back to standard shows the standard at once: ' + JSON.stringify(now));
    await next(p, 'View'); const kept = (await rows(p)).View; await p.waitForTimeout(1200); await p.reload(); await land(p); now = await at(p, 'camera'); want(now.View === kept, 'the view is kept after a reload: ' + kept + ' / ' + now.View); await standard(p);
    await allStandard(p, 'Living Earth');
    const keys = await at(p, 'controls'); want(keys.Crouch === 'Z' && keys['Walk slowly'] === 'V' && 'Walk forward' in keys && 'Run' in keys, 'the one key table: ' + JSON.stringify(keys)); await p.screenshot({path: join(out, 'earth-controls.png')});
    await p.evaluate(() => [...window.__lemuriaMenu.root.querySelectorAll('.set .opt')].find((e) => /Jump/.test(e.textContent)).querySelector('button')?.click()); await p.waitForTimeout(300); await p.keyboard.press('f'); await p.waitForTimeout(600);
    want((await rows(p)).Jump === 'F', 'a key is changed in Settings, Controls: Jump is ' + (await rows(p)).Jump); await standard(p); want((await rows(p)).Jump === keys.Jump, 'Back to standard gives Jump its key back');
    await ui.walk(p); await p.waitForTimeout(700); const size = () => p.evaluate(() => { const g = window.__lemuriaMenu.root.querySelector('.goal h3'), s = document.querySelector('.earth-sign'); return [g ? Math.round(g.getBoundingClientRect().height) : 0, s ? parseFloat(getComputedStyle(s).fontSize) : 0]; }), small = await size(); await p.screenshot({path: join(out, 'earth-words.png')});
    await at(p, 'comfort'); await p.screenshot({path: join(out, 'earth-comfort.png')}); await next(p, 'Larger words'); await ui.walk(p); await p.waitForTimeout(900); const large = await size(); await p.screenshot({path: join(out, 'earth-words-large.png')});
    want(large[0] > small[0] && (!small[1] || large[1] > small[1]), `larger words are larger: task ${small[0]} to ${large[0]} px, sign ${small[1]} to ${large[1]} px`);
    await p.keyboard.press('r'); await p.waitForFunction(() => window.__lemuriaMenu.part === 'circle', null, {timeout: 20000}); await p.waitForTimeout(6000); await p.screenshot({path: join(out, 'earth-rest.png')});
    await p.context().close();
  },
  async sanctuary() { const p = await open('/sanctuary'); await allStandard(p, 'Sanctuary'); const t = await tabs(p); want(t.includes('graphics') && t.includes('sound'), 'Sanctuary has Graphics and Sound'); want('Reverse up and down' in await at(p, 'camera'), 'Sanctuary has Reverse up and down'); await p.screenshot({path: join(out, 'sanctuary-camera.png')}); await p.context().close(); },
  async skysea() { const p = await open('/worlds/skysea'); await allStandard(p, 'Skysea'); await p.context().close(); },
  async phone() {
    const p = await open('/worlds/living-earth', true), c = await at(p, 'controls'); want(/Left thumb/.test(Object.keys(c).join()), 'the phone tells what the thumbs do: ' + Object.keys(c).slice(0, 8).join(', ')); await p.screenshot({path: join(out, 'phone-controls.png')});
    await at(p, 'graphics'); want(await p.evaluate(() => { const s = window.__lemuriaMenu.root.querySelector('.sub'); return s.scrollWidth <= s.clientWidth + 6 || s.classList.contains('on'); }), 'the row of pages shows that it goes on'); await p.screenshot({path: join(out, 'phone-tabs.png')});
    await at(p, 'comfort'); await p.screenshot({path: join(out, 'phone-comfort.png')}); await ui.show(p, 'circle'); await p.waitForTimeout(6000); await p.screenshot({path: join(out, 'phone-rest.png')}); await p.context().close();
  },
};
for (const name of Object.keys(parts).filter((k) => process.argv.length < 3 || process.argv.includes(k))) await parts[name]().catch((e) => faults.push(name + ' stopped: ' + String(e.message).slice(0, 300)));
await b.close(); server.close();
if (faults.length) { say(faults.map((f) => '  ' + f).join('\n')); process.exitCode = 1; } else say('Settings do what they say.');
