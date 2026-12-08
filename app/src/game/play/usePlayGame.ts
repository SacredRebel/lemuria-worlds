// React wiring for the play mode: one frame loop that reads keyboard, touch joystick and gamepad into the
// PlayController, plus the quest, save points, settings, pause and recovery. Renderer-agnostic: the 3D Sanctuary
// (SanctuaryPlay) and the logic harness (scripts/play-harness) both draw from what this hook returns.
import {useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent, type WheelEvent as RWheelEvent} from 'react';
import {canWalk, type Point, type SanctuaryManifest} from '../../worlds/sanctuary/sanctuary';
import {readStewardship, villageTasks, writeStewardship} from '../../worlds/sanctuary/stewardship-progress';
import {addOnce, campaignKey, readCampaign, updateCampaign, villageDistricts} from '../sanctuary-campaign';
import {isWorldInputPaused} from '../../plugs/world-input';
import {PlayController, LOOK_TOTAL_FOR_TUTORIAL} from './controller';
import {edges, idleInput, interactKeys, isGameKey, keysToLook, keysToMove, keysToZoom, normaliseKey, pauseKeys, readPad, type Device, type PadState} from './input';
import {chapterOf, currentObjective, districtLabel, newPlayState, orchardSteps, refreshMilestones, type PlayState, type QuestContext} from './quest';
import {loadPlay, savePoints, writePlay} from './save';
import {completeLesson as completeLessonState, interact, type Panel} from './session';
import {readSettings, writeSettings, type PlaySettings} from './settings';
import {allInteractables, nearestInteractable, taskSpots, type Interactable} from './stations';

export type Menu = 'pause' | 'settings' | 'controls' | 'restart' | null;
export type Toast = {id: number; text: string; tone: 'info' | 'milestone' | 'warn'};
export type View = {position: Point; gait: 'idle' | 'walk' | 'run'; yaw: number; zoom: number; guiding: boolean};

const storage = (): Storage | null => { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } };
const memory = new Map<string, string>();
/** Storage that never throws: the browser's, or an in-memory stand-in if storage is blocked. */
const safeStore = {
  getItem: (k: string) => { try { return storage()?.getItem(k) ?? memory.get(k) ?? null; } catch { return memory.get(k) ?? null; } },
  setItem: (k: string, v: string) => { const s = storage(); if (!s) throw Error('no storage'); s.setItem(k, v); },
};

export function usePlayGame({manifest: m, scope, onTravel}: {manifest: SanctuaryManifest; scope: string; onTravel: (path: string) => void}) {
  const walkable = useCallback((p: Point) => canWalk(m, p), [m]);
  const [loaded] = useState(() => loadPlay(safeStore, scope, m.spawn, walkable));
  const [play, setPlayState] = useState<PlayState>(loaded.state);
  const playRef = useRef(play);
  const setPlay = useCallback((next: PlayState) => { playRef.current = next; setPlayState(next); }, []);
  const ctl = useRef<PlayController | null>(null);
  if (!ctl.current) { ctl.current = new PlayController(m, loaded.state.position, loaded.state.yaw); ctl.current.playSeconds = loaded.state.playSeconds; }
  const [settings, setSettingsState] = useState<PlaySettings>(() => readSettings(safeStore));
  const settingsRef = useRef(settings); settingsRef.current = settings;
  const [orchard, setOrchard] = useState(() => readStewardship(safeStore, scope, villageTasks.length));
  const [districts, setDistricts] = useState<string[]>(() => readCampaign(campaignKey(scope)).journey.districts);
  const ctx: QuestContext = useMemo(() => ({orchard, orchardTotal: villageTasks.length, districts}), [orchard, districts]);
  const ctxRef = useRef(ctx); ctxRef.current = ctx;
  const [view, setView] = useState<View>(() => snapshot(ctl.current!));
  const [panel, setPanel] = useState<Panel | null>(null);
  const [menu, setMenu] = useState<Menu>(null);
  const [toasts, setToasts] = useState<Toast[]>(() => loaded.notice ? [{id: 1, text: loaded.notice, tone: 'warn'}] : []);
  const [device, setDevice] = useState<Device>(() => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches ? 'touch' : 'keyboard');
  const [pose, setPose] = useState<'Sit' | 'Meditation' | null>(null);
  const [saveState, setSaveState] = useState<{ok: boolean; at: number | null}>({ok: true, at: loaded.source === 'new' ? null : Date.now()});
  const [running, setRunning] = useState(false);
  const joystick = useRef({x: 0, z: 0});
  const runToggle = useRef(false);
  const held = useRef(new Set<string>());
  const toastId = useRef(2);
  const blocked = panel !== null || menu !== null;
  const blockedRef = useRef(blocked); blockedRef.current = blocked;

  const toast = useCallback((text: string, tone: Toast['tone'] = 'info') => {
    const id = toastId.current++;
    setToasts(t => [...t.slice(-2), {id, text, tone}]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), tone === 'milestone' ? 5200 : 4200);
  }, []);

  /** Applies a new play state, adds milestones and announces them. */
  const commit = useCallback((next: PlayState) => {
    const r = refreshMilestones(next, ctxRef.current);
    setPlay(r.state);
    for (const title of r.earned) toast('Practice milestone: ' + title, 'milestone');
    return r.state;
  }, [setPlay, toast]);

  const current = (): PlayState => ({...playRef.current, position: {...ctl.current!.position}, yaw: ctl.current!.yaw, playSeconds: ctl.current!.playSeconds});
  const save = useCallback((announce = false) => {
    const ok = writePlay(safeStore, scope, current());
    setSaveState({ok, at: ok ? Date.now() : null});
    if (announce) toast(ok ? 'Progress saved on this device.' : 'This browser blocks storage: progress lasts only until you leave.', ok ? 'info' : 'warn');
    return ok;
  }, [scope, toast]); // eslint-disable-line react-hooks/exhaustive-deps

  // Pausing: any menu or panel freezes the explorer; so does the Playground phone handshake (world-input).
  useEffect(() => { ctl.current!.setPaused(blocked); if (blocked) setView(snapshot(ctl.current!)); }, [blocked]);

  // Quest context changes (orchard step, district) can earn milestones too.
  useEffect(() => { commit(playRef.current); }, [ctx]); // eslint-disable-line react-hooks/exhaustive-deps

  const interactables = useMemo<Interactable[]>(() => {
    const list = allInteractables(m);
    const step = villageTasks[orchard];
    if (step) { const spot = taskSpots[orchardSteps[orchard]]; list.push({id: 'task-' + orchard, kind: 'task', label: step.action, verb: '', x: spot.x, z: spot.z, radius: 1.9}); }
    return list;
  }, [m, orchard]);
  const near = useMemo(() => nearestInteractable(interactables, view.position), [interactables, view.position]);
  const nearRef = useRef(near); nearRef.current = near;

  const doInteract = useCallback(() => {
    const it = nearRef.current;
    if (!it || blockedRef.current || isWorldInputPaused()) return;
    const out = interact(playRef.current, it, ctxRef.current);
    const state = commit(out.state);
    playRef.current = state;
    if (out.action?.type === 'orchard-step') {
      const n = Math.min(villageTasks.length, readStewardship(safeStore, scope, villageTasks.length) + 1);
      try { writeStewardship(safeStore, scope, n); } catch { /* storage blocked: progress lasts this visit */ }
      setOrchard(n);
      toast(villageTasks[n - 1].action + ' · orchard ' + n + '/' + villageTasks.length);
    }
    if (out.action?.type === 'sit') { ctl.current!.place({x: it.x, z: it.z}); setView(snapshot(ctl.current!)); setPose(out.action.pose); }
    if (out.message) toast(out.message);
    if (out.panel) setPanel(out.panel);
    if (out.save) save();
  }, [commit, save, scope, toast]);

  const completeLesson = useCallback((id: string, firstTry: number | null) => {
    commit(completeLessonState(playRef.current, id, firstTry));
    setPanel(null);
    save();
  }, [commit, save]);

  const guideToObjective = useCallback(() => {
    const o = currentObjective(playRef.current, ctxRef.current);
    const t = o?.target(playRef.current, ctxRef.current);
    if (!t) { toast(o ? o.hint : 'The journey is complete. Roam freely.'); return; }
    if (ctl.current!.guideTo(t)) { setView(snapshot(ctl.current!)); toast('Walking to ' + t.label + '…'); } else toast('No clear path to ' + t.label + ' from here. Try “Return to save point”.', 'warn');
  }, [toast]);
  const stopGuide = useCallback(() => { ctl.current!.stopGuide(); setView(snapshot(ctl.current!)); }, []);

  const loadLast = useCallback(() => {
    const r = loadPlay(safeStore, scope, m.spawn, walkable);
    setPlay(r.state);
    ctl.current!.place(r.state.position, r.state.yaw); ctl.current!.playSeconds = r.state.playSeconds;
    setView(snapshot(ctl.current!)); setPose(null); setMenu(null);
    toast(r.source === 'new' ? 'No save on this device yet: starting at the arrival.' : 'Last save loaded.', r.source === 'new' ? 'warn' : 'info');
  }, [m, scope, setPlay, toast, walkable]);

  const unstuck = useCallback(() => {
    const p = savePoints(m.spawn)[playRef.current.savePoint] ?? m.spawn;
    ctl.current!.place(walkable(p) ? p : m.spawn);
    setView(snapshot(ctl.current!)); setPose(null); setMenu(null);
    toast('Back at your save point.');
  }, [m, toast, walkable]);

  const restart = useCallback(() => {
    const fresh = newPlayState(m.spawn);
    setPlay(fresh); ctl.current!.place(m.spawn, 0); ctl.current!.playSeconds = 0; ctl.current!.looked = 0; ctl.current!.ranSeconds = 0;
    setView(snapshot(ctl.current!)); setPose(null); setMenu(null); setPanel(null);
    writePlay(safeStore, scope, fresh);
    toast('New session started. Village orchard progress is kept.');
  }, [m, scope, setPlay, toast]);

  const travel = useCallback((path: string, savePoint?: string) => {
    if (savePoint) setPlay({...playRef.current, savePoint, flags: {...playRef.current.flags, travelled: true}});
    const ok = save();
    if (!ok && typeof confirm === 'function' && !confirm('This browser blocks storage, so this session will not be kept. Leave anyway?')) return;
    onTravel(path);
  }, [onTravel, save, setPlay]);

  const setSettings = useCallback((s: PlaySettings) => { setSettingsState(s); writeSettings(safeStore, s); }, []);
  const togglePause = useCallback(() => {
    if (panel) { setPanel(null); return; }
    setMenu(v => v ? null : 'pause');
  }, [panel]);
  const setTouchRun = useCallback((v: boolean) => { runToggle.current = v; setRunning(v); }, []);

  // The frame loop: input → controller → committed view (about 30 times a second), plus tutorial flags,
  // district visits and an autosave every 30 s of play.
  useEffect(() => {
    let prevNav = 0, frame = 0, last = 0, commitAt = 0, savedAt = ctl.current!.playSeconds, prevPad: PadState | null = null, lastDistrictCheck = 0;
    const loop = (t: number) => {
      frame = requestAnimationFrame(loop);
      const c = ctl.current!;
      const dt = last ? (t - last) / 1000 : 0; last = t;
      let pad: PadState | null = null;
      try { pad = readPad(Array.from(navigator.getGamepads?.() ?? []).find(p => p?.connected && p.mapping === 'standard') ?? null); } catch { pad = null; }
      const e = edges(prevPad, pad); prevPad = pad;
      if (pad?.active) setDevice(d => d === 'gamepad' ? d : 'gamepad');
      if (e.pause) togglePauseRef.current();
      if (e.interact) { if (blockedRef.current) confirmRef.current(); else doInteractRef.current(); }
      if (e.guide && !blockedRef.current) guideRef.current();
      // In menus and panels the D-pad or left stick moves focus between buttons (A activates, Start closes).
      const navZ = pad ? Math.round(pad.move.z * 1.4) : 0;
      if (blockedRef.current && navZ !== prevNav && navZ !== 0) focusStep(navZ);
      prevNav = navZ;
      if (isWorldInputPaused()) { last = 0; return; }
      const keys = keysToMove(held.current), joy = joystick.current, padMove = pad?.move ?? {x: 0, z: 0};
      const x = clamp1(keys.x + joy.x + padMove.x), z = clamp1(keys.z + joy.z + padMove.z);
      const s = settingsRef.current;
      const runHeld = held.current.has('shift') || Boolean(pad?.run);
      const run = s.runMode === 'toggle' ? runToggle.current !== runHeld : runToggle.current || runHeld;
      const input = {...idleInput(), x, z, run, look: clamp1(keysToLook(held.current) + (pad?.look ?? 0)), zoom: clamp1(keysToZoom(held.current) + (pad?.zoom ?? 0))};
      const moved = c.tick(dt, input, s.cameraSpeed, s.invertCamera);
      if (moved && c.gait !== 'idle') setPose(p => p ? null : p);
      if ((moved || input.look || input.zoom) && (t - commitAt >= 33 || c.gait === 'idle')) { commitAt = t; setView(snapshot(c)); }
      const p = playRef.current;
      if (!p.flags.lookedAround && c.looked >= LOOK_TOTAL_FOR_TUTORIAL) commitRef.current({...p, flags: {...p.flags, lookedAround: true}});
      if (!playRef.current.flags.ran && c.ranSeconds >= 1.5) commitRef.current({...playRef.current, flags: {...playRef.current.flags, ran: true}});
      if (t - lastDistrictCheck > 250) {
        lastDistrictCheck = t;
        const d = m.districts?.find(v => Math.hypot(v.x - c.position.x, v.z - c.position.z) < 2);
        if (d && (villageDistricts as readonly string[]).includes(d.id) && !ctxRef.current.districts.includes(d.id)) {
          const id = d.id as typeof villageDistricts[number];
          updateCampaign(campaignKey(scope), cc => ({...cc, journey: {...cc.journey, districts: addOnce(cc.journey.districts, id)}}));
          setDistricts(list => addOnce(list as typeof villageDistricts[number][], id));
          toastRef.current('Discovered ' + districtLabel(d.id));
        }
      }
      if (c.playSeconds - savedAt >= 30) { savedAt = c.playSeconds; saveRef.current(); }
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [m, scope]);

  // Stable references for the loop and listeners.
  const doInteractRef = useRef(doInteract); doInteractRef.current = doInteract;
  const togglePauseRef = useRef(togglePause); togglePauseRef.current = togglePause;
  const guideRef = useRef(guideToObjective); guideRef.current = guideToObjective;
  const commitRef = useRef(commit); commitRef.current = commit;
  const saveRef = useRef(save); saveRef.current = save;
  const toastRef = useRef(toast); toastRef.current = toast;
  /** A gamepad A press while a panel is open activates its focused button. */
  const confirmRef = useRef(() => { const el = document.activeElement; if (el instanceof HTMLElement && el.closest('[data-play-overlay]')) el.click(); });

  // Keyboard: movement keys are held; E / Enter / Space interact; Esc / P pause; G guides.
  useEffect(() => {
    const typing = (t: EventTarget | null) => t instanceof HTMLElement && Boolean(t.closest('input,textarea,select,[contenteditable=true]'));
    const onControl = (t: EventTarget | null) => t instanceof HTMLElement && Boolean(t.closest('button,a,[role=dialog]'));
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return;
      const k = normaliseKey(e.key);
      if (!isGameKey(k)) return;
      setDevice(d => d === 'keyboard' ? d : 'keyboard');
      if (pauseKeys.has(k)) { if (!e.repeat) { e.preventDefault(); togglePauseRef.current(); } return; }
      if (blockedRef.current) return; // menus and panels use ordinary focus and buttons
      if (interactKeys.has(k)) { if (onControl(e.target)) return; e.preventDefault(); if (!e.repeat) doInteractRef.current(); return; }
      if (k === 'g') { if (!e.repeat) guideRef.current(); return; }
      if (k.startsWith('arrow')) e.preventDefault();
      if (k === 'shift' && settingsRef.current.runMode === 'toggle' && !e.repeat) { runToggle.current = !runToggle.current; setRunning(runToggle.current); return; }
      held.current.add(k);
    };
    const up = (e: KeyboardEvent) => { held.current.delete(normaliseKey(e.key)); };
    const clear = () => { held.current.clear(); joystick.current = {x: 0, z: 0}; };
    // Leaving the tab or window pauses the game, so nothing walks off while unattended.
    const hide = () => { clear(); if (document.hidden && !blockedRef.current) { setMenu('pause'); saveRef.current(); } };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', clear);
    document.addEventListener('visibilitychange', hide); window.addEventListener('pagehide', hide);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', clear); document.removeEventListener('visibilitychange', hide); window.removeEventListener('pagehide', hide); };
  }, []);

  /** Pointer drag on the scene orbits the camera; the wheel zooms. Attach to the scene container. */
  const drag = useRef<{id: number; x: number} | null>(null);
  const sceneHandlers = useMemo(() => ({
    onPointerDown: (e: RPointerEvent) => { if (blockedRef.current) return; drag.current = {id: e.pointerId, x: e.clientX}; if (e.pointerType === 'touch') setDevice('touch'); },
    onPointerMove: (e: RPointerEvent) => {
      const d = drag.current; if (!d || d.id !== e.pointerId) return;
      const dx = e.clientX - d.x; d.x = e.clientX;
      const s = settingsRef.current;
      ctl.current!.turn((s.invertCamera ? 1 : -1) * dx * 0.008 * s.cameraSpeed);
      setView(snapshot(ctl.current!));
      const p = playRef.current;
      if (!p.flags.lookedAround && ctl.current!.looked >= LOOK_TOTAL_FOR_TUTORIAL) commit({...p, flags: {...p.flags, lookedAround: true}});
    },
    onPointerUp: (e: RPointerEvent) => { if (drag.current?.id === e.pointerId) drag.current = null; },
    onPointerCancel: () => { drag.current = null; },
    onWheel: (e: RWheelEvent) => { ctl.current!.zoomBy(Math.sign(e.deltaY) * 0.6); setView(snapshot(ctl.current!)); },
  }), [commit]);

  const objective = currentObjective(play, ctx);
  const beacon = settings.guidance === 'guided' && objective ? objective.target(play, ctx) : null;
  return {
    manifest: m, play, ctx, view, near, interactables, objective, chapter: chapterOf(objective), beacon, panel, menu, toasts, device, pose, saveState,
    settings, running, joystick, scope,
    actions: {interact: doInteract, completeLesson, closePanel: () => setPanel(null), setMenu, togglePause, save, loadLast, unstuck, restart, travel, guideToObjective, stopGuide, setSettings, setTouchRun, setDevice, toast,
      hold: (key: string, on: boolean) => { if (on) held.current.add(key); else held.current.delete(key); },
      clearInput: () => { held.current.clear(); joystick.current = {x: 0, z: 0}; ctl.current!.stopGuide(); }},
    sceneHandlers,
  };
}
export type PlayGame = ReturnType<typeof usePlayGame>;

const clamp1 = (v: number) => Math.max(-1, Math.min(1, v));
function focusStep(dir: number) {
  const root = document.querySelector('[data-play-overlay]');
  if (!root) return;
  const items = Array.from(root.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],select,input,summary'));
  if (!items.length) return;
  const i = items.indexOf(document.activeElement as HTMLElement);
  items[(i + dir + items.length) % items.length].focus();
}
function snapshot(c: PlayController): View { return {position: c.position, gait: c.gait, yaw: c.yaw, zoom: c.zoom, guiding: c.guiding}; }
