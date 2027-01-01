// The thin layer on Cloudflare's own engine, on this computer: who gets in at the door, who does not, ten thousand broken messages,
// and what is still there after the whole server was stopped. The rules inside the room are tested without it (npm test).
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {startRoom} from '../../app/scripts/live/play-together.mjs';
import {PLAYERS,standInServer} from '../../app/scripts/live/stand-in-server.mjs';
const port=8797,base='127.0.0.1:'+port,store=mkdtempSync(join(tmpdir(),'lemuria-room-')),s=standInServer(),sleep=ms=>new Promise(r=>setTimeout(r,ms)),play=s.play;let room,failed=false;
const step=async(name,f)=>{try{await f();console.log('ok   '+name)}catch(e){failed=true;console.log('FAIL '+name+'\n     '+String(e.message).slice(0,600))}};
const line=(world,origin='http://localhost:4181')=>new Promise(ok=>{const w=new WebSocket('ws://'+base+'/rooms/'+world,origin?{headers:{origin}}:{}),q={w,heard:[],open:false,why:''};w.binaryType='arraybuffer';w.onopen=()=>{q.open=true;ok(q)};w.onmessage=e=>{if(typeof e.data==='string')q.heard.push(JSON.parse(e.data))};w.onclose=e=>{q.open=false;q.why=e.reason;ok(q)};w.onerror=()=>{/* some versions of Node say no more than this when they are turned away */if(!q.open)ok(q)}});
const hello=(q,world,conn,token,more={})=>q.w.send(JSON.stringify({type:'hello',v:1,world,conn,token,place:'earth',x:62,y:0,z:-113,yaw:0,look:'default',body:null,reach:'friends',...more}));
const heard=async(q,type,ms=8000)=>{for(let t=0;t<ms;t+=50){const m=q.heard.find(m=>m.type===type);if(m)return m;if(!q.open&&type!=='closed')throw Error('closed instead of '+type+': '+JSON.stringify(q.heard.at(-1)??q.why));await sleep(50)}throw Error('no '+type+', heard '+JSON.stringify(q.heard).slice(0,300))};
const enter=(n,o)=>{const token=play.signIn(PLAYERS[n].uid).token;return{token,...play.act(token,'enter',o)}};
try{
 const pport=await s.listen(0),start=()=>startRoom({port,playground:'http://localhost:'+pport,store,measure:true});room=await start();
 const host=play.signIn(PLAYERS[0].uid).token,w=play.act(host,'create',{title:'Check',kind:'invited'}),world=w.world,code=w.shared.code;play.act(host,'leave',{conn:w.conn});
 await step('only the game opens a line, and only to a world',async()=>{assert.equal((await fetch('http://'+base+'/')).status,404);assert.equal((await fetch('http://'+base+'/rooms/../etc')).status,404);for(const o of['https://evil.example','http://localhost.evil.example','http://localhost:4181.evil.example',null])assert.equal((await line(world,o)).open,false,String(o))});
 const a=enter(0,{code}),b=enter(1,{code});
 await step('an outsider with the right address, a false token and somebody else’s connection get nothing',async()=>{
  const c=enter(2,{code});play.act(c.token,'leave',{conn:c.conn});for(const[conn,token]of[['11111111-1111-4111-8111-111111111111',a.token],[a.conn,'false'],[a.conn,b.token],[c.conn,c.token]]){const q=await line(world);hello(q,world,conn,token);const m=await heard(q,'closed');assert.equal(q.heard.some(x=>x.type==='welcome'||x.type==='faces'||x.type==='thing'),false);assert.ok(m.why)}});
 const A=await line(world),B=await line(world);
 await step('two come in and see each other',async()=>{hello(A,world,a.conn,a.token);await heard(A,'welcome');hello(B,world,b.conn,b.token);await heard(B,'welcome');for(let i=0;i<100&&!A.heard.some(m=>m.type==='faces'&&m.list.length);i++)await sleep(50);assert.ok(A.heard.some(m=>m.type==='faces'&&m.list.length))});
 await step('a lamp is lit, for both',async()=>{A.w.send(JSON.stringify({type:'wish',id:'wish-0001',thing:'lamp:gate',wish:{do:'light'}}));for(let i=0;i<100&&!B.heard.some(m=>m.type==='thing'&&m.id==='lamp:gate'&&m.state.lit);i++)await sleep(50);assert.ok(B.heard.some(m=>m.type==='thing'&&m.id==='lamp:gate'&&m.state.lit),JSON.stringify(A.heard.filter(m=>m.type==='refused')))});
 await step('ten thousand broken messages: the sender is shown the door, the others play on',async()=>{let sent=0;while(sent<10_000){const q=await line(world);if(!q.open){await sleep(50);sent+=10;continue}for(let i=0;i<400&&q.open;i++,sent++){const k=i%5;q.w.send(k===0?'{':k===1?JSON.stringify({type:'hello',v:1,world}):k===2?new Uint8Array(i%60).map(()=>Math.random()*256):k===3?'x'.repeat(40_000):JSON.stringify({type:['ask','wish','point'][i%3],n:i,action:'__proto__',data:{}}))}q.w.close()}
  A.heard.length=0;A.w.send(JSON.stringify({type:'ping',t:5}));await heard(A,'pong');assert.ok(B.open);const r=await fetch('http://'+base+'/rooms/'+world).then(r=>r.json());console.log('     '+JSON.stringify(r))});
 await step('the whole server stops and starts again: the lamp is still lit',async()=>{await room.stop();room=await start();const C=await line(world);hello(C,world,a.conn,a.token);await heard(C,'welcome');for(let i=0;i<100&&!C.heard.some(m=>m.type==='thing'&&m.id==='lamp:gate');i++)await sleep(50);assert.deepEqual(C.heard.find(m=>m.type==='thing'&&m.id==='lamp:gate')?.state,{lit:true});C.w.close()});
 for(const q of[A,B])q.w.close();
}catch(e){failed=true;console.error(e)}finally{await room?.stop();await s.close();rmSync(store,{recursive:true,force:true})}
process.exit(failed?1:0);
