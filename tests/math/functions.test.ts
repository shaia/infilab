/** The real functions behind lesson 3.1's figure (FunctionGraph), filed by accuracy category. */

import { describe, expect, it } from 'vitest';
import { relativeError } from '~/math/analysis';
import {
  COMPOSE,
  COMPOSE_IDS,
  FN_IDS,
  INVERSE,
  INVERSE_IDS,
  PRESETS,
  closedIntervalOf,
  composeAt,
  grid,
  imageOn,
  inComposeDomain,
  inDomain,
  inSet,
  injectivityWitness,
  integersInDomain,
  parityAt,
  ratInverse,
  sampledInSet,
  sampledParity,
  valueAt,
} from '~/math/functions';

/** quarters of the window: the figure's probe grid, exact in binary */
const quarters = (a: number, b: number) => grid(a, b, Math.round((b - a) * 4));

describe('exact identities: values, seams and domains', () => {
  it('the piecewise function of the bank takes its value from the one piece holding the seam: f(0) = 3, f(2) = 7', () => {
    const p = PRESETS.piecewise;
    expect(valueAt(p, 0)).toBe(3);
    expect(valueAt(p, 2)).toBe(7);
    expect(valueAt(p, 1)).toBe(1);
    expect(valueAt(p, -1)).toBe(2);
    expect(valueAt(p, 1.5)).toBe(2.25);
  });
  it('H(0) = 0, H(x) = 1 for x > 0; sgn(0) = 0; ⌊−0.5⌋ = −1', () => {
    expect(valueAt(PRESETS.heaviside, 0)).toBe(0);
    expect(valueAt(PRESETS.heaviside, 1e-9)).toBe(1);
    expect(valueAt(PRESETS.sgn, 0)).toBe(0);
    expect(valueAt(PRESETS.sgn, -2)).toBe(-1);
    expect(valueAt(PRESETS.floor, -0.5)).toBe(-1);
    expect(valueAt(PRESETS.floor, 3)).toBe(3);
  });
  it('(x² − 1)/(x − 1) is not defined at 1 and equals x + 1 elsewhere; at −1 it is 0 (a zero of the numerator stays)', () => {
    const p = PRESETS.hole;
    expect(inDomain(p, 1)).toBe(false);
    expect(Number.isNaN(valueAt(p, 1))).toBe(true);
    expect(valueAt(p, -1)).toBe(0);
    for (const x of quarters(-3, 3).filter((x) => x !== 1)) expect(relativeError(valueAt(p, x), (x * x - 1) / (x - 1))).toBeLessThan(1e-15);
  });
  it('√(9 − x²)/(x − 1) has exactly six integers in its domain: −3, −2, −1, 0, 2, 3 (bank Q-3.1-domain-count)', () => {
    expect(integersInDomain(PRESETS['sqrt-frac'], -10, 10)).toEqual([-3, -2, -1, 0, 2, 3]);
  });
  it('every value of the floor-type presets: x − ⌊x⌋ has period 1, and 2⌊x⌋ − x equals n at every integer n', () => {
    for (const x of quarters(-3, 3)) expect(valueAt(PRESETS.frac, x + 1)).toBe(valueAt(PRESETS.frac, x));
    for (let n = -1; n <= 5; n++) expect(valueAt(PRESETS.saw, n)).toBe(n);
    // and yet 2⌊x⌋ − x is not increasing: f(1) = 1 > 0.5 = f(1.5)
    expect(valueAt(PRESETS.saw, 1.5)).toBe(0.5);
  });
  it('no T in (0, 1) is a period of x − ⌊x⌋: f(0 + T) = T ≠ 0 = f(0)', () => {
    for (const T of grid(0.01, 0.99, 98)) expect(valueAt(PRESETS.frac, 0 + T)).not.toBe(valueAt(PRESETS.frac, 0));
  });
  it('the even part and odd part of x + x² are x² and x (3.1.11 (ג)), and they add back to f', () => {
    const f = (x: number) => valueAt(PRESETS.xpx2, x);
    for (const x of quarters(-3, 3)) {
      expect((f(x) + f(-x)) / 2).toBe(x * x);
      expect((f(x) - f(-x)) / 2).toBe(x);
    }
  });
});

describe('exact identities: parity as the lesson proves it', () => {
  it('each preset with a parity satisfies it at every quarter of its window', () => {
    for (const id of FN_IDS) {
      const p = PRESETS[id];
      const s = sampledParity(p, quarters(p.view.x[0], p.view.x[1]));
      if (p.parity === 'even') expect([id, s.even]).toEqual([id, true]);
      if (p.parity === 'odd') expect([id, s.odd]).toEqual([id, true]);
    }
  });
  it('the witness of a "neither" preset refutes both identities at one point', () => {
    for (const id of FN_IDS.filter((i) => PRESETS[i].parity === 'neither')) {
      const r = parityAt(PRESETS[id], PRESETS[id].witness!);
      expect([id, r.defined && r.mirrored, r.evenHere, r.oddHere]).toEqual([id, true, false, false]);
    }
  });
  it('x + x² at 1: f(1) = 2, f(−1) = 0, so f(−1) ≠ f(1) and f(−1) ≠ −f(1)', () => {
    const r = parityAt(PRESETS.xpx2, 1);
    expect([r.fx, r.fmx]).toEqual([2, 0]);
  });
  it('a preset of parity "none" has a domain that is not symmetric: the witness is in it and its negative is not', () => {
    for (const id of FN_IDS.filter((i) => PRESETS[i].parity === 'none')) {
      const w = PRESETS[id].witness!;
      expect([id, inDomain(PRESETS[id], w), inDomain(PRESETS[id], -w)]).toEqual([id, true, false]);
    }
  });
});

describe('convergence of the samples to the exact sets (evidence for the claimed images)', () => {
  it('every sampled value of every preset lies in its claimed image', () => {
    for (const id of FN_IDS) {
      const p = PRESETS[id];
      expect([id, sampledInSet(p, grid(p.view.x[0] - 5, p.view.x[1] + 5, 4000))]).toEqual([id, true]);
    }
  });
  it('the image ends are approached: 1/(1 + x²) reaches 1 at 0 and goes below 0.01 by x = 10; x/(1 + x²) reaches ±1/2 at ±1', () => {
    expect(valueAt(PRESETS.bump, 0)).toBe(1);
    expect(valueAt(PRESETS.bump, 10)).toBeLessThan(0.01);
    expect(valueAt(PRESETS.xover, 1)).toBe(0.5);
    expect(valueAt(PRESETS.xover, -1)).toBe(-0.5);
    expect(inSet(PRESETS.bump.image, 0)).toBe(false);
  });
  it('x + x² attains its least value −1/4 at −1/2, and (x + 1)/(x − 2) never takes the value 1', () => {
    expect(valueAt(PRESETS.xpx2, -0.5)).toBe(-0.25);
    for (const x of grid(-50, 50, 10001)) if (x !== 2) expect(valueAt(PRESETS.rat, x)).not.toBe(1);
  });
});

describe('exact identities: compositions (3.1.15)', () => {
  it('the domain data of each composition agrees with "x ∈ dom g and g(x) ∈ dom f" on a fine grid', () => {
    for (const id of COMPOSE_IDS) {
      const c = COMPOSE[id];
      for (const x of quarters(c.view.x[0] - 2, c.view.x[1] + 2)) expect([id, x, inSet(c.domFG, x)]).toEqual([id, x, inComposeDomain(c, x)]);
    }
  });
  it('√(1 − x²) has domain [−1, 1]: −1/2 is in it (value √3/2), 2 is not (g(2) = −3)', () => {
    const c = COMPOSE['sqrt-1mx2'];
    expect(closedIntervalOf(c.domFG)).toEqual([-1, 1]);
    expect(relativeError(composeAt(c, -0.5), Math.sqrt(3) / 2)).toBeLessThan(1e-15);
    expect(c.gFn(2)).toBe(-3);
    expect(inComposeDomain(c, 2)).toBe(false);
  });
  it('1/(x² − 1) loses exactly ±1; √(x − 2) starts at 2', () => {
    expect(inComposeDomain(COMPOSE['recip-x2m1'], 1)).toBe(false);
    expect(inComposeDomain(COMPOSE['recip-x2m1'], -1)).toBe(false);
    expect(inComposeDomain(COMPOSE['recip-x2m1'], 0)).toBe(true);
    expect(inComposeDomain(COMPOSE['sqrt-xm2'], 2)).toBe(true);
    expect(inComposeDomain(COMPOSE['sqrt-xm2'], 1.75)).toBe(false);
  });
  it('order matters: with f(x) = x + 1 and g(x) = x², (f∘g)(1) = 2 and (g∘f)(1) = 4', () => {
    const f = (x: number) => x + 1;
    const g = (x: number) => x * x;
    expect([f(g(1)), g(f(1))]).toEqual([2, 4]);
    expect(f(g(2)) - g(f(2))).toBe(-4);
  });
});

describe('exact identities: restrictions and inverses (3.1.16–3.1.18)', () => {
  const slider = (id: (typeof INVERSE_IDS)[number]) => quarters(INVERSE[id].range[0], INVERSE[id].range[1]);
  it('a witness is two different points with one value, and exists exactly when the vertex is strictly inside [lo, hi]', () => {
    for (const id of INVERSE_IDS) {
      const xs = slider(id);
      for (const lo of xs)
        for (const hi of xs.filter((h) => h > lo)) {
          const w = injectivityWitness(id, lo, hi);
          const c = id === 'sq' ? 0 : id === 'shift-sq' ? 1 : null;
          expect([id, lo, hi, w !== null]).toEqual([id, lo, hi, c !== null && lo < c && c < hi]);
          if (w) {
            expect(w[0]).toBeLessThan(w[1]);
            expect(w[0]).toBeGreaterThanOrEqual(lo);
            expect(w[1]).toBeLessThanOrEqual(hi);
            expect(INVERSE[id].f(w[0])).toBe(INVERSE[id].f(w[1]));
          }
        }
    }
  });
  it('without a witness the restriction is strictly monotone on the grid, and its inverse undoes it', () => {
    for (const id of INVERSE_IDS) {
      const xs = slider(id);
      for (const lo of xs)
        for (const hi of xs.filter((h) => h > lo)) {
          if (injectivityWitness(id, lo, hi)) continue;
          const pts = grid(lo, hi, 40);
          const ys = pts.map(INVERSE[id].f);
          const up = ys.every((y, i) => i === 0 || y > ys[i - 1]);
          const down = ys.every((y, i) => i === 0 || y < ys[i - 1]);
          expect([id, lo, hi, up || down]).toEqual([id, lo, hi, true]);
          const g = INVERSE[id].inverse(lo, hi)!;
          for (const x of pts) expect(Math.abs(g(INVERSE[id].f(x)) - x)).toBeLessThan(1e-12);
          const [m, M] = imageOn(id, lo, hi);
          expect(relativeError(m, Math.min(...ys))).toBeLessThan(1e-15);
          expect(relativeError(M, Math.max(...ys))).toBeLessThan(1e-15);
        }
    }
  });
  it('x² on [−2, 2] is not injective (the witness ±2); √ undoes x² only on [0, ∞): √((−1)²) = 1', () => {
    expect(injectivityWitness('sq', -2, 2)).toEqual([-2, 2]);
    expect(injectivityWitness('sq', -1, 2)).toEqual([-1, 1]);
    expect(Math.sqrt((-1) ** 2)).toBe(1);
    expect(INVERSE.sq.inverseText(0, 2)).toBe('√y');
    expect(INVERSE.sq.inverseText(-2, 0)).toBe('−√y');
    expect(INVERSE['shift-sq'].inverseText(1, 3)).toBe('1 + √y');
  });
  it('the inverse of (x + 1)/(x − 2) is (2y + 1)/(y − 1): both compositions give back the input', () => {
    const f = (x: number) => (x + 1) / (x - 2);
    for (const x of quarters(-6, 6).filter((x) => x !== 2)) expect(Math.abs(ratInverse(f(x)) - x)).toBeLessThan(1e-12);
    for (const y of quarters(-6, 6).filter((y) => y !== 1)) expect(Math.abs(f(ratInverse(y)) - y)).toBeLessThan(1e-12);
    // 2x + 3 and its inverse (y − 3)/2
    expect(INVERSE.lin.inverse(0, 1)!(3)).toBe(0);
  });
});
