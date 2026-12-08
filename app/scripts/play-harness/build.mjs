// Builds and serves the V17.1 play-mode logic harness: node scripts/play-harness/build.mjs [--serve PORT]
import {build} from 'esbuild';
import {createServer} from 'node:http';
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {join, extname} from 'node:path';
import {fileURLToPath} from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url)), app = join(here, '../..'), out = join(app, 'test-results/play-harness');
mkdirSync(out, {recursive: true});
await build({entryPoints: [join(here, 'main.tsx')], bundle: true, outfile: join(out, 'main.js'), format: 'esm', jsx: 'automatic', target: 'es2020', logLevel: 'warning',
  nodePaths: [join(app, 'node_modules'), ...(process.env.HARNESS_NODE_PATH ? [process.env.HARNESS_NODE_PATH] : [])],
  define: {'process.env.NODE_ENV': '"production"', 'import.meta.env': '{}'}});
writeFileSync(join(out, 'index.html'), '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Play harness</title><link rel="stylesheet" href="/main.css"><style>html,body{margin:0;height:100%;overflow:hidden;background:#b5c9c2}</style></head><body><div id="root"></div><script type="module" src="/main.js"></script></body></html>');
const port = Number(process.argv[process.argv.indexOf('--serve') + 1]) || 0;
if (process.argv.includes('--serve')) {
  const manifest = join(app, '../assets/export/worlds/lemurian-sanctuary/manifest.json');
  const types = {'.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json'};
  createServer((req, res) => {
    const path = req.url.split('?')[0];
    if (path === '/favicon.ico') { res.writeHead(204); res.end(); return; }
    if (path === '/blank') { res.writeHead(200, {'content-type': 'text/html'}); res.end('<!doctype html><title>blank</title>'); return; }
    const file = path === '/manifest.json' ? manifest : join(out, path === '/' ? 'index.html' : path.replace(/^\/+/, ''));
    let body; try { body = readFileSync(file); } catch { res.writeHead(404); res.end(); return; }
    res.writeHead(200, {'content-type': types[extname(file)] ?? 'application/octet-stream'}); res.end(body);
  }).listen(port, () => console.log('harness on http://127.0.0.1:' + port));
}
