// Two people, two accounts, two browsers: from Lemuria's village through the gate into Lyra, a lesson from the council's
// architect, the great pyramid, "Two Lights" woken together, and home again with the progress kept. Against the disposable
// backend (stack.mjs) and the app built into dist-live. Fixture people only.
//   ANON_KEY=… SERVICE_ROLE_KEY=… node scripts/live/lyra-live-check.mjs
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {land,openPanel,out,player,playing,serve,startWorld,until} from './harness.mjs';
import * as ui from '../menu-kit.mjs';
const site=await serve(),errors=[],view={width:720,height:440},[A,B]=await Promise.all([player('mark',500,{errors,viewport:view}),player('paul',1500,{errors,viewport:view})]),m=A.page,p=B.page,both=f=>Promise.all([f(m),f(p)]);
let failed=0;const step=async(name,f)=>{const t=Date.now();try{await f();console.log(`ok   ${name} (${Date.now()-t} ms)`)}catch(e){failed=1;console.log('FAIL '+name+'\n     '+String(e.message).slice(0,900));await both(q=>q.screenshot({path:join(out,'lyra-failed-'+(q===m?'m':'p')+'.png')}).catch(()=>{}));throw e}};
const shot=(q,n)=>q.screenshot({path:join(out,n+'.png')});
const ready=q=>until(q,()=>[...document.querySelectorAll('div')].some(d=>d.lyra&&(window.ly=d.lyra))&&window.ly.company?.kind==='live',null,90000).then(()=>playing(q));
/** Walks there in steps the server accepts, rather than appearing there. */
const put=(q,at)=>q.evaluate(at=>window.ly.put(at),at);
const saved=q=>q.evaluate(()=>JSON.parse(localStorage.getItem('lemuria:lyra:v1')??'null'));
const use=(q,label)=>until(q,l=>window.ly.offer()?.label.includes(l),label,30000).then(()=>q.keyboard.press('KeyE',{delay:80}));
const talk=async(q,npc)=>{await put(q,await q.evaluate(id=>{const l=window.ly.locals.find(l=>l.npc?.id===id);return{x:l.at.x+Math.sin(l.yaw)*1.4,y:l.at.y,z:l.at.z+Math.cos(l.yaw)*1.4}},npc));await use(q,'');for(let i=0;i<9;i++){const yes=q.getByRole('button',{name:'I will',exact:true});if(await yes.count()){await yes.click();return}await q.getByRole('button',{name:'Go on',exact:true}).click()}};
try{
 await step('both start in one shared world',async()=>{
  await both(q=>q.goto(site.base+'/worlds/living-earth',{waitUntil:'domcontentloaded'}));await both(q=>until(q,()=>window.__live?.home,null,60000));await both(q=>land(q));
  for(const[q,n]of[[m,'Mark'],[p,'Paul']]){await openPanel(q);await q.getByLabel('Your name here').fill(n);await q.getByRole('button',{name:'Save',exact:true}).click();await until(q,n=>window.__live.home?.me.name===n,n)}
  const code=await startWorld(m,'Lyra walk');
  await p.getByLabel('World code').fill(code);await p.getByRole('button',{name:'Join',exact:true}).click();await both(q=>until(q,()=>window.__live.snap.peers.length===1));await both(playing)});
 await step('both go in at the gate on the lawn',async()=>{
  await both(q=>q.evaluate(()=>window.__live.travel({place:'earth',x:-17,z:53.6,label:'the gate of Lyra'})));
  for(const q of[m,p]){await ui.offered(q,/Enter Lyra/,40000);if(q===m)await shot(q,'lyra-gate');await q.keyboard.press('KeyE',{delay:80})}
  await both(q=>q.waitForURL('**/worlds/lyra'));await both(ready);await both(async q=>{await ui.offered(q,/Skip/);await shot(q,'lyra-arrival-'+(q===m?'mark':'paul'));await q.keyboard.press('KeyE',{delay:80});await until(q,()=>window.ly.S.mode==='foot',null,15000)})});
 await step('each sees the other by name in the capital',async()=>{for(const[q,n]of[[m,'Paul'],[p,'Mark']])await until(q,n=>window.ly.company.mates()[0]?.name===n&&window.ly.company.mates()[0].tag.realm==='aurelia',n,40000)});
 await step('Paul changes form at the mirror; Mark sees the new one, and still hears Paul nearby',async()=>{await p.evaluate(()=>{window.ly.setDye(3);return window.ly.setForm('pleiadian')});await until(m,()=>{const t=window.ly.company.mates()[0]?.tag;return t?.form==='pleiadian'&&t.dye===3});
  await put(m,{x:-2,y:.3,z:222});await put(p,{x:2,y:.3,z:221});await until(m,()=>{const q=window.ly.company.mates()[0];return Math.hypot(q.x-2,q.z-221)<2});
  await until(p,()=>window.__live.client.ask('say',{id:crypto.randomUUID(),text:'I am beside you',scope:'near'}).then(()=>true,()=>false),null,20000);await until(m,()=>window.__live.snap.chat.some(c=>c.text==='I am beside you'&&c.scope==='near'));await shot(m,'lyra-together')});
 await step('Mark meets the first person of the story and is given a task',async()=>{const who=await m.evaluate(()=>window.ly.journey.step.who);await talk(m,who);await until(m,()=>window.ly.save.step===1)});
 await step('one alone cannot wake the two lights',async()=>{await put(m,{x:27,y:.45,z:-160});await use(m,'sun stone');await m.waitForTimeout(3000);assert.ok(!(await saved(m))?.side?.['two-lights']?.done)});
 await step('each in their own chamber, at the same time, both do; and each is credited',async()=>{
  await put(p,{x:-27,y:.45,z:-160});await until(m,()=>{const q=window.ly.company.mates()[0];return q&&Math.hypot(q.x+27,q.z+160)<3},null,30000);
  await m.waitForTimeout(5000);await Promise.all([use(m,'sun stone'),use(p,'moon stone')]);await both(q=>until(q,()=>JSON.parse(localStorage.getItem('lemuria:lyra:v1')).side?.['two-lights']?.done,null,20000));await both(q=>shot(q,'lyra-two-lights-'+(q===m?'mark':'paul')))});
 await step('Mark goes home through the gate of Lemuria; Paul sees Mark leave',async()=>{await put(m,{x:0,y:.35,z:234});await use(m,'Lemuria');await m.waitForURL('**/worlds/living-earth');await until(m,()=>window.__livingEarth?.arrived,null,60000);await until(p,()=>window.ly.company.mates().length===0&&window.__live.snap.peers[0]?.place==='earth',null,40000);await shot(m,'lyra-home')});
 await step('and finds Lyra as it was left, after a full reload',async()=>{const before=await saved(m);assert.equal(before.step,1);assert.ok(before.side['two-lights'].done);await m.goto(site.base+'/worlds/lyra',{waitUntil:'domcontentloaded'});await until(m,()=>[...document.querySelectorAll('div')].some(d=>d.lyra&&(window.ly=d.lyra)),null,90000);assert.deepEqual(await m.evaluate(()=>[window.ly.save.done,window.ly.save.step,window.ly.save.side['two-lights'].done]),[0,1,true])});
}catch{/* told above */}
if(errors.length){failed=1;console.log('Page errors:\n'+[...new Set(errors)].join('\n'))}
await both(q=>q.context().browser().close());process.exit(failed);
