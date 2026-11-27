/**
 * MODEL SPECIFICATION
 *
 * System:        the bisection proof of the intermediate value theorem (lesson 4.3, משפטים 4.3.1–4.3.3) run on a
 *                function f on a closed interval [a, b] and a target value y: the intervals [aₙ, bₙ] with
 *                [a₀, b₀] = [a, b], each a closed half of the one before, and the error bound (b − a)/2ⁿ.
 * Dynamics:      none. A path is a string of choices, '0' = the left half [aₙ, mₙ], '1' = the right half [mₙ, bₙ],
 *                with mₙ = (aₙ + bₙ)/2. The proof's rule (`ruleHalf`) keeps the half that preserves the invariant of
 *                the lesson: with g = f − y and the orientation s = +1 when g(a) < 0 (s = −1 when g(a) > 0),
 *                s·g(aₙ) < 0 ≤ s·g(bₙ). If s·g(mₙ) < 0 the right half is kept, otherwise the left half. This is the
 *                bank's rule for f(a) < 0 (Q-4.3-bisect): "f(m) < 0: replace the left end".
 * Boundary:      the depth is at most K_MAX = 30, so every endpoint is a dyadic combination of a and b; for the
 *                presets with dyadic ends ([0, 1], [1, 2], [−2, 2]) the endpoints are exact in floating point and
 *                the lengths are exactly (b − a)/2ⁿ. For cos x − x on [0, π/2] the ends carry the rounding of π/2
 *                (relative 1e-16), which changes no sign the figure shows.
 * Ignored:       the rational/irrational distinction in floating point: the "rationals only" view of x² − 2 is a
 *                drawing convention (the curve is greyed and √2 is marked as a hole); every double is rational, so
 *                no computation here can witness that √2 is missing from ℚ. The lesson proves it (משפט 1.3.15).
 * Valid when:    f is evaluated at points of [a, b]; the step preset is evaluated anywhere (its jump at 1/3 is not a
 *                dyadic point, so no bisection midpoint lands on it).
 * Failure modes: a sign test is a finite computation: "the ends differ in sign" is exact for the polynomials at
 *                dyadic points of size ≤ 2 (no cancellation below 1e-12 except at the exact zeros −1, 0, 1 of x³ − x,
 *                where the values are exactly 0), and evidence otherwise. A grid that shows no sign change proves
 *                nothing: a function can dip below 0 and back between two grid points.
 *
 * The figure (src/sims/BisectionIVT.tsx) and the lesson's numbers are recomputed from this file; a root found
 * here is evidence of where the zero is, and the proof that it exists is the theorem.
 */

import { bisect, type Fn } from './analysis';

export type IvtId = 'quintic' | 'cos' | 'sqrt2' | 'step' | 'cubic';

export interface Interval {
  lo: number;
  hi: number;
}

export interface IvtPreset {
  /** chip label; a formula is wrapped in LRI … PDI so the RTL control panel does not reverse it */
  name: string;
  /** the formula, LTR math with no Hebrew (the figure wraps it in LRI … PDI), for the readout and the aria label */
  formula: string;
  /** the interval [a, b] as LTR text */
  domain: string;
  f: Fn;
  a: number;
  b: number;
  /** the value axis of the graph */
  yRange: [number, number];
  /** the range of the target slider */
  target: [number, number];
  /** continuous on [a, b]: the theorem applies */
  continuous: boolean;
  /** the jump of a step preset, drawn as a gap */
  jump?: number;
  /** offers the "rationals only" view (x² − 2 on ℚ ∩ [1, 2]) */
  rationals?: boolean;
}

export const K_MAX = 30;
/** the jump of the step preset: not a dyadic rational, so no midpoint of [0, 1] lands on it */
export const STEP_JUMP = 1 / 3;

export const PRESETS: Record<IvtId, IvtPreset> = {
  quintic: {
    name: '⁦x⁵ − 3x + 1⁩',
    formula: 'f(x) = x⁵ − 3x + 1',
    domain: '[0, 1]',
    f: (x) => x ** 5 - 3 * x + 1,
    a: 0,
    b: 1,
    yRange: [-1.6, 1.6],
    target: [-1, 1],
    continuous: true,
  },
  cos: {
    name: '⁦cos x − x⁩',
    formula: 'f(x) = cos x − x',
    domain: '[0, π/2]',
    f: (x) => Math.cos(x) - x,
    a: 0,
    b: Math.PI / 2,
    yRange: [-1.9, 1.4],
    target: [-1.5, 1],
    continuous: true,
  },
  sqrt2: {
    name: '⁦x² − 2⁩',
    formula: 'f(x) = x² − 2',
    domain: '[1, 2]',
    f: (x) => x * x - 2,
    a: 1,
    b: 2,
    yRange: [-1.6, 2.6],
    target: [-1, 2],
    continuous: true,
    rationals: true,
  },
  step: {
    name: 'פונקציית מדרגה',
    formula: 'f(x) = −1 (x < 1/3),  f(x) = 1 (x ≥ 1/3)',
    domain: '[0, 1]',
    f: (x) => (x < STEP_JUMP ? -1 : 1),
    a: 0,
    b: 1,
    yRange: [-1.6, 1.6],
    target: [-0.9, 0.9],
    continuous: false,
    jump: STEP_JUMP,
  },
  cubic: {
    name: '⁦x³ − x⁩',
    formula: 'f(x) = x³ − x',
    domain: '[−2, 2]',
    f: (x) => x ** 3 - x,
    a: -2,
    b: 2,
    yRange: [-7, 7],
    target: [-5, 5],
    continuous: true,
  },
};

export const IDS = Object.keys(PRESETS) as IvtId[];

export const isPreset = (id: unknown): id is IvtId => typeof id === 'string' && id in PRESETS;

export const validPath = (p: string) => p.length <= K_MAX && /^[01]*$/.test(p);

export const midOf = (I: Interval) => (I.lo + I.hi) / 2;
export const lengthOf = (I: Interval) => I.hi - I.lo;

export function halves(I: Interval): [Interval, Interval] {
  const m = midOf(I);
  return [
    { lo: I.lo, hi: m },
    { lo: m, hi: I.hi },
  ];
}

/** [a₀, b₀], [a₁, b₁], …, [a_k, b_k] along a path */
export function intervalsOf(a: number, b: number, path: string): Interval[] {
  const out: Interval[] = [{ lo: a, hi: b }];
  for (const c of path) out.push(halves(out.at(-1)!)[c === '1' ? 1 : 0]);
  return out;
}

/** The orientation s: +1 when f(a) < y, −1 when f(a) > y, 0 when f(a) = y (the theorem then has nothing to do). */
export function orientation(f: Fn, a: number, y: number): -1 | 0 | 1 {
  const g = f(a) - y;
  return g < 0 ? 1 : g > 0 ? -1 : 0;
}

/** y strictly between f(a) and f(b): the hypothesis of משפט 4.3.2 on the values */
export const strictlyBetween = (f: Fn, a: number, b: number, y: number) => (f(a) - y) * (f(b) - y) < 0;

/** The proof's rule: keep the right half when s·(f(m) − y) < 0, else the left half (s = 0 is treated as +1). */
export function ruleHalf(f: Fn, I: Interval, y: number, s: -1 | 0 | 1): 0 | 1 {
  const sign = s === 0 ? 1 : s;
  return sign * (f(midOf(I)) - y) < 0 ? 1 : 0;
}

/** the path of n steps of the proof's rule from [a, b] */
export function rulePath(f: Fn, a: number, b: number, y: number, n: number): string {
  const s = orientation(f, a, y);
  let I: Interval = { lo: a, hi: b };
  let path = '';
  for (let k = 0; k < Math.min(n, K_MAX); k++) {
    const c = ruleHalf(f, I, y, s);
    path += String(c);
    I = halves(I)[c];
  }
  return path;
}

/** the bound after n steps: every point of [aₙ, bₙ] is within (b − a)/2ⁿ of the zero the proof finds */
export const boundAfter = (a: number, b: number, n: number) => (b - a) / 2 ** n;

/**
 * The smallest n with (b − a)/2ⁿ < tol, found by doubling (no logarithm: the course defines log only in 4.6).
 * For the midpoint, whose distance is at most half of that (טענה 4.3.3 (ב)), use `stepsFor(len / 2, tol)`.
 */
export function stepsFor(len: number, tol: number): number {
  let n = 0;
  let L = len;
  while (!(L < tol)) {
    L /= 2;
    n++;
  }
  return n;
}

/** the ends of I differ in sign for f − y, or one of them is a zero: the theorem guarantees a point in I */
export function guaranteed(f: Fn, I: Interval, y: number): boolean {
  return (f(I.lo) - y) * (f(I.hi) - y) <= 0;
}

/** the invariant of the lesson's proof on I: s·(f(lo) − y) < 0 ≤ s·(f(hi) − y) */
export function invariantHolds(f: Fn, I: Interval, y: number, s: -1 | 0 | 1): boolean {
  if (s === 0) return false;
  return s * (f(I.lo) - y) < 0 && s * (f(I.hi) - y) >= 0;
}

/** subintervals [xᵢ, xᵢ₊₁] of a uniform grid of [a, b] at whose ends f − y has opposite strict signs */
export function gridSignChanges(f: Fn, a: number, b: number, cells: number, y = 0): Interval[] {
  const out: Interval[] = [];
  for (let i = 0; i < cells; i++) {
    const lo = a + ((b - a) * i) / cells;
    const hi = a + ((b - a) * (i + 1)) / cells;
    if ((f(lo) - y) * (f(hi) - y) < 0) out.push({ lo, hi });
  }
  return out;
}

/** a zero of f − y in a sign-change interval, by `bisect` of analysis.ts (a probe: the theorem says it exists) */
export const zeroIn = (f: Fn, I: Interval, y = 0, tol = 1e-13) => bisect((x) => f(x) - y, I.lo, I.hi, tol);

/** I contains x (closed) */
export const contains = (I: Interval, x: number) => I.lo <= x && x <= I.hi;

/** the chord function of the "universal chord" examples: g(x) = f(x + h) − f(x) */
export const chord = (f: Fn, h: number): Fn => (x) => f(x + h) - f(x);
