// What other travellers' bodies show: the move, the way of getting about, how much of each is drawn, and where.
import {describe,expect,it} from 'vitest';
import {Actor,BUDGET,Pacer,beside,share,wanted,type Level} from '../src/multiplayer/live/actor';
import {moveNumber} from '../src/multiplayer/shared/moves';
import {liveRide,poseOf} from '../src/multiplayer/live/usePlace';
import {readDeed} from '../src/multiplayer/live/dream-company';
import {createMover} from '../src/movement/index.mjs';
import {placeRoute} from '../src/multiplayer/live/places';
import {splitPlace} from '../src/multiplayer/live/protocol';
describe('moves of others',()=>{
 const m=(name:string,since:number,ride:'feet'|'swim'|'horse'|'seat'='feet')=>({move:moveNumber(name),since,ride});
 it('a recorded move starts where the other one is in it, and walking ends it',()=>{expect(wanted('idle',m('dance2',1000),0,4000)).toMatchObject({name:'dance2',at:3});expect(wanted('idle',m('dance2',1000),1.4,4000)).toBeNull()});
 it('an unknown number is a normal stand',()=>expect(wanted('idle',{move:9999,since:0,ride:'feet'},0,10)).toBeNull());
 it('the older words still show, and a seat is not the ground',()=>{expect(wanted('sit',undefined,0,0)?.name).toBe('sit-ground-idle');expect(wanted('sit',{move:0,since:0,ride:'seat'},0,0)?.name).toBe('sit')});
 it('riders sit astride at any speed, swimmers swim',()=>{expect(wanted('sit',m('wave',0,'horse'),9,0)?.name).toBe('mount-idle');expect(wanted('wave',m('wave',0,'swim'),0,0)).toBeNull()});
});
describe('a move that is shown',()=>{
 const kit=(seconds:number,loop=false)=>{const log:string[]=[];return{log,kit:{scale:1,body:{upper:null},moves:{has:()=>true,get:()=>({seconds,loop}),need:async()=>{}},play:(n:string,h:{hold?:boolean})=>{log.push(n+(h.hold?' held':''));return true},stop:()=>{log.push('stop')}}}};
 it('a small shift towards a partner does not break it off, and it ends once',()=>{const{log,kit:k}=kit(2),a=new Actor({x:0,y:0,z:0,yaw:0,speed:0}),n={move:moveNumber('wave'),since:0,ride:'feet'} as never;for(let t=0;t<4000;t+=100)a.step(k as never,{x:Math.min(.3,t/2000),y:0,z:0,yaw:0,speed:0},'idle',n,t,.1);expect(log).toEqual(['wave held','stop'])});
 it('sitting down stays until it is given up',()=>{const{log,kit:k}=kit(2,true),a=new Actor({x:0,y:0,z:0,yaw:0,speed:0}),n={move:moveNumber('sit-ground-idle'),since:0,ride:'feet'} as never;for(let t=0;t<9000;t+=100)a.step(k as never,{x:0,y:0,z:0,yaw:0,speed:0},'idle',n,t,.1);expect(log).toEqual(['sit-ground-idle held'])});
});
describe('where a body is drawn',()=>{
 it('never inside this player, and without a jump on the line',()=>{const me={x:5,z:5};for(let i=0;i<40;i++){const p={x:5+Math.sin(i)*.3,z:5+Math.cos(i)*.3},q=beside(me,p,'ab12cd34');expect(Math.hypot(q.x-5,q.z-5)).toBeCloseTo(.62,5)}const far=beside(me,{x:5.7,z:5},'ab12');expect(far).toEqual({x:5.7,z:5});expect(beside(me,{x:5.619,z:5},'ab12').x).toBeCloseTo(5.62,3);expect(Math.hypot(beside(me,me,'ab12cd34').x-5,beside(me,me,'ab12cd34').z-5)).toBeCloseTo(.62,5)});
});
describe('how much is drawn',()=>{
 const people=Array.from({length:30},(_,i)=>({id:'p'+i,d:2+i*.5}));
 it('the nearest whole, within the budget of each step',()=>{for(const[step,[near,mid]]of BUDGET.entries()){const l=[...share(people,step,new Map()).values()];expect(l.filter(x=>x==='near').length).toBeLessThanOrEqual(near);expect(l.filter(x=>x==='near'||x==='mid').length).toBeLessThanOrEqual(near+mid);expect(l.length).toBe(30)}expect(share(people,0,new Map()).get('p0')).toBe('near');expect(share([{id:'a',d:400}],0,new Map()).get('a')).toBe('none')});
 it('nobody flickers on the line between two',()=>{let was:Map<string,Level>=new Map(),changes=0;for(let i=0;i<60;i++){const now=share([{id:'a',d:11+(i%2?.3:-.3)}],0,was);if(i&&now.get('a')!==was.get('a'))changes++;was=now}expect(changes).toBeLessThanOrEqual(1)});
 it('steps down when a crowd makes pictures slow, not when the computer alone is slow, and up again',()=>{const p=new Pacer();for(let i=0;i<200;i++)p.tick(.15,1);for(let i=0;i<60;i++)p.tick(.155,24);expect(p.step).toBe(0);for(let i=0;i<60;i++)p.tick(.24,24);expect(p.step).toBe(3);for(let i=0;i<400;i++)p.tick(.1,24);expect(p.step).toBe(0)});
});
describe('what a world tells',()=>{
 const did=()=>({id:0,move:0,since:0});
 it('walking, air, water, climbing and riding come from the mover itself',()=>{const m=createMover(1,2,3,.5);expect(poseOf('sanctuary',m,9000,{number:moveNumber},did())).toMatchObject({place:'sanctuary',x:1,act:'idle'});m.speed=1.4;expect(poseOf('sanctuary',m,0,{number:moveNumber},did()).act).toBe('walk');m.mode='air';expect(poseOf('sanctuary',m,0,{number:moveNumber},did()).act).toBe('air');m.mode='swim';expect(poseOf('sanctuary',m,0,{number:moveNumber},did()).ride).toBe('swim');m.mode='held';m.pose={move:'climb-wall',time:2};expect(poseOf('sanctuary',m,9000,{number:moveNumber},did())).toMatchObject({ride:'climb',move:moveNumber('climb-wall'),since:7000});expect(poseOf('sanctuary',m,0,{number:moveNumber,mount:'horse',ground:()=>1.5},did())).toMatchObject({ride:'horse',y:1.5,act:'sit'});expect(poseOf('sanctuary',m,0,{number:moveNumber,mount:'eagle',wing:()=>4},did())).toMatchObject({ride:'wings',move:4})});
 it('a move keeps the moment it began, until the next one',()=>{const m=createMover(),d=did(),drive=(act:string|null,actId:number,how?:object)=>({base:'idle',act,actId,speed:0,how}) as never;const a=poseOf('s',m,5000,{number:moveNumber,drive:drive('dance2',1)},d),b=poseOf('s',m,8000,{number:moveNumber,drive:drive('dance2',1)},d);expect(a.since).toBe(5000);expect(b.since).toBe(5000);expect(poseOf('s',m,9000,{number:moveNumber,drive:drive('wave',2)},d)).toMatchObject({move:moveNumber('wave'),since:9000});expect(poseOf('s',m,9100,{number:moveNumber,drive:drive('act-carry-box',3,{upper:true})},d)).toMatchObject({carry:true});expect(poseOf('s',m,9200,{number:moveNumber,drive:drive('sit',4)},d)).toMatchObject({ride:'seat',act:'sit'})});
 it('a rider on the open land, and nobody who is getting off',()=>{const g={height:()=>7};expect(liveRide({x:1,z:2,yaw:0,v:4,leaving:false},g)).toMatchObject({y:7,ride:'horse'});expect(liveRide({x:1,z:2,yaw:0,v:4,leaving:true},g)).toEqual({})});
 it('the dream’s deeds travel in its place, and nonsense is only a realm',()=>{expect(splitPlace('infinite-dream:mushroom:m4:3:1')).toEqual({place:'infinite-dream',run:'mushroom:m4:3:1'});expect(readDeed('mushroom:m4:3:1')).toEqual({realm:'mushroom',mission:'M4',n:3,k:'1'});expect(readDeed('hub:zzz:9')).toEqual({realm:'hub'});expect(readDeed(undefined).realm).toBe('hub')});
 it('every shared place has a page',()=>{for(const p of['earth','sanctuary','skysea','lyra','infinite-dream','house:masterwork-sky-temple'])expect(placeRoute(p)).toBeTruthy();expect(placeRoute('menu')).toBeNull()});
});
