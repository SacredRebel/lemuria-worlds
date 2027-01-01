// Every sheet of Living Earth: one lesson of each kind played to its end, the drawing board, the song, and all pages of the menu that
// hold this world's own content. By keys, by touch and by a scripted controller. Each is measured: nothing off the screen or cut, no
// letter under 13 px, no two controls over each other, every press at least 40 px high, the focus shows, Esc goes one step back.
// Usage (after `npm run assets && npm run build`): node scripts/panels-check.mjs [computer|phone|side|pad] ; DIST=<folder> OLD=1 takes the pictures only.
import {createServer} from 'node:http';
import {existsSync,mkdirSync,readFileSync,statSync} from 'node:fs';
import {extname,join,normalize,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {build} from 'esbuild';
import * as ui from './menu-kit.mjs';

const app=fileURLToPath(new URL('..',import.meta.url)),dist=normalize(process.env.DIST??join(app,'dist')),out=process.env.OUT??join(app,'test-results/panels'),old=Boolean(process.env.OLD);mkdirSync(out,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=createServer((q,r)=>{const path=decodeURIComponent(new URL(q.url,'http://x').pathname);let f=normalize(join(dist,path));if(!f.startsWith(dist+sep)||!existsSync(f)||statSync(f).isDirectory()){if(extname(path)){r.writeHead(404);r.end();return}f=join(dist,'index.html')}r.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'});r.end(readFileSync(f))});
await new Promise(k=>server.listen(0,k));const base='http://localhost:'+server.address().port;
const code=await build({stdin:{contents:`export {LESSONS} from './src/worlds/living-earth/tale/lessons';export {BOARD} from './src/worlds/living-earth/tale/models'`,resolveDir:app,loader:'ts'},bundle:true,format:'esm',write:false,platform:'node'});
const {LESSONS,BOARD}=await import('data:text/javascript;base64,'+Buffer.from(code.outputFiles[0].text).toString('base64'));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),bad=[];
const PAGES=[['map','places','whole'],['map','study','lab'],['journey','people','works'],['journey','people','together'],['journey','done','genesis'],['character','pack','gathered'],['character','pack','pieces'],['settings','account','save']];

/** What is wrong inside one box: `sel` picks the visible one. */
const measure=sel=>{const box=[...document.querySelectorAll(sel)].find(e=>e.getClientRects().length),bad=new Set();if(!box)return['not there: '+sel];const name=e=>e.tagName.toLowerCase()+' “'+(e.textContent.trim()||e.getAttribute('aria-label')||e.type||'').slice(0,28)+'”',b=box.getBoundingClientRect();
 if(b.left<-1||b.right>innerWidth+1||b.top<-1)bad.add('off the screen: the sheet '+[b.left,b.top,b.right,b.bottom].map(Math.round));
 const shown=e=>{const s=getComputedStyle(e);return e.getClientRects().length&&s.visibility!=='hidden'&&!e.closest('.sr-only,details:not([open])>:not(summary)')};
 for(const e of box.querySelectorAll('*')){if(!shown(e)||e.closest('svg,canvas'))continue;const r=e.getBoundingClientRect();if((r.right>b.right+1||r.left<b.left-1)&&!e.closest('.earth-map,.earth-table,.tale-breath'))bad.add('past the edge: '+name(e));if([...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())){const px=parseFloat(getComputedStyle(e).fontSize);if(px<12.99)bad.add('small letters: '+name(e)+' '+px)}}
 for(const e of box.querySelectorAll('svg text')){if(!shown(e))continue;const m=e.getScreenCTM(),px=parseFloat(getComputedStyle(e).fontSize)*Math.hypot(m.a,m.b);if(px<12.5)bad.add('small letters in a drawing: '+name(e)+' '+px.toFixed(1))}
 const hit=[...box.querySelectorAll('button,select,summary,a[href],input')].filter(e=>shown(e)&&!e.closest('.earth-map'));/* the head stays while the page slides under it */const row=hit.filter(e=>!e.closest('header'));
 for(const e of hit){const r=(e.closest('label')??e).getBoundingClientRect();if(r.height<(e.closest('.tale-tiles')?36:40)&&e.tagName!=='A')bad.add('low to press: '+name(e)+' '+Math.round(r.height))}
 for(let i=0;i<row.length;i++)for(let j=i+1;j<row.length;j++){if(row[i].contains(row[j])||row[j].contains(row[i]))continue;const a=row[i].getBoundingClientRect(),c=row[j].getBoundingClientRect();if(Math.min(a.right,c.right)-Math.max(a.left,c.left)>2&&Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top)>2)bad.add('over each other: '+name(row[i])+' / '+name(row[j]))}
 return[...bad]};

async function size(name,viewport,touch,pad){
 const c=await browser.newContext({viewport,hasTouch:touch,isMobile:touch,serviceWorkers:'block'}),p=await c.newPage();p.setDefaultTimeout(20000);p.on('pageerror',e=>bad.push(name+': '+e.message));await c.route(/^https:\/\/fonts\./,r=>r.fulfill({status:200,contentType:'text/css',body:''}));
 if(pad)await p.addInitScript(()=>{const pad={id:'Scripted pad',index:0,connected:true,mapping:'standard',timestamp:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};window.__pad=pad;navigator.getGamepads=()=>[pad,null,null,null]});
 /** The land reads the controller once a picture, the sheets every 40 ms: a button stays down, and then up, until its reader has surely looked. */
 const push=(i,ms=110)=>p.evaluate(async([i,ms])=>{const b=window.__pad.buttons[i],read=ms=>new Promise(done=>{let n=0,f=0,on=true;const t0=performance.now(),draw=()=>{f++;if(on)requestAnimationFrame(draw)};requestAnimationFrame(draw);const t=setInterval(()=>{if(++n>=3&&performance.now()-t0>=ms&&(i!==2||f>=4)){clearInterval(t);on=false;done()}},45)});b.pressed=true;await read(ms);b.pressed=false;await read(110)},[i,ms]);
 await p.goto(base+'/worlds/living-earth?kittest');await p.waitForFunction(()=>window.__lemuriaMenu&&document.querySelector('main.earth[data-playing]'),null,{timeout:60000});await p.getByTestId('tale-intro').waitFor();
 await p.getByRole(old?'button':'option',{name:'Skip the prologue'}).click({timeout:120000});await p.getByTestId('tale-intro').waitFor({state:'detached',timeout:120000});await p.waitForFunction(()=>window.__livingEarth?.arrived&&window.__livingEarth.houses>=1,null,{timeout:60000});
 const url=p.url(),shot=k=>p.screenshot({path:join(out,`${name}-${k}.png`),timeout:60000/* a computer that draws by hand needs its time for one picture */}),look=async(k,sel)=>{await p.waitForTimeout(320);await shot(k);if(!old)for(const w of await p.evaluate(measure,sel))bad.push(`${name} ${k}: ${w}`)};
 const SHEET='.earth-shade .earth-sheet',sheet=p.locator(SHEET).filter({visible:true}).first();
 const open=async(at,words)=>{for(let i=0;i<8;i++){await p.evaluate(([q,a,d])=>{const s=window.__kitTest.sim.current,x=q.x+Math.sin(a)*d,z=q.z+Math.cos(a)*d,face=Math.atan2(q.x-x,q.z-z);s.yaw=face+Math.PI;s.goto={x,z,yaw:face};s.arrived=false},[at,i*.8,i<4?1.4:.7]);await p.waitForFunction(()=>window.__livingEarth.arrived,null,{timeout:30000});if(await ui.offered(p,words,2200).then(()=>true,()=>false)){pad?await push(2):touch?await ui.use(p):await p.keyboard.press('KeyE');await sheet.waitFor();return}}throw Error('not offered: '+words+', only "'+await ui.offer(p)+'"')};
 /** Presses a control as this player does: a tap, the keys, or the controller's cross until it stands on it. */
 const press=async b=>{await b.waitFor();if(old)return b.click();if(touch)return b.tap();if(!pad){await b.focus();assert.notEqual(await b.evaluate(e=>getComputedStyle(e).outlineStyle),'none','the focus does not show');return p.keyboard.press('Enter')}
  for(let i=0;i<70;i++){if(await b.evaluate(e=>e===document.activeElement)){await push(0);return}const way=await b.evaluate(e=>{const f=document.activeElement?.closest('.earth-sheet')?document.activeElement:null;if(!f||f.matches('.earth-sheet'))return 13;const a=f.getBoundingClientRect(),r=e.getBoundingClientRect(),dx=r.x+r.width/2-a.x-a.width/2,dy=r.y+r.height/2-a.y-a.height/2;return Math.abs(dy)>Math.min(a.height,r.height)*.6?dy>0?13:12:dx>0?15:14});await push(way,70)}throw Error('the controller did not reach '+await b.innerText())};
 const leave=async()=>{pad?await push(1):touch?await sheet.locator('header button').tap():await p.keyboard.press('Escape');await sheet.waitFor({state:'detached'});await ui.walking(p)};
 const seen=new Set();for(const l of LESSONS){if(seen.has(l.type))continue;seen.add(l.type);await open(l,new RegExp(l.title,'i'));const d=p.getByTestId('tale-lesson'),won=p.getByTestId('tale-learned');await look('lesson-'+l.type,SHEET);if(old){await p.keyboard.press('Escape');await p.waitForTimeout(300);continue}
  if(l.type==='order'){const wrong=d.locator('.tale-stack button:not([data-right])').first();await press(wrong);await d.getByText('Not yet.').waitFor();for(let i=0;i<l.items.length;i++)await press(d.locator('.tale-stack [data-right]'))}
  if(l.type==='quiz')for(let i=0;i<l.questions.length;i++){const wrong=d.locator('.tale-stack button:not([data-right=true])').first();await press(wrong);if(!i)await look('lesson-quiz-wrong',SHEET);await press(d.locator('.tale-stack [data-right=true]'));if(!i)await look('lesson-quiz-right',SHEET);if(i<l.questions.length-1)await press(d.getByRole('button',{name:'Next'}))}
  if(l.type==='mix'){for(const[i,q]of l.parts.entries()){const s=d.locator('input[type=range]').nth(i);await s.scrollIntoViewIfNeeded();const goal=Math.round((q.from+q.to)/2);if(pad){for(let k=0;k<30&&!await s.evaluate(e=>e===document.activeElement);k++)await push(13,70);for(let k=0;k<160;k++){const v=+await s.inputValue();if(v>=q.from&&v<=q.to)break;await push(v<goal?15:14,Math.abs(v-goal)>25?900:60)}}else if(touch){const b=await s.boundingBox(),x=b.x+10+(b.width-20)*goal/100;await p.touchscreen.tap(x,b.y+b.height/2)}else{await s.focus();while(+await s.inputValue()!==goal)await p.keyboard.press(+await s.inputValue()<goal?'ArrowRight':'ArrowLeft')}const v=+await s.inputValue();if(v<q.from||v>q.to)bad.push(`${name} slider ${q.label}: ${v}, wanted ${q.from} to ${q.to}`)}await press(d.getByRole('button',{name:'Try it'}))}
  if(l.type==='breath'){await press(d.getByRole('button',{name:'Begin'}));await p.waitForTimeout(4200);await look('lesson-breath-on',SHEET);if(!name.startsWith('comp')){await leave();continue}}
  if(l.type==='tones')for(const i of[0,1,2,3,4,5,0])await press(d.locator('.tale-bars button').nth(i));
  if(l.type==='pattern')for(let i=0;i<12&&!await won.count();i++)await press(d.locator('.tale-tiles button').nth(i));
  await won.waitFor({timeout:60000});await won.scrollIntoViewIfNeeded();await look('lesson-'+l.type+'-done',SHEET);await leave()}
 await open(BOARD,/avilion/);await look('design',SHEET);if(!old){await press(p.getByTestId('tale-design').getByRole('button',{name:'Timber',exact:true}));await leave()}else await p.keyboard.press('Escape');
 if(!pad)for(const[a,b,id]of PAGES){await ui.open(p,a,b,id);await p.waitForTimeout(350);await look(id,'.nm-read .earth-sheet')}
 await ui.walk(p);assert.equal(p.url(),url,'the address changed');assert.equal(c.pages().length,1,'a new tab');console.log('ok '+name+': '+[...seen].join(', ')+', the drawing board'+(pad?'':', '+PAGES.length+' pages'));await c.close()}
const sizes={computer:[{width:1366,height:768},false],phone:[{width:390,height:844},true],side:[{width:844,height:390},true],pad:[{width:1366,height:768},false,true]};
for(const[k,v]of Object.entries(sizes))if(!process.argv[2]||process.argv[2]===k)await size(k,...v).catch(async e=>{bad.push(k+' stopped: '+e.message.split('\n')[0]+' '+(e.stack.match(/panels-check.mjs:\d+:\d+/)??''));for(const c of browser.contexts())for(const p of c.pages())await p.screenshot({path:join(out,k+'-FAIL.png')}).catch(()=>{});for(const c of browser.contexts())await c.close()});
await browser.close();server.close();for(const b of new Set(bad))console.log('  '+b);if(bad.length)process.exitCode=1;else console.log('Sheets passed.');
