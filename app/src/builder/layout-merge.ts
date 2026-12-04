// Three-way merge for shared World Builder layouts.
// When a collaborator saved a newer revision, combine both sets of edits by piece id instead of
// asking the member to throw their work away. Real conflicts (both changed the same piece
// differently) keep the collaborator's saved version and are reported for a human decision.
import {cleanDraft, validateDraft, type Draft, type Piece} from './world-builder';

export type MergeConflict = {pieceId: string | null; reason: 'both_edited' | 'edited_and_deleted' | 'deleted_and_edited' | 'name' | 'piece_limit'; kept: 'theirs' | 'mine'};
export type MergeResult = {layout: Draft; conflicts: MergeConflict[]; fromMine: number; fromTheirs: number; renamed: {from: string; to: string}[]};

const same = (a?: Piece, b?: Piece) =>
  a === b || (!!a && !!b && a.kind === b.kind && a.x === b.x && a.z === b.z && a.rotation === b.rotation && a.scale === b.scale);
const byId = (d: Draft) => new Map(d.pieces.map((p) => [p.id, p]));

function freeId(id: string, used: Set<string>) {
  for (let i = 2; i < 1000; i++) {
    const suffix = '-' + i;
    const next = id.slice(0, 64 - suffix.length) + suffix;
    if (!used.has(next)) return next;
  }
  throw Error('No free piece id');
}

export function mergeLayouts(base: Draft, mine: Draft, theirs: Draft): MergeResult {
  if (!validateDraft(base) || !validateDraft(mine) || !validateDraft(theirs)) throw Error('Invalid layout');
  const b = byId(base), m = byId(mine), t = byId(theirs);
  const conflicts: MergeConflict[] = [];
  const renamed: {from: string; to: string}[] = [];
  const out = new Map<string, Piece>();
  let fromMine = 0, fromTheirs = 0;

  // Walk the collaborator's order first so their saved arrangement stays stable.
  const ids = [...theirs.pieces.map((p) => p.id), ...mine.pieces.map((p) => p.id), ...base.pieces.map((p) => p.id)];
  const seen = new Set<string>();
  const pendingMineAdds: Piece[] = [];
  for (const id of ids) {
    if (seen.has(id)) continue;
    seen.add(id);
    const pb = b.get(id), pm = m.get(id), pt = t.get(id);
    if (pb) {
      if (pm && pt) {
        if (same(pm, pb)) { out.set(id, pt); if (!same(pt, pb)) fromTheirs++; }
        else if (same(pt, pb) || same(pm, pt)) { out.set(id, pm); if (!same(pm, pt)) fromMine++; }
        else { out.set(id, pt); conflicts.push({pieceId: id, reason: 'both_edited', kept: 'theirs'}); }
      } else if (!pm && pt) {
        if (same(pt, pb)) fromMine++; // my deletion applies
        else { out.set(id, pt); conflicts.push({pieceId: id, reason: 'edited_and_deleted', kept: 'theirs'}); }
      } else if (pm && !pt) {
        if (same(pm, pb)) fromTheirs++; // their deletion applies
        else { out.set(id, pm); conflicts.push({pieceId: id, reason: 'deleted_and_edited', kept: 'mine'}); }
      }
      // deleted on both sides: nothing to keep
    } else if (pt && pm) {
      // Both added a piece with the same id.
      out.set(id, pt);
      if (!same(pt, pm)) pendingMineAdds.push(pm);
    } else if (pt) {
      out.set(id, pt); fromTheirs++;
    } else if (pm) {
      pendingMineAdds.push(pm);
    }
  }
  const used = new Set(out.keys());
  for (const p of pendingMineAdds) {
    let id = p.id;
    if (used.has(id)) { id = freeId(id, used); renamed.push({from: p.id, to: id}); }
    used.add(id);
    out.set(id, {...p, id});
    fromMine++;
  }

  let name = theirs.name;
  if (mine.name !== base.name && theirs.name === base.name) name = mine.name;
  else if (mine.name !== base.name && theirs.name !== base.name && mine.name !== theirs.name)
    conflicts.push({pieceId: null, reason: 'name', kept: 'theirs'});

  let pieces = [...out.values()];
  if (pieces.length > 40) {
    // Keep every saved piece of theirs; drop my newest additions beyond the shared limit.
    const theirsIds = new Set(theirs.pieces.map((p) => p.id));
    const keepTheirs = pieces.filter((p) => theirsIds.has(p.id));
    const mineOnly = pieces.filter((p) => !theirsIds.has(p.id)).slice(0, Math.max(0, 40 - keepTheirs.length));
    pieces = [...keepTheirs, ...mineOnly];
    conflicts.push({pieceId: null, reason: 'piece_limit', kept: 'theirs'});
  }
  const layout = cleanDraft({version: 1, status: 'concept_only', name, pieces});
  return {layout, conflicts, fromMine, fromTheirs, renamed};
}

export function mergeSummary(r: MergeResult): string {
  const parts = [`Merged ${r.fromMine} of your change(s) with ${r.fromTheirs} from collaborators.`];
  if (r.renamed.length) parts.push(`${r.renamed.length} of your new piece(s) were renamed to avoid duplicate ids.`);
  if (r.conflicts.length) parts.push(`${r.conflicts.length} conflict(s) kept the saved collaborator version; review before saving.`);
  else parts.push('No conflicts. Review the result, then save a new shared revision.');
  return parts.join(' ');
}
