// Builds Skysea into one self-contained HTML file: no image, model, sound or network request.
// Usage: node scripts/build-skysea.mjs [output file]   (default dist-skysea/skysea.html)
import {build} from 'esbuild';
import {mkdirSync,writeFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
const app=resolve(import.meta.dirname,'..'),out=resolve(process.argv[2]??resolve(app,'dist-skysea/skysea.html'));
const r=await build({entryPoints:[resolve(app,'src/worlds/skysea/standalone.ts')],bundle:true,minify:true,format:'esm',target:'es2021',write:false,outdir:'x',legalComments:'none'});
const text=(end)=>r.outputFiles.find(f=>f.path.endsWith(end)).text;
const about='A small 3D exploration game. Ride a white stag through coral forests under a sea that hangs overhead as the sky, with whales swimming in it, and find twelve hidden things. No fighting, no quests, no map. Keyboard and mouse, touch or gamepad. A walking simulator in teal, sand and coral.';
const html=`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Skysea</title><meta name="claude:search" content="${about}"><meta name="description" content="${about}">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#0f5563">
<style>html,body{height:100%;margin:0;background:#0f5563;overscroll-behavior:none}${text('.css')}</style></head>
<body><main id="skysea" style="position:fixed;inset:0"></main>
<!-- three.js, MIT licence, (c) three.js authors. Everything else is original to Lemuria Worlds. -->
<script type="module">${text('.js').replace(/<\/script/gi,'<\\/script')}</script></body></html>`;
mkdirSync(dirname(out),{recursive:true});writeFileSync(out,html);console.log(`${out} ${(html.length/1024).toFixed(0)} KB`);
