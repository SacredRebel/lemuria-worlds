// copied from playground-app@9a7327357931809df0ffb69cf6d7a99b49fd842f tests/xr-comfort.test.ts (import paths only)
import {describe,it,expect} from 'vitest';
import {DEFAULT_COMFORT,comfortPresets,controllerIntent,easeVignette,readComfort,seatedOffset,smoothTurn,snapTurn,stickPair,turnAroundHead,validComfort,vignetteTarget,writeComfort,SEATED_LIFT,type PadInput} from '../src/shared/spatial/xr-comfort';

// Applies inverse(originOffset) to a point, which is how WebXR re-expresses poses in an offset space.
function inverseApply(o:NonNullable<ReturnType<typeof turnAroundHead>>,p:{x:number;z:number}){
 const t=2*Math.atan2(o.orientation.y,o.orientation.w),c=Math.cos(-t),s=Math.sin(-t);const x=p.x-o.position.x,z=p.z-o.position.z;
 return{x:x*c+z*s,z:-x*s+z*c};
}
const pad=(handedness:PadInput['handedness'],x=0,y=0,press=false):PadInput=>({handedness,axes:[0,0,x,y],buttons:[{pressed:false},{pressed:false},{pressed:false},{pressed:press}]});

describe('headset comfort',()=>{
 it('snap turn fires once per flick and re-arms only after release',()=>{
  let s={armed:true};let r=snapTurn(.9,s,30);expect(r.turn).toBe(30);s=r.state;
  r=snapTurn(.95,s,30);expect(r.turn).toBe(0);s=r.state;
  r=snapTurn(.5,s,30);expect(r.turn).toBe(0);expect(r.state.armed).toBe(false);s=r.state;
  r=snapTurn(.1,s,30);expect(r.state.armed).toBe(true);s=r.state;
  expect(snapTurn(-.8,s,45).turn).toBe(-45);
  expect(snapTurn(NaN,s,45).turn).toBe(0);
 });
 it('turns the view right around the head without moving the head',()=>{
  const head={x:2.5,z:-1.25};const o=turnAroundHead(head,90)!;
  const h=inverseApply(o,head);expect(h.x).toBeCloseTo(head.x,6);expect(h.z).toBeCloseTo(head.z,6);
  // after a right turn, the user's physical forward (-z) points at what was on their right in the world (+x)
  const ahead=inverseApply(o,{x:head.x,z:head.z-1});expect(ahead.x).toBeCloseTo(head.x+1,6);expect(ahead.z).toBeCloseTo(head.z,6);
  expect(turnAroundHead({x:NaN,z:0},30)).toBeNull();
 });
 it('seated mode lifts the eye point by a fixed amount',()=>{expect(seatedOffset(false)).toBeNull();expect(seatedOffset(true)!.position.y).toBe(-SEATED_LIFT)});
 it('smooth turn has a dead zone and is frame-rate independent',()=>{expect(smoothTurn(.1,.016)).toBe(0);const a=smoothTurn(1,.01)*2,b=smoothTurn(1,.02);expect(a).toBeCloseTo(b,6);expect(smoothTurn(1,1)).toBeCloseTo(3,6)});
 it('vignette responds only to artificial motion and eases',()=>{expect(vignetteTarget(false,1,90)).toBe(0);expect(vignetteTarget(true,0,0)).toBe(0);expect(vignetteTarget(true,.8,0)).toBeCloseTo(.85);const up=easeVignette(0,.85,.016);expect(up).toBeGreaterThan(0);expect(up).toBeLessThan(.85);expect(easeVignette(.5,0,.016)).toBeGreaterThan(easeVignette(0,.5,.016)*0)});
 it('persists only valid settings',()=>{const store=new Map<string,string>();const s={getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>{store.set(k,v)}};expect(readComfort(s)).toEqual(DEFAULT_COMFORT);expect(writeComfort(s,comfortPresets.gentle)).toBe(true);expect(readComfort(s)).toEqual(comfortPresets.gentle);store.set('lemuria.xr-comfort.v1','{"turn":"spin"}');expect(readComfort(s)).toEqual(DEFAULT_COMFORT);store.set('lemuria.xr-comfort.v1','not json');expect(readComfort(s)).toEqual(DEFAULT_COMFORT);expect(validComfort({...DEFAULT_COMFORT,snapDegrees:20})).toBe(false);expect(readComfort(null)).toEqual(DEFAULT_COMFORT)});
 it('maps controllers: left moves, right turns, right stick press recentres once',()=>{
  expect(stickPair([.1,.2])).toEqual([.1,.2]);expect(stickPair([0,0,.3,.4])).toEqual([.3,.4]);expect(stickPair([NaN,0,0,0])).toEqual([0,0]);
  let r=controllerIntent([pad('left',.5,-1),pad('right',.9,0,true)],true,{recenter:false});expect(r.move).toEqual([.5,-1]);expect(r.turnX).toBe(.9);expect(r.recenter).toBe(true);
  r=controllerIntent([pad('left'),pad('right',0,0,true)],true,r.state);expect(r.recenter).toBe(false);
  r=controllerIntent([pad('right',.7,.2)],true,{recenter:false});expect(r.move).toEqual([.7,.2]);expect(r.turnX).toBe(0);
  r=controllerIntent([pad('right',.7,.2)],false,{recenter:false});expect(r.move).toEqual([0,0]);expect(r.turnX).toBe(.7);
  r=controllerIntent([pad('none',.6,0)],false,{recenter:false});expect(r.turnX).toBe(.6);
 });
});

import {composeYaw,fromYawRigid,toYawRigid,IDENTITY_YAW} from '../src/shared/spatial/xr-comfort';
describe('flat reference offsets',()=>{
 it('two chained turns equal one composed offset, so the space chain never grows',()=>{
  const h1={x:1,z:2},o1=turnAroundHead(h1,30)!;
  // second turn pivots around a head position expressed in the first offset space
  const h2={x:-.5,z:.75},o2=turnAroundHead(h2,45)!;
  const total=fromYawRigid(composeYaw(composeYaw(IDENTITY_YAW,toYawRigid(o1)),toYawRigid(o2)));
  const p={x:3,z:-4};const chained=inverseApply(o2,inverseApply(o1,p));const flat=inverseApply(total,p);
  expect(flat.x).toBeCloseTo(chained.x,9);expect(flat.z).toBeCloseTo(chained.z,9);
  expect(toYawRigid(fromYawRigid({x:1,z:2,yaw:.5})).yaw).toBeCloseTo(.5,9);
 });
});
