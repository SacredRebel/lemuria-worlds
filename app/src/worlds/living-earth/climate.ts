// The weather and light of Living Earth, worked out from play time only, so the same save always meets the same sky.
// A teaching world, not a forecast: no real weather is read and none is claimed. Pure.
import {rains} from './garden';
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

const clamp=(v:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v)),ease=(a:number,b:number,v:number)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
const roll=(i:number,seed:number)=>{const v=Math.sin(i*41.3+seed*97.7)*24634.6345;return v-Math.floor(v)};
/** Smooth noise along time, 0 to 1. */
const drift=(t:number,seed:number)=>{const i=Math.floor(t);return roll(i,seed)+(roll(i+1,seed)-roll(i,seed))*ease(0,1,t-i)};
/** How hard it rains on a wet garden day. Summers here are dry, so a summer wet day is only a drizzle. */
const RAIN:Record<Season,number>={spring:.7,summer:.3,autumn:.6,winter:1},CLOUD:Record<Season,number>={spring:.34,summer:.12,autumn:.24,winter:.5},WIND:Record<Season,number>={spring:.4,summer:.32,autumn:.42,winter:.46};
/** How green the grass is: California hills are green from winter rain to late spring and gold after it. */
export const GREEN:Record<Season,number>={spring:.86,summer:.16,autumn:.04,winter:.62};
export const BLOOM:Record<Season,number>={spring:1,summer:.26,autumn:.05,winter:.12};
/** `part` is how far the garden day has gone, 0 to 1. Rain starts and ends inside its own day, so days join without a step. */
export function climateAt(s:{seconds:number;day:number;part?:number;life:number;hour?:number}):Climate{
 const day=Math.max(1,Math.floor(s.day)),part=clamp(s.part??.5),t=day+part,season=seasonOf(day),hour=((s.hour??hourOf(s.seconds))%24+24)%24;
 const next=seasonOf(day+1),last=(day-1)%SEASON_DAYS===SEASON_DAYS-1,mix=(m:Record<Season,number>)=>last?m[season]+(m[next]-m[season])*ease(0,1,part):m[season];
 const rain=rains(day)?RAIN[season]*ease(.04,.32,part)*(1-ease(.66,.96,part)):0;
 const dry=mix(CLOUD)*(.35+1.3*drift(t*.9,1)),wet=rains(day)?ease(0,.34,part)*(1-ease(.64,1,part)):0,cloud=clamp(dry+Math.max(0,.45+.55*Math.min(1,RAIN[season]*1.5)-dry)*wet);// clouds gather before the rain and leave after it
 const breeze=.75+.5*Math.exp(-(((hour-15)/3.6)**2));// the usual afternoon sea breeze
 return{hour,season,rain,cloud,wind:clamp(mix(WIND)*(.45+1.1*drift(t*1.7,2))*breeze+rain*.3),life:clamp(Number.isFinite(s.life)?s.life:0)};
}
const LATITUDE=34.4*Math.PI/180,TILT:Record<Season,number>={spring:.17,summer:.4,autumn:-.14,winter:-.4};
/** Direction to the sun: x east, y up, z south. The path is right for the season at this latitude, to a degree or two. */
export function sunAt(hour:number,season:Season){
 const h=(hour-12)*Math.PI/12,d=TILT[season],up=Math.sin(LATITUDE)*Math.sin(d)+Math.cos(LATITUDE)*Math.cos(d)*Math.cos(h);
 return{x:-Math.cos(d)*Math.sin(h),y:up,z:-(Math.cos(LATITUDE)*Math.sin(d)-Math.sin(LATITUDE)*Math.cos(d)*Math.cos(h))};
}
/** A full moon, opposite the sun: highest at midnight, and higher in winter than in summer. */
export const moonAt=(hour:number,season:Season)=>sunAt(hour+12,season==='winter'?'summer':season==='summer'?'winter':season);
export const daylight=(hour:number,season:Season)=>ease(-.08,.16,sunAt(hour,season).y);
