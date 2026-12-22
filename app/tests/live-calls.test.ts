// What an independent review found on 22 December 2026, kept as tests: calls that end while a permission question is
// open, answers that arrive late, requests that hang, and microphones that must close.
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {LiveClient} from '../src/multiplayer/live/live-client';
import {Live} from '../src/multiplayer/live/live';
const id=(n:number)=>`${String(n).padStart(8,'0')}-0000-4000-8000-000000000000`;
const shared={rev:1,title:'T',kind:'invited',beds:[],pieces:[],steps:[],done:[],keepsakes:[]},entered={conn:id(7),world:id(9),id:id(1),name:'Mark',shared,ice:{}};
const bob={id:id(2),name:'Bob',host:false,place:'earth',x:1,y:0,z:0,yaw:0,speed:0,act:'idle',look:'default',voice:'off',muted:false,state:'online',at:1,friend:false};
const sync=(o:object={})=>({now:1000,id:id(1),at:{place:'earth',x:0,z:0},full:true,peers:[bob],events:[],cursor:0,call:null,...o});
const call=(state:string,outgoing=false,reason:string|null=null)=>({id:id(5),state,reason,outgoing,with:id(2),name:'Bob'});
const calm=async()=>{for(let i=0;i<20;i++)await Promise.resolve()},gate=<T,>()=>{let open!:(v:T)=>void,fail!:(e:Error)=>void;const p=new Promise<T>((a,b)=>{open=a;fail=b});return{p,open,fail}};
type Data=Record<string,unknown>;
const rig=(answer:(a:string,d:Data)=>unknown)=>{let now=0,next:null|(()=>void)=null,ms=0;const asked:[string,Data][]=[];const c=new LiveClient(async(a,d)=>{asked.push([a,d]);const r=await answer(a,d);if(r instanceof Error)throw r;return r},()=>now,{set:(f,t)=>{next=f;ms=t;return f},clear:()=>{next=null}},()=>false);return{c,asked,pass:(n:number)=>{now+=n},step:async()=>{const f=next;next=null;now+=ms;f?.();await calm()}}};

describe('late and lost answers',()=>{
 it('sends this tab’s connection id with everything after entering',async()=>{const r=rig(a=>a==='enter'?entered:sync());await r.c.enter({code:'X'});await r.step();expect(r.asked[0][1].conn).toBeUndefined();expect(r.asked[1][1].conn).toBe(id(7))});
 it('an answer that arrives after leaving changes nothing',async()=>{const g=gate<unknown>(),r=rig(a=>a==='enter'?entered:a==='hangup'?g.p:a==='sync'?sync({call:call('active')}):{});await r.c.enter({code:'X'});await r.step();const h=r.c.hangup(id(5));await r.c.leave();g.open(sync({call:call('ended')}));await h;expect(r.c.snap.phase).toBe('off');expect(r.c.snap.world).toBeNull()});
 it('a trip made while another update is on its way is still sent as a trip',async()=>{const g=gate<unknown>();let n=0;const r=rig(a=>a==='enter'?entered:n++?sync():g.p);await r.c.enter({code:'X'});await r.step();r.c.leapt();g.open(sync());await calm();await r.step();await r.step();expect(r.asked.filter(a=>a[0]==='sync').map(a=>a[1].travel)).toEqual([true,true,false])});
 it('a request that hangs is given up on waking, and its late answer is ignored',async()=>{const g=gate<unknown>();let n=0;const r=rig(a=>a==='enter'?entered:n++?sync():g.p);await r.c.enter({code:'X'});await r.step();r.c.wake();await r.step();expect(n).toBe(1);r.pass(3000);r.c.wake();await r.step();expect(n).toBe(2);expect(r.c.snap.peers).toHaveLength(1);g.open(sync({peers:[]}));await calm();expect(r.c.snap.peers).toHaveLength(1)});
 it('the same words sent again after a lost answer keep their id; new words get a new one',async()=>{let fail=true;const r=rig(a=>a==='enter'?entered:a==='say'?fail?Error('Failed to fetch'):{sent:true}:sync());await r.c.enter({code:'X'});await expect(r.c.say('Hello','world')).rejects.toThrow();fail=false;await r.c.say('Hello','world');await r.c.say('Hello','world');const ids=r.asked.filter(a=>a[0]==='say').map(a=>a[1].id);expect(ids[0]).toBe(ids[1]);expect(ids[2]).not.toBe(ids[1])});
 it('a call this traveller ended stays ended, and the server is told until it agrees',async()=>{let up=false;const r=rig(a=>a==='enter'?entered:a==='hangup'?up?sync():Error('Failed to fetch'):sync({call:call('active')}));await r.c.enter({code:'X'});await r.step();await r.c.hangup(id(5));expect(r.c.snap.call?.state).toBe('ended');await r.step();expect(r.c.snap.call).toBeNull();up=true;await r.step();expect(r.asked.filter(a=>a[0]==='hangup').length).toBeGreaterThan(1)});
 it('each set-up message is handled once, whichever answer brings it',async()=>{const e={n:3,kind:'signal',from:id(2),name:'Bob',at:1,body:{type:'again',data:{gen:'00000000'}}},r=rig(a=>a==='enter'?entered:sync({events:[e],cursor:3}));let n=0;r.c.onSignal=()=>{n++};await r.c.enter({code:'X'});await r.step();await r.c.call(id(2));await r.step();expect(n).toBe(1)});
});

describe('the microphone and calls',()=>{
 beforeEach(()=>{vi.useFakeTimers();const w={addEventListener(){},removeEventListener(){},setInterval,clearInterval,setTimeout,clearTimeout};vi.stubGlobal('window',w);vi.stubGlobal('document',{hidden:false,addEventListener(){},removeEventListener(){}})});
 afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals()});
 /** The real session with a pretend server and a pretend microphone. */
 const live=async(mic:()=>Promise<void>=async()=>{})=>{
  const s={call:null as ReturnType<typeof call>|null,down:false,voice:[] as string[]};
  const l=new Live(async(a,d)=>{if(s.down)throw Error('Failed to fetch');if(a==='enter')return entered;if(a==='voice'){s.voice.push(d.mode+(d.muted?' muted':''));return{}}if(a==='answer'&&d.accept&&s.call?.state==='ringing')s.call=call('active');if(a==='hangup')s.call=call('ended',false,'ended');if(a==='call')s.call=call('ringing',true);return a==='leave'?{}:sync({call:s.call})});
  l.choices={...l.choices,sounds:false};let has=false;Object.defineProperty(l.voice,'hasMic',{get:()=>has});let turn=0;
  l.voice.start=async m=>{const t=++turn;if(!m){has=false;return}await mic();if(t===turn)has=true};l.voice.stop=()=>{turn++;has=false;l.voice.only=null};l.voice.partners=()=>{};
  await l.client.enter({code:'X'});await vi.advanceTimersByTimeAsync(300);return{l,s,has:()=>has,pass:(n:number)=>vi.advanceTimersByTimeAsync(n)};
 };
 it('a call that ends while the browser asks about the microphone leaves it closed',async()=>{const g=gate<void>(),r=await live(()=>g.p);r.s.call=call('ringing');await r.pass(1200);const a=r.l.answer(true);r.s.call=call('ended',false,'cancelled');await r.pass(1200);g.open();await a;await r.pass(50);expect(r.has()).toBe(false);expect(r.l.mode).toBe('off');r.l.dispose()});
 it('a refused microphone while answering changes nothing',async()=>{const r=await live(async()=>{throw Error('no')});r.s.call=call('ringing');await r.pass(1200);await expect(r.l.answer(true)).rejects.toThrow('no');expect(r.l.mode).toBe('off');r.l.dispose()});
 it('calling from listen-only party voice speaks to one person, then goes back to only listening',async()=>{const r=await live();await r.l.talk('party',true);await r.l.call(r.l.snap.peers[0]);expect(r.l.voice.only).toBe(id(2));expect(r.has()).toBe(true);r.s.call=call('active',true);await r.pass(600);expect(r.l.mode).toBe('call');await r.l.hangup();await r.pass(600);expect(r.l.mode).toBe('party');expect(r.l.listening).toBe(true);expect(r.has()).toBe(false);expect(r.s.voice.at(-1)).toBe('party muted');r.l.dispose()});
 it('End call works without a connection, and the voice badge follows when it is back',async()=>{const r=await live();r.s.call=call('ringing');await r.pass(1200);await r.l.answer(true);await r.pass(300);expect(r.l.mode).toBe('call');r.s.down=true;void r.l.hangup();await r.pass(1);expect(r.l.mode).toBe('off');expect(r.has()).toBe(false);await r.pass(1000);r.s.down=false;r.s.call=call('active');await r.pass(9000);expect(r.l.mode).toBe('off');expect(r.s.call?.state).toBe('ended');expect(r.s.voice.at(-1)).toBe('off');r.l.dispose()});
 it('someone who never answered keeps the party voice they had',async()=>{const r=await live();await r.l.talk('party');r.s.call=call('ringing');await r.pass(1200);r.s.call=call('ended',false,'missed');await r.pass(1200);expect(r.l.mode).toBe('party');expect(r.has()).toBe(true);r.l.dispose()});
});
