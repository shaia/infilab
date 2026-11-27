/**
 * MODEL SPECIFICATION
 *
 * System:        the shared figure of lessons 5.5 and 5.6 (MeanValue): a function f on a closed interval [a, b]
 *                (modes `rolle`, `lagrange`) or a pair f, g on [a, b] read as the parametric curve t ↦ (g(t), f(t))
 *                (mode `cauchy`), a probe point c in (a, b) with the tangent there, and the points c that the theorem
 *                promises: f′(c) = 0 (רול, משפט 5.5.3), f′(c) = (f(b) − f(a))/(b − a) (לגרנז', משפט 5.6.1),
 *                (f(b) − f(a))g′(c) = (g(b) − g(a))f′(c) (קושי, משפט 5.6.2).
 * Dynamics:      none.
 * Boundary:      every preset carries f and its derivative f′ as exact formulas (null where f is not differentiable)
 *                and the theorem's points c in closed form (`cs`), solved by hand:
 *                  cubic  x³ − 3x on [−√3, √3]: 3c² − 3 = 0, c = ±1;   sin on [0, π]: cos c = 0, c = π/2;
 *                  cube   x³ on [0, 2]: 3c² = 4, c = 2/√3;            sqrt √x on [1, 4]: 1/(2√c) = 1/3, c = 9/4;
 *                  exp    eˣ on [0, 1]: eᶜ = e − 1, c = ln(e − 1);
 *                  log    ln(1 + x) on [0, b]: 1/(1 + c) = ln(1 + b)/b, c = b/ln(1 + b) − 1;
 *                  sqcube f = t², g = t³ on [1, 2]: 3·3c² = 7·2c, c = 14/9;
 *                  circle f = sin, g = cos on [0, π/2]: −sin c = −cos c, c = π/4;
 *                  abs, jump, tilt (rolle) and abs2 (lagrange): no c (f′ = ±1 or f′ = 1 never meets the target).
 *                The tests recompute every c with an independent root finder (`findCs`): bisection on sign changes
 *                of h = f′ − target on a grid of each piece of (a, b) between the points where f is not
 *                differentiable, with f′ replaced by a central difference of f, so neither the derivative formula
 *                nor the closed form is checked against itself.
 * Ignored:       exact arithmetic (doubles); the drawn graph is sampled. f(a) = f(b) is decided by |f(a) − f(b)|
 *                < 1e-9 (cubic: f(±√3) = 0 exactly, ~1e-15 in doubles; sin π ≈ 1.2e-16).
 * Valid when:    the probe c lies strictly inside (a, b); for `log`, b ∈ [0.5, 5].
 * Failure modes: "the tangent is parallel" is decided with a tolerance: |f′(c) − slope| < 0.005 (in `cauchy`: the two
 *                sides agree to a relative 0.005), and, so that the check mark never shows where the tasks would
 *                refuse, the probe must also be within 0.01 of one of the theorem's c's. Where f′ is flat (√x near
 *                9/4: f″ ≈ −0.074) the slope test alone would accept c up to 0.07 away. The figure is evidence, the
 *                proof is the theorem. The root finder misses a
 *                double root (a tangency of h with 0) and two roots closer than its grid step; no preset has either.
 */

import { bisect, centralDiff, relativeError, type Fn } from './analysis';

export type MvMode = 'rolle' | 'lagrange' | 'cauchy';
export const MV_MODES: MvMode[] = ['rolle', 'lagrange', 'cauchy'];

export type GraphId = 'cubic' | 'sin' | 'abs' | 'jump' | 'tilt' | 'cube' | 'sqrt' | 'exp' | 'abs2' | 'log';
export type CurveId = 'sqcube' | 'circle';
export type MvId = GraphId | CurveId;

/** "the tangent is parallel": |f′(c) − slope| below this (cauchy: the relative difference of the two sides) */
export const PAR_TOL = 0.005;
/** … and the probe within this distance of one of the theorem's c's */
export const C_NEAR = 0.01;
/** the probe moves on the grid c = k/1000 */
export const C_STEP = 0.001;

interface Common {
  /** chip label: math wrapped in LRI … PDI, or a Hebrew word */
  name: string;
  /** the formula and its interval as Hebrew text with the math in LTR isolates (aria labels, fallback readout) */
  formula: string;
  /** TeX of the formula (rendered at build time by MeanValue.astro) */
  tex: string;
  a: number;
  b: number;
  /** the endpoints as text (a value the student reads: '−√3', 'π') */
  aText: string;
  bText: string;
  /** b movable: [min, max, step] */
  bRange?: [number, number, number];
  /** the theorem's points c in (a, b), increasing, in closed form */
  cs: (a: number, b: number) => number[];
  /** the closed form of the c's as plain text ('c = ±1'), or why there is none */
  csText: (a: number, b: number) => string;
}

export interface GraphPreset extends Common {
  kind: 'graph';
  mode: 'rolle' | 'lagrange';
  /** f on [a, b], with its own value at a point of discontinuity (jump: f(1) = 0) */
  f: Fn;
  /** f′ at an interior point; null where f is not differentiable */
  df: (x: number) => number | null;
  /** interior points where f is not differentiable */
  kinks: number[];
  /** points of [a, b] where f is not continuous, with the one-sided limit there (drawn as a hollow dot) */
  breaks: { x: number; limit: number }[];
  /** the hypotheses of the theorem on [a, b] (f(a) = f(b) is computed, `endsEqual`) */
  continuous: boolean;
  differentiable: boolean;
  /** the failing hypothesis in words, where one fails */
  why?: string;
}

export interface CurvePreset extends Common {
  kind: 'curve';
  mode: 'cauchy';
  f: Fn;
  g: Fn;
  df: Fn;
  dg: Fn;
  /** Lagrange's c for f alone and for g alone on [a, b] (closed form), and as text */
  lagF: number;
  lagG: number;
  lagText: string;
}

export type MvPreset = GraphPreset | CurvePreset;

const SQ3 = Math.sqrt(3);
const logC = (b: number) => b / Math.log1p(b) - 1;

const graph = (p: Omit<GraphPreset, 'kind' | 'kinks' | 'breaks' | 'continuous' | 'differentiable'> & Partial<GraphPreset>): GraphPreset => ({
  kind: 'graph',
  kinks: [],
  breaks: [],
  continuous: true,
  differentiable: true,
  ...p,
});

export const PRESETS: Record<MvId, MvPreset> = {
  cubic: graph({
    mode: 'rolle',
    name: '⁦x³ − 3x⁩',
    formula: '⁦f(x) = x³ − 3x⁩ על ⁦[−√3, √3]⁩',
    tex: 'f(x)=x^3-3x,\\quad x\\in[-\\sqrt{3},\\sqrt{3}]',
    f: (x) => x ** 3 - 3 * x,
    df: (x) => 3 * x * x - 3,
    a: -SQ3,
    b: SQ3,
    aText: '−√3',
    bText: '√3',
    cs: () => [-1, 1],
    csText: () => 'c = ±1',
  }),
  sin: graph({
    mode: 'rolle',
    name: '⁦sin x⁩',
    formula: '⁦f(x) = sin x⁩ על ⁦[0, π]⁩',
    tex: 'f(x)=\\sin x,\\quad x\\in[0,\\pi]',
    f: Math.sin,
    df: Math.cos,
    a: 0,
    b: Math.PI,
    aText: '0',
    bText: 'π',
    cs: () => [Math.PI / 2],
    csText: () => 'c = π/2 ≈ 1.5708',
  }),
  abs: graph({
    mode: 'rolle',
    name: '⁦|x|⁩',
    formula: '⁦f(x) = |x|⁩ על ⁦[−1, 1]⁩',
    tex: 'f(x)=|x|,\\quad x\\in[-1,1]',
    f: Math.abs,
    df: (x) => (x === 0 ? null : Math.sign(x)),
    a: -1,
    b: 1,
    aText: '−1',
    bText: '1',
    kinks: [0],
    differentiable: false,
    why: 'f אינה גזירה ב-⁦0⁩',
    cs: () => [],
    csText: () => 'אין c: ⁦f′(x) = −1⁩ משמאל ל-⁦0⁩, ⁦f′(x) = 1⁩ מימין, ו-f אינה גזירה ב-⁦0⁩.',
  }),
  jump: graph({
    mode: 'rolle',
    name: 'קפיצה',
    formula: '⁦f(x) = x⁩ על ⁦[0, 1)⁩ ו-⁦f(1) = 0⁩',
    tex: 'f(x)=\\begin{cases} x, & 0\\le x<1\\\\ 0, & x=1\\end{cases}',
    f: (x) => (x >= 1 ? 0 : x),
    df: () => 1,
    a: 0,
    b: 1,
    aText: '0',
    bText: '1',
    breaks: [{ x: 1, limit: 1 }],
    continuous: false,
    why: 'f אינה רציפה ב-⁦1⁩',
    cs: () => [],
    csText: () => 'אין c: ⁦f′(x) = 1⁩ בכל ⁦(0, 1)⁩, ו-f אינה רציפה ב-⁦1⁩.',
  }),
  tilt: graph({
    mode: 'rolle',
    name: 'ישר עולה',
    formula: '⁦f(x) = x⁩ על ⁦[0, 1]⁩',
    tex: 'f(x)=x,\\quad x\\in[0,1]',
    f: (x) => x,
    df: () => 1,
    a: 0,
    b: 1,
    aText: '0',
    bText: '1',
    why: '⁦f(0) ≠ f(1)⁩',
    cs: () => [],
    csText: () => 'אין c: ⁦f′(x) = 1⁩ בכל ⁦(0, 1)⁩, ו-⁦f(0) = 0 ≠ 1 = f(1)⁩.',
  }),
  cube: graph({
    mode: 'lagrange',
    name: '⁦x³⁩',
    formula: '⁦f(x) = x³⁩ על ⁦[0, 2]⁩',
    tex: 'f(x)=x^3,\\quad x\\in[0,2]',
    f: (x) => x ** 3,
    df: (x) => 3 * x * x,
    a: 0,
    b: 2,
    aText: '0',
    bText: '2',
    cs: () => [2 / SQ3],
    csText: () => 'c = 2/√3 ≈ 1.1547',
  }),
  sqrt: graph({
    mode: 'lagrange',
    name: '⁦√x⁩',
    formula: '⁦f(x) = √x⁩ על ⁦[1, 4]⁩',
    tex: 'f(x)=\\sqrt{x},\\quad x\\in[1,4]',
    f: Math.sqrt,
    df: (x) => 1 / (2 * Math.sqrt(x)),
    a: 1,
    b: 4,
    aText: '1',
    bText: '4',
    cs: () => [9 / 4],
    csText: () => 'c = 9/4 = 2.25',
  }),
  exp: graph({
    mode: 'lagrange',
    name: '⁦eˣ⁩',
    formula: '⁦f(x) = eˣ⁩ על ⁦[0, 1]⁩',
    tex: 'f(x)=e^x,\\quad x\\in[0,1]',
    f: Math.exp,
    df: Math.exp,
    a: 0,
    b: 1,
    aText: '0',
    bText: '1',
    cs: () => [Math.log(Math.E - 1)],
    csText: () => 'c = ln(e − 1) ≈ 0.5413',
  }),
  abs2: graph({
    mode: 'lagrange',
    name: '⁦|x|⁩',
    formula: '⁦f(x) = |x|⁩ על ⁦[−1, 2]⁩',
    tex: 'f(x)=|x|,\\quad x\\in[-1,2]',
    f: Math.abs,
    df: (x) => (x === 0 ? null : Math.sign(x)),
    a: -1,
    b: 2,
    aText: '−1',
    bText: '2',
    kinks: [0],
    differentiable: false,
    why: 'f אינה גזירה ב-⁦0⁩',
    cs: () => [],
    csText: () => 'אין c: שיפוע המיתר ⁦1/3⁩, אבל ⁦f′(x) = −1⁩ משמאל ל-⁦0⁩, ⁦f′(x) = 1⁩ מימין, ו-f אינה גזירה ב-⁦0⁩.',
  }),
  log: graph({
    mode: 'lagrange',
    name: '⁦ln(1 + x)⁩',
    formula: '⁦f(x) = ln(1 + x)⁩ על ⁦[0, b]⁩',
    tex: 'f(x)=\\ln(1+x),\\quad x\\in[0,b]',
    f: Math.log1p,
    df: (x) => 1 / (1 + x),
    a: 0,
    b: 2,
    aText: '0',
    bText: 'b',
    bRange: [0.5, 5, 0.01],
    cs: (_a, b) => [logC(b)],
    csText: (_a, b) => `c = b/ln(1 + b) − 1 ≈ ${fix4(logC(b))}`,
  }),
  sqcube: {
    kind: 'curve',
    mode: 'cauchy',
    name: '⁦f = t², g = t³⁩',
    formula: '⁦f(t) = t², g(t) = t³⁩ על ⁦[1, 2]⁩',
    tex: 'f(t)=t^2,\\ \\ g(t)=t^3,\\quad t\\in[1,2]',
    f: (t) => t * t,
    g: (t) => t ** 3,
    df: (t) => 2 * t,
    dg: (t) => 3 * t * t,
    a: 1,
    b: 2,
    aText: '1',
    bText: '2',
    cs: () => [14 / 9],
    csText: () => 'c = 14/9 ≈ 1.5556',
    lagF: 3 / 2,
    lagG: Math.sqrt(7 / 3),
    lagText: 'ל-f לבד ⁦c = 3/2⁩, ל-g לבד ⁦c = √(7/3) ≈ 1.5275⁩',
  },
  circle: {
    kind: 'curve',
    mode: 'cauchy',
    name: '⁦f = sin t, g = cos t⁩',
    formula: '⁦f(t) = sin t, g(t) = cos t⁩ על ⁦[0, π/2]⁩',
    tex: 'f(t)=\\sin t,\\ \\ g(t)=\\cos t,\\quad t\\in[0,\\tfrac{\\pi}{2}]',
    f: Math.sin,
    g: Math.cos,
    df: Math.cos,
    dg: (t) => -Math.sin(t),
    a: 0,
    b: Math.PI / 2,
    aText: '0',
    bText: 'π/2',
    cs: () => [Math.PI / 4],
    csText: () => 'c = π/4 ≈ 0.7854',
    lagF: Math.acos(2 / Math.PI),
    lagG: Math.asin(2 / Math.PI),
    lagText: 'ל-f לבד ⁦c = arccos(2/π) ≈ 0.8807⁩, ל-g לבד ⁦c = arcsin(2/π) ≈ 0.6901⁩',
  },
};

export const IDS = Object.keys(PRESETS) as MvId[];
export const isMvId = (v: unknown): v is MvId => typeof v === 'string' && v in PRESETS;
export const isMode = (v: unknown): v is MvMode => typeof v === 'string' && (MV_MODES as string[]).includes(v);
export const fitsMode = (id: MvId, mode: MvMode) => PRESETS[id].mode === mode;
export const DEFAULT_FN: Record<MvMode, MvId> = { rolle: 'cubic', lagrange: 'cube', cauchy: 'sqcube' };

function fix4(v: number): string {
  return Number(v.toFixed(4)).toString().replace(/^-/, '−');
}

/** f(a) = f(b), up to rounding (Rolle's third hypothesis) */
export function endsEqual(p: GraphPreset, a: number, b: number): boolean {
  return Math.abs(p.f(a) - p.f(b)) < 1e-9;
}

/** the slope the tangent must match: 0 for Rolle, the chord's slope for Lagrange */
export function targetSlope(p: GraphPreset, a: number, b: number): number {
  return p.mode === 'rolle' ? 0 : (p.f(b) - p.f(a)) / (b - a);
}

/** the chord's slope (f(b) − f(a))/(b − a) */
export const chordSlope = (p: GraphPreset, a: number, b: number) => (p.f(b) - p.f(a)) / (b - a);

/** the two sides of Cauchy's equation at c: (f(b) − f(a))g′(c) and (g(b) − g(a))f′(c) */
export function cauchySides(p: CurvePreset, a: number, b: number, c: number): { lhs: number; rhs: number; df: number; dg: number; dF: number; dG: number } {
  const dF = p.f(b) - p.f(a);
  const dG = p.g(b) - p.g(a);
  return { lhs: dF * p.dg(c), rhs: dG * p.df(c), df: p.df(c), dg: p.dg(c), dF, dG };
}

/** sine of the angle between the tangent (g′(c), f′(c)) and the chord (Δg, Δf): 0 when parallel (tests only) */
export function cauchyAngle(p: CurvePreset, a: number, b: number, c: number): number {
  const s = cauchySides(p, a, b, c);
  const t = Math.hypot(s.dg, s.df);
  const ch = Math.hypot(s.dG, s.dF);
  if (t === 0 || ch === 0) return 1;
  return Math.abs(s.lhs - s.rhs) / (t * ch);
}

export interface ProbeInfo {
  /** f′(c) (graph) or null where f is not differentiable at c */
  d: number | null;
  /** the target slope (graph modes) */
  target: number;
  parallel: boolean;
}

/** what the figure shows at the probe c */
export function probe(id: MvId, a: number, b: number, c: number): ProbeInfo {
  const p = PRESETS[id];
  const near = distToC(id, a, b, c) <= C_NEAR + 1e-9;
  if (p.kind === 'curve') {
    const { lhs, rhs } = cauchySides(p, a, b, c);
    return { d: null, target: NaN, parallel: near && relativeError(lhs, rhs) < PAR_TOL };
  }
  const d = p.df(c);
  const target = targetSlope(p, a, b);
  return { d, target, parallel: near && d !== null && Math.abs(d - target) < PAR_TOL };
}

/** the theorem's c's (closed form) */
export const thmPoints = (id: MvId, a: number, b: number) => PRESETS[id].cs(a, b);

/** distance from x to the nearest of the theorem's c's (Infinity when there is none) */
export function distToC(id: MvId, a: number, b: number, x: number): number {
  return thmPoints(id, a, b).reduce((m, c) => Math.min(m, Math.abs(x - c)), Infinity);
}

/**
 * The roots of h on (a, b), found independently of the closed forms: (a, b) is cut at the `kinks` into open pieces,
 * each piece sampled at n midpoints, and every sign change of h between neighbours is bisected. Misses double roots.
 */
export function rootsOf(h: Fn, a: number, b: number, kinks: number[] = [], n = 2000): number[] {
  const cuts = [a, ...kinks.filter((k) => k > a && k < b).sort((x, y) => x - y), b];
  const out: number[] = [];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const p = cuts[i];
    const q = cuts[i + 1];
    let x0 = p + (q - p) * (0.5 / n);
    let h0 = h(x0);
    for (let j = 1; j < n; j++) {
      const x1 = p + (q - p) * ((j + 0.5) / n);
      const h1 = h(x1);
      if (h0 === 0) out.push(x0);
      else if (h0 * h1 < 0) out.push(bisect(h, x0, x1, 1e-13));
      x0 = x1;
      h0 = h1;
    }
    if (h0 === 0) out.push(x0);
  }
  return out;
}

/**
 * The theorem's c's by the root finder. `numeric` (default true) replaces the preset's derivative formulas by central
 * differences of f (and g), so the result is independent of both the derivative formulas and the closed forms.
 */
export function findCs(id: MvId, a: number, b: number, numeric = true): number[] {
  const p = PRESETS[id];
  if (p.kind === 'curve') {
    const df = numeric ? (t: number) => centralDiff(p.f, t) : p.df;
    const dg = numeric ? (t: number) => centralDiff(p.g, t) : p.dg;
    const dF = p.f(b) - p.f(a);
    const dG = p.g(b) - p.g(a);
    return rootsOf((t) => dF * dg(t) - dG * df(t), a, b);
  }
  const m = p.mode === 'rolle' ? 0 : (p.f(b) - p.f(a)) / (b - a);
  // the samples stay (b − a)/(2n) ≥ 2.5·10⁻⁴ away from a kink or a break, far beyond the difference step 10⁻⁵
  const d = numeric ? (x: number) => centralDiff(p.f, x) : (x: number) => p.df(x) ?? NaN;
  return rootsOf((x) => d(x) - m, a, b, p.kinks);
}

/** which fifth of (a, b) the point x is in: 0 … 4 */
export function binOf(a: number, b: number, x: number): number {
  return Math.max(0, Math.min(4, Math.floor((5 * (x - a)) / (b - a))));
}

/** the probe grid inside (a, b): c = k/1000 with a < c < b */
export function probeRange(a: number, b: number): [number, number] {
  const lo = (Math.floor(a * 1000 + 1e-9) + 1) / 1000;
  const hi = (Math.ceil(b * 1000 - 1e-9) - 1) / 1000;
  return [lo, hi];
}

/** x snapped to the probe grid and kept strictly inside (a, b) */
export function snapC(a: number, b: number, x: number): number {
  const [lo, hi] = probeRange(a, b);
  const k = Math.round(Math.min(Math.max(x, lo), hi) * 1000);
  return Number((k / 1000).toFixed(3));
}

/** b snapped to the preset's range (presets without one keep their b) */
export function snapB(id: MvId, b: number | undefined): number {
  const p = PRESETS[id];
  if (!p.bRange || typeof b !== 'number' || !Number.isFinite(b)) return p.b;
  const [lo, hi, step] = p.bRange;
  const k = Math.round((Math.min(Math.max(b, lo), hi) - lo) / step);
  return Number((lo + k * step).toFixed(6));
}

/** the probe's starting point: 0.3 of the way from a to b (never one of the c's, never a kink) */
export const defaultC = (id: MvId, b: number) => snapC(PRESETS[id].a, b, PRESETS[id].a + 0.3 * (b - PRESETS[id].a));

/** the drawing window: [a, b] with a margin, the values of f on it (with its one-sided limits) with a margin */
export function viewOf(id: MvId, a: number, b: number): { x: [number, number]; y: [number, number] } {
  const p = PRESETS[id];
  const n = 400;
  let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity;
  for (let i = 0; i <= n; i++) {
    const t = a + ((b - a) * i) / n;
    const X = p.kind === 'curve' ? p.g(t) : t;
    const Y = p.f(t);
    xMin = Math.min(xMin, X);
    xMax = Math.max(xMax, X);
    yMin = Math.min(yMin, Y);
    yMax = Math.max(yMax, Y);
  }
  if (p.kind === 'graph') for (const br of p.breaks) [yMin, yMax] = [Math.min(yMin, br.limit), Math.max(yMax, br.limit)];
  const padX = 0.08 * (xMax - xMin || 1);
  const padY = 0.18 * (yMax - yMin || 1);
  return { x: [xMin - padX, xMax + padX], y: [yMin - padY, yMax + padY] };
}
