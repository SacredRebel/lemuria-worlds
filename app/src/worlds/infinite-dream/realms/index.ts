import {hub} from './hub'; import {mushroomForest} from './mushroom'; import {unicornValley} from './unicorn'; import {fractalKingdom} from './fractal'; import {visionaryJungle} from './jungle'; import {crystalDimension} from './crystal'; import {fairyTale} from './fairytale'; import {cosmicTemple} from './temple';
import type {RealmDef, RealmId} from './types';
export const REALMS: Record<RealmId, RealmDef> = {hub, mushroom: mushroomForest, unicorn: unicornValley, fractal: fractalKingdom, jungle: visionaryJungle, crystal: crystalDimension, fairytale: fairyTale, temple: cosmicTemple};
export const ORDER: RealmId[] = ['mushroom', 'unicorn', 'fractal', 'jungle', 'crystal', 'fairytale', 'temple'];
export * from './types';
