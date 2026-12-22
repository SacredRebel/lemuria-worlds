// Between this device's saves and the account save. The device keys stay the game's working copy; nothing in a scene
// talks to the network. Practice only: no XP, reward or verified contribution passes through here.
import {emptyProgress, mergeProgress, newGame, progressFromDevice, type GameSave, type Progress} from '../shared/game-save';
import {placeProgressKey} from './place-interactions';
import {campaignKey} from './sanctuary-campaign';
import {isDestination, readStart, startKey} from './start-game';
import {legacyStewardshipKey, stewardshipKey} from '../worlds/sanctuary/stewardship-progress';

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
/** The last account revision this device's copy came from, so a journey started over elsewhere is not brought back. */
export const seenKey = (scope: string) => 'lemuria:account-seen:v1:' + scope;
const same = (a: unknown, b: unknown) => stable(a) === stable(b);
const stable = (v: unknown): string => JSON.stringify(v, (_k, x: unknown) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));

export function deviceProgress(store: Store, scope: string): Progress {
  const steward = store.getItem(stewardshipKey(scope)) ?? (scope === 'guest' ? store.getItem(legacyStewardshipKey) : null);
  return progressFromDevice({campaign: store.getItem(campaignKey(scope)), places: store.getItem(placeProgressKey(scope)), stewardship: steward});
}
export const isEmpty = (p: Progress) => same(p, emptyProgress());

/** What the account should hold for this device: destination and progress. The game keeps no resumable position yet, so it is the arrival point. */
export function deviceSave(store: Store, scope: string): GameSave {
  const d = readStart(store, scope)?.destination ?? 'sanctuary';
  // The account contract predates Living Earth, which stands on the Black Mountain ground.
  return {...newGame(d === 'living-earth' ? 'black-mountain' : d), progress: deviceProgress(store, scope)};
}

/** Add progress to the device's copy. Only ever adds; returns whether anything changed. */
export function addToDevice(store: Store, scope: string, add: Progress): boolean {
  const mine = deviceProgress(store, scope), all = mergeProgress(mine, add);
  if (same(mine, all)) return false;
  const {places, stewardship, ...campaign} = all;
  store.setItem(campaignKey(scope), JSON.stringify(campaign));
  store.setItem(placeProgressKey(scope), JSON.stringify(places));
  store.setItem(stewardshipKey(scope), String(stewardship));
  return true;
}
/** A device that has never started here resumes at the account's last destination. */
export function adoptStart(store: Store, scope: string, save: GameSave, savedAt: string) {
  if (readStart(store, scope) || !isDestination(save.destination)) return false;
  store.setItem(startKey(scope), JSON.stringify({destination: save.destination, at: new Date(savedAt).toISOString()}));
  return true;
}
export function clearDevice(store: Store, scope: string) {
  for (const k of [campaignKey(scope), placeProgressKey(scope), stewardshipKey(scope), startKey(scope)]) store.removeItem(k);
}
