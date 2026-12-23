// How movement and chat hold up on worse networks than this machine's own. Two real accounts use the game's own
// connection and smoothing code (no browser, no graphics) against the disposable local backend; every request and answer
// is delayed, varied and sometimes lost. One walks a circle; the other draws them 60 times a second.
//   ANON_KEY=… SERVICE_ROLE_KEY=… node scripts/live/network-check.mjs     (stack.mjs running)
// Simulated conditions on one machine. They show how the code behaves, not how a home connection will.
import {writeFileSync,mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';import {account,app,out} from './harness.mjs';
const dir=mkdtempSync(join(tmpdir(),'live-net-'));await build({entryPoints:[join(app,'src/multiplayer/live/live-client.ts')],bundle:true,format:'esm',platform:'node',outfile:join(dir,'c.mjs'),logLevel:'error'});
const {LiveClient}=await import(pathToFileURL(join(dir,'c.mjs')).href);rmSync(dir,{recursive:true});
const wait=ms=>new Promise(r=>setTimeout(r,ms)),q=(a,p)=>a.length?a.sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*p))]:null,SECONDS=20,R=8,V=3;
// `one` is the delay each way in ms, `vary` its spread, `lost` the share of trips that need sending again,
// which costs a round trip and a quarter of a second, as it does over TCP. Whole drops are in journey-check.mjs.
const NETS=[{name:'this machine',one:0,vary:0,lost:0},{name:'good home',one:20,vary:5,lost:0},{name:'across a continent',one:75,vary:20,lost:.01},{name:'busy mobile',one:130,vary:70,lost:.03},{name:'poor',one:250,vary:120,lost:.05}];
async function run(net){
 const [A,B]=await Promise.all([account('neta'),account('netb')]);
 const ask=a=>async(action,data)=>{const d=()=>wait(net.one+(Math.random()*2-1)*net.vary);const slip=()=>Math.random()<net.lost?wait(250+2*net.one):null;await d();await slip();const r=await a.rpc(action,data);await d();await slip();return r};
 const t0=Date.now(),truth=t=>{const k=(t-t0)/1000*V/R;return{x:14+Math.cos(k)*R,z:-21+Math.sin(k)*R,yaw:-k}},walk=()=>({place:'earth',...truth(Date.now()),y:0,speed:V,act:'walk'});
 const a=new LiveClient(ask(A)),b=new LiveClient(ask(B));a.source=walk;b.source=()=>({place:'earth',x:14,y:0,z:-19,yaw:0,speed:0,act:'idle'});
 let pulled=0,drops=0,was='';a.onPulled=()=>pulled++;b.subscribe(()=>{if(b.snap.phase==='reconnecting'&&was!=='reconnecting')drops++;was=b.snap.phase});
 await a.create({title:'Network',kind:'invited',guided:false});await b.enter({code:a.snap.shared.code});for(let n=0;n<100&&!b.snap.peers.length;n++)await wait(100);await wait(1500);
 const lag=[],off=[],trips=[],chat=[];let still=0,frames=0,fastest=0,last=null,gone=0,next=Date.now()+1000,sent=new Map(),said=0;const end=Date.now()+SECONDS*1000;
 while(Date.now()<end){const now=Date.now(),id=b.snap.peers[0]?.id,at=id&&b.tracks.get(id)?.at(now);frames++;
  if(!at)gone++;else{// Behind by how long: the moment on the true path nearest to what is drawn; and how far from that path.
   let best=0,least=1e9;for(let d=0;d<2500;d+=10){const w=truth(now-d),e=Math.hypot(w.x-at.x,w.z-at.z);if(e<least){least=e;best=d}}lag.push(best);off.push(least);
   if(last){const dt=(now-last.now)/1000;if(dt>0){const v=Math.hypot(at.x-last.x,at.z-last.z)/dt;if(dt>.008)fastest=Math.max(fastest,v);if(v<.3)still++}}last={...at,now}}
  if(b.snap.roundTrip!==null)trips.push(b.snap.roundTrip);
  if(now>next&&said<8){next=now+2000;const text='n'+said++;sent.set(text,now);void a.say(text,'world').catch(()=>{})}
  for(const c of b.snap.chat)if(sent.has(c.text)){chat.push(now-sent.get(c.text));sent.delete(c.text)}
  await wait(16)}
 const id=b.snap.peers.length;await a.leave();await b.leave();
 return{network:net.name,delayEachWayMs:net.one+' ± '+net.vary,sentAgain:net.lost*100+'%',updateMs:{p50:q(trips,.5),p95:q(trips,.95)},drawnBehindMs:{p50:q(lag,.5),p95:q(lag,.95)},offThePathM:{p95:+q(off,.95).toFixed(2),most:+Math.max(...off).toFixed(2)},fastestDrawn:+fastest.toFixed(1),standingStill:+(still/frames*100).toFixed(1)+'%',notDrawn:gone,reconnectingShown:drops,pulledBack:pulled,chatMs:{p50:q(chat,.5),most:q(chat,1),arrived:chat.length+' of '+said},stillTogether:id===1};
}
const rows=await Promise.all(NETS.map(run));for(const r of rows)console.log(JSON.stringify(r));
// Nobody vanishes, blinks across or is pulled back while honestly walking at 3 m/s, and the message always comes, on every network here.
const bad=rows.filter(r=>r.notDrawn||!r.stillTogether||r.fastestDrawn>16||r.pulledBack||r.chatMs.arrived!=='8 of 8');
writeFileSync(join(out,'network.json'),JSON.stringify({at:new Date().toISOString(),simulated:true,rows},null,1));console.log(bad.length?'FAIL '+bad.map(r=>r.network).join(', '):'ok   every network');process.exit(bad.length?1:0);
