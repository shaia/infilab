/**
 * CauchyCurve: lesson 6.11's figure, כלל לופיטל. Two functions f, g near a point a drawn as the parametric curve
 * t ↦ (g(t), f(t)) in the plane whose horizontal axis is g and vertical axis is f. For the slider's point x: the point
 * P = (g(x), f(x)) (hollow circle), the ray from the origin to P (slope f(x)/g(x), solid, --eps) and, for a finite a,
 * Cauchy's point C = (g(c), f(c)) with a < c < x (filled dot) and the tangent there (dashed, --delta), parallel to the
 * chord from the start point (g(a), f(a)) to P. When f(a) = g(a) = 0 the start point is the origin, the chord is the
 * ray, and f(x)/g(x) = f′(c)/g′(c) (משפט 6.11.1). A strip under the plot shows the parameter: a (square), c (filled
 * dot) and x (hollow circle). At ∞ there is no interval [a, x]: the tangent is drawn at P itself, with slope f′(x)/g′(x).
 * Mathematics: src/math/lhopital.ts (closed forms of f, g, f′, g′; c by bisection). The readouts are values at one x:
 * evidence, never a proof. The caption says so.
 *
 * Use:   <Spread figure={CauchyCurve} figureProps={{ preset: 'cos', presets: ['cos', 'sin', 'exp', 'osc', 'notindet'],
 *                                                    tasks: ['parallel', 'squeeze-c', 'not-indeterminate'] }}>
 *        <Step fig="fig-6-11a" set={{ preset: 'cos', x: 0.5, showC: true }}>
 *
 * PROPS (all optional except `id`, which the .astro wrapper takes from the Spread)
 *   preset     'cos' ((1 − cos x)/x² at 0⁺) | 'sin' (sin x / x at 0⁺) | 'exp' ((eˣ − 1 − x)/x² at 0⁺) |
 *              'osc' ((x + sin x)/x at ∞) | 'notindet' ((x² + 1)/(x + 1) at 1⁺). Default 'cos'.
 *   presets    the presets offered as chips (none or one: no chips).
 *   x          the point x (clamped into the preset's range: x − a from 10⁻³ to a few units; at ∞, x from 1 to 100).
 *   showC      draw Cauchy's point and its tangent. Default true.
 *   tasks      task ids below.
 * STEP KEYS   preset, x, showC (as the props). A step never ticks a task: the state a step set is kept, and a change
 *             that lands exactly on it does not count.
 * CONTROLS    preset chips; the slider "x" (dir="ltr", logarithmic: its value is log₁₀(x − a), or log₁₀ x at ∞, step
 *             0.01); the toggle "נקודת קושי". Keyboard on the canvas: ← → move x (Shift: ten steps).
 *             Readouts: data-readout="fn" | "x" | "ratio" | "dratio" | "c" | "verdict".
 * TASKS
 *   parallel           on 'cos', the student's own change brings x − a below 0.1: the tangent at c stays parallel
 *                      to the chord while both close in on the origin.
 *   squeeze-c          on a 0/0 preset, the student's own change brings x − a to 0.01 or less: c is squeezed
 *                      between a and x.
 *   not-indeterminate  on 'notindet', the student's own change brings x − 1 to 0.05 or less: the two readouts settle
 *                      near different numbers, 1 and 2.
 * Nothing moves by itself, so there is no animation for motionAllowed() to gate; the canvas loop honours it.
 * Colours: the curve --curve; the ray from the origin --eps; the tangent at c --delta (dashed); the chord from a start
 * point that is not the origin --ink-2 (dotted); P hollow --point-out; C filled --point-in; the origin / start point a
 * filled square --ink.
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import {
  IDS,
  PRESETS,
  cauchyPoint,
  chordSlope,
  clampX,
  derivRatio,
  distance,
  finite,
  ratio,
  sliderOfX,
  startPoint,
  xOfSlider,
  type CurveId,
  type CurvePreset,
} from '~/math/lhopital';
import { markTask } from '~/progress/store';
import { subscribeSteps } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { drawAxes, insetBox, makePlot, type Plot } from './core/plot';
import SimShell, { Slider, Toggle, type TaskDef } from './core/SimShell';

const TASK_LABEL: Record<string, string> = {
  parallel: 'בזוג ⁦(1 − cos x, x²)⁩ הזיזו את x אל 0, עד ⁦x < 0.1⁩: המשיק ב-c נשאר מקביל לקרן מהראשית.',
  'squeeze-c': 'באחד מזוגות אפס חלקי אפס, קרבו את x עד ⁦0.01⁩ מ-a, וקראו את c: הוא כלוא בין a לבין x.',
  'not-indeterminate': 'בחרו את הזוג ⁦(x² + 1, x + 1)⁩ וקרבו את x למרחק ⁦0.05⁩ לכל היותר מ-1: השוו את שתי הקריאות.',
};

interface State {
  preset: CurveId;
  x: number;
  showC: boolean;
}

export interface CauchyCurveProps {
  id: string;
  preset?: CurveId;
  presets?: CurveId[];
  x?: number;
  showC?: boolean;
  tasks?: string[];
}

const isId = (v: unknown): v is CurveId => typeof v === 'string' && v in PRESETS;
const SLIDER_STEP = 0.01;
/** snap x to the slider's grid (log₁₀ steps of 0.01) so that a step's x and the slider agree */
function snap(p: CurvePreset, x: number): number {
  const v = Math.round(sliderOfX(p, clampX(p, x)) / SLIDER_STEP) * SLIDER_STEP;
  return clampX(p, xOfSlider(p, Number(v.toFixed(2))));
}

function fresh(p: CauchyCurveProps): State {
  const preset = isId(p.preset) ? p.preset : 'cos';
  const P = PRESETS[preset];
  return { preset, x: snap(P, p.x ?? P.x0), showC: p.showC ?? true };
}
const same = (a: State | null, b: State) => !!a && a.preset === b.preset && a.x === b.x && a.showC === b.showC;

/** a number for a readout: a typographic minus, about `sig` significant digits */
function num(v: number, sig = 6): string {
  if (!Number.isFinite(v)) return v > 0 ? '∞' : '−∞';
  if (v === 0) return '0';
  const d = Math.max(0, Math.min(10, sig - 1 - Math.floor(Math.log10(Math.abs(v)))));
  return Number(v.toFixed(d)).toString().replace(/^-/, '−');
}
/** LTR isolate for math inside Hebrew text */
const iso = (t: string) => `⁦${t}⁩`;
const aText = (P: CurvePreset) => (finite(P) ? iso(`x → ${num(P.a)}⁺`) : iso('x → ∞'));

function verdictText(P: CurvePreset, x: number, c: number | null): string {
  if (P.kind === 'none') {
    return `כאן ${iso(`f(1) = 2`)} ו-${iso(`g(1) = 2`)}: העקומה מתחילה בנקודה ${iso('(2, 2)')}, לא בראשית, וזו אינה צורה של אפס חלקי אפס. המשיק ב-c מקביל למיתר מ-${iso('(2, 2)')}, ששיפועו ${iso(num(chordSlope(P, x)))}, ולא לקרן מהראשית: הכלל לא חל.`;
  }
  if (P.kind === 'infinity') {
    return `אינסוף חלקי אינסוף. השיפוע של הקרן מהראשית, ${iso('f(x)/g(x)')}, מתקרב ל-1, ואילו שיפוע המשיק, ${iso('f′(x)/g′(x) = 1 + cos x')}, נע בין 0 ל-2 בלי גבול.`;
  }
  if (c === null) return '';
  return `המשיק ב-c מקביל לקרן מהראשית: ${iso(`f(x)/g(x) = f′(c)/g′(c)`)} (משפט קושי), עם ${iso(`${num(P.a)} < c < x`)}.`;
}

export default function CauchyCurve(props: CauchyCurveProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const stepState = useRef<State | null>(null);
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const has = (t: string) => !!props.tasks?.includes(t);

  const P = PRESETS[s.preset];
  const c = s.showC ? cauchyPoint(P, s.x) : null;
  const cAlways = cauchyPoint(P, s.x);

  /** the learner's own change: tasks tick here, never from a step */
  const userSet = (patch: Partial<State>) => {
    const preset = patch.preset ?? s.preset;
    const P2 = PRESETS[preset];
    const x = snap(P2, patch.x ?? (patch.preset ? P2.x0 : s.x));
    const next: State = { preset, x, showC: patch.showC ?? s.showC };
    setS(next);
    if (same(stepState.current, next)) return;
    const d = distance(P2, x);
    if (has('parallel') && preset === 'cos' && patch.x !== undefined && d < 0.1) markTask(`${props.id}:parallel`);
    if (has('squeeze-c') && P2.kind === 'zero' && patch.x !== undefined && d <= 0.01 + 1e-12) markTask(`${props.id}:squeeze-c`);
    if (has('not-indeterminate') && preset === 'notindet' && patch.x !== undefined && d <= 0.05 + 1e-12) markTask(`${props.id}:not-indeterminate`);
  };

  useEffect(
    () =>
      subscribeSteps(props.id, (st) => {
        setS((prev) => {
          const preset = isId(st.preset) ? st.preset : prev.preset;
          const P2 = PRESETS[preset];
          const x = snap(P2, typeof st.x === 'number' ? st.x : isId(st.preset) ? P2.x0 : prev.x);
          const next: State = { preset, x, showC: typeof st.showC === 'boolean' ? st.showC : prev.showC };
          stepState.current = next;
          return next;
        });
      }),
    [props.id],
  );

  const readoutText = () =>
    `${iso(`f(x)/g(x) = ${num(ratio(P, s.x))}`)}, ${iso(`f′(x)/g′(x) = ${num(derivRatio(P, s.x))}`)}` +
    (cAlways !== null ? `, ${iso(`c = ${num(cAlways)}`)}` : '');

  useEffect(() => {
    const id = setTimeout(() => setLive(`${iso(`x = ${num(s.x)}`)}. ${readoutText()}.`), 300);
    return () => clearTimeout(id);
  }, [s]);

  const draw = ({ ctx, view, palette: p }: FrameInfo) => {
    const narrow = view.w < 420;
    const strip = finite(P) ? 34 : 0;
    const box = insetBox({ x: 0, y: 0, w: view.w, h: view.h - strip }, { l: narrow ? 44 : 54, r: 14, t: 14, b: 40 });
    const plot = makePlot(box, { ...windowOf(P, s.x).x, label: 'g' }, { ...windowOf(P, s.x).y, label: 'f' });
    drawAxes(ctx, plot, p);
    drawScene(ctx, plot, p, P, s.x, c, s.showC);
    if (finite(P)) drawStrip(ctx, p, P, s.x, cAlways, { x: box.x, y: view.h - strip + 2, w: box.w, h: strip - 6 });
  };

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.3, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  const onKeyDown = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    userSet({ x: xOfSlider(P, sliderOfX(P, s.x) + d * (e.shiftKey ? 10 : 1) * SLIDER_STEP) });
  };

  const offered = (props.presets ?? []).filter((id) => IDS.includes(id));
  const vMin = Math.log10(P.lo);
  const vMax = Math.log10(P.hi);
  const label = `איור חי: העקומה שנקודותיה ${iso('(g(t), f(t))')}, עבור ${iso(`f(x) = ${P.fText}`)} ו-${iso(`g(x) = ${P.gText}`)}, ${aText(P)}. הקרן מהראשית אל הנקודה של x היא בשיפוע ${iso('f(x)/g(x)')}. ${verdictText(P, s.x, cAlways)} ${readoutText()}. במקלדת: חץ ימינה ושמאלה מזיז את x.`;

  return (
    <SimShell
      fig={props.id}
      label={label}
      canvasRef={canvasRef}
      aspect={1.3}
      live={live}
      tasks={tasks}
      onKeyDown={onKeyDown}
      onReset={() => {
        setS(fresh(props));
        stepState.current = null;
        setLive('האיור אופס.');
      }}
      readout={
        <>
          <span data-readout="fn">
            <b class="q">{iso(`f(x) = ${P.fText}`)}</b>, <b class="q">{iso(`g(x) = ${P.gText}`)}</b>, {aText(P)}
          </span>
          <span data-readout="x">
            <b class="q">{iso(`x = ${num(s.x)}`)}</b>
            {finite(P) ? <> (המרחק מ-a: {iso(num(s.x - P.a, 3))})</> : null}
          </span>
          <span data-readout="ratio">
            מנת הפונקציות: <b class="q">{iso(`f(x)/g(x) = ${num(ratio(P, s.x))}`)}</b>
          </span>
          <span data-readout="dratio">
            מנת הנגזרות: <b class="q">{iso(`f′(x)/g′(x) = ${num(derivRatio(P, s.x))}`)}</b>
          </span>
          <span data-readout="c">
            {cAlways !== null ? (
              <>
                נקודת קושי: <b class="q">{iso(`c = ${num(cAlways)}`)}</b>, ו-<b class="q">{iso(`${num(P.a)} < ${num(cAlways)} < ${num(s.x)}`)}</b>
              </>
            ) : (
              <>בגבול באינסוף אין קטע {iso('[a, x]')}, ולכן אין נקודת קושי: המשיק מצויר בנקודה של x עצמה.</>
            )}
          </span>
          <span data-readout="verdict">{verdictText(P, s.x, cAlways)}</span>
        </>
      }
      controls={
        <>
          {offered.length > 1 && (
            <div class="group" role="group" aria-label="הפונקציות">
              {offered.map((id) => (
                <Toggle key={id} label={<bdi dir="ltr">{PRESETS[id].name}</bdi>} on={s.preset === id} onChange={() => s.preset !== id && userSet({ preset: id })} />
              ))}
            </div>
          )}
          <Slider
            label="x"
            value={Number(sliderOfX(P, s.x).toFixed(2))}
            min={vMin}
            max={vMax}
            step={SLIDER_STEP}
            format={(v) => num(xOfSlider(P, v), 4)}
            onChange={(v) => userSet({ x: xOfSlider(P, v) })}
          />
          {finite(P) && (
            <div class="group">
              <Toggle label="נקודת קושי והמשיק בה" on={s.showC} onChange={(on) => userSet({ showC: on })} />
            </div>
          )}
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------ window */

interface Win {
  x: { min: number; max: number };
  y: { min: number; max: number };
}

/** the window: the piece of the curve with the parameter between a and a little past x, the origin, padded */
function windowOf(P: CurvePreset, x: number): Win {
  const pts = curvePoints(P, x, 60);
  const [g0, f0] = startPoint(P);
  const gs = [0, ...pts.map((q) => q[0])];
  const fs = [0, ...pts.map((q) => q[1])];
  if (finite(P)) {
    gs.push(g0);
    fs.push(f0);
  }
  const pad = (lo: number, hi: number): { min: number; max: number } => {
    const span = hi - lo || Math.abs(hi) || 1;
    return { min: lo - 0.08 * span, max: hi + 0.08 * span };
  };
  return { x: pad(Math.min(...gs), Math.max(...gs)), y: pad(Math.min(...fs), Math.max(...fs)) };
}

/** points (g(t), f(t)) for the parameter t from a (or 0 at ∞) to a little past x */
function curvePoints(P: CurvePreset, x: number, n: number): [number, number][] {
  const t0 = finite(P) ? P.a : 0;
  const t1 = finite(P) ? P.a + Math.min((x - P.a) * 1.25, P.hi) : x * 1.1;
  const out: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const t = t0 + ((t1 - t0) * i) / n;
    out.push([P.g(t), P.f(t)]);
  }
  return out;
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
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();
}
function square(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function tag(ctx: CanvasRenderingContext2D, p: Palette, text: string, x: number, y: number, color: string) {
  ctx.font = `600 12px ${p.fontUi}`;
  ctx.direction = 'ltr';
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText(text, x + 6, y - 5);
}

/** a line through the data point (gx, fy) with slope m in data units, clipped to the plot box */
function lineThrough(ctx: CanvasRenderingContext2D, plot: Plot, gx: number, fy: number, m: number, color: string, dash: number[], width: number) {
  const { box } = plot;
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  const x0 = plot.x.min;
  const x1 = plot.x.max;
  ctx.beginPath();
  ctx.moveTo(plot.px(x0), plot.py(fy + m * (x0 - gx)));
  ctx.lineTo(plot.px(x1), plot.py(fy + m * (x1 - gx)));
  ctx.stroke();
  ctx.restore();
}

function drawScene(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, P: CurvePreset, x: number, c: number | null, showC: boolean) {
  const { box } = plot;
  // the curve
  const pts = curvePoints(P, x, 400);
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
  ctx.strokeStyle = p.curve;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach(([gx, fy], i) => (i ? ctx.lineTo(plot.px(gx), plot.py(fy)) : ctx.moveTo(plot.px(gx), plot.py(fy))));
  ctx.stroke();
  ctx.restore();

  const gx = P.g(x);
  const fy = P.f(x);
  // the ray from the origin to P: slope f(x)/g(x)
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
  ctx.strokeStyle = p.eps;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(plot.px(0), plot.py(0));
  ctx.lineTo(plot.px(gx), plot.py(fy));
  ctx.stroke();
  ctx.restore();

  if (P.kind === 'none') {
    // the chord from the start point, which Cauchy's tangent is parallel to
    const [g0, f0] = startPoint(P);
    ctx.save();
    ctx.strokeStyle = p.ink2;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([2, 4]);
    ctx.beginPath();
    ctx.moveTo(plot.px(g0), plot.py(f0));
    ctx.lineTo(plot.px(gx), plot.py(fy));
    ctx.stroke();
    ctx.restore();
  }

  if (P.kind === 'infinity') {
    // no interval [a, x]: the tangent at P itself
    lineThrough(ctx, plot, gx, fy, P.dratio(x), p.delta, [8, 5], 1.8);
  } else if (showC && c !== null) {
    const gc = P.g(c);
    const fc = P.f(c);
    lineThrough(ctx, plot, gc, fc, P.dratio(c), p.delta, [8, 5], 1.8);
    dot(ctx, plot.px(gc), plot.py(fc), 5.5, p.pointIn);
    tag(ctx, p, 'C', plot.px(gc), plot.py(fc), p.ink);
  }

  // the origin, and the start point a when it is elsewhere
  square(ctx, plot.px(0), plot.py(0), 4, p.ink);
  tag(ctx, p, 'O', plot.px(0), plot.py(0) + 18, p.ink);
  if (P.kind === 'none') {
    const [g0, f0] = startPoint(P);
    square(ctx, plot.px(g0), plot.py(f0), 4.5, p.ink);
    tag(ctx, p, 't = 1', plot.px(g0), plot.py(f0), p.ink);
  }
  ring(ctx, plot.px(gx), plot.py(fy), 5.5, p.pointOut, p.paper);
  tag(ctx, p, 'P', plot.px(gx), plot.py(fy), p.ink);
}

/** the parameter line: a (square), c (filled dot), x (hollow circle), from a to a little past x */
function drawStrip(ctx: CanvasRenderingContext2D, p: Palette, P: CurvePreset, x: number, c: number | null, r: { x: number; y: number; w: number; h: number }) {
  const t0 = P.a;
  const t1 = P.a + (x - P.a) * 1.25;
  const px = (t: number) => r.x + ((t - t0) / (t1 - t0)) * r.w;
  const y = r.y + r.h / 2;
  ctx.save();
  ctx.strokeStyle = p.ink2;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(r.x, y);
  ctx.lineTo(r.x + r.w, y);
  ctx.stroke();
  square(ctx, px(t0), y, 4.5, p.ink);
  if (c !== null) dot(ctx, px(c), y, 5, p.pointIn);
  ring(ctx, px(x), y, 5, p.pointOut, p.paper);
  ctx.font = `600 12px ${p.fontUi}`;
  ctx.direction = 'ltr';
  ctx.fillStyle = p.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('a', px(t0), y + 7);
  if (c !== null) ctx.fillText('c', px(c), y + 7);
  ctx.fillText('x', px(x), y + 7);
  ctx.textAlign = 'right';
  ctx.fillStyle = p.ink2;
  ctx.fillText('t', r.x - 8, y - 6);
  ctx.restore();
}
