// Every practice move played once, at a computer's and a phone's size: each button of /avatar?activities, each move of ?moves (people and
// animals), each place of ?course with its one action button, and the four flying animals of ?fly from the ground up and down again.
// (The gym's equipment comes from poly.pizza; where that is out of reach the page shows the exercise without it, and that is no fault here.)
// Faults: a move that does not come ("Move not found"), an error on the page, a body or a foot far under the floor, a button too small for a thumb.
//   npm run build && node scripts/practice-check.mjs [activities|moves|course|fly] [computer|phone]      OUT: where the pictures go
import {mkdirSync} from 'node:fs';
import {chromium} from 'playwright';
import {routes, serveGame} from './one-server.mjs';

const want = process.argv.slice(2), some = (all) => { const w = all.filter((k) => want.includes(k)); return w.length ? w : all; }, out = process.env.OUT ?? 'test-results/practice', faults = []; mkdirSync(out, {recursive: true});
const {base, close} = await serveGame(Number(process.env.PORT ?? 4177)), b = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const SIZES = {computer: {viewport: {width: 1366, height: 768}}, phone: {viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true}};
for (const size of some(['computer', 'phone'])) for (const page of some(['activities', 'moves', 'course', 'fly'])) {
  const c = await b.newContext(SIZES[size]), from = Date.now(); await routes(c); const p = await c.newPage(), fault = (t) => { const s = `${size} ${page}: ${t}`; if (!faults.includes(s)) { faults.push(s); console.log('FAULT ' + s); } };
  p.on('pageerror', (e) => fault('page error ' + e.message.slice(0, 200))); p.on('console', (m) => { if (!/assets\/gym\//.test(m.text()) && /Move not found|could not (come|load)|A move co/i.test(m.text())) fault(m.text().slice(0, 200)); }); p.on('response', (r) => { if (r.status() >= 400 && /moves|gym|beasts/.test(r.url()) && !/assets\/gym\//.test(r.url())) fault(r.status() + ' ' + new URL(r.url()).pathname); });
  await p.goto(base + '/avatar?' + page); let n = 0;
  if (page === 'activities') {
    await p.waitForFunction(() => window.__acts?.ready(), null, {timeout: 60000}); const list = await p.evaluate(() => [...document.querySelectorAll('[data-testid=activities] [role=group] button[aria-pressed]')].filter((e) => !e.closest('[data-testid=move-sets]')).map((e) => ({name: e.textContent, group: e.parentElement.getAttribute('aria-label'), tall: e.getBoundingClientRect().height})));
    for (const [i, a] of list.entries()) { n++; if (a.tall < 39) fault(a.name + ' is only ' + a.tall + ' px tall');
      const r = await p.evaluate(async ({i}) => { const A = window.__acts, all = [...document.querySelectorAll('[data-testid=activities] [role=group] button[aria-pressed]')].filter((e) => !e.closest('[data-testid=move-sets]')); A.hold(true); const was = A.on(); all[i].click(); A.step(1 / 30);
        const t0 = performance.now(), climb = /Climb/i.test(all[i].parentElement.getAttribute('aria-label')); let on; while (performance.now() - t0 < 6000) { await new Promise((k) => setTimeout(k, 15)); A.step(1 / 30); on = A.on(); if (climb || on && on !== was || document.querySelector('[data-testid=breath-guide]')) break; }
        const B = A.kit().rig.bones, low = {y: 9, at: ''}, long = climb ? 5 : Math.min(20, A.long() || 4) ; let end = 0; for (let k = 0; k < 30; k++) A.step(1 / 30); // the way over from the move before
        for (let t = 0; t < long; t += .2) { for (let k = 0; k < 5; k++) A.step(1 / 25); if (climb) continue; for (const o of B) { const e = o.matrixWorld.elements; if (e[13] < low.y) { low.y = e[13]; low.at = o.name; } if (!isFinite(e[13])) end = 1; } }
        return {on, breath: !!document.querySelector('[data-testid=breath-guide]'), climb, low: +low.y.toFixed(3), at: low.at, end}; }, {i});
      if (!r.climb && !r.breath && !r.on) fault(`${a.group}: ${a.name} did not start`); if (r.end) fault(`${a.group}: ${a.name} breaks the body`); if (r.low < -.1) fault(`${a.group}: ${a.name}: ${r.at} is ${(-r.low * 100).toFixed(0)} cm under the floor`);
      if (process.env.PICTURES) { await p.waitForTimeout(60); await p.locator('[data-testid=activities] canvas').screenshot({path: `${out}/${size}-act-${String(i).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 80}); } }
  } else if (page === 'moves') {
    await p.waitForSelector('[aria-label="Who moves"] button', {timeout: 60000}); const who = await p.locator('[aria-label="Who moves"] button').allTextContents();
    for (const w of who) { await p.locator('[aria-label="Who moves"] button').filter({hasText: new RegExp('^' + w + '$')}).click(); await p.waitForFunction(() => document.querySelector('[data-testid=moves-page] [data-ready]'), null, {timeout: 60000}); const names = await p.locator('[data-testid=moves-page] [role=option]').allTextContents();
      for (const m of names) { n++; const ok = await p.evaluate(async (m) => { [...document.querySelectorAll('[data-testid=moves-page] [role=option]')].find((e) => e.textContent === m).click(); const t0 = performance.now(); while (performance.now() - t0 < 15000) { await new Promise((k) => setTimeout(k, 30)); if (document.querySelector(`[data-testid=moves-page] [data-move="${CSS.escape(m)}"][data-ready]`)) return true; } return false; }, m); if (!ok) fault(`${w}: ${m} did not start`); } }
  } else if (page === 'course') {
    await p.waitForFunction(() => window.__course?.ready(), null, {timeout: 60000}); const spots = await p.locator('[aria-label="Go to a part of the course"] button').allTextContents();
    for (const s of spots) { n++; await p.locator('[aria-label="Go to a part of the course"] button').filter({hasText: new RegExp('^' + s + '$')}).click(); const r = await p.evaluate(async (s) => { const C = window.__course, i = C.input, seen = new Set(), yaw = i.yaw - Math.PI, words = new Set(); i.z = Math.cos(yaw); i.x = Math.sin(yaw); let low = 9, bad = 0, still = 0; void s;
        for (let k = 0; k < 24; k++) { const o = C.offer(); if (o) { words.add(o); i.action = true; i.hold = true; } if (k === 18) { i.x = i.z = 0; i.hold = false; } C.step(.25); const w = C.walk(); seen.add(w.state); if (![w.x, w.y, w.z].every(isFinite)) bad = 1; if (w.y < low) low = w.y; still += w.speed; await new Promise((q) => setTimeout(q, 0)); }
        i.x = i.z = 0; i.hold = false; C.step(.5); const f = C.feet(), w = C.walk(); return {words: [...words], seen: [...seen], low: +low.toFixed(2), bad, end: w.mode, sunk: w.mode === 'ground' ? +Math.min(f.sole[0] - f.ground[0], f.sole[1] - f.ground[1]).toFixed(2) : 0}; }, s);
      console.log('   ' + s.padEnd(18) + r.words.join(', ') + ' | ' + r.seen.join(' ')); if (r.bad) fault(s + ' loses the body'); if (r.low < -2.5) fault(s + ' falls through the ground: ' + r.low); if (r.sunk < -.12) fault(`${s}: a foot stands ${(-r.sunk * 100).toFixed(0)} cm under the ground`); }
  } else {
    for (const beast of ['dragon', 'eagle', 'pegasus', 'unicorn']) { n++; if (n > 1) await p.goto(base + '/avatar?fly&beast=' + beast); await p.waitForFunction(() => window.__sky?.ready(), null, {timeout: 60000});
      const r = await p.evaluate(async () => { const S = window.__sky, f = S.flight, k = S.keys; S.hold(true); const go = async (s, o) => { Object.assign(k, {x: 0, z: 0, up: false, down: false, fast: false, act: false}, o); for (let i = 0; i < s * 30; i++) { S.step(1 / 30); if (i % 30 === 0) await new Promise((q) => setTimeout(q, 0)); } }, from = f.y; await go(1, {}); const start = f.mode; await go(4, {up: true, z: -1}); const up = f.y, mode = f.mode; await go(3, {z: -1, fast: true, act: true}); const fast = f.v; await go(3, {x: 1, z: -1}); await go(3, {down: true}); const down = f.y; await go(1, {}); return {start, mode, from: +from.toFixed(1), up: +up.toFixed(1), fast: +fast.toFixed(1), down: +down.toFixed(1), ok: [f.x, f.y, f.z, f.v].every(isFinite)}; });
      console.log('   ' + beast.padEnd(9) + JSON.stringify(r)); if (r.mode !== 'air' || r.up < r.from + 2) fault(beast + ' does not take off'); if (!r.ok) fault(beast + ' is lost'); if (r.down >= r.up + 40) fault(beast + ' does not come down'); }
  }
  if (!n) fault('nothing was played');
  await p.screenshot({path: `${out}/${size}-${page}.jpg`, type: 'jpeg', quality: 80, timeout: 60000}).catch(() => {}); console.log(`${size} ${page}: ${n} played in ${((Date.now() - from) / 1000).toFixed(0)} s`); await c.close();
}
await b.close(); close(); console.log(faults.length ? faults.length + ' faults' : 'Every practice move plays.'); process.exit(faults.length ? 1 : 0);
