import {it,expect} from 'vitest';
import {stick,relative,lift} from '../src/worlds/sanctuary/explore';
it('rejects drift and invalid input and caps diagonal speed',()=>{
 expect(stick(.1,-.1)).toEqual(stick());
 expect(stick(Infinity,2)).toEqual(stick());
 const v=stick(1,1);
 expect(Math.hypot(v.x,v.z)).toBeCloseTo(1);
 expect(stick(.58,0).x).toBeCloseTo(.5);
});
it('maps forward and right through a quarter turn',()=>{
 expect(relative(0,-1,Math.PI/2).x).toBeCloseTo(-1);
 expect(relative(1,0,Math.PI/2).z).toBeCloseTo(-1);
});
it('lands from the same height across refresh rates and after stalls',()=>{
 for(const hz of [30,60,120]){
  const samples=Array.from({length:hz},(_,i)=>lift(i/hz));
  expect(Math.max(...samples)).toBeCloseTo(.45);
  expect(Math.min(...samples)).toBe(0);
  expect(samples[.6*hz]).toBe(0);
 }
 expect(lift(4)).toBe(0);
});

import {surfaceLock} from '../src/worlds/sanctuary/sanctuary-xr';
import {available,approvedSite,discover} from '../src/worlds/sanctuary/discovery';
it('requires three consecutive level poses with no jump or slow drift',()=>{
 const hit=(x:number)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,0,-1,1];
 const first=surfaceLock(null,hit(0),0);
 const next=surfaceLock(first,hit(.02),16);
 expect(next?.count).toBe(2);
 expect(surfaceLock(next,hit(.03),32)?.count).toBe(3);
 expect(surfaceLock(next,hit(.04),32)?.count).toBe(1);
 expect(surfaceLock(next,hit(.02),400)?.count).toBe(1);
 expect(surfaceLock(next,hit(NaN),32)).toBeNull();
 const wall=hit(0);wall[5]=0;
 expect(surfaceLock(next,wall,32)).toBeNull();
});
const event={latitude:0,longitude:0,radius:20,opens:0,closes:30000,approval:'synthetic'};
const fix={latitude:0,longitude:0,speed:null,accuracy:5};
it('ships remote-only and honors permission boundaries',()=>{
 expect(approvedSite).toBeNull();
 expect(available(null,1)).toBe(false);
 expect(available({...event,approval:' '},1)).toBe(false);
 expect(available({...event,radius:1000},1)).toBe(false);
 expect(available(event,30000)).toBe(false);
 expect(discover(event,fix,100,110)).toBe(true);
});
it('rejects uncertain, stale, future, moving and out-of-bounds readings',()=>{
 for(const patch of [{latitude:.00015},{longitude:3},{accuracy:25},{accuracy:0},{speed:10},{speed:NaN},{latitude:NaN}])
  expect(discover(event,{...fix,...patch},100,110)).toBe(false);
 expect(discover(event,fix,1,11000)).toBe(false);
 expect(discover(event,fix,120,110)).toBe(false);
});

import {aim,bend,controls,crouched,restoreVisit} from '../src/worlds/sanctuary/explore';
import {readFileSync} from 'node:fs';
it('limits pitch, honors comfort and preserves speed under diagonal crouching',()=>{
 const c=controls();
 aim(c,.5,10);
 expect(c.pitch).toBe(-.55);
 expect(c.yaw).toBe(-1);
 c.reduced=true;
 aim(c,-.5,-10);
 expect(c.pitch).toBe(.45);
 expect(c.yaw).toBeCloseTo(-.6);
 const v=crouched({x:1,z:1,run:true});
 expect(Math.hypot(v.x,v.z)).toBeCloseTo(.45);
 expect(v.run).toBe(false);
});
it('flexes at apex and landing and returns to the underlying animation',()=>{
 const c=controls();
 c.jump=0;
 expect(bend(c,300)).toBeCloseTo(.48);
 expect(bend(c,700)).toBeCloseTo(.38);
 expect(bend(c,805)).toBe(0);
 c.reduced=true;
 expect(bend(c,300)).toBe(0);
 c.crouch=true;
 expect(bend(c,900)).toBeCloseTo(.74);
});
it('restores only current walkable Sanctuary locations in the same world',()=>{
 const m=JSON.parse(readFileSync('../assets/export/worlds/lemurian-sanctuary/manifest.json','utf8'));
 const point={...m.spawn,world:m.id,yaw:1,place:'Orchard',time:20};
 const restore=(changes:object)=>restoreVisit(JSON.stringify({...point,...changes}),m,30);
 expect(restore({})).toMatchObject({...m.spawn,yaw:1,place:'Orchard'});
 for(const patch of [{time:50},{time:-4000000},{world:'elsewhere'},{x:Infinity},{z:9999},m.colliders[0]])expect(restore(patch)).toBeNull();
 expect(restoreVisit('bad',m,50)).toBeNull();
});
