/** The bookkeeping behind lesson 3.2's figure (FunctionZoo) and its worked numbers, filed by accuracy category. */

import { describe, expect, it } from 'vitest';
import { bisect, relativeError } from '~/math/analysis';
import {
  angleTaskMet,
  arcsinOfSin,
  circleAreas,
  countInWindow,
  divideLinear,
  familyPoint,
  firstIndexBelow,
  gcd,
  indicesInWindow,
  irrationalWitness,
  lowestTerms,
  polyEval,
  rationalWitness,
  riemannAt,
  riemannAtLeast,
  riemannCount,
  riemannPoints,
  sinRecipSamples,
  type Family,
} from '~/math/zoo';

const PI = Math.PI;

describe('exact counts by formula (3.2.16): the special points of sin(1/x)', () => {
  it('in (1/(100π), 1/π) sin(1/x) is 0 at 98 points, 1 at 49 and −1 at 50 (worked example 6)', () => {
    const a = 1 / (100 * PI);
    const b = 1 / PI;
    expect(countInWindow('zero', a, b)).toBe(98);
    expect(indicesInWindow('zero', a, b)).toEqual([2, 99]);
    expect(countInWindow('one', a, b)).toBe(49);
    expect(indicesInWindow('one', a, b)).toEqual([1, 49]);
    expect(countInWindow('minusOne', a, b)).toBe(50);
    expect(indicesInWindow('minusOne', a, b)).toEqual([0, 49]);
  });

  it('the formula count agrees with a brute-force scan of the indices on many windows', () => {
    const fams: Family[] = ['zero', 'one', 'minusOne'];
    for (const b of [1, 0.5, 0.3183, 0.1, 0.05, 0.01, 0.003]) {
      for (const a of [b / 2, b / 7, b / 50]) {
        for (const f of fams) {
          let brute = 0;
          for (let n = 0; n < 200_000; n++) {
            if (f === 'zero' && n === 0) continue;
            const x = familyPoint(f, n);
            if (x > a && x < b) brute++;
          }
          expect(countInWindow(f, a, b)).toBe(brute);
        }
      }
    }
  });

  it('every point from firstIndexBelow on lies below δ, and the one before does not: 1/(nπ) < 0.01 exactly for n ≥ 32', () => {
    expect(firstIndexBelow('zero', 0.01)).toBe(32);
    expect(familyPoint('zero', 31)).toBeGreaterThan(0.01);
    for (const d of [1, 0.2, 0.01, 1e-3, 1e-5]) {
      for (const f of ['zero', 'one', 'minusOne'] as Family[]) {
        const n = firstIndexBelow(f, d);
        expect(familyPoint(f, n)).toBeLessThan(d);
        if (n > (f === 'zero' ? 1 : 0)) expect(familyPoint(f, n - 1)).toBeGreaterThanOrEqual(d);
      }
    }
  });

  it('the families carry the values 0, 1, −1 (to rounding: sin of a large argument loses digits)', () => {
    for (let n = 1; n < 50; n++) expect(Math.abs(Math.sin(1 / familyPoint('zero', n)))).toBeLessThan(1e-12);
    for (let k = 0; k < 50; k++) {
      expect(relativeError(Math.sin(1 / familyPoint('one', k)), 1)).toBeLessThan(1e-12);
      expect(relativeError(Math.sin(1 / familyPoint('minusOne', k)), -1)).toBeLessThan(1e-12);
    }
  });
});

describe('exact counts in integers (3.2.15): Riemann’s function on [0, 1]', () => {
  it('R(6/8) = 1/4, R(0.5) = 1/2, R(0) = 1, R(7/20) = 1/20, R(4/10) = 1/5 (lowest terms first)', () => {
    expect(riemannAt(6, 8)).toBe(1 / 4);
    expect(riemannAt(1, 2)).toBe(1 / 2);
    expect(riemannAt(0, 1)).toBe(1);
    expect(riemannAt(0, 5)).toBe(1);
    expect(riemannAt(7, 20)).toBe(1 / 20);
    expect(riemannAt(4, 10)).toBe(1 / 5);
    expect(riemannAt(-3, 2)).toBe(1 / 2);
    expect(lowestTerms(6, 8)).toEqual([3, 4]);
  });

  it('exactly 5 points have R ≥ ε for ε = 0.26 … 0.33: 0, 1, 1/2, 1/3, 2/3; ε = 1/4 gives 7', () => {
    for (let k = 26; k <= 33; k++) expect(riemannCount(k)).toBe(5);
    expect(riemannCount(25)).toBe(7);
    expect(riemannCount(34)).toBe(3);
    expect(riemannAtLeast(30)).toEqual([
      [0, 1],
      [1, 1],
      [1, 2],
      [1, 3],
      [2, 3],
    ]);
  });

  it('the count is 2 + φ(2) + … + φ(Q) with Q = ⌊1/ε⌋, and agrees with a scan of all fractions p/q, q ≤ 100', () => {
    const phi = (q: number) => Array.from({ length: q }, (_, p) => p).filter((p) => gcd(p, q) === 1).length;
    for (let k = 1; k <= 100; k++) {
      const Q = Math.floor(100 / k);
      let s = 2;
      for (let q = 2; q <= Q; q++) s += phi(q);
      expect(riemannCount(k)).toBe(s);
      // brute force: every p/q in [0, 1], q ≤ 100, reduced, with R ≥ k/100 (integers: k·q ≤ 100)
      const seen = new Set<string>();
      for (let q = 1; q <= 100; q++)
        for (let p = 0; p <= q; p++) {
          const [pp, qq] = lowestTerms(p, q);
          if (k * qq <= 100) seen.add(`${pp}/${qq}`);
        }
      expect(seen.size).toBe(riemannCount(k));
    }
    expect(riemannPoints(4).length).toBe(7);
  });
});

describe('exact identities (3.2.2, 3.2.11)', () => {
  it('x³ − 2x² − 5x + 6 = (x − 1)(x² − x − 6), and its roots are 1, −2, 3 (worked example 1)', () => {
    const p = [6, -5, -2, 1];
    expect(divideLinear(p, 1)).toEqual({ q: [-6, -1, 1], r: 0 });
    for (const r of [1, -2, 3]) expect(polyEval(p, r)).toBe(0);
    expect(divideLinear([-6, -1, 1], 3)).toEqual({ q: [2, 1], r: 0 });
  });

  it('the remainder of division by x − a is p(a), for many polynomials and points', () => {
    const polys = [
      [1, 0, 1],
      [0, 1, 0, 1],
      [6, -5, -2, 1],
      [-7, 3, 0, 0, 2],
    ];
    for (const p of polys)
      for (const a of [-3, -1, 0, 0.5, 2, 5]) {
        const { q, r } = divideLinear(p, a);
        expect(r).toBeCloseTo(polyEval(p, a), 10);
        for (const x of [-2, 0.3, 4]) expect(polyEval(p, x)).toBeCloseTo((x - a) * polyEval(q, x) + r, 9);
      }
  });

  it('arcsin(sin x): 3 → π − 3, 10 → 3π − 10, 5π/6 → π/6, and the reduction agrees with Math.asin', () => {
    expect(relativeError(arcsinOfSin(3), PI - 3)).toBeLessThan(1e-12);
    expect(relativeError(arcsinOfSin(10), 3 * PI - 10)).toBeLessThan(1e-12);
    expect(relativeError(arcsinOfSin((5 * PI) / 6), PI / 6)).toBeLessThan(1e-12);
    for (let x = -20; x <= 20; x += 0.37) expect(arcsinOfSin(x)).toBeCloseTo(Math.asin(Math.sin(x)), 9);
  });

  it('sin a = 3/5 in (π/2, π): cos a = −4/5, sin 2a = −24/25, cos 2a = 7/25 (worked example 2)', () => {
    const a = PI - Math.asin(3 / 5);
    expect(relativeError(Math.cos(a), -4 / 5)).toBeLessThan(1e-12);
    expect(relativeError(Math.sin(2 * a), -24 / 25)).toBeLessThan(1e-12);
    expect(relativeError(Math.cos(2 * a), 7 / 25)).toBeLessThan(1e-12);
  });
});

describe('analytic inequalities, probed (3.2.7, 3.2.8): evidence for what the lesson proves', () => {
  it('sin x/2 < x/2 < tan x/2 on a grid of (0, π/2), and no comparison outside it', () => {
    for (let x = 0.001; x < PI / 2; x += 0.001) {
      const A = circleAreas(x)!;
      expect(A.tri).toBeLessThan(A.sector);
      expect(A.sector).toBeLessThan(A.outer);
    }
    expect(circleAreas(0)).toBeNull();
    expect(circleAreas(PI / 2)).toBeNull();
    expect(circleAreas(-0.5)).toBeNull();
  });

  it('the circle task needs tan x − x > 0.5: first met just above x ≈ 0.97502', () => {
    const x0 = bisect((x) => Math.tan(x) - x - 0.5, 0.5, 1.5);
    expect(x0).toBeCloseTo(0.97502, 5);
    expect(angleTaskMet(0.97)).toBe(false);
    expect(angleTaskMet(0.98)).toBe(true);
    expect(angleTaskMet(1.6)).toBe(false);
  });

  it('|sin x| ≤ |x| and 0 ≤ 1 − cos x ≤ x²/2 on a grid of [−20, 20]; cos x < sin x / x < 1 for 0 < |x| < π/2', () => {
    for (let x = -20; x <= 20; x += 0.013) {
      expect(Math.abs(Math.sin(x))).toBeLessThanOrEqual(Math.abs(x));
      expect(1 - Math.cos(x)).toBeGreaterThanOrEqual(0);
      expect(1 - Math.cos(x)).toBeLessThanOrEqual((x * x) / 2 + 1e-15);
      if (x !== 0 && Math.abs(x) < PI / 2) {
        expect(Math.cos(x)).toBeLessThan(Math.sin(x) / x);
        expect(Math.sin(x) / x).toBeLessThan(1);
      }
    }
  });
});

describe('density witnesses (1.6.7, 1.6.9) for the Dirichlet tab', () => {
  it('the rational m/n and the irrational m′/n′ + √2 lie in every window, down to width 10⁻⁶', () => {
    for (const c of [0.3, 1 / Math.SQRT2, -2.5]) {
      for (const w of [1, 0.1, 0.01, 1e-3, 1e-4, 1e-5, 1e-6]) {
        const a = c - w / 2;
        const b = c + w / 2;
        const { m, n } = rationalWitness(a, b);
        expect(m / n).toBeGreaterThan(a);
        expect(m / n).toBeLessThan(b);
        const ir = irrationalWitness(a, b);
        expect(ir.value).toBeGreaterThan(a);
        expect(ir.value).toBeLessThan(b);
      }
    }
  });

  it('on (0.31, 0.36) the construction of 1.6.7 gives 7/21, as lesson 1.6 computes', () => {
    expect(rationalWitness(0.31, 0.36)).toEqual({ m: 7, n: 21 });
  });
});

describe('drawing samples of sin(1/x) (sampling only for the picture)', () => {
  it('samples stop where neighbouring zeros come closer than 3 px, and the whole window smears at δ = 0.001', () => {
    const wide = sinRecipSamples('sin', 1, 400);
    expect(wide.pts.length).toBeGreaterThan(100);
    expect(wide.smearBelow).toBeCloseTo(Math.sqrt(3 / (PI * 400)), 12);
    expect(wide.pts.every(([x]) => x >= wide.smearBelow - 1e-15 && x <= 1 + 1e-15)).toBe(true);
    const narrow = sinRecipSamples('sin', 0.001, 400 / 0.001);
    expect(narrow.pts.length).toBe(0);
    expect(narrow.smearBelow).toBe(0.001);
    const xs = sinRecipSamples('xsin', 0.5, 800);
    expect(xs.pts.every(([x, y]) => Math.abs(y) <= Math.abs(x) + 1e-15)).toBe(true);
  });
});
