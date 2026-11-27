/** The bisection proof of the intermediate value theorem behind lesson 4.3's figure, filed by accuracy category. */

import { describe, expect, it } from 'vitest';
import { bisect, relativeError } from '~/math/analysis';
import {
  IDS,
  K_MAX,
  PRESETS,
  STEP_JUMP,
  boundAfter,
  chord,
  contains,
  gridSignChanges,
  guaranteed,
  halves,
  intervalsOf,
  invariantHolds,
  lengthOf,
  orientation,
  rulePath,
  stepsFor,
  strictlyBetween,
  validPath,
  zeroIn,
} from '~/math/ivt';

describe('exact identities', () => {
  it('each interval is a closed half of the one before, and the n-th has length (b − a)/2ⁿ exactly on dyadic ends', () => {
    for (const id of ['quintic', 'sqrt2', 'step', 'cubic'] as const) {
      const { a, b } = PRESETS[id];
      for (const path of ['', '0', '1', '0110', '1010101010', '0'.repeat(K_MAX), '1'.repeat(K_MAX)]) {
        const Is = intervalsOf(a, b, path);
        Is.forEach((I, n) => {
          expect(lengthOf(I)).toBe(boundAfter(a, b, n));
          if (n > 0) expect(Is[n - 1].lo <= I.lo && I.hi <= Is[n - 1].hi).toBe(true);
        });
      }
    }
  });

  it('the two halves meet at the midpoint and cover the interval', () => {
    const [L, R] = halves({ lo: 1, hi: 2 });
    expect(L).toEqual({ lo: 1, hi: 1.5 });
    expect(R).toEqual({ lo: 1.5, hi: 2 });
  });

  it("the proof's rule keeps the invariant s·g(aₙ) < 0 ≤ s·g(bₙ) at every step, on every continuous preset", () => {
    for (const id of IDS) {
      const { f, a, b, target } = PRESETS[id];
      for (const y of [0, target[0] / 2, target[1] / 2]) {
        if (!strictlyBetween(f, a, b, y)) continue;
        const s = orientation(f, a, y);
        const Is = intervalsOf(a, b, rulePath(f, a, b, y, K_MAX));
        for (const I of Is) expect(invariantHolds(f, I, y, s)).toBe(true);
      }
    }
  });

  it('Q-4.3-bisect: on x² − 2 and [1, 2], three steps give [1.375, 1.5]', () => {
    const { f } = PRESETS.sqrt2;
    expect(intervalsOf(1, 2, rulePath(f, 1, 2, 0, 3)).at(-1)).toEqual({ lo: 1.375, hi: 1.5 });
  });

  it('the worked example: x⁵ − 3x + 1 on [0, 1] takes the path left, right, left, right', () => {
    const { f } = PRESETS.quintic;
    expect(rulePath(f, 0, 1, 0, 4)).toBe('0101');
    expect(intervalsOf(0, 1, '0101').at(-1)).toEqual({ lo: 0.3125, hi: 0.375 });
    expect([-2, -1, 0, 1, 2].map(f)).toEqual([-25, 3, 1, -1, 27]);
  });

  it('x³ − x on [−2, 2]: the first midpoint is the zero 0 itself, and the rule then keeps [−2, 0] (0 ≥ 0)', () => {
    const { f } = PRESETS.cubic;
    expect(f(0)).toBe(0);
    expect(rulePath(f, -2, 2, 0, 1)).toBe('0');
  });

  it('a path is a string of at most K_MAX choices 0 / 1', () => {
    expect(validPath('0101')).toBe(true);
    expect(validPath('012')).toBe(false);
    expect(validPath('0'.repeat(K_MAX + 1))).toBe(false);
  });
});

describe('convergence', () => {
  it('step counts: the smallest n with (b − a)/2ⁿ < tol, against ⌈log₂((b − a)/tol)⌉ when the ratio is no power of 2', () => {
    for (const [len, tol] of [
      [1, 1e-3],
      [1, 1e-6],
      [4, 1e-3],
      [4, 1e-6],
      [Math.PI / 2, 1e-4],
      [3, 0.01],
    ]) {
      const n = stepsFor(len, tol);
      expect(n).toBe(Math.ceil(Math.log2(len / tol)));
      expect(boundAfter(0, len, n)).toBeLessThan(tol);
      expect(boundAfter(0, len, n - 1)).toBeGreaterThanOrEqual(tol);
    }
    // the lesson's numbers
    expect(stepsFor(1, 1e-3)).toBe(10);
    expect(stepsFor(0.5, 1e-3)).toBe(9);
    expect(stepsFor(4, 1e-3)).toBe(12);
    expect(stepsFor(4, 1e-6)).toBe(22);
    // a power-of-2 ratio: 1/2³ = 0.125 is not < 0.125, so one more step
    expect(stepsFor(1, 0.125)).toBe(4);
  });

  it('the zero of x⁵ − 3x + 1 in (0, 1) is 0.334734… (to 1e-12), and the rule converges to it', () => {
    const { f } = PRESETS.quintic;
    const c = zeroIn(f, { lo: 0, hi: 1 });
    expect(Math.abs(c - 0.3347341419433576)).toBeLessThan(1e-12);
    const I = intervalsOf(0, 1, rulePath(f, 0, 1, 0, 25)).at(-1)!;
    expect(contains(I, c)).toBe(true);
    expect(lengthOf(I)).toBeLessThan(1e-7);
  });

  it('x⁵ − 3x + 1 changes sign on (−2, −1), (0, 1), (1, 2): three zeros at least (a grid is evidence, the IVT is the proof)', () => {
    const { f } = PRESETS.quintic;
    const cells = gridSignChanges(f, -2, 2, 4);
    expect(cells).toEqual([
      { lo: -2, hi: -1 },
      { lo: 0, hi: 1 },
      { lo: 1, hi: 2 },
    ]);
    const zeros = cells.map((I) => zeroIn(f, I));
    expect(relativeError(zeros[0], -1.388791984407277)).toBeLessThan(1e-12);
    expect(relativeError(zeros[2], 1.2146480426984851)).toBeLessThan(1e-12);
  });

  it('cos x = x at 0.739085… in (0, π/2), the same point analysis.bisect finds', () => {
    const { f } = PRESETS.cos;
    const c = zeroIn(f, { lo: 0, hi: Math.PI / 2 });
    expect(relativeError(c, bisect(f, 0, Math.PI / 2))).toBeLessThan(1e-12);
    expect(relativeError(c, 0.7390851332151607)).toBeLessThan(1e-12);
  });

  it('x² − 2: the intervals shrink to √2', () => {
    const { f } = PRESETS.sqrt2;
    const I = intervalsOf(1, 2, rulePath(f, 1, 2, 0, K_MAX)).at(-1)!;
    expect(contains(I, Math.SQRT2)).toBe(true);
    expect(lengthOf(I)).toBeLessThan(1e-8);
  });

  it('x³ − x on [−2, 2]: the rule finds −1; other choices of halves reach 0 and 1', () => {
    const { f } = PRESETS.cubic;
    const def = intervalsOf(-2, 2, rulePath(f, -2, 2, 0, 20)).at(-1)!;
    expect(contains(def, -1)).toBe(true);
    // right half [0, 2], then [0, 1], then always the right half: the intervals [1 − 2^{−k}, 1] hold the zero 1
    expect(contains(intervalsOf(-2, 2, '10' + '1'.repeat(10)).at(-1)!, 1)).toBe(true);
    // left half [−2, 0], right half [−1, 0], then always the right half: [−2^{−k}, 0] holds 0
    expect(contains(intervalsOf(-2, 2, '01' + '1'.repeat(10)).at(-1)!, 0)).toBe(true);
  });
});

describe('the theorem needs continuity', () => {
  it('the step function: the rule converges to the jump 1/3, every interval has a sign change, and f is never 0', () => {
    const { f } = PRESETS.step;
    const Is = intervalsOf(0, 1, rulePath(f, 0, 1, 0, K_MAX));
    for (const I of Is) {
      expect(guaranteed(f, I, 0)).toBe(true);
      expect(contains(I, STEP_JUMP)).toBe(true);
    }
    expect(lengthOf(Is.at(-1)!)).toBeLessThan(1e-8);
    for (let i = 0; i <= 1000; i++) expect(Math.abs(f(i / 1000))).toBe(1);
  });
});

describe('analytic facts used in the lesson', () => {
  it('a chord of length 1/3: g(0) + g(1/3) + g(2/3) = f(1) − f(0) for any f (here f(x) = x² sin 5x)', () => {
    const f = (x: number) => x * x * Math.sin(5 * x);
    const g = chord(f, 1 / 3);
    expect(Math.abs(g(0) + g(1 / 3) + g(2 / 3) - (f(1) - f(0)))).toBeLessThan(1e-14);
  });

  it('tan(π/2 − t) = cos t / sin t ≥ 1/(2t) for 0 < t ≤ 1 (the lesson finds tan x₂ > |y| this way)', () => {
    for (const t of [1, 0.5, 0.1, 1 / 22, 1e-3]) {
      expect(Math.tan(Math.PI / 2 - t)).toBeGreaterThanOrEqual(1 / (2 * t));
    }
  });
});

describe('exact identities: the readout texts', () => {
  it('every formula and every interval is pure LTR math (no Hebrew letter), and the interval is [a, b] of the preset', () => {
    const num = (v: number) => (v === Math.PI / 2 ? 'π/2' : String(v).replace(/^-/, '−'));
    for (const id of IDS) {
      const p = PRESETS[id];
      expect(p.formula).not.toMatch(/[֐-׿]/);
      expect(p.domain).not.toMatch(/[֐-׿]/);
      expect(p.domain).toBe(`[${num(p.a)}, ${num(p.b)}]`);
    }
  });
});
