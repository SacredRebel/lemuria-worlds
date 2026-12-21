// Lemuria Worlds header. Lemuria's own navigation; the platform lives on Playground.
import {useContext, useState} from 'react';
import {Link, useLocation} from 'react-router-dom';
import {useIdentity} from '../plugs/identity';
import {playgroundOrigin} from '../plugs/playground-auth';
import {openPlaygroundPanel,playgroundAccountUrl} from '../game/PlaygroundPanel';

import {InPanel} from './in-panel';

const links: [string, string][] = [
  ['/sanctuary', 'Sanctuary'],
  ['/worlds', 'Seven worlds'],
  ['/portal', 'World portal'],
  ['/activities', 'Learn'],
  ['/regenerate', 'Real impact'],
];

export function PageHeader(_props: {showMenu?: boolean}) {
  const {session, profile} = useIdentity();
  const {pathname} = useLocation();
  const [open, setOpen] = useState(false);
  const back = playgroundOrigin;
  if (useContext(InPanel)) return null;
  return <header className="fixed inset-x-0 top-0 z-40 border-b border-[#d5c38c]/40 bg-[#102d28]/95 text-[#f1ead7] backdrop-blur">
    <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
      <Link to="/" className="font-semibold tracking-[0.2em]">LEMURIA</Link>
      <nav aria-label="Lemuria worlds" className="ml-4 hidden gap-1 md:flex">
        {links.slice(0, 2).map(([to, label]) => <Link key={to} to={to} aria-current={pathname.startsWith(to) ? 'page' : undefined} className={'rounded-full px-3 py-1 text-sm ' + (pathname.startsWith(to) ? 'bg-[#d5c38c] text-[#102d28]' : 'hover:bg-white/10')}>{label}</Link>)}
        <button type="button" aria-haspopup="dialog" onClick={() => openPlaygroundPanel('character')} className="rounded-full px-3 py-1 text-sm hover:bg-white/10">Avatar</button>
        {links.slice(2).map(([to, label]) => <Link key={to} to={to} aria-current={pathname.startsWith(to) ? 'page' : undefined} className={'rounded-full px-3 py-1 text-sm ' + (pathname.startsWith(to) ? 'bg-[#d5c38c] text-[#102d28]' : 'hover:bg-white/10')}>{label}</Link>)}
      </nav>
      <div className="ml-auto flex items-center gap-2 text-sm">
        {back && <a className="hidden rounded-full border border-white/30 px-3 py-1 sm:inline" href={back} target={window.parent!==window?'_blank':undefined} rel="noopener noreferrer">Back to Playground</a>}
        {session ? <a href={playgroundAccountUrl} target="_blank" rel="noopener noreferrer" title="Your account on Playground (new tab)" className="rounded-full bg-white/10 px-3 py-1">{profile?.display_name || 'Signed in'}</a>
          : <Link to={'/sign-in?next=' + encodeURIComponent(pathname)} className="rounded-full bg-[#d5c38c] px-3 py-1 text-[#102d28]">Sign in</Link>}
        <button className="rounded-md border border-white/30 px-2 py-1 md:hidden" aria-expanded={open} aria-controls="lemuria-mobile-nav" onClick={() => setOpen((v) => !v)}>Menu</button>
      </div>
    </div>
    {open && <nav id="lemuria-mobile-nav" aria-label="Lemuria worlds" className="grid gap-1 border-t border-white/10 p-3 md:hidden">
      {links.map(([to, label]) => <Link key={to} to={to} onClick={() => setOpen(false)} className="rounded-md px-3 py-2 hover:bg-white/10">{label}</Link>)}
      <button type="button" aria-haspopup="dialog" onClick={() => { setOpen(false); openPlaygroundPanel('character'); }} className="rounded-md px-3 py-2 text-left hover:bg-white/10">Avatar</button>
      {back && <a className="rounded-md px-3 py-2 hover:bg-white/10" href={back} target={window.parent!==window?'_blank':undefined} rel="noopener noreferrer">Back to Playground</a>}
    </nav>}
  </header>;
}
