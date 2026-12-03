import {useEffect,useRef,useState} from 'react';
import {Group,LoadingManager} from 'three';
import {Button} from '../../shared/ui/button';
import {disposeAsset} from '../../builder/world-asset';
import {buildPortableCraft} from './WorldCraft';
export function WorldCompositionExport({base,detail,landmark,id}:{base:string;detail?:string;landmark?:string;id:string}){
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState('');const alive=useRef(false),running=useRef<AbortController|null>(null);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;running.current?.abort()}},[]);
 async function save(){if(running.current)return;const abort=new AbortController();running.current=abort;setBusy(true);setNotice('');const root=new Group();let url='';
 try{const [{GLTFLoader},{GLTFExporter}]=await Promise.all([import('three/examples/jsm/loaders/GLTFLoader.js'),import('three/examples/jsm/exporters/GLTFExporter.js')]);const manager=new LoadingManager();manager.setURLModifier(v=>{if(!v.startsWith('blob:')&&!v.startsWith('data:'))throw Error('External model resources denied');return v});
 for(const path of [base,...(detail?[detail]:[]),...(landmark?[landmark]:[])]){if(!path.startsWith('/worlds/')||path.includes('..'))throw Error('Invalid model path');const response=await fetch(path,{credentials:'same-origin',redirect:'error',signal:abort.signal});if(!response.ok)throw Error('World asset unavailable');const data=await response.arrayBuffer();if(data.byteLength>6000000)throw Error('World exceeds export budget');const gltf=await new GLTFLoader(manager).parseAsync(data,'');root.add(gltf.scene);if(abort.signal.aborted)return}
 root.add(buildPortableCraft(id,root.children[0]));root.updateMatrixWorld(true);const bytes=await new GLTFExporter().parseAsync(root,{binary:true,onlyVisible:true});if(!(bytes instanceof ArrayBuffer)||new DataView(bytes).getUint32(0,true)!==0x46546c67)throw Error('Binary export unavailable');if(!alive.current||abort.signal.aborted)return;url=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}));const a=document.createElement('a');a.href=url;a.download=id+'-composed.glb';a.click();const download=url;setTimeout(()=>URL.revokeObjectURL(download),1000);url='';setNotice('Combined world GLB exported with portable landscape and architectural detail. Live shaders, lighting, chat and mission logic are not included.');
 }catch(e){if(alive.current&&!abort.signal.aborted)setNotice(e instanceof Error?e.message:'Export failed. Download the separate original layers instead.')}
 finally{if(url)URL.revokeObjectURL(url);disposeAsset(root);if(running.current===abort)running.current=null;if(alive.current&&!abort.signal.aborted)setBusy(false)}
 }
 return <div className="space-y-1"><Button variant="outline" disabled={busy} onClick={()=>void save()}>{busy?'Composing GLB…':'Export combined world GLB'}</Button><p role="status" className="text-xs text-muted-foreground">{notice}</p></div>
}
