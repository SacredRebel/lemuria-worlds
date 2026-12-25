// Lab only: the character studio's movements, again and again, with what the page shows when one does not play.
import {chromium} from 'playwright';
const clips=['Idle','Walk','Run','Wave','HeartGreeting','Meditation','Dance','Sit','Speak','Gesture','Listen','Smile','Blink'],base='http://localhost:4173';
const b=await chromium.launch({args:JSON.parse(process.env.ARGS)}),t0=Date.now(),say=(...a)=>console.log(((Date.now()-t0)/1000).toFixed(1),...a);
let bad=0;const deadline=t0+20*60000;
for(let round=0;Date.now()<deadline&&round<6;round++){
 const c=await b.newContext({viewport:{width:1366,height:900}});await c.addInitScript(()=>{if(!localStorage.getItem('lemuria-look-v1'))localStorage.setItem('lemuria-look-v1','feminine');let n=0;window.__frames=()=>n;const f=()=>{n++;requestAnimationFrame(f)};requestAnimationFrame(f);window.__born=[];new MutationObserver(l=>{for(const r of l)for(const [k,s]of[['+',r.addedNodes],['-',r.removedNodes]])for(const e of s){if(e.nodeType!==1)continue;const q=e.matches('[data-testid="avatar-stage"]')?e:e.querySelector('[data-testid="avatar-stage"]');if(q)window.__born.push(k+Math.round(performance.now()))}}).observe(document,{childList:true,subtree:true})});
 const p=await c.newPage();p.on('pageerror',e=>say('PAGEERROR',e.message));
 const go=async()=>{await p.goto(base+'/avatar',{waitUntil:'networkidle',timeout:150000});await p.getByTestId('avatar-loaded-model').waitFor({timeout:150000})};
 await go();
 for(const id of['feminine','masculine']){const model='lemurian-linen-'+id+'.glb';
  await p.getByLabel('Lemurian linen · '+id).click();await p.getByTestId('avatar-loaded-model').filter({hasText:model}).waitFor({timeout:150000});
  await p.waitForFunction(m=>['[data-testid="avatar-stage"] canvas','.nm-hero canvas'].every(q=>document.querySelector(q)?.dataset.renderedAvatar===m),model,{timeout:150000});
  for(const clip of clips){const at=Date.now(),button=p.locator('.nm-read:visible').getByRole('button',{name:clip,exact:true});await button.click();const pressed=await button.getAttribute('aria-pressed');
   const ok=await p.waitForFunction(({model,clip})=>{const d=document.querySelector('[data-testid="avatar-stage"] canvas')?.dataset;return d?.renderedAvatar===model&&d.renderedClip===clip&&Number(d.renderedClipTime)>0&&d.renderedPoseChanged==='true'},{model,clip},{timeout:60000}).then(()=>1,()=>0);
   const s=await p.evaluate(()=>({now:Math.round(performance.now()),frames:window.__frames(),born:window.__born,pressed:[...document.querySelectorAll('[data-testid="avatar-stage"]~aside [aria-pressed=true]')].map(e=>e.textContent),d:{...document.querySelector('[data-testid="avatar-stage"] canvas')?.dataset},size:(r=>r&&[r.width,r.height,r.top])(document.querySelector('[data-testid="avatar-stage"]')?.getBoundingClientRect()),menu:window.__lemuriaMenu.part+'/'+window.__lemuriaMenu.tab+'/'+window.__lemuriaMenu.chosen,say:document.querySelector('[data-testid="avatar-loaded-model"]')?.textContent}));
   if(!ok){bad++;say('BAD',round,id,clip,'pressed then',pressed,JSON.stringify(s));await p.waitForTimeout(3000);say('  3 s later',JSON.stringify(await p.evaluate(()=>[window.__frames(),{...document.querySelector('[data-testid="avatar-stage"] canvas')?.dataset}])))}else say('ok',round,id,clip,Date.now()-at,'ms frames',s.frames,'stage',s.born.join(' '));}
  await p.reload({waitUntil:'networkidle'});await p.getByRole('link',{name:'Walk into the Sanctuary'}).click();await p.waitForURL('**/sanctuary');await p.waitForFunction(()=>document.querySelector('.nm-scene canvas')?.dataset.renderedAvatar,null,{timeout:200000}).catch(()=>say('sanctuary slow'));await go();}
 await c.close()}
say('bad',bad);await b.close();process.exit(bad?1:0);
