// Every building of Lemuria in one collection, the rows of Map, Places. Data: the register (assets/structures.v1.json) for the
// five families it holds, and the estates' and Masterworks' own manifests for theirs. Nothing is invented or placed here.
import {useEffect,useState} from 'react';
import {FAMILIES as REGISTER_FAMILIES,REGISTER,landPath,walkPath} from '../../worlds/library/library';
import {estatePath} from '../../worlds/estates/estate-links';
import {ROOT as MASTERWORKS,type Manifest as SpacesManifest} from '../../worlds/masterworks/spaces';

export type Kind='residences'|'estates'|'village'|'resort'|'drawn'|'sacred'|'masterworks'|'resonance';
export type PlaceItem={id:string;name:string;kind:Kind;line:string;size:number[];levels:number;rooms:string[];materials:string[];walk:string;land:string|null;picture?:string};
/** The filter row: one chip per family, in the order a visitor meets them. Each old collection page is one of these. */
export const KINDS:{id:Kind;label:string;page:string}[]=[
 {id:'residences',label:'Homes',page:'/worlds/residences'},{id:'estates',label:'Estates',page:'/worlds/estates'},
 {id:'village',label:'Village',page:'/worlds/village'},{id:'resort',label:'Resort',page:'/worlds/resort'},
 {id:'sacred',label:'Sacred & civic',page:'/worlds/sacred'},{id:'resonance',label:'Temple',page:'/worlds/living-earth'},{id:'masterworks',label:'Masterworks',page:'/worlds/masterworks'},
 {id:'drawn',label:'From drawings',page:'/worlds/drawn'},
];
/** One line each family keeps for the note it used to print on its own page. Shown once, behind the chip. */
export const STANDING='Concept designs for the Black Mountain Ranch proposal. Not surveyed, engineered, permitted, approved or built, and not entitled. Places on the land are our own candidates, awaiting approval.';

const firstSentence=(t?:string|null)=>(t??'').split(/(?<=\.)\s/)[0];
/** The five families of the register, as they are bundled with the game. */
export const REGISTERED:PlaceItem[]=REGISTER.models.map(m=>({id:m.id,name:m.name,kind:m.family,line:firstSentence(m.idea)||REGISTER_FAMILIES[m.family],size:m.size,levels:m.levels,rooms:m.rooms,materials:m.materials,walk:walkPath(m),land:landPath(m)}));

type EstateManifest={assets:{id:string;name:string;lod:number|string;idea?:string;floors?:number;roomNames?:string[];materials?:{name:string}[];footprint?:{width:number;depth:number;height:number}}[]};
export function estateItems(m:EstateManifest):PlaceItem[]{
 return m.assets.filter(a=>Number(a.lod)===0).map(a=>({id:a.id,name:a.name,kind:'estates' as const,line:firstSentence(a.idea),size:a.footprint?[a.footprint.width,a.footprint.depth,a.footprint.height]:[],levels:a.floors??1,rooms:a.roomNames??[],materials:(a.materials??[]).map(x=>x.name),walk:estatePath(a.id),land:null}));
}
export function spaceItems(m:SpacesManifest):PlaceItem[]{
 return m.spaces.map(s=>({id:s.slug,name:s.name,kind:'masterworks' as const,line:firstSentence(s.idea),size:[...(s.extent_m??[]),s.top_m].filter(n=>typeof n==='number'),levels:1,rooms:(s.rooms??[]).map(r=>r.name),materials:[],walk:'/worlds/masterworks?space='+encodeURIComponent(s.slug),land:null,picture:MASTERWORKS+s.slug+'-section.svg'}));
}

/** The estates and the Masterworks load their own lists; the rest is already here. */
export function useAll(){
 const [extra,setExtra]=useState<{estates?:PlaceItem[];spaces?:PlaceItem[]}>({});
 useEffect(()=>{let live=true;
  const get=(url:string)=>fetch(url).then(r=>r.ok?r.json():Promise.reject(r.status));
  get('/worlds/estates/manifest.json').then(m=>{if(live)setExtra(e=>({...e,estates:estateItems(m)}))},()=>{if(live)setExtra(e=>({...e,estates:[]}))});
  get(MASTERWORKS+'manifest.json').then(m=>{if(live)setExtra(e=>({...e,spaces:spaceItems(m)}))},()=>{if(live)setExtra(e=>({...e,spaces:[]}))});
  return()=>{live=false}},[]);
 return {items:[...REGISTERED,...(extra.estates??[]),...(extra.spaces??[])],loading:!extra.estates||!extra.spaces};
}

/** A picture of the building's own size: its footprint and height, drawn to scale against a 2 m person. */
export function Massing({item}:{item:PlaceItem}){
 if(item.picture)return <img className="pl-pic" src={item.picture} alt="" loading="lazy"/>;
 const [w=10,d=10,h=4]=item.size,k=Math.min(110/(w+d*.6),70/(h+d*.35)),W=w*k,D=d*.6*k,H=h*k,x=20,y=100;
 return <svg className="pl-pic" viewBox="0 0 160 120" aria-hidden="true" data-kind={item.kind}>
  <path d={`M${x} ${y}h${W}l${D} ${-D*.55}h${-W}z`} className="pl-floor"/>
  <path d={`M${x} ${y}v${-H}h${W}v${H}z`} className="pl-front"/>
  <path d={`M${x+W} ${y}v${-H}l${D} ${-D*.55}v${H}z`} className="pl-side"/>
  <path d={`M${x} ${y-H}h${W}l${D} ${-D*.55}h${-W}z`} className="pl-roof"/>
  <rect x={x+W+D+6} y={y-2*k-D*.55} width={Math.max(1.5,.5*k)} height={2*k} rx="1" className="pl-person"/>
 </svg>;
}


