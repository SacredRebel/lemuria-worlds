// Missions inside the game: today's next step, the practice missions of Living Earth, what Playground has published, and
// your own verified missions. Practice is read from this device's Living Earth save; nothing is written, added or
// estimated. Real missions, proof, review and XP stay on Playground: this page only reads and links.
import {useMemo,useState} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {Check,Circle,Info,Leaf,Play,Sprout,TrendingUp} from 'lucide-react';
import {useIdentity} from '../../plugs/identity';
import {useCommunity} from '../../plugs/useCommunity';
import {missionUrl,missionsNotice,playgroundHome} from '../../plugs/missions';
import {Away,Progress} from '../../theme/kit';
import {CHAPTERS,MISSIONS,current,doneCount,missionDone,nextStep,stepCount,stepDone,type Chapter,type Mission,type Progress as Done} from '../../worlds/living-earth/missions';
import {readEarth} from '../../worlds/living-earth/save';
import {useMissions} from './useMissions';

const away=(path:string)=>playgroundHome+path;
const PLAY='/worlds/living-earth';

/** What this device has done in Living Earth: read only, never written from here. */
export function usePractice(){
 const {session}=useIdentity(),scope=session?.user.id??'guest';
 return useMemo(()=>{
  let progress:Done={},followed:string|null=null;
  try{const e=readEarth(localStorage,scope).earth;if(e){progress=e.progress;followed=e.followed}}catch{/* storage blocked: nothing done yet */}
  const mission=current(progress,followed),step=nextStep(progress,mission);
  return {progress,mission,step,done:doneCount(progress),all:MISSIONS.length,started:Object.keys(progress).length>0};
 },[scope]);
}

/** Today's one thing: the next step of the mission being followed. Also shown on Home. */
export function Today({compact}:{compact?:boolean}){
 const {progress,mission,step,done,all,started}=usePractice();
 if(!mission||!step)return <section className="ms-today" aria-label="Today"><em className="lm-chip not-italic">Today</em><p className="ms-head">All {all} practice missions done</p><Link className="lm-button" to={PLAY}><Play aria-hidden="true"/>Walk the land</Link></section>;
 const steps=mission.steps.filter(s=>stepDone(progress,mission,s)).length;
 return <section className="ms-today" aria-label="Today">
  <em className="lm-chip not-italic">Today · {CHAPTERS[mission.chapter].title}</em>
  <p className="ms-head">{mission.title}</p>
  <p className="ms-step">{step.text}{step.need>1&&<span> · {stepCount(progress,mission,step)} of {step.need}</span>}</p>
  {!compact&&<Progress label="Steps" done={steps} of={mission.steps.length}/>}
  <div className="ms-actions"><Link className="lm-button" data-main="" to={PLAY}><Play aria-hidden="true"/>{started?'Play':'Start'}</Link>
   {compact?<Link className="dash-link" to="/portal/missions">All missions</Link>:<span className="ms-count" aria-label={done+' of '+all+' practice missions done'}><b>{done}</b>/{all}</span>}</div>
 </section>;
}

function ChapterList({progress,open}:{progress:Done;open:Chapter}){
 return <div className="ms-chapters">{([1,2,3,4] as Chapter[]).map(c=>{
  const list=MISSIONS.filter(m=>m.chapter===c),done=list.filter(m=>missionDone(progress,m)).length;
  return <details key={c} open={c===open}><summary><span>{CHAPTERS[c].title}</span><small>{done} of {list.length}</small></summary>
   <ul className="ms-list">{list.map(m=><MissionRow key={m.id} m={m} progress={progress}/>)}</ul></details>;
 })}</div>;
}
function MissionRow({m,progress}:{m:Mission;progress:Done}){
 const done=missionDone(progress,m),steps=m.steps.filter(s=>stepDone(progress,m,s)).length;
 return <li data-done={done||undefined}>{done?<Check aria-label="done"/>:<Circle aria-label="not done yet"/>}<span title={m.why}>{m.title}</span><small className="ms-n">{steps}/{m.steps.length}</small></li>;
}

/** Published missions on Playground. Each opens there, where accepting, proof and review happen. */
function Published(){
 const {missions:all,error,retry}=useMissions(),q=(useSearchParams()[0].get('q')??'').trim().slice(0,100);
 const missions=q&&all?all.filter(m=>(m.title+' '+m.category).toLowerCase().includes(q.toLowerCase())):all;
 return <section className="ms-block" aria-labelledby="ms-real"><h3 id="ms-real">Real missions</h3>
  {q&&<p role="status">Searching for “{q}”. <Link className="dash-link" to="/portal/missions">Show every mission</Link></p>}
  {error?<p role="status">Mission library unavailable. <button type="button" className="dash-link" onClick={retry}>Retry</button></p>
   :missions===undefined?<p role="status">Loading missions…</p>
   :missions===null?<p>This build is not connected to Playground.</p>
   :!missions.length?<p>{q?'No published mission matches.':'No published missions yet.'}</p>
   :<ul className="lm-rows">{missions.slice(0,6).map(m=><li key={m.id+':'+m.version}><a className="lm-row" href={missionUrl(m.id,m.version,playgroundHome)??away('/missions')} target="_blank" rel="noopener noreferrer"><Leaf aria-hidden="true"/><span>{m.title}<small>{m.category}{m.expectedMinutes?' · '+m.expectedMinutes+' min':''}</small></span></a></li>)}</ul>}
  <div className="ms-links">{q&&<Away className="dash-link" href={away('/missions?q='+encodeURIComponent(q))}>Search “{q}” on Playground</Away>}<Away className="dash-link" href={away('/missions')}>{missions&&missions.length>6?'All '+missions.length+' on Playground':'Mission library'}</Away><Link className="dash-link" to="/regenerate">Real impact</Link></div>
 </section>;
}

/** Your own verified missions, as Playground returns them. */
function Yours(){
 const {session}=useIdentity(),{progress}=useCommunity();
 return <section className="ms-block" id="yours" aria-labelledby="ms-yours"><h3 id="ms-yours">Yours</h3>
  {!session?<p><Link className="dash-link" to="/sign-in?next=/portal/missions">Sign in with Playground</Link> to see your missions.</p>
   :progress?<div className="ms-stats"><p><b>{progress.activeCount}</b>active</p><p><b>{progress.completedCount}</b>verified</p><p><b>{progress.verifiedXp}</b>XP</p></div>
   :<p>No verified missions returned by Playground.</p>}
  <div className="ms-links"><Away className="dash-link" href={away('/my-missions')}>My missions</Away><Link className="dash-link" to="/portal/journey"><TrendingUp aria-hidden="true" className="ms-i"/>Progress</Link></div>
 </section>;
}

export function MissionsPage(){
 const {progress,mission}=usePractice(),[about,setAbout]=useState(false);
 return <div className="ms">
  <Today/>
  <section className="ms-block" aria-labelledby="ms-world"><h3 id="ms-world"><Sprout aria-hidden="true" className="ms-i"/>Living Earth</h3><ChapterList progress={progress} open={mission?.chapter??4}/></section>
  <Published/>
  <Yours/>
  <p className="ms-note"><button type="button" className="lm-chip" aria-expanded={about} onClick={()=>setAbout(o=>!o)}><Info aria-hidden="true" className="ms-i"/>Practice only</button>
   {about&&<span role="note">{missionsNotice} Practice missions are saved on this device and give no XP. Planned: accepting and following a real mission from inside the game.</span>}</p>
 </div>;
}
