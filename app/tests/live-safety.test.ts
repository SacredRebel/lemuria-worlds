// The safety list (docs/tasks/MULTIPLAYER.md), the game's part, against the stand-in with the new database rules and with the old.
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {StandIn} from '../scripts/live/stand-in.mjs';
import {Live} from '../src/multiplayer/live/live';
import {partners} from '../src/multiplayer/live/voice-rules';
import {readHome,readPeer,readShared,type Peer} from '../src/multiplayer/live/protocol';
import {nameTrouble,shownName,shownTitle} from '../src/multiplayer/live/words';
const uid=(n:number)=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
describe('who may reach me, and taking a block back',()=>{
 let kept:Map<string,string>,alive:Live[];
 beforeEach(()=>{vi.useFakeTimers();alive=[];kept=new Map();const on={addEventListener(){},removeEventListener(){}};vi.stubGlobal('window',{...on,setInterval,clearInterval,setTimeout,clearTimeout});vi.stubGlobal('document',{hidden:false,...on});vi.stubGlobal('localStorage',{getItem:(k:string)=>kept.get(k)??null,setItem:(k:string,v:string)=>{kept.set(k,v)}})});
 afterEach(()=>{for(const l of alive)l.dispose();vi.useRealTimers();vi.unstubAllGlobals()});
 const world=(safety:boolean)=>{const play=new StandIn({people:[1,2,3].map(n=>({uid:uid(n),name:'Player '+n})),now:()=>Date.now(),safety}),asked:[string,Record<string,unknown>][]=[];
  const live=(n:number)=>{const{token}=play.signIn(uid(n)),l=new Live(async(a,d)=>{asked.push([a,d]);const c=(l.client as unknown as {conn:string|null}).conn;return JSON.parse(JSON.stringify(play.act(token,a,{...d,...(c&&d.conn===undefined?{conn:c}:{})})))});alive.push(l);return l};return{play,asked,live,reach:(n:number)=>play.people.get(uid(n)).reach}};
 const rest=(ms=700)=>vi.advanceTimersByTimeAsync(ms);
 it('B1: the choice goes to Playground when the game starts and when it changes',async()=>{
  kept.set('lemuria:live-choices:v1',JSON.stringify({reach:'quiet'}));const w=world(true),l=w.live(1);expect(l.choices.reach).toBe('quiet');
  await l.refresh();await rest();expect(w.reach(1)).toBe('quiet');l.choose({reach:'everyone'});await rest();expect(w.reach(1)).toBe('everyone')});
 it('B1: what was chosen on the phone also counts on the computer, and a choice that could not be sent is sent later',async()=>{
  const w=world(true),l=w.live(1);await l.refresh();await rest();w.play.people.get(uid(1)).reach='quiet';await l.refresh();await rest();expect(l.choices.reach).toBe('quiet');
  const act=w.play.act;w.play.act=()=>{throw Error('Failed to fetch')};l.choose({reach:'everyone'});await rest();w.play.act=act;expect(w.reach(1)).toBe('quiet');await l.refresh();await rest();expect(w.reach(1)).toBe('everyone');expect(l.choices.reach).toBe('everyone')});
 it('B1: an older Playground that knows nothing of it is no error',async()=>{const w=world(false),l=w.live(1);await l.refresh();await rest();l.choose({reach:'quiet'});await rest();expect(w.asked.filter(([a,d])=>a==='prefs'&&d.reach).map(([,d])=>d.reach)).toEqual(['friends','quiet']);expect(l.notes).toEqual([]);expect(l.home!.blocked).toBeUndefined();expect(l.choices.reach).toBe('quiet')});
 it('B8: a block stands in a list and can be taken back; the id in it is not anybody’s account',async()=>{
  const w=world(true),a=w.live(1),b=w.live(2);await a.client.create({title:'Here',kind:'invited',guided:false});await b.client.enter({code:a.snap.shared!.code!});await rest(1500);const id=a.snap.peers[0].id;await a.client.block(id);await rest();await a.refresh();
  expect(a.home!.blocked).toMatchObject([{name:'Player 2'}]);const{person}=a.home!.blocked![0];expect([id,uid(2)]).not.toContain(person);await a.unblock(person);expect(a.home!.blocked).toEqual([]);expect(w.play.blocked(uid(1),uid(2))).toBe(false)});
});
describe('B2: nearby voice',()=>{
 const at=(o:Partial<Peer>):Peer=>({id:uid(9),name:'x',place:'earth',x:2,y:0,z:0,yaw:0,speed:0,act:'idle',look:'default',host:false,voice:'near',muted:false,state:'online',at:1,friend:false,...o}),me=at({x:0});
 it('opens no line to a stranger who walks up, until the player lets everyone reach them',()=>{expect(partners('near',me,[at({})],null,new Set())).toEqual([]);expect(partners('near',me,[at({friend:true})],null,new Set())).toEqual([uid(9)]);expect(partners('near',me,[at({})],null,new Set(),true)).toEqual([uid(9)])});
 it('a party is an open invitation and stays as it was',()=>{expect(partners('party',me,[at({voice:'party'})],null,new Set())).toEqual([uid(9)])});
});
describe('B7: names and titles',()=>{
 it('a name keeps to one alphabet and does not look like the people who run this',()=>{
  for(const n of['Amara','Zoë','Žofie Nováková','Анна','Ελένη','山田 はな','김민지','عمر','Player 2','Traveller 4F2A','Madmina'])expect(nameTrouble(n),n).toBeNull();
  for(const n of['Аmara','Pаul','Admin','adm1n','Adrnin','ＡＤＭＩＮ','Moderators','The Official One','Sys\u200btem'])expect(nameTrouble(n),n).not.toBeNull();expect(shownName('Pаul')).toBe('Traveller');
  for(const n of['Shithead','f u c k','Sh1t Joe'])expect(nameTrouble(n),n).not.toBeNull();expect(shownName('Shithead Joe')).toBe('•••••••• Joe');expect(shownTitle('Our sanctuary')).toBe('Our sanctuary')});
 it('everybody sees the covered form: over heads, in lists, in invitations and as the title of a world',()=>{
  const peer={id:uid(1),name:'Shithead',place:'earth',x:0,y:0,z:0,yaw:0,speed:0,act:'idle',voice:'off',state:'online',at:1};expect(readPeer(peer)!.name).toBe('••••••••');
  expect(readShared({rev:1,title:'Shit world',kind:'invited',waypoint:{place:'earth',x:0,z:0,label:'Shit',by:'Pаul'}})).toMatchObject({title:'•••• world',waypoint:{label:'••••',by:'Traveller'}});
  const h=readHome({me:{name:'Shithead'},friends:[{contact:uid(1),name:'Pаul',state:'accepted',title:'Shit world'}],invites:[{id:uid(2),from:'Shithead',title:'Shit world',at:1}],worlds:[{id:uid(3),title:'Shit world',kind:'invited'}]})!;expect(JSON.stringify({...h,me:null})).not.toMatch(/shit/i);expect(h.friends[0].name).toBe('Traveller');expect(h.me.name,'their own name stays as it is in their own field').toBe('Shithead')});
});
it('B3, B8, B9: the words on the page are true',()=>{const page=readFileSync(new URL('../src/multiplayer/live/LivePages.tsx',import.meta.url),'utf8'),hud=readFileSync(new URL('../src/multiplayer/live/LiveHud.tsx',import.meta.url),'utf8');expect(hud.split('<AddressNote').length+page.split('<AddressNote').length).toBeGreaterThanOrEqual(4);expect(page).toContain('an answer may not come');expect(page).not.toContain('no unblock button')});
describe('going to a friend who is somewhere else',()=>{
 beforeEach(()=>{vi.useFakeTimers();const on={addEventListener(){},removeEventListener(){}};vi.stubGlobal('window',{...on,setInterval,clearInterval,setTimeout,clearTimeout});vi.stubGlobal('document',{hidden:false,...on});vi.stubGlobal('localStorage',{getItem:()=>null,setItem:()=>{}})});
 afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals()});
 const join=async()=>{const went:string[]=[],l=new Live(async()=>({}));l.go=r=>{went.push(r)};const c=l.client as unknown as {put:(x:object)=>void;enter:()=>Promise<void>};c.enter=async()=>c.put({phase:'live',way:'room',synced:1,peers:[]});await l.join({code:'X'},'Amara');c.put({synced:2});return{l,c,went}};
 it('the room opens a moment before it says who is there: nobody is set down alone in that moment',async()=>{const{l,c,went}=await join();expect(went).toEqual([]);
  c.put({synced:3,peers:[{id:uid(9),name:'Amara',host:true,place:'sanctuary',x:1,y:0,z:2,yaw:0,speed:0,act:'idle',state:'online',friend:true}]});expect(l.arrival).toMatchObject({place:'sanctuary',x:1,z:2});expect(went).toEqual(['/sanctuary']);l.dispose()});
 it('with nobody there one comes in alone after a short look',async()=>{const{l,went}=await join();await vi.advanceTimersByTimeAsync(2600);expect(went).toEqual(['/worlds/living-earth']);l.dispose()});
});
