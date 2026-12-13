// Three further lessons of the guided journey, on the same activity engine (world-activities.ts):
// renewable energy, creative production with Majestic Studios, and personal stewardship.
// Educational simulations only: no verified XP, funds, land access or physical completion. Each links one
// real Playground mission from the 200-mission catalog, which is accepted, evidenced and reviewed there.
import type {Activity, Round} from './world-activities';

const q = (prompt: string, choices: [string, string, boolean][]): Round => ({
  prompt,
  choices: choices.map(([label, feedback, correct]) => ({label, feedback, correct})),
});

export const stewardshipLessons: Activity[] = [
  {
    id: 'energy',
    portalId: 'wisdom-temple',
    title: 'Plan a renewable energy system',
    theme: 'Renewable energy',
    objective: 'Learn why energy planning starts with measured use and efficiency, and how a renewable system is shown to work.',
    missionId: 'energy-01',
    missionTitle: 'Household energy audit',
    rounds: [
      q('A household wants renewable power. What comes first?', [
        ['Record a year of actual energy use from bills or a meter', 'Measured use sizes any system honestly; guesses lead to waste or shortfall.', true],
        ['Buy the largest solar array that fits the roof', 'Size follows measured demand and efficiency, not roof area.', false],
        ['Assume the average household figure', 'Averages hide this home’s real pattern; measure first.', false],
      ]),
      q('Use is measured. Which step usually saves the most for the least?', [
        ['Reduce demand first: insulation, shading, efficient appliances', 'The cheapest energy is the energy not needed. Efficiency shrinks the system you must build.', true],
        ['Add batteries before anything else', 'Storage helps only once demand and generation are understood.', false],
        ['Leave every device on standby', 'Standby loads add up over a year.', false],
      ]),
      q('Panels are installed. How do you show they help?', [
        ['Compare metered generation and use with the earlier baseline', 'Repeat measurements against the baseline show real change. Installation alone does not.', true],
        ['Announce the home is carbon neutral', 'A claim needs measured, reviewed evidence across the whole year.', false],
        ['Count the panels in the virtual world', 'A virtual system never proves physical generation.', false],
      ]),
    ],
  },
  {
    id: 'studio',
    portalId: 'community-circle',
    title: 'Produce a story with Majestic Studios',
    theme: 'Creative production',
    objective: 'Learn how a regenerative story is produced with consent, credit and truthful labels. Majestic Studios is a proposed creative space in the Black Mountain plan, not a built studio.',
    missionId: 'media-02',
    missionTitle: 'Make a short educational film',
    rounds: [
      q('You want to film a community garden for a short educational piece. What first?', [
        ['Ask the garden steward and everyone on camera for consent', 'People and places are filmed only with permission; consent is part of the work.', true],
        ['Film first and ask later', 'Recording people without consent breaks trust and may break the law.', false],
        ['Use footage found online without checking its licence', 'Use only original material or material with a compatible licence.', false],
      ]),
      q('Your edit includes a concept rendering of a future building. How should it appear?', [
        ['Label it clearly as a concept or proposal', 'Concepts must never be shown as built, surveyed or approved.', true],
        ['Present it as the finished building', 'That would mislead viewers about what exists.', false],
        ['Remove all labels so it looks cleaner', 'Truthful labels matter more than a clean frame.', false],
      ]),
      q('The piece is ready to share. What completes it responsibly?', [
        ['Credit contributors, list sources and licences, and get review before publishing', 'Credit and review protect contributors and keep the story accurate.', true],
        ['Publish under your name alone', 'Collaborators and sources deserve credit.', false],
        ['Add invented statistics to make it stronger', 'Never invent figures; cite real, checkable sources.', false],
      ]),
    ],
  },
  {
    id: 'steward',
    portalId: 'community-circle',
    title: 'Commit as a steward',
    theme: 'Personal development and stewardship',
    objective: 'Learn how a personal stewardship commitment is made small, tracked honestly and reviewed, before taking on a real mission.',
    missionId: 'education-01',
    missionTitle: 'Complete a learning module',
    rounds: [
      q('You want to grow as a steward. Which commitment is strongest?', [
        ['A small, specific practice you can keep, such as a weekly 20-minute garden observation', 'Specific, achievable practices build lasting habits.', true],
        ['Promise to restore the whole valley this month', 'An unrealistic promise sets you up to fail and can mislead others.', false],
        ['Keep it vague so you cannot fall short', 'A vague goal cannot be tracked or reviewed.', false],
      ]),
      q('How do you keep track of your practice?', [
        ['Keep a private journal of what you did and observed', 'A private record shows your own progress without exposing anyone else.', true],
        ['Post other people’s details to prove you were there', 'Never share others’ personal information.', false],
        ['Rely on memory alone', 'Memory fades; a simple record keeps you honest.', false],
      ]),
      q('A month has passed. What turns practice into recognised contribution?', [
        ['Choose a real mission, follow its permissions and submit evidence for independent review', 'Only independent steward review on Playground can verify a contribution.', true],
        ['Award yourself verified XP for practising', 'Practice is valuable, but it never awards verified XP.', false],
        ['Count the days in the journal as contribution', 'A journal supports growth; verification needs reviewed evidence.', false],
      ]),
    ],
  },
];

export function stewardshipLesson(id: string) {
  return stewardshipLessons.find((a) => a.id === id);
}
