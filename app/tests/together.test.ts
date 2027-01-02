// What the game offers a player who stands near something, and the words on the screen. The rules themselves: rooms/tests.
import {describe,expect,it} from 'vitest';
import {hint,offers,type Me} from '../src/multiplayer/shared/together';
import {SEATS,STONES} from '../src/multiplayer/shared/spots';
import {meadowSolids} from '../src/multiplayer/shared/solid';
import {liveSwim} from '../src/multiplayer/live/usePlace';
import {pushOut} from '../src/worlds/living-earth/movement';
import {DOORS,LAMPS,MEADOW,MEADOW_GATE} from '../src/multiplayer/shared/spots';
import {BARN,lineSpots,missionOf,MISSIONS,type Run} from '../src/multiplayer/shared/kinds/mission';
import {placeName,placeRoute} from '../src/multiplayer/live/places';
import {isRude,mild} from '../src/multiplayer/live/words';
const ana='a0000000-0000-4000-8000-000000000001',ben='a0000000-0000-4000-8000-000000000002';
const store=(o:Record<string,unknown>)=>({get:<T,>(id:string)=>(o[id] as T)??null,all:<T,>(kind:string)=>Object.entries(o).filter(([k])=>k.startsWith(kind+':')) as [string,T][]});
const at=(w:{x:number;z:number},place='earth'):Me=>({place,x:w.x,y:0,z:w.z,yaw:0,alias:ana});
const says=(o:Record<string,unknown>,me:Me)=>offers(store(o) as never,me,1e6).map(x=>x.label);
describe('offers',()=>{
 const stone=(hold:string[])=>({'stone:meadow':{at:STONES.meadow,hold,up:hold.length===2}});
 it('a stone has two ends, and only two',()=>{const near=at(STONES.meadow);expect(says(stone([]),near)).toContain('Take one end of the stone');expect(says(stone([ben]),near)).toContain('Take the other end of the stone');expect(says(stone([ben,'x']),near)).toEqual([]);expect(says(stone([ana,ben]),near)).toEqual(['Set the stone down'])});
 it('nothing is offered from far away or in another place',()=>{expect(says(stone([]),at({x:STONES.meadow.x+4,z:STONES.meadow.z}))).toEqual([]);expect(says(stone([]),at(STONES.meadow,'sanctuary'))).toEqual([])});
 it('a taken seat is not offered',()=>{const me=at(SEATS['bench-1']),n=says({},me).filter(x=>x==='Sit down').length;expect(says({'seat:bench-1':{who:ben,at:1}},me).filter(x=>x==='Sit down').length).toBe(n-1);expect(says({'seat:bench-1':{who:ana,at:1}},me)[0]).toBe('Stand up')});
});
describe('a mission tells everybody their own next step',()=>{
 const m=missionOf('barn')!,run=(o:Partial<Run>):Run=>({stage:-1,team:[],did:{},buckets:[],helped:[],began:0,ended:0,...o}),h=(who:string,job:string)=>({who,job,away:false,on:0}),name=(a:string)=>a===ben?'Ben':'You';
 it('joins, begins, lifts',()=>{const me=at(BARN);expect(says({'mission:barn':run({})},me)).toContain('Join: Barn raising');expect(says({'mission:barn':run({team:[h(ana,'lift')]})},me)).toEqual([]);expect(says({'mission:barn':run({team:[h(ana,'lift'),h(ben,'peg')]})},me)).toContain('Begin: Barn raising')});
 it('thanks by name whoever helped, never “you, you”',()=>{const done=run({stage:m.stages.length,helped:[ana,ben],ended:1});expect(hint(m,done,at(BARN),1e6,name)).toBe(m.thanks+' You did it with Ben.')});
});
describe('places and words',()=>{
 it('the Seven Worlds can be shared, Future Earth is left out',()=>{expect(placeRoute('world:living-gardens')).toBe('/worlds?world=living-gardens');expect(placeName('world:living-gardens')).toBe('Living Gardens');expect(placeRoute('world:future-earth')).toBeNull();expect(placeRoute('world:../x')).toBeNull()});
 it('covers rude words and leaves good ones alone',()=>{expect(mild('you idiot, what the fuck')).toBe('you idiot, what the ••••');expect(isRude('Sh1t')).toBe(true);for(const w of['cockatoo','Dickens','Scunthorpe','class','shell','grape','night','assemble','hello','raccoon','therapist'])expect(isRude(w),w).toBe(false)});
});
describe('solid things in the meadow',()=>{
 const all=(o:Record<string,unknown>,me=ana)=>meadowSolids(store(o) as never,me,1e6),stuck=(q:{x:number;z:number},o:Record<string,unknown>,me=ana)=>{const p=pushOut(q.x,q.z,all(o,me));return Math.hypot(p.x-q.x,p.z-q.z)};
 const done={'mission:barn':{stage:missionOf('barn')!.stages.length},'door:garden':{open:false}},gate=DOORS.garden;
 it('nobody walks through a stone, a bench, a lamp, a shut gate or a post of the barn',()=>{const stone={'stone:meadow':{at:STONES.meadow,hold:[],up:false}};for(const[q,o]of[[STONES.meadow,stone],[LAMPS.gate,{}],[SEATS['bench-1'],{}],[SEATS['log-2'],{}],[gate,done],[{x:BARN.x+4,z:BARN.z+2.2},done]] as const)expect(stuck(q,o),JSON.stringify(q)).toBeGreaterThan(.1)});
 it('an open gate lets people through, a seat holds its own guest, a carried stone is in nobody’s way',()=>{for(let z=-2;z<=2;z+=.25)expect(stuck({x:gate.x,z:gate.z+z},{'door:garden':{open:true}})).toBe(0);expect(stuck(SEATS['bench-1'],{'seat:bench-1':{who:ana,at:1}})).toBe(0);expect(stuck(SEATS['bench-1'],{'seat:bench-1':{who:ben,at:1}})).toBeGreaterThan(.2);expect(stuck(STONES.meadow,{'stone:meadow':{at:STONES.meadow,hold:[ana,ben],up:true}})).toBe(0)});
 it('every place where somebody has to stand is free, before, during and after',()=>{expect(stuck(MEADOW_GATE,done)).toBe(0);for(const m of MISSIONS)for(const[i,stage]of m.stages.entries())for(const p of stage.parts)for(const q of p.how==='pass'?[2,5,8].flatMap(n=>lineSpots(m,n)):p.spots)expect(stuck(q,{[`mission:${m.id}`]:{stage:i}}),m.id+' '+i+' '+JSON.stringify(q)).toBe(0);expect(MEADOW.r).toBeGreaterThan(0)});
});
it('out of depth on the open land is seen as swimming; wading, jumping and a house over the water are not',()=>{expect(liveSwim(false,1.6,1.24)).toEqual({ride:'swim'});expect(liveSwim(false,.8,1.24)).toEqual({});expect(liveSwim(true,3,1.24)).toEqual({})});
