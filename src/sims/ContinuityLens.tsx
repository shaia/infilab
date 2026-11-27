/**
 * ContinuityLens: lesson 4.1's figure, continuity at a point (הגדרה 4.1.1) and Heine's form (טענה 4.1.2). The graph of
 * f near a ∈ D; the ε-band around the value f(a) (horizontal, warm) and the δ-band around a (vertical, cool). Unlike the
 * limit of lesson 3.3, the band is centred on f(a) and x = a is not excluded. Graph points over the δ-band are drawn
 * filled (--point-in) when inside the ε-band and hollow (--point-out) when outside: shape and colour. The value
 * (a, f(a)) is a filled dot; a limit at a that differs from it is a hollow ring in --limit (the removable preset shows
 * both). In Heine's mode a sequence xₙ → a is drawn: triangles on the x-axis, and squares (filled inside the ε-band,
 * hollow outside) at (xₙ, f(xₙ)).
 *
 * Every number comes from src/math/continuity.ts. "δ fits" is checked on a finite sample (evidence, not proof); the
 * limit of f(xₙ) shown is the one the lesson proves, not a computation. The caption must say so.
 *
 * Use:   <Spread figure={ContinuityLens} figureProps={{ preset: 'sq', presets: ['sq', 'removable', 'sign'], eps: 0.3,
 *                                                       delta: 0.5, tasks: ['find-delta', 'no-delta'] }}>
 *        <Step fig="fig-4-1a" set={{ preset: 'sq', eps: 0.1, delta: 0.0488 }}>
 *
 * PROPS (all optional except `id`, which the .astro wrapper takes from the Spread)
 *   preset    'sq' (x² at 1) | 'xsin' (x sin(1/x), f(0) = 0) | 'sign' (sgn at 0) | 'removable' (x² off 1, f(1) = 3)
 *             | 'sqrt0' (√x at 0, D = [0, ∞)) | 'sin-recip' (sin(1/x), f(0) = 0). Default 'sq'.
 *   presets   the presets offered as chips (none or one: no chips).
 *   eps       ε, snapped to the ladder 0.5, 0.3, 0.2, 0.1, 0.05, 0.02, 0.01. Default 0.3.
 *   delta     δ, snapped to 3 significant digits (ladder of `deltaAt`), at most the window's half-width. Default:
 *             half of that.
 *   heine     Heine's mode on. Default false.
 *   seq       the sequence: 'right' (a + c/n) | 'left' (a − c/n) | 'alt' (a + (−1)ⁿc/n) | 'peaks'
 *             (1/(π/2 + 2πn); xsin and sin-recip only). One the preset does not offer is replaced by its first.
 *   zoom      the window shrinks to a ± 3δ and to the values there. Default false.
 *   tasks     task ids below.
 * STEP KEYS  preset, eps, delta, heine, seq, zoom (as the props). Naming a preset resets δ, the sequence and Heine's
 *            mode to the preset's start unless the same step gives them. A step never ticks a task.
 * CONTROLS, in this order: preset chips, [ε] [δ] (range inputs: ε by ladder index, 0.5 → 0 … 0.01 → 6; δ by
 *   `deltaIndex`: 0.0001 → 0, 0.001 → 900, 0.01 → 1800, 0.1 → 2700, 0.05 → 2200), then the toggles "היינה" and
 *   "הגדלה סביב a", then, in Heine's mode, the sequence chips. Keyboard on the canvas: ← → narrow / widen δ, ↓ ↑
 *   narrow / widen ε. Dragging on the canvas sets δ = |x − a|. Reset "איפוס" restores the props' state.
 *   Readouts carry data-readout = "formula" | "value" | "eps" | "delta" | "verdict" | "seq" | "note". A fitting
 *   verdict contains "מתאים"; a failing one never does and contains "מחוץ לרצועה".
 * TASKS (ticked only by the learner's own move of the control the task is about, never by a text step and never in
 *        the exact state the last text step produced)
 *   find-delta    preset sq, ε ≤ 0.1, ε or δ moved, and δ fits.
 *   no-delta      preset sign, ε ≤ 0.5, ε or δ moved to δ ≤ 0.01, and δ fails (it always does).
 *   heine-break   preset sin-recip, Heine on, the sequence or the toggle moved, and the proved limit of f(xₙ) is not
 *                 f(0) (the sequence through the peaks).
 * Nothing moves by itself, so there is no animation for motionAllowed() to gate; the canvas loop honours it.
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import {
  EPS_LADDER,
  PRESETS,
  SEQ_NAME,
  deltaAt,
  deltaIndex,
  deltaMaxIndex,
  inBand,
  isLensId,
  isSeqId,
  presetFails,
  seqApproaches,
  seqFormula,
  seqPoints,
  type LensId,
  type LensPreset,
  type SeqId,
} from '~/math/continuity';
import { markTask } from '~/progress/store';
import { subscribeSteps } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo } from './core/canvas';
import { sci } from './core/format';
import { withAlpha } from './core/ink';
import { drawAxes, insetBox, makePlot, niceTicks, type Axis, type Plot } from './core/plot';
import SimShell, { Toggle, type TaskDef } from './core/SimShell';

const TASK_LABEL: Record<string, string> = {
  'find-delta': 'בפונקציה ⁦x²⁩ ליד ⁦a = 1⁩, בחרו ⁦ε ≤ 0.1⁩ ומצאו בעצמכם δ שמתאים לו.',
  'no-delta': 'בפונקציית הסימן ליד 0, עם ⁦ε ≤ 0.5⁩, נסו בעצמכם δ קטן מאוד (⁦δ ≤ 0.01⁩) וראו שגם הוא נכשל.',
  'heine-break': 'בפונקציה ⁦sin(1/x)⁩ עם ⁦f(0) = 0⁩, הפעילו את מצב היינה ובחרו סדרה ששואפת ל-0 שהערכים עליה אינם שואפים ל-⁦f(0)⁩.',
};

/** how many terms of a Heine sequence are drawn */
const TERMS = 14;
/** graph points marked per side over the δ-band */
const MARKS = 14;

interface State {
  preset: LensId;
  ei: number;
  di: number;
  heine: boolean;
  seq: SeqId;
  zoom: boolean;
}

export interface ContinuityLensProps {
  id: string;
  preset?: LensId;
  presets?: LensId[];
  eps?: number;
  delta?: number;
  heine?: boolean;
  seq?: SeqId;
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
const half = (p: LensPreset) => Math.min(p.a - p.xWin[0], p.xWin[1] - p.a);
const clampDi = (p: LensPreset, di: number) => Math.max(0, Math.min(deltaMaxIndex(p), di));
const startDi = (p: LensPreset, d?: number) => clampDi(p, deltaIndex(typeof d === 'number' && d > 0 ? d : half(p) / 2));
const seqOf = (p: LensPreset, s: unknown): SeqId => (isSeqId(s) && p.seqs.includes(s) ? s : p.seqs[0]);

function fresh(props: ContinuityLensProps): State {
  const preset: LensId = isLensId(props.preset) ? props.preset : 'sq';
  const p = PRESETS[preset];
  return {
    preset,
    ei: epsIndex(props.eps ?? 0.3),
    di: startDi(p, props.delta),
    heine: props.heine ?? false,
    seq: seqOf(p, props.seq),
    zoom: props.zoom ?? false,
  };
}

function applyStep(prev: State, st: Record<string, unknown>): State {
  const next = { ...prev };
  if (isLensId(st.preset) && st.preset !== prev.preset) {
    next.preset = st.preset;
    const p = PRESETS[st.preset];
    next.di = startDi(p);
    next.seq = p.seqs[0];
    next.heine = false;
  }
  const p = PRESETS[next.preset];
  if (typeof st.eps === 'number') next.ei = epsIndex(st.eps);
  if (typeof st.delta === 'number' && st.delta > 0) next.di = clampDi(p, deltaIndex(st.delta));
  if (typeof st.heine === 'boolean') next.heine = st.heine;
  if (st.seq !== undefined) next.seq = seqOf(p, st.seq);
  if (typeof st.zoom === 'boolean') next.zoom = st.zoom;
  return next;
}

/** what the lesson proves about f(xₙ) for this sequence, and what it says about continuity at a */
function heineText(p: LensPreset, s: SeqId): string {
  const L = p.seqLimit[s];
  const fa = fmt(p.fa);
  if (L === null || L === undefined) return `אינם מתכנסים, ובפרט אינם שואפים ל-⁦f(a) = ${fa}⁩: לפי טענה 4.1.2 f אינה רציפה ב-a.`;
  if (L === p.fa) return `שואפים ל-⁦${fmt(L)} = f(a)⁩: הסדרה הזו לבדה אינה מכריעה, כי טענה 4.1.2 דורשת זאת לכל סדרה.`;
  return `שואפים ל-⁦${fmt(L)}⁩ ולא ל-⁦f(a) = ${fa}⁩: לפי טענה 4.1.2 f אינה רציפה ב-a.`;
}

const keyOf = (s: State) => JSON.stringify([s.preset, s.ei, s.di, s.heine, s.seq, s.zoom]);

/** a number for a readout: a typographic minus, 4 significant digits, a·10ⁿ when tiny */
function fmt(v: number): string {
  if (!Number.isFinite(v)) return '∞';
  // floating-point noise (sin(1/xₙ) at xₙ = 1/(2πn) is 1.2·10⁻¹⁶, not 0) is printed as the 0 it stands for
  if (Math.abs(v) < 1e-12) return '0';
  if (Math.abs(v) < 1e-3) return sci(v, 3).replace(/^-/, '−');
  return String(Number(v.toPrecision(4))).replace(/^-/, '−');
}

/**
 * An axis whose tick numbers carry as many decimals as the tick step needs, so neighbouring ticks never print alike
 * (the plot's default keeps 2 significant digits and prints 1.05 as "1.1", next to the tick 1.1).
 */
function axis(min: number, max: number, label: string): Axis {
  const t = niceTicks(min, max);
  const step = t.length > 1 ? t[1] - t[0] : max - min;
  const d = Math.max(0, Math.ceil(-Math.log10(step) - 1e-9));
  return {
    min,
    max,
    label,
    format: (v) => {
      const s = Number(v.toFixed(d)).toString();
      return s === '-0' ? '0' : s.replace(/^-/, '−');
    },
  };
}

/**
 * A slider whose label has a line of its own, so that a long label never squeezes the range input (the shared Slider
 * keeps label, input and value on one row: at 390 px the input shrank to 25 px). Same markup classes otherwise.
 */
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

/** the drawing window: the preset's, or around a when zoomed (wide enough for the values over the δ-band) */
function windowOf(p: LensPreset, s: State): { x: [number, number]; y: [number, number] } {
  if (!s.zoom) return { x: p.xWin, y: p.yWin };
  const d = deltaAt(s.di);
  const eps = EPS_LADDER[s.ei];
  const xr = Math.min(3 * d, half(p));
  const x: [number, number] = [p.a - xr, p.a + xr];
  let lo = p.fa - 2.5 * eps;
  let hi = p.fa + 2.5 * eps;
  for (let k = 0; k <= 200; k++) {
    const y = p.f(x[0] + ((x[1] - x[0]) * k) / 200);
    if (Number.isFinite(y)) {
      lo = Math.min(lo, y);
      hi = Math.max(hi, y);
    }
  }
  if (p.limit !== null) {
    lo = Math.min(lo, p.limit);
    hi = Math.max(hi, p.limit);
  }
  const pad = 0.08 * (hi - lo);
  return { x, y: [Math.max(p.yWin[0], lo - pad), Math.min(p.yWin[1], hi + pad)] };
}

export default function ContinuityLens(props: ContinuityLensProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const plotRef = useRef<Plot | null>(null);
  const stepKey = useRef<string | null>(null);
  const dragging = useRef(false);

  const p = PRESETS[s.preset];
  const eps = EPS_LADDER[s.ei];
  const delta = deltaAt(s.di);
  const fail = presetFails(p, eps, delta);
  const fits = fail === null;

  /** The student's own change: the only path that can tick a task (see the header). */
  const userSet = (patch: Partial<State>) => {
    const next = { ...s, ...patch };
    setS(next);
    if (keyOf(next) === stepKey.current) return;
    const has = (t: string) => props.tasks?.includes(t);
    const q = PRESETS[next.preset];
    const e = EPS_LADDER[next.ei];
    const d = deltaAt(next.di);
    const movedBands = 'ei' in patch || 'di' in patch;
    if (has('find-delta') && movedBands && next.preset === 'sq' && e <= 0.1 && presetFails(q, e, d) === null) markTask(`${props.id}:find-delta`);
    if (has('no-delta') && movedBands && next.preset === 'sign' && e <= 0.5 && d <= 0.01 && presetFails(q, e, d) !== null) markTask(`${props.id}:no-delta`);
    if (has('heine-break') && ('seq' in patch || 'heine' in patch) && next.preset === 'sin-recip' && next.heine && !seqApproaches(q, next.seq)) {
      markTask(`${props.id}:heine-break`);
    }
  };

  const pickPreset = (id: LensId) => {
    if (id === s.preset) return;
    const q = PRESETS[id];
    setS({ ...s, preset: id, di: startDi(q), seq: q.seqs[0], zoom: false });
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

  const pts = s.heine ? seqPoints(p, s.seq, TERMS) : [];
  const limitText = (L: number | null | undefined) => (L === null || L === undefined ? 'אין להם גבול' : `הם שואפים ל-⁦${fmt(L)}⁩`);
  const verdictText = fits
    ? `בכל הנקודות שנבדקו בתחום עם ⁦|x − ${fmt(p.a)}| < ${fmt(delta)}⁩ מתקיים ⁦|f(x) − ${fmt(p.fa)}| < ${fmt(eps)}⁩: ה-δ הזה מתאים (על המדגם).`
    : `יש נקודה בתחום עם ⁦|x − ${fmt(p.a)}| < ${fmt(delta)}⁩ שבה ⁦|f(x) − ${fmt(p.fa)}| ≥ ${fmt(eps)}⁩, למשל ⁦x = ${fmt(fail!)}⁩: הערך שלה מחוץ לרצועה.`;

  useEffect(() => {
    const id = setTimeout(() => {
      const parts = [`⁦${p.text}⁩, ⁦a = ${fmt(p.a)}⁩, ⁦ε = ${fmt(eps)}⁩, ⁦δ = ${fmt(delta)}⁩.`, verdictText];
      if (s.heine) parts.push(`הסדרה ⁦${seqFormula(p, s.seq)}⁩: ${limitText(p.seqLimit[s.seq])}.`);
      setLive(parts.join(' '));
    }, 300);
    return () => clearTimeout(id);
  }, [s]);

  const draw = ({ ctx, view, palette: c }: FrameInfo) => {
    const narrow = view.w < 420;
    const box = insetBox({ x: 0, y: 0, w: view.w, h: view.h }, { l: narrow ? 44 : 54, r: 10, t: 14, b: 44 });
    const win = windowOf(p, s);
    const plot = makePlot(box, axis(win.x[0], win.x[1], 'x'), axis(win.y[0], win.y[1], 'f(x)'));
    plotRef.current = plot;
    const { px, py } = plot;

    ctx.save();
    ctx.beginPath();
    ctx.rect(box.x, box.y, box.w, box.h);
    ctx.clip();

    // outside the domain (√x: x < 0)
    if (s.preset === 'sqrt0' && win.x[0] < 0) {
      ctx.fillStyle = withAlpha(c.ink3, 0.14);
      ctx.fillRect(box.x, box.y, px(0) - box.x, box.h);
    }
    // the δ-band around a (vertical) and the ε-band around f(a) (horizontal)
    const xl = px(p.a - delta);
    const xr = px(p.a + delta);
    ctx.fillStyle = c.deltaBand;
    ctx.fillRect(xl, box.y, xr - xl, box.h);
    const yt = py(p.fa + eps);
    const yb = py(p.fa - eps);
    ctx.fillStyle = c.epsBand;
    ctx.fillRect(box.x, yt, box.w, yb - yt);
    ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = c.delta;
    for (const x of [xl, xr]) {
      ctx.beginPath();
      ctx.moveTo(x, box.y);
      ctx.lineTo(x, box.y + box.h);
      ctx.stroke();
    }
    ctx.strokeStyle = c.eps;
    for (const y of [yt, yb]) {
      ctx.beginPath();
      ctx.moveTo(box.x, y);
      ctx.lineTo(box.x + box.w, y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    // the centre of the ε-band: the value f(a)
    ctx.strokeStyle = withAlpha(c.eps, 0.8);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(box.x, py(p.fa));
    ctx.lineTo(box.x + box.w, py(p.fa));
    ctx.stroke();
    ctx.restore();

    drawAxes(ctx, plot, c, { grid: false });

    // the graph, cut at the preset's breaks
    ctx.save();
    ctx.beginPath();
    ctx.rect(box.x, box.y, box.w, box.h);
    ctx.clip();
    ctx.strokeStyle = c.curve;
    ctx.lineWidth = p.sketchy ? 1.2 : 2.2;
    ctx.lineJoin = 'round';
    const N = p.sketchy ? 6000 : 800;
    ctx.beginPath();
    let started = false;
    let prevX = win.x[0];
    for (let i = 0; i <= N; i++) {
      const x = win.x[0] + ((win.x[1] - win.x[0]) * i) / N;
      const crossed = p.breaks.some((b) => (prevX < b && x >= b) || x === b);
      prevX = x;
      const y = p.f(x);
      if (crossed || !Number.isFinite(y) || p.breaks.includes(x)) {
        started = false;
        continue;
      }
      const yy = Math.max(box.y - 50, Math.min(box.y + box.h + 50, py(y)));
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

    // graph points over the δ-band: filled inside the ε-band, hollow outside
    for (let k = 1; k <= MARKS; k++) {
      for (const sgn of [-1, 1]) {
        const x = p.a + (sgn * delta * (k - 0.5)) / MARKS;
        const y = p.f(x);
        if (!Number.isFinite(y)) continue;
        const ok = inBand(y, p.fa, eps);
        dot(x, y, 3.2, ok, ok ? c.pointIn : c.pointOut);
      }
    }
    // the sampled failing point nearest to a (at a distance ≥ δ/100): a large hollow ring
    if (fail !== null) {
      ctx.beginPath();
      ctx.arc(px(fail), py(p.f(fail)), 7, 0, 2 * Math.PI);
      ctx.strokeStyle = c.pointOut;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
    // one-sided ends at a break (sgn): hollow in the curve colour; a limit that is not the value: hollow, --limit
    if (!p.sketchy) {
      for (const b of p.breaks) {
        const left = p.f(b - 1e-9);
        const right = p.f(b + 1e-9);
        if (p.limit !== null && p.limit !== p.fa) dot(b, p.limit, 5.5, false, c.limit);
        else {
          if (Number.isFinite(left)) dot(b, left, 5, false, c.curve);
          if (Number.isFinite(right)) dot(b, right, 5, false, c.curve);
        }
      }
    }
    // the value (a, f(a)): a filled dot with a ring
    dot(p.a, p.fa, 5.5, true, c.curve);
    ctx.beginPath();
    ctx.arc(px(p.a), py(p.fa), 8.5, 0, 2 * Math.PI);
    ctx.strokeStyle = c.eps;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Heine: xₙ as triangles on the x-axis, (xₙ, f(xₙ)) as squares
    if (s.heine) {
      ctx.font = `600 11px ${c.fontUi}`;
      ctx.direction = 'ltr';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      pts.forEach(([x, y], i) => {
        const sx = px(x);
        if (sx < box.x || sx > box.x + box.w) return;
        const base = box.y + box.h;
        ctx.fillStyle = c.delta;
        ctx.beginPath();
        ctx.moveTo(sx, base - 9);
        ctx.lineTo(sx - 4.5, base);
        ctx.lineTo(sx + 4.5, base);
        ctx.closePath();
        ctx.fill();
        const sy = py(y);
        const ok = inBand(y, p.fa, eps);
        const h = 4.5;
        if (ok) {
          ctx.fillStyle = c.pointIn;
          ctx.fillRect(sx - h, sy - h, 2 * h, 2 * h);
        } else {
          ctx.fillStyle = c.paper;
          ctx.fillRect(sx - h, sy - h, 2 * h, 2 * h);
          ctx.strokeStyle = c.pointOut;
          ctx.lineWidth = 2;
          ctx.strokeRect(sx - h, sy - h, 2 * h, 2 * h);
        }
        if (i < 3) {
          ctx.fillStyle = c.ink;
          ctx.fillText(`x${'₁₂₃'[i]}`, sx, sy - h - 3);
        }
      });
    }
    ctx.restore();
  };

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.5, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  const dMax = deltaMaxIndex(p);
  const setFromPointer = (e: PointerEvent) => {
    const plot = plotRef.current;
    if (!plot) return;
    const x = plot.x.min + ((e.offsetX - plot.box.x) / plot.box.w) * (plot.x.max - plot.x.min);
    const d = Math.abs(x - p.a);
    if (!(d > 0)) return;
    const di = clampDi(p, deltaIndex(d));
    if (di !== s.di) userSet({ di });
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const step = e.shiftKey ? 1 : 25;
      userSet({ di: clampDi(p, s.di + (e.key === 'ArrowRight' ? step : -step)) });
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      userSet({ ei: Math.max(0, Math.min(EPS_LADDER.length - 1, s.ei + (e.key === 'ArrowDown' ? 1 : -1))) });
    }
  };

  const offered = (props.presets ?? []).filter(isLensId);
  const notes: string[] = [];
  if (p.sketchy) notes.push('ליד 0 הגרף הוא סקיצה: הפונקציה מתנודדת שם אינסוף פעמים.');
  if (s.preset === 'sqrt0') notes.push('משמאל ל-0 אין נקודות של התחום (האזור האפור), ולכן נבדקות רק נקודות עם ⁦0 ≤ x < δ⁩.');
  if (p.limit !== null && p.limit !== p.fa) notes.push(`הטבעת הירוקה היא הגבול ⁦${fmt(p.limit)}⁩, והנקודה המלאה היא הערך ⁦f(${fmt(p.a)}) = ${fmt(p.fa)}⁩: הרצועה נבנית סביב הערך.`);

  const label = `איור חי: הגרף של ⁦${p.text}⁩ ליד ⁦a = ${fmt(p.a)}⁩. רצועה אופקית ברוחב ε סביב הערך ⁦f(a) = ${fmt(p.fa)}⁩ ורצועה אנכית ברוחב δ סביב a. נקודות הגרף מעל רצועת ה-δ מלאות כשהן בתוך רצועת ה-ε וחלולות כשהן מחוצה לה. ${verdictText}${s.heine ? ` הסדרה ⁦${seqFormula(p, s.seq)}⁩ מסומנת במשולשים על ציר x ובריבועים על הגרף.` : ''} גררו על האיור כדי לשנות את δ; במקלדת: חצים ימינה ושמאלה משנים את δ, למעלה ולמטה את ε. הבדיקה נעשית על מדגם נקודות: עדות ולא הוכחה.`;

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
            <b class="q">⁦{p.text}⁩</b>, הנקודה <b class="q">⁦a = {fmt(p.a)}⁩</b>
          </span>
          <span data-readout="value">
            הערך <b class="q">⁦f(a) = {fmt(p.fa)}⁩</b>; {p.limit === null ? 'לפונקציה אין גבול ב-a' : <>הגבול ב-a הוא <b class="q">⁦{fmt(p.limit)}⁩</b></>}
          </span>
          <span>
            <b class="q" data-readout="eps">ε = {fmt(eps)}</b>, <b class="q" data-readout="delta">δ = {fmt(delta)}</b>
          </span>
          <span data-readout="verdict">{verdictText}</span>
          {s.heine && (
            <span data-readout="seq">
              הסדרה <b class="q">⁦{seqFormula(p, s.seq)}⁩</b>: ⁦f(x₁), f(x₂), f(x₃) ≈ {pts.slice(0, 3).map(([, y]) => fmt(y)).join(', ')}⁩. לפי ההוכחה בשיעור, ערכי ⁦f(xₙ)⁩ {heineText(p, s.seq)}
            </span>
          )}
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
          <WideSlider label="ε: רוחב רצועת הערכים סביב ⁦f(a)⁩" value={s.ei} min={0} max={EPS_LADDER.length - 1} step={1} format={(v) => fmt(EPS_LADDER[Math.round(v)])} onChange={(v) => userSet({ ei: Math.round(v) })} />
          <WideSlider label="δ: רוחב הרצועה סביב a" value={Math.min(s.di, dMax)} min={0} max={dMax} step={1} format={(v) => fmt(deltaAt(Math.round(v)))} onChange={(v) => userSet({ di: Math.round(v) })} />
          <div class="group">
            <Toggle label="היינה: סדרה ששואפת ל-a" on={s.heine} onChange={(on) => userSet({ heine: on })} />
            <Toggle label="הגדלה סביב a" on={s.zoom} onChange={(on) => userSet({ zoom: on })} />
          </div>
          {s.heine && p.seqs.length > 1 && (
            <div class="group" role="group" aria-label="הסדרה">
              {p.seqs.map((q) => (
                <Toggle key={q} label={SEQ_NAME[q]} on={s.seq === q} onChange={() => userSet({ seq: q })} />
              ))}
            </div>
          )}
        </>
      }
    />
  );
}
