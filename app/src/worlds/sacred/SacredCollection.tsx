// Sacred Collection: walkable concept buildings from the L63 sacred architecture collection for the Black Mountain
// Ranch proposal (black-mountain-spatial docs/master-plan/l63), starting with L63-SG-01 Octave Hearth House. Built
// by sacred-collection-generator.mjs from the committed parametric source, on the founding-residence contract, so
// the same card, explorer, walk and camera serve it. Data: /worlds/sacred/manifest.json and each GLB's
// interaction node. Design: docs/design/sacred/octave-hearth-house.md.
import {useEffect, useMemo, useState} from 'react';
import {Link, useSearchParams} from 'react-router-dom';
import {PageHeader} from '../../theme/PageHeader';
import {playgroundOrigin} from '../../plugs/playground-auth';
import {Card, CONCEPT_NOTE, Explorer, type CollectionConfig, type ResidenceSummary} from '../residences/FoundersCollection';
import {resolveSacred, sacredShort} from './sacred-links';

const SACRED: CollectionConfig = {label: 'Sacred Collection', root: '/worlds/sacred/', mark: null, cardTestId: (id) => 'sacred-card-' + sacredShort(id), returnLabel: 'Return to the collection'};

function useSacred() {
  const [items, setItems] = useState<ResidenceSummary[] | null>(null), [failed, setFailed] = useState(false), [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    setFailed(false);
    fetch('/worlds/sacred/manifest.json', attempt ? {cache: 'reload'} : undefined).then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((m: {assets: ResidenceSummary[]}) => { if (live) setItems(m.assets.filter((a) => a.lod === 0)); })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [attempt]);
  return {items, failed, retry: () => setAttempt((n) => n + 1)};
}

export default function SacredCollection() {
  const {items, failed, retry} = useSacred();
  const [params, setParams] = useSearchParams();
  const asked = params.get('building');
  const resolved = useMemo(() => (items ? resolveSacred(asked, items.map((r) => r.id)) : null), [items, asked]);
  const chosen = useMemo(() => items?.find((r) => sacredShort(r.id) === resolved) ?? null, [items, resolved]);
  const unknown = !!items && !!asked && !resolved;
  useEffect(() => { if (resolved && asked !== resolved) { const next = new URLSearchParams(params); next.set('building', resolved); setParams(next, {replace: true}); } }, [resolved, asked, params, setParams]);
  const open = (r: ResidenceSummary | null) => { const next = new URLSearchParams(params); if (r) next.set('building', sacredShort(r.id)); else next.delete('building'); setParams(next); window.scrollTo({top: 0}); };
  const link = 'inline-flex min-h-11 items-center rounded-xl border border-[#d8b36a]/50 px-3 text-sm outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-[#3fd0c0]';
  return <main className="min-h-screen bg-[#0a2420] text-[#f3ead6]"><PageHeader/>
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-24">
      <header className="mb-6 rounded-3xl border border-[#d8b36a]/30 bg-[radial-gradient(120%_140%_at_0%_0%,#4f5a2a_0%,#2c3a1c_45%,#0a2420_100%)] p-6 md:p-8">
        <p className="text-[11px] uppercase tracking-[0.3em] text-[#eacc88]">Lemuria Worlds · Black Mountain Ranch proposal · L63 sacred architecture</p>
        <h1 className="mt-2 font-serif text-3xl md:text-5xl">Sacred Collection</h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#e4dccb] md:text-base">Homes drawn from proportion: octagons, golden ratios and light from above. The first is the Octave Hearth House, a lantern-lit hearth hall at the centre of an octagon of rooms. Choose it, walk in and explore it, room by room.</p>
        <p className="mt-3 inline-block rounded-full border border-[#eacc88]/50 px-3 py-1 text-xs text-[#eacc88]">{CONCEPT_NOTE} Not placed on the land: its map spot is a labelled candidate only. Not permit-ready and not structurally certified.</p>
        <nav aria-label="Journey" className="mt-4 flex flex-wrap gap-2" data-testid="sacred-journey">
          <Link className={link} to="/worlds/black-mountain">Black Mountain twin</Link>
          <Link className={link} to="/worlds/residences">Founders Collection</Link>
          <Link className={link} to="/worlds/village">Lemuria Village</Link>
          <Link className={link} to="/worlds">Seven worlds</Link>
          {playgroundOrigin && <a className={link} href={playgroundOrigin} target={window.parent !== window ? '_blank' : undefined} rel="noopener noreferrer">Back to Playground</a>}
        </nav>
      </header>
      {failed && <div role="alert" data-testid="sacred-load-failed" className="flex flex-wrap items-center gap-3 rounded-xl border border-[#eacc88]/40 p-4"><span>The collection did not load. Check your connection and try again.</span>
        <button type="button" onClick={retry} className="min-h-11 rounded-xl bg-[#d8b36a] px-4 text-sm font-semibold text-[#0b2a25] outline-none focus-visible:ring-2 focus-visible:ring-[#3fd0c0]">Try again</button>
        <Link className="inline-flex min-h-11 items-center underline" to="/worlds">Back to Worlds</Link></div>}
      {!items && !failed && <p role="status" aria-live="polite" className="text-sm text-[#b7c9c3]">Loading the collection…</p>}
      {unknown && <p role="status" data-testid="sacred-unknown" className="mb-4 rounded-xl border border-[#eacc88]/40 p-3 text-sm">That building link was not recognised, so here is the whole collection. <button type="button" className="underline" onClick={() => open(null)}>Clear the link</button></p>}
      {items && (chosen ? <Explorer key={chosen.id} r={chosen} cfg={SACRED} onReturn={() => open(null)}/>
        : <section aria-label="Sacred Collection buildings" data-testid="sacred-collection" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{items.map((r, i) => <Card key={r.id} r={r} n={i + 1} cfg={SACRED} onOpen={() => open(r)}/>)}</section>)}
    </div>
  </main>;
}
