// Founders Collection: the ten conceptual founding residences of the Black Mountain Ranch proposal.
// Discover the collection, read each identity, choose one, walk up to it, go in, explore it room by room
// (stairs included) and come back. Data: /worlds/residences/manifest.json and each GLB's interaction node.
import {goLand, useWay, useWorldSide, type Row} from '../../game/new-menu/side';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Link, Navigate, useParams, useSearchParams} from 'react-router-dom';
import {resolveResidence, residencePath, shortResidenceId} from './residence-links';
import {Intro,Nearby} from '../Collection';
import {ResidenceExplorer, type ExplorerCommand, type ExplorerStatus, type Eyes, type HouseHands} from './ResidenceExplorer';
import type {ResidenceInteraction, ResidenceRoom} from './residence-walk';
import {useExplorationMark, type ExplorationMark} from '../../game/journey-marks';
import {usePlaceDiscovery} from '../../game/usePlaceDiscovery';
import {doorways, roomInsight, waysOut, type Doorway} from '../../game/place-interactions';
import {fieldNoteTopics} from '../../game/game-start';
import {asMade} from '../../game/kit-walk';
import {STOOP_THUMB, stoop, stooping, useStoop} from '../../game/stoop';
import {useAsMade} from '../../avatar-pack/old-walker';
import {campaignActivities} from '../../game/sanctuary-campaign';
import {nothingComing} from '../../game/new-menu/loaded';

/** The field note a room's idea belongs to, and the journey lesson that unlocks it (game-start.ts). */
const fieldNote = (topic: string) => { const t = fieldNoteTopics.find(([id]) => id === topic); return t ? {title: t[1], lesson: campaignActivities.find((a) => a.id === t[2])?.title ?? ''} : null; };
/** A doorway as a walk destination for the explorer's existing guided walk (its standing place beyond the opening). */
const doorwayGoal = (w: Doorway): ResidenceRoom => ({name: w.label, use: 'doorway', level: w.level, rect: {x0: w.outside[0], x1: w.outside[0], z0: w.outside[2], z1: w.outside[2]}, spot: w.outside});

export type ResidenceSummary = {
  id: string; concept: string; name: string; lod: number; idea?: string; triangles: number; drawCalls: number; doors: number; rooms: number; stairs: number;
  materials?: {key: string; name: string; hex: string}[]; roomNames?: string[]; floors?: number; doorways?: number; stair?: string | null;
  footprint?: {width: number; depth: number; height: number};
  /** Village buildings: the Black Mountain twin's record this concept was sized from. */
  twin?: {type: string; ids: string[]; width: number; depth: number; height: number; storeys: number; phase: string; note: string};
};
export const CONCEPT_NOTE = 'Conceptual design study for the Black Mountain Ranch proposal. Not surveyed, engineered, georeferenced, acquired or entitled.';
const short = shortResidenceId;

/** What differs between building collections that share the card, the explorer and the walk (V34). */
export type CollectionConfig = {label: string; root: string; mark: ExplorationMark | null; cardTestId: (id: string) => string; returnLabel: string};
/** The newest view stands last, so the others keep their places. */
const EYES: Eyes[] = ['own', 'above', 'behind'];
const RESIDENCES: CollectionConfig = {label: 'Founders Collection', root: '/worlds/residences/', mark: {kind: 'residence'}, cardTestId: (id) => 'residence-card-' + short(id), returnLabel: 'Return to the collection'};
const PHASE: Record<string, string> = {phase1: 'Phase 1', phase2: 'Phase 2', phase3: 'Phase 3'};

function useCollection() {
  const [items, setItems] = useState<ResidenceSummary[] | null>(null), [failed, setFailed] = useState(false), [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    setFailed(false);
    fetch('/worlds/residences/manifest.json', attempt ? {cache: 'reload'} : undefined).then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((m: {assets: ResidenceSummary[]}) => { if (live) setItems(m.assets.filter((a) => a.lod === 0)); })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [attempt]);
  return {items, failed, retry: () => setAttempt((n) => n + 1)};
}

/** /worlds/residences/<residence> → the canonical query form, so either link shape works after refresh. */
export function ResidencePathLink() {
  const {residence = ''} = useParams();
  return <Navigate replace to={residencePath(residence.toLowerCase())}/>;
}

function Swatches({items, size = 'h-3'}: {items: ResidenceSummary['materials']; size?: string}) {
  return <div className="flex overflow-hidden rounded-full ring-1 ring-[#d8b36a]/40" aria-hidden>{(items ?? []).map((m) => <span key={m.key} className={size + ' flex-1'} style={{background: m.hex}}/>)}</div>;
}

export function Card({r, n, onOpen, cfg = RESIDENCES}: {r: ResidenceSummary; n: number; onOpen: () => void; cfg?: CollectionConfig}) {
  return <article className="group flex flex-col rounded-2xl border border-[#d8b36a]/30 bg-[#0d2f2a] p-4 text-[#f3ead6] shadow-[0_10px_30px_#0003] transition hover:border-[#d8b36a]/70">
    <div className="flex items-baseline justify-between"><span className="font-serif text-sm tracking-[0.25em] text-[#d8b36a]">{String(n).padStart(2, '0')}</span><span className="text-[12px] uppercase tracking-widest text-[#8fd6c8]">Concept</span></div>
    <h3 className="mt-2 font-serif text-xl leading-tight">{r.name}</h3>
    <p className="mt-2 flex-1 text-sm leading-relaxed text-[#d9d1bf]">{r.idea}</p>
    <div className="mt-3"><Swatches items={r.materials}/></div>
    <ul className="mt-3 flex flex-wrap gap-1.5 text-[12px] text-[#cfe9e2]" aria-label="Key facts">
      <li className="rounded-full bg-[#14463e] px-2 py-1">{r.roomNames?.length ?? r.rooms} {(r.roomNames?.length ?? r.rooms) === 1 ? 'space' : 'spaces'}</li>
      <li className="rounded-full bg-[#14463e] px-2 py-1">{r.floors === 2 ? 'Two levels' : 'One level'}</li>
      <li className="rounded-full bg-[#14463e] px-2 py-1">{r.doorways ?? r.doors} {(r.doorways ?? r.doors) === 1 ? 'doorway' : 'doorways'}</li>
      {r.twin && <li className="rounded-full bg-[#3a2f14] px-2 py-1 text-[#eacc88]">{PHASE[r.twin.phase] ?? r.twin.phase} · proposal</li>}
    </ul>
    <button type="button" data-testid={cfg.cardTestId(r.id)} onClick={onOpen} className="mt-4 min-h-11 rounded-xl bg-gradient-to-r from-[#d8b36a] to-[#eacc88] px-4 text-sm font-semibold text-[#0b2a25] outline-none focus-visible:ring-2 focus-visible:ring-[#3fd0c0]">Visit {r.name}</button>
  </article>;
}

export function Explorer({r, onReturn, cfg = RESIDENCES}: {r: ResidenceSummary; onReturn: () => void; cfg?: CollectionConfig}) {
  const [status, setStatus] = useState<ExplorerStatus>({level: 0, floor: 'ground', room: null, inside: false, guiding: null, note: ''});
  useExplorationMark(cfg.mark, status.inside);
  const [command, setCommand] = useState<ExplorerCommand | null>(null), [rooms, setRooms] = useState<ResidenceRoom[]>([]), [ix, setIx] = useState<ResidenceInteraction | null>(null);
  const thumbs = useRef<HouseHands>({run: false, jump: false});
  const send = (kind: ExplorerCommand['kind'], room?: ResidenceRoom) => setCommand((c) => ({id: (c?.id ?? 0) + 1, kind, room}));
  const onStatus = useCallback((s: ExplorerStatus) => setStatus(s), []);
  // Room discovery and the guided tour (game/place-interactions): practice progress kept on this device.
  const at = status.x === undefined || status.z === undefined ? undefined : {x: status.x, z: status.z};
  const place = usePlaceDiscovery(r.concept, r.name, status, rooms, at);
  const here = rooms.find((x) => x.name === status.room && x.level === status.level) ?? null, insight = roomInsight(here), note = insight ? fieldNote(insight.topic) : null;
  const ways = useMemo(() => (ix ? doorways(ix) : []), [ix]);
  const out = ix && status.inside ? waysOut(ix, {level: status.level, x: at?.x ?? 0, z: at?.z ?? 0})[0] ?? null : null;
  const left = place.summary.total - place.summary.found;
  // Rooms come from the GLB's own interaction node, so the buttons always match what can be walked.
  const btn = 'min-h-11 rounded-xl border px-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-[#3fd0c0]';
  // On a phone the viewer opens below the collection header, with its walk pad off the bottom of the screen:
  // bring the whole 3D view (and the pad on it) into view when a residence opens.
  const about = <aside className="space-y-4 rounded-2xl border border-[#d8b36a]/30 bg-[#0d2f2a] p-4 text-[#f3ead6]">
      <div><p className="text-[12px] uppercase tracking-widest text-[#8fd6c8]">{cfg.label} · concept</p><h2 className="font-serif text-2xl">{r.name}</h2><p className="mt-1 text-sm leading-relaxed text-[#d9d1bf]">{r.idea}</p></div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Arrive">
        <button type="button" className={btn + ' border-[#d8b36a]/60'} onClick={goLand(() => send('approach'))}>Approach</button>
        <button type="button" className={btn + ' border-[#d8b36a]/60'} onClick={goLand(() => send('enter'))}>Enter</button>
        <button type="button" className={btn + ' border-[#3fd0c0]/60'} onClick={goLand(() => send('exit'))}>Step outside</button>
        {status.guiding && <button type="button" className={btn + ' border-white/30'} onClick={() => send('stop')}>Stop</button>}
      </div>
      <div><h3 className="text-[12px] uppercase tracking-widest text-[#d8b36a]">Walk to</h3>
        <p data-testid="place-progress" aria-live="polite" className="mt-1 text-xs text-[#eacc88]">{place.line}</p>
        {place.next && <button type="button" data-testid="place-next-room" className={btn + ' mt-2 w-full border-[#eacc88]/60'} onClick={goLand(() => send('room', place.next!))}>Guided tour: next room, {place.next.name}</button>}
        <div className="mt-2 grid grid-cols-2 gap-2" role="group" aria-label="Rooms">{rooms.map((room) => <button key={room.name} type="button" aria-pressed={status.room === room.name} className={btn + ' text-left ' + (status.room === room.name ? 'border-[#3fd0c0] bg-[#14463e]' : 'border-white/15')} onClick={goLand(() => send('room', room))}>{room.name}<span className="block text-[12px] text-[#9fc9bf]">{room.level ? 'Upper level' : 'Ground level'}</span></button>)}</div>
        <p className="mt-2 text-xs text-[#b7c9c3]">Arrow keys or WASD to walk, Shift to run. On a phone, use the stick.{left > 1 ? ` The guided tour has ${left} rooms left.` : ''}</p>
      </div>
      {insight && <section aria-label="About this room" aria-live="polite" data-testid="room-insight" className="rounded-xl border border-[#3fd0c0]/40 bg-[#0b2a25] p-3">
        <p className="text-[12px] uppercase tracking-widest text-[#8fd6c8]">{here!.name} · design idea</p>
        <h3 className="font-serif text-lg leading-tight">{insight.theme}</h3>
        <p className="mt-1 text-sm leading-relaxed text-[#d9d1bf]">{insight.text}</p>
        {note && <p className="mt-2 text-xs text-[#eacc88]">Field note: {note.title}. Unlocked in your journey by the “{note.lesson}” lesson in the Sanctuary.</p>}
        <p className="mt-1 text-[12px] text-[#9fc9bf]">A general design idea behind this concept, not a measured result.</p>
      </section>}
      {ways.length > 0 && <div><h3 className="text-[12px] uppercase tracking-widest text-[#d8b36a]">Ways in and out</h3>
        {out && <button type="button" data-testid="place-way-out" className={btn + ' mt-2 w-full border-[#3fd0c0]/60'} onClick={goLand(() => send('room', doorwayGoal(out)))}>Nearest way out: {out.label}</button>}
        <ul className="mt-2 space-y-1 text-xs text-[#cfe9e2]" data-testid="place-doorways">{ways.map((w) => <li key={w.name} className="flex items-center justify-between gap-2"><span>{w.label}{w.level ? ' · upper level' : ''}</span><span className="shrink-0 text-[#9fc9bf]">{w.moves ? 'door' : 'open threshold'}</span></li>)}</ul>
      </div>}
      <div><h3 className="text-[12px] uppercase tracking-widest text-[#d8b36a]">Materials</h3>
        <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm">{(r.materials ?? []).map((m) => <li key={m.key} className="flex items-center gap-2"><span className="h-3.5 w-3.5 shrink-0 rounded-full ring-1 ring-white/30" style={{background: m.hex}} aria-hidden/>{m.name}</li>)}</ul>
      </div>
      <dl className="grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-xl bg-[#14463e] p-2"><dt className="text-[12px] text-[#9fc9bf]">Footprint</dt><dd>{r.footprint ? `${r.footprint.width} × ${r.footprint.depth} m` : '—'}</dd></div>
        <div className="rounded-xl bg-[#14463e] p-2"><dt className="text-[12px] text-[#9fc9bf]">Levels</dt><dd>{r.floors ?? 1}{r.stair ? ' · stair ' + r.stair : ''}</dd></div>
        <div className="rounded-xl bg-[#14463e] p-2"><dt className="text-[12px] text-[#9fc9bf]">Doorways</dt><dd>{r.doorways ?? r.doors}</dd></div>
        <div className="rounded-xl bg-[#14463e] p-2"><dt className="text-[12px] text-[#9fc9bf]">Detail</dt><dd>{r.triangles.toLocaleString()} triangles</dd></div>
      </dl>
      {r.twin && <p className="rounded-xl border border-[#eacc88]/40 p-2 text-xs leading-relaxed text-[#eacc88]" data-testid="building-twin">Sized from the Black Mountain twin's massing ({r.twin.width} × {r.twin.depth} m, {r.twin.storeys === 2 ? 'two storeys' : 'one storey'}, {PHASE[r.twin.phase] ?? r.twin.phase}{r.twin.ids.length > 1 ? `, ${r.twin.ids.length} placements` : ''}). {r.twin.note}.</p>}
      <p className="text-xs leading-relaxed text-[#b7c9c3]">{CONCEPT_NOTE}</p>
      <button type="button" data-testid="residence-return" className={btn + ' w-full border-[#d8b36a] bg-[#d8b36a]/10'} onClick={onReturn}>{cfg.returnLabel}</button>
    </aside>;
  // The house fills the screen; its rooms, its notes and the way back are rows of the menu.
  const way = useWay(), [params] = useSearchParams(), fromSanctuary = params.get('from') === 'sanctuary', home = () => way('/sanctuary?resume=village');
  const walk = (room: ResidenceRoom) => goLand(() => send('room', room));
  const [eyes, setEyes] = useState<Eyes>('own'); useStoop(); useAsMade();// the buttons go with the walk that was chosen
  useWorldSide({name: r.name, drawn: nothingComing, views: [{icon: 'eye', name: 'Your own eyes'}, {icon: 'layers', name: 'From above'}, {icon: 'character', name: 'Behind'}], view: () => EYES.indexOf(eyes), setView: (i) => setEyes(EYES[i] ?? 'own'), ways: {made: 'The steps of its first version'}, acts: {start: () => send('stop')},
    hud: () => ({goal: status.guiding ? {icon: 'foot', name: status.guiding, line: 'The guide walks you there'} : status.room ? {icon: 'home', name: status.room, line: (status.inside ? 'Inside' : 'Outside') + ' · ' + status.floor} : place.next ? {icon: 'journey', name: r.name, line: 'Walk up to the door, or follow the tour'} : {icon: 'home', name: r.name, line: 'Every room is found'},
      act: status.inside && !place.next && out ? {icon: 'out', name: 'Nearest way out', run: () => send('room', doorwayGoal(out))} : place.next && !status.guiding ? {icon: 'foot', name: (status.inside ? 'Next room: ' : 'Go in: ') + place.next.name, run: () => send('room', place.next!)} : null,
      extra: status.guiding ? [{icon: 'out', name: 'Stop here', run: () => send('stop')}] : [], hands: {run: {on: thumbs.current.run}, crouch: {on: stooping()}}}),
    ...(asMade() ? {} : {rimRuns: true, thumbs: [{id: 'jump', icon: 'jump', name: 'Jump'}, {id: 'run', icon: 'run', name: 'Run'}, STOOP_THUMB], thumb: (id: string, down: boolean) => { if (!down) return; if (id === 'jump') thumbs.current.jump = true; else if (id === 'run') thumbs.current.run = !thumbs.current.run; else stoop(); }}),
    rows: {
      'map/places': [...rooms.map((room, i): Row => ({id: 'room-' + i, icon: status.room === room.name && status.level === room.level ? 'check' : 'home', name: room.name, line: room.level ? 'Upper level' : 'Ground level', group: r.name, text: roomInsight(room)?.text ?? 'A room of this concept.', acts: [{icon: 'foot', gold: true, name: 'Walk me there', run: walk(room)}], main: {name: 'Walk me there', run: walk(room)}}))],
      'map/travel': [{id: 'approach', icon: 'foot', name: 'To the entry', line: 'The way up to the house', text: 'The guide walks you to the entry.', acts: [{icon: 'foot', gold: true, name: 'Go there', run: goLand(() => send('approach'))}], main: {name: 'Go there', run: goLand(() => send('approach'))}},
        {id: 'enter', icon: 'home', name: 'Go inside', line: 'Through the front door', text: 'The guide walks you in.', acts: [{icon: 'foot', gold: true, name: 'Go in', run: goLand(() => send('enter'))}], main: {name: 'Go in', run: goLand(() => send('enter'))}},
        {id: 'exit', icon: 'out', name: 'Step outside', line: 'Back to the gate', text: 'The guide walks you out.', acts: [{icon: 'foot', gold: true, name: 'Go out', run: goLand(() => send('exit'))}], main: {name: 'Go out', run: goLand(() => send('exit'))}},
        ...(fromSanctuary ? [{id: 'sanctuary', icon: 'sacred', name: 'Back to the Sanctuary', line: 'To the spot where you left it', text: 'You come back to where you stood.', acts: [{icon: 'foot', gold: true, name: 'Go back', run: goLand(home)}], main: {name: 'Go back', run: goLand(home)}}] : []),
        {id: 'back', icon: 'map', name: cfg.returnLabel, line: cfg.label, text: 'Leaves this building and shows the whole collection.', acts: [{icon: 'map', gold: true, name: 'Go back', run: goLand(onReturn)}], main: {name: 'Go back', run: goLand(onReturn)}}],
      'map/study': [{id: 'about-building', icon: 'study', name: 'About ' + r.name, line: 'Rooms, ways in and out, materials', slot: about}],
      'journey/found': [{id: 'rooms-found', icon: 'home', name: r.name, line: place.summary.found + ' of ' + place.summary.total + ' rooms found', text: place.line, tale: {finds: rooms.map((room) => ({name: room.name, got: place.seen(room)}))}}]},
    options: {'settings/controls': {hint: 'These keys belong to the buildings.', rows: ([['W A S D', 'Walk where you look'], ['Shift', 'Run'], ['Z', 'Crouch'], ['Mouse', 'Look: drag, or click once and move. Esc frees the mouse'], ['C', 'Your own eyes, or from above'], [', .', 'Turn without a mouse']] as const).map(([k, name]) => ({type: 'text' as const, icon: 'keys', name, value: k}))}}});
  useEffect(() => { document.querySelector('.nm-page')?.scrollTo(0, 0); }, []);
  return <section aria-label={r.name} className="whole-view"><ResidenceExplorer id={r.concept} name={r.name} root={cfg.root} eyes={eyes} command={command} onStatus={onStatus} onRooms={setRooms} onInteraction={setIx} hands={thumbs}/></section>;
}

export default function FoundersCollection() {
  const {items, failed, retry} = useCollection();
  const [params, setParams] = useSearchParams();
  const asked = params.get('residence');
  const resolved = useMemo(() => (items ? resolveResidence(asked, items.map((r) => r.id)) : null), [items, asked]);
  const chosen = useMemo(() => items?.find((r) => short(r.id) === resolved) ?? null, [items, resolved]);
  const unknown = !!items && !!asked && !resolved;
  // Normalise accepted aliases (full id, number, case) to the canonical link without adding a history entry.
  useEffect(() => { if (resolved && asked !== resolved) { const next = new URLSearchParams(params); next.set('residence', resolved); setParams(next, {replace: true}); } }, [resolved, asked, params, setParams]);
  const open = (r: ResidenceSummary | null) => { const next = new URLSearchParams(params); if (r) next.set('residence', short(r.id)); else next.delete('residence'); setParams(next); document.querySelector('.nm-page')?.scrollTo({top: 0}); };
  return <main className="min-h-screen bg-[#0a2420] text-[#f3ead6]">
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-24">
      {!chosen && <Intro where="Black Mountain Ranch proposal" note={CONCEPT_NOTE}>Ten residence concepts in rammed earth, limestone, timber and living roofs. Choose one, walk up the path, go inside and explore every room.</Intro>}
      {failed && <div role="alert" data-testid="residence-load-failed" className="flex flex-wrap items-center gap-3 rounded-xl border border-[#eacc88]/40 p-4"><span>The collection did not load. Check your connection and try again.</span>
        <button type="button" onClick={retry} className="min-h-11 rounded-xl bg-[#d8b36a] px-4 text-sm font-semibold text-[#0b2a25] outline-none focus-visible:ring-2 focus-visible:ring-[#3fd0c0]">Try again</button>
        <Link className="inline-flex min-h-11 items-center underline" to="/worlds">Back to Worlds</Link></div>}
      {!items && !failed && <p role="status" aria-live="polite" className="text-sm text-[#b7c9c3]">Loading the collection…</p>}
      {unknown && <p role="status" data-testid="residence-unknown" className="mb-4 rounded-xl border border-[#eacc88]/40 p-3 text-sm">That residence link was not recognised, so here is the whole collection. <button type="button" className="underline" onClick={() => open(null)}>Clear the link</button></p>}
      {items && (chosen ? <Explorer key={chosen.id} r={chosen} onReturn={() => open(null)}/>
        : <section aria-label="Residences" data-testid="residence-collection" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{items.map((r, i) => <Card key={r.id} r={r} n={i + 1} onOpen={() => open(r)}/>)}</section>)}
      <Nearby testid="residence-journey" home links={[['/worlds/black-mountain','Black Mountain twin'],['/worlds/village','Lemuria Village'],['/sanctuary','Sanctuary'],['/portal','World portal'],['/worlds','Seven worlds']]}/>
    </div>
  </main>;
}
