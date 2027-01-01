// One founding residence, walkable: the generated GLB on the existing R3F renderer, the traveller from the
// shared character kit, and the Sanctuary's locomotion through residence-walk.ts (floors, stairs, rooms).
import {SteadyClock} from '../../shared/spatial/SteadyClock';
import {useScreenPixels} from '../../shared/spatial/screen-pixels';
import {sizedPictures} from '../../game/pictures';
import {Component, Suspense, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent, type MutableRefObject, type ReactNode} from 'react';
import {WorldRest} from '../../game/world-rest';
import {Canvas, useFrame} from '@react-three/fiber';
import {useGLTF} from '@react-three/drei';
import {Color, Mesh, PerspectiveCamera, Plane, Raycaster, Vector3, type Group, type HemisphereLight, type Material, type Object3D} from 'three';
import {Character, type BodyMotion} from '../../avatar-pack/Character';
import {useHigherSelf} from '../../avatar-pack/useHigherSelf';
import {useLive, useLiveState} from '../../multiplayer/live/LiveProvider';
import {housePlace} from '../../multiplayer/live/places';
import {RemotePlayers} from '../../multiplayer/live/RemotePlayers';
import {isWorldInputPaused} from '../../plugs/world-input';
import {PlaceDoors} from '../../game/PlaceDoors';
import {WalkStick} from '../../game/WalkStick';
import {comeRound, runs} from '../../game/walk-thumb';
import {asMade, carryHouse, stepHouse, treadAt} from '../../game/kit-walk';
import {stooping} from '../../game/stoop';
import {alongView, turn, useMouseLook} from '../../game/mouse-look';
import {floorAt} from '../../game/place-interactions';
import {chooseView, drawn, GHOST_OPACITY, occluder, openYaw, sightBlocked, UNCUT, type Occluder, type Presentation, type ViewChoice} from './residence-view';
import {heightAt, readInteraction, roomAt, residenceWorld, restingWalk, standBeside, startGuide, stepGuided, stepResidence, type Guide, type Place, type ResidenceInteraction, type ResidenceRoom, type ResidenceWorld, type Vec3, type WalkState} from './residence-walk';

export const residenceRoot = '/worlds/residences/';
const keys: Record<string, [number, number]> = {ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0]};
/** Comma and full stop turn the view, for people who cannot use a mouse. */
const TURN: Record<string, number> = {Comma: 1, Period: -1};
const RUN = new Set(['ShiftLeft', 'ShiftRight']);
/** How the building is seen: with the player's own eyes (behind them outside, through their eyes inside), or from above with the roof cut away. */
export type Eyes = 'own' | 'above' | 'behind';
/** The light of the sky and what sunlit ground throws back under a roof, and in a room with its roof on: as eyes that have got used to it. */
const DAY = 1.05, OUTSIDE = 1.45, INDOORS = 3, SOIL = '#5d4e36', SUNLIT = '#b3a982', LIME = '#b9a88c'; // DAY and SOIL: seen from above; the others: at the walker's height
const EYE = 1.62, BACK = 4.2, SIDE = .42, WHOLE: Presentation = {section: null, ghostFoliage: false, interior: false}, soil = new Color(SOIL), sunlit = new Color(SUNLIT), lime = new Color(LIME);

export type ExplorerStatus = {level: number; floor: string; room: string | null; inside: boolean; guiding: string | null; note: string; x?: number; z?: number};
/** The buttons of a phone: `run` stays on until it is pressed again, `jump` is spent by the next step. */
export type HouseHands = {run: boolean; jump: boolean};
export type ExplorerCommand = {id: number; kind: 'approach' | 'enter' | 'room' | 'exit' | 'stop'; room?: ResidenceRoom};
/** What the camera shows, for acceptance: the section cut, the camera choice, whether the traveller is in clear
 * sight (a ray against the drawn geometry) and in frame, and whether the view has settled after the last change. */
export type ResidenceView = {cut: number | null; ghost: boolean; step: number; camera: number; clear: boolean; visible: boolean; inFrame: boolean; settled: boolean; frames: number};
declare global { interface Window { __lemuriaResidenceApplied?: string; __lemuriaResidence?: {id: string; ready: boolean; level: number; x: number; y: number; z: number; room: string | null; inside: boolean; guiding: string | null; view?: ResidenceView} } }

class Boundary extends Component<{children: ReactNode; fallback: ReactNode}, {failed: boolean}> {
  state = {failed: false};
  static getDerivedStateFromError() { return {failed: true}; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}


/** The hidden walk mesh of a house that has one, as plain corners in the house's own frame. */
function corners(scene: Group, name: string): Float32Array | null {
  const o = scene.getObjectByName(name); if (!(o instanceof Mesh)) return null; o.visible = false; scene.updateMatrixWorld(true);
  const p = o.geometry.getAttribute('position'), ix = o.geometry.getIndex(), n = ix ? ix.count : p.count, out = new Float32Array(n * 3), v = new Vector3(); for (let i = 0; i < n; i++) v.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(o.matrixWorld).toArray(out, i * 3); return out;
}
/** Door leaves that are part of the model: they open while somebody stands near and close behind them. */
function Leaves({ix, house, target}: {ix: ResidenceInteraction; house: MutableRefObject<Group | null>; target: MutableRefObject<Vector3>}) {
  const found = useRef<{o: Object3D; swing: number; now: number}[] | null>(null);
  useFrame((_, dt) => {
    const h = house.current; if (!h) return; found.current ??= (ix.leaves ?? []).filter((l) => l.swing).flatMap((l) => { const o = h.getObjectByName(l.node); return o ? [{o, swing: l.swing, now: 0}] : []; });
    const k = 1 - Math.exp(-Math.min(dt, .1) * 5); for (const l of found.current) { const p = l.o.position, near = Math.hypot(p.x - target.current.x, p.z - target.current.z) < 2.4 && Math.abs(target.current.y - p.y) < 1.5; if (Math.abs((near ? 1 : 0) - l.now) < .001) continue; l.now += ((near ? 1 : 0) - l.now) * k; l.o.rotation.y = l.swing * l.now; }
  });
  return null;
}

type Base = {transparent: boolean; opacity: number; depthWrite: boolean};
const viewKey = (v: Presentation) => (v.section ? [v.section.y, v.section.rect.x0, v.section.rect.x1, v.section.rect.z0, v.section.rect.z1].join() : '-') + (v.ghostFoliage ? ':ghost' : '') + (v.interior ? ':in' : '');

/** The house GLB. Applies the presentation to its own materials: section-cut planes (which also stop the cut parts
 * casting shadows, so daylight reaches the rooms) and ghosted foliage; every change is reversible. Also hands the
 * camera its triangles (one soup per material) for line-of-sight choices. */
function House({url, view, group, occ, onReady}: {url: string; view: Presentation; group: MutableRefObject<Group | null>; occ: MutableRefObject<Occluder[]>; onReady: (ix: ResidenceInteraction, mesh: Float32Array | null) => void}) {
  const gltf = useGLTF(url,true,true,sizedPictures) as unknown as {scene: Group; parser: {json: {nodes?: {extras?: Record<string, unknown>}[]}}};
  const planes = useMemo(() => [new Plane(), new Plane(), new Plane(), new Plane(), new Plane()], []);
  useEffect(() => { const ix = readInteraction(gltf.parser.json); if (ix) onReady(ix, ix.walk ? corners(gltf.scene, ix.walk) : null); }, [gltf, onReady]);
  useEffect(() => {
    group.current = gltf.scene;
    gltf.scene.updateMatrixWorld(true);
    const soups = new Map<string, number[]>(), v = new Vector3();
    gltf.scene.traverse((o) => {
      if (!(o instanceof Mesh) || !o.visible) return;
      const pos = o.geometry.getAttribute('position'), index = o.geometry.getIndex(), name = (o.material as Material).name, out = soups.get(name) ?? [];
      const n = index ? index.count : pos.count;
      for (let k = 0; k < n; k++) { v.fromBufferAttribute(pos, index ? index.getX(k) : k).applyMatrix4(o.matrixWorld); out.push(v.x, v.y, v.z); }
      soups.set(name, out);
    });
    occ.current = [...soups].map(([name, t]) => occluder(name, Float32Array.from(t)));
    return () => { group.current = null; occ.current = []; };
  }, [gltf, group, occ]);
  const key = viewKey(view);
  useEffect(() => {
    const s = view.section, ghost = view.ghostFoliage;
    if (s) { // clipped only where every plane agrees: above the cut and inside the box
      planes[0].set(new Vector3(0, -1, 0), s.y);
      planes[1].set(new Vector3(-1, 0, 0), s.rect.x0); planes[2].set(new Vector3(1, 0, 0), -s.rect.x1);
      planes[3].set(new Vector3(0, 0, -1), s.rect.z0); planes[4].set(new Vector3(0, 0, 1), -s.rect.z1);
    }
    const seen = new Set<Material>();
    gltf.scene.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      o.castShadow = true; o.receiveShadow = true;
      for (const m of (Array.isArray(o.material) ? o.material : [o.material]) as Material[]) {
        if (seen.has(m)) continue; seen.add(m);
        const base = (m.userData.base ??= {transparent: m.transparent, opacity: m.opacity, depthWrite: m.depthWrite}) as Base;
        const cut = !!s && !UNCUT.has(m.name), fade = ghost && UNCUT.has(m.name);
        m.clippingPlanes = cut ? planes : []; m.clipIntersection = true; m.clipShadows = true;
        m.transparent = fade || base.transparent; m.opacity = fade ? GHOST_OPACITY : base.opacity; m.depthWrite = fade ? false : base.depthWrite;
        m.colorWrite = true; m.needsUpdate = true;
      }
    });
    window.__lemuriaResidenceApplied = key;
  }, [gltf, key]); // eslint-disable-line react-hooks/exhaustive-deps -- `key` identifies the presentation
  return <primitive object={gltf.scene} dispose={null}/>;
}

/** The camera. Ten times a second it re-chooses the view (residence-view.ts `chooseView`): the room's presentation and
 * the preferred offset while the traveller is in clear sight past every drawn triangle, otherwise an alternative
 * offset, then the section cut, then ghosted foliage. Every few frames an independent three.js ray against the drawn
 * meshes checks that the traveller really is in view, for acceptance (`window.__lemuriaResidence.view`). */
function Follow({side, own, behind, sky, feet, gaze, held, body, above, target, ix, where, view, setView, house, occ, report}: {
  side: MutableRefObject<number>; own: MutableRefObject<boolean>; /** Behind the body in the rooms too, as near as their walls ask for. */ behind: boolean; sky: MutableRefObject<HemisphereLight | null>; feet: () => Vec3; gaze: MutableRefObject<{yaw: number; pitch: number}>; held: MutableRefObject<Set<string>>; body: MutableRefObject<Group | null>; above: MutableRefObject<number>;
  target: MutableRefObject<Vector3>; ix: ResidenceInteraction | null; where: MutableRefObject<{level: number; room: ResidenceRoom | null}>;
  view: Presentation; setView: (v: Presentation) => void; house: MutableRefObject<Group | null>; occ: MutableRefObject<Occluder[]>; report: MutableRefObject<ResidenceView>;
}) {
  const look = useRef(new Vector3()), first = useRef(true), want = useRef(new Vector3()), choice = useRef<ViewChoice | null>(null), since = useRef(1);
  const still = useRef(0), rest = useRef(0), atRest = useRef(false), last = useRef(new Vector3(NaN, 0, 0)), frames = useRef(0), ray = useMemo(() => new Raycaster(), []), chest = useMemo(() => new Vector3(), []), dir = useMemo(() => new Vector3(), []);
  const key = viewKey(view);
  useEffect(() => { still.current = 0; }, [key]);
  const boom = useRef(BACK), free = useRef(1), floor = useRef(NaN), low = useRef(0);
  /** The player's own view: behind the shoulder outside, nearer where a wall is in the way, and through their eyes in a room. */
  const ownView = (camera: PerspectiveCamera, dt: number) => {
    const [x, y, z] = feet(), g = gaze.current, room = where.current.room, indoors = !!room && !['court', 'terrace'].includes(room.use);
    if (!isWorldInputPaused()) for (const k of held.current) g.yaw += (TURN[k] ?? 0) * 1.6 * dt;
    if (!isWorldInputPaused()) g.yaw -= comeRound(side.current, dt);
    floor.current = Math.abs(y - floor.current) < 1.5 ? floor.current + (y - floor.current) * (1 - Math.exp(-14 * dt)) : y;   // stairs are a slope for the eyes
    const cp = Math.cos(g.pitch), dx = -Math.sin(g.yaw) * cp, dy = Math.sin(g.pitch), dz = -Math.cos(g.yaw) * cp, head = floor.current + EYE - (low.current += ((stooping() ? .45 : 0) - low.current) * (1 - Math.exp(-10 * dt)));
    const at = (b: number): Vec3 => { const s = SIDE * b / BACK; return [x - dx * b + Math.cos(g.yaw) * s, Math.max(floor.current + .25, head - dy * b), z - dz * b - Math.sin(g.yaw) * s]; };
    if ((!indoors || behind) && frames.current % 3 === 0) free.current = [1, .8, .6, .45, .3, .15].find((k) => !sightBlocked(occ.current, WHOLE, [x, head, z], at(BACK * k + .25))) ?? 0;
    const want = indoors && !behind ? 0 : BACK * free.current; boom.current += (want - boom.current) * (1 - Math.exp(-(want < boom.current ? 14 : 4) * dt));
    const c = at(boom.current); camera.position.set(...c); camera.lookAt(c[0] + dx, c[1] + dy, c[2] + dz);
    if (camera.fov !== 62) { camera.fov = 62; camera.near = .1; camera.updateProjectionMatrix(); }
    if (body.current) body.current.visible = boom.current > (behind ? .55 : 1);
    if (sky.current) { const k = 1 - Math.exp(-3 * dt); sky.current.intensity += ((indoors ? INDOORS : OUTSIDE) - sky.current.intensity) * k; sky.current.groundColor.lerp(indoors ? lime : sunlit, k); }
    if (viewKey(WHOLE) !== key) setView(WHOLE);
    rest.current = last.current.distanceToSquared(target.current) < 1e-6 ? rest.current + dt : 0; last.current.copy(target.current);
    frames.current++; first.current = true; choice.current = null;
    Object.assign(report.current, {cut: null, ghost: false, step: 0, camera: 0, clear: true, visible: true, inFrame: true, settled: rest.current >= .5 && window.__lemuriaResidenceApplied === key, frames: frames.current});
    if (window.__lemuriaResidence) window.__lemuriaResidence.view = {...report.current};
  };
  useFrame(({camera}, dt) => {
    if (own.current && camera instanceof PerspectiveCamera) return ownView(camera, Math.min(dt, .1));
    if (camera instanceof PerspectiveCamera && camera.fov !== 50) { camera.fov = 50; camera.near = .2; camera.updateProjectionMatrix(); }
    if (body.current) body.current.visible = true;
    if (sky.current) { sky.current.intensity = DAY; sky.current.groundColor.copy(soil); }
    const t = target.current;
    since.current += dt;
    // Standing still: the held camera (kept while walking so the view never flickers) gives way to the preferred
    // clear one, so the resting view depends only on where the traveller stands, not on the frames of the walk.
    rest.current = last.current.distanceToSquared(t) < 1e-6 ? rest.current + dt : 0; last.current.copy(t);
    if (ix && (since.current >= 0.1 || !choice.current)) {
      const prev = choice.current, c = chooseView(occ.current, ix, where.current.level, where.current.room, [t.x, t.y, t.z], rest.current >= 0.5 ? null : prev, Math.min(since.current, 0.25));
      since.current = 0; choice.current = c; atRest.current = rest.current >= 0.5;
      if (!prev || prev.camera !== c.camera || prev.step !== c.step) still.current = 0;
      if (viewKey(c.view) !== key) setView(c.view);
    }
    const offset = choice.current?.offset ?? [4.6, 6.2, 9.5];
    above.current = Math.atan2(offset[0], offset[2]);
    want.current.set(t.x + offset[0], t.y + offset[1], t.z + offset[2]);
    if (first.current) { camera.position.copy(want.current); look.current.copy(t); first.current = false; }
    const k = 1 - Math.exp(-Math.min(dt, 0.1) * 5);
    camera.position.lerp(want.current, k); look.current.lerp(t, k);
    camera.lookAt(look.current.x, look.current.y + 1, look.current.z);
    const settledNow = camera.position.distanceTo(want.current) < 0.08 && look.current.distanceTo(t) < 0.08 && window.__lemuriaResidenceApplied === key;
    still.current = settledNow ? still.current + 1 : 0;
    frames.current++;
    const r = report.current;
    if (frames.current % 6 === 0 || still.current === 6) {
      // In frame, and reached by a ray from the camera past everything still drawn (glass and ghosted foliage let it through)?
      chest.set(t.x, t.y + 1.2, t.z);
      const ndc = chest.clone().project(camera);
      dir.copy(chest).sub(camera.position); const dist = dir.length(); dir.normalize();
      ray.set(camera.position, dir); ray.near = 0; ray.far = Math.max(0, dist - 0.35);
      const hits = house.current ? ray.intersectObject(house.current as Object3D, true) : [];
      r.visible = !hits.some((h) => {
        const m = (h.object as Mesh).material as Material;
        if (m.name === 'glass' || (view.ghostFoliage && UNCUT.has(m.name))) return false;
        return UNCUT.has(m.name) || drawn(view.section, [h.point.x, h.point.y, h.point.z]);
      });
      r.inFrame = Math.abs(ndc.x) < 0.92 && Math.abs(ndc.y) < 0.92 && ndc.z < 1;
    }
    r.cut = view.section?.y ?? null; r.ghost = view.ghostFoliage; r.step = choice.current?.step ?? 0; r.camera = choice.current?.camera ?? 0;
    r.clear = choice.current?.clear ?? true; r.settled = still.current >= 6 && atRest.current; r.frames = frames.current; // settled = the resting view reached
    if (window.__lemuriaResidence) window.__lemuriaResidence.view = {...r};
  });
  return null;
}

/** Steps the walker every frame (keyboard, touch pad, guide) and commits the position to React ~30 times a second. */
function Walker({hands, world, state, input, heading, body, guide, onCommit, onArrive}: {
  /** The figure, moved every frame like the camera behind it. */ body: BodyMotion;
  /** Where forward goes: along the view. */ heading: () => number;
  hands?: MutableRefObject<HouseHands>; world: ResidenceWorld; state: MutableRefObject<WalkState>; input: MutableRefObject<{x: number; z: number; run: boolean; sprint?: boolean; jump?: boolean; crouch?: boolean}>;
  guide: MutableRefObject<Guide | null>; onCommit: (s: WalkState) => void; onArrive: () => void;
}) {
  const since = useRef(0);
  useFrame((_, dt) => {
    if (isWorldInputPaused()) return;
    const i = {...input.current, ...alongView(input.current.x, input.current.z, heading())}, t = Math.min(dt, 0.25), thumbs = hands?.current;
    if (stooping()) i.crouch = true;
    if (thumbs) { if (thumbs.run) i.sprint = true; if (thumbs.jump) { thumbs.jump = false; if (!guide.current) i.jump = true; } }
    if ((i.x || i.z) && guide.current) { guide.current = null; onArrive(); }
    if (guide.current) {
      // The guide steers in small steps of its own, so on a slow device it keeps walking pace instead of slow motion.
      const r = stepGuided(world, state.current, guide.current, i.run, Math.min(dt, 1.5), asMade() ? undefined : stepHouse);
      state.current = r.state; guide.current = r.guide.legs.length ? r.guide : null;
      if (!guide.current) onArrive();
    } else state.current = asMade() ? stepResidence(world, state.current, {...i, run: i.run || !!i.sprint}, t) : stepHouse(world, state.current, i, t);
    input.current.jump = false;
    body.current.carry = (x, z) => { state.current = carryHouse(world, state.current, x, z); };
    const s = state.current, {x, z} = s.loco.position, v = s.loco.velocity, speed = Math.hypot(v.x, v.z), b = body.current, by = speed > .2 ? Math.atan2(v.x, v.z) - b.yaw : 0;
    if (s.loco.mover) { const m = s.loco.mover, ix = world.ix; Object.assign(b, {x, y: m.y, z, speed: m.speed, yaw: m.yaw, mover: m, ground: world.mesh ? ((px: number, pz: number, py: number) => world.mesh!.grid.floor(px, pz, py)) : (px: number, pz: number) => treadAt(ix, s.level, {x: px, z: pz})}); }
    else Object.assign(b, {mover: undefined, x, y: s.y ?? heightAt(world.ix, s.level, s.loco.position), z, speed, yaw: b.yaw + Math.atan2(Math.sin(by), Math.cos(by)) * (1 - Math.exp(-14 * t))});
    since.current += dt;
    if (since.current > 1 / 30) { since.current = 0; onCommit(state.current); }
  });
  return null;
}

/** Which way the listener faces, for hearing which side a voice comes from. */
function Ears({yaw, target, own, gaze}: {yaw: MutableRefObject<number>; target: MutableRefObject<Vector3>; own: MutableRefObject<boolean>; gaze: MutableRefObject<{yaw: number}>}) { useFrame(({camera}) => { yaw.current = own.current ? gaze.current.yaw : Math.atan2(camera.position.x - target.current.x, camera.position.z - target.current.z); }); return null; }

export function ResidenceExplorer({id, name, root = residenceRoot, eyes = 'own', command, onStatus, onRooms, onInteraction, hands}: {hands?: MutableRefObject<HouseHands>; id: string; name: string; root?: string; eyes?: Eyes; command: ExplorerCommand | null; onStatus: (s: ExplorerStatus) => void; onRooms?: (rooms: ResidenceRoom[]) => void; onInteraction?: (ix: ResidenceInteraction) => void}) {
  const {value} = useHigherSelf(), resting = useContext(WorldRest);// a menu is open over the house
  const [ix, setIx] = useState<ResidenceInteraction | null>(null), [mesh, setMesh] = useState<Float32Array | null>(null), [attempt, setAttempt] = useState(0);
  const world = useMemo(() => (ix ? residenceWorld(ix, mesh) : null), [ix, mesh]);
  const opened = useMemo(() => (next: ResidenceInteraction, walk: Float32Array | null) => { setMesh(walk); setIx(next); }, []);
  useEffect(() => { if (ix) { onRooms?.(ix.rooms); onInteraction?.(ix); } }, [ix, onRooms, onInteraction]);
  const start: Place = useMemo(() => (ix ? {level: 0, p: {x: ix.markers.exit[0], z: ix.site.z1 - 1.2}} : {level: 0, p: {x: 0, z: 12}}), [ix]);
  const state = useRef<WalkState>(restingWalk(start)), input = useRef<{x: number; z: number; run: boolean; sprint?: boolean; jump?: boolean; crouch?: boolean}>({x: 0, z: 0, run: false}), guide = useRef<Guide | null>(null), held = useRef(new Set<string>()), side = useRef(0);
  const target = useRef(new Vector3(0, 0, 12));
  // A guide shows the way from above; the first step or look of one's own comes back to the own eyes: into the room, or where the body faces outdoors.
  const stage = useRef<HTMLDivElement>(null), gaze = useRef({yaw: 0, pitch: -.08}), led = useRef(false), own = useRef(eyes !== 'above'), above = useRef(0), course = useRef<number | null>(null), figure = useRef<Group | null>(null), sky = useRef<HemisphereLight | null>(null);
  useEffect(() => { led.current = false; own.current = eyes !== 'above'; }, [eyes]);
  const mine = () => { if (!led.current) return; led.current = false; own.current = eyes !== 'above'; if (!own.current) return;
    const b = body.current, r = where.current.room, indoors = !!r && !['court', 'terrace'].includes(r.use);
    gaze.current = {yaw: indoors ? openYaw(occ.current, [b.x, b.y + EYE, b.z]) : b.yaw + Math.PI, pitch: -.08}; };
  const lead = () => { led.current = true; own.current = false; };
  useMouseLook(stage, (dx, dy) => { if (isWorldInputPaused()) return false; if (dx || dy) mine(); if (!own.current) return false; turn(gaze.current, dx, dy); return true; });
  /** Along the view. From above the camera picks its own side of the house: forward is up the screen, and stays so until the key is let go. */
  const heading = () => { if (own.current) { course.current = null; return gaze.current.yaw; } if (!input.current.x && !input.current.z) { course.current = null; return 0; } return course.current ??= Math.round(above.current / (Math.PI / 2)) * Math.PI / 2; };
  const [shown, setShown] = useState<WalkState>(state.current), [guiding, setGuiding] = useState<string | null>(null), [note, setNote] = useState('');
  // Before anything is drawn or told to friends: the waiting spot of a house still loading lies close enough to open its front door.
  useLayoutEffect(() => { state.current = restingWalk(start); setShown(state.current); guide.current = null; setGuiding(null); gaze.current = {yaw: 0, pitch: -.08}; Object.assign(body.current, {x: start.p.x, z: start.p.z, yaw: Math.PI}); }, [start]);
  const p = shown.loco.position, y = ix ? shown.y ?? heightAt(ix, shown.level, p) : 0, room = ix ? roomAt(ix, shown.level, p) : null;
  const inside = !!room && !['court', 'terrace'].includes(room.use);
  // The presentation (section cut, ghosted foliage) is chosen by the camera (Follow) for the room the traveller is in.
  const [view, setView] = useState<Presentation>({section: null, ghostFoliage: false, interior: false});
  const where = useRef({level: shown.level, room}), house = useRef<Group | null>(null), occ = useRef<Occluder[]>([]);
  const report = useRef<ResidenceView>({cut: null, ghost: false, step: 0, camera: 0, clear: true, visible: false, inFrame: false, settled: false, frames: 0});
  where.current = {level: shown.level, room};
  target.current.set(p.x, y, p.z);

  // Playing together: this house is a place of its own, and everyone in it is seen where they stand.
  const {live} = useLive(); useLiveState(live);
  const together = Boolean(live?.inside), ears = useRef(0), here = useRef<ResidenceInteraction | null>(null), acting = useRef<string>('idle');
  const body = useRef<BodyMotion['current']>({x: p.x, y, z: p.z, yaw: Math.PI, speed: 0});
  here.current = ix; acting.current = together ? live!.me().act : 'idle';
  useEffect(() => {
    if (!live || !world) return;
    return live.enterScene({pose: () => ({place: housePlace(id), ...body.current, speed: Math.min(20, body.current.speed), act: body.current.speed > 3.2 ? 'run' : body.current.speed > 0.15 ? 'walk' : 'idle'}), yaw: () => ears.current,
      room: (q) => { const h = here.current; if (!h) return null; const level = h.levels.reduce((b, l, i) => (Math.abs(l.y - q.y) < Math.abs(h.levels[b].y - q.y) ? i : b), 0), r = roomAt(h, level, q); return r && !['court', 'terrace'].includes(r.use) ? level + '/' + r.name : null; }});
  }, [live, world, id]);
  // Arriving beside someone: a clear spot near them when the walker can reach one, otherwise the usual gate.
  useEffect(() => {
    if (!live?.arrival || live.arrival.place !== housePlace(id) || !world || !ix) return;
    const a = live.takeArrival(housePlace(id)); if (!a) return;
    const level = a.y === undefined ? 0 : ix.levels.reduce((b, l, i) => (Math.abs(l.y - a.y!) < Math.abs(ix.levels[b].y - a.y!) ? i : b), 0);
    const spot = standBeside(world, start, level, a); if (!spot) return;
    state.current = restingWalk(spot); Object.assign(body.current, {x: spot.p.x, z: spot.p.z}); guide.current = null; setGuiding(null); setShown(state.current); live.leapt();
  }, [live, live?.arrival, world, ix, id, start]);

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
    guide.current = route; if (route) lead();
    setGuiding(route ? goal[0] : null);
    setNote(route ? 'Walking to ' + goal[0] + '…' : 'No clear way to ' + goal[0] + ' from here.');
  }, [command, world, ix]);

  useEffect(() => {
    const floor = ix?.levels[shown.level]?.name ?? 'ground';
    onStatus({level: shown.level, floor, room: room?.name ?? null, inside, guiding, note, x: p.x, z: p.z});
    window.__lemuriaResidence = {id, ready: !!world, level: shown.level, x: +p.x.toFixed(2), y: +y.toFixed(2), z: +p.z.toFixed(2), room: room?.name ?? null, inside, guiding, view: {...report.current}};
  }, [shown, room?.name, inside, guiding, note, ix, id, onStatus, p.x, p.z, y, world]);
  useEffect(() => () => { delete window.__lemuriaResidence; delete window.__lemuriaResidenceApplied; }, []);

  // Keyboard: arrows or WASD walk where the view looks, Shift runs; typing in a field never moves the traveller.
  useEffect(() => {
    const sync = () => { let x = 0, z = 0; for (const k of held.current) { const v = keys[k]; if (v) { x += v[0]; z += v[1]; } } input.current = {...input.current, x, z, run: false, sprint: [...RUN].some((k) => held.current.has(k))}; if (x || z) mine(); };
    const down = (e: KeyboardEvent) => { if (isWorldInputPaused() || e.ctrlKey || e.metaKey || e.altKey || (e.target instanceof HTMLElement && e.target.closest('input,textarea,select,[contenteditable=true]'))) return; const k = e.code; if (k === 'Space' && !(e.target instanceof HTMLElement && e.target.closest('button,a,[role=button]'))) { e.preventDefault(); if (!e.repeat && !guide.current) { input.current.jump = true; mine(); } return; } if (keys[k] || TURN[k] || RUN.has(k)) { if (!RUN.has(k)) e.preventDefault(); held.current.add(k); if (TURN[k]) mine(); sync(); } };
    const up = (e: KeyboardEvent) => { held.current.delete(e.code); sync(); };
    const blur = () => { held.current.clear(); sync(); };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', blur);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- `mine` reads refs
  // A key held while a menu opens is let go there: nobody walks on by themselves afterwards.
  useEffect(() => { if (resting) { held.current.clear(); input.current = {x: 0, z: 0, run: false}; } }, [resting]);
  const commit = useMemo(() => (s: WalkState) => setShown(s), []);
  /** Where the feet are this very frame (the page itself hears of it 30 times a second). */
  const feet = (): Vec3 => { const s = state.current, q = s.loco.position; return [q.x, ix ? s.y ?? heightAt(ix, s.level, q) : 0, q.z]; };
  const arrive = useMemo(() => () => { setGuiding(null); setNote(''); }, []);
  const traveller = useMemo(() => () => ({level: state.current.level, x: state.current.loco.position.x, z: state.current.loco.position.z}), []);
  const others = useMemo(() => () => live && ix ? live.bodies(housePlace(id)).map((q) => ({level: floorAt(ix.levels, q.y), x: q.x, z: q.z})) : [], [live, ix, id]);
  const url = root + id + '.glb', pixels = useScreenPixels();

  return <div ref={stage} className="relative h-full w-full [&_canvas]:touch-none">
    <Boundary key={attempt} fallback={<div role="alert" className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-sm text-[#f3ead6]"><p>The 3D residence did not load. The concept notes are still available.</p><button type="button" className="min-h-11 rounded-lg border border-[#d8b36a] px-3" onClick={() => { useGLTF.clear(url); setAttempt((n) => n + 1); }}>Retry</button></div>}>
      <Canvas frameloop={resting ? 'never' : 'always'} shadows dpr={pixels.dpr} camera={{position: [6, 7, 22], fov: 50, near: 0.2, far: 220}} gl={{antialias: true}} onCreated={({gl}) => { gl.localClippingEnabled = true; }} data-testid="residence-canvas"><SteadyClock/>{pixels.steady}
        <color attach="background" args={['#cfe2dc']}/><fog attach="fog" args={['#cfe2dc', 45, 140]}/>
        <hemisphereLight ref={sky} args={['#eef8f3', SOIL, DAY]}/>
        {/* sunlit ground lights what looks down: eaves, soffits, the undersides of the trees */}
        <directionalLight position={[0, -20, 0]} intensity={2.6} color={SUNLIT}/>
        <directionalLight position={[16, 24, 12]} intensity={2.3} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-20} shadow-camera-right={20} shadow-camera-top={20} shadow-camera-bottom={-20} shadow-bias={-0.0004}/>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow><circleGeometry args={[90, 64]}/><meshStandardMaterial color="#7b8752" roughness={1}/></mesh>
        <Suspense fallback={null}>
          <House url={url} view={view} group={house} occ={occ} onReady={opened}/>
          {ix && <>
            <mesh position={[ix.markers.entry[0], Math.max(0.3, ix.markers.entry[1]) + 0.03, ix.markers.entry[2]]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.55, 0.7, 40]}/><meshBasicMaterial color="#d8b36a" toneMapped={false}/></mesh>
            <mesh position={[ix.markers.exit[0], heightAt(ix, 0, {x: ix.markers.exit[0], z: ix.markers.exit[2]}) + 0.04, ix.markers.exit[2]]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.7, 0.9, 48]}/><meshBasicMaterial color="#3fd0c0" toneMapped={false}/></mesh>
            {world && <Walker hands={hands} world={world} state={state} input={input} heading={heading} body={body} guide={guide} onCommit={commit} onArrive={arrive}/>}
            {ix.leaves && <Leaves ix={ix} house={house} target={target}/>}
            <PlaceDoors ix={ix} traveller={traveller} others={others}/>
            <group ref={figure}><Character made appearance={value} motion={body} act={acting} animated/></group>
            {together && <><Ears yaw={ears} target={target} own={own} gaze={gaze}/><RemotePlayers live={live!} place={housePlace(id)} hide={(h) => !!view.section && h > view.section.y - 0.3}/></>}
          </>}
          <Follow side={side} own={own} behind={eyes === 'behind'} sky={sky} feet={feet} gaze={gaze} held={held} body={figure} above={above} target={target} ix={ix} where={where} view={view} setView={setView} house={house} occ={occ} report={report}/>
        </Suspense>
      </Canvas>
    </Boundary>
    <span className="sr-only" aria-live="polite">{name}{room ? ': ' + room.name : ''}</span>
    <WalkStick disabled={resting} onMove={(v) => { side.current = v.x; input.current = {...input.current, ...v, run: runs(v)}; if (v.x || v.z) mine(); }}/>
  </div>;
}
