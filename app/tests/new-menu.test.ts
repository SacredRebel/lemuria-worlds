import {createHash} from 'node:crypto';
import {readdirSync,readFileSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {describe,expect,it} from 'vitest';
import {clearKeys} from '../src/worlds/living-earth/EarthSide';
import {ACTIONS,defaultKeys} from '../src/worlds/living-earth/input';

describe('the new game menu',()=>{
 it('is the same five files as in the map',()=>{const dir=join(__dirname,'../src/menu'),f=JSON.parse(readFileSync(join(dir,'fingerprint.json'),'utf8')) as {files:string[];sha256:string};
  expect(createHash('sha256').update(f.files.map(n=>readFileSync(join(dir,n),'utf8')).join('\n')).digest('hex')).toBe(f.sha256)});
 it('is the only interface: nothing of the old bar, drawers or panels is left in the code',()=>{
  const all=(d:string):string[]=>readdirSync(d).flatMap(n=>{const p=join(d,n);return statSync(p).isDirectory()?all(p):/\.(tsx?|css|mjs)$/.test(n)?[p]:[]}),old=/dash-bar|[" .]lm-panel|game-panel\b|game-screen|lemuria-side(bar|-link)|earth-(side|quest|guide|use|compass|dances)\b|sky-(menu|pads|top|call|use)\b|sanctuary-(tabs|controls)\b|world-hud-(header|nav|quest|map|portrait|destinations|controls|social)|[?&]menu=(new|old)/;
  for(const f of all(join(__dirname,'../src')))expect(old.exec(readFileSync(f,'utf8'))?.[0],f).toBeUndefined()});
 it('leaves every action of Living Earth a key of its own beside the menu keys',()=>{const k=clearKeys(defaultKeys());for(const a of ACTIONS)expect(['KeyC','KeyR','Tab']).not.toContain(k[a.id]);expect(new Set(Object.values(k)).size).toBe(ACTIONS.length)});
 it('has every picture it names',()=>{const files=Object.keys(JSON.parse(readFileSync(join(__dirname,'../scripts/assets/menu.json'),'utf8')).files);for(const n of ['start.webp','start-small.webp','journey.webp','sign-walk.webp','sign-map.webp','sanctuary.webp','wide-skysea.webp','mist-future-earth.webp','person-aarav.webp','face-lemurian-linen-feminine.webp'])expect(files).toContain(n)});
});
