/**
 * MODEL SPECIFICATION
 *
 * System:        the functions the figure `SecantToTangent` shows (lesson 5.1), each f defined on a neighbourhood
 *                of a point x₀ (√x: on (0, ∞) ∋ 4), with the point P = (x₀, f(x₀)) and, for a signed h ≠ 0, the
 *                point Q = (x₀ + h, f(x₀ + h)). The bookkeeping of הגדרה 5.1.1 it draws:
 *                - the difference quotient q(h) = (f(x₀ + h) − f(x₀)) / h, the slope of the secant PQ, computed by
 *                  `diffQuotient` of analysis.ts (the definition's own formula), and its closed form per preset
 *                  (`quotient`), which the lesson derives by algebra;
 *                - what the lesson **proves** about the limit of q(h) as h → 0 (`deriv`, `right`, `left`): a number,
 *                  +∞, or "no limit" (null). These are not computed here: they are the values of טענות 5.1.3,
 *                  5.1.4, 5.1.7, and the tests check each against a window of quotients;
 *                - the tangent y = f(x₀) + f′(x₀)(x − x₀) where f′(x₀) exists (הגדרה 5.1.2).
 *                Presets: x3 x³ at 1 · sq x² at 3 · sqrt4 √x at 4 · sin0 sin at 0 · abs |x| at 0 ·
 *                xsin x sin(1/x), 0 at 0, at 0 · cbrt ∛x at 0.
 * Dynamics:      none. h moves on a ladder (`hAt`): |h| = 10^((|p| − 301)/100) rounded to 3 significant digits,
 *                p = ±1 … ±301, so |h| runs from 0.001 to 1 on each side, uniformly in log |h| (finer near 0).
 * Boundary:      a window of quotients (the table h = ±10⁻ᵏ, k = 1…4, and the slider's h ≥ 0.001 in size) is
 *                evidence about the limit, never a proof: the limit is proved in the lesson, and the caption
 *                says so. The task checks (`visits`) only record what the student has seen.
 * Ignored:       exact arithmetic. For |h| ≥ 10⁻⁴ the quotient's rounding error is below 10⁻¹¹ relative for every
 *                preset (no catastrophic cancellation at that size; the tests check it against the closed form).
 * Valid when:    |h| ≥ 10⁻⁴ and x₀ + h inside the preset's domain (√x at 4: |h| ≤ 1 < 4).
 * Failure modes: a window cannot tell "tends to 3" from "tends to 3.0001", nor see the oscillation of sin(1/h)
 *                between two sampled h; that is why `deriv` is the lesson's proved value, not a computation.
 */

import { diffQuotient, type Fn } from './analysis';

export type SecantId = 'x3' | 'sq' | 'sqrt4' | 'sin0' | 'abs' | 'xsin' | 'cbrt';
export const SECANT_IDS: SecantId[] = ['x3', 'sq', 'sqrt4', 'sin0', 'abs', 'xsin', 'cbrt'];
export const isSecantId = (s: unknown): s is SecantId => typeof s === 'string' && (SECANT_IDS as string[]).includes(s);

/** a one-sided limit of the quotient as proved in the lesson: a number, +∞, or none (null) */
export type Limit = number | null;

export interface SecantPreset {
  id: SecantId;
  /** the chip label (plain text, an LTR isolate where it is math) */
  name: string;
  /** the formula, plain text, for readouts and the canvas label */
  text: string;
  x0: number;
  f: Fn;
  /** the closed form of the quotient for h ≠ 0, as the lesson derives it */
  quotient: (h: number) => number;
  /** f′(x₀) as proved in the lesson; null when f is not differentiable at x₀ */
  deriv: number | null;
  /** the one-sided limits of the quotient as proved in the lesson (+∞ allowed, null = no limit) */
  right: Limit;
  left: Limit;
  /** why there is no derivative, in Hebrew (shown when deriv is null) */
  why?: string;
  /** the lesson result that settles it */
  cite: string;
  xWin: [number, number];
  yWin: [number, number];
  /** domain: f is NaN for x below this */
  domainMin?: number;
  /** the graph near x₀ oscillates infinitely often: a sketch */
  sketchy?: boolean;
  /** the quotient tends to +∞ from both sides: the "vertical tangent" x = x₀ */
  vertical?: boolean;
}

const cbrt = (x: number) => Math.cbrt(x);

export const PRESETS: Record<SecantId, SecantPreset> = {
  x3: {
    id: 'x3',
    name: '⁦x³⁩ ב-1',
    text: 'f(x) = x³',
    x0: 1,
    f: (x) => x * x * x,
    quotient: (h) => 3 + 3 * h + h * h,
    deriv: 3,
    right: 3,
    left: 3,
    cite: 'טענה 5.1.3 (ב)',
    xWin: [-2.4, 2.1],
    yWin: [-9, 9],
  },
  sq: {
    id: 'sq',
    name: '⁦x²⁩ ב-3',
    text: 'f(x) = x²',
    x0: 3,
    f: (x) => x * x,
    quotient: (h) => 6 + h,
    deriv: 6,
    right: 6,
    left: 6,
    cite: 'טענה 5.1.3 (ב)',
    xWin: [0, 5],
    yWin: [-3, 25],
  },
  sqrt4: {
    id: 'sqrt4',
    name: '⁦√x⁩ ב-4',
    text: 'f(x) = √x',
    x0: 4,
    f: (x) => (x >= 0 ? Math.sqrt(x) : NaN),
    quotient: (h) => 1 / (Math.sqrt(4 + h) + 2),
    deriv: 0.25,
    right: 0.25,
    left: 0.25,
    cite: 'טענה 5.1.3 (ד)',
    xWin: [-5, 9],
    yWin: [-0.6, 3.6],
    domainMin: 0,
  },
  sin0: {
    id: 'sin0',
    name: '⁦sin x⁩ ב-0',
    text: 'f(x) = sin x',
    x0: 0,
    f: Math.sin,
    quotient: (h) => Math.sin(h) / h,
    deriv: 1,
    right: 1,
    left: 1,
    cite: 'טענה 5.1.4',
    xWin: [-4, 4],
    yWin: [-1.8, 1.8],
  },
  abs: {
    id: 'abs',
    name: '⁦|x|⁩ ב-0',
    text: 'f(x) = |x|',
    x0: 0,
    f: Math.abs,
    quotient: (h) => (h > 0 ? 1 : -1),
    deriv: null,
    right: 1,
    left: -1,
    why: 'הנגזרת מימין היא 1 והנגזרת משמאל היא ⁦−1⁩: הגבולות החד-צדדיים של המנה שונים',
    cite: 'טענה 5.1.7 (א)',
    xWin: [-1.5, 1.5],
    yWin: [-0.6, 1.6],
  },
  xsin: {
    id: 'xsin',
    name: '⁦x sin(1/x)⁩ ב-0',
    text: 'f(x) = x sin(1/x), f(0) = 0',
    x0: 0,
    f: (x) => (x === 0 ? 0 : x * Math.sin(1 / x)),
    quotient: (h) => Math.sin(1 / h),
    deriv: null,
    right: null,
    left: null,
    why: 'המנה היא ⁦sin(1/h)⁩, והיא מקבלת את הערכים 1 ו-⁦−1⁩ בכל סביבה של 0, מכל צד: אין לה גבול',
    cite: 'טענה 5.1.7 (ב)',
    xWin: [-1.2, 1.2],
    yWin: [-0.6, 1.1],
    sketchy: true,
  },
  cbrt: {
    id: 'cbrt',
    name: '⁦∛x⁩ ב-0',
    text: 'f(x) = ∛x',
    x0: 0,
    f: cbrt,
    quotient: (h) => 1 / (cbrt(h) * cbrt(h)),
    deriv: null,
    right: Infinity,
    left: Infinity,
    why: 'המנה ⁦1/∛(h²)⁩ שואפת לאינסוף משני הצדדים: אין גבול סופי',
    cite: 'טענה 5.1.7 (ג)',
    xWin: [-1.5, 1.5],
    yWin: [-1.4, 1.4],
    vertical: true,
  },
};

/** f(x₀) */
export const valueAt = (p: SecantPreset): number => p.f(p.x0);

/** the difference quotient of the definition, (f(x₀ + h) − f(x₀)) / h, h ≠ 0 */
export const quotientAt = (p: SecantPreset, h: number): number => diffQuotient(p.f, p.x0, h);

/** the height at x of the secant through P and Q = (x₀ + h, f(x₀ + h)) */
export const secantAt = (p: SecantPreset, h: number, x: number): number => valueAt(p) + quotientAt(p, h) * (x - p.x0);

/** the height at x of the tangent y = f(x₀) + f′(x₀)(x − x₀); NaN where there is no derivative */
export const tangentAt = (p: SecantPreset, x: number): number => (p.deriv === null ? NaN : valueAt(p) + p.deriv * (x - p.x0));

// ---------------------------------------------------------------------------------------------------------------
// the h ladder

/** the largest slider position: |p| = 301 is |h| = 1 */
export const P_MAX = 301;

/** h at slider position p (p ≠ 0; p = 0 is read as +1): sign(p)·10^((|p| − 301)/100), 3 significant digits */
export function hAt(p: number): number {
  const q = Math.max(1, Math.min(P_MAX, Math.abs(Math.round(p)) || 1));
  const s = p < 0 ? -1 : 1;
  return s * Number((10 ** ((q - P_MAX) / 100)).toPrecision(3));
}

/** the slider position whose h is nearest to the given h ≠ 0 (in log |h|) */
export function hIndex(h: number): number {
  if (!(Math.abs(h) > 0)) return 1;
  const q = Math.max(1, Math.min(P_MAX, Math.round(100 * Math.log10(Math.abs(h)) + P_MAX)));
  return h < 0 ? -q : q;
}

/** the table of quotients the figure shows: h = ±10⁻ᵏ, k = 1…4 */
export const TABLE_K = [1, 2, 3, 4] as const;
export function quotientTable(p: SecantPreset): { k: number; h: number; right: number; left: number }[] {
  return TABLE_K.map((k) => {
    const h = 10 ** -k;
    return { k, h, right: quotientAt(p, h), left: quotientAt(p, -h) };
  });
}

// ---------------------------------------------------------------------------------------------------------------
// what the student has seen (task bookkeeping)

/** the student's own visits to small h on one preset: a pure accumulator the figure keeps in its state */
export interface Visits {
  /** a positive h with |h| ≤ the task's bound was visited and its quotient met the task's condition */
  pos: boolean;
  neg: boolean;
  /** quotients seen at |h| ≤ 0.05 (xsin task), at most a handful are kept: their min and max */
  min: number;
  max: number;
  count: number;
}
export const NO_VISITS: Visits = { pos: false, neg: false, min: Infinity, max: -Infinity, count: 0 };

/** tangent-slope (x3): |h| ≤ 0.01 and |q(h) − 3| < 0.05 */
export function visitSlope(v: Visits, p: SecantPreset, h: number): Visits {
  if (p.id !== 'x3' || Math.abs(h) > 0.01 || !(Math.abs(quotientAt(p, h) - 3) < 0.05)) return v;
  return h > 0 ? { ...v, pos: true } : { ...v, neg: true };
}

/** corner (abs): |h| ≤ 0.01 on each side */
export function visitCorner(v: Visits, p: SecantPreset, h: number): Visits {
  if (p.id !== 'abs' || Math.abs(h) > 0.01) return v;
  return h > 0 ? { ...v, pos: true } : { ...v, neg: true };
}

/** oscillate (xsin): quotients at |h| ≤ 0.05 */
export function visitOscillate(v: Visits, p: SecantPreset, h: number): Visits {
  if (p.id !== 'xsin' || Math.abs(h) > 0.05) return v;
  const q = quotientAt(p, h);
  return { ...v, min: Math.min(v.min, q), max: Math.max(v.max, q), count: v.count + 1 };
}

export const slopeDone = (v: Visits): boolean => v.pos && v.neg;
export const cornerDone = (v: Visits): boolean => v.pos && v.neg;
export const oscillateDone = (v: Visits): boolean => v.count >= 3 && v.max - v.min >= 1;
