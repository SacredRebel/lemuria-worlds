// World Portal HUD: layers 2–7 over the live world (layer 1 is the canvas underneath).
// Every control either works or says plainly why it is unavailable. Verified progress, missions and
// events come only from Playground; with nothing published or connected the HUD says so.
import {useEffect, useMemo, useRef, useState, type ReactNode} from 'react';
import {Link} from 'react-router-dom';
import {Bell, BookOpen, Camera, Compass, Glasses, Hammer, Hand, Mic, MicOff, Minus, Plus, RotateCcw, RotateCw, Search, Sparkles, Users, X, Globe, CalendarDays, Map as MapIcon, Target, LogOut, Menu} from 'lucide-react';
import type {PilotClip} from '../../avatar-pack/avatar-pilot.mjs';
import type {Portal} from '../../worlds/future-earth/global-world';
import {sevenWorlds} from '../../worlds/seven-worlds/seven-worlds';
import type {CameraCommand} from '../../worlds/seven-worlds/RegionLandscape';
import type {VerifiedProgress} from '../../shared/hooks/useVerifiedProgress';
import {rankFor, nextRank} from '../../shared/ranks';
import {missionUrl} from '../../plugs/missions';
import titles from '../mission-titles.v3.json';
import {nextPracticeGoal, directionTo} from '../game-start';
import type {Campaign} from '../sanctuary-campaign';
import {bearing, searchHud, unreadCount, type HudMode, type Notice, type Point, type SearchItem} from './hud-model';
import {VirtualJoystick} from './VirtualJoystick';

export type HudPanel = 'search' | 'notices' | 'events' | 'xr' | 'explore' | 'profile' | 'gestures' | 'menu';
type Drawer = 'none' | 'controls' | 'social';
const missionTitle = (id: string) => titles.missions.find(m => m.id === id)?.title ?? id;
export const experiences: readonly [to: string, label: string, detail: string, Icon: typeof Sparkles][] = [
  ['/avatar', 'Higher Self', 'Identity · appearance', Sparkles],
  ['/worlds/future-earth', 'Future Earth', 'Land · communities', Globe],
  ['/activities', 'Academy', 'Learning activities', BookOpen],
  ['/builder', 'Create & Build', 'Worlds · projects', Hammer],
];

export type PortalHudProps = {
  worldName: string;
  hud: HudMode; onHud: (mode: HudMode) => void; onExit: () => void;
  drawer: Drawer; onDrawer: (drawer: Drawer) => void; onSocial: (view: 'chat' | 'people' | 'portals') => void;
  name: string; portrait: string | null; progress: VerifiedProgress | null; signedIn: boolean; humanModel: boolean;
  position: Point; portals: Portal[]; destination: Portal | null; onDestination: (p: Portal | null) => void; autoWalking: boolean; onWalkTo: (p: Portal) => void; onStopWalk: () => void;
  interactLabel: string | null; onInteract: () => void;
  suspended: string | null; onMove: (x: number, z: number, magnitude: number) => void; onStep: (x: number, z: number) => void; onRelease: () => void;
  follow: boolean; onFollow: () => void; onCamera: (kind: CameraCommand['kind']) => void;
  gestures: PilotClip[]; gesture: PilotClip; onGesture: (g: PilotClip) => void;
  peers: number; sessionStatus: string; voice: {available: boolean; status: string};
  campaign: Campaign; notices: Notice[]; onReadNotices: () => void;
  economy: boolean; onEconomy: () => void;
  playgroundOrigin: string | null; onMenuChange: (open: boolean) => void; panelRequest?: {panel: HudPanel; n: number};
};

function Chip({children, className = ''}: {children: ReactNode; className?: string}) {
  return <span className={'rounded-full bg-black/60 px-2.5 py-1 text-[11px] text-white ' + className}>{children}</span>;
}
const glass = 'border border-[#c6ad71]/50 bg-[#102d28]/88 text-[#f7f0df] shadow-lg backdrop-blur-sm';
const pill = 'inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#e3c689] disabled:cursor-not-allowed disabled:opacity-45';

export function PortalHUD(props: PortalHudProps) {
  const {hud, position, portals, destination} = props;
  const [panel, setPanelState] = useState<HudPanel | null>(null), [query, setQuery] = useState('');
  const searchInput = useRef<HTMLInputElement>(null);
  const setPanel = (next: HudPanel | null) => { setPanelState(next); if (next === 'notices') props.onReadNotices(); };
  useEffect(() => { props.onMenuChange(panel !== null); }, [panel]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (props.panelRequest) setPanel(props.panelRequest.panel); }, [props.panelRequest]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (hud !== 'full') setPanelState(null); }, [hud]);
  useEffect(() => { const el = searchInput.current; if (panel === 'search' && el && el.offsetParent !== null) el.focus(); }, [panel]);
  useEffect(() => {
    if (!panel) return;
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); setPanel(null); } };
    window.addEventListener('keydown', close, true);
    return () => window.removeEventListener('keydown', close, true);
  }, [panel]); // eslint-disable-line react-hooks/exhaustive-deps

  const goal = nextPracticeGoal(props.campaign);
  const goalTarget = 'target' in goal && goal.target ? goal.target : 'portalId' in goal ? portals.find(p => p.id === goal.portalId) : undefined;
  const verified = props.progress;
  const rank = verified ? rankFor(verified.verifiedXp) : null, next = verified ? nextRank(verified.verifiedXp) : null;
  const skills = verified ? Object.entries(verified.skills).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 4) : [];
  const missionIds = [...new Set((destination ? [destination] : portals).flatMap(p => p.missionIds))];
  const missions = missionIds.map(id => ({id, title: missionTitle(id), url: missionUrl(id)}));
  const unread = unreadCount(props.notices);

  const searchItems = useMemo(() => [
    ...portals.map(p => ({id: 'd:' + p.id, label: p.title, kind: 'destination' as const, keywords: p.category + ' ' + p.description + ' portal'})),
    {id: 'w:sanctuary', label: 'Full-scale Sanctuary', kind: 'world' as const, keywords: 'village districts ar vr headset'},
    ...sevenWorlds.map(w => ({id: 'w:' + w.id, label: w.title, kind: 'world' as const, keywords: w.category + ' seven worlds'})),
    ...experiences.map(([to, label, detail]) => ({id: 'x:' + to, label, kind: 'experience' as const, keywords: detail})),
    ...([['meet', 'Meet travelers', 'people community'], ['chat', 'World chat', 'message'], ['events', 'Events', 'calendar'], ['xr', 'AR / VR', 'headset immersive'], ['controls', 'Exploration controls', 'garden tools activities'], ['notices', 'Notifications', 'alerts']] as const).map(([id, label, keywords]) => ({id: 'p:' + id, label, kind: 'panel' as const, keywords})),
  ] satisfies SearchItem[], [portals]);
  const results = searchHud(query, searchItems);
  function runResult(id: string) {
    const [kind, key] = [id.slice(0, 1), id.slice(2)];
    setQuery('');
    if (kind === 'd') { const p = portals.find(x => x.id === key); if (p) props.onDestination(p); setPanel(null); return; }
    if (kind === 'p') {
      if (key === 'meet') { setPanel(null); props.onSocial('people'); }
      else if (key === 'chat') { setPanel(null); props.onSocial('chat'); }
      else if (key === 'controls') { setPanel(null); props.onDrawer('controls'); }
      else setPanel(key as HudPanel);
    }
  }
  const worldHref = (id: string) => id === 'w:sanctuary' ? '/sanctuary?from=portal' : id.startsWith('w:') ? '/worlds?world=' + id.slice(2) + '&from=portal' : id.slice(2);

  const portraitImage = props.portrait ? <img src={props.portrait} alt={'Live portrait of ' + (props.name || 'your traveler')} className="h-full w-full object-cover"/> : <span className="grid h-full w-full place-items-center text-xl text-[#e3c689]" aria-label="Portrait loading">✧</span>;

  return <div className="world-hud-layers" data-panel={panel ?? undefined}>
    {/* LAYER 2 — global navigation */}
    <header className="world-hud-header world-hud-global flex items-center gap-2" aria-label="Lemuria global navigation">
      <Link to="/" className="shrink-0 font-semibold tracking-[0.22em] text-[#e3c689]" aria-label="Lemuria home">LEMURIA</Link>
      <div className="min-w-0 leading-tight max-sm:hidden"><p className="text-[10px] uppercase tracking-widest">World 001 · Portal</p><h2 className="truncate text-sm font-semibold">{props.worldName}</h2></div>
      <div className="relative ml-auto flex min-w-0 items-center gap-1">
        <label className="world-hud-search relative max-md:hidden">
          <span className="sr-only">Search Lemuria</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-70"/>
          <input aria-label="Search Lemuria" value={query} onFocus={() => setPanel('search')} onChange={e => { setQuery(e.target.value); setPanel('search'); }} placeholder="Search places, worlds, people…" className="h-10 w-64 rounded-full border border-white/25 bg-black/30 pl-9 pr-3 text-sm text-white placeholder:text-white/60 focus:outline focus:outline-2 focus:outline-[#e3c689]"/>
        </label>
        <button type="button" className={pill + ' md:hidden'} aria-label="Search Lemuria" aria-expanded={panel === 'search'} onClick={() => setPanel(panel === 'search' ? null : 'search')}><Search className="h-5 w-5"/></button>
        <button type="button" className={pill + ' relative'} aria-label={'Notifications' + (unread ? ', ' + unread + ' unread' : '')} aria-expanded={panel === 'notices'} onClick={() => setPanel(panel === 'notices' ? null : 'notices')}><Bell className="h-5 w-5"/>{unread > 0 && <span aria-hidden="true" className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-[#e3c689] px-1 text-[10px] font-bold text-[#102d28]">{unread}</span>}</button>
        <button type="button" className={pill + ' max-sm:hidden'} aria-label={'Community · ' + props.peers + ' travelers in view'} onClick={() => props.onSocial('people')}><Users className="h-5 w-5"/><span className="text-xs max-sm:hidden">{props.peers}</span></button>
        {props.playgroundOrigin ? <a href={props.playgroundOrigin} className={pill + ' border border-white/25 max-sm:hidden'}>Playground</a> : <button type="button" disabled className={pill + ' border border-white/25 max-sm:hidden'} title="Playground's address is not configured for this deployment">Playground · not configured</button>}
        <button type="button" className={pill + ' sm:hidden'} aria-label="Lemuria menu" aria-expanded={panel === 'menu'} onClick={() => setPanel(panel === 'menu' ? null : 'menu')}><Menu className="h-5 w-5"/></button>
        <button type="button" onClick={props.onExit} className={pill + ' bg-[#e3c689] font-semibold text-[#102d28]'}><LogOut className="h-4 w-4 max-sm:hidden"/>Exit world</button>
      </div>
    </header>

    {/* LAYER 3 — personal HUD */}
    <aside aria-label="Higher Self status" className={'world-hud-portrait world-hud-personal rounded-2xl p-2.5 ' + glass}>
      <button type="button" className="flex w-full items-center gap-2 text-left" aria-expanded={panel === 'profile'} onClick={() => setPanel(panel === 'profile' ? null : 'profile')} aria-label="Open Higher Self profile">
        <span className="h-14 w-14 shrink-0 overflow-hidden rounded-full border-2 border-[#e3c689] bg-[#244b41]">{portraitImage}</span>
        <span className="min-w-0"><span className="block text-[10px] uppercase tracking-wider text-[#c9dfd1]">Higher Self</span><strong className="block truncate">{props.name || 'Traveler'}</strong><span className="block text-xs text-[#c9dfd1]">{rank ?? (props.signedIn ? 'Verified progress not connected' : 'Solo preview')}</span></span>
      </button>
      <div className="world-hud-personal-detail mt-2 space-y-1.5 text-xs">
        <p className="flex items-center justify-between"><span>Evolution</span><span>{verified ? verified.verifiedXp + ' verified XP' : 'Earned on Playground'}</span></p>
        <div className="h-1.5 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-label="Verified evolution" aria-valuemin={0} aria-valuemax={next?.xp ?? 1} aria-valuenow={verified?.verifiedXp ?? 0}><span className="block h-full bg-[#e3c689]" style={{width: verified && next ? Math.min(100, verified.verifiedXp / next.xp * 100) + '%' : verified ? '100%' : '0%'}}/></div>
        <p className="text-[#c9dfd1]">{skills.length ? 'Skills · ' + skills.map(([s, v]) => s + ' ' + v).join(' · ') : 'Skills appear after verified missions.'}</p>
      </div>
    </aside>

    {/* LAYER 4 — world navigation, minimap, destinations */}
    <nav aria-label="World portal navigation" className={'world-hud-nav world-hud-worldnav flex items-center gap-1 rounded-full p-1 ' + glass}>
      <button type="button" aria-expanded={panel === 'explore'} onClick={() => setPanel(panel === 'explore' ? null : 'explore')} className={pill + ' bg-[#32695d] font-semibold'}><Compass className="h-4 w-4"/>Explore</button>
      <button type="button" onClick={() => props.onSocial('people')} className={pill + ' hover:bg-[#32695d]'}><Users className="h-4 w-4"/>Meet</button>
      <button type="button" aria-expanded={panel === 'events'} onClick={() => setPanel(panel === 'events' ? null : 'events')} className={pill + ' hover:bg-[#32695d]'}><CalendarDays className="h-4 w-4"/>Events</button>
      <button type="button" aria-expanded={panel === 'xr'} onClick={() => setPanel(panel === 'xr' ? null : 'xr')} className={pill + ' hover:bg-[#32695d]'}><Glasses className="h-4 w-4"/>AR / VR</button>
      <button type="button" aria-controls="world-hud-controls" aria-expanded={props.drawer === 'controls'} onClick={() => props.onDrawer(props.drawer === 'controls' ? 'none' : 'controls')} className={pill + ' hover:bg-[#32695d]'}>Explore &amp; controls</button>
    </nav>

    <section aria-label="Minimap" className={'world-hud-map rounded-full p-1.5 ' + glass}>
      <svg viewBox="0 0 100 100" className="world-hud-minimap h-full w-full" role="img" aria-label={'Minimap: you are at ' + position.x.toFixed(1) + ', ' + position.z.toFixed(1)}>
        <circle cx="50" cy="50" r="48" fill="#244b41" stroke="#74998a"/>
        <path d="M50 4V96M4 50H96" stroke="#74998a" strokeDasharray="2 4"/>
        <text x="50" y="12" textAnchor="middle" fontSize="8" fill="#e3c689">N</text>
        {destination && <line x1={50 + position.x * 4.8} y1={50 + position.z * 4.8} x2={50 + destination.x * 4.8} y2={50 + destination.z * 4.8} stroke="#e3c689" strokeWidth="1.4" strokeDasharray="3 2"/>}
        {portals.map(p => <circle key={p.id} cx={50 + p.x * 4.8} cy={50 + p.z * 4.8} r={destination?.id === p.id ? 5 : 3.6} fill={destination?.id === p.id ? '#f6e3a7' : '#d6be80'}/>)}
        <circle cx={50 + position.x * 4.8} cy={50 + position.z * 4.8} r="4.2" fill="#fff" stroke="#0f4338" strokeWidth="1.5"/>
      </svg>
      {portals.map(p => <button key={p.id} type="button" aria-label={'Set destination: ' + p.title} onClick={() => props.onDestination(destination?.id === p.id ? null : p)} className="world-hud-mapdot absolute h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full focus-visible:outline focus-visible:outline-2" style={{left: `${(50 + p.x * 4.8)}%`, top: `${(50 + p.z * 4.8)}%`}}/>)}
    </section>

    <div className="world-hud-session pointer-events-none flex flex-wrap gap-1"><Chip>{props.sessionStatus}</Chip>{props.suspended && <Chip className="bg-[#7a5b1c]/90" >{props.suspended}</Chip>}{props.autoWalking && <Chip>Walking to {destination?.title}</Chip>}</div>

    {/* LAYER 5 — activity */}
    <section aria-label="Today's focus" className={'world-hud-focus world-hud-activity rounded-2xl p-3 text-sm ' + glass}>
      <p className="flex items-center gap-1 text-[10px] uppercase tracking-widest text-[#c9dfd1]"><Target className="h-3 w-3"/>Today’s focus</p>
      <h3 className="mt-0.5 font-semibold">{goal.title}</h3>
      <p className="text-xs text-[#d9e7dd]">{goalTarget ? directionTo(position.x, position.z, goalTarget) + ' · ' : ''}{goal.progress}/{goal.total} · practice, not verified impact</p>
      <div className="world-hud-activity-detail mt-2 space-y-1 border-t border-white/15 pt-2 text-xs">
        <p className="font-semibold">Missions {destination ? 'for ' + destination.title : 'nearby'}</p>
        {missions.slice(0, 3).map(m => m.url ? <a key={m.id} href={m.url} className="block underline">{m.title}</a> : <p key={m.id} className="text-[#c9dfd1]">{m.title} · opens on Playground (not configured here)</p>)}
        {!missions.length && <p className="text-[#c9dfd1]">No missions are linked to this destination.</p>}
        <p className="font-semibold">Events</p><p className="text-[#c9dfd1]">No events published by Playground.</p>
      </div>
      <button type="button" className="mt-2 text-xs underline" aria-expanded={props.drawer === 'social'} onClick={() => props.onDrawer(props.drawer === 'social' ? 'none' : 'social')}>Missions &amp; community</button>
    </section>

    {destination && <section aria-label="Selected destination" className={'world-hud-route rounded-2xl p-3 text-sm ' + glass}>
      <div className="flex items-start justify-between gap-2"><div><p className="text-[10px] uppercase tracking-widest text-[#c9dfd1]">Destination</p><h3 className="font-semibold">{destination.title}</h3><p className="text-xs text-[#d9e7dd]">{(() => { const b = bearing(position, destination); return b.label === 'Here' ? 'You have arrived' : b.label + ' · ' + b.distance.toFixed(1) + ' local units'; })()}</p></div><button type="button" aria-label="Clear destination" className="grid h-9 w-9 place-items-center rounded-full hover:bg-white/10" onClick={() => props.onDestination(null)}><X className="h-4 w-4"/></button></div>
      <div className="mt-2 flex gap-2">{props.autoWalking ? <button type="button" className={pill + ' border border-white/30'} onClick={props.onStopWalk}>Stop walking</button> : <button type="button" disabled={!!props.suspended || bearing(position, destination).label === 'Here'} className={pill + ' bg-[#32695d]'} onClick={() => props.onWalkTo(destination)}>Walk there</button>}</div>
    </section>}

    {props.interactLabel && <p className="world-hud-prompt pointer-events-none" role="status"><span className="rounded-full bg-black/70 px-3 py-1.5 text-sm text-white">Press E or Interact · {props.interactLabel}</span></p>}

    {/* LAYER 6 — gameplay controls */}
    <div className="world-hud-movement">
      <VirtualJoystick disabled={!!props.suspended} onMove={props.onMove} onStep={props.onStep} onRelease={props.onRelease}/>
    </div>
    <div className="world-hud-actions" role="group" aria-label="Gameplay controls">
      <button type="button" disabled={!!props.suspended || !props.interactLabel} onClick={props.onInteract} className="world-hud-interact grid h-16 w-16 place-items-center rounded-full border-2 border-[#fff2c8] bg-[#e3c689] text-sm font-semibold text-[#153b35] shadow-lg disabled:opacity-45">Interact</button>
      <div className={'grid grid-cols-3 gap-1 rounded-2xl p-1 ' + glass}>
        <button type="button" aria-label="Rotate camera left" onClick={() => props.onCamera('left')} className={pill + ' justify-center px-0'}><RotateCcw className="h-4 w-4"/></button>
        <button type="button" aria-pressed={props.follow} onClick={props.onFollow} className={pill + ' justify-center px-1 text-xs'} aria-label={props.follow ? 'Camera following traveler' : 'Camera free'}><Camera className="h-4 w-4"/></button>
        <button type="button" aria-label="Rotate camera right" onClick={() => props.onCamera('right')} className={pill + ' justify-center px-0'}><RotateCw className="h-4 w-4"/></button>
        <button type="button" aria-label="Zoom camera in" onClick={() => props.onCamera('in')} className={pill + ' justify-center px-0'}><Plus className="h-4 w-4"/></button>
        <button type="button" aria-label="Reset camera" onClick={() => props.onCamera('reset')} className={pill + ' justify-center px-0 text-[10px]'}>Reset</button>
        <button type="button" aria-label="Zoom camera out" onClick={() => props.onCamera('out')} className={pill + ' justify-center px-0'}><Minus className="h-4 w-4"/></button>
      </div>
      <div className="flex gap-1">
        <button type="button" disabled={!props.gestures.length} aria-expanded={panel === 'gestures'} onClick={() => setPanel(panel === 'gestures' ? null : 'gestures')} className={pill + ' ' + glass} aria-label={props.gestures.length ? 'Gestures' : 'Gestures unavailable: choose a human character'} title={props.gestures.length ? 'Choose a gesture' : 'Gestures need a human character'}><Hand className="h-4 w-4"/><span className="text-xs">{props.gestures.length ? 'Gestures' : 'Gestures · human only'}</span></button>
        <button type="button" onClick={() => props.onSocial('people')} className={pill + ' ' + glass} aria-label="People"><Users className="h-4 w-4"/></button>
        <button type="button" disabled={!props.voice.available} onClick={() => props.onSocial('people')} className={pill + ' ' + glass} aria-label={props.voice.available ? 'Voice: ' + props.voice.status : 'Voice unavailable: join a social room with a nearby traveler'}>{props.voice.available ? <Mic className="h-4 w-4"/> : <MicOff className="h-4 w-4"/>}<span className="text-xs">{props.voice.available ? 'Voice' : 'Voice off'}</span></button>
      </div>
    </div>

    {/* LAYER 7 — experience navigation */}
    <nav aria-label="Lemuria experiences" className={'world-hud-experiences rounded-2xl p-1 ' + glass}>
      {experiences.map(([to, label, detail, Icon]) => <Link key={to} to={to} className="flex min-h-11 items-center gap-2 rounded-xl px-3 py-1.5 hover:bg-[#32695d] focus-visible:outline focus-visible:outline-2"><Icon className="h-4 w-4 shrink-0 text-[#e3c689]"/><span><strong className="block text-sm leading-tight">{label}</strong><span className="text-[10px] text-[#c9dfd1]">{detail}</span></span></Link>)}
    </nav>

    <div className="world-hud-mode flex gap-1">
      <button type="button" onClick={() => props.onHud(hud === 'full' ? 'minimal' : hud === 'minimal' ? 'cinematic' : 'full')} className={pill + ' border border-white/30 bg-[#102d28]/95 text-xs text-white'}>{hud === 'full' ? 'Minimal HUD' : hud === 'minimal' ? 'Cinematic mode' : 'Show interface'}</button>
      <button type="button" hidden={hud === 'cinematic'} aria-pressed={props.economy} onClick={props.onEconomy} className={pill + ' border border-white/30 bg-[#102d28]/95 text-xs text-white'}>{props.economy ? 'Battery saver on' : 'Battery saver'}</button>
    </div>

    {/* HUD panels: the world keeps rendering; walking pauses while one is open. */}
    {panel && <section role="dialog" aria-modal="false" aria-label={({search: 'Search', notices: 'Notifications', events: 'Events', xr: 'AR and VR', explore: 'Explore destinations', profile: 'Higher Self profile', gestures: 'Gestures', menu: 'Lemuria menu'} as const)[panel]} className="world-hud-panel rounded-2xl border border-[#72998a] bg-background p-4 text-foreground shadow-2xl">
      <div className="mb-2 flex items-center justify-between gap-2"><h3 className="font-semibold">{({search: 'Search Lemuria', notices: 'Notifications', events: 'Events', xr: 'AR / VR', explore: 'Explore', profile: 'Higher Self', gestures: 'Gestures', menu: 'Lemuria'} as const)[panel]}</h3><button type="button" className="grid h-10 w-10 place-items-center rounded-full hover:bg-accent" aria-label="Close panel" onClick={() => setPanel(null)}><X className="h-4 w-4"/></button></div>
      {panel === 'search' && <div className="space-y-2">
        <input ref={searchInput} aria-label="Search query" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search places, worlds, experiences…" className="h-11 w-full rounded-lg border bg-background px-3 text-sm md:hidden"/>
        <ul aria-label="Search results" className="space-y-1">{results.map(r => <li key={r.id}>{r.kind === 'world' || r.kind === 'experience' ? <Link to={worldHref(r.id)} className="flex min-h-11 items-center justify-between rounded-lg border px-3 py-2 text-sm hover:bg-accent"><span>{r.label}</span><small className="text-muted-foreground">{r.kind === 'world' ? 'Travel' : 'Open'}</small></Link> : <button type="button" onClick={() => runResult(r.id)} className="flex min-h-11 w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-sm hover:bg-accent"><span>{r.label}</span><small className="text-muted-foreground">{r.kind === 'destination' ? 'Set destination' : 'Open'}</small></button>}</li>)}</ul>
        {query.trim() && !results.length && <p className="text-sm text-muted-foreground">Nothing in Lemuria matches “{query.slice(0, 40)}”.</p>}
        {!query.trim() && <p className="text-xs text-muted-foreground">Search destinations, the seven worlds, experiences and panels. People search opens in Meet.</p>}
      </div>}
      {panel === 'notices' && <div className="space-y-2">{props.notices.length ? <ul className="space-y-1">{props.notices.map(n => <li key={n.id} className="rounded-lg border px-3 py-2 text-sm">{n.text}<small className="block text-muted-foreground">{new Date(n.at).toLocaleTimeString()}</small></li>)}</ul> : <p className="text-sm text-muted-foreground">Nothing yet. Discoveries, restored plots and finished activities from this visit appear here.</p>}<p className="text-xs text-muted-foreground">This visit only. Playground account notifications are not connected to Lemuria Worlds.</p></div>}
      {panel === 'events' && <div className="space-y-2 text-sm"><p>No events are published for Lemuria.</p><p className="text-xs text-muted-foreground">Events come only from Playground’s database. None is shown, invented or counted until one is published there.</p>{props.playgroundOrigin && <a className="underline" href={props.playgroundOrigin}>Open Playground</a>}</div>}
      {panel === 'xr' && <div className="space-y-2 text-sm"><p>Headset and phone AR use your device’s WebXR support. This courtyard offers an immersive preview; the full-scale Sanctuary adds surface placement, teleport and tracking reset.</p><button type="button" className="flex min-h-11 w-full items-center rounded-lg border px-3 text-left hover:bg-accent" onClick={() => { setPanel(null); props.onDrawer('controls'); requestAnimationFrame(() => document.getElementById('world-hud-xr')?.scrollIntoView({block: 'nearest'})); }}>Open AR / VR controls for this world</button><Link to="/sanctuary?from=portal" className="flex min-h-11 items-center rounded-lg border px-3 hover:bg-accent">Full-scale Sanctuary · AR placement</Link><p className="text-xs text-muted-foreground">Unsupported devices show the reason in the controls; nothing is reported as working without a session.</p></div>}
      {panel === 'explore' && <div className="space-y-3 text-sm">
        <div><h4 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">In this courtyard</h4><ul className="mt-1 space-y-1">{portals.map(p => { const b = bearing(position, p); return <li key={p.id}><button type="button" aria-pressed={destination?.id === p.id} onClick={() => { props.onDestination(p); setPanel(null); }} className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left hover:bg-accent"><span><strong className="block">{p.title}</strong><small className="text-muted-foreground">{p.description}</small></span><small className="shrink-0 text-muted-foreground">{b.label === 'Here' ? 'Here' : b.label + ' · ' + b.distance.toFixed(1)}</small></button></li>; })}</ul></div>
        <div><h4 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Travel</h4><ul className="mt-1 grid gap-1 sm:grid-cols-2"><li><Link to="/sanctuary?from=portal" className="flex min-h-11 items-center gap-2 rounded-lg border px-3 py-2 hover:bg-accent"><MapIcon className="h-4 w-4"/>Full-scale Sanctuary &amp; village</Link></li>{sevenWorlds.map(w => <li key={w.id}><Link to={'/worlds?world=' + w.id + '&from=portal'} className="flex min-h-11 items-center gap-2 rounded-lg border px-3 py-2 hover:bg-accent"><Globe className="h-4 w-4"/>{w.title}</Link></li>)}</ul><p className="mt-1 text-xs text-muted-foreground">Your place here is saved on this device. “Return to World Portal” brings you back to it.</p></div>
      </div>}
      {panel === 'profile' && <div className="space-y-2 text-sm"><div className="flex items-center gap-3"><span className="h-20 w-20 overflow-hidden rounded-full border-2 border-[#e3c689] bg-[#244b41]">{portraitImage}</span><div><strong className="block text-base">{props.name || 'Traveler'}</strong><span className="text-xs text-muted-foreground">{props.humanModel ? 'Human character' : 'Lightweight character'}</span></div></div><p>{verified ? `${verified.verifiedXp} verified XP · ${rank}${next ? ' · next: ' + next.rank : ''}` : props.signedIn ? 'Verified progress is not connected to Lemuria Worlds yet.' : 'Sign in with Playground to link verified progress when it is available.'}</p><p className="text-xs text-muted-foreground">Practice in this world never adds verified XP.</p><Link to="/avatar" className="flex min-h-11 items-center rounded-lg border px-3 hover:bg-accent">Edit Higher Self</Link></div>}
      {panel === 'gestures' && <div className="grid grid-cols-2 gap-2">{props.gestures.map(g => <button key={g} type="button" aria-pressed={props.gesture === g} onClick={() => { props.onGesture(g); setPanel(null); }} className="min-h-11 rounded-lg border px-3 text-sm hover:bg-accent aria-pressed:bg-accent">{g}</button>)}<p className="col-span-2 text-xs text-muted-foreground">Local animation only. Walking returns to movement.</p></div>}
      {panel === 'menu' && <div className="space-y-2 text-sm"><nav aria-label="Lemuria experiences menu" className="grid grid-cols-2 gap-2">{experiences.map(([to, label, detail]) => <Link key={to} to={to} className="rounded-lg border p-3 hover:bg-accent"><strong className="block">{label}</strong><small className="text-muted-foreground">{detail}</small></Link>)}</nav>{props.playgroundOrigin ? <a href={props.playgroundOrigin} className="flex min-h-11 items-center rounded-lg border px-3">Back to Playground</a> : <p className="text-xs text-muted-foreground">Playground’s address is not configured for this deployment.</p>}<button type="button" className="flex min-h-11 w-full items-center rounded-lg border px-3 text-left" onClick={() => setPanel('events')}>Events</button><button type="button" className="flex min-h-11 w-full items-center rounded-lg border px-3 text-left" onClick={() => setPanel('profile')}>Higher Self profile</button></div>}
    </section>}
  </div>;
}
