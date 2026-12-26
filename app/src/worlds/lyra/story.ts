// LYRA: THE SEVEN KEYS OF CELESTIAL ORIGINS. Who lives here, what they ask, and what a traveller can read. Pure words and
// places; journey.ts holds the rules. Everything about the Lyran worlds is invented. The tablets say which things are not.
import type {RealmId,XYZ} from './plan';
import {RINGS} from './plan';
export const PEOPLE=['lyran','lyran-king','sirian-guard','sirian-tide','arcturian','pleiadian','pleiadian-man','avian','crystal','dragon'] as const;export type PeopleId=typeof PEOPLE[number];
export const isPeople=(v:unknown):v is PeopleId=>PEOPLE.includes(v as PeopleId);
/** `after`: how many keys open this form to a traveller. */
export const FORMS:Record<PeopleId,{name:string;line:string;after:number;sex:'masculine'|'feminine';tall:number}>={
 lyran:{name:'Lyran',line:'Feline, of the golden plain',after:0,sex:'feminine',tall:1},pleiadian:{name:'Pleiadian',line:'A gardener of the seven hills',after:0,sex:'feminine',tall:.98},'pleiadian-man':{name:'Pleiadian singer',line:'Of the musical gardens',after:0,sex:'masculine',tall:1},
 'lyran-king':{name:'Lyran, maned',line:'In the dress of the council',after:1,sex:'masculine',tall:1.06},arcturian:{name:'Arcturian',line:'A light-wright of the crystal realm',after:2,sex:'feminine',tall:1.09},crystal:{name:'Crystal being',line:'Speaks in tones',after:3,sex:'masculine',tall:1.04},
 avian:{name:'Avian',line:'Wings of the high isles',after:4,sex:'masculine',tall:1.02},'sirian-tide':{name:'Sirian of the tide',line:'Archivist of the drowned library',after:5,sex:'feminine',tall:1.02},'sirian-guard':{name:'Sirian guardian',line:'Of the jackal houses',after:5,sex:'masculine',tall:1.07},dragon:{name:'Dragon-kin',line:'Keepers of old places',after:6,sex:'masculine',tall:1.12}};
export const DYES=['#ffffff','#e3b35a','#c4473a','#2f8f8a','#3c62c8','#7d4fc0','#4d9a52','#33343c'] as const;

export const REALM:Record<RealmId,{name:string;line:string;key:string;star:string}>={
 aurelia:{name:'Aurelia',line:'Aurekhet, capital of the golden planet',key:'Creation',star:'A fictional world in the direction of Vega'},
 arcturus:{name:'The Arcturian Crystal Realm',line:'Terraces of light',key:'Wisdom',star:'A fictional world in the direction of Arcturus'},
 pleiades:{name:'The Pleiadian Garden',line:'Hills that sing',key:'Harmony',star:'A fictional world in the direction of the Pleiades'},
 aerie:{name:'The Avian Sky Kingdom',line:'Isles above the cloud',key:'Courage',star:'A fictional world in the direction of Altair'},
 sirius:{name:'The Sirian Water Kingdom',line:'Causeways and the drowned library',key:'Knowledge',star:'A fictional world in the direction of Sirius'},
 moon:{name:'The Lost Lyran Moon',line:'Ruins that still remember',key:'Compassion',star:'A fictional moon of Aurelia'},
 sun:{name:'The Central Sun Sanctuary',line:'Where the seven roads meet',key:'Unity',star:'A fictional place outside all maps'}};
export const KEYS=['Creation','Wisdom','Harmony','Courage','Knowledge','Compassion','Unity'] as const;

export type Npc={id:string;name:string;role:string;people:PeopleId;realm:RealmId;at:XYZ;/** The way they face, radians, 0 looks south (+z). */yaw:number;does:'idle'|'talk'|'sit'|'dance1'|'meditate';dye?:string;/** What they say when they have nothing to ask. */idle:string;about:readonly [string,string][]};
const PI=Math.PI,p=(x:number,y:number,z:number):XYZ=>({x,y,z});
export const NPCS:readonly Npc[]=[
 {id:'senai',name:'Senai',role:'Architect of the Lyran house',people:'lyran',realm:'aurelia',at:p(3.4,.35,198),yaw:0,does:'talk',idle:'I measure the city every morning. It is never quite the size I left it.',about:[
  ['Who built this city?','My grandmothers and their neighbours, one course of stone a year. The gold cap is mine. I was young and wanted to be seen from the moon.'],['Why do you build so large?','We do not. We build slowly. Large is only what slow looks like afterwards.'],['What do you want for yourself?','To finish one small house with a crooked door and live in it. The council keeps finding me temples.']]},
 {id:'asharu',name:'Asharu',role:'Voice of the council',people:'lyran-king',realm:'aurelia',at:p(109,.45,-150),yaw:-PI/2,does:'idle',idle:'Speak freely. The echo in this hall keeps no minutes.',about:[
  ['Are you the king?','I am the voice this year. Nemira had it before me, and shouted less. The crown is heavy so that nobody asks to keep it.'],['What broke the star gate?','Pride, mostly. Each world believed that its key was the one that mattered, and took it home.'],['Do you miss anything?','My brother tends boats at the docks. He calls me Your Loudness. I miss not deserving it.']]},
 {id:'tavi',name:'Tavi',role:'Seller of small useful things',people:'lyran',realm:'aurelia',at:p(-58,.12,110),yaw:0,does:'talk',dye:'#c4473a',idle:'String, lamp oil, second thoughts. Everything is fairly priced: nothing costs anything.',about:[
  ['How does the market work?','You bring what you made, you take what you need. If the table is empty by evening, we did well.'],['What is the strangest thing you sold?','A silence. An Arcturian swapped it for a drum. We both felt we had cheated the other.'],['Where should I look around?','The archives, if you like whispers. The Temple of Resonance, if you do not.']]},
 {id:'ankor',name:'Ankor',role:'Warden of the Grand Pyramid',people:'sirian-guard',realm:'aurelia',at:p(4.6,.15,-88),yaw:0,does:'idle',idle:'The door is open. It has always been open. People like to ask anyway.',about:[
  ['Is it a tomb?','No one lies here. It is an instrument the size of a hill. The old builders wanted to hear the sky, and made a very large ear.'],['Why does a Sirian guard it?','I came to return a borrowed book. That was thirty years ago. The book was good and the shade is excellent.'],['Are you ever afraid?','Of moths. Do not tell the sphinxes.']]},
 {id:'nemira',name:'Nemira',role:'Archivist of the Great Library',people:'sirian-tide',realm:'aurelia',at:p(-108,.45,-150),yaw:PI/2,does:'talk',idle:'Return books to the wrong shelf. That is how anything new gets found.',about:[
  ['What is kept here?','What people were wrong about, and how they found out. It is by far our largest section.'],['Do you miss the water?','I keep a bowl of it on the desk. We look at each other.'],['Were you the voice of the council?','For one year. I learned that a pause, held long enough, will pass most laws.']]},
 {id:'ilumei',name:'Ilumei',role:'Light-wright at the Observatory of Vega',people:'arcturian',realm:'aurelia',at:p(190,9.45,-191),yaw:-PI/2,does:'idle',idle:'Look up slowly. The light took years to arrive; you can spare a minute.',about:[
  ['What is a light-wright?','I bend light until it says something. Then I try to stop, which is the harder half of the craft.'],['What do you see up there?','Four of the roads are dark. A road is only dark when nobody walks it.'],['Is it lonely work?','It was. Then Kesh began landing on my roof to complain about the wind.']]},
 {id:'yselle',name:'Yselle',role:'Gardener of the sacred courts',people:'pleiadian',realm:'aurelia',at:p(62,.5,113),yaw:0,does:'idle',idle:'Shh. The figs are deciding.',about:[
  ['What do you grow?','Shade, first. Then everything that likes shade. Then people who like everything that likes shade.'],['Why did you leave your hills?','My hills sing all night. I wanted to learn what I sound like.'],['Any advice?','Water the roots, not the flowers. It works on gardens too.']]},
 {id:'kesh',name:'Kesh',role:'Watcher of the upper winds',people:'avian',realm:'aurelia',at:p(163,.12,-140),yaw:-PI/2,does:'idle',idle:'You walk well, for someone with nothing on their back.',about:[
  ['Can you teach me to fly?','No one can. I can teach you to fall politely. The rest is a matter of opinion.'],['Why live on the ground?','I broke a wing being magnificent. I stayed for the soup.'],['What is courage, to you?','Telling a flock that it is flying the wrong way. Then flying at the back.']]},
 {id:'vharun',name:'Vharun',role:'Keeper of the city below',people:'dragon',realm:'aurelia',at:p(-141,-14.98,-213),yaw:PI/2,does:'idle',idle:'Mind your head. Mind mine, too.',about:[
  ['Who lives down here?','Those who like the sound of water at night. There are more of us than the city above remembers to count.'],['Were you a guardian?','I guarded a door on the moon for a long time. Then I noticed that nobody was coming, and that I had been the one locked in.'],['Do people fear you?','At first. Then they ask about the teeth. Then they ask about the garden. I prefer the third question.']]},
 {id:'chime',name:'Chime',role:'A voice in the Temple of Resonance',people:'crystal',realm:'aurelia',at:p(-137,.45,-55.4),yaw:PI/2,does:'idle',idle:'(A low note, then the same note, pleased with itself.)',about:[
  ['What do your notes mean?','(Three rising notes.) Roughly: every word is a small building. You are standing in one.'],['Do you ever sleep?','(A very long note.) That was it.']]},
 {id:'oriel',name:'Oriel',role:'Speaker for the crystal terraces',people:'arcturian',realm:'arcturus',at:p(4,0,33),yaw:.4,does:'idle',dye:'#3c62c8',idle:'We think in shapes here. Yours is a good one: open on one side.',about:[
  ['What is this place?','A question we built instead of asking it aloud.'],['Why did you keep the key?','We believed that wisdom should be guarded from people who had none. You see the difficulty.']]},
 {id:'tonnar',name:'Low Tonn',role:'Teacher of the seven tones',people:'crystal',realm:'arcturus',at:p(-15,3,-12),yaw:.9,does:'idle',idle:'(One tone. It goes round the terraces and comes back older.)',about:[['Can you say my name?','(Two notes, a gap, one note.) The gap is the important part.']]},
 {id:'daven',name:'Daven',role:'Tuner of the musical gardens',people:'pleiadian-man',realm:'pleiades',at:p(4,0,33),yaw:.4,does:'idle',idle:'Do you hear that? No? Good. That is the rest before the tune.',about:[
  ['How does a garden sing?','Wind, hollow stems, patience. Mostly we take credit for the wind.'],['What went quiet?','The lilies. They close when nobody listens. I listened, but I was also talking. I talk a great deal.']]},
 {id:'auren',name:'Auren',role:'Steward of the high isles',people:'avian',realm:'aerie',at:p(4.5,0,32),yaw:.4,does:'idle',dye:'#4d9a52',idle:'The edge is not a wall. It is a door with a view.',about:[
  ['Has anyone fallen?','Everyone. The wind puts you back. It sighs, but it does.'],['Why is the far beacon dark?','A storm sat down on that isle and we were each waiting for someone braver. For nine years.']]},
 {id:'halune',name:'Halune',role:'Reader of the drowned library',people:'sirian-tide',realm:'sirius',at:p(4,.4,34),yaw:.4,does:'idle',dye:'#2f8f8a',idle:'Walk on down. The water knows that you are a guest and will keep out of your way.',about:[
  ['Why keep books under water?','Fire. We were tired of fire.'],['Who is the figure by the ring?','Setu. He guards the clocks. He is very strict with time, and has never once been early.']]},
 {id:'setu',name:'Setu',role:'Guardian of the tide clocks',people:'sirian-guard',realm:'sirius',at:p(56,1,6),yaw:-PI/2,does:'idle',idle:'It is exactly now.',about:[['Are you always this serious?','I laughed once. It was on a feast day, so it was permitted.']]},
 {id:'esh',name:'Esh',role:'The last keeper of the moon',people:'dragon',realm:'moon',at:p(14,-10,-58),yaw:0,does:'sit',dye:'#7d4fc0',idle:'You came back. People say that they will. You are the first to bother.',about:[
  ['How long have you been here?','I stopped counting when I ran out of wall.'],['Why did everyone leave?','The wells failed and the ships were small. They promised to return for me. I believe that they meant it, which is worse.']]},
 {id:'sol',name:'The Seven-Voiced',role:'Host of the Central Sun',people:'crystal',realm:'sun',at:p(4,0,34),yaw:.4,does:'idle',idle:'(Seven notes at once, and somehow none of them in front.)',about:[['Which world is the greatest?','(Laughter, in thirds.) Ask which finger is the hand.']]},
];
export const npc=(id:string)=>NPCS.find(n=>n.id===id)!;

export type Step={id:string;/** What the goal line says. */text:string;realm:RealmId}&(
 |{kind:'talk';who:string;says:readonly string[]}
 |{kind:'go';at:XYZ;r:number;found?:string}
 |{kind:'touch';spots:readonly XYZ[];verb:string;look:'lamp'|'crystal'|'lily'|'seal'|'scroll'|'key';each?:readonly string[]}
 |{kind:'song';at:XYZ;/** Which of the bells round `at`, in order. */tune:readonly number[];bells:number;r:number}
 |{kind:'dials';at:XYZ;want:readonly number[];hint:string}
 |{kind:'rings';ring:'first'|'storm'}
 |{kind:'gate';to:RealmId}
 |{kind:'pair'}|{kind:'form'}|{kind:'place';n:number});
export type Quest={id:string;title:string;chapter:number;/** One or two sentences when it opens. */why:string;/** What was learned, when it ends. */end:string;steps:readonly Step[];/** This quest ends with a key in hand. */key?:number};
const talk=(who:string,text:string,...says:string[]):Step=>({id:'talk-'+who,kind:'talk',who,text,says,realm:npc(who).realm}),go=(id:string,text:string,realm:RealmId,at:XYZ,r:number,found?:string):Step=>({id,kind:'go',text,realm,at,r,found}),
 touch=(id:string,text:string,realm:RealmId,verb:string,look:'lamp'|'crystal'|'lily'|'seal'|'scroll'|'key',spots:XYZ[],each?:string[]):Step=>({id,kind:'touch',text,realm,verb,look,spots,each}),
 song=(id:string,text:string,realm:RealmId,at:XYZ,bells:number,r:number,...tune:number[]):Step=>({id,kind:'song',text,realm,at,bells,r,tune}),dials=(id:string,text:string,realm:RealmId,at:XYZ,hint:string,...want:number[]):Step=>({id,kind:'dials',text,realm,at,hint,want}),
 gate=(to:RealmId):Step=>({id:'gate-'+to,kind:'gate',to,text:to==='aurelia'?'Go home through the gate':'Take the star gate at the end of the Star Chamber',realm:to==='aurelia'?'sun':'aurelia'});
export const STAR_GATE=p(0,.95,-196.6),STAR_ROOM=p(0,.45,-186),SUN_ROOM=p(27,.45,-160),MOON_ROOM=p(-27,.45,-160),LEMURIA_GATE=p(0,.35,236),SANCTUARY=p(0,16.3,-311);

export const QUESTS:readonly Quest[]=[
 // I Creation
 {id:'arrival',chapter:0,title:'The Court of Seven Gates',why:'You have come through an old gate of Lemuria into a city of gold and river light. Someone is waiting by the steps.',end:'The avenue is lit for you. It was once lit for every guest.',steps:[
  talk('senai','Speak with the architect by the steps','You came through the Lemurian gate. It has not opened since my grandmother was small.','This is Aurekhet. Behind you stand seven gates, and six of them are dark. We used to be neighbours with half the sky.','The council will want to see you. But first, light the avenue. A guest should arrive like a guest.'),
  touch('lamps','Light the four lamps of the avenue','aurelia','Light the lamp','lamp',[p(-7.6,0,165),p(7.6,0,144),p(-7.6,0,123),p(7.6,0,102)])]},
 {id:'city',chapter:0,title:'A City That Hums',why:'Before the council there is a river to cross, and Tavi in the market, who knows everyone.',end:'Tavi has told four people about you, so by now the whole city knows.',steps:[
  talk('tavi','Find Tavi in the market, west of the avenue','A stranger! Sit. No, there is no chair, that was optimism.','You want the council? Over the bridge, through the two towers, and east. Follow the smell of old arguments.'),
  go('bridge','Cross the River of Light','aurelia',p(0,1.8,36),7,'The river carries light down from the mountains. The city drinks it.'),go('dial','Stand on the Plaza of the Dial','aurelia',p(0,.12,-28),9,'Seven paths in gold, round one tall crystal. Six of them end at worlds nobody visits.')]},
 {id:'council',chapter:0,title:'The House of the Council',why:'The Golden Palace stands east of the great pyramid.',end:'You are a guest of the council, with leave to enter every house in the city.',steps:[
  talk('asharu','Speak with the Voice of the council','So the Lemurian gate still knows its trade. Welcome.','Seven worlds once shared one star gate. It was opened by seven keys, and one winter each world took its own key home, to keep it safe. You can guess how safe we have all been since.','We cannot ask for the keys back. We are the ones who quarrelled. But you have quarrelled with no one. Will you go?'),
  go('throne','Look into the council chamber','aurelia',p(112,.45,-150),6,'Seven seats. Dust on six.')]},
 {id:'pyramid',chapter:0,title:'Into the Grand Pyramid',why:'Ankor keeps the open door of the Pyramid of Celestial Origins.',end:'Sun to the east, moon to the west, stars to the north. It is less a building than a sentence.',steps:[
  talk('ankor','Meet the warden before the great door','Asharu sent word: tall, polite, not from here.','Go in. The hall first, then the chamber of the sun and the chamber of the moon. Look at each. The builders put the question before the answer.'),
  go('hall','Enter the great hall','aurelia',p(0,.45,-150),5),touch('seals','Look into the chamber of the sun and the chamber of the moon','aurelia','Look into the stone','seal',[p(25,.45,-157.6),p(-25,.45,-157.6)],['In the stone: a golden plain, and someone laying the first course of a wall.','In the stone: the same plain at night, and someone else, taking the wall down to build it better.'])]},
 {id:'first-key',chapter:0,key:0,title:'The Key of Creation',why:'Behind the hall lies the Star Chamber, with a map of the seven worlds in its floor and a sleeping gate at its end.',end:'The Key of Creation: to make is also to make room.',steps:[
  dials('starmap','Turn the three rings of the star map','aurelia',p(0,.45,-184.5),'The hymn on the wall says: the first ring looks east, the second is at rest, the third faces what the first has left.',2,0,6),
  touch('key','Take the Key of Creation','aurelia','Take the key','key',[p(0,.45,-190.5)])]},
 // II Wisdom
 {id:'letter',chapter:1,title:'A Message Written in Light',why:'The gate is awake, and one road is lit. Ilumei, at the Observatory of Vega, saw it happen.',end:'The message is short. It says: come, and bring a question.',steps:[
  talk('ilumei','Climb to the Observatory of Vega in the east','You woke a road! I spilled my tea on the moon.','That blue one is mine: the crystal realm. My people hold the Key of Wisdom and have been too wise to use it.','Help me set the great armillary, and we shall ask them properly.'),
  dials('vega','Set the three rings of the armillary','aurelia',p(185.5,9.45,-196),'Ilumei says: the outer ring a quarter past, the middle one opposite, the inner one just before the start.',2,4,7)]},
 {id:'to-arcturus',chapter:1,title:'Through the Star Gate',why:'The gate in the Star Chamber knows the way now.',end:'It is quiet here in the way that a held breath is quiet.',steps:[gate('arcturus'),
  talk('oriel','Speak with Oriel','Ilumei’s handwriting has not improved.','You ask for the Key of Wisdom. We shall not refuse. We shall ask you to notice some things first, and then you will see why we were slow.')]},
 {id:'rays',chapter:1,title:'Five Quiet Towers',why:'Five towers of crystal once answered one another across the terraces.',end:'Light goes round. No tower keeps it, and so all of them have it.',steps:[
  touch('towers','Wake the five towers','arcturus','Wake the crystal','crystal',[p(36,3,18),p(46,1.5,-22),p(6,1.5,-50),p(-42,1.5,-28),p(-38,3,16)])]},
 {id:'language',chapter:1,title:'What the Crystal Says',why:'Low Tonn speaks in tones. The terraces are a school, and this is the first lesson.',end:'You know three words now: here, again, together.',steps:[
  talk('tonnar','Find Low Tonn on the terraces','(A tone, and in it somehow the words.) Listen. Then answer. That is all a language is.','Every stone round me has a voice. I shall sing; you repeat.'),
  song('here','Repeat: “here”','arcturus',p(-22,1.5,-20),5,4.2,0,2,4),song('again','Repeat: “here, again”','arcturus',p(-22,1.5,-20),5,4.2,0,2,4,2,0),song('together','Repeat: “together”','arcturus',p(-22,1.5,-20),5,4.2,4,3,1,3,4,0)]},
 {id:'wisdom',chapter:1,key:1,title:'The Key of Wisdom',why:'The key lies at the top of the terraces, under three rings that nobody has dared to move.',end:'The Key of Wisdom: a good answer keeps the question open.',steps:[
  dials('crown','Turn the rings at the summit','arcturus',p(0,6.7,6),'Cut in the step: “All three alike, and none at rest. Count the worlds that quarrelled; leave out the one that made peace.”',6,6,6),
  touch('key2','Take the Key of Wisdom','arcturus','Take the key','key',[p(0,6.7,0)])]},
 // III Harmony
 {id:'gardener',chapter:2,title:'The Gardener’s Errand',why:'Yselle, in the gardens of the capital, comes from the world that holds the third key.',end:'Four pools, four small bells. She hears home in them.',steps:[
  talk('yselle','Visit Yselle in the botanical gardens','You smell of thin air and good manners. You have been among the Arcturians.','My own hills keep the Key of Harmony. They will not give it to someone who cannot water a garden. Show me.'),
  touch('pools','Open the four pools of the garden','aurelia','Open the water','seal',[p(50,.5,122),p(74,.5,122),p(62,.5,134),p(66,.5,108)])]},
 {id:'to-pleiades',chapter:2,title:'Seven Hills',why:'The second road is green.',end:'The hills are humming, but there are gaps in the tune.',steps:[gate('pleiades'),
  talk('daven','Speak with Daven','Yselle sent you? Then you have been judged by a fig tree and passed.','The garden is an instrument, and it has lost its middle. The moon-lilies closed. Would you ask them nicely?')]},
 {id:'lilies',chapter:2,title:'The Moon-Lilies',why:'Six lilies sleep in the hills. They open for someone who stops.',end:'They were never broken. They were waiting to be listened to.',steps:[
  touch('lilies','Wake the six moon-lilies','pleiades','Sit with the lily','lily',[p(38,0,6),p(56,0,-30),p(8,0,-28),p(-34,0,-40),p(-56,0,2),p(-30,0,34)])]},
 {id:'choir',chapter:2,title:'A Tune With a Hole in It',why:'Daven has most of a song. The garden has the rest.',end:'The song is finished. Daven is already changing it.',steps:[
  talk('daven','Tell Daven that the lilies are open','I heard! I was singing at the time and stopped. Remarkable.','Come to the ring of stems and give me the middle of the tune.'),
  song('middle','Play the middle of the tune','pleiades',p(16,0,14),6,4.6,1,3,5,3,2)]},
 {id:'harmony',chapter:2,key:2,title:'The Key of Harmony',why:'On the high hill the whole garden can be heard at once.',end:'The Key of Harmony: not the same note. The same room.',steps:[
  go('hilltop','Climb the listening hill','pleiades',p(34,14,-58),9,'From here even the wrong notes are in tune.'),song('whole','Play the whole tune','pleiades',p(34,14,-58),6,4.6,0,1,3,5,3,2,0),touch('key3','Take the Key of Harmony','pleiades','Take the key','key',[p(34,14,-58)])]},
 // IV Courage
 {id:'watcher',chapter:3,title:'The Watcher Who Walks',why:'Kesh lives in the avian quarter by the observatory, on the ground.',end:'Kesh gives you one feather, on loan, and a great deal of advice.',steps:[
  talk('kesh','Find Kesh in the north-east quarter','Three keys. People will start to expect things of you. My condolences.','The fourth is with my flock, on isles that the ground cannot reach. You will need wings there. Take a feather. Give it to the wind before you give it any thought.')]},
 {id:'to-aerie',chapter:3,title:'Above the Cloud',why:'The third road goes straight up.',end:'There is a great deal of sky here, and very little to hold.',steps:[gate('aerie'),
  talk('auren','Speak with Auren','Kesh lent you a feather? Kesh lends nobody anything. Turn round, let me look at you.','Jump, and jump again in the air, and it will open. Look where you want to go. The wind does the rest and takes none of the credit.')]},
 {id:'wings',chapter:3,title:'Falling, Politely',why:'Six rings of light hang between the isles.',end:'You landed on your feet, on purpose, more or less.',steps:[{id:'first',kind:'rings',ring:'first',realm:'aerie',text:'Fly through the six rings'}]},
 {id:'storm',chapter:3,title:'The Isle Nobody Went To',why:'Past the last isle a storm has been sitting on a beacon for nine years.',end:'It was mostly noise.',steps:[
  {id:'storm',kind:'rings',ring:'storm',realm:'aerie',text:'Follow the rings into the storm'},touch('beacon','Light the far beacon','aerie','Light the beacon','lamp',[p(-4,34,-124)],['The storm considers this, and goes to be a storm somewhere else.'])]},
 {id:'courage',chapter:3,key:3,title:'The Key of Courage',why:'With the beacon lit, the whole flock can see the far isle. The key was never hidden. It was only far.',end:'The Key of Courage: being afraid, and being kind to it.',steps:[
  touch('key4','Take the Key of Courage','aerie','Take the key','key',[p(-4,34,-113)]),talk('auren','Fly back to Auren','Nine years, and it took someone who learned to fly this morning. We shall be telling that against ourselves for a while.','Keep the feather. Kesh will pretend to be angry.')]},
 // V Knowledge
 {id:'archive',chapter:4,title:'The Archivist’s Shelf',why:'Nemira, in the Great Library, keeps three scrolls that cite a fourth. The fourth is under a sea.',end:'All three scrolls end with the same line: see the drowned shelf.',steps:[
  talk('nemira','Ask Nemira about the fifth key','You found courage before knowledge? That is the usual order, sadly.','Three scrolls in the Hall of Records speak of the key of my home world. Fetch them for me; the ladder and I are not speaking.'),
  touch('scrolls','Read three scrolls in the Hall of Records','aurelia','Read the scroll','scroll',[p(-131,.45,-141),p(-131,.45,-159),p(-134,.45,-150)],['“The tide has two clocks. Trust the slower.”','“What is known by one is kept. What is known by two is knowledge.”','“For the key, see the drowned shelf.”'])]},
 {id:'to-sirius',chapter:4,title:'The Water Kingdom',why:'The fourth road smells of rain.',end:'The sea stands back from the stair like a curtain.',steps:[gate('sirius'),
  talk('halune','Speak with Halune','Nemira still files things by feeling? Then you have earned a sit-down.','The library is below. Walk down; the water will make room. Three lamps down there have gone out, and nobody can read by the light of fish, whatever the fish say.')]},
 {id:'drowned',chapter:4,title:'The Drowned Library',why:'Down the sand stair, under the surface, stand the shelves.',end:'Light under water has nowhere to hurry to.',steps:[
  go('below','Walk down under the water','sirius',p(0,-10.5,-28),9,'You breathe. It is only polite of the sea to allow it.'),touch('sealamps','Light three lamps under the sea','sirius','Light the lamp','lamp',[p(9,-11,-34),p(-9,-11,-34),p(0,-11,-44)])]},
 {id:'clocks',chapter:4,title:'Two Clocks',why:'Setu guards the tide clocks on the eastern isle. They have disagreed for a century.',end:'Setu checks it twice, and very nearly smiles.',steps:[
  talk('setu','Speak with the guardian on the eastern isle','State your business. Briefly, or at length; I have both kinds of time.','One clock runs fast. I shall not say which. It would be unfair to the other.'),
  dials('tide','Set the tide clocks','sirius',p(66,1,-4),'Setu says: the slow clock shows five. The fast one, two ahead of it. The moon between them stands where they would meet.',5,7,6)]},
 {id:'knowledge',chapter:4,key:4,title:'The Key of Knowledge',why:'The clocks agree, and a shelf that was locked is not.',end:'The Key of Knowledge: worth nothing until it is lent.',steps:[
  touch('key5','Take the key from the drowned shelf','sirius','Take the key','key',[p(0,-11,-36)],['Between two books lies the key, used as a bookmark.']),talk('halune','Show Halune','There it was, on page forty. We looked everywhere but in a book.')]},
 // VI Compassion
 {id:'below-city',chapter:5,title:'The Keeper Who Left',why:'Under the pyramid’s west side a stair goes down into the city below. Vharun knows the moon.',end:'He has carried a lamp for a friend for a very long time.',steps:[
  talk('vharun','Go down the Stair of Echoes and find Vharun','You are looking for the moon’s key. I hoped somebody would, and hoped that it would not be today.','I kept a door up there with another. I left. I said I would come back. It has been... some time.','Her name is Esh. If she asks, tell her the truth.')]},
 {id:'to-moon',chapter:5,title:'The Lost Moon',why:'The fifth road has no light at all. The gate opens anyway.',end:'Someone swept these steps this morning.',steps:[gate('moon'),
  touch('traces','Read the three marks of those who left','moon','Read the stone','seal',[p(-30,0,18),p(40,0,-14),p(-44,0,-46)],['“We are going for water. We will be quick.”','“Take the small ones first.”','“Esh stays to keep the lamp. We will send for Esh.”'])]},
 {id:'esh',chapter:5,title:'The Last Keeper',why:'In the great crater stands a small pyramid with a light in the door.',end:'She had kept a cup out for him. She takes the second one down too, for you.',steps:[
  talk('esh','Go down into the crater','Stop there. Let me look at a face. ...Good. Sit, if you like.','Vharun? He is alive? And ashamed. Good. Both of those are good.','I am not angry. I was angry for a while. It is very tiring on a moon.')]},
 {id:'lamps-moon',chapter:5,title:'Lamps for Someone Coming Home',why:'Esh kept one lamp burning. There were five.',end:'From Aurelia tonight, people will look up and ask who lives there.',steps:[
  touch('five','Light the five lamps of the crater','moon','Light the lamp','lamp',[p(36,0,-62),p(28,0,-82),p(3,0,-84),p(-9,0,-62),p(12,0,-40)])]},
 {id:'compassion',chapter:5,key:5,title:'The Key of Compassion',why:'Esh has the key in her sleeve. She has always had it.',end:'The Key of Compassion: going back.',steps:[
  talk('esh','Return to Esh','Here. It opens nothing, by itself. I used to think that this was a flaw.','Tell him the cup is still out.'),touch('key6','Take the Key of Compassion','moon','Take the key','key',[p(11,-10,-56)]),talk('vharun','Bring the news to Vharun, in the city below','She said... the cup?','I shall need to pack. What does one bring to an apology? Bread. I shall bring bread.')]},
 // VII Unity
 {id:'gathering',chapter:6,title:'Six Keys on a Table',why:'Asharu has called the council. For the first time in memory, all of it.',end:'They argued for an hour about who should speak first, and then all listened. It was a beginning.',steps:[
  talk('asharu','Return to the council with six keys','Look at that. Six keys on one table, and no one is reaching for them.','The seventh was never taken home. It lies at the Central Sun, where the roads meet, and it cannot be carried off by one world. Believe me, we tried.')]},
 {id:'to-sun',chapter:6,title:'Where the Roads Meet',why:'The last road is white.',end:'Seven roads, one light, and no throne anywhere.',steps:[gate('sun'),
  talk('sol','Speak with the Seven-Voiced','(Seven voices.) You came by every road. Most come by one, and call it the road.','Set the keys where they belong. Then we shall sing, and you will take the part that is missing.')]},
 {id:'seven',chapter:6,title:'Seven Places',why:'Seven stands ring the sanctuary, each at the end of a road.',end:'None of them is higher than the others. Someone measured.',steps:[
  touch('stands','Set the keys on the seven stands','sun','Set the key','seal',Array.from({length:7},(_,i)=>{const a=(i+.5)/3.5*PI;return p(Math.sin(a)*22,0,Math.cos(a)*22)}),['Creation.','Wisdom.','Harmony.','Courage.','Knowledge.','Compassion.','And one place left empty, for whoever comes next.'])]},
 {id:'hymn',chapter:6,title:'The Hymn of Seven Peoples',why:'Seven bells, one from each world.',end:'It ends on a question, so that someone will have to sing it again.',steps:[
  song('hymn','Play the hymn','sun',p(0,0,0),7,8.5,0,2,4,6,5,3,1,0)]},
 {id:'unity',chapter:6,key:6,title:'The Grand Central Sun',why:'The sun over the sanctuary is awake.',end:'The Key of Unity cannot be carried. It is what happens when it is put down.',steps:[
  touch('key7','Put down the Key of Unity','sun','Put it down','key',[p(0,0,-10)]),gate('aurelia'),talk('asharu','Go home and tell them','Come to the window. No, look. All seven gates.','There is a ship at the docks with nobody’s name on it. We thought it might be yours.')]},
 ];
/** Outside the main story: open from the start, in any order. */
export const SIDES:readonly Quest[]=[
 {id:'two-lights',chapter:-1,title:'Two Lights',why:'The chamber of the sun and the chamber of the moon were built to be woken in the same moment, by two people. No one can stand in both.',end:'Sun and moon woke together. For a breath the whole pyramid rang.',steps:[{id:'pair',kind:'pair',realm:'aurelia',text:'With another traveller: one in the chamber of the sun, one in the chamber of the moon, at the same time'}]},
 {id:'own-sanctuary',chapter:-1,title:'A Sanctuary of Your Own',why:'In the cliffs behind the pyramid is a hidden house of three rooms. The council forgot it. You may have it.',end:'It is small, and it is yours, and it already looks lived in.',steps:[go('find','Find the hidden sanctuary up the northern stair','aurelia',SANCTUARY,9,'Three rooms in the rock, and nobody’s name on the door.'),{id:'furnish',kind:'place',n:4,realm:'aurelia',text:'Set out four things in your sanctuary'}]},
 {id:'another-face',chapter:-1,title:'Another Face',why:'Lyrans say that a guest should try the host’s shoes. They mean it.',end:'You see over different things now.',steps:[{id:'form',kind:'form',realm:'aurelia',text:'Change your form at the mirror of water by the gates'}]},
];
export const CHAPTERS=['Creation','Wisdom','Harmony','Courage','Knowledge','Compassion','Unity'].map((k,i)=>({name:'The Key of '+k,key:k,realm:(['aurelia','arcturus','pleiades','aerie','sirius','moon','sun'] as const)[i]}));
export const ringsOf=(s:Step)=>s.kind==='rings'?RINGS[s.ring]:[];
export const MIRROR=p(-8,.35,204);

/** Tablets to read. `kind` keeps apart what is documented, what is measured, what some people believe, and what is made up. */
export type Tablet={id:string;kind:'history'|'astronomy'|'belief'|'story';title:string;text:string;at:XYZ};
export const TABLET_KIND={history:'Documented history',astronomy:'Astronomy',belief:'A belief some people hold',story:'Invented for this world'} as const;
export const TABLETS:readonly Tablet[]=[
 {id:'lyra',kind:'astronomy',title:'Lyra',text:'Lyra is a small constellation of the northern sky: a pattern of stars at very different distances, seen from Earth. It is not a galaxy and not a place. No inhabited planet is known there. The Lyran worlds of this game are invented.',at:p(6,.35,222)},
 {id:'vega',kind:'astronomy',title:'Vega',text:'Vega, the brightest star of Lyra, is about 25 light years away and spins so fast that it is flattened. The slow wobble of Earth’s axis made it the northern pole star around 12,000 BCE, and will bring it near the pole again in roughly 12,000 years.',at:p(192,9.45,-202)},
 {id:'sirius',kind:'history',title:'Sirius and the flood',text:'Sirius is the brightest star of Earth’s night sky, 8.6 light years away. In ancient Egypt its first return to the dawn sky, as the star Sopdet, was linked with the yearly flood of the Nile and the new year.',at:p(-112,.45,-143.6)},
 {id:'giza',kind:'history',title:'The pyramids of Egypt',text:'The Great Pyramid at Giza was built for King Khufu around 2600 BCE by Egyptian workers. Their town, bakeries, tools, tombs and even a logbook of stone deliveries have been found. There is no evidence of help from anywhere but the Nile valley.',at:p(-6,.45,-98)},
 {id:'temples',kind:'history',title:'How an Egyptian temple is shaped',text:'Sloping walls, paired towers called pylons, a cornice that curves outward and columns shaped like papyrus and lotus are all documented Egyptian forms. The buildings here borrow that grammar. They copy no monument, and the carved signs spell nothing.',at:p(9,.1,-2)},
 {id:'gods',kind:'history',title:'Names from an old religion',text:'Ra was linked with the sun; Horus with the sky and kingship, shown as a falcon; Hathor with music and joy; Isis with healing and motherhood; Thoth with writing and the moon; Anubis with embalming, shown as a jackal; Sekhmet, the lioness, with war and medicine. None of them appears in this story.',at:p(-134,.45,-143)},
 {id:'arcturus',kind:'astronomy',title:'Arcturus, Altair, the Pleiades',text:'Arcturus is an orange giant about 37 light years away. Altair lies at 17 light years. The Pleiades are a young cluster of over a thousand stars, some 440 light years off. None is known to have living worlds.',at:p(134,.45,-48)},
 {id:'starseed',kind:'belief',title:'Lyrans, Sirians, Arcturians, Pleiadians',text:'In some spiritual circles since the twentieth century people speak of wise beings from these stars and feel related to them. That is a modern belief, not astronomy or history. This game borrows the names with respect and makes no claim about them.',at:p(-64,.45,-44)},
 {id:'geometry',kind:'history',title:'Sacred geometry',text:'Circles, sixfold flowers and golden proportions have been used in holy buildings of many cultures. Their mathematics is real. Powers of healing or energy said to come from them are not established. Here they are only a game’s magic.',at:p(66,.45,-46)},
 {id:'sound',kind:'astronomy',title:'Rooms that ring',text:'A room has its own low notes: with hard walls c metres apart, the deepest is the speed of sound divided by twice that distance. The Temple of Resonance was given its height and tiers from a phrase of music, and its echo in the game is worked out from its size.',at:p(-132,.45,-47)},
 {id:'quarrel',kind:'story',title:'The winter of the keys',text:'No one struck a blow. Each world sent a polite letter and took its key home. The letters are in this case. They are beautiful, and every one of them begins with “naturally”.',at:p(-134,.45,-156)},
 {id:'builders',kind:'story',title:'The first course',text:'They say that Aurekhet began as one wall, built by two people who disagreed about where it should stand. So they built it round both.',at:p(112,.45,-126)},
];
/** People of the city going about their day: a loop of corners each, and a word if spoken to. */
export type Passer={people:PeopleId;dye:string;route:readonly [number,number][];y?:number;line:string;pace?:number};
export const PASSERS:readonly Passer[]=[
 {people:'lyran',dye:'#e3b35a',route:[[5,180],[5,64],[-5,64],[-5,180]],line:'Good light today.'},{people:'pleiadian-man',dye:'#4d9a52',route:[[-6,96],[-6,176],[6,176],[6,96]],line:'I am late for a rehearsal. The others are later.'},
 {people:'lyran-king',dye:'#3c62c8',route:[[3,58],[3,8],[-3,8],[-3,58]],line:'I carry letters. Yesterday I carried a goose.'},{people:'sirian-guard',dye:'#2f8f8a',route:[[-14,-56],[14,-56],[14,-20],[-14,-20]],line:'All quiet. As I prefer it.'},
 {people:'arcturian',dye:'#7d4fc0',route:[[90,-100],[20,-100],[20,-97],[90,-97]],line:'Seventy-two steps from shade to shade.'},{people:'lyran',dye:'#c4473a',route:[[-90,-100],[-20,-100],[-20,-97],[-90,-97]],line:'Books. Heavy ones. Naturally the heavy ones are the ones asked for.'},
 {people:'pleiadian',dye:'#e3b35a',route:[[30,70],[90,70],[90,72],[30,72]],line:'Try the figs.'},{people:'sirian-tide',dye:'#3c62c8',route:[[-30,70],[-90,70],[-90,72],[-30,72]],line:'The river is warm on the south bank.'},
 {people:'avian',dye:'#ffffff',route:[[196,-104],[196,-160],[194,-160],[194,-104]],line:'Walking. For my health, they say.'},{people:'lyran',dye:'#7d4fc0',route:[[-46,112],[-46,128],[-70,128],[-70,112]],line:'I only came for string.'},
];
/** People who stay in one place and give a corner its life. */
export const FOLK:readonly {people:PeopleId;dye:string;at:XYZ;yaw:number;does:Npc['does'];line:string}[]=[
 {people:'pleiadian-man',dye:'#c4473a',at:p(-64,.12,120),yaw:.6,does:'dance1',line:'Come on. Nobody is looking. They are dancing too.'},{people:'lyran',dye:'#4d9a52',at:p(-61.5,.12,122),yaw:-2,does:'dance1',line:'This one is a harvest dance. They are all harvest dances.'},
 {people:'lyran-king',dye:'#c4473a',at:p(-52,.12,117),yaw:-1.2,does:'talk',line:'Three jars for that? In spring you said two!'},{people:'sirian-tide',dye:'#4d9a52',at:p(-52,.12,119),yaw:Math.PI-.4,does:'talk',line:'In spring they were smaller jars.'},
 {people:'arcturian',dye:'#3c62c8',at:p(-184,.45,-24),yaw:0,does:'talk',line:'So, class: why is a shadow never late?'},{people:'lyran',dye:'#ffffff',at:p(-182.4,.45,-19.5),yaw:PI,does:'idle',line:'I know this one. I think.'},{people:'pleiadian',dye:'#3c62c8',at:p(-185.6,.45,-19.5),yaw:PI,does:'idle',line:'Shh, I am drawing the teacher.'},
 {people:'dragon',dye:'#e3b35a',at:p(-170,.45,102),yaw:-1.4,does:'talk',line:'Crystal is easy. You wait until it is finished and then you stop.'},{people:'crystal',dye:'#ffffff',at:p(-171.6,.45,98.5),yaw:.2,does:'idle',line:'(A short bright note. It is probably a joke.)'},
 {people:'avian',dye:'#3c62c8',at:p(186,.2,92),yaw:1.2,does:'idle',line:'She sails at the turn of the light. Or when I find my hat.'},{people:'pleiadian',dye:'#7d4fc0',at:p(-66,.45,-36),yaw:1.57,does:'meditate',line:'...'},{people:'sirian-guard',dye:'#e3b35a',at:p(-5.4,.15,-88),yaw:0,does:'idle',line:'Ankor does the talking.'},
 {people:'lyran',dye:'#2f8f8a',at:p(66,.45,-38),yaw:-1.57,does:'meditate',line:'...'},{people:'dragon',dye:'#4d9a52',at:p(-158,-14.98,-205),yaw:.4,does:'idle',line:'Supper is at the third bell. Bring a bowl.'},{people:'sirian-tide',dye:'#e3b35a',at:p(-157,-14.98,-203),yaw:-2.6,does:'talk',line:'I like it here. The roof never leaks. It has never been outside.'},
];
