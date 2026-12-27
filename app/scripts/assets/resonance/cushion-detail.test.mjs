import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCampus} from './campus.mjs';
import {cushionSurface,isMeditationCushion,PROFILE,SEGMENTS} from './cushion-detail.mjs';
test('matches only original meditation seats, not other cloth',()=>{
 const c=buildCampus(), seats=c.shapes.filter(isMeditationCushion);
 assert.equal(seats.length,c.seats.length);assert.ok(seats.length>0);
 for(const s of seats) assert.equal(c.seats.filter(a=>Math.abs(a.x-s.p[0])<1e-8&&Math.abs(a.z-s.p[2])<1e-8&&Math.abs(a.y+.1-s.p[1])<1e-8).length,1);
 assert.equal(isMeditationCushion({kind:'cyl',mat:'bronze',size:[.46,.49,.2,16]}),false);
});
test('exact envelope, finite unit normals, nondegenerate outward faces and triangle budget',()=>{
 const {position:p,normal:n}=cushionSurface();assert.equal(p.length,n.length);assert.equal(p.length/9,352);
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<p.length;i++){assert.ok(Number.isFinite(p[i]));lo[i%3]=Math.min(lo[i%3],p[i]);hi[i%3]=Math.max(hi[i%3],p[i]);}
 for(let i=0;i<3;i++){assert.ok(Math.abs(lo[i]-[-.49,-.1,-.49][i])<1e-6);assert.ok(Math.abs(hi[i]-[.49,.1,.49][i])<1e-6);}
 for(let i=0;i<n.length;i+=3)assert.ok(Math.abs(Math.hypot(...n.slice(i,i+3))-1)<1e-6);
 for(let i=0;i<p.length;i+=9){const a=p.slice(i,i+3),b=p.slice(i+3,i+6),c=p.slice(i+6,i+9),u=b.map((x,k)=>x-a[k]),v=c.map((x,k)=>x-a[k]),w=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];assert.ok(Math.hypot(...w)>1e-8);assert.ok(w.reduce((s,x,k)=>s+x*(n[i+k]+n[i+3+k]+n[i+6+k]),0)>0);}
 assert.deepEqual(cushionSurface(),cushionSurface());assert.equal(SEGMENTS,16);assert.equal(PROFILE[6][0],.478);
});