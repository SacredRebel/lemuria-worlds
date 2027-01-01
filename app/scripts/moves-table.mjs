// Writes the table "Every move in every world" into docs/MOVEMENT.md from assets/moves-table.v1.json.
//   node scripts/moves-table.mjs
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const from = new URL('../../assets/moves-table.v1.json', import.meta.url), doc = new URL('../../docs/MOVEMENT.md', import.meta.url), START = '<!-- every-move: written by app/scripts/moves-table.mjs -->', END = '<!-- /every-move -->';
export function text(t) {
  const walked = t.worlds.filter((w) => !w.still), cols = t.columns, cell = (v) => v === 'works' ? '✓' : v === 'open' ? 'open' : '–', out = [START, '', '| World | ' + cols.map((c) => c.name).join(' | ') + ' |', '|---|' + cols.map(() => ':-:|').join('')];
  for (const w of walked) out.push('| **' + w.name + '** | ' + cols.map((c) => cell(w.cells[c.id])).join(' | ') + ' |');
  out.push('', '✓ works. – is not offered there; why:', '');
  const why = new Map(); for (const w of walked) for (const c of cols) { const v = w.cells[c.id]; if (v === 'works' || v === 'open') continue; const k = c.name + '|' + v; if (!why.has(k)) why.set(k, []); why.get(k).push(w.name); }
  const all = walked.filter((w) => !w.waits).length, by = new Map(); for (const [k, names] of why) { const [c, v] = k.split('|'), key = v + '|' + names.join(); if (!by.has(key)) by.set(key, {v, names, c: []}); by.get(key).c.push(c); }
  for (const {v, names, c} of by.values()) out.push(`- **${c.join(', ')}** in ${names.length === all ? 'every world' : names.join(', ')}: ${v}.`);
  out.push('', ...walked.filter((w) => w.note || w.waits).map((w) => `- ${w.name}: ${w.note ?? w.waits + '.'}`), ...t.worlds.filter((w) => w.still).map((w) => `- ${w.name}: ${w.cells[cols[0].id]}.`), '', '**The live site.** ' + t.live, '', END); return out.join('\n');
}
export const table = () => JSON.parse(readFileSync(from, 'utf8'));
export const shown = () => { const s = readFileSync(doc, 'utf8'); return s.slice(s.indexOf(START), s.indexOf(END) + END.length); };
if (process.argv[1] === fileURLToPath(import.meta.url)) { const s = readFileSync(doc, 'utf8'), a = s.indexOf(START), b = s.indexOf(END); if (a < 0 || b < 0) throw Error('docs/MOVEMENT.md has no place for the table'); writeFileSync(doc, s.slice(0, a) + text(table()) + s.slice(b + END.length)); }
