import {buildHumanPilot} from './avatar-pilot.mjs';
import {personOf,personUrl} from './people';
import manifest from './data/stock-human-avatars.v1.json';
export const stockAvatars=manifest.assets;
/** A body is about 5 MB and a slow line needs well over 30 s for it, so this download has its own limit. */
export const BODY_DOWNLOAD_LIMIT_MS=180_000;
export async function downloadStockAvatar(id:string,signal?:AbortSignal,onPercent?:(percent:number)=>void):Promise<File>{
 if(personOf(id))return downloadPerson(id,signal,onPercent);const a=stockAvatars.find(x=>x.id===id);if(!a)throw Error('Unknown stock character.');
 const limit=new AbortController();const stop=()=>limit.abort();signal?.addEventListener('abort',stop);if(signal?.aborted)stop();
 const timer=setTimeout(stop,BODY_DOWNLOAD_LIMIT_MS);
 // Every address faces the same size and hash checks; whatever fails them is thrown away.
 const get=async(url:string,packed=false)=>{
  const bytes=new Uint8Array(a.size);let offset=0;
  const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:limit.signal});if(!r.ok||!r.body)throw Error('Stock model is unavailable.');
  const reader=(packed?r.body.pipeThrough(new DecompressionStream('gzip') as unknown as TransformStream<Uint8Array<ArrayBuffer>,Uint8Array<ArrayBuffer>>):r.body).getReader();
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
  // Our own copy first, packed to less than half its size (build-all.mjs) where the browser can unpack it; then the same file as it is;
  // the pinned source if ours is missing or wrong.
  const own='/assets/avatars/'+a.name,from:[string,boolean][]=[[own,false],[a.url,false]];if(typeof DecompressionStream==='function')from.unshift([own+'z',true]);
  let body:Uint8Array|undefined;for(const[i,[url,packed]]of from.entries())try{body=await get(url,packed);break}catch(e){if(limit.signal.aborted||i===from.length-1)throw e}
  bytes=body!
 }catch(e){throw limit.signal.aborted&&!signal?.aborted?Error('The character took too long to download'):e}
 finally{clearTimeout(timer);signal?.removeEventListener('abort',stop)}
 const pilot=buildHumanPilot(bytes);
 return new File([pilot.buffer as ArrayBuffer],a.name.replace(/\.glb$/i,'-pilot.glb'),{type:'model/gltf-binary'});
}
/** One of Lemuria's people. Built with the site from pinned sources, so it comes from this site only; the reader checks the file. */
async function downloadPerson(id:string,signal?:AbortSignal,onPercent?:(percent:number)=>void):Promise<File>{
 const limit=new AbortController(),stop=()=>limit.abort();signal?.addEventListener('abort',stop);if(signal?.aborted)stop();const timer=setTimeout(stop,BODY_DOWNLOAD_LIMIT_MS);
 try{
  const r=await fetch(personUrl(id,'near'),{credentials:'omit',signal:limit.signal});if(!r.ok||!r.body)throw Error('This character is unavailable.');
  const size=Number(r.headers.get('content-length'))||0,parts:Uint8Array[]=[],reader=r.body.getReader();let got=0;
  for(;;){const{done,value}=await reader.read();if(done)break;parts.push(value);got+=value.length;if(got>12*1024*1024){await reader.cancel();throw Error('Model size mismatch.')}if(size)onPercent?.(Math.min(99,Math.floor(got*100/size)))}
  if(parts[0]?.[0]!==0x67||parts[0]?.[1]!==0x6c)throw Error('This character is unavailable.');
  return new File(parts as BlobPart[],id+'.glb',{type:'model/gltf-binary'});
 }catch(e){throw limit.signal.aborted&&!signal?.aborted?Error('The character took too long to download'):e}
 finally{clearTimeout(timer);signal?.removeEventListener('abort',stop)}
}
