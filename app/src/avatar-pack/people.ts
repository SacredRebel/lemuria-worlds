// Lemuria's people: ten adults made from Microsoft Rocketbox originals (MIT) by scripts/assets/rocketbox-people.mjs, and
// how a player dresses one. Generic library characters, never a likeness of a member.
import {GLTFLoader,type GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import manifest from './data/people.v1.json';
import {isWay,WAYS} from './ways';

export type Sex='masculine'|'feminine';
export type Person={id:string;label:string;sex:Sex;height:number};
export const people:readonly Person[]=manifest.people.map(({id,label,sex,height})=>({id,label,sex:sex as Sex,height}));
/** The teachers of the city (worlds/city/teachers.ts): bodies of their own, never to be worn by a player. */
const teachers:readonly Person[]=[['jesus',1.8],['buddha',1.76],['krishna',1.74],['laotzu',1.7],['moses',1.84],['mary',1.66]].map(([id,height])=>({id:id as string,label:id as string,sex:id==='mary'?'feminine':'masculine',height:height as number}));
export const bodyOf=(id:unknown):Person|undefined=>personOf(id)??teachers.find(p=>p.id===id);
export const personOf=(id:unknown):Person|undefined=>people.find(p=>p.id===id);

/** How a person is dressed and built. Colours are #rrggbb; null keeps the original. Nothing here describes a real face. */
export type PersonLook={id:string;height:number;/** -0.6 slim .. 1 heavy */build:number;skin:string|null;hair:string|null;top:string|null;bottom:string|null;/** The way of moving (ways.ts), where it is not the normal one. */way?:string};
export const lookLimits={height:[1.5,2],build:[-.6,1]} as const;
export const defaultLook=(id:string):PersonLook=>({id,height:personOf(id)?.height??1.75,build:0,skin:null,hair:null,top:null,bottom:null});
const COLOR=/^#[0-9a-f]{6}$/;
/** Reads a look from storage or from another traveller: everything is checked, and anything else gives null. */
export function parseLook(v:unknown):PersonLook|null{
 if(!v||typeof v!=='object'||Array.isArray(v))return null;const o=v as Record<string,unknown>;if(!personOf(o.id))return null;
 const num=(k:'height'|'build')=>{const n=o[k],[lo,hi]=lookLimits[k];return typeof n==='number'&&n>=lo&&n<=hi?n:null},color=(k:string)=>o[k]===null||(typeof o[k]==='string'&&COLOR.test(o[k] as string));
 const height=num('height'),build=num('build');if(height===null||build===null||!['skin','hair','top','bottom'].every(color))return null;
 return{id:o.id as string,height,build,skin:o.skin as string|null,hair:o.hair as string|null,top:o.top as string|null,bottom:o.bottom as string|null,...(isWay(o.way)&&o.way!==WAYS[0].id?{way:o.way}:{})};
}
export const tones={
 skin:['#f1cdb4','#e0ac8a','#c98f6b','#a86f4c','#7f4e34','#573222','#3b2219'],
 hair:['#17120f','#3a251a','#6b4226','#a3672f','#d0a868','#8c8a88','#dcd9d4','#7a2f1d'],
 cloth:['#e9e2d2','#c9b48a','#a8553b','#7a8f6a','#3f6f63','#4a5a7c','#6c4a6a','#2f2f33'],
} as const;

const KEY='lemuria-person-look-v1',listeners=new Set<()=>void>();let current:PersonLook|null|undefined;
export function readPersonLook():PersonLook|null{if(current===undefined){try{current=parseLook(JSON.parse(localStorage.getItem(KEY)??'null'))}catch{current=null}}return current??null}
export function savePersonLook(l:PersonLook){current=l;try{localStorage.setItem(KEY,JSON.stringify(l))}catch{/* lasts for this visit */}listeners.forEach(f=>f())}
export const watchPersonLook=(f:()=>void)=>{listeners.add(f);return()=>{listeners.delete(f)}};
/** The saved look when it belongs to this body, else the body as it comes. */
export const lookFor=(id:string)=>{const l=readPersonLook();return l?.id===id?l:defaultLook(id)};

const loads=new Map<string,Promise<GLTF>>();
export const personUrl=(id:string,kind:'near'|'far')=>`/assets/${personOf(id)?'people':'teachers'}/${id}${kind==='far'?'-far':''}.glb`;
/** Shared by everyone who wears this person: never dispose what it returns. */
export function loadPerson(id:string,kind:'near'|'far'):Promise<GLTF>{
 const url=personUrl(id,kind);let p=loads.get(url);
 if(!p){p=new GLTFLoader().loadAsync(url);p.catch(()=>loads.delete(url));loads.set(url,p)}return p;
}
