// copied from playground-app@8fb286db641547494e6e96928a6d5aae61570b84 (src/lib/playground/game-save.ts, PR 130, not merged yet). Do not edit here: copy again when it changes.
// L63-01 game saves: the typed contract, the merge rule and the autosave engine, in one file with no imports so
// Lemuria Worlds can copy it unchanged. No scene, engine or UI code. Practice state only: never XP, never rewards.
// Server side: supabase/migrations/20261222020000_lemuria_game_saves.sql. Guide: docs/schemas/game-saves.v1.md.

export const SAVE_VERSION=1;
export const DESTINATIONS=['sanctuary','village','residences','black-mountain','future-earth','seven-worlds'] as const;
export type Destination=typeof DESTINATIONS[number];
export type Slot='auto'|'manual-1'|'manual-2'|'manual-3';
export const JOURNEY_FLAGS=['moved','camera','interacted','social','contribution','blackMountain','residence','village'] as const;
type Flags=Record<typeof JOURNEY_FLAGS[number],boolean>;
export type Journey=Flags&{gates:string[];districts:string[];worlds:string[]};
export type Progress={
 journey:Journey;
 /** Regenerative practice: 0 bare, 1 planted, 2 watered. */
 garden:{north:number;middle:number;south:number};
 /** Educational activities by id. */
 activities:Record<string,{round:number;attempts:number}>;
 /** Architectural discoveries: place id → rooms found. */
 places:Record<string,{entered:boolean;rooms:string[]}>;
 /** Orchard stewardship steps completed. */
 stewardship:number;
};
/** Metres in the destination's own space; heading in degrees, 0 = north (−z), clockwise; pitch up is positive. */
export type GameSave={version:1;destination:Destination;world:string|null;position:{x:number;y:number;z:number}|null;orientation:{heading:number;pitch:number}|null;progress:Progress};
export type SavedGame={slot:Slot;revision:number;save:GameSave|null;deviceId:string;savedAt:string};
export type SaveAnswer={status:'saved'|'conflict';replayed:boolean;current:SavedGame|null};
export type RoomGrant={room:string;alias:string;activeElsewhere:boolean};
export type Resume={accountId:string;displayName:string;member:boolean;character:unknown;saves:SavedGame[];missions:{accepted:number;verified:number};rooms:RoomGrant[]};

type Obj=Record<string,unknown>;
const obj=(v:unknown):v is Obj=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const ID=/^[a-z0-9][a-z0-9-]{0,63}$/;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const keys=(v:unknown,k:readonly string[]):v is Obj=>obj(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.prototype.hasOwnProperty.call(v,x));
const int=(v:unknown,lo:number,hi:number):v is number=>typeof v==='number'&&Number.isInteger(v)&&v>=lo&&v<=hi;
const range=(v:unknown,lo:number,hi:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi;
const ids=(v:unknown,max:number):v is string[]=>Array.isArray(v)&&v.length<=max&&v.every(x=>typeof x==='string'&&ID.test(x))&&new Set(v).size===v.length;
// eslint-disable-next-line no-control-regex
const room=(v:unknown):v is string=>typeof v==='string'&&Array.from(v).length<=64&&/\S/.test(v)&&!/[\u0000-\u001f\u007f-\u009f<>]/.test(v);
const rooms=(v:unknown):v is string[]=>Array.isArray(v)&&v.length<=32&&v.every(room)&&new Set(v).size===v.length;
const bytes=(v:unknown)=>new TextEncoder().encode(JSON.stringify(v)).length;

export function emptyProgress():Progress{
 return {journey:{moved:false,camera:false,interacted:false,social:false,contribution:false,blackMountain:false,residence:false,village:false,gates:[],districts:[],worlds:[]},garden:{north:0,middle:0,south:0},activities:{},places:{},stewardship:0};
}
export const newGame=(destination:Destination='sanctuary'):GameSave=>({version:1,destination,world:null,position:null,orientation:null,progress:emptyProgress()});

/** Same rules as the database. Null for anything malformed: a bad save is refused, never half-read. */
export function parseSave(v:unknown):GameSave|null{
 if(!keys(v,['version','destination','world','position','orientation','progress'])||v.version!==1)return null;
 if(!(DESTINATIONS as readonly unknown[]).includes(v.destination))return null;
 if(v.world!==null&&!(typeof v.world==='string'&&ID.test(v.world)))return null;
 if((v.position===null)!==(v.orientation===null))return null;
 if(v.position!==null){
  const p=v.position,o=v.orientation;
  if(!keys(p,['x','y','z'])||!keys(o,['heading','pitch']))return null;
  if(!range(p.x,-10000,10000)||!range(p.y,-1000,10000)||!range(p.z,-10000,10000)||!range(o.heading,0,360)||!range(o.pitch,-90,90))return null;
 }
 const p=v.progress;
 if(!keys(p,['journey','garden','activities','places','stewardship']))return null;
 const j=p.journey,g=p.garden,a=p.activities,pl=p.places;
 if(!keys(j,[...JOURNEY_FLAGS,'gates','districts','worlds'])||!JOURNEY_FLAGS.every(f=>typeof j[f]==='boolean')||!ids(j.gates,32)||!ids(j.districts,32)||!ids(j.worlds,32))return null;
 if(!keys(g,['north','middle','south'])||!int(g.north,0,2)||!int(g.middle,0,2)||!int(g.south,0,2)||!int(p.stewardship,0,100))return null;
 if(!obj(a)||!obj(pl)||Object.keys(a).length>64||Object.keys(pl).length>64)return null;
 for(const [id,s] of Object.entries(a))if(!ID.test(id)||!keys(s,['round','attempts'])||!int(s.round,0,50)||!int(s.attempts,0,1000000)||s.attempts<s.round)return null;
 for(const [id,s] of Object.entries(pl))if(!ID.test(id)||!keys(s,['entered','rooms'])||typeof s.entered!=='boolean'||!rooms(s.rooms))return null;
 // Postgres prints jsonb with spaces, so leave clear room below its 32 KiB limit.
 if(bytes(v)>24576)return null;
 return structuredClone(v) as unknown as GameSave;
}

const union=(a:readonly string[],b:readonly string[],max:number)=>[...new Set([...a,...b])].slice(0,max);
const pickKeys=<T>(a:Record<string,T>,b:Record<string,T>)=>union(Object.keys(a),Object.keys(b),64);
/** Progress only ever adds up, so two devices' progress can always be combined without losing either. */
export function mergeProgress(a:Progress,b:Progress):Progress{
 const journey={...a.journey};
 for(const f of JOURNEY_FLAGS)journey[f]=a.journey[f]||b.journey[f];
 for(const k of ['gates','districts','worlds'] as const)journey[k]=union(a.journey[k],b.journey[k],32);
 const activities:Progress['activities']={};
 for(const id of pickKeys(a.activities,b.activities)){
  const x=a.activities[id],y=b.activities[id];
  activities[id]={...(!y||(x&&(x.round>y.round||(x.round===y.round&&x.attempts>=y.attempts)))?x:y)};
 }
 const places:Progress['places']={};
 for(const id of pickKeys(a.places,b.places)){const x=a.places[id],y=b.places[id];places[id]={entered:Boolean(x?.entered||y?.entered),rooms:union(x?.rooms??[],y?.rooms??[],32)}}
 return {journey,activities,places,stewardship:Math.max(a.stewardship,b.stewardship),
  garden:{north:Math.max(a.garden.north,b.garden.north),middle:Math.max(a.garden.middle,b.garden.middle),south:Math.max(a.garden.south,b.garden.south)}};
}
/** The device being played keeps its own place in the world; progress is combined. */
export const mergeSave=(here:GameSave,other:GameSave):GameSave=>({...here,progress:mergeProgress(here.progress,other.progress)});

/** Reads the formats Lemuria Worlds already keeps on the device (campaign v1, place-progress v1, stewardship v1).
 * Unknown or malformed parts are dropped, so an existing device journey can become the first account save. */
export function progressFromDevice(raw:{campaign?:string|null;places?:string|null;stewardship?:string|null}):Progress{
 const out=emptyProgress();
 const read=(s:string|null|undefined):Obj=>{if(!s||s.length>32768)return {};try{const v:unknown=JSON.parse(s);return obj(v)?v:{}}catch{return {}}};
 const list=(v:unknown)=>Array.isArray(v)?union(v.filter((x):x is string=>typeof x==='string'&&ID.test(x)),[],32):[];
 const c=read(raw.campaign),j=obj(c.journey)?c.journey:{},g=obj(c.garden)?c.garden:{};
 for(const f of JOURNEY_FLAGS)out.journey[f]=j[f]===true;
 for(const k of ['gates','districts','worlds'] as const)out.journey[k]=list(j[k]);
 for(const k of ['north','middle','south'] as const){const v=g[k];if(int(v,0,2))out.garden[k]=v}
 for(const [id,s] of Object.entries(obj(c.activities)?c.activities:{}).slice(0,64))if(ID.test(id)&&obj(s)&&int(s.round,0,50)&&int(s.attempts,s.round,1000000))out.activities[id]={round:s.round,attempts:s.attempts};
 for(const [id,s] of Object.entries(read(raw.places)).slice(0,64))if(ID.test(id)&&obj(s)){const found=Array.isArray(s.rooms)?[...new Set(s.rooms.filter(room))].slice(0,32):[];out.places[id]={entered:s.entered===true||found.length>0,rooms:found}}
 const n=/^\d{1,3}$/.test(raw.stewardship??'')?Number(raw.stewardship):0;if(n<=100)out.stewardship=n;
 return out;
}

const SLOTS:readonly unknown[]=['auto','manual-1','manual-2','manual-3'];
export function parseSaved(v:unknown):SavedGame|null{
 if(!obj(v)||!SLOTS.includes(v.slot)||!int(v.revision,0,2147483647)||typeof v.deviceId!=='string'||!UUID.test(v.deviceId)||typeof v.savedAt!=='string'||!Number.isFinite(Date.parse(v.savedAt)))return null;
 const save=v.save===null?null:parseSave(v.save);if(v.save!==null&&!save)return null;
 return {slot:v.slot as Slot,revision:v.revision,save,deviceId:v.deviceId,savedAt:v.savedAt};
}
export function parseAnswer(v:unknown):SaveAnswer|null{
 if(!obj(v)||(v.status!=='saved'&&v.status!=='conflict')||typeof v.replayed!=='boolean')return null;
 const current=v.current===null?null:parseSaved(v.current);if(v.current!==null&&!current)return null;
 return {status:v.status,replayed:v.replayed,current};
}
export function parseRooms(v:unknown):RoomGrant[]|null{
 if(!Array.isArray(v)||v.length>64)return null;const out:RoomGrant[]=[];
 for(const r of v){if(!obj(r)||typeof r.room!=='string'||!/^[a-z0-9:-]{1,64}$/.test(r.room)||typeof r.alias!=='string'||!r.alias.trim()||r.alias.length>32||typeof r.activeElsewhere!=='boolean')return null;out.push({room:r.room,alias:r.alias,activeElsewhere:r.activeElsewhere})}
 return out;
}
/** `character` is passed through untouched; validate it with parsePortableCard (account-character.ts). */
export function parseResume(v:unknown,owner:string):Resume|null{
 if(!obj(v)||v.v!==1||v.accountId!==owner||typeof v.displayName!=='string'||typeof v.member!=='boolean'||!Array.isArray(v.saves)||v.saves.length>4||!obj(v.missions)||!int(v.missions.accepted,0,1e9)||!int(v.missions.verified,0,1e9))return null;
 const saves=v.saves.map(parseSaved),granted=parseRooms(v.rooms);if(!granted||saves.some(s=>!s))return null;
 return {accountId:owner,displayName:v.displayName,member:v.member,character:v.character??null,saves:saves as SavedGame[],missions:{accepted:v.missions.accepted,verified:v.missions.verified},rooms:granted};
}

// ---- Engine --------------------------------------------------------------------------------------------------
type RpcResult={data:unknown;error:{code?:string;message?:string}|null};
/** `(name,args)=>supabase.rpc(name,args)` fits as is. */
export type Rpc=(name:string,args:Record<string,unknown>)=>PromiseLike<RpcResult>;
type Store=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
export type SyncState='idle'|'unsaved'|'saving'|'saved'|'offline'|'signed-out'|'refused'|'cleared-elsewhere';
export type SyncStatus={state:SyncState;savedAt:string|null;/** Latest play is safe on this device. */onDevice:boolean;/** Another device's progress was combined into this one. */merged:boolean};
export type SyncOptions={
 owner:string;rpc:Rpc;storage:Store;deviceId:string;
 /** The account signed in right now; saving stops as soon as it is not `owner`. */
 currentUser:()=>Promise<string|null>;
 onStatus?:(s:SyncStatus)=>void;onMerged?:(s:GameSave)=>void;
 quietMs?:number;maxMs?:number;uuid?:()=>string;
};
type Write={id:string;expected:number;save:GameSave};
type Journal={draft:GameSave|null;write:Write|null;revision:number};
export const syncKey=(owner:string)=>'lemuria:game-sync:v1:'+owner;
function readJournal(store:Store,owner:string):Journal{
 const none:Journal={draft:null,write:null,revision:-1};
 try{
  const v:unknown=JSON.parse(store.getItem(syncKey(owner))??'null');if(!obj(v)||!int(v.revision,-1,2147483647))return none;
  const w=v.write,save=obj(w)?parseSave(w.save):null;
  return {revision:v.revision,draft:parseSave(v.draft),write:obj(w)&&save&&typeof w.id==='string'&&UUID.test(w.id)&&int(w.expected,-1,2147483647)?{id:w.id,expected:w.expected,save}:null};
 }catch{return none}
}
/** Stable, random and meaningless outside this browser: only tells a player "saved on another device". */
export function deviceId(store:Store,uuid=()=>crypto.randomUUID() as string):string{
 const key='lemuria:game-device:v1';
 try{const old=store.getItem(key);if(old&&UUID.test(old))return old;const id=uuid();store.setItem(key,id);return id}catch{return uuid()}
}
const same=(a:unknown,b:unknown):boolean=>{
 if(a===b)return true;if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 const x=a as Obj,y=b as Obj,k=Object.keys(x);return k.length===Object.keys(y).length&&k.every(i=>Object.prototype.hasOwnProperty.call(y,i)&&same(x[i],y[i]));
};

export function createGameSync(o:SyncOptions){
 const uuid=o.uuid??(()=>crypto.randomUUID() as string),quiet=o.quietMs??4000,longest=o.maxMs??30000;
 let journal=readJournal(o.storage,o.owner),closed=false,running:Promise<void>|null=null,timer:ReturnType<typeof setTimeout>|undefined,firstDirty=0,failures=0;
 // What the account is known to hold. A game that has not adopted a merge yet must not undo it with its next autosave.
 let known:Progress|null=null;
 let status:SyncStatus={state:'idle',savedAt:null,onDevice:true,merged:false};
 const say=(s:Partial<SyncStatus>)=>{status={...status,...s};o.onStatus?.(status)};
 const keep=()=>{
  try{if(!journal.draft&&!journal.write)o.storage.removeItem(syncKey(o.owner));else o.storage.setItem(syncKey(o.owner),JSON.stringify(journal));return true}
  catch{return false}
 };
 const args=(slot:Slot,w:Write)=>({p_owner:o.owner,p_slot:slot,p_write:w.id,p_expected:w.expected,p_save:w.save,p_device:o.deviceId});
 async function call(name:string,a:Record<string,unknown>):Promise<{answer:SaveAnswer}|{stop:'offline'|'signed-out'|'refused'}>{
  try{
   if(await o.currentUser()!==o.owner)return {stop:'signed-out'};
   const r=await o.rpc(name,a);
   if(r.error)return {stop:r.error.code==='42501'||/^PGRST30/.test(r.error.code??'')?'signed-out':r.error.code==='22023'?'refused':'offline'};
   const answer=parseAnswer(r.data);return answer?{answer}:{stop:'offline'};
  }catch{return {stop:'offline'}}
 }
 function plan(ms:number){clearTimeout(timer);if(!closed)timer=setTimeout(()=>void flush(),ms)}
 async function run(){
  // A handful of rounds covers "saved, then the player moved" and repeated conflicts; the rest waits for the next tick.
  for(let i=0;i<5&&(journal.write||journal.draft);i++){
   if(!journal.write){journal.write={id:uuid(),expected:journal.revision,save:journal.draft as GameSave};journal.draft=null;keep()}
   const w=journal.write;say({state:'saving'});
   const r=await call('lemuria_save_game_v1',args('auto',w));
   if('stop' in r){
    if(r.stop==='refused'){journal.write=null;keep()}
    say({state:r.stop});
    if(r.stop==='offline'){failures++;plan(Math.min(60000,2000*2**Math.min(failures,5)))}
    return;
   }
   failures=0;const {status:s,current}=r.answer;
   if(s==='saved'){journal.revision=current?.revision??-1;journal.write=null;known=current?.save?.progress??null;keep();say({state:journal.draft?'unsaved':'saved',savedAt:current?.savedAt??null});continue}
   const expected=current?.revision??-1;
   if(current&&!current.save&&journal.revision>=0){
    // The player started over on another device. Do not bring the old journey back.
    journal={draft:null,write:null,revision:expected};known=null;keep();say({state:'cleared-elsewhere'});return;
   }
   // Stale: combine with what the other device saved, then write on top of it under a new id.
   const mine=journal.draft??w.save,next=current?.save?mergeSave(mine,current.save):mine;
   journal={revision:expected,write:null,draft:next};keep();
   if(current?.save&&!same(next.progress,mine.progress)){say({merged:true});o.onMerged?.(structuredClone(next))}
  }
 }
 function flush():Promise<void>{
  clearTimeout(timer);firstDirty=0;
  running??=run().finally(()=>{running=null});
  return running;
 }
 async function replace(name:string,extra:Record<string,unknown>):Promise<{kind:'saved'|'conflict';current:SavedGame|null}|{kind:'offline'|'signed-out'|'refused'}>{
  await flush();if(journal.write||journal.draft)return {kind:'offline'};
  const r=await call(name,{p_owner:o.owner,p_slot:'auto',p_write:uuid(),p_expected:journal.revision,p_device:o.deviceId,...extra});
  if('stop' in r)return {kind:r.stop};
  const {status:kind,current}=r.answer;
  if(kind==='saved'){journal={draft:null,write:null,revision:current?.revision??-1};known=current?.save?.progress??null;keep();say({state:current?.save?'saved':'idle',savedAt:current?.save?current.savedAt:null,merged:false})}
  return {kind,current};
 }
 return {
  get status(){return status},
  /** After sign-in: finish any interrupted write, then return the account's journey. */
  async open():Promise<Resume|null>{
   await flush();
   try{
    if(await o.currentUser()!==o.owner){say({state:'signed-out'});return null}
    const r=await o.rpc('lemuria_resume_v1',{});const v=r.error?null:parseResume(r.data,o.owner);
    if(!v){say({state:r.error?.code==='42501'?'signed-out':'offline'});return null}
    const auto=v.saves.find(s=>s.slot==='auto');known=auto?.save?.progress??null;
    if(!journal.draft&&!journal.write){journal.revision=auto?.revision??-1;say({state:auto?.save?'saved':'idle',savedAt:auto?.save?auto.savedAt:null})}
    return v;
   }catch{say({state:'offline'});return null}
  },
  /** Autosave. Call as often as the game likes: written to the device at once, to the account when play settles. */
  update(save:GameSave):boolean{
   const v=closed?null:parseSave(save);if(!v)return false;
   journal.draft=known?{...v,progress:mergeProgress(v.progress,known)}:v;const onDevice=keep();
   if(status.state!=='saving')say({state:'unsaved',onDevice});else say({onDevice});
   const now=Date.now();if(!firstDirty)firstDirty=now;
   plan(Math.max(0,Math.min(quiet,firstDirty+longest-now)));return true;
  },
  flush,
  /** The Save button. Never overwrites a newer save in that slot: a conflict comes back for the player to decide.
   * Pass the revision the player was shown (-1 for an empty slot) and reuse `writeId` when retrying. */
  async saveTo(slot:Exclude<Slot,'auto'>,save:GameSave,expected:number,writeId=uuid()):Promise<{kind:'saved'|'conflict';current:SavedGame|null}|{kind:'offline'|'signed-out'|'refused';writeId:string}>{
   const v=parseSave(save);if(!v)return {kind:'refused',writeId};
   const r=await call('lemuria_save_game_v1',args(slot,{id:writeId,expected,save:v}));
   return 'stop' in r?{kind:r.stop,writeId}:{kind:r.answer.status,current:r.answer.current};
  },
  /** Start the journey over, or go back to a recovery point (rows of lemuria_game_save_history_v1). The only two ways
   * progress goes down, so both are explicit, wait for the account, and refuse when another device saved meanwhile. */
  startOver:()=>replace('lemuria_clear_game_v1',{}),
  restore:(revision:number)=>replace('lemuria_restore_game_v1',{p_revision:revision}),
  /** Before sign-out or leaving. Resolves true only when the account has everything; otherwise the device keeps it. */
  async close():Promise<boolean>{if(journal.draft||journal.write||running){await flush();if(journal.draft)await flush()}closed=true;clearTimeout(timer);return !journal.draft&&!journal.write},
  /** Stop without waiting, for example when the page is hidden. The device journal finishes it on the next open(). */
  stop(){closed=true;clearTimeout(timer)},
 };
}
