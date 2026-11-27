/** Convexity behind lesson 5.9 and its figure (ChordAbove), filed by accuracy category. */

import { describe, expect, it } from 'vitest';
import { centralDiff, relativeError, secondDiff } from '~/math/analysis';
import { IDS, PRESETS, chordHeight, chordPoint, curvature, gap, minGapOnGrid, signRuns, slope, sqGap, tangent } from '~/math/convexity';

describe('exact identities (the lesson’s algebra)', () => {
  it('the gap of x² is t(1 − t)(x − y)² (טענה 5.9.1ב (ב)), on a grid of x, y, t', () => {
    const sq = PRESETS.sq.f;
    let worst = 0;
    for (const x of [-2, -1.3, 0, 0.7, 2, 4.5])
      for (const y of [-1.9, -0.5, 1, 3.3, 4])
        for (const t of [0, 0.1, 0.25, 0.5, 0.9, 1]) {
          const want = sqGap(x, y, t);
          worst = Math.max(worst, Math.abs(gap(sq, x, y, t) - want) / Math.max(1, want));
        }
    expect(worst).toBeLessThan(1e-12);
  });

  it('x = 0, y = 4, t = 1/4 on x²: z = 3, chord 12, graph 9, gap 3 (Q-5.9-gap, task chord-gap)', () => {
    expect(chordPoint(0, 4, 0.25)).toBe(3);
    expect(chordHeight(PRESETS.sq.f, 0, 4, 0.25)).toBe(12);
    expect(gap(PRESETS.sq.f, 0, 4, 0.25)).toBe(3);
    // the weights swapped (t on y inside f, on x outside): 12 − f(1) = 11, the bank's commonWrong
    expect(chordHeight(PRESETS.sq.f, 0, 4, 0.25) - PRESETS.sq.f(chordPoint(4, 0, 0.25))).toBe(11);
  });

  it('x³ with x = −2, y = 0, t = 1/2: chord −4 below the graph −1 (Q-5.9-closure, the predict)', () => {
    expect(gap(PRESETS.cube.f, -2, 0, 0.5)).toBe(-3);
  });

  it('Q-5.9-bound: 1 = ¾·0 + ¼·4, and ¾·1 + ¼·9 = 3 (weights swapped: 7; midpoint: 5)', () => {
    expect(chordPoint(0, 4, 0.75)).toBe(1);
    expect(0.75 * 1 + 0.25 * 9).toBe(3);
    expect(0.25 * 1 + 0.75 * 9).toBe(7);
  });

  it('the chord line through (x, f(x)) and (y, f(y)) has height t·f(x) + (1 − t)·f(y) over z (טענה 5.9.1א)', () => {
    let worst = 0;
    for (const id of IDS) {
      const { f, a, b } = PRESETS[id];
      const x = a + 0.2 * (b - a);
      const y = a + 0.9 * (b - a);
      for (const t of [0.1, 0.4, 0.75]) {
        const z = chordPoint(x, y, t);
        const line = f(x) + slope(f, x, y) * (z - x);
        worst = Math.max(worst, relativeError(line, chordHeight(f, x, y, t)));
      }
    }
    expect(worst).toBeLessThan(1e-12);
  });
});

describe('analytic derivatives (exact formulas against numerical probes)', () => {
  it('each preset’s f′ and f″ match centralDiff and secondDiff away from the corner of |x|', () => {
    let worst1 = 0;
    let worst2 = 0;
    for (const id of IDS) {
      const P = PRESETS[id];
      for (let i = 1; i < 40; i++) {
        const x = P.a + ((P.b - P.a) * i) / 40;
        if (id === 'abs' && Math.abs(x) < 1e-3) continue;
        worst1 = Math.max(worst1, Math.abs(P.d1(x) - centralDiff(P.f, x)) / Math.max(1, Math.abs(P.d1(x))));
        worst2 = Math.max(worst2, Math.abs(P.d2(x) - secondDiff(P.f, x)) / Math.max(1, Math.abs(P.d2(x))));
      }
    }
    expect(worst1).toBeLessThan(1e-6);
    expect(worst2).toBeLessThan(1e-3);
  });

  it('|x| has no derivative at 0, so no tangent there; x·e^(−x) has f″(2) = 0 and f′(1) = 0', () => {
    expect(tangent('abs', 0)).toBeNull();
    expect(Number.isNaN(curvature('abs', 0))).toBe(true);
    expect(PRESETS.xexp.d2(2)).toBe(0);
    expect(PRESETS.xexp.d1(1)).toBe(0);
  });

  it('x³ − 6x² + 5 has f″ = 6x − 12, of the sign of x − 2 (Q-5.9-where-convex)', () => {
    const f = (x: number) => x ** 3 - 6 * x * x + 5;
    let worst = 0;
    for (const x of [-1, 0, 1.5, 1.99, 2.01, 3, 5]) worst = Math.max(worst, Math.abs(secondDiff(f, x) - (6 * x - 12)));
    expect(worst).toBeLessThan(1e-3);
  });
});

describe('sign of the second derivative (inflection points)', () => {
  it('the listed inflections are exactly where a fine scan of f″ changes sign, and flat points do not change it', () => {
    for (const id of IDS) {
      const P = PRESETS[id];
      const found: number[] = [];
      const n = 6000;
      let prev = 0;
      for (let i = 1; i < n; i++) {
        const x = P.a + ((P.b - P.a) * i) / n;
        const s = curvature(id, x);
        if (!Number.isFinite(s) || s === 0) continue;
        if (prev && s !== prev) found.push(x);
        prev = s;
      }
      expect(found.length).toBe(P.inflections.length);
      found.forEach((x, k) => expect(Math.abs(x - P.inflections[k])).toBeLessThan(2 * ((P.b - P.a) / n)));
      for (const c of P.flat) {
        expect(PRESETS[id].d2(c)).toBe(0);
        expect(curvature(id, c - 0.01)).toBe(curvature(id, c + 0.01));
      }
    }
  });

  it('the sign runs: x³ concave then convex at 0; x·e^(−x) at 2; sin concave throughout', () => {
    expect(signRuns('cube').map((r) => r.sign)).toEqual([-1, 1]);
    expect(signRuns('xexp')).toEqual([
      { from: 0, to: 2, sign: -1 },
      { from: 2, to: 6, sign: 1 },
    ]);
    expect(signRuns('sin').map((r) => r.sign)).toEqual([-1]);
  });
});

describe('convexity on a grid (evidence, never proof)', () => {
  it('x², |x|, −ln x, x⁴ and x·e^(−x) on [2, 6] have no negative gap on the grid; sin has no positive one', () => {
    for (const id of ['sq', 'abs', 'neglog', 'quart'] as const) {
      const P = PRESETS[id];
      expect(minGapOnGrid(P.f, P.a, P.b).value).toBeGreaterThanOrEqual(-1e-12);
    }
    expect(minGapOnGrid(PRESETS.xexp.f, 2, 6).value).toBeGreaterThanOrEqual(-1e-12);
    expect(minGapOnGrid((x) => -Math.sin(x), 0, Math.PI).value).toBeGreaterThanOrEqual(-1e-12);
  });

  it('x³ on [−2, 2] and x·e^(−x) on [0, 6] have a negative gap: a counterexample to convexity', () => {
    expect(minGapOnGrid(PRESETS.cube.f, -2, 2).value).toBeLessThan(-1);
    expect(minGapOnGrid(PRESETS.xexp.f, 0, 6).value).toBeLessThan(0);
  });
});
