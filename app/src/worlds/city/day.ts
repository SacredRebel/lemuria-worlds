// A day in the city: who lives here, what they do at which hour and where. One hour here is one minute; the night is short.
// The trades and what somebody of a trade likes to talk about come from the Living Earth's citizen-intelligence.mjs.
import {BOOKS,FIRE,GARDEN,HOMES,MARKET,ORCHARD,PLAZA,ROCKET,WATER,WISDOM,WORK,beds,inBooks,seedOf,type P2} from './plan';
import {STALLS} from './stones';
import type {PersonLook} from '../../avatar-pack/people';
import type {Cut} from '../../avatar-pack/robe';
export type Spot=P2&{yaw:number};
/** What is done there: a move of the library, the thing in the hands, and the words on the button. together: whoever joins looks the same way.
 * form: one movement after the other, each with its seconds; the clock leads it, so that everybody is in the same movement at the same moment. */
export type Doing={act:string;form?:readonly(readonly[string,number])[];tool?:string;join?:string;icon?:string;together?:boolean;/** A pattern of movement/breath.mjs, breathed over it. */breath?:string};
const at=(x:number,z:number,yaw:number):Spot=>({x,z,yaw}),{sin,cos,PI}=Math,ring=(c:P2,r:number,a:number,out=false):Spot=>at(c.x+r*sin(a),c.z+r*cos(a),a+(out?0:PI));
/** The stand of a bed, looking at it. */
const bed=(i:number,side=0):Spot=>{const b=beds[i],s=seedOf(b);return at(s.stand.x+side,s.stand.z,s.side>0?PI:0)};
/** Behind a stall's table, looking over it to the path. */
const stall=(i:number):Spot=>{const[x,z,yaw]=STALLS[i];return at(x-sin(yaw)*.95,z-cos(yaw)*.95,yaw)},buyer=(i:number,side=0):Spot=>{const[x,z,yaw]=STALLS[i];return at(x+sin(yaw)*1.05+cos(yaw)*side,z+cos(yaw)*1.05-sin(yaw)*side,yaw+PI)};
const FREE:Spot[]=[[-2.1,23.4,0.6],[24.5,38,-1.2],[10.5,18.3,2.2],[-4.9,42.8,1.5],[44,2,1.2],[-27.3,8.6,-1.7],[-11.1,28.4,-1.9],[-10.6,-10.8,0.8],[-31,-22,1],[29.1,-26.8,-0.6],[9.6,-15.4,-0.5],[53.7,34.2,-1.2],[18,48,2.6],[-12.8,12,0.9],[46.4,39.5,-0.6],[10.1,15.2,-2.5],[26.8,-6.7,1.7],[-25.6,21.4,1.9],[-19.2,-8,1.2],[3.4,-26,2.8],[17.2,-9.6,-1.1],[-41.5,10.6,1.4],[1.6,29.2,-2.8],[-3.2,-39.5,0.3],[17.4,25.1,2.5],[-2.1,58.4,0.3],[-46.2,-15.5,3.1],[37.7,41.8,-2],[16.8,8.8,-2],[-23.4,-12.4,2.7],[35.5,-12.8,2.8],[13.6,-22.1,2.5],[-38,-13.6,1.5],[55.6,10.6,-1.5],[1.8,-62.4,0.1],[63.4,17.2,-1.4],[41.8,48.2,0.9]].map(([x,z,yaw])=>at(x,z,yaw));
export const PLACES:Record<string,Spot[]>={
 // rows on the plaza, all looking east, to the morning
 dawn:[at(-12.4,5.2,PI/2),at(-14.6,3.7,PI/2),at(-14.6,6.7,PI/2),at(-16.6,5.2,PI/2),at(-14.4,9.6,PI/2),at(-12.2,8.4,PI/2),at(-16.6,2.0,PI/2)],
 beds:[0,1,2,3,4,5].map(i=>bed(i)),stalls:[0,1,2].map(stall),
 lunch:[buyer(0,-.5),buyer(0,.5),buyer(1,-.5),buyer(1,.5),buyer(2,-.4),buyer(2,.5)],
 work:[.4,2.5,4.4].map(a=>{const s=ring(WORK,1.55,a);return at(s.x,s.z,a)}),
 // the dancers round the fire, then those who play, clap and tell, in front of the benches
 fire:[...Array.from({length:7},(_,i)=>ring(FIRE,2.05,i/7*2*PI+.3)),...Array.from({length:7},(_,i)=>ring(FIRE,2.98,PI*.42+PI*2*(i+.5)/9))],
 orchard:[at(ORCHARD.x-2.2,ORCHARD.z-1.2,.9),at(ORCHARD.x+1.6,ORCHARD.z+2.2,-2),at(ORCHARD.x-3.6,ORCHARD.z-5,.4)],
 wisdom:[ring(WISDOM,2.2,.9),ring(WISDOM,2.2,2.3),ring(WISDOM,1.9,4.2)],
 creek:[ring(WATER,2.3,2.2,true),ring(WATER,2.2,4.6)],
 homes:HOMES.map(h=>at(h.x+sin(h.yaw)*4.7,h.z+cos(h.yaw)*4.7,h.yaw+PI)),
 pool:[at(3.2,68.6,PI/2)],
 look:[at(1.9,-69.2,PI),at(-1.8,-69.4,PI)],
 // where the teachers go when they go where they like (teachers.ts)
 free:FREE,
 // round the rocket, and out where its builder looks at the sky; before the shelf, on the rug, beside the table (makers.ts)
 rocket:[ring(ROCKET,1.62,PI*.72),ring(ROCKET,1.62,PI*.28),ring(ROCKET,2.4,PI*.9),ring(ROCKET,3.1,PI*.78,true)],
 books:[{...inBooks(.1,1.5),yaw:BOOKS.yaw+PI/2},{...inBooks(.75,.55),yaw:BOOKS.yaw},{...inBooks(-.35,.75),yaw:BOOKS.yaw}],
 stroll:[at(8,13.2,2.4),at(14.6,-2,PI),at(-3.4,16.6,.4),at(-7.4,-13.6,PI),at(2.8,46.2,PI),at(-2.4,31,0),at(11.8,-11,2.6),at(16.2,6.4,-1)],
};
void GARDEN;void MARKET;void PLAZA;
/** From when, where (a place and which of its spots), and what. The last one goes on until the first of the next morning. */
export type Turn=[number,keyof typeof PLACES,number,Doing];
export type Resident={id:string;who:string;role:string;/** A trade that citizen-intelligence.mjs knows. */trade:string;look:PersonLook&{cut?:Cut};hello:string;/** Their own words, instead of those of a trade. */lines?:readonly string[];/** What one can ask them, and the answer. */asks?:readonly{name:string;text:string}[];day:Turn[];/** Stays in one place all day, at that height, and begins so far into the move (s). */stays?:{at:Spot&{y:number};do:Doing&{from:number}}};
const look=(id:string,height:number,way:string,cut:Cut,more:Partial<PersonLook>={}):PersonLook&{cut?:Cut}=>({id,height,build:0,skin:null,hair:null,top:cut.cloth,bottom:'#c9b48a',way,...more,cut});
/** The morning form. Every one of these ends where it began, so nobody slides on the way from one to the next (parting the wild horse's mane walks on, and is left to the practice page). */
const FORM=[['act-tai-opening',10.9],['act-tai-white-crane',10.6],['act-tai-brush-knee',12.7],['act-tai-cloud-hands',12.8],['act-tai-single-whip',13.7],['act-tai-golden-rooster',19.3],['act-tai-closing',11.4]]as const,
 FLOW=[['act-yoga-mountain',16.4],['act-yoga-sun-salutation',42.6],['act-yoga-warrior-one',20.7],['act-yoga-warrior-two',17.3]]as const,STANDING=[['act-yoga-tree',20.3],['act-yoga-triangle-pose',19.7]]as const;
/** Which movement of a form it is after t seconds, and how far into it. */
export function inForm(form:NonNullable<Doing['form']>,t:number){let u=t%form.reduce((a,f)=>a+f[1],0);for(const[act,long]of form){if(u<long)return{act,from:u};u-=long}return{act:form[0][0],from:0}}
const TAI:Doing={act:FORM[0][0],form:FORM,join:'Join the tai chi',icon:'people',together:true},YOGA:Doing={act:FLOW[0][0],form:FLOW,join:'Join the yoga',icon:'sit',together:true},BALANCE:Doing={act:STANDING[0][0],form:STANDING,join:'Join the yoga',icon:'sit',together:true},
 WATERING:Doing={act:'farm-watering',tool:'can',join:'Help with the watering',icon:'water'},DIG:Doing={act:'act-dig',tool:'shovel',join:'Help with the digging',icon:'leaf'},RAKE:Doing={act:'act-rake',tool:'rake',join:'Help with the raking',icon:'leaf'},PICK:Doing={act:'farm-harvest',join:'Help with the harvest',icon:'leaf'},SEEDS:Doing={act:'act-plant-row',join:'Scatter seeds too',icon:'leaf'},PLANT:Doing={act:'act-plant-flower',tool:'seedling',join:'Help with the planting',icon:'leaf'},
 SELL:Doing={act:'talkWarm'},COOK:Doing={act:'act-cook',tool:'knife',join:'Help in the kitchen',icon:'fire'},EAT:Doing={act:'act-eat',tool:'bowl',join:'Eat together',icon:'fire'},DRINK:Doing={act:'act-drink',tool:'cup',join:'Drink a tea together',icon:'fire'},
 HAMMER:Doing={act:'act-hammer',tool:'hammer',join:'Help with the hammer',icon:'build'},SAW:Doing={act:'act-saw',tool:'saw',join:'Help with the sawing',icon:'build'},PAINT:Doing={act:'act-paint',tool:'brush',join:'Help with the painting',icon:'build'},SWEEP:Doing={act:'act-broom',tool:'broom',join:'Help with the sweeping',icon:'home'},
 FISH:Doing={act:'act-fish-wait',tool:'rod',join:'Fish together',icon:'water'},TALK:Doing={act:'talkWarm'},LISTEN:Doing={act:''},SIT:Doing={act:'meditate',join:'Sit down too',icon:'sit',together:true},
 DRUM:Doing={act:'drumming',tool:'drum',join:'Drum along',icon:'dance'},GUITAR:Doing={act:'guitar-playing',tool:'guitar',join:'Play along',icon:'dance'},SING:Doing={act:'singing',join:'Sing along',icon:'dance'},CLAP:Doing={act:'act-clapping',join:'Clap along',icon:'dance'};
const DANCE=(act:string):Doing=>({act,join:'Join the dance',icon:'dance'});
export const residents:Resident[]=[
 {id:'naro',who:'Naro',role:'Teacher of slow things',trade:'elder',look:look('alder',1.76,'calm',{cloth:'#e6e0cf',trim:'#7aa7a0',sash:'#7aa7a0'},{hair:'#dcd9d4'}),hello:'Good that you are here. Breathe first.',day:[[6,'dawn',0,TAI],[9.4,'wisdom',0,TALK],[12.2,'lunch',0,DRINK],[13.8,'wisdom',2,SIT],[17,'stroll',1,LISTEN],[18.6,'fire',7,CLAP]]},
 {id:'ona',who:'Ona',role:'Gardener',trade:'gardener',look:look('coral',1.67,'happy',{cloth:'#b8c98e',trim:'#f3ead0',sash:'#8a5a3a',sleeve:.5,hem:.24}),hello:'Hello! Mind the seedlings.',day:[[6.2,'dawn',1,TAI],[9,'beds',3,WATERING],[12,'lunch',1,EAT],[13.5,'beds',1,PICK],[16.8,'stroll',0,LISTEN],[18.8,'fire',0,DANCE('act-belly_dance_groove')]]},
 {id:'tavi',who:'Tavi',role:'Gardener',trade:'gardener',look:look('jasper',1.81,'steps',{cloth:'#a98a5c',trim:'#e9dcb8',sash:'#5d6b3c',hem:.32,sleeve:.5},{skin:'#7f4e34'}),hello:'The soil is good today. Feel it.',day:[[6.4,'beds',4,DIG],[10.2,'beds',5,PLANT],[12.4,'lunch',2,EAT],[13.9,'orchard',0,PICK],[17.4,'homes',1,RAKE],[19,'fire',1,DANCE('act-samba_dance')]]},
 {id:'suri',who:'Suri',role:'Fruit seller',trade:'marketkeeper',look:look('willow',1.63,'sway',{cloth:'#e2a07a',trim:'#fbeecb',sash:'#2f8f8c',drape:'#2f8f8c'},{hair:'#17120f',skin:'#a86f4c'}),hello:'Welcome! Smell this one.',day:[[6.8,'stalls',0,SELL],[17.6,'stroll',4,LISTEN],[18.7,'fire',11,SING]]},
 {id:'bram',who:'Bram',role:'Baker',trade:'cook',look:look('rowan',1.8,'heavy',{cloth:'#efe4c9',trim:'#b5673d',sash:'#b5673d',hem:.3,sleeve:.5},{build:.45}),hello:'Still warm. Take your time.',day:[[6.6,'stalls',1,COOK],[14,'stalls',1,SELL],[17.8,'homes',3,SWEEP],[19.2,'fire',12,CLAP]]},
 {id:'ilse',who:'Ilse',role:'Potter',trade:'maker',look:look('iris',1.71,'graceful',{cloth:'#9fb7c9',trim:'#f4ecd6',sash:'#c7744a'},{hair:'#8c8a88'}),hello:'Careful, the glaze is wet.',day:[[6.3,'dawn',2,TAI],[9.2,'stalls',2,SELL],[12.6,'lunch',4,DRINK],[13.8,'work',2,PAINT],[17.2,'creek',1,LISTEN],[18.9,'fire',2,DANCE('act-rumba_dance')]]},
 {id:'kofi',who:'Kofi',role:'Carpenter',trade:'maker',look:look('sol',1.84,'proud',{cloth:'#5f7f8f',trim:'#ecd9a6',sash:'#8a5a3a',hem:.34,sleeve:.5},{skin:'#573222'}),hello:'Hey. Hold that end, will you?',day:[[6.5,'work',0,HAMMER],[12.3,'lunch',3,EAT],[13.7,'work',0,SAW],[17.5,'stroll',2,LISTEN],[18.4,'fire',9,DRUM]]},
 {id:'mei',who:'Mei',role:'Carpenter',trade:'maker',look:look('wren',1.64,'bouncy',{cloth:'#c98f8f',trim:'#fff1da',sash:'#6b4226',hem:.3,sleeve:.5},{hair:'#17120f'}),hello:'Hi! It will be a bench, one day.',day:[[6.1,'dawn',3,TAI],[9.1,'work',1,SAW],[12.5,'lunch',5,EAT],[14,'work',1,HAMMER],[17.3,'stroll',6,LISTEN],[18.8,'fire',3,DANCE('act-swing_dance')]]},
 {id:'lior',who:'Lior',role:'Musician',trade:'musician',look:look('reed',1.79,'dreamer',{cloth:'#4f4a7a',trim:'#e3bf69',sash:'#e3bf69',drape:'#6d67a0'},{hair:'#6b4226'}),hello:'Listen, the creek is in tune today.',day:[[7,'stroll',5,GUITAR],[12.2,'stroll',6,LISTEN],[14.2,'creek',0,GUITAR],[18.2,'fire',10,GUITAR]]},
 {id:'anouk',who:'Anouk',role:'Wanderer',trade:'wanderer',look:look('hazel',1.73,'skip',{cloth:'#d8c4e4',trim:'#ffffff',sash:'#7a5fa0',wide:.14},{hair:'#d0a868'}),hello:'You should see the falls from above!',day:[[6.3,'look',0,YOGA],[10.5,'stroll',7,LISTEN],[13,'look',1,LISTEN],[17,'stroll',3,LISTEN],[19,'fire',4,DANCE('act-whirl')]]},
 {id:'teo',who:'Teo',role:'Keeper of the pool',trade:'wanderer',look:look('jasper',1.74,'cool',{cloth:'#7fb0a8',trim:'#f1e7cb',sash:'#3f5f6f',hem:.36,sleeve:.45},{hair:'#a3672f'}),hello:'Shh. They are nearly here. We let them go again.',day:[[6,'pool',0,FISH],[12.8,'stroll',4,LISTEN],[14,'pool',0,FISH],[18.6,'fire',8,CLAP]]},
 {id:'runa',who:'Runa',role:'Keeper of the lane',trade:'greeter',look:look('coral',1.7,'folk',{cloth:'#c9b06a',trim:'#fdf6df',sash:'#7a3f3f'},{hair:'#7a2f1d',skin:'#e0ac8a'}),hello:'Oh, a guest! Come in, come in.',day:[[6.4,'homes',0,SWEEP],[10,'homes',2,PLANT],[13,'homes',0,DRINK],[16.5,'dawn',4,BALANCE],[19,'fire',5,DANCE('act-salsa_dance')]]},
 {id:'ezra',who:'Ezra',role:'Storyteller',trade:'elder',look:look('rowan',1.72,'thinker',{cloth:'#8f6f8f',trim:'#efe2c4',sash:'#d8a64a',hem:.06},{hair:'#dcd9d4'}),hello:'Sit with me a while. I know a long one.',day:[[6.2,'dawn',5,TAI],[9.3,'wisdom',1,TALK],[12.8,'stroll',1,LISTEN],[14.3,'wisdom',0,TALK],[18.3,'fire',13,TALK]]},
 {id:'pia',who:'Pia',role:'Keeper of the orchard',trade:'gardener',look:look('iris',1.66,'hips',{cloth:'#e6c65c',trim:'#fff7dd',sash:'#5c8f4a',sleeve:.55,hem:.22},{hair:'#3a251a',skin:'#a86f4c'}),hello:'Hello! One for you, one for the birds.',day:[[6.5,'orchard',1,SEEDS],[10,'orchard',2,DIG],[13,'homes',1,DRINK],[14.4,'orchard',1,PICK],[18.6,'fire',6,DANCE('act-belly_dance')]]},
];
/** The hour of the day after so many seconds: a minute for an hour, and the night in one of them. */
export const DAYLONG=(22.5-6)*60+75;
export function hourAt(seconds:number,from=7.2){const t=((seconds+(from-6)*60)%DAYLONG+DAYLONG)%DAYLONG,day=(22.5-6)*60;return t<day?6+t/60:(22.5+(t-day)/75*7.5)%24}
/** 0 by day, 1 when the fire is the light. */
export const duskAt=(h:number)=>h>=17.6&&h<19.2?(h-17.6)/1.6:h>=19.2||h<4.6?1:h<6?1-(h-4.6)/1.4:0;
/** What somebody does now: the turn that began last. On a feast everybody is at the fire. */
export function turnAt(r:Resident,hour:number):Turn{const h=hour<6?hour+24:hour;let now=r.day[r.day.length-1];for(const t of r.day)if(t[0]<=h)now=t;return now}
export const spotOfTurn=(t:Turn)=>PLACES[t[1]][t[2]];
/** What there is to see at this hour, for whoever asks. */
export const nowOn=(h:number):{text:string;place:Spot}=>h<9&&h>=5.5?{text:'It is morning: tai chi on the plaza, west of the crystal.',place:at(-10.4,3.4,-PI/2)}:h<12&&h>=9?{text:'They are planting and watering in the gardens now.',place:at(-28.6,-3.4,-PI/2)}:h<14&&h>=12?{text:'Everybody eats at the market now.',place:at(-4.6,38.6,-PI/2)}:h<17.6&&h>=14?{text:'The craft quarter is busy until the evening.',place:at(-27.5,24.2,-PI/2)}:{text:'It is evening. Music and dancing at the fire.',place:at(-15.4,14.2,-PI/2)};
/** Short lines on what somebody of a trade cares about; the topics are those of citizen-intelligence.mjs. */
export const LINES:Record<string,string[]>={
 history:['Lemuria is a story we tell here, and a place we would like to build. Nobody can buy it.','The Black Mountain is a proposal. You can walk there and see what is planned.','Every seat in this city was somebody\'s favourite place first.'],
 agriculture:['Plant, water, wait. Most people forget the third one.','Beds like these want leaves on top, so that the ground stays wet.','What grows here is practice. The real gardens come later, and need many hands.'],
 architecture:['Look how the domes stand: a ring of pillars, and nobody is shut out.','A round house has no corner to hide in. That is the whole idea.','The crystal hangs because we wanted one thing here that cannot be explained.'],
 restoration:['Leave the water its bends and it cleans itself.','The falls bring the birds, and the birds bring the seeds.','Walk on the stones where the grass is young, please.'],
 cooperation:['Everything here is easier with four hands.','Join anybody you like. Nobody minds, truly.','In the evening we all meet at the fire. Come as you are.'],
 realms:['A keeper at every door. Ask one of them, they love to be asked.','The eagle sits in front of the door to Skysea. Be polite to her.','I went through the door to Lyra once. I still dance like that.'],
};
