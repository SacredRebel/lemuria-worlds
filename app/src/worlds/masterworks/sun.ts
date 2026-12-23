// Where the sun stands over a masterwork, in the model's frame (+Z south, +X east, +Y up). Solar time, not clock time.
export const LATITUDE = 34.403138;
export const SEASONS = {summer: {label: 'June', decl: 23.44}, equinox: {label: 'March', decl: 0}, winter: {label: 'December', decl: -23.44}} as const;
export type Season = keyof typeof SEASONS;
const rad = Math.PI / 180;
export function sunAt(hour: number, decl: number, lat = LATITUDE): {dir: [number, number, number]; altitude: number; azimuth: number} {
  const H = (hour - 12) * 15 * rad, d = decl * rad, p = lat * rad;
  const up = Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.cos(H), east = -Math.cos(d) * Math.sin(H), north = Math.sin(d) * Math.cos(p) - Math.cos(d) * Math.cos(H) * Math.sin(p);
  return {dir: [east, up, -north], altitude: Math.asin(Math.max(-1, Math.min(1, up))) / rad, azimuth: (Math.atan2(east, north) / rad + 360) % 360};
}
/** Skyline height in degrees at a bearing, from samples spaced evenly clockwise from north. */
export function skylineAt(s: readonly number[], az: number) { const n = s.length, f = ((az % 360 + 360) % 360) / 360 * n, i = Math.floor(f), k = f - i; return s[i % n] * (1 - k) + s[(i + 1) % n] * k; }
export const clock = (h: number) => Math.floor(h) + ':' + String(Math.floor((h % 1) * 60 + 1e-6)).padStart(2, '0');
