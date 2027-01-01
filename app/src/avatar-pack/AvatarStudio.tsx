// Your character: the Playground editor opens in place from here; the linen looks and movements are this site's own.
import {Suspense, lazy, useEffect, useRef, useState, useSyncExternalStore} from 'react';
import {Canvas} from '@react-three/fiber';
import {OrbitControls} from '@react-three/drei';
import {Link} from 'react-router-dom';
import {PlaygroundLink} from '../plugs/playground-links';
import {Button} from '../shared/ui/button';
import {Character} from './Character';
import {oldWalker} from './old-walker';
import {useHumanAvatar} from './HumanAvatarContext';
import {defaultSelf} from './higher-self';
import type {PilotClip} from './avatar-pilot.mjs';
import {avatarClips, hasSavedLook, lemurianLooks, readLook, type LookId} from './wardrobe';

import {noteBody} from './chosen-character';
import {defaultLook, lookFor, lookLimits, people, personOf, readPersonLook, savePersonLook, tones, watchPersonLook, type PersonLook} from './people';
const MovementCourse = lazy(() => oldWalker() ? import('./MovementCourse') : import('./PracticeCourse'));
const MovesPage = lazy(() => import('./MovesPage'));
const Activities = lazy(() => import('./Activities'));
const Skyride = lazy(() => import('./Skyride'));

export default function AvatarStudio() {
  const {model, loading, error, loadLook, importStock} = useHumanAvatar();
  const [pendingLook, setPendingLook] = useState<LookId | null>(null);
  // The provider's accepted model is authoritative, including bootstrap and rollback.
  const acceptedLook = lemurianLooks.find(l => l.url.split('/').pop() === model?.name)?.id;
  const look = pendingLook ?? acceptedLook ?? (hasSavedLook() ? readLook() : null);
  const [clip, setClip] = useState<PilotClip>('Idle');
  const [notice, setNotice] = useState('');
  const selection = useRef(0), stage = useRef<HTMLDivElement>(null);
  useSyncExternalStore(watchPersonLook, readPersonLook);
  const [room, setRoom] = useState<'mirror' | 'course' | 'moves' | 'acts' | 'fly'>(() => { const q = new URLSearchParams(window.location.search); return q.has('course') ? 'course' : q.has('moves') ? 'moves' : q.has('activities') ? 'acts' : q.has('fly') ? 'fly' : 'mirror'; }), course = room !== 'mirror';
  // The wheel belongs to the page this stands in; with Ctrl, or two fingers, it brings the character closer.
  useEffect(() => { const s = stage.current; if (!s) return; const on = (e: WheelEvent) => { if (!e.ctrlKey) e.stopPropagation(); }; s.addEventListener('wheel', on, true); return () => s.removeEventListener('wheel', on, true); }, [course]);
  const person = personOf(model?.stockId), dressed: PersonLook = person ? lookFor(person.id) : readPersonLook() ?? defaultLook(people[0].id);
  const shown = model ? avatarClips.filter((c) => !person || model.animations.includes(c)) : avatarClips;
  useEffect(() => { if (person && !model?.animations.includes(clip)) setClip('Idle'); }, [person, model, clip]);
  async function become(id: string) { selection.current++; setPendingLook(null); setNotice(''); savePersonLook(lookFor(id)); noteBody(id); await importStock(id); }
  const wear = (part: Partial<PersonLook>) => savePersonLook({...dressed, ...part});
  async function choose(id: LookId) {
    const request = ++selection.current;
    setPendingLook(id); setNotice('Getting the ' + id + ' look…');
    const accepted = await loadLook(id);
    if (request !== selection.current) return;
    setPendingLook(null);
    setNotice(accepted ? 'Your traveler will enter every world in this look.' : 'Look not changed.');
  }
  return <main className="min-h-screen bg-background">
    <div className="mx-auto max-w-6xl space-y-4 px-4 pb-24 pt-24">
      <header>
        <p className="text-[12px] uppercase tracking-widest text-muted-foreground">Your character</p>
        <p className="mt-1 max-w-3xl text-sm">Wear natural linen, or be one of ten people who move and speak like a person. Choose who to be, dress them, then try the movement course.</p>
      </header>
      <section className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        {course ? <Suspense fallback={<p role="status">Opening…</p>}>{room === 'course' ? <MovementCourse look={dressed}/> : room === 'acts' ? <Activities look={dressed}/> : room === 'fly' ? <Skyride look={dressed}/> : <MovesPage look={dressed}/>}</Suspense> : <div ref={stage} className="h-[62dvh] min-h-[320px] overflow-hidden rounded-2xl border bg-[#e9e2cf]" data-testid="avatar-stage">
          <Canvas camera={{position: [0, 1.5, 3.4], fov: 38}} shadows dpr={[1, 1.75]}>
            <hemisphereLight args={['#fff7e6', '#6b5a3c', 0.9]}/>
            <directionalLight position={[3, 5, 3]} intensity={1.6} castShadow/>
            <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[2.2, 48]}/><meshStandardMaterial color="#cdbf9c"/></mesh>
            <Suspense fallback={null}><Character appearance={defaultSelf} animated worldAction={clip}/></Suspense>
            <OrbitControls target={[0, 1, 0]} minDistance={1.6} maxDistance={6} enablePan={false}/>
          </Canvas>
        </div>}
        <aside className="space-y-4">
          <PlaygroundLink page="character" className="lm-button w-full">Body, colours and outfit</PlaygroundLink>
          <Button className="w-full" variant="outline" aria-pressed={room === 'course'} onClick={() => setRoom((v) => v === 'course' ? 'mirror' : 'course')}>{room === 'course' ? 'Back to the mirror' : 'Try the movement course'}</Button>
          <Button className="w-full" variant="outline" aria-pressed={room === 'moves'} onClick={() => setRoom((v) => v === 'moves' ? 'mirror' : 'moves')}>{room === 'moves' ? 'Back to the mirror' : 'See every move'}</Button>
          <fieldset className="space-y-3 rounded-xl border bg-card p-3" data-testid="people-wardrobe">
            <legend className="px-1 text-sm font-medium">People</legend>
            <div className="flex flex-wrap gap-2">{people.map((p) => <Button key={p.id} size="sm" disabled={loading} variant={person?.id === p.id ? 'default' : 'outline'} aria-pressed={person?.id === p.id} onClick={() => void become(p.id)}>{p.label}</Button>)}</div>
            {person && <fieldset disabled={loading} className="space-y-3">
              <Swatches label="Skin" tones={tones.skin} value={dressed.skin} pick={(skin) => wear({skin})}/>
              <Swatches label="Hair" tones={tones.hair} value={dressed.hair} pick={(hair) => wear({hair})}/>
              <Swatches label="Top" tones={tones.cloth} value={dressed.top} pick={(top) => wear({top})}/>
              <Swatches label="Trousers or skirt" tones={tones.cloth} value={dressed.bottom} pick={(bottom) => wear({bottom})}/>
              <label className="block text-sm">Height {dressed.height.toFixed(2)} m<input className="block w-full" type="range" min={lookLimits.height[0]} max={lookLimits.height[1]} step={.01} value={dressed.height} onChange={(e) => wear({height: Number(e.target.value)})}/></label>
              <label className="block text-sm">Build<input className="block w-full" type="range" min={lookLimits.build[0]} max={lookLimits.build[1]} step={.05} value={dressed.build} aria-valuetext={dressed.build < -.1 ? 'slim' : dressed.build > .35 ? 'heavy' : 'medium'} onChange={(e) => wear({build: Number(e.target.value)})}/></label>
              <Button size="sm" variant="ghost" onClick={() => savePersonLook(defaultLook(person.id))}>As they came</Button>
            </fieldset>}
          </fieldset>
          <fieldset className="space-y-2 rounded-xl border bg-card p-3">
            <legend className="px-1 text-sm font-medium">Look</legend>
            {lemurianLooks.map((l) => <label key={l.id} className="flex items-center gap-2 text-sm">
              <input type="radio" name="look" checked={look === l.id} onChange={() => void choose(l.id)}/>{l.label}
            </label>)}
            <p role="status" className="text-xs text-muted-foreground">{loading ? 'Getting dressed…' : error || notice || (model ? 'Ready' : 'Preparing your traveler…')}</p>
            {model && !loading && <p data-testid="avatar-loaded-model" aria-hidden className="sr-only">{/* for the checks; a player has no use for a file name */}{model.name} · {model.animations.length} clips</p>}
          </fieldset>
          <fieldset className="rounded-xl border bg-card p-3">
            <legend className="px-1 text-sm font-medium">Movement</legend>
            <div className="flex flex-wrap gap-2">
              {shown.map((c) => <Button key={c} size="sm" variant={clip === c ? 'default' : 'outline'} aria-pressed={clip === c} onClick={() => setClip(c as PilotClip)}>{c === 'HeartGreeting' ? 'Heart greeting' : c}</Button>)}
            </div>
          </fieldset>
          <p className="text-xs text-muted-foreground">These characters show nobody in particular. Their bodies and faces come from Microsoft Rocketbox (MIT licence); linen and movement are made for Lemuria. Jewellery comes once its owner agrees.</p>
          <Button asChild className="w-full"><Link to="/sanctuary">Walk into the Sanctuary</Link></Button>
        </aside>
      </section>
    </div>
  </main>;
}

function Swatches({label, tones: list, value, pick}: {label: string; tones: readonly string[]; value: string | null; pick: (v: string | null) => void}) {
  return <div role="group" aria-label={label}><p className="text-xs text-muted-foreground">{label}</p><div className="flex flex-wrap gap-1.5">
    <button type="button" className="h-9 rounded-full border px-3 text-xs aria-pressed:ring-2 aria-pressed:ring-offset-1" aria-pressed={value === null} onClick={() => pick(null)}>Own</button>
    {list.map((c, i) => <button key={c} type="button" aria-label={`${label} ${i + 1}`} aria-pressed={value === c} className="h-9 w-9 rounded-full border aria-pressed:ring-2 aria-pressed:ring-offset-1" style={{background: c}} onClick={() => pick(c)}/>)}
  </div></div>;
}
