/**
 * MODEL SPECIFICATION
 *
 * System:        the functions lesson 4.2 meets: sin and cos on the unit circle (the three areas sin x/2 < x/2 <
 *                tan x/2 of theorem 4.2.7), f(x) = sin(1/x) and g(x) = x·sin(1/x) (proposition 4.2.16), Riemann's
 *                function R(p/q) = 1/q (definition 4.2.14, q the least denominator of lemma 1.3.14א), Dirichlet's
 *                function D (definition 4.2.12), and division of a polynomial by x − a (proposition 4.2.2).
 * Dynamics:      none: every quantity is a function of the figure's state (an angle, a window, a threshold).
 * Boundary:      the exact parts are exact. The special points of sin(1/x) are 1/(nπ) (value 0),
 *                1/(π/2 + 2πk) (value 1) and 1/(3π/2 + 2πk) (value −1); `countInWindow` counts them in a window by
 *                the formula (an integer interval), never from pixels. Riemann counts use integers only: the
 *                threshold ε is k/100 and 1/q ≥ k/100 ⇔ kq ≤ 100. Dirichlet witnesses are the rational m/n of
 *                theorem 1.6.7 (n > 1/(b − a), m = ⌊na⌋ + 1) and the irrational m'/n' + √2 of theorem 1.6.9.
 * Ignored:       sin, cos and tan are evaluated in doubles (Math.sin…), so the areas are probes of 4.2.7, not a proof of
 *                it; the lesson proves it from the accepted facts (ט1)–(ט8). The curve of sin(1/x) is sampled only
 *                where neighbouring zeros are at least `SMEAR_PX` pixels apart; nearer 0 the figure fills the band
 *                the values lie in (`sinRecipSamples().smearBelow`) and says so: no picture can show infinitely many
 *                oscillations.
 * Valid when:    windows 0 < a < b with b ≤ 10 and a ≥ 10⁻⁹ (the indices stay far below 2⁵³); Riemann thresholds
 *                k = 1 … 100; Dirichlet windows of width ≥ 10⁻⁹ inside [−10, 10].
 * Failure modes: a window endpoint that is itself a special point (e.g. b = 1/π) is excluded, as in the open window
 *                of the lesson; `countInWindow` decides the two border indices by computing the point the same way
 *                the endpoint was computed, so 1/(100π) is excluded from (1/(100π), 1/π) as it must be.
 */

/* ------------------------------------------------------------------ the unit circle (4.2.4, 4.2.7) */

/** The point (cos x, sin x) of definition 4.2.4. */
export const circlePoint = (x: number): [number, number] => [Math.cos(x), Math.sin(x)];

/**
 * The three areas of theorem 4.2.7 for 0 < x < π/2: the triangle OAB (A = (1, 0), B = (cos x, sin x)), the sector
 * OAB and the triangle OAC (C = (1, tan x)). Outside (0, π/2) the comparison is not drawn: null.
 */
export function circleAreas(x: number): { tri: number; sector: number; outer: number } | null {
  if (!(x > 0 && x < Math.PI / 2)) return null;
  return { tri: Math.sin(x) / 2, sector: x / 2, outer: Math.tan(x) / 2 };
}

/** The circle task: tan x − x > 0.5 at an angle of the first quadrant. */
export const ANGLE_GAP = 0.5;
export const angleTaskMet = (x: number) => x > 0 && x < Math.PI / 2 && Math.tan(x) - x > ANGLE_GAP;

/* ------------------------------------------------------------------ sin(1/x) (4.2.16) */

export type Family = 'zero' | 'one' | 'minusOne';

/** The first index of each family: zeros 1/(nπ) for n ≥ 1, the other two for k ≥ 0. */
export const FIRST_INDEX: Record<Family, number> = { zero: 1, one: 0, minusOne: 0 };

/** The n-th special point of a family (decreasing in n): where sin(1/x) is 0, 1 or −1. */
export function familyPoint(family: Family, n: number): number {
  if (family === 'zero') return 1 / (n * Math.PI);
  if (family === 'one') return 1 / (Math.PI / 2 + 2 * Math.PI * n);
  return 1 / ((3 * Math.PI) / 2 + 2 * Math.PI * n);
}

/** The value sin(1/x) takes on a family. */
export const FAMILY_VALUE: Record<Family, number> = { zero: 0, one: 1, minusOne: -1 };

/** The family's point as c + d·n in the variable t = 1/x. */
const lin = (family: Family): [number, number] =>
  family === 'zero' ? [0, Math.PI] : family === 'one' ? [Math.PI / 2, 2 * Math.PI] : [(3 * Math.PI) / 2, 2 * Math.PI];

/**
 * The smallest index whose point is < δ; every larger index gives a point < δ as well (the points decrease), so the
 * family has infinitely many points in (0, δ): all indices from this one on.
 */
export function firstIndexBelow(family: Family, delta: number): number {
  const [c, d] = lin(family);
  let n = Math.max(FIRST_INDEX[family], Math.floor((1 / delta - c) / d));
  while (n > FIRST_INDEX[family] && familyPoint(family, n - 1) < delta) n--;
  while (!(familyPoint(family, n) < delta)) n++;
  return n;
}

/** The indices of a family whose point lies in the open window (a, b), 0 < a < b: [first, last], or null if none. */
export function indicesInWindow(family: Family, a: number, b: number): [number, number] | null {
  const first = firstIndexBelow(family, b);
  const [c, d] = lin(family);
  // the last index whose point is still > a
  let last = Math.floor((1 / a - c) / d) + 1;
  while (last >= first && !(familyPoint(family, last) > a)) last--;
  while (familyPoint(family, last + 1) > a) last++;
  return last >= first ? [first, last] : null;
}

/** How many points of the family lie in (a, b): exact, from the formula. */
export function countInWindow(family: Family, a: number, b: number): number {
  const r = indicesInWindow(family, a, b);
  return r ? r[1] - r[0] + 1 : 0;
}

export type SinRecipFn = 'sin' | 'xsin';
export const sinRecip = (x: number) => Math.sin(1 / x);
export const xSinRecip = (x: number) => x * Math.sin(1 / x);

/** Neighbouring zeros closer than this many pixels are not drawn one by one. */
export const SMEAR_PX = 3;

/**
 * Samples of sin(1/x) (or x·sin(1/x)) on (smearBelow, xmax], where xmax > 0 and `pxPerUnit` is the horizontal scale.
 * The zeros near x are about πx² apart; below `smearBelow` that gap is under SMEAR_PX pixels, and the figure fills
 * the band of possible values instead of a curve. Samples are uniform in t = 1/x: 24 per half-oscillation.
 */
export function sinRecipSamples(fn: SinRecipFn, xmax: number, pxPerUnit: number): { pts: [number, number][]; smearBelow: number } {
  const smearBelow = Math.min(xmax, Math.sqrt(SMEAR_PX / (Math.PI * pxPerUnit)));
  const f = fn === 'sin' ? sinRecip : xSinRecip;
  const pts: [number, number][] = [];
  if (smearBelow >= xmax) return { pts, smearBelow };
  const t0 = 1 / xmax;
  const t1 = 1 / smearBelow;
  const step = Math.PI / 24;
  const n = Math.min(200_000, Math.ceil((t1 - t0) / step));
  for (let i = 0; i <= n; i++) {
    const t = t0 + ((t1 - t0) * i) / n;
    const x = 1 / t;
    pts.push([x, f(x)]);
  }
  return { pts, smearBelow };
}

/* ------------------------------------------------------------------ Riemann's function (4.2.14, 4.2.15) */

export function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

/** p/q (q ∈ ℕ) in lowest terms: the least denominator of lemma 1.3.14א and its numerator. */
export function lowestTerms(p: number, q: number): [number, number] {
  const g = gcd(p, q) || 1;
  return [p / g, q / g];
}

/** R(p/q) for integers p and q ≥ 1, by definition 4.2.14: 1 over the least denominator. */
export const riemannAt = (p: number, q: number): number => 1 / lowestTerms(p, q)[1];

/** The rational points of [0, 1] with least denominator q ≤ Q, as [p, q] in lowest terms, sorted by q then p. */
export function riemannPoints(Q: number): [number, number][] {
  const out: [number, number][] = [];
  for (let q = 1; q <= Q; q++) for (let p = 0; p <= q; p++) if (gcd(p, q) === 1) out.push([p, q]);
  return out;
}

/** The threshold ε = k/100 of the figure (k = 1 … 100). */
export const epsOf = (k: number) => k / 100;

/** The points x of [0, 1] with R(x) ≥ k/100, i.e. least denominator q with kq ≤ 100: exact, in integers. */
export function riemannAtLeast(k: number): [number, number][] {
  return riemannPoints(Math.floor(100 / k));
}

/** How many points of [0, 1] have R(x) ≥ k/100 (4.2.15 (ב) says it is finite; here is the number). */
export const riemannCount = (k: number) => riemannAtLeast(k).length;

/* ------------------------------------------------------------------ Dirichlet's function (4.2.12, 4.2.13) */

/** The rational of theorem 1.6.7 in (a, b): n the first natural > 1/(b − a), m = ⌊na⌋ + 1. Returned unreduced. */
export function rationalWitness(a: number, b: number): { m: number; n: number } {
  const n = Math.floor(1 / (b - a)) + 1;
  return { m: Math.floor(n * a) + 1, n };
}

/** The irrational of theorem 1.6.9 in (a, b): m/n + √2 with m/n the rational of 1.6.7 in (a − √2, b − √2). */
export function irrationalWitness(a: number, b: number): { m: number; n: number; value: number } {
  const { m, n } = rationalWitness(a - Math.SQRT2, b - Math.SQRT2);
  return { m, n, value: m / n + Math.SQRT2 };
}

/* ------------------------------------------------------------------ polynomials (4.2.2) */

/** p(x) for coefficients [a₀, a₁, …, aₙ] (Horner). */
export function polyEval(c: number[], x: number): number {
  let v = 0;
  for (let k = c.length - 1; k >= 0; k--) v = v * x + c[k];
  return v;
}

/**
 * Division by x − a (proposition 4.2.2): p(x) = (x − a)·q(x) + r with r = p(a). Returns the coefficients of q
 * (degree one less) and r. Synthetic division, exact for integer data.
 */
export function divideLinear(c: number[], a: number): { q: number[]; r: number } {
  const n = c.length - 1;
  const q = new Array<number>(Math.max(0, n)).fill(0);
  let carry = 0;
  for (let k = n; k >= 1; k--) {
    carry = c[k] + carry * a;
    q[k - 1] = carry;
  }
  return { q, r: c[0] + carry * a };
}

/* ------------------------------------------------------------------ inverse functions (4.2.11) */

/**
 * arcsin(sin x) by the reduction the lesson proves: shift x by a multiple of 2π into [−π/2, 3π/2]; there the value is
 * x on [−π/2, π/2] and π − x on [π/2, 3π/2].
 */
export function arcsinOfSin(x: number): number {
  const k = Math.floor((x + Math.PI / 2) / (2 * Math.PI));
  const y = x - 2 * Math.PI * k;
  return y <= Math.PI / 2 ? y : Math.PI - y;
}
