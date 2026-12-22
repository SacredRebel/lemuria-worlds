import {describe,expect,it} from 'vitest';
import {addKey,advanceFilm,CLEAR,clockText,decodeShot,encodeShot,freshShot,GAP,length,LONGEST,moveKey,MOST_KEYS,problem,removeKey,retimeKey,sample,type Shot} from '../src/worlds/living-earth/director';
import {filmingAllowed} from '../src/worlds/living-earth/film-hook';

const view=(x:number,y=10,z=0)=>({eye:{x,y,z},look:{x,y:y-2,z:z-20},fov:50});
const shot=(...xs:number[])=>xs.reduce<Shot>((s,x)=>addKey(s,view(x),2).shot,freshShot());
describe('film director',()=>{
 it('builds a shot key by key, the first at zero, inside its limits',()=>{
  expect(problem(freshShot())).toMatch(/two/);const s=shot(0,10,30);expect(s.keys.map(k=>k.at)).toEqual([0,2,4]);expect(problem(s)).toBeNull();
  let full=freshShot();for(let i=0;i<40;i++)full=addKey(full,view(i),1).shot;expect(full.keys).toHaveLength(MOST_KEYS);expect(addKey(full,view(1)).ok).toBe(false);
  expect(addKey(s,view(5),LONGEST).ok).toBe(false);expect(addKey(s,{...view(5),fov:4}).ok).toBe(false);expect(addKey(s,{...view(NaN)}).ok).toBe(false);expect(addKey(s,{...view(5),look:view(5).eye}).ok).toBe(false);
 });
 it('removes, replaces and retimes, and keeps the rest in step',()=>{
  const s=shot(0,10,30);expect(removeKey(s,0).shot.keys.map(k=>k.at)).toEqual([0,2]);expect(removeKey(s,9).ok).toBe(false);
  expect(moveKey(s,1,view(99)).shot.keys[1]).toMatchObject({at:2,eye:{x:99}});expect(retimeKey(s,1,5).shot.keys.map(k=>k.at)).toEqual([0,5,7]);expect(retimeKey(s,1,-3).shot.keys[1].at).toBe(GAP);expect(retimeKey(s,0,3).ok).toBe(false);expect(retimeKey(s,1,500).ok).toBe(false);
 });
 it('passes through every key, never beyond its neighbours, and leaves and arrives gently',()=>{
  const s=shot(0,10,10,-40,5);s.keys.forEach(k=>expect(sample(s,k.at).eye.x).toBeCloseTo(k.eye.x,6));
  for(let i=0;i<4;i++)for(let u=0;u<=1;u+=.05){const a=s.keys[i],b=s.keys[i+1],x=sample(s,a.at+(b.at-a.at)*u).eye.x;expect(x).toBeGreaterThanOrEqual(Math.min(a.eye.x,b.eye.x)-1e-6);expect(x).toBeLessThanOrEqual(Math.max(a.eye.x,b.eye.x)+1e-6)}
  expect(Math.abs(sample(s,.02).eye.x)).toBeLessThan(.02);expect(sample(s,-5)).toEqual(sample(s,0));expect(sample(s,999)).toEqual(sample(s,length(s)));expect(sample(s,NaN)).toEqual(sample(s,0));
 });
 it('moves without a jump and gives the same picture for the same second',()=>{
  const s=shot(0,10,30,31),v=(t:number)=>(sample(s,t+1e-4).eye.x-sample(s,t-1e-4).eye.x)/2e-4;for(let t=.05;t<5.9;t+=.01)expect(Math.abs(v(t+.01)-v(t))).toBeLessThan(1.5);expect(sample(s,3.217)).toEqual(sample(s,3.217));
 });
 it('stays above the ground between keys',()=>{const s=shot(0,40),hill=(x:number)=>x>10&&x<30?25:0;for(let t=0;t<=2;t+=.05){const e=sample(s,t,hill).eye;expect(e.y).toBeGreaterThanOrEqual(hill(e.x)+CLEAR-1e-9)}});
 it('turns the sun the short way round',()=>{const s=freshShot();s.keys=[{at:0,...view(0),hour:23},{at:2,...view(1)},{at:4,...view(2),hour:1}];expect(sample(s,2).hour).toBeCloseTo(0,6);expect(sample(s,0).hour).toBe(23);expect(sample(shot(0,1),1).hour).toBeNull();expect(clockText(23.999)).toBe('00:00');expect(clockText(6.5)).toBe('06:30')});
 it('stops on the last frame',()=>{let f={shot:shot(0,10),t:0,playing:true};for(let i=0;i<100;i++)f=advanceFilm(f,.05);expect(f.t).toBe(2);expect(f.playing).toBe(false)});
 it('reads back its own files and refuses anything else',()=>{
  const s=shot(0,10,30);expect(decodeShot(encodeShot(s))).toEqual(s);expect(decodeShot(encodeShot({...s,name:'<b>Dawn</b>'}))?.name).toBe('bDawnb');
  const raw=JSON.parse(encodeShot(s));for(const bad of[null,'','{','[]','null',JSON.stringify({...raw,format:'x'}),JSON.stringify({...raw,keys:[]}),JSON.stringify({...raw,keys:[raw.keys[0],{...raw.keys[1],fov:'50'}]}),JSON.stringify({...raw,keys:[...raw.keys].reverse()}),'x'.repeat(20000)])expect(decodeShot(bad)).toBeNull();
 });
 it('offers the filming hook only to a local script that asks',()=>{
  expect(filmingAllowed({hostname:'localhost',search:'?film=1'})).toBe(true);expect(filmingAllowed({hostname:'localhost',search:''})).toBe(false);expect(filmingAllowed({hostname:'lemuria-worlds.vercel.app',search:'?film=1'})).toBe(false);
 });
});
