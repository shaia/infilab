/**
 * PartialSums: chapter 3's shared figure for series (lessons 3.2, 3.3, 3.4, 3.6, 3.7, 3.8, 3.10, 3.11). The x axis is
 * the index n; the y axis carries terms, partial sums, ratios or partial products, by mode. Every number comes from
 * src/math/series.ts: partial sums by compensated summation, the limit line only where the course proves the sum
 * (`SERIES[id].sum`, with `sumBy`), the lim sup / lim inf lines of the ratio and root sequences only from their exact
 * proved values; the sup / inf over the drawn window are evidence and are labelled so. Every caption must say that a
 * picture of finitely many partial sums is evidence, never proof.
 *
 * Use:   <Spread figure={PartialSums} figureProps={{ mode: 'sums', preset: 'geom-half', presets: ['geom-half',
 *                                                    'telescoping', 'harmonic'], N: 30, eps: 0.1, tasks: ['band-from'] }}>
 *        <Step fig="fig-3-2a" set={{ preset: 'telescoping', N: 20 }} id="telescoping">
 *
 * PROPS (all optional except `id`, which the .astro wrapper takes from the Spread)
 *   mode      'sums' | 'cauchy' | 'group' | 'compare' | 'tests' | 'alternating' | 'dirichlet' | 'product' |
 *             'products'. Default 'sums'.
 *   preset    a SeriesId that fits the mode (`fitsMode`); default DEFAULT_PRESET[mode].
 *   presets   chips offered (those that fit the current mode; none or one: no chips).
 *   preset2   compare: the dominating series bₙ; product: the second factor. Default DEFAULT_PRESET2[mode].
 *   presets2  chips for preset2.
 *   N         the last index drawn: [3, 200] ([2, 30] in product). Default 30 (product 10).
 *   eps       ε, snapped to EPS_LADDER (0.5 … 0.01). Default 0.1.
 *   band      the ε-band (sums, alternating, products: around the proved limit; cauchy: around S_n). Default true.
 *   n, m      cauchy: the block a_{n+1} + … + a_m, start − 1 ≤ n < m ≤ N. Default 10, 20.
 *   g         group: the group length 1 … 8, or 0 = runs of constant sign. Default 2.
 *   n0        tests: the start of the tail whose window sup / inf are drawn. Default 1.
 *   grid      product: the table of a_k b_l below the plot. Default true.
 *   diag      product: the diagonal k + l = diag of the table, 0 … 6. Default 3.
 *   abs       dirichlet: also the partial sums of ∑|aₙ|. Default false.
 *   tasks     task ids (TASK_LABEL below; conditions in `checkTasks`).
 * STEP KEYS  every prop except id and tasks. A step that changes the mode without a preset that fits it switches to
 *            the mode's default preset. A step never ticks a task.
 * CONTROLS, in this order: preset chips, preset2 chips, range inputs (dir="ltr"): N first, then by mode — cauchy: n, m,
 *   ε; sums / alternating / products: ε (only when the preset's limit is drawn, i.e. it has `bandBound`); group: g;
 *   tests: n₀; product: diag (only with the table) — then toggles: band (cauchy; sums / alternating / products with a
 *   drawn limit), grid (product), abs (dirichlet). Keyboard on the canvas: ← → change N. Reset "איפוס" restores the
 *   props' state. A legend of the marks is the readout data-readout="legend".
 * READOUTS  data-readout = formula | partial ([data-n], [data-sn]) | error ([data-rem]) | band ([data-last]) | block
 *   ([data-block], [data-verdict], [data-worst]) | group ([data-gsum]) | compare ([data-sa], [data-sb], [data-fail]) |
 *   tests ([data-ratio-sup], [data-ratio-inf], [data-root-sup], [data-root-inf]) | alternating ([data-next],
 *   [data-interval]) | dirichlet ([data-bn], [data-bmax]) | product ([data-cn], [data-csum], [data-ab]) | products
 *   ([data-pn], [data-sn]). Numbers by `fmt` (6 significant digits, "−").
 * Nothing moves by itself, so there is no animation for motionAllowed() to gate; the canvas loop honours it.
 */

import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import {
  DEFAULT_PRESET,
  DEFAULT_PRESET2,
  DOMINATED,
  EPS_LADDER,
  N_MAX,
  SERIES,
  absPartialSums,
  blockSum,
  cauchyCoeffs,
  dirichletB,
  epsIndex,
  fitsMode,
  fmt,
  groupEnds,
  groupedTerms,
  isMode,
  isSeriesId,
  lastOutside,
  partialProducts,
  partialSums,
  productGrid,
  productOfSums,
  ratioSeq,
  remainder,
  rootSeq,
  termsOf,
  windowSupInf,
  worstBlock,
  type Mode,
  type SeriesId,
} from '~/math/series';
import { markTask } from '~/progress/store';
import { subscribeSteps, type StepState } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { withAlpha } from './core/ink';
import { drawAxes, insetBox, makePlot, type Box, type Plot } from './core/plot';
import SimShell, { Toggle, type TaskDef } from './core/SimShell';

const TASK_LABEL: Record<string, string> = {
  'band-from': 'עם ⁦ε ≤ 0.1⁩, הגדילו את ⁦N⁩ עד שהסכום החלקי האחרון נכנס לרצועה ונשאר בה.',
  'harmonic-3': 'בטור ⁦∑1/n⁩, הגדילו את ⁦N⁩ עד שהסכום החלקי עובר את ⁦3⁩.',
  'cauchy-double': 'בטור ⁦∑1/n⁩, קבעו ⁦m = 2n⁩ וקראו את סכום הקטע.',
  'cauchy-small': 'בטור מתכנס, עם ⁦ε ≤ 0.1⁩ וחלון של לפחות 10 איברים, הזיזו את ⁦n⁩ עד שכל הסכומים בחלון קרובים ל-⁦Sₙ⁩ פחות מ-⁦ε⁩.',
  'group-grandi': 'בטור ⁦1 − 1 + 1 − …⁩, קבצו את האיברים בזוגות.',
  'group-sign': 'בטור הבלוקים, קבצו לפי סימן: כל קבוצה היא רצף של איברים בעלי אותו סימן.',
  'compare-converge': 'בזוג שבו ⁦aₙ ≤ bₙ⁩ ו-⁦∑bₙ⁩ מתכנס, הגדילו את ⁦N⁩ ל-50 לפחות.',
  'compare-diverge': 'בזוג ⁦1/n ≤ 1/√n⁩, הגדילו את ⁦N⁩ עד שהסכום החלקי של ⁦∑1/n⁩ עובר את ⁦3⁩.',
  'tests-ratio-fails': 'בחרו את הסדרה ⁦2^(−n+(−1)ⁿ)⁩ והשוו את המנות לשורשים.',
  'tests-diverge': 'בחרו טור שבו מבחן המנה מכריע שהטור מתבדר.',
  'alt-error': 'בטור ⁦∑(−1)ⁿ⁺¹/n⁩, עם ⁦ε ≤ 0.1⁩, הגדילו את ⁦N⁩ עד שהאיבר הבא ⁦aₙ₊₁⁩ קטן מ-⁦ε⁩.',
  'alt-nonmono': 'בטור המתחלף שאינו מונוטוני, הגדילו את ⁦N⁩ עד שהסכום החלקי עובר את ⁦2⁩.',
  'dir-bound': 'הגדילו את ⁦N⁩ ל-100 לפחות ובדקו שהסכומים ⁦Bₙ⁩ נשארים ברצועה.',
  'dir-abs': 'הוסיפו את הסכומים החלקיים של הערכים המוחלטים.',
  'prod-diag': 'הזיזו את האלכסון בטבלה ל-⁦n ≥ 3⁩ וקראו את ⁦cₙ⁩.',
  'prod-diverge': 'בחרו בשני הטורים את ⁦(−1)ⁿ/√(n+1)⁩.',
  'prod-limit': 'עם ⁦ε ≤ 0.05⁩, הגדילו את ⁦N⁩ עד שהמכפלה החלקית קרובה לגבול פחות מ-⁦ε⁩.',
  'prod-zero': 'בחרו את המכפלה ⁦∏(1 − 1/n)⁩.',
};

const G = 6; // the product table is (G + 1) × (G + 1)

interface State {
  mode: Mode;
  preset: SeriesId;
  preset2: SeriesId;
  N: number;
  /** index into EPS_LADDER */
  ei: number;
  band: boolean;
  n: number;
  m: number;
  g: number;
  n0: number;
  grid: boolean;
  diag: number;
  abs: boolean;
}

export interface PartialSumsProps {
  id: string;
  mode?: Mode;
  preset?: SeriesId;
  presets?: SeriesId[];
  preset2?: SeriesId;
  presets2?: SeriesId[];
  N?: number;
  eps?: number;
  band?: boolean;
  n?: number;
  m?: number;
  g?: number;
  n0?: number;
  grid?: boolean;
  diag?: number;
  abs?: boolean;
  tasks?: string[];
}

const clampInt = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)));
const nRange = (mode: Mode): [number, number] => (mode === 'product' ? [2, 30] : [3, N_MAX]);

/** bring every index into its range, after any change */
function tidy(s: State): State {
  const t = { ...s };
  if (!fitsMode(t.mode, t.preset)) t.preset = DEFAULT_PRESET[t.mode];
  const d2 = DEFAULT_PRESET2[t.mode];
  if (d2 && !fitsMode(t.mode, t.preset2)) t.preset2 = d2;
  const [lo, hi] = nRange(t.mode);
  t.N = clampInt(t.N, lo, hi);
  const st = SERIES[t.preset].start;
  t.n = clampInt(t.n, Math.max(0, st - 1), t.N - 1);
  t.m = clampInt(t.m, t.n + 1, t.N);
  t.g = clampInt(t.g, 0, 8);
  t.n0 = clampInt(t.n0, Math.max(1, st), t.N - 1);
  t.diag = clampInt(t.diag, 0, G);
  t.ei = clampInt(t.ei, 0, EPS_LADDER.length - 1);
  return t;
}

function fresh(p: PartialSumsProps): State {
  const mode = isMode(p.mode) ? p.mode : 'sums';
  return tidy({
    mode,
    preset: isSeriesId(p.preset) ? p.preset : DEFAULT_PRESET[mode],
    preset2: isSeriesId(p.preset2) ? p.preset2 : (DEFAULT_PRESET2[mode] ?? 'geom-half'),
    N: p.N ?? (mode === 'product' ? 10 : 30),
    ei: epsIndex(p.eps ?? 0.1),
    band: p.band ?? true,
    n: p.n ?? 10,
    m: p.m ?? 20,
    g: p.g ?? 2,
    n0: p.n0 ?? 1,
    grid: p.grid ?? true,
    diag: p.diag ?? 3,
    abs: p.abs ?? false,
  });
}

function applyStep(prev: State, st: StepState): State {
  const next = { ...prev };
  if (isMode(st.mode)) next.mode = st.mode;
  if (isSeriesId(st.preset)) next.preset = st.preset;
  if (isSeriesId(st.preset2)) next.preset2 = st.preset2;
  if (typeof st.N === 'number') next.N = st.N;
  if (typeof st.eps === 'number') next.ei = epsIndex(st.eps);
  if (typeof st.band === 'boolean') next.band = st.band;
  if (typeof st.n === 'number') next.n = st.n;
  if (typeof st.m === 'number') next.m = st.m;
  if (typeof st.g === 'number') next.g = st.g;
  if (typeof st.n0 === 'number') next.n0 = st.n0;
  if (typeof st.grid === 'boolean') next.grid = st.grid;
  if (typeof st.diag === 'number') next.diag = st.diag;
  if (typeof st.abs === 'boolean') next.abs = st.abs;
  return tidy(next);
}

const keyOf = (s: State) =>
  [s.mode, s.preset, s.preset2, s.N, s.ei, s.band, s.n, s.m, s.g, s.n0, s.grid, s.diag, s.abs].join('|');

/** The tasks the learner's own change completes (the step check is done by the caller). */
function checkTasks(next: State, patch: Partial<State>, has: (t: string) => boolean, tick: (t: string) => void) {
  const changed = (...keys: (keyof State)[]) => keys.some((k) => k in patch);
  const p = SERIES[next.preset];
  const eps = EPS_LADDER[next.ei];
  const S = () => partialSums(next.preset, next.N)[next.N];
  if (next.mode === 'sums') {
    const last = lastOutside(next.preset, eps);
    if (has('band-from') && changed('N', 'preset', 'ei') && eps <= 0.1 && last !== null && next.N > last) tick('band-from');
    if (has('harmonic-3') && changed('N', 'preset') && next.preset === 'harmonic' && S() >= 3) tick('harmonic-3');
  }
  if (next.mode === 'cauchy') {
    if (has('cauchy-double') && changed('n', 'm', 'preset') && next.preset === 'harmonic' && next.n >= 1 && next.m === 2 * next.n) tick('cauchy-double');
    if (has('cauchy-small') && changed('n', 'm', 'ei', 'preset') && p.converges && eps <= 0.1 && next.m - next.n >= 10 && worstBlock(next.preset, next.n, next.m) < eps) tick('cauchy-small');
  }
  if (next.mode === 'group') {
    if (has('group-grandi') && changed('g', 'preset') && next.preset === 'grandi' && next.g === 2) tick('group-grandi');
    if (has('group-sign') && changed('g', 'preset') && next.preset === 'blocks' && next.g === 0) tick('group-sign');
  }
  if (next.mode === 'compare') {
    const pair = DOMINATED.find((d) => d.a === next.preset && d.b === next.preset2);
    if (has('compare-converge') && changed('N', 'preset', 'preset2') && pair?.converges && next.N >= 50) tick('compare-converge');
    if (has('compare-diverge') && changed('N', 'preset', 'preset2') && pair && !pair.converges && next.preset === 'harmonic' && S() >= 3) tick('compare-diverge');
  }
  if (next.mode === 'tests') {
    if (has('tests-ratio-fails') && changed('preset', 'n0', 'N') && next.preset === 'ratio-fails') tick('tests-ratio-fails');
    if (has('tests-diverge') && changed('preset') && next.preset === 'fact-pow3') tick('tests-diverge');
  }
  if (next.mode === 'alternating') {
    if (has('alt-error') && changed('N', 'ei', 'preset') && next.preset === 'alt-harmonic' && eps <= 0.1 && Math.abs(p.a(next.N + 1)) < eps) tick('alt-error');
    if (has('alt-nonmono') && changed('N', 'preset') && next.preset === 'alt-nonmono' && S() > 2) tick('alt-nonmono');
  }
  if (next.mode === 'dirichlet') {
    if (has('dir-bound') && changed('N', 'preset') && p.dirichlet && next.N >= 100) tick('dir-bound');
    if (has('dir-abs') && changed('abs') && next.abs) tick('dir-abs');
  }
  if (next.mode === 'product') {
    if (has('prod-diag') && changed('diag') && next.grid && next.diag >= 3) tick('prod-diag');
    if (has('prod-diverge') && changed('preset', 'preset2') && next.preset === 'sqrt-alt' && next.preset2 === 'sqrt-alt') tick('prod-diverge');
  }
  if (next.mode === 'products') {
    const r = remainder(next.preset, next.N);
    if (has('prod-limit') && changed('N', 'ei', 'preset') && eps <= 0.05 && p.rem && r !== null && Math.abs(r) < eps) tick('prod-limit');
    if (has('prod-zero') && changed('preset') && next.preset === 'prod-half') tick('prod-zero');
  }
}

const SUB = '₀₁₂₃₄₅₆₇₈₉';
const sub = (k: number) => String(k).split('').map((d) => SUB[Number(d)]).join('');
/** LTR-isolated text (LRI … PDI) for formulas inside Hebrew */
const ltr = (t: string) => `⁦${t}⁩`;
const epsText = (i: number) => String(EPS_LADDER[i]);

/* ---------- drawing helpers ---------- */

function yRange(values: number[], pad = 0.08): [number, number] {
  let lo = 0;
  let hi = 0;
  for (const v of values) {
    if (!Number.isFinite(v)) continue;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  if (hi - lo < 1e-9) hi = lo + 1;
  const p = (hi - lo) * pad;
  return [lo - p, hi + p];
}

const finite = (xs: number[]) => xs.filter((v) => Number.isFinite(v));

function axes(ctx: CanvasRenderingContext2D, c: Palette, box: Box, x0: number, x1: number, y: [number, number], ylabel: string, xlabel = 'n'): Plot {
  const plot = makePlot(box, { min: x0, max: x1, label: xlabel || undefined, format: (v) => String(v) }, { min: y[0], max: y[1], label: ylabel });
  drawAxes(ctx, plot, c);
  if (y[0] < 0 && y[1] > 0) {
    ctx.save();
    ctx.strokeStyle = c.ink3;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(box.x, plot.py(0));
    ctx.lineTo(box.x + box.w, plot.py(0));
    ctx.stroke();
    ctx.restore();
  }
  return plot;
}

function clipTo(ctx: CanvasRenderingContext2D, box: Box) {
  ctx.beginPath();
  ctx.rect(box.x - 6, box.y - 6, box.w + 12, box.h + 12);
  ctx.clip();
}

function hline(ctx: CanvasRenderingContext2D, plot: Plot, v: number, color: string, width: number, dash: number[], x0?: number) {
  if (!(v >= plot.y.min && v <= plot.y.max)) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(x0 ?? plot.box.x, plot.py(v));
  ctx.lineTo(plot.box.x + plot.box.w, plot.py(v));
  ctx.stroke();
  ctx.restore();
}

/**
 * A label just above (or below) a horizontal line, at the left end of the plot (the right end is under the
 * stage's reset and fullscreen buttons), on a paper backing so points behind it do not blur it.
 */
function lineLabel(ctx: CanvasRenderingContext2D, c: Palette, plot: Plot, text: string, v: number, color: string, below = false) {
  if (!(v >= plot.y.min && v <= plot.y.max)) return;
  ctx.save();
  ctx.font = `600 11px ${c.fontUi}`;
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.textBaseline = below ? 'top' : 'bottom';
  const x = plot.box.x + 4;
  const y = plot.py(v) + (below ? 3 : -3);
  const w = ctx.measureText(text).width;
  ctx.fillStyle = withAlpha(c.paper, 0.8);
  ctx.fillRect(x - 2, below ? y - 1 : y - 13, w + 4, 14);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function band(ctx: CanvasRenderingContext2D, c: Palette, plot: Plot, center: number, eps: number, x0?: number, x1?: number) {
  const { box } = plot;
  const yt = plot.py(Math.min(plot.y.max, center + eps));
  const yb = plot.py(Math.max(plot.y.min, center - eps));
  const xa = x0 ?? box.x;
  const xb = x1 ?? box.x + box.w;
  ctx.save();
  ctx.fillStyle = c.epsBand;
  ctx.fillRect(xa, yt, xb - xa, yb - yt);
  ctx.strokeStyle = withAlpha(c.eps, 0.7);
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 3]);
  for (const y of [plot.py(center + eps), plot.py(center - eps)]) {
    if (y < box.y || y > box.y + box.h) continue;
    ctx.beginPath();
    ctx.moveTo(xa, y);
    ctx.lineTo(xb, y);
    ctx.stroke();
  }
  ctx.restore();
}

type Shape = 'dot' | 'square' | 'diamond';

/** a marker: filled (colour `fill`) or hollow (paper inside, outline `stroke`); shapes differ as well as colours */
function marker(ctx: CanvasRenderingContext2D, c: Palette, x: number, y: number, r: number, shape: Shape, fill: string | null, stroke?: string) {
  ctx.save();
  ctx.beginPath();
  if (shape === 'dot') ctx.arc(x, y, r, 0, 2 * Math.PI);
  else if (shape === 'square') ctx.rect(x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8);
  else {
    ctx.moveTo(x, y - r * 1.25);
    ctx.lineTo(x + r * 1.1, y);
    ctx.lineTo(x, y + r * 1.25);
    ctx.lineTo(x - r * 1.1, y);
    ctx.closePath();
  }
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  } else {
    ctx.fillStyle = c.paper;
    ctx.fill();
    ctx.strokeStyle = stroke ?? c.pointOut;
    ctx.lineWidth = Math.max(1.3, r * 0.45);
    ctx.stroke();
  }
  ctx.restore();
}

/** a polyline through (n, v[n]) for n in [from, to], skipping NaN */
function polyline(ctx: CanvasRenderingContext2D, plot: Plot, v: number[], from: number, to: number, color: string, width: number, dash: number[] = [], step = 1) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.setLineDash(dash);
  ctx.beginPath();
  let started = false;
  for (let n = from; n <= to; n += step) {
    const y = v[n];
    if (!Number.isFinite(y)) {
      started = false;
      continue;
    }
    if (started) ctx.lineTo(plot.px(n), plot.py(y));
    else ctx.moveTo(plot.px(n), plot.py(y));
    started = true;
  }
  ctx.stroke();
  ctx.restore();
}

/** a vertical bracket from y1 to y2 at x, with end caps */
function bracket(ctx: CanvasRenderingContext2D, x: number, y1: number, y2: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(x - 5, y1);
  ctx.lineTo(x, y1);
  ctx.lineTo(x, y2);
  ctx.lineTo(x - 5, y2);
  ctx.stroke();
  ctx.restore();
}

/** an up chevron at the top edge for a value above the plot */
function upChevron(ctx: CanvasRenderingContext2D, x: number, top: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x - 4, top + 6);
  ctx.lineTo(x, top + 1);
  ctx.lineTo(x + 4, top + 6);
  ctx.stroke();
  ctx.restore();
}

function text(ctx: CanvasRenderingContext2D, c: Palette, t: string, x: number, y: number, color: string, align: CanvasTextAlign = 'left', size = 11, maxWidth?: number) {
  ctx.save();
  ctx.font = `600 ${size}px ${c.fontUi}`;
  ctx.direction = 'ltr';
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  if (maxWidth !== undefined) ctx.fillText(t, x, y, maxWidth);
  else ctx.fillText(t, x, y);
  ctx.restore();
}

/** A slider whose label has a line of its own (the shared Slider squeezes the range input at 390 px). */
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

/** the key to the canvas's marks, in the readout (shapes as well as colours) */
const LEGEND: Record<Mode, (s: State, banded: boolean) => string> = {
  sums: (s, banded) =>
    `עמודות: האיברים ${ltr('aₙ')}. נקודות: הסכומים החלקיים ${ltr('Sₙ')}${banded ? '; נקודה חלולה נמצאת מחוץ לרצועה' : ''}. קו ירוק: הסכום, רק כשהוא מוכח.`,
  cauchy: (s) =>
    `החלון המוצלל: המקומות ${ltr(`${s.n} < k ≤ ${s.m}`)}. הסוגר: סכום הקטע, מ-${ltr(`S${sub(s.n)}`)} עד ${ltr(`S${sub(s.m)}`)}${s.band ? `. רצועה ברוחב ${ltr('ε')} סביב ${ltr(`S${sub(s.n)}`)}; נקודה חלולה בחלון יוצאת ממנה` : ''}.`,
  group: () => `נקודות קטנות: ${ltr('Sₙ')}. ריבועים מחוברים: הסכומים החלקיים של הטור המקובץ, כלומר ${ltr('Sₙ')} בסוף כל קבוצה. שנתות למטה: גבולות הקבוצות.`,
  compare: () => `למעלה: ${ltr('aₙ')} נקודות, ${ltr('bₙ')} ריבועים; נקודה חלולה: ${ltr('aₙ > bₙ')}. למטה: הסכומים החלקיים של שני הטורים, באותן צורות.`,
  tests: () =>
    `נקודות: ${ltr('aₙ₊₁/aₙ')}; מעוינים: ${ltr('ⁿ√aₙ')}. ירוק: הגבולות המדויקים (רציף למנה, מקווקו לשורש). כתום: הסופרמום והאינפימום בחלון מ-${ltr('n₀')} עד ${ltr('N')} (רציף למנה, מקווקו לשורש): עדות בלבד, לא הגבול העליון עצמו.`,
  alternating: (s, banded) =>
    `נקודות: ${ltr('Sₙ')}${banded ? ' (חלולה מחוץ לרצועה)' : ''}. קו מקווקו: הסכומים במקומות האי-זוגיים; קו רציף: במקומות הזוגיים. הסוגר: הקטע בין ${ltr(`S${sub(s.N)}`)} ל-${ltr(`S${sub(s.N + 1)}`)}; בטור של לייבניץ הסכום נמצא בו.`,
  dirichlet: (s) =>
    `ריבועים: ${ltr('Bₙ')}, בתוך הרצועה האפורה של החסם ${ltr('M')}. נקודות: הסכומים החלקיים של הטור${s.abs ? `. עיגולים חלולים: הסכומים החלקיים של ${ltr('∑|aₙ|')}` : ''}.`,
  product: (s) =>
    `נקודות: ${ltr('c₀ + … + cₙ')}. ריבועים חלולים: מכפלת הסכומים החלקיים ${ltr('Aₙ·Bₙ')}. קו ירוק: ${ltr('A·B')}, כששני הסכומים מוכחים.${s.grid ? ` בטבלה: ${ltr('a_k·b_l')}, והאלכסון המודגש סכומו ${ltr(`c${sub(s.diag)}`)}.` : ''}`,
  products: () => `נקודות: המכפלות החלקיות ${ltr('Pₙ')}. ריבועים: הסכומים החלקיים של ${ltr('∑(pₙ − 1)')}. קו מנוקד: 1.`,
};

/** the status line of a preset: its proved sum, or why there is no limit line */
function sumStatus(id: SeriesId): string {
  const p = SERIES[id];
  const what = p.kind === 'product' ? 'המכפלות החלקיות' : 'הטור';
  const by = p.sumBy ? ` (${p.sumBy})` : '';
  if (p.kind === 'product') {
    if (p.sum === null) return `המכפלה מתכנסת${by}; ערכה אינו מצויר.`;
    if (p.sum === Infinity) return `${what} שואפות ל-∞${by}.`;
    if (p.sum === 0) return `${what} שואפות ל-0: המכפלה מתבדרת לאפס${by}.`;
    return `${what} שואפות ל-${ltr(p.sumText ?? fmt(p.sum))}${by}.`;
  }
  if (p.sum === Infinity) return `הטור מתבדר ל-∞${by}.`;
  if (p.sum !== null) return `סכום הטור ${ltr(p.sumText ?? fmt(p.sum))}${by}.`;
  const known = p.known ? ` ערכו ${ltr(p.known)} ידוע, אבל אינו מוכח בקורס, ולכן אין קו גבול.` : '';
  return p.converges ? `הטור מתכנס${by}.${known}` : `הטור מתבדר${by}.`;
}

/**
 * Draw the figure of state s on one frame. Module-level (not a closure) so that a test can drive it with a
 * recording context; every number it draws is recomputed here from src/math/series.ts.
 */
export function drawFrame({ ctx, view, palette: c }: FrameInfo, s: State) {
  const p = SERIES[s.preset];
  const p2 = SERIES[s.preset2];
  const eps = EPS_LADDER[s.ei];
  const st = p.start;
  const hasBandSum = p.sum !== null && Number.isFinite(p.sum) && !!p.bandBound;
  const N = s.N;
  const S = p.kind === 'product' ? partialSums(s.preset, N) : partialSums(s.preset, N + 1);
  const terms = termsOf(s.preset, N);
  const outside = (k: number, v: number) => (p.rem ? Math.abs(p.rem(k)) >= eps : Math.abs((p.sum as number) - v) >= eps);
  const ends = s.mode === 'group' ? groupEnds(s.preset, N, s.g) : [];
  const narrow = view.w < 420;
  const outer: Box = { x: 0, y: 0, w: view.w, h: view.h };
  // t clears the ↺/⛶ tools (SimShell: 8 px + 34 px), which otherwise hide the top-right data
  const margins = { l: narrow ? 42 : 50, r: 12, t: 46, b: 40 };
  const x0 = st - 0.8;
  // alternating also draws S_{N+1}
  const x1 = N + (s.mode === 'alternating' ? 1.8 : 0.8);
  const count = N - st + 1;
  const rad = (w: number) => Math.max(1.7, Math.min(4.4, (w / count) * 0.3));

  if (s.mode === 'sums' || s.mode === 'cauchy' || s.mode === 'alternating') {
    const box = insetBox(outer, margins);
    const showBand = s.mode !== 'cauchy' && s.band && hasBandSum;
    const vals = [...finite(S.slice(0, N + 1)), ...(s.mode === 'sums' ? finite(terms) : [])];
    if (p.sum !== null && Number.isFinite(p.sum)) vals.push(p.sum);
    if (showBand) vals.push((p.sum as number) + eps, (p.sum as number) - eps);
    if (s.mode === 'alternating') vals.push(S[N + 1]);
    // S_n of the Cauchy window (the empty sum 0 when the block starts at the first term)
    const Sn = st <= s.n ? S[s.n] : 0;
    if (s.mode === 'cauchy' && s.band) vals.push(Sn + eps, Sn - eps);
    const y = yRange(vals);
    if (s.mode === 'cauchy') {
      // the window n < k ≤ m, and the band around S_n
      const plot0 = makePlot(box, { min: x0, max: x1 }, { min: y[0], max: y[1] });
      ctx.save();
      ctx.fillStyle = withAlpha(c.ink3, 0.1);
      ctx.fillRect(plot0.px(s.n + 0.5), box.y, plot0.px(s.m + 0.5) - plot0.px(s.n + 0.5), box.h);
      ctx.restore();
    }
    const plot = axes(ctx, c, box, x0, x1, y, s.mode === 'sums' ? 'aₙ, Sₙ' : 'Sₙ');
    ctx.save();
    clipTo(ctx, box);
    const r = rad(box.w);
    if (showBand) band(ctx, c, plot, p.sum as number, eps);
    if (s.mode === 'cauchy' && s.band) band(ctx, c, plot, Sn, eps, plot.px(s.n), plot.px(s.m + 0.5));
    if (s.mode === 'sums') {
      // the terms as bars from 0
      const bw = Math.max(1, Math.min(10, (box.w / count) * 0.5));
      ctx.fillStyle = withAlpha(c.curve, 0.25);
      for (let k = st; k <= N; k++) {
        const y0 = plot.py(0);
        const y1 = plot.py(terms[k]);
        ctx.fillRect(plot.px(k) - bw / 2, Math.min(y0, y1), bw, Math.abs(y1 - y0));
      }
    }
    if (p.sum !== null && Number.isFinite(p.sum)) {
      hline(ctx, plot, p.sum, c.limit, 2, []);
      lineLabel(ctx, c, plot, `S = ${p.sumText ?? fmt(p.sum)}`, p.sum, c.limit);
    }
    if (s.mode === 'alternating') {
      // the two monotone subsequences S_{2k} and S_{2k−1}
      const odd = st % 2 === 1 ? st : st + 1;
      const even = st % 2 === 0 ? st : st + 1;
      polyline(ctx, plot, S, odd, N + 1, withAlpha(c.ink2, 0.8), 1.2, [5, 3], 2);
      polyline(ctx, plot, S, even, N + 1, withAlpha(c.ink2, 0.8), 1.2, [], 2);
      polyline(ctx, plot, S, st, N, withAlpha(c.curve, 0.45), 1.2);
      // the interval between S_N and S_{N+1}: S lies in it (3.7.1), its length is a_{N+1}
      const xb = plot.px(N + 0.5);
      bracket(ctx, xb, plot.py(S[N]), plot.py(S[N + 1]), c.ink);
      marker(ctx, c, plot.px(N + 1), plot.py(S[N + 1]), r * 0.8, 'diamond', null, c.ink2);
    } else {
      polyline(ctx, plot, S, st, N, withAlpha(c.curve, 0.35), 1.1);
    }
    for (let k = st; k <= N; k++) {
      const v = S[k];
      let out = false;
      if (showBand) out = outside(k, v);
      if (s.mode === 'cauchy' && s.band && k > s.n && k <= s.m) out = Math.abs(v - Sn) >= eps;
      const faded = s.mode === 'cauchy' && (k <= s.n || k > s.m);
      ctx.save();
      ctx.globalAlpha = faded ? 0.35 : 1;
      marker(ctx, c, plot.px(k), plot.py(v), r, 'dot', out ? null : c.curve);
      ctx.restore();
    }
    if (s.mode === 'cauchy') {
      // the block sum a_{n+1} + … + a_m as a bracket from S_n to S_m
      const xb = plot.px(s.m + 0.45);
      bracket(ctx, xb, plot.py(Sn), plot.py(S[s.m]), c.ink);
      text(ctx, c, `S${sub(s.n)}`, plot.px(s.n) - 6, plot.py(Sn) - 10, c.ink, 'right');
    }
    ctx.restore();
    return;
  }

  if (s.mode === 'group') {
    const box = insetBox(outer, margins);
    const vals = finite(S.slice(0, N + 1));
    if (p.sum !== null && Number.isFinite(p.sum)) vals.push(p.sum);
    const plot = axes(ctx, c, box, x0, x1, yRange(vals), 'Sₙ');
    ctx.save();
    clipTo(ctx, box);
    // the group boundaries
    ctx.strokeStyle = withAlpha(c.ink2, 0.5);
    ctx.lineWidth = 1;
    for (const e of ends) {
      const x = plot.px(e + 0.5);
      ctx.beginPath();
      ctx.moveTo(x, box.y + box.h);
      ctx.lineTo(x, box.y + box.h - 10);
      ctx.stroke();
    }
    if (p.sum !== null && Number.isFinite(p.sum)) {
      hline(ctx, plot, p.sum, c.limit, 2, []);
      lineLabel(ctx, c, plot, `S = ${p.sumText ?? fmt(p.sum)}`, p.sum, c.limit);
    }
    const r = rad(box.w);
    polyline(ctx, plot, S, st, N, withAlpha(c.curve, 0.25), 1);
    for (let k = st; k <= N; k++) {
      ctx.save();
      ctx.globalAlpha = 0.45;
      marker(ctx, c, plot.px(k), plot.py(S[k]), r * 0.7, 'dot', c.curve);
      ctx.restore();
    }
    // the grouped partial sums: S at the group ends
    ctx.save();
    ctx.strokeStyle = c.curve;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ends.forEach((e, i) => (i ? ctx.lineTo(plot.px(e), plot.py(S[e])) : ctx.moveTo(plot.px(e), plot.py(S[e]))));
    ctx.stroke();
    ctx.restore();
    for (const e of ends) marker(ctx, c, plot.px(e), plot.py(S[e]), r * 1.35 + 0.8, 'square', c.curve);
    ctx.restore();
    return;
  }

  if (s.mode === 'compare') {
    const h1 = Math.round(outer.h * 0.44);
    const top = insetBox({ x: 0, y: 0, w: view.w, h: h1 }, { ...margins, b: 22 });
    const bottom = insetBox({ x: 0, y: h1, w: view.w, h: outer.h - h1 }, { ...margins, t: 12 });
    const a = termsOf(s.preset, N);
    const b = termsOf(s.preset2, N);
    const sb = partialSums(s.preset2, N);
    const xs0 = Math.min(st, p2.start) - 0.8;
    const pt = axes(ctx, c, top, xs0, x1, yRange([...finite(a), ...finite(b)]), 'aₙ, bₙ', '');
    const sumB = p2.sum !== null && Number.isFinite(p2.sum) ? p2.sum : NaN;
    const pb = axes(ctx, c, bottom, xs0, x1, yRange([...finite(S.slice(0, N + 1)), ...finite(sb), sumB]), 'Sₙ');
    const r = rad(top.w);
    ctx.save();
    clipTo(ctx, { x: 0, y: 0, w: view.w, h: view.h });
    for (let k = p2.start; k <= N; k++) marker(ctx, c, pt.px(k), pt.py(b[k]), r, 'square', c.curve2);
    for (let k = st; k <= N; k++) {
      const bad = Number.isFinite(b[k]) && a[k] > b[k];
      marker(ctx, c, pt.px(k), pt.py(a[k]), r, 'dot', bad ? null : c.curve);
    }
    if (Number.isFinite(sumB)) {
      hline(ctx, pb, sumB, c.limit, 2, [7, 4]);
      lineLabel(ctx, c, pb, `∑bₙ = ${p2.sumText ?? fmt(sumB)}`, sumB, c.limit);
    }
    polyline(ctx, pb, sb, p2.start, N, withAlpha(c.curve2, 0.5), 1.2);
    polyline(ctx, pb, S, st, N, withAlpha(c.curve, 0.5), 1.2);
    for (let k = p2.start; k <= N; k++) marker(ctx, c, pb.px(k), pb.py(sb[k]), r, 'square', c.curve2);
    for (let k = st; k <= N; k++) marker(ctx, c, pb.px(k), pb.py(S[k]), r, 'dot', c.curve);
    ctx.restore();
    return;
  }

  if (s.mode === 'tests') {
    const box = insetBox(outer, margins);
    const r = ratioSeq(s.preset, N);
    const q = rootSeq(s.preset, N);
    const R = p.ratio!;
    const Q = p.root!;
    const top = Math.min(4, Math.max(1.25, ...finite([...r, ...q]).map((v) => v * 1.08), R.sup * 1.1));
    const plot = axes(ctx, c, box, x0, x1, [0, top], 'aₙ₊₁/aₙ, ⁿ√aₙ');
    ctx.save();
    clipTo(ctx, box);
    hline(ctx, plot, 1, c.ink, 1.6, []);
    lineLabel(ctx, c, plot, '1', 1, c.ink);
    // the window: the tail from n0
    const xt = plot.px(s.n0 - 0.5);
    ctx.fillStyle = withAlpha(c.ink3, 0.07);
    ctx.fillRect(xt, box.y, box.x + box.w - xt, box.h);
    ctx.strokeStyle = c.ink2;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(xt, box.y);
    ctx.lineTo(xt, box.y + box.h);
    ctx.stroke();
    const wr = windowSupInf(r, s.n0, N - 1);
    const wq = windowSupInf(q, s.n0, N);
    hline(ctx, plot, wr.sup, c.eps, 1.6, [], xt);
    hline(ctx, plot, wr.inf, c.eps, 1.6, [], xt);
    hline(ctx, plot, wq.sup, c.eps, 1.6, [6, 3], xt);
    hline(ctx, plot, wq.inf, c.eps, 1.6, [6, 3], xt);
    // the exact limits
    hline(ctx, plot, R.sup, c.limit, 2, []);
    if (R.inf !== R.sup) hline(ctx, plot, R.inf, c.limit, 2, []);
    if (Q.sup !== R.sup || Q.inf !== R.inf) hline(ctx, plot, Q.sup, c.limit, 2, [7, 4]);
    const rd = rad(box.w);
    for (let k = st; k < N; k++) {
      if (r[k] > top) upChevron(ctx, plot.px(k), box.y, c.curve);
      else marker(ctx, c, plot.px(k), plot.py(r[k]), rd, 'dot', c.curve);
    }
    for (let k = Math.max(1, st); k <= N; k++) {
      if (q[k] > top) upChevron(ctx, plot.px(k), box.y, c.curve2);
      else marker(ctx, c, plot.px(k), plot.py(q[k]), rd, 'diamond', c.curve2);
    }
    text(ctx, c, `n₀ = ${s.n0}`, xt + 4, box.y + 8, c.ink);
    ctx.restore();
    return;
  }

  if (s.mode === 'dirichlet') {
    const box = insetBox(outer, margins);
    const d = p.dirichlet!;
    const B = dirichletB(s.preset, N);
    const A = s.abs ? absPartialSums(s.preset, N) : [];
    const plot = axes(ctx, c, box, x0, x1, yRange([...finite(B), ...finite(S.slice(0, N + 1)), ...finite(A), d.M, -d.M]), 'Bₙ, Sₙ');
    ctx.save();
    clipTo(ctx, box);
    // the proved bound |Bₙ| ≤ M
    ctx.fillStyle = withAlpha(c.ink3, 0.12);
    ctx.fillRect(box.x, plot.py(d.M), box.w, plot.py(-d.M) - plot.py(d.M));
    hline(ctx, plot, d.M, c.ink2, 1.2, [5, 3]);
    hline(ctx, plot, -d.M, c.ink2, 1.2, [5, 3]);
    lineLabel(ctx, c, plot, `M = ${d.MText}`, d.M, c.ink2);
    lineLabel(ctx, c, plot, '−M', -d.M, c.ink2, true);
    const r = rad(box.w);
    for (let k = st; k <= N; k++) marker(ctx, c, plot.px(k), plot.py(B[k]), r * 0.85, 'square', c.curve2);
    if (s.abs) {
      polyline(ctx, plot, A, st, N, c.ink2, 1.4, [4, 3]);
      for (let k = st; k <= N; k++) marker(ctx, c, plot.px(k), plot.py(A[k]), r * 0.8, 'dot', null, c.ink2);
    }
    polyline(ctx, plot, S, st, N, withAlpha(c.curve, 0.5), 1.4);
    for (let k = st; k <= N; k++) marker(ctx, c, plot.px(k), plot.py(S[k]), r, 'dot', c.curve);
    ctx.restore();
    return;
  }

  if (s.mode === 'product') {
    const hPlot = s.grid ? Math.round(outer.h * 0.52) : outer.h;
    const box = insetBox({ x: 0, y: 0, w: view.w, h: hPlot }, margins);
    const cN = cauchyCoeffs(s.preset, s.preset2, N);
    const cs = partialSumsOf(cN, N);
    const sa = partialSums(s.preset, N);
    const sb = partialSums(s.preset2, N);
    const prodAB = sa.map((v, k) => v * sb[k]);
    const AB = productOfSums(s.preset, s.preset2);
    const plot = axes(ctx, c, box, -0.8, x1, yRange([...finite(cs), ...finite(prodAB), AB ?? NaN]), 'Σcₙ');
    ctx.save();
    clipTo(ctx, box);
    if (AB !== null) {
      hline(ctx, plot, AB, c.limit, 2, []);
      lineLabel(ctx, c, plot, `A·B = ${fmt(AB)}`, AB, c.limit);
    }
    const r = rad(box.w) + 0.4;
    for (let k = 0; k <= N; k++) marker(ctx, c, plot.px(k), plot.py(prodAB[k]), r * 0.8, 'square', null, c.curve2);
    polyline(ctx, plot, cs, 0, N, withAlpha(c.curve, 0.5), 1.4);
    for (let k = 0; k <= N; k++) marker(ctx, c, plot.px(k), plot.py(cs[k]), r, 'dot', c.curve);
    ctx.restore();
    if (s.grid) drawGrid(ctx, c, { x: 0, y: hPlot, w: view.w, h: outer.h - hPlot }, productGrid(s.preset, s.preset2, G), s.diag);
    return;
  }

  if (s.mode === 'products') {
    const box = insetBox(outer, margins);
    const P = partialProducts(s.preset, N);
    const lim = p.sum !== null && Number.isFinite(p.sum) ? p.sum : NaN;
    const showBand = s.band && hasBandSum;
    const plot = axes(ctx, c, box, x0, x1, yRange([...finite(P), ...finite(S.slice(0, N + 1)), lim, 1, ...(showBand ? [lim + eps, lim - eps] : [])]), 'Pₙ, Sₙ');
    ctx.save();
    clipTo(ctx, box);
    if (showBand) band(ctx, c, plot, lim, eps);
    hline(ctx, plot, 1, withAlpha(c.ink2, 0.6), 1, [2, 3]);
    if (Number.isFinite(lim)) {
      hline(ctx, plot, lim, c.limit, 2, []);
      lineLabel(ctx, c, plot, `P = ${p.sumText ?? fmt(lim)}`, lim, c.limit, lim < 0.2);
    }
    const r = rad(box.w);
    polyline(ctx, plot, S, st, N, withAlpha(c.curve2, 0.45), 1.1);
    for (let k = st; k <= N; k++) marker(ctx, c, plot.px(k), plot.py(S[k]), r * 0.85, 'square', c.curve2);
    polyline(ctx, plot, P, st, N, withAlpha(c.curve, 0.5), 1.3);
    for (let k = st; k <= N; k++) {
      const out = showBand && Math.abs(p.rem ? p.rem(k) : lim - P[k]) >= eps;
      marker(ctx, c, plot.px(k), plot.py(P[k]), r, 'dot', out ? null : c.curve);
    }
    ctx.restore();
  }

}

export default function PartialSums(props: PartialSumsProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const stepKey = useRef<string | null>(null);

  const p = SERIES[s.preset];
  const p2 = SERIES[s.preset2];
  const eps = EPS_LADDER[s.ei];
  const st = p.start;
  const hasBandSum = p.sum !== null && Number.isFinite(p.sum) && !!p.bandBound;

  /* ---------- the numbers of the current state, for the readouts and the aria text ---------- */
  const N = s.N;
  const S = p.kind === 'product' ? partialSums(s.preset, N) : partialSums(s.preset, N + 1);
  const SN = S[N];
  const rem = remainder(s.preset, N);
  const last = lastOutside(s.preset, eps);

  /** The student's own change: the only path that can tick a task (see the header). */
  const userSet = (patch: Partial<State>) => {
    const next = tidy({ ...s, ...patch });
    setS(next);
    if (keyOf(next) === stepKey.current) return;
    checkTasks(next, patch, (t) => !!props.tasks?.includes(t), (t) => markTask(`${props.id}:${t}`));
  };

  useEffect(
    () =>
      subscribeSteps(props.id, (stt) => {
        setS((prev) => {
          const next = applyStep(prev, stt);
          stepKey.current = keyOf(next);
          return next;
        });
      }),
    [props.id],
  );

  /* ---------- readouts per mode ---------- */
  const partial = (
    <span data-readout="partial">
      <b class="q">
        {ltr('N = ')}
        <span data-n>{N}</span>
      </b>
      ,{' '}
      <b class="q">
        {ltr(`S${sub(N)} = `)}
        <span data-sn dir="ltr">{fmt(SN)}</span>
      </b>
    </span>
  );
  const errorReadout =
    rem !== null ? (
      <span data-readout="error">
        <b class="q">
          {ltr(`${p.sumText ?? ''} − ${p.kind === 'product' ? 'P' : 'S'}${sub(N)} = `)}
          <span data-rem dir="ltr">{fmt(rem)}</span>
        </b>
      </span>
    ) : null;
  const bandReadout =
    s.band && hasBandSum && last !== null ? (
      <span data-readout="band">
        {last < st ? (
          <>
            עם <b class="q">{ltr(`ε = ${epsText(s.ei)}`)}</b> כל {p.kind === 'product' ? 'המכפלות החלקיות' : 'הסכומים החלקיים'} בתוך הרצועה.
            <span data-last hidden>
              אין
            </span>
          </>
        ) : (
          <>
            עם <b class="q">{ltr(`ε = ${epsText(s.ei)}`)}</b> המקום האחרון מחוץ לרצועה הוא{' '}
            <b class="q">
              {ltr('N = ')}
              <span data-last>{last}</span>
            </b>
            ; מ-{ltr(`N = ${last + 1}`)} והלאה כולם בתוכה{last + 1 > N ? ' (מחוץ לחלון המצויר)' : ''}.
          </>
        )}
      </span>
    ) : null;

  let modeReadout: ComponentChildren = null;
  let ariaMode = '';
  // values reused by draw
  let blockV = 0;
  let worstV = 0;
  let ends: number[] = [];
  let gTerms: number[] = [];
  if (s.mode === 'cauchy') {
    blockV = blockSum(s.preset, s.n, s.m);
    worstV = worstBlock(s.preset, s.n, s.m);
    const lt = Math.abs(blockV) < eps;
    modeReadout = (
      <span data-readout="block">
        {/* one .q for the whole equation: two adjacent LTR isolates in an RTL line swap places */}
        <b class="q">
          {ltr(`a${sub(s.n + 1)} + … + a${sub(s.m)} = `)}
          <span data-block dir="ltr">{fmt(blockV)}</span>
        </b>
        {/* the verdict sits between Hebrew and ε: an RTL isolate mirrors the glyph, so it opens towards the larger
            side on screen; inside an LTR .q it would read "ε < |sum|" */}
        ; הערך המוחלט <b data-verdict dir="rtl">{lt ? '<' : '≥'}</b> <b class="q">{ltr(`ε = ${epsText(s.ei)}`)}</b>. הגדול ביותר בחלון:{' '}
        <b class="q">
          {ltr(`max |S_k − S${sub(s.n)}| = `)}
          <span data-worst dir="ltr">{fmt(worstV)}</span>
        </b>
        .
      </span>
    );
    ariaMode = `הקטע מ-${s.n + 1} עד ${s.m} מודגש; סכומו ${fmt(blockV)}, ${lt ? 'קטן מ' : 'לא קטן מ'}-ε = ${epsText(s.ei)}.`;
  } else if (s.mode === 'group') {
    ends = groupEnds(s.preset, N, s.g);
    gTerms = groupedTerms(s.preset, ends);
    const gs = ends.length ? S[ends[ends.length - 1]] : NaN;
    const shown = gTerms.slice(0, 6).map(fmt).join(', ');
    modeReadout = (
      <span data-readout="group">
        {s.g === 0 ? 'קבוצות של סימן אחיד' : `קבוצות של ${s.g} איברים`}; האיברים המקובצים: <b class="q">{ltr(`${shown}${gTerms.length > 6 ? ', …' : ''}`)}</b>
        . הסכום החלקי המקובץ האחרון:{' '}
        <b class="q">
          <span data-gsum dir="ltr">{fmt(gs)}</span>
        </b>
        {ends.length ? ` (${ltr(`S${sub(ends[ends.length - 1])}`)})` : ''}.
      </span>
    );
    ariaMode = `הסכומים החלקיים המקובצים הם הסכומים בסופי הקבוצות; האחרון ${fmt(gs)}.`;
  } else if (s.mode === 'compare') {
    const a = termsOf(s.preset, N);
    const b = termsOf(s.preset2, N);
    const sa = SN;
    const sb = partialSums(s.preset2, N)[N];
    let fail = 0;
    for (let k = Math.max(st, p2.start); k <= N && !fail; k++) if (a[k] > b[k]) fail = k;
    modeReadout = (
      <span data-readout="compare">
        <b class="q">
          {ltr(`∑aₙ: S${sub(N)} = `)}
          <span data-sa dir="ltr">{fmt(sa)}</span>
        </b>
        ,{' '}
        <b class="q">
          {ltr(`∑bₙ: S${sub(N)} = `)}
          <span data-sb dir="ltr">{fmt(sb)}</span>
        </b>
        . {fail ? 'האי-שוויון ' : ''}
        {fail ? <b class="q">{ltr('aₙ ≤ bₙ')}</b> : null}
        {fail ? ' נכשל לראשונה במקום ' : 'בכל המקומות המצוירים '}
        {fail ? (
          <b class="q" data-fail>
            {fail}
          </b>
        ) : (
          <>
            <b class="q">{ltr('aₙ ≤ bₙ')}</b>
            <span data-fail hidden>
              אין
            </span>
          </>
        )}
        . <b class="q">{ltr(`a${sub(N)}/b${sub(N)} = ${fmt(a[N] / b[N])}`)}</b>
      </span>
    );
    ariaMode = `שני טורים: ${p.formula} ו-${p2.formula}; הסכומים החלקיים ${fmt(sa)} ו-${fmt(sb)}.`;
  } else if (s.mode === 'tests') {
    const r = ratioSeq(s.preset, N);
    const q = rootSeq(s.preset, N);
    const wr = windowSupInf(r, s.n0, N - 1);
    const wq = windowSupInf(q, s.n0, N);
    const R = p.ratio!;
    const Q = p.root!;
    modeReadout = (
      <span data-readout="tests">
        בחלון {ltr(`${s.n0} ≤ n ≤ ${N}`)}: מנה{' '}
        <b class="q">
          {ltr('sup = ')}
          <span data-ratio-sup dir="ltr">{fmt(wr.sup)}</span>
        </b>
        ,{' '}
        <b class="q">
          {ltr('inf = ')}
          <span data-ratio-inf dir="ltr">{fmt(wr.inf)}</span>
        </b>
        ; שורש{' '}
        <b class="q">
          {ltr('sup = ')}
          <span data-root-sup dir="ltr">{fmt(wq.sup)}</span>
        </b>
        ,{' '}
        <b class="q">
          {ltr('inf = ')}
          <span data-root-inf dir="ltr">{fmt(wq.inf)}</span>
        </b>
        . הערכים המדויקים: <b class="q">{ltr(R.sup === R.inf ? `lim aₙ₊₁/aₙ = ${R.supText}` : `lim sup aₙ₊₁/aₙ = ${R.supText}, lim inf aₙ₊₁/aₙ = ${R.infText}`)}</b>,{' '}
        <b class="q">{ltr(Q.sup === Q.inf ? `lim ⁿ√aₙ = ${Q.supText}` : `lim sup ⁿ√aₙ = ${Q.supText}`)}</b>.
      </span>
    );
    ariaMode = `המנות ${ltr('aₙ₊₁/aₙ')} כעיגולים והשורשים ${ltr('ⁿ√aₙ')} כמעוינים, והקו 1. ${R.sup === R.inf ? `גבול המנות ${R.supText}` : `הגבול העליון של המנות ${R.supText} והתחתון ${R.infText}`}; גבול השורשים ${Q.supText}.`;
  } else if (s.mode === 'alternating') {
    const next = p.a(N + 1);
    const lo = Math.min(SN, S[N + 1]);
    const hi = Math.max(SN, S[N + 1]);
    modeReadout = (
      <span data-readout="alternating">
        האיבר הבא:{' '}
        <b class="q">
          {ltr(`|a${sub(N + 1)}| = `)}
          <span data-next dir="ltr">{fmt(Math.abs(next))}</span>
        </b>
        ; הקטע{' '}
        <b class="q">
          <span data-interval dir="ltr">{`[${fmt(lo)}, ${fmt(hi)}]`}</span>
        </b>{' '}
        בין {ltr(`S${sub(N)}`)} ל-{ltr(`S${sub(N + 1)}`)}.
      </span>
    );
    ariaMode = `הסכומים החלקיים בזיגזג; הקטע בין S של N ל-S של N + 1 הוא [${fmt(lo)}, ${fmt(hi)}], ואורכו |a| של N + 1 = ${fmt(Math.abs(next))}.`;
  } else if (s.mode === 'dirichlet') {
    const d = p.dirichlet!;
    const B = dirichletB(s.preset, N);
    const bmax = windowSupInf(B.map(Math.abs), st, N).sup;
    modeReadout = (
      <span data-readout="dirichlet">
        <b class="q">
          {ltr(`B${sub(N)} = `)}
          <span data-bn dir="ltr">{fmt(B[N])}</span>
        </b>
        ; בחלון{' '}
        <b class="q">
          {ltr('max |Bₙ| = ')}
          <span data-bmax dir="ltr">{fmt(bmax)}</span>
        </b>
        , והחסם המוכח <b class="q">{ltr(`M = ${d.MText} ≈ ${fmt(d.M)}`)}</b>.
        {s.abs ? (
          <>
            {' '}
            <b class="q">{ltr(`∑|aₙ|: ${fmt(absPartialSums(s.preset, N)[N])}`)}</b>.
          </>
        ) : null}
      </span>
    );
    ariaMode = `הסכומים ${ltr(`Bₙ = ${d.vText}`)} כריבועים בתוך הרצועה בין −M ל-M, והסכומים החלקיים של הטור כנקודות.`;
  } else if (s.mode === 'product') {
    const cN = cauchyCoeffs(s.preset, s.preset2, Math.max(N, G));
    const csum = partialSumsOf(cN, N);
    const AB = productOfSums(s.preset, s.preset2);
    modeReadout = (
      <span data-readout="product">
        <b class="q">
          {ltr(`c${sub(s.diag)} = `)}
          <span data-cn dir="ltr">{fmt(cN[s.diag])}</span>
        </b>
        ;{' '}
        <b class="q">
          {ltr(`c₀ + … + c${sub(N)} = `)}
          <span data-csum dir="ltr">{fmt(csum[N])}</span>
        </b>
        {AB !== null ? (
          <>
            ;{' '}
            <b class="q">
              {ltr('A·B = ')}
              <span data-ab dir="ltr">{fmt(AB)}</span>
            </b>
          </>
        ) : (
          '; למכפלת הסכומים אין כאן ערך מוכח, ולכן אין קו.'
        )}
      </span>
    );
    ariaMode = `הסכומים החלקיים של מכפלת קושי כנקודות, ומכפלות הסכומים החלקיים כריבועים${AB !== null ? `, והקו A·B = ${fmt(AB)}` : ''}.${s.grid ? ` מתחת: טבלת המכפלות, והאלכסון k + l = ${s.diag} מודגש.` : ''}`;
  } else if (s.mode === 'products') {
    const P = partialProducts(s.preset, N);
    modeReadout = (
      <span data-readout="products">
        <b class="q">
          {ltr('N = ')}
          <span data-n>{N}</span>
        </b>
        ,{' '}
        <b class="q">
          {ltr(`P${sub(N)} = `)}
          <span data-pn dir="ltr">{fmt(P[N])}</span>
        </b>
        ,{' '}
        <b class="q">
          {ltr(`∑(pₙ − 1): S${sub(N)} = `)}
          <span data-sn dir="ltr">{fmt(SN)}</span>
        </b>
      </span>
    );
    ariaMode = `המכפלות החלקיות כנקודות, והסכומים החלקיים של ${ltr('pₙ − 1')} כריבועים.`;
  }

  useEffect(() => {
    const id = setTimeout(() => {
      setLive(`${p.formula}. ${sumStatus(s.preset)} N = ${N}, ${p.kind === 'product' ? 'P' : 'S'} = ${fmt(s.mode === 'products' ? partialProducts(s.preset, N)[N] : SN)}. ${ariaMode}`);
    }, 300);
    return () => clearTimeout(id);
  }, [s]);

  const draw = (f: FrameInfo) => drawFrame(f, s);

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.5, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      userSet({ N: s.N + 1 });
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      userSet({ N: s.N - 1 });
    }
  };

  const offered = (props.presets ?? []).filter((id) => isSeriesId(id) && fitsMode(s.mode, id));
  const offered2 = (props.presets2 ?? []).filter((id) => isSeriesId(id) && fitsMode(s.mode, id));
  const [nLo, nHi] = nRange(s.mode);
  const epsSlider = (
    <WideSlider
      label={s.mode === 'cauchy' ? 'ε: רוחב הרצועה סביב Sₙ' : 'ε: רוחב הרצועה סביב הגבול'}
      value={s.ei}
      min={0}
      max={EPS_LADDER.length - 1}
      step={1}
      format={(v) => epsText(Math.round(v))}
      onChange={(v) => userSet({ ei: Math.round(v) })}
    />
  );
  const aspect = s.mode === 'product' && s.grid ? 0.95 : s.mode === 'compare' ? 1.15 : 1.5;
  const MODE_LABEL: Record<Mode, string> = {
    sums: `האיברים ${p.formula} כעמודות והסכומים החלקיים כנקודות מעל n, עד N = ${N}.${hasBandSum && s.band ? ` רצועה ברוחב ε = ${epsText(s.ei)} סביב הסכום; נקודה מחוץ לרצועה חלולה.` : ''}`,
    cauchy: `הסכומים החלקיים של ${p.formula} מעל n.`,
    group: `הסכומים החלקיים של ${p.formula} כנקודות קטנות, והסכומים המקובצים כריבועים.`,
    compare: `למעלה האיברים aₙ (${p.formula}) כנקודות ו-bₙ (${p2.formula}) כריבועים; נקודה חלולה במקום שבו aₙ > bₙ. למטה הסכומים החלקיים של שני הטורים.`,
    tests: `${p.formula}.`,
    alternating: `הסכומים החלקיים של ${p.formula}.`,
    dirichlet: `${p.formula}.`,
    product: `מכפלת קושי של ${p.formula} ושל ${p2.formula}.`,
    products: `${p.formula}.`,
  };

  return (
    <SimShell
      fig={props.id}
      label={`איור חי: ${MODE_LABEL[s.mode]} ${ariaMode} ${sumStatus(s.preset)} במקלדת: חץ ימינה ושמאלה משנים את N.`}
      canvasRef={canvasRef}
      aspect={aspect}
      live={live}
      tasks={tasks}
      onKeyDown={onKeyDown}
      onReset={() => {
        setS(fresh(props));
        setLive('האיור אופס.');
      }}
      readout={
        <>
          <span data-readout="formula">
            <b class="q">{ltr(p.formula)}</b>
            {s.mode === 'compare' || s.mode === 'product' ? (
              <>
                {' ; '}
                <b class="q">{ltr(p2.formula.replace('aₙ', 'bₙ'))}</b>
              </>
            ) : null}
            . {sumStatus(s.preset)}
          </span>
          {s.mode !== 'compare' && s.mode !== 'product' && s.mode !== 'products' && partial}
          {s.mode === 'products' && modeReadout}
          {(s.mode === 'sums' || s.mode === 'alternating' || s.mode === 'products') && errorReadout}
          {(s.mode === 'sums' || s.mode === 'alternating' || s.mode === 'products') && bandReadout}
          {s.mode !== 'products' && modeReadout}
          <span data-readout="legend">{LEGEND[s.mode](s, s.band && hasBandSum)}</span>
        </>
      }
      controls={
        <>
          {offered.length > 1 && (
            <div class="group" role="group" aria-label={s.mode === 'products' ? 'המכפלה' : s.mode === 'compare' ? 'הטור aₙ' : 'הטור'}>
              {/* two chip rows (compare, product): say which row is which */}
              {(s.mode === 'compare' || s.mode === 'product') && offered2.length > 1 && <span class="group-label">{s.mode === 'compare' ? 'הטור aₙ:' : 'הטור הראשון:'}</span>}
              {offered.map((id) => (
                <Toggle key={id} label={SERIES[id].name} on={s.preset === id} onChange={() => id !== s.preset && userSet({ preset: id })} />
              ))}
            </div>
          )}
          {offered2.length > 1 && (s.mode === 'compare' || s.mode === 'product') && (
            <div class="group" role="group" aria-label={s.mode === 'compare' ? 'הטור bₙ' : 'הטור השני'}>
              <span class="group-label">{s.mode === 'compare' ? 'הטור bₙ:' : 'הטור השני:'}</span>
              {offered2.map((id) => (
                <Toggle key={id} label={SERIES[id].name} on={s.preset2 === id} onChange={() => id !== s.preset2 && userSet({ preset2: id })} />
              ))}
            </div>
          )}
          <WideSlider label="N: המקום האחרון שמצויר" value={s.N} min={nLo} max={nHi} step={1} format={(v) => String(v)} onChange={(v) => userSet({ N: Math.round(v) })} />
          {s.mode === 'cauchy' && (
            <>
              <WideSlider label="n: הקטע מתחיל אחרי המקום n" value={s.n} min={Math.max(0, st - 1)} max={s.N - 1} step={1} format={(v) => String(v)} onChange={(v) => userSet({ n: Math.round(v) })} />
              <WideSlider label="m: הקטע נגמר במקום m" value={s.m} min={Math.max(0, st - 1) + 1} max={s.N} step={1} format={(v) => String(v)} onChange={(v) => userSet({ m: Math.round(v) })} />
            </>
          )}
          {(s.mode === 'cauchy' || ((s.mode === 'sums' || s.mode === 'alternating' || s.mode === 'products') && hasBandSum)) && epsSlider}
          {s.mode === 'group' && (
            <WideSlider label="גודל הקבוצה (0: לפי סימן)" value={s.g} min={0} max={8} step={1} format={(v) => (Math.round(v) === 0 ? 'סימן' : String(Math.round(v)))} onChange={(v) => userSet({ g: Math.round(v) })} />
          )}
          {s.mode === 'tests' && (
            <WideSlider label="n₀: תחילת הזנב שבו מחושבים הסופרמום והאינפימום בחלון" value={s.n0} min={Math.max(1, st)} max={s.N - 1} step={1} format={(v) => String(v)} onChange={(v) => userSet({ n0: Math.round(v) })} />
          )}
          {s.mode === 'product' && s.grid && (
            <WideSlider label="האלכסון k + l = n בטבלה" value={s.diag} min={0} max={G} step={1} format={(v) => String(v)} onChange={(v) => userSet({ diag: Math.round(v) })} />
          )}
          <div class="group">
            {(s.mode === 'cauchy' || ((s.mode === 'sums' || s.mode === 'alternating' || s.mode === 'products') && hasBandSum)) && (
              <Toggle label="רצועה ברוחב ε" on={s.band} onChange={(on) => userSet({ band: on })} />
            )}
            {s.mode === 'product' && <Toggle label="טבלת המכפלות" on={s.grid} onChange={(on) => userSet({ grid: on })} />}
            {s.mode === 'dirichlet' && <Toggle label="גם הסכומים של הערכים המוחלטים" on={s.abs} onChange={(on) => userSet({ abs: on })} />}
          </div>
        </>
      }
    />
  );
}

/** running sums of a list indexed from 0, up to N */
function partialSumsOf(xs: number[], N: number): number[] {
  const out: number[] = [];
  let sum = 0;
  let comp = 0;
  for (let k = 0; k <= N; k++) {
    const x = xs[k];
    const t = sum + x;
    comp += Math.abs(sum) >= Math.abs(x) ? sum - t + x : x - t + sum;
    sum = t;
    out.push(sum + comp);
  }
  return out;
}

/** the table a_k b_l (rows k, columns l), the diagonal k + l = diag highlighted */
function drawGrid(ctx: CanvasRenderingContext2D, c: Palette, area: Box, grid: number[][], diag: number) {
  const n = grid.length;
  const pad = 8;
  const cell = Math.min((area.w - 2 * pad) / (n + 1), (area.h - 2 * pad) / (n + 1));
  const w = cell * (n + 1);
  const x0 = area.x + (area.w - w) / 2;
  const y0 = area.y + pad;
  const font = Math.max(8, Math.min(12, cell * 0.27));
  const short = (v: number) => {
    if (v === 0) return '0';
    const a = Math.abs(v);
    const t = a >= 0.01 ? String(Number(v.toPrecision(2))) : v.toExponential(0);
    return t.replace('-', '−');
  };
  ctx.save();
  // headers: b_l across the top, a_k down the left
  for (let i = 0; i < n; i++) {
    text(ctx, c, `b${sub(i)}`, x0 + cell * (i + 1.5), y0 + cell / 2, c.ink2, 'center', font);
    text(ctx, c, `a${sub(i)}`, x0 + cell / 2, y0 + cell * (i + 1.5), c.ink2, 'center', font);
  }
  for (let k = 0; k < n; k++) {
    for (let l = 0; l < n; l++) {
      const x = x0 + cell * (l + 1);
      const y = y0 + cell * (k + 1);
      const on = k + l === diag;
      ctx.fillStyle = on ? withAlpha(c.curve, 0.16) : withAlpha(c.ink3, 0.05);
      ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
      ctx.strokeStyle = on ? c.curve : withAlpha(c.ink3, 0.5);
      ctx.lineWidth = on ? 1.8 : 0.8;
      ctx.strokeRect(x + 1, y + 1, cell - 2, cell - 2);
      // at 390 px a cell is ~18 px wide: squeeze the number into it rather than overprint the neighbours
      text(ctx, c, short(grid[k][l]), x + cell / 2, y + cell / 2, on ? c.ink : c.ink2, 'center', font, cell - 3);
    }
  }
  ctx.restore();
}
