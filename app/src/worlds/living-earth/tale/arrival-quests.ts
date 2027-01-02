// The first chapter, Arrival in Lemuria: fifteen quests that walk a newcomer from the main gateway to the first evening,
// about half an hour, and nine more in the Temple of Resonance. Every step is something the player really does.
import type {KeepId,PersonId} from './places';
import type {Quest,TaleStep} from './tale';
import {CHAMBERS} from './arrival';
const talk=(who:PersonId,node:string,text:string,last=true):TaleStep=>({id:'talk-'+node,text,need:1,where:'who:'+who,last,talk:{who,node},on:e=>e.kind==='talk'&&e.node===node?'said':null});
/** Places found. What was found earlier counts. */
const see=(id:string,text:string,sights:readonly string[],need=sights.length):TaleStep=>({id:'see-'+id,text,need,where:'sight:'+sights.join(','),have:t=>sights.filter(s=>t.sights.includes(s)).length});
const play=(id:string,text:string,things:readonly string[],need=things.length):TaleStep=>({id:'play-'+id,text,need,where:'thing:'+things.map(t=>t==='echo'?'bowls':t).join(','),have:t=>things.filter(s=>t.rang.includes(s)).length});
const sit=(id:string,text:string,seats:readonly string[]):TaleStep=>({id:'sit-'+id,text,need:1,where:'seat:'+seats.join(','),have:t=>seats.some(s=>t.sat.includes(s))?1:0});
const garden=(act:'plant'|'water',need:number,text:string):TaleStep=>({id:act,text,need,where:'garden',on:e=>e.kind==='garden'&&e.act===act?'bed-'+e.bed:null});
const keep=(id:KeepId,text:string):TaleStep=>({id:'find-'+id,text,need:1,where:'keep:'+id,have:t=>t.found.includes(id)?1:0});
const HIDDEN=['pavilions','meadow','still','hide'];

export const ARRIVAL_QUESTS:readonly Quest[]=[
 {id:'through-the-gate',line:'arrival',title:'Through the gate',by:'ilan',why:'A gateway with no door, and somebody beside it with a flask of tea.',learned:'You came in the way everybody should: on foot, and expected.',steps:[
  talk('ilan','ar-hello','Talk to Ilan, beside the gateway',false),see('gateway','Walk through the Arrival Gate',['gateway']),see('square','Follow the avenue over the plaza to the village square',['square'])]},
 {id:'smell-of-bread',line:'arrival',title:'The smell of bread',by:'wren',why:'You have walked for five minutes and somebody is baking.',learned:'A village is a set of open doors that agree about lunch.',steps:[
  talk('wren','ar-wren','Say hello to Wren, at the commons',false),see('cafe','Go into the café and bakery',['cafe']),see('gallery','See what the makers made, in the gallery next door',['gallery'])]},
 {id:'rooms-for-everybody',line:'arrival',title:'Rooms for everybody',by:'oriel',why:'Oriel says you can tell a village by the rooms that belong to nobody in particular.',learned:'Public rooms are the furniture of a place. You sat in three of them.',steps:[
  see('public','Walk into three rooms that are for everybody',['visitors','rotunda','hall','table'],3)]},
 {id:'hands-in-the-ground',line:'arrival',title:'Hands in the ground',by:'idris',why:'Idris does not trust anyone with clean fingernails, and yours are very clean.',learned:'Four small jobs, and tomorrow the ground will have done most of the work.',steps:[
  talk('idris','ar-idris','Ask Idris for something to do',false),garden('plant',2,'Plant two garden beds'),garden('water',2,'Water two garden beds')]},
 {id:'something-wild',line:'arrival',title:'Something that was here before',by:'idris',why:'Some of the best planting is putting back what used to grow by itself.',learned:'Native plants ask for one good start, and then for very little.',steps:[
  see('gardens','Walk through the Living Gardens',['gardens']),see('glasshouse','Look into the long greenhouse',['glasshouse']),
  {id:'restore',text:'Do three jobs in the restoration plot',need:3,where:'farm:restore',on:e=>e.kind==='plot'&&e.plot==='restore'?e.act+' '+e.spot:null}]},
 {id:'homes-that-fit',line:'arrival',title:'Homes that fit their hill',by:'anouk',why:'Ten houses, one slope, and not one of them agreed with the others about how to stand on it.',learned:'A good house begins by asking the hill a question.',steps:[
  see('homes','Walk into two homes in the Founders Estates',['oak','butterfly','tower'],2),see('hearth','Find the house with eight sides',['hearth'])]},
 {id:'a-low-note',line:'arrival',title:'A low note from the south',by:'nerin',why:'Past the eight-sided house you feel it more than you hear it: one long, low note.',learned:'You found the Temple of Resonance. It had been humming for a while.',steps:[
  talk('nerin','ar-nerin','Follow the note, and talk to whoever is there',false),see('temple','Go inside the Temple of Resonance',['temple']),play('gong','Strike the great gong, softly',['great-gong'])]},
 {id:'seven-doors',line:'arrival',title:'Seven doors',by:'nerin',why:'Earth, water, sun, air, sound, sky and silence each have a room of their own up here.',learned:'Seven rooms, and you were a slightly different visitor in each.',steps:[
  see('chambers','Step inside all seven chambers',CHAMBERS)]},
 {id:'an-answer',line:'arrival',title:'An answer',by:'nerin',why:'Nerin says the Resonance Chamber is not for performing. It is for answering.',learned:'You gave the room its own four notes back, and it seemed pleased.',steps:[
  play('three','Play three different instruments on the hill',['great-gong','temple-bowls','gongs','bowls','chimes','basins'],3),play('echo','Give the singing bowls their four notes back',['echo'])]},
 {id:'one-minute',line:'arrival',title:'One minute',by:'nerin',why:'There is one thing left to do up here, and it is nothing.',learned:'Six breaths. Nobody asked what they were for.',steps:[
  sit('quiet','Sit for six slow breaths in any quiet place',['temple',...CHAMBERS,'lotus','pavilions','meadow','lake']),talk('nerin','ar-after','Tell Nerin which room you liked')]},
 {id:'not-on-the-map',line:'arrival',title:'Not on the map',by:'oriel',why:'Ilan’s map has four small holes in it. Ilan says they are not mistakes.',learned:'Some places are kept by leaving them out.',steps:[
  see('hidden','Find two places that are not on the map',HIDDEN,2)]},
 {id:'the-long-shore',line:'arrival',title:'The long way round the water',by:'tamsin',why:'The lake has a short path and a long one. Tamsin will know which one you took.',learned:'Water makes everybody walk at the same speed.',steps:[
  talk('tamsin','ar-tamsin','Meet Tamsin at the lake',false),see('shore','Walk along the shore, all three bends',['shore-1','shore-2','shore-3'])]},
 {id:'quiet-please',line:'arrival',title:'Quiet, please',by:'cass',why:'There is a red light over a barn door at Majestic Studios, and somebody waving at you to hurry.',learned:'Eleven seconds of nothing, recorded properly.',steps:[
  talk('cass','ar-cass','Talk to Cass, outside stage B',false),see('stage','Go in through the sound lock',['stage']),play('slate','Clap the slate for take one',['slate']),keep('reel','Bring back the song reel that Cass lost')]},
 {id:'a-circle-of-your-own',line:'arrival',title:'A circle of your own',by:'ilan',why:'Everybody who comes through the gate is lent one circle of ground, to arrange as they like.',learned:'It is not much yet. It is yours to change in this game, every time you come back.',steps:[
  {id:'place',text:'Place three things in your sanctuary',need:3,where:'sanctuary',on:e=>e.kind==='place'?'each':null}]},
 {id:'the-first-evening',line:'arrival',title:'The first evening',by:'ilan',why:'Ilan is packing up the flask. There is one cup left in it.',learned:'You arrived. The rest of the land is still there, and it can wait.',steps:[
  talk('ilan','ar-evening','Go back to Ilan at the gateway')]},

 // ---- The Temple of Resonance: one quest for each chamber, one for the grounds, one for the whole ----
 {id:'temple-earth',line:'temple',title:'Earth: what holds',by:'nerin',why:'“Begin with your feet,” says Nerin. “Everybody forgets they brought them.”',learned:'There is a garden under the roof, and it is not decoration.',steps:[
  see('earth','Go into the Earth Chamber',['earth']),play('planters','Feel the soil under the indoor trees',['planters'])]},
 {id:'temple-water',line:'temple',title:'Water: what moves',by:'nerin',why:'Two bowls of water, and a ceiling that will not keep still.',learned:'You watched one drop finish.',steps:[see('water','Go into the Water Chamber',['water']),play('basins','Let the two basins ring',['basins'])]},
 {id:'temple-sun',line:'temple',title:'Sun: what returns',by:'nerin',why:'The Solar Chamber keeps time without a clock, and is never late.',learned:'Noon is a place on the floor.',steps:[see('solar','Go into the Solar Chamber',['solar']),play('dial','Read the sundial',['dial'])]},
 {id:'temple-air',line:'temple',title:'Air: what passes',by:'nerin',why:'One of the seven has no walls. It took a long argument to leave them out.',learned:'You played seven chimes, and the wind added two.',steps:[see('air','Go under the roof of the Air Chamber',['air']),play('chimes','Play the wind chimes',['chimes'])]},
 {id:'temple-sound',line:'temple',title:'Sound: what answers',by:'nerin',why:'Three gongs hang so that each one makes the next one speak.',learned:'A sound is finished when everybody has stopped listening, not before.',steps:[play('gongs','Play the three gongs in the Resonance Chamber',['gongs']),sit('resonance','Sit down where the sound ends up',['resonance'])]},
 {id:'temple-sky',line:'temple',title:'Sky: what is far',by:'nerin',why:'Nerin has moved the day-beds a hand’s width to the left. It matters, apparently.',learned:'Looking up is also a way of sitting still.',steps:[see('celestial','Go into the Celestial Chamber',['celestial']),play('rings','Look up through the sky rings',['armillary']),sit('celestial','Lie back for six breaths',['celestial'])]},
 {id:'temple-silence',line:'temple',title:'Silence: what is left',by:'nerin',why:'The seventh room has the longest way in and the least inside.',learned:'It was not empty. It was waiting its turn.',steps:[see('silence','Go into the Silence Chamber',['silence']),play('boulder','Rest a hand on the boulder',['boulder']),sit('silence','Sit for six breaths',['silence'])]},
 {id:'temple-gardens',line:'temple',title:'The rooms without roofs',by:'nerin',why:'Between the chambers are courts that nobody mentions, because everybody wants to keep them.',learned:'The garden is the eighth chamber. Do not tell the other seven.',steps:[see('courts','Visit the Lotus Court, the Thermal Courts and the Botanical Court',['lotus','thermal','botanical']),sit('lotus','Sit in the Lotus Court',['lotus'])]},
 {id:'temple-whole',line:'temple',title:'All of it at once',by:'nerin',why:'“Now come back in,” says Nerin, “and see if it is still the same room.”',learned:'It was the same room. You were not quite the same visitor.',steps:[play('temple-bowls','Play the bowls in the great temple',['temple-bowls']),sit('temple','Sit in the great circle for six breaths',['temple']),talk('nerin','ar-whole','Talk to Nerin')]},
];
export const TOGETHER_SIT:Quest={id:'same-breath',line:'together',title:'The same breath',by:'nerin',why:'Two people who sit down in the same place find that they breathe in step. Nobody has to say anything.',learned:'You kept time with somebody, and neither of you was leading.',steps:[
 {id:'sit-with',text:'Sit for six breaths beside another traveller',need:1,where:'seat:temple',on:e=>e.kind==='sit'&&e.with?'sat':null}]};
