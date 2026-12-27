import assert from 'node:assert/strict';
import test from 'node:test';
import {ACROSS, HIGH, floorCushion, PLEATS} from './floor-cushion.mjs';
test('the sewn cushion keeps the plain one\'s envelope, stands flat and faces outward', () => {
  const {position: p, normal: n, index} = floorCushion(); let r = 0, top = 0, low = 1, out = 0;
  for (let i = 0; i < p.length; i += 3) { r = Math.max(r, Math.hypot(p[i], p[i + 2])); top = Math.max(top, p[i + 1]); low = Math.min(low, p[i + 1]); assert.ok(Math.abs(Math.hypot(n[i], n[i + 1], n[i + 2]) - 1) < 1e-5); }
  assert.ok(r <= ACROSS / 2 + 1e-6 && r > ACROSS / 2 - .002); assert.ok(Math.abs(top - HIGH) < 1e-6); assert.equal(low, 0);
  let vol = 0; for (let i = 0; i < index.length; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => index[i + k] * 3), P = (q) => [p[q], p[q + 1], p[q + 2]], [A, B, C] = [P(a), P(b), P(c)], x = [B[1] * C[2] - B[2] * C[1], B[2] * C[0] - B[0] * C[2], B[0] * C[1] - B[1] * C[0]], u = B.map((v, k) => v - A[k]), v = C.map((q, k) => q - A[k]), f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; vol += (A[0] * x[0] + A[1] * x[1] + A[2] * x[2]) / 6; if (f[0] * n[a] + f[1] * n[a + 1] + f[2] * n[a + 2] > 0) out++; }
  assert.ok(vol > .055 && vol < .085, String(vol)); assert.ok(out > index.length / 3 * .97, out + ' of ' + index.length / 3); assert.equal(PLEATS, 30); assert.ok(index.length / 3 < 1900);
});
