// One sky for everyone. When people play together, the time of day, the weather, the season and the animals' daily rounds
// are worked out from the clock on the wall instead of each player's own playing time. Two devices whose clocks agree show the
// same rain at the same moment, with nothing to send, nobody in charge and no way for one player to change it for others.
import {DAY_SECONDS} from '../garden';
import {FIRST_HOUR,SEASON_DAYS,SUN_SECONDS} from '../climate';
/** All shared days turn over inside one long round, so the numbers stay small. */
const ROUND=DAY_SECONDS*SEASON_DAYS*4*SUN_SECONDS;
/** How well the land is doing, for birdsong and butterflies: the same middle value for everyone. */
export const SHARED_LIFE=.6;
export type SharedSky={seconds:number;day:number;part:number;life:number};
export function sharedSky(now:number):SharedSky{
 const t=((Math.max(0,now)/1000)%ROUND+ROUND)%ROUND;return{seconds:t,day:Math.floor(t/DAY_SECONDS)+1,part:t%DAY_SECONDS/DAY_SECONDS,life:SHARED_LIFE};
}
/** Seconds until a shared hour comes round, for "meet at sunset". */
export const until=(hour:number,now:number)=>(((hour-FIRST_HOUR)/24*SUN_SECONDS-(now/1000)%ROUND)%SUN_SECONDS+SUN_SECONDS)%SUN_SECONDS;
