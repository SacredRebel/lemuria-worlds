// Six teachers the world tells stories of, as guests in the city. They go where they like, all day long, greet whoever comes, answer a
// question or two, and each has one thing to do together. The bodies are Paul's own models (app/scripts/assets/teachers.py).
// What they say here is ours: short, kind and plain. It is never given out as scripture or as a quotation.
import type {Doing,Resident,Turn} from './day';
const stroll:Doing={act:''},talk:Doing={act:'talkWarm'};
const CALM:Doing={act:'pray',breath:'belly',join:'Kneel and breathe with him',icon:'sit',together:true},
 TAI:Doing={act:'act-tai-cloud-hands',form:[['act-tai-opening',10.9],['act-tai-cloud-hands',12.8],['act-tai-closing',11.4]],join:'Move like clouds with him',icon:'people',together:true},
 BREAD:Doing={act:'act-eat',tool:'bowl',join:'Share bread with him',icon:'fire'},OPEN:Doing={act:'act-thankful',join:'Give thanks with him',icon:'people',together:true},
 DANCE:Doing={act:'act-whirl',join:'Dance with him',icon:'dance'},SWAY:Doing={act:'act-qi-sway',join:'Sway to the flute',icon:'dance',together:true},
 SKY:Doing={act:'act-qi-hold-sky',join:'Raise your arms over the water',icon:'water',together:true},CALL:Doing={act:'act-two_hand_wave',join:'Call over the valley with him',icon:'people',together:true},
 SONG:Doing={act:'singing',join:'Sing with her',icon:'people',together:true},QUIET:Doing={act:'pray',join:'Be quiet with her',icon:'sit',together:true};
const one=(id:string,who:string,role:string,height:number,way:string,/** The colour of the robe, for the simple figure far away. */robe:string,hello:string,lines:string[],asks:Resident['asks'],day:Turn[]):Resident=>({id,who,role,trade:'elder',look:{id,height,build:0,skin:null,hair:null,top:robe,bottom:null,way},hello,lines,asks,day});
export const teachers:Resident[]=[
 one('jesus','Jesus','Friend of everyone',1.8,'calm','#efe6d2','Peace to you, friend. Walk with me a little.',
  ['There is always room for one more at the table.','Whoever you find hardest to love, begin there.','You do not have to carry it alone.'],
  [{name:'How do I forgive somebody?',text:'Start small. Wish them one good thing, and mean it. The rest comes walking after.'},{name:'What matters most?',text:'Be kind to the one in front of you. It is less to remember than people think.'}],
  [[6,'free',0,OPEN],[7.6,'free',1,talk],[9.2,'creek',0,stroll],[10.6,'free',2,OPEN],[12.1,'free',3,BREAD],[13.8,'free',35,talk],[15.3,'free',4,stroll],[16.8,'free',5,OPEN],[18.5,'free',6,BREAD]]),
 one('buddha','Buddha','The awake one',1.76,'calm','#c9772f','Welcome. You have already arrived.',
  ['One breath, all the way in. One breath, all the way out.','The crystal hangs still. Everything else moves. Look at both.','Nothing to win here. That is the good news.'],
  [{name:'How do I calm my mind?',text:'Do not fight it. Sit beside it, as you would beside a child who is upset.'},{name:'Why do you smile?',text:'I was about to hurry. Then I did not.'}],
  [[6,'free',7,CALM],[8.6,'free',8,stroll],[10.1,'orchard',1,stroll],[11.5,'free',9,CALM],[13.9,'stroll',2,stroll],[15.2,'free',10,CALM],[17.6,'free',11,stroll],[19.2,'free',7,CALM]]),
 one('krishna','Krishna','Player of the flute',1.74,'graceful','#e0a526','Ah, there you are! The song was waiting for you.',
  ['Play, and mean it. That is the whole secret.','Even the cows here know this tune by now.','Do your part with joy, and let go of the applause.'],
  [{name:'What are you playing?',text:'The sound the river makes when nobody listens. Now that you ask, it is yours too.'},{name:'How do I find my courage?',text:'Do the next right thing. Courage likes to arrive a moment late.'}],
  [[6,'orchard',2,SWAY],[7.9,'free',12,stroll],[9.1,'free',13,DANCE],[10.9,'free',14,SWAY],[12.6,'stroll',5,stroll],[14,'free',15,DANCE],[15.9,'free',16,SWAY],[17.5,'free',12,stroll],[18.8,'free',17,DANCE]]),
 one('laotzu','Lao Tzu','Old man of the way',1.7,'thinker','#8d8a7c','Slowly, slowly. The path is not going anywhere.',
  ['Water never argues with a stone. Look who wins.','The useful part of a cup is the empty part.','If you are lost, good. Now you are looking.'],
  [{name:'How do I find my way?',text:'Stop pushing for a while. See where your feet go by themselves.'},{name:'What is your secret?',text:'I nap. Do not tell the others.'}],
  [[6,'free',18,TAI],[8.4,'creek',1,stroll],[9.8,'free',19,talk],[11.3,'free',20,TAI],[13.4,'free',21,stroll],[14.9,'wisdom',1,talk],[16.3,'free',18,TAI],[18.7,'free',22,stroll]]),
 one('moses','Moses','Leader of the long walk',1.84,'proud','#8a4a34','Good, you have strong legs. We have far to go.',
  ['The first step into the water is the hard one.','A few clear rules, kept together, and a people can cross a desert.','I also said I was the wrong man for it.'],
  [{name:'How do I lead people?',text:'Go first, go slowly, and count them every evening.'},{name:'Were you ever afraid?',text:'Every day. I took the staff and went anyway.'}],
  [[6,'free',34,CALL],[8.2,'free',23,stroll],[9.7,'free',24,SKY],[11.6,'free',25,talk],[13.2,'free',26,stroll],[14.8,'free',24,SKY],[16.7,'free',27,CALL],[18.9,'free',25,talk]]),
 one('mary','Mary','Mother of all who come',1.66,'graceful','#4f79b0','Hello, dear one. Have you eaten today?',
  ['Little things, done with love. That is how a day becomes holy.','The roses here answer when you talk to them.','Rest is not the same as giving up.'],
  [{name:'I feel tired.',text:'Then sit down, and let the day go on without you for a while. It knows how.'},{name:'How do I take care of others?',text:'With both hands, and with a little left over for yourself.'}],
  [[6,'free',28,QUIET],[7.8,'free',29,SONG],[9.6,'homes',3,talk],[11.1,'free',30,stroll],[12.4,'free',31,QUIET],[14.3,'free',32,SONG],[16,'free',36,stroll],[17.3,'free',33,QUIET],[19,'free',29,talk]]),
];
