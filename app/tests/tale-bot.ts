// Plays The Listening Land by its rules alone: does whatever the next step asks, gathers what is missing and rests when
// spots are empty. If a quest could ever get stuck, this says where.
import {bedSpots,nextDay,freshGarden,type SpeciesId} from '../src/worlds/living-earth/garden';
import {KEEPS,PEOPLE,SITES,TAKES,TONES,type Item,type PersonId,type SiteId} from '../src/worlds/living-earth/tale/places';
import {LESSONS,type LessonId} from '../src/worlds/living-earth/tale/lessons';
import {isOpen,nextOf,openQuests,questsDone,QUESTS,tell} from '../src/worlds/living-earth/tale/quests';
import {callParty,CHOICES,COSTS,freshTale,give,LINES,make,mend,recipe,siteStage,take,type Done,type MadeId,type Tale,type TaleEvent,type World} from '../src/worlds/living-earth/tale/tale';
import {RANG,SEATS,SIGHTS} from '../src/worlds/living-earth/tale/arrival';
import {nodeOf,opening,optionsOf} from '../src/worlds/living-earth/tale/talk';
export function bot(pick:number):{tale:Tale;world:World;stuck:string|null;log:string[]}{
 let t=freshTale(),w:World={learned:['move','look'],areas:[],seen:[],day:1,hour:10,garden:freshGarden()};const log:string[]=[];
 const send=(e:TaleEvent|null)=>{const r=tell(t,w,e);t=r.tale;for(const q of r.done)log.push(q.id)};
 const act=(d:Done)=>{t=d.tale;if(d.ok)send(d.event??null);return d.ok};
 const fetch=(i:Item,n:number)=>{for(let k=0;t.pack[i]<n&&k<40;k++){const s=TAKES.find(q=>q.item===i&&!(t.taken.day===w.day&&t.taken.ids.includes(q.id)));if(s)act(take(t,s.id,w.day));else w={...w,day:w.day+1}}};
 const craft=(id:MadeId)=>{for(const[i,n]of Object.entries(recipe(id).needs))fetch(i as Item,n!);return act(make(t,id))};
 const talk=(who:PersonId)=>{if(!t.met.includes(who))t={...t,met:[...t.met,who]};const c={t,w},entry=opening(who,c);let at=entry;for(let i=0;i<12;i++){const o=optionsOf(nodeOf(at,{t,w}),{t,w}),p=o.some(q=>q.choose)?o[pick]:o[i%o.length];if(p.choose)t={...t,choice:{...t.choice,[p.choose[0]]:p.choose[1]}};if(!p.to)break;at=p.to}send({kind:'talk',who,node:entry})};
 const fix=(id:SiteId)=>{const k=SITES.find(s=>s.id===id)!.kind;for(const[i,n]of Object.entries(COSTS[k][siteStage(t,id)]))fetch(i as Item,n!);return act(mend(t,id,w.day))};
 let still=0;
 for(let turn=0;turn<2500;turn++){
  const before=JSON.stringify([t,w.areas,w.seen,w.hour]);
  for(const l of LINES)if(isOpen(t,l))for(const q of openQuests(t).filter(q=>q.line===l)){
   const s=nextOf(t,w,q);if(!s)continue;const id=s.id;
   if(s.talk)talk(s.talk.who);else if(id.startsWith('mend-')){if(!fix(id.slice(5) as SiteId)&&!t.met.includes('idris'))talk('idris');if(!t.met.includes('kofi'))talk('kofi')}
   else if(id.startsWith('learn-')){const k=id.slice(6) as LessonId;t={...t,lessons:LESSONS.map(x=>x.id).filter(x=>x===k||t.lessons.includes(x))};send({kind:'lesson',id:k})}
   else if(id.startsWith('find-')||id==='keeps'){for(const k of KEEPS)if(!t.found.includes(k.id)&&(id==='keeps'||s.where!.includes(k.id))){t={...t,found:[...t.found,k.id]};send({kind:'keep',id:k.id})}}
   else if(id.startsWith('make-'))craft(id.slice(5) as MadeId);else if(id==='herbs')fetch('herb',2);
   else if(id.startsWith('give-')){const who=id.slice(5) as PersonId,k:MadeId=/lantern/i.test(s.text)?'lantern':'tea';craft(k);act(give(t,who,k))}else if(id==='gifts'||id==='known')for(const p of PEOPLE){craft('tea');act(give(t,p.id,'tea'))}
   else if(id==='listen')send({kind:'at',place:'spring'});else if(['plant','water','compost','mulch','harvest'].includes(id))for(let b=0;b<bedSpots.length;b++)send({kind:'garden',act:id as 'plant',bed:b,species:null});
   else if(id==='three')for(const sp of['beans','clover','squash'] as SpeciesId[])send({kind:'garden',act:'plant',bed:0,species:sp});else if(id==='rest'){w={...w,garden:nextDay(w.garden),day:w.day+1};send({kind:'rest'})}
   else if(id==='share')send({kind:'share'});else if(id==='note'||id==='channel')send({kind:'note',topic:'channel'});else if(id==='seen')w={...w,seen:Array.from({length:8},(_,i)=>'kind-'+i)};
   else if(id==='refuge'||id==='areas')w={...w,areas:['area-r',...'abcdefg'.split('').map(x=>'area-'+x)]};else if(id==='design'||id==='redraw'){t={...t,pavilion:{plan:'round',wall:'earth',roof:'living',face:'south',open:2,trim:'gold'}};send({kind:'design'})}
   else if(id==='song'){t={...t,song:TONES.map(x=>x.id)};send({kind:'song'})}else if(id==='dusk')w={...w,hour:18};else if(id==='evening'){t={...t,choice:{...t.choice,promise:CHOICES.promise[pick].id}};send({kind:'evening'})}
   else if(id==='party'||id==='more'){w={...w,day:w.day+1};const at=SITES.find(x=>siteStage(t,x.id)<3);if(at){const r=callParty(t,at.id,w.day);t=r.tale;const m=mend(t,at.id,w.day);t=m.tale;if(m.ok){send({kind:'party',site:at.id});send(m.event!)}}}
   else if(id==='wave')send({kind:'with',what:'wave'});else if(id==='beds')send({kind:'with',what:'bed'});else if(id==='raise')send({kind:'raise'});
   else if(id.startsWith('see-'))t={...t,sights:SIGHTS.map(k=>k.id).filter(k=>t.sights.includes(k)||s.where!.slice(6).split(',').includes(k))};else if(id.startsWith('play-'))t={...t,rang:RANG.filter(k=>t.rang.includes(k)||s.where!.slice(6).split(',').includes(k)||(id==='play-echo'&&k==='echo'))};
   else if(id==='sit-with')send({kind:'sit',seat:'temple',with:true});else if(id.startsWith('sit-')){const at=s.where!.slice(5).split(',')[0];t={...t,sat:SEATS.map(k=>k.id).filter(k=>k===at||t.sat.includes(k))};send({kind:'sit',seat:at,with:false})}
   else if(id==='restore')for(let k=0;k<3;k++)send({kind:'plot',plot:'restore',act:'clear',spot:k});else if(id==='place')for(let k=0;k<3;k++)send({kind:'place'});
   else for(const e of ENTER)send({kind:'enter',...e});
  }
  send(null);if(questsDone(t)===QUESTS.length)break;
  still=JSON.stringify([t,w.areas,w.seen,w.hour])===before?still+1:0;if(still>3)return{tale:t,world:w,stuck:openQuests(t).map(q=>q.id+': '+nextOf(t,w,q)?.id).join(', '),log};
 }
 // What is left for a completed game: the places, days and things no quest insists on.
 for(const s of SITES)for(let i=0;i<4&&siteStage(t,s.id)<3;i++)fix(s.id);t={...t,found:KEEPS.map(k=>k.id),sights:SIGHTS.map(s=>s.id),lessons:LESSONS.map(l=>l.id),parties:Math.max(3,t.parties)};w={...w,garden:{...w.garden,beds:w.garden.beds.map(b=>({...b,crop:'clover' as const}))}};
 return{tale:t,world:w,stuck:questsDone(t)===QUESTS.length?null:'ran out of turns',log};
}
const ENTER=[['b115','village-03-shop-row','village'],['b116','village-03-shop-row','village'],['s-l63-ce-05','l63-ce-05-library-rotunda','sacred'],['s-l63-ag-05','l63-ag-05-food-forest-field-station','sacred'],['resort-l63-wr-01-thermal-bath-house','l63-wr-01-thermal-bath-house','resort'],['b001','residence-06-stone-tower','residences'],['b004','residence-09-earth-berm','residences'],['s-l63-sg-01','l63-sg-01-octave-hearth-house','sacred'],['s-l63-ce-06','l63-ce-06-community-kitchen-and-food-hall','sacred']].map(([place,model,folder])=>({place,model,folder}));
