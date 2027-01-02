// Existing account-save v1 contract: one bounded place record, no new backend or rewards.
import {CALL_IDS,FINDS,readSave,SAVE_KEY,type Save} from './plan';
import {decodePlaceProgress,encodePlaceProgress,placeProgressKey,recordVisit,placeRecord} from '../../game/place-interactions';
type Store=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
const PLACE='skysea';
const rooms=[...CALL_IDS.map(id=>({name:'Call '+id,use:'garden'})),...FINDS.map(f=>({name:'Find '+f.id,use:'garden'})),{name:'Ending',use:'garden'}];
export const skyseaKey=(scope:string)=>scope==='guest'?SAVE_KEY:SAVE_KEY+':'+scope;
const epochKey=(scope:string)=>skyseaKey(scope)+':epoch';
export function skyseaEpoch(store:Pick<Storage,'getItem'>|null,scope:string){try{return store?.getItem(epochKey(scope))??''}catch{return ''}}
export function clearSkysea(store:Store,scope:string){store.setItem(epochKey(scope),crypto.randomUUID());store.removeItem(skyseaKey(scope))}
export function mergeSkysea(a:Save,b:Save):Save{
 const found=FINDS.map(f=>f.id).filter(id=>a.found.includes(id)||b.found.includes(id));
 return {...a,found,calls:CALL_IDS.filter(id=>a.calls.includes(id)||b.calls.includes(id)),ended:(a.ended||b.ended)&&found.length===FINDS.length};
}
function fromAccount(store:Store,scope:string):Save{
 const names=placeRecord(decodePlaceProgress(store.getItem(placeProgressKey(scope))),PLACE)?.rooms??[];
 return readSave(JSON.stringify({calls:CALL_IDS.filter(id=>names.includes('Call '+id)),found:FINDS.map(f=>f.id).filter(id=>names.includes('Find '+id)),ended:names.includes('Ending')}));
}
export function toAccount(store:Store,scope:string,save:Save){
 const key=placeProgressKey(scope),before=decodePlaceProgress(store.getItem(key));
 const names=[...save.calls.map(id=>'Call '+id),...save.found.map(id=>'Find '+id),...(save.ended?['Ending']:[])];
 const after=names.reduce((p,room)=>recordVisit(p,PLACE,{room,inside:true},rooms).progress,before);
 if(after!==before){const raw=encodePlaceProgress(after);if(raw.length<=16384)store.setItem(key,raw)}
}
/** Captures the account and reset generation once. A stale scene cannot recreate cleared data.
 * Legacy unscoped progress is guest-only. Cloud carries finished calls/finds, not daily tasks or pose.
 * The existing 64-place capacity is respected; the full local save is retained if the account record is full. */
export function skyseaStore(store:Store|null,scope:string):Pick<Storage,'getItem'|'setItem'>|null{
 if(!store)return null;
 const key=skyseaKey(scope),epoch=skyseaEpoch(store,scope),current=()=>skyseaEpoch(store,scope)===epoch;
 const read=()=>mergeSkysea(readSave(store.getItem(key)),fromAccount(store,scope));
 return {getItem(k){if(k!==SAVE_KEY||!current())return null;return scope==='guest'?store.getItem(key):JSON.stringify(read())},
 setItem(k,raw){if(k!==SAVE_KEY||!current())return;if(scope==='guest'){store.setItem(key,raw);return}
 const save=mergeSkysea(readSave(raw),read());store.setItem(key,JSON.stringify(save));toAccount(store,scope,save)}};
}
export function browserSkysea(scope:string){try{return skyseaStore(localStorage,scope)}catch{return null}}
export function browserSkyseaEpoch(scope:string){try{return skyseaEpoch(localStorage,scope)}catch{return ''}}
