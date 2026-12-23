// Deep links for the Lemuria World Resort: /worlds/resort?building=<short>, e.g. ?building=water-court.
export const resortShort = (id: string) => id.replace(/^resort-/, '').replace(/^l63-[a-z]{2}-\d{2}-/, '');
export const resortPath = (id: string) => '/worlds/resort?building=' + encodeURIComponent(resortShort(id));
export function resolveResort(raw: string | null | undefined, ids: readonly string[]): string | null {
  const v = (raw ?? '').trim().toLowerCase();
  return v && v.length <= 64 ? ids.map(resortShort).find((s, i) => s === v || ids[i] === v) ?? null : null;
}
/** The guest journey through the buildings, in order. */
export const JOURNEY: readonly {building: string; step: string; text: string}[] = [
  {building: 'arrival-house', step: 'Arrive', text: 'Step down under the covered drop-off. The hall is open from front to back, so the first thing you see is water.'},
  {building: 'retreat-villa', step: 'Settle in', text: 'A villa for two, with a bathing room, a garden shower and a plunge terrace.'},
  {building: 'water-court', step: 'Bathe', text: 'Warm, cool and foot-bathing pools around an open court. For rest and pleasure.'},
  {building: 'international-healing-center', step: 'Gather and rest', text: 'A cloister around a herb garden: tea, books, conversation and quiet rooms.'},
  {building: 'orchard-table', step: 'Dine', text: 'A hearth kitchen, a long dining hall and a terrace in the kitchen garden.'},
  {building: 'still-water-pavilion', step: 'End the day', text: 'A small quiet hall with a veranda on all four sides.'}];
