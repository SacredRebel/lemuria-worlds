// Builds The Infinite Dream into one self-contained HTML file: no image, model, sound or network request.
// Usage: node scripts/build-dream.mjs [output file]   (default dist-dream/infinite-dream.html)
import {build} from 'esbuild';
import {mkdirSync,writeFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
const app=resolve(import.meta.dirname,'..'),out=resolve(process.argv[2]??resolve(app,'dist-dream/infinite-dream.html'));
const r=await build({entryPoints:[resolve(app,'src/worlds/infinite-dream/standalone.ts')],bundle:true,minify:true,format:'esm',target:'es2021',write:false,outdir:'x',legalComments:'none',loader:{'.woff2':'dataurl'}});
const text=(end)=>r.outputFiles.find(f=>f.path.endsWith(end)).text;
const about='A 3D fantasy exploration game in the browser. Walk through seven glowing realms, from a mushroom forest to a cosmic temple, solve gentle musical and geometric puzzles, ride unicorns and gather seven keys with a companion. Visionary art in deep, slowly changing colour, with reduced motion and intensity controls. Keyboard, mouse or touch.';
const html=`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>The Infinite Dream</title><meta name="claude:search" content="${about}"><meta name="description" content="${about}">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#0b0d22">
<style>html,body{height:100%;margin:0;background:#0b0d22;overscroll-behavior:none}${text('.css')}</style></head>
<body><main id="dream" style="position:fixed;inset:0"></main>
<!-- three.js, MIT licence, (c) three.js authors. Everything else is original to Lemuria Worlds. -->
<script type="module">${text('.js').replace(/<\/script/gi,'<\\/script')}</script></body></html>`;
mkdirSync(dirname(out),{recursive:true});writeFileSync(out,html);console.log(`${out} ${(html.length/1024).toFixed(0)} KB`);
