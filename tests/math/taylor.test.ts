/** The Taylor polynomials, remainders and Lagrange bounds behind TaylorFit (lessons 6.4, 6.5), by accuracy category. */

import { describe, expect, it } from 'vitest';
import { centralDiff, factorial, relativeError, secondDiff } from '~/math/analysis';
import {
  IDS,
  MATCH_SIN_N,
  PRESETS,
  asFraction,
  coefText,
  coefficients,
  lagrangeBound,
  maxErrorOn,
  peanoRatio,
  remainder,
  smallestN,
  smallestUniformN,
  taylorAt,
  trueError,
  type TaylorId,
} from '~/math/taylor';

/** every (preset, centre) pair the figure offers */
const pairs = IDS.flatMap((id) => PRESETS[id].centres.map((c) => [id, c.value] as [TaylorId, number]));

describe('exact identities (closed-form coefficients)', () => {
  it('eˣ around 0: Tₙ(1) is the partial sum Σ_{k≤n} 1/k! of e (to rounding: Horner and the forward sum differ in the last bits)', () => {
    let worst = 0;
    let partial = 0;
    for (let n = 0; n <= 15; n++) {
      partial += 1 / factorial(n);
      worst = Math.max(worst, relativeError(taylorAt('exp', 0, n, 1), partial));
    }
    expect(worst).toBeLessThan(1e-15);
  });

  it('the bank’s coefficients: sin T₃ = x − x³/6; (1 + x)^(−1/2) has x² coefficient 3/8; x⁴ + cos x has T₅ = 1 − x²/2 + (1 + 1/24)x⁴', () => {
    expect(coefficients('sin', 0, 3).map(asFraction)).toEqual([
      { p: 0, q: 1 },
      { p: 1, q: 1 },
      { p: 0, q: 1 },
      { p: -1, q: 6 },
    ]);
    expect(asFraction(coefficients('binom-half', 0, 2)[2])).toEqual({ p: 3, q: 8 });
    expect(coefficients('cos-plus-x4', 0, 5).map(asFraction)).toEqual([
      { p: 1, q: 1 },
      { p: 0, q: 1 },
      { p: -1, q: 2 },
      { p: 0, q: 1 },
      { p: 25, q: 24 },
      { p: 0, q: 1 },
    ]);
  });

  it('√x around 4: the coefficient of (x − 4)² is exactly −1/64 (powers of two are exact in doubles); T₁ = 2 + (x − 4)/4', () => {
    const c = coefficients('sqrt-at-4', 4, 2);
    expect(c).toEqual([2, 1 / 4, -1 / 64]);
  });

  it('ln(1 + x) around 0: c_k = (−1)^{k+1}/k, so T₃ = x − x²/2 + x³/3 (the bank’s ln x around 1, shifted)', () => {
    expect(coefficients('ln1p', 0, 3).map(asFraction)).toEqual([
      { p: 0, q: 1 },
      { p: 1, q: 1 },
      { p: -1, q: 2 },
      { p: 1, q: 3 },
    ]);
  });

  it('e^(−1/x²): every coefficient at 0 is 0, so Tₙ ≡ 0 and the error at x is f(x) itself, for every n (טענה 6.5.6א)', () => {
    expect(coefficients('flat', 0, 12).every((c) => c === 0)).toBe(true);
    const errs = [0, 3, 6, 12].map((n) => trueError('flat', 0, n, 0.5));
    expect(errs.every((e) => e === Math.exp(-4))).toBe(true);
    expect(lagrangeBound('flat', 0, 6, 0.5)).toBeNull();
    expect(smallestN('flat', 0, 0.5, 1e-3)).toBeNull();
  });

  it('the Lagrange bounds the bank writes: 3/(n + 1)! for e (a = 0, x₁ = 1, M = 3) and 0.5^{n+1}/(n + 1) for ln 1.5 (M = n!)', () => {
    let worst = 0;
    for (let n = 0; n <= 12; n++) {
      worst = Math.max(worst, relativeError(lagrangeBound('exp', 0, n, 1)!, 3 / factorial(n + 1)));
      worst = Math.max(worst, relativeError(lagrangeBound('ln1p', 0, n, 0.5)!, 0.5 ** (n + 1) / (n + 1)));
    }
    expect(worst).toBeLessThan(1e-14);
  });

  it('the readout writes coefficients exactly: 1/479001600 = 1/12!, −1/64, 3/8, e/6 around 1, ln 2 for ln(1 + x) around 1', () => {
    expect(asFraction(1 / 479001600)).toEqual({ p: 1, q: 479001600 });
    expect(coefText('exp', 0, 12)).toBe('1/479001600');
    expect(coefText('sqrt-at-4', 4, 2)).toBe('−1/64');
    expect(coefText('binom-half', 0, 2)).toBe('3/8');
    expect(coefText('exp', 1, 3)).toBe('e/6');
    expect(coefText('exp', -1, 2)).toBe('1/(2e)');
    expect(coefText('ln1p', 1, 0)).toBe('ln 2');
    expect(coefText('ln1p', 1, 2)).toBe('−1/8');
    expect(coefText('sin', Math.PI, 2)).toBe('0');
  });
});

describe('closed forms against finite differences (evidence only)', () => {
  // c₁ = f′(a) by the central difference (h = 1e-5: truncation ~1e-10, rounding ~1e-11 relative), c₂ = f″(a)/2 by the
  // second difference (h = 1e-4: rounding ~1e-8), c₃ = f‴(a)/6 by the five-point third difference (h = 1e-2:
  // truncation ~h² = 1e-4 relative). A coefficient that is exactly 0 is compared absolutely, with the same bounds.
  it('c₁, c₂, c₃ of every preset at every centre agree with the differences (tolerances 1e-6, 1e-6, 1e-3)', () => {
    let worst1 = 0;
    let worst2 = 0;
    let worst3 = 0;
    const diff = (c: number, est: number) => (c === 0 ? Math.abs(est) : relativeError(c, est));
    for (const [id, a] of pairs) {
      const f = PRESETS[id].f;
      const c = coefficients(id, a, 3);
      const h = 1e-2;
      const third = (f(a + 2 * h) - 2 * f(a + h) + 2 * f(a - h) - f(a - 2 * h)) / (2 * h ** 3);
      worst1 = Math.max(worst1, diff(c[1], centralDiff(f, a)));
      worst2 = Math.max(worst2, diff(c[2], secondDiff(f, a) / 2));
      worst3 = Math.max(worst3, diff(c[3], third / 6));
    }
    expect(worst1).toBeLessThan(1e-6);
    expect(worst2).toBeLessThan(1e-6);
    expect(worst3).toBeLessThan(1e-3);
  });

  it('the tail sum equals f − Tₙ computed directly where the subtraction loses little (|x − a| = 0.5, n ≤ 4)', () => {
    let worst = 0;
    for (const [id, a] of pairs) {
      if (id === 'flat') continue;
      for (let n = 0; n <= 4; n++)
        for (const x of [a - 0.5, a + 0.5]) {
          if (!(x > PRESETS[id].domainLo)) continue;
          worst = Math.max(worst, relativeError(remainder(id, a, n, x), PRESETS[id].f(x) - taylorAt(id, a, n, x)));
        }
    }
    expect(worst).toBeLessThan(1e-9);
  });
});

describe('the bank’s numbers (recomputed)', () => {
  it('match-sin: the smallest n with max over [−π, π] of |sin − Tₙ| below 0.01 is 9 (0.006925 at ±π; n = 7 = 8 gives 0.0752)', () => {
    expect(smallestUniformN('sin', 0, -Math.PI, Math.PI, 0.01)).toBe(MATCH_SIN_N);
    expect(MATCH_SIN_N).toBe(9);
    const e9 = maxErrorOn('sin', 0, 9, -Math.PI, Math.PI);
    const e8 = maxErrorOn('sin', 0, 8, -Math.PI, Math.PI);
    expect(Math.abs(Math.abs(e9.at) - Math.PI)).toBe(0);
    expect(relativeError(e9.max, Math.abs(Math.sin(Math.PI) - taylorAt('sin', 0, 9, Math.PI)))).toBeLessThan(1e-9);
    expect([Number(e9.max.toPrecision(4)), Number(e8.max.toPrecision(3))]).toEqual([0.006925, 0.0752]);
  });

  it('e to 10⁻⁴: n = 7 (3/8! = 7.44·10⁻⁵, 3/7! = 5.95·10⁻⁴); the true error at n = 7 is 2.79·10⁻⁵', () => {
    expect(smallestN('exp', 0, 1, 1e-4)).toBe(7);
    expect(Number(trueError('exp', 0, 7, 1).toPrecision(3))).toBe(2.79e-5);
    expect(relativeError(trueError('exp', 0, 7, 1), Math.E - taylorAt('exp', 0, 7, 1))).toBeLessThan(1e-9);
  });

  it('ln 1.5 to 10⁻³: n = 7 (bound 4.88·10⁻⁴); at n = 6 the bound is 1.116·10⁻³ and the true error 7.78·10⁻⁴', () => {
    expect(smallestN('ln1p', 0, 0.5, 1e-3)).toBe(7);
    expect(Number(lagrangeBound('ln1p', 0, 6, 0.5)!.toPrecision(4))).toBe(1.116e-3);
    expect(Number(trueError('ln1p', 0, 6, 0.5).toPrecision(3))).toBe(7.78e-4);
  });

  it('exam-2: ln 1.2 to 10⁻⁶ needs n = 7; T₃(0.2) = 0.182667 and T₃(0.2) − ln 1.2 = 3.45·10⁻⁴', () => {
    expect(smallestN('ln1p', 0, 0.2, 1e-6)).toBe(7);
    expect(Number(taylorAt('ln1p', 0, 3, 0.2).toFixed(6))).toBe(0.182667);
    expect(Number((-remainder('ln1p', 0, 3, 0.2)).toPrecision(3))).toBe(3.45e-4);
  });

  it('sin 0.1 with T₂: bound 1/6000, true error 1.6658·10⁻⁴; √1.1 with T₁ around 1: bound 0.00125, true error 0.00119', () => {
    expect(relativeError(lagrangeBound('sin', 0, 2, 0.1)!, 1 / 6000)).toBeLessThan(1e-12);
    expect(Number(trueError('sin', 0, 2, 0.1).toPrecision(5))).toBe(1.6658e-4);
    expect(relativeError(lagrangeBound('sqrt-at-4', 1, 1, 1.1)!, 0.00125)).toBeLessThan(1e-12);
    expect(Number(trueError('sqrt-at-4', 1, 1, 1.1).toPrecision(3))).toBe(0.00119);
  });
});

describe('inequalities (the theorems, at sampled points)', () => {
  it('the Lagrange bound is at least the true error for every preset, centre, n ≤ 12 and 41 points x₁ (מסקנה 6.5.2)', () => {
    let worst = Infinity;
    for (const [id, a] of pairs) {
      const P = PRESETS[id];
      if (!P.M) continue;
      for (let n = 0; n <= 12; n++)
        for (let i = 0; i <= 40; i++) {
          const x = P.x1.min + ((P.x1.max - P.x1.min) * i) / 40;
          if (x === a) continue;
          worst = Math.min(worst, lagrangeBound(id, a, n, x)! / trueError(id, a, n, x));
        }
    }
    // the tightest case is cos around π/2 at n = 12 near the centre, where |cos⁽¹³⁾| ≈ 1 = M: a ratio of 1.00002
    expect(worst).toBeGreaterThanOrEqual(1);
  });
});

describe('convergence (Peano, evidence)', () => {
  it('(f − Tₙ)/(x − a)ⁿ shrinks as x → a: at h = 10⁻⁴ it is below 2% of its value at h = 10⁻², every preset but flat, n ≤ 12', () => {
    let worst = 0;
    for (const [id, a] of pairs) {
      if (id === 'flat') continue;
      for (let n = 0; n <= 12; n++)
        for (const s of [1, -1]) {
          const far = Math.abs(peanoRatio(id, a, n, a + s * 1e-2));
          const near = Math.abs(peanoRatio(id, a, n, a + s * 1e-4));
          worst = Math.max(worst, near / far);
        }
    }
    expect(worst).toBeLessThan(0.02);
  });

  it('flat: the ratio e^(−1/x²)/xⁿ at x = 0.1 is below 10⁻³⁰ for every n ≤ 12', () => {
    const r = Math.max(...Array.from({ length: 13 }, (_, n) => Math.abs(peanoRatio('flat', 0, n, 0.1))));
    expect(r).toBeLessThan(1e-30);
  });
});
