// Regenerative design review for World Builder layouts.
// Transparent rules of thumb for a concept layout (local metres, not a real site). They help
// players and collaborators discuss a design; they are not engineering, ecology or impact results.
import {validateDraft, type Draft, type Kind, type Piece} from './world-builder';
import catalog from '../game/mission-titles.v3.json';

export type DesignCheck = {id: string; label: string; pass: boolean; detail: string};

const dist = (a: Piece, b: Piece) => Math.hypot(a.x - b.x, a.z - b.z);
const radius = (p: Piece) => 2.13 * p.scale; // matches world-footprints default circle
const nearest = (p: Piece, others: Piece[]) => others.reduce((n, o) => Math.min(n, dist(p, o)), Infinity);

export const rules = {gardenWalk: 14, waterReach: 16, centralRadius: 9, clearance: 1.2, homesPerGarden: 2} as const;

export function reviewLayout(d: Draft): DesignCheck[] {
  if (!validateDraft(d)) throw Error('Invalid concept layout');
  const of = (k: Kind) => d.pieces.filter((p) => p.kind === k);
  const homes = of('home'), gardens = of('garden'), water = of('water'), learning = of('learning'), temples = of('temple');
  const checks: DesignCheck[] = [];

  const farHomes = homes.filter((h) => nearest(h, gardens) > rules.gardenWalk);
  checks.push({
    id: 'food', label: 'Food within walking distance',
    pass: gardens.length > 0 && farHomes.length === 0,
    detail: gardens.length === 0 ? 'Add at least one garden.' : farHomes.length ? `${farHomes.length} home(s) are more than ${rules.gardenWalk} m from a garden.` : `Every home is within ${rules.gardenWalk} m of a garden.`,
  });

  const dryGardens = gardens.filter((g) => nearest(g, water) > rules.waterReach);
  checks.push({
    id: 'water', label: 'Gardens connected to water',
    pass: water.length > 0 && dryGardens.length === 0,
    detail: water.length === 0 ? 'Add a water feature for catchment and irrigation planning.' : dryGardens.length ? `${dryGardens.length} garden(s) are more than ${rules.waterReach} m from water.` : 'Every garden is near a water feature.',
  });

  checks.push({
    id: 'learning', label: 'Shared learning space',
    pass: learning.length > 0,
    detail: learning.length ? `${learning.length} learning space(s).` : 'Add a House of Wisdom or learning pavilion.',
  });

  const cx = d.pieces.reduce((n, p) => n + p.x, 0) / Math.max(1, d.pieces.length);
  const cz = d.pieces.reduce((n, p) => n + p.z, 0) / Math.max(1, d.pieces.length);
  const gathering = [...temples, ...learning].filter((p) => Math.hypot(p.x - cx, p.z - cz) <= rules.centralRadius);
  checks.push({
    id: 'gathering', label: 'Central gathering place',
    pass: gathering.length > 0,
    detail: gathering.length ? 'A temple or learning space sits near the centre.' : `Place a temple or learning space within ${rules.centralRadius} m of the layout centre.`,
  });

  const tight: string[] = [];
  for (let i = 0; i < d.pieces.length; i++)
    for (let j = i + 1; j < d.pieces.length; j++) {
      const a = d.pieces[i], b = d.pieces[j];
      if (dist(a, b) < radius(a) + radius(b) + rules.clearance) tight.push(a.id + ' / ' + b.id);
    }
  checks.push({
    id: 'paths', label: 'Walkable clearance between buildings',
    pass: tight.length === 0,
    detail: tight.length ? `Too close for a ${rules.clearance} m path: ${tight.slice(0, 3).join(', ')}${tight.length > 3 ? ` and ${tight.length - 3} more` : ''}.` : `At least ${rules.clearance} m of path between all pieces.`,
  });

  checks.push({
    id: 'balance', label: 'Homes balanced with food growing',
    pass: homes.length <= Math.max(1, gardens.length) * rules.homesPerGarden,
    detail: `${homes.length} home(s), ${gardens.length} garden(s); aim for at most ${rules.homesPerGarden} homes per garden.`,
  });
  return checks;
}

/** Physical missions from the 200-mission catalog that would help turn each piece type into reality. */
export const kindMissions: Record<Kind, string[]> = {
  garden: ['soil-01', 'soil-11', 'soil-19'],
  water: ['water-01', 'water-19', 'land-12'],
  home: ['land-10', 'land-13', 'energy-01'],
  learning: ['education-11', 'education-20'],
  temple: ['community-01', 'community-11'],
};

export function missionPlan(d: Draft) {
  if (!validateDraft(d)) throw Error('Invalid concept layout');
  const kinds = [...new Set(d.pieces.map((p) => p.kind))];
  return kinds.map((kind) => ({
    kind,
    pieces: d.pieces.filter((p) => p.kind === kind).length,
    missions: kindMissions[kind].map((id) => {
      const m = catalog.missions.find((x) => x.id === id && x.version === 1);
      if (!m) throw Error('Unknown mission ' + id);
      return {id: m.id, version: m.version, title: m.title, status: 'draft in catalog v3'};
    }),
  }));
}

export function designScore(checks: DesignCheck[]) {
  return {passed: checks.filter((c) => c.pass).length, total: checks.length};
}
