import {planTotals,exportPlan,type Plan} from '../builder/community-planning';
import {validateDraft,cleanDraft,type Draft} from '../builder/world-builder';
import {fieldMissions} from './field-missions';
export type ConceptJourney={version:1;plan:Plan;layout:Draft|null};
export function journeyKey(scope:string){return 'lemuria-concept-journey-v1:'+scope}
export function decodeJourney(raw:string|null):ConceptJourney|null{try{if(!raw||raw.length>80000)return null;const x=JSON.parse(raw);if(x.version!==1||!planTotals(x.plan).valid||x.layout!==null&&!validateDraft(x.layout))return null;const p=x.plan as Plan;return{version:1,plan:{name:p.name.trim(),projectId:p.projectId,area:p.area,allocations:{homes:p.allocations.homes,gardens:p.allocations.gardens,habitat:p.allocations.habitat,water:p.allocations.water,community:p.allocations.community,paths:p.allocations.paths}},layout:x.layout===null?null:cleanDraft(x.layout)}}catch{return null}}
export function readJourney(scope:string){try{return decodeJourney(sessionStorage.getItem(journeyKey(scope)))}catch{return null}}
export function writeJourney(scope:string,plan:Plan,layout:Draft|null){const value=decodeJourney(JSON.stringify({version:1,plan,layout}));if(!value)throw Error('Invalid concept');sessionStorage.setItem(journeyKey(scope),JSON.stringify(value));return value}
export function combinedConcept(j:ConceptJourney){return exportPlan(j.plan,j.layout??undefined)}
// Field kits live with the missions on Playground; Lemuria links there from the mission lists.
export function fieldPath(_id:string):string|null{return null}
export function fieldSelection(id:string|null){return fieldMissions.find(m=>m.id===id)?.id??fieldMissions[0].id}
