// The founding estates: the project's own large homes, walkable at their drawn size.
// Same card, explorer, walk and room discovery as the Founders Collection and the drawn buildings.
// Data: /worlds/estates/manifest.json (scripts/assets/founding-estate-generator.mjs) and each GLB's interaction node.
import {useEffect, useMemo, useState} from 'react';
import {Link, useSearchParams} from 'react-router-dom';
import {PageHeader} from '../../theme/PageHeader';
import {Card, Explorer, type CollectionConfig, type ResidenceSummary} from '../residences/FoundersCollection';
import {estateShort, resolveEstate, squareFeet} from './estate-links';

type EstateSummary = ResidenceSummary & {area: number};
type Manifest = {assets: EstateSummary[]; notCovered: {id: string; name: string; area: number; reason: string}[]};
const ESTATES: CollectionConfig = {label: 'Founding estates', root: '/worlds/estates/', mark: null, cardTestId: (id) => 'estate-card-' + estateShort(id), returnLabel: 'Return to the estates'};
const link = 'inline-flex min-h-11 items-center rounded-xl border border-[#d8b36a]/50 px-3 text-sm outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-[#3fd0c0]';
const size = (m2: number) => `${squareFeet(m2).toLocaleString('en-US')} sq ft (${Math.round(m2)} m²)`;

export default function FoundingEstates() {
  const [data, setData] = useState<Manifest | null>(null), [failed, setFailed] = useState(false), [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    setFailed(false);
    fetch('/worlds/estates/manifest.json', attempt ? {cache: 'reload'} : undefined).then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((m: Manifest) => { if (live) setData(m); }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [attempt]);
  const [params, setParams] = useSearchParams(), asked = params.get('estate');
  const items = useMemo(() => data?.assets.filter((a) => a.lod === 0).sort((a, b) => b.area - a.area) ?? null, [data]);
  const chosen = useMemo(() => { const short = items && resolveEstate(asked, items.map((r) => r.id)); return short ? items!.find((r) => estateShort(r.id) === short) ?? null : null; }, [items, asked]);
  const open = (r: ResidenceSummary | null) => { const next = new URLSearchParams(params); if (r) next.set('estate', estateShort(r.id)); else next.delete('estate'); setParams(next); window.scrollTo({top: 0}); document.querySelector('.game-panel-body')?.scrollTo({top: 0}); };
  return <main className="min-h-screen bg-[#0a2420] text-[#f3ead6]"><PageHeader/>
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-24">
      {!chosen && <header className="mb-6 rounded-3xl border border-[#d8b36a]/30 bg-[#0d2f2a] p-6 md:p-8">
        <p className="text-[11px] uppercase tracking-[0.3em] text-[#eacc88]">Lemuria Worlds · Black Mountain Ranch proposal</p>
        <h1 className="mt-2 font-serif text-3xl md:text-5xl">Founding estates</h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#e4dccb] md:text-base">The large homes designed for the founders, built from their own drawings. Go in by the front door and walk the rooms, upstairs too where a home has two levels. Oak Sanctuary, the largest, has the R10 look its founder chose. In Forest Sanctuary two lofts stay closed until their stairs are redesigned.</p>
        <p className="mt-3 max-w-3xl text-xs leading-relaxed text-[#eacc88]">Design drawings for a proposal. Not surveyed, engineered, approved or entitled, and not placed on the land.</p>
        <nav aria-label="Other places" className="mt-4 flex flex-wrap gap-2"><Link className={link} to="/worlds/residences">Founders Collection</Link><Link className={link} to="/worlds/drawn">Drawn buildings</Link><Link className={link} to="/worlds/black-mountain">Black Mountain</Link></nav>
      </header>}
      {failed && <div role="alert" data-testid="estates-load-failed" className="flex flex-wrap items-center gap-3 rounded-xl border border-[#eacc88]/40 p-4"><span>The estates did not load. Check your connection and try again.</span>
        <button type="button" onClick={() => setAttempt((n) => n + 1)} className="min-h-11 rounded-xl bg-[#d8b36a] px-4 text-sm font-semibold text-[#0b2a25] outline-none focus-visible:ring-2 focus-visible:ring-[#3fd0c0]">Try again</button></div>}
      {!items && !failed && <p role="status" className="text-sm text-[#b7c9c3]">Loading the estates…</p>}
      {items && asked && !chosen && <p role="status" className="mb-4 rounded-xl border border-[#eacc88]/40 p-3 text-sm">That estate link was not recognised, so here is the whole collection.</p>}
      {items && chosen && <Explorer key={chosen.id} r={chosen} cfg={ESTATES} onReturn={() => open(null)}/>}
      {items && !chosen && <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{items.map((r, i) => <div key={r.id} className="flex flex-col"><p className="mb-1 text-sm text-[#eacc88]">{size(r.area)}</p><Card r={r} n={i + 1} cfg={ESTATES} onOpen={() => open(r)}/></div>)}</div>}
      {data && !chosen && data.notCovered.length > 0 && <section aria-label="Not walkable yet" className="mt-8 rounded-2xl border border-white/15 p-4 text-sm text-[#d9d1bf]"><h2 className="font-serif text-lg text-[#f3ead6]">Drawn, not walkable yet</h2>
        <ul className="mt-2 space-y-1">{data.notCovered.map((n) => <li key={n.id}>{n.name}, {size(n.area)}: {n.reason}</li>)}</ul></section>}
    </div>
  </main>;
}
