import {useEffect,useState} from 'react';
import {fetchAuthorizedMissions,type AuthorizedMission} from '../../plugs/missions';

// undefined: loading; null: this build is not connected to Playground.
export function useMissions(){
 const [missions,setMissions]=useState<AuthorizedMission[]|null>();const [error,setError]=useState(false),[attempt,setAttempt]=useState(0);
 useEffect(()=>{let live=true;fetchAuthorizedMissions().then(m=>{if(live)setMissions(m)},()=>{if(live)setError(true)});return()=>{live=false}},[attempt]);
 return {missions,error,retry:()=>{setError(false);setAttempt(n=>n+1)}};
}
