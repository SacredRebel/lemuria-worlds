import {useRef, type ReactNode} from 'react';
import {useFrame} from '@react-three/fiber';
import type {Group} from 'three';
import {approach, heading, type Point} from './netcode';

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
