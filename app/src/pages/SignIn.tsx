import {useEffect, useRef, useState} from 'react';
import {Link, useNavigate, useSearchParams} from 'react-router-dom';
import {PageHeader} from '../theme/PageHeader';
import {Button} from '../shared/ui/button';
import {currentSignInFlow, endSignInFlow, playground, safeReturnPath, sendSignInLink, verifyEmailCode} from '../plugs/playground-auth';
import {planCallback} from '../plugs/auth-rules';
import {useIdentity} from '../plugs/identity';
import {playgroundAccountUrl} from '../game/PlaygroundPanel';

export function SignIn() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const next = safeReturnPath(params.get('next'));
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const {session, profile} = useIdentity();
  return <main className="min-h-screen bg-background"><PageHeader/>
    <div className="mx-auto max-w-md space-y-4 px-4 pb-24 pt-28">
      <h1 className="text-2xl font-semibold">Sign in with Playground</h1>
      <p className="text-sm">Use the email of your invited Playground account. Lemuria Worlds reads your Playground name; it never sees your password. This signs in this browser only; it is the same account as Playground, not a shared session.</p>
      {session && <p role="status" className="rounded-lg bg-muted p-3 text-sm">Already signed in as {profile?.display_name || 'a Playground traveler'}. <a className="underline" href={playgroundAccountUrl} target="_blank" rel="noopener noreferrer">Manage on Playground</a></p>}
      {!playground ? <p role="status" className="rounded-lg bg-muted p-3 text-sm">Sign-in is not configured for this deployment yet. You can still explore every world solo.</p> : <>
        <form className="space-y-2" onSubmit={async (e) => { e.preventDefault(); setBusy(true); setNotice(''); try { await sendSignInLink(email, next); setSent(true); setNotice('Check your email. Enter the 6-digit code below, or open the link in this same browser.'); } catch (err) { setNotice(err instanceof Error ? err.message : 'Sign-in failed'); } finally { setBusy(false); } }}>
          <label className="block text-sm">Email<input type="email" required autoComplete="email" className="mt-1 block w-full rounded border bg-background p-2" value={email} onChange={(e) => setEmail(e.target.value)}/></label>
          <Button type="submit" disabled={busy}>{sent ? 'Send a new code' : 'Email me a sign-in code'}</Button>
        </form>
        {sent && <form className="space-y-2" onSubmit={async (e) => { e.preventDefault(); setBusy(true); setNotice(''); try { await verifyEmailCode(email, code); endSignInFlow(); navigate(next, {replace: true}); } catch (err) { setNotice(err instanceof Error ? err.message : 'Sign-in failed'); } finally { setBusy(false); } }}>
          <label className="block text-sm">Code from the email<input inputMode="numeric" autoComplete="one-time-code" className="mt-1 block w-full rounded border bg-background p-2 tracking-widest" value={code} onChange={(e) => setCode(e.target.value)}/></label>
          <Button type="submit" disabled={busy}>Sign in</Button>
        </form>}
      </>}
      {notice && <p role="status" className="text-sm">{notice}</p>}
    </div>
  </main>;
}

// Codes already submitted in this tab. A replayed link fails instead of silently "succeeding" on an old session.
const usedCodes = new Set<string>();

export function AuthCallback() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [failure, setFailure] = useState('');
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const input = {code: params.get('code'), error: params.get('error') || params.get('error_code'), flow: params.get('flow')};
    const pending = currentSignInFlow();
    // Remove the code from the address bar and history before doing anything else.
    window.history.replaceState(null, '', '/auth/callback');
    const plan = planCallback(input, pending, usedCodes);
    if (plan.kind === 'fail' || !playground) { endSignInFlow(); setFailure(plan.kind === 'fail' ? plan.reason : 'Sign-in is not configured for this deployment.'); return; }
    usedCodes.add(plan.code);
    void playground.auth.exchangeCodeForSession(plan.code).then(({data, error}) => {
      endSignInFlow();
      if (error || !data.session) { setFailure('This sign-in link expired, was already used, or was opened in a different browser. Request a new code.'); return; }
      navigate(pending?.next ?? '/', {replace: true});
    }, () => { endSignInFlow(); setFailure('Sign-in could not be completed. Check your connection and request a new code.'); });
  }, [params, navigate]);
  return <main className="min-h-screen bg-background"><PageHeader/>
    <div className="mx-auto max-w-md space-y-3 px-4 pt-28 text-center">
      {failure ? <><p role="alert">{failure}</p><Link className="underline" to="/sign-in">Request a new sign-in code</Link></> : <p role="status">Finishing sign-in…</p>}
    </div>
  </main>;
}

// Moves to Playground; kept until the Playground panel is live (the Worlds sign-out stays reachable here and in the dashboard).
export function AccountPage() {
  const {session, profile, signOut} = useIdentity();
  const [status, setStatus] = useState('');
  return <main className="min-h-screen bg-background"><PageHeader/>
    <div className="mx-auto max-w-md space-y-3 px-4 pt-28">
      <h1 className="text-2xl font-semibold">Your Playground account</h1>
      {session ? <>
        <p className="text-sm">Signed in as {profile?.display_name || 'a Playground traveler'}.</p>
        <Button variant="outline" onClick={async () => { setStatus('Signing out…'); await signOut(); setStatus('Signed out of Lemuria Worlds on this device. Your Playground session is unchanged.'); }}>Sign out of Lemuria Worlds on this device</Button>
        <p className="text-xs text-muted-foreground">Signing out leaves any room you joined and clears account data cached here. Your solo Higher Self look stays on this device.</p>
      </> : <><p className="text-sm">Not signed in.</p><Link className="underline" to="/sign-in?next=/community">Sign in with Playground</Link></>}
      {status && <p role="status" className="text-sm">{status}</p>}
    </div>
  </main>;
}
