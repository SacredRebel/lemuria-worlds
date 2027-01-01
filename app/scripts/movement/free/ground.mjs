// node ground.mjs : in the finished cartwheel the hands went up to 14 cm into the floor, because our people are built a little differently from the skeleton the model works with.
// This lifts the hips while the hands carry the body (in body sizes), so the palms lie on the floor and the feet still land on it. Run once on the file that came from acts.mjs.
import { readFileSync, writeFileSync } from 'node:fs'; import { pack, unpack } from '../../../src/movement/move-file.mjs';
const F = new URL('../../../../assets/source/moves-free-2026-12-29/acts/act-cartwheel.move', import.meta.url).pathname, b = readFileSync(F), m = unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), s = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
if (m.note === 'hands on the floor') { console.log('done before'); process.exit(0); }
/** From where the first hand comes near the floor (frame 27) to where the last one leaves it (frame 58). */
for (let f = 0; f < m.n; f++) m.hips[f * 3 + 1] += .145 * s((f - 26) / 11) * (1 - s((f - 54) / 4));
writeFileSync(F, pack({ ...m, note: 'hands on the floor' })); console.log('act-cartwheel');
