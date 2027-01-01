// A whole small world in one process, with a clock of its own: the stand-in for Playground, the room, a bad network, and players.
import {Room} from '../src/room';
import type {Store} from '../src/ports';
import {packMine,readFromRoom,readMoves,ROOM_PROTOCOL,type Body,type Face,type FromGame,type FromRoom,type Moved} from '../../app/src/multiplayer/shared/wire';
import type {Json} from '../../app/src/multiplayer/shared/contract';
import {StandIn} from '../../app/scripts/live/stand-in.mjs';
const breathe=()=>new Promise<void>(r=>setImmediate(r));
export const uid=(n:number)=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
/** The last thing written is kept even when the room is thrown away: that is what a restart is. */
export class Disk implements Store{map=new Map<string,string>();writes=0;load=async()=>new Map([...this.map].map(([k,v])=>[k,JSON.parse(v)]));write=(put:Record<string,unknown>,drop:string[])=>{this.writes++;for(const[k,v]of Object.entries(put))this.map.set(k,JSON.stringify(v));for(const k of drop)this.map.delete(k)};wipe=()=>{this.map.clear()}}
export class World{
 now=1_800_000_000_000;private jobs:{at:number;n:number;f:()=>void}[]=[];private n=0;room!:Room;disk=new Disk();play:StandIn;id='';players:Player[]=[];asked:string[]=[];down=false;/** More clocks to move along, for the game's own timers. */tick:(()=>void)|null=null;
 constructor(public net={delay:0,jitter:0,loss:0,play:30},people=8){this.play=new StandIn({people:Array.from({length:people},(_,i)=>({uid:uid(i+1),name:'Player '+(i+1)})),friends:[[uid(1),uid(2)]],now:()=>this.now})}
 later(ms:number,f:()=>void){this.jobs.push({at:this.now+ms,n:this.n++,f})}
 rest=(ms:number)=>new Promise<void>(r=>this.later(ms,r));
 async go(ms:number,each?:()=>void){const end=this.now+ms;while(this.now<end){this.now+=10;for(let k=0;;k++){const due=this.jobs.filter(j=>j.at<=this.now).sort((a,b)=>a.at-b.at||a.n-b.n);if(!due.length)break;this.jobs=this.jobs.filter(j=>j.at>this.now);for(const j of due)j.f();await breathe()}this.tick?.();await breathe();if(this.now%100===0){this.room?.beat();each?.();if(this.now%5000===0)for(const p of this.players)p.send({type:'ping',t:this.now});await breathe()}}}
 async open(cap=24){const t=this.play.signIn(uid(1)).token,e=this.play.act(t,'create',{title:'Test',kind:'invited'}) as {world:string;conn:string};this.play.worlds.get(e.world).cap=cap;this.play.act(t,'leave',{conn:e.conn});this.id=e.world;this.build()}
 get code(){return this.play.worlds.get(this.id).code as string}
 build(){this.room=new Room(this.id,{store:this.disk,now:()=>this.now,clock:()=>0,rest:this.rest,passport:async(token,action,data)=>{this.asked.push(action);await this.rest(this.net.play);if(this.down)throw Error('fetch failed');const r=this.play.act(token,action,data);await this.rest(this.net.play);return JSON.parse(JSON.stringify(r))}})}
 /** The machine stops in the middle of whatever it was doing. */
 restart(){for(const p of this.players)p.cut();this.build()}
 async player(n:number,where:Partial<Body>&{place?:string}={}):Promise<Player>{const p=new Player(this,n);this.players.push(p);Object.assign(p.body,where);p.place=where.place??'earth';delete (p.body as {place?:string}).place;await p.enter();return p}
 lag(){const{delay,jitter,loss}=this.net;return delay+Math.random()*jitter+(Math.random()<loss?200+delay:0)}
}
export class Player{
 token:string;conn='';me='';place='earth';stage=0;body:Body={x:0,y:0,z:0,yaw:0,turns:0,speed:0,act:'idle',ride:'feet',carry:false,move:0,since:0};
 heard:FromRoom[]=[];faces=new Map<number,Face>();at=new Map<string,Moved>();things=new Map<string,Json>();answers=new Map<number,{ok:boolean;data:Json}>();refused:string[]=[];closed='';down=0;up=0;frames=0;
 private line:{frame:(d:string|Uint8Array)=>void;gone:()=>void}|null=null;private n=0;private outAt=0;private inAt=0;private life=0;
 constructor(private w:World,public n_:number){this.token=w.play.signIn(uid(n_)).token}
 async enter(){const e=this.w.play.act(this.token,'enter',{code:this.w.code,takeover:true}) as {conn:string;id:string};this.conn=e.conn;this.me=e.id;this.dial();await this.w.go(400+6*(this.w.net.delay+this.w.net.jitter))}
 dial(over:Partial<Extract<FromGame,{type:'hello'}>>={}){
  const life=++this.life,w=this.w;this.faces.clear();this.closed='';this.inAt=this.outAt=0;
  this.line=w.room.join({send:d=>{const c=typeof d==='string'?d:d.slice();this.down+=c.length;this.frames++;this.inAt=Math.max(this.inAt,w.now+w.lag());w.later(this.inAt-w.now,()=>{if(life===this.life)this.take(c)})},close:()=>{}},'here');
  this.send({type:'hello',v:ROOM_PROTOCOL,world:w.id,conn:this.conn,token:this.token,place:this.place,x:this.body.x,y:this.body.y,z:this.body.z,yaw:this.body.yaw,look:'default',body:null,reach:'friends',...over});
 }
 raw(d:string|Uint8Array){const w=this.w,line=this.line;this.up+=d.length;this.outAt=Math.max(this.outAt,w.now+w.lag());w.later(this.outAt-w.now,()=>line?.frame(d))}
 send(m:FromGame){this.raw(JSON.stringify(m))}
 /** The line breaks without a word; the room hears of it a moment later. */
 cut(){this.life++;const l=this.line;this.line=null;if(l)this.w.later(50,()=>l.gone())}
 move(p:Partial<Body>){Object.assign(this.body,p);this.raw(packMine(this.body,this.w.now,this.stage))}
 go(place:string,x:number,z:number){this.stage=(this.stage+1)&255;this.place=place;Object.assign(this.body,{x,z});this.send({type:'place',stage:this.stage,place,x,y:0,z,yaw:0,travel:true})}
 wish(thing:string,wish:Json,id='w-'+this.n_+'-'+String(++this.n).padStart(6,'0')){this.send({type:'wish',id,thing,wish});return id}
 ask(action:Extract<FromGame,{type:'ask'}>['action'],data:{[k:string]:Json}){const n=++this.n;this.send({type:'ask',n,action,data});return n}
 private take(d:string|Uint8Array){
  if(typeof d!=='string'){const r=readMoves(d,this.w.now);if(!r)throw Error('unreadable beat');for(const m of r.list){const f=this.faces.get(m.i);if(!f)throw Error('a position without a face');this.at.set(f.id,m)}return}
  const m=readFromRoom(d);if(!m)throw Error('unreadable: '+d.slice(0,200));this.heard.push(m);
  if(m.type==='welcome'){this.stage=m.stage;this.things.clear()}if(m.type==='faces'){for(const f of m.list){this.faces.set(f.i,f);this.at.set(f.id,{...this.body,...this.at.get(f.id),x:f.x,y:f.y,z:f.z,i:f.i,t:f.at})}for(const i of m.gone){const f=this.faces.get(i);if(f)this.at.delete(f.id);this.faces.delete(i)}}
  if(m.type==='thing')this.things.set(m.id,m.state);if(m.type==='forget')for(const id of m.ids)this.things.delete(id);if(m.type==='answer')this.answers.set(m.n,m);if(m.type==='refused')this.refused.push(m.reason);if(m.type==='closed')this.closed=m.why;if(m.type==='pull'){this.stage=m.stage;this.place=m.place;Object.assign(this.body,{x:m.x,y:m.y,z:m.z})}
 }
 sees(o:Player){return[...this.faces.values()].some(f=>f.id===o.me)}
 thing<T>(id:string){return this.things.get(id) as T|undefined}
 /** Everything ever said to this player, as text: to look for a name that must not be in it. */
 get all(){return JSON.stringify(this.heard)}
}
