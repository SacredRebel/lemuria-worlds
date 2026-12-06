import { useEffect, useState } from 'react';
import { playgroundHome } from '../../plugs/missions';
import { Button } from '../../shared/ui/button';
import type { Point, VillageDistrict } from './sanctuary';

export const villageTasks = [
  { district: 'homesteads', action: 'Collect a seed' },
  { district: 'market', action: 'Pick up compost' },
  { district: 'workshops', action: 'Borrow a watering can' },
  { district: 'orchard', action: 'Prepare the soil' },
  { district: 'orchard', action: 'Plant the seed' },
  { district: 'orchard', action: 'Water the seed' },
] as const;

const storageKey = 'lemuria:village-stewardship:v1';
/** Whether the orchard route has been finished in this browser. */
export function orchardComplete() {
  try { return Number(localStorage.getItem(storageKey)) === villageTasks.length; } catch { return false; }
}
export const plantingStage = villageTasks.findIndex(task => task.action === 'Plant the seed') + 1;

export function useVillageStewardship() {
  const [completed, setCompleted] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(storageKey));
      return Number.isInteger(saved) && saved >= 0 && saved <= villageTasks.length ? saved : 0;
    } catch {
      return 0;
    }
  });
  const [storageAvailable, setStorageAvailable] = useState(true);
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, String(completed));
    } catch {
      setStorageAvailable(false); // the route can still be finished
    }
  }, [completed]);

  return { completed, storageAvailable, advance: () => setCompleted(current => current === completed
    ? Math.min(current + 1, villageTasks.length)
    : current) };
}

export function VillageStewardship({ completed, advance, destination, position, storageAvailable }: {
  completed: number;
  advance: () => void;
  destination?: VillageDistrict;
  position: Point;
  storageAvailable: boolean;
}) {
  const task = villageTasks[completed];
  const inRange = destination && Math.hypot(destination.x - position.x, destination.z - position.z) < 2;

  return (
    <section aria-labelledby="village-stewardship" className="rounded-2xl border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="village-stewardship" className="font-semibold">Grow the community orchard</h2>
        <span className="text-sm text-muted-foreground">{completed} / {villageTasks.length} steps</span>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">Village practice · {storageAvailable ? 'Progress saved in this browser' : 'Browser storage is unavailable. Progress lasts until you leave this page.'}</p>
      {task && destination ? (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <p className="text-sm" aria-live="polite" aria-label="Orchard step status">{inRange ? `At ${destination.label}: ready to ${task.action.toLowerCase()}.` : `Walk to the green marker at ${destination.label}.`}</p>
          <Button disabled={!inRange} onClick={advance}>{task.action}</Button>
        </div>
      ) : task ? (
        <p className="mt-3 text-sm font-medium" role="status">This orchard step is unavailable in the current Sanctuary layout.</p>
      ) : (
        <div className="mt-3 space-y-3">
          <p className="text-sm font-medium" role="status">Your orchard sapling has been planted and watered.</p>
          <p className="text-sm text-muted-foreground">Village practice is complete. Browse soil restoration missions to find a real-world contribution. A steward must verify mission evidence before XP is awarded.</p>
          <Button asChild variant="outline"><a href={playgroundHome + '/missions?category=soil'}>Browse soil restoration missions</a></Button>
        </div>
      )}
    </section>
  );
}
