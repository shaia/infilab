/**
 * The bookkeeping behind ContinuityLens (lesson 4.1), filed by accuracy category: the sampled largest δ against the
 * lesson's closed forms, the δ formulas the lesson proves, the presets where no δ fits, the Heine sequences against
 * the limits the lesson proves for them, and the numbers the lesson and its bank quote. Every number is computed
 * here, never copied.
 */

import { describe, expect, it } from 'vitest';
import { relativeError } from '~/math/analysis';
import {
  EPS_LADDER,
  LENS_IDS,
  PRESETS,
  ballSample,
  deltaAt,
  deltaIndex,
  deltaMaxIndex,
  failingPoint,
  fitsAt,
  inBand,
  largestDelta,
  presetFails,
  presetFits,
  seqApproaches,
  seqPoints,
  seqTerm,
  sinRecipPeaks,
} from '~/math/continuity';

/** sampled extremes sit 10⁻⁹ (relative) inside the true edge */
const TOL = 1e-6;
const half = (id: keyof typeof PRESETS) => {
  const p = PRESETS[id];
  return Math.min(p.a - p.xWin[0], p.xWin[1] - p.a);
};
const sq = (x: number) => x * x;

describe('analytic limits: the sampled largest δ equals the lesson closed form', () => {
  it('x² at 1: δ*(ε) = min(√(1 + ε) − 1, 1 − √(1 − ε)) = √(1 + ε) − 1 at every ε of the ladder', () => {
    const p = PRESETS.sq;
    for (const e of EPS_LADDER) {
      const star = Math.min(Math.sqrt(1 + e) - 1, 1 - Math.sqrt(1 - e));
      expect(star).toBe(Math.sqrt(1 + e) - 1);
      expect(relativeError(largestDelta(p.f, p.a, p.fa, e, half('sq'))!, star)).toBeLessThan(TOL);
    }
  });

  it('√x at 0 (domain [0, ∞)): δ*(ε) = ε², so δ = ε² fits and 1.01·ε² does not', () => {
    const p = PRESETS.sqrt0;
    for (const e of EPS_LADDER) {
      expect(relativeError(largestDelta(p.f, 0, 0, e, half('sqrt0'))!, e * e)).toBeLessThan(TOL);
      expect(presetFits(p, e, e * e)).toBe(true);
      expect(presetFits(p, e, 1.01 * e * e)).toBe(false);
    }
  });

  it('x² at 3 with ε = 0.07 (bank Q-4.1-delta): δ* = √9.07 − 3 ≈ 0.011644, the nearer of the two ends', () => {
    const right = Math.sqrt(9.07) - 3;
    const left = 3 - Math.sqrt(8.93);
    expect(right).toBeLessThan(left);
    expect(relativeError(right, 0.011644)).toBeLessThan(1e-4);
    expect(relativeError(left, 0.011689)).toBeLessThan(1e-4);
    expect(relativeError(largestDelta(sq, 3, 9, 0.07, 1)!, right)).toBeLessThan(TOL);
    // the commonWrong 0.07/6 ≈ 0.011667 is too large: x = 3.01166 is inside it and x² > 9.07
    expect(0.07 / 6).toBeGreaterThan(right);
    expect(fitsAt(sq, 3, 9, 0.07, 0.07 / 6)).toBe(false);
  });

  it('x² at −2 with ε = 0.05 (workbook W-4.1-02): δ* = √4.05 − 2 ≈ 0.012461, the formula gives 0.01', () => {
    const star = Math.sqrt(4.05) - 2;
    expect(star).toBeLessThan(2 - Math.sqrt(3.95));
    expect(relativeError(largestDelta(sq, -2, 4, 0.05, 1)!, star)).toBeLessThan(TOL);
    expect(Math.min(1, 0.05 / 5)).toBeLessThan(star);
  });
});

describe('analytic limits: the δ formulas the lesson proves fit on the sample', () => {
  it('x² at a: δ = min(1, ε/(2|a| + 1)) fits for every a and ε tried', () => {
    for (const a of [-3, -2, -0.5, 0, 1, 3, 10]) {
      for (const e of [2, 1, 0.5, 0.1, 0.01]) expect(fitsAt(sq, a, a * a, e, Math.min(1, e / (2 * Math.abs(a) + 1)))).toBe(true);
    }
  });

  it('x sin(1/x), f(0) = 0: δ = ε fits (|f(x)| ≤ |x|), and the sampled largest δ is at least ε', () => {
    const p = PRESETS.xsin;
    for (const e of EPS_LADDER) {
      expect(presetFits(p, e, e)).toBe(true);
      expect(largestDelta(p.f, 0, 0, e, half('xsin'), p.crit)!).toBeGreaterThanOrEqual(e * (1 - 1e-9));
    }
  });

  it('|x| at 0: δ = ε fits; sin and cos at any a: δ = ε fits (3.2.9)', () => {
    for (const e of EPS_LADDER) {
      expect(fitsAt(Math.abs, 0, 0, e, e)).toBe(true);
      for (const a of [-2, 0, 0.7, 3]) {
        expect(fitsAt(Math.sin, a, Math.sin(a), e, e)).toBe(true);
        expect(fitsAt(Math.cos, a, Math.cos(a), e, e)).toBe(true);
      }
    }
  });
});

describe('analytic limits: where f is not continuous at a, no δ fits a small ε', () => {
  it('sgn at 0 (f(0) = 0): every δ down to 10⁻⁴ fails every ε ≤ 1/2, already at x = δ/2', () => {
    const p = PRESETS.sign;
    for (const e of EPS_LADDER) {
      for (const d of [0.5, 0.1, 0.01, 1e-3, 1e-4]) {
        expect(presetFits(p, e, d)).toBe(false);
        expect(inBand(p.f(d / 2), 0, e)).toBe(false);
      }
    }
  });

  it('x² off 1 with f(1) = 3: every δ fails every ε of the ladder (the values near 1 are near 1, not 3)', () => {
    const p = PRESETS.removable;
    for (const e of EPS_LADDER) for (const d of [1, 0.1, 1e-3, 1e-4]) expect(presetFits(p, e, d)).toBe(false);
  });

  it('sin(1/x) with f(0) = 0: every δ fails ε = 1/2, at a listed peak where |sin(1/x)| = 1', () => {
    const p = PRESETS['sin-recip'];
    for (const d of [0.5, 0.1, 0.01, 1e-3, 1e-4]) {
      expect(presetFits(p, 0.5, d)).toBe(false);
      const peaks = sinRecipPeaks(-d, d);
      expect(peaks.length).toBeGreaterThan(0);
      for (const x of peaks.slice(0, 5)) expect(Math.abs(Math.abs(p.f(x)) - 1)).toBeLessThan(1e-9);
    }
  });

  it('the continuous presets have a fitting δ at every ε of the ladder', () => {
    for (const id of LENS_IDS) {
      const p = PRESETS[id];
      for (const e of EPS_LADDER) {
        const best = largestDelta(p.f, p.a, p.fa, e, half(id), p.crit);
        expect(best !== null).toBe(p.continuous);
      }
    }
  });
});

describe('convergence: Heine sequences against the limits the lesson proves', () => {
  it('every offered xₙ tends to a: |xₙ − a| ≤ c/n', () => {
    for (const id of LENS_IDS) {
      const p = PRESETS[id];
      for (const s of p.seqs) for (const n of [1, 10, 1000, 100000]) expect(Math.abs(seqTerm(p, s, n) - p.a)).toBeLessThanOrEqual(Math.max(p.seqScale, 1) / n + 1e-15);
    }
  });

  it('every xₙ lies in the domain (√x: only from the right)', () => {
    for (const id of LENS_IDS) {
      const p = PRESETS[id];
      for (const s of p.seqs) for (const [, y] of seqPoints(p, s, 200)) expect(Number.isFinite(y)).toBe(true);
    }
  });

  it('f(xₙ) approaches the stated limit on a window of terms (n = 10⁴ … 10⁵), or keeps two values apart', () => {
    for (const id of LENS_IDS) {
      const p = PRESETS[id];
      for (const s of p.seqs) {
        const pts = seqPoints(p, s, 100000);
        const L = p.seqLimit[s];
        if (L === null) {
          // sgn on (−1)ⁿc/n: the values are 1 at even n and −1 at odd n
          const tail = pts.slice(10000).map(([, y]) => y);
          expect(Math.max(...tail) - Math.min(...tail)).toBeCloseTo(2, 12);
        } else {
          // One assertion per series: ~90 000 expect() calls per series timed out on CI's slower runners.
          let worst = -Infinity;
          let worstX = NaN;
          for (const [x, y] of pts.slice(9999)) {
            const bound = id === 'sqrt0' ? Math.sqrt(Math.abs(x)) : id === 'sq' || id === 'removable' ? 3 * Math.abs(x - 1) : id === 'xsin' ? Math.abs(x) : 1e-9;
            const excess = Math.abs(y - L!) - (bound + 1e-12);
            if (excess > worst) { worst = excess; worstX = x; }
          }
          expect(worst, `${id}/${s}: worst excess at x = ${worstX}`).toBeLessThanOrEqual(0);
        }
      }
    }
  });

  it('Heine verdicts: f(xₙ) → f(a) exactly on the continuous presets, and on sin(1/x) except through the peaks', () => {
    for (const id of LENS_IDS) {
      const p = PRESETS[id];
      for (const s of p.seqs) {
        const expected = p.continuous || (id === 'sin-recip' && s !== 'peaks');
        expect(seqApproaches(p, s)).toBe(expected);
      }
    }
    expect(seqApproaches(PRESETS['sin-recip'], 'peaks')).toBe(false);
  });
});

describe('exact identities: the sample and the ladders', () => {
  it('the sample stays in D ∩ (a − δ, a + δ) and contains a', () => {
    for (const id of LENS_IDS) {
      const p = PRESETS[id];
      const xs = ballSample(p.f, p.a, 0.1, p.crit);
      expect(xs).toContain(p.a);
      for (const x of xs) {
        expect(Math.abs(x - p.a)).toBeLessThan(0.1);
        expect(Number.isFinite(p.f(x))).toBe(true);
      }
    }
    // √x: no negative point is sampled
    expect(ballSample(PRESETS.sqrt0.f, 0, 0.1).every((x) => x >= 0)).toBe(true);
  });

  it('a value on the edge of the band counts as outside (the inequality is strict)', () => {
    expect(inBand(1.1, 1, 0.1)).toBe(false);
    expect(inBand(1.0999, 1, 0.1)).toBe(true);
    expect(inBand(NaN, 0, 1)).toBe(false);
  });

  it('a failing example is at a distance ≥ δ/100 when one exists', () => {
    for (const id of ['sign', 'removable', 'sin-recip'] as const) {
      const x = presetFails(PRESETS[id], 0.1, 0.01)!;
      expect(Math.abs(x - PRESETS[id].a)).toBeGreaterThanOrEqual(1e-4);
    }
    expect(failingPoint(sq, 1, 1, 0.1, 0.04)).toBeNull();
  });

  it('the δ ladder: 3 significant digits, index ↔ value, and the window bound', () => {
    expect(deltaAt(0)).toBe(0.0001);
    expect(deltaAt(1800)).toBe(0.01);
    expect(deltaAt(2700)).toBe(0.1);
    expect(deltaAt(3600)).toBe(1);
    for (const d of [0.05, 0.0488, 0.0489, 0.25, 0.5, 1.5, 0.0001, 0.00999]) expect(deltaAt(deltaIndex(d))).toBe(d);
    for (const id of LENS_IDS) expect(deltaAt(deltaMaxIndex(PRESETS[id]))).toBe(half(id));
    // on x² at 1 with ε = 0.1 the largest fitting ladder value is 0.0488 (δ* ≈ 0.048809)
    expect(presetFits(PRESETS.sq, 0.1, 0.0488)).toBe(true);
    expect(presetFits(PRESETS.sq, 0.1, deltaAt(deltaIndex(0.0488) + 1))).toBe(false);
  });
});
