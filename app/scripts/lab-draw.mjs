import {createServer} from 'node:http';
import {existsSync, readFileSync, statSync} from 'node:fs';
import {extname, join, normalize} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
const app = fileURLToPath(new URL('..', import.meta.url)), dist = join(app, 'dist');
const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.wasm': 'application/wasm'};
createServer((req, res) => { const url = new URL(req.url, 'http://x'); let file = normalize(join(dist, decodeURIComponent(url.pathname)));
  if (!file.startsWith(dist + '/') || !existsSync(file) || statSync(file).isDirectory()) { if (extname(url.pathname)) { res.writeHead(404); res.end(); return; } file = join(dist, 'index.html'); }
  res.writeHead(200, {'content-type': types[extname(file)] ?? 'application/octet-stream'}); res.end(readFileSync(file)); }).listen(4174);
const base = 'http://localhost:4174', browser = await chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const spy = () => { window.__draws = new Map(); for (const C of [WebGL2RenderingContext]) for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'clear']) { const f = C.prototype[k]; C.prototype[k] = function (...a) { const c = this.canvas, n = window.__draws.get(c) ?? {draws: 0, clears: 0}; k === 'clear' ? n.clears++ : n.draws++; window.__draws.set(c, n); return f.apply(this, a); }; } };
const measure = (page, ms = 6000) => page.evaluate((ms) => new Promise((done) => { window.__draws.clear(); let n = 0; const t0 = performance.now(); const f = () => { n++; const t = performance.now() - t0; if (t < ms) requestAnimationFrame(f); else done({fps: +(n * 1000 / t).toFixed(1), canvases: [...window.__draws].map(([c, d]) => `${c.width}x${c.height} ${c.className || c.dataset.testid || c.closest('[data-testid]')?.dataset.testid || ''} on:${c.isConnected} d/f:${(d.draws / n).toFixed(0)}`)}); }; requestAnimationFrame(f); }), ms);
const PLACES = [['house', '/worlds/residences?residence=oak-court'], ['masterwork', '/worlds/masterworks?space=temple-of-sound'], ['sanctuary', '/sanctuary'], ['earth', '/worlds/living-earth']];
for (const [tag, size] of [['desktop', {width: 1440, height: 900}], ['phone', {width: 390, height: 844}]]) for (const [name, path] of PLACES) for (const menu of ['old', 'new']) {
  const context = await browser.newContext({viewport: size, deviceScaleFactor: 1, hasTouch: tag === 'phone', isMobile: tag === 'phone'}), page = await context.newPage();
  try {
    await page.addInitScript(spy); await page.goto(base + path + (path.includes('?') ? '&' : '?') + 'menu=' + menu, {waitUntil: 'domcontentloaded'});
    await page.waitForFunction(() => document.querySelector('canvas') && window.__draws.size, null, {timeout: 60000}); await page.waitForTimeout(35000);
    const log = async (what) => console.log('LAB', tag, name, menu, what, JSON.stringify(await measure(page)));
    await log('as it is');
    if (menu === 'new') {
      const s = await page.addStyleTag({content: '.nm-menu{display:none!important}'}); await log('no menu at all'); await s.evaluate((e) => e.remove());
      const inner = async (css, what) => { await page.evaluate((css) => { const r = document.querySelector('.nm-menu > div').shadowRoot, e = document.createElement('style'); e.id = 'lab'; e.textContent = css; r.append(e); }, css); await log(what); await page.evaluate(() => document.querySelector('.nm-menu > div').shadowRoot.querySelector('#lab').remove()); };
      await inner('*,*:before,*:after{animation:none!important}', 'no animations');
      await inner('*{filter:none!important;mask:none!important;-webkit-mask:none!important;text-shadow:none!important}', 'no filters or masks');
      await inner('.mini{display:none!important}', 'no small map');
      await inner('.sh,canvas{display:none!important}', 'no shades or dust');
      if (name === 'house') { const t = await page.addStyleTag({content: '.nm-scene [data-testid="residence-canvas"], .nm-scene .whole-view{position:absolute!important;width:1152px!important;height:612px!important;inset:auto!important;left:0;top:0;min-height:0!important}'}); await page.waitForTimeout(1500); await log('at the old size'); await t.evaluate((e) => e.remove()); }
    } else { await page.evaluate(() => [...window.__draws.keys()].find((c) => c.isConnected)?.scrollIntoView({block: 'center'})); await log('picture in view'); }
    const jpg = (await page.screenshot({type: 'jpeg', quality: 40, timeout: 90000})).toString('base64'); console.log('PICTURE ' + [tag, name, menu].join('-') + ' ' + jpg);
  } catch (e) { console.log('LAB', tag, name, menu, 'FAILED', String(e.message).slice(0, 300)); } finally { await context.close(); }
}
await browser.close(); process.exit(0);
