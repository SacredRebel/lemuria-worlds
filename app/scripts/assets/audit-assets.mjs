// Audit every generated GLB against the canonical library (assets/canon.v1.json).
//   node scripts/assets/audit-assets.mjs           table to stdout, exit 1 on any error
//   node scripts/assets/audit-assets.mjs --json    machine-readable report
// Run after `npm run assets` (or `--worlds`). Every .glb under assets/export must be registered
// in the canon (as a group file or an intermediate), and every registered file must exist.
import {existsSync, readFileSync, readdirSync, statSync} from 'node:fs';
import {join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {MeshoptDecoder} from 'meshoptimizer';
import {auditGlb} from './glb-audit.mjs';

await MeshoptDecoder.ready;
const here = fileURLToPath(new URL('.', import.meta.url));
const repo = join(here, '../../..'), out = join(repo, 'assets/export');
const canon = JSON.parse(readFileSync(join(repo, 'assets/canon.v1.json'), 'utf8'));

export function auditLibrary() {
  const rows = [], problems = [], expected = new Set(canon.intermediates.map((p) => p + '.glb'));
  for (const g of canon.groups) for (const f of g.files) for (const lod of g.lod1 ? [0, 1] : [0]) {
    const rel = `${g.dir}/${f}${lod ? '-lod1' : ''}.glb`, cls = lod ? g.lod1Class : g.class; expected.add(rel);
    const path = join(out, rel);
    if (!existsSync(path)) { problems.push(`${rel}: missing (run npm run assets)`); continue; }
    const r = auditGlb(readFileSync(path), canon.budgets[cls], MeshoptDecoder);
    rows.push({file: rel, group: g.id, class: cls, ...r});
    for (const e of r.errors) problems.push(`${rel}: ${e}`);
  }
  const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : n.endsWith('.glb') ? [relative(out, p)] : []; });
  if (existsSync(out)) for (const rel of walk(out)) if (!expected.has(rel) && !rel.startsWith('assets/avatars/')) problems.push(`${rel}: not registered in assets/canon.v1.json`);
  return {rows, problems};
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const {rows, problems} = auditLibrary();
  if (process.argv.includes('--json')) console.log(JSON.stringify({rows, problems}, null, 2));
  else {
    console.log('file | class | tris | draws | mats | tex | uv | bytes | size x×y×z m | ok');
    for (const r of rows) console.log([r.file, r.class, r.triangles, r.drawCalls, r.materials, r.textures, r.uvPrimitives, r.bytes, r.bounds?.size.map((x) => x.toFixed(1)).join('×'), r.ok ? 'ok' : 'FAIL'].join(' | '));
    const sum = (k) => rows.reduce((s, r) => s + r[k], 0);
    console.log(`\n${rows.length} GLBs, ${sum('triangles')} triangles, ${sum('drawCalls')} draw calls, ${sum('bytes')} bytes`);
    for (const p of problems) console.log('PROBLEM ' + p);
  }
  process.exit(problems.length ? 1 : 0);
}
