/**
 * MODEL SPECIFICATION
 *
 * System:        the real power aˣ of lesson 1.7 (aˣ = sup{aʳ : r ∈ ℚ, r ≤ x} for a > 1), its logarithm, and
 *                the "one to the power infinity" sequences (1 + x/n)ⁿ and (1 + a/n)^{bn} of lesson 4.6.
 * Dynamics:      none.
 * Boundary:      a rational power a^{p/q} is computed without exp or log: the q-th root by bisection (the
 *                proof of 1.7.2 run to 1e-15), then an integer power by repeated squaring. The sup that
 *                defines aˣ is approached through the finitely many fractions p/q with q ≤ Q: a lower estimate
 *                of aˣ, evidence, never the sup itself. (1 + x/n)ⁿ is computed by repeated squaring, again
 *                without exp. Math.exp, Math.log and Math.pow appear only (1) as the reference value a test
 *                compares a claim with, and (2) where the figure draws a curve or the 1^∞ sequence with a
 *                non-integer exponent bn.
 * Ignored:       exact arithmetic: double precision throughout. A rational power carries a relative error of
 *                order q·1e-15; (1 + x/n)ⁿ for n near 10⁷ loses about 7 digits to the rounding of 1 + x/n.
 * Valid when:    a > 0, q ≤ 10⁴, |p| ≤ 10⁴, n ≤ 10⁶ for the compound sequence (the tests stay there).
 * Failure modes: a gap aˣ − (best lower estimate) that looks small on the window says nothing about the sup
 *                (the lesson's 4.6.1 is the proof); a sequence that looks increasing up to N may turn
 *                (the lesson proves 4.6.8 instead); 1 + a/n ≤ 0 for n ≤ −a, where (1 + a/n)^{bn} is undefined
 *                and `oneInf` returns NaN.
 */

/** bⁿ for an integer n, by repeated squaring (no exp, no log). b⁰ = 1, b⁻ⁿ = 1/bⁿ. */
export function intPow(b: number, n: number): number {
  if (!Number.isInteger(n)) throw new Error(`intPow: ${n} is not an integer`);
  let e = Math.abs(n);
  let base = b;
  let out = 1;
  while (e > 0) {
    if (e & 1) out *= base;
    base *= base;
    e = Math.floor(e / 2);
  }
  return n < 0 ? 1 / out : out;
}

/** The q-th root of a ≥ 0 (q ∈ ℕ), by bisection on [0, max(1, a)]: the sup of {t ≥ 0 : t^q < a} of 1.7.2. */
export function nthRoot(a: number, q: number): number {
  if (!(a >= 0) || !Number.isInteger(q) || q < 1) throw new Error(`nthRoot: bad input (${a}, ${q})`);
  if (q === 1 || a === 0 || a === 1) return a;
  let lo = 0;
  let hi = Math.max(1, a);
  for (let i = 0; i < 200 && hi - lo > 1e-16 * hi; i++) {
    const m = (lo + hi) / 2;
    if (intPow(m, q) < a) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}

/** a^{p/q} = (q-th root of a)^p (definition 1.7.6), a > 0, p ∈ ℤ, q ∈ ℕ. */
export const ratPow = (a: number, p: number, q: number): number => intPow(nthRoot(a, q), p);

export function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

export interface Fraction {
  p: number;
  q: number;
  /** p/q as a double */
  r: number;
}

/** Every reduced fraction p/q in [lo, hi] with 1 ≤ q ≤ Q, sorted by value. */
export function fractionsIn(lo: number, hi: number, Q: number): Fraction[] {
  const out: Fraction[] = [];
  for (let q = 1; q <= Q; q++) {
    for (let p = Math.ceil(lo * q - 1e-12); p <= Math.floor(hi * q + 1e-12); p++) {
      if (gcd(p, q) !== 1) continue;
      const r = p / q;
      if (r < lo - 1e-15 || r > hi + 1e-15) continue;
      out.push({ p, q, r });
    }
  }
  return out.sort((u, v) => u.r - v.r);
}

/** The largest fraction p/q ≤ x with q ≤ Q (within x − 1 < p/q ≤ x): the best lower estimate of aˣ for a > 1. */
export function bestBelow(x: number, Q: number): Fraction {
  const fs = fractionsIn(x - 1, x, Q).filter((f) => f.r <= x);
  return fs[fs.length - 1];
}

/** max{ a^{p/q} : p/q ≤ x, q ≤ Q } for a > 1: the window's lower estimate of the sup that defines aˣ. */
export function supFromBelow(a: number, x: number, Q: number): { f: Fraction; value: number } {
  if (!(a > 1)) throw new Error('supFromBelow: a > 1');
  const f = bestBelow(x, Q);
  return { f, value: ratPow(a, f.p, f.q) };
}

/** (1 + x/n)ⁿ for n ∈ ℕ, by repeated squaring (no exp). An integer power is defined for any base sign. */
export const compound = (x: number, n: number): number => intPow(1 + x / n, n);

/** (1 + a/n)^{bn}, defined when 1 + a/n > 0 (the base of a real power is positive, 1.7.11). NaN otherwise. */
export function oneInf(a: number, b: number, n: number): number {
  const base = 1 + a / n;
  if (!(base > 0)) return NaN;
  const e = b * n;
  return Number.isInteger(e) ? intPow(base, e) : Math.pow(base, e);
}

/** The smallest n ∈ ℕ with 1 + a/n > 0: from there on the sequence (1 + a/n)^{bn} is defined. */
export const firstDefined = (a: number): number => (a >= 0 ? 1 : Math.floor(-a) + 1);

/** log_a y = ln y / ln a (4.6.5 (ד)), for the figure's readouts; a > 0, a ≠ 1, y > 0. */
export const logBase = (a: number, y: number): number => Math.log(y) / Math.log(a);

/**
 * The value t with a^t = y, by bisection on the increasing (a > 1) or decreasing (0 < a < 1) function t ↦ aᵗ,
 * starting from the bracket [−n, n] of the proof of 4.6.3 (aⁿ > y > a⁻ⁿ for a > 1). The constructive face of
 * "the image of aˣ is (0, ∞)".
 */
export function logByBisection(a: number, y: number, tol = 1e-13): number {
  const g = (t: number) => Math.pow(a, t) - y;
  const up = a > 1;
  let n = 1;
  while ((up ? g(n) <= 0 || g(-n) >= 0 : g(n) >= 0 || g(-n) <= 0) && n < 1100) n *= 2;
  let lo = -n;
  let hi = n;
  while (hi - lo > tol) {
    const m = (lo + hi) / 2;
    if ((g(m) < 0) === up) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}

/** The first n ≥ n0 (≤ N) at which (1 + x/n)ⁿ fails to increase, or null: evidence for 4.6.8's monotonicity remark. */
export function firstDecrease(x: number, n0: number, N: number): number | null {
  let prev = compound(x, n0);
  for (let n = n0 + 1; n <= N; n++) {
    const v = compound(x, n);
    if (!(v > prev)) return n;
    prev = v;
  }
  return null;
}

/* ----------------------------------------------------------------------------------- figure data */

export type BaseId = '2' | 'e' | '3' | 'half' | '1';

/** Bases offered by the figure, with the label drawn on its chips (LRI … PDI keeps math LTR in RTL text). */
export const BASES: Record<BaseId, { a: number; name: string }> = {
  '2': { a: 2, name: '⁦a = 2⁩' },
  e: { a: Math.E, name: '⁦a = e⁩' },
  '3': { a: 3, name: '⁦a = 3⁩' },
  half: { a: 0.5, name: '⁦a = 1/2⁩' },
  '1': { a: 1, name: '⁦a = 1⁩' },
};

/** The task targets of fig-4-6a/b, recomputed here and in the tests. */
export const TARGETS = {
  /** 2^{√2} */
  supValue: Math.pow(2, Math.SQRT2),
  /** log₂ 3 */
  log2of3: Math.log(3) / Math.LN2,
};
