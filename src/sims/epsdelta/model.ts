/**
 * The state, the text-step handling, the numbers and the task conditions of `EpsDeltaBox` (see the header of
 * ../EpsDeltaBox.tsx for the API). Pure: no DOM, no canvas, so the tick conditions are unit-tested
 * (tests/unit/eps-delta-box.test.ts). Every number comes from src/math/epsdelta.ts.
 */

import {
  ED_MODES,
  PRESETS,
  TRIPLES,
  deltaFails,
  deltaFailsM,
  extremeK,
  extremeKM,
  isPresetId,
  isTripleId,
  kFails,
  kFailsM,
  largestDelta,
  largestDeltaM,
  rayReach,
  type EdMode,
  type Extreme,
  type FnPreset,
  type PresetId,
  type Side,
  type TripleId,
  type TriplePreset,
} from '~/math/epsdelta';
import type { StepState } from '~/ui/steps';

export type BoxMode = EdMode;
export const BOX_MODES = ED_MODES;
export type BoxFn = PresetId | TripleId;

export interface EpsDeltaBoxProps {
  id: string;
  mode?: BoxMode;
  /** the modes offered in a picker (none or one: no picker) */
  modes?: BoxMode[];
  fn?: BoxFn;
  /** the presets offered as chips; only those that fit the current mode are shown (none or one: no chips) */
  fns?: BoxFn[];
  eps?: number;
  delta?: number;
  L?: number;
  M?: number;
  K?: number;
  side?: Side;
  showBest?: boolean;
  zoom?: boolean;
  freeL?: boolean;
  tasks?: string[];
  /** filled by EpsDeltaBox.astro: the KaTeX HTML of each offered preset's formula, by preset id */
  formulas?: Record<string, string>;
}

export interface BoxState {
  mode: BoxMode;
  fn: BoxFn;
  /** index into EPS_LADDER */
  ei: number;
  /** index into the δ ladder (deltaAt) */
  di: number;
  /** the L the band is drawn around: the claimed limit, or a candidate */
  L: number;
  /** mode infinite: the level M ≥ 0 (the figure asks f > M, or f < −M for a limit −∞) */
  M: number;
  /** modes at-infinity, and infinite on a preset at ±∞: the K of "x > K" (or "x < K" at −∞) */
  K: number;
  side: Side;
  showBest: boolean;
  zoom: boolean;
  freeL: boolean;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

// ---------------------------------------------------------------------------------------------------------------
// ladders

/** ε, wide to narrow: the slider's index 0..6 */
export const EPS_LADDER = [0.5, 0.3, 0.2, 0.1, 0.05, 0.02, 0.01];
export const nearestEps = (e: number) =>
  EPS_LADDER.reduce((best, v, i) => (Math.abs(Math.log(v / e)) < Math.abs(Math.log(EPS_LADDER[best] / e)) ? i : best), 0);

/**
 * δ on a log ladder of three significant digits from 0.0001: index k = 900·d + 100·(m − 1) for δ = m·10^(d−4),
 * 1 ≤ m < 10 (so 0.0001 → 0, 0.001 → 900, 0.01 → 1800, 0.1 → 2700, 1 → 3600; 0.0166 → 1866). Neighbouring
 * values differ by at most 1%.
 */
export const DELTA_MIN = 1e-4;
export function deltaAt(k: number): number {
  const d = Math.floor(k / 900);
  const m = 1 + (k - 900 * d) / 100;
  return Number((m * 10 ** (d - 4)).toPrecision(3));
}
export function deltaIndex(delta: number): number {
  if (!(delta > DELTA_MIN)) return 0;
  const d = Math.floor(Math.log10(delta / DELTA_MIN) + 1e-12);
  const m = delta / 10 ** (d - 4);
  return 900 * d + Math.round((m - 1) * 100);
}
/** the largest ladder index whose δ is ≤ max */
export function deltaMaxIndex(max: number): number {
  let k = deltaIndex(max);
  while (k > 0 && deltaAt(k) > max * (1 + 1e-12)) k--;
  return k;
}

export const snapTo = (v: number, [lo, hi, step]: [number, number, number]) =>
  clamp(Number((lo + Math.round((v - lo) / step) * step).toFixed(6)), lo, hi);

// ---------------------------------------------------------------------------------------------------------------
// presets by mode

export const fitsMode = (id: unknown, mode: BoxMode): id is BoxFn =>
  mode === 'squeeze' ? isTripleId(id) : isPresetId(id) && PRESETS[id].modes.includes(mode);

const DEFAULT_FN: Record<BoxMode, BoxFn> = {
  limit: 'sq3',
  squeeze: 'sinc-squeeze',
  'one-sided': 'floor2',
  'at-infinity': 'ratinf',
  infinite: 'invsq',
};

/** the first offered preset that fits the mode, else the mode's default */
export const defaultFn = (mode: BoxMode, offered?: BoxFn[]): BoxFn => offered?.find((id) => fitsMode(id, mode)) ?? DEFAULT_FN[mode];

export const preset = (id: BoxFn): FnPreset => PRESETS[isPresetId(id) ? id : 'sq3'];
export const triple = (id: BoxFn): TriplePreset => TRIPLES[isTripleId(id) ? id : 'sinc-squeeze'];

/** the drawn graph's name, formula text and TeX */
export const describeFn = (mode: BoxMode, id: BoxFn) => (mode === 'squeeze' ? triple(id) : preset(id));

/** the sides offered as chips (one: no chips) */
export function sidesOf(mode: BoxMode, id: BoxFn): Side[] {
  if (mode === 'one-sided') return preset(id).sides ?? ['left', 'right'];
  if (mode === 'infinite') {
    const p = preset(id);
    if (Number.isFinite(p.a) && p.left !== undefined && p.right !== undefined && p.left !== p.right) return ['both', 'right', 'left'];
  }
  return ['both'];
}

/** the limit the lesson claims for what the figure checks (a number, ±Infinity, or null) */
export function claimedLimit(mode: BoxMode, id: BoxFn, side: Side): number | null {
  if (mode === 'squeeze') return triple(id).limit;
  const p = preset(id);
  if (mode === 'one-sided' || (mode === 'infinite' && side !== 'both')) return (side === 'left' ? p.left : p.right) ?? null;
  return p.limit;
}

/** the L slider is shown: a mode with a band, and no claimed limit, or mono-jump one-sided, or freeL */
export function showsL(s: Pick<BoxState, 'mode' | 'fn' | 'side' | 'freeL'>): boolean {
  if (s.mode !== 'limit' && s.mode !== 'one-sided' && s.mode !== 'at-infinity') return false;
  return s.freeL || claimedLimit(s.mode, s.fn, s.side) === null || (s.mode === 'one-sided' && s.fn === 'mono-jump');
}

/** the L the figure starts from: the candidate where the student moves L, else the claimed limit */
export function startL(s: Pick<BoxState, 'mode' | 'fn' | 'side' | 'freeL'>): number {
  if (s.mode === 'squeeze') return triple(s.fn).limit;
  const c = claimedLimit(s.mode, s.fn, s.side);
  const finite = c !== null && Number.isFinite(c) ? c : null;
  const cand = preset(s.fn).candidate;
  if (showsL(s) && cand !== undefined && !(s.freeL && finite !== null)) return cand;
  return finite ?? cand ?? 0;
}

/** the candidate-L slider [min, max, step] */
export function lRangeOf(id: BoxFn, L: number): [number, number, number] {
  const r = preset(id).lRange;
  if (r) return r;
  const c = Math.round(L);
  return [c - 1, c + 1, 0.01];
}

export const kRangeOf = (id: BoxFn): [number, number, number] => preset(id).kRange ?? [0, 100, 0.5];
export const mRangeOf = (id: BoxFn): [number, number, number] => preset(id).mRange ?? [0, 100, 1];

/** the point a of the current graph (±Infinity at ±∞) */
export const pointOf = (s: Pick<BoxState, 'mode' | 'fn'>) => (s.mode === 'squeeze' ? triple(s.fn).a : preset(s.fn).a);

/** the mode checks a ray x > K / x < K rather than a strip around a */
export const usesK = (s: Pick<BoxState, 'mode' | 'fn'>) => (s.mode === 'at-infinity' || s.mode === 'infinite') && !Number.isFinite(pointOf(s));

/** the largest δ the window allows on the checked side(s) */
export function deltaMax(s: Pick<BoxState, 'mode' | 'fn' | 'side'>): number {
  const { x } = s.mode === 'squeeze' ? triple(s.fn) : preset(s.fn);
  const a = pointOf(s);
  if (s.side === 'left') return a - x[0];
  if (s.side === 'right') return x[1] - a;
  return Math.min(a - x[0], x[1] - a);
}
export const deltaMaxIdx = (s: Pick<BoxState, 'mode' | 'fn' | 'side'>) => deltaMaxIndex(deltaMax(s));

// ---------------------------------------------------------------------------------------------------------------
// state

/** what a new preset, mode or side resets: L, M, K and δ (to half the window) */
function resetFor(s: Pick<BoxState, 'mode' | 'fn' | 'side' | 'freeL'>): Pick<BoxState, 'L' | 'M' | 'K' | 'di'> {
  const p = preset(s.fn);
  const mR = mRangeOf(s.fn);
  const kR = kRangeOf(s.fn);
  return {
    L: startL(s),
    M: p.m0 ?? mR[0],
    K: p.k0 ?? kR[0],
    di: deltaIndex(deltaMax(s) / 2),
  };
}

const validSide = (v: unknown, mode: BoxMode, fn: BoxFn): v is Side => typeof v === 'string' && (sidesOf(mode, fn) as string[]).includes(v);

export function fresh(p: EpsDeltaBoxProps): BoxState {
  const mode: BoxMode = p.mode && BOX_MODES.includes(p.mode) ? p.mode : 'limit';
  const fn = fitsMode(p.fn, mode) ? p.fn : defaultFn(mode, p.fns);
  const side = validSide(p.side, mode, fn) ? p.side : sidesOf(mode, fn)[0];
  const freeL = p.freeL ?? false;
  const s: BoxState = { mode, fn, side, freeL, ei: nearestEps(p.eps ?? 0.1), showBest: p.showBest ?? false, zoom: p.zoom ?? false, ...resetFor({ mode, fn, side, freeL }) };
  return applyValues(s, p);
}

/** eps, delta, L, M, K given by props or a step, each snapped to its slider */
function applyValues(s: BoxState, v: { eps?: unknown; delta?: unknown; L?: unknown; M?: unknown; K?: unknown }): BoxState {
  const next = { ...s };
  if (typeof v.eps === 'number' && v.eps > 0) next.ei = nearestEps(v.eps);
  if (typeof v.delta === 'number' && v.delta > 0) next.di = Math.min(deltaIndex(v.delta), deltaMaxIdx(next));
  if (typeof v.L === 'number' && Number.isFinite(v.L)) next.L = v.L;
  if (typeof v.M === 'number' && Number.isFinite(v.M)) next.M = snapTo(v.M, mRangeOf(next.fn));
  if (typeof v.K === 'number' && Number.isFinite(v.K)) next.K = snapTo(v.K, kRangeOf(next.fn));
  return next;
}

/** a new side: δ stays inside the window; L follows the side's limit unless the student moves L */
export function withSide(s: BoxState, side: Side): BoxState {
  if (side === s.side) return s;
  const next = { ...s, side };
  next.di = Math.min(next.di, deltaMaxIdx(next));
  if (!showsL(next)) next.L = startL(next);
  return next;
}

/** a new preset or mode, as a chip does it: everything but ε, the helper toggles and freeL starts over */
export function withFn(s: BoxState, mode: BoxMode, fn: BoxFn): BoxState {
  const side = sidesOf(mode, fn)[0];
  return { ...s, mode, fn, side, ...resetFor({ mode, fn, side, freeL: s.freeL }) };
}

/**
 * A text step's state applied to the figure. Keys: mode, fn, eps, delta, L, M, K, side, showBest, zoom, freeL;
 * unknown keys and values that do not fit are ignored. A new mode keeps the preset if it fits, else takes the first
 * offered one that does; naming a preset or mode resets L, M, K, δ and the side, unless the same step gives them.
 */
export function applyStep(prev: BoxState, st: StepState, props: EpsDeltaBoxProps): BoxState {
  let next = { ...prev };
  if (typeof st.freeL === 'boolean') next.freeL = st.freeL;
  let mode = next.mode;
  let fn = next.fn;
  let reset = false;
  if (typeof st.mode === 'string' && (BOX_MODES as string[]).includes(st.mode) && st.mode !== prev.mode) {
    mode = st.mode as BoxMode;
    if (!fitsMode(fn, mode)) fn = defaultFn(mode, props.fns);
    reset = true;
  }
  if (fitsMode(st.fn, mode)) {
    fn = st.fn;
    reset = true;
  }
  if (reset) next = withFn(next, mode, fn);
  if (validSide(st.side, next.mode, next.fn)) next = withSide(next, st.side);
  next = applyValues(next, st);
  if (typeof st.showBest === 'boolean') next.showBest = st.showBest;
  if (typeof st.zoom === 'boolean') next.zoom = st.zoom;
  return next;
}

/** what a task looks at: a text step's state, remembered, is skipped exactly (never a boolean "from step" flag) */
export const taskKey = (s: BoxState) => JSON.stringify([s.mode, s.fn, s.ei, s.di, Number(s.L.toFixed(6)), s.M, s.K, s.side]);

// ---------------------------------------------------------------------------------------------------------------
// the numbers of one state

export interface SqueezeInfo {
  lowerFail: number | null;
  upperFail: number | null;
  /** closed-form largest δ of the outer functions (Infinity: every δ in the window) */
  lowerStar: number;
  upperStar: number;
  /** the sampled largest δ of each function, when the helper is on */
  lowerBest: Extreme | null;
  upperBest: Extreme | null;
}

export interface BoxAnalysis {
  eps: number;
  delta: number;
  L: number;
  /** the point (±Infinity at ±∞) and the side(s) of it the strip covers */
  a: number;
  side: Side;
  /** the claimed limit of what the verdict is about, or null; `claimed` says whether L is it */
  limit: number | null;
  claimed: boolean;
  /** the figure checks a ray (x > K, toward = 1; x < K, toward = −1) rather than a strip */
  ray: boolean;
  toward: 1 | -1;
  /** the ray is checked from K out to here */
  reach: number;
  /** mode infinite: f(x) > level (dir 1) or f(x) < level (dir −1), level = ±M */
  infinite: boolean;
  dir: 1 | -1;
  level: number;
  /** the verdict: δ (or K) fits on the sample, and a failing sampled x (nearest to a or K, see failureOf in epsdelta.ts) */
  fits: boolean;
  fail: number | null;
  /** the helper: the sampled largest δ (or extreme K), when showBest */
  best: Extreme | null;
  /** the closed-form largest δ (or extreme K) of this state, where the preset has one and L is the claimed limit */
  star: number | null;
  /** f(a), when a is finite and f is defined there */
  fa: number | null;
  /** f(a) is defined and ≠ L: drawn as a separate dot, with the note that the definition ignores it */
  faIgnored: boolean;
  /** the drawn window */
  xw: [number, number];
  yw: [number, number];
  squeeze?: SqueezeInfo;
}

type Cache = Map<string, Extreme>;

function memo(cache: Cache | undefined, key: string, f: () => Extreme): Extreme {
  if (!cache) return f();
  if (!cache.has(key)) cache.set(key, f());
  return cache.get(key)!;
}

/** the y-window of mode infinite at a finite point: scaled to M so the level is always in view */
function infiniteY(p: FnPreset, M: number): [number, number] {
  const Y = Math.max(M, 4);
  const below = p.left === -Infinity || p.right === -Infinity;
  return below ? [-1.3 * Y, 1.3 * Y] : [-0.08 * Y, 1.3 * Y];
}

export function analyse(s: BoxState, cache?: Cache): BoxAnalysis {
  const eps = EPS_LADDER[s.ei];
  const delta = deltaAt(s.di);
  const key = (...parts: unknown[]) => JSON.stringify([s.mode, s.fn, s.side, ...parts]);
  const same = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));

  if (s.mode === 'squeeze') {
    const t = triple(s.fn);
    const L = t.limit;
    const half = deltaMax(s);
    const fail = deltaFails(t.middle, t.a, L, eps, delta, 'both', t.critical);
    const lowerFail = deltaFails(t.lower, t.a, L, eps, delta);
    const upperFail = deltaFails(t.upper, t.a, L, eps, delta);
    const best = s.showBest ? memo(cache, key('m', eps), () => largestDelta(t.middle, t.a, L, eps, half, 'both', t.critical)) : null;
    const lowerBest = s.showBest ? memo(cache, key('l', eps), () => largestDelta(t.lower, t.a, L, eps, half)) : null;
    const upperBest = s.showBest ? memo(cache, key('u', eps), () => largestDelta(t.upper, t.a, L, eps, half)) : null;
    const xw = zoomX(s, t.x, t.a, delta);
    const yw = zoomY(s, t.y, L, eps);
    return {
      eps, delta, L, a: t.a, side: 'both', limit: L, claimed: true, ray: false, toward: 1, reach: 0, infinite: false, dir: 1, level: 0,
      fits: fail === null, fail, best, star: null, fa: null, faIgnored: false, xw, yw,
      squeeze: { lowerFail, upperFail, lowerStar: t.lowerStar(eps), upperStar: t.upperStar(eps), lowerBest, upperBest },
    };
  }

  const p = preset(s.fn);
  const limit = claimedLimit(s.mode, s.fn, s.side);

  if (s.mode === 'infinite') {
    const dir: 1 | -1 = limit === -Infinity ? -1 : 1;
    const level = dir * s.M;
    if (!Number.isFinite(p.a)) {
      const toward: 1 | -1 = p.a > 0 ? 1 : -1;
      const fail = kFailsM(p.f, level, dir, s.K, toward, p.critical);
      const kR = kRangeOf(s.fn);
      const best = s.showBest ? memo(cache, key('KM', s.M), () => extremeKM(p.f, level, dir, toward, [kR[0], kR[1]], p.critical)) : null;
      return {
        eps, delta, L: s.L, a: p.a, side: 'both', limit, claimed: limit !== null, ray: true, toward, reach: rayReach(s.K), infinite: true, dir, level,
        fits: fail === null, fail, best, star: null, fa: null, faIgnored: false, xw: p.x, yw: p.y,
      };
    }
    const fail = deltaFailsM(p.f, p.a, level, dir, delta, s.side, p.critical);
    const best = s.showBest ? memo(cache, key('dM', s.M), () => largestDeltaM(p.f, p.a, level, dir, deltaMax(s), s.side, p.critical)) : null;
    const starF = p.deltaStarM?.[s.side];
    const star = starF && limit !== null ? starF(s.M) : null;
    return {
      eps, delta, L: s.L, a: p.a, side: s.side, limit, claimed: limit !== null, ray: false, toward: 1, reach: 0, infinite: true, dir, level,
      fits: fail === null, fail, best, star, fa: null, faIgnored: false, xw: p.x, yw: infiniteY(p, s.M),
    };
  }

  const L = s.L;
  const claimed = limit !== null && Number.isFinite(limit) && same(L, limit);

  if (s.mode === 'at-infinity') {
    const toward: 1 | -1 = p.a > 0 ? 1 : -1;
    const fail = kFails(p.f, L, eps, s.K, toward, p.critical);
    const kR = kRangeOf(s.fn);
    const best = s.showBest ? memo(cache, key('K', eps, L), () => extremeK(p.f, L, eps, toward, [kR[0], kR[1]], p.critical)) : null;
    const star = claimed && p.kStar ? p.kStar(eps) : null;
    return {
      eps, delta, L, a: p.a, side: 'both', limit, claimed, ray: true, toward, reach: rayReach(s.K), infinite: false, dir: 1, level: 0,
      fits: fail === null, fail, best, star, fa: null, faIgnored: false, xw: p.x, yw: p.y,
    };
  }

  // limit, one-sided
  const side: Side = s.mode === 'one-sided' ? s.side : 'both';
  const fail = deltaFails(p.f, p.a, L, eps, delta, side, p.critical);
  const best = s.showBest ? memo(cache, key('d', eps, L), () => largestDelta(p.f, p.a, L, eps, deltaMax(s), side, p.critical)) : null;
  const starF = side === 'both' ? p.deltaStar : p.deltaStarSide?.[side];
  const star = claimed && starF ? starF(eps) : null;
  const fa0 = p.f(p.a);
  const fa = Number.isFinite(fa0) ? fa0 : null;
  return {
    eps, delta, L, a: p.a, side, limit, claimed, ray: false, toward: 1, reach: 0, infinite: false, dir: 1, level: 0,
    fits: fail === null, fail, best, star, fa, faIgnored: fa !== null && !same(fa, L), xw: zoomX(s, p.x, p.a, delta), yw: zoomY(s, p.y, L, eps),
  };
}

/** zoom: the window shrinks to 2.5δ around a and 3ε around L (never beyond the preset's window) */
function zoomX(s: BoxState, x: [number, number], a: number, delta: number): [number, number] {
  if (!s.zoom) return x;
  const h = Math.min(2.5 * delta, Math.max(a - x[0], x[1] - a));
  return [a - h, a + h];
}
function zoomY(s: BoxState, y: [number, number], L: number, eps: number): [number, number] {
  if (!s.zoom) return y;
  const h = Math.min(3 * eps, (y[1] - y[0]) / 2);
  return [L - h, L + h];
}

// ---------------------------------------------------------------------------------------------------------------
// tasks

export const TASK_LABEL: Record<string, string> = {
  // lesson 3.3
  'fit-delta': 'בפונקציה ⁦x²⁩ ליד 3, עם ⁦ε = 0.1⁩ או קטן יותר, הזיזו את δ עד שהוא מתאים: כל הגרף מעל הרצועה המנוקבת נמצא בתוך רצועת ה-ε.',
  'largest-delta': 'בפונקציה ⁦x²⁩ או ⁦1/x⁩, הזיזו את δ אל ה-δ הגדול ביותר שמתאים (עד כדי 2%).',
  'no-delta': 'בפונקציית הביסייד, נסו לפחות שלושה ערכים שונים של L, ולכל אחד הקטינו את δ עד ⁦0.01⁩ או פחות: אף δ אינו מתאים.',
  hole: 'בפונקציה שבה ⁦f(3) = 100⁩, מצאו δ שמתאים, וראו שהנקודה ⁦(3, 100)⁩ אינה מפריעה.',
  // lesson 3.5
  'squeeze-delta': 'עם ⁦ε = 0.05⁩ או קטן יותר, מצאו δ שמתאים לשתי הפונקציות החיצוניות, וראו שהוא מתאים גם לאמצעית.',
  'sinc-delta': 'בפונקציה ⁦sin x / x⁩ או ⁦sin 3x / x⁩, עם ⁦ε = 0.05⁩ או קטן יותר, מצאו δ שמתאים.',
  // lesson 3.6
  'one-side': 'בפונקציה ⁦⌊x⌋⁩, משמאל ל-2, עם ⁦L = 1⁩ ו-⁦ε = 0.1⁩ או קטן יותר, מצאו δ שמתאים.',
  'sides-differ': 'עם ⁦ε = 0.1⁩ או קטן יותר, מצאו δ שמתאים משמאל ו-δ שמתאים מימין, וגלו שבכל צד מתאים L אחר.',
  'find-K': 'בפונקציה ⁦(3x² + 1)/(2x² − x)⁩, עם ⁦ε = 0.05⁩ או קטן יותר, הזיזו את K עד שהוא מתאים.',
  'find-delta-M': 'בפונקציה ⁦1/x²⁩, עם ⁦M = 100⁩ או יותר, מצאו δ שמתאים: ⁦f(x) > M⁩ בכל הרצועה המנוקבת.',
  'no-K-M': 'בפונקציה ⁦x sin x⁩, עם ⁦M = 10⁩ או יותר, הזיזו את K עד 30 או יותר: אף K אינו מתאים.',
};

export const MODE_NAME: Record<BoxMode, string> = {
  limit: 'גבול',
  squeeze: 'סנדוויץ׳',
  'one-sided': 'גבול חד-צדדי',
  'at-infinity': 'גבול באינסוף',
  infinite: 'גבול אינסופי',
};

export const SIDE_NAME: Record<Side, string> = { left: 'משמאל', right: 'מימין', both: 'משני הצדדים' };

export interface TaskContext {
  tasks: string[];
  /** the taskKey of the last text step's state, or null */
  stepKey: string | null;
  /** task no-delta: the candidate L values tried per preset */
  triedL: Map<string, Set<string>>;
  /** task sides-differ: per preset, the L of a fitting state reached on each side */
  sideL: Map<string, { left?: number; right?: number }>;
}

export const newTaskContext = (tasks: string[] = [], stepKey: string | null = null): TaskContext => ({ tasks, stepKey, triedL: new Map(), sideL: new Map() });

/**
 * The tasks a student's own change ticks: `prev` the state before, `patch` the change, `next` the state after and
 * `an` its numbers. Never in the exact state the last text step produced, never on a change of preset or mode.
 */
export function tasksFor(prev: BoxState, patch: Partial<BoxState>, next: BoxState, an: BoxAnalysis, ctx: TaskContext): string[] {
  const out: string[] = [];
  if (ctx.stepKey === taskKey(next)) return out;
  if (patch.fn !== undefined || patch.mode !== undefined) return out;
  const has = (t: string) => ctx.tasks.includes(t);
  const moved = (...ks: (keyof BoxState)[]) => ks.some((k) => patch[k] !== undefined && patch[k] !== prev[k]);
  const tiny = 1e-9;
  const e = an.eps;

  if (next.mode === 'limit') {
    const d = moved('di', 'ei');
    if (has('fit-delta') && d && next.fn === 'sq3' && e <= 0.1 + tiny && an.claimed && an.fits) out.push('fit-delta');
    if (has('largest-delta') && d && (next.fn === 'sq3' || next.fn === 'recip2') && an.claimed && an.fits && an.star !== null && an.delta >= 0.98 * an.star) out.push('largest-delta');
    if (has('hole') && d && next.fn === 'hole' && an.claimed && an.fits) out.push('hole');
    if (has('sinc-delta') && d && (next.fn === 'sinc' || next.fn === 'sin3x') && e <= 0.05 + tiny && an.claimed && an.fits) out.push('sinc-delta');
    if (has('no-delta') && moved('di', 'ei', 'L') && next.fn === 'step' && e <= 0.5 + tiny && an.delta <= 0.01 + tiny && !an.fits) {
      const tried = ctx.triedL.get(next.fn) ?? new Set<string>();
      tried.add(next.L.toFixed(6));
      ctx.triedL.set(next.fn, tried);
      if (tried.size >= 3) out.push('no-delta');
    }
  }
  if (next.mode === 'squeeze' && an.squeeze) {
    if (has('squeeze-delta') && moved('di', 'ei') && e <= 0.05 + tiny && an.squeeze.lowerFail === null && an.squeeze.upperFail === null) out.push('squeeze-delta');
  }
  if (next.mode === 'one-sided') {
    const d = moved('di', 'ei', 'L', 'side');
    if (has('one-side') && d && next.fn === 'floor2' && next.side === 'left' && Math.abs(next.L - 1) < tiny && e <= 0.1 + tiny && an.fits) out.push('one-side');
    if (has('sides-differ') && d && (next.fn === 'floor2' || next.fn === 'mono-jump') && e <= 0.1 + tiny && an.fits && next.side !== 'both') {
      const rec = ctx.sideL.get(next.fn) ?? {};
      rec[next.side] = next.L;
      ctx.sideL.set(next.fn, rec);
      if (rec.left !== undefined && rec.right !== undefined && Math.abs(rec.left - rec.right) > tiny) out.push('sides-differ');
    }
  }
  if (next.mode === 'at-infinity') {
    if (has('find-K') && moved('K', 'ei') && next.fn === 'ratinf' && e <= 0.05 + tiny && an.claimed && an.fits) out.push('find-K');
  }
  if (next.mode === 'infinite') {
    if (has('find-delta-M') && moved('di', 'M') && next.fn === 'invsq' && next.M >= 100 - tiny && an.fits) out.push('find-delta-M');
    if (has('no-K-M') && moved('K', 'M') && next.fn === 'xsinx' && next.M >= 10 - tiny && next.K >= 30 - tiny && !an.fits) out.push('no-K-M');
  }
  return out;
}
