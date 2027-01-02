// Plug 3, saves: a signed-in player's practice journey is kept on their Playground account, so it continues on another
// device. Uses Playground's own calls (docs/schemas/game-saves.v1.md there). Without them the game stays device-only.
import {createContext, useContext, useEffect, useMemo, useState, type ReactNode} from 'react';
import {addToDevice, adoptStart, clearDevice, deviceProgress, deviceSave, isEmpty, keepPlace, markKey, playMark, saveKey, seenKey} from '../game/account-progress';
import {createGameSync, deviceId, type GameSave, type Progress, type Resume, type Rpc, type SyncState} from '../shared/game-save';
import {beforeSignOut, useIdentity} from './identity';
import {playground} from './playground-auth';
import {afterTicks} from '../worlds/living-earth/patience';

/** 'off': guest, or no accounts in this build. 'unavailable': Playground does not have game saves yet. */
export type AccountSave = {state: SyncState | 'off' | 'opening' | 'unavailable'; /** This device has read what the account holds. Until then nobody can say there is no saved game. */ known: boolean; /** Goes up when account progress reached this device. */ revision: number; /** Guest progress on this device that could be added. */ guest: boolean; addGuest: () => void};
const none: AccountSave = {state: 'off', known: false, revision: 0, guest: false, addGuest: () => {}};
const Context = createContext<AccountSave>(none);
export const useAccountSave = () => useContext(Context);
const TICK = 3000, ANSWER = 20000;

/** For a start button. Starting a new game here replaces the place the account keeps, so it waits for the account's
 * answer, and after ten seconds or a failure it opens only as a start that says so (`blind`). */
export function useStartGuard(returning: boolean): {waiting: boolean; blind: boolean} {
  const {state, known} = useAccountSave(), opening = state === 'opening', [late, setLate] = useState(false);
  useEffect(() => { if (!opening) { setLate(false); return; } return afterTicks(10, 1000, () => setLate(true)); }, [opening]);
  const unsure = !returning && !known && state !== 'off' && state !== 'unavailable', waiting = unsure && opening && !late;
  return {waiting, blind: unsure && !waiting};
}

export function AccountSaveProvider({children}: {children: ReactNode}) {
  const {session} = useIdentity(), owner = session?.user.id ?? null;
  const [view, setView] = useState<AccountSave & {owner?: string}>(none);
  useEffect(() => {
    if (!playground || !owner) { setView(none); return; }
    const client = playground, store = window.localStorage;
    let live = true, ready = false, known = false, missing = false, last = '', account: Progress | null = null, place: GameSave | null = null, sent: {save: GameSave; mark: string} | null = null, held: SyncState = 'idle', retry: ReturnType<typeof setTimeout> | undefined;
    const show = (v: Partial<AccountSave>) => { if (live) setView((s) => ({...s, ...v})); };
    const arrived = () => { if (live) setView((s) => ({...s, revision: s.revision + 1})); };
    const guestLeft = () => { try { const g = deviceProgress(store, 'guest'); return !isEmpty(g) && store.getItem('lemuria:guest-added:v1:' + owner) === null; } catch { return false; } };
    // The play mark the account last agreed with, kept on the device: play the account never received is still known
    // after a reload, and until something is played here the account's place is not this device's to change.
    const mark = () => { try { return playMark(store, owner); } catch { return ''; } };
    let agreed = mark();
    const agree = (m: string) => { agreed = m; try { store.setItem(markKey(owner), m); } catch { /* storage blocked: known for this page only */ } };
    try { const kept = store.getItem(markKey(owner)); if (kept === null) agree(agreed); else agreed = kept; } catch { /* storage blocked */ }
    const touched = () => mark() !== agreed;
    const rpc: Rpc = async (name, args) => {
      // A request that never ends would never be asked again. Repeating a save is safe: it keeps its write id.
      const stop = new AbortController(), t = setTimeout(() => stop.abort(), ANSWER), r = await client.rpc(name, args).abortSignal(stop.signal); clearTimeout(t);
      if (r.error?.code === 'PGRST202') { missing = true; sync.stop(); show({state: 'unavailable'}); }
      return r;
    };
    const sync = createGameSync({
      owner, rpc, storage: store, deviceId: deviceId(store),
      currentUser: async () => (await client.auth.getSession()).data.session?.user.id ?? null,
      onStatus: (s) => {
        if (missing) return;
        if (s.state === 'cleared-elsewhere') { try { clearDevice(store, owner); } catch { /* storage blocked */ } account = null; place = null; sent = null; last = ''; agree(mark()); arrived(); }
        if (s.state === 'saved' && sent) { place = sent.save; agree(sent.mark); sent = null; }
        // Still 'opening' until this device has taken in what the account holds, so nobody starts a game in between.
        held = s.state; if (ready) show({state: held});
      },
      onMerged: (s) => { account = s.progress; try { if (addToDevice(store, owner, s.progress)) arrived(); } catch { /* the account still has it */ } },
    });
    // The game writes its own keys; this notices, and gives back anything a running world overwrote with older state.
    const tick = () => {
      // Nothing is sent before the account has been read; the device keeps the play and its mark until then.
      if (!known || missing || !live) return;
      try {
        if (account) addToDevice(store, owner, account);
        const m = mark(), here = deviceSave(store, owner), save = place && m === agreed ? keepPlace(here, place) : here, now = saveKey(save);
        if (now !== last && !(last === '' && isEmpty(save.progress) && !save.position)) { last = now; sent = {save, mark: m}; sync.update(save); }
        else if (now === last && !sent && m !== agreed) agree(m);
      } catch { /* storage blocked: play continues */ }
    };
    const hide = () => { if (document.visibilityState === 'hidden') { tick(); if (!missing) void sync.flush(); } };
    setView({owner, state: 'opening', known: false, revision: 0, guest: guestLeft(), addGuest: () => {
      try { addToDevice(store, owner, deviceProgress(store, 'guest')); store.setItem('lemuria:guest-added:v1:' + owner, '1'); } catch { return; }
      show({guest: false}); arrived(); tick();
    }});
    void import('../game/multiverse/old-saves').then((m) => { if (live && m.noteOldSaves(store, owner)) show({guest: guestLeft()}); }).catch(() => { /* asked again next time */ });
    const takeIn = (r: Resume) => {
      const auto = r.saves.find((s) => s.slot === 'auto'), started = touched(); let cleared = false;
      try {
        const seen = Number(store.getItem(seenKey(owner)) ?? -1);
        if (auto && !auto.save && seen >= 0 && seen < auto.revision) { clearDevice(store, owner); cleared = true; arrived(); }
        if (auto?.save) {
          account = auto.save.progress; place = auto.save;
          const progress = addToDevice(store, owner, account), start = adoptStart(store, owner, auto.save, auto.savedAt);
          if (progress || start) arrived();
          last = saveKey(auto.save);
        }
        if (auto) store.setItem(seenKey(owner), String(auto.revision));
      } catch { /* storage blocked */ }
      if (!started || cleared) agree(mark());
    };
    // One lost request must not leave the player without their game: ask again until the account has answered.
    const ask = async (tries: number): Promise<void> => {
      const r = await sync.open();
      if (!live || missing) return;
      if (r) { takeIn(r); known = true; } else retry = setTimeout(() => void ask(tries + 1), Math.min(30000, 2000 * 2 ** tries));
      ready = true; show({state: held, known}); tick();
    };
    void ask(0);
    const timer = setInterval(tick, TICK);
    document.addEventListener('visibilitychange', hide);
    const leave = beforeSignOut(async () => { tick(); if (!missing) await sync.close(); });
    return () => { live = false; clearInterval(timer); clearTimeout(retry); document.removeEventListener('visibilitychange', hide); leave(); sync.stop(); };
  }, [owner]);
  // Signing in reaches the game one step before the effect above runs: until this view is that account's own, it is still being opened.
  const now = useMemo(() => !playground || !owner ? none : view.owner === owner ? view : {...none, state: 'opening' as const}, [view, owner]);
  return <Context.Provider value={now}>{children}</Context.Provider>;
}

/** Plain words for where the journey is kept. Null when there is nothing to add to the device line. */
export function accountSaveLine(state: AccountSave['state']): string | null {
  switch (state) {
    case 'off': return null;
    case 'opening': return 'Checking your account for a saved journey…';
    case 'saved': return 'Saved to your account';
    case 'idle': return 'Your journey will save to your account';
    case 'unsaved': case 'saving': return 'Saving to your account…';
    case 'offline': return 'Saved on this device; your account is out of reach and will be tried again';
    case 'signed-out': return 'Saved on this device; sign in again to save to your account';
    case 'refused': return 'Saved on this device; your account did not accept this save';
    case 'cleared-elsewhere': return 'You started over on another device';
    case 'unavailable': return 'Saved on this device; account saves are not switched on yet';
  }
}
