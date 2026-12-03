import { Link } from 'react-router-dom';
import { fieldPath } from '../../game/concept-journey';
import { gardenResources } from '../../game/garden-challenge';
import type { Campaign } from '../../game/sanctuary-campaign';
import { activities } from '../../game/world-activities';

export function SanctuaryCampaign({ campaign, saved }: { campaign: Campaign; saved: boolean }) {
  const restored = gardenResources(campaign.garden).restored;
  const completed = activities.filter(activity => campaign.activities[activity.id]?.complete).length;
  const total = activities.length + 1;
  const score = completed + Number(restored === 3);

  return (
    <section className="space-y-3 rounded-xl border bg-card p-4" aria-labelledby="sanctuary-campaign">
      <div className="flex items-center justify-between gap-2">
        <h3 id="sanctuary-campaign" className="font-semibold">Sanctuary campaign</h3>
        <span className="text-sm tabular-nums">{score}/{total}</span>
      </div>
      <progress className="block h-2 w-full accent-emerald-600" value={score} max={total} aria-label="Sanctuary campaign progress" />
      <ul className="space-y-2 text-sm">
        <li className="flex justify-between gap-2"><span>Restore the garden plots</span><span>{restored}/3</span></li>
        {activities.map(activity => {
          const done = campaign.activities[activity.id]?.complete;
          const mission = fieldPath(activity.missionId);
          return (
            <li key={activity.id} className="border-t pt-2">
              <div className="flex justify-between gap-2">
                <span>{activity.title}</span>
                <span className={done ? 'font-medium' : 'text-muted-foreground'}>{done ? 'Complete' : 'Open'}</span>
              </div>
              {done && mission && <Link className="mt-1 inline-block text-xs underline" to={mission} aria-label={`Open field kit for ${activity.title}`}>Open field kit</Link>}
            </li>
          );
        })}
      </ul>
      {score === total && <p className="font-semibold" role="status">Sanctuary Steward earned</p>}
      <p className="text-xs text-muted-foreground">{saved ? 'Practice progress is saved in this browser.' : 'Browser storage is unavailable. Progress lasts until you leave the world.'} Field contributions earn verified XP through Missions.</p>
    </section>
  );
}
