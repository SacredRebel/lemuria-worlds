// Two travellers: two windows of one browser, then two separate browsers through the relay.
import{createRequire}from'node:module';const R=createRequire(import.meta.url),{chromium}=R('playwright');import{serve}from'./serve.mjs';import{readFileSync}from'node:fs';const S=process.env.WORK,PLAY=process.env.PLAY,APP=new URL('../../../../app',import.meta.url).pathname;
const A=JSON.parse(readFileSync(PLAY+'/assets/anchors.json')).anchors,s=await serve(PLAY),url=`http://127.0.0.1:${s.address().port}/`;const args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'];let fail=0;const ok=(n,v)=>{console.log(v?'ok  ':'FAIL',n);if(!v)fail++};
const open=async(ctx,q)=>{const p=await ctx.newPage();p.on('pageerror',e=>console.log('!!',e.message));await p.goto(url+'?manual&quality=low&'+q);await p.waitForFunction(()=>document.getElementById('star-calendar').game,null,{timeout:120000,polling:300});await p.evaluate(()=>{window.G=document.getElementById('star-calendar').game;G.act('start')});return p};
const put=(p,id,dx=.6,dz=.6)=>p.evaluate(([a,dx,dz])=>{const v=G.body.at.clone();v.set(a.x+dx,a.h,-a.n+dz);G.body.place(v);G.body.yaw=Math.atan2(-dx,-dz);G.tick(.03,false)},[A[id],dx,dz]);
const go=(p,n=1)=>p.evaluate(n=>{for(let i=0;i<n;i++)G.tick(.05,false)},n),use=p=>p.evaluate(()=>{G.tick(.02,false);const n=G.S.near?.id;G.act('use');return n}),rest=ms=>new Promise(r=>setTimeout(r,ms)),facts=p=>p.evaluate(()=>G.shared.facts);
async function pair(a,b,label){await go(a,3);await go(b,3);await rest(200);await go(a,3);await go(b,3);
 ok(label+': each sees the other',(await a.evaluate(()=>G.company.mates().length))===1&&(await b.evaluate(()=>G.company.mates().length))===1);
 await put(a,'gate.stela1',0,1);await use(a);await put(b,'gate.stela2',0,1);await rest(150);await use(b);await rest(250);
 ok(label+': two readers finish one step together',(await facts(a)).includes('gate.stones')&&(await facts(b)).includes('gate.stones'));
 await put(a,'gate.fireL');await put(b,'gate.fireR');await use(a);await rest(150);await use(b);await rest(300);await go(a);await go(b);
 ok(label+': both fires open the gate for both',(await facts(a)).includes('gate.fires')&&(await facts(b)).includes('gate.fires'));
 ok(label+': worked at the same moment, counted for both',(await a.evaluate(()=>G.mine.together))===1&&(await b.evaluate(()=>G.mine.together))===1);
 await put(b,'art.gate');const n=await use(b);await rest(250);await go(a);ok(label+': a note one finds is in the other journal, with the finder',n==='art.gate'&&(await a.evaluate(()=>G.shared.finds['art.gate']))==='Bea'&&(await a.evaluate(()=>G.mine.finds.length))===0)}
const b1=await chromium.launch({args}),c=await b1.newContext({viewport:{width:480,height:270}});const a=await open(c,'fresh&name=Ana&room=x'),b=await open(c,'fresh&name=Bea&room=x&body=playerB');await pair(a,b,'windows');
if(process.env.PIC){await put(a,'gate.fireL',1.6,1.6);await put(b,'gate.fireL',-.4,2.2);for(let i=0;i<4;i++){await go(a,2);await go(b,2);await rest(120)}await b.evaluate(()=>G.act('wave'));await go(b,2);await rest(150)}
const late=await open(c,'fresh&name=Cy&room=x');await rest(300);await go(late);ok('a late friend gets the story so far',(await facts(late)).includes('gate.fires'));
ok('another room stays separate',(await (await open(c,'fresh&name=Di&room=y')).evaluate(()=>G.company.mates().length))===0);
await a.evaluate(()=>dispatchEvent(new PageTransitionEvent('pagehide')));await rest(200);ok('leaving is seen',(await b.evaluate(()=>G.company.mates().map(m=>m.name))).every(n=>n!=='Ana'));await b1.close();
const{startRelay}=await import(APP+'/scripts/star-calendar-relay.mjs');const relay=startRelay(18787);await rest(300);const q='&relay='+encodeURIComponent('ws://127.0.0.1:18787/r1');const x=await chromium.launch({args}),y=await chromium.launch({args});
await pair(await open(await x.newContext({viewport:{width:480,height:270}}),'fresh&name=Ana'+q),await open(await y.newContext({viewport:{width:480,height:270}}),'fresh&name=Bea'+q),'relay');await x.close();await y.close();relay.close();s.close();console.log(fail?fail+' failed':'all passed');process.exit(fail?1:0);
