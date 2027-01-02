import {describe,it,expect} from 'vitest';
import {freshGarden,work,nextDay} from '../src/worlds/living-earth/garden';
import {eligible,seedCredit,type SeedStage} from '../src/worlds/living-earth/seed-tomorrow.mjs';
import {MISSIONS,missionDone,record,type Progress} from '../src/worlds/living-earth/missions';
import {marksOf,addMarks} from '../src/worlds/living-earth/account';
import {freshEarth,writeEarth,readEarth} from '../src/worlds/living-earth/save';
const mission=MISSIONS.find(m=>m.id==='seed-of-tomorrow')!;
describe('THE SEED OF TOMORROW',()=>{
 it('requires model actions, one bed, ordered steps and subsequent growth',()=>{
  let g=freshGarden(),p:Progress={};
  const event=(stage:SeedStage,bed=0)=>{p=record(p,{kind:'seed-tomorrow',stage,bed}).progress};
  expect(eligible('survey',g.beds[0],.3,20)).toBe(false);expect(eligible('survey',g.beds[0],.1,2)).toBe(false);
  expect(eligible('survey',g.beds[0],.1,20)).toBe(true);event('survey');
  event('plant');event('compost',1);expect(p[mission.id].plant).toBeUndefined();expect(p[mission.id].compost).toBeUndefined();
  for(const stage of ['compost','mulch','water','plant'] as const){const r=work(g,0,stage,'sage');expect(r.ok).toBe(true);g=r.garden;expect(eligible(stage,g.beds[0])).toBe(true);event(stage)}
  expect(eligible('observe',g.beds[0])).toBe(false);expect(missionDone(p,mission)).toBe(false);
  g=nextDay(g);expect(eligible('observe',g.beds[0])).toBe(true);event('observe');expect(missionDone(p,mission)).toBe(true);
  expect(record(p,{kind:'seed-tomorrow',stage:'observe',bed:0}).finished).toEqual([]);
  const e={...freshEarth(),progress:p,garden:g};const marks=marksOf(e);expect(marks['earth-seed-of-tomorrow']).toEqual({round:1,attempts:1});
  expect(missionDone(addMarks(freshEarth(),marks).progress,mission)).toBe(true);
  const map=new Map<string,string>();const store={getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>void map.set(k,v)};
  expect(writeEarth(store,'a',e)).toBe(true);expect(readEarth(store,'a').earth?.progress).toEqual(p);expect(readEarth(store,'b').earth).toBeNull();
 });
 it('rejects wrong species, excessive water, nonfinite conditions and invalid beds',()=>{
  const b=freshGarden().beds[0];expect(eligible('plant',{...b,crop:'tomato',mulch:1})).toBe(false);
  expect(eligible('plant',{...b,crop:'sage',mulch:1,water:.99})).toBe(false);
  expect(eligible('survey',{...b,life:NaN},.1,20)).toBe(false);expect(seedCredit({},'survey',8)).toBeNull();
 });
});
