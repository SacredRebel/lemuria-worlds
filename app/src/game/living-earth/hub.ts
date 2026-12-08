// Living Earth (V17): the ten activities, and where each one lives.
// Four already existed and are reused as they are (garden, House of Wisdom lessons, explorer journal, field
// preparation checklist); six are design activities on the shared grid. Statuses are practice state only.
import {plots} from '../garden-challenge';
import type {Campaign} from '../sanctuary-campaign';
import {designStatus, type LivingEarthSave} from './progress';
import {CARDS_GOAL, cardIds, landmarkIds} from './knowledge';

export type Status = 'new' | 'started' | 'complete';
export type Entry = {
  n: number; id: string; title: string; blurb: string; minutes: string;
  /** design: a grid activity here. route: an existing activity elsewhere in Lemuria. panel: a panel on this page. */
  kind: 'design' | 'route' | 'panel';
  to?: string;
};

export const entries: Entry[] = [
  {n: 1, id: 'garden', title: 'Restore a virtual garden', blurb: 'Seed and water three plots in the World Portal courtyard, then finish the garden lesson.', minutes: '5 min', kind: 'route', to: '/portal'},
  {n: 2, id: 'watershed', title: 'Explore a watershed', blurb: 'Follow rain downhill, then slow, spread and sink it before it reaches the creek.', minutes: '5–10 min', kind: 'design'},
  {n: 3, id: 'knowledge', title: 'Discover environmental knowledge', blurb: 'Collect knowledge cards by finding good patterns in any activity.', minutes: 'Ongoing', kind: 'panel'},
  {n: 4, id: 'habitat', title: 'Design a small habitat', blurb: 'Give wildlife water, shelter and a corridor across a meadow.', minutes: '8–12 min', kind: 'design'},
  {n: 5, id: 'gathering', title: 'Restore a village gathering space', blurb: 'Clear the rubble and make a shaded, step-free circle.', minutes: '8–12 min', kind: 'design'},
  {n: 6, id: 'home', title: 'Assemble a sustainable home', blurb: 'Site a small home for sun, shade, water and soil — as a concept.', minutes: '8–12 min', kind: 'design'},
  {n: 7, id: 'creative', title: 'Creative learning challenge', blurb: 'Answer an open brief your own way. Every land brings a new brief.', minutes: '5–15 min', kind: 'design'},
  {n: 8, id: 'landmarks', title: 'Discover hidden landmarks', blurb: 'Each design land hides one landmark. Look closely to find all six.', minutes: 'Ongoing', kind: 'panel'},
  {n: 9, id: 'food-forest', title: 'Develop your food forest', blurb: 'Layer a forest garden that feeds you, and give it a name.', minutes: '10–15 min', kind: 'design'},
  {n: 10, id: 'prepare', title: 'Prepare a real-world contribution', blurb: 'A safety and permission checklist for a real mission. Real work is verified on Playground.', minutes: '5 min', kind: 'panel'},
];

/** The courtyard garden is complete when all three plots are restored and its lesson is finished. */
export function gardenStatus(c: Campaign | null): Status {
  if (!c) return 'new';
  const restored = plots.every(p => c.garden[p.id] === 2), lesson = c.activities.garden?.complete === true;
  if (restored && lesson) return 'complete';
  return plots.some(p => c.garden[p.id] > 0) || (c.activities.garden?.round ?? 0) > 0 ? 'started' : 'new';
}

export function entryStatus(e: Entry, save: LivingEarthSave, campaign: Campaign | null): Status {
  switch (e.id) {
    case 'garden': return gardenStatus(campaign);
    case 'knowledge': return save.cards.length >= CARDS_GOAL ? 'complete' : save.cards.length ? 'started' : 'new';
    case 'landmarks': return save.landmarks.length >= landmarkIds.length ? 'complete' : save.landmarks.length ? 'started' : 'new';
    case 'prepare': return save.prep.prepared ? 'complete' : save.prep.checks.some(Boolean) ? 'started' : 'new';
    default: return designStatus(save, e.id);
  }
}

export function progressLine(e: Entry, save: LivingEarthSave): string {
  if (e.id === 'knowledge') return save.cards.length + ' of ' + cardIds.length + ' cards (' + CARDS_GOAL + ' to complete)';
  if (e.id === 'landmarks') return save.landmarks.length + ' of ' + landmarkIds.length + ' landmarks found';
  const r = save.designs[e.id];
  if (!r) return '';
  return (r.completions ? r.completions + ' land' + (r.completions > 1 ? 's' : '') + ' finished' : r.checkpoints.length + ' goal' + (r.checkpoints.length === 1 ? '' : 's') + ' reached') + (r.mastered ? ' · mastered' : '');
}

/** The first five minutes: the watershed opens with one tap that shows the land working, then a short goal. */
export const START_HERE = 'watershed';
