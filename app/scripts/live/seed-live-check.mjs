// L80-07: native gameplay, real fixture accounts and canonical contribution RPCs on loopback ONLY.
// No hosted database, no real work/evidence, no wallet, no public video upload.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
import {account,ADMIN,ANON,API,browserFor,dist,land,openPanel,out,player,playing,serve,shut,st,until} from './harness.mjs';
import * as ui from '../menu-kit.mjs';
assert.equal(API,'http://localhost:54321');
assert.ok(process.env.PLAYGROUND_DIR,'Disposable Playground checkout required');
const world=JSON.parse(readFileSync(join(dist,'worlds/living-earth/world.json'),'utf8')),G=world.grounds.garden;
const site=await serve(),errors=[],steps=[],devices=[],videos=[],facts={fixtureOnly:true,physicalWorkPerformed:false,financialParticipation:false};
const slow=process.env.CI?3:1;
const card=p=>p.evaluate(()=>{const b=window.__lemuriaMenu?.root.querySelector('.won [data-on]');b?.click();return Boolean(b)});
const skip=async p=>{const i=p.getByTestId('tale-intro');if(await i.count()){await p.getByRole('option',{name:'Skip the prologue'}).click();await i.waitFor({state:'detached'})}};
const frames=async(p,n=1)=>{const f=(await st(p)).frames;await until(p,k=>window.__livingEarth?.frames>=k,f+n,30000)};
async function walk(p,[x,z],near=.6,ms=40000){
 const end=Date.now()+ms*slow,v=p.viewportSize(),cx=v.width/2,cy=v.height*.42;let down=false,best=1e9,stuck=0;
 try{for(;;){if(await card(p)&&down){await p.keyboard.up('KeyW');down=false}// a finished mission's card is put away, as a player would
  const intro=p.getByTestId('tale-intro');if(await intro.count()){if(down){await p.keyboard.up('KeyW');down=false}await skip(p).catch(()=>{})}// so is the prologue of a first game that starts from a link
  const s=await st(p),d=Math.hypot(x-s.x,z-s.z);if(d<Math.max(near,Math.min(.8,2.4/s.fps))){if(!down)return s;/* crossed at a jog: stop, then see where that is */await p.keyboard.up('KeyW');down=false;await p.waitForTimeout(110);await frames(p,3);continue}// never finer than one frame of walking
  if(Date.now()>end)throw Error(`did not reach ${x.toFixed(1)}, ${z.toFixed(1)}: at ${s.x.toFixed(1)}, ${s.z.toFixed(1)} (${d.toFixed(1)} m away) in ${s.room??'the open'}`);
  const want=Math.atan2(s.x-x,s.z-z),off=Math.atan2(Math.sin(s.yaw-want),Math.cos(s.yaw-want)),px=Math.max(-cx*.8,Math.min(cx*.8,off/.0044));
  if(Math.abs(off)>.05){if(Math.abs(off)>.7&&down){await p.keyboard.up('KeyW');down=false}await p.mouse.move(cx,cy);await p.mouse.down();await p.mouse.move(cx+px,cy);await p.mouse.up();await p.waitForTimeout(110);await frames(p,2);if(d<1.6&&Math.abs(off)>.3)continue}
  if(Math.abs(off)<.7&&!down&&d>=1.6){await p.keyboard.down('KeyW');down=true;
   /* On a busy computer this loop may look only once a second, and a jog covers three metres in that time: the page itself lets go close to the mark, or once past it. */
   await p.evaluate(([x,z])=>{clearInterval(window.__letGo);window.__let=false;let n=1e9;window.__letGo=setInterval(()=>{const s=window.__livingEarth,d=Math.hypot(x-s.x,z-s.z);n=Math.min(n,d);if(d<1.5||d>n+.6){clearInterval(window.__letGo);window.__let=true;window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}))}},16)},[x,z])}
  else if(down&&await p.evaluate(()=>window.__let)){await p.keyboard.up('KeyW');down=false;await frames(p,2);continue}
  if(d<best-.05){best=d;stuck=0}else stuck++;
  if(d<1.6){// the last steps: walk slowly and let go on arrival, or once the distance stops closing
   if(down){await p.keyboard.up('KeyW');down=false}
   await p.keyboard.down('KeyZ');await p.keyboard.down('KeyW');
   await p.evaluate(()=>{window.__nearest=1e9});await p.waitForFunction(([x,z,r])=>{const s=window.__livingEarth,d=Math.hypot(x-s.x,z-s.z),n=window.__nearest;window.__nearest=Math.min(n,d);if(!(d<r||d>n+.05))return false;/* a player lets go on arriving, not when a busy browser gets round to it */window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}));return true},[x,z,near*.9],{timeout:1500*slow,polling:30}).catch(()=>{});
   await p.keyboard.up('KeyW');await p.keyboard.up('KeyZ');await p.waitForTimeout(110);await frames(p,2)}
  else await p.waitForTimeout(90)}}
 finally{await p.evaluate(()=>clearInterval(window.__letGo)).catch(()=>{});if(down)await p.keyboard.up('KeyW')}
}
const step=async(name,f)=>{const t=Date.now();try{await f();steps.push({name,ok:true,ms:Date.now()-t});console.log('PASS '+name)}catch(e){steps.push({name,ok:false,ms:Date.now()-t});throw e}};
const shot=(p,n)=>p.screenshot({path:join(out,'seed-'+n+'.png'),timeout:120000});
const key=x=>'lemuria:living-earth:v1:'+x.who.session.user.id;
const saved=x=>x.page.evaluate(k=>JSON.parse(localStorage.getItem(k)??'null'),key(x));
const has=(x,k,ms=30000)=>until(x.page,([id,k])=>Boolean(JSON.parse(localStorage.getItem(id)??'{}').progress?.['seed-of-tomorrow']?.[k]?.length),[key(x),k],ms);
const press=async(p,k)=>{await card(p);await p.keyboard.press(k,{delay:70});await p.waitForTimeout(220)};
const journal=async p=>(await ui.open(p,'journey','done','genesis')).locator('[data-mission=seed-of-tomorrow]');
const closeMenu=async p=>{await ui.show(p,'hud');await playing(p)};
const travelGarden=async p=>{/* a side mission's card may open over the page: put it away and choose again */for(let n=0;;n++){try{await card(p);await (await ui.open(p,'map','places','whole')).getByRole('button',{name:'Go to Garden'}).first().click({timeout:6000});break}catch(e){if(n>4)throw e}}await closeMenu(p);await frames(p,2);await until(p,()=>window.__livingEarth?.arrived,null,60000)};
const point=i=>[G.x-6+4*(i%4),G.z+(i<4?-3.9:3.9)];
const bed=async(p,i)=>{const [x,z]=point(i);await walk(p,[x,z+(i<4?-.35:.35)],.55);await walk(p,[x,z],.45)};
const tool=async(p,name)=>{await card(p);await p.getByRole('group',{name:'Garden tools'}).getByRole('button',{name,exact:true}).click();await until(p,()=>document.querySelector('main.earth')?.dataset.use==='bed',null,30000);await press(p,'KeyE')};
const rest=async x=>{const p=x.page;/* up to the bench from the beds, no nearer than needed: on slow frames a last step could end behind it */await walk(p,[G.x+.2,G.z+5.2],.8);for(const near of [1.2,.8,.5]){await walk(p,[G.x+.2,G.z+6.6],near);/* one more step if the bench is not in reach yet */if(await until(p,()=>document.querySelector('main.earth')?.dataset.use==='station',null,near>.5?2500:25000).then(()=>true,e=>{if(near>.5)return false;throw e}))break}const d=(await saved(x)).garden.day;await press(p,'KeyE');await until(p,([k,d])=>JSON.parse(localStorage.getItem(k)??'{}').garden?.day>d,[key(x),d])};
/** Playing again: a side mission may be finished at any moment, and its card waits for the player. */
const onLand=async p=>{for(let n=0;n<40;n++){await card(p);if(await p.evaluate(()=>window.__lemuriaMenu?.part==='hud'&&!window.__lemuriaMenu.over))return;await p.waitForTimeout(500)}await playing(p)};
const personal=async(x,choices)=>{
 const p=x.page,row=await journal(p);await row.locator('summary').click();await row.getByRole('button',{name:'Follow this mission'}).click();await closeMenu(p);await travelGarden(p);
 let i=null;for(const k of choices){await bed(p,k);await press(p,'KeyN');if(await has(x,'survey',3500).then(()=>true,()=>false)){i=Number((await saved(x)).progress['seed-of-tomorrow'].survey[0].slice(4));break}}
 assert.notEqual(i,null,'No suitable modeled practice bed found');await bed(p,i);
 await tool(p,'Compost');await has(x,'compost');await tool(p,'Mulch');await has(x,'mulch');
 for(let n=0;n<5;n++){const s=await saved(x);if(s.progress['seed-of-tomorrow'].water)break;if(s.garden.beds[i].water>.4){await rest(x);await bed(p,i);continue}await tool(p,'Water');if(await has(x,'water',4000).then(()=>true,()=>false))break}
 await has(x,'water');await p.getByRole('combobox',{name:/^Seed/}).selectOption('sage');await tool(p,'Plant');await has(x,'plant');await shot(p,x.tag+'-planted');
 await rest(x);await bed(p,i);await press(p,'KeyN');await has(x,'observe');const s=await saved(x);assert.equal(s.garden.beds[i].crop,'sage');assert.ok(s.garden.beds[i].growth>0);assert.equal(Object.keys(s.progress['seed-of-tomorrow']).length,6);await card(p);await shot(p,x.tag+'-grown');return i;
};
const req=async(path,body,token=ANON,method='POST',prefer='return=representation')=>{
 const r=await fetch(API+'/rest/v1/'+path,{method,headers:{apikey:token===ADMIN?ADMIN:ANON,authorization:'Bearer '+token,'content-type':'application/json',prefer},...(body===undefined?{}:{body:JSON.stringify(body)})});
 const t=await r.text();let data=null;try{data=t?JSON.parse(t):null}catch{throw Error('Non-JSON fixture response '+r.status)}
 return {status:r.status,data};
};
const must=r=>{assert.ok(r.status>=200&&r.status<300,'Fixture request failed: '+r.status+' '+String(r.data?.message??''));return r.data};
const rpc=async(who,name,body={})=>must(await req('rpc/'+name,body,who.session.access_token));
const deny=async(who,name,body={})=>assert.ok((await req('rpc/'+name,body,who.session.access_token)).status>=400,name+' must deny');
const held=async(who)=>(await rpc(who,'lemuria_resume_v1')).saves.find(s=>s.slot==='auto')??null;
const mark=s=>s?.save?.progress?.activities?.['earth-seed-of-tomorrow'];
const poll=async(f,label)=>{for(let n=0;n<80;n++){const v=await f();if(v)return v;await new Promise(r=>setTimeout(r,1000))}throw Error(label)};
const role=async(who,r)=>must(await req('roles?on_conflict=user_id',{user_id:who.session.user.id,role:r},ADMIN,'POST','resolution=merge-duplicates,return=representation'));
const seed=JSON.parse(readFileSync(join(process.env.PLAYGROUND_DIR,'docs/missions/mission-seed.v3.json'),'utf8')).missions.find(m=>m.id==='soil-01'&&m.version===1);
assert.equal(seed.status,'draft');
const ref={id:'soil-01',version:1},filter='missions?id=eq.soil-01&version=eq.1';
let A,B,steward,admin,outsider,room;
let failure=null;
try{
 await step('create two separate authenticated browser sessions and independent fixture reviewers',async()=>{
  [A,B,steward,admin,outsider]=await Promise.all([player('seed-a',500,{errors,video:true,viewport:{width:1024,height:640}}),player('seed-b',1500,{errors,video:true,viewport:{width:1024,height:640}}),account('seed-steward'),account('seed-admin'),account('seed-outsider')]);devices.push(A,B);
  assert.equal(new Set([A.who,B.who,steward,admin,outsider].map(x=>x.session.user.id)).size,5);
  await role(steward,'steward');await role(admin,'admin');
  for(const x of [A,B]){await x.page.goto(site.base+'/worlds/living-earth',{waitUntil:'domcontentloaded'});await until(x.page,()=>window.__live?.home,null,60000);await land(x.page)}
 });
 await step('A completes native learning; B cannot inherit it',async()=>{
  facts.bedA=await personal(A,[5,6,4,7,1,2,0,3]);await poll(async()=>mark(await held(A.who)),'A completion did not reach cloud');
  assert.equal(mark(await held(B.who)),undefined);assert.equal((await saved(B))?.progress?.['seed-of-tomorrow'],undefined);
  assert.equal(mark(await held(outsider)),undefined);assert.equal((await rpc(A.who,'my_missions')).items.length,0);
 });
 await step('B completes independently; both account saves persist',async()=>{
  facts.bedB=await personal(B,[6,5,7,4,2,1,3,0]);await poll(async()=>mark(await held(B.who)),'B completion did not reach cloud');
  assert.deepEqual(mark(await held(A.who)),{round:1,attempts:1});assert.deepEqual(mark(await held(B.who)),{round:1,attempts:1});
  const a=await held(A.who);await deny(B.who,'lemuria_save_game_v1',{p_owner:A.who.session.user.id,p_slot:'auto',p_write:randomUUID(),p_expected:a.revision,p_save:a.save,p_device:randomUUID()});
 });
 await step('two accounts enter a real private shared world; outsider denied',async()=>{
  const [a,b]=[A.page,B.page];
  await a.evaluate(()=>window.__live.start({title:'Seed fixture garden',kind:'invited',guided:false}));await until(a,()=>window.__live.snap.shared?.code,null,60000);await onLand(a);
  const code=await a.evaluate(()=>window.__live.snap.shared.code);
  await b.evaluate(c=>window.__live.join({code:c},null),code);await onLand(b);
  await Promise.all([a,b].map(p=>until(p,()=>window.__live.snap.peers.length===1&&window.__live.snap.peers[0].place==='earth',null,60000)));
  room=await a.evaluate(()=>window.__live.snap.world);assert.equal(await b.evaluate(()=>window.__live.snap.world),room);
  await assert.rejects(()=>outsider.rpc('enter',{world:room}),/not available/i);
 });
 const tend=async(x,i,care)=>{
  const p=x.page,px=G.x-7+2*i,pz=G.z-8.5;
  // Use native travel then actual walk and hand action. No direct mutation of shared beds.
  await walk(p,[px,pz+1.15],.65,60000);await until(p,()=>document.querySelector('main.earth')?.dataset.use==='shared',null,30000);
  await ui.offered(p,new RegExp('Tend shared bed '+(i+1)),30000);await p.waitForTimeout(900);await press(p,'KeyE');
  await until(p,([i,care])=>window.__live.snap.shared?.beds.some(b=>b.bed===i&&b.care>=care),[i,care],30000);
 };
 await step('native shared garden: A plants, B tends; server completes only after cooperation',async()=>{
  await Promise.all([A,B].map(async x=>{await travelGarden(x.page);await x.page.getByRole('combobox',{name:/^Seed/}).selectOption('sage')}));
  for(let i=0;i<4;i++){await tend(A,i,0);await tend(A,i,1)}
  assert.equal(await A.page.evaluate(()=>window.__live.snap.shared.done.includes('garden')),false);await shot(A.page,'shared-planted');
  for(let i=0;i<4;i++)await tend(B,i,2);
  await Promise.all([A,B].map(x=>until(x.page,()=>window.__live.snap.shared.done.includes('garden'),null,30000)));
  const states=await Promise.all([A,B].map(x=>x.page.evaluate(()=>({beds:window.__live.snap.shared.beds,done:window.__live.snap.shared.done,keepsakes:window.__live.snap.shared.keepsakes}))));
  assert.deepEqual(states[0],states[1]);assert.equal(states[0].beds.filter(b=>b.care>=2).length,4);assert.ok(states[0].keepsakes.includes('garden'));facts.sharedBeds=4;
  await shot(A.page,'shared-complete-a');await shot(B.page,'shared-complete-b');
 });
 const fieldCheck=async(x,state)=>{const row=await journal(x.page);if(!await row.locator('details').evaluate(e=>e.open))await row.locator('summary').click();const field=row.getByTestId('seed-field-path');await field.getByRole('button',{name:'Check authorized soil mission'}).click();await field.locator('[data-state="'+state+'"]').waitFor({timeout:30000});return field};
 await step('draft is blocked; participant cannot authorize or accept it',async()=>{
  const m=seed;
  must(await req('missions',{id:m.id,version:m.version,status:'draft',title:m.title,category:m.category,difficulty:m.difficulty,expected_minutes:m.expectedMinutes,xp:m.xp,steps:m.steps,success_criteria:m.successCriteria,evidence_requirements:m.evidenceRequirements,safety_notes:m.safetyNotes,required_permissions:m.requiredPermissions,accessibility_notes:m.accessibilityNotes,region_scope:m.regionScope},steward.session.access_token));
  await fieldCheck(A,'blocked');await deny(A.who,'accept_mission',{p_ref:ref,p_key:randomUUID()});
  await req(filter,{status:'published',capacity:2,ends_at:'2099-01-01T00:00:00Z'},A.who.session.access_token,'PATCH');
  assert.equal(await rpc(A.who,'get_mission',{p_ref:ref}),null);
  await deny(A.who,'set_community_mission',{p_node:'lemuria',p_mission:'soil-01',p_version:1,p_link:true});
  await shot(A.page,'field-blocked');
 });
 await step('independent steward publishes; separate admin links; both see approved pathway',async()=>{
  const changed=must(await req(filter,{status:'published',capacity:2,ends_at:'2099-01-01T00:00:00Z'},steward.session.access_token,'PATCH'));assert.equal(changed[0].status,'published');
  // Only a synthetic community in this disposable database, never physical site approval.
  must(await req('nodes?on_conflict=id',{id:'lemuria',name:'Lemuria fixture community',region:'north-america',source_url:'https://example.test/fixture',description:'Synthetic isolated acceptance node, no land permission',node_type:'community',status:'verified',public_opt_in:true,consent_confirmed:true,verification_confirmed:true},admin.session.access_token,'POST','resolution=merge-duplicates,return=representation'));
  assert.deepEqual(await rpc(A.who,'community_missions',{p_node:'lemuria'}),[]);
  await rpc(admin,'set_community_mission',{p_node:'lemuria',p_mission:'soil-01',p_version:1,p_link:true});
  for(const x of [A,B]){const f=await fieldCheck(x,'published');await f.getByText(/no Black Mountain Ranch access is authorized/i).waitFor();if(process.env.SEED_FIXTURE_ORIGIN){const href=await f.getByRole('link',{name:'Open approved mission on Playground'}).getAttribute('href');assert.equal(href,process.env.SEED_FIXTURE_ORIGIN+'/missions/soil-01?version=1')}await shot(x.page,x.tag+'-field-ready')}
 });
 await step('optional acceptance remains in Playground; simulated evidence is not verified work',async()=>{
  const a=await rpc(A.who,'accept_mission',{p_ref:ref,p_key:randomUUID()}),b=await rpc(B.who,'accept_mission',{p_ref:ref,p_key:randomUUID()});
  assert.notEqual(a.instanceId,b.instanceId);assert.equal(a.state,'accepted');assert.equal(b.state,'accepted');
  await deny(B.who,'stage_text',{p_instance:a.instanceId,p_revision:0,p_text:'Synthetic fixture cross-account attempt, no field work.'});
  const e=await rpc(A.who,'stage_text',{p_instance:a.instanceId,p_revision:0,p_text:'SYNTHETIC TEST ONLY: simulated garden, no physical soil observation, no landholder permission or real planting.'});
  const s=await rpc(A.who,'submit_evidence',{p_instance:a.instanceId,p_revision:0,p_evidence:[e],p_key:randomUUID()});assert.equal(s.state,'submitted');
  await deny(A.who,'review_contribution',{p_instance:a.instanceId,p_revision:s.revision,p_decision:'verified',p_reason:'self review denied'});
  await deny(admin,'assign_review',{p_instance:a.instanceId,p_reviewer:A.who.session.user.id});
  await rpc(admin,'assign_review',{p_instance:a.instanceId,p_reviewer:steward.session.user.id});
  const r=await rpc(steward,'review_contribution',{p_instance:a.instanceId,p_revision:s.revision,p_decision:'rejected',p_reason:'Fixture only; no physical observations or site permission.'});assert.equal(r.state,'rejected');
  for(const x of [A,B]){const own=must(await req('verified_contributions?select=instance_id',undefined,x.who.session.access_token,'GET'));assert.deepEqual(own,[])}
  facts.realImpactVerified=false;
 });
 await step('reload both independent accounts; server room and personal completion survive',async()=>{
  for(const x of [A,B]){await closeMenu(x.page);await x.page.reload({waitUntil:'domcontentloaded'});await land(x.page);assert.deepEqual(mark(await held(x.who)),{round:1,attempts:1});await until(x.page,k=>Boolean(JSON.parse(localStorage.getItem(k)??'{}').progress?.['seed-of-tomorrow']?.observe?.length),key(x),60000);await until(x.page,w=>window.__live.snap.world===w&&window.__live.snap.shared?.done.includes('garden'),room,60000);await shot(x.page,x.tag+'-resumed')}
 });
}catch(e){failure=String(e.message).slice(0,500);console.error('FAIL seed acceptance: '+failure)}
finally{
 for(const x of devices){const v=x.page.video();try{await x.context.close();if(v){const p=await v.path();videos.push({player:x.tag,bytes:statSync(p).size,sha256:createHash('sha256').update(readFileSync(p)).digest('hex')})}}catch(e){failure??='recording finalization failed: '+String(e.message).slice(0,200)}await x.browser.close().catch(()=>{})}
 site.close();const result={...facts,steps,videos,pageErrors:errors.length,failure,passed:!failure&&errors.length===0&&steps.length===9&&videos.length===2&&videos.every(v=>v.bytes>1000)};
 // Note: no session IDs, email, room codes, or raw video in public logs.
 writeFileSync(join(out,'seed-acceptance.json'),JSON.stringify(result,null,2));console.log('SEED_ACCEPTANCE '+JSON.stringify(result));if(!result.passed)process.exitCode=1;
}
