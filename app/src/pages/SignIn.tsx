import {useEffect, useState} from 'react';
import {useNavigate, useSearchParams} from 'react-router-dom';
import {PageHeader} from '../theme/PageHeader';
import {Button} from '../shared/ui/button';
import {playground, safeReturnPath, sendSignInLink} from '../plugs/playground-auth';
import {useIdentity} from '../plugs/identity';

export function SignIn() {
  const [params] = useSearchParams();
  const next = safeReturnPath(params.get('next'));
  const [email, setEmail] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  return <main className="min-h-screen bg-background"><PageHeader/>
    <div className="mx-auto max-w-md space-y-4 px-4 pb-24 pt-28">
      <h1 className="text-2xl font-semibold">Sign in with Playground</h1>
      <p className="text-sm">Use the email of your Playground account. Lemuria Worlds reads your Playground name; it never sees your password and stores nothing else.</p>
      {!playground ? <p role="status" className="rounded-lg bg-muted p-3 text-sm">Sign-in is not configured for this deployment yet. You can still explore every world.</p> :
      <form className="space-y-2" onSubmit={async (e) => { e.preventDefault(); setBusy(true); setNotice(''); try { await sendSignInLink(email, next); setNotice('Check your email for a sign-in link.'); } catch (err) { setNotice(err instanceof Error ? err.message : 'Sign-in failed'); } finally { setBusy(false); } }}>
        <label className="block text-sm">Email<input type="email" required autoComplete="email" className="mt-1 block w-full rounded border bg-background p-2" value={email} onChange={(e) => setEmail(e.target.value)}/></label>
        <Button type="submit" disabled={busy}>Send sign-in link</Button>
      </form>}
      {notice && <p role="status" className="text-sm">{notice}</p>}
    </div>
  </main>;
}

export function AuthCallback() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const {session, loading} = useIdentity();
  const next = safeReturnPath(params.get('next'));
  useEffect(() => { if (!loading && session) navigate(next, {replace: true}); }, [session, loading, next, navigate]);
  return <main className="min-h-screen bg-background"><PageHeader/><p role="status" className="px-4 pt-28 text-center">Finishing sign-in…</p></main>;
}

export function AccountPage() {
  const {session, profile, signOut} = useIdentity();
  return <main className="min-h-screen bg-background"><PageHeader/>
    <div className="mx-auto max-w-md space-y-3 px-4 pt-28">
      <h1 className="text-2xl font-semibold">Your Playground account</h1>
      {session ? <><p className="text-sm">Signed in as {profile?.display_name || 'a Playground traveler'}.</p><Button variant="outline" onClick={() => void signOut()}>Sign out of Lemuria Worlds</Button></> : <p className="text-sm">Not signed in.</p>}
    </div>
  </main>;
}
