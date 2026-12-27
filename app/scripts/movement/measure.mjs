// How a character really moves, measured on a page with real keys. Reads the player's own skeleton through three.js' developer-tools hook.
//   node scripts/movement/measure.mjs <name> <url> [film]      then: python3 scripts/movement/read.py <name> (or <name>-film)
//   BROWSER=msedge|chrome uses an installed browser. TURN=dx,dy,yaw moves the start on the Black Mountain map.
// Frames a second from a machine without a graphics card say little; foot sliding, speeds and stops are valid anywhere.
import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'fs';
const [,,name,url,film]=process.argv,out=process.env.OUT||'test-results/movement';mkdirSync(out,{recursive:true});
const b=await chromium.launch(process.env.BROWSER?{channel:process.env.BROWSER,args:['--use-angle=d3d11','--enable-gpu']}:{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),c=await b.newContext({viewport:{width:960,height:540}}),p=await c.newPage(),W=ms=>p.waitForTimeout(ms),say=(...a)=>console.log(name,...a);
setTimeout(async()=>{say('TIME OVER');await p.screenshot({path:`${out}/${name}-over.jpg`,type:'jpeg',quality:70,timeout:5000}).catch(()=>{});await b.close();process.exit(0)},108000);
if(/[?&]course/.test(url))await p.addInitScript(()=>{if(!localStorage.getItem('lemuria-look-v1'))localStorage.setItem('lemuria-look-v1','wren')});
await p.addInitScript(()=>{const S=window.__sc=[],t=window.__THREE_DEVTOOLS__=new EventTarget();t.addEventListener('observe',e=>{const o=e.detail;if(o&&o.isScene)S.push(new WeakRef(o))});
 const M=window.__mv={rows:[],marks:[],on:false,rigs:[]};
 M.scan=()=>{const L=[],seen=new Set();for(const r of S){const s=r.deref();if(!s)continue;s.traverse(o=>{if(!o.isSkinnedMesh||!o.skeleton||seen.has(o.skeleton.bones[0]))return;seen.add(o.skeleton.bones[0]);const f=re=>o.skeleton.bones.find(q=>re.test(q.name)),l=f(/left.?toe|toe.*(_l|\.l|left)/i)||f(/left.?foot|foot.*(_l|\.l|left)$/i),R=f(/right.?toe|toe.*(_r|\.r|right)/i)||f(/right.?foot|foot.*(_r|\.r|right)$/i),h=f(/hips|pelvis/i)||o.skeleton.bones[0],k=f(/^.*head$/i);if(l&&R&&h)L.push({l,r:R,h,k,o})})}M.rigs=L;return L.length};
 const P=o=>{const e=o.matrixWorld.elements;return[e[12],e[13],e[14]]};
 const tick=()=>{if(M.on){const row=[performance.now()];for(const g of M.rigs)row.push([...P(g.l),...P(g.r),...P(g.h),...(g.k?P(g.k):[0,0,0]),(()=>{let v=true,o=g.o;while(o){if(!o.visible)v=false;o=o.parent}return v?1:0})()]);M.rows.push(row)}requestAnimationFrame(tick)};requestAnimationFrame(tick)});
const course=/[?&]course/.test(url);const errs=new Set();p.on('pageerror',e=>errs.add(e.message.slice(0,120)));
const click=async(re,ms=2500)=>p.getByRole('button',{name:re}).first().click({timeout:ms}).then(()=>true,()=>false);
try{
await p.goto(url,{waitUntil:'commit'});
if(course){await p.waitForFunction(()=>window.__course?.ready(),null,{timeout:60000});await p.addStyleTag({content:'[data-testid=movement-course]{position:fixed!important;inset:0;height:100dvh!important;z-index:9999}[data-testid=movement-course]>*:not(:first-child){display:none!important}'});await p.evaluate(()=>__course.put(1.6,11,Math.PI));await W(2500)}
else if(/infinite-dream/.test(url)){await p.waitForFunction(()=>{const d=document.querySelector('[data-page=infinite-dream]')?.dream;return d&&d.place&&!d.busy&&d.ui.startB.disabled===false},null,{timeout:45000});await W(1200);await p.locator('[data-page=infinite-dream]').getByRole('button',{name:'Begin',exact:true}).first().click()}
else if(/lyra/.test(url)){await p.waitForFunction(()=>[...document.querySelectorAll('.lyra')].some(e=>e.lyra&&e.lyra.S.mode!=='title'),null,{timeout:45000});await W(1200);await click(/Skip/)}
else{const T=Date.now();while(Date.now()-T<45000){await W(1500);const n=await p.evaluate(()=>__mv.scan()).catch(()=>0);if(n&&Date.now()-T>9000)break;await click(/^(skip|enter|walk|step inside|start walking|explore on foot|begin|continue|start)/i,300)}
 for(const r of [/skip/i,/start walking|walk (here|in|on)|explore on foot|enter on foot/i,/^not now|^later|^close$/i])await click(r,400);
 await p.evaluate(()=>window.__lemuriaMenu?.show?.('hud')).catch(()=>{});await p.evaluate(()=>{const t=window.__twin;if(t&&t.rig?.mode!=='third'){t.startWalk?.(t.walkPos?.x??5000,t.walkPos?.y??2400,0)}}).catch(()=>{})}
await W(2500);for(let k=0;k<4&&!course;k++){const ok=await p.getByText(/^skip/i).first().click({timeout:1500}).then(()=>true,()=>false);if(ok)await W(1500);else break}
if(process.env.TURN)await p.evaluate(a=>{const t=window.__twin;if(t){t.startWalk(t.walkPos.x+(+a.split(',')[0]),t.walkPos.y+(+a.split(',')[1]),+a.split(',')[2])}},process.env.TURN);
if(!course)await p.evaluate(()=>window.__lemuriaMenu?.show?.('hud')).catch(()=>{});await W(1500);await p.mouse.click(480,250).catch(()=>{});await W(700);
say('rigs',await p.evaluate(()=>__mv.scan()));await p.screenshot({path:`${out}/${name}-0.jpg`,type:'jpeg',quality:70});
// The practice course listens to its own inputs, every other place to the keyboard.
const key=(k,on)=>course?p.evaluate(([k,on])=>{const i=__course.input;if(k==='w')i.z=on?-1:0;if(k==='s')i.z=on?1:0;if(k==='d')i.x=on?1:0;if(k==='Shift')i.run=on;if(k==='Space'&&on)i.jump=true},[k,on]):on?p.keyboard.down(k):p.keyboard.up(k);
let frames=[],cdp;if(film){cdp=await c.newCDPSession(p);cdp.on('Page.screencastFrame',f=>{frames.push([f.metadata.timestamp,f.data]);cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{})});await cdp.send('Page.startScreencast',{format:'jpeg',quality:60,maxWidth:800,everyNthFrame:1})}
await p.evaluate(()=>{__mv.on=true});const mark=m=>p.evaluate(m=>{__mv.marks.push([performance.now(),m])},m),D=async(k,m)=>{await mark(m);await key(k,true)},U=async(k,m)=>{if(m)await mark(m);await key(k,false)};
await W(900);await D('w','walk');await W(1500);await p.screenshot({path:`${out}/${name}-1.jpg`,type:'jpeg',quality:70}).catch(()=>{});await W(1100);await U('w','walkstop');await W(1400);
await key('Shift',true);await D('w','run');await W(2600);await D('d','runturn');await W(1100);await U('w','side');await W(900);await U('d','runstop');await key('Shift',false);await W(1400);
await D('s','back');await W(1300);await U('s','backstop');await W(1100);await D('w','walk2');await W(900);await D('Space','jump');await W(80);await key('Space',false);await W(1300);await U('w','end');await W(700);
const R=await p.evaluate(()=>{__mv.on=false;return{rows:__mv.rows,marks:__mv.marks,names:__mv.rigs.map(g=>g.o.name+'/'+g.l.name)}});writeFileSync(`${out}/${name}${film?'-film':''}.json`,JSON.stringify(R));say('frames',R.rows.length);
if(film){await cdp.send('Page.stopScreencast');const d=`${out}/${name}-f`;mkdirSync(d,{recursive:true});let L='';frames.forEach(([t,s],i)=>{writeFileSync(`${d}/${i}.jpg`,Buffer.from(s,'base64'));L+=`file '${i}.jpg'\nduration ${Math.max(.01,((frames[i+1]?.[0]??t+.05)-t)).toFixed(4)}\n`});writeFileSync(`${d}/list.txt`,L);say('film',frames.length)}
}catch(e){say('STOPPED',e.message.split('\n')[0].slice(0,200));await p.screenshot({path:`${out}/${name}-stop.jpg`,type:'jpeg',quality:70}).catch(()=>{})}
say('errors',[...errs].slice(0,3).join(' | '));await b.close();process.exit(0);
