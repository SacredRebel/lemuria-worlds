// Lemuria Village (arrival): Black Mountain territory L as three walkable concept buildings (V34): the farm
// stand, the visitor centre and commons, and the village shop row. Sized from the Black Mountain twin's own
// massing and built with the founding-residence kit, so the same card, explorer, walk and camera serve both
// collections. Data: /worlds/village/manifest.json and each GLB's interaction node.
// Design: docs/design/village/level-design.md and art-bible.md (world team, .claude/skills/team-world).
import {useEffect, useMemo, useState} from 'react';
import {Link, useSearchParams} from 'react-router-dom';
import {PageHeader} from '../../theme/PageHeader';
import {playgroundOrigin} from '../../plugs/playground-auth';
import {Card, CONCEPT_NOTE, Explorer, type CollectionConfig, type ResidenceSummary} from '../residences/FoundersCollection';
import {resolveBuilding, villageShort} from './village-links';

const VILLAGE: CollectionConfig = {label: 'Lemuria Village', root: '/worlds/village/', mark: null, cardTestId: (id) => 'village-card-' + villageShort(id), returnLabel: 'Return to the village'};

function useVillage() {
  const [items, setItems] = useState<ResidenceSummary[] | null>(null), [failed, setFailed] = useState(false), [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    setFailed(false);
    fetch('/worlds/village/manifest.json', attempt ? {cache: 'reload'} : undefined).then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((m: {assets: ResidenceSummary[]}) => { if (live) setItems(m.assets.filter((a) => a.lod === 0)); })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [attempt]);
  return {items, failed, retry: () => setAttempt((n) => n + 1)};
}

export default function LemuriaVillage() {
  const {items, failed, retry} = useVillage();
  const [params, setParams] = useSearchParams();
  const asked = params.get('building');
  const resolved = useMemo(() => (items ? resolveBuilding(asked, items.map((r) => r.id)) : null), [items, asked]);
  const chosen = useMemo(() => items?.find((r) => villageShort(r.id) === resolved) ?? null, [items, resolved]);
  const unknown = !!items && !!asked && !resolved;
  useEffect(() => { if (resolved && asked !== resolved) { const next = new URLSearchParams(params); next.set('building', resolved); setParams(next, {replace: true}); } }, [resolved, asked, params, setParams]);
  const open = (r: ResidenceSummary | null) => { const next = new URLSearchParams(params); if (r) next.set('building', villageShort(r.id)); else next.delete('building'); setParams(next); document.querySelector('.game-panel-body')?.scrollTo({top: 0}); };
  const link = 'inline-flex min-h-11 items-center rounded-xl border border-[#d8b36a]/50 px-3 text-sm outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-[#3fd0c0]';
  return <main className="min-h-screen bg-[#0a2420] text-[#f3ead6]"><PageHeader/>
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-24">
      {params.get('from')==='sanctuary'&&<Link className={link} to="/sanctuary?resume=village">Return to Sanctuary</Link>}
      <header className="mb-6 rounded-3xl border border-[#d8b36a]/30 bg-[radial-gradient(120%_140%_at_0%_0%,#6b5a1d_0%,#3b3310_45%,#0a2420_100%)] p-6 md:p-8">
        <p className="text-[11px] uppercase tracking-[0.3em] text-[#eacc88]">Lemuria Worlds · Black Mountain Ranch proposal · Territory L</p>
        <h1 className="mt-2 font-serif text-3xl md:text-5xl">Lemuria Village</h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#e4dccb] md:text-base">The arrival from the highway: a farm stand at the road, a visitor centre and commons, and a row of village shops under makers' studios. Each building is sized from the Black Mountain twin's own massing. Choose one, walk in and explore it.</p>
        <p className="mt-3 inline-block rounded-full border border-[#eacc88]/50 px-3 py-1 text-xs text-[#eacc88]">{CONCEPT_NOTE} The phases are the twin's scenario phases; the shop row would need a rezone.</p>
        <nav aria-label="Journey" className="mt-4 flex flex-wrap gap-2" data-testid="village-journey">
          <Link className={link} to="/worlds/black-mountain">Black Mountain twin</Link>
          <Link className={link} to="/worlds/drawn">Drawn buildings</Link>
          <Link className={link} to="/worlds/residences">Founders Collection</Link>
          <Link className={link} to="/sanctuary">Sanctuary</Link>
          <Link className={link} to="/worlds">Seven worlds</Link>
          {playgroundOrigin && <a className={link} href={playgroundOrigin} target={window.parent !== window ? '_blank' : undefined} rel="noopener noreferrer">Back to Playground</a>}
        </nav>
      </header>
      {failed && <div role="alert" data-testid="village-load-failed" className="flex flex-wrap items-center gap-3 rounded-xl border border-[#eacc88]/40 p-4"><span>The village did not load. Check your connection and try again.</span>
        <button type="button" onClick={retry} className="min-h-11 rounded-xl bg-[#d8b36a] px-4 text-sm font-semibold text-[#0b2a25] outline-none focus-visible:ring-2 focus-visible:ring-[#3fd0c0]">Try again</button>
        <Link className="inline-flex min-h-11 items-center underline" to="/worlds">Back to Worlds</Link></div>}
      {!items && !failed && <p role="status" aria-live="polite" className="text-sm text-[#b7c9c3]">Loading the village…</p>}
      {unknown && <p role="status" data-testid="village-unknown" className="mb-4 rounded-xl border border-[#eacc88]/40 p-3 text-sm">That building link was not recognised, so here is the whole village. <button type="button" className="underline" onClick={() => open(null)}>Clear the link</button></p>}
      {items && (chosen ? <Explorer key={chosen.id} r={chosen} cfg={VILLAGE} onReturn={() => open(null)}/>
        : <section aria-label="Village buildings" data-testid="village-collection" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{items.map((r, i) => <Card key={r.id} r={r} n={i + 1} cfg={VILLAGE} onOpen={() => open(r)}/>)}</section>)}
    </div>
  </main>;
}
