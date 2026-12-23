// Connected Lemuria community: everything shown as real here comes from Playground through the plugs.
// Empty states are honest: no invented members, missions, progress, travelers, chat or events.
import {Link} from 'react-router-dom';
import {AccountLinks} from '../game/PlaygroundPanel';
import {CalendarDays, Compass, IdCard, ShieldCheck, Sparkles, Users} from 'lucide-react';
import type {ReactNode} from 'react';
import {Row} from '../theme/kit';
import {PageHeader} from '../theme/PageHeader';
import {Button} from '../shared/ui/button';
import {useIdentity} from '../plugs/identity';
import {useCommunity} from '../plugs/useCommunity';
import {pathLabel} from '../plugs/community';
import {lemuriaCard} from '../plugs/community-card';
import {PublishedEvents} from '../game/JourneyPanel';
import {MissionAnchor} from '../game/MissionLinks';
import {missionsNotice} from '../plugs/missions';
import {onlineRoomsStatus} from '../multiplayer/realtime';
import {useHumanAvatar} from '../avatar-pack/HumanAvatarContext';
import {lemurianLooks} from '../avatar-pack/wardrobe';

function Section({title, icon, children}: {title: string; icon: ReactNode; children: ReactNode}) {
  return <section className="space-y-2 rounded-2xl border bg-card p-4" aria-label={title}>
    <h2 className="flex items-center gap-2 text-lg font-semibold">{icon}{title}</h2>{children}
  </section>;
}
function Empty({children}: {children: ReactNode}) { return <p role="status" className="rounded-lg bg-muted p-3 text-sm">{children}</p>; }

export default function CommunityPage() {
  const {session, profile} = useIdentity();
  const c = useCommunity();
  const {model} = useHumanAvatar();
  const look = lemurianLooks.find(l => l.id === model?.lookId);
  const signedIn = Boolean(session);
  return <main className="min-h-screen bg-background"><PageHeader/>
    <div className="mx-auto max-w-3xl space-y-4 px-4 pb-24 pt-24">
      <header className="space-y-1">
        <p className="text-[12px] uppercase tracking-widest text-muted-foreground">Lemuria Life · {lemuriaCard.status === 'concept' ? 'concept community' : lemuriaCard.status}</p>
        <p className="text-sm">Your Playground account, Lemuria membership, linked missions and verified progress. Solo exploration never needs any of this.</p>
      </header>

      <Section title="Your Playground account" icon={<ShieldCheck className="h-5 w-5"/>}>
        {c.membership === 'unconfigured' ? <Empty>Sign in with Playground is not configured for this deployment yet. Every world still works solo.</Empty>
          : signedIn ? <p className="text-sm">Signed in as {profile?.display_name || 'a Playground traveler'}. <AccountLinks className="underline mr-3"/></p>
          : <p className="text-sm"><Link className="underline" to="/sign-in?next=/community">Sign in with Playground</Link> to see your membership and verified progress.</p>}
        {c.errors.length > 0 && <p role="alert" className="text-xs text-muted-foreground">{c.errors.join(' · ')}. Solo exploration still works.</p>}
      </Section>

      <Section title="Portable character card" icon={<IdCard className="h-5 w-5"/>}>
        {c.card ? <div className="flex items-center gap-3">
          <span aria-hidden className="flex h-12 w-12 shrink-0 overflow-hidden rounded-full border">{[c.card.skin, c.card.outfit, c.card.hair].map((color, i) => <span key={i} className="h-full flex-1" style={{background: color}}/>)}</span>
          <p className="text-sm"><strong className="block">{c.card.name}</strong>{pathLabel(c.card.path)} · from your Playground Higher Self</p>
        </div> : <Empty>{signedIn ? 'No Playground Higher Self found for this account yet. Create it on Playground; Lemuria only reads it.' : 'Sign in to bring your Playground Higher Self card.'}</Empty>}
        <p className="text-xs text-muted-foreground">Only your card's name, path and colours are read. Lemuria never reads profile photos or uploads, and never edits your card. Look in these worlds: {look ? look.label : 'default figure'} · <Link className="underline" to="/avatar">change look</Link>. Others see your look only after you join a room.</p>
      </Section>

      <Section title="Membership" icon={<Users className="h-5 w-5"/>}>
        {c.loading ? <p role="status" className="text-sm">Checking Playground…</p>
          : c.membership === 'member' ? <><p role="status" className="text-sm">You are a member of Lemuria on Playground.</p><Button variant="outline" size="sm" disabled={c.busy} onClick={() => void c.leave()}>Leave Lemuria</Button></>
          : c.membership === 'not-member' ? <><p role="status" className="text-sm">Lemuria is a verified community on Playground. You are not a member yet.</p><Button size="sm" disabled={c.busy} onClick={() => void c.join()}>Join Lemuria on Playground</Button></>
          : c.membership === 'not-verified' ? <Empty>Lemuria is not yet a verified community on Playground, so membership is not open. Nothing here is inferred from signing in.</Empty>
          : c.membership === 'signed-out' ? <Empty>Sign in to see whether you are a member.</Empty>
          : c.membership === 'unconfigured' ? <Empty>Membership is held on Playground. This deployment is not connected to it yet.</Empty>
          : <Empty>Membership could not be confirmed right now.</Empty>}
        {c.notice && <p role="status" className="text-xs">{c.notice}</p>}
      </Section>

      <Section title="Featured missions" icon={<Sparkles className="h-5 w-5"/>}>
        {c.missions.length ? <ol className="space-y-2 text-sm">{c.missions.slice(0, 6).map(m => <li key={m.id + ':' + m.version} className="rounded-lg border p-2">
          <MissionAnchor id={m.id} version={m.version}>{m.title}</MissionAnchor>
          <span className="block text-xs text-muted-foreground">{m.category}{m.difficulty ? ' · ' + m.difficulty : ''}{m.expectedMinutes ? ' · about ' + m.expectedMinutes + ' min' : ''} · up to {m.xp} XP after steward review · open until {new Date(m.endsAt).toLocaleDateString()}</span>
        </li>)}</ol> : <Empty>{c.missionsAvailable ? 'No published missions are linked to Lemuria right now.' : 'No missions linked yet. Missions appear here once a Playground steward publishes them and links them to a verified Lemuria community.'}</Empty>}
        <p className="text-xs text-muted-foreground">{missionsNotice}</p>
      </Section>

      <Section title="Verified progress" icon={<ShieldCheck className="h-5 w-5"/>}>
        {c.progress ? <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
          <div><dt className="text-xs text-muted-foreground">Verified XP</dt><dd className="font-semibold">{c.progress.verifiedXp}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Rank</dt><dd className="font-semibold">{c.progress.rank}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Verified missions</dt><dd className="font-semibold">{c.progress.completedCount}</dd></div>
          <div><dt className="text-xs text-muted-foreground">In progress</dt><dd className="font-semibold">{c.progress.activeCount}</dd></div>
        </dl> : <Empty>{signedIn ? 'No verified progress to show yet.' : 'Verified progress comes from Playground after you sign in.'}</Empty>}
        <p className="text-xs text-muted-foreground">Read from Playground. Exploration and games in Lemuria Worlds never add verified XP.</p>
      </Section>

      <Section title="Community Circle" icon={<Compass className="h-5 w-5"/>}>
        <p className="text-sm">Meet at the Community Circle in the Lemurian Sanctuary: see other travelers' looks and movement, chat and wave in the same-browser preview. Voice remains off outside isolated local testing.</p>
        <p role="status" className="text-xs text-muted-foreground">{onlineRoomsStatus(signedIn)}</p>
        <Link className="underline" to="/sanctuary">Go to the Community Circle</Link>
      </Section>

      <Section title="Events" icon={<CalendarDays className="h-5 w-5"/>}>
        <PublishedEvents/>
      </Section>
      <ul className="lm-rows"><li><Row to="/portal/communities" title="Communities and inbox" text="Other communities, and your messages" Icon={Users}/></li></ul>
    </div>
  </main>;
}
