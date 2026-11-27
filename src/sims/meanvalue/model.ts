/**
 * The state, the text-step handling and the task conditions of `MeanValue` (see the header of ../MeanValue.tsx for the
 * API). Pure: no DOM, no canvas, so the tick conditions are unit-tested (tests/math/meanvalue.test.ts). Every number
 * comes from src/math/meanvalue.ts.
 */

import {
  DEFAULT_FN,
  PRESETS,
  binOf,
  defaultC,
  distToC,
  fitsMode,
  isMode,
  isMvId,
  snapB,
  snapC,
  thmPoints,
  type MvId,
  type MvMode,
} from '~/math/meanvalue';
import type { StepState } from '~/ui/steps';

export interface MeanValueProps {
  id: string;
  mode?: MvMode;
  fn?: MvId;
  /** the presets offered as chips; only those that fit the current mode are shown (none or one: no chips) */
  fns?: MvId[];
  /** the probe point */
  c?: number;
  /** the endpoints; only a preset with a movable end uses them (log: b ∈ [0.5, 5]); a is fixed in every preset */
  a?: number;
  b?: number;
  showC?: boolean;
  tasks?: string[];
  /** filled by MeanValue.astro: the KaTeX HTML of each preset's formula, by preset id */
  formulas?: Record<string, string>;
}

export interface MvState {
  mode: MvMode;
  fn: MvId;
  a: number;
  b: number;
  c: number;
  showC: boolean;
}

export const TASK_LABEL: Record<string, string> = {
  'rolle-find': 'על ⁦x³ − 3x⁩, הזיזו את c עד שהמשיק אופקי (עד ⁦0.01⁩ מנקודה שמשפט רול מבטיח).',
  'rolle-break': 'על ⁦|x|⁩ או על פונקציית הקפיצה, הזיזו את c דרך כל חמשת החלקים של הקטע: האם יש נקודה שבה המשיק אופקי?',
  'mvt-find': 'על ⁦x³⁩ ב-⁦[0, 2]⁩, הזיזו את c עד שהמשיק מקביל למיתר (עד ⁦0.01⁩ מ-⁦2/√3⁩).',
  'mvt-abs': 'על ⁦|x|⁩ ב-⁦[−1, 2]⁩, הזיזו את c דרך כל חמשת החלקים של הקטע: האם יש נקודה שבה המשיק מקביל למיתר?',
  'mvt-move': 'על ⁦ln(1 + x)⁩, שנו את b לפחות פעמיים, ובכל פעם מצאו את c שבה המשיק מקביל למיתר (עד ⁦0.02⁩).',
  'cauchy-find': 'על הזוג ⁦f = t², g = t³⁩, הזיזו את c עד ששני האגפים שווים (עד ⁦0.01⁩ מ-⁦14/9⁩).',
};

/** the no-c presets on which the sweep of the five fifths is counted, and the task it ticks */
export const SWEEP: Partial<Record<MvId, string>> = { abs: 'rolle-break', jump: 'rolle-break', tilt: '', abs2: 'mvt-abs' };

/** the preset for a mode: `fn` if it fits, else the first of `fns` that fits, else the mode's default */
export function fnFor(mode: MvMode, fn: unknown, fns?: MvId[]): MvId {
  if (isMvId(fn) && fitsMode(fn, mode)) return fn;
  return (fns ?? []).find((id) => isMvId(id) && fitsMode(id, mode)) ?? DEFAULT_FN[mode];
}

/** a fresh state on preset `fn`, with c and b from the arguments when given */
export function withFn(mode: MvMode, fn: MvId, showC: boolean, c?: unknown, b?: unknown): MvState {
  const P = PRESETS[fn];
  const bb = snapB(fn, typeof b === 'number' ? b : undefined);
  const cc = typeof c === 'number' && Number.isFinite(c) ? snapC(P.a, bb, c) : defaultC(fn, bb);
  return { mode, fn, a: P.a, b: bb, c: cc, showC };
}

export function fresh(p: MeanValueProps): MvState {
  const mode = isMode(p.mode) ? p.mode : 'lagrange';
  return withFn(mode, fnFor(mode, p.fn, p.fns), p.showC ?? false, p.c, p.b);
}

/**
 * A text step's state. A new mode keeps the preset if it fits, else takes the first fitting one of `fns`; naming a
 * preset or a mode resets c and b to the preset's start unless the same step gives them. Unknown keys and values that
 * do not fit are ignored.
 */
export function applyStep(prev: MvState, st: StepState, props: MeanValueProps): MvState {
  const mode = isMode(st.mode) ? st.mode : prev.mode;
  const fn = isMvId(st.fn) && fitsMode(st.fn, mode) ? st.fn : fitsMode(prev.fn, mode) ? prev.fn : fnFor(mode, undefined, props.fns);
  const showC = typeof st.showC === 'boolean' ? st.showC : prev.showC;
  if (fn !== prev.fn || mode !== prev.mode) return withFn(mode, fn, showC, st.c, st.b);
  const b = typeof st.b === 'number' ? snapB(fn, st.b) : prev.b;
  const c = snapC(prev.a, b, typeof st.c === 'number' && Number.isFinite(st.c) ? st.c : prev.c);
  return { ...prev, b, c, showC };
}

/** the state as a key: a move that lands exactly on the last text step's state ticks nothing */
export const taskKey = (s: MvState) => JSON.stringify([s.mode, s.fn, s.b, s.c, s.showC]);

export interface TaskContext {
  want: Set<string>;
  /** the taskKey of the last text step's state, or null */
  stepKey: string | null;
  /** fifths of (a, b) the student's own probe moves visited, on `binsFn` */
  bins: Set<number>;
  binsFn: MvId | null;
  /** log: the b the student last set, waiting for a probe placed at its c */
  pendingB: number | null;
  /** log: the b values (set by the student) at which the student then placed the probe within 0.02 of c */
  bHits: Set<number>;
}

export const newTaskContext = (tasks: string[]): TaskContext => ({
  want: new Set(tasks),
  stepKey: null,
  bins: new Set(),
  binsFn: null,
  pendingB: null,
  bHits: new Set(),
});

/** a text step moved the figure: forget the half-done b-chain (the step's b is not the student's) */
export function onStep(ctx: TaskContext, next: MvState) {
  ctx.stepKey = taskKey(next);
  ctx.pendingB = null;
  if (ctx.binsFn !== next.fn) {
    ctx.bins = new Set();
    ctx.binsFn = next.fn;
  }
}

/** the student picked another preset: the sweep and the b-chain start over */
export function onPick(ctx: TaskContext, next: MvState) {
  ctx.bins = new Set();
  ctx.binsFn = next.fn;
  ctx.pendingB = null;
}

const C_TOL = 0.01;
const LOG_TOL = 0.02;

/**
 * The student's own change from `prev` to `next` (same preset): the tasks it completes. A step never calls this, and
 * a change that lands exactly on the last step's state counts for nothing.
 */
export function tasksFor(prev: MvState, next: MvState, ctx: TaskContext): string[] {
  const out: string[] = [];
  if (next.fn !== prev.fn || next.mode !== prev.mode) return out;
  if (ctx.stepKey !== null && ctx.stepKey === taskKey(next)) return out;
  const want = (t: string) => ctx.want.has(t);
  const near = (tol: number) => distToC(next.fn, next.a, next.b, next.c) <= tol + 1e-9;
  const bMoved = next.b !== prev.b;
  const cMoved = next.c !== prev.c && !bMoved;

  if (bMoved && next.fn === 'log') ctx.pendingB = next.b;

  if (cMoved) {
    if (next.mode === 'rolle' && next.fn === 'cubic' && near(C_TOL) && want('rolle-find')) out.push('rolle-find');
    if (next.mode === 'lagrange' && next.fn === 'cube' && near(C_TOL) && want('mvt-find')) out.push('mvt-find');
    if (next.mode === 'cauchy' && next.fn === 'sqcube' && near(C_TOL) && want('cauchy-find')) out.push('cauchy-find');

    const sweepTask = SWEEP[next.fn];
    if (sweepTask !== undefined) {
      if (ctx.binsFn !== next.fn) {
        ctx.bins = new Set();
        ctx.binsFn = next.fn;
      }
      ctx.bins.add(binOf(next.a, next.b, next.c));
      if (sweepTask && ctx.bins.size === 5 && thmPoints(next.fn, next.a, next.b).length === 0 && want(sweepTask)) out.push(sweepTask);
    }

    if (next.fn === 'log' && ctx.pendingB === next.b && near(LOG_TOL)) {
      ctx.bHits.add(next.b);
      ctx.pendingB = null;
      if (ctx.bHits.size >= 2 && want('mvt-move')) out.push('mvt-move');
    }
  }
  return out;
}
