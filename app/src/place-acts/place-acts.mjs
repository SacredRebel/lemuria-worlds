// What one can do at the spot where one stands, and only there. A world names it in one list (Side.place in game/new-menu/side.tsx); this
// one bar shows it in every world, on the phone and on the computer, and nothing else has to be built for a new place. What fits at this
// very step stands first, a few buttons at most, the rest waits behind "More"; away from the spot it all goes again.
// Plain DOM without a framework, so that the map can use the very same file.
import { I } from '../menu/icons.mjs';

/** How many buttons stand open at most: beside two thumbs, and with a keyboard. */
export const MOST = {touch:3, keys:4};
/** Milliseconds: how long it stays after one has left, and how long something else has to fit before the buttons change their places. */
export const LINGER = 900, SETTLE = 450;
const SURE = 3500, MORE = 8000, LINE = 6500, SEEN = 'lemuria-places-seen-v1';
const path = d => `<path d="${d}"/>`;
/** What the menu's own icons lack, drawn the same way: 24 px, one line weight. */
export const ICONS = {...I, spade:path('M15 3l6 6M18 6l-7.5 7.5M8 11l5 5-3.6 3.6a3.5 3.5 0 01-5 0 3.5 3.5 0 010-5z'), rock:path('M4 18.5l-1-4 3.5-6L13 6l6 4 2 5.5-2.5 3zM6.5 8.5L12 12l9 3.5M12 12l-2 6.5'), undo:path('M9 5L4 10l5 5M4 10h10a5.5 5.5 0 010 11h-3'), restore:path('M4 12a8 8 0 108-8 8.6 8.6 0 00-6 2.6L4 9M4 4v5h5'), breath:path('M3 9h11a3 3 0 10-3-3M3 14h14a3 3 0 11-3 3M3 11.5h5'), dots:path('M5 12h.01M12 12h.01M19 12h.01')};

/** {front, rest}: what stands open, the one that fits best first and the others in the world's own order, and what waits behind "More". Of two that fit alike the one that stands there already stays. */
export function arrange(acts, most, before = []){
  const can = acts.map((a, i) => ({a, i})).filter(({a}) => !a.more && (a.fits ?? 1) > 0);
  const best = can.sort((p, q) => (q.a.fits ?? 1)-(p.a.fits ?? 1) || before.includes(q.a.id)-before.includes(p.a.id) || p.i-q.i).slice(0, most);
  const front = [...best.slice(0, 1), ...best.slice(1).sort((p, q) => p.i-q.i)].map(x => x.a);
  return {front, rest:acts.filter(a => !front.includes(a))};
}
const device = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };
/** What the bar knows, without a picture: where one stands, what is open, and what a button does. `at` is a clock in milliseconds. */
export function createSpot({most = () => MOST.touch, store = device()} = {}){
  let now = null, left = 0, ids = [], wish = '', since = 0, open = 0, armed = '', until = 0, line = 0;
  const greet = (p, at) => { line = 0; if (!p.line) return; let s = []; try { const v = JSON.parse(store?.getItem(SEEN) ?? '[]'); if (Array.isArray(v)) s = v; } catch { /* as if it were the first time */ } if (s.includes(p.id)) return; try { store?.setItem(SEEN, JSON.stringify([...s, p.id].slice(-200))); } catch { /* said again next time */ } line = at+LINE; };
  const fits = id => (now.acts.find(a => a.id === id)?.fits ?? 1) > 0 && now.acts.some(a => a.id === id);
  return {
    get place(){ return now; }, get leaving(){ return !!left; }, get open(){ return !!open; }, get armed(){ return armed; }, get line(){ return line ? now?.line ?? '' : ''; },
    /** The buttons as they stand, in the order of the keys; `more` is null where nothing waits. */
    list(){ if (!now) return {front:[], rest:[], more:false}; const front = ids.map(id => now.acts.find(a => a.id === id)).filter(Boolean), rest = now.acts.filter(a => !front.includes(a)); return {front, rest, more:rest.length > 0}; },
    away(){ now = null; left = 0; ids = []; wish = ''; open = 0; armed = ''; line = 0; },
    step(p, at, atOnce = false){
      if (!p?.acts.length){ if (!now) return; left ||= at || 1; if (at-left >= LINGER) this.away(); return; }
      const other = now?.id !== p.id; now = p; left = 0; if (other){ open = 0; armed = ''; ids = []; greet(p, at); }
      if (armed && at > until) armed = ''; if (open && at > open) open = 0; if (line && at > line) line = 0;
      const want = arrange(p.acts, most(), ids).front.map(a => a.id), key = want.join(); if (key === ids.join()){ wish = ''; return; }
      if (wish !== key){ wish = key; since = at; }
      if (!ids.length || atOnce || !fits(ids[0]) || at-since >= SETTLE) ids = want;
    },
    /** The button with this name was pressed; gives back what is to be done now, or null. `p` is where one stands at this moment. */
    press(id, at, p){
      if (id === '+'){ open = open ? 0 : at+MORE; return null; }
      const a = left ? null : p?.acts.find(x => x.id === id); if (!a) return null;
      if (a.sure && armed !== id){ armed = id; until = at+SURE; open = at+MORE; return null; }
      armed = ''; open = a.more ? at+MORE : 0; return a;
    },
    /** Number key 1 to 9: the buttons from left to right, More among them, then what stands open behind it. */
    key(n){ const {front, rest, more} = this.list(); return left ? null : [...front.map(a => a.id), ...(more ? ['+'] : []), ...(open ? rest.map(a => a.id) : [])][n-1] ?? null; }
  };
}
const coarse = () => globalThis.matchMedia?.('(pointer: coarse)').matches ?? false;
const typing = t => t instanceof HTMLElement && !!t.closest('input,select,textarea,[contenteditable]');

/**
 * `place()` says where one stands now: {id, name, line, acts:[{id, icon, word, fits, more, on, sure, run}], glow} or null. `hush()` is true while
 * nothing of it may show or hear a key: a menu, a talk, a dance. Returns {root, tick, stop}.
 */
export function createPlaceBar({host, place, hush = () => false, touch = coarse, store = device()}){
  const doc = host.ownerDocument, view = doc.defaultView, make = (tag, cls) => Object.assign(doc.createElement(tag), {className:cls}), root = make('div', 'place-bar'), line = make('p', 'place-line'), glow = make('div', 'place-glow'), fill = make('i', ''), row = make('div', 'place-row'), rest = make('div', 'place-more');
  root.setAttribute('role', 'toolbar'); line.setAttribute('role', 'status'); glow.setAttribute('role', 'meter'); glow.setAttribute('aria-label', 'Glow'); glow.setAttribute('aria-valuemin', '0'); glow.setAttribute('aria-valuemax', '100'); glow.append(fill); root.append(line, rest, glow, row); root.hidden = true; host.append(root);
  const spot = createSpot({most:() => touch() ? MOST.touch : MOST.keys, store}), clock = () => performance.now(); let drawn = '';
  const press = id => { if (hush()) return; const a = spot.press(id, clock(), place()); a?.run(); tick(!!a); };
  const button = (a, n, keys) => { const b = make('button', ''), sure = spot.armed === a.id; b.type = 'button'; b.dataset.act = a.id; b.setAttribute('aria-label', (sure ? 'Sure? ' : '')+(a.says ?? a.word)); if (a.on !== undefined) b.setAttribute('aria-pressed', String(!!a.on)); if (a.id === '+') b.setAttribute('aria-expanded', String(spot.open));
    b.innerHTML = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[a.icon] ?? ICONS.hand}</svg>`; const s = make('small', ''); s.textContent = sure ? 'Sure?' : a.word; b.append(s); if (keys && n < 10){ const k = make('kbd', ''); k.textContent = String(n); b.append(k); }
    b.addEventListener('click', () => { b.blur(); press(a.id); }); return b; };
  function tick(atOnce = false){
    if (hush()) spot.away(); else spot.step(place() ?? null, clock(), atOnce);
    const now = spot.place; if (!now){ root.hidden = true; root.removeAttribute('data-leaving'); drawn = ''; return; }
    root.hidden = false; root.toggleAttribute('data-leaving', spot.leaving); line.textContent = spot.line; line.hidden = !spot.line; glow.hidden = now.glow === undefined; if (now.glow !== undefined){ fill.style.width = now.glow+'%'; glow.setAttribute('aria-valuenow', String(now.glow)); }
    const keys = !touch(), l = spot.list(), sign = JSON.stringify([now.id, keys, spot.open, spot.armed, [...l.front, null, ...l.rest].map(a => a && [a.id, a.word, a.on])]); if (sign === drawn) return; drawn = sign;
    root.setAttribute('aria-label', now.name); row.replaceChildren(...[...l.front, ...(l.more ? [{id:'+', icon:'dots', word:spot.open ? 'Less' : 'More', says:spot.open ? 'Fewer' : 'More to do here'}] : [])].map((a, i) => button(a, i+1, keys)));
    rest.hidden = !spot.open || !l.more; rest.replaceChildren(...(rest.hidden ? [] : l.rest.map((a, i) => button(a, l.front.length+2+i, keys))));
  }
  const key = e => { const n = /^Digit([1-9])$/.exec(e.code); if (!n || e.repeat || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || hush() || typing(e.target)) return; const id = spot.key(+n[1]); if (id){ e.preventDefault(); press(id); } };
  view.addEventListener('keydown', key); const timer = view.setInterval(() => tick(), 200);
  return {root, tick, stop(){ view.clearInterval(timer); view.removeEventListener('keydown', key); root.remove(); }};
}
