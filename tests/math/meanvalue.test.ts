/** The theorem's points c behind the MeanValue figure (lessons 5.5, 5.6), filed by accuracy category. */

import { describe, expect, it } from 'vitest';
import { centralDiff, relativeError } from '~/math/analysis';
import {
  IDS,
  PRESETS,
  binOf,
  cauchyAngle,
  chordSlope,
  distToC,
  endsEqual,
  findCs,
  probe,
  probeRange,
  rootsOf,
  snapB,
  snapC,
  type CurvePreset,
  type GraphPreset,
  type MvId,
} from '~/math/meanvalue';
import { applyStep, fresh, newTaskContext, onPick, onStep, tasksFor, type MvState } from '~/sims/meanvalue/model';

const G = (id: MvId) => PRESETS[id] as GraphPreset;
const C = (id: MvId) => PRESETS[id] as CurvePreset;
/** the largest of a list (assert once per worst case) */
const worst = (xs: number[]) => xs.reduce((m, x) => Math.max(m, x), 0);
/** b values of `log` spread over its range */
const LOG_BS = [0.5, 0.75, 1, 1.5, 2, 2.5, 3, 3.7, 4.2, 5];

describe('exact identities: the closed forms solve the theorem’s equation', () => {
  it('the hand-solved c’s, written out: cubic ±1, sin π/2, cube 2/√3, sqrt 9/4, exp ln(e − 1), sqcube 14/9, circle π/4', () => {
    expect(G('cubic').cs(G('cubic').a, G('cubic').b)).toEqual([-1, 1]);
    expect(G('sin').cs(0, Math.PI)).toEqual([Math.PI / 2]);
    expect(relativeError(G('cube').cs(0, 2)[0], 1.1547005383792517)).toBeLessThan(1e-15);
    expect(G('sqrt').cs(1, 4)).toEqual([2.25]);
    expect(relativeError(G('exp').cs(0, 1)[0], 0.541324854612918)).toBeLessThan(1e-14);
    expect(relativeError(C('sqcube').cs(1, 2)[0], 1.5555555555555556)).toBeLessThan(1e-15);
    expect(C('circle').cs(0, Math.PI / 2)).toEqual([Math.PI / 4]);
  });

  it('the chord slopes: cube 4, sqrt 1/3, exp e − 1, abs2 1/3; log ln(1 + b)/b', () => {
    expect(relativeError(chordSlope(G('cube'), 0, 2), 4)).toBeLessThan(1e-15);
    expect(relativeError(chordSlope(G('sqrt'), 1, 4), 1 / 3)).toBeLessThan(1e-15);
    expect(relativeError(chordSlope(G('exp'), 0, 1), Math.E - 1)).toBeLessThan(1e-15);
    expect(relativeError(chordSlope(G('abs2'), -1, 2), 1 / 3)).toBeLessThan(1e-15);
    expect(worst(LOG_BS.map((b) => relativeError(chordSlope(G('log'), 0, b), Math.log(1 + b) / b)))).toBeLessThan(1e-14);
  });

  it('Rolle’s third hypothesis: f(a) = f(b) on cubic, sin, abs, jump (f(1) = 0), not on tilt', () => {
    for (const id of ['cubic', 'sin', 'abs', 'jump'] as MvId[]) expect(endsEqual(G(id), G(id).a, G(id).b), id).toBe(true);
    expect(endsEqual(G('tilt'), 0, 1)).toBe(false);
    expect(G('jump').f(1)).toBe(0);
    expect(G('jump').f(0.999)).toBe(0.999);
  });

  it('Cauchy: (f(b) − f(a))g′(c) = (g(b) − g(a))f′(c) at 14/9 (sqcube: 9c² = 14c) and at π/4 (circle: cos c = sin c)', () => {
    const c1 = 14 / 9;
    expect(relativeError(9 * c1 * c1, 14 * c1)).toBeLessThan(1e-15);
    expect(cauchyAngle(C('sqcube'), 1, 2, c1)).toBeLessThan(1e-15);
    expect(cauchyAngle(C('circle'), 0, Math.PI / 2, Math.PI / 4)).toBeLessThan(1e-15);
    // the ratio form needs g′ ≠ 0 on (a, b): 3t² > 0 on (1, 2), −sin t < 0 on (0, π/2)
    expect(relativeError(3 / 7, C('sqcube').df(c1) / C('sqcube').dg(c1))).toBeLessThan(1e-15);
  });
});

describe('convergence: the root finder (central differences, bisection) against every closed form', () => {
  it('every preset with c’s: the same number of roots, each within 1e-8 relative', () => {
    const errs: number[] = [];
    for (const id of IDS) {
      const P = PRESETS[id];
      const cs = P.cs(P.a, P.b);
      if (cs.length === 0) continue;
      const found = findCs(id, P.a, P.b);
      expect(found.length, id).toBe(cs.length);
      cs.forEach((c, i) => errs.push(relativeError(found[i], c)));
    }
    expect(worst(errs)).toBeLessThan(1e-8);
  });

  it('log: c = b/ln(1 + b) − 1 for b across [0.5, 5], and 0 < c < b (x/(1 + x) < ln(1 + x) < x)', () => {
    const errs = LOG_BS.map((b) => {
      const found = findCs('log', 0, b);
      expect(found.length).toBe(1);
      return relativeError(found[0], b / Math.log1p(b) - 1);
    });
    expect(worst(errs)).toBeLessThan(1e-8);
    const inside = LOG_BS.every((b) => {
      const c = G('log').cs(0, b)[0];
      return c > 0 && c < b;
    });
    expect(inside).toBe(true);
  });

  it('no c on abs, jump, tilt (Rolle) and abs2 (Lagrange), by central differences and by the exact derivative', () => {
    for (const id of ['abs', 'jump', 'tilt', 'abs2'] as MvId[]) {
      const P = G(id);
      expect(P.cs(P.a, P.b), id).toEqual([]);
      expect(findCs(id, P.a, P.b), id).toEqual([]);
      expect(findCs(id, P.a, P.b, false), id).toEqual([]);
    }
  });

  it('Cauchy’s point is neither Lagrange point: sqcube 3/2 and √(7/3), circle arccos(2/π) and arcsin(2/π)', () => {
    const errs: number[] = [];
    for (const id of ['sqcube', 'circle'] as MvId[]) {
      const P = C(id);
      const sf = (P.f(P.b) - P.f(P.a)) / (P.b - P.a);
      const sg = (P.g(P.b) - P.g(P.a)) / (P.b - P.a);
      const rf = rootsOf((t) => centralDiff(P.f, t) - sf, P.a, P.b);
      const rg = rootsOf((t) => centralDiff(P.g, t) - sg, P.a, P.b);
      expect(rf.length, id).toBe(1);
      expect(rg.length, id).toBe(1);
      errs.push(relativeError(rf[0], P.lagF), relativeError(rg[0], P.lagG));
      const c = P.cs(P.a, P.b)[0];
      expect(Math.min(Math.abs(c - P.lagF), Math.abs(c - P.lagG)), id).toBeGreaterThan(0.02);
    }
    expect(worst(errs)).toBeLessThan(1e-8);
    expect(relativeError(C('sqcube').lagF, 1.5)).toBeLessThan(1e-15);
    expect(relativeError(C('sqcube').lagG, 1.5275252316519468)).toBeLessThan(1e-14);
    expect(relativeError(C('circle').lagF, 0.8806892354203566)).toBeLessThan(1e-13);
    expect(relativeError(C('circle').lagG, 0.69010709137454)).toBeLessThan(1e-13);
  });

  it('every derivative formula agrees with a central difference (worst case over a grid of each piece)', () => {
    const errs: number[] = [];
    for (const id of IDS) {
      const P = PRESETS[id];
      const fs: [(x: number) => number, (x: number) => number | null][] = P.kind === 'curve' ? [[P.f, P.df], [P.g, P.dg]] : [[P.f, P.df]];
      for (const [f, df] of fs) {
        for (let i = 1; i < 200; i++) {
          const x = P.a + ((P.b - P.a) * i) / 200;
          if (P.kind === 'graph' && P.kinks.some((k) => Math.abs(x - k) < 1e-3)) continue;
          const d = df(x);
          if (d === null) continue;
          errs.push(Math.abs(d - centralDiff(f, x)) / Math.max(1, Math.abs(d)));
        }
      }
    }
    expect(worst(errs)).toBeLessThan(1e-7);
    expect(G('abs').df(0)).toBeNull();
    expect(G('abs2').df(0)).toBeNull();
  });
});

describe('the probe grid: what the figure can show', () => {
  it('the grid point nearest each c shows the check (parallel), and the kink 0 is a grid point (לא גזירה)', () => {
    for (const id of IDS) {
      const P = PRESETS[id];
      const bs = P.bRange ? LOG_BS : [P.b];
      for (const b of bs) for (const c of P.cs(P.a, b)) expect(probe(id, P.a, b, snapC(P.a, b, c)).parallel, `${id} b=${b}`).toBe(true);
    }
    expect(snapC(-1, 1, 0)).toBe(0);
    expect(snapC(-1, 2, 0)).toBe(0);
    expect(probe('abs', -1, 1, 0).d).toBeNull();
    expect(probe('abs2', -1, 2, 0).d).toBeNull();
  });

  it('a check on the grid implies the task: every parallel grid point is within the task’s tolerance of a c', () => {
    const far: number[] = [];
    for (const id of IDS) {
      const P = PRESETS[id];
      const tol = id === 'log' ? 0.02 : 0.01;
      for (const b of P.bRange ? LOG_BS : [P.b]) {
        const [lo, hi] = probeRange(P.a, b);
        for (let k = Math.round(lo * 1000); k <= Math.round(hi * 1000); k++) {
          const c = k / 1000;
          if (probe(id, P.a, b, c).parallel) far.push(distToC(id, P.a, b, c) - tol);
        }
      }
    }
    // no parallel point at all on a no-c preset (distToC = ∞), none farther than the tolerance elsewhere
    expect(worst(far)).toBeLessThanOrEqual(0);
  });

  it('the grid stays strictly inside (a, b); b snaps to [0.5, 5] in steps of 0.01 on log only', () => {
    expect(probeRange(-Math.sqrt(3), Math.sqrt(3))).toEqual([-1.732, 1.732]);
    expect(probeRange(0, Math.PI)).toEqual([0.001, 3.141]);
    expect(probeRange(0, 1)).toEqual([0.001, 0.999]);
    expect(snapC(0, 1, 5)).toBe(0.999);
    expect(snapB('log', 7)).toBe(5);
    expect(snapB('log', 1.234)).toBe(1.23);
    expect(snapB('cube', 7)).toBe(2);
    expect([binOf(-1, 1, -0.99), binOf(-1, 1, -0.5), binOf(-1, 1, 0), binOf(-1, 1, 0.5), binOf(-1, 1, 0.999)]).toEqual([0, 1, 2, 3, 4]);
  });
});

describe('task conditions (the student’s own change only)', () => {
  const props = (mode: MvState['mode'], fn: MvId, tasks: string[]) => ({ id: 'fig', mode, fn, tasks });
  const move = (s: MvState, patch: Partial<MvState>): MvState => ({ ...s, ...patch });

  it('rolle-find: moving the probe to within 0.01 of ±1 on cubic ticks; the step’s own state does not', () => {
    const p = props('rolle', 'cubic', ['rolle-find']);
    const s0 = fresh(p);
    const ctx = newTaskContext(p.tasks);
    expect(tasksFor(s0, move(s0, { c: 0.5 }), ctx)).toEqual([]);
    expect(tasksFor(s0, move(s0, { c: -0.991 }), ctx)).toEqual(['rolle-find']);
    // a step put the probe at 1: moving onto exactly that state counts for nothing
    const st = applyStep(s0, { c: 1 }, p);
    onStep(ctx, st);
    expect(tasksFor(move(st, { c: 0.9 }), st, ctx)).toEqual([]);
    expect(tasksFor(st, move(st, { c: 1.005 }), ctx)).toEqual(['rolle-find']);
  });

  it('rolle-break / mvt-abs: all five fifths visited by the student on abs, jump or abs2; another preset restarts the count', () => {
    const p = props('rolle', 'abs', ['rolle-break']);
    let s = fresh(p);
    const ctx = newTaskContext(p.tasks);
    const visit = (c: number) => {
      const next = move(s, { c });
      const out = tasksFor(s, next, ctx);
      s = next;
      return out;
    };
    expect([visit(-0.9), visit(-0.5), visit(0), visit(0.5)].flat()).toEqual([]);
    // switching to jump and back: the sweep starts over
    const j = { ...s, fn: 'jump' as MvId, a: 0, b: 1, c: 0.3 };
    onPick(ctx, j);
    expect(ctx.bins.size).toBe(0);
    s = { ...s, fn: 'abs', c: -0.4 };
    onPick(ctx, s);
    expect([visit(-0.9), visit(-0.5), visit(0), visit(0.5)].flat()).toEqual([]);
    expect(visit(0.9)).toEqual(['rolle-break']);

    const q = props('lagrange', 'abs2', ['mvt-abs']);
    let t = fresh(q);
    const ctx2 = newTaskContext(q.tasks);
    const out: string[] = [];
    for (const c of [-0.8, -0.2, 0.4, 1, 1.6]) {
      const next = move(t, { c });
      out.push(...tasksFor(t, next, ctx2));
      t = next;
    }
    expect(out).toEqual(['mvt-abs']);
  });

  it('mvt-move: twice, the student changes b and then places the probe within 0.02 of b/ln(1 + b) − 1', () => {
    const p = props('lagrange', 'log', ['mvt-move']);
    let s = fresh(p);
    expect(s.b).toBe(2);
    const ctx = newTaskContext(p.tasks);
    const go = (patch: Partial<MvState>) => {
      const next = move(s, patch);
      const out = tasksFor(s, next, ctx);
      s = next;
      return out;
    };
    const cOf = (b: number) => b / Math.log1p(b) - 1;
    // the probe at the c of the starting b, without changing b first: no hit
    expect(go({ c: snapC(0, 2, cOf(2)) })).toEqual([]);
    expect(ctx.bHits.size).toBe(0);
    expect(go({ b: 3 })).toEqual([]);
    expect(go({ c: snapC(0, 3, cOf(3) + 0.015) })).toEqual([]);
    expect(ctx.bHits.size).toBe(1);
    // a text step's b is not the student's
    const st = applyStep(s, { b: 4 }, p);
    onStep(ctx, st);
    s = st;
    expect(go({ c: snapC(0, 4, cOf(4)) })).toEqual([]);
    expect(go({ b: 1 })).toEqual([]);
    expect(go({ c: snapC(0, 1, cOf(1) - 0.03) })).toEqual([]);
    expect(go({ c: snapC(0, 1, cOf(1)) })).toEqual(['mvt-move']);
  });

  it('mvt-find and cauchy-find: within 0.01 of 2/√3 on cube and of 14/9 on sqcube', () => {
    const p = props('lagrange', 'cube', ['mvt-find']);
    const s = fresh(p);
    const ctx = newTaskContext(p.tasks);
    expect(tasksFor(s, move(s, { c: 1.166 }), ctx)).toEqual([]);
    expect(tasksFor(s, move(s, { c: 1.164 }), ctx)).toEqual(['mvt-find']);
    const q = props('cauchy', 'sqcube', ['cauchy-find']);
    const t = fresh(q);
    const ctx2 = newTaskContext(q.tasks);
    expect(tasksFor(t, move(t, { c: 1.54 }), ctx2)).toEqual([]);
    expect(tasksFor(t, move(t, { c: 1.565 }), ctx2)).toEqual(['cauchy-find']);
  });

  it('text steps: a new mode takes a fitting preset; unknown keys and unfitting presets are ignored', () => {
    const p = { id: 'fig', mode: 'lagrange' as const, fns: ['cube', 'sqcube', 'circle'] as MvId[] };
    const s = fresh(p);
    expect(s.fn).toBe('cube');
    const c = applyStep(s, { mode: 'cauchy' }, p);
    expect([c.mode, c.fn, c.a, c.b]).toEqual(['cauchy', 'sqcube', 1, 2]);
    const same = applyStep(s, { fn: 'cubic', zoom: true }, p);
    expect(same).toEqual(s);
    const r = applyStep(s, { mode: 'rolle', fn: 'jump', c: 0.5, showC: true }, p);
    expect([r.fn, r.c, r.showC]).toEqual(['jump', 0.5, true]);
  });
});
