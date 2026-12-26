// Two real game clients in one shared world, on the disposable local backend. Both are played by this script; the names are made up.
// The clocks of both pages are held to the film's clock while filming, so what one sees of the other moves at true speed.
import {serve,open} from './game_lib.mjs';import {mkdirSync,writeFileSync} from 'node:fs';
const H='/home/user/lemuria-worlds/app/scripts/live/harness.mjs',{account}=await import(H);
const test=process.argv.includes('--test'),W=1280,HH=720,FPS=24,OUT='/home/user/film/renders/game'+(test?'-test':'');
const site=await serve('/home/user/worlds-l7002/app/dist-live');
const mk=async(tag,name,w,h)=>{const who=await account(tag),g=await open(site,{w,h,session:who.session,detail:'rich'});g.name=name;return g};
const clock=()=>{const real=Date.now.bind(Date);window.__held=null;Date.now=()=>window.__held??real();window.__hold=()=>{window.__held=real()};window.__tick=ms=>{window.__held+=ms};
 // While the clocks are held, the server's times are read on the film clock too; places, names and moves stay as the server sent them.
 const f=window.fetch.bind(window);window.fetch=async(...a)=>{const r=await f(...a);if(window.__held===null||!/lemuria_live_v1/.test(String(a[0]?.url??a[0])))return r;const v=await r.clone().json().catch(()=>null);if(!v||!Array.isArray(v.peers)||typeof v.now!=='number')return r;const h=window.__held;for(const p of v.peers)p.at=h;v.now=h;return new Response(JSON.stringify(v),{status:r.status,headers:{'content-type':'application/json'}})}};
const [A,B]=await Promise.all([mk('one','Ayla',W,HH),mk('two','Rowan',480,270)]);
for(const g of[A,B])await g.page.evaluate(clock);
const until=(g,f,a)=>g.page.waitForFunction(f,a,{timeout:25000,polling:150}),panel=g=>g.page.getByTestId('live-panel');
const pump=async(g,on)=>{g.pumping=on;while(g.pumping){await g.run(.05,2);await new Promise(r=>setTimeout(r,60))}};
await Promise.all([A.f('place',6,-14,.5),B.f('place',9,-12,.5)]);await Promise.all([A.settle(),B.settle()]);const loops=[pump(A,true),pump(B,true)];
const click=(l)=>l.evaluate(b=>b.click()),name=async g=>{await click(g.page.getByTestId('live-open'));await g.page.getByLabel('Your name here').fill(g.name);await click(g.page.getByRole('button',{name:'Save',exact:true}));await until(g,n=>window.__live.home?.me.name===n,g.name)};
await name(A);await A.page.getByLabel('Name',{exact:true}).fill('Demo world');await new Promise(r=>setTimeout(r,8000));console.log('start',await A.page.evaluate(()=>window.__live.start({title:'Demo world',kind:'invited',guided:false}).then(()=>'ok',e=>String(e))));await until(A,()=>window.__live.snap?.phase==='live').catch(async e=>{console.log(await A.page.evaluate(()=>JSON.stringify([window.__live.snap?.phase,window.__live.mode,Object.keys(window.__live),document.querySelector('[data-testid=live-panel]')?.innerText])));await A.page.screenshot({path:'/tmp/x/tp.png'});throw e});console.log('live');await new Promise(r=>setTimeout(r,1500));if(!await panel(A).isVisible())await click(A.page.getByTestId('live-open'));await click(panel(A).getByRole('tab',{name:/^World/}));const code=(await A.page.getByTestId('live-code').textContent()).trim();console.log('world started');
await B.page.evaluate(()=>{const c=window.__live.client;Object.defineProperty(c,'look',{get:()=>'feminine',set(){}})});await name(B);await new Promise(r=>setTimeout(r,6000));await B.page.getByLabel('World code').fill(code.toLowerCase());await click(B.page.getByRole('button',{name:'Join',exact:true}));await until(A,()=>(window.__livePeers?.()??[]).length>0);console.log('joined');
for(const g of[A,B])if(await panel(g).isVisible())await click(g.page.getByRole('button',{name:'Close play together'}));
await new Promise(r=>setTimeout(r,4000));A.pumping=B.pumping=false;await Promise.all(loops);
// Side by side, facing the village.
await Promise.all([A.f('place',6,-14,.5),B.f('place',6.6,-17.2,.5)]);for(let i=0;i<10;i++)await Promise.all([A.run(.05,4),B.run(.05,4)]);
await A.f('hold',['forward']);await A.run(1/24,5);await A.f('hold',[]);await A.run(1/24,20);
const both=f=>Promise.all([A.page.evaluate(f),B.page.evaluate(f)]);
await both(()=>window.__hold());const dir=OUT+'/together';mkdirSync(dir,{recursive:true});const N=9*FPS,t0=Date.now();let drawn=0;
const key=async(g,k)=>{await g.page.evaluate(k=>window.dispatchEvent(new KeyboardEvent('keydown',{code:k,key:k.slice(3).toLowerCase(),bubbles:true})),k);await g.page.evaluate(k=>window.dispatchEvent(new KeyboardEvent('keyup',{code:k,bubbles:true})),k)};
const plan=[[0,B,'aim',3.6],[.3,B,'key','KeyH'],[1.4,A,'key','KeyH'],[3.2,B,'aim',.5],[3.3,B,'hold',['forward']],[3.5,A,'hold',['forward']],[5.2,A,'hold',['forward','sprint']],[5.2,B,'hold',['forward','sprint']]];let p=0;
for(let i=0;i<N;i++){const t=i/FPS;for(;p<plan.length&&plan[p][0]<=t+1e-6;p++){const[,g,k,v]=plan[p];if(k==='key')await key(g,v);else if(k==='aim')await g.f('aim',v,-.1,4);else await g.f('hold',v)}
 await A.f('aim',.5-(t>4?Math.min(.3,(t-4)*.08):0),-.14,5.2);await both(()=>window.__tick(1000/24));await B.run(1/FPS);await new Promise(r=>setTimeout(r,90));
 if(test&&i%27!==13){await A.run(1/FPS);continue}await A.shot(1/FPS,`${dir}/${String(i).padStart(5,'0')}.jpg`);drawn++}
console.log(await A.page.evaluate(()=>JSON.stringify(window.__livePeers())));
writeFileSync(dir+'/done.json',JSON.stringify({shot:'together',class:'gameplay, two real clients in one shared world on a local test server; both driven by a script, made-up names',frames:drawn,fps:FPS,size:[W,HH],secondsPerFrame:(Date.now()-t0)/1000/drawn,errors:[...A.errors,...B.errors],build:'lemuria-worlds@0bca86292679 (branch worlds/L70-02-render-engine, not released) + findings/remote-player-size.patch'},null,1));console.log(drawn,(Date.now()-t0)/1000,A.errors.slice(0,2),B.errors.slice(0,2));process.exit(0);
