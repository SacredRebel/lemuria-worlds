import {describe,expect,it} from 'vitest';
import {BoxGeometry,ConeGeometry,CylinderGeometry,Group,Matrix4,Mesh,MeshStandardMaterial,type BufferGeometry} from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {inView,MEADOW,meadowShape,SQUARE} from '../src/worlds/living-earth/nature/meadow';
import {lawnAt,lawnOf,pieces,replant,settle} from '../src/worlds/living-earth/nature/replant';
import {FEET,lift,press,pressed} from '../src/worlds/living-earth/nature/feet';
import {isTree,topOf} from '../src/worlds/living-earth/nature/species';

const mesh=(name:string,...l:BufferGeometry[])=>new Mesh(mergeGeometries(l.map(g=>g.index?g.toNonIndexed():g))!,Object.assign(new MeshStandardMaterial(),{name}));
const at=(g:BufferGeometry,x:number,y:number,z:number)=>g.translate(x,y,z);
/** Two cone trees on trunks, a small bush, a post of a pergola and a green floor with a path over it. */
const model=()=>{const g=new Group();g.add(mesh('wood',at(new CylinderGeometry(.15,.15,3,8),0,1.5,0),at(new CylinderGeometry(.15,.15,3,8),12,1.5,0),at(new BoxGeometry(.17,3.1,.17),-8,1.55,0)),
 mesh('leaf',at(new ConeGeometry(1.8,3,12),0,3.4,0),at(new ConeGeometry(1.8,3,12),12,3.4,0)),mesh('sage',at(new ConeGeometry(1.2,2.6,12),0,4.9,0),at(new ConeGeometry(.28,.5,12),4,.25,4)),
 mesh('grass',at(new BoxGeometry(40,.1,40),0,-.05,0)),mesh('path',at(new BoxGeometry(4,.04,40),7,.02,0)));return g};

describe('simple trees of a gallery model become the land\'s own',()=>{
 it('finds each separate solid of a merged mesh',()=>{const m=model().children[1] as Mesh,p=pieces(m,new Matrix4());expect(p).toHaveLength(2);expect(p.map(q=>Math.round(q.x)).sort((a,b)=>a-b)).toEqual([0,12]);expect(p[0].h).toBeCloseTo(3,3)});
 it('keeps place and height, and leaves posts alone',()=>{
  const g=model(),plants=replant(g,new Matrix4().makeTranslation(100,5,-50),7),trees=plants.filter(p=>isTree(p.kind)).sort((a,b)=>a.x-b.x),low=plants.filter(p=>!isTree(p.kind));
  expect(trees).toHaveLength(2);expect(trees[0].x).toBeCloseTo(100,2);expect(trees[1].x).toBeCloseTo(112,2);expect(trees[0].y).toBeCloseTo(5,2);
  // The first has a second crown on top: 6.2 m against 4.9 m.
  expect(trees[0].size*topOf(trees[0].kind)).toBeCloseTo(6.2*1.08,1);expect(trees[1].size*topOf(trees[1].kind)).toBeCloseTo(4.9*1.08,1);
  expect(low).toHaveLength(1);expect([low[0].x,low[0].z]).toEqual([expect.closeTo(104,1),expect.closeTo(-46,1)]);
  const wood=g.children[0] as Mesh,left=pieces(wood,new Matrix4());expect(left).toHaveLength(1);expect(left[0].x).toBeCloseTo(-8,2);expect(g.children[1].visible).toBe(false)});
 it('gives the same plants every time',()=>{const m=new Matrix4();expect(replant(model(),m,3)).toEqual(replant(model(),m,3))});
 it('lets the meadow grow on green floor and nowhere else',()=>{
  const g=model();replant(g,new Matrix4(),1);settle('t',{plants:[],lawn:lawnOf(g,{x:0,y:2,z:0},16),x:0,z:0});
  expect(lawnAt(-3,3)).toBeCloseTo(2,3);expect(lawnAt(7,0)).toBeNull();expect(lawnAt(-8,0)).toBeNull();expect(lawnAt(60,0)).toBeUndefined();settle('t',null);expect(lawnAt(-3,3)).toBeUndefined()});
});

describe('meadow',()=>{
 it('has grasses of clearly different heights, each drawn cheaply for phones',()=>{
  const top=(k:typeof MEADOW[number],fine:boolean)=>{const g=meadowShape(k,fine);g.computeBoundingBox();return g.boundingBox!.max.y},tris=(k:typeof MEADOW[number],fine:boolean)=>meadowShape(k,fine).getAttribute('position').count/3;
  expect(top('carpet',true)).toBeLessThan(.3);expect(top('bunch',true)).toBeGreaterThan(.38);expect(top('oat',true)).toBeGreaterThan(.7);
  for(const k of MEADOW){expect(tris(k,false)).toBeLessThanOrEqual(130);expect(tris(k,true)).toBeLessThanOrEqual(260);for(const a of Object.values(meadowShape(k,true).attributes))expect([...a.array].every(Number.isFinite)).toBe(true)}});
 it('draws only squares the eye can see, nearest first',()=>{
  const eye={x:3,z:3,dx:1,dz:0,half:.7},seen=inView(eye,40),all=inView({...eye,half:3.2},40);expect(seen.length).toBeLessThan(all.length*.55);expect(seen.length).toBeGreaterThan(8);
  const far=(q:[number,number])=>Math.hypot((q[0]+.5)*SQUARE-3,(q[1]+.5)*SQUARE-3);expect(far(seen[0])).toBeLessThan(6);for(const a of[-.6,0,.6])for(const d of[2,12,30]){const i=Math.floor((3+Math.cos(a)*d)/SQUARE),k=Math.floor((3+Math.sin(a)*d)/SQUARE);expect(seen.some(q=>q[0]===i&&q[1]===k)).toBe(true)}});
 it('is pressed aside by whoever stands in it',()=>{press(2,5,1,6);expect(pressed.value[2].toArray()).toEqual([5,1,6,.42]);lift(2);expect(pressed.value[2].w).toBe(0);expect(()=>press(FEET,0,0,0)).not.toThrow()});
});
