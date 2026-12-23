// Your character: the Playground editor opens in place from here; the linen looks and movements are this site's own.
import {Suspense, useRef, useState} from 'react';
import {Canvas} from '@react-three/fiber';
import {OrbitControls} from '@react-three/drei';
import {Link} from 'react-router-dom';
import {PageHeader} from '../theme/PageHeader';
import {PanelButton} from '../game/PlaygroundPanel';
import {Button} from '../shared/ui/button';
import {Character} from './Character';
import {useHumanAvatar} from './HumanAvatarContext';
import {defaultSelf} from './higher-self';
import type {PilotClip} from './avatar-pilot.mjs';
import {avatarClips, hasSavedLook, lemurianLooks, readLook, type LookId} from './wardrobe';

export default function AvatarStudio() {
  const {model, loading, error, loadLook} = useHumanAvatar();
  const [pendingLook, setPendingLook] = useState<LookId | null>(null);
  // The provider's accepted model is authoritative, including bootstrap and rollback.
  const acceptedLook = lemurianLooks.find(l => l.url.split('/').pop() === model?.name)?.id;
  const look = pendingLook ?? acceptedLook ?? (hasSavedLook() ? readLook() : null);
  const [clip, setClip] = useState<PilotClip>('Idle');
  const [notice, setNotice] = useState('');
  const selection = useRef(0);
  async function choose(id: LookId) {
    const request = ++selection.current;
    setPendingLook(id); setNotice('Loading ' + id + ' look…');
    const accepted = await loadLook(id);
    if (request !== selection.current) return;
    setPendingLook(null);
    setNotice(accepted ? 'Your traveler will enter every world in this look.' : 'Look not changed.');
  }
  return <main className="min-h-screen bg-background"><PageHeader/>
    <div className="mx-auto max-w-6xl space-y-4 px-4 pb-24 pt-24">
      <header>
        <p className="text-[12px] uppercase tracking-widest text-muted-foreground">Lemuria avatar pack</p>
        <p className="mt-1 max-w-3xl text-sm">Natural linen on Playground's portable human body, with 13 movements and facial expression. Choose a look, try the movements, then walk into the Sanctuary.</p>
      </header>
      <section className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="h-[62dvh] min-h-[320px] overflow-hidden rounded-2xl border bg-[#e9e2cf]" data-testid="avatar-stage">
          <Canvas camera={{position: [0, 1.5, 3.4], fov: 38}} shadows dpr={[1, 1.75]}>
            <hemisphereLight args={['#fff7e6', '#6b5a3c', 0.9]}/>
            <directionalLight position={[3, 5, 3]} intensity={1.6} castShadow/>
            <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[2.2, 48]}/><meshStandardMaterial color="#cdbf9c"/></mesh>
            <Suspense fallback={null}><Character appearance={defaultSelf} animated worldAction={clip}/></Suspense>
            <OrbitControls target={[0, 1, 0]} minDistance={1.6} maxDistance={6} enablePan={false}/>
          </Canvas>
        </div>
        <aside className="space-y-4">
          <PanelButton kind="character" className="lm-button w-full">Body, colours and outfit</PanelButton>
          <fieldset className="space-y-2 rounded-xl border bg-card p-3">
            <legend className="px-1 text-sm font-medium">Look</legend>
            {lemurianLooks.map((l) => <label key={l.id} className="flex items-center gap-2 text-sm">
              <input type="radio" name="look" checked={look === l.id} onChange={() => void choose(l.id)}/>{l.label}
            </label>)}
            <p role="status" className="text-xs text-muted-foreground">{loading ? 'Loading model…' : error || notice || (model ? 'Model ready' : 'Preparing your traveler…')}</p>
            {model && !loading && <p data-testid="avatar-loaded-model" className="text-xs text-muted-foreground">{model.name} · {model.animations.length} clips</p>}
          </fieldset>
          <fieldset className="rounded-xl border bg-card p-3">
            <legend className="px-1 text-sm font-medium">Movement</legend>
            <div className="flex flex-wrap gap-2">
              {avatarClips.map((c) => <Button key={c} size="sm" variant={clip === c ? 'default' : 'outline'} aria-pressed={clip === c} onClick={() => setClip(c as PilotClip)}>{c}</Button>)}
            </div>
          </fieldset>
          <p className="text-xs text-muted-foreground">Generic characters, not a likeness of any member. Body, face and rig: Microsoft Rocketbox (MIT). Linen and motion: original Lemuria work. Jewellery is waiting for the owner's redistribution approval.</p>
          <Button asChild className="w-full"><Link to="/sanctuary">Walk into the Sanctuary</Link></Button>
        </aside>
      </section>
    </div>
  </main>;
}
