import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {FORWARD,PLACES,placeFor} from '../src/game/dashboard/places';
import {comfortFrom,mapAddress,withComfort} from '../src/game/dashboard/map-address';
import {characterEntryCard,characterEntryHash,type CharacterCard} from '../src/plugs/character-entry';

describe('one game screen',()=>{
 const shell=readFileSync(new URL('../src/game/new-menu/GameShell.tsx',import.meta.url),'utf8');
 it('gives every page an address of its own, and the menu a place for each',()=>{
  expect(new Set(PLACES.map(p=>p.path)).size).toBe(PLACES.length);
  for(const p of PLACES)expect(placeFor(p.path)?.id,p.id).toBe(p.id);
 });
 it('opens each old address as its own panel',()=>{
  for(const p of PLACES)expect(placeFor(p.path+'/')?.id).toBe(p.id);
  for(const home of ['/','/portal','/portal/','/portal/unknown'])expect(placeFor(home)).toBeNull();
  expect(placeFor('/world-builder')?.id).toBe('builder');
  expect(placeFor('/worlds/residences/r01')?.id).toBe('residences');
  expect(placeFor('/missions/abc')?.id).toBe('playground');
 });
 it('has the five agreed parts and their second rows, and nothing of the old bar',()=>{
  for(const [part,tabs] of Object.entries({map:['Places','Travel','Layers','Study'],journey:['Story','Neighbours','Playground missions','Places found','Learn','Done'],character:['Look','Way of moving','Movements','Pack','Companion'],settings:['Graphics','Camera','Controls','Sound','Comfort','Account']})){
   const line=shell.split('\n').find(l=>l.startsWith(' '+part+':[['))!;expect([...line.matchAll(/'([^']+)'\]/g)].map(m=>m[1]),part).toEqual(tabs)}
 });
 it('opens every old address of the game at its part of the menu',()=>{
  const table=readFileSync(new URL('../src/game/new-menu/way.ts',import.meta.url),'utf8'),opens=/const OPENS:[^=]*=\{([\s\S]*?)\n\};/.exec(table)![1],at=(path:string)=>{const id=placeFor(path)!.id;return new RegExp("(?:^|[\\s,{'])"+id+"'?:\\['(\\w+)'(?:,'(\\w+)')?").exec(opens)?.slice(1).filter(Boolean).join('/')};
  const agreed:Record<string,string[]>={
   worlds:['/portal/map','/portal/worlds','/portal/world'],'map/study':['/portal/land','/portal/about'],'map/places':['/portal/buildings'],
   'journey/missions':['/portal/missions'],'journey/learn':['/portal/academy','/activities','/regenerate'],'journey/people':['/community'],
   'character/look':['/avatar','/portal/you'],'settings/account':['/account','/portal/wallet'],settings:['/portal/settings'],'settings/comfort':['/portal/ar-vr'],
  };
  for(const [where,paths] of Object.entries(agreed))for(const p of paths)expect(at(p),p).toBe(where);
 });
 it('hands the map only its own checked parameters and a card it can read back',()=>{
  expect(mapAddress('?building=b-12&scenario=phase2&enter=1&next=//evil')).toBe('https://worlds.lemuria.life/black-mountain/twin/?building=b-12&scenario=phase2&enter=1');
  expect(withComfort(mapAddress('?walk=1','#character=abc'),{text:1.15,calm:true,strong:false})).toBe('https://worlds.lemuria.life/black-mountain/twin/?walk=1&text=1.15&calm=1#character=abc');
  expect(withComfort(mapAddress('?walk=1'),{text:1,calm:false,strong:false})).toBe('https://worlds.lemuria.life/black-mountain/twin/?walk=1');
  expect(mapAddress('?walk=1&portal=living-earth')).toBe('https://worlds.lemuria.life/black-mountain/twin/?walk=1&portal=living-earth');expect(mapAddress('?portal=//evil')).toBe('https://worlds.lemuria.life/black-mountain/twin/');
  expect(mapAddress('?building=%22%3E&enter=yes')).toBe('https://worlds.lemuria.life/black-mountain/twin/');
  expect(comfortFrom('?text=1.3&contrast=1&calm=yes')).toEqual({text:1.3,strong:true});
  expect(comfortFrom('?text=9&calm=0')).toBeNull();
  const card:CharacterCard={v:1,body:'ananya',colors:{skin:'#a1b2c3',hair:'#000000',outfit:'#ffffff',eyes:null},outfit:'linen-1',items:['hat']};
  expect(characterEntryCard(characterEntryHash(card))).toEqual(card);
 });
});

describe('no dead ends',()=>{
 it('opens Playground\'s own addresses in the panel that holds the same thing here',()=>{
  expect(placeFor('/missions')?.id).toBe('missions');
  expect(placeFor('/my-missions')?.id).toBe('missions');
  expect(placeFor('/today')?.id).toBe('missions');
  expect(placeFor('/progress')?.id).toBe('journey');
  expect(placeFor('/wallet')?.id).toBe('wallet');
  expect(placeFor('/settings/')?.id).toBe('settings');
  expect(placeFor('/dashboard')).toBeNull();
  for(const to of Object.values(FORWARD))expect(to==='/'||PLACES.some(p=>p.path===to.split('#')[0]),to).toBe(true);
 });
 it('names a page it does not have "Not found", not Playground',()=>{
  expect(placeFor('/no-such-place')?.label).toBe('Not found');
  const app=readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8');
  expect(app).not.toMatch(/This page is on Playground/);
 });
});

describe('every page of this site has its own panel', () => {
  it('opens none of the app\'s routes in the "On Playground" drawer', () => {
    const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
    const pages = [...app.matchAll(/<Route path="(\/[^":*]*)" element=\{(?!null|<Moved|<SignIn|<AuthCallback)/g)].map((m) => m[1]);
    expect(pages).toContain('/worlds/drawn');
    for (const p of pages) expect(placeFor(p)?.id, p).not.toBe('playground');
  });
});
