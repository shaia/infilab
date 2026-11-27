/**
 * InverseSlope: lesson 5.3's figure. The graph of a strictly increasing differentiable f and its mirror image in the
 * line y = x, which is the graph of f⁻¹ (טענה 4.5.5); a point P = (x₀, f(x₀)) on f that the student moves, the
 * tangent to f at P with slope m = f′(x₀), and its mirror image at P′ = (f(x₀), x₀), a line with slope 1/m (משפט 5.3.2),
 * or a vertical line when m = 0 (then f⁻¹ is not differentiable at f(x₀): 5.3.2 (ב)). Mathematics:
 * src/math/inverseslope.ts (exact f′ per preset, f⁻¹ by bisection). The figure samples the curves and reads slopes at
 * grid points: it is evidence, never a proof, and the caption says so.
 *
 * Use:   <Spread figure={InverseSlope} figureProps={{ preset: 'cubicx', presets: ['cubicx', 'cube', 'sin', 'exp', 'tan'],
 *                                                    x: 0.4, tasks: ['mirror-slope', 'vertical', 'arcsin-slope'] }}>
 *        <Step fig="fig-5-3a" set={{ preset: 'cube', x: 0 }}>
 * The canvas is math space (LTR, x grows to the right, the same scale on both axes); Hebrew text stays outside it.
 *
 * PROPS (all optional except `id`, which the .astro wrapper takes from the Spread)
 *   id       figure id (task ids are stored as `${id}:${task}`)
 *   preset   'cubicx' x³ + x on [−1.2, 1.2] | 'cube' x³ on [−1.3, 1.3] | 'sin' sin on [−1.57, 1.57] (arcsin) |
 *            'exp' eˣ on [−2, 1.2] (ln) | 'tan' tan on [−1.25, 1.25] (arctan). Default 'cubicx'.
 *   presets  the presets offered as chips (none or one: no chips). Chip labels: 'x³ + x', 'x³', 'sin x', 'eˣ', 'tan x'.
 *   x        the point x₀ (0.01 grid of the window). Default per preset, never a task's answer.
 *   tasks    task ids below
 * STEP KEYS (`set={{…}}`): preset, x.
 *
 * TASKS (ticked only by the learner's own move of x₀, never by a text step, and never in the exact state the last
 *        text step produced; a chip alone never ticks)
 *   mirror-slope  preset cubicx, x₀ within 0.01 of 1: P′ = (2, 1) and (f⁻¹)′(2) = 1/4.
 *   vertical      preset cube, x₀ within 0.01 of 0: m = 0 and the mirrored line is vertical.
 *   arcsin-slope  preset sin, sin x₀ within 0.01 of 0.6: arcsin′(0.6) = 1/cos x₀ = 1.25.
 *
 * READOUTS (data-readout): fn, point, slope, inverse, closed (only where f⁻¹ has a named derivative and m ≠ 0).
 * Slider: aria label "נקודת ההשקה x₀"; reset button "איפוס".
 *
 * Colours: f = --curve, f⁻¹ = --curve-2 (P a disc, P′ a square: shape as well as colour); the tangent to f =
 * --limit solid, its mirror = --limit dashed (dash as well as position); the line y = x = --ink-3 dashed.
 * Nothing moves by itself, so there is no animation for motionAllowed() to gate; the canvas loop honours it.
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import { PRESETS, TASKS, reading, snapX, type SlopeFn, type SlopeId, type SlopeTask } from '~/math/inverseslope';
import { markTask } from '~/progress/store';
import { subscribeSteps } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { drawAxes, insetBox, makePlot, type Plot } from './core/plot';
import { iso } from './core/iso';
import { M, MathText } from './core/MathText';
import SimShell, { Slider, Toggle, type TaskDef } from './core/SimShell';

const TASK_LABEL: Record<SlopeTask, string> = {
  'mirror-slope': 'בפונקציה ⁦x³ + x⁩ הזיזו את ⁦x₀⁩ עד ש-⁦P′ = (2, 1)⁩, וקראו את השיפוע של ההפוכה ב-2.',
  vertical: 'בפונקציה ⁦x³⁩ הזיזו את ⁦x₀⁩ לנקודה שבה המשיק אופקי, וראו מה קורה לישר המשוקף.',
  'arcsin-slope': 'בפונקציה ⁦sin x⁩ הזיזו את ⁦x₀⁩ עד ש-⁦sin x₀ = 0.6⁩, וקראו את הנגזרת של ⁦arcsin⁩ ב-0.6.',
};

const NAME: Record<SlopeId, string> = {
  cubicx: '⁦x³ + x⁩',
  cube: '⁦x³⁩',
  sin: '⁦sin x⁩',
  exp: '⁦eˣ⁩',
  tan: '⁦tan x⁩',
};

/** The default x₀ of each preset: a generic point, never the answer of a task. */
const START: Record<SlopeId, number> = { cubicx: 0.4, cube: 0.8, sin: -0.5, exp: 0.5, tan: 0.6 };

/** The theorem of lesson 5.3 that proves the closed form of each named inverse. */
const THEOREM: Partial<Record<SlopeId, string>> = { exp: '5.3.3', sin: '5.3.5', tan: '5.3.5' };

interface State {
  preset: SlopeId;
  x: number;
}

export interface InverseSlopeProps {
  id: string;
  preset?: SlopeId;
  presets?: SlopeId[];
  x?: number;
  tasks?: string[];
}

const settle = (preset: SlopeId, x?: number): State => ({ preset, x: snapX(PRESETS[preset], x ?? START[preset]) });
const fresh = (p: InverseSlopeProps): State => settle(p.preset ?? 'cubicx', p.x);
const same = (a: State | null, b: State) => !!a && a.preset === b.preset && a.x === b.x;

/** A number for the readout: a typographic minus, at most `d` decimals, trailing zeros dropped. */
function num(v: number, d = 3): string {
  const t = Number(v.toFixed(d)).toString();
  return (t === '-0' ? '0' : t).replace(/^-/, '−');
}


export default function InverseSlope(props: InverseSlopeProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const stepState = useRef<State | null>(null);
  const plotRef = useRef<Plot | null>(null);
  const dragging = useRef(false);
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id as SlopeTask] ?? id }));
  const fn = PRESETS[s.preset];

  /** the learner's own change: the only place a task can tick */
  const userSet = (patch: Partial<State>) => {
    const preset = patch.preset ?? s.preset;
    const next = patch.preset && patch.preset !== s.preset ? settle(preset) : settle(preset, patch.x ?? s.x);
    setS(next);
    if (patch.x === undefined || same(stepState.current, next)) return;
    for (const t of props.tasks ?? []) {
      const hit = TASKS[t as SlopeTask];
      if (hit && hit(next.preset, next.x)) markTask(`${props.id}:${t}`);
    }
  };

  useEffect(
    () =>
      subscribeSteps(props.id, (st) => {
        setS((prev) => {
          const preset = typeof st.preset === 'string' && st.preset in PRESETS ? (st.preset as SlopeId) : prev.preset;
          const x = typeof st.x === 'number' ? st.x : preset === prev.preset ? prev.x : undefined;
          const next = settle(preset, x);
          stepState.current = next;
          return next;
        });
      }),
    [props.id],
  );

  useEffect(() => {
    const id = setTimeout(() => setLive(liveText(s)), 300);
    return () => clearTimeout(id);
  }, [s]);

  const draw = ({ ctx, view, palette: p }: FrameInfo) => {
    const narrow = view.w < 420;
    const side = Math.min(view.w, view.h);
    const box = insetBox({ x: (view.w - side) / 2, y: 0, w: side, h: side }, { l: narrow ? 34 : 44, r: 12, t: 12, b: narrow ? 34 : 40 });
    plotRef.current = drawSlopes(ctx, box, p, s, narrow);
  };

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  const xFromPointer = (e: PointerEvent) => {
    const plot = plotRef.current;
    if (!plot) return null;
    return snapX(fn, plot.x.min + ((e.offsetX - plot.box.x) / plot.box.w) * (plot.x.max - plot.x.min));
  };
  const onPointerDown = (e: PointerEvent) => {
    const x = xFromPointer(e);
    if (x === null) return;
    dragging.current = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    if (x !== s.x) userSet({ x });
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!dragging.current) return;
    const x = xFromPointer(e);
    if (x !== null && x !== s.x) userSet({ x });
  };
  const onPointerUp = () => {
    dragging.current = false;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const dx = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!dx) return;
    e.preventDefault();
    const x = snapX(fn, s.x + dx * 0.01);
    if (x !== s.x) userSet({ x });
  };

  const offered = props.presets ?? [];
  const label = `איור חי: הגרף של ${fn.formula}, הקו y = x, והשיקוף של הגרף בקו, שהוא הגרף של ההפוכה ${fn.inverseName}. בנקודה P על הגרף מצויר המשיק, ובנקודה המשוקפת P′ מצויר השיקוף שלו. ${liveText(s)} במקלדת: חץ ימינה ושמאלה מזיז את x₀.`;

  return (
    <SimShell
      fig={props.id}
      label={label}
      canvasRef={canvasRef}
      aspect={1}
      live={live}
      tasks={tasks}
      cursor="ew-resize"
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onReset={() => {
        setS(fresh(props));
        stepState.current = null;
        setLive('האיור אופס.');
      }}
      readout={<Readout s={s} />}
      controls={
        <>
          {offered.length > 1 && (
            <div class="group" role="group" aria-label="הפונקציה">
              {offered.map((id) => (
                <Toggle key={id} label={NAME[id]} on={s.preset === id} onChange={() => userSet({ preset: id })} />
              ))}
            </div>
          )}
          <Slider label="נקודת ההשקה x₀" value={s.x} min={fn.lo} max={fn.hi} step={0.01} format={(v) => num(v, 2)} onChange={(v) => userSet({ x: snapX(fn, v) })} />
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------ text */

function inverseText(fn: SlopeFn, s: State): string {
  const r = reading(fn, s.x);
  if (r.inv === null) {
    return `${iso('f′(x₀) = 0')}: הישר המשוקף אנכי, ואין לו שיפוע. ההפוכה אינה גזירה ב-${iso(`y₀ = ${num(r.y0)}`)} (משפט 5.3.2 (ב)).`;
  }
  return `שיפוע הישר המשוקף ב-P′: ${iso(`(f⁻¹)′(${num(r.y0)}) = 1/m = ${num(r.inv)}`)}`;
}

function closedText(fn: SlopeFn, s: State): string | null {
  const r = reading(fn, s.x);
  if (!fn.closed || r.inv === null) return null;
  return `בנוסחה של משפט ${THEOREM[fn.id]}: ${iso(`${fn.inverseName}′(${num(r.y0)}) = ${fn.closed.text} = ${num(fn.closed.d(r.y0))}`)}`;
}

function liveText(s: State): string {
  const fn = PRESETS[s.preset];
  const r = reading(fn, s.x);
  return `${iso(`P = (${num(r.x0, 2)}, ${num(r.y0)})`)}, ${iso(`P′ = (${num(r.y0)}, ${num(r.x0, 2)})`)}. שיפוע המשיק: ${iso(`m = ${num(r.m)}`)}. ${inverseText(fn, s)}`;
}

function Readout(p: { s: State }) {
  const fn = PRESETS[p.s.preset];
  const r = reading(fn, p.s.x);
  const ct = closedText(fn, p.s);
  return (
    <>
      <span>
        <b class="q" data-readout="fn">
          <M>{fn.formula}</M>
        </b>{' '}
        בקטע <M>{fn.interval}</M>, וההפוכה <M>{fn.inverseName}</M>
      </span>
      <span data-readout="point">
        <bdi dir="ltr">
          <M>{`P = (${num(r.x0, 2)}, ${num(r.y0)}),`}</M> <M>{`P′ = (${num(r.y0)}, ${num(r.x0, 2)})`}</M>
        </bdi>
      </span>
      <span data-readout="slope">
        שיפוע המשיק ל-f ב-P: <M>{`m = f′(${num(r.x0, 2)}) = ${num(r.m)}`}</M>
      </span>
      <span data-readout="inverse">
        <MathText text={inverseText(fn, p.s)} />
      </span>
      {ct && (
        <span data-readout="closed">
          <MathText text={ct} />
        </span>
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

function square(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.fillRect(x - h, y - h, 2 * h, 2 * h);
  ctx.restore();
}

function text(ctx: CanvasRenderingContext2D, p: Palette, t: string, x: number, y: number, color: string) {
  ctx.save();
  ctx.font = `600 12px ${p.fontUi}`;
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(t, x, y);
  ctx.restore();
}

function line(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, width: number, dash: number[] = []) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function path(ctx: CanvasRenderingContext2D, plot: Plot, pts: [number, number][], color: string, width: number) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(plot.px(x), plot.py(y)) : ctx.lineTo(plot.px(x), plot.py(y))));
  ctx.stroke();
  ctx.restore();
}

/** The graph of f sampled on its drawing range, values clamped far outside the view (tan near its ends). */
function samples(fn: SlopeFn): [number, number][] {
  const [a, b] = fn.draw;
  const big = 10 * (fn.view[1] - fn.view[0]);
  const out: [number, number][] = [];
  const n = 600;
  for (let i = 0; i <= n; i++) {
    const x = a + ((b - a) * i) / n;
    const y = fn.f(x);
    if (Number.isFinite(y)) out.push([x, Math.max(-big, Math.min(big, y))]);
  }
  return out;
}

/** The line through (x0, y0) with slope k across the view (the box clip cuts it), or the vertical x = x0 when k = null. */
function slopeLine(ctx: CanvasRenderingContext2D, plot: Plot, x0: number, y0: number, k: number | null, color: string, dash: number[]) {
  const { min, max } = plot.x;
  if (k === null) {
    line(ctx, plot.px(x0), plot.box.y, plot.px(x0), plot.box.y + plot.box.h, color, 2.2, dash);
    return;
  }
  // a very steep line: draw it between the top and the bottom of the view instead of across x
  const yMin = plot.y.min;
  const yMax = plot.y.max;
  if (Math.abs(k) > 1) {
    const xa = x0 + (yMin - y0) / k;
    const xb = x0 + (yMax - y0) / k;
    line(ctx, plot.px(xa), plot.py(yMin), plot.px(xb), plot.py(yMax), color, 2.2, dash);
    return;
  }
  line(ctx, plot.px(min), plot.py(y0 + k * (min - x0)), plot.px(max), plot.py(y0 + k * (max - x0)), color, 2.2, dash);
}

function drawSlopes(ctx: CanvasRenderingContext2D, box: { x: number; y: number; w: number; h: number }, p: Palette, s: State, narrow: boolean): Plot {
  const fn = PRESETS[s.preset];
  const [v0, v1] = fn.view;
  const plot = makePlot(box, { min: v0, max: v1, label: 'x' }, { min: v0, max: v1, label: narrow ? '' : 'y' });
  drawAxes(ctx, plot, p);

  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();

  // the coordinate axes through 0, faint
  if (v0 < 0 && v1 > 0) {
    line(ctx, plot.px(0), box.y, plot.px(0), box.y + box.h, p.ink3, 1);
    line(ctx, box.x, plot.py(0), box.x + box.w, plot.py(0), p.ink3, 1);
  }
  // the mirror y = x
  line(ctx, plot.px(v0), plot.py(v0), plot.px(v1), plot.py(v1), p.ink3, 1.4, [6, 5]);

  const curve = samples(fn);
  // f⁻¹ first, so that f is on top where they cross (on the mirror line)
  path(ctx, plot, curve.map(([x, y]) => [y, x]), p.curve2, 2.2);
  path(ctx, plot, curve, p.curve, 2.4);

  const r = reading(fn, s.x);
  // the tangent to f at P (solid) and its mirror image at P′ (dashed): slope m and slope 1/m, or vertical
  slopeLine(ctx, plot, r.x0, r.y0, r.m, p.limit, []);
  slopeLine(ctx, plot, r.y0, r.x0, r.inv, p.limit, [8, 5]);

  // P on f and its mirror P′ on f⁻¹, joined by a segment perpendicular to y = x
  line(ctx, plot.px(r.x0), plot.py(r.y0), plot.px(r.y0), plot.py(r.x0), p.ink2, 1.2, [3, 4]);
  dot(ctx, plot.px(r.x0), plot.py(r.y0), 6, p.curve);
  square(ctx, plot.px(r.y0), plot.py(r.x0), 5.2, p.curve2);
  text(ctx, p, 'P', plot.px(r.x0) + 9, plot.py(r.y0) - 11, p.curve);
  text(ctx, p, 'P′', plot.px(r.y0) + 9, plot.py(r.x0) + 12, p.curve2);
  ctx.restore();

  // the legend sits top-left: every preset is increasing, so that corner holds no data, while the top-right corner is
  // under the reset and fullscreen buttons
  const lx = box.x + 10;
  let ly = box.y + 12;
  const entry = (label: string, color: string, sample: 'line' | 'dash' | 'none', dash: number[] = []) => {
    if (sample !== 'none') line(ctx, lx, ly, lx + 20, ly, color, 2.2, dash);
    text(ctx, p, label, lx + (sample === 'none' ? 0 : 26), ly, color);
    ly += 16;
  };
  entry('f', p.curve, 'line');
  entry('f⁻¹', p.curve2, 'line');
  entry('m', p.limit, 'line');
  entry('1/m', p.limit, 'dash', [6, 4]);
  entry('y = x', p.ink3, 'dash', [5, 4]);
  return plot;
}
