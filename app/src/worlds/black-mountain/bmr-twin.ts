// Black Mountain Ranch conceptual digital twin.
// Joins the masterplan programme, the procedural 3D world, the World Builder concept template and
// the mission catalog. It is not surveyed, georeferenced, acquired, entitled or open for site visits.
import masterplan from './data/bmr-masterplan.v1.json';
import futureEarth from '../future-earth/data/future-earth-world.v1.json';
import titles from '../../game/mission-titles.v3.json';
import {worldTemplates} from '../../builder/world-templates';
import {cleanDraft} from '../../builder/world-builder';
import {onSiteAllowed, permissionNotice} from '../../shared/land-permissions';

export const twinSiteId = 'black-mountain-ranch';

export const provenance = {
  status: masterplan.status,
  worldStatus: futureEarth.status,
  coordinateSystem: futureEarth.coordinateSystem,
  disclaimer: masterplan.disclaimer,
  sources: masterplan.sources.map((s) => ({id: s.id, title: s.title})),
  dataLayersRequired: masterplan.layers.filter((l) => l.status === 'source_required').map((l) => l.title),
};

export type TwinMission = {id: string; version: number; title: string; status: string; remote: boolean; onSite: 'blocked_no_permission' | 'allowed_with_permission'};
export type TwinZone = {id: string; title: string; theme: string; phases: number[]; description: string; missions: TwinMission[]};

function twinMission(id: string): TwinMission {
  const m = titles.missions.find((x) => x.id === id && x.version === 1);
  if (!m) throw Error('Unknown mission ' + id);
  return {
    id: m.id, version: m.version, title: m.title, status: 'draft in catalog v3',
    remote: m.regionScope !== 'local',
    onSite: onSiteAllowed(twinSiteId) ? 'allowed_with_permission' : 'blocked_no_permission',
  };
}

export const twinZones: TwinZone[] = masterplan.zones.map((z) => ({
  id: z.id, title: z.title, theme: z.theme, phases: z.phases, description: z.description,
  missions: z.missions.map(twinMission),
}));

export const twinPhases = masterplan.phases.map((p) => ({id: p.id, number: p.number, title: p.title, summary: p.summary, gate: p.gate, timing: p.timing}));

export function zonesInPhase(phase: number) {
  return twinZones.filter((z) => z.phases.includes(phase));
}

/** The editable concept layout members can open in the World Builder and remix collaboratively. */
export function twinLayout() {
  const t = worldTemplates.find((x) => x.id === 'black-mountain');
  if (!t) throw Error('Black Mountain concept template missing');
  return cleanDraft(t.layout);
}

export const twinLinks = {
  walk: '/worlds/black-mountain',
  edit: '/builder?template=black-mountain',
  walkInBuilder: '/builder?template=black-mountain&mode=walk',
  design: '/builder?template=black-mountain',
};

/** What a member can do for a zone today: learn and do remote missions; on-site work only with written permission. */
export function zoneParticipation(zone: TwinZone) {
  const remote = zone.missions.filter((m) => m.remote);
  return {
    learnVirtually: true,
    remoteMissions: remote,
    onSiteAllowed: onSiteAllowed(twinSiteId),
    notice: permissionNotice(twinSiteId),
  };
}
