/**
 * DarbouxProbe: lesson 5.7's figure, מונוטוניות ומשפט דרבו. Two stacked panels share one x-axis: a function on top
 * and its derivative f′ below, both from exact formulas per preset.
 *   mode 'monotone': on the f′ panel the region between f′ and the axis is filled where f′ > 0 (solid) and hatched
 *     where f′ < 0; on the f panel the rising pieces of the graph are solid with a ↗ glyph and the falling pieces
 *     dashed with a ↘ glyph (shape, not only colour). The student sets two markers m₁, m₂; the readout states what
 *     the sign of f′ between them says about f (משפט 5.7.1, טענה 5.7.2).
 *   mode 'darboux': on the preset's interval [a, b] a target y strictly between f′(a) and f′(b) (a slider, or a drag
 *     on the f′ panel) is a horizontal line on the f′ panel; the top panel shows the auxiliary g(x) = f(x) − yx of
 *     the proof of משפט 5.7.4 with short tangent stubs at a and b (slopes f′(a) − y and f′(b) − y), and its minimum
 *     point c (filled), joined by a vertical line to the point (c, f′(c)) on the f′ panel, where f′(c) = y.
 * Mathematics: src/math/darboux.ts. The point c is found on a grid and refined; the caption says it is evidence.
 *
 * Use:   <Spread figure={DarbouxProbe} figureProps={{ mode: 'monotone', fn: 'cubic12', fns: ['cubic12', 'cube', 'x2sin', 'ineq'],
 *                                                     tasks: ['mark-decreasing', 'flat-cube', 'darboux-hit'] }}>
 *        <Step fig="fig-5-7a" set={{ mode: 'darboux', fn: 'cubic12', y: 0 }}>
 *
 * PROPS (all optional except `id`, which the .astro wrapper takes from the Spread)
 *   mode     'monotone' | 'darboux'. Default 'monotone'.
 *   fn       'cubic12' (x³ − 12x, window [−4, 4], Darboux interval [0, 3]) | 'cube' (x³, [−2, 2], [0, 2]) |
 *            'x2sin' (x² sin(1/x) with 0 at 0, [−0.2, 0.2], [−1/(2π), 1/(3π)]) | 'ineq' (ln(1 + x) − x + x²/2,
 *            [0, 3], [0, 3]). Default 'cubic12'.
 *   fns      the presets offered as chips (none or one: no chips).
 *   m1, m2   the markers of the monotone mode, snapped to the grid the readout prints (0.01; x2sin 0.0001), so the
 *            shown m and the shown f′(m) agree when recomputed.
 *   y        the target of the Darboux mode (snapped inside the open range between f′(a) and f′(b)).
 *   tasks    task ids below.
 * STEP KEYS   mode, fn, m1, m2, y (as the props). A step never ticks a task: what a step set is marked as not the
 *             student's (each marker and y carry an `own` flag that only the student's change sets).
 * CONTROLS    mode chips "מונוטוניות" / "משפט דרבו"; preset chips; sliders "הסמן m₁", "הסמן m₂" (monotone) or
 *             "היעד y" (darboux), all dir="ltr". Pointer: in monotone mode a drag moves the nearer marker; in
 *             darboux mode a drag on the lower panel sets y. Keyboard on the canvas: ← → move m₁ (Shift: m₂) in
 *             monotone mode; ↑ ↓ change y in darboux mode.
 *             Readouts: data-readout="fn" | "markers" | "between" | "flat" (monotone), "ends" | "y" | "c" (darboux).
 * TASKS (tick only on the student's own change)
 *   mark-decreasing  preset cubic12, mode monotone: the student's two markers within 0.02 of −2 and of 2.
 *   flat-cube        preset cube, mode monotone: the student placed a marker within 0.02 of 0; the readout "flat"
 *                    then says that x³ is still strictly increasing.
 *   darboux-hit      mode darboux, preset x2sin or cubic12: the student set y twice (two different values) and each
 *                    time the figure's c satisfied |f′(c) − y| < 0.01.
 * Nothing moves by itself, so there is no animation for motionAllowed() to gate; the canvas loop honours it.
 * Colours: f, g, f′ in --curve; f′ > 0 filled with a translucent --limit, f′ < 0 hatched in --eps; the markers and
 * the interval between them --delta; the target y --eps (dashed); the point c --point-in (filled); the tangent
 * stubs at a and b --limit; the ends (a, f′(a)), (b, f′(b)) --curve-2 squares.
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import {
  IDS,
  PRESETS,
  aux,
  darbouxPoint,
  endSlopes,
  isId,
  signBetween,
  snap,
  snapY,
  yRange,
  type DarbouxId,
  type DarbouxMode,
  type SignVerdict,
} from '~/math/darboux';
import { markTask } from '~/progress/store';
import { subscribeSteps } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { withAlpha } from './core/ink';
import { drawAxes, insetBox, makePlot, type Plot } from './core/plot';
import { iso } from './core/iso';
import { MathText } from './core/MathText';
import SimShell, { Slider, Toggle, type TaskDef } from './core/SimShell';

const TASK_LABEL: Record<string, string> = {
  'mark-decreasing': 'בפונקציה ⁦x³ − 12x⁩, הזיזו את שני הסמנים לקצות הקטע הסגור שבו היא יורדת (עד ⁦0.02⁩).',
  'flat-cube': 'בפונקציה ⁦x³⁩, הזיזו סמן לנקודה שבה הנגזרת מתאפסת (עד ⁦0.02⁩), וקראו מה האיור אומר שם על העלייה.',
  'darboux-hit': 'במצב "משפט דרבו", בפונקציה ⁦x³ − 12x⁩ או ⁦x² sin(1/x)⁩, בחרו שני ערכים שונים של y, ובדקו שבכל פעם ⁦f′(c) = y⁩.',
};

const HIT = 0.01;
const NEAR = 0.02;

interface State {
  mode: DarbouxMode;
  fn: DarbouxId;
  m: [number, number];
  /** which marker the student placed (a marker a step or a reset placed is not the student's) */
  own: [boolean, boolean];
  y: number;
  yOwn: boolean;
}

export interface DarbouxProbeProps {
  id: string;
  mode?: DarbouxMode;
  fn?: DarbouxId;
  fns?: DarbouxId[];
  m1?: number;
  m2?: number;
  y?: number;
  tasks?: string[];
}

/** decimals the readout prints for a marker */
const decimals = (fn: DarbouxId) => (fn === 'x2sin' ? 4 : 2);
/** the markers' grid: one unit of the last printed decimal (every window's ends lie on it) */
const markStep = (fn: DarbouxId) => 10 ** -decimals(fn);
const snapX = (fn: DarbouxId, x: number) => {
  const [lo, hi] = PRESETS[fn].x;
  return snap(x, lo, hi, Math.round((hi - lo) / markStep(fn)));
};
const midY = (fn: DarbouxId) => {
  const [lo, hi] = yRange(fn);
  return snapY(fn, (lo + hi) / 2);
};

function fresh(p: DarbouxProbeProps): State {
  const fn = isId(p.fn) ? p.fn : 'cubic12';
  const P = PRESETS[fn];
  return {
    mode: p.mode === 'darboux' ? 'darboux' : 'monotone',
    fn,
    m: [snapX(fn, p.m1 ?? P.markers[0]), snapX(fn, p.m2 ?? P.markers[1])],
    own: [false, false],
    y: typeof p.y === 'number' ? snapY(fn, p.y) : midY(fn),
    yOwn: false,
  };
}

/** a number for the readouts: a typographic minus, at most `d` decimals */
function num(v: number, d = 3): string {
  const r = Number(v.toFixed(d));
  return (Object.is(r, -0) ? 0 : r).toString().replace(/^-/, '−');
}

function betweenText(fn: DarbouxId, lo: number, hi: number, v: SignVerdict): string {
  const I = iso(`[${num(lo, decimals(fn))}, ${num(hi, decimals(fn))}]`);
  const zs = v.zeros.map((z) => iso(`x = ${num(z)}`)).join(', ');
  if (hi - lo < 1e-12) return 'שני הסמנים באותה נקודה: הזיזו אחד מהם.';
  switch (v.sign) {
    case 'pos':
      return `${v.sampled ? 'בדגימה, ' : ''}בכל הקטע הפתוח בין הסמנים ⁦f′ > 0⁩, ולכן f עולה ממש בקטע הסגור ${I} (טענה 5.7.2 (א)).`;
    case 'neg':
      return `${v.sampled ? 'בדגימה, ' : ''}בכל הקטע הפתוח בין הסמנים ⁦f′ < 0⁩, ולכן f יורדת ממש בקטע הסגור ${I} (טענה 5.7.2 (א)).`;
    case 'pos-isolated':
      return `בין הסמנים ⁦f′ ≥ 0⁩, והיא מתאפסת רק ב-${zs}: לכן f עולה ממש ב-${I} (טענה 5.7.2 (ב)).`;
    case 'neg-isolated':
      return `בין הסמנים ⁦f′ ≤ 0⁩, והיא מתאפסת רק ב-${zs}: לכן f יורדת ממש ב-${I} (טענה 5.7.2 (ב)).`;
    default:
      return `בין הסמנים f′ מקבלת ערכים חיוביים וגם שליליים${v.sampled ? ' (בדגימה)' : ''}: f אינה מונוטונית ב-${I} (משפט 5.7.1).`;
  }
}

export default function DarbouxProbe(props: DarbouxProbeProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const hits = useRef<Set<number>>(new Set());
  const active = useRef<0 | 1>(0);
  const dragging = useRef(false);
  const plots = useRef<{ top: Plot; bottom: Plot } | null>(null);
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const has = (t: string) => !!props.tasks?.includes(t);

  const P = PRESETS[s.fn];
  const [lo, hi] = s.m[0] <= s.m[1] ? s.m : [s.m[1], s.m[0]];
  const verdict = signBetween(s.fn, lo, hi);
  const [da, db] = endSlopes(s.fn);
  const point = s.mode === 'darboux' ? darbouxPoint(s.fn, s.y) : null;
  const hit = point !== null && Math.abs(point.dfc - s.y) < HIT;
  const flatAt = s.fn === 'cube' ? s.m.findIndex((x) => Math.abs(x) <= NEAR) : -1;

  /** The student's own change. Tasks tick here only. */
  const userSet = (patch: Partial<State>) => {
    const next: State = { ...s, ...patch };
    if (patch.fn !== undefined || patch.mode !== undefined) hits.current = new Set();
    setS(next);
    if (next.mode === 'monotone') {
      const near = (x: number, t: number) => Math.abs(x - t) <= NEAR;
      const [x1, x2] = next.m;
      const both = next.own[0] && next.own[1];
      if (has('mark-decreasing') && next.fn === 'cubic12' && both && ((near(x1, -2) && near(x2, 2)) || (near(x1, 2) && near(x2, -2)))) {
        markTask(`${props.id}:mark-decreasing`);
      }
      if (has('flat-cube') && next.fn === 'cube' && next.m.some((x, i) => next.own[i] && near(x, 0))) markTask(`${props.id}:flat-cube`);
    } else if (patch.y !== undefined && next.yOwn && (next.fn === 'x2sin' || next.fn === 'cubic12')) {
      const p = darbouxPoint(next.fn, next.y);
      if (Math.abs(p.dfc - next.y) < HIT) hits.current.add(next.y);
      if (has('darboux-hit') && hits.current.size >= 2) markTask(`${props.id}:darboux-hit`);
    }
  };

  const setMarker = (i: 0 | 1, x: number) => {
    active.current = i;
    const m: [number, number] = [s.m[0], s.m[1]];
    m[i] = snapX(s.fn, x);
    const own: [boolean, boolean] = [s.own[0], s.own[1]];
    own[i] = true;
    if (m[i] !== s.m[i] || !s.own[i]) userSet({ m, own });
  };
  const setY = (y: number) => {
    const v = snapY(s.fn, y);
    if (v !== s.y || !s.yOwn) userSet({ y: v, yOwn: true });
  };
  const pickFn = (fn: DarbouxId) => {
    const Q = PRESETS[fn];
    userSet({ fn, m: [snapX(fn, Q.markers[0]), snapX(fn, Q.markers[1])], own: [false, false], y: midY(fn), yOwn: false });
  };
  const pickMode = (mode: DarbouxMode) => userSet({ mode, own: [false, false], yOwn: false });

  useEffect(
    () =>
      subscribeSteps(props.id, (st) => {
        hits.current = new Set();
        setS((prev) => {
          const fn = isId(st.fn) ? st.fn : prev.fn;
          const Q = PRESETS[fn];
          const changed = fn !== prev.fn;
          const m1 = typeof st.m1 === 'number' ? st.m1 : changed ? Q.markers[0] : prev.m[0];
          const m2 = typeof st.m2 === 'number' ? st.m2 : changed ? Q.markers[1] : prev.m[1];
          return {
            mode: st.mode === 'darboux' || st.mode === 'monotone' ? st.mode : prev.mode,
            fn,
            m: [snapX(fn, m1), snapX(fn, m2)],
            own: [false, false],
            y: typeof st.y === 'number' ? snapY(fn, st.y) : changed ? midY(fn) : prev.y,
            yOwn: false,
          };
        });
      }),
    [props.id],
  );

  const liveText = () => {
    if (s.mode === 'monotone') return `${P.formula}. הסמנים ב-${iso(num(s.m[0], decimals(s.fn)))} וב-${iso(num(s.m[1], decimals(s.fn)))}. ${betweenText(s.fn, lo, hi, verdict)}`;
    if (!point) return '';
    return `${P.formula}, הקטע ${iso(`[${P.abText[0]}, ${P.abText[1]}]`)}, היעד ${iso(`y = ${num(s.y)}`)}. המינימום של g מתקבל ב-${iso(`c ≈ ${num(point.c, 4)}`)}, ושם ${iso(`f′(c) ≈ ${num(point.dfc, 4)}`)}.`;
  };
  useEffect(() => {
    const id = setTimeout(() => setLive(liveText()), 300);
    return () => clearTimeout(id);
  }, [s]);

  const draw = ({ ctx, view, palette: p }: FrameInfo) => {
    const narrow = view.w < 420;
    const gap = 30;
    const l = narrow ? 44 : 54;
    const topH = (view.h - gap - 40) * 0.5;
    const topBox = insetBox({ x: 0, y: 0, w: view.w, h: topH + 10 }, { l, r: 12, t: 10, b: 0 });
    const botBox = insetBox({ x: 0, y: topH + 10 + gap, w: view.w, h: view.h - topH - 10 - gap }, { l, r: 12, t: 0, b: 40 });
    const xAxis = { min: P.x[0], max: P.x[1] };
    let topRange = P.y;
    if (s.mode === 'darboux') topRange = gRange(s.fn, s.y);
    const top = makePlot(topBox, { ...xAxis }, { min: topRange[0], max: topRange[1], label: s.mode === 'darboux' ? 'g' : 'f' });
    const bottom = makePlot(botBox, { ...xAxis, label: 'x' }, { min: P.dy[0], max: P.dy[1], label: 'f′\u200e' }); // LRM: plot.ts draws axis names in an RTL run
    plots.current = { top, bottom };
    if (s.mode === 'monotone') {
      drawSignRegions(ctx, bottom, p, s.fn);
      drawAxes(ctx, top, p);
      drawAxes(ctx, bottom, p);
      drawZero(ctx, bottom, p);
      drawZero(ctx, top, p);
      drawMonotoneGraph(ctx, top, p, s.fn);
      drawCurveOf(ctx, bottom, p, P.df, P.x[0], P.x[1], s.fn === 'x2sin' ? 3000 : 600);
      drawMarkers(ctx, top, bottom, p, s);
    } else if (point) {
      drawAxes(ctx, top, p);
      drawAxes(ctx, bottom, p);
      drawZero(ctx, bottom, p);
      drawDarboux(ctx, top, bottom, p, s, point.c);
    }
  };

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.05, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  const xOf = (plot: Plot, e: PointerEvent) => plot.x.min + ((e.offsetX - plot.box.x) / plot.box.w) * (plot.x.max - plot.x.min);
  const yOf = (plot: Plot, e: PointerEvent) => plot.y.min + ((plot.box.y + plot.box.h - e.offsetY) / plot.box.h) * (plot.y.max - plot.y.min);
  const pointerTo = (e: PointerEvent, start: boolean) => {
    const pl = plots.current;
    if (!pl) return;
    if (s.mode === 'monotone') {
      const x = xOf(pl.bottom, e);
      if (start) active.current = Math.abs(x - s.m[0]) <= Math.abs(x - s.m[1]) ? 0 : 1;
      setMarker(active.current, x);
    } else if (e.offsetY >= pl.bottom.box.y - 10) {
      setY(yOf(pl.bottom, e));
    }
  };
  const onPointerDown = (e: PointerEvent) => {
    dragging.current = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    pointerTo(e, true);
  };
  const onPointerMove = (e: PointerEvent) => {
    if (dragging.current) pointerTo(e, false);
  };
  const onPointerUp = () => {
    dragging.current = false;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (s.mode === 'monotone') {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      const i = e.shiftKey ? 1 : 0;
      setMarker(i, s.m[i] + d * markStep(s.fn));
    } else {
      const d = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      const [ylo, yhi] = yRange(s.fn);
      setY(s.y + (d * (yhi - ylo)) / 1000);
    }
  };

  const offered = (props.fns ?? []).filter((id) => IDS.includes(id));
  const [ylo, yhi] = yRange(s.fn);
  const dec = decimals(s.fn);
  const flatText =
    flatAt >= 0
      ? `בסמן ${iso(`m${flatAt === 0 ? '₁' : '₂'} = ${num(s.m[flatAt], 2)}`)} הנגזרת ${iso(`f′ = ${num(P.df(s.m[flatAt]), 4)}`)} קרובה לאפס, וב-${iso('x = 0')} היא אפס. ובכל זאת ${iso('x³')} עולה ממש בכל הקטע: ${iso('f′ ≥ 0')}, והיא מתאפסת רק ב-${iso('x = 0')} (טענה 5.7.2 (ב)).`
      : '';
  const label =
    s.mode === 'monotone'
      ? `איור חי, שני לוחות עם ציר x משותף: למעלה הגרף של ${P.formula}, למטה הנגזרת ${P.dFormula}. בלוח התחתון השטח שבין הנגזרת לציר מלא היכן שהנגזרת חיובית ומקווקו באלכסון היכן שהיא שלילית; בלוח העליון חלקי הגרף העולים רציפים, והיורדים מקווקווים. ${betweenText(s.fn, lo, hi, verdict)} במקלדת: חץ ימינה ושמאלה מזיז את הסמן הראשון, ועם Shift את השני.`
      : `איור חי, שני לוחות עם ציר x משותף: למטה הנגזרת ${P.dFormula} והקו האופקי ${iso(`y = ${num(s.y)}`)}; למעלה פונקציית העזר ${iso('g(x) = f(x) − yx')} בקטע ${iso(`[${P.abText[0]}, ${P.abText[1]}]`)}, עם נקודת המינימום שלה c מסומנת בעיגול מלא וקו אנכי ממנה לנקודה ${iso('(c, f′(c))')} שבלוח התחתון. במקלדת: חץ למעלה ולמטה משנה את y.`;

  return (
    <SimShell
      fig={props.id}
      label={label}
      canvasRef={canvasRef}
      aspect={1.05}
      live={live}
      tasks={tasks}
      cursor={s.mode === 'monotone' ? 'ew-resize' : 'ns-resize'}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onReset={() => {
        setS(fresh(props));
        hits.current = new Set();
        setLive('האיור אופס.');
      }}
      readout={
        s.mode === 'monotone' ? (
          <>
            <span data-readout="fn">
              <b class="q">{iso(`f(x) = ${P.formula.split(',')[0]}`)}</b>, <b class="q">{iso(`f′(x) = ${P.dFormula.split(',')[0]}`)}</b>
            </span>
            <span data-readout="markers">
              <b class="q">{iso(`m₁ = ${num(s.m[0], dec)}`)}</b>, <b class="q">{iso(`f′(m₁) = ${num(P.df(s.m[0]), 3)}`)}</b>; <b class="q">{iso(`m₂ = ${num(s.m[1], dec)}`)}</b>,{' '}
              <b class="q">{iso(`f′(m₂) = ${num(P.df(s.m[1]), 3)}`)}</b>
            </span>
            <span data-readout="between">
              <MathText text={betweenText(s.fn, lo, hi, verdict)} />
            </span>
            {flatText && (
              <span data-readout="flat">
                <MathText text={flatText} />
              </span>
            )}
          </>
        ) : (
          point && (
            <>
              <span data-readout="ends">
                בקטע <b class="q">{iso(`[a, b] = [${P.abText[0]}, ${P.abText[1]}]`)}</b>: <b class="q">{iso(`f′(a) = ${num(da)}`)}</b>, <b class="q">{iso(`f′(b) = ${num(db)}`)}</b>
              </span>
              <span data-readout="y">
                היעד <b class="q">{iso(`y = ${num(s.y)}`)}</b>, ממש בין <b class="q">{iso(num(ylo))}</b> ל-<b class="q">{iso(num(yhi))}</b>
              </span>
              <span data-readout="c">
                ה{point.kind === 'min' ? 'מינימום' : 'מקסימום'} של <b class="q">{iso('g = f − yx')}</b> בקטע מתקבל ב-<b class="q">{iso(`c ≈ ${num(point.c, 4)}`)}</b> (חיפוש על רשת), ושם{' '}
                <b class="q">{iso(`f′(c) ≈ ${num(point.dfc, 4)}`)}</b>. <MathText text={hit ? `אכן ${iso('f′(c) = y')}, עד ${iso('0.01')}.` : `הבדיקה ${iso('|f′(c) − y| < 0.01')} נכשלה.`} />
              </span>
            </>
          )
        )
      }
      controls={
        <>
          <div class="group" role="group" aria-label="מצב">
            <Toggle label="מונוטוניות" on={s.mode === 'monotone'} onChange={() => s.mode !== 'monotone' && pickMode('monotone')} />
            <Toggle label="משפט דרבו" on={s.mode === 'darboux'} onChange={() => s.mode !== 'darboux' && pickMode('darboux')} />
          </div>
          {offered.length > 1 && (
            <div class="group" role="group" aria-label="הפונקציה">
              {offered.map((id) => (
                <Toggle key={id} label={PRESETS[id].name} on={s.fn === id} onChange={() => s.fn !== id && pickFn(id)} />
              ))}
            </div>
          )}
          {s.mode === 'monotone' ? (
            <>
              <Slider label="הסמן m₁" value={s.m[0]} min={P.x[0]} max={P.x[1]} step={markStep(s.fn)} format={(v) => num(v, dec)} onChange={(v) => setMarker(0, v)} />
              <Slider label="הסמן m₂" value={s.m[1]} min={P.x[0]} max={P.x[1]} step={markStep(s.fn)} format={(v) => num(v, dec)} onChange={(v) => setMarker(1, v)} />
            </>
          ) : (
            <Slider label="היעד y" value={s.y} min={ylo} max={yhi} step={(yhi - ylo) / 1000} format={(v) => num(v)} onChange={setY} />
          )}
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------ drawing */

/** The value range of g = f − yx on [a, b], padded, for the top panel of the Darboux mode. */
function gRange(fn: DarbouxId, y: number): [number, number] {
  const [a, b] = PRESETS[fn].ab;
  const { g } = aux(fn, y);
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i <= 400; i++) {
    const v = g(a + ((b - a) * i) / 400);
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  const pad = Math.max(hi - lo, 1e-6) * 0.15;
  return [lo - pad, hi + pad];
}

function clipTo(ctx: CanvasRenderingContext2D, plot: Plot) {
  const { box } = plot;
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
}

const clampY = (plot: Plot, v: number) => Math.max(plot.y.min - 1, Math.min(plot.y.max + 1, v));

function drawZero(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette) {
  if (plot.y.min > 0 || plot.y.max < 0) return;
  ctx.save();
  ctx.strokeStyle = p.ink2;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(plot.box.x, plot.py(0));
  ctx.lineTo(plot.box.x + plot.box.w, plot.py(0));
  ctx.stroke();
  ctx.restore();
}

function drawCurveOf(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, f: (x: number) => number, x0: number, x1: number, n: number, dash: number[] = []) {
  ctx.save();
  clipTo(ctx, plot);
  ctx.strokeStyle = p.curve;
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.setLineDash(dash);
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    const sx = plot.px(x);
    const sy = plot.py(clampY(plot, f(x)));
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.stroke();
  ctx.restore();
}

/** f′ > 0: the region between f′ and the axis filled; f′ < 0: the region hatched (shape as well as colour). */
function drawSignRegions(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, fn: DarbouxId) {
  const P = PRESETS[fn];
  const n = fn === 'x2sin' ? 3000 : 600;
  const region = (sign: 1 | -1) => {
    ctx.beginPath();
    ctx.moveTo(plot.px(P.x[0]), plot.py(0));
    for (let i = 0; i <= n; i++) {
      const x = P.x[0] + ((P.x[1] - P.x[0]) * i) / n;
      const v = P.df(x);
      ctx.lineTo(plot.px(x), plot.py(clampY(plot, sign > 0 ? Math.max(v, 0) : Math.min(v, 0))));
    }
    ctx.lineTo(plot.px(P.x[1]), plot.py(0));
    ctx.closePath();
  };
  const { box } = plot;
  ctx.save();
  clipTo(ctx, plot);
  region(1);
  ctx.fillStyle = withAlpha(p.limit, 0.28);
  ctx.fill();
  ctx.restore();
  ctx.save();
  clipTo(ctx, plot);
  region(-1);
  ctx.clip();
  ctx.strokeStyle = p.eps;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  for (let k = -box.h; k < box.w; k += 7) {
    ctx.moveTo(box.x + k, box.y + box.h);
    ctx.lineTo(box.x + k + box.h, box.y);
  }
  ctx.stroke();
  ctx.restore();
}

/** The graph of f: rising pieces solid, falling pieces dashed, with ↗ / ↘ over the wider pieces. */
function drawMonotoneGraph(ctx: CanvasRenderingContext2D, plot: Plot, p: Palette, fn: DarbouxId) {
  const P = PRESETS[fn];
  const n = fn === 'x2sin' ? 2400 : 600;
  const xs = Array.from({ length: n + 1 }, (_, i) => P.x[0] + ((P.x[1] - P.x[0]) * i) / n);
  // runs of segments with one sign of f′ at the segment's midpoint
  const runs: { from: number; to: number; up: boolean }[] = [];
  for (let i = 0; i < n; i++) {
    const up = P.df((xs[i] + xs[i + 1]) / 2) >= 0;
    const last = runs.at(-1);
    if (last && last.up === up) last.to = i + 1;
    else runs.push({ from: i, to: i + 1, up });
  }
  ctx.save();
  clipTo(ctx, plot);
  ctx.strokeStyle = p.curve;
  ctx.lineJoin = 'round';
  for (const r of runs) {
    ctx.lineWidth = r.up ? 2.4 : 2;
    ctx.setLineDash(r.up ? [] : [6, 4]);
    ctx.beginPath();
    for (let i = r.from; i <= r.to; i++) {
      const sx = plot.px(xs[i]);
      const sy = plot.py(clampY(plot, P.f(xs[i])));
      if (i === r.from) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.font = `600 15px ${p.fontUi}`;
  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillStyle = p.ink;
  for (const r of runs) {
    const w = plot.px(xs[r.to]) - plot.px(xs[r.from]);
    if (w < 40) continue;
    const mid = xs[Math.round((r.from + r.to) / 2)];
    // never higher than y + 30: the markers' names m₁, m₂ occupy the top 16 px of the panel
    const sy = Math.max(plot.box.y + 30, Math.min(plot.box.y + plot.box.h - 4, plot.py(P.f(mid)) - 8));
    ctx.fillText(r.up ? '↗' : '↘', plot.px(mid), sy);
  }
  ctx.restore();
}

/** The two markers: dashed verticals through both panels, the interval between them on the top axis, the points (m, f′(m)). */
function drawMarkers(ctx: CanvasRenderingContext2D, top: Plot, bottom: Plot, p: Palette, s: State) {
  const P = PRESETS[s.fn];
  const [x1, x2] = [top.px(Math.min(...s.m)), top.px(Math.max(...s.m))];
  ctx.save();
  ctx.fillStyle = p.deltaBand;
  ctx.fillRect(x1, top.box.y + top.box.h - 6, x2 - x1, 6);
  ctx.strokeStyle = p.delta;
  ctx.lineWidth = 1.4;
  ctx.setLineDash([4, 4]);
  s.m.forEach((m) => {
    const x = top.px(m);
    ctx.beginPath();
    ctx.moveTo(x, top.box.y);
    ctx.lineTo(x, bottom.box.y + bottom.box.h);
    ctx.stroke();
  });
  ctx.setLineDash([]);
  ctx.font = `600 12px ${p.fontUi}`;
  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  s.m.forEach((m, i) => {
    const x = bottom.px(m);
    const yb = bottom.box.y + bottom.box.h;
    // a handle on the lower axis
    ctx.fillStyle = p.delta;
    ctx.beginPath();
    ctx.moveTo(x, yb - 9);
    ctx.lineTo(x - 6, yb);
    ctx.lineTo(x + 6, yb);
    ctx.closePath();
    ctx.fill();
    ctx.fillText(i === 0 ? 'm₁' : 'm₂', x, top.box.y + 2);
    const v = P.df(m);
    if (v >= bottom.y.min && v <= bottom.y.max) {
      ctx.beginPath();
      ctx.arc(x, bottom.py(v), 4.5, 0, 2 * Math.PI);
      ctx.fill();
    }
  });
  ctx.restore();
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
}

/** a short tangent stub of slope m through (x, y), about `len` pixels long, drawn toward the inside of [a, b] */
function stub(ctx: CanvasRenderingContext2D, plot: Plot, x: number, y: number, m: number, dir: 1 | -1, len = 34) {
  const sx = plot.box.w / (plot.x.max - plot.x.min);
  const sy = plot.box.h / (plot.y.max - plot.y.min);
  const dx = 1;
  const dy = -m * (sy / sx);
  const k = len / Math.hypot(dx, dy);
  ctx.beginPath();
  ctx.moveTo(plot.px(x), plot.py(y));
  ctx.lineTo(plot.px(x) + dir * dx * k, plot.py(y) + dir * dy * k);
  ctx.stroke();
}

function drawDarboux(ctx: CanvasRenderingContext2D, top: Plot, bottom: Plot, p: Palette, s: State, c: number) {
  const P = PRESETS[s.fn];
  const [a, b] = P.ab;
  const { g } = aux(s.fn, s.y);
  const [da, db] = endSlopes(s.fn);
  // the interval [a, b]: dotted verticals through both panels
  ctx.save();
  ctx.strokeStyle = p.ink3;
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 4]);
  for (const x of [a, b]) {
    ctx.beginPath();
    ctx.moveTo(top.px(x), top.box.y);
    ctx.lineTo(top.px(x), bottom.box.y + bottom.box.h);
    ctx.stroke();
  }
  ctx.restore();
  // f′ on the whole window, the target line y, the ends (a, f′(a)), (b, f′(b)) as squares
  drawCurveOf(ctx, bottom, p, P.df, P.x[0], P.x[1], s.fn === 'x2sin' ? 3000 : 600);
  ctx.save();
  clipTo(ctx, bottom);
  ctx.strokeStyle = p.eps;
  ctx.lineWidth = 1.8;
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  ctx.moveTo(bottom.box.x, bottom.py(s.y));
  ctx.lineTo(bottom.box.x + bottom.box.w, bottom.py(s.y));
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.font = `600 12px ${p.fontUi}`;
  ctx.direction = 'ltr';
  ctx.fillStyle = p.eps;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.fillText('y', bottom.box.x + bottom.box.w - 4, bottom.py(s.y) - 3);
  ctx.strokeStyle = p.curve2;
  ctx.lineWidth = 2;
  for (const [x, v] of [
    [a, da],
    [b, db],
  ] as const) {
    ctx.strokeRect(bottom.px(x) - 5, bottom.py(v) - 5, 10, 10);
  }
  ctx.restore();
  // g on [a, b], its end points and the tangent stubs there
  drawCurveOf(ctx, top, p, g, a, b, s.fn === 'x2sin' ? 2400 : 500);
  ctx.save();
  dot(ctx, top.px(a), top.py(g(a)), 4, p.curve);
  dot(ctx, top.px(b), top.py(g(b)), 4, p.curve);
  ctx.strokeStyle = p.limit;
  ctx.lineWidth = 2.2;
  stub(ctx, top, a, g(a), da - s.y, 1);
  stub(ctx, top, b, g(b), db - s.y, -1);
  ctx.restore();
  // c: the minimum of g (filled), a vertical down to (c, f′(c)) (filled)
  const gc = g(c);
  const v = P.df(c);
  ctx.save();
  ctx.strokeStyle = p.pointIn;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(top.px(c), top.py(gc));
  ctx.lineTo(bottom.px(c), bottom.py(clampY(bottom, v)));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = p.paper;
  ctx.lineWidth = 2;
  for (const [pl, yy] of [
    [top, gc],
    [bottom, v],
  ] as const) {
    ctx.beginPath();
    ctx.arc(pl.px(c), pl.py(yy), 6.5, 0, 2 * Math.PI);
    ctx.stroke();
    dot(ctx, pl.px(c), pl.py(yy), 6, p.pointIn);
  }
  ctx.font = `600 12px ${p.fontUi}`;
  ctx.direction = 'ltr';
  ctx.fillStyle = p.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('c', top.px(c), top.py(gc) + 9);
  ctx.restore();
}
