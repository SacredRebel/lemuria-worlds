import {buildHumanPilot} from './avatar-pilot.mjs';
import manifest from './data/stock-human-avatars.v1.json';
export const stockAvatars=manifest.assets;
/** A body is about 5 MB and a slow line needs well over 30 s for it, so this download has its own limit. */
export const BODY_DOWNLOAD_LIMIT_MS=180_000;
export async function downloadStockAvatar(id:string,signal?:AbortSignal,onPercent?:(percent:number)=>void):Promise<File>{
 const a=stockAvatars.find(x=>x.id===id);if(!a)throw Error('Unknown stock character.');
 const limit=new AbortController();const stop=()=>limit.abort();signal?.addEventListener('abort',stop);if(signal?.aborted)stop();
 const timer=setTimeout(stop,BODY_DOWNLOAD_LIMIT_MS);
 // Both addresses face the same size and hash checks; whatever fails them is thrown away.
 const get=async(url:string)=>{
  const bytes=new Uint8Array(a.size);let offset=0;
  const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:limit.signal});if(!r.ok||!r.body)throw Error('Stock model is unavailable.');
  const reader=r.body.getReader();
  try{while(true){const {done,value}=await reader.read();if(done)break;if(offset+value.length>a.size){await reader.cancel();throw Error('Model size mismatch.')}bytes.set(value,offset);offset+=value.length;onPercent?.(Math.floor(offset*100/a.size))}}finally{reader.releaseLock()}
  if(offset!==a.size)throw Error('Model size mismatch.');
  const prefix=new TextEncoder().encode('blob '+a.size+'\0'),blob=new Uint8Array(prefix.length+bytes.length);blob.set(prefix);blob.set(bytes,prefix.length);
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-1',blob))).map(b=>b.toString(16).padStart(2,'0')).join('');
  if(digest!==a.gitBlobSha)throw Error('Stock model integrity verification failed.');
  const strong=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(b=>b.toString(16).padStart(2,'0')).join('');if(strong!==a.sha256)throw Error('Stock model SHA256 mismatch.');
  return bytes;
 };
 let bytes:Uint8Array;
 try{
  // Our own copy first; the pinned source if ours is missing or wrong.
  try{bytes=await get('/assets/avatars/'+a.name)}catch(e){if(limit.signal.aborted)throw e;bytes=await get(a.url)}
 }catch(e){throw limit.signal.aborted&&!signal?.aborted?Error('The character took too long to download'):e}
 finally{clearTimeout(timer);signal?.removeEventListener('abort',stop)}
 const pilot=buildHumanPilot(bytes);
 return new File([pilot.buffer as ArrayBuffer],a.name.replace(/\.glb$/i,'-pilot.glb'),{type:'model/gltf-binary'});
}
