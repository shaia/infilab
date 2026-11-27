/** The bookkeeping behind lesson 4.2's figure (DiscontinuityZoo) and its worked numbers, filed by accuracy category. */

import { describe, expect, it } from 'vitest';
import {
  PRESETS,
  PRESET_IDS,
  ZOOMS,
  breaksIn,
  classify,
  columnRange,
  countAtLeast,
  fitsBoth,
  gcd,
  kindOf,
  maxDenominator,
  phi,
  piecesOf,
  piecewise,
  reducedPoints,
  riemann,
  riemannTaskMet,
  seams,
  snapParam,
  type Side,
} from '~/math/discontinuity';

const fin = (value: number): Side => ({ kind: 'finite', value });

describe('exact classification (definition 4.2.1, proposition 4.2.1א)', () => {
  it('equal finite one-sided limits: continuous when they equal the value, removable otherwise', () => {
    expect(classify(fin(2), fin(2), 2)).toBe('continuous');
    expect(classify(fin(2), fin(2), 0)).toBe('removable');
  });
  it('different finite one-sided limits are a jump, whatever the value (even when it equals one side)', () => {
    expect(classify(fin(0), fin(1), 1)).toBe('jump');
    expect(classify(fin(-1), fin(1), 0)).toBe('jump');
  });
  it('a one-sided limit that is infinite or does not exist makes the second kind, even if the other side is finite', () => {
    expect(classify({ kind: 'none' }, { kind: 'none' }, 0)).toBe('second');
    expect(classify({ kind: 'inf', sign: -1 }, { kind: 'inf', sign: 1 }, 0)).toBe('second');
    expect(classify(fin(0), { kind: 'none' }, 0)).toBe('second');
  });
  it('the presets are classified as the lesson proves: ⌊x⌋ at 1 and sgn at 0 jump, the hole is removable, sin(1/x) and 1/x are second kind, x·sin(1/x) is continuous', () => {
    expect(kindOf('floor')).toBe('jump');
    expect(kindOf('removable')).toBe('removable');
    expect(kindOf('sign')).toBe('jump');
    expect(kindOf('sin-recip')).toBe('second');
    expect(kindOf('recip')).toBe('second');
    expect(kindOf('xsin')).toBe('continuous');
  });
  it('every preset value is f evaluated by its own rule where that rule covers a (⌊1⌋ = 1, sgn 0 = 0)', () => {
    expect(PRESETS.floor.f(1)).toBe(PRESETS.floor.value);
    expect(PRESETS.sign.f(0)).toBe(PRESETS.sign.value);
  });
});

describe('exact identities: the piecewise preset (proposition 4.2.3)', () => {
  it('seam 0 has left limit a, value 1, right limit 1; seam 1 has left limit 2, value 2, right limit b − 1', () => {
    const [s0, s1] = seams(-2, 4.5);
    expect([s0.left, s0.value, s0.right]).toEqual([-2, 1, 1]);
    expect([s1.left, s1.value, s1.right]).toEqual([2, 2, 3.5]);
    expect(s0.kind).toBe('jump');
    expect(s1.kind).toBe('jump');
  });
  it('the seam data agree with the formula on both sides of each seam', () => {
    const a = 0.5;
    const b = 2;
    expect(piecewise(a, b, 0)).toBe(1);
    expect(piecewise(a, b, 1)).toBe(2);
    expect(piecewise(a, b, -1e-9)).toBeCloseTo(a, 8);
    expect(piecewise(a, b, 1 + 1e-9)).toBeCloseTo(b - 1, 8);
  });
  it('the function is continuous at both seams exactly for a = 1, b = 3 on the whole slider grid', () => {
    const fits: [number, number][] = [];
    for (let i = -6; i <= 10; i++) for (let j = -6; j <= 10; j++) if (fitsBoth(i / 2, j / 2)) fits.push([i / 2, j / 2]);
    expect(fits).toEqual([[1, 3]]);
  });
  it('snapping keeps the grid of halves and the slider range', () => {
    expect(snapParam(1.26)).toBe(1.5);
    expect(snapParam(9)).toBe(5);
    expect(snapParam(-7)).toBe(-3);
  });
});

describe('exact counts: Riemann’s function in integers (3.2.14, 3.2.15, theorem 4.2.6)', () => {
  it('R(1/2) = 1/2, R(6/8) = 1/4, R(0) = R(1) = 1 (lemma 3.2.14א)', () => {
    expect(riemann(1, 2).den).toBe(2);
    expect(riemann(6, 8).den).toBe(4);
    expect(riemann(0, 1).den).toBe(1);
    expect(riemann(0, 7).den).toBe(1);
    expect(riemann(3, 3).den).toBe(1);
    expect(gcd(12, 18)).toBe(6);
  });
  it('the points of [0, 1] with R ≥ 0.3 are exactly 0, 1, 1/2, 1/3, 2/3: five (as in lesson 3.2)', () => {
    expect(maxDenominator(30)).toBe(3);
    expect(reducedPoints(3)).toEqual([
      [0, 1],
      [1, 1],
      [1, 2],
      [1, 3],
      [2, 3],
    ]);
    expect(countAtLeast(30)).toBe(5);
  });
  it('with ε = 0.1 there are 33 points on or above the line: 1 + φ(1) + … + φ(10)', () => {
    expect(maxDenominator(10)).toBe(10);
    let byFormula = 1;
    for (let q = 1; q <= 10; q++) byFormula += phi(q);
    expect(byFormula).toBe(33);
    expect(countAtLeast(10)).toBe(33);
  });
  it('the count by enumeration equals 1 + Σφ(q) for every threshold k/100', () => {
    for (let k = 1; k <= 100; k++) {
      let byFormula = 1;
      for (let q = 1; q <= maxDenominator(k); q++) byFormula += phi(q);
      expect(countAtLeast(k)).toBe(byFormula);
    }
  });
  it('the task needs ε ≤ 0.1 and the exact count', () => {
    expect(riemannTaskMet(10, 33)).toBe(true);
    expect(riemannTaskMet(10, 32)).toBe(false);
    expect(riemannTaskMet(11, countAtLeast(11))).toBe(false);
    expect(riemannTaskMet(5, countAtLeast(5))).toBe(true);
  });
});

describe('drawing data (evidence only): breaks and column ranges', () => {
  it('the breaks of ⌊x⌋ in the window around 1 of half-width 2 are the integers −1, …, 3 of [−1, 3], edges included', () => {
    expect(breaksIn(PRESETS.floor, -1, 3)).toEqual([-1, 0, 1, 2, 3]);
    expect(breaksIn(PRESETS.floor, 0.5, 1.5)).toEqual([1]);
    expect(breaksIn(PRESETS.sign, -0.5, 0.5)).toEqual([0]);
  });
  it('the pieces between breaks drop the empty pieces at edge breaks and stop short of every break', () => {
    expect(piecesOf(-1, 3, breaksIn(PRESETS.floor, -1, 3), 0.25)).toEqual([
      [-0.75, -0.25],
      [0.25, 0.75],
      [1.25, 1.75],
      [2.25, 2.75],
    ]);
    // the piecewise preset: the window edges −1.5 and 2.5 are not breaks and stay
    expect(piecesOf(-1.5, 2.5, [0, 1], 0.25)).toEqual([
      [-1.5, -0.25],
      [0.25, 0.75],
      [1.25, 2.5],
    ]);
  });
  it('no drawn piece of ⌊x⌋ on a window ending at an integer holds two values: the graph has no vertical segment', () => {
    for (const [lo, hi] of [
      [-1, 3],
      [0, 2],
      [-0.5, 2],
      [0.995, 1.005],
    ]) {
      for (const [u, v] of piecesOf(lo, hi, breaksIn(PRESETS.floor, lo, hi), 1e-9)) {
        const [m, M] = columnRange(PRESETS.floor, u, v);
        expect(M).toBe(m);
      }
    }
  });
  it('where sin(1/x) turns a full period inside a column, the column range is the envelope [−1, 1]', () => {
    expect(columnRange(PRESETS['sin-recip'], 1e-3, 1.01e-3)).toEqual([-1, 1]);
    const [lo, hi] = columnRange(PRESETS.xsin, 1e-3, 1.01e-3);
    expect(hi).toBeCloseTo(1.01e-3, 12);
    expect(lo).toBeCloseTo(-1.01e-3, 12);
  });
  it('on a tame column the range is sampled: x + 1 on [1.5, 1.6] gives [2.5, 2.6]', () => {
    const [lo, hi] = columnRange(PRESETS.removable, 1.5, 1.6);
    expect(lo).toBeCloseTo(2.5, 12);
    expect(hi).toBeCloseTo(2.6, 12);
  });
  it('the zoom ladder goes from 2 down to 0.001 and every preset id has a preset', () => {
    expect(ZOOMS[0]).toBe(2);
    expect(ZOOMS.at(-1)).toBe(0.001);
    for (const id of PRESET_IDS) expect(PRESETS[id].id).toBe(id);
  });
});

describe('exact identities: the readout texts', () => {
  it('every formula and added value is pure LTR math (no Hebrew letter), and the added value is f at the point', () => {
    for (const id of PRESET_IDS) {
      const p = PRESETS[id];
      expect(p.formula).not.toMatch(/[֐-׿]/);
      if (p.valueAt) expect(p.valueAt).toBe(`f(${p.a}) = ${p.value}`);
    }
  });
});
