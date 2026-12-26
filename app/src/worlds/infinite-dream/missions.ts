// THE SEVEN KEYS OF THE INFINITE DREAM: every mission as data. The rules that play them are in play.ts.
import type {RealmId} from './realms/types';
export type Kind = 'touch' | 'lamps' | 'pairs' | 'plants' | 'visit' | 'song' | 'befriend' | 'gates' | 'rest' | 'rings' | 'build' | 'carry' | 'pages' | 'mirrors' | 'keys';
export interface Mission { id: string; realm: RealmId; title: string; brief: string; kind: Kind; spots: string; count?: number; coop?: boolean; tune?: number[]; done: string; key?: string; stage?: number }
export const VIRTUES: Record<string, {key: string; color: string}> = {
  mushroom: {key: 'Creativity', color: '#ffb060'}, unicorn: {key: 'Courage', color: '#ff8fb8'}, fractal: {key: 'Imagination', color: '#c79aff'}, jungle: {key: 'Compassion', color: '#7affb8'},
  crystal: {key: 'Harmony', color: '#8fd0ff'}, fairytale: {key: 'Knowledge', color: '#ffe07a'}, temple: {key: 'Unity', color: '#ffffff'},
};
export const MISSIONS: Mission[] = [
  {id: 'H1', realm: 'hub', title: 'Waking inside the dream', brief: 'Walk to the Dream Tree and lay a hand on its bark.', kind: 'touch', spots: 'tree', done: 'The tree knows you. The mushroom gate is open.'},
  {id: 'H2', realm: 'hub', title: 'A garden of your own', brief: 'Raise five pieces of dream architecture on the island. Yours to do whenever you like.', kind: 'build', spots: 'build', count: 5, done: 'The island keeps what you made.'},
  {id: 'M1', realm: 'mushroom', title: 'The sleeping lights', brief: 'Wake four lantern caps along the path.', kind: 'lamps', spots: 'lamps', done: 'The path can see itself again.'},
  {id: 'M2', realm: 'mushroom', title: 'Notes from a glowing floor', brief: 'Find and record five plants of the forest.', kind: 'plants', spots: 'plants', done: 'Five pages of your field book are full.'},
  {id: 'M3', realm: 'mushroom', title: 'The village under the caps', brief: 'Cross the river and find the houses hidden behind the roots.', kind: 'visit', spots: 'village', done: 'The village leaves its lamps lit for you.'},
  {id: 'M4', realm: 'mushroom', title: 'A song for two', brief: 'In the clearing, play the tune of the stones. You play a note, your partner answers.', kind: 'song', spots: 'stones', coop: true, tune: [0, 2, 1, 3, 4, 2], done: 'The forest wakes, and gives you its key.', key: 'Creativity'},
  {id: 'U1', realm: 'unicorn', title: 'A quiet approach', brief: 'Come near a unicorn slowly. Walk, do not run, then hold out your hand.', kind: 'befriend', spots: 'herd', done: 'She lowers her head. You may ride.'},
  {id: 'U2', realm: 'unicorn', title: 'Through the rainbow gates', brief: 'Ride through six gates across the valley.', kind: 'gates', spots: 'gates', done: 'The whole valley heard those hooves.'},
  {id: 'U3', realm: 'unicorn', title: 'The circle remembers', brief: 'Light two pairs of stones. Each pair needs two hands at once.', kind: 'pairs', spots: 'pairs', coop: true, done: 'The old stones are warm.'},
  {id: 'U4', realm: 'unicorn', title: 'Brave enough to be still', brief: 'Sit in the stone circle for four slow breaths.', kind: 'rest', spots: 'circle', count: 4, done: 'Stillness was the brave part. The key is yours.', key: 'Courage'},
  {id: 'F1', realm: 'fractal', title: 'Turning the rings', brief: 'Turn the three rings until every bright mark meets.', kind: 'rings', spots: 'rings', done: 'The floor becomes one drawing.'},
  {id: 'F2', realm: 'fractal', title: 'The house inside the house', brief: 'Climb to the heart of the palace.', kind: 'visit', spots: 'heart', done: 'Every room was this room.'},
  {id: 'F3', realm: 'fractal', title: 'Four small suns', brief: 'Light the four lamps of the court.', kind: 'lamps', spots: 'lamps', done: 'The rings of the palace turn more easily.'},
  {id: 'F4', realm: 'fractal', title: 'Build what was dreamed', brief: 'Raise five pieces of your own among the towers.', kind: 'build', spots: 'build', count: 5, done: 'The kingdom adds you to its pattern.', key: 'Imagination'},
  {id: 'J1', realm: 'jungle', title: 'Leaves that listen', brief: 'Find and record five plants of the jungle.', kind: 'plants', spots: 'plants', done: 'Your field book smells of rain.'},
  {id: 'J2', realm: 'jungle', title: 'The serpents of light', brief: 'Two pairs of shrines wake the serpents. Each pair needs two hands at once.', kind: 'pairs', spots: 'serpents', coop: true, done: 'Light runs the length of every scale.'},
  {id: 'J3', realm: 'jungle', title: 'Water for the wilted', brief: 'Carry living water from the spring to three wilted trees.', kind: 'carry', spots: 'wilted', done: 'Three trees open at once.'},
  {id: 'J4', realm: 'jungle', title: 'The watchers at rest', brief: 'Climb the temple between the guardians.', kind: 'visit', spots: 'summit', done: 'They were never guarding against you.', key: 'Compassion'},
  {id: 'C1', realm: 'crystal', title: 'Bending the rainbow', brief: 'Turn three crystals until the light reaches the pavilion.', kind: 'mirrors', spots: 'mirrors', done: 'White light comes apart, and nothing is lost.'},
  {id: 'C2', realm: 'crystal', title: 'The resonant cave', brief: 'Play the cave with your partner, note and answer.', kind: 'song', spots: 'stones', coop: true, tune: [0, 3, 2, 5, 4, 1, 3], done: 'The cave holds the chord by itself.'},
  {id: 'C3', realm: 'crystal', title: 'Stillness under the islands', brief: 'Sit in the pavilion for four slow breaths.', kind: 'rest', spots: 'circle', count: 4, done: 'You and the lake breathe together.', key: 'Harmony'},
  {id: 'T1', realm: 'fairytale', title: 'Lanterns of the crossing', brief: 'Light four lamps from the gate to the bridge.', kind: 'lamps', spots: 'lamps', done: 'Nobody will miss the bridge tonight.'},
  {id: 'T2', realm: 'fairytale', title: 'Seven missing pages', brief: 'Gather the seven pages the wind took.', kind: 'pages', spots: 'pages', done: 'The story is whole, apart from its ending.'},
  {id: 'T3', realm: 'fairytale', title: 'The fairy beds', brief: 'Carry water from the fountain to four dry flower beds.', kind: 'carry', spots: 'beds', done: 'The garden hums.'},
  {id: 'T4', realm: 'fairytale', title: 'The hidden library', brief: 'Bring the pages home to the library in the hill.', kind: 'visit', spots: 'library', done: 'The last page was blank. It is for you.', key: 'Knowledge'},
  {id: 'Z1', realm: 'temple', title: 'The rings of the orrery', brief: 'Align the three rings at the head of the steps.', kind: 'rings', spots: 'rings', done: 'The planets find their places.', stage: .2},
  {id: 'Z2', realm: 'temple', title: 'Six keys, six lights', brief: 'Set your six keys on their stands.', kind: 'keys', spots: 'keys', count: 6, done: 'Six lights, and a space for one more.', stage: .5},
  {id: 'Z3', realm: 'temple', title: 'The chord of unity', brief: 'Play the seven stones together, note and answer.', kind: 'song', spots: 'stones', coop: true, tune: [0, 2, 4, 6, 5, 3, 1], done: 'The seventh key was the two of you.', key: 'Unity', stage: .8},
  {id: 'Z4', realm: 'temple', title: 'The infinite dream', brief: 'Sit at the centre for five slow breaths, and let the temple open.', kind: 'rest', spots: 'circle', count: 5, done: 'The dream goes on, and you know the way.', stage: 1},
];
export const missionsOf = (r: RealmId) => MISSIONS.filter((m) => m.realm === r);
/** H2 is free play; everything else is the journey. */
export const JOURNEY = MISSIONS.filter((m) => m.id !== 'H2');
export const keysOf = (done: Set<string>) => MISSIONS.filter((m) => m.key && done.has(m.id)).map((m) => m.key!);
/** The six outer realms open once the tree has been touched; the temple needs their six keys. */
export function isOpen(r: RealmId, done: Set<string>, wander: boolean) { return wander || r === 'hub' || (r === 'temple' ? keysOf(done).length >= 6 : done.has('H1')); }
export const PLANTS: Record<string, {name: string; note: string; bloom: string; a: string; b: string}[]> = {
  mushroom: [{name: 'Moonbell', note: 'Rings when nobody is counting.', bloom: 'bell', a: '#ffb070', b: '#fff0c0'}, {name: 'Lantern cluster', note: 'Each orb keeps one evening inside.', bloom: 'orb', a: '#70e8ff', b: '#ffffff'}, {name: 'Curlwick', note: 'Unwinds toward kind voices.', bloom: 'spiral', a: '#70ffb0', b: '#f0ffc0'}, {name: 'River fern', note: 'Grows only within earshot of water.', bloom: 'fern', a: '#50e0b0', b: '#c0ffe8'}, {name: 'Nightcup', note: 'Holds light the way others hold rain.', bloom: 'cup', a: '#d088ff', b: '#ffe0ff'}],
  jungle: [{name: 'Ember lily', note: 'Warm to the hand, never hot.', bloom: 'lily', a: '#ff7f6a', b: '#ffe08a'}, {name: 'Listening fern', note: 'Turns its fronds to whoever is speaking.', bloom: 'fern', a: '#6ad060', b: '#d8ff90'}, {name: 'Serpent coil', note: 'Drawn in spirals by the first dreamers.', bloom: 'spiral', a: '#50ffc8', b: '#ffffb0'}, {name: 'Dawn chalice', note: 'Opens a moment before the sun.', bloom: 'cup', a: '#ffa050', b: '#fff0a0'}, {name: 'Violet chime', note: 'Three bells, one stem, no arguments.', bloom: 'bell', a: '#8f7aff', b: '#e8e0ff'}],
};
