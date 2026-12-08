import {Link} from 'react-router-dom';
import {PageHeader} from '../theme/PageHeader';
import {sevenWorlds} from '../worlds/seven-worlds/seven-worlds';
import {cardLinks} from '../plugs/community-card';
import {onlineRoomsStatus} from '../multiplayer/realtime';

const doors = [
  {to: '/sanctuary/play', title: 'Play: restore the Sanctuary', text: 'A full-screen game: learn at five stations, solve the rill and sun-stone puzzles, grow the orchard and find eight discoveries. Practice only.'},
  {to: '/sanctuary', title: 'Lemurian Sanctuary', text: 'Walk the gardens, water basin and pavilion. Meet travelers in the gathering circles.'},
  {to: '/worlds', title: 'The seven worlds', text: 'Living Gardens, Water Sanctuary, House of Wisdom, Community Circle, Future Earth and more.'},
  {to: '/avatar', title: 'Your traveler', text: 'Choose a natural linen look and try 13 movements before you enter.'},
  {to: '/portal', title: 'World portal', text: 'The guided regeneration game: objectives, stations and field missions.'},
  {to: '/activities', title: 'Learning activities', text: 'Short simulations of gardening, water stewardship, restoration and design.'},
  {to: '/community', title: 'Lemuria community', text: 'Your Playground character card, membership, linked missions, verified progress and the Community Circle.'},
  {to: '/regenerate', title: 'From play to real impact', text: 'How learning leads to approved missions, private evidence and independent review on Playground.'},
];

export default function LemuriaHome() {
  const {website} = cardLinks();
  return <main className="min-h-screen bg-background"><PageHeader/>
    <div className="mx-auto max-w-6xl space-y-6 px-4 pb-24 pt-24">
      <header className="lemuria-portal-hero rounded-2xl p-6 sm:p-10">
        <p className="text-xs uppercase tracking-widest text-[#e6cc94]">Lemuria Worlds · concept community</p>
        <h1 className="mt-2 text-3xl font-semibold sm:text-5xl">Enter the worlds of Lemuria</h1>
        <p className="mt-3 max-w-2xl">Explore fictional regenerative worlds with your traveler, learn together, and find real missions on Playground. Black Mountain Ranch appears only as a proposal: not surveyed, acquired or entitled.</p>
        <div className="mt-5 flex flex-wrap gap-2">
          {/* The canonical entry (issue #8): the arrival screen picks the traveler and offers Resume Journey. */}
          <Link to="/portal" className="rounded-full bg-[#d5c38c] px-5 py-2 font-medium text-[#102d28]">Enter Lemuria</Link>
          <Link to="/sanctuary/play" className="rounded-full border border-[#d5c38c] px-5 py-2 font-medium">Play the Sanctuary game</Link>
          <a href={website} className="rounded-full border border-white/40 px-5 py-2">About Lemuria</a>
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
      <p className="text-xs text-muted-foreground">Multiplayer: travelers in the same browser can meet now in a local preview. {onlineRoomsStatus(false)}</p>
    </div>
  </main>;
}
