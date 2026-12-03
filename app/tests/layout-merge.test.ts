import {describe, it, expect} from 'vitest';
import {mergeLayouts, mergeSummary} from '../src/builder/layout-merge';
import {validateDraft, type Draft, type Piece} from '../src/builder/world-builder';

const p = (id: string, x = 0, z = 0, kind: Piece['kind'] = 'garden'): Piece => ({id, kind, x, z, rotation: 0, scale: 1});
const d = (pieces: Piece[], name = 'Shared'): Draft => ({version: 1, status: 'concept_only', name, pieces});
const base = d([p('a', 0, 0), p('b', 5, 0, 'water'), p('c', -5, 0, 'home')]);

describe('three-way layout merge', () => {
  it('combines edits to different pieces without conflict', () => {
    const mine = d([p('a', 1, 1), p('b', 5, 0, 'water'), p('c', -5, 0, 'home')]);
    const theirs = d([p('a', 0, 0), p('b', 6, 2, 'water'), p('c', -5, 0, 'home')]);
    const r = mergeLayouts(base, mine, theirs);
    expect(r.conflicts).toEqual([]);
    expect(r.layout.pieces.find((x) => x.id === 'a')).toMatchObject({x: 1, z: 1});
    expect(r.layout.pieces.find((x) => x.id === 'b')).toMatchObject({x: 6, z: 2});
    expect(validateDraft(r.layout)).toBe(true);
    expect(mergeSummary(r)).toMatch(/No conflicts/);
  });

  it('keeps additions from both sides and applies deletions of untouched pieces', () => {
    const mine = d([p('a'), p('b', 5, 0, 'water'), p('mine-new', 9, 9, 'learning')]);
    const theirs = d([p('b', 5, 0, 'water'), p('c', -5, 0, 'home'), p('their-new', -9, -9, 'temple')]);
    const r = mergeLayouts(base, mine, theirs);
    expect(r.conflicts).toEqual([]);
    expect(r.layout.pieces.map((x) => x.id).sort()).toEqual(['b', 'mine-new', 'their-new']);
  });

  it('reports real conflicts and keeps the saved collaborator version', () => {
    const mine = d([p('a', 3, 3), p('b', 5, 0, 'water')]);
    const theirs = d([p('a', -3, -3), p('b', 5, 0, 'water'), p('c', -5, 2, 'home')]);
    const r = mergeLayouts(base, mine, theirs);
    expect(r.conflicts).toEqual(expect.arrayContaining([
      {pieceId: 'a', reason: 'both_edited', kept: 'theirs'},
      {pieceId: 'c', reason: 'edited_and_deleted', kept: 'theirs'},
    ]));
    expect(r.layout.pieces.find((x) => x.id === 'a')).toMatchObject({x: -3, z: -3});
    expect(r.layout.pieces.find((x) => x.id === 'c')).toBeDefined();
    expect(mergeSummary(r)).toMatch(/conflict/);
  });

  it('keeps my edit when the collaborator deleted the piece', () => {
    const mine = d([p('a'), p('b', 7, 7, 'water'), p('c', -5, 0, 'home')]);
    const theirs = d([p('a'), p('c', -5, 0, 'home')]);
    const r = mergeLayouts(base, mine, theirs);
    expect(r.conflicts).toEqual([{pieceId: 'b', reason: 'deleted_and_edited', kept: 'mine'}]);
    expect(r.layout.pieces.find((x) => x.id === 'b')).toMatchObject({x: 7});
  });

  it('renames my new piece when the collaborator added a different piece with the same id', () => {
    const mine = d([...base.pieces, p('garden-2', 10, 10)]);
    const theirs = d([...base.pieces, p('garden-2', -10, -10)]);
    const r = mergeLayouts(base, mine, theirs);
    expect(r.renamed).toEqual([{from: 'garden-2', to: 'garden-2-2'}]);
    expect(r.layout.pieces).toHaveLength(5);
    expect(validateDraft(r.layout)).toBe(true);
  });

  it('merges names three-way and enforces the 40-piece limit', () => {
    expect(mergeLayouts(base, d(base.pieces, 'Mine'), base).layout.name).toBe('Mine');
    expect(mergeLayouts(base, d(base.pieces, 'Mine'), d(base.pieces, 'Theirs')).conflicts).toEqual([{pieceId: null, reason: 'name', kept: 'theirs'}]);
    const many = (prefix: string) => Array.from({length: 30}, (_, i) => p(prefix + i, (i % 6) * 2 - 6, Math.floor(i / 6) * 2 - 6));
    const r = mergeLayouts(d([]), d(many('m')), d(many('t')));
    expect(r.layout.pieces).toHaveLength(40);
    expect(r.layout.pieces.filter((x) => x.id.startsWith('t'))).toHaveLength(30);
    expect(r.conflicts.some((c) => c.reason === 'piece_limit')).toBe(true);
  });

  it('rejects invalid layouts', () => {
    expect(() => mergeLayouts(base, {...base, status: 'approved'} as unknown as Draft, base)).toThrow();
  });
});
