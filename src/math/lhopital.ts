/**
 * MODEL SPECIFICATION
 *
 * System:        lesson 6.11's figure (CauchyCurve): two functions f, g near a point a, drawn as the parametric curve
 *                t ↦ (g(t), f(t)). For a point x near a: the ray from the origin to (g(x), f(x)), whose slope is
 *                f(x)/g(x); the chord from the start point (g(a), f(a)) to (g(x), f(x)); and the point cₓ ∈ (a, x) of
 *                Cauchy's mean value theorem (משפט 6.6.2), where the tangent direction (g′(c), f′(c)) is parallel to
 *                that chord: (f(x) − f(a))·g′(c) = (g(x) − g(a))·f′(c). When f(a) = g(a) = 0 the chord is the ray,
 *                and f(x)/g(x) = f′(cₓ)/g′(cₓ): the heart of the proof of משפט 6.11.1.
 * Dynamics:      none.
 * Boundary:      each preset carries f, g, f′, g′ in closed form (never numerical differentiation), the value of
 *                f′/g′ in a form that is stable near a, the exact limits of f/g and of f′/g′ (null when f′/g′ has no
 *                limit), and the range of x the slider offers. Presets: (1 − cos x, x²), (sin x, x), (eˣ − 1 − x, x²)
 *                at 0⁺ (0/0); (x + sin x, x) at ∞ (∞/∞, f′/g′ = 1 + cos x has no limit); (x² + 1, x + 1) at 1⁺ (not an
 *                indeterminate form: the curve starts at (2, 2), not at the origin).
 *                cₓ is the root of φ(c) = f′(c)/g′(c) − chord slope on (a, x), found by bisection (analysis.ts). For
 *                every finite preset f′/g′ is strictly monotone on the slider's range and φ changes sign on
 *                (a, x), so the root is unique; the tests check the Cauchy identity at the root and, where a closed
 *                form exists (sin: c = arccos(sin x / x); x² + 1 over x + 1: c = (x + 1)/2), the root against it.
 * Ignored:       exact arithmetic (doubles). Cancellation is avoided where it bites: 1 − cos x = 2 sin²(x/2),
 *                eˣ − 1 = expm1(x).
 * Valid when:    x − a in the preset's slider range (10⁻³ … a few units), or x in [1, 100] at ∞.
 * Failure modes: the readouts f(x)/g(x) and f′(x)/g′(x) are values at one x: evidence about a limit, never a proof
 *                of it (the caption says so). The root cₓ is a numerical root with a relative residual below 10⁻⁹.
 */

import { bisect, type Fn } from './analysis';

export type CurveId = 'cos' | 'sin' | 'exp' | 'osc' | 'notindet';
/** 'zero': f, g → 0 at a⁺; 'infinity': |g| → ∞ as x → ∞; 'none': not an indeterminate form */
export type CurveKind = 'zero' | 'infinity' | 'none';

export interface CurvePreset {
  id: CurveId;
  /** chip label (plain text, LTR math) */
  name: string;
  /** the two functions in words for the readout: f and g */
  fText: string;
  gText: string;
  kind: CurveKind;
  /** the point: x → a⁺ (Infinity: x → ∞) */
  a: number;
  f: Fn;
  g: Fn;
  fp: Fn;
  gp: Fn;
  /** f′/g′, stable near a */
  dratio: Fn;
  /** slider range: x − a in [lo, hi] (log scale); at ∞, x in [lo, hi] */
  lo: number;
  hi: number;
  /** the initial x */
  x0: number;
  /** lim f/g, exact */
  limit: number;
  /** lim f′/g′, exact, or null when it does not exist */
  derivLimit: number | null;
}

const sinc2 = (c: number) => (c === 0 ? 0.5 : Math.sin(c) / (2 * c));

export const PRESETS: Record<CurveId, CurvePreset> = {
  cos: {
    id: 'cos',
    name: '(1 − cos x)/x²',
    fText: '1 − cos x',
    gText: 'x²',
    kind: 'zero',
    a: 0,
    f: (x) => 2 * Math.sin(x / 2) ** 2,
    g: (x) => x * x,
    fp: (x) => Math.sin(x),
    gp: (x) => 2 * x,
    dratio: sinc2,
    lo: 1e-3,
    hi: 3,
    x0: 1,
    limit: 0.5,
    derivLimit: 0.5,
  },
  sin: {
    id: 'sin',
    name: 'sin x / x',
    fText: 'sin x',
    gText: 'x',
    kind: 'zero',
    a: 0,
    f: Math.sin,
    g: (x) => x,
    fp: Math.cos,
    gp: () => 1,
    dratio: Math.cos,
    lo: 1e-3,
    hi: 3,
    x0: 1,
    limit: 1,
    derivLimit: 1,
  },
  exp: {
    id: 'exp',
    name: '(eˣ − 1 − x)/x²',
    fText: 'eˣ − 1 − x',
    gText: 'x²',
    kind: 'zero',
    a: 0,
    f: (x) => Math.expm1(x) - x,
    g: (x) => x * x,
    fp: (x) => Math.expm1(x),
    gp: (x) => 2 * x,
    dratio: (c) => (c === 0 ? 0.5 : Math.expm1(c) / (2 * c)),
    lo: 1e-3,
    hi: 2,
    x0: 1,
    limit: 0.5,
    derivLimit: 0.5,
  },
  osc: {
    id: 'osc',
    name: '(x + sin x)/x',
    fText: 'x + sin x',
    gText: 'x',
    kind: 'infinity',
    a: Infinity,
    f: (x) => x + Math.sin(x),
    g: (x) => x,
    fp: (x) => 1 + Math.cos(x),
    gp: () => 1,
    dratio: (x) => 1 + Math.cos(x),
    lo: 1,
    hi: 100,
    x0: 10,
    limit: 1,
    derivLimit: null,
  },
  notindet: {
    id: 'notindet',
    name: '(x² + 1)/(x + 1)',
    fText: 'x² + 1',
    gText: 'x + 1',
    kind: 'none',
    a: 1,
    f: (x) => x * x + 1,
    g: (x) => x + 1,
    fp: (x) => 2 * x,
    gp: () => 1,
    dratio: (x) => 2 * x,
    lo: 1e-3,
    hi: 2,
    x0: 2,
    limit: 1,
    derivLimit: 2,
  },
};

export const IDS = Object.keys(PRESETS) as CurveId[];

export const finite = (p: CurvePreset) => Number.isFinite(p.a);
/** the value of f/g at x */
export const ratio = (p: CurvePreset, x: number) => p.f(x) / p.g(x);
/** the value of f′/g′ at x */
export const derivRatio = (p: CurvePreset, x: number) => p.dratio(x);
/** the start point (g(a), f(a)) of the curve, for a finite a; for 0/0 presets it is the origin */
export const startPoint = (p: CurvePreset): [number, number] => (p.kind === 'zero' ? [0, 0] : [p.g(p.a), p.f(p.a)]);
/** the slope of the chord from the start point to (g(x), f(x)) */
export function chordSlope(p: CurvePreset, x: number): number {
  const [g0, f0] = startPoint(p);
  return (p.f(x) - f0) / (p.g(x) - g0);
}

/**
 * Cauchy's point cₓ ∈ (a, x): f′(c)/g′(c) equals the chord slope. Null at ∞ (there is no interval [a, x]).
 * Bisection on φ(c) = f′(c)/g′(c) − chord slope, bracketed by [a + 10⁻⁹(x − a), x].
 */
export function cauchyPoint(p: CurvePreset, x: number): number | null {
  if (!finite(p) || !(x > p.a)) return null;
  const s = chordSlope(p, x);
  const phi = (c: number) => p.dratio(c) - s;
  const d = x - p.a;
  const lo = p.a + d * 1e-9;
  if (phi(lo) * phi(x) > 0) return null;
  return bisect(phi, lo, x, d * 1e-14);
}

/**
 * The relative residual of Cauchy's identity (f(x) − f(a))·g′(c) − (g(x) − g(a))·f′(c), divided by the sum of the
 * absolute values of its two terms: 0 for an exact root.
 */
export function cauchyResidual(p: CurvePreset, x: number, c: number): number {
  const [g0, f0] = startPoint(p);
  const l = (p.f(x) - f0) * p.gp(c);
  const r = (p.g(x) - g0) * p.fp(c);
  const m = Math.abs(l) + Math.abs(r);
  return m === 0 ? 0 : Math.abs(l - r) / m;
}

/** x from the slider's value v = log₁₀(x − a) (finite a) or log₁₀ x (at ∞) */
export const xOfSlider = (p: CurvePreset, v: number) => (finite(p) ? p.a + 10 ** v : 10 ** v);
/** the slider's value for x */
export const sliderOfX = (p: CurvePreset, x: number) => Math.log10(finite(p) ? x - p.a : x);
/** x clamped into the preset's range */
export function clampX(p: CurvePreset, x: number): number {
  if (finite(p)) return p.a + Math.min(Math.max(x - p.a, p.lo), p.hi);
  return Math.min(Math.max(x, p.lo), p.hi);
}
/** how far x is from a: x − a, or 1/x at ∞ */
export const distance = (p: CurvePreset, x: number) => (finite(p) ? x - p.a : 1 / x);

/**
 * The limits the lesson computes, for recomputation and the tests (evidence: a value near the point). `side` is
 * the side of the point a from which x approaches (0 for both sides).
 */
export interface LessonLimit {
  id: string;
  F: Fn;
  a: number;
  side: 1 | -1 | 0;
  limit: number;
}
export const LESSON_LIMITS: LessonLimit[] = [
  { id: '(1 − cos x)/x²', F: (x) => (2 * Math.sin(x / 2) ** 2) / (x * x), a: 0, side: 0, limit: 1 / 2 },
  { id: '(eˣ − 1 − x)/x²', F: (x) => (Math.expm1(x) - x) / (x * x), a: 0, side: 0, limit: 1 / 2 },
  { id: '(e^{3x} − 1)/sin 2x', F: (x) => Math.expm1(3 * x) / Math.sin(2 * x), a: 0, side: 0, limit: 3 / 2 },
  { id: 'ln(1 + e^{2x})/x', F: (x) => (2 * x + Math.log1p(Math.exp(-2 * x))) / x, a: Infinity, side: -1, limit: 2 },
  { id: 'x ln x', F: (x) => x * Math.log(x), a: 0, side: 1, limit: 0 },
  { id: '(1 + 2x)^{1/x}', F: (x) => Math.exp(Math.log1p(2 * x) / x), a: 0, side: 0, limit: Math.exp(2) },
  { id: '1/x − 1/(eˣ − 1)', F: (x) => 1 / x - 1 / Math.expm1(x), a: 0, side: 1, limit: 1 / 2 },
  { id: 'x^x', F: (x) => Math.exp(x * Math.log(x)), a: 0, side: 1, limit: 1 },
  { id: 'x^{sin x}', F: (x) => Math.exp(Math.sin(x) * Math.log(x)), a: 0, side: 1, limit: 1 },
  { id: 'x^{1/x}', F: (x) => Math.exp(Math.log(x) / x), a: Infinity, side: -1, limit: 1 },
  { id: '1/x − 1/ln(1 + x)', F: (x) => 1 / x - 1 / Math.log1p(x), a: 0, side: 0, limit: -1 / 2 },
];
