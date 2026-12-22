// Drawn buildings: every one-level building of the L59 architectural drawings, walkable at its drawn size.
// Same card, explorer, walk and room discovery as the Founders Collection and the village.
// Data: /worlds/drawn/manifest.json (scripts/assets/drawn-building-generator.mjs) and each GLB's interaction node.
import {useEffect, useMemo, useState} from 'react';
import {Link, useSearchParams} from 'react-router-dom';
import {PageHeader} from '../../theme/PageHeader';
import {Card, Explorer, type CollectionConfig, type ResidenceSummary} from '../residences/FoundersCollection';
import {AREAS, areaOf, drawnShort, resolveDrawn} from './drawn-links';

type DrawnSummary = ResidenceSummary & {drawing: {id: string; revision: string; twinCandidates: {id: string}[]}};
type Manifest = {assets: DrawnSummary[]; notCovered: {id: string; name: string; reason: string}[]};
const DRAWN: CollectionConfig = {label: 'Drawn buildings', root: '/worlds/drawn/', mark: null, cardTestId: (id) => 'drawn-card-' + drawnShort(id), returnLabel: 'Return to the drawn buildings'};
const link = 'inline-flex min-h-11 items-center rounded-xl border border-[#d8b36a]/50 px-3 text-sm outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-[#3fd0c0]';

export default function DrawnBuildings() {
  const [data, setData] = useState<Manifest | null>(null), [failed, setFailed] = useState(false), [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    setFailed(false);
    fetch('/worlds/drawn/manifest.json', attempt ? {cache: 'reload'} : undefined).then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((m: Manifest) => { if (live) setData(m); }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [attempt]);
  const [params, setParams] = useSearchParams(), asked = params.get('building');
  const items = useMemo(() => data?.assets.filter((a) => a.lod === 0) ?? null, [data]);
  const chosen = useMemo(() => { const short = items && resolveDrawn(asked, items.map((r) => r.id)); return short ? items!.find((r) => drawnShort(r.id) === short) ?? null : null; }, [items, asked]);
  const areas = useMemo(() => [...new Set((items ?? []).map((r) => areaOf(r.id)))].sort(), [items]);
  const open = (r: ResidenceSummary | null) => { const next = new URLSearchParams(params); if (r) next.set('building', drawnShort(r.id)); else next.delete('building'); setParams(next); window.scrollTo({top: 0}); document.querySelector('.game-panel-body')?.scrollTo({top: 0}); };
  return <main className="min-h-screen bg-[#0a2420] text-[#f3ead6]"><PageHeader/>
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-24">
      {!chosen && <header className="mb-6 rounded-3xl border border-[#d8b36a]/30 bg-[#0d2f2a] p-6 md:p-8">
        <p className="text-[11px] uppercase tracking-[0.3em] text-[#eacc88]">Lemuria Worlds · Black Mountain Ranch proposal</p>
        <h1 className="mt-2 font-serif text-3xl md:text-5xl">Drawn buildings</h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#e4dccb] md:text-base">These buildings come straight from the project's architectural drawings: every wall, door, window, roof and piece of furniture is where the drawings put it. Choose one and walk in.</p>
        <p className="mt-3 max-w-3xl text-xs leading-relaxed text-[#eacc88]">Design drawings for a proposal. Not surveyed, engineered, approved or entitled, and not placed on the land.</p>
        <nav aria-label="Other places" className="mt-4 flex flex-wrap gap-2"><Link className={link} to="/worlds/village">Lemuria Village</Link><Link className={link} to="/worlds/estates">Founding estates</Link><Link className={link} to="/worlds/residences">Founders Collection</Link><Link className={link} to="/worlds/black-mountain">Black Mountain</Link></nav>
      </header>}
      {failed && <div role="alert" data-testid="drawn-load-failed" className="flex flex-wrap items-center gap-3 rounded-xl border border-[#eacc88]/40 p-4"><span>The buildings did not load. Check your connection and try again.</span>
        <button type="button" onClick={() => setAttempt((n) => n + 1)} className="min-h-11 rounded-xl bg-[#d8b36a] px-4 text-sm font-semibold text-[#0b2a25] outline-none focus-visible:ring-2 focus-visible:ring-[#3fd0c0]">Try again</button></div>}
      {!items && !failed && <p role="status" className="text-sm text-[#b7c9c3]">Loading the buildings…</p>}
      {items && asked && !chosen && <p role="status" data-testid="drawn-unknown" className="mb-4 rounded-xl border border-[#eacc88]/40 p-3 text-sm">That building link was not recognised, so here is the whole collection.</p>}
      {items && chosen && <Explorer key={chosen.id} r={chosen} cfg={DRAWN} onReturn={() => open(null)}/>}
      {items && !chosen && areas.map((a) => <section key={a} aria-label={AREAS[a] ?? a} className="mb-8"><h2 className="mb-3 font-serif text-xl text-[#eacc88]">{AREAS[a] ?? a}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{items.filter((r) => areaOf(r.id) === a).map((r, i) => <Card key={r.id} r={r} n={i + 1} cfg={DRAWN} onOpen={() => open(r)}/>)}</div></section>)}
      {data && !chosen && <section aria-label="Not walkable yet" className="rounded-2xl border border-white/15 p-4 text-sm text-[#d9d1bf]"><h2 className="font-serif text-lg text-[#f3ead6]">Drawn, not walkable yet</h2>
        <ul className="mt-2 space-y-1">{data.notCovered.map((n) => <li key={n.id}>{n.name}: {n.reason}</li>)}</ul></section>}
    </div>
  </main>;
}
