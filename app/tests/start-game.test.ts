import {describe,expect,it} from 'vitest';
import {DESTINATIONS,ago,bearing,cardinal,decodeStart,enterPlan,firstSteps,isDestination,readStart,resumeLine,startGameEnabled,startKey,suggestedDestination,toMap,writeStart} from '../src/game/start-game';
import {campaignKey,decodeCampaign} from '../src/game/sanctuary-campaign';

const store=()=>{const m=new Map<string,string>();return{getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v)},m}};
const fresh=()=>decodeCampaign(null);

describe('L61-07 start game',()=>{
 it('is on unless the build sets off',()=>{expect(startGameEnabled(undefined)).toBe(true);expect(startGameEnabled('on')).toBe(true);expect(startGameEnabled('off')).toBe(false)});
 it('offers seven destinations on existing routes, with honest status',()=>{
  expect(DESTINATIONS.map(d=>d.id)).toEqual(['sanctuary','living-earth','village','residences','black-mountain','future-earth','seven-worlds']);
  for(const d of DESTINATIONS){expect(d.href.startsWith('/')).toBe(true);expect(d.status.length).toBeGreaterThan(3);expect(d.firstActivity.length).toBeGreaterThan(10)}
  expect(DESTINATIONS.find(d=>d.id==='black-mountain')!.status).toMatch(/not surveyed.*georeferenced.*acquired.*entitled/);
  expect(DESTINATIONS.every(d=>!/\b(token|wallet|reward|xp)s?\b/i.test(d.summary+d.firstActivity))).toBe(true);
 });
 it('suggests Living Earth first, then the last destination',()=>{
  expect(suggestedDestination(null)).toBe('living-earth');
  expect(suggestedDestination({destination:'village',at:'2026-12-21T10:00:00.000Z'})).toBe('village');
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
 it('writes a resume line from the saved campaign',()=>{
  expect(resumeLine(fresh(),null)).toBe('Chapter 1 · Arrival · next: Take your first steps');
  const c=fresh();c.journey.moved=true;expect(resumeLine(c,{destination:'sanctuary',at:'2026-12-21T10:00:00Z'})).toMatch(/^Chapter 1 · Arrival · next: Try the camera/);
 });
 it('tracks the first-time journey from existing state',()=>{
  const c=fresh();let steps=firstSteps({signedIn:false,hasSelf:false,started:false,campaign:c,saved:true});
  expect(steps.map(s=>s.id)).toEqual(['account','self','destination','move','explore','activity','saved']);
  expect(steps.filter(s=>s.done).map(s=>s.id)).toEqual(['account']);
  expect(steps[0].title).toMatch(/guest/);
  c.journey.moved=true;c.journey.camera=true;c.journey.interacted=true;c.garden.north=2;
  steps=firstSteps({signedIn:true,hasSelf:true,started:true,campaign:c,saved:true});
  expect(steps.every(s=>s.done)).toBe(true);expect(steps[0].title).toMatch(/Signed in/);
  expect(firstSteps({signedIn:true,hasSelf:true,started:true,campaign:c,saved:false}).find(s=>s.id==='saved')!.done).toBe(false);
 });
 it('points the compass north-up and clockwise',()=>{
  const o={x:0,z:0};
  expect(bearing(o,{x:0,z:-3})).toBe(0);expect(bearing(o,{x:3,z:0})).toBe(90);expect(bearing(o,{x:0,z:3})).toBe(180);expect(bearing(o,{x:-3,z:0})).toBe(270);
  expect(bearing(o,o)).toBeNull();expect(bearing(o,{x:NaN,z:1})).toBeNull();
  expect(cardinal(0)).toBe('north');expect(cardinal(225)).toBe('south-west');expect(cardinal(359)).toBe('north');
 });
 it('places map points inside the box',()=>{
  expect(toMap({x:0,z:0})).toEqual({left:50,top:50});expect(toMap({x:-8,z:-7})).toEqual({left:8,top:8});expect(toMap({x:99,z:-99})).toEqual({left:92,top:8});
 });
});

it('sends Enter where each account left off, and a new player to the land',()=>{
 const m=new Map<string,string>([['lemuria:start:v1:a','{"destination":"village","at":"2026-12-21T05:16:04.237Z"}'],[campaignKey('b'),'{}']]);
 const storage={getItem:(k:string)=>m.get(k)??null};
 const plan=(s:string)=>{const p=enterPlan(storage,s);return[p.id,p.href,p.returning]};
 expect(plan('a')).toEqual(['village',DESTINATIONS.find(d=>d.id==='village')!.href,true]);
 expect(plan('b')).toEqual(['sanctuary',DESTINATIONS.find(d=>d.id==='sanctuary')!.href,true]);
 expect(plan('guest')).toEqual(['living-earth','/worlds/living-earth',false]);
 expect(enterPlan({getItem:k=>k==='lemuria:start:v1:m'?'{"destination":"black-mountain","at":"2026-12-21T05:16:04.237Z"}':null},'m').href).toBe('/portal/map');
 expect(enterPlan({getItem(){throw new Error('blocked')}},'x').returning).toBe(false);
});
