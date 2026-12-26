// Builds the Celestial Kingdom as a small folder: one page, and its models beside it in models/. Nothing is fetched from elsewhere.
// Usage: node scripts/build-celestial.mjs [--check] [output folder]   (default dist-celestial; --check adds the pilot)
import {build} from 'esbuild';
import {copyFileSync,existsSync,mkdirSync,readdirSync,readFileSync,statSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const app=resolve(import.meta.dirname,'..'),check=process.argv.includes('--check'),out=resolve(process.argv.slice(2).find(a=>!a.startsWith('--'))??resolve(app,check?'dist-celestial/check':'dist-celestial/page')),models=resolve(app,'../assets/export/worlds/celestial'),fonts=resolve(app,'.cache/celestial/fonts');
if(!existsSync(models+'/isle-01.glb'))throw Error('No models yet. Follow assets/source/celestial/README.md first.');
const r=await build({entryPoints:[resolve(app,'src/worlds/celestial/standalone.ts')],bundle:true,minify:true,format:'esm',target:'es2022',write:false,outdir:'x',legalComments:'none',loader:{'.json':'json'},define:{PILOT:String(check)}});
const text=e=>r.outputFiles.find(f=>f.path.endsWith(e)).text,face=(n,w,f)=>existsSync(`${fonts}/${f}`)?`@font-face{font-family:'${n}';font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${readFileSync(`${fonts}/${f}`).toString('base64')}) format('woff2')}`:'';
const about='A 3D adventure in the sky: walk, glide and fly between twelve floating islands of golden temples, observatories and gardens, solve constellation and planetary puzzles, open the Twelve Celestial Gates and wake the Grand Council. Keyboard and mouse, touch or gamepad, alone or in two windows.';
const html=`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>The Celestial Kingdom</title><meta name="claude:search" content="${about}"><meta name="description" content="${about}">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#121a55">
<style>${face('Marcellus',400,'marcellus.woff2')}${face('Alegreya Sans',500,'alegreya-500.woff2')}${face('Alegreya Sans',700,'alegreya-700.woff2')}html,body{height:100%;margin:0;background:#121a55;overscroll-behavior:none}${text('.css')}</style></head>
<body><main id="celestial" style="position:fixed;inset:0"></main>
<!-- three.js, MIT, (c) three.js authors. meshoptimizer decoder, MIT, (c) Arseny Kapoulkine. Marcellus and Alegreya Sans, SIL OFL 1.1. Star catalogue: d3-celestial, BSD-3-Clause, (c) Olaf Frohn. Moon map: NASA. Stone and grass photographs: Poly Haven, CC0. Full notices: licences.txt -->
<script type="module">${text('.js').replace(/<\/script/gi,'<\\/script')}</script></body></html>`;
mkdirSync(out+'/models',{recursive:true});writeFileSync(out+'/index.html',html);const notice=(n,f)=>existsSync(f)?`${n}\n\n${readFileSync(f,'utf8').trim()}\n\n\n`:'';
writeFileSync(out+'/licences.txt',notice('three.js',app+'/node_modules/three/LICENSE')+notice('meshoptimizer',app+'/node_modules/meshoptimizer/LICENSE.md')+notice('d3-celestial (star catalogue)',app+'/.cache/celestial/d3-celestial-license.txt')+'Marcellus, Copyright (c) Brian J. Bonislawsky DBA Astigmatic. Alegreya Sans, Copyright (c) The Alegreya Sans Project Authors. SIL Open Font License 1.1, https://openfontlicense.org\n\nMoon map: NASA. Stone and grass photographs: Poly Haven, CC0 1.0.\n');
let n=0;for(const f of readdirSync(models).filter(f=>f.endsWith('.glb'))){copyFileSync(`${models}/${f}`,`${out}/models/${f}`);n+=statSync(`${models}/${f}`).size}
console.log(`${out}: page ${(html.length/1024).toFixed(0)} KB, models ${(n/1048576).toFixed(1)} MB`);
