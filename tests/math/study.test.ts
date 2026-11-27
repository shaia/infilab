/**
 * The exact data behind FunctionStudy (lessons 5.8, 5.10), filed by accuracy category. Every datum of src/math/study.ts
 * is checked twice: against the lesson's hand algebra (closed forms written out here) and against an independent
 * numerical probe (centralDiff, secondDiff, bisection on the numerical derivative, dense grids of values and signs,
 * values far out). Each check gathers its failures and asserts once, so a test stays far below vitest's timeout.
 */

import { describe, expect, it } from 'vitest';
import { bisect, centralDiff, diffQuotient, gridExtrema, relativeError, secondDiff } from '~/math/analysis';
import {
  PRESETS,
  STUDY_IDS,
  absExtrema,
  candidates,
  fitsMode,
  inDomain,
  lineMatches,
  nearCritical,
  pieces,
  signAt,
  signsAround,
  snapValues,
  solveCount,
  type StudyId,
} from '~/math/study';

const SQ2 = Math.SQRT2;
const SQ3 = Math.sqrt(3);
const E = Math.E;

/** relative agreement; against an exact 0 an absolute bound (a relative error to 0 is always 1) */
const agree = (a: number, b: number, rel: number) => (b === 0 || a === 0 ? Math.abs(a - b) <= rel : relativeError(a, b) <= rel);

/** a uniform grid of n points on [lo, hi] */
const grid = (lo: number, hi: number, n: number) => Array.from({ length: n }, (_, i) => lo + ((hi - lo) * i) / (n - 1));

/** every point where something special happens: the cuts of both sign tables and the vertical asymptotes */
const specials = (id: StudyId) => {
  const P = PRESETS[id];
  return [...P.d1Signs.cuts.map((c) => c.x), ...P.d2Signs.cuts.map((c) => c.x), ...P.vertical.map((v) => v.x)];
};
const nearSpecial = (id: StudyId, x: number, r: number) => specials(id).some((s) => Math.abs(s - x) < r);
const sgn = (v: number) => (Number.isNaN(v) ? null : v > 0 ? '+' : v < 0 ? '-' : '0');

describe('exact identities (the lessons’ hand algebra)', () => {
  it('x³ − 3x² − 9x + 1: max 6 at −1, min −26 at 3, inflection (1, −10) (5.8 worked material)', () => {
    const P = PRESETS.cubic;
    expect(P.critical.map((c) => [c.x, c.y, c.kind])).toEqual([[-1, 6, 'max'], [3, -26, 'min']]);
    expect([P.f(-1), P.f(3), P.f(1)]).toEqual([6, -26, -10]);
    expect(P.inflections).toEqual([{ x: 1, y: -10 }]);
  });

  it('∛(x²)(x − 5): max 0 at 0 (not differentiable), min −3∛4 at 2, inflection (−1, −6) (Q-5.8-cuberoot)', () => {
    const P = PRESETS.cuberoot;
    expect(P.critical.map((c) => [c.x, c.kind, c.diff])).toEqual([[0, 'max', false], [2, 'min', true]]);
    const bad: string[] = [];
    if (P.f(0) !== 0) bad.push('f(0)');
    if (!agree(P.critical[1].y, 2 ** (2 / 3) * (2 - 5), 1e-14)) bad.push('f(2) = 2^{2/3}·(−3)');
    if (!agree(P.f(2), -3 * Math.cbrt(4), 1e-14)) bad.push('f(2) closed form');
    if (!agree(P.f(-1), -6, 1e-14) || P.inflections[0].y !== -6) bad.push('f(−1) = 1·(−6)');
    expect(bad).toEqual([]);
  });

  it('x⁴ − 8x² on [−1, 3]: candidates −1, 0, 2, 3 with values −7, 0, −16, 9; max 9 at 3, min −16 at 2 (Q-5.8-closed)', () => {
    const c = candidates('quart8', -1, 3);
    expect(c.map((r) => [r.x, r.y, r.role])).toEqual([
      [-1, -7, 'end'],
      [0, 0, 'critical'],
      [2, -16, 'critical'],
      [3, 9, 'end'],
    ]);
    expect(absExtrema(c)).toEqual({ max: 9, min: -16 });
    // the probe: a dense grid of [−1, 3]
    const g = gridExtrema(PRESETS.quart8.f, -1, 3, 40_001);
    expect([g.max, g.xMax, Math.abs(g.min + 16) < 1e-6, Math.abs(g.xMin - 2) < 1e-3]).toEqual([9, 3, true, true]);
    // f″(±2/√3) = 0 and f(±2/√3) = 16/9 − 32/3 = −80/9
    expect(PRESETS.quart8.inflections.every((p) => agree(PRESETS.quart8.f(p.x), -80 / 9, 1e-14) && Math.abs(PRESETS.quart8.d2(p.x)) < 1e-13)).toBe(true);
  });

  it('x² + 16/x on (0, ∞): min 12 at 2, no maximum (the ends go to ∞) (Q-5.8-open)', () => {
    const P = PRESETS.inv;
    expect([P.f(2), P.critical[0].y, P.critical[0].kind]).toEqual([12, 12, 'min']);
    expect([P.limPlus, P.vertical[0].right, P.vertical[0].left]).toEqual([Infinity, Infinity, null]);
  });

  it('x²/(x − 1): x = 1 vertical (−∞ left, +∞ right), y = x + 1 both ways, max 0 at 0, min 4 at 2 (Q-5.10-min-above-max)', () => {
    const P = PRESETS.rat;
    const bad: string[] = [];
    // the division x² = (x − 1)(x + 1) + 1
    for (const x of [-7, -0.5, 0.5, 3, 11]) if (!agree(P.f(x), x + 1 + 1 / (x - 1), 1e-14)) bad.push(`division at ${x}`);
    if (P.f(0) !== 0 || P.f(2) !== 4) bad.push('values');
    // the local min (4) lies above the local max (0): possible only across the asymptote
    if (!(P.critical[1].y > P.critical[0].y)) bad.push('min above max');
    expect(bad).toEqual([]);
    expect([P.vertical, P.plusInf, P.minusInf]).toEqual([[{ x: 1, left: -Infinity, right: Infinity }], { m: 1, b: 1 }, { m: 1, b: 1 }]);
  });

  it('(2x² + 3x − 1)/(x − 1) = 2x + 5 + 4/(x − 1): slant y = 2x + 5 (b = 5), extrema 7 ∓ 4√2 at 1 ∓ √2 (Q-5.10-slant)', () => {
    const P = PRESETS.slant5;
    const bad: string[] = [];
    for (const x of [-9, -1, 0, 2, 4, 13]) if (!agree(P.f(x), 2 * x + 5 + 4 / (x - 1), 1e-14)) bad.push(`division at ${x}`);
    if (!agree(P.f(1 - SQ2), 7 - 4 * SQ2, 1e-13)) bad.push('f(1 − √2)');
    if (!agree(P.f(1 + SQ2), 7 + 4 * SQ2, 1e-14)) bad.push('f(1 + √2)');
    expect(bad).toEqual([]);
    expect([P.plusInf, P.critical.map((c) => c.kind)]).toEqual([{ m: 2, b: 5 }, ['max', 'min']]);
  });

  it('x/(x² + 1): min −1/2 at −1, max 1/2 at 1, three inflections −√3, 0, √3 with f = ∓√3/4, 0', () => {
    const P = PRESETS.witch;
    expect(P.inflections.map((p) => p.x)).toEqual([-SQ3, 0, SQ3]);
    const bad: string[] = [];
    if (P.f(1) !== 0.5 || P.f(-1) !== -0.5) bad.push('extremum values');
    for (const p of P.inflections) if (!agree(P.f(p.x), (Math.sign(p.x) * SQ3) / 4, 1e-14) || !agree(p.y, P.f(p.x), 1e-14)) bad.push(`f(${p.x})`);
    expect(bad).toEqual([]);
  });

  it('x² e^{−x}: min 0 at 0, max 4/e² at 2, y = 0 at +∞, inflections 2 ± √2 (Q-5.10-local-max)', () => {
    const P = PRESETS.x2e;
    expect([P.f(0), P.critical[0].kind, P.critical[1].kind, P.plusInf, P.minusInf]).toEqual([0, 'min', 'max', { m: 0, b: 0 }, null]);
    const bad: string[] = [];
    if (!agree(P.f(2), 4 * Math.exp(-2), 1e-15) || !agree(P.critical[1].y, 0.5413411329464508, 1e-15)) bad.push('4/e²');
    // (2 ± √2)² = 6 ± 4√2
    for (const p of P.inflections) if (!agree(p.y, P.f(p.x), 1e-14) || Math.abs(p.x * p.x - 4 * p.x + 2) > 1e-14) bad.push(`inflection ${p.x}`);
    expect(bad).toEqual([]);
  });

  it('√(x² + 4x): y = x + 2 at +∞ and y = −x − 2 at −∞ (Q-5.10-sqrt); domain x ≤ −4 or x ≥ 0', () => {
    const P = PRESETS.sqrt4;
    expect([P.plusInf, P.minusInf]).toEqual([{ m: 1, b: 2 }, { m: -1, b: -2 }]);
    expect([-5, -4, -3, -1, 0, 1].map((x) => inDomain(P.domain, x))).toEqual([true, true, false, false, true, true]);
    // the conjugate forms: √(x² + 4x) − x = 4x/(√(x² + 4x) + x), √(x² + 4x) + x = 4x/(√(x² + 4x) − x)
    const bad: string[] = [];
    for (const x of [1, 10, 1e3]) if (!agree(P.f(x) - x, (4 * x) / (P.f(x) + x), 1e-12)) bad.push(`+${x}`);
    for (const x of [-5, -10, -1e3]) if (!agree(P.f(x) + x, (4 * x) / (P.f(x) - x), 1e-12)) bad.push(`${x}`);
    expect(bad).toEqual([]);
  });

  it('x³ − 3x + 1: max 3 at −1, min −1 at 1; eˣ/x: min e at 1; ln x − x: max −1 at 1', () => {
    expect([PRESETS.cubic31.f(-1), PRESETS.cubic31.f(1), PRESETS.cubic31.f(0)]).toEqual([3, -1, 1]);
    expect([PRESETS.expx.f(1), PRESETS.expx.critical[0].y, PRESETS.lnx2.f(1), PRESETS.lnx2.critical[0].y]).toEqual([E, E, -1, -1]);
    expect(snapValues('cubic31')).toEqual([3, -1]);
  });
});

describe('derivatives: the closed forms of f′ and f″ against the numerical probe', () => {
  it('on a grid of each window (away from the cuts), f′ matches centralDiff(f) and f″ matches secondDiff(f) and centralDiff(f′)', () => {
    const bad: string[] = [];
    for (const id of STUDY_IDS) {
      const P = PRESETS[id];
      let w1 = 0;
      let w2 = 0;
      for (const x of grid(P.view.x[0], P.view.x[1], 801)) {
        if (!inDomain(P.domain, x) || nearSpecial(id, x, 0.05) || !inDomain(P.domain, x - 0.01) || !inDomain(P.domain, x + 0.01)) continue;
        const scale = Math.max(1, Math.abs(P.f(x)));
        w1 = Math.max(w1, Math.abs(P.d1(x) - centralDiff(P.f, x)) / Math.max(scale, Math.abs(P.d1(x))));
        w2 = Math.max(w2, Math.abs(P.d2(x) - secondDiff(P.f, x)) / Math.max(scale, Math.abs(P.d2(x))));
        w2 = Math.max(w2, Math.abs(P.d2(x) - centralDiff(P.d1, x)) / Math.max(1, Math.abs(P.d2(x))));
      }
      if (!(w1 < 1e-7)) bad.push(`${id} f′ worst ${w1}`);
      if (!(w2 < 1e-5)) bad.push(`${id} f″ worst ${w2}`);
    }
    expect(bad).toEqual([]);
  });
});

describe('critical points and their kinds (5.8.1–5.8.3)', () => {
  it('each critical point: y = f(x); f′(x) = 0 found by bisection on the numerical derivative; the kind seen on a grid', () => {
    const bad: string[] = [];
    for (const id of STUDY_IDS) {
      const P = PRESETS[id];
      for (const c of P.critical) {
        const tag = `${id} at ${c.x}`;
        if (!agree(c.y, P.f(c.x), 1e-13)) bad.push(`${tag}: y`);
        const r = 0.1;
        if (c.diff) {
          // f′(x) = 0 exactly in the closed form, and the probe agrees (absolute: the value is an exact 0)
          if (Math.abs(P.d1(c.x)) > 1e-13) bad.push(`${tag}: f′ ≠ 0`);
          if (Math.abs(centralDiff(P.f, c.x)) > 1e-7 * Math.max(1, Math.abs(c.y))) bad.push(`${tag}: probe f′ ≠ 0`);
          // where the numerical derivative changes sign, bisection on it finds the point
          const dl = centralDiff(P.f, c.x - r);
          const dr = centralDiff(P.f, c.x + r);
          if (dl * dr < 0) {
            const root = bisect((x) => centralDiff(P.f, x, 1e-6), c.x - r, c.x + r, 1e-13);
            if (Math.abs(root - c.x) > 1e-6) bad.push(`${tag}: bisection root ${root}`);
          }
        } else {
          // not differentiable: the one-sided difference quotients grow without bound
          const ql = [1e-3, 1e-6, 1e-9].map((h) => diffQuotient(P.f, c.x, -h));
          const qr = [1e-3, 1e-6, 1e-9].map((h) => diffQuotient(P.f, c.x, h));
          if (!(Math.abs(ql[2]) > 100 && Math.abs(qr[2]) > 100 && Math.abs(ql[2]) > Math.abs(ql[0]) && Math.abs(qr[2]) > Math.abs(qr[0]))) bad.push(`${tag}: quotients ${ql} ${qr}`);
          if (!Number.isNaN(P.d1(c.x))) bad.push(`${tag}: f′ should be NaN`);
        }
        // the kind, from a grid of [x − r, x + r] (strict extremum: the grid's extreme is at x and the ends are lower/higher)
        const g = gridExtrema(P.f, c.x - r, c.x + r, 2_001);
        const h = (2 * r) / 2_000;
        const [fl, f0, fr] = [P.f(c.x - r), P.f(c.x), P.f(c.x + r)];
        const kind =
          Math.abs(g.xMax - c.x) <= h && fl < f0 && fr < f0 ? 'max' : Math.abs(g.xMin - c.x) <= h && fl > f0 && fr > f0 ? 'min' : (fl - f0) * (fr - f0) < 0 ? 'neither' : '?';
        if (kind !== c.kind) bad.push(`${tag}: kind ${c.kind}, grid says ${kind}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('the kinds agree with the first-derivative test on the sign table, and every interior cut of f′ is listed (completeness)', () => {
    const bad: string[] = [];
    for (const id of STUDY_IDS) {
      const P = PRESETS[id];
      for (const cut of P.d1Signs.cuts) {
        const s = signsAround(P.d1Signs, cut.x)!;
        const interior = inDomain(P.domain, cut.x) && s.left !== null && s.right !== null;
        const c = P.critical.find((c) => c.x === cut.x);
        if (interior !== !!c) bad.push(`${id}: cut ${cut.x} interior=${interior}, listed=${!!c}`);
        if (!c) continue;
        const kind = s.left === '+' && s.right === '-' ? 'max' : s.left === '-' && s.right === '+' ? 'min' : 'neither';
        if (kind !== c.kind) bad.push(`${id} at ${c.x}: ${c.kind} vs test ${kind}`);
        if ((cut.mark === '0') !== c.diff) bad.push(`${id} at ${c.x}: mark ${cut.mark} vs diff ${c.diff}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('the second-derivative test where it decides (5.8.3), and f″(0) = 0 decides nothing for x³ and x⁴', () => {
    const bad: string[] = [];
    for (const id of STUDY_IDS)
      for (const c of PRESETS[id].critical) {
        if (!c.diff) continue;
        const d2 = PRESETS[id].d2(c.x);
        if (d2 > 0 && c.kind !== 'min') bad.push(`${id} ${c.x}`);
        if (d2 < 0 && c.kind !== 'max') bad.push(`${id} ${c.x}`);
      }
    expect(bad).toEqual([]);
    expect([PRESETS.cube.d2(0), PRESETS.quart.d2(0), PRESETS.cube.critical[0].kind, PRESETS.quart.critical[0].kind]).toEqual([0, 0, 'neither', 'min']);
  });
});

describe('sign tables of f′ and f″ against the probe', () => {
  it('on a dense grid of each window, the table’s sign equals the sign of centralDiff(f) / secondDiff(f) and of the closed form', () => {
    const bad: string[] = [];
    for (const id of STUDY_IDS) {
      const P = PRESETS[id];
      let miss = 0;
      let first = '';
      for (const x of grid(P.view.x[0] - 2, P.view.x[1] + 2, 4_001)) {
        if (nearSpecial(id, x, 2e-3)) continue;
        const want1 = signAt(P.d1Signs, x);
        const want2 = signAt(P.d2Signs, x);
        const got = [sgn(centralDiff(P.f, x)), sgn(P.d1(x)), sgn(secondDiff(P.f, x)), sgn(P.d2(x))];
        if (got[0] !== want1 || got[1] !== want1 || got[2] !== want2 || got[3] !== want2) {
          miss++;
          first ||= `${x}: want ${want1}/${want2} got ${got}`;
        }
      }
      if (miss) bad.push(`${id}: ${miss} mismatches, first ${first}`);
      // the marks: '0' is a zero of the closed form, '×' a point where it does not exist
      for (const T of [
        [P.d1Signs, P.d1],
        [P.d2Signs, P.d2],
      ] as const)
        for (const c of T[0].cuts) if ((c.mark === '0') !== (T[1](c.x) === 0 || Math.abs(T[1](c.x)) < 1e-13)) bad.push(`${id}: mark at ${c.x}`);
    }
    expect(bad).toEqual([]);
  });

  it('inflection points are exactly the cuts of f″ in the domain where the sign changes (5.9.6, 5.9.7)', () => {
    const bad: string[] = [];
    for (const id of STUDY_IDS) {
      const P = PRESETS[id];
      const fromTable = P.d2Signs.cuts
        .filter((c) => {
          const s = signsAround(P.d2Signs, c.x)!;
          return inDomain(P.domain, c.x) && s.left !== null && s.right !== null && s.left !== s.right;
        })
        .map((c) => c.x);
      if (JSON.stringify(fromTable) !== JSON.stringify(P.inflections.map((p) => p.x))) bad.push(`${id}: ${fromTable} vs ${P.inflections.map((p) => p.x)}`);
      for (const p of P.inflections) {
        if (!agree(p.y, P.f(p.x), 1e-13)) bad.push(`${id} ${p.x}: y`);
        if (sgn(secondDiff(P.f, p.x - 0.01)) === sgn(secondDiff(P.f, p.x + 0.01))) bad.push(`${id} ${p.x}: no change of sign`);
      }
    }
    expect(bad).toEqual([]);
  });
});

describe('asymptotes and limits at the ends (5.10.1, 5.10.2)', () => {
  it('vertical: the one-sided values grow without bound with the listed signs', () => {
    const bad: string[] = [];
    for (const id of STUDY_IDS)
      for (const v of PRESETS[id].vertical)
        for (const [side, lim] of [
          [-1, v.left],
          [1, v.right],
        ] as const) {
          const vals = [1e-2, 1e-4, 1e-6, 1e-8].map((h) => PRESETS[id].f(v.x + side * h));
          if (lim === null) {
            if (!vals.every(Number.isNaN)) bad.push(`${id}: defined on side ${side}`);
            continue;
          }
          const grows = vals.every((y, i) => i === 0 || Math.abs(y) > Math.abs(vals[i - 1]));
          if (!grows || Math.sign(vals[3]) !== Math.sign(lim) || !(Math.abs(vals[3]) > 10)) bad.push(`${id} side ${side}: ${vals}`);
        }
    expect(bad).toEqual([]);
  });

  it('line asymptotes: f(x) − (mx + b) shrinks to 0 far out; the limits at ±∞ match', () => {
    const bad: string[] = [];
    for (const id of STUDY_IDS) {
      const P = PRESETS[id];
      for (const [dir, L, lim] of [
        [1, P.plusInf, P.limPlus],
        [-1, P.minusInf, P.limMinus],
      ] as const) {
        if (lim === null) continue;
        // 600, not 1000: e^{1000} overflows a double
        const xs = [10, 100, 600].map((x) => dir * x);
        const ys = xs.map(P.f);
        if (L) {
          const gaps = xs.map((x, i) => Math.abs(ys[i] - (L.m * x + L.b)));
          if (!(gaps[1] < gaps[0] && gaps[2] <= gaps[1] && gaps[2] < 1e-2)) bad.push(`${id} ${dir}: gaps ${gaps}`);
        }
        if (Number.isFinite(lim)) {
          if (!(Math.abs(ys[2] - lim) < 1e-2)) bad.push(`${id} ${dir}: limit ${lim} vs ${ys[2]}`);
        } else if (!(Math.sign(ys[2]) === Math.sign(lim) && Math.abs(ys[2]) > 50 && Math.abs(ys[2]) > Math.abs(ys[1]))) bad.push(`${id} ${dir}: ${ys}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('no line asymptote where none is listed: f(x)/x or f(x) − mx grows without bound (hand algebra, probed)', () => {
    // [preset, side, the quantity that tends to ±∞, its reason]
    const witness: [StudyId, 1 | -1, (x: number) => number][] = [
      ['cubic', 1, (x) => PRESETS.cubic.f(x) / x], // x² − 3x − 9 + 1/x
      ['cubic', -1, (x) => PRESETS.cubic.f(x) / x],
      ['cube', 1, (x) => PRESETS.cube.f(x) / x],
      ['cube', -1, (x) => PRESETS.cube.f(x) / x],
      ['cuberoot', 1, (x) => PRESETS.cuberoot.f(x) / x], // ∛x − 5/∛x
      ['cuberoot', -1, (x) => PRESETS.cuberoot.f(x) / x],
      ['quart', 1, (x) => PRESETS.quart.f(x) / x],
      ['quart', -1, (x) => PRESETS.quart.f(x) / x],
      ['quart8', 1, (x) => PRESETS.quart8.f(x) / x],
      ['quart8', -1, (x) => PRESETS.quart8.f(x) / x],
      ['inv', 1, (x) => PRESETS.inv.f(x) / x], // x + 16/x²
      ['x2e', -1, (x) => PRESETS.x2e.f(x) / x], // x e^{−x}
      ['cubic31', 1, (x) => PRESETS.cubic31.f(x) / x],
      ['cubic31', -1, (x) => PRESETS.cubic31.f(x) / x],
      ['expx', 1, (x) => PRESETS.expx.f(x) / x], // eˣ/x²
      ['lnx2', 1, (x) => PRESETS.lnx2.f(x) + x], // slope −1, but f(x) + x = ln x → ∞
    ];
    const bad: string[] = [];
    for (const [id, dir, g] of witness) {
      if ((dir === 1 ? PRESETS[id].plusInf : PRESETS[id].minusInf) !== null) bad.push(`${id} ${dir}: a line is listed`);
      const v = [10, 100, 600].map((x) => Math.abs(g(dir * x)));
      if (!(v[1] > v[0] && v[2] > v[1] && v[2] > 5)) bad.push(`${id} ${dir}: ${v}`);
    }
    // every side without a listed line, and a domain unbounded there, has a witness
    for (const id of STUDY_IDS)
      for (const dir of [1, -1] as const) {
        const P = PRESETS[id];
        const unbounded = (dir === 1 ? P.limPlus : P.limMinus) !== null;
        const line = dir === 1 ? P.plusInf : P.minusInf;
        if (unbounded && !line && !witness.some(([w, d]) => w === id && d === dir)) bad.push(`${id} ${dir}: no witness`);
      }
    expect(bad).toEqual([]);
  });

  it('slant guesses within 0.01 match, and only those (the figure’s slant-fit check)', () => {
    expect([
      lineMatches('rat', 1, 1),
      lineMatches('rat', 1.01, 0.99),
      lineMatches('rat', 1.02, 1),
      lineMatches('slant5', 2, 5),
      lineMatches('sqrt4', 1, 2),
      lineMatches('sqrt4', -1, -2),
      lineMatches('witch', 0, 0),
    ]).toEqual([['plus', 'minus'], ['plus', 'minus'], [], ['plus', 'minus'], ['plus'], ['minus'], ['plus', 'minus']]);
  });
});

describe('monotone pieces and the number of solutions of f(x) = k (5.10.4)', () => {
  it('x³ − 3x + 1: pieces (−∞, −1] ↑ to 3, [−1, 1] ↓ to −1, [1, ∞) ↑; counts 1, 2, 3, 2, 1 across k = 4, 3, 0, −1, −2', () => {
    expect(pieces('cubic31').map((p) => [p.lo, p.hi, p.loIn, p.hiIn, p.from, p.to, p.dir])).toEqual([
      [-Infinity, -1, false, true, -Infinity, 3, 1],
      [-1, 1, true, true, 3, -1, -1],
      [1, Infinity, true, false, -1, Infinity, 1],
    ]);
    expect([4, 3, 0, -1, -2].map((k) => solveCount('cubic31', k).xs.length)).toEqual([1, 2, 3, 2, 1]);
    // the touching points are the critical points themselves
    expect([solveCount('cubic31', 3).xs[0], solveCount('cubic31', -1).xs[1]]).toEqual([-1, 1]);
  });

  it('eˣ/x: (−∞, 0) ↓ from 0 to −∞, (0, 1] ↓ from ∞ to e, [1, ∞) ↑; exactly one positive solution at k = e (Q-5.10-threshold)', () => {
    expect(pieces('expx').map((p) => [p.lo, p.hi, p.from, p.to, p.dir])).toEqual([
      [-Infinity, 0, 0, -Infinity, -1],
      [0, 1, Infinity, E, -1],
      [1, Infinity, E, Infinity, 1],
    ]);
    const pos = (k: number) => solveCount('expx', k).xs.filter((x) => x > 0);
    expect([pos(E), pos(E + 0.01).length, pos(E - 0.01).length, solveCount('expx', 0).xs.length, solveCount('expx', -1).xs.length]).toEqual([[1], 2, 0, 0, 1]);
  });

  it('ln x − x = −2 has two solutions (review-13: ln x = x − 2), −1 one, 0 none', () => {
    const r = solveCount('lnx2', -2);
    expect([r.xs.length, solveCount('lnx2', -1).xs, solveCount('lnx2', 0).xs.length]).toEqual([2, [1], 0]);
    expect(r.xs.every((x) => Math.abs(Math.log(x) - (x - 2)) < 1e-11)).toBe(true);
  });

  it('every preset: on each piece f is strictly monotone in the listed direction (grid probe)', () => {
    const bad: string[] = [];
    for (const id of STUDY_IDS)
      for (const pc of pieces(id)) {
        const lo = Math.max(pc.lo, PRESETS[id].view.x[0] - 3);
        const hi = Math.min(pc.hi, PRESETS[id].view.x[1] + 3);
        const xs = grid(lo, hi, 2_001).filter((x) => inDomain(PRESETS[id].domain, x) && x >= pc.lo && x <= pc.hi);
        const ys = xs.map(PRESETS[id].f);
        const ok = ys.every((y, i) => i === 0 || (y - ys[i - 1]) * pc.dir > 0);
        if (!ok) bad.push(`${id} piece [${pc.lo}, ${pc.hi}]`);
      }
    expect(bad).toEqual([]);
  });

  it('every preset: the count equals the sign changes of f − k on a fine grid, and each solution solves f(x) = k', () => {
    const bad: string[] = [];
    for (const id of STUDY_IDS) {
      const P = PRESETS[id];
      // a uniform grid on a wide window, refined towards every finite open end of the domain
      const opens = P.domain.flatMap((I) => [...(Number.isFinite(I.lo) && !I.loIn ? [[I.lo, 1]] : []), ...(Number.isFinite(I.hi) && !I.hiIn ? [[I.hi, -1]] : [])]);
      const pts = [...grid(P.view.x[0] - 100, P.view.x[1] + 100, 40_001), ...opens.flatMap(([e, s]) => Array.from({ length: 14 }, (_, j) => e + s * 10 ** -(j + 1)))].sort((a, b) => a - b);
      const ys = pts.map(P.f);
      const ks = grid(P.kRange[0], P.kRange[1], 9).map((k) => k + 0.0123);
      for (const k of ks) {
        let changes = 0;
        for (let i = 1; i < pts.length; i++) {
          const same = P.domain.some((I) => pts[i - 1] >= I.lo && pts[i] <= I.hi && inDomain(P.domain, pts[i - 1]) && inDomain(P.domain, pts[i]));
          if (same && (ys[i - 1] - k) * (ys[i] - k) < 0) changes++;
        }
        const r = solveCount(id, k);
        if (r.xs.length !== changes) bad.push(`${id} k=${k}: ${r.xs.length} vs grid ${changes}`);
        for (const x of r.xs) if (!(Math.abs(P.f(x) - k) <= 1e-9 * Math.max(1, Math.abs(k)))) bad.push(`${id} k=${k}: f(${x}) = ${P.f(x)}`);
      }
    }
    expect(bad).toEqual([]);
  });
});

describe('the figure’s queries', () => {
  it('nearCritical finds a point within 0.02 only; modes fit the contract', () => {
    expect([nearCritical('cubic', -1.015)?.x, nearCritical('cubic', -1.03), nearCritical('cuberoot', 0.01)?.diff, nearCritical('cube', 0)?.kind]).toEqual([-1, null, false, 'neither']);
    expect([fitsMode('rat', 'interval'), fitsMode('quart8', 'interval'), fitsMode('inv', 'interval'), fitsMode('sqrt4', 'extrema')]).toEqual([false, true, true, false]);
  });

  it('every interval range lies inside one interval of the domain, and its start inside the range', () => {
    const bad: string[] = [];
    for (const id of STUDY_IDS) {
      const P = PRESETS[id];
      if (!P.iv || !P.iv0) continue;
      const [lo, hi] = P.iv;
      if (!P.domain.some((I) => inDomain([I], lo) && inDomain([I], hi))) bad.push(`${id}: range`);
      if (!(P.iv0[0] >= lo && P.iv0[1] <= hi && P.iv0[0] < P.iv0[1])) bad.push(`${id}: start`);
    }
    expect(bad).toEqual([]);
  });
});
