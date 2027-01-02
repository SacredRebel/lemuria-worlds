// The Infinite Dream as a page of Lemuria Worlds. All of its work happens outside React.
// It lives in a shadow root of its own: no style of our pages reaches his letters, buttons, sliders and cards, and none of his
// reaches ours. The page is also what the one game menu knows of the dream (useWorldSide): his own pages are the menu here.
import {useContext, useEffect, useRef, useState} from 'react';
import {WorldRest} from '../../game/world-rest';
import {useWorldSide, type Side} from '../../game/new-menu/side';
import {ROBE_ACTS, robeWays} from '../../avatar-pack/robe-acts';
import {useStoop} from '../../game/stoop';
import {useLocation, useNavigate} from 'react-router-dom';
import {cameThrough, home, HOME} from '../../game/multiverse/worlds';
import {useVisit, type Visit} from '../../game/multiverse/useVisit';
import {DREAM_PASSPORT} from './passport';
import type {Dream} from './dream';
import type {Page} from './ui';
import styles from './infinite-dream.css?inline';
import letters from './fonts/marcellus-latin-400-normal.woff2?url';
/** The dream's night, gold and letters, for the strips and the way through a portal that the shared menu draws. */
const WEAR: Side['wear'] = {gold: '#ffd995', ink: '#fdf6ea', dim: '#cbc6e6', deep: '#0b0d26', glass: '#171a42', lift: '#434794', on: '#221a3a', serif: "Marcellus,'Cormorant Garamond',Optima,Palatino,serif", round: '22px'};
/** Where the shared menu's parts are in his pages. The page of neighbours in a shared world stays Lemuria's. */
const pageFor = (part: string, tab?: string): Page | null => part === 'worlds' ? 'worlds' : part === 'journey' ? (tab === 'people' ? null : 'book') : part === 'settings' ? (tab === 'account' ? null : tab === 'sound' ? 'sound' : tab === 'controls' ? 'controls' : 'settings') : part === 'map' || part === 'circle' ? 'map' : null;
let font: Promise<unknown> | null = null;
/** A font named inside a shadow root is not loaded by the browser: it belongs to the page. */
const loadLetters = () => font ??= typeof FontFace === 'undefined' ? Promise.resolve() : (() => { const f = new FontFace('Marcellus', `url(${letters})`, {display: 'swap'}); document.fonts.add(f); return f.load().catch(() => {}); })();
export default function InfiniteDream() {
  const visit = useVisit(DREAM_PASSPORT);
  return visit ? <DreamVisit key={visit.key} visit={visit}/> : <p role="status" className="p-6">Opening your account…</p>;
}
function DreamVisit({visit}: {visit: Visit}) {
  // Through the gate in Living Earth back to that gate; everyone else back to the Sanctuary.
  const {store, account} = visit, go = useNavigate(), gate = useRef(cameThrough(useLocation().state, 'infinite-dream')).current;
  const host = useRef<HTMLDivElement>(null), dream = useRef<Dream | null>(null), [failed, setFailed] = useState(false), [ready, setReady] = useState(false), resting = useContext(WorldRest), asleep = useRef(resting); asleep.current = resting;
  const desk = useWorldSide({name: 'The Infinite Dream', wear: WEAR, drawn: () => ready, hud: () => ({sheet: true}), busy: () => !!dream.current?.ui.panel.open,
    own: (part, tab) => { const page = pageFor(part, tab), d = dream.current; if (!page || !d) return false; desk?.menu.current?.show('hud'); d.ui.open(d.started || page !== 'map' ? page : 'settings'); return true; },
    escape: () => { dream.current?.ui.toggle(); return true; },
    ways: {made: 'The sway of its first version', only: robeWays(false), why: 'In the dream a robe down to the ground is all that shows: the ways that need arms or feet are left out here.'},
    acts: {only: ROBE_ACTS, why: 'Dances, yoga and training need arms and legs that the traveller of the dream does not show.', not: () => dream.current?.riding ? 'Get off the unicorn first' : null}}); useStoop();
  const ways = useRef(desk); ways.current = desk;
  useEffect(() => {
    let live = true; const main = host.current!, root = main.shadowRoot ?? main.attachShadow({mode: 'open'}), style = document.createElement('style'), box = document.createElement('div'); style.textContent = ':host{all:initial}' + styles; box.className = 'dream-host'; box.dataset.page = 'infinite-dream'; root.replaceChildren(style, box); void loadLetters();
    void import('./dream').then(({Dream}) => { if (!live) return; const d = dream.current = new Dream(box, {storage: store, account, onExit: () => { d.keep(); if (gate) go(HOME, {state: home('infinite-dream')}); else go('/sanctuary'); }, menu: {worlds: () => ways.current?.worlds() ?? [], enter: (id) => ways.current?.enter(id), character: (tab) => ways.current?.menu.current?.show('character', tab)}}); (main as HTMLElement & {dream?: Dream}).dream = d; if (asleep.current) d.rest(true); return d.boot().then(() => { if (live) setReady(true); }); }).catch((e) => { console.error(e); if (live) setFailed(true); });
    return () => { live = false; setReady(false); dream.current?.dispose(); dream.current = null; root.replaceChildren(); };
  }, [store, account, go, gate]);
  useEffect(() => dream.current?.rest(resting), [resting]);
  return <><main className="whole-screen" style={{position: 'fixed', inset: 0, zIndex: 40, display: 'block', background: '#0b0d22'}} ref={host} data-page="infinite-dream"/>{failed && <p role="alert" style={{position: 'fixed', inset: 0, zIndex: 41, padding: 24, color: '#fdf6ea', background: '#0b0d22'}}>This world could not open. It needs WebGL 2, which this browser or device does not offer.</p>}</>;
}
