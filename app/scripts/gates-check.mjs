// The gates of the fantasy worlds, in the built app: from Living Earth through a gate with real keys, something done there, and
// back out in front of the same gate, with it still done.
//   npm run build && node scripts/gates-check.mjs [infinite-dream|celestial|star-calendar|lyra]   PHONE=1  OUT=<folder>  DIST=<folder>  FILM=1
import {createServer} from 'node:http';
import {existsSync,mkdirSync,createReadStream,statSync} from 'node:fs';
import {extname,join,normalize,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
const app=fileURLToPath(new URL('..',import.meta.url)),dist=process.env.DIST??join(app,'dist'),out=process.env.OUT??join(app,'test-results/gates'),phone=!!process.env.PHONE,id=process.argv[2]??'infinite-dream';mkdirSync(out,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.wasm':'application/wasm','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml'};
const server=createServer((q,r)=>{const path=decodeURIComponent(new URL(q.url,'http://x').pathname);let f=normalize(join(dist,path));if(!f.startsWith(dist+sep)||!existsSync(f)||statSync(f).isDirectory()){if(extname(path)){r.writeHead(404);r.end();return}f=join(dist,'index.html')}r.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'});createReadStream(f).pipe(r)});
await new Promise(k=>server.listen(0,k));const base='http://localhost:'+server.address().port;
/** What each world does once inside, and how it says that it stands there. */
const W={
 'infinite-dream':{key:'lemuria-infinite-dream-v1',at:[-34,36],in:()=>{const d=document.querySelector('[data-page=infinite-dream]')?.dream;return d?.started!==undefined&&!!d.place&&!d.ui.startB.disabled&&(window.w=d,true)},
  play:()=>{const d=window.w;d.ui.start();d.save.done.add('H1');d.keep()},kept:s=>s.done?.includes('H1'),done:()=>window.w.save.done.has('H1'),leave:()=>{const press=t=>[...window.w.ui.root.querySelectorAll('button')].find(b=>b.textContent.startsWith(t)).click();press('Leave');press('Back to Lemuria')},says:/1 of 29 missions done/},
 celestial:{key:'lemuria.celestial.v1',at:[-10,72],in:()=>{const g=[...document.querySelectorAll('div')].find(d=>d.celestial)?.celestial;return!!g?.world()&&!document.querySelector('.cel-go')?.disabled&&(window.w=g,true)},
  play:()=>{document.querySelector('.cel-go').click();window.w.S.open=1},kept:s=>s.gate===1,done:()=>window.w.S.open===1,leave:()=>{window.w.ui.menu(window.w.save.settings,{earned:false,tabs:null,gate:1});document.querySelector('[data-leave]').click()},says:/1 of 12 gates done/},
 'star-calendar':{key:'lemuria.star-calendar.v1',at:[-38,54],in:()=>{const g=[...document.querySelectorAll('div')].find(d=>d.starCalendar)?.starCalendar;return!!g&&(window.w=g,true)},
  play:()=>{const g=window.w;g.act('start');for(const a of ['gate.stela1','gate.stela2','gate.stela3'])g.press(a)},kept:s=>s.shared?.facts?.length>0,done:()=>window.w.shared.facts.length>0,leave:()=>{window.w.act('journal');window.w.hud.show(false);window.__lemuriaMenu.show('map','travel','lsc-home');[...window.__lemuriaMenu.root.querySelectorAll('button,[role=option]')].find(b=>/^Go back/.test(b.textContent.trim())).click()},says:/missions done|green with age/},
 lyra:{key:'lemuria:lyra:v1',at:[-18,54],back:{lyra:{back:true,tabs:false,keys:0}},in:()=>{const g=[...document.querySelectorAll('.lyra,div')].find(d=>d.lyra)?.lyra;return!!g&&g.S.mode!=='title'&&(window.w=g,true)},
  play:()=>{const g=window.w;g.act('use');g.save.done=5;g.save.step=0;g.save.marks=[]},kept:s=>s.done===5,done:()=>window.w.save.done===5,leave:()=>window.w.leave(),says:/1 of 7 keys/},
}[id];
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']}),view=phone?{width:390,height:844}:{width:1100,height:680};
const c=await browser.newContext({viewport:view,hasTouch:phone,isMobile:phone,deviceScaleFactor:1,...(process.env.FILM?{recordVideo:{dir:out,size:view}}:{})});await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
const p=await c.newPage();p.setDefaultTimeout(150000);let bad=0;const errors=[],ok=(v,m,more='')=>{console.log((v?'ok    ':'FAIL  ')+m+(more?': '+more:''));if(!v)bad++};
p.on('pageerror',e=>errors.push(e.message.slice(0,240)));p.on('console',m=>{if(m.type()==='error'&&!/net::|favicon|WebGL|GPU stall|context lost/i.test(m.text()))errors.push(m.text().slice(0,240))});
const until=(f,a)=>p.waitForFunction(f,a,{polling:100}),shot=n=>p.screenshot({path:join(out,`${id}-${phone?'phone':'pc'}-${n}.png`),timeout:120000}).catch(e=>console.log('no picture '+n+' '+e.message.slice(0,60)));
/** Waits: the land sets its report anew while it mounts. */
const earth=async()=>(await until(()=>{const s=window.__livingEarth;return s&&{x:s.x,z:s.z,yaw:s.yaw}})).jsonValue();
const stands=async()=>{await until(()=>window.__lemuriaMenu&&document.querySelector('main.earth[data-playing]'));if(await p.getByTestId('tale-intro').count())await p.getByRole('option',{name:'Skip the prologue'}).click();await until(()=>window.__livingEarth?.arrived);await until(()=>window.__lemuriaMenu.part==='hud'&&!window.__lemuriaMenu.over)};
const prompt=()=>p.evaluate(()=>window.__lemuriaMenu.root.querySelector('.prompt:not([hidden])')?.textContent??'');
const use=()=>phone?p.evaluate(()=>window.__lemuriaMenu.root.querySelector('.prompt').click()):p.keyboard.press('KeyE');
const away=async()=>{const s=await earth();return Math.hypot(s.x-W.at[0],s.z-W.at[1])};
/** Steers to the gate the way a person does and stops when the game offers it. */
const toGate=async()=>{
 if(phone){/* it lies behind whoever has just come out */const t=await c.newCDPSession(p),finger=(type,...at)=>t.send('Input.dispatchTouchEvent',{type,touchPoints:at.map(([x,y])=>({x,y,id:1}))});for(let n=0;n<60&&!/Enter /.test(await prompt());n++){/* short pulls: a slow machine must not carry the walker through and out behind */await finger('touchStart',[90,640]);for(let y=656;y<=720;y+=16)await finger('touchMove',[90,y]);await p.waitForTimeout(250);await finger('touchEnd');await p.waitForTimeout(350)}return}
 const end=Date.now()+90000;let down=false;while(!/^.*Enter /.test(await prompt())){if(Date.now()>end)break;const s=await earth(),want=Math.atan2(s.x-W.at[0],s.z-W.at[1]),off=Math.atan2(Math.sin(s.yaw-want),Math.cos(s.yaw-want)),cx=view.width/2,cy=view.height*.42;
 if(Math.abs(off)>.09){if(down){await p.keyboard.up('KeyW');down=false}const px=Math.max(-cx*.8,Math.min(cx*.8,off/.0044));await p.mouse.move(cx,cy);await p.mouse.down();await p.mouse.move(cx+px,cy);await p.mouse.up()}else if(!down){await p.keyboard.down('KeyW');down=true}await p.waitForTimeout(90)}if(down)await p.keyboard.up('KeyW')};
try{
 await p.goto(base+'/sign-in');await p.evaluate(usr=>history.replaceState({usr,key:'gatechk',idx:0},'','/worlds/living-earth'),W.back??{gate:{back:id}});await p.reload();await stands();
 ok(await away()<9,'stands in front of the gate',(await away()).toFixed(1)+' m');await shot('1-gate');
 await toGate();const first=await prompt();ok(/Enter/.test(first),'the gate is offered',first);await shot('1b-up-close');await use();await until(W.in);ok(true,'the world stands');await p.evaluate(W.play);await p.waitForTimeout(phone?4000:7000);await shot('2-world');if(process.env.FILM&&!phone){await p.keyboard.down('KeyW');await p.waitForTimeout(14000);await p.keyboard.up('KeyW')}
 if(phone){ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'nothing scrolls sideways');
  const over=await p.evaluate(()=>{const see=e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&getComputedStyle(e).visibility!=='hidden'?r:null},menu=[...window.__lemuriaMenu.root.querySelectorAll('#hud .open')].map(see).find(Boolean);return menu?[...document.querySelectorAll('.cel-hands button,.lsc-keys button')].filter(e=>{const r=see(e);return r&&r.left<menu.right&&r.right>menu.left&&r.top<menu.bottom&&r.bottom>menu.top}).map(e=>e.textContent):['the menu button was not found']});if(/celestial|star/.test(id))ok(!over.length,'the menu button lies on no thumb button',over.join())}
 await p.evaluate(W.leave);await until(()=>location.pathname==='/worlds/living-earth');await stands();ok(await away()<9,'is back in front of the same gate',(await away()).toFixed(1)+' m');
 const save=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)??'{}'),W.key);ok(W.kept(save),'what was done is kept');await toGate();const second=await prompt();ok(W.says.test(second),'the gate says how far the story is',second);await shot('3-back');
 await use();await until(W.in);ok(await p.evaluate(W.done),'and it is still done inside');
}catch(e){ok(false,'the journey ends',String(e.message).slice(0,300));await shot('fail')}
ok(!errors.length,'no page errors',[...new Set(errors)].slice(0,4).join(' | '));await c.close();await browser.close();server.close();process.exit(bad?1:0);
