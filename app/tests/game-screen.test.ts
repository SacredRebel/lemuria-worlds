import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {BAR,CARDS,FORWARD,MENUS,PLACES,menuOf,placeFor,tabOf} from '../src/game/dashboard/places';
import {mapAddress} from '../src/game/dashboard/MapPanel';
import {characterEntryCard,characterEntryHash,type CharacterCard} from '../src/plugs/character-entry';

describe('one game screen',()=>{
 it('keeps every page reachable from the bar or the badge, exactly once',()=>{
  const listed=MENUS.flatMap(m=>m.tabs.flatMap(t=>t.pages));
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
 it('has the six agreed bar items, Home first, and Land, Worlds and Buildings on the map',()=>{
  expect(BAR.map(m=>m.label)).toEqual(['Map','Missions','Community','Learn','Build']);
  expect(BAR[0].tabs.map(t=>t.label)).toEqual(['Land','Worlds','Buildings']);
 });
 it('lands every address in the agreed menu and tab',()=>{
  const at=(path:string)=>{const id=placeFor(path)!.id;return menuOf(id)!.label+' > '+tabOf(id)!.label};
  const agreed:Record<string,string[]>={
   'Map > Land':['/portal/map','/portal/land','/worlds/black-mountain'],
   'Map > Worlds':['/worlds','/worlds/living-earth','/worlds/skysea','/sanctuary','/worlds/future-earth','/portal/worlds','/portal/world'],
   'Map > Buildings':['/worlds/library','/worlds/drawn','/worlds/residences','/worlds/residences/r01','/worlds/estates','/worlds/village','/worlds/sacred','/worlds/resort'],
   'Missions > Missions':['/portal/missions'],'Learn > Academy':['/portal/academy'],'Learn > Activities':['/activities'],'Build > Builder':['/builder','/world-builder'],
   'You > You':['/avatar','/portal/wallet','/portal/settings','/account','/portal/about','/portal/ar-vr','/portal/you'],
  };
  for(const [where,paths] of Object.entries(agreed))for(const p of paths)expect(at(p),p).toBe(where);
 });
 it('describes every card on Worlds and Buildings, and claims nothing is approved',()=>{
  for(const t of BAR[0].tabs.slice(1))for(const id of t.pages.slice(1))expect(CARDS[id]?.text.length,id).toBeGreaterThan(20);
  expect(JSON.stringify(CARDS)).not.toMatch(/permitted|owned/i);
 });
 it('hands the map only its own checked parameters and a card it can read back',()=>{
  expect(mapAddress('?building=b-12&scenario=phase2&enter=1&next=//evil')).toBe('https://black-mountain-spatial.vercel.app/twin/?building=b-12&scenario=phase2&enter=1');
  expect(mapAddress('?building=%22%3E&enter=yes')).toBe('https://black-mountain-spatial.vercel.app/twin/');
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
 it('keeps every row of You inside the game, but the way back to Playground',()=>{
  const you=readFileSync(new URL('../src/game/dashboard/You.tsx',import.meta.url),'utf8');
  expect(you).not.toMatch(/<Row href=/);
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
