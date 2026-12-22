// The account plug against a small stand-in account: sequences in which a player could lose a place or progress.
// Found by an independent review of the L65 save repairs. React's hooks are stubbed; the plug, engine and storage are real.
/* eslint-disable @typescript-eslint/no-explicit-any */
import {beforeEach,afterEach,expect,it,vi} from 'vitest';
const h=vi.hoisted(()=>({view:null as any,clean:null as any,rpc:null as any,user:'11111111-1111-4111-8111-111111111111' as string|null,leave:null as any}));
vi.mock('react',()=>({createContext:(v:any)=>({Provider:'p',_v:v}),useContext:(c:any)=>c._v,useMemo:(f:any)=>f(),useEffect:(f:any)=>{h.clean=f()},useState:(v:any)=>{h.view=v;return[v,(n:any)=>{h.view=typeof n==='function'?n(h.view):n}]}}));
vi.mock('react/jsx-runtime',()=>({jsx:()=>null,jsxs:()=>null,Fragment:'f'}));vi.mock('react/jsx-dev-runtime',()=>({jsxDEV:()=>null,Fragment:'f'}));
vi.mock('../src/plugs/identity',()=>({useIdentity:()=>({session:{user:{id:h.user}}}),beforeSignOut:(w:any)=>{h.leave=w;return()=>{}}}));
vi.mock('../src/plugs/playground-auth',()=>({playground:{rpc:(n:string,a:any)=>({abortSignal:(s:AbortSignal)=>Promise.race([h.rpc(n,a),new Promise(r=>s.addEventListener('abort',()=>r({data:null,error:{code:'',message:'aborted'}})))])}),auth:{getSession:async()=>({data:{session:{user:{id:h.user}}}})}}}));
import {AccountSaveProvider} from '../src/plugs/account-save';
import {writeStart} from '../src/game/start-game';
import {campaignKey,decodeCampaign,encodeCampaign} from '../src/game/sanctuary-campaign';
import {freshEarth,readEarth,writeEarth} from '../src/worlds/living-earth/save';
import {newGame} from '../src/shared/game-save';
const A='11111111-1111-4111-8111-111111111111',D='99999999-9999-4999-8999-999999999999';
const mem=()=>{const m=new Map<string,string>();return{getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>void m.set(k,v),removeItem:(k:string)=>void m.delete(k)}};
let row:any,store:any,fail:(n:string)=>boolean|'hang',vis:any,doc:any;
const at=(x:number,z=-68)=>({...newGame('black-mountain'),world:'living-earth',position:{x,y:0,z},orientation:{heading:90,pitch:0}});
const set=(save:any,revision:number)=>{row={slot:'auto',revision,save,deviceId:D,savedAt:'2026-12-22T00:00:00Z'}};
const open=()=>{vis=null;AccountSaveProvider({children:null} as any)};
const wait=(ms:number)=>vi.advanceTimersByTimeAsync(ms);
const close=()=>{doc.visibilityState='hidden';vis?.();h.clean();doc.visibilityState='visible'};
const stand=(x:number)=>writeEarth(store,A,{...freshEarth(),where:{x,z:-68,yaw:0}});
const prog=(s:any)=>{const c=decodeCampaign(null);c.journey.moved=true;c.garden.north=2;s.setItem(campaignKey(A),encodeCampaign(c))};
beforeEach(()=>{vi.useFakeTimers({now:new Date('2026-12-22T12:00:00Z')});row=null;store=mem();fail=()=>false;h.user=A;
 doc={visibilityState:'visible',addEventListener:(_:string,f:any)=>{vis=f},removeEventListener:()=>{}};vi.stubGlobal('document',doc);vi.stubGlobal('window',{localStorage:store});
 h.rpc=async(n:string,a:any)=>{const f=fail(n);if(f==='hang')return new Promise(()=>{});if(f)return{data:null,error:{code:'',message:'net'}};
  if(n==='lemuria_resume_v1')return{data:{v:1,accountId:A,displayName:'',member:true,character:null,saves:row?[structuredClone(row)]:[],missions:{accepted:0,verified:0},rooms:[]},error:null};
  if((row?.revision??-1)!==a.p_expected)return{data:{status:'conflict',replayed:false,current:structuredClone(row)},error:null};
  row={slot:'auto',revision:(row?.revision??-1)+1,save:structuredClone(a.p_save),deviceId:a.p_device,savedAt:'2026-12-22T00:00:00Z'};return{data:{status:'saved',replayed:false,current:structuredClone(row)},error:null}}});
afterEach(()=>{vi.useRealTimers()});
const garden=()=>row.save?.progress.garden.north??null,x=()=>row.save?.position?.x??null;

it('an older device that is only opened leaves the place alone, and still adds its progress',async()=>{set(at(580),5);writeStart(store,A,'sanctuary',new Date('2026-12-01'));prog(store);open();await wait(20000);expect([x(),garden()]).toEqual([580,2])});
it('play while the first request hangs reaches the account after the tab was closed',async()=>{set(at(580),5);writeStart(store,A,'living-earth',new Date('2026-12-01'));stand(100);
 fail=()=>'hang';open();await wait(12000);writeStart(store,A,'living-earth');stand(300);await wait(60000);close();fail=()=>false;await wait(1000);open();await wait(20000);expect(x()).toBe(300)});
it('a place played offline is not put back by the older one on the account',async()=>{set(at(580),5);open();await wait(1000);
 fail=()=>true;writeStart(store,A,'living-earth');stand(300);await wait(4000);prog(store);await wait(20000);close();await wait(1000);
 let n=0;fail=c=>c==='lemuria_save_game_v1'&&n++===0;open();await wait(120000);expect([x(),garden()]).toEqual([300,2])});
it('a journey started over elsewhere is not brought back by playing before the account answers',async()=>{const p=newGame('sanctuary');p.progress.garden.north=2;p.progress.journey.moved=true;set(p,5);writeStart(store,A,'sanctuary',new Date('2026-12-01'));prog(store);open();await wait(8000);close();
 set(null,6);fail=()=>true;await wait(1000);open();await wait(500);writeStart(store,A,'sanctuary');await wait(3500);fail=()=>false;await wait(60000);expect(garden()??0).toBe(0)});
it('a device played only in the Sanctuary takes the Living Earth place before a game starts there',async()=>{set(at(580),5);writeStart(store,A,'sanctuary',new Date('2026-12-01'));open();await wait(5000);expect(h.view.known).toBe(true);expect(readEarth(store,A).earth?.where?.x).toBe(580);
 writeStart(store,A,'living-earth');await wait(10000);expect(x()).toBe(580)});
it('a lost or hung first request is asked again',async()=>{for(const how of [true,'hang'] as const){store=mem();vi.stubGlobal('window',{localStorage:store});set(at(580),5);let n=0;fail=()=>n++<1?how:false;open();await wait(1000);expect(h.view.known).toBe(false);await wait(40000);expect([h.view.known,h.view.state,x()]).toEqual([true,'saved',580]);close()}});
it('after its own play is saved, a device opened later leaves a newer place alone',async()=>{set(at(100),5);open();await wait(1000);writeStart(store,A,'living-earth');stand(200);await wait(20000);expect(x()).toBe(200);close();
 set(at(580),row.revision+1);open();await wait(1000);prog(store);await wait(20000);expect([x(),garden()]).toEqual([580,2])});
it('a brand-new account sends nothing until something is played, then sends it',async()=>{open();await wait(20000);expect(row).toBe(null);writeStart(store,A,'living-earth');stand(40);await wait(20000);expect(x()).toBe(40)});
