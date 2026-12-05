import {useEffect,useState} from 'react';
import {canWalk,sanctuaryRoot,type SanctuaryManifest} from './sanctuary';

/** The generated Sanctuary manifest, validated, with a retry after a failed load. */
export function useSanctuaryManifest(){
 const [attempt,setAttempt]=useState(0),[manifest,setManifest]=useState<SanctuaryManifest>(),[error,setError]=useState(false);
 useEffect(()=>{const c=new AbortController();
  fetch(sanctuaryRoot+'manifest.json',{signal:c.signal}).then(r=>{if(!r.ok)throw Error('Missing manifest');return r.json()}).then((m:SanctuaryManifest)=>{if(m.schema!=='lemuria-world-asset/v1'||!canWalk(m,m.spawn))throw Error('Invalid manifest');if(!c.signal.aborted)setManifest(m)}).catch(()=>{if(!c.signal.aborted)setError(true)});
  return()=>c.abort()},[attempt]);
 return {manifest,error,retry:()=>{setError(false);setAttempt(n=>n+1)}};
}
