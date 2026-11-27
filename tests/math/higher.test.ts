/** The higher derivatives behind lesson 5.4 and its figure (DerivativeLadder), filed by accuracy category. */

import { describe, expect, it } from 'vitest';
import { binomial, centralDiff, diffQuotient, factorial, relativeError } from '~/math/analysis';
import {
  PRESETS,
  ZOOMS,
  cosNth,
  derivSpan,
  expSinNth,
  family,
  familyDeriv,
  geomNth,
  leibniz,
  lnNth,
  monomialNth,
  oscillatesAtZoom,
  partialNth,
  powNth,
  sinNth,
  sinSqNth,
  smallAtZoom,
  xexNth,
  zoomWindow,
  type OrderPreset,
  type ZoomPreset,
} from '~/math/higher';

const x2sin = PRESETS.x2sin as ZoomPreset;
const x3sin = PRESETS.x3sin as ZoomPreset;
const xabs = PRESETS.xabs as ZoomPreset;
/** derivatives at 0 of sin, of e^x and of x^m */
const sin0 = (k: number) => sinNth(k, 0);
const cos0 = (k: number) => cosNth(k, 0);
const exp0 = () => 1;
const mono0 = (m: number) => (k: number) => monomialNth(m, k, 0);

describe('exact identities (the bank’s and the lesson’s numbers)', () => {
  it('Q-5.4-poly: f‴(1) = 48 for x⁶ − 3x⁴ + x, by the monomial formula of טענה 5.4.3 (א)', () => {
    const f3 = (x: number) => monomialNth(6, 3, x) - 3 * monomialNth(4, 3, x) + monomialNth(1, 3, x);
    expect(f3(1)).toBe(48);
    // f″(1) = 30 − 36 = −6 is the commonWrong "one derivative short"
    expect(monomialNth(6, 2, 1) - 3 * monomialNth(4, 2, 1)).toBe(-6);
  });

  it('Q-5.4-sin: sin⁽²⁰²⁷⁾(0) = −1, since 2027 = 4·506 + 3; the cycle has period 4, not 2', () => {
    expect(2027 % 4).toBe(3);
    expect(sinNth(2027, 0)).toBe(-1);
    for (let n = 0; n < 12; n++) for (const x of [-2, 0.3, 1.7]) expect(sinNth(n + 4, x)).toBe(sinNth(n, x));
    expect(sinNth(2, 1)).toBe(-Math.sin(1)); // not +sin: period 2 is the misconception
  });

  it('Q-5.4-leibniz-num: (x²eˣ)⁽¹⁰⁾(0) = C(10, 2)·2 = 90', () => {
    expect(leibniz(mono0(2), exp0, 10)).toBe(90);
    expect(binomial(10, 2)).toBe(45);
  });

  it('Q-5.4-leibniz-exam: (x³ sin x)⁽²⁰⁾(0) = C(20, 3)·3!·sin⁽¹⁷⁾(0) = 1140·6·1 = 6840', () => {
    expect(leibniz(mono0(3), sin0, 20)).toBe(6840);
    expect(binomial(20, 3)).toBe(1140);
    expect(sinNth(17, 0)).toBe(1);
  });

  it('(x eˣ)⁽ⁿ⁾ = (x + n)eˣ: Leibniz with f = x, g = eˣ agrees with the closed form (worked example 2)', () => {
    for (let n = 0; n <= 12; n++) {
      for (const x of [-3, -0.5, 0, 0.7, 2]) {
        const viaLeibniz = leibniz((k) => monomialNth(1, k, x), () => Math.exp(x), n);
        if (xexNth(n, x) === 0) expect(Math.abs(viaLeibniz)).toBeLessThan(1e-12);
        else expect(relativeError(viaLeibniz, xexNth(n, x))).toBeLessThan(1e-12);
      }
    }
  });

  it('((x² + 1)e⁻ˣ)⁽ⁿ⁾(0) = (−1)ⁿ(n² − n + 1), and the n with absolute value 21 is n = 5 (worked example 6)', () => {
    const q = (k: number) => [1, 0, 2][k] ?? 0; // (x² + 1)⁽ᵏ⁾(0)
    const e = (k: number) => (k % 2 === 0 ? 1 : -1); // (e⁻ˣ)⁽ᵏ⁾(0)
    for (let n = 0; n <= 20; n++) expect(leibniz(q, e, n)).toBe((n % 2 === 0 ? 1 : -1) * (n * n - n + 1));
    expect([...Array(40).keys()].filter((n) => Math.abs(leibniz(q, e, n)) === 21)).toEqual([5]);
  });

  it('(1/(x² − 1))⁽ⁿ⁾(0) is −n! for even n and 0 for odd n (worked example 3)', () => {
    for (let n = 0; n <= 10; n++) expect(partialNth(n, 0) + 0).toBe(n % 2 === 0 ? -factorial(n) : 0);
  });

  it('arctan: (1 + x²)f⁽ⁿ⁺²⁾(0) = −n(n + 1)f⁽ⁿ⁾(0) gives f⁽²ᵐ⁺¹⁾(0) = (−1)ᵐ(2m)! (workbook W-5.4-09)', () => {
    const d: number[] = [0, 1]; // arctan(0), arctan′(0)
    for (let n = 0; n + 2 <= 11; n++) d[n + 2] = -n * (n + 1) * d[n];
    for (let m = 0; 2 * m + 1 <= 11; m++) {
      expect(d[2 * m + 1]).toBe((m % 2 === 0 ? 1 : -1) * factorial(2 * m));
      expect(Math.abs(d[2 * m])).toBe(0);
    }
    expect(d[5]).toBe(24);
  });

  it('the workbook’s values: (x³ ln x)‴(1) = 11, (sin² x)⁽¹⁰⁾(0) = 512, (x² sin x)⁽⁷⁾(0) = 42, (x² ln(1 + x))⁽⁵⁾(0) = 40', () => {
    // x³ ln x: Leibniz with x³ and ln, at 1
    expect(leibniz((k) => monomialNth(3, k, 1), (k) => (k === 0 ? 0 : lnNth(k, 1)), 3)).toBe(11);
    expect(sinSqNth(10, 0)).toBe(512);
    expect(sinSqNth(2, 0)).toBe(2);
    expect(leibniz(mono0(2), sin0, 7)).toBe(42);
    expect(leibniz(mono0(2), sin0, 8)).toBe(0);
    // ln(1 + x) at 0: (ln(1 + x))⁽ᵏ⁾(0) = lnNth(k, 1)
    expect(leibniz(mono0(2), (k) => (k === 0 ? 0 : lnNth(k, 1)), 5)).toBe(40);
  });

  it('(eˣ sin x)⁽⁶⁾(0) = −8 by the closed form 2^(n/2) eˣ sin(x + nπ/4) and by Leibniz (workbook W-5.4-07)', () => {
    for (let n = 0; n <= 10; n++) {
      const viaLeibniz = leibniz(exp0, sin0, n);
      const closed = expSinNth(n, 0);
      if (viaLeibniz === 0) expect(Math.abs(closed)).toBeLessThan(1e-9);
      else expect(relativeError(closed, viaLeibniz)).toBeLessThan(1e-12);
    }
    expect(leibniz(exp0, sin0, 6)).toBe(-8);
  });

  it('(cos 2x)⁽¹⁰⁰⁾(0) = 2¹⁰⁰ and p(x) = 3x⁴ − 2x³ + 5 has p‴ = 72x − 12, p⁽⁴⁾ = 72 (worked example 1)', () => {
    expect(cosNth(100, 0)).toBe(1);
    for (const x of [-1, 0, 0.5, 2]) {
      expect(3 * monomialNth(4, 3, x) - 2 * monomialNth(3, 3, x)).toBe(72 * x - 12);
      expect(3 * monomialNth(4, 4, x) - 2 * monomialNth(3, 4, x)).toBe(72);
      expect(3 * monomialNth(4, 5, x) - 2 * monomialNth(3, 5, x)).toBe(0);
    }
    expect(cos0(4)).toBe(1);
  });

  it('x² sin(1/x): f′(1/(2πn)) = −1 and f′(1/(π/2 + 2πn)) = 2yₙ → 0 (משפט 5.4.4 (ב))', () => {
    for (let n = 1; n <= 50; n++) {
      const xn = 1 / (2 * Math.PI * n);
      const yn = 1 / (Math.PI / 2 + 2 * Math.PI * n);
      expect(Math.abs(familyDeriv(2, xn) + 1)).toBeLessThan(1e-9);
      expect(Math.abs(familyDeriv(2, yn) - 2 * yn)).toBeLessThan(1e-9);
    }
  });
});

describe('analytic limits (difference quotients at 0 against the lesson’s bounds)', () => {
  it('x² sin(1/x): |(f(h) − f(0))/h| ≤ |h|, so f′(0) = 0 (משפט 5.4.4 (א))', () => {
    let worst = 0;
    for (let k = 1; k <= 400; k++) {
      const h = (k % 2 ? 1 : -1) * 0.5 ** (k / 20);
      worst = Math.max(worst, Math.abs(diffQuotient((x) => family(2, x), 0, h)) / Math.abs(h));
    }
    expect(worst).toBeLessThanOrEqual(1 + 1e-12);
  });

  it('x³ sin(1/x): |f′(x)| ≤ 3x² + |x| → 0, so f′ is continuous at 0 (משפט 5.4.4 (ג))', () => {
    let worst = 0;
    for (let k = 1; k <= 400; k++) {
      const x = (k % 2 ? 1 : -1) * 0.5 ** (k / 20);
      worst = Math.max(worst, Math.abs(familyDeriv(3, x)) / (3 * x * x + Math.abs(x)));
    }
    expect(worst).toBeLessThanOrEqual(1 + 1e-12);
  });

  it('x|x|: the quotient of f′ = 2|x| at 0 is +2 on the right and −2 on the left (טענה 5.4.5)', () => {
    for (const h of [1e-1, 1e-3, 1e-6]) {
      expect(diffQuotient(xabs.d[1], 0, h)).toBe(2);
      expect(diffQuotient(xabs.d[1], 0, -h)).toBe(-2);
    }
  });
});

describe('convergence (every exact formula against a numerical derivative of the one before it)', () => {
  const close = (a: number, b: number) => (Math.abs(b) < 1e-6 ? Math.abs(a - b) < 1e-5 : relativeError(a, b) < 1e-5);

  it('the zoom presets: f′ and f″ are the derivatives of f and f′ away from 0', () => {
    let worst = 0;
    for (const p of [x2sin, x3sin, xabs]) {
      for (const x of [-0.37, -0.21, 0.13, 0.29, 0.4]) {
        for (const i of [0, 1]) {
          const num = centralDiff(p.d[i], x, 1e-6);
          const exact = p.d[i + 1](x);
          worst = Math.max(worst, Math.abs(exact) < 1e-6 ? Math.abs(num - exact) : relativeError(num, exact));
        }
      }
    }
    expect(worst).toBeLessThan(1e-4);
  });

  it('the order presets and the n-th derivative formulas: centralDiff of f⁽ⁿ⁾ is f⁽ⁿ⁺¹⁾', () => {
    const checks: [(n: number, x: number) => number, number[]][] = [
      [(n, x) => (PRESETS.sin as OrderPreset).nth(n, x), [-2, 0.4, 3]],
      [(n, x) => (PRESETS.geom as OrderPreset).nth(n, x), [-0.8, 0, 0.5]],
      [(n, x) => (PRESETS.xex as OrderPreset).nth(n, x), [-4, 0, 0.8]],
      [geomNth, [-0.5, 0.3]],
      [(n, x) => powNth(0.5, n, x), [0.5, 2]],
      [(n, x) => powNth(-1.5, n, x), [0.7, 3]],
      [(n, x) => (n === 0 ? Math.log(x) : lnNth(n, x)), [0.6, 2.5]],
      [partialNth, [0.3, 2.5, -3]],
      [sinSqNth, [0.2, 1.1]],
      [expSinNth, [-1, 0.5]],
    ];
    let bad = 0;
    for (const [nth, xs] of checks) for (let n = 0; n < 6; n++) for (const x of xs) if (!close(centralDiff((t) => nth(n, t), x, 1e-5), nth(n + 1, x))) bad++;
    expect(bad).toBe(0);
  });
});

describe('the figure’s windows and evidence', () => {
  it('each panel’s window holds its graph at every zoom (no clipping of f and f′ where the lesson bounds them)', () => {
    for (const p of [x2sin, x3sin, xabs]) {
      for (const Z of ZOOMS) {
        const w = zoomWindow(p, Z);
        for (const i of [0, 1]) {
          let worst = 0;
          for (let k = 0; k <= 2000; k++) {
            const x = w.x[0] + ((w.x[1] - w.x[0]) * k) / 2000;
            const y = p.d[i](x);
            if (Number.isFinite(y)) worst = Math.max(worst, Math.abs(y) / w.y[i][1]);
          }
          expect(worst).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it('zoom-oscillate: at ×100 and beyond, f′ of x² sin(1/x) still spans values near −1 and 1; at ×1 too', () => {
    for (const Z of [1, 100, 200, 500, 1000]) expect(oscillatesAtZoom(x2sin, Z)).toBe(true);
    const r = derivSpan(x2sin, 1000);
    expect(r.max).toBeLessThanOrEqual(1 + 2 * (0.4 / 1000));
  });

  it('c1-family: at ×100 and beyond, |f′| of x³ sin(1/x) on the window is below 0.01; at ×1 it is not', () => {
    for (const Z of [100, 200, 500, 1000]) expect(smallAtZoom(x3sin, Z)).toBe(true);
    expect(smallAtZoom(x3sin, 1)).toBe(false);
    expect(oscillatesAtZoom(x3sin, 100)).toBe(false);
  });
});
