// Lemuria's seven-world learning paths: each world, its learning activity and the real Playground
// missions it prepares for. Acceptance, evidence, review and verified XP happen only on Playground.
import titles from './mission-titles.v3.json';
import worldsData from '../worlds/seven-worlds/data/seven-worlds.v1.json';
import {activities, type Activity} from './world-activities';
import {regenerationActivities} from './regeneration-activities';
import {onSiteAllowed} from '../shared/land-permissions';

export type MissionRef = {id: string; version: number};
export const domains = ['gardening', 'water', 'learning', 'cooperation', 'community-design', 'restoration', 'architecture'] as const;
export type Domain = typeof domains[number];
export const domainLabels: Record<Domain, string> = {
  gardening: 'Interactive gardening',
  water: 'Water stewardship',
  learning: 'Learning',
  cooperation: 'Cooperative community work',
  'community-design': 'Community design',
  restoration: 'Ecological restoration',
  architecture: 'Architectural construction',
};

type CatalogMission = typeof titles.missions[number];
export type WorldPath = {
  worldId: string;
  worldTitle: string;
  domain: Domain;
  activityId: string;
  summary: string;
  /** Ordered from first step to most demanding. All must exist in the 200-mission catalog. */
  missions: MissionRef[];
  /** Site where the virtual world is set. On-site work there needs a written permission record. */
  siteId: string | null;
};

const ref = (id: string): MissionRef => ({id, version: 1});
const worldTitle = (id: string) => worldsData.worlds.find((w) => w.id === id)?.title ?? id;

export const worldPaths: WorldPath[] = [
  {worldId: 'living-gardens', domain: 'gardening', activityId: 'garden', siteId: null,
    summary: 'Tend virtual garden beds, then document and improve a real garden you have permission to work in.',
    missions: ['soil-01', 'soil-07', 'soil-08', 'soil-03', 'soil-19'].map(ref)},
  {worldId: 'water-sanctuary', domain: 'water', activityId: 'water', siteId: null,
    summary: 'Practise watershed observation, then record real observations from public access or permitted land.',
    missions: ['water-01', 'water-08', 'water-07', 'water-11', 'water-19'].map(ref)},
  {worldId: 'house-of-wisdom', domain: 'learning', activityId: 'wisdom', siteId: null,
    summary: 'Learn in the House of Wisdom, then create or translate approved learning resources.',
    missions: ['education-01', 'education-07', 'education-03', 'education-11', 'education-04'].map(ref)},
  {worldId: 'community-circle', domain: 'cooperation', activityId: 'community', siteId: null,
    summary: 'Organise a cooperative regeneration circle, then support a real community project with its steward.',
    missions: ['community-04', 'community-01', 'community-09', 'community-02', 'community-06'].map(ref)},
  {worldId: 'lemurian-sanctuary', domain: 'community-design', activityId: 'design', siteId: null,
    summary: 'Lay out a walkable regenerative community in the World Builder, then prepare research-backed concepts.',
    missions: ['land-09', 'land-15', 'community-19', 'land-20'].map(ref)},
  {worldId: 'black-mountain-ranch', domain: 'restoration', activityId: 'restore', siteId: 'black-mountain-ranch',
    summary: 'Explore the conceptual ranch twin, then restore habitat at a local site where you hold written permission.',
    missions: ['biodiversity-01', 'biodiversity-07', 'biodiversity-03', 'biodiversity-15', 'biodiversity-06'].map(ref)},
  {worldId: 'future-earth', domain: 'architecture', activityId: 'build', siteId: null,
    summary: 'Design regenerative buildings virtually, then research materials and passive design for real projects.',
    missions: ['land-10', 'land-13', 'land-12', 'energy-01', 'energy-05'].map(ref)},
].map((p) => ({...p, worldTitle: worldTitle(p.worldId)})) as WorldPath[];

export const allActivities: Activity[] = [...activities, ...regenerationActivities];
export function activityFor(path: WorldPath): Activity | undefined {
  return allActivities.find((a) => a.id === path.activityId);
}
export function catalogMission(r: MissionRef): CatalogMission | undefined {
  return titles.missions.find((m) => m.id === r.id && m.version === r.version);
}
export function pathFor(worldId: string) {
  return worldPaths.find((p) => p.worldId === worldId);
}


export function missionModes(path: WorldPath) {
  return path.missions.map((r) => {
    const m = catalogMission(r);
    if (!m) throw Error('Unknown mission ' + r.id);
    return {...r, title: m.title, regionScope: m.regionScope, remote: m.regionScope !== 'local', onWorldSite: path.siteId ? onSiteAllowed(path.siteId) : null};
  });
}
