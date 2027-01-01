// What the game, the room and the tests agree on about a thing that several people share. Pure: no drawing, no clock, no
// chance, no network. docs/design/shared-things.md shows how a power, changed land, an animal, a trade and a story step join.
export type Json=null|boolean|number|string|readonly Json[]|{readonly [k:string]:Json|undefined};
export type Where=Readonly<{place:string;x:number;y:number;z:number}>;
/** Why somebody is no longer there. `lost`: the connection broke and their seat is still held. `left`: gone for good.
 * `blocked`: still there, but the two named in the state may no longer meet. */
export type Gone='lost'|'left'|'blocked';
/** Everything a rule may know. Who and where come from the room, never from the wish. */
export type Context=Readonly<{
 /** Which one of its kind: the tail of its name. */key:string;who:string;where:Where;/** The room's clock, milliseconds. */time:number;chance:()=>number;
 /** Where somebody else is now. Null when they are not here, or when the two may not meet. */
 at:(alias:string)=>Where|null;nearby:(alias:string,metres:number)=>boolean;
 /** Whether somebody lets this person ask them for something (quiet mode, blocks). */
 reach:(alias:string)=>boolean;
 /** The other shared things, as they are now. */
 read:(id:string)=>Json|null;all:(kind:string)=>readonly (readonly [string,Json])[];
}>;
/** `also` changes other things in the same step: everything is kept, or nothing is. */
export type Decision<S>={ok:true;state:S;also?:readonly (readonly [string,Json])[]}|{ok:false;reason:string};
export interface Thing<S,W>{
 kind:string;
 /** How it stands before anyone touched it, from the tail of its name ('lamp:gate' gives 'gate'). Null: no such thing. */
 start:(key:string)=>S|null;
 state:(value:unknown)=>value is S;wish:(value:unknown)=>value is W;
 rule:(state:Readonly<S>,wish:Readonly<W>,context:Context)=>Decision<S>;
 /** Who is told about it. Far away things are told when somebody comes near. */
 visible:(state:Readonly<S>,viewer:Context)=>boolean;
 /** Somebody went. Null: nothing changes. */
 gone?:(state:Readonly<S>,who:string,why:Gone,context:Context)=>Decision<S>|null;
 /** Somebody is here again, or for the first time. Null, as nearly always: nothing changes. */
 back?:(state:Readonly<S>,who:string,context:Context)=>Decision<S>|null;
 /** When time itself changes it, and what then happens. */
 due?:(state:Readonly<S>)=>number|null;late?:(state:Readonly<S>,context:Context)=>Decision<S>|null;
 /** Looked at twice a second while it is in use, for what people's places change: null, as nearly always, for nothing. */
 watch?:(state:Readonly<S>,context:Context)=>Decision<S>|null;
 /** How it is written down: without the hands that hold it at this moment. */
 rest?:(state:Readonly<S>)=>S;
 /** Written to the room's storage. What people hold or are asked at this moment is not. */
 keep:boolean;
}
export type Wish={v:1;type:'wish';/** A new number for a new wish; the same one when it is sent again. */id:string;thing:string;wish:unknown};
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- a list of kinds holds many states
export type AnyThing=Thing<any,any>;
export const yes=<S>(state:S,also?:readonly (readonly [string,Json])[]):Decision<S>=>also?{ok:true,state,also}:{ok:true,state};
export const no=(reason:string):{ok:false;reason:string}=>({ok:false,reason});
export const plain=(v:unknown):v is Record<string,unknown>=>Boolean(v)&&typeof v==='object'&&!Array.isArray(v);
export const count=(v:unknown,most:number,least=0):v is number=>Number.isSafeInteger(v)&&(v as number)>=least&&(v as number)<=most;
export const real=(v:unknown,most:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=most;
export const word=(v:unknown,most=40):v is string=>typeof v==='string'&&v.length>0&&v.length<=most;
export const onlyKeys=(o:object,names:string)=>{const all=names.split(',');return Object.keys(o).every(k=>all.includes(k))};
export const isAlias=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(v);
export const isSpot=(v:unknown):v is string=>typeof v==='string'&&/^[a-z0-9:-]{1,64}$/.test(v);
export const isWhere=(v:unknown):v is Where=>plain(v)&&isSpot(v.place)&&real(v.x,8000)&&real(v.y,1500)&&real(v.z,8000)&&onlyKeys(v,'place,x,y,z');
/** A name of a thing: its kind, then its own name. */
export const THING=/^([a-z]{2,12}):([a-z0-9:+-]{1,100})$/;
export const away=(a:{place:string;x:number;z:number},b:{place:string;x:number;z:number})=>a.place===b.place?Math.hypot(a.x-b.x,a.z-b.z):Infinity;
export const round=(n:number)=>Math.round(n*100)/100;
