// The start every world has (docs/NEW-WORLD.md). The one thing that may never fail: whoever opens a world, made long ago or a minute
// ago, with people in it or empty, walks, runs, sprints, jumps, lands, climbs and swims there as everywhere, in any figure.
import {cpSync,existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Bone,BoxGeometry,Group,Mesh,Object3D} from 'three';
import {describe,expect,it,vi} from 'vitest';
import {createMover,SET,stepMover,TABLE,type Push} from '../src/movement/index.mjs';
// @ts-expect-error the kit's own files have no types of their own
import {FIRST,LATER} from '../src/movement/real.mjs';
// @ts-expect-error a build script
import {bundle} from '../scripts/movement/build-moves.mjs';
// @ts-expect-error a plain script
import {newWorld} from '../scripts/new-world.mjs';
import {joinWorld,namesOf,NEEDED,ownNameWrong,PARTS,recordOf,wrongWith,type Hands,type Line,type Walk} from '../src/world-kit/index.mjs';
import {CRATE,floor,HILL,land,POND,STAIR,TERRACE,WALL,world as start} from '../src/worlds/start/land';
import {runsOn} from './world-kit-plugs';

const real='../assets/source/moves-2026-12-28/real/',buf=(b:Buffer)=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length) as ArrayBuffer,many=(l:string[])=>()=>buf(bundle(l.map(n=>[n,readFileSync(real+n+'.move')])));
const served:Record<string,()=>ArrayBuffer>={'core-m.moves':many(FIRST),'core-f.moves':many(FIRST),'recorded.moves':many(LATER),'real/real.json':()=>buf(readFileSync(real+'real.json'))},get=async(u:string)=>{const f=served[u.replace('/kit/','')];if(!f)throw Error('not served: '+u);return f()},person={base:'/kit/',get};
const list=(JSON.parse(readFileSync('../assets/world-registry.v1.json','utf8')) as {worlds:(Line&{door:string})[]}).worlds,dt=1/60,flat=()=>0;

/** A grown person's bones; tall stretches the legs, say gives the bones another language. */
function body(say=(n:string)=>n,tall=1,leg=1){const at:[string,string|null,number,number,number][]=[['Hips',null,0,.95*leg,0],['Spine','Hips',0,.1,0],['Spine1','Spine',0,.12,0],['Spine2','Spine1',0,.13,0],['Neck','Spine2',0,.17,0],['Head','Neck',0,.1,.02]];
 for(const[s,k]of[['Left',1],['Right',-1]] as const)at.push([s+'Shoulder','Spine2',.06*k,.12,0],[s+'Arm',s+'Shoulder',.12*k,0,0],[s+'ForeArm',s+'Arm',.27*k,0,0],[s+'Hand',s+'ForeArm',.25*k,0,0],[s+'UpLeg','Hips',.09*k,-.03,0],[s+'Leg',s+'UpLeg',0,-.42*leg,0],[s+'Foot',s+'Leg',0,-.42*leg,-.02],[s+'ToeBase',s+'Foot',0,-.06,.13]);
 const g=new Group(),all=new Map<string,Bone>();for(const[n,p,x,y,z]of at){const b=new Bone();b.name=say(n);b.position.set(x*tall,y*tall,z*tall);(p?all.get(p)!:g).add(b);all.set(n,b)}g.updateMatrixWorld(true);return g}
const unreal=(n:string)=>{const s=n.startsWith('Left')?'_l':'_r',k=n.replace(/^(Left|Right)/,''),w:Record<string,string>={Hips:'pelvis',Spine:'spine_01',Spine1:'spine_02',Spine2:'spine_03',Neck:'neck_01',Head:'head',Shoulder:'clavicle',Arm:'upperarm',ForeArm:'lowerarm',Hand:'hand',UpLeg:'thigh',Leg:'calf',Foot:'foot',ToeBase:'ball'};return w[k]+(k===n?'':s)};
const go=(w:Walk,h:Partial<Hands>,s:number,each?:()=>void)=>{for(let i=0;i<Math.round(s/dt);i++){w.step({x:0,z:0,...h,jump:h.jump&&!i,action:h.action&&!i},dt);each?.()}return w.mover};

describe('the record of every world',()=>{
 it.each(list.map(w=>[w.id,w] as const))('%s says how one walks there, and nothing that is the same everywhere',(_,w)=>{expect(wrongWith(w)).toEqual([])});
 it.each(list.filter(w=>w.moves_by?.startsWith('app/')).map(w=>[w.id,w] as const))('%s really walks on the shared movement',(_,w)=>{expect(runsOn(w.moves_by!)).toBe(true)});
 it('only Lyra’s peoples keep steps of their own',()=>{expect(list.filter(w=>recordOf(w).steps==='own').map(w=>w.id)).toEqual(['lyra'])});
 it('a world with nothing in it is a whole world: every part is there, and empty',()=>{const r=recordOf({id:'bare',moves_by:'x'});expect(r).toMatchObject({figure:'player',steps:'shared'});for(const p of PARTS)expect(r[p]).toEqual([]);for(const p of PARTS)expect(()=>(r[p] as unknown[]).map(x=>x)).not.toThrow()});
 it('each part can be given and taken away, and the others stay as they are',()=>{for(const p of PARTS){const r=recordOf({id:'bare',moves_by:'x',[p]:p==='moves'?['bare/bow']:[{id:'one'}]});expect(r[p]).toHaveLength(1);for(const q of PARTS)if(q!==p)expect(r[q]).toEqual([])}});
 it('says in plain words what is missing or wrong',()=>{
  expect(wrongWith({id:'x'}).join()).toMatch(/how one walks there/);expect(wrongWith({id:'x',moves_by:'f',walkSpeed:2}).join()).toMatch(/same in every world/);expect(wrongWith({id:'x',moves_by:'f',steps:'own'}).join()).toMatch(/why/);expect(wrongWith({id:'x',moves_by:'f',moves:['bow']}).join()).toMatch(/x\/…/);expect(wrongWith({id:'x',moves_by:'nobody'}).join()).toMatch(/nobody/)});
});

describe('the movement is the same everywhere',()=>{
 const pushes:[string,Partial<Hands>,Push][]=[['walks',{z:1},{x:0,z:1}],['runs',{z:1,full:true},{x:0,z:1,run:true}],['sprints',{z:1,sprint:true},{x:0,z:1,sprint:true}],['goes crouched',{z:1,crouch:true},{x:0,z:1,crouch:true}]];
 it.each(pushes)('a new world %s step for step like the kit itself',(_,h,p)=>{const w=joinWorld({floor:flat}),m=createMover();for(let i=0;i<180;i++){w.step({x:0,z:0,...h},dt);stepMover(m,p,{ground:flat},dt);expect(w.mover.z).toBeCloseTo(m.z,9)}for(let i=0;i<60;i++){w.step({x:0,z:0},dt);stepMover(m,{x:0,z:0},{ground:flat},dt)}expect(w.mover.z).toBeCloseTo(m.z,9);expect(w.mover.speed).toBeLessThan(.05)});
 it('jumps as high as the table says and lands',()=>{const w=joinWorld({floor:flat});let top=0;go(w,{jump:true},1.2,()=>{top=Math.max(top,w.mover.y)});expect(top).toBeCloseTo(TABLE.jump,1);expect(w.mover).toMatchObject({y:0,mode:'ground'})});
 it('is the same at 60 and at 8 pictures a second',()=>{const a=joinWorld({floor:flat}),b=joinWorld({floor:flat});for(let i=0;i<180;i++)a.step({x:0,z:1,sprint:true},1/60);for(let i=0;i<24;i++)b.step({x:0,z:1,sprint:true},1/8);expect(b.mover.z).toBeCloseTo(a.mover.z,1)});
 it('needs nothing but a floor, and forgives what makes no sense',()=>{expect(()=>joinWorld({} as never)).toThrow(/how high its floor is/);const w=joinWorld({floor:flat});for(const h of[undefined,{x:NaN,z:1},{x:Infinity,z:0}] as Hands[])w.step(h,dt);w.step({x:0,z:1},0);w.step({x:0,z:1},NaN);w.step({x:0,z:1},30);expect(Number.isFinite(w.mover.x+w.mover.y+w.mover.z)).toBe(true)});
 it('loses nobody: whoever falls out of the world stands again where they stood',()=>{const w=joinWorld({floor:(x,z)=>Math.abs(z)<3?0:-1e4,at:{x:0,z:0}});go(w,{},1);go(w,{z:1,sprint:true},3);go(w,{},6);expect(w.mover.y).toBe(0);expect(Math.abs(w.mover.z)).toBeLessThan(3)});
 it('is carried and let go without a jump of the body',()=>{const w=joinWorld({floor:flat});go(w,{z:1},1);let z=w.mover.z;w.carry(()=>({x:0,y:2,z:z+=.1,yaw:0,air:true}));go(w,{},.5);expect(w.offer).toBeNull();expect(w.mover.y).toBeCloseTo(2);w.release();const y=w.mover.y;go(w,{},dt);expect(Math.abs(w.mover.y-y)).toBeLessThan(.1);go(w,{},2);expect(w.mover.y).toBe(0)});
});

describe('any figure walks',()=>{
 const people:[string,()=>Group][]=[['the game’s own person',()=>body()],['one with names from Mixamo',()=>body(n=>'mixamorig:'+n)],['a tall one with Unreal’s names',()=>body(unreal,1.25,1.1)],['a small one with short legs',()=>body(undefined,.7,.85)]];
 it.each(people)('%s: no foot slides or sinks, standing, walking, running and sprinting',async(_,make)=>{
  const figure=make(),w=joinWorld({floor:flat,figure,person});expect(w.missing).toEqual([]);expect(w.person).toBeTruthy();await w.person!.ready;
  const toes=['LeftToeBase','RightToeBase'].map(n=>w.person!.rig.bones.find((b:Object3D|null)=>b&&namesOf(figure).rename(b.name)===n) as Object3D),size=w.person!.scale;
  for(const h of[{z:1},{z:1,full:true},{z:1,sprint:true}] as Partial<Hands>[]){go(w,h,2);let slid=0,low=9,planted=0;const was=[[0,0,0],[0,0,0]],down=[false,false];
   go(w,h,3,()=>{figure.updateMatrixWorld(true);toes.forEach((t,k)=>{const e=t.matrixWorld.elements,pin=!!w.person!.body.feet[k].pin;low=Math.min(low,e[13]);if(pin&&down[k]){slid+=Math.hypot(e[12]-was[k][0],e[14]-was[k][2]);planted++}down[k]=pin;was[k]=[e[12],e[13],e[14]]})});
   expect(planted).toBeGreaterThan(20);expect(slid/planted/dt,JSON.stringify(h)).toBeLessThan(.1);expect(low).toBeGreaterThan(-.03*size)}
  expect(w.person!.body.report.move).toMatch(/run|sprint/);expect(w.mover.speed).toBeGreaterThan(5)});
 it('wears the moves chosen for the whole game, not older ones',async()=>{const w=joinWorld({floor:flat,figure:body(),person});await w.person!.ready;expect(w.person!.moves.real).toBeTruthy();expect(w.person!.moves.get('walk').real).toBe(true);expect(SET.now).toBeTruthy()});
 it('one without a skeleton is moved as it is drawn, and is told how its cloth and steps go',()=>{const figure=new Group();figure.add(new Mesh(new BoxGeometry(.5,1,.5)));const seen:number[]=[],w=joinWorld({floor:flat,figure,pose:q=>seen.push(q.robe!.stride)});expect(w.person).toBeNull();go(w,{z:1,full:true},2);expect(figure.position.z).toBeCloseTo(w.mover.z);expect(seen.at(-1)).toBeGreaterThan(.8);expect(w.robe!.lean).not.toBe(0);expect(w.mover.speed).toBeCloseTo(TABLE.run,1)});
 it('one whose bones nobody knows still walks, and is told which names are missing',()=>{const say=vi.spyOn(console,'warn').mockImplementation(()=>{}),figure=body(n=>'zz_'+n.length+n.slice(-2)+n[0]),w=joinWorld({world:'odd',floor:flat,figure});expect(w.missing.length).toBeGreaterThan(0);expect(say.mock.calls[0][0]).toMatch(/odd.*Hips/);go(w,{z:1},1);expect(figure.position.z).toBeGreaterThan(.8);say.mockRestore();
  const names=Object.fromEntries(NEEDED.map(n=>['q'+n,n])),ok=joinWorld({floor:flat,figure:body(n=>'q'+n),names,person});expect(ok.missing).toEqual([]);expect(ok.person).toBeTruthy()});
 it('knows the names of VRM and Rigify too',()=>{const vrm:Record<string,string>={Hips:'C_Hips',Spine:'C_Spine',Head:'C_Head',UpLeg:'UpperLeg',Leg:'LowerLeg',Foot:'Foot',Arm:'UpperArm'},rig:Record<string,string>={Hips:'spine',Spine:'spine.001',Head:'spine.006',UpLeg:'thigh',Leg:'shin',Foot:'foot',Arm:'upper_arm'};
  for(const[map,put]of[[vrm,(k:string,s:string)=>'J_Bip_'+(s?s+'_':'')+k],[rig,(k:string,s:string)=>'DEF-'+k+(s?'.'+s:'')]] as const){const g=new Group();for(const n of NEEDED){const b=new Bone(),s=n.startsWith('Left')?'L':n.startsWith('Right')?'R':'';b.name=put(map[n.replace(/^(Left|Right)/,'')],s);g.add(b)}expect(namesOf(g).missing).toEqual([])}});
});

describe('these tests are tested: three worlds that must not pass',()=>{
 it('one with a speed of its own',()=>{const w=joinWorld({floor:flat}),m=createMover();for(let i=0;i<120;i++){w.step({x:0,z:1,pace:2.4},dt);stepMover(m,{x:0,z:1},{ground:flat},dt)}expect(Math.abs(w.mover.z-m.z)).toBeGreaterThan(.5)});
 it('one with the older recordings',()=>{const w=joinWorld({floor:flat,figure:body(),person:{classic:true,base:'/none/',get}});w.person!.ready.catch(()=>{});expect(w.person!.moves.real).toBeNull()});
 it('one whose foot slides: the body goes faster than its steps',async()=>{const figure=body(),w=joinWorld({floor:flat,figure,person});await w.person!.ready;const toe=w.person!.rig.bones.find((b:Object3D|null)=>b?.name==='LeftToeBase') as Object3D;go(w,{z:1},2);let slid=0,n=0,was:number[]|null=null;go(w,{z:1},2,()=>{figure.position.z+=w.mover.z*.3;figure.updateMatrixWorld(true);const e=toe.matrixWorld.elements,now=[e[12],e[14]];if(w.person!.body.feet[0].pin){if(was){slid+=Math.hypot(now[0]-was[0],now[1]-was[1]);n++}was=now}else was=null});expect(slid/n/dt).toBeGreaterThan(.1)});
});

describe('moves of one world, on top',()=>{
 it('plays them, and refuses any that would change what is shared',async()=>{const figure=body(),arm=figure.getObjectByName('RightArm')!,bow={seconds:1,pose:(t:number)=>{arm.rotation.x=-t;figure.updateMatrixWorld(true)}},w=joinWorld({world:'tea-garden',floor:flat,figure,person,moves:{'tea-garden/bow':bow}});await w.person!.ready;
  expect(w.play('tea-garden/bow')).toBe(true);go(w,{},.5);expect(w.person!.body.report.move).toBe('tea-garden/bow');go(w,{z:1},2);expect(w.person!.body.report.move).toBe('walk');expect(w.play('nonsense')).toBe(false);
  for(const bad of['walk','tea-garden/walk','tea-garden/runStart','other/bow','tea-garden/jump-high','bow'])expect(()=>joinWorld({world:'tea-garden',floor:flat,figure:body(),moves:{[bad]:bow}}),bad).toThrow(/tea-garden|whole game/);expect(ownNameWrong('tea-garden','tea-garden/sunrise')).toBeNull();expect(ownNameWrong(undefined,'x/bow')).toMatch(/which world/)});
});

describe('the template, walked from end to end',()=>{
 const at=(x:number,z:number,yaw:number)=>joinWorld({...start,at:{x,z,yaw}});
 it('up the hill and down again, always on the ground',()=>{const w=at(HILL.x,HILL.z+HILL.r+3,Math.PI);let high=0;go(w,{z:-1,full:true},6,()=>{high=Math.max(high,w.mover.y);expect(Math.abs(w.mover.y-land(w.mover.x,w.mover.z))).toBeLessThan(.02)});expect(high).toBeGreaterThan(HILL.h*.9)});
 it('up the stair onto the terrace, and stops nobody at its edge from stepping down',()=>{const w=at(STAIR.x,STAIR.z0+4,Math.PI);go(w,{z:-1},4);expect(w.mover.y).toBeCloseTo(TERRACE.y,2);go(w,{x:1,z:0,full:true},3);expect(w.mover.y).toBeLessThan(.3)});
 it('a wall stops the walker, and the button takes them over it',()=>{const w=at(WALL.x,WALL.z+3,Math.PI);go(w,{z:-1},3);expect(w.mover.z).toBeGreaterThan(WALL.z);expect(w.offer?.word).toMatch(/Climb|Vault/);go(w,{z:-1,action:true,hold:true},3);expect(w.mover.z).toBeLessThan(WALL.z-.3)});
 it('onto the crate',()=>{const w=at(CRATE.x,CRATE.z+2,Math.PI);go(w,{z:-1},1.5);go(w,{z:-1,action:true},1);expect(w.mover.y).toBeGreaterThan(CRATE.top-.1)});
 it('into the pond, swims, and comes out on the other side',()=>{const w=at(POND.x,POND.z+POND.r+2,Math.PI);let swam=false;go(w,{z:-1,full:true},14,()=>{swam||=w.mover.mode==='swim'});expect(swam).toBe(true);expect(w.mover.mode).toBe('ground');expect(w.mover.z).toBeLessThan(POND.z-POND.r*.8)});
 it('nobody leaves the world or gets stuck, wherever they run',()=>{let seed=7;const some=()=>(seed=seed*16807%2147483647)/2147483647;const w=at(0,6,0);for(let k=0;k<160;k++){const a=some()*6.283,b={x:Math.sin(a),z:Math.cos(a)};go(w,{...b,full:true,jump:some()<.3},1);expect(Math.hypot(w.mover.x,w.mover.z)).toBeLessThan(47.5);expect(Number.isFinite(w.mover.y)).toBe(true)}
  const x=w.mover.x,z=w.mover.z;let far=0;for(let d=0;d<8;d++){const q=at(x,z,0);go(q,{x:Math.sin(d*.785),z:Math.cos(d*.785),full:true},1);far=Math.max(far,Math.hypot(q.mover.x-x,q.mover.z-z))}expect(far).toBeGreaterThan(2)});
 it('its floor is what its drawing stands on',()=>{for(let x=-40;x<=40;x+=4)for(let z=-40;z<=40;z+=4)expect(floor(x,z,-50)).toBe(land(x,z))});
});
describe('a new world in one line',()=>{
 it('stands at once, has its line in the one list, and is walked by every test here',()=>{const root=mkdtempSync(join(tmpdir(),'world-')),app=join(root,'app');mkdirSync(join(root,'assets'),{recursive:true});cpSync('src/worlds/start',join(app,'src/worlds/start'),{recursive:true});cpSync('../assets/world-registry.v1.json',join(root,'assets/world-registry.v1.json'));
  const read=()=>JSON.parse(readFileSync(join(root,'assets/world-registry.v1.json'),'utf8')) as {worlds:Line[]},before=read().worlds.length;
  for(const[id,name]of[['Tea Garden','x'],['tea-garden',''],['lyra','Lyra'],['../up','x']])expect(newWorld(id,name,app)).toBeTruthy();expect(newWorld('tea-garden','Tea garden',app)).toBeNull();expect(newWorld('tea-garden','Tea garden',app)).toMatch(/already/);
  const now=read().worlds;expect(now).toHaveLength(before+1);expect(wrongWith(now.at(-1)!)).toEqual([]);expect(now.at(-1)).toMatchObject({id:'tea-garden',name:'Tea garden',path:'/worlds/try/tea-garden',door:'draft'});expect(existsSync(join(app,'src/worlds/tea-garden/World.tsx'))).toBe(true);expect(readFileSync(join(app,'src/worlds/tea-garden/land.ts'),'utf8')).toContain("world:'tea-garden'");rmSync(root,{recursive:true})});
});
