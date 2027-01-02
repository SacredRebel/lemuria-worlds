// What a view costs on the device it runs on. One meter for every world, because it listens to the browser's own graphics calls and
// not to any engine: open a world with ?measure in the address, or let scripts/graphics-bench.mjs load it. Nothing is sent
// anywhere; the numbers stay on the page until someone copies them. Without ?measure this file is not even loaded.
//
// What it can and cannot know: draw calls, triangles, compile stalls and time on the processor are counted. Graphics memory is ADDED UP from
// what the page asks for (browsers do not say what a card really holds), so drivers may use more. Time on the graphics card is only
// given where the browser offers its timer, and never for a software renderer.
// Keep it free of imports: the bench script puts it into older builds as it stands.

export type Report={seconds:number;frames:number;fps:number;/** Time from one picture to the next, ms. */frameMs:{p50:number;p95:number;p99:number;worst:number};/** Mean rate of the slowest hundredth. */lowFps:number;/** Pictures over 50 ms. */stalls:number;
 /** Time the page's own code took for a picture, ms. */cpuMs:{p50:number;p95:number};/** Time on the graphics card, ms, or null. */gpuMs:{p50:number;p95:number}|null;
 draws:number;triangles:number;/** All programs so far and how long the page stood still for them, ms. */programs:number;compileMs:number;
 /** Megabytes asked for and not yet freed. */memory:{textures:number;targets:number;buffers:number;all:number};
 /** Milliseconds from opening the page to the first full picture, or null. */firstPictureMs:number|null;loadedMB:number;files:number;heapMB:number|null;
 picture:[number,number];window:[number,number];ratio:number;renderer:string;software:boolean;agent:string};
export type Meter={reset():void;report():Report};
declare global{interface Window{__meter?:Meter}}

/** Value below which the share `p` of a sorted list lies. */
export const percentile=(sorted:readonly number[],p:number)=>sorted.length?sorted[Math.min(sorted.length-1,Math.max(0,Math.ceil(sorted.length*p)-1))]:0;
export function frameStats(ms:readonly number[]){
 const s=[...ms].sort((a,b)=>a-b),slow=s.slice(Math.floor(s.length*.99)),sum=(a:readonly number[])=>a.reduce((t,v)=>t+v,0);
 return{frameMs:{p50:percentile(s,.5),p95:percentile(s,.95),p99:percentile(s,.99),worst:s[s.length-1]??0},lowFps:slow.length?1000*slow.length/sum(slow):0,stalls:s.filter(v=>v>50).length,fps:s.length?1000*s.length/sum(s):0};
}
/** Bytes of one pixel, or of a compressed block's pixel, by the format a texture is stored in. */
const BYTES:Record<number,number>={0x8229:1,0x8f94:1,0x822b:2,0x822d:2,0x822f:4,0x822e:4,0x8230:8,0x8051:3,0x8c41:3,0x8058:4,0x8c43:4,0x8059:4,0x8c3a:4,0x8c3d:4,0x881a:8,0x881b:6,0x8814:16,0x8815:12,0x81a5:2,0x81a6:3,0x8cac:4,0x88f0:4,0x8cad:8,
 0x83f0:.5,0x83f1:.5,0x83f2:1,0x83f3:1,0x8c4c:.5,0x8c4d:.5,0x8c4e:1,0x8c4f:1,0x8e8c:1,0x8e8d:1,0x9274:.5,0x9275:.5,0x9278:1,0x9279:1,0x93b0:1,0x93d0:1,0x1908:4,0x1907:3,0x1909:1,0x190a:2,0x1903:1,0x8227:2,0x1902:4,0x84f9:4};
const sized=(format:number)=>BYTES[format]??4;
/** A whole chain of smaller copies adds a third. */
export const textureBytes=(format:number,w:number,h:number,depth=1,levels=1)=>{let t=0;for(let i=0;i<levels;i++)t+=Math.max(1,w>>i)*Math.max(1,h>>i)*depth*sized(format);return t};

export function installMeter():Meter{
 if(window.__meter)return window.__meter;
 type GL=WebGL2RenderingContext;
 const P=WebGL2RenderingContext.prototype as unknown as Record<string,(...a:never[])=>unknown>,now=()=>performance.now();
 let frames:number[]=[],cpu:number[]=[],gpu:number[]=[],draws:number[]=[],tris:number[]=[],began=now(),last=0,spent=0,calls=0,triangles=0,programs=0,compile=0,first:number|null=null,main:GL|null=null,hidden=false;
 const held=new Map<object,{kind:'textures'|'targets'|'buffers';bytes:number}>(),total={textures:0,targets:0,buffers:0},bound=new WeakMap<object,Map<string,object|null>>();
 const keep=(o:object|null|undefined,kind:'textures'|'targets'|'buffers',bytes:number,more=false)=>{if(!o)return;const was=held.get(o);if(was){total[was.kind]-=was.bytes;if(more)bytes+=was.bytes}held.set(o,{kind,bytes});total[kind]+=bytes},
  drop=(o:object|null)=>{const was=o&&held.get(o);if(was){total[was.kind]-=was.bytes;held.delete(o)}},
  slots=(gl:GL)=>{let m=bound.get(gl);if(!m)bound.set(gl,m=new Map());return m};
 const wrap=(name:string,f:(gl:GL,a:number[],run:()=>unknown)=>unknown)=>{const was=P[name];if(typeof was!=='function')return;P[name]=function(this:GL,...a:never[]){return f(this,a as unknown as number[],()=>was.apply(this,a))}as never};
 const draw=(gl:GL,mode:number,n:number,times=1)=>{main=gl;clock(gl);calls++;triangles+=(mode===4?n/3:mode===5||mode===6?Math.max(0,n-2):0)*times};
 wrap('drawElements',(g,a,run)=>{draw(g,a[0],a[1]);return run()});wrap('drawArrays',(g,a,run)=>{draw(g,a[0],a[2]);return run()});wrap('drawRangeElements',(g,a,run)=>{draw(g,a[0],a[3]);return run()});
 wrap('drawElementsInstanced',(g,a,run)=>{draw(g,a[0],a[1],a[4]);return run()});wrap('drawArraysInstanced',(g,a,run)=>{draw(g,a[0],a[2],a[3]);return run()});
 // What is bound where, so that a size can be put down to the right thing. Six faces of a cube share one name.
 const face=(t:number)=>t>=0x8515&&t<=0x851a?0x8513:t;let unit=0x84c0;
 wrap('activeTexture',(_,a,run)=>{unit=a[0];return run()});
 wrap('bindTexture',(g,a,run)=>{slots(g).set('t'+unit+a[0],a[1] as unknown as object);return run()});wrap('bindBuffer',(g,a,run)=>{slots(g).set('b'+a[0],a[1] as unknown as object);return run()});wrap('bindRenderbuffer',(g,a,run)=>{slots(g).set('r',a[1] as unknown as object);return run()});
 const texture=(g:GL,t:number)=>slots(g).get('t'+unit+face(t));
 wrap('texStorage2D',(g,a,run)=>{keep(texture(g,a[0]),'textures',textureBytes(a[2],a[3],a[4],a[0]===0x8513?6:1,a[1]));return run()});
 wrap('texStorage3D',(g,a,run)=>{keep(texture(g,a[0]),'textures',textureBytes(a[2],a[3],a[4],a[5],a[1]));return run()});
 wrap('texImage2D',(g,a,run)=>{let w=a[3],h=a[4];if(a.length<9){const s=a[5] as unknown as{width?:number;height?:number;videoWidth?:number;videoHeight?:number};w=s?.width??s?.videoWidth??0;h=s?.height??s?.videoHeight??0}if(typeof w==='number')keep(texture(g,a[0]),'textures',textureBytes(a[2],w,h),a[1]>0||face(a[0])!==a[0]&&a[0]!==0x8515);return run()});
 wrap('texImage3D',(g,a,run)=>{keep(texture(g,a[0]),'textures',textureBytes(a[2],a[3],a[4],a[5]),a[1]>0);return run()});
 wrap('compressedTexImage2D',(g,a,run)=>{keep(texture(g,a[0]),'textures',textureBytes(a[2],a[3],a[4]),a[1]>0);return run()});
 wrap('generateMipmap',(g,a,run)=>{const o=texture(g,a[0]),was=o&&held.get(o);if(was&&!(was as{mips?:boolean}).mips){keep(o,'textures',was.bytes*4/3);(held.get(o!)as{mips?:boolean}).mips=true}return run()});
 wrap('renderbufferStorage',(g,a,run)=>{keep(slots(g).get('r'),'targets',textureBytes(a[1],a[2],a[3]));return run()});
 wrap('renderbufferStorageMultisample',(g,a,run)=>{keep(slots(g).get('r'),'targets',textureBytes(a[2],a[3],a[4])*Math.max(1,a[1]));return run()});
 // A texture that is drawn into is a target, not a picture.
 wrap('framebufferTexture2D',(_,a,run)=>{const o=a[3] as unknown as object|null,was=o&&held.get(o);if(was&&was.kind==='textures')keep(o,'targets',was.bytes);return run()});
 wrap('bufferData',(g,a,run)=>{const d=a[1] as unknown;keep(slots(g).get('b'+a[0]),'buffers',typeof d==='number'?d:(d as ArrayBufferView|null)?.byteLength??0);return run()});
 for(const k of['deleteTexture','deleteBuffer','deleteRenderbuffer'])wrap(k,(_,a,run)=>{drop(a[0] as unknown as object);return run()});
 // A program is paid for when the page first asks how the linking went, or links without waiting: both are counted.
 const stood=(_:GL,__:number[],run:()=>unknown)=>{const t=now(),r=run();compile+=now()-t;return r};
 wrap('linkProgram',(g,a,run)=>{programs++;return stood(g,a,run)});for(const k of['compileShader','getProgramParameter','getProgramInfoLog','getShaderParameter','getShaderInfoLog'])wrap(k,stood);

 // The card's own clock, where the browser offers it: one question a picture, answered some pictures later.
 type Timer={TIME_ELAPSED_EXT:number;GPU_DISJOINT_EXT:number};const timers=new WeakMap<object,Timer|null>();let open:{gl:GL;q:WebGLQuery;t:Timer}|null=null;const asked:{gl:GL;q:WebGLQuery;t:Timer}[]=[];
 const clock=(gl:GL)=>{if(open||asked.length>8)return;let t=timers.get(gl);if(t===undefined){t=software(gl)?null:gl.getExtension('EXT_disjoint_timer_query_webgl2') as Timer|null;timers.set(gl,t)}if(!t)return;const q=gl.createQuery();if(!q)return;gl.beginQuery(t.TIME_ELAPSED_EXT,q);open={gl,q,t}};
 const answers=()=>{if(open){open.gl.endQuery(open.t.TIME_ELAPSED_EXT);asked.push(open);open=null}while(asked.length){const{gl,q,t}=asked[0];if(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))break;if(!gl.getParameter(t.GPU_DISJOINT_EXT))gpu.push(Number(gl.getQueryParameter(q,gl.QUERY_RESULT))/1e6);gl.deleteQuery(q);asked.shift()}};
 const name=(gl:GL|null)=>{if(!gl)return'';const d=gl.getExtension('WEBGL_debug_renderer_info');return String(gl.getParameter(d?d.UNMASKED_RENDERER_WEBGL:gl.RENDERER)??'')},software=(gl:GL|null)=>/swiftshader|llvmpipe|softpipe|microsoft basic/i.test(name(gl));

 // Everything the page does for a picture happens inside these calls; the picture ends when the next one begins.
 const ask=window.requestAnimationFrame.bind(window);let at=-1;
 const turn=(t:number)=>{if(t===at)return;at=t;answers();if(calls){if(last&&!hidden){frames.push(t-last);cpu.push(spent);draws.push(calls);tris.push(triangles);if(frames.length>7200)for(const l of[frames,cpu,draws,tris])l.shift()}if(first===null&&triangles>5000)first=Math.round(t)}last=calls||last?t:0;hidden=document.hidden;calls=triangles=spent=0};
 window.requestAnimationFrame=f=>ask(t=>{turn(t);const a=now();try{f(t)}finally{spent+=now()-a}});
 document.addEventListener('visibilitychange',()=>{hidden=true});performance.setResourceTimingBufferSize?.(10000);
 const middle=(l:readonly number[],p=.5)=>percentile([...l].sort((a,b)=>a-b),p),r1=(v:number)=>Math.round(v*10)/10,MB=(v:number)=>r1(v/1048576);
 const meter:Meter={
  reset(){frames=[];cpu=[];gpu=[];draws=[];tris=[];began=now();last=0},
  report(){const s=frameStats(frames),net=performance.getEntriesByType('resource') as PerformanceResourceTiming[],heap=(performance as{memory?:{usedJSHeapSize:number}}).memory?.usedJSHeapSize,c=main?.canvas as HTMLCanvasElement|undefined;
   return{seconds:r1((now()-began)/1000),frames:frames.length,fps:r1(s.fps),frameMs:{p50:r1(s.frameMs.p50),p95:r1(s.frameMs.p95),p99:r1(s.frameMs.p99),worst:r1(s.frameMs.worst)},lowFps:r1(s.lowFps),stalls:s.stalls,
    cpuMs:{p50:r1(middle(cpu)),p95:r1(middle(cpu,.95))},gpuMs:gpu.length?{p50:r1(middle(gpu)),p95:r1(middle(gpu,.95))}:null,draws:Math.round(middle(draws)),triangles:Math.round(middle(tris)),programs,compileMs:Math.round(compile),
    memory:{textures:MB(total.textures),targets:MB(total.targets),buffers:MB(total.buffers),all:MB(total.textures+total.targets+total.buffers)},firstPictureMs:first,loadedMB:r1(net.reduce((t,e)=>t+(e.encodedBodySize||0),0)/1e6),files:net.length,heapMB:heap?Math.round(heap/1e6):null,
    picture:[c?.width??0,c?.height??0],window:[innerWidth,innerHeight],ratio:devicePixelRatio,renderer:name(main),software:software(main),agent:navigator.userAgent}},
 };
 return window.__meter=meter;
}
/** The report in plain lines, for the page and for copying. */
export function lines(r:Report):string[]{
 return[`${r.fps} pictures a second, slowest hundredth ${r.lowFps}`,`Picture time ${r.frameMs.p50} ms, 95% under ${r.frameMs.p95}, 99% under ${r.frameMs.p99}, worst ${r.frameMs.worst}`,`Processor ${r.cpuMs.p50} ms, 95% under ${r.cpuMs.p95}. Graphics card ${r.gpuMs?r.gpuMs.p50+' ms, 95% under '+r.gpuMs.p95:'not told by this browser'}`,
  `${r.draws} draws, ${r.triangles.toLocaleString('en')} triangles`,`Graphics memory asked for: ${r.memory.all} MB (pictures ${r.memory.textures}, targets ${r.memory.targets}, shapes ${r.memory.buffers})`,`${r.programs} shader programs, ${r.compileMs} ms standing still for them`,`First picture after ${r.firstPictureMs??'?'} ms; ${r.loadedMB} MB in ${r.files} files`,`Drawn at ${r.picture.join(' x ')}, window ${r.window.join(' x ')} at ${r.ratio}`,r.renderer+(r.software?' (software: not a graphics card)':'')];
}
/** A small card in the corner: numbers every second, "Again" after standing somewhere new, "Copy" for the whole report. */
export function showMeter(m:Meter){
 const box=document.createElement('div'),text=document.createElement('pre'),bar=document.createElement('div');box.id='measure';box.style.cssText='position:fixed;left:8px;top:8px;z-index:99999;max-width:min(92vw,460px);padding:8px 10px;border-radius:10px;background:rgba(12,16,14,.86);color:#f3ecd8;font:12px/1.45 ui-monospace,monospace';text.style.cssText='margin:0;white-space:pre-wrap;font:inherit;pointer-events:none';
 const button=(label:string,f:()=>void)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='margin:6px 6px 0 0;min-height:36px;padding:4px 12px;border-radius:8px;border:1px solid #cdb36e;color:inherit;background:none;font:inherit';b.addEventListener('click',f);bar.append(b);return b};
 button('Again',()=>m.reset());const copy=button('Copy',()=>{navigator.clipboard.writeText(JSON.stringify(m.report(),null,1)).then(()=>{copy.textContent='Copied'},()=>{copy.textContent='Could not copy'});setTimeout(()=>{copy.textContent='Copy'},1800)});
 box.append(text,bar);document.body.append(box);setInterval(()=>{text.textContent=lines(m.report()).join('\n')},1000);
}
