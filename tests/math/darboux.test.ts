/** The derivatives, signs and Darboux points behind lesson 5.7's figure, filed by accuracy category. */

import { describe, expect, it } from 'vitest';
import { centralDiff, gridExtrema, relativeError } from '~/math/analysis';
import { IDS, PRESETS, aux, darbouxPoint, endSlopes, exactC, signBetween, snapY, yRange } from '~/math/darboux';

describe('exact identities (the closed forms of f′ against an independent probe)', () => {
  it('every preset’s f′ agrees with a central difference of f away from 0 (relative error below 1e-6)', () => {
    let worst = 0;
    for (const id of IDS) {
      const P = PRESETS[id];
      const [lo, hi] = P.x;
      for (let i = 1; i < 40; i++) {
        const x = lo + ((hi - lo) * i) / 40;
        if (Math.abs(x) < 0.03) continue; // x2sin: the central difference cannot resolve sin(1/x) near 0
        const h = id === 'x2sin' ? 1e-7 : 1e-5;
        const err = Math.abs(P.df(x) - centralDiff(P.f, x, h)) / Math.max(1, Math.abs(P.df(x)));
        worst = Math.max(worst, err);
      }
    }
    expect(worst).toBeLessThan(1e-6);
  });

  it('x² sin(1/x): f′(0) = 0, because |f(h)/h| ≤ |h| (משפט 5.4.4)', () => {
    const P = PRESETS.x2sin;
    expect(P.df(0)).toBe(0);
    let worst = 0;
    for (const h of [1e-2, -1e-3, 1e-4, -1e-5, 1e-6]) worst = Math.max(worst, Math.abs(P.f(h) / h) / Math.abs(h));
    expect(worst).toBeLessThanOrEqual(1);
  });

  it('the Darboux intervals: f′(a), f′(b) are −12, 15 (x³ − 12x on [0, 3]), 0, 12 (x³ on [0, 2]), −1, 1 (x² sin(1/x) on [−1/(2π), 1/(3π)]), 0, 9/4', () => {
    const want: Record<string, [number, number]> = { cubic12: [-12, 15], cube: [0, 12], x2sin: [-1, 1], ineq: [0, 9 / 4] };
    for (const id of IDS) {
      const [da, db] = endSlopes(id);
      const [wa, wb] = want[id];
      expect(Math.abs(da - wa)).toBeLessThan(1e-12);
      expect(Math.abs(db - wb)).toBeLessThan(1e-12);
    }
  });

  it('x³ − 12x: f′ = 3(x − 2)(x + 2) vanishes exactly at ±2 and decreases on [−2, 2], of length 4 (Q-5.7-decreasing)', () => {
    expect(PRESETS.cubic12.df(2)).toBe(0);
    expect(PRESETS.cubic12.df(-2)).toBe(0);
    expect(signBetween('cubic12', -2, 2).sign).toBe('neg');
    expect(signBetween('cubic12', -4, -2).sign).toBe('pos');
    expect(signBetween('cubic12', 2, 4).sign).toBe('pos');
    expect(signBetween('cubic12', -3, 0.5).sign).toBe('mixed');
  });

  it('x³ and ln(1 + x) − x + x²/2: f′ ≥ 0 vanishing only at 0, so strictly increasing (טענה 5.7.2 (ב))', () => {
    expect(signBetween('cube', -2, 2)).toEqual({ sign: 'pos-isolated', sampled: false, zeros: [0] });
    expect(signBetween('cube', 0, 2).sign).toBe('pos');
    expect(signBetween('ineq', 0, 3).sign).toBe('pos');
    // the ranked proof Q-5.7-ineq-proof: g′(x) = 1/(1 + x) − 1 + x = x²/(1 + x)
    let worst = 0;
    for (let x = 0.05; x < 3; x += 0.05) worst = Math.max(worst, relativeError(1 / (1 + x) - 1 + x, PRESETS.ineq.df(x)));
    expect(worst).toBeLessThan(1e-12);
  });

  it('x² sin(1/x) changes the sign of f′ on every sampled interval around 0, and the verdict says it is a sample', () => {
    for (const r of [0.2, 0.05, 0.01]) expect(signBetween('x2sin', -r, r)).toMatchObject({ sign: 'mixed', sampled: true });
  });
});

describe('convergence of the Darboux point (evidence on a grid, never a proof)', () => {
  it('for 41 targets y in each preset, c lies inside (a, b), |f′(c) − y| < 1e-6, and g(c) is the grid minimum', () => {
    let worstResidual = 0;
    let worstGap = -Infinity;
    for (const id of IDS) {
      const [a, b] = PRESETS[id].ab;
      const [lo, hi] = yRange(id);
      for (let k = 1; k <= 41; k++) {
        const y = lo + ((hi - lo) * k) / 42;
        const p = darbouxPoint(id, y);
        expect(p.kind).toBe('min');
        expect(p.c > a && p.c < b).toBe(true);
        worstResidual = Math.max(worstResidual, Math.abs(p.dfc - y));
        const { min } = gridExtrema(aux(id, y).g, a, b, 20_001);
        worstGap = Math.max(worstGap, p.gc - min);
      }
    }
    expect(worstResidual).toBeLessThan(1e-6);
    expect(worstGap).toBeLessThanOrEqual(1e-12);
  });

  it('the root finder agrees with the closed forms c = √((12 + y)/3), √(y/3), (y + √(y² + 4y))/2', () => {
    let worst = 0;
    for (const id of ['cubic12', 'cube', 'ineq'] as const) {
      const [lo, hi] = yRange(id);
      for (let k = 1; k <= 21; k++) {
        const y = lo + ((hi - lo) * k) / 22;
        worst = Math.max(worst, relativeError(darbouxPoint(id, y).c, exactC(id, y)!));
      }
    }
    expect(worst).toBeLessThan(1e-8);
  });

  it('a target at the end of the range is moved strictly inside it', () => {
    for (const id of IDS) {
      const [lo, hi] = yRange(id);
      expect(snapY(id, lo)).toBeGreaterThan(lo);
      expect(snapY(id, hi + 5)).toBeLessThan(hi);
    }
  });
});

describe('the lesson’s claims, recomputed', () => {
  it('x + 2x² sin(1/x): f′(1/(2πk)) = −1 although f′(0) = 1 (worked example 5)', () => {
    const df = (x: number) => 1 + 4 * x * Math.sin(1 / x) - 2 * Math.cos(1 / x);
    let worst = 0;
    for (const k of [1, 2, 5, 10, 100]) worst = Math.max(worst, Math.abs(df(1 / (2 * Math.PI * k)) + 1));
    expect(worst).toBeLessThan(1e-9);
  });

  it('the inequalities of טענה 5.7.3 and example 3 hold on a grid of (0, 10] (evidence for the proofs)', () => {
    const gaps = [
      (x: number) => Math.log1p(x) - (x - (x * x) / 2),
      (x: number) => x - Math.sin(x),
      (x: number) => Math.atan(x) - x / (1 + x * x),
      (x: number) => Math.sin(x) - (x - x ** 3 / 6),
    ];
    let worst = Infinity;
    for (const gap of gaps) for (let i = 1; i <= 1000; i++) worst = Math.min(worst, gap(i / 100) / (i / 100) ** 5);
    expect(worst).toBeGreaterThan(0);
  });
});
