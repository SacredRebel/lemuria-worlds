import {createHash} from 'node:crypto';
import {readdirSync,readFileSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {describe,expect,it} from 'vitest';
import {ACTIONS,defaultKeys,keysFrom,rebind} from '../src/worlds/living-earth/input';

describe('the new game menu',()=>{
 it('is the same files as in the map',()=>{const dir=join(__dirname,'../src/menu'),f=JSON.parse(readFileSync(join(dir,'fingerprint.json'),'utf8')) as {files:string[];sha256:string};
  expect(createHash('sha256').update(f.files.map(n=>readFileSync(join(dir,n),'utf8')).join('\n')).digest('hex')).toBe(f.sha256)});
 it('never hides itself on a phone: no class of its root is one of its cards',()=>{const at=(n:string)=>readFileSync(join(__dirname,'../src/menu',n),'utf8'),css=at('menu.css'),set=[...at('menu.mjs').matchAll(/\broot\.classList\.toggle\('(\w+)'/g)].map(m=>m[1]);
  expect(set).toContain('paper');for(const c of set)expect(new RegExp('\\n *\\.'+c+' \\{[^}]*(visibility: hidden|translateY)').test(css),c).toBe(false)});
 it('is the only interface: nothing of the old bar, drawers or panels is left in the code',()=>{
  const all=(d:string):string[]=>readdirSync(d).flatMap(n=>{const p=join(d,n);return statSync(p).isDirectory()?all(p):/\.(tsx?|css|mjs)$/.test(n)?[p]:[]}),old=/dash-bar|[" .]lm-panel|game-panel\b|game-screen|lemuria-side(bar|-link)|earth-(side|quest|guide|use|compass|dances)\b|sky-(menu|pads|top|call|use)\b|sanctuary-(tabs|controls)\b|world-hud-(header|nav|quest|map|portrait|destinations|controls|social)|[?&]menu=(new|old)/;
  for(const f of all(join(__dirname,'../src')))expect(old.exec(readFileSync(f,'utf8'))?.[0],f).toBeUndefined()});
 it('leaves every action of Living Earth a key of its own beside the menu keys',()=>{const k=keysFrom({});for(const a of ACTIONS)expect(['KeyC','KeyR','Tab']).not.toContain(k[a.id]);expect(new Set(Object.values(k)).size).toBe(ACTIONS.length)});
 it('has the one key table in Living Earth, and leaves a player their own keys',()=>{
  const now=keysFrom({});expect([now.crouch,now.walk]).toEqual(['KeyZ','KeyV']);
  // Changing one key used to save the whole old table with it: only what the player chose is theirs.
  const old={...defaultKeys(),crouch:'KeyC',walk:'KeyZ',view:'KeyV'},own=keysFrom({...old,jump:'KeyF'});expect([own.jump,own.crouch,own.walk]).toEqual(['KeyF','KeyZ','KeyV']);
  // The wave was put on Z, so it stays there and crouching finds a free key.
  const swapped=keysFrom({...old,wave:'KeyZ',walk:'KeyH'});expect([swapped.wave,swapped.walk]).toEqual(['KeyZ','KeyH']);expect(new Set(Object.values(swapped)).size).toBe(ACTIONS.length);
  // Chosen in the new table, Z may mean walking slowly again.
  const back=rebind(now,'walk','KeyZ')!;expect(keysFrom(back)).toEqual(back)});
 it('turns the row of cards only while the button is held: a let-go outside the page must not leave it turning',()=>{const m=readFileSync(join(__dirname,'../src/menu/menu.mjs'),'utf8');expect(m).toMatch(/pointermove', e => \{ if \(swipe && !\(e\.buttons & 1\)\) swipe = null;/)});
 it('has every picture it names',()=>{const files=Object.keys(JSON.parse(readFileSync(join(__dirname,'../scripts/assets/menu.json'),'utf8')).files);for(const n of ['start.webp','start-small.webp','journey.webp','sign-walk.webp','sign-map.webp','sanctuary.webp','wide-skysea.webp','mist-future-earth.webp','person-aarav.webp','face-lemurian-linen-feminine.webp'])expect(files).toContain(n)});
});
