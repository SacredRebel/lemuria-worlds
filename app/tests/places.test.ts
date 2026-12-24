import {readFileSync,existsSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {KINDS,REGISTERED,estateItems,spaceItems} from '../src/game/dashboard/PlacesPanel';
import {REGISTER} from '../src/worlds/library/library';

const exported=(p:string)=>new URL('../../assets/export/worlds/'+p,import.meta.url);
const deep=/[?&](building|residence|estate|space)=|^\/worlds\/residences\/[^/?]+/;

describe('Places, the one collection',()=>{
 it('holds every building of the register once, with a way in',()=>{
  expect(REGISTERED.map(i=>i.id).sort()).toEqual(REGISTER.models.map(m=>m.id).sort());
  for(const i of REGISTERED){expect(i.line.length,i.id).toBeGreaterThan(3);expect(i.walk,i.id).toMatch(deep)}
 });
 it('has a filter for each of the old collection pages, and each page is still routed',()=>{
  const app=readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8');
  for(const k of KINDS)expect(app,k.page).toContain(`<Route path="${k.page}"`);
  expect(new Set(KINDS.map(k=>k.id)).size).toBe(KINDS.length);
 });
 it('is the first page of Map > Places, and every collection page stays one tap away',()=>{
  const portal=readFileSync(new URL('../src/game/WorldPortal.tsx',import.meta.url),'utf8');
  expect(portal).toMatch(/at\.id==='buildings'\?<Places\/>/);
  const src=readFileSync(new URL('../src/game/dashboard/PlacesPanel.tsx',import.meta.url),'utf8');
  expect(src).toContain('to={k.page}');
 });
 it.skipIf(!existsSync(exported('estates/manifest.json')))('reads the estates and the Masterworks from their own manifests',()=>{
  const estates=estateItems(JSON.parse(readFileSync(exported('estates/manifest.json'),'utf8')));
  expect(estates.length).toBe(10);for(const e of estates)expect(e.walk).toMatch(/^\/worlds\/estates\?estate=/);
  const spaces=spaceItems(JSON.parse(readFileSync(exported('masterworks/manifest.json'),'utf8')));
  expect(spaces.length).toBe(11);for(const s of spaces){expect(s.walk).toMatch(/^\/worlds\/masterworks\?space=/);expect(s.picture).toMatch(/-section\.svg$/)}
 });
 it('keeps the proposal note, and claims nothing is approved',()=>{
  const src=readFileSync(new URL('../src/game/dashboard/PlacesPanel.tsx',import.meta.url),'utf8');
  expect(src).toMatch(/Not surveyed, engineered, permitted, approved or built/);
 });
});
