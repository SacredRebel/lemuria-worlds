import {normalizeStyle,type AvatarStyle} from './avatar-style';
export const paths=[{id:'earth',label:'Earth steward',description:'Care for land, water and living systems'},{id:'community',label:'Community builder',description:'Build trust, collaboration and wellbeing'},{id:'creative',label:'Creative catalyst',description:'Share art, ideas and learning'},{id:'technology',label:'Conscious technologist',description:'Build tools that serve life'}] as const;
export type HigherSelf={name:string;skin:string;outfit:string;hair:string;path:typeof paths[number]['id'];style?:AvatarStyle};
export const defaultSelf:HigherSelf={name:'',skin:'#b97a57',outfit:'#176b5b',hair:'#33251d',path:'earth'};
export function validateSelf(v:HigherSelf){return typeof v.name==='string'&&v.name.trim().length>0&&v.name.trim().length<=60&&[v.skin,v.outfit,v.hair].every(x=>/^#[0-9a-f]{6}$/i.test(x))&&paths.some(p=>p.id===v.path)}
export type Position={x:number;z:number};
export function move(p:Position,dx:number,dz:number):Position{return {x:Math.max(-8,Math.min(8,p.x+dx)),z:Math.max(-8,Math.min(8,p.z+dz))}}
export const STORAGE='playground-higher-self-preview-v1';
export function readPreview():HigherSelf{try{const v=JSON.parse(localStorage.getItem(STORAGE)||'null');return v&&validateSelf(v)?{...v,style:normalizeStyle(v.style)}:defaultSelf}catch{return defaultSelf}}

const portalIds=['soil','water','community','technology'];
export function discoverPortal(visited:string[],id:string){return portalIds.includes(id)&&!visited.includes(id)?[...visited,id]:visited}
export function explorerUnlocked(visited:string[]){return portalIds.every(id=>visited.includes(id))}
