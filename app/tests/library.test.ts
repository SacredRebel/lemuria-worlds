import {existsSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {describe,expect,it} from 'vitest';
import {FAMILIES,find,landPath,pick,REGISTER,ROWS,stateOf,walkPath} from '../src/worlds/library/library';
import {missing,NETWORK,operating,problems,VISION,type Community} from '../src/worlds/library/network';
import {safeReturnPath} from '../src/plugs/auth-rules';
import {placeFor} from '../src/game/dashboard/places';

const file=(p:string)=>new URL('../../assets/export'+p,import.meta.url);
describe('Library',()=>{
 it('counts what is there, and only real models as buildings',()=>{
  const t=REGISTER.totals;expect([REGISTER.records.length,REGISTER.concepts.length,REGISTER.models.length]).toEqual([t.records,t.concepts,t.models]);
  expect(new Set(ROWS.map(r=>r.id)).size).toBe(t.records+t.concepts);expect(REGISTER.records.filter(r=>r.model).length).toBe(t.recordsShowingModel);
  expect(t.approved).toBe(0);expect(REGISTER.models.every(m=>m.rooms.length>0&&m.colliders>0&&m.doorways>0)).toBe(true);
  expect(stateOf({model:null,candidates:[]})).toBe('Named only');expect(stateOf({model:null,candidates:['x']})).not.toMatch(/walk/);
 });
 it('describes the very files the game loads',()=>{for(const m of REGISTER.models){expect(existsSync(file(m.model)),m.model).toBe(true);expect(createHash('sha256').update(readFileSync(file(m.model))).digest('hex'),m.id).toBe(m.sha256)}});
 it('matches the land: every placed building is in the register, by the same id',()=>{
  const world=JSON.parse(readFileSync(file('/worlds/living-earth/world.json'),'utf8')) as {buildings:{id:string;model:string}[]};
  expect(REGISTER.models.flatMap(m=>m.placed.map(p=>p.record+m.id)).sort()).toEqual(world.buildings.map(b=>b.id+b.model).sort());
 });
 it('keeps land records private: no coordinates or parcels',()=>expect(JSON.stringify(REGISTER)).not.toMatch(/"(lat|lon|lng|x|y|z|apn|parcel|parcel_id)":|\b\d{3}-0-\d{3}-\d{3}\b/i));
 it('links each model to its walk and to the land',()=>{
  for(const m of REGISTER.models){expect(m.family in FAMILIES).toBe(true);expect(walkPath(m)).toMatch(/^\/worlds\/(residences|village|drawn|sacred|resort)\?(residence|building)=[a-z0-9-]+$|^\/worlds\/living-earth\?place=s-l72-[a-z-]+$/)}
  expect(landPath({placed:[]})).toBeNull();expect(landPath({placed:[{record:'b003',basis:'concept'}]})).toBe('/worlds/living-earth?place=b003');expect(pick('nope')).toBeNull();
 });
 it('searches by words, area and model',()=>{expect(find({text:'',area:'',built:false})).toHaveLength(ROWS.length);expect(find({text:'b001',area:'',built:false})[0].id).toBe('b001');expect(find({text:'',area:'A',built:true}).every(r=>r.area==='A'&&r.model)).toBe(true);expect(find({text:'zzzz',area:'',built:false})).toEqual([])});
 it('has its own panel, and signing in returns to it and to the game',()=>{expect(placeFor('/worlds/library')?.id).toBe('library');for(const p of['/worlds/library','/worlds/living-earth'])expect(safeReturnPath(p)).toBe(p)});
});
describe('Network of communities',()=>{
 it('lists only sourced places and claims none that operates',()=>{for(const c of NETWORK)expect(problems(c,NETWORK),c.id).toEqual([]);expect(operating()).toBe(0);expect(VISION).toBe(1111);expect(NETWORK.length).toBeLessThan(10)});
 it('says what a place still lacks',()=>{expect(missing(NETWORK[0])).toEqual(['governance']);expect(missing(NETWORK[1])).toContain('terrain')});
 it('refuses a bad record',()=>{
  const c:Community={...NETWORK[0]};expect(problems({...c,id:'Bad Id'})).toHaveLength(1);expect(problems({...c,source:' '})).toHaveLength(1);expect(problems({...c},NETWORK)).toEqual(['The id is taken.']);
  expect(problems({...c,region:'34.4321, -119.2'})).toHaveLength(1);expect(problems({...c,enter:{to:'javascript:alert(1)',outside:true}})).toHaveLength(1);expect(problems({...c,enter:{to:'//evil.test'}})).toHaveLength(1);
 });
});
