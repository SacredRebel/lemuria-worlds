// Deep links for the Lemuria Village buildings: /worlds/village?building=<short>, e.g. ?building=shop-row.
// Also accepted (normalised to the canonical form): the full id (village-03-shop-row), the number (03 or 3) and
// any letter case.
export const villageShort = (id: string) => id.replace(/^village-\d+-/, '');
export const villagePath = (short: string) => '/worlds/village?building=' + encodeURIComponent(short);

/** Resolves any accepted form to the canonical short id among `ids` (full ids), or null if none matches. */
export function resolveBuilding(raw: string | null | undefined, ids: readonly string[]): string | null {
  const v = (raw ?? '').trim().toLowerCase();
  if (!v || v.length > 64 || !/^[a-z0-9-]+$/.test(v)) return null;
  for (const id of ids) {
    const n = id.match(/^village-(\d+)-/)?.[1];
    if (v === villageShort(id) || v === id || (n && (v === n || v === String(Number(n))))) return villageShort(id);
  }
  return null;
}
