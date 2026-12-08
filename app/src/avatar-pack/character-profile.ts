// V17 — the living Higher Self character: one portable description of the traveler, applied by the one
// canonical character kit (HumanAvatarContext + HumanModel, 13 clips) in every compatible world.
// Pure module: no React, no three.js, no network. Everything here is unit-tested in tests/character-profile.test.ts.
//
// Privacy model
// - A guest character needs no account, wallet or purchase. It lives in this browser only, and only while
//   "Remember on this device" is on.
// - An account character is saved only after explicit consent, and only the consented groups are written.
//   Groups that were not consented are never stored, not even as defaults.
// - Aspiration (the Higher Self you are growing toward) is the traveler's own intention. It is stored and shown
//   apart from verified contribution, which comes only from Playground's reviewed missions and is never written here.
import {lemurianLooks, type LookId} from './wardrobe';

export const PROFILE_VERSION = 1;
export const bodies = lemurianLooks.map(l => ({id: l.id, label: l.label})) as readonly {id: LookId; label: string}[];

type Swatch = readonly [id: string, label: string, hex: string | null];
/** `null` keeps the colour the licensed model was painted with. */
export const skinTones: readonly Swatch[] = [
  ['modelled', 'As modelled', null], ['porcelain', 'Porcelain', '#f1d3c2'], ['rose', 'Rose', '#e3b49e'], ['honey', 'Honey', '#d39c72'],
  ['olive', 'Olive', '#b98a60'], ['amber', 'Amber', '#a26a42'], ['umber', 'Umber', '#7a4a2c'], ['ebony', 'Ebony', '#5a3826'],
];
export const hairColors: readonly Swatch[] = [
  ['modelled', 'As modelled', null], ['black', 'Black', '#16110e'], ['espresso', 'Espresso', '#3a2418'], ['chestnut', 'Chestnut', '#6b3b22'],
  ['copper', 'Copper', '#a2502a'], ['honey', 'Honey blonde', '#c08e52'], ['flax', 'Flax', '#d9c08d'], ['silver', 'Silver', '#b9b6b0'], ['white', 'White', '#e8e4dc'],
];
export const eyeColors: readonly Swatch[] = [
  ['modelled', 'As modelled', null], ['brown', 'Brown', '#5a3a22'], ['hazel', 'Hazel', '#8a6a35'], ['green', 'Green', '#4f7046'],
  ['blue', 'Blue', '#3f6c8f'], ['grey', 'Grey', '#727a80'], ['amber', 'Amber', '#a8742a'],
];
/** Personal colour: the traveler's own accent. It dyes the under-layer and trims accessories. */
export const personalColors: readonly Swatch[] = [
  ['undyed', 'Undyed', null], ['sage', 'Sage', '#7d9a78'], ['ocean', 'Ocean', '#3f7f8f'], ['sky', 'Sky', '#7fa9c9'], ['lavender', 'Lavender', '#9b8bbd'],
  ['rose', 'Rose', '#c98a8f'], ['saffron', 'Saffron', '#d9a23f'], ['terracotta', 'Terracotta', '#b8653f'], ['forest', 'Forest', '#3f5f3f'], ['gold', 'Soft gold', '#c9a95c'],
];
/** Approved clothing: natural-dye palettes on the approved linen garments. No brand, regalia or ceremony. */
export const outfits = [
  {id: 'natural', label: 'Natural linen', note: 'Undyed oat and sage, as woven', top: null, bottom: null},
  {id: 'steward', label: 'Earth steward', note: 'Moss tunic, walnut trousers', top: '#6f7f52', bottom: '#5e4632'},
  {id: 'temple', label: 'Sanctuary white', note: 'Bleached linen for gatherings', top: '#efe9dc', bottom: '#e2dac8'},
  {id: 'dusk', label: 'Dusk indigo', note: 'Indigo-dyed tunic, clay trousers', top: '#3f4c70', bottom: '#6a5240'},
  {id: 'ocean', label: 'Ocean', note: 'Sea-blue tunic, sand trousers', top: '#3f7286', bottom: '#b7a684'},
  {id: 'ember', label: 'Ember', note: 'Madder-red tunic, charcoal trousers', top: '#9c4a36', bottom: '#3d3a38'},
] as const;
export type OutfitId = typeof outfits[number]['id'];
export const hairStyles = [
  {id: 'natural', label: 'As modelled'},
  {id: 'tied', label: 'Tied back'},
  {id: 'wrapped', label: 'Linen wrap'},
] as const;
export type HairStyle = typeof hairStyles[number]['id'];
/** Styles the licensed hair geometry can carry. The masculine body's modelled hair is too full for a tie or a wrap
 * without covering the face, so it keeps its own style; new hair geometry would be a separate licensed asset. */
export function hairStylesFor(body: LookId): readonly HairStyle[] { return body === 'feminine' ? ['natural', 'tied', 'wrapped'] : ['natural']; }
export const expressions = [
  {id: 'calm', label: 'Calm'},
  {id: 'warm', label: 'Warm smile'},
  {id: 'bright', label: 'Bright'},
] as const;
export type Expression = typeof expressions[number]['id'];
/** Original procedural accessories (not the owner's jewellery, which awaits redistribution approval). */
export const accessories = [
  {id: 'pendant', label: 'Seed pendant'},
  {id: 'headband', label: 'Woven headband'},
  {id: 'scarf', label: 'Linen scarf'},
] as const;
export type AccessoryId = typeof accessories[number]['id'];
export type Slot = 'rightHand' | 'leftHand' | 'back' | 'hip';
/** Starter inventory: every item is free, needs no account, wallet or purchase, and is never a token. */
export const inventory = [
  {id: 'staff', label: 'Walking staff', slot: 'rightHand' as Slot},
  {id: 'lantern', label: 'Lantern', slot: 'leftHand' as Slot},
  {id: 'journal', label: 'Field journal', slot: 'leftHand' as Slot},
  {id: 'satchel', label: 'Satchel', slot: 'back' as Slot},
  {id: 'pouch', label: 'Seed pouch', slot: 'hip' as Slot},
] as const;
export type ItemId = typeof inventory[number]['id'];
export const slots: readonly Slot[] = ['rightHand', 'leftHand', 'back', 'hip'];
export const aspirationPaths = [
  {id: 'earth', label: 'Earth steward', description: 'Care for land, water and living systems'},
  {id: 'community', label: 'Community builder', description: 'Build trust, collaboration and wellbeing'},
  {id: 'creative', label: 'Creative catalyst', description: 'Share art, ideas and learning'},
  {id: 'technology', label: 'Conscious technologist', description: 'Build tools that serve life'},
] as const;
export type AspirationPath = typeof aspirationPaths[number]['id'];

export type CharacterProfile = {
  v: 1;
  name: string;
  body: LookId;
  skin: string; hair: string; eyes: string;
  hairStyle: HairStyle; expression: Expression;
  outfit: OutfitId; personal: string;
  accessories: AccessoryId[];
  equipment: Partial<Record<Slot, ItemId>>;
  /** The traveler's intention. Never progress, never verified, never rewarded. */
  aspiration: {path: AspirationPath; intention: string};
};

export const defaultProfile: CharacterProfile = {
  v: 1, name: '', body: 'feminine', skin: 'modelled', hair: 'modelled', eyes: 'modelled', hairStyle: 'natural', expression: 'calm',
  outfit: 'natural', personal: 'undyed', accessories: [], equipment: {}, aspiration: {path: 'earth', intention: ''},
};

/** Six complete starting characters: pick one and walk in, or keep customizing. */
export const presets: readonly {id: string; label: string; profile: Omit<CharacterProfile, 'v' | 'name' | 'aspiration'>}[] = [
  {id: 'wayfarer', label: 'Wayfarer', profile: {body: 'feminine', skin: 'honey', hair: 'chestnut', eyes: 'hazel', hairStyle: 'natural', expression: 'warm', outfit: 'natural', personal: 'sage', accessories: ['scarf'], equipment: {rightHand: 'staff', back: 'satchel'}}},
  {id: 'gardener', label: 'Gardener', profile: {body: 'masculine', skin: 'amber', hair: 'black', eyes: 'brown', hairStyle: 'natural', expression: 'warm', outfit: 'steward', personal: 'saffron', accessories: [], equipment: {hip: 'pouch', back: 'satchel'}}},
  {id: 'keeper', label: 'Lantern keeper', profile: {body: 'feminine', skin: 'umber', hair: 'black', eyes: 'brown', hairStyle: 'wrapped', expression: 'calm', outfit: 'dusk', personal: 'gold', accessories: ['pendant'], equipment: {leftHand: 'lantern'}}},
  {id: 'scribe', label: 'Scribe', profile: {body: 'masculine', skin: 'porcelain', hair: 'copper', eyes: 'green', hairStyle: 'natural', expression: 'calm', outfit: 'ocean', personal: 'sky', accessories: ['headband'], equipment: {leftHand: 'journal', hip: 'pouch'}}},
  {id: 'elder', label: 'Elder', profile: {body: 'feminine', skin: 'rose', hair: 'silver', eyes: 'blue', hairStyle: 'tied', expression: 'bright', outfit: 'temple', personal: 'lavender', accessories: ['pendant', 'scarf'], equipment: {rightHand: 'staff'}}},
  {id: 'maker', label: 'Maker', profile: {body: 'masculine', skin: 'ebony', hair: 'espresso', eyes: 'amber', hairStyle: 'natural', expression: 'bright', outfit: 'ember', personal: 'terracotta', accessories: ['scarf'], equipment: {back: 'satchel'}}},
];

const has = <T extends readonly {id: string}[]>(list: T, v: unknown): v is T[number]['id'] => typeof v === 'string' && list.some(x => x.id === v);
const swatch = (list: readonly Swatch[], v: unknown) => typeof v === 'string' && list.some(([id]) => id === v);
const record = (v: unknown): Record<string, unknown> => v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {};
export const hex = (list: readonly Swatch[], id: string) => list.find(([k]) => k === id)?.[2] ?? null;
export const itemSlot = (id: ItemId): Slot => inventory.find(i => i.id === id)!.slot;

export function cleanName(v: unknown): string {
  // Display name only: letters, numbers, spaces and simple punctuation, at most 40 characters.
  return typeof v === 'string' ? v.normalize('NFC').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40) : '';
}

/** Accept any stored or incoming value; unknown fields are dropped and invalid ones fall back to defaults. */
export function normalizeProfile(input: unknown): CharacterProfile {
  const v = record(input), a = record(v.aspiration), eq = record(v.equipment);
  const equipment: CharacterProfile['equipment'] = {};
  for (const slot of slots) { const item = eq[slot]; if (has(inventory, item) && itemSlot(item) === slot) equipment[slot] = item; }
  const accessoryList = Array.isArray(v.accessories) ? [...new Set(v.accessories.filter((x): x is AccessoryId => has(accessories, x)))] : [];
  const profile: CharacterProfile = {
    v: 1,
    name: cleanName(v.name),
    body: has(bodies, v.body) ? v.body : defaultProfile.body,
    skin: swatch(skinTones, v.skin) ? v.skin as string : 'modelled',
    hair: swatch(hairColors, v.hair) ? v.hair as string : 'modelled',
    eyes: swatch(eyeColors, v.eyes) ? v.eyes as string : 'modelled',
    hairStyle: has(hairStyles, v.hairStyle) ? v.hairStyle : 'natural',
    expression: has(expressions, v.expression) ? v.expression : 'calm',
    outfit: has(outfits, v.outfit) ? v.outfit : 'natural',
    personal: swatch(personalColors, v.personal) ? v.personal as string : 'undyed',
    accessories: accessoryList,
    equipment,
    aspiration: {path: has(aspirationPaths, a.path) ? a.path : 'earth', intention: typeof a.intention === 'string' ? a.intention.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 140) : ''},
  };
  return reconcile(profile);
}

/** One rule set for combinations: a linen wrap covers the head, so the headband comes off. */
export function reconcile(p: CharacterProfile): CharacterProfile {
  let out = hairStylesFor(p.body).includes(p.hairStyle) ? p : {...p, hairStyle: 'natural' as HairStyle};
  if (out.hairStyle === 'wrapped' && out.accessories.includes('headband')) out = {...out, accessories: out.accessories.filter(x => x !== 'headband')};
  return out;
}

export function applyPreset(current: CharacterProfile, id: string): CharacterProfile {
  const preset = presets.find(p => p.id === id);
  return preset ? normalizeProfile({...current, ...preset.profile, accessories: [...preset.profile.accessories], equipment: {...preset.profile.equipment}}) : current;
}

/** Equip an item into its slot, replacing whatever held that slot. */
export function equip(p: CharacterProfile, item: ItemId): CharacterProfile {
  return {...p, equipment: {...p.equipment, [itemSlot(item)]: item}};
}
/** Withdraw an item: it leaves the body and the inventory keeps it. */
export function withdraw(p: CharacterProfile, item: ItemId): CharacterProfile {
  const equipment = {...p.equipment};
  for (const slot of slots) if (equipment[slot] === item) delete equipment[slot];
  return {...p, equipment};
}
export function withdrawAll(p: CharacterProfile): CharacterProfile { return {...p, equipment: {}}; }
export const equippedItems = (p: CharacterProfile): ItemId[] => slots.map(s => p.equipment[s]).filter((x): x is ItemId => Boolean(x));

export function toggleAccessory(p: CharacterProfile, id: AccessoryId): CharacterProfile {
  const on = p.accessories.includes(id);
  const next = {...p, accessories: on ? p.accessories.filter(x => x !== id) : [...p.accessories, id]};
  // Choosing the headband while wrapped unwraps the hair: the newest choice wins, nothing is silently ignored.
  return !on && id === 'headband' && p.hairStyle === 'wrapped' ? {...next, hairStyle: 'natural'} : reconcile(next);
}

/** Held items are put away while the hands are busy (sitting, meditating, dancing, heart greeting). */
export function handsBusy(clip: string): boolean {
  return /^(sit|meditation|dance|heartgreeting)$/i.test(clip);
}

/** Cross-fade seconds between clips: short for gait changes, longer for settling into stillness. */
export function transitionSeconds(from: string, to: string): number {
  const f = from.toLowerCase(), t = to.toLowerCase();
  if (!f || f === t) return 0;
  const gait = (c: string) => c === 'walk' || c === 'run';
  if (gait(f) && gait(t)) return 0.3;
  if ((f === 'idle' && gait(t)) || (gait(f) && t === 'idle')) return 0.25;
  if (t === 'sit' || t === 'meditation' || f === 'sit' || f === 'meditation') return 0.5;
  if (t === 'blink' || t === 'smile') return 0.12;
  return 0.2;
}

/** Walk and run share the gait cycle: entering one at the other's phase keeps the feet planted. */
export function phaseMatchedTime(fromTime: number, fromDuration: number, toDuration: number): number {
  if (!(fromDuration > 0) || !(toDuration > 0) || !Number.isFinite(fromTime)) return 0;
  return ((fromTime % fromDuration) / fromDuration) * toDuration;
}

// ---- Worlds -------------------------------------------------------------------------------------------------------
export type WorldRules = {id: string; label: string; colours: boolean; accessories: boolean; equipment: boolean; note: string};
const allowAll = (id: string, label: string): WorldRules => ({id, label, colours: true, accessories: true, equipment: true, note: ''});
/** Which parts of the character each world shows. A world that cannot show something withdraws it and says so. */
export function worldRules(pathname: string, xr = false): WorldRules {
  if (xr) return {id: 'xr', label: 'AR / VR', colours: true, accessories: true, equipment: false, note: 'Held items are put away in AR and VR so your hands stay free for controllers.'};
  if (pathname.startsWith('/sanctuary')) return allowAll('sanctuary', 'Lemurian Sanctuary');
  if (pathname.startsWith('/portal')) return allowAll('portal', 'World Portal and village');
  if (pathname.startsWith('/worlds')) return allowAll('worlds', 'Seven worlds and Future Earth');
  if (pathname.startsWith('/builder') || pathname.startsWith('/build-future-earth') || pathname.startsWith('/world-builder')) return allowAll('builder', 'World builder');
  if (pathname.startsWith('/avatar')) return allowAll('studio', 'Character studio');
  return allowAll('other', 'Lemuria');
}
export const worldCatalogue: readonly {path: string; label: string; summary: string}[] = [
  {path: '/sanctuary', label: 'Lemurian Sanctuary', summary: 'Gardens, temple and village. The first journey starts here.'},
  {path: '/portal', label: 'World Portal', summary: 'Arrival plaza and doors to every world.'},
  {path: '/worlds', label: 'Seven worlds', summary: 'Walk the seven Lemuria worlds.'},
];

/** What a world actually renders, plus the parts it had to withdraw. */
export function profileForWorld(p: CharacterProfile, rules: WorldRules): {profile: CharacterProfile; withdrawn: string[]} {
  const withdrawn: string[] = [];
  let out = p;
  if (!rules.equipment && equippedItems(p).length) { withdrawn.push(...equippedItems(p)); out = withdrawAll(out); }
  if (!rules.accessories && p.accessories.length) { withdrawn.push(...p.accessories); out = {...out, accessories: []}; }
  if (!rules.colours) out = {...out, skin: 'modelled', hair: 'modelled', eyes: 'modelled', outfit: 'natural', personal: 'undyed'};
  return {profile: out, withdrawn};
}

/** A short stable signature of what is rendered, published on the canvas for acceptance checks. */
export function appearanceSignature(p: CharacterProfile): string {
  return [p.body, p.skin, p.hair, p.eyes, p.hairStyle, p.expression, p.outfit, p.personal, [...p.accessories].sort().join('+') || '-', equippedItems(p).join('+') || '-'].join('|');
}

// ---- Storage and consent ------------------------------------------------------------------------------------------
export type Scope = {kind: 'guest'} | {kind: 'account'; uid: string};
export const scopeFor = (uid: string | null | undefined): Scope => uid ? {kind: 'account', uid} : {kind: 'guest'};
export const consentGroups = [
  {id: 'appearance', label: 'Name and appearance', fields: ['name', 'body', 'skin', 'hair', 'eyes', 'hairStyle', 'expression', 'outfit', 'personal', 'accessories'] as const},
  {id: 'equipment', label: 'Equipped items', fields: ['equipment'] as const},
  {id: 'aspiration', label: 'Higher Self aspiration', fields: ['aspiration'] as const},
] as const;
export type ConsentGroup = typeof consentGroups[number]['id'];
export type Consent = {groups: ConsentGroup[]; at: string};
type StoreLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export const GUEST_KEY = 'lemuria-character-v1:guest';
export const accountKey = (uid: string) => 'lemuria-character-v1:account:' + uid;
export const storageKey = (s: Scope) => s.kind === 'guest' ? GUEST_KEY : accountKey(s.uid);

/** Only the consented fields. Nothing else is copied, so a refused group cannot be stored by accident. */
export function consentedFields(p: CharacterProfile, groups: readonly ConsentGroup[]): Partial<CharacterProfile> {
  const out: Record<string, unknown> = {};
  for (const g of consentGroups) if (groups.includes(g.id)) for (const f of g.fields) out[f] = structuredClone(p[f]);
  return out as Partial<CharacterProfile>;
}
const validGroups = (v: unknown): ConsentGroup[] => Array.isArray(v) ? consentGroups.map(g => g.id).filter(id => v.includes(id)) : [];

export type Saved = {profile: CharacterProfile; consent: Consent | null; stored: Partial<CharacterProfile>};

/** Guest: the whole character, on this device only. Account: only the consented groups, with the consent record. */
export function saveCharacter(store: StoreLike, scope: Scope, p: CharacterProfile, consent?: Consent | null): Saved {
  if (scope.kind === 'guest') {
    const stored = normalizeProfile(p);
    store.setItem(GUEST_KEY, JSON.stringify({v: PROFILE_VERSION, profile: stored}));
    return {profile: stored, consent: null, stored};
  }
  const groups = validGroups(consent?.groups);
  if (!consent || !groups.length) throw Error('Choose what to save to your account first.');
  const stored = consentedFields(normalizeProfile(p), groups);
  const record = {v: PROFILE_VERSION, uid: scope.uid, consent: {groups, at: consent.at}, profile: stored};
  store.setItem(accountKey(scope.uid), JSON.stringify(record));
  return {profile: normalizeProfile({...defaultProfile, ...stored}), consent: record.consent, stored};
}

/** Restore exactly what this scope stored. An account never sees the guest's character, and vice versa. */
export function restoreCharacter(store: StoreLike, scope: Scope): Saved | null {
  let raw: unknown;
  try { raw = JSON.parse(store.getItem(storageKey(scope)) ?? 'null'); } catch { return null; }
  const r = record(raw);
  if (r.v !== PROFILE_VERSION) return null;
  if (scope.kind === 'guest') { const profile = normalizeProfile(r.profile); return {profile, consent: null, stored: profile}; }
  if (r.uid !== scope.uid) return null; // a record under the wrong key is never trusted
  const c = record(r.consent), groups = validGroups(c.groups);
  if (!groups.length || typeof c.at !== 'string') return null;
  const stored = consentedFields(normalizeProfile({...defaultProfile, ...record(r.profile)}), groups);
  return {profile: normalizeProfile({...defaultProfile, ...stored}), consent: {groups, at: c.at}, stored};
}

export function forgetCharacter(store: StoreLike, scope: Scope) { store.removeItem(storageKey(scope)); }

// ---- Playground character card (session only) ---------------------------------------------------------------------
const nearest = (list: readonly Swatch[], color: unknown): string | null => {
  if (typeof color !== 'string' || !/^#[0-9a-f]{6}$/i.test(color)) return null;
  const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const target = rgb(color);
  let best: string | null = null, bestD = Infinity;
  for (const [id, , h] of list) { if (!h) continue; const d = rgb(h).reduce((s, x, i) => s + (x - target[i]) ** 2, 0); if (d < bestD) { bestD = d; best = id; } }
  return best;
};
/** The Playground v1 card is untrusted appearance input: colours snap to the approved swatches, items to the starter
 * inventory. The result is a session overlay and is never written to storage. */
export function profileFromCard(card: {body: LookId; colors: {skin: string; hair: string; outfit: string; eyes: string | null}; outfit: string | null; items: string[]}, base: CharacterProfile): CharacterProfile {
  const outfitByColour = outfits.filter(o => o.top).map(o => [o.id, '', o.top] as const);
  let p: CharacterProfile = {...base, body: card.body, skin: nearest(skinTones, card.colors.skin) ?? base.skin, hair: nearest(hairColors, card.colors.hair) ?? base.hair,
    eyes: card.colors.eyes ? nearest(eyeColors, card.colors.eyes) ?? base.eyes : base.eyes,
    outfit: (has(outfits, card.outfit) ? card.outfit : nearest(outfitByColour, card.colors.outfit) as OutfitId | null) ?? base.outfit, equipment: {}};
  for (const item of card.items) if (has(inventory, item)) p = equip(p, item);
  return normalizeProfile(p);
}
