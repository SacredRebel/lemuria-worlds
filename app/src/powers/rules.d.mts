export type Power={id:string;name:string;group:string;element:string;shape:string;move:string;reach:number;lasts:number;rest:number;touches:string[];does:string;learned:string};
export type Self={energy:number;at:number;last:Record<string,number>;learned:string[]};
export const MOST:number;export const COST:Record<string,number>;export const WORLDS:Record<string,string[]>;export const PACE:Record<string,number>;
export function powerOf(id:string):Power|undefined;
export function newSelf():Self;
export function readSelf(raw:unknown):Self;
export function rested(self:Self,now:number,doing?:string):Self;
export function use(self:Self,wish:{power:string;now:number;world:string;target:string;distance?:number;lent?:string[];doing?:string}):{self:Self;no?:undefined}|{no:string;self?:undefined};
