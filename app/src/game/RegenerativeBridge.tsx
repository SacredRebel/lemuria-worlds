import {useState} from 'react';
import {Link, useSearchParams} from 'react-router-dom';
import {RegenerationJourney} from './RegenerationJourney';
import {ActivityPlayer} from './ActivityPlayer';
import {MissionLinks} from './MissionLinks';
import {BmrTwinPanel} from '../worlds/black-mountain/BmrTwinPanel';
import {Button} from '../shared/ui/button';
import {activityFor, domainLabels, worldPaths} from './world-paths';
import {startActivity, type PlayState} from './world-activities';

const learnedKey = 'lemuria-learned-activities-v1';
function readLearned(): string[] {
  try { const v = JSON.parse(localStorage.getItem(learnedKey) ?? '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 20) : []; } catch { return []; }
}
function saveLearned(ids: string[]) {
  try { localStorage.setItem(learnedKey, JSON.stringify(ids)); } catch { /* storage unavailable: progress stays in this tab */ }
}

export default function RegenerativeBridge() {
  // The address may name a world; the choice itself stays on this page. In the address it moved the game behind the menu.
  const [params] = useSearchParams(), [chosen, setChosen] = useState(params.get('world'));
  const worldId = worldPaths.some((p) => p.worldId === chosen) ? chosen! : worldPaths[0].worldId;
  const path = worldPaths.find((p) => p.worldId === worldId)!;
  const activity = activityFor(path)!;
  const [learned, setLearned] = useState<string[]>(readLearned);
  const [play, setPlay] = useState<PlayState>(startActivity);
  const [playing, setPlaying] = useState(false);
  function choose(id: string) { setChosen(id); setPlay(startActivity()); setPlaying(false); }
  function onPlay(s: PlayState) {
    setPlay(s);
    if (s.complete && !learned.includes(activity.id)) { const next = [...learned, activity.id]; setLearned(next); saveLearned(next); }
  }
  const done = learned.includes(activity.id), [why, setWhy] = useState(false);
  // A path of three stops: practise in a world, take it into the real world, see the land. The journey stays at the foot.
  return <main className="min-h-screen bg-background">
    <div className="mx-auto max-w-6xl space-y-4 px-4 pb-24 pt-24">
      <header className="lemuria-portal-hero rg-head">
        <h1 className="text-2xl font-semibold">From the seven worlds to real regeneration</h1>
        <p className="rg-why"><span>Practise, prepare, then do a real mission where you live.</span>
          <button type="button" className="lm-chip" aria-expanded={why} onClick={() => setWhy((o) => !o)}>Play · Learn · Regenerate</button></p>
        {why && <p role="note" className="text-sm">Practise in a virtual world, prepare safely, then take on an approved mission where you live. Real impact is counted only after an independent steward verifies your evidence.</p>}
      </header>
      <nav aria-label="Seven worlds" className="lm-tabs rg-worlds">
        {worldPaths.map((p) => <button key={p.worldId} type="button" onClick={() => choose(p.worldId)} aria-current={p.worldId === worldId || undefined} title={domainLabels[p.domain]}>
          {p.worldTitle}{learned.includes(p.activityId) && <span aria-label="learning done"> ✓</span>}
        </button>)}
      </nav>
      <ol className="rg-stops">
        <li data-done={done || undefined}><span className="rg-dot" aria-hidden="true">{done ? '✓' : 1}</span><div className="space-y-3">
          <p className="text-[12px] uppercase tracking-widest text-muted-foreground">Practise · {domainLabels[path.domain]}</p>
          <h2 className="text-xl font-semibold">{path.worldTitle}</h2>
          <p className="text-sm">{path.summary}</p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setPlaying(true)}>{done ? 'Practise again' : 'Start learning activity'}</Button>
            <Button asChild variant="outline"><Link to={'/worlds?world=' + path.worldId}>Enter the 3D world</Link></Button>
            {path.domain === 'community-design' || path.domain === 'architecture'
              ? <Button asChild variant="outline"><Link to="/world-builder?template=community">Design together in World Builder</Link></Button>
              : null}
          </div>
          <p className="text-xs text-muted-foreground">Learning progress is stored only on this device and is not evidence of physical work.</p>
          {playing && <ActivityPlayer activity={activity} state={play} onChange={onPlay} onClose={() => setPlaying(false)}/>}
        </div></li>
        <li><span className="rg-dot" aria-hidden="true">2</span><MissionLinks key={path.worldId} path={path} learned={done}/></li>
        <li><span className="rg-dot" aria-hidden="true">3</span><details className="rg-land"><summary>See it on the Black Mountain land</summary><BmrTwinPanel/></details></li>
      </ol>
      <RegenerationJourney current="/world-portal"/>
    </div>
  </main>;
}
