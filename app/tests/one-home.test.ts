// M2 A: one home. One list of worlds, one record of what a player chose, and the Black Mountain map under the game's own address.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {describe,expect,it} from 'vitest';
import {DOORS,HOME,WORLDS,worldOf} from '../src/menu/worlds.mjs';
import {adoptOld,arrive,carry,clean,readShared,SHARED,writeShared} from '../src/menu/shared.mjs';
import {mapPage,bmrMapOld,bmrMapUrl} from '../src/game/dashboard/map-address';
import {wayOf} from '../src/game/new-menu/way';
import {placeFor} from '../src/game/dashboard/places';
// @ts-expect-error a plain script
import {follow} from '../scripts/one-address.mjs';
const store=()=>{const m=new Map<string,string>();return{getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v)}}};

describe('one list of worlds',()=>{
 it('has every world once, with an address the game knows',()=>{
  expect(new Set(WORLDS.map(w=>w.id)).size).toBe(WORLDS.length);expect(WORLDS[0].id).toBe(HOME);
  for(const w of WORLDS){expect(w.colour).toMatch(/^#[0-9a-f]{6}$/);expect(w.inside).toHaveLength(3);if(w.id==='black-mountain')expect(w.path).toBe('');else expect(placeFor(w.path)?.size,w.id).toMatch(/full|wide/)}
 });
 it('gives the Sanctuary its ten doors',()=>{expect(DOORS).toHaveLength(10);expect(DOORS).not.toContain(HOME);expect(DOORS.every(d=>worldOf(d))).toBe(true)});
 it('is the only list: the menu and the map name no worlds of their own',()=>{const shell=readFileSync(join(__dirname,'../src/game/new-menu/GameShell.tsx'),'utf8');expect(shell).toContain("from '../../menu/worlds.mjs'");expect(shell).not.toMatch(/const WORLDS=/)});
});
describe('what a player chose, once for all',()=>{
 it('keeps only what it knows, in bounds',()=>{expect(clean({text:2,sound:300,look:-4,way:'../x',quality:'best',keys:{jump:'Escape',use:'KeyF',other:'KeyZ'},x:1})).toEqual({sound:100,look:0,keys:{use:'KeyF'}});expect(clean('x')).toEqual({})});
 it('moves old values over once and never over newer ones',()=>{const s=store();s.setItem('lemuria-menu-comfort','{"calm":true,"strong":false,"text":1.15}');s.setItem('bmr-settings','{"text":1.3,"sound":30,"quality":"detailed"}');writeShared({sound:70},s);
  expect(adoptOld(s)).toEqual({text:1.15,calm:true,sound:70,quality:'full'});s.setItem('bmr-settings','{"text":1}');writeShared({text:null},s);expect(adoptOld(s).text).toBeUndefined()});
 it('travels in a link between two addresses, and not within one',()=>{const a=store(),b=store();writeShared({calm:true,way:'graceful',last:'lyra'},a);const link=carry('https://other.example/twin/?walk=1#character=x',a,'https://worlds.lemuria.life');
  expect(new URL(link).searchParams.get('walk')).toBe('1');expect(arrive(link,b)).toBe('https://other.example/twin/?walk=1#character=x');expect(readShared(b)).toEqual(readShared(a));
  expect(carry('https://worlds.lemuria.life/x',a,'https://worlds.lemuria.life')).toBe('https://worlds.lemuria.life/x');expect(arrive('https://a.example/?set=%22%3E',b)).toBe('https://a.example/')});
 it('is empty when the device keeps nothing',()=>{expect(readShared(null)).toEqual({});const s=store();s.setItem(SHARED,'{broken');expect(readShared(s)).toEqual({})});
});
describe('the map under one address',()=>{
 it('goes through as a whole, before the rule that answers every other address with the game',()=>{const map='https://black-mountain-spatial.vercel.app';
  for(const [path,to] of [['/black-mountain/twin/',map+'/twin/index.html'],['/black-mountain/twin',map+'/twin/index.html'],['/black-mountain/twin/data/twin.json',map+'/twin/data/twin.json'],['/black-mountain/docs/master-plan/a.svg',map+'/docs/master-plan/a.svg'],['/black-mountain/models/study-packs/pack.json',map+'/models/study-packs/pack.json'],['/black-mountain/twin/architect/',map+'/twin/architect/'],['/sanctuary','/index.html'],['/welcome/0123456789abcdef.bin',map+'/twin/data/welcome/0123456789abcdef.bin']])expect(follow(path),path).toEqual({rewrite:to});
  expect(follow('/black-mountain')).toEqual({redirect:'/black-mountain/twin/'});expect(follow('/worlds/black-mountain')).toEqual({rewrite:'/index.html'})});
 it('knows the map at both of its addresses',()=>{expect(mapPage(bmrMapOld+'?building=b001')).toBe(bmrMapUrl+'?building=b001');expect(mapPage(bmrMapUrl)).toBe(bmrMapUrl);expect(mapPage('https://worlds.lemuria.life/worlds/lyra')).toBeNull();expect(mapPage('https://example.com/twin/')).toBeNull();
  const at={origin:'https://worlds.lemuria.life',pathname:'/sanctuary'},homes={playground:'https://playground-app-main.vercel.app',map:bmrMapUrl};expect(wayOf('/black-mountain/twin/?walk=1',at,homes)).toEqual({kind:'map',href:bmrMapUrl+'?walk=1'});expect(wayOf('https://black-mountain-spatial.vercel.app/twin/',at,homes)).toEqual({kind:'map',href:bmrMapUrl});expect(wayOf('/worlds/black-mountain',at,homes)?.kind).toBe('world')});
});
