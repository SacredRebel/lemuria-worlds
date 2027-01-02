// One passport for the fantasy worlds: what each of them keeps, for whom, and how it travels with the account.
// It generalises what worlds/skysea/account.ts does. No new backend, reward or format: finished things travel as the rooms of
// a place in the existing practice save (place-interactions.ts), and only ever add. Settings, the look, things placed and where
// the player stood stay on this device, one copy for each account. Guest play keeps the old, unscoped key and is never adopted.
import {decodePlaceProgress,encodePlaceProgress,placeProgressKey,placeRecord,recordVisit} from '../place-interactions';
type Store=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
/** The key each world has always written to. */
export const WORLD_KEYS={lyra:'lemuria:lyra:v1','infinite-dream':'lemuria-infinite-dream-v1',celestial:'lemuria.celestial.v1','star-calendar':'lemuria.star-calendar.v1'} as const;
export type WorldId=keyof typeof WORLD_KEYS;
/** How a world speaks to its passport. `marks` lists what is finished in a save; `fold` returns that save with the marks added. */
export type Passport={id:WorldId;/** Every mark there can be, in a fixed order: it decides which record holds it. */all:readonly string[];marks:(raw:string|null)=>string[];fold:(raw:string|null,marks:readonly string[])=>string|null};
export type WorldStore=Pick<Storage,'getItem'|'setItem'|'removeItem'>&{/** The account holds something this visit has not seen: another device was played. */behind:()=>boolean};
/** A place record holds 32 rooms; a longer story takes the next record. */
const PAGE=32;
export const pagesOf=(p:Pick<Passport,'id'|'all'>)=>Array.from({length:Math.ceil(p.all.length/PAGE)},(_,i)=>({place:'world-'+p.id+(i?'-'+(i+1):''),marks:p.all.slice(i*PAGE,(i+1)*PAGE)}));
export const worldKey=(id:WorldId,scope:string)=>scope==='guest'?WORLD_KEYS[id]:WORLD_KEYS[id]+':'+scope;
const epochKey=(id:WorldId,scope:string)=>worldKey(id,scope)+':epoch';
export const worldEpoch=(store:Pick<Storage,'getItem'>|null,id:WorldId,scope:string)=>{try{return store?.getItem(epochKey(id,scope))??''}catch{return''}};
/** Starting over: the saves go, and a scene that is still open can no longer write them back. */
export function clearWorlds(store:Store,scope:string){for(const id of Object.keys(WORLD_KEYS) as WorldId[]){store.setItem(epochKey(id,scope),crypto.randomUUID());store.removeItem(worldKey(id,scope))}}
export function accountMarks(store:Pick<Storage,'getItem'>,scope:string,p:Passport):string[]{
 const places=decodePlaceProgress(store.getItem(placeProgressKey(scope)));return pagesOf(p).flatMap(q=>{const got=placeRecord(places,q.place)?.rooms??[];return q.marks.filter(m=>got.includes(m))});
}
export function carry(store:Store,scope:string,p:Passport,marks:readonly string[]){
 const key=placeProgressKey(scope),before=decodePlaceProgress(store.getItem(key));let after=before;
 for(const q of pagesOf(p)){const rooms=q.marks.map(name=>({name,use:'garden'}));for(const room of q.marks)if(marks.includes(room))after=recordVisit(after,q.place,{room,inside:true},rooms).progress}
 if(after===before)return;const raw=encodePlaceProgress(after);if(raw.length<=16384)store.setItem(key,raw);
}
/** The storage one visit to a world uses. It holds the account and the reset it began with, so a scene left open can neither
 * write into another account nor bring back what was cleared. A full account record loses nothing: the device keeps the save. */
export function worldStore(store:Store|null,scope:string,p:Passport):WorldStore|null{
 if(!store)return null;
 const name=WORLD_KEYS[p.id],key=worldKey(p.id,scope),epoch=worldEpoch(store,p.id,scope),current=()=>worldEpoch(store,p.id,scope)===epoch,guest=scope==='guest',seen=new Set<string>();let read=false;
 return{
  getItem(k){if(k!==name||!current())return null;const mine=store.getItem(key);if(guest)return mine;const brought=accountMarks(store,scope,p),save=p.fold(mine,brought);read=true;for(const m of [...brought,...p.marks(save)])seen.add(m);return save},
  setItem(k,raw){if(k!==name||!current())return;// A guest's finished things are noted too, so that the account's own question ("add what you played as a guest?") covers them.
   if(guest){store.setItem(key,raw);carry(store,scope,p,p.marks(raw));return}
   const all=[...new Set([...p.marks(store.getItem(key)),...accountMarks(store,scope,p)])],save=p.fold(raw,all)??raw;for(const m of p.marks(raw))seen.add(m);read=true;store.setItem(key,save);carry(store,scope,p,p.marks(save))},
  // Only a guest can start one world over by itself. An account's finished things are cleared by the account's own reset.
  removeItem(k){if(k===name&&current()&&guest)store.removeItem(key)},
  // A world opens its save a while after its page: until then it cannot be behind, and saying so would start it again for ever.
  behind(){if(guest||!read||!current())return false;return accountMarks(store,scope,p).some(m=>!seen.has(m))},
 };
}
export const rawSave=(p:Passport,scope:string):string|null=>{try{return worldStore(localStorage,scope,p)?.getItem(WORLD_KEYS[p.id])??null}catch{return null}};
