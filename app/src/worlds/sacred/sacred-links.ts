// Deep links for the Sacred Collection: /worlds/sacred?building=<short>, e.g. ?building=octave-hearth-house.
// Also accepted (normalised to the canonical form): the full id (l63-sg-01-octave-hearth-house), the L63 concept
// code (l63-sg-01 or sg-01) and any letter case.
export const sacredShort = (id: string) => id.replace(/^l63-[a-z]{2}-\d{2}-/, '');
export const sacredPath = (short: string) => '/worlds/sacred?building=' + encodeURIComponent(short);

/** Resolves any accepted form to the canonical short id among `ids` (full ids), or null if none matches. */
export function resolveSacred(raw: string | null | undefined, ids: readonly string[]): string | null {
  const v = (raw ?? '').trim().toLowerCase();
  if (!v || v.length > 64 || !/^[a-z0-9-]+$/.test(v)) return null;
  for (const id of ids) {
    const code = id.match(/^l63-([a-z]{2}-\d{2})-/)?.[1];
    if (v === sacredShort(id) || v === id || (code && (v === code || v === 'l63-' + code))) return sacredShort(id);
  }
  return null;
}
