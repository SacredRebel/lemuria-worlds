// The optional things to do in a masterwork, under the one 3D view: be guided, look at the planting, breathe, write a
// private note, sit with others, or have it all go quiet. The view owns the walking; this owns words and buttons.
import {useEffect, useState, type ReactNode} from 'react';
import {BREATHS, breathAt, explored, NOTE_MAX, PACES, PLANTS, PROMPTS, type Pace, type PlantId} from './sanctuary';
import type {Space} from './spaces';
import type {Keeper} from './useKept';

export type BreathRun = {start: number; pace: Pace; together: boolean; at: [number, number, number]};
export const btn = 'inline-flex min-h-11 items-center justify-center rounded-xl border border-[#d8b36a]/50 px-3 text-sm outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-[#3fd0c0] disabled:opacity-50 aria-pressed:bg-[#d8b36a] aria-pressed:text-[#0b2a25]';

/** The rhythm in words, over the view. Only the word is announced, so a screen reader is not read a countdown. */
export function BreathLine({run, onDone}: {run: BreathRun; onDone: () => void}) {
  const [b, setB] = useState(() => breathAt(0, run.pace));
  useEffect(() => { const t = window.setInterval(() => { const n = breathAt((Date.now() - run.start) / 1000, run.pace); if (!run.together && n.count >= BREATHS) onDone(); else setB(n); }, 200); return () => window.clearInterval(t); }, [run, onDone]);
  return <p data-testid="masterwork-breath" className="pointer-events-none absolute inset-x-0 bottom-16 text-center font-serif text-2xl text-[#fff6df] [text-shadow:0_1px_8px_#000]"><span role="status">{b.word}</span> <span aria-hidden="true" className="tabular-nums">{b.left}</span></p>;
}

function Part({title, children}: {title: string; children: ReactNode}) { return <section aria-label={title} className="space-y-2 rounded-2xl border border-[#d8b36a]/30 p-3"><h2 className="font-serif text-lg">{title}</h2>{children}</section>; }

function Note({slug, name, keeper}: {slug: string; name: string; keeper: Keeper}) {
  const saved = keeper.kept.notes[slug] ?? '', [text, setText] = useState(saved), [said, setSaid] = useState('');
  useEffect(() => { setText(saved); }, [saved]);
  const prompt = PROMPTS[[...slug].reduce((n, c) => n + c.charCodeAt(0), 0) % PROMPTS.length];
  const save = (note: string) => { keeper.mark(slug, {note}); setSaid(note.trim() ? 'Note kept.' : 'Note deleted.'); };
  return <><label className="block text-sm">{prompt}<textarea value={text} maxLength={NOTE_MAX} rows={3} aria-label={'Your note about ' + name} data-testid="masterwork-note" onChange={(e) => { setText(e.target.value); setSaid(''); }} className="mt-2 block w-full rounded-xl border border-[#d8b36a]/50 bg-black/25 p-2 text-base outline-none focus-visible:ring-2 focus-visible:ring-[#3fd0c0]"/></label>
    <div className="flex flex-wrap items-center gap-2"><button type="button" className={btn} disabled={!text.trim() || text.trim() === saved} onClick={() => save(text)}>Keep this note</button>{saved && <button type="button" className={btn} onClick={() => { setText(''); save(''); }}>Delete it</button>}<span role="status" className="text-xs text-[#b7c9c3]">{said}</span></div>
    <p className="text-xs text-[#b7c9c3]">Only on this device. It is never sent, not even to your account.</p></>;
}

export type Company = {inside: boolean; why: string; here: number; sitting: number};
export function SanctuaryPanel({space, keeper, plantsHere, plant, guide, sitting, breath, busy, company, onGuide, onStopGuide, onNotice, onSit, onBreathe, onStopBreath, onWave}: {
  space: Space; keeper: Keeper; plantsHere: readonly PlantId[]; plant: PlantId | null; guide: string | null; sitting: boolean; breath: BreathRun | null; /** In VR or not loaded: the walk is not this panel's to move. */ busy: boolean; company: Company;
  onGuide: () => string; onStopGuide: () => void; onNotice: (p: PlantId) => void; onSit: () => void; onBreathe: (pace: Pace, together: boolean) => void; onStopBreath: () => void; onWave: () => void}) {
  const {kept} = keeper, ex = explored(kept, space), seen = plantsHere.filter((p) => kept.plants.includes(p)), done = ex.found === ex.of && seen.length === plantsHere.length;
  const [pace, setPace] = useState<Pace>('even'), [read, setRead] = useState<PlantId | null>(null), [said, setSaid] = useState('');
  return <div className="grid gap-3 lg:grid-cols-2">
    <Part title="Explore">
      <p className="text-sm text-[#e4dccb]" data-testid="masterwork-progress">{ex.found} of {ex.of} places{plantsHere.length > 0 && ` · ${seen.length} of ${plantsHere.length} plants noticed`}</p>
      <div className="flex flex-wrap items-center gap-2"><button type="button" className={btn} data-testid="masterwork-guide" disabled={busy || (done && !guide)} aria-pressed={!!guide} onClick={() => { if (guide) onStopGuide(); else setSaid(onGuide()); }}>{guide ? 'Stop walking' : done ? 'Everything here is found' : 'Guide me to the next one'}</button><span role="status" className="text-xs text-[#b7c9c3]">{guide ? 'Walking to ' + guide + '. Move to take over.' : said}</span></div>
      {!keeper.saving && <p role="status" className="text-xs text-[#eacc88]">This browser is not saving. What you find lasts until you close the page.</p>}
    </Part>
    {plantsHere.length > 0 && <Part title="Planting">
      <button type="button" className={btn} data-testid="masterwork-notice" disabled={!plant} onClick={() => { if (plant) { onNotice(plant); setRead(plant); } }}>{plant ? 'Look closer: ' + PLANTS[plant].name : 'Walk up to a bed to look closer'}</button>
      {read && <p role="status" className="text-sm leading-relaxed text-[#e4dccb]"><b>{PLANTS[read].name}.</b> {PLANTS[read].text}</p>}
      {seen.length > 0 && <div role="group" aria-label="Plants you noticed here" className="flex flex-wrap gap-2">{seen.map((p) => <button key={p} type="button" className={btn} aria-pressed={read === p} onClick={() => setRead(read === p ? null : p)}>{PLANTS[p].name}</button>)}</div>}
      <p className="text-xs text-[#b7c9c3]">Generic planting drawn for the concept. No species has been surveyed or chosen.</p>
    </Part>}
    <Part title="Breathe">
      <div role="group" aria-label="Pace" className="flex flex-wrap gap-2">{(Object.keys(PACES) as Pace[]).map((p) => <button key={p} type="button" className={btn} disabled={!!breath} aria-pressed={pace === p} onClick={() => setPace(p)}>{PACES[p].label} · {PACES[p].in} in, {PACES[p].out} out</button>)}</div>
      <div className="flex flex-wrap gap-2"><button type="button" className={btn} data-testid="masterwork-breathe" disabled={busy && !breath} aria-pressed={!!breath} onClick={() => (breath ? onStopBreath() : onBreathe(pace, false))}>{breath ? 'Stop' : 'Start breathing'}</button><button type="button" className={btn} data-testid="masterwork-sit" disabled={busy} aria-pressed={sitting} onClick={onSit}>{sitting ? 'Stand up' : 'Sit down'}</button></div>
      <p className="text-xs text-[#b7c9c3]">Only if you like. It ends after {BREATHS} breaths, or when you stop. If you feel dizzy, breathe the way you normally do. This is not medical care.</p>
    </Part>
    <Part title="Reflect"><Note key={keeper.scope + space.slug} slug={space.slug} name={space.name} keeper={keeper}/></Part>
    <div className="lg:col-span-2"><Part title="Together">
      {company.inside ? <><p role="status" data-testid="masterwork-company" className="text-sm text-[#e4dccb]">{company.here ? `${company.here} ${company.here === 1 ? 'other person is' : 'other people are'} here${company.sitting ? `, ${company.sitting} sitting` : ''}.` : 'Nobody else is in this place right now.'}</p><button type="button" className={btn} onClick={onWave}>Wave</button></>
        : <p data-testid="masterwork-company" className="text-sm text-[#e4dccb]">{company.why || 'Join a world with other people to see each other here.'} Two tabs do not meet in this place.</p>}
      <button type="button" className={btn} data-testid="masterwork-together" disabled={busy || !!breath} onClick={() => onBreathe('even', true)}>Breathe on the shared rhythm</button>
      <p className="text-xs text-[#b7c9c3]">This rhythm follows the clock, so two people who start it on two devices breathe in step. Nothing is sent, and it does not know who else is breathing.</p>
    </Part></div>
  </div>;
}
