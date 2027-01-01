// What a world is made of. assets/world-registry.v1.json is the one list of which worlds exist; each of its lines is also the
// record of that world. Here stands what such a record may say and what it means when it says nothing: nothing, safely.
/** Parts a world may have or not. A world without them has empty lists, never an error, so the satchel, the journal and the menu work everywhere. */
export const PARTS = ['moves', 'quests', 'people', 'animals', 'scenes', 'markets', 'dig', 'powers'];
/** Who is seen walking: the player's own person, a figure this world brings, or nobody (a globe, a table, a library; a walk seen through the eyes). */
export const FIGURES = ['player', 'own', 'eyes', 'nobody'];
/** Whose steps they make: the ones chosen for the whole game, or older ones of their own, which needs a reason. */
export const STEPS = ['shared', 'own'];
/** Things that are the same everywhere and therefore never stand in a record. */
const EVERYWHERE = /^(walk|run|sprint|jump|gravity|speed|step)(speed|height|pace)?$/i;

/** One line of the registry → the whole record, with every part there. */
export function recordOf(line) { const r = { figure: 'player', steps: 'shared', ...line }; for (const p of PARTS) r[p] = Object.freeze([...(line[p] ?? [])]); return Object.freeze(r); }
/** What is wrong with a line, in plain words. Empty when all is well. */
export function wrongWith(line) {
  const out = [], r = recordOf(line), say = (t) => out.push(`${line.id ?? 'a world without a name'}: ${t}`);
  if (!/^[a-z0-9-]+$/.test(line.id ?? '')) say('its id may hold small letters, digits and hyphens');
  if (!line.moves_by) say('says nowhere how one walks there: "moves_by" names the file that joins the movement, or "nobody"');
  if (!FIGURES.includes(r.figure)) say(`figure is ${FIGURES.join(', ')}`); if (!STEPS.includes(r.steps)) say(`steps is ${STEPS.join(' or ')}`);
  if ((r.figure === 'nobody') !== (line.moves_by === 'nobody')) say('where nobody walks, both figure and moves_by say "nobody"');
  if (r.steps === 'own' && !line.why) say('has steps of its own and does not say why');
  for (const k of Object.keys(line)) if (EVERYWHERE.test(k)) say(`"${k}" is the same in every world and stands in src/movement/table.mjs`);
  for (const p of PARTS) if (line[p] !== undefined && !Array.isArray(line[p])) say(`"${p}" is a list`);
  for (const m of r.moves) if (!String(m).startsWith(line.id + '/')) say(`its move "${m}" must be called "${line.id}/…"`);
  return out;
}
