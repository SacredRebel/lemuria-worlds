// Pictures of Lyra, the same list for Mark's original and for ours. node lab/lyra-look.mjs <label> <pc|phone>
import {open,pic,wait,base,done,info,ok} from './kit.mjs';
const [label,size]=process.argv.slice(2),n=k=>`${label}-lyra-${size}-${k}`;
const save=(o={})=>({v:1,done:0,step:0,marks:[],side:{},read:[],realm:'aurelia',at:null,form:'lyran',dye:0,rooms:Array(9).fill(0),...o,settings:{quality:size==='pc'?'desktop':'mobile',volume:.5,music:.5,look:1,invert:false,calm:false,fps:false,...o.settings}});
const start=async(o,fresh)=>{const p=await open(size,([k,v])=>{if(!sessionStorage.x){sessionStorage.x=1;if(v)localStorage.setItem(k,v)}},['lemuria:lyra:v1',o?JSON.stringify(save(o)):'']);await p.goto(base+'/worlds/lyra');return p};
const game=p=>p.waitForFunction(()=>{const e=[...document.querySelectorAll('.lyra')].find(e=>e.lyra);return e?.lyra&&(window.__g=e.lyra)},null,{timeout:240000});
// Between pictures nothing is drawn: a computer without a graphics card would need a minute for a second of play.
const calm=async(p,ms=2500)=>{await p.evaluate(s=>{const g=window.__g;if(!g||window.__lemuriaMenu?.open)return;g.rest(true);for(let i=0;i<s*30;i++)g.step(1/30);g.draw()},ms/1000);await wait(700)};
try{
 // The film at the very first visit, with the title.
 let p=await start(null);await p.waitForFunction(()=>window.__lemuriaMenu?.part==='hud',null,{timeout:120000}).catch(()=>{});await pic(p,n('loading'));await game(p);await calm(p,1500);
 for(let i=0;i<4;i++){await pic(p,n('film-'+i));await calm(p,3000)}await p.evaluate(()=>window.__g.act('use'));await calm(p,3500);await pic(p,n('walking'));
 info(n('hud'),await p.evaluate(()=>{const r=window.__lemuriaMenu.root;return[...r.querySelectorAll('#hud button')].filter(b=>b.getClientRects().length).map(b=>{const q=b.getBoundingClientRect();return[b.textContent.trim(),Math.round(q.x),Math.round(q.y),Math.round(q.width),Math.round(q.height),b.scrollWidth>b.clientWidth+1]})}));
 const cv=await p.evaluate(()=>window.__lemuriaMenu.root.querySelector('.mini canvas')?.toDataURL('image/png')??null);if(cv)console.log('PICTURE '+n('mini').replace(/$/,'')+' '+cv.split(',')[1]);
 // The menu, page by page, as it opens and every tab.
 await p.keyboard.press('Tab').catch(()=>{});await calm(p,1500);await pic(p,n('menu-first'));
 for(const part of['map','journey','character','worlds','settings']){const tabs=await p.evaluate(q=>{const m=window.__lemuriaMenu;m.show(q);return[...m.root.querySelectorAll('.sub [data-sub]')].map(b=>b.dataset.sub)},part);for(const t of tabs.length?tabs:['']){await p.evaluate(([a,b])=>window.__lemuriaMenu.show(a,b||undefined),[part,t]);await calm(p,900);await pic(p,n('menu-'+part+(t?'-'+t:'')))}}
 await p.evaluate(()=>window.__lemuriaMenu.show('circle'));await calm(p,1200);await pic(p,n('menu-circle'));await p.evaluate(()=>window.__lemuriaMenu.show('hud'));await calm(p,1500);
 // Cards: talk, read, rings, star map, mirror, bells
 const at=async(name,x,y,z,again=0)=>{await p.evaluate(([x,y,z])=>{window.__g.close();window.__g.put({x,y,z},0)},[x,y,z]);await calm(p,1800);const o=await p.evaluate(()=>window.__g.offer()?.label??'');info(n('offer-'+name),o);await pic(p,n('at-'+name));await p.evaluate(()=>window.__g.act('use'));await calm(p,1200);await pic(p,n('card-'+name));for(let i=0;i<again;i++){await p.evaluate(()=>document.querySelector('.ly-card button.go')?.click());await calm(p,700)}if(again)await pic(p,n('card-'+name+'-last'));await p.evaluate(()=>window.__g.close())};
 await at('talk',3.4,.35,200);await at('mirror-or-near',0,.35,200);
 await p.evaluate(()=>window.__g.act('map'));await calm(p,900);await pic(p,n('card-map'));await p.evaluate(()=>window.__g.close());await p.evaluate(()=>window.__g.act('form'));await calm(p,900);await pic(p,n('card-form'));await p.evaluate(()=>window.__g.close());
 await at('talk-long',3.4,.35,200,2);
 await p.context().close();
 // Later in the story: the rings, the bells, every world, all forms open.
 p=await start({done:22,step:0,settings:{calm:true}});await game(p);await calm(p,4000);await pic(p,n('later'));
 const tab=await p.evaluate(()=>{const g=window.__g;return g.place?1:0});void tab;
 for(const[name,x,y,z]of[['rings',0,.45,-182.5],['throne',112,.45,-150],['plaza',0,.12,-28],['bridge',0,1.8,36],['market',-58,.12,113],['observatory',190,9.45,-189],['below',-139,-14.98,-213],['sanctuary',0,16.3,-309]]){await p.evaluate(([x,y,z])=>{window.__g.close();window.__g.put({x,y,z},Math.PI)},[x,y,z]);await calm(p,2500);await pic(p,n('at-'+name));if(name==='rings'){await p.evaluate(()=>window.__g.act('use'));await calm(p,900);await pic(p,n('card-rings'));await p.evaluate(()=>window.__g.close())}}
 await p.evaluate(()=>{window.__g.save.done=31;window.__g.save.step=0});for(const r of['arcturus','pleiades','aerie','sirius','moon','sun']){await p.evaluate(async r=>{await window.__g.travel(r)},r);await calm(p,4500);await pic(p,n('realm-'+r));if(r==='arcturus'){await p.evaluate(()=>window.__g.put({x:-22,y:1.5,z:-20},0));await calm(p,2000);await p.evaluate(()=>window.__g.act('use'));await calm(p,900);await pic(p,n('card-bells'));await p.evaluate(()=>window.__g.close())}}
 await p.context().close();
}catch(e){ok(false,'stopped: '+e.message.split('\n')[0]+' '+(e.stack??'').split('\n').slice(1,3).join('|'))}
ok(true,'done');await done();
