import type { Position } from '../../avatar-pack/higher-self';
import { moveInWorld } from '../future-earth/global-world';

export const sanctuaryBasin = { x: 0, z: 2.8, radius: 1.05 };

export function moveInSanctuary(position: Position, x: number, z: number, stride = 1): Position {
  const { x: bx, z: bz, radius } = sanctuaryBasin;
  let next = position;
  // Check the path in short segments so a run cannot cross the stone basin.
  for (let i = 0; i < 8; i++) {
    const step = moveInWorld(next, x * stride / 8, z * stride / 8);
    if (Math.hypot(step.x - bx, step.z - bz) < radius + 0.22) break;
    next = step;
  }
  return { x: Math.round(next.x * 10000) / 10000, z: Math.round(next.z * 10000) / 10000 };
}
