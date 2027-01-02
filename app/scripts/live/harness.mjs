// Shared by the live checks: a built app on loopback, fixture accounts on the disposable backend (scripts/live/stack.mjs),
// and one browser per player with its own synthetic microphone tone. Synthetic sound is never a person speaking.
import {createServer} from 'node:http';
import {existsSync,mkdirSync,readFileSync,statSync,writeFileSync} from 'node:fs';
import {randomBytes,randomUUID} from 'node:crypto';
import {extname,join,normalize,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
/** The built code a page error came from: its first two places in our own files, with the text around each. */
function codeAt(stack=''){return[...stack.matchAll(/\/(assets\/[\w.-]+\.js):(\d+):(\d+)/g)].slice(0,2).map(([,file,line,col])=>{try{const text=readFileSync(join(dist,file),'utf8').split('\n')[line-1];return' @ '+file+': …'+text.slice(Math.max(0,col-140),Number(col)+60)+'…'}catch{return' @ '+file+':'+line+':'+col}}).join('')}
export const app=fileURLToPath(new URL('../..',import.meta.url)),dist=process.env.LIVE_DIST||join(app,'dist-live'),out=join(app,'test-results/live');mkdirSync(out,{recursive:true});
export const API='http://localhost:54321',ANON=process.env.ANON_KEY,ADMIN=process.env.SERVICE_ROLE_KEY;
if(!ANON||!ADMIN){console.error('Set ANON_KEY and SERVICE_ROLE_KEY to the fixture keys of the local stack');process.exit(2)}
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml'};
export async function serve(){const s=createServer((q,r)=>{const path=decodeURIComponent(new URL(q.url,'http://x').pathname);let f=normalize(join(dist,path));if(!f.startsWith(dist+sep)||!existsSync(f)||statSync(f).isDirectory()){if(extname(path)){r.writeHead(404);r.end();return}f=join(dist,'index.html')}r.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'});r.end(readFileSync(f))});await new Promise(k=>s.listen(0,'127.0.0.1',k));return{base:'http://localhost:'+s.address().port,close:()=>s.close()}}
const json=async(path,body,key,bearer=key)=>{const r=await fetch(API+path,{method:'POST',headers:{'content-type':'application/json',apikey:key,authorization:'Bearer '+bearer},body:JSON.stringify(body)}),v=await r.json().catch(()=>null);if(!r.ok)throw Error(v?.message??v?.msg??path+' '+r.status);return v};
/** A throwaway account and its session. The password exists only in this process. */
export async function account(tag){const email=tag+'-'+randomUUID().slice(0,8)+'@fixture.test',password=randomBytes(18).toString('base64url');await json('/auth/v1/admin/users',{email,password,email_confirm:true},ADMIN);const signIn=async()=>{const session=await json('/auth/v1/token?grant_type=password',{email,password},ANON);let conn=null;return{email,session,again:signIn,rpc:async(action,data={})=>{const r=await json('/rest/v1/rpc/lemuria_live_v1',{p_action:action,p_data:conn?{conn,...data}:data},ANON,session.access_token);if(r?.conn)conn=r.conn;return r}}};return signIn()}
/** Four seconds of a steady tone with short gaps, as a 48 kHz mono file. */
function tone(hz){const n=48000*4,b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(48000,24);b.writeUInt32LE(96000,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);for(let i=0;i<n;i++)b.writeInt16LE(Math.round(Math.sin(2*Math.PI*hz*i/48000)*9000),44+i*2);const f=join(out,'tone-'+hz+'.tmp');writeFileSync(f,b);return f}
/** A browser with its own synthetic microphone. `session` seeds a signed-in account; without it nobody is signed in. */
export async function browserFor(tag,hz,{errors,viewport={width:760,height:440},touch=false,scale=process.env.LIVE_LOW_DPR==='1'?0.5:1,video=false,relay=false,session=null}={}){
 const browser=await chromium.launch({executablePath:process.env.LEMURIA_CHROMIUM||undefined,args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture='+tone(hz),'--autoplay-policy=no-user-gesture-required','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport,hasTouch:touch,isMobile:touch,deviceScaleFactor:scale,permissions:['microphone'],...(video&&process.env.LIVE_LOW_DPR!=='1'?{recordVideo:{dir:out,size:viewport}}:{})});
 await context.route(/^https:\/\/fonts\./,r=>r.fulfill({status:200,contentType:'text/css',body:''}));
 await context.addInitScript(([s,forced])=>{if(s&&!sessionStorage.getItem('live-signed')){localStorage.setItem('sb-localhost-auth-token',s);sessionStorage.setItem('live-signed','1')}if(forced)window.__liveRelayOnly=true;
  window.__mics=[];const m=navigator.mediaDevices,real=m.getUserMedia.bind(m);m.getUserMedia=async c=>{const r=await real(c);window.__mics.push(...r.getTracks());return r}},[session&&JSON.stringify(session),relay]);
 const page=await context.newPage();page.setDefaultTimeout(30000);
 // LIVE_SLOW=8 makes both computers eight times slower, about what GitHub's machines are.
 if(process.env.LIVE_SLOW)await(await context.newCDPSession(page)).send('Emulation.setCPUThrottlingRate',{rate:Number(process.env.LIVE_SLOW)});
if(errors){page.on('pageerror',e=>errors.push(tag+' pageerror: '+e.message+codeAt(e.stack)));page.on('console',m=>{if(m.type()==='error'&&!/favicon|DevTools|WebGL|GPU stall|context lost|Failed to load resource|ERR_INTERNET/i.test(m.text()))errors.push(tag+' console: '+m.text().slice(0,300))})}
 return{tag,hz,browser,context,page,errors};
}
export async function player(tag,hz,options={}){const who=await account(tag);return{who,...await browserFor(tag,hz,{...options,session:who.session})}}
/** GitHub's machines draw several times slower than a desk computer: what counts is that it comes, not how soon. */
export const until=(p,f,arg,ms=process.env.CI?75000:25000)=>p.waitForFunction(f,arg,{timeout:ms,polling:80});
// The simple walker stands in while the full one loads, and window.__livingEarth is gone for a moment as they change over.
// A check that reads it then fails with "reading 'x'", so arriving means the full walker is there, and st waits for the hook.
// The game begins by itself, where the player last stood or at the village; a first game with the story's prologue, which is
// put away here. Answers whether it was such a first game.
export const land=async p=>{await until(p,()=>window.__lemuriaMenu&&document.querySelector('main.earth[data-playing]'),null,120000);const intro=p.getByTestId('tale-intro'),first=await intro.count()>0;if(first){/* As with the mission card, invoke the actual button and verify the transition separately on slow renderers. */await p.getByRole('option', {name: 'Skip the prologue'}).evaluate(button=>button.click(),undefined,{timeout:90000});await intro.waitFor({state:'detached',timeout:90000})}await until(p,()=>window.__livingEarth?.arrived&&window.__livingEarth.kit,null,60000);await playing(p);return first};
/** The menu is closed and the player is in the world. */
export const playing=p=>until(p,()=>window.__lemuriaMenu?.part==='hud'&&!window.__lemuriaMenu.over,null,60000);
export const panel=q=>q.getByTestId('live-panel');
/** Playing together is a page of the menu: Journey, Neighbours. While it is open the others go on seeing this player where they stand. */
export const openPanel=async(q,tab)=>{if(!await panel(q).isVisible()){await q.evaluate(()=>window.__lemuriaMenu.show('journey','people','live'));await panel(q).waitFor()}if(tab)await panel(q).getByRole('tab',{name:new RegExp('^'+tab)}).click()};
export const shut=async q=>{await q.evaluate(()=>window.__lemuriaMenu.show('hud'));await playing(q)};
/** Starts a shared world from the page. The land comes back by itself once it stands. */
export const startWorld=async(q,name)=>{await q.getByLabel('Name',{exact:true}).fill(name);await q.getByRole('button',{name:'Start this world'}).click();await until(q,()=>window.__live.snap.shared?.code);await playing(q);return q.evaluate(()=>window.__live.snap.shared.code)};
export const st=async p=>(await p.waitForFunction(()=>window.__livingEarth)).jsonValue();
/** Loudest frequency arriving from one person, straight off the wire, and how loudly it is played. */
export const hearing=(p,name)=>p.evaluate(n=>{const l=window.__live,q=l.snap.peers.find(x=>x.name===n),k=q&&l.voice.links.get(q.id);if(!k?.meter)return null;const a=k.meter,b=new Float32Array(a.frequencyBinCount),t=new Float32Array(a.fftSize);a.getFloatFrequencyData(b);a.getFloatTimeDomainData(t);let i=0;b.forEach((v,j)=>{if(v>b[i])i=j});return{hz:i*a.context.sampleRate/a.fftSize,level:Math.sqrt(t.reduce((s,v)=>s+v*v,0)/t.length),played:l.voice.loudnessOf(q.id)}},name);
export const mics=p=>p.evaluate(()=>window.__mics.filter(t=>t.readyState==='live').length);
/** Pictures that could not be taken. A picture is evidence, not a rule of the game: on a slow renderer it may run out of time while the players play on.
 * It is then named in the log and counted at the end; every check of the game itself stays as strict as before. */
export const unseen=[];
export const picture=async(q,n)=>{try{await q.screenshot({path:join(out,n+'.png'),timeout:Number(process.env.LIVE_SHOT_MS||120000)})}catch(e){if(e.name!=='TimeoutError')throw e;unseen.push(n);console.log('NO PICTURE '+n+': the renderer was too slow')}};
