// Travel back from the full-scale Sanctuary or the seven worlds to the World Portal journey.
import {Link, useLocation} from 'react-router-dom';
import {useIdentity} from '../../plugs/identity';
import {hasSavedJourney} from './hud-model';

export function ReturnToPortal() {
  const {session, loading} = useIdentity();
  const {search} = useLocation();
  if (loading) return null;
  const fromPortal = new URLSearchParams(search).get('from') === 'portal';
  let saved = false;
  try { saved = hasSavedJourney(localStorage, session?.user.id ?? 'guest'); } catch { saved = false; }
  if (!fromPortal && !saved) return null;
  return <nav aria-label="Return to World Portal" className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#c6ad71] bg-[#102d28] p-3 text-[#f7f0df]">
    <p className="text-sm">{saved ? 'Your World Portal journey is saved on this device.' : 'You travelled here from the World Portal.'}</p>
    <Link to={saved ? '/portal?resume=1' : '/portal'} className="inline-flex min-h-11 items-center rounded-full bg-[#e3c689] px-4 text-sm font-semibold text-[#102d28] focus-visible:outline focus-visible:outline-2">Return to World Portal</Link>
  </nav>;
}
