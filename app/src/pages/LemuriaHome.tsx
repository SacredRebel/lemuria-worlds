import {Link} from 'react-router-dom';
import {PageHeader} from '../theme/PageHeader';
import {sevenWorlds} from '../worlds/seven-worlds/seven-worlds';
import {cardLinks} from '../plugs/community-card';
import {realtimeEnabled} from '../multiplayer/realtime';
import {useIdentity} from '../plugs/identity';
import {hasSavedJourney} from '../game/hud/hud-model';

const doors = [
  {to: '/sanctuary', title: 'Lemurian Sanctuary', text: 'Walk the gardens, water basin and pavilion. Meet travelers in the gathering circles.'},
  {to: '/worlds', title: 'The seven worlds', text: 'Living Gardens, Water Sanctuary, House of Wisdom, Community Circle, Future Earth and more.'},
  {to: '/avatar', title: 'Your traveler', text: 'Choose a natural linen look and try 13 movements before you enter.'},
  {to: '/portal', title: 'World portal', text: 'The guided regeneration game: objectives, stations and field missions.'},
  {to: '/activities', title: 'Learning activities', text: 'Short simulations of gardening, water stewardship, restoration and design.'},
  {to: '/regenerate', title: 'From play to real impact', text: 'How learning leads to approved missions, private evidence and independent review on Playground.'},
];

export default function LemuriaHome() {
  const {website} = cardLinks();
  const {session, loading} = useIdentity();
  const scope = session?.user.id ?? 'guest';
  // Resume appears only when this device holds a valid saved journey for the current account (or guest).
  const canResume = !loading && (() => { try { return hasSavedJourney(localStorage, scope); } catch { return false; } })();
  return <main className="min-h-screen bg-background"><PageHeader/>
    <div className="mx-auto max-w-6xl space-y-6 px-4 pb-24 pt-24">
      <header className="lemuria-portal-hero rounded-2xl p-6 sm:p-10">
        <p className="text-xs uppercase tracking-widest text-[#e6cc94]">Lemuria Worlds · concept community</p>
        <h1 className="mt-2 text-3xl font-semibold sm:text-5xl">Enter the worlds of Lemuria</h1>
        <p className="mt-3 max-w-2xl">Explore fictional regenerative worlds with your traveler, learn together, and find real missions on Playground. Black Mountain Ranch appears only as a proposal: not surveyed, acquired or entitled.</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link to="/portal?enter=1" className="rounded-full bg-[#e3c689] px-7 py-3 text-lg font-semibold text-[#102d28] shadow-lg hover:bg-[#f0d9a0] focus-visible:outline focus-visible:outline-2">Enter Lemuria</Link>
          {canResume
            ? <Link to="/portal?resume=1" className="rounded-full border-2 border-[#e3c689] px-7 py-3 text-lg font-semibold text-[#f7e7bd] hover:bg-white/10 focus-visible:outline focus-visible:outline-2">Resume Journey</Link>
            : <button type="button" disabled className="cursor-not-allowed rounded-full border-2 border-white/25 px-7 py-3 text-lg text-white/60" title="No saved journey on this device yet">Resume Journey · no saved journey</button>}
        </div>
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          <Link to="/sanctuary" className="rounded-full border border-white/40 px-4 py-1.5 hover:bg-white/10">Enter the Sanctuary</Link>
          <Link to="/worlds" className="rounded-full border border-white/40 px-4 py-1.5 hover:bg-white/10">Seven worlds</Link>
          <a href={website} className="rounded-full border border-white/40 px-4 py-1.5 hover:bg-white/10">About Lemuria</a>
        </div>
      </header>
      <section aria-label="Doors" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {doors.map((d) => <Link key={d.to} to={d.to} className="rounded-2xl border bg-card p-4 hover:bg-accent">
          <h2 className="text-lg font-semibold">{d.title}</h2><p className="mt-1 text-sm text-muted-foreground">{d.text}</p>
        </Link>)}
      </section>
      <section aria-label="Worlds" className="rounded-2xl border bg-card p-4">
        <h2 className="font-semibold">Worlds</h2>
        <ul className="mt-2 grid gap-1 text-sm sm:grid-cols-2">{sevenWorlds.map((w) => <li key={w.id}><Link className="underline" to={'/worlds?world=' + w.id}>{w.title}</Link> · {w.category}</li>)}</ul>
      </section>
      <p className="text-xs text-muted-foreground">Multiplayer: travelers in the same browser can meet now in a local preview. Online rooms {realtimeEnabled ? 'are enabled for signed-in Playground travelers' : 'open once Playground enables realtime access for this app'}.</p>
    </div>
  </main>;
}
