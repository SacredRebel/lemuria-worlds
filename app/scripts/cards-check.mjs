// Can a player reach the end of every card in the menu? Opens every row of every tab, on the start and in Living Earth, at a computer's
// and a phone's size: the last thing in the card must come into view by the wheel or the finger alone, and be hit there.
//   npm run build && node scripts/cards-check.mjs [computer|phone] [start|earth]      DIST, OUT as in the other checks
import {createServer} from 'node:http';
import {existsSync, mkdirSync, readFileSync, statSync} from 'node:fs';
import {extname, join, normalize, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import * as ui from './menu-kit.mjs';

const app = fileURLToPath(new URL('..', import.meta.url)), dist = normalize(process.env.DIST ?? join(app, 'dist')), out = process.env.OUT ?? join(app, 'test-results/cards'); mkdirSync(out, {recursive: true});
const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.wasm': 'application/wasm'};
const server = createServer((q, r) => { const path = decodeURIComponent(new URL(q.url, 'http://x').pathname); let f = normalize(join(dist, path)); if (!f.startsWith(dist + sep) || !existsSync(f) || statSync(f).isDirectory()) { if (extname(path)) { r.writeHead(404); r.end(); return; } f = join(dist, 'index.html'); } r.writeHead(200, {'content-type': types[extname(f)] ?? 'application/octet-stream'}); r.end(readFileSync(f)); });
await new Promise((k) => server.listen(0, k)); const base = 'http://localhost:' + server.address().port;
const SIZES = {computer: {viewport: {width: 1366, height: 768}}, phone: {viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true}}, LAND = {start: '/', earth: '/worlds/living-earth'};
const want = process.argv.slice(2), pick = (all) => { const w = Object.keys(all).filter((k) => want.includes(k)); return w.length ? w : Object.keys(all); }, faults = [];

/** In the page: the last thing of the open card, whether it can be hit now, and the card's own box. */
const END = () => {
  const root = window.__lemuriaMenu.root, detail = root.querySelector('#detail'), pageOf = [...document.querySelectorAll('.nm-read')].filter((e) => e.getClientRects().length), set = root.querySelector('main .set');
  const seen = (e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 1 && r.height > 1 && e.checkVisibility() && c.visibility !== 'hidden' && +c.opacity > .05 && !e.closest('[aria-hidden=true],svg,canvas,option,[hidden]') && !(c.position === 'absolute' && r.width < 3); };
  const things = [...(detail?.querySelectorAll('*') ?? []), ...pageOf.flatMap((p) => [...p.querySelectorAll('*')]), ...(set?.querySelectorAll('*') ?? [])].filter((e) => seen(e) && e.tagName !== 'SLOT' && (e.matches('button,a,input,select,textarea,summary,img') || [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())));
  if (!things.length) return null;
  const last = things.reduce((a, b) => b.getBoundingClientRect().bottom >= a.getBoundingClientRect().bottom - 1 ? b : a), r = last.getBoundingClientRect();
  const deep = (x, y) => { let e = document.elementFromPoint(x, y); while (e?.shadowRoot) { const i = e.shadowRoot.elementFromPoint(x, y); if (!i || i === e) break; e = i; } return e; };
  const x = Math.min(innerWidth - 2, r.left + Math.min(r.width / 2, 40)), y = r.bottom - Math.min(r.height / 2, 8), hit = y > 0 && y < innerHeight && x > 0 ? deep(x, y) : null, bar = root.querySelector('#top').getBoundingClientRect(), floor = bar.top > innerHeight / 2 ? bar.top : innerHeight, caption = getComputedStyle(last).pointerEvents === 'none' && r.top > 0 && r.bottom <= floor, ok = caption || !!hit && (hit === last || last.contains(hit) || hit.contains(last) && hit.closest('.nm-read,#detail,.set') !== null && !hit.matches('.nm-read,#detail,.set'));
  const box = (detail?.querySelector('.info,.soon,.tale,.pin .card') ?? pageOf[0] ?? set ?? detail).getBoundingClientRect(), top = Math.max(0, box.top), end = Math.min(floor, box.bottom);
  return {ok, y: Math.round(r.bottom), what: (last.getAttribute('aria-label') || last.innerText || last.tagName).trim().replace(/\s+/g, ' ').slice(0, 40), x: Math.round(Math.max(box.left, 0) + Math.min(box.width, innerWidth) / 2), mid: Math.round((top + end) / 2), low: Math.round(top + (end - top) * .8), high: Math.round(top + (end - top) * .25)};
};
const b = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
for (const size of pick(SIZES)) for (const land of pick(LAND)) {
  const c = await b.newContext({...SIZES[size], serviceWorkers: 'block'}), p = await c.newPage(), touch = size === 'phone', cdp = await c.newCDPSession(p); let cards = 0, scrolled = 0; const errors = [];
  p.on('pageerror', (e) => errors.push(e.message)); await p.route(/^https:\/\//, (r) => r.abort()); await p.addInitScript(() => localStorage.setItem('lemuria-look-v1', 'feminine'));
  /** Until the card has moved and come to rest, or 5 s: a slow machine scrolls late. */
  const moved = async (was) => { await p.waitForTimeout(120); for (let i = 0, last = was; i < 48; i++) { const y = (await p.evaluate(END))?.y; if (y !== was && y === last) return; last = y; await p.waitForTimeout(100); } };
  /** One push further down, as a hand makes it, a third of a second long: from `from` upwards by the finger, or the wheel over the middle of the card. */
  const push = async (e, from, by) => { if (!touch) { await p.mouse.move(e.x, from); await p.mouse.wheel(0, by); return moved(e.y); }
    const at = (y) => [{x: e.x, y}]; await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: at(from)}); for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: at(from - by * i / 8)}); await p.waitForTimeout(35); } await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []}); await p.waitForTimeout(160); };
  try {
    await p.goto(base + LAND[land]); await ui.ready(p);
    if (land === 'earth') { await p.waitForFunction(() => window.__livingEarth?.arrived, null, {timeout: 240000}); await p.getByRole('option', {name: 'Skip the prologue'}).click({timeout: 60000}).catch(() => {}); await p.waitForTimeout(1500); }
    for (const part of ['map', 'journey', 'character', 'worlds', 'settings']) {
      await ui.show(p, part); await p.waitForTimeout(400);
      const tabs = await p.evaluate(() => [...window.__lemuriaMenu.root.querySelectorAll('main [data-sub]')].map((e) => e.dataset.sub));
      for (const tab of tabs.length ? tabs : [undefined]) {
        await ui.show(p, part, tab); await p.waitForTimeout(350); const all = part === 'settings' ? [{id: null, name: 'the page'}] : await ui.rows(p);
        // Of a long list of the same kind of card (all the houses) the first dozen stand for the rest.
        for (const row of all.slice(0, 12)) {
          const where = `${size}, ${land}: ${part}/${tab ?? ''} ${row.name}`; if (row.id !== null) await ui.pick(p, row.id); await p.waitForTimeout(part === 'character' ? 900 : 350);
          let e = await p.evaluate(END); if (!e) continue; cards++; if (e.ok) continue; scrolled++;
          const first = e.y, tries = touch ? [e.low, e.mid, e.high] : [e.mid]; const stuck = [];
          for (const from of tries) { const was = e.y; await push(e, from, touch ? Math.max(40, Math.min(from - 40, 200)) : 240); e = await p.evaluate(END) ?? e;
            if (e.y >= was - 5 && !e.ok) stuck.push(from); }
          // A long text box takes a push for itself first: only three in a row without moving mean stuck.
          for (let i = 0, same = 0; i < 60 && !e.ok && same < 3; i++) { const was = e.y; await push(e, e.low, touch ? 200 : 400); e = await p.evaluate(END) ?? e; same = e.y < was ? 0 : same + 1; }
          if (!e.ok) faults.push(`${where}: "${e.what}" cannot be reached (it stood at ${first} px, now ${e.y})`);
          else if (stuck.length) faults.push(`${where}: a ${touch ? 'finger' : 'wheel'} at height ${stuck.join(', ')} does not move the card`);
          if (!e.ok || stuck.length) await p.screenshot({path: join(out, `${size}-${land}-${part}-${tab}-${row.id}`.replace(/[^\w-]+/g, '_') + '.png')});
        }
      }
    }
    // One stroke, one world, short or long; and the keys scroll a long card where there is no wheel.
    if (touch) for (const by of [70, 160, 300]) {
      await ui.show(p, 'worlds'); const ids = (await ui.rows(p)).map((r) => r.id); await ui.pick(p, ids[2]); await p.waitForTimeout(500);
      const at = (x) => [{x, y: 330}]; await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: at(350)}); for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: at(350 - by * i / 8)}); await p.waitForTimeout(12); } await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []}); await p.waitForTimeout(600);
      const now = ids.indexOf(await p.evaluate(() => window.__lemuriaMenu.chosen)) - 2; if (now !== 1) faults.push(`${size}, ${land}: a stroke of ${by} px turns the worlds by ${now}`);
    } else { await ui.open(p, 'journey', 'learn', 'activities'); await p.waitForTimeout(500); const y = () => p.evaluate(() => document.querySelector('.nm-read').getBoundingClientRect().top), was = await y(); await p.keyboard.press('PageDown'); await p.waitForTimeout(500); if (await y() > was - 100) faults.push(`${size}, ${land}: Page Down does not move a long card`);
      // The land asks for a redraw while a card is read: it stays where it was read to.
      const beat = () => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); for (let a = NaN, b = await y(), still = 0, i = 0; still < 4 && i < 80; i++) { await beat(); await p.waitForTimeout(120); a = b; b = await y(); still = a === b ? still + 1 : 0; } // the scroll has come to rest: four pictures drawn without a move, for a slow machine draws two or three a second
      const read = await y(); await p.evaluate(() => window.__lemuriaMenu.draw()); await p.waitForTimeout(200); if (Math.abs(await y() - read) > 2) faults.push(`${size}, ${land}: a redraw moves the card being read from ${read} to ${await y()}`); }
    if (errors.length) faults.push(`${size}, ${land}: page errors ${[...new Set(errors)].join(' | ').slice(0, 300)}`);
  } catch (e) { faults.push(`${size}, ${land} stopped: ${String(e.message).slice(0, 300)}`); await p.screenshot({path: join(out, `${size}-${land}-stopped.png`)}).catch(() => {}); }
  console.log(`${size}, ${land}: ${cards} cards, ${scrolled} longer than their window`); await c.close();
}
await b.close(); server.close();
if (faults.length) { console.log(faults.map((f) => '  ' + f).join('\n')); process.exitCode = 1; } else console.log('Every card can be read to its end.');
