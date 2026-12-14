import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {journeyChapters,fieldNotes,practiceAchievements,JOURNEY_CHAPTERS,type JourneyContext} from './game-start';
import type {Campaign} from './sanctuary-campaign';
import {fetchAuthorizedMissions,missionUrl,type AuthorizedMission} from '../plugs/missions';
import {fetchPublishedEvents,type EventsResult} from '../plugs/community-card';
import {useIdentity} from '../plugs/identity';
import {playgroundOrigin} from '../plugs/playground-auth';

/** The eight chapters of the guided journey, with what is done and what is next. */
export function JourneyPanel({campaign,context}:{campaign:Campaign;context:JourneyContext}){
 const chapters=journeyChapters(campaign,context);const current=chapters.find(c=>!c.done);
 return <section aria-labelledby="journey-heading" className="space-y-2 rounded-xl border bg-card p-3">
  <div className="flex items-center justify-between gap-2"><h3 id="journey-heading" className="font-semibold">Your first journey</h3><span className="text-sm tabular-nums" aria-label="Chapters complete">{chapters.filter(c=>c.done).length}/{JOURNEY_CHAPTERS}</span></div>
  <ol className="space-y-1">{chapters.map(ch=><li key={ch.id} className={'rounded-lg border p-2 text-sm '+(ch===current?'border-emerald-600 bg-muted/40':'')}>
   <div className="flex items-center justify-between gap-2"><strong>{ch.number}. {ch.title}</strong><span className="text-xs">{ch.done?'Complete':ch===current?'In progress':ch.objectives.filter(o=>o.done).length+'/'+ch.objectives.length}</span></div>
   {ch===current&&<><p className="text-xs text-muted-foreground">{ch.summary}</p><ul className="mt-1 space-y-1">{ch.objectives.map(o=><li key={o.id} className="flex gap-2 text-xs"><span aria-hidden="true">{o.done?'✓':'○'}</span><span><span className={o.done?'line-through opacity-70':'font-medium'}>{o.title}</span>{!o.done&&<span className="block text-muted-foreground">{o.detail}</span>}</span></li>)}</ul></>}
  </li>)}</ol>
  <p className="text-xs text-muted-foreground">Journey progress is practice, saved in this browser for this account or guest. It never becomes verified XP.</p>
 </section>
}

/** Learning: approved lesson content, unlocked by completing the activity that teaches it. */
export function FieldNotes({campaign}:{campaign:Campaign}){
 const notes=fieldNotes(campaign);
 return <section aria-labelledby="field-notes" className="space-y-2 rounded-xl border bg-card p-3">
  <div className="flex items-center justify-between gap-2"><h3 id="field-notes" className="font-semibold">Field notes</h3><span className="text-sm tabular-nums">{notes.filter(n=>n.unlocked).length}/5</span></div>
  {notes.map(n=><details key={n.id} className="rounded-lg border p-2 text-sm" open={false}><summary className="cursor-pointer font-medium">{n.title} · {n.unlocked?'unlocked':'complete “'+n.activityTitle+'”'}</summary>{n.unlocked?<ul className="mt-1 list-disc space-y-1 pl-4 text-xs">{n.notes.map(t=><li key={t}>{t}</li>)}</ul>:<p className="mt-1 text-xs text-muted-foreground">Finish the activity to unlock these notes.</p>}</details>)}
  <p className="text-xs text-muted-foreground">From Lemuria's reviewed learning activities. General guidance, not site-specific advice or measurements.</p>
 </section>
}

/** Simulated achievements and verified contributions, kept visibly apart. */
export function ProgressLedger({campaign,orchardDone,verifiedXp,signedIn}:{campaign:Campaign;orchardDone:boolean;verifiedXp:number|null;signedIn:boolean}){
 const badges=practiceAchievements(campaign,orchardDone);
 return <section aria-label="Progress ledger" className="grid gap-2">
  <div className="rounded-xl border bg-card p-3"><h3 className="font-semibold">Practice achievements</h3><p className="text-xs text-muted-foreground">Simulated · this device · no XP, tokens or physical impact</p><ul className="mt-2 space-y-1 text-sm">{badges.map(b=><li key={b.id} className="flex justify-between gap-2"><span><span className={b.earned?'font-medium':''}>{b.title}</span><span className="block text-xs text-muted-foreground">{b.detail}</span></span><span className="text-xs">{b.earned?'Earned':'—'}</span></li>)}</ul></div>
  <div className="rounded-xl border border-emerald-700/50 bg-card p-3"><h3 className="font-semibold">Verified contributions</h3><p className="text-sm">{verifiedXp!==null?verifiedXp+' verified XP from Playground reviews.':signedIn?'Verified progress is unavailable right now.':'Sign in with Playground to see verified progress.'}</p><p className="text-xs text-muted-foreground">Only independently reviewed real-world evidence on Playground counts here. Nothing in this world adds to it.</p></div>
 </section>
}

/** Community: the social features that exist today, and only events Playground actually publishes. */
export function CommunityBoard({onMeet,onChat,localCount,onlineConnected}:{onMeet:()=>void;onChat:()=>void;localCount?:number|null;onlineConnected?:boolean}){
 return <section aria-labelledby="community-board" className="space-y-2 rounded-xl border bg-card p-3">
  <h3 id="community-board" className="font-semibold">Community board</h3>
  <ul className="space-y-1 text-sm">
   <li><button type="button" className="underline" onClick={onMeet}>Meet travelers</button> · see who is in your room and connect.</li>
   <li><button type="button" className="underline" onClick={onChat}>Room chat</button> · message travelers in the same room.</li>
   <li><Link className="underline" to="/sanctuary">Community Circle gathering</Link> · a local preview between two tabs of this browser.</li>
   <li><Link className="underline" to="/community">Your Lemuria membership and Playground account</Link> · check genuine membership, character card and verified progress.</li>
  </ul>
  <PublishedEvents/>
  <div role="status" aria-label="Live Now" className="rounded-lg border p-2 text-sm"><strong className="block">Live Now</strong><p>{onlineConnected?'Authorized room connected; no verified live event feed.':'Live event feed unavailable.'}</p>{localCount!=null&&<p className="text-xs text-muted-foreground">{localCount} other traveler{localCount===1?'':'s'} in this browser preview · not an online audience.</p>}</div>
 </section>
}

type EventsLoad=EventsResult|{state:'loading'}|{state:'error';message:string};
/** Only events Playground has published for Lemuria's node; never invented. */
export function PublishedEvents(){
 const {session}=useIdentity();
 return <PublishedEventsForAccount key={session?.user.id??'guest'}/>;
}
function PublishedEventsForAccount(){
 const [load,setLoad]=useState<EventsLoad>({state:'loading'});
 useEffect(()=>{let alive=true;fetchPublishedEvents().then(r=>{if(alive)setLoad(r)},e=>{if(alive)setLoad({state:'error',message:e instanceof Error?e.message:'Playground events are unavailable'})});return()=>{alive=false}},[]);
 const origin=playgroundOrigin;
 const message=load.state==='loading'?'Checking Playground for published events…':load.state==='unconfigured'?'Published events not connected. This build is not connected to Playground.':load.state==='unavailable'?'Published events unavailable. Playground has not enabled community events yet.':load.state==='error'?'Published events unavailable. '+load.message+'.':load.events.length?load.events.length+' published event'+(load.events.length===1?'':'s')+' from Playground.':'No published events right now.';
 return <div className="space-y-2 rounded-lg bg-muted p-2 text-sm"><strong className="block">Published events</strong><p role="status" aria-label="Published events">{message}</p>
  {load.state==='ready'&&load.events.length>0&&<ul className="space-y-2">{load.events.map(e=><li key={e.id} className="rounded-md border bg-card p-2"><p className="font-medium">{e.title}</p><p className="text-xs text-muted-foreground">{new Date(e.startsAt).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})} · {e.format==='in_world'?'In the Lemuria world':e.format==='online'?'Online':'In person'} · {e.locationLabel}</p>{e.summary&&<p className="text-xs">{e.summary}</p>}{e.url&&origin&&<a className="text-xs underline" href={origin+e.url} target={window.parent!==window?'_blank':undefined} rel="noopener noreferrer">Details and RSVP on Playground</a>}</li>)}</ul>}
  <p className="text-xs text-muted-foreground">Events come only from Playground; Lemuria never creates or invents them.</p></div>
}

type Load={state:'unconfigured'}|{state:'loading'}|{state:'error';message:string}|{state:'ready';missions:AuthorizedMission[]};
/** Real contribution: authorized Playground missions linked to Lemuria, with their evidence and review workflow. */
export function ContributionBoard(){
 const [load,setLoad]=useState<Load>({state:'loading'});
 useEffect(()=>{let alive=true;fetchAuthorizedMissions().then(m=>{if(alive)setLoad(m===null?{state:'unconfigured'}:{state:'ready',missions:m})},e=>{if(alive)setLoad({state:'error',message:e instanceof Error?e.message:'Playground missions are unavailable'})});return()=>{alive=false}},[]);
 const origin=playgroundOrigin;
 return <section aria-labelledby="contribution-board" className="space-y-3 rounded-xl border border-[#b6a16d] bg-card p-3">
  <div><p className="text-xs uppercase tracking-widest text-muted-foreground">Chapter {JOURNEY_CHAPTERS} · Real contribution</p><h3 id="contribution-board" className="font-semibold">Authorized Playground missions</h3></div>
  <div role="status" aria-label="Authorized missions status" className="text-sm">{load.state==='loading'?'Checking Playground for missions linked to Lemuria…':load.state==='unconfigured'?'This build is not connected to Playground, so no authorized missions can be listed.':load.state==='error'?load.message+'. Nothing is shown rather than guessed.':load.missions.length?load.missions.length+' authorized mission'+(load.missions.length===1?'':'s')+' linked to Lemuria.':'No authorized Lemuria missions are published yet. Draft missions stay unpublished until a Playground steward reviews and publishes them.'}</div>
  {load.state==='ready'&&load.missions.map(m=>{const url=missionUrl(m.id,m.version);return <article key={m.id+':'+m.version} className="space-y-1 rounded-lg border p-2 text-sm"><h4 className="font-medium">{m.title}</h4><p className="text-xs text-muted-foreground">{m.category}{m.expectedMinutes?' · about '+m.expectedMinutes+' min':''}{m.endsAt?' · open until '+new Date(m.endsAt).toLocaleDateString():''}</p>{m.steps.length>0&&<><p className="text-xs font-semibold">Steps</p><ol className="list-decimal pl-4 text-xs">{m.steps.map(s=><li key={s}>{s}</li>)}</ol></>}{m.evidenceRequirements.length>0&&<><p className="text-xs font-semibold">Evidence required</p><ul className="list-disc pl-4 text-xs">{m.evidenceRequirements.map(s=><li key={s}>{s}</li>)}</ul></>}<p className="text-xs"><strong>Permissions:</strong> {m.requiredPermissions}</p>{m.safetyNotes.map(s=><p key={s} className="text-xs"><strong>Safety:</strong> {s}</p>)}{url?<a className="inline-block underline" href={url} target={window.parent!==window?'_blank':undefined} rel="noopener noreferrer">Open on Playground</a>:<span className="text-xs text-muted-foreground">Playground's address is not configured here.</span>}</article>})}
  <div className="rounded-lg bg-muted p-2"><p className="text-sm font-semibold">How a real contribution is verified</p><ol className="list-decimal space-y-1 pl-4 text-xs"><li>Accept a published mission on Playground.</li><li>Obtain the landholder, steward or participant permissions it requires.</li><li>Do the work safely and submit private, dated evidence.</li><li>An independent steward, never yourself, reviews the evidence.</li><li>Only an approved review creates a verified contribution and XP on Playground.</li></ol></div>
  <p className="text-xs text-muted-foreground">Lemuria never accepts, reviews or scores missions and never publishes draft missions. Practice in this world does not count as a contribution.</p>
  {origin?<a className="block rounded-lg bg-primary px-3 py-2 text-center text-sm font-medium text-primary-foreground" href={origin} target={window.parent!==window?'_blank':undefined} rel="noopener noreferrer">Return to Playground</a>:<div className="space-y-2"><p role="status" className="text-sm">Playground return is unavailable until its address is configured. Your journey remains saved in this browser.</p><Link className="block rounded-lg border px-3 py-2 text-center text-sm font-medium" to="/">Back to Lemuria</Link></div>}
 </section>
}
