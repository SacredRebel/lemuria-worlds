// Canonical deep links for the ten Founders Collection residences.
// Canonical form: /worlds/residences?residence=<short>, e.g. ?residence=oak-court.
// Also accepted (normalised to the canonical form): the full id (residence-01-oak-court),
// the two-digit number (01 or 1), any letter case, Playground's own template slugs (below), and the path form
// /worlds/residences/<any of these>.

export const RESIDENCE_SHORT_IDS = [
  'oak-court', 'long-bench', 'twin-pavilions', 'hillside-terraces', 'butterfly-ridge',
  'stone-tower', 'l-pergola', 'cloister', 'earth-berm', 'timber-loft',
] as const;

/** Playground's residence template slugs that differ from the Worlds ids, matched by stable ordinal
 * (playground-app #104, comment 7611506270, Personal OS 6300337 vs manifest e0497751). Explicit and reviewed,
 * never derived by string rules. The other eight Playground slugs equal the Worlds short ids. */
export const PLAYGROUND_RESIDENCE_ALIASES: Readonly<Record<string, string>> = {
  'l-house-pergola': 'residence-07-l-pergola',
  'earth-sheltered': 'residence-09-earth-berm',
};

export const shortResidenceId = (id: string) => id.replace(/^residence-/, '').replace(/^\d+-/, '');

/** Path (no origin) of a residence's canonical deep link. */
export const residencePath = (short: string) => '/worlds/residences?residence=' + encodeURIComponent(short);

/** Resolves any accepted form to the canonical short id among `ids` (full ids), or null if none matches. */
export function resolveResidence(raw: string | null | undefined, ids: readonly string[]): string | null {
  if (!raw) return null;
  const v = raw.trim().toLowerCase();
  if (!v || v.length > 64 || !/^[a-z0-9-]+$/.test(v)) return null;
  const aliased = PLAYGROUND_RESIDENCE_ALIASES[v];
  if (aliased && ids.includes(aliased)) return shortResidenceId(aliased);
  for (const id of ids) {
    const short = shortResidenceId(id), num = id.match(/^residence-(\d+)-/)?.[1];
    if (v === short || v === id || (num && (v === num || v === String(Number(num))))) return short;
  }
  return null;
}
