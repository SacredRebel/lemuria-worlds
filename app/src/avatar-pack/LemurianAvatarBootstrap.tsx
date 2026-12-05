import {useEffect, useRef} from 'react';
import {useHumanAvatar} from './HumanAvatarContext';
import {readLook} from './wardrobe';
import {useIdentity} from '../plugs/identity';
import {characterEntryLook} from '../plugs/character-entry';

/** Bootstrap uses the same latest-request-wins loader as the studio.
 * A portable stock body is a session-only hint, never a saved local preference.
 */
export function LemurianAvatarBootstrap() {
  const {model, loading, error, loadLook} = useHumanAvatar();
  const {loading:identityLoading} = useIdentity();
  const entry = useRef(characterEntryLook(window.location.hash));
  const load = useRef(loadLook);
  load.current = loadLook;
  useEffect(() => {
    if (identityLoading || model || loading || error) return;
    const incoming = entry.current;
    entry.current = null;
    if (incoming) void load.current(incoming, false);
    else void load.current(readLook());
  }, [model, loading, error, identityLoading]);
  return null;
}
