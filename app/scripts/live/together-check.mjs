// Two browsers play together through the room server, from the code to coming back another time: seeing each other, chat, a call,
// a journey as a group, the stone, a trade, the barn; then the room is stopped in the middle of a trade and of the barn, and one
// player loses every connection for twenty seconds. Nothing may be doubled and nothing lost.
//   node scripts/live/together-check.mjs         with the stand-in for sign-in, on any computer
//   node scripts/live/together-check.mjs real    two real accounts on the disposable backend (stack.mjs is running, dist-live was
//                                                built with VITE_LIVE_ROOM_URL=ws://localhost:8787, and the keys are set)
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const real=process.argv[2]==='real',store=mkdtempSync(join(tmpdir(),'lemuria-room-')),done=[],facts={},errors=[],sleep=ms=>new Promise(r=>setTimeout(r,ms));let failed=null,ends=[],room,out;
const step=async(name,f)=>{const t=Date.now();try{await f();done.push({name,ok:true,ms:Date.now()-t});console.log('ok   '+name+' ('+(Date.now()-t)+' ms)')}catch(e){failed??=name;done.push({name,ok:false});console.log('FAIL '+name+'\n     '+String(e.message).slice(0,900));throw e}};
const until=(p,f,arg,ms=30000)=>p.waitForFunction(f,arg,{timeout:ms,polling:80});
const WHO=real?['Ena','Finn']:['Amara','Bodhi'];let a,b,again;
async function begin(){
 if(!real){const{stage}=await import('./stage.mjs');const s=await stage({store});ends.push(()=>s.close());room=s.room;out=(await import('./stage.mjs')).out;again=s.again;
  [a,b]=await Promise.all([1,2].map(n=>s.open(n,{path:'/worlds/living-earth',scale:.5})));for(const e of[s.errors])Object.defineProperty(facts,'seen',{value:e});return}
 const h=await import('./harness.mjs'),{startRoom}=await import('./play-together.mjs'),start=()=>startRoom({playground:h.API,key:h.ANON,store,measure:true});out=h.out;room=await start();ends.push(()=>room.stop());again=async()=>{room=await start();return room};
 const site=await h.serve();ends.push(()=>site.close());const all=await Promise.all([h.player('mark',500,{errors}),h.player('paul',900,{errors})]);ends.push(()=>Promise.all(all.map(q=>q.browser.close())));[a,b]=all.map(q=>q.page);
 await Promise.all(all.map(({page})=>page.goto(site.base+'/worlds/living-earth',{waitUntil:'domcontentloaded'})));
}
const landed=p=>until(p,()=>window.__live?.home&&window.__livingEarth?.arrived&&window.__livingEarth.kit,null,120000);
const both=f=>Promise.all([f(a),f(b)]),inRoom=p=>until(p,()=>window.__live.snap.phase==='live'&&window.__live.snap.way==='room'&&window.__live.together?.store,null,45000);
/** Puts a player at a spot of the meadow, facing a way: a journey first, as the menu does it, then the last step. */
const at=async(p,x,z,yaw=Math.PI)=>{await until(p,([x,z])=>{const l=window.__live,m=l.me();if(m.place!=='earth'||Math.hypot(m.x-x,m.z-z)>3){if(!l.arrival)l.travel({place:'earth',x,z,label:'the meadow'});return false}return!l.arrival&&Boolean(window.__livingEarth?.arrived&&window.__livingEarth.kit)},[x,z],60000);await p.evaluate(([x,z,yaw])=>window.__live.perform(null,{x,z,yaw}),[x,z,yaw])};
const take=async(p,label,ms=20000)=>{await until(p,l=>window.__live.together?.offers.some(o=>o.label.startsWith(l)),label,ms).catch(async()=>{throw Error('never offered: '+label+', but '+JSON.stringify(await p.evaluate(()=>({offers:window.__live.together?.offers.map(o=>o.label),me:window.__live.me(),way:window.__live.snap.way,run:window.__live.together?.mission()}))).slice(0,700))});const r=await p.evaluate(l=>{const t=window.__live.together;return t.take(t.offers.find(o=>o.label.startsWith(l)))},label);assert.equal(r.ok,true,label+': '+r.reason);return r};
const say=(p,yes)=>until(p,()=>window.__live.together.questions.length>0).then(()=>p.evaluate(y=>{const t=window.__live.together;return t.answer(t.questions[0],y)},yes));
const id=p=>p.evaluate(()=>window.__live.snap.me),bag=p=>p.evaluate(()=>window.__live.together.bag());
const sum=(x,y)=>{const o={};for(const q of[x,y])for(const[k,n]of Object.entries(q))o[k]=(o[k]??0)+n;return Object.fromEntries(Object.entries(o).sort())};
const wish=(p,w)=>p.evaluate(w=>{const t=window.__live.together;return t.wish(t.trade()[0],w)},w);
const restart=async()=>{const t=Date.now();await room.stop();room=await again();await both(inRoom);facts.roomBackMs=Math.max(facts.roomBackMs??0,Date.now()-t)};
const run=p=>p.evaluate(()=>window.__live.together.store.get('mission:barn'));
try{
 await begin();let code;
 await step('both sign in and the land stands',()=>both(landed));
 await step('one starts a world, the other enters by its code and stands beside them',async()=>{if(real)for(const[p,n]of[[a,WHO[0]],[b,WHO[1]]])await p.evaluate(n=>window.__live.savePrefs({name:n}),n);
  await a.evaluate(()=>window.__live.start({title:'An evening',kind:'invited',guided:false}));await inRoom(a);code=await a.evaluate(()=>window.__live.snap.shared.code);assert.match(code,/^[A-Z2-9]{5}-?[A-Z2-9]{5}$/);const t=Date.now();
  await b.evaluate(c=>window.__live.join({code:c},null),code);await both(inRoom);await until(a,()=>window.__live.snap.peers.length===1);facts.joinedMs=Date.now()-t;await both(p=>until(p,()=>window.__livePeers?.().length===1))});
 await step('chat arrives',async()=>{await b.evaluate(()=>window.__live.say_('Hello from the meadow','world'));const t=Date.now();await until(a,()=>window.__live.snap.chat.some(c=>c.text==='Hello from the meadow'));facts.chatMs=Date.now()-t});
 if(real)await step('a stranger cannot call; once both have added each other, a friend can',async()=>{
  assert.match(await a.evaluate(()=>window.__live.client.call?.(window.__live.snap.peers[0].id).then(()=>'let through',e=>String(e.message))),/friends only/);
  await a.evaluate(()=>window.__live.client.befriend(window.__live.snap.peers[0].id));await b.evaluate(()=>window.__live.client.befriend(window.__live.snap.peers[0].id));await both(p=>until(p,()=>window.__live.snap.peers[0]?.friend))});
 await step('a call is answered, and ends',async()=>{await a.evaluate(()=>window.__live.call(window.__live.snap.peers[0]));await until(b,()=>window.__live.snap.call?.state==='ringing');await b.evaluate(()=>window.__live.answer(true));await both(p=>until(p,()=>[...window.__live.voice.links.values()].some(l=>l.state==='connected')));await a.evaluate(()=>window.__live.hangup());await both(p=>until(p,()=>!window.__live.snap.call||window.__live.snap.call.state==='ended'))});
 await step('a journey as a group, to the Sanctuary and back',async()=>{const other=await id(b);await a.evaluate(o=>window.__live.together.invite(o),other);await say(b,true);await until(a,()=>window.__live.together.group()?.[1].in.length===2);
  for(const[to,label]of[[{place:'sanctuary',x:0,y:0,z:62},'The Sanctuary'],[{place:'earth',x:64,y:0,z:-108},'Together Meadow']]){await a.evaluate(([to,l])=>window.__live.together.trip(to,l),[to,label]);await say(b,true);await both(p=>until(p,t=>window.__live.me().place===t&&!window.__live.arrival&&window.__live.snap.peers[0]?.place===t,to.place,90000))}});
 await step('a stone that two people carry',async()=>{await Promise.all([at(a,55,-119.2),at(b,55,-121.4,0)]);await take(a,'Take one end');await take(b,'Take the other end');await both(p=>until(p,()=>window.__live.together.store.all('stone').some(([,o])=>o.up)));await a.screenshot({path:join(out,'together-stone.png')});await take(a,'Set the stone down');await both(p=>until(p,()=>window.__live.together.store.all('stone').every(([,o])=>!o.up&&!o.hold.length)))});
 let had;
 await step('a trade: both say yes, and both things move',async()=>{const one=await bag(a),two=await bag(b),mine=Object.keys(one)[0],theirs=Object.keys(two).find(k=>k!==mine);had=sum(one,two);await a.evaluate(o=>window.__live.together.askTrade(o),await id(b));await say(b,true);await until(a,()=>window.__live.together.trade()?.[1].stage==='open');
  await wish(a,{do:'offer',gives:{[mine]:1}});await wish(b,{do:'offer',gives:{[theirs]:1}});await both(p=>until(p,()=>{const t=window.__live.together.trade()[1];return Object.keys(t.a.gives).length&&Object.keys(t.b.gives).length}));await a.screenshot({path:join(out,'together-trade.png')});await wish(a,{do:'agree'});await wish(b,{do:'agree'});
  await until(b,([k,n])=>(window.__live.together.bag()[k]??0)>n,[mine,two[mine]??0]);await until(a,([k,n])=>(window.__live.together.bag()[k]??0)>n,[theirs,one[theirs]??0]);assert.deepEqual(sum(await bag(a),await bag(b)),had);assert.equal((await bag(a))[theirs],(one[theirs]??0)+1)});
 await step('the room stops in the middle of a trade: nothing happened, nothing is lost',async()=>{const one=await bag(a),two=await bag(b);await b.evaluate(o=>window.__live.together.askTrade(o),await id(a));await say(a,true);await until(b,()=>window.__live.together.trade()?.[1].stage==='open');
  await wish(b,{do:'offer',gives:{[Object.keys(two)[0]]:1}});await wish(b,{do:'agree'});await restart();assert.deepEqual([await bag(a),await bag(b)],[one,two]);const t=await a.evaluate(()=>window.__live.together.trade()?.[1].stage??'none');assert.ok(t!=='done','the trade stands at '+t);if(t==='open')await wish(b,{do:'no'})});
 await step('the barn: one frame stands, the room stops, and they go on where they were',async()=>{await Promise.all([at(a,50,-132),at(b,54,-132)]);await take(a,'Join: Barn');await take(b,'Join: Barn');await take(a,'Begin: Barn');
  const jobs=async()=>{const r=await run(a),me=await id(a);return r.team.find(h=>h.who===me).job==='lift'?[a,b]:[b,a]};const frame=async(lift,peg,n)=>{await at(lift,48.4,n===3?-136.8:-134.8-n*2);await take(lift,n===3?'Hold the ridge':'Lift');const want=n===3?2:3;for(let i=0;i<want;i++){await at(peg,i%2?56.6:47.4,n===3?-138:-135.4-n*2);await take(peg,n===3?'Pin the ridge':'Drive the pegs');await peg.waitForTimeout(450)}};
  let[lift,peg]=await jobs();await frame(lift,peg,0);assert.equal((await run(a)).stage,1);await at(lift,48.4,-136.8);await take(lift,'Lift');await restart();assert.equal((await run(a)).stage,1,'the first frame still stands');assert.equal((await run(a)).team.filter(h=>!h.away).length,2);
  if(await lift.evaluate(()=>window.__live.together.offers.some(o=>o.label==='Let go')))await take(lift,'Let go');for(const n of[1,2,3])await frame(lift,peg,n);
  await both(p=>until(p,()=>window.__live.together.store.get('mission:barn').stage===4));assert.equal((await run(b)).helped.length,2);await at(a,52,-122);await a.waitForTimeout(600);await a.screenshot({path:join(out,'together-barn.png')})});
 await step('one loses every connection for twenty seconds, and is back on their place',async()=>{const was=await bag(b),c=b.context();await c.setOffline(true);await b.evaluate(()=>window.__live.client.line?.s?.close());const t=Date.now();await until(a,()=>window.__live.snap.peers[0]?.state!=='online'||!window.__live.snap.peers.length,null,20000);facts.noticedMs=Date.now()-t;await sleep(Math.max(0,20000-(Date.now()-t)));await c.setOffline(false);const u=Date.now();await inRoom(b);await until(a,()=>window.__live.snap.peers[0]?.state==='online');facts.backAfterMs=Date.now()-u;assert.deepEqual(await bag(b),was);assert.equal((await run(b)).stage,4)});
 await step('both leave, and come back another time: the barn still stands',async()=>{await both(p=>p.evaluate(()=>window.__live.leave()));await sleep(1500);await a.evaluate(c=>window.__live.join({code:c},null),code);await inRoom(a);await b.evaluate(c=>window.__live.join({code:c},null),code);await both(inRoom);await until(a,()=>window.__live.snap.peers.length===1);assert.equal((await run(b)).stage,4);assert.deepEqual(sum(await bag(a),await bag(b)),had)});
 await step('no page errors, apart from the lines this check cut itself',async()=>assert.deepEqual([...errors,...(facts.seen??[])].filter(e=>!/WebSocket connection to .*(REFUSED|DISCONNECTED|closed before|handshake)|ERR_INTERNET|Failed to fetch/i.test(e)),[]));
}catch(e){console.log(String(e.stack).split('\n').slice(0,4).join('\n'));if(a)await Promise.all([a,b].map((p,i)=>p.screenshot({path:join(out,'together-failed-'+i+'.png')}).catch(()=>{})))}
finally{for(const f of ends.reverse())await Promise.resolve(f()).catch(()=>{});rmSync(store,{recursive:true,force:true})}
if(out)writeFileSync(join(out,'together.json'),JSON.stringify({at:new Date().toISOString(),backend:real?'disposable, real accounts':'stand-in',facts,errors,steps:done},null,1));console.log(JSON.stringify(facts));process.exit(failed||!done.length?1:0);
