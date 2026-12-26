/* eslint-disable @typescript-eslint/no-explicit-any -- patched shader materials, merged buffers and saved data have no useful static type */
import './infinite-dream.css';
import {Dream} from './dream';
import {renderScore} from './audio';
import * as assets from './export-assets';
const host = document.getElementById('dream')!; host.classList.add('dream-host');
const q = new URLSearchParams(location.search);
try { const d = new Dream(host, {test: q.has('test'), quality: q.get('quality') ?? undefined}); (window as any).__dream = d; (window as any).__renderScore = renderScore; (window as any).__assets = assets; (window as any).__booted = new Promise<void>((r) => setTimeout(() => void d.boot((q.get('realm') as any) || 'hub').then(r), 60)); }
catch (e) { console.error(e); host.textContent = 'This world needs WebGL 2, which this browser or device does not offer.'; }
