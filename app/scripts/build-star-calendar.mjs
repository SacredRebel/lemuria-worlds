// Builds The Lost Star Calendar into a folder with one page and one script. The models are generated separately.
// Usage: node scripts/build-star-calendar.mjs [output folder]   (default dist-star-calendar)
import {build} from 'esbuild';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const app=resolve(import.meta.dirname,'..'),out=resolve(process.argv[2]??resolve(app,'dist-star-calendar'));mkdirSync(out,{recursive:true});
const paths=process.env.NODE_PATH?[process.env.NODE_PATH]:[];
await build({entryPoints:{game:resolve(app,'src/worlds/star-calendar/standalone.ts')},bundle:true,minify:true,format:'esm',target:'es2022',outdir:out,legalComments:'none',nodePaths:paths,logLevel:'warning'});
writeFileSync(resolve(out,'index.html'),`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>The Lost Star Calendar</title><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#0b0a07"><link rel="stylesheet" href="game.css">
<style>html,body{height:100%;margin:0;background:#0b0a07;overscroll-behavior:none}</style></head><body><main id="star-calendar" style="position:fixed;inset:0"></main>
<!-- three.js and three-mesh-bvh, MIT licence. Scans: Poly Haven, CC0. People: Microsoft Rocketbox, MIT. -->
<script type="module" src="game.js"></script></body></html>`);console.log('built',out);
