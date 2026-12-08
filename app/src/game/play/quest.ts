// V17.1 quest: the first-session story of the Sanctuary play mode, as pure state. Every reward here is PRACTICE:
// simulated, saved on this device, never verified XP, tokens, land access or physical impact (AGENTS.md rule 4).
import type {Point} from '../../worlds/sanctuary/sanctuary';
import {closedRill, rillSolved, startingStones, stonesSolved, type Rill, type Stones} from './puzzles';
import {discoveries, doors, learningStations, sluices, sunStones, taskSpots, finale} from './stations';
import {villageDistricts} from '../sanctuary-campaign';
import {villageTasks} from '../../worlds/sanctuary/stewardship-progress';

export type PlayFlags = {lookedAround: boolean; ran: boolean; rested: boolean; travelled: boolean};
export type PlayState = {
  v: 1;
  /** Learning stations read or passed (lessons with questions need every answer right). */
  stations: string[];
  /** First-try correct answers per lesson, 0..3 (practice score shown in the summary). */
  scores: Record<string, number>;
  doorsOpened: string[];
  rill: Rill;
  stones: Stones;
  discoveries: string[];
  milestones: string[];
  flags: PlayFlags;
  /** Save point: the last safe place the explorer rested or saved. */
  savePoint: string;
  position: Point;
  yaw: number;
  playSeconds: number;
  completedAt: string | null;
};

/** Progress this game reads from the existing village systems (orchard stewardship and campaign districts). */
export type QuestContext = {orchard: number; orchardTotal: number; districts: readonly string[]};

export const newPlayState = (spawn: Point): PlayState => ({
  v: 1, stations: [], scores: {}, doorsOpened: [], rill: closedRill(), stones: startingStones(), discoveries: [], milestones: [],
  flags: {lookedAround: false, ran: false, rested: false, travelled: false}, savePoint: 'arrival', position: {...spawn}, yaw: 0, playSeconds: 0, completedAt: null,
});

export type Chapter = {id: string; title: string};
export const chapters: Chapter[] = [
  {id: 'arrival', title: 'Arrival'}, {id: 'water', title: 'Water'}, {id: 'soil', title: 'Soil'},
  {id: 'community', title: 'Community'}, {id: 'wisdom', title: 'Wisdom'}, {id: 'return', title: 'Return'},
];

export type Objective = {
  id: string;
  chapter: string;
  title: (s: PlayState, c: QuestContext) => string;
  hint: string;
  done: (s: PlayState, c: QuestContext) => boolean;
  /** Where the guide beacon points, if anywhere. */
  target: (s: PlayState, c: QuestContext) => (Point & {label: string}) | null;
};

const at = (p: Point, label: string) => ({x: p.x, z: p.z, label});
const station = (id: string) => learningStations.find(s => s.id === id)!;
const districtLabels: Record<string, string> = {homesteads: 'Cedar Lane', market: 'Market Square', workshops: 'Craft Quarter', orchard: 'Community Orchard'};
/** The district of each of the six existing orchard steps (VillageStewardship.villageTasks). */
export const orchardSteps = villageTasks.map(t => t.district);

export const objectives: Objective[] = [
  {id: 'look', chapter: 'arrival', title: () => 'Look around', hint: 'Drag the view, press J or L, or use the right stick.', done: s => s.flags.lookedAround, target: () => null},
  {id: 'welcome', chapter: 'arrival', title: () => 'Read the Welcome Stone', hint: 'Walk to the glowing stone beside the gateway.', done: s => s.stations.includes('welcome'), target: () => at(station('welcome'), 'Welcome Stone')},
  {id: 'cottage', chapter: 'arrival', title: () => 'Open your cottage door on Cedar Lane', hint: 'Your cottage is your save point.', done: s => s.doorsOpened.includes('door-home'), target: () => at(doors[0], 'your cottage')},
  {id: 'circle', chapter: 'arrival', title: () => 'Run to the Community Circle', hint: 'Hold Shift, the Run button or the B button to jog.', done: s => s.stations.includes('circle'), target: () => at(station('circle'), 'Community Circle')},
  {id: 'water-lesson', chapter: 'water', title: () => 'Learn how water moves at the Water Sanctuary', hint: 'Answer three short questions.', done: s => s.stations.includes('water'), target: () => at(station('water'), 'Water Sanctuary')},
  {id: 'rill', chapter: 'water', title: () => 'Wake the rill: set the three pond sluices', hint: 'The orchard and the meadow need water. The market lane floods.', done: s => rillSolved(s.rill), target: s => {
    const wrong = sluices.find(g => s.rill[g.gate] !== (g.gate !== 'market'));
    return wrong ? at(wrong, wrong.label) : null;
  }},
  {id: 'soil-lesson', chapter: 'soil', title: () => 'Learn about living soil at the Living Gardens', hint: 'Answer three short questions.', done: s => s.stations.includes('soil'), target: () => at(station('soil'), 'Living Gardens')},
  {id: 'orchard', chapter: 'soil', title: (_s, c) => 'Grow the community orchard · ' + Math.min(c.orchard, c.orchardTotal) + '/' + c.orchardTotal, hint: 'Collect a seed, compost and a watering can, then plant at the orchard.', done: (_s, c) => c.orchard >= c.orchardTotal, target: (_s, c) => {
    const d = orchardSteps[c.orchard];
    return d ? at(taskSpots[d], districtLabels[d]) : null;
  }},
  {id: 'districts', chapter: 'community', title: (_s, c) => 'Visit the four village districts · ' + c.districts.filter(d => (villageDistricts as readonly string[]).includes(d)).length + '/4', hint: 'Cedar Lane, Market Square, Craft Quarter and the Community Orchard.', done: (_s, c) => villageDistricts.every(d => c.districts.includes(d)), target: (_s, c) => {
    const d = villageDistricts.find(v => !c.districts.includes(v));
    return d ? at(taskSpots[d], districtLabels[d]) : null;
  }},
  {id: 'rest', chapter: 'community', title: () => 'Rest on a village bench', hint: 'Benches line Cedar Lane, the market square and the orchard.', done: s => s.flags.rested, target: () => ({x: -7.18, z: -12.2, label: 'the orchard bench'})},
  {id: 'wisdom-lesson', chapter: 'wisdom', title: () => 'Learn at the House of Wisdom', hint: 'Answer three short questions.', done: s => s.stations.includes('wisdom'), target: () => at(station('wisdom'), 'House of Wisdom')},
  {id: 'stones', chapter: 'wisdom', title: () => 'Align the three sun stones', hint: 'Morning sun rises in the east, noon sun stands in the south, evening sun sets in the west.', done: s => stonesSolved(s.stones), target: s => {
    const i = s.stones.findIndex((v, k) => v !== [2, 4, 6][k]);
    return i >= 0 ? at(sunStones[i], sunStones[i].label) : null;
  }},
  {id: 'finale', chapter: 'return', title: () => 'Meditate at the heart of the Sanctuary', hint: 'Walk to the temple and meditate to close the session.', done: s => s.completedAt !== null, target: () => at(finale, 'the Sanctuary')},
];

/** The first unfinished objective, or null when the story is complete. */
export function currentObjective(s: PlayState, c: QuestContext): Objective | null { return objectives.find(o => !o.done(s, c)) ?? null; }
export function objectivesDone(s: PlayState, c: QuestContext) { return objectives.filter(o => o.done(s, c)).length; }
export function chapterOf(o: Objective | null) { return chapters.find(ch => ch.id === (o?.chapter ?? 'return')) ?? chapters[chapters.length - 1]; }

/** Practice milestones. Each is a simulated badge on this device; none is verified contribution. */
export type Milestone = {id: string; title: string; earned: (s: PlayState, c: QuestContext) => boolean};
export const milestones: Milestone[] = [
  {id: 'first-steps', title: 'First Steps', earned: s => s.stations.includes('welcome')},
  {id: 'home', title: 'Home on Cedar Lane', earned: s => s.doorsOpened.includes('door-home')},
  {id: 'water-keeper', title: 'Water Keeper', earned: s => s.stations.includes('water') && rillSolved(s.rill)},
  {id: 'soil-builder', title: 'Soil Builder', earned: (s, c) => s.stations.includes('soil') && c.orchard >= c.orchardTotal},
  {id: 'neighbour', title: 'Good Neighbour', earned: (s, c) => s.flags.rested && villageDistricts.every(d => c.districts.includes(d))},
  {id: 'light-reader', title: 'Light Reader', earned: s => s.stations.includes('wisdom') && stonesSolved(s.stones)},
  {id: 'curious-mind', title: 'Curious Mind', earned: s => discoveries.every(d => s.discoveries.includes(d.id))},
  {id: 'sanctuary', title: 'Sanctuary Restored', earned: s => s.completedAt !== null},
];

/** Adds newly earned milestones; returns the state and the titles earned just now (for toasts). */
export function refreshMilestones(s: PlayState, c: QuestContext): {state: PlayState; earned: string[]} {
  const fresh = milestones.filter(m => !s.milestones.includes(m.id) && m.earned(s, c));
  if (!fresh.length) return {state: s, earned: []};
  return {state: {...s, milestones: [...s.milestones, ...fresh.map(m => m.id)]}, earned: fresh.map(m => m.title)};
}

/** The finale is only offered once every other objective is done (free roaming may reach the temple early). */
export function finaleReady(s: PlayState, c: QuestContext) { return objectives.filter(o => o.id !== 'finale').every(o => o.done(s, c)); }

export function addUnique(list: string[], id: string) { return list.includes(id) ? list : [...list, id]; }

/** Summary for the session's end screen. Practice only. */
export function sessionSummary(s: PlayState, c: QuestContext) {
  const scored = Object.values(s.scores);
  return {
    minutes: Math.max(1, Math.round(s.playSeconds / 60)),
    objectives: objectivesDone(s, c), objectivesTotal: objectives.length,
    discoveries: s.discoveries.length, discoveriesTotal: discoveries.length,
    milestones: milestones.filter(m => s.milestones.includes(m.id)).map(m => m.title),
    firstTryAnswers: scored.reduce((a, b) => a + b, 0), questions: scored.length * 3,
  };
}

export const districtLabel = (id: string) => districtLabels[id] ?? id;
export const knownStationIds = learningStations.map(s => s.id);
