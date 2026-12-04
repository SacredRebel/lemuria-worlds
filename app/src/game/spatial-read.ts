// Provider-neutral public concept contract. NOT HSML or HSTP wire format.
import full from "./data/spatial-concept-graph.v1.json";
import pilot from "./data/spatial-web-pilot.v1.json";
export type EntityType="place_concept"|"development_phase"|"program_concept"|"mission_reference";
export type RelationType="has_proposed_phase"|"includes_concept"|"related_draft_mission";
export type ConceptEntity={id:string;type:EntityType;name:string;source:string;geometry?:null};
export type ConceptEdge={from:string;relation:RelationType;to:string};
export type ConceptGraph={schemaVersion:1;format:"lemuria-concept-graph-v1";compliance:string;status:"proposed";entities:ConceptEntity[];relationships:ConceptEdge[];restrictions:string[]};
const allowedFields=(o:object,keys:string[])=>Object.keys(o).every(k=>keys.includes(k));
const shape:Record<RelationType,[EntityType,EntityType]>={has_proposed_phase:["place_concept","development_phase"],includes_concept:["development_phase","program_concept"],related_draft_mission:["program_concept","mission_reference"]};
const prefixes:Record<EntityType,string>={place_concept:"bmr",development_phase:"phase:",program_concept:"program:",mission_reference:"mission:"};
export function validateConceptGraph(value:unknown):ConceptGraph{
 if(!value||typeof value!=="object")throw Error("Invalid graph");
 const g=value as ConceptGraph;
 if(!allowedFields(g,["schemaVersion","format","compliance","status","entities","relationships","restrictions"])||g.schemaVersion!==1||g.format!=="lemuria-concept-graph-v1"||g.status!=="proposed"||g.compliance!=="not an HSML implementation or certification"||!Array.isArray(g.entities)||!Array.isArray(g.relationships)||!Array.isArray(g.restrictions)||g.restrictions.some(r=>typeof r!=="string"))throw Error("Invalid concept envelope");
 if(g.entities.length>500||g.relationships.length>2000)throw Error("Graph limits exceeded");
 const byId=new Map<string,ConceptEntity>();
 for(const e of g.entities){
 if(!e||typeof e!=="object"||!allowedFields(e,["id","type","name","source","geometry"])||!Object.prototype.hasOwnProperty.call(prefixes,e.type)||typeof e.id!=="string"||! /^[a-z0-9:-]{1,80}$/.test(e.id)||!(e.type==="place_concept"?e.id==="bmr":e.id.startsWith(prefixes[e.type]))||typeof e.name!=="string"||!e.name.trim()||e.name.length>200||!["masterplan.v1","mission-seed.v3"].includes(e.source)||(e.geometry!==undefined&&e.geometry!==null)||byId.has(e.id))throw Error("Invalid or duplicate entity");
 byId.set(e.id,e);
 }
 const seen=new Set<string>();
 for(const e of g.relationships){
 if(!e||typeof e!=="object"||!allowedFields(e,["from","relation","to"])||!Object.prototype.hasOwnProperty.call(shape,e.relation)||!byId.has(e.from)||!byId.has(e.to))throw Error("Invalid edge");
 const [a,b]=shape[e.relation];if(byId.get(e.from)!.type!==a||byId.get(e.to)!.type!==b)throw Error("Invalid relation types");
 const key=JSON.stringify([e.from,e.relation,e.to]);if(seen.has(key))throw Error("Duplicate edge");seen.add(key);
 }
 return g;
}
export interface SpatialReadAdapter{
 readonly mode:"local_concept"|"verified_sandbox";
 getGraph():Promise<ConceptGraph>;
 getRelated(id:string):Promise<ConceptEntity[]>;
}
// Only checked-in public content is used. No external credentials, remote requests or writes.
export function createLocalConceptAdapter(value:unknown=full):SpatialReadAdapter{
 const graph=validateConceptGraph(value);
 return {mode:"local_concept",async getGraph(){return structuredClone(graph)},async getRelated(id){const related=new Set(graph.relationships.filter(r=>r.from===id).map(r=>r.to));return structuredClone(graph.entities.filter(e=>related.has(e.id)))}};
}
export const pilotGraph=()=>validateConceptGraph(pilot);
export const exportPilotJson=()=>JSON.stringify(pilotGraph(),null,2)+"\n";

// Provider adapter is injected by the authorized technical partner. No assumed SDK or remote URL.
export interface SpatialSandboxTransport{getConceptGraph():Promise<unknown>;getRelatedConcepts(id:string):Promise<unknown>}
export async function createVerifiedSandboxAdapter(transport:SpatialSandboxTransport,expected:ConceptGraph=pilotGraph()):Promise<SpatialReadAdapter>{
 const canonical=validateConceptGraph(expected);const exact=(a:ConceptGraph,b:ConceptGraph)=>{const normalize=(g:ConceptGraph)=>JSON.stringify({entities:g.entities.map(e=>[e.id,e.type,e.name,e.source,e.geometry??null]).sort((a,b)=>String(a[0]).localeCompare(String(b[0]))),relationships:g.relationships.map(r=>[r.from,r.relation,r.to]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))),restrictions:[...g.restrictions].sort()});return normalize(a)===normalize(b)};
 const graph=validateConceptGraph(await transport.getConceptGraph());if(!exact(graph,canonical))throw Error('Sandbox graph differs from approved pilot');
 return {mode:'verified_sandbox',async getGraph(){const next=validateConceptGraph(await transport.getConceptGraph());if(!exact(next,canonical))throw Error('Sandbox graph differs from approved pilot');return structuredClone(next)},async getRelated(id){if(!canonical.entities.some(e=>e.id===id))throw Error('Unknown concept ID');const related=canonical.relationships.filter(e=>e.from===id).map(e=>e.to);const expectedEntities=canonical.entities.filter(e=>related.includes(e.id));const received=await transport.getRelatedConcepts(id);if(!Array.isArray(received)||received.length!==expectedEntities.length)throw Error('Sandbox related entities mismatch');const check=validateConceptGraph({...canonical,entities:received,relationships:[]});const a=JSON.stringify(check.entities.map(e=>[e.id,e.type,e.name,e.source,e.geometry??null]).sort());const b=JSON.stringify(expectedEntities.map(e=>[e.id,e.type,e.name,e.source,e.geometry??null]).sort());if(a!==b)throw Error('Sandbox related entities mismatch');return structuredClone(check.entities)}};
}
