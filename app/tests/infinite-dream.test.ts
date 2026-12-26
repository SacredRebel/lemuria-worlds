import {describe,expect,it} from 'vitest';
import {JOURNEY,MISSIONS,PLANTS,VIRTUES,isOpen,keysOf,missionsOf} from '../src/worlds/infinite-dream/missions';
import {ORDER} from '../src/worlds/infinite-dream/realms';
import {TUNES,noteOf} from '../src/worlds/infinite-dream/audio';
import {coarse} from '../src/worlds/infinite-dream/core';
import {bloomGeo} from '../src/worlds/infinite-dream/kit';

const all=()=>new Set(MISSIONS.map(m=>m.id));
describe('The Infinite Dream: the journey',()=>{
  it('has more than twenty missions, each with its own name, task and ending',()=>{
    expect(MISSIONS.length).toBeGreaterThanOrEqual(20);expect(new Set(MISSIONS.map(m=>m.id)).size).toBe(MISSIONS.length);
    for(const m of MISSIONS){expect(m.title.length).toBeGreaterThan(3);expect(m.brief.length).toBeGreaterThan(10);expect(m.done.length).toBeGreaterThan(5)}
  });
  it('gives one key per realm, seven in all',()=>{
    for(const r of ORDER)expect(missionsOf(r).filter(m=>m.key)).toHaveLength(1);
    expect([...keysOf(all())].sort()).toEqual(['Compassion','Courage','Creativity','Harmony','Imagination','Knowledge','Unity']);expect(Object.keys(VIRTUES)).toHaveLength(7);
  });
  it('opens the realms after the first touch, and the temple only for six keys',()=>{
    const none=new Set<string>(),first=new Set([JOURNEY[0].id]);
    expect(isOpen('mushroom',none,false)).toBe(false);expect(isOpen('mushroom',first,false)).toBe(true);expect(isOpen('temple',first,false)).toBe(false);
    const six=new Set([...first,...MISSIONS.filter(m=>m.key&&m.realm!=='temple').map(m=>m.id)]);expect(isOpen('temple',six,false)).toBe(true);
    const five=new Set(six);five.delete(MISSIONS.find(m=>m.key&&m.realm==='jungle')!.id);expect(isOpen('temple',five,false)).toBe(false);
    expect(isOpen('temple',none,true)).toBe(true);expect(isOpen('hub',none,false)).toBe(true);
  });
  it('keeps every song playable and every plant described',()=>{
    for(const m of MISSIONS.filter(q=>q.kind==='song')){expect(m.tune!.length).toBeGreaterThan(2);for(const n of m.tune!)expect(n).toBeGreaterThanOrEqual(0)}
    for(const m of MISSIONS.filter(q=>q.kind==='plants'))expect(PLANTS[m.realm].length).toBeGreaterThanOrEqual(m.count??1);
  });
  it('has sound for every realm',()=>{for(const r of ORDER){expect(TUNES[r]).toBeTruthy();expect(noteOf(r,3)).toBeGreaterThan(20)}});
});
describe('far-away copies',()=>{it('are lighter and keep every attribute',()=>{const g=bloomGeo('fern','#4f9a4a','#a8d868',.1),f=coarse(g)!;expect(f.index!.count).toBeLessThan(g.index!.count/2);expect(Object.keys(f.attributes).sort()).toEqual(Object.keys(g.attributes).sort());for(const v of f.attributes.position.array)expect(Number.isFinite(v)).toBe(true)})});
