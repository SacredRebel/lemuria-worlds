import {useEffect, useRef} from 'react';
import {useLocation, useNavigate} from 'react-router-dom';
import {useHumanAvatar} from './HumanAvatarContext';
import {readLook} from './wardrobe';
import {useIdentity} from '../plugs/identity';
import {characterEntryLook} from '../plugs/character-entry';

/** A portable stock body is a session-only hint, never a saved local preference. */
export function LemurianAvatarBootstrap() {
  const {model, loading, error, loadLook} = useHumanAvatar();
  const {loading:identityLoading} = useIdentity();
  const location = useLocation();
  const navigate = useNavigate();
  const consumed = useRef<string|null>(null);
  const load = useRef(loadLook);
  load.current = loadLook;
  useEffect(() => {
    if (identityLoading) return;
    if (location.hash.startsWith('#character=')) {
      if (consumed.current === location.hash) return;
      consumed.current = location.hash;
      const incoming = characterEntryLook(location.hash);
      // Replace only the portable fragment, not ordinary anchors or auth callback data.
      navigate({pathname:location.pathname,search:location.search,hash:''},{replace:true,state:location.state});
      if (incoming) { void load.current(incoming, false); return; }
    } else consumed.current = null;
    if (!model && !loading && !error) void load.current(readLook());
  }, [location, navigate, model, loading, error, identityLoading]);
  return null;
}
