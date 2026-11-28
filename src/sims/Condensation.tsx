/**
 * Condensation: lesson 3.5's figure, Cauchy's condensation test (משפט 3.5.1) and the p-series (3.5.2, 3.5.3).
 *
 * TOP PANEL (n from the series' first index to 2^{k0+K} − 1, linear): the terms aₙ as bars of width 1 (--curve), cut
 * into dyadic blocks [2ᵏ, 2ᵏ⁺¹) by thin vertical lines, each block labelled by k. Per block, two rectangles of width
 * 2ᵏ (bounds on): the upper one, height a_{2ᵏ}, area 2ᵏa_{2ᵏ} (= the condensed term cₖ), --delta, dashed outline
 * with a light --delta-band fill behind the bars ("hollow"); the lower one, height a_{2ᵏ⁺¹}, area 2ᵏa_{2ᵏ⁺¹},
 * --eps, solid outline with an --eps-band fill laid over the bars ("filled"). The bars of block k have area Bₖ,
 * between the two. The selected block is shaded and its bars are drawn in full ink; the others are faded.
 * BOTTOM PANEL (x = the block index k): per block, S_{2ᵏ⁺¹−1} (the series through block k: filled circle, --curve),
 * Tₖ = ∑_{j≤k} 2ʲa_{2ʲ} (the condensed series: hollow square, --curve-2) side by side, and 2S_{2ᵏ} (a short
 * horizontal bar, --ink-2): the chain S_{2ᵏ⁺¹−1} ≤ Tₖ ≤ 2S_{2ᵏ} of the proof, read column by column.
 *
 * Every number is a finite sum from src/math/condensation.ts (Kahan): evidence about the first K blocks, never a proof
 * of convergence. The caption must say so.
 *
 * Use:   <Spread figure={Condensation} figureProps={{ preset: 'harmonic', presets: ['harmonic', 'p2', 'p-real',
 *                'nlog', 'nlog2'], p: 1.5, K: 5, k: 2, tasks: ['harmonic-half', 'ratio-half', 'nlog-condensed'] }}>
 *        <Step fig="fig-3-5a" set={{ preset: 'harmonic', K: 5, k: 3, bounds: true }}>
 *
 * PROPS (all optional except `id`, which the .astro wrapper takes from the Spread)
 *   preset    'harmonic' (1/n) | 'p2' (1/n²) | 'p-real' (1/n^p) | 'nlog' (1/(n ln n), n ≥ 2) | 'nlog2'
 *             (1/(n (ln n)²), n ≥ 2) | 'nlog-real' (1/(n (ln n)^p), n ≥ 2). Default 'harmonic'. The ln presets
 *             start at n = 2 and at block k = 1 ([2, 4)); the others at n = 1 and block k = 0 ({1}).
 *   presets   the presets offered as chips (none or one: no chips).
 *   p         the exponent of 'p-real' and 'nlog-real', snapped to 0.50 … 3.00 by 0.05 (always rational). Default 1.5.
 *             The other presets have their own fixed p (1 or 2); the slider is shown only on the two real presets.
 *   K         the number of blocks drawn, 2 … 8. Default 5.
 *   k         the selected block (absolute index), clamped to k0 … k0 + K − 1. Default 2.
 *   bounds    draw the two rectangles of every block. Default true.
 *   zoom      scale the value axis to the selected block (the taller bars before it are cut). Default false.
 *   tasks     task ids below.
 * STEP KEYS  preset, p, K, k, bounds, zoom (as the props). A step never ticks a task.
 * CONTROLS, in this order: preset chips (group "הטור"), the p slider (only on p-real / nlog-real), the k slider, the K
 *   slider (range inputs, dir="ltr", each with data-control = "p" | "k" | "K"), toggles "מלבני החסמים" and
 *   "זום לבלוק הנבחר". Keyboard on the canvas: ← → move the selected block, ↑ ↓ change p (real presets). A click or
 *   tap on a block (top) or on a column (bottom) selects it. Reset "איפוס" restores the props' state.
 * READOUTS  data-readout = "formula" | "block" | "sums" | "condensed".
 *   formula     [data-preset] = the preset id; [data-p] the p used ("1.5").
 *   block       [data-k] k; [data-from], [data-to] the block's first and last n; [data-lower] 2ᵏa_{2ᵏ⁺¹},
 *               [data-sum] Bₖ, [data-upper] 2ᵏa_{2ᵏ}. Exact text ("1/2", "1/16") when p is an integer in the 1/n^p
 *               family, otherwise 4 significant digits (Bₖ always decimal) after "≈" (outside the span).
 *   sums        [data-S] S_{2ᵏ⁺¹−1}, [data-T] Tₖ (exact as a fraction when p is an integer: "15/8"), [data-2S] 2S_{2ᵏ}.
 *   condensed   [data-cterm] cₖ = 2ᵏa_{2ᵏ}; 1/n^p family: [data-q] the ratio 2^{1−p} ("1/2" exact at p = 2, "1" at
 *               p = 1) and [data-cmp] "<" | "=" | ">" (q against 1, decided on the integer hundredths of p).
 * TASKS (ticked only by the learner's own control, never by a text step, never in the exact state the last step set)
 *   ratio-half      preset p-real, the learner moved p to 2: the condensed series is geometric with ratio 1/2.
 *   ratio-one       preset p-real, the learner moved p to 1: ratio 1, every condensed term is 1.
 *   harmonic-half   p = 1 in the 1/n^p family (harmonic, or p-real at p = 1), the learner moved the selected block to
 *                   some k ≥ 3: the readout shows the block's lower bound 1/2.
 *   nlog-condensed  preset nlog, the learner moved the selected block to some k ≥ 3: cₖ = 1/(k ln 2), a multiple of 1/k.
 * Nothing moves by itself, so there is no animation for motionAllowed() to gate; the canvas loop honours it.
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import {
  P_MAX,
  P_MIN,
  P_STEP,
  PRESETS,
  condensedRatio,
  effectiveP,
  exactTexts,
  isCondId,
  pText,
  pow2Text,
  snapP,
  table,
  term,
  type CondId,
} from '~/math/condensation';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo } from './core/canvas';
import { sci, superscript } from './core/format';
import { withAlpha } from './core/ink';
import { drawAxes, insetBox, makePlot, niceTicks, type Plot } from './core/plot';
import SimShell, { Toggle, type TaskDef } from './core/SimShell';

const TASK_LABEL: Record<string, string> = {
  'ratio-half': 'בטור ⁦1/nᵖ⁩ הזיזו בעצמכם את p עד שהטור המעובה יהיה הנדסי עם מנה ⁦1/2⁩.',
  'ratio-one': 'בטור ⁦1/nᵖ⁩ מצאו בעצמכם את ה-p שבו מנת הטור המעובה היא בדיוק 1.',
  'harmonic-half': 'בטור ⁦1/n⁩ בחרו בעצמכם בלוק ⁦k ≥ 3⁩, וקראו את החסם התחתון של סכום הבלוק.',
  'nlog-condensed': 'בטור ⁦1/(n ln n)⁩ בחרו בעצמכם בלוק ⁦k ≥ 3⁩, והשוו את האיבר המעובה ל-⁦1/k⁩.',
};

const K_MIN = 2;
const K_MAX = 8;

interface State {
  preset: CondId;
  /** p in hundredths (the slider's value) */
  ph: number;
  K: number;
  /** the selected block, absolute index */
  k: number;
  bounds: boolean;
  zoom: boolean;
}

export interface CondensationProps {
  id: string;
  preset?: CondId;
  presets?: CondId[];
  p?: number;
  K?: number;
  k?: number;
  bounds?: boolean;
  zoom?: boolean;
  tasks?: string[];
}

const clampInt = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)));
/** the selected block inside the blocks drawn */
function settle(s: State): State {
  const k0 = PRESETS[s.preset].k0;
  return { ...s, K: clampInt(s.K, K_MIN, K_MAX), k: clampInt(s.k, k0, k0 + clampInt(s.K, K_MIN, K_MAX) - 1) };
}

function fresh(p: CondensationProps): State {
  return settle({
    preset: isCondId(p.preset) ? p.preset : 'harmonic',
    ph: snapP(p.p ?? 1.5),
    K: p.K ?? 5,
    k: p.k ?? 2,
    bounds: p.bounds ?? true,
    zoom: p.zoom ?? false,
  });
}

function applyStep(prev: State, st: StepState): State {
  const next = { ...prev };
  if (isCondId(st.preset)) next.preset = st.preset;
  if (typeof st.p === 'number') next.ph = snapP(st.p);
  if (typeof st.K === 'number') next.K = st.K;
  if (typeof st.k === 'number') next.k = st.k;
  if (typeof st.bounds === 'boolean') next.bounds = st.bounds;
  if (typeof st.zoom === 'boolean') next.zoom = st.zoom;
  return settle(next);
}

const keyOf = (s: State) => `${s.preset}|${s.ph}|${s.K}|${s.k}|${s.bounds}|${s.zoom}`;
const SUB = '₀₁₂₃₄₅₆₇₈₉';
const sub = (k: number) => String(k).split('').map((d) => SUB[Number(d)]).join('');
/** LTR-isolated text (LRI … PDI) for formulas inside Hebrew */
const ltr = (t: string) => `⁦${t}⁩`;
/** 4 significant digits, typographic minus */
const num = (x: number) => sci(x, 4).replace(/^-/, '−');

/** A slider whose label has a line of its own (the shared Slider squeezes the range input at 390 px). */
function WideSlider(p: {
  label: string;
  control: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
  onChange: (v: number) => void;
}) {
  return (
    <label class="slider" style={{ gridTemplateColumns: 'minmax(0, 1fr) auto', rowGap: '2px' }}>
      <span class="slider-label" style={{ gridColumn: '1 / -1', whiteSpace: 'normal' }}>
        {p.label}
      </span>
      <input
        type="range"
        dir="ltr"
        data-control={p.control}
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

/** a small legend swatch for the readout (token colours only) */
const Swatch = (p: { fill: string; border: string; dashed?: boolean }) => (
  <span
    aria-hidden="true"
    style={{
      display: 'inline-block',
      width: '0.9em',
      height: '0.7em',
      marginInline: '0.15em',
      verticalAlign: 'baseline',
      background: p.fill,
      border: `1.5px ${p.dashed ? 'dashed' : 'solid'} ${p.border}`,
    }}
  />
);

export default function Condensation(props: CondensationProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const stepKey = useRef<string | null>(null);
  const plots = useRef<{ top: Plot | null; bot: Plot | null }>({ top: null, bot: null });

  const pr = PRESETS[s.preset];
  const P = effectiveP(s.preset, s.ph);
  const { blocks, rows } = table(s.preset, s.ph, s.K);
  const sel = s.k - pr.k0;
  const blk = blocks[sel];
  const row = rows[sel];
  const exact = exactTexts(s.preset, s.ph, s.k);
  const q = condensedRatio(s.preset, s.ph);
  const qText = q === null ? null : P % 100 === 0 ? (pow2Text(1 - P / 100) as string) : num(q);
  const cmp = P > 100 ? '<' : P === 100 ? '=' : '>';
  const real = pr.fixedP === null;

  /** The student's own change: the only path that can tick a task (see the header). */
  const userSet = (patch: Partial<State>) => {
    const next = settle({ ...s, ...patch });
    setS(next);
    if (keyOf(next) === stepKey.current) return;
    const has = (t: string) => props.tasks?.includes(t);
    const movedP = 'ph' in patch && next.ph !== s.ph;
    const movedK = 'k' in patch && next.k !== s.k;
    const np = effectiveP(next.preset, next.ph);
    const tick = (t: string) => markTask(`${props.id}:${t}`);
    if (has('ratio-half') && movedP && next.preset === 'p-real' && next.ph === 200) tick('ratio-half');
    if (has('ratio-one') && movedP && next.preset === 'p-real' && next.ph === 100) tick('ratio-one');
    if (has('harmonic-half') && movedK && PRESETS[next.preset].family === 'p' && np === 100 && next.k >= 3) tick('harmonic-half');
    if (has('nlog-condensed') && movedK && next.preset === 'nlog' && next.k >= 3) tick('nlog-condensed');
  };

  const pickPreset = (id: CondId) => {
    if (id === s.preset) return;
    userSet({ preset: id });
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

  const k = s.k;
  const ks = sub(k);
  const twoK = `2${superscript(k)}`;
  const lowerName = `${twoK}·a${sub(2 ** (k + 1))}`;
  const upperName = `${twoK}·a${sub(2 ** k)}`;
  const lowerText = exact?.lower ?? num(blk.lower);
  const upperText = exact?.upper ?? num(blk.upper);
  const TText = exact?.T ?? num(row.T);
  const approx = (isExact: boolean) => (isExact ? ' = ' : ' ≈ ');
  const SName = `S${sub(2 ** (k + 1) - 1)}`;
  const S2Name = `2S${sub(2 ** k)}`;
  const firstText =
    pr.n0 === 2 ? ' האיבר הראשון הוא ⁦n = 2⁩ (כי ⁦ln 1 = 0⁩), ולכן הבלוק הראשון הוא ⁦k = 1⁩, האיברים 2 ו-3.' : '';

  useEffect(() => {
    const id = setTimeout(() => {
      setLive(
        [
          `${pr.formula(s.ph)}.`,
          `הבלוק ${ltr(`k = ${k}`)}: האיברים ${ltr(`n = ${blk.from} … ${blk.to}`)}.`,
          `${ltr(`${lowerName}${approx(!!exact)}${lowerText}`)} ≤ ${ltr(`B${ks} ≈ ${num(blk.sum)}`)} ≤ ${ltr(`${upperName}${approx(!!exact)}${upperText}`)}.`,
          `${ltr(`${SName} ≈ ${num(row.S)}`)} ≤ ${ltr(`T${ks}${approx(!!exact)}${TText}`)} ≤ ${ltr(`${S2Name} ≈ ${num(row.S2)}`)}.`,
          q !== null ? `מנת הטור המעובה ${ltr(`q = ${qText}`)}.` : '',
        ].join(' '),
      );
    }, 300);
    return () => clearTimeout(id);
  }, [s]);

  const draw = ({ ctx, view, palette: c }: FrameInfo) => {
    const narrow = view.w < 420;
    const split = Math.round(view.h * 0.56);
    const lm = narrow ? 44 : 54;

    // ---------- top: the terms in dyadic blocks ----------
    const topBox = insetBox({ x: 0, y: 0, w: view.w, h: split }, { l: lm, r: 12, t: 46, b: 44 });
    const xMin = pr.n0 - 0.5;
    const xMax = 2 ** (pr.k0 + s.K) - 0.5;
    const yMax = (s.zoom ? term(s.preset, s.ph, 2 ** k) * 1.15 : term(s.preset, s.ph, pr.n0) * 1.08) || 1;
    // ticks at the block edges 2ᵏ − ½, labelled by the first n of the block; crowded ones dropped from the left
    const edges: number[] = [];
    for (let j = pr.k0; j < pr.k0 + s.K; j++) edges.push(2 ** j - 0.5);
    const tmp = makePlot(topBox, { min: xMin, max: xMax }, { min: 0, max: yMax });
    const kept: number[] = [];
    for (let i = edges.length - 1; i >= 0; i--) {
      if (kept.length === 0 || tmp.px(kept[kept.length - 1]) - tmp.px(edges[i]) >= 22) kept.push(edges[i]);
    }
    const top = makePlot(
      topBox,
      { min: xMin, max: xMax, label: 'n', ticks: kept.reverse(), format: (v) => String(v + 0.5) },
      { min: 0, max: yMax, label: 'aₙ', ticks: niceTicks(0, yMax, 4), format: (v) => num(v) },
    );
    plots.current.top = top;
    const { px, py } = top;

    // the selected block, shaded across the panel
    ctx.save();
    ctx.fillStyle = withAlpha(c.ink3, 0.1);
    ctx.fillRect(px(blk.from - 0.5), topBox.y, px(blk.to + 0.5) - px(blk.from - 0.5), topBox.h);
    ctx.restore();

    drawAxes(ctx, top, c);

    ctx.save();
    ctx.beginPath();
    ctx.rect(topBox.x, topBox.y, topBox.w, topBox.h);
    ctx.clip();
    const rectOf = (b: { from: number; to: number }, h: number): [number, number, number, number] => {
      const x0 = px(b.from - 0.5);
      const x1 = px(b.to + 0.5);
      const y = py(h);
      return [x0, y, x1 - x0, py(0) - y];
    };
    // upper rectangles: a light fill behind the bars
    if (s.bounds) {
      ctx.fillStyle = c.deltaBand;
      for (const b of blocks) ctx.fillRect(...rectOf(b, b.upper / 2 ** b.k));
    }
    // the bars aₙ; the selected block in full ink
    const barW = px(1) - px(0);
    const gap = barW >= 5 ? 1 : 0;
    for (const b of blocks) {
      ctx.fillStyle = b.k === k ? c.curve : withAlpha(c.curve, 0.45);
      for (let n = b.from; n <= b.to; n++) {
        const v = term(s.preset, s.ph, n);
        const x0 = px(n - 0.5);
        const y = py(v);
        ctx.fillRect(x0 + gap / 2, y, Math.max(0.6, barW - gap), py(0) - y);
      }
    }
    if (s.bounds) {
      // lower rectangles: filled over the bars, solid outline
      for (const b of blocks) {
        const r = rectOf(b, b.lower / 2 ** b.k);
        ctx.fillStyle = c.epsBand;
        ctx.fillRect(...r);
        ctx.strokeStyle = c.eps;
        ctx.lineWidth = b.k === k ? 2.2 : 1.4;
        ctx.setLineDash([]);
        ctx.strokeRect(...r);
      }
      // upper rectangles: dashed outline on top
      for (const b of blocks) {
        ctx.strokeStyle = c.delta;
        ctx.lineWidth = b.k === k ? 2.2 : 1.4;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(...rectOf(b, b.upper / 2 ** b.k));
      }
      ctx.setLineDash([]);
    }
    ctx.restore();

    // block separators and labels
    ctx.save();
    ctx.strokeStyle = c.ink3;
    ctx.lineWidth = 1;
    ctx.font = `600 11px ${c.fontUi}`;
    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    for (const b of blocks) {
      const x0 = px(b.from - 0.5);
      const x1 = px(b.to + 0.5);
      ctx.beginPath();
      ctx.moveTo(x0, topBox.y);
      ctx.lineTo(x0, topBox.y + topBox.h);
      ctx.stroke();
      const w = x1 - x0;
      const text = b.k === k ? `k = ${b.k}` : String(b.k);
      if (b.k === k || w >= 14) {
        ctx.fillStyle = b.k === k ? c.ink : c.ink2;
        ctx.font = `${b.k === k ? 700 : 500} ${b.k === k ? 12 : 11}px ${c.fontUi}`;
        ctx.fillText(text, Math.max(topBox.x + 16, Math.min(topBox.x + topBox.w - 16, (x0 + x1) / 2)), topBox.y - 4);
      }
    }
    ctx.restore();

    // ---------- bottom: S, T, 2S per block ----------
    const botBox = insetBox({ x: 0, y: split, w: view.w, h: view.h - split }, { l: lm, r: 12, t: 26, b: 40 });
    const yTop = Math.max(...rows.map((r) => Math.max(r.T, r.S2))) * 1.08;
    const kTicks: number[] = [];
    for (let j = pr.k0; j < pr.k0 + s.K; j++) kTicks.push(j);
    const bot = makePlot(
      botBox,
      { min: pr.k0 - 0.6, max: pr.k0 + s.K - 0.4, label: 'מספר הבלוק k', ticks: kTicks, format: (v) => String(v) },
      { min: 0, max: yTop, ticks: niceTicks(0, yTop, 4), format: (v) => num(v) },
    );
    plots.current.bot = bot;
    ctx.save();
    ctx.fillStyle = withAlpha(c.ink3, 0.1);
    ctx.fillRect(bot.px(k - 0.45), botBox.y, bot.px(k + 0.45) - bot.px(k - 0.45), botBox.h);
    ctx.restore();
    drawAxes(ctx, bot, c);

    // S and T side by side: 7 px either side of the column's centre
    const dx = Math.min(0.3, 7 / (bot.px(1) - bot.px(0)));
    const line = (pts: [number, number][], color: string, dash: number[]) => {
      ctx.save();
      ctx.strokeStyle = withAlpha(color, 0.55);
      ctx.lineWidth = 1.3;
      ctx.setLineDash(dash);
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(bot.px(x), bot.py(y)) : ctx.moveTo(bot.px(x), bot.py(y))));
      ctx.stroke();
      ctx.restore();
    };
    line(rows.map((r) => [r.k - dx, r.S]), c.curve, []);
    line(rows.map((r) => [r.k + dx, r.T]), c.curve2, [5, 3]);
    const half = Math.min(14, (bot.px(1) - bot.px(0)) * 0.32);
    for (const r of rows) {
      const big = r.k === k;
      // 2S_{2ᵏ}: a short bar
      ctx.save();
      ctx.strokeStyle = c.ink2;
      ctx.lineWidth = big ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(bot.px(r.k) - half, bot.py(r.S2));
      ctx.lineTo(bot.px(r.k) + half, bot.py(r.S2));
      ctx.stroke();
      // S: filled circle
      ctx.fillStyle = c.curve;
      ctx.beginPath();
      ctx.arc(bot.px(r.k - dx), bot.py(r.S), big ? 5 : 4, 0, 2 * Math.PI);
      ctx.fill();
      // T: hollow square
      const h = big ? 5 : 4;
      ctx.fillStyle = c.paper;
      ctx.strokeStyle = c.curve2;
      ctx.lineWidth = 2;
      ctx.fillRect(bot.px(r.k + dx) - h, bot.py(r.T) - h, 2 * h, 2 * h);
      ctx.strokeRect(bot.px(r.k + dx) - h, bot.py(r.T) - h, 2 * h, 2 * h);
      ctx.restore();
    }
    // legend, above the panel, LTR math labels
    ctx.save();
    ctx.font = `600 11px ${c.fontUi}`;
    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    let lx = botBox.x + 4;
    const ly = botBox.y - 12;
    ctx.fillStyle = c.curve;
    ctx.beginPath();
    ctx.arc(lx + 4, ly, 4, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = c.ink;
    ctx.fillText('S', lx + 12, ly);
    lx += 12 + ctx.measureText('S').width + 14;
    ctx.fillStyle = c.paper;
    ctx.strokeStyle = c.curve2;
    ctx.lineWidth = 2;
    ctx.fillRect(lx, ly - 4, 8, 8);
    ctx.strokeRect(lx, ly - 4, 8, 8);
    ctx.fillStyle = c.ink;
    ctx.fillText('T', lx + 13, ly);
    lx += 13 + ctx.measureText('T').width + 14;
    ctx.strokeStyle = c.ink2;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx + 14, ly);
    ctx.stroke();
    ctx.fillText('2S', lx + 19, ly);
    ctx.restore();
  };

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.1, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      userSet({ k: s.k + (e.key === 'ArrowRight' ? 1 : -1) });
    } else if (real && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      userSet({ ph: Math.max(P_MIN, Math.min(P_MAX, s.ph + (e.key === 'ArrowUp' ? P_STEP : -P_STEP))) });
    }
  };

  /** a click or tap selects the block under it */
  const onPointerDown = (e: PointerEvent) => {
    const el = e.currentTarget as HTMLCanvasElement;
    const r = el.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    const { top, bot } = plots.current;
    const inside = (p: Plot) => x >= p.box.x && x <= p.box.x + p.box.w && y >= p.box.y - 20 && y <= p.box.y + p.box.h;
    const value = (p: Plot) => p.x.min + ((x - p.box.x) / p.box.w) * (p.x.max - p.x.min);
    if (top && inside(top)) {
      const n = Math.max(pr.n0, Math.round(value(top)));
      userSet({ k: Math.floor(Math.log2(n)) });
    } else if (bot && inside(bot)) userSet({ k: Math.round(value(bot)) });
  };

  const offered = props.presets ?? [];
  const rangeName = `${twoK} … ${`2${superscript(k + 1)}`}−1`;
  return (
    <SimShell
      fig={props.id}
      label={`איור חי: איברי הטור ${pr.formula(s.ph)} כעמודות מעל n, בבלוקים ${ltr('[2ᵏ, 2ᵏ⁺¹)')}, ${s.K} בלוקים.${s.bounds ? ' בכל בלוק שני מלבנים ברוחב 2ᵏ: עליון מקווקו בגובה האיבר הראשון של הבלוק, ותחתון מלא בגובה האיבר הראשון של הבלוק הבא; סכום העמודות של הבלוק ביניהם.' : ''} בחלק התחתון, לכל בלוק k: הסכום החלקי של הטור עד סוף הבלוק (עיגול מלא), הסכום החלקי של הטור המעובה (ריבוע חלול), ופעמיים הסכום החלקי עד תחילת הבלוק (קו קצר). הבלוק הנבחר k = ${k}. במקלדת: חץ ימינה ושמאלה בוחרים בלוק${real ? ', חץ למעלה ולמטה משנים את p' : ''}.`}
      canvasRef={canvasRef}
      aspect={1.1}
      live={live}
      tasks={tasks}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      cursor="pointer"
      onReset={() => {
        setS(fresh(props));
        setLive('האיור אופס.');
      }}
      readout={
        <>
          <span data-readout="formula" data-preset={s.preset}>
            <b class="q">{ltr(pr.formula(s.ph))}</b> (<b class="q">{ltr('p = ')}<span data-p>{pText(P)}</span></b>).
            {firstText}
          </span>
          <span data-readout="block">
            הבלוק <b class="q">{ltr('k = ')}<span data-k>{k}</span></b>: האיברים{' '}
            <b class="q">
              {ltr('n = ')}
              <span data-from>{blk.from}</span>
              {ltr(' … ')}
              <span data-to>{blk.to}</span>
            </b>{' '}
            ({ltr(rangeName)}, {blk.to - blk.from + 1} איברים).{' '}
            <Swatch fill="var(--eps-band)" border="var(--eps)" />
            חסם תחתון <b class="q">{ltr(`${lowerName}${approx(!!exact)}`)}<span data-lower>{ltr(lowerText)}</span></b>{' '}
            ≤ סכום הבלוק <b class="q">{ltr(`B${ks} ≈ `)}<span data-sum>{ltr(num(blk.sum))}</span></b> ≤{' '}
            <Swatch fill="var(--delta-band)" border="var(--delta)" dashed />
            חסם עליון <b class="q">{ltr(`${upperName}${approx(!!exact)}`)}<span data-upper>{ltr(upperText)}</span></b>
          </span>
          <span data-readout="sums">
            <b class="q">{ltr(`${SName} ≈ `)}<span data-S>{ltr(num(row.S))}</span></b> ≤{' '}
            <b class="q">{ltr(`T${ks}${approx(!!exact)}`)}<span data-T>{ltr(TText)}</span></b> ≤{' '}
            <b class="q">{ltr(`${S2Name} ≈ `)}<span data-2S>{ltr(num(row.S2))}</span></b>
          </span>
          <span data-readout="condensed">
            האיבר המעובה <b class="q">{ltr(`c${ks} = ${twoK}·a${sub(2 ** k)}${approx(!!exact)}`)}<span data-cterm>{ltr(upperText)}</span></b>
            {'; '}
            {ltr(`2ᵏ·a(2ᵏ) = ${pr.condensedFormula(s.ph)}`)}.
            {q !== null ? (
              <>
                {' '}
                הטור המעובה הנדסי, עם מנה <b class="q">{ltr(`q = 2^(1−p)${P % 100 === 0 ? ' = ' : ' ≈ '}`)}<span data-q>{ltr(qText as string)}</span></b>
                ; <b class="q">{ltr('q ')}<span data-cmp>{cmp}</span>{ltr(' 1')}</b>.
              </>
            ) : (
              <> כלומר {ltr(`(1/ln 2)^${pText(P)}`)} כפול {ltr(`1/k^${pText(P)}`)}: טור של p במשתנה k.</>
            )}
          </span>
        </>
      }
      controls={
        <>
          {offered.length > 1 && (
            <div class="group" role="group" aria-label="הטור">
              {offered.map((id) => (
                <Toggle key={id} label={PRESETS[id].name} on={s.preset === id} onChange={() => pickPreset(id)} />
              ))}
            </div>
          )}
          {real && (
            <WideSlider
              label="p: המעריך"
              control="p"
              value={s.ph}
              min={P_MIN}
              max={P_MAX}
              step={P_STEP}
              format={(v) => pText(v)}
              onChange={(v) => userSet({ ph: snapP(v / 100) })}
            />
          )}
          <WideSlider
            label="k: הבלוק הנבחר"
            control="k"
            value={s.k}
            min={pr.k0}
            max={pr.k0 + s.K - 1}
            step={1}
            format={(v) => String(v)}
            onChange={(v) => userSet({ k: Math.round(v) })}
          />
          <WideSlider
            label="K: כמה בלוקים מצוירים"
            control="K"
            value={s.K}
            min={K_MIN}
            max={K_MAX}
            step={1}
            format={(v) => String(v)}
            onChange={(v) => userSet({ K: Math.round(v) })}
          />
          <div class="group">
            <Toggle label="מלבני החסמים" on={s.bounds} onChange={(on) => userSet({ bounds: on })} />
            <Toggle label="זום לבלוק הנבחר" on={s.zoom} onChange={(on) => userSet({ zoom: on })} />
          </div>
        </>
      }
    />
  );
}
