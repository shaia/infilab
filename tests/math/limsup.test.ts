/** The tails of lesson 6.1's figure (TailSup), filed by accuracy category. */

import { describe, expect, it } from 'vitest';
import { EPS_LADDER, IDS, PRESETS, aboveIn, epsValue, lastAbove, windowExtremes } from '~/math/limsup';

/** the value of a text form "p/q", "−p/q", "√3/2", "∞" */
function valueOf(t: string): number {
  const s = t.replace('−', '-');
  if (s === '∞') return Infinity;
  if (s.endsWith('√3/2')) return (s.startsWith('-') ? -1 : 1) * (Math.sqrt(3) / 2);
  const [p, q] = s.split('/').map(Number);
  return q === undefined ? p : p / q;
}

describe('exact identities', () => {
  it('(−1)ⁿ(1 + 1/n): s₃ = a₄ = 5/4, s₅ = a₆ = 7/6, s₁ = a₂ = 3/2, i₁ = a₁ = −2', () => {
    const p = PRESETS.alt;
    expect(p.supText(3)).toBe('5/4');
    expect(p.sup(3)).toBe(p.a(4));
    expect(p.supText(5)).toBe('7/6');
    expect(p.sup(5)).toBe(p.a(6));
    expect(p.supText(1)).toBe('3/2');
    expect(p.infText(1)).toBe('−2');
    expect(p.inf(1)).toBe(p.a(1));
  });

  it('(−1)ⁿ n/(n+1) + 1/n: s₁ = a₂ = 7/6, s₃ = a₄ = 21/20', () => {
    const p = PRESETS['alt-frac'];
    expect(p.supText(1)).toBe('7/6');
    expect(p.supText(3)).toBe('21/20');
    expect(p.a(2)).toBeCloseTo(7 / 6, 15);
    expect(p.a(1)).toBe(0.5);
  });

  it('the text form of every sₙ and iₙ is the number drawn', () => {
    let worst = 0;
    for (const id of IDS) {
      const p = PRESETS[id];
      for (let n = 1; n <= 60; n++) {
        const s = valueOf(p.supText(n));
        const i = valueOf(p.infText(n));
        if (s === Infinity) expect(p.sup(n)).toBe(Infinity);
        else worst = Math.max(worst, Math.abs(s - p.sup(n)));
        worst = Math.max(worst, Math.abs(i - p.inf(n)));
      }
    }
    expect(worst).toBeLessThan(1e-15);
  });

  it('6.1.2: iₙ ≤ aₙ ≤ sₙ, (sₙ) decreases and (iₙ) increases', () => {
    let bad = 0;
    for (const id of IDS) {
      const p = PRESETS[id];
      for (let n = 1; n <= 200; n++) {
        if (!(p.inf(n) <= p.a(n) && p.a(n) <= p.sup(n))) bad++;
        if (!(p.sup(n + 1) <= p.sup(n) && p.inf(n + 1) >= p.inf(n))) bad++;
      }
    }
    expect(bad).toBe(0);
  });

  it('the last place above lim sup + ε: (−1)ⁿ(1 + 1/n) at ε = 1/10 is 8, 1/n is 9, (−1)ⁿ n/(n+1) + 1/n is 2', () => {
    const tenth = EPS_LADDER[3];
    expect(epsValue(tenth)).toBe(0.1);
    expect(lastAbove('alt', tenth)).toBe(8);
    expect(lastAbove('recip', tenth)).toBe(9);
    expect(lastAbove('alt-frac', tenth)).toBe(2);
    expect(lastAbove('alt-frac', EPS_LADDER[6])).toBe(8);
    expect(lastAbove('alt', EPS_LADDER[0])).toBe(0);
    expect(lastAbove('sin3', tenth)).toBe(0);
    expect(lastAbove('alt-shift', tenth)).toBe(0);
    expect(lastAbove('pow', tenth)).toBeNull();
  });
});

describe('convergence (a window is evidence, the closed form is the value)', () => {
  const W = 20_000;
  it('a long window never exceeds sₙ nor goes below iₙ, and meets them when they are attained', () => {
    let worst = 0;
    for (const id of IDS) {
      const p = PRESETS[id];
      for (const n of [1, 2, 3, 7, 30]) {
        const { max, min } = windowExtremes(id, n, W);
        expect(max).toBeLessThanOrEqual(p.sup(n));
        expect(min).toBeGreaterThanOrEqual(p.inf(n));
        if (p.supAttained) worst = Math.max(worst, Math.abs(max - p.sup(n)));
        if (p.infAttained) worst = Math.max(worst, Math.abs(min - p.inf(n)));
        // not attained: the window comes within 3/W of the closed form (the terms approach it like 1/k or 2/k)
        if (!p.supAttained && Number.isFinite(p.sup(n))) expect(p.sup(n) - max).toBeLessThan(3 / W);
        if (!p.infAttained) expect(min - p.inf(n)).toBeLessThan(3 / W);
      }
    }
    expect(worst).toBe(0);
  });

  it('n^((−1)ⁿ) is not bounded above: every window from n reaches past n + W − 2', () => {
    for (const n of [1, 5, 40]) expect(windowExtremes('pow', n, W).max).toBeGreaterThanOrEqual(n + W - 2);
  });

  it('sₙ and iₙ approach the stated lim sup and lim inf', () => {
    let worst = 0;
    for (const id of IDS) {
      const p = PRESETS[id];
      const n = 100_000;
      if (Number.isFinite(p.limsup)) worst = Math.max(worst, Math.abs(p.sup(n) - p.limsup));
      worst = Math.max(worst, Math.abs(p.inf(n) - p.liminf));
    }
    expect(worst).toBeLessThan(2e-5);
  });
});

describe('exact predicates against the doubles', () => {
  it('"aₙ > L + ε" by integers agrees with the doubles away from the boundary, and the boundary is a term on the band edge', () => {
    let disagree = 0;
    for (const id of IDS) {
      const p = PRESETS[id];
      if (!Number.isFinite(p.limsup)) continue;
      for (const e of EPS_LADDER) {
        const edge = p.limsup + epsValue(e);
        const exact = new Set(aboveIn(id, e, 400));
        for (let n = 1; n <= 400; n++) {
          const gap = p.a(n) - edge;
          if (Math.abs(gap) < 1e-12) {
            if (exact.has(n)) disagree++; // on the edge: not strictly above
          } else if (gap > 0 !== exact.has(n)) disagree++;
        }
        const last = lastAbove(id, e)!;
        for (let n = last + 1; n <= 400; n++) if (p.above(n, e)) disagree++;
      }
    }
    expect(disagree).toBe(0);
  });
});
