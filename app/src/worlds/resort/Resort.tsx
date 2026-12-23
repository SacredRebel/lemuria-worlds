// Lemuria World Resort and International Healing Center (L66): the recovered originals and the new concepts together,
// each one walkable. Same card, explorer, walk and room discovery as the other collections.
// Data: /worlds/resort/manifest.json (scripts/assets/resort-generator.mjs) and each GLB's interaction node.
import {useEffect, useMemo, useState} from 'react';
import {Link, useSearchParams} from 'react-router-dom';
import {PageHeader} from '../../theme/PageHeader';
import {Card, Explorer, type CollectionConfig, type ResidenceSummary} from '../residences/FoundersCollection';
import {JOURNEY, resolveResort, resortShort} from './resort-links';

type ResortSummary = ResidenceSummary & {group: string; origin: 'original' | 'new'; record: string; keys: number};
type Keys = {model: string; name: string; buildings: number; keys: number; origin: 'original' | 'new'; source: string};
type Manifest = {status: string; keys: Keys[]; assets: ResortSummary[]};
const RESORT: CollectionConfig = {label: 'Lemuria World Resort', root: '/worlds/resort/', mark: null, cardTestId: (id) => 'resort-card-' + resortShort(id), returnLabel: 'Return to the resort'};
const link = 'inline-flex min-h-11 items-center rounded-xl border border-[#d8b36a]/50 px-3 text-sm outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-[#3fd0c0]';
const from = (r: {origin: string; record: string}) => (r.origin === 'original' ? `Original design · ${r.record}` : 'New concept · L66');

export default function Resort() {
  const [data, setData] = useState<Manifest | null>(null), [failed, setFailed] = useState(false), [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    setFailed(false);
    fetch('/worlds/resort/manifest.json', attempt ? {cache: 'reload'} : undefined).then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((m: Manifest) => { if (live) setData(m); }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [attempt]);
  const [params, setParams] = useSearchParams(), asked = params.get('building');
  const items = useMemo(() => data?.assets.filter((a) => a.lod === 0) ?? null, [data]);
  const chosen = useMemo(() => { const s = items && resolveResort(asked, items.map((r) => r.id)); return s ? items!.find((r) => resortShort(r.id) === s) ?? null : null; }, [items, asked]);
  const groups = useMemo(() => [...new Set((items ?? []).map((r) => r.group))], [items]);
  const go = (s: string | null) => { const next = new URLSearchParams(params); if (s) next.set('building', s); else next.delete('building'); setParams(next); window.scrollTo({top: 0}); document.querySelector('.game-panel-body')?.scrollTo({top: 0}); };
  const step = chosen ? JOURNEY.findIndex((j) => j.building === resortShort(chosen.id)) : -1, next = step >= 0 ? JOURNEY[step + 1] : undefined;
  return <main className="min-h-screen bg-[#0a2420] text-[#f3ead6]"><PageHeader/>
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-24">
      {!chosen && <header className="mb-6 rounded-3xl border border-[#d8b36a]/30 bg-[#0d2f2a] p-6 md:p-8">
        <p className="text-[11px] uppercase tracking-[0.3em] text-[#eacc88]">Lemuria Worlds · Black Mountain Ranch proposal</p>
        <h1 className="mt-2 font-serif text-3xl md:text-5xl">Lemuria World Resort and International Healing Center</h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#e4dccb] md:text-base">Arrive, settle in, bathe, gather, dine and end the day by the water. Every building is furnished and every room can be walked into. Each card says whether it is an original design or a new concept.</p>
        <p className="mt-3 max-w-3xl text-xs leading-relaxed text-[#eacc88]">Concept design for a proposal. Not surveyed, engineered, approved or entitled, and no site is claimed. Places for rest and pleasure: no medical use or health claim.</p>
        <nav aria-label="Other places" className="mt-4 flex flex-wrap gap-2"><Link className={link} to="/worlds/drawn">Drawn buildings</Link><Link className={link} to="/worlds/sacred">Sacred Collection</Link><Link className={link} to="/worlds/black-mountain">Black Mountain</Link></nav>
      </header>}
      {failed && <div role="alert" data-testid="resort-load-failed" className="flex flex-wrap items-center gap-3 rounded-xl border border-[#eacc88]/40 p-4"><span>The resort did not load. Check your connection and try again.</span>
        <button type="button" onClick={() => setAttempt((n) => n + 1)} className="min-h-11 rounded-xl bg-[#d8b36a] px-4 text-sm font-semibold text-[#0b2a25] outline-none focus-visible:ring-2 focus-visible:ring-[#3fd0c0]">Try again</button></div>}
      {!items && !failed && <p role="status" className="text-sm text-[#b7c9c3]">Loading the resort…</p>}
      {items && asked && !chosen && <p role="status" className="mb-4 rounded-xl border border-[#eacc88]/40 p-3 text-sm">That building link was not recognised, so here is the whole resort.</p>}
      {items && !chosen && <section aria-label="A guest's day" className="mb-8"><h2 className="mb-3 font-serif text-xl text-[#eacc88]">A guest's day</h2>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{JOURNEY.map((j) => <li key={j.building}><button type="button" data-testid={'resort-step-' + j.building} onClick={() => go(j.building)} className="h-full min-h-11 w-full rounded-2xl border border-white/15 p-4 text-left outline-none hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-[#3fd0c0]"><span className="font-serif text-lg">{j.step}</span><span className="mt-1 block text-sm text-[#d9d1bf]">{j.text}</span></button></li>)}</ol></section>}
      {items && chosen && <><p className="mb-2 text-sm text-[#eacc88]" data-testid="resort-origin">{from(chosen)}</p><Explorer key={chosen.id} r={chosen} cfg={RESORT} onReturn={() => go(null)}/>
        {next && <button type="button" onClick={() => go(next.building)} className={link + ' mt-4'}>Next: {next.step}</button>}</>}
      {items && !chosen && groups.map((g) => <section key={g} aria-label={g} className="mb-8"><h2 className="mb-3 font-serif text-xl text-[#eacc88]">{g}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{items.filter((r) => r.group === g).map((r, i) => <div key={r.id} className="flex flex-col"><p className="mb-1 text-sm text-[#eacc88]">{from(r)}</p><Card r={r} n={i + 1} cfg={RESORT} onOpen={() => go(resortShort(r.id))}/></div>)}</div></section>)}
      {data && !chosen && <section aria-label="Rooms" className="rounded-2xl border border-white/15 p-4 text-sm text-[#d9d1bf]"><h2 className="font-serif text-lg text-[#f3ead6]">{data.keys.reduce((a, k) => a + k.keys, 0)} guest rooms</h2>
        <ul className="mt-2 space-y-1">{data.keys.map((k) => <li key={k.model}>{k.name}: {k.keys} {k.buildings > 1 ? `in ${k.buildings} buildings ` : ''}({k.origin === 'original' ? 'original design' : 'new concept'})</li>)}</ul></section>}
    </div>
  </main>;
}
