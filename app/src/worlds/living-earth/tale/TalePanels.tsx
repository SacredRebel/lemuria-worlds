// The story's sheets: prologue, conversations, lessons, the design table, the song and the last evening; and the
// story's part of the journal, pack and map. Plain buttons throughout, so keyboard, touch, gamepad and readers all work.
import {useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {DESTINATIONS,ITEMS,KEEPS,PEOPLE,person,SITES,TONES,type PersonId,type Tone} from './places';
import {FACES,freshPavilion,PLANS,readings,ROOFS,TRIMS,verdict,WALLS,type Pavilion} from './pavilion';
import {lesson,mirrored,PATTERN,PATTERN_LEAST,pressMix,QUIET,shuffled,type Lesson} from './lessons';
import {CHOICES,canMake,finished,hasTool,helpers,RECIPES,siteStage,toneList,TOOLS,trust,type ChoiceId} from './tale';
import {countOf,isOpen,LINE_INFO,lineQuests,met,questOf,QUESTS,questsDone,STORY} from './quests';
import {DEEDS,deedDone,rank} from './deeds';
import {eveningLines,nodeOf,optionsOf,promiseLine,said} from './talk';
import {BEAT,playSong,playTone} from './tones';
import type {TaleGame,TaleSheet} from './useTale';
import './tale.css';
type P={game:TaleGame;volume:number;reduced:boolean};
export function sheetTitle(s:TaleSheet){return s.kind==='intro'?STORY:s.kind==='talk'||s.kind==='gift'?person(s.who).name:s.kind==='party'?'A mending day':s.kind==='lesson'?lesson(s.id).title:s.kind==='design'?'Drawing board':s.kind==='song'?'The seven notes':'The evening at the commons'}
export function TaleSheetView({game,sheet,volume,reduced}:P&{sheet:TaleSheet}){
 const p={game,volume,reduced};
 return sheet.kind==='intro'?<Intro {...p}/>:sheet.kind==='talk'?<Talk key={sheet.at} {...p} s={sheet}/>:sheet.kind==='gift'?<Gift {...p} who={sheet.who}/>:sheet.kind==='party'?<Party {...p}/>:sheet.kind==='lesson'?<LessonView key={sheet.id} {...p} l={lesson(sheet.id)}/>:sheet.kind==='design'?<Design {...p}/>:sheet.kind==='song'?<Song {...p}/>:<Evening {...p}/>;
}
/** The first thing to press takes the focus, so Enter, or A on a gamepad, always goes on. */
function Go({children,on,first,testid}:{children:ReactNode;on:()=>void;first?:boolean;testid?:string}){const b=useRef<HTMLButtonElement>(null);useEffect(()=>{if(first)b.current?.focus({preventScroll:true})},[first]);return<button ref={b} type="button" className="earth-main" data-testid={testid} onClick={on}>{children}</button>}

const PAGES=[
 ['They say there was once a land that listened first and built second. Before anyone moved a stone, they sat with the hill for a year.','People came to it with nothing much. They kept a spring in the middle, and the spring kept a song: seven notes, one for each thing a village needs.'],
 ['Seven neighbours each looked after a note. Then came a busy year, and another. Nobody quarrelled. They only stopped asking each other how things were.','One morning the spring was quiet, and nobody could say since when.'],
 ['You arrive on an ordinary morning, with empty hands. There is a path, a garden, a smell of onions, and someone by the path who seems to have been expecting you.','There is no enemy here and no hurry. Walk, ask, mend, make, and see what comes back.']];
function Intro({game}:P){const [n,setN]=useState(0),done=()=>{game.put(t=>({...t,intro:true}));game.close()};return<div className="tale-intro" data-testid="tale-intro"><p className="earth-dim">Prologue · {n+1} of {PAGES.length}</p>{PAGES[n].map(t=><p key={t}>{t}</p>)}
  <Go key={n} first on={()=>n<PAGES.length-1?setN(n+1):done()}>{n<PAGES.length-1?'Go on':'Step onto the land'}</Go><button type="button" className="earth-link" onClick={done}>Skip the prologue</button>
  <p className="earth-dim">An original story made up for this game. It is not history, not anyone’s tradition, and says nothing about the real land.</p></div>}

function Talk({game,s}:P&{s:Extract<TaleSheet,{kind:'talk'}>}){
 const c={t:game.tale,w:game.world},p=person(s.who),first=useRef<HTMLButtonElement>(null);useEffect(()=>{first.current?.focus({preventScroll:true})},[]);
 const node=s.note?null:nodeOf(s.at,c),options=node?optionsOf(node,c):[{text:'You are welcome.'}];
 return<div className="tale-talk" data-testid="tale-talk" data-node={s.at} style={{['--who' as string]:p.colour}}><p className="earth-dim">{p.role} · {trust(c.t,p.id)>=6?'an old friend by now':trust(c.t,p.id)>=2?'a friend':'a neighbour'}</p><blockquote aria-live="polite">{s.note??said(node!,c)}</blockquote>
  <div role="group" aria-label="Your answer">{options.map((o,i)=><button key={o.text} ref={i?undefined:first} type="button" onClick={()=>s.note?game.close():game.answer(s,o)}>{o.text}</button>)}</div>{node?.options?.some(o=>o.choose)&&<p className="earth-dim">This is remembered. There is no wrong answer.</p>}</div>;
}
function Gift({game,who}:P&{who:PersonId}){const have=RECIPES.filter(r=>game.tale.made[r.id]>0);return<><p>What will you give {person(who).name}?</p><div className="earth-choices">{have.map(r=><button key={r.id} type="button" onClick={()=>game.gift(who,r.id)}><b>{r.name}</b><small>You have {game.tale.made[r.id]}</small></button>)}</div>{!have.length&&<p>You have nothing made yet. Your Pack shows what you can make.</p>}<button type="button" onClick={game.close}>Another time</button></>}
function Party({game}:P){const h=helpers(game.tale),left=SITES.filter(s=>siteStage(game.tale,s.id)<3);return<><p>Choose a place. The neighbours who know you best bring the tools and materials. They will wait there for you, and you do the next stage together.</p><p>{h.length>1?'Coming: '+h.map(i=>person(i).name).join(', ')+'.':'Nobody knows you well enough yet. Bring two people something you made, or finish a quest for them.'}</p>
  <ul className="earth-list">{left.map(s=><li key={s.id}><span>{s.name}<small>Stage {siteStage(game.tale,s.id)+1} of 3</small></span><button type="button" disabled={h.length<2} onClick={()=>game.party(s.id)}>Meet here<span className="sr-only">: {s.name}</span></button></li>)}</ul>{!left.length&&<p>Every place is mended. Come and eat instead.</p>}</>}

// ---- Lessons ----
function LessonView({game,l,volume,reduced}:P&{l:Lesson}){
 const [done,setDone]=useState(false),win=()=>{setDone(true);game.learnt(l.id)};
 return<div data-testid="tale-lesson" data-lesson={l.id}><p className="earth-dim">{l.place}</p><p>{l.intro}</p>{l.quiet&&<p className="earth-note">{QUIET}</p>}
  {l.type==='order'?<Order l={l} win={win} done={done}/>:l.type==='quiz'?<Quiz l={l} win={win}/>:l.type==='mix'?<Mix l={l} win={win}/>:l.type==='breath'?<Breath win={win} reduced={reduced} done={done}/>:l.type==='tones'?<Bars win={win} volume={volume}/>:<Tiles win={win}/>}
  {done&&<><p role="status" className="tale-learned" data-testid="tale-learned">{l.learned}</p><Go first on={game.close}>Back to the land</Go></>}</div>;
}
function Order({l,win,done}:{l:Extract<Lesson,{type:'order'}>;win:()=>void;done:boolean}){
 const mix=useMemo(()=>shuffled(l.items.length),[l]),[n,setN]=useState(0),[msg,setMsg]=useState('');
 return<><p><b>{l.ask}</b></p><ol className="tale-order">{l.items.slice(0,n).map(i=><li key={i.text}>{i.text}<small>{i.why}</small></li>)}</ol>
  {!done&&<div className="tale-stack" role="group" aria-label="What comes next">{mix.filter(i=>i>=n).map(i=><button key={i} type="button" data-right={i===n||undefined} onClick={()=>{if(i!==n){setMsg('Not yet. Something has to happen before that.');return}setMsg('');setN(n+1);if(n+1===l.items.length)win()}}>{l.items[i].text}</button>)}</div>}<p role="status">{msg}</p></>;
}
function Quiz({l,win}:{l:Extract<Lesson,{type:'quiz'}>;win:()=>void}){
 const [n,setN]=useState(0),[got,setGot]=useState<{right:boolean;reply:string}|null>(null),q=l.questions[n],last=n===l.questions.length-1;
 return<><p className="earth-dim">{n+1} of {l.questions.length}</p><p><b>{q.ask}</b></p><div className="tale-stack" role="group" aria-label="Answers">{q.options.map(o=><button key={o.text} type="button" data-right={o.right} disabled={got?.right} aria-pressed={got?.reply===o.reply} onClick={()=>{setGot({right:Boolean(o.right),reply:o.reply});if(o.right&&last)win()}}>{o.text}</button>)}</div><p role="status">{got?.reply}</p>{got?.right&&!last&&<Go first on={()=>{setN(n+1);setGot(null)}}>Next</Go>}</>;
}
function Mix({l,win}:{l:Extract<Lesson,{type:'mix'}>;win:()=>void}){
 const [v,setV]=useState(()=>l.parts.map(p=>p.start)),[msg,setMsg]=useState('');
 return<><p><b>{l.ask}</b></p>{l.parts.map((p,i)=><label key={p.label} className="tale-slide">{p.label} <output>{v[i]}</output><input type="range" min={0} max={100} step={1} value={v[i]} onChange={e=>setV(v.map((x,k)=>k===i?Number(e.target.value):x))}/></label>)}<Go on={()=>{const r=pressMix(l,v);setMsg(r.text);if(r.ok)win()}}>Try it</Go><p role="status">{msg}</p></>;
}
const BREATHS=4,PHASES=[['Grow',4],['Wait',2],['Shrink',5],['Rest',1]] as const,ROUND=12;
function Breath({win,reduced,done}:{win:()=>void;reduced:boolean;done:boolean}){
 const [t,setT]=useState(-1),won=useRef(false);useEffect(()=>{if(t<0)return;const from=performance.now()-t*1000,i=window.setInterval(()=>setT(Math.min(BREATHS*ROUND,(performance.now()-from)/1000)),reduced?500:50);return()=>window.clearInterval(i)},[t<0,reduced]);// eslint-disable-line react-hooks/exhaustive-deps -- starts once
 useEffect(()=>{if(t>=BREATHS*ROUND&&!won.current){won.current=true;win()}},[t,win]);
 const s=Math.max(0,t)%ROUND;let k=0,left=s;while(k<3&&left>=PHASES[k][1]){left-=PHASES[k][1];k++}const size=t<0||t>=BREATHS*ROUND?.4:k===0?.4+.6*left/4:k===1?1:k===2?1-.6*left/5:.4;
 return<><div className="tale-breath" aria-hidden="true"><i style={{transform:'scale('+(reduced?.7:size)+')'}}/><b>{t<0?'Ready when you are':done?'':PHASES[k][0]}</b></div>{t<0?<Go first on={()=>setT(0)}>Begin</Go>:!done&&<p role="status">Circle {Math.min(BREATHS,Math.floor(t/ROUND)+1)} of {BREATHS}. Follow it, or just watch.</p>}</>;
}
export function Bars({win,volume}:{win:()=>void;volume:number}){
 const [line,setLine]=useState<Tone[]>([]),won=useRef(false);
 return<><p><b>Play seven notes that end where they began.</b></p><div className="tale-bars" role="group" aria-label="Bars">{TONES.map((q,i)=><button key={q.id} type="button" style={{background:q.colour,height:150-i*11}} onClick={()=>{playTone(q.id,volume);const n=[...line,q.id].slice(-7);setLine(n);if(n.length===7&&n[0]===n[6]&&!won.current){won.current=true;win()}}}>{q.name}</button>)}</div><p role="status" className="tale-phrase">{line.length?line.map(i=>TONES.find(q=>q.id===i)!.name).join(' · '):'Nothing yet.'}</p><div className="earth-row"><button type="button" disabled={!line.length} onClick={()=>playSong(line,volume)}>Hear it back</button><button type="button" onClick={()=>setLine([])}>Start again</button></div></>;
}
function Tiles({win}:{win:()=>void}){
 const [ink,setInk]=useState(0),[cells,setCells]=useState<Record<number,number>>({}),[taps,setTaps]=useState(0),won=useRef(false),C=TRIMS.map(t=>t.colour);
 return<><p><b>Paint at least {PATTERN_LEAST} times.</b></p><div className="earth-row" role="group" aria-label="Colour">{TRIMS.map((t,i)=><button key={t.id} type="button" aria-pressed={ink===i} onClick={()=>setInk(i)}><i style={{background:t.colour}}/>{t.label}</button>)}</div>
  <div className="tale-tiles" role="group" aria-label="Pattern">{Array.from({length:PATTERN*PATTERN},(_,i)=><button key={i} type="button" aria-label={'Row '+(Math.floor(i/PATTERN)+1)+', tile '+(i%PATTERN+1)+(cells[i]===undefined?'':', '+TRIMS[cells[i]].label)} style={cells[i]===undefined?undefined:{background:C[cells[i]]}} onClick={()=>{setCells(c=>({...c,...Object.fromEntries(mirrored(i).map(k=>[k,ink]))}));setTaps(taps+1);if(taps+1>=PATTERN_LEAST&&!won.current){won.current=true;win()}}}/>)}</div></>;
}

// ---- Making ----
function Design({game}:P){
 const [p,setP]=useState<Pavilion>(game.tale.pavilion??freshPavilion()),pick=<K extends keyof Pavilion>(k:K,label:string,all:readonly{id:Pavilion[K];label:string;note?:string}[])=><fieldset><legend>{label}</legend><div className="earth-row">{all.map(o=><button key={String(o.id)} type="button" aria-pressed={p[k]===o.id} title={o.note} onClick={()=>setP({...p,[k]:o.id})}>{o.label}</button>)}</div><p className="earth-dim">{all.find(o=>o.id===p[k])?.note}</p></fieldset>;
 return<div data-testid="tale-design"><p>Who is it for? Choose, watch what changes, and build it on the marked ground beside you.</p>
  {pick('plan','Plan',PLANS)}{pick('wall','Walls',WALLS)}{pick('roof','Roof',ROOFS)}{pick('face','Front faces',FACES)}{pick('open','Open sides',([1,2,3,4] as const).map(n=>({id:n,label:String(n)})))}{pick('trim','Colour',TRIMS)}
  <h3>How it would behave</h3><ul className="tale-meters">{readings(p).map(r=><li key={r.id}><b>{r.label}</b><i role="img" aria-label={r.score+' of 4'}>{[1,2,3,4].map(n=><em key={n} data-on={n<=r.score||undefined}/>)}</i><small>{r.why}</small></li>)}</ul><p><b>{verdict(p)}</b></p>
  <Go on={()=>{game.put(t=>({...t,pavilion:p}));game.close();game.send({kind:'design'})}}>Build it</Go><p className="earth-dim">A teaching model with rules of thumb, not engineering or a permit drawing. It is yours in this game only and gives no right to any land or building.</p></div>;
}
function Song({game,volume}:P){
 const known=toneList(game.tale),[line,setLine]=useState<Tone[]>(game.tale.song);
 return<div data-testid="tale-song"><p>Seven notes, seven neighbours. Any order is a song.</p><div className="tale-stack" role="group" aria-label="Notes">{TONES.map(q=><button key={q.id} type="button" disabled={!known.includes(q.id)||line.includes(q.id)} onClick={()=>{playTone(q.id,volume);setLine([...line,q.id])}}><i style={{background:q.colour}}/><b>{q.name}</b> <small>{q.means}, from {person(q.who).name}</small></button>)}</div>
  <p role="status" className="tale-phrase">{line.length?line.map(i=>TONES.find(q=>q.id===i)!.name).join(' · '):'Choose the first note.'}</p><div className="earth-row"><button type="button" disabled={!line.length} onClick={()=>playSong(line,volume)}>Hear it</button><button type="button" disabled={!line.length} onClick={()=>setLine([])}>Start again</button></div>
  {line.length===7&&<Go first on={()=>{game.put(t=>({...t,song:line}));playSong(line,volume);game.close();game.send({kind:'song'})}}>Give it to the spring</Go>}</div>;
}
function Evening({game,volume}:P){
 const lines=useMemo(()=>eveningLines(game.tale),[game.tale]),[n,setN]=useState(0),promise=game.tale.choice.promise,[sung,setSung]=useState(-1);
 useEffect(()=>{if(sung<0||sung>=7)return;const t=window.setTimeout(()=>setSung(sung+1),BEAT*1000);return()=>window.clearTimeout(t)},[sung]);
 if(n<lines.length)return<div className="tale-talk" data-testid="tale-evening" style={{['--who' as string]:person(lines[n].who).colour}}><p className="earth-dim">{person(lines[n].who).name}</p><blockquote aria-live="polite">{lines[n].text}</blockquote><Go key={n} first on={()=>setN(n+1)}>{n===lines.length-1?'Play the song':'Listen'}</Go></div>;
 if(sung<7)return<div className="tale-talk" data-testid="tale-evening"><blockquote>{sung<0?'Everyone is quiet. Your hands know the order.':game.tale.song.slice(0,sung+1).map(i=>TONES.find(q=>q.id===i)!.name).join(' · ')}</blockquote><p className="earth-dim">{sung>=0&&'“'+TONES.find(q=>q.id===game.tale.song[Math.min(6,sung)])?.means+'”'}</p>{sung<0&&<Go first on={()=>{playSong(game.tale.song,volume);setSung(0)}}>Begin</Go>}</div>;
 return<div className="tale-talk" data-testid="tale-evening"><p>Nobody claps. Somewhere below the garden, the spring has gone on without you: the same seven notes, very low, round and round.</p>{!promise?<><blockquote>“One thing,” says Oriel, “so that it does not go quiet again. What do we promise?”</blockquote><div className="tale-stack" role="group" aria-label="The promise">{CHOICES.promise.map(o=><button key={o.id} type="button" onClick={()=>game.put(t=>({...t,choice:{...t.choice,promise:o.id}}))}>“{o.label}.”</button>)}</div></>
  :<><blockquote>“{promiseLine(game.tale)}.” They say it together, not quite in time.</blockquote><p>The story ends here. The village does not: there are places to mend, people to know, and a song to change whenever you like.</p><Go first testid="tale-end" on={()=>{game.close();game.send({kind:'evening'})}}>Stay a while</Go></>}</div>;
}

// ---- Journal, pack and map parts ----
const Bar=({a,b}:{a:number;b:number})=><i className="tale-bar" role="img" aria-label={a+' of '+b}><em style={{width:a/b*100+'%'}}/></i>;
export function TaleJournal({game}:{game:TaleGame}){
 const t=game.tale,w=game.world,r=rank(t),lead=game.quest;
 return<div data-testid="tale-journal"><h3>{STORY}</h3><p><b>{r.name}</b> · {questsDone(t)} of {QUESTS.length} quests{r.next?' · '+r.next.name+' after '+r.next.more+' more':''}</p><Bar a={questsDone(t)} b={QUESTS.length}/><p className="earth-dim">Names, not prizes: nothing here is worth anything outside the game or gives a right to any land or building.</p>
  <ul className="tale-tones" aria-label="Notes you carry">{TONES.map(q=>toneList(t).includes(q.id)?<li key={q.id} style={{background:q.colour}} title={q.means}>{q.name}</li>:<li key={q.id} data-off><span className="sr-only">Not heard yet</span>·</li>)}</ul>
  {(Object.keys(LINE_INFO) as (keyof typeof LINE_INFO)[]).map(l=>{const i=LINE_INFO[l],all=lineQuests(l),n=finished(t,l),open=isOpen(t,l),q=open?questOf(t,l):null,on=lead?.line===l;
   return<details key={l} className="tale-line" data-line={l} open={on}><summary><b>{i.title}</b> <small>{n>=all.length?'complete':open?n+' of '+all.length:'not met yet'}</small></summary>
    {!open&&<p className="earth-dim">Opens as the story goes on{i.who?', or when you meet '+person(i.who).name:''}.</p>}{q&&<div data-quest={q.id}><h4>{q.title}</h4><p>{q.why}</p><ol>{q.steps.map(s=><li key={s.id} data-done={met(t,w,q,s)||undefined}>{s.text}{s.need>1?' ('+countOf(t,w,q,s)+' of '+s.need+')':''}</li>)}</ol><button type="button" aria-pressed={on} onClick={()=>game.put(x=>({...x,follow:l}))}>{on?'Following':'Follow'}</button></div>}
    {n>0&&<ul>{all.slice(0,n).map(d=><li key={d.id}>✓ {d.title}. <i>{d.learned}</i></li>)}</ul>}</details>})}
  {(Object.keys(CHOICES) as ChoiceId[]).some(c=>t.choice[c])&&<><h3>What you chose</h3><ul>{(Object.keys(CHOICES) as ChoiceId[]).filter(c=>t.choice[c]).map(c=><li key={c}>{game.chose(c)}</li>)}</ul></>}
  <h3>Neighbours</h3><ul className="earth-list">{PEOPLE.map(p=>t.met.includes(p.id)?<li key={p.id}><span><b>{p.name}</b>, {p.role.toLowerCase()}<small>{p.about} At {p.place}.</small></span><small>{trust(t,p.id)>=6?'Old friend':trust(t,p.id)>=2?'Friend':'Neighbour'}</small></li>:<li key={p.id}><span>Someone at {p.place}<small>Not met yet</small></span></li>)}</ul>
  <h3>Achievements</h3><p className="earth-dim">{DEEDS.filter(d=>deedDone(d,t,w)).length} of {DEEDS.length}</p><ul className="tale-deeds">{DEEDS.map(d=>{const[a,b]=d.at(t,w);return<li key={d.id} data-done={a>=b||undefined}><b>{d.name}</b><small>{d.how}{a<b&&b>1?' · '+a+' of '+b:''}</small></li>})}</ul>
  <h3>Keepsakes</h3><p className="earth-dim">{t.found.length} of {KEEPS.length}. Each waits on a flat stone under a small glint.</p><ul className="earth-list">{KEEPS.map(k=>t.found.includes(k.id)?<li key={k.id}><span><b>{k.name}</b><small>{k.lore}</small></span></li>:<li key={k.id}><span>Something near the {k.near}</span></li>)}</ul></div>;
}
export function TalePack({game}:{game:TaleGame}){const t=game.tale;return<div data-testid="tale-pack"><h3>Gathered</h3><p className="earth-dim">Twelve of each at most. Spots rest until the next garden day.</p><ul className="tale-items">{ITEMS.map(i=><li key={i.id}><i style={{background:i.colour}}/><b>{t.pack[i.id]}</b> {i.name}<small>{i.from}</small></li>)}</ul>
  <h3>Tools</h3><p>{TOOLS.filter(q=>hasTool(t,q.id)).map(q=>q.name+' (from '+person(q.from).name+')').join(', ')||'None yet. People lend theirs when you meet them.'}</p>
  <h3>Make</h3><div className="earth-choices">{RECIPES.map(r=><button key={r.id} type="button" disabled={!canMake(t,r.id)} onClick={()=>void game.make(r.id)}><b>{r.name}{t.made[r.id]?' × '+t.made[r.id]:''}</b><small>{Object.entries(r.needs).map(([k,n])=>n+' '+ITEMS.find(i=>i.id===k)!.name.toLowerCase()).join(' + ')}</small></button>)}</div><p className="earth-dim">Give what you make to anyone you have met: talk to them and choose “I made you something”.</p></div>}
export function DestinationGuide({game,go}:{game:TaleGame;go:(x:number,z:number,name:string,to:{x:number;z:number})=>void}){const t=game.tale;
 return<div data-testid="tale-guide"><h3>Destination guide</h3><ul className="tale-places">{DESTINATIONS.map(d=>{const q=lineQuests(d.line).length,mended=d.sites.filter(s=>siteStage(t,s)>=3).length,kept=d.keeps.filter(k=>t.found.includes(k)).length;return<li key={d.line}><div><b>{d.name}</b><p>{d.about}</p><p className="earth-dim">{d.todo}</p><small>{finished(t,d.line)} of {q} quests · {mended} of {d.sites.length} places mended{d.keeps.length?' · '+kept+' of '+d.keeps.length+' keepsakes':''}</small></div><button type="button" onClick={()=>go(d.at.x,d.at.z,d.name,d.to)}>Go<span className="sr-only"> to {d.name} (guide)</span></button></li>})}</ul></div>}
