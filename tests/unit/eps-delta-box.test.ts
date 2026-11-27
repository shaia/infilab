/** EpsDeltaBox's state, text steps and task conditions (src/sims/epsdelta/model.ts), without a DOM. */

import katex from 'katex';
import { describe, expect, it } from 'vitest';
import { PRESETS, PRESET_IDS, TRIPLES, TRIPLE_IDS } from '~/math/epsdelta';
import {
  EPS_LADDER,
  analyse,
  applyStep,
  deltaAt,
  deltaIndex,
  deltaMaxIdx,
  fresh,
  newTaskContext,
  showsL,
  sidesOf,
  taskKey,
  tasksFor,
  withFn,
  withSide,
  type BoxState,
  type EpsDeltaBoxProps,
  type TaskContext,
} from '~/sims/epsdelta/model';

const ALL = ['fit-delta', 'largest-delta', 'no-delta', 'hole', 'squeeze-delta', 'sinc-delta', 'one-side', 'sides-differ', 'find-K', 'find-delta-M', 'no-K-M'];

const ctxOf = (stepKey: string | null = null): TaskContext => newTaskContext(ALL, stepKey);
const ei = (e: number) => EPS_LADDER.indexOf(e);
const di = (d: number) => deltaIndex(d);

/** the student's change `patch` from `prev`: the tasks it ticks */
function act(prev: BoxState, patch: Partial<BoxState>, ctx = ctxOf()) {
  const next = { ...prev, ...patch };
  return tasksFor(prev, patch, next, analyse(next), ctx);
}

const start = (p: Partial<EpsDeltaBoxProps>) => fresh({ id: 'fig', ...p });

describe('presets', () => {
  it('every preset’s and triple’s TeX renders under KaTeX’s strict mode', () => {
    for (const id of PRESET_IDS) expect(() => katex.renderToString(PRESETS[id].tex, { throwOnError: true, strict: 'error' })).not.toThrow();
    for (const id of TRIPLE_IDS) expect(() => katex.renderToString(TRIPLES[id].tex, { throwOnError: true, strict: 'error' })).not.toThrow();
  });
  it('every preset fits a mode, and its point lies inside its window (or is ±∞)', () => {
    for (const id of PRESET_IDS) {
      const p = PRESETS[id];
      expect(p.modes.length).toBeGreaterThan(0);
      if (Number.isFinite(p.a)) expect(p.a > p.x[0] && p.a < p.x[1]).toBe(true);
    }
  });
});

describe('ladders', () => {
  it('the δ ladder: the documented indices, and index ↔ value round trips', () => {
    expect([0.0001, 0.001, 0.01, 0.1, 1, 0.02, 0.0166, 0.333, 0.5].map(deltaIndex)).toEqual([0, 900, 1800, 2700, 3600, 1900, 1866, 2933, 3100]);
    for (let k = 0; k <= 3700; k += 7) expect(deltaIndex(deltaAt(k))).toBe(k);
    for (let k = 1; k <= 3700; k++) expect(deltaAt(k) / deltaAt(k - 1)).toBeLessThan(1.0101);
  });
  it('δ never exceeds the window: sq3 up to 1, sqrt0 up to 1 on the right, sinc-squeeze up to π/2', () => {
    expect(deltaAt(deltaMaxIdx(start({ fn: 'sq3' })))).toBe(1);
    expect(deltaAt(deltaMaxIdx(start({ mode: 'one-sided', fn: 'sqrt0' })))).toBe(1);
    expect(deltaAt(deltaMaxIdx(start({ mode: 'squeeze' })))).toBeLessThanOrEqual(Math.PI / 2);
    expect(start({ fn: 'sq3', delta: 7 }).di).toBe(deltaMaxIdx(start({ fn: 'sq3' })));
  });
});

describe('state and text steps', () => {
  it('defaults per mode', () => {
    expect(start({})).toMatchObject({ mode: 'limit', fn: 'sq3', L: 9, side: 'both' });
    expect(EPS_LADDER[start({}).ei]).toBe(0.1);
    expect(deltaAt(start({}).di)).toBe(0.5);
    expect(start({ mode: 'squeeze' }).fn).toBe('sinc-squeeze');
    expect(start({ mode: 'one-sided' })).toMatchObject({ fn: 'floor2', side: 'left', L: 1 });
    expect(start({ mode: 'one-sided', fn: 'sqrt0' })).toMatchObject({ side: 'right', L: 0 });
    expect(start({ mode: 'at-infinity' })).toMatchObject({ fn: 'ratinf', L: 1.5, K: 5 });
    expect(start({ mode: 'infinite' })).toMatchObject({ fn: 'invsq', M: 25, side: 'both' });
  });
  it('a preset that does not fit the mode is replaced by the first offered one that does', () => {
    expect(start({ mode: 'one-sided', fn: 'sq3', fns: ['sq3', 'mono-jump'] }).fn).toBe('mono-jump');
    expect(start({ mode: 'squeeze', fn: 'sq3' }).fn).toBe('sinc-squeeze');
  });
  it('the L slider: shown for step, floor2 and mono-jump in mode limit, mono-jump one-sided, xsinx at ∞, freeL', () => {
    expect(showsL(start({ fn: 'step' }))).toBe(true);
    expect(start({ fn: 'step' }).L).toBe(0.5);
    expect(showsL(start({ fn: 'sq3' }))).toBe(false);
    expect(showsL(start({ fn: 'sq3', freeL: true }))).toBe(true);
    expect(start({ fn: 'sq3', freeL: true }).L).toBe(9);
    expect(showsL(start({ mode: 'one-sided', fn: 'floor2' }))).toBe(false);
    expect(start({ mode: 'one-sided', fn: 'mono-jump' })).toMatchObject({ L: 0.75 });
    expect(showsL(start({ mode: 'one-sided', fn: 'mono-jump' }))).toBe(true);
    expect(showsL(start({ mode: 'at-infinity', fn: 'xsinx' }))).toBe(true);
    expect(showsL(start({ mode: 'infinite' }))).toBe(false);
  });
  it('a new side moves L to that side’s limit on floor2, and keeps the student’s L on mono-jump', () => {
    const f = start({ mode: 'one-sided', fn: 'floor2' });
    expect(withSide(f, 'right').L).toBe(2);
    const m = { ...start({ mode: 'one-sided', fn: 'mono-jump' }), L: 0.5 };
    expect(withSide(m, 'right').L).toBe(0.5);
  });
  it('sides offered: one-sided both sides (sqrt0 right only), recip0 in mode infinite three, elsewhere none', () => {
    expect(sidesOf('one-sided', 'floor2')).toEqual(['left', 'right']);
    expect(sidesOf('one-sided', 'sqrt0')).toEqual(['right']);
    expect(sidesOf('infinite', 'recip0')).toEqual(['both', 'right', 'left']);
    expect(sidesOf('infinite', 'invsq')).toEqual(['both']);
    expect(sidesOf('limit', 'sq3')).toEqual(['both']);
  });
  it('a step naming a preset resets L, δ and the side unless it gives them; it may give eps, delta, L, M, K', () => {
    const s0 = start({ fns: ['sq3', 'recip2'] });
    const s1 = applyStep({ ...s0, L: 3 }, { fn: 'recip2', eps: 0.05, delta: 0.18 }, { id: 'fig' });
    expect(s1).toMatchObject({ fn: 'recip2', L: 0.5 });
    expect(EPS_LADDER[s1.ei]).toBe(0.05);
    expect(deltaAt(s1.di)).toBe(0.18);
    const s2 = applyStep(s0, { mode: 'infinite', M: 100, delta: 0.1 }, { id: 'fig' });
    expect(s2).toMatchObject({ mode: 'infinite', fn: 'invsq', M: 100 });
    const s3 = applyStep(start({ mode: 'one-sided' }), { side: 'right' }, { id: 'fig' });
    expect(s3).toMatchObject({ side: 'right', L: 2 });
    const s4 = applyStep(s0, { L: 9.2, bogus: 1, fn: 'nope' }, { id: 'fig' });
    expect(s4).toMatchObject({ fn: 'sq3', L: 9.2 });
  });
});

describe('the analysis', () => {
  it('sq3 at ε = 0.1: δ = 0.0166 fits, 0.0167 does not; the closed form is 0.016620…', () => {
    const s = { ...start({ fn: 'sq3' }), ei: ei(0.1) };
    expect(analyse({ ...s, di: di(0.0166) }).fits).toBe(true);
    const bad = analyse({ ...s, di: di(0.0167) });
    expect(bad.fits).toBe(false);
    expect(bad.fail!).toBeGreaterThan(3.0166);
    expect(bad.star).toBeCloseTo(0.0166206, 6);
  });
  it('hole: f(3) = 100 is drawn and noted as ignored; removable: undefined at 2', () => {
    const h = analyse(start({ fn: 'hole' }));
    expect(h).toMatchObject({ fa: 100, faIgnored: true });
    expect(analyse(start({ fn: 'removable' }))).toMatchObject({ fa: null, faIgnored: false });
    expect(analyse(start({ fn: 'sq3' }))).toMatchObject({ fa: 9, faIgnored: false });
  });
  it('the helper: the sampled largest δ, only when showBest', () => {
    const s = { ...start({ fn: 'recip2' }), ei: ei(0.1) };
    expect(analyse(s).best).toBeNull();
    const b = analyse({ ...s, showBest: true }).best!;
    expect(b.value!).toBeCloseTo(1 / 3, 6);
  });
  it('squeeze: δ fits the outer functions of sinc-squeeze exactly up to arccos(1 − ε)', () => {
    const s = { ...start({ mode: 'squeeze' }), ei: ei(0.05) };
    const ok = analyse({ ...s, di: di(0.317) });
    expect(ok.squeeze).toMatchObject({ lowerFail: null, upperFail: null });
    expect(ok.fits).toBe(true);
    expect(analyse({ ...s, di: di(0.318) }).squeeze!.lowerFail).not.toBeNull();
  });
  it('infinite: recip0 from the left asks f(x) < −M', () => {
    const s = withSide(start({ mode: 'infinite', fn: 'recip0', M: 100 }), 'left');
    const an = analyse({ ...s, di: di(0.01) });
    expect(an).toMatchObject({ dir: -1, level: -100, fits: true, star: 0.01 });
    expect(analyse({ ...s, di: di(0.0101) }).fits).toBe(false);
  });
});

describe('tasks', () => {
  it('fit-delta: sq3, ε ≤ 0.1, a fitting δ reached by moving δ', () => {
    const s = { ...start({ fn: 'sq3' }), ei: ei(0.1) };
    expect(act(s, { di: di(0.0166) })).toContain('fit-delta');
    expect(act(s, { di: di(0.02) })).not.toContain('fit-delta');
    expect(act({ ...s, ei: ei(0.2) }, { di: di(0.01) })).not.toContain('fit-delta');
  });
  it('largest-delta: within 2% of δ*, on sq3 or recip2', () => {
    const s = { ...start({ fn: 'sq3' }), ei: ei(0.1) };
    expect(act(s, { di: di(0.0166) })).toContain('largest-delta');
    expect(act(s, { di: di(0.016) })).not.toContain('largest-delta');
    const r = { ...start({ fn: 'recip2' }), ei: ei(0.1) };
    expect(act(r, { di: di(0.333) })).toContain('largest-delta');
    expect(act(r, { di: di(0.32) })).not.toContain('largest-delta');
    expect(act(r, { di: di(0.334) })).not.toContain('largest-delta');
  });
  it('no-delta: three different L on step, each with δ ≤ 0.01 and no fit', () => {
    const ctx = ctxOf();
    const s = { ...start({ fn: 'step' }), di: di(0.005) };
    expect(act(s, { L: 0 }, ctx)).toEqual([]);
    expect(act({ ...s, L: 0 }, { L: 0.5 }, ctx)).toEqual([]);
    expect(act({ ...s, L: 0.5 }, { L: 0.5 }, ctx)).toEqual([]);
    expect(act({ ...s, L: 0.5, di: di(0.1) }, { L: 1 }, ctx)).toEqual([]);
    expect(act({ ...s, L: 0.5 }, { L: 1 }, ctx)).toContain('no-delta');
  });
  it('hole: a fitting δ on the preset with f(3) = 100', () => {
    const s = { ...start({ fn: 'hole' }), ei: ei(0.1) };
    expect(act(s, { di: di(0.01) })).toContain('hole');
  });
  it('sinc-delta: sinc or sin3x at ε ≤ 0.05', () => {
    const s = { ...start({ fn: 'sinc' }), ei: ei(0.05) };
    expect(act(s, { di: di(0.5) })).toContain('sinc-delta');
    expect(act(s, { di: di(0.6) })).not.toContain('sinc-delta');
    expect(act({ ...start({ fn: 'sin3x' }), ei: ei(0.05) }, { di: di(0.1) })).toContain('sinc-delta');
  });
  it('squeeze-delta: ε ≤ 0.05 and δ fits both outer functions', () => {
    const s = { ...start({ mode: 'squeeze' }), ei: ei(0.05) };
    expect(act(s, { di: di(0.3) })).toContain('squeeze-delta');
    expect(act(s, { di: di(0.4) })).not.toContain('squeeze-delta');
    const x = { ...start({ mode: 'squeeze', fn: 'xsin-squeeze' }), ei: ei(0.02) };
    expect(act(x, { di: di(0.02) })).toContain('squeeze-delta');
  });
  it('one-side: floor2 from the left with L = 1, ε ≤ 0.1', () => {
    const s = { ...start({ mode: 'one-sided', fn: 'floor2' }), ei: ei(0.1) };
    expect(act(s, { di: di(0.5) })).toContain('one-side');
    const r = withSide(s, 'right');
    expect(act(r, { di: di(0.5) })).not.toContain('one-side');
  });
  it('sides-differ: fitting δ on both sides of mono-jump, with two different L', () => {
    const ctx = ctxOf();
    const s = { ...start({ mode: 'one-sided', fn: 'mono-jump' }), ei: ei(0.1), di: di(0.1) };
    // the start L = 3/4 = f(1) fits neither side
    expect(act(s, { di: di(0.05) }, ctx)).toEqual([]);
    expect(act(s, { L: 0.5 }, ctx)).toEqual([]);
    const r = { ...s, L: 0.5, side: 'right' as const };
    expect(act(r, { L: 1 }, ctx)).toContain('sides-differ');
  });
  it('sides-differ is not ticked by one L on both sides at ε = 0.5 (ε > 0.1)', () => {
    const ctx = ctxOf();
    const s = { ...start({ mode: 'one-sided', fn: 'mono-jump' }), ei: ei(0.5), di: di(0.1) };
    expect(act(s, { di: di(0.2) }, ctx)).toEqual([]);
    expect(act({ ...s, side: 'right' }, { di: di(0.2) }, ctx)).toEqual([]);
  });
  it('find-K: ratinf at ε ≤ 0.05, K moved past K* = 16.12', () => {
    const s = { ...start({ mode: 'at-infinity' }), ei: ei(0.05) };
    expect(act(s, { K: 16.2 })).toContain('find-K');
    expect(act(s, { K: 16 })).not.toContain('find-K');
  });
  it('find-delta-M: invsq, M ≥ 100, δ ≤ 1/√M', () => {
    const s = start({ mode: 'infinite', fn: 'invsq', M: 100 });
    expect(act(s, { di: di(0.1) })).toContain('find-delta-M');
    expect(act(s, { di: di(0.101) })).not.toContain('find-delta-M');
    expect(act({ ...s, M: 50 }, { di: di(0.1) })).not.toContain('find-delta-M');
  });
  it('no-K-M: xsinx in mode infinite, M ≥ 10, K ≥ 30', () => {
    const s = { ...start({ mode: 'infinite', fn: 'xsinx' }), M: 10 };
    expect(act(s, { K: 30 })).toContain('no-K-M');
    expect(act(s, { K: 20 })).not.toContain('no-K-M');
  });
  it('a text step never ticks: the state the step produced is skipped exactly', () => {
    const s0 = start({ fn: 'sq3' });
    const stepped = applyStep(s0, { eps: 0.1, delta: 0.0166 }, { id: 'fig' });
    const ctx = ctxOf(taskKey(stepped));
    // the student moves δ away and back to the step's δ: the step's exact state never ticks
    expect(act({ ...stepped, di: di(0.5) }, { di: stepped.di }, ctx)).toEqual([]);
    // a different fitting δ does
    expect(act(stepped, { di: di(0.016) }, ctx)).toContain('fit-delta');
  });
  it('picking a preset or a mode never ticks', () => {
    const s = { ...start({ fns: ['sq3', 'hole'] }), ei: ei(0.1), di: di(0.01) };
    const h = withFn(s, 'limit', 'hole');
    expect(tasksFor(s, { fn: 'hole' }, h, analyse(h), ctxOf())).toEqual([]);
  });
});
