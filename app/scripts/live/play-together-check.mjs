// npm run play:together as somebody uses it at home: it starts, two players meet, it stops, and no program is left behind. Made for
// Windows, where programs are easily left behind; it runs everywhere.
//   node scripts/live/play-together-check.mjs
import assert from 'node:assert/strict';
import {execFileSync,spawn} from 'node:child_process';
import {createRequire} from 'node:module';
import {existsSync} from 'node:fs';
import {createServer} from 'node:net';
import {fileURLToPath} from 'node:url';
const app=fileURLToPath(new URL('../..',import.meta.url)),win=process.platform==='win32',sleep=ms=>new Promise(r=>setTimeout(r,ms));
/** Every program that runs, with the words it was started with. */
const running=()=>win?JSON.parse(execFileSync('powershell',['-NoProfile','-Command','Get-CimInstance Win32_Process | Select-Object ProcessId,Name,CommandLine | ConvertTo-Json -Compress'],{encoding:'utf8',maxBuffer:1e8})).map(p=>({id:p.ProcessId,what:p.Name+' '+(p.CommandLine??'')})):execFileSync('ps',['-eo','pid=,args='],{encoding:'utf8',maxBuffer:1e8}).split('\n').filter(Boolean).map(l=>({id:+l.trim().split(/\s+/)[0],what:l.trim()}));
const free=port=>new Promise(r=>{const s=createServer().once('error',()=>r(false)).once('listening',()=>s.close(()=>r(true)));s.listen(port,'127.0.0.1')});
const before=new Set(running().map(p=>p.id)),c=spawn('npm run play:together',{cwd:app,shell:true,stdio:['pipe','pipe','pipe']});let said='',gone=false;c.on('exit',()=>{gone=true});for(const s of[c.stdout,c.stderr])s.on('data',d=>{said+=d;process.stdout.write(d)});
const wait=async(what,f,ms)=>{const t=Date.now();while(!await f()){if(Date.now()-t>ms)throw Error('waited too long for: '+what);await sleep(300)}console.log('ok   '+what+' ('+(Date.now()-t)+' ms)')};
let browser;
try{
 await wait('it says that it is ready',()=>{if(gone)throw Error('it ended by itself');return said.includes('is ready')},40*60_000);
 const{chromium}=createRequire(import.meta.url)('playwright'),path=existsSync('/opt/pw-browsers/chromium')?'/opt/pw-browsers/chromium':undefined;browser=await chromium.launch({executablePath:path,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const pages=await Promise.all([...said.matchAll(/http:\/\/localhost:\d+\S*/g)].slice(0,2).map(async([at])=>{const p=await(await browser.newContext({viewport:{width:480,height:300}})).newPage();p.setDefaultTimeout(120_000);await p.goto(at);return p}));assert.equal(pages.length,2);
 const t=Date.now();await Promise.all(pages.map(p=>p.waitForFunction(()=>Boolean(window.__live?.home))));const world=await pages[0].evaluate(()=>window.__live.home.worlds[0].id);
 for(const p of pages)await p.evaluate(w=>window.__live.join({world:w},null),world);await Promise.all(pages.map(p=>p.waitForFunction(()=>window.__live.snap.way==='room'&&window.__live.snap.peers.length===1)));
 await pages[0].evaluate(()=>window.__live.say_('Hello from the other window','world'));await pages[1].waitForFunction(()=>window.__live.snap.chat.some(m=>m.text==='Hello from the other window'));console.log('ok   two players meet through the room, and a word arrives ('+(Date.now()-t)+' ms)');
 await browser.close();browser=null;
}catch(e){console.log('FAIL '+e.message);process.exitCode=1}finally{await browser?.close()}
c.stdin.write('stop\n');
try{
 await wait('it stops',()=>gone,30_000);let left=[];
 await wait('every address is free again',async()=>(await Promise.all([4181,4182,4183,4184,8787,54321].map(free))).every(Boolean),15_000);
 await wait('no program is left behind',()=>{left=running().filter(p=>!before.has(p.id)&&p.id!==process.pid&&/workerd|wrangler|play-together|lemuria-worlds/.test(p.what)&&!/play-together-check/.test(p.what));return!left.length},15_000).catch(e=>{throw Error(e.message+': '+left.map(p=>p.what.slice(0,160)).join(' | '))});
}catch(e){console.log('FAIL '+e.message);process.exitCode=1;c.kill()}
process.exit();
