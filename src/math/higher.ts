/**
 * MODEL SPECIFICATION
 *
 * System:        lesson 5.4's figure (DerivativeLadder) and the numbers of lesson 5.4: higher derivatives (הגדרה
 *                5.4.1), the n-th derivative formulas of טענה 5.4.3, the family x^k sin(1/x) of משפט 5.4.4, x|x| of
 *                טענה 5.4.5 and Leibniz's formula (משפט 5.4.6). Each preset carries **exact formulas** for f, f′, f″
 *                (zoom presets) or for every f⁽ⁿ⁾ (order presets): the figure never differentiates numerically.
 * Dynamics:      none. The figure's zoom Z shrinks the x-window around 0 to [−w/Z, w/Z] and each panel's y-window by
 *                Z^p, where p is the power with which that panel's function vanishes at 0 (x² sin(1/x): p = 2 for f,
 *                0 for f′, which does not vanish).
 * Boundary:      the value at 0 of x^k sin(1/x) is 0 by definition; f′(0) and f″(0) are the values the lesson proves
 *                (or `null` where the lesson proves they do not exist). sin⁽ⁿ⁾ is evaluated by the cycle of four
 *                (sin, cos, −sin, −cos), never as sin(x + nπ/2) in floating point, so sin⁽ⁿ⁾(0) is exactly 0 or ±1.
 *                Leibniz's sum uses `binomial` and is exact in integers for the sizes the lesson uses (n ≤ 30).
 * Ignored:       exact arithmetic beyond doubles for the drawn curves; the drawn graph is sampled.
 * Valid when:    zoom presets on the window [−w, w] they declare, at every zoom in ZOOMS; `geom` on x < 1; the order
 *                presets for 0 ≤ n ≤ MAX_ORDER.
 * Failure modes: near 0 the graphs of x^k sin(1/x) and their derivatives oscillate infinitely often, so a drawn curve
 *                there is a sketch; the range of f′ on a window (`span`) is taken over a finite sample, so it is
 *                evidence of the oscillation, never a proof. The figure's caption says so; the proofs are in the
 *                lesson (משפט 5.4.4).
 */

import { binomial, factorial } from './analysis';

export type LadderId = 'x2sin' | 'x3sin' | 'xabs' | 'sin' | 'geom' | 'xex';
export const LADDER_IDS: readonly LadderId[] = ['x2sin', 'x3sin', 'xabs', 'sin', 'geom', 'xex'];
export const isLadderId = (v: unknown): v is LadderId => typeof v === 'string' && (LADDER_IDS as readonly string[]).includes(v);

/** the zoom ladder of the figure: ×1 … ×1000 */
export const ZOOMS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000] as const;
/** the largest order the order stepper reaches */
export const MAX_ORDER = 6;

/* ------------------------------------------------------------------ exact formulas */

/** sin⁽ⁿ⁾(x) = sin(x + nπ/2) (טענה 5.4.3 (ב)), by the cycle sin, cos, −sin, −cos. */
export function sinNth(n: number, x: number): number {
  switch (((n % 4) + 4) % 4) {
    case 0:
      return Math.sin(x);
    case 1:
      return Math.cos(x);
    case 2:
      return -Math.sin(x);
    default:
      return -Math.cos(x);
  }
}

/** cos⁽ⁿ⁾(x) = cos(x + nπ/2), by the cycle cos, −sin, −cos, sin. */
export const cosNth = (n: number, x: number): number => sinNth(n + 1, x);

/** α(α − 1)…(α − n + 1), the empty product 1 when n = 0. */
export function falling(alpha: number, n: number): number {
  let p = 1;
  for (let j = 0; j < n; j++) p *= alpha - j;
  return p;
}

/** (x^α)⁽ⁿ⁾ = α(α − 1)…(α − n + 1)·x^(α − n), x > 0 (טענה 5.4.3 (ה)). */
export const powNth = (alpha: number, n: number, x: number): number => falling(alpha, n) * x ** (alpha - n);

/** (x^m)⁽ᵏ⁾ for m ∈ ℕ ∪ {0} and every real x: m!/(m − k)!·x^(m − k) for k ≤ m, and 0 for k > m (טענה 5.4.3 (א)). */
export const monomialNth = (m: number, k: number, x: number): number => (k > m ? 0 : (factorial(m) / factorial(m - k)) * x ** (m - k));

/** (1/(1 − x))⁽ⁿ⁾ = n!/(1 − x)ⁿ⁺¹, x ≠ 1 (טענה 5.4.3 (ד)). */
export const geomNth = (n: number, x: number): number => factorial(n) / (1 - x) ** (n + 1);

/** (ln x)⁽ⁿ⁾ = (−1)ⁿ⁻¹(n − 1)!/xⁿ, n ≥ 1, x > 0 (טענה 5.4.3 (ו)). */
export const lnNth = (n: number, x: number): number => ((n % 2 === 1 ? 1 : -1) * factorial(n - 1)) / x ** n;

/** (e^(ax))⁽ⁿ⁾ = aⁿe^(ax) (טענה 5.4.3 (ג)). */
export const expNth = (a: number, n: number, x: number): number => a ** n * Math.exp(a * x);

/** (x eˣ)⁽ⁿ⁾ = (x + n)eˣ: the lesson's worked example 2, by induction and by Leibniz. */
export const xexNth = (n: number, x: number): number => (x + n) * Math.exp(x);

/**
 * Leibniz's formula (משפט 5.4.6): Σₖ C(n, k)·f⁽ᵏ⁾·g⁽ⁿ⁻ᵏ⁾, from the two lists of derivatives at one point.
 * `fd(k)` and `gd(k)` return f⁽ᵏ⁾(x₀) and g⁽ᵏ⁾(x₀).
 */
export function leibniz(fd: (k: number) => number, gd: (k: number) => number, n: number): number {
  let s = 0;
  for (let k = 0; k <= n; k++) s += binomial(n, k) * fd(k) * gd(n - k);
  return s;
}

/** (1/(x² − 1))⁽ⁿ⁾ by partial fractions: (−1)ⁿn!/2·[(x − 1)⁻⁽ⁿ⁺¹⁾ − (x + 1)⁻⁽ⁿ⁺¹⁾], x ≠ ±1 (worked example 3). */
export const partialNth = (n: number, x: number): number =>
  (((n % 2 === 0 ? 1 : -1) * factorial(n)) / 2) * (1 / (x - 1) ** (n + 1) - 1 / (x + 1) ** (n + 1));

/** (sin² x)⁽ⁿ⁾ = −2ⁿ⁻¹cos(2x + nπ/2) for n ≥ 1, from sin² x = (1 − cos 2x)/2 (workbook). */
export const sinSqNth = (n: number, x: number): number => (n === 0 ? Math.sin(x) ** 2 : -(2 ** (n - 1)) * cosNth(n, 2 * x));

/** (eˣ sin x)⁽ⁿ⁾ = 2^(n/2)·eˣ·sin(x + nπ/4) (workbook). */
export const expSinNth = (n: number, x: number): number => 2 ** (n / 2) * Math.exp(x) * Math.sin(x + (n * Math.PI) / 4);

/**
 * The derivative of f_k(x) = x^k sin(1/x), f_k(0) = 0 (משפט 5.4.4): k x^(k−1) sin(1/x) − x^(k−2) cos(1/x) for x ≠ 0,
 * and f_k′(0) = 0 for k ≥ 2 (|f_k(h)/h| ≤ |h|^(k−1)); NaN for k = 1 at 0 (f_1 is not differentiable there).
 */
export function familyDeriv(k: number, x: number): number {
  if (x === 0) return k >= 2 ? 0 : NaN;
  return k * x ** (k - 1) * Math.sin(1 / x) - x ** (k - 2) * Math.cos(1 / x);
}

/** f_k itself: x^k sin(1/x), 0 at 0. */
export const family = (k: number, x: number): number => (x === 0 ? 0 : x ** k * Math.sin(1 / x));

/* ------------------------------------------------------------------ presets */

interface Base {
  id: LadderId;
  /** chip label: the formula wrapped in LRI … PDI */
  name: string;
  /** plain formula for the aria label and the readout */
  formula: string;
}

/** f, f′, f″ in three panels around 0, with a zoom. */
export interface ZoomPreset extends Base {
  kind: 'zoom';
  /** [f, f′, f″]; NaN where the derivative does not exist */
  d: readonly [(x: number) => number, (x: number) => number, (x: number) => number];
  /** the formulas of the three panels, plain text */
  texts: readonly [string, string, string];
  /** half-width of the x-window at zoom ×1 */
  half: number;
  /** half-height of each panel's y-window at zoom ×1 */
  yHalf: readonly [number, number, number];
  /** each panel's y-window shrinks by zoom^power */
  power: readonly [number, number, number];
  /** the value at 0 of f, f′, f″ the lesson proves; null where the lesson proves it does not exist */
  at0: readonly [number | null, number | null, number | null];
  /** the graph near 0 oscillates infinitely often: drawn with many samples and called a sketch */
  oscillates: boolean;
}

/** f and f⁽ⁿ⁾ in two panels, with an order stepper 0 … MAX_ORDER. */
export interface OrderPreset extends Base {
  kind: 'order';
  nth: (n: number, x: number) => number;
  /** the formula of f⁽ⁿ⁾, plain text */
  nthText: (n: number) => string;
  x: readonly [number, number];
  /** the y-window of the panel that shows f⁽ⁿ⁾ */
  y: (n: number) => readonly [number, number];
  /** the period of the sequence of derivatives (sin: 4), if any */
  cycle?: number;
}

export type LadderPreset = ZoomPreset | OrderPreset;

const LRI = '⁦';
const PDI = '⁩';
const chip = (s: string) => `${LRI}${s}${PDI}`;

const s1 = (x: number) => Math.sin(1 / x);
const c1 = (x: number) => Math.cos(1 / x);

/** sup-script digits for the readout, e.g. f⁽⁴⁾ */
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
export const supN = (n: number) =>
  String(n)
    .split('')
    .map((c) => SUP[Number(c)])
    .join('');
const SIN_TEXT = ['sin x', 'cos x', '−sin x', '−cos x'];

export const PRESETS: Record<LadderId, LadderPreset> = {
  x2sin: {
    id: 'x2sin',
    kind: 'zoom',
    name: chip('x² sin(1/x)'),
    formula: 'x² sin(1/x), f(0) = 0',
    d: [
      (x) => family(2, x),
      (x) => familyDeriv(2, x),
      (x) => (x === 0 ? NaN : 2 * s1(x) - (2 / x) * c1(x) - s1(x) / (x * x)),
    ],
    texts: ['x² sin(1/x)', '2x sin(1/x) − cos(1/x)', '2 sin(1/x) − (2/x) cos(1/x) − sin(1/x)/x²'],
    half: 0.4,
    yHalf: [0.2, 1.3, 40],
    power: [2, 0, 0],
    at0: [0, 0, null],
    oscillates: true,
  },
  x3sin: {
    id: 'x3sin',
    kind: 'zoom',
    name: chip('x³ sin(1/x)'),
    formula: 'x³ sin(1/x), f(0) = 0',
    d: [
      (x) => family(3, x),
      (x) => familyDeriv(3, x),
      (x) => (x === 0 ? NaN : 6 * x * s1(x) - 4 * c1(x) - s1(x) / x),
    ],
    texts: ['x³ sin(1/x)', '3x² sin(1/x) − x cos(1/x)', '6x sin(1/x) − 4 cos(1/x) − sin(1/x)/x'],
    half: 0.4,
    yHalf: [0.08, 0.65, 9],
    power: [3, 1, 0],
    at0: [0, 0, null],
    oscillates: true,
  },
  xabs: {
    id: 'xabs',
    kind: 'zoom',
    name: chip('x|x|'),
    formula: 'x|x|',
    d: [(x) => x * Math.abs(x), (x) => 2 * Math.abs(x), (x) => (x === 0 ? NaN : x > 0 ? 2 : -2)],
    texts: ['x|x|', '2|x|', '2 sgn x'],
    half: 1,
    yHalf: [1.2, 2.4, 3],
    power: [2, 1, 0],
    at0: [0, 0, null],
    oscillates: false,
  },
  sin: {
    id: 'sin',
    kind: 'order',
    name: chip('sin x'),
    formula: 'sin x',
    nth: sinNth,
    nthText: (n) => `sin(x + ${n}π/2) = ${SIN_TEXT[n % 4]}`,
    x: [-2 * Math.PI, 2 * Math.PI],
    y: () => [-1.4, 1.4],
    cycle: 4,
  },
  geom: {
    id: 'geom',
    kind: 'order',
    name: chip('1/(1 − x)'),
    formula: '1/(1 − x), −1 < x < 1',
    nth: geomNth,
    nthText: (n) => (n === 0 ? '1/(1 − x)' : `${factorial(n)}/(1 − x)${supN(n + 1)}`),
    x: [-1, 0.75],
    // up to 1.1·f⁽ⁿ⁾(1/2) = 1.1·n!·2ⁿ⁺¹; the graph leaves the window on the right, where it grows without bound
    y: (n) => [0, 1.1 * factorial(n) * 2 ** (n + 1)],
  },
  xex: {
    id: 'xex',
    kind: 'order',
    name: chip('x eˣ'),
    formula: 'x eˣ',
    nth: xexNth,
    nthText: (n) => (n === 0 ? 'x eˣ' : `(x + ${n}) eˣ`),
    x: [-8, 1],
    y: (n) => [-1.5, Math.max(3, 1.1 * (1 + n) * Math.E)],
  },
};

/* ------------------------------------------------------------------ the figure's windows and evidence */

/** the zoom presets' windows at zoom Z: x ∈ [−w/Z, w/Z], panel i's y ∈ [−h_i/Z^p_i, h_i/Z^p_i] */
export function zoomWindow(p: ZoomPreset, zoom: number): { x: [number, number]; y: [number, number][] } {
  const w = p.half / zoom;
  return {
    x: [-w, w],
    y: p.yHalf.map((h, i) => {
      const v = h / zoom ** p.power[i];
      return [-v, v] as [number, number];
    }),
  };
}

/**
 * The smallest and largest value of g over `samples` + 1 equally spaced points of [a, b], skipping x = 0 and
 * non-finite values. Evidence of a range, never its proof.
 */
export function span(g: (x: number) => number, a: number, b: number, samples = 4000): { min: number; max: number } {
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i <= samples; i++) {
    const x = a + ((b - a) * i) / samples;
    if (x === 0) continue;
    const y = g(x);
    if (!Number.isFinite(y)) continue;
    if (y < min) min = y;
    if (y > max) max = y;
  }
  return { min, max };
}

/** the range of f′ on the window of zoom Z (the figure's readout and the `zoom-oscillate` / `c1-family` tasks) */
export function derivSpan(p: ZoomPreset, zoom: number): { min: number; max: number } {
  const [a, b] = zoomWindow(p, zoom).x;
  return span(p.d[1], a, b);
}

/** zoom-oscillate: on x² sin(1/x), at zoom ≥ ×100, f′ still takes values near −1 and near 1 on the window */
export const oscillatesAtZoom = (p: ZoomPreset, zoom: number): boolean => {
  const r = derivSpan(p, zoom);
  return r.min <= -0.9 && r.max >= 0.9;
};

/** c1-family: on x³ sin(1/x), at zoom ≥ ×100, |f′| on the window is small (below 0.01) */
export const smallAtZoom = (p: ZoomPreset, zoom: number): boolean => {
  const r = derivSpan(p, zoom);
  return Math.max(Math.abs(r.min), Math.abs(r.max)) < 0.01;
};
