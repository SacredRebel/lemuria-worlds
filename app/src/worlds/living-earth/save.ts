// Living Earth save, on this device, one per account or guest. Every field is checked on the way in, so a damaged or
// edited save can never break the game or claim something the game does not track. The previous good copy is kept.
import {freshCommunity,readCommunity,type Community} from './kit/community.mjs';
import {BEDS,freshGarden,isSpecies,LIMIT,SPECIES,DAY_SECONDS,type Garden} from './garden';
import {ACCENTS,canPlace,cleanName,freshPlot,GROUNDS,isPiece,MOST,piece,type Item,type PieceId,type Plot} from './plot';
import {MISSIONS,practised,type Progress} from './missions';
import {freshCivic,readCivic,type Civic} from './civic';
import {FIRST_STEPS} from './guide';
import {VIEWS,type View} from './view';
import {freshTale,readTale,type Tale} from './tale/tale';
import {QUESTS} from './tale/quests';
import {freshFarm,openFarm,packFarm,type Farm} from './nature/plots';

export type Comfort={sensitivity:number;/** 0 is silent. */volume:number;invert:boolean;reduced:boolean;largeText:boolean;contrast:boolean;indoorFirst:boolean;hold:boolean;guide:boolean;detail:'auto'|'rich'|'light'|'ultra';/** Size of the material pictures, apart from `detail`. */textures:'auto'|'small'|'large'};
export type Earth={version:1;at:string;where:{x:number;z:number;yaw:number}|null;view:View;learned:string[];garden:Garden;plot:Plot;progress:Progress;followed:string|null;areas:string[];notes:string[];comfort:Comfort;keys:Record<string,string>;photos:number;seconds:number;civic:Civic;/** Kinds of wildlife noticed. */seen:string[];/** Film shots played to the end. */shots:number;/** The regenerative plots. */farm:Farm;/** The story and its quests (L70). */tale:Tale;community?:Community};
export const saveKey=(scope:string)=>'lemuria:living-earth:v1:'+scope;
export const MAX_SAVE=24576;
export const freshComfort=():Comfort=>({sensitivity:1,volume:.35,invert:false,reduced:false,largeText:false,contrast:false,indoorFirst:true,hold:true,guide:true,detail:'auto',textures:'auto'});
export const freshEarth=():Earth=>({version:1,at:'',where:null,view:'third',learned:[],garden:freshGarden(),plot:freshPlot(),progress:{},followed:null,areas:[],notes:[],comfort:freshComfort(),keys:{},photos:0,seconds:0,civic:freshCivic(),seen:[],shots:0,farm:freshFarm(),tale:freshTale(),community:freshCommunity()});

type Obj=Record<string,unknown>;
const obj=(v:unknown):Obj=>v&&typeof v==='object'&&!Array.isArray(v)?v as Obj:{};
const num=(v:unknown,lo:number,hi:number,or:number)=>typeof v==='number'&&Number.isFinite(v)?Math.max(lo,Math.min(hi,v)):or;
const int=(v:unknown,lo:number,hi:number,or:number)=>Math.floor(num(v,lo,hi,or));
const flag=(v:unknown,or:boolean)=>typeof v==='boolean'?v:or;
const list=(v:unknown,ok:(s:string)=>boolean,max:number)=>Array.isArray(v)?[...new Set(v.filter((s):s is string=>typeof s==='string'&&ok(s)))].slice(0,max):[];
const word=(s:string)=>/^[\p{L}\p{N}][\p{L}\p{N} '’&,.()/:°-]{0,63}$/u.test(s);
const areaId=(s:string)=>/^area-[a-r]$/.test(s);

function garden(v:unknown):Garden{
 const g=obj(v),f=freshGarden(),s=obj(g.stores),seeds=obj(s.seeds),beds=Array.isArray(g.beds)&&g.beds.length===BEDS?g.beds:f.beds;
 return{day:int(g.day,1,99999,1),clock:num(g.clock,0,DAY_SECONDS-.001,0),
  beds:beds.map((raw,i)=>{const b=obj(raw),crop=isSpecies(b.crop)?b.crop:null;return{crop,growth:crop?num(b.growth,0,1,0):0,health:crop?num(b.health,0,1,1):1,water:num(b.water,0,1,f.beds[i].water),life:num(b.life,0,1,f.beds[i].life),mulch:num(b.mulch,0,1,0)}}),
  stores:{water:int(s.water,0,LIMIT.water,f.stores.water),compost:int(s.compost,0,LIMIT.compost,f.stores.compost),mulch:int(s.mulch,0,LIMIT.mulch,f.stores.mulch),harvest:int(s.harvest,0,LIMIT.harvest,0),
   seeds:Object.fromEntries(SPECIES.map(q=>[q.id,int(seeds[q.id],0,LIMIT.seeds,f.stores.seeds[q.id])])) as Garden['stores']['seeds']}};
}
/** Whether a player has opened a piece by practising. Most pieces are open from the start. */
export const opened=(p:Progress,id:PieceId)=>{const a=piece(id).after;return!a||practised(p,a.theme)>=a.done};
function plot(v:unknown,done:Progress):Plot{
 const p=obj(v);let out:Plot={...freshPlot(),name:cleanName(typeof p.name==='string'?p.name:''),ground:GROUNDS.find(g=>g.id===p.ground)?.id??'meadow',accent:ACCENTS.find(a=>a.id===p.accent)?.id??'terracotta'};
 // Rebuilt piece by piece through the same rules as play, so a save cannot hold what the game would refuse.
 for(const raw of Array.isArray(p.items)?p.items.slice(0,MOST):[]){const i=obj(raw);if(!isPiece(i.piece)||!opened(done,i.piece)||![0,1,2,3].includes(i.turn as number))continue;
  const item={piece:i.piece,x:i.x,z:i.z,turn:i.turn} as Item;if(canPlace(out,item).ok)out={...out,items:[...out.items,item]}}
 return out;
}
function progress(v:unknown):Progress{
 const p=obj(v),out:Progress={};
 for(const m of MISSIONS){if(!Object.prototype.hasOwnProperty.call(p,m.id))continue;const q=obj(p[m.id]),steps:Record<string,string[]>={};
  for(const s of m.steps){const raw=Array.isArray(q[s.id])?q[s.id] as unknown[]:[],have=raw.filter((x):x is string=>typeof x==='string'&&word(x)).filter((x,i,a)=>x==='each'||a.indexOf(x)===i).slice(0,s.need);if(have.length)steps[s.id]=have}
  if(Object.keys(steps).length)out[m.id]=steps}
 return out;
}
/** Null when there is nothing usable; a save from a newer build is refused rather than half-read. */
export function decodeEarth(raw:string|null):Earth|null{
 if(!raw||raw.length>MAX_SAVE)return null;
 try{
  const v=obj(JSON.parse(raw)),f=freshEarth();if(v.version!==1)return null;
  const w=obj(v.where),done=progress(v.progress),grown=garden(v.garden),c=obj(v.comfort),k=obj(v.keys);
  return{version:1,at:typeof v.at==='string'&&/^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(v.at)&&!Number.isNaN(Date.parse(v.at))?v.at:'',
   where:[w.x,w.z,w.yaw].every(n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<1e4)?{x:w.x as number,z:w.z as number,yaw:w.yaw as number}:null,
   view:VIEWS.includes(v.view as View)&&v.view!=='flyover'&&v.view!=='free'?v.view as View:'third',
   learned:list(v.learned,s=>FIRST_STEPS.some(q=>q.id===s),9),garden:grown,plot:plot(v.plot,done),progress:done,
   followed:MISSIONS.some(m=>m.id===v.followed)?v.followed as string:null,areas:list(v.areas,areaId,18),notes:list(v.notes,word,40),
   comfort:{sensitivity:num(c.sensitivity,.3,2.5,1),volume:num(c.volume,0,1,f.comfort.volume),invert:flag(c.invert,f.comfort.invert),reduced:flag(c.reduced,f.comfort.reduced),largeText:flag(c.largeText,f.comfort.largeText),contrast:flag(c.contrast,f.comfort.contrast),indoorFirst:flag(c.indoorFirst,f.comfort.indoorFirst),hold:flag(c.hold,f.comfort.hold),guide:flag(c.guide,f.comfort.guide),detail:c.detail==='rich'||c.detail==='light'||c.detail==='ultra'?c.detail:'auto',textures:c.textures==='small'||c.textures==='large'?c.textures:'auto'},
   keys:Object.fromEntries(Object.entries(k).filter(([a,b])=>/^[a-zA-Z]{1,16}$/.test(a)&&typeof b==='string'&&/^[A-Za-z0-9]{1,16}$/.test(b)).slice(0,24)) as Record<string,string>,
   photos:int(v.photos,0,99999,0),seconds:int(v.seconds,0,1e9,0),
   // Added in L64. An older save simply starts these fresh.
   civic:v.civic===undefined?{...freshCivic(),day:grown.day}:readCivic(v.civic,grown.day),seen:list(v.seen,s=>/^[a-z][a-z-]{1,31}$/.test(s),40),shots:int(v.shots,0,99999,0),
   // Added in L70. The plots of an older save start on its own day.
   farm:openFarm(v.farm,grown.day),community:readCommunity(v.community),
   // A game already under way keeps following its own missions until the player picks up the story.
   tale:readTale(v.tale,QUESTS,Object.keys(done).length>0)};
 }catch{return null}
}
export const encodeEarth=(e:Earth)=>JSON.stringify({...e,farm:packFarm(e.farm)});
type Store=Pick<Storage,'getItem'|'setItem'>;
/** `newer`: this device holds a save from a later version; the caller must not overwrite it. */
export function readEarth(store:Store,scope:string):{earth:Earth|null;recovered:boolean;newer:boolean;damaged:boolean}{
 try{
  const raw=store.getItem(saveKey(scope)),earth=decodeEarth(raw);if(earth)return{earth,recovered:false,newer:false,damaged:false};
  let newer=false;try{const v=obj(JSON.parse(raw??'null')).version;newer=typeof v==='number'&&v>1}catch{/* damaged */}
  const old=decodeEarth(store.getItem(saveKey(scope)+':previous'));return{earth:newer?null:old,recovered:Boolean(raw&&old&&!newer),newer,damaged:Boolean(raw&&!old&&!newer)};
 }catch{return{earth:null,recovered:false,newer:false,damaged:false}}
}
export function writeEarth(store:Store,scope:string,e:Earth,now=new Date()):boolean{
 try{
  const key=saveKey(scope),raw=encodeEarth({...e,at:now.toISOString()});if(raw.length>MAX_SAVE||!decodeEarth(raw))return false;
  const had=store.getItem(key);if(had&&decodeEarth(had))store.setItem(key+':previous',had);
  store.setItem(key,raw);return store.getItem(key)===raw;
 }catch{return false}
}

// ---- Checkpoints ----
/** The last few moments a quest was finished, so a player can go back to one. Kept beside the save, on this device. */
export const checkpointKey=(scope:string)=>saveKey(scope)+':checkpoints';
export const CHECKPOINTS=3;
export type Checkpoint={title:string;at:string;earth:Earth};
export function readCheckpoints(store:Pick<Storage,'getItem'>,scope:string):Checkpoint[]{
 try{const v=JSON.parse(store.getItem(checkpointKey(scope))??'[]');return Array.isArray(v)?v.slice(0,CHECKPOINTS).flatMap(q=>{const c=obj(q),e=decodeEarth(typeof c.data==='string'?c.data:null);return e&&typeof c.title==='string'?[{title:c.title.slice(0,64),at:e.at,earth:e}]:[]}):[]}catch{return[]}
}
export function keepCheckpoint(store:Store,scope:string,title:string,e:Earth,now=new Date()):boolean{
 try{const list=[{title,earth:{...e,at:now.toISOString()}},...readCheckpoints(store,scope)].slice(0,CHECKPOINTS);store.setItem(checkpointKey(scope),JSON.stringify(list.map(c=>({title:c.title,data:encodeEarth(c.earth)}))));return true}catch{return false}
}

const hex=(b:ArrayBuffer)=>[...new Uint8Array(b)].map(v=>v.toString(16).padStart(2,'0')).join('');
/** A backup file the player can keep or move. The digest catches damage in transit; it is not a signature. */
export async function exportEarth(e:Earth){const data=encodeEarth(e);return JSON.stringify({format:'lemuria.living-earth.backup.v1',sha256:hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data))),data})}
export async function importEarth(text:string):Promise<Earth>{
 if(text.length>MAX_SAVE*2)throw Error('That file is too large to be a Living Earth backup.');
 let v:Obj;try{v=obj(JSON.parse(text))}catch{throw Error('That file is not a Living Earth backup.')}
 if(v.format!=='lemuria.living-earth.backup.v1'||typeof v.data!=='string')throw Error('That file is not a Living Earth backup.');
 if(hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v.data)))!==v.sha256)throw Error('That backup is damaged. Nothing was changed.');
 const e=decodeEarth(v.data);if(!e)throw Error('That backup is from another version. Nothing was changed.');return e;
}
