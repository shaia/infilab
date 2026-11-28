/** Rearrangements of lesson 3.9's figure (Rearrange), filed by accuracy category. */

import { describe, expect, it } from 'vitest';
import {
  HORIZON_MAX,
  MODES,
  PRESETS,
  PRESET_IDS,
  REFERENCE,
  blocksText,
  isFrontierPrefix,
  knownLimit,
  overshoot,
  rearrange,
  term,
  type Target,
} from '~/math/rearrange';

const TARGETS: Target[] = [-2, -1, -0.5, 0, 0.5, 0.8, 1, 1.5, 2, 3, 'inf', '-inf', 'osc'];

/** harmonic numbers H_n by Kahan summation */
function H(n: number): number {
  let s = 0;
  let c = 0;
  for (let k = 1; k <= n; k++) {
    const y = 1 / k - c;
    const t = s + y;
    c = t - s - y;
    s = t;
  }
  return s;
}

describe('exact identities', () => {
  it('every order is a prefix of an injection that skips no index below its positive or negative frontier', () => {
    const bad: string[] = [];
    for (const id of PRESET_IDS)
      for (const mode of MODES)
        for (const target of mode === 'greedy' ? TARGETS : [1])
          for (const [p, q] of mode === 'blocks' ? [[1, 2], [1, 4], [4, 1], [3, 5]] : [[2, 1]]) {
            const r = rearrange(id, mode, 600, { target, p, q });
            if (!isFrontierPrefix(r) || r.order.length !== 600 || r.J + r.K !== 600) bad.push(`${id}/${mode}/${target}/${p}:${q}`);
          }
    expect(bad).toEqual([]);
  });

  it('the next term is the one the same rule takes at step N + 1', () => {
    const bad: string[] = [];
    for (const id of PRESET_IDS)
      for (const mode of MODES)
        for (const target of mode === 'greedy' ? TARGETS : [1]) {
          const short = rearrange(id, mode, 99, { target, p: 3, q: 2 });
          const long = rearrange(id, mode, 100, { target, p: 3, q: 2 });
          if (short.next !== long.order[99]) bad.push(`${id}/${mode}/${target}`);
        }
    expect(bad).toEqual([]);
  });

  it('the orders of 3.9.5 and of the bank: two-one, one positive and two negatives, one and four', () => {
    expect(rearrange('alt-harmonic', 'two-one', 9).order).toEqual([1, 3, 2, 5, 7, 4, 9, 11, 6]);
    expect(rearrange('alt-harmonic', 'blocks', 6, { p: 1, q: 2 }).order).toEqual([1, 2, 4, 3, 6, 8]);
    expect(rearrange('alt-harmonic', 'blocks', 10, { p: 1, q: 4 }).order).toEqual([1, 2, 4, 6, 8, 3, 10, 12, 14, 16]);
    expect(rearrange('alt-harmonic', 'natural', 5).order).toEqual([1, 2, 3, 4, 5]);
    // 1 + 1/3 − 1/2 = 5/6
    expect(rearrange('alt-harmonic', 'two-one', 3).sums[3]).toBeCloseTo(5 / 6, 15);
  });

  it('Q-3.9-greedy: towards L = 2 the first block takes 8 positive terms (S₇ ≈ 1.955, S₈ ≈ 2.022)', () => {
    const r = rearrange('alt-harmonic', 'greedy', 12, { target: 2 });
    expect(r.order.slice(0, 9)).toEqual([1, 3, 5, 7, 9, 11, 13, 15, 2]);
    expect(r.crossings[0]).toBe(8);
    expect(r.sums[7]).toBeCloseTo(1.955133755, 8);
    expect(r.sums[8]).toBeCloseTo(2.021800422, 8);
  });

  it('greedy towards ∞ (−∞) takes one negative (positive) term each time S passes the next level', () => {
    const up = rearrange('alt-harmonic', 'greedy', 600, { target: 'inf' });
    const down = rearrange('alt-harmonic', 'greedy', 600, { target: '-inf' });
    // the negative terms used are exactly the passes of levels 1, 2, …: K = level − 1
    expect(up.K).toBe(up.level - 1);
    expect(down.J).toBe(down.level - 1);
    expect(up.level).toBeGreaterThanOrEqual(4);
    expect(down.level).toBeGreaterThanOrEqual(3);
  });

  it('the stuck certificate of abs-conv: after it, every drawn term has one sign', () => {
    const bad: string[] = [];
    for (const target of TARGETS) {
      const r = rearrange('abs-conv', 'greedy', 2000, { target });
      if (r.stuckAt === null) continue;
      const after = r.terms.slice(r.stuckAt);
      if (after.some((a) => Math.sign(a) !== r.stuckSign)) bad.push(String(target));
    }
    expect(bad).toEqual([]);
    // L = 1: 1, 1/9 (S > 1), −1/4, 1/25, 1/49: S₅ ≈ 0.9214, and S₅ + 1/(2·(2·4 − 1)) = 0.9928 ≤ 1
    const one = rearrange('abs-conv', 'greedy', 60, { target: 1 });
    expect(one.order.slice(0, 5)).toEqual([1, 3, 2, 5, 7]);
    expect(one.stuckAt).toBe(5);
    expect(one.stuckSign).toBe(1);
    // L = 2 is out of reach from the start: 0 + 3/2 ≤ 2
    expect(rearrange('abs-conv', 'greedy', 10, { target: 2 }).stuckAt).toBe(0);
  });

  it('a conditionally convergent series is never certified stuck (both tails are infinite, 3.8.3)', () => {
    let stuck = 0;
    for (const id of ['alt-harmonic', 'alt-sqrt'] as const)
      for (const target of TARGETS) if (rearrange(id, 'greedy', 2000, { target, horizon: 5000 }).stuckAt !== null) stuck++;
    expect(stuck).toBe(0);
  });

  it('blocks text: the bank cases 1:2, 1:4, 4:1 and the generic form', () => {
    expect(blocksText(1, 2)).toBe('½·ln 2');
    expect(blocksText(1, 4)).toBe('0');
    expect(blocksText(4, 1)).toBe('2·ln 2');
    expect(blocksText(3, 5)).toBe('ln 2 + ½·ln(3/5)');
    expect(knownLimit('alt-harmonic', 'blocks', { p: 1, q: 4 }).kind).toBe('none');
    expect(knownLimit('alt-harmonic', 'blocks', { p: 1, q: 4, blocksExact: true }).value).toBe(0);
    expect(knownLimit('alt-sqrt', 'natural').kind).toBe('none');
    expect(knownLimit('abs-conv', 'greedy', { target: 2 }).kind).toBe('reference');
  });
});

describe('proved bounds', () => {
  it('3.9.4 overshoot: S_n − L ≤ last positive used when S_n > L; L − S_n < last negative used when S_n ≤ L', () => {
    let worst = -Infinity;
    let checked = 0;
    for (const id of ['alt-harmonic', 'alt-sqrt'] as const)
      for (const L of [-2, -1, 0, 0.5, 1, 2, 3]) {
        const r = rearrange(id, 'greedy', 2000, { target: L });
        for (let n = 1; n <= 2000; n++) {
          const b = overshoot(r, L, n);
          if (b === null) continue;
          checked++;
          worst = Math.max(worst, Math.abs(r.sums[n] - L) - b);
        }
      }
    expect(checked).toBeGreaterThan(20000);
    expect(worst).toBeLessThanOrEqual(1e-12);
  });

  it('the tail bounds of abs-conv are upper bounds of the true remaining sums', () => {
    let worst = -Infinity;
    for (const J of [0, 1, 2, 5, 50, 500]) {
      let s = 0;
      for (let j = J + 1; j <= J + 400_000; j++) s += 1 / ((2 * j - 1) * (2 * j - 1));
      worst = Math.max(worst, s - PRESETS['abs-conv'].posTail(J));
    }
    for (const K of [0, 1, 2, 5, 50, 500]) {
      let s = 0;
      for (let k = K + 1; k <= K + 400_000; k++) s += 1 / (4 * k * k);
      worst = Math.max(worst, s - PRESETS['abs-conv'].negTail(K));
    }
    expect(worst).toBeLessThan(0);
  });
});

describe('convergence', () => {
  it('3.7.5 and 3.7.2: the natural order of alt-harmonic is within 1/(N + 1) of ln 2', () => {
    let worst = 0;
    for (const N of [10, 101, 1000, 2000]) {
      const r = rearrange('alt-harmonic', 'natural', N);
      worst = Math.max(worst, Math.abs(r.sums[N] - Math.LN2) * (N + 1));
    }
    expect(worst).toBeLessThanOrEqual(1);
  });

  it('3.9.5: S_{3m} of two-one is within 1/m of (3/2) ln 2 (γ_n − γ < 1/n from 3.7.4)', () => {
    let worst = 0;
    for (const m of [10, 100, 666]) {
      const r = rearrange('alt-harmonic', 'two-one', 3 * m);
      worst = Math.max(worst, Math.abs(r.sums[3 * m] - 1.5 * Math.LN2) * m);
    }
    expect(worst).toBeLessThanOrEqual(1);
    // the identity behind it: S_{3m} = H_{4m} − ½H_{2m} − ½H_m
    const m = 500;
    expect(rearrange('alt-harmonic', 'two-one', 3 * m).sums[3 * m]).toBeCloseTo(H(4 * m) - H(2 * m) / 2 - H(m) / 2, 12);
  });

  it('the bank orders 1:2 and 1:4 approach ½ ln 2 and 0 (Q-3.9-half, Q-3.9-zero)', () => {
    const half = rearrange('alt-harmonic', 'blocks', 1998, { p: 1, q: 2 });
    const zero = rearrange('alt-harmonic', 'blocks', 2000, { p: 1, q: 4 });
    expect(Math.abs(half.sums[1998] - Math.LN2 / 2)).toBeLessThan(2e-3);
    expect(Math.abs(zero.sums[2000])).toBeLessThan(2e-3);
  });

  it('3.9.4 as evidence: after 2000 greedy terms alt-harmonic is within 1e-3 of L for L ∈ [0, 2], 0.06 for L ∈ [−2, 3]', () => {
    // far targets use one sign rarely (L = −2: 10 positive terms in 2000), so the last term of that sign, which
    // bounds the overshoot, is still large: 1/19 at L = −2, 1/40 at L = 3
    let near = 0;
    let far = 0;
    for (const L of [-2, -1, 0, 0.5, 1, 2, 3]) {
      const r = rearrange('alt-harmonic', 'greedy', 2000, { target: L });
      const e = Math.abs(r.sums[2000] - L);
      if (L >= 0 && L <= 2) near = Math.max(near, e);
      else far = Math.max(far, e);
    }
    expect(near).toBeLessThan(1e-3);
    expect(far).toBeLessThan(0.06);
  });

  it('3.9.3 as evidence: on abs-conv, natural, two-one and blocks end within 1e-3 of the reference sum', () => {
    const ref = REFERENCE['abs-conv']!;
    let worst = 0;
    for (const [mode, p, q] of [['natural', 1, 1], ['two-one', 2, 1], ['blocks', 1, 3], ['blocks', 5, 1]] as const) {
      const r = rearrange('abs-conv', mode, 1998, { p, q });
      worst = Math.max(worst, Math.abs(r.sums[1998] - ref.value));
    }
    expect(worst).toBeLessThan(1e-3);
  });

  it('the reference sum of abs-conv: within its Leibniz bound of π²/12 (a check from outside the course)', () => {
    const ref = REFERENCE['abs-conv']!;
    expect(ref.error).toBeLessThan(2.5e-9);
    expect(Math.abs(ref.value - Math.PI ** 2 / 12)).toBeLessThanOrEqual(ref.error);
  });

  it('every target on the slider grid gets a certified stuck step on abs-conv within the horizon', () => {
    const missing: number[] = [];
    for (let i = -40; i <= 60; i++) {
      const L = i / 20;
      if (rearrange('abs-conv', 'greedy', 60, { target: L, horizon: HORIZON_MAX }).stuckAt === null) missing.push(L);
    }
    expect(missing).toEqual([]);
  });

  it('the natural terms alternate in sign with |aₙ| decreasing (the hypothesis of 3.7.1)', () => {
    let bad = 0;
    for (const id of PRESET_IDS)
      for (let n = 1; n < 500; n++) {
        if (Math.sign(term(id, n)) === Math.sign(term(id, n + 1))) bad++;
        if (!(PRESETS[id].b(n + 1) < PRESETS[id].b(n))) bad++;
      }
    expect(bad).toBe(0);
  });
});
