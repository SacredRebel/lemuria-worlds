// V17 — the living Higher Self character studio. One page, one canvas, the canonical kit (13 clips, two linen
// bodies). Pick a starting character, adjust what you like, and walk into a world: designed to take under two minutes.
import {Suspense, useEffect, useMemo, useRef, useState, type ElementRef, type ReactNode} from 'react';
import {Canvas, useFrame, useThree} from '@react-three/fiber';
import {OrbitControls} from '@react-three/drei';
import {Link} from 'react-router-dom';
import {Vector3} from 'three';
import {PageHeader} from '../theme/PageHeader';
import {Button} from '../shared/ui/button';
import {Input} from '../shared/ui/input';
import {Character} from './Character';
import {useHumanAvatar} from './HumanAvatarContext';
import {useCharacter} from './CharacterContext';
import {useHigherSelf} from './useHigherSelf';
import {playground} from '../plugs/playground-auth';
import {useVerifiedProgress} from '../shared/hooks/useVerifiedProgress';
import {defaultSelf, validateSelf} from './higher-self';
import type {PilotClip} from './avatar-pilot.mjs';
import {avatarClips, lemurianLooks, readLook, type LookId} from './wardrobe';
import {
  accessories, applyPreset, aspirationPaths, cleanName, consentGroups, equip, equippedItems, expressions, eyeColors, hairColors, hairStyles, hairStylesFor,
  hex, inventory, outfits, personalColors, presets, skinTones, toggleAccessory, withdraw, withdrawAll, worldCatalogue, type ConsentGroup,
} from './character-profile';

type View = 'body' | 'face' | 'back';
const views: Record<View, {pos: Vector3; target: Vector3; label: string}> = {
  body: {pos: new Vector3(0, 1.25, 3.5), target: new Vector3(0, 0.95, 0), label: 'Full body'},
  face: {pos: new Vector3(0.15, 1.62, 1.05), target: new Vector3(0, 1.58, 0), label: 'Face'},
  back: {pos: new Vector3(0.6, 1.4, -2.9), target: new Vector3(0, 1.05, 0), label: 'Back'},
};
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

/** Comfortable studio camera: eases between framings (or snaps with reduced motion), never pans away, never flips. */
function StudioCamera({view, turn}: {view: View; turn: boolean}) {
  const camera = useThree(s => s.camera);
  const controls = useRef<ElementRef<typeof OrbitControls>>(null);
  const moving = useRef(true);
  const reduced = useMemo(reducedMotion, []);
  useEffect(() => { moving.current = true; }, [view]);
  useFrame((_, dt) => {
    const c = controls.current;
    if (!c || !moving.current) return;
    const goal = views[view], k = reduced ? 1 : 1 - Math.exp(-5 * Math.min(dt, 0.1));
    camera.position.lerp(goal.pos, k); c.target.lerp(goal.target, k); c.update();
    if (camera.position.distanceTo(goal.pos) < 0.005) moving.current = false;
  });
  return <OrbitControls ref={controls} makeDefault target={[0, 0.95, 0]} minDistance={0.7} maxDistance={6} enablePan={false} enableDamping dampingFactor={0.12}
    minPolarAngle={0.3} maxPolarAngle={Math.PI * 0.62} autoRotate={turn && !reduced} autoRotateSpeed={1.2} onStart={() => { moving.current = false; }}/>;
}

function Section({id, n, title, hint, children}: {id: string; n: number; title: string; hint?: string; children: ReactNode}) {
  return <section id={id} aria-labelledby={id + '-title'} className="scroll-mt-24 space-y-3 rounded-2xl border bg-card p-4">
    <header className="flex items-baseline gap-2"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground" aria-hidden>{n}</span>
      <div><h2 id={id + '-title'} className="text-base font-semibold">{title}</h2>{hint && <p className="text-xs text-muted-foreground">{hint}</p>}</div></header>
    {children}
  </section>;
}

function Swatches({label, list, value, onPick}: {label: string; list: readonly (readonly [string, string, string | null])[]; value: string; onPick: (id: string) => void}) {
  return <div role="group" aria-label={label} className="space-y-1">
    <p className="text-xs font-medium">{label} <span className="font-normal text-muted-foreground">· {list.find(([id]) => id === value)?.[1]}</span></p>
    <div className="flex flex-wrap gap-2">{list.map(([id, name, color]) => <button key={id} type="button" aria-label={label + ': ' + name} aria-pressed={value === id} title={name} onClick={() => onPick(id)}
      className={'h-9 w-9 rounded-full border-2 transition-transform focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ' + (value === id ? 'scale-110 border-foreground' : 'border-transparent hover:scale-105')}
      style={{background: color ?? 'repeating-linear-gradient(45deg,#e7dfcc 0 5px,#cfc3a6 5px 10px)'}}/>)}</div>
  </div>;
}

function Choice<T extends string>({label, options, value, onPick, disabled}: {label: string; options: readonly {id: T; label: string}[]; value: T; onPick: (id: T) => void; disabled?: (id: T) => boolean}) {
  return <div role="group" aria-label={label} className="space-y-1"><p className="text-xs font-medium">{label}</p>
    <div className="flex flex-wrap gap-2">{options.map(o => <Button key={o.id} type="button" size="sm" variant={value === o.id ? 'default' : 'outline'} aria-pressed={value === o.id} disabled={disabled?.(o.id)} onClick={() => onPick(o.id)}>{o.label}</Button>)}</div>
  </div>;
}

export default function AvatarStudio() {
  const {model, loading, error, loadLook} = useHumanAvatar();
  const {profile, update, scope, rememberDevice, setRememberDevice, consent, saveToAccount, forgetSaved, sessionCard, status} = useCharacter();
  const higher = useHigherSelf();
  const progress = useVerifiedProgress();
  const [pendingLook, setPendingLook] = useState<LookId | null>(null);
  // The provider's accepted model is authoritative, including bootstrap and rollback.
  const acceptedLook = lemurianLooks.find(l => l.url.split('/').pop() === model?.name)?.id;
  const look = pendingLook ?? acceptedLook ?? readLook();
  const [clip, setClip] = useState<PilotClip>('Idle');
  const [notice, setNotice] = useState('');
  const [view, setView] = useState<View>('body');
  const [turn, setTurn] = useState(false);
  const [groups, setGroups] = useState<ConsentGroup[]>(() => consent?.groups ?? []);
  const selection = useRef(0);
  useEffect(() => { setGroups(consent?.groups ?? []); }, [consent, scope]);
  // The input keeps what is typed (spaces included); the profile keeps the cleaned name.
  const [nameDraft, setNameDraft] = useState(profile.name);
  useEffect(() => { if (cleanName(nameDraft) !== profile.name) setNameDraft(profile.name); }, [profile.name]); // eslint-disable-line react-hooks/exhaustive-deps

  async function choose(id: LookId) {
    const request = ++selection.current;
    setPendingLook(id); setNotice('Loading ' + id + ' look…');
    const accepted = await loadLook(id);
    if (request !== selection.current) return;
    setPendingLook(null);
    setNotice(accepted ? 'Your traveler will enter every world in this look.' : 'Look not changed.');
  }
  function preset(id: string) {
    const next = applyPreset(profile, id);
    update(() => next);
    if (next.body !== look) void choose(next.body);
  }
  // The arrival screen and the journey read the Higher Self name and path: keep them in step with the studio.
  useEffect(() => {
    const name = profile.name, path = profile.aspiration.path;
    if (!name || (higher.value.name === name && higher.value.path === path)) return;
    const next = {...higher.value, name, path};
    if (!validateSelf(next)) return;
    const t = setTimeout(() => { void higher.save(next).catch(() => {}); }, 400);
    return () => clearTimeout(t);
  }, [profile.name, profile.aspiration.path]); // eslint-disable-line react-hooks/exhaustive-deps

  const ready = Boolean(model && !loading && profile.name);
  const equipped = equippedItems(profile);
  const styles = hairStylesFor(profile.body);
  const steps = [['start', 'Start'], ['face', 'Face & hair'], ['clothing', 'Clothing'], ['items', 'Items'], ['movement', 'Movement'], ['enter', 'Save & enter']] as const;

  return <main className="min-h-screen bg-background"><PageHeader/>
    <div className="mx-auto max-w-6xl space-y-4 px-3 pb-24 pt-20 sm:px-4 sm:pt-24">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs uppercase tracking-widest text-muted-foreground">Lemuria character studio</p>
          <h1 className="text-2xl font-semibold sm:text-3xl">Your Lemurian traveler</h1>
          <p className="mt-1 max-w-2xl text-sm">Pick a starting traveler, make it yours, then walk into a world. No account, wallet or purchase needed.</p>
        </div>
        <p role="status" aria-live="polite" data-testid="character-ready" className={'whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ' + (ready ? 'bg-emerald-100 text-emerald-900' : 'bg-muted text-muted-foreground')}>
          {ready ? 'Ready to enter' : !profile.name ? 'Add a name to enter' : 'Preparing your traveler…'}</p>
      </header>
      {sessionCard && <p className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">Showing the character card from Playground for this visit. It is not saved here; any change below starts your own character.</p>}

      <section className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-2 lg:sticky lg:top-20 lg:self-start">
          <div className="relative h-[46dvh] min-h-[300px] overflow-hidden rounded-2xl border bg-[#e9e2cf] lg:h-[70dvh]" data-testid="avatar-stage">
            <Canvas camera={{position: [0, 1.25, 3.5], fov: 36}} shadows dpr={[1, 1.75]}>
              <hemisphereLight args={['#fff7e6', '#6b5a3c', 0.95]}/>
              <directionalLight position={[3, 5, 3]} intensity={1.6} castShadow/>
              <directionalLight position={[-3, 2.5, -2]} intensity={0.45}/>
              <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[2.2, 48]}/><meshStandardMaterial color="#cdbf9c"/></mesh>
              <Suspense fallback={null}><Character appearance={defaultSelf} animated worldAction={clip}/></Suspense>
              <StudioCamera view={view} turn={turn}/>
            </Canvas>
            <div className="absolute inset-x-2 bottom-2 flex flex-wrap justify-center gap-1" role="group" aria-label="Camera">
              {(Object.keys(views) as View[]).map(v => <Button key={v} size="sm" variant={view === v ? 'default' : 'secondary'} aria-pressed={view === v} onClick={() => setView(v)}>{views[v].label}</Button>)}
              <Button size="sm" variant={turn ? 'default' : 'secondary'} aria-pressed={turn} onClick={() => setTurn(t => !t)}>Turn</Button>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">Drag to look around, pinch or scroll to zoom.</p>
          {/* Fixed height: autosave messages must never move the controls below (phones stack them under the stage). */}
          <p role="status" aria-live="polite" className={'h-4 truncate text-xs ' + (status.kind === 'error' ? 'text-destructive' : 'text-muted-foreground')}>{status.text}</p>
        </div>

        <div className="min-w-0 space-y-3">
          <nav aria-label="Studio steps" className="max-w-full lg:sticky lg:top-16 lg:z-10 flex gap-1 overflow-x-auto lg:flex-wrap lg:overflow-visible rounded-xl bg-background/90 p-1 backdrop-blur">
            {steps.map(([id, label], i) => <a key={id} href={'#' + id} className="whitespace-nowrap rounded-full border px-3 py-1 text-xs hover:bg-muted">{i + 1} · {label}</a>)}
          </nav>

          <Section id="start" n={1} title="Start" hint="Choose a ready traveler, or a body to build from.">
            <div role="group" aria-label="Starting travelers" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {presets.map(p => <button key={p.id} type="button" onClick={() => preset(p.id)} className="flex items-center gap-2 rounded-xl border p-2 text-left text-sm hover:bg-muted">
                <span aria-hidden className="flex -space-x-1">{[hex(skinTones, p.profile.skin), hex(hairColors, p.profile.hair), outfits.find(o => o.id === p.profile.outfit)?.top ?? '#d8cdb4'].map((c, i) => <span key={i} className="h-4 w-4 rounded-full border border-white" style={{background: c ?? '#c9a27e'}}/>)}</span>
                <span>{p.label}</span></button>)}
            </div>
            <fieldset className="space-y-2">
              <legend className="text-xs font-medium">Body</legend>
              <div className="grid grid-cols-2 gap-2">{lemurianLooks.map((l) => <label key={l.id} className={'flex cursor-pointer items-center gap-2 rounded-xl border p-2 text-sm ' + (look === l.id ? 'border-foreground bg-muted' : '')}>
                <input type="radio" name="look" checked={look === l.id} onChange={() => void choose(l.id)}/>{l.label}
              </label>)}</div>
              <p role="status" className="h-8 overflow-hidden text-xs text-muted-foreground">{loading ? 'Loading model…' : error || notice || (model ? 'Model ready' : 'Preparing your traveler…')}</p>
              <p className="h-4 text-xs text-muted-foreground">{model && !loading && <span data-testid="avatar-loaded-model">{model.name} · {model.animations.length} clips</span>}</p>
            </fieldset>
            <label className="block space-y-1 text-xs font-medium">Character name
              <Input aria-label="Character name" maxLength={40} placeholder="How others will see you" value={nameDraft} onChange={e => { setNameDraft(e.target.value); update(p => ({...p, name: e.target.value})); }}/>
            </label>
          </Section>

          <Section id="face" n={2} title="Face & hair">
            <Swatches label="Skin tone" list={skinTones} value={profile.skin} onPick={id => update(p => ({...p, skin: id}))}/>
            <Swatches label="Hair colour" list={hairColors} value={profile.hair} onPick={id => update(p => ({...p, hair: id}))}/>
            <Swatches label="Eyes" list={eyeColors} value={profile.eyes} onPick={id => { update(p => ({...p, eyes: id})); setView('face'); }}/>
            <Choice label="Hair style" options={hairStyles} value={profile.hairStyle} disabled={id => !styles.includes(id)} onPick={id => update(p => ({...p, hairStyle: id}))}/>
            {styles.length === 1 && <p className="text-xs text-muted-foreground">This body keeps its modelled hair style; tied and wrapped styles fit the other body. Colour works on both.</p>}
            <Choice label="Resting expression" options={expressions} value={profile.expression} onPick={id => update(p => ({...p, expression: id}))}/>
          </Section>

          <Section id="clothing" n={3} title="Clothing" hint="Approved natural-dye palettes on the linen garments.">
            <div role="group" aria-label="Outfit" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {outfits.map(o => <button key={o.id} type="button" aria-pressed={profile.outfit === o.id} onClick={() => update(p => ({...p, outfit: o.id}))}
                className={'rounded-xl border p-2 text-left text-sm ' + (profile.outfit === o.id ? 'border-foreground bg-muted' : 'hover:bg-muted')}>
                <span className="mb-1 flex gap-1" aria-hidden><span className="h-3 w-6 rounded" style={{background: o.top ?? '#d8cdb4'}}/><span className="h-3 w-6 rounded" style={{background: o.bottom ?? '#8e9a7c'}}/></span>
                <span className="block font-medium">{o.label}</span><span className="block text-xs text-muted-foreground">{o.note}</span></button>)}
            </div>
            <Swatches label="Personal colour" list={personalColors} value={profile.personal} onPick={id => update(p => ({...p, personal: id}))}/>
            <p className="text-xs text-muted-foreground">Your personal colour dyes the under-layer and trims your accessories and items.</p>
          </Section>

          <Section id="items" n={4} title="Accessories & items" hint="Free starter items. Nothing here is bought, sold or a token.">
            <div role="group" aria-label="Accessories" className="flex flex-wrap gap-2">{accessories.map(a => <Button key={a.id} size="sm" variant={profile.accessories.includes(a.id) ? 'default' : 'outline'} aria-pressed={profile.accessories.includes(a.id)} onClick={() => update(p => toggleAccessory(p, a.id))}>{a.label}</Button>)}</div>
            <ul aria-label="Inventory" className="divide-y rounded-xl border">
              {inventory.map(item => {
                const on = equipped.includes(item.id), holder = inventory.find(i => i.slot === item.slot && i.id !== item.id && equipped.includes(i.id));
                return <li key={item.id} className="flex items-center justify-between gap-2 p-2 text-sm">
                  <span><span className="font-medium">{item.label}</span> <span className="text-xs text-muted-foreground">· {({rightHand: 'right hand', leftHand: 'left hand', back: 'back', hip: 'hip'})[item.slot]}{holder && !on ? ' (replaces ' + holder.label.toLowerCase() + ')' : ''}</span></span>
                  <Button size="sm" variant={on ? 'default' : 'outline'} aria-label={(on ? 'Withdraw ' : 'Equip ') + item.label} onClick={() => update(p => on ? withdraw(p, item.id) : equip(p, item.id))}>{on ? 'Withdraw' : 'Equip'}</Button>
                </li>;
              })}
            </ul>
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground"><span>Held items are put away while you sit, meditate or dance, and in AR and VR.</span>
              <Button size="sm" variant="ghost" disabled={!equipped.length} onClick={() => update(withdrawAll)}>Withdraw all</Button></div>
          </Section>

          <Section id="movement" n={5} title="Movement" hint="Walking, running, sitting, meditation and gestures, with smooth transitions.">
            <div className="flex flex-wrap gap-2">
              {avatarClips.map((c) => <Button key={c} size="sm" variant={clip === c ? 'default' : 'outline'} aria-pressed={clip === c} onClick={() => setClip(c as PilotClip)}>{c}</Button>)}
            </div>
          </Section>

          <Section id="enter" n={6} title="Save & enter">
            <div className="space-y-2 rounded-xl border p-3">
              <h3 className="text-sm font-medium">Where your character is kept</h3>
              {scope.kind === 'guest' ? <>
                <p className="text-xs text-muted-foreground">You are playing as a guest. Your character stays in this browser only; nothing is sent anywhere.</p>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={rememberDevice} onChange={e => setRememberDevice(e.target.checked)}/>Remember this character on this device</label>
                <div className="flex flex-wrap items-center gap-2">
                  {playground && <Button asChild size="sm" variant="outline"><Link to="/account?next=avatar">Sign in to keep it with your account</Link></Button>}
                  <Button size="sm" variant="ghost" onClick={forgetSaved}>Forget on this device</Button>
                </div>
              </> : <>
                <p className="text-xs text-muted-foreground">Signed in. Nothing is saved to your account until you choose what to save. Unchecked groups are never stored.</p>
                <fieldset className="space-y-1" aria-label="Choose what to save to your account">
                  {consentGroups.map(g => <label key={g.id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={groups.includes(g.id)} onChange={e => setGroups(s => e.target.checked ? [...s, g.id] : s.filter(x => x !== g.id))}/>{g.label}</label>)}
                </fieldset>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" disabled={!groups.length} onClick={() => saveToAccount(groups)}>{consent ? 'Update what is saved' : 'Save to my account'}</Button>
                  {consent && <Button size="sm" variant="ghost" onClick={forgetSaved}>Remove from my account</Button>}
                </div>
                {consent && <p className="text-xs text-muted-foreground">Saved with your consent on {new Date(consent.at).toLocaleString()}: {consent.groups.map(id => consentGroups.find(g => g.id === id)?.label).join(', ')}.</p>}
                <p className="text-xs text-muted-foreground">Kept with your account in this browser. Using it on other devices needs Playground's character storage, which has been requested.</p>
              </>}
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <div className="space-y-2 rounded-xl border p-3">
                <h3 className="text-sm font-medium">Higher Self aspiration</h3>
                <p className="text-xs text-muted-foreground">Your intention. It is not progress and never earns XP.</p>
                <select aria-label="Aspiration path" className="w-full rounded-md border bg-background p-2 text-sm" value={profile.aspiration.path} onChange={e => update(p => ({...p, aspiration: {...p.aspiration, path: e.target.value as typeof p.aspiration.path}}))}>
                  {aspirationPaths.map(a => <option key={a.id} value={a.id}>{a.label}</option>)}
                </select>
                <textarea aria-label="Intention" maxLength={140} rows={2} placeholder="I want to grow toward…" className="w-full rounded-md border bg-background p-2 text-sm" value={profile.aspiration.intention} onChange={e => update(p => ({...p, aspiration: {...p.aspiration, intention: e.target.value}}))}/>
              </div>
              <div className="space-y-2 rounded-xl border p-3" data-testid="verified-contribution">
                <h3 className="text-sm font-medium">Verified contribution</h3>
                {progress.data ? <p className="text-sm">{progress.data.rank} · {progress.data.verifiedXp} verified XP · {progress.data.completedCount} reviewed missions</p>
                  : <p className="text-xs text-muted-foreground">{progress.signedIn ? 'No verified progress yet.' : 'Appears after reviewed missions on Playground.'} Nothing in this studio changes it.</p>}
                <p className="text-xs text-muted-foreground">From Playground's reviewed missions only.</p>
              </div>
            </div>

            <div className="space-y-2">
              <Button asChild className="w-full"><Link to="/sanctuary">Walk into the Sanctuary</Link></Button>
              <div className="grid grid-cols-2 gap-2">{worldCatalogue.filter(w => w.path !== '/sanctuary').map(w => <Button key={w.path} asChild variant="outline" size="sm"><Link to={w.path} title={w.summary}>{w.label}</Link></Button>)}</div>
              {!profile.name && <p className="text-xs text-muted-foreground">Tip: add a name in step 1 so others can greet you.</p>}
            </div>
          </Section>
          <p className="text-xs text-muted-foreground">Generic characters, not a likeness of any member. Body, face and rig: Microsoft Rocketbox (MIT). Linen, colour regions, accessories and motion: original Lemuria work. Jewellery is waiting for the owner's redistribution approval.</p>
        </div>
      </section>
    </div>
  </main>;
}
