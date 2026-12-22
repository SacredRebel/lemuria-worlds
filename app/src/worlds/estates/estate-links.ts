// Deep links for the founding estates: /worlds/estates?estate=<short>, e.g. ?estate=aqua-sanctuary.
export const estateShort = (id: string) => id.replace(/^estate-/, '').replace(/-lod1$/, '');
export const estatePath = (id: string) => '/worlds/estates?estate=' + encodeURIComponent(estateShort(id));
export const squareFeet = (m2: number) => Math.round(m2 * 10.7639);
export function resolveEstate(raw: string | null | undefined, ids: readonly string[]): string | null {
  const v = (raw ?? '').trim().toLowerCase();
  return v && v.length <= 64 ? ids.map(estateShort).find((s) => s === v || 'estate-' + s === v) ?? null : null;
}
