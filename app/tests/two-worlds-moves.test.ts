// The Celestial Kingdom and The Lost Star Calendar: the shared movement beside the walk they were made with (docs/MOVEMENT.md).
import * as T from 'three';
import {describe,expect,it,vi} from 'vitest';
import {boneName} from '../src/avatar-pack/rocketbox-names';
import {Body as Sky,still} from '../src/worlds/celestial/body';
import {newLand,SPAWN,ground} from '../src/worlds/celestial/plan';
import {traveller,type Grounded} from '../src/worlds/celestial/traveller';
import {Body,type Solid} from '../src/worlds/star-calendar/body';
const DT=1/60,N={sit:0,breath:0,bow:0,crouch:0,manner:null,ground:()=>0} satisfies Grounded;
/** A floor at 0 without walls, in place of the city's collision model. */
const flat={raycastFirst:(r:T.Ray)=>r.direction.y<0&&r.origin.y>=0?{distance:r.origin.y,point:new T.Vector3(r.origin.x,0,r.origin.z),face:{normal:new T.Vector3(0,1,0)}}:null,shapecast:()=>false} as unknown as Solid;
describe('The Lost Star Calendar',()=>{
 const walk=(run:boolean,full:boolean,o:{crouch?:boolean;made?:boolean},secs=2)=>{const b=new Body(flat,[]);b.place(new T.Vector3(100,0,100),0);for(let i=0;i<secs*60;i++)b.step(DT,new T.Vector3(0,0,1),run,false,full,o);return b.speed};
 it('walks, runs, sprints and crouches as everywhere, and as it was made for whoever chooses that',()=>{
  expect(walk(false,false,{})).toBeCloseTo(1.6,1);expect(walk(false,true,{})).toBeCloseTo(3.6,1);expect(walk(true,false,{},3)).toBeCloseTo(7,0);expect(walk(false,false,{crouch:true})).toBeLessThan(1);
  expect(walk(false,false,{made:true})).toBeCloseTo(2.1,1);expect(walk(true,false,{made:true})).toBeCloseTo(5.4,1);expect(walk(false,true,{made:true})).toBeCloseTo(5.4,1)});
 it('tells the figure where it is, when it leaves the ground and when it lands',()=>{
  const b=new Body(flat,[]),no=new T.Vector3();b.place(new T.Vector3(100,0,100),1);for(let i=0;i<30;i++)b.step(DT,no,false,false);b.mover.events=[];b.step(DT,no,false,true);expect(b.mover.events).toContain('jump');expect(b.mover.mode).toBe('air');
  let top=0;for(let i=0;i<120;i++){b.step(DT,no,false,false);top=Math.max(top,b.at.y)}expect(top).toBeGreaterThan(.4);expect(b.mover.events.filter(e=>e==='land')).toHaveLength(1);expect(b.mover.hit).toBeGreaterThan(1);expect(b.mover.y).toBeCloseTo(0,2);expect(b.floor(100,100,.5)).toBeCloseTo(0);
  const x=b.at.x;b.carry(.3,0);expect(b.at.x-x).toBeCloseTo(.3);expect(b.at.y).toBeCloseTo(0,2)});
 it('knows the 52 bones of its people by the names of the kit',()=>{const part=['Pelvis','Spine','Spine1','Spine2','Neck','Head',...['L','R'].flatMap(s=>['Thigh','Calf','Foot','Toe0','Clavicle','UpperArm','Forearm','Hand',...[0,1,2,3,4].flatMap(f=>['','1','2'].map(k=>'Finger'+f+k))].map(n=>s+' '+n))];
  const all=part.map(n=>boneName('Bip01 '+n));expect(new Set(all).size).toBe(52);expect(all).not.toContain(undefined);expect(part.map(n=>boneName('Bip01_'+n.replace(/ /g,'_')))).toEqual(all);expect(boneName('Bip01 LEye')).toBeUndefined();expect(boneName('Hand')).toBeUndefined()});
});
describe('The Celestial Kingdom',()=>{
 const l=newLand(),go=(o:object,secs=1.2)=>{const b=new Sky({...SPAWN,yaw:0});for(let i=0;i<secs*60;i++)b.step(DT,{...still(),z:-1,...o},l);return b};
 it('walks as everywhere, lower when crouching, and as it was made for whoever chooses that',()=>{
  expect(go({}).speed).toBeCloseTo(1.6,1);expect(go({crouch:true}).speed).toBeLessThan(1);expect(go({made:true}).speed).toBeCloseTo(4.4,1);expect(go({made:true,run:true},.9).speed).toBeCloseTo(8.4,0)});
 it('keeps its leap and its wings in both',()=>{for(const made of[false,true]){const b=new Sky(SPAWN);expect(b.step(DT,{...still(),made,jump:true},l)).toContain('jump');expect(b.step(DT,{...still(),made,jump:true},l)).toContain('open');expect(b.mode).toBe('glide')}
  const low=new Sky(SPAWN);expect(low.step(DT,{...still(),crouch:true,jump:true},l)).toEqual([]);expect(low.mode).toBe('ground')});
 const parts=()=>{const m=new Map<string,T.Object3D>(),put=(n:string,x:number,y:number,z:number,w:number,h:number,d:number,down=0)=>{const g=new T.Group();g.name=n;g.position.set(x,y,z);const q=new T.Mesh(new T.CylinderGeometry(w,d,h,10,12),new T.MeshBasicMaterial({name:'robe'}));q.position.y=-down;g.add(q);m.set(n,g)};
  put('body',0,.98,0,.2,1.42,.44,.17);put('head',0,1.5,0,.2,.3,.2);put('cape',0,1.42,-.12,.1,1.2,.3,.6);for(const[n,x]of[['L',-1],['R',1]]as const){put('arm'+n,x*.23,1.4,0,.05,.55,.05,.27);put('leg'+n,x*.1,.8,0,.06,.8,.06,.4)}return m};
 const points=(o:T.Object3D)=>{const out:number[]=[],v=new T.Vector3();o.updateMatrixWorld(true);o.traverseVisible(q=>{const g=(q as T.Mesh).geometry?.getAttribute('position');if(g)for(let i=0;i<g.count;i++)out.push(...v.fromBufferAttribute(g,i).applyMatrix4(q.matrixWorld).toArray())});return out};
 const at=(z:number,speed:number)=>({x:0,y:0,z,yaw:0,speed,act:speed>.1?'walk' as const:'idle' as const});
 it('gives the traveller back exactly as drawn when the first walk is chosen again',()=>{/* each figure begins its sway at a moment of chance: here both at the same one */const same=vi.spyOn(Math,'random').mockReturnValue(.5),a=traveller(parts()),b=traveller(parts());same.mockRestore();for(let i=0;i<60;i++){a.go(at(i/60*1.6,1.6),DT,N);b.go(at(i/60*1.6,1.6),DT,null)}for(let i=0;i<240;i++){a.go(at(1.6,0),DT,null);b.go(at(1.6,0),DT,null)}
  const size=(o:T.Object3D)=>new T.Box3().setFromObject(o,true).getSize(new T.Vector3());expect(size(a.o).distanceTo(size(b.o))).toBeLessThan(.06);expect(points(a.o)).toHaveLength(points(b.o).length)});
 it('sits on the ground and not in it, and stands up as tall as before',()=>{const a=traveller(parts());for(let i=0;i<30;i++)a.go(at(0,0),DT,N);const top=(o:T.Object3D)=>new T.Box3().setFromArray(points(o)),tall=top(a.o).max.y;for(let i=0;i<120;i++)a.go(at(0,0),DT,{...N,sit:1});const b=top(a.o);expect(b.max.y).toBeLessThan(tall-.35);expect(b.min.y).toBeGreaterThan(-.03);for(let i=0;i<120;i++)a.go(at(0,0),DT,N);expect(top(a.o).max.y).toBeCloseTo(tall,1)});
 it('sets a foot down and leaves it there',()=>{const a=traveller(parts());let slid=0,was:number[][]|null=null,steps=0,stood=0;const from=a.step;for(let i=0;i<300;i++){const z=i/60*1.6;a.go(at(z,1.6),DT,N);a.o.updateMatrixWorld(true);if(i<120)continue;const legs=[points(a.P.legR),points(a.P.legL)];if(was)for(const k of[0,1]){/* what touches the floor in both pictures */let least=9;for(let j=0;j<legs[k].length;j+=3)if(legs[k][j+1]<.012&&was[k][j+1]<.012)least=Math.min(least,Math.abs(legs[k][j+2]-was[k][j+2]));if(least<9){slid+=least;stood++}}was=legs}steps=a.step-from;expect(stood).toBeGreaterThan(100);expect(steps).toBeGreaterThan(8);expect(slid/stood).toBeLessThan(.005)});
 it('has floor under the feet where it stands',()=>{expect(ground(l,SPAWN.x,SPAWN.y+.1,SPAWN.z)).not.toBeNull()});
});
