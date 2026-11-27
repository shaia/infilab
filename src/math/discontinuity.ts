/**
 * MODEL SPECIFICATION
 *
 * System:        the points of discontinuity of lesson 4.2. A preset is a function f on ℝ (or on ℝ with one extra
 *                value f(a) added) and a point a of its domain; its one-sided limits at a are known by proof (the
 *                lesson and chapter 3 prove each one) and stored here as data, never computed from samples. The
 *                classification of definition 4.2.1 (removable / jump / second kind / continuous) is a function of
 *                those data and of f(a) (proposition 4.2.1א: the three kinds exhaust the discontinuities). Also: the
 *                two-seam piecewise function with parameters (a, b) of the figure, whose seam limits are exact
 *                linear expressions in a and b (proposition 4.2.3), and Riemann's function R (definition 3.2.14) in
 *                exact integer arithmetic.
 * Dynamics:      none: every quantity is a function of the figure's state (a preset, a zoom, two parameters, a
 *                threshold ε = k/100, a largest drawn denominator Q).
 * Boundary:      the parameters of the piecewise preset live on the grid PARAM_STEP = 1/2, so "continuous at both
 *                seams" is an exact equality of dyadic numbers in doubles. Riemann thresholds are ε = k/100 with
 *                k ∈ {1, …, 100}, and R(p/q) ≥ k/100 ⇔ k·q ≤ 100 for q the least denominator: integers only.
 * Ignored:       the curves are drawn from samples in doubles (Math.sin, division). `columnRange` gives the range of
 *                f over one pixel column: by samples where f is tame, and by the envelope where sin(1/x) turns a full
 *                period inside the column. A picture of the samples is evidence of what the lesson proves, never a
 *                proof, and the caption says so.
 * Valid when:    zoom windows of half-width 10⁻³ … 2 around the preset's point; Riemann denominators q ≤ 100.
 * Failure modes: a column that contains a itself, or a break of the preset, must not be joined across it: the
 *                figure draws each piece between consecutive breaks separately (`breaksIn`, `piecesOf`), and a break
 *                on an edge of the window counts too, or the last column would draw a vertical segment. For 1/x the values are
 *                unbounded; the figure clips them to the preset's y-range and marks the clipping with arrows.
 */

/* ------------------------------------------------------------------ one-sided limits and the classification */

/** A one-sided limit at a, as proved: a finite number, ±∞, or none at all (neither finite nor infinite). */
export type Side = { kind: 'finite'; value: number } | { kind: 'inf'; sign: 1 | -1 } | { kind: 'none' };

/** Definition 4.2.1, with "continuous" for a point where nothing is wrong (proposition 4.1.5). */
export type Kind = 'continuous' | 'removable' | 'jump' | 'second';

export const KIND_LABEL: Record<Kind, string> = {
  continuous: 'רציפה',
  removable: 'סליקה',
  jump: 'קפיצה',
  second: 'מהסוג השני',
};

const finite = (value: number): Side => ({ kind: 'finite', value });

/**
 * The kind of a ∈ D for f defined on a neighbourhood of a, from its one-sided limits and its value (definition
 * 4.2.1 and proposition 4.2.1א): second kind when a one-sided limit is not a finite number; jump when both are finite
 * and differ; otherwise the two-sided limit exists (3.6.3) and the point is continuous exactly when it equals f(a).
 */
export function classify(left: Side, right: Side, value: number): Kind {
  if (left.kind !== 'finite' || right.kind !== 'finite') return 'second';
  if (left.value !== right.value) return 'jump';
  return left.value === value ? 'continuous' : 'removable';
}

/* ------------------------------------------------------------------ the presets */

export type PresetId = 'floor' | 'removable' | 'sign' | 'sin-recip' | 'recip' | 'xsin';

export interface Preset {
  id: PresetId;
  /** chip text (Hebrew, formulas wrapped in LRI … PDI) */
  name: string;
  /** the formula, LTR math with no Hebrew (the figure wraps it in LRI … PDI), for the readout and the label */
  formula: string;
  /** the value at a when it is added to the formula, as LTR math ('f(1) = 0'); absent when the formula gives it */
  valueAt?: string;
  /** the point under study */
  a: number;
  /** f(a) */
  value: number;
  /** f(x) for x ≠ a (on the drawn window) */
  f: (x: number) => number;
  left: Side;
  right: Side;
  /** the y-range of the plot (fixed: zooming in x keeps the vertical scale, so a jump keeps its height) */
  y: [number, number];
  /** other points where f breaks (drawn as separate pieces), besides a */
  breaks: (lo: number, hi: number) => number[];
  /** sin(1/x)-type oscillation: the phase 1/x and the envelope |env(x)| of the values */
  osc?: { env: (x: number) => number };
  /** why the limits are what they are, in one line (Hebrew) */
  why: string;
}

const integersIn = (lo: number, hi: number) => {
  const out: number[] = [];
  for (let n = Math.ceil(lo); n <= Math.floor(hi); n++) out.push(n);
  return out;
};

export const PRESETS: Record<PresetId, Preset> = {
  floor: {
    id: 'floor',
    name: 'ערך שלם ב-1',
    formula: '⌊x⌋',
    a: 1,
    value: 1,
    f: (x) => Math.floor(x),
    left: finite(0),
    right: finite(1),
    y: [-1.5, 3.5],
    breaks: integersIn,
    why: 'משמאל ל-1 הערכים 0, ומימין 1 (שיעור 3.6).',
  },
  removable: {
    id: 'removable',
    name: 'חור בגרף',
    formula: '(x² − 1)/(x − 1)',
    valueAt: 'f(1) = 0',
    a: 1,
    value: 0,
    f: (x) => (x * x - 1) / (x - 1),
    left: finite(2),
    right: finite(2),
    y: [-1, 4.5],
    breaks: () => [],
    why: 'לכל x ≠ 1 הערך הוא x + 1, והגבול 2; הערך בנקודה 0.',
  },
  sign: {
    id: 'sign',
    name: 'פונקציית הסימן',
    formula: 'sgn x',
    a: 0,
    value: 0,
    f: (x) => Math.sign(x),
    left: finite(-1),
    right: finite(1),
    y: [-1.6, 1.6],
    breaks: () => [],
    why: 'משמאל ל-0 הערכים −1, ומימין 1.',
  },
  'sin-recip': {
    id: 'sin-recip',
    name: 'סינוס של ⁦1/x⁩',
    formula: 'sin(1/x)',
    valueAt: 'f(0) = 0',
    a: 0,
    value: 0,
    f: (x) => Math.sin(1 / x),
    left: { kind: 'none' },
    right: { kind: 'none' },
    y: [-1.6, 1.6],
    breaks: () => [],
    osc: { env: () => 1 },
    why: 'על ⁦1/(2πn)⁩ הערכים 0 ועל ⁦1/(π/2 + 2πn)⁩ הערכים 1: אין גבול מימין, וגם לא משמאל.',
  },
  recip: {
    id: 'recip',
    name: 'אחד חלקי x',
    formula: '1/x',
    valueAt: 'f(0) = 0',
    a: 0,
    value: 0,
    f: (x) => 1 / x,
    left: { kind: 'inf', sign: -1 },
    right: { kind: 'inf', sign: 1 },
    y: [-6, 6],
    breaks: () => [],
    why: 'מימין ל-0 הערכים שואפים לאינסוף, ומשמאל למינוס אינסוף: אף גבול חד-צדדי אינו מספר.',
  },
  xsin: {
    id: 'xsin',
    name: '⁦x·sin(1/x)⁩',
    formula: 'x·sin(1/x)',
    valueAt: 'f(0) = 0',
    a: 0,
    value: 0,
    f: (x) => x * Math.sin(1 / x),
    left: finite(0),
    right: finite(0),
    y: [-1.6, 1.6],
    breaks: () => [],
    osc: { env: (x) => Math.abs(x) },
    why: 'הערכים חסומים ב-⁦|x|⁩, ולכן שואפים ל-0 משני הצדדים, ו-⁦f(0) = 0⁩.',
  },
};

export const PRESET_IDS = Object.keys(PRESETS) as PresetId[];

/** The kind of the preset's point, by definition 4.2.1 from the proved limits. */
export const kindOf = (id: PresetId): Kind => {
  const p = PRESETS[id];
  return classify(p.left, p.right, p.value);
};

/** The zoom ladder: half-widths of the window [a − w, a + w]. */
export const ZOOMS = [2, 1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01, 0.005, 0.002, 0.001];

/**
 * The breaks of a preset in the closed window [lo, hi], with a itself when it lies there. Sorted. A break on an edge
 * counts: ⌊x⌋ on [−1, 3] jumps at 3, and a column that ends at 3 must stop short of it (`piecesOf`).
 */
export function breaksIn(p: Preset, lo: number, hi: number): number[] {
  const set = new Set<number>(p.breaks(lo, hi).filter((x) => x >= lo && x <= hi));
  if (p.a >= lo && p.a <= hi) set.add(p.a);
  return [...set].sort((u, v) => u - v);
}

/**
 * The pieces of [lo, hi] between consecutive breaks, each to be drawn on its own so that no column spans a break. An
 * end that is a break is moved inward by `gap` (the figure uses 10⁻⁶ of a pixel); a window edge that is not a break is
 * kept. A break on an edge leaves a piece of length 0, which is dropped, and moves the neighbouring end inward.
 */
export function piecesOf(lo: number, hi: number, breaks: number[], gap: number): [number, number][] {
  const bs = breaks.filter((x) => x >= lo && x <= hi);
  const cuts = [lo, ...bs, hi];
  const out: [number, number][] = [];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const u = cuts[i] + (bs.includes(cuts[i]) ? gap : 0);
    const v = cuts[i + 1] - (bs.includes(cuts[i + 1]) ? gap : 0);
    if (v > u) out.push([u, v]);
  }
  return out;
}

/**
 * The range [min, max] of the values of f over the column [x0, x1] (x0 < x1, the column contains no break). Where
 * sin(1/x) turns a full period inside the column (|1/x0 − 1/x1| ≥ 2π) the range is the envelope; otherwise samples.
 */
export function columnRange(p: Preset, x0: number, x1: number): [number, number] {
  if (p.osc && x0 * x1 > 0 && Math.abs(1 / x0 - 1 / x1) >= 2 * Math.PI) {
    const e = Math.max(p.osc.env(x0), p.osc.env(x1));
    return [-e, e];
  }
  const turns = p.osc && x0 * x1 > 0 ? Math.abs(1 / x0 - 1 / x1) : 0;
  const n = Math.min(400, Math.max(4, Math.ceil(turns / 0.1) + 4));
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i <= n; i++) {
    const v = p.f(x0 + ((x1 - x0) * i) / n);
    if (!Number.isFinite(v)) continue;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  return [lo, hi];
}

/* ------------------------------------------------------------------ the piecewise preset with two parameters */

/**
 * The figure's piecewise function (proposition 4.2.3, objective 2):
 *   f(x) = x + a      for x < 0
 *   f(x) = x² + 1     for 0 ≤ x ≤ 1
 *   f(x) = b − x      for x > 1
 * Seam 0: left limit a, value 1, right limit 1. Seam 1: left limit 2, value 2, right limit b − 1. Continuous at
 * both seams exactly when a = 1 and b = 3.
 */
export const PARAM_STEP = 0.5;
export const PARAM_MIN = -3;
export const PARAM_MAX = 5;

export function piecewise(a: number, b: number, x: number): number {
  if (x < 0) return x + a;
  if (x <= 1) return x * x + 1;
  return b - x;
}

export interface Seam {
  at: number;
  left: number;
  value: number;
  right: number;
  kind: Kind;
}

export function seams(a: number, b: number): [Seam, Seam] {
  const s0 = { at: 0, left: a, value: 1, right: 1 };
  const s1 = { at: 1, left: 2, value: 2, right: b - 1 };
  return [s0, s1].map((s) => ({ ...s, kind: classify(finite(s.left), finite(s.right), s.value) })) as [Seam, Seam];
}

export const fitsBoth = (a: number, b: number) => seams(a, b).every((s) => s.kind === 'continuous');

/** A parameter snapped to the grid and clamped to the slider's range. */
export const snapParam = (v: number) => Math.max(PARAM_MIN, Math.min(PARAM_MAX, Math.round(v / PARAM_STEP) * PARAM_STEP));

/* ------------------------------------------------------------------ Riemann's function, exactly */

export function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

/** R(p/q) for integers p, q with q ≥ 1: one over the least denominator q / gcd(p, q) (lemma 3.2.14א). */
export function riemann(p: number, q: number): { num: 1; den: number } {
  return { num: 1, den: q / (gcd(p, q) || q) };
}

/** The points of [0, 1] whose least denominator is at most Q, as reduced [p, q], sorted by q then p. */
export function reducedPoints(Q: number): [number, number][] {
  const out: [number, number][] = [];
  for (let q = 1; q <= Q; q++) for (let p = 0; p <= q; p++) if (gcd(p, q) === 1) out.push([p, q]);
  return out;
}

/** The largest denominator q with 1/q ≥ k/100, i.e. k·q ≤ 100 (k = 1 … 100). */
export const maxDenominator = (k: number) => Math.floor(100 / k);

/** How many points x of [0, 1] have R(x) ≥ k/100 (finitely many: proposition 3.2.15 (ב)). Exact. */
export const countAtLeast = (k: number) => reducedPoints(maxDenominator(k)).length;

/** Euler's count of 1 ≤ p ≤ q with gcd(p, q) = 1, used only by the tests to recompute countAtLeast by a formula. */
export function phi(q: number): number {
  let n = 0;
  for (let p = 1; p <= q; p++) if (gcd(p, q) === 1) n++;
  return n;
}

/** The riemann-count task: the threshold is at most 0.1 and the student's number is the exact count. */
export const RIEMANN_TASK_K = 10;
export const riemannTaskMet = (k: number, guess: number) => k <= RIEMANN_TASK_K && guess === countAtLeast(k);
