/** The suprema, infima and the proof's sequence behind lesson 4.4's figure, filed by accuracy category. */

import { describe, expect, it } from 'vitest';
import { gridExtrema, relativeError } from '~/math/analysis';
import {
  IDS,
  PRESETS,
  WIGGLE_MAX,
  WIGGLE_MIN,
  breakKind,
  bwPoints,
  closedBounded,
  extremes,
  fitEnds,
  inDomain,
  nearMax,
  sampleDomain,
  subsequence,
  type Ends,
  type ExtremeId,
} from '~/math/extremes';

/** every end configuration a preset allows */
const configs = (id: ExtremeId): Ends[] =>
  PRESETS[id].lefts.flatMap((left) => PRESETS[id].rights.map((right) => ({ left, right })));

describe('exact identities (the lesson’s algebra)', () => {
  it('x² − 2x on [0, 3]: max 3 at x = 3 and min −1 at x = 1, from (x − 1)² − 1 (worked example 1)', () => {
    const { sup, inf } = extremes('quad', { left: 'closed', right: 'closed' });
    expect(sup).toEqual({ value: 3, at: 3, attained: true });
    expect(inf).toEqual({ value: -1, at: 1, attained: true });
    for (const x of [0, 0.5, 1, 2, 2.5, 3]) expect(PRESETS.quad.f(x)).toBe((x - 1) ** 2 - 1);
  });

  it('opening the right end of [0, 3] keeps sup 3 and loses the maximum (טענה 4.4.3 (א))', () => {
    expect(extremes('quad', { left: 'closed', right: 'open' }).sup).toEqual({ value: 3, at: 3, attained: false });
    expect(breakKind('quad', { left: 'closed', right: 'open' })).toBe('not-in-domain');
  });

  it('x on (0, 1): sup 1 and inf 0, neither attained; 1/x on (0, 1]: unbounded, min 1 at 1', () => {
    const l = extremes('line', { left: 'open', right: 'open' });
    expect(l.sup).toEqual({ value: 1, at: 1, attained: false });
    expect(l.inf).toEqual({ value: 0, at: 0, attained: false });
    const r = extremes('recip', { left: 'open', right: 'closed' });
    expect(r.sup.value).toBe(Infinity);
    expect(r.inf).toEqual({ value: 1, at: 1, attained: true });
  });

  it('x/(1 + |x|) on [0, ∞): sup 1 not attained; on [0, 10]: max 10/11 at 10 (טענה 4.4.3 (ב))', () => {
    expect(extremes('ratio', { left: 'closed', right: 'inf' }).sup).toEqual({ value: 1, at: Infinity, attained: false });
    expect(breakKind('ratio', { left: 'closed', right: 'inf' })).toBe('unbounded-domain');
    expect(extremes('ratio', { left: 'closed', right: 'closed' }).sup).toEqual({ value: 10 / 11, at: 10, attained: true });
    // the lesson's witness: f(1/ε) = 1/(1 + ε) > 1 − ε
    for (const e of [0.5, 0.1, 0.01]) expect(PRESETS.ratio.f(1 / e)).toBeGreaterThan(1 - e);
  });

  it('the jump on [0, 1]: sup 1 not attained although the interval is closed; f(1) = 0 (טענה 4.4.3 (ג))', () => {
    const e: Ends = { left: 'closed', right: 'closed' };
    expect(extremes('jump', e).sup).toEqual({ value: 1, at: 1, attained: false });
    expect(PRESETS.jump.f(1)).toBe(0);
    expect(breakKind('jump', e)).toBe('discontinuity');
    // with the left end open, the infimum 0 is still attained: at x = 1
    expect(extremes('jump', { left: 'open', right: 'closed' }).inf).toEqual({ value: 0, at: 1, attained: true });
  });

  it('a closed bounded interval with a continuous preset always attains its supremum', () => {
    for (const id of IDS) {
      if (!PRESETS[id].continuous) continue;
      for (const e of configs(id)) if (closedBounded(e)) expect(extremes(id, e).sup.attained).toBe(true);
    }
  });

  it('fitEnds keeps allowed ends and replaces the rest by the preset default (1/x has no closed left end)', () => {
    expect(fitEnds('recip', { left: 'closed', right: 'inf' })).toEqual({ left: 'open', right: 'inf' });
    expect(fitEnds('jump', { right: 'inf' })).toEqual({ left: 'closed', right: 'closed' });
    expect(inDomain('recip', { left: 'open', right: 'closed' }, 0)).toBe(false);
    expect(inDomain('quad', { left: 'closed', right: 'inf' }, 1e5)).toBe(true);
  });
});

describe('numerical agreement (candidates against a dense grid)', () => {
  it('for every preset and every allowed ends, no sample exceeds the supremum or falls below the infimum', () => {
    for (const id of IDS) {
      for (const e of configs(id)) {
        const { sup, inf } = extremes(id, e);
        const ys = sampleDomain(id, e, 20000).map(PRESETS[id].f);
        const hi = Math.max(...ys);
        const lo = Math.min(...ys);
        expect(hi).toBeLessThanOrEqual(sup.value + 1e-12);
        expect(lo).toBeGreaterThanOrEqual(inf.value - 1e-12);
        // and the grid comes close to a finite supremum: it is the least upper bound, not just a bound
        if (Number.isFinite(sup.value)) expect(sup.value - hi).toBeLessThan(1e-3 * Math.max(1, Math.abs(sup.value)));
        if (Number.isFinite(inf.value)) expect(hi - inf.value).toBeGreaterThan(0);
      }
    }
  });

  it('x·sin(1/x) on [0, 1/π]: the interior max ≈ 0.12837 at x ≈ 0.12945 and min ≈ −0.21723 at x ≈ 0.22255 match a 2·10⁶-point grid', () => {
    const g = gridExtrema(PRESETS.wiggle.f, 0, 1 / Math.PI, 2_000_001);
    expect(relativeError(g.max, WIGGLE_MAX.value)).toBeLessThan(1e-9);
    expect(relativeError(g.min, WIGGLE_MIN.value)).toBeLessThan(1e-9);
    expect(Math.abs(g.xMax - WIGGLE_MAX.x)).toBeLessThan(1e-6);
    expect(Math.abs(g.xMin - WIGGLE_MIN.x)).toBeLessThan(1e-6);
    expect(WIGGLE_MAX.value.toFixed(4)).toBe('0.1284');
    expect(WIGGLE_MAX.x.toFixed(4)).toBe('0.1294');
    expect(WIGGLE_MIN.value.toFixed(4)).toBe('-0.2172');
    expect(WIGGLE_MIN.x.toFixed(4)).toBe('0.2225');
  });
});

describe('the proof’s sequence (משפט 4.4.2)', () => {
  it('every xₙ lies in the domain and has f(xₙ) > M − 1/n, or f(xₙ) > n when M = ∞', () => {
    for (const id of IDS) {
      for (const e of configs(id)) {
        const { sup } = extremes(id, e);
        bwPoints(id, e).forEach((x, i) => {
          const n = i + 1;
          expect(x).not.toBeNull();
          expect(inDomain(id, e, x!)).toBe(true);
          const t = Number.isFinite(sup.value) ? sup.value - 1 / n : n;
          expect(PRESETS[id].f(x!)).toBeGreaterThan(t);
        });
      }
    }
  });

  it('the marked subsequence ends near the point where the supremum sits (and is empty when it sits at ∞)', () => {
    for (const id of IDS) {
      const e = PRESETS[id].ends;
      const { sup } = extremes(id, e);
      const xs = bwPoints(id, e);
      const sub = subsequence(id, xs, sup.at);
      if (!Number.isFinite(sup.at)) expect(sub).toEqual([]);
      else {
        expect(sub.length).toBeGreaterThan(2);
        expect(Math.abs(xs[sub.at(-1)! - 1]! - sup.at)).toBeLessThan((PRESETS[id].b - PRESETS[id].a) / 10);
      }
    }
  });

  it('marking: within 0.01 of the maximum point counts only where the maximum is attained', () => {
    expect(nearMax('quad', { left: 'closed', right: 'closed' }, 2.995)).toBe(true);
    expect(nearMax('quad', { left: 'closed', right: 'closed' }, 2.98)).toBe(false);
    expect(nearMax('quad', { left: 'closed', right: 'open' }, 2.995)).toBe(false);
    expect(nearMax('wiggle', { left: 'closed', right: 'closed' }, 0.13)).toBe(true);
    expect(nearMax('jump', { left: 'closed', right: 'closed' }, 0.999)).toBe(false);
  });
});
