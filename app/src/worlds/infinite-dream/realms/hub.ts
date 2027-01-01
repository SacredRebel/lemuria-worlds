/* eslint-disable @typescript-eslint/no-explicit-any -- patched shader materials, merged buffers and saved data have no useful static type */
import * as THREE from 'three';
import {C, Spot, TAU, V, clamp, fbm, lerp, mat, rng, scatter, smooth} from '../core';
import {bloomGeo, cluster, column, grassGeo, leafGeo, sprinkle, terrain, tree, tube} from '../kit';
import {flyers, mandalaDisc} from '../fx';
import {rock} from './rock';
import type {RealmDef, RealmId} from './types';
export const RING: RealmId[] = ['mushroom', 'unicorn', 'fractal', 'temple', 'jungle', 'crystal', 'fairytale'];
export const hub: RealmDef = {
  id: 'hub', name: 'The Threshold', line: 'An island where every dream begins',
  look: {dir: [-.55, .3, -.62], light: '#ffc9a0', lightK: 2.9, amb: 1.2, exposure: 1.02, bloom: .55, sat: 1.06, moss: '#5f8a4a', tint: '#ffd9a8',
    a: {zenith: '#1a1f55', mid: '#5a4a92', horizon: '#f0a58c', below: '#4a3d78', sun: '#ffb27c', sunK: 1.6, stars: .5, nebula: .35, clouds: .8, planets: .75, neb: '#7a5ad8'},
    b: {zenith: '#161c58', mid: '#48559e', horizon: '#ffc49a', below: '#4a4688', sun: '#ffc48c', sunK: 1.9, stars: .8, nebula: .6, clouds: .7, planets: 1, mandala: .5, neb: '#4a78e8'},
    fog: {c: '#8c78b8', c2: '#a088b8', d: .02, h: .16, y: -9}, motes: {color: '#ffd9a0', color2: '#b8a4ff', n: 240, size: .07}},
  build({b, group, q}) {
    const R = rng(5), RAD = 31, ground = (x: number, z: number) => { const r = Math.hypot(x, z), a = Math.atan2(z, x), e = RAD + 2.5 * Math.sin(a * 5) + 1.4 * Math.sin(a * 11 + 1); return .5 * Math.exp(-r * r / 70) + (fbm(x * .12 + 5, z * .12 + 5) - .5) * .7 * smooth(7, 15, r) - Math.pow(clamp((r - e) / 9), 1.6) * 34; };
    terrain(b, 70, 190, ground, (x, z, h, s, c, g) => { const r = Math.hypot(x, z), a = ((Math.atan2(z, x) / TAU * 7 + 7.25) % 1), p = Math.min(Math.abs(a - .0), Math.abs(a - 1)) * r * TAU / 7; c.set('#5e7a48').lerp(C('#8a8f5c'), fbm(x * .3, z * .3)); c.lerp(C('#cdb996'), Math.max(smooth(1.5, .9, p) * smooth(24, 20, r), smooth(8.6, 8, r) * smooth(3.4, 4, r)) * .95); c.lerp(C('#6d5f78'), smooth(.16, .5, s)); g.set(0); });
    // The underside of the island: hanging rock and roots.
    const under = new THREE.ConeGeometry(33, 38, 64, 24, true); { const p = under.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + .22 * Math.sin(a * 5 + y * .2) + .5 * (fbm(a * 3 + 9, y * .16 + 5) - .5); p.setXYZ(i, x * k, y, z * k); } under.computeVertexNormals(); } b.add(under, 'stone', mat(0, -22, 0, 0, 1, Math.PI), {color: '#75688c', top: '#4d4470'}, {moss: .2});
    const over: {x: number; y: number; z: number; r: number}[] = [], lv: Spot[] = [], pal = ['#f7c3d8', '#ffe1c0', '#c9b0ff', '#9fd0f0', '#ffd0a0']; tree(b, lv, 0, .4, 0, {over, h: 15, r: 1.35, seed: 4, spread: 1.05, levels: 4, leaf: pal, leaves: Math.round(6500 * lerp(.5, 1, q.grass)), leafSize: .5, bark: '#6b4c52', bark2: '#c7a58c', twist: 1.15, glow: '#ffcf9a'});
    scatter(group, leafGeo('oval', .16), 'leaf', lv, [], {opts: {}, shadow: true, cell: 60});
    for (let i = 0; i < 26; i++) { const a = R() * TAU, d = R.r(3, 7), h = R.r(6.5, 9), l = R.r(1, 3), x = Math.cos(a) * d, z = Math.sin(a) * d; b.add(tube([V(x, h + l, z), V(x, h, z)], .008, 2, 4), 'gold', undefined, {color: '#d9b97a'}); b.add(new THREE.SphereGeometry(.13, 16, 12), 'gloss', mat(x, h - .1, z), {color: '#ffe6bb', glow: '#ffc27a', gi: 1.7}); if (i % 2) b.light(V(x, h, z), '#ffbe7c', .7, 8); }
    const portals = RING.map((to, i) => { const a = -Math.PI / 2 + (i - 3) / 7 * TAU, x = Math.cos(a) * 22.5, z = Math.sin(a) * 22.5; return {to, p: V(x, ground(x, z), z), ry: Math.atan2(-x, -z)}; });
    portals.forEach((p, i) => { for (const s of [-1, 1]) { const a = Math.atan2(p.p.z, p.p.x) + s * .2, x = Math.cos(a) * 24, z = Math.sin(a) * 24; column(b, x, ground(x, z) - .2, z, 4.2 + (i % 2) * .6, .3, '#d8c9c4', {glow: '#ffcf90', gi: .5}); cluster(b, x * .98, ground(x, z) - .1, z * .98, .5, 4, ['#cfa8ff', '#ffd2a0', '#a0d8ff'], R, .3); } });
    for (let i = 0; i < 26; i++) { const a = R() * TAU, d = R.r(26, 31), x = Math.cos(a) * d, z = Math.sin(a) * d; b.add(rock(R, .6 + R() * 1.4), 'stone', mat(x, ground(x, z), z, R() * 6), {color: '#8c7f98'}, {moss: .8}); }
    // Small islands drifting around, with trees of their own.
    const l2: Spot[] = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .35, d = R.r(58, 105), y = R.r(-14, 18), s = R.r(5, 11), x = Math.cos(a) * d, z = Math.sin(a) * d, g = new THREE.ConeGeometry(s, s * 1.5, 40, 16), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const X = p.getX(j), Y = p.getY(j), Z = p.getZ(j), q = Math.hypot(X, Z) + 1e-4, t = clamp(Y / (s * 1.5) + .5), side = t > .001 && t < .999, k = (side ? Math.pow(1 - t, .55) / Math.max(1 - t, .03) : 1) * (.62 + .75 * fbm(X / q * 2.4 + i * 7, Z / q * 2.4 + t * 5)) * (1 + (side ? .35 * (fbm(X * 1.1 + 3, Z * 1.1 + Y * .9) - .5) : 0)); if (side) p.setY(j, Y + (fbm(X * .9, Z * .9 + 9) - .5) * s * .35); p.setX(j, p.getX(j) * k); p.setZ(j, p.getZ(j) * k); } g.computeVertexNormals(); b.add(g, 'stone', mat(x, y - s * .75, z, 0, 1, Math.PI), {color: '#7b6d90', top: '#51486e'}, {moss: .9}); tree(b, l2, x, y, z, {h: s * 1.3, r: s * .07, seed: i + 20, leaves: 260, leafSize: .9, leaf: pal, bark: '#59434c', levels: 2}); }
    scatter(group, leafGeo('oval', .1), 'leaf', l2, [], {cell: 90});
    const clear = (x: number, z: number) => { const r = Math.hypot(x, z), a = ((Math.atan2(z, x) / TAU * 7 + 7.25) % 1), p = Math.min(a, 1 - a) * r * TAU / 7; return r > 9 && r < 29.5 && p > 1.7; };
    scatter(group, grassGeo(6, .42, .024, 3, '#ffffff'), 'leaf', sprinkle(Math.round(15000 * q.grass), R, 30, clear, (x, z) => ({x, y: ground(x, z) - .03, z, ry: R() * 6, s: R.r(.6, 1.3), c: C('#7d9a55').lerp(C('#c9b070'), fbm(x * .2, z * .2) * R())})), b.lights, {far: 45, cell: 16, opts: {touch: true}});
    for (const [k, a, c] of [['star', '#ffd0e0', '#ff8fb8'], ['bell', '#b9a0ff', '#e8dcff'], ['orb', '#ffe0a0', '#ffb060']] as const) scatter(group, bloomGeo(k as any, a, c, .45), 'leaf', sprinkle(170, R, 29, clear, (x, z) => ({x, y: ground(x, z) - .03, z, ry: R() * 6, s: R.r(.5, .9)})), b.lights, {far: 45, cell: 16, opts: {touch: true}});
    const d = mandalaDisc(7.6, '#ffc78a', 14, {gain: .55, color2: '#b69aff'}); d.position.y = .32; group.add(d); { const g = d.geometry.attributes.position; for (let i = 0; i < g.count; i++) g.setZ(i, ground(g.getX(i), -g.getY(i)) - .26); }
    group.add(flyers('butterfly', portals.map((p) => ({p: p.p.clone().multiplyScalar(.7).add(V(0, 2, 0)), r: 4, h: 1.5, c: '#ffd9b0'})), 4, {size: .14, glow: .35}), flyers('bird', [{p: V(0, 26, 0), r: 46, h: 8, c: '#fff4ea'}], 26, {size: .75, speed: .1, glow: .15}));
    const petals: THREE.Vector3[] = Array.from({length: 7}, (_, i) => { const a = -Math.PI / 2 + (i - 3) / 7 * TAU; return V(Math.cos(a) * 5.6, .9, Math.sin(a) * 5.6); });
    for (const p of petals) { column(b, p.x, .1, p.z, .95, .2, '#e6d6cc', {glow: '#ffd090', gi: .4}); }
    return {height: ground, ground, radius: 28.5, spawn: {x: 0, z: 14, ry: Math.PI}, portals, spots: {tree: [V(0, 1, 4.6)], keys: petals, build: Array.from({length: 7}, (_, i) => { const a = Math.PI / 2 + (i - 3) * .28; return V(Math.cos(a) * 18, ground(Math.cos(a) * 18, Math.sin(a) * 18), Math.sin(a) * 18); }), shell: [V(-9, .4, 9)]}, over, solids: [{x: 0, z: 0, r: 2}, ...portals.flatMap((p) => [-1, 1].map((s) => { const a = Math.atan2(p.p.z, p.p.x) + s * .2; return {x: Math.cos(a) * 24, z: Math.sin(a) * 24, r: .5}; }))],
      shot: [{from: [0, 3.2, 28], to: [-1, 6.8, -4], fov: 60}, {from: [50, 22, 52], to: [0, 2, 0], fov: 46}]};
  },
};
