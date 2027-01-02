import test from 'node:test';
import assert from 'node:assert/strict';
import {detailedBox} from './physical-detail-geometry.mjs';
import {buildWorldDetail} from './build-world-detail.mjs';
import {worldIds,landmarkGlb} from './world-landmark-generator.mjs';
import {readFileSync} from 'node:fs';
const cfg=JSON.parse(readFileSync(new URL('../../src/worlds/seven-worlds/data/world-detail.v1.json',import.meta.url),'utf8'));
test('closed geometry with outward faces and exact axis-aligned bounds',()=>{for(const soft of [false,true]){const t=detailedBox(1,.3,.8,.018,soft),edges=new Map();assert.equal(t.length,soft?60:28);for(const tri of t){const [a,b,c]=tri,u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];assert.ok(Math.hypot(...n)>1e-9);assert.ok(n.reduce((s,x,i)=>s+x*(a[i]+b[i]+c[i]),0)>0);for(let i=0;i<3;i++){const k=[JSON.stringify(tri[i]),JSON.stringify(tri[(i+1)%3])].sort().join('|');edges.set(k,(edges.get(k)||0)+1)}}assert.ok([...edges.values()].every(n=>n===2));const p=t.flat();for(let i=0;i<3;i++){const q=p.map(v=>v[i]);assert.equal(Math.max(...q),[.5,.15,.4][i]);assert.equal(Math.min(...q),[-.5,-.15,-.4][i])}}});
test('six detailed regions and seven landmark models generate within existing hard budgets',()=>{for(const [id,c] of Object.entries(cfg)){const x=buildWorldDetail(id,c);assert.ok(x.triangles<=5000&&x.bytes.length<=500000);assert.deepEqual(x,buildWorldDetail(id,c))}for(const id of worldIds){const x=landmarkGlb(id);assert.ok(x.triangles<=18000&&x.bytes.length<=2200000);assert.deepEqual(x,landmarkGlb(id))}});
