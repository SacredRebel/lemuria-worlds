import {describe, expect, it} from 'vitest';
import {addToDevice, adoptStart, clearDevice, deviceProgress, deviceSave, isEmpty, keepPlace, playMark, saveKey} from '../src/game/account-progress';
import {campaignKey, encodeCampaign, decodeCampaign} from '../src/game/sanctuary-campaign';
import {placeProgressKey} from '../src/game/place-interactions';
import {readStart, writeStart} from '../src/game/start-game';
import {createGameSync, emptyProgress, parseSave, type GameSave, type SavedGame} from '../src/shared/game-save';

const memory = () => { const m = new Map<string, string>(); return {getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), size: () => m.size}; };
const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222';
const played = () => { const c = decodeCampaign(null); c.journey.moved = true; c.garden.north = 2; c.journey.gates = ['water-temple']; return encodeCampaign(c); };

describe('device progress and the account save', () => {
  it('turns what the game keeps on the device into a save the account accepts', () => {
    const s = memory(); s.setItem(campaignKey(A), played()); s.setItem(placeProgressKey(A), JSON.stringify({'village-01-farm-stand': {entered: true, rooms: ['Sales floor']}})); writeStart(s, A, 'village');
    const save = deviceSave(s, A);
    expect(parseSave(save)).toEqual(save);
    expect(save.destination).toBe('village'); expect(save.progress.garden.north).toBe(2); expect(save.progress.places['village-01-farm-stand'].rooms).toEqual(['Sales floor']);
  });
  it('writes account progress in the form the game reads, and only ever adds', () => {
    const s = memory(); s.setItem(campaignKey(A), played());
    const more = emptyProgress(); more.journey.camera = true; more.garden.south = 1; more.stewardship = 2;
    expect(addToDevice(s, A, more)).toBe(true); expect(addToDevice(s, A, more)).toBe(false);
    const c = decodeCampaign(s.getItem(campaignKey(A)));
    expect(c.journey.moved && c.journey.camera).toBe(true); expect(c.garden).toEqual({north: 2, middle: 0, south: 1}); expect(c.journey.gates).toEqual(['water-temple']);
    expect(deviceProgress(s, A).stewardship).toBe(2);
  });
  it('writes nothing for an account with no journey, so it still reads as a new game', () => { const s = memory(); expect(addToDevice(s, A, emptyProgress())).toBe(false); expect(s.size()).toBe(0); });
  it('never reads one account\'s progress, or a guest\'s, for another', () => {
    const s = memory(); s.setItem(campaignKey(A), played()); s.setItem(campaignKey('guest'), played()); s.setItem('lemuria:village-stewardship:v1', '3');
    expect(isEmpty(deviceProgress(s, B))).toBe(true); clearDevice(s, A); expect(isEmpty(deviceProgress(s, 'guest'))).toBe(false); expect(deviceProgress(s, 'guest').stewardship).toBe(3);
  });
  it('takes the account\'s destination only on a device that has not started', () => {
    const s = memory(), save: GameSave = {...deviceSave(s, A), destination: 'residences'}, at = '2026-12-22T00:00:00+00:00';
    expect(adoptStart(s, A, save, at)).toBe(true); expect(readStart(s, A)?.destination).toBe('residences'); expect(adoptStart(s, A, {...save, destination: 'village'}, at)).toBe(false);
  });
  it('counts starting a game here as playing here, and progress arriving from the account as not', () => {
    const s = memory(); writeStart(s, A, 'sanctuary', new Date('2026-12-01T00:00:00Z')); const before = playMark(s, A);
    const more = emptyProgress(); more.journey.camera = true; more.garden.south = 1; addToDevice(s, A, more); expect(playMark(s, A)).toBe(before);
    writeStart(s, A, 'sanctuary', new Date('2026-12-02T00:00:00Z')); expect(playMark(s, A)).not.toBe(before);
  });
  it('keeps the account\'s place with this device\'s progress, and knows equal saves whatever their key order', () => {
    const s = memory(); s.setItem(campaignKey(A), played()); writeStart(s, A, 'sanctuary');
    const account: GameSave = {...deviceSave(memory(), A), destination: 'black-mountain', world: 'living-earth', position: {x: 580, y: 0, z: -68}, orientation: {heading: 90, pitch: 0}};
    const kept = keepPlace(deviceSave(s, A), account);
    expect(parseSave(kept)).toEqual(kept); expect(kept.position).toEqual({x: 580, y: 0, z: -68}); expect(kept.world).toBe('living-earth'); expect(kept.progress.garden.north).toBe(2);
    expect(saveKey(Object.fromEntries(Object.entries(kept).reverse()) as unknown as GameSave)).toBe(saveKey(kept)); expect(saveKey(account)).not.toBe(saveKey(kept));
  });
  it('carries a journey from one device to another through the account', async () => {
    let row: SavedGame | null = null;
    const rpc = async (name: string, a: Record<string, unknown>) => {
      if (name === 'lemuria_resume_v1') return {data: {v: 1, accountId: A, displayName: '', member: true, character: null, saves: row ? [row] : [], missions: {accepted: 0, verified: 0}, rooms: []}, error: null};
      if ((row?.revision ?? -1) !== a.p_expected) return {data: {status: 'conflict', replayed: false, current: row}, error: null};
      row = {slot: 'auto', revision: (row?.revision ?? -1) + 1, save: a.p_save as GameSave, deviceId: a.p_device as string, savedAt: '2026-12-22T00:00:00Z'};
      return {data: {status: 'saved', replayed: false, current: row}, error: null};
    };
    const one = memory(), two = memory(), make = (s: ReturnType<typeof memory>, d: string) => createGameSync({owner: A, rpc, storage: s, deviceId: d, currentUser: async () => A});
    one.setItem(campaignKey(A), played()); const first = make(one, A); await first.open(); first.update(deviceSave(one, A)); expect(await first.close()).toBe(true);
    const r = await make(two, B).open(); addToDevice(two, A, r!.saves[0].save!.progress);
    expect(decodeCampaign(two.getItem(campaignKey(A)))).toEqual(decodeCampaign(one.getItem(campaignKey(A))));
  });
});
