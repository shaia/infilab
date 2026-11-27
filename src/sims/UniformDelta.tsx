/**
 * UniformDelta: lesson 6.2's figure, uniform continuity (הגדרה 6.2.1). Two panels sharing the x-axis.
 *
 * Upper panel: the graph of f on its domain D; at a point x₀ the ε-band around f(x₀) (horizontal, warm) and the
 * δ(x₀)-band around x₀ (vertical, cool), where δ(x₀) is the LARGEST δ that works at x₀; the nearest bad points (where
 * |f(y) − f(x₀)| = ε first happens) as hollow rings (--point-out) on the edge of the ε-band; a candidate common δ as two
 * dashed lines at x₀ ± δ. Optionally, a pair of bad points (xₙ, yₙ): triangles on the x-axis, hollow squares on the
 * graph, and the value gap as a bracket.
 * Lower panel: x₀ ↦ δ(x₀) across D as dots, filled (--point-in) where δ(x₀) ≥ the candidate δ and hollow (--point-out)
 * where δ(x₀) < δ (there the candidate fails); the candidate δ as a dashed line (--delta); inf δ(x₀) as a solid line
 * (--limit). Uniform continuity on D, for this ε, is "the candidate line can be put above 0 and below every dot".
 *
 * Every number comes from src/math/uniform.ts: δ(x₀) and inf δ(x₀) are exact closed forms; the lower panel samples x₀
 * on a grid, which is evidence of the shape, not a proof (the caption must say so).
 *
 * Use:   <Spread figure={UniformDelta} figureProps={{ preset: 'sq1', presets: ['sq1', 'sqR', 'recip'], eps: 0.2, x0: 0.5,
 *                                                     delta: 0.05, tasks: ['one-delta', 'shrink-R', 'bad-pair'] }}>
 *        <Step fig="fig-6-2a" set={{ preset: 'sqR', R: 3, eps: 0.2 }}>
 *
 * PROPS (all optional except `id`, which the .astro wrapper takes from the Spread)
 *   preset    'sq1' (x² on [0, 1]) | 'sqR' (x² on [0, R]) | 'recip' (1/x on (0, 1]) | 'sqrt' (√x on [0, 4])
 *             | 'sinrecip' (sin(1/x) on (0, 1]) | 'sin' (sin x on [0, 2π]). Default 'sq1'.
 *   presets   the presets offered as chips (none or one: no chips).
 *   eps       ε, snapped to the ladder 1, 0.5, 0.3, 0.2, 0.1, 0.05, 0.02. Default 0.2.
 *   x0        the point x₀, clamped to the preset's x₀ range. Default: the middle of the range.
 *   delta     the candidate common δ, snapped to two significant digits in [0.0001, 1]. Default 0.05.
 *   R         the right end for 'sqR', 1 … 10 in steps of 0.5. Default 1.
 *   pairs     show a bad pair (presets with pairs: sqR, recip, sinrecip). Default false.
 *   n         the pair index, 1 … the preset's maximum. Default 1.
 *   zoom      the upper panel zooms to x₀ ± 4δ(x₀) and f(x₀) ± 3ε. Default false.
 *   tasks     task ids below.
 * STEP KEYS  preset, eps, x0, delta, R, pairs, n, zoom (as the props). Naming a preset resets x₀, R, the pairs and n
 *            to the preset's start unless the same step gives them. A step never ticks a task.
 * CONTROLS, in this order: preset chips, sliders [ε] [x₀] [δ] (ε by ladder index 1 → 0 … 0.02 → 6; x₀ by index 0 … 400
 *   across the x₀ range; δ by `indexOfDelta`: 0.0001 → 0, 0.01 → 180, 0.1 → 270, 1 → 360, δ = m·10ᵉ → 90(e + 4) +
 *   10(m − 1)), [R] (sqR only, index 0 … 18 for R = 1 … 10), the toggles "זוג נקודות רע" (presets with pairs) and
 *   "הגדלה סביב x₀", then the pair slider [n]. Keyboard on the canvas: ← → move x₀, ↓ ↑ narrow / widen δ. A click or a
 *   drag on the canvas sets x₀. Reset "איפוס" restores the props' state.
 *   Readouts carry data-readout = "formula" | "eps" | "delta" | "x0" | "inf" | "verdict" | "pair" | "note". A verdict
 *   for a δ that works everywhere contains "מתאים לכל נקודה"; a failing one contains "גדול מדי" and never "מתאים".
 * TASKS (ticked only by the learner's own move of the control the task is about, never by a text step and never in the
 *        exact state the last text step produced)
 *   one-delta   preset sq1, ε ≤ 0.2, ε or δ moved, and δ ≤ inf δ(x₀) (δ works at every point).
 *   shrink-R    preset sqR, R moved, and inf δ(x₀) at this R is below half its value at R = 1 (same ε).
 *   bad-pair    preset recip, the pairs on, n or the toggle moved, and the pair is at distance < 0.01 (value gap 1).
 * Nothing moves by itself, so there is no animation for motionAllowed() to gate; the canvas loop honours it.
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import {
  DELTA_MAX_INDEX,
  EPS_LADDER,
  PRESETS,
  commonDeltaWorks,
  deltaAt,
  deltaCurve,
  deltaOfIndex,
  indexOfDelta,
  infDelta,
  isUdId,
  pairInfo,
  type UdId,
  type UdPreset,
} from '~/math/uniform';
import { markTask } from '~/progress/store';
import { subscribeSteps } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo } from './core/canvas';
import { sci } from './core/format';
import { withAlpha } from './core/ink';
import { drawAxes, insetBox, makePlot, niceTicks, type Axis, type Plot } from './core/plot';
import SimShell, { Toggle, type TaskDef } from './core/SimShell';

const TASK_LABEL: Record<string, string> = {
  'one-delta': 'בפונקציה ⁦x²⁩ על ⁦[0, 1]⁩, בחרו ⁦ε ≤ 0.2⁩ ומצאו בעצמכם δ אחד שמתאים לכל נקודה של הקטע.',
  'shrink-R': 'בפונקציה ⁦x²⁩ על ⁦[0, R]⁩, הגדילו את R עד שה-δ המשותף הגדול ביותר קטן מחצי ממה שהיה ב-⁦R = 1⁩.',
  'bad-pair': 'בפונקציה ⁦1/x⁩, הציגו זוג נקודות רע ומצאו זוג שהמרחק בו קטן מ-0.01 ופער הערכים בו 1.',
};

const X0_STEPS = 400;
const R_OF = (i: number) => 1 + i / 2;
const R_INDEX = (R: number) => Math.max(0, Math.min(18, Math.round((R - 1) * 2)));

interface State {
  preset: UdId;
  ei: number;
  xi: number;
  di: number;
  ri: number;
  pairs: boolean;
  n: number;
  zoom: boolean;
}

export interface UniformDeltaProps {
  id: string;
  preset?: UdId;
  presets?: UdId[];
  eps?: number;
  x0?: number;
  delta?: number;
  R?: number;
  pairs?: boolean;
  n?: number;
  zoom?: boolean;
  tasks?: string[];
}

const epsIndex = (e: number) => {
  let best = 0;
  EPS_LADDER.forEach((v, i) => {
    if (Math.abs(v - e) < Math.abs(EPS_LADDER[best] - e)) best = i;
  });
  return best;
};
const Rof = (s: State) => (s.preset === 'sqR' ? R_OF(s.ri) : 1);
const x0Of = (p: UdPreset, xi: number, R: number) => {
  const [a, b] = p.x0Range(R);
  return a + ((b - a) * xi) / X0_STEPS;
};
const x0Index = (p: UdPreset, x: number, R: number) => {
  const [a, b] = p.x0Range(R);
  return Math.max(0, Math.min(X0_STEPS, Math.round(((x - a) / (b - a)) * X0_STEPS)));
};
const nOf = (p: UdPreset, n: unknown) => Math.max(1, Math.min(p.pairMax ?? 1, typeof n === 'number' ? Math.round(n) : 1));

function fresh(props: UniformDeltaProps): State {
  const preset: UdId = isUdId(props.preset) ? props.preset : 'sq1';
  const p = PRESETS[preset];
  const ri = R_INDEX(props.R ?? 1);
  const R = preset === 'sqR' ? R_OF(ri) : 1;
  return {
    preset,
    ei: epsIndex(props.eps ?? 0.2),
    xi: typeof props.x0 === 'number' ? x0Index(p, props.x0, R) : X0_STEPS / 2,
    di: indexOfDelta(props.delta ?? 0.05),
    ri,
    pairs: !!props.pairs && !!p.pair,
    n: nOf(p, props.n),
    zoom: props.zoom ?? false,
  };
}

function applyStep(prev: State, st: Record<string, unknown>): State {
  const next = { ...prev };
  if (isUdId(st.preset) && st.preset !== prev.preset) {
    next.preset = st.preset;
    next.xi = X0_STEPS / 2;
    next.ri = 0;
    next.pairs = false;
    next.n = 1;
  }
  const p = PRESETS[next.preset];
  if (typeof st.eps === 'number') next.ei = epsIndex(st.eps);
  if (typeof st.R === 'number') next.ri = R_INDEX(st.R);
  if (typeof st.x0 === 'number') next.xi = x0Index(p, st.x0, Rof(next));
  if (typeof st.delta === 'number' && st.delta > 0) next.di = indexOfDelta(st.delta);
  if (typeof st.pairs === 'boolean') next.pairs = st.pairs && !!p.pair;
  if (st.n !== undefined) next.n = nOf(p, st.n);
  if (typeof st.zoom === 'boolean') next.zoom = st.zoom;
  return next;
}

const keyOf = (s: State) => JSON.stringify([s.preset, s.ei, s.xi, s.di, s.ri, s.pairs, s.n, s.zoom]);

/** a number for a readout: a typographic minus, 4 significant digits, a·10ⁿ when tiny */
function fmt(v: number): string {
  if (v === Infinity) return '∞';
  if (!Number.isFinite(v)) return '—';
  if (Math.abs(v) < 1e-12) return '0';
  if (Math.abs(v) < 1e-3) return sci(v, 3).replace(/^-/, '−');
  return String(Number(v.toPrecision(4))).replace(/^-/, '−');
}

/** an axis whose tick numbers carry as many decimals as the tick step needs */
function axis(min: number, max: number, label: string, ticks?: number[], format?: (v: number) => string): Axis {
  const t = ticks ?? niceTicks(min, max);
  const step = t.length > 1 ? t[1] - t[0] : max - min;
  const d = Math.max(0, Math.ceil(-Math.log10(step) - 1e-9));
  return {
    min,
    max,
    label,
    ticks,
    format:
      format ??
      ((v) => {
        const s = Number(v.toFixed(d)).toString();
        return s === '-0' ? '0' : s.replace(/^-/, '−');
      }),
  };
}

/** ticks at multiples of π/2 for the sin preset */
const PI_TICKS = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2, 2 * Math.PI];
const piLabel = (v: number) => ['0', 'π/2', 'π', '3π/2', '2π'][Math.round(v / (Math.PI / 2))] ?? fmt(v);

/** A slider whose label has a line of its own (as in ContinuityLens): long labels never squeeze the input at 390 px. */
function WideSlider(p: { label: string; value: number; min: number; max: number; step: number; format: (v: number) => string; onChange: (v: number) => void }) {
  return (
    <label class="slider" style={{ gridTemplateColumns: 'minmax(0, 1fr) auto', rowGap: '2px' }}>
      <span class="slider-label" style={{ gridColumn: '1 / -1', whiteSpace: 'normal' }}>
        {p.label}
      </span>
      <input
        type="range"
        dir="ltr"
        min={p.min}
        max={p.max}
        step={p.step}
        value={p.value}
        aria-valuetext={p.format(p.value)}
        onInput={(e) => p.onChange(Number((e.target as HTMLInputElement).value))}
      />
      <output class="q">{p.format(p.value)}</output>
    </label>
  );
}

export default function UniformDelta(props: UniformDeltaProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const plotRef = useRef<Plot | null>(null);
  const stepKey = useRef<string | null>(null);
  const dragging = useRef(false);

  const p = PRESETS[s.preset];
  const R = Rof(s);
  const eps = EPS_LADDER[s.ei];
  const x0 = x0Of(p, s.xi, R);
  const fx0 = p.f(x0);
  const delta = deltaOfIndex(s.di);
  const lo = p.lo;
  const hi = p.hi(R);
  const span = hi - lo;
  const at = deltaAt(s.preset, eps, x0, R);
  const dx0 = Math.min(at.delta, span);
  const inf = infDelta(s.preset, eps, R);
  const works = commonDeltaWorks(s.preset, eps, delta, R);
  const curve = deltaCurve(s.preset, eps, R, p.sketchy ? 900 : 300);
  const pair = s.pairs ? pairInfo(s.preset, s.n, R) : null;

  /** a point of the grid where the candidate fails (δ(x₀) < δ): the attained minimum, or the largest grid x₀ */
  const witness = (): number | null => {
    if (works) return null;
    if (inf.at !== null && inf.value < delta) return inf.at;
    let w: number | null = null;
    for (const [x, d] of curve) if (d < delta) w = x;
    return w;
  };
  const wx = witness();

  /** The student's own change: the only path that can tick a task (see the header). */
  const userSet = (patch: Partial<State>) => {
    const next = { ...s, ...patch };
    setS(next);
    if (keyOf(next) === stepKey.current) return;
    const has = (t: string) => props.tasks?.includes(t);
    const e = EPS_LADDER[next.ei];
    const nR = Rof(next);
    if (has('one-delta') && ('ei' in patch || 'di' in patch) && next.preset === 'sq1' && e <= 0.2 && commonDeltaWorks('sq1', e, deltaOfIndex(next.di))) {
      markTask(`${props.id}:one-delta`);
    }
    if (has('shrink-R') && 'ri' in patch && next.preset === 'sqR' && infDelta('sqR', e, nR).value < infDelta('sqR', e, 1).value / 2) {
      markTask(`${props.id}:shrink-R`);
    }
    if (has('bad-pair') && ('n' in patch || 'pairs' in patch) && next.preset === 'recip' && next.pairs) {
      const q = pairInfo('recip', next.n);
      if (q && q.dist < 0.01 && q.gap >= 1 - 1e-9) markTask(`${props.id}:bad-pair`);
    }
  };

  const pickPreset = (id: UdId) => {
    if (id === s.preset) return;
    setS({ ...s, preset: id, xi: X0_STEPS / 2, ri: 0, pairs: false, n: 1, zoom: false });
  };

  useEffect(
    () =>
      subscribeSteps(props.id, (st) => {
        setS((prev) => {
          const next = applyStep(prev, st);
          stepKey.current = keyOf(next);
          return next;
        });
      }),
    [props.id],
  );

  const dx0Text = at.delta === Infinity ? 'כל δ מתאים ב-x₀ (אין נקודה רעה בתחום)' : `⁦δ(x₀) = ${fmt(at.delta)}⁩`;
  const infText =
    inf.value === Infinity
      ? 'כל δ מתאים בכל נקודה: אין בתחום שתי נקודות שהפרש הערכים בהן לפחות ε'
      : inf.at === null
        ? `⁦inf δ(x₀) = 0⁩, והוא אינו מתקבל: אין δ חיובי אחד לכל הנקודות`
        : `⁦inf δ(x₀) = ${fmt(inf.value)}⁩, מתקבל ב-⁦x₀ = ${fmt(inf.at)}⁩`;
  const verdictText = works
    ? `⁦δ = ${fmt(delta)}⁩ מתאים לכל נקודה של התחום: הוא לא גדול מ-⁦inf δ(x₀)⁩.`
    : inf.value === 0
      ? `כל δ חיובי גדול מדי, גם ⁦δ = ${fmt(delta)}⁩: ${wx !== null ? `למשל ב-⁦x₀ = ${fmt(wx)}⁩ כבר ⁦δ(x₀) = ${fmt(deltaAt(s.preset, eps, wx, R).delta)} < δ⁩.` : 'ליד 0 ה-δ(x₀) קטן ממנו.'}`
      : `⁦δ = ${fmt(delta)}⁩ גדול מדי: ב-⁦x₀ = ${fmt(wx ?? x0)}⁩ יש נקודה במרחק קטן מ-δ שהערך בה מחוץ לרצועה.`;
  const pairText = pair
    ? `הזוג ה-${s.n}: ⁦x = ${fmt(pair.x)}⁩, ⁦y = ${fmt(pair.y)}⁩, המרחק ⁦|x − y| = ${fmt(pair.dist)}⁩, פער הערכים ⁦|f(x) − f(y)| = ${fmt(pair.gap)}⁩.`
    : s.pairs && p.pair
      ? `הזוג ה-${s.n} כבר לא נכנס לקטע ⁦[0, ${fmt(R)}]⁩: הגדילו את R כדי לראות אותו.`
      : '';

  useEffect(() => {
    const id = setTimeout(() => {
      const parts = [`⁦${p.text}⁩ על ⁦${p.domainText(R)}⁩, ⁦ε = ${fmt(eps)}⁩, ⁦x₀ = ${fmt(x0)}⁩.`, `${dx0Text}.`, `${infText}.`, verdictText];
      if (pairText) parts.push(pairText);
      setLive(parts.join(' '));
    }, 300);
    return () => clearTimeout(id);
  }, [s]);

  const draw = ({ ctx, view, palette: c }: FrameInfo) => {
    const narrow = view.w < 420;
    const split = Math.round(view.h * 0.6);
    const left = narrow ? 44 : 54;
    const boxU = insetBox({ x: 0, y: 0, w: view.w, h: split }, { l: left, r: 10, t: 12, b: 30 });
    const boxL = insetBox({ x: 0, y: split, w: view.w, h: view.h - split }, { l: left, r: 10, t: 12, b: 40 });

    // windows
    const pad = 0.03 * span;
    let xw: [number, number] = [lo - pad, hi + pad];
    let yw = p.yWin(R);
    if (s.zoom) {
      const r = Math.min(Math.max(4 * dx0, 1e-4), span / 2);
      xw = [x0 - r, x0 + r];
      yw = [fx0 - 3 * eps, fx0 + 3 * eps];
    }
    const piAxis = s.preset === 'sin' && !s.zoom;
    const plot = makePlot(boxU, axis(xw[0], xw[1], 'x', piAxis ? PI_TICKS : undefined, piAxis ? piLabel : undefined), axis(yw[0], yw[1], 'f(x)'));
    plotRef.current = plot;
    const { px, py } = plot;

    // ---- upper panel
    ctx.save();
    ctx.beginPath();
    ctx.rect(boxU.x, boxU.y, boxU.w, boxU.h);
    ctx.clip();
    // outside the domain: grey
    ctx.fillStyle = withAlpha(c.ink3, 0.14);
    if (xw[0] < lo) ctx.fillRect(boxU.x, boxU.y, px(lo) - boxU.x, boxU.h);
    if (xw[1] > hi) ctx.fillRect(px(hi), boxU.y, boxU.x + boxU.w - px(hi), boxU.h);
    // the δ(x₀)-band (the largest δ that works at x₀) and the ε-band around f(x₀)
    const bl = px(Math.max(xw[0], x0 - dx0));
    const br = px(Math.min(xw[1], x0 + dx0));
    ctx.fillStyle = c.deltaBand;
    ctx.fillRect(bl, boxU.y, br - bl, boxU.h);
    const yt = py(fx0 + eps);
    const yb = py(fx0 - eps);
    ctx.fillStyle = c.epsBand;
    ctx.fillRect(boxU.x, yt, boxU.w, yb - yt);
    ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = c.eps;
    for (const y of [yt, yb]) {
      ctx.beginPath();
      ctx.moveTo(boxU.x, y);
      ctx.lineTo(boxU.x + boxU.w, y);
      ctx.stroke();
    }
    // the candidate δ: dashed lines at x₀ ± δ
    ctx.strokeStyle = c.delta;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 4]);
    for (const x of [x0 - delta, x0 + delta]) {
      ctx.beginPath();
      ctx.moveTo(px(x), boxU.y);
      ctx.lineTo(px(x), boxU.y + boxU.h);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();

    drawAxes(ctx, plot, c, { grid: false });

    ctx.save();
    ctx.beginPath();
    ctx.rect(boxU.x, boxU.y, boxU.w, boxU.h);
    ctx.clip();
    // the graph
    ctx.strokeStyle = c.curve;
    ctx.lineWidth = p.sketchy ? 1.2 : 2.2;
    ctx.lineJoin = 'round';
    const N = p.sketchy ? 6000 : 700;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i <= N; i++) {
      const x = xw[0] + ((xw[1] - xw[0]) * i) / N;
      const inD = x <= hi && (p.loClosed ? x >= lo : x > lo);
      const y = inD ? p.f(x) : NaN;
      if (!Number.isFinite(y)) {
        started = false;
        continue;
      }
      const yy = Math.max(boxU.y - 50, Math.min(boxU.y + boxU.h + 50, py(y)));
      if (started) ctx.lineTo(px(x), yy);
      else ctx.moveTo(px(x), yy);
      started = true;
    }
    ctx.stroke();

    const dot = (x: number, y: number, r: number, filled: boolean, color: string) => {
      ctx.beginPath();
      ctx.arc(px(x), py(y), r, 0, 2 * Math.PI);
      if (filled) {
        ctx.fillStyle = color;
        ctx.fill();
      } else {
        ctx.fillStyle = c.paper;
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    };
    // the nearest bad points: hollow, on the edge of the ε-band
    for (const b of [at.badLeft, at.badRight]) if (b !== null) dot(b, p.f(b), 5, false, c.pointOut);
    // the point (x₀, f(x₀)): filled, with a ring
    dot(x0, fx0, 5.5, true, c.curve);
    ctx.beginPath();
    ctx.arc(px(x0), py(fx0), 8.5, 0, 2 * Math.PI);
    ctx.strokeStyle = c.eps;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // a bad pair: triangles on the x-axis, hollow squares on the graph, and the value gap
    if (pair) {
      const base = boxU.y + boxU.h;
      for (const x of [pair.x, pair.y]) {
        const sx = px(x);
        ctx.fillStyle = c.delta;
        ctx.beginPath();
        ctx.moveTo(sx, base - 9);
        ctx.lineTo(sx - 4.5, base);
        ctx.lineTo(sx + 4.5, base);
        ctx.closePath();
        ctx.fill();
        const sy = py(p.f(x));
        ctx.fillStyle = c.paper;
        ctx.fillRect(sx - 4.5, sy - 4.5, 9, 9);
        ctx.strokeStyle = c.pointOut;
        ctx.lineWidth = 2;
        ctx.strokeRect(sx - 4.5, sy - 4.5, 9, 9);
      }
      const gx = Math.max(px(pair.x), px(pair.y)) + 12;
      const g1 = py(p.f(pair.x));
      const g2 = py(p.f(pair.y));
      ctx.strokeStyle = c.eps;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(gx - 4, g1);
      ctx.lineTo(gx, g1);
      ctx.lineTo(gx, g2);
      ctx.lineTo(gx - 4, g2);
      ctx.stroke();
    }
    ctx.restore();

    // ---- lower panel: x₀ ↦ δ(x₀)
    const capped = curve.map(([x, d]) => [x, Math.min(d, span)] as [number, number]);
    const top = Math.max(1e-6, Math.min(span, Math.max(delta, ...capped.map(([, d]) => d))) * 1.12);
    const lplot = makePlot(
      boxL,
      axis(lo - pad, hi + pad, 'x₀', s.preset === 'sin' ? PI_TICKS : undefined, s.preset === 'sin' ? piLabel : undefined),
      axis(0, top, 'δ(x₀)'),
    );
    drawAxes(ctx, lplot, c, { grid: false });
    ctx.save();
    ctx.beginPath();
    ctx.rect(boxL.x, boxL.y - 2, boxL.w, boxL.h + 4);
    ctx.clip();
    // the current x₀
    ctx.strokeStyle = withAlpha(c.ink2, 0.6);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(lplot.px(x0), boxL.y);
    ctx.lineTo(lplot.px(x0), boxL.y + boxL.h);
    ctx.stroke();
    // inf δ(x₀): solid, --limit
    if (inf.value < Infinity) {
      const yi = lplot.py(Math.min(inf.value, top));
      ctx.strokeStyle = c.limit;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(boxL.x, yi);
      ctx.lineTo(boxL.x + boxL.w, yi);
      ctx.stroke();
    }
    // the candidate δ: dashed, --delta
    const yd = lplot.py(Math.min(delta, top));
    ctx.strokeStyle = c.delta;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(boxL.x, yd);
    ctx.lineTo(boxL.x + boxL.w, yd);
    ctx.stroke();
    ctx.setLineDash([]);
    // the samples: filled where δ(x₀) ≥ δ, hollow where the candidate fails
    const r = p.sketchy ? 1.6 : 2.2;
    for (const [x, d] of capped) {
      const ok = d >= delta;
      ctx.beginPath();
      ctx.arc(lplot.px(x), lplot.py(d), r, 0, 2 * Math.PI);
      if (ok) {
        ctx.fillStyle = c.pointIn;
        ctx.fill();
      } else {
        ctx.fillStyle = c.paper;
        ctx.fill();
        ctx.strokeStyle = c.pointOut;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }
    // δ at the current x₀
    ctx.beginPath();
    ctx.arc(lplot.px(x0), lplot.py(dx0), 5, 0, 2 * Math.PI);
    ctx.fillStyle = c.curve;
    ctx.fill();
    ctx.restore();
  };

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.2, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  const setFromPointer = (e: PointerEvent) => {
    const plot = plotRef.current;
    if (!plot) return;
    const x = plot.x.min + ((e.offsetX - plot.box.x) / plot.box.w) * (plot.x.max - plot.x.min);
    const xi = x0Index(p, x, R);
    if (xi !== s.xi) userSet({ xi });
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const step = e.shiftKey ? 1 : 10;
      userSet({ xi: Math.max(0, Math.min(X0_STEPS, s.xi + (e.key === 'ArrowRight' ? step : -step))) });
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      userSet({ di: Math.max(0, Math.min(DELTA_MAX_INDEX, s.di + (e.key === 'ArrowUp' ? 1 : -1))) });
    }
  };

  const offered = (props.presets ?? []).filter(isUdId);
  const notes: string[] = [];
  if (p.sketchy) notes.push('ליד 0 הגרף הוא סקיצה: הפונקציה מתנודדת שם אינסוף פעמים.');
  if (!p.loClosed) notes.push('הנקודה 0 אינה בתחום: הדגימות בפס התחתון מתחילות מעט מימין לה.');
  if (at.delta === Infinity || inf.value === Infinity) notes.push('אין נקודה רעה בתחום: הפס התחתון מצייר את δ(x₀) בגובה אורך התחום.');

  const label = `איור חי בשני חלקים. למעלה: הגרף של ⁦${p.text}⁩ על ⁦${p.domainText(R)}⁩, רצועה אופקית ברוחב ε סביב ⁦f(x₀)⁩, ורצועה אנכית סביב x₀ ברוחב ה-δ הגדול ביותר שמתאים ב-x₀; הנקודות הרעות הקרובות ביותר מסומנות בעיגולים ריקים, ו-δ המועמד בקווים מקווקווים. למטה: ה-δ הגדול ביותר כפונקציה של x₀, בנקודות מלאות כשהוא לפחות δ המועמד וריקות כשהוא קטן ממנו, והאינפימום שלו בקו ירוק. ${verdictText} ${pairText} לחיצה על האיור מזיזה את x₀; במקלדת: חצים ימינה ושמאלה מזיזים את x₀, למעלה ולמטה משנים את δ. הפס התחתון דוגם את x₀ על רשת: עדות ולא הוכחה.`;

  return (
    <SimShell
      fig={props.id}
      label={label}
      canvasRef={canvasRef}
      aspect={1.15}
      live={live}
      tasks={tasks}
      cursor="ew-resize"
      onKeyDown={onKeyDown}
      onPointerDown={(e) => {
        dragging.current = true;
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        setFromPointer(e);
      }}
      onPointerMove={(e) => {
        if (dragging.current) setFromPointer(e);
      }}
      onPointerUp={() => {
        dragging.current = false;
      }}
      onReset={() => {
        setS(fresh(props));
        stepKey.current = null;
        setLive('האיור אופס.');
      }}
      readout={
        <>
          <span data-readout="formula">
            <b class="q">⁦{p.text}⁩</b> על <b class="q">⁦{p.domainText(R)}⁩</b>
          </span>
          <span>
            <b class="q" data-readout="eps">ε = {fmt(eps)}</b>, <b class="q" data-readout="delta">δ = {fmt(delta)}</b>
          </span>
          <span data-readout="x0">
            ב-<b class="q">⁦x₀ = {fmt(x0)}⁩</b>: {dx0Text}
          </span>
          <span data-readout="inf">{infText}</span>
          <span data-readout="verdict">{verdictText}</span>
          {pairText && <span data-readout="pair">{pairText}</span>}
          {notes.length > 0 && <span data-readout="note">{notes.join(' ')}</span>}
        </>
      }
      controls={
        <>
          {offered.length > 1 && (
            <div class="group" role="group" aria-label="הפונקציה">
              {offered.map((id) => (
                <Toggle key={id} label={PRESETS[id].name} on={s.preset === id} onChange={() => pickPreset(id)} />
              ))}
            </div>
          )}
          <WideSlider label="ε: המרחק המותר מ-f(x₀)" value={s.ei} min={0} max={EPS_LADDER.length - 1} step={1} format={(v) => fmt(EPS_LADDER[Math.round(v)])} onChange={(v) => userSet({ ei: Math.round(v) })} />
          <WideSlider label="x₀: הנקודה שבודקים" value={s.xi} min={0} max={X0_STEPS} step={1} format={(v) => fmt(x0Of(p, Math.round(v), R))} onChange={(v) => userSet({ xi: Math.round(v) })} />
          <WideSlider label="δ: מועמד ל-δ אחד לכל הנקודות" value={s.di} min={0} max={DELTA_MAX_INDEX} step={1} format={(v) => fmt(deltaOfIndex(Math.round(v)))} onChange={(v) => userSet({ di: Math.round(v) })} />
          {s.preset === 'sqR' && (
            <WideSlider label="R: הקצה הימני של הקטע" value={s.ri} min={0} max={18} step={1} format={(v) => fmt(R_OF(Math.round(v)))} onChange={(v) => userSet({ ri: Math.round(v) })} />
          )}
          <div class="group">
            {p.pair && <Toggle label="זוג נקודות רע" on={s.pairs} onChange={(on) => userSet({ pairs: on })} />}
            <Toggle label="הגדלה סביב x₀" on={s.zoom} onChange={(on) => userSet({ zoom: on })} />
          </div>
          {s.pairs && p.pair && (
            <WideSlider label="n: מספר הזוג" value={s.n} min={1} max={p.pairMax ?? 1} step={1} format={(v) => String(Math.round(v))} onChange={(v) => userSet({ n: Math.round(v) })} />
          )}
        </>
      }
    />
  );
}
