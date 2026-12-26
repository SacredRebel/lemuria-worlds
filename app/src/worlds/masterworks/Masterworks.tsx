// Masterworks: ten contemplative concept spaces for the Black Mountain Ranch proposal (L66-04), built in the public
// black-mountain-spatial repository and fetched at a pinned commit by scripts/assets/import-masterworks.mjs. The eleventh, the
// Temple of Resonance (L71-01), is made here (scripts/assets/resonance-temple-generator.mjs) and has no place on the land.
// Two places are named and held: AGENTS.md rule 3 allows nothing to be shown without a written cultural permission.
import {Component, useEffect, useMemo, useState, type ReactNode} from 'react';
import {Link, useSearchParams} from 'react-router-dom';
import MasterworkView from './MasterworkView';
import {resolveSpace, ROOT, type Manifest, type Space} from './spaces';
import {explored, PLANTS} from './sanctuary';
import {useKept} from './useKept';

const link = 'inline-flex min-h-11 items-center rounded-xl border border-[#d8b36a]/50 px-3 text-sm outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-[#3fd0c0]';
class Boundary extends Component<{children: ReactNode}, {failed: boolean}> {
  state = {failed: false}; static getDerivedStateFromError() { return {failed: true}; }
  render() { return this.state.failed ? <p role="alert" className="rounded-2xl border border-[#eacc88]/40 p-4 text-sm">The 3D space did not open on this device. The drawings and notes below still work.</p> : this.props.children; }
}
function Detail({s}: {s: Space}) {
  const [draw, setDraw] = useState<'plan' | 'section'>('plan'), a = s.acoustics;
  const notes: [string, string][] = [['Geometry', s.geometry], ['Arrival', s.arrival], ['Light', s.light], ['Sound', s.sound], ['Land', s.land], ['Materials', s.materials], ['Origin', s.origin_note]];
  return <section aria-label="About this space" className="mt-6 grid gap-6 lg:grid-cols-2">
    <dl className="space-y-3 text-sm leading-relaxed">{notes.map(([k, v]) => <div key={k}><dt className="text-[#eacc88]">{k}</dt><dd className="text-[#e4dccb]">{v}</dd></div>)}
      <div><dt className="text-[#eacc88]">Numbers</dt><dd className="text-[#e4dccb]">{s.top_m} m to the top{s.seats ? ` · ${s.seats} seats` : ''} · {s.site ? <>{s.site.territory}, {s.site.slope_pct}% average slope{s.site.archaeology_sensitive ? ' · mapped as archaeologically sensitive' : ''}</> : 'no place on the land'}.{a && ` Estimated echo ${a.rt60_500hz_s_empty} s empty, ${a.rt60_500hz_s_occupied} s with ${a.occupied_people} people. This is a formula, not a measurement.`}</dd></div></dl>
    <figure><div role="group" aria-label="Drawing" className="mb-2 flex gap-2">{(['plan', 'section'] as const).map((d) => <button key={d} type="button" aria-pressed={draw === d} className={link + ' capitalize aria-pressed:bg-[#d8b36a] aria-pressed:text-[#0b2a25]'} onClick={() => setDraw(d)}>{d}</button>)}</div>
      <img src={`${ROOT}${s.slug}-${draw}.svg`} alt={`${s.name}, ${draw} cut from the 3D model`} className="max-h-[70vh] w-full rounded-2xl bg-[#fbf8f1] object-contain"/></figure>
  </section>;
}
export default function Masterworks() {
  const [m, setM] = useState<Manifest | null>(null), [failed, setFailed] = useState(false), [attempt, setAttempt] = useState(0), [params, setParams] = useSearchParams(), asked = params.get('space');
  useEffect(() => { let live = true; setFailed(false); fetch(ROOT + 'manifest.json', attempt ? {cache: 'reload'} : undefined).then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then((v: Manifest) => { if (live) setM(v); }).catch(() => { if (live) setFailed(true); }); return () => { live = false; }; }, [attempt]);
  const slug = useMemo(() => (m ? resolveSpace(asked, m.spaces) : null), [m, asked]), s = m?.spaces.find((q) => q.slug === slug) ?? null, keeper = useKept(m?.spaces);
  const full = (q: Space) => { const e = explored(keeper.kept, q); return e.of > 0 && e.found === e.of; };
  const open = (to: string | null) => { const n = new URLSearchParams(params); if (to) n.set('space', to); else n.delete('space'); setParams(n); window.scrollTo({top: 0}); };
  return <main className="min-h-screen bg-[#0a2420] text-[#f3ead6]"><div className="mx-auto max-w-7xl px-4 pb-24 pt-24">
    <header className="mb-6"><p className="text-xs text-[#eacc88]">Black Mountain Ranch proposal · concept designs</p>
      <h1 className="mt-1 font-serif text-3xl md:text-5xl">{s ? s.name : 'Masterworks'}</h1>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#e4dccb] md:text-base">{s ? s.idea : 'Eleven quiet places shaped by geometry. Walk in, take the tour, move the sun, listen. With a headset you can stand inside them.'}</p>
      {!s && <p className="mt-2 max-w-3xl text-xs text-[#b7c9c3]">Nothing here is surveyed, engineered, permitted or built. Map positions are candidates found by a script.</p>}
      <nav aria-label="Journey" className="mt-4 flex flex-wrap gap-2">{s ? <button type="button" className={link} data-testid="masterworks-return" onClick={() => open(null)}>All masterworks</button> : <Link className={link} to="/worlds/sacred">Sacred Collection</Link>}<Link className={link} to="/worlds/black-mountain">Black Mountain map</Link><Link className={link} to="/worlds/living-earth">Return to Living Earth</Link></nav></header>
    {failed && <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-[#eacc88]/40 p-4"><span>The collection did not load. Check your connection and try again.</span><button type="button" className={link} onClick={() => setAttempt((n) => n + 1)}>Try again</button></div>}
    {!m && !failed && <p role="status" className="text-sm text-[#b7c9c3]">Loading the collection…</p>}
    {m && asked && !slug && <p role="status" className="mb-4 rounded-xl border border-[#eacc88]/40 p-3 text-sm">That link was not recognised, so here is the whole collection.</p>}
    {s && <><Boundary key={keeper.scope+':'+s.slug}><MasterworkView space={s} keeper={keeper} about={<Detail s={s}/>} onReturn={() => open(null)}/></Boundary></>}
    {m && !s && <><p className="mb-4 text-sm text-[#d9d2bf]" data-testid="masterworks-progress">{m.spaces.filter(full).length} of {m.spaces.length} spaces fully explored · {keeper.kept.plants.length} of {Object.keys(PLANTS).length} plants noticed</p><ul aria-label="Masterworks" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{m.spaces.map((q) => <li key={q.slug}><button type="button" data-testid={'masterwork-card-' + q.slug} onClick={() => open(q.slug)} className="flex h-full w-full flex-col overflow-hidden rounded-2xl border border-[#d8b36a]/30 text-left outline-none hover:border-[#d8b36a] focus-visible:ring-2 focus-visible:ring-[#3fd0c0]">
        <img src={`${ROOT}${q.slug}-section.svg`} alt="" loading="lazy" className="h-44 w-full bg-[#fbf8f1] object-cover object-top"/><span className="p-4"><span className="block font-serif text-xl">{q.name}</span>{full(q) && <span className="block text-xs text-[#eacc88]">Explored</span>}{q.placed === false && <span className="mt-1 block text-xs text-[#eacc88]">Concept, not placed</span>}<span className="mt-1 block text-sm leading-relaxed text-[#d9d2bf]">{q.idea}</span></span></button></li>)}</ul>
      <section aria-label="Held for consultation" className="mt-8 rounded-2xl border border-[#eacc88]/40 p-4"><h2 className="font-serif text-xl">Held for consultation</h2><p className="mt-1 text-sm text-[#d9d2bf]">These two places are named in the vision. Nothing is designed or shown until the nations concerned have been asked and have agreed in writing.</p><ul className="mt-3 space-y-2 text-sm">{m.held.map((h) => <li key={h.id}><b>{h.name}.</b> {h.why}</li>)}</ul></section></>}
  </div></main>;
}
