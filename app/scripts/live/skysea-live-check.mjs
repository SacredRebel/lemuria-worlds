// Two people, two accounts, two browsers: from Lemuria's village through a tide door into Skysea, one mission answered
// together, and back. Against the disposable backend (stack.mjs) and the app built into dist-live. Fixture people only.
//   ANON_KEY=… SERVICE_ROLE_KEY=… node scripts/live/skysea-live-check.mjs
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {land,out,player,serve,until} from './harness.mjs';
import {BOT} from '../skysea-bot.mjs';
const site=await serve(),errors=[],[A,B]=await Promise.all([player('mark',500,{errors,viewport:{width:720,height:440}}),player('paul',1500,{errors,viewport:{width:720,height:440}})]),m=A.page,p=B.page,both=f=>Promise.all([f(m),f(p)]);
let failed=0;const step=async(name,f)=>{const t=Date.now();try{await f();console.log(`ok   ${name} (${Date.now()-t} ms)`)}catch(e){failed=1;console.log('FAIL '+name+'\n     '+String(e.message).slice(0,900));throw e}};
const shot=(q,n)=>q.screenshot({path:join(out,n+'.png')}),panel=q=>q.getByTestId('live-panel'),open=async q=>{if(!await panel(q).isVisible())await q.getByTestId('live-open').click()},shut=async q=>{if(await panel(q).isVisible())await q.getByRole('button',{name:'Close play together'}).click()};
const ready=q=>until(q,()=>[...document.querySelectorAll('div')].some(d=>d.skysea&&(window.sky=d.skysea))&&window.sky.company?.kind==='live',null,60000);
const toDoor=q=>q.evaluate(()=>window.__live.travel({place:'earth',x:2,z:50,label:'the tide door'}));
try{
 await both(q=>q.addInitScript(BOT));
 await step('both start in one shared world',async()=>{
  await both(q=>q.goto(site.base+'/worlds/living-earth',{waitUntil:'domcontentloaded'}));await both(q=>q.getByTestId('live-open').waitFor({timeout:60000}));await both(q=>land(q));
  for(const[q,n]of[[m,'Mark'],[p,'Paul']]){await open(q);await q.getByLabel('Your name here').fill(n);await q.getByRole('button',{name:'Save',exact:true}).click();await until(q,n=>window.__live.home?.me.name===n,n)}
  await m.getByLabel('Name',{exact:true}).fill('Tide walk');await m.getByRole('button',{name:'Start this world'}).click();await until(m,()=>window.__live.snap.shared?.code);const code=await m.evaluate(()=>window.__live.snap.shared.code);
  await p.getByLabel('World code').fill(code);await p.getByRole('button',{name:'Join',exact:true}).click();await both(q=>until(q,()=>window.__live.snap.peers.length===1));await both(shut)});
 await step('Mark goes in at the door that asks for “Answer the bell”',async()=>{await toDoor(m);await m.getByTestId('tide-card').waitFor();await m.getByRole('button',{name:'Enter the mission'}).click();await ready(m);assert.equal(await m.evaluate(()=>window.sky.run.call.id),'bell')});
 await step('Paul, at the same door, is told Mark needs help, and follows',async()=>{await until(p,()=>window.__live.snap.peers[0]?.place==='skysea'&&window.__live.snap.peers[0]?.run?.startsWith('bell'));await toDoor(p);await p.getByTestId('tide-peers').getByText('Mark is answering this now').waitFor();await shot(p,'skysea-door-friend');await p.getByRole('button',{name:'Enter the mission'}).click();await ready(p)});
 await step('each sees the other by name, in the same call',async()=>{for(const[q,n]of[[m,'Paul'],[p,'Mark']])await until(q,n=>window.sky.mates.now[0]?.name===n&&window.sky.mates.now[0].run?.startsWith('bell'),n);await shot(p,'skysea-arrived')});
 await step('chat crosses in Skysea',async()=>{await p.evaluate(()=>window.__live.client.ask('say',{id:crypto.randomUUID(),text:'I am at the bell',scope:'near'}));await until(m,()=>window.__live.snap.chat.some(c=>c.text==='I am at the bell'))});
 await step('Mark rings the bell; it counts for Paul',async()=>{await Promise.all([m.evaluate(async()=>{const b=await window.bot('Mark',{real:true}),s=b.step();await b.near(s.spots[0],3.6);if(b.step()===s)await b.use(/Ring/)}),until(p,()=>window.sky.run?.index>=1,null,150000)])});
 await step('they ride to the Ribs side by side and hold still',async()=>{let far=0;await Promise.all([m,p].map(q=>q.evaluate(async()=>{const b=await window.bot('rider',{real:true}),s=b.step();if(s.id==='hear'){await b.ride();await b.go(s.at.x-4,s.at.z,7,{run:true,most:400});for(let i=0;i<1500&&b.step()?.id==='hear';i++)await b.tick()}})));await both(q=>until(q,()=>window.sky.run.index>=2));
  const gap=await m.evaluate(()=>{const a=window.__live.client,q=a.tracks.size;return q});assert.equal(gap,1);
  const at=await Promise.all([p.evaluate(()=>({x:window.sky.me.x,z:window.sky.me.z})),m.evaluate(async()=>{await new Promise(r=>setTimeout(r,900));const q=window.sky.mates.now[0];return{x:q.x,z:q.z,act:q.act}})]);far=Math.hypot(at[0].x-at[1].x,at[0].z-at[1].z);assert.ok(far<3,`Mark sees Paul ${far.toFixed(1)} m from where Paul is`);assert.equal(at[1].act,'sit');await shot(m,'skysea-riding-together')});
 await step('one on each chime, at the same time',async()=>{await Promise.all([m,p].map((q,i)=>q.evaluate(async i=>{const b=await window.bot('chime '+i,{real:true}),s=b.step();if(s?.id!=='chimes')return;await b.go(s.spots[i].x,s.spots[i].z,1.4,{run:false,most:300,stop:()=>b.step()?.id!=='chimes'});for(let k=0;k<1500&&b.step()?.id==='chimes';k++)await b.tick()},i)));await both(q=>until(q,()=>window.sky.run.index>=3));await shot(p,'skysea-chimes')});
 await step('Paul leaves by the menu and stands by the door in Lemuria; Mark sees Paul go',async()=>{await p.keyboard.press('p');await p.locator('.sky-menu [data-m=leave]').click();await p.waitForURL('**/worlds/living-earth');await until(p,()=>window.__livingEarth?.arrived);await until(m,()=>window.__live.snap.peers[0]?.place==='earth'&&window.sky.mates.now.length===0);const s=await p.evaluate(()=>window.__live.me());assert.ok(Math.hypot(s.x-2,s.z-53)<12,`at ${s.x},${s.z}`)});
}catch{/* told above */}
if(errors.length){failed=1;console.log('Page errors:\n'+[...new Set(errors)].join('\n'))}
await both(q=>q.context().browser().close());process.exit(failed);
