/** Cauchy's point and the readouts behind lesson 6.11's figure (CauchyCurve), filed by accuracy category. */

import { describe, expect, it } from 'vitest';
import { relativeError } from '~/math/analysis';
import {
  IDS,
  LESSON_LIMITS,
  PRESETS,
  cauchyPoint,
  cauchyResidual,
  chordSlope,
  clampX,
  derivRatio,
  ratio,
  sliderOfX,
  xOfSlider,
} from '~/math/lhopital';

/** x − a on a log grid over the preset's slider range */
const grid = (lo: number, hi: number, k = 40) => Array.from({ length: k + 1 }, (_, i) => lo * (hi / lo) ** (i / k));

describe('exact identities (closed forms of the Cauchy point)', () => {
  it('sin x over x: Cauchy on [0, x] is Lagrange, and c = arccos(sin x / x)', () => {
    const p = PRESETS.sin;
    let worst = 0;
    for (const x of grid(0.1, p.hi)) {
      const c = cauchyPoint(p, x)!;
      worst = Math.max(worst, relativeError(c, Math.acos(Math.sin(x) / x)));
    }
    expect(worst).toBeLessThan(1e-9);
  });

  it('(x² + 1) over (x + 1) at 1: the chord from (2, 2) has slope x + 1, so c = (x + 1)/2', () => {
    const p = PRESETS.notindet;
    let worst = 0;
    for (const d of grid(p.lo, p.hi)) worst = Math.max(worst, relativeError(cauchyPoint(p, 1 + d)!, (2 + d) / 2));
    expect(worst).toBeLessThan(1e-12);
    // the chord slope is (f(x) − f(1))/(g(x) − g(1)) = x + 1, not f(x)/g(x)
    expect(relativeError(chordSlope(p, 2), 3)).toBeLessThan(1e-15);
    expect(relativeError(ratio(p, 2), 5 / 3)).toBeLessThan(1e-15);
  });

  it('the slider maps x − a ↔ log₁₀(x − a) both ways', () => {
    for (const id of IDS) {
      const p = PRESETS[id];
      for (const x of [p.x0, clampX(p, Number.isFinite(p.a) ? p.a + 0.05 : 50)]) {
        expect(relativeError(xOfSlider(p, sliderOfX(p, x)), x)).toBeLessThan(1e-12);
      }
    }
  });
});

describe('the theorem’s identity: f(x)/g(x) = f′(cₓ)/g′(cₓ) with a < cₓ < x (משפט 6.11.1, step 3)', () => {
  it('for every 0/0 preset and every x of the slider, cₓ lies strictly between a and x and satisfies Cauchy', () => {
    let worstResidual = 0;
    let worstRatio = 0;
    let inside = true;
    for (const id of IDS.filter((i) => PRESETS[i].kind === 'zero')) {
      const p = PRESETS[id];
      for (const d of grid(p.lo, p.hi)) {
        const x = p.a + d;
        const c = cauchyPoint(p, x);
        if (c === null) throw new Error(`${id}: no root at x = ${x}`);
        inside &&= p.a < c && c < x;
        worstResidual = Math.max(worstResidual, cauchyResidual(p, x, c));
        worstRatio = Math.max(worstRatio, relativeError(ratio(p, x), derivRatio(p, c)));
      }
    }
    expect(inside).toBe(true);
    expect(worstResidual).toBeLessThan(1e-9);
    expect(worstRatio).toBeLessThan(1e-9);
  });

  it('at ∞ there is no interval [a, x], so no Cauchy point', () => {
    expect(cauchyPoint(PRESETS.osc, 10)).toBeNull();
  });
});

describe('analytic limits (evidence near the point, never a proof)', () => {
  it('each 0/0 preset: f/g and f′/g′ at x = a + 10⁻³ are within 5·10⁻⁴ of the limit', () => {
    // the errors are of order x² for cos and sin and x/3 for eˣ ((eˣ − 1 − x)/x² = 1/2 + x/6 + …, (eˣ − 1)/(2x) = 1/2 + x/4 + …)
    let worst = 0;
    for (const id of ['cos', 'sin', 'exp'] as const) {
      const p = PRESETS[id];
      worst = Math.max(worst, relativeError(ratio(p, 1e-3), p.limit), relativeError(derivRatio(p, 1e-3), p.derivLimit!));
    }
    expect(worst).toBeLessThan(5e-4);
  });

  it('x + sin x over x at ∞: |f/g − 1| ≤ 1/x, while f′/g′ = 1 + cos x is 2 at 2πk and 0 at (2k + 1)π', () => {
    const p = PRESETS.osc;
    let worst = 0;
    for (const x of grid(1, 1e4)) worst = Math.max(worst, Math.abs(ratio(p, x) - 1) * x);
    expect(worst).toBeLessThanOrEqual(1 + 1e-12);
    expect(derivRatio(p, 2 * Math.PI * 50)).toBeCloseTo(2, 12);
    expect(derivRatio(p, 101 * Math.PI)).toBeCloseTo(0, 12);
  });

  it('(x² + 1)/(x + 1) at 1⁺: f/g → 1 while f′/g′ → 2 (the rule does not apply)', () => {
    const p = PRESETS.notindet;
    expect(Math.abs(ratio(p, 1 + 1e-6) - 1)).toBeLessThan(1e-6);
    expect(Math.abs(derivRatio(p, 1 + 1e-6) - 2)).toBeLessThan(1e-5);
  });

  it('the lesson’s limits: each expression near its point is close to the value the lesson proves', () => {
    const worst = LESSON_LIMITS.map((L) => {
      const xs = Number.isFinite(L.a)
        ? L.side === 0
          ? [L.a + 1e-4, L.a - 1e-4]
          : [L.a + L.side * 1e-6]
        : [1e4];
      return Math.max(...xs.map((x) => (L.limit === 0 ? Math.abs(L.F(x)) : relativeError(L.F(x), L.limit))));
    });
    // the slowest is x^{1/x} at 10⁴: e^{ln(10⁴)/10⁴} − 1 ≈ 9.2·10⁻⁴; x ln x at 10⁻⁶ is 1.4·10⁻⁵
    expect(Math.max(...worst)).toBeLessThan(1e-3);
  });
});
