/**
 * MODEL SPECIFICATION
 *
 * System:        the real functions of lesson 3.1 as data: a rule, an exact domain and an exact image (both as unions
 *                of intervals and points, written by hand from the lesson's proofs), the pieces of a piecewise rule
 *                with their seams, the parity the lesson proves, and three families the figure FunctionGraph needs:
 *                compositions f∘g with the exact domain g⁻¹(dom f), and restrictions of a function to [lo, hi] with
 *                the witness of non-injectivity (two points with one value) and the image of the restriction.
 * Dynamics:      none. Nothing moves in time; every query is a pure function of its arguments.
 * Boundary:      the picture is a finite window. Curves are drawn from samples of each piece; the exact facts
 *                (domain, image, parity, the domain of f∘g, the witness, the image of a restriction) are data or
 *                closed forms, never read off the samples. `sampledParity` and `sampledInSet` report what holds
 *                **on the sample points**: evidence for what the lesson proves (3.1.6, 3.1.11, 3.1.13, 3.1.17),
 *                never a proof, and the figure's caption says so.
 * Ignored:       exact arithmetic. Values are doubles. The figure's probe points sit on a grid of quarters, where the
 *                polynomial presets are exact in binary; comparisons of two values use the relative tolerance `TIE`,
 *                so a parity check is not decided by the last bit.
 * Valid when:    x lies in the preset's domain; `valueAt` returns NaN outside it (the rule is not evaluated there:
 *                (x² − 1)/(x − 1) at 1 is "not in the domain", not 0/0). The floor-type presets (⌊x⌋, x − ⌊x⌋,
 *                2⌊x⌋ − x) list their pieces only inside the window asked for, one per integer.
 * Failure modes: what a picture cannot show: a single missing point is drawn as a hollow ring, but a domain with
 *                infinitely many gaps (ℚ, as Dirichlet's function in 3.2 needs) has no honest picture; a curve near a
 *                vertical asymptote leaves the window and is clipped; an image is shown only inside the window.
 */

/** Two values closer than this (relative, absolute near 0) are treated as equal. */
export const TIE = 1e-12;

export type Fn = (x: number) => number;

export const same = (a: number, b: number) => Math.abs(a - b) <= TIE * Math.max(1, Math.abs(a), Math.abs(b));

/** An interval of ℝ; lo may be −∞ and hi may be ∞ (then that end is open). lo = hi with both ends closed is a point. */
export interface Interval {
  lo: number;
  hi: number;
  loClosed: boolean;
  hiClosed: boolean;
}

/** A subset of ℝ: a union of intervals and single points, or ℤ. `text` is its name as the lesson writes it. */
export interface RealSet {
  intervals: Interval[];
  points?: number[];
  integers?: boolean;
  text: string;
}

const I = (lo: number, hi: number, loClosed: boolean, hiClosed: boolean): Interval => ({ lo, hi, loClosed, hiClosed });
const INF = Number.POSITIVE_INFINITY;
export const REALS: RealSet = { intervals: [I(-INF, INF, false, false)], text: 'ℝ' };

export function inInterval(J: Interval, x: number): boolean {
  if (x < J.lo || x > J.hi) return false;
  if (x === J.lo && !J.loClosed) return false;
  if (x === J.hi && !J.hiClosed) return false;
  return true;
}

export function inSet(S: RealSet, y: number): boolean {
  if (!Number.isFinite(y)) return false;
  if (S.integers && Number.isInteger(y)) return true;
  if ((S.points ?? []).some((p) => p === y)) return true;
  return S.intervals.some((J) => inInterval(J, y));
}

/** Membership up to `TIE`, for sampled values that carry rounding: y is within TIE of a point of S. */
export function nearSet(S: RealSet, y: number): boolean {
  if (inSet(S, y)) return true;
  const t = TIE * Math.max(1, Math.abs(y));
  if (S.integers && Math.abs(y - Math.round(y)) <= t) return true;
  if ((S.points ?? []).some((p) => Math.abs(p - y) <= t)) return true;
  return S.intervals.some((J) => y >= J.lo - t && y <= J.hi + t);
}

/** One branch of a piecewise rule: `g` on the interval. `g` equals the rule on the piece and may be defined at its
 * open ends too (for (x² − 1)/(x − 1) the piece rule is x + 1), which is where a hollow end point is drawn. */
export interface Piece extends Interval {
  g: Fn;
}

export type Parity = 'even' | 'odd' | 'neither' | 'none';

export type FnId =
  | 'line'
  | 'hole'
  | 'sqrt-frac'
  | 'piecewise'
  | 'abs'
  | 'floor'
  | 'sgn'
  | 'heaviside'
  | 'bump'
  | 'xover'
  | 'sq'
  | 'cube'
  | 'xpx2'
  | 'frac'
  | 'saw'
  | 'recip'
  | 'rat';

export interface FnPreset {
  id: FnId;
  /** chip label; a formula is wrapped in LRI … PDI so the RTL control panel does not reverse it */
  name: string;
  /** the rule as plain text, for the aria label and the readout */
  formula: string;
  domain: RealSet;
  image: RealSet;
  /** 'none': the domain is not symmetric (3.1.10 does not apply) */
  parity: Parity;
  /** for 'neither': one x₀ with f(−x₀) ≠ f(x₀) and f(−x₀) ≠ −f(x₀); for 'none': an x₀ in the domain with −x₀ not */
  witness?: number;
  /** the pieces meeting the window [a, b], in order */
  pieces: (a: number, b: number) => Piece[];
  view: { x: [number, number]; y: [number, number] };
}

/** A rule given by fixed pieces. */
const fixed = (ps: Piece[]) => (a: number, b: number) => ps.filter((p) => p.hi >= a && p.lo <= b);

/** One piece [k, k + 1) for every integer k meeting the window, with the rule g(k, x). */
const perInteger = (g: (k: number, x: number) => number) => (a: number, b: number) => {
  const out: Piece[] = [];
  for (let k = Math.floor(a); k <= Math.ceil(b); k++) out.push({ lo: k, hi: k + 1, loClosed: true, hiClosed: false, g: (x) => g(k, x) });
  return out;
};

const whole = (g: Fn): Piece[] => [{ ...I(-INF, INF, false, false), g }];

export const PRESETS: Record<FnId, FnPreset> = {
  line: {
    id: 'line',
    name: '⁦x + 1⁩',
    formula: 'x + 1',
    domain: REALS,
    image: REALS,
    parity: 'neither',
    witness: 1,
    pieces: fixed(whole((x) => x + 1)),
    view: { x: [-3, 3], y: [-2, 4] },
  },
  hole: {
    id: 'hole',
    name: '⁦(x² − 1)/(x − 1)⁩',
    formula: '(x² − 1)/(x − 1)',
    domain: { intervals: [I(-INF, 1, false, false), I(1, INF, false, false)], text: 'ℝ ∖ {1}' },
    image: { intervals: [I(-INF, 2, false, false), I(2, INF, false, false)], text: 'ℝ ∖ {2}' },
    parity: 'none',
    witness: -1,
    // on each piece x ≠ 1, so (x² − 1)/(x − 1) = x + 1 exactly
    pieces: fixed([
      { ...I(-INF, 1, false, false), g: (x) => x + 1 },
      { ...I(1, INF, false, false), g: (x) => x + 1 },
    ]),
    view: { x: [-3, 3], y: [-2, 4] },
  },
  'sqrt-frac': {
    id: 'sqrt-frac',
    name: '⁦√(9 − x²)/(x − 1)⁩',
    formula: '√(9 − x²)/(x − 1)',
    domain: { intervals: [I(-3, 1, true, false), I(1, 3, false, true)], text: '[−3, 1) ∪ (1, 3]' },
    image: REALS,
    parity: 'none',
    witness: -1,
    pieces: fixed([
      { ...I(-3, 1, true, false), g: (x) => Math.sqrt(9 - x * x) / (x - 1) },
      { ...I(1, 3, false, true), g: (x) => Math.sqrt(9 - x * x) / (x - 1) },
    ]),
    view: { x: [-4, 4], y: [-6, 6] },
  },
  piecewise: {
    id: 'piecewise',
    name: 'למקוטעין',
    formula: 'x + 3 כש-x ≤ 0, x² כש-0 < x < 2, 7 כש-x ≥ 2',
    domain: REALS,
    image: { intervals: [I(-INF, 4, false, false)], points: [7], text: '(−∞, 4) ∪ {7}' },
    parity: 'neither',
    witness: 1,
    pieces: fixed([
      { ...I(-INF, 0, false, true), g: (x) => x + 3 },
      { ...I(0, 2, false, false), g: (x) => x * x },
      { ...I(2, INF, true, false), g: () => 7 },
    ]),
    view: { x: [-4, 4], y: [-2, 8] },
  },
  abs: {
    id: 'abs',
    name: '⁦|x|⁩',
    formula: '|x|',
    domain: REALS,
    image: { intervals: [I(0, INF, true, false)], text: '[0, ∞)' },
    parity: 'even',
    pieces: fixed(whole(Math.abs)),
    view: { x: [-3, 3], y: [-2, 4] },
  },
  floor: {
    id: 'floor',
    name: '⁦⌊x⌋⁩',
    formula: '⌊x⌋',
    domain: REALS,
    image: { intervals: [], integers: true, text: 'ℤ' },
    parity: 'neither',
    witness: 0.5,
    pieces: perInteger((k) => k),
    view: { x: [-3, 3], y: [-3, 3] },
  },
  sgn: {
    id: 'sgn',
    name: '⁦sgn x⁩',
    formula: 'sgn x',
    domain: REALS,
    image: { intervals: [], points: [-1, 0, 1], text: '{−1, 0, 1}' },
    parity: 'odd',
    pieces: fixed([
      { ...I(-INF, 0, false, false), g: () => -1 },
      { ...I(0, 0, true, true), g: () => 0 },
      { ...I(0, INF, false, false), g: () => 1 },
    ]),
    view: { x: [-3, 3], y: [-2, 2] },
  },
  heaviside: {
    id: 'heaviside',
    name: '⁦H(x)⁩',
    formula: 'H(x)',
    domain: REALS,
    image: { intervals: [], points: [0, 1], text: '{0, 1}' },
    parity: 'neither',
    witness: 1,
    pieces: fixed([
      { ...I(-INF, 0, false, true), g: () => 0 },
      { ...I(0, INF, false, false), g: () => 1 },
    ]),
    view: { x: [-3, 3], y: [-1.5, 2] },
  },
  bump: {
    id: 'bump',
    name: '⁦1/(1 + x²)⁩',
    formula: '1/(1 + x²)',
    domain: REALS,
    image: { intervals: [I(0, 1, false, true)], text: '(0, 1]' },
    parity: 'even',
    pieces: fixed(whole((x) => 1 / (1 + x * x))),
    view: { x: [-4, 4], y: [-1, 1.5] },
  },
  xover: {
    id: 'xover',
    name: '⁦x/(1 + x²)⁩',
    formula: 'x/(1 + x²)',
    domain: REALS,
    image: { intervals: [I(-0.5, 0.5, true, true)], text: '[−1/2, 1/2]' },
    parity: 'odd',
    pieces: fixed(whole((x) => x / (1 + x * x))),
    view: { x: [-4, 4], y: [-1, 1] },
  },
  sq: {
    id: 'sq',
    name: '⁦x²⁩',
    formula: 'x²',
    domain: REALS,
    image: { intervals: [I(0, INF, true, false)], text: '[0, ∞)' },
    parity: 'even',
    pieces: fixed(whole((x) => x * x)),
    view: { x: [-3, 3], y: [-2, 5] },
  },
  cube: {
    id: 'cube',
    name: '⁦x³⁩',
    formula: 'x³',
    domain: REALS,
    image: REALS,
    parity: 'odd',
    pieces: fixed(whole((x) => x * x * x)),
    view: { x: [-2.5, 2.5], y: [-5, 5] },
  },
  xpx2: {
    id: 'xpx2',
    name: '⁦x + x²⁩',
    formula: 'x + x²',
    domain: REALS,
    image: { intervals: [I(-0.25, INF, true, false)], text: '[−1/4, ∞)' },
    parity: 'neither',
    witness: 1,
    pieces: fixed(whole((x) => x + x * x)),
    view: { x: [-3, 3], y: [-2, 5] },
  },
  frac: {
    id: 'frac',
    name: '⁦x − ⌊x⌋⁩',
    formula: 'x − ⌊x⌋',
    domain: REALS,
    image: { intervals: [I(0, 1, true, false)], text: '[0, 1)' },
    parity: 'neither',
    witness: 0.25,
    pieces: perInteger((k, x) => x - k),
    view: { x: [-3, 3], y: [-1, 2] },
  },
  saw: {
    id: 'saw',
    name: '⁦2⌊x⌋ − x⁩',
    formula: '2⌊x⌋ − x',
    domain: REALS,
    image: REALS,
    parity: 'neither',
    witness: 0.5,
    pieces: perInteger((k, x) => 2 * k - x),
    view: { x: [-1, 5], y: [-2, 5] },
  },
  recip: {
    id: 'recip',
    name: '⁦1/x⁩',
    formula: '1/x',
    domain: { intervals: [I(-INF, 0, false, false), I(0, INF, false, false)], text: 'ℝ ∖ {0}' },
    image: { intervals: [I(-INF, 0, false, false), I(0, INF, false, false)], text: 'ℝ ∖ {0}' },
    parity: 'odd',
    pieces: fixed([
      { ...I(-INF, 0, false, false), g: (x) => 1 / x },
      { ...I(0, INF, false, false), g: (x) => 1 / x },
    ]),
    view: { x: [-4, 4], y: [-4, 4] },
  },
  rat: {
    id: 'rat',
    name: '⁦(x + 1)/(x − 2)⁩',
    formula: '(x + 1)/(x − 2)',
    domain: { intervals: [I(-INF, 2, false, false), I(2, INF, false, false)], text: 'ℝ ∖ {2}' },
    image: { intervals: [I(-INF, 1, false, false), I(1, INF, false, false)], text: 'ℝ ∖ {1}' },
    parity: 'none',
    witness: -2,
    pieces: fixed([
      { ...I(-INF, 2, false, false), g: (x) => (x + 1) / (x - 2) },
      { ...I(2, INF, false, false), g: (x) => (x + 1) / (x - 2) },
    ]),
    view: { x: [-4, 6], y: [-5, 7] },
  },
};

export const FN_IDS = Object.keys(PRESETS) as FnId[];

/** The piece whose interval holds x, or null when x is not in the domain. */
export function pieceAt(p: FnPreset, x: number): Piece | null {
  if (!Number.isFinite(x) || !inSet(p.domain, x)) return null;
  return p.pieces(x - 1, x + 1).find((q) => inInterval(q, x)) ?? null;
}

/** f(x), NaN when x is not in the domain. */
export function valueAt(p: FnPreset, x: number): number {
  const q = pieceAt(p, x);
  return q ? q.g(x) : Number.NaN;
}

export const inDomain = (p: FnPreset, x: number) => pieceAt(p, x) !== null;

/** The integers in the domain inside [a, b]. */
export function integersInDomain(p: FnPreset, a: number, b: number): number[] {
  const out: number[] = [];
  for (let k = Math.ceil(a); k <= Math.floor(b); k++) if (inDomain(p, k)) out.push(k);
  return out;
}

/** What the definitions of 3.1.10 say at one point x₀. */
export interface ParityAt {
  /** x₀ in the domain */
  defined: boolean;
  /** −x₀ in the domain */
  mirrored: boolean;
  fx: number;
  fmx: number;
  /** f(−x₀) = f(x₀) */
  evenHere: boolean;
  /** f(−x₀) = −f(x₀) */
  oddHere: boolean;
}

export function parityAt(p: FnPreset, x0: number): ParityAt {
  const fx = valueAt(p, x0);
  const fmx = valueAt(p, -x0);
  const defined = Number.isFinite(fx);
  const mirrored = Number.isFinite(fmx);
  const both = defined && mirrored;
  return { defined, mirrored, fx, fmx, evenHere: both && same(fmx, fx), oddHere: both && same(fmx, -fx) };
}

/** On the sample points xs (where both x and −x are in the domain): do all satisfy the even / odd identity? */
export function sampledParity(p: FnPreset, xs: number[]): { even: boolean; odd: boolean; checked: number } {
  let even = true;
  let odd = true;
  let checked = 0;
  for (const x of xs) {
    const r = parityAt(p, x);
    if (!r.defined || !r.mirrored) continue;
    checked++;
    if (!r.evenHere) even = false;
    if (!r.oddHere) odd = false;
  }
  return { even, odd, checked };
}

/** Evenly spaced points of [a, b], both ends included. */
export function grid(a: number, b: number, n: number): number[] {
  return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
}

/** Do the values on the sample points all lie in the claimed image? (evidence for the claim, not a proof) */
export function sampledInSet(p: FnPreset, xs: number[]): boolean {
  return xs.every((x) => {
    const y = valueAt(p, x);
    return !Number.isFinite(y) || nearSet(p.image, y);
  });
}

/* ------------------------------------------------------------------ composition (3.1.15) */

export type ComposeId = 'sqrt-1mx2' | 'sqrt-x2m1' | 'recip-x2m1' | 'sqrt-xm2';

export interface ComposePreset {
  id: ComposeId;
  name: string;
  /** the outer f, the inner g and f∘g as text */
  f: string;
  g: string;
  fg: string;
  fFn: Fn;
  gFn: Fn;
  /** the domains of f and of g, and the domain {x ∈ dom g : g(x) ∈ dom f} of f∘g, exact */
  domF: RealSet;
  domG: RealSet;
  domFG: RealSet;
  view: { x: [number, number]; y: [number, number] };
}

const sqrt: Fn = (y) => (y >= 0 ? Math.sqrt(y) : Number.NaN);
const recip: Fn = (y) => (y !== 0 ? 1 / y : Number.NaN);
const NONNEG: RealSet = { intervals: [I(0, INF, true, false)], text: '[0, ∞)' };

export const COMPOSE: Record<ComposeId, ComposePreset> = {
  'sqrt-1mx2': {
    id: 'sqrt-1mx2',
    name: '⁦√(1 − x²)⁩',
    f: '√y',
    g: '1 − x²',
    fg: '√(1 − x²)',
    fFn: sqrt,
    gFn: (x) => 1 - x * x,
    domF: NONNEG,
    domG: REALS,
    domFG: { intervals: [I(-1, 1, true, true)], text: '[−1, 1]' },
    view: { x: [-3, 3], y: [-3, 2] },
  },
  'sqrt-x2m1': {
    id: 'sqrt-x2m1',
    name: '⁦√(x² − 1)⁩',
    f: '√y',
    g: 'x² − 1',
    fg: '√(x² − 1)',
    fFn: sqrt,
    gFn: (x) => x * x - 1,
    domF: NONNEG,
    domG: REALS,
    domFG: { intervals: [I(-INF, -1, false, true), I(1, INF, true, false)], text: '(−∞, −1] ∪ [1, ∞)' },
    view: { x: [-3, 3], y: [-2, 4] },
  },
  'recip-x2m1': {
    id: 'recip-x2m1',
    name: '⁦1/(x² − 1)⁩',
    f: '1/y',
    g: 'x² − 1',
    fg: '1/(x² − 1)',
    fFn: recip,
    gFn: (x) => x * x - 1,
    domF: { intervals: [I(-INF, 0, false, false), I(0, INF, false, false)], text: 'ℝ ∖ {0}' },
    domG: REALS,
    domFG: { intervals: [I(-INF, -1, false, false), I(-1, 1, false, false), I(1, INF, false, false)], text: 'ℝ ∖ {−1, 1}' },
    view: { x: [-3, 3], y: [-4, 4] },
  },
  'sqrt-xm2': {
    id: 'sqrt-xm2',
    name: '⁦√(x − 2)⁩',
    f: '√y',
    g: 'x − 2',
    fg: '√(x − 2)',
    fFn: sqrt,
    gFn: (x) => x - 2,
    domF: NONNEG,
    domG: REALS,
    domFG: { intervals: [I(2, INF, true, false)], text: '[2, ∞)' },
    view: { x: [-1, 6], y: [-3, 3] },
  },
};

export const COMPOSE_IDS = Object.keys(COMPOSE) as ComposeId[];

/** x is in the domain of f∘g: x ∈ dom g and g(x) ∈ dom f (3.1.15), decided from the rules, not from the data. */
export function inComposeDomain(c: ComposePreset, x: number): boolean {
  if (!inSet(c.domG, x)) return false;
  const y = c.gFn(x);
  return Number.isFinite(y) && Number.isFinite(c.fFn(y));
}

/** (f∘g)(x), NaN off its domain. */
export const composeAt = (c: ComposePreset, x: number) => (inComposeDomain(c, x) ? c.fFn(c.gFn(x)) : Number.NaN);

/** The bounded closed interval the domain of f∘g is, if it is one (the figure's "mark the domain" task). */
export function closedIntervalOf(S: RealSet): [number, number] | null {
  if (S.intervals.length !== 1 || S.points?.length || S.integers) return null;
  const J = S.intervals[0];
  return Number.isFinite(J.lo) && Number.isFinite(J.hi) && J.loClosed && J.hiClosed ? [J.lo, J.hi] : null;
}

/* ------------------------------------------------------------------ restriction and inverse (3.1.16–3.1.18) */

export type InverseId = 'sq' | 'shift-sq' | 'lin' | 'cube';

export interface InversePreset {
  id: InverseId;
  name: string;
  formula: string;
  f: Fn;
  /** the slider range for lo and hi */
  range: [number, number];
  /** the inverse of the restriction to [lo, hi] as text, when the restriction is injective */
  inverseText: (lo: number, hi: number) => string | null;
  /** the inverse of the restriction to [lo, hi], when injective */
  inverse: (lo: number, hi: number) => Fn | null;
  view: [number, number];
}

/** a < c < b with c the vertex of a parabola (x − c)²: the restriction to [lo, hi] is not injective */
function parabolaWitness(c: number, lo: number, hi: number): [number, number] | null {
  if (!(lo < c && c < hi)) return null;
  const d = Math.min(c - lo, hi - c);
  return [c - d, c + d];
}

const parabola = (c: number): Pick<InversePreset, 'f' | 'inverseText' | 'inverse'> => ({
  f: (x) => (x - c) * (x - c),
  inverseText: (lo, hi) => {
    if (parabolaWitness(c, lo, hi)) return null;
    const shift = c === 0 ? '' : `${c} `;
    if (lo >= c) return c === 0 ? '√y' : `${shift}+ √y`;
    return c === 0 ? '−√y' : `${shift}− √y`;
  },
  inverse: (lo, hi) => {
    if (parabolaWitness(c, lo, hi)) return null;
    return lo >= c ? (y) => c + Math.sqrt(y) : (y) => c - Math.sqrt(y);
  },
});

export const INVERSE: Record<InverseId, InversePreset> = {
  sq: { id: 'sq', name: '⁦x²⁩', formula: 'x²', range: [-2, 2], view: [-2.5, 4.5], ...parabola(0) },
  'shift-sq': { id: 'shift-sq', name: '⁦(x − 1)²⁩', formula: '(x − 1)²', range: [-1, 3], view: [-1.5, 4.5], ...parabola(1) },
  lin: {
    id: 'lin',
    name: '⁦2x + 3⁩',
    formula: '2x + 3',
    f: (x) => 2 * x + 3,
    range: [-2, 1],
    inverseText: () => '(y − 3)/2',
    inverse: () => (y) => (y - 3) / 2,
    view: [-2.5, 5.5],
  },
  cube: {
    id: 'cube',
    name: '⁦x³⁩',
    formula: 'x³',
    f: (x) => x * x * x,
    range: [-1.5, 1.5],
    inverseText: () => '∛y',
    inverse: () => (y) => Math.cbrt(y),
    view: [-3.5, 3.5],
  },
};

export const INVERSE_IDS = Object.keys(INVERSE) as InverseId[];

/** Two points a₁ < a₂ of [lo, hi] with f(a₁) = f(a₂), or null when the restriction is injective (exact, closed form). */
export function injectivityWitness(id: InverseId, lo: number, hi: number): [number, number] | null {
  if (id === 'sq') return parabolaWitness(0, lo, hi);
  if (id === 'shift-sq') return parabolaWitness(1, lo, hi);
  return null; // 2x + 3 and x³ are strictly increasing on ℝ (3.1.8)
}

/** The image f([lo, hi]) = [min, max], exact: the presets are monotone on each side of their vertex. */
export function imageOn(id: InverseId, lo: number, hi: number): [number, number] {
  const f = INVERSE[id].f;
  const c = id === 'sq' ? 0 : id === 'shift-sq' ? 1 : null;
  const ends = [f(lo), f(hi)];
  if (c !== null && lo <= c && c <= hi) ends.push(0);
  return [Math.min(...ends), Math.max(...ends)];
}

/** The inverse of the rational function (x + 1)/(x − 2) of worked example 6: (2y + 1)/(y − 1) on ℝ ∖ {1}. */
export const ratInverse: Fn = (y) => (y !== 1 ? (2 * y + 1) / (y - 1) : Number.NaN);
