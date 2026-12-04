// Produce a self-contained scale-adjusted export without sending model data to any external service.
export function makeTabletopGlb(input:ArrayBuffer,scale:number):ArrayBuffer {
 if(!Number.isFinite(scale)||scale<.008||scale>.035||input.byteLength<28||input.byteLength>5_000_000)throw Error('Invalid tabletop scale or asset');
 const v=new DataView(input),n=v.getUint32(12,true);
 if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==input.byteLength||v.getUint32(16,true)!==0x4e4f534a||n%4||20+n+8>input.byteLength)throw Error('Invalid GLB');
 const binAt=20+n,binLength=v.getUint32(binAt,true);if(v.getUint32(binAt+4,true)!==0x004e4942||binAt+8+binLength!==input.byteLength)throw Error('Invalid GLB buffer');
 const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(input,20,n)).trim());
 if(doc.asset?.version!=='2.0'||!Array.isArray(doc.scenes)||doc.scenes.length!==1||!Array.isArray(doc.nodes)||!Array.isArray(doc.scenes[0].nodes)||doc.scenes[0].nodes.some((i:unknown)=>typeof i!=='number'||!Number.isInteger(i)||i<0||i>=doc.nodes.length))throw Error('Invalid sanctuary scene');
 const root=doc.nodes.length;doc.nodes.push({name:'Tabletop export · scaled from meter concept',scale:[scale,scale,scale],children:doc.scenes[0].nodes});doc.scenes[0].nodes=[root];
 const json=new TextEncoder().encode(JSON.stringify(doc)),pad=(4-json.length%4)%4,bytes=new Uint8Array(28+json.length+pad+binLength),out=new DataView(bytes.buffer);out.setUint32(0,0x46546c67,true);out.setUint32(4,2,true);out.setUint32(8,bytes.length,true);out.setUint32(12,json.length+pad,true);out.setUint32(16,0x4e4f534a,true);bytes.set(json,20);bytes.fill(32,20+json.length,20+json.length+pad);const at=20+json.length+pad;out.setUint32(at,binLength,true);out.setUint32(at+4,0x004e4942,true);bytes.set(new Uint8Array(input,binAt+8,binLength),at+8);return bytes.buffer;
}
