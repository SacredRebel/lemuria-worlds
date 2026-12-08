// Orchard (village stewardship) progress, saved per account like the Sanctuary campaign (issue #9).
// Before this, one browser-wide key meant a second account on the same device inherited the first one's orchard.
/** The six orchard steps (moved here from VillageStewardship.tsx, which re-exports it, so pure code can use it). */
export const villageTasks = [
  { district: 'homesteads', action: 'Collect a seed' },
  { district: 'market', action: 'Pick up compost' },
  { district: 'workshops', action: 'Borrow a watering can' },
  { district: 'orchard', action: 'Prepare the soil' },
  { district: 'orchard', action: 'Plant the seed' },
  { district: 'orchard', action: 'Water the seed' },
] as const;

type Read = Pick<Storage, 'getItem'>;
type Write = Pick<Storage, 'setItem'>;

/** The original browser-wide key. Only guest progress may still be read from it; accounts never inherit it. */
export const legacyStewardshipKey = 'lemuria:village-stewardship:v1';
export function stewardshipKey(scope: string) { return legacyStewardshipKey + ':' + scope; }

/** Completed steps for this scope, 0..total. Anything missing, malformed or unreadable is 0. */
export function readStewardship(storage: Read, scope: string, total: number) {
  const valid = (raw: string | null) => {
    if (raw === null || !/^\d+$/.test(raw)) return null;
    const n = Number(raw);
    return n <= total ? n : null;
  };
  try {
    const own = valid(storage.getItem(stewardshipKey(scope)));
    if (own !== null) return own;
    return scope === 'guest' ? valid(storage.getItem(legacyStewardshipKey)) ?? 0 : 0;
  } catch { return 0; }
}

/** False when the browser refuses storage; the route can still be finished for this visit. */
export function writeStewardship(storage: Write, scope: string, completed: number) {
  try { storage.setItem(stewardshipKey(scope), String(completed)); return true; } catch { return false; }
}
