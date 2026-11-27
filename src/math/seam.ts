/**
 * MODEL SPECIFICATION
 *
 * System:        the piecewise functions the figure `SeamDerivative` shows (lesson 5.2): f equals a left formula
 *                L(x) for x < c and a right formula R(x) for x > c, and at the seam point c it takes the value of
 *                the piece that contains c (`seamOn`). Both formulas are polynomials or rational functions defined
 *                on a whole neighbourhood of c, possibly with parameters a, b (presets `params`, `exam`).
 *                What the module reports is the bookkeeping of טענה 5.2.5 and מסקנה 5.2.6:
 *                - f(c), and the limit of the other piece at c, which is that formula's value at c (a polynomial
 *                  or a rational function is continuous where it is defined, משפט 4.1.10);
 *                - continuity at c: the limit of the other piece equals f(c) (טענה 4.2.3);
 *                - the one-sided derivatives: on the side of the piece that contains c, that formula's derivative
 *                  at c (5.2.5 (ב)); on the other side the same, but only when the limit equals f(c) (5.2.5 (ג));
 *                  otherwise the one-sided quotient is unbounded (5.2.5 (ד)) and the module returns ±Infinity with
 *                  the sign the lesson proves: left side −sign(lim − f(c)), right side sign(lim − f(c));
 *                - differentiability at c: both one-sided derivatives finite and equal (טענה 5.1.5א);
 *                - the difference quotients (f(c + h) − f(c))/h for h = ±10⁻ᵏ, k = 1…4 (`quotientTable`).
 *                The formula derivatives `dLeft`, `dRight` are written by hand (5.2.4) and the tests check them
 *                against `centralDiff`; the parameters that make f differentiable are solved by hand in the lesson
 *                and the tests find them independently on the slider grid.
 *                Presets: params x² (x ≤ 2) | ax + b (x > 2) · exam x³ + ax (x ≤ 1) | b/x (x > 1) ·
 *                trap x² (x < 1) | 2x (x ≥ 1) · absq |x² − 1| at 1 · xabs x|x| at 0.
 * Dynamics:      none: the module evaluates. a and b live on the 0.01 grid of the sliders (`snap`).
 * Boundary:      "equal" (continuity, equal one-sided derivatives) is decided with an absolute tolerance of 1e-9;
 *                on the 0.01 grid the gaps that matter are at least 0.01, so the tolerance never decides a case.
 * Ignored:       exact arithmetic; the table's quotients carry rounding error below 1e-10 relative for |h| ≥ 1e-4.
 * Valid when:    the preset's formulas are defined on the figure's window (b/x only for x > 1, never at 0).
 * Failure modes: a table of four quotients is evidence about a one-sided limit, never a proof; the lesson proves
 *                each limit (5.2.5–5.2.7), and the caption says so.
 */

export type SeamId = 'params' | 'exam' | 'trap' | 'absq' | 'xabs';
export const SEAM_IDS: SeamId[] = ['params', 'exam', 'trap', 'absq', 'xabs'];
export const isSeamId = (s: unknown): s is SeamId => typeof s === 'string' && (SEAM_IDS as string[]).includes(s);

type Formula = (x: number, a: number, b: number) => number;

export interface SeamPreset {
  id: SeamId;
  /** the chip label: the function, plain LTR text */
  name: string;
  c: number;
  /** which piece contains the seam point c */
  seamOn: 'left' | 'right';
  left: Formula;
  right: Formula;
  /** the derivative of each formula, by hand (5.2.4); the tests check it against centralDiff */
  dLeft: Formula;
  dRight: Formula;
  /** LTR plain text of each piece and of its condition, with a and b as letters */
  leftText: string;
  rightText: string;
  leftCond: string;
  rightCond: string;
  /** the preset has the parameters a, b (sliders) */
  params: boolean;
  aRange: [number, number];
  bRange: [number, number];
  a0: number;
  b0: number;
  xWin: [number, number];
  yWin: [number, number];
}

export const PRESETS: Record<SeamId, SeamPreset> = {
  params: {
    id: 'params',
    name: 'x² | ax + b',
    c: 2,
    seamOn: 'left',
    left: (x) => x * x,
    right: (x, a, b) => a * x + b,
    dLeft: (x) => 2 * x,
    dRight: (_x, a) => a,
    leftText: 'x²',
    rightText: 'a·x + b',
    leftCond: 'x ≤ 2',
    rightCond: 'x > 2',
    params: true,
    aRange: [-2, 8],
    bRange: [-10, 6],
    a0: 2,
    b0: 1,
    xWin: [0, 4],
    yWin: [-2, 12],
  },
  exam: {
    id: 'exam',
    name: 'x³ + ax | b/x',
    c: 1,
    seamOn: 'left',
    left: (x, a) => x * x * x + a * x,
    right: (x, _a, b) => b / x,
    dLeft: (x, a) => 3 * x * x + a,
    dRight: (x, _a, b) => -b / (x * x),
    leftText: 'x³ + a·x',
    rightText: 'b / x',
    leftCond: 'x ≤ 1',
    rightCond: 'x > 1',
    params: true,
    aRange: [-5, 3],
    bRange: [-4, 4],
    a0: 0,
    b0: 1,
    xWin: [0, 2.5],
    yWin: [-3, 3],
  },
  trap: {
    id: 'trap',
    name: 'x² | 2x',
    c: 1,
    seamOn: 'right',
    left: (x) => x * x,
    right: (x) => 2 * x,
    dLeft: (x) => 2 * x,
    dRight: () => 2,
    leftText: 'x²',
    rightText: '2x',
    leftCond: 'x < 1',
    rightCond: 'x ≥ 1',
    params: false,
    aRange: [0, 0],
    bRange: [0, 0],
    a0: 0,
    b0: 0,
    xWin: [0, 2],
    yWin: [-0.5, 4.5],
  },
  absq: {
    id: 'absq',
    name: '|x² − 1|',
    c: 1,
    seamOn: 'left',
    left: (x) => 1 - x * x,
    right: (x) => x * x - 1,
    dLeft: (x) => -2 * x,
    dRight: (x) => 2 * x,
    leftText: '1 − x²',
    rightText: 'x² − 1',
    leftCond: '0 ≤ x ≤ 1',
    rightCond: 'x > 1',
    params: false,
    aRange: [0, 0],
    bRange: [0, 0],
    a0: 0,
    b0: 0,
    xWin: [0, 2],
    yWin: [-0.5, 3.2],
  },
  xabs: {
    id: 'xabs',
    name: 'x|x|',
    c: 0,
    seamOn: 'left',
    left: (x) => -x * x,
    right: (x) => x * x,
    dLeft: (x) => -2 * x,
    dRight: (x) => 2 * x,
    leftText: '−x²',
    rightText: 'x²',
    leftCond: 'x ≤ 0',
    rightCond: 'x > 0',
    params: false,
    aRange: [0, 0],
    bRange: [0, 0],
    a0: 0,
    b0: 0,
    xWin: [-1.5, 1.5],
    yWin: [-2.25, 2.25],
  },
};

/** the tolerance for "equal" (see Boundary) */
export const TOL = 1e-9;

/** a parameter on the sliders' 0.01 grid, inside its range */
export function snap(v: number, range: [number, number]): number {
  const r = Math.round(v * 100) / 100;
  return Math.max(range[0], Math.min(range[1], r)) + 0; // + 0 turns −0 into 0
}

/** f(x) for the preset with parameters a, b */
export function valueAt(p: SeamPreset, x: number, a: number, b: number): number {
  if (x < p.c) return p.left(x, a, b);
  if (x > p.c) return p.right(x, a, b);
  return p.seamOn === 'left' ? p.left(x, a, b) : p.right(x, a, b);
}

export interface SeamState {
  /** f(c) */
  fc: number;
  /** the limits of f at c from the left and from the right (each formula's value at c) */
  limLeft: number;
  limRight: number;
  /** continuity from each side, and at c */
  contLeft: boolean;
  contRight: boolean;
  continuous: boolean;
  /** the one-sided derivatives f′₋(c), f′₊(c); ±Infinity where the quotient is unbounded (not a derivative) */
  dMinus: number;
  dPlus: number;
  differentiable: boolean;
  /** f′(c) when f is differentiable at c, else null */
  deriv: number | null;
  /** the slopes of the two formulas at c (what the trap compares by mistake) */
  slopeLeft: number;
  slopeRight: number;
}

const eq = (u: number, v: number) => Math.abs(u - v) <= TOL;

/** The bookkeeping of 5.2.5–5.2.6 at the seam (see the specification). */
export function analyse(p: SeamPreset, a: number, b: number): SeamState {
  const c = p.c;
  const limLeft = p.left(c, a, b);
  const limRight = p.right(c, a, b);
  const fc = p.seamOn === 'left' ? limLeft : limRight;
  const contLeft = eq(limLeft, fc);
  const contRight = eq(limRight, fc);
  // + 0 turns −0 (from −2·0) into 0, so that a readout never shows "−0"
  const slopeLeft = p.dLeft(c, a, b) + 0;
  const slopeRight = p.dRight(c, a, b) + 0;
  // 5.2.5: the formula's slope is f's one-sided derivative exactly when that side is continuous;
  // otherwise the quotient (lim − f(c))/h is unbounded, with the sign below (5.2.5 (ד))
  const dMinus = contLeft ? slopeLeft : -Math.sign(limLeft - fc) * Infinity;
  const dPlus = contRight ? slopeRight : Math.sign(limRight - fc) * Infinity;
  const continuous = contLeft && contRight;
  const differentiable = continuous && eq(dMinus, dPlus);
  return { fc, limLeft, limRight, contLeft, contRight, continuous, dMinus, dPlus, differentiable, deriv: differentiable ? dMinus : null, slopeLeft, slopeRight };
}

/** the difference quotient of f at c, for h ≠ 0 */
export function quotientAt(p: SeamPreset, a: number, b: number, h: number): number {
  return (valueAt(p, p.c + h, a, b) - valueAt(p, p.c, a, b)) / h;
}

export interface QuotientRow {
  k: number;
  h: number;
  /** the quotient with +h (right) and with −h (left) */
  right: number;
  left: number;
}

/** the table of quotients for h = ±10⁻ᵏ, k = 1…4 */
export function quotientTable(p: SeamPreset, a: number, b: number): QuotientRow[] {
  return [1, 2, 3, 4].map((k) => {
    const h = 10 ** -k;
    return { k, h, right: quotientAt(p, a, b, h), left: quotientAt(p, a, b, -h) };
  });
}

/** The `trap` task: the left quotients with |h| ≤ 0.01 exceed 100 in absolute value (rows k ≥ 2). */
export function trapSeen(p: SeamPreset, a: number, b: number): boolean {
  return quotientTable(p, a, b)
    .filter((r) => r.k >= 2)
    .every((r) => Math.abs(r.left) > 100);
}

/** The fit tasks: on preset `params` / `exam` the student's a, b make f differentiable at c. */
export function fitDone(p: SeamPreset, a: number, b: number): boolean {
  return p.params && analyse(p, a, b).differentiable;
}

/** The one-sided tangent half-line at (c, f(c)) with slope m, as two points [x, y] on the side `side`. */
export function halfTangent(p: SeamPreset, fc: number, m: number, side: -1 | 1, length: number): [[number, number], [number, number]] {
  const x1 = p.c + side * length;
  return [
    [p.c, fc],
    [x1, fc + m * (x1 - p.c)],
  ];
}
