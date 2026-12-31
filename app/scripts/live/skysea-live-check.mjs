// Two people, two accounts, two browsers: from Lemuria's village through a tide door into Skysea, one mission answered
// together, onward to Lyra, and back. Against the disposable backend (stack.mjs) and the app built into dist-live. Fixture people only.
//   ANON_KEY=… SERVICE_ROLE_KEY=… node scripts/live/skysea-live-check.mjs
import {sharedGarden} from './shared-garden.mjs';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {account,API,ANON,browserFor,land,openPanel,out,player,playing,serve,startWorld,until} from './harness.mjs';
import {BOT} from '../skysea-bot.mjs';
import * as ui from '../menu-kit.mjs';
const site=await serve(),errors=[],[A,B]=await Promise.all([player('mark',500,{errors,viewport:{width:720,height:440},video:true}),player('paul',1500,{errors,viewport:{width:720,height:440},video:true})]),m=A.page,p=B.page,both=f=>Promise.all([f(m),f(p)]);
let failed=0;const step=async(name,f)=>{const t=Date.now();try{await f();console.log(`ok   ${name} (${Date.now()-t} ms)`)}catch(e){failed=1;console.log('FAIL '+name+'\n     '+String(e.message).slice(0,900));for(const q of[m,p]){await shot(q,'skysea-failed-'+(q===m?'mark':'paul')).catch(()=>{});console.log('     '+await q.evaluate(()=>JSON.stringify({at:location.pathname,menu:window.__lemuriaMenu?.part,over:!!window.__lemuriaMenu?.over,me:window.__live?.me(),temple:window.__lemuriaMasterwork,seal:document.querySelector('[data-testid=resonance-seal]')?.textContent.slice(0,90)})).catch(x=>x.message))}throw e}};
/** GitHub's machines need over four seconds for one picture of the Temple with two browsers: wait longer there, ask the same. */
const patient=process.env.CI?5:1;
const shot=(q,n)=>q.screenshot({path:join(out,n+'.png'),timeout:120000});
const ready=q=>until(q,()=>[...document.querySelectorAll('div')].some(d=>d.skysea&&(window.sky=d.skysea))&&window.sky.company?.kind==='live',null,60000).then(()=>playing(q));
/** The button on the door's own card; the hand's button may stand before it, and E does the same. */
const enter=q=>q.getByRole('button',{name:'Enter the mission'}).evaluate(e=>e.click());
const lyraReady=q=>until(q,()=>[...document.querySelectorAll('div')].some(d=>d.lyra&&(window.ly=d.lyra))&&window.ly.company?.kind==='live',null,90000).then(()=>playing(q));
const lyraPut=(q,at)=>q.evaluate(at=>window.ly.put(at),at);
const lyraUse=(q,label)=>until(q,l=>window.ly.offer()?.label.includes(l),label,30000).then(()=>q.keyboard.press('KeyE',{delay:80}));
const toDoor=q=>q.evaluate(()=>window.__live.travel({place:'earth',x:2,z:53,label:'the tide door'}));
try{
 await both(q=>q.addInitScript(BOT));
 await step('both start in one shared world',async()=>{
  await both(q=>q.goto(site.base+'/worlds/living-earth',{waitUntil:'domcontentloaded'}));await both(q=>until(q,()=>window.__live?.home,null,60000));await both(q=>land(q));
  for(const[q,n]of[[m,'Mark'],[p,'Paul']]){await openPanel(q);await q.getByLabel('Your name here').fill(n);await q.getByRole('button',{name:'Save',exact:true}).click();await until(q,n=>window.__live.home?.me.name===n,n)}
  const code=await startWorld(m,'Tide walk');
  await p.getByLabel('World code').fill(code);await p.getByRole('button',{name:'Join',exact:true}).click();await both(q=>until(q,()=>window.__live.snap.peers.length===1));await both(playing)});
 await shot(m,'black-mountain-together');
 const world=await m.evaluate(()=>window.__live.snap.world);let outsider;
 const resume=async who=>{const res=await fetch(API+'/rest/v1/rpc/lemuria_resume_v1',{method:'POST',headers:{apikey:ANON,authorization:'Bearer '+who.session.access_token,'content-type':'application/json'},body:'{}'});assert.ok(res.ok,'authenticated resume failed: '+res.status);return res.json()};
 const completions=data=>{const places=data.saves?.find(s=>s.slot==='auto')?.save?.progress?.places??{};return [places.skysea?.rooms?.includes('Call bell')===true,places['resonance-practice']?.rooms?.includes('Resonance seal')===true,Object.entries(places).some(([k,v])=>(k==='world-lyra'||k.startsWith('world-lyra-'))&&v.rooms?.includes('Side two-lights'))]};
 await step('independent accounts and outsider denial',async()=>{
  assert.notEqual(A.who.session.user.id,B.who.session.user.id);
  assert.ok(world,'a server-owned shared world must exist');
  const ids=await both(q=>q.evaluate(()=>({me:window.__live.snap.me,peer:window.__live.snap.peers[0]?.id,world:window.__live.snap.world})));
  assert.ok(ids.every(x=>x.me&&x.peer&&x.me!==x.peer&&x.world===world),'each client needs its own live identity and one distinct peer');
  assert.equal(ids[0].me,ids[1].peer);assert.equal(ids[1].me,ids[0].peer);
  outsider=await account('outsider');
  await assert.rejects(()=>outsider.rpc('enter',{world}),/not available/i);
  for(const who of [A.who,B.who,outsider])assert.deepEqual(completions(await resume(who)),[false,false,false],'fresh account already has mission credit');
 });
 await step('both visit the original Octave Hearth House together',async()=>{
  await openPanel(m,'Do together');await m.getByRole('button',{name:'Meet in Octave Hearth House'}).click();await openPanel(p,'Do together');
  await p.getByTestId('live-waypoint').getByText('Octave Hearth House').waitFor();
  for(const q of [m,p])await q.getByTestId('live-waypoint').getByRole('button',{name:'Go there'}).click();
  await both(q=>until(q,()=>window.__lemuriaResidence?.ready&&window.__live.me().place==='house:l63-sg-01-octave-hearth-house'&&window.__live.snap.peers.some(a=>a.place==='house:l63-sg-01-octave-hearth-house'),null,90000));
  await both(playing);await shot(m,'awakening-octave-together');
  await both(q=>q.evaluate(()=>window.__live.way('/worlds/living-earth')));await both(q=>q.waitForURL('**/worlds/living-earth'));await both(land);
  await both(q=>until(q,w=>window.__live.snap.world===w&&window.__live.me().place==='earth',world,60000));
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
 await step('Temple seals are individually earned: Mark first, then Paul',async()=>{
  const hasSeal=x=>x.page.evaluate(uid=>JSON.parse(localStorage.getItem('playground:place-progress:v1:'+uid)??'{}')['resonance-practice']?.rooms?.includes('Resonance seal')===true,x.who.session.user.id);
  const earn=async q=>{for(let i=0;i<4;i++){
   const started=Date.now();
   await q.getByTestId('resonance-guide').click();
   await until(q,()=>window.__lemuriaMasterwork?.guide===null,null,120000*patient);
   console.log('     native bowl walk '+(i+1)+' ('+(Date.now()-started)+' ms)');
   await q.getByTestId('masterwork-stage').focus();await q.keyboard.press('KeyE');
   await until(q,t=>document.querySelector('[data-testid=resonance-seal]')?.textContent.includes(t),i===3?'Resonance seal complete':'Seal '+(i+1)+'/4',30000*patient);
  }};
  assert.equal(await hasSeal(A),false);assert.equal(await hasSeal(B),false);
  await earn(m);assert.equal(await hasSeal(A),true);
  assert.equal(await hasSeal(B),false,'a personal Temple seal leaked into the other account');
  await earn(p);assert.equal(await hasSeal(B),true);
  await shot(m,'awakening-resonance-complete');
 });
 await step('both return to the held Living Earth scene in the same room',async()=>{
  await both(q=>q.evaluate(()=>window.__live.way('/worlds/living-earth')));
  await both(q=>q.waitForURL('**/worlds/living-earth'));await both(land);
  await both(q=>until(q,w=>Boolean(window.__journeyMarker)&&window.__live.snap.world===w&&window.__live.me().place==='earth'&&window.__live.snap.peers.some(p=>p.place==='earth'),world,60000));
 });
 await step('both tend the shared garden before leaving Black Mountain',async()=>{
  await sharedGarden(m,p,shot);
  await both(q=>until(q,()=>window.__live.snap.shared.keepsakes.includes('garden')));
  await shot(p,'shared-garden-second-player');
 });
 await step('Mark goes in at the door that asks for “Answer the bell”',async()=>{await toDoor(m);await m.getByTestId('tide-card').waitFor();await enter(m);await ready(m);assert.equal(await m.evaluate(()=>window.sky.run.call.id),'bell')});
 await step('Paul, at the same door, is told Mark needs help, and follows',async()=>{await until(p,()=>window.__live.snap.peers[0]?.place==='skysea'&&window.__live.snap.peers[0]?.run?.startsWith('bell'));await toDoor(p);await p.getByTestId('tide-peers').getByText('Mark is answering this now').waitFor();await shot(p,'skysea-door-friend');await enter(p);await ready(p)});
 await step('each sees the other by name, in the same call',async()=>{for(const[q,n]of[[m,'Paul'],[p,'Mark']])await until(q,n=>window.sky.mates.now[0]?.name===n&&window.sky.mates.now[0].run?.startsWith('bell'),n);await shot(p,'skysea-arrived')});
 await step('chat crosses in Skysea',async()=>{await p.evaluate(()=>window.__live.client.ask('say',{id:crypto.randomUUID(),text:'I am at the bell',scope:'near'}));await until(m,()=>window.__live.snap.chat.some(c=>c.text==='I am at the bell'))});
 await step('Mark rings the bell; it counts for Paul',async()=>{await Promise.all([m.evaluate(async()=>{const b=await window.bot('Mark',{real:true}),s=b.step();await b.near(s.spots[0],3.6,{walk:true,run:true});if(b.step()===s)await b.use(/Ring/)}),until(p,()=>window.sky.run?.index>=1,null,150000)])});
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
 await step('both enter Lyra through the existing gate, still in the same shared world',async()=>{
  await both(q=>q.evaluate(()=>window.__live.travel({place:'earth',x:-17,z:53.6,label:'the gate of Lyra'})));
  for(const q of [m,p]){await ui.offered(q,/Enter Lyra/,40000);await q.keyboard.press('KeyE',{delay:80})}
  await both(q=>q.waitForURL('**/worlds/lyra'));await both(lyraReady);
  await both(async q=>{await ui.offered(q,/Skip/);await q.keyboard.press('KeyE',{delay:80});await until(q,()=>window.ly.S.mode==='foot',null,15000)});
  for(const [q,n] of [[m,'Paul'],[p,'Mark']])await until(q,({n,w})=>window.__live.snap.world===w&&window.ly.company.mates()[0]?.name===n&&window.ly.company.mates()[0].tag.realm==='aurelia',{n,w:world},40000);
 });
 await step('one player cannot solve Two Lights alone',async()=>{
  await lyraPut(m,{x:27,y:.45,z:-160});await lyraUse(m,'sun stone');await m.waitForTimeout(3000);
  assert.ok(!await m.evaluate(()=>window.ly.save.side?.['two-lights']?.done));
 });
 await step('both solve the sun and moon chamber mission together',async()=>{
  await lyraPut(p,{x:-27,y:.45,z:-160});
  await until(m,()=>{const q=window.ly.company.mates()[0];return q&&Math.hypot(q.x+27,q.z+160)<3},null,30000);
  await m.waitForTimeout(5000);await Promise.all([lyraUse(m,'sun stone'),lyraUse(p,'moon stone')]);
  await both(q=>until(q,()=>window.ly.save.side?.['two-lights']?.done,null,30000));await shot(m,'awakening-two-lights');
 });
 await step('both return to Black Mountain via the native Lyra exit',async()=>{
  for(const q of [m,p]){await lyraPut(q,{x:0,y:.35,z:234});await lyraUse(q,'Lemuria');await q.waitForURL('**/worlds/living-earth');await land(q)}
  await both(q=>until(q,w=>Boolean(window.__journeyMarker)&&window.__live.snap.world===w&&window.__live.me().place==='earth'&&window.__live.snap.peers.some(p=>p.place==='earth'),world,60000));
  await shot(m,'awakening-lyra-return');
 });
 await step('all three completions reach each independent account save',async()=>{
  for(const original of [A.who,B.who]){
   const who=await original.again();assert.equal(who.session.user.id,original.session.user.id);
   let got=[false,false,false];
   for(let n=0;n<40&&!got.every(Boolean);n++){
    got=completions(await resume(who));if(!got.every(Boolean))await new Promise(r=>setTimeout(r,1500));
   }
   assert.deepEqual(got,[true,true,true],'account did not retain bell, Temple and Lyra completions');
  }
  const freshOutsider=await outsider.again();assert.equal(freshOutsider.session.user.id,outsider.session.user.id);
  assert.deepEqual(completions(await resume(freshOutsider)),[false,false,false],'outsider received mission credit');
  await assert.rejects(()=>freshOutsider.rpc('enter',{world}),/not available/i);
 });
 await step('both reload and reconnect, preserving their separate progress',async()=>{
  await both(q=>q.reload({waitUntil:'domcontentloaded'}));
  await both(q=>until(q,w=>window.__live?.snap.world===w,world,60000));await both(land);
  await both(q=>until(q,()=>window.__live.snap.shared.done.includes('garden')&&window.__live.snap.shared.keepsakes.includes('garden')));
  await both(q=>until(q,()=>window.__live.snap.peers.some(p=>p.place==='earth'),null,60000));
  const rejoined=await both(q=>q.evaluate(()=>({me:window.__live.snap.me,peer:window.__live.snap.peers[0]?.id,world:window.__live.snap.world})));
  assert.ok(rejoined.every(x=>x.me&&x.peer&&x.me!==x.peer&&x.world===world));
  assert.equal(rejoined[0].me,rejoined[1].peer);assert.equal(rejoined[1].me,rejoined[0].peer);
  for(const x of [A,B]){assert.ok(await x.page.evaluate(uid=>JSON.parse(localStorage.getItem('lemuria:skysea:v1:'+uid)??'{}').calls?.includes('bell'),x.who.session.user.id),'local completed call missing');assert.ok(await x.page.evaluate(uid=>JSON.parse(localStorage.getItem('lemuria:lyra:v1:'+uid)??'{}').side?.['two-lights']?.done,x.who.session.user.id),'local Lyra completion missing');assert.ok(await x.page.evaluate(uid=>JSON.parse(localStorage.getItem('playground:place-progress:v1:'+uid)??'{}')['resonance-practice']?.rooms?.includes('Resonance seal'),x.who.session.user.id),'local Temple completion missing')}
 });
 // Not a reload: both browsers are closed, and new, empty ones know nothing but the sign-in.
 await step('both browsers are closed; in new, empty ones each account finds its own progress again',async()=>{
  await Promise.all([A,B].map(x=>x.context.close().then(()=>x.browser.close())));
  const errs=errors,back=await Promise.all([[A,'mark',500],[B,'paul',1500]].map(async([x,tag,hz])=>({who:x.who,...await browserFor(tag,hz,{errors:errs,viewport:{width:720,height:440},session:(await x.who.again()).session})})));
  try{
   await Promise.all(back.map(({page:q})=>q.goto(site.base+'/worlds/living-earth',{waitUntil:'domcontentloaded'}).then(()=>until(q,()=>window.__live?.home,null,60000)).then(()=>land(q))));
   await Promise.all(back.map(({page:q,who})=>until(q,uid=>{const l=JSON.parse(localStorage.getItem('playground:place-progress:v1:'+uid)??'{}'),lyra=Object.entries(l).some(([k,v])=>k.startsWith('world-lyra')&&v.rooms?.includes('Side two-lights'));return l.skysea?.rooms?.includes('Call bell')&&l['resonance-practice']?.rooms?.includes('Resonance seal')&&lyra},who.session.user.id,60000)));
   for(const{page:q,tag}of back){await shot(q,'awakening-new-browser-'+tag)}
  }finally{await Promise.all(back.map(x=>x.context.close().then(()=>x.browser.close())))}
 });
}catch(e){failed=1;console.error('Native journey failed:',String(e?.message??e).slice(0,900))}
if(errors.length){failed=1;console.log('Page errors:\n'+[...new Set(errors)].join('\n'))}
await Promise.all([A,B].map(x=>x.context.close().then(()=>x.browser.close()).catch(()=>{})));await site.close();process.exit(failed);
