// Audit the actual generated masterplan, never a replacement scene.
// Run from app after npm run assets && npm run build: node scripts/district-life-audit.mjs
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {createPopulation,intention,nearbyResidents,WALK_SPEED} from '../src/worlds/living-earth/kit/district-life.mjs';
const file=resolve(process.argv[2]??'dist/worlds/living-earth/world.json'),raw=JSON.parse(readFileSync(file,'utf8'));
if(!raw.masterplan?.districts?.length||!raw.ways?.paths?.length)throw Error('Missing actual generated masterplan/ways');
const world={...raw,buildings:[...raw.buildings,...(raw.yard??[]),...(raw.resort??[]),...(raw.estates??[])]};
const p=createPopulation(world),errors=[];
for(const r of p.residents){
 for(let i=0;i<2400;i++){const h=i/100,s=intention(r,h),t=intention(r,h+.01);
 if(!Number.isFinite(s.x)||!Number.isFinite(s.z)||Math.abs(s.distance-t.distance)>WALK_SPEED*.4+1e-7){errors.push(r.id+' invalid speed/position');break}
 if(nearbyResidents(p.residents,h,s,false).length>3||nearbyResidents(p.residents,h,s,true).length>6){errors.push(r.id+' over budget');break}}
}
const report={kind:'game-data audit only; not runtime',districts:world.masterplan.districts.length,paths:world.ways.paths.length,bridges:world.ways.bridges.length,nodes:p.nodes,residents:p.residents.map(r=>({id:r.id,district:r.district,role:r.role,routeMetres:r.route.length})),skipped:p.skipped,foodRouteMetres:p.foodRoute?.length??null,errors};
mkdirSync('test-results/district-life',{recursive:true});writeFileSync('test-results/district-life/audit.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
if(!p.residents.length||!p.foodRoute||errors.length)process.exitCode=1;
