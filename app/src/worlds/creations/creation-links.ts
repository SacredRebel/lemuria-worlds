// Links and visibility for buildings from the architectural creation pipeline (black-mountain-spatial production/archgen).
export type CreationState = 'in-review' | 'approved';
export const creationPath = (id: string, review = false) => '/worlds/creations?building=' + encodeURIComponent(id) + (review ? '&review=' + encodeURIComponent(id) : '');
/** Everyone sees approved buildings. A building in review shows only on its own review link. */
export const visible = <T extends {id: string; state: CreationState}>(items: readonly T[], review: string | null) => items.filter((c) => c.state === 'approved' || (c.state === 'in-review' && c.id === review));
export function resolveCreation(raw: string | null | undefined, ids: readonly string[]): string | null {
  const v = (raw ?? '').trim().toLowerCase();
  return v.length <= 48 && /^[a-z0-9][a-z0-9-]*$/.test(v) && ids.includes(v) ? v : null;
}
