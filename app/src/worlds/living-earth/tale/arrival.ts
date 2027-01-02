// Arrival in Lemuria (L74-06): what the first chapter adds to the land. Places that can be found, the seven chambers of the
// Temple of Resonance, instruments, quiet seats, hidden sanctuaries and the guided visit. Pure data and rules, like the
// rest of the story. Spots are held to the real land file by tests/living-earth-arrival.test.ts.
// The temple campus is a concept (L72-06): original to this project, on candidate sites, of no living tradition.
import type {P} from './places';

/** The Arrival Gate of the masterplan (world.json, `gateway`), where the Arrival Road ends and the avenue to the plaza begins. */
export const GATE={x:229,z:-211,r:4};
/** Where a new visitor stands, looking at the gateway. */
export const ARRIVE={at:{x:252,z:-208.7},to:{x:229,z:-211}};

/** Ground positions of the campus buildings; none of them is turned. */
export const CAMPUS={temple:{x:547.5,z:742.5},earth:{x:599.5,z:794.5},water:{x:647.5,z:674.5},solar:{x:679.5,z:612.5},air:{x:377.5,z:718.5},resonance:{x:593.5,z:730.5},celestial:{x:587.5,z:634.5},silence:{x:347.5,z:706.5},lotus:{x:491.5,z:744.5},thermal:{x:413.5,z:730.5},pavilions:{x:743.5,z:518.5},botanical:{x:397.5,z:682.5}} as const;
const HOUSE:Record<keyof typeof CAMPUS,string>={temple:'s-l72-grand-temple',earth:'s-l72-earth-chamber',water:'s-l72-water-chamber',solar:'s-l72-solar-chamber',air:'s-l72-air-chamber',resonance:'s-l72-resonance-chamber',celestial:'s-l72-celestial-chamber',silence:'s-l72-silence-chamber',lotus:'s-l72-lotus-court',thermal:'s-l72-thermal-courts',pavilions:'s-l72-secluded-pavilions',botanical:'s-l72-botanical-court'};
/** The great temple is a round open hall that belongs to the land (craft/site.ts), not a house with a file of rooms: whoever
 * stands on its floor is in it. */
export const hallAt=(w:{temple?:P},at:P)=>w.temple&&Math.hypot(at.x-w.temple.x,at.z-w.temple.z)<=14.1?{id:HOUSE.temple,room:'Temple of Resonance'}:null;
const on=(c:keyof typeof CAMPUS,x:number,z:number)=>({x:CAMPUS[c].x+x,z:CAMPUS[c].z+z,house:HOUSE[c]});

// ---- Places to find ----
/** `house` counts from inside that building (and `room`, if given); a place without one counts from its spot on the land. */
export type Sight=P&{id:string;name:string;/** One thing worth knowing about how it is made. */lore:string;house?:string;room?:string;/** Metres, for a spot on the land. */r?:number;/** Kept off the map and unnamed until found. */hidden?:string;/** A step on the way, not a discovery. */way?:true};
const S=(id:string,name:string,x:number,z:number,lore:string,more:Partial<Sight>={}):Sight=>({id,name,x,z,lore,...more});
const C=(id:keyof typeof CAMPUS,name:string,front:number,lore:string,more:Partial<Sight>={}):Sight=>({id,name,x:CAMPUS[id].x,z:CAMPUS[id].z+front,house:HOUSE[id],lore,...more});
export const SIGHTS:readonly Sight[]=[
 S('gateway','The Arrival Gate',GATE.x,GATE.z,'Two stone towers and one cedar beam. There is no door in it, so it cannot be closed.',{r:4}),
 S('square','The village square',8,-6,'Paths from every shop meet here, so nobody can cross it without being greeted.',{r:11,way:true}),
 S('cafe','Café and bakery',22.9,-17.1,'The oven wall is shared with the shop next door, which never needs a heater.',{house:'b115',room:'Café and bakery'}),
 S('gallery','Makers gallery',22.9,-17.1,'Light comes in from the north, so colours look the same all day.',{house:'b115',room:'Makers gallery'}),
 S('visitors','Visitor Centre',3.1,18.4,'The deep pergola does the cooling. The hall behind it only has to stay out of the way.',{house:'b105'}),
 S('rotunda','Library Rotunda',154.5,45,'A round wall has no dark corner to put a shelf in, so every book is within reach of a window.',{house:'s-l63-ce-05'}),
 S('hall','Gathering Hall',-37.5,163.9,'The kitchen opens onto the hall. In this plan, cooking is part of the meeting.',{house:'s-l63-ce-03'}),
 S('table','Orchard Table',-273,-328.4,'The hearth is in the middle of the restaurant, where guests can see who is cooking for them.',{house:'resort-orchard-table'}),
 S('gardens','The Living Gardens',39,-221,'Low beds outside, tall ones in the middle: from any path you see the whole garden at once.',{r:24}),
 S('glasshouse','The long greenhouse',-375,-38.7,'It runs along the slope, so the warm air climbs from one end to the other by itself.',{house:'b017'}),
 S('ladder','The orchard terraces',-426,-190,'Trees, shrubs and herbs share one row. Each one shades, feeds or guards another.',{r:9,way:true}),
 S('oak','Oak Court House',583.2,-51.8,'The house was drawn around a tree. The court is the tree’s room.',{house:'b003'}),
 S('butterfly','Butterfly Ridge House',570,17,'A roof like open wings: rain runs to the middle and is kept.',{house:'b008'}),
 S('tower','Stone Tower and Wing',656.9,-41.9,'Heavy stone below, light timber beside it: one half remembers the day, the other the night.',{house:'b001'}),
 S('hearth','Octave Hearth House',497.5,229.2,'Eight equal sides around one fire. No room in it is the back of the house.',{house:'s-l63-sg-01'}),
 C('temple','Temple of Resonance',23,'Four entrances and three rings of benches. From any seat you see faces before you see walls.'),
 C('earth','Earth Chamber',16,'Two small trees grow indoors, under a ring of daylight. The floor is set low, like a hollow in a wood.'),
 C('water','Water Chamber',16,'Two still basins throw the light onto the ceiling, so the brightest thing in the room is moving.'),
 C('solar','Solar Chamber',16,'A sundial needs only a hole in the roof and somebody patient.'),
 C('air','Air Chamber',16,'It has no walls at all. The wind is let in and given sixteen chimes to speak with.'),
 C('resonance','Resonance Chamber',17.5,'Felt, timber and an uneven wall: a sound here fades slowly and never slaps back.'),
 C('celestial','Celestial Chamber',17,'Day-beds, because looking up is hard work for a neck.'),
 C('silence','Silence Chamber',16.3,'Its entrance halls are the longest of the seven: sound is left behind before you are let in.'),
 C('lotus','Lotus Court',19,'A garden drawn as one flower. The petals are beds, and the paths are the gaps between them.'),
 C('thermal','Thermal Courts',15.5,'Warm, tepid and cool are three gardens, and the walk between them is part of it.'),
 C('botanical','Botanical Court',12.5,'Dry planting on the sunny side, ferns on the other: one wall makes two climates.'),
 S('shore-1','The open bank',-795,1036,'',{r:6,way:true}),S('shore-2','The inlet',-803,1021,'',{r:6,way:true}),
 S('shore-3','The north shore',-791,991,'The edge is left soft and crooked on purpose. A straight bank would have nowhere for small things to hide.',{r:7}),
 S('stage','Majestic Studios, stage B',-745,45,'You enter through a sound lock: two doors that are never open together.',{house:'b125'}),
 // Kept off the map until somebody finds them.
 C('pavilions','Secluded Pavilions',15.5,'Five roofs, each turned a little away from the others.',{hidden:'East of the Solar Chamber, where the hill turns its back on everybody.'}),
 S('meadow','Meadow Yoga Pavilion',20,-126.8,'A floor, a roof and no opinion about what you do between them.',{house:'resort-meadow-yoga-pavilion',hidden:'South of the garden, past your own sanctuary: a floor with a view.'}),
 S('still','Still Water Pavilion',-250,-284.8,'Verandas on all four sides, so there is always one in the shade.',{house:'resort-still-water-pavilion',hidden:'In the west clearings, where the resort map shows only trees.'}),
 S('hide','Pond Bird Hide',-1460.5,-429.3,'The windows are slots at the height of a seated eye.',{house:'s-l63-lp-06',hidden:'Beyond the healing gardens, where the birds prefer that nobody says so.'}),
];
export const sight=(id:string)=>SIGHTS.find(s=>s.id===id)!;
export const CHAMBERS=['earth','water','solar','air','resonance','celestial','silence'] as const;
/** What the journal lists: everything with something to tell. */
export const DISCOVERIES=SIGHTS.filter(s=>!s.way);
export const discovered=(have:readonly string[])=>DISCOVERIES.filter(s=>have.includes(s.id)).length;
/** Sights that become true where the player stands now. */
export function noticed(have:readonly string[],at:P,house:string|null,room:string|null):Sight[]{
 return SIGHTS.filter(s=>!have.includes(s.id)&&(s.house?s.house===house&&room!==null&&(!s.room||s.room===room):house===null&&Math.hypot(s.x-at.x,s.z-at.z)<=s.r!));
}

// ---- Things to play and touch ----
export type Voice='gong'|'bowl'|'chime'|'water';
export type Note={id:string;name:string;pitch:number;colour:string};
const notes=(names:readonly string[],pitches:readonly number[],colours:readonly string[]):Note[]=>names.map((name,i)=>({id:String(i+1),name,pitch:pitches[i],colour:colours[i%colours.length]}));
export type Thing=P&{id:string;name:string;house:string;/** Metres from which it can be reached. */r:number;what:string}&({voice:Voice;notes:readonly Note[];/** A short phrase can be answered on it. */echo?:true}|{say:string});
const BOWLS=['Large bowl','Second bowl','Middle bowl','Fourth bowl','Small bowl'],BRONZE=['#a9793f','#bb8d4e','#c9a05f','#d6b372','#e2c78c'];
export const THINGS:readonly Thing[]=[
 {id:'great-gong',name:'The great gong',...on('temple',4.6,-4.6),r:2.8,voice:'gong',notes:notes(['The great gong'],[65.4],['#a9793f']),what:'Strike it softly. It takes its time.'},
 {id:'temple-bowls',name:'The temple bowls',...on('temple',3.6,-2.2),r:2.2,voice:'bowl',notes:notes(BOWLS,[130.8,164.8,196,220,261.6],BRONZE),what:'Five bronze bowls. Any order is allowed.'},
 {id:'gongs',name:'Three gongs',...on('resonance',3.4,0),r:3,voice:'gong',notes:notes(['Large gong','Left gong','Right gong'],[73.4,98,110],['#8f6a3a','#a9793f','#c9a05f']),what:'One large, two small, hung so they answer each other.'},
 {id:'bowls',name:'Singing bowls',...on('resonance',-3.1,0),r:2.4,voice:'bowl',notes:notes(BOWLS,[146.8,174.6,220,261.6,293.7],BRONZE),echo:true,what:'Play freely, or let the room play four notes and answer it.'},
 {id:'chimes',name:'Wind chimes',...on('air',0,0),r:2.6,voice:'chime',notes:notes(['First','Second','Third','Fourth','Fifth','Sixth','Seventh'],[523.3,587.3,659.3,784,880,1046.5,1174.7],['#cfd8d2','#b9cbc6','#a3beba']),what:'A ring of sixteen, seven within reach. The wind plays the others.'},
 {id:'basins',name:'The two basins',...on('water',0,0),r:3.8,voice:'water',notes:notes(['Left basin','Middle, both hands','Right basin'],[349.2,440,523.3],['#3f8f96','#56a7ac','#7cc0c2']),what:'Let a drop fall and listen until it is gone.'},
 {id:'planters',name:'The indoor trees',...on('earth',0,0),r:3.8,what:'Feel the soil',say:'Cool, a little damp, and full of small roots. Somebody waters this by hand.'},
 {id:'dial',name:'The sundial',...on('solar',2.2,0),r:2.6,what:'Read the shadow',say:'The shadow is where it should be. It has never once been in a hurry.'},
 {id:'armillary',name:'The sky rings',...on('celestial',0,0),r:2.6,what:'Look up through the rings',say:'Rings inside rings. Move your head a little and the whole sky turns.'},
 {id:'boulder',name:'The boulder',...on('silence',2,0),r:2.2,what:'Rest a hand on the stone',say:'It is warmer than you expected. You notice that you stopped walking some time ago.'},
 {id:'slate',name:'The clapperboard',x:-730,z:60,house:'b125',r:6,what:'Clap the slate for take one',say:'Clap. Everybody holds their breath for eleven seconds. “And cut,” says Cass. “That silence was perfect.”'},
];
export const thing=(id:string)=>THINGS.find(t=>t.id===id)!;
/** Heard once the four notes of the room were given back. */
export const ECHO='echo';
export const RANG=[...THINGS.map(t=>t.id),ECHO] as const;
/** Four notes to answer. The seed keeps one phrase the same while it is being learned. */
export function phrase(n:number,seed:number):number[]{const out:number[]=[];let v=Math.abs(Math.floor(seed))%9973+7;while(out.length<4){v=(v*137+61)%9973;const i=v%n;if(i!==out[out.length-1])out.push(i)}return out}

// ---- Places to sit ----
export type Seat=P&{id:string;name:string;house:string|null;r:number};
export const SEATS:readonly Seat[]=[
 {id:'temple',name:'the Temple of Resonance',...on('temple',0,7),r:2.6},{id:'earth',name:'the Earth Chamber',...on('earth',0,-4.3),r:1.7},{id:'water',name:'the Water Chamber',...on('water',0,-5),r:1.4},{id:'solar',name:'the Solar Chamber',...on('solar',0,-4.3),r:1.7},
 {id:'resonance',name:'the Resonance Chamber',...on('resonance',0,-5),r:1.9},{id:'celestial',name:'the Celestial Chamber',...on('celestial',0,4.4),r:1.8},{id:'silence',name:'the Silence Chamber',...on('silence',-2,0),r:2.2},
 {id:'lotus',name:'the Lotus Court',...on('lotus',0,12.5),r:3},{id:'pavilions',name:'the Secluded Pavilions',...on('pavilions',0,0),r:2.4},
 {id:'meadow',name:'the meadow pavilion',x:20,z:-141,house:'resort-meadow-yoga-pavilion',r:4},{id:'lake',name:'the lake shore',x:-795.5,z:1040,house:null,r:3},
];
export const seat=(id:string)=>SEATS.find(s=>s.id===id)!;
/** Six slow breaths, about a minute. */
export const SIT_BREATHS=6;

// ---- What finding things opens ----
/** Colours for the player's pavilion that open with discoveries. */
export const OPENS=[{at:5,trim:'bronze',text:'Temple bronze is now on the drawing board.'},{at:12,trim:'lake',text:'Lake green is now on the drawing board.'},{at:20,trim:'dusk',text:'Evening violet is now on the drawing board.'}] as const;

// ---- The guided visit ----
export type Stop={id:string;name:string;at:P;to:P;say:string};
export const TOUR:readonly Stop[]=[
 {id:'gate',name:'The Arrival Gate',at:ARRIVE.at,to:ARRIVE.to,say:'This is where a visit would begin: where the road ends, at a gateway with no door. Everything you see beyond it is a proposal, drawn on the recorded shape of the ground.'},
 {id:'village',name:'Lemuria Village',at:{x:14,z:-21},to:{x:0,z:0},say:'Shops below, studios above, and one square that every path crosses. You can walk into all of these buildings: the café and the makers’ gallery are just ahead.'},
 {id:'commons',name:'The commons',at:{x:20,z:9},to:{x:28,z:16},say:'Neighbours raise this frame together, one part at a time. In the garden behind you, eight beds are waiting for whoever turns up with a seed.'},
 {id:'rotunda',name:'Library Rotunda',at:{x:155,z:49},to:{x:155,z:30},say:'A round library. On the level ground beside it you can design a small pavilion and see it stand.'},
 {id:'gardens',name:'The Living Gardens',at:{x:39,z:-172},to:{x:39,z:-221},say:'One of seven concept worlds that stand in clearings on this land. This one is a botanical garden, and you may walk through all of it.'},
 {id:'farm',name:'The regenerative farm',at:{x:-438,z:-252},to:{x:-426,z:-208},say:'Orchard, field, food forest, herbs and a plot for native plants. Clear, plant, water and mulch: the soil remembers what you did.'},
 {id:'estates',name:'Founders Estates',at:{x:612,z:-52},to:{x:580,z:-40},say:'Ten concept homes on a hillside, each solving the same slope in a different way. The Octave Hearth House, with its eight sides, is a little further south.'},
 {id:'temple',name:'Temple of Resonance',at:{x:547.5,z:717},to:{x:547.5,z:742.5},say:'The largest room on the land, with seven chambers around it. Its place is still a candidate site. Inside there is a gong, and you are allowed to use it.'},
 {id:'chambers',name:'The Resonance Chamber',at:{x:593.5,z:750},to:{x:593.5,z:730.5},say:'Earth, water, sun, air, sound, sky and silence: one chamber for each. This one is for listening. The singing bowls are on your left as you go in.'},
 {id:'lake',name:'The Lake',at:{x:-795,z:1036},to:{x:-770,z:1040},say:'Three acres of recorded water. The path along the shore is short enough to take twice, and Tamsin knows every splash.'},
 {id:'studios',name:'Majestic Studios',at:{x:-748,z:38},to:{x:-730,z:60},say:'Film and sound stages, set low behind the trees. Somebody inside is always asking for quiet.'},
 {id:'home',name:'Your sanctuary',at:{x:0,z:-68},to:{x:0,z:-85},say:'And this circle is yours. Paths, planting, water and shelter: place them as you like, and they will be here when you come back.'},
];
/** Destinations that only appear on the map once somebody has been there. */
export const SECRET:readonly string[]=['temple'];
