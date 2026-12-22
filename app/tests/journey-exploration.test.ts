import {beforeEach, describe, expect, it} from 'vitest';
import {campaignKey, decodeCampaign, encodeCampaign, emptyJourney, galleryWorlds, joinJourney, readCampaign} from '../src/game/sanctuary-campaign';
import {markExploration} from '../src/game/journey-marks';
import gallery from '../src/worlds/seven-worlds/data/seven-worlds.v1.json';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  (globalThis as {localStorage?: unknown}).localStorage = {getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v)};
});

describe('journey chapter 3: exploration', () => {
  it('knows exactly the seven gallery worlds, Black Mountain Ranch included', () => {
    expect(galleryWorlds).toEqual(gallery.worlds.map(w => w.id));
    expect(galleryWorlds).toHaveLength(7);
    expect(galleryWorlds).toContain('black-mountain-ranch');
  });
  it('records nothing before the journey has begun, so the portal still offers Enter Lemuria', () => {
    expect(markExploration('guest', {kind: 'residence'})).toBe(false);
    expect(store.has(campaignKey('guest'))).toBe(false);
  });
  it('records worlds once, ignores unknown ids, and keeps the flags across a save', () => {
    store.set(campaignKey('guest'), encodeCampaign(decodeCampaign(null)));
    markExploration('guest', {kind: 'world', id: 'water-sanctuary'});
    markExploration('guest', {kind: 'world', id: 'water-sanctuary'});
    markExploration('guest', {kind: 'world', id: 'not-a-world'});
    markExploration('guest', {kind: 'black-mountain'});
    markExploration('guest', {kind: 'residence'});
    const c = readCampaign(campaignKey('guest'));
    expect(c.journey).toMatchObject({worlds: ['water-sanctuary'], blackMountain: true, residence: true});
    expect(decodeCampaign(encodeCampaign(c))).toEqual(c);
    expect(readCampaign(campaignKey('someone-else')).journey).toMatchObject({worlds: [], blackMountain: false, residence: false});
  });
  it('records the Lemuria Village visit only for the scope that opened it, and only after Arrival', () => {
    expect(markExploration('guest', {kind: 'village'})).toBe(false);
    store.set(campaignKey('guest'), encodeCampaign(decodeCampaign(null)));
    expect(markExploration('guest', {kind: 'village'})).toBe(true);
    const c = readCampaign(campaignKey('guest'));
    expect(c.journey).toMatchObject({village: true, residence: false, blackMountain: false});
    expect(decodeCampaign(encodeCampaign(c))).toEqual(c);
    expect(readCampaign(campaignKey('someone-else')).journey.village).toBe(false);
    expect(decodeCampaign(JSON.stringify({journey: {village: 'yes'}})).journey.village).toBe(false);
  });
  it('drops tampered values when a saved campaign is read', () => {
    const c = decodeCampaign(JSON.stringify({journey: {worlds: ['future-earth', 'x', 7], blackMountain: 'yes', residence: true}}));
    expect(c.journey).toMatchObject({worlds: ['future-earth'], blackMountain: false, residence: true});
  });
  it('lets the open world take in what other pages saved without losing its own steps', () => {
    const mine = {...emptyJourney(), moved: true, gates: ['water-temple'], districts: ['market']};
    const page = {...emptyJourney(), blackMountain: true, districts: ['orchard', 'market'], worlds: ['future-earth']};
    expect(joinJourney(mine, page)).toMatchObject({moved: true, blackMountain: true, gates: ['water-temple'], districts: ['market', 'orchard'], worlds: ['future-earth']});
    expect(joinJourney(mine, {...emptyJourney(), moved: true})).toBe(mine);
  });
});
