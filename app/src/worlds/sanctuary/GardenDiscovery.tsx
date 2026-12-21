import {useRef,useState} from 'react';
import {approvedSite,available,discover,type Site} from './discovery';
import {Button} from '../../shared/ui/button';

export function GardenDiscovery({site=approvedSite}:{site?:Site|null}){
 const [state,setState]=useState<'idle'|'checking'|'remote'|'local'|'unavailable'>('idle');
 const request=useRef(0);
 const eligible=available(site,Date.now())&&window.isSecureContext&&!!navigator.geolocation;
 const start=(local:boolean)=>{
  const id=++request.current;
  if(!local){setState('remote');return}
  if(!eligible||!available(site,Date.now())){setState('unavailable');return}
  setState('checking');
  const failed=()=>{if(request.current===id)setState('unavailable')};
  try{
   navigator.geolocation.getCurrentPosition(p=>{
    if(request.current===id)setState(discover(site,p.coords,p.timestamp,Date.now())?'local':'unavailable');
   },failed,{timeout:8000,maximumAge:0,enableHighAccuracy:true});
  }catch{failed()}
 };
 const [answer,setAnswer]=useState('');
 return <details className="rounded-xl border p-3 text-sm">
  <summary className="cursor-pointer font-medium">Garden observation · optional practice</summary>
  <p className="my-2">Stay seated or still in a safe place. No travel, camera, account or rewards required.</p>
  <Button variant="outline" onClick={()=>start(false)}>Explore remotely</Button>
  {eligible?<div><p>Adults already at the approved event may check once. Your location is compared on this device and never saved or sent by Worlds. Never use in traffic.</p>
   <Button disabled={state==='checking'} onClick={()=>start(true)}>Check my location once</Button></div>
   :<p>On-site check unavailable. The same activity is available remotely.</p>}
  <div role="status">{state==='checking'?'Checking…':state==='unavailable'?'Could not confirm. Stay where you are and explore remotely.':state==='local'?'Site confirmed for this activity.':''}</div>
  {(state==='remote'||state==='local')&&<fieldset className="mt-2 space-y-2">
   <legend>Imagine a garden courtyard after rain. Which surface helps water soak into the soil?</legend>
   <Button variant="outline" onClick={()=>setAnswer('A sealed surface sheds water. Try the planted area.')}>Sealed paving</Button>{' '}
   <Button variant="outline" onClick={()=>setAnswer('Yes. Roots and pores help water enter the soil. Practice complete.')}>Planted soil</Button>
   <p role="status">{answer}</p>
  </fieldset>}
 </details>;
}
