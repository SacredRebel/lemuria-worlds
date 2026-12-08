// Living Earth (V17): one design activity, played on the grid.
// Works by touch, mouse and keyboard (arrow keys move, Enter or Space acts) and announces every result.
import {useMemo, useRef, useState, type KeyboardEvent} from 'react';
import {Link} from 'react-router-dom';
import {Button} from '../../shared/ui/button';
import {catalog, flowOf} from './activities';
import {evaluate, finish, groundName, hint, newDesign, observe, place, remove, setTitle, undo, type DesignActivity, type DesignState, type Hint, type Move} from './design';
import {card} from './knowledge';
import {xy} from './grid';
import {PRACTICE_NOTICE} from './progress';

type Tool = 'look' | 'clear' | string;
const ground: Record<string, string> = {soil: 'bg-[#e9dcc0] dark:bg-[#4b4130]', rock: 'bg-[#a9a39a] dark:bg-[#5b5852]', creek: 'bg-[#8ec9d2] dark:bg-[#2c6670]', road: 'bg-[#c9c3b6] dark:bg-[#55524c]', flood: 'bg-[#c4dcd6] dark:bg-[#3a5652]', steps: 'bg-[#b8ab95] dark:bg-[#60574a]'};
const groundMark: Record<string, string> = {rock: '▲', creek: '≈', road: '═', flood: '∿', steps: '☰', soil: ''};
const arrow = (from: number, to: number, w: number) => (to < 0 ? '•' : to === from + w ? '↓' : to === from - w ? '↑' : to === from + 1 ? '→' : '←');
export const freshSeed = () => 1 + Math.floor(Math.random() * 2147483646);

export function DesignBoard({activity: a, initial, onChange, onExit}: {activity: DesignActivity; initial: DesignState; onChange: (s: DesignState) => void; onExit: () => void}) {
  const [s, setS] = useState<DesignState>(initial);
  const [tool, setTool] = useState<Tool>(a.objectives[0]?.action === 'observe' ? 'look' : a.palette[0]);
  const [said, setSaid] = useState('');
  const [focus, setFocus] = useState(Math.floor((a.w * a.h) / 2));
  const [suggested, setSuggested] = useState<Hint | null>(null);
  const [confirm, setConfirm] = useState<'restart' | 'new' | null>(null);
  const [banner, setBanner] = useState('');
  const cellRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const ev = useMemo(() => evaluate(a, catalog, s), [a, s]);
  const flow = useMemo(() => (a.id === 'watershed' ? flowOf(s.board) : null), [a.id, s.board]);
  const showFlow = flow && (tool === 'look' || s.complete);

  function apply(m: Move) {
    setSuggested(null);
    if (m.error) { setSaid(m.error); return; }
    const reached = m.state.checkpoints.filter(id => !s.checkpoints.includes(id)).map(id => a.objectives.find(o => o.id === id)?.label).filter(Boolean);
    const found = m.state.landmarkFound && !s.landmarkFound;
    const before = new Set(ev.cards), after = evaluate(a, catalog, m.state).cards.filter(c => !before.has(c));
    const extra = [
      ...reached.map(l => 'Checkpoint saved: ' + l + '.'),
      ...(found ? ['Landmark found: ' + a.landmark.label + '!'] : []),
      ...after.map(c => 'New knowledge card: ' + (card(c)?.title ?? c) + '.'),
    ];
    setBanner(extra.join(' '));
    setSaid([m.said, ...extra].filter(Boolean).join(' '));
    setS(m.state); onChange(m.state);
  }

  function act(i: number) {
    setFocus(i);
    if (tool === 'look') return apply(observe(a, catalog, s, i));
    if (tool === 'clear') return apply(remove(a, catalog, s, i));
    const c = s.board.cells[i];
    if (c.item === tool && !c.fixed) return apply(remove(a, catalog, s, i));
    apply(place(a, catalog, s, i, tool));
  }

  function key(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const {x, y} = xy(s.board, i);
    const to = {ArrowRight: [x + 1, y], ArrowLeft: [x - 1, y], ArrowDown: [x, y + 1], ArrowUp: [x, y - 1]}[e.key];
    if (!to) return;
    e.preventDefault();
    const [nx, ny] = to;
    if (nx < 0 || ny < 0 || nx >= a.w || ny >= a.h) return;
    const j = ny * a.w + nx;
    setFocus(j); cellRefs.current[j]?.focus();
  }

  function restart(seed: number) {
    const next = newDesign(a, seed);
    setConfirm(null); setSuggested(null); setBanner('');
    setSaid(seed === s.seed ? 'Land reset. Same land, fresh start.' : 'A new land. ' + a.brief(seed));
    setTool(a.objectives[0]?.action === 'observe' ? 'look' : a.palette[0]);
    setS(next); onChange(next);
  }

  function askHint() {
    const h = hint(a, catalog, s);
    setSuggested(h);
    if (!h) { setSaid('Every goal is met. Finish when you are happy with your design.'); return; }
    setSaid(h.text);
    if (h.kind === 'place' && h.item) setTool(h.item);
    if (h.kind === 'remove') setTool('clear');
    if (h.kind === 'action' && a.objectives.find(o => !o.check(s.board, {flags: new Set(s.flags), title: s.title, seed: s.seed}).met)?.action === 'observe') setTool('look');
    if (h.cell !== undefined) { setFocus(h.cell); cellRefs.current[h.cell]?.focus(); }
  }

  const describe = (i: number) => {
    const c = s.board.cells[i], {x, y} = xy(s.board, i);
    const item = c.item ? catalog[c.item]?.label + (c.fixed ? ' (stays)' : '') : 'empty';
    const water = showFlow && flow && c.base !== 'creek' ? ', water ' + (flow.next[i] < 0 ? 'pools here' : 'runs ' + {'↓': 'down', '↑': 'up', '→': 'right', '←': 'left'}[arrow(i, flow.next[i], a.w)] + ', ' + flow.passing[i] + ' units') : '';
    return 'Row ' + (y + 1) + ', column ' + (x + 1) + ': ' + item + ' on ' + groundName(c.base) + water;
  };
  const toolLabel = tool === 'look' ? 'Look' : tool === 'clear' ? 'Clear' : catalog[tool]?.label;
  const needsTitle = a.objectives.some(o => o.action === 'title');

  return <section className="space-y-4" aria-labelledby={'le-' + a.id}>
    <header className="rounded-xl border bg-card p-4 space-y-2">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs uppercase tracking-widest text-muted-foreground">{a.theme} · practice</p>
          <h2 id={'le-' + a.id} className="text-xl font-semibold">{a.title}</h2>
        </div>
        <Button variant="ghost" size="sm" onClick={onExit}>All activities</Button>
      </div>
      <p className="text-sm">{a.brief(s.seed)}</p>
      <p className="text-xs text-muted-foreground">Land #{s.seed} · materials {ev.spent} of {a.budget} · {a.landmark.clue}</p>
    </header>

    <div className="grid gap-4 lg:grid-cols-[minmax(0,26rem)_1fr]">
      <div className="space-y-3">
        <div role="radiogroup" aria-label="Tool" className="flex flex-wrap gap-1.5">
          {['look', 'clear', ...a.palette].map(t => {
            const it = catalog[t], label = t === 'look' ? 'Look' : t === 'clear' ? 'Clear' : it.label;
            return <button key={t} role="radio" aria-checked={tool === t} onClick={() => setTool(t)} disabled={s.complete && t !== 'look'}
              className={'min-h-11 rounded-lg border px-2.5 text-sm text-left leading-tight disabled:opacity-40 ' + (tool === t ? 'border-emerald-700 bg-emerald-700 text-white' : 'bg-background')}>
              <span aria-hidden className="mr-1">{t === 'look' ? '🔍' : t === 'clear' ? '✖' : it.glyph}</span>{label}{it && it.cost ? <span className="ml-1 text-xs opacity-80">· {it.cost}</span> : null}
            </button>;
          })}
        </div>
        <p className="text-xs text-muted-foreground">Selected: <strong>{toolLabel}</strong>. Tap a cell to use it; tap a placed element again to clear it.</p>

        <div role="grid" aria-label={a.title + ' land'} aria-rowcount={a.h} aria-colcount={a.w} className="grid gap-1 select-none" style={{gridTemplateColumns: 'repeat(' + a.w + ', minmax(0, 1fr))'}}>
          {Array.from({length: a.h}, (_, y) => <div role="row" key={y} className="contents">
            {Array.from({length: a.w}, (_, x) => {
              const i = y * a.w + x, c = s.board.cells[i], it = c.item ? catalog[c.item] : null;
              const tip = suggested?.cell === i;
              return <div role="gridcell" key={i} className="contents">
                <button ref={el => { cellRefs.current[i] = el; }} tabIndex={focus === i ? 0 : -1} aria-label={describe(i)} onKeyDown={e => key(e, i)} onClick={() => act(i)} onFocus={() => setFocus(i)}
                  className={'relative aspect-square min-h-11 rounded-md border text-xl leading-none ' + ground[c.base] + (tip ? ' ring-4 ring-amber-500' : '') + (c.fixed && c.item ? ' border-dashed' : '')}>
                  {!it && <span aria-hidden className="text-sm opacity-50">{groundMark[c.base]}</span>}
                  {it && <span aria-hidden>{it.glyph}</span>}
                  {showFlow && c.base !== 'creek' && <span aria-hidden className="absolute bottom-0.5 right-1 text-[0.7rem] font-semibold text-sky-800 dark:text-sky-200">{arrow(i, flow!.next[i], a.w)}{flow!.passing[i] || ''}</span>}
                </button>
              </div>;
            })}
          </div>)}
        </div>
        {a.id === 'home' && <p className="text-xs text-muted-foreground">Compass: north is up, the road is north, winter sun comes from the south (bottom), hot afternoon sun from the west (left).</p>}
        {a.id === 'watershed' && <p className="text-xs text-muted-foreground">Uphill is at the top; the creek runs along the bottom. In Look, arrows show where each cell’s water goes and how much passes through.</p>}

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={askHint} disabled={s.complete}>Hint</Button>
          <Button variant="outline" onClick={() => apply(undo(a, catalog, s))} disabled={!s.undo.length || s.complete}>Undo</Button>
          {confirm ? <>
            <Button variant="outline" onClick={() => restart(confirm === 'restart' ? s.seed : freshSeed())}>{confirm === 'restart' ? 'Confirm reset' : 'Confirm new land'}</Button>
            <Button variant="ghost" onClick={() => setConfirm(null)}>Cancel</Button>
          </> : <>
            <Button variant="ghost" onClick={() => setConfirm('restart')}>Reset land</Button>
            <Button variant="ghost" onClick={() => setConfirm('new')}>New land</Button>
          </>}
        </div>
        <p role="status" aria-live="polite" className="min-h-10 rounded-lg bg-muted p-2.5 text-sm">{said || 'Pick a tool, then tap the land.'}</p>
      </div>

      <div className="space-y-3">
        {banner && <p className="rounded-lg border border-emerald-700/40 bg-emerald-50 p-2.5 text-sm dark:bg-emerald-950">{banner}</p>}
        <section className="rounded-xl border p-3" aria-label="Goals">
          <h3 className="font-semibold">Goals</h3>
          <ol className="mt-2 space-y-2">
            {a.objectives.map((o, k) => <li key={o.id} className="flex gap-2 text-sm">
              <span aria-hidden className={'mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs ' + (ev.results[k].met ? 'bg-emerald-700 text-white' : '')}>{ev.results[k].met ? '✓' : k + 1}</span>
              <span><span className="font-medium">{o.label}</span><span className="sr-only">{ev.results[k].met ? ' — done.' : ' — open.'}</span><br/><span className="text-muted-foreground">{ev.results[k].detail}</span></span>
            </li>)}
          </ol>
          {needsTitle && !s.complete && <label className="mt-3 block text-sm">Name
            <input className="mt-1 block w-full rounded border bg-background px-2 py-2" maxLength={60} value={s.title}
              onChange={e => { const next = setTitle(a, catalog, s, e.target.value); setS(next); onChange(next); }} placeholder={a.id === 'food-forest' ? 'e.g. The Hazel Hollow' : 'e.g. Shade for Everyone'}/>
          </label>}
          <p className="mt-3 text-xs text-muted-foreground">Optional — {a.mastery.label}. {ev.mastery ? '✓ Achieved.' : ''}</p>
        </section>
        {a.readouts && <ul className="rounded-xl border p-3 text-sm space-y-1" aria-label="Readouts">{a.readouts(s.board).map(r => <li key={r}>{r}</li>)}</ul>}

        {!s.complete && ev.allMet && <div className="rounded-xl border border-emerald-700 p-3 space-y-2">
          <p className="text-sm">Every goal is met. Keep shaping it, or finish when you are happy.</p>
          <Button onClick={() => apply(finish(a, catalog, s))}>Finish design</Button>
        </div>}
        {s.complete && <div className="rounded-xl border border-emerald-700 p-3 space-y-2" aria-label="Design complete">
          <h3 className="font-semibold">Design complete{s.title ? ': “' + s.title + '”' : ''}</h3>
          <p className="text-sm">{ev.mastery ? 'Mastery achieved too.' : 'Try the optional mastery goal on this land or a new one.'} {s.landmarkFound ? 'You found ' + a.landmark.label + '.' : 'This land still hides ' + a.landmark.label + '.'}</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => restart(s.seed)}>Replay this land</Button>
            <Button variant="outline" onClick={() => restart(freshSeed())}>Try a new land</Button>
          </div>
          <p className="text-sm">Want to do this for real? Read the real mission on Playground and follow its permissions and evidence steps:{' '}
            <Link className="underline" to={'/missions/' + a.missionId + '?version=1'}>{a.missionTitle}</Link>.</p>
        </div>}
        <p className="text-xs text-muted-foreground">{PRACTICE_NOTICE}</p>
      </div>
    </div>
  </section>;
}
