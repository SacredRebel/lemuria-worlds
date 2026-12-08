// The play mode's heads-up display: objective, contextual prompt, toasts, touch controls, station panels, pause
// menu, settings and the session summary. React only (no UI kit, no three.js) so it renders the same in the 3D
// game and in the logic harness. Styles: play.css (plain CSS, lp- prefix).
import {useEffect, useRef, useState, type ReactNode, type PointerEvent as RPointerEvent} from 'react';
import type {PlayGame} from './usePlayGame';
import {interactLabel} from './input';
import {chapters, milestones, objectives, sessionSummary} from './quest';
import {lessonFor} from './lessons';
import {discoveries, doors, portalInteractables} from './stations';
import {defaultSettings, showTouchControls, type PlaySettings} from './settings';
import './play.css';

export type VerifiedSummary = {signedIn: boolean; connected: boolean; xp: number | null};

export function PlayHUD({game, missionsHome, verified, onExit, children}: {game: PlayGame; missionsHome: string; verified: VerifiedSummary; onExit: () => void; children?: ReactNode}) {
  const {play, ctx, view, near, objective, chapter, panel, menu, toasts, device, settings, saveState, actions} = game;
  const coarse = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
  const touch = showTouchControls(settings.touchControls, coarse);
  const reduced = settings.reducedMotion === 'on' || (settings.reducedMotion === 'system' && typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const done = objectives.filter(o => o.done(play, ctx)).length;
  const prompt = near ? (near.verb ? near.verb + ' ' + near.label : near.label) : '';
  const gaitText = game.pose === 'Sit' ? 'Sitting' : game.pose === 'Meditation' ? 'Meditating' : view.gait === 'run' ? 'Running' : view.gait === 'walk' ? 'Walking' : 'Standing';
  const chapterIndex = chapters.findIndex(c => c.id === chapter.id) + 1;
  return (
    <div className={'lp-root' + (reduced ? ' lp-reduced' : '')} style={{['--lp-scale' as string]: String(settings.textScale)}}
      data-play-hud data-x={view.position.x.toFixed(2)} data-z={view.position.z.toFixed(2)} data-near={near?.id ?? ''} data-objective={objective?.id ?? 'complete'}
      data-paused={panel || menu ? 'true' : 'false'} data-gait={view.gait} data-yaw={view.yaw.toFixed(2)}>
      {children}
      <section className="lp-objective" aria-label="Current objective">
        <p className="lp-chapter">{objective ? 'Chapter ' + chapterIndex + ' · ' + chapter.title : 'Journey complete'} <span className="lp-count">{done}/{objectives.length}</span></p>
        <h1 className="lp-title" data-testid="play-objective">{objective ? objective.title(play, ctx) : 'Roam freely, or start a new session'}</h1>
        {objective && <p className="lp-hint">{objective.hint}</p>}
        <div className="lp-row">
          {objective && objective.target(play, ctx) && (view.guiding
            ? <button type="button" className="lp-btn lp-small" onClick={actions.stopGuide}>Stop guide</button>
            : <button type="button" className="lp-btn lp-small" onClick={actions.guideToObjective}>Guide me{device === 'keyboard' ? ' (G)' : device === 'gamepad' ? ' (X)' : ''}</button>)}
          <span className="lp-gait" data-testid="play-gait" aria-live="polite">{gaitText}</span>
        </div>
      </section>
      <div className="lp-topright">
        <span className="lp-badge" title="Simulated practice, saved on this device. Not verified contribution.">Practice</span>
        <button type="button" className="lp-btn lp-icon" aria-label="Pause" onClick={() => actions.setMenu('pause')}>❚❚</button>
      </div>
      <div className="lp-toasts" role="status" aria-live="polite" aria-label="Game messages">
        {toasts.map(t => <p key={t.id} className={'lp-toast lp-' + t.tone}>{t.text}</p>)}
      </div>
      {prompt && !panel && !menu && (
        <button type="button" className="lp-prompt" data-testid="play-prompt" onClick={() => { actions.setDevice(touch ? 'touch' : device); actions.interact(); }}>
          <kbd>{interactLabel(device)}</kbd> {prompt}
        </button>
      )}
      {touch && !panel && !menu && <TouchControls game={game}/>}
      {panel && <PanelView game={game} missionsHome={missionsHome} verified={verified}/>}
      {menu && <MenuView game={game} onExit={onExit}/>}
      {!saveState.ok && <p className="lp-warn-line" role="alert">Browser storage is blocked: progress lasts until you leave.</p>}
    </div>
  );
}

/** Analog joystick (pointer events, one finger), run toggle, camera turn and interact buttons. */
function TouchControls({game}: {game: PlayGame}) {
  const base = useRef<HTMLDivElement>(null), [knob, setKnob] = useState({x: 0, y: 0}), active = useRef<number | null>(null);
  const R = 46;
  const update = (e: RPointerEvent) => {
    const b = base.current!.getBoundingClientRect();
    let dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2);
    const d = Math.hypot(dx, dy); if (d > R) { dx = dx / d * R; dy = dy / d * R; }
    setKnob({x: dx, y: dy});
    const m = Math.hypot(dx, dy) / R, dz = 0.12;
    const k = m <= dz ? 0 : (m - dz) / (1 - dz) / Math.max(m, 1e-6);
    game.joystick.current = {x: dx / R * k, z: dy / R * k};
  };
  const end = () => { active.current = null; setKnob({x: 0, y: 0}); game.joystick.current = {x: 0, z: 0}; };
  const hold = (key: string) => ({
    onPointerDown: (e: RPointerEvent<HTMLButtonElement>) => { e.stopPropagation(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* released */ } game.actions.hold(key, true); },
    onPointerUp: () => game.actions.hold(key, false), onPointerCancel: () => game.actions.hold(key, false), onLostPointerCapture: () => game.actions.hold(key, false),
    onContextMenu: (e: {preventDefault: () => void}) => e.preventDefault(),
  });
  return (
    <div className="lp-touch" onPointerDown={e => e.stopPropagation()}>
      <div ref={base} className="lp-stick" role="slider" aria-label="Move joystick" aria-valuetext="Drag to walk" aria-valuenow={0}
        onPointerDown={e => { e.stopPropagation(); active.current = e.pointerId; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* released */ } game.actions.setDevice('touch'); update(e); }}
        onPointerMove={e => { if (active.current === e.pointerId) update(e); }} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
        <span className="lp-knob" style={{transform: `translate(${knob.x}px, ${knob.y}px)`}}/>
      </div>
      <div className="lp-cluster">
        <button type="button" className="lp-btn lp-round" aria-label="Turn camera left" {...hold('j')}>⟲</button>
        <button type="button" className="lp-btn lp-round" aria-label="Turn camera right" {...hold('l')}>⟳</button>
        <button type="button" className={'lp-btn lp-round' + (game.running ? ' lp-on' : '')} aria-pressed={game.running} onClick={() => game.actions.setTouchRun(!game.running)}>Run</button>
      </div>
    </div>
  );
}

function Dialog({title, label, children, onClose}: {title: string; label?: string; children: ReactNode; onClose?: () => void}) {
  const ref = useRef<HTMLDivElement>(null);
  // Focus the main action, so Enter or the gamepad's A continues; Esc closes.
  useEffect(() => { const el = ref.current?.querySelector<HTMLElement>('.lp-primary') ?? ref.current?.querySelector<HTMLElement>('button,a,select,input'); el?.focus(); }, [title]);
  return (
    <div className="lp-scrim" data-play-overlay onPointerDown={e => e.stopPropagation()}>
      <div ref={ref} className="lp-dialog" role="dialog" aria-modal="true" aria-label={label ?? title}>
        <div className="lp-dialog-head"><h2>{title}</h2>{onClose && <button type="button" className="lp-btn lp-icon" aria-label="Close" onClick={onClose}>✕</button>}</div>
        {children}
      </div>
    </div>
  );
}

function PanelView({game, missionsHome, verified}: {game: PlayGame; missionsHome: string; verified: VerifiedSummary}) {
  const {panel, actions} = game;
  if (!panel) return null;
  if (panel.type === 'lesson') return <LessonPanel key={panel.id} id={panel.id} game={game}/>;
  if (panel.type === 'discovery') {
    const d = discoveries.find(x => x.id === panel.id)!;
    return <Dialog title={d.label} onClose={actions.closePanel}><p>{d.fact}</p><p className="lp-note">Discovery {game.play.discoveries.length}/{discoveries.length}</p><button type="button" className="lp-btn lp-primary" onClick={actions.closePanel}>Continue</button></Dialog>;
  }
  if (panel.type === 'door') {
    const d = doors.find(x => x.id === panel.id)!;
    return <Dialog title={d.home ? 'Your cottage' : "The weaver's cottage"} onClose={actions.closePanel}>
      {d.home
        ? <><p>The door swings open on a cool, quiet room. This cottage is your save point: rest here any time.</p><p className="lp-note">{game.saveState.ok ? 'Progress saved on this device.' : 'Storage is blocked in this browser.'}</p><button type="button" className="lp-btn" onClick={() => actions.save(true)}>Save again</button></>
        : <p>Linen hangs drying just inside the door. The interior is not modelled yet in this concept village.</p>}
      <button type="button" className="lp-btn lp-primary" onClick={actions.closePanel}>Continue</button>
    </Dialog>;
  }
  if (panel.type === 'portal') {
    const p = portalInteractables(game.manifest).find(x => x.id === panel.id)!;
    if (p.id === 'portal-technology') return <Dialog title="Future Earth gate" onClose={actions.closePanel}>
      <p>Step through to Future Earth, the concept world of regenerative technology. Your progress is saved first, and you return here when you come back to the game.</p>
      <button type="button" className="lp-btn lp-primary" onClick={() => actions.travel('/worlds/future-earth', 'portal-technology')}>Travel to Future Earth</button>
      <button type="button" className="lp-btn" onClick={actions.closePanel}>Stay in the Sanctuary</button>
    </Dialog>;
    return <Dialog title={p.label + ' gate'} onClose={actions.closePanel}>
      <p>This gate links to real {p.category} missions on Playground. Missions are actions in the real world, and a steward checks the evidence before any XP is verified. This game never awards them.</p>
      <a className="lp-btn" href={missionsHome + '/missions?category=' + encodeURIComponent(p.category)} target="_blank" rel="noopener noreferrer">Open {p.category} missions on Playground</a>
      <button type="button" className="lp-btn lp-primary" onClick={actions.closePanel}>Keep playing</button>
    </Dialog>;
  }
  return <SummaryPanel game={game} verified={verified}/>;
}

function LessonPanel({id, game}: {id: string; game: PlayGame}) {
  const lesson = lessonFor(id)!;
  const [step, setStep] = useState(-1), [picked, setPicked] = useState<number | null>(null), [missed, setMissed] = useState(false), [firstTry, setFirstTry] = useState(0);
  const passed = game.play.stations.includes(id);
  const q = step >= 0 ? lesson.questions[step] : null;
  const finish = () => game.actions.completeLesson(id, lesson.questions.length ? firstTry : null);
  const choose = (i: number) => {
    if (!q || picked === q.answer) return;
    setPicked(i);
    if (i === q.answer) { if (!missed) setFirstTry(n => n + 1); } else setMissed(true);
  };
  const next = () => { setPicked(null); setMissed(false); setStep(s => s + 1); };
  return (
    <Dialog title={lesson.title} onClose={game.actions.closePanel}>
      {step === -1 && <>
        {lesson.intro.map(t => <p key={t}>{t}</p>)}
        {lesson.questions.length
          ? <button type="button" className="lp-btn lp-primary" onClick={() => setStep(0)}>{passed ? 'Practise again' : 'Begin · 3 questions'}</button>
          : <button type="button" className="lp-btn lp-primary" onClick={finish}>Continue</button>}
      </>}
      {q && <>
        <p className="lp-note">Question {step + 1} of {lesson.questions.length}</p>
        <p className="lp-question" id={'q-' + id + '-' + step}>{q.prompt}</p>
        <div className="lp-options" role="group" aria-labelledby={'q-' + id + '-' + step}>
          {q.options.map((o, i) => <button key={o} type="button" className={'lp-btn lp-option' + (picked === i ? (i === q.answer ? ' lp-right' : ' lp-wrong') : '')} aria-pressed={picked === i} onClick={() => choose(i)}>{o}</button>)}
        </div>
        <p className="lp-feedback" role="status">{picked === null ? '' : picked === q.answer ? 'Right. ' + q.why : 'Not quite. Try another answer.'}</p>
        {picked === q.answer && <button type="button" className="lp-btn lp-primary" onClick={next}>{step + 1 < lesson.questions.length ? 'Next question' : 'Finish'}</button>}
      </>}
      {step >= lesson.questions.length && lesson.questions.length > 0 && <>
        <p>Lesson complete. First-try answers: {firstTry}/{lesson.questions.length}.</p>
        <p className="lp-note">Practice score, saved on this device.</p>
        <button type="button" className="lp-btn lp-primary" onClick={finish}>Continue</button>
      </>}
    </Dialog>
  );
}

function SummaryPanel({game, verified}: {game: PlayGame; verified: VerifiedSummary}) {
  const s = sessionSummary(game.play, game.ctx);
  return (
    <Dialog title="The Sanctuary is restored" label="Session summary" onClose={game.actions.closePanel}>
      <p>Water runs to the orchard, the soil is alive, the village has met and the sun stones are aligned. Thank you for playing.</p>
      <div className="lp-columns">
        <section aria-label="Practice in this game">
          <h3>Practice in this game</h3>
          <p className="lp-note">Simulated. Saved on this device only. Not verified contribution.</p>
          <ul>
            <li>{s.objectives}/{s.objectivesTotal} objectives</li>
            <li>{s.discoveries}/{s.discoveriesTotal} discoveries</li>
            <li>{s.firstTryAnswers}/{s.questions} first-try answers</li>
            <li>About {s.minutes} min played</li>
          </ul>
          <p className="lp-note">Milestones: {s.milestones.join(', ') || 'none yet'}</p>
        </section>
        <section aria-label="Verified contribution">
          <h3>Verified contribution</h3>
          <p className="lp-note">Only from Playground missions, after a steward checks the evidence.</p>
          <p>{!verified.signedIn ? 'Sign in with Playground to see your verified record.' : verified.xp === null ? (verified.connected ? 'No verified contribution yet.' : 'Your verified record could not be loaded right now.') : verified.xp + ' verified XP on Playground'}</p>
        </section>
      </div>
      <button type="button" className="lp-btn lp-primary" onClick={game.actions.closePanel}>Keep exploring</button>
      <button type="button" className="lp-btn" onClick={() => game.actions.travel('/portal')}>Return to the World Portal</button>
    </Dialog>
  );
}

function MenuView({game, onExit}: {game: PlayGame; onExit: () => void}) {
  const {menu, actions, play, ctx, saveState} = game;
  if (menu === 'settings') return <SettingsView game={game}/>;
  if (menu === 'controls') return <Dialog title="Controls" onClose={() => actions.setMenu('pause')}><ControlsTable/><button type="button" className="lp-btn lp-primary" onClick={() => actions.setMenu('pause')}>Back</button></Dialog>;
  if (menu === 'restart') return <Dialog title="Start a new session?" onClose={() => actions.setMenu('pause')}>
    <p>Lessons, puzzles, discoveries and milestones start again. Your village orchard and district progress are kept.</p>
    <button type="button" className="lp-btn lp-danger" onClick={actions.restart}>Start over</button>
    <button type="button" className="lp-btn lp-primary" onClick={() => actions.setMenu('pause')}>Cancel</button>
  </Dialog>;
  const ago = saveState.at ? Math.max(0, Math.round((Date.now() - saveState.at) / 60000)) : null;
  return (
    <Dialog title="Paused" label="Pause menu" onClose={() => actions.setMenu(null)}>
      <button type="button" className="lp-btn lp-primary" onClick={() => actions.setMenu(null)}>Resume</button>
      <div className="lp-grid">
        <button type="button" className="lp-btn" onClick={() => { actions.setMenu(null); actions.guideToObjective(); }}>Guide me to the objective</button>
        <button type="button" className="lp-btn" onClick={() => actions.save(true)}>Save now</button>
        <button type="button" className="lp-btn" onClick={actions.loadLast}>Load last save</button>
        <button type="button" className="lp-btn" onClick={actions.unstuck}>Return to save point</button>
        <button type="button" className="lp-btn" onClick={() => actions.setMenu('settings')}>Settings</button>
        <button type="button" className="lp-btn" onClick={() => actions.setMenu('controls')}>Controls</button>
        <button type="button" className="lp-btn" onClick={() => actions.setMenu('restart')}>Start over</button>
        <button type="button" className="lp-btn" onClick={() => { actions.save(); onExit(); }}>Save and exit</button>
      </div>
      <p className="lp-note">{saveState.ok ? (ago === null ? 'Not saved yet.' : 'Last saved ' + (ago ? ago + ' min ago' : 'just now') + ' on this device.') : 'Storage is blocked in this browser.'}</p>
      <details className="lp-journal"><summary>Journal</summary>
        <ol>{objectives.map(o => <li key={o.id} className={o.done(play, ctx) ? 'lp-done' : ''}>{o.done(play, ctx) ? '✓ ' : ''}{o.title(play, ctx)}</li>)}</ol>
        <p className="lp-note">Practice milestones: {milestones.filter(x => play.milestones.includes(x.id)).map(x => x.title).join(', ') || 'none yet'} · Discoveries {play.discoveries.length}/{discoveries.length}</p>
      </details>
    </Dialog>
  );
}

function SettingsView({game}: {game: PlayGame}) {
  const {settings, actions} = game;
  const set = <K extends keyof PlaySettings>(k: K, v: PlaySettings[K]) => actions.setSettings({...settings, [k]: v});
  const choice = <K extends keyof PlaySettings>(k: K, label: string, options: [PlaySettings[K], string][]) => (
    <label className="lp-field">{label}
      <select value={String(settings[k])} onChange={e => set(k, options.find(([v]) => String(v) === e.target.value)![0])}>
        {options.map(([v, l]) => <option key={String(v)} value={String(v)}>{l}</option>)}
      </select>
    </label>
  );
  return (
    <Dialog title="Settings" onClose={() => actions.setMenu('pause')}>
      {choice('guidance', 'Guidance', [['guided', 'Guided (beacon and guide)'], ['free', 'Free roaming (no beacon)']])}
      {choice('quality', 'Graphics', [['auto', 'Automatic (low on phones)'], ['low', 'Low (fastest, no shadows)'], ['high', 'High (shadows)']])}
      <label className="lp-field">Camera speed · {settings.cameraSpeed.toFixed(1)}×
        <input type="range" min={0.4} max={2} step={0.1} value={settings.cameraSpeed} onChange={e => set('cameraSpeed', Number(e.target.value))}/>
      </label>
      {choice('invertCamera', 'Camera direction', [[false, 'Standard'], [true, 'Inverted']])}
      {choice('runMode', 'Run with Shift / B', [['hold', 'Hold to run'], ['toggle', 'Press to toggle']])}
      {choice('touchControls', 'Touch controls', [['auto', 'Automatic'], ['on', 'Always show'], ['off', 'Hide']])}
      {choice('reducedMotion', 'Reduced motion', [['system', 'Follow device'], ['on', 'On'], ['off', 'Off']])}
      {choice('textScale', 'Text size', [[1, 'Standard'], [1.15, 'Large'], [1.3, 'Largest']])}
      <button type="button" className="lp-btn" onClick={() => actions.setSettings({...defaultSettings})}>Reset to defaults</button>
      <button type="button" className="lp-btn lp-primary" onClick={() => actions.setMenu('pause')}>Done</button>
    </Dialog>
  );
}

export function ControlsTable() {
  return (
    <table className="lp-table">
      <thead><tr><th>Action</th><th>Keyboard and mouse</th><th>Touch</th><th>Gamepad</th></tr></thead>
      <tbody>
        <tr><td>Walk</td><td>WASD or arrows</td><td>Left joystick</td><td>Left stick or D-pad</td></tr>
        <tr><td>Run</td><td>Hold Shift</td><td>Run button</td><td>B or right trigger</td></tr>
        <tr><td>Turn camera</td><td>J / L or drag</td><td>⟲ ⟳ or drag the view</td><td>Right stick or LB / RB</td></tr>
        <tr><td>Zoom</td><td>− / = or wheel</td><td>—</td><td>Right stick up / down</td></tr>
        <tr><td>Interact</td><td>E, Enter or Space</td><td>Tap the prompt</td><td>A</td></tr>
        <tr><td>Guide to objective</td><td>G</td><td>Guide me</td><td>X</td></tr>
        <tr><td>Pause</td><td>Esc or P</td><td>❚❚</td><td>Start</td></tr>
      </tbody>
    </table>
  );
}
