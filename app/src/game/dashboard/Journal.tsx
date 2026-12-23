// The field journal, on You: what this traveller has found, gathered from the records the worlds already keep on this
// device. It only reads them. Nothing here is verified, rewarded or sent anywhere, and nothing is estimated.
import {useMemo} from 'react';
import {Link} from 'react-router-dom';
import {useIdentity} from '../../plugs/identity';
import {readEarth} from '../../worlds/living-earth/save';
import {WILDLIFE} from '../../worlds/living-earth/wildlife';
import {doneCount,MISSIONS} from '../../worlds/living-earth/missions';
import {sanitizeDiscovery} from '../../worlds/seven-worlds/WorldDiscovery';
import {campaignKey,readCampaign} from '../sanctuary-campaign';
import {readPlaceProgress} from '../place-interactions';
import {progressTotals} from './HomeCards';

/** Living Earth's eighteen proposed areas, area-a to area-r (save.ts accepts no others). */
const AREAS=18;
const GALLERY='lemuria.gallery.discovery.v1';

export type JournalCounts={worlds:number;areas:number;buildings:number;rooms:number;animals:string[];missions:number};
/** Everything the journal shows, from the device's own records for this scope. Missing or damaged records count as none. */
export function readJournal(scope:string,store:Pick<Storage,'getItem'>=localStorage):JournalCounts{
 let gallery:string[]=[];try{gallery=sanitizeDiscovery(JSON.parse(store.getItem(GALLERY)??'null')).visited}catch{/* none */}
 let walked:string[]=[];try{walked=readCampaign(campaignKey(scope)).journey.worlds}catch{/* none */}
 let earth=null;try{earth=readEarth(store as Storage,scope).earth}catch{/* none */}
 const {places,rooms}=progressTotals(readPlaceProgress(scope));
 return {worlds:new Set([...gallery,...walked]).size,areas:earth?.areas.length??0,buildings:places,rooms,animals:earth?.seen??[],missions:earth?doneCount(earth.progress):0};
}

function Stat({n,of,label}:{n:number;of?:number;label:string}){
 const p=of?Math.min(1,n/of):0;
 return <li className="jr-stat" style={{'--p':p} as React.CSSProperties}><b>{n}{of?<small>/{of}</small>:null}</b><span>{label}</span></li>;
}

export default function Journal(){
 const {session}=useIdentity(),scope=session?.user.id??'guest',j=useMemo(()=>readJournal(scope),[scope]);
 const empty=!j.worlds&&!j.areas&&!j.buildings&&!j.animals.length&&!j.missions;
 return <section className="jr" aria-labelledby="jr-title">
  <h3 id="jr-title">Field journal</h3>
  {empty?<p className="jr-empty">Walk into a world and what you find gathers here. <Link className="dash-link" to="/worlds/living-earth">Start in Living Earth</Link></p>
   :<>
    <ul className="jr-stats">
     <Stat n={j.worlds} of={7} label="worlds"/><Stat n={j.areas} of={AREAS} label="places found"/>
     <Stat n={j.buildings} label={j.buildings===1?'building walked':'buildings walked'}/><Stat n={j.animals.length} of={WILDLIFE.length} label="animals met"/>
    </ul>
    <ul className="jr-animals" aria-label="Animals">{WILDLIFE.map(a=>{const met=j.animals.includes(a.id);return <li key={a.id} data-met={met||undefined} title={met?a.name+', '+a.latin:'Not met yet'}>{met?a.name:'?'}</li>})}</ul>
    <p className="jr-note">{j.rooms} {j.rooms===1?'room':'rooms'} toured · {j.missions} of {MISSIONS.length} practice missions. Saved on this device only; practice, not verified.</p>
   </>}
 </section>;
}
