import {describe, expect, it} from 'vitest';
import {createMover, Robe, stepMover, TABLE} from '../src/movement/index.mjs';
import {tree} from '../src/worlds/infinite-dream/kit';
import {clearTo, floorOf, rise} from '../src/worlds/infinite-dream/kit-walk';

describe('the dream on the movement kit', () => {
  it('walks up the high stones it always walked up, over a bridge, and under one', () => {
    const height = (x: number, z: number, y = 0) => { const h = z > 4 && z < 8 ? 1 : 0, k = Math.abs(x) < 1.5 && z > 12 && z < 20 ? 3 : null; return k !== null && y > k - 1.4 ? k : h; }, floor = floorOf(() => ({height}), (x, z) => ({x, z}));
    const m = createMover(0, 0, 0, 0); let top = 0, jump = 0; for (let i = 0; i < 60 * 14; i++) { const y = m.y; stepMover(m, {x: 0, z: 1}, floor, 1 / 60); top = Math.max(top, m.y); jump = Math.max(jump, m.y - y); }
    expect(top).toBe(1); expect(m.z).toBeGreaterThan(20); expect(jump).toBeLessThan(.45);
    const over = createMover(0, 3, 13, 0); for (let i = 0; i < 60; i++) stepMover(over, {x: 0, z: 1}, floor, 1 / 60); expect(over.y).toBe(3);
  });
  it('keeps the camera on this side of a big root', () => {
    const over = [{x: 0, y: 2, z: -3, r: .8}], head = {x: 0, y: 1.6, z: 0}, back = {x: 0, y: 2.6, z: -6}; const f = clearTo(head, back, over); expect(f).toBeGreaterThan(.2); expect(6 * f).toBeLessThan(3 - .8);
    expect(clearTo(head, {x: 0, y: 2.6, z: 6}, over)).toBe(1); expect(clearTo(head, back, [])).toBe(1); expect(clearTo({x: 0, y: 2, z: -3}, back, over)).toBe(1);
  });
  it('never hides the traveller behind the great tree: walking round it with the camera on the far side', () => {
    const over: {x: number; y: number; z: number; r: number}[] = []; tree({add() {}, light() {}} as never, [], 0, .4, 0, {over, h: 15, r: 1.35, seed: 4, levels: 4, leaves: 0}); expect(over.length).toBeGreaterThan(20);
    for (let a = 0; a < 6.28; a += .1) for (const away of [2.6, 4, 6]) { const head = {x: Math.sin(a) * away, y: 2, z: Math.cos(a) * away}, back = {x: -Math.sin(a) * (5.2 - away), y: 2.9, z: -Math.cos(a) * (5.2 - away)}; if (away > 5) { back.x = Math.sin(a) * (away - 5.2); back.z = Math.cos(a) * (away - 5.2); }
      const f = clearTo(head, back, over), x = head.x + (back.x - head.x) * f, z = head.z + (back.z - head.z) * f; expect(Math.hypot(x, z)).toBeGreaterThan(1); expect(x * head.x + z * head.z).toBeGreaterThan(0); }
  });
  it('looks over a root instead of squeezing up to the hood: from anywhere round the tree, whichever way one looks', () => {
    const over: {x: number; y: number; z: number; r: number}[] = []; tree({add() {}, light() {}} as never, [], 0, .4, 0, {over, h: 15, r: 1.35, seed: 4, levels: 4, leaves: 0}); let near = 0, squeezed = 0, n = 0;
    for (let a = 0; a < 6.28; a += .1) for (const away of [2.6, 3.5, 5, 7]) for (let yaw = 0; yaw < 6.28; yaw += .2) { const head = {x: Math.sin(a) * away, y: 1.95, z: Math.cos(a) * away}, at = (p: number) => ({x: head.x + Math.sin(yaw) * 5.2 * Math.cos(p), y: head.y + Math.sin(p) * 5.2 + .15, z: head.z + Math.cos(yaw) * 5.2 * Math.cos(p)});
      n++; if (clearTo(head, at(.16), over) < .3) squeezed++; if (clearTo(head, at(.16 + rise(head, yaw, .16, 5.2, over)), over) < .3) near++; }
    expect(squeezed / n).toBeGreaterThan(.1); /* without it, one look in five */ expect(near / n).toBeLessThan(.02);
  });
  it('lets the robe hang as it always did while the traveller stands, trails it while running and brings it to rest after', () => {
    const r = new Robe(), at = {x: 0, y: 0, z: 0, ry: 0}; for (let i = 0; i < 30; i++) r.step(at, 1 / 60); expect([r.back, r.side, r.twist, r.wide, r.lean, r.roll, r.bob].every((v) => Math.abs(v) < 1e-9)).toBe(true); expect(r.still).toBe(true);
    let back = 0; for (let i = 0; i < 90; i++) { at.z += TABLE.sprint / 60; r.step(at, 1 / 60); back = Math.max(back, r.back); } expect(back).toBeGreaterThan(.15); expect(r.lean).toBeGreaterThan(.1); expect(r.still).toBe(false);
    let ahead = 0; for (let i = 0; i < 240; i++) { r.step(at, 1 / 60); ahead = Math.min(ahead, r.back); } expect(ahead).toBeLessThan(-.01); expect(r.still).toBe(true); expect(Math.abs(r.lean) + Math.abs(r.bob)).toBeLessThan(.002);
    for (let i = 0; i < 20; i++) { at.ry += .05; r.step(at, 1 / 60); } expect(r.twist).toBeLessThan(-.1);
  });
});
