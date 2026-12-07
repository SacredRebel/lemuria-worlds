import {useState} from 'react';
import {Link} from 'react-router-dom';
import {Button} from '../../shared/ui/button';
import {MissionAnchor} from '../../game/MissionLinks';
import {provenance, twinLinks, twinPhases, zoneParticipation, zonesInPhase} from './bmr-twin';

export function BmrTwinPanel() {
  const [phase, setPhase] = useState(1);
  const current = twinPhases.find((p) => p.number === phase) ?? twinPhases[0];
  return <section id="black-mountain-twin" className="scroll-mt-24 space-y-4 rounded-2xl border bg-card p-4 sm:p-6" aria-labelledby="bmr-twin-title">
    <div>
      <p className="text-xs uppercase tracking-widest text-muted-foreground">Conceptual digital twin</p>
      <h2 id="bmr-twin-title" className="text-2xl font-semibold">Black Mountain Ranch</h2>
      <p className="mt-1 text-sm">{provenance.disclaimer}</p>
    </div>
    <div className="flex flex-wrap gap-2">
      <Button asChild><Link to={twinLinks.walk}>Walk the concept world</Link></Button>
      <Button asChild variant="outline"><Link to={twinLinks.edit}>Remix the layout in World Builder</Link></Button>
      <Button asChild variant="outline"><Link to={twinLinks.design}>Plan land use</Link></Button>
      <Button asChild variant="outline"><a href="https://black-mountain-spatial.vercel.app/twin/" target="_blank" rel="noopener noreferrer">Walk the real-ground map</a></Button>
      <Button asChild variant="outline"><a href="https://lemuria.life/black-mountain" target="_blank" rel="noopener noreferrer">Read the land plan</a></Button>
    </div>
    <div role="tablist" aria-label="Masterplan phases" className="flex flex-wrap gap-2">
      {twinPhases.map((p) => <button key={p.id} role="tab" aria-selected={p.number === phase} onClick={() => setPhase(p.number)} className={'rounded-full border px-3 py-1 text-sm ' + (p.number === phase ? 'bg-[#173e36] text-white' : 'hover:bg-accent')}>Phase {p.number} · {p.title}</button>)}
    </div>
    <div role="tabpanel" className="space-y-3">
      <p className="text-sm">{current.summary}</p>
      <p className="rounded-lg bg-muted p-3 text-xs"><strong>Gate before anything physical:</strong> {current.gate}</p>
      <div className="grid gap-3 md:grid-cols-2">
        {zonesInPhase(current.number).map((z) => {
          const part = zoneParticipation(z);
          return <article key={z.id} className="rounded-xl border p-3">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">{z.theme}</p>
            <h3 className="font-semibold">{z.title}</h3>
            <p className="mt-1 text-sm">{z.description}</p>
            <ul className="mt-2 space-y-1 text-sm">
              {z.missions.map((m) => <li key={m.id} className="flex flex-wrap items-center gap-2">
                <MissionAnchor id={m.id} version={m.version}>{m.title}</MissionAnchor>
                <span className="rounded bg-muted px-1.5 text-xs">{m.status}</span>
                <span className="text-xs text-muted-foreground">{m.remote ? 'remote or your own site' : 'your own permitted site only'}</span>
              </li>)}
            </ul>
            {!part.onSiteAllowed && <p className="mt-2 text-xs text-red-700">No on-site work at the ranch: written permission is not on file.</p>}
          </article>;
        })}
      </div>
    </div>
    <details className="text-sm">
      <summary className="cursor-pointer font-medium">What the twin still needs before it can be accurate</summary>
      <ul className="mt-2 list-disc pl-5">{provenance.dataLayersRequired.map((l) => <li key={l}>{l}</li>)}</ul>
      <p className="mt-2 text-xs text-muted-foreground">Sources: {provenance.sources.map((s) => s.title).join('; ')}</p>
    </details>
  </section>;
}
