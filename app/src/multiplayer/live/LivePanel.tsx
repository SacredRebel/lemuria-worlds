// The page in the menu. Its contents load when somebody opens it, which can only happen where playing online is open.
import {lazy,Suspense} from 'react';
import type {Live} from './live';
const Pages=lazy(()=>import('./LivePages').then(m=>({default:m.LivePages})));
export const LivePanel=({live}:{live:Live})=><Suspense fallback={<p role="status">One moment…</p>}><Pages live={live}/></Suspense>;
