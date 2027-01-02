// Before a room is even made: how many different worlds one address may ask for. An invented world would otherwise cost a room object
// and a question to Playground each time. Kept in memory by each copy of the worker, so it is a first sieve; Cloudflare's own limit
// stands in front of it where it is deployed. Friends under one roof share a world, so that costs them nothing more.
import {Bucket} from './pace';
export const WORLDS=30,ANOTHER_MS=10_000,LINES=240,MOST_ADDRESSES=5000;
/** A home has one IPv4 address, or a whole block of IPv6 ones: the block counts as one. */
export function home(address:string){
 const a=address.trim().toLowerCase();if(!a.includes(':'))return a;const mapped=/^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(a);if(mapped)return mapped[1];
 const[left,right]=a.split('::'),l=left?left.split(':'):[],r=right?right.split(':'):[],all=a.includes('::')?[...l,...Array(Math.max(0,8-l.length-r.length)).fill('0'),...r]:l;return all.slice(0,4).map(x=>x.replace(/^0+(?=.)/,'')).join(':');
}
type Guest={worlds:Map<string,number>;fresh:Bucket;lines:Bucket;at:number};
export class Porch{
 private guests=new Map<string,Guest>();
 /** May this address open one more line, to this world? */
 may(address:string,world:string,now:number):boolean{
  const key=home(address);let g=this.guests.get(key);if(g)this.guests.delete(key);else g={worlds:new Map(),fresh:new Bucket(WORLDS,1000/ANOTHER_MS,now),lines:new Bucket(LINES,4,now),at:now};
  // The one who was not here for longest goes first when there is no more room to remember.
  this.guests.set(key,g);if(this.guests.size>MOST_ADDRESSES)this.guests.delete(this.guests.keys().next().value!);g.at=now;
  if(!g.lines.take(1,now))return false;if(!g.worlds.has(world)){if(!g.fresh.take(1,now))return false;if(g.worlds.size>=WORLDS*4)g.worlds.delete(g.worlds.keys().next().value!)}g.worlds.set(world,now);return true;
 }
}
