/**
 * MODEL SPECIFICATION
 *
 * System:        lesson 4.4's figure (ExtremeValue): a real function on an interval whose ends the student toggles
 *                closed, open or (on the right) "→ ∞", with the supremum and infimum of its values on that domain,
 *                whether each is attained, and the sequence xₙ of the proof of משפט 4.4.2 (f(xₙ) > M − 1/n, or
 *                f(xₙ) > n when the values are not bounded above).
 * Dynamics:      none.
 * Boundary:      for every preset but `wiggle` the supremum and infimum are exact: each preset lists its candidates
 *                (the ends of its domain, with the one-sided limit as the value at an end that is not in the domain,
 *                the vertex of the parabola, the point and the left limit at the jump), and the function is
 *                monotone between consecutive candidates, so the supremum is the largest candidate value and it is
 *                attained exactly when some candidate with that value is a point of the domain. The tests check every
 *                claim against a dense grid. For `wiggle` (x·sin(1/x), 0 at 0, on [0, 1/π]) the interior maximum and
 *                minimum are located numerically: with u = 1/x the values are sin(u)/u, whose extreme points solve
 *                sin u = u·cos u (a fact from calculus that the lesson never uses: the lesson quotes these numbers as
 *                the figure's evidence). The root is found by bisection and checked against a dense grid.
 * Ignored:       exact arithmetic (doubles); the drawn graph is sampled.
 * Valid when:    the domain is one of the toggled forms of the preset's base interval [a, b].
 * Failure modes: the xₙ are taken from a finite sample of the domain (the sample point with the smallest value that
 *                still clears the threshold), so they show the proof's sequence only approximately, and a sampled
 *                maximum is evidence, never a proof. The caption of the figure says so.
 */

import { bisect } from './analysis';

export type ExtremeId = 'quad' | 'line' | 'recip' | 'ratio' | 'jump' | 'wiggle';
export type LeftEnd = 'closed' | 'open';
export type RightEnd = 'closed' | 'open' | 'inf';
export interface Ends {
  left: LeftEnd;
  right: RightEnd;
}

/** A point where the supremum or infimum may sit: an end (value = the one-sided limit there), a vertex, a jump. */
export interface Candidate {
  x: number;
  value: number;
  inDomain: boolean;
}

export interface Extreme {
  /** the supremum (or infimum); ±Infinity when the values are unbounded */
  value: number;
  /** where it is attained, or approached (an end, a jump, ±Infinity) */
  at: number;
  attained: boolean;
}

export interface ExtremePreset {
  /** chip label: the formula wrapped in LRI … PDI */
  name: string;
  /** plain-text formula for the aria label */
  formula: string;
  f: (x: number) => number;
  a: number;
  b: number;
  lefts: LeftEnd[];
  rights: RightEnd[];
  ends: Ends;
  /** continuous on its whole base domain (false only for the jump) */
  continuous: boolean;
  view: { x: [number, number]; y: [number, number] };
  candidates: (e: Ends) => Candidate[];
}

/** u in (2π, 5π/2) and (π, 3π/2) with sin u = u·cos u: where sin(u)/u has its largest and smallest values for u ≥ π */
const uMax = bisect((u) => Math.sin(u) - u * Math.cos(u), 2 * Math.PI + 1e-9, 2.5 * Math.PI - 1e-9, 1e-14);
const uMin = bisect((u) => Math.sin(u) - u * Math.cos(u), Math.PI + 1e-9, 1.5 * Math.PI - 1e-9, 1e-14);
/** the interior maximum and minimum of x·sin(1/x) on [0, 1/π] */
export const WIGGLE_MAX = { x: 1 / uMax, value: Math.sin(uMax) / uMax };
export const WIGGLE_MIN = { x: 1 / uMin, value: Math.sin(uMin) / uMin };

const wiggle = (x: number) => (x === 0 ? 0 : x * Math.sin(1 / x));

const ltrName = (s: string) => `⁦${s}⁩`;
const inLeft = (e: Ends) => e.left === 'closed';
const inRight = (e: Ends) => e.right === 'closed';

export const PRESETS: Record<ExtremeId, ExtremePreset> = {
  quad: {
    name: ltrName('x² − 2x'),
    formula: 'f(x) = x² − 2x',
    f: (x) => x * x - 2 * x,
    a: 0,
    b: 3,
    lefts: ['closed', 'open'],
    rights: ['closed', 'open', 'inf'],
    ends: { left: 'closed', right: 'closed' },
    continuous: true,
    view: { x: [-0.3, 3.5], y: [-1.6, 4.2] },
    // decreasing on [0, 1], increasing on [1, ∞): (x − 1)² − 1
    candidates: (e) => [
      { x: 0, value: 0, inDomain: inLeft(e) },
      { x: 1, value: -1, inDomain: true },
      e.right === 'inf' ? { x: Infinity, value: Infinity, inDomain: false } : { x: 3, value: 3, inDomain: inRight(e) },
    ],
  },
  line: {
    name: ltrName('x'),
    formula: 'f(x) = x',
    f: (x) => x,
    a: 0,
    b: 1,
    lefts: ['closed', 'open'],
    rights: ['closed', 'open', 'inf'],
    ends: { left: 'open', right: 'open' },
    continuous: true,
    view: { x: [-0.15, 1.3], y: [-0.25, 1.35] },
    candidates: (e) => [
      { x: 0, value: 0, inDomain: inLeft(e) },
      e.right === 'inf' ? { x: Infinity, value: Infinity, inDomain: false } : { x: 1, value: 1, inDomain: inRight(e) },
    ],
  },
  recip: {
    name: ltrName('1/x'),
    formula: 'f(x) = 1/x',
    f: (x) => 1 / x,
    a: 0,
    b: 1,
    lefts: ['open'],
    rights: ['closed', 'open', 'inf'],
    ends: { left: 'open', right: 'closed' },
    continuous: true,
    view: { x: [-0.15, 3], y: [-0.4, 7] },
    // decreasing on (0, ∞); 1/x → ∞ as x → 0⁺ and → 0 as x → ∞
    candidates: (e) => [
      { x: 0, value: Infinity, inDomain: false },
      e.right === 'inf' ? { x: Infinity, value: 0, inDomain: false } : { x: 1, value: 1, inDomain: inRight(e) },
    ],
  },
  ratio: {
    name: ltrName('x/(1 + |x|)'),
    formula: 'f(x) = x/(1 + |x|)',
    f: (x) => x / (1 + Math.abs(x)),
    a: 0,
    b: 10,
    lefts: ['closed', 'open'],
    rights: ['closed', 'open', 'inf'],
    ends: { left: 'closed', right: 'inf' },
    continuous: true,
    view: { x: [-0.6, 12], y: [-0.12, 1.15] },
    // increasing; → 1 as x → ∞
    candidates: (e) => [
      { x: 0, value: 0, inDomain: inLeft(e) },
      e.right === 'inf' ? { x: Infinity, value: 1, inDomain: false } : { x: 10, value: 10 / 11, inDomain: inRight(e) },
    ],
  },
  jump: {
    name: 'קפיצה',
    formula: 'f(x) = x for 0 ≤ x < 1, f(1) = 0',
    f: (x) => (x < 1 ? x : 0),
    a: 0,
    b: 1,
    lefts: ['closed', 'open'],
    rights: ['closed', 'open'],
    ends: { left: 'closed', right: 'closed' },
    continuous: false,
    view: { x: [-0.15, 1.3], y: [-0.25, 1.35] },
    // increasing on [0, 1); the left limit at 1 is 1, the value f(1) = 0
    candidates: (e) => [
      { x: 0, value: 0, inDomain: inLeft(e) },
      { x: 1, value: 1, inDomain: false },
      ...(inRight(e) ? [{ x: 1, value: 0, inDomain: true }] : []),
    ],
  },
  wiggle: {
    name: ltrName('x·sin(1/x)'),
    formula: 'f(x) = x·sin(1/x), f(0) = 0',
    f: wiggle,
    a: 0,
    b: 1 / Math.PI,
    lefts: ['closed', 'open'],
    rights: ['closed', 'open'],
    ends: { left: 'closed', right: 'closed' },
    continuous: true,
    view: { x: [-0.02, 0.345], y: [-0.29, 0.19] },
    // f(0) = 0 = f(1/π); the extremes are interior (see the header)
    candidates: (e) => [
      { x: 0, value: 0, inDomain: inLeft(e) },
      { x: WIGGLE_MAX.x, value: WIGGLE_MAX.value, inDomain: true },
      { x: WIGGLE_MIN.x, value: WIGGLE_MIN.value, inDomain: true },
      { x: 1 / Math.PI, value: 0, inDomain: inRight(e) },
    ],
  },
};

export const IDS = Object.keys(PRESETS) as ExtremeId[];

/** Ends the preset allows; anything else falls back to the preset's default. */
export function fitEnds(id: ExtremeId, e: Partial<Ends>): Ends {
  const P = PRESETS[id];
  return {
    left: e.left && P.lefts.includes(e.left) ? e.left : P.ends.left,
    right: e.right && P.rights.includes(e.right) ? e.right : P.ends.right,
  };
}

export function inDomain(id: ExtremeId, e: Ends, x: number): boolean {
  const P = PRESETS[id];
  if (!Number.isFinite(x)) return false;
  const leftOk = x > P.a || (x === P.a && e.left === 'closed');
  const rightOk = e.right === 'inf' || x < P.b || (x === P.b && e.right === 'closed');
  return leftOk && rightOk;
}

/** a closed bounded interval [a, b] */
export const closedBounded = (e: Ends) => e.left === 'closed' && e.right === 'closed';

function pick(cands: Candidate[], better: (u: number, v: number) => boolean): Extreme {
  let best = cands[0].value;
  for (const c of cands) if (better(c.value, best)) best = c.value;
  const tied = cands.filter((c) => c.value === best);
  const hit = tied.find((c) => c.inDomain);
  return { value: best, at: (hit ?? tied[0]).x, attained: !!hit };
}

export function extremes(id: ExtremeId, e: Ends): { sup: Extreme; inf: Extreme } {
  const c = PRESETS[id].candidates(e);
  return { sup: pick(c, (u, v) => u > v), inf: pick(c, (u, v) => u < v) };
}

/** Where the proof of משפט 4.4.2 breaks for the supremum, if it does. */
export type BreakKind = 'none' | 'not-in-domain' | 'discontinuity' | 'unbounded-domain';
export function breakKind(id: ExtremeId, e: Ends): BreakKind {
  const { sup } = extremes(id, e);
  if (sup.attained) return 'none';
  if (!Number.isFinite(sup.at)) return 'unbounded-domain';
  return inDomain(id, e, sup.at) ? 'discontinuity' : 'not-in-domain';
}

/** Points of the domain: a uniform grid of [a, b] (open ends left out) and, for "→ ∞", a geometric tail to 10⁶. */
export function sampleDomain(id: ExtremeId, e: Ends, n = 6000): number[] {
  const P = PRESETS[id];
  const xs: number[] = [];
  for (let i = 0; i <= n; i++) {
    const x = i === n ? P.b : P.a + ((P.b - P.a) * i) / n;
    if (inDomain(id, e, x)) xs.push(x);
  }
  if (e.right === 'inf') for (let x = P.b * 1.01; x < 1e6; x *= 1.01) xs.push(x);
  return xs;
}

/**
 * The sequence of the proof: xₙ in the domain with f(xₙ) > M − 1/n (M the supremum), or f(xₙ) > n when M = ∞;
 * from the sample, the point with the smallest value that clears the threshold (leftmost on a tie). null when no
 * sample clears it.
 */
export function bwPoints(id: ExtremeId, e: Ends, N = 20): (number | null)[] {
  const P = PRESETS[id];
  const { sup } = extremes(id, e);
  const xs = sampleDomain(id, e);
  const ys = xs.map(P.f);
  const out: (number | null)[] = [];
  for (let n = 1; n <= N; n++) {
    const t = Number.isFinite(sup.value) ? sup.value - 1 / n : n;
    let best: number | null = null;
    let bestY = Infinity;
    xs.forEach((x, i) => {
      if (ys[i] > t && ys[i] < bestY) [best, bestY] = [x, ys[i]];
    });
    out.push(best);
  }
  return out;
}

/**
 * The terms the figure marks as "a subsequence converging to c": from n = N/2 on, those within a tenth of the base
 * interval's length of c. Empty when c is infinite (no bounded subsequence is drawn). A picture of the proof's
 * Bolzano–Weierstrass step, not the step itself.
 */
export function subsequence(id: ExtremeId, xs: (number | null)[], c: number): number[] {
  const P = PRESETS[id];
  if (!Number.isFinite(c)) return [];
  const r = (P.b - P.a) / 10;
  const out: number[] = [];
  xs.forEach((x, i) => {
    const n = i + 1;
    if (x !== null && n >= xs.length / 2 && Math.abs(x - c) <= r) out.push(n);
  });
  return out;
}

/** Is x within `tol` of a point where the maximum is attained? (false when it is not attained) */
export function nearMax(id: ExtremeId, e: Ends, x: number, tol = 0.01): boolean {
  const { sup } = extremes(id, e);
  return sup.attained && inDomain(id, e, x) && Math.abs(x - sup.at) <= tol;
}
