import {useState} from 'react';
import {Link} from 'react-router-dom';
import {Button} from '../../shared/ui/button';
import {Away} from '../../theme/kit';
import {MissionAnchor} from '../../game/MissionLinks';
import {wishMission} from '../living-earth/missions';
import {provenance, twinLinks, twinPhases, zoneParticipation, zonesInPhase} from './bmr-twin';

export function BmrTwinPanel() {
  const [phase, setPhase] = useState(1);
  const [layer,setLayer]=useState<'existing'|'proposed'|'alternative'|'fictional'>('existing');
  const current = twinPhases.find((p) => p.number === phase) ?? twinPhases[0];
  return <section id="black-mountain-twin" className="scroll-mt-24 space-y-4 rounded-2xl border bg-card p-4 sm:p-6" aria-labelledby="bmr-twin-title">
    <div>
      <p className="text-[12px] uppercase tracking-widest text-muted-foreground">Conceptual digital twin</p>
      <h2 id="bmr-twin-title" className="text-2xl font-semibold">Black Mountain Ranch</h2>
      <p className="mt-1 text-sm">{provenance.disclaimer}</p>
    </div>
    <div className="flex flex-wrap gap-2">
      <Button asChild><Link to={twinLinks.walk}>Walk the concept world</Link></Button>
      <Button asChild variant="outline"><Link to={twinLinks.edit}>Remix the layout in World Builder</Link></Button>
      <Button asChild variant="outline"><Link to={twinLinks.design}>Plan land use</Link></Button>
      <Button asChild variant="outline"><Link to="/portal/map">Walk the real-ground map</Link></Button>
      <Button asChild variant="outline"><Away href="https://lemuria.life/black-mountain">Read the land plan</Away></Button>
    </div>
    <fieldset className="space-y-2 rounded-xl border p-3"><legend>Explore by evidence layer</legend>
      <div className="flex flex-wrap gap-2">{(['existing','proposed','alternative','fictional'] as const).map(k=><button key={k} type="button" aria-pressed={layer===k} onClick={()=>setLayer(k)} className={'rounded border px-3 py-2 text-sm '+(layer===k?'bg-muted font-semibold':'')}>{({existing:'Existing records',proposed:'Proposed development',alternative:'Alternative designs',fictional:'Fictional gameplay'})[k]}</button>)}</div>
      {layer==='existing'&&<p>Recorded terrain, parcel and environmental information: use the existing map viewer and its layer controls. Records are not a current survey or site access approval. <Link className="underline" to="/portal/map">Open recorded-ground map</Link></p>}
      {layer==='proposed'&&<p>Phases below are proposed, not built or approved. The recorded terrain is unchanged.</p>}
      {layer==='alternative'&&<p>Editable design concepts are separate from recorded land and the proposed masterplan. <Link className="underline" to={twinLinks.edit}>Open World Builder</Link></p>}
      {layer==='fictional'&&<p>Practice garden and game architecture are simulations. <Link className="underline" to="/worlds/living-earth" onClick={()=>wishMission('seed-of-tomorrow')}>Play THE SEED OF TOMORROW</Link></p>}
    </fieldset>
    <Button asChild><Link to="/worlds/living-earth" onClick={()=>wishMission('seed-of-tomorrow')}>Begin THE SEED OF TOMORROW</Link></Button>
    <p className="text-sm">Optional real-world learning: <MissionAnchor id="soil-01" version={1}>Document a soil baseline</MissionAnchor> (draft catalog reference; only if approved and permitted, never ranch access).</p>
    {layer==='proposed'&&<><div className="lm-filters"><label>Phase <select value={phase} onChange={(e) => setPhase(Number(e.target.value))}>{twinPhases.map((p) => <option key={p.id} value={p.number}>{p.number} · {p.title}</option>)}</select></label></div>
    <div className="space-y-3">
      <p className="text-sm">{current.summary}</p>
      <p className="rounded-lg bg-muted p-3 text-xs"><strong>Gate before anything physical:</strong> {current.gate}</p>
      <div className="grid gap-3 md:grid-cols-2">
        {zonesInPhase(current.number).map((z) => {
          const part = zoneParticipation(z);
          return <article key={z.id} className="rounded-xl border p-3">
            <p className="text-[12px] uppercase tracking-wide text-muted-foreground">{z.theme}</p>
            <h3 className="font-semibold">{z.title}</h3>
            <p className="mt-1 text-sm">{z.description}</p>
            <ul className="mt-2 space-y-1 text-sm">
              {z.missions.map((m) => <li key={m.id} className="flex flex-wrap items-center gap-2">
                <MissionAnchor id={m.id} version={m.version}>{m.title}</MissionAnchor>
                <span className="rounded bg-muted px-1.5 text-xs">{m.status}</span>
                <span className="text-xs text-muted-foreground">{m.remote ? 'remote or your own site' : 'your own permitted site only'}</span>
              </li>)}
            </ul>
            {!part.onSiteAllowed && <p className="mt-2 text-xs text-[#ffd0a8]">No on-site work at the ranch: written permission is not on file.</p>}
          </article>;
        })}
      </div>
    </div>
    </>}
    <details className="text-sm">
      <summary className="cursor-pointer font-medium">What the twin still needs before it can be accurate</summary>
      <ul className="mt-2 list-disc pl-5">{provenance.dataLayersRequired.map((l) => <li key={l}>{l}</li>)}</ul>
      <p className="mt-2 text-xs text-muted-foreground">Sources: {provenance.sources.map((s) => s.title).join('; ')}</p>
    </details>
  </section>;
}
