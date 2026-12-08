// V17 — one character for the whole app. Sits inside HumanAvatarProvider (the canonical kit) and IdentityProvider.
// Holds the traveler's portable profile for the current scope (guest or signed-in account), keeps it saved only as
// the traveler allowed, and paints it onto the accepted model so every world shows the same traveler.
import {createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode} from 'react';
import {useIdentity} from '../plugs/identity';
import {useHumanAvatar} from './HumanAvatarContext';
import type {CharacterCard} from '../plugs/character-entry';
import {defaultProfile, forgetCharacter, normalizeProfile, profileFromCard, restoreCharacter, saveCharacter, scopeFor, type CharacterProfile, type Consent, type ConsentGroup, type Scope} from './character-profile';
import {isLook, readLook, type LookId} from './wardrobe';

type Status = {kind: 'idle' | 'saved' | 'error'; text: string};
type CharacterState = {
  /** What the traveler is editing (their own character for this scope). */
  profile: CharacterProfile;
  /** What worlds render: a Playground card for this visit if one arrived, otherwise the profile. */
  rendered: CharacterProfile;
  update: (change: (p: CharacterProfile) => CharacterProfile) => void;
  scope: Scope;
  /** Guest only: keep this character in this browser. */
  rememberDevice: boolean;
  setRememberDevice: (on: boolean) => void;
  consent: Consent | null;
  saveToAccount: (groups: ConsentGroup[]) => void;
  forgetSaved: () => void;
  sessionCard: boolean;
  adoptCard: (card: CharacterCard | null) => void;
  status: Status;
};
const Context = createContext<CharacterState | undefined>(undefined);
const REMEMBER_KEY = 'lemuria-character-v1:guest-remember';
const store = (): Storage | null => { try { return window.localStorage; } catch { return null; } };
const readRemember = () => store()?.getItem(REMEMBER_KEY) !== 'off';
const bodyOfModel = (m: {lookId?: LookId; stockId?: string; name?: string} | null): LookId | null => {
  if (!m) return null;
  if (m.lookId) return m.lookId;
  if (m.stockId) return m.stockId === 'aarav' ? 'masculine' : m.stockId === 'ananya' ? 'feminine' : null;
  const look = /lemurian-linen-(feminine|masculine)\.glb$/.exec(m.name ?? '')?.[1];
  return isLook(look) ? look : null;
};
export {bodyOfModel};

function initial(scope: Scope): {profile: CharacterProfile; consent: Consent | null} {
  const s = store(), saved = s ? restoreCharacter(s, scope) : null;
  // A guest's body follows the device look the kit already remembers; accounts restore their own record or start fresh.
  if (saved) return {profile: saved.profile, consent: saved.consent};
  return {profile: {...defaultProfile, body: scope.kind === 'guest' ? readLook() : defaultProfile.body}, consent: null};
}

export function CharacterProvider({children}: {children: ReactNode}) {
  const {session, loading: identityLoading} = useIdentity();
  const {model, loading, loadLook} = useHumanAvatar();
  const uid = session?.user.id ?? null;
  const scope = useMemo(() => scopeFor(uid), [uid]);
  const scopeKey = scope.kind === 'guest' ? 'guest' : 'account:' + scope.uid;
  const [state, setState] = useState(() => ({key: scopeKey, ...initial(scope)}));
  const [rememberDevice, setRemember] = useState(readRemember);
  const [card, setCard] = useState<CharacterProfile | null>(null);
  const [status, setStatus] = useState<Status>({kind: 'idle', text: ''});
  const dirty = useRef(false);

  // Account switch, sign-in and logout: drop everything from the previous scope before anything renders with it.
  const reconcile = useRef(false);
  if (state.key !== scopeKey) { setState({key: scopeKey, ...initial(scope)}); setCard(null); setStatus({kind: 'idle', text: ''}); dirty.current = false; reconcile.current = true; }
  const profile = state.key === scopeKey ? state.profile : initial(scope).profile;
  const consent = state.key === scopeKey ? state.consent : null;

  // The kit's accepted model is authoritative for the body (including rollback after a failed download).
  const accepted = model?.lookId ?? null;
  useEffect(() => {
    if (reconcile.current || !accepted || accepted === profile.body) return;
    dirty.current = true; // the body choice is part of the saved appearance
    setState(s => ({...s, profile: normalizeProfile({...s.profile, body: accepted})}));
  }, [accepted]); // eslint-disable-line react-hooks/exhaustive-deps

  // After sign-in, account switch or logout the restored character may use the other body: load it once.
  // (On first visit the kit's bootstrap already loads the device look, and a Playground card wins for its visit.)
  useEffect(() => {
    if (!reconcile.current || identityLoading || loading || !model) return;
    reconcile.current = false;
    if (card || model.stockId) return;
    const current = bodyOfModel(model);
    if (current && current !== profile.body) void loadLook(profile.body, scope.kind === 'guest');
  }, [identityLoading, loading, card, model, profile.body, scope.kind, loadLook]);

  const rendered = card ?? profile;
  // Paint before the next frame so a world never shows one frame of the previous traveler.
  useLayoutEffect(() => { model?.appearance?.apply(rendered); }, [model, rendered]);

  // Saving: guest -> this device while "remember" is on; account -> only after consent, only the consented groups.
  useEffect(() => {
    if (!dirty.current) return;
    const s = store();
    if (!s) return;
    const t = setTimeout(() => {
      try {
        if (scope.kind === 'guest') { if (rememberDevice) { saveCharacter(s, scope, profile); setStatus({kind: 'saved', text: 'Saved on this device.'}); } }
        else if (consent) { saveCharacter(s, scope, profile, consent); setStatus({kind: 'saved', text: 'Saved to your account (' + consent.groups.length + ' of 3 groups).'}); }
      } catch (e) { setStatus({kind: 'error', text: e instanceof Error ? e.message : 'Could not save.'}); }
    }, 250);
    return () => clearTimeout(t);
  }, [profile, consent, rememberDevice, scope]);

  const update = useCallback((change: (p: CharacterProfile) => CharacterProfile) => {
    dirty.current = true;
    setCard(null); // editing starts the traveler's own character; the visiting card is not stored
    setState(s => ({...s, profile: normalizeProfile(change(s.profile))}));
  }, []);
  const setRememberDevice = useCallback((on: boolean) => {
    const s = store();
    setRemember(on);
    try {
      s?.setItem(REMEMBER_KEY, on ? 'on' : 'off');
      if (!on && s) { forgetCharacter(s, {kind: 'guest'}); setStatus({kind: 'saved', text: 'Forgotten on this device.'}); }
      else if (on && s) { saveCharacter(s, {kind: 'guest'}, state.profile); setStatus({kind: 'saved', text: 'Saved on this device.'}); }
    } catch { setStatus({kind: 'error', text: 'This browser does not allow saving.'}); }
  }, [state.profile]);
  const saveToAccount = useCallback((groups: ConsentGroup[]) => {
    const s = store();
    if (scope.kind !== 'account') { setStatus({kind: 'error', text: 'Sign in to save to an account.'}); return; }
    if (!s) { setStatus({kind: 'error', text: 'This browser does not allow saving.'}); return; }
    try {
      const next: Consent = {groups, at: new Date().toISOString()};
      const saved = saveCharacter(s, scope, profile, next);
      setState(st => ({...st, consent: saved.consent}));
      setStatus({kind: 'saved', text: 'Saved to your account: ' + groups.length + ' of 3 groups.'});
    } catch (e) { setStatus({kind: 'error', text: e instanceof Error ? e.message : 'Could not save.'}); }
  }, [scope, profile]);
  const forgetSaved = useCallback(() => {
    const s = store();
    if (s) forgetCharacter(s, scope);
    if (scope.kind === 'guest') { setRemember(false); try { s?.setItem(REMEMBER_KEY, 'off'); } catch { /* storage unavailable */ } }
    setState(st => ({...st, consent: null}));
    setStatus({kind: 'saved', text: scope.kind === 'guest' ? 'Forgotten on this device.' : 'Removed from your account and consent withdrawn.'});
  }, [scope]);
  const adoptCard = useCallback((c: CharacterCard | null) => { setCard(c ? profileFromCard(c, state.profile) : null); }, [state.profile]);

  const value: CharacterState = {profile, rendered, update, scope, rememberDevice, setRememberDevice, consent, saveToAccount, forgetSaved, sessionCard: Boolean(card), adoptCard, status};
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useCharacter() {
  const c = useContext(Context);
  if (!c) throw Error('CharacterProvider missing');
  return c;
}
/** Worlds that render outside the provider (tests, isolated canvases) fall back to the default traveler. */
export function useOptionalCharacter(): CharacterProfile {
  return useContext(Context)?.rendered ?? defaultProfile;
}
