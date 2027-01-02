// npm run play:together: the game, the room server and a stand-in for sign-in, all on this computer, for up to four windows.
// Needs only Node: no Docker, no account, no internet after the first install. Nothing here is part of the built site.
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {createReadStream,existsSync,readdirSync,readFileSync,statSync} from 'node:fs';
import {extname,join,normalize,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {PLAYERS,PUBLIC_KEY,standInServer} from './stand-in-server.mjs';
const app=fileURLToPath(new URL('../..',import.meta.url)),rooms=join(app,'..','rooms'),dist=join(app,'dist-together');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.mp3':'audio/mpeg','.wasm':'application/wasm'};
export const PORTS={game:4181,room:8787,playground:54321};
const run=(what,args,o={})=>new Promise((ok,no)=>{const c=spawn(process.execPath,args,{/* never this program's own input: on Windows a helper that looks at it waits for ever while it is being listened to here */stdio:['ignore','inherit','inherit'],...o});c.on('error',no);c.on('exit',n=>n===0?ok():no(Error(what+' stopped with '+n)))});
/** Ends a program and everything it started. Windows knows no gentle stop for a program without a window of its own, and would leave the helpers of the room server behind. */
const end=c=>{if(process.platform==='win32')spawn('taskkill',['/pid',String(c.pid),'/T','/F'],{stdio:'ignore'});else{c.kill('SIGINT');setTimeout(()=>c.kill('SIGKILL'),4000).unref()}};
const newest=(dir,out=0)=>{for(const e of readdirSync(dir,{withFileTypes:true})){const f=join(dir,e.name);out=e.isDirectory()?newest(f,out):Math.max(out,statSync(f).mtimeMs)}return out};
export async function build(force=false){
 const made=join(dist,'index.html');if(!force&&existsSync(made)&&statSync(made).mtimeMs>Math.max(newest(join(app,'src')),statSync(join(app,'package.json')).mtimeMs))return false;
 if(!existsSync(join(app,'..','assets','export','worlds','living-earth'))){console.log('\nMaking the lands and buildings. This happens once and takes a few minutes.');await run('The assets',[join(app,'scripts/assets/build-all.mjs'),'--worlds'],{cwd:app})}
 console.log('\nBuilding the game. This takes about a minute, and only after a change.');
 await run('The build',[join(app,'node_modules/vite/bin/vite.js'),'build','--outDir','dist-together','--emptyOutDir','--logLevel','warn'],{cwd:app,env:{...process.env,VITE_APP_ENV:'development',VITE_LIVE_LOCAL_STACK:'true',VITE_LIVE_SQUARES:'true',VITE_LIVE_ROOM_URL:'ws://localhost:'+PORTS.room,VITE_PLAYGROUND_SUPABASE_URL:'http://localhost:'+PORTS.playground,VITE_PLAYGROUND_SUPABASE_ANON_KEY:PUBLIC_KEY}});return true;
}
/** One address for each player, so that each window keeps its own sign-in. */
export function gameFor(signIn,dir=dist,figure=''){return createServer((q,r)=>{
 if(!/^localhost:\d+$/.test(q.headers.host??'')){r.writeHead(403);r.end();return}const path=decodeURIComponent(new URL(q.url,'http://x').pathname);let f=normalize(join(dir,path));if(!f.startsWith(dir+sep)||!existsSync(f)||statSync(f).isDirectory()){if(extname(path)){r.writeHead(404);r.end();return}f=join(dir,'index.html')}
 r.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream','cache-control':'no-cache'});
 // The sign-in is put in by this little server while it hands out the page. The page itself knows nothing of it.
 if(f.endsWith('index.html')){r.end(readFileSync(f,'utf8').replace('<head>','<head><script>try{if(!localStorage.getItem("sb-localhost-auth-token")||sessionStorage.getItem("stand-in")!=="1"){localStorage.setItem("sb-localhost-auth-token",'+JSON.stringify(JSON.stringify(signIn())).replace(/</g,'\\u003c')+');sessionStorage.setItem("stand-in","1")}'+(figure?'if(!localStorage.getItem("lemuria-look-v1"))localStorage.setItem("lemuria-look-v1","'+figure+'")':'')+'}catch(e){}</script>'));return}createReadStream(f).pipe(r)})}
export async function startRoom({port=PORTS.room,playground='http://localhost:'+PORTS.playground,key=PUBLIC_KEY,store=null,measure=false,quiet=true}={}){
 const bin=join(rooms,'node_modules/wrangler/bin/wrangler.js');if(!existsSync(bin)){console.log('\nFetching the room server’s tools, once.');const npm=process.env.npm_execpath;await(npm?run('npm',[npm,'ci','--no-audit','--no-fund'],{cwd:rooms}):new Promise((ok,no)=>{const c=spawn('npm ci --no-audit --no-fund',{cwd:rooms,shell:true,stdio:'inherit'});c.on('exit',n=>n===0?ok():no(Error('npm ci in rooms/ stopped with '+n)))}))}
 const c=spawn(process.execPath,[bin,'dev','--local','--ip','127.0.0.1','--port',String(port),'--inspector-port','0','--var','PLAYGROUND_URL:'+playground,'--var','PLAYGROUND_KEY:'+key,...(measure?['--var','MEASURE:local']:[]),...(store?['--persist-to',store]:[])],{cwd:rooms,stdio:quiet?['ignore','pipe','pipe']:'inherit',env:{...process.env,WRANGLER_SEND_METRICS:'false',CI:'true',NO_COLOR:'1'}});
 let log='';c.stdout?.on('data',d=>{log=(log+d).slice(-4000)});c.stderr?.on('data',d=>{log=(log+d).slice(-4000)});let over=false;c.on('exit',()=>{over=true});
 for(let n=0;n<240;n++){if(over)throw Error('The room server did not start:\n'+log);if(await fetch('http://127.0.0.1:'+port+'/health').then(r=>r.ok,()=>false))return{stop:()=>new Promise(ok=>{if(over){ok();return}c.once('exit',ok);end(c)}),log:()=>log};await new Promise(r=>setTimeout(r,250))}
 c.kill();throw Error('The room server did not answer:\n'+log);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const ends=[],stop=async()=>{for(const f of ends.reverse())await f();process.exit(0)};process.on('SIGINT',()=>void stop());process.on('SIGTERM',()=>void stop());
 // A program that started this one may say “stop” instead of pressing Ctrl+C.
 process.stdin.on('data',d=>{if(/^stop\b/m.test(String(d)))void stop()});process.stdin.on('error',()=>{});process.stdin.unref?.();
 try{
  await build(process.argv.includes('--build'));const s=standInServer();await s.listen(PORTS.playground);ends.push(()=>s.close());const room=await startRoom();ends.push(room.stop);
  // One world is ready for the four, so that a first try takes one press. The made-up players know each other as friends.
  const host=s.play.signIn(PLAYERS[0].uid).token,w=s.play.act(host,'create',{title:'Our first evening',kind:'friends'});s.play.act(host,'leave',{conn:w.conn});
  for(const[i,p]of PLAYERS.entries()){const g=gameFor(()=>s.session(p),dist,p.figure);await new Promise((ok,no)=>{g.once('error',no);g.listen(PORTS.game+i,'127.0.0.1',ok)});ends.push(()=>{g.closeAllConnections?.();g.close()})}
  console.log('\n  Lemuria together is ready. Open two or more of these, each in its own window:\n');for(const[i,p]of PLAYERS.entries())console.log('    Player '+(i+1)+', '+p.name.padEnd(6)+' http://localhost:'+(PORTS.game+i)+'/worlds/living-earth');
  console.log('\n  In the game: Journey, Neighbours, Play together. “Our first evening” is waiting there for all four.\n  Everything is made up and stays on this computer. Ctrl+C ends it.\n');
 }catch(e){console.error('\n'+(e.code==='EADDRINUSE'?'Port '+e.port+' is already in use. Is this running in another window? Close that one and try again.':e.message));await stop()}
}
