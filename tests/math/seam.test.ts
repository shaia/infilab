/**
 * The bookkeeping behind SeamDerivative (lesson 5.2), filed by accuracy category: the formula derivatives against an
 * independent central difference, the parameters that make each seam differentiable found on the slider grid (never
 * the closed form against itself), the one-sided limits the lesson proves against windows of quotients, and the
 * numbers the lesson and its bank quote. Every number is computed here, never copied.
 */

import { describe, expect, it } from 'vitest';
import { centralDiff, relativeError } from '~/math/analysis';
import { PRESETS, SEAM_IDS, analyse, fitDone, quotientAt, quotientTable, snap, trapSeen, valueAt } from '~/math/seam';

/** every (a, b) pair of the 0.01 slider grid of a preset with parameters */
function* grid(id: 'params' | 'exam') {
  const p = PRESETS[id];
  for (let i = Math.round(p.aRange[0] * 100); i <= Math.round(p.aRange[1] * 100); i++) {
    for (let j = Math.round(p.bRange[0] * 100); j <= Math.round(p.bRange[1] * 100); j++) yield [i / 100, j / 100] as const;
  }
}

describe('exact identities (the values the lesson computes by hand)', () => {
  it('on the params preset (x² | ax + b at 2) exactly one grid pair is differentiable: a = 4, b = −4, f′(2) = 4', () => {
    const fits = [...grid('params')].filter(([a, b]) => analyse(PRESETS.params, a, b).differentiable);
    expect(fits).toEqual([[4, -4]]);
    expect(analyse(PRESETS.params, 4, -4).deriv).toBe(4);
  });
  it('on the exam preset (x³ + ax | b/x at 1) exactly one grid pair is differentiable: a = −2, b = −1, f′(1) = 1', () => {
    const fits = [...grid('exam')].filter(([a, b]) => analyse(PRESETS.exam, a, b).differentiable);
    expect(fits).toEqual([[-2, -1]]);
    expect(analyse(PRESETS.exam, -2, -1).deriv).toBe(1);
  });
  it('continuity alone leaves a line of pairs: on params every grid pair with 2a + b = 4 is continuous', () => {
    const cont = [...grid('params')].filter(([a, b]) => analyse(PRESETS.params, a, b).continuous);
    expect(cont.length).toBeGreaterThan(5);
    // the worst residual of the continuity equation over the continuous pairs (exact 0 compared absolutely: 0.01 grid)
    expect(Math.max(...cont.map(([a, b]) => Math.abs(2 * a + b - 4)))).toBeLessThan(1e-9);
  });
  it('the trap (x² | 2x at 1, the seam on the right piece): f(1) = 2, the left limit is 1, f′₊(1) = 2, no f′₋(1)', () => {
    const s = analyse(PRESETS.trap, 0, 0);
    expect([s.fc, s.limLeft, s.dPlus, s.continuous, s.differentiable]).toEqual([2, 1, 2, false, false]);
    expect(s.dMinus).toBe(Infinity);
    // the formulas' slopes agree at 1: that is the trap
    expect(s.slopeLeft).toBe(s.slopeRight);
  });
  it('|x² − 1| at 1 has the one-sided derivatives −2 and 2 (Q-5.2-onesided); x|x| at 0 has 0 and 0', () => {
    const q = analyse(PRESETS.absq, 0, 0);
    expect([q.dMinus, q.dPlus, q.continuous, q.differentiable]).toEqual([-2, 2, true, false]);
    const x = analyse(PRESETS.xabs, 0, 0);
    expect([x.dMinus, x.dPlus, x.differentiable, x.deriv]).toEqual([0, 0, true, 0]);
  });
  it('the defaults: params (a, b) = (2, 1) jumps from 4 to 5; exam (0, 1) is continuous with a corner 3 | −1', () => {
    const p = analyse(PRESETS.params, 2, 1);
    expect([p.fc, p.limRight, p.continuous, p.dPlus]).toEqual([4, 5, false, Infinity]);
    const e = analyse(PRESETS.exam, 0, 1);
    expect([e.continuous, e.dMinus, e.dPlus, e.differentiable]).toEqual([true, 3, -1, false]);
  });
});

describe('analytic derivatives (each formula derivative against an independent central difference)', () => {
  it('dLeft and dRight agree with centralDiff on every preset, on a window around the seam', () => {
    let worst = 0;
    for (const id of SEAM_IDS) {
      const p = PRESETS[id];
      for (const [a, b] of [[p.a0, p.b0], [1.5, -2.5], [-1, 3]]) {
        for (const t of [-0.6, -0.3, -0.1, 0.1, 0.3, 0.6]) {
          const x = p.c + t; // b/x needs x > 0: every window point is ≥ 0.4
          worst = Math.max(
            worst,
            relativeError(centralDiff((u) => p.left(u, a, b), x), p.dLeft(x, a, b)),
            relativeError(centralDiff((u) => p.right(u, a, b), x), p.dRight(x, a, b)),
          );
        }
      }
    }
    // no formula derivative vanishes on these windows (checked by hand), so the relative error is meaningful
    expect(worst).toBeLessThan(1e-6);
  });
});

describe('convergence (windows of quotients approach the one-sided derivatives the lesson proves)', () => {
  it('where a one-sided derivative exists, the quotient at |h| = 10⁻⁴ is within 10⁻³ of it, on every preset', () => {
    let worst = 0;
    for (const id of SEAM_IDS) {
      const p = PRESETS[id];
      const fits: [number, number][] = id === 'params' ? [[p.a0, p.b0], [4, -4]] : id === 'exam' ? [[p.a0, p.b0], [-2, -1]] : [[0, 0]];
      for (const [a, b] of fits) {
        const s = analyse(p, a, b);
        const row = quotientTable(p, a, b)[3];
        if (Number.isFinite(s.dMinus)) worst = Math.max(worst, Math.abs(row.left - s.dMinus));
        if (Number.isFinite(s.dPlus)) worst = Math.max(worst, Math.abs(row.right - s.dPlus));
      }
    }
    expect(worst).toBeLessThan(1e-3);
  });
  it('where the side is discontinuous the quotient grows like 1/|h| with the proved sign (trap: +∞ from the left)', () => {
    const rows = quotientTable(PRESETS.trap, 0, 0);
    // (x² − 2)/(x − 1) at x = 1 − 10⁻ᵏ equals 10ᵏ + 2 − 10⁻ᵏ exactly; compare by relative error
    expect(Math.max(...rows.map((r) => relativeError(r.left, 10 ** r.k + 2 - 10 ** -r.k)))).toBeLessThan(1e-9);
    const jump = quotientTable(PRESETS.params, 2, 1);
    // (2x + 1 − 4)/(x − 2) at x = 2 + h equals 2 + 1/h: +∞ from the right
    expect(Math.max(...jump.map((r) => relativeError(r.right, 2 + 1 / r.h)))).toBeLessThan(1e-9);
  });
});

describe('the figure and its tasks', () => {
  it('the trap task sees |left quotient| > 100 at |h| = 0.01 and 0.001 and 0.0001 (101.99 at h = −0.01)', () => {
    expect(trapSeen(PRESETS.trap, 0, 0)).toBe(true);
    expect(relativeError(quotientAt(PRESETS.trap, 0, 0, -0.01), 101.99)).toBeLessThan(1e-9);
    expect(trapSeen(PRESETS.xabs, 0, 0)).toBe(false);
  });
  it('the fit tasks tick only at the differentiable pair, and the grid snap keeps values on the 0.01 grid', () => {
    expect(fitDone(PRESETS.params, 4, -4)).toBe(true);
    expect(fitDone(PRESETS.params, 3.99, -4)).toBe(false);
    expect(fitDone(PRESETS.exam, -2, -1)).toBe(true);
    expect(fitDone(PRESETS.exam, -2, -0.99)).toBe(false);
    expect(fitDone(PRESETS.xabs, 0, 0)).toBe(false);
    expect(snap(3.996, PRESETS.params.aRange)).toBe(4);
    expect(snap(-20, PRESETS.params.bRange)).toBe(-10);
    expect(Object.is(snap(-0.001, PRESETS.exam.aRange), 0)).toBe(true);
  });
  it('the value at the seam comes from the piece that holds it', () => {
    expect(valueAt(PRESETS.trap, 1, 0, 0)).toBe(2);
    expect(valueAt(PRESETS.params, 2, 2, 1)).toBe(4);
    expect(valueAt(PRESETS.params, 2.5, 2, 1)).toBe(6);
  });
});
