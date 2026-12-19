// Two small cards for the dashboard home: the Black Mountain map and what this device has recorded.
import {useMemo} from 'react';
import {ArrowRight,Map as MapIcon,Footprints} from 'lucide-react';
import {useIdentity} from '../../plugs/identity';
import {readPlaceProgress,type PlaceProgress} from '../place-interactions';

export const bmrMapUrl='https://black-mountain-spatial.vercel.app/twin/';

/** Totals from what Worlds saved on this device; nothing is added or estimated. */
export function progressTotals(p:PlaceProgress){
 const all=Object.values(p);
 return {places:all.filter(r=>r.entered).length,rooms:all.reduce((n,r)=>n+r.rooms.length,0)};
}

// A new tab, not the top window: inside the Playground frame that leaves the Playground page where it is.
export function BlackMountainCard(){
 return <section className="hub-paper" aria-labelledby="hub-bmr-title">
  <div className="hub-panel-title"><h2 id="hub-bmr-title"><MapIcon size={18}/>Black Mountain map</h2></div>
  <p>A drone view of the real ground, with concept buildings. Black Mountain is a proposal: the land is not acquired and the buildings are concepts.</p>
  <a className="hub-card-link" href={bmrMapUrl} target="_blank" rel="noopener noreferrer">Open the map (new tab) <ArrowRight size={13}/></a>
 </section>;
}

export function ProgressCard(){
 const {session}=useIdentity();
 const {places,rooms}=useMemo(()=>progressTotals(readPlaceProgress(session?.user.id??'guest')),[session?.user.id]);
 return <section className="hub-paper" aria-labelledby="hub-progress-title">
  <div className="hub-panel-title"><h2 id="hub-progress-title"><Footprints size={18}/>Your progress</h2></div>
  {places||rooms
   ?<p role="status"><strong>{places}</strong> {places===1?'place':'places'} discovered · <strong>{rooms}</strong> {rooms===1?'room':'rooms'} toured. Saved on this device only.</p>
   :<p role="status">Nothing recorded yet. Walk into a place in the village and it appears here, saved on this device only.</p>}
 </section>;
}
