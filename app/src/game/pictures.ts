// A model's pictures may be as large as their maker likes, 8K and more. Each device reads them at the size it can show, so a
// phone never holds a picture meant for a cinema. The file itself is never changed. The Black Mountain map does the same (twin/arrivals.mjs).
import type {GLTFLoader} from 'three-stdlib';

/** Width and height from the first bytes of a PNG, JPEG or WebP; null for anything else. */
export function pictureSize(b:Uint8Array):[number,number]|null{
 const v=new DataView(b.buffer,b.byteOffset,b.byteLength),is=(at:number,s:string)=>[...s].every((c,i)=>b[at+i]===c.charCodeAt(0));
 if(b.length>24&&b[0]===0x89&&is(1,'PNG'))return[v.getUint32(16),v.getUint32(20)];
 if(b.length>30&&is(0,'RIFF')&&is(8,'WEBP')){if(is(12,'VP8X'))return[1+(v.getUint32(24,true)&0xffffff),1+(v.getUint32(26,true)>>>8)];if(is(12,'VP8L')){const n=v.getUint32(21,true);return[1+(n&0x3fff),1+(n>>>14&0x3fff)]}return[v.getUint16(26,true)&0x3fff,v.getUint16(28,true)&0x3fff]}
 if(b[0]===0xff&&b[1]===0xd8)for(let i=2;i+9<b.length;){const m=b[i+1];if(b[i]!==0xff||m===0xff){i++;continue}if(m>=0xc0&&m<=0xcf&&m!==0xc4&&m!==0xc8&&m!==0xcc)return[v.getUint16(i+7),v.getUint16(i+5)];i+=2+(m>=0xd0&&m<=0xd9?0:v.getUint16(i+2))}
 return null;
}
/** Halved until the longest side fits. */
export function fitPicture([w,h]:[number,number],limit:number):[number,number]{while(Math.max(w,h)>limit){w=Math.max(1,Math.round(w/2));h=Math.max(1,Math.round(h/2))}return[w,h]}
/** Longest side this device reads. */
export function pictureLimit(d:{phone:boolean;headset:boolean;memory:number;ask:number}):number{return d.ask||(d.phone?1024:d.headset||d.memory<8?2048:4096)}
const here=()=>pictureLimit({phone:matchMedia('(max-width:760px), (pointer:coarse)').matches,headset:/OculusBrowser|Quest|PicoBrowser|VisionOS|AppleVision/i.test(navigator.userAgent),memory:(navigator as {deviceMemory?:number}).deviceMemory??8,ask:Number(new URLSearchParams(location.search).get('pictures'))||0});

type Reader={isImageBitmapLoader?:boolean;load:(url:string,done:(b:ImageBitmap)=>void,busy:undefined,failed:(e:unknown)=>void)=>void};
/** For `useGLTF(url,true,true,sizedPictures)`: reads every picture no larger than this device shows. Where that fails it is read as before. */
const ready=new WeakSet<object>();
export function sizedPictures(loader:unknown){if(ready.has(loader as object))return;ready.add(loader as object);(loader as GLTFLoader).register(parser=>{
 const p=parser as unknown as {textureLoader:Reader},old=p.textureLoader;
 if(old?.isImageBitmapLoader)p.textureLoader={isImageBitmapLoader:true,load(url,done,busy,failed){void(async()=>{
  try{const r=await fetch(url);if(!r.ok)throw Error('HTTP '+r.status);const blob=await r.blob(),size=pictureSize(new Uint8Array(await blob.slice(0,262144).arrayBuffer())),limit=here(),plain:ImageBitmapOptions={premultiplyAlpha:'none',colorSpaceConversion:'none'};
   if(size&&Math.max(...size)>limit){const[w,h]=fitPicture(size,limit);done(await createImageBitmap(blob,{...plain,resizeWidth:w,resizeHeight:h,resizeQuality:'high'}))}else done(await createImageBitmap(blob,plain))}
  catch{old.load(url,done,busy,failed)}})()}};
 return{name:'lemuria_picture_size'} as never;
})}
