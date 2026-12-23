// Brings buildings made by the architectural creation pipeline into this app. assets/creations.json pins the Spatial commit
// and every file's SHA-256; a file that does not match stops the build. A production build takes approved buildings only,
// and checks the approval itself: reviewer, evidence link and the exact hashes. CREATIONS_REVIEW=1 adds those in review
// (for CI and local review), marked as such.
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const HEX = {rammed_earth: ['Rammed earth', '#b98a62'], limestone: ['Limestone', '#d8caae'], timber: ['Timber', '#8a6240'], plaster: ['Lime plaster', '#ece5d8'], travertine: ['Travertine', '#d2c3a4'], oak: ['Oak', '#b58a5c'], seam: ['Bronze roof', '#6b5138'], shingle: ['Cedar shingle', '#94795a'], planted: ['Planted roof', '#76834c'], glass: ['Glass', '#cfe6e4'], water: ['Water', '#6fa9a8']};
const PIN = new URL('../../../assets/creations.json', import.meta.url), OUT = new URL('../../../assets/export/worlds/creations/', import.meta.url), sha = (b) => createHash('sha256').update(b).digest('hex');
/** Why an approval does not count, or [] when it does. The same rules as production/archgen/engine/review.mjs. */
export function approvalProblems(review, files, reviewers) {
  if (review?.state !== 'approved') return ['not approved'];
  const e = [];
  if (!reviewers.includes(review.reviewer) || /bot|claude|codex|gpt|agent|\bai\b/i.test(review.reviewer)) e.push('no named person on the reviewer list');
  if (!/^https:\/\/github\.com\/SacredRebel\/[\w.-]+\/(issues|pull)\/\d+#(issuecomment|pullrequestreview)-\d+$/.test(review.evidence ?? '')) e.push('no link to the approval');
  if (!/^\d{4}-\d{2}-\d{2}/.test(review.date ?? '')) e.push('no date');
  if (review.understood?.professional_review_required !== true) e.push('professional review not acknowledged');
  for (const [k, h] of Object.entries(files)) if (review.files?.[k] !== h) e.push('does not cover this ' + k);
  return e;
}
export function readInteraction(bytes) { const n = new DataView(bytes.buffer, bytes.byteOffset).getUint32(12, true), j = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + n))); return {json: j, ix: j.nodes.find((q) => q.name === 'interaction')?.extras}; }
export function summaryOf(c, bytes, state) {
  const {json: j, ix} = readInteraction(bytes), prims = j.meshes.flatMap((m) => m.primitives), triangles = prims.reduce((a, p) => a + (p.indices === undefined ? j.accessors[p.attributes.POSITION].count : j.accessors[p.indices].count) / 3, 0);
  if (!ix || !ix.rooms.length || ix.doors[0]?.interaction !== 'enter') throw Error(c.id + ' has no walking information');
  return {id: c.id, concept: c.id, name: c.name, idea: c.idea, lod: 0, state, triangles, drawCalls: prims.length, doors: ix.doors.length, rooms: ix.rooms.length, stairs: 0, roomNames: ix.rooms.map((r) => r.name), floors: 1, doorways: ix.doors.length, stair: null, footprint: {width: c.building[0], depth: c.building[1], height: c.height}, materials: j.materials.filter((m) => HEX[m.name]).map((m) => ({key: m.name, name: HEX[m.name][0], hex: HEX[m.name][1]}))};
}
export async function fetchCreations({pin = JSON.parse(readFileSync(PIN, 'utf8')), review = process.env.CREATIONS_REVIEW === '1', get = async (u) => { const r = await fetch(u); if (!r.ok) throw Error('Download failed: ' + u); return new Uint8Array(await r.arrayBuffer()); }, out = OUT} = {}) {
  mkdirSync(out, {recursive: true}); const assets = [];
  for (const c of pin.creations) {
    const problems = approvalProblems(c.review, Object.fromEntries(Object.entries(c.files).map(([k, f]) => [k, f.sha256])), pin.reviewers), state = problems.length ? 'in-review' : 'approved';
    if (state === 'in-review' && !review) { for (const f of Object.values(c.files)) rmSync(new URL(f.name, out), {force: true}); console.log(`${c.id}: left out (${problems.join('; ')})`); continue; }
    for (const f of Object.values(c.files)) { const to = new URL(f.name, out); if (existsSync(to) && sha(readFileSync(to)) === f.sha256) continue; const b = await get(`https://raw.githubusercontent.com/${pin.repository}/${c.commit}/${f.path}`); if (sha(b) !== f.sha256) throw Error('Pinned hash mismatch for ' + f.name); writeFileSync(to, b); }
    assets.push(summaryOf(c, new Uint8Array(readFileSync(new URL(c.files.model.name, out))), state)); console.log(`${c.id}: ${state}`);
  }
  writeFileSync(new URL('manifest.json', out), JSON.stringify({generator: 'fetch-creations.mjs', status: 'conceptual', area: 'New buildings (architectural creation pipeline)', assets}, null, 2) + '\n'); return assets;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await fetchCreations();
