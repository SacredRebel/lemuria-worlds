// New buildings from the architectural creation pipeline (black-mountain-spatial production/archgen): described in words,
// designed and checked by its engine, modelled and exported by Blender, and shown here once a person has approved those
// exact files. A building in review opens only on its review link. Same card, explorer, walk and camera as every residence.
import {useEffect, useMemo, useState} from 'react';
import {Link, useSearchParams} from 'react-router-dom';
import {PageHeader} from '../../theme/PageHeader';
import {Card, CONCEPT_NOTE, Explorer, type CollectionConfig, type ResidenceSummary} from '../residences/FoundersCollection';
import {resolveCreation, visible, type CreationState} from './creation-links';

type Creation = ResidenceSummary & {state: CreationState};
const CREATIONS: CollectionConfig = {label: 'New buildings', root: '/worlds/creations/', mark: null, cardTestId: (id) => 'creation-card-' + id, returnLabel: 'Return to new buildings'};
const link = 'inline-flex min-h-11 items-center rounded-xl border border-[#d8b36a]/50 px-3 text-sm outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-[#3fd0c0]';

export default function Creations() {
  const [all, setAll] = useState<Creation[] | null>(null), [failed, setFailed] = useState(false), [attempt, setAttempt] = useState(0), [params, setParams] = useSearchParams();
  useEffect(() => {
    let live = true;
    setFailed(false);
    fetch('/worlds/creations/manifest.json', attempt ? {cache: 'reload'} : undefined).then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((m: {assets: Creation[]}) => { if (live) setAll(m.assets.filter((a) => a.lod === 0)); })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [attempt]);
  const items = useMemo(() => (all ? visible(all, params.get('review')) : null), [all, params]);
  const chosen = useMemo(() => { const id = items && resolveCreation(params.get('building'), items.map((c) => c.id)); return items?.find((c) => c.id === id) ?? null; }, [items, params]);
  const open = (id: string | null) => { const next = new URLSearchParams(params); if (id) next.set('building', id); else next.delete('building'); setParams(next); window.scrollTo({top: 0}); };
  return <main className="min-h-screen bg-[#0a2420] text-[#f3ead6]"><PageHeader/>
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-24">
      <header className="mb-6">
        <h1 className="font-serif text-3xl md:text-5xl">New buildings</h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#e4dccb] md:text-base">Buildings that began as a few sentences. Walk in and explore them room by room.</p>
        <p className="mt-3 text-xs text-[#eacc88]">{CONCEPT_NOTE}</p>
        <nav aria-label="Journey" className="mt-4 flex flex-wrap gap-2"><Link className={link} to="/worlds/black-mountain">Black Mountain twin</Link><Link className={link} to="/worlds/sacred">Sacred Collection</Link><Link className={link} to="/worlds">Seven worlds</Link></nav>
      </header>
      {chosen?.state === 'in-review' && <p role="status" data-testid="creation-in-review" className="mb-4 rounded-xl border border-[#eacc88]/60 p-3 text-sm text-[#eacc88]">In review. This building is not in the shared worlds yet: only people with this link see it, until a person approves it.</p>}
      {failed && <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-[#eacc88]/40 p-4"><span>The buildings did not load. Check your connection and try again.</span><button type="button" onClick={() => setAttempt((n) => n + 1)} className="min-h-11 rounded-xl bg-[#d8b36a] px-4 text-sm font-semibold text-[#0b2a25]">Try again</button></div>}
      {!items && !failed && <p role="status" className="text-sm text-[#b7c9c3]">Loading the buildings…</p>}
      {items && !items.length && <p data-testid="creations-empty" className="rounded-xl border border-[#d8b36a]/30 p-4 text-sm">No new building has been approved yet. The next one will appear here.</p>}
      {items && (chosen ? <Explorer key={chosen.id} r={chosen} cfg={CREATIONS} onReturn={() => open(null)}/>
        : <section aria-label="New buildings" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{items.map((r, i) => <Card key={r.id} r={r} n={i + 1} cfg={CREATIONS} onOpen={() => open(r.id)}/>)}</section>)}
    </div>
  </main>;
}
