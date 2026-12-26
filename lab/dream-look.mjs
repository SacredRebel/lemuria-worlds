// Pictures of The Infinite Dream, the same list for the original and for ours. node lab/dream-look.mjs <label> <standalone|app> [pc|phone]
import {open,pic,wait,base,done,info,ok} from './kit.mjs';
const [label,where,only]=process.argv.slice(2);
for(const size of ['pc','phone']){if(only&&only!==size)continue;
 const p=await open(size,where==='app'?null:null);const n=k=>`${label}-${size}-${k}`;
 if(where==='app'){await p.goto(base+'/worlds/infinite-dream');await p.waitForFunction(()=>document.querySelector('[data-page=infinite-dream]')?.dream?.ui?.startB?.disabled===false,null,{timeout:200000});await p.evaluate(()=>{const d=window.__dream=document.querySelector('[data-page=infinite-dream]').dream;d.loop=()=>{};d.lab=true})}
 else{await p.goto(base+'/infinite-dream.html?test');await p.evaluate(()=>window.__booted)}
 await wait(500);const R=where==='app'?p.locator('[data-page=infinite-dream]'):p;
 const go=async(k,steps=8)=>{await p.evaluate(n=>{const d=window.__dream;for(let i=0;i<n;i++)d.step(.05);d.draw()},steps);await wait(120);await pic(p,n(k))};
 const sees=(sel)=>p.evaluate(s=>{const h=document.querySelector('[data-page=infinite-dream]'),r=h?.shadowRoot??document;return [...r.querySelectorAll(s)].map(e=>{const b=e.getBoundingClientRect(),c=getComputedStyle(e);return{t:(e.textContent||'').trim().slice(0,24),w:Math.round(b.width),h:Math.round(b.height),r:c.borderRadius,f:c.font.slice(0,60),bg:c.backgroundColor,col:c.color,m:c.margin}})},sel);
 await go('title');info(n('title-style'),await sees('.d-title h1,.d-title p,.d-title button'));
 await p.evaluate(()=>window.__dream.ui.start());await go('walking',14);info(n('hud-style'),await sees('.d-bar button,.d-place,.d-task strong,.d-task span'));
 for(const g of['map','book','settings','photo','help']){await p.evaluate(g=>window.__dream.ui.open(g),g);await wait(150);await pic(p,n('page-'+g));info(n(g+'-style'),(await sees('.d-panel h2,.d-panel h3,.d-panel button,.d-panel input,.d-panel select,.d-panel summary,.d-panel li,.d-panel dt,.d-panel dd,.d-panel small')).slice(0,14));
  if(await p.evaluate(()=>{const e=window.__dream.ui.panel;const more=e.scrollHeight>e.clientHeight+20;e.scrollTop=1e6;return more})){await wait(120);await pic(p,n('page-'+g+'-end'))}}
 await p.evaluate(async()=>{const d=window.__dream;await d.ui.photoPage;const b=[...d.ui.panel.querySelectorAll('button')];d.ui.close()});
 // near the tree: the gold action button; a toast; the passage; the breathing ring; every realm on arrival; riding
 await p.evaluate(()=>{const d=window.__dream,t=d.place.spots.tree[0];d.pos.set(t.x+1,d.place.height(t.x+1,t.z+2),t.z+2);d.vel.set(0,0,0)});await go('act');
 await p.evaluate(()=>window.__dream.ui.say('The tree knows you. The mushroom gate is open.'));await wait(700);await pic(p,n('toast'));
 await p.evaluate(()=>{const d=window.__dream;d.ui.passage('Unicorn Valley','Where courage grazes')});await wait(1100);await pic(p,n('passage'));await p.evaluate(()=>window.__dream.ui.arrive());
 for(const r of['mushroom','unicorn','fractal','jungle','crystal','fairytale','temple']){await p.evaluate(async r=>{const d=window.__dream;d.settings.wander=true;d.ui.toast.classList.remove('on');await d.go(r)},r);await go('realm-'+r,10)}
 await p.evaluate(async()=>{const d=window.__dream;await d.go('unicorn');d.save.ride=true;d.ride()});await go('riding',10);
 await p.evaluate(()=>{window.__dream.ui.breathe(.3)});await wait(100);await pic(p,n('breath'));
 await p.context().close()}
ok(true,'pictures taken');await done();
