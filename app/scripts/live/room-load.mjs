// How a room stands up to people: programs that walk, stop, wave, dance and light lamps, each on the game's own connection
// (live-client.ts). Measured: bytes each way for each of them, how old the others look, the room's working time, and memory.
//   node scripts/live/room-load.mjs 50 60        fifty in one room for sixty seconds (default 2, 24 and 50 after each other)
//   node scripts/live/room-load.mjs squares 100  a hundred who go to the public square by themselves
// They are programs, not people, and one computer runs all of them and the server: this finds the shape, not a limit of Cloudflare.
import {execFileSync} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {connection,out} from './stage.mjs';
import {startRoom} from './play-together.mjs';
import {standInServer} from './stand-in-server.mjs';
const squares=process.argv[2]==='squares',sizes=squares?[Number(process.argv[3]??100)]:process.argv[2]?.split(',').map(Number)??[2,24,50],seconds=Number(process.argv[squares?4:3]??30),most=sizes.reduce((a,b)=>a+b,0);
const PORT=8799,wait=ms=>new Promise(r=>setTimeout(r,ms)),pick=(a,q)=>a.length?Math.round(a.sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*q))]*10)/10:null;
const s=standInServer({more:most}),play=s.play,{LiveClient,moveNumber}=await connection(),pport=await s.listen(0),room=await startRoom({port:PORT,playground:'http://localhost:'+pport,measure:true});
const memory=()=>{try{return Math.max(...execFileSync('ps',['-eo','rss,comm'],{encoding:'utf8'}).split('\n').filter(l=>/workerd/.test(l)).map(l=>parseInt(l)))/1024|0}catch{return null}};
const rows=[];let next=0,failed=false;const before=memory();
async function crowd(n){
 const people=s.people.slice(next,next+=n),codes=new Map(),all=[];let world=null,code=null;
 if(!squares){const host=play.signIn(people[0].uid).token,w=play.act(host,'create',{title:'Load '+n,kind:'invited'});play.worlds.get(w.world).cap=50;code=w.shared.code;play.act(host,'leave',{conn:w.conn});world=w.world}
 for(const[i,p]of people.entries()){
  const session=play.signIn(p.uid),c=new LiveClient(async(a,d)=>play.act(session.token,a,d)),q={c,up:0,down:0,ages:[],lost:0,most:0};
  c.door={url:'ws://localhost:'+PORT,token:async()=>session.token,open:u=>{const w=new WebSocket(u,{headers:{origin:'http://localhost:4181'}}),send=w.send.bind(w);w.send=d=>{q.up+=d.length;send(d)};w.addEventListener('message',e=>{q.down+=typeof e.data==='string'?e.data.length:e.data.byteLength??e.data.size});return w}};
  const t0=Date.now()-Math.random()*60_000,w=.35+Math.random()*.5,R=2+Math.random()*8,hx=(Math.random()-.5)*60,hz=62+(Math.random()-.5)*40;let round=-1;
  c.source=()=>{const t=(Date.now()-t0)/1000,k=Math.floor(t/12),walks=t%12<9,a=(walks?t%12+k*9:k*9+9)*w,o={place:'sanctuary',x:hx+R*Math.cos(a),y:0,z:hz+R*Math.sin(a),yaw:Math.atan2(-Math.sin(a),Math.cos(a)),speed:walks?R*w:0,act:walks?(R*w>3.1?'run':'walk'):'idle'};if(!walks&&i%3===0){if(round!==k)round=k;return{...o,move:moveNumber(['wave','dance1','nod'][k%3]),since:c.roomNow()-(t%12-9)*1000}}return o};
  if(squares){const to=play.square(session.token);await c.enter({world:to.world});codes.set(to.square,(codes.get(to.square)??0)+1)}else await c.enter({code});all.push(q);
 }
 for(let i=0;i<200&&all.some(q=>q.c.snap.way!=='room');i++)await wait(50);if(all.some(q=>q.c.snap.way!=='room')){failed=true;console.log('not all came in: '+all.filter(q=>q.c.snap.way!=='room').length)}
 return{n,all,codes,world};
}
async function measure({n,all,codes,world}){
 await wait(1500);for(const q of all){q.up=q.down=0}const from=Date.now(),asked=play.asked,stat=w=>fetch('http://127.0.0.1:'+PORT+'/rooms/'+w).then(r=>r.json()),worlds=[...new Set(all.map(q=>q.c.snap.world))],a=await Promise.all(worlds.map(stat));
 const eye=setInterval(()=>{for(const q of all){const c=q.c;if(c.snap.way!=='room')q.lost++;q.most=Math.max(q.most,c.snap.peers.length);if(Math.random()<.2)for(const m of c.moving.values())if(m.speed>.2)q.ages.push(c.roomNow()-m.t)}},250);
 await wait(seconds*1000);clearInterval(eye);const took=(Date.now()-from)/1000,b=await Promise.all(worlds.map(stat)),kb=k=>all.map(q=>q[k]/1024/took),d=k=>b.reduce((t,x,i)=>t+x[k]-a[i][k],0),ages=all.flatMap(q=>q.ages);
 const row={people:n,rooms:worlds.length,...(codes.size?{inSquares:Object.fromEntries([...codes].sort())}:{}),seconds:Math.round(took),sees:pick(all.map(q=>q.most),.5),downKB:{median:pick(kb('down'),.5),most:pick(kb('down'),1)},upKB:{median:pick(kb('up'),.5),most:pick(kb('up'),1)},ageMs:{median:pick(ages,.5),p95:pick(ages,.95)},roomWorkMsPerBeat:+(d('beatMs')/Math.max(1,d('beats'))).toFixed(3),worstBeatMs:Math.max(...b.map(x=>x.worstMs)),askedPlaygroundPerSecond:+((play.asked-asked)/took).toFixed(1),memoryMB:memory(),memoryBeforeMB:before,dropped:d('dropped'),timesWithoutRoom:all.reduce((t,q)=>t+q.lost,0)};
 rows.push(row);console.log(JSON.stringify(row));if(row.downKB.most>15||row.upKB.most>2||row.timesWithoutRoom||row.dropped)failed=true;await Promise.all(all.map(q=>q.c.leave()));
}
try{const crowds=[];for(const n of sizes)if(process.argv.includes('--at-once'))crowds.push(await crowd(n));else await measure(await crowd(n));await Promise.all(crowds.map(measure))}finally{await room.stop();await s.close()}
mkdirSync(out,{recursive:true});writeFileSync(join(out,'room-load.json'),JSON.stringify({at:new Date().toISOString(),simulated:true,rows},null,1));process.exit(failed?1:0);
