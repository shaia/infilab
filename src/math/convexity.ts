/**
 * MODEL SPECIFICATION
 *
 * System:        lesson 5.9's figure (ChordAbove): a real function f on an interval, two points x, y of the interval,
 *                a weight t ∈ [0, 1], the point z = tx + (1 − t)y, the height of the chord over z,
 *                t·f(x) + (1 − t)·f(y), and the signed gap  chord − graph = t·f(x) + (1 − t)·f(y) − f(z)
 *                (positive when the chord is above the graph: the definition of convexity, הגדרה 5.9.1, says the gap
 *                is ≥ 0 for every x, y, t). Also the tangent at a third point x₀ and the points where f″ changes sign.
 * Dynamics:      none.
 * Boundary:      every preset carries f, f′ and f″ as exact formulas (f′ and f″ are NaN where they do not exist: |x|
 *                at 0), and the list of points where f″ changes sign (`inflections`) and where f″ vanishes without
 *                changing sign (`flat`), worked out by hand from the formula of f″. The tests check f′ and f″ against
 *                `centralDiff` / `secondDiff`, and the sign lists against a sign scan of f″. For x² the gap has the
 *                closed form t(1 − t)(x − y)² (`sqGap`), tested against the definition.
 * Ignored:       exact arithmetic (doubles); the drawn graph is sampled.
 * Valid when:    x, y, x₀ lie in the preset's interval [a, b] (for −ln x the figure keeps a ≥ 0.05 > 0).
 * Failure modes: `minGapOnGrid` checks the definition only on a finite grid of (x, y, t): a nonnegative minimum there
 *                is evidence of convexity, never a proof, and the caption of the figure says so; a negative value is
 *                a genuine counterexample (it is one triple (x, y, t)), up to rounding near a gap of 0.
 */

export type ConvexId = 'sq' | 'abs' | 'cube' | 'neglog' | 'sin' | 'xexp' | 'quart';

export interface ConvexPreset {
  /** chip label: the formula wrapped in LRI … PDI */
  name: string;
  /** plain-text formula for the aria label */
  formula: string;
  f: (x: number) => number;
  /** exact first derivative; NaN where f is not differentiable */
  d1: (x: number) => number;
  /** exact second derivative; NaN where it does not exist */
  d2: (x: number) => number;
  /** the slider range [a, b] (for −ln x the domain is (0, 4] and a is kept away from 0) */
  a: number;
  b: number;
  /** points inside (a, b) where f″ changes sign: the inflection points (הגדרה 5.9.6, טענה 5.9.7 (ב)) */
  inflections: number[];
  /** points inside (a, b) where f″ = 0 and does not change sign (x⁴ at 0: טענה 5.9.7 (ג)) */
  flat: number[];
  /** what the lesson proves about f on [a, b], in Hebrew, for the readout */
  verdict: string;
  view: { x: [number, number]; y: [number, number] };
  start: { x: number; y: number; t: number; x0: number };
}

export const IDS: ConvexId[] = ['sq', 'abs', 'cube', 'neglog', 'sin', 'xexp', 'quart'];

const ltr = (s: string) => `⁦${s}⁩`;

export const PRESETS: Record<ConvexId, ConvexPreset> = {
  sq: {
    name: ltr('x²'),
    formula: 'f(x) = x²',
    f: (x) => x * x,
    d1: (x) => 2 * x,
    d2: () => 2,
    a: -2,
    b: 4.5,
    inflections: [],
    flat: [],
    verdict: `קמורה ממש בכל הישר: הפער הוא ${ltr('t(1 − t)(x − y)²')}`,
    view: { x: [-2.3, 4.8], y: [-2, 21] },
    start: { x: -1, y: 3, t: 0.5, x0: 1 },
  },
  abs: {
    name: ltr('|x|'),
    formula: 'f(x) = |x|',
    f: (x) => Math.abs(x),
    d1: (x) => (x > 0 ? 1 : x < 0 ? -1 : NaN),
    d2: (x) => (x === 0 ? NaN : 0),
    a: -2,
    b: 2,
    inflections: [],
    flat: [],
    verdict: 'קמורה (אי-שוויון המשולש), לא קמורה ממש, ולא גזירה ב-0',
    view: { x: [-2.3, 2.3], y: [-0.6, 2.5] },
    start: { x: -1.5, y: 1, t: 0.5, x0: 1 },
  },
  cube: {
    name: ltr('x³'),
    formula: 'f(x) = x³',
    f: (x) => x * x * x,
    d1: (x) => 3 * x * x,
    d2: (x) => 6 * x,
    a: -2,
    b: 2,
    inflections: [0],
    flat: [],
    verdict: 'קעורה ב-(−∞, 0] וקמורה ב-[0, ∞); לא קמורה בקטע כולו',
    view: { x: [-2.3, 2.3], y: [-9, 9] },
    start: { x: 0.5, y: 1.8, t: 0.5, x0: 1 },
  },
  neglog: {
    name: ltr('−ln x'),
    formula: 'f(x) = −ln x',
    f: (x) => -Math.log(x),
    d1: (x) => -1 / x,
    d2: (x) => 1 / (x * x),
    a: 0.05,
    b: 4,
    inflections: [],
    flat: [],
    verdict: `קמורה ממש ב-${ltr('(0, ∞)')}: ${ltr('f″(x) = 1/x² > 0')}`,
    view: { x: [-0.2, 4.2], y: [-1.7, 3.2] },
    start: { x: 0.25, y: 3, t: 0.5, x0: 1 },
  },
  sin: {
    name: ltr('sin x'),
    formula: 'f(x) = sin x',
    f: Math.sin,
    d1: Math.cos,
    d2: (x) => -Math.sin(x),
    a: 0,
    b: Math.PI,
    inflections: [],
    flat: [],
    verdict: `קעורה ב-${ltr('[0, π]')}: ${ltr('f″(x) = −sin x ≤ 0')}`,
    view: { x: [-0.2, 3.35], y: [-0.25, 1.25] },
    start: { x: 0.3, y: 2.6, t: 0.5, x0: 1.5 },
  },
  xexp: {
    name: ltr('x·e⁻ˣ'),
    formula: 'f(x) = x·e⁻ˣ',
    f: (x) => x * Math.exp(-x),
    d1: (x) => (1 - x) * Math.exp(-x),
    d2: (x) => (x - 2) * Math.exp(-x),
    a: 0,
    b: 6,
    inflections: [2],
    flat: [],
    verdict: 'קעורה ב-[0, 2] וקמורה ב-[2, ∞): נקודת פיתול ב-2',
    view: { x: [-0.3, 6.3], y: [-0.06, 0.46] },
    start: { x: 0.5, y: 5, t: 0.5, x0: 1 },
  },
  quart: {
    name: ltr('x⁴'),
    formula: 'f(x) = x⁴',
    f: (x) => x ** 4,
    d1: (x) => 4 * x ** 3,
    d2: (x) => 12 * x * x,
    a: -1.5,
    b: 1.5,
    inflections: [],
    flat: [0],
    verdict: `קמורה ממש, אף ש-${ltr('f″(0) = 0')}: ב-0 אין נקודת פיתול`,
    view: { x: [-1.7, 1.7], y: [-0.6, 5.4] },
    start: { x: -1, y: 1.2, t: 0.5, x0: 0.5 },
  },
};

export const isConvexId = (v: unknown): v is ConvexId => typeof v === 'string' && v in PRESETS;

/** z = tx + (1 − t)y: the point of [x, y] (or [y, x]) with weight t on x */
export const chordPoint = (x: number, y: number, t: number): number => t * x + (1 - t) * y;

/** the height of the chord over z = tx + (1 − t)y */
export const chordHeight = (f: (x: number) => number, x: number, y: number, t: number): number => t * f(x) + (1 - t) * f(y);

/** chord minus graph at z = tx + (1 − t)y: ≥ 0 for every x, y, t exactly when f is convex (הגדרה 5.9.1) */
export const gap = (f: (x: number) => number, x: number, y: number, t: number): number =>
  chordHeight(f, x, y, t) - f(chordPoint(x, y, t));

/** the closed form of the gap for f(x) = x² (טענה 5.9.1ב (ב)) */
export const sqGap = (x: number, y: number, t: number): number => t * (1 - t) * (x - y) ** 2;

/** the slope of the chord between x and y (x ≠ y) */
export const slope = (f: (x: number) => number, x: number, y: number): number => (f(y) - f(x)) / (y - x);

/** the tangent at x₀ as y = f(x₀) + f′(x₀)(x − x₀), or null where f is not differentiable */
export function tangent(id: ConvexId, x0: number): { m: number; at: (x: number) => number } | null {
  const P = PRESETS[id];
  const m = P.d1(x0);
  if (!Number.isFinite(m)) return null;
  const y0 = P.f(x0);
  return { m, at: (x) => y0 + m * (x - x0) };
}

/** the sign of f″ at x: 1, −1, 0, or NaN where f″ does not exist */
export function curvature(id: ConvexId, x: number): number {
  const v = PRESETS[id].d2(x);
  if (!Number.isFinite(v)) return NaN;
  return Math.abs(v) < 1e-12 ? 0 : Math.sign(v);
}

/**
 * The runs of [a, b] on which f″ keeps one sign, split at `inflections` (and, for |x|, at 0, where f″ does not
 * exist). Each run carries the sign of f″ at its midpoint. For the figure's sign strip.
 */
export function signRuns(id: ConvexId): { from: number; to: number; sign: number }[] {
  const P = PRESETS[id];
  const cuts = [P.a, ...P.inflections, ...(id === 'abs' ? [0] : []), P.b].sort((u, v) => u - v);
  const out: { from: number; to: number; sign: number }[] = [];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const mid = (cuts[i] + cuts[i + 1]) / 2;
    out.push({ from: cuts[i], to: cuts[i + 1], sign: curvature(id, mid) });
  }
  return out;
}

/**
 * The smallest gap over a grid of n points for x and y in [a, b] and m values of t in (0, 1), with where it occurs.
 * Evidence only: a nonnegative minimum on a grid proves nothing about the points between.
 */
export function minGapOnGrid(
  f: (x: number) => number,
  a: number,
  b: number,
  n = 41,
  m = 9,
): { value: number; x: number; y: number; t: number } {
  let best = { value: Infinity, x: a, y: b, t: 0.5 };
  for (let i = 0; i < n; i++) {
    const x = a + ((b - a) * i) / (n - 1);
    for (let j = i + 1; j < n; j++) {
      const y = a + ((b - a) * j) / (n - 1);
      for (let k = 1; k <= m; k++) {
        const t = k / (m + 1);
        const g = gap(f, x, y, t);
        if (g < best.value) best = { value: g, x, y, t };
      }
    }
  }
  return best;
}
