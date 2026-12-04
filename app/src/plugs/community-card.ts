// Plug 2 — Lemuria's community card (the door Playground's globe opens).
import card from '../../../community/lemuria.card.json';

export type CommunityCard = typeof card;
export const lemuriaCard: CommunityCard = card;
/** The card's website and onboarding stay on lemuria.life. */
export function cardLinks(c: CommunityCard = lemuriaCard) {
  return {website: /^https:\/\//.test(c.url) ? c.url : 'https://lemuria.life', status: c.status};
}
