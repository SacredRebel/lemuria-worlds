// The Listening Land: one story in twelve quests, and ten destination lines. Every quest is met by things the player
// really does in the world. An original story told in a game: not history, not anyone's tradition, not a claim about
// this land. Nothing in it can be bought, and nothing in it is worth anything outside it.
import type {LineId,PersonId,SiteId,KeepId} from './places';
import {finished,siteStage,type Quest,type Tale,type TaleEvent,type TaleStep,type World,type MadeId} from './tale';
import type {LessonId} from './lessons';
import {ARRIVAL_QUESTS,TOGETHER_SIT} from './arrival-quests';

export const STORY='The Listening Land';
const talk=(who:PersonId,node:string,text:string,last=true):TaleStep=>({id:'talk-'+node,text,need:1,where:'who:'+who,last,talk:{who,node},on:e=>e.kind==='talk'&&e.node===node?'said':null});
const mend=(s:SiteId,n:number,text:string):TaleStep=>({id:'mend-'+s,text,need:n,where:'site:'+s,have:t=>siteStage(t,s)});
const learn=(l:LessonId,text:string):TaleStep=>({id:'learn-'+l,text,need:1,where:'lesson:'+l,have:t=>t.lessons.includes(l)?1:0});
const find=(text:string,...k:KeepId[]):TaleStep=>({id:'find-'+k[0],text,need:k.length,where:'keep:'+k.join(','),have:t=>k.filter(i=>t.found.includes(i)).length});
const garden=(act:'plant'|'water'|'compost'|'mulch'|'harvest',need:number,text:string):TaleStep=>({id:act,text,need,where:'garden',on:e=>e.kind==='garden'&&e.act===act?'bed-'+e.bed:null});
const made=(id:MadeId,need:number,text:string,where:string|null=null):TaleStep=>({id:'make-'+id,text,need,where,on:e=>e.kind==='make'&&e.id===id?'made':null});
const give=(id:MadeId,who:PersonId,text:string):TaleStep=>({id:'give-'+who,text,need:1,where:'who:'+who,on:e=>e.kind==='give'&&e.who===who&&e.id===id?'given':null});
const enter=(id:string,test:(e:Extract<TaleEvent,{kind:'enter'}>)=>string|null,need:number,text:string,where:string):TaleStep=>({id,text,need,where,on:e=>e.kind==='enter'?test(e):null});

export const QUESTS:readonly Quest[]=[
 // ---- The story ----
 {id:'quiet-spring',line:'story',title:'The quiet spring',by:'oriel',why:'Someone is waiting by the path, and has clearly been waiting for you.',learned:'You arrived with empty hands. That turned out to be useful.',steps:[
  {id:'walk',text:'Walk a few steps and look around',need:2,where:null,/* whoever has already walked up to Oriel needs no lesson */have:(t,w)=>t.met.includes('oriel')?2:['move','look'].filter(i=>w.learned.includes(i)).length},
  talk('oriel','o-hello','Talk to Oriel, by the path',false),
  {id:'listen',text:'Go and listen at the quiet spring',need:1,where:'site:spring',on:e=>e.kind==='at'&&e.place==='spring'?'heard':null,last:true},
  talk('oriel','o-spring','Tell Oriel what you heard')]},
 {id:'ground-remembers',line:'story',title:'What the ground remembers',by:'idris',why:'Idris says the spring did not stop. It was covered up, one dry day at a time.',learned:'Soil holds the first note: what holds us up.',steps:[
  talk('idris','i-hello','Talk to Idris, beside the garden',false),
  garden('compost',2,'Feed two garden beds with compost'),garden('plant',2,'Plant two beds'),garden('water',2,'Water two beds'),
  mend('spring',1,'Clear the silt from the spring'),talk('idris','i-soil','Go back to Idris')]},
 {id:'something-warm',line:'story',title:'Something warm',by:'wren',why:'Wren will not discuss an empty spring with an empty cup.',learned:'The table is the second note: what we share.',steps:[
  talk('wren','w-hello','Talk to Wren, at the commons',false),
  {id:'herbs',text:'Pick herbs in open, sunny ground',need:1,where:'take:herb',on:e=>e.kind==='take'&&e.item==='herb'?'picked':null,have:t=>t.pack.herb>=2||t.made.tea>0?1:0},
  made('tea',1,'Make herb tea, in your Pack'),give('tea','oriel','Bring the tea to Oriel'),talk('wren','w-tea','Tell Wren how it went')]},
 {id:'good-tools',line:'story',title:'Good tools',by:'kofi',why:'The ring of stones needs lifting. Kofi has the lever, and one condition.',learned:'The hand is the third note: what we mend.',steps:[
  talk('kofi','k-hello','Find Kofi at the Makers’ Barn',false),learn('raise-frame','Raise a practice frame, in the right order'),mend('yard',3,'Mend the hard ground of the barn yard'),talk('kofi','k-hand','Show Kofi the yard')]},
 {id:'water-waits',line:'story',title:'Where the water waits',by:'tamsin',why:'The spring is fed by the same rain as the lake. Tamsin knows the way it takes.',learned:'Water is the fourth note: what passes through.',steps:[
  talk('tamsin','t-hello','Find Tamsin on the shore of the Lake',false),mend('inlet',3,'Open the lake inlet again'),talk('tamsin','t-water','Stand with Tamsin at the water')]},
 {id:'dry-week',line:'story',title:'The dry week',by:'oriel',why:'It has not rained. There is enough water for one thing at a time, and three people have an opinion.',learned:'There was no wrong answer. There was only a price, and you said it out loud.',steps:[
  talk('oriel','o-dry','Talk to Oriel about the dry week',false),talk('idris','i-dry','Hear what Idris thinks',false),talk('wren','w-dry','Hear what Wren thinks',false),
  mend('spring',2,'Set the spring’s ring of stones'),talk('oriel','o-choose','Tell Oriel what you think')]},
 {id:'slower',line:'story',title:'Slower than you think',by:'sol',why:'You have been carrying stones for days. Sol has noticed.',learned:'Breath is the fifth note: what we let rest.',steps:[
  talk('sol','s-hello','Find Sol at the Movement Hall',false),learn('slow-breath','Sit with the slow circle'),mend('path',3,'Mend the barefoot path'),talk('sol','s-breath','Walk back to Sol')]},
 {id:'everyone-a-library',line:'story',title:'Everyone is a library',by:'maren',why:'Maren has read everything about springs, and says the books are missing a page.',learned:'The mind is the sixth note: what we pass on.',steps:[
  talk('maren','m-hello','Find Maren at the Learning Commons',false),learn('forest-talk','Join the lesson on the chalk forest'),find('Find the pocket slate near the Learning Commons','slate'),
  {id:'note',text:'Take one field note outdoors',need:1,where:null,on:e=>e.kind==='note'?'noted':null},talk('maren','m-mind','Teach Maren what you noticed')]},
 {id:'roof-that-listens',line:'story',title:'A roof that listens',by:'anouk',why:'Anouk will not draw anything until someone tells them who it is for.',learned:'Shelter is the seventh note: what we make room for.',steps:[
  talk('anouk','a-hello','Find Anouk at the Library Rotunda',false),enter('rotunda',e=>e.place==='s-l63-ce-05'?'in':null,1,'Walk into the Library Rotunda','s-l63-ce-05'),learn('light-shade','Set the paper room for a reader'),
  {id:'design',text:'Design your pavilion at the drawing board',need:1,where:'pad',have:t=>t.pavilion?1:0},talk('anouk','a-shelter','Show Anouk your pavilion')]},
 {id:'fallen-oak',line:'story',title:'The fallen oak',by:'anouk',why:'The old oak came down in the night. By breakfast there are two good plans for it.',learned:'Two people can both be right. Someone still has to say what happens on Tuesday.',steps:[
  talk('anouk','a-oak','Hear Anouk’s plan for the oak',false),talk('idris','i-oak','Hear why Idris disagrees',false),made('birdbox',1,'Make a bird box, whatever is decided','take:wood'),talk('wren','w-oak','Bring it to Wren’s table and decide')]},
 {id:'seven-into-one',line:'story',title:'Seven into one',by:'oriel',why:'Seven people have each lent you a note. Nobody has heard them together in this story’s memory.',learned:'The order was yours. The song was everyone’s.',steps:[
  talk('oriel','o-seven','Talk to Oriel about the seven notes',false),mend('spring',3,'Plant the edge of the spring'),{id:'song',text:'Put the seven notes in order at the spring',need:1,where:'site:spring',have:t=>t.song.length===7?1:0,last:true},talk('oriel','o-song','Play it for Oriel')]},
 {id:'the-evening',line:'story',title:'The evening at the commons',by:'wren',why:'Wren has already told everyone. There is no getting out of it now.',learned:'The spring never needed a hero. It needed neighbours.',steps:[
  talk('wren','w-evening','Ask Wren what is still missing',false),made('lantern',2,'Make two clay lanterns','take:clay'),
  {id:'dusk',text:'Wait at the commons for the evening',need:1,where:'commons',have:(_t,w)=>w.hour>=17.5||w.hour<5?1:0,last:true},
  {id:'evening',text:'Join the circle at the commons and begin',need:1,where:'commons',on:e=>e.kind==='evening'?'sung':null,last:true}]},

 // ---- Lemuria Village ----
 {id:'names-on-the-street',line:'village',title:'Names on the street',by:'wren',why:'A village is a street until you know what is behind the doors.',learned:'A shop is a room where strangers are expected.',steps:[
  talk('wren','w-street','Ask Wren about the shops',false),enter('shops',e=>e.model==='village-03-shop-row'?e.place:null,2,'Walk into two different Shop Rows','b115'),find('Find the shop bell and the measuring ribbon','bell','ribbon'),talk('wren','w-street2','Tell Wren what you found')]},
 {id:'small-kindnesses',line:'village',title:'Three small kindnesses',by:'wren',why:'Wren keeps a list. It is not a list of debts.',learned:'A gift says: I was thinking about you when you were not there.',steps:[
  {id:'gifts',text:'Make something and give it, to three different people',need:3,where:null,on:e=>e.kind==='give'?e.who:null},find('Find the cup that can only be passed','cup'),talk('wren','w-kind','Go back to Wren')]},
 {id:'market-morning',line:'village',title:'Market morning',by:'wren',why:'A market with one basket on it is still a market.',learned:'Nobody counted. Everybody left with something.',steps:[
  made('basket',1,'Weave a reed basket','take:reed'),{id:'share',text:'Leave a harvest basket on the garden’s shared table',need:1,where:'garden',on:e=>e.kind==='share'?'shared':null},find('Find the thimble and the long spoon','thimble','spoon'),talk('wren','w-market','Open the market with Wren')]},
 // ---- The garden ----
 {id:'covered-ground',line:'garden',title:'Covered ground',by:'idris',why:'“Bare soil is a roof with no tiles,” says Idris.',learned:'Mulch is patience you can carry in a bucket.',steps:[
  talk('idris','i-cover','Ask Idris about bare soil',false),garden('mulch',3,'Mulch three garden beds'),learn('soil-order','Follow a leaf into the soil, at the Soil Lab'),talk('idris','i-cover2','Tell Idris where the leaf went')]},
 {id:'good-company',line:'garden',title:'Good company',by:'idris',why:'Some plants are better neighbours than others.',learned:'Beans feed, clover covers, squash shades. Together they need less of you.',steps:[
  {id:'three',text:'Plant beans, clover and squash',need:3,where:'garden',on:e=>e.kind==='garden'&&e.act==='plant'&&e.species&&['beans','clover','squash'].includes(e.species)?e.species:null},
  {id:'rest',text:'Rest twice at the garden bench',need:2,where:'garden',on:e=>e.kind==='rest'?'each':null},garden('harvest',2,'Harvest two beds'),talk('idris','i-company','Share the news with Idris')]},
 {id:'the-bank',line:'garden',title:'The bank that slid',by:'idris',why:'Last winter took a bite out of the slope below the garden.',learned:'You cannot argue with rain. You can offer it somewhere to go.',steps:[
  mend('bank',3,'Mend the bank below the garden'),made('seedball',2,'Roll two seed balls for the bare spots','take:clay'),talk('idris','i-bank','Look at the bank with Idris')]},
 // ---- Water ----
 {id:'reading-rain',line:'water',title:'Reading the rain',by:'tamsin',why:'Tamsin says a hill is a sentence and rain is the reading of it.',learned:'Slow it, spread it, sink it.',steps:[
  talk('tamsin','t-rain','Ask Tamsin how to read a hill',false),learn('rain-path','Trace the rain’s path, at the Learning Commons'),{id:'channel',text:'Take a field note beside a drainage line',need:1,where:'channel',on:e=>e.kind==='note'&&e.topic==='channel'?'line':null},talk('tamsin','t-rain2','Bring Tamsin your note')]},
 {id:'north-reeds',line:'water',title:'Somewhere to hide',by:'tamsin',why:'The north shore has a view and nothing to stand behind.',learned:'Wild things arrive when there is somewhere not to be seen.',steps:[
  mend('reeds',3,'Plant the north shore of the Lake'),{id:'seen',text:'Notice two kinds of wildlife',need:2,where:null,have:(_t,w)=>w.seen.length},talk('tamsin','t-reeds','Whisper it to Tamsin')]},
 {id:'creeks-elbow',line:'water',title:'The creek’s elbow',by:'tamsin',why:'In the village, the creek is cutting its corner.',learned:'A slow bend is worth more than a straight ditch.',steps:[
  mend('creekside',3,'Mend the creek’s elbow, east of the village'),find('Find the cork float at the boathouse','float'),talk('tamsin','t-creek','Bring the float to Tamsin')]},
 // ---- Makers ----
 {id:'earth-sand-straw',line:'makers',title:'Earth, sand, straw',by:'kofi',why:'Kofi wants a second opinion on a brick.',learned:'A recipe is a conversation somebody wrote down.',steps:[
  talk('kofi','k-earth','Ask Kofi about the brick',false),learn('earth-mix','Find the mix that holds'),made('tile',1,'Press a thumbprint tile','take:clay'),talk('kofi','k-earth2','Show Kofi the tile')]},
 {id:'small-doors',line:'makers',title:'Small doors',by:'kofi',why:'Somebody asked for a house with one room and no windows.',learned:'The best client never says thank you. They move in.',steps:[
  made('birdbox',2,'Build two bird boxes','take:wood'),{id:'forest',text:'Walk into the Food Forest Field Station',need:1,where:'s-l63-ag-05',on:e=>e.kind==='enter'&&e.place==='s-l63-ag-05'?'in':null},talk('kofi','k-doors','Tell Kofi they are ready')]},
 {id:'lights-for-the-path',line:'makers',title:'Lights for the path',by:'kofi',why:'The path to the Movement Hall is dark, and Sol will never complain.',learned:'A good lamp lights the ground and leaves the stars alone.',steps:[
  made('lantern',2,'Make two clay lanterns','take:clay'),give('lantern','sol','Give a lantern to Sol'),find('Find the short chisel by the barn','chisel'),talk('kofi','k-lights','Go back to Kofi')]},
 // ---- Learning ----
 {id:'seed-keepers',line:'learning',title:'Seeds and their keepers',by:'maren',why:'Maren is lending out a library that has to be buried to be read.',learned:'Lent seed comes back with news.',steps:[
  talk('maren','m-seeds','Ask Maren about the seed library',false),learn('seed-care','Learn seed care at the Field Station'),find('Find the painted acorn and the soil jar','acorn','jar'),talk('maren','m-seeds2','Return to Maren')]},
 {id:'two-studios',line:'learning',title:'Two studios',by:'maren',why:'“You have been good with facts,” says Maren. “Now go and make something that is not one.”',learned:'You can be a beginner at something every week for the rest of your life.',steps:[
  learn('tone-studio','Play a phrase in the tone studio'),learn('pattern-studio','Paint a pattern in the pattern studio'),find('Find the song reel by the sound stage','reel'),talk('maren','m-studios','Hum it to Maren')]},
 {id:'teach-it-back',line:'learning',title:'Teach it back',by:'maren',why:'You know a thing when you can give it away.',learned:'Teaching is learning with company.',steps:[
  mend('meadow',3,'Mend the teaching meadow'),talk('kofi','k-teach','Teach Kofi why the meadow is long grass now',false),find('Find the friendship knot at the Headquarters','knot'),talk('maren','m-teach','Report to Maren')]},
 // ---- Quiet halls ----
 {id:'warm-cool-rest',line:'wellness',title:'Warm, cool, rest',by:'sol',why:'Sol is hosting and would like to be told what they are doing wrong.',learned:'Hosting is noticing.',steps:[
  talk('sol','s-host','Ask Sol about hosting',false),learn('warm-cool-rest','Plan a gentle visit at the Bath House'),enter('bath',e=>e.model==='l63-wr-01-thermal-bath-house'?'in':null,1,'Walk through the Thermal Bath House','resort-l63-wr-01-thermal-bath-house'),talk('sol','s-host2','Compare notes with Sol')]},
 {id:'room-for-the-sky',line:'wellness',title:'Room for the sky',by:'sol',why:'One of Sol’s halls has no walls, which makes it hard to tidy.',learned:'You were there the whole time.',steps:[
  learn('sky-stretch','Notice three things at the meadow pavilion'),find('Find the woven mat and the fossil shell','mat','shell'),talk('sol','s-sky','Tell Sol what you noticed')]},
 {id:'still-water',line:'wellness',title:'Still water',by:'sol',why:'A walk should be short enough to take twice.',learned:'The second time round, you saw the plate had been mended.',steps:[
  mend('still',3,'Mend the still pool walk'),find('Find the mended plate and the warm pebble','plate','pebble'),give('tea','sol','Bring Sol a cup of tea'),talk('sol','s-still','Sit with Sol')]},
 // ---- Homes ----
 {id:'sit-on-a-hill',line:'homes',title:'Two ways to sit on a hill',by:'anouk',why:'Anouk has a favourite house and refuses to say which.',learned:'One house stands on the hill. The other one joined it.',steps:[
  talk('anouk','a-hill','Ask Anouk about the hillside',false),enter('homes',e=>e.folder==='residences'?e.place:null,2,'Walk into two different founders homes','folder:residences'),find('Find the key with no lock','key'),talk('anouk','a-hill2','Guess Anouk’s favourite')]},
 {id:'leaning-wall',line:'homes',title:'The leaning wall',by:'anouk',why:'A dry wall leans for years, and then for one second.',learned:'No mortar: only weight, care and a slight lean into the hill.',steps:[
  mend('terrace',3,'Mend the hillside terrace'),find('Find the thumbprint tile','tile'),talk('anouk','a-wall','Tell Anouk it is holding')]},
 {id:'eight-sides',line:'homes',title:'Eight sides and a fire',by:'anouk',why:'Anouk drew a house around the one thing everyone walks towards.',learned:'Geometry is a way of being fair with distance.',steps:[
  enter('hearth',e=>e.place==='s-l63-sg-01'?'in':null,1,'Walk into the Octave Hearth House','s-l63-sg-01'),find('Find the wooden compass there','compass'),{id:'redraw',text:'Change something in your pavilion',need:1,where:'pad',on:e=>e.kind==='design'?'redrawn':null},talk('anouk','a-eight','Tell Anouk what you changed, and why')]},
 // ---- Far land ----
 {id:'bird-hide',line:'far',title:'Two herons, unbothered',by:'oriel',why:'Oriel wants a story with no people in it for once.',learned:'You were a guest, and a quiet one.',steps:[
  talk('oriel','o-far','Ask Oriel where nobody goes',false),find('Reach the Pond Bird Hide and find the cracked lens','lens'),{id:'refuge',text:'Walk to the Conservation Sanctuary',need:1,where:'area-r',have:(_t,w)=>w.areas.includes('area-r')?1:0},talk('oriel','o-far2','Tell Oriel the story')]},
 {id:'quiet-refuge',line:'far',title:'The quiet refuge',by:'oriel',why:'Some places need help. Then they need you to leave.',learned:'The best thing you built today was a reason to stay on the path.',steps:[
  mend('refuge',3,'Mend the quiet refuge'),{id:'seen',text:'Notice four kinds of wildlife',need:4,where:null,have:(_t,w)=>w.seen.length},talk('oriel','o-refuge','Tell Oriel you left it alone')]},
 {id:'long-walk',line:'far',title:'The long walk',by:'oriel',why:'Oriel’s map has blank patches, and Oriel likes them. You may fill in some.',learned:'The land is larger than the plan for it.',steps:[
  {id:'areas',text:'Reach six proposed areas',need:6,where:'nearest-area',have:(_t,w)=>w.areas.length},{id:'keeps',text:'Find twelve keepsakes',need:12,where:null,have:t=>t.found.length},talk('oriel','o-long','Unroll the map with Oriel')]},
 // ---- Commons ----
 {id:'mending-day',line:'commons',title:'A mending day',by:'wren',why:'“Ask them,” says Wren. “People are only waiting to be asked.”',learned:'Six hands are not three times faster. They are three times more fun.',steps:[
  talk('wren','w-many','Ask Wren how to gather people',false),{id:'party',text:'Call a mending day with Wren, then mend together',need:1,where:'who:wren',on:e=>e.kind==='party'?'day':null},talk('wren','w-many2','Thank Wren')]},
 {id:'food-hall-court',line:'commons',title:'Somewhere to queue',by:'wren',why:'The food hall is lovely. The ground in front of it is a puddle.',learned:'People were friendlier once their shoes were dry.',steps:[
  mend('court',3,'Mend the food hall court'),enter('hall',e=>e.place==='s-l63-ce-06'?'in':null,1,'Walk into the Community Kitchen and Food Hall','s-l63-ce-06'),find('Find the copper ladle','ladle'),talk('wren','w-court','Bring Wren the ladle')]},
 {id:'everyones-table',line:'commons',title:'Everyone’s table',by:'wren',why:'Wren has counted the chairs. There are enough, if you know five people.',learned:'A community is the people you would notice missing.',steps:[
  {id:'known',text:'Become a friend to five neighbours (gifts and quests)',need:5,where:null,have:t=>Object.values(t.trust).filter(n=>(n??0)>=2).length},find('Find the owl feather at the Gathering Hall','feather'),{id:'more',text:'Hold two mending days in all',need:2,where:'who:wren',have:t=>t.parties},talk('wren','w-table','Sit down at Wren’s table')]},
 // ---- Together: needs another traveller ----
 {id:'another-traveller',line:'together',title:'Another traveller',by:'wren',why:'This one needs a second person: a shared session in another tab, or a live world when those are open.',learned:'It is a different place when somebody else is in it.',steps:[
  {id:'wave',text:'Wave while another traveller is here',need:1,where:null,on:e=>e.kind==='with'&&e.what==='wave'?'waved':null},{id:'beds',text:'Tend the shared row together, three times',need:3,where:'garden',on:e=>e.kind==='with'&&e.what==='bed'?'each':null}]},
 {id:'raise-the-frame',line:'together',title:'Raise the commons',by:'wren',why:'Eight parts, and nobody may set two in a row.',learned:'Taking turns is a way of holding something up.',steps:[
  {id:'raise',text:'Raise the whole commons frame with another traveller',need:1,where:'commons',on:e=>e.kind==='raise'?'raised':null}]},
 TOGETHER_SIT,
 ...ARRIVAL_QUESTS,
];

export const lineQuests=(l:LineId)=>QUESTS.filter(q=>q.line===l);
/** A line that no amount of story opens: only meeting its person does. */
export const NEVER=99;
export const LINE_INFO:Record<LineId,{title:string;/** Story quests after which the line opens by itself; meeting its person opens it too. */after:number;who:PersonId|null}>={
 story:{title:STORY,after:0,who:null},village:{title:'Lemuria Village',after:3,who:'wren'},garden:{title:'The garden',after:2,who:'idris'},water:{title:'The Lake and its water',after:5,who:'tamsin'},makers:{title:'The Makers’ Barn',after:4,who:'kofi'},learning:{title:'Learning Commons and studios',after:8,who:'maren'},wellness:{title:'The quiet halls',after:7,who:'sol'},homes:{title:'Homes and shelter',after:9,who:'anouk'},far:{title:'The far land',after:1,who:null},commons:{title:'The commons',after:3,who:'wren'},together:{title:'Together (needs another traveller)',after:1,who:null},
 arrival:{title:'Arrival in Lemuria',after:0,who:'ilan'},temple:{title:'The Temple of Resonance',after:NEVER,who:'nerin'}};
export const isOpen=(t:Tale,l:LineId)=>finished(t,'story')>=LINE_INFO[l].after||Boolean(LINE_INFO[l].who&&t.met.includes(LINE_INFO[l].who!));
export const questOf=(t:Tale,l:LineId):Quest|null=>lineQuests(l)[finished(t,l)]??null;
export const openQuests=(t:Tale)=>(Object.keys(LINE_INFO) as LineId[]).filter(l=>isOpen(t,l)).map(l=>questOf(t,l)).filter((q):q is Quest=>q!==null);
export const questsDone=(t:Tale)=>(Object.keys(LINE_INFO) as LineId[]).reduce((n,l)=>n+Math.min(finished(t,l),lineQuests(l).length),0);
const key=(q:Quest,s:TaleStep)=>q.id+'.'+s.id;
export const countOf=(t:Tale,w:World,q:Quest,s:TaleStep)=>Math.min(s.need,Math.max(t.steps[key(q,s)]?.length??0,s.have?.(t,w)??0));
export const met=(t:Tale,w:World,q:Quest,s:TaleStep)=>countOf(t,w,q,s)>=s.need;
/** A step that waits does not count, and is not shown as next, until the ones before it are done. */
export const ready=(t:Tale,w:World,q:Quest,s:TaleStep)=>!s.last||q.steps.slice(0,q.steps.indexOf(s)).every(p=>met(t,w,q,p));
export const nextOf=(t:Tale,w:World,q:Quest|null)=>q?.steps.find(s=>!met(t,w,q,s)&&ready(t,w,q,s))??null;

export type Told={tale:Tale;stepped:{quest:Quest;step:TaleStep}[];done:Quest[]};
/** Applies one event to every open quest, then closes the quests that are complete. */
export function tell(t:Tale,w:World,e:TaleEvent|null):Told{
 const stepped:Told['stepped']=[],done:Quest[]=[];let n=t;
 if(e)for(const q of openQuests(t))for(const s of q.steps){
  if(met(t,w,q,s)||!ready(t,w,q,s))continue;const v=s.on?.(e);if(!v)continue;
  const k=key(q,s),had=n.steps[k]??[];if(had.includes(v)&&v!=='each'&&v!=='made')continue;
  n={...n,steps:{...n.steps,[k]:[...had,v==='each'||v==='made'?v+' '+(had.length+1):v]}};if(met(n,w,q,s))stepped.push({quest:q,step:s});
 }
 for(let i=0;i<QUESTS.length;i++){
  const q=openQuests(n).find(q=>q.steps.every(s=>met(n,w,q,s)));if(!q)break;
  const steps=Object.fromEntries(Object.entries(n.steps).filter(([k])=>!k.startsWith(q.id+'.')));
  n={...n,steps,quests:{...n.quests,[q.line]:finished(n,q.line)+1},trust:{...n.trust,[q.by]:Math.min(9,(n.trust[q.by]??0)+1)}};done.push(q);
 }
 return{tale:n,stepped,done};
}
/** The quest on screen, unless the player explores freely: the line the player follows, else the story, else whatever is open. Together never leads. */
export function leading(t:Tale):Quest|null{if(t.follow==='free')return null;const all=openQuests(t);return all.find(q=>q.line===t.follow)??all.find(q=>q.line==='story')??all.find(q=>q.line!=='together')??null}

/** What finished quests say about the world, so progress that arrives from another device is whole. */
export function fillIn(t:Tale):Tale{
 const met=new Set(t.met),sites={...t.sites},lessons=new Set(t.lessons),found=new Set(t.found),sights=new Set(t.sights),rang=new Set(t.rang),sat=new Set(t.sat);let song=t.song,pavilion=t.pavilion;
 for(const l of Object.keys(LINE_INFO) as LineId[])for(const q of lineQuests(l).slice(0,finished(t,l)))for(const s of q.steps){
  if(s.talk)met.add(s.talk.who);if(s.id.startsWith('mend-')){const k=s.id.slice(5) as SiteId;sites[k]=Math.max(sites[k]??0,s.need)}if(s.id.startsWith('learn-'))lessons.add(s.id.slice(6) as LessonId);
  const from=(k:string)=>s.where?.startsWith(k+':')&&s.id!=='sit-with'?s.where.slice(k.length+1).split(',').slice(0,s.need):[];from('sight').forEach(i=>sights.add(i));from('thing').forEach(i=>rang.add(i));from('seat').forEach(i=>sat.add(i));if(s.id==='play-echo')rang.add('echo');
  if(s.where?.startsWith('keep:'))for(const k of s.where.slice(5).split(','))found.add(k as KeepId);
  if(s.id==='song'&&!song.length)song=['soil','table','hand','water','breath','mind','shelter'];if(s.id==='design'&&!pavilion)pavilion={plan:'square',wall:'timber',roof:'gable',face:'south',open:2,trim:'teal'}}
 return{...t,met:[...met],sites,lessons:[...lessons],found:[...found],sights:[...sights],rang:[...rang],sat:[...sat],song,pavilion};
}
