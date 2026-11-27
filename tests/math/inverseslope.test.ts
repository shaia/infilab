/** The slope of an inverse function behind lesson 5.3's figure (InverseSlope), filed by accuracy category. */

import { describe, expect, it } from 'vitest';
import { centralDiff, relativeError } from '~/math/analysis';
import { PRESETS, PRESET_IDS, TASKS, inverseAt, inverseSlopeAt, reading, snapX } from '~/math/inverseslope';

describe('exact identities (the values the lesson computes by hand)', () => {
  it('x³ + x at 1: f(1) = 2, f′(1) = 4, so the mirrored slope at (2, 1) is exactly 1/4', () => {
    expect(reading(PRESETS.cubicx, 1)).toEqual({ x0: 1, y0: 2, m: 4, inv: 0.25 });
  });
  it('x³ at 0: f′(0) = 0, so the mirrored line is vertical (no slope)', () => {
    expect(reading(PRESETS.cube, 0)).toEqual({ x0: 0, y0: 0, m: 0, inv: null });
    expect(inverseSlopeAt(PRESETS.cube, 0)).toBeNull();
  });
  it('eˣ at 0: f′(0) = 1, so ln′(1) = 1', () => {
    expect(reading(PRESETS.exp, 0)).toEqual({ x0: 0, y0: 1, m: 1, inv: 1 });
  });
});

describe('the theorem against the closed forms (1/f′(f⁻¹(y)) with f⁻¹ by bisection, never a closed form against itself)', () => {
  it('ln′(y) = 1/y, arcsin′(y) = 1/√(1 − y²), arctan′(y) = 1/(1 + y²) on a grid of each window', () => {
    let worst = 0;
    let where = '';
    for (const id of ['exp', 'sin', 'tan'] as const) {
      const fn = PRESETS[id];
      const a = fn.f(fn.lo);
      const b = fn.f(fn.hi);
      for (let k = 1; k < 80; k++) {
        const y = a + ((b - a) * k) / 80;
        const e = relativeError(inverseSlopeAt(fn, y)!, fn.closed!.d(y));
        if (e > worst) [worst, where] = [e, `${id} at y = ${y}`];
      }
    }
    expect(worst, where).toBeLessThan(1e-9);
  });
  it('the bank numbers: (f⁻¹)′(2) = 1/4 for x³ + x, and arcsin′(0.6) = 1.25', () => {
    expect(relativeError(inverseSlopeAt(PRESETS.cubicx, 2)!, 0.25)).toBeLessThan(1e-10);
    expect(relativeError(inverseSlopeAt(PRESETS.sin, 0.6)!, 1.25)).toBeLessThan(1e-10);
  });
});

describe('convergence of the probes (the exact f′ against a central difference; f⁻¹(f(x)) = x)', () => {
  it('every preset’s f′ agrees with a central difference on the 0.05 grid of its window', () => {
    let worst = 0;
    let where = '';
    for (const id of PRESET_IDS) {
      const fn = PRESETS[id];
      const n = Math.round((fn.hi - fn.lo) / 0.05);
      for (let k = 0; k <= n; k++) {
        const x = fn.lo + ((fn.hi - fn.lo) * k) / n;
        const exact = fn.fp(x);
        // f′ vanishes only for x³ at 0, where the central difference of x³ is exactly 3x² + h² (h = 1e-5): compared
        // absolutely there, with the bound 1e-9 > h²
        const e = Math.abs(exact) < 1e-6 ? Math.abs(centralDiff(fn.f, x) - exact) : relativeError(centralDiff(fn.f, x), exact);
        if (e > worst) [worst, where] = [e, `${id} at x = ${x}`];
      }
    }
    expect(worst, where).toBeLessThan(1e-6);
  });
  it('every preset is strictly increasing on its window, and f⁻¹(f(x)) returns x within 1e-10', () => {
    let worst = 0;
    let monotone = true;
    for (const id of PRESET_IDS) {
      const fn = PRESETS[id];
      let prev = -Infinity;
      const n = Math.round((fn.hi - fn.lo) / 0.01);
      for (let k = 0; k <= n; k++) {
        const x = Math.round((fn.lo + k * 0.01) * 100) / 100;
        const y = fn.f(x);
        if (!(y > prev)) monotone = false;
        prev = y;
        worst = Math.max(worst, Math.abs(inverseAt(fn, y)! - x));
      }
    }
    expect(monotone).toBe(true);
    expect(worst).toBeLessThan(1e-10);
  });
});

describe('the figure’s grid and tasks', () => {
  it('x₀ snaps to the 0.01 grid inside the window', () => {
    expect(snapX(PRESETS.sin, 2)).toBe(1.57);
    expect(snapX(PRESETS.cubicx, 0.996)).toBe(1);
    expect(snapX(PRESETS.exp, -5)).toBe(-2);
  });
  it('values outside f([lo, hi]) have no preimage', () => {
    expect(inverseAt(PRESETS.sin, 1.01)).toBeNull();
    expect(inverseAt(PRESETS.exp, 0)).toBeNull();
  });
  it('each task is hit at its answer and missed just outside it, on its preset only', () => {
    expect(TASKS['mirror-slope']('cubicx', 1)).toBe(true);
    expect(TASKS['mirror-slope']('cubicx', 0.99)).toBe(true);
    expect(TASKS['mirror-slope']('cubicx', 0.98)).toBe(false);
    expect(TASKS['mirror-slope']('cube', 1)).toBe(false);
    expect(TASKS.vertical('cube', 0)).toBe(true);
    expect(TASKS.vertical('cube', 0.02)).toBe(false);
    // sin 0.64 ≈ 0.5972 and sin 0.65 ≈ 0.6052 are within 0.01 of 0.6; sin 0.63 ≈ 0.5891 is not
    expect(TASKS['arcsin-slope']('sin', 0.64)).toBe(true);
    expect(TASKS['arcsin-slope']('sin', 0.65)).toBe(true);
    expect(TASKS['arcsin-slope']('sin', 0.63)).toBe(false);
    expect(TASKS['arcsin-slope']('tan', 0.64)).toBe(false);
  });
});
