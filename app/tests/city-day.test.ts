// The people of the city have a day that can be walked, and the fire circle keeps real days.
import {existsSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {feastOf,feasts,fullMoon,sunTurn} from '../src/worlds/city/calendar';
import {DAYLONG,duskAt,hourAt,inForm,LINES,PLACES,residents,spotOfTurn,turnAt} from '../src/worlds/city/day';
import {makers} from '../src/worlds/city/makers';
import {teachers} from '../src/worlds/city/teachers';
import {ground,solids,spotOf,FIRE} from '../src/worlds/city/plan';
import {wayTo} from '../src/worlds/city/nav';
import {FOUND,STEPS} from '../src/worlds/city/steward';
import {villageTasks} from '../src/worlds/sanctuary/VillageStewardship';
import {courtyardGates} from '../src/game/sanctuary-campaign';
import {bodyOf,personOf} from '../src/avatar-pack/people';
import {ACTS} from '../src/avatar-pack/acts';
import {topicsFor} from '../src/worlds/living-earth/kit/citizen-intelligence.mjs';
const minutes=(a:Date,b:string)=>Math.abs(+a-Date.parse(b))/6e4;
describe('the days of the fire circle',()=>{
 it('are the real full moons, solstices and equinoxes, to within five minutes',()=>{
  expect(minutes(fullMoon(308),'2024-12-15T09:02Z')).toBeLessThan(5);expect(minutes(fullMoon(309),'2025-01-13T22:27Z')).toBeLessThan(5);
  expect(minutes(sunTurn(2025,1),'2025-06-21T02:42Z')).toBeLessThan(5);expect(minutes(sunTurn(2024,3),'2024-12-21T09:20Z')).toBeLessThan(5);expect(minutes(sunTurn(2025,0),'2025-03-20T09:01Z')).toBeLessThan(5);expect(minutes(sunTurn(2025,2),'2025-09-22T18:19Z')).toBeLessThan(5)});
 it('come in order, and today is one only when it is',()=>{const l=feasts(new Date(2027,2,1),6);expect(l.map(f=>+f.at)).toEqual([...l.map(f=>+f.at)].sort((a,b)=>a-b));expect(+l[0].at).toBeGreaterThanOrEqual(+new Date(2027,2,1));expect(feastOf(l[0].at)?.name).toBe(l[0].name);expect(feastOf(new Date(2026,11,31,20))?.id).toBe('year');expect(feastOf(new Date(2027,0,1,9))?.id).toBe('year');expect(feastOf(new Date(2027,0,9))).toBeNull()});
});
const everybody=[...residents,...teachers,...makers];
describe('a day in the city',()=>{
 it('goes round, morning first, with an evening',()=>{expect(hourAt(0)).toBeCloseTo(7.2);expect(hourAt(60)).toBeCloseTo(8.2);expect(hourAt(DAYLONG)).toBeCloseTo(7.2);for(let s=0;s<DAYLONG;s+=7){const h=hourAt(s);expect(h).toBeGreaterThanOrEqual(0);expect(h).toBeLessThan(24)}expect(duskAt(12)).toBe(0);expect(duskAt(20)).toBe(1)});
 it('gives everybody something to do at every hour, with a move that is there',()=>{const known=new Set([...ACTS.map(a=>a.kit??a.file!),'talkWarm','meditate','']);for(const r of everybody){expect(r.day.map(t=>t[0])).toEqual([...r.day.map(t=>t[0])].sort((a,b)=>a-b));for(const t of r.day)expect(known.has(t[3].act),r.who+' '+t[3].act).toBe(true);for(let h=0;h<24;h+=.5)expect(turnAt(r,h)).toBeTruthy();for(const t of topicsFor(r.trade,'trade'))expect(LINES[t]?.length).toBeGreaterThan(0)}});
 it('has no two people on one spot at a time',()=>{for(let h=6;h<30;h+=.25){const at=new Map<string,string>();for(const r of everybody){const s=spotOfTurn(turnAt(r,h%24)),k=s.x.toFixed(1)+s.z.toFixed(1);expect(at.get(k),`${r.who} at ${h}`).toBeUndefined();at.set(k,r.who)}}});
 it('stands them where a foot can stand, and every way there can be walked',()=>{const bad:string[]=[];for(const[k,l]of Object.entries(PLACES))l.forEach((p,i)=>{const y=ground(p.x,p.z,4.4,.2),hit=solids.filter(s=>'r'in s&&s.bx===undefined&&s.y1>y+.3&&s.y0<y+1.6&&Math.hypot(s.x-p.x,s.z-p.z)<s.r+.22);if(hit.length)bad.push(`${k}${i} in ${(hit[0] as {id?:string}).id??'something'} ${hit[0].x.toFixed(1)},${hit[0].z.toFixed(1)} r${hit[0].r}`);if((k==='stalls'||k==='lunch')&&y>1.3)bad.push(k+i+' stands on the ramp');if(!wayTo({x:0,z:30},p).length)bad.push(k+i+' no way')});expect(bad).toEqual([]);expect(FIRE.r).toBeGreaterThan(3)});
});

describe('what the first Sanctuary kept',()=>{
 it('goes on in the same steps and places that a foot can reach',()=>{expect(STEPS.map(s=>[s.district,s.action])).toEqual(villageTasks.map(t=>[t.district,t.action]));for(const s of STEPS)expect(wayTo({x:0,z:30},s.at).length,s.action).toBeGreaterThan(0);for(const f of FOUND)expect(spotOf(f.spot),f.spot).toBeTruthy();expect(FOUND.filter(f=>f.kind==='gates').map(f=>f.id).sort()).toEqual([...courtyardGates].sort())});
});

describe('the teachers',()=>{
 it('have their own words, answers to what one can ask, and something to do together',()=>{expect(teachers).toHaveLength(6);for(const t of teachers){expect(t.lines!.length,t.who).toBeGreaterThan(2);expect(t.asks!.length,t.who).toBeGreaterThan(1);expect(t.day.some(d=>d[3].join),t.who).toBe(true)}});
 it('have bodies no player can put on',()=>{for(const t of teachers){expect(bodyOf(t.id)?.height,t.id).toBe(t.look.height);expect(personOf(t.id),t.id).toBeUndefined()}});
});

describe('the makers',()=>{
 it('have their own words and answers, and something to do together',()=>{for(const m of makers){expect(m.lines!.length,m.who).toBeGreaterThan(2);expect(m.asks!.length,m.who).toBeGreaterThan(1);expect(m.day.some(d=>d[3].join),m.who).toBe(true);expect(personOf(m.look.id),m.who).toBeDefined()}});
});

describe('the morning form',()=>{
 it('is the same movement for everybody at the same moment, from moves that are there and long enough',()=>{const forms=residents.flatMap(r=>r.day).map(t=>t[3].form).filter((f,i,all):f is NonNullable<typeof f>=>!!f&&all.indexOf(f)===i);expect(forms.length).toBe(3);
  for(const f of forms){let t=0;for(const[act,long]of f){expect(existsSync(new URL('../../assets/source/moves-2026-12-28/acts/'+act+'.move',import.meta.url)),act).toBe(true);expect(inForm(f,t+.1)).toEqual({act,from:expect.closeTo(.1,5)});expect(inForm(f,t+long-.1).act).toBe(act);t+=long}expect(inForm(f,t+.1).act).toBe(f[0][0])}})
});
