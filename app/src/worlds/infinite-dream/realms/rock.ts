import * as THREE from 'three';
import {Rng, fbm} from '../core';
/** A weathered boulder. */
export function rock(R: Rng, s: number, det = 3, sq = .75) { const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, o = R() * 90; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = s * (.62 + .85 * fbm(x * 1.3 + o + y, z * 1.3 + o - y * .7, 4)) * (1 - .1 * Math.abs(Math.sin(x * 3 + o) * Math.sin(z * 4))); p.setXYZ(i, x * k, y * k * sq, z * k); }
  // Icosahedra come with split vertices; rebuild smooth normals by position.
  const m = new Map<string, number[]>(); for (let i = 0; i < p.count; i++) { const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`; (m.get(k) ?? m.set(k, []).get(k)!).push(i); } g.computeVertexNormals(); const n = g.attributes.normal; for (const l of m.values()) { let a = 0, b = 0, c = 0; for (const i of l) { a += n.getX(i); b += n.getY(i); c += n.getZ(i); } const q = Math.hypot(a, b, c) || 1; for (const i of l) n.setXYZ(i, a / q, b / q, c / q); } return g; }
