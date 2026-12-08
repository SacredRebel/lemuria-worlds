// Short lessons for the learning stations. General, widely taught ecology and design ideas, written for this
// concept village; no real place, nation or ceremony is depicted. Practice only: nothing here is verified.
export type Question = {prompt: string; options: string[]; answer: number; why: string};
export type Lesson = {id: string; title: string; intro: string[]; questions: Question[]};

export const lessons: Record<string, Lesson> = {
  welcome: {
    id: 'welcome', title: 'Welcome to the Sanctuary',
    intro: [
      'You have arrived at a concept village where people care for land, water and one another.',
      'Four paths restore it: Water, Soil, Community and Wisdom. Learn at each station, solve what the land asks, and finish by meditating at the heart of the Sanctuary.',
      'Everything you do here is practice, saved on this device. Real contribution happens through Playground missions and is checked by a steward.',
    ],
    questions: [],
  },
  circle: {
    id: 'circle', title: 'The Circle Stone',
    intro: [
      'The Community Circle is where the village meets. From here the lanes lead to the Water Sanctuary (east), the Living Gardens (west) and the House of Wisdom (north-west).',
      'Follow the gold beacon in guided mode, or switch to free roaming in Settings and explore in any order.',
    ],
    questions: [],
  },
  water: {
    id: 'water', title: 'How water moves',
    intro: ['Water shapes everything that grows here. Slow it, spread it and let it soak in.'],
    questions: [
      {prompt: 'Rain falls on soil covered with mulch and plants. Where does most of it go first?', options: ['It soaks into the ground', 'It runs straight to the sea', 'It disappears into the air at once'], answer: 0, why: 'Cover and roots slow the water so it soaks in and refills the ground beneath.'},
      {prompt: 'Why is a swale dug along the contour of a slope?', options: ['To hurry water downhill', 'To slow water and spread it so it soaks in', 'Only to mark a boundary'], answer: 1, why: 'A level ditch holds water along its length, so it sinks in instead of rushing away.'},
      {prompt: 'What does a planted pond edge do?', options: ['Makes the water salty', 'Stops all evaporation', 'Filters silt and gives wildlife shelter'], answer: 2, why: 'Roots hold the bank and trap silt, and the plants give insects and birds a home.'},
    ],
  },
  soil: {
    id: 'soil', title: 'Living soil',
    intro: ['Healthy soil is alive: a teaspoon holds more living things than there are people on Earth.'],
    questions: [
      {prompt: 'What goes into good compost?', options: ['A balance of green and brown plant material', 'Mostly sand', 'Anything, including plastic'], answer: 0, why: 'Greens (fresh leaves, peelings) bring nitrogen; browns (straw, dry leaves) bring carbon. Together they rot well.'},
      {prompt: 'What do mycorrhizal fungi do for plants?', options: ['They eat the roots', 'They trade water and minerals for sugars from the roots', 'Nothing useful'], answer: 1, why: 'Fungal threads reach far beyond the roots and swap water and minerals for sugars the plant makes.'},
      {prompt: 'Why keep soil covered with mulch or plants?', options: ['To make digging easier', 'So it looks tidy', 'To protect it from drying out and washing away, and to feed soil life'], answer: 2, why: 'Bare soil bakes, blows and washes away. Cover keeps it moist and feeds the life inside it.'},
    ],
  },
  wisdom: {
    id: 'wisdom', title: 'Designing with the land',
    intro: ['Regenerative design starts with patience and attention.'],
    questions: [
      {prompt: 'What comes first in regenerative design?', options: ['Watching the land through its seasons', 'Clearing the whole site', 'Building the biggest structure'], answer: 0, why: 'Sun, wind, water and wildlife change through the year. Observing first avoids costly mistakes.'},
      {prompt: 'Why plant many kinds of plants together?', options: ['It is easier to harvest', 'Variety spreads the risk of pests and bad weather and supports more life', 'One kind always grows best'], answer: 1, why: 'A mix of plants is harder for one pest or one dry spell to wipe out, and it feeds more creatures.'},
      {prompt: "What does 'catch and store energy' mean?", options: ['Burn more fuel', 'Keep the lights on all night', 'Capture sun, water and nutrients when plentiful, for leaner times'], answer: 2, why: 'Ponds, tanks, mulch, stored seed and dried harvests all keep plenty for later.'},
    ],
  },
};

export function lessonFor(id: string): Lesson | null { return lessons[id] ?? null; }
