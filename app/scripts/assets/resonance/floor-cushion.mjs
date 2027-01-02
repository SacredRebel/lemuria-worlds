// The floor cushion of the Temple's hall, sewn the way such a cushion is: a gathered side band between two round panels, a corded
// seam where they meet, a filling that has sunk under use, and a base pressed flat by its own weight. Metres, Y up, base at 0.
// It keeps the envelope of the plain one it replaces (0.742 across, 0.196 high), so seats and walkers know no difference.
export const ACROSS = .742, HIGH = .196, PLEATS = 24, SEGMENTS = PLEATS * 3;
/** Radius, height, how deep a pleat cuts here (0 to 1), and how far the top cloth is drawn into folds toward the sitter's dent (metres).
 * The crown's highest ring lies at a radius of 0.25; the middle is pressed 0.034 below it, which the filling keeps after use. The two seams stand proud as a 7 mm cord with a groove beside it. */
export const PROFILE = Object.freeze([[0, 0, 0], [.27, 0, 0], [.318, .006, .15], [.334, .017, 0], [.343, .024, 0], [.336, .033, .55], [.3655, .068, 1], [.371, .098, 1], [.3645, .13, 1], [.335, .163, .6], [.342, .172, 0], [.333, .1815, 0], [.316, .184, .5], [.258, .196, .4, .003], [.19, .186, .1, .011], [.105, .168, 0, .007], [0, .162, 0]].map(Object.freeze));
const FOLD = .016;
/** Positions and smooth normals, and the triangles between them. */
export function floorCushion() {
  const R = PROFILE.length, at = (i, a) => { const [r, y, k, f = 0] = PROFILE[i], q = r - FOLD * k * (.5 - .5 * Math.cos(a * PLEATS)); return [q * Math.sin(a), y - f * (.5 + .5 * Math.sin(a * 11 + 2 * Math.sin(a * 3))), q * Math.cos(a)]; }, position = [], normal = [], index = [];
  const less = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  for (let i = 0; i < R; i++) for (let j = 0; j < SEGMENTS; j++) {
    const a = j / SEGMENTS * 2 * Math.PI; position.push(...at(i, a));
    if (PROFILE[i][0] === 0) { normal.push(0, i ? 1 : -1, 0); continue; }
    // Three points to a fold: its crest and its two sides, so light finds a slope on each.
    const s = Math.PI / PLEATS / 3, t = less(at(i, a + s), at(i, a - s)), up = less(at(Math.min(R - 1, i + 1), a), at(Math.max(0, i - 1), a)), n = cross(up, t), l = Math.hypot(...n) || 1; normal.push(...n.map((v) => -v / l));
  }
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < SEGMENTS; j++) { const k = (j + 1) % SEGMENTS, a = i * SEGMENTS + j, b = i * SEGMENTS + k, c = a + SEGMENTS, d = b + SEGMENTS; if (PROFILE[i][0]) index.push(a, b, d); if (PROFILE[i + 1][0]) index.push(a, d, c); }
  return {position: new Float32Array(position), normal: new Float32Array(normal), index};
}
