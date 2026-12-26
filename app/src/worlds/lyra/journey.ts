// The rules of the story: which quest is open, what a step still wants, and what is kept. Pure, and the only writer of progress.
import {NPCS,QUESTS,SIDES,TABLETS,FORMS,DYES,isPeople,ringsOf,type PeopleId,type Quest,type Step} from './story';
import {REALMS,isRealm,type RealmId} from './plan';
export const SAVE_KEY='lemuria:lyra:v1';
export const QUALITY=['auto','mobile','desktop','ultra','cinematic'] as const;export type Quality=typeof QUALITY[number];
export type Settings={quality:Quality;volume:number;music:number;look:number;invert:boolean;calm:boolean;fps:boolean};
export type Save={v:1;/** How many quests of the story are done. */done:number;step:number;/** Parts of the open step already done. */marks:number[];side:Record<string,{step:number;marks:number[];done:boolean}>;read:string[];
 realm:RealmId;at:{x:number;y:number;z:number;yaw:number}|null;form:PeopleId;dye:number;rooms:number[];settings:Settings};
export const ROOM_SPOTS=9;
/** Things for the sanctuary; `after` keys open them. */
export const THINGS=[{id:'',name:'nothing',after:0},{id:'brazier',name:'a lamp',after:0},{id:'palm-1',name:'a palm',after:0},{id:'bench',name:'a bench',after:0},{id:'crystals',name:'crystals',after:1},{id:'armillary',name:'an armillary',after:1},{id:'bush',name:'a fern',after:2},{id:'planter',name:'a planter',after:2},{id:'column',name:'a column',after:3},{id:'pyramid-small',name:'a small pyramid',after:4},{id:'gate',name:'a ring of light',after:6}] as const;
export const freshSave=():Save=>({v:1,done:0,step:0,marks:[],side:{},read:[],realm:'aurelia',at:null,form:'lyran',dye:0,rooms:Array(ROOM_SPOTS).fill(0),settings:{quality:'auto',volume:.8,music:.7,look:1,invert:false,calm:false,fps:false}});
const int=(v:unknown,lo:number,hi:number,or:number)=>Number.isInteger(v)&&(v as number)>=lo&&(v as number)<=hi?v as number:or,num=(v:unknown,lo:number,hi:number,or:number)=>typeof v==='number'&&Number.isFinite(v)?Math.min(hi,Math.max(lo,v)):or,rec=(v:unknown)=>v&&typeof v==='object'&&!Array.isArray(v)?v as Record<string,unknown>:{};
const marksOf=(v:unknown,s:Step|undefined)=>s&&Array.isArray(v)?[...new Set(v.filter(n=>Number.isInteger(n)&&n>=0&&n<parts(s)))] as number[]:[];
/** Reads what a browser kept. Whatever does not fit is left out; nothing in a save can open what was not earned in order. */
export function readSave(raw:string|null):Save{
 const f=freshSave();let o:Record<string,unknown>;try{o=rec(JSON.parse(raw??''))}catch{return f}if(o.v!==1)return f;
 f.done=int(o.done,0,QUESTS.length,0);const q=QUESTS[f.done];f.step=q?int(o.step,0,q.steps.length-1,0):0;f.marks=marksOf(o.marks,q?.steps[f.step]);
 const s=rec(o.side);for(const q of SIDES){const v=rec(s[q.id]);if(!s[q.id])continue;const step=int(v.step,0,q.steps.length-1,0);f.side[q.id]={step,marks:marksOf(v.marks,q.steps[step]),done:v.done===true}}
 if(Array.isArray(o.read))f.read=TABLETS.map(t=>t.id).filter(t=>(o.read as unknown[]).includes(t));
 const keys=keysOf(f);if(isRealm(o.realm)&&realmOpen(f,o.realm))f.realm=o.realm;const a=rec(o.at);if([a.x,a.y,a.z,a.yaw].every(n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<1e4)&&o.realm===f.realm)f.at={x:a.x as number,y:a.y as number,z:a.z as number,yaw:a.yaw as number};
 if(isPeople(o.form)&&FORMS[o.form].after<=keys)f.form=o.form;f.dye=int(o.dye,0,DYES.length-1,0);if(Array.isArray(o.rooms))f.rooms=f.rooms.map((_,i)=>{const n=int((o.rooms as unknown[])[i],0,THINGS.length-1,0);return THINGS[n].after<=keys?n:0});
 const t=rec(o.settings);f.settings={quality:QUALITY.includes(t.quality as Quality)?t.quality as Quality:'auto',volume:num(t.volume,0,1,.8),music:num(t.music,0,1,.7),look:num(t.look,.3,2.5,1),invert:t.invert===true,calm:t.calm===true,fps:t.fps===true};return f;
}
/** Keys in hand: one for every finished quest that ends in one. */
export const keysOf=(s:Pick<Save,'done'>)=>QUESTS.slice(0,s.done).filter(q=>q.key!==undefined).length;
/** A world opens with the key before it, and never closes again. */
export const realmOpen=(s:Pick<Save,'done'>,r:RealmId)=>REALMS.indexOf(r)<=keysOf(s);
/** Wings are lent in the Aerie, and kept afterwards in every world but the walled capital. */
export const canFly=(s:Save,r:RealmId)=>r==='aerie'||(r!=='aurelia'&&keysOf(s)>=4);
/** How many separate things a step wants. */
export function parts(s:Step):number{return s.kind==='touch'?s.spots.length:s.kind==='song'?s.tune.length:s.kind==='rings'?ringsOf(s).length:s.kind==='place'?s.n:1}
export type Deed={do:'talk';who:string}|{do:'reach';step:string}|{do:'touch';step:string;i:number}|{do:'note';step:string;i:number}|{do:'dials';step:string;set:readonly number[]}|{do:'ring';step:string;i:number}|{do:'gate';to:RealmId}|{do:'pair'}|{do:'form'}|{do:'placed';n:number};
export type News={quest:Quest;/** The step that was just finished, if any. */step?:Step;part?:number;wrong?:boolean;done?:boolean;key?:number};
export class Journey{
 constructor(readonly save:Save,private changed:()=>void=()=>{}){}
 get keys(){return keysOf(this.save)}
 /** The open quest of the story, or null when all is told. */
 get main():Quest|null{return QUESTS[this.save.done]??null}
 get step():Step|null{return this.main?.steps[this.save.step]??null}
 side(id:string){return this.save.side[id]??{step:0,marks:[],done:false}}
 /** Every step that can be worked on now: the story's first, then the open side quests'. */
 open():{quest:Quest;step:Step;marks:readonly number[]}[]{const l=[] as {quest:Quest;step:Step;marks:readonly number[]}[],m=this.main,s=this.step;if(m&&s)l.push({quest:m,step:s,marks:this.save.marks});for(const q of SIDES){const d=this.side(q.id);if(!d.done)l.push({quest:q,step:q.steps[d.step],marks:d.marks})}return l}
 /** Tells the story what a player did. Answers with what changed, or null when nothing asked for it. */
 tell(d:Deed):News|null{for(const o of this.open()){const n=this.weigh(o,d);if(n){this.changed();return n}}return null}
 private weigh({quest,step:s,marks}:{quest:Quest;step:Step;marks:readonly number[]},d:Deed):News|null{
  const whole=()=>this.finish(quest,s);
  if(d.do==='talk')return s.kind==='talk'&&s.who===d.who?whole():null;if(d.do==='gate')return s.kind==='gate'&&s.to===d.to?whole():null;if(d.do==='pair')return s.kind==='pair'?whole():null;if(d.do==='form')return s.kind==='form'?whole():null;if(d.do==='placed')return s.kind==='place'&&d.n>=s.n?whole():null;
  if(d.step!==s.id)return null;if(d.do==='reach')return s.kind==='go'?whole():null;
  if(d.do==='dials')return s.kind==='dials'&&s.want.length===d.set.length&&s.want.every((w,i)=>w===d.set[i])?whole():null;
  const add=(i:number)=>{const n=[...marks,i];this.put(quest,n);return n.length>=parts(s)?{...whole(),part:i}:{quest,part:i}};
  if(d.do==='touch')return s.kind==='touch'&&d.i>=0&&d.i<s.spots.length&&!marks.includes(d.i)?add(d.i):null;
  if(d.do==='ring')return s.kind==='rings'&&d.i===marks.length?add(d.i):null;
  if(d.do==='note'&&s.kind==='song'){if(s.tune[marks.length]===d.i)return add(marks.length);this.put(quest,[]);return{quest,wrong:true}}
  return null;
 }
 private put(q:Quest,marks:number[]){if(q.chapter>=0)this.save.marks=marks;else this.save.side[q.id]={...this.side(q.id),marks}}
 private finish(q:Quest,s:Step):News{
  if(q.chapter<0){const d=this.side(q.id),last=d.step+1>=q.steps.length;this.save.side[q.id]=last?{step:d.step,marks:[],done:true}:{step:d.step+1,marks:[],done:false};return{quest:q,step:s,done:last}}
  this.save.marks=[];if(this.save.step+1<q.steps.length){this.save.step++;return{quest:q,step:s}}this.save.done++;this.save.step=0;return{quest:q,step:s,done:true,key:q.key};
 }
 read(id:string){if(this.save.read.includes(id)||!TABLETS.some(t=>t.id===id))return false;this.save.read.push(id);this.changed();return true}
}
export const sayers=new Set(NPCS.map(n=>n.id));
