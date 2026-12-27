// One boarded door leaf as a joiner makes it: upright boards with a sunk joint between them, ledges and a brace behind, strap hinges,
// and a lever handle on both sides. Drawn from the hinge (x 0) to the lock (x w), foot at y 0, facing +z. Two meshes, as before.
import {BufferAttribute, BufferGeometry} from 'three';
type V = readonly [number, number, number];
/** Boxes with cut edges, collected into one geometry with a shade of its own for each board. */
function collect() {
  const p: number[] = [], c: number[] = [];
  const quad = (a: V, b: V, d: V, e: V, k: number) => { for (const v of [a, b, d, a, d, e]) { p.push(...v); c.push(k, k, k); } };
  /** A box about its middle; its four upright edges and its face edges are cut back. `turn` leans it in the plane of the leaf. */
  const box = ([x, y, z]: V, [w, h, d]: V, k = 1, cut = 0.004, turn = 0) => {
    const s = Math.sin(turn), o = Math.cos(turn), q = Math.min(cut, w * 0.3, h * 0.3, d * 0.3), at = (a: number, b: number, e: number): V => [x + a * o - b * s, y + a * s + b * o, z + e];
    const W = w / 2, H = h / 2, D = d / 2, f = (e: number, i: number): V[] => [at(-W + i, -H + i, e), at(W - i, -H + i, e), at(W - i, H - i, e), at(-W + i, H - i, e)];
    const rings = [f(-D, q), f(-D + q, 0), f(D - q, 0), f(D, q)];
    quad(rings[3][0], rings[3][1], rings[3][2], rings[3][3], k); quad(rings[0][1], rings[0][0], rings[0][3], rings[0][2], k);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const n = (i + 1) % 4; quad(rings[r][i], rings[r][n], rings[r + 1][n], rings[r + 1][i], k); }
  };
  const done = () => { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(c), 3)); g.computeVertexNormals(); return g; };
  return {box, done};
}
export const HANDLE = 1.02;
/** The leaf stays inside the box it always had: `w` by `h` by 5 cm. Only the handles stand out from it. */
export function doorLeaf(w: number, h: number): {wood: BufferGeometry; metal: BufferGeometry} {
  const wood = collect(), metal = collect(), n = Math.max(2, Math.round(w / 0.15)), b = w / n;
  for (let i = 0; i < n; i++) wood.box([(i + 0.5) * b, h / 2, 0.006], [b - 0.005, h, 0.038], 0.86 + 0.26 * ((i * 0.618 + w) % 1), 0.005);
  for (const y of [0.24, h / 2, h - 0.24]) wood.box([w / 2, y, -0.019], [w - 0.06, 0.13, 0.012], 0.94, 0.004);
  // The brace runs up from the hinge side, so the leaf hangs on it.
  for (const [a, e] of [[0.32, h / 2 - 0.08], [h / 2 + 0.08, h - 0.32]]) { const l = Math.hypot(w - 0.16, e - a); wood.box([w / 2, (a + e) / 2, -0.019], [l, 0.1, 0.011], 0.9, 0.004, Math.atan2(e - a, w - 0.16)); }
  for (const y of [0.24, h - 0.24]) { metal.box([Math.min(0.24, w * 0.3), y, 0.0275], [Math.min(0.46, w * 0.58), 0.032, 0.005], 1, 0.0015); for (const x of [0.06, 0.2, 0.36]) if (x < w * 0.5) metal.box([x, y, 0.031], [0.014, 0.014, 0.006], 1.2, 0.002); }
  const x = w - 0.075;
  for (const s of [1, -1]) {
    metal.box([x, HANDLE, s * 0.0275], [0.045, 0.21, 0.005], 0.95, 0.0015);
    metal.box([x, HANDLE + 0.035, s * 0.046], [0.02, 0.02, 0.036], 1, 0.004); // the spindle
    metal.box([x - 0.05, HANDLE + 0.035, s * 0.066], [0.125, 0.021, 0.015], 1.15, 0.005); // the lever
    metal.box([x, HANDLE - 0.055, s * 0.031], [0.009, 0.024, 0.003], 0.25, 0.001);
  }
  return {wood: wood.done(), metal: metal.done()};
}
