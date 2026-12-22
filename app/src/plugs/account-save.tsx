// Plug 3, saves: a signed-in player's practice journey is kept on their Playground account, so it continues on another
// device. Uses Playground's own calls (docs/schemas/game-saves.v1.md there). Without them the game stays device-only.
import {createContext, useContext, useEffect, useMemo, useState, type ReactNode} from 'react';
import {addToDevice, adoptStart, clearDevice, deviceProgress, deviceSave, isEmpty, seenKey} from '../game/account-progress';
import {createGameSync, deviceId, type Progress, type Rpc, type SyncState} from '../shared/game-save';
import {beforeSignOut, useIdentity} from './identity';
import {playground} from './playground-auth';

/** 'off': guest, or no accounts in this build. 'unavailable': Playground does not have game saves yet. */
export type AccountSave = {state: SyncState | 'off' | 'opening' | 'unavailable'; /** Goes up when account progress reached this device. */ revision: number; /** Guest progress on this device that could be added. */ guest: boolean; addGuest: () => void};
const none: AccountSave = {state: 'off', revision: 0, guest: false, addGuest: () => {}};
const Context = createContext<AccountSave>(none);
export const useAccountSave = () => useContext(Context);
const TICK = 3000;

export function AccountSaveProvider({children}: {children: ReactNode}) {
  const {session} = useIdentity(), owner = session?.user.id ?? null;
  const [view, setView] = useState<AccountSave>(none);
  useEffect(() => {
    if (!playground || !owner) { setView(none); return; }
    const client = playground, store = window.localStorage;
    let live = true, ready = false, missing = false, last = '', account: Progress | null = null, held: SyncState = 'idle';
    const show = (v: Partial<AccountSave>) => { if (live) setView((s) => ({...s, ...v})); };
    const arrived = () => { if (live) setView((s) => ({...s, revision: s.revision + 1})); };
    const guestLeft = () => { try { const g = deviceProgress(store, 'guest'); return !isEmpty(g) && store.getItem('lemuria:guest-added:v1:' + owner) === null; } catch { return false; } };
    const rpc: Rpc = async (name, args) => {
      const r = await client.rpc(name, args);
      if (r.error?.code === 'PGRST202') { missing = true; sync.stop(); show({state: 'unavailable'}); }
      return r;
    };
    const sync = createGameSync({
      owner, rpc, storage: store, deviceId: deviceId(store),
      currentUser: async () => (await client.auth.getSession()).data.session?.user.id ?? null,
      onStatus: (s) => {
        if (missing) return;
        if (s.state === 'cleared-elsewhere') { try { clearDevice(store, owner); } catch { /* storage blocked */ } account = null; last = ''; arrived(); }
        // Still 'opening' until this device has taken in what the account holds, so nobody starts a game in between.
        held = s.state; if (ready) show({state: held});
      },
      onMerged: (s) => { account = s.progress; try { if (addToDevice(store, owner, s.progress)) arrived(); } catch { /* the account still has it */ } },
    });
    // The game writes its own keys; this notices, and gives back anything a running world overwrote with older state.
    const tick = () => {
      if (!ready || missing || !live) return;
      try {
        if (account) addToDevice(store, owner, account);
        const save = deviceSave(store, owner), now = JSON.stringify(save);
        if (now !== last && !(last === '' && isEmpty(save.progress) && !save.position)) { last = now; sync.update(save); }
      } catch { /* storage blocked: play continues */ }
    };
    const hide = () => { if (document.visibilityState === 'hidden') { tick(); if (!missing) void sync.flush(); } };
    setView({state: 'opening', revision: 0, guest: guestLeft(), addGuest: () => {
      try { addToDevice(store, owner, deviceProgress(store, 'guest')); store.setItem('lemuria:guest-added:v1:' + owner, '1'); } catch { return; }
      show({guest: false}); arrived(); tick();
    }});
    void sync.open().then((r) => {
      if (!live || missing) return;
      const auto = r?.saves.find((s) => s.slot === 'auto');
      try {
        const seen = Number(store.getItem(seenKey(owner)) ?? -1);
        if (auto && !auto.save && seen >= 0 && seen < auto.revision) { clearDevice(store, owner); arrived(); }
        if (auto?.save) {
          account = auto.save.progress;
          const progress = addToDevice(store, owner, account), start = adoptStart(store, owner, auto.save, auto.savedAt);
          if (progress || start) arrived();
          last = JSON.stringify({...auto.save, position: null, orientation: null, world: null});
        }
        if (auto) store.setItem(seenKey(owner), String(auto.revision));
      } catch { /* storage blocked */ }
      ready = true; show({state: held}); tick();
    });
    const timer = setInterval(tick, TICK);
    document.addEventListener('visibilitychange', hide);
    const leave = beforeSignOut(async () => { tick(); if (!missing) await sync.close(); });
    return () => { live = false; clearInterval(timer); document.removeEventListener('visibilitychange', hide); leave(); sync.stop(); };
  }, [owner]);
  return <Context.Provider value={useMemo(() => view, [view])}>{children}</Context.Provider>;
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
