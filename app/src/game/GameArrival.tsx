import {useEffect,useState} from 'react';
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
import {campaignKey,readCampaign} from './sanctuary-campaign';
import {journeyChapters} from './game-start';
import {readLibrary} from '../shared/world-library';
import {readStarter,writeStarter,validStarter,canEnterStarter,settleStarter,type StarterChoice} from './play-entry';
import {openPlaygroundPanel,PanelButton} from './PlaygroundPanel';
import {noteBody,useChosenCharacter} from '../avatar-pack/chosen-character';
import {StartGame} from './StartGame';
import {startGameEnabled} from './start-game';
export function GameArrival({onEnter}:{onEnter:(mode:EntryMode)=>void}){
 const {session,loading:identityLoading}=useIdentity();const {value,save,loading:selfLoading,error:selfError}=useHigherSelf();const {model,loading,error,importStock,clear}=useHumanAvatar();const hasCharacter=Boolean(useChosenCharacter().card?.body);const [consent,setConsent]=useState(false);
 const scope=session?.user.id??'guest';const [choice,setChoice]=useState<StarterChoice|null>(()=>validStarter(model?.stockId)?model.stockId:null);const [remembered]=useState(()=>{try{return readStarter(localStorage,scope)}catch{return null}});const [hasJourney]=useState(()=>{try{return localStorage.getItem(campaignKey(scope))!==null}catch{return false}});const [saved]=useState(()=>({campaign:readCampaign(campaignKey(scope)),context:{createdWorld:readLibrary(session?.user.id??'preview').length>0}}));const [chapters]=useState(()=>journeyChapters(saved.campaign,saved.context));const [name,setName]=useState<string|null>(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');const displayName=name??value.name;
 // A failed switch keeps the previous body loaded: show that body as chosen so entry is not blocked (issue #8).
 useEffect(()=>{const settled=settleStarter(choice,model?.stockId,loading,Boolean(error));if(settled!==choice)setChoice(settled)},[choice,model?.stockId,loading,error]);
 // A body that arrives by itself (the saved character, or the default) is the choice shown.
 useEffect(()=>{if(!loading&&validStarter(model?.stockId))setChoice(model.stockId)},[model?.stockId,loading]);
 function choose(next:StarterChoice){setNotice('');setChoice(next);noteBody(next);if(next==='stylized')clear();else if(model?.stockId!==next)void importStock(next)}
 const configured=Boolean(backend&&import.meta.env.VITE_SOCIAL_WORLD_BETA==='true');
 const ready=!identityLoading&&!selfLoading&&!loading&&!busy;const signedIn=Boolean(session);const privateReady=Boolean(model&&!model.stockId&&choice===null);const characterReady=privateReady||canEnterStarter(choice,model?.stockId,loading);// Stepping in never waits for a body: the simple figure stands in until it arrives. A blank name gets a plain one.
 const eligible=!identityLoading&&!selfLoading&&!busy;const entryName=displayName.trim()||'Traveler';
 async function enter(mode:EntryMode){if(!eligible||(mode==='shared'&&!canRequestShared(signedIn,configured,consent)))return;setBusy(true);setNotice('');try{if(!backend||signedIn)await save({...value,name:entryName});if(choice)try{writeStarter(localStorage,scope,choice);if(!hasCharacter&&choice===model?.stockId)noteBody(choice)}catch{/* optional device preference */}onEnter(mode)}catch(e){setNotice(e instanceof Error?e.message:'Unable to save your character. Try again.')}finally{setBusy(false)}}
 return <section className="game-arrival rounded-2xl border bg-card p-4 sm:p-6 space-y-4" aria-labelledby="game-arrival">
 <div><p className="text-[12px] uppercase tracking-widest text-muted-foreground">Your first adventure · World 001</p><h2 id="game-arrival" className="text-xl font-semibold">Choose your Higher Self</h2><p className="text-sm text-muted-foreground">Choose your character, then step into the sanctuary. No wallet or purchase required.</p></div>
 {startGameEnabled()&&<StartGame scope={scope} campaign={saved.campaign} context={saved.context} hasJourney={hasJourney} hasCharacter={hasCharacter} disabled={!eligible} onSanctuary={()=>void enter('solo')} onChooseCharacter={()=>openPlaygroundPanel('character')} enterLabel={busy?'Saving…':hasJourney&&characterReady?'Resume Journey':'Enter Lemuria'}/>}
 <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
 <div className="rounded-xl border bg-[#d6e5d9] h-64 overflow-hidden" aria-label="Character selection 3D preview"><WorldCanvasBoundary><Canvas dpr={[1,1.25]} camera={{position:[2.1,1.55,3.5],fov:33}}><hemisphereLight args={['#fff8ed','#677b70',1.8]}/><directionalLight position={[4,6,3]} intensity={2.3}/><mesh rotation={[-Math.PI/2,0,0]} position={[0,-.025,0]}><circleGeometry args={[.9,40]}/><meshStandardMaterial color="#9baa92"/></mesh><Character appearance={{...value,name:displayName}}/><OrbitControls target={[0,1,0]} enablePan={false} minDistance={2.3} maxDistance={5}/></Canvas></WorldCanvasBoundary></div>
 <div className="space-y-3 min-w-0"><Button variant={hasCharacter?'outline':'default'} className="w-full" aria-haspopup="dialog" disabled={busy} onClick={()=>openPlaygroundPanel('character')}>Choose your character</Button>
 {/* moves to Playground; kept folded until Paul confirms */}
 <details className="rounded-lg border p-3"><summary className="cursor-pointer text-sm">Having trouble? Use a simple character</summary><div className="space-y-3 pt-3">
 {remembered&&!choice&&!model&&<Button variant="outline" disabled={!ready} onClick={()=>choose(remembered)}>Reload my last character choice</Button>}<div className="grid grid-cols-2 gap-2" role="group" aria-label="Choose human character">{stockAvatars.map((a,i)=><Button key={a.id} variant="outline" className="h-auto whitespace-normal py-3" aria-pressed={choice===a.id} disabled={!ready} onClick={()=>{if(validStarter(a.id))choose(a.id)}}>{i===0?'Human A · masculine':'Human B · feminine'}</Button>)}</div>
 <Button variant="outline" className="w-full" aria-pressed={choice==='stylized'} disabled={busy} onClick={()=>choose('stylized')}>Use lightweight character</Button>
 <label className="block text-sm">Character name<Input aria-label="Starter character name" maxLength={60} disabled={busy} value={displayName} onChange={e=>setName(e.target.value)}/></label>
 </div></details>
 <p role="status" className="text-sm">{loading?'Loading and checking human 3D asset… You can step in now; it swaps in when it arrives.':characterReady&&model?.stockId?'Human character ready for this session.':privateReady?'Private imported character ready for this session.':characterReady?'Lightweight character ready.':'The simple figure stands in until your character arrives.'}</p>{error&&<p role="alert" className="text-sm text-destructive">{error}. You can retry or use the lightweight character.</p>}
 <p className="text-xs text-muted-foreground">Generic licensed 3D humans download on selection (about 5 MB); models stay in this tab. Only the selected stock ID is remembered on this device. Other players see generic representations, not your private likeness. <PanelButton kind="character" className="underline">Advanced customization</PanelButton>.</p>
<p role="status" className="text-sm">{notice||selfError}</p><div className="rounded-lg border p-3 space-y-2"><h3 className="font-medium">Choose how to enter</h3>{backend&&!signedIn?<Button asChild variant="outline" className="w-full"><Link to="/account?next=play">Sign in to play online</Link></Button>:<p className="text-xs">{signedIn?'Signed in. Shared room access is checked by the server.':'Local preview; online accounts unavailable here.'}</p>}
 <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={consent} disabled={!signedIn||!configured||!eligible} onChange={e=>setConsent(e.target.checked)}/>Share my room alias and virtual position with approved room participants.</label>
 <Button variant={startGameEnabled()?'outline':'default'} className="w-full" disabled={!eligible||!canRequestShared(signedIn,configured,consent)} onClick={()=>void enter('shared')}>Enter shared Lemuria</Button>
 {!startGameEnabled()&&<Button variant={hasCharacter?'default':'outline'} className="w-full" disabled={!eligible} onClick={()=>void enter('solo')}>{busy?'Saving…':hasJourney&&characterReady?'Resume Journey':'Enter Lemuria'}</Button>}
 <p className="text-xs text-muted-foreground">{!configured?'Online beta is not enabled in this build. Solo play is available.':'Shared access requires an approved account and room; consent never grants membership. Solo play stays private unless you join a social preview.'}</p></div></div></div>
 <section aria-label="Your first journey" className="space-y-2"><div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="font-medium">Your first journey · about 30 minutes</h3><span className="text-sm tabular-nums">{chapters.filter(c=>c.done).length}/{chapters.length} chapters</span></div><ol className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4 lg:grid-cols-8">{chapters.map(c=><li key={c.id} className={'rounded-lg border p-2 '+(c.done?'bg-muted':'')}><strong className="block">{c.number} · {c.title}</strong><span className="text-xs text-muted-foreground">{c.done?'Complete':c.summary}</span></li>)}</ol><p className="text-xs text-muted-foreground">Practice progress is saved in this browser. Verified contribution happens only through reviewed missions on Playground.</p></section>
 </section>
}
