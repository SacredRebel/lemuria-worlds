import type {Bed} from './garden';
export type SeedStage='survey'|'compost'|'mulch'|'water'|'plant'|'observe';
export function eligible(stage:SeedStage,bed:Bed|undefined,slope?:number,channel?:number):boolean;
export function seedCredit(steps:Record<string,string[]>,stage:SeedStage,bed:number):string|null;
