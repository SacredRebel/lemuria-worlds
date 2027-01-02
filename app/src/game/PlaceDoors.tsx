// Moving door leaves for any place the explorer walks (place-interactions.ts `stepDoors` / `doorAngle`).
// The generators emit doorways, not leaves ("a dynamic leaf is a later runtime part"), so this draws one framed
// and panelled leaf with lever and hinges (render/meso.ts) per door that moves (front doors and inner doors; open thresholds onto courts and terraces have
// none), hinged at one jamb and swinging away from the traveller. Leaves never collide: they open before the
// traveller reaches them (2.2 m) and close behind (3.0 m). Under reduced motion they snap instead of swinging.
// When an approved package carries its own leaf geometry, pass `skip` with those door names.
import {useEffect, useMemo, useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import type {Group} from 'three';
import type {ResidenceInteraction} from '../worlds/residences/residence-walk';
import {doorLeaf} from '../worlds/living-earth/render/meso';
import {closedDoor, doorAngle, doorMoves, nearestPasser, stepDoors, type DoorState, type Passer} from './place-interactions';

declare global { interface Window { __lemuriaDoors?: Record<string, number> } }

export type Traveller = () => Passer;
const NONE: readonly string[] = [], NOBODY: readonly Passer[] = [];
const reducedMotion = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

/** `others` are the people sharing this place, where they are drawn: a door opens for them as it does for the player. */
export function PlaceDoors({ix, traveller, others, skip = NONE}: {ix: Pick<ResidenceInteraction, 'doors' | 'levels'>; traveller: Traveller; others?: () => readonly Passer[]; skip?: readonly string[]}) {
  const skipKey = skip.join('\n');
  const doors = useMemo(() => ix.doors.filter((d) => doorMoves(d) && !skipKey.split('\n').includes(d.name)), [ix, skipKey]);
  const states = useRef<Record<string, DoorState>>({}), sides = useRef<Record<string, number>>({}), leaves = useRef<(Group | null)[]>([]);
  const instant = useRef(reducedMotion()), frames = useRef(0);
  useEffect(() => {
    states.current = Object.fromEntries(doors.map((d) => [d.name, closedDoor()]));
    let mq: MediaQueryList | null = null;
    const change = () => { instant.current = reducedMotion(); };
    try { mq = window.matchMedia('(prefers-reduced-motion: reduce)'); mq.addEventListener('change', change); } catch { /* no matchMedia */ }
    return () => { mq?.removeEventListener('change', change); delete window.__lemuriaDoors; };
  }, [doors]);
  useFrame((_, dt) => {
    // The whole time that passed: guided and remote walkers cross a doorway by the clock, not by pictures drawn (stepDoor bounds it).
    const t = traveller(), more = others?.() ?? NOBODY, next = stepDoors(doors, states.current, t, t.level, dt, instant.current, more), moved = doors.some((d) => next[d.name].open !== states.current[d.name]?.open);
    doors.forEach((d, i) => {
      const s = next[d.name], g = leaves.current[i];
      // Swing away from the side whoever opened it approaches from; keep that side until the leaf is shut again.
      if (s.open > 0 && states.current[d.name]?.open === 0) { const q = more.length ? nearestPasser(d, [t, ...more]) ?? t : t; sides.current[d.name] = Math.sign((q.x - d.position[0]) * d.normal[0] + (q.z - d.position[2]) * d.normal[1]) || 1; }
      if (g) g.rotation.y = Math.atan2(-d.normal[0], -d.normal[1]) - (sides.current[d.name] ?? 1) * doorAngle(s);
    });
    states.current = next;
    if (++frames.current % 6 === 0 || moved) window.__lemuriaDoors = Object.fromEntries(doors.map((d) => [d.name, +next[d.name].open.toFixed(2)]));
  });
  return <>{doors.map((d, i) => {
    const w = d.width - 0.06, h = Math.min(d.height, 2.3) - 0.04, tx = -d.normal[1], tz = d.normal[0];
    const y = d.position[1] ?? ix.levels[d.level]?.y ?? 0, leaf = doorLeaf(w, h);
    return <group key={d.name} name={'door-leaf:' + d.name} position={[d.position[0] - tx * d.width / 2 + tx * 0.03, y, d.position[2] - tz * d.width / 2 + tz * 0.03]}
      rotation={[0, Math.atan2(-d.normal[0], -d.normal[1]), 0]} ref={(g) => { leaves.current[i] = g; }}>
      <mesh position={[0, 0.02, 0]} geometry={leaf.wood} dispose={null} castShadow receiveShadow><meshStandardMaterial vertexColors color="#7a5636" roughness={0.78}/></mesh>
      <mesh position={[0, 0.02, 0]} geometry={leaf.iron} dispose={null}><meshStandardMaterial name="bronze" color="#c9a65e" roughness={0.4} metalness={0.85}/></mesh>
    </group>;
  })}</>;
}
