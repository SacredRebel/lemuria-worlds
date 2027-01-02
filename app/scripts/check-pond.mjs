// Compile each production shader pair on a WebGL2 context, including the reflection
// sampler used on high detail. This checks linkage only, not visual acceptance.
import {build} from 'esbuild';
import {chromium} from 'playwright';
const file=await build({resolveExtensions:['.ts','.tsx','.js','.mjs','.json'],entryPoints:['src/worlds/living-earth/water-look.ts'],bundle:true,format:'esm',write:false});
const {WATER_VERT,SWELL_VERT,waterFrag}=await import('data:text/javascript;base64,'+Buffer.from(file.outputFiles[0].contents).toString('base64'));
const browser=await chromium.launch({executablePath:process.env.LEMURIA_CHROMIUM||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage();
 const lib=await build({entryPoints:['three'],format:'iife',globalName:'THREE',bundle:true,write:false});
 await page.addScriptTag({content:lib.outputFiles[0].text});
 for(const [real,mirror,waves] of [[false,false,false],[true,false,true],[true,true,true],[true,true,false]]){
  await page.evaluate(({vertex,fragment})=>{
   const renderer=new THREE.WebGLRenderer();
   const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();
   const geometry=new THREE.PlaneGeometry();
   geometry.setAttribute('deep',new THREE.Float32BufferAttribute([0,1,1,0],1));
   const material=new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment});
   scene.add(new THREE.Mesh(geometry,material));
   renderer.compile(scene,camera);
   const gl=renderer.getContext(),program=renderer.info.programs[0].program;
   if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
    throw Error([gl.getProgramInfoLog(program),...gl.getAttachedShaders(program).map(s=>gl.getShaderInfoLog(s))].join('\n'));
   }
   geometry.dispose();
   material.dispose();
   renderer.dispose();
   renderer.forceContextLoss();
  },{vertex:waves?SWELL_VERT:WATER_VERT,fragment:waterFrag(real,mirror,waves)});
  console.log('Linked pond shaders',{real,mirror,waves});
 }
}finally{await browser.close()}
