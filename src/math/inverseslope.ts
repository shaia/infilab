/**
 * MODEL SPECIFICATION — the slope of an inverse function, for lesson 5.3 (figure InverseSlope).
 *
 * System      A function f that is continuous, strictly increasing and differentiable on an open interval I, given
 *             by its formula and the exact formula of f′ from lessons 5.1–5.3 (table 5.3.6); a point x₀ of a closed
 *             window [lo, hi] ⊂ I on the 0.01 grid. The graph of f⁻¹ is the mirror image of the graph of f in the
 *             line y = x (טענה 4.5.5), drawn by swapping the coordinates of samples of f.
 * Dynamics    None: the module evaluates. y₀ = f(x₀); the slope m = f′(x₀) of the tangent to f at (x₀, y₀); the slope
 *             1/m of the mirrored line at (y₀, x₀), which משפט 5.3.2 proves is the tangent to f⁻¹ when m ≠ 0; when
 *             m = 0 the mirrored line is vertical and f⁻¹ is not differentiable at y₀ (5.3.2 (ב)). For a value y,
 *             f⁻¹(y) is found by bisection on [lo, hi], so the formula 1/f′(f⁻¹(y)) is evaluated without any closed
 *             form of f⁻¹.
 * Boundary    Only x₀ in the window is offered; the ends of I (±π/2 for sin and tan) are never evaluated. A value y
 *             outside f([lo, hi]) has no preimage here (null), even when it is in f(I).
 * Ignored     Anything not strictly increasing: every preset is increasing on I (f′ > 0 there, except f′(0) = 0 for
 *             the `cube` preset), and the tests check that f is strictly increasing on the 0.01 grid of each window.
 * Valid when  f′ is the exact derivative of f: the tests compare it with a central difference (an independent probe).
 * Failure     f⁻¹ is returned to the bisection tolerance, never exactly, and 1/f′(f⁻¹(y)) inherits that error (it
 *   modes     grows near a zero of f′: the vertical tangent). A grid and a bisection are evidence; the lesson proves
 *             every derivative (5.3.2–5.3.5).
 */

import { bisect } from './analysis';

export type SlopeId = 'cubicx' | 'cube' | 'sin' | 'exp' | 'tan';

export interface SlopeFn {
  id: SlopeId;
  /** f, LTR plain text */
  formula: string;
  /** the name of f⁻¹, LTR plain text */
  inverseName: string;
  /** the open interval I on which f is continuous, strictly increasing and differentiable, LTR plain text */
  interval: string;
  f: (x: number) => number;
  /** the exact derivative of f */
  fp: (x: number) => number;
  /** the window of x₀ (0.01 grid inside I) */
  lo: number;
  hi: number;
  /** where f is sampled for drawing (inside I, may be wider than the window) */
  draw: [number, number];
  /** the square view [min, max] on both axes: the same scale, so the mirror in y = x is a true reflection */
  view: [number, number];
  /** the closed form of (f⁻¹)′(y) that the lesson proves (5.3.3, 5.3.5), when f⁻¹ has a name */
  closed?: { text: string; d: (y: number) => number };
}

const HALF_PI = Math.PI / 2;

export const PRESETS: Record<SlopeId, SlopeFn> = {
  cubicx: {
    id: 'cubicx',
    formula: 'f(x) = x³ + x',
    inverseName: 'f⁻¹',
    interval: 'ℝ',
    f: (x) => x ** 3 + x,
    fp: (x) => 3 * x * x + 1,
    lo: -1.2,
    hi: 1.2,
    draw: [-1.2, 1.2],
    view: [-3.2, 3.2],
  },
  cube: {
    id: 'cube',
    formula: 'f(x) = x³',
    inverseName: '∛y',
    interval: 'ℝ',
    f: (x) => x ** 3,
    fp: (x) => 3 * x * x,
    lo: -1.3,
    hi: 1.3,
    draw: [-1.3, 1.3],
    view: [-2.4, 2.4],
  },
  sin: {
    id: 'sin',
    formula: 'f(x) = sin x',
    inverseName: 'arcsin',
    interval: '(−π/2, π/2)',
    f: Math.sin,
    fp: Math.cos,
    lo: -1.57,
    hi: 1.57,
    draw: [-HALF_PI, HALF_PI],
    view: [-2, 2],
    closed: { text: '1/√(1 − y²)', d: (y) => 1 / Math.sqrt(1 - y * y) },
  },
  exp: {
    id: 'exp',
    formula: 'f(x) = eˣ',
    inverseName: 'ln',
    interval: 'ℝ',
    f: Math.exp,
    fp: Math.exp,
    lo: -2,
    hi: 1.2,
    draw: [-2.2, 1.22],
    view: [-2.2, 3.4],
    closed: { text: '1/y', d: (y) => 1 / y },
  },
  tan: {
    id: 'tan',
    formula: 'f(x) = tan x',
    inverseName: 'arctan',
    interval: '(−π/2, π/2)',
    f: Math.tan,
    // 5.2.4: tan′ = 1/cos² = 1 + tan²
    fp: (x) => 1 / Math.cos(x) ** 2,
    lo: -1.25,
    hi: 1.25,
    draw: [-1.26, 1.26],
    view: [-3.2, 3.2],
    closed: { text: '1/(1 + y²)', d: (y) => 1 / (1 + y * y) },
  },
};

export const PRESET_IDS = Object.keys(PRESETS) as SlopeId[];

const r2 = (v: number) => Math.round(v * 100) / 100;

/** x clamped to the window and rounded to the 0.01 grid (the slider's grid). */
export function snapX(fn: SlopeFn, x: number): number {
  return r2(Math.max(fn.lo, Math.min(fn.hi, x)));
}

/** f⁻¹(y) by bisection on the window [lo, hi], or null when y ∉ f([lo, hi]). f is increasing on the window. */
export function inverseAt(fn: SlopeFn, y: number, tol = 1e-13): number | null {
  const a = fn.f(fn.lo);
  const b = fn.f(fn.hi);
  if (!(y >= a && y <= b)) return null;
  if (y === a) return fn.lo;
  if (y === b) return fn.hi;
  return bisect((x) => fn.f(x) - y, fn.lo, fn.hi, tol);
}

export interface SlopeReading {
  x0: number;
  y0: number;
  /** f′(x₀): the slope of the tangent to f at (x₀, y₀) */
  m: number;
  /** 1/m, the slope of the mirrored line at (y₀, x₀); null when m = 0 (the mirrored line is vertical) */
  inv: number | null;
}

export function reading(fn: SlopeFn, x0: number): SlopeReading {
  const m = fn.fp(x0);
  return { x0, y0: fn.f(x0), m, inv: m === 0 ? null : 1 / m };
}

/** The theorem's formula (f⁻¹)′(y) = 1/f′(f⁻¹(y)), with f⁻¹ by bisection: null outside f([lo, hi]) or where f′ = 0. */
export function inverseSlopeAt(fn: SlopeFn, y: number): number | null {
  const x = inverseAt(fn, y);
  if (x === null) return null;
  const m = fn.fp(x);
  return m === 0 ? null : 1 / m;
}

/* ------------------------------------------------------------------ tasks */

/** The three tasks of figure 5.3א, as predicates on the learner's state. */
export const TASKS = {
  /** x³ + x at x₀ = 1: f(1) = 2 and f′(1) = 4, so (f⁻¹)′(2) = 1/4 */
  'mirror-slope': (id: SlopeId, x0: number) => id === 'cubicx' && Math.abs(x0 - 1) <= 0.01 + 1e-9,
  /** x³ at x₀ = 0: f′(0) = 0, the mirrored line is vertical */
  vertical: (id: SlopeId, x0: number) => id === 'cube' && Math.abs(x0) <= 0.01 + 1e-9,
  /** sin at x₀ with sin x₀ = 0.6: arcsin′(0.6) = 1/cos x₀ = 1.25 */
  'arcsin-slope': (id: SlopeId, x0: number) => id === 'sin' && Math.abs(Math.sin(x0) - 0.6) <= 0.01 + 1e-9,
} as const;

export type SlopeTask = keyof typeof TASKS;
