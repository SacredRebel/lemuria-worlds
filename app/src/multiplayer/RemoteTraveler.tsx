import {useRef, type ReactNode} from 'react';
import {useFrame} from '@react-three/fiber';
import type {Group} from 'three';
import {approach, heading, type Point} from './netcode';
import {ProceduralCharacter} from '../avatar-pack/Character';
import {defaultSelf} from '../avatar-pack/higher-self';
import {activeGesture, lookPalette, type Peer} from './social-world';

/** Smoothly moves another traveler's figure toward their latest reported position. */
export function RemoteTraveler({target, children}: {target: Point; children: ReactNode}) {
  const ref = useRef<Group>(null);
  const pos = useRef<Point>({...target});
  const yaw = useRef(0);
  useFrame((_, dt) => {
    const next = approach(pos.current, target, dt);
    yaw.current = heading(pos.current, next, yaw.current);
    pos.current = next;
    if (ref.current) { ref.current.position.set(next.x, 0, next.z); ref.current.rotation.y = yaw.current; }
  });
  return <group ref={ref} position={[target.x, 0, target.z]}>{children}</group>;
}

/**
 * Another traveler's lightweight figure: the palette of their approved look (never member-supplied
 * colours, images or models) and a short animation for a supported gesture they sent.
 */
export function RemoteFigure({peer}: {peer: Peer}) {
  const pose = useRef<Group>(null);
  const marker = useRef<Group>(null);
  const palette = lookPalette(peer.look);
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
    <group ref={pose}><ProceduralCharacter appearance={{...defaultSelf, name: peer.name, outfit: palette.outfit, skin: palette.skin, hair: palette.hair}} position={{x: 0, z: 0}} animated/></group>
    <group ref={marker} position={[0, 2.1, 0]} visible={false}><mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.16, 0.03, 8, 24]}/><meshBasicMaterial color="#f3d18a" toneMapped={false}/></mesh></group>
  </group>;
}
