// How the people of the story look: one body each of Lemuria's people (Nerin shares Tamsin's, with other colours), with a top in their own colour. The land, the talk
// and the Journey all read it from here, so a neighbour is the same person everywhere.
import {defaultLook,type PersonLook} from '../../../avatar-pack/people';
import {PEOPLE,person,type PersonId} from './places';
const TONE:Partial<Record<PersonId,Partial<PersonLook>>>={kofi:{skin:'#573222',hair:'#17120f'},nerin:{skin:'#a86f4c',hair:'#8c8a88'}};
export const lookOf=(id:PersonId):PersonLook=>{const p=person(id);return{...defaultLook(p.look),height:p.height,top:p.colour,...TONE[id]}};
export const NEIGHBOUR_LOOKS=PEOPLE.map(p=>lookOf(p.id));
