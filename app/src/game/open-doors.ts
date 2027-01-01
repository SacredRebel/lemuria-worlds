// Which worlds this player has opened. One small record on this device beside the saved progress (the account's own save stays as it
// is): lemuria-doors-v1 = {v:1, open:{world:when}, part:{world:steps done}}. It is only ever joined by adding, so nothing that was
// open can close again. Whoever has been in a world before, or comes by an address or a gift, finds its door open: nobody is locked out.
import {DOORS} from '../menu/worlds.mjs';
import {readShared} from '../menu/shared.mjs';
import {campaignKey,readCampaign} from './sanctuary-campaign';

export const DOORS_KEY='lemuria-doors-v1';
export type DoorsRecord={v:1;open:Record<string,string>;/** What of a keeper's small task is done, as bits. */part:Record<string,number>};
type Store=Pick<Storage,'getItem'|'setItem'>&Partial<Pick<Storage,'key'|'length'>>;
const device=():Store|null=>{try{return window.localStorage}catch{return null}};
const WHEN=/^\d{4}-\d\d-\d\dT[\d:.]+Z$/;
export function cleanDoors(v:unknown):DoorsRecord{
 const o=(v&&typeof v==='object'&&!Array.isArray(v)?v:{}) as {open?:Record<string,unknown>;part?:Record<string,unknown>},out:DoorsRecord={v:1,open:{},part:{}};
 for(const id of DOORS as string[]){const at=o.open?.[id],n=o.part?.[id];if(typeof at==='string'&&WHEN.test(at))out.open[id]=at;if(typeof n==='number'&&Number.isInteger(n)&&n>0&&n<65536)out.part[id]=n}return out;
}
export function readDoors(store=device()):DoorsRecord{try{return cleanDoors(JSON.parse(store?.getItem(DOORS_KEY)??'null'))}catch{return cleanDoors(null)}}
/** Two records become one: open in either is open, the earlier day counts, every step done stays done. */
export function joinDoors(a:DoorsRecord,b:DoorsRecord):DoorsRecord{const out=cleanDoors(a);for(const[id,at]of Object.entries(b.open))if(!out.open[id]||at<out.open[id])out.open[id]=at;for(const[id,n]of Object.entries(b.part))out.part[id]=(out.part[id]??0)|n;return out}
const listeners=new Set<()=>void>();
export const watchDoors=(f:()=>void)=>{listeners.add(f);return()=>{listeners.delete(f)}};
function add(more:DoorsRecord,store:Store|null){const now=joinDoors(readDoors(store),more);try{store?.setItem(DOORS_KEY,JSON.stringify(now))}catch{/* open for this visit */}for(const id in more.open)visit.add(id);listeners.forEach(f=>f());return now}
/** Opened while the storage says no: open for this visit. */
const visit=new Set<string>();
/** True when it was closed until now. */
export function openWorld(id:string,store=device(),now=new Date()):boolean{if(!(DOORS as string[]).includes(id)||readDoors(store).open[id])return false;const was=visit.has(id);add({v:1,open:{[id]:now.toISOString()},part:{}},store);return !was}
export const keepPart=(id:string,bits:number,store=device())=>{add({v:1,open:{},part:{[id]:bits}},store)};

/** The worlds whose own saves show that this player was there before there were doors. */
export function visitedBefore(scope:string,store=device()):string[]{
 if(!store)return[];const out=new Set<string>(),keys:string[]=[];
 try{for(let i=0;i<(store.length??0);i++){const k=store.key?.(i);if(k)keys.push(k)}
  const starts:Record<string,string>={'lemuria:living-earth:v1':'living-earth','lemuria:skysea:v1':'skysea','lemuria:lyra:v1':'lyra','lemuria-infinite-dream-v1':'infinite-dream','lemuria:masterworks:v1':'masterworks'};
  for(const k of keys)for(const s in starts)if(k.startsWith(s))out.add(starts[s]);
  const last=readShared(store as Storage).last;if(last&&(DOORS as string[]).includes(last))out.add(last);
  if(keys.includes(campaignKey(scope))){const j=readCampaign(campaignKey(scope)).journey;if(j.blackMountain)out.add('black-mountain');if(j.residence)out.add('residences');if(j.worlds.length)out.add('seven-worlds')}
 }catch{/* what cannot be read opens nothing */}
 return[...out];
}
/** Every open world now: opened by a keeper, or visited before. */
export function openWorlds(scope:string,store=device()):Set<string>{return new Set([...Object.keys(readDoors(store).open),...visitedBefore(scope,store),...visit])}
