/** Things people do in the worlds. file: a move in assets/moves/acts; kit: one of the kit's own moves (movement/library.mjs). tool: what they hold (Activities.tsx). */
import {MARTIAL} from './acts-martial';
import {GYM_ACTS,type Gear} from './acts-gym';
import {BREATHS} from '../movement/breath.mjs';
export type Act={id:string;name:string;group:string;file?:string;kit?:string;tool?:string;breath?:string;/** Played on a prop by the climbing states (climb-demo.tsx). */climb?:boolean;gear?:Gear};
const a=(group:string,rows:[string,string,string?,boolean?][]):Act[]=>rows.map(([id,name,tool,kit])=>({id,name,group,tool:tool||undefined,...(kit?{kit:id}:{file:'act-'+id})}));
export const ACTS:readonly Act[]=[
 ...BREATHS.map(b=>({id:'breath-'+b.id,name:b.name,group:'Breathwork',breath:b.id})),
 ...a('Garden and land',[['dig','Dig a hole','shovel'],['dig-slow','Dig deeper','shovel'],['rake','Rake leaves','rake'],['plant-flower','Plant a flower','seedling'],['plant-tree','Plant a tree','shovel'],['plant-row','Scatter seeds'],['farm-plantseed','Sow seeds','',true],['farm-watering','Water the plants','can',true],['farm-harvest','Harvest','',true],['chop-wood','Chop wood','axe'],['chop-tree','Fell a tree','axe',true],['mining','Break stone','pick',true]]),
 ...a('Build and make',[['hammer','Hammer a nail','hammer'],['saw','Saw wood','saw'],['screw','Turn a screw','driver'],['build','Build at a bench','hammer'],['paint','Paint a wall','brush'],['fixing-kneeling','Work on the ground','',true],['lift-box','Lift a box'],['carry-box','Carry a box','box'],['push','Push something heavy','',true]]),
 ...a('Pick up and give',[['pick-up','Pick up'],['pick-low','Crouch and pick up'],['pick-graceful','Pick up gracefully'],['catch','Catch and throw'],['throw-ball','Throw','',true]]),
 ...a('Animals',[['pet-animal','Stroke an animal'],['feed-hand','Scatter feed'],['kneel','Kneel beside an animal','',true]]),
 ...a('Water',[['fish','Cast and fish','rod'],['fish-wait','Reel in','rod'],['fishing-cast','Cast the line','rod',true],['row','Row a boat','oar'],['swim','Swim','',true]]),
 ...a('Home',[['broom','Sweep the room','broom'],['mop','Mop the floor','mop'],['wash-window','Wash a window','cloth'],['cook','Cut vegetables','knife'],['eat','Eat from a bowl','bowl'],['drink','Drink','cup']]),
 ...a('Magic and crystals',[['magic_idle','Hold the energy','glow'],['casting_spell','Weave a spell','glow'],['magic_spell_casting','Cast a spell','glow'],['magic_heal','Heal','glow'],['summon_spell','Summon','glow'],['magic_1h_upward','Raise a crystal','glow'],['magic_1h_forward','Send light','glow'],['magic_1h_sweep','Sweep of light','glow'],['magic_2h_blast','Burst of light','glow'],['magic_2h_beam','Beam of light','glow'],['fireball','Throw fire','glow']]),
 ...[['climb-tree','Climb a tree'],['climb-pole','Up a pole and slide down'],['climb-rope','Climb a rope'],['swing-rope','Swing on a rope'],['climb-rock','Climb rock'],['wall-run','Run along a wall'],['dive','Dive'],['dive-run','Running dive']].map(([id,name])=>({id,name,group:'Climb, swing and dive',climb:true})),
 ...a('Climb, swing and dive',[['swim-breast','Breaststroke'],['swim-crawl','Front crawl']]),
 ...a('Practice and breath',[['tai-chi','Tai chi'],['yoga-sun','Downward dog and lunges'],['yoga-balance','Tree and balance'],['yoga-triangle','Triangle and reach'],['stand1','Stand on one leg'],['meditate','Meditate','',true],['pray','Pray','',true],['stretch','Warm up and stretch']]),
 ...a('Exercise',[['jumping-jacks','Jumping jacks','',true],['pushup','Push-ups','',true],['burpee','Burpees','',true],['flexing_muscles','Show strength'],['front_flip','Front flip'],['cartwheel','Cartwheel'],['hopscotch','Hopscotch'],['swing','Push a swing']]),
 ...a('Dance',[['salsa_dance','Salsa'],['samba_dance','Samba'],['rumba_dance','Rumba'],['swing_dance','Swing'],['belly_dance','Belly dance'],['belly_dance_groove','Belly dance, slow'],['whirl','Whirl'],['ballet','Ballet'],['jazz_dance','Jazz'],['house_dance','House'],['hip_hop_side_step','Hip hop'],['hip_hop_slide','Hip hop slide'],['running_man','Running man'],['twist_dance','Twist'],['macarena_dance','Macarena'],['breakdance_footwork','Break dance'],['northern_soul_spin','Soul spin'],['silly_dance','Silly dance']]),
 ...a('Music and gatherings',[['drumming','Drum','',true],['guitar-playing','Play guitar','',true],['singing','Sing','',true],['clapping','Clap'],['cheering','Cheer'],['laughing','Laugh'],['excited','Be excited'],['thankful','Give thanks'],['formal_bow','Bow'],['two_hand_wave','Wave with both hands'],['blow_a_kiss','Blow a kiss'],['bored_idle','Wait around'],['happy_idle','Stand happily']]),
 ...GYM_ACTS,
 ...MARTIAL,
];
