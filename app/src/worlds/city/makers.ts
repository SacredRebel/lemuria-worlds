// Two people of our own with a place of their own in the city: Juno builds a small rocket beside the craft quarter, Anselm keeps the
// bookshop on the way in. Nobody real stands behind them. They live like the teachers: their own words, their own questions.
import type {Doing,Resident} from './day';
const stroll:Doing={act:''},talk:Doing={act:'talkWarm'},
 SCREW:Doing={act:'act-screw',tool:'driver',join:'Help with the screws',icon:'build'},PAINT:Doing={act:'act-paint',tool:'brush',join:'Paint a stripe with her',icon:'build'},
 CHEER:Doing={act:'act-cheering',join:'Count down with her',icon:'people',together:true},STARS:Doing={act:'act-qi-hold-sky',join:'Reach for the stars with her',icon:'sun',together:true},
 READ:Doing={act:'meditate',tool:'book',join:'Sit down and read with him',icon:'sit',together:true},SWEEP:Doing={act:'act-broom',tool:'broom',join:'Help him sweep',icon:'home'},TEA:Doing={act:'act-drink',tool:'cup',join:'Have a tea with him',icon:'fire'};
export const makers:Resident[]=[
 {id:'juno',who:'Juno',role:'Builder of the little rocket',trade:'maker',look:{id:'hazel',height:1.69,build:0,skin:'#a86f4c',hair:'#17120f',top:'#d8742c',bottom:'#3b4a5c',way:'bouncy'},
  hello:'Hi! Mind the paint, she is still wet.',
  lines:['She is small, I know. Every big one started as a drawing on a napkin.','Eleven tests so far. Ten went wrong, and each one told me something.','When she flies, she carries seeds. Somebody up there may want a garden.'],
  asks:[{name:'Will it really fly?',text:'The last one did, as high as the falls! Then it landed in the lily pool. We are working on the landing.'},{name:'How do I build something big?',text:'Build the smallest piece that can fail today. Fix it, then build the next one. That is all rocket builders do.'}],
  day:[[6,'rocket',0,SCREW],[9.3,'rocket',1,PAINT],[11.4,'rocket',2,CHEER],[12.6,'stroll',3,stroll],[13.9,'rocket',0,SCREW],[16.2,'rocket',1,PAINT],[18.2,'rocket',2,CHEER],[19.4,'rocket',3,STARS]]},
 {id:'anselm',who:'Anselm',role:'Keeper of the bookshop',trade:'elder',look:{id:'reed',height:1.77,build:.15,skin:null,hair:'#8c8a88',top:'#3f6f63',bottom:'#6b4a34',way:'thinker'},
  hello:'Come in, come in. There is no door anyway.',
  lines:['Take one with you. It comes back when it is ready.','I have read nearly all of them. The ending of the blue one I keep for a rainy day.','A good book is a friend who waits for you without asking where you were.'],
  asks:[{name:'Which book is for me?',text:'The one your hand goes to before your head has an opinion. Go on, I will look away.'},{name:'What do they cost?',text:'Nothing. Tell me afterwards what you liked. I collect those, they are worth more to me.'}],
  day:[[6,'books',0,SWEEP],[7.9,'books',1,READ],[10.4,'books',2,talk],[12.2,'books',0,TEA],[13.4,'books',1,READ],[16,'stroll',4,stroll],[17.2,'books',2,talk],[18.6,'books',1,READ]]},
];
