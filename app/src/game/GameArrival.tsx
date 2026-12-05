import {useEffect,useRef,useState} from 'react';
import {Canvas} from '@react-three/fiber';
import {OrbitControls} from '@react-three/drei';
import {Link} from 'react-router-dom';
import {useIdentity} from '../plugs/identity';
import {useHumanAvatar} from '../avatar-pack/HumanAvatarContext';
import {useHigherSelf} from '../avatar-pack/useHigherSelf';
import {stockAvatars} from '../avatar-pack/stock-avatars';
import {backend} from '../shared/client';
import {canRequestShared,type EntryMode} from './game-start';
import {Character} from '../avatar-pack/Character';
import {WorldCanvasBoundary} from '../worlds/seven-worlds/WorldCanvasBoundary';
import {Button} from '../shared/ui/button';
import {Input} from '../shared/ui/input';
import {hasSavedJourney} from './hud/hud-model';
import {readStarter,writeStarter,validStarter,canEnterStarter,type StarterChoice} from './play-entry';
export function GameArrival({onEnter,autoResume=false}:{onEnter:(mode:EntryMode)=>void;autoResume?:boolean}){
 const {session,loading:identityLoading}=useIdentity();const {value,save,loading:selfLoading,error:selfError}=useHigherSelf();const {model,loading,error,importStock,clear}=useHumanAvatar();const [consent,setConsent]=useState(false);
 const scope=session?.user.id??'guest';const [choice,setChoice]=useState<StarterChoice|null>(()=>validStarter(model?.stockId)?model.stockId:null);const [remembered]=useState(()=>{try{return readStarter(localStorage,scope)}catch{return null}});const [hasJourney]=useState(()=>{try{return hasSavedJourney(localStorage,scope)}catch{return false}});const [name,setName]=useState<string|null>(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');const displayName=name??value.name;
 function choose(next:StarterChoice){setNotice('');setChoice(next);if(next==='stylized')clear();else if(model?.stockId!==next)void importStock(next)}
 const configured=Boolean(backend&&import.meta.env.VITE_SOCIAL_WORLD_BETA==='true');
 const ready=!identityLoading&&!selfLoading&&!loading&&!busy;const signedIn=Boolean(session);const privateReady=Boolean(model&&!model.stockId&&choice===null);const characterReady=privateReady||canEnterStarter(choice,model?.stockId,loading);const eligible=ready&&characterReady&&Boolean(displayName.trim());
 async function enter(mode:EntryMode){if(!eligible||(mode==='shared'&&!canRequestShared(signedIn,configured,consent)))return;setBusy(true);setNotice('');try{if(!backend||signedIn)await save({...value,name:displayName.trim()});if(choice)try{writeStarter(localStorage,scope,choice)}catch{/* optional device preference */}onEnter(mode)}catch(e){setNotice(e instanceof Error?e.message:'Unable to save your character. Try again.')}finally{setBusy(false)}}
 // Resume Journey from the home page: restore the remembered supported character, then re-enter once it is ready.
 const resumed=useRef(false);const [resuming,setResuming]=useState(autoResume&&hasJourney);
 useEffect(()=>{if(!resuming||resumed.current||!ready)return;
  if(error){setResuming(false);return}
  // A remembered stock starter wins over the bootstrap look; otherwise the saved look is the supported character.
  if(remembered&&choice===null){choose(remembered);return}
  if(characterReady&&!displayName.trim()){setResuming(false);return}
  if(eligible){resumed.current=true;setResuming(false);void enter('solo')}
 },[resuming,ready,error,remembered,choice,model,characterReady,eligible,displayName]); // eslint-disable-line react-hooks/exhaustive-deps
 return <section className="game-arrival rounded-2xl border bg-card p-4 sm:p-6 space-y-4" aria-labelledby="game-arrival">
 <div><p className="text-xs uppercase tracking-widest text-muted-foreground">Your first adventure · World 001</p><h2 id="game-arrival" className="text-xl font-semibold">Choose your Higher Self</h2><p className="text-sm text-muted-foreground">Choose a human character, then step into the sanctuary. No wallet or purchase required.</p></div>
 <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
 <div className="rounded-xl border bg-[#d6e5d9] h-64 overflow-hidden" aria-label="Character selection 3D preview"><WorldCanvasBoundary><Canvas dpr={[1,1.25]} camera={{position:[2.1,1.55,3.5],fov:33}}><hemisphereLight args={['#fff8ed','#677b70',1.8]}/><directionalLight position={[4,6,3]} intensity={2.3}/><mesh rotation={[-Math.PI/2,0,0]} position={[0,-.025,0]}><circleGeometry args={[.9,40]}/><meshStandardMaterial color="#9baa92"/></mesh><Character appearance={{...value,name:displayName}}/><OrbitControls target={[0,1,0]} enablePan={false} minDistance={2.3} maxDistance={5}/></Canvas></WorldCanvasBoundary></div>
 <div className="space-y-3 min-w-0">{remembered&&!choice&&!model&&<Button variant="outline" disabled={!ready} onClick={()=>choose(remembered)}>Reload my last character choice</Button>}<div className="grid grid-cols-2 gap-2" role="group" aria-label="Choose human character">{stockAvatars.map((a,i)=><Button key={a.id} variant="outline" className="h-auto whitespace-normal py-3" aria-pressed={choice===a.id} disabled={!ready} onClick={()=>{if(validStarter(a.id))choose(a.id)}}>{i===0?'Human A · masculine':'Human B · feminine'}</Button>)}</div>
 <Button variant="outline" className="w-full" aria-pressed={choice==='stylized'} disabled={busy} onClick={()=>choose('stylized')}>Use lightweight character</Button>
 {resuming&&<p role="status" className="rounded-lg border border-[#c6ad71] p-2 text-sm">Restoring your traveler and last journey…</p>}<p role="status" className="text-sm">{loading?'Loading and checking human 3D asset…':characterReady&&model?.stockId?'Human character ready for this session.':privateReady?'Private imported character ready for this session.':characterReady?'Lightweight character ready.':'Choose a character to continue.'}</p>{error&&<p role="alert" className="text-sm text-destructive">{error}. You can retry or use the lightweight character.</p>}
 <p className="text-xs text-muted-foreground">Generic licensed 3D humans download on selection (about 5 MB); models stay in this tab. Only the selected stock ID is remembered on this device. Other players see generic representations, not your private likeness. <Link className="underline" to="/higher-self">Advanced customization</Link>.</p>
 <label className="block text-sm">Character name<Input aria-label="Starter character name" maxLength={60} disabled={busy} value={displayName} onChange={e=>setName(e.target.value)}/></label><p role="status" className="text-sm">{notice||selfError}</p><div className="rounded-lg border p-3 space-y-2"><h3 className="font-medium">Choose how to enter</h3>{backend&&!signedIn?<Button asChild variant="outline" className="w-full"><Link to="/account?next=play">Sign in to play online</Link></Button>:<p className="text-xs">{signedIn?'Signed in. Shared room access is checked by the server.':'Local preview; online accounts unavailable here.'}</p>}
 <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={consent} disabled={!signedIn||!configured||!ready} onChange={e=>setConsent(e.target.checked)}/>Share my room alias and virtual position with approved room participants.</label>
 <Button className="w-full" disabled={!eligible||!canRequestShared(signedIn,configured,consent)} onClick={()=>void enter('shared')}>Enter shared Lemuria</Button>
 <Button variant="outline" className="w-full" disabled={!eligible} onClick={()=>void enter('solo')}>{busy?'Saving…':hasJourney&&characterReady?'Resume Journey':'Enter Lemuria'}</Button>
 <p className="text-xs text-muted-foreground">{!configured?'Online beta is not enabled in this build. Solo play is available.':'Shared access requires an approved account and room; consent never grants membership. Solo play stays private unless you join a social preview.'}</p></div></div></div>
 <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 text-sm"><div className="rounded-lg border p-3"><strong>01 · Explore</strong><p className="text-muted-foreground">Walk the sanctuary and discover golden portals.</p></div><div className="rounded-lg border p-3"><strong>02 · Regenerate</strong><p className="text-muted-foreground">Plant and water three garden plots.</p></div><div className="rounded-lg border p-3"><strong>03 · Connect</strong><p className="text-muted-foreground">Meet approved travelers and plan a real mission.</p></div></div>
 </section>
}
