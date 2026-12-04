import type {Point} from './sanctuary';
export const gatheringOrigin:Point={x:0,z:8};
export function toGatheringRoom(p:Point):Point{return {x:p.x-gatheringOrigin.x,z:p.z-gatheringOrigin.z}}
export function fromGatheringRoom(p:Point):Point{return {x:p.x+gatheringOrigin.x,z:p.z+gatheringOrigin.z}}
export function inGatheringRoom(p:Point){const n=toGatheringRoom(p);return Number.isFinite(n.x)&&Number.isFinite(n.z)&&Math.abs(n.x)<=8&&Math.abs(n.z)<=7}

export const BETA_ROOM='sanctuary-circle-v02';
export function inBetaGathering(p:Point){const n=toGatheringRoom(p);return Number.isFinite(n.x)&&Number.isFinite(n.z)&&Math.abs(n.x)<=1.5&&Math.abs(n.z)<=1.5}
export function clampBetaGathering(p:Point):Point{const n=toGatheringRoom(p);return fromGatheringRoom({x:Math.max(-1.5,Math.min(1.5,n.x)),z:Math.max(-1.5,Math.min(1.5,n.z))})}
