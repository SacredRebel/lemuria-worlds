// The feel layer on the kit walker: dust at the feet when running, a puff on landing, and a short trauma shake on hard
// landings. It only listens to the walker's events (kit/events.ts), so it can be removed alone. One Points pool, no
// allocation per frame; fewer puffs on Low; nothing at all when motion is reduced.
import {rumble} from '../input';
import {useEffect, useMemo} from 'react';
import {useFrame, useThree} from '@react-three/fiber';
import {BufferAttribute, BufferGeometry, Color, Points, ShaderMaterial, Vector3, type PerspectiveCamera} from 'three';
import {onKit} from './events';
import type {Surface} from './surface';
import {quality} from './quality';
import {landTrauma, shake, TRAUMA_DECAY} from './feel-math';

const N = 72;
const VERT = `attribute float aLife;attribute float aSize;uniform float uPx;varying float vA;
void main(){vA=aLife;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=aLife>0.?min(aSize*(1.6-aLife*.6)*uPx/max(.1,-mv.z),uPx*.09):0.;gl_Position=projectionMatrix*mv;}`;
const FRAG = `uniform vec3 uColor;uniform float uFaint;varying float vA;
void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;float soft=1.-smoothstep(0.,.5,d);gl_FragColor=vec4(uColor,soft*soft*min(1.,vA*1.6)*uFaint);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

declare global { interface Window { __kitFeel?: {live: number; trauma: number; fov: number; shake: number; counts: Record<string, number>; lastImpact: number} } }

/** Dust takes the colour of the ground it comes from: grass gives a little earth, gravel and rock their own. */
const DUST: Record<Surface, string> = {grass: '#6f6847', earth: '#94795a', leaves: '#6b583c', gravel: '#a3957a', rock: '#8f887a', wood: '#8a7a63', water: '#9fb0ad'};

export default function Feel({reduced, dusty, under}: {reduced: () => boolean; dusty: () => boolean; under: (x: number, y: number, z: number) => Surface}) {
  const camera = useThree(s => s.camera) as PerspectiveCamera, size = useThree(s => s.size), dpr = useThree(s => s.viewport.dpr);
  // Two pools: dust in the land's colour, and gold motes for a mission step done.
  const pools = useMemo(() => [new Color(.9, .84, .74), new Color(1, .8, .36)].map((colour, k) => {
    const pos = new Float32Array(N * 3), life = new Float32Array(N), sz = new Float32Array(N);
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('aLife', new BufferAttribute(life, 1)); g.setAttribute('aSize', new BufferAttribute(sz, 1));
    const m = new ShaderMaterial({vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, uniforms: {uPx: {value: 600}, uColor: {value: colour}, uFaint: {value: k ? .72 : .3}}});
    const pts = new Points(g, m); pts.frustumCulled = false; pts.renderOrder = 2;
    return {pts, g, m, pos, life, sz, vel: new Float32Array(N * 3), span: new Float32Array(N), next: 0, live: 0};
  }), []);
  const [pool, gold] = pools;
  // Shake state lives outside React; `applied` is what this frame added to the camera, taken off before anyone moves it.
  const st = useMemo(() => ({trauma: 0, t: 0, applied: {x: 0, y: 0, roll: 0}, right: new Vector3(), up: new Vector3()}), []);
  const probe = useMemo(() => ({live: 0, trauma: 0, fov: 0, shake: 0, counts: {} as Record<string, number>, lastImpact: 0}), []);

  useEffect(() => {
    window.__kitFeel = probe;
    // A puff: n motes in a ring (out m/s), lifted (up m/s), pushed back along (bx, bz) — behind a runner, so the camera sees it.
    const puff = (x: number, y: number, z: number, n: number, out: number, up: number, life: number, big: number, bx = 0, bz = 0, into = pool) => {
      const pool = into;
      for (let k = 0; k < n; k++) {
        const i = pool.next; pool.next = (pool.next + 1) % N;
        const a = (k / n) * Math.PI * 2 + Math.random() * .6, r = out * (.6 + Math.random() * .5);
        pool.pos[i * 3] = x + Math.cos(a) * .12 - bx * .25; pool.pos[i * 3 + 1] = y + .06; pool.pos[i * 3 + 2] = z + Math.sin(a) * .12 - bz * .25;
        pool.vel[i * 3] = Math.cos(a) * r - bx * .9; pool.vel[i * 3 + 1] = up * (.6 + Math.random() * .6); pool.vel[i * 3 + 2] = Math.sin(a) * r - bz * .9;
        pool.span[i] = life * (.8 + Math.random() * .4); pool.life[i] = 1; pool.sz[i] = big * (.7 + Math.random() * .6);
      }
      pool.live = N;
    };
    // shortcut: one colour for the whole pool, so dust still in the air turns with the next step; a colour per mote if that ever shows.
    const ground = (e: {x: number; y: number; z: number}) => { const s = under(e.x, e.y, e.z); if (s === 'water') return false; (pool.m.uniforms.uColor.value as Color).set(DUST[s]); return true; };
    const last = {x: 0, z: 0};
    const off = onKit(e => {
      probe.counts[e.type] = (probe.counts[e.type] ?? 0) + 1;
      if (e.type === 'land') probe.lastImpact = e.impact;
      if (reduced()) return;
      const low = quality() === 'low';
      if (e.type === 'step') {
        const dx = e.x - last.x, dz = e.z - last.z, d = Math.hypot(dx, dz); last.x = e.x; last.z = e.z;
        if (e.speed > 4 && dusty() && ground(e)) puff(e.x, e.y, e.z, e.speed > 6 ? (low ? 2 : 4) : (low ? 1 : 2), .4, .3, .55, e.speed > 6 ? .3 : .22, d > .1 && d < 6 ? dx / d : 0, d > .1 && d < 6 ? dz / d : 0);
      }
      if (e.type === 'reward') puff(e.x, e.y + .7, e.z, Math.round((e.big ? 30 : 18) * (low ? .6 : 1)), .55, 1.5, e.big ? 1.6 : 1.2, .38, 0, 0, gold);
      if (e.type === 'land' && e.impact > 2.5) {
        st.trauma = Math.min(1, st.trauma + landTrauma(e.impact)); rumble(e.impact * .06, e.impact * .1, 110);
        if (dusty() && ground(e)) puff(e.x, e.y, e.z, Math.round(Math.min(22, Math.max(8, e.impact * 1.3)) * (low ? .5 : 1)), 1.4 + e.impact * .14, .35, .8, .28 + Math.min(.22, e.impact * .02));
      }
    });
    return () => { off(); if (window.__kitFeel === probe) delete window.__kitFeel; };
  }, [pool, gold, st, probe, reduced, dusty, under]);
  useEffect(() => () => { for (const p of pools) { p.g.dispose(); p.m.dispose(); } }, [pools]);

  // Before anything moves the camera this frame: take last frame's shake off, so the rig never builds on it.
  useFrame(() => {
    const a = st.applied; if (!a.x && !a.y && !a.roll) return;
    camera.rotateZ(-a.roll); camera.position.addScaledVector(st.right, -a.x).addScaledVector(st.up, -a.y); a.x = a.y = a.roll = 0;
  }, -3.5);

  // After the walker, physics and camera-controls (−1) have placed the camera: add the shake, step the dust.
  useFrame((_, raw) => {
    const dt = Math.min(raw, .1);
    if (reduced()) st.trauma = 0;
    if (st.trauma > 0) {
      st.trauma = Math.max(0, st.trauma - TRAUMA_DECAY * dt); st.t += dt;
      const s = shake(st.trauma, st.t);
      st.right.setFromMatrixColumn(camera.matrixWorld, 0); st.up.setFromMatrixColumn(camera.matrixWorld, 1);
      camera.position.addScaledVector(st.right, s.x).addScaledVector(st.up, s.y); camera.rotateZ(s.roll);
      st.applied.x = s.x; st.applied.y = s.y; st.applied.roll = s.roll; probe.shake = Math.max(Math.abs(s.x), Math.abs(s.y));
    } else probe.shake = 0;
    probe.trauma = st.trauma; probe.fov = camera.fov;
    let all = 0;
    for (const pool of pools) {
    if (!pool.live) continue;
    let live = 0;
    for (let i = 0; i < N; i++) {
      if (pool.life[i] <= 0) continue;
      const l = pool.life[i] - dt / pool.span[i];
      if (l <= 0) { pool.life[i] = 0; continue; }
      live++; pool.life[i] = l;
      const j = i * 3, drag = Math.exp(-3.2 * dt);
      pool.vel[j] *= drag; pool.vel[j + 2] *= drag; pool.vel[j + 1] = pool.vel[j + 1] * Math.exp(-2 * dt);
      pool.pos[j] += pool.vel[j] * dt; pool.pos[j + 1] += pool.vel[j + 1] * dt; pool.pos[j + 2] += pool.vel[j + 2] * dt;
    }
    pool.live = live; all += live;
    pool.m.uniforms.uPx.value = size.height * dpr / (2 * Math.tan((camera.fov * Math.PI) / 360));
    for (const n of ['position', 'aLife', 'aSize']) (pool.g.attributes[n] as BufferAttribute).needsUpdate = true;
    }
    probe.live = all;
  }, -.5);

  return <>{pools.map((p, i) => <primitive key={i} object={p.pts} />)}</>;
}
