// Deep links for the drawn buildings: /worlds/drawn?building=<short>, e.g. ?building=l-arrival-visitor.
export const drawnShort = (id: string) => id.replace(/^drawn-/, '').replace(/-lod1$/, '');
export const drawnPath = (id: string) => '/worlds/drawn?building=' + encodeURIComponent(drawnShort(id));
/** Program territory letter of a drawing package ('l-arrival-visitor' → 'L'). */
export const areaOf = (id: string) => drawnShort(id).charAt(0).toUpperCase();
export const AREAS: Readonly<Record<string, string>> = {B: 'Earth village', C: 'Resort and wellness', D: 'Healing campus', E: 'Retreat centre', F: 'Studios', H: 'Farm', I: 'Farm homes', K: 'Energy', L: 'Arrival', N: 'Horses', O: 'Water', P: 'Gardens', Q: 'Research', R: 'Trails'};
export function resolveDrawn(raw: string | null | undefined, ids: readonly string[]): string | null {
  const v = (raw ?? '').trim().toLowerCase();
  return v && v.length <= 64 ? ids.map(drawnShort).find((s) => s === v || 'drawn-' + s === v) ?? null : null;
}
