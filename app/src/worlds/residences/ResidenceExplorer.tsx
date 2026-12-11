// One founding residence, walkable: the generated GLB on the existing R3F renderer, the traveller from the
// shared character kit, and the Sanctuary's locomotion through residence-walk.ts (floors, stairs, rooms).
import {Component, Suspense, useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent, type MutableRefObject, type ReactNode, type PointerEvent as ReactPointerEvent} from 'react';
import {Canvas, useFrame} from '@react-three/fiber';
import {useGLTF} from '@react-three/drei';
import {Mesh, Vector3, type Group} from 'three';
import {Character} from '../../avatar-pack/Character';
import {useHigherSelf} from '../../avatar-pack/useHigherSelf';
import {isWorldInputPaused} from '../../plugs/world-input';
import {heightAt, inRect, readInteraction, residenceWorld, restingWalk, startGuide, stepGuided, stepResidence, type Guide, type Place, type ResidenceInteraction, type ResidenceRoom, type ResidenceWorld, type WalkState} from './residence-walk';

export const residenceRoot = '/worlds/residences/';
/** Roof and roof-garden materials stop drawing while the traveller is inside, so the rooms stay in view. */
const ROOF = new Set(['roof_sod', 'roof_metal', 'chaparral']);
const keys: Record<string, [number, number]> = {ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0]};

export type ExplorerStatus = {level: number; floor: string; room: string | null; inside: boolean; guiding: string | null; note: string};
export type ExplorerCommand = {id: number; kind: 'approach' | 'enter' | 'room' | 'exit' | 'stop'; room?: ResidenceRoom};
declare global { interface Window { __lemuriaResidence?: {id: string; ready: boolean; level: number; x: number; y: number; z: number; room: string | null; inside: boolean; guiding: string | null} } }

class Boundary extends Component<{children: ReactNode; fallback: ReactNode}, {failed: boolean}> {
  state = {failed: false};
  static getDerivedStateFromError() { return {failed: true}; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

/** The room the traveller stands in: an interior room before a court or terrace that overlaps it. */
export function roomAt(ix: ResidenceInteraction, level: number, p: {x: number; z: number}) {
  const here = ix.rooms.filter((r) => r.level === level && inRect(r.rect, p));
  return here.find((r) => !['court', 'terrace'].includes(r.use)) ?? here[0] ?? null;
}

function House({url, inside, onReady}: {url: string; inside: boolean; onReady: (ix: ResidenceInteraction) => void}) {
  const gltf = useGLTF(url) as unknown as {scene: Group; parser: {json: {nodes?: {extras?: Record<string, unknown>}[]}}};
  useEffect(() => { const ix = readInteraction(gltf.parser.json); if (ix) onReady(ix); }, [gltf, onReady]);
  useEffect(() => {
    gltf.scene.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      o.castShadow = true; o.receiveShadow = true;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) { const cut = inside && ROOF.has(m.name); m.colorWrite = !cut; m.depthWrite = !cut; }
    });
  }, [gltf, inside]);
  return <primitive object={gltf.scene} dispose={null}/>;
}

function Follow({target, inside}: {target: MutableRefObject<Vector3>; inside: boolean}) {
  const look = useRef(new Vector3()), first = useRef(true), want = useRef(new Vector3());
  useFrame(({camera}, dt) => {
    const t = target.current, [ox, oy, oz] = inside ? [2.2, 8.2, 5.2] : [4.6, 6.2, 9.5];
    want.current.set(t.x + ox, t.y + oy, t.z + oz);
    if (first.current) { camera.position.copy(want.current); look.current.copy(t); first.current = false; }
    const k = 1 - Math.exp(-Math.min(dt, 0.1) * 5);
    camera.position.lerp(want.current, k); look.current.lerp(t, k);
    camera.lookAt(look.current.x, look.current.y + 1, look.current.z);
  });
  return null;
}

/** Steps the walker every frame (keyboard, touch pad, guide) and commits the position to React ~30 times a second. */
function Walker({world, state, input, guide, onCommit, onArrive}: {
  world: ResidenceWorld; state: MutableRefObject<WalkState>; input: MutableRefObject<{x: number; z: number; run: boolean}>;
  guide: MutableRefObject<Guide | null>; onCommit: (s: WalkState) => void; onArrive: () => void;
}) {
  const since = useRef(0);
  useFrame((_, dt) => {
    if (isWorldInputPaused()) return;
    const i = input.current, t = Math.min(dt, 0.25);
    if ((i.x || i.z) && guide.current) { guide.current = null; onArrive(); }
    if (guide.current) {
      const r = stepGuided(world, state.current, guide.current, i.run, t);
      state.current = r.state; guide.current = r.guide.legs.length ? r.guide : null;
      if (!guide.current) onArrive();
    } else state.current = stepResidence(world, state.current, i, t);
    since.current += dt;
    if (since.current > 1 / 30) { since.current = 0; onCommit(state.current); }
  });
  return null;
}

export function ResidenceExplorer({id, name, command, onStatus, onRooms}: {id: string; name: string; command: ExplorerCommand | null; onStatus: (s: ExplorerStatus) => void; onRooms?: (rooms: ResidenceRoom[]) => void}) {
  const {value} = useHigherSelf();
  const [ix, setIx] = useState<ResidenceInteraction | null>(null), [attempt, setAttempt] = useState(0);
  const world = useMemo(() => (ix ? residenceWorld(ix) : null), [ix]);
  useEffect(() => { if (ix) onRooms?.(ix.rooms); }, [ix, onRooms]);
  const start: Place = useMemo(() => (ix ? {level: 0, p: {x: ix.markers.exit[0], z: ix.site.z1 - 1.2}} : {level: 0, p: {x: 0, z: 12}}), [ix]);
  const state = useRef<WalkState>(restingWalk(start)), input = useRef({x: 0, z: 0, run: false}), guide = useRef<Guide | null>(null), held = useRef(new Set<string>());
  const target = useRef(new Vector3(0, 0, 12));
  const [shown, setShown] = useState<WalkState>(state.current), [guiding, setGuiding] = useState<string | null>(null), [note, setNote] = useState('');
  useEffect(() => { state.current = restingWalk(start); setShown(state.current); guide.current = null; setGuiding(null); }, [start]);
  const p = shown.loco.position, y = ix ? heightAt(ix, shown.level, p) : 0, room = ix ? roomAt(ix, shown.level, p) : null;
  const inside = !!room && !['court', 'terrace'].includes(room.use);
  target.current.set(p.x, y, p.z);

  // Guided walking: a command from the panel plans a route through doors and stairs and walks it.
  useEffect(() => {
    if (!command || !world || !ix) return;
    const d = ix.doors[0];
    const goal: [string, Place] | null = command.kind === 'approach' ? ['the entry', {level: 0, p: {x: ix.markers.entry[0], z: ix.markers.entry[2]}}]
      : command.kind === 'enter' ? ['inside the front door', {level: 0, p: {x: d.position[0] - d.normal[0] * 1.3, z: d.position[2] - d.normal[1] * 1.3}}]
        : command.kind === 'exit' ? ['the exit portal', {level: 0, p: {x: ix.markers.exit[0], z: ix.markers.exit[2]}}]
          : command.kind === 'room' && command.room?.spot ? [command.room.name, {level: command.room.level, p: {x: command.room.spot[0], z: command.room.spot[2]}}] : null;
    if (command.kind === 'stop' || !goal) { guide.current = null; setGuiding(null); return; }
    const route = startGuide(world, state.current, goal[1]);
    guide.current = route;
    setGuiding(route ? goal[0] : null);
    setNote(route ? 'Walking to ' + goal[0] + '…' : 'No clear way to ' + goal[0] + ' from here.');
  }, [command, world, ix]);

  useEffect(() => {
    const floor = ix?.levels[shown.level]?.name ?? 'ground';
    onStatus({level: shown.level, floor, room: room?.name ?? null, inside, guiding, note});
    window.__lemuriaResidence = {id, ready: !!world, level: shown.level, x: +p.x.toFixed(2), y: +y.toFixed(2), z: +p.z.toFixed(2), room: room?.name ?? null, inside, guiding};
  }, [shown, room?.name, inside, guiding, note, ix, id, onStatus, p.x, p.z, y, world]);
  useEffect(() => () => { delete window.__lemuriaResidence; }, []);

  // Keyboard: arrows or WASD walk, Shift runs; typing in a field never moves the traveller.
  useEffect(() => {
    const sync = () => { let x = 0, z = 0; for (const k of held.current) { const v = keys[k]; if (v) { x += v[0]; z += v[1]; } } input.current = {...input.current, x, z, run: held.current.has('Shift')}; };
    const key = (e: KeyboardEvent) => e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const down = (e: KeyboardEvent) => { if (isWorldInputPaused() || e.ctrlKey || e.metaKey || e.altKey || (e.target instanceof HTMLElement && e.target.closest('input,textarea,select,[contenteditable=true]'))) return; const k = key(e); if (keys[k] || k === 'Shift') { if (keys[k]) e.preventDefault(); held.current.add(k); sync(); } };
    const up = (e: KeyboardEvent) => { held.current.delete(key(e)); sync(); };
    const blur = () => { held.current.clear(); sync(); };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', blur);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur); };
  }, []);
  const pad = (x: number, z: number) => ({
    onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ } input.current = {...input.current, x, z}; },
    onPointerUp: () => { input.current = {...input.current, x: 0, z: 0}; }, onPointerCancel: () => { input.current = {...input.current, x: 0, z: 0}; },
    onContextMenu: (e: ReactMouseEvent) => e.preventDefault(),
  });
  const commit = useMemo(() => (s: WalkState) => setShown(s), []);
  const arrive = useMemo(() => () => { setGuiding(null); setNote(''); }, []);
  const url = residenceRoot + id + '.glb';

  return <div className="relative h-full w-full">
    <Boundary key={attempt} fallback={<div role="alert" className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-sm text-[#f3ead6]"><p>The 3D residence did not load. The concept notes are still available.</p><button type="button" className="min-h-11 rounded-lg border border-[#d8b36a] px-3" onClick={() => { useGLTF.clear(url); setAttempt((n) => n + 1); }}>Retry</button></div>}>
      <Canvas shadows dpr={[1, 1.5]} camera={{position: [6, 7, 22], fov: 50, near: 0.2, far: 220}} gl={{antialias: true}} data-testid="residence-canvas">
        <color attach="background" args={['#cfe2dc']}/><fog attach="fog" args={['#cfe2dc', 45, 140]}/>
        <hemisphereLight args={['#eef8f3', '#5d4e36', 1.05]}/>
        <directionalLight position={[16, 24, 12]} intensity={2.3} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-20} shadow-camera-right={20} shadow-camera-top={20} shadow-camera-bottom={-20} shadow-bias={-0.0004}/>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow><circleGeometry args={[90, 64]}/><meshStandardMaterial color="#7b8752" roughness={1}/></mesh>
        <Suspense fallback={null}>
          <House url={url} inside={inside || shown.level > 0} onReady={setIx}/>
          {ix && <>
            <mesh position={[ix.markers.entry[0], 0.33, ix.markers.entry[2]]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.55, 0.7, 40]}/><meshBasicMaterial color="#d8b36a" toneMapped={false}/></mesh>
            <mesh position={[ix.markers.exit[0], 0.04, ix.markers.exit[2]]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.7, 0.9, 48]}/><meshBasicMaterial color="#3fd0c0" toneMapped={false}/></mesh>
            {world && <Walker world={world} state={state} input={input} guide={guide} onCommit={commit} onArrive={arrive}/>}
            <group position={[0, y, 0]}><Character appearance={value} position={{x: p.x, z: p.z}} animated sprint={shown.loco.gait === 'run'}/></group>
          </>}
          <Follow target={target} inside={inside || shown.level > 0}/>
        </Suspense>
      </Canvas>
    </Boundary>
    <span className="sr-only" aria-live="polite">{name}{room ? ': ' + room.name : ''}</span>
    <div className="absolute bottom-3 right-3 grid grid-cols-3 gap-1 md:hidden" role="group" aria-label="Walk">
      <span/><button type="button" aria-label="Walk forward" className="h-12 w-12 rounded-xl bg-[#0f3b33]/85 text-[#f3ead6]" {...pad(0, -1)}>▲</button><span/>
      <button type="button" aria-label="Walk left" className="h-12 w-12 rounded-xl bg-[#0f3b33]/85 text-[#f3ead6]" {...pad(-1, 0)}>◀</button>
      <button type="button" aria-label="Walk back" className="h-12 w-12 rounded-xl bg-[#0f3b33]/85 text-[#f3ead6]" {...pad(0, 1)}>▼</button>
      <button type="button" aria-label="Walk right" className="h-12 w-12 rounded-xl bg-[#0f3b33]/85 text-[#f3ead6]" {...pad(1, 0)}>▶</button>
    </div>
  </div>;
}
