import {describe,expect,it} from 'vitest';
import {DESTINATIONS,ago,bearing,cardinal,decodeStart,enterPlan,isDestination,readStart,startKey,writeStart} from '../src/game/start-game';
import {campaignKey} from '../src/game/sanctuary-campaign';

const store=()=>{const m=new Map<string,string>();return{getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v)},m}};

describe('L61-07 start game',()=>{
 it('offers seven destinations on existing routes, with honest status',()=>{
  expect(DESTINATIONS.map(d=>d.id)).toEqual(['sanctuary','living-earth','village','residences','black-mountain','future-earth','seven-worlds']);
  for(const d of DESTINATIONS){expect(d.href.startsWith('/')).toBe(true);expect(d.status.length).toBeGreaterThan(3);expect(d.firstActivity.length).toBeGreaterThan(10)}
  expect(DESTINATIONS.find(d=>d.id==='black-mountain')!.status).toMatch(/not surveyed.*georeferenced.*acquired.*entitled/);
  expect(DESTINATIONS.every(d=>!/\b(token|wallet|reward|xp)s?\b/i.test(d.summary+d.firstActivity))).toBe(true);
 });
 it('saves and reads the start record per scope, strictly',()=>{
  const s=store();const rec=writeStart(s,'guest','village',new Date('2026-12-21T10:00:00Z'));
  expect(rec).toEqual({destination:'village',at:'2026-12-21T10:00:00.000Z'});
  expect(readStart(s,'guest')).toEqual(rec);expect(readStart(s,'someone-else')).toBeNull();
  expect(startKey('guest')).toBe('lemuria:start:v1:guest');
  expect(writeStart(s,'guest','nowhere' as never)).toBeNull();
 });
 it('rejects hostile or malformed records',()=>{
  for(const raw of [null,'','{','[]','null','{"destination":"village"}','{"destination":"x","at":"2026-12-21T10:00:00Z"}','{"destination":"village","at":"<script>"}','{"destination":"village","at":"2026-12-21T10:00:00Z","x":"'+'a'.repeat(300)+'"}'])expect(decodeStart(raw)).toBeNull();
  expect(isDestination('__proto__')).toBe(false);
 });
 it('survives storage that throws',()=>{
  const bad={getItem:()=>{throw new Error('blocked')},setItem:()=>{throw new Error('full')}};
  expect(readStart(bad,'guest')).toBeNull();expect(writeStart(bad,'guest','sanctuary')).toBeNull();
 });
 it('says how long ago in plain words',()=>{
  const now=Date.parse('2026-12-21T12:00:00Z');
  expect(ago('2026-12-21T11:59:50Z',now)).toBe('just now');expect(ago('2026-12-21T11:50:00Z',now)).toBe('10 min ago');
  expect(ago('2026-12-21T09:00:00Z',now)).toBe('3 h ago');expect(ago('2026-12-20T12:00:00Z',now)).toBe('1 day ago');
 });
 it('points the compass north-up and clockwise',()=>{
  const o={x:0,z:0};
  expect(bearing(o,{x:0,z:-3})).toBe(0);expect(bearing(o,{x:3,z:0})).toBe(90);expect(bearing(o,{x:0,z:3})).toBe(180);expect(bearing(o,{x:-3,z:0})).toBe(270);
  expect(bearing(o,o)).toBeNull();expect(bearing(o,{x:NaN,z:1})).toBeNull();
  expect(cardinal(0)).toBe('north');expect(cardinal(225)).toBe('south-west');expect(cardinal(359)).toBe('north');
 });
});

it('starts everyone in the Sanctuary, and offers the last world by its name',()=>{
 const m=new Map<string,string>([['lemuria:start:v1:a','{"destination":"village","at":"2026-12-21T05:16:04.237Z"}'],['lemuria:start:v1:m','{"destination":"black-mountain","at":"2026-12-21T05:16:04.237Z"}'],[campaignKey('b'),'{}']]);
 const storage={getItem:(k:string)=>m.get(k)??null},plan=(s:string,world?:string)=>{const p=enterPlan(storage,s,world);expect([p.id,p.href]).toEqual(['sanctuary','/sanctuary']);return[p.returning,p.last?.name,p.last?.href]};
 expect(plan('guest')).toEqual([false,undefined,undefined]);expect(plan('b')).toEqual([true,undefined,undefined]);
 expect(plan('a')).toEqual([true,'Lemuria Village','/worlds/village']);expect(plan('m')).toEqual([true,'Black Mountain','/portal/map']);
 expect(plan('a','lyra')).toEqual([true,'Lyra','/worlds/lyra']);expect(plan('guest','sanctuary')).toEqual([false,undefined,undefined]);expect(plan('guest','<b>')).toEqual([false,undefined,undefined]);
 expect(enterPlan({getItem(){throw new Error('blocked')}},'x').returning).toBe(false);
});
