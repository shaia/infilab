/** Cauchy condensation (lesson 3.5's figure, Condensation), filed by accuracy category. */

import { describe, expect, it } from 'vitest';
import {
  IDS,
  P_MAX,
  P_MIN,
  P_STEP,
  PRESETS,
  condensed,
  condensedClosed,
  condensedRatio,
  exactTexts,
  rangeSum,
  snapP,
  table,
  term,
} from '~/math/condensation';
import { relativeError } from '~/math/analysis';

/** every p of the slider's grid, in hundredths */
const GRID: number[] = [];
for (let h = P_MIN; h <= P_MAX; h += P_STEP) GRID.push(h);
const KMAX = 9;

describe('exact identities', () => {
  it('the p grid is 0.5 … 3 by 0.05, and snapping lands on it', () => {
    expect(GRID.length).toBe(51);
    expect(snapP(2)).toBe(200);
    expect(snapP(1.02)).toBe(100);
    expect(snapP(1.03)).toBe(105);
    expect(snapP(0.1)).toBe(P_MIN);
    expect(snapP(7)).toBe(P_MAX);
  });

  it('3.5.2 for integer p: the condensed term 2ᵏ·a(2ᵏ) is exactly (2^(1−p))ᵏ, for k ≤ 30', () => {
    let bad = 0;
    for (const ph of [100, 200, 300])
      for (let k = 0; k <= 30; k++) if (condensed('p-real', ph, k) !== 2 ** (k * (1 - ph / 100))) bad++;
    expect(bad).toBe(0);
  });

  it('harmonic: every block has lower bound exactly 1/2 and upper bound exactly 1; Tₖ = k + 1', () => {
    const { blocks, rows } = table('harmonic', 0, KMAX);
    expect(blocks.every((b) => b.lower === 0.5 && b.upper === 1)).toBe(true);
    expect(rows.every((r) => r.T === r.k + 1)).toBe(true);
    expect(exactTexts('harmonic', 0, 3)).toEqual({ lower: '1/2', upper: '1', T: '4' });
  });

  it('1/n²: lower = 2^(−(k+2)), upper = 2^(−k), Tₖ = 2 − 2^(−k) exactly', () => {
    const { blocks, rows } = table('p2', 0, KMAX);
    expect(blocks.every((b) => b.lower === 2 ** -(b.k + 2) && b.upper === 2 ** -b.k)).toBe(true);
    expect(rows.every((r) => r.T === 2 - 2 ** -r.k)).toBe(true);
    expect(exactTexts('p2', 0, 3)).toEqual({ lower: '1/32', upper: '1/8', T: '15/8' });
    expect(exactTexts('p-real', 300, 2)).toEqual({ lower: '1/128', upper: '1/16', T: '21/16' });
    expect(exactTexts('p-real', 150, 2)).toBeNull();
    expect(exactTexts('nlog', 0, 2)).toBeNull();
  });

  it('the blocks tile the series: block k is [2ᵏ, 2ᵏ⁺¹ − 1], the first block starts at the first index', () => {
    let bad = 0;
    for (const id of IDS) {
      const { blocks } = table(id, 150, KMAX);
      if (blocks[0].from !== PRESETS[id].n0 || blocks[0].k !== PRESETS[id].k0) bad++;
      for (let i = 0; i < blocks.length; i++) {
        const b = blocks[i];
        if (b.from !== 2 ** b.k || b.to !== 2 ** (b.k + 1) - 1) bad++;
        if (i > 0 && b.from !== blocks[i - 1].to + 1) bad++;
      }
    }
    expect(bad).toBe(0);
  });

  it('3.5.1 (the proof): 2ᵏa(2ᵏ⁺¹) ≤ Bₖ ≤ 2ᵏa(2ᵏ) for every block shown, every preset and every p of the grid', () => {
    let bad = 0;
    for (const id of IDS)
      for (const ph of GRID)
        for (const b of table(id, ph, KMAX).blocks) if (!(b.lower <= b.sum && b.sum <= b.upper)) bad++;
    expect(bad).toBe(0);
  });

  it('3.5.1 (the proof): S_{2ᵏ⁺¹−1} ≤ Tₖ ≤ 2S_{2ᵏ} for every row, every preset and every p of the grid', () => {
    let bad = 0;
    for (const id of IDS) for (const ph of GRID) for (const r of table(id, ph, KMAX).rows) if (!(r.S <= r.T && r.T <= r.S2)) bad++;
    expect(bad).toBe(0);
  });

  it('the terms decrease strictly from the first index (the hypothesis of 3.5.1)', () => {
    let bad = 0;
    for (const id of IDS)
      for (const ph of GRID) for (let n = PRESETS[id].n0; n < 2 ** (KMAX + 1); n++) if (!(term(id, ph, n + 1) < term(id, ph, n))) bad++;
    expect(bad).toBe(0);
  });
});

describe('analytic closed forms (rounding only)', () => {
  it('the condensed term agrees with its closed form (2^(1−p))ᵏ or 1/(k ln 2)^p to 1e-13, on the whole grid', () => {
    let worst = 0;
    for (const id of IDS)
      for (const ph of GRID)
        for (let k = PRESETS[id].k0; k <= 20; k++) worst = Math.max(worst, relativeError(condensed(id, ph, k), condensedClosed(id, ph, k)));
    expect(worst).toBeLessThan(1e-13);
  });

  it('the condensed 1/n^p series is geometric: c_{k+1}/cₖ = 2^(1−p); ½ exactly at p = 2, 1 at p = 1', () => {
    let worst = 0;
    for (const ph of GRID) {
      const q = condensedRatio('p-real', ph)!;
      for (let k = 0; k < 20; k++) worst = Math.max(worst, relativeError(condensed('p-real', ph, k + 1) / condensed('p-real', ph, k), q));
    }
    expect(worst).toBeLessThan(1e-13);
    expect(condensedRatio('p-real', 200)).toBe(0.5);
    expect(condensedRatio('p-real', 100)).toBe(1);
    expect(condensedRatio('p2', 150)).toBe(0.5);
    expect(condensedRatio('nlog', 150)).toBeNull();
  });

  it('the ln presets: cₖ = 1/(k ln 2) for 1/(n ln n), 1/(k ln 2)² for 1/(n (ln n)²); fixed presets ignore the slider', () => {
    expect(relativeError(condensed('nlog', 50, 5), 1 / (5 * Math.LN2))).toBeLessThan(1e-14);
    expect(relativeError(condensed('nlog2', 300, 5), 1 / (5 * Math.LN2) ** 2)).toBeLessThan(1e-14);
    expect(condensed('nlog-real', 100, 7)).toBe(condensed('nlog', 250, 7));
    expect(condensed('p-real', 200, 6)).toBe(condensed('p2', 50, 6));
  });
});

describe('convergence of the sums (Kahan accuracy; evidence, not proof)', () => {
  it('Kahan: the partial sum of 1/n² to N = 10⁶ lies in π²/6 − (1/N, 1/(N+1)) (the tail bounds), to 1e-15', () => {
    const N = 1_000_000;
    const S = rangeSum((n) => 1 / (n * n), 1, N);
    const tail = (Math.PI * Math.PI) / 6 - S;
    expect(tail).toBeGreaterThan(1 / (N + 1) - 1e-15);
    expect(tail).toBeLessThan(1 / N + 1e-15);
  });

  it('the table sums agree with direct summation of the terms', () => {
    let worst = 0;
    for (const id of IDS) {
      const ph = 135;
      const { rows, blocks } = table(id, ph, KMAX);
      const last = rows[rows.length - 1];
      const direct = rangeSum((n) => term(id, ph, n), PRESETS[id].n0, blocks[blocks.length - 1].to);
      worst = Math.max(worst, relativeError(last.S, direct));
      const blockTotal = rangeSum((i) => blocks[i].sum, 0, blocks.length - 1);
      worst = Math.max(worst, relativeError(blockTotal, direct));
    }
    expect(worst).toBeLessThan(1e-14);
  });
});
