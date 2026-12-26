import {describe,expect,it} from 'vitest';
import {Body,still,type Wish} from '../src/worlds/celestial/body';
import {bitsOf,fullMask,GATES,readRun,Run,runTag,type Actor,type View} from '../src/worlds/celestial/gates';
import {COUNCIL,DRAFTS,ground,ISLES,NAV,newLand,push,readSave,freshSave,SPAWN,marks} from '../src/worlds/celestial/plan';
import {draw,journey,solve,type Hands} from '../src/worlds/celestial/pilot';
import {readMessage,tabsCompany,type MatePose,type Wire} from '../src/worlds/celestial/company';
const DT=1/30;
const raise=(l:ReturnType<typeof newLand>,n:number)=>{for(let i=1;i<n&&i<12;i++){l.sunk[i]=0;l.open[i-1]=true}};
/** The whole journey on the bare rules: same ground, same body, same missions as the game. */
function play(first=1,last=13){
 const l=newLand();raise(l,first);const b=new Body(first===1?SPAWN:{...marks(first===13?11:first-1,'gate')[0]},first>4);const w:Wish=still();let run=new Run(GATES[first-1]),n=first,clock=0,echo:Actor|null=null;const presses:(()=>void)[]=[],seen:string[]=[],falls:string[]=[];let walked=0,air=0;
 const view=():View=>({me:{id:'me',x:b.x,y:b.y,z:b.z,speed:b.speed},others:[],echo,clock});
 const h:Hands={body:b,run:()=>run,clock:()=>clock,walk:(x,z,r)=>{w.x=x;w.z=z;w.run=r},jump:()=>{w.jump=true},fly:()=>{w.fly=true},rise:v=>{w.up=v>0;w.down=v<0},
  use:()=>{const o=run.offer(view());if(!o)throw Error(`nothing to use at gate ${n} ${run.step?.id} at ${b.x.toFixed(1)},${b.y.toFixed(1)},${b.z.toFixed(1)}`);if(o.use().includes('echo'))echo={...view().me,id:'echo'}},
  talk:()=>{run.heardAll()},answer:(i,a)=>{run.answer(i,a)},sight:i=>{run.sighted(i)},tone:q=>{run.note(q)},note:s=>seen.push(s)};void presses;
 const g=journey(h,k=>{if(k>n&&k<=last){run=new Run(GATES[k-1]);n=k;if(k>4)b.canFly=true;echo=null}raise(l,k);return true},first,last);
 for(let k=0;k<30*60*40;k++){const r=g.next();if(n===13&&run.step?.id==='bridge')l.spans=run.count.done;else if(n===13)l.spans=4;if(r.done)break;const x=b.x,z=b.z;const out=b.step(DT,w,l);w.jump=w.fly=false;walked+=Math.hypot(b.x-x,b.z-z);if(b.mode!=='ground')air+=DT;if(out.includes('fallen')){falls.push(seen[seen.length-1]);b.rescue()}clock+=DT;run.tick(DT,view())}
 return{run,seen,falls,walked,air,clock,b};
}
describe('the land',()=>{
 it('has twelve islands around the Council, each with a gate, and firm ground at every named place',()=>{
  expect(ISLES).toHaveLength(13);const l=newLand();raise(l,12);l.sunk.fill(0);l.spans=4;l.open.fill(true);
  for(const I of ISLES)for(const[name,list]of Object.entries(NAV.islands[I.i].marks)){if(['tower','fall','pipe','moon','rings','merkaba','orrery','spray','hearth','lens'].includes(name))continue;for(const m of marks(I.i,name)){const g=ground(l,m.x,m.y,m.z,.7);expect(g,`${I.id} ${name}`).not.toBeNull();expect(m.y-g!.y,`${I.id} ${name}`).toBeLessThan(3)}}
  for(let i=0;i<12;i++)expect(marks(i,'gate')).toHaveLength(1)});
 it('joins the islands with bridges that can be stood on from end to end',()=>{const l=newLand();l.sunk.fill(0);l.open.fill(true);l.spans=4;
  for(const b of NAV.bridges)for(const f of b.floors)expect(ground(l,f[1] as number,(f[2] as number)+.6,f[3] as number,.7)).not.toBeNull()});
 it('keeps a locked island out of reach',()=>{const l=newLand(),m=marks(4,'gate')[0];expect(ground(l,m.x,m.y,m.z)).toBeNull();const p={x:m.x,y:m.y,z:m.z};expect(push(l,p)).toBe(false)});
});
describe('the gates',()=>{
 it('are twelve and a finale, each with a number small enough to share',()=>{expect(GATES).toHaveLength(13);for(const m of GATES){expect(m.steps.reduce((n,s)=>n+bitsOf(s),0)).toBeLessThanOrEqual(31);expect(readRun(runTag(m,fullMask(m),[1,40,3]))).toMatchObject({mask:fullMask(m),turns:[1,40,3]});expect(('celestial:'+runTag(m,fullMask(m),[9,9,9,9,9])).length).toBeLessThanOrEqual(64)}expect(GATES.slice(0,12).every(m=>m.steps.at(-1)!.id==='gate')).toBe(true)});
 it('drops anything that is not a gate and its number',()=>{for(const t of [null,3,'','g0:1','g14:1','g1:zz','g1:ffffffff','g1:1:0','g1:1:'+'00'.repeat(9),'moon:1'])expect(readRun(t)).toBeNull()});
 it('have an answer for every set of dials and a single line for every figure',()=>{for(const m of GATES)for(const s of m.steps){if(s.kind==='align')expect(solve(s.start,s.turns,s.k).reduce((a,b)=>a+b)).toBeGreaterThan(2);if(s.kind==='trace')expect(draw(s.edges)).toHaveLength(s.edges.length+1)}});
 it('merge what two players did, in any order, and never go back',()=>{const m=GATES[0];const a=new Run(m),b=new Run(m);a.join(0b0000111);b.join(0b0111001);const x=a.mask,y=b.mask;a.join(y);b.join(x);expect(a.mask).toBe(b.mask);a.join(1);expect(a.mask).toBe(b.mask);const fresh=new Run(m);fresh.join(fullMask(m));expect(fresh.mask).toBe(0)});
 it('add up the turns of everyone at a dial, and keep them when someone leaves',()=>{const m=GATES[3],a=new Run(m,1),b=new Run(m,1),p=(i:number):View=>{const q=m.steps[1];if(q.kind!=='align')throw 0;return{me:{id:'a',...q.levers[i],speed:0},others:[],echo:null,clock:0}};a.offer(p(0))!.use();b.offer(p(1))!.use();b.offer(p(1))!.use();a.hear('b',b.tag);b.hear('a',a.tag);expect(a.dials()).toEqual(b.dials());a.hear('b',runTag(m,1,[0,1,0]));expect(a.dials()).toEqual(b.dials())});
});
describe('company',()=>{
 const pose:MatePose={x:1,y:2,z:3,yaw:0,speed:1,act:'glide',run:'g4:1:0102',note:{n:3,k:1}};
 it('accepts exact messages only',()=>{const ok={v:'lemuria.celestial.company.v1',id:'abcdefgh-1',seq:1,pose};expect(readMessage(ok)).toEqual(ok);for(const bad of [{...ok,x:1},{...ok,seq:0},{...ok,pose:{...pose,x:NaN}},{...ok,pose:{...pose,act:'hack'}},{...ok,pose:{...pose,run:'<b>'}},{...ok,pose:{...pose,note:{n:99,k:1}}},{...ok,id:'<script>'},null,[],'x'])expect(readMessage(bad)).toBeNull()});
 it('lets two tabs see each other and says goodbye',()=>{let t=1000;const subs=new Set<(m:unknown)=>void>(),wire=():Wire=>{let mine:(m:unknown)=>void=()=>{};return{post:m=>{for(const s of subs)if(s!==mine)s(structuredClone(m))},listen:f=>{mine=f;subs.add(f);return()=>subs.delete(f)},close:()=>{}}};const a=tabsCompany('aaaaaaaa',wire(),()=>t),b=tabsCompany('bbbbbbbb',wire(),()=>t);a.move(pose);expect(b.mates()).toHaveLength(1);expect(b.mates()[0].note).toEqual({n:3,k:1});t+=6000;expect(b.mates()).toHaveLength(0);t+=100;a.move(pose);expect(b.mates()).toHaveLength(1);a.close();expect(b.mates()).toHaveLength(0)});
});
it('reads a damaged save as a fresh one',()=>{for(const t of [null,'','{','{"v":2}','{"v":1,"gate":99,"mask":-1,"settings":{"sound":"x"}}'])expect(readSave(t)).toEqual(freshSave());expect(readSave(JSON.stringify({...freshSave(),gate:5,mask:3})).gate).toBe(5)});
describe('the journey, played by the pilot on the rules alone',()=>{
 for(const n of process.env.GATE?[+process.env.GATE]:[1,2,3,4,5,6,7,8,9,10,11,12,13])it(`gate ${n} can be finished on foot and wing`,()=>{const r=play(n,n);expect(r.run.done).toBe(true);expect(r.falls).toEqual([])},60000);
 it.skipIf(Boolean(process.env.GATE))('all of it, from the first step to the Council',()=>{const r=play();expect(r.run.done).toBe(true);expect(r.run.mission.n).toBe(13);expect(r.falls).toEqual([]);expect(r.walked).toBeGreaterThan(2500);console.log(`journey: ${(r.clock/60).toFixed(1)} min, ${(r.walked/1000).toFixed(2)} km, ${r.air.toFixed(0)} s in the air`)},120000);
});
void COUNCIL;void DRAFTS;
