// The thin layer round the room on Cloudflare: lines, clock, storage and the way to Playground. Every rule is in room.ts.
import {DurableObject} from 'cloudflare:workers';
import {ASLEEP_DAYS,BEAT_MS,Room} from './room';
import type {Passport,Store} from './ports';
import {home,Porch} from './porch';
export type Env={ROOMS:DurableObjectNamespace<WorldRoom>;PLAYGROUND_URL:string;PLAYGROUND_KEY:string;ORIGINS:string;MEASURE?:string};
const porch=new Porch();
const WORLD=/^\/rooms\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/;
/** "http://localhost:*" allows every port there; anything else is meant exactly. */
export const allowed=(origin:string|null,list:string)=>Boolean(origin)&&list.split(/[\s,]+/).some(o=>o.endsWith(':*')?origin!.startsWith(o.slice(0,-1))&&/^\d+$/.test(origin!.slice(o.length-1)):o===origin);
export default{
 async fetch(q:Request,env:Env):Promise<Response>{
  const path=new URL(q.url).pathname,m=WORLD.exec(path);if(path==='/health')return new Response('ok');
  if(!m)return new Response('Not here',{status:404});
  if(env.MEASURE!=='local'||q.headers.get('upgrade')){if(q.headers.get('upgrade')?.toLowerCase()!=='websocket')return new Response('A line is opened by the game',{status:426});if(!allowed(q.headers.get('origin'),env.ORIGINS))return new Response('Not from here',{status:403});
   if(!porch.may(q.headers.get('cf-connecting-ip')??'',m[1],Date.now()))return new Response('One moment',{status:429})}
  return env.ROOMS.get(env.ROOMS.idFromName(m[1])).fetch(q);
 }} satisfies ExportedHandler<Env>;
export class WorldRoom extends DurableObject<Env>{
 private room:Room|null=null;private timer:ReturnType<typeof setInterval>|null=null;
 private made(world:string):Room{
  const s=this.ctx.storage,env=this.env;
  const store:Store={load:async()=>new Map(await s.list()),write:(put,drop)=>{const all=Object.entries(put);s.transactionSync(()=>{for(const[k,v]of all)s.kv.put(k,v);for(const k of drop)s.kv.delete(k)})},wipe:()=>{this.ctx.waitUntil(s.deleteAll())}};
  const passport:Passport=async(token,action,data)=>{
   const r=await fetch(env.PLAYGROUND_URL.replace(/\/$/,'')+'/rest/v1/rpc/lemuria_live_v1',{method:'POST',headers:{'content-type':'application/json',apikey:env.PLAYGROUND_KEY,authorization:'Bearer '+token},body:JSON.stringify({p_action:action,p_data:data}),signal:AbortSignal.timeout(8000)});
   const v=await r.json().catch(()=>null) as {message?:string}|null;if(!r.ok)throw Error(r.status===401?'JWT expired':v?.message??'No answer');return v};
  return new Room(world,{store,passport,now:()=>Date.now()});
 }
 async fetch(q:Request):Promise<Response>{
  const world=WORLD.exec(new URL(q.url).pathname)![1];const room=this.room??=this.made(world);
  if(!q.headers.get('upgrade'))return Response.json(room.stats);
  const[mine,theirs]=Object.values(new WebSocketPair());theirs.accept();theirs.binaryType='arraybuffer';
  const seat=room.join({send:d=>theirs.send(d),close:(c,why)=>theirs.close(c,why)},home(q.headers.get('cf-connecting-ip')??''));
  theirs.addEventListener('message',e=>seat.frame(typeof e.data==='string'?e.data:new Uint8Array(e.data as ArrayBuffer)));
  const gone=()=>{seat.gone();try{theirs.close()}catch{/* closed already */}};theirs.addEventListener('close',gone);theirs.addEventListener('error',gone);
  // The beat holds the room awake only while somebody is in it or about to return.
  this.timer??=setInterval(()=>{room.beat();if(room.asleep){clearInterval(this.timer!);this.timer=null;if(room.used)void this.ctx.storage.setAlarm(Date.now()+ASLEEP_DAYS*86_400_000)}},BEAT_MS);
  return new Response(null,{status:101,webSocket:mine});
 }
 /** Nobody came for half a year: this world is forgotten. */
 async alarm(){if(this.room&&!this.room.asleep)return;await this.ctx.storage.deleteAll();this.room=null}
}
