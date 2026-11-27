/**
 * MODEL SPECIFICATION
 *
 * System:        the functions the figure `EpsDeltaBox` shows (lessons 3.3, 3.5, 3.6), each with the point a (a real
 *                number, or ±∞), the limit the lesson claims for it (a number, ±∞, or none) and, where it exists in
 *                closed form, the largest δ (or smallest K) the definition allows. The bookkeeping of the
 *                definitions it draws:
 *                - limit (3.3.2):        0 < |x − a| < δ ⇒ |f(x) − L| < ε;
 *                - one-sided (3.6.1):    a < x < a + δ (right) or a − δ < x < a (left) ⇒ |f(x) − L| < ε;
 *                - at ±∞ (3.6.4):        x > K (at ∞) or x < K (at −∞) ⇒ |f(x) − L| < ε;
 *                - infinite (3.6.7):     0 < |x − a| < δ (or one side, or x > K) ⇒ f(x) > M (→ ∞) or f(x) < M (→ −∞);
 *                - squeeze (3.5.5):      the same δ-check for the lower, middle and upper function of a triple.
 * Dynamics:      none.
 * Boundary:      every check runs on a **finite sample** of the set the definition quantifies over: the open strip
 *                (a − δ, a) ∪ (a, a + δ), or one side of it, sampled uniformly (400 points a side), clustered
 *                geometrically at both ends (a ± δ·10⁻ʲ and a ± δ(1 − 10⁻ʲ), j = 1..9), plus each preset's
 *                **critical points** inside it (jumps of ⌊x⌋, the peaks of x sin(1/x), the zeros of x sin x) with
 *                neighbours at a relative 10⁻⁹ on both sides; a ray x > K is sampled from K out to
 *                `rayReach(K)` = max(10⁴, 100|K|), geometrically from K plus uniformly near K, plus critical points.
 *                So `deltaFails`, `largestDelta`, `smallestK` … are **evidence on a sample**: a δ that "fits" fits
 *                at every sampled point, and the largest fitting δ is found by bisection over δ against that
 *                sampled check. Neither is a proof that δ fits; the lesson's proof is (and the caption says so).
 * Ignored:       exact arithmetic. The definition's inequalities are strict, so a value on the edge counts as
 *                failing: `inBand` asks |y − L| < ε(1 − 10⁻¹²), `beyondLevel` asks y > M + 10⁻¹²|M| (resp. <).
 *                (x² − 4)/(x − 2) is evaluated as x + 2 off x = 2, and √(x² + x) + x for x ≤ −1 as
 *                x/(√(x² + x) − x): the same numbers without the cancellation that would put rounding noise of
 *                order 10⁻⁶ next to the point. A value that is NaN (x outside the domain) fails every check.
 * Valid when:    f is defined on the sampled set except at a, and between two sampled points f does nothing the
 *                critical points do not list (true for every preset: each is monotone between its listed points,
 *                or oscillates only at the listed peaks).
 * Failure modes: a violation narrower than the sample spacing and not listed as critical is missed; bisection
 *                assumes "δ fits" is monotone in δ (3.3.3), which holds for the definition but only roughly for a
 *                sample of an oscillating function (x sin(1/x)); a ray is checked only up to its reach, so a
 *                function that leaves the band later looks as if it had a limit.
 */

import type { Fn } from './analysis';

export type { Fn };
export type Side = 'left' | 'right' | 'both';
export type EdMode = 'limit' | 'squeeze' | 'one-sided' | 'at-infinity' | 'infinite';
export const ED_MODES: EdMode[] = ['limit', 'squeeze', 'one-sided', 'at-infinity', 'infinite'];

// ---------------------------------------------------------------------------------------------------------------
// the strict inequalities

/** |y − L| < ε, with a value on the edge (up to rounding) counted outside; NaN is outside. */
export const inBand = (y: number, L: number, eps: number): boolean => Math.abs(y - L) < eps * (1 - 1e-12);

/** y > M (dir = +1) or y < M (dir = −1), a value equal to M (up to rounding) not beyond it; NaN is not beyond. */
export const beyondLevel = (y: number, M: number, dir: 1 | -1): boolean => {
  const tol = 1e-12 * Math.max(1, Math.abs(M));
  return dir > 0 ? y > M + tol : y < M - tol;
};

// ---------------------------------------------------------------------------------------------------------------
// samples

/** critical points of a preset inside the open interval (lo, hi) */
export type Critical = (lo: number, hi: number) => number[];

const UNIFORM = 400;
const ENDS = 9;

/**
 * Sample points of the open interval (lo, hi): uniform, clustered at both ends, and each critical point inside
 * with neighbours at a relative 10⁻⁹. Never lo or hi themselves (the interval is open).
 */
export function openSample(lo: number, hi: number, crit?: Critical, n = UNIFORM): number[] {
  const w = hi - lo;
  if (!(w > 0)) return [];
  const xs: number[] = [];
  for (let k = 1; k < n; k++) xs.push(lo + (w * k) / n);
  for (let j = 1; j <= ENDS; j++) {
    xs.push(lo + w * 10 ** -j, hi - w * 10 ** -j);
  }
  if (crit) {
    for (const c of crit(lo, hi)) {
      const eta = 1e-9 * Math.max(1, Math.abs(c));
      for (const x of [c - eta, c, c + eta]) if (x > lo && x < hi) xs.push(x);
    }
  }
  return xs.filter((x) => x > lo && x < hi);
}

/** the sampled punctured strip around a: (a − δ, a) ∪ (a, a + δ), or one side of it */
export function stripSample(a: number, delta: number, side: Side, crit?: Critical): number[] {
  const out: number[] = [];
  if (side !== 'right') out.push(...openSample(a - delta, a, crit));
  if (side !== 'left') out.push(...openSample(a, a + delta, crit));
  return out;
}

/** how far out a ray from K is checked */
export const rayReach = (K: number): number => Math.max(1e4, 100 * Math.abs(K));

/** the sampled ray x > K (toward = +1) or x < K (toward = −1), up to rayReach(K) from K */
export function raySample(K: number, toward: 1 | -1, crit?: Critical, near = 100): number[] {
  const R = rayReach(K);
  const s0 = 1e-9 * Math.max(1, Math.abs(K));
  const offs: number[] = [];
  const G = 600;
  for (let k = 0; k <= G; k++) offs.push(s0 * (R / s0) ** (k / G));
  for (let k = 1; k <= UNIFORM; k++) offs.push((near * k) / UNIFORM);
  const xs = offs.map((s) => K + toward * s);
  if (crit) {
    const [lo, hi] = toward > 0 ? [K, K + R] : [K - R, K];
    for (const c of crit(lo, hi)) {
      const eta = 1e-9 * Math.max(1, Math.abs(c));
      xs.push(c - eta, c, c + eta);
    }
  }
  return xs.filter((x) => (toward > 0 ? x > K : x < K));
}

/**
 * A sample point where `ok` fails, for a readout's "for example x = …": the one nearest to `from` (a, or K) at a
 * distance ≥ minDist (so not 10⁻⁹ from a), else the farthest; null when every sampled point passes.
 */
function failureOf(xs: number[], f: Fn, ok: (y: number) => boolean, from: number, minDist: number): number | null {
  let near: number | null = null;
  let far: number | null = null;
  for (const x of xs) {
    if (ok(f(x))) continue;
    const d = Math.abs(x - from);
    if (far === null || d > Math.abs(far - from)) far = x;
    if (d >= minDist && (near === null || d < Math.abs(near - from))) near = x;
  }
  return near ?? far;
}

/** the readout's failing x on a strip keeps 1% of δ away from a; on a ray, 1 away from K */
const STRIP_GAP = 0.01;
const RAY_GAP = 1;

// ---------------------------------------------------------------------------------------------------------------
// the checks: a failing x, or null when every sampled point passes

/** limit / one-sided limit: a sampled x in the strip with |f(x) − L| ≥ ε, or null (δ fits on the sample) */
export function deltaFails(f: Fn, a: number, L: number, eps: number, delta: number, side: Side = 'both', crit?: Critical): number | null {
  return failureOf(stripSample(a, delta, side, crit), f, (y) => inBand(y, L, eps), a, STRIP_GAP * delta);
}
export const deltaFits = (f: Fn, a: number, L: number, eps: number, delta: number, side: Side = 'both', crit?: Critical): boolean =>
  deltaFails(f, a, L, eps, delta, side, crit) === null;

/** limit at ±∞: a sampled x beyond K with |f(x) − L| ≥ ε, or null (K fits on the sample) */
export function kFails(f: Fn, L: number, eps: number, K: number, toward: 1 | -1, crit?: Critical): number | null {
  return failureOf(raySample(K, toward, crit), f, (y) => inBand(y, L, eps), K, RAY_GAP);
}
export const kFits = (f: Fn, L: number, eps: number, K: number, toward: 1 | -1, crit?: Critical): boolean =>
  kFails(f, L, eps, K, toward, crit) === null;

/** infinite limit at a: a sampled x in the strip with f(x) not beyond the level M, or null */
export function deltaFailsM(f: Fn, a: number, M: number, dir: 1 | -1, delta: number, side: Side = 'both', crit?: Critical): number | null {
  return failureOf(stripSample(a, delta, side, crit), f, (y) => beyondLevel(y, M, dir), a, STRIP_GAP * delta);
}
export const deltaFitsM = (f: Fn, a: number, M: number, dir: 1 | -1, delta: number, side: Side = 'both', crit?: Critical): boolean =>
  deltaFailsM(f, a, M, dir, delta, side, crit) === null;

/** infinite limit at ±∞: a sampled x beyond K with f(x) not beyond the level M, or null */
export function kFailsM(f: Fn, M: number, dir: 1 | -1, K: number, toward: 1 | -1, crit?: Critical): number | null {
  return failureOf(raySample(K, toward, crit), f, (y) => beyondLevel(y, M, dir), K, RAY_GAP);
}
export const kFitsM = (f: Fn, M: number, dir: 1 | -1, K: number, toward: 1 | -1, crit?: Critical): boolean =>
  kFailsM(f, M, dir, K, toward, crit) === null;

// ---------------------------------------------------------------------------------------------------------------
// the extreme fitting δ or K, by bisection against a sampled check

export interface Extreme {
  /** the largest fitting δ (or the extreme fitting K) on the sample, or null when not even the easiest end fits */
  value: number | null;
  /** the hard end of the search range fits too: every value in the range fits, and the true extreme lies beyond */
  capped: boolean;
}

const ITER = 64;

/**
 * The fitting value nearest the hard end of [lo, hi], where `fits` holds at the easy end and, by 3.3.3, on a
 * whole interval from it. easy = 'lo' for δ (a smaller δ fits whenever a larger one does) and for K at −∞;
 * easy = 'hi' for K at +∞.
 */
export function extremeFit(fits: (v: number) => boolean, lo: number, hi: number, easy: 'lo' | 'hi'): Extreme {
  const [good0, bad0] = easy === 'lo' ? [lo, hi] : [hi, lo];
  if (!fits(good0)) return { value: null, capped: false };
  if (fits(bad0)) return { value: bad0, capped: true };
  let good = good0;
  let bad = bad0;
  for (let i = 0; i < ITER && Math.abs(bad - good) > 1e-15 * Math.max(1, Math.abs(good)); i++) {
    const mid = (good + bad) / 2;
    if (fits(mid)) good = mid;
    else bad = mid;
  }
  return { value: good, capped: false };
}

/** the smallest δ the searches start from: well below any δ the figure or a lesson uses */
export const DELTA_FLOOR = 1e-9;

/** the largest δ ≤ max that fits ε on the sample (limit, one-sided) */
export const largestDelta = (f: Fn, a: number, L: number, eps: number, max: number, side: Side = 'both', crit?: Critical): Extreme =>
  extremeFit((d) => deltaFits(f, a, L, eps, d, side, crit), DELTA_FLOOR, max, 'lo');

/** the largest δ ≤ max that fits the level M on the sample (infinite limits at a) */
export const largestDeltaM = (f: Fn, a: number, M: number, dir: 1 | -1, max: number, side: Side = 'both', crit?: Critical): Extreme =>
  extremeFit((d) => deltaFitsM(f, a, M, dir, d, side, crit), DELTA_FLOOR, max, 'lo');

/** the smallest K in [lo, hi] (at +∞), or the largest (at −∞), that fits ε on the sample */
export const extremeK = (f: Fn, L: number, eps: number, toward: 1 | -1, [lo, hi]: [number, number], crit?: Critical): Extreme =>
  extremeFit((K) => kFits(f, L, eps, K, toward, crit), lo, hi, toward > 0 ? 'hi' : 'lo');

/** the smallest K in [lo, hi] (at +∞), or the largest (at −∞), that fits the level M on the sample */
export const extremeKM = (f: Fn, M: number, dir: 1 | -1, toward: 1 | -1, [lo, hi]: [number, number], crit?: Critical): Extreme =>
  extremeFit((K) => kFitsM(f, M, dir, K, toward, crit), lo, hi, toward > 0 ? 'hi' : 'lo');

// ---------------------------------------------------------------------------------------------------------------
// critical points

/** the integers in (lo, hi): the jumps of ⌊x⌋ */
export const integersIn: Critical = (lo, hi) => {
  const out: number[] = [];
  for (let k = Math.floor(lo) + 1; k < hi && out.length < 100_000; k++) out.push(k);
  return out;
};

/** the multiples of π/2 in (lo, hi): the zeros (kπ) and the peaks' neighbourhood of x sin x */
export const halfPiMultiples: Critical = (lo, hi) => {
  const out: number[] = [];
  const h = Math.PI / 2;
  for (let k = Math.floor(lo / h) + 1; k * h < hi && out.length < 100_000; k++) out.push(k * h);
  return out;
};

/**
 * The points ±1/(π/2 + kπ) in (lo, hi), where |sin(1/x)| = 1 and x sin(1/x) = ±x: the extremes of x sin(1/x) up to
 * O(x²). The 1000 farthest from 0 on each side, down to |x| ≈ 3·10⁻⁴ (closer in, |x sin(1/x)| ≤ |x| is far below any
 * ε the figure uses, 0.01 and up).
 */
export const xsinPeaks: Critical = (lo, hi) => {
  const out: number[] = [];
  for (const sgn of [1, -1]) {
    for (let k = 0; k < 1000; k++) {
      const x = sgn / (Math.PI / 2 + k * Math.PI);
      if (x > lo && x < hi) out.push(x);
    }
  }
  return out;
};

// ---------------------------------------------------------------------------------------------------------------
// presets

export type PresetId =
  // lesson 3.3
  | 'lin'
  | 'sq3'
  | 'hole'
  | 'removable'
  | 'recip2'
  | 'step'
  // lesson 3.5
  | 'sinc'
  | 'sin3x'
  // lesson 3.6
  | 'floor2'
  | 'sqrt0'
  | 'mono-jump'
  | 'ratinf'
  | 'sqrtinf'
  | 'xsinx'
  | 'invsq'
  | 'recip0';

export type TripleId = 'sinc-squeeze' | 'xsin-squeeze';

/** a jump of the graph at x: the one-sided limits there and the value (null: undefined at x) */
export interface Jump {
  x: number;
  left: number;
  right: number;
  value: number | null;
}

export interface FnPreset {
  id: PresetId;
  /** chip label: a formula is wrapped in LRI … PDI so the RTL control panel does not reverse it */
  name: string;
  /** the formula in TeX (KaTeX strict; no Hebrew) */
  tex: string;
  /** the formula as TeX-free text for the aria label */
  text: string;
  /** NaN where f is undefined */
  f: Fn;
  /** the point: a real number, or ±Infinity for limits at ±∞ */
  a: number;
  /** the two-sided (or at-±∞) limit the lesson claims: a number, ±Infinity, or null (none) */
  limit: number | null;
  /** the one-sided limits at a, where the lesson uses them (±Infinity allowed; null: none / side not defined) */
  left?: number | null;
  right?: number | null;
  /** the sides on which f is defined near a (default both) */
  sides?: ('left' | 'right')[];
  /** the candidate L a figure starts from when there is no claimed limit, and the L slider [min, max, step] */
  candidate?: number;
  lRange?: [number, number, number];
  /** the figure's modes this preset fits */
  modes: EdMode[];
  /** the drawn window */
  x: [number, number];
  y: [number, number];
  /** where the drawn curve is cut: jumps, poles, and the point a when f is undefined there or has a value off the curve */
  breaks?: number[];
  jumps?: Jump[];
  critical?: Critical;
  /** closed-form largest δ for ε, two-sided, at the claimed limit */
  deltaStar?: (eps: number) => number;
  /** closed-form largest δ for ε on one side, at that side's limit */
  deltaStarSide?: { left?: (eps: number) => number; right?: (eps: number) => number };
  /** closed-form smallest K (at ∞) or largest K (at −∞) for ε, at the claimed limit */
  kStar?: (eps: number) => number;
  /** closed-form largest δ for the level M (infinite limits), two-sided or on one side */
  deltaStarM?: { both?: (M: number) => number; left?: (M: number) => number; right?: (M: number) => number };
  /** the K slider [min, max, step] and its start; the M slider [min, max, step] and its start */
  kRange?: [number, number, number];
  k0?: number;
  mRange?: [number, number, number];
  m0?: number;
}

const floorPreset = (x: number) => Math.floor(x);

export const PRESETS: Record<PresetId, FnPreset> = {
  // |3x + 1 − 7| = 3|x − 2| < ε ⇔ |x − 2| < ε/3
  lin: {
    id: 'lin',
    name: '⁦3x + 1⁩',
    tex: 'f(x) = 3x + 1',
    text: 'f(x) = 3x + 1',
    f: (x) => 3 * x + 1,
    a: 2,
    limit: 7,
    modes: ['limit'],
    x: [1, 3],
    y: [3.5, 10.5],
    deltaStar: (e) => e / 3,
  },
  // x² < 9 + ε ⇔ x < √(9 + ε) on the right, x² > 9 − ε ⇔ x > √(9 − ε) on the left (x > 0)
  sq3: {
    id: 'sq3',
    name: '⁦x²⁩',
    tex: 'f(x) = x^2',
    text: 'f(x) = x²',
    f: (x) => x * x,
    a: 3,
    limit: 9,
    modes: ['limit'],
    x: [2, 4],
    y: [3, 17],
    deltaStar: (e) => Math.min(Math.sqrt(9 + e) - 3, 3 - Math.sqrt(9 - e)),
  },
  // x² off 3, and f(3) = 100: the value at a is not looked at, so δ* is that of sq3
  hole: {
    id: 'hole',
    name: '⁦x²⁩ עם ⁦f(3) = 100⁩',
    tex: 'f(x) = \\begin{cases} x^2 & x \\neq 3 \\\\ 100 & x = 3 \\end{cases}',
    text: 'f(x) = x² עבור x ≠ 3, ו-f(3) = 100',
    f: (x) => (x === 3 ? 100 : x * x),
    a: 3,
    limit: 9,
    modes: ['limit'],
    x: [2, 4],
    y: [3, 17],
    // cut at 3, or a sample landing on x = 3 draws a vertical spike up to f(3) = 100
    breaks: [3],
    deltaStar: (e) => Math.min(Math.sqrt(9 + e) - 3, 3 - Math.sqrt(9 - e)),
  },
  // (x² − 4)/(x − 2) = x + 2 for x ≠ 2, evaluated in the second form (no cancellation near 2); δ* = ε
  removable: {
    id: 'removable',
    name: '⁦(x² − 4)/(x − 2)⁩',
    tex: 'f(x) = \\dfrac{x^2 - 4}{x - 2}',
    text: 'f(x) = (x² − 4)/(x − 2)',
    f: (x) => (x === 2 ? NaN : x + 2),
    a: 2,
    limit: 4,
    modes: ['limit'],
    x: [1, 3],
    y: [2.5, 5.5],
    breaks: [2],
    deltaStar: (e) => e,
  },
  // 1/x − 1/2 < ε ⇔ x > 1/(1/2 + ε) (left), 1/2 − 1/x < ε ⇔ x < 1/(1/2 − ε) (right, ε < 1/2; every x > 2 for ε ≥ 1/2)
  recip2: {
    id: 'recip2',
    name: '⁦1/x⁩',
    tex: 'f(x) = \\dfrac{1}{x}',
    text: 'f(x) = 1/x',
    f: (x) => 1 / x,
    a: 2,
    limit: 0.5,
    modes: ['limit'],
    x: [0.5, 3.5],
    y: [0, 2.1],
    breaks: [0],
    deltaStar: (e) => Math.min(2 - 1 / (0.5 + e), e < 0.5 ? 1 / (0.5 - e) - 2 : Infinity),
  },
  // Heaviside: 1 for x > 0, 0 for x ≤ 0. No limit at 0: for any L, |1 − L| + |0 − L| ≥ 1, so no δ fits ε ≤ 1/2
  step: {
    id: 'step',
    name: 'הביסייד ⁦H(x)⁩',
    tex: 'H(x) = \\begin{cases} 1 & x > 0 \\\\ 0 & x \\le 0 \\end{cases}',
    text: 'H(x) = 1 עבור x > 0, ו-H(x) = 0 עבור x ≤ 0',
    f: (x) => (x > 0 ? 1 : 0),
    a: 0,
    limit: null,
    left: 0,
    right: 1,
    candidate: 0.5,
    lRange: [-0.5, 1.5, 0.05],
    modes: ['limit', 'one-sided'],
    x: [-1, 1],
    y: [-0.6, 1.6],
    breaks: [0],
    jumps: [{ x: 0, left: 0, right: 1, value: 0 }],
  },
  // sin x / x decreases from 1 on (0, π), and is even: the largest δ solves sin δ/δ = 1 − ε (no closed form)
  sinc: {
    id: 'sinc',
    name: '⁦sin x / x⁩',
    tex: 'f(x) = \\dfrac{\\sin x}{x}',
    text: 'f(x) = sin x / x',
    f: (x) => (x === 0 ? NaN : Math.sin(x) / x),
    a: 0,
    limit: 1,
    modes: ['limit'],
    x: [-3, 3],
    y: [-0.3, 1.25],
    breaks: [0],
  },
  // sin 3x / x decreases from 3 on (0, 1.49…) (first critical point: tan 3x = 3x), and is even
  sin3x: {
    id: 'sin3x',
    name: '⁦sin 3x / x⁩',
    tex: 'f(x) = \\dfrac{\\sin 3x}{x}',
    text: 'f(x) = sin 3x / x',
    f: (x) => (x === 0 ? NaN : Math.sin(3 * x) / x),
    a: 0,
    limit: 3,
    modes: ['limit'],
    x: [-1.2, 1.2],
    y: [-0.6, 3.4],
    breaks: [0],
  },
  // ⌊x⌋ at 2: 1 on (1, 2), 2 on (2, 3), so on either side δ* = 1 for every ε ≤ 1
  floor2: {
    id: 'floor2',
    name: '⁦⌊x⌋⁩',
    tex: 'f(x) = \\lfloor x \\rfloor',
    text: 'f(x) = ⌊x⌋',
    f: floorPreset,
    a: 2,
    limit: null,
    left: 1,
    right: 2,
    candidate: 1.5,
    lRange: [0, 3.5, 0.05],
    modes: ['one-sided', 'limit'],
    x: [0, 4],
    y: [-0.5, 4.5],
    breaks: [1, 2, 3],
    jumps: [1, 2, 3].map((k) => ({ x: k, left: k - 1, right: k, value: k })),
    critical: integersIn,
    deltaStarSide: { left: (e) => (e <= 1 ? 1 : Infinity), right: (e) => (e <= 1 ? 1 : Infinity) },
  },
  // √x at 0 from the right: √x < ε ⇔ x < ε²
  sqrt0: {
    id: 'sqrt0',
    name: '⁦√x⁩',
    tex: 'f(x) = \\sqrt{x}',
    text: 'f(x) = √x',
    f: (x) => (x >= 0 ? Math.sqrt(x) : NaN),
    a: 0,
    limit: null,
    left: null,
    right: 0,
    sides: ['right'],
    modes: ['one-sided'],
    x: [-0.25, 1],
    y: [-0.15, 1.1],
    deltaStarSide: { right: (e) => e * e },
  },
  // x/2 for x < 1, 3/4 at 1, x/2 + 1/2 for x > 1: increasing, L⁻ = 1/2 < f(1) = 3/4 < L⁺ = 1; δ* = 2ε on each side
  'mono-jump': {
    id: 'mono-jump',
    name: 'פונקציה עולה עם קפיצה',
    tex: 'f(x) = \\begin{cases} x/2 & x < 1 \\\\ 3/4 & x = 1 \\\\ x/2 + 1/2 & x > 1 \\end{cases}',
    text: 'f(x) = x/2 עבור x < 1, f(1) = 3/4, ו-f(x) = x/2 + 1/2 עבור x > 1',
    f: (x) => (x < 1 ? x / 2 : x === 1 ? 0.75 : x / 2 + 0.5),
    a: 1,
    limit: null,
    left: 0.5,
    right: 1,
    candidate: 0.75,
    lRange: [0, 1.5, 0.05],
    modes: ['one-sided', 'limit'],
    x: [0, 2],
    y: [-0.1, 1.6],
    breaks: [1],
    jumps: [{ x: 1, left: 0.5, right: 1, value: 0.75 }],
    deltaStarSide: { left: (e) => 2 * e, right: (e) => 2 * e },
  },
  // f − 3/2 = (3x/2 + 1)/(x(2x − 1)) > 0 and decreasing for x > 1/2; = ε at the larger root of 2εx² − (ε + 3/2)x − 1
  ratinf: {
    id: 'ratinf',
    name: '⁦(3x² + 1)/(2x² − x)⁩',
    tex: 'f(x) = \\dfrac{3x^2 + 1}{2x^2 - x}',
    text: 'f(x) = (3x² + 1)/(2x² − x)',
    f: (x) => (3 * x * x + 1) / (2 * x * x - x),
    a: Infinity,
    limit: 1.5,
    modes: ['at-infinity'],
    x: [0, 100],
    y: [0.9, 2.1],
    breaks: [0, 0.5],
    kStar: (e) => (e + 1.5 + Math.sqrt((e + 1.5) ** 2 + 8 * e)) / (4 * e),
    kRange: [1, 100, 0.1],
    k0: 5,
  },
  // at −∞ (x = −t): |f + 1/2| = t − 1/2 − √(t² − t), decreasing in t; = ε at t = 1/2 + (ε² + 1/4)/(2ε).
  // Evaluated for x ≤ −1 as x/(√(x² + x) − x): the same number without the cancellation √(x² + x) ≈ −x.
  sqrtinf: {
    id: 'sqrtinf',
    name: '⁦√(x² + x) + x⁩',
    tex: 'f(x) = \\sqrt{x^2 + x} + x',
    text: 'f(x) = √(x² + x) + x',
    f: (x) => (x * x + x < 0 ? NaN : x < 0 ? x / (Math.sqrt(x * x + x) - x) : Math.sqrt(x * x + x) + x),
    a: -Infinity,
    limit: -0.5,
    modes: ['at-infinity'],
    x: [-30, 0],
    y: [-1.1, 0.1],
    kStar: (e) => -(0.5 + (e * e + 0.25) / (2 * e)),
    kRange: [-30, -1, 0.1],
    k0: -3,
  },
  // x sin x: 0 at every nπ and ±(π/2 + 2nπ) at the peaks, so for any L and ε no K fits (no limit at ∞), and for
  // any M ≥ 0 the zeros after K fail f(x) > M (not → ∞), although f is not bounded above on any ray (3.6.8 (ד))
  xsinx: {
    id: 'xsinx',
    name: '⁦x sin x⁩',
    tex: 'f(x) = x \\sin x',
    text: 'f(x) = x sin x',
    f: (x) => x * Math.sin(x),
    a: Infinity,
    limit: null,
    candidate: 0,
    lRange: [-20, 20, 0.5],
    modes: ['at-infinity', 'infinite'],
    x: [0, 60],
    y: [-65, 65],
    critical: halfPiMultiples,
    kRange: [0, 55, 0.5],
    k0: 10,
    mRange: [0, 50, 1],
    m0: 5,
  },
  // 1/x² > M ⇔ 0 < |x| < 1/√M
  invsq: {
    id: 'invsq',
    name: '⁦1/x²⁩',
    tex: 'f(x) = \\dfrac{1}{x^2}',
    text: 'f(x) = 1/x²',
    f: (x) => 1 / (x * x),
    a: 0,
    limit: Infinity,
    left: Infinity,
    right: Infinity,
    modes: ['infinite'],
    x: [-1, 1],
    y: [0, 1],
    breaks: [0],
    deltaStarM: { both: (M) => 1 / Math.sqrt(M), left: (M) => 1 / Math.sqrt(M), right: (M) => 1 / Math.sqrt(M) },
    mRange: [1, 1000, 1],
    m0: 25,
  },
  // 1/x: → ∞ from the right (1/x > M ⇔ 0 < x < 1/M), → −∞ from the left (1/x < −M ⇔ −1/M < x < 0), neither two-sided
  recip0: {
    id: 'recip0',
    name: '⁦1/x⁩ ליד 0',
    tex: 'f(x) = \\dfrac{1}{x}',
    text: 'f(x) = 1/x',
    f: (x) => 1 / x,
    a: 0,
    limit: null,
    left: -Infinity,
    right: Infinity,
    modes: ['infinite'],
    x: [-1, 1],
    y: [-1, 1],
    breaks: [0],
    deltaStarM: { left: (M) => 1 / M, right: (M) => 1 / M },
    mRange: [1, 1000, 1],
    m0: 10,
  },
};

export const PRESET_IDS = Object.keys(PRESETS) as PresetId[];
export const isPresetId = (id: unknown): id is PresetId => typeof id === 'string' && id in PRESETS;

export interface TriplePreset {
  id: TripleId;
  name: string;
  tex: string;
  text: string;
  lower: Fn;
  middle: Fn;
  upper: Fn;
  a: number;
  limit: number;
  x: [number, number];
  y: [number, number];
  breaks?: number[];
  /** critical points of the middle function */
  critical?: Critical;
  /** closed-form largest δ for ε of the lower and the upper function (Infinity: every δ in the window) */
  lowerStar: (eps: number) => number;
  upperStar: (eps: number) => number;
  /** the middle function is drawn as a sketch near a (it oscillates infinitely often) */
  sketch?: boolean;
}

export const TRIPLES: Record<TripleId, TriplePreset> = {
  // 3.2.8 (ב): cos x < sin x / x < 1 for 0 < |x| < π/2; |cos x − 1| < ε ⇔ |x| < arccos(1 − ε) there
  'sinc-squeeze': {
    id: 'sinc-squeeze',
    name: '⁦cos x ≤ sin x / x ≤ 1⁩',
    tex: '\\cos x \\le \\dfrac{\\sin x}{x} \\le 1',
    text: 'cos x ≤ sin x / x ≤ 1',
    lower: (x) => Math.cos(x),
    middle: (x) => (x === 0 ? NaN : Math.sin(x) / x),
    upper: () => 1,
    a: 0,
    limit: 1,
    x: [-Math.PI / 2, Math.PI / 2],
    y: [-0.1, 1.25],
    breaks: [0],
    lowerStar: (e) => Math.acos(1 - e),
    upperStar: () => Infinity,
  },
  // −|x| ≤ x sin(1/x) ≤ |x|: the outer functions fit exactly δ = ε
  'xsin-squeeze': {
    id: 'xsin-squeeze',
    name: '⁦−|x| ≤ x sin(1/x) ≤ |x|⁩',
    tex: '-|x| \\le x \\sin\\frac{1}{x} \\le |x|',
    text: '−|x| ≤ x sin(1/x) ≤ |x|',
    lower: (x) => -Math.abs(x),
    middle: (x) => (x === 0 ? NaN : x * Math.sin(1 / x)),
    upper: (x) => Math.abs(x),
    a: 0,
    limit: 0,
    x: [-0.5, 0.5],
    y: [-0.6, 0.6],
    breaks: [0],
    critical: xsinPeaks,
    lowerStar: (e) => e,
    upperStar: (e) => e,
    sketch: true,
  },
};

export const TRIPLE_IDS = Object.keys(TRIPLES) as TripleId[];
export const isTripleId = (id: unknown): id is TripleId => typeof id === 'string' && id in TRIPLES;
