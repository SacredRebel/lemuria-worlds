// The places of the capital for the map page of the menu: the names and words are the city's own (assets/source/lyra/city.py),
// each spot is a floor that citygrid.py proved can be reached on foot.
import type {XYZ} from './plan';
export type CityPlace={id:string;name:string;line:string;text:string;icon:string;at:XYZ};
const p=(x:number,y:number,z:number):XYZ=>({x,y,z});
export const CITY:readonly CityPlace[]=[
 {id:'gates',name:'The Court of Seven Gates',line:'The gate of Lemuria, and the mirror of water',text:'The Grand Portal of Lemuria, and six ways to the sister worlds. The mirror of water stands by the steps.',icon:'worlds',at:p(0,.35,222)},
 {id:'market',name:'The Celestial Market',line:'Tavi, and everyone Tavi knows',text:'Two streets of awnings round a well, under strings of lamps.',icon:'people',at:p(-58,.12,112)},
 {id:'gardens',name:'The botanical gardens',line:'Yselle, and four pools',text:'Four beds and a cross of water round a pavilion of light.',icon:'leaf',at:p(62,.5,122)},
 {id:'bridge',name:'The River of Light',line:'The bridge on the avenue',text:'The river carries light down from the mountains. The city drinks it.',icon:'water',at:p(0,1.8,36)},
 {id:'dial',name:'The Plaza of the Dial',line:'Seven paths in gold',text:'The seven worlds and their paths, laid round one tall crystal.',icon:'compass',at:p(0,.12,-28)},
 {id:'pyramid',name:'The Grand Pyramid',line:'Three chambers and the star gate',text:'Sun to the east, moon to the west, stars to the north. The star gate stands at the end of the Star Chamber.',icon:'sacred',at:p(0,.15,-92)},
 {id:'palace',name:'The Golden Palace',line:'The council of seven seats',text:'A forecourt, the council chamber with seven thrones in a ring, and the royal rooms beside it.',icon:'home',at:p(108,.45,-150)},
 {id:'library',name:'The Great Library of the Stars',line:'Nemira, and the Hall of Records',text:'Behind it lie the Hall of Records and the stair down to the city below.',icon:'book',at:p(-105,.45,-150)},
 {id:'resonance',name:'The Temple of Resonance',line:'A room built from a phrase of music',text:'Its height and its tiers were taken from a phrase of music, and it rings.',icon:'sound',at:p(-137,.45,-52)},
 {id:'knowledge',name:'The Temple of Celestial Knowledge',line:'A walking floor of the sky',text:'Three naves, a floor of the sky to walk on, and an armillary at its heart.',icon:'study',at:p(134,.45,-48)},
 {id:'sun',name:'The Temple of the Central Sun',line:'Twelve columns under an open eye',text:'A round hall under an open eye; twelve columns, one for each note of the scale.',icon:'sun',at:p(-64,.45,-38)},
 {id:'moon',name:'The Temple of the Moon',line:'Silver, blue and quiet',text:'Round a still pool, open to the sky.',icon:'water',at:p(66,.45,-30)},
 {id:'observatory',name:'The Observatory of Vega',line:'Ilumei, on the eastern hill',text:'A split golden dome, a long tube, and a ring of sighting stones.',icon:'eye',at:p(192,9.45,-196)},
 {id:'academies',name:'The Academies',line:'Two courts of study',text:'Two courts round a shaded pool, one for makers, one for measurers.',icon:'lesson',at:p(-184,.45,-27)},
 {id:'workshops',name:'The Crystal Workshops',line:'Open forges of light',text:'Under a saw-tooth roof of violet glass.',icon:'gem',at:p(-172,.45,100)},
 {id:'docks',name:'The docks',line:'Two sky-barques at rest',text:'The landing places of the ships, by the river’s eastern end.',icon:'wing',at:p(188,.2,96)},
 {id:'below',name:'The city below',line:'Vharun, and a lake of light',text:'A cavern of terraced houses round a lake of light, under the Hall of Records.',icon:'down',at:p(-150,-14.98,-216)},
 {id:'sanctuary',name:'The hidden sanctuary',line:'Three rooms in the rock, up the northern stair',text:'In the cliffs behind the pyramid is a hidden house of three rooms. The council forgot it. You may have it.',icon:'stay',at:p(0,16.3,-304)},
];
/** "120 m, north-east": where something lies from here. North is up on the map. */
export const wayTo=(from:{x:number;z:number},to:{x:number;z:number})=>{const x=to.x-from.x,z=to.z-from.z,d=Math.hypot(x,z);if(d<9)return'Here';const i=(Math.round(Math.atan2(x,-z)/(Math.PI/4))+8)%8;return Math.round(d/(d>60?10:5))*(d>60?10:5)+' m, '+['north','north-east','east','south-east','south','south-west','west','north-west'][i]};
