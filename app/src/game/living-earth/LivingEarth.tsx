// Living Earth (V17): the hub for the ten gameplay activities.
// Practice progress lives on this device per account; verified progress is shown separately, read from Playground.
import {useEffect, useMemo, useState} from 'react';
import {Link, useSearchParams} from 'react-router-dom';
import {PageHeader} from '../../theme/PageHeader';
import {Button} from '../../shared/ui/button';
import {useIdentity} from '../../plugs/identity';
import {useVerifiedProgress} from '../../shared/hooks/useVerifiedProgress';
import {campaignKey, readCampaign} from '../sanctuary-campaign';
import {fieldChecks, fieldMissions, fieldPacket} from '../field-missions';
import {catalog, designActivities, designActivity} from './activities';
import {evaluate, newDesign, type DesignState} from './design';
import {DesignBoard, freshSeed} from './DesignBoard';
import {cards, CARDS_GOAL, landmarks} from './knowledge';
import {entries, entryStatus, progressLine, START_HERE, type Entry, type Status} from './hub';
import {emptySave, PRACTICE_NOTICE, readSave, record, resume, writeSave, type LivingEarthSave} from './progress';

const store = () => { try { return typeof window === 'undefined' ? null : window.localStorage; } catch { return null; } };
const badge: Record<Status, string> = {new: 'Not started', started: 'In progress', complete: 'Complete'};

export default function LivingEarth() {
  const {session} = useIdentity();
  const scope = session?.user.id ?? 'guest';
  const [save, setSave] = useState<LivingEarthSave>(() => readSave(store(), scope));
  const [kept, setKept] = useState(true);
  const [params, setParams] = useSearchParams();
  const playing = designActivity(params.get('play') ?? '');
  const [design, setDesign] = useState<DesignState | null>(null);
  const campaign = useMemo(() => { try { return readCampaign(campaignKey(scope)); } catch { return null; } }, [scope]);

  // A different account on this device gets its own progress, never the previous one's.
  useEffect(() => { setSave(readSave(store(), scope)); }, [scope]);
  useEffect(() => {
    if (!playing) { setDesign(null); return; }
    setDesign(resume(playing, readSave(store(), scope)) ?? newDesign(playing, freshSeed()));
  }, [playing, scope]);

  function commit(next: LivingEarthSave) { setSave(next); setKept(writeSave(store(), scope, next)); }
  function onDesign(s: DesignState) { if (!playing) return; commit(record(readSave(store(), scope), playing, s, evaluate(playing, catalog, s))); }
  const open = (id: string) => { setParams({play: id}); window.scrollTo?.({top: 0}); };

  return <main className="min-h-screen bg-background"><PageHeader/>
    <div className="mx-auto max-w-6xl space-y-5 px-4 pb-24 pt-24">
      {!kept && <p role="alert" className="rounded-lg border border-amber-600 p-3 text-sm">This browser is not keeping saved progress. You can still play; your progress lasts until you leave this page.</p>}
      {playing && design
        ? <DesignBoard key={playing.id + ':' + design.seed + ':' + (design.complete ? 1 : 0) + ':' + scope} activity={playing} initial={design} onChange={onDesign} onExit={() => setParams({})}/>
        : <Hub save={save} campaign={campaign} onOpen={open} onSave={commit}/>}
    </div>
  </main>;
}

function Hub({save, campaign, onOpen, onSave}: {save: LivingEarthSave; campaign: ReturnType<typeof readCampaign> | null; onOpen: (id: string) => void; onSave: (s: LivingEarthSave) => void}) {
  const statuses = entries.map(e => entryStatus(e, save, campaign));
  const anything = statuses.some(s => s !== 'new');
  const done = statuses.filter(s => s === 'complete').length;
  return <>
    <header className="lemuria-portal-hero rounded-2xl p-6">
      <p className="text-xs uppercase tracking-widest text-[#e6cc94]">Living Earth · ten activities</p>
      <h1 className="mt-2 text-3xl font-semibold">Read the land. Restore it. Make it yours.</h1>
      <p className="mt-2 max-w-3xl">Short design challenges with clear goals, many right answers and new land every time you want it. Play at your own pace: no timers, no streaks and nothing to buy.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button onClick={() => onOpen(anything ? (designActivities.find(a => entryStatus(entries.find(e => e.id === a.id)!, save, campaign) === 'started')?.id ?? START_HERE) : START_HERE)}>
          {anything ? 'Continue playing' : 'Start here: read the watershed (5 min)'}
        </Button>
      </div>
      <p className="mt-3 text-sm">{done} of {entries.length} activities complete · {PRACTICE_NOTICE}</p>
    </header>

    {!save.welcomed && <section className="rounded-xl border p-4" aria-label="How to play">
      <h2 className="font-semibold">How to play</h2>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
        <li><strong>Pick a tool</strong> — Look, Clear, or an element like a swale or a bench.</li>
        <li><strong>Tap the land</strong> to place it. Keyboard: arrow keys move, Enter places.</li>
        <li><strong>Meet the goals</strong> on the right. Each goal you reach is saved as a checkpoint.</li>
        <li>Stuck? <strong>Hint</strong> suggests a next step. <strong>Undo</strong> and <strong>Reset land</strong> are always there.</li>
      </ol>
      <Button className="mt-3" variant="outline" onClick={() => onSave({...save, welcomed: true})}>Got it</Button>
    </section>}

    <section aria-label="Activities" className="grid gap-3 sm:grid-cols-2">
      {entries.map((e, k) => <ActivityCard key={e.id} entry={e} status={statuses[k]} line={progressLine(e, save)} onOpen={onOpen}/>)}
    </section>

    <Journal save={save}/>
    <Landmarks save={save}/>
    <Prepare save={save} onSave={onSave}/>
    <Verified/>
  </>;
}

function ActivityCard({entry: e, status, line, onOpen}: {entry: Entry; status: Status; line: string; onOpen: (id: string) => void}) {
  const action = e.kind === 'design' ? <Button size="sm" onClick={() => onOpen(e.id)}>{status === 'new' ? 'Play' : status === 'complete' ? 'Play again' : 'Continue'}</Button>
    : e.kind === 'route' ? <Button size="sm" asChild><Link to={e.to!}>Go to the courtyard</Link></Button>
    : <Button size="sm" variant="outline" asChild><a href={'#' + e.id}>Open</a></Button>;
  return <article className="flex flex-col gap-2 rounded-xl border bg-card p-4" aria-label={e.n + '. ' + e.title}>
    <div className="flex items-start justify-between gap-2">
      <h2 className="font-semibold"><span className="text-muted-foreground">{e.n}.</span> {e.title}</h2>
      <span className={'shrink-0 rounded-full border px-2 py-0.5 text-xs ' + (status === 'complete' ? 'border-emerald-700 bg-emerald-700 text-white' : status === 'started' ? 'border-amber-600' : '')}>{status === 'complete' ? '✓ ' : ''}{badge[status]}</span>
    </div>
    <p className="text-sm">{e.blurb}</p>
    <p className="text-xs text-muted-foreground">{e.minutes}{line ? ' · ' + line : ''}</p>
    <div className="mt-auto">{action}</div>
  </article>;
}

function Journal({save}: {save: LivingEarthSave}) {
  return <section id="knowledge" className="rounded-xl border p-4 scroll-mt-24" aria-label="Knowledge journal">
    <h2 className="font-semibold">Knowledge journal · {save.cards.length} of {cards.length}</h2>
    <p className="text-sm text-muted-foreground">Cards appear when you find a good pattern while designing. Collect {CARDS_GOAL} to complete this activity. The House of Wisdom lessons in the <Link className="underline" to="/portal">courtyard</Link> teach more.</p>
    <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map(c => { const have = save.cards.includes(c.id), from = designActivity(c.activity)?.title;
        return <li key={c.id} className={'rounded-lg border p-3 text-sm ' + (have ? '' : 'border-dashed text-muted-foreground')}>
          {have ? <><strong>{c.title}</strong><br/>{c.text}</> : <>Not found yet — look for it in <em>{from}</em>.</>}
        </li>; })}
    </ul>
  </section>;
}

function Landmarks({save}: {save: LivingEarthSave}) {
  return <section id="landmarks" className="rounded-xl border p-4 scroll-mt-24" aria-label="Hidden landmarks">
    <h2 className="font-semibold">Hidden landmarks · {save.landmarks.length} of {landmarks.length}</h2>
    <p className="text-sm text-muted-foreground">Every design land hides one landmark. Use Look on cells, or build right beside it, to uncover it. A new land hides it somewhere new.</p>
    <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {landmarks.map(l => <li key={l.id} className={'rounded-lg border p-3 text-sm ' + (save.landmarks.includes(l.id) ? '' : 'border-dashed text-muted-foreground')}>
        {save.landmarks.includes(l.id) ? <>✓ Found {l.label}</> : <>Hidden in <em>{l.title}</em></>}
      </li>)}
    </ul>
  </section>;
}

function Prepare({save, onSave}: {save: LivingEarthSave; onSave: (s: LivingEarthSave) => void}) {
  const p = save.prep, mission = fieldMissions.find(m => m.id === p.mission) ?? fieldMissions[0];
  const ready = p.checks.every(Boolean);
  function download() {
    const packet = fieldPacket(mission.id, p.checks);
    const u = URL.createObjectURL(new Blob([JSON.stringify(packet, null, 2)], {type: 'application/json'}));
    const l = document.createElement('a'); l.href = u; l.download = mission.id + '-preparation.json'; l.click();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
    onSave({...save, prep: {...p, prepared: true}});
  }
  return <section id="prepare" className="rounded-xl border p-4 scroll-mt-24 space-y-3" aria-label="Prepare a real-world contribution">
    <h2 className="font-semibold">Prepare a real-world contribution</h2>
    <p className="text-sm">Games here are practice. Real contributions happen on Playground, under a published mission, with permission and independent review. This checklist helps you get ready; it is not a submission and proves nothing by itself.</p>
    <label className="block text-sm">Mission
      <select className="mt-1 block w-full rounded border bg-background px-2 py-2" value={mission.id}
        onChange={e => onSave({...save, prep: {mission: e.target.value, checks: fieldChecks.map(() => false), prepared: false}})}>
        {fieldMissions.map(m => <option key={m.id} value={m.id}>{m.title}</option>)}
      </select>
    </label>
    <p className="text-xs text-muted-foreground">Permissions: {mission.permissions}</p>
    <fieldset className="space-y-2"><legend className="text-sm font-medium">Before any physical work</legend>
      {fieldChecks.map((c, k) => <label key={c} className="flex min-h-11 items-start gap-2 text-sm">
        <input type="checkbox" className="mt-1 h-5 w-5" checked={p.checks[k]} onChange={e => onSave({...save, prep: {...p, prepared: false, checks: p.checks.map((v, j) => (j === k ? e.target.checked : v))}})}/>{c}
      </label>)}
    </fieldset>
    <div className="flex flex-wrap gap-2">
      <Button disabled={!ready} onClick={download}>Download preparation notes</Button>
      <Button variant="outline" asChild><Link to={'/missions/' + mission.id + '?version=1'}>Open the mission on Playground</Link></Button>
    </div>
    {p.prepared && <p role="status" className="text-sm">Preparation notes saved to your device. Next: follow the mission on Playground; only a steward’s review there counts as verified.</p>}
  </section>;
}

function Verified() {
  const {data, error, connected, signedIn} = useVerifiedProgress();
  return <section className="rounded-xl border p-4" aria-label="Verified on Playground">
    <h2 className="font-semibold">Verified on Playground</h2>
    <p className="text-sm text-muted-foreground">Kept apart from practice on purpose. These numbers come only from Playground, after real evidence is independently reviewed. Nothing played on this page changes them.</p>
    {connected && data ? <p className="mt-2 text-sm">Verified XP <strong>{data.verifiedXp}</strong> · rank {data.rank} · {data.completedCount} verified missions</p>
      : <p className="mt-2 text-sm">{error || (signedIn ? 'Verified progress is not available right now.' : 'Sign in with Playground to see your verified progress here.')}</p>}
  </section>;
}

export {emptySave};
