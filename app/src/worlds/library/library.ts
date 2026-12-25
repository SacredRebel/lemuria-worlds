// The register of structures (assets/structures.v1.json, written by scripts/structures.mjs) and how it is searched.
import raw from '../../../../assets/structures.v1.json';
import {drawnPath} from '../drawn/drawn-links';
import {residencePath,shortResidenceId} from '../residences/residence-links';
import {resortPath} from '../resort/resort-links';
import {sacredPath,sacredShort} from '../sacred/sacred-links';
import {villagePath,villageShort} from '../village/village-links';

export type Family='residences'|'village'|'drawn'|'sacred'|'resort'|'resonance';
export type Model={id:string;name:string;family:Family;idea?:string;made:string;license:string;size:number[];levels:number;rooms:string[];doorways:number;stairs:number;colliders:number;materials:string[];model:string;sha256:string;triangles:number;walkable:boolean;drawing:string|null;blender:string|null;placed:{record:string;basis:string}[]};
export type Concept={id:string;name:string;category:string;area:string;rooms:number;levels:number;size:number[];model:string|null};
export type StructureRecord={id:string;label:string;type:string;kind:string;area:string;phase:number|null;size:number[]|null;model:string|null;candidates:string[]};
export type Register={schema:string;status:string;totals:{records:number;buildings:number;concepts:number;models:number;walkable:number;conceptsWithModel:number;recordsShowingModel:number;recordsWithCandidateOnly:number;recordsWithNothing:number;blenderMasters:number;approved:number};models:Model[];concepts:Concept[];records:StructureRecord[]};
export const REGISTER=raw as unknown as Register;
export const FAMILIES:Readonly<Record<Family,string>>={residences:'Founders homes',village:'Village',drawn:'From the drawings',sacred:'Sacred geometry',resort:'Resort and healing center',resonance:'Temple of Resonance'};

/** The temple campus has no page of its own: it is walked where it stands, in Living Earth. */
export const walkPath=(m:Pick<Model,'id'|'family'>)=>m.family==='resonance'?'/worlds/living-earth?place='+encodeURIComponent('s-l72-'+m.id.replace(/^l72-06-/,'')):m.family==='residences'?residencePath(shortResidenceId(m.id)):m.family==='village'?villagePath(villageShort(m.id)):m.family==='sacred'?sacredPath(sacredShort(m.id)):m.family==='resort'?resortPath(m.id):drawnPath(m.id);
/** Where the model stands in Living Earth, or null when it has no place there. */
export const landPath=(m:Pick<Model,'placed'>)=>m.placed.length?'/worlds/living-earth?place='+encodeURIComponent(m.placed[0].record):null;
/** What a record or concept really has today. A drawing or a box on the map is never called a building. */
export const stateOf=(r:{model:string|null;candidates?:string[]})=>r.model?'3D model you can walk in':r.candidates?.length?'Box on the map; a drawing may fit it':'Named only';

export type Row={id:string;name:string;what:string;area:string;phase:number|null;state:string;model:string|null};
const words=(t:string)=>t.replace(/_/g,' ');
export const ROWS:readonly Row[]=[
 ...REGISTER.records.map(r=>({id:r.id,name:r.label,what:words(r.type),area:r.area,phase:r.phase,state:stateOf(r),model:r.model})),
 ...REGISTER.concepts.map(c=>({id:c.id,name:c.name,what:words(c.category),area:c.area,phase:null,state:c.model?'3D model you can walk in':'Written concept',model:c.model})),
];
export function find(q:{text:string;area:string;built:boolean}):Row[]{
 const parts=q.text.trim().toLowerCase().split(/\s+/).filter(Boolean);
 return ROWS.filter(r=>(!q.area||r.area===q.area)&&(!q.built||r.model!==null)&&parts.every(p=>(r.id+' '+r.name+' '+r.what).toLowerCase().includes(p)));
}
export const pick=(id:string|null):Model|null=>REGISTER.models.find(m=>m.id===id)??null;
