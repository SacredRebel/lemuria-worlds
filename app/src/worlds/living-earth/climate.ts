// The weather and light of Living Earth, worked out from play time only, so the same save always meets the same sky.
// A teaching world, not a forecast: no real weather is read and none is claimed. Pure.
export type Season='spring'|'summer'|'autumn'|'winter';
/** `hour` 0–24; `rain`, `wind` and `cloud` 0–1; `life` 0–1 is how well the simulated land is doing (civic.ts). */
export type Climate={hour:number;season:Season;rain:number;wind:number;cloud:number;life:number};
export const SEASONS:readonly Season[]=['spring','summer','autumn','winter'];
/** One turn of the sun takes this many seconds of play. The garden keeps its own quicker days. */
export const SUN_SECONDS=960;
/** Garden days in one season. */
export const SEASON_DAYS=12;
/** A new game opens in the morning. */
export const FIRST_HOUR=8;
export const seasonOf=(day:number):Season=>SEASONS[Math.floor(Math.max(0,day-1)/SEASON_DAYS)%4];
export const hourOf=(seconds:number)=>(FIRST_HOUR+seconds/SUN_SECONDS*24)%24;
