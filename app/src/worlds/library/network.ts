// Places in the Lemuria network. A place is listed only with a source, and its standing is said in words.
// 1,111 communities is a long-term vision: it is a number here and never a list.
export const VISION=1111;
/** real: people run it today, with a source. proposal: a named project not yet begun. concept: a digital idea only. demo: made up to show the template. */
export type Standing='real'|'proposal'|'concept'|'demo';
export const STANDING:Readonly<Record<Standing,string>>={real:'Operating community',proposal:'Proposal, not operating',concept:'Digital concept, not operating',demo:'Demo, invented'};
/** What one community brings to join the network. Everything but the first four may still be missing. */
export type Community={id:string;name:string;standing:Standing;source:string;
 /** Region in words. Exact coordinates and parcels stay out of this public site. */region:string;
 terrain:string|null;architecture:string|null;identity:string|null;missions:string|null;assets:string|null;governance:string|null;access:'open'|'members'|'none';
 enter:{to:string;outside?:true}|null};
export const NETWORK:readonly Community[]=[
 {id:'black-mountain',name:'Black Mountain Ranch',standing:'proposal',source:'black-mountain-spatial planning map',region:'Southern California',
  terrain:'5 m elevation tiles from public USGS data',architecture:'Register of structures on this page',identity:'Regenerative ranch and village',missions:'Living Earth campaign',assets:'assets/export/worlds',governance:null,access:'open',enter:{to:'/worlds/living-earth'}},
 {id:'sulphur-mountain',name:'Sulphur Mountain Village',standing:'concept',source:'External concept site listed in the World gallery',region:'Southern California',
  terrain:null,architecture:null,identity:'External digital concept',missions:null,assets:null,governance:null,access:'open',enter:{to:'https://sulphurmountainroad.vercel.app',outside:true}},
];
const PARTS=['terrain','architecture','identity','missions','assets','governance'] as const;
export const missing=(c:Community)=>PARTS.filter(k=>!c[k]);
/** Checks a community record before it may be listed. Returns what is wrong, in words. */
export function problems(c:Community,others:readonly Community[]=[]):string[]{
 const out:string[]=[];
 if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(c.id))out.push('The id must be lower-case words joined by hyphens.');
 if(others.some(o=>o!==c&&o.id===c.id))out.push('The id is taken.');
 if(!c.name.trim()||!c.region.trim())out.push('A name and a region are needed.');
 if(!c.source.trim())out.push('A source is needed.');
 if(!(c.standing in STANDING))out.push('The standing is not known.');
 if(/-?\d{1,3}\.\d{3,}/.test(JSON.stringify(c)))out.push('Exact coordinates do not belong in this public list.');
 if(c.enter&&(c.enter.outside?!/^https:\/\/[a-z0-9.-]+(\/|$)/.test(c.enter.to):!/^\/[a-z0-9/-]*$/.test(c.enter.to)))out.push('The way in must be a page here or an https address.');
 return out;
}
export const operating=(list:readonly Community[]=NETWORK)=>list.filter(c=>c.standing==='real').length;
