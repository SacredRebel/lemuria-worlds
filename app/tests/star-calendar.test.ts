import {describe,expect,it} from 'vitest';
import {MISSIONS,PAGES,current,currentStep,dayOf,dial,fresh,has,merge,missionDone,pagesOf,readMine,readShared,touch,DEEDS,HOLD,type Shared} from '../src/worlds/star-calendar/missions';
import {NOTES,NOTE_IDS} from '../src/worlds/star-calendar/records';
import {PEOPLE,PEOPLE_IDS,linesFor} from '../src/worlds/star-calendar/people';
import {joinCompany,readMessage,type Wire} from '../src/worlds/star-calendar/company';
import {PROFILES,QUALITIES} from '../src/worlds/star-calendar/quality';
import {zoneOf} from '../src/worlds/star-calendar/hud';
import anchors from '../src/worlds/star-calendar/data/anchors.json';
import plan from '../src/worlds/star-calendar/data/plan.json';
import placed from '../src/worlds/star-calendar/data/placements.json';
import ways from '../src/worlds/star-calendar/data/ways.json';
const spots=anchors.anchors as Record<string,{x:number;h:number;n:number}>;

/** Plays one step the way the hint says. */
function solve(q:Shared):Shared{
 const {s}=currentStep(q)!;
 if(s.kind==='touch')for(const a of s.at)q=touch(q,a).q;
 else if(s.kind==='pair'){q=touch(q,s.at[0]).q;q=touch(q,s.at[1],{[s.at[0]]:2}).q}
 else if(s.kind==='dial')s.at.forEach((a,i)=>{while(dial(q,a)!==s.goal[i]&&currentStep(q)?.s===s)q=touch(q,a).q});
 else if(s.kind==='days'){for(let i=0;i<4;i++)q=touch(q,s.at[2]).q;for(let i=0;i<6;i++)q=touch(q,s.at[0]).q}
 else for(const i of s.goal)q=touch(q,s.at[i]).q;
 return q;
}
const solveTo=(id:string)=>{let q=fresh(),n=0;while(current(q)&&current(q)!.id!==id&&n++<60)q=solve(q);return q};

describe('the mission chain',()=>{
 it('has sixteen missions and can be finished from start to end',()=>{
  expect(MISSIONS.length).toBe(16);let q=fresh(),n=0;while(current(q)&&n++<60)q=solve(q);
  expect(current(q)).toBeNull();expect(MISSIONS.every(m=>missionDone(q,m))).toBe(true);expect(pagesOf(q).length).toBe(PAGES.length);
 });
 it('never starts already solved',()=>{for(const m of MISSIONS)for(const s of m.steps)if(s.kind==='dial')expect(s.start).not.toEqual(s.goal)});
 it('answers only the mission that is next',()=>{const q=fresh();expect(touch(q,'summit.discL').did).toBe('nothing');expect(touch(q,'market.count1').q).toBe(q)});
 it('needs both places of a pair within the hold',()=>{const q=solveTo('bridge');expect(touch(q,'bridge.leverR',{}).did).toBe('touched');expect(touch(q,'bridge.leverR',{'bridge.leverL':HOLD+1}).did).toBe('touched');expect(touch(q,'bridge.leverR',{'bridge.leverL':HOLD-1}).did).toBe('mission')});
 it('starts an order again after a wrong stone, and counts a right first stone',()=>{let q=solve(solveTo('under'));q=touch(q,'under.chime2').q;q=touch(q,'under.chime4').q;expect(dial(q,'under.chimes')).toBe(2);const w=touch(q,'under.chime2');expect(w.did).toBe('wrong');expect(dial(w.q,'under.chimes')).toBe(1);expect(dial(touch(q,'under.chime5').q,'under.chimes')).toBe(0)});
 it('turns a dial both ways',()=>{const q=solveTo('market');expect(dial(touch(q,'market.count1',{},-1).q,'market.count1')).toBe(3)});
});
describe('the arithmetic the story borrows',()=>{
 it('meets nine and seven once in 260 days, at the goal',()=>{const hits=Array.from({length:260},(_,d)=>d).filter(d=>dayOf(d).number===9&&dayOf(d).sign===7);expect(hits).toEqual([86]);expect(dayOf(260)).toEqual(dayOf(0))});
 it('uses the published Venus and moon sums',()=>{expect(236+90+250+8).toBe(584);expect(5*584).toBe(8*365);expect(3*30+3*29).toBe(177);expect(260*73).toBe(365*52)});
});
describe('two travellers',()=>{
 it('merges to the same world in any order',()=>{const base=solveTo('market'),a=touch(touch(base,'market.count1').q,'market.count1').q,b={...touch(base,'market.count2').q,finds:{'art.gate':'Bea'}};const x=merge(a,b),y=merge(b,a);expect([...x.facts].sort()).toEqual([...y.facts].sort());expect(x.dials).toEqual(y.dials);expect(x.finds['art.gate']).toBe('Bea');expect(merge(x,x)).toEqual(x)});
 it('drops what does not fit in a message',()=>{const ok={v:'lemuria.star-calendar.v1',id:'abcdefgh-1',seq:1,name:'Ana'};expect(readMessage(ok)?.name).toBe('Ana');for(const bad of [null,[],{...ok,v:'x'},{...ok,id:'<b>'},{...ok,seq:0},{...ok,pose:{x:NaN,y:0,z:0,yaw:0,speed:0,act:'idle'}},{...ok,pose:{x:1e9,y:0,z:0,yaw:0,speed:0,act:'idle'}},{...ok,press:'__proto__'}])expect(readMessage(bad)).toBeNull();expect(readMessage({...ok,name:'<img src=x>'})!.name).not.toMatch(/[<>=]/)});
 it('passes presses and the story over a wire, and sees people leave',()=>{
  const ears=new Set<(m:unknown)=>void>(),wire=():Wire=>{let mine:((m:unknown)=>void)|null=null;return{post:m=>{for(const e of [...ears])if(e!==mine)e(structuredClone(m))},listen:f=>{mine=f;ears.add(f);return()=>ears.delete(f)},close:()=>{}}};
  const heard:string[]=[];let got:Shared|null=null;const story=solveTo('market');
  const a=joinCompany({name:'Ana',press:p=>heard.push(p.by+' '+p.at),shared:()=>{},mine:()=>story},wire(),'aaaaaaaa');const b=joinCompany({name:'Bea',press:()=>{},shared:q=>{got=q},mine:fresh},wire(),'bbbbbbbb');
  expect(has(got!,'bridge.levers')).toBe(true);b.press('jag.eyeR');expect(heard).toEqual(['Bea jag.eyeR']);b.move({x:1,y:2,z:3,yaw:0,speed:1,act:'walk'});expect(a.mates().map(m=>m.name)).toEqual(['Bea']);b.close();expect(a.mates()).toEqual([]);a.close();
 });
 it('does not believe a save that skipped ahead',()=>{const q=readShared({facts:['summit.discs','gate.stones','nonsense'],dials:{'market.count1':[99,1],days:[86,2]},finds:{'art.gate':'<b>x</b>',other:'y'}},NOTE_IDS);expect(q.facts).toEqual(['gate.stones']);expect(q.dials).toEqual({days:[86,2]});expect(Object.keys(q.finds)).toEqual(['art.gate']);expect(q.finds['art.gate']).not.toContain('<');expect(readShared('x',NOTE_IDS)).toEqual(fresh())});
 it('keeps personal deeds personal and bounded',()=>{const m=readMine({finds:['art.gate','art.gate','no'],together:-4,talked:PEOPLE_IDS},NOTE_IDS,PEOPLE_IDS);expect(m.finds).toEqual(['art.gate']);expect(m.together).toBe(0);expect(DEEDS.find(d=>d.id==='talk')!.won(m)).toBe(true)});
});
describe('the world and its words',()=>{
 it('has a real place for everything a player uses',()=>{for(const m of MISSIONS)for(const s of m.steps)for(const a of s.at)expect(spots[a],a).toBeDefined();for(const id of [...NOTE_IDS,...PEOPLE_IDS])expect(spots[id],id).toBeDefined();for(const m of MISSIONS)expect((ways as Record<string,unknown[]>)[m.id]?.length,m.id).toBeGreaterThan(3)});
 it('has a door for every opening the story promises',()=>{for(const m of MISSIONS)if(m.opens&&m.opens!=='portal.ring')expect(placed.items.some(i=>i.id===m.opens),m.opens).toBe(true)});
 it('covers the eighteen places',()=>{expect(Object.keys(plan.zones).length).toBe(18);for(const n of NOTES)expect(zoneOf(n.id) in plan.zones,n.id).toBe(true)});
 it('gives every note a source, and says what is invented',()=>{expect(NOTES.length).toBe(18);for(const n of NOTES){expect(n.link).toMatch(/^https:\/\//);expect(n.fact.length).toBeGreaterThan(40);expect(n.here.length).toBeGreaterThan(20)}});
 it('never speaks of Maya people as gone',()=>{const all=JSON.stringify([NOTES,PEOPLE,MISSIONS]);expect(all).not.toMatch(/vanished|extinct|lost (people|civili[sz]ation|race|tribe)|disappeared|primitive/i);expect(all).not.toMatch(/ritual|sacrific/i)});
 it('has a line for every person at every mission',()=>{const order=MISSIONS.map(m=>m.id);for(const p of PEOPLE){for(const l of p.lines)expect(order).toContain(l.from);for(const m of [...order,null])expect(linesFor(p,m,order).length).toBeGreaterThan(0)}});
 it('asks less of the machine at each lower picture setting',()=>{for(let i=1;i<QUALITIES.length;i++){const a=PROFILES[QUALITIES[i-1]],b=PROFILES[QUALITIES[i]];for(const k of ['texture','pixels','shadow','lamps','plants','trees','grass','near'] as const)expect(b[k]).toBeGreaterThanOrEqual(a[k])}});
});
