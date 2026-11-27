/**
 * ChordAbove: lesson 5.9's figure, קמירות ונקודות פיתול. The graph of f on an interval; two points x, y with the
 * chord between (x, f(x)) and (y, f(y)); a weight t ∈ [0, 1] that picks the point z = tx + (1 − t)y, with the point
 * of the chord over z (filled) and the point of the graph over z (hollow), and the vertical gap between them,
 * chord − graph, in a readout (positive when the chord is above: the definition of convexity, הגדרה 5.9.1, asks for
 * a gap ≥ 0 at every x, y, t). On demand: the tangent at a third point x₀ (exact derivative per preset), and the sign
 * strip of f″ with the points where f″ changes sign (exact per preset).
 * Mathematics: src/math/convexity.ts. Every formula is exact; the drawn graph is sampled. The caption says that
 * trying chords is evidence: one negative gap disproves convexity, no number of positive gaps proves it.
 *
 * Use:   <Spread figure={ChordAbove} figureProps={{ preset: 'sq', presets: ['sq', 'abs', 'cube', 'neglog'],
 *                                                  tasks: ['chord-gap', 'break-convex'] }}>
 *        <Step fig="fig-5-9a" set={{ preset: 'sq', x: 0, y: 4, t: 0.25, tangent: false }}>
 *
 * PROPS (all optional except `id`, which the .astro wrapper takes from the Spread)
 *   preset      'sq' x² on [−2, 4.5] | 'abs' |x| on [−2, 2] | 'cube' x³ on [−2, 2] | 'neglog' −ln x on [0.05, 4] |
 *               'sin' sin x on [0, π] | 'xexp' x·e⁻ˣ on [0, 6] | 'quart' x⁴ on [−1.5, 1.5]. Default 'sq'.
 *   presets     the presets offered as chips (none or one: no chips).
 *   x, y        the ends of the chord (snapped to 0.01 inside the preset's interval).
 *   t           the weight on x, in [0, 1] (snapped to 0.01).
 *   x0          the point of the tangent.
 *   tangent     draw the tangent at x₀. Default false.
 *   inflection  draw the sign strip of f″ and mark where it changes sign. Default false.
 *   tasks       task ids below.
 * STEP KEYS   preset, x, y, t, x0, tangent, inflection (as the props). A step never ticks a task: the state a step
 *             set is kept, and a change that lands exactly on it does not count.
 * CONTROLS    preset chips; sliders "x", "y", "t", "x₀" (dir="ltr", aria-labels "הקצה x של המיתר", "הקצה y של
 *             המיתר", "המשקל t", "נקודת המשיק x₀"); toggles "משיק" and "סימן f″". Keyboard on the canvas: ← → move
 *             t (Shift: ten steps). A click or drag on the canvas moves the nearest of x, y (and x₀ when the tangent
 *             is shown). Readouts: data-readout="fn" | "point" | "gap" | "tangent" | "inflection".
 * TASKS
 *   chord-gap        on x², the student sets x = 0, y = 4, t = 1/4 (each within 0.01): the gap reads 3.
 *   break-convex     on x³, the student finds x, y, t with a negative gap (the chord below the graph).
 *   find-inflection  on x·e⁻ˣ, the student puts x₀ within 0.02 of 2, the inflection point.
 * Nothing moves by itself, so there is no animation for motionAllowed() to gate; the canvas loop honours it.
 * Colours: the graph --curve; the chord --curve-2 (dashed); the chord point filled --curve-2, the graph point hollow
 * --curve; the gap --eps (solid) when the chord is above, --point-out (dashed) when below; the tangent --limit; the
 * sign strip and inflection markers --delta (f″ > 0 solid with "+", f″ < 0 dashed with "−").
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import {
  PRESETS,
  chordHeight,
  chordPoint,
  curvature,
  gap,
  isConvexId,
  signRuns,
  tangent,
  type ConvexId,
} from '~/math/convexity';
import { markTask } from '~/progress/store';
import { subscribeSteps } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { drawAxes, insetBox, makePlot, type Plot } from './core/plot';
import { iso } from './core/iso';
import { MathText } from './core/MathText';
import SimShell, { Slider, Toggle, type TaskDef } from './core/SimShell';

const TASK_LABEL: Record<string, string> = {
  'chord-gap': 'בפונקציה ⁦x²⁩, הציבו ⁦x = 0⁩, ⁦y = 4⁩ ו-⁦t = 0.25⁩ (עד ⁦0.01⁩), וקראו את הפער.',
  'break-convex': 'בפונקציה ⁦x³⁩, מצאו ⁦x⁩, ⁦y⁩ ו-⁦t⁩ שבהם המיתר מתחת לגרף: פער שלילי.',
  'find-inflection': 'בפונקציה ⁦x·e⁻ˣ⁩, הציגו את המשיק והזיזו את ⁦x₀⁩ לנקודת הפיתול (עד ⁦0.02⁩).',
};

const ALL: ConvexId[] = ['sq', 'abs', 'cube', 'neglog', 'sin', 'xexp', 'quart'];
const STEP = 0.01;

interface State {
  preset: ConvexId;
  x: number;
  y: number;
  t: number;
  x0: number;
  tangent: boolean;
  inflection: boolean;
}

export interface ChordAboveProps {
  id: string;
  preset?: ConvexId;
  presets?: ConvexId[];
  x?: number;
  y?: number;
  t?: number;
  x0?: number;
  tangent?: boolean;
  inflection?: boolean;
  tasks?: string[];
}

/** a point of the preset's interval on the 0.01 grid */
function snapIn(id: ConvexId, v: number): number {
  const P = PRESETS[id];
  const k = Math.round(Math.min(Math.max(v, P.a), P.b) / STEP);
  let s = Number((k * STEP).toFixed(6));
  if (s > P.b) s = Number(((k - 1) * STEP).toFixed(6));
  if (s < P.a) s = Number(((k + 1) * STEP).toFixed(6));
  return s;
}
const snapT = (t: number) => Number((Math.round(Math.min(Math.max(t, 0), 1) / STEP) * STEP).toFixed(6));

function fresh(p: ChordAboveProps): State {
  const preset = isConvexId(p.preset) ? p.preset : 'sq';
  const st = PRESETS[preset].start;
  return {
    preset,
    x: snapIn(preset, p.x ?? st.x),
    y: snapIn(preset, p.y ?? st.y),
    t: snapT(p.t ?? st.t),
    x0: snapIn(preset, p.x0 ?? st.x0),
    tangent: p.tangent ?? false,
    inflection: p.inflection ?? false,
  };
}
const same = (a: State | null, b: State) =>
  !!a &&
  a.preset === b.preset &&
  a.x === b.x &&
  a.y === b.y &&
  a.t === b.t &&
  a.x0 === b.x0 &&
  a.tangent === b.tangent &&
  a.inflection === b.inflection;

/** a number for the readout: a typographic minus, at most `d` decimals */
function num(v: number, d = 4): string {
  if (!Number.isFinite(v)) return '—';
  const r = Number(v.toFixed(d));
  return (Object.is(r, -0) ? 0 : r).toString().replace(/^-/, '−');
}

function gapText(g: number): string {
  if (Math.abs(g) < 5e-7) return `הפער (מיתר פחות גרף) הוא ${iso('0')}: המיתר פוגש את הגרף מעל z.`;
  if (g > 0) return `הפער (מיתר פחות גרף) הוא ${iso(num(g))}: המיתר מעל הגרף, ואי-השוויון של ההגדרה מתקיים כאן.`;
  return `הפער (מיתר פחות גרף) הוא ${iso(num(g))}: המיתר מתחת לגרף, ואי-השוויון של ההגדרה נכשל כאן.`;
}

function inflectionText(id: ConvexId): string {
  const P = PRESETS[id];
  const parts: string[] = [];
  if (P.inflections.length) parts.push(`${iso('f″')} מחליפה סימן ב-${iso(P.inflections.map((c) => `x = ${num(c)}`).join(', '))} (מעוין ריק).`);
  else parts.push(`${iso('f″')} אינה מחליפה סימן בקטע.`);
  if (P.flat.length) parts.push(`ב-${iso(P.flat.map((c) => `x = ${num(c)}`).join(', '))} ${iso('f″ = 0')} בלי החלפת סימן (עיגול ריק): זו אינה נקודת פיתול.`);
  if (id === 'abs') parts.push(`ב-${iso('x = 0')} אין ל-f נגזרת, ובכל מקום אחר ${iso('f″ = 0')}.`);
  parts.push(`לפי השיעור: ${P.verdict}.`);
  return parts.join(' ');
}

export default function ChordAbove(props: ChordAboveProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const stepState = useRef<State | null>(null);
  const plotRef = useRef<Plot | null>(null);
  const drag = useRef<'x' | 'y' | 'x0' | null>(null);
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const has = (t: string) => !!props.tasks?.includes(t);

  const P = PRESETS[s.preset];
  const z = chordPoint(s.x, s.y, s.t);
  const g = gap(P.f, s.x, s.y, s.t);
  const tan = s.tangent ? tangent(s.preset, s.x0) : null;

  /** the learner's own change: tasks tick here, never on the state a text step set */
  const userSet = (patch: Partial<State>) => {
    const preset = patch.preset ?? s.preset;
    const base = patch.preset && patch.preset !== s.preset ? fresh({ id: props.id, preset }) : s;
    const next: State = {
      preset,
      x: snapIn(preset, patch.x ?? base.x),
      y: snapIn(preset, patch.y ?? base.y),
      t: snapT(patch.t ?? base.t),
      x0: snapIn(preset, patch.x0 ?? base.x0),
      tangent: patch.tangent ?? s.tangent,
      inflection: patch.inflection ?? s.inflection,
    };
    setS(next);
    if (same(stepState.current, next) || patch.preset) return;
    const moved = patch.x !== undefined || patch.y !== undefined || patch.t !== undefined;
    const near = (a: number, b: number, e: number) => Math.abs(a - b) <= e + 1e-9;
    if (has('chord-gap') && moved && next.preset === 'sq' && near(next.x, 0, 0.01) && near(next.y, 4, 0.01) && near(next.t, 0.25, 0.01))
      markTask(`${props.id}:chord-gap`);
    if (has('break-convex') && moved && next.preset === 'cube' && gap(PRESETS.cube.f, next.x, next.y, next.t) < -1e-9)
      markTask(`${props.id}:break-convex`);
    if (has('find-inflection') && patch.x0 !== undefined && next.preset === 'xexp' && near(next.x0, 2, 0.02))
      markTask(`${props.id}:find-inflection`);
  };

  useEffect(
    () =>
      subscribeSteps(props.id, (st) => {
        setS((prev) => {
          const preset = isConvexId(st.preset) ? st.preset : prev.preset;
          const base = preset !== prev.preset ? fresh({ id: props.id, preset }) : prev;
          const n = (k: string, v: number) => (typeof st[k] === 'number' ? (st[k] as number) : v);
          const next: State = {
            preset,
            x: snapIn(preset, n('x', base.x)),
            y: snapIn(preset, n('y', base.y)),
            t: snapT(n('t', base.t)),
            x0: snapIn(preset, n('x0', base.x0)),
            tangent: typeof st.tangent === 'boolean' ? st.tangent : prev.tangent,
            inflection: typeof st.inflection === 'boolean' ? st.inflection : prev.inflection,
          };
          stepState.current = next;
          return next;
        });
      }),
    [props.id],
  );

  useEffect(() => {
    const id = setTimeout(
      () => setLive(`${P.formula}. ${iso(`x = ${num(s.x)}, y = ${num(s.y)}, t = ${num(s.t)}, z = ${num(z)}`)}. ${gapText(g)}`),
      300,
    );
    return () => clearTimeout(id);
  }, [s]);

  const draw = ({ ctx, view, palette: p }: FrameInfo) => {
    const narrow = view.w < 420;
    const box = insetBox({ x: 0, y: 0, w: view.w, h: view.h }, { l: narrow ? 40 : 50, r: 14, t: 14, b: 40 });
    const plot = makePlot(box, { min: P.view.x[0], max: P.view.x[1], label: 'x' }, { min: P.view.y[0], max: P.view.y[1], label: 'y' });
    plotRef.current = plot;
    drawAxes(ctx, plot, p);
    if (s.inflection) drawSignStrip(ctx, plot, p, s.preset);
    drawGraph(ctx, plot, p, s.preset);
    drawChord(ctx, plot, p, s, z, g);
    if (s.tangent) drawTangent(ctx, plot, p, s);
    if (s.inflection) drawInflections(ctx, plot, p, s.preset);
    drawHandles(ctx, plot, p, s);
  };

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.3, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  const xFromPointer = (e: PointerEvent) => {
    const plot = plotRef.current;
    if (!plot) return null;
    return plot.x.min + ((e.offsetX - plot.box.x) / plot.box.w) * (plot.x.max - plot.x.min);
  };
  const onPointerDown = (e: PointerEvent) => {
    const v = xFromPointer(e);
    if (v === null) return;
    const handles: ('x' | 'y' | 'x0')[] = s.tangent ? ['x', 'y', 'x0'] : ['x', 'y'];
    const which = handles.reduce((best, h) => (Math.abs(s[h] - v) < Math.abs(s[best] - v) ? h : best), handles[0]);
    drag.current = which;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const sv = snapIn(s.preset, v);
    if (sv !== s[which]) userSet({ [which]: sv } as Partial<State>);
  };
  const onPointerMove = (e: PointerEvent) => {
    const which = drag.current;
    if (!which) return;
    const v = xFromPointer(e);
    if (v === null) return;
    const sv = snapIn(s.preset, v);
    if (sv !== s[which]) userSet({ [which]: sv } as Partial<State>);
  };
  const onPointerUp = () => {
    drag.current = null;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    userSet({ t: s.t + d * (e.shiftKey ? 10 : 1) * STEP });
  };

  const offered = (props.presets ?? []).filter((id) => ALL.includes(id));
  const fx = P.f(s.x);
  const fy = P.f(s.y);
  const label = `איור חי: הגרף של ${P.formula} בקטע ${iso(`[${num(P.a, 2)}, ${num(P.b, 2)}]`)}, והמיתר בין הנקודות שמעל ${iso(`x = ${num(s.x)}`)} ו-${iso(`y = ${num(s.y)}`)}, מקווקו. מעל הנקודה ${iso(`z = tx + (1 − t)y = ${num(z)}`)} יש נקודה מלאה על המיתר ועיגול ריק על הגרף, וקטע אנכי ביניהם. ${gapText(g)}${s.tangent ? ` המשיק ב-${iso(`x₀ = ${num(s.x0)}`)} מצויר בירוק.` : ''}${s.inflection ? ` ${inflectionText(s.preset)}` : ''} במקלדת: חץ ימינה ושמאלה משנה את t.`;

  return (
    <SimShell
      fig={props.id}
      label={label}
      canvasRef={canvasRef}
      aspect={1.3}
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
      readout={
        <>
          <span data-readout="fn">
            <b class="q">{P.name}</b> בקטע <b class="q">{iso(`[${num(P.a, 2)}, ${num(P.b, 2)}]`)}</b>
          </span>
          <span data-readout="point">
            <b class="q">{iso(`z = ${num(z)}`)}</b>: גובה המיתר <b class="q">{iso(`t·f(x) + (1 − t)·f(y) = ${num(chordHeight(P.f, s.x, s.y, s.t))}`)}</b>, גובה
            הגרף <b class="q">{iso(`f(z) = ${num(P.f(z))}`)}</b>
          </span>
          <span data-readout="gap">
            <MathText text={gapText(g)} />
          </span>
          {s.tangent && (
            <span data-readout="tangent">
              {tan ? (
                <>
                  המשיק ב-<b class="q">{iso(`x₀ = ${num(s.x0)}`)}</b>: השיפוע <b class="q">{iso(`f′(x₀) = ${num(tan.m)}`)}</b>
                  {Number.isFinite(P.d2(s.x0)) && (
                    <>
                      , ו-<b class="q">{iso(`f″(x₀) = ${num(P.d2(s.x0))}`)}</b>
                    </>
                  )}
                </>
              ) : (
                <>
                  ב-<b class="q">{iso(`x₀ = ${num(s.x0)}`)}</b> הפונקציה אינה גזירה: אין משיק.
                </>
              )}
            </span>
          )}
          {s.inflection && (
            <span data-readout="inflection">
              <MathText text={inflectionText(s.preset)} />
            </span>
          )}
        </>
      }
      controls={
        <>
          {offered.length > 1 && (
            <div class="group" role="group" aria-label="הפונקציה">
              {offered.map((id) => (
                <Toggle key={id} label={PRESETS[id].name} on={s.preset === id} onChange={() => s.preset !== id && userSet({ preset: id })} />
              ))}
            </div>
          )}
          <SliderL aria="הקצה x של המיתר" label="x" value={s.x} min={P.a} max={P.b} onChange={(v) => userSet({ x: v })} />
          <SliderL aria="הקצה y של המיתר" label="y" value={s.y} min={P.a} max={P.b} onChange={(v) => userSet({ y: v })} />
          <SliderL aria="המשקל t" label="t" value={s.t} min={0} max={1} onChange={(v) => userSet({ t: v })} />
          <div class="group">
            <Toggle label="משיק" on={s.tangent} onChange={(on) => userSet({ tangent: on })} />
            <Toggle label={`סימן ${iso('f″')}`} on={s.inflection} onChange={(on) => userSet({ inflection: on })} />
          </div>
          {s.tangent && <SliderL aria="נקודת המשיק x₀" label="x₀" value={s.x0} min={P.a} max={P.b} onChange={(v) => userSet({ x0: v })} />}
        </>
      }
    />
  );
}

/**
 * The shared Slider, with a Hebrew aria-label on the input. The wrapper takes a full row of the controls, as a bare
 * Slider does: shrink-wrapped, the sliders would share rows by the width the chips leave, differently in each figure.
 */
function SliderL(p: { aria: string; label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <span aria-label={p.aria} role="group" data-slider={p.label} style={{ display: 'block', width: '100%' }}>
      <Slider label={p.label} value={p.value} min={p.min} max={p.max} step={STEP} format={(v) => num(v, 2)} onChange={p.onChange} />
    </span>
  );
}

/* ------------------------------------------------------------------ drawing */

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
}
function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, stroke: string, paper: string) {
  ctx.fillStyle = paper;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();
}
function clip(ctx: CanvasRenderingContext2D, plot: Plot) {
  const { box } = plot;
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
}

function drawGraph(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, id: ConvexId) {
  const P = PRESETS[id];
  const lo = id === 'neglog' ? 0.02 : P.a;
  const n = 900;
  ctx.save();
  clip(ctx, plot);
  ctx.strokeStyle = p.curve;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const x = lo + ((P.b - lo) * i) / n;
    const y = Math.max(Math.min(P.f(x), plot.y.max + 10), plot.y.min - 10);
    if (i === 0) ctx.moveTo(plot.px(x), plot.py(y));
    else ctx.lineTo(plot.px(x), plot.py(y));
  }
  ctx.stroke();
  // the ends of the interval: points of the graph (−ln x has no left end: the graph leaves the box upward)
  if (id !== 'neglog') dot(ctx, plot.px(P.a), plot.py(P.f(P.a)), 3.5, p.curve);
  dot(ctx, plot.px(P.b), plot.py(P.f(P.b)), 3.5, p.curve);
  ctx.restore();
}

function drawChord(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, s: State, z: number, g: number) {
  const P = PRESETS[s.preset];
  const ax = plot.px(s.x);
  const ay = plot.py(P.f(s.x));
  const bx = plot.px(s.y);
  const by = plot.py(P.f(s.y));
  const cy = plot.py(chordHeight(P.f, s.x, s.y, s.t));
  const gy = plot.py(P.f(z));
  const zx = plot.px(z);
  ctx.save();
  clip(ctx, plot);
  // the chord
  ctx.strokeStyle = p.curve2;
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 5]);
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.stroke();
  ctx.setLineDash([]);
  dot(ctx, ax, ay, 4.5, p.curve2);
  dot(ctx, bx, by, 4.5, p.curve2);
  // the gap: solid when the chord is above the graph, dashed when below
  if (Math.abs(cy - gy) > 1) {
    ctx.strokeStyle = g >= 0 ? p.eps : p.pointOut;
    ctx.lineWidth = 3;
    ctx.setLineDash(g >= 0 ? [] : [4, 3]);
    ctx.beginPath();
    ctx.moveTo(zx, cy);
    ctx.lineTo(zx, gy);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // the point of the chord (filled) and of the graph (hollow) over z
  ring(ctx, zx, gy, 6, p.curve, p.paper);
  dot(ctx, zx, cy, 5.5, p.curve2);
  ctx.restore();
}

function drawTangent(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, s: State) {
  const P = PRESETS[s.preset];
  const tan = tangent(s.preset, s.x0);
  ctx.save();
  clip(ctx, plot);
  if (tan) {
    ctx.strokeStyle = p.limit;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(plot.px(plot.x.min), plot.py(tan.at(plot.x.min)));
    ctx.lineTo(plot.px(plot.x.max), plot.py(tan.at(plot.x.max)));
    ctx.stroke();
  }
  // the point of tangency: filled where there is a tangent, hollow where f is not differentiable
  const sx = plot.px(s.x0);
  const sy = plot.py(P.f(s.x0));
  if (tan) dot(ctx, sx, sy, 5, p.limit);
  else ring(ctx, sx, sy, 5, p.limit, p.paper);
  ctx.restore();
}

/** f″ > 0: a solid band with "+"; f″ < 0: a dashed band with "−"; f″ = 0 (a line): a thin dotted band with "0" */
function drawSignStrip(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, id: ConvexId) {
  const { box } = plot;
  const y = box.y + 6;
  ctx.save();
  ctx.font = `700 12px ${p.fontUi}`;
  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (const r of signRuns(id)) {
    const x0 = plot.px(r.from) + 2;
    const x1 = plot.px(r.to) - 2;
    ctx.strokeStyle = p.delta;
    ctx.lineWidth = r.sign === 0 ? 1.5 : 5;
    ctx.setLineDash(r.sign > 0 ? [] : r.sign < 0 ? [7, 5] : [2, 4]);
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x1, y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = p.delta;
    ctx.fillText(r.sign > 0 ? '+' : r.sign < 0 ? '−' : '0', (x0 + x1) / 2, y + 5);
  }
  ctx.restore();
}

function drawInflections(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, id: ConvexId) {
  const P = PRESETS[id];
  ctx.save();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = p.delta;
  ctx.fillStyle = p.paper;
  for (const c of P.inflections) {
    const x = plot.px(c);
    const y = plot.py(P.f(c));
    ctx.beginPath();
    ctx.moveTo(x, y - 8);
    ctx.lineTo(x + 7, y);
    ctx.lineTo(x, y + 8);
    ctx.lineTo(x - 7, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  for (const c of P.flat) ring(ctx, plot.px(c), plot.py(P.f(c)), 7, p.delta, p.paper);
  ctx.restore();
}

/** small labelled ticks on the x axis at x, y and (with the tangent) x₀ */
function drawHandles(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, s: State) {
  const { box } = plot;
  const base = box.y + box.h;
  const marks: [number, string, string][] = [
    [s.x, 'x', p.curve2],
    [s.y, 'y', p.curve2],
  ];
  if (s.tangent) marks.push([s.x0, 'x₀', p.limit]);
  ctx.save();
  ctx.font = `600 12px ${p.fontUi}`;
  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  for (const [v, name, color] of marks) {
    const sx = plot.px(v);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(sx, base - 1);
    ctx.lineTo(sx - 6, base - 11);
    ctx.lineTo(sx + 6, base - 11);
    ctx.closePath();
    ctx.fill();
    ctx.fillText(name, sx, base - 13);
  }
  ctx.restore();
}
