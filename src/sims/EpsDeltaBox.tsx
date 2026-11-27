/**
 * EpsDeltaBox: the shared live figure of lessons 3.3, 3.5 and 3.6. The graph of f near a point a (or far out, at
 * ±∞), and per mode what the definition asks of it: the ε-band around L and the punctured δ-strip around a, whose
 * rectangle the graph must stay inside (3.3.2); the same for a squeeze of three functions (3.5.5), for one side
 * (3.6.1), for a ray x > K (3.6.4), or a level M the graph must pass (3.6.7). Graph points the definition checks
 * that fail are hollow rings (shape, not only colour).
 *
 * Every number comes from src/math/epsdelta.ts (via ./epsdelta/model.ts). "δ fits" is checked on a fine **sample**
 * of the strip plus the preset's critical points: the figure gathers evidence for a proof's δ; it proves nothing,
 * and the caption must say so.
 *
 * Use:   <Spread figure={EpsDeltaBox} figureProps={{ mode: 'limit', fn: 'sq3', fns: ['lin', 'sq3', 'hole'], eps: 0.1,
 *                                                     delta: 0.5, tasks: ['fit-delta', 'largest-delta'] }}>
 *        <Step fig="fig-3-3a" set={{ fn: 'sq3', eps: 0.1, delta: 0.0166 }}>
 *
 * ---------------------------------------------------------------------------------------------------------------
 * PROPS (all optional except `id`, which the .astro wrapper takes from the Spread)
 *   id        figure id (task ids are stored as `${id}:${task}`)
 *   mode      'limit' | 'squeeze' | 'one-sided' | 'at-infinity' | 'infinite'. Default 'limit'.
 *   modes     the modes offered in a picker (none or one: no picker). Not needed when steps switch the mode.
 *   fn        the preset (below). One that does not fit the mode is replaced by the first of `fns` that does, else
 *             the mode's default: limit 'sq3', squeeze 'sinc-squeeze', one-sided 'floor2', at-infinity 'ratinf',
 *             infinite 'invsq'.
 *   fns       the presets offered as chips; only those that fit the current mode are shown (none or one: no chips).
 *   eps       ε, snapped to the ladder 0.5, 0.3, 0.2, 0.1, 0.05, 0.02, 0.01. Default 0.1.
 *   delta     δ, snapped to a log ladder of 3 significant digits from 0.0001 up to the window (see CONTROLS).
 *             Default: half the window (sq3: 0.5).
 *   L         the L the band is drawn around. Default: the claimed limit; for a preset without one (and mono-jump in
 *             mode one-sided) its candidate. A given L is used even where the L slider is not shown (to show a wrong
 *             L); the slider is shown only where the preset has no limit in the mode (step, floor2 and mono-jump in
 *             mode limit; xsinx at-infinity), for mono-jump in mode one-sided, or with `freeL`.
 *   M         mode infinite: the level M ≥ 0 (per preset slider, below). The figure asks f(x) > M, or f(x) < −M where
 *             the limit is −∞ (recip0 from the left).
 *   K         modes at-infinity, and infinite on xsinx: the K of "x > K" (ratinf, xsinx) or "x < K" (sqrtinf).
 *   side      mode one-sided: 'left' | 'right' (default: the first the preset allows: 'left'; sqrt0 only 'right').
 *             Mode infinite on recip0: 'both' (default) | 'right' | 'left'. Ignored elsewhere ('both').
 *   showBest  the helper, default false: the largest δ (or the smallest K; at −∞ the largest K) that fits **on the
 *             sample**, in the readout and as a dashed line; with the closed form beside it where the preset has
 *             one and L is the claimed limit. In mode squeeze: the largest δ of each of the three functions.
 *   zoom      modes limit, one-sided, squeeze: the window shrinks to 2.5δ around a and 3ε around L. Default false.
 *   freeL     show the L slider on any preset of modes limit, one-sided, at-infinity. Default false.
 *   tasks     task ids (below), listed under the figure with check marks.
 *
 * STEP-SETTABLE KEYS (<Step fig set={{…}}>): mode, fn, eps, delta, L, M, K, side, showBest, zoom, freeL. A new mode keeps
 * the preset if it fits, else takes the first fitting one of `fns`; naming a preset or mode resets L, M, K, δ and the
 * side to the preset's start unless the same step gives them; a new side moves L to that side's limit (unless the
 * L slider is shown). Unknown keys and values that do not fit are ignored. A step never ticks a task.
 *
 * CONTROLS, in this order (range inputs in brackets, for tests): preset chips, mode chips, side chips (one-sided:
 * "משמאל" / "מימין"; infinite on recip0: "משני הצדדים" / "מימין" / "משמאל"), then
 *   limit        [ε] [δ] [L, only when shown]
 *   squeeze      [ε] [δ]
 *   one-sided    [ε] [δ] [L, only when shown: mono-jump, or freeL]
 *   at-infinity  [ε] [K] [L, only when shown: xsinx, or freeL]
 *   infinite     [M] [δ]   (on xsinx: [M] [K])
 * then the toggles "הראו את ה-δ הגדול ביותר שמתאים" (or "…ה-K…") and, in modes limit / one-sided / squeeze,
 * "הגדלה סביב הנקודה". The ε slider's value is the ladder index, forward narrows: 0.5 → 0, 0.3 → 1, 0.2 → 2,
 * 0.1 → 3, 0.05 → 4, 0.02 → 5, 0.01 → 6. The δ slider's value is the ladder index k = 900·d + 100·(m − 1) for
 * δ = m·10^(d−4), 1 ≤ m < 10: 0.0001 → 0, 0.001 → 900, 0.01 → 1800, 0.1 → 2700, 1 → 3600, 0.02 → 1900,
 * 0.0166 → 1866, 0.333 → 2933, 0.5 → 3100 (`deltaIndex` in ./epsdelta/model.ts). M and K sliders take their value directly.
 * Keyboard on the canvas: ← → narrow / widen δ (×1.1; with Shift one ladder step), or move K; ↓ ↑ narrow / widen ε,
 * or lower / raise M. Dragging on the canvas sets δ = |x − a| (or K = x). Reset "איפוס" (↺) restores the props'
 * state and forgets the last step's state and the L values tried.
 * Readouts carry data-readout = "eps" | "delta" | "L" | "M" | "K" | "verdict" | "best" | "note" | "formula".
 * The verdict of a fitting state contains "מתאים"; a failing one never does, and contains "מחוץ" (band modes) or
 * "אינו" (level modes), and "למשל x = …": a failing sampled x, the one nearest to a at a distance ≥ δ/100 (on a ray,
 * nearest to K at a distance ≥ 1), else the farthest.
 *
 * MODES
 *   limit        The line L (--limit), the ε-band (--eps-band) and the punctured δ-strip (--delta-band), their
 *                rectangle outlined; x = a a hollow ring on the x-axis; f(a), where defined and ≠ L, a separate
 *                filled dot with the note that the definition ignores it (hole: f(3) = 100 above the window, an
 *                arrow at the edge). Verdict: 0 < |x − a| < δ ⇒ |f(x) − L| < ε on the sample.
 *   squeeze      lower (thin, ▲) ≤ middle (--curve) ≤ upper (thin, ▼), the ε-band around L, the δ-strip. The verdict
 *                is about the middle; the readout also says whether δ fits each outer function. A failing outer
 *                function's triangles in the strip turn hollow.
 *   one-sided    As limit, with the strip on one side only (a < x < a + δ, or a − δ < x < a) and the other side greyed.
 *   at-infinity  The ε-band around L, a vertical line x = K and the ray x > K (x < K at −∞) in --delta-band; the ray is
 *                checked from K out to max(10⁴, 100|K|), beyond the drawn window (the readout says how far).
 *   infinite     The line y = M (y = −M for a limit −∞) with the region beyond it in --eps-band, the δ-strip (or the
 *                ray x > K on xsinx); failing points hollow. Verdict: f(x) > M (or < −M) on the sample.
 *
 * PRESETS (src/math/epsdelta.ts; L = the claimed limit, "—" none; δ* = the closed-form largest δ)
 *   limit        lin 3x + 1 at 2, L = 7, δ* = ε/3 · sq3 x² at 3, L = 9, δ* = min(√(9 + ε) − 3, 3 − √(9 − ε))
 *                (0.016620… at ε = 0.1) · hole x² for x ≠ 3, f(3) = 100, same δ* · removable (x² − 4)/(x − 2) at 2,
 *                undefined at 2, L = 4, δ* = ε · recip2 1/x at 2, L = 1/2, δ* = min(2 − 1/(1/2 + ε), 1/(1/2 − ε) − 2)
 *                (1/3 at ε = 0.1) · step Heaviside H at 0 (H(0) = 0), —, candidate L = 0.5 on [−0.5, 1.5] step 0.05
 *                (no δ fits ε ≤ 1/2 for any L) · sinc sin x / x at 0, L = 1 · sin3x sin 3x / x at 0, L = 3 ·
 *                floor2 and mono-jump also fit this mode (no two-sided limit, candidate L 1.5 and 0.75).
 *   squeeze      sinc-squeeze cos x ≤ sin x / x ≤ 1 on 0 < |x| < π/2, L = 1 (lower δ* = arccos(1 − ε), upper: every
 *                δ) · xsin-squeeze −|x| ≤ x sin(1/x) ≤ |x|, L = 0 (outer δ* = ε; the middle near 0 is a sketch).
 *   one-sided    floor2 ⌊x⌋ at 2: left 1, right 2, δ* = 1 on each side for ε ≤ 1; f(2) = 2 · sqrt0 √x at 0⁺ (right
 *                only), L = 0, δ* = ε² · mono-jump x/2 for x < 1, 3/4 at 1, x/2 + 1/2 for x > 1: L⁻ = 1/2,
 *                f(1) = 3/4, L⁺ = 1, δ* = 2ε on each side; L slider [0, 1.5] step 0.05, start 0.75 ·
 *                step: left 0, right 1.
 *   at-infinity  ratinf (3x² + 1)/(2x² − x) at ∞, L = 3/2, K* = ((ε + 3/2) + √((ε + 3/2)² + 8ε))/(4ε) (16.12 at
 *                ε = 0.05); K slider [1, 100] step 0.1, start 5 · sqrtinf √(x² + x) + x at −∞, L = −1/2,
 *                K* = −(1/2 + (ε² + 1/4)/(2ε)) (−3.025 at ε = 0.05); K slider [−30, −1] step 0.1, start −3 ·
 *                xsinx x sin x at ∞, —, candidate L = 0 on [−20, 20] step 0.5; K slider [0, 55] step 0.5, start 10.
 *   infinite     invsq 1/x² at 0, → ∞, δ*(M) = 1/√M (0.1 at M = 100); M slider [1, 1000] step 1, start 25 ·
 *                recip0 1/x at 0: right → ∞ and left → −∞ with δ*(M) = 1/M, two-sided neither (no δ fits);
 *                M [1, 1000] step 1, start 10 · xsinx at ∞ with K: not → ∞, no K fits any M ≥ 0 (the zeros nπ);
 *                M [0, 50] step 1, start 5.
 *
 * TASKS (ticked only by the learner's own move of the control the task is about; never by a text step, never in the
 * exact state the last text step produced, never by picking a preset or mode. "Fits" means on the sample.)
 *   fit-delta      limit, sq3, L = 9, ε ≤ 0.1, δ or ε moved and δ fits
 *   largest-delta  limit, sq3 or recip2 at its limit, δ or ε moved, δ fits and δ ≥ 0.98·δ*(ε) (the closed form)
 *   no-delta       limit, step, ε ≤ 0.5, δ, ε or L moved to a state with δ ≤ 0.01 and no fit: each records its L;
 *                  ticks when 3 different L have been recorded
 *   hole           limit, hole, L = 9, δ or ε moved and δ fits (the dot at (3, 100) does not break it)
 *   sinc-delta     limit, sinc or sin3x at its limit, ε ≤ 0.05, δ or ε moved and δ fits
 *   squeeze-delta  squeeze, ε ≤ 0.05, δ or ε moved and δ fits both outer functions (the middle then fits too)
 *   one-side       one-sided, floor2, side left, L = 1, ε ≤ 0.1, δ, ε, L or side moved and δ fits
 *   sides-differ   one-sided, floor2 or mono-jump, ε ≤ 0.1: each fitting state reached by moving δ, ε, L or the side
 *                  records that side's L; ticks when both sides are recorded with different L
 *   find-K         at-infinity, ratinf, L = 3/2, ε ≤ 0.05, K or ε moved and K fits
 *   find-delta-M   infinite, invsq, M ≥ 100, δ or M moved and δ fits (δ ≤ 1/√M)
 *   no-K-M         infinite, xsinx, M ≥ 10, K ≥ 30, K or M moved and K does not fit
 *
 * Nothing moves by itself, so there is no animation for motionAllowed() to gate; the canvas loop honours it.
 * ---------------------------------------------------------------------------------------------------------------
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import { markTask } from '~/progress/store';
import { subscribeSteps } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo } from './core/canvas';
import type { Plot } from './core/plot';
import SimShell, { Slider, Toggle, type TaskDef } from './core/SimShell';
import { drawBox, fmt, fmt4 } from './epsdelta/draw';
import {
  BOX_MODES,
  EPS_LADDER,
  MODE_NAME,
  SIDE_NAME,
  TASK_LABEL,
  analyse,
  applyStep,
  defaultFn,
  deltaAt,
  deltaIndex,
  deltaMaxIdx,
  describeFn,
  fitsMode,
  fresh,
  kRangeOf,
  lRangeOf,
  mRangeOf,
  newTaskContext,
  pointOf,
  preset,
  showsL,
  sidesOf,
  snapTo,
  taskKey,
  tasksFor,
  usesK,
  withFn,
  withSide,
  type BoxAnalysis,
  type BoxFn,
  type BoxMode,
  type BoxState,
  type EpsDeltaBoxProps,
} from './epsdelta/model';
import type { Extreme, Side } from '~/math/epsdelta';

export type { EpsDeltaBoxProps } from './epsdelta/model';

/** a number for a formula inside an LTR isolate */
const n = (v: number) => fmt(v);

/** the set the definition quantifies over, as text (inside an isolate) */
function setText(s: BoxState, an: BoxAnalysis): string {
  if (an.ray) return an.toward > 0 ? 'x > K' : 'x < K';
  const a = n(an.a);
  if (an.a === 0) return an.side === 'right' ? '0 < x < δ' : an.side === 'left' ? '−δ < x < 0' : '0 < |x| < δ';
  if (an.side === 'right') return `${a} < x < ${a} + δ`;
  if (an.side === 'left') return `${a} − δ < x < ${a}`;
  return `0 < |x − ${a}| < δ`;
}

/** what must hold there, as text */
const condText = (an: BoxAnalysis) => (an.infinite ? (an.dir > 0 ? 'f(x) > M' : 'f(x) < −M') : '|f(x) − L| < ε');
const failText = (an: BoxAnalysis) => (an.infinite ? (an.dir > 0 ? 'f(x) ≤ M' : 'f(x) ≥ −M') : '|f(x) − L| ≥ ε');
const what = (an: BoxAnalysis) => (an.ray ? 'K' : 'δ');

function bestText(an: BoxAnalysis, e: Extreme | null, star: number | null): string {
  const w = what(an);
  const extreme = an.ray ? (an.toward > 0 ? 'הקטן ביותר' : 'הגדול ביותר') : 'הגדול ביותר';
  if (!e) return '';
  if (e.value === null) return `אין ${w} שמתאים במדגם${an.ray ? ' בטווח של המחוון' : ', אפילו קטן מאוד'}.`;
  if (e.capped) return `כל ${w} בטווח של המחוון מתאים, עד ⁦${w} = ${fmt4(e.value)}⁩.`;
  const formula = star !== null && Number.isFinite(star) ? ` (מהנוסחה: ⁦${fmt4(star)}⁩)` : '';
  return `ה-${w} ${extreme} שמתאים במדגם: ⁦${w} ≈ ${fmt4(e.value)}⁩${formula}.`;
}

/** the sentence a screen reader hears after a change, also the end of the canvas label */
function describe(s: BoxState, an: BoxAnalysis): string {
  const head = an.infinite ? `M = ${n(s.M)}` : `L = ${n(an.L)}, ε = ${n(an.eps)}`;
  const param = an.ray ? `K = ${n(s.K)}` : `δ = ${n(an.delta)}`;
  const v = an.fits
    ? `בכל הנקודות שנבדקו ב-${setText(s, an)} מתקיים ${condText(an)}: ה-${what(an)} הזה מתאים.`
    : `יש נקודות ב-${setText(s, an)} שבהן ${failText(an)}, למשל x = ${fmt4(an.fail!)}.`;
  return `${head}, ${param}. ${v}`;
}

export default function EpsDeltaBox(props: EpsDeltaBoxProps) {
  const [s, setS] = useState<BoxState>(() => fresh(props));
  const [live, setLive] = useState('');
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const dragging = useRef(false);
  const plotRef = useRef<Plot | null>(null);
  const cache = useRef(new Map<string, Extreme>());
  const ctx = useRef(newTaskContext(props.tasks ?? []));

  const an = analyse(s, cache.current);

  /** The student's own change: the only path that can tick a task (epsdelta/model.ts, `tasksFor`). */
  const userSet = (patch: Partial<BoxState>) => {
    const next = { ...s, ...patch };
    setS(next);
    const done = tasksFor(s, patch, next, analyse(next, cache.current), ctx.current);
    for (const t of done) markTask(`${props.id}:${t}`);
  };

  const pickFn = (fn: BoxFn) => {
    if (fn === s.fn) return;
    setS(withFn(s, s.mode, fn));
  };
  const pickMode = (mode: BoxMode) => {
    if (mode === s.mode) return;
    const fn = fitsMode(s.fn, mode) ? s.fn : defaultFn(mode, props.fns);
    setS(withFn(s, mode, fn));
  };
  const pickSide = (side: Side) => {
    if (side === s.side) return;
    const next = withSide(s, side);
    userSet({ side, L: next.L, di: next.di });
  };

  useEffect(
    () =>
      subscribeSteps(props.id, (st) => {
        setS((prev) => {
          const next = applyStep(prev, st, props);
          ctx.current.stepKey = taskKey(next);
          return next;
        });
      }),
    [props.id],
  );

  useEffect(() => {
    const id = setTimeout(() => setLive(describe(s, an)), 300);
    return () => clearTimeout(id);
  }, [s]);

  const draw = ({ ctx: c, view, palette: p }: FrameInfo) => {
    plotRef.current = drawBox(c, view, p, s, an);
  };
  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.5, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  const ray = usesK(s);
  const isInfinite = s.mode === 'infinite';
  const kRange = kRangeOf(s.fn);
  const mRange = mRangeOf(s.fn);
  const dMax = deltaMaxIdx(s);
  const a = pointOf(s);

  const setFromPointer = (e: PointerEvent) => {
    const plot = plotRef.current;
    if (!plot) return;
    const x = plot.x.min + ((e.offsetX - plot.box.x) / plot.box.w) * (plot.x.max - plot.x.min);
    if (ray) {
      const K = snapTo(x, kRange);
      if (K !== s.K) userSet({ K });
    } else {
      const di = Math.max(0, Math.min(dMax, deltaIndex(Math.abs(x - a))));
      if (di !== s.di) userSet({ di });
    }
  };
  const onPointerDown = (e: PointerEvent) => {
    dragging.current = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setFromPointer(e);
  };
  const onPointerMove = (e: PointerEvent) => {
    if (dragging.current) setFromPointer(e);
  };
  const onPointerUp = () => {
    dragging.current = false;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const up = e.key === 'ArrowRight';
      if (ray) userSet({ K: snapTo(s.K + (up ? 1 : -1) * kRange[2] * (e.shiftKey ? 1 : 10), kRange) });
      else {
        const target = e.shiftKey ? s.di + (up ? 1 : -1) : deltaIndex(deltaAt(s.di) * (up ? 1.1 : 1 / 1.1));
        const di = Math.max(0, Math.min(dMax, target === s.di ? s.di + (up ? 1 : -1) : target));
        userSet({ di });
      }
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const up = e.key === 'ArrowUp';
      if (isInfinite) userSet({ M: snapTo(s.M + (up ? 1 : -1) * Math.max(mRange[2], Math.round(s.M * 0.1)), mRange) });
      else userSet({ ei: Math.max(0, Math.min(EPS_LADDER.length - 1, s.ei + (up ? -1 : 1))) });
    }
  };

  const offered = (props.fns ?? []).filter((id) => fitsMode(id, s.mode));
  const modes = (props.modes ?? []).filter((m) => BOX_MODES.includes(m));
  const sides = sidesOf(s.mode, s.fn);
  const showL = showsL(s);
  const lRange = lRangeOf(s.fn, s.L);
  const info = describeFn(s.mode, s.fn);
  const formulaHtml = props.formulas?.[s.fn];

  const epsSlider = (
    <Slider
      label="ε: המרחק המותר מ-L"
      value={s.ei}
      min={0}
      max={EPS_LADDER.length - 1}
      step={1}
      format={(v) => fmt(EPS_LADDER[Math.round(v)])}
      onChange={(v) => userSet({ ei: Math.round(v) })}
    />
  );
  const deltaSlider = (
    <Slider
      label={s.mode === 'one-sided' ? 'δ: רוחב הרצועה בצד אחד' : 'δ: רוחב הרצועה סביב a'}
      value={Math.min(s.di, dMax)}
      min={0}
      max={dMax}
      step={1}
      format={(v) => fmt(deltaAt(Math.round(v)))}
      onChange={(v) => userSet({ di: Math.round(v) })}
    />
  );
  const kSlider = (
    <Slider
      label={preset(s.fn).a > 0 ? 'K: מאיפה בודקים (x > K)' : 'K: מאיפה בודקים (x < K)'}
      value={s.K}
      min={kRange[0]}
      max={kRange[1]}
      step={kRange[2]}
      format={fmt}
      onChange={(v) => userSet({ K: snapTo(v, kRange) })}
    />
  );
  const mSlider = <Slider label="M: הרמה" value={s.M} min={mRange[0]} max={mRange[1]} step={mRange[2]} format={fmt} onChange={(v) => userSet({ M: snapTo(v, mRange) })} />;
  const lSlider = showL && (
    <Slider label="L: הגבול המועמד" value={s.L} min={lRange[0]} max={lRange[1]} step={lRange[2]} format={fmt} onChange={(v) => userSet({ L: snapTo(v, lRange) })} />
  );

  const verdict = () => {
    const set = setText(s, an);
    const w = what(an);
    if (an.fits) {
      return (
        <>
          בכל הנקודות שנבדקו ב-<b class="q">⁦{set}⁩</b>
          {an.ray && <> (עד ⁦x = {an.toward > 0 ? '' : '−'}{fmt(Math.abs(s.K) + an.reach)}⁩)</>} מתקיים <b class="q">⁦{condText(an)}⁩</b>: ה-{w} הזה מתאים (על המדגם).
        </>
      );
    }
    return (
      <>
        יש נקודות ב-<b class="q">⁦{set}⁩</b> שבהן {an.infinite ? <>הגרף אינו מעבר לרמה, <b class="q">⁦{failText(an)}⁩</b></> : <>הגרף מחוץ לרצועת ה-ε, <b class="q">⁦{failText(an)}⁩</b></>}, למשל{' '}
        <b class="q">⁦x = {fmt4(an.fail!)}⁩</b>.
      </>
    );
  };

  const notes = (): string[] => {
    const out: string[] = [];
    if (s.mode === 'squeeze') {
      if (s.fn === 'xsin-squeeze') out.push('ליד 0 הגרף של ⁦x sin(1/x)⁩ הוא סקיצה: הפונקציה מתנודדת שם אינסוף פעמים.');
      return out;
    }
    if (an.ray || an.infinite || !Number.isFinite(a)) return out;
    const p = preset(s.fn);
    const aT = n(a);
    if (an.faIgnored && an.fa !== null) out.push(`הערך ⁦f(${aT}) = ${n(an.fa)}⁩ אינו נבדק: ההגדרה מסתכלת רק על נקודות שבהן ⁦x ≠ ${aT}⁩.`);
    else if (an.fa === null && !p.sides) out.push(`f אינה מוגדרת ב-⁦x = ${aT}⁩, וזה אינו משנה: ההגדרה מסתכלת רק על נקודות שבהן ⁦x ≠ ${aT}⁩.`);
    if (p.sides && s.mode === 'one-sided') out.push(`f מוגדרת רק מימין ל-${aT}, ולכן רק הגבול מימין אפשרי.`);
    return out;
  };

  const readout = () => {
    const bestLine = s.showBest && (
      <span data-readout="best">
        {s.mode === 'squeeze' && an.squeeze ? (
          <>
            הגדול ביותר במדגם: לפונקציה התחתונה <b class="q">⁦{an.squeeze.lowerBest?.value != null ? fmt4(an.squeeze.lowerBest.value) : '—'}⁩</b>, לעליונה{' '}
            <b class="q">⁦{an.squeeze.upperBest?.capped ? 'כל δ' : an.squeeze.upperBest?.value != null ? fmt4(an.squeeze.upperBest.value) : '—'}⁩</b>, לאמצעית{' '}
            <b class="q">⁦{an.best?.capped ? 'כל δ' : an.best?.value != null ? fmt4(an.best.value) : '—'}⁩</b>. הקו המקווקו: האמצעית.
          </>
        ) : (
          <>
            {bestText(an, an.best, an.star)}
            {an.best?.value != null && !an.best.capped && ' הקו המקווקו מסמן אותו.'}
          </>
        )}
      </span>
    );
    return (
      <>
        {formulaHtml ? <span data-readout="formula" class="ltr" style={{ maxWidth: '100%', overflowX: 'auto' }} dangerouslySetInnerHTML={{ __html: formulaHtml }} /> : <span data-readout="formula">⁦{info.text}⁩</span>}
        {isInfinite ? (
          <span>
            <b class="q" data-readout="M">M = {fmt(s.M)}</b>
          </span>
        ) : (
          <>
            <span>
              {an.claimed ? 'הגבול' : 'מועמד לגבול'}: <b class="q" data-readout="L">L = {fmt(an.L)}</b>
            </span>
            <span>
              הסביבה: <b class="q" data-readout="eps">ε = {fmt(an.eps)}</b>
            </span>
          </>
        )}
        {ray ? (
          <span>
            <b class="q" data-readout="K">K = {fmt(s.K)}</b>
          </span>
        ) : (
          <span>
            <b class="q" data-readout="delta">δ = {fmt(an.delta)}</b>
          </span>
        )}
        <span data-readout="verdict">
          {verdict()}
          {s.mode === 'squeeze' && an.squeeze && (
            <>
              {' '}
              מעל הרצועה המנוקבת, הפונקציה התחתונה {an.squeeze.lowerFail === null ? 'כולה בתוך רצועת ה-ε' : 'יוצאת מרצועת ה-ε'}, והעליונה {an.squeeze.upperFail === null ? 'כולה בתוכה' : 'יוצאת ממנה'}.
            </>
          )}
        </span>
        {bestLine}
        {notes().length > 0 && <span data-readout="note">{notes().join(' ')}</span>}
      </>
    );
  };

  const label = (() => {
    const keys = ray
      ? 'גררו על האיור כדי להזיז את K; במקלדת: חץ ימינה ושמאלה מזיז את K'
      : 'גררו על האיור כדי לשנות את δ; במקלדת: חץ ימינה ושמאלה משנה את δ';
    const vert = isInfinite ? 'חץ למעלה ולמטה משנה את M' : 'חץ למטה מצמצם את ε';
    const pic = isInfinite
      ? `הגרף של ${info.text}, קו אופקי ברמה M והתחום שמעבר לו`
      : s.mode === 'squeeze'
        ? `שלוש פונקציות, ${info.text}: התחתונה עם משולשים כלפי מעלה, העליונה עם משולשים כלפי מטה, והאמצעית בקו מלא; רצועת ε סביב L`
        : `הגרף של ${info.text}, קו הגבול L ורצועת ε סביבו`;
    const strip = ray ? 'קו אנכי ב-K והתחום שמעבר לו' : s.mode === 'one-sided' ? 'רצועת δ בצד אחד של a, והצד השני באפור' : 'רצועת δ מנוקבת סביב a, והמלבן שהן יוצרות';
    return `איור חי: ${pic}, ${strip}. נקודות של הגרף שנבדקות ונכשלות מסומנות בטבעות חלולות. ${describe(s, an)} ${keys}, ${vert}. הבדיקה נעשית על מדגם נקודות: ראיה ולא הוכחה.`;
  })();

  return (
    <SimShell
      fig={props.id}
      label={label}
      canvasRef={canvasRef}
      aspect={1.5}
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
            <div class="group" role="group" aria-label={s.mode === 'squeeze' ? 'שלשת הפונקציות' : 'הפונקציה'}>
              {offered.map((id) => (
                <Toggle key={id} label={describeFn(s.mode, id).name} on={s.fn === id} onChange={() => pickFn(id)} />
              ))}
            </div>
          )}
          {modes.length > 1 && (
            <div class="group" role="group" aria-label="סוג הגבול">
              {modes.map((m) => (
                <Toggle key={m} label={MODE_NAME[m]} on={s.mode === m} onChange={() => pickMode(m)} />
              ))}
            </div>
          )}
          {sides.length > 1 && (
            <div class="group" role="group" aria-label="הצד">
              {sides.map((side) => (
                <Toggle key={side} label={SIDE_NAME[side]} on={s.side === side} onChange={() => pickSide(side)} />
              ))}
            </div>
          )}
          {isInfinite ? mSlider : epsSlider}
          {ray ? kSlider : deltaSlider}
          {lSlider}
          <div class="group">
            <Toggle label={ray ? `הראו את ה-K ${preset(s.fn).a > 0 ? 'הקטן' : 'הגדול'} ביותר שמתאים` : 'הראו את ה-δ הגדול ביותר שמתאים'} on={s.showBest} onChange={(on) => userSet({ showBest: on })} />
            {(s.mode === 'limit' || s.mode === 'one-sided' || s.mode === 'squeeze') && <Toggle label="הגדלה סביב הנקודה" on={s.zoom} onChange={(on) => userSet({ zoom: on })} />}
          </div>
        </>
      }
    />
  );
}
