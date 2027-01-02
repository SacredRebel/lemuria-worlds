// One world, walked through the way a player does (every-world.sh runs it in film.mjs). env.DO: check | film | cost
const phone = !!env.THUMB, bad = [], seen = {}, need = (ok, what) => { if (!ok) { bad.push(what); say('NOT RIGHT', what); } return ok; };
const body = () => p.evaluate(() => window.__lemuriaBody ? {...window.__lemuriaBody} : null), go = () => p.evaluate(() => __mv.go()), hold = () => p.evaluate(() => __mv.hold());
const free = async (s) => { await go(); await W(s * 1000); await hold(); };
const show = (...a) => p.evaluate((a) => window.__lemuriaMenu.show(...a), a);
const hud = async () => { await show('hud'); await W(700); if (!phone) await p.evaluate(() => { const a = document.activeElement; a?.blur?.(); document.querySelector('[data-testid=masterwork-stage]')?.focus({preventScroll: true}); }); };
/** The page of the menu, the entry, and back: as a player does it. */
const way = async (id) => { await go(); await show('character', 'way'); const b = p.locator(`[data-pick="${id}"]`).first(); await b.waitFor({timeout: 120000}); await b.click({timeout: 120000}); await W(500); await hud(); for (let k = 0; k < 60 && (await body())?.way !== id; k++) await W(300); const b2 = await body(); need(b2?.way === id, 'the choice ' + id + ' does not count at once'); await W(id === 'made' ? 2500 : 1200); await hold(); };
const act = async (id) => { await go(); await show('character', 'moves'); const b = p.locator(`[data-pick="do-${id}"]`).first(); if (!await b.waitFor({timeout: 120000}).then(() => true, () => false)) { await hud(); await hold(); need(false, id + ' is not in the menu'); return false; } await b.click({timeout: 120000}); await W(400); await p.getByRole('button', {name: /Do it (here|on the land)/}).first().click({timeout: 120000}); for (let k = 0; k < 60 && (await body())?.doing !== id; k++) await W(200); const on = (await body())?.doing === id; need(on, id + ' does not begin'); await W(1500); await hold(); return on; };
const KEY = {w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0]}; let dir = 'w';
const press = async (how, on) => { if (!phone) { if (how === 'sprint') await key('Shift', on); await key(dir, on); return; } if (on) { const r = how === 'walk' ? 30 : 74; await push(KEY[dir][0] * r, KEY[dir][1] * r, how); } else await let_(how + ' ends'); };
const lit = async (on) => { const b = p.locator('[data-thumb=run],[data-thumb=sprint],[data-h=fast],.lsc-keys .run').first(); if (await b.count()) await b.dispatchEvent('pointerdown'), await b.dispatchEvent('pointerup'); const d = p.locator('.d-hand button:text-is("Run")').first(); if (await d.count()) await d.dispatchEvent('click'); /* the Dream has buttons of its own */ };
const jump = async () => { if (!phone) { await key(' ', true); await F(.1); await key(' ', false); } else { const b = p.locator('[data-thumb=jump],[data-h=jump],.lsc-keys button:text-is("Jump"),.d-hand button:text-is("Jump")').first(); await b.dispatchEvent('pointerdown'); await F(.1); await b.dispatchEvent('pointerup'); } };
/** A short tap: Living Earth takes a key held for a third of a second as crouching only while it is held, and a tenth of a second of film lasts longer than that here. */
const duck = async () => { await key('z', true); await key('z', false); await F(.1); };
const far = (a, b) => a && b ? Math.hypot(a.x - b.x, a.z - b.z) : 0;
/** The same thing towards one side after the other until it goes well: in a room, or before a wall, one side is always shut. f answers true, or what was wrong. */
const BACK = {w: 's', s: 'w', a: 'd', d: 'a'}, sides = async (f) => { let first; for (const k of [dir, BACK[dir], ...(/[ws]/.test(dir) ? ['a', 'd'] : ['w', 's'])]) { dir = k; const r = await f(); if (r === true) return true; first ??= r; } return need(false, first); };
/** Soles against the floor between two frames: in the ground, over it, sliding along it. */
const soles = (from) => p.evaluate((from) => { const R = __mv.rows, B = __mv.body; let who = -1, near = 9; const last = B.length - 1, b = B[last]; if (!b) return null; for (let k = 1; k < R[last].length; k++) { const g = R[last][k]; if (!g[12]) continue; const d = Math.hypot(g[6] - b[1], g[8] - b[3]); if (d < near) { near = d; who = k; } } if (who < 0 || near > 1.2) return null; let sink = 0, over = 0, run = 0, slid = 0, time = 0, went = 0; const low = (g) => Math.min(g[1], g[4]); const rest = []; for (let i = from; i <= last; i++) if (B[i]) rest.push(low(R[i][who]) - B[i][2]); /* on a step or a sill the body is between two floors */ const level = (i) => Math.abs(B[i][2] - (B[i - 12]?.[2] ?? B[i][2])) < .05 && Math.abs(B[i][2] - (B[i + 12]?.[2] ?? B[i][2])) < .05; rest.sort((a, b) => a - b); const sole = Math.max(.01, Math.min(.12, rest[Math.floor(rest.length * .3)] ?? .05)); for (let i = from + 1; i <= last; i++) { const g = R[i][who], q = R[i - 1][who], y = B[i]?.[2]; if (!B[i] || !B[i - 1]) continue; const h = low(g) - y; if (level(i)) sink = Math.max(sink, sole - h); run = h - sole > .14 ? run + 1 : 0; if (B[i][4] < 2) over = Math.max(over, run); const dt = (R[i][0] - R[i - 1][0]) / 1000, o = g[1] <= g[4] ? 0 : 3; if (B[i][4] > .4 && B[i][4] < 2.2 && g[o + 1] - y < sole + .025 && q[o + 1] - y < sole + .025) { slid += Math.hypot(g[o] - q[o], g[o + 2] - q[o + 2]); time += dt; } went += Math.hypot(B[i][1] - B[i - 1][1], B[i][3] - B[i - 1][3]); } return {sink: +sink.toFixed(3), over, slide: time > .2 ? +(slid / time).toFixed(2) : 0, went: +went.toFixed(1)}; }, from);
const rows = () => p.evaluate(() => __mv.body.length);

if (!await p.evaluate(() => !!(window.__lemuriaMenu ??= window.__twin?.menu?.menu))) { need(false, 'no menu'); return; }
await go(); await hud(); await W(1500);
// Lyra opens with a short film, and the first touch only ends it: without this the first steps would go into it
const film = () => p.evaluate(() => [...document.querySelectorAll('.lyra')].some((e) => e.lyra && e.lyra.S.mode !== 'foot'));
for (let k = 0; k < 20 && await film(); k++) { await p.locator('.lyra canvas').first().dispatchEvent('pointerdown', {clientX: 200, clientY: 200, bubbles: true}); await W(1000); }
need(!await film(), 'the opening film does not end'); await hold();
if (phone) { const at = await p.evaluate(() => { const r = document.querySelector('.lsc-stick')?.getBoundingClientRect(); return r && r.width ? [r.x + r.width / 2, r.y + r.height / 2] : null; }); if (at) [stick.x, stick.y] = at; } // a world with a stick of its own, in its own place
if (env.BEHIND) { await go(); await p.evaluate((n) => window.__lemuriaMenu.look(n), +env.BEHIND); await W(4000); await p.evaluate(() => __mv.scan()); await hold(); }

if (env.DO === 'cost') { // the same walk on two builds: what a frame costs the page, and how long it takes until the next
  const take = async (s) => { await p.evaluate(() => { __mv.cost = []; __mv.on = false; }); await p.evaluate((n) => __mv.step(n), Math.round(s * 30)); return p.evaluate(() => { const C = __mv.cost; __mv.cost = null; const a = C.map((c) => c[0]).sort((x, y) => x - y), g = C.slice(1).map((c, i) => c[1] - C[i][1]).sort((x, y) => x - y), m = (l) => +l[Math.floor(l.length / 2)].toFixed(2); return {page: m(a), frame: m(g)}; }); };
  await take(2); const still = await take(3); await key('w', true); const walk = await take(4); await key('w', false); say('COST', JSON.stringify({world: env.WORLD, build: env.BUILD, still, walk})); return;
}
if (env.DO === 'film') { // the same steps with the shared movement and with the world's own first walk; pair.py lays them side by side
  await way(env.WAY); await p.evaluate(() => __mv.scan()); const scene = async (title, f) => { const from = __n(); await f(); cut.push([title, from, __n()]); };
  await scene('Walk and stop', async () => { await press('walk', true); await F(2); await press('walk', false); await F(1); });
  await scene('Sprint and stop', async () => { await press('sprint', true); await F(1.6); await press('sprint', false); await F(1.1); });
  await scene('Jump', async () => { await jump(); await F(1.3); });
  await scene('Turn round', async () => { dir = 's'; await press('walk', true); await F(1.5); await press('walk', false); await F(.7); }); return;
}
// ---- the check
for (const id of (env.WAYS || 'normal,sad,made').split(',')) {
  await way(id); if (env.PUT) await p.evaluate(env.PUT); await p.evaluate(() => __mv.scan()); const b0 = await body(); need(b0.made === (id === 'made'), id + ': the wrong walker'); let from = 0;
  await sides(async () => { from = await rows(); const a = await body(); await press('walk', true); await F(1.4); const b = await body(); await press('walk', false); await F(.7); return far(a, b) < .5 ? id + ': walking goes nowhere' : b.speed > .3 && b.speed < (id === 'made' ? 5 : 3.5) || id + ': walks at ' + b.speed.toFixed(1); }); const still = await body(); need(still.speed < .1, id + ': does not stop'); const S = await soles(from); say('SOLES', id, JSON.stringify(S)); if (S) { need(S.sink < .09, id + ': sinks in by ' + S.sink); need(S.over < 20, id + ': floats for ' + S.over + ' frames'); if (id !== 'made') need(S.slide < .45, id + ': the standing foot slides ' + S.slide + ' m/s'); }
  await sides(async () => { const a = await body(); await press('sprint', true); await F(.9); const c = await body(); await press('sprint', false); await F(1); return c.speed > (phone ? 2 : 2.4) || far(a, c) > 1.6 || id + ': does not run, ' + c.speed.toFixed(1); });
  if (id !== 'made' || !env.NOJUMP) { const g = await body(); let top = -9; await jump(); for (let k = 0; k < 8; k++) { await F(.1); top = Math.max(top, (await body()).y); } await F(.8); const l = await body(); need(top > g.y + .12, id + ': does not jump, ' + (top - g.y).toFixed(2)); need(Math.abs(l.y - g.y) < .6, id + ': does not land'); }
  if (id !== 'made' && !phone) { const g = await body(); await duck(); await F(.4); await key(dir, true); await F(1); const q = await body(); await key(dir, false); need(q.speed < 1.35, id + ': does not crouch, ' + q.speed.toFixed(1)); await duck(); await F(.5); void g; }
  seen[id] = true;
}
for (const id of (env.ACTS || 'meditate,cartwheel').split(',')) { if (!await act(id)) continue; await F(id === 'meditate' ? 1.5 : .8); await press('walk', true); await F(.5); need((await body())?.doing === '', id + ' does not end with the first step'); await press('walk', false); await F(.8); }
await way('sad'); await go(); await p.reload({waitUntil: 'commit'}); let kept = null; for (let k = 0; k < 90 && !kept; k++) { await W(1000); kept = await p.evaluate(() => window.__lemuriaBody?.way ?? null).catch(() => null); if (k === 30) await click(/^(Begin|Skip|Continue|Enter)/, 500); }
if (!kept) kept = await p.evaluate(() => JSON.stringify({...localStorage}).includes('"way":"sad') || JSON.stringify({...localStorage}).includes('way\\":\\"sad') ? 'sad' : null); need(kept === 'sad', 'the choice is gone after a reload: ' + kept);
say(bad.length ? 'WORLD FAILED ' : 'WORLD OK ', env.WORLD, phone ? 'phone' : 'pc', bad.join(' | '));
