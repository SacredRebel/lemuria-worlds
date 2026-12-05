// Community events: discovery and attendance belong to Playground.
// Playground exposes no event or attendance contract yet (checked read-only, 4 December 2026), so this
// module only defines the shape Lemuria will consume and validates it. Until a contract exists, the UI
// shows an honest empty state: no invented events, times or attendance.
export type CommunityEvent = {id: string; title: string; startsAt: string; endsAt: string; room: string | null; capacity: number | null; attending: boolean};

/** Name of the Playground read RPC once it exists. null means no backend contract: events stay off. */
export const EVENTS_CONTRACT: {list: string; attend: string; leave: string} | null = null;

export function parseEvents(data: unknown, now = Date.now()): CommunityEvent[] {
  if (!EVENTS_CONTRACT || !Array.isArray(data)) return [];
  return data.slice(0, 50).flatMap((raw): CommunityEvent[] => {
    if (!raw || typeof raw !== 'object') return [];
    const e = raw as Record<string, unknown>;
    if (typeof e.id !== 'string' || !/^[a-f0-9-]{36}$/.test(e.id) || typeof e.title !== 'string' || typeof e.startsAt !== 'string' || typeof e.endsAt !== 'string') return [];
    const start = Date.parse(e.startsAt), end = Date.parse(e.endsAt);
    if (!(end > start) || !(end > now)) return [];
    return [{id: e.id, title: e.title.slice(0, 120), startsAt: e.startsAt, endsAt: e.endsAt, room: typeof e.room === 'string' && /^[a-z0-9:-]{1,64}$/.test(e.room) ? e.room : null, capacity: Number.isInteger(e.capacity) ? e.capacity as number : null, attending: e.attending === true}];
  });
}

export const eventsNotice = 'Community events are scheduled and attended on Playground. Event discovery appears here once Playground publishes an events contract; none is shown until then.';
