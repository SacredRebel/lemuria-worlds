// The game's copy of what is shared. It only ever holds what the room said; a wish of one's own may be shown a moment early, by the
// same rule, and goes back softly when the room says no. A wish whose answer was lost is sent again under the same number.
import type {Json,Where} from './contract';
import {KINDS} from './kinds/index';
import {Things,SOMEONE} from './things';
import type {FromGame} from './wire';
type Held={thing:string;wish:Json;ok:(r:Answer)=>void;at:number;early:Json|undefined};
export type Answer={ok:true}|{ok:false;reason:string};
/** Shown at once: small things whose answer is nearly always yes. Trades and missions wait for the room's word. */
const EARLY=new Set(['lamp','door','seat','soil','plant']);
export class SharedStore{
 me='';private truth=new Map<string,{rev:number;state:Json}>();private held=new Map<string,Held>();private subs=new Set<()=>void>();private n=0;version=0;
 private tag=Math.random().toString(36).slice(2,10).padEnd(8,'0');
 /** Where people are, as this game draws them. Set by the connection. */
 at:(alias:string)=>Where|null=()=>null;
 private things=new Things(KINDS,{at:a=>this.at(a),meets:()=>true,reach:()=>true},()=>.5);
 constructor(private send:(m:FromGame)=>boolean,private up:()=>boolean,readonly now:()=>number){}
 subscribe=(f:()=>void)=>{this.subs.add(f);return()=>{this.subs.delete(f)}};stamp=()=>this.version;
 private changed(){this.version++;for(const f of this.subs)f()}
 /** As it stands: a wish on its way first, then the room's word, then how it was before anyone touched it. */
 get<T>(id:string):T|null{for(const h of this.held.values())if(h.thing===id&&h.early!==undefined)return h.early as unknown as T;const t=this.truth.get(id);return(t?t.state:this.things.read(id)) as unknown as T|null}
 all<T>(kind:string):[string,T][]{return[...this.truth].filter(([id])=>id.startsWith(kind+':')).map(([id])=>[id,this.get<T>(id)!])}
 private keep(id:string,rev:number,state:Json){this.truth.set(id,{rev,state});this.things.all.set(id,{rev,state,by:[]})}
 told(id:string,rev:number,state:Json,wish?:string){this.keep(id,rev,state);if(wish)this.done(wish,{ok:true});this.changed()}
 forget(ids:readonly string[]){for(const id of ids){this.truth.delete(id);this.things.all.delete(id)}this.changed()}
 refused(wish:string,reason:string){this.done(wish,{ok:false,reason});this.changed()}
 private done(id:string,a:Answer){const h=this.held.get(id);this.held.delete(id);h?.ok(a)}
 wish(thing:string,wish:Json):Promise<Answer>{
  if(!this.up())return Promise.resolve({ok:false,reason:'The connection is resting. Try again in a moment.'});const id='w-'+this.tag+'-'+(++this.n);let early:Json|undefined;
  if(EARLY.has(thing.split(':')[0])){const q=this.things.kindOf(thing),was=this.things.read(thing);if(q&&was!==null&&q.kind.wish(wish)){const d=q.kind.rule(was as never,wish as never,this.things.context(this.me,this.now(),thing));if(d.ok===false)return Promise.resolve({ok:false,reason:d.reason});early=d.state as Json}}
  return new Promise(ok=>{this.held.set(id,{thing,wish,ok,at:this.now(),early});this.send({type:'wish',id,thing,wish});if(early!==undefined)this.changed();setTimeout(()=>{if(this.held.has(id)){this.done(id,{ok:false,reason:'No answer came. Try again.'});this.changed()}},12_000)});
 }
 /** A new line: the room tells everything again. What was asked and not answered is asked again, once. */
 fresh(me:string){this.me=me;this.truth.clear();this.things.all.clear();for(const[id,h]of this.held)this.send({type:'wish',id,thing:h.thing,wish:h.wish});this.changed()}
 clear(){for(const id of[...this.held.keys()])this.done(id,{ok:false,reason:'You left this world.'});this.truth.clear();this.things.all.clear();this.changed()}
}
export const isSomeone=(alias:string|null)=>alias===SOMEONE;
