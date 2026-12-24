// What this device has recorded.
import {useMemo} from 'react';
import {Footprints} from 'lucide-react';
import {useIdentity} from '../../plugs/identity';
import {readPlaceProgress,type PlaceProgress} from '../place-interactions';

/** Totals from what Worlds saved on this device; nothing is added or estimated. */
export function progressTotals(p:PlaceProgress){
 const all=Object.values(p);
 return {places:all.filter(r=>r.entered).length,rooms:all.reduce((n,r)=>n+r.rooms.length,0)};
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
