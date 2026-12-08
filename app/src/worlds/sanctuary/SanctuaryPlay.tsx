// V17.1 play mode: the Lemurian Sanctuary as a full-screen game. Same engine, scene, assets, character and
// locomotion as /sanctuary (Landscape, SunShadow and CastShadows come from SanctuaryJourney); this file adds the
// orbit camera, interactive objects, the HUD and the game loop from game/play. Route: /sanctuary/play.
import {Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode} from 'react';
import {Canvas, useFrame} from '@react-three/fiber';
import {useProgress} from '@react-three/drei';
import {BoxGeometry, CylinderGeometry, Group, MeshBasicMaterial, MeshStandardMaterial, OctahedronGeometry, RingGeometry, Vector3} from 'three';
import {Link, useNavigate} from 'react-router-dom';
import {Landscape, SunShadow, CastShadows} from './SanctuaryJourney';
import {useSanctuaryManifest} from './useSanctuaryManifest';
import type {SanctuaryManifest} from './sanctuary';
import {cameraClearance} from '../seven-worlds/gallery-camera';
import {Character} from '../../avatar-pack/Character';
import {useHigherSelf} from '../../avatar-pack/useHigherSelf';
import {useIdentity} from '../../plugs/identity';
import {useWorldInput} from '../../plugs/world-input';
import {playgroundHome} from '../../plugs/missions';
import {useVerifiedProgress} from '../../shared/hooks/useVerifiedProgress';
import {usePlayGame, type PlayGame} from '../../game/play/usePlayGame';
import {PlayHUD} from '../../game/play/PlayHUD';
import {orbitCamera} from '../../game/play/controller';
import {doors, sluices, sunStones, type Interactable} from '../../game/play/stations';
import {stoneAligned, stoneYaw} from '../../game/play/puzzles';
import {finaleReady} from '../../game/play/quest';
import {resolveQuality} from '../../game/play/settings';
import '../../game/play/play.css';

class SceneBoundary extends Component<{children: ReactNode; onRetry: () => void}, {failed: boolean}> {
  state = {failed: false};
  static getDerivedStateFromError() { return {failed: true}; }
  render() {
    return this.state.failed
      ? <div className="lp-loading" role="alert"><div className="lp-dialog"><h2>The 3D Sanctuary did not load</h2><p>Your progress is saved on this device.</p><button type="button" className="lp-btn lp-primary" onClick={this.props.onRetry}>Retry</button><Link className="lp-btn" to="/sanctuary">Open the classic Sanctuary page</Link></div></div>
      : this.props.children;
  }
}

/** Third-person orbit camera: damped, frame-rate independent, pulled in when a building or canopy is in the way. */
function PlayCamera({game, reduced}: {game: PlayGame; reduced: boolean}) {
  const m = game.manifest, first = useRef(true), desired = useRef(new Vector3()), look = useRef(new Vector3()), target = useRef(new Vector3());
  const blockers = useMemo(() => m.cameraOccluders ? [...m.colliders, ...m.cameraOccluders] : m.colliders, [m]);
  const view = useRef(game.view); view.current = game.view;
  useFrame(({camera}, dt) => {
    const {position: p, yaw, zoom} = view.current;
    const o = orbitCamera(p, yaw, zoom), offset = {x: o.x - p.x, z: o.z - p.z};
    const safe = cameraClearance(p, offset, blockers);
    desired.current.set(p.x + offset.x * safe, o.y + (1 - safe) * 2.2, p.z + offset.z * safe);
    target.current.set(p.x, 1.25, p.z);
    if (first.current || reduced) { camera.position.copy(desired.current); look.current.copy(target.current); first.current = false; }
    else { const k = 1 - Math.exp(-Math.min(dt, .1) * 7); camera.position.lerp(desired.current, k); look.current.lerp(target.current, 1 - Math.exp(-Math.min(dt, .1) * 10)); }
    camera.lookAt(look.current);
  });
  return null;
}

/** Shared geometries and materials for every marker (a handful of draw calls, phone friendly). */
function useKit() {
  const kit = useMemo(() => ({
    ring: new RingGeometry(.62, .8, 32), ringWide: new RingGeometry(.95, 1.15, 40), gem: new OctahedronGeometry(.2), post: new BoxGeometry(.18, .9, .18), slab: new BoxGeometry(.9, .55, .1),
    pillar: new CylinderGeometry(.22, .28, 1.1, 10), pointer: new BoxGeometry(.12, .08, .7), door: new BoxGeometry(1.0, 2.05, .07), dark: new BoxGeometry(1.0, 2.05, .02), column: new CylinderGeometry(.08, .08, 6, 8, 1, true),
    gold: new MeshBasicMaterial({color: '#e6c35c', toneMapped: false}), green: new MeshBasicMaterial({color: '#3deaa0', toneMapped: false}), violet: new MeshBasicMaterial({color: '#c08af0', toneMapped: false}),
    grey: new MeshBasicMaterial({color: '#9a9a90', toneMapped: false}), water: new MeshBasicMaterial({color: '#4fb8e8', toneMapped: false}), beam: new MeshBasicMaterial({color: '#3deaa0', transparent: true, opacity: .28, depthWrite: false, toneMapped: false}),
    stone: new MeshStandardMaterial({color: '#a8946c', roughness: .9}), wood: new MeshStandardMaterial({color: '#5a3a20', roughness: .8}), interior: new MeshBasicMaterial({color: '#1a120c'}),
  }), []);
  useEffect(() => () => { for (const v of Object.values(kit)) v.dispose(); }, [kit]);
  return kit;
}

function Bob({children, reduced, phase = 0, base = 1.3}: {children: ReactNode; reduced: boolean; phase?: number; base?: number}) {
  const g = useRef<Group>(null);
  useFrame(({clock}) => { if (g.current) { g.current.position.y = base + (reduced ? 0 : Math.sin(clock.elapsedTime * 1.6 + phase) * .08); if (!reduced) g.current.rotation.y = clock.elapsedTime * .6 + phase; } });
  return <group ref={g} position={[0, base, 0]}>{children}</group>;
}

/** Cottage door: a cedar panel on the baked doorway that swings open once opened. */
function Door({x, z, open, kit, reduced}: {x: number; z: number; open: boolean; kit: ReturnType<typeof useKit>; reduced: boolean}) {
  const leaf = useRef<Group>(null);
  useFrame((_, dt) => { const l = leaf.current; if (!l) return; const want = open ? -1.75 : 0; l.rotation.y = reduced ? want : l.rotation.y + (want - l.rotation.y) * (1 - Math.exp(-dt * 4)); });
  return <group position={[x, 0, z]}>
    {open && <mesh geometry={kit.dark} material={kit.interior} position={[0, 1.08, -.03]}/>}
    <group ref={leaf} position={[-.5, 0, 0]}><mesh geometry={kit.door} material={kit.wood} position={[.5, 1.08, 0]} castShadow/></group>
  </group>;
}

function Markers({game, reduced, low}: {game: PlayGame; reduced: boolean; low: boolean}) {
  const kit = useKit(), {play, interactables, beacon, ctx} = game;
  const flat = (it: Interactable, mat: MeshBasicMaterial, gem = true, i = 0) => <group key={it.id} position={[it.x, .08, it.z]}>
    <mesh geometry={kit.ring} material={mat} rotation={[-Math.PI / 2, 0, 0]}/>
    {gem && <Bob reduced={reduced || low} phase={i}><mesh geometry={kit.gem} material={mat}/></Bob>}
  </group>;
  return <group>
    {interactables.map((it, i) => {
      if (it.kind === 'station') return flat(it, play.stations.includes(it.id) ? kit.grey : kit.gold, true, i);
      if (it.kind === 'discovery') return play.discoveries.includes(it.id) ? null : flat(it, kit.violet, true, i);
      if (it.kind === 'task') return flat(it, kit.green, true, i);
      if (it.kind === 'finale') return flat(it, finaleReady(play, ctx) || play.completedAt ? kit.gold : kit.grey, finaleReady(play, ctx) && !play.completedAt, i);
      return null;
    })}
    {sluices.map(s => {
      const open = play.rill[s.gate], o = s.object!, yaw = Math.atan2(o.x - 20, o.z);
      return <group key={s.id} position={[o.x, 0, o.z]} rotation={[0, yaw, 0]}>
        <mesh geometry={kit.post} material={kit.stone} position={[-.5, .45, 0]}/><mesh geometry={kit.post} material={kit.stone} position={[.5, .45, 0]}/>
        <mesh geometry={kit.slab} material={kit.wood} position={[0, open ? .95 : .3, 0]}/>
        {open && <mesh geometry={kit.ring} material={kit.water} rotation={[-Math.PI / 2, 0, 0]} position={[0, .06, .7]} scale={.6}/>}
      </group>;
    })}
    {sunStones.map((s, i) => <group key={s.id} position={[s.x, 0, s.z]}>
      <mesh geometry={kit.pillar} material={kit.stone} position={[0, .55, 0]} castShadow={!low}/>
      <group rotation={[0, stoneYaw(play.stones[i]), 0]} position={[0, 1.14, 0]}><mesh geometry={kit.pointer} material={stoneAligned(play.stones, i) ? kit.green : kit.gold} position={[0, 0, -.3]}/></group>
    </group>)}
    {doors.map(d => <Door key={d.id} x={d.door.x} z={d.door.z} open={play.doorsOpened.includes(d.id)} kit={kit} reduced={reduced}/>)}
    {beacon && <group position={[beacon.x, 0, beacon.z]}>
      <mesh geometry={kit.ringWide} material={kit.green} rotation={[-Math.PI / 2, 0, 0]} position={[0, .1, 0]}/>
      <mesh geometry={kit.column} material={kit.beam} position={[0, 3, 0]}/>
    </group>}
  </group>;
}

function Explorer({game, m, xp}: {game: PlayGame; m: SanctuaryManifest; xp: number}) {
  const {value} = useHigherSelf();
  const p = game.view.position;
  return <group position={[m.spawn.x, .07, m.spawn.z]}><CastShadows>
    <Character controlledInput appearance={value} position={{x: p.x - m.spawn.x, z: p.z - m.spawn.z}} animated sprint={game.view.gait === 'run'} worldAction={game.pose ?? 'Idle'} explorer={game.play.completedAt !== null} evolution={xp}/>
  </CastShadows></group>;
}

function Loading() {
  const {active, progress} = useProgress();
  return active ? <div className="lp-loading" role="status" aria-label="Loading the Sanctuary"><p>Loading the Sanctuary… {Math.round(progress)}%</p></div> : null;
}

function Play({m}: {m: SanctuaryManifest}) {
  const navigate = useNavigate();
  const {session} = useIdentity();
  const verified = useVerifiedProgress();
  const game = usePlayGame({manifest: m, scope: session?.user.id ?? 'guest', onTravel: path => navigate(path)});
  // Playground's phone handshake can pause this world like the classic Sanctuary page.
  useWorldInput(() => game.actions.clearInput(), () => true);
  const [attempt, setAttempt] = useState(0), [lost, setLost] = useState(false);
  const hints = {coarsePointer: typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches, width: typeof window !== 'undefined' ? window.innerWidth : 1280, cores: typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4, memoryGB: typeof navigator !== 'undefined' ? (navigator as Navigator & {deviceMemory?: number}).deviceMemory : undefined};
  const quality = resolveQuality(game.settings.quality, hints), low = quality === 'low';
  const reduced = game.settings.reducedMotion === 'on' || (game.settings.reducedMotion === 'system' && typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const p = game.view.position;
  // Full-screen game: no page scrolling underneath, restored on exit.
  useEffect(() => { const o = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = o; }; }, []);
  const retry = () => { setLost(false); setAttempt(n => n + 1); };
  return (
    <main data-play-quality={quality}>
      <PlayHUD game={game} missionsHome={playgroundHome} verified={{signedIn: verified.signedIn, connected: verified.connected, xp: verified.data ? verified.data.verifiedXp : null}} onExit={() => navigate('/portal')}>
        <div className="lp-scene" {...game.sceneHandlers}>
          <SceneBoundary key={attempt} onRetry={retry}>
            <Canvas key={attempt} shadows={!low} dpr={low ? [1, 1.25] : [1, 1.75]} camera={{position: [p.x, 6, p.z + 7], fov: 55, near: .2, far: low ? 120 : 180}}
              gl={{antialias: !low, alpha: false, powerPreference: 'default'}}
              onCreated={({gl}) => { gl.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); setLost(true); game.actions.save(); }); }}>
              <color attach="background" args={['#c4d4d0']}/><fog attach="fog" args={['#c4d4d0', low ? 34 : 50, low ? 95 : 125]}/>
              <hemisphereLight args={[m.lighting.hemisphere.sky, m.lighting.hemisphere.ground, m.lighting.hemisphere.intensity + (low ? .25 : 0)]}/>
              {low ? <directionalLight position={m.lighting.sun.position} intensity={m.lighting.sun.intensity}/> : <SunShadow p={p} m={m}/>}
              <Suspense fallback={null}>
                <Landscape hidden={(m.cutaways ?? []).filter(c => Math.hypot(p.x - c.x, p.z - c.z) < c.r + .6).flatMap(c => c.materials).join('|')}/>
                <Markers game={game} reduced={reduced} low={low}/>
                <Explorer game={game} m={m} xp={verified.data?.verifiedXp ?? 0}/>
              </Suspense>
              <PlayCamera game={game} reduced={reduced}/>
            </Canvas>
          </SceneBoundary>
          <Loading/>
        </div>
      </PlayHUD>
      {lost && <div className="lp-root"><div className="lp-loading" role="alert"><div className="lp-dialog"><h2>The graphics context was lost</h2><p>This can happen when a phone runs short of memory. Your progress is saved.</p><button type="button" className="lp-btn lp-primary" onClick={retry}>Reload the scene</button></div></div></div>}
    </main>
  );
}

export default function SanctuaryPlay() {
  const {manifest, error, retry} = useSanctuaryManifest();
  const {session} = useIdentity();
  if (manifest) return <Play key={session?.user.id ?? 'guest'} m={manifest}/>;
  return <main className="lp-root"><div className="lp-loading" role={error ? 'alert' : 'status'}><div className="lp-dialog">
    <h2>{error ? 'The Sanctuary could not be loaded' : 'Loading the Sanctuary…'}</h2>
    {error && <button type="button" className="lp-btn lp-primary" onClick={retry}>Try again</button>}
    <Link className="lp-btn" to="/portal">Back to the World Portal</Link>
  </div></div></main>;
}

