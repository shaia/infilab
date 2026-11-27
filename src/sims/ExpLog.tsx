/**
 * ExpLog: lesson 4.6's figure, the exponential and the logarithm, in three modes.
 *   build   aˣ as a supremum (definition 1.7.11, lemma 4.6.1): the rational powers a^{p/q} with q ≤ Q drawn as points
 *           over p/q; those with p/q ≤ x filled (they belong to the set whose sup is aˣ), those with p/q > x hollow
 *           (each is an upper bound). The horizontal line at aˣ is the sup. The student picks one rational power
 *           below x (a square) and reads how far it is from aˣ.
 *   mirror  the graph of aˣ (--curve) and of log_a (--curve-2), its reflection in y = x (definition 4.6.4,
 *           4.5.5): a point P = (t, aᵗ) and its mirror image P′ = (aᵗ, t); the readout says log_a(aᵗ) = t. With
 *           a = 1 the "mirror image" is the vertical line x = 1, which is not a graph: 1ˣ has no inverse.
 *   limit   the 1^∞ sequence (1 + a/n)^{bn} for n = 1…N against the line e^{ab} (4.6.8 (א), 4.6.9): the base tends
 *           to 1, the exponent to ±∞, and the limit depends on a·b only.
 * Mathematics: src/math/explog.ts (rational powers from roots, no exp; the curves and e^{ab} use Math.pow/exp only to
 * draw). Every point is a finite window: evidence, never the sup or the limit itself. The caption says so.
 *
 * Use:   <Spread figure={ExpLog} figureProps={{ mode: 'build', modes: ['build', 'mirror'], base: '2', x: 'sqrt2',
 *                                               Q: 5, tasks: ['sup-approach', 'mirror-log'] }}>
 *        <Step fig="fig-4-6a" set={{ mode: 'mirror', base: '2', t: 1 }}>
 *
 * PROPS (all optional except `id`, which the .astro wrapper takes from the Spread)
 *   mode    'build' (default) | 'mirror' | 'limit'.     modes: the modes offered as chips (none or one: no chips).
 *   base    'build': '2' | 'e' | '3' (a > 1); 'mirror': also 'half' and '1'. Default '2'.
 *   x       'build': the exponent, a number in [−1, 2.5] (snapped to 0.05) or 'sqrt2'. Default 'sqrt2'.
 *   Q       'build': the largest denominator, 1…40. Default 5.
 *   cand    'build': the chosen rational power, given as a number r; it snaps to the largest p/q ≤ r in the
 *           window (x − 1, x] with q ≤ Q. Default: the smallest such fraction.
 *   t       'mirror': the point's x-coordinate on the graph of aᵗ, in [−3, 3], step 0.005. Default 1.
 *   a, b    'limit': the parameters of (1 + a/n)^{bn}, each in [−3, 3], step 0.5. Default a = 1, b = 1.
 *   N       'limit': the last n drawn, 10…200 (step 10). Default 60.
 *   tasks   task ids below.
 * STEP KEYS: mode, base, x, Q, cand, t, a, b, N (as the props). A step never ticks a task.
 * TASKS (each ticks only on the student's own change, and never in the exact state the last text step produced)
 *   sup-approach  build, a = 2, x = √2, Q ≥ 20, and the chosen rational power p/q ≤ √2 is within 0.01 of 2^√2
 *                 (with Q = 20 only 24/17 is: gap 0.00452; 7/5 leaves 0.0261).
 *   mirror-log    mirror, a = 2, the point moved so that |t − log₂3| < 0.01 (log₂3 = 1.58496…): the mirror point
 *                 then sits over x = 3 and its height is log₂3.
 *   one-inf       limit, the student set a and b with a·b = 2: the limit is e².
 * Keyboard on the canvas: ← → move the chosen rational power (build), t (mirror) or N (limit).
 * Readouts carry data-readout="sup" | "cand" | "best" | "mirror" | "seq" | "limit".
 * Nothing moves by itself, so there is no animation for motionAllowed() to gate; the canvas loop honours it.
 * Colours: the sup / the limit is --limit (green); points of the set are filled --point-in, upper bounds hollow
 * --point-out; the chosen power is a --curve-2 square (shape as well as colour).
 */

import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { BASES, TARGETS, fractionsIn, firstDefined, oneInf, ratPow, type BaseId, type Fraction } from '~/math/explog';
import { markTask } from '~/progress/store';
import { subscribeSteps } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo, type Palette } from './core/canvas';
import { sci } from './core/format';
import { withAlpha } from './core/ink';
import { drawAxes, drawCurve, insetBox, makePlot, type Box, type Plot } from './core/plot';
import SimShell, { Slider, Toggle, type TaskDef } from './core/SimShell';

type Mode = 'build' | 'mirror' | 'limit';
const MODES: Mode[] = ['build', 'mirror', 'limit'];
const MODE_NAME: Record<Mode, string> = {
  build: 'בונים את ⁦aˣ⁩ מחזקות רציונליות',
  mirror: 'המעריכית והלוגריתם',
  limit: 'אחד בחזקת אינסוף',
};
const BUILD_BASES: BaseId[] = ['2', 'e', '3'];
const MIRROR_BASES: BaseId[] = ['2', 'e', 'half', '1'];

/** LTR isolate (LRI … PDI) for math inside Hebrew text; no-break spaces keep the formula on one line */
const L = (s: string) => `⁦${s.replace(/ /g, '\u00a0')}⁩`;

const TASK_LABEL: Record<string, string> = {
  'sup-approach': `עם ${L('a = 2')} ו-${L('x = √2')}, הגדילו את Q ל-20 לפחות ובחרו חזקה רציונלית ${L('2ʳ')} עם ${L('r = p/q ≤ √2')} שרחוקה מ-${L('2ˣ')} פחות מ-0.01.`,
  'mirror-log': `עם ${L('a = 2')}, הזיזו את הנקודה עד שהשיקוף שלה עומד מעל ${L('x = 3')}, וקראו את ${L('log₂ 3')} בדיוק של 0.01.`,
  'one-inf': `בחרו a ו-b כך שהסדרה ${L('(1 + a/n)ᵇⁿ')} תשאף ל-${L('e²')}.`,
};

/**
 * The top inset of the plot box in 'build' and 'limit': the reset and fullscreen buttons (34 px, 8 px from the top)
 * sit over the canvas's top-right corner, where both graphs climb, so no data may be drawn above this line.
 */
const TOP = 46;

interface State {
  mode: Mode;
  base: BaseId;
  x: number;
  Q: number;
  cand: number;
  t: number;
  a: number;
  b: number;
  N: number;
}

export interface ExpLogProps {
  id: string;
  mode?: Mode;
  modes?: Mode[];
  base?: BaseId;
  x?: number | 'sqrt2';
  Q?: number;
  cand?: number;
  t?: number;
  a?: number;
  b?: number;
  N?: number;
  tasks?: string[];
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const snap = (v: number, step: number) => Math.round(v / step) * step;
const snapX = (v: unknown): number | null =>
  v === 'sqrt2' ? Math.SQRT2 : typeof v === 'number' && Number.isFinite(v) ? Number(clamp(snap(v, 0.05), -1, 2.5).toFixed(2)) : null;
const isSqrt2 = (x: number) => x === Math.SQRT2;

/** the rational powers the student may choose: p/q in (x − 1, x] with q ≤ Q */
const candidates = (x: number, Q: number): Fraction[] => fractionsIn(x - 1, x, Q).filter((f) => f.r <= x && f.r > x - 1);
/** the largest candidate ≤ r, or the smallest candidate */
function snapCand(x: number, Q: number, r: number): number {
  const cs = candidates(x, Q);
  let out = cs[0]?.r ?? x;
  for (const f of cs) if (f.r <= r + 1e-12) out = f.r;
  return out;
}

function baseFor(mode: Mode, b: BaseId): BaseId {
  if (mode === 'build') return BUILD_BASES.includes(b) ? b : '2';
  return b;
}

function fresh(p: ExpLogProps): State {
  const mode = p.mode && MODES.includes(p.mode) ? p.mode : 'build';
  const x = snapX(p.x ?? 'sqrt2') ?? Math.SQRT2;
  const Q = clamp(Math.round(p.Q ?? 5), 1, 40);
  return {
    mode,
    base: baseFor(mode, p.base && p.base in BASES ? p.base : '2'),
    x,
    Q,
    cand: snapCand(x, Q, p.cand ?? -Infinity),
    t: clamp(snap(p.t ?? 1, 0.005), -3, 3),
    a: clamp(snap(p.a ?? 1, 0.5), -3, 3),
    b: clamp(snap(p.b ?? 1, 0.5), -3, 3),
    N: clamp(snap(p.N ?? 60, 10), 10, 200),
  };
}

function applyStep(prev: State, st: Record<string, unknown>): State {
  const next = { ...prev };
  if (typeof st.mode === 'string' && MODES.includes(st.mode as Mode)) next.mode = st.mode as Mode;
  if (typeof st.base === 'string' && st.base in BASES) next.base = st.base as BaseId;
  next.base = baseFor(next.mode, next.base);
  const x = snapX(st.x);
  if (x !== null) next.x = x;
  if (typeof st.Q === 'number') next.Q = clamp(Math.round(st.Q), 1, 40);
  next.cand = snapCand(next.x, next.Q, typeof st.cand === 'number' ? st.cand : x !== null ? -Infinity : next.cand);
  if (typeof st.t === 'number') next.t = clamp(snap(st.t, 0.005), -3, 3);
  if (typeof st.a === 'number') next.a = clamp(snap(st.a, 0.5), -3, 3);
  if (typeof st.b === 'number') next.b = clamp(snap(st.b, 0.5), -3, 3);
  if (typeof st.N === 'number') next.N = clamp(snap(st.N, 10), 10, 200);
  return next;
}

const sameState = (s: State | null, t: State) => !!s && (Object.keys(t) as (keyof State)[]).every((k) => s[k] === t[k]);

/** A number for the readout: a typographic minus, d decimals, trailing zeros dropped. */
function num(v: number, d = 4): string {
  if (!Number.isFinite(v)) return v > 0 ? '∞' : '−∞';
  if (Math.abs(v) >= 1e6) return sci(v, 3).replace(/^-/, '−');
  const t = Number(v.toFixed(d)).toString();
  return t === '-0' ? '0' : t.replace(/^-/, '−');
}
const xText = (x: number) => (isSqrt2(x) ? '√2' : num(x, 2));
const baseText = (b: BaseId) => (b === 'e' ? 'e' : b === 'half' ? '1/2' : b);
/** the base as it stands under an exponent: 1/2 needs parentheses, (1/2)ˣ */
const powBase = (b: BaseId) => (b === 'half' ? '(1/2)' : baseText(b));
const frac = (f: Fraction) => (f.q === 1 ? num(f.p, 0) : `${num(f.p, 0)}/${f.q}`);

/** the base of (1 + a/n)^{bn} as written: (1 + 1/n), (1 − 3/n), (1 + 1.5/n); a = 0 leaves 1 */
function seqBase(a: number): string {
  if (a === 0) return '1';
  return `(1 ${a < 0 ? '−' : '+'} ${num(Math.abs(a), 1)}/n)`;
}
/** the exponent bn as written: n, −n, 2n, −0.5n, 0 */
function seqExp(b: number): string {
  if (b === 0) return '0';
  if (b === 1) return 'n';
  if (b === -1) return '−n';
  return `${num(b, 1)}n`;
}

/** math in a DOM readout: an LTR island that never wraps; children may hold <sup>, <sub> and <b> */
const M = (p: { children: ComponentChildren }) => (
  <bdi dir="ltr" style={{ whiteSpace: 'nowrap' }}>
    {p.children}
  </bdi>
);

/* ------------------------------------------------------------------------------------------------ drawing */

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
}
function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, stroke: string, paper: string) {
  ctx.fillStyle = paper;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = Math.max(1.2, r * 0.45);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();
}
function hline(ctx: CanvasRenderingContext2D, plot: Plot, y: number, color: string, dash: number[] = [], width = 2) {
  const sy = plot.py(y);
  if (sy < plot.box.y - 1 || sy > plot.box.y + plot.box.h + 1) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(plot.box.x, sy);
  ctx.lineTo(plot.box.x + plot.box.w, sy);
  ctx.stroke();
  ctx.restore();
}
function vline(ctx: CanvasRenderingContext2D, plot: Plot, x: number, color: string, dash: number[] = [], width = 1.4) {
  const sx = plot.px(x);
  if (sx < plot.box.x - 1 || sx > plot.box.x + plot.box.w + 1) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(sx, plot.box.y);
  ctx.lineTo(sx, plot.box.y + plot.box.h);
  ctx.stroke();
  ctx.restore();
}
function label(ctx: CanvasRenderingContext2D, p: Palette, text: string, x: number, y: number, color: string, align: CanvasTextAlign = 'left') {
  ctx.save();
  ctx.font = `600 12px ${p.fontUi}`;
  ctx.direction = 'ltr';
  ctx.textAlign = align;
  ctx.textBaseline = 'bottom';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** A run of a canvas formula: plain text, a superscript or a subscript. */
type Run = string | { sup: string } | { sub: string };

/**
 * A formula on the canvas with real superscripts and subscripts (aˣ, log₂ x, e^{ab}), drawn LTR run by run: a script
 * is a smaller font raised or lowered from the baseline `y`. Returns the width drawn.
 */
function formula(
  ctx: CanvasRenderingContext2D,
  p: Palette,
  runs: Run[],
  x: number,
  y: number,
  color: string,
  align: 'left' | 'center' | 'right' = 'left',
  size = 12,
): number {
  const small = Math.round(size * 0.75);
  const parts = runs.map((r) =>
    typeof r === 'string' ? { t: r, s: size, dy: 0 } : 'sup' in r ? { t: r.sup, s: small, dy: -0.42 * size } : { t: r.sub, s: small, dy: 0.28 * size },
  );
  ctx.save();
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  const widths = parts.map((q) => {
    ctx.font = `600 ${q.s}px ${p.fontUi}`;
    return ctx.measureText(q.t).width;
  });
  const w = widths.reduce((u, v) => u + v, 0);
  let cx = align === 'left' ? x : align === 'center' ? x - w / 2 : x - w;
  parts.forEach((q, i) => {
    ctx.font = `600 ${q.s}px ${p.fontUi}`;
    ctx.fillText(q.t, cx, y + q.dy);
    cx += widths[i];
  });
  ctx.restore();
  return w;
}

function drawBuild(ctx: CanvasRenderingContext2D, box: Box, p: Palette, s: State): Plot {
  const a = BASES[s.base].a;
  const x0 = s.x - 2;
  const x1 = s.x + 0.6;
  const sup = Math.pow(a, s.x);
  const plot = makePlot(box, { min: x0, max: x1, label: 'r' }, { min: 0, max: Math.pow(a, x1) * 1.08, label: 'aʳ' });
  drawAxes(ctx, plot, p);
  // the real power r ↦ aʳ, faint: what the points approach
  drawCurve(ctx, plot, (r) => Math.pow(a, r), { color: withAlpha(p.ink3, 0.6), width: 1.2, dash: [4, 4] });
  vline(ctx, plot, s.x, p.ink2, [3, 4]);
  // the sup: the green line at aˣ
  hline(ctx, plot, sup, p.limit, [], 2);
  formula(ctx, p, ['a', { sup: 'x' }, ` ≈ ${num(sup, 4)}`], box.x + 6, plot.py(sup) - 6, p.limit);
  // the rational powers with q ≤ Q in the window: filled below x (in the set), hollow above x (upper bounds).
  // Past Q = 20 they crowd into a band along the curve: the dots shrink and the rings grow, with a thin stroke and no
  // fill, so that the filled run and the ringed run still differ in shape and not only in colour.
  const pts = fractionsIn(x0, x1, s.Q);
  const dense = s.Q > 20;
  const r = dense ? 1.5 : s.Q > 8 ? 2.8 : 3.6;
  ctx.save();
  for (const f of pts) {
    const v = ratPow(a, f.p, f.q);
    const sx = plot.px(f.r);
    const sy = plot.py(v);
    if (f.r <= s.x) dot(ctx, sx, sy, r, p.pointIn);
    else if (!dense) ring(ctx, sx, sy, r, p.pointOut, p.paper);
    else {
      ctx.strokeStyle = p.pointOut;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.8, 0, 2 * Math.PI);
      ctx.stroke();
    }
  }
  ctx.restore();
  // the chosen rational power: a square with a guide to the sup line
  const cs = candidates(s.x, s.Q);
  const c = cs.find((f) => Math.abs(f.r - s.cand) < 1e-12);
  if (c) {
    const v = ratPow(a, c.p, c.q);
    const sx = plot.px(c.r);
    const sy = plot.py(v);
    ctx.save();
    ctx.strokeStyle = p.curve2;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([2, 3]);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx, plot.py(sup));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineWidth = 2.2;
    ctx.strokeRect(sx - 6, sy - 6, 12, 12);
    ctx.restore();
    label(ctx, p, frac(c), sx, sy - 9, p.curve2, 'center');
  }
  return plot;
}

function drawMirror(ctx: CanvasRenderingContext2D, outer: Box, p: Palette, s: State): Plot {
  const lo = -3.5;
  const hi = 5.5;
  const side = Math.min(outer.w, outer.h);
  const box: Box = { x: outer.x + (outer.w - side) / 2, y: outer.y, w: side, h: side };
  const plot = makePlot(box, { min: lo, max: hi }, { min: lo, max: hi });
  drawAxes(ctx, plot, p);
  // the axes through the origin and the mirror line y = x
  vline(ctx, plot, 0, p.ink3, [], 1);
  hline(ctx, plot, 0, p.ink3, [], 1);
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
  ctx.strokeStyle = p.ink2;
  ctx.lineWidth = 1.2;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(plot.px(lo), plot.py(lo));
  ctx.lineTo(plot.px(hi), plot.py(hi));
  ctx.stroke();
  ctx.restore();
  const a = BASES[s.base].a;
  drawCurve(ctx, plot, (x) => Math.pow(a, x), { color: p.curve, width: 2.4, samples: 400 });
  if (s.base === '1') {
    // the "reflection" of y = 1 is the vertical line x = 1: not the graph of a function
    vline(ctx, plot, 1, p.curve2, [7, 5], 2.4);
  } else {
    drawCurve(ctx, plot, (x) => (x > 0 ? Math.log(x) / Math.log(a) : NaN), { color: p.curve2, width: 2.4, dash: [8, 4], samples: 800 });
  }
  const P: [number, number] = [s.t, Math.pow(a, s.t)];
  const Pm: [number, number] = [P[1], P[0]];
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
  // the segment P P′ is perpendicular to y = x
  ctx.strokeStyle = withAlpha(p.ink2, 0.8);
  ctx.lineWidth = 1.2;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(plot.px(P[0]), plot.py(P[1]));
  ctx.lineTo(plot.px(Pm[0]), plot.py(Pm[1]));
  ctx.stroke();
  // guides from P′ to the x-axis (its x is aᵗ) and to the y-axis (its height is t)
  ctx.strokeStyle = withAlpha(p.curve2, 0.7);
  ctx.beginPath();
  ctx.moveTo(plot.px(Pm[0]), plot.py(0));
  ctx.lineTo(plot.px(Pm[0]), plot.py(Pm[1]));
  ctx.lineTo(plot.px(0), plot.py(Pm[1]));
  ctx.stroke();
  ctx.setLineDash([]);
  dot(ctx, plot.px(P[0]), plot.py(P[1]), 5.5, p.curve);
  // the mirror point: a square (shape, not only colour)
  ctx.strokeStyle = p.curve2;
  ctx.fillStyle = p.paper;
  ctx.lineWidth = 2.4;
  ctx.fillRect(plot.px(Pm[0]) - 5, plot.py(Pm[1]) - 5, 10, 10);
  ctx.strokeRect(plot.px(Pm[0]) - 5, plot.py(Pm[1]) - 5, 10, 10);
  ctx.restore();
  // the labels sit at the right edge, but never higher than 56 px from the top: above that are the reset and
  // fullscreen buttons
  const below = (y: number) => Math.max(56, y);
  formula(ctx, p, [`y = ${powBase(s.base)}`, { sup: 'x' }], box.x + box.w - 6, below(plot.py(Math.min(hi - 0.3, Math.pow(a, 1.6))) - 5), p.curve, 'right');
  if (s.base !== '1')
    formula(ctx, p, ['y = log', { sub: baseText(s.base) }, ' x'], box.x + box.w - 6, below(plot.py(Math.log(5) / Math.log(a)) - 7), p.curve2, 'right');
  return plot;
}

function drawLimit(ctx: CanvasRenderingContext2D, box: Box, p: Palette, s: State): Plot {
  const L0 = Math.exp(s.a * s.b);
  const top = Math.max(2 * L0, 2.2);
  // no y title for drawAxes: it draws titles right-to-left, which turns "(1 + a/n)" around; the title is drawn here
  const plot = makePlot(box, { min: 0, max: s.N + 1, label: 'n' }, { min: 0, max: top });
  drawAxes(ctx, plot, p);
  ctx.save();
  ctx.translate(box.x - 40, box.y + box.h / 2);
  ctx.rotate(-Math.PI / 2);
  formula(ctx, p, ['(1 + a/n)', { sup: 'bn' }], 0, 11, p.ink, 'center');
  ctx.restore();
  hline(ctx, plot, L0, p.limit, [], 2);
  // the limit's legend sits above the plot box, where no term of the sequence is drawn (beside the line it covered
  // the terms whenever the limit was small)
  const ly = box.y - 12;
  ctx.save();
  ctx.strokeStyle = p.limit;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(box.x, ly - 4);
  ctx.lineTo(box.x + 18, ly - 4);
  ctx.stroke();
  ctx.restore();
  formula(ctx, p, ['e', { sup: 'ab' }, ` ≈ ${num(L0, 4)}`], box.x + 24, ly, p.limit);
  hline(ctx, plot, 1, p.ink3, [3, 4], 1);
  const r = s.N > 120 ? 2 : s.N > 60 ? 2.6 : 3.4;
  for (let n = 1; n <= s.N; n++) {
    const v = oneInf(s.a, s.b, n);
    const sx = plot.px(n);
    if (!Number.isFinite(v)) continue;
    if (v > top) {
      // above the window: a hollow triangle on the top edge
      ctx.save();
      ctx.strokeStyle = p.pointOut;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(sx, box.y + 1);
      ctx.lineTo(sx - 4, box.y + 8);
      ctx.lineTo(sx + 4, box.y + 8);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    } else dot(ctx, sx, plot.py(v), r, p.curve);
  }
  return plot;
}

/* ------------------------------------------------------------------------------------------------ component */

export default function ExpLog(props: ExpLogProps) {
  const [s, setS] = useState<State>(() => fresh(props));
  const [live, setLive] = useState('');
  const stepState = useRef<State | null>(null);
  const tasks: TaskDef[] = (props.tasks ?? []).map((id) => ({ id, label: TASK_LABEL[id] ?? id }));
  const has = (t: string) => props.tasks?.includes(t) ?? false;

  /** the learner's own change: the only place a task can tick */
  const userSet = (patch: Partial<State>) => {
    const next = { ...s, ...patch };
    next.base = baseFor(next.mode, next.base);
    next.cand = snapCand(next.x, next.Q, next.cand);
    setS(next);
    if (sameState(stepState.current, next)) return;
    const tick = (t: string) => markTask(`${props.id}:${t}`);
    if (has('sup-approach') && next.mode === 'build' && next.base === '2' && isSqrt2(next.x) && next.Q >= 20) {
      const c = candidates(next.x, next.Q).find((f) => Math.abs(f.r - next.cand) < 1e-12);
      if (c && TARGETS.supValue - ratPow(2, c.p, c.q) < 0.01) tick('sup-approach');
    }
    if (has('mirror-log') && next.mode === 'mirror' && next.base === '2' && Math.abs(next.t - TARGETS.log2of3) < 0.01) tick('mirror-log');
    if (has('one-inf') && next.mode === 'limit' && (patch.a !== undefined || patch.b !== undefined) && next.a * next.b === 2) tick('one-inf');
  };

  useEffect(
    () =>
      subscribeSteps(props.id, (st) => {
        setS((prev) => {
          const next = applyStep(prev, st);
          stepState.current = next;
          return next;
        });
      }),
    [props.id],
  );

  const a = BASES[s.base].a;
  const sup = Math.pow(a, s.x);
  const cands = candidates(s.x, s.Q);
  const ci = Math.max(0, cands.findIndex((f) => Math.abs(f.r - s.cand) < 1e-12));
  const cand = cands[ci];
  const candV = cand ? ratPow(a, cand.p, cand.q) : NaN;
  const best = cands[cands.length - 1];
  const bestV = best ? ratPow(a, best.p, best.q) : NaN;
  const Pa = Math.pow(a, s.t);
  const L0 = Math.exp(s.a * s.b);
  const seqN = oneInf(s.a, s.b, s.N);
  const n0 = firstDefined(s.a);

  const describe = () => {
    if (s.mode === 'build')
      return `בסיס ${baseText(s.base)}, מעריך ${xText(s.x)}, מכנים עד ${s.Q}. הסופרמום ${num(sup)}. החזקה שנבחרה ${cand ? frac(cand) : ''}, ערכה ${num(candV)}, הפער ${num(sup - candV)}.`;
    if (s.mode === 'mirror')
      return s.base === '1'
        ? 'בסיס 1: הגרף הוא הקו y = 1, והשיקוף שלו קו אנכי, שאינו גרף של פונקציה.'
        : `בסיס ${L(baseText(s.base))}: הנקודה ${L(`(${num(s.t, 3)}, ${num(Pa)})`)} על הגרף של החזקה, והשיקוף ${L(`(${num(Pa)}, ${num(s.t, 3)})`)} על הגרף של הלוגריתם.`;
    return `הסדרה ${L(seqBase(s.a))} בחזקת ${L(seqExp(s.b))}: ב-${L(`n = ${s.N}`)} ערכה ${L(num(seqN))}, והגבול e בחזקת ${L(num(s.a * s.b, 2))} שהוא ${L(num(L0))}.`;
  };
  useEffect(() => {
    const id = setTimeout(() => setLive(describe()), 300);
    return () => clearTimeout(id);
  }, [s]);

  const draw = ({ ctx, view, palette: p }: FrameInfo) => {
    const narrow = view.w < 420;
    const outer: Box = { x: 0, y: 0, w: view.w, h: view.h };
    const box = insetBox(outer, { l: narrow ? 44 : 56, r: narrow ? 8 : 14, t: TOP, b: 44 });
    if (s.mode === 'build') drawBuild(ctx, box, p, s);
    else if (s.mode === 'mirror') drawMirror(ctx, insetBox(outer, { l: narrow ? 30 : 38, r: 8, t: 10, b: 26 }), p, s);
    else drawLimit(ctx, box, p, s);
  };
  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1.2, worldHeight: 1, animate: false });
  useEffect(invalidate, [s]);

  const onKeyDown = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    if (s.mode === 'build') {
      const j = clamp(ci + d, 0, cands.length - 1);
      if (cands[j]) userSet({ cand: cands[j].r });
    } else if (s.mode === 'mirror') userSet({ t: clamp(Number((s.t + d * 0.005).toFixed(3)), -3, 3) });
    else userSet({ N: clamp(s.N + 10 * d, 10, 200) });
  };

  const modes = (props.modes ?? []).filter((m) => MODES.includes(m));
  const pickMode = (mode: Mode) => mode !== s.mode && userSet({ mode, base: baseFor(mode, s.base) });
  const bases = s.mode === 'build' ? BUILD_BASES : MIRROR_BASES;

  const readout =
    s.mode === 'build' ? (
      <>
        <span data-readout="sup">
          {L(`a = ${baseText(s.base)}`)}, {L(`x = ${xText(s.x)}`)}: הסופרמום הוא{' '}
          <M>
            aˣ ≈ <b class="q">{num(sup, 5)}</b>
          </M>
        </span>
        {cand && (
          <span data-readout="cand">
            החזקה שבחרתם:{' '}
            <M>
              <b class="q">
                {powBase(s.base)}
                <sup>{frac(cand)}</sup>
              </b>{' '}
              ≈ <b class="q">{num(candV, 5)}</b>
            </M>
            , והפער עד הסופרמום <b class="q">{L(num(sup - candV, 5))}</b>
          </span>
        )}
        {best && (
          <span data-readout="best">
            עם מכנים עד <b class="q">{s.Q}</b> השבר הגדול ביותר שאינו עולה על {L(`x = ${xText(s.x)}`)} הוא <b class="q">{L(frac(best))}</b>, והפער שלו{' '}
            <b class="q">{L(num(sup - bestV, 5))}</b>.
          </span>
        )}
      </>
    ) : s.mode === 'mirror' ? (
      <span data-readout="mirror">
        {s.base === '1' ? (
          <>
            {L('1ˣ = 1')} לכל x: הפונקציה אינה חד-חד-ערכית, והשיקוף שלה הוא הקו האנכי {L('x = 1')}, שאינו גרף של פונקציה. אין לוגריתם בבסיס 1.
          </>
        ) : (
          <>
            הנקודה על הגרף: {L(`(${num(s.t, 3)}, ${num(Pa, 4)})`)}. השיקוף שלה: {L(`(${num(Pa, 4)}, ${num(s.t, 3)})`)}, כלומר{' '}
            <b class="q">
              <M>
                log<sub>{baseText(s.base)}</sub>({num(Pa, 4)}) = {num(s.t, 3)}
              </M>
            </b>
          </>
        )}
      </span>
    ) : (
      <>
        <span data-readout="seq">
          ב-<b class="q">{L(`n = ${s.N}`)}</b>:{' '}
          <M>
            {seqBase(s.a)}
            <sup>{seqExp(s.b)}</sup> ≈ <b class="q">{num(seqN, 5)}</b>
          </M>
          {n0 > 1 && <> (מוגדרת מ-{L(`n = ${n0}`)}: לפני כן הבסיס אינו חיובי)</>}
        </span>
        <span data-readout="limit">
          הגבול:{' '}
          <M>
            e<sup>ab</sup> = e<sup>{num(s.a * s.b, 2)}</sup> ≈ <b class="q">{num(L0, 5)}</b>
          </M>
        </span>
      </>
    );

  const controls = (
    <>
      {modes.length > 1 && (
        <div class="group" role="group" aria-label="מצב">
          {modes.map((m) => (
            <Toggle key={m} label={MODE_NAME[m]} on={s.mode === m} onChange={() => pickMode(m)} />
          ))}
        </div>
      )}
      {s.mode !== 'limit' && (
        <div class="group" role="group" aria-label="הבסיס">
          {bases.map((b) => (
            <Toggle key={b} label={BASES[b].name} on={s.base === b} onChange={() => userSet({ base: b })} />
          ))}
        </div>
      )}
      {s.mode === 'build' && (
        <>
          <div class="group">
            <Toggle label="⁦x = √2⁩" on={isSqrt2(s.x)} onChange={() => userSet({ x: Math.SQRT2 })} />
          </div>
          <Slider label="x: המעריך" value={s.x} min={-1} max={2.5} step={0.05} format={(v) => xText(v)} onChange={(v) => userSet({ x: snapX(v) ?? s.x })} />
          <Slider label="Q: המכנה הגדול ביותר" value={s.Q} min={1} max={40} step={1} format={(v) => String(v)} onChange={(v) => userSet({ Q: v })} />
          <Slider
            label="החזקה שבוחרים: p/q"
            value={ci}
            min={0}
            max={Math.max(0, cands.length - 1)}
            step={1}
            format={(i) => (cands[i] ? frac(cands[i]) : '')}
            onChange={(i) => cands[i] && userSet({ cand: cands[i].r })}
          />
        </>
      )}
      {s.mode === 'mirror' && (
        <Slider label="t: המקום על הגרף" value={s.t} min={-3} max={3} step={0.005} format={(v) => num(v, 3)} onChange={(v) => userSet({ t: Number(v.toFixed(3)) })} />
      )}
      {s.mode === 'limit' && (
        <>
          <Slider label="a" value={s.a} min={-3} max={3} step={0.5} format={(v) => num(v, 1)} onChange={(v) => userSet({ a: v })} />
          <Slider label="b" value={s.b} min={-3} max={3} step={0.5} format={(v) => num(v, 1)} onChange={(v) => userSet({ b: v })} />
          <Slider label="N: עד איזה n" value={s.N} min={10} max={200} step={10} format={(v) => String(v)} onChange={(v) => userSet({ N: v })} />
        </>
      )}
    </>
  );

  const aria =
    s.mode === 'build'
      ? `איור חי: החזקות הרציונליות של ${baseText(s.base)} עם מכנים עד ${s.Q}, כנקודות מעל המעריך. נקודות שהמעריך שלהן לכל היותר ${xText(s.x)} מלאות, ומעליו חלולות. קו ירוק בגובה הסופרמום. במקלדת: חצים ימינה ושמאלה מחליפים את החזקה שנבחרה.`
      : s.mode === 'mirror'
        ? `איור חי: הגרף של ${baseText(s.base)} בחזקת x ושיקופו בקו y = x, הגרף של הלוגריתם. נקודה על הגרף ונקודת השיקוף שלה, בריבוע. במקלדת: חצים מזיזים את הנקודה.`
        : `איור חי: איברי הסדרה (1 + a/n) בחזקת bn כנקודות מעל n, וקו ירוק בגובה e בחזקת ab. במקלדת: חצים משנים את N.`;

  return (
    <SimShell
      fig={props.id}
      label={aria}
      canvasRef={canvasRef}
      aspect={1.2}
      live={live}
      tasks={tasks}
      onKeyDown={onKeyDown}
      onReset={() => {
        setS(fresh(props));
        stepState.current = null;
        setLive('האיור אופס.');
      }}
      readout={readout}
      controls={controls}
    />
  );
}
