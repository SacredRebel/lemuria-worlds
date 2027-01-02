// The buttons of a spot: only there, a few at most, what fits first, and the keys follow the same list.
import {describe,expect,it} from 'vitest';
import {arrange,createSpot,ICONS,LINGER,MOST,SETTLE,type Place,type PlaceAct} from '../src/place-acts/place-acts.mjs';
const act=(id:string,o:Partial<PlaceAct>={}):PlaceAct=>({id,icon:'leaf',word:id,run:()=>{},...o});
const garden=(f:Record<string,number>={})=>[act('dig',{fits:f.dig??4}),act('heap',{fits:f.heap??2}),act('plant',{fits:f.plant??3}),act('water',{fits:f.water??0}),act('stone',{fits:f.stone??0}),act('undo',{more:true}),act('back',{more:true,sure:true})];
const place=(acts:PlaceAct[],id='bed'):Place=>({id,name:'The garden',line:'Your garden',acts}),ids=(a:PlaceAct[])=>a.map(x=>x.id);
const at=(p:Place|null,most=3)=>{const s=createSpot({most:()=>most,store:null});s.step(p,0);return{s,front:()=>ids(s.list().front)}};
describe('what stands open',()=>{
 it('shows what fits first, the others in their own order, and never more than the few',()=>{
  expect(ids(arrange(garden(),3).front)).toEqual(['dig','heap','plant']);
  expect(ids(arrange(garden({stone:8}),3).front)).toEqual(['stone','dig','plant']);
  expect(ids(arrange(garden({water:7}),4).front)).toEqual(['water','dig','heap','plant']);
  for(const most of[MOST.touch,MOST.keys])expect(arrange(garden({stone:8,water:7}),most).front.length).toBe(most);
  expect(MOST).toEqual({touch:3,keys:4});
 });
 it('loses nothing: the rest, what does not fit now included, waits behind More',()=>{
  const{front,rest}=arrange(garden({stone:8}),3);expect([...ids(front),...ids(rest)].sort()).toEqual(ids(garden()).sort());expect(ids(rest)).toEqual(['heap','water','undo','back']);
 });
 it('draws every icon it names',()=>{for(const i of['spade','rock','undo','restore','dots','hill','leaf','water','sit','breath','hand'])expect(ICONS[i],i).toMatch(/^<(path|circle)/)});
});
describe('the spot',()=>{
 it('is there only where one stands on it, stays a moment after one leaves, and then goes',()=>{
  const{s,front}=at(null);expect(s.place).toBeNull();s.step(place(garden()),200);expect(front()).toEqual(['dig','heap','plant']);expect(s.list().more).toBe(true);
  s.step(null,400);expect(s.leaving).toBe(true);s.step(null,399+LINGER);expect(s.place).not.toBeNull();s.step(null,400+LINGER);expect(s.place).toBeNull();
 });
 it('does not flicker at the edge, and does nothing once one has left',()=>{
  const{s}=at(place(garden()));for(let t=200;t<3000;t+=200){s.step(t%400?null:place(garden()),t);expect(s.place).not.toBeNull()}
  s.step(null,3000);expect(s.press('dig',3001,null)).toBeNull();expect(s.key(1)).toBeNull();
 });
 it('shows another spot its own buttons at once',()=>{const{s,front}=at(place(garden()));s.step(place([act('breathe'),act('meditate')],'roof'),200);expect(front()).toEqual(['breathe','meditate']);expect(s.list().more).toBe(false)});
 it('waits before the buttons change places, so that nobody hits the wrong one in passing',()=>{
  const{s,front}=at(place(garden())),near=place(garden({stone:8}));s.step(near,100);expect(front()[0]).toBe('dig');s.step(near,100+SETTLE);expect(front()).toEqual(['stone','dig','plant']);
 });
 it('changes at once when what stood first is over, and after a press',()=>{
  const{s,front}=at(place(garden({stone:8})));s.step(place(garden()),100);expect(front()[0]).toBe('dig');s.step(place([act('stone',{word:'Set down',on:true})]),200,true);expect(front()).toEqual(['stone']);expect(s.list().more).toBe(false);
 });
 it('opens the rest behind More, and asks before giving the land back',()=>{
  const p=place(garden()),{s}=at(p);expect(s.open).toBe(false);s.press('+',0,p);expect(s.open).toBe(true);expect(s.press('back',10,p)).toBeNull();expect(s.armed).toBe('back');expect(s.press('back',20,p)?.id).toBe('back');
  s.press('back',30,p);s.step(p,30+3600);expect(s.armed).toBe('');
 });
 it('lets the number keys follow the same list',()=>{
  const{s}=at(place(garden()),4);expect([1,2,3,4,5].map(n=>s.key(n))).toEqual(['dig','heap','plant','+',null]);s.press('+',0,s.place);expect([5,6,7,8,9].map(n=>s.key(n))).toEqual(['water','stone','undo','back',null]);
  const near=place(garden({stone:8}));s.step(near,100);s.step(near,100+SETTLE);expect(s.key(1)).toBe('stone');
 });
 it('says its line the first time only',()=>{
  const kept=new Map<string,string>(),store={getItem:(k:string)=>kept.get(k)??null,setItem:(k:string,v:string)=>void kept.set(k,v)},a=createSpot({store});a.step(place(garden()),0);expect(a.line).toBe('Your garden');a.step(place(garden()),9000);expect(a.line).toBe('');
  const b=createSpot({store});b.step(place(garden()),0);expect(b.line).toBe('');
 });
});
