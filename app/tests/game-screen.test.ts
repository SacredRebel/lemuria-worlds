import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {GROUPS,IN_GAME,MORE,PLACES,placeFor} from '../src/game/dashboard/places';
import {mapAddress} from '../src/game/dashboard/MapPanel';
import {characterEntryCard,characterEntryHash,type CharacterCard} from '../src/plugs/character-entry';

describe('one game screen',()=>{
 it('keeps every page reachable from the bar or More, exactly once',()=>{
  const listed=[...GROUPS,...MORE].flatMap(g=>g.pages).concat(IN_GAME);
  expect([...listed].sort()).toEqual(PLACES.map(p=>p.id).sort());
  expect(new Set(PLACES.map(p=>p.path)).size).toBe(PLACES.length);
 });
 it('opens each old address as its own panel',()=>{
  for(const p of PLACES)expect(placeFor(p.path+'/')?.id).toBe(p.id);
  for(const home of ['/','/portal','/portal/','/portal/unknown'])expect(placeFor(home)).toBeNull();
  expect(placeFor('/world-builder')?.id).toBe('builder');
  expect(placeFor('/worlds/residences/r01')?.id).toBe('residences');
  expect(placeFor('/missions/abc')?.id).toBe('playground');
 });
 it('hands the map only its own checked parameters and a card it can read back',()=>{
  expect(mapAddress('?building=b-12&scenario=phase2&enter=1&next=//evil')).toBe('https://black-mountain-spatial.vercel.app/twin/?building=b-12&scenario=phase2&enter=1');
  expect(mapAddress('?building=%22%3E&enter=yes')).toBe('https://black-mountain-spatial.vercel.app/twin/');
  const card:CharacterCard={v:1,body:'ananya',colors:{skin:'#a1b2c3',hair:'#000000',outfit:'#ffffff',eyes:null},outfit:'linen-1',items:['hat']};
  expect(characterEntryCard(characterEntryHash(card))).toEqual(card);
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
