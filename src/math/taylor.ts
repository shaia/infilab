/**
 * MODEL SPECIFICATION
 *
 * System:        the figure TaylorFit of lessons 6.4 and 6.5: a function f, a centre a, its Taylor polynomial
 *                Tₙ(x) = Σ_{k=0}^{n} c_k (x − a)^k with c_k = f^{(k)}(a)/k! (הגדרה 6.4.3), the remainder
 *                Rₙ(x) = f(x) − Tₙ(x), the Peano ratio Rₙ(x)/(x − a)ⁿ (משפט 6.4.4) and the Lagrange bound
 *                M·|x − a|^{n+1}/(n + 1)! (מסקנה 6.5.2) with a stated M ≥ |f^{(n+1)}| between a and x.
 * Dynamics:      none.
 * Boundary:      every coefficient is a closed form (never a numerical derivative):
 *                  exp          f = eˣ on ℝ,              c_k = eᵃ/k!
 *                  sin, cos     on ℝ,                     c_k = sin(a + kπ/2)/k!, cos(a + kπ/2)/k! (the cycle
 *                                                         sin a, cos a, −sin a, −cos a, exact)
 *                  ln1p         ln(1 + x) on (−1, ∞),     c₀ = ln(1 + a), c_k = (−1)^{k+1}/(k(1 + a)^k)
 *                  binom-half   (1 + x)^{−1/2} on (−1, ∞), c_k = C(−1/2, k)(1 + a)^{−1/2−k}
 *                  sqrt-at-4    √x on (0, ∞),             c_k = C(1/2, k)·a^{1/2−k}  (a = 4: c₂ = −1/64)
 *                  cos-plus-x4  x⁴ + cos x on ℝ,          cos's c_k + C(4, k)·a^{4−k} for k ≤ 4
 *                  flat         e^{−1/x²}, f(0) = 0, a = 0 only: every derivative at 0 is 0 (טענה 6.5.6א), c_k = 0
 *                C(α, k) = α(α − 1)…(α − k + 1)/k! is the generalised binomial coefficient.
 *                The bound M on |f^{(n+1)}(t)| for t between a and x (lo = min(a, x), hi = max(a, x)):
 *                  exp          f^{(n+1)} = eᵗ ≤ e^{hi}. If hi ≤ 0, M = 1; else M = 3^{⌈hi⌉} (e < 3, 2.7).
 *                               For a = 0, x₁ = 1: M = 3, the bank's 3/(n + 1)!.
 *                  sin, cos     M = 1 (every derivative is ±sin or ±cos).
 *                  ln1p         |f^{(n+1)}(t)| = n!/(1 + t)^{n+1}, decreasing in t: M = n!/(1 + lo)^{n+1}.
 *                               For a = 0 < x: M = n!, bound xⁿ⁺¹/(n + 1), the bank's 0.5^{n+1}/(n + 1).
 *                  binom-half   |f^{(n+1)}(t)| = |C(−1/2, n+1)|(n + 1)!(1 + t)^{−n−3/2}, decreasing: taken at lo.
 *                  sqrt-at-4    |f^{(n+1)}(t)| = |C(1/2, n+1)|(n + 1)!·t^{−n−1/2}, decreasing: taken at lo.
 *                               For a = 1, x = 1.1, n = 1: M = 1/4, bound 0.00125 (the bank's √1.1).
 *                  cos-plus-x4  1 + sup|(t⁴)^{(n+1)}| = 1 + 4!/(3 − n)!·max(|lo|, |hi|)^{3−n} for n ≤ 3, else 1
 *                               (triangle inequality).
 *                  flat         none: the figure gives no bound (the derivatives are P(1/x)e^{−1/x²}).
 * Ignored:       exact arithmetic (doubles). The remainder f − Tₙ is computed as the tail Σ_{k>n} c_k (x − a)^k
 *                when |x − a| ≤ 0.6·(radius of convergence around a), which avoids the cancellation of f(x) − Tₙ(x)
 *                when both are close; elsewhere as f(x) − Tₙ(x). The tail is a computing device only: series are
 *                Infi 2's subject, and the lessons never use it as a tool.
 * Valid when:    a is one of the preset's centres and x lies in the domain; n ≤ 40 (factorials stay exact enough).
 * Failure modes: a grid maximum of |f − Tₙ| is evidence, exact only at the grid points (`maxErrorOn`); the Peano ratio
 *                near a is a probe, never the limit; the true error and the bound agree with the theorems only up to
 *                rounding (relative ~1e-15).
 *
 * Numbers the figure relies on (recomputed by `npx tsx -e` and asserted in tests/math/taylor.test.ts):
 *   MATCH_SIN_N = 9: the smallest n with max_{[−π, π]} |sin x − Tₙ(x)| < 0.01 around 0 (T₉ = T₁₀; the maximum sits
 *   at x = ±π: 0.006925 for n = 9, and 0.07522 for n = 7 = 8).
 *   e with error < 10⁻⁴ (exp, a = 0, x₁ = 1): the smallest n with 3/(n + 1)! < 10⁻⁴ is 7 (3/8! = 7.44·10⁻⁵;
 *   3/7! = 5.95·10⁻⁴); the true error at n = 7 is 2.79·10⁻⁵.
 *   ln 1.5 with error < 10⁻³ (ln1p, a = 0, x₁ = 0.5): n = 7 (0.5⁸/8 = 4.88·10⁻⁴; n = 6 gives 0.5⁷/7 = 1.116·10⁻³
 *   while the true error at n = 6 is 7.78·10⁻⁴).
 */

import { factorial, taylorEval } from './analysis';

export type TaylorId = 'exp' | 'sin' | 'cos' | 'ln1p' | 'binom-half' | 'sqrt-at-4' | 'cos-plus-x4' | 'flat';
export const IDS: TaylorId[] = ['exp', 'sin', 'cos', 'ln1p', 'binom-half', 'sqrt-at-4', 'cos-plus-x4', 'flat'];

export interface Centre {
  value: number;
  /** as the readout writes it: '0', 'π/2' */
  label: string;
}

export interface TaylorPreset {
  id: TaylorId;
  /** the function as a chip and readout write it (LTR text) */
  name: string;
  f: (x: number) => number;
  /** the open left end of the domain (−∞ for ℝ) */
  domainLo: number;
  /** the domain as the readout writes it */
  domainText: string;
  /** the centres the figure offers; the first is the default */
  centres: Centre[];
  /** c₀ … c_N around a, in closed form */
  coeffs: (a: number, N: number) => number[];
  /** the radius of convergence of the Taylor series around a (0: none), used only to choose how to compute f − Tₙ */
  radius: (a: number) => number;
  /** M ≥ |f^{(n+1)}(t)| for t between a and x; null: the figure gives no bound */
  M: ((n: number, a: number, x: number) => number) | null;
  /** how M was found, in Hebrew, for the readout (math inside ⁦…⁩) */
  mText: string;
  /** the default half-width of the window around a */
  zoom: number;
  /** the range and default of the evaluation point x₁ (remainder mode) */
  x1: { min: number; max: number; def: number };
  /** the y-range the drawing may use at most (the graph is clipped there) */
  yClip: [number, number];
}

/** C(α, 0), …, C(α, N): the generalised binomial coefficients α(α − 1)…(α − k + 1)/k! */
export function genBinomials(alpha: number, N: number): number[] {
  const out = [1];
  for (let k = 1; k <= N; k++) out.push((out[k - 1] * (alpha - k + 1)) / k);
  return out;
}

/** sin and cos at a centre, with the rounding residue of sin π, cos π/2 snapped to the exact 0 or ±1 */
function trig(a: number): { s: number; c: number } {
  const snap = (v: number) => (Math.abs(v) < 1e-15 ? 0 : Math.abs(Math.abs(v) - 1) < 1e-15 ? Math.sign(v) : v);
  return { s: snap(Math.sin(a)), c: snap(Math.cos(a)) };
}

/** 1/0!, 1/1!, …, 1/N! by the recursion 1/k! = (1/(k − 1)!)/k */
function invFactorials(N: number): number[] {
  const out = [1];
  for (let k = 1; k <= N; k++) out.push(out[k - 1] / k);
  return out;
}

function trigCoeffs(a: number, N: number, start: 'sin' | 'cos'): number[] {
  const { s, c } = trig(a);
  // the k-th derivative of sin at a cycles sin a, cos a, −sin a, −cos a; cos is the same cycle shifted by one
  const cycle = start === 'sin' ? [s, c, -s, -c] : [c, -s, -c, s];
  return invFactorials(N).map((inv, k) => cycle[k % 4] * inv);
}

/** C(4, k)·a^{4−k}: the coefficients of x⁴ around a */
function quarticCoeffs(a: number, N: number): number[] {
  const C4 = [1, 4, 6, 4, 1];
  return Array.from({ length: N + 1 }, (_, k) => (k <= 4 ? C4[k] * a ** (4 - k) : 0));
}

const PI = Math.PI;

export const PRESETS: Record<TaylorId, TaylorPreset> = {
  exp: {
    id: 'exp',
    name: 'eˣ',
    f: Math.exp,
    domainLo: -Infinity,
    domainText: 'ℝ',
    centres: [
      { value: 0, label: '0' },
      { value: 1, label: '1' },
      { value: -1, label: '−1' },
    ],
    coeffs: (a, N) => invFactorials(N).map((inv) => Math.exp(a) * inv),
    radius: () => Infinity,
    M: (_n, a, x) => {
      const hi = Math.max(a, x);
      return hi <= 0 ? 1 : 3 ** Math.ceil(hi);
    },
    mText: 'כל הנגזרות הן ⁦eᵗ⁩, וביניהן ⁦eᵗ ≤ 1⁩ כש-⁦t ≤ 0⁩, ואחרת ⁦eᵗ < 3^⌈t⌉⁩ כי ⁦e < 3⁩',
    zoom: 3,
    x1: { min: -3, max: 3, def: 1 },
    yClip: [-2, 25],
  },
  sin: {
    id: 'sin',
    name: 'sin x',
    f: Math.sin,
    domainLo: -Infinity,
    domainText: 'ℝ',
    centres: [
      { value: 0, label: '0' },
      { value: PI / 2, label: 'π/2' },
      { value: PI, label: 'π' },
    ],
    coeffs: (a, N) => trigCoeffs(a, N, 'sin'),
    radius: () => Infinity,
    M: () => 1,
    mText: 'כל הנגזרות הן ⁦±sin⁩ או ⁦±cos⁩, ולכן חסומות ב-1',
    zoom: PI,
    x1: { min: -6, max: 6, def: 1 },
    yClip: [-2.5, 2.5],
  },
  cos: {
    id: 'cos',
    name: 'cos x',
    f: Math.cos,
    domainLo: -Infinity,
    domainText: 'ℝ',
    centres: [
      { value: 0, label: '0' },
      { value: PI / 2, label: 'π/2' },
    ],
    coeffs: (a, N) => trigCoeffs(a, N, 'cos'),
    radius: () => Infinity,
    M: () => 1,
    mText: 'כל הנגזרות הן ⁦±sin⁩ או ⁦±cos⁩, ולכן חסומות ב-1',
    zoom: PI,
    x1: { min: -6, max: 6, def: 1 },
    yClip: [-2.5, 2.5],
  },
  ln1p: {
    id: 'ln1p',
    name: 'ln(1 + x)',
    f: (x) => (x > -1 ? Math.log1p(x) : NaN),
    domainLo: -1,
    domainText: '(−1, ∞)',
    centres: [
      { value: 0, label: '0' },
      { value: 1, label: '1' },
    ],
    coeffs: (a, N) => Array.from({ length: N + 1 }, (_, k) => (k === 0 ? Math.log1p(a) : (-1) ** (k + 1) / (k * (1 + a) ** k))),
    radius: (a) => 1 + a,
    M: (n, a, x) => factorial(n) / (1 + Math.min(a, x)) ** (n + 1),
    mText: '⁦|f⁽ⁿ⁺¹⁾(t)| = n!/(1 + t)ⁿ⁺¹⁩ יורדת ב-t, ולכן המקסימום בקצה השמאלי של הקטע',
    zoom: 1.5,
    x1: { min: -0.9, max: 2, def: 0.5 },
    yClip: [-3, 2],
  },
  'binom-half': {
    id: 'binom-half',
    name: '(1 + x)^(−1/2)',
    f: (x) => (x > -1 ? 1 / Math.sqrt(1 + x) : NaN),
    domainLo: -1,
    domainText: '(−1, ∞)',
    centres: [{ value: 0, label: '0' }],
    coeffs: (a, N) => genBinomials(-0.5, N).map((b, k) => b * (1 + a) ** (-0.5 - k)),
    radius: (a) => 1 + a,
    M: (n, a, x) => Math.abs(genBinomials(-0.5, n + 1)[n + 1]) * factorial(n + 1) * (1 + Math.min(a, x)) ** (-n - 1.5),
    mText: '⁦|f⁽ⁿ⁺¹⁾(t)|⁩ יורדת ב-t, ולכן המקסימום בקצה השמאלי של הקטע',
    zoom: 1.5,
    x1: { min: -0.9, max: 2, def: 0.5 },
    yClip: [0, 4],
  },
  'sqrt-at-4': {
    id: 'sqrt-at-4',
    name: '√x',
    f: (x) => (x >= 0 ? Math.sqrt(x) : NaN),
    domainLo: 0,
    domainText: '(0, ∞)',
    centres: [
      { value: 4, label: '4' },
      { value: 1, label: '1' },
    ],
    coeffs: (a, N) => genBinomials(0.5, N).map((b, k) => b * a ** (0.5 - k)),
    radius: (a) => a,
    M: (n, a, x) => Math.abs(genBinomials(0.5, n + 1)[n + 1]) * factorial(n + 1) * Math.min(a, x) ** (-n - 0.5),
    mText: '⁦|f⁽ⁿ⁺¹⁾(t)|⁩ יורדת ב-t, ולכן המקסימום בקצה השמאלי של הקטע',
    zoom: 4,
    x1: { min: 0.1, max: 9, def: 5 },
    yClip: [-1, 4],
  },
  'cos-plus-x4': {
    id: 'cos-plus-x4',
    name: 'x⁴ + cos x',
    f: (x) => x ** 4 + Math.cos(x),
    domainLo: -Infinity,
    domainText: 'ℝ',
    centres: [{ value: 0, label: '0' }],
    coeffs: (a, N) => {
      const c = trigCoeffs(a, N, 'cos');
      const q = quarticCoeffs(a, N);
      return c.map((v, k) => v + q[k]);
    },
    radius: () => Infinity,
    M: (n, a, x) => {
      const j = n + 1;
      const r = Math.max(Math.abs(a), Math.abs(x));
      return 1 + (j <= 4 ? (factorial(4) / factorial(4 - j)) * r ** (4 - j) : 0);
    },
    mText: '⁦|cos⁽ⁿ⁺¹⁾| ≤ 1⁩, ועוד חסם לנגזרת של ⁦t⁴⁩ (אפס מ-⁦n = 4⁩ והלאה)',
    zoom: 2,
    x1: { min: -3, max: 3, def: 1 },
    yClip: [-2, 8],
  },
  flat: {
    id: 'flat',
    name: 'e^(−1/x²)',
    f: (x) => (x === 0 ? 0 : Math.exp(-1 / (x * x))),
    domainLo: -Infinity,
    domainText: 'ℝ',
    centres: [{ value: 0, label: '0' }],
    coeffs: (_a, N) => Array.from({ length: N + 1 }, () => 0),
    radius: () => 0,
    M: null,
    mText: 'הנגזרות שלה מהצורה ⁦P(1/x)·e^(−1/x²)⁩, והאיור אינו מחשב להן חסם',
    zoom: 2,
    x1: { min: -2, max: 2, def: 0.5 },
    yClip: [-0.5, 1.5],
  },
};

export const isTaylorId = (v: unknown): v is TaylorId => typeof v === 'string' && v in PRESETS;

/** x is in the preset's domain (the open left end excluded) */
export const inDomain = (id: TaylorId, x: number): boolean => Number.isFinite(x) && x > PRESETS[id].domainLo;

/** the centre of the preset nearest to `a` (a centre is never interpolated) */
export function snapCentre(id: TaylorId, a: number): number {
  let best = PRESETS[id].centres[0].value;
  for (const c of PRESETS[id].centres) if (Math.abs(c.value - a) < Math.abs(best - a)) best = c.value;
  return best;
}

export const centreLabel = (id: TaylorId, a: number): string => PRESETS[id].centres.find((c) => c.value === a)?.label ?? String(a);

/** c₀ … cₙ around a: the coefficients of Tₙ */
export const coefficients = (id: TaylorId, a: number, n: number): number[] => PRESETS[id].coeffs(a, n);

/** Tₙ(x) around a */
export const taylorAt = (id: TaylorId, a: number, n: number, x: number): number => taylorEval(coefficients(id, a, n), a, x);

const TAIL_MAX = 400;

/** c₀ … c₄₀₀ around a, per preset and centre: the tail needs them on every call, and they never change */
const tailCache = new Map<string, number[]>();
function tailCoeffs(id: TaylorId, a: number): number[] {
  const key = `${id}@${a}`;
  let c = tailCache.get(key);
  if (!c) {
    c = PRESETS[id].coeffs(a, TAIL_MAX);
    tailCache.set(key, c);
  }
  return c;
}

/**
 * Σ_{k>n} c_k h^{k−s}: the tail of the series, shifted by s powers (s = 0: Rₙ; s = n: Rₙ/hⁿ). Called only for
 * |h| ≤ 0.6·radius, where the terms shrink at least like 0.6^k. It stops once two consecutive terms are negligible
 * (sin and cos have every other coefficient 0, so one zero term proves nothing) or the power underflows.
 */
function tail(id: TaylorId, a: number, n: number, h: number, s: number): number {
  const c = tailCoeffs(id, a);
  let sum = 0;
  let prev = Infinity;
  let p = h ** (n + 1 - s);
  for (let k = n + 1; k <= TAIL_MAX; k++) {
    const t = c[k] * p;
    sum += t;
    if (Math.abs(t) + Math.abs(prev) <= 1e-18 * Math.abs(sum) || p === 0) break;
    prev = t;
    p *= h;
  }
  return sum;
}

/** f − Tₙ is computed by the tail (no cancellation) where the tail converges fast */
const useTail = (id: TaylorId, a: number, h: number) => Math.abs(h) <= 0.6 * PRESETS[id].radius(a);

/**
 * Rₙ(x) = f(x) − Tₙ(x). Inside 0.6 of the radius of convergence, the tail Σ_{k>n} c_k (x − a)^k; elsewhere
 * f(x) − Tₙ(x) directly.
 */
export function remainder(id: TaylorId, a: number, n: number, x: number): number {
  if (!inDomain(id, x)) return NaN;
  const h = x - a;
  if (h === 0) return 0;
  return useTail(id, a, h) ? tail(id, a, n, h, 0) : PRESETS[id].f(x) - taylorAt(id, a, n, x);
}

/** |f(x) − Tₙ(x)| */
export const trueError = (id: TaylorId, a: number, n: number, x: number): number => Math.abs(remainder(id, a, n, x));

/**
 * The Peano ratio Rₙ(x)/(x − a)ⁿ (משפט 6.4.4 says it tends to 0 as x → a). Inside the radius it is the tail divided
 * term by term, Σ_{k>n} c_k (x − a)^{k−n}, which neither underflows nor cancels near a.
 */
export function peanoRatio(id: TaylorId, a: number, n: number, x: number): number {
  const h = x - a;
  if (h === 0 || !inDomain(id, x)) return NaN;
  return useTail(id, a, h) ? tail(id, a, n, h, n) : (PRESETS[id].f(x) - taylorAt(id, a, n, x)) / h ** n;
}

/** M for the interval between a and x, or null when the preset has no bound */
export const boundM = (id: TaylorId, a: number, n: number, x: number): number | null => {
  const M = PRESETS[id].M;
  return M ? M(n, a, x) : null;
};

/** The Lagrange bound M·|x − a|^{n+1}/(n + 1)! (מסקנה 6.5.2), or null */
export function lagrangeBound(id: TaylorId, a: number, n: number, x: number): number | null {
  const M = boundM(id, a, n, x);
  if (M === null) return null;
  return (M * Math.abs(x - a) ** (n + 1)) / factorial(n + 1);
}

/** The smallest n ≤ nMax whose Lagrange bound at x is strictly below tol, or null (no bound, or none up to nMax). */
export function smallestN(id: TaylorId, a: number, x: number, tol: number, nMax = 40): number | null {
  if (!PRESETS[id].M) return null;
  for (let n = 0; n <= nMax; n++) {
    const b = lagrangeBound(id, a, n, x);
    if (b !== null && b < tol) return n;
  }
  return null;
}

/** max |f − Tₙ| over a uniform grid of [L, R] ∩ domain: evidence, exact only at the grid points */
export function maxErrorOn(id: TaylorId, a: number, n: number, L: number, R: number, samples = 4001): { max: number; at: number } {
  let max = 0;
  let at = L;
  for (let i = 0; i < samples; i++) {
    const x = L + ((R - L) * i) / (samples - 1);
    if (!inDomain(id, x)) continue;
    const e = trueError(id, a, n, x);
    if (e > max) [max, at] = [e, x];
  }
  return { max, at };
}

/** The smallest n ≤ nMax with max_{[L, R]} |f − Tₙ| < tol on the grid, or null */
export function smallestUniformN(id: TaylorId, a: number, L: number, R: number, tol: number, nMax = 30): number | null {
  for (let n = 0; n <= nMax; n++) if (maxErrorOn(id, a, n, L, R).max < tol) return n;
  return null;
}

/** match-sin's target, recomputed: the smallest n with max_{[−π, π]} |sin − Tₙ| < 0.01 (see the header) */
export const MATCH_SIN_N = 9;

/**
 * A rational coefficient as the fraction p/q with q ≤ 10¹⁰ (continued fractions, accepted when |c − p/q| ≤ 1e-12·|c|),
 * otherwise null. Doubles cannot tell an irrational number from a fraction with a large denominator, so this is only
 * called for coefficients the preset knows are rational (`coefText` handles eᵃ and ln 2 itself).
 */
export function asFraction(c: number): { p: number; q: number } | null {
  if (c === 0) return { p: 0, q: 1 };
  if (!Number.isFinite(c)) return null;
  const sign = Math.sign(c);
  const x = Math.abs(c);
  let [h0, h1, k0, k1] = [0, 1, 1, 0];
  let r = x;
  for (let i = 0; i < 40; i++) {
    const ai = Math.floor(r);
    [h0, h1] = [h1, ai * h1 + h0];
    [k0, k1] = [k1, ai * k1 + k0];
    if (k1 > 1e10) return null;
    if (Math.abs(x - h1 / k1) <= 1e-12 * x) return { p: sign * h1, q: k1 };
    const frac = r - ai;
    if (frac < 1e-15) break;
    r = 1 / frac;
  }
  return null;
}

/** a number for a readout: typographic minus, at most `d` decimals, no "−0" */
export function decimal(v: number, d = 6): string {
  const t = Number(v.toFixed(d)).toString();
  return t === '-0' || t === '0' ? '0' : t.replace(/^-/, '−');
}

/**
 * The coefficient c_k around a, written exactly: a fraction ('−1/64', '1/24'), or for the irrational ones e/k!
 * ('e/6', '1/(2e)') and ln 2. A coefficient that is not known to be rational and has no exact form is a decimal.
 */
export function coefText(id: TaylorId, a: number, k: number): string {
  const c = coefficients(id, a, k)[k];
  if (id === 'exp' && a !== 0) {
    const f = factorial(k);
    if (a === 1) return f === 1 ? 'e' : `e/${f}`;
    if (a === -1) return f === 1 ? '1/e' : `1/(${f}e)`;
    return decimal(c);
  }
  if (id === 'ln1p' && a !== 0 && k === 0) return a === 1 ? 'ln 2' : decimal(c);
  const q = asFraction(c);
  if (!q) return decimal(c);
  const p = q.p < 0 ? `−${-q.p}` : String(q.p);
  return q.q === 1 ? p : `${p}/${q.q}`;
}
