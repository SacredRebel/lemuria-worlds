// Where the story of Living Earth happens. Every spot was chosen by script on clear, gentle ground: outside buildings,
// trees, water, doors and the other game grounds (tests/living-earth-tale.test.ts checks it against the real land file).
// Everything here is part of a game on a concept plan: nothing is built, planned or restored on the real land.
export type P={x:number;z:number};
export type PersonId='oriel'|'idris'|'wren'|'kofi'|'tamsin'|'sol'|'maren'|'anouk'|'ilan'|'nerin'|'cass';
export type Tone='soil'|'table'|'hand'|'water'|'breath'|'mind'|'shelter';
export type Body='aarav'|'ananya'|'feminine'|'masculine';
export type Person={id:PersonId;name:string;role:string;about:string;tone:Tone|null;at:P;place:string;/** Which of Lemuria's people (avatar-pack/people.ts) this is: nobody shares a face. */look:string;/** Stands in where that body is not on this device. */body:Body;height:number;colour:string};
export const PEOPLE:readonly Person[]=[
 {id:'oriel',name:'Oriel',role:'Storykeeper',about:'Keeps the village stories and asks more than they answer.',tone:null,at:{x:8,z:-14},place:'Lemuria Village',body:'ananya',look:'coral',height:1.68,colour:'#d3a94c'},
 {id:'idris',name:'Idris',role:'Gardener',about:'Patient with soil, impatient with straight lines.',tone:'soil',at:{x:11,z:-36},place:'the garden',body:'masculine',look:'alder',height:1.84,colour:'#7f9a4e'},
 {id:'wren',name:'Wren',role:'Cook and musician',about:'Believes most problems get smaller over soup.',tone:'table',at:{x:19,z:5},place:'the commons',body:'feminine',look:'wren',height:1.7,colour:'#c4704a'},
 {id:'kofi',name:'Kofi',role:'Maker',about:'Mends first, makes second, buys nothing in this story.',tone:'hand',at:{x:-1023,z:37.5},place:'the Makers’ Barn',body:'aarav',look:'jasper',height:1.8,colour:'#a5794d'},
 {id:'tamsin',name:'Tamsin',role:'Water listener',about:'Can tell you where the rain went.',tone:'water',at:{x:-797,z:1031},place:'the Lake',body:'feminine',look:'willow',height:1.76,colour:'#2f8f86'},
 {id:'sol',name:'Sol',role:'Host of quiet places',about:'Looks after the halls where nothing has to be achieved.',tone:'breath',at:{x:-127,z:-146.5},place:'the Movement Hall',body:'masculine',look:'sol',height:1.76,colour:'#e0a23a'},
 {id:'maren',name:'Maren',role:'Teacher',about:'Learns out loud, so others can join in.',tone:'mind',at:{x:-1549.5,z:599.5},place:'the Learning Commons',body:'ananya',look:'hazel',height:1.72,colour:'#4a5a9c'},
 {id:'anouk',name:'Anouk',role:'Architect',about:'Draws the shade before drawing the wall.',tone:'shelter',at:{x:159.5,z:45},place:'the Library Rotunda',body:'feminine',look:'iris',height:1.66,colour:'#9a87c9'},
 // Hosts of the first chapter (arrival.ts). They keep no note and have no place in the last evening's circle.
 {id:'ilan',name:'Ilan',role:'Keeper of the gate',about:'Looks after a gateway that has no door, and a flask that is never empty.',tone:null,at:{x:243.6,z:-214.6},place:'the Arrival Gate',body:'aarav',look:'rowan',height:1.75,colour:'#b8653f'},
 {id:'nerin',name:'Nerin',role:'Keeper of the temple',about:'Sweeps first, and answers questions afterwards.',tone:null,at:{x:553,z:716.5},place:'the Temple of Resonance',body:'ananya',look:'willow',height:1.7,colour:'#5f8f8a'},
 {id:'cass',name:'Cass',role:'Studio director',about:'Can hear a zip being closed three rooms away.',tone:null,at:{x:-746,z:42},place:'Majestic Studios',body:'masculine',look:'reed',height:1.79,colour:'#7a5aa0'},
];
/** The eight neighbours of the story: they keep the notes and sit in the circle on the last evening. */
export const NEIGHBOURS=PEOPLE.slice(0,8);
export const person=(id:PersonId)=>PEOPLE.find(p=>p.id===id)!;
export const TONES:readonly{id:Tone;name:string;pitch:number;colour:string;who:PersonId;means:string}[]=[
 {id:'soil',name:'Soil',pitch:196,colour:'#8a7046',who:'idris',means:'what holds us up'},{id:'table',name:'Table',pitch:220,colour:'#c4704a',who:'wren',means:'what we share'},
 {id:'hand',name:'Hand',pitch:246.94,colour:'#a5794d',who:'kofi',means:'what we mend'},{id:'water',name:'Water',pitch:293.66,colour:'#3f9aa0',who:'tamsin',means:'what passes through'},
 {id:'breath',name:'Breath',pitch:329.63,colour:'#e0a23a',who:'sol',means:'what we let rest'},{id:'mind',name:'Mind',pitch:392,colour:'#6a7cc4',who:'maren',means:'what we pass on'},
 {id:'shelter',name:'Shelter',pitch:440,colour:'#9a87c9',who:'anouk',means:'what we make room for'}];

export type Item='stone'|'wood'|'reed'|'clay'|'seed'|'herb';
export const ITEMS:readonly{id:Item;name:string;many:string;colour:string;from:string}[]=[
 {id:'stone',name:'Loose stone',many:'loose stones',colour:'#a59c88',from:'Loose on the surface, near old water lines.'},{id:'wood',name:'Fallen wood',many:'fallen branches',colour:'#8a6744',from:'Under trees. Only what has already come down.'},
 {id:'reed',name:'Reed',many:'reeds',colour:'#9aa95a',from:'By water. Cut one stem in three and it returns.'},{id:'clay',name:'Clay',many:'lumps of clay',colour:'#b9714c',from:'In cut banks and wet hollows.'},
 {id:'seed',name:'Native seed',many:'native seeds',colour:'#e8d9a0',from:'From dry grass heads. Leave most for the birds.'},{id:'herb',name:'Herb',many:'herb sprigs',colour:'#7fae72',from:'Open, sunny ground. Pinch the tips.'}];
export const item=(id:Item)=>ITEMS.find(i=>i.id===id)!;
export const TAKES:readonly{id:string;item:Item;x:number;z:number}[]=([
 ['stone',-14,-30],['stone',62,-20],['stone',-40,-40],['reed',84,-34],['reed',92,-20],['reed',70,-44],['wood',-22,-52],['wood',52,-78],['wood',-60,51.5],['clay',40,-86],['clay',-90,-20],['seed',2,-62],['seed',41,-33],['seed',-44,46],['herb',10,-28],['herb',64,-6],['herb',-20,-24],
 ['stone',-136.5,-132],['herb',-160,-180],['seed',-120,-140],['clay',-240,-270],['wood',-970,30],['wood',-985,75],['clay',-1020,70],['stone',-975,55],['reed',-1040,60],['reed',-785,980],['reed',-805,1025],['stone',-790,1005],['clay',-775,975],['seed',-820,1010],
 ['seed',-1575,620],['herb',-1540,625],['stone',-1532,599.5],['stone',170,60],['wood',185,40],['clay',146,67.5],['herb',610,-20],['wood',625,-80],['stone',600,-75],['seed',-1190,70],['herb',-1165,60]] as [Item,number,number][]).map(([k,x,z],i)=>({id:k+'-'+(i+1),item:k,x,z}));

export type SiteId='spring'|'bank'|'creekside'|'inlet'|'reeds'|'yard'|'meadow'|'path'|'still'|'terrace'|'refuge'|'court';
export type SiteKind='spring'|'stream'|'ground'|'path';
export type Site=P&{id:SiteId;name:string;kind:SiteKind;was:string;done:string};
export const SITES:readonly Site[]=[
 {id:'spring',name:'The quiet spring',kind:'spring',x:-6,z:-38,was:'A ring of stones, silted up. It used to sing, people say.',done:'Clear water, and under it, very low, a note.'},
 {id:'bank',name:'The bank that slid',kind:'ground',x:46,z:-66,was:'Bare earth, cut by last winter’s rain.',done:'Roots have it now. The next rain will soak in.'},
 {id:'creekside',name:'The creek’s elbow',kind:'stream',x:88,z:-44,was:'Water rushes this corner and takes a little more each year.',done:'The bend is slow and green, and the water stays longer.'},
 {id:'inlet',name:'The lake inlet',kind:'stream',x:-802,z:1016,was:'Choked with silt. The lake waits on one side, the rain on the other.',done:'Rain finds the lake again.'},
 {id:'reeds',name:'The north reeds',kind:'stream',x:-790,z:985,was:'A trampled shore with nothing to hide in.',done:'Cover at the edge, and small splashes in it.'},
 {id:'yard',name:'The barn yard',kind:'ground',x:-985,z:62,was:'Packed hard by years of wheels.',done:'Soft underfoot. Clover came first, as Kofi said it would.'},
 {id:'meadow',name:'The teaching meadow',kind:'ground',x:-1577.5,z:609.5,was:'One kind of grass, cut too short.',done:'Eleven kinds of leaf within one step, if you count slowly.'},
 {id:'path',name:'The barefoot path',kind:'path',x:-145.5,z:-143,was:'Lost under brush. Someone laid it with care once.',done:'Warm stone, cool herb, warm stone.'},
 {id:'still',name:'The still pool walk',kind:'path',x:-232,z:-282,was:'Broken edging, and nowhere to stop.',done:'A walk short enough to take twice.'},
 {id:'terrace',name:'The hillside terrace',kind:'path',x:612,z:-66,was:'A dry wall that has begun to lean.',done:'Level, planted and holding.'},
 {id:'refuge',name:'The quiet refuge',kind:'ground',x:-1108,z:-198,was:'Old tyre marks, and no seedlings.',done:'Left alone, on purpose, with a good start.'},
 {id:'court',name:'The food hall court',kind:'ground',x:-1184.5,z:52,was:'Dust in summer, mud in winter.',done:'Shade to queue in, and thyme to queue on.'}];
export const site=(id:SiteId)=>SITES.find(s=>s.id===id)!;

/** Small things left at the destinations. Each holds one line of the story; none has any value outside it. */
export const KEEPS=[
 {id:'bell',name:'Shop bell',x:-7,z:-3.5,near:'Farm Stand',lore:'Rung once for bread, twice for news. Nobody remembers three.'},{id:'ribbon',name:'Measuring ribbon',x:18,z:-11,near:'Shop Row',lore:'Marked in hand-widths, by a hand smaller than yours.'},
 {id:'thimble',name:'Clay thimble',x:-79,z:-37,near:'Shop Row',lore:'Pressed from the creek bank by someone in a hurry to sew.'},{id:'cup',name:'Two-handled cup',x:79.5,z:45.5,near:'Shop Row',lore:'Two handles, so it can only be passed, never kept.'},
 {id:'spoon',name:'Long spoon',x:-27,z:-81.5,near:'Shop Row',lore:'Too long to feed yourself with. That was the idea.'},{id:'feather',name:'Owl feather',x:-27.5,z:163,near:'Gathering Hall',lore:'Its edge is combed soft, so the owl can fly without a sound.'},
 {id:'shell',name:'Fossil shell',x:2,z:-282.5,near:'Arrival House',lore:'A sea was here once. The hill still has it in its pockets.'},{id:'leafpress',name:'Leaf press',x:-122,z:-204,near:'Healing Center',lore:'Every leaf is labelled with who found it, not what it is.'},
 {id:'plate',name:'Mended plate',x:-264,z:-329,near:'Orchard Table',lore:'The mend is the brightest part, and nobody hid it.'},{id:'pebble',name:'Warm pebble',x:-245,z:-285.5,near:'Still Water Pavilion',lore:'Carried so long that it learned the shape of a palm.'},
 {id:'mat',name:'Woven mat',x:13,z:-127.5,near:'Meadow Yoga Pavilion',lore:'One row is woven backwards. The weaver left it, to stay humble.'},{id:'bookmark',name:'Grass bookmark',x:164,z:44,near:'Library Rotunda',lore:'Left at a page that says: ask again next year.'},
 {id:'compass',name:'Wooden compass',x:504.5,z:228.5,near:'Octave Hearth House',lore:'Eight points, and each one says “home”.'},{id:'key',name:'Key with no lock',x:647,z:-45.5,near:'Stone Tower',lore:'Hung by the door so guests would laugh, then come in.'},
 {id:'tile',name:'Thumbprint tile',x:635,z:29,near:'Earth-Sheltered House',lore:'Every tile on that roof had a thumb pressed in it. This one is a child’s.'},{id:'chisel',name:'Short chisel',x:-1022,z:21.5,near:'Makers’ Barn',lore:'Sharpened so many times that half of it has gone into other people’s chairs.'},
 {id:'ladle',name:'Copper ladle',x:-1187.5,z:33.5,near:'Food Hall',lore:'It holds exactly one bowl. Second helpings were never counted.'},{id:'lens',name:'Cracked lens',x:-1464.5,z:-428.5,near:'Pond Bird Hide',lore:'Through the crack you see two herons. Both of them ignore you.'},
 {id:'slate',name:'Pocket slate',x:-1542.5,z:598.5,near:'Learning Commons',lore:'Half a sum, and underneath: “ask Kofi, he counts in planks”.'},{id:'knot',name:'Friendship knot',x:-1647.5,z:735.5,near:'Lemuria Headquarters',lore:'Needs two people to tie, and two to undo.'},
 {id:'acorn',name:'Painted acorn',x:-1099.5,z:-18.5,near:'Field Station',lore:'Painted so it would be found, and planted, by someone else.'},{id:'jar',name:'Soil jar',x:-1156.5,z:-124.5,near:'Soil Lab',lore:'Shaken once and left to settle: sand, then silt, then patience.'},
 {id:'reel',name:'Song reel',x:-753,z:54,near:'Sound Stage',lore:'Twelve minutes of rain, and one person trying not to laugh.'},{id:'float',name:'Cork float',x:-989.5,z:1179.5,near:'Boathouse',lore:'It has been pulled under a hundred times and has no complaints.'}] as const;
export type KeepId=typeof KEEPS[number]['id'];
export const isKeep=(v:unknown):v is KeepId=>KEEPS.some(k=>k.id===v);

/** The level ground east of the Library Rotunda where the player's own pavilion stands. */
export const PAD={x:202.5,z:47,r:4.6};
export const COMMONS={x:28,z:16};

/** The destination guide. `stands` is what the place is in this game and nothing more. */
export type LineId='story'|'village'|'garden'|'water'|'makers'|'learning'|'wellness'|'homes'|'far'|'commons'|'together'|'arrival'|'temple';
export const DESTINATIONS:readonly{line:LineId;name:string;about:string;todo:string;who:PersonId;at:P;to:P;sites:readonly SiteId[];keeps:readonly KeepId[]}[]=[
 {line:'village',name:'Lemuria Village',about:'The arrival village: shops with studios above, a farm stand and a square that everybody crosses.',todo:'Meet Oriel and Wren, explore the shops, raise community projects.',who:'wren',at:{x:14,z:-21},to:{x:0,z:0},sites:['spring','creekside'],keeps:['bell','ribbon','thimble','cup','spoon']},
 {line:'garden',name:'The garden',about:'Eight beds, a compost heap and a bench where tomorrow comes sooner.',todo:'Plant, water, mulch and harvest; mend the bank below.',who:'idris',at:{x:15,z:-33.5},to:{x:26,z:-46},sites:['bank'],keeps:[]},
 {line:'water',name:'The Lake',about:'Three acres of open water, with a boathouse on the far side.',todo:'Wade, swim, watch for fish and mend the shore with Tamsin.',who:'tamsin',at:{x:-800.5,z:1034},to:{x:-770,z:1040},sites:['inlet','reeds'],keeps:['float']},
 {line:'makers',name:'The Makers’ Barn',about:'Benches, a frame half raised and the smell of cut wood.',todo:'Learn frames and earth walls, then make lanterns, baskets and bird boxes.',who:'kofi',at:{x:-1027,z:36},to:{x:-1002,z:33},sites:['yard'],keeps:['chisel']},
 {line:'learning',name:'The Learning Commons and studios',about:'Where Maren teaches, with the soil lab, the field station and the sound stage nearby.',todo:'Forest lessons, seed care, sound and pattern studios.',who:'maren',at:{x:-1551,z:604},to:{x:-1555,z:584},sites:['meadow'],keeps:['slate','knot','acorn','jar','reel']},
 {line:'wellness',name:'The resort and quiet halls',about:'Movement Hall, Thermal Bath House and a meadow pavilion open to the sky.',todo:'Slow breathing, a warm-cool-rest circuit and two quiet walks. Rest, not treatment.',who:'sol',at:{x:-130,z:-143},to:{x:-132,z:-165},sites:['path','still'],keeps:['shell','leafpress','plate','pebble','mat']},
 {line:'homes',name:'Founders homes and the Rotunda',about:'Ten concept homes on a hillside, a round library and a house with eight sides.',todo:'Walk the rooms, study light, then design a pavilion and see it stand.',who:'anouk',at:{x:155,z:49},to:{x:155,z:30},sites:['terrace'],keeps:['bookmark','compass','key','tile']},
 {line:'far',name:'The far land',about:'The conservation area, the bird hide and everything the paths have not reached.',todo:'Walk far, disturb little, notice a lot.',who:'oriel',at:{x:-1115,z:-205},to:{x:-1120,z:-210},sites:['refuge'],keeps:['lens']},
 {line:'commons',name:'The commons and food hall',about:'Where neighbours turn up with tools, bread and opinions.',todo:'Call a mending day, set the long table, share what grew.',who:'wren',at:{x:20,z:9},to:COMMONS,sites:['court'],keeps:['ladle','feather']},
 {line:'arrival',name:'The Arrival Gate',about:'Where a visit begins: the end of the road, a gateway without a door and somebody with a flask of tea.',todo:'Meet Ilan and walk in. The first chapter, Arrival in Lemuria, starts here.',who:'ilan',at:{x:252,z:-208.7},to:{x:229,z:-211},sites:[],keeps:[]},
 {line:'temple',name:'Temple of Resonance',about:'A round temple of listening with seven chambers and three courts on the hill around it. A concept on a candidate site.',todo:'Play the gongs and bowls, sit in the circle, and learn all seven rooms.',who:'nerin',at:{x:547.5,z:717},to:{x:547.5,z:742.5},sites:[],keeps:[]},
];
