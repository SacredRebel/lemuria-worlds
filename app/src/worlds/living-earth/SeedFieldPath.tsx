import {useState} from 'react';
import {fetchAuthorizedMissions,missionUrl,type AuthorizedMission} from '../../plugs/missions';

type Check={state:'idle'|'checking'|'blocked'|'unavailable'}|{state:'published';mission:AuthorizedMission};
/** Read-only bridge to Playground. A published mission is an invitation to prepare, never land permission. */
export function SeedFieldPath({signedIn}:{signedIn:boolean}){
 const [check,setCheck]=useState<Check>({state:'idle'});
 const refresh=async()=>{
  if(!signedIn)return;setCheck({state:'checking'});
  try{const rows=await fetchAuthorizedMissions(),mission=rows?.find(r=>r.id==='soil-01'&&r.version===1);
   setCheck(mission?{state:'published',mission}:{state:rows===null?'unavailable':'blocked'});
  }catch{setCheck({state:'unavailable'})}
 };
 const mission=check.state==='published'&&Date.parse(check.mission.endsAt??'')>Date.now()?check.mission:null;
 const href=mission?missionUrl(mission.id,mission.version):null;
 return <section data-testid="seed-field-path" className="earth-dim">
  <h4>From digital practice to real participation</h4>
  <p>Learning is complete. A real activity is optional, and needs a separately approved mission, site permission and independent evidence review. No virtual planting counts as a physical tree.</p>
  {!signedIn?<p>Sign in with your Playground account to check the field pathway.</p>:<>
   <button type="button" disabled={check.state==='checking'} onClick={()=>void refresh()}>Check authorized soil mission</button>
   <div role="status" data-testid="seed-field-status" data-state={mission?'published':check.state==='published'?'blocked':check.state}>
    {mission?<><b>{mission.title} · published and linked by Playground</b><p>{mission.requiredPermissions}</p><p>{mission.safetyNotes.join(' ')}</p><p>Prepare only on a permitted site; no Black Mountain Ranch access is authorized. Playground rechecks availability and handles acceptance and private evidence.</p>{href?<a href={href} target="_blank" rel="noopener noreferrer">Open approved mission on Playground</a>:<p>Playground's address is not configured here. Open its mission catalog separately.</p>}</>:check.state==='blocked'||check.state==='published'?<p>Not authorized or no longer available. Wait for independent steward publication and community linking.</p>:check.state==='unavailable'?<p>Authorization could not be checked. No field mission can be offered here.</p>:check.state==='checking'?<p>Checking Playground…</p>:<p>Check the current approval before proceeding.</p>}
   </div>
  </>}
 </section>
}
