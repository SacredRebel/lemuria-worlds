import {canPlay,type Position} from './world-activities';
export const plots=[{id:'north',x:-7,z:-1},{id:'middle',x:-7,z:1},{id:'south',x:-7,z:3}] as const;
export type PlotId=typeof plots[number]['id'];
export type PlotState=0|1|2;
export type GardenState=Record<PlotId,PlotState>;
export const emptyGarden=():GardenState=>({north:0,middle:0,south:0});
export function gardenResources(s:GardenState){const values=Object.values(s);return{seeds:3-values.filter(v=>v>0).length,water:3-values.filter(v=>v===2).length,restored:values.filter(v=>v===2).length}}
export function tendPlot(s:GardenState,id:PlotId,position:Position,tool:'seed'|'water'):GardenState{
 const p=plots.find(v=>v.id===id);if(!p||!canPlay(position,p))return s;
 if(tool==='seed'&&s[id]===0&&gardenResources(s).seeds>0)return {...s,[id]:1};
 if(tool==='water'&&s[id]===1&&gardenResources(s).water>0)return {...s,[id]:2};return s;
}
