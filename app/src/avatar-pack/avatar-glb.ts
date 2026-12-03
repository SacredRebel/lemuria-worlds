export const MAX_AVATAR_BYTES=20*1024*1024;
type GlbDocument={asset?:{version?:string};buffers?:{uri?:string}[];images?:{uri?:string;mimeType?:string}[];accessors?:{count?:number}[];nodes?:unknown[];meshes?:unknown[];animations?:unknown[];extensionsRequired?:string[]};
export function inspectAvatarGlb(buffer:ArrayBuffer):GlbDocument{
 if(buffer.byteLength<20||buffer.byteLength>MAX_AVATAR_BYTES)throw Error('Choose a GLB file up to 20 MB.');
 const v=new DataView(buffer);if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==buffer.byteLength)throw Error('Valid glTF 2.0 binary file required.');
 const len=v.getUint32(12,true);if(v.getUint32(16,true)!==0x4e4f534a||len<2||len>2*1024*1024||20+len>buffer.byteLength||len%4)throw Error('Invalid GLB metadata.');
 let d:GlbDocument;try{d=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,len)).trim())}catch{throw Error('Invalid GLB metadata.')}
 if(!d||d.asset?.version!=='2.0'||!Array.isArray(d.meshes)||!d.meshes.length||!Array.isArray(d.nodes)||!d.nodes.length)throw Error('Model must contain 3D geometry.');
 if((d.nodes?.length??0)>256||(d.meshes?.length??0)>64||(d.images?.length??0)>16||(d.animations?.length??0)>32||(d.accessors?.length??0)>512||(d.accessors??[]).some(a=>!Number.isSafeInteger(a.count)||a.count!<0||a.count!>300000))throw Error('Model exceeds the mobile geometry budget.');
 if((d.buffers??[]).some(b=>b.uri!==undefined)||(d.images??[]).some(i=>i.uri!==undefined)||d.extensionsRequired?.length)throw Error('Use a self-contained uncompressed GLB with embedded textures and no external links or required extensions.');
 // Reject URI properties anywhere, including optional extensions, rather than fetching external resources.
 const walk=(value:unknown):boolean=>Boolean(value&&typeof value==='object'&&Object.entries(value).some(([k,x])=>k==='uri'||walk(x)));
 if(walk(d))throw Error('External resources are not allowed.');
 return d;
}
