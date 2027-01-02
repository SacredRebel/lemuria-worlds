import {inEye} from '../src/multiplayer/live/in-eye';
import {readdirSync,readFileSync} from 'node:fs';
import {planRoute,readInteraction,residenceWorld,standBeside,type Place} from '../src/worlds/residences/residence-walk';
import {describe,expect,it,vi} from 'vitest';
import {cleanCode,readEntered,readPeer,readShared,readSync,showCode,type Peer} from '../src/multiplayer/live/protocol';
import {Track} from '../src/multiplayer/live/smoothing';
import {LiveClient,MENU,pace,rest,verdict} from '../src/multiplayer/live/live-client';
import {loudness,micReason,mixFor,partners,side} from '../src/multiplayer/live/voice-rules';
import {LIVE_CHECKS,liveAccepted,liveGate} from '../src/multiplayer/live/live-gate';
import {ACTIVITIES,MEETING,placeName,placeRoute,progress,stepHere,TOUR,whereabouts} from '../src/multiplayer/live/places';
import {readChoices} from '../src/multiplayer/live/live';
import {safeReturnPath} from '../src/plugs/auth-rules';
import record from '../../community/live-acceptance.json';
const id=(n:number)=>`${String(n).padStart(8,'0')}-0000-4000-8000-000000000000`;
const peer=(n:number,o:Partial<Peer>={}):Peer=>({id:id(n),name:'P'+n,host:false,place:'earth',x:0,y:0,z:0,yaw:0,speed:0,act:'idle',look:'default',voice:'off',muted:false,state:'online',at:0,friend:false,...o});
const shared={rev:1,title:'T',kind:'invited',beds:[],pieces:[],steps:[],done:[],keepsakes:[]};
const sync=(o:object={})=>({now:1000,id:id(1),at:{place:'earth',x:0,z:0},full:true,peers:[],events:[],cursor:0,call:null,...o});

describe('protocol',()=>{
 it('drops anything malformed instead of repairing it',()=>{
  expect(readPeer(peer(2))).toBeTruthy();for(const bad of[{x:NaN},{x:9e9},{act:'fly'},{place:'<b>'},{id:'2'},{name:''},{speed:-1},{voice:'loud'},{state:'x'}])expect(readPeer({...peer(2),...bad})).toBeNull();
  expect(readPeer({...peer(2),look:'https://evil/x.glb'})?.look).toBe('default');
  const s=readSync(sync({peers:[peer(2),{junk:1}],events:[{n:1,kind:'chat',from:id(2),name:'P2',at:5,body:{text:'<img onerror=x>',scope:'world'}},{n:2,kind:'chat',from:id(2),name:'P2',at:5,body:{text:'x'.repeat(281),scope:'world'}},{n:3,kind:'signal',from:id(2),name:'P2',at:5,body:{type:'offer',data:{gen:'a'}}},{n:4,kind:'signal',from:id(2),name:'P2',at:5,body:{type:'eval',data:{}}}]}))!;
  expect(s.peers).toHaveLength(1);expect(s.chat).toHaveLength(1);expect(s.signals).toHaveLength(1);expect(readSync({...sync(),cursor:-1})).toBeNull();expect(readShared({...shared,pieces:[{id:id(1),piece:'table',x:99,z:0,turn:0}]})?.pieces).toEqual([]);
 });
 it('accepts only real relay addresses and readable codes',()=>{
  const e=readEntered({conn:id(7),world:id(9),id:id(1),name:'Mark',shared,ice:{stun:['stun:a.b:3478','https://x'],turn:['turn:a.b','javascript:1'],username:'u',credential:'c'}})!;expect(e.ice).toEqual({stun:['stun:a.b:3478'],turn:['turn:a.b'],username:'u',credential:'c'});
  expect(cleanCode('abcde-fgh23')).toBe('ABCDEFGH23');expect(cleanCode('abc')).toBeNull();expect(cleanCode('ABCDEFGHI0')).toBeNull();expect(showCode('ABCDEFGH23')).toBe('ABCDE-FGH23');
 });
});
describe('remote movement',()=>{
 const pose=(x:number,speed=4)=>({place:'earth',x,y:0,z:0,yaw:0,speed,act:'run' as const});
 it('settles as fast on a slow screen as on a quick one',()=>{const delay=(fps:number)=>{const t=new Track();for(let i=0;i<=20;i++)t.add({place:'earth',x:i*.1,y:0,z:0,yaw:0,speed:1,act:'walk'} as never,i*100);for(let n=0;n<=3*fps;n++)t.at(2000+n*1000/fps);return t.delay};expect(Math.abs(delay(4)-delay(60))).toBeLessThan(5)});
 it('glides between arrivals and ends exactly where the traveller stopped',()=>{const t=new Track();for(let n=0;n<=10;n++)t.add(pose(n*.8,n===10?0:4),n*200);let last=t.at(384)!.x;for(let now=400;now<4000;now+=16){const p=t.at(now)!;expect(p.x-last).toBeLessThan(.2);expect(p.x).toBeGreaterThanOrEqual(last-1e-6);last=p.x}expect(last).toBeCloseTo(8,2)});
 it('never blinks across after a gap, but does for real travel',()=>{const t=new Track();t.add(pose(0),0);t.add(pose(1),250);for(let n=300;n<1500;n+=16)t.at(n);t.add(pose(7),1500);let prev=t.at(1500)!.x,most=0;for(let n=1516;n<4000;n+=16){const x=t.at(n)!.x;most=Math.max(most,x-prev);prev=x}expect(most).toBeLessThan(.2);expect(prev).toBeCloseTo(7,1);t.add(pose(500),4000);expect(t.at(4016)!.x).toBe(500)});
 it('keeps a walker moving when the news is late: 260 ms each way, both sides asking twice a second',()=>{const t=new Track();let still=0,frames=0,last=0;const news:{t:number;now:number}[]=[];for(let n=0;n<60;n++)news.push({t:n*520,now:n*520+260+(n%3)*170});
  for(let now=0;now<30000;now+=16){while(news.length&&news[0].now<=now){const k=news.shift()!;t.add(pose(k.t/1000*3,3),k.t,false,k.now)}const p=t.at(now);if(p&&now>5000){frames++;if(p.x-last<.005)still++}if(p)last=p.x}expect(still/frames).toBeLessThan(.02)});
 it('prefers positions straight from the traveller while they are fresh',()=>{const t=new Track();t.add(pose(1),1000,true);t.add(pose(5),1200);t.add(pose(1.1),1300,true);expect(t.at(3000)!.x).toBeLessThan(1.6)});
});
describe('who hears whom',()=>{
 const me={place:'earth',x:0,y:0,z:0,yaw:0,speed:0,act:'idle' as const},none=new Set<string>();
 it('fades with distance and is silent at the radius',()=>{expect(loudness(1)).toBe(1);expect(loudness(18)).toBe(0);expect(loudness(NaN)).toBe(0);for(let d=3;d<18;d++)expect(loudness(d+1)).toBeLessThan(loudness(d));expect(side(me,0,{x:5,z:0})).toBeGreaterThan(.5);expect(side(me,Math.PI,{x:5,z:0})).toBeLessThan(-.5)});
 it('nearby voice needs the same place, both sides on, and closeness, without flicker at the edge',()=>{const near=peer(2,{friend:true,voice:'near',x:10}),edge=peer(3,{friend:true,voice:'near',x:30}),off=peer(4,{x:2}),house=peer(5,{friend:true,voice:'near',place:'house:a',x:1});expect(partners('near',me,[near,edge,off,house],null,none)).toEqual([near.id]);expect(partners('near',me,[edge],null,new Set([edge.id]))).toEqual([edge.id])});
 it('a private call connects those two only, whatever others have switched on',()=>{const a=peer(2,{voice:'call'}),b=peer(3,{voice:'near',x:1}),c=peer(4,{voice:'party'}),call={id:id(9),state:'active' as const,reason:null,outgoing:true,with:a.id,name:'P2'};expect(partners('call',me,[a,b,c],call,none)).toEqual([a.id]);expect(partners('call',me,[a],{...call,state:'ringing'},none)).toEqual([]);expect(partners('near',me,[a],null,none)).toEqual([]);expect(partners('off',me,[b,c],null,none)).toEqual([])});
 it('walls dull a nearby voice and never a call',()=>{const o={radius:18,stereo:true,volume:1,room:(q:{x:number})=>q.x>.5?'b':'a'},p=peer(2,{x:2,voice:'near'}),n=mixFor('near',me,0,p,null,o);expect(n.dull).toBe(true);expect(n.gain).toBeCloseTo(.35);expect(mixFor('call',me,0,p,null,o)).toEqual({gain:1,pan:0,dull:false});expect(mixFor('near',me,0,{...p,place:'house:a'},null,o).gain).toBe(0)});
 it('explains a refused microphone plainly',()=>{expect(micReason({name:'NotAllowedError'})).toMatch(/not allowed/);expect(micReason({name:'NotFoundError'})).toMatch(/No microphone/);expect(micReason({name:'NotReadableError'})).toMatch(/Another app/)});
});
describe('connection',()=>{
 const rig=(answers:(a:string,d:Record<string,unknown>)=>unknown)=>{let now=0,next:null|(()=>void)=null,ms=0;const asked:string[]=[];const c=new LiveClient(async(a,d)=>{asked.push(a);const r=answers(a,d);if(r instanceof Error)throw r;return r},()=>now,{set:(f,t)=>{next=f;ms=t;return f},clear:()=>{next=null}},()=>false);return{c,asked,wait:()=>ms,step:async()=>{const f=next;next=null;now+=ms;f?.();for(let i=0;i<8;i++)await Promise.resolve()}}};
 const entered={conn:id(7),world:id(9),id:id(1),name:'Mark',shared,ice:{}};
 it('enters, updates, keeps one copy of each message and reports who left',async()=>{let peers=[peer(2)];const r=rig(a=>a==='enter'?entered:sync({peers,events:[{n:1,kind:'chat',from:id(2),name:'P2',at:5,body:{text:'hi',scope:'world'}}],cursor:1}));await r.c.enter({code:'X'});await r.step();await r.step();expect(r.c.snap.chat).toHaveLength(1);expect(r.c.snap.peers).toHaveLength(1);peers=[];await r.step();expect(r.c.snap.peers).toHaveLength(0);expect(r.c.tracks.size).toBe(0)});
 it('whoever is muted is not read, before and after, until that is taken back',async()=>{let n=1;const r=rig(a=>a==='enter'?entered:sync({peers:[peer(2),peer(3)],events:[{n,kind:'chat',from:id(2),name:'P2',at:5,body:{text:'two '+n,scope:'world'}},{n:n+1,kind:'chat',from:id(3),name:'P3',at:5,body:{text:'three '+n,scope:'world'}}],cursor:n+1}));const who=()=>r.c.snap.chat.map(c=>c.from.slice(0,8));await r.c.enter({code:'X'});await r.step();expect(who()).toHaveLength(2);r.c.hush(id(2),true);expect(who()).toEqual(['00000003']);n=3;await r.step();expect(who()).toEqual(['00000003','00000003']);r.c.hush(id(2),false);n=5;await r.step();expect(who()).toContain('00000002')});
 it('backs off when the network drops, rejoins the same world, and never leaves by itself',async()=>{let down=true;const r=rig(a=>a==='enter'?entered:down?Error('Failed to fetch'):sync());await r.c.enter({code:'X'});await r.step();expect(r.c.snap.phase).toBe('reconnecting');const first=r.wait();await r.step();expect(r.wait()).toBeGreaterThan(first);for(let i=0;i<9;i++)await r.step();expect(r.wait()).toBeLessThanOrEqual(4000);expect(r.c.snap.world).toBe(id(9));down=false;await r.step();expect(r.c.snap.phase).toBe('live')});
 it('re-enters when the server forgot us and stops when another device took over',async()=>{let say:unknown=Error('Join a world first');const r=rig(a=>a==='enter'?entered:say);await r.c.enter({code:'X'});await r.step();expect(r.c.snap.phase).toBe('live');expect(r.asked.filter(a=>a==='enter')).toHaveLength(2);say=Error('Moved to another device');await r.step();expect(r.c.snap.phase).toBe('off');expect(r.c.snap.ended).toMatch(/another device/)});
 it('comes back by itself after a long time without a line, when the server has forgotten the seat meanwhile',async()=>{let say:unknown=Error('Failed to fetch');const r=rig(a=>say instanceof Error&&/fetch/.test(say.message)?say:a==='enter'?entered:say);say=sync();await r.c.enter({code:'X'});await r.step();say=Error('Failed to fetch');for(let i=0;i<30;i++)await r.step();expect(r.c.snap.phase).toBe('reconnecting');say=Error('Join a world first');await r.step();expect(r.c.snap.phase).toBe('live');expect(r.asked.at(-1)).toBe('enter')});
 it('keeps the pace to what is needed',()=>{const o={hidden:false,setup:false,me:{...MENU,place:'earth'}};expect(pace({...o,peers:[]})).toBe(1000);expect(pace({...o,peers:[peer(2)]})).toBe(200);expect(pace({...o,peers:[peer(2,{x:500})]})).toBe(500);expect(pace({...o,hidden:true,peers:[peer(2)]})).toBe(3000);expect([rest(200,20),rest(200,150),rest(200,900),rest(200,-5)]).toEqual([180,50,30,200]);expect(verdict('Slow down')).toBe('wait');expect(verdict('boom')).toBe('network')});
 it('standing up: travel and walking end a gesture',async()=>{const r=rig(()=>entered),here={place:'earth',x:0,y:0,z:0,yaw:0,speed:0,act:'idle' as const};r.c.source=()=>here;r.c.gesture('sit',1e6);expect(r.c.pose().act).toBe('sit');r.c.leapt();expect(r.c.pose().act).toBe('idle');r.c.gesture('sit',1e6);here.speed=2;expect(r.c.pose().act).toBe('idle');here.speed=0;expect(r.c.pose().act).toBe('idle')});
});
describe('places on the land',()=>{
 it('someone who joins a friend at the gate of any house can walk in from where they land',()=>{
  const root=new URL('../../assets/export/worlds/',import.meta.url);let houses=0;
  for(const dir of['residences/','sacred/'])for(const f of readdirSync(new URL(dir,root)).filter(n=>n.endsWith('.glb')&&!n.includes('lod1'))){
   const b=readFileSync(new URL(dir+f,root)),ix=readInteraction(JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString()));if(!ix)continue;houses++;
   const w=residenceWorld(ix),d=ix.doors[0],gate:Place={level:0,p:{x:ix.markers.exit[0],z:ix.site.z1-1.2}},door:Place={level:0,p:{x:d.position[0]-d.normal[0]*1.3,z:d.position[2]-d.normal[1]*1.3}};
   for(const at of[gate.p,{x:0,z:Math.min(12,ix.site.z1-1.2)}]){const spot=standBeside(w,gate,0,at);expect(spot&&planRoute(w,spot,door),f+' '+JSON.stringify(at)).toBeTruthy()}
  }
  expect(houses).toBe(32);
 });
 it('no shared step or tour stop stands in or against a building: arriving there would move people to its door',()=>{
  const w=JSON.parse(readFileSync(new URL('../../assets/export/worlds/living-earth/world.json',import.meta.url),'utf8')) as {buildings:{name:string;x:number;z:number;yaw:number;w:number;d:number}[]};
  const spots=[...ACTIVITIES.flatMap(a=>a.steps),...TOUR].filter(s=>s.place==='earth');expect(spots.length).toBeGreaterThan(15);
  for(const s of spots)for(const b of w.buildings){const c=Math.cos(b.yaw),n=Math.sin(b.yaw),x=s.x-b.x,z=s.z-b.z;const inside=Math.abs(c*x-n*z)<b.w/2+2.5&&Math.abs(n*x+c*z)<b.d/2+2.5;expect(inside,s.label+' and '+b.name).toBe(false)}
 });
});
describe('gate',()=>{
 const good={accepted:true,required:[...LIVE_CHECKS],evidence:'https://github.com/SacredRebel/x/issues/1',approvedBy:'Owner',approvedAt:'2026-12-22',migration:'a'.repeat(40)};
 it('is shut in this repository until the owner records acceptance',()=>{expect(record.accepted).toBe(false);expect(record.required).toEqual([...LIVE_CHECKS]);expect(liveGate({flag:'true',host:'lemuria-worlds.vercel.app',backend:'https://prxxjicrzhfosqggqtup.supabase.co',signedIn:true}).open).toBe(false)});
 it('needs the record, the flag, a backend and a signed-in player',()=>{const i={flag:'true',host:'x.app',backend:'https://b.co',signedIn:true,record:good};expect(liveGate(i).open).toBe(true);for(const bad of[{flag:undefined},{backend:null},{signedIn:false},{record:{...good,migration:null}},{record:{...good,evidence:'https://evil.example/'}},{record:{...good,required:[]}}])expect(liveGate({...i,...bad}).open).toBe(false);expect(liveAccepted(null)).toBe(false)});
 it('the local test path cannot open on a deployment',()=>{const i={local:'true',host:'localhost',backend:'http://localhost:54321',signedIn:true};expect(liveGate(i).open).toBe(true);expect(liveGate({...i,host:'lemuria-worlds.vercel.app'}).open).toBe(false);expect(liveGate({...i,backend:'https://prxxjicrzhfosqggqtup.supabase.co'}).open).toBe(false);expect(liveGate({...i,backend:'http://localhost.evil.com'}).open).toBe(false)});
});
describe('places and shared play',()=>{
 it('every tour stop and meeting place opens a real page and says what is real',()=>{for(const t of TOUR){expect(placeRoute(t.place)).toBeTruthy();expect(t.label.length).toBeLessThanOrEqual(24);expect(['land','proposed','concept']).toContain(t.truth)}expect(placeRoute(MEETING.place)).toBe('/worlds/sacred?building=octave-hearth-house');expect(placeRoute('house:residence-01-oak-court')).toBe('/worlds/residences?residence=oak-court');for(const bad of['menu','house:../x','house:x?next=//evil'])expect(placeRoute(bad)).toBeNull();expect(placeName(MEETING.place)).toBe('Octave Hearth House')});
 it('says where people are',()=>{const me={...MENU,place:'earth'};expect(whereabouts(me,peer(2,{x:5}))).toBe('Here with you');expect(whereabouts(me,peer(2,{x:650,z:-30}))).toMatch(/Founders Estates · 651 m away/);expect(whereabouts(me,peer(2,{place:MEETING.place}))).toBe('In Octave Hearth House');expect(whereabouts(me,peer(2,{state:'reconnecting'}))).toMatch(/Reconnecting/);expect(whereabouts(me,peer(2,{state:'away'}))).toMatch(/^Away/)});
 it('five activities, offered only where they happen and only until done',()=>{expect(ACTIVITIES).toHaveLength(5);const s=readShared(shared)!;expect(stepHere(s,{place:'earth',x:-1120,z:-221})?.step.step).toBe('clear-north');expect(stepHere({...s,steps:['habitat/clear-north']},{place:'earth',x:-1120,z:-221})).toBeNull();expect(stepHere(s,{place:'house:a',x:-1120,z:-221})).toBeNull();expect(progress({...s,beds:[{bed:0,crop:'clover',care:2},{bed:1,crop:'clover',care:1}]},ACTIVITIES[0])).toEqual({done:1,of:4,complete:false})});
 it('sign-in can return to Living Earth; damaged settings fall back',()=>{expect(safeReturnPath('/worlds/living-earth')).toBe('/worlds/living-earth');expect(readChoices('{bad').radius).toBe(18);expect(readChoices('{"radius":999,"talk":"x"}')).toMatchObject({radius:24,talk:'open'});vi.restoreAllMocks()});
});

describe('somebody standing where the eye is',()=>{
 it('is not drawn from inside, is drawn a step away, and does not flicker on the edge',()=>{
  const at={x:4,y:10,z:-3},eye=(dx:number,h=1.6)=>({x:4+dx,y:10+h,z:-3});
  expect(inEye(eye(0),at)).toBe(true);expect(inEye(eye(1.1),at)).toBe(false);
  expect(inEye(eye(.9),at)).toBe(false);expect(inEye(eye(.9),at,true)).toBe(true);
  expect(inEye(eye(0,4),at),'looking down from above').toBe(false);
 });
});
