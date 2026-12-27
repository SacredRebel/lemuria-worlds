import * as THREE from 'three';
import {Builder, C, V} from '../core';
import type {Quality} from '../post';
export type RealmId = 'hub' | 'mushroom' | 'unicorn' | 'fractal' | 'jungle' | 'crystal' | 'fairytale' | 'temple';
export interface SkyLook { zenith: string; mid: string; horizon: string; below: string; sun: string; sunK?: number; stars?: number; nebula?: number; aurora?: number; clouds?: number; planets?: number; mandala?: number; neb?: string }
export interface Look { dir: [number, number, number]; light: string; lightK: number; amb: number; a: SkyLook; b: SkyLook; fog: {c: string; c2: string; d: number; h: number; y: number}; exposure: number; bloom: number; bow?: number; sat?: number; moss?: string; motes: {color: string; color2: string; n: number; size?: number; gain?: number}; tint: string }
export interface PortalSpot { to: RealmId; p: THREE.Vector3; ry: number }
export interface Ctx { q: Quality; sky: THREE.Vector3[]; b: Builder; group: THREE.Group }
export interface Place {
  height: (x: number, z: number, y?: number) => number; ground: (x: number, z: number) => number; radius: number; spawn: {x: number; z: number; ry: number}; portals: PortalSpot[]; spots: Record<string, THREE.Vector3[]>; solids: {x: number; z: number; r: number}[];
  update?: (dt: number, t: number, cam: THREE.PerspectiveCamera) => void; /** Big roots and boughs over the path, as spheres along them: the camera stays on the traveller's side of these. */ over?: {x: number; y: number; z: number; r: number}[]; falls?: THREE.Vector3[]; ride?: boolean; shot: {from: [number, number, number]; to: [number, number, number]; fov?: number}[]; onAwake?: (k: number) => void; stage?: (k: number) => void;
}
export interface RealmDef { id: RealmId; name: string; line: string; look: Look; build: (c: Ctx) => Place }
export const skyArr = (l: Look, s: SkyLook) => { const k = (c: string, m = 1) => { const q = C(c); return V(q.r * m, q.g * m, q.b * m); }; return [k(s.zenith), k(s.mid), k(s.horizon), k(s.below), V(...l.dir).normalize(), k(s.sun, s.sunK ?? 1), V(s.stars ?? 0, s.nebula ?? 0, s.aurora ?? 0), V(s.clouds ?? 0, s.planets ?? 0, s.mandala ?? 0), k(s.neb ?? '#6040ff')]; };
/** Distance from a point to a polyline, for paths and rivers. */
export function lineDist(pts: [number, number][]) { return (x: number, z: number) => { let d = 1e9; for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, e] = pts[i], ux = c - a, uz = e - b, t = Math.max(0, Math.min(1, ((x - a) * ux + (z - b) * uz) / (ux * ux + uz * uz))); d = Math.min(d, Math.hypot(x - a - ux * t, z - b - uz * t)); } return d; }; }
