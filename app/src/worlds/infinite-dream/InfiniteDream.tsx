// The Infinite Dream as a page of Lemuria Worlds. All of its work happens outside React.
import {useEffect, useRef, useState} from 'react';
import {useNavigate} from 'react-router-dom';
import './infinite-dream.css';
export default function InfiniteDream() {
  const host = useRef<HTMLDivElement>(null), go = useNavigate(), [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true, dream: import('./dream').Dream | null = null;
    void import('./dream').then(({Dream}) => { if (!live || !host.current) return; dream = new Dream(host.current, {onExit: () => go('/worlds')}); return dream.boot(); }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; dream?.dispose(); };
  }, [go]);
  return <main className="dream-host" style={{position: 'fixed', inset: 0, zIndex: 40}} ref={host} data-page="infinite-dream">{failed && <p role="alert" style={{padding: 24}}>This world could not open. It needs WebGL 2, which this browser or device does not offer.</p>}</main>;
}
