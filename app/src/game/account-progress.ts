// Between this device's saves and the account save. The device keys stay the game's working copy; nothing in a scene
// talks to the network. Practice only: no XP, reward or verified contribution passes through here.
import {emptyProgress, mergeProgress, newGame, progressFromDevice, type GameSave, type Progress} from '../shared/game-save';
import {placeProgressKey} from './place-interactions';
import {campaignKey} from './sanctuary-campaign';
import {isDestination, readStart, startKey} from './start-game';
import {addToEarth, adoptPlace, deviceMarks, dropFromEarth, EARTH_WORLD, isEarthMark, placeOf} from '../worlds/living-earth/account';
import {clearSkysea} from '../worlds/skysea/account';
import {clearWorlds} from './multiverse/passport';
import {legacyStewardshipKey, stewardshipKey} from '../worlds/sanctuary/stewardship-progress';

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
/** The last account revision this device's copy came from, so a journey started over elsewhere is not brought back. */
export const seenKey = (scope: string) => 'lemuria:account-seen:v1:' + scope;
/** What had been played here when the account last agreed with this device. */
export const markKey = (scope: string) => 'lemuria:account-mark:v1:' + scope;
const same = (a: unknown, b: unknown) => stable(a) === stable(b);
const stable = (v: unknown): string => JSON.stringify(v, (_k, x: unknown) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));

export function deviceProgress(store: Store, scope: string): Progress {
  const steward = store.getItem(stewardshipKey(scope)) ?? (scope === 'guest' ? store.getItem(legacyStewardshipKey) : null);
  const p = progressFromDevice({campaign: store.getItem(campaignKey(scope)), places: store.getItem(placeProgressKey(scope)), stewardship: steward});
  // Living Earth keeps its own save; its finished missions and building stages travel as activities.
  return {...p, activities: {...p.activities, ...deviceMarks(store, scope)}};
}
export const isEmpty = (p: Progress) => same(p, emptyProgress());

/** What the account should hold for this device: destination and progress, and in Living Earth where the player stood. */
export function deviceSave(store: Store, scope: string): GameSave {
  const d = readStart(store, scope)?.destination ?? 'sanctuary';
  // The account contract predates Living Earth, which stands on the Black Mountain ground.
  const save = {...newGame(d === 'living-earth' ? 'black-mountain' : d), progress: deviceProgress(store, scope)}, place = d === 'living-earth' ? placeOf(store, scope) : null;
  return d === 'living-earth' ? {...save, world: EARTH_WORLD, ...place} : save;
}

/** Changes when a game is started here or the player stands somewhere else here; not when progress arrives. */
export function playMark(store: Store, scope: string): string {
  const start = readStart(store, scope);
  return stable([start, start?.destination === 'living-earth' ? placeOf(store, scope) : null]);
}
/** One form for equal saves, whatever order the database prints their keys in. */
export const saveKey = (s: GameSave) => stable(s);
/** The account's place, kept with this device's progress: opening the game on another device is not playing there. */
export const keepPlace = (here: GameSave, account: GameSave): GameSave => ({...account, progress: here.progress});

/** Add progress to the device's copy. Only ever adds; returns whether anything changed. */
export function addToDevice(store: Store, scope: string, add: Progress): boolean {
  const mine = deviceProgress(store, scope), all = mergeProgress(mine, add);
  if (same(mine, all)) return false;
  const {places, stewardship, ...rest} = all, marks = Object.fromEntries(Object.entries(all.activities).filter(([id]) => isEarthMark(id)));
  const campaign = {...rest, activities: Object.fromEntries(Object.entries(all.activities).filter(([id]) => !isEarthMark(id)))};
  const {places: hadPlaces, stewardship: hadSteps, ...had} = mine, before = {...had, activities: Object.fromEntries(Object.entries(mine.activities).filter(([id]) => !isEarthMark(id)))};
  const earth = addToEarth(store, scope, marks);
  if (same({...before, places: hadPlaces, stewardship: hadSteps}, {...campaign, places, stewardship})) return earth;
  store.setItem(campaignKey(scope), JSON.stringify(campaign));
  store.setItem(placeProgressKey(scope), JSON.stringify(places));
  store.setItem(stewardshipKey(scope), String(stewardship));
  return true;
}
/** A device that has never started here resumes at the account's last destination; one that never stood in Living Earth
 * takes the account's place there, wherever else it was played. */
export function adoptStart(store: Store, scope: string, save: GameSave, savedAt: string) {
  const earth = save.world === EARTH_WORLD;
  const stood = earth && save.position && save.orientation ? adoptPlace(store, scope, {position: save.position, orientation: save.orientation}) : false;
  if (readStart(store, scope) || !isDestination(save.destination)) return stood;
  store.setItem(startKey(scope), JSON.stringify({destination: earth ? 'living-earth' : save.destination, at: new Date(savedAt).toISOString()}));
  return true;
}
export function clearDevice(store: Store, scope: string) {
  dropFromEarth(store, scope);
  clearSkysea(store, scope);
  clearWorlds(store, scope);
  for (const k of [campaignKey(scope), placeProgressKey(scope), stewardshipKey(scope), startKey(scope)]) store.removeItem(k);
}
