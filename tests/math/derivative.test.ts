/**
 * The bookkeeping behind SecantToTangent (lesson 5.1), filed by accuracy category: the closed forms of the difference
 * quotient against the definition's formula, the limits the lesson proves against windows of quotients, the h ladder,
 * the task bookkeeping, and the numbers the lesson and its bank quote. Every number is computed here, never copied.
 */

import { describe, expect, it } from 'vitest';
import { centralDiff, diffQuotient, relativeError } from '~/math/analysis';
import {
  NO_VISITS,
  PRESETS,
  P_MAX,
  SECANT_IDS,
  cornerDone,
  hAt,
  hIndex,
  oscillateDone,
  quotientAt,
  quotientTable,
  secantAt,
  slopeDone,
  tangentAt,
  valueAt,
  visitCorner,
  visitOscillate,
  visitSlope,
} from '~/math/derivative';

/** every h of the slider ladder, both signs */
const LADDER = Array.from({ length: 2 * P_MAX }, (_, i) => (i < P_MAX ? hAt(i - P_MAX) : hAt(i - P_MAX + 1)));

describe('exact identities: the closed form of the quotient equals the definition formula', () => {
  it('for every preset and every h of the ladder and the table, closed form and (f(x₀ + h) − f(x₀))/h agree to 1e-9', () => {
    let worst = 0;
    for (const id of SECANT_IDS) {
      const p = PRESETS[id];
      const hs = [...LADDER, ...[1, 2, 3, 4].flatMap((k) => [10 ** -k, -(10 ** -k)])];
      for (const h of hs) worst = Math.max(worst, relativeError(quotientAt(p, h), p.quotient(h)));
    }
    expect(worst).toBeLessThan(1e-9);
  });

  it('the secant through P and Q passes through both points, and the tangent through P', () => {
    let worst = 0;
    for (const id of SECANT_IDS) {
      const p = PRESETS[id];
      for (const h of [0.5, -0.3, 0.01]) {
        worst = Math.max(worst, Math.abs(secantAt(p, h, p.x0) - valueAt(p)), Math.abs(secantAt(p, h, p.x0 + h) - p.f(p.x0 + h)));
      }
      if (p.deriv !== null) worst = Math.max(worst, Math.abs(tangentAt(p, p.x0) - valueAt(p)));
    }
    expect(worst).toBeLessThan(1e-12);
  });

  it('x³ at 1: (1 + h)³ − 1 = h(3 + 3h + h²) exactly at dyadic h, and the tangent y = 3x − 2 meets x³ again at x = −2', () => {
    for (const h of [0.5, -0.25, 0.125]) expect(((1 + h) ** 3 - 1) / h).toBe(3 + 3 * h + h * h);
    const p = PRESETS.x3;
    expect(tangentAt(p, 0)).toBe(-2);
    expect(p.f(-2)).toBe(tangentAt(p, -2));
    // x³ − 3x + 2 = (x − 1)²(x + 2) at several points
    for (const x of [-3, -2, 0, 0.5, 4]) expect(x ** 3 - 3 * x + 2).toBe((x - 1) ** 2 * (x + 2));
  });
});

describe('analytic limits: windows of quotients against the limits the lesson proves', () => {
  it('differentiable presets: |q(h) − f′(x₀)| shrinks with |h| (≤ 4|h| on the table, both sides)', () => {
    let worst = 0;
    for (const id of SECANT_IDS) {
      const p = PRESETS[id];
      if (p.deriv === null) continue;
      for (const row of quotientTable(p)) {
        worst = Math.max(worst, Math.abs(row.right - p.deriv) / row.h, Math.abs(row.left - p.deriv) / row.h);
      }
    }
    expect(worst).toBeLessThan(4);
  });

  it('the proved derivative agrees with a central-difference probe', () => {
    let worst = 0;
    for (const id of SECANT_IDS) {
      const p = PRESETS[id];
      if (p.deriv !== null) worst = Math.max(worst, relativeError(centralDiff(p.f, p.x0, 1e-5), p.deriv));
    }
    expect(worst).toBeLessThan(1e-8);
  });

  it('|x| at 0: the quotient is exactly 1 for h > 0 and −1 for h < 0 on the whole ladder', () => {
    const p = PRESETS.abs;
    expect(LADDER.every((h) => quotientAt(p, h) === (h > 0 ? 1 : -1))).toBe(true);
    expect([p.right, p.left]).toEqual([1, -1]);
  });

  it('x sin(1/x) at 0: the quotient is 1 at hₙ = 1/(π/2 + 2πn) and −1 at 1/(3π/2 + 2πn), from both sides', () => {
    const p = PRESETS.xsin;
    let worst = 0;
    for (let n = 1; n <= 200; n++) {
      const a = 1 / (Math.PI / 2 + 2 * Math.PI * n);
      const b = 1 / ((3 * Math.PI) / 2 + 2 * Math.PI * n);
      worst = Math.max(worst, Math.abs(quotientAt(p, a) - 1), Math.abs(quotientAt(p, b) + 1), Math.abs(quotientAt(p, -a) + 1), Math.abs(quotientAt(p, -b) - 1));
    }
    expect(worst).toBeLessThan(1e-9);
  });

  it('∛x at 0: the quotient is 1/∛(h²) > 0, equal to 10^(2k/3) at h = ±10⁻ᵏ, so it passes every bound', () => {
    const p = PRESETS.cbrt;
    let worst = 0;
    for (const row of quotientTable(p)) {
      const want = 10 ** ((2 * row.k) / 3);
      worst = Math.max(worst, relativeError(row.right, want), relativeError(row.left, want));
    }
    expect(worst).toBeLessThan(1e-12);
    expect(quotientAt(p, 1e-6)).toBeGreaterThan(9999);
  });

  it('sin at 0: sin h / h is within h²/6 of 1 on the table (the window looks like 1; 3.5.9 proves it)', () => {
    const p = PRESETS.sin0;
    let worst = 0;
    for (const row of quotientTable(p)) worst = Math.max(worst, Math.abs(row.right - 1) / (row.h * row.h));
    expect(worst).toBeLessThan(1 / 6 + 1e-6);
  });
});

describe('the h ladder', () => {
  it('runs from 0.001 to 1 on each side, hits 0.1 and 0.01 exactly, and hIndex inverts hAt', () => {
    expect([hAt(1), hAt(101), hAt(201), hAt(P_MAX), hAt(-P_MAX), hAt(-1)]).toEqual([0.001, 0.01, 0.1, 1, -1, -0.001]);
    expect(hAt(0)).toBe(0.001);
    let bad = 0;
    for (let p = -P_MAX; p <= P_MAX; p++) if (p !== 0 && hIndex(hAt(p)) !== p) bad++;
    expect(bad).toBe(0);
    expect(LADDER.every((h, i) => i === 0 || h > LADDER[i - 1])).toBe(true);
  });
});

describe('task bookkeeping', () => {
  it('tangent-slope needs both sides at |h| ≤ 0.01 on x³; a large h or another preset does not count', () => {
    let v = visitSlope(NO_VISITS, PRESETS.x3, 0.5);
    v = visitSlope(v, PRESETS.sq, 0.005);
    v = visitSlope(v, PRESETS.x3, 0.01);
    expect(slopeDone(v)).toBe(false);
    v = visitSlope(v, PRESETS.x3, -0.002);
    expect(slopeDone(v)).toBe(true);
  });

  it('corner needs both signs of h with |h| ≤ 0.01 on |x|', () => {
    let v = visitCorner(NO_VISITS, PRESETS.abs, -0.02);
    v = visitCorner(v, PRESETS.abs, 0.001);
    expect(cornerDone(v)).toBe(false);
    v = visitCorner(v, PRESETS.abs, -0.01);
    expect(cornerDone(v)).toBe(true);
  });

  it('oscillate needs three quotients at |h| ≤ 0.05 on x sin(1/x) spread over at least 1', () => {
    const p = PRESETS.xsin;
    let v = NO_VISITS;
    // three nearby h: sin(1/h) barely moves, so no spread
    for (const h of [0.05, 0.0499, 0.0498]) v = visitOscillate(v, p, h);
    expect(oscillateDone(v)).toBe(false);
    v = visitOscillate(v, p, 1 / (Math.PI / 2 + 2 * Math.PI * 4));
    v = visitOscillate(v, p, 1 / ((3 * Math.PI) / 2 + 2 * Math.PI * 4));
    expect(oscillateDone(v)).toBe(true);
  });
});

describe('the numbers the lesson and the bank quote', () => {
  it('Q-5.1-quot: x³ at 1 with h = 0.1 gives 3.31; f(1.1) − f(1) = 0.331', () => {
    expect(relativeError(quotientAt(PRESETS.x3, 0.1), 3.31)).toBeLessThan(1e-12);
    expect(relativeError(PRESETS.x3.f(1.1) - 1, 0.331)).toBeLessThan(1e-12);
  });

  it('Q-5.1-tangent: the tangent to x² at 3 is y = 6x − 9; Q-5.1-sqrt: (√x)′(4) = 1/4, tangent y = x/4 + 1', () => {
    expect(tangentAt(PRESETS.sq, 0)).toBe(-9);
    expect(tangentAt(PRESETS.sq, 1) - tangentAt(PRESETS.sq, 0)).toBe(6);
    expect(tangentAt(PRESETS.sqrt4, 0)).toBe(1);
    expect(tangentAt(PRESETS.sqrt4, -4)).toBe(0);
  });

  it('Q-5.1-approx: 2 + 3·0.01 = 2.03', () => {
    expect(relativeError(2 + 3 * (1.01 - 1), 2.03)).toBeLessThan(1e-12);
  });

  it('the table quotients the lesson quotes: x³ at 1 (3.31, 2.71, 3.0301), ∛x (4.64, 21.5, 100, 464)', () => {
    const t = quotientTable(PRESETS.x3);
    expect(relativeError(t[0].right, 3.31)).toBeLessThan(1e-12);
    expect(relativeError(t[0].left, 2.71)).toBeLessThan(1e-12);
    expect(relativeError(t[1].right, 3.0301)).toBeLessThan(1e-12);
    const c = quotientTable(PRESETS.cbrt).map((r) => Number(r.right.toPrecision(3)));
    expect(c).toEqual([4.64, 21.5, 100, 464]);
  });

  it('the free fall s(t) = 5t²: the average speed on [2, 2 + h] is 20 + 5h (20.5 at h = 0.1), the speed at 2 is 20', () => {
    const s = (t: number) => 5 * t * t;
    expect(relativeError(diffQuotient(s, 2, 0.1), 20.5)).toBeLessThan(1e-12);
    expect(relativeError(diffQuotient(s, 2, 1e-4), 20 + 5e-4)).toBeLessThan(1e-9);
    expect(relativeError(diffQuotient(s, 0, 2), 10)).toBeLessThan(1e-12);
  });
});
