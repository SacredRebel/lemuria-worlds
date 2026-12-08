import {describe, it, expect} from 'vitest';
import {
  accountKey, appearanceSignature, applyPreset, consentedFields, defaultProfile, equip, equippedItems, forgetCharacter, GUEST_KEY, handsBusy, hairStylesFor,
  normalizeProfile, phaseMatchedTime, presets, profileForWorld, profileFromCard, restoreCharacter, saveCharacter, scopeFor, toggleAccessory, transitionSeconds,
  withdraw, withdrawAll, worldRules, type CharacterProfile,
} from '../src/avatar-pack/character-profile';
import {characterEntryCard} from '../src/plugs/character-entry';

class MemoryStore {
  data = new Map<string, string>();
  getItem(k: string) { return this.data.has(k) ? this.data.get(k)! : null; }
  setItem(k: string, v: string) { this.data.set(k, String(v)); }
  removeItem(k: string) { this.data.delete(k); }
}
const custom: CharacterProfile = normalizeProfile({...defaultProfile, name: 'Ari', body: 'masculine', skin: 'amber', hair: 'silver', eyes: 'green', outfit: 'steward', personal: 'ocean', expression: 'warm', accessories: ['scarf', 'pendant'], equipment: {rightHand: 'staff', back: 'satchel'}, aspiration: {path: 'community', intention: 'Host the garden circle'}});

describe('V17 character profile', () => {
  it('normalizes untrusted input: unknown fields dropped, invalid values defaulted, names cleaned', () => {
    const p = normalizeProfile({name: '  <b>Ari</b>\u0000  the   Gardener ', body: 'robot', skin: '#ff0000', accessories: ['pendant', 'pendant', 'crown'], equipment: {rightHand: 'lantern', leftHand: 'lantern', hip: 'sword'}, wallet: '0xabc', aspiration: {path: 'earth', intention: 'x'.repeat(300)}});
    expect(p.name).toBe('bAri/b the Gardener');
    expect(p.body).toBe('feminine');
    expect(p.skin).toBe('modelled');
    expect(p.accessories).toEqual(['pendant']);
    expect(p.equipment).toEqual({leftHand: 'lantern'}); // an item only fits its own slot
    expect('wallet' in p).toBe(false);
    expect(p.aspiration.intention.length).toBe(140);
    expect(normalizeProfile(null)).toEqual(defaultProfile);
  });

  it('every preset is a complete, valid character that fits its body', () => {
    expect(presets.length).toBe(6);
    for (const preset of presets) {
      const p = applyPreset(defaultProfile, preset.id);
      expect(normalizeProfile(p)).toEqual(p);
      expect(hairStylesFor(p.body)).toContain(p.hairStyle);
    }
    expect(applyPreset(custom, 'nope')).toBe(custom);
  });

  it('applying a preset keeps the name and aspiration the traveler wrote', () => {
    const p = applyPreset(custom, 'keeper');
    expect(p.name).toBe('Ari');
    expect(p.aspiration).toEqual(custom.aspiration);
    expect(p.body).toBe('feminine');
  });

  it('body switching keeps colours, outfit and items and only drops a style the new body cannot carry', () => {
    const wrapped = normalizeProfile({...custom, body: 'feminine', hairStyle: 'wrapped'});
    expect(wrapped.hairStyle).toBe('wrapped');
    const switched = normalizeProfile({...wrapped, body: 'masculine'});
    expect(switched.hairStyle).toBe('natural');
    expect([switched.skin, switched.hair, switched.eyes, switched.outfit, switched.personal]).toEqual([custom.skin, custom.hair, custom.eyes, custom.outfit, custom.personal]);
    expect(switched.equipment).toEqual(custom.equipment);
  });

  it('equips into slots, replaces the slot holder, and withdraws cleanly', () => {
    let p = equip(defaultProfile, 'lantern');
    expect(equippedItems(p)).toEqual(['lantern']);
    p = equip(p, 'journal'); // same slot (left hand)
    expect(equippedItems(p)).toEqual(['journal']);
    p = equip(equip(p, 'staff'), 'pouch');
    expect(equippedItems(p)).toEqual(['staff', 'journal', 'pouch']);
    p = withdraw(p, 'journal');
    expect(equippedItems(p)).toEqual(['staff', 'pouch']);
    expect(p.equipment.leftHand).toBeUndefined();
    expect(equippedItems(withdrawAll(p))).toEqual([]);
    expect(withdraw(p, 'lantern')).toEqual(p); // withdrawing something not held changes nothing
  });

  it('a wrap and a headband never both render; the newest choice wins', () => {
    const wrapped = normalizeProfile({...defaultProfile, hairStyle: 'wrapped', accessories: ['headband']});
    expect(wrapped.accessories).toEqual([]);
    const banded = toggleAccessory(normalizeProfile({...defaultProfile, hairStyle: 'wrapped'}), 'headband');
    expect(banded.accessories).toEqual(['headband']);
    expect(banded.hairStyle).toBe('natural');
  });

  it('puts held items away while the hands are busy', () => {
    for (const c of ['Sit', 'Meditation', 'Dance', 'HeartGreeting']) expect(handsBusy(c)).toBe(true);
    for (const c of ['Idle', 'Walk', 'Run', 'Wave', 'Speak']) expect(handsBusy(c)).toBe(false);
  });

  it('cross-fades gait changes quickly, settles slowly into stillness, and keeps walk/run in phase', () => {
    expect(transitionSeconds('Walk', 'Run')).toBe(0.3);
    expect(transitionSeconds('Idle', 'Walk')).toBe(0.25);
    expect(transitionSeconds('Idle', 'Sit')).toBe(0.5);
    expect(transitionSeconds('Meditation', 'Idle')).toBe(0.5);
    expect(transitionSeconds('Idle', 'Blink')).toBe(0.12);
    expect(transitionSeconds('Idle', 'Idle')).toBe(0);
    expect(phaseMatchedTime(0.5, 1, 0.8)).toBeCloseTo(0.4, 6);
    expect(phaseMatchedTime(2.25, 1, 0.8)).toBeCloseTo(0.2, 6);
    expect(phaseMatchedTime(NaN, 1, 1)).toBe(0);
  });
});

describe('V17 worlds', () => {
  it('every world shows the same appearance; XR withdraws held items and says so', () => {
    for (const path of ['/sanctuary', '/portal', '/worlds?world=water', '/worlds/future-earth', '/builder', '/avatar']) {
      const shown = profileForWorld(custom, worldRules(path));
      expect(appearanceSignature(shown.profile)).toBe(appearanceSignature(custom));
      expect(shown.withdrawn).toEqual([]);
    }
    const xr = profileForWorld(custom, worldRules('/sanctuary', true));
    expect(xr.withdrawn).toEqual(['staff', 'satchel']);
    expect(equippedItems(xr.profile)).toEqual([]);
    expect(xr.profile.accessories).toEqual(custom.accessories);
    expect(xr.profile.skin).toBe(custom.skin);
    expect(worldRules('/sanctuary', true).note).toMatch(/AR and VR/);
  });

  it('the signature changes with every visible choice', () => {
    const base = appearanceSignature(defaultProfile);
    for (const change of [{skin: 'umber'}, {hair: 'flax'}, {eyes: 'blue'}, {outfit: 'dusk'}, {personal: 'rose'}, {expression: 'bright'}, {hairStyle: 'tied'}, {accessories: ['scarf']}, {equipment: {hip: 'pouch'}}, {body: 'masculine'}])
      expect(appearanceSignature(normalizeProfile({...defaultProfile, ...change}))).not.toBe(base);
  });
});

describe('V17 save, restore and consent', () => {
  it('a guest needs no account: saved on this device only, restored exactly, forgotten on request', () => {
    const store = new MemoryStore(), guest = scopeFor(null);
    expect(guest).toEqual({kind: 'guest'});
    saveCharacter(store, guest, custom);
    expect([...store.data.keys()]).toEqual([GUEST_KEY]);
    expect(restoreCharacter(store, guest)?.profile).toEqual(custom);
    forgetCharacter(store, guest);
    expect(restoreCharacter(store, guest)).toBeNull();
  });

  it('an account saves nothing without consent', () => {
    const store = new MemoryStore();
    expect(() => saveCharacter(store, scopeFor('user-a'), custom)).toThrow('Choose what to save');
    expect(() => saveCharacter(store, scopeFor('user-a'), custom, {groups: [], at: 'now'})).toThrow();
    expect(store.data.size).toBe(0);
  });

  it('an account stores only the consented groups, with the consent record', () => {
    const store = new MemoryStore();
    saveCharacter(store, scopeFor('user-a'), custom, {groups: ['appearance'], at: '2026-12-07T00:00:00.000Z'});
    const raw = JSON.parse(store.getItem(accountKey('user-a'))!);
    expect(Object.keys(raw.profile).sort()).toEqual(['accessories', 'body', 'expression', 'eyes', 'hair', 'hairStyle', 'name', 'outfit', 'personal', 'skin']);
    expect(JSON.stringify(raw)).not.toMatch(/staff|satchel|garden circle|community/);
    expect(raw.consent).toEqual({groups: ['appearance'], at: '2026-12-07T00:00:00.000Z'});
    const restored = restoreCharacter(store, scopeFor('user-a'))!;
    expect(restored.profile.skin).toBe('amber');
    expect(restored.profile.equipment).toEqual({});
    expect(restored.profile.aspiration).toEqual(defaultProfile.aspiration);
    expect(consentedFields(custom, ['equipment'])).toEqual({equipment: {rightHand: 'staff', back: 'satchel'}});
  });

  it('account switching and logout never leak a character between scopes', () => {
    const store = new MemoryStore();
    saveCharacter(store, scopeFor(null), normalizeProfile({...defaultProfile, name: 'Guest', skin: 'rose'}));
    saveCharacter(store, scopeFor('user-a'), custom, {groups: ['appearance', 'equipment', 'aspiration'], at: 't'});
    // B has never saved: it starts fresh, not with A's or the guest's character.
    expect(restoreCharacter(store, scopeFor('user-b'))).toBeNull();
    // Logout returns to the guest's own character.
    expect(restoreCharacter(store, scopeFor(null))?.profile.name).toBe('Guest');
    // Back to A: A's full character.
    expect(restoreCharacter(store, scopeFor('user-a'))?.profile).toEqual(custom);
    // A record copied under another account's key is not trusted.
    store.setItem(accountKey('user-b'), store.getItem(accountKey('user-a'))!);
    expect(restoreCharacter(store, scopeFor('user-b'))).toBeNull();
  });

  it('withdrawing consent removes the account record; reload restores nothing for that account', () => {
    const store = new MemoryStore();
    saveCharacter(store, scopeFor('user-a'), custom, {groups: ['appearance'], at: 't'});
    forgetCharacter(store, scopeFor('user-a'));
    expect(store.getItem(accountKey('user-a'))).toBeNull();
    expect(restoreCharacter(store, scopeFor('user-a'))).toBeNull();
  });

  it('corrupt storage restores nothing instead of crashing', () => {
    const store = new MemoryStore();
    store.setItem(GUEST_KEY, '{not json');
    expect(restoreCharacter(store, scopeFor(null))).toBeNull();
    store.setItem(GUEST_KEY, JSON.stringify({v: 99, profile: custom}));
    expect(restoreCharacter(store, scopeFor(null))).toBeNull();
  });

  it('aspiration is the traveler\'s intention and carries no progress, XP or verification', () => {
    const p = normalizeProfile({...custom, aspiration: {path: 'technology', intention: 'Build tools', verifiedXp: 900, rank: 'Guardian'}});
    expect(Object.keys(p.aspiration).sort()).toEqual(['intention', 'path']);
    expect(JSON.stringify(p)).not.toMatch(/verifiedXp|"rank"|Guardian|900/);
  });
});

describe('V17 Playground character card', () => {
  const fragment = (value: unknown) => '#character=' + Buffer.from(JSON.stringify(value)).toString('base64url');
  it('applies colours, outfit and items from the card, snapped to approved choices', () => {
    const card = characterEntryCard(fragment({v: 1, body: 'aarav', colors: {skin: '#7b4b2d', hair: '#e9e5dd', outfit: '#3e4b6f', eyes: '#3f6d90'}, outfit: null, items: ['staff', 'lantern', 'jetpack']}))!;
    expect(card.body).toBe('masculine');
    const p = profileFromCard(card, custom);
    expect([p.body, p.skin, p.hair, p.eyes, p.outfit]).toEqual(['masculine', 'umber', 'white', 'blue', 'dusk']);
    expect(p.equipment).toEqual({rightHand: 'staff', leftHand: 'lantern'});
    expect(p.name).toBe(custom.name);
  });
});
