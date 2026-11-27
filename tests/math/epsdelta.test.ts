/**
 * The bookkeeping behind EpsDeltaBox, filed by accuracy category: the sampled largest δ (smallest K) against the
 * closed forms, the lessons' δ formulas, the presets that have no δ (no K) at all, the exact values of the jump
 * presets, and the sampling itself. Every number is computed here, never copied.
 */

import { describe, expect, it } from 'vitest';
import { approach, bisect, relativeError } from '~/math/analysis';
import {
  PRESETS,
  TRIPLES,
  beyondLevel,
  deltaFails,
  deltaFits,
  deltaFitsM,
  extremeK,
  extremeKM,
  inBand,
  integersIn,
  kFails,
  kFailsM,
  kFits,
  largestDelta,
  largestDeltaM,
  openSample,
  rayReach,
  stripSample,
  xsinPeaks,
} from '~/math/epsdelta';

/** the figure's ε ladder */
const EPS = [0.5, 0.3, 0.2, 0.1, 0.05, 0.02, 0.01];
/** the sampled extremes agree with the closed forms to this (the sample's edge points sit 10⁻⁹ inside) */
const TOL = 1e-6;
const half = (id: keyof typeof PRESETS) => {
  const p = PRESETS[id];
  return Math.min(p.a - p.x[0], p.x[1] - p.a);
};

describe('analytic limits: the sampled largest δ equals the closed form', () => {
  for (const id of ['lin', 'sq3', 'hole', 'removable', 'recip2'] as const) {
    it(`${id}: largestDelta matches δ*(ε) at every ε of the ladder`, () => {
      const p = PRESETS[id];
      for (const e of EPS) {
        const r = largestDelta(p.f, p.a, p.limit!, e, half(id), 'both', p.critical);
        expect(r.capped).toBe(false);
        expect(relativeError(r.value!, p.deltaStar!(e))).toBeLessThan(TOL);
      }
    });
  }
  it('the bank’s largest-δ numbers: 3x + 1 at 2, ε = 0.06 → 0.02; x² at 3, ε = 0.61 → 0.1; 1/x at 2, ε = 0.1 → 1/3', () => {
    expect(relativeError(PRESETS.lin.deltaStar!(0.06), 0.02)).toBeLessThan(1e-12);
    expect(relativeError(PRESETS.sq3.deltaStar!(0.61), 0.1)).toBeLessThan(1e-12);
    // the left side is the binding one: 3 − √8.39 > 0.1
    expect(3 - Math.sqrt(8.39)).toBeGreaterThan(0.1);
    expect(relativeError(PRESETS.recip2.deltaStar!(0.1), 1 / 3)).toBeLessThan(1e-12);
    expect(relativeError(largestDelta(PRESETS.sq3.f, 3, 9, 0.61, 1).value!, 0.1)).toBeLessThan(TOL);
    expect(relativeError(largestDelta(PRESETS.recip2.f, 2, 0.5, 0.1, 1.5).value!, 1 / 3)).toBeLessThan(TOL);
  });
  it('sq3 at ε = 0.1: δ* = √9.1 − 3 = 0.016620…, the right side binding', () => {
    expect(PRESETS.sq3.deltaStar!(0.1)).toBe(Math.sqrt(9.1) - 3);
    expect(Math.sqrt(9.1) - 3).toBeLessThan(3 - Math.sqrt(8.9));
  });
  it('sinc: the sampled largest δ solves sin δ / δ = 1 − ε (bisection of the equation, independently)', () => {
    for (const e of [0.3, 0.1, 0.05, 0.01]) {
      const root = bisect((x) => Math.sin(x) / x - (1 - e), 1e-6, 3);
      expect(relativeError(largestDelta(PRESETS.sinc.f, 0, 1, e, 3).value!, root)).toBeLessThan(TOL);
    }
  });
  it('sin3x: the sampled largest δ solves sin 3δ / δ = 3 − ε', () => {
    for (const e of [0.3, 0.1, 0.05]) {
      const root = bisect((x) => Math.sin(3 * x) / x - (3 - e), 1e-6, 1.2);
      expect(relativeError(largestDelta(PRESETS.sin3x.f, 0, 3, e, 1.2).value!, root)).toBeLessThan(TOL);
    }
  });
  it('one-sided: floor2 has δ* = 1 on each side, sqrt0 δ* = ε² from the right, mono-jump δ* = 2ε on each side', () => {
    const fl = PRESETS.floor2;
    for (const e of [0.5, 0.1, 0.01]) {
      expect(relativeError(largestDelta(fl.f, 2, 1, e, 2, 'left', fl.critical).value!, 1)).toBeLessThan(TOL);
      expect(relativeError(largestDelta(fl.f, 2, 2, e, 2, 'right', fl.critical).value!, 1)).toBeLessThan(TOL);
    }
    for (const e of EPS) expect(relativeError(largestDelta(PRESETS.sqrt0.f, 0, 0, e, 1, 'right').value!, e * e)).toBeLessThan(TOL);
    const mj = PRESETS['mono-jump'];
    for (const e of [0.3, 0.2, 0.1, 0.05, 0.01]) {
      expect(relativeError(largestDelta(mj.f, 1, 0.5, e, 1, 'left').value!, mj.deltaStarSide!.left!(e))).toBeLessThan(TOL);
      expect(relativeError(largestDelta(mj.f, 1, 1, e, 1, 'right').value!, mj.deltaStarSide!.right!(e))).toBeLessThan(TOL);
    }
  });
  it('at ±∞: the sampled smallest K of ratinf and largest K of sqrtinf equal K*(ε)', () => {
    for (const id of ['ratinf', 'sqrtinf'] as const) {
      const p = PRESETS[id];
      const toward = p.a > 0 ? 1 : -1;
      for (const e of EPS.slice(1)) {
        const r = extremeK(p.f, p.limit!, e, toward, [p.kRange![0], p.kRange![1]]);
        expect(r.capped).toBe(false);
        expect(relativeError(r.value!, p.kStar!(e))).toBeLessThan(TOL);
      }
    }
  });
  it('ratinf K*(0.05) = 16.12…, sqrtinf K*(0.05) = −3.025: the numbers the lessons quote', () => {
    expect(PRESETS.ratinf.kStar!(0.05)).toBeCloseTo(16.1203, 4);
    expect(relativeError(PRESETS.sqrtinf.kStar!(0.05), -3.025)).toBeLessThan(1e-12);
    // at K*, f is exactly on the band's edge
    const k = PRESETS.ratinf.kStar!(0.05);
    expect(relativeError(PRESETS.ratinf.f(k) - 1.5, 0.05)).toBeLessThan(1e-12);
    const q = PRESETS.sqrtinf.kStar!(0.05);
    expect(relativeError(PRESETS.sqrtinf.f(q) + 0.5, -0.05)).toBeLessThan(1e-12);
  });
  it('infinite limits: invsq has δ*(M) = 1/√M; recip0 has 1/M on each side and no δ two-sided', () => {
    for (const M of [1, 4, 25, 100, 400, 1000]) {
      expect(relativeError(largestDeltaM(PRESETS.invsq.f, 0, M, 1, 1).value!, 1 / Math.sqrt(M))).toBeLessThan(TOL);
      expect(relativeError(largestDeltaM(PRESETS.recip0.f, 0, M, 1, 1, 'right').value!, 1 / M)).toBeLessThan(TOL);
      expect(relativeError(largestDeltaM(PRESETS.recip0.f, 0, -M, -1, 1, 'left').value!, 1 / M)).toBeLessThan(TOL);
      expect(largestDeltaM(PRESETS.recip0.f, 0, M, 1, 1, 'both').value).toBeNull();
    }
  });
  it('squeeze: the outer functions’ largest δ are arccos(1 − ε) (cos x) and ε (±|x|); the constant 1 fits every δ', () => {
    const s = TRIPLES['sinc-squeeze'];
    const x = TRIPLES['xsin-squeeze'];
    for (const e of EPS) {
      expect(relativeError(largestDelta(s.lower, 0, 1, e, Math.PI / 2).value!, s.lowerStar(e))).toBeLessThan(TOL);
      expect(largestDelta(s.upper, 0, 1, e, Math.PI / 2).capped).toBe(true);
      expect(relativeError(largestDelta(x.lower, 0, 0, e, 0.5).value!, e)).toBeLessThan(TOL);
      expect(relativeError(largestDelta(x.upper, 0, 0, e, 0.5).value!, e)).toBeLessThan(TOL);
    }
  });
});

describe('the lessons’ δ formulas fit', () => {
  it('sq3: δ = min(1, ε/7) fits (|x + 3| < 7 when |x − 3| < 1)', () => {
    for (const e of [...EPS, 1, 3, 7]) expect(deltaFits(PRESETS.sq3.f, 3, 9, e, Math.min(1, e / 7))).toBe(true);
  });
  it('recip2: δ = min(1, 2ε) fits (x > 1 gives |1/x − 1/2| < |x − 2|/2)', () => {
    for (const e of EPS) expect(deltaFits(PRESETS.recip2.f, 2, 0.5, e, Math.min(1, 2 * e))).toBe(true);
  });
  it('lin: δ = ε/3 fits; removable: δ = ε fits; hole: δ = min(1, ε/7) fits although f(3) = 100', () => {
    for (const e of EPS) {
      expect(deltaFits(PRESETS.lin.f, 2, 7, e, e / 3)).toBe(true);
      expect(deltaFits(PRESETS.removable.f, 2, 4, e, e)).toBe(true);
      expect(deltaFits(PRESETS.hole.f, 3, 9, e, Math.min(1, e / 7))).toBe(true);
    }
    expect(PRESETS.hole.f(3)).toBe(100);
  });
  it('xsin-squeeze: δ = ε fits the middle function x sin(1/x) (|x sin(1/x)| ≤ |x|)', () => {
    const t = TRIPLES['xsin-squeeze'];
    for (const e of EPS) expect(deltaFits(t.middle, 0, 0, e, e, 'both', t.critical)).toBe(true);
  });
  it('sqrt0: δ = ε² fits from the right; invsq: δ = 1/√M fits the level M', () => {
    for (const e of EPS) expect(deltaFits(PRESETS.sqrt0.f, 0, 0, e, e * e, 'right')).toBe(true);
    for (const M of [1, 10, 100, 1000]) expect(deltaFitsM(PRESETS.invsq.f, 0, M, 1, 1 / Math.sqrt(M))).toBe(true);
  });
  it('the closed forms are sharp: δ*(1 + 10⁻⁶) no longer fits', () => {
    for (const id of ['lin', 'sq3', 'recip2', 'removable'] as const) {
      const p = PRESETS[id];
      for (const e of EPS) expect(deltaFits(p.f, p.a, p.limit!, e, p.deltaStar!(e) * (1 + 1e-6))).toBe(false);
    }
    for (const e of EPS) expect(deltaFits(PRESETS.sqrt0.f, 0, 0, e, e * e * (1 + 1e-6), 'right')).toBe(false);
    for (const M of [4, 100]) expect(deltaFitsM(PRESETS.invsq.f, 0, M, 1, (1 / Math.sqrt(M)) * (1 + 1e-6))).toBe(false);
  });
});

describe('no δ, no K: presets without the limit', () => {
  it('step: for every L on the slider and every ε ≤ 0.5 no δ fits (|1 − L| + |0 − L| ≥ 1 ≥ 2ε)', () => {
    for (let k = 0; k <= 40; k++) {
      const L = -0.5 + 0.05 * k;
      for (const e of EPS) {
        expect(largestDelta(PRESETS.step.f, 0, L, e, 1).value).toBeNull();
        expect(deltaFits(PRESETS.step.f, 0, L, e, 1e-6)).toBe(false);
      }
    }
  });
  it('step one-sided: from the left L = 0 and from the right L = 1 fit every δ in the window', () => {
    expect(largestDelta(PRESETS.step.f, 0, 0, 0.01, 1, 'left').capped).toBe(true);
    expect(largestDelta(PRESETS.step.f, 0, 1, 0.01, 1, 'right').capped).toBe(true);
  });
  it('floor2 two-sided: no δ fits ε ≤ 0.5 for any L (the sides’ limits 1 and 2 are 1 apart)', () => {
    for (let k = 0; k <= 70; k++) for (const e of EPS) expect(largestDelta(PRESETS.floor2.f, 2, 0.05 * k, e, 2, 'both', integersIn).value).toBeNull();
  });
  it('xsinx: no K ≤ 55 fits f(x) > M for M = 0, 10, 20, 50 (the zeros nπ after K)', () => {
    const p = PRESETS.xsinx;
    for (const M of [0, 10, 20, 50]) expect(extremeKM(p.f, M, 1, 1, [0, 55], p.critical).value).toBeNull();
    // and the zero after K is what fails: f(10π) = 0 up to rounding
    expect(Math.abs(p.f(10 * Math.PI))).toBeLessThan(1e-12);
  });
  it('xsinx at ∞: no K fits ε ≤ 0.5 for any candidate L on the slider', () => {
    const p = PRESETS.xsinx;
    for (let k = 0; k <= 80; k += 4) {
      const L = -20 + 0.5 * k;
      expect(extremeK(p.f, L, 0.5, 1, [0, 55], p.critical).value).toBeNull();
    }
  });
});

describe('exact values of the jump presets and the squeeze triples', () => {
  it('mono-jump: L⁻ = 1/2, f(1) = 3/4, L⁺ = 1, and f is increasing', () => {
    const f = PRESETS['mono-jump'].f;
    expect(f(1)).toBe(0.75);
    const left = approach(f, 1, -1, 9);
    const right = approach(f, 1, 1, 9);
    expect(Math.abs(left[8][1] - 0.5)).toBeLessThan(1e-9);
    expect(Math.abs(right[8][1] - 1)).toBeLessThan(1e-9);
    // f(1 − h) = 1/2 − h/2 and f(1 + h) = 1 + h/2 exactly
    for (const h of [0.5, 0.1, 0.01]) {
      expect(f(1 - h)).toBe(0.5 - h / 2);
      expect(f(1 + h)).toBe(1 + h / 2);
    }
    const xs = openSample(0, 2, () => [1]);
    xs.sort((p, q) => p - q);
    for (let i = 1; i < xs.length; i++) expect(f(xs[i])).toBeGreaterThanOrEqual(f(xs[i - 1]));
    expect(PRESETS['mono-jump'].jumps).toEqual([{ x: 1, left: 0.5, right: 1, value: 0.75 }]);
  });
  it('floor2: ⌊x⌋ = 1 on (1, 2), 2 on [2, 3), and the jump data says so', () => {
    const f = PRESETS.floor2.f;
    expect([f(1.5), f(2 - 1e-9), f(2), f(2 + 1e-9), f(2.99)]).toEqual([1, 1, 2, 2, 2]);
    expect(PRESETS.floor2.jumps!.find((j) => j.x === 2)).toEqual({ x: 2, left: 1, right: 2, value: 2 });
  });
  it('step: H(0) = 0, H = 0 to the left and 1 to the right', () => {
    const f = PRESETS.step.f;
    expect([f(-1e-12), f(0), f(1e-12)]).toEqual([0, 0, 1]);
  });
  it('sinc-squeeze: cos x < sin x / x < 1 on the sampled 0 < |x| < π/2 (4.2.8 (ב))', () => {
    const t = TRIPLES['sinc-squeeze'];
    for (const x of stripSample(0, Math.PI / 2, 'both')) {
      // below |x| ≈ 10⁻⁴ both gaps are under the rounding of doubles (sin x / x − 1 ≈ −x²/6), so only ≤ is checkable
      const strict = Math.abs(x) >= 1e-4;
      if (strict) {
        expect(t.lower(x)).toBeLessThan(t.middle(x));
        expect(t.middle(x)).toBeLessThan(t.upper(x));
      } else {
        expect(t.lower(x)).toBeLessThanOrEqual(t.middle(x));
        expect(t.middle(x)).toBeLessThanOrEqual(t.upper(x));
      }
    }
  });
  it('xsin-squeeze: −|x| ≤ x sin(1/x) ≤ |x| on the sampled window, with equality at the listed peaks', () => {
    const t = TRIPLES['xsin-squeeze'];
    for (const x of stripSample(0, 0.5, 'both', t.critical)) {
      expect(t.lower(x)).toBeLessThanOrEqual(t.middle(x) + 1e-15);
      expect(t.middle(x)).toBeLessThanOrEqual(t.upper(x) + 1e-15);
    }
    for (const x of xsinPeaks(-0.5, 0.5).slice(0, 50)) expect(relativeError(Math.abs(t.middle(x)), Math.abs(x))).toBeLessThan(1e-9);
  });
});

const deltaFailsRay = () => kFailsM(PRESETS.xsinx.f, 10, 1, 30, 1, PRESETS.xsinx.critical)!;

describe('the sample and the strict inequalities', () => {
  it('a value on the band’s edge is outside, as |f(x) − L| < ε says; NaN is outside', () => {
    expect(inBand(7.5, 7, 0.5)).toBe(false);
    expect(inBand(7.4999, 7, 0.5)).toBe(true);
    expect(inBand(NaN, 7, 0.5)).toBe(false);
    expect(beyondLevel(100, 100, 1)).toBe(false);
    expect(beyondLevel(100.001, 100, 1)).toBe(true);
    expect(beyondLevel(-100, -100, -1)).toBe(false);
    expect(beyondLevel(NaN, 0, 1)).toBe(false);
  });
  it('the strip is open and punctured: no sample at a, a ± δ', () => {
    const xs = stripSample(3, 0.1, 'both');
    expect(xs.length).toBeGreaterThan(800);
    expect(xs.every((x) => x !== 3 && x > 2.9 && x < 3.1)).toBe(true);
    expect(stripSample(3, 0.1, 'right').every((x) => x > 3)).toBe(true);
    expect(stripSample(3, 0.1, 'left').every((x) => x < 3)).toBe(true);
  });
  it('critical points catch a jump narrower than the uniform spacing: ⌊x⌋ from the left with δ = 1 + 10⁻⁶', () => {
    const fl = PRESETS.floor2;
    expect(deltaFits(fl.f, 2, 1, 0.1, 1 + 1e-6, 'left', fl.critical)).toBe(false);
    expect(deltaFails(fl.f, 2, 1, 0.1, 1 + 1e-6, 'left', fl.critical)).toBeLessThan(1);
    expect(deltaFits(fl.f, 2, 1, 0.1, 1, 'left', fl.critical)).toBe(true);
  });
  it('a ray is checked far past the drawn window: rayReach(K) = max(10⁴, 100|K|)', () => {
    expect(rayReach(5)).toBe(1e4);
    expect(rayReach(-300)).toBe(3e4);
    // ratinf at ε = 0.05: K = 17 fits, K = 16 does not (K* = 16.12)
    expect(kFits(PRESETS.ratinf.f, 1.5, 0.05, 17, 1)).toBe(true);
    expect(kFits(PRESETS.ratinf.f, 1.5, 0.05, 16, 1)).toBe(false);
  });
  it('the failing x reported is the failing sample nearest to a (at ≥ 1% of δ), or to K (at ≥ 1)', () => {
    // sq3, ε = 0.1, δ = 0.5: the graph leaves the band at |x − 3| ≈ 0.0166, and the reported x is just past that
    const x = deltaFails(PRESETS.sq3.f, 3, 9, 0.1, 0.5)!;
    expect(Math.abs(x - 3)).toBeGreaterThan(0.0166);
    expect(Math.abs(x - 3)).toBeLessThan(0.02);
    // step, δ = 0.005: every point fails; the reported one is not 10⁻⁹ from 0
    expect(Math.abs(deltaFails(PRESETS.step.f, 0, 0.5, 0.1, 0.005)!)).toBeGreaterThanOrEqual(5e-5);
    // x sin x, K = 30, M = 10: x sin x < 0 on (9π, 10π) ∋ 30, so the reported x is the first sample ≥ K + 1 = 31
    const z = deltaFailsRay();
    expect(z - 30).toBeGreaterThanOrEqual(1);
    expect(z - 30).toBeLessThan(1.5);
    expect(PRESETS.xsinx.f(z)).toBeLessThan(10);
    expect(30 > 9 * Math.PI && 31 < 10 * Math.PI).toBe(true);
  });
});
