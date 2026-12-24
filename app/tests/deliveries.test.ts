import {existsSync,mkdtempSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {describe,expect,it} from 'vitest';
import {fitPicture,pictureLimit,pictureSize} from '../src/game/pictures';
// @ts-expect-error plain module
import * as D from '../scripts/assets/deliveries.mjs';
// @ts-expect-error plain module
import {matchBuilding} from '../scripts/assets/swap.mjs';

const at=new URL('../../assets/export/worlds/sacred/',import.meta.url),id='l63-sg-02-pentagram-court-house',have=existsSync(new URL(id+'.glb',at));
const size:[number,number]=[35.53,33.79],models=[{id,name:'Pentagram Court House',size},{id:'l63-sg-03-honeycomb-court-house',name:'Honeycomb Court House',size:[22,23]},{id:'resort-water-court',name:'Water Court',size}];
describe('a new version of a building',()=>{
 it('is matched on our side, whatever the file is called',()=>{
  expect(matchBuilding('x/'+id+'.glb',[1,1,1],models).id).toBe(id);expect(matchBuilding('L63_SG_02 new.glb',[35.6,6,33.7],models).id).toBe(id);
  expect(matchBuilding('Pentagram_Court_FINAL_v2_8K.glb',[35.5,6,33.8],models).id).toBe(id);
  const unsure=matchBuilding('court.glb',[35.5,6,33.8],models);expect(unsure.id).toBeUndefined();expect(unsure.nearest).toContain(id);
  expect(matchBuilding('Pentagram_Court.glb',[8,6,9],models).id).toBeUndefined();
 });
 it.skipIf(!have)('takes the place of the old file, with its rooms, a light copy and a true list',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'delivery-')),out=join(dir,'out'),cache=join(dir,'cache'),given=join(dir,'given');for(const d of[join(out,'sacred'),cache,given])mkdirSync(d,{recursive:true});
  const old=readFileSync(new URL(id+'.glb',at)),n=old.readUInt32LE(12),json=JSON.parse(old.subarray(20,20+n).toString()),bin=old.subarray(20+n);
  for(const q of json.nodes)if(q.name==='interaction'||q.extras?.interaction){delete q.extras;q.name='plain'}let text=Buffer.from(JSON.stringify(json));text=Buffer.concat([text,Buffer.alloc((4-text.length%4)%4,32)]);const head=Buffer.from(old.subarray(0,20));head.writeUInt32LE(20+text.length+bin.length,8);head.writeUInt32LE(text.length,12);
  const fresh=Buffer.concat([head,text,bin]);writeFileSync(join(given,'New Name.glb'),fresh);writeFileSync(join(out,'sacred',id+'.glb'),old);writeFileSync(join(out,'sacred/manifest.json'),JSON.stringify({assets:[{id},{id:id+'-lod1'}]}));process.env.DELIVERY_DIR=given;
  const entry={for:id,family:'sacred',repository:'a/b',commit:'0123456789',path:'some/New Name.glb',sha256:D.sha(fresh)};
  try{expect(await D.placeDeliveries({out,cache,list:[entry]})).toBe(1);await expect(D.placeDeliveries({out,cache:join(dir,'c2'),list:[{...entry,sha256:'0'}]})).rejects.toThrow(/not the one/)}finally{delete process.env.DELIVERY_DIR}
  const now=D.measure(readFileSync(join(out,'sacred',id+'.glb'))),was=D.measure(old),far=D.measure(readFileSync(join(out,'sacred',id+'-lod1.glb')));
  expect(now.rooms).toBe(was.rooms);expect(now.rooms).toBeGreaterThan(5);expect(now.size).toEqual(was.size);expect(far.draws).toBeLessThanOrEqual(2);expect(far.triangles).toBeLessThanOrEqual(6000);for(const k of[0,1,2])expect(Math.abs(far.size[k]-now.size[k])).toBeLessThan(.4);
  const list=JSON.parse(readFileSync(join(out,'sacred/manifest.json'),'utf8')).assets;expect(list[0]).toMatchObject({triangles:now.triangles,delivered:'0123456'});expect(list[1].triangles).toBe(far.triangles);
 });
 it('never gives a weak device a picture meant for a cinema',()=>{
  expect(pictureLimit({phone:true,headset:false,memory:8,ask:0})).toBe(1024);expect(pictureLimit({phone:false,headset:false,memory:4,ask:0})).toBe(2048);expect(pictureLimit({phone:false,headset:false,memory:8,ask:0})).toBe(4096);
  expect(fitPicture([8192,4096],1024)).toEqual([1024,512]);expect(fitPicture([1000,500],1024)).toEqual([1000,500]);
  const png=new Uint8Array(32),v=new DataView(png.buffer);png.set([0x89,80,78,71]);v.setUint32(16,8192);v.setUint32(20,4096);expect(pictureSize(png)).toEqual([8192,4096]);
  const jpg=new Uint8Array(40),j=new DataView(jpg.buffer);jpg.set([0xff,0xd8,0xff,0xe0,0,6,0,0,0,0,0xff,0xc0]);j.setUint16(12,17);j.setUint16(15,4320);j.setUint16(17,7680);expect(pictureSize(jpg)).toEqual([7680,4320]);
 });
});
