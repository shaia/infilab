/**
 * MeanValue: the shared live figure of lessons 5.5 (Rolle) and 5.6 (Lagrange, Cauchy). The graph of f on [a, b] with
 * the line the theorem compares against (Rolle: y = f(a); Lagrange: the chord), or the parametric curve
 * t ↦ (g(t), f(t)) with its chord (Cauchy); a probe point c that the student moves, the tangent there, and, on
 * demand, the points c that the theorem promises. The probe is a hollow ring while the tangent is not parallel to the
 * line, and a filled disc with a check mark when it is (shape, not only colour).
 *
 * Every number comes from src/math/meanvalue.ts (via ./meanvalue/model.ts): f, f′ and the c's are exact formulas, and
 * "parallel" is decided with a tolerance. The search is evidence; the proof is the theorem, and the caption says so.
 *
 * Use:   <Spread figure={MeanValue} figureProps={{ mode: 'rolle', fn: 'cubic', fns: ['cubic', 'sin', 'abs', 'jump', 'tilt'],
 *                                                  tasks: ['rolle-find', 'rolle-break'] }}>
 *        <Step fig="fig-5-5a" set={{ fn: 'abs', c: -0.5, showC: false }}>
 *
 * ---------------------------------------------------------------------------------------------------------------
 * PROPS (all optional except `id`, which the .astro wrapper takes from the Spread)
 *   id      figure id (task ids are stored as `${id}:${task}`)
 *   mode    'rolle' | 'lagrange' | 'cauchy'. Default 'lagrange'.
 *   fn      the preset (below). One that does not fit the mode is replaced by the first of `fns` that does, else the
 *           mode's default: rolle 'cubic', lagrange 'cube', cauchy 'sqcube'.
 *   fns     the presets offered as chips; only those that fit the current mode are shown (none or one: no chips).
 *   c       the probe point, snapped to the grid c = k/1000 strictly inside (a, b). Default: a + 0.3(b − a), snapped.
 *   a, b    the endpoints. Only `log` moves an end: b ∈ [0.5, 5], step 0.01, default 2. `a` is fixed in every preset
 *           (the key is accepted and ignored).
 *   showC   show the theorem's points c (closed form, src/math/meanvalue.ts) as filled diamonds with a short tangent,
 *           and the readouts "cs" (the c's, or why there is none) and "hyp" (the hypotheses checked). Default false.
 *   tasks   task ids (below), listed under the figure with check marks.
 *
 * STEP-SETTABLE KEYS (<Step fig set={{…}}>): mode, fn, c, b, showC (a is ignored). A new mode keeps the preset if it
 * fits, else takes the first fitting one of `fns`; naming another preset or mode resets c and b to the preset's start
 * unless the same step gives them. Unknown keys and values that do not fit are ignored. A step never ticks a task.
 *
 * CONTROLS, in this order: preset chips (group aria-label "הפונקציה", in cauchy "זוג הפונקציות"); the slider
 * "c: הנקודה הנבדקת" (cauchy: "c: ערך הפרמטר t"), range = the grid inside (a, b), step 0.001; on `log` the slider
 * "b: הקצה הימני" [0.5, 5] step 0.01; the toggle "הראו את הנקודות c של המשפט". Reset "איפוס" (↺) restores the
 * props' state and forgets the sweep and the b-chain. Keyboard on the canvas: ← → move c by 0.01 (Shift: 0.001);
 * ↑ ↓ move b on `log` by 0.05 (Shift: 0.01). A click or drag on the canvas moves c (cauchy: to the nearest point
 * of the curve).
 * Readouts carry data-readout =
 *   "formula"  the preset's formula and interval (KaTeX)
 *   "ends"     f(a), f(b) (cauchy: f(a), f(b), g(a), g(b))
 *   "slope"    lagrange: the chord's slope (f(b) − f(a))/(b − a)
 *   "probe"    c and f(c) (cauchy: c and the point (g(c), f(c)))
 *   "deriv"    graph modes: f′(c), or "לא גזירה" where f is not differentiable at c (no tangent is drawn)
 *   "lhs", "rhs"  cauchy: (f(b) − f(a))·g′(c) and (g(b) − g(a))·f′(c)
 *   "verdict"  parallel: starts with "נמצאה c" and contains "מקביל"; otherwise contains neither
 *   "sweep"    on abs, jump, tilt, abs2: how many of the five fifths of (a, b) the student's probe visited; when all
 *              five: "…אין c כזו…"
 *   "cs", "hyp"  with showC (above)
 *
 * MODES (the probe is "parallel" when |f′(c) − target| < 0.005, in cauchy when the two sides agree to a relative 0.005,
 * and in both cases the probe is within 0.01 of one of the theorem's c's: where f′ is flat the slope test alone would
 * accept c up to 0.07 away (√x), and the check mark must never show where the tasks would refuse)
 *   rolle     target 0: the dashed line y = f(a) across the plot.
 *   lagrange  target the chord's slope: the dashed chord from (a, f(a)) to (b, f(b)).
 *   cauchy    the curve t ↦ (g(t), f(t)), t ∈ [a, b], its dashed chord, the tangent direction (g′(c), f′(c)).
 *   Endpoints of the graph are filled dots; a one-sided limit that is not a value is a hollow dot (jump: (1, 1)).
 *   The tangent is drawn in --limit; the graph in --curve; the probe's guide in --curve-2; the theorem's c's as
 *   --limit diamonds.
 *
 * PRESETS (id: f on [a, b]; the theorem's c's)
 *   rolle     cubic  x³ − 3x on [−√3, √3]; c = ±1 · sin  sin x on [0, π]; c = π/2 · abs  |x| on [−1, 1]; none (not
 *             differentiable at 0) · jump  x on [0, 1), f(1) = 0; none (not continuous at 1) · tilt  x on [0, 1];
 *             none (f(0) ≠ f(1))
 *   lagrange  cube  x³ on [0, 2], slope 4; c = 2/√3 · sqrt  √x on [1, 4], slope 1/3; c = 9/4 · exp  eˣ on [0, 1],
 *             slope e − 1; c = ln(e − 1) · abs2  |x| on [−1, 2], slope 1/3; none · log  ln(1 + x) on [0, b], b ∈
 *             [0.5, 5]; c = b/ln(1 + b) − 1
 *   cauchy    sqcube  f = t², g = t³ on [1, 2]; c = 14/9 (Lagrange alone: 3/2 for f, √(7/3) for g) · circle  f = sin,
 *             g = cos on [0, π/2]; c = π/4 (alone: arccos(2/π) for f, arcsin(2/π) for g)
 *   Chip labels: cubic "x³ − 3x", sin "sin x", abs "|x|", jump "קפיצה", tilt "ישר עולה", cube "x³", sqrt "√x",
 *   exp "eˣ", abs2 "|x|", log "ln(1 + x)", sqcube "f = t², g = t³", circle "f = sin t, g = cos t" (math labels are
 *   wrapped in U+2066 … U+2069).
 *
 * TASKS (ticked only by the student's own move of the probe or of b; never by a text step, never in the exact state
 * the last text step produced, never by picking a preset)
 *   rolle-find   rolle, cubic: the student moved the probe to within 0.01 of a c (±1).
 *   rolle-break  rolle, abs or jump: the student's probe visited all five fifths of (a, b) on that preset (the count
 *                restarts on another preset); the figure then reports in "sweep" that there is no c.
 *   mvt-find     lagrange, cube: the student moved the probe to within 0.01 of 2/√3.
 *   mvt-abs      lagrange, abs2: as rolle-break.
 *   mvt-move     lagrange, log: twice, the student changed b and then moved the probe to within 0.02 of
 *                c(b) = b/ln(1 + b) − 1 for that b (two different values of b).
 *   cauchy-find  cauchy, sqcube: the student moved the probe to within 0.01 of 14/9.
 *
 * Nothing moves by itself, so there is no animation for motionAllowed() to gate; the canvas loop honours it. The
 * figure reads no browser state of its own (SimShell reads the saved tasks after mount).
 * ---------------------------------------------------------------------------------------------------------------
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import {
  PRESETS,
  cauchySides,
  endsEqual,
  fitsMode,
  probe,
  probeRange,
  snapB,
  snapC,
  type CurvePreset,
  type GraphPreset,
  type MvId,
} from '~/math/meanvalue';
import { markTask } from '~/progress/store';
import { subscribeSteps } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo } from './core/canvas';
import type { Plot } from './core/plot';
import { iso } from './core/iso';
import { MathText } from './core/MathText';
import SimShell, { Slider, Toggle, type TaskDef } from './core/SimShell';
import { drawMeanValue, num } from './meanvalue/draw';
import {
  SWEEP,
  TASK_LABEL,
  applyStep,
  fresh,
  newTaskContext,
  onPick,
  onStep,
  tasksFor,
  withFn,
  type MeanValueProps,
  type MvState,
} from './meanvalue/model';

export type { MeanValueProps } from './meanvalue/model';

const bText = (P: GraphPreset | CurvePreset, b: number) => (P.bRange ? num(b) : P.bText);

/** the verdict at the probe, as text (also the end of the live line) */
function verdictText(s: MvState): string {
  const P = PRESETS[s.fn];
  const info = probe(s.fn, s.a, s.b, s.c);
  if (P.kind === 'curve') {
    const sd = cauchySides(P, s.a, s.b, s.c);
    const diff = num(Math.abs(sd.lhs - sd.rhs));
    return info.parallel
      ? `נמצאה c: שני האגפים שווים בקירוב (הפרש ${iso(diff)}), והמשיק לעקום מקביל למיתר.`
      : `שני האגפים שונים (הפרש ${iso(diff)}): המשיק לעקום אינו בכיוון המיתר.`;
  }
  if (info.d === null) return `f לא גזירה ב-${iso(`c = ${num(s.c)}`)}: אין משיק בנקודה הזו.`;
  if (P.mode === 'rolle') {
    return info.parallel
      ? `נמצאה c: ${iso(`f′(c) ≈ 0`)}, המשיק אופקי, מקביל לקו ${iso('y = f(a)')}.`
      : `${iso(`f′(c) = ${num(info.d)} ≠ 0`)}: המשיק נוטה.`;
  }
  const m = num(info.target);
  if (info.parallel) return `נמצאה c: ${iso(`f′(c) ≈ ${m}`)}, המשיק מקביל למיתר.`;
  return `${iso(`f′(c) = ${num(info.d)}`)}, ושיפוע המיתר ${iso(m)}: שיפוע המשיק ${info.d < info.target ? 'קטן' : 'גדול'} משיפוע המיתר.`;
}

function describe(s: MvState): string {
  const P = PRESETS[s.fn];
  const where = P.kind === 'curve' ? `t = ${num(s.c)}` : `c = ${num(s.c)}`;
  return `${P.formula.replace('[0, b]', `[0, ${num(s.b)}]`)}. ${where}. ${verdictText(s)}`;
}

export default function MeanValue(props: MeanValueProps) {
  const [s, setS] = useState<MvState>(() => fresh(props));
  const [live, setLive] = useState('');
  const ctx = useRef(newTaskContext(props.tasks ?? []));
  const plotRef = useRef<Plot | null>(null);
  const dragging = useRef(false);
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));

  const P = PRESETS[s.fn];
  const info = probe(s.fn, s.a, s.b, s.c);
  const [cLo, cHi] = probeRange(s.a, s.b);

  /** The student's own change: the only path that can tick a task (meanvalue/model.ts, `tasksFor`). */
  const userSet = (patch: { c?: number; b?: number; showC?: boolean }) => {
    const b = patch.b !== undefined ? snapB(s.fn, patch.b) : s.b;
    const c = snapC(s.a, b, patch.c ?? s.c);
    const next: MvState = { ...s, b, c, showC: patch.showC ?? s.showC };
    if (next.b === s.b && next.c === s.c && next.showC === s.showC) return;
    setS(next);
    for (const t of tasksFor(s, next, ctx.current)) markTask(`${props.id}:${t}`);
  };

  const pickFn = (fn: MvId) => {
    if (fn === s.fn) return;
    const next = withFn(s.mode, fn, s.showC);
    onPick(ctx.current, next);
    setS(next);
  };

  useEffect(
    () =>
      subscribeSteps(props.id, (st) => {
        setS((prev) => {
          const next = applyStep(prev, st, props);
          onStep(ctx.current, next);
          return next;
        });
      }),
    [props.id],
  );

  useEffect(() => {
    const id = setTimeout(() => setLive(describe(s)), 300);
    return () => clearTimeout(id);
  }, [s]);

  const draw = ({ ctx: c, view, palette }: FrameInfo) => {
    plotRef.current = drawMeanValue(c, view, palette, s);
  };
  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.4, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  const cFromPointer = (e: PointerEvent): number | null => {
    const plot = plotRef.current;
    if (!plot) return null;
    if (P.kind === 'graph') return plot.x.min + ((e.offsetX - plot.box.x) / plot.box.w) * (plot.x.max - plot.x.min);
    let best = s.c;
    let bestD = Infinity;
    const n = 600;
    for (let i = 0; i <= n; i++) {
      const t = s.a + ((s.b - s.a) * i) / n;
      const d = Math.hypot(plot.px(P.g(t)) - e.offsetX, plot.py(P.f(t)) - e.offsetY);
      if (d < bestD) [best, bestD] = [t, d];
    }
    return best;
  };
  const onPointerDown = (e: PointerEvent) => {
    const c = cFromPointer(e);
    if (c === null) return;
    dragging.current = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    userSet({ c });
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!dragging.current) return;
    const c = cFromPointer(e);
    if (c !== null) userSet({ c });
  };
  const onPointerUp = () => {
    dragging.current = false;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      userSet({ c: s.c + (e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 0.001 : 0.01) });
    } else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && P.bRange) {
      e.preventDefault();
      userSet({ b: s.b + (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 0.01 : 0.05) });
    }
  };

  const offered = (props.fns ?? []).filter((id) => id in PRESETS && fitsMode(id, s.mode));
  const formulaHtml = props.formulas?.[s.fn];
  const sweepOn = SWEEP[s.fn] !== undefined;
  const visited = ctx.current.binsFn === s.fn ? ctx.current.bins.size : 0;
  const bb = bText(P, s.b);

  const hypLine = () => {
    if (P.kind === 'curve') {
      return (
        <>
          f ו-g רציפות ב-<b class="q">{iso('[a, b]')}</b> וגזירות ב-<b class="q">{iso('(a, b)')}</b>: כן. <b class="q">{iso("g′(t) ≠ 0")}</b> בכל{' '}
          <b class="q">{iso('(a, b)')}</b>: כן, ולכן מותר לחלק:{' '}
          <span class="ltr">
            <b class="q">(f(b) − f(a))/(g(b) − g(a))</b> <b class="q">= f′(c)/g′(c)</b>
          </span>
          .
        </>
      );
    }
    const yes = (ok: boolean) => (ok ? 'כן ✓' : 'לא ✗');
    return (
      <>
        רציפה ב-<b class="q">{iso(`[${P.aText}, ${bb}]`)}</b>: {yes(P.continuous)}. גזירה ב-<b class="q">{iso(`(${P.aText}, ${bb})`)}</b>: {yes(P.differentiable)}.
        {P.mode === 'rolle' && (
          <>
            {' '}
            <b class="q">{iso('f(a) = f(b)')}</b>: {yes(endsEqual(P, s.a, s.b))}.
          </>
        )}
        {P.why && <> ההנחה שאינה מתקיימת: <MathText text={P.why} />.</>}
      </>
    );
  };

  const sweepLine = () => {
    const what = P.mode === 'rolle' ? 'המשיק אופקי' : 'המשיק מקביל למיתר';
    if (visited < 5) return <>חלקי הקטע שבדקתם: <b class="q">{iso(`${visited}`)}</b> מתוך <b class="q">{iso('5')}</b>.</>;
    return (
      <>
        בדקתם את כל חמשת החלקים של הקטע, ובאף נקודה {what}: על הפונקציה הזו אין c כזו. איזו הנחה של המשפט אינה מתקיימת?
      </>
    );
  };

  const readout = () => {
    if (P.kind === 'curve') {
      const sd = cauchySides(P, s.a, s.b, s.c);
      return (
        <>
          {formulaHtml ? <span data-readout="formula" class="ltr" style={{ maxWidth: '100%', overflowX: 'auto' }} dangerouslySetInnerHTML={{ __html: formulaHtml }} /> : <span data-readout="formula"><MathText text={P.formula} /></span>}
          <span data-readout="ends">
            בקצוות: <b class="q">{iso(`f(${P.aText}) = ${num(P.f(s.a))}, f(${P.bText}) = ${num(P.f(s.b))}`)}</b>,{' '}
            <b class="q">{iso(`g(${P.aText}) = ${num(P.g(s.a))}, g(${P.bText}) = ${num(P.g(s.b))}`)}</b>
          </span>
          <span data-readout="probe">
            <b class="q">{iso(`c = ${num(s.c, 3)}`)}</b>, הנקודה <b class="q">{iso(`(g(c), f(c)) = (${num(P.g(s.c))}, ${num(P.f(s.c))})`)}</b>
          </span>
          <span data-readout="lhs">
            אגף שמאל:{' '}
            <span class="ltr">
              <b class="q">(f(b) − f(a))·g′(c)</b> <b class="q">= {num(sd.dF)} · {num(sd.dg)} = {num(sd.lhs)}</b>
            </span>
          </span>
          <span data-readout="rhs">
            אגף ימין:{' '}
            <span class="ltr">
              <b class="q">(g(b) − g(a))·f′(c)</b> <b class="q">= {num(sd.dG)} · {num(sd.df)} = {num(sd.rhs)}</b>
            </span>
          </span>
          <span data-readout="verdict"><MathText text={verdictText(s)} /></span>
          {s.showC && (
            <span data-readout="cs">
              הנקודה של משפט קושי: <b class="q">{iso(P.csText(s.a, s.b))}</b>. לגרנז' לכל פונקציה לחוד נותן נקודות אחרות: <MathText text={P.lagText} />.
            </span>
          )}
          {s.showC && <span data-readout="hyp">{hypLine()}</span>}
        </>
      );
    }
    return (
      <>
        {formulaHtml ? <span data-readout="formula" class="ltr" style={{ maxWidth: '100%', overflowX: 'auto' }} dangerouslySetInnerHTML={{ __html: formulaHtml }} /> : <span data-readout="formula"><MathText text={P.formula} /></span>}
        <span data-readout="ends">
          בקצוות: <b class="q">{iso(`f(${P.aText}) = ${num(P.f(s.a))},  f(${bb}) = ${num(P.f(s.b))}`)}</b>
        </span>
        {P.mode === 'lagrange' && (
          <span data-readout="slope">
            שיפוע המיתר: <b class="q">{iso(`(f(b) − f(a))/(b − a) = ${num(info.target)}`)}</b>
          </span>
        )}
        <span data-readout="probe">
          <b class="q">{iso(`c = ${num(s.c, 3)},  f(c) = ${num(P.f(s.c))}`)}</b>
        </span>
        <span data-readout="deriv">
          {info.d === null ? (
            <>
              <b class="q">{iso(`f′(${num(s.c, 3)})`)}</b>: לא גזירה, אין משיק בנקודה הזו.
            </>
          ) : (
            <b class="q">{iso(`f′(c) = ${num(info.d)}`)}</b>
          )}
        </span>
        <span data-readout="verdict"><MathText text={verdictText(s)} /></span>
        {sweepOn && <span data-readout="sweep">{sweepLine()}</span>}
        {s.showC && (
          <span data-readout="cs">
            {P.cs(s.a, s.b).length > 0 ? (
              <>
                הנקודות של המשפט: <b class="q">{iso(P.csText(s.a, s.b))}</b> (מעוינים ירוקים).
              </>
            ) : (
              <MathText text={P.csText(s.a, s.b)} />
            )}
          </span>
        )}
        {s.showC && <span data-readout="hyp">{hypLine()}</span>}
      </>
    );
  };

  const label = (() => {
    const pic =
      P.kind === 'curve'
        ? `העקום של הנקודות ${iso('(g(t), f(t))')} עבור ${P.formula}, המיתר בין קצותיו בקו מקווקו, והמשיק לעקום בנקודה שבה ${iso('t = c')}`
        : P.mode === 'rolle'
          ? `הגרף של ${P.formula}, הקו האופקי ${iso('y = f(a)')} בקו מקווקו, והמשיק לגרף בנקודה c`
          : `הגרף של ${P.formula}, המיתר בין הקצוות בקו מקווקו, והמשיק לגרף בנקודה c`;
    const keys = `במקלדת: חץ ימינה ושמאלה מזיז את c${P.bRange ? ', חץ למעלה ולמטה מזיז את b' : ''}; אפשר גם לגרור על האיור.`;
    return `איור חי: ${pic}. כשהמשיק מקביל, הנקודה הופכת לעיגול מלא עם סימן וי; אחרת היא טבעת ריקה. ${describe(s)} ${keys} החיפוש בציור הוא עדות, לא הוכחה.`;
  })();

  return (
    <SimShell
      fig={props.id}
      label={label}
      canvasRef={canvasRef}
      aspect={1.4}
      live={live}
      tasks={tasks}
      cursor="ew-resize"
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onReset={() => {
        setS(fresh(props));
        ctx.current = newTaskContext(props.tasks ?? []);
        setLive('האיור אופס.');
      }}
      readout={readout()}
      controls={
        <>
          {offered.length > 1 && (
            <div class="group" role="group" aria-label={s.mode === 'cauchy' ? 'זוג הפונקציות' : 'הפונקציה'}>
              {offered.map((id) => (
                <Toggle key={id} label={PRESETS[id].name} on={s.fn === id} onChange={() => pickFn(id)} />
              ))}
            </div>
          )}
          <Slider
            label={P.kind === 'curve' ? 'c: ערך הפרמטר t' : 'c: הנקודה הנבדקת'}
            value={s.c}
            min={cLo}
            max={cHi}
            step={0.001}
            format={(v) => num(v, 3)}
            onChange={(v) => userSet({ c: v })}
          />
          {P.bRange && (
            <Slider label="b: הקצה הימני" value={s.b} min={P.bRange[0]} max={P.bRange[1]} step={P.bRange[2]} format={(v) => num(v, 2)} onChange={(v) => userSet({ b: v })} />
          )}
          <div class="group">
            <Toggle label="הראו את הנקודות c של המשפט" on={s.showC} onChange={(on) => userSet({ showC: on })} />
          </div>
        </>
      }
    />
  );
}
