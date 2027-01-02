// The one place where shared things change. The room keeps one of these and decides; the game keeps another, which only ever
// holds what the room said, and uses the same rules to show a wish at once (preview).
import {isAlias,THING,type AnyThing,type Context,type Decision,type Gone,type Json,type Where} from './contract';
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- each kind's own guard has looked at it
export type Kept={rev:number;state:any;/** The last wishes that changed it, so that one sent twice counts once, also after a restart. */by:string[]};
export type Change=readonly [string,Kept];
/** What the things need to know of the people. */
export type People={at:(alias:string)=>Where|null;meets:(a:string,b:string)=>boolean;reach:(from:string,to:string)=>boolean};
export type Outcome={ok:true;changed:Change[];again:boolean}|{ok:false;reason:string};
export const MOST_THINGS=3000,MOST_STATE=16_000;
const nobody:Where={place:'',x:0,y:0,z:0};
export class Things{
 readonly all=new Map<string,Kept>();private kinds=new Map<string,AnyThing>();
 constructor(kinds:readonly AnyThing[],private people:People,private chance:()=>number){for(const k of kinds)this.kinds.set(k.kind,k)}
 kindOf(id:string):{kind:AnyThing;key:string}|null{const m=THING.exec(id),kind=m&&this.kinds.get(m[1]);return kind?{kind,key:m![2]}:null}
 /** As it is now, or as it stands before anyone touched it. */
 read(id:string):Json|null{const k=this.all.get(id);if(k)return k.state;const q=this.kindOf(id);return q?q.kind.start(q.key):null}
 context(who:string,time:number,id=''):Context{
  const p=this.people,may=(a:string)=>a===who||!who||p.meets(who,a);
  return{key:id.slice(id.indexOf(':')+1),who,time,chance:this.chance,where:p.at(who)??nobody,at:a=>may(a)?p.at(a):null,nearby:(a,m)=>{const q=may(a)?p.at(a):null,me=p.at(who);return Boolean(q&&me&&q.place===me.place&&Math.hypot(q.x-me.x,q.z-me.z)<=m)},
   reach:a=>may(a)&&p.reach(who,a),read:id=>this.read(id),all:kind=>[...this.all].filter(([id])=>id.startsWith(kind+':')).map(([id,k])=>[id,k.state] as const)};
 }
 /** Everything a decision changes, checked first and written together. */
 private commit(id:string,d:Extract<Decision<unknown>,{ok:true}>,wish:string|null):Change[]|null{
  const list=[[id,d.state as Json] as const,...(d.also??[])],out:Change[]=[],seen=new Set<string>();let more=0;
  for(const[i,s]of list){const q=this.kindOf(i);if(!q||seen.has(i)||!q.kind.state(s)||JSON.stringify(s).length>MOST_STATE)return null;seen.add(i);const was=this.all.get(i);if(!was)more++;
   if(was&&i!==id&&was.state===s)continue;out.push([i,{rev:(was?.rev??0)+1,state:s,by:wish?[...(was?.by??[]).slice(-11),wish]:was?.by??[]}])}
  if(this.all.size+more>MOST_THINGS)return null;for(const[i,k]of out)this.all.set(i,k);return out;
 }
 wish(id:string,who:string,wish:unknown,key:string,time:number):Outcome{
  const q=this.kindOf(id);if(!q||!q.kind.wish(wish))return{ok:false,reason:'That does not work here.'};const was=this.all.get(id),name=who.slice(0,8)+'/'+key;
  if(was?.by.includes(name))return{ok:true,changed:[[id,was]],again:true};
  const state=was?.state??q.kind.start(q.key);if(state===null)return{ok:false,reason:'There is nothing here.'};
  let d:Decision<unknown>;try{d=q.kind.rule(state,wish,this.context(who,time,id))}catch{return{ok:false,reason:'That did not work.'}}
  if(d.ok===false)return{ok:false,reason:d.reason};if(was&&d.state===was.state&&!d.also?.length)return{ok:true,changed:[],again:true};// only looked at: nothing to write, nothing to tell
  const changed=this.commit(id,d,name);return changed?{ok:true,changed,again:false}:{ok:false,reason:'That did not work.'};
 }
 /** Somebody's connection broke, or they went, or two people may no longer meet (`other`). */
 gone(who:string,why:Gone,time:number,other?:string):Change[]{
  const out:Change[]=[];for(const[id,k]of[...this.all]){const q=this.kindOf(id);if(!q?.kind.gone||!mentions(k.state,who)||(other&&!mentions(k.state,other)))continue;const d=q.kind.gone(this.all.get(id)!.state,who,why,this.context(who,time,id));if(d?.ok)out.push(...this.commit(id,d,null)??[])}return out;
 }
 /** Somebody came back: what kept a place for them gives it back. */
 back(who:string,time:number):Change[]{const out:Change[]=[];for(const[id,k]of[...this.all]){const q=this.kindOf(id);if(!q?.kind.back||!mentions(k.state,who))continue;const d=q.kind.back(k.state,who,this.context(who,time,id));if(d?.ok)out.push(...this.commit(id,d,null)??[])}return out}
 /** What time alone has changed. */
 late(time:number):Change[]{const out:Change[]=[];for(const[id,k]of[...this.all]){const q=this.kindOf(id),t=q?.kind.due?.(k.state);if(t===null||t===undefined||t>time||!q?.kind.late)continue;const d=q.kind.late(k.state,this.context('',time,id));if(d?.ok)out.push(...this.commit(id,d,null)??[])}return out}
 /** What people's places have changed: whoever walked off has let go. */
 watch(time:number):Change[]{const out:Change[]=[];for(const[id,k]of[...this.all]){const d=this.kindOf(id)?.kind.watch?.(k.state,this.context('',time,id));if(d?.ok)out.push(...this.commit(id,d,null)??[])}return out}
 /** What is written down of one. */
 stored(id:string):Kept|null{const k=this.all.get(id),q=this.kindOf(id);return k&&q?.kind.keep?{...k,state:q.kind.rest?q.kind.rest(k.state) as Json:k.state}:null}
 /** The next moment at which time changes something, or null. */
 next():number|null{let n:number|null=null;for(const[id,k]of this.all){const t=this.kindOf(id)?.kind.due?.(k.state);if(t!==null&&t!==undefined&&(n===null||t<n))n=t}return n}
 visible(id:string,viewer:string,time:number):boolean{const k=this.all.get(id),q=this.kindOf(id);return Boolean(k&&q?.kind.visible(k.state,this.context(viewer,time,id)))}
 /** From storage. Anything that no longer fits its own kind is refused, so the caller can try the copy before it. */
 restore(id:string,v:unknown):boolean{const q=this.kindOf(id),k=v as Kept;if(!q||!q.kind.keep||!k||!Number.isSafeInteger(k.rev)||k.rev<1||!Array.isArray(k.by)||!q.kind.state(k.state))return false;this.all.set(id,{rev:k.rev,state:k.state,by:k.by.filter(s=>typeof s==='string').slice(-12)});return true}
 keeps(id:string){return this.kindOf(id)?.kind.keep===true}
}
export function mentions(v:Json|undefined,alias:string):boolean{return typeof v==='string'?v===alias:Array.isArray(v)?v.some(x=>mentions(x,alias)):v!==null&&typeof v==='object'?Object.entries(v).some(([k,x])=>k===alias||mentions(x as Json,alias)):false}
export const SOMEONE='someone';
/** Two people who blocked each other are never named to one another. The thing itself stays as it is for everybody. */
export function unnamed(v:Json,may:(alias:string)=>boolean):Json{
 if(typeof v==='string')return isAlias(v)&&!may(v)?SOMEONE:v;if(Array.isArray(v))return v.map(x=>unnamed(x,may));
 if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).map(([k,x])=>[isAlias(k)&&!may(k)?SOMEONE:k,unnamed((x??null) as Json,may)]));return v;
}
