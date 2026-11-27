/**
 * MODEL SPECIFICATION
 *
 * System:        lesson 5.7's figure (DarbouxProbe): a differentiable function f on a window of the x-axis, drawn
 *                with its derivative f′ (both from exact formulas per preset), in two modes. `monotone`: the sign of
 *                f′ on the open interval between two markers, read from the exact zeros of f′ (טענה 5.7.2 says what
 *                it implies for f). `darboux`: for a target y strictly between f′(a) and f′(b) on the preset's
 *                interval [a, b], the auxiliary g(x) = f(x) − yx of the proof of משפט 5.7.4 and the point c where g
 *                takes its minimum on [a, b] (its maximum when f′(a) > f′(b)), at which f′(c) = y.
 * Dynamics:      none.
 * Boundary:      f and f′ are closed forms; nothing is differentiated numerically. The zeros of f′ in the window are
 *                listed exactly for every preset but `x2sin` (x² sin(1/x), whose derivative 2x sin(1/x) − cos(1/x) has
 *                infinitely many zeros near 0): there the sign between the markers is read from a sample, and the
 *                result says so. The extreme point c of g is found on a grid (gridExtrema) and refined: by bisection
 *                on g′ = f′ − y when the grid bracket holds a sign change of g′, else by a golden-section search on
 *                g. For `cubic12`, `cube` and `ineq` c also has a closed form (exactC), and the tests compare the two.
 * Ignored:       exact arithmetic (doubles); the drawn graphs are sampled.
 * Valid when:    y lies strictly between f′(a) and f′(b).
 * Failure modes: near 0 the preset `x2sin` oscillates faster than any grid, so its drawn f′ there is a smear and a
 *                sampled sign is evidence only; the point c found on a grid is evidence of the theorem, never a
 *                proof of it. The caption of the figure says so.
 */

import { gridExtrema, type Fn } from './analysis';

export type DarbouxId = 'cubic12' | 'cube' | 'x2sin' | 'ineq';
export type DarbouxMode = 'monotone' | 'darboux';

export interface DarbouxPreset {
  /** chip label: the formula wrapped in LRI … PDI */
  name: string;
  /** plain-text formula for the aria label and the live line */
  formula: string;
  /** plain-text formula of f′ */
  dFormula: string;
  f: Fn;
  df: Fn;
  /** the drawn window of the x-axis */
  x: [number, number];
  /** value range of the f panel and of the f′ panel */
  y: [number, number];
  dy: [number, number];
  /** the interval [a, b] of the Darboux mode */
  ab: [number, number];
  /** a printable name of a and b (1/(2π) is not a short decimal) */
  abText: [string, string];
  /** every zero of f′ in the window, exactly; null when there are infinitely many */
  zeros: number[] | null;
  /** default markers of the monotone mode (never an answer of a task) */
  markers: [number, number];
}

const TAU = 2 * Math.PI;

export const PRESETS: Record<DarbouxId, DarbouxPreset> = {
  cubic12: {
    name: '⁦x³ − 12x⁩',
    formula: 'x³ − 12x',
    dFormula: '3x² − 12',
    f: (x) => x ** 3 - 12 * x,
    df: (x) => 3 * x * x - 12,
    x: [-4, 4],
    y: [-20, 20],
    dy: [-15, 38],
    ab: [0, 3],
    abText: ['0', '3'],
    zeros: [-2, 2],
    markers: [-3, 0.5],
  },
  cube: {
    name: '⁦x³⁩',
    formula: 'x³',
    dFormula: '3x²',
    f: (x) => x ** 3,
    df: (x) => 3 * x * x,
    x: [-2, 2],
    y: [-8.5, 8.5],
    dy: [-1.5, 12.5],
    ab: [0, 2],
    abText: ['0', '2'],
    zeros: [0],
    markers: [-1, 1],
  },
  x2sin: {
    name: '⁦x² sin(1/x)⁩',
    formula: 'x² sin(1/x), ועם הערך 0 ב-0',
    dFormula: '2x sin(1/x) − cos(1/x), ו-0 ב-0',
    f: (x) => (x === 0 ? 0 : x * x * Math.sin(1 / x)),
    df: (x) => (x === 0 ? 0 : 2 * x * Math.sin(1 / x) - Math.cos(1 / x)),
    x: [-0.2, 0.2],
    y: [-0.045, 0.045],
    dy: [-1.5, 1.5],
    ab: [-1 / TAU, 1 / (1.5 * TAU)],
    abText: ['−1/(2π)', '1/(3π)'],
    zeros: null,
    markers: [-0.1, 0.1],
  },
  ineq: {
    name: '⁦ln(1 + x) − x + x²/2⁩',
    formula: 'ln(1 + x) − x + x²/2',
    dFormula: 'x²/(1 + x)',
    f: (x) => Math.log1p(x) - x + (x * x) / 2,
    df: (x) => (x * x) / (1 + x),
    x: [0, 3],
    y: [-0.3, 3.1],
    dy: [-0.3, 2.5],
    ab: [0, 3],
    abText: ['0', '3'],
    zeros: [0],
    markers: [0.5, 2],
  },
};

export const IDS = Object.keys(PRESETS) as DarbouxId[];
export const isId = (v: unknown): v is DarbouxId => typeof v === 'string' && v in PRESETS;

/* ------------------------------------------------------------------ monotone mode */

/**
 * The sign of f′ on the open interval (lo, hi):
 *   'pos' / 'neg'                f′ > 0 (< 0) at every point (טענה 5.7.2 (א): f strictly monotone on [lo, hi]);
 *   'pos-isolated' / 'neg-isolated'  f′ ≥ 0 (≤ 0) and it vanishes only at the listed zeros (טענה 5.7.2 (ב));
 *   'mixed'                      f′ takes both signs (then f is not monotone there, משפט 5.7.1 (א)).
 * For an exact preset the pieces between consecutive zeros keep one sign (f′ is continuous and has no zero inside
 * them, IVT), so one evaluation per piece decides it. For `x2sin` the verdict comes from a sample: `sampled` is true.
 */
export type Sign = 'pos' | 'neg' | 'pos-isolated' | 'neg-isolated' | 'mixed';
export interface SignVerdict {
  sign: Sign;
  sampled: boolean;
  /** the zeros of f′ inside (lo, hi) (exact presets only) */
  zeros: number[];
}

export function signBetween(id: DarbouxId, lo: number, hi: number): SignVerdict {
  const P = PRESETS[id];
  if (hi < lo) [lo, hi] = [hi, lo];
  if (P.zeros === null) {
    let pos = false;
    let neg = false;
    const n = 4001;
    for (let i = 1; i < n; i++) {
      const v = P.df(lo + ((hi - lo) * i) / n);
      if (v > 0) pos = true;
      else if (v < 0) neg = true;
    }
    return { sign: pos && neg ? 'mixed' : neg ? 'neg' : 'pos', sampled: true, zeros: [] };
  }
  const inner = P.zeros.filter((z) => z > lo && z < hi);
  const cuts = [lo, ...inner, hi];
  const signs = cuts.slice(1).map((r, i) => Math.sign(P.df((cuts[i] + r) / 2)));
  const allPos = signs.every((s) => s > 0);
  const allNeg = signs.every((s) => s < 0);
  const sign: Sign = allPos ? (inner.length ? 'pos-isolated' : 'pos') : allNeg ? (inner.length ? 'neg-isolated' : 'neg') : 'mixed';
  return { sign, sampled: false, zeros: inner };
}

/* ------------------------------------------------------------------ Darboux mode */

/** f′(a) and f′(b) on the preset's interval. */
export function endSlopes(id: DarbouxId): [number, number] {
  const P = PRESETS[id];
  return [P.df(P.ab[0]), P.df(P.ab[1])];
}

/** The open interval of admissible targets y: strictly between f′(a) and f′(b). */
export function yRange(id: DarbouxId): [number, number] {
  const [da, db] = endSlopes(id);
  return [Math.min(da, db), Math.max(da, db)];
}

/** The auxiliary function of the proof: g(x) = f(x) − yx, and its derivative f′(x) − y. */
export const aux = (id: DarbouxId, y: number): { g: Fn; dg: Fn } => ({
  g: (x) => PRESETS[id].f(x) - y * x,
  dg: (x) => PRESETS[id].df(x) - y,
});

export interface DarbouxPoint {
  c: number;
  /** min when f′(a) < y < f′(b) (the case of the proof), max in the other case */
  kind: 'min' | 'max';
  /** g(c) */
  gc: number;
  /** f′(c) */
  dfc: number;
}

/**
 * The extreme point c of g = f − yx on [a, b] that the proof of משפט 5.7.4 uses: a grid search, then a refinement
 * inside the grid bracket around it (bisection on ±g′ when it changes sign there, else golden section on ±g).
 */
export function darbouxPoint(id: DarbouxId, y: number, samples = 20_001): DarbouxPoint {
  const P = PRESETS[id];
  const [a, b] = P.ab;
  const [da, db] = endSlopes(id);
  const kind: 'min' | 'max' = da < db ? 'min' : 'max';
  const s = kind === 'min' ? 1 : -1;
  const { g, dg } = aux(id, y);
  const h = (x: number) => s * g(x);
  const dh = (x: number) => s * dg(x);
  const { xMin } = gridExtrema(h, a, b, samples);
  const step = (b - a) / (samples - 1);
  let lo = Math.max(a, xMin - step);
  let hi = Math.min(b, xMin + step);
  let c: number;
  if (dh(lo) < 0 && dh(hi) > 0) {
    for (let i = 0; i < 200 && hi - lo > 1e-15 * Math.max(1, Math.abs(lo)); i++) {
      const m = (lo + hi) / 2;
      if (dh(m) < 0) lo = m;
      else hi = m;
    }
    c = (lo + hi) / 2;
  } else {
    const r = (Math.sqrt(5) - 1) / 2;
    let x1 = hi - r * (hi - lo);
    let x2 = lo + r * (hi - lo);
    for (let i = 0; i < 120; i++) {
      if (h(x1) < h(x2)) {
        hi = x2;
        x2 = x1;
        x1 = hi - r * (hi - lo);
      } else {
        lo = x1;
        x1 = x2;
        x2 = lo + r * (hi - lo);
      }
    }
    c = (lo + hi) / 2;
  }
  return { c, kind, gc: g(c), dfc: P.df(c) };
}

/** The closed form of c where the presets have one (the tests compare it with darbouxPoint); null for x2sin. */
export function exactC(id: DarbouxId, y: number): number | null {
  switch (id) {
    case 'cubic12':
      return Math.sqrt((12 + y) / 3); // 3c² − 12 = y, c ∈ (0, 3)
    case 'cube':
      return Math.sqrt(y / 3); // 3c² = y, c ∈ (0, 2)
    case 'ineq':
      return (y + Math.sqrt(y * y + 4 * y)) / 2; // c²/(1 + c) = y, c ∈ (0, 3)
    default:
      return null;
  }
}

/** Snap a value to the grid of `steps` equal steps of [lo, hi] (sliders and the pointer use it). */
export function snap(v: number, lo: number, hi: number, steps = 1000): number {
  const h = (hi - lo) / steps;
  const k = Math.round((Math.min(Math.max(v, lo), hi) - lo) / h);
  return Number((lo + k * h).toFixed(10));
}

/** A target y inside the open range, snapped; a value at or beyond an end is moved one step inside. */
export function snapY(id: DarbouxId, y: number): number {
  const [lo, hi] = yRange(id);
  const h = (hi - lo) / 1000;
  return snap(Math.min(Math.max(y, lo + h), hi - h), lo, hi);
}
