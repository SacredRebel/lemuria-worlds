// One masterwork, entered: walk (keys, drag, touch pads), guided tour, sun by hour and season over the site's real skyline,
// placed sound, and VR through the shared WorldXR session. The feet always follow the model's own walk mesh, in VR too.
// The optional activities (sanctuary.ts, SanctuaryPanel.tsx) act on this one walker in this one canvas.
import {WalkStick} from '../../game/WalkStick';
import {comeRound, runs} from '../../game/walk-thumb';
import {asMade, handsOf, meshPlace} from '../../game/kit-walk';
import {carryMover} from '../../game/carry';
import {STOOP_THUMB, stoop, stooping, useStoop} from '../../game/stoop';
import {Character, type BodyMotion} from '../../avatar-pack/Character';
import {probe} from '../../avatar-pack/probe';
import {useHigherSelf} from '../../avatar-pack/useHigherSelf';
import {createMover, place as putMover, stepMover, TABLE, type Mover} from '../../movement/index.mjs';
import {SteadyClock} from '../../shared/spatial/SteadyClock';
import {masterworkFrameSeconds} from './guide-clock';
import {useScreenPixels} from '../../shared/spatial/screen-pixels';
import {sizedPictures} from '../../game/pictures';
import {WorldRest} from '../../game/world-rest';
import {turn, useMouseLook} from '../../game/mouse-look';
import {goLand, useDesk, useWay, useWorldSide, type Row} from '../../game/new-menu/side';
import {Suspense, useCallback, useContext, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode, type RefObject} from 'react';
import {Canvas, useFrame, useThree} from '@react-three/fiber';
import {PerspectiveCamera, useGLTF} from '@react-three/drei';
import {BackSide, BufferAttribute, BufferGeometry, Color, DirectionalLight, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PMREMGenerator, Quaternion, Raycaster, Scene, ShaderMaterial, SphereGeometry, Vector3, type PerspectiveCamera as Cam, type WebGLRenderer} from 'three';
import {WorldXR, type WorldXRMode} from '../../shared/spatial/WorldXR';
import {ComfortVignette} from '../../shared/spatial/ComfortVignette';
import {XRComfortControls, useComfortSettings} from '../../shared/spatial/XRComfortControls';
import { easeVignette, SEATED_LIFT, smoothTurn, snapTurn, vignetteTarget, type ComfortSettings, type PadInput, type SnapState} from '../../shared/spatial/xr-comfort';
import {EYE, WalkGrid, type P3} from './walk-grid';
import {chooseSeat,leaveSeat,stepSeat,type SeatRun,type SeatPhase} from './temple-seat';
import {clock, SEASONS, skylineAt, sunAt, type Season} from './sun';
import {arrive, modelUrl, roomAt, tourAt, type Interaction, type Space} from './spaces';
import {SpaceSound} from './spatial-audio';
import {nearestBowl,nearestInstrument,nextSeal,clue,SHAPES,SEAL,PRACTICE_PLACE,PRACTICE_MARK,PRACTICE_ROOMS} from './resonance-practice';
import {readPlaceProgress,updatePlaceProgress,placeRecord,recordVisit,encodePlaceProgress} from '../../game/place-interactions';
import {finishBuilding, useLibrary} from '../living-earth/render/library';
import type {Sun} from '../living-earth/render/Daylight';
import {breathAt, breathStart, clumps, isPlant, nearestPlant, NOTICE, PLANTS, type Clump, type Pace, type PlantId} from './sanctuary';
import {BreathLine, btn, SanctuaryPanel, type BreathRun} from './SanctuaryPanel';
import type {Keeper} from './useKept';
import {useLive, useLiveState} from '../../multiplayer/live/LiveProvider';
import {RemotePlayers} from '../../multiplayer/live/RemotePlayers';
import {housePlace} from '../../multiplayer/live/places';
import {nothingComing} from '../../game/new-menu/loaded';

type Walker = {/** The view behind one's own body, beside the own eyes: the boom is how far the camera stands off now, low the floor as the camera feels it. */ behind?: boolean; boom?: number; low?: number; /** The Run button of a phone: stays on until it is pressed again. */ fast?: boolean; /** The movement kit's state: soft starts and stops, jumps, the same speeds as everywhere. */ body?: Mover; p: P3; yaw: number; pitch: number; keys: Set<string>; pad: [number, number]; tour: number | null; room: string; note: string; sit: boolean; speed: number; guide: Guide | null; seat:SeatRun|null};
type Guide = {to: string; path: P3[]; at: number; look: P3; end: number; /** How fast it leads now, m/s. */ v?: number};
type Hud = {bowl:number|null; gong:number|null; seat:SeatPhase|null; cushion:string|null; plant: PlantId | null; sit: boolean; guide: string | null; room: string; note: string; tour: boolean; station: {title: string; text: string} | null};
declare global { interface Window { __lemuriaMasterwork?: {slug: string; ready: boolean; position: P3; room: string; tour: number | null; sun: number; sound: string; vr: boolean; calls: number; triangles: number; guide: string | null; plant: string | null; sit: boolean; breath: number | null; canvases: number; seat?:string|null; seatPhase?:SeatPhase|null} } }
/** Eyes of someone seated on the ground cushions and low benches the models carry. */
const SIT_EYE = 1.12;
/** The view behind the body: how far off, how much to the side, and how much lower the eyes are in a crouch. */
const BACK = 3.1, SIDE = .3, LOW = .45;

/** One step of the traveller on the kit, from wherever the tour, the guide or a place button has put them. push: metres of a stick, seen from the eyes. */
function stride(w: Walker, grid: WalkGrid, side: number, ahead: number, yaw: number, dt: number, full: boolean) {
  const b = w.body ??= createMover(w.p[0], w.p[1], w.p[2], yaw + Math.PI); if (Math.abs(b.x - w.p[0]) + Math.abs(b.z - w.p[2]) > 1e-6) putMover(b, w.p[0], w.p[1], w.p[2], yaw + Math.PI);
  const s = Math.sin(yaw), k = Math.cos(yaw), h = handsOf(-s * ahead + k * side, -k * ahead - s * side, {full, fast: w.keys.has('run') || !!w.fast, jump: w.keys.delete('jump')});
  stepMover(b, w.behind ? h : {...h, face: yaw + Math.PI}, meshPlace(grid, b), dt); w.p = [b.x, b.y, b.z];
}

const SKY_V = 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}';
const SKY_F = 'uniform vec3 sun;varying vec3 d;void main(){vec3 n=normalize(d);float h=max(n.y,0.0),s=clamp(sun.y*3.0+.25,0.0,1.0);vec3 top=mix(vec3(.012,.02,.05),vec3(.12,.27,.55),s),low=mix(vec3(.05,.05,.08),vec3(.62,.72,.80),s);float g=max(dot(n,sun),0.0),dusk=smoothstep(.45,.0,abs(sun.y))*s;low=mix(low,vec3(.95,.55,.28),dusk*pow(g,3.0)*.8);vec3 c=mix(low,top,pow(h,.45));c+=vec3(1.0,.85,.6)*(pow(g,900.0)*18.0+pow(g,24.0)*.25)*step(-.02,sun.y);if(n.y<0.0)c=mix(low*.6,vec3(.16,.14,.09)*(s*.8+.1),min(1.0,-n.y*6.0));gl_FragColor=vec4(c,1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';

/** Sky, sunlight, reflections and the ground out to the site's own skyline (from the 10 m terrain, not a photograph). */
function Site({hour, season, skyline, pad, walker}: {hour: number; season: Season; skyline: number[]; pad: number; walker: MutableRefObject<Walker>}) {
  const {gl, scene} = useThree(), light = useRef<DirectionalLight>(null), sun = useMemo(() => sunAt(hour, SEASONS[season].decl), [hour, season]);
  const over = sun.altitude - skylineAt(skyline, sun.azimuth), up = Math.max(0, Math.min(1, over / 1.5));
  const sky = useMemo(() => new ShaderMaterial({side: BackSide, depthWrite: false, fog: false, uniforms: {sun: {value: new Vector3()}}, vertexShader: SKY_V, fragmentShader: SKY_F}), []);
  const hills = useMemo(() => {
    const g = new BufferGeometry(), N = 144, p: number[] = [], c: number[] = [], ix: number[] = [], near = new Color('#7d7748'), far = new Color('#8f9484'), R = [pad - .4, pad + 30, 220, 800];
    for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, e = Math.tan(skylineAt(skyline, i / N * 360) * Math.PI / 180); R.forEach((r, k) => { p.push(Math.sin(a) * r, k < 2 ? -.06 : (k === 2 ? .28 : 1) * e * r - (k === 2 ? 1 : 0), -Math.cos(a) * r); const q = near.clone().lerp(far, k / 3).multiplyScalar(.97 + .04 * Math.sin(i * .7 + k)); c.push(q.r, q.g, q.b); }); }
    for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) { const a = i * 4 + k; ix.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); }
    g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(c), 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }, [skyline, pad]);
  useEffect(() => {
    sky.uniforms.sun.value.set(...sun.dir); const s = new Scene(), geo = new SphereGeometry(50, 32, 16); s.add(new Mesh(geo, sky)); const pm = new PMREMGenerator(gl), old = scene.environment, t = pm.fromScene(s, 0, .1, 100); scene.environment = t.texture; (scene as Scene & {environmentIntensity: number}).environmentIntensity = .55; geo.dispose(); pm.dispose();
    return () => { scene.environment = old; t.dispose(); };
  }, [gl, scene, sky, sun]);
  useEffect(() => { const l = light.current; if (l) { scene.add(l.target); gl.shadowMap.needsUpdate = true; } }, [scene, gl, sun]);
  useEffect(() => () => { sky.dispose(); hills.dispose(); }, [sky, hills]);
  // A large place gets its shadows round the walker, as fine as in a small one.
  const big = pad > 60, S = big ? 44 : pad * 1.15, at = useRef<[number, number]>([1e9, 1e9]);
  useFrame(() => { const l = light.current; if (!l || !big) return; const [x, y, z] = walker.current.p; if (Math.hypot(x - at.current[0], z - at.current[1]) < 6) return; at.current = [x, z]; l.target.position.set(x, y, z); l.position.set(x + sun.dir[0] * 90, y + Math.max(.02, sun.dir[1]) * 90, z + sun.dir[2] * 90); l.target.updateMatrixWorld(); });
  useEffect(() => { at.current = [1e9, 1e9]; }, [sun, big]);
  const warm = Math.max(0, 1 - sun.altitude / 25);
  return <><mesh material={sky} frustumCulled={false}><sphereGeometry args={[1500, 32, 16]}/></mesh>
    <mesh geometry={hills} receiveShadow><meshStandardMaterial vertexColors roughness={1} side={DoubleSide}/></mesh>
    <directionalLight ref={light} castShadow position={[sun.dir[0] * 90, Math.max(.02, sun.dir[1]) * 90, sun.dir[2] * 90]} intensity={3.4 * up} color={new Color('#fff1dc').lerp(new Color('#ffa766'), warm)} shadow-mapSize={[2048, 2048]} shadow-bias={-.0004} shadow-normalBias={.04} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S} shadow-camera-near={5} shadow-camera-far={190}/>
    <hemisphereLight args={['#dfe9f2', '#a5865c', .42 + .5 * Math.max(0, Math.min(1, sun.altitude / 30))]}/></>;
}

/** Phones keep plain colours; the surface pictures are for machines with room for them. */
const ROOMY = typeof window !== 'undefined' && !matchMedia('(pointer: coarse)').matches && !(navigator as {connection?: {saveData?: boolean}}).connection?.saveData;
function Building({slug, surfaces, onReady}: {slug: string; /** Lay the stone, wood and earth of Living Earth on it. */ surfaces: boolean; onReady: (info: Interaction, walk: WalkGrid, scene: Group, plants: Clump[]) => void}) {
  const gltf = useGLTF(modelUrl(slug, ROOMY),true,true,sizedPictures) as unknown as {scene: Group; parser: {json: {nodes: {extras?: {interaction?: Interaction}}[]}}};
  useEffect(() => {
    const info = gltf.parser.json.nodes[0].extras?.interaction; if (!info) throw Error('This model carries no walk data.');
    let walk: Float32Array | null = null; const v = new Vector3(), plants: Clump[] = [];
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((o) => {
      if (!(o instanceof Mesh)) return; const m = o.material as MeshStandardMaterial;
      if (o.name === 'collider') { const p = o.geometry.getAttribute('position'), ix = o.geometry.getIndex()!; walk = new Float32Array(ix.count * 3); for (let i = 0; i < ix.count; i++) { v.fromBufferAttribute(p, ix.getX(i)).applyMatrix4(o.matrixWorld); walk.set([v.x, v.y, v.z], i * 3); } o.visible = false; return; }
      const clear = m.name === 'glass' || m.name === 'water'; o.castShadow = !clear && m.name !== 'glow'; o.receiveShadow = true;
      if (m.name === 'glow') m.emissiveIntensity = 3;
      if (isPlant(m.name)) { const p = o.geometry.getAttribute('position'); plants.push(...clumps(m.name, (function* () { for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); yield [v.x, v.y, v.z] as P3; } })())); }
    });
    if (!walk) throw Error('This model carries no walk mesh.');
    onReady(info, new WalkGrid(walk, Math.max(info.pad_m, Math.hypot(info.spawn[0], info.spawn[2]) + 3), info.pits), gltf.scene, plants);
  }, [gltf, onReady]);
  const lib = useLibrary(surfaces && ROOMY ? 512 : 0);
  useEffect(() => (lib ? finishBuilding(gltf.scene, lib, null, {} as Sun) : undefined), [gltf, lib]);
  return <primitive object={gltf.scene}/>;
}

/** The rhythm as a soft light ahead of where the traveller began, seen in VR too. With reduced motion it only brightens. */
function Orb({run, calm}: {run: BreathRun; calm: boolean}) {
  const ref = useRef<Mesh>(null);
  useFrame(() => { const o = ref.current; if (!o) return; const {fill} = breathAt((Date.now() - run.start) / 1000, run.pace); o.scale.setScalar(calm ? .3 : .2 + fill * .22); (o.material as MeshBasicMaterial).opacity = .25 + fill * .45; });
  return <mesh ref={ref} position={run.at} renderOrder={5}><sphereGeometry args={[1, 32, 20]}/><meshBasicMaterial color="#ffe3ac" transparent opacity={.3} depthWrite={false}/></mesh>;
}

function Traveller({slug, walker, info, grid, building, xr, comfort, sound, shown, onHud, echo, hour, plants, noticed, breath}: {plants: Clump[]; noticed: readonly PlantId[]; breath: BreathRun | null; slug: string; walker: MutableRefObject<Walker>; info: Interaction; grid: WalkGrid; building: Group; xr: boolean; comfort: ComfortSettings; sound: MutableRefObject<SpaceSound | null>; shown: MutableRefObject<Hud>; onHud: (h: Hud) => void; echo: boolean; hour: number}) {
  const rig = useRef<Group>(null), cam = useRef<Cam>(null), spot = useRef<Mesh>(null), ray = useRef<Mesh>(null), {gl} = useThree();
  const mem = useRef({roof: false, at: 0, snap: {armed: true} as SnapState, dim: 0, cast: new Raycaster(), aim: null as P3 | null}), dim = useRef(0);
  const live = useRef({comfort, sound}); live.current = {comfort, sound};
  // Entering or leaving VR keeps the traveller where they stand.
  useEffect(() => { const c = cam.current, r = rig.current; if (!c || !r) return; const w = walker.current; w.tour = null; w.guide = null; w.sit = false; w.seat=null; r.rotation.set(0, xr ? w.yaw : 0, 0); if (!xr) { c.position.set(0, EYE, 0); c.fov = 62; c.updateProjectionMatrix(); } else c.rotation.set(0, 0, 0); }, [xr, walker]);
  const aimFrom = useCallback((frame: XRFrame, src: XRInputSource): {from: Vector3; dir: Vector3; hit: P3 | null} | null => {
    const space = gl.xr.getReferenceSpace(), pose = space && frame.getPose(src.targetRaySpace, space), r = rig.current; if (!pose || !r) return null;
    const o = pose.transform.orientation, t = pose.transform.position, from = r.localToWorld(new Vector3(t.x, t.y, t.z)), dir = new Vector3(0, 0, -1).applyQuaternion(new Quaternion(o.x, o.y, o.z, o.w)).applyQuaternion(r.quaternion);
    // A thrown arc, stepped every 25 cm, lands on the first floor a body can stand on.
    const p = from.clone(), v = dir.clone().multiplyScalar(7), dt = .035; for (let i = 0; i < 70; i++) { const y0 = p.y; p.addScaledVector(v, dt); v.y -= 9.8 * dt; if (Math.hypot(p.x, p.z) > grid.reach) return {from, dir, hit: null}; const f = grid.floor(p.x, p.z, y0 + .02); if (v.y < 0 && f > -9 && p.y <= f) return {from, dir, hit: grid.blocked(p.x, p.z, f) ? null : [p.x, f, p.z]}; }
    return {from, dir, hit: null};
  }, [gl, grid]);
  useEffect(() => {
    if (!xr) return; const s = gl.xr.getSession(); if (!s) return;
    const go = (e: XRInputSourceEvent) => { const a = aimFrom(e.frame, e.inputSource), r = rig.current, c = cam.current; if (!a?.hit || !r || !c) return; const h = new Vector3(c.position.x, 0, c.position.z).applyQuaternion(r.quaternion); walker.current.p = a.hit; r.position.set(a.hit[0] - h.x, a.hit[1], a.hit[2] - h.z); };
    s.addEventListener('select', go); return () => s.removeEventListener('select', go);
  }, [xr, gl, aimFrom, walker]);
  useFrame(({clock: ck}, dt0, frame) => {
    const r = rig.current, c = cam.current, w = walker.current, m = mem.current; if (!r || !c) return; const K = w.keys, was = w.p;
    const manual = ['f','b','r','l'].some(k=>K.has(k)) || w.pad.some(v=>v!==0);
    const dt = masterworkFrameSeconds(dt0, {xr, guided:!!w.guide&&!w.seat&&!manual, visible:!document.hidden}); let look: Vector3;
    if (xr && frame) {
      const f = frame as XRFrame, set = live.current.comfort, src = Array.from(f.session.inputSources), pads = src.filter((i) => i.gamepad).map((i) => ({handedness: i.handedness, axes: i.gamepad!.axes, buttons: i.gamepad!.buttons})) as PadInput[], head = new Vector3(c.position.x, 0, c.position.z).applyQuaternion(r.quaternion);
      const stick = (h: string) => { const a = pads.find((q) => q.handedness === h)?.axes ?? []; return a.length >= 4 ? [a[2], a[3]] : [a[0] ?? 0, a[1] ?? 0]; }, [tx] = stick('right'), [mx, mz] = stick('left'); let turn = 0, speed = 0;
      if (set.turn === 'snap') { const q = snapTurn(tx, m.snap, set.snapDegrees); m.snap = q.state; turn = q.turn; } else if (set.turn === 'smooth') turn = smoothTurn(tx, dt);
      if (turn) { const k = -turn * Math.PI / 180, x = r.position.x + head.x, z = r.position.z + head.z; r.rotation.y += k; head.set(c.position.x, 0, c.position.z).applyQuaternion(r.quaternion); r.position.x = x - head.x; r.position.z = z - head.z; }
      look = new Vector3(0, 0, -1).applyQuaternion(c.quaternion).applyQuaternion(r.quaternion);
      let want: [number, number] = [r.position.x + head.x, r.position.z + head.z];
      if (set.smoothMove && Math.hypot(mx, mz) > .18) { speed = TABLE.walk; const a = Math.atan2(look.x, look.z); want = [want[0] + (-Math.sin(a) * mz - Math.cos(a) * mx) * speed * dt, want[1] + (-Math.cos(a) * mz + Math.sin(a) * mx) * speed * dt]; }
      // Real steps count too: the floor rises and falls under the head; a wall holds artificial movement, never the head itself.
      const next = grid.walk(w.p, want[0] - w.p[0], want[1] - w.p[2]); if (speed) { r.position.x = next[0] - head.x; r.position.z = next[2] - head.z; w.p = next; } else { const y = grid.stand(want[0], want[1], w.p[1]); w.p = [want[0], y ?? w.p[1], want[1]]; }
      r.position.y += (w.p[1] + (set.seated ? SEATED_LIFT : 0) - r.position.y) * Math.min(1, dt * 12);
      m.dim = easeVignette(m.dim, vignetteTarget(set.vignette, speed, set.turn === 'smooth' ? Math.abs(turn) / Math.max(dt, .001) : 0), dt); dim.current = m.dim;
      const hand = src.find((i) => i.targetRayMode === 'tracked-pointer' && i.handedness === 'right') ?? src[0], a = hand ? aimFrom(f, hand) : null;
      if (spot.current) { spot.current.visible = !!a?.hit; if (a?.hit) spot.current.position.set(a.hit[0], a.hit[1] + .03, a.hit[2]); }
      if (ray.current) { ray.current.visible = !!a; if (a) { ray.current.position.copy(a.from); ray.current.quaternion.setFromUnitVectors(new Vector3(0, 0, -1), a.dir); } }
    } else {
      if (spot.current) spot.current.visible = false; if (ray.current) ray.current.visible = false; dim.current = 0;
      // A slow picture is walked in short steps: the same pace on every device, and never a step wide enough to pass a wall.
      // A guided walk, and sitting down or standing up, follow a path already found clear, so they keep their pace on a slow computer too: up to two seconds a picture.
      const manual = ['f', 'b', 'r', 'l'].some((k) => K.has(k)) || w.pad.some((v) => v !== 0); let left = masterworkFrameSeconds(dt0, {xr: !!xr, guided: (!!w.guide || !!w.seat) && !manual, visible: !document.hidden}); do { const dt = Math.min(left, .05); left -= dt;
      const fx = (K.has('f') ? 1 : 0) - (K.has('b') ? 1 : 0) + w.pad[1], sx = (K.has('r') ? 1 : 0) - (K.has('l') ? 1 : 0) + w.pad[0]; w.yaw += ((K.has('tl') ? 1 : 0) - (K.has('tr') ? 1 : 0)) * 1.5 * dt - comeRound(w.pad[0], dt);
      const seatWas=!!w.seat; if(seatWas)stepSeat(w,grid,dt,Math.hypot(fx,sx)>.05);
      if (!seatWas && (fx || sx)) { w.tour = null; w.guide = null; w.sit = false; }
      if (w.tour !== null) {
        w.tour = Math.min(1, w.tour + dt / (info.tour.length * 7)); const [p, l] = tourAt(info.tour, w.tour); r.position.set(p[0], 0, p[2]); r.rotation.y = 0; c.position.set(0, p[1], 0); c.lookAt(l[0], l[1], l[2]);
        look = new Vector3(l[0] - p[0], l[1] - p[1], l[2] - p[2]).normalize(); w.yaw = Math.atan2(-look.x, -look.z); w.pitch = Math.asin(look.y); const y = grid.floor(p[0], p[2], p[1] - .7); w.p = [p[0], Number.isFinite(y) ? y : 0, p[2]]; if (w.tour >= 1) w.tour = null;
      } else {
        const g = w.guide; if (g) {
          // Walked, not flown: the same walk mesh, at an easy pace, turning toward where the path goes and then toward the thing itself.
          const last = g.path.length - 1; if (asMade()) g.v = 1.7; else { const go = Math.min(TABLE.walk, .25 + Math.sqrt(Math.max(0, last - g.at) * .3 * 3)), by = 3 * dt; g.v = Math.max((g.v ?? 0) - by * 1.6, Math.min(go, (g.v ?? 0) + by)); } g.at = Math.min(last, g.at + dt * g.v / .3); const i = Math.floor(g.at), a = g.path[i], b = g.path[Math.min(last, i + 1)], f = g.at - i, to = g.at > last - 6 ? g.look : g.path[Math.min(last, i + 6)];
          w.p = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; const d = Math.hypot(to[0] - w.p[0], to[2] - w.p[2]), q = Math.min(1, dt * 2.5);
          if (d > .2) { const turn = Math.atan2(w.p[0] - to[0], w.p[2] - to[2]) - w.yaw; w.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * q; w.pitch += ((to === g.look ? Math.max(-.6, Math.min(.35, Math.atan2(to[1] - w.p[1] - EYE, d))) : 0) - w.pitch) * q; }
          if (g.at >= last && (g.end += dt) > 1.4) w.guide = null;
        }
        const n = Math.hypot(fx, sx); if (!asMade()) { if (!g && !seatWas) stride(w, grid, sx, fx, w.yaw, Math.min(dt0, .25), runs({x: w.pad[0], z: w.pad[1]})); else w.keys.delete('jump'); } else if (!seatWas && n > .05) { const v = (K.has('run') ? 4.4 : 2.1) * dt * Math.min(1, n) / n, s = Math.sin(w.yaw), k = Math.cos(w.yaw); w.p = grid.walk(w.p, (-s * fx + k * sx) * v, (-k * fx - s * sx) * v); }
        const eye = w.p[1] + (w.seat?.eye ?? (w.sit ? SIT_EYE : EYE - (stooping() ? LOW : 0))); r.rotation.y = 0; r.position.set(w.p[0], 0, w.p[2]); c.position.set(0, w.body?.mode === 'air' && !w.sit && !w.seat ? eye : c.position.y + (eye - c.position.y) * Math.min(1, dt * 10), 0); c.rotation.set(w.pitch, w.yaw, 0, 'YXZ'); look = new Vector3(0, 0, -1).applyEuler(c.rotation);
        if (w.behind && !w.sit && !w.seat) {
          // Walls keep the camera on this side of them: the walk mesh knows where a body can stand.
          w.low = Math.abs(w.p[1] - (w.low ?? w.p[1])) < 1.5 ? (w.low ?? w.p[1]) + (w.p[1] - (w.low ?? w.p[1])) * (1 - Math.exp(-14 * dt)) : w.p[1];
          const flat = new Vector3(look.x, 0, look.z).normalize(); let want = BACK; for (let d = .5; d <= BACK + .3; d += .3) { const x = w.p[0] - flat.x * d, z = w.p[2] - flat.z * d; if (!Number.isFinite(grid.floor(x, z, w.p[1] + .6)) || grid.blocked(x, z, w.p[1], .12)) { want = Math.max(.9, d - .5); break; } }
          const was = w.boom ?? want, b = w.boom = was + (want - was) * (1 - Math.exp(-(want < was ? 14 : 4) * dt)), s = SIDE * b / BACK;
          c.position.set(-look.x * b - look.z * s, Math.max(w.low + .3, w.low + EYE - .05 - look.y * b), -look.z * b + look.x * s);
        }
      }
      } while (left > 1e-4);
    }
    if (!w.behind && !xr) probe({x: w.p[0], y: w.p[1], z: w.p[2], yaw: w.yaw + Math.PI, speed: w.speed}, 'own eyes');
    w.speed += (Math.hypot(w.p[0] - was[0], w.p[2] - was[2]) / Math.max(dt, .001) - w.speed) * .3;
    const t = ck.elapsedTime, eye = c.getWorldPosition(new Vector3());
    if (t - m.at > .4 || (w.guide?.to ?? null) !== shown.current.guide || w.sit !== shown.current.sit || (w.seat?.phase??null)!==shown.current.seat || (w.tour !== null) !== shown.current.tour) {
      m.at = t; if (echo) { m.cast.set(eye, new Vector3(0, 1, 0)); m.roof = m.cast.intersectObject(building, true).some((h) => h.object.visible); }
      const room = roomAt(info.rooms, w.p[0], w.p[2]), st = info.stations.find((q) => Math.hypot(q.at[0] - eye.x, q.at[2] - eye.z) < 3.4) ?? null, plant = (nearestPlant(plants, w.p, NOTICE, noticed) ?? nearestPlant(plants, w.p))?.id ?? null, now: Hud = {bowl:slug==='temple-of-resonance'?nearestBowl(info.audio,w.p)?.index??null:null, gong:slug==='temple-of-resonance'?nearestInstrument(info.audio,w.p)?.index??null:null, seat:w.seat?.phase??null, cushion:slug==='temple-of-resonance'&&!w.seat?(info.seats??[]).find(s=>Math.abs(s.at[1]-.2-w.p[1])<.3&&Math.hypot(s.at[0]-w.p[0],s.at[2]-w.p[2])<=1.6)?.id??null:null, room: room?.name ?? 'Outside', note: room?.note ?? '', tour: w.tour !== null, station: st, plant, sit: w.sit, guide: w.guide?.to ?? null}, old = shown.current; if ((Object.keys(now) as (keyof Hud)[]).some((k) => now[k] !== old[k])) onHud(now);
      window.__lemuriaMasterwork = {slug, ready: true, position: [...w.p], room: room?.name ?? '', tour: w.tour, sun: hour, sound: sound.current?.ctx.state ?? 'off', vr: xr, calls: gl.info.render.calls, triangles: gl.info.render.triangles, guide: w.guide?.to ?? null, plant, sit: w.sit, breath: breath ? breathAt((Date.now() - breath.start) / 1000, breath.pace).fill : null, canvases: document.querySelectorAll('canvas:not(.nm-still)').length, seat:w.seat?.seat.id??null, seatPhase:w.seat?.phase??null};
    }
    sound.current?.quiet(!!info.quiet?.includes(shown.current.room));
    sound.current?.hear(eye.x, eye.y, eye.z, look.toArray(), [0, 1, 0], m.roof);
  });
  return <><group ref={rig} position={[walker.current.p[0], 0, walker.current.p[2]]}><PerspectiveCamera ref={cam} makeDefault fov={62} near={.06} far={3000} position={[0, walker.current.p[1] + EYE, 0]}/></group>
    <mesh ref={spot} rotation={[-Math.PI / 2, 0, 0]} visible={false}><ringGeometry args={[.24, .34, 32]}/><meshBasicMaterial color="#ffd98a" transparent opacity={.9}/></mesh>
    <mesh ref={ray} visible={false}><boxGeometry args={[.006, .006, 1.2]}/><meshBasicMaterial color="#ffd98a"/></mesh><ComfortVignette strength={dim}/></>;
}

/** The player's own body, for the view behind it. It follows the walker: the kit's mover, a guided walk, or the first version's steps. */
function Self({walker, grid}: {walker: MutableRefObject<Walker>; grid: WalkGrid}) {
  const {value} = useHigherSelf(), group = useRef<Group>(null), [motion] = useState<BodyMotion>(() => ({current: {x: walker.current.p[0], y: walker.current.p[1], z: walker.current.p[2], yaw: walker.current.yaw + Math.PI, speed: 0}}));
  useFrame((_, dt) => {
    const w = walker.current, m = motion.current, b = w.guide || asMade() ? undefined : w.body, dx = w.p[0] - m.x, dz = w.p[2] - m.z; if (group.current) group.current.visible = !w.sit && !w.seat && w.tour === null;
    if (!b && Math.hypot(dx, dz) > 1e-4) { const by = Math.atan2(dx, dz) - m.yaw; m.yaw += Math.atan2(Math.sin(by), Math.cos(by)) * (1 - Math.exp(-10 * dt)); }
    Object.assign(m, {x: w.p[0], y: w.p[1], z: w.p[2], speed: b ? b.speed : w.speed, mover: b, ground: (x: number, z: number, y: number) => grid.floor(x, z, y)}); if (b) m.yaw = b.yaw;
    m.carry ??= (x, z) => { const q = walker.current, k = q.body; if (k && carryMover(k, meshPlace(grid, k), x, z)) q.p = [k.x, k.y, k.z]; };
  }, -1);
  return <group ref={group}><Character made appearance={value} motion={motion} animated/></group>;
}

const KEY: Record<string, string> = {KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', KeyD: 'r', ArrowLeft: 'tl', ArrowRight: 'tr', Comma: 'tl', Period: 'tr', ShiftLeft: 'run', ShiftRight: 'run', Space: 'jump'};

const AT = 'lemuria:masterwork-at', QUIET = 'lemuria:quiet:v1', calmNow = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Where this tab last stood in a space: leaving for the map, a panel or a reload and coming back does not start the walk again. */
function stoodAt(slug: string, scope: string): {p: P3; yaw: number} | null {
  try { const v = JSON.parse(sessionStorage.getItem(AT+':'+scope) ?? 'null') as {slug?: unknown; p?: unknown; yaw?: unknown} | null; if (v?.slug === slug && Array.isArray(v.p) && v.p.length === 3 && [...v.p, v.yaw].every(Number.isFinite)) return {p: v.p as P3, yaw: v.yaw as number}; } catch { /* storage off or unreadable: start at the entrance */ } return null;
}
type Loaded = {info: Interaction; grid: WalkGrid; scene: Group; plants: Clump[]};

const KEYED = typeof window !== 'undefined' && matchMedia('(pointer: fine)').matches;
const STILL: Hud = {bowl:null,gong:null,seat:null,cushion:null, room: 'Outside', note: '', tour: false, station: null, plant: null, sit: false, guide: null};

export default function MasterworkView({space, keeper, about, onReturn}: {space: Space; keeper: Keeper; about?: ReactNode; onReturn?: () => void}) {
  const resting = useContext(WorldRest);
  const [loaded, setLoaded] = useState<Loaded | null>(null), [hour, setHour] = useState(space.slug === 'mountain-observation' ? 16 : 10), [season, setSeason] = useState<Season>('equinox'), [soundOn, setSoundOn] = useState(false), [volume, setVolume] = useState(.8);
  const [renderer, setRenderer] = useState<WebGLRenderer | null>(null), [xr, setXR] = useState<WorldXRMode | null>(null), {comfort, setComfort} = useComfortSettings(), [hud, setHud] = useState<Hud>(STILL);
  const [quiet, setQuiet] = useState(() => { try { return localStorage.getItem(QUIET) === '1'; } catch { return false; } }), [breath, setBreath] = useState<BreathRun | null>(null), [calm] = useState(calmNow);
  // What the walk shows now. The menu reads it here: on a slow computer React's own turn comes seconds later.
  const way = useWay(), desk = useDesk(), shown = useRef<Hud>(STILL), tell = useCallback((h: Partial<Hud>) => { const now = shown.current = {...shown.current, ...h}; setHud(now); desk?.menu.current?.hud(); const w = window.__lemuriaMasterwork; if (w) Object.assign(w, {guide: now.guide, sit: now.sit}); }, [desk]);
  const pixels = useScreenPixels();
  const stage = useRef<HTMLDivElement>(null), sound = useRef<SpaceSound | null>(null), walker = useRef<Walker>({p: [0, 0, 0], yaw: 0, pitch: 0, keys: new Set(), pad: [0, 0], tour: null, room: '', note: '', sit: false, speed: 0, guide: null, seat:null});
  const begin = useCallback((info: Interaction, grid: WalkGrid) => { const [x, y, z] = info.spawn; Object.assign(walker.current, {p: [x, grid.floor(x, z, y + .5), z], yaw: Math.atan2(x - info.look[0], z - info.look[2]), pitch: 0, tour: null, guide: null, sit: false, seat:null}); }, []);
  const ready = useCallback((info: Interaction, grid: WalkGrid, scene: Group, plants: Clump[]) => {
    begin(info, grid); const was = stoodAt(space.slug, keeper.scope), y = was && grid.stand(was.p[0], was.p[2], was.p[1]); if (was && y !== null) Object.assign(walker.current, {p: [was.p[0], y, was.p[2]], yaw: was.yaw});
    setLoaded({info, grid, scene, plants});
  }, [begin, space.slug, keeper.scope]);
  useMouseLook(stage, (dx, dy) => { if (xr || resting) return false; if (dx || dy) { Object.assign(walker.current, {tour: null, guide: null}); turn(walker.current, dx, dy); } return true; });
  // A key held while a menu opens is let go there: nobody walks on by themselves afterwards.
  useEffect(() => { if (resting) walker.current.keys.clear(); }, [resting]);
  const stop = useCallback(() => { sound.current?.close(); sound.current = null; setSoundOn(false); }, []);
  useEffect(() => () => { sound.current?.close(); sound.current = null; delete window.__lemuriaMasterwork; }, []);
  useEffect(() => { const w = walker.current, clear = () => w.keys.clear(); window.addEventListener('blur', clear); return () => window.removeEventListener('blur', clear); }, []);
  useEffect(() => { if (!loaded) return; const w = walker.current, put = () => { try { sessionStorage.setItem(AT+':'+keeper.scope, JSON.stringify({slug: space.slug, p: w.p, yaw: w.yaw})); } catch { /* storage off */ } }; window.addEventListener('pagehide', put); return () => { window.removeEventListener('pagehide', put); put(); }; }, [loaded, space.slug, keeper.scope]);
  const toggleSound = () => { if (sound.current) return stop(); if (!loaded || quiet) return; try { const s = sound.current = new SpaceSound(loaded.info.audio, space.acoustics?.rt60_500hz_s_occupied ?? null, loaded.info.acousticZones); s.level = volume; void s.ctx.resume(); setSoundOn(true); } catch { setSoundOn(false); } };
  const toggleQuiet = () => { const on = !quiet; setQuiet(on); if (on) stop(); try { localStorage.setItem(QUIET, on ? '1' : '0'); } catch { /* lasts for this visit */ } };
  const goTo = (room: Interaction['rooms'][number]) => {
    const to = loaded && arrive(loaded.grid, loaded.info, room); if (!to) return;
    Object.assign(walker.current, {p: to.p, yaw: to.yaw, pitch: to.pitch, tour: null, guide: null, sit: false, seat:null});
  };

  // ---- Finding things ----
  const {kept, mark} = keeper, plantsHere = useMemo(() => (loaded ? (Object.keys(PLANTS) as PlantId[]).filter((p) => loaded.plants.some((c) => c.id === p)) : []), [loaded]);
  useEffect(() => { if (loaded && loaded.info.rooms.some((r) => r.name === hud.room)) mark(space.slug, {room: hud.room}); }, [loaded, hud.room, space.slug, mark]);
  /** Walks to the nearest thing not found yet, and says what happened. With reduced motion it arrives without the walk. */
  const guideMe = (): string => {
    if(walker.current.seat)return 'Stand up before walking.';
    if (!loaded) return ''; const w = walker.current, {grid, info} = loaded, off = (p: readonly number[]) => Math.hypot(p[0] - w.p[0], p[2] - w.p[2]);
    const rooms = info.rooms.filter((r) => !kept.found[space.slug]?.includes(r.name)).flatMap((r) => { const to = arrive(grid, info, r); return to ? [{name: r.name, to: to.p, near: .4, look: [to.p[0] - Math.sin(to.yaw) * 4, to.p[1] + EYE + Math.tan(to.pitch) * 4, to.p[2] - Math.cos(to.yaw) * 4] as P3}] : []; });
    const beds = plantsHere.filter((p) => !kept.plants.includes(p)).flatMap((p) => { const c = nearestPlant(loaded.plants.filter((q) => q.id === p), w.p, Infinity); return c ? [{name: PLANTS[p].name, to: c.at, near: NOTICE - .3, look: c.at}] : []; });
    for (const g of [...rooms, ...beds].sort((a, b) => off(a.to) - off(b.to))) {
      const raw = grid.route(w.p, g.to, g.near); if (!raw) continue;
      const path = raw.map((p, i): P3 => { const a = raw[i - 2], b = raw[i + 2]; if (!a || !b) return p; const x = (a[0] + p[0] + b[0]) / 3, z = (a[2] + p[2] + b[2]) / 3, y = grid.stand(x, z, p[1]); return y === null ? p : [x, y, z]; });
      stage.current?.focus({preventScroll: true});
      if (path.length < 3) return g.name + ' is right here. Look closer at it below.';
      const end = path[path.length - 1]; if (calm) { Object.assign(w, {p: end, yaw: Math.atan2(end[0] - g.look[0], end[2] - g.look[2]), pitch: 0, tour: null, sit: false, guide: null, seat:null}); return 'You are at ' + g.name + '.'; }
      Object.assign(w, {tour: null, sit: false, guide: {to: g.name, path, at: 0, look: g.look, end: 0}}); tell({tour: false, sit: false, guide: g.name}); return '';
    }
    return 'No clear path from here. Try one of the place buttons.';
  };

  // Native spatial bowls, with a textual alternative to sound.
  const resonance=space.slug==='temple-of-resonance',sealStep=useRef(0),[sealText,setSealText]=useState('');
  const sealSaved=()=>placeRecord(readPlaceProgress(keeper.scope),PRACTICE_PLACE)?.rooms.includes(PRACTICE_MARK)===true;
  const nearBowl=()=>{const w=walker.current;return resonance&&loaded&&!quiet&&!xr&&!w.sit&&!w.seat&&w.tour===null&&!w.guide?nearestBowl(loaded.info.audio,w.p):null};
  const nearInstrument=()=>{const w=walker.current;return resonance&&loaded&&!quiet&&!xr&&!w.sit&&!w.seat&&w.tour===null&&!w.guide?nearestInstrument(loaded.info.audio,w.p):null};
  const guideBowl=()=>{if(!loaded||resting||quiet||xr||sealSaved())return;const w=walker.current;if(w.seat){setSealText('Stand up before walking.');return}const index=SEAL[sealStep.current],b=loaded.info.audio.filter(q=>q.kind==='tube')[index];if(!b)return;/* They stand 90 cm apart: the walk ends where this bowl, not its neighbour, is the nearest. */const audio=loaded.info.audio,path=loaded.grid.route(w.p,b.at,p=>nearestBowl(audio,p)?.index===index);if(!path){setSealText('No safe walking route found. Walk to '+SHAPES[index]+' using the clue.');return}w.keys.clear();w.pad=[0,0];w.tour=null;w.sit=false;const name='Resonance: '+SHAPES[index];w.guide=path.length>1?{to:name,path,at:0,look:[...b.at] as P3,end:0}:null;tell({tour:false,sit:false,guide:w.guide?.to??null});stage.current?.focus({preventScroll:true});setSealText(clue(sealStep.current))};
  const playBowl=()=>{const b=nearBowl();if(!b||resting)return;sound.current?.strike(b.index);if(sealSaved())return;sealStep.current=nextSeal(sealStep.current,b.index);if(sealStep.current<4){setSealText(b.name+' · '+clue(sealStep.current));return}
   const ok=updatePlaceProgress(keeper.scope,p=>{const after=recordVisit(p,PRACTICE_PLACE,{room:PRACTICE_MARK,inside:true},PRACTICE_ROOMS).progress;return encodePlaceProgress(after).length<=16384?after:p});
   sealStep.current=0;setSealText(ok&&sealSaved()?'Resonance seal complete. Fictional practice kept.':'Seal solved, but saving failed. Try again after resolving save capacity.');
  };
  // ---- Breathing and sitting ----
  const {live, why} = useLive(); useLiveState(live); const together = Boolean(live?.inside), place = housePlace('masterwork-' + space.slug);
  const stopGuide = () => { walker.current.guide = null; tell({guide: null}); };
  const [seatNote,setSeatNote]=useState('');
  const [instrumentNote,setInstrumentNote]=useState<{name:string;count:number}|null>(null);
  const playInstrument=()=>{const instrument=nearInstrument();if(!instrument||resting)return;if(soundOn)sound.current?.strikeInstrument(instrument.index);setInstrumentNote(old=>({name:instrument.name,count:(old?.count??0)+1}));};
  const sitDown = (on: boolean) => {
    const w=walker.current;if(xr||!loaded)return;
    if(!resonance){w.tour=null;w.guide=null;w.sit=on;tell({tour:false,guide:null,sit:on});return;}
    if(w.seat){leaveSeat(w);tell({seat:w.seat?.phase??null,sit:w.sit});setSeatNote('');setBreath(null);return;}
    if(!on)return;
    const seat=chooseSeat(loaded.info.seats??[],w.p,loaded.grid,live?.bodies(place)??[]);
    if(!seat){setSeatNote('Walk within reach of a free cushion.');return;}
    w.tour=null;w.guide=null;w.sit=false;w.seat=seat;
    tell({tour:false,guide:null,seat:'approach',sit:false});setSeatNote('');
  };
  const bell = useCallback((at: P3) => sound.current?.bell(at), []);
  const breathe = (pace: Pace, shared: boolean) => { const w = walker.current, at: P3 = [w.p[0] - Math.sin(w.yaw) * 2.4, w.p[1] + 1.15, w.p[2] - Math.cos(w.yaw) * 2.4]; w.tour = null; w.guide = null; setBreath({start: breathStart(Date.now(), shared), pace, together: shared, at}); bell(at); };
  const endBreath = useCallback(() => { if (breath) bell(breath.at); setBreath(null); }, [bell, breath]);

  // ---- Others, through the existing live session only. Closed gate: `why` says so, and nobody is made up. ----
  useEffect(() => {
    if (!live || !loaded) return; const w = walker.current, {grid, info} = loaded, near = (a: {x: number; y?: number; z: number}) => { const p = grid.route(w.p, [a.x, a.y ?? w.p[1], a.z], 1.2)?.at(-1); if (p) Object.assign(w, {p, tour: null, guide: null, sit: false, seat:null}); };
    if (live.arrival?.place === place) { const a = live.takeArrival(place); if (a) near(a); }
    return live.enterScene({pose: () => ({place, x: w.p[0], y: w.p[1], z: w.p[2], yaw: w.yaw + Math.PI, speed: Math.min(20, w.speed), act: w.speed > 3.2 ? 'run' : w.speed > .15 ? 'walk' : w.sit ? 'sit' : 'idle'}), yaw: () => w.yaw, room: (q) => roomAt(info.rooms, q.x, q.z)?.name ?? null, pull: near});
  }, [live, loaded, place]);
  const peers = together ? live!.snap.peers.filter((p) => p.place === place) : [];
  const sun = sunAt(hour, SEASONS[season].decl), risen = sun.altitude > skylineAt(space.skyline, sun.azimuth), notes = soundOn ? sound.current?.notes ?? [] : [];
  const tools = <>
    <div className="flex flex-wrap gap-2">
      <button type="button" className={btn} disabled={!loaded || !!xr} aria-pressed={hud.tour} data-testid="masterwork-tour" onClick={() => { const w = walker.current; w.guide = null; w.sit = false; w.seat=null; w.tour = w.tour === null ? 0 : null; }}>{hud.tour ? 'Stop the tour' : 'Guided tour'}</button>
      <button type="button" className={btn} disabled={!loaded || quiet} aria-pressed={soundOn} data-testid="masterwork-sound" onClick={toggleSound}>{soundOn ? 'Sound off' : 'Sound on'}</button>
      <button type="button" className={btn} disabled={!loaded || !!xr} onClick={() => loaded && begin(loaded.info, loaded.grid)}>Back to the start</button>
      <button type="button" className={btn} aria-pressed={quiet} data-testid="masterwork-quiet" onClick={toggleQuiet}>Quiet mode</button>
      {soundOn && <label className="flex min-h-11 items-center gap-2 text-sm">Volume<input type="range" min={0} max={1} step={.05} value={volume} aria-label="Sound volume" className="h-11 w-28 accent-[#d8b36a]" onChange={(e) => { const v = Number(e.target.value); setVolume(v); if (sound.current) sound.current.level = v; }}/></label>}
    </div>
    {quiet && <p role="status" className="text-xs text-[#b7c9c3]">Quiet: no sound, no notes over the view and no other travellers drawn. Turn it off to bring them back.</p>}
    {notes.length > 0 && <div role="group" aria-label="Play a tube" className="flex flex-wrap gap-2">{notes.map((n, i) => <button key={i} type="button" className={btn} onClick={() => sound.current?.strike(i)}>{n.hz} Hz</button>)}</div>}
    {loaded && <div role="group" aria-label="Places inside" className="flex flex-wrap gap-2">{loaded.info.rooms.map((r) => <button key={r.name} type="button" disabled={!!xr} className={btn} onClick={() => goTo(r)}>{r.name}</button>)}</div>}
    <div className="grid gap-3 rounded-2xl border border-[#d8b36a]/30 p-3 sm:grid-cols-[1fr_auto]">
      <label className="block text-sm">Sun at {clock(hour)} solar time{risen ? '' : ' · below the skyline'}<input type="range" min={5} max={19} step={.25} value={hour} aria-label="Hour, solar time" className="mt-2 block h-11 w-full accent-[#d8b36a]" onChange={(e) => setHour(Number(e.target.value))}/></label>
      <div role="group" aria-label="Season" className="flex items-end gap-2">{(Object.keys(SEASONS) as Season[]).map((s) => <button key={s} type="button" className={btn} aria-pressed={season === s} onClick={() => setSeason(s)}>{SEASONS[s].label}</button>)}</div>
    </div>
    <div className="rounded-2xl border border-[#d8b36a]/30 p-3"><WorldXR renderer={loaded ? renderer : null} onMode={setXR} modes={['immersive-vr']}/><details className="mt-2 text-sm"><summary className="min-h-11 cursor-pointer py-2">VR comfort</summary><XRComfortControls comfort={comfort} onChange={setComfort}/></details></div>
  </>;
  const activities =
    <SanctuaryPanel space={space} keeper={keeper} plantsHere={plantsHere} plant={hud.plant} guide={hud.guide} sitting={hud.sit||!!hud.seat} breath={breath} busy={!loaded || !!xr} company={{inside: together, why, here: peers.length, sitting: peers.filter((p) => p.act === 'sit').length}}
      onGuide={() => { const said = guideMe(); if (!said) goLand(() => {})(); return said; }} onStopGuide={stopGuide} onNotice={(p) => mark(space.slug, {plant: p})} onSit={goLand(() => sitDown(!walker.current.sit))} onBreathe={(p, shared) => goLand(() => breathe(p, shared))()} onStopBreath={endBreath} onWave={goLand(() => { live?.gesture('wave'); })}/>;
  /** The plant the hand would look at now. */
  const hand = (): PlantId | null => { const h = shown.current; return loaded && !xr && !h.tour && !h.guide && !h.sit && h.plant && !kept.plants.includes(h.plant) ? h.plant : null; };
  /** E, a tap on the words, or the gamepad: stand up when sitting, else look closer. */
  const use = () => { const plant = hand(); if (walker.current.sit||walker.current.seat) sitDown(false); else if (nearBowl()) playBowl(); else if (nearInstrument()) playInstrument(); else if (resonance&&shown.current.cushion) sitDown(true); else if (plant) mark(space.slug, {plant}); };
  const [behind, setBehind] = useState(false); walker.current.behind = behind; useStoop(!!loaded && !resting && !xr);
  // The one game menu: the space fills the screen; tour, sound, sun and rooms are rows and settings of the menu.
  const tour = () => { const w = walker.current; w.guide = null; w.sit = false; w.seat=null; w.tour = w.tour === null ? 0 : null; }, again = () => { if (loaded) begin(loaded.info, loaded.grid); };
  useWorldSide({name: space.name, drawn: nothingComing,
    hud: () => { const hud = shown.current; /* the menu says where its words and buttons at the top left end */ stage.current?.style.setProperty('--under', (window as unknown as {__lemuriaMenu?: {root: HTMLElement}}).__lemuriaMenu?.root.style.getPropertyValue('--under') || '0px'); return {goal: hud.guide ? {icon: 'foot', name: hud.guide, line: 'Walking there. Move to take over'} : quiet ? {icon: 'sacred', name: space.name, line: 'Quiet'} : !loaded ? {icon: 'sacred', name: space.name, line: 'Opening'} : {icon: hud.tour ? 'play' : 'sacred', name: hud.station?.title ?? (hud.room === 'Outside' ? space.name : hud.room), line: hud.station?.text ?? (hud.note || (space.placed === false ? 'Concept, not placed' : 'Concept, not permitted, not built'))},
      heading: ((-walker.current.yaw * 180 / Math.PI) % 360 + 360) % 360, act: nearBowl() ? {icon:'sound',name:'Play '+nearBowl()!.name+' · '+SHAPES[nearBowl()!.index],run:use} : nearInstrument() ? {icon:'sound',name:'Play '+nearInstrument()!.name,run:use} : hud.cushion&&!hud.seat&&!hud.tour&&!hud.guide&&!xr ? {icon:'foot',name:'Sit on cushion',run:use} : hand() ? {icon: 'leaf', name: 'Look closer: ' + PLANTS[hand()!].name, run: use} : null, hands: {run: {on: !!walker.current.fast, off: !!hud.sit || !!hud.seat}, jump: {off: !!hud.sit || !!hud.seat}, crouch: {on: stooping(), off: !!hud.sit || !!hud.seat}},
      extra: loaded && !xr ? [...(hud.guide ? [{icon: 'out', name: 'Stop walking', run: stopGuide}] : []), ...(breath ? [{icon: 'out', name: 'Stop breathing', run: endBreath}] : []), ...((hud.sit||hud.seat) ? [{icon: 'foot', name: hud.seat&&hud.seat!=='seated'?'Cancel or stand':KEYED ? 'E  Stand up' : 'Stand up', run: use}] : []), {icon: hud.tour ? 'out' : 'play', name: hud.tour ? 'Stop the tour' : 'Guided tour', run: tour}] : []}; },
    ...(loaded && !xr && !asMade() ? {rimRuns: true, thumbs: [{id: 'jump', icon: 'jump', name: 'Jump'}, {id: 'run', icon: 'run', name: 'Run'}, STOOP_THUMB], thumb: (id: string, down: boolean) => { if (!down || resting) return; const w = walker.current; if (id === 'jump') w.keys.add('jump'); else if (id === 'run') w.fast = !w.fast; else stoop(); }} : {}),
    ...(loaded && !xr ? {views: [{icon: 'eye', name: 'Your own eyes'}, {icon: 'character', name: 'Behind'}], view: () => behind ? 1 : 0, setView: (i: number) => setBehind(i === 1)} : {}),
    ways: {made: 'The steps of its first version'}, acts: {not: () => walker.current.seat ? 'Stand up first' : null, start: () => { const w = walker.current; w.tour = null; w.guide = null; w.sit = false; }},
    rows: {
      'map/places': loaded ? loaded.info.rooms.map((r): Row => ({id: 'room-' + r.name, icon: 'sacred', name: r.name, line: 'A place inside', group: space.name, text: 'You are brought there at once.', acts: [{icon: 'foot', gold: true, name: 'Go there', run: goLand(() => goTo(r))}], main: {name: 'Go there', run: goLand(() => goTo(r))}})) : [],
      'map/travel': [{id: 'earth-return', icon: 'foot', name: 'Return to Living Earth', line: 'Back to the village', acts: [{icon: 'foot', gold: true, name: 'Go back', run: () => way('/worlds/living-earth')}], main: {name: 'Go back', run: () => way('/worlds/living-earth')}}, {id: 'tour', icon: 'play', name: 'Guided tour', line: 'Station by station', text: 'The camera leads you through. Move the picture to take over.', acts: [{icon: 'play', gold: true, name: 'Set off', run: goLand(tour)}], main: {name: 'Set off', run: goLand(tour)}}, {id: 'again', icon: 'foot', name: 'Back to the start', line: 'The place where you arrived', text: 'Starts again outside.', acts: [{icon: 'foot', gold: true, name: 'Go there', run: goLand(again)}], main: {name: 'Go there', run: goLand(again)}}, ...(onReturn ? [{id: 'back', icon: 'map', name: 'All masterworks', line: 'Eleven quiet places', text: 'Leaves this space and shows the whole collection.', acts: [{icon: 'map', gold: true, name: 'Go back', run: goLand(onReturn)}], main: {name: 'Go back', run: goLand(onReturn)}}] : [])],
      'map/study': [...(about ? [{id: 'about-space', icon: 'book', name: 'About ' + space.name, line: 'Idea, numbers, drawings', slot: about}] : []), {id: 'explore', icon: 'leaf', name: 'Explore, breathe, reflect', line: 'All of it optional', slot: activities}, {id: 'tools', icon: 'study', name: 'Sun, sound and headset', line: space.name, slot: tools}]},
    options: {'settings/graphics': {rows: [{type: 'range', icon: 'sun', name: 'Hour of the day', line: 'From 5 in the morning to 7 in the evening', value: Math.round((hour - 5) / 14 * 100), set: ((v: number) => setHour(5 + Math.round(v / 100 * 56) / 4)) as never}, {type: 'pick', icon: 'leaf', name: 'Season', value: season, options: (Object.keys(SEASONS) as Season[]).map((id) => ({id, name: SEASONS[id].label})), set: ((v: Season) => setSeason(v)) as never}]},
      'settings/sound': {rows: [{type: 'pick', icon: 'sound', name: 'Sound of the room', value: soundOn ? 'on' : 'off', options: [{id: 'off', name: 'Off'}, {id: 'on', name: 'On'}], set: (() => toggleSound()) as never}]},
      'settings/controls': {hint: 'These keys belong to the Masterworks.', rows: ([['W A S D', 'Walk'], ['Arrows', 'Turn'], ['Shift', 'Go faster'], ['Z', 'Crouch'], ['E', 'Look closer, stand up'], ['Mouse', 'Look: drag, or click once and move. Esc frees the mouse']] as const).map(([k, name]) => ({type: 'text' as const, icon: 'keys', name, value: k}))}}});
  useEffect(() => { if (loaded && !resting) stage.current?.focus({preventScroll: true}); }, [loaded, resting]);
  const view = <>
    <div ref={stage} tabIndex={0} role="application" aria-label={space.name + ', 3D walk. W A S D to walk, arrow keys to turn, Shift to go faster, drag to look.'} data-testid="masterwork-stage" className="whole-view touch-none overflow-hidden bg-[#10211e] outline-none"
      onKeyDown={(e) => { if (e.code === 'KeyE' && !e.repeat && !resting && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); use(); return; } const k = KEY[e.code]; if (k === 'jump' && (e.repeat || e.target !== e.currentTarget)) return; if (k && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); walker.current.keys.add(k); } }} onKeyUp={(e) => { const k = KEY[e.code]; if (k) walker.current.keys.delete(k); }} onBlur={() => walker.current.keys.clear()}
      onPointerDown={() => stage.current?.focus({preventScroll: true})}>
      <Canvas frameloop={resting && !xr ? 'never' : 'always'} shadows dpr={xr ? [1, 1.5] : pixels.dpr} gl={{antialias: true, powerPreference: 'high-performance'}} onCreated={({gl}) => { gl.toneMappingExposure = .95; setRenderer(gl); }}><SteadyClock/>{!xr && pixels.steady}
        <Site hour={hour} season={season} skyline={space.skyline} pad={loaded?.info.pad_m ?? 20} walker={walker}/>
        <Suspense fallback={null}><Building slug={space.slug} surfaces={space.placed === false} onReady={ready}/></Suspense>
        {loaded && <Traveller slug={space.slug} walker={walker} info={loaded.info} grid={loaded.grid} building={loaded.scene} xr={xr === 'immersive-vr'} comfort={comfort} sound={sound} shown={shown} onHud={tell} echo={!!space.acoustics} hour={hour} plants={loaded.plants} noticed={kept.plants} breath={breath}/>}
        {loaded && !xr && behind && <Suspense fallback={null}><Self walker={walker} grid={loaded.grid}/></Suspense>}
        {breath && <Orb run={breath} calm={calm}/>}
        {together && !quiet && <RemotePlayers live={live!} place={place}/>}
      </Canvas>
      {!loaded && <p role="status" className="absolute inset-0 flex items-center justify-center bg-[#10211e] text-sm text-[#e4dccb]">Opening {space.name}…</p>}
      {breath && <BreathLine run={breath} onDone={endBreath}/>}
      {resonance&&loaded&&!resting&&!xr&&(hud.seat||seatNote)&&<p data-testid="temple-seat-status" role="status" className="pointer-events-none absolute inset-x-0 bottom-32 max-md:bottom-56 text-center text-sm text-[#fff6df] [text-shadow:0_1px_8px_#000]">{hud.seat?({approach:'Approaching cushion',turn:'Turning to sit',lower:'Lowering onto cushion',seated:'Seated · E or Stand up to leave',rise:'Standing up'} as const)[hud.seat]:seatNote}</p>}
      {resonance&&loaded&&!quiet&&!resting&&!xr&&hud.gong!==null&&instrumentNote&&<p key={instrumentNote.count} data-testid="temple-instrument-cue" role="status" className="pointer-events-none absolute inset-x-0 bottom-40 max-md:bottom-56 text-center text-sm text-[#fff6df] [text-shadow:0_1px_8px_#000]">{instrumentNote.name} played · {instrumentNote.count}{!soundOn||volume===0?' · sound off':''}</p>}
      {resonance&&loaded&&!quiet&&!resting&&!xr&&!hud.seat&&<div className="absolute left-3 top-[max(11rem,calc(var(--under,0px)+.5rem))] max-w-[min(22rem,90vw)] max-md:max-w-[calc(100vw-5.5rem)] rounded-xl bg-[#10211e]/90 p-3 text-sm text-[#e4dccb] max-md:top-[max(14rem,calc(var(--under,0px)+.5rem))]" data-testid="resonance-seal" role="status" aria-live="polite">{sealSaved()?'Resonance seal complete. Fictional practice kept.':sealText||clue(sealStep.current)}<span className="block text-xs">Triangle → Hexagon → Circle → Fourfold. Sound is optional; use E or the interaction action.</span>{!sealSaved()&&<button type="button" data-testid="resonance-guide" disabled={hud.guide!==null||hud.seat!==null} className="mt-2 rounded border border-[#b8a77b] px-3 py-1 disabled:opacity-50" onClick={guideBowl}>Walk to next bowl</button>}</div>}
      <WalkStick disabled={resting} onMove={(v) => { walker.current.pad = [v.x, -v.z]; }}/>
    </div>
  </>;
  return view;
}
