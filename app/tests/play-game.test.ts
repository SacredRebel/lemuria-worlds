import {describe, expect, it} from 'vitest';
import {readFileSync} from 'node:fs';
import {canWalk, type SanctuaryManifest} from '../src/worlds/sanctuary/sanctuary';
import {planPath} from '../src/worlds/sanctuary/sanctuary-locomotion';
import {allInteractables, discoveries, doors, finale, learningStations, nearestInteractable, sluices, sunStones, taskSpots, type Interactable} from '../src/game/play/stations';
import {closedRill, rillSolved, startingStones, stonesSolved, toggleGate, turnStone, stoneTargets, describeRill} from '../src/game/play/puzzles';
import {currentObjective, finaleReady, milestones, newPlayState, objectives, orchardSteps, refreshMilestones, sessionSummary, type PlayState, type QuestContext} from '../src/game/play/quest';
import {completeLesson, interact} from '../src/game/play/session';
import {decodeSave, loadPlay, playSaveKey, previousSaveKey, savePoints, writePlay} from '../src/game/play/save';
import {decodeSettings, defaultSettings, resolveQuality, showTouchControls} from '../src/game/play/settings';
import {cameraRelative, deadzone, edges, keysToMove, readPad} from '../src/game/play/input';
import {PlayController, orbitCamera} from '../src/game/play/controller';
import {lessons} from '../src/game/play/lessons';
import {villageDistricts} from '../src/game/sanctuary-campaign';

const m = JSON.parse(readFileSync('../assets/export/worlds/lemurian-sanctuary/manifest.json', 'utf8')) as SanctuaryManifest;
const walkable = (p: {x: number; z: number}) => canWalk(m, p);
const store = (init: Record<string, string> = {}) => {
  const map = new Map(Object.entries(init));
  return {getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => { map.set(k, v); }, map};
};

describe('V17.1 stations are placed on walkable, reachable ground', () => {
  const every = allInteractables(m);
  it('puts every standing spot on walkable ground reachable on foot from the arrival', () => {
    for (const it of every) {
      expect(walkable(it), it.id + ' standing spot is inside a collider').toBe(true);
      const path = planPath(m, m.spawn, it);
      const end = path[path.length - 1] ?? m.spawn;
      expect(Math.hypot(end.x - it.x, end.z - it.z), it.id + ' is not reachable').toBeLessThan(it.radius);
    }
  });
  it('keeps ids unique and every save point walkable', () => {
    expect(new Set(every.map(i => i.id)).size).toBe(every.length);
    for (const [id, p] of Object.entries(savePoints(m.spawn))) expect(walkable(p), id).toBe(true);
  });
  it('places stewardship markers inside each district (2 m, the campaign discovery radius)', () => {
    for (const d of m.districts!) expect(Math.hypot(taskSpots[d.id].x - d.x, taskSpots[d.id].z - d.z)).toBeLessThan(2);
  });
  it('fits cottage door panels to the baked Cedar Lane doorways (front face of each home)', () => {
    // build-lemurian-sanctuary.mjs: homes at (-15, 20) and (-21, 17), depth 4, door at front + 0.03.
    expect(doors.map(d => d.door)).toEqual([{x: -15, z: 22.09}, {x: -21, z: 19.09}]);
  });
  it('prefers the specific action over a nearby bench and returns null out of range', () => {
    const bench = {id: 'seat-x', kind: 'seat', label: 'bench', verb: 'Sit at', x: 0.4, z: 0, radius: 1.1} as Interactable;
    const stone = {id: 'stone-x', kind: 'stone', label: 'stone', verb: 'Turn', x: 0.6, z: 0, radius: 1.4} as Interactable;
    expect(nearestInteractable([bench, stone], {x: 0, z: 0})?.id).toBe('stone-x');
    expect(nearestInteractable([bench, stone], {x: 5, z: 5})).toBeNull();
  });
});

describe('V17.1 puzzles', () => {
  it('wakes the rill only with orchard and meadow open and the market closed', () => {
    let r = closedRill();
    expect(rillSolved(r)).toBe(false);
    r = toggleGate(toggleGate(r, 'orchard'), 'market');
    expect(describeRill(r)).toContain('market lane is flooding');
    r = toggleGate(toggleGate(r, 'market'), 'meadow');
    expect(rillSolved(r)).toBe(true);
  });
  it('aligns the sun stones east, south and west by turning in eighths', () => {
    let s = startingStones();
    expect(stonesSolved(s)).toBe(false);
    for (const [i, turns] of [[0, 5], [1, 3], [2, 3]]) for (let k = 0; k < turns; k++) s = turnStone(s, i);
    expect(s).toEqual(stoneTargets);
    expect(stonesSolved(s)).toBe(true);
  });
  it('gives every quiz three questions with one valid answer and an explanation', () => {
    for (const id of ['water', 'soil', 'wisdom']) {
      expect(lessons[id].questions).toHaveLength(3);
      for (const q of lessons[id].questions) { expect(q.answer).toBeGreaterThanOrEqual(0); expect(q.answer).toBeLessThan(q.options.length); expect(q.why.length).toBeGreaterThan(20); }
    }
    expect(new Set(lessons.water.questions.map(q => q.answer)).size).toBeGreaterThan(1);
  });
});

/** Scripted playthrough of the whole story through the same interact() the game uses. */
function playThrough() {
  let s: PlayState = newPlayState(m.spawn);
  let c: QuestContext = {orchard: 0, orchardTotal: 6, districts: []};
  const seen: string[] = [], earned: string[] = [];
  const act = (it: Interactable) => { const o = interact(s, it, c); s = o.state; if (o.action?.type === 'orchard-step') c = {...c, orchard: c.orchard + 1}; return o; };
  const refresh = () => { const r = refreshMilestones(s, c); s = r.state; earned.push(...r.earned); };
  for (let guard = 0; guard < 80; guard++) {
    const o = currentObjective(s, c);
    if (!o) break;
    seen.push(o.id);
    switch (o.id) {
      case 'look': s = {...s, flags: {...s.flags, lookedAround: true}}; break;
      case 'welcome': case 'circle': expect(act(learningStations.find(x => x.id === o.id)!).panel).toEqual({type: 'lesson', id: o.id}); s = completeLesson(s, o.id, null); break;
      case 'cottage': expect(act(doors[0]).save).toBe(true); break;
      case 'water-lesson': case 'soil-lesson': case 'wisdom-lesson': s = completeLesson(s, o.id.replace('-lesson', ''), 2); break;
      case 'rill': { const t = o.target(s, c)!; act(sluices.find(g => g.x === t.x && g.z === t.z)!); break; }
      case 'orchard': act({id: 'task', kind: 'task', label: 'step', verb: 'Do', x: 0, z: 0, radius: 2}); c = {...c, districts: [...new Set([...c.districts, orchardSteps[c.orchard - 1]])]}; break;
      case 'districts': c = {...c, districts: [...villageDistricts]}; break;
      case 'rest': expect(act({id: 'seat-a', kind: 'seat', label: 'bench', verb: 'Sit at', x: 0, z: 0, radius: 1}).action).toEqual({type: 'sit', pose: 'Sit'}); break;
      case 'stones': { const t = o.target(s, c)!; act(sunStones.find(g => g.x === t.x && g.z === t.z)!); break; }
      case 'finale': expect(finaleReady(s, c)).toBe(true); expect(act(finale).panel).toEqual({type: 'summary'}); break;
    }
    refresh();
  }
  return {s, c, seen, earned};
}

describe('V17.1 quest: a complete first session', () => {
  it('walks every objective in order and ends complete', () => {
    const {s, c, seen} = playThrough();
    // The orchard route already passes through all four districts, so that objective completes on the way.
    expect([...new Set(seen)]).toEqual(objectives.map(o => o.id).filter(id => id !== 'districts'));
    expect(currentObjective(s, c)).toBeNull();
    expect(s.completedAt).not.toBeNull();
  });
  it('earns every story milestone; Curious Mind needs all discoveries', () => {
    const {s, c, earned} = playThrough();
    expect(earned).toEqual(milestones.filter(x => x.id !== 'curious-mind').map(x => x.title));
    let t = s;
    for (const d of discoveries) t = interact(t, d, c).state;
    expect(refreshMilestones(t, c).earned).toEqual(['Curious Mind']);
    const sum = sessionSummary(t, c);
    expect(sum).toMatchObject({objectives: objectives.length, discoveries: discoveries.length, firstTryAnswers: 6, questions: 9});
  });
  it('refuses the finale early and names the next objective instead', () => {
    const s = newPlayState(m.spawn), c = {orchard: 0, orchardTotal: 6, districts: []};
    const o = interact(s, finale, c);
    expect(o.state.completedAt).toBeNull();
    expect(o.message).toContain('look around');
  });
  it('counts a discovery once', () => {
    const c = {orchard: 0, orchardTotal: 6, districts: []};
    const a = interact(newPlayState(m.spawn), discoveries[0], c);
    const b = interact(a.state, discoveries[0], c);
    expect(b.state.discoveries).toEqual([discoveries[0].id]);
    expect(b.message).toBeUndefined();
  });
});

describe('V17.1 save points and recovery', () => {
  it('round-trips a save and keeps the previous good save', () => {
    const st = store(), {s} = playThrough();
    expect(writePlay(st, 'guest', {...s, position: {x: 14, z: 0}})).toBe(true);
    expect(writePlay(st, 'guest', {...s, position: {x: -20, z: 0}})).toBe(true);
    const back = loadPlay(st, 'guest', m.spawn, walkable);
    expect(back.source).toBe('save');
    expect(back.state.position).toEqual({x: -20, z: 0});
    expect(back.state.completedAt).toBe(s.completedAt);
    expect(JSON.parse(st.getItem(previousSaveKey('guest'))!).position).toEqual({x: 14, z: 0});
  });
  it('falls back to the previous save when the latest is corrupt, then to a new game', () => {
    const st = store({[playSaveKey('a')]: '{not json', [previousSaveKey('a')]: JSON.stringify({...newPlayState(m.spawn), stations: ['welcome']})});
    const r = loadPlay(st, 'a', m.spawn, walkable);
    expect(r.source).toBe('previous');
    expect(r.state.stations).toEqual(['welcome']);
    expect(r.notice).toMatch(/previous save/);
    const fresh = loadPlay(store({[playSaveKey('b')]: 'garbage'}), 'b', m.spawn, walkable);
    expect(fresh.source).toBe('new');
    expect(fresh.notice).toMatch(/new session/);
  });
  it('sanitises tampered fields one by one and never places the explorer in a wall', () => {
    const raw = JSON.stringify({v: 1, stations: ['welcome', 'hack'], scores: {water: 9, soil: 2}, doorsOpened: ['door-home', 'vault'], rill: {orchard: 'yes', meadow: true}, stones: [9, 1, 2], discoveries: ['find-kiln', 'x'], milestones: ['sanctuary', 'fake'], flags: {rested: 1, ran: true}, savePoint: 'door-home', position: {x: 20, z: 0}, yaw: 7, playSeconds: -5, completedAt: 'tomorrow'});
    const s = decodeSave(raw, m.spawn, walkable)!;
    expect(s.stations).toEqual(['welcome']);
    expect(s.scores).toEqual({soil: 2});
    expect(s.doorsOpened).toEqual(['door-home']);
    expect(s.rill).toEqual({orchard: false, market: false, meadow: true});
    expect(s.stones).toEqual(startingStones());
    expect(s.discoveries).toEqual(['find-kiln']);
    expect(s.milestones).toEqual(['sanctuary']);
    expect(s.flags).toEqual({lookedAround: false, ran: true, rested: false, travelled: false});
    expect(s.position).toEqual({x: doors[0].x, z: doors[0].z}); // (20, 0) is inside the pond
    expect(s.yaw).toBeCloseTo(7 - Math.PI * 2);
    expect(s.playSeconds).toBe(0);
    expect(s.completedAt).toBeNull();
  });
  it('keeps playing when storage is blocked', () => {
    const blocked = {getItem: () => { throw Error('blocked'); }, setItem: () => { throw Error('blocked'); }};
    expect(loadPlay(blocked, 'g', m.spawn, walkable).source).toBe('new');
    expect(writePlay(blocked, 'g', newPlayState(m.spawn))).toBe(false);
  });
  it('keeps accounts apart', () => {
    const st = store();
    writePlay(st, 'user-a', {...newPlayState(m.spawn), stations: ['welcome']});
    expect(loadPlay(st, 'user-b', m.spawn, walkable).state.stations).toEqual([]);
  });
});

describe('V17.1 settings and device quality', () => {
  it('validates every stored setting', () => {
    expect(decodeSettings('{bad')).toEqual(defaultSettings);
    expect(decodeSettings(JSON.stringify({guidance: 'free', cameraSpeed: 9, textScale: 2, runMode: 'toggle', quality: 'ultra'}))).toMatchObject({guidance: 'free', cameraSpeed: 2, textScale: 1, runMode: 'toggle', quality: 'auto'});
  });
  it('picks the low-cost renderer on ordinary phones and small or low-core devices', () => {
    expect(resolveQuality('auto', {coarsePointer: true, width: 390, cores: 8})).toBe('low');
    expect(resolveQuality('auto', {coarsePointer: false, width: 1440, cores: 4})).toBe('low');
    expect(resolveQuality('auto', {coarsePointer: false, width: 1440, cores: 8, memoryGB: 8})).toBe('high');
    expect(resolveQuality('high', {coarsePointer: true, width: 390, cores: 2})).toBe('high');
    expect(showTouchControls('auto', true)).toBe(true);
    expect(showTouchControls('off', true)).toBe(false);
  });
});

describe('V17.1 input', () => {
  it('normalises diagonal keys and maps screen input to world space through the camera', () => {
    const v = keysToMove(new Set(['w', 'd']));
    expect(Math.hypot(v.x, v.z)).toBeCloseTo(1);
    expect(cameraRelative(0, -1, 0)).toEqual({x: 0, z: -1});
    const r = cameraRelative(0, -1, Math.PI / 2); // camera east of the explorer: forward is west
    expect(r.x).toBeCloseTo(-1); expect(r.z).toBeCloseTo(0);
  });
  it('applies a radial dead zone and reads a standard gamepad', () => {
    expect(deadzone(0.1, 0.1)).toEqual({x: 0, y: 0});
    expect(Math.hypot(deadzone(1, 0).x, deadzone(1, 0).y)).toBeCloseTo(1);
    const buttons = Array.from({length: 17}, () => ({pressed: false, value: 0}));
    buttons[0] = {pressed: true, value: 1};
    const pad = readPad({connected: true, mapping: 'standard', axes: [0.9, 0, 0.6, 0], buttons})!;
    expect(pad.move.x).toBeGreaterThan(0.8);
    expect(pad.look).toBeGreaterThan(0.3);
    expect(edges(null, pad).interact).toBe(true);
    expect(edges(pad, pad).interact).toBe(false);
    expect(readPad({connected: true, mapping: '', axes: [], buttons: []})).toBeNull();
  });
});

describe('V17.1 controller: the existing locomotion with an orbiting camera', () => {
  it('walks forward away from the camera at any camera angle', () => {
    const a = new PlayController(m, {x: 0, z: 20}, 0);
    for (let i = 0; i < 30; i++) a.tick(1 / 30, {x: 0, z: -1, run: false, look: 0, zoom: 0});
    expect(a.position.z).toBeLessThan(19.2);
    expect(Math.abs(a.position.x)).toBeLessThan(0.01);
    const b = new PlayController(m, {x: 0, z: 20}, Math.PI / 2);
    for (let i = 0; i < 30; i++) b.tick(1 / 30, {x: 0, z: -1, run: false, look: 0, zoom: 0});
    expect(b.position.x).toBeLessThan(-0.8);
  });
  it('runs faster than it walks, turns the camera and counts the tutorial turn', () => {
    const w = new PlayController(m, {x: 0, z: 20}), r = new PlayController(m, {x: 0, z: 20});
    for (let i = 0; i < 45; i++) { w.tick(1 / 30, {x: 0, z: -1, run: false, look: 0, zoom: 0}); r.tick(1 / 30, {x: 0, z: -1, run: true, look: 0, zoom: 0}); }
    expect(20 - r.position.z).toBeGreaterThan(20 - w.position.z);
    expect(r.gait).toBe('run');
    r.tick(0.75, {x: 0, z: 0, run: false, look: 1, zoom: 0});
    expect(r.looked).toBeGreaterThan(0.2);
    expect(r.ranSeconds).toBeGreaterThan(0.5);
  });
  it('freezes while paused', () => {
    const c = new PlayController(m, {x: 0, z: 20});
    c.setPaused(true);
    expect(c.tick(1, {x: 0, z: -1, run: true, look: 1, zoom: 0})).toBe(false);
    expect(c.position).toEqual({x: 0, z: 20});
    expect(c.guideTo({x: 14, z: 0})).toBe(false);
  });
  it('guides to every story target on foot at 30 fps and at 4 fps (phones under load)', () => {
    const targets = [...learningStations, doors[0], ...sluices, ...sunStones, finale, ...Object.values(taskSpots)];
    for (const dt of [1 / 30, 0.25]) {
      const c = new PlayController(m, m.spawn);
      let seconds = 0;
      for (const t of targets) {
        expect(c.guideTo(t)).toBe(true);
        for (let i = 0; i < 4000 && c.guiding; i++) { c.tick(dt, {x: 0, z: 0, run: false, look: 0, zoom: 0}); seconds += dt; }
        expect(Math.hypot(c.position.x - t.x, c.position.z - t.z), 'reach ' + ('id' in t ? t.id : t.x)).toBeLessThan(('radius' in t ? t.radius : 2) as number);
      }
      expect(seconds).toBeLessThan(600);
    }
  });
  it('orbits the camera behind the explorer', () => {
    const p = orbitCamera({x: 0, z: 0}, 0, 7);
    expect(p.z).toBeCloseTo(7); expect(p.x).toBeCloseTo(0); expect(p.y).toBeGreaterThan(3);
  });
});
