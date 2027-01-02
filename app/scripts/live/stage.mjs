// For the checks: the game, the room server and the stand-in for sign-in on this computer, browsers for the players, and as many
// simulated walkers as wanted. A walker is the game's own connection (live-client.ts) without a picture, so it speaks exactly as a
// player does. Walkers are programs, and every report says so.
import {build as bundle} from 'esbuild';
import {createRequire} from 'node:module';
import {existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {build,gameFor,PORTS,startRoom} from './play-together.mjs';
import {PLAYERS,standInServer} from './stand-in-server.mjs';
export const app=fileURLToPath(new URL('../..',import.meta.url)),out=join(app,'test-results/live');
/** The game's own connection, made readable for Node. */
export async function connection(){
 const dir=mkdtempSync(join(tmpdir(),'lemuria-walkers-')),file=join(dir,'client.mjs');
 await bundle({stdin:{contents:"export {LiveClient} from './live-client';export * from './protocol';export {moveNumber} from '../shared/moves';",resolveDir:join(app,'src/multiplayer/live'),loader:'ts'},bundle:true,format:'esm',platform:'node',outfile:file,logLevel:'error'});
 const m=await import(pathToFileURL(file).href);rmSync(dir,{recursive:true,force:true});return m;
}
const WEAR=JSON.parse(readFileSync(join(app,'src/avatar-pack/data/people.v1.json'),'utf8')).people,CLOTH=['#41867c','#a8553b','#4a5a9c','#8a6d2f','#6c4a7a','#3f6f43',null];
/** People who walk about in a place, each in a way of their own; they stop, wave, dance and sit. */
export async function walkers({play,people,code,n,room=PORTS.room,place='sanctuary',/** A list of places, one for each: change it, and they go there. */places=null,at={x:0,z:60},spread=9,life=true,height=()=>0,offset=4,still=false}){
 const{LiveClient,moveNumber}=await connection(),all=[];
 for(let i=0;i<n;i++){const who=people[offset+i],session=play.signIn(who.uid),c=new LiveClient(async(a,d)=>play.act(session.token,a,d));c.door={url:'ws://localhost:'+room,token:async()=>session.token,open:u=>new WebSocket(u,{headers:{origin:'http://localhost:4181'}})};
  const r=s=>{const v=Math.sin((i+1)*127.1+s*311.7)*43758.5453;return v-Math.floor(v)},home={x:at.x+(r(1)-.5)*2*spread,z:at.z+(r(2)-.5)*2*spread},R=1.5+r(3)*3,w=.35+r(4)*.35,t0=Date.now()-r(5)*60000;
  const wear=WEAR[i%WEAR.length];c.look=wear.sex;c.dress={id:wear.id,height:wear.height,build:0,skin:null,hair:null,top:CLOTH[i%7],bottom:CLOTH[(i*3+2)%7]};let said=-1;
  c.source=()=>{const t=(Date.now()-t0)/1000,round=Math.floor(t/14),walks=!still&&t%14<9,a=(walks?Math.floor(t/14)*9+t%14:round*9+9)*w,x=home.x+R*Math.cos(a),z=home.z+R*Math.sin(a),p={place:places?.[i]??place,x,y:height(x,z),z,yaw:Math.atan2(-Math.sin(a),Math.cos(a)),speed:walks?R*w:0,act:walks?(R*w>3.1?'run':'walk'):'idle'};
   if(!walks&&life){const k=(round+i)%5,names=['wave','dance1','sit-ground-idle','act-happy_idle','nod'];if(said!==round)said=round;return{...p,move:moveNumber(names[k]),since:c.roomNow()-(t%14-9)*1000,act:k===1?'dance':k===2?'sit':'idle'}}return p};
  c.who=who;all.push(c);await c.enter({code});
 }
 return{all,stop:async()=>{await Promise.all(all.map(c=>c.leave()))}};
}
/** `people`: how many made-up accounts beyond the four players. */
export async function stage({more=0,measure=true,title='An evening',ports=PORTS,store=null,fresh=false}={}){
 await build(fresh);mkdirSync(out,{recursive:true});const s=standInServer({more});await s.listen(ports.playground);let room=await startRoom({port:ports.room,measure,store});const games=[];
 for(const[i,p]of PLAYERS.entries()){const g=gameFor(()=>s.session(p));await new Promise((ok,no)=>{g.once('error',no);g.listen(ports.game+i,'127.0.0.1',ok)});games.push(g)}
 const host=s.play.signIn(PLAYERS[0].uid).token,w=s.play.act(host,'create',{title,kind:'invited'});s.play.act(host,'leave',{conn:w.conn});const browsers=[],errors=[];
 const engines=createRequire(import.meta.url)('playwright'),path=process.env.CHROMIUM||(existsSync('/opt/pw-browsers/chromium')?'/opt/pw-browsers/chromium':undefined);
 return{play:s.play,people:s.people,world:w.world,code:w.shared.code,host,errors,room,server:s,
  /** The room server again, after room.stop(). */
  async again(){room=await startRoom({port:ports.room,measure,store});return room},
  stats:()=>fetch('http://127.0.0.1:'+ports.room+'/rooms/'+w.world).then(r=>r.json()),
  /** A browser of player 1 to 4. */
  async open(n,{path:at='/sanctuary',viewport={width:760,height:440},phone=false,video=false,scale=1,shared=null,/** 'webkit' is the engine of Safari. It has no pretended microphone. */engine='chromium'}={}){
   const b=await(engine==='webkit'?engines.webkit.launch():engines.chromium.launch({executablePath:path,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required']}));browsers.push(b);
   const c=await b.newContext({viewport,hasTouch:phone,isMobile:phone,deviceScaleFactor:scale,...(engine==='webkit'?{}:{permissions:['microphone']}),...(video?{recordVideo:{dir:out,size:viewport}}:{})}),p=await c.newPage();if(shared)await p.addInitScript(v=>{if(!sessionStorage.getItem('set')){localStorage.setItem('lemuria-shared-v1',v);sessionStorage.setItem('set','1')}},JSON.stringify(shared));p.setDefaultTimeout(60000);
   p.on('pageerror',e=>errors.push('player '+n+': '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/favicon|WebGL|GPU stall|Failed to load resource/i.test(m.text()))errors.push('player '+n+' console: '+m.text().slice(0,300))});
   await p.goto('http://localhost:'+(ports.game+n-1)+at);return p},
  async close(){for(const b of browsers)await b.close().catch(()=>{});for(const g of games){g.closeAllConnections?.();g.close()}await room.stop();await s.close()}};
}
/** Into the prepared world, straight through the game's own session. */
export const join_=(p,code,near=null)=>p.evaluate(async([w,n])=>{for(let i=0;i<200&&!window.__live?.home;i++)await new Promise(r=>setTimeout(r,50));await window.__live.join({code:w},n)},[code,near]);
