// What each picture setting costs. Everything here is a number, so a check or another engine can read it.
export type Quality='low'|'medium'|'high'|'ultra';
export type Profile={texture:512|1024|2048;pixels:number;shadow:number;reach:number;lamps:number;plants:number;trees:number;grass:number;near:number;bloom:boolean;motes:number;anisotropy:number};
/** near: metres at which a building shows every carving. reach: metres covered by sun shadows. trees, plants: metres drawn. */
export const PROFILES:Record<Quality,Profile>={
 low:{texture:512,pixels:1,shadow:0,reach:0,lamps:3,plants:34,trees:360,grass:0,near:34,bloom:false,motes:0,anisotropy:2},
 medium:{texture:1024,pixels:1.25,shadow:1024,reach:60,lamps:5,plants:60,trees:620,grass:2200,near:60,bloom:false,motes:250,anisotropy:4},
 high:{texture:1024,pixels:1.75,shadow:2048,reach:85,lamps:8,plants:95,trees:900,grass:6000,near:95,bloom:true,motes:500,anisotropy:8},
 ultra:{texture:2048,pixels:2,shadow:4096,reach:120,lamps:12,plants:150,trees:1100,grass:12000,near:160,bloom:true,motes:900,anisotropy:16},
};
export const QUALITIES=Object.keys(PROFILES) as Quality[];
export function guess(touch:boolean,cores:number,memory:number|undefined):Quality{if(touch)return cores>=8&&(memory??4)>=6?'medium':'low';return cores>=8?'high':'medium'}
