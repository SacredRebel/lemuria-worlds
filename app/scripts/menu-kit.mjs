// How a browser check uses the game: through the game menu, as a player does. The menu lives in a shadow root, which Playwright's
// locators reach by themselves; `window.__lemuriaMenu` is the menu itself (src/menu/menu.mjs).
export const WAIT = 120000;
/** The menu stands. */
export const ready = (p, ms = WAIT) => p.waitForFunction(() => window.__lemuriaMenu, null, {timeout: ms});
/** Where the menu is: 'hud' while walking, 'circle' at the start, or 'part/tab'. */
export const at = (p) => p.evaluate(() => { const m = window.__lemuriaMenu; return m.part + (m.tab ? '/' + m.tab : ''); });
export const show = (p, part, tab, id) => p.evaluate(([a, b, c]) => window.__lemuriaMenu.show(a, b ?? undefined, c ?? undefined), [part, tab, id]);
/** A player whose doors all stand open, as after the keepers' tasks: for checks that travel. How doors open is checked in the city. */
export const DOORS_OPEN = JSON.stringify({v: 1, open: Object.fromEntries(['living-earth', 'black-mountain', 'residences', 'skysea', 'lyra', 'future-earth', 'seven-worlds', 'masterworks', 'sacred', 'infinite-dream'].map((id) => [id, '2026-12-28T00:00:00.000Z'])), part: {}});
export const openDoors = (context) => context.addInitScript((v) => { try { localStorage.getItem('lemuria-doors-v1') ?? localStorage.setItem('lemuria-doors-v1', v); } catch { /* a page without storage */ } }, DOORS_OPEN);
/** Back in the world, walking: no menu over it and no portal opening. */
export const walking = (p, ms = 60000) => p.waitForFunction(() => window.__lemuriaMenu?.part === 'hud' && !window.__lemuriaMenu.over, null, {timeout: ms});
export const walk = async (p) => { await show(p, 'hud'); await walking(p); };
/** The rows of the list that is open: id, name and the small line. */
export const rows = (p) => p.evaluate(() => [...window.__lemuriaMenu.root.querySelectorAll('main [data-pick]')].map((b) => ({id: b.dataset.pick, name: (b.querySelector('b') ?? b).textContent.trim(), text: b.textContent.replace(/\s+/g, ' ').trim()})));
export const pick = (p, id) => p.evaluate((id) => window.__lemuriaMenu.pick(id), id);
/** What stands in the reading panel: the menu's own words and the game's page inside it. */
export const reading = (p) => p.evaluate(() => [window.__lemuriaMenu.root.querySelector('#detail')?.innerText ?? '', ...[...document.querySelectorAll('.nm-read')].filter((e) => e.getClientRects().length).map((e) => e.innerText)].join(' ').replace(/\s+/g, ' ').trim());
/** The game's own page inside the reading panel. */
export const page = (p) => p.locator('.nm-read:visible');
/** Opens a row and waits until its own page stands in the reading panel. */
export const open = async (p, part, tab, id) => { await show(p, part, tab, id); await page(p).first().waitFor({timeout: 30000}); return page(p).first(); };
/** A button of the menu by its words: in the list, the reading panel or the line at the bottom. */
export const button = (p, name) => p.locator('.nm-menu main .btn, .nm-menu #detail .btn, .nm-menu #foot button').filter({hasText: name}).first();
/** Presses it as a click does, wherever the slow test machine has got to with its pictures. */
/** Found and pressed in one go: the menu may draw itself anew in between, and a click on a button that is gone reaches nobody. */
export const press = (p, name) => p.waitForFunction(([words, flags]) => {
  const fits = (t) => flags === null ? t.toLowerCase().includes(words.toLowerCase()) : new RegExp(words, flags).test(t);
  const b = [...(window.__lemuriaMenu?.root.querySelectorAll('main .btn, #detail .btn, #foot button') ?? [])].find((e) => fits(e.textContent.replace(/\s+/g, ' ').trim()));
  if (!b) return false; b.click(); return true;
}, name instanceof RegExp ? [name.source, name.flags] : [String(name), null], {timeout: 30000, polling: 100});
/** The one button of the hand (E, or a tap): what it offers now, '' when nothing is in reach. */
export const offer = (p) => p.evaluate(() => { const b = window.__lemuriaMenu.root.querySelector('.prompt'); return !b || b.hidden ? '' : b.textContent.trim(); });
export const offered = (p, words, ms = 30000) => p.waitForFunction(([s, f]) => { const b = window.__lemuriaMenu?.root.querySelector('.prompt'); return b && !b.hidden && new RegExp(s, f).test(b.textContent); }, words instanceof RegExp ? [words.source, words.flags] : [words, ''], {timeout: ms});
export const use = (p) => p.evaluate(() => window.__lemuriaMenu.root.querySelector('.prompt').click());
/** The step of the story or the mission at the top left. */
export const goal = (p) => p.evaluate(() => { const g = window.__lemuriaMenu.root.querySelector('.goal'); return !g || g.hidden ? '' : g.textContent.replace(/\s+/g, ' ').trim(); });
/** The smaller buttons above the hand's own: "Guide me there", "Save picture", "Call the stag". */
export const extra = (p, name) => p.locator('.nm-menu .extra button').filter({hasText: name}).first();
/** Presses one of them, found and pressed in one go, for the same reason as `press`. */
export const pressExtra = (p, name, ms = 30000) => p.waitForFunction((t) => { const b = [...(window.__lemuriaMenu?.root.querySelectorAll('.extra button') ?? [])].find((e) => e.textContent.includes(t)); if (!b) return false; b.click(); return true; }, name, {timeout: ms, polling: 100});
/** Chooses one of the camera's views by its place in the row, 0 is behind the character. */
export const view = (p, i) => p.evaluate((i) => window.__lemuriaMenu.root.querySelectorAll('.views [data-look]')[i + 1].click(), i);
/** The start: the first of the three signs. */
export const begin = async (p) => { await p.waitForFunction(() => window.__lemuriaMenu?.part === 'circle', null, {timeout: WAIT}); await p.evaluate(() => window.__lemuriaMenu.root.querySelector('main button').click()); };
