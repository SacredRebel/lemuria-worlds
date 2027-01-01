// Every kind of animal: body, size, speeds, distances, clips and which acts fit. Data only, no imports outside this folder.
// Units: metres and metres a second. `flee` is the distance at which it leaves a player who runs, walks, creeps.
// `body` names a file of animal-bodies.mjs; the young are the grown body made smaller with a bigger head.
// `walk`/`run` are how fast it goes in the game. `pace`/`stride` are how fast the clip's feet stand still: the file's own
// numbers win (asset.extras); the ones here serve only for fox and bear, whose files carry none. They are guesses: measure them.

const FARM = ['stroke', 'feed'], BIG = ['stroke', 'feed', 'brush'];
const k = (body, life, radius, walk, run, flee, acts, more = {}) => ({body, life, radius, walk, run, flee, acts, wild: false, ...more});
const young = (of, scale, more = {}) => ({...of, scale: (of.scale ?? 1) * scale, head: 1.25, radius: of.radius * Math.max(scale, .5), ...more});

const hen = k('hen', 'farm', .22, .35, 1.6, [5, 2, .8], FARM, {small: true, food: 'grain'});
const duck = k('duck', 'farm', .24, .3, 1.1, [6, 2.5, 1], FARM, {small: true, swims: true, food: 'grain'});
const sheep = k('sheep', 'farm', .6, .6, 2.4, [6, 2, 0], FARM, {food: 'hay'});
const goat = k('goat', 'farm', .5, .7, 2.6, [4, 1.5, 0], FARM, {food: 'leaves'});
const cow = k('cow', 'farm', 1.05, .7, 2.5, [3, 0, 0], BIG, {food: 'hay'});
const deer = k('deer', 'deer', .6, .9, 5, [34, 18, 5], FARM, {wild: true, food: 'leaves'});
const bear = k('bear', 'bear', .9, .7, 3, [20, 14, 9], [], {wild: true, pace: .8, stride: 3, clips: {graze: 'Scratch', lie: 'Sit'}});

export const KINDS = {
  hen,
  'hen-white': {...hen, body: 'hen-white'},
  rooster: {...hen, body: 'rooster'},
  chick: young(hen, .42, {body: 'hen-white', tint: 0xffe27a}),
  duck,
  drake: {...duck, body: 'drake'},
  duckling: young(duck, .45, {tint: 0xe8d27a}),
  goose: {...duck, body: 'goose', radius: .34, walk: .45, flee: [4, 1.5, .6]},
  pig: k('pig', 'farm', .55, .5, 2, [4, 1.5, 0], FARM, {food: 'apples'}),
  sheep,
  lamb: young(sheep, .55),
  goat,
  kid: young(goat, .55),
  cow,
  'cow-black': {...cow, body: 'cow-black'},
  calf: young(cow, .55),
  donkey: k('donkey', 'farm', .8, .8, 3.5, [3, 0, 0], BIG, {food: 'carrots'}),
  horse: k('horse', 'farm', 1, 1.1, 6, [5, 2, 0], BIG, {food: 'apples'}),
  dog: k('dog', 'farm', .45, 1, 5, [0, 0, 0], FARM, {food: 'bread', clips: {idle: 'Sit'}}),
  deer,
  fawn: young(deer, .55),
  fox: k('fox', 'dusk', .35, .8, 4.5, [26, 16, 7], ['feed'], {wild: true, pace: .7, stride: 3.5, food: 'berries', clips: {graze: 'Idle_2', lie: 'Sit'}}),
  bear,
  cub: young(bear, .5),
};
// clips a body really has (animal-bodies.mjs): the deer does not call, only the dog, fox and bear sit.
export const CLIPS = {idle: 'Idle', idle2: 'Idle_2', walk: 'Walk', run: 'Run', graze: 'Eating', lie: 'Lie', sleep: 'Sleep'};

/** What may be done with this kind at this step of trust (0 shy, 1 curious, 2 friend). */
export function actsFor(kind, step = 0) {
  const s = KINDS[kind];
  if (!s) return [];
  const acts = s.acts.filter((a) => a !== 'stroke' || !s.wild || (step >= 2 && s.body === 'deer'));
  return step >= 2 && s.acts.length ? [...acts, 'call'] : acts;
}
/** The player's move that goes with an act. */
export const moveFor = (kind, act) => act === 'feed' ? 'feed-hand' : act === 'call' ? 'wave' : act === 'stroke' && KINDS[kind]?.small ? 'kneel' : 'pet-animal';
