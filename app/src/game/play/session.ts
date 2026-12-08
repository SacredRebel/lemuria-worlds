// What each interaction does to the play state. Pure, so the 3D game, the logic harness and the tests agree.
import {describeRill, directionNames, rillSolved, stoneAligned, stonesSolved, toggleGate, turnStone} from './puzzles';
import {addUnique, currentObjective, finaleReady, type PlayState, type QuestContext} from './quest';
import {discoveries, doors, sluices, sunStones, type Interactable} from './stations';

export type Panel =
  | {type: 'lesson'; id: string}
  | {type: 'discovery'; id: string}
  | {type: 'door'; id: string}
  | {type: 'portal'; id: string}
  | {type: 'summary'};

export type Outcome = {
  state: PlayState;
  panel?: Panel;
  message?: string;
  /** Write a save now (save points and solved puzzles). */
  save?: boolean;
  /** Side effects the game performs with existing systems. */
  action?: {type: 'orchard-step'} | {type: 'sit'; pose: 'Sit' | 'Meditation'};
};

export function interact(s: PlayState, it: Interactable, c: QuestContext): Outcome {
  switch (it.kind) {
    case 'station':
      return {state: s, panel: {type: 'lesson', id: it.id}};
    case 'door': {
      const door = doors.find(d => d.id === it.id);
      const state = {...s, doorsOpened: addUnique(s.doorsOpened, it.id), savePoint: door?.home ? it.id : s.savePoint};
      return {state, panel: {type: 'door', id: it.id}, save: Boolean(door?.home), message: door?.home ? 'Save point: your cottage. Progress saved.' : undefined};
    }
    case 'sluice': {
      const gate = sluices.find(g => g.id === it.id)?.gate;
      if (!gate) return {state: s};
      const rill = toggleGate(s.rill, gate);
      const state = {...s, rill};
      return {state, message: (rill[gate] ? 'Opened the ' : 'Closed the ') + it.label.toLowerCase() + '. ' + describeRill(rill), save: rillSolved(rill)};
    }
    case 'stone': {
      const i = sunStones.findIndex(st => st.id === it.id);
      if (i < 0) return {state: s};
      const stones = turnStone(s.stones, i);
      const state = {...s, stones};
      const solved = stonesSolved(stones);
      return {state, save: solved, message: solved ? 'All three stones catch the sun. The House of Wisdom glows.' : it.label + ' now faces ' + directionNames[stones[i]] + (stoneAligned(stones, i) ? '. It is aligned.' : '.')};
    }
    case 'discovery': {
      const d = discoveries.find(x => x.id === it.id);
      if (!d) return {state: s};
      const first = !s.discoveries.includes(d.id);
      const state = first ? {...s, discoveries: [...s.discoveries, d.id]} : s;
      return {state, panel: {type: 'discovery', id: d.id}, message: first ? 'Discovery ' + state.discoveries.length + '/' + discoveries.length + ': ' + d.label : undefined};
    }
    case 'seat': {
      const pose = it.verb === 'Sit at' ? 'Sit' as const : 'Meditation' as const;
      return {state: {...s, flags: {...s.flags, rested: true}}, action: {type: 'sit', pose}, message: pose === 'Sit' ? 'You rest for a moment.' : 'You breathe slowly and listen.'};
    }
    case 'portal':
      return {state: s, panel: {type: 'portal', id: it.id}};
    case 'task':
      return {state: s, action: {type: 'orchard-step'}};
    case 'finale': {
      if (s.completedAt) return {state: s, panel: {type: 'summary'}, action: {type: 'sit', pose: 'Meditation'}};
      if (!finaleReady(s, c)) {
        const next = currentObjective(s, c);
        return {state: s, message: 'The Sanctuary is quiet. First: ' + (next ? next.title(s, c).toLowerCase() : 'finish the journey') + '.'};
      }
      return {state: {...s, completedAt: new Date().toISOString()}, panel: {type: 'summary'}, save: true, action: {type: 'sit', pose: 'Meditation'}, message: 'Session complete. Practice progress saved.'};
    }
  }
}

/** A lesson finished: read-only lessons count when closed; quizzes count when every answer has been found. */
export function completeLesson(s: PlayState, id: string, firstTry: number | null): PlayState {
  const scores = firstTry === null || id in s.scores ? s.scores : {...s.scores, [id]: Math.max(0, Math.min(3, firstTry))};
  return {...s, stations: addUnique(s.stations, id), scores, savePoint: ['welcome', 'circle', 'water', 'soil', 'wisdom'].includes(id) ? id : s.savePoint};
}
