/**
 * The exponential and the logarithm behind lesson 4.6's figure, filed by accuracy category. Math.exp, Math.log
 * and Math.pow appear only as reference values; every claim is computed from roots and integer powers.
 */

import { describe, expect, it } from 'vitest';
import {
  TARGETS,
  bestBelow,
  compound,
  firstDecrease,
  fractionsIn,
  intPow,
  logByBisection,
  nthRoot,
  oneInf,
  ratPow,
  supFromBelow,
} from '~/math/explog';
import { bisect, relativeError } from '~/math/analysis';

describe('exact identities', () => {
  it('integer and rational powers: 2¹⁰ = 1024, 8^(−2/3) = 1/4, 4^(3/2) = 8, (2^(1/q))^q = 2', () => {
    expect(intPow(2, 10)).toBe(1024);
    expect(intPow(2, -3)).toBe(0.125);
    expect(intPow(-3, 3)).toBe(-27);
    expect(relativeError(ratPow(8, -2, 3), 0.25)).toBeLessThan(1e-14);
    expect(relativeError(ratPow(4, 3, 2), 8)).toBeLessThan(1e-14);
    for (const q of [2, 3, 7, 29]) expect(relativeError(intPow(nthRoot(2, q), q), 2)).toBeLessThan(1e-13);
  });

  it('a rational power does not depend on the fraction (lemma 1.7.7): 2^(2/4) = 2^(1/2)', () => {
    expect(relativeError(ratPow(2, 2, 4), ratPow(2, 1, 2))).toBeLessThan(1e-14);
    expect(relativeError(ratPow(3, 6, 9), ratPow(3, 2, 3))).toBeLessThan(1e-14);
  });

  it('the law aʳaˢ = a^(r+s) and (aʳ)ˢ = a^(rs) hold for rational powers computed from roots', () => {
    expect(relativeError(ratPow(2, 1, 3) * ratPow(2, 1, 6), ratPow(2, 1, 2))).toBeLessThan(1e-13);
    expect(relativeError(ratPow(ratPow(5, 2, 3), 3, 4), ratPow(5, 1, 2))).toBeLessThan(1e-13);
  });

  it('the fractions with q ≤ 20 in (√2 − 1, √2] are reduced and sorted, and the best one below √2 is 24/17', () => {
    const fs = fractionsIn(Math.SQRT2 - 1, Math.SQRT2, 20);
    expect(fs.length).toBe(128);
    for (let i = 1; i < fs.length; i++) expect(fs[i].r).toBeGreaterThan(fs[i - 1].r);
    const b = bestBelow(Math.SQRT2, 20);
    expect([b.p, b.q]).toEqual([24, 17]);
    expect(bestBelow(Math.SQRT2, 16)).toMatchObject({ p: 7, q: 5 });
    expect(bestBelow(Math.SQRT2, 29)).toMatchObject({ p: 41, q: 29 });
  });

  it('(1 + 3/n)ⁿ ≥ 4 for every n ≤ 1000 (Bernoulli: ≥ 1 + 3), with equality at n = 1', () => {
    expect(compound(3, 1)).toBe(4);
    for (let n = 2; n <= 1000; n++) expect(compound(3, n)).toBeGreaterThan(4);
  });
});

describe('convergence (evidence on a window)', () => {
  it('the best rational power from below rises toward 2^√2 as Q grows and never passes it', () => {
    const target = Math.pow(2, Math.SQRT2);
    let prev = 0;
    for (const Q of [1, 5, 10, 17, 20, 40, 100, 300]) {
      const { value } = supFromBelow(2, Math.SQRT2, Q);
      expect(value).toBeLessThan(target);
      expect(value).toBeGreaterThanOrEqual(prev);
      prev = value;
    }
    // the task of fig-4-6a: with Q = 20 the best is within 0.01 (24/17, gap ≈ 0.00452); 7/5 is not (gap ≈ 0.0261)
    expect(target - supFromBelow(2, Math.SQRT2, 20).value).toBeCloseTo(0.00452, 5);
    expect(target - ratPow(2, 7, 5)).toBeCloseTo(0.026128, 5);
    expect(target - supFromBelow(2, Math.SQRT2, 300).value).toBeLessThan(1e-4);
    expect(relativeError(TARGETS.supValue, 2.665144142690225)).toBeLessThan(1e-14);
  });

  it('(1 + x/n)ⁿ increases in n for n > −x, n ≤ 3000 (x = −3, −1, 1, 2, 3)', () => {
    for (const x of [-3, -1, 1, 2, 3]) expect(firstDecrease(x, Math.max(1, Math.floor(-x) + 1), 3000)).toBeNull();
  });

  it('(1 + x/n)ⁿ approaches eˣ: relative error below 3x²/n at n = 10⁵ (the reference is Math.exp)', () => {
    for (const x of [-3, -1, 0.5, 1, 2, 3]) {
      const n = 100_000;
      expect(relativeError(compound(x, n), Math.exp(x))).toBeLessThan((3 * x * x) / n);
    }
  });

  it('(1 + a/n)^(bn) approaches e^(ab), and it is undefined while 1 + a/n ≤ 0', () => {
    expect(oneInf(-3, 1, 2)).toBeNaN();
    expect(oneInf(-3, 1, 3)).toBeNaN();
    expect(oneInf(-3, 1, 4)).toBeCloseTo(0.25 ** 4, 15);
    for (const [a, b] of [[2, 1], [1, 2], [4, 0.5], [-2, -1], [2, 3]]) {
      expect(relativeError(oneInf(a, b, 1e6), Math.exp(a * b))).toBeLessThan(1e-4);
    }
  });
});

describe('analytic limits and equations (recomputed numbers of the lesson and its bank)', () => {
  it('log₂ 3 = 1.58496…: bisection on 2ᵗ = 3 agrees with ln 3 / ln 2', () => {
    expect(logByBisection(2, 3)).toBeCloseTo(1.584962500721156, 12);
    expect(TARGETS.log2of3).toBeCloseTo(1.584962500721156, 14);
    expect(logByBisection(0.5, 3)).toBeCloseTo(-1.584962500721156, 12);
  });

  it('n(2^(1/n) − 1) → ln 2 = 0.693147…: within 1e-6 at n = 10⁶, from roots alone', () => {
    const n = 1_000_000;
    expect(Math.abs(n * (ratPow(2, 1, n) - 1) - Math.LN2)).toBeLessThan(1e-6);
    // and from above: the values at n = 10, 100, 1000 decrease toward ln 2
    const v = [10, 100, 1000].map((k) => k * (ratPow(2, 1, k) - 1));
    expect(v[0]).toBeGreaterThan(v[1]);
    expect(v[1]).toBeGreaterThan(v[2]);
    expect(v[2]).toBeGreaterThan(Math.LN2);
  });

  it('the bank numbers: (1 − 2/n)^(3n) → e⁻⁶ ≈ 0.0024788, (n/(n+1))ⁿ → 1/e ≈ 0.36788, ln(1 + 3x)/(2x) → 1.5', () => {
    expect(Math.abs(compound(-2, 1e6) ** 3 - 0.0024788)).toBeLessThan(1e-7);
    expect(Math.abs(1 / compound(1, 1e6) - 0.367879)).toBeLessThan(1e-6);
    expect(Math.abs(Math.log(1 + 3e-7) / 2e-7 - 1.5)).toBeLessThan(1e-5);
  });

  it('eˣ = 3 − x has its root at 0.79206… (bank: ≈ 0.7921)', () => {
    expect(bisect((x) => Math.exp(x) - 3 + x, 0, 1)).toBeCloseTo(0.792059968, 8);
  });

  it('the worked examples: (1 + 2/n)^(3n) → e⁶, (1 + sin x)^(1/x) → e, (cos x)^(1/x²) → e^(−1/2), e^π > π^e', () => {
    expect(relativeError(compound(2, 1e6) ** 3, Math.exp(6))).toBeLessThan(1e-5);
    expect(relativeError(Math.pow(1 + Math.sin(1e-6), 1e6), Math.E)).toBeLessThan(1e-5);
    expect(relativeError(Math.pow(Math.cos(1e-3), 1e6), Math.exp(-0.5))).toBeLessThan(1e-6);
    expect(Math.exp(Math.PI)).toBeGreaterThan(Math.pow(Math.PI, Math.E));
  });
});
