import {activities} from './world-activities';
import {gardenResources,plots} from './garden-challenge';
import type {Campaign} from './sanctuary-campaign';
export type EntryMode='solo'|'shared';
export function canRequestShared(signedIn:boolean,configured:boolean,consented:boolean){return signedIn&&configured&&consented}
export function nextPracticeGoal(campaign:Campaign){
 const restored=gardenResources(campaign.garden).restored;
 if(restored<3){const plot=plots.find(p=>campaign.garden[p.id]!==2)!;const planted=campaign.garden[plot.id]===1;return{title:planted?'Water your next plot':'Plant your next seed',detail:'Walk west to the '+plot.id+' garden plot. Press E, tap the action button, or use your gamepad.',target:{x:plot.x,z:plot.z},progress:restored,total:3,kind:'garden' as const}}
 const activity=activities.find(a=>!campaign.activities[a.id]?.complete);
 if(activity)return{title:activity.title,detail:'Walk to its golden portal to start the learning activity.',portalId:activity.portalId,progress:activities.filter(a=>campaign.activities[a.id]?.complete).length,total:activities.length,kind:'activity' as const};
 return{title:'Sanctuary Steward',detail:'Practice complete. Prepare a real contribution through the field kit.',progress:1,total:1,kind:'complete' as const};
}
export function directionTo(x:number,z:number,target:{x:number;z:number}){const dx=target.x-x,dz=target.z-z;if(![dx,dz].every(Number.isFinite))return 'Find the marked location';if(Math.hypot(dx,dz)<1.35)return 'You are nearby';return Math.abs(dx)>Math.abs(dz)?dx<0?'Head west':'Head east':dz<0?'Head north':'Head south'}
