import {mkdtempSync, existsSync, readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {describe, expect, it} from 'vitest';
import pin from '../../assets/creations.json';
// @ts-expect-error plain JavaScript build step without type declarations
import {approvalProblems, fetchCreations, readInteraction} from '../scripts/assets/fetch-creations.mjs';
import {creationPath, resolveCreation, visible} from '../src/worlds/creations/creation-links';
import {residenceWorld, restingWalk, roomAt, walkRoute, type ResidenceInteraction} from '../src/worlds/residences/residence-walk';

const sha = (b: Uint8Array) => createHash('sha256').update(b).digest('hex'), folder = () => pathToFileURL(mkdtempSync(join(tmpdir(), 'creations-')) + '/');
const glb = (json: object) => { const j = Buffer.from(JSON.stringify(json).padEnd(Math.ceil(JSON.stringify(json).length / 4) * 4)), h = Buffer.alloc(20); h.writeUInt32LE(0x46546c67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(20 + j.length, 8); h.writeUInt32LE(j.length, 12); h.writeUInt32LE(0x4e4f534a, 16); return new Uint8Array(Buffer.concat([h, j])); };
const bytes = glb({meshes: [], accessors: [], materials: [], nodes: [{name: 'interaction', extras: {rooms: [{name: 'Hall'}], doors: [{interaction: 'enter'}]}}]});
const files = {model: {name: 'x.glb', path: 'x.glb', sha256: sha(bytes)}}, hashes = {model: files.model.sha256};
const approval = {state: 'approved', reviewer: 'markeduardpancis', date: '2026-12-22', evidence: 'https://github.com/SacredRebel/lemuria-life/issues/33#issuecomment-1', understood: {professional_review_required: true}, files: hashes};
const one = (review: object) => ({repository: 'a/b', reviewers: ['markeduardpancis'], creations: [{id: 'x', name: 'X', idea: '', commit: 'c', building: [1, 1], height: 1, files, review}]});

describe('the approval gate for new buildings', () => {
  it('accepts only a named person, with a link, for these exact files', () => {
    expect(approvalProblems(approval, hashes, ['markeduardpancis'])).toEqual([]);
    for (const [k, v] of Object.entries({state: 'in-review', reviewer: 'someone', evidence: 'yes', date: null, understood: {}, files: {model: '0'}})) expect(approvalProblems({...approval, [k]: v}, hashes, ['markeduardpancis']).length, k).toBeGreaterThan(0);
    expect(approvalProblems({...approval, reviewer: 'claude'}, hashes, ['claude']).length).toBeGreaterThan(0);
  });
  it('leaves a building in review out of a production build, file and all', async () => {
    const out = folder(), get = async () => bytes;
    expect(await fetchCreations({pin: one({state: 'in-review'}), review: false, get, out})).toEqual([]);
    expect(existsSync(new URL('x.glb', out))).toBe(false);
    expect((await fetchCreations({pin: one({state: 'in-review'}), review: true, get, out}))[0].state).toBe('in-review');
    expect((await fetchCreations({pin: one(approval), review: false, get, out}))[0].state).toBe('approved');
  });
  it('stops on a file that is not the pinned one', async () => { await expect(fetchCreations({pin: one(approval), review: true, get: async () => new Uint8Array([1]), out: folder()})).rejects.toThrow('hash mismatch'); });
  it('shows a building in review only on its own link', () => {
    const all = [{id: 'a', state: 'approved' as const}, {id: 'b', state: 'in-review' as const}];
    expect(visible(all, null).map((c) => c.id)).toEqual(['a']); expect(visible(all, 'b').length).toBe(2); expect(visible(all, 'a').length).toBe(1);
    expect(resolveCreation('B', ['b'])).toBe('b'); for (const bad of [null, '', '<b>', '../b', 'x'.repeat(99)]) expect(resolveCreation(bad, ['b'])).toBe(null);
    expect(creationPath('b', true)).toBe('/worlds/creations?building=b&review=b');
  });
});

describe('the pinned buildings', () => {
  for (const c of pin.creations) {
    const file = new URL('../../assets/export/worlds/creations/' + c.files.model.name, import.meta.url);
    it.skipIf(!existsSync(file))(`${c.name}: walk in, reach every room and walk out`, () => {
      const b = new Uint8Array(readFileSync(file)); expect(sha(b)).toBe(c.files.model.sha256);
      const ix = readInteraction(b).ix as ResidenceInteraction, w = residenceWorld(ix), missed: string[] = []; let state = restingWalk({level: 0, p: {x: ix.markers.exit[0], z: ix.site.z1 - 1.2}});
      for (const r of ix.rooms) { const k = walkRoute(w, state, {level: 0, p: {x: r.spot![0], z: r.spot![2]}}, {seconds: 240, run: true}); if (!k.arrived || roomAt(ix, 0, k.state.loco.position)?.name !== r.name) missed.push(r.name); else state = k.state; }
      expect(missed).toEqual([]);
      expect(walkRoute(w, state, {level: 0, p: {x: ix.markers.exit[0], z: ix.markers.exit[2]}}, {seconds: 240, run: true}).arrived).toBe(true);
    });
  }
});
