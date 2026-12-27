import {createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode} from 'react';
import {useFrame} from '@react-three/fiber';
import {Html} from '@react-three/drei';
import type {Group} from 'three';
import {approach, heading, type Point} from './netcode';
import {ProceduralCharacter, type BodyMotion} from '../avatar-pack/Character';
import {oldWalker} from '../avatar-pack/old-walker';
import {chase, createMover, stepMover} from '../movement/index.mjs';
import {defaultSelf} from '../avatar-pack/higher-self';
import {activeGesture, lookPalette, BUBBLE_MS, type Peer} from './social-world';

/** How fast the traveller around a figure walks now, for its legs. */
const Walking = createContext<BodyMotion | undefined>(undefined), flat = {ground: () => 0};
/**
 * Moves another traveler's figure to their latest reported position. Shared rooms report whole steps; the movement kit makes a walk of
 * them, with a start, a stop and the turn before it, and never faster than a person goes.
 */
export function RemoteTraveler({target, children}: {target: Point; children: ReactNode}) {
  const ref = useRef<Group>(null);
  const pos = useRef<Point>({...target});
  const yaw = useRef(0), kit = !oldWalker();
  const mover = useMemo(() => createMover(target.x, 0, target.z), []); // eslint-disable-line react-hooks/exhaustive-deps -- where they first appeared
  const motion = useRef<BodyMotion['current']>({x: 0, y: 0, z: 0, yaw: 0, speed: 0});
  useFrame((_, dt) => {
    if (kit) {
      const g = ref.current; chase(mover, target, flat, dt, stepMover); motion.current.speed = mover.speed;
      if (g) { g.position.set(mover.x, 0, mover.z); g.rotation.y = mover.yaw; }
      return;
    }
    const next = approach(pos.current, target, dt);
    yaw.current = heading(pos.current, next, yaw.current);
    pos.current = next;
    if (ref.current) { ref.current.position.set(next.x, 0, next.z); ref.current.rotation.y = yaw.current; }
  });
  return <Walking.Provider value={kit ? motion : undefined}><group ref={ref} position={[target.x, 0, target.z]}>{children}</group></Walking.Provider>;
}

/**
 * Another traveler's lightweight figure: the palette of their approved look (never member-supplied
 * colours, images or models) and a short animation for a supported gesture they sent.
 */
export function RemoteFigure({peer, selected = false, line = null}: {peer: Peer; selected?: boolean; line?: {text: string; at: number} | null}) {
  // Speech bubble: the traveler's latest line, shown for BUBBLE_MS after it arrived.
  const [bubble, setBubble] = useState<string | null>(null);
  const text = line?.text, at = line?.at;
  useEffect(() => {
    if (text === undefined || at === undefined) { setBubble(null); return; }
    const left = BUBBLE_MS - (Date.now() - at);
    if (left <= 0) { setBubble(null); return; }
    setBubble(text);
    const t = window.setTimeout(() => setBubble(null), left);
    return () => window.clearTimeout(t);
  }, [text, at]);
  const pose = useRef<Group>(null);
  const marker = useRef<Group>(null);
  const palette = lookPalette(peer.look), motion = useContext(Walking);
  useFrame(({clock}) => {
    const g = pose.current; if (!g) return;
    const now = Date.now();
    const gesture = activeGesture(peer, now);
    const t = clock.elapsedTime;
    g.position.y = gesture === 'Sit' || gesture === 'Meditation' ? -0.32 : gesture === 'Gesture' ? Math.abs(Math.sin(t * 6)) * 0.05 : 0;
    g.rotation.x = gesture === 'HeartGreeting' ? 0.28 : 0;
    g.rotation.z = gesture === 'Wave' ? Math.sin(t * 9) * 0.12 : 0;
    g.rotation.y = gesture === 'Dance' ? Math.sin(t * 4) * 0.9 : 0;
    if (marker.current) { marker.current.visible = Boolean(gesture); marker.current.rotation.y = t * 2; }
  });
  return <group>
    <group ref={pose}><ProceduralCharacter appearance={{...defaultSelf, name: peer.name, outfit: palette.outfit, skin: palette.skin, hair: palette.hair}} position={{x: 0, z: 0}} animated motion={motion}/></group>
    {selected && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}><ringGeometry args={[0.42, 0.52, 40]}/><meshBasicMaterial color="#e6d4a1" transparent opacity={0.9} toneMapped={false}/></mesh>}
    {peer.away && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}><circleGeometry args={[0.4, 32]}/><meshBasicMaterial color="#5b6b66" transparent opacity={0.35}/></mesh>}
    {bubble && <Html position={[0, 2.85, 0]} center distanceFactor={12} zIndexRange={[20, 0]}><p role="note" aria-label={'Message from ' + peer.name} className="max-w-[180px] rounded-2xl border border-[#d8c79a] bg-[#fbf7ec] px-3 py-1.5 text-center text-xs leading-snug text-[#173b32] shadow-md break-words">{bubble}</p></Html>}
    <group ref={marker} position={[0, 2.1, 0]} visible={false}><mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.16, 0.03, 8, 24]}/><meshBasicMaterial color="#f3d18a" toneMapped={false}/></mesh></group>
  </group>;
}
