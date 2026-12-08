// Living Earth (V17): knowledge cards found through play, and the hidden landmarks.
// General ecological ideas for learning, not advice for a particular site.
import {designActivities} from './activities';

export type Card = {id: string; activity: string; title: string; text: string};
export const cards: Card[] = [
  {id: 'contour', activity: 'watershed', title: 'Work along the contour', text: 'Earthworks that follow a line of equal height spread water sideways instead of sending it straight downhill.'},
  {id: 'slow-spread-sink', activity: 'watershed', title: 'Slow it, spread it, sink it', text: 'Water that is slowed and spread has time to soak in, recharging soil and groundwater instead of carrying soil away.'},
  {id: 'amphibian-refuge', activity: 'habitat', title: 'Cover beside water', text: 'Frogs and newts need damp shelter close to water: a log pile by a pond gives them both.'},
  {id: 'hedgerow', activity: 'habitat', title: 'Hedgerows are highways', text: 'A line of shrubs lets birds and small animals move between patches of habitat under cover.'},
  {id: 'guild', activity: 'food-forest', title: 'Plant guilds', text: 'Plants grouped so each helps the others — feeding soil, drawing insects, covering ground — need less outside help.'},
  {id: 'living-mulch', activity: 'food-forest', title: 'Living mulch', text: 'Low plants covering the soil keep it cooler and moister and protect it from heavy rain.'},
  {id: 'passive-cooling', activity: 'home', title: 'Shade the west', text: 'In hot climates, shading the west side blocks the strongest afternoon heat before it reaches the walls.'},
  {id: 'closed-loop', activity: 'home', title: 'Closing loops', text: 'When one system’s output is another’s input — roof water to garden, scraps to compost — less is wasted.'},
  {id: 'shade-circle', activity: 'gathering', title: 'Shade invites gathering', text: 'People stay longer and talk more where there is comfortable shade and seats facing each other.'},
  {id: 'universal-access', activity: 'gathering', title: 'Design for everyone', text: 'Level, connected routes help wheelchair users, people with prams, elders and children alike.'},
  {id: 'water-rest', activity: 'creative', title: 'Water and rest', text: 'A place to sit near water is one of the oldest patterns of a good public space.'},
  {id: 'many-hands', activity: 'creative', title: 'Diversity is resilience', text: 'A place with many kinds of element serves more people and creatures, and copes better when one part fails.'},
];
export const cardIds = cards.map(c => c.id);
export const card = (id: string) => cards.find(c => c.id === id);

export const landmarks = designActivities.map(a => ({id: a.landmark.id, label: a.landmark.label, activity: a.id, title: a.title}));
export const landmarkIds = landmarks.map(l => l.id);

/** Cards needed to finish "Discover environmental knowledge"; every landmark finishes "Hidden landmarks". */
export const CARDS_GOAL = 8;
