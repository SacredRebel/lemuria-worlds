import {beforeEach,describe,expect,it} from 'vitest';
import {Player,World,uid} from './world';
import {STONES} from '../../app/src/multiplayer/shared/spots';
import {SEAT_MS} from '../src/room';
let w:World;beforeEach(async()=>{w=new World();await w.open()});
const two=async(a={},b={x:3})=>[await w.player(1,a),await w.player(2,b)] as const;
describe('coming in',()=>{
 it('two people see each other, and each other’s steps',async()=>{const[a,b]=await two();expect(a.sees(b)&&b.sees(a)).toBe(true);b.move({x:4,z:1,speed:2,act:'walk'});await w.go(300);expect(a.at.get(b.me)).toMatchObject({x:4,z:1,act:'walk'})});
 it('somebody new sees everyone where they stand, without waiting for them to move',async()=>{const a=await w.player(1,{x:7});const b=await w.player(2);expect(b.at.get(a.me)?.x).toBe(7)});
 it('refuses a false token, somebody else’s connection, another world and an old game',async()=>{
  const a=await w.player(1),b=await w.player(2);const c=new (a.constructor as new(w:World,n:number)=>Player)(w,3);
  c.dial({conn:a.conn,token:'stand-in.false-token-with-length'});await w.go(300);expect(c.closed).toBe('Sign in required');
  c.dial({conn:a.conn});await w.go(300);expect(c.closed).toMatch(/Join a world first|another device/);
  c.dial({conn:a.conn,token:b.token});await w.go(300);expect(c.closed).toBe('Moved to another device');
  c.dial({conn:a.conn,world:uid(9)});await w.go(300);expect(c.closed).toMatch(/not available/);c.dial({v:99});await w.go(300);expect(c.closed).toBe('reload');
  expect(c.faces.size).toBe(0);expect(a.faces.size).toBe(1);
 });
 it('an account that is in another world gets nothing here, even with the right address',async()=>{
  await w.player(1);const t=w.play.signIn(uid(3)).token,e=w.play.act(t,'create',{title:'Elsewhere',kind:'invited'}) as {conn:string;id:string};
  const c=new (w.players[0].constructor as new(w:World,n:number)=>Player)(w,3);c.token=t;c.conn=e.conn;c.dial();await w.go(600);expect(c.closed).toMatch(/not available/);expect(c.all).not.toContain('Player 1');
 });
 it('a second device takes over, and the first is told',async()=>{const[a,b]=await two();const c=await w.player(2,{x:3});await w.go(300);expect(b.closed).toBe('Moved to another device');expect(a.faces.size).toBe(1);expect(a.sees(c)).toBe(true)});
 it('is full at the number Playground allows',async()=>{w=new World({delay:0,jitter:0,loss:0,play:10},4);await w.open(2);await w.player(1);await w.player(2);await expect(w.player(3)).rejects.toThrow('This world is full')});
});
describe('moving',()=>{
 it('pulls back whoever moves faster than anyone can, and believes a door',async()=>{const[a,b]=await two();a.move({x:900});await w.go(300);expect(a.heard.some(m=>m.type==='pull')).toBe(true);expect(a.body.x).toBe(0);expect(b.at.get(a.me)!.x).toBe(0);
  a.go('house:residence-01-oak-court',5,5);await w.go(300);expect([...b.faces.values()][0].place).toBe('house:residence-01-oak-court')});
 it('never pulls back a sprint, a horse or a slow line',async()=>{w.net={delay:120,jitter:100,loss:.05,play:40};const[a]=await two();let x=0;await w.go(4000,()=>{x+=.95;a.move({x,speed:9.5,act:'run',ride:'horse'})});await w.go(1500);expect(a.heard.some(m=>m.type==='pull')).toBe(false)});
 it('hardly believes wings where nobody can fly',async()=>{const[a]=await two();let x=0;await w.go(3000,()=>{x+=3.5;a.move({x,ride:'wings',speed:35,act:'run'})});expect(a.heard.some(m=>m.type==='pull')).toBe(true)});
 it('drops a late step from the place before',async()=>{const[a,b]=await two();const old=a.stage;a.go('skysea',50,50);await w.go(200);const now=a.stage;a.stage=old;a.move({x:1,z:1});a.stage=now;await w.go(200);expect(b.faces.size).toBe(1);expect(w.room.people.get(a.me)!.body.x).toBe(50)});
 it('two people in the Celestial Kingdom see each other’s gate and fly there, and Playground hears only its plain name',async()=>{
  const told:string[]=[],act=w.play.act.bind(w.play);w.play.act=(t:string,x:string,d:{place?:string})=>{if(x==='sync')told.push(d.place!);return act(t,x,d)};const[a,b]=await two();a.go('celestial-kingdom:g3:5',0,0);b.go('celestial-kingdom:g4:0',3,0);await w.go(1000);
  expect([...b.faces.values()][0].place).toBe('celestial-kingdom:g3:5');let x=0;await w.go(3000,()=>{x+=2.6;a.move({x,ride:'wings',speed:26,act:'air'})});expect(a.heard.some(m=>m.type==='pull')).toBe(false);
  const n=b.ask('say',{id:uid(53),text:'up here',scope:'near'});await w.go(5500);expect(b.answers.get(n)!.ok).toBe(true);expect(new Set(told)).toEqual(new Set(['earth','celestial-kingdom']));
 });
 it('doors cannot be used as a way to be everywhere',async()=>{const[a]=await two();for(let i=0;i<12;i++)a.go('earth',i*500,0);await w.go(300);const x=w.room.people.get(a.me)!.body.x;await w.go(3000);expect(w.room.people.get(a.me)!.body.x).toBe(5500);expect(x).toBeLessThan(5500+1)});
});
describe('blocking',()=>{
 it('neither hears anything of the other from that moment on, and nobody can find a name in a shared thing',async()=>{
  await w.player(1);const a=await w.player(2,{x:STONES.meadow.x,z:STONES.meadow.z}),b=await w.player(3,{x:STONES.meadow.x+1,z:STONES.meadow.z});a.wish('stone:meadow',{do:'hold'});await w.go(300);expect(b.things.get('stone:meadow')).toMatchObject({hold:[a.me]});
  b.ask('block',{to:a.me});await w.go(300);expect(a.sees(b)||b.sees(a)).toBe(false);const from=[a.heard.length,b.heard.length];
  a.move({x:-9.5});b.move({x:-8.5});a.ask('say',{id:uid(77),text:'hello?',scope:'world'});a.wish('stone:meadow',{do:'down'});await w.go(200);expect(JSON.stringify(b.things.get('stone:meadow'))).not.toContain(a.me);a.wish('stone:meadow',{do:'hold'});await w.go(9000);
  expect(JSON.stringify(b.heard.slice(from[1]))).not.toContain(a.me);expect(JSON.stringify(a.heard.slice(from[0]))).not.toContain(b.me);expect(JSON.stringify(b.things.get('stone:meadow'))).toContain('someone');
 });
 it('holds while an older answer from Playground is still on its way',async()=>{w.net.play=150;await w.player(1);const a=await w.player(2),b=await w.player(3);await w.go(4800);b.ask('block',{to:a.me});let seen=false;await w.go(450);await w.go(8000,()=>{seen||=a.sees(b)||b.sees(a)});expect(seen).toBe(false)});
 it('a block made somewhere else counts within seconds',async()=>{await w.player(1);const a=await w.player(2),b=await w.player(3);w.play.blocks.add(uid(2)+'>'+uid(3));await w.go(6000);expect(a.sees(b)||b.sees(a)).toBe(false)});
 it('somebody who was blocked before never appears',async()=>{const a=await w.player(1);w.play.blocks.add(uid(2)+'>'+uid(3));const b=await w.player(2),c=await w.player(3);await w.go(6000);expect(b.sees(c)||c.sees(b)).toBe(false);expect(a.faces.size).toBe(2);expect(c.all).not.toContain(b.me)});
});
describe('going',()=>{
 it('holds a seat for a minute, and gives it back with everything in place',async()=>{const[a,b]=await two();b.cut();await w.go(5000);expect([...a.faces.values()][0].state).toBe('reconnecting');b.dial();await w.go(500);expect(b.heard.some(m=>m.type==='welcome'&&m.resumed)).toBe(true);expect([...a.faces.values()][0].state).toBe('online')});
 it('lets go of the seat after that',async()=>{const[a,b]=await two();b.cut();await w.go(SEAT_MS+1000);expect(a.faces.size).toBe(0)});
 it('works after twenty seconds without a line, when Playground has given the seat up already',async()=>{const[a,b]=await two();b.cut();await w.go(20_000);b.dial();await w.go(800);expect(b.closed).toBe('');expect(a.sees(b)&&b.sees(a)).toBe(true)});
 it('sign-out, removal and closing end it within seconds',async()=>{const[a,b]=await two(),c=await w.player(3);w.play.signOut(c.token);await w.go(6000);expect(c.closed).toBe('Sign in required');a.ask('remove',{to:b.me});await w.go(300);expect(b.closed).toMatch(/not available/);expect(a.faces.size).toBe(0);b.dial();await w.go(400);expect(b.closed).toMatch(/not available|Join a world/);a.ask('close',{});await w.go(300);expect(w.disk.map.size).toBe(0)});
 it('survives Playground being away for a moment, and says so when it stays away',async()=>{const[a,b]=await two();w.down=true;await w.go(15_000);expect(a.closed).toBe('');w.down=false;await w.go(6000);expect(a.sees(b)).toBe(true);w.down=true;await w.go(40_000);expect(a.closed).toMatch(/does not answer/)});
 it('asks for a fresh token in time and goes on',async()=>{const[a,b]=await two();const fresh=w.play.signIn(uid(2));const s=w.play.sessions.get(b.token);w.play.sessions.delete(b.token);w.play.sessions.set(fresh.token,s);const act=w.play.act.bind(w.play);w.play.act=(t:string,x:string,d:object)=>{if(!w.play.sessions.has(t))throw Error('JWT expired');return act(t,x,d)};await w.go(6000);expect(b.heard.some(m=>m.type==='token')).toBe(true);b.send({type:'refresh',token:fresh.token});b.token=fresh.token;await w.go(1000);expect(b.closed).toBe('');expect(a.sees(b)).toBe(true)});
});
describe('talking',()=>{
 it('delivers a message at once, once, and only as far as it goes',async()=>{
  const[a,b]=await two(),c=await w.player(3,{x:200});await w.go(5200);a.ask('say',{id:uid(50),text:'  hi  ',scope:'near'});await w.go(250);const got=(p:Player)=>p.heard.filter(m=>m.type==='heard'&&m.id===uid(50)).length;
  expect([got(b),got(c)]).toEqual([1,0]);a.ask('say',{id:uid(51),text:'all',scope:'world'});await w.go(300);expect(c.all).toContain('"all"');
 });
 it('strangers cannot write to or call somebody privately, until that person opens up',async()=>{const[a,b]=await two(),c=await w.player(3,{x:2});const n=c.ask('call',{to:a.me}),m=c.ask('say',{id:uid(52),text:'psst',scope:'direct',to:a.me});await w.go(300);expect(c.answers.get(n)!.ok||c.answers.get(m)!.ok).toBe(false);const f=b.ask('call',{to:a.me});await w.go(300);expect(b.answers.get(f)!.ok).toBe(true);expect(a.all).toContain('"ringing"');b.ask('hangup',{call:(b.answers.get(f)!.data as {call:{id:string}}).call.id});a.send({type:'reach',reach:'everyone'});w.play.act(a.token,'prefs',{reach:'everyone'});await w.go(500);const q=c.ask('call',{to:a.me});await w.go(300);expect(c.answers.get(q)!.ok).toBe(true)});
 it('voice set-up travels straight across, only when both chose to talk',async()=>{const[a,b]=await two();let n=a.ask('signal',{to:b.me,type:'offer',data:{sdp:'x'}});await w.go(300);expect(a.answers.get(n)!.ok).toBe(false);a.ask('voice',{mode:'party',muted:false});b.ask('voice',{mode:'party',muted:false});await w.go(300);n=a.ask('signal',{to:b.me,type:'offer',data:{sdp:'x'}});await w.go(300);expect(a.answers.get(n)!.ok).toBe(true);await w.go(6000);expect(b.all.split('"offer"').length-1).toBe(1)});
});
describe('people who play by way of the database',()=>{
 it('are seen here, and see those who are here',async()=>{const a=await w.player(1);const t=w.play.signIn(uid(2)).token,e=w.play.act(t,'enter',{code:w.code}) as {conn:string;id:string};let last:{peers:{x:number}[]}|null=null;let x=0;await w.go(8000,()=>{if(w.now%500===0)last=w.play.act(t,'sync',{conn:e.conn,place:'earth',x:x+=.5,y:0,z:0,yaw:0,speed:1,act:'walk',full:true,since:0,rev:0}) as never});
  expect(a.at.get(e.id)!.x).toBeGreaterThan(5);a.move({x:5});await w.go(1500,()=>{if(w.now%500===0)last=w.play.act(t,'sync',{conn:e.conn,place:'earth',x,y:0,z:0,yaw:0,speed:0,act:'idle',full:true,since:0,rev:0}) as never});expect(last!.peers[0].x).toBe(5)});
});
describe('a stranger at the door with broken tools',()=>{
 it('silent lines from one address cannot keep others out, and leave nothing behind',async()=>{let shut=0;for(let i=0;i<300;i++)w.room.join({send:()=>{},close:()=>{shut++}},'there');expect(shut).toBeGreaterThan(200);const a=await w.player(1);expect(a.closed).toBe('');await w.go(7000);expect(shut).toBe(300)});
 it('a room nobody was let into has nothing to remember',async()=>{expect(w.room.used).toBe(false);await w.player(1);expect(w.room.used).toBe(true)});
 it('the same question cannot be put to somebody over and over',async()=>{const[a,b]=await two();let asked=0;for(let i=0;i<20;i++){a.wish('duo:'+a.me,{do:'ask',who:b.me,what:'dance'});await w.go(120);if((b.thing<{stage:string}>('duo:'+a.me))?.stage==='asked'){asked++;b.wish('duo:'+a.me,{do:'no'});await w.go(120)}}expect(asked).toBeLessThanOrEqual(5);expect(a.refused.at(-1)).toMatch(/Give/)});
 it('whoever goes to another world with the same connection is let go here at the next look',async()=>{const[a,b]=await two();const t=b.token,e=w.play.act(t,'create',{title:'Elsewhere',kind:'invited',takeover:true}) as {world:string;conn:string};w.room.people.get(b.me)!.conn=e.conn;await w.go(6000);expect(b.closed).toMatch(/not available/);expect(a.faces.size).toBe(0)});
 it('ten thousand broken messages change nothing for the others',async()=>{
  const[a,b]=await two(),c=await w.player(3);const junk=()=>{const k=Math.floor(Math.random()*8);return k===0?'{':k===1?'x'.repeat(30_000):k===2?JSON.stringify({type:'wish',id:'w-1234567',thing:'stone:meadow',wish:{do:'hold',extra:1}}):k===3?new Uint8Array(Math.floor(Math.random()*40)).map(()=>Math.random()*256):k===4?JSON.stringify({type:'ask',n:1,action:'create',data:{}}):k===5?JSON.stringify({type:'place',stage:1,place:'../x',x:1,y:1,z:1,yaw:0,travel:true}):k===6?JSON.stringify({type:'hello',v:1}):'null'};
  const stranger=()=>w.room.join({send:()=>{},close:()=>{}},'there');let s=stranger();for(let i=0;i<10_000;i++){if(i%2)c.raw(junk());else s.frame(junk());if(i%500===0){await w.go(50);s=stranger()}}
  await w.go(1000);expect(c.closed).not.toBe('');b.move({x:3.5});await w.go(200);expect(a.at.get(b.me)!.x).toBe(3.5);
 });
});
describe('the safety list',()=>{
 const everyone=(p:Player)=>p.send({type:'reach',reach:'everyone'}),open=async(p:Player)=>{everyone(p);await w.go(600);w.play.act(p.token,'prefs',{reach:'everyone'})};
 it('B2: nearby voice goes only where both let the other reach them',async()=>{
  const a=await w.player(1),c=await w.player(3,{x:2});for(const p of[a,c])p.ask('voice',{mode:'near',muted:false});await w.go(300);
  const face=(p:Player,o:Player)=>[...p.faces.values()].find(f=>f.id===o.me)!.voice,offer=async(p:Player,o:Player)=>{const n=p.ask('signal',{to:o.me,type:'offer',data:{sdp:'x'}});await w.go(400);return p.answers.get(n)!.ok},before=w.asked.filter(x=>x==='signal').length;
  expect(await offer(a,c)).toBe(false);await open(c);expect(await offer(a,c),'the one who asks is not open to the other').toBe(false);expect(w.asked.filter(x=>x==='signal').length,'Playground is not even asked').toBe(before);expect(c.all).not.toContain('"sdp"');expect(face(a,c),'nobody is shown a voice they could not hear').toBe('off');
  await open(a);await w.go(300);expect(face(a,c)).toBe('near');expect(await offer(a,c)).toBe(true);expect(c.all).toContain('"sdp"')});
 for(const safety of[true,false])it('B4: a line goes out once for each id, whatever is sent under it later'+(safety?'':', also with the older database'),async()=>{
  w.play.safety=safety;const a=await w.player(1),b=await w.player(2,{x:1}),say=async(text:string,id:string)=>{const n=a.ask('say',{id,text,scope:'world'});await w.go(400);return a.answers.get(n)!};
  expect((await say('good evening',uid(71))).ok).toBe(true);expect((await say('something nasty',uid(71))).ok).toBe(true);expect((await say('something nasty',uid(71).toUpperCase())).ok).toBe(true);await w.go(6000);expect(b.all).toContain('good evening');expect(b.all).not.toContain('nasty');expect(b.heard.filter(m=>m.type==='heard'&&m.kind==='chat')).toHaveLength(1);
  // Said past the room first, harmless; then through the room under the same id.
  w.play.act(a.token,'say',{conn:a.conn,id:uid(72),text:'harmless',scope:'world'});await w.go(6000);await say('something nasty',uid(72));await w.go(6000);expect(b.all).not.toContain('nasty');
  a.ask('say',{id:uid(73),text:'first words',scope:'world'});a.ask('say',{id:uid(73),text:'something nasty',scope:'world'});await w.go(6000);expect(b.all).toContain('first words');expect(b.all).not.toContain('nasty')});
 it('C1: many small steps to the side are no faster than walking',async()=>{const a=await w.player(1);await w.go(1000);for(let i=0;i<100;i++){a.stage=(a.stage+1)&255;a.send({type:'place',stage:a.stage,place:'earth',x:i*5.9,y:0,z:0,yaw:0,travel:false});await w.go(20);if(i===98)expect(w.room.people.get(a.me)!.body.x).toBeLessThan(80)}});
 it('C2: eight silent lines for each address; whoever greets is not silent',async()=>{const shut:string[]=[],line=(from:string)=>w.room.join({send:()=>{},close:(_c:number,why:string)=>{shut.push(why)}} as never,from);for(let i=0;i<40;i++)line('one');expect(shut).toHaveLength(32);line('two');expect(shut).toHaveLength(32);const a=await w.player(1);expect(a.closed).toBe('')});
 it('only friends are shown as friends',async()=>{const a=await w.player(1);await w.player(2,{x:1});await w.player(3,{x:2});await w.go(1000);expect(Object.fromEntries([...a.faces.values()].map(f=>[f.name,f.friend]))).toEqual({'Player 2':true,'Player 3':false})});
 it('a slow answer from before two people became friends does not undo it',async()=>{
  const a=await w.player(1),c=await w.player(3,{x:2}),act=w.play.act.bind(w.play),friends=()=>[...a.faces.values()].find(f=>f.id===c.me)!.friend;await w.go(4000);let slow=false;
  // One question of a's is answered by Playground before, and that answer arrives three seconds later than all others.
  w.play.act=(t:string,x:string,d:Record<string,unknown>)=>{const r=act(t,x,d);if(!slow&&x==='sync'&&t===a.token){slow=true;w.net.play=3000;queueMicrotask(()=>{w.net.play=30})}return r};
  for(let i=0;i<80&&!slow;i++)await w.go(100);expect(slow).toBe(true);expect(friends()).toBe(false);a.ask('befriend',{to:c.me});c.ask('befriend',{to:a.me});await w.go(1200);expect(friends()).toBe(true);
  for(let i=0;i<30;i++){await w.go(100);expect(friends()).toBe(true)}});
 it('C3: a late answer about the line from before does not close the new one',async()=>{
  const a=await w.player(1),act=w.play.act.bind(w.play);let late=false;await w.go(4000);w.play.act=(t:string,x:string,d:Record<string,unknown>)=>{if(late&&x==='sync'&&d.conn===a.conn)throw Error('Moved to another device');return act(t,x,d)};
  w.net.play=900;await w.go(1500);late=true;const b=new Player(w,1);const was=w.net.play;const e=act(b.token,'enter',{code:w.code,takeover:true}) as {conn:string;id:string};b.conn=e.conn;b.me=e.id;w.players.push(b);b.dial();await w.go(9000);w.net.play=was;expect(b.closed).toBe('');expect(w.room.people.get(b.me)?.talk,'the second device still plays').toBeTruthy()});
});
