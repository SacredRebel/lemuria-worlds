// L60-07: the arrival from the Black Mountain map (twin) and the way back, on every Worlds page of the proposal.
// Mounted once beside the routes, so the residence, village and Black Mountain page sources stay untouched.
// Contract and rules: game/twin-transition.ts. Practice only: nothing is awarded, sent or saved beyond this tab.
import {useEffect, useMemo, useState} from 'react';
import {Link, useLocation, useNavigate} from 'react-router-dom';
import {cameFromInnerMap} from './outer-game';
import {useHumanAvatar} from '../avatar-pack/HumanAvatarContext';
import {cardForMap, useChosenCharacter} from '../avatar-pack/chosen-character';
import {characterEntryHash} from '../plugs/character-entry';
import {
  clearTwinEntry, crosswalk, entryType, lessonChapter, lessonFor, onTwinPage, parseTwinEntry, phaseInfo, phaseMismatch,
  readTwinEntry, saveTwinEntry, SITE_CONTEXT, TWIN_TYPES, twinReturnUrl, type TwinEntry, type TwinRecord,
} from './twin-transition';

type VillageAsset = {id: string; name: string; lod: number; twin?: TwinRecord};

function useVillageRecords(active: boolean) {
  const [items, setItems] = useState<VillageAsset[] | null>(null);
  useEffect(() => {
    if (!active || items) return;
    let live = true;
    fetch('/worlds/village/manifest.json').then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((m: {assets: VillageAsset[]}) => { if (live) setItems(m.assets.filter((a) => a.lod === 0)); })
      .catch(() => { if (live) setItems([]); });
    return () => { live = false; };
  }, [active, items]);
  return items;
}

export function TwinArrival() {
  const {pathname, search} = useLocation(), navigate = useNavigate(), {card} = useChosenCharacter(), {model} = useHumanAvatar();
  const here = onTwinPage(pathname);
  const fromUrl = useMemo(() => parseTwinEntry(search), [search]);
  const [entry, setEntry] = useState<TwinEntry | null>(() => fromUrl ?? (here ? readTwinEntry() : null));
  const [open, setOpen] = useState(() => pathname === '/worlds/black-mountain' && !!fromUrl);
  useEffect(() => {
    if (fromUrl) saveTwinEntry(fromUrl);
    setEntry(fromUrl ?? (here ? readTwinEntry() : null));
    // Unfolded only on arrival at the Black Mountain page; elsewhere it stays a small bar clear of the explorer.
    setOpen(pathname === '/worlds/black-mountain' && !!fromUrl);
  }, [fromUrl, here, pathname]);
  const village = useVillageRecords(here && !!entry);
  if (!here || !entry) return null;

  const walk = crosswalk(entry, village);
  const type = entryType(entry, walk, village);
  // A building listed from a later phase is not on the map in an earlier one: go back to the phase it appears in.
  const back: TwinEntry = walk.kind === 'walk-in' && phaseMismatch(entry.phase, walk.buildingPhase) ? {...entry, phase: walk.buildingPhase} : entry;
  const name = type ? TWIN_TYPES[type].label : 'Building ' + entry.building;
  const lesson = lessonFor(type), chapter = lesson ? lessonChapter(lesson.topic) : null;
  const inside = cameFromInnerMap(), mapHref = inside ? '/portal/map' + new URL(twinReturnUrl(back)).search : twinReturnUrl(back) + characterEntryHash(cardForMap(card, model)); // the same person walks on
  const framed = typeof window !== 'undefined' && window.parent !== window;
  const btn = 'inline-flex min-h-11 items-center justify-center rounded-xl border px-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-[#3fd0c0]';
  const returnLink = <a data-testid="twin-return" href={mapHref} onClick={(e) => { if (inside) { e.preventDefault(); navigate(mapHref); } }} target={framed ? '_blank' : undefined} rel="noopener" className={btn + ' border-[#d8b36a] bg-[#d8b36a] font-semibold text-[#0b2a25]'}>Return to the map at this building</a>;

  return <aside aria-label="Arrived from the Black Mountain map" data-testid="twin-arrival" data-building={entry.building} data-phase={back.phase} data-crosswalk={walk.kind}
    className={'fixed z-[45] overflow-y-auto rounded-2xl border border-[#d8b36a]/50 bg-[#0b2a25]/95 text-[#f3ead6] shadow-[0_10px_30px_#0006] backdrop-blur ' + (open
      ? 'left-2 right-2 top-[76px] max-h-[calc(100svh-150px)] p-3 sm:left-auto sm:w-[380px]'
      : 'left-2 top-[76px] p-1.5 sm:bottom-20 sm:left-6 sm:top-auto sm:w-[300px] sm:p-2')}>
    {/* Folded on a phone: one small pill (way back + More) at the top left, clear of the explorer's walk pad (bottom right). */}
    <div className={open ? 'flex items-start justify-between gap-2' : 'flex items-center gap-2 sm:flex-wrap sm:items-start'}>
      <div className={'min-w-0 ' + (open ? '' : 'hidden flex-1 sm:block')}>
        <p className={'uppercase tracking-widest text-[12px] text-[#8fd6c8]'}>From the Black Mountain map</p>
        <p className={'truncate font-serif leading-tight ' + (open ? 'text-lg' : 'text-sm')} data-testid="twin-building-name">{name}</p>
        <p className={'text-[#eacc88] ' + (open ? 'text-xs' : 'truncate text-[12px]')} data-testid="twin-building-context">{entry.building} · {phaseInfo(entry.phase).label} · concept, not approved</p>
      </div>
      <button type="button" aria-expanded={open} aria-controls="twin-arrival-body" data-testid="twin-toggle" onClick={() => setOpen((o) => !o)} className={btn + ' shrink-0 border-white/25 ' + (open ? '' : 'order-2 min-h-10 text-xs sm:order-1 sm:min-h-11')}>{open ? 'Less' : 'More'}</button>
      {!open && <a data-testid="twin-return" href={mapHref} onClick={(e) => { if (inside) { e.preventDefault(); navigate(mapHref); } }} target={framed ? '_blank' : undefined} rel="noopener" aria-label={'Back to the map at ' + name} className={btn + ' order-1 min-h-10 border-[#d8b36a] bg-[#d8b36a] text-xs font-semibold text-[#0b2a25] sm:order-2 sm:basis-full'}>Back to the map</a>}
    </div>
    {open && <div id="twin-arrival-body" className="mt-3 space-y-3 text-sm">
      {back.phase !== entry.phase && <p className="text-xs text-[#eacc88]" data-testid="twin-phase-note">This building is first listed in {phaseInfo(back.phase).label}. The map is opened at that phase so it is shown.</p>}
      {walk.kind === 'walk-in' && <div data-testid="twin-walk-in">
        <p className="text-[#d9d1bf]">This map building is the {walk.name} concept in Worlds.</p>
        {pathname === '/worlds/village' && search.includes('building=' + walk.short)
          ? <p className="mt-1 text-xs text-[#9fc9bf]">You are in it now. Walk the rooms, then come back to the map.</p>
          : <Link to={walk.path} data-testid="twin-enter-building" className={btn + ' mt-2 w-full border-[#3fd0c0]/70'}>Walk into the {walk.name}</Link>}
        <p className="mt-1 text-[12px] text-[#9fc9bf]">Match recorded by the {walk.source}.</p>
      </div>}
      {walk.kind === 'design-studies' && <div data-testid="twin-design-studies">
        <p className="text-[#d9d1bf]">This is founding-estate architecture from the land plan. The ten Founders Collection residences are separate design studies: which of them, if any, fits this building has not been verified or approved, so none is shown as this building.</p>
        <Link to="/worlds/residences" className={btn + ' mt-2 w-full border-white/25'}>Browse the ten design studies</Link>
      </div>}
      {walk.kind === 'twin-only' && <p data-testid="twin-only" className="text-[#d9d1bf]">There is no walk-in Worlds model of this building yet. On the map you can walk inside it.</p>}
      {lesson && <section aria-label="Learn here" data-testid="twin-lesson" className="rounded-xl border border-[#3fd0c0]/40 p-3">
        <p className="text-[12px] uppercase tracking-widest text-[#8fd6c8]">Learn here · {lesson.theme}</p>
        <p className="mt-1 leading-relaxed text-[#d9d1bf]">{lesson.text}</p>
        {chapter && <p className="mt-2 text-xs text-[#eacc88]" data-testid="twin-lesson-chapter">Journey chapter {chapter.chapter}, {chapter.chapterTitle}: the “{chapter.lesson}” lesson in the Sanctuary. <Link className="underline" to="/portal">Open the journey</Link></p>}
      </section>}
      <p className="text-xs leading-relaxed text-[#b7c9c3]">{SITE_CONTEXT}</p>
      <div className="flex flex-col gap-2">{returnLink}
        <button type="button" data-testid="twin-forget" className={btn + ' border-white/20 text-xs'} onClick={() => { clearTwinEntry(); setEntry(null); }}>Close (forget this map visit)</button>
      </div>
      <p className="text-[12px] text-[#9fc9bf]">Practice exploration only: no XP, rewards or account changes. Remembered in this tab only.</p>
    </div>}
  </aside>;
}
