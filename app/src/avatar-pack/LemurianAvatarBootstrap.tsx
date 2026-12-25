import {useEffect, useRef} from 'react';
import {useLocation, useNavigate} from 'react-router-dom';
import {useHumanAvatar} from './HumanAvatarContext';
import {hasSavedLook, readBody, readLook} from './wardrobe';
import {useIdentity} from '../plugs/identity';
import {characterEntryCard, parseCharacterCard} from '../plugs/character-entry';
import {playground} from '../plugs/playground-auth';
import {useCharacterRevision} from '../plugs/playground-links';
import {linenOf, setAccountCard, setEntryCard, useChosenCharacter} from './chosen-character';
import {dyeFor} from './dye';
import {useOwn} from './welcome';
import {personOf} from './people';

/**
 * Loads the person's Playground character: the real human (Aarav or Ananya) from the pinned, hash-checked address,
 * dyed with their colours. Nothing chosen: Aarav. A linen look picked in Worlds still wins over the default.
 * The block figure stands only when a body could not be fetched, or when the person chose the figure. While one downloads
 * nobody stands there: the body fades in when it is ready.
 */
export function LemurianAvatarBootstrap() {
  const {model, loading, loadLook, loadOwn, importStock, clear, setAwaited} = useHumanAvatar();
  const own = useOwn();
  const {session, loading:identityLoading} = useIdentity();
  const uid = session?.user.id ?? null;
  const revision = useCharacterRevision();
  const {card} = useChosenCharacter();
  const location = useLocation();
  const navigate = useNavigate();
  const tried = useRef('');
  const act = useRef({loadLook, loadOwn, importStock, clear});
  act.current = {loadLook, loadOwn, importStock, clear};

  // The #character= card from Playground's /enter: kept for this tab, then removed from the address. `handed` stays on the
  // page's own entry, so the menu, which may arrive later on a slow line, still knows this player has chosen and came to play.
  useEffect(() => {
    if (!location.hash.startsWith('#character=')) return;
    const incoming = characterEntryCard(location.hash);
    navigate({pathname:location.pathname,search:location.search,hash:''},{replace:true,state:{...(location.state as object|null),handed:Boolean(incoming)}});
    if (incoming) setEntryCard(incoming);
  }, [location, navigate]);

  // The account card, read again whenever the Playground panel says the character was saved.
  useEffect(() => {
    if (!uid || !playground) { setAccountCard(null); return; }
    let live = true;
    void Promise.resolve(playground.rpc('my_portable_character_card_v1')).then(({data, error}) => {
      // No consent, no saved body, or Playground without the B-09 migration: keep what the entry card said.
      if (live) setAccountCard(error ? null : parseCharacterCard(data));
    }, () => { if (live) setAccountCard(null); });
    return () => { live = false; };
  }, [uid, revision]);

  const linen = linenOf(card);
  const want = own.worn ? 'own:' + own.id : linen ? 'look:' + linen : card?.body === 'figure' ? 'figure' : card?.body ?? (hasSavedLook() ? 'look:' + readLook() : readBody() ?? 'aarav');
  const wasOwn = useRef(false);
  useEffect(() => {
    if (identityLoading || loading) return;
    const key = want + '|' + (uid ?? '');
    // From their own character to another pick: the menu has loaded that pick itself, the simple figure included.
    const picked = wasOwn.current && !own.worn && own.id; wasOwn.current = own.worn; if (picked) { tried.current = key; setAwaited(false); return; }
    if (want === 'figure') { if (model) act.current.clear(); tried.current = key; setAwaited(false); return; }
    const have = model?.stockId ?? (model?.lookId ? 'look:' + model.lookId : model?.own ? 'own:' + model.own : null);
    if (have === want || tried.current === key) return;
    tried.current = key; // one try per choice; a failed download leaves the block figure, never a retry loop
    setAwaited(true);
    const come: Promise<unknown> = own.worn ? act.current.loadOwn()
      : want.startsWith('look:') ? act.current.loadLook(want.slice(5) as ReturnType<typeof readLook>, false)
      : act.current.importStock(want);
    void come.finally(() => { if (tried.current === key) setAwaited(false); });
  }, [setAwaited, want, own.worn, own.id, uid, model, loading, identityLoading]);

  // Colours: Playground's dye on the stock body. A failed mask download leaves the natural colours.
  const colors = card?.colors ?? null;
  useEffect(() => {
    if (!model?.stockId || personOf(model.stockId)) return; // Lemuria's people carry their own colours (people.ts)
    let live = true;
    dyeFor(model.gltf.scene).then(d => { if (live) d.apply(colors); }, () => {});
    return () => { live = false; };
  }, [model, colors]);
  return null;
}
