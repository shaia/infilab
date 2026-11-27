/** The Heine probe behind lesson 4.4's figure (HeineProbe), filed by accuracy category. */

import { describe, expect, it } from 'vitest';
import { relativeError } from '~/math/analysis';
import {
  FNS,
  SEQS,
  admissible,
  envelope,
  imageLimit,
  imageTerm,
  kOf,
  seqsOf,
  term,
  verdict,
  window,
  type FnId,
  type SeqId,
} from '~/math/heine';

/** the window's tail agrees with the claimed limit: max |f(xₙ) − L| over n in (K/2, K] */
const tailGap = (fn: FnId, seq: SeqId, K: number, k: number, L: number) =>
  Math.max(...window(fn, seq, K, k).slice(K / 2).map(([, , y]) => Math.abs(y - L)));

describe('analytic limits (the values the lesson proves, against the window)', () => {
  it('sin(1/x): 1/(nπ) gives sin(nπ) = 0, 1/(π/2 + 2nπ) gives 1, 1/(3π/2 + 2nπ) gives −1, to rounding', () => {
    for (let n = 1; n <= 200; n++) {
      expect(Math.abs(imageTerm('sin-recip', 'inv-npi', n, 1))).toBeLessThan(1e-12);
      expect(Math.abs(imageTerm('sin-recip', 'inv-half', n, 1) - 1)).toBeLessThan(1e-12);
      expect(Math.abs(imageTerm('sin-recip', 'inv-3half', n, 1) + 1)).toBeLessThan(1e-12);
    }
    expect(imageLimit('sin-recip', 'inv-npi', 1)).toEqual({ kind: 'limit', value: 0 });
    expect(imageLimit('sin-recip', 'inv-half', 1)).toEqual({ kind: 'limit', value: 1 });
    expect(imageLimit('sin-recip', 'inv-3half', 1)).toEqual({ kind: 'limit', value: -1 });
  });
  it('sin(1/x) along 2/(nπ) is sin(nπ/2) = 1, 0, −1, 0, …: no limit', () => {
    const v = window('sin-recip', 'inv-pi2n', 8, 1).map(([, , y]) => Math.round(y));
    expect(v.map((t) => t + 0)).toEqual([1, 0, -1, 0, 1, 0, -1, 0]);
    expect(imageLimit('sin-recip', 'inv-pi2n', 1).kind).toBe('none');
  });
  it('sin(π/x): f(1/n) = sin(nπ) = 0, but f(2/(4n + 1)) = sin(2nπ + π/2) = 1 and f(2/(4n + 3)) = −1', () => {
    for (let n = 1; n <= 200; n++) {
      expect(Math.abs(imageTerm('sin-pi', 'recip', n, 1))).toBeLessThan(1e-12);
      expect(Math.abs(imageTerm('sin-pi', 'two-4n1', n, 1) - 1)).toBeLessThan(1e-12);
      expect(Math.abs(imageTerm('sin-pi', 'two-4n3', n, 1) + 1)).toBeLessThan(1e-12);
    }
  });
  it('sin(π/x) along c/n with c = k/10 tends to 0 exactly when k divides 10 (1/c an integer)', () => {
    for (let k = 1; k <= 30; k++) {
      const L = imageLimit('sin-pi', 'plus-c', k);
      if (10 % k === 0) {
        expect(L).toEqual({ kind: 'limit', value: 0 });
        expect(tailGap('sin-pi', 'plus-c', 60, k, 0)).toBeLessThan(1e-10);
      } else {
        expect(L.kind).toBe('none');
        // the witness of the proof: n = 1 gives sin(10π/k) ≠ 0, n = 2k gives 0
        expect(Math.abs(imageTerm('sin-pi', 'plus-c', 1, k))).toBeGreaterThan(0.05);
        expect(Math.abs(imageTerm('sin-pi', 'plus-c', 2 * k, k))).toBeLessThan(1e-9);
        expect(relativeError(imageTerm('sin-pi', 'plus-c', 1 + 2 * k, k), imageTerm('sin-pi', 'plus-c', 1, k))).toBeLessThan(1e-9);
      }
    }
  });
  it('sin(π/x) along c/n²: the same dichotomy, with the same witnesses n = 1 and n = 2k (period 2k in n)', () => {
    for (const k of [3, 4, 7, 12, 30]) {
      expect(imageLimit('sin-pi', 'plus-c2', k).kind).toBe('none');
      expect(Math.abs(imageTerm('sin-pi', 'plus-c2', 2 * k, k))).toBeLessThan(1e-8);
      expect(Math.abs(imageTerm('sin-pi', 'plus-c2', 1 + 2 * k, k) - imageTerm('sin-pi', 'plus-c2', 1, k))).toBeLessThan(1e-8);
    }
    for (const k of [1, 2, 5, 10]) expect(tailGap('sin-pi', 'plus-c2', 40, k, 0)).toBeLessThan(1e-8);
  });
  it('x·sin(1/x) is within |xₙ| of 0 on every admissible sequence (the bound of 4.4.5)', () => {
    for (const s of seqsOf('x-sin-recip')) {
      for (const k of [1, 7, 30]) {
        for (const [, x, y] of window('x-sin-recip', s, 80, k)) expect(Math.abs(y)).toBeLessThanOrEqual(Math.abs(x) + 1e-15);
        expect(imageLimit('x-sin-recip', s, k)).toEqual({ kind: 'limit', value: 0 });
      }
    }
  });
  it('H at 0: 1/n gives 1, −1/n gives 0, (−1)ⁿ/n gives 0, 1, 0, 1, …', () => {
    expect(window('heaviside', 'recip', 5, 1).map(([, , y]) => y)).toEqual([1, 1, 1, 1, 1]);
    expect(window('heaviside', 'neg-recip', 5, 1).map(([, , y]) => y)).toEqual([0, 0, 0, 0, 0]);
    expect(window('heaviside', 'alt-recip', 6, 1).map(([, , y]) => y)).toEqual([0, 1, 0, 1, 0, 1]);
    expect(imageLimit('heaviside', 'alt-recip', 1).kind).toBe('none');
  });
  it('x·D at 1: rationals 1 + 1/n give f = 1 + 1/n → 1, irrationals 1 + √2/n give 0 (D from the construction)', () => {
    expect(window('x-dirichlet-1', 'q-right', 3, 1).map(([, , y]) => y)).toEqual([2, 1.5, 1 + 1 / 3]);
    expect(window('x-dirichlet-1', 'r-right', 3, 1).map(([, , y]) => y)).toEqual([0, 0, 0]);
    expect(imageLimit('x-dirichlet-1', 'q-right', 1)).toEqual({ kind: 'limit', value: 1 });
    expect(imageLimit('x-dirichlet-1', 'r-right', 1)).toEqual({ kind: 'limit', value: 0 });
    expect(imageLimit('x-dirichlet-0', 'q-right', 1)).toEqual({ kind: 'limit', value: 0 });
  });
  it('the spike: the constant sequence 0 gives f(0) = 1, every sequence off 0 gives 0', () => {
    expect(window('spike', 'const-a', 4, 1).map(([, , y]) => y)).toEqual([1, 1, 1, 1]);
    expect(window('spike', 'half-a', 4, 1).map(([, , y]) => y)).toEqual([1, 0, 1, 0]);
    expect(imageLimit('spike', 'recip', 1)).toEqual({ kind: 'limit', value: 0 });
  });
});

describe('exact identities (the bookkeeping of Heine’s definition)', () => {
  it('every offered sequence except the two that hit a and 1 + 1/n is admissible, and its window tends to a', () => {
    for (const fn of Object.keys(FNS) as FnId[]) {
      for (const s of seqsOf(fn)) {
        const ok = admissible(s);
        expect(ok).toBe(s !== 'const-a' && s !== 'half-a' && s !== 'to-one');
        if (SEQS[s].toA) expect(Math.abs(term(fn, s, 10_000, 30) - FNS[fn].a)).toBeLessThan(3e-3);
        if (!SEQS[s].hitsA) for (let n = 1; n <= 500; n++) expect(term(fn, s, n, 7)).not.toBe(FNS[fn].a);
      }
    }
  });
  it('the verdict follows corollary 4.4.3: two limits, a divergent image, agreement, or an inadmissible slot', () => {
    expect(verdict('sin-recip', 'inv-npi', 'inv-half', 1)).toEqual({ kind: 'two-limits' });
    expect(verdict('sin-recip', 'inv-npi', 'inv-2npi', 1)).toEqual({ kind: 'agree' });
    expect(verdict('sin-recip', 'inv-pi2n', null, 1)).toEqual({ kind: 'divergent', slot: 'A' });
    expect(verdict('sin-recip', 'inv-npi', 'to-one', 1)).toEqual({ kind: 'inadmissible', slot: 'B', why: 'not-to-a' });
    expect(verdict('spike', 'const-a', 'recip', 1)).toEqual({ kind: 'inadmissible', slot: 'A', why: 'hits-a' });
    expect(verdict('sin-pi', 'recip', 'two-4n1', 1)).toEqual({ kind: 'two-limits' });
    expect(verdict('x-dirichlet-1', 'q-right', 'r-right', 1)).toEqual({ kind: 'two-limits' });
    expect(verdict('x-dirichlet-0', 'q-right', 'r-right', 1)).toEqual({ kind: 'agree' });
    expect(verdict('sin-recip', 'plus-c', null, 3)).toEqual({ kind: 'open' });
  });
  it('a function with a limit never yields two different image limits on admissible sequences (Heine ⇐ Cauchy)', () => {
    for (const fn of ['x-sin-recip', 'spike', 'x-dirichlet-0'] as FnId[]) {
      for (const s of seqsOf(fn).filter(admissible)) {
        for (const k of [1, 3, 10, 30]) {
          const L = imageLimit(fn, s, k);
          if (L.kind === 'limit') expect(L.value).toBe(FNS[fn].limit);
        }
      }
    }
  });
  it('the c slider snaps to k/10 with k in 1..30', () => {
    expect(kOf(0.3)).toBe(3);
    expect(kOf(0)).toBe(1);
    expect(kOf(9)).toBe(30);
  });
});

describe('convergence (the drawing envelope)', () => {
  it('on a column where 1/x sweeps a full period, sin(1/x) ranges over [−1, 1] exactly', () => {
    // 1/0.01 − 1/0.0107 ≈ 6.54 > 2π
    expect(envelope('sin-recip', 0.01, 0.0107)).toEqual([-1, 1]);
  });
  it('on a column far from 0, where 1/x runs over [3.226, 3.334] and sin has no turning point, the envelope is the two end values', () => {
    const [lo, hi] = envelope('sin-recip', 0.3, 0.31);
    expect(lo).toBeCloseTo(Math.sin(1 / 0.3), 12);
    expect(hi).toBeCloseTo(Math.sin(1 / 0.31), 12);
  });
  it('the envelope of x·sin(1/x) near 0 stays inside ±max|x| of the column', () => {
    const [lo, hi] = envelope('x-sin-recip', 0.001, 0.0011);
    expect(hi).toBeLessThanOrEqual(0.0011);
    expect(lo).toBeGreaterThanOrEqual(-0.0011);
  });
});
