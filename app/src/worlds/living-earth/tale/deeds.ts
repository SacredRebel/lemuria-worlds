// What a player has done, worked out from the save each time, so it can never drift from it. Names, not prizes.
import {KEEPS,NEIGHBOURS,SITES,TONES} from './places';
import {CHAMBERS,discovered,DISCOVERIES,SIGHTS} from './arrival';
import {finished,siteStage,toneList,type Tale,type World} from './tale';
import {LESSONS} from './lessons';
import {lineQuests,questsDone,QUESTS} from './quests';
export type Deed={id:string;name:string;how:string;at:(t:Tale,w:World)=>[have:number,need:number]};
const sites=(t:Tale)=>SITES.filter(s=>siteStage(t,s.id)>=3).length,line=(l:Parameters<typeof lineQuests>[0])=>(t:Tale):[number,number]=>[finished(t,l),lineQuests(l).length];
export const DEEDS:readonly Deed[]=[
 {id:'first-word',name:'First word',how:'Meet someone',at:t=>[t.met.length,1]},{id:'all-names',name:'Knows every name',how:'Meet all eight neighbours',at:t=>[NEIGHBOURS.filter(p=>t.met.includes(p.id)).length,8]},
 {id:'one-note',name:'One note',how:'Hear the first note',at:t=>[toneList(t).length,1]},{id:'seven-notes',name:'Seven notes',how:'Hear all seven',at:t=>[toneList(t).length,TONES.length]},
 {id:'songwriter',name:'Songwriter',how:'Put the notes in order',at:t=>[t.song.length?1:0,1]},{id:'the-evening',name:'The evening',how:'Finish The Listening Land',at:line('story')},
 {id:'first-mend',name:'Muddy knees',how:'Mend one place',at:t=>[sites(t),1]},{id:'six-mends',name:'Half the land breathes',how:'Mend six places',at:t=>[sites(t),6]},{id:'all-mends',name:'The land breathes',how:'Mend all twelve',at:t=>[sites(t),SITES.length]},
 {id:'pockets',name:'Full pockets',how:'Find six keepsakes',at:t=>[t.found.length,6]},{id:'museum',name:'A small museum',how:'Find every keepsake',at:t=>[t.found.length,KEEPS.length]},
 {id:'pupil',name:'Pupil',how:'Finish four lessons',at:t=>[t.lessons.length,4]},{id:'scholar',name:'Always a pupil',how:'Finish every lesson',at:t=>[t.lessons.length,LESSONS.length]},
 {id:'giver',name:'Open hands',how:'Give five things away',at:t=>[t.gifts,5]},{id:'friend',name:'Known here',how:'Be a friend to five neighbours',at:t=>[Object.values(t.trust).filter(n=>(n??0)>=2).length,5]},
 {id:'mending-day',name:'Many hands',how:'Hold a mending day',at:t=>[t.parties,1]},{id:'three-days',name:'Everybody comes',how:'Hold three mending days',at:t=>[t.parties,3]},
 {id:'architect',name:'It stands',how:'Build your pavilion',at:t=>[t.pavilion?1:0,1]},{id:'gardener',name:'Green rows',how:'Have six beds growing at once',at:(_t,w)=>[w.garden.beds.filter(b=>b.crop).length,6]},
 {id:'walker',name:'Good shoes',how:'Reach six proposed areas',at:(_t,w)=>[w.areas.length,6]},{id:'naturalist',name:'Quiet eyes',how:'Notice eight kinds of wildlife',at:(_t,w)=>[w.seen.length,8]},
 {id:'arrived',name:'Arrived',how:'Finish Arrival in Lemuria',at:line('arrival')},{id:'seven-rooms',name:'Seven rooms',how:'Step inside all seven chambers',at:t=>[CHAMBERS.filter(c=>t.sights.includes(c)).length,7]},
 {id:'eye',name:'An eye for buildings',how:'Make every architectural discovery',at:t=>[discovered(t.sights),DISCOVERIES.length]},{id:'off-map',name:'Off the map',how:'Find every hidden sanctuary',at:t=>{const h=SIGHTS.filter(s=>s.hidden);return[h.filter(s=>t.sights.includes(s.id)).length,h.length]}},
 {id:'ten',name:'Neighbour',how:'Finish ten quests',at:t=>[questsDone(t),10]},{id:'twenty-five',name:'Keeper',how:'Finish twenty-five quests',at:t=>[questsDone(t),25]},{id:'whole',name:'The whole song',how:'Finish every quest',at:t=>[questsDone(t),QUESTS.length]}];
export const deedDone=(d:Deed,t:Tale,w:World)=>{const[a,b]=d.at(t,w);return a>=b};
export const RANKS=[[0,'Newcomer'],[3,'Neighbour'],[8,'Tender of places'],[16,'Keeper'],[28,'Lantern-bearer']] as const;
/** A word for how far the player has come. It is only a word. */
export function rank(t:Tale){const n=questsDone(t),i=RANKS.reduce((k,[at],j)=>n>=at?j:k,0);return{name:RANKS[i][1],next:RANKS[i+1]?{name:RANKS[i+1][1],more:RANKS[i+1][0]-n}:null}}
