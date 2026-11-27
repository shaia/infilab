/** The inverse of a strictly monotone function behind lesson 4.5's figure (InverseMirror), filed by accuracy category. */

import { describe, expect, it } from 'vitest';
import { relativeError } from '~/math/analysis';
import {
  PRESETS,
  PRESET_IDS,
  evalAt,
  gaps,
  image,
  inDomain,
  inImage,
  inverseAt,
  inverseJumps,
  snapToDomain,
  xGrid,
} from '~/math/inverse';

describe('exact identities (the values the lesson computes by hand)', () => {
  it('x³ + x = 2 exactly at x = 1, so f⁻¹(2) = 1 on [−1.5, 1.5]', () => {
    expect(evalAt(PRESETS.cubic, 1)).toBe(2);
    // an exact 0 is compared absolutely: the bisection bracket is at most 3·1e-12 wide
    expect(Math.abs(inverseAt(PRESETS.cubic, 2)! - 1)).toBeLessThan(1e-11);
  });
  it('the jump preset: f(1) = 2 and f(1⁻) = 1, so f(I) = [0, 1) ∪ [2, 3] with the gap [1, 2)', () => {
    expect(evalAt(PRESETS.jump, 1)).toBe(2);
    expect(image(PRESETS.jump)).toEqual([
      { lo: 0, hi: 1, loClosed: true, hiClosed: false },
      { lo: 2, hi: 3, loClosed: true, hiClosed: true },
    ]);
    expect(gaps(PRESETS.jump)).toEqual([{ lo: 1, hi: 2, loClosed: true, hiClosed: false }]);
    for (const y of [1, 1.2, 1.5, 1.99]) expect(inImage(PRESETS.jump, y)).toBe(false);
    for (const y of [0, 0.99, 2, 3]) expect(inImage(PRESETS.jump, y)).toBe(true);
  });
  it('the two-piece example: f(I) = [0, 2] is an interval, and f⁻¹(1) = 1 while f⁻¹(1 + h) = 2 + h', () => {
    expect(image(PRESETS.twopiece)).toEqual([{ lo: 0, hi: 2, loClosed: true, hiClosed: true }]);
    expect(gaps(PRESETS.twopiece)).toEqual([]);
    expect(inverseAt(PRESETS.twopiece, 1)).toBe(1);
    for (const h of [0.1, 0.01, 0.001]) expect(Math.abs(inverseAt(PRESETS.twopiece, 1 + h)! - (2 + h))).toBeLessThan(1e-9);
    expect(inverseJumps(PRESETS.twopiece)).toEqual([1]);
    expect(inverseJumps(PRESETS.jump)).toEqual([]);
    expect(inverseJumps(PRESETS.cubic)).toEqual([]);
  });
  it('the images of the one-piece presets are the intervals the lesson proves (4.3.4א, 4.5.6)', () => {
    expect(image(PRESETS.sin)).toEqual([{ lo: -1, hi: 1, loClosed: true, hiClosed: true }]);
    expect(image(PRESETS.square)).toEqual([{ lo: 0, hi: 4, loClosed: true, hiClosed: true }]);
    expect(image(PRESETS.tan)).toEqual([{ lo: -Infinity, hi: Infinity, loClosed: false, hiClosed: false }]);
    expect(image(PRESETS.cubic)).toEqual([{ lo: -4.875, hi: 4.875, loClosed: true, hiClosed: true }]);
  });
});

describe('convergence of the bisection (f⁻¹(f(x)) = x to the stated tolerance)', () => {
  it('on a grid of every preset, f⁻¹(f(x)) returns x within 1e-9', () => {
    for (const id of PRESET_IDS) {
      const fn = PRESETS[id];
      const g = xGrid(fn);
      const n = Math.round((g.max - g.min) / 0.05);
      for (let k = 0; k <= n; k++) {
        const x = g.min + (k * (g.max - g.min)) / n;
        if (!inDomain(fn, x)) continue;
        const back = inverseAt(fn, evalAt(fn, x));
        expect(back, `${id} at ${x}`).not.toBeNull();
        expect(Math.abs(back! - x), `${id} at ${x}`).toBeLessThan(1e-9);
      }
    }
  });
  it('the inverse of sin and of tan agree with Math.asin and Math.atan (references only)', () => {
    for (let y = -1; y <= 1; y += 0.125) expect(Math.abs(inverseAt(PRESETS.sin, y)! - Math.asin(y))).toBeLessThan(1e-9);
    for (let y = -4; y <= 4; y += 0.5) {
      const x = inverseAt(PRESETS.tan, y)!;
      expect(y === 0 ? Math.abs(x) : relativeError(x, Math.atan(y))).toBeLessThan(1e-9);
    }
  });
  it('the square root by bisection: f⁻¹(2) on x² is √2', () => {
    expect(relativeError(inverseAt(PRESETS.square, 2)!, Math.SQRT2)).toBeLessThan(1e-11);
  });
});

describe('the grid of the figure', () => {
  it('the x slider skips the gap (1, 2] of the two-piece domain', () => {
    expect(snapToDomain(PRESETS.twopiece, 1.3)).toBe(1);
    expect(snapToDomain(PRESETS.twopiece, 1.8)).toBe(2.01);
    expect(snapToDomain(PRESETS.twopiece, 2.5)).toBe(2.5);
  });
  it('values outside f(I) have no preimage', () => {
    expect(inverseAt(PRESETS.jump, 1.5)).toBeNull();
    expect(inverseAt(PRESETS.sin, 1.01)).toBeNull();
  });
});
