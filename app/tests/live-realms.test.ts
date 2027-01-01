// The Celestial Kingdom and the Lost Star Calendar inside a shared world: what the others are told, and that Playground only
// hears the plain name of the place.
import {describe,expect,it} from 'vitest';
import {isPlace,plainPlace,splitPlace,type Peer,type Pose} from '../src/multiplayer/live/protocol';
import {placeName,placeRoute} from '../src/multiplayer/live/places';
import {paceFor} from '../../rooms/src/pace';
import * as sky from '../src/worlds/celestial/live-company';
import * as star from '../src/worlds/star-calendar/live-company';
import {MISSIONS,currentStep,fresh,merge,missionDone,touch,type Shared} from '../src/worlds/star-calendar/missions';
import {NOTE_IDS} from '../src/worlds/star-calendar/records';
import type {Live} from '../src/multiplayer/live/live';
const peer=(p:Partial<Peer>)=>({id:'a',name:'Ana',place:'menu',x:0,y:0,z:0,yaw:0,speed:0,act:'idle',...p}) as Peer;
const live=(peers:Peer[],log:string[]=[])=>({snap:{peers},client:{tracks:new Map(),nudge:()=>log.push('nudge')},leapt:()=>log.push('leapt'),gesture:(a:string)=>log.push(a)}) as unknown as Live;
/** Plays the story step by step and hands back every state on the way. */
const story=()=>{const all:Shared[]=[fresh()];let q=fresh();for(let n=0;n<200;n++){const c=currentStep(q);if(!c)break;const{s}=c;
 if(s.kind==='touch')for(const a of s.at){q=touch(q,a).q;all.push(q)}else if(s.kind==='pair')q=touch(q,s.at[0],{[s.at[1]]:1}).q;else if(s.kind==='order')for(const i of s.goal){q=touch(q,s.at[i]).q;all.push(q)}
 else if(s.kind==='days')for(let i=0;i<86;i++)q=touch(q,s.at[0]).q;else s.at.forEach((a,i)=>{for(let k=0;k<s.size&&currentStep(q)?.s===s&&(q.dials[a]?.[0]??s.start[i])!==s.goal[i];k++){q=touch(q,a).q;all.push(q)}});if(currentStep(q)?.s===s&&s.kind==='dial'){q=touch(q,s.at[0]).q;q=touch(q,s.at[0],{},-1).q}all.push(q)}return all};
describe('the two worlds as shared places',()=>{
 it('have a name and a page',()=>{expect(placeRoute('celestial-kingdom')).toBe('/worlds/celestial-kingdom');expect(placeRoute('star-calendar')).toBe('/worlds/star-calendar');expect(placeName('star-calendar')).toBe('The Lost Star Calendar')});
 it('Playground hears only the plain place; the older worlds keep their tails',()=>{expect(plainPlace('celestial-kingdom:g3:5--4-12')).toBe('celestial-kingdom');expect(plainPlace('star-calendar:0:0:0:0000:0')).toBe('star-calendar');expect(plainPlace('skysea:bell:3')).toBe('skysea:bell:3');expect(plainPlace('celestial-kingdom')).toBe('celestial-kingdom');expect(splitPlace('celestial-kingdom:g3:5').run).toBe('g3:5')});
 it('wings are allowed in the sky and nowhere on the calendar',()=>{expect(paceFor('wings','celestial-kingdom:g3:5')[0]).toBe(40);expect(paceFor('wings','star-calendar')[0]).toBe(10)});
});
describe('the kingdom',()=>{
 it('a gate and a note come back as they were sent, nonsense as nothing',()=>{const t=sky.writeTail('g3:5',{n:18,k:77});expect(isPlace('celestial-kingdom:'+t)).toBe(true);expect(sky.readTail(t)).toEqual({run:'g3:5',note:{n:18,k:78}});expect(sky.readTail('free')).toEqual({run:null,note:null});expect(sky.readTail('g99:5--40-1')).toEqual({run:null,note:null})});
 it('shows somebody flying as flying, and only who is in the kingdom',()=>{const c=sky.celestialCompany(live([peer({place:sky.PLACE,act:'air',ride:'wings',run:'g3:5'}),peer({id:'b',place:'earth'})])).company;expect(c.mates()).toMatchObject([{id:'a',act:'fly',run:'g3:5'}])});
 it('a long fall is told no faster than the line follows, and being carried back counts as a journey',()=>{let t=0;const log:string[]=[],c=sky.celestialCompany(live([],log),()=>t),p={x:0,y:200,z:0,yaw:0,speed:0,act:'air' as const,run:null,note:null};c.company.move(p);for(let i=1;i<=10;i++){t+=100;c.company.move({...p,y:200-i*8})}expect(c.pose()!.y).toBeCloseTo(200-26,5);c.company.move({...p,x:50,y:0,act:'idle'});expect(c.pose()!.y).toBe(0);expect(log).toContain('leapt')});
});
describe('the calendar',()=>{
 it('every state of the whole story fits into a place name and brings a newcomer exactly there',()=>{
  const all=story();expect(missionDone(all.at(-1)!,MISSIONS.at(-1)!)).toBe(true);expect(all.length).toBeGreaterThan(60);
  for(const q of all){const tail=star.writeTail(q,{at:'summit.discR',n:35});expect(isPlace(star.PLACE+':'+tail),tail).toBe(true);const got=merge(fresh(),star.readTail(tail,'Ana',fresh())!.shared);expect(currentStep(got)?.s.id).toBe(currentStep(q)?.s.id);expect([...got.facts].sort()).toEqual([...q.facts].sort());for(const a of currentStep(q)?.s.at??[])expect(got.dials[a]?.[0]).toBe(q.dials[a]?.[0]);expect(star.writeTail(got,{at:'summit.discR',n:35})).toBe(tail)}
 });
 it('notes carry the finder’s name, and broken tails are no news',()=>{const q=fresh();q.finds[NOTE_IDS[0]]='Ana';q.finds[NOTE_IDS[17]]='Ana';expect(star.readTail(star.writeTail(q,null),'Ana',fresh())!.shared.finds).toEqual(q.finds);for(const bad of[undefined,'','z:0:0:0000:0','0:0:0:0000','0:0:00000000:0000:0','0:0:0:0000:zz0'])expect(star.readTail(bad,'Ana',fresh())).toBeNull()});
 it('two people light the two fires: the press is heard once, before the story, and never on first sight',()=>{
  const q={...fresh(),facts:['gate.stones:gate.stela1','gate.stones:gate.stela2','gate.stones']},log:string[]=[],a=peer({place:star.PLACE,run:star.writeTail(q,{at:'gate.fireL',n:3})}),c=star.starCompany(live([a]),{press:p=>log.push('press '+p.at),shared:()=>log.push('story'),mine:()=>q},{set:()=>{}});
  c.mates();expect(log).toEqual(['story']);a.run=star.writeTail(q,{at:'gate.fireR',n:4});c.mates();c.mates();expect(log).toEqual(['story','press gate.fireR','story']);
 });
 it('one reads the first stone, the other the second: then both are read',()=>{const a=touch(fresh(),'gate.stela1').q,b=touch(fresh(),'gate.stela2').q,got=merge(b,star.readTail(star.writeTail(a,null),'Ana',b)!.shared);expect(currentStep(got)?.s.id).toBe('fires');expect(currentStep(merge(a,star.readTail(star.writeTail(b,null),'Ben',a)!.shared))?.s.id).toBe('fires')});
 it('tells the press and the new story with the next step',()=>{let said:Omit<Pose,'place'>|null=null,q=fresh();const c=star.starCompany(live([]),{press:()=>{},shared:()=>{},mine:()=>q},{set:p=>{said=p}}),p={x:0,y:0,z:0,yaw:0,speed:0,act:'idle' as const};c.move(p);const one=said!.run;c.press('gate.fireL');c.move(p);expect(said!.run).not.toBe(one);q=touch(q,'gate.stela1').q;const two=said!.run;c.move(p);expect(said!.run).not.toBe(two)});
});
