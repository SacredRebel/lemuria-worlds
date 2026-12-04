import {Link} from 'react-router-dom';
import {validateDraft, type Draft} from './world-builder';
import {designScore, missionPlan, reviewLayout} from './community-systems';

export function CommunityDesignReview({draft}: {draft: Draft}) {
  if (!validateDraft(draft)) return null;
  const checks = reviewLayout(draft);
  const score = designScore(checks);
  const plan = missionPlan(draft);
  return <section className="space-y-3 rounded-xl border bg-card p-4" aria-labelledby="design-review-title">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h2 id="design-review-title" className="text-lg font-semibold">Regenerative design review</h2>
      <span role="status" className="text-sm">{score.passed} of {score.total} design checks met</span>
    </div>
    <ul className="grid gap-2 sm:grid-cols-2">
      {checks.map((c) => <li key={c.id} className={'rounded-lg border p-2 text-sm ' + (c.pass ? 'border-emerald-300' : 'border-amber-400')}>
        <strong>{c.pass ? '✓' : '•'} {c.label}</strong>
        <span className="block text-xs text-muted-foreground">{c.detail}</span>
      </li>)}
    </ul>
    <h3 className="font-medium">Real missions this design would need</h3>
    <ul className="space-y-1 text-sm">
      {plan.map((k) => <li key={k.kind}><span className="capitalize">{k.kind}</span> ({k.pieces}):{' '}
        {k.missions.map((m, i) => <span key={m.id}>{i > 0 && ' · '}<Link className="underline" to={'/missions/' + m.id + '?version=' + m.version + (m.status === 'published' ? '' : '&draft=1')}>{m.title}</Link></span>)}
      </li>)}
    </ul>
    <p className="text-xs text-muted-foreground">Rules of thumb for a concept in local metres, not a survey, engineering or ecological assessment. Missions shown are drafts until a steward publishes them.</p>
  </section>;
}
