import assert from 'node:assert/strict';
import {openPanel,panel,playing,until} from './harness.mjs';
import * as ui from '../menu-kit.mjs';

export const person=async(q,name)=>{await openPanel(q,'People');const li=panel(q).locator(`[data-peer="${name}"]`);await li.waitFor();if(await li.locator('.live-person').getAttribute('aria-expanded')!=='true')await li.locator('.live-person').click();return li};

/** Two authenticated pages. Each tends two distinct beds using the game's hand action. */
export async function sharedGarden(m,p,shot){
 const both=f=>Promise.all([f(m),f(p)]);
  await openPanel(m,'Do together');await m.getByText('Grow a shared garden').click();await m.locator('[data-activity=garden]').getByRole('button',{name:'Go there'}).click();await openPanel(p,'People');const li=await person(p,'Mark');await until(m,()=>window.__livingEarth?.arrived&&window.__live.me().place==='earth',null,60000);await until(p,()=>window.__live.snap.peers[0]?.place==='earth');await li.getByRole('button',{name:'Go to Mark'}).click();await until(p,()=>window.__livingEarth?.arrived&&window.__live.me().place==='earth',null,60000);await both(playing);
  // Travel lands a couple of metres off, facing the bed; the rest is walking up and pressing E, as a player would.
  const bed=async(q,i)=>{const label='Tend shared bed '+(i+1),still=()=>until(q,()=>window.__live.me().speed<.05),/* Judged only once the body has come to rest: on slow pictures it glides on past the key, to the next bed. */offered=async()=>{if(!(await ui.offer(q)).includes(label))return false;await still();const f=await q.evaluate(()=>window.__livingEarth.frames);await until(q,f=>window.__livingEarth?.frames>=f+2,f);return(await ui.offer(q)).includes(label)};
   // At a few frames a second one press can step past the bed; then travel back and walk up again.
   for(let tries=0;tries<4&&!await offered();tries++){await q.evaluate(n=>window.__live.travel({place:'earth',x:19+2*n,z:-54.5,label:'bed '+(n+1)}),i);await until(q,([n])=>window.__livingEarth.arrived&&Math.hypot(window.__live.me().x-19-2*n,window.__live.me().z+54.5)<3,[i]);
   for(let n=0;n<14&&!await offered();n++){await q.keyboard.press('KeyW',{delay:Math.max(90,1300/(await q.evaluate(()=>window.__livingEarth.fps)||10))});await q.waitForTimeout(260)}}assert.ok(await offered(),'bed '+(i+1)+' not offered');
   for(let n=0;n<3;n++){const care=()=>q.evaluate(k=>window.__live.snap.shared.beds.find(b=>b.bed===k)?.care??-1,i),was=await care();await q.keyboard.press('KeyE',{delay:70});await until(q,([k,w])=>(window.__live.snap.shared.beds.find(b=>b.bed===k)?.care??-1)>w,[i,was]).catch(async()=>{throw Error('bed '+(i+1)+' press '+(n+1)+' not counted. On screen: '+(await q.locator('[role=status]').allInnerTexts()).filter(Boolean).join(' | ').slice(0,400))});await q.waitForTimeout(800)}};// the server takes one tend every 0.7 s
  await Promise.all([(async()=>{await bed(m,0);await bed(m,2)})(),(async()=>{await bed(p,5);await bed(p,7)})()]);
  assert.notEqual(await p.evaluate(()=>window.__live.me().act),'sit');await shot(m,'shared-garden');
  await both(q=>until(q,()=>window.__live.snap.shared.done.includes('garden')));
}
