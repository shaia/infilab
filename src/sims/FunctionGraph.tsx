/**
 * FunctionGraph: lesson 3.1's figure. One or two graphs on a grid, in four modes: a function with its domain and
 * image (`graph`), its mirror images in the y-axis and in the origin (`symmetry`), a composition f∘g with the part of
 * dom g that g sends outside dom f (`compose`), and a restriction with its reflection in y = x (`inverse`).
 * Mathematics: src/math/functions.ts. Domains, images, parities, the domain of f∘g, the witness of non-injectivity and
 * the image of a restriction are exact data or closed forms; the curves are drawn from samples, and every verdict
 * read from samples ("at every grid point of the window") is evidence, never a proof. The caption says so.
 *
 * Use:   <Spread figure={FunctionGraph} figureProps={{ mode: 'graph', fn: 'hole', fns: ['hole', 'line', 'piecewise'],
 *                                                       tasks: ['seams'] }}>
 *        <Step fig="fig-3-1a" set={{ mode: 'symmetry', fn: 'xpx2', x0: 1 }}>
 * The canvas is math space (LTR, x grows to the right, y up); Hebrew text stays outside the canvas.
 *
 * ---------------------------------------------------------------------------------------------------------------
 * PROPS (all optional except `id`, which the .astro wrapper takes from the Spread)
 *   id        figure id (task ids are stored as `${id}:${task}`)
 *   mode      'graph' (default) | 'symmetry' | 'compose' | 'inverse'
 *   modes     the modes offered as chips (none or one: no chips)
 *   fn        modes graph and symmetry: a function preset (below). Default 'hole'.
 *   fns       the function presets offered as chips
 *   comp      mode compose: a composition preset. Default 'sqrt-1mx2'.   comps: the chips.
 *   inv       mode inverse: a restriction preset. Default 'sq'.          invs: the chips.
 *   x0        modes graph, symmetry: the probe point, snapped to quarters inside the window. Default 1.
 *   lo, hi    mode inverse: the restriction [lo, hi], quarters inside the preset's range, lo < hi. Default: the range.
 *   a, b      mode compose: the interval the student marks (shown only when dom f∘g is a closed bounded interval).
 *             Default: the window's ends.
 *   showSets  mode graph: the domain strip (bottom) and the image strip (left), with their names in the readout.
 *             Default true.
 *   showOut   mode compose: grey the part of dom g that g sends outside dom f, shade the values outside dom f, and
 *             name dom f∘g in the readout. Default true.
 *   tasks     task ids (below)
 *
 * STEP-SETTABLE KEYS (<Step fig set={{…}}>): mode, fn, comp, inv, x0, lo, hi, a, b, showSets, showOut. Values that do
 * not fit are ignored or snapped. A step never ticks a task.
 *
 * CONTROLS, in this order (range inputs in brackets, for tests): mode chips, preset chips, then
 *   graph     [x₀]                    toggle "הראו תחום ותמונה"
 *   symmetry  [x₀]
 *   compose   [a] [b] (only for presets whose dom f∘g is a closed bounded interval)   toggle "הראו מה נופל מחוץ לתחום של f"
 *   inverse   [lo] [hi]
 * Keyboard on the canvas: ← → move x₀ (graph, symmetry), a (compose) or lo (inverse); ↓ ↑ move b or hi. A click or a
 * drag on the canvas moves x₀. Readouts carry data-readout="fn" | "x0" | "value" | "domain" | "image" | "values" |
 * "verdict" | "sampled" | "domains" | "interval" | "inverse" | "legend".
 *
 * MODES
 *   graph     The pieces of f (--curve), each closed end of a piece a filled dot and each open end a hollow ring (shape,
 *             not only colour); the probe's vertical line x = x₀ (the vertical line test, 3.1.2) and its one point on
 *             the graph (filled, on a paper halo), or a hollow ring on the axis when x₀ is not in the domain. With showSets: the domain as a strip
 *             along the bottom edge and the image as a strip along the left edge (closed end filled, open end hollow,
 *             single values as dots), inside the window only.
 *   symmetry  f, its mirror image in the y-axis x ↦ f(−x) (dashed, --curve-2) and in the origin x ↦ −f(−x) (dotted,
 *             --ink-2). At ±x₀: the points of the graph (filled), and where the point over −x₀ would have to be for
 *             f to be even (hollow square) or odd (hollow diamond). The readout compares f(−x₀) with f(x₀) and −f(x₀)
 *             exactly (quarters) and reports the sampled verdict over the window's quarters.
 *   compose   g (dashed, --curve-2) and f∘g (--curve); dom g along the bottom, and with showOut the part sent outside
 *             dom f greyed, the values y outside dom f shaded across the window, and dom f∘g in the readout.
 *   inverse   A square window with equal scales: f faint, its restriction to [lo, hi] (--curve), the line y = x (dashed)
 *             and the reflected set {(f(x), x)} (--curve-2). When the restriction is not injective, the exact witness
 *             a₁ < a₂ with f(a₁) = f(a₂) = c: the vertical line x = c meets the reflection twice (the points filled,
 *             circled in --point-out; never hollow, since they are points of the graph).
 *
 * PRESETS (src/math/functions.ts)
 *   functions     line x + 1 · hole (x² − 1)/(x − 1) · sqrt-frac √(9 − x²)/(x − 1) · piecewise (x + 3 | x² | 7, seams
 *                 0 and 2) · abs |x| · floor ⌊x⌋ · sgn · heaviside H · bump 1/(1 + x²) · xover x/(1 + x²) · sq x² ·
 *                 cube x³ · xpx2 x + x² · frac x − ⌊x⌋ · saw 2⌊x⌋ − x · recip 1/x · rat (x + 1)/(x − 2)
 *   compositions  sqrt-1mx2 √(1 − x²) · sqrt-x2m1 √(x² − 1) · recip-x2m1 1/(x² − 1) · sqrt-xm2 √(x − 2)
 *   restrictions  sq x² · shift-sq (x − 1)² · lin 2x + 3 · cube x³
 *
 * TASKS (ticked only by the learner's own move, never by a text step, and never in the exact state the last text step
 * produced)
 *   seams           graph, 'piecewise': x₀ moved to 0 and (at some time) to 2; reset forgets.
 *   neither         symmetry, a preset that is neither even nor odd, x₀ or the preset moved so that at x₀ both
 *                   f(−x₀) ≠ f(x₀) and f(−x₀) ≠ −f(x₀) (one point that refutes both).
 *   compose-domain  compose, 'sqrt-1mx2': a or b moved so that [a, b] = [−1, 1].
 *   restrict        inverse, 'sq' or 'shift-sq': lo or hi moved so that the restriction is injective and hi − lo ≥ 1.
 *
 * Nothing moves by itself, so there is no animation for motionAllowed() to gate; the canvas loop honours it.
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import {
  COMPOSE,
  INVERSE,
  PRESETS,
  closedIntervalOf,
  composeAt,
  grid,
  imageOn,
  inComposeDomain,
  inSet,
  injectivityWitness,
  parityAt,
  sampledParity,
  valueAt,
  type ComposeId,
  type FnId,
  type FnPreset,
  type InverseId,
  type RealSet,
} from '~/math/functions';
import { markTask } from '~/progress/store';
import { subscribeSteps } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { withAlpha } from './core/ink';
import { drawAxes, insetBox, makePlot, type Box, type Plot } from './core/plot';
import SimShell, { Slider, Toggle, type TaskDef } from './core/SimShell';

type Mode = 'graph' | 'symmetry' | 'compose' | 'inverse';
const MODES: Mode[] = ['graph', 'symmetry', 'compose', 'inverse'];

const MODE_NAME: Record<Mode, string> = {
  graph: 'גרף, תחום ותמונה',
  symmetry: 'שיקופים',
  compose: 'הרכבה',
  inverse: 'צמצום והפוכה',
};

const TASK_LABEL: Record<string, string> = {
  seams: 'בפונקציה המוגדרת למקוטעין, הזיזו את x₀ לשתי נקודות התפר, 0 ו-2, וקראו בכל אחת את הערך.',
  neither: 'בחרו פונקציה שאינה זוגית ואינה אי-זוגית, ומצאו x₀ אחד שבו גם ⁦f(−x₀) ≠ f(x₀)⁩ וגם ⁦f(−x₀) ≠ −f(x₀)⁩.',
  'compose-domain': 'סמנו בשני המחוונים את התחום של ⁦√(1 − x²)⁩.',
  restrict: 'צמצמו את ⁦x²⁩ או את ⁦(x − 1)²⁩ לקטע שאורכו 1 לפחות, שעליו השיקוף הוא גרף של פונקציה.',
};

interface State {
  mode: Mode;
  fn: FnId;
  comp: ComposeId;
  inv: InverseId;
  x0: number;
  lo: number;
  hi: number;
  a: number;
  b: number;
  showSets: boolean;
  showOut: boolean;
}

export interface FunctionGraphProps {
  id: string;
  mode?: Mode;
  modes?: Mode[];
  fn?: FnId;
  fns?: FnId[];
  comp?: ComposeId;
  comps?: ComposeId[];
  inv?: InverseId;
  invs?: InverseId[];
  x0?: number;
  lo?: number;
  hi?: number;
  a?: number;
  b?: number;
  showSets?: boolean;
  showOut?: boolean;
  tasks?: string[];
}

const q4 = (v: number) => Math.round(v * 4) / 4;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const snapX0 = (fn: FnId, v: number) => clamp(q4(v), PRESETS[fn].view.x[0], PRESETS[fn].view.x[1]);
const snapAB = (c: ComposeId, v: number) => clamp(q4(v), COMPOSE[c].view.x[0], COMPOSE[c].view.x[1]);

/** lo < hi on the preset's quarter grid; the end that moved last wins and the other yields by a quarter. */
function snapRange(inv: InverseId, lo: number, hi: number, moved: 'lo' | 'hi' = 'hi'): [number, number] {
  const [r0, r1] = INVERSE[inv].range;
  let l = clamp(q4(lo), r0, r1);
  let h = clamp(q4(hi), r0, r1);
  if (l >= h) {
    if (moved === 'lo') {
      l = Math.min(l, r1 - 0.25);
      h = l + 0.25;
    } else {
      h = Math.max(h, r0 + 0.25);
      l = h - 0.25;
    }
  }
  return [l, h];
}

function fresh(p: FunctionGraphProps): State {
  const fn = p.fn && p.fn in PRESETS ? p.fn : 'hole';
  const comp = p.comp && p.comp in COMPOSE ? p.comp : 'sqrt-1mx2';
  const inv = p.inv && p.inv in INVERSE ? p.inv : 'sq';
  const [lo, hi] = snapRange(inv, p.lo ?? INVERSE[inv].range[0], p.hi ?? INVERSE[inv].range[1]);
  return {
    mode: p.mode && MODES.includes(p.mode) ? p.mode : 'graph',
    fn,
    comp,
    inv,
    x0: snapX0(fn, p.x0 ?? 1),
    lo,
    hi,
    a: snapAB(comp, p.a ?? COMPOSE[comp].view.x[0]),
    b: snapAB(comp, p.b ?? COMPOSE[comp].view.x[1]),
    showSets: p.showSets ?? true,
    showOut: p.showOut ?? true,
  };
}

const sameState = (s: State | null, t: State) => !!s && (Object.keys(t) as (keyof State)[]).every((k) => s[k] === t[k]);

/** A number for the readout: a typographic minus, at most 4 decimals, trailing zeros dropped. */
function num(v: number, d = 4): string {
  if (!Number.isFinite(v)) return v > 0 ? '∞' : '−∞';
  const t = Number(v.toFixed(d)).toString();
  return t === '-0' ? '0' : t.replace(/^-/, '−');
}

/** apply a text step's state: unknown keys and values that do not fit are ignored */
function applyStep(prev: State, st: Record<string, unknown>): State {
  const next = { ...prev };
  if (typeof st.mode === 'string' && MODES.includes(st.mode as Mode)) next.mode = st.mode as Mode;
  if (typeof st.fn === 'string' && st.fn in PRESETS) next.fn = st.fn as FnId;
  if (typeof st.comp === 'string' && st.comp in COMPOSE) {
    next.comp = st.comp as ComposeId;
    next.a = COMPOSE[next.comp].view.x[0];
    next.b = COMPOSE[next.comp].view.x[1];
  }
  if (typeof st.inv === 'string' && st.inv in INVERSE) {
    next.inv = st.inv as InverseId;
    [next.lo, next.hi] = INVERSE[next.inv].range;
  }
  if (typeof st.x0 === 'number') next.x0 = st.x0;
  next.x0 = snapX0(next.fn, next.x0);
  if (typeof st.lo === 'number') next.lo = st.lo;
  if (typeof st.hi === 'number') next.hi = st.hi;
  [next.lo, next.hi] = snapRange(next.inv, next.lo, next.hi);
  if (typeof st.a === 'number') next.a = st.a;
  if (typeof st.b === 'number') next.b = st.b;
  next.a = snapAB(next.comp, next.a);
  next.b = snapAB(next.comp, next.b);
  if (typeof st.showSets === 'boolean') next.showSets = st.showSets;
  if (typeof st.showOut === 'boolean') next.showOut = st.showOut;
  return next;
}

export default function FunctionGraph(props: FunctionGraphProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const stepState = useRef<State | null>(null);
  const seams = useRef(new Set<number>());
  const plotRef = useRef<Plot | null>(null);
  const dragging = useRef(false);
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const has = (t: string) => props.tasks?.includes(t) ?? false;

  /** the learner's own change: the only place a task can tick */
  const userSet = (patch: Partial<State>, moved: 'lo' | 'hi' = 'hi') => {
    const next = { ...s, ...patch };
    next.x0 = snapX0(next.fn, next.x0);
    [next.lo, next.hi] = snapRange(next.inv, next.lo, next.hi, moved);
    next.a = snapAB(next.comp, next.a);
    next.b = snapAB(next.comp, next.b);
    setS(next);
    if (sameState(stepState.current, next)) return;
    const tick = (t: string) => markTask(`${props.id}:${t}`);
    if (has('seams') && next.mode === 'graph' && next.fn === 'piecewise' && patch.x0 !== undefined && (next.x0 === 0 || next.x0 === 2)) {
      seams.current.add(next.x0);
      if (seams.current.has(0) && seams.current.has(2)) tick('seams');
    }
    if (has('neither') && next.mode === 'symmetry' && (patch.x0 !== undefined || patch.fn !== undefined) && PRESETS[next.fn].parity === 'neither') {
      const r = parityAt(PRESETS[next.fn], next.x0);
      if (r.defined && r.mirrored && !r.evenHere && !r.oddHere) tick('neither');
    }
    if (has('compose-domain') && next.mode === 'compose' && next.comp === 'sqrt-1mx2' && (patch.a !== undefined || patch.b !== undefined)) {
      if (next.a === -1 && next.b === 1) tick('compose-domain');
    }
    if (has('restrict') && next.mode === 'inverse' && (next.inv === 'sq' || next.inv === 'shift-sq') && (patch.lo !== undefined || patch.hi !== undefined)) {
      if (!injectivityWitness(next.inv, next.lo, next.hi) && next.hi - next.lo >= 1) tick('restrict');
    }
  };

  useEffect(
    () =>
      subscribeSteps(props.id, (st) => {
        setS((prev) => {
          const next = applyStep(prev, st);
          stepState.current = next;
          return next;
        });
      }),
    [props.id],
  );

  useEffect(() => {
    const id = setTimeout(() => setLive(describe(s)), 300);
    return () => clearTimeout(id);
  }, [s]);

  const draw = ({ ctx, view, palette: p }: FrameInfo) => {
    const narrow = view.w < 420;
    const outer: Box = { x: 0, y: 0, w: view.w, h: view.h };
    const m = { l: narrow ? 36 : 44, r: narrow ? 10 : 16, t: 12, b: 30 };
    if (s.mode === 'inverse') {
      const side = Math.min(view.w - m.l - m.r, view.h - m.t - m.b);
      const box: Box = { x: m.l + (view.w - m.l - m.r - side) / 2, y: m.t, w: side, h: side };
      plotRef.current = null;
      drawInverse(ctx, box, p, s);
      return;
    }
    const box = insetBox(outer, m);
    if (s.mode === 'compose') {
      plotRef.current = drawCompose(ctx, box, p, s);
      return;
    }
    plotRef.current = s.mode === 'symmetry' ? drawSymmetry(ctx, box, p, s) : drawGraph(ctx, box, p, s);
  };

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.25, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  const x0FromPointer = (e: PointerEvent) => {
    const plot = plotRef.current;
    if (!plot || (s.mode !== 'graph' && s.mode !== 'symmetry')) return null;
    const x = plot.x.min + ((e.offsetX - plot.box.x) / plot.box.w) * (plot.x.max - plot.x.min);
    return snapX0(s.fn, x);
  };
  const onPointerDown = (e: PointerEvent) => {
    const x = x0FromPointer(e);
    if (x === null) return;
    dragging.current = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    if (x !== s.x0) userSet({ x0: x });
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!dragging.current) return;
    const x = x0FromPointer(e);
    if (x !== null && x !== s.x0) userSet({ x0: x });
  };
  const onPointerUp = () => {
    dragging.current = false;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowRight' ? 0.25 : e.key === 'ArrowLeft' ? -0.25 : 0;
    const u = e.key === 'ArrowUp' ? 0.25 : e.key === 'ArrowDown' ? -0.25 : 0;
    if (!d && !u) return;
    e.preventDefault();
    if (s.mode === 'compose') {
      if (d) userSet({ a: s.a + d });
      else userSet({ b: s.b + u });
    } else if (s.mode === 'inverse') {
      if (d) userSet({ lo: s.lo + d }, 'lo');
      else userSet({ hi: s.hi + u }, 'hi');
    } else if (d) userSet({ x0: s.x0 + d });
  };

  const pickMode = (mode: Mode) => mode !== s.mode && setS({ ...s, mode });
  const modes = (props.modes ?? []).filter((m) => MODES.includes(m));
  const fns = (props.fns ?? []).filter((id) => id in PRESETS);
  const comps = (props.comps ?? []).filter((id) => id in COMPOSE);
  const invs = (props.invs ?? []).filter((id) => id in INVERSE);
  const P = PRESETS[s.fn];
  const C = COMPOSE[s.comp];
  const V = INVERSE[s.inv];
  const markable = closedIntervalOf(C.domFG) !== null;

  const x0Slider = (
    <Slider label="x₀" value={s.x0} min={P.view.x[0]} max={P.view.x[1]} step={0.25} format={num} onChange={(v) => userSet({ x0: v })} />
  );

  const controls = (
    <>
      {modes.length > 1 && (
        <div class="group" role="group" aria-label="התצוגה">
          {modes.map((m) => (
            <Toggle key={m} label={MODE_NAME[m]} on={s.mode === m} onChange={() => pickMode(m)} />
          ))}
        </div>
      )}
      {(s.mode === 'graph' || s.mode === 'symmetry') && fns.length > 1 && (
        <div class="group" role="group" aria-label="הפונקציה">
          {fns.map((id) => (
            <Toggle key={id} label={PRESETS[id].name} on={s.fn === id} onChange={() => userSet({ fn: id })} />
          ))}
        </div>
      )}
      {s.mode === 'compose' && comps.length > 1 && (
        <div class="group" role="group" aria-label="ההרכבה">
          {comps.map((id) => (
            <Toggle key={id} label={COMPOSE[id].name} on={s.comp === id} onChange={() => userSet({ comp: id, a: COMPOSE[id].view.x[0], b: COMPOSE[id].view.x[1] })} />
          ))}
        </div>
      )}
      {s.mode === 'inverse' && invs.length > 1 && (
        <div class="group" role="group" aria-label="הפונקציה">
          {invs.map((id) => (
            <Toggle key={id} label={INVERSE[id].name} on={s.inv === id} onChange={() => userSet({ inv: id, lo: INVERSE[id].range[0], hi: INVERSE[id].range[1] })} />
          ))}
        </div>
      )}
      {(s.mode === 'graph' || s.mode === 'symmetry') && x0Slider}
      {s.mode === 'graph' && (
        <div class="group">
          <Toggle label="הראו תחום ותמונה" on={s.showSets} onChange={(on) => userSet({ showSets: on })} />
        </div>
      )}
      {s.mode === 'compose' && markable && (
        <>
          <Slider label="a: קצה שמאלי" value={s.a} min={C.view.x[0]} max={C.view.x[1]} step={0.25} format={num} onChange={(v) => userSet({ a: v })} />
          <Slider label="b: קצה ימני" value={s.b} min={C.view.x[0]} max={C.view.x[1]} step={0.25} format={num} onChange={(v) => userSet({ b: v })} />
        </>
      )}
      {s.mode === 'compose' && (
        <div class="group">
          <Toggle label="הראו מה נופל מחוץ לתחום של f" on={s.showOut} onChange={(on) => userSet({ showOut: on })} />
        </div>
      )}
      {s.mode === 'inverse' && (
        <>
          <Slider label="lo: תחילת הקטע" value={s.lo} min={V.range[0]} max={V.range[1]} step={0.25} format={num} onChange={(v) => userSet({ lo: v }, 'lo')} />
          <Slider label="hi: סוף הקטע" value={s.hi} min={V.range[0]} max={V.range[1]} step={0.25} format={num} onChange={(v) => userSet({ hi: v }, 'hi')} />
        </>
      )}
    </>
  );

  return (
    <SimShell
      fig={props.id}
      label={ariaLabel(s)}
      canvasRef={canvasRef}
      aspect={1.25}
      live={live}
      tasks={tasks}
      cursor={s.mode === 'graph' || s.mode === 'symmetry' ? 'ew-resize' : 'default'}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onReset={() => {
        setS(fresh(props));
        stepState.current = null;
        seams.current = new Set();
        setLive('האיור אופס.');
      }}
      readout={<Readout s={s} />}
      controls={controls}
    />
  );
}

/* ------------------------------------------------------------------ text */

const ltr = (t: string) => <bdi dir="ltr">{t}</bdi>;

/** the quarters of the window where both x and −x are in the domain: the sampled parity verdict */
const windowQuarters = (P: FnPreset) => grid(P.view.x[0], P.view.x[1], Math.round((P.view.x[1] - P.view.x[0]) * 4));

function valueText(P: FnPreset, x0: number): string {
  const y = valueAt(P, x0);
  return Number.isFinite(y)
    ? `x₀ = ${num(x0)} בתחום, ו-f(x₀) = ${num(y)}: הקו האנכי x = x₀ פוגש את הגרף בנקודה אחת בדיוק.`
    : `x₀ = ${num(x0)} אינו בתחום: הקו האנכי x = x₀ אינו פוגש את הגרף.`;
}

function symmetryText(P: FnPreset, x0: number): string {
  const r = parityAt(P, x0);
  if (!r.defined) return `x₀ = ${num(x0)} אינו בתחום.`;
  if (!r.mirrored) return `x₀ = ${num(x0)} בתחום ו-(−x₀) לא: התחום אינו סימטרי, ולכן f אינה זוגית ואינה אי-זוגית.`;
  const e = r.evenHere ? 'f(−x₀) = f(x₀)' : 'f(−x₀) ≠ f(x₀)';
  const o = r.oddHere ? 'f(−x₀) = −f(x₀)' : 'f(−x₀) ≠ −f(x₀)';
  return `f(x₀) = ${num(r.fx)}, f(−x₀) = ${num(r.fmx)}. בנקודה הזו ${e} ו-${o}.`;
}

function inverseText(s: State): string {
  const V = INVERSE[s.inv];
  const w = injectivityWitness(s.inv, s.lo, s.hi);
  if (w) {
    const c = V.f(w[0]);
    return `על [${num(s.lo)}, ${num(s.hi)}] הצמצום אינו חד-חד-ערכי: f(${num(w[0])}) = f(${num(w[1])}) = ${num(c)}, והקו האנכי x = ${num(c)} פוגש את השיקוף פעמיים.`;
  }
  const [m, M] = imageOn(s.inv, s.lo, s.hi);
  return `על [${num(s.lo)}, ${num(s.hi)}] הצמצום חד-חד-ערכי, והשיקוף הוא הגרף של ההפוכה ${V.inverseText(s.lo, s.hi)} על [${num(m)}, ${num(M)}].`;
}

function composeText(s: State): string {
  const C = COMPOSE[s.comp];
  const head = `f(y) = ${C.f}, g(x) = ${C.g}, ו-(f∘g)(x) = ${C.fg}.`;
  return s.showOut ? `${head} התחום של f∘g: ${C.domFG.text}.` : head;
}

function describe(s: State): string {
  if (s.mode === 'symmetry') return symmetryText(PRESETS[s.fn], s.x0);
  if (s.mode === 'compose') return composeText(s);
  if (s.mode === 'inverse') return inverseText(s);
  return valueText(PRESETS[s.fn], s.x0);
}

function ariaLabel(s: State): string {
  const P = PRESETS[s.fn];
  if (s.mode === 'symmetry')
    return `איור חי: הגרף של ${P.formula}, השיקוף שלו בציר y בקו מקווקו והשיקוף שלו בראשית בקו מנוקד. ${symmetryText(P, s.x0)} חץ ימינה ושמאלה מזיז את x₀. האיור בודק רק נקודות ברשת, ולכן הוא עדות ולא הוכחה.`;
  if (s.mode === 'compose')
    return `איור חי: הגרף של g בקו מקווקו והגרף של f∘g בקו מלא. ${composeText(s)} חץ ימינה ושמאלה מזיז את a, חץ למעלה ולמטה את b.`;
  if (s.mode === 'inverse')
    return `איור חי: הגרף של ${INVERSE[s.inv].formula} על קטע, הקו y = x והשיקוף של הגרף בו. ${inverseText(s)} חץ ימינה ושמאלה מזיז את תחילת הקטע, חץ למעלה ולמטה את סופו.`;
  const sets = s.showSets ? ` התחום ${P.domain.text}, התמונה ${P.image.text}.` : '';
  return `איור חי: הגרף של ${P.formula}. קצה סגור של חלק מסומן בנקודה מלאה וקצה פתוח בעיגול ריק.${sets} ${valueText(P, s.x0)} חץ ימינה ושמאלה מזיז את x₀.`;
}

function Readout(p: { s: State }) {
  const { s } = p;
  if (s.mode === 'compose') {
    const C = COMPOSE[s.comp];
    const box = closedIntervalOf(C.domFG);
    const ok = box !== null && s.a === box[0] && s.b === box[1];
    return (
      <>
        <span data-readout="fn">
          {ltr(`f(y) = ${C.f},  g(x) = ${C.g},  (f∘g)(x) = ${C.fg}`)}
        </span>
        <span data-readout="domains">
          התחום של f: {ltr(C.domF.text)}; התחום של g: {ltr(C.domG.text)}.
          {s.showOut && (
            <>
              {' '}
              התחום של f∘g: <b class="q">{ltr(C.domFG.text)}</b>, ה-x שבתחום של g ו-g(x) שלהם בתחום של f.
            </>
          )}
        </span>
        {box && (
          <span data-readout="interval">
            הקטע שסימנתם: <b class="q">{ltr(`[${num(s.a)}, ${num(s.b)}]`)}</b>.{' '}
            {ok ? 'זה בדיוק התחום של f∘g.' : s.a > s.b ? 'הקצה השמאלי גדול מהימני.' : 'זה אינו התחום של f∘g.'}
          </span>
        )}
        <span data-readout="legend">קו מקווקו: g. קו מלא: f∘g. פס תחתון: התחום של g{s.showOut ? ', והחלק האפור נשלח מחוץ לתחום של f' : ''}.</span>
      </>
    );
  }
  if (s.mode === 'inverse') {
    const V = INVERSE[s.inv];
    const w = injectivityWitness(s.inv, s.lo, s.hi);
    const [m, M] = imageOn(s.inv, s.lo, s.hi);
    return (
      <>
        <span data-readout="interval">
          הצמצום של {ltr(V.formula)} לקטע <b class="q">{ltr(`[${num(s.lo)}, ${num(s.hi)}]`)}</b>
        </span>
        <span data-readout="verdict">
          {w ? (
            <>
              אינו חד-חד-ערכי: <b class="q">{ltr(`f(${num(w[0])}) = f(${num(w[1])}) = ${num(V.f(w[0]))}`)}</b>. השיקוף אינו גרף של פונקציה: הקו האנכי{' '}
              {ltr(`x = ${num(V.f(w[0]))}`)} פוגש אותו בשתי נקודות.
            </>
          ) : (
            <>חד-חד-ערכי: השיקוף הוא גרף של פונקציה, ההפוכה של הצמצום.</>
          )}
        </span>
        {!w && (
          <span data-readout="inverse">
            ההפוכה: <b class="q">{ltr(`y ↦ ${V.inverseText(s.lo, s.hi)}`)}</b> על התמונה {ltr(`[${num(m)}, ${num(M)}]`)}.
          </span>
        )}
      </>
    );
  }
  const P = PRESETS[s.fn];
  if (s.mode === 'symmetry') {
    const r = parityAt(P, s.x0);
    const sp = sampledParity(P, windowQuarters(P));
    return (
      <>
        <span data-readout="fn">{ltr(`f(x) = ${P.formula}`)}</span>
        <span>
          <b class="q" data-readout="x0">{ltr(`x₀ = ${num(s.x0)}`)}</b>
        </span>
        <span data-readout="values">
          {r.defined && r.mirrored ? ltr(`f(x₀) = ${num(r.fx)},  f(−x₀) = ${num(r.fmx)},  −f(x₀) = ${num(-r.fx)}`) : null}
        </span>
        <span data-readout="verdict">{symmetryText(P, s.x0)}</span>
        <span data-readout="sampled">
          {sp.checked === 0
            ? 'אין בחלון נקודה x שגם היא וגם ⁦−x⁩ בתחום.'
            : sp.even && sp.odd
              ? 'בכל נקודות הרשת בחלון שני השוויונות מתקיימים.'
              : sp.even
                ? 'בכל נקודות הרשת בחלון ⁦f(−x) = f(x)⁩: עדות לזוגיות, לא הוכחה.'
                : sp.odd
                  ? 'בכל נקודות הרשת בחלון ⁦f(−x) = −f(x)⁩: עדות לאי-זוגיות, לא הוכחה.'
                  : 'ברשת יש נקודה שבה ⁦f(−x) ≠ f(x)⁩ ונקודה שבה ⁦f(−x) ≠ −f(x)⁩. נקודה אחת כזו מספיקה כדי להפריך.'}
        </span>
        <span data-readout="legend">מקווקו: השיקוף בציר y. מנוקד: השיקוף בראשית. ריבוע: איפה הנקודה מעל ⁦−x₀⁩ הייתה צריכה להיות לזוגית; מעוין: לאי-זוגית.</span>
      </>
    );
  }
  return (
    <>
      <span data-readout="fn">{ltr(`f(x) = ${P.formula}`)}</span>
      <span>
        <b class="q" data-readout="x0">{ltr(`x₀ = ${num(s.x0)}`)}</b>
      </span>
      <span data-readout="value">{valueText(P, s.x0)}</span>
      {s.showSets && (
        <>
          <span data-readout="domain">
            התחום (הפס התחתון): <b class="q">{ltr(P.domain.text)}</b>
          </span>
          <span data-readout="image">
            התמונה (הפס השמאלי): <b class="q">{ltr(P.image.text)}</b>
          </span>
        </>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ drawing */

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
  ctx.restore();
}

/** a hollow ring: paper inside, so it reads as "this point is missing" (shape, not only colour) */
function ring(ctx: CanvasRenderingContext2D, p: Palette, x: number, y: number, r: number, color: string) {
  ctx.save();
  ctx.fillStyle = p.paper;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** an open circle around a point that stays visible inside it */
function halo(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

function marker(ctx: CanvasRenderingContext2D, p: Palette, x: number, y: number, shape: 'square' | 'diamond', color: string) {
  const h = 5;
  ctx.save();
  ctx.translate(x, y);
  if (shape === 'diamond') ctx.rotate(Math.PI / 4);
  ctx.fillStyle = p.paper;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.fillRect(-h, -h, 2 * h, 2 * h);
  ctx.strokeRect(-h, -h, 2 * h, 2 * h);
  ctx.restore();
}

function inBox(b: Box, x: number, y: number) {
  return x >= b.x - 0.5 && x <= b.x + b.w + 0.5 && y >= b.y - 0.5 && y <= b.y + b.h + 0.5;
}

/** The lines x = 0 and y = 0 when they are in the window. */
function originAxes(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette) {
  const { box } = plot;
  ctx.save();
  ctx.strokeStyle = p.ink2;
  ctx.lineWidth = 1.2;
  if (plot.y.min < 0 && plot.y.max > 0) {
    ctx.beginPath();
    ctx.moveTo(box.x, plot.py(0));
    ctx.lineTo(box.x + box.w, plot.py(0));
    ctx.stroke();
  }
  if (plot.x.min < 0 && plot.x.max > 0) {
    ctx.beginPath();
    ctx.moveTo(plot.px(0), box.y);
    ctx.lineTo(plot.px(0), box.y + box.h);
    ctx.stroke();
  }
  ctx.restore();
}

/** A polyline of (x(t), y(t)) samples, clipped to the box, broken where a value is not finite. */
function path(ctx: CanvasRenderingContext2D, plot: Plot, pts: [number, number][], color: string, width: number, dash: number[] = []) {
  const { box } = plot;
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.setLineDash(dash);
  ctx.beginPath();
  let started = false;
  const far = 4 * (box.w + box.h);
  for (const [x, y] of pts) {
    const sx = plot.px(x);
    const sy = plot.py(y);
    if (!Number.isFinite(sx) || !Number.isFinite(sy) || Math.abs(sy - box.y) > far) {
      started = false;
      continue;
    }
    if (started) ctx.lineTo(sx, sy);
    else ctx.moveTo(sx, sy);
    started = true;
  }
  ctx.stroke();
  ctx.restore();
}

/**
 * Samples of a piece's rule g on the part of [lo, hi] inside [a, b], ends included: g equals the function on the open
 * piece and is evaluated at an open end only to draw the curve up to its hollow ring (a pole gives ±∞ and is skipped).
 */
function samples(g: (x: number) => number, lo: number, hi: number, a: number, b: number, n = 360): [number, number][] {
  const l = Math.max(lo, a);
  const h = Math.min(hi, b);
  if (!(h > l)) return [];
  return grid(l, h, n).map((x) => [x, g(x)]);
}

/** The graph of a preset: each piece, then hollow open ends, then filled closed ends. */
function drawPieces(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, P: FnPreset, opts: { color: string; width: number; dash?: number[]; ends: boolean; transform?: (x: number, y: number) => [number, number] }) {
  const [a, b] = [plot.x.min, plot.x.max];
  const T = opts.transform ?? ((x: number, y: number): [number, number] => [x, y]);
  // a mirrored graph needs the pieces over the mirrored window
  const pieces = P.pieces(Math.min(a, -b), Math.max(b, -a));
  for (const q of pieces) {
    if (q.lo === q.hi) continue;
    const pts = samples(q.g, q.lo, q.hi, Math.min(a, -b), Math.max(b, -a)).map(([x, y]) => T(x, y));
    path(ctx, plot, pts, opts.color, opts.width, opts.dash);
  }
  if (!opts.ends) return;
  const closed: [number, number][] = [];
  const open: [number, number][] = [];
  for (const q of pieces) {
    for (const [x, c] of [
      [q.lo, q.loClosed],
      [q.hi, q.hiClosed],
    ] as [number, boolean][]) {
      if (!Number.isFinite(x)) continue;
      const y = q.g(x);
      if (!Number.isFinite(y)) continue;
      (c ? closed : open).push(T(x, y));
    }
  }
  const isClosed = (x: number, y: number) => closed.some(([u, v]) => u === x && v === y);
  for (const [x, y] of open) {
    if (isClosed(x, y)) continue;
    const sx = plot.px(x);
    const sy = plot.py(y);
    if (inBox(plot.box, sx, sy)) ring(ctx, p, sx, sy, 4.2, opts.color);
  }
  for (const [x, y] of closed) {
    const sx = plot.px(x);
    const sy = plot.py(y);
    if (inBox(plot.box, sx, sy)) dot(ctx, sx, sy, 4, opts.color);
  }
}

/** A set of ℝ as a strip along one edge of the box (bottom: horizontal; left: vertical), inside the window. */
function drawSetStrip(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, S: RealSet, edge: 'bottom' | 'left', color: string) {
  const { box } = plot;
  const horizontal = edge === 'bottom';
  const [w0, w1] = horizontal ? [plot.x.min, plot.x.max] : [plot.y.min, plot.y.max];
  const at = (v: number): [number, number] => (horizontal ? [plot.px(v), box.y + box.h - 7] : [box.x + 7, plot.py(v)]);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.lineCap = 'butt';
  for (const J of S.intervals) {
    const l = Math.max(J.lo, w0);
    const h = Math.min(J.hi, w1);
    if (h < l) continue;
    const [x1, y1] = at(l);
    const [x2, y2] = at(h);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  ctx.restore();
  for (const J of S.intervals) {
    for (const [v, c] of [
      [J.lo, J.loClosed],
      [J.hi, J.hiClosed],
    ] as [number, boolean][]) {
      if (!Number.isFinite(v) || v < w0 || v > w1) continue;
      // an open end shared with a closed end of a neighbour is not a gap
      const [x, y] = at(v);
      if (c) dot(ctx, x, y, 3.6, color);
      else if (!inSet(S, v)) ring(ctx, p, x, y, 3.8, p.pointOut);
    }
  }
  for (const v of S.points ?? []) {
    if (v < w0 || v > w1) continue;
    const [x, y] = at(v);
    dot(ctx, x, y, 3.6, color);
  }
  if (S.integers) {
    for (let k = Math.ceil(w0); k <= Math.floor(w1); k++) {
      const [x, y] = at(k);
      dot(ctx, x, y, 3.6, color);
    }
  }
}

function basePlot(ctx: CanvasRenderingContext2D, box: Box, p: Palette, xr: [number, number], yr: [number, number]): Plot {
  const plot = makePlot(box, { min: xr[0], max: xr[1] }, { min: yr[0], max: yr[1] });
  drawAxes(ctx, plot, p);
  originAxes(ctx, plot, p);
  return plot;
}

function vline(ctx: CanvasRenderingContext2D, plot: Plot, x: number, color: string, dash: number[], width = 1.3) {
  const sx = plot.px(x);
  if (sx < plot.box.x - 0.5 || sx > plot.box.x + plot.box.w + 0.5) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(sx, plot.box.y);
  ctx.lineTo(sx, plot.box.y + plot.box.h);
  ctx.stroke();
  ctx.restore();
}

function hline(ctx: CanvasRenderingContext2D, plot: Plot, y: number, color: string, dash: number[], width = 1.3) {
  const sy = plot.py(y);
  if (sy < plot.box.y - 0.5 || sy > plot.box.y + plot.box.h + 0.5) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(plot.box.x, sy);
  ctx.lineTo(plot.box.x + plot.box.w, sy);
  ctx.stroke();
  ctx.restore();
}

/** the probe's point on the graph, or a hollow ring on the x-axis line when x₀ is not in the domain */
function probe(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, P: FnPreset, x0: number, color: string) {
  const y = valueAt(P, x0);
  const sx = plot.px(x0);
  if (Number.isFinite(y)) {
    const sy = plot.py(y);
    // a filled dot on a paper halo: a point of the graph, never mistaken for a hollow ring (a missing point)
    if (inBox(plot.box, sx, sy)) {
      dot(ctx, sx, sy, 7.5, p.paper);
      dot(ctx, sx, sy, 5.5, color);
    }
  } else {
    const y0 = clamp(0, plot.y.min, plot.y.max);
    ring(ctx, p, sx, plot.py(y0), 5.5, p.pointOut);
  }
}

function drawGraph(ctx: CanvasRenderingContext2D, box: Box, p: Palette, s: State): Plot {
  const P = PRESETS[s.fn];
  const plot = basePlot(ctx, box, p, P.view.x, P.view.y);
  if (s.showSets) {
    drawSetStrip(ctx, plot, p, P.domain, 'bottom', withAlpha(p.ink, 0.55));
    drawSetStrip(ctx, plot, p, P.image, 'left', p.curve2);
  }
  vline(ctx, plot, s.x0, p.ink3, [5, 4]);
  drawPieces(ctx, plot, p, P, { color: p.curve, width: 2.4, ends: true });
  probe(ctx, plot, p, P, s.x0, p.curve2);
  return plot;
}

function drawSymmetry(ctx: CanvasRenderingContext2D, box: Box, p: Palette, s: State): Plot {
  const P = PRESETS[s.fn];
  const plot = basePlot(ctx, box, p, P.view.x, P.view.y);
  drawPieces(ctx, plot, p, P, { color: p.curve2, width: 1.8, dash: [7, 5], ends: false, transform: (x, y) => [-x, y] });
  drawPieces(ctx, plot, p, P, { color: p.ink2, width: 1.8, dash: [2, 4], ends: false, transform: (x, y) => [-x, -y] });
  drawPieces(ctx, plot, p, P, { color: p.curve, width: 2.4, ends: true });
  vline(ctx, plot, s.x0, p.ink3, [5, 4]);
  vline(ctx, plot, -s.x0, p.ink3, [5, 4]);
  const r = parityAt(P, s.x0);
  if (r.defined) {
    const tx = plot.px(-s.x0);
    for (const [y, shape, color] of [
      [r.fx, 'square', p.curve2],
      [-r.fx, 'diamond', p.ink2],
    ] as [number, 'square' | 'diamond', string][]) {
      const ty = plot.py(y);
      if (inBox(plot.box, tx, ty)) marker(ctx, p, tx, ty, shape, color);
    }
  }
  probe(ctx, plot, p, P, s.x0, p.curve);
  if (r.mirrored) probe(ctx, plot, p, P, -s.x0, p.curve);
  return plot;
}

function drawCompose(ctx: CanvasRenderingContext2D, box: Box, p: Palette, s: State): Plot {
  const C = COMPOSE[s.comp];
  const plot = makePlot(box, { min: C.view.x[0], max: C.view.x[1] }, { min: C.view.y[0], max: C.view.y[1] });
  // the values y outside dom f, shaded across the window: where g(x) lands there, x is lost
  if (s.showOut) {
    ctx.save();
    ctx.fillStyle = withAlpha(p.ink, 0.07);
    const ys = grid(C.view.y[0], C.view.y[1], 400);
    for (let i = 0; i < ys.length - 1; i++) {
      const mid = (ys[i] + ys[i + 1]) / 2;
      if (inSet(C.domF, mid)) continue;
      const y1 = plot.py(ys[i + 1]);
      ctx.fillRect(box.x, y1, box.w, plot.py(ys[i]) - y1);
    }
    ctx.restore();
  }
  drawAxes(ctx, plot, p);
  originAxes(ctx, plot, p);
  // dom g along the bottom; with showOut, dom f∘g on top of it in full ink, the rest grey
  drawSetStrip(ctx, plot, p, C.domG, 'bottom', s.showOut ? withAlpha(p.ink, 0.22) : withAlpha(p.ink, 0.55));
  if (s.showOut) drawSetStrip(ctx, plot, p, C.domFG, 'bottom', withAlpha(p.ink, 0.75));
  drawSetStrip(ctx, plot, p, C.domF, 'left', p.curve2);
  // the interval the student marks
  if (closedIntervalOf(C.domFG) && s.a <= s.b) {
    const [x1, x2] = [plot.px(s.a), plot.px(s.b)];
    const y = box.y + box.h - 18;
    ctx.save();
    ctx.strokeStyle = p.hand;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x1 + 5, y - 6);
    ctx.lineTo(x1, y - 6);
    ctx.lineTo(x1, y + 6);
    ctx.lineTo(x1 + 5, y + 6);
    ctx.moveTo(x2 - 5, y - 6);
    ctx.lineTo(x2, y - 6);
    ctx.lineTo(x2, y + 6);
    ctx.lineTo(x2 - 5, y + 6);
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
    ctx.restore();
  }
  path(ctx, plot, grid(C.view.x[0], C.view.x[1], 400).map((x) => [x, C.gFn(x)]), p.curve2, 1.8, [7, 5]);
  path(ctx, plot, grid(C.view.x[0], C.view.x[1], 1200).map((x) => [x, composeAt(C, x)]), p.curve, 2.4);
  // closed ends of dom f∘g: the graph's end points
  for (const J of C.domFG.intervals) {
    for (const [x, c] of [
      [J.lo, J.loClosed],
      [J.hi, J.hiClosed],
    ] as [number, boolean][]) {
      if (!c || !Number.isFinite(x) || !inComposeDomain(C, x)) continue;
      const sx = plot.px(x);
      const sy = plot.py(composeAt(C, x));
      if (inBox(box, sx, sy)) dot(ctx, sx, sy, 4, p.curve);
    }
  }
  return plot;
}

function drawInverse(ctx: CanvasRenderingContext2D, box: Box, p: Palette, s: State) {
  const V = INVERSE[s.inv];
  const plot = basePlot(ctx, box, p, V.view, V.view);
  path(ctx, plot, grid(V.view[0], V.view[1], 2).map((x) => [x, x]), p.ink3, 1.4, [6, 5]);
  // f over the whole slider range, faint; its restriction to [lo, hi] in full ink; the reflection in y = x
  path(ctx, plot, grid(V.range[0], V.range[1], 400).map((x) => [x, V.f(x)]), withAlpha(p.ink, 0.25), 1.6);
  const xs = grid(s.lo, s.hi, 400);
  path(ctx, plot, xs.map((x) => [x, V.f(x)]), p.curve, 2.4);
  path(ctx, plot, xs.map((x) => [V.f(x), x]), p.curve2, 2.4);
  for (const x of [s.lo, s.hi]) {
    const y = V.f(x);
    for (const [u, v, c] of [
      [x, y, p.curve],
      [y, x, p.curve2],
    ] as [number, number, string][]) {
      const su = plot.px(u);
      const sv = plot.py(v);
      if (inBox(box, su, sv)) dot(ctx, su, sv, 4, c);
    }
  }
  const w = injectivityWitness(s.inv, s.lo, s.hi);
  if (w) {
    const c = V.f(w[0]);
    hline(ctx, plot, c, withAlpha(p.pointOut, 0.6), [3, 4]);
    vline(ctx, plot, c, p.pointOut, [6, 4], 1.6);
    // the witnesses are points of the graph and of its reflection: filled dots, circled (a hollow ring would say
    // "missing", and the end points of [lo, hi] are closed)
    for (const a of w) {
      for (const [u, v, col] of [
        [a, c, p.curve],
        [c, a, p.curve2],
      ] as [number, number, string][]) {
        dot(ctx, plot.px(u), plot.py(v), 4, col);
        halo(ctx, plot.px(u), plot.py(v), 8, p.pointOut);
      }
    }
  }
}
