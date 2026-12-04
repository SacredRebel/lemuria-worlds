import {useEffect, useRef} from 'react';
import {useHumanAvatar} from './HumanAvatarContext';
import {readLook} from './wardrobe';

/** Bootstrap uses the same latest-request-wins loader as the studio. */
export function LemurianAvatarBootstrap() {
  const {model, loading, error, loadLook} = useHumanAvatar();
  const load = useRef(loadLook);
  load.current = loadLook;
  useEffect(() => {
    if (!model && !loading && !error) void load.current(readLook());
  }, [model, loading, error]);
  return null;
}
