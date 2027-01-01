// How fast somebody may be, for the way they are moving. The numbers follow the movement kit and the animals; a little more is
// allowed than anyone really goes, so that nobody honest is ever pulled back.
import type {Ride} from '../../app/src/multiplayer/shared/wire';
/** Metres a second over the land, and up or down. */
export const PACE:Readonly<Record<Ride,readonly [number,number]>>={feet:[10,24],horse:[15.5,24],wings:[40,30],swim:[5,8],climb:[5,8],glide:[18,30],hover:[14,16],seat:[10,24]};
/** Places with something to fly on. Anywhere else, wings count as feet. */
const SKIES=/^(sanctuary|infinite-dream|lyra|skysea|celestial-kingdom)(:|$)/;
export const paceFor=(ride:Ride,place:string)=>PACE[(ride==='wings'||ride==='glide'||ride==='hover')&&!SKIES.test(place)?'feet':ride];
/** What may be made up for after a slow moment of the line: this many seconds of moving at once, and a few metres. */
export const SAVED=1.6,SLACK=4;
/** One door, journey or granted power in this time, as Playground allows. */
export const TRAVEL_MS=720;
/** A store of something that fills up again: for metres, messages, wishes. */
export class Bucket{private left:number;private at:number;constructor(private most:number,private each:number,now:number){this.left=most;this.at=now}
 fill(now:number){this.left=Math.min(this.most,this.left+Math.max(0,now-this.at)/1000*this.each);this.at=now;return this.left}
 take(n:number,now:number){if(this.fill(now)<n)return false;this.left-=n;return true}
 set(most:number,each:number){this.most=most;this.each=each;this.left=Math.min(this.left,most)}
 full(){this.left=this.most}}
