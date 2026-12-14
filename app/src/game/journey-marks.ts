import {useEffect} from 'react';
import {useIdentity} from '../plugs/identity';
import {addOnce,campaignKey,galleryWorlds,updateCampaign} from './sanctuary-campaign';

// Chapter 3 (Exploration) milestones, saved to the same on-device practice campaign as the rest of
// the journey. Practice only: nothing here is verified, rewarded or sent anywhere. Marks count only once the
// journey has begun at Arrival (a campaign record exists), so browsing never turns "Enter Lemuria" into "Resume".
export type ExplorationMark={kind:'world';id:string}|{kind:'black-mountain'}|{kind:'residence'}|{kind:'village'};
export function markExploration(scope:string,mark:ExplorationMark){
 try{if(localStorage.getItem(campaignKey(scope))===null)return false}catch{return false}
 return updateCampaign(campaignKey(scope),c=>{
  const j=c.journey;
  if(mark.kind==='world')return galleryWorlds.includes(mark.id)?{...c,journey:{...j,worlds:addOnce(j.worlds,mark.id)}}:c;
  return {...c,journey:{...j,[mark.kind==='black-mountain'?'blackMountain':mark.kind]:true}};
 });
}
/** Records the mark once `when` is true, for the signed-in traveller or the guest scope. */
export function useExplorationMark(mark:ExplorationMark|null,when:boolean){
 const {session}=useIdentity();const scope=session?.user.id??'guest';const id=mark?(mark.kind==='world'?'world:'+mark.id:mark.kind):'';
 useEffect(()=>{if(mark&&when)markExploration(scope,mark)},[scope,id,when]);// eslint-disable-line react-hooks/exhaustive-deps
}
