// A world that is still being made has its address from its first minute, /worlds/try/its-name, and is in no menu until it is opened.
import {lazy,Suspense,useMemo,type ComponentType} from 'react';
import {useParams} from 'react-router-dom';
const MADE=import.meta.glob<{default:ComponentType}>('../worlds/*/World.tsx');
export default function TryWorld(){
 const {world=''}=useParams(),get=MADE[`../worlds/${world}/World.tsx`],Here=useMemo(()=>get?lazy(get):null,[get]);
 return Here?<Suspense fallback={<p role="status" className="p-6">Opening…</p>}><Here key={world}/></Suspense>:<main className="game-page lost"><p className="lm-title">No world of this name yet</p><p>npm run new-world {/^[a-z0-9-]+$/.test(world)?world:'my-world'} makes one.</p></main>;
}
