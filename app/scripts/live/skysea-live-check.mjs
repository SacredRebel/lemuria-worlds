// Two people, two accounts, two browsers: from Lemuria's village through a tide door into Skysea, one mission answered
// together, and back. Against the disposable backend (stack.mjs) and the app built into dist-live. Fixture people only.
//   ANON_KEY=… SERVICE_ROLE_KEY=… node scripts/live/skysea-live-check.mjs
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {account,API,ANON,land,openPanel,out,player,playing,serve,startWorld,until} from './harness.mjs';
import {BOT} from '../skysea-bot.mjs';
const site=await serve(),errors=[],[A,B]=await Promise.all([player('mark',500,{errors,viewport:{width:720,height:440},video:true}),player('paul',1500,{errors,viewport:{width:720,height:440},video:true})]),m=A.page,p=B.page,both=f=>Promise.all([f(m),f(p)]);
let failed=0;const step=async(name,f)=>{const t=Date.now();try{await f();console.log(`ok   ${name} (${Date.now()-t} ms)`)}catch(e){failed=1;console.log('FAIL '+name+'\n     '+String(e.message).slice(0,900));throw e}};
const shot=(q,n)=>q.screenshot({path:join(out,n+'.png')});
const ready=q=>until(q,()=>[...document.querySelectorAll('div')].some(d=>d.skysea&&(window.sky=d.skysea))&&window.sky.company?.kind==='live',null,60000).then(()=>playing(q));
/** The button on the door's own card; the hand's button may stand before it, and E does the same. */
const enter=q=>q.getByRole('button',{name:'Enter the mission'}).evaluate(e=>e.click());
const toDoor=q=>q.evaluate(()=>window.__live.travel({place:'earth',x:2,z:53,label:'the tide door'}));
try{
 await both(q=>q.addInitScript(BOT));
 await step('both start in one shared world',async()=>{
  await both(q=>q.goto(site.base+'/worlds/living-earth',{waitUntil:'domcontentloaded'}));await both(q=>until(q,()=>window.__live?.home,null,60000));await both(q=>land(q));
  for(const[q,n]of[[m,'Mark'],[p,'Paul']]){await openPanel(q);await q.getByLabel('Your name here').fill(n);await q.getByRole('button',{name:'Save',exact:true}).click();await until(q,n=>window.__live.home?.me.name===n,n)}
  const code=await startWorld(m,'Tide walk');
  await p.getByLabel('World code').fill(code);await p.getByRole('button',{name:'Join',exact:true}).click();await both(q=>until(q,()=>window.__live.snap.peers.length===1));await both(playing)});
 const world=await m.evaluate(()=>window.__live.snap.world);let outsider;
 const resume=async who=>{const res=await fetch(API+'/rest/v1/rpc/lemuria_resume_v1',{method:'POST',headers:{apikey:ANON,authorization:'Bearer '+who.session.access_token,'content-type':'application/json'},body:'{}'});assert.ok(res.ok,'authenticated resume failed: '+res.status);return res.json()};
 const bellSaved=data=>data.saves?.some(s=>s.slot==='auto'&&s.save?.progress?.places?.skysea?.rooms?.includes('Call bell'))===true;
 await step('independent accounts and outsider denial',async()=>{
  assert.notEqual(A.who.session.user.id,B.who.session.user.id);
  outsider=await account('outsider');
  await assert.rejects(()=>outsider.rpc('enter',{world}),/not available/i);
  for(const who of [A.who,B.who,outsider])assert.equal(bellSaved(await resume(who)),false,'fresh account already has bell credit');
 });
 await step('both enter the original Temple of Resonance without a page reload',async()=>{
  await both(q=>q.evaluate(()=>{window.__journeyMarker=crypto.randomUUID();window.__live.way('/worlds/masterworks?space=temple-of-resonance')}));
  await both(q=>q.waitForURL('**/worlds/masterworks?space=temple-of-resonance'));
  await both(q=>until(q,()=>window.__lemuriaMasterwork?.ready&&window.__lemuriaMasterwork.slug==='temple-of-resonance',null,120000));
  await both(playing);
  await both(q=>until(q,()=>window.__live.me().place==='house:masterwork-temple-of-resonance'&&window.__live.snap.peers.some(p=>p.place==='house:masterwork-temple-of-resonance')));
  for(const q of [m,p]){
   const before=await q.evaluate(()=>window.__lemuriaMasterwork.position);
   await q.getByTestId('masterwork-stage').focus();await q.keyboard.down('KeyW');
   try{await until(q,at=>Math.hypot(window.__lemuriaMasterwork.position[0]-at[0],window.__lemuriaMasterwork.position[2]-at[2])>.5,before,60000)}finally{await q.keyboard.up('KeyW')}
  }
  await shot(m,'awakening-temple-together');
 });
 await step('both return to the held Living Earth scene in the same room',async()=>{
  await both(q=>q.evaluate(()=>window.__live.way('/worlds/living-earth')));
  await both(q=>q.waitForURL('**/worlds/living-earth'));await both(land);
  await both(q=>until(q,w=>Boolean(window.__journeyMarker)&&window.__live.snap.world===w&&window.__live.me().place==='earth'&&window.__live.snap.peers.some(p=>p.place==='earth'),world,60000));
 });
 await step('Mark goes in at the door that asks for “Answer the bell”',async()=>{await toDoor(m);await m.getByTestId('tide-card').waitFor();await enter(m);await ready(m);assert.equal(await m.evaluate(()=>window.sky.run.call.id),'bell')});
 await step('Paul, at the same door, is told Mark needs help, and follows',async()=>{await until(p,()=>window.__live.snap.peers[0]?.place==='skysea'&&window.__live.snap.peers[0]?.run?.startsWith('bell'));await toDoor(p);await p.getByTestId('tide-peers').getByText('Mark is answering this now').waitFor();await shot(p,'skysea-door-friend');await enter(p);await ready(p)});
 await step('each sees the other by name, in the same call',async()=>{for(const[q,n]of[[m,'Paul'],[p,'Mark']])await until(q,n=>window.sky.mates.now[0]?.name===n&&window.sky.mates.now[0].run?.startsWith('bell'),n);await shot(p,'skysea-arrived')});
 await step('chat crosses in Skysea',async()=>{await p.evaluate(()=>window.__live.client.ask('say',{id:crypto.randomUUID(),text:'I am at the bell',scope:'near'}));await until(m,()=>window.__live.snap.chat.some(c=>c.text==='I am at the bell'))});
 await step('Mark rings the bell; it counts for Paul',async()=>{await Promise.all([m.evaluate(async()=>{const b=await window.bot('Mark',{real:true}),s=b.step();await b.near(s.spots[0],3.6);if(b.step()===s)await b.use(/Ring/)}),until(p,()=>window.sky.run?.index>=1,null,150000)])});
 await step('they ride to the Ribs side by side and hold still',async()=>{let far=0;await Promise.all([m,p].map(q=>q.evaluate(async()=>{const b=await window.bot('rider',{real:true}),s=b.step();if(s.id==='hear'){await b.ride();await b.go(s.at.x-4,s.at.z,7,{run:true,most:400});for(let i=0;i<1500&&b.step()?.id==='hear';i++)await b.tick()}})));await both(q=>until(q,()=>window.sky.run.index>=2));
  const gap=await m.evaluate(()=>{const a=window.__live.client,q=a.tracks.size;return q});assert.equal(gap,1);
  const at=await Promise.all([p.evaluate(()=>({x:window.sky.me.x,z:window.sky.me.z})),m.evaluate(async()=>{await new Promise(r=>setTimeout(r,900));const q=window.sky.mates.now[0];return{x:q.x,z:q.z,act:q.act}})]);far=Math.hypot(at[0].x-at[1].x,at[0].z-at[1].z);assert.ok(far<3,`Mark sees Paul ${far.toFixed(1)} m from where Paul is`);assert.equal(at[1].act,'sit');await shot(m,'skysea-riding-together')});
 await step('one on each chime, at the same time',async()=>{await Promise.all([m,p].map((q,i)=>q.evaluate(async i=>{const b=await window.bot('chime '+i,{real:true}),s=b.step();if(s?.id!=='chimes')return;await b.go(s.spots[i].x,s.spots[i].z,1.4,{run:false,most:300,stop:()=>b.step()?.id!=='chimes'});for(let k=0;k<1500&&b.step()?.id==='chimes';k++)await b.tick()},i)));await both(q=>until(q,()=>window.sky.run.index>=3));await shot(p,'skysea-chimes')});
 await step('the bell call is fully completed, including the Spire, for both players',async()=>{
  await m.evaluate(async()=>{const b=await window.bot('Spire',{real:true});if(b.step()?.id==='top')await b.spire()});
  await both(q=>until(q,()=>window.sky.save.calls.includes('bell'),null,180000));
  await shot(m,'awakening-bell-complete');
 });
 await step('both return from Skysea to the original tide door without reloading',async()=>{
  for(const q of [p,m]){
   // The completion card's Back to Lemuria is the same native return handler as the tide door.
   await q.evaluate(()=>window.sky.desk.leave());
   await q.waitForURL('**/worlds/living-earth');await land(q);
   await until(q,()=>{const s=window.__live.me();return s.place==='earth'&&Math.hypot(s.x-2,s.z-53)<12});
  }
  await both(q=>until(q,w=>Boolean(window.__journeyMarker)&&window.__live.snap.world===w&&window.__live.snap.peers.some(p=>p.place==='earth'),world,60000));
  await shot(m,'awakening-back-together');
 });
 await step('both completed calls reach each independent account save',async()=>{
  for(const original of [A.who,B.who]){
   const who=await original.again();assert.equal(who.session.user.id,original.session.user.id);
   let ok=false;
   for(let n=0;n<40&&!ok;n++){
    ok=bellSaved(await resume(who));
    if(!ok)await new Promise(r=>setTimeout(r,1500));
   }
   assert.ok(ok,'account save did not retain the completed bell call');
  }
  const freshOutsider=await outsider.again();assert.equal(freshOutsider.session.user.id,outsider.session.user.id);assert.equal(bellSaved(await resume(freshOutsider)),false,'outsider received bell credit');
  await assert.rejects(()=>freshOutsider.rpc('enter',{world}),/not available/i);
 });
 await step('both reload and reconnect, preserving their separate progress',async()=>{
  await both(q=>q.reload({waitUntil:'domcontentloaded'}));
  await both(q=>until(q,w=>window.__live?.snap.world===w,world,60000));await both(land);
  await both(q=>until(q,()=>window.__live.snap.peers.some(p=>p.place==='earth'),null,60000));
  for(const x of [A,B])assert.ok(await x.page.evaluate(uid=>JSON.parse(localStorage.getItem('lemuria:skysea:v1:'+uid)??'{}').calls?.includes('bell'),x.who.session.user.id),'local completed call missing');
 });
}catch(e){failed=1;console.error('Native journey failed:',String(e?.message??e).slice(0,900))}
if(errors.length){failed=1;console.log('Page errors:\n'+[...new Set(errors)].join('\n'))}
await Promise.all([A.context.close(),B.context.close()]);await Promise.all([A.browser.close(),B.browser.close()]);await site.close();process.exit(failed);
