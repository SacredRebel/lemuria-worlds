import {useEffect, useRef} from 'react';
import {useHumanAvatar} from './HumanAvatarContext';
import {fetchLook, readLook} from './wardrobe';

/** Loads the traveler's chosen Lemurian look once, so every world walks with the same avatar. */
export function LemurianAvatarBootstrap() {
  const {model, loading, importModel} = useHumanAvatar();
  const started = useRef(false);
  useEffect(() => {
    if (model || loading || started.current) return;
    started.current = true;
    const c = new AbortController();
    fetchLook(readLook(), c.signal).then((f) => importModel(f)).catch(() => { started.current = false; });
    return () => c.abort();
  }, [model, loading, importModel]);
  return null;
}
