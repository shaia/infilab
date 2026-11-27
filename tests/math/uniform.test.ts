/**
 * The bookkeeping behind UniformDelta (lesson 6.2), filed by accuracy category: the closed forms of δ(x₀) against a
 * brute-force search, the exact infimum of δ(x₀) over the domain against a grid, the bad pairs of the non-uniformly
 * continuous presets, and the numbers the lesson and its bank quote. Every number is computed here, never copied.
 *
 * Why each infimum is the one `infDelta` returns (the proofs behind the closed forms):
 * - x² on [0, R], ε ≤ R²: for x₀ ≤ √(R² − ε) the nearest bad point is √(x₀² + ε) (the left one, when it exists, is
 *   farther: x₀ − √(x₀² − ε) ≥ √(x₀² + ε) − x₀ by concavity of √), and √(x₀² + ε) − x₀ decreases in x₀; for larger
 *   x₀ only the left point remains and x₀ − √(x₀² − ε) also decreases. Both reach R − √(R² − ε).
 * - √x on [0, 4], ε ≤ 1: δ(x₀) = 2ε√x₀ + ε² for √x₀ < ε and 2ε√x₀ − ε² for √x₀ ≥ ε; both are ≥ ε², with equality at
 *   x₀ = 0 and x₀ = ε².
 * - sin on [0, 2π]: the y-distance between two values of sin that differ by ε is at least the increment of arcsin over an
 *   interval of length ε, smallest for the interval [−ε/2, ε/2]: 2·arcsin(ε/2), reached at x₀ = π − arcsin(ε/2).
 * - 1/x and sin(1/x) on (0, 1]: δ(x₀) ≤ εx₀²/(1 + εx₀) resp. ≤ x₀ (every interval (0, x₀) holds a full period of
 *   sin(1/x)), so the infimum is 0, and δ(x₀) > 0 at each x₀: not attained.
 */

import { describe, expect, it } from 'vitest';
import { relativeError } from '~/math/analysis';
import {
  DELTA_MAX_INDEX,
  EPS_LADDER,
  PRESETS,
  bruteDelta,
  commonDeltaWorks,
  deltaAt,
  deltaCurve,
  deltaOfIndex,
  indexOfDelta,
  infDelta,
  pairInfo,
  type UdId,
} from '~/math/uniform';

const IDS: UdId[] = ['sq1', 'sqR', 'recip', 'sqrt', 'sinrecip', 'sin'];
const STEPS = 20_000;

describe('exact identities: the closed forms of δ(x₀) agree with a brute-force search', () => {
  it('every preset, every ε of the ladder, 9 points x₀: brute force is at most one grid step above the closed form', () => {
    let worst = 0;
    let where = '';
    for (const id of IDS) {
      const R = id === 'sqR' ? 3 : 1;
      const p = PRESETS[id];
      const step = (p.hi(R) - p.lo) / STEPS;
      const [a, b] = p.x0Range(R);
      for (const eps of EPS_LADDER) {
        for (let k = 0; k <= 8; k++) {
          const x0 = a + ((b - a) * k) / 8;
          const exact = deltaAt(id, eps, x0, R).delta;
          const brute = bruteDelta(id, eps, x0, R, STEPS);
          if (exact === Infinity && brute === Infinity) continue;
          // the grid finds a bad point no nearer than the true one, and at most one step farther
          const miss = exact > brute + 1e-12 ? Infinity : (brute - exact) / step;
          if (miss > worst) [worst, where] = [miss, `${id} ε=${eps} x₀=${x0}`];
        }
      }
    }
    expect(worst, where).toBeLessThanOrEqual(1.01);
  });

  it('x² at x₀ ≥ 0 away from the right end: δ(x₀) = √(x₀² + ε) − x₀ (the spine formula)', () => {
    for (const eps of EPS_LADDER) {
      for (const x0 of [0, 0.5, 1, 2]) {
        expect(relativeError(deltaAt('sqR', eps, x0, 10).delta, Math.sqrt(x0 * x0 + eps) - x0)).toBeLessThan(1e-12);
      }
    }
  });

  it('1/x at x₀: δ(x₀) = εx₀²/(1 + εx₀), below x₀² when ε = 1 (bank Q-6.2-pointwise)', () => {
    for (const eps of EPS_LADDER) {
      for (const x0 of [0.1, 0.3, 0.7, 1]) {
        expect(relativeError(deltaAt('recip', eps, x0).delta, (eps * x0 * x0) / (1 + eps * x0))).toBeLessThan(1e-12);
      }
    }
    for (const x0 of [0.1, 0.5, 1]) expect(deltaAt('recip', 1, x0).delta).toBeLessThan(x0 * x0);
  });
});

describe('analytic limits: the infimum of δ(x₀) over the domain', () => {
  it('the exact infimum is the minimum of δ(x₀) over a fine grid (compact presets: attained)', () => {
    let worst = 0;
    for (const id of ['sq1', 'sqR', 'sqrt', 'sin'] as UdId[]) {
      for (const eps of EPS_LADDER) {
        const R = id === 'sqR' ? 3 : 1;
        const grid = deltaCurve(id, eps, R, 4001).reduce((m, [, d]) => Math.min(m, d), Infinity);
        const inf = infDelta(id, eps, R);
        expect(grid).toBeGreaterThanOrEqual(inf.value * (1 - 1e-12));
        worst = Math.max(worst, relativeError(grid, inf.value));
        expect(relativeError(deltaAt(id, eps, inf.at!, R).delta, inf.value)).toBeLessThan(1e-9);
      }
    }
    expect(worst).toBeLessThan(1e-4);
  });

  it('x² on [0, R]: inf = R − √(R² − ε) ≈ ε/(2R); doubling R from 1 to 2 more than halves it at every ε', () => {
    for (const eps of EPS_LADDER) {
      const at1 = infDelta('sqR', eps, 1).value;
      const at2 = infDelta('sqR', eps, 2).value;
      expect(relativeError(at1, 1 - Math.sqrt(1 - eps))).toBeLessThan(1e-12);
      expect(at2).toBeLessThan(at1 / 2);
      expect(relativeError(infDelta('sqR', eps, 10).value, eps / 20)).toBeLessThan(0.01);
    }
  });

  it('√x on [0, 4]: inf = ε², 0.01 at ε = 0.1 (bank Q-6.2-sqrt-delta)', () => {
    expect(infDelta('sqrt', 0.1).value).toBeCloseTo(0.01, 15);
    expect(deltaAt('sqrt', 0.1, 0).delta).toBeCloseTo(0.01, 15);
  });

  it('sin on [0, 2π]: inf = 2·arcsin(ε/2), slightly above ε (so δ = ε, from |sin x − sin y| ≤ |x − y|, works)', () => {
    for (const eps of EPS_LADDER) {
      const v = infDelta('sin', eps).value;
      expect(v).toBe(2 * Math.asin(eps / 2));
      expect(v).toBeGreaterThan(eps);
    }
    expect(infDelta('sin', 0.2).value).toBeCloseTo(0.200335, 6);
  });

  it('1/x and sin(1/x) on (0, 1]: inf 0, so no common δ works; δ(x₀) → 0 as x₀ → 0⁺', () => {
    for (const id of ['recip', 'sinrecip'] as UdId[]) {
      expect(infDelta(id, 0.5)).toEqual({ value: 0, at: null });
      expect(commonDeltaWorks(id, 0.5, 1e-9)).toBe(false);
      expect(deltaAt(id, 0.5, 1e-3).delta).toBeLessThan(1e-3);
    }
  });

  it('x² on [0, 1] with ε = 0.2: δ = 0.10 works for every x₀, 0.11 does not (the one-delta task)', () => {
    expect(commonDeltaWorks('sq1', 0.2, 0.1)).toBe(true);
    expect(commonDeltaWorks('sq1', 0.2, 0.11)).toBe(false);
    expect(commonDeltaWorks('sq1', 0.1, 0.051)).toBe(true);
    expect(commonDeltaWorks('sq1', 0.1, 0.052)).toBe(false);
  });
});

describe('convergence: the bad pairs get close while their values stay apart', () => {
  it('1/x: 1/(n + 1), 1/n at distance 1/(n(n + 1)), gap 1; distance < 0.01 from n = 10 on (the bad-pair task)', () => {
    for (let n = 1; n <= 30; n++) {
      const q = pairInfo('recip', n)!;
      expect(relativeError(q.dist, 1 / (n * (n + 1)))).toBeLessThan(1e-12);
      expect(Math.abs(q.gap - 1)).toBeLessThan(1e-9);
    }
    expect(pairInfo('recip', 9)!.dist).toBeGreaterThan(0.01);
    expect(pairInfo('recip', 10)!.dist).toBeLessThan(0.01);
  });

  it('sin(1/x): 1/(2πn + π/2), 1/(2πn): values 1 and 0 (gap 1 up to rounding), distance below 1/(2πn)', () => {
    for (let n = 1; n <= 30; n++) {
      const q = pairInfo('sinrecip', n)!;
      expect(Math.abs(q.gap - 1)).toBeLessThan(1e-12);
      expect(q.dist).toBeLessThan(1 / (2 * Math.PI * n));
    }
  });

  it('x² on [0, R]: n + 1/n, n at distance 1/n with gap 2 + 1/n²; only n + 1/n ≤ R fit', () => {
    for (let n = 1; n <= 9; n++) {
      const q = pairInfo('sqR', n, 10)!;
      expect(relativeError(q.gap, 2 + 1 / (n * n))).toBeLessThan(1e-12);
    }
    expect(pairInfo('sqR', 2, 2)).toBeNull();
    expect(pairInfo('sqR', 1, 2)).not.toBeNull();
  });
});

describe('exact identities: the δ slider ladder', () => {
  it('indices map to two-digit values from 0.0001 to 1, and back', () => {
    expect(deltaOfIndex(0)).toBe(0.0001);
    expect(deltaOfIndex(DELTA_MAX_INDEX)).toBe(1);
    for (const d of [0.1, 0.11, 0.051, 0.052, 0.01, 0.0005]) expect(deltaOfIndex(indexOfDelta(d))).toBe(d);
  });
});

describe('the lesson and bank numbers', () => {
  it('x² at 1000 with ε = 1: δ ≈ 0.0005 (the hook); sin x anywhere: δ = ε works', () => {
    const d = deltaAt('sqR', 1, 1000, 2000).delta;
    expect(relativeError(d, 1 / (Math.sqrt(1000 ** 2 + 1) + 1000))).toBeLessThan(1e-12);
    expect(d).toBeGreaterThan(0.000499);
    expect(d).toBeLessThan(0.0005);
  });

  it('sin(1/x) distractor: 1/(2πn + π/2) against 1/2 has a value gap 1 − sin 2 ≈ 0.0907', () => {
    expect(1 - Math.sin(2)).toBeCloseTo(0.0907, 4);
  });
});
