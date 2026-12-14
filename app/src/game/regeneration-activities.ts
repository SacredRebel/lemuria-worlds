// Educational simulations for the remaining regenerative domains.
// Same contract as world-activities.ts: no verified XP, funds, land access or physical completion.
import type {Activity, Round} from './world-activities';

const q = (prompt: string, choices: [string, string, boolean][]): Round => ({
  prompt,
  choices: choices.map(([label, feedback, correct]) => ({label, feedback, correct})),
});

export const regenerationActivities: Activity[] = [
  {
    id: 'restore',
    portalId: 'black-mountain-ranch',
    title: 'Plan an ecological restoration',
    theme: 'Ecological restoration',
    objective: 'Learn how habitat restoration starts with a native species baseline and is shown by monitored survival.',
    missionId: 'biodiversity-01',
    missionTitle: 'Record native species',
    rounds: [
      q('A degraded hillside needs help. What is the first step?', [
        ['Record which native species are already present', 'A species baseline shows what the site supports before anything changes.', true],
        ['Clear everything and start fresh', 'Clearing destroys existing habitat and seed banks; never act without a plan and permission.', false],
        ['Plant whatever grows fastest', 'Fast-growing plants can be invasive; choose species suited to the site.', false],
      ]),
      q('Invasive plants are spreading. What is the responsible response?', [
        ['Pull them all today on your own', 'Removal needs the landholder, correct identification and safe methods.', false],
        ['Join an authorized removal led by the land steward', 'Authorized, supervised work protects people, soil and native plants.', true],
        ['Spray an unapproved herbicide', 'Only approved methods applied by qualified people should be considered.', false],
      ]),
      q('Native plants went in last season. How is restoration shown?', [
        ['Count planted seedlings as restored habitat', 'Planting is an output; survival must be observed later.', false],
        ['Monitor survival at a defined follow-up date and submit evidence for review', 'Repeat observations and independent review establish real outcomes.', true],
        ['Declare the hillside restored in the virtual world', 'A virtual change never proves physical restoration.', false],
      ]),
    ],
  },
  {
    id: 'build',
    portalId: 'future-earth',
    title: 'Design a regenerative building',
    theme: 'Architectural construction',
    objective: 'Learn how regenerative buildings are designed with site, climate and material choices that can be checked.',
    missionId: 'land-13',
    missionTitle: 'Compare passive design strategies',
    rounds: [
      q('You are designing a small home for a hot, dry climate. Where do you start?', [
        ['Orientation, shade and natural ventilation', 'Passive design reduces energy demand before any equipment is added.', true],
        ['The largest possible glass walls facing the afternoon sun', 'Unshaded west glazing overheats homes in hot climates.', false],
        ['Copy a design from a different climate', 'Designs must respond to local climate and site.', false],
      ]),
      q('Which materials fit a regenerative approach?', [
        ['Whatever is cheapest to ship from far away', 'Transport and embodied carbon matter.', false],
        ['Locally suitable, low-embodied-carbon materials checked by a qualified professional', 'Local materials can work well when structural and code review confirm suitability.', true],
        ['Untested materials with no code pathway', 'Real buildings need materials that can be approved.', false],
      ]),
      q('Your concept is ready. What makes it buildable in the real world?', [
        ['Exporting the 3D model as a construction drawing', 'A concept model is not engineering or construction documentation.', false],
        ['Licensed design review, permits, landholder consent and funding', 'Construction follows professional review and legal approvals.', true],
        ['Starting work because the community liked it', 'Support is valuable, but it does not replace permits or consent.', false],
      ]),
    ],
  },
  {
    id: 'design',
    portalId: 'community-design',
    title: 'Lay out a walkable community',
    theme: 'Community design',
    objective: 'Learn how a walkable regenerative community is laid out around people, water and shared space.',
    missionId: 'land-09',
    missionTitle: 'Prepare a site accessibility concept',
    rounds: [
      q('Where should shared gardens sit in a new community?', [
        ['Close to homes and a water source', 'Short walks and nearby water make gardens easier to tend.', true],
        ['As far from homes as possible', 'Distant gardens are visited less and need more transport.', false],
        ['Wherever is left over after buildings', 'Food and water systems should shape the layout from the start.', false],
      ]),
      q('How do you make the layout work for everyone?', [
        ['Steps everywhere for a dramatic look', 'Steps can exclude wheelchair users and people with prams.', false],
        ['Level, connected paths and seating that are reviewed for accessibility', 'Accessible routes let every resident reach shared spaces.', true],
        ['Decide alone and announce it', 'Community design works best with residents and reviewers involved.', false],
      ]),
      q('The group agrees on a concept. What is its status?', [
        ['An approved development plan', 'Agreement on a concept is not a site plan or approval.', false],
        ['A shared concept to research, survey and take through approvals', 'Concepts guide research; surveys and approvals decide what can be built.', true],
        ['Permission to build on any land you choose', 'Land access always needs the landholder\'s written consent.', false],
      ]),
    ],
  },
];

export function regenerationActivity(id: string) {
  return regenerationActivities.find((a) => a.id === id);
}
