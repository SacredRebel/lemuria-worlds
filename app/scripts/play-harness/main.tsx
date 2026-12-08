// Logic harness for the V17.1 play mode (not shipped). It runs the real usePlayGame hook, PlayController,
// quest, save and PlayHUD in a browser, drawing the Sanctuary's colliders and stations top-down on a 2D canvas
// instead of the three.js scene. It proves the game logic and HUD by actual play; the 3D renderer is proven by
// scripts/browser-check.mjs against the built app.
import {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import type {SanctuaryManifest} from '../../src/worlds/sanctuary/sanctuary';
import {usePlayGame, type PlayGame} from '../../src/game/play/usePlayGame';
import {PlayHUD} from '../../src/game/play/PlayHUD';
import {doors, sluices, sunStones} from '../../src/game/play/stations';
import {stoneYaw} from '../../src/game/play/puzzles';

function TopDown({game}: {game: PlayGame}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!, g = c.getContext('2d')!, m = game.manifest, dpr = Math.min(2, devicePixelRatio || 1);
    c.width = c.clientWidth * dpr; c.height = c.clientHeight * dpr;
    const view = game.view, scale = Math.min(c.width, c.height) / 26; // about 26 m across, following the explorer
    const yaw = view.yaw;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#c9b98d'; g.fillRect(0, 0, c.width, c.height);
    // Rotate the map so "up" on screen is away from the camera, like the 3D follow view.
    g.translate(c.width / 2, c.height * 0.58); g.scale(scale, scale); g.rotate(yaw); g.translate(-view.position.x, -view.position.z);
    g.fillStyle = '#a9bf86'; g.fillRect(m.bounds.minX, m.bounds.minZ, m.bounds.maxX - m.bounds.minX, m.bounds.maxZ - m.bounds.minZ);
    g.fillStyle = '#6f6656';
    for (const k of m.colliders) { g.beginPath(); if (k.kind === 'circle') g.arc(k.x, k.z, k.r, 0, Math.PI * 2); else g.rect(k.x - k.w / 2, k.z - k.d / 2, k.w, k.d); g.fill(); }
    g.fillStyle = 'rgba(40,120,150,.85)'; g.beginPath(); g.arc(20, 0, 5.35, 0, Math.PI * 2); g.fill();
    for (const it of game.interactables) {
      const col = it.kind === 'discovery' ? (game.play.discoveries.includes(it.id) ? '#8a8a8a' : '#b06bd8') : it.kind === 'seat' ? '#7a5a3a' : it.kind === 'task' ? '#3deaa0' : it.kind === 'portal' ? '#d4ae66' : '#ffd77a';
      g.strokeStyle = col; g.lineWidth = .12; g.beginPath(); g.arc(it.x, it.z, it.kind === 'seat' ? .35 : .7, 0, Math.PI * 2); g.stroke();
    }
    for (const s of sluices) { g.fillStyle = game.play.rill[s.gate] ? '#3aa0ff' : '#5a3a22'; g.fillRect(s.object!.x - .4, s.object!.z - .4, .8, .8); }
    sunStones.forEach((s, i) => { g.save(); g.translate(s.x, s.z); g.rotate(-stoneYaw(game.play.stones[i])); g.fillStyle = '#e6d4a1'; g.beginPath(); g.moveTo(0, -.7); g.lineTo(.3, .2); g.lineTo(-.3, .2); g.fill(); g.restore(); });
    for (const d of doors) { g.fillStyle = game.play.doorsOpened.includes(d.id) ? '#2a1a10' : '#8a5a2a'; g.fillRect(d.door.x - .5, d.door.z - .08, 1, .16); }
    if (game.beacon) { g.strokeStyle = '#3deaa0'; g.lineWidth = .18; g.beginPath(); g.arc(game.beacon.x, game.beacon.z, 1.1, 0, Math.PI * 2); g.stroke(); g.setLineDash([.4, .4]); g.beginPath(); g.moveTo(view.position.x, view.position.z); g.lineTo(game.beacon.x, game.beacon.z); g.stroke(); g.setLineDash([]); }
    g.fillStyle = view.gait === 'run' ? '#ff7a4a' : '#ffffff'; g.beginPath(); g.arc(view.position.x, view.position.z, .35, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#173b32'; g.lineWidth = .08; g.stroke();
  });
  return <canvas ref={ref} className="lp-scene" style={{width: '100%', height: '100%'}} {...game.sceneHandlers}/>;
}

function Harness({m}: {m: SanctuaryManifest}) {
  const game = usePlayGame({manifest: m, scope: 'harness', onTravel: path => { (window as any).__travelled = path; game.actions.toast('Travel requested: ' + path); }});
  (window as any).__game = game;
  return <PlayHUD game={game} missionsHome="https://playground.example" verified={{signedIn: false, connected: false, xp: null}} onExit={() => { (window as any).__exited = true; }}><TopDown game={game}/></PlayHUD>;
}

function App() {
  const [m, setM] = useState<SanctuaryManifest | null>(null);
  useEffect(() => { fetch('/manifest.json').then(r => r.json()).then(setM); }, []);
  return m ? <Harness m={m}/> : <p>Loading…</p>;
}
createRoot(document.getElementById('root')!).render(<App/>);
