import {inflateSync} from 'node:zlib';
import {expect,test} from 'vitest';
import {MEND} from '../src/worlds/lyra/mend';
import {Walk} from '../src/worlds/lyra/plan';
test('the gold ring round the sundial of the capital can be crossed: floor on every side, from the sand to the stone',()=>{
 const i={x0:-240,z0:-322,nx:960,nz:1144,cell:.5,low:-16,extra:0,rooms:[]},w=new Walk(i,new ArrayBuffer(i.nx*i.nz*2)),b=new Uint8Array(inflateSync(Buffer.from(MEND.data,'base64'))).buffer;
 expect(b.byteLength).toBe(MEND.pairs*6);const at=new Uint32Array(b,0,MEND.pairs),v=new Uint16Array(b,MEND.pairs*4);w.mend(at,v);
 let ring=0;for(let k=0;k<MEND.pairs;k++){const x=at[k]%i.nx*.5+i.x0+.25,z=Math.floor(at[k]/i.nx)*.5+i.z0+.25,d=Math.hypot(x,z+38);expect(w.floors(x,z).length).toBeGreaterThan(0);if(d>32&&d<34.5){ring++;expect(w.floors(x,z)[0]).toBeLessThan(.4)}}
 expect(ring).toBeGreaterThan(150);
});
