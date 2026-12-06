import type { Point, SanctuaryManifest, VillageDistrict } from './sanctuary';

type Props = {
  bounds: SanctuaryManifest['bounds'];
  districts: VillageDistrict[];
  position: Point;
  objective?: string;
  selected?: string;
  onSelect: (id: string) => void;
};

export function VillageGuide({ bounds, districts, position, objective, selected, onSelect }: Props) {
  const destination = districts.find(district => district.id === selected);
  const distance = destination ? Math.round(Math.hypot(destination.x - position.x, destination.z - position.z)) : 0;
  const nearby = districts.find(district => Math.hypot(district.x - position.x, district.z - position.z) < 2);
  const point = ({ x, z }: Point) => ({
    left: 100 * (x - bounds.minX) / (bounds.maxX - bounds.minX) + '%',
    top: 100 * (z - bounds.minZ) / (bounds.maxZ - bounds.minZ) + '%',
  });

  return (
    <section className="grid gap-4 rounded-2xl border bg-card p-4 sm:grid-cols-[11rem_1fr]" aria-labelledby="village-guide">
      <div className="space-y-2">
      <div className="relative min-h-40 overflow-hidden rounded-xl bg-emerald-950 text-white" aria-label="Village map, north at the top">
        <span className="absolute left-2 top-2 text-xs font-semibold">N ↑</span>
        <div className="absolute inset-y-4 left-1/2 border-l border-dashed border-white/30" />
        <div className="absolute inset-x-4 top-1/2 border-t border-dashed border-white/30" />
        {districts.map(district => (
          <span
            key={district.id}
            title={district.label}
            style={point(district)}
            className={'absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white ' +
              (district.id === selected ? 'bg-amber-300 ring-2 ring-amber-200'
                : district.id === objective ? 'bg-emerald-300 ring-2 ring-emerald-300' : 'bg-white/50')}
          />
        ))}
        <span title="Your location" style={point(position)} className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white ring-2 ring-emerald-950" />
      </div>
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <li><span aria-hidden="true">● </span>Your location</li>
          {objective && <li><span aria-hidden="true" className="text-emerald-600">● </span>Orchard task</li>}
          {destination && <li><span aria-hidden="true" className="text-amber-600">● </span>Pinned district</li>}
        </ul>
      </div>
      <div className="space-y-3">
        <h2 id="village-guide" className="font-semibold">Village guide</h2>
        <div className="flex flex-wrap gap-2">
          {districts.map(district => (
            <button
              key={district.id}
              type="button"
              aria-pressed={district.id === selected}
              onClick={() => onSelect(district.id)}
              className="rounded-full border px-3 py-2 text-sm hover:bg-muted aria-pressed:border-emerald-600 aria-pressed:bg-muted"
            >
              {district.label}
            </button>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">
          {destination?.description ?? 'Choose a district to mark it on the map.'}
        </p>
        {destination && nearby?.id !== destination.id && <p className="text-sm font-medium">{distance} m to {destination.label} · straight-line distance</p>}
        {nearby && <p className="text-sm font-medium" role="status">You’re at {nearby.label}.</p>}
      </div>
    </section>
  );
}
