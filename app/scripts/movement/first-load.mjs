// How much a world downloads until it stands, before and after: the live site against this build. Unpacked bytes, so that both count alike.
//   node scripts/movement/first-load.mjs [https://worlds.lemuria.life]
import {createServer} from 'node:http';
import {existsSync, readFileSync, statSync} from 'node:fs';
import {extname, join, normalize} from 'node:path';
import {chromium} from 'playwright';
const live = process.argv[2] || 'https://worlds.lemuria.life', dist = 'dist', types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.wasm': 'application/wasm'};
const server = createServer((q, r) => { const path = decodeURIComponent(new URL(q.url, 'http://x').pathname); let f = normalize(join(dist, path)); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html'); if (!existsSync(f)) { if (extname(path)) { r.writeHead(404); r.end(); return; } f = join(dist, 'index.html'); } r.writeHead(200, {'content-type': types[extname(f)] ?? 'application/octet-stream'}); r.end(readFileSync(f)); });
await new Promise((k) => server.listen(0, k)); const here = 'http://localhost:' + server.address().port, b = await chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const load = async (base, path) => { const c = await b.newContext({viewport: {width: 640, height: 400}, serviceWorkers: 'block'}), p = await c.newPage(), sum = {code: 0, moves: 0, rest: 0}, jobs = [], names = [], big = []; let last = Date.now();
  p.on('response', (r) => { if (!r.url().startsWith(base)) return; last = Date.now(); jobs.push(r.body().then((d) => { const u = new URL(r.url()).pathname, kind = /\.(js|css|html)$/.test(u) || !extname(u) ? 'code' : /\/assets\/(motion|moves)\//.test(u) ? 'moves' : 'rest'; sum[kind] += d.length; if (kind === 'moves') names.push(u.split('/').pop()); if (kind === 'code' && d.length > 90000) big.push(u.split('/').pop().replace(/-[^-]*$/, '') + ' ' + Math.round(d.length / 1024)); last = Date.now(); }, () => {})); });
  await p.goto(base + path, {waitUntil: 'commit', timeout: 60000}).catch(() => {}); const T = Date.now(); while (Date.now() - T < 45000 && (Date.now() - last < 9000 || Date.now() - T < 14000)) await new Promise((k) => setTimeout(k, 500)); await Promise.all(jobs.map((j) => Promise.race([j, new Promise((k) => setTimeout(k, 3000))]))); await c.close(); return {...sum, names, big}; };
const mb = (n) => (n / 1048576).toFixed(2);
for (const path of ['/sanctuary', '/worlds/living-earth', '/worlds/lyra', '/worlds/skysea', '/worlds/infinite-dream', '/worlds/residences/residence-01-oak-court']) { const [was, now] = await Promise.all([load(live, path), load(here, path)]);
  console.log('LOAD', path, 'before', mb(was.code + was.moves + was.rest), 'MB (code', mb(was.code) + ', moves', mb(was.moves) + ')  after', mb(now.code + now.moves + now.rest), 'MB (code', mb(now.code) + ', moves', mb(now.moves) + ')', now.names.slice(0, 12).join(' '));
  console.log('  code before:', was.big.join(', '), '| now:', now.big.join(', ')); }
await b.close(); server.close(); process.exit(0);
