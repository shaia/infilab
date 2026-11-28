/** The series of chapter 3's figure PartialSums (src/math/series.ts), filed by accuracy category. */

import { describe, expect, it } from 'vitest';
import { relativeError } from '~/math/analysis';
import {
  DEFAULT_PRESET,
  DEFAULT_PRESET2,
  DOMINATED,
  EPS_LADDER,
  MODES,
  N_MAX,
  SERIES,
  SERIES_IDS,
  blockSum,
  cauchyCoeffs,
  compensatedSum,
  dirichletB,
  fitsMode,
  fmt,
  groupEnds,
  groupedTerms,
  lastOutside,
  partialProducts,
  partialSums,
  productGrid,
  ratioSeq,
  remainder,
  rootSeq,
  termsOf,
  windowSupInf,
  worstBlock,
} from '~/math/series';

/** the worst relative error of f(n) against g(n) over n = from … to */
function worstRel(from: number, to: number, f: (n: number) => number, g: (n: number) => number): number {
  let w = 0;
  for (let n = from; n <= to; n++) w = Math.max(w, relativeError(f(n), g(n)));
  return w;
}

describe('exact identities', () => {
  it('3.2.2: ∑_{n=0}^N (1/2)ⁿ = 2 − 2^{−N} and ∑_{n=0}^N (−1/2)ⁿ = (1 − (−1/2)^{N+1})/(3/2)', () => {
    const h = partialSums('geom-half', N_MAX);
    const g = partialSums('geom-neg', N_MAX);
    expect(worstRel(0, N_MAX, (N) => h[N], (N) => 2 - 2 ** -N)).toBeLessThan(1e-15);
    expect(worstRel(0, N_MAX, (N) => g[N], (N) => (1 - (-0.5) ** (N + 1)) / 1.5)).toBeLessThan(1e-15);
  });

  it('3.2.3: ∑_{n=1}^N 1/(n(n+1)) = 1 − 1/(N+1), and the 2/(n(n+1)) series is twice it', () => {
    const t = partialSums('telescoping', N_MAX);
    const t2 = partialSums('tele-2', N_MAX);
    expect(worstRel(1, N_MAX, (N) => t[N], (N) => 1 - 1 / (N + 1))).toBeLessThan(1e-15);
    expect(worstRel(1, N_MAX, (N) => t2[N], (N) => 2 - 2 / (N + 1))).toBeLessThan(1e-15);
  });

  it('the closed remainders S − S_N agree with the computed partial sums', () => {
    let worst = 0;
    for (const id of ['geom-half', 'geom-neg', 'telescoping', 'tele-2'] as const) {
      const p = SERIES[id];
      const S = partialSums(id, 60);
      for (let N = p.start; N <= 60; N++) worst = Math.max(worst, Math.abs(p.sum! - S[N] - p.rem!(N)));
    }
    expect(worst).toBeLessThan(1e-14);
  });

  it('3.11.2: ∏_{n=2}^N (1 − 1/n²) = (N+1)/(2N), ∏_{n=1}^N (1 + 1/n) = N + 1, ∏_{n=2}^N (1 − 1/n) = 1/N', () => {
    const a = partialProducts('prod-tele', N_MAX);
    const b = partialProducts('prod-harm', N_MAX);
    const c = partialProducts('prod-half', N_MAX);
    expect(worstRel(2, N_MAX, (N) => a[N], (N) => (N + 1) / (2 * N))).toBeLessThan(1e-13);
    expect(worstRel(1, N_MAX, (N) => b[N], (N) => N + 1)).toBeLessThan(1e-13);
    expect(worstRel(2, N_MAX, (N) => c[N], (N) => 1 / N)).toBeLessThan(1e-13);
    expect(Math.abs(0.5 - a[50] - SERIES['prod-tele'].rem!(50))).toBeLessThan(1e-15);
  });

  it('3.10.2: the Cauchy square of ∑(1/2)ⁿ has cₙ = (n+1)/2ⁿ; (1/2)ⁿ times (−1/2)ⁿ gives 2^{−n} at even n, 0 at odd n', () => {
    const c = cauchyCoeffs('geom-half', 'geom-half', 60);
    expect(worstRel(0, 60, (n) => c[n], (n) => (n + 1) / 2 ** n)).toBeLessThan(1e-14);
    const d = cauchyCoeffs('geom-half', 'geom-neg', 60);
    let worst = 0;
    for (let n = 0; n <= 60; n++) worst = Math.max(worst, Math.abs(d[n] - (n % 2 === 0 ? 2 ** -n : 0)) * 2 ** n);
    expect(worst).toBeLessThan(1e-14);
    // the table's diagonal k + l = 3 sums to c₃ = 4/8
    const G = productGrid('geom-half', 'geom-half', 6);
    expect(G[0][3] + G[1][2] + G[2][1] + G[3][0]).toBe(0.5);
  });

  it('3.10 (E(x)E(y) = E(x+y)): the Cauchy square of ∑1/n! has cₙ = 2ⁿ/n!, the terms of ∑2ⁿ/n! (binomial theorem)', () => {
    const c = cauchyCoeffs('exp1', 'exp1', 60);
    expect(worstRel(0, 60, (n) => c[n], SERIES.exp2.a)).toBeLessThan(1e-13);
  });

  it('3.6.4: aₙ = 2^{−n+(−1)ⁿ} has a_{n+1}/aₙ = 2 (n odd), 1/8 (n even), and ⁿ√aₙ = 2^{−1+(−1)ⁿ/n}', () => {
    const p = SERIES['ratio-fails'];
    expect([1, 2, 3, 4].map(p.a)).toEqual([1 / 4, 1 / 2, 1 / 16, 1 / 8]);
    const r = ratioSeq('ratio-fails', N_MAX);
    let bad = 0;
    for (let n = 1; n < N_MAX; n++) {
      if (r[n] !== (n % 2 === 1 ? 2 : 1 / 8)) bad++;
      if (p.a(n + 1) / p.a(n) !== r[n]) bad++;
    }
    expect(bad).toBe(0);
    const root = rootSeq('ratio-fails', N_MAX);
    expect(worstRel(1, N_MAX, (n) => root[n], (n) => 2 ** (-1 + (n % 2 === 0 ? 1 : -1) / n))).toBeLessThan(1e-14);
    expect(p.ratio).toMatchObject({ sup: 2, inf: 1 / 8 });
    expect(p.root).toMatchObject({ sup: 0.5, inf: 0.5 });
  });

  it('the ratio closed forms equal a_{n+1}/aₙ computed from the terms', () => {
    let worst = 0;
    for (const id of SERIES_IDS) {
      const p = SERIES[id];
      if (!p.ratioAt) continue;
      for (let n = p.start; n < 120; n++) worst = Math.max(worst, relativeError(p.ratioAt(n), p.a(n + 1) / p.a(n)));
    }
    expect(worst).toBeLessThan(1e-12);
  });

  it('the log forms ln aₙ agree with the terms (n!/nⁿ, xⁿ/n!)', () => {
    let worst = 0;
    for (const id of SERIES_IDS) {
      const p = SERIES[id];
      if (!p.logA) continue;
      for (let n = Math.max(1, p.start); n <= 120; n++) worst = Math.max(worst, relativeError(Math.exp(p.logA(n)), p.a(n)));
    }
    expect(worst).toBeLessThan(1e-12);
  });

  it('3.3.5: the blocks series has S_{k(k+1)} = 0 and S_{k²} = 1, and every S_N lies in [0, 1]', () => {
    const S = partialSums('blocks', N_MAX);
    let worst = 0;
    for (let k = 1; k * (k + 1) <= N_MAX; k++) worst = Math.max(worst, Math.abs(S[k * (k + 1)]), Math.abs(S[k * k] - 1));
    expect(worst).toBeLessThan(1e-14);
    const { sup, inf } = windowSupInf(S, 1, N_MAX);
    expect(sup).toBeLessThan(1 + 1e-14);
    expect(inf).toBeGreaterThan(-1e-14);
  });

  it('3.3.3 / 3.3.4: Grandi in pairs gives 0, 0, …; the blocks grouped by sign give 1, −1, 1, …', () => {
    expect(groupedTerms('grandi', groupEnds('grandi', 20, 2))).toEqual(new Array(10).fill(0));
    const ends = groupEnds('blocks', 30, 0);
    expect(ends).toEqual([1, 2, 4, 6, 9, 12, 16, 20, 25, 30]);
    const g = groupedTerms('blocks', ends);
    expect(Math.max(...g.map((v, i) => Math.abs(v - (i % 2 === 0 ? 1 : -1))))).toBeLessThan(1e-14);
  });

  it('3.3.2 (ב): the block 1/(n+1) + … + 1/(2n) of the harmonic series is ≥ 1/2', () => {
    let worst = Infinity;
    for (let n = 1; 2 * n <= N_MAX; n++) worst = Math.min(worst, blockSum('harmonic', n, 2 * n));
    expect(worst).toBe(blockSum('harmonic', 1, 2));
    expect(worst).toBe(0.5);
    expect(worstBlock('harmonic', 10, 20)).toBe(blockSum('harmonic', 10, 20));
  });

  it('the band places: 1/(N+1) = 1/10 at N = 9 is outside the band, so the last place outside for ε = 0.1 is 9', () => {
    expect(lastOutside('telescoping', 0.1)).toBe(9);
    expect(lastOutside('geom-half', 0.1)).toBe(3); // 2^{−3} = 0.125 ≥ 0.1 > 2^{−4}
    expect(lastOutside('prod-tele', 0.01)).toBe(50); // 1/(2N) ≥ 1/100 ⇔ N ≤ 50
    expect(lastOutside('alt-harmonic', 0.1)).toBe(4);
    expect(lastOutside('harmonic', 0.1)).toBeNull();
    expect(lastOutside('p2', 0.1)).toBeNull();
  });
});

describe('proved inequalities, checked on the window', () => {
  it('3.8.7: |sin 1 + … + sin n| ≤ 1/sin(1/2) and |cos 2 + … + cos 2n| ≤ 1/sin 1 for n ≤ 200', () => {
    const B = dirichletB('sin-n', N_MAX);
    const C = dirichletB('cos-2n', N_MAX);
    const b = windowSupInf(B.map(Math.abs), 1, N_MAX).sup;
    const c = windowSupInf(C.map(Math.abs), 1, N_MAX).sup;
    expect(b).toBeLessThanOrEqual(1 / Math.sin(0.5));
    expect(c).toBeLessThanOrEqual(1 / Math.sin(1));
    expect(SERIES['sin-n'].dirichlet!.M).toBe(1 / Math.sin(0.5));
  });

  it('3.7.2: |ln 2 − S_N| ≤ a_{N+1} = 1/(N+1), with the sign of the first omitted term', () => {
    const S = partialSums('alt-harmonic', N_MAX);
    let bad = 0;
    for (let N = 1; N <= N_MAX; N++) {
      const r = Math.LN2 - S[N];
      if (!(Math.abs(r) <= 1 / (N + 1)) || Math.sign(r) !== (N % 2 === 0 ? 1 : -1)) bad++;
    }
    expect(bad).toBe(0);
  });

  it('3.10.5: the Cauchy square of ∑(−1)ⁿ/√(n+1) has |cₙ| ≥ 2(n+1)/(n+2)', () => {
    const c = cauchyCoeffs('sqrt-alt', 'sqrt-alt', 100);
    let worst = Infinity;
    for (let n = 0; n <= 100; n++) worst = Math.min(worst, Math.abs(c[n]) - (2 * (n + 1)) / (n + 2));
    expect(worst).toBeGreaterThanOrEqual(-1e-12);
  });

  it('3.4.2: every DOMINATED pair has 0 ≤ aₙ ≤ bₙ on the window, and so do the partial sums', () => {
    let bad = 0;
    for (const { a, b } of DOMINATED) {
      const ta = termsOf(a, N_MAX);
      const tb = termsOf(b, N_MAX);
      const sa = partialSums(a, N_MAX);
      const sb = partialSums(b, N_MAX);
      for (let n = 1; n <= N_MAX; n++) if (!(ta[n] >= 0 && ta[n] <= tb[n] && sa[n] <= sb[n])) bad++;
    }
    expect(bad).toBe(0);
  });

  it('3.11.4: 1 + S_N ≤ P_N for ∏(1 + 1/n) and ∏(1 + 1/n²)', () => {
    let bad = 0;
    for (const id of ['prod-harm', 'prod-sq'] as const) {
      const P = partialProducts(id, N_MAX);
      const S = partialSums(id, N_MAX);
      for (let N = 1; N <= N_MAX; N++) if (!(1 + S[N] <= P[N] * (1 + 1e-15))) bad++;
    }
    expect(bad).toBe(0);
  });

  it('3.7.3: the non-monotone alternating series has S_N > 2 from N = 39 on (S_{2K} = H_K − ∑1/k² rises)', () => {
    const S = partialSums('alt-nonmono', N_MAX);
    let firstAbove = 0;
    for (let N = N_MAX; N >= 1 && S[N] > 2; N--) firstAbove = N;
    expect(firstAbove).toBe(39);
  });
});

describe('convergence evidence (a window, never a proof)', () => {
  it('∑1/n²: π²/6 − S_N lies between 1/(N+1) and 1/N at N = 200 (the known value is not drawn)', () => {
    const r = Math.PI ** 2 / 6 - partialSums('p2', N_MAX)[N_MAX];
    expect(r).toBeGreaterThan(1 / (N_MAX + 1));
    expect(r).toBeLessThan(1 / N_MAX);
    expect(SERIES.p2.sum).toBeNull();
  });

  it('∑1/n! reaches e, ∑2ⁿ/n! reaches e², and the 3.6.4 series reaches 1, to rounding (known values)', () => {
    expect(relativeError(partialSums('exp1', 30)[30], Math.E)).toBeLessThan(1e-15);
    expect(relativeError(partialSums('exp2', 40)[40], Math.E ** 2)).toBeLessThan(1e-15);
    expect(relativeError(partialSums('ratio-fails', 80)[80], 1)).toBeLessThan(1e-15);
    expect(relativeError(partialSums('n2-half', 80)[80], 6)).toBeLessThan(1e-14);
  });

  it('∑sin n / n: |S_200 − (π − 1)/2| ≤ 2M/201 (Abel summation 3.8.4 bounds the tail)', () => {
    const M = SERIES['sin-n'].dirichlet!.M;
    expect(Math.abs(partialSums('sin-n', N_MAX)[N_MAX] - (Math.PI - 1) / 2)).toBeLessThanOrEqual((2 * M) / (N_MAX + 1));
  });

  it('n!/nⁿ: the ratio (n/(n+1))ⁿ and the root approach 1/e; 3ⁿn!/nⁿ has every ratio 3(n/(n+1))ⁿ > 3/e > 1', () => {
    const r = ratioSeq('fact-pow', N_MAX);
    const q = rootSeq('fact-pow', N_MAX);
    expect(relativeError(r[N_MAX - 1], 1 / Math.E)).toBeLessThan(0.003);
    expect(relativeError(q[N_MAX], 1 / Math.E)).toBeLessThan(0.02);
    const r3 = ratioSeq('fact-pow3', N_MAX);
    expect(windowSupInf(r3, 1, N_MAX - 1).inf).toBeGreaterThan(3 / Math.E);
  });

  it('3.7.4: H_N − ln N decreases and stays in (0, 1] on the window', () => {
    const H = partialSums('harmonic', N_MAX);
    let bad = 0;
    for (let N = 1; N <= N_MAX; N++) {
      const g = H[N] - Math.log(N);
      if (!(g > 0 && g <= 1)) bad++;
      if (N > 1 && !(g < H[N - 1] - Math.log(N - 1))) bad++;
    }
    expect(bad).toBe(0);
  });

  it('compensated summation: S_200 of ∑1/n² summed forward equals the sum taken backward to 1e-16', () => {
    const xs = Array.from({ length: N_MAX }, (_, i) => 1 / ((i + 1) * (i + 1)));
    const back = compensatedSum([...xs].reverse());
    expect(relativeError(partialSums('p2', N_MAX)[N_MAX], back)).toBeLessThan(2e-16);
  });
});

describe('presets and text', () => {
  it('every default preset fits its mode; sums drawn only with a citation', () => {
    for (const m of MODES) {
      expect(fitsMode(m, DEFAULT_PRESET[m])).toBe(true);
      const p2 = DEFAULT_PRESET2[m];
      if (p2) expect(fitsMode(m, p2)).toBe(true);
    }
    for (const id of SERIES_IDS) {
      const p = SERIES[id];
      if (p.sum !== null) expect(p.sumBy, id).toBeTruthy();
      if (p.rem) expect(Number.isFinite(p.sum)).toBe(true);
      if (p.kind === 'product') expect(p.factor, id).toBeDefined();
    }
  });

  it('remainder() is null without a proved finite sum', () => {
    expect(remainder('harmonic', 10)).toBeNull();
    expect(remainder('p2', 10)).toBeNull();
    expect(remainder('telescoping', 9)).toBe(0.1);
    expect(Math.abs(remainder('alt-harmonic', 10)!)).toBeLessThanOrEqual(1 / 11);
  });

  it('the ε ladder is decreasing, and fmt writes 6 digits, a typographic minus and powers of ten', () => {
    expect(EPS_LADDER.every((e, i) => i === 0 || e < EPS_LADDER[i - 1])).toBe(true);
    expect(fmt(Math.LN2)).toBe('0.693147');
    expect(fmt(-0.125)).toBe('−0.125');
    expect(fmt(Infinity)).toBe('∞');
    expect(fmt(1.5e-7)).toBe('1.5·10⁻⁷');
  });
});
