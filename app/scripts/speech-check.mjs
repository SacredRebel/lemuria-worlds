// Conversations in Living Earth, as a player has them: the prologue, then all eight neighbours to the end of what they say, by keys
// on a computer and by touch on a phone, upright and on its side. Every page of words is measured: nothing off the screen, nothing
// cut, nothing over anything else, no letter under 13 px; no address change and no new tab. Esc leaves and the player can walk.
// Usage (after `npm run assets && npm run build`): node scripts/speech-check.mjs [computer|phone|side] ; DIST=<folder> OLD=1 only counts pictures a second.
import {createServer} from 'node:http';
import {existsSync,mkdirSync,readFileSync,statSync} from 'node:fs';
import {extname,join,normalize,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {build} from 'esbuild';
import * as ui from './menu-kit.mjs';

const app=fileURLToPath(new URL('..',import.meta.url)),dist=process.env.DIST??join(app,'dist'),out=process.env.OUT??join(app,'test-results/speech'),old=Boolean(process.env.OLD);mkdirSync(out,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=createServer((q,r)=>{const path=decodeURIComponent(new URL(q.url,'http://x').pathname);let f=normalize(join(dist,path));if(!f.startsWith(normalize(dist)+sep)||!existsSync(f)||statSync(f).isDirectory()){if(extname(path)){r.writeHead(404);r.end();return}f=join(dist,'index.html')}r.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'});r.end(readFileSync(f))});
await new Promise(k=>server.listen(0,k));const base='http://localhost:'+server.address().port;
const code=await build({stdin:{contents:`export {PEOPLE} from './src/worlds/living-earth/tale/places';export {NODES,said,optionsOf,eveningLines} from './src/worlds/living-earth/tale/talk';export {freshTale} from './src/worlds/living-earth/tale/tale'`,resolveDir:app,loader:'ts'},bundle:true,format:'esm',write:false,platform:'node'});
const {PEOPLE,NODES,said,optionsOf,eveningLines,freshTale}=await import('data:text/javascript;base64,'+Buffer.from(code.outputFiles[0].text).toString('base64'));
/** Every page of words there is, as a new player's game would say it. */
const c0={t:freshTale(),w:{learned:[],areas:[],seen:[],day:1,hour:12,garden:{stores:{},beds:[]}}},every=[...Object.entries(NODES).map(([id,n])=>({id,text:said(n,c0),answers:(n.options??[{text:'Goodbye.'}]).map(o=>o.text)})),...eveningLines(c0.t).map((l,i)=>({id:'evening '+i,text:l.text,answers:['Listen']}))];
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),bad=[];

/** The strip slides in; on a machine that draws once a second it is measured only when it stands. */
const settled=()=>Promise.all((window.__lemuriaMenu.root.querySelector('.talk')?.getAnimations({subtree:true})??[]).filter(a=>a.effect.getComputedTiming().endTime!==Infinity).map(a=>a.finished.catch(()=>{}))).then(()=>{});
/** Pictures are for people to look at: one that a slow machine cannot finish leaves a line and decides nothing. */
const photo=(p,file)=>p.screenshot({path:join(out,file+'.png'),timeout:60000}).catch(e=>console.log('no picture of '+file+': '+e.message.split('\n')[0]));
/** What is wrong with the strip as it stands. */
const measure=()=>{const root=window.__lemuriaMenu.root,box=root.querySelector('.talk'),out=[];if(!box)return['no strip'];
 const parts=[...box.querySelectorAll('h1,h2,h3,p,small,[data-pick],b,img')].filter(e=>e.getClientRects().length),name=e=>(e.tagName+' '+e.textContent.trim().slice(0,30));
 for(const e of parts){const r=e.getBoundingClientRect();if(r.left<-1||r.right>innerWidth+1||r.top<-1||r.bottom>innerHeight+1)out.push('off the screen: '+name(e)+' '+[r.left,r.top,r.right,r.bottom].map(Math.round));
  if(e.textContent.trim()&&parseFloat(getComputedStyle(e).fontSize)<13)out.push('small letters: '+name(e)+' '+getComputedStyle(e).fontSize);if(e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).display!=='inline')out.push('cut: '+name(e))}
 const flat=[...box.querySelectorAll('h1,h2,h3,p,[data-pick]')].filter(e=>e.getClientRects().length);for(let i=0;i<flat.length;i++)for(let j=i+1;j<flat.length;j++){if(flat[i].contains(flat[j])||flat[j].contains(flat[i]))continue;const a=flat[i].getBoundingClientRect(),b=flat[j].getBoundingClientRect();if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>3&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>3)out.push('over each other: '+name(flat[i])+' / '+name(flat[j]))}
 for(const e of document.querySelectorAll('.earth-sign,.earth-touch,.earth-tools,.earth-toast[data-on]'))if(e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden')out.push('the world shows '+e.className+' under the words');
 return[...new Set(out)]};
/** A finger or a click where the quest stands while it is hidden: nothing may open behind the words. Under the strip itself the strip is meant. */
const quiet=async(p,when,touch)=>{const at=await p.evaluate(()=>{const m=window.__lemuriaMenu.root,g=m.querySelector('.goal'),r=g?.getBoundingClientRect();if(!r?.width)return null;const x=r.x+r.width/2,y=r.y+r.height/2;return m.getRootNode().elementFromPoint(x,y)?.closest('.talk')?'under':[x,y]});
 if(!at)bad.push(when+': no quest to touch');else if(at!=='under'){await(touch?p.touchscreen.tap(...at):p.mouse.click(...at));await p.waitForTimeout(200);const now=await ui.at(p);if(now!=='hud'){bad.push(when+': the hidden quest opened '+now);await p.evaluate(()=>window.__lemuriaMenu.show('hud'))}}};
/** A place's name and a message come one after the other, both clear of the quest, and the message clear of the middle of the screen,
 *  where a person and their name stand. On a phone the first quest's group can also be read whole. */
const roomy=async(p,name)=>{const what=()=>p.evaluate(()=>Object.fromEntries(['.goal','.compass','.arrive h2','.say'].map(s=>{const e=window.__lemuriaMenu.root.querySelector(s),r=e?.getBoundingClientRect();return[s,r?.width?{l:r.left,t:r.top,r:r.right,b:r.bottom}:null]})));
 const over=(a,b)=>a&&b&&Math.min(a.r,b.r)-Math.max(a.l,b.l)>1&&Math.min(a.b,b.b)-Math.max(a.t,b.t)>1,line='New quest: The quiet spring.';
 await p.evaluate(t=>{const m=window.__lemuriaMenu;m.say('',0);m.arrive('Lemuria Village','Living Earth. Proposal');m.say(t,20000)},line);await p.waitForTimeout(400);
 let s=await what();if(!s['.arrive h2'])bad.push(name+": the place's name did not come");if(s['.say'])bad.push(name+": a message stands together with the place's name");if(over(s['.arrive h2'],s['.goal']))bad.push(name+": the place's name stands over the quest");await photo(p,name+'-arrive');
 await p.waitForFunction(t=>{const d=window.__lemuriaMenu.root.querySelector('.say');return d&&!d.hidden&&d.textContent===t},line,{timeout:15000,polling:100/* not once a picture: a slow machine draws one in two seconds */}).catch(()=>bad.push(name+": the message was lost behind the place's name"));
 s=await what();if(s['.arrive h2'])bad.push(name+": the place's name stays under the message");for(const q of['.goal','.compass'])if(over(s['.say'],s[q]))bad.push(name+': the message stands over '+q);
 const low=s['.say']?Math.round(s['.say'].b/p.viewportSize().height*100):0;if(low>33)bad.push(`${name}: the message reaches down to ${low} % of the screen`);await photo(p,name+'-message');
 await p.evaluate(()=>window.__lemuriaMenu.arrive('Lemuria Village',''));if((await what())['.say'])bad.push(name+": a place's name came over a message");await p.evaluate(()=>window.__lemuriaMenu.say('',0));
 if(name!=='phone')return;
 await ui.show(p,'journey','story');await p.waitForTimeout(500);const[l,r]=await p.evaluate(()=>{const b=window.__lemuriaMenu.root.querySelector('.grp').getBoundingClientRect();return[b.left,b.right]});if(l<0||r>p.viewportSize().width)bad.push(`${name}: the group's name is cut, ${Math.round(l)} to ${Math.round(r)}`);await photo(p,name+'-story');await ui.walk(p)};
/** Beside the tide door of the arrival path: does it call? */
const hum=async(p,ms)=>{await p.evaluate(()=>{const s=window.__kitTest.sim.current;s.goto={x:3,z:-24,yaw:-1.5};s.arrived=false});return p.waitForFunction(()=>/tide door hums/.test(window.__lemuriaMenu.root.querySelector('.say:not([hidden])')?.textContent??''),null,{timeout:ms,polling:100}).then(()=>true,()=>false)};
/** Where the camera stands and turns, and where the other person's face is in the picture (-1 to 1, up is 1). */
const lens=(p,q)=>p.evaluate(q=>{const k=window.__kitTest,c=k.camera,b=k.sim.current.walker.body,v=c.position.clone().set(q.at.x,b.y+q.height*.92,q.at.z).project(c);return{at:c.position.toArray(),turn:c.quaternion.toArray(),face:[v.x,v.y,v.z]}},q);
/** A talk brings the camera over the player's shoulder; Leave (Esc on a keyboard) gives it back exactly where it was. */
const shoulder=async(p,name,q,touch)=>{const box=p.getByTestId('tale-talk');await p.waitForTimeout(2500);const a=await lens(p,q);touch?await ui.use(p):await p.keyboard.press('KeyE');await box.waitFor();await p.waitForTimeout(2500);const b=await lens(p,q),off=Math.hypot(...a.at.map((v,i)=>v-b.at[i]));
 if(off<.3)bad.push(name+': the camera stays where it was while '+q.name+' talks');if(Math.abs(b.face[0])>.85||b.face[1]<.05||b.face[1]>.9||b.face[2]>1)bad.push(`${name}: the face of ${q.name} is not clear in the picture (${b.face.map(v=>v.toFixed(2))})`);
 const leave=box.getByRole('button',{name:/Leave/});if(!await leave.isVisible()){bad.push(name+': nothing says how to leave the talk');return p.keyboard.press('Escape')}
 touch?await leave.tap():await leave.click();await box.waitFor({state:'detached'});let back,turned;/* the glide is timed in pictures, and a shared runner draws one or two a second */for(let i=0;i<16;i++){await p.waitForTimeout(i?1000:2500);const c=await lens(p,q);back=Math.hypot(...a.at.map((v,i)=>v-c.at[i]));turned=Math.acos(Math.min(1,Math.abs(a.turn.reduce((n,v,i)=>n+v*c.turn[i],0))))*360/Math.PI;if(back<=.1&&turned<=1)break}
 if(back>.1||turned>1)bad.push(`${name}: after the talk the camera is ${back.toFixed(2)} m and ${turned.toFixed(1)} degrees away from where it was`);console.log(name,'talk camera: moved',off.toFixed(2),'m, face at',b.face.slice(0,2).map(v=>v.toFixed(2)).join(),', back within',back.toFixed(3),'m')};
const rate=p=>p.evaluate(()=>new Promise(k=>{let n=0;const t0=performance.now(),f=()=>{n++;const t=performance.now()-t0;t<4000?requestAnimationFrame(f):k(Math.round(n/t*10000)/10)};requestAnimationFrame(f)}));

async function size(name,viewport,touch){
 const c=await browser.newContext({viewport,hasTouch:touch,isMobile:touch,serviceWorkers:'block'}),p=await c.newPage();p.setDefaultTimeout(90000);p.on('pageerror',e=>bad.push(name+': '+e.message));await c.route(/^https:\/\/fonts\./,r=>r.fulfill({status:200,contentType:'text/css',body:''}));
 await p.goto(base+'/worlds/living-earth?kittest');await p.waitForFunction(()=>window.__lemuriaMenu&&document.querySelector('main.earth[data-playing]'),null,{timeout:60000});
 const shot=k=>photo(p,`${name}-${k}`),url=p.url(),look=async(k,alone)=>{await p.evaluate(settled);for(const w of await p.evaluate(measure))if(!alone||!w.startsWith('the world'))bad.push(`${name} ${k}: ${w}`)};
 await p.getByTestId('tale-intro').waitFor();await p.waitForTimeout(500);await shot('prologue');if(!old)await quiet(p,name+' prologue',touch);
 if(old)await p.getByRole('button',{name:'Skip the prologue'}).or(p.getByRole('option',{name:'Skip the prologue'})).click();
 else for(let i=0;i<3;i++){await look('prologue '+(i+1));touch?await p.getByTestId('tale-intro').getByRole('option').first().tap():await p.keyboard.press('Enter');await p.waitForTimeout(250)}
 await p.getByTestId('tale-intro').waitFor({state:'detached'});await p.waitForFunction(()=>window.__livingEarth?.arrived&&window.__livingEarth.houses>=1,null,{timeout:60000});
 const meet=async q=>{for(let i=0;i<4;i++){await p.evaluate(([q,a])=>{const s=window.__kitTest.sim.current,x=q.x+Math.sin(a)*1.5,z=q.z+Math.cos(a)*1.5,face=Math.atan2(q.x-x,q.z-z);s.yaw=face+Math.PI;s.goto={x,z,yaw:face};s.arrived=false},[q.at,i*1.6]);await p.waitForFunction(()=>window.__livingEarth.arrived,null,{timeout:90000});/* the sign of the last spot stands for a moment longer than its use: let the game look around twice */await p.evaluate(()=>new Promise(k=>setTimeout(()=>requestAnimationFrame(()=>requestAnimationFrame(k)),350)));if(await ui.offered(p,new RegExp('Talk to ('+q.name+'|someone new)'),9000).then(()=>true,()=>false))return}throw Error('nobody to talk to at '+q.name+': "'+await ui.offer(p)+'"')};
 if(old){await p.waitForTimeout(2500);const walk=await rate(p);await meet(PEOPLE[0]);await ui.use(p);await p.getByTestId('tale-talk').waitFor();await p.waitForTimeout(800);await shot('talk-'+PEOPLE[0].id);console.log(name,'pictures a second: land',walk,'talk',await rate(p));return c.close()}
 if(name==='computer'&&await hum(p,8000))bad.push('the tide door calls before the first quest is done');
 {await roomy(p,name);await p.evaluate(()=>{void window.__lemuriaMenu.won({name:'The quiet spring',text:'You arrived with empty hands.',notes:1,icon:'gem'})});await p.waitForTimeout(400);await quiet(p,name+' quest end',touch);await p.evaluate(()=>window.__lemuriaMenu.closeOver());await ui.walking(p)}
 let pages=0;for(const[n,q]of PEOPLE.entries()){await meet(q);const box=p.getByTestId('tale-talk');if(!n){await shoulder(p,name,q,touch);await meet(q)}touch?await ui.use(p):await p.keyboard.press('KeyE');await box.waitFor();await p.waitForTimeout(450);await shot('talk-'+q.id);if(!n)await quiet(p,name+' talk',touch);if(!n){await p.waitForTimeout(400);console.log(name,'pictures a second: talk',await rate(p))}
  if(n===1&&!touch){await p.keyboard.press('Escape');await box.waitFor({state:'detached'});const a=await p.evaluate(()=>window.__livingEarth.x+window.__livingEarth.z);assert.equal(await ui.at(p),'hud','Esc opened the menu as well');await p.keyboard.down('KeyS');await p.waitForTimeout(700);await p.waitForFunction(a=>window.__livingEarth.x+window.__livingEarth.z!==a,a,{timeout:15000}).catch(()=>{throw Error('the player cannot walk after Esc')});await p.keyboard.up('KeyS');await meet(q);await p.keyboard.press('KeyE');await box.waitFor()}
  for(let i=0;i<14&&await box.count();i++){pages++;await look(q.id+' '+await box.getAttribute('data-node'));const all=box.getByRole('option'),k=i%await all.count();if(touch)await all.nth(k).tap();else{for(let j=0;j<k;j++)await p.keyboard.press('ArrowDown');await p.keyboard.press('Enter')}await p.waitForTimeout(220);if(await p.locator('.earth-sheet').count())await p.keyboard.press('Escape')}
  const card=p.locator('.nm-menu .won [data-on]');if(await card.count())await card.first().click();await ui.walking(p)}
 assert.equal(p.url(),url);assert.equal(c.pages().length,1);await p.waitForFunction(ids=>{const m=JSON.parse(localStorage.getItem('lemuria:living-earth:v1:guest')).tale.met;return ids.every(i=>m.includes(i))},PEOPLE.map(q=>q.id),{timeout:15000}).catch(async()=>{throw Error('not everybody is remembered: '+await p.evaluate(()=>JSON.parse(localStorage.getItem('lemuria:living-earth:v1:guest')).tale.met.join()))});
 await p.evaluate(()=>window.__lemuriaMenu.root.classList.add('calm'));for(const n of every){await p.evaluate(n=>window.__lemuriaMenu.talk({name:'Oriel',role:'Storykeeper · an old friend by now',face:'/menu/face-aarav.webp',text:n.text,answers:n.answers.map(name=>({name,run(){}}))}),n);await p.waitForTimeout(40);await look('every page, '+n.id,true);if(await p.evaluate(()=>{const b=window.__lemuriaMenu.root.querySelector('.talk');return b.scrollHeight>b.clientHeight+1})){bad.push(name+' '+n.id+': has to be scrolled');await shot('long-'+n.id.replace(/\W/g,'-'))}}
 await p.evaluate(()=>window.__lemuriaMenu.closeOver());
 // The first quest done, as a saved game would say it: now the door calls.
 if(name==='computer'){await c.addInitScript(()=>{const k='lemuria:living-earth:v1:guest',e=JSON.parse(localStorage.getItem(k));e.tale.quests.story=1;localStorage.setItem(k,JSON.stringify(e))});await p.reload();await p.waitForFunction(()=>window.__kitTest?.sim&&window.__livingEarth?.arrived&&window.__lemuriaMenu?.part==='hud',null,{timeout:60000});if(!await hum(p,20000))bad.push('the tide door no longer calls after the first quest');await photo(p,'computer-tide-door')}
 await p.waitForTimeout(1500);console.log(name,'pictures a second: land',await rate(p));console.log(`ok ${name}: ${PEOPLE.length} neighbours, ${pages} pages of words, ${every.length} pages measured`);await c.close()}
const sizes={computer:[{width:1366,height:768},false],phone:[{width:390,height:844},true],side:[{width:844,height:390},true]};
for(const[k,v]of Object.entries(sizes))if(!process.argv[2]||process.argv[2]===k)await size(k,...v).catch(async e=>{bad.push(k+' stopped: '+e.message.split('\n')[0]+' '+(e.stack.match(/speech-check.mjs:\d+:\d+/)??''));for(const c of browser.contexts())for(const p of c.pages())await photo(p,k+'-FAIL')});
await browser.close();server.close();for(const b of new Set(bad))console.log('  '+b);if(bad.length)process.exitCode=1;else console.log('Conversations passed.');
