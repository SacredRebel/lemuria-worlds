import {missionModes, type WorldPath} from './world-paths';
import {Away} from '../theme/kit';
import {missionUrl, missionsNotice} from '../plugs/missions';

export function MissionAnchor({id, version, children}: {id: string; version: number; children: React.ReactNode}) {
  const url = missionUrl(id, version);
  return url ? <Away className="underline" href={url}>{children}</Away> : <span title="Opens on Playground once this deployment knows Playground's address">{children}</span>;
}

/** The real missions a world prepares for. They are taken on, evidenced and reviewed on Playground. */
export function MissionLinks({path, learned}: {path: WorldPath; learned: boolean}) {
  const modes = missionModes(path);
  return <section className="space-y-3 rounded-xl border bg-card p-4" aria-label="Real missions on Playground">
    <h3 className="text-lg font-semibold">Take it into the real world</h3>
    <p role="status" className="rounded-lg bg-muted p-3 text-sm">{learned ? 'Learning done on this device. Next: open a mission on Playground, prepare safely and submit private evidence for independent review.' : 'Start with the learning activity, then choose a real mission.'}</p>
    <ol className="space-y-2 text-sm">
      {modes.map((m) => <li key={m.id} className="rounded-lg border p-2">
        <MissionAnchor id={m.id} version={m.version}>{m.title}</MissionAnchor>
        <span className="block text-xs text-muted-foreground">{m.remote ? 'Remote or local' : 'On location'}{m.onWorldSite === false ? ' · not at Black Mountain Ranch: no written permission' : ''}</span>
      </li>)}
    </ol>
    <p className="text-xs text-muted-foreground">{missionsNotice} Missions stay drafts until a Playground steward publishes them.</p>
  </section>;
}
