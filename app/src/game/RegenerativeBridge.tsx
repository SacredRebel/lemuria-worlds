import {useState} from 'react';
import {Link, useSearchParams} from 'react-router-dom';
import {PageHeader} from '../theme/PageHeader';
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
  const [params, setParams] = useSearchParams();
  const worldId = worldPaths.some((p) => p.worldId === params.get('world')) ? params.get('world')! : worldPaths[0].worldId;
  const path = worldPaths.find((p) => p.worldId === worldId)!;
  const activity = activityFor(path)!;
  const [learned, setLearned] = useState<string[]>(readLearned);
  const [play, setPlay] = useState<PlayState>(startActivity);
  const [playing, setPlaying] = useState(false);
  function choose(id: string) { setParams({world: id}); setPlay(startActivity()); setPlaying(false); }
  function onPlay(s: PlayState) {
    setPlay(s);
    if (s.complete && !learned.includes(activity.id)) { const next = [...learned, activity.id]; setLearned(next); saveLearned(next); }
  }
  const done = learned.includes(activity.id);
  return <main className="min-h-screen bg-background"><PageHeader/>
    <div className="mx-auto max-w-6xl space-y-5 px-4 pb-24 pt-24">
      <header className="lemuria-portal-hero rounded-2xl p-6">
        <p className="text-[12px] uppercase tracking-widest text-[#e6cc94]">Play · Learn · Regenerate</p>
        <h1 className="mt-2 text-3xl font-semibold">From the seven worlds to real regeneration</h1>
        <p className="mt-2 max-w-3xl">Practise in a virtual world, prepare safely, then take on an approved mission where you live. Real impact is counted only after an independent steward verifies your evidence.</p>
      </header>
      <nav aria-label="Seven worlds" className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        {worldPaths.map((p) => <button key={p.worldId} onClick={() => choose(p.worldId)} aria-pressed={p.worldId === worldId}
          className={'rounded-xl border p-3 text-left text-sm ' + (p.worldId === worldId ? 'bg-[#173e36] text-white' : 'bg-card hover:bg-accent')}>
          <strong className="block">{p.worldTitle}</strong>
          <span className="text-xs">{domainLabels[p.domain]}</span>
          {learned.includes(p.activityId) && <span className="mt-1 block text-xs">✓ learning done</span>}
        </button>)}
      </nav>
      <section className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3 rounded-xl border bg-card p-4">
          <p className="text-[12px] uppercase tracking-widest text-muted-foreground">{domainLabels[path.domain]}</p>
          <h2 className="text-2xl font-semibold">{path.worldTitle}</h2>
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
        </div>
        <MissionLinks key={path.worldId} path={path} learned={done}/>
      </section>
      <BmrTwinPanel/>
      <RegenerationJourney current="/world-portal"/>
    </div>
  </main>;
}
